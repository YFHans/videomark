// Optional second copy outside extension storage. The user chooses one local
// JSON file once; the browser keeps the file handle in extension IndexedDB.
(() => {
  const dbName = "videomark-portable-backup";
  const storeName = "handles";
  const statusKey = "localBackupStatus";
  const statusLine = document.getElementById("local-backup-status");
  const statusLink = document.getElementById("local-backup-link");
  const clock = new Intl.DateTimeFormat("zh-CN", {hour:"2-digit", minute:"2-digit", second:"2-digit", hourCycle:"h23"});
  const date = new Intl.DateTimeFormat("zh-CN", {month:"numeric", day:"numeric"});
  let timer = 0;
  let lastChangeAt = 0;
  let panelStatus = null;
  const announce = text => window.dispatchEvent(new CustomEvent("videomark:backup-status", {detail:text}));

  function renderPanelStatus() {
    if (!statusLine || !panelStatus) return;
    const {phase, savedAt, snapshotStartedAt} = panelStatus;
    const pending = lastChangeAt > 0 && lastChangeAt >= (snapshotStartedAt || 0);
    const setup = phase === "unconfigured" || phase === "permission" || phase === "error" || (phase === "outdated" && !pending);
    statusLink.hidden = !setup;
    if (setup) {
      statusLink.textContent = phase === "unconfigured" ? "去设置" : phase === "permission" ? "去授权" : "查看备份";
    }
    statusLine.dataset.phase = phase;
    let text;
    if (phase === "unconfigured") text = "本地自动备份未设置";
    else if (phase === "permission") text = "本地备份需要重新授权";
    else if (phase === "error") text = "本地备份暂不可用";
    else if (pending) text = "本地备份待更新…";
    else if (phase === "outdated") text = "本地备份有改动未写入";
    else if (savedAt) {
      const saved = new Date(savedAt);
      const day = saved.toDateString() === new Date().toDateString() ? "" : `${date.format(saved)} `;
      text = `本地备份已更新 · ${day}${clock.format(saved)}`;
    } else text = "本地备份已连接";
    if (statusLine.textContent !== text) statusLine.textContent = text;
  }

  function setPanelStatus(status) {
    panelStatus = status;
    renderPanelStatus();
  }

  async function report(status, message) {
    setPanelStatus(status);
    announce(message);
    try {
      await chrome.storage.local.set({[statusKey]:status});
    } catch {
      // The current view can still report the outcome if status sharing fails.
    }
  }

  const openDb = () => new Promise((resolve,reject) => {
    const request = indexedDB.open(dbName,1);
    request.onupgradeneeded = () => request.result.createObjectStore(storeName);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  async function handleFor(mode="readwrite") {
    const handle=await savedHandle();
    if(!handle)return null;
    if(await handle.queryPermission({mode})==="granted")return handle;
    return null;
  }
  async function savedHandle(){const db=await openDb();return new Promise((resolve,reject)=>{const tx=db.transaction(storeName,"readonly"),r=tx.objectStore(storeName).get("snapshot");r.onsuccess=()=>resolve(r.result||null);r.onerror=()=>reject(r.error);});}
  async function localData(){return chrome.storage.local.get(["videos","settings","draft"])}
  function backupData(data) {
    return {videos:data.videos||[], settings:data.settings||{}, draft:data.draft||{text:"",tag:""}};
  }
  function serialize(data) {
    return JSON.stringify({
      format:"videomark-backup", version:1, exportedAt:new Date().toISOString(),
      includesVideoFiles:false, includesLocalFileHandles:false, ...backupData(data)
    }, null, 2);
  }
  async function showInitialStatus(handle, backup) {
    if (!statusLine || panelStatus) return;
    try {
      let status = {phase:"unconfigured"};
      if (handle) {
        if (await handle.queryPermission({mode:"readwrite"}) === "granted") {
          const stored = (await chrome.storage.local.get(statusKey))[statusKey];
          status = {phase:"connected"};
          if (stored?.phase === "error") status = stored;
          else if (backup) {
            const {snapshot, current, lastModified} = backup;
            if (JSON.stringify(backupData(snapshot)) !== JSON.stringify(backupData(current))) {
              status = {phase:"outdated"};
            } else {
              status = {phase:"updated", savedAt:stored?.savedAt || lastModified, snapshotStartedAt:stored?.snapshotStartedAt};
            }
          }
        } else status = {phase:"permission"};
      } else if (!window.showSaveFilePicker) status = {phase:"error"};
      if (!panelStatus) setPanelStatus(status);
    } catch {
      if (!panelStatus) setPanelStatus({phase:"error"});
    }
  }

  async function reportWriteError(error) {
    await report({phase:"error"}, `本地自动备份暂不可用：${error?.message || "请重新连接备份文件"}`);
    return false;
  }

  async function writeUnlocked(){
    try{
      const handle = await savedHandle();
      if (!handle) return false;
      if (await handle.queryPermission({mode:"readwrite"}) !== "granted") {
        await report({phase:"permission"}, "本地自动备份需要重新授权；请重新连接备份文件。");
        return false;
      }
      const writable = await handle.createWritable();
      const snapshotStartedAt = Date.now();
      await writable.write(serialize(await localData()));
      await writable.close();
      await report({phase:"updated", savedAt:Date.now(), snapshotStartedAt}, `自动备份已更新：${handle.name}`);
      return true;
    } catch (error) {
      return reportWriteError(error);
    }
  }
  async function writeCurrent(){
    try{return navigator.locks?await navigator.locks.request("videomark-portable-backup-write",writeUnlocked):await writeUnlocked();}
    catch(error){return reportWriteError(error);}
  }
  async function configure(){
    try{
      const existing=await savedHandle();
      if(existing){
        if(await existing.queryPermission({mode:"readwrite"})!=="granted"&&await existing.requestPermission({mode:"readwrite"})!=="granted"){await report({phase:"permission"},"没有获得备份文件权限；笔记仍保存在当前浏览器中。");return false;}
        await autoRestoreIfEmpty(existing);return writeCurrent();
      }
    }catch{}
    if(!window.showSaveFilePicker){announce("当前浏览器不支持自动本地备份文件；仍可使用浏览器内保存和手动备份。");return false;}
    try{
      const handle=await window.showSaveFilePicker({suggestedName:"VideoMark-自动备份.json",types:[{description:"VideoMark 本地备份",accept:{"application/json":[".json"]}}]});
      const permission=await handle.requestPermission({mode:"readwrite"});if(permission!=="granted"){announce("没有获得备份文件权限；笔记仍保存在当前浏览器中。");return false;}
      const db=await openDb();await new Promise((resolve,reject)=>{const tx=db.transaction(storeName,"readwrite");tx.objectStore(storeName).put(handle,"snapshot");tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);});
      return writeCurrent();
    }catch(e){if(e?.name!=="AbortError")announce(`无法连接自动备份文件：${e?.message||"未知错误"}`);return false;}
  }
  async function autoRestoreIfEmpty(handle) {
    try{
      if (!handle) return;
      if (await handle.queryPermission({mode:"read"}) !== "granted") {announce("找到本地自动备份；点击‘设置本地自动备份’重新授权后，可读取并继续自动备份。");return;}
      const file=await handle.getFile(),snapshot=JSON.parse(await file.text());
      if(snapshot?.format!=="videomark-backup"||snapshot?.version!==1||!Array.isArray(snapshot.videos))return;
      let current=await localData();
      if (!(current.videos || []).length && snapshot.videos.length) {
        current = backupData(snapshot);
        await chrome.storage.local.set(current);
        announce(`已从本地备份恢复 ${snapshot.videos.length} 个视频记录。`);
      }
      return {snapshot, current, lastModified:file.lastModified};
    }catch(e){announce(`自动读取本地备份失败：${e?.message||"请重新连接备份文件"}`);}
  }
  const api={configure,writeCurrent,handleFor};window.videomarkPortableBackup=api;
  chrome.storage.onChanged.addListener((changes,area) => {
    if (area !== "local") return;
    if (changes[statusKey]?.newValue) setPanelStatus(changes[statusKey].newValue);
    if (!(changes.videos || changes.settings || changes.draft)) return;
    lastChangeAt = Date.now();
    renderPanelStatus();
    clearTimeout(timer);
    timer = setTimeout(writeCurrent,800);
  });
  async function initialize() {
    try {
      const handle = await savedHandle();
      const backup = await autoRestoreIfEmpty(handle);
      await showInitialStatus(handle, backup);
    } catch {
      if (!panelStatus) setPanelStatus({phase:"error"});
      announce("无法检查本地自动备份。");
    }
  }
  initialize();
})();
