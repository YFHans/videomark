// Optional second copy outside extension storage. The user chooses one local
// JSON file once; the browser keeps the file handle in extension IndexedDB.
(() => {
  const dbName = "videomark-portable-backup";
  const storeName = "handles";
  let timer = 0;
  const announce = text => window.dispatchEvent(new CustomEvent("videomark:backup-status", {detail:text}));
  const openDb = () => new Promise((resolve,reject) => {
    const request = indexedDB.open(dbName,1);
    request.onupgradeneeded = () => request.result.createObjectStore(storeName);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  async function handleFor(mode="readwrite") {
    const db=await openDb();
    const handle=await new Promise((resolve,reject)=>{const tx=db.transaction(storeName,"readonly"),r=tx.objectStore(storeName).get("snapshot");r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});
    if(!handle)return null;
    if(await handle.queryPermission({mode})==="granted")return handle;
    return null;
  }
  async function savedHandle(){const db=await openDb();return new Promise((resolve,reject)=>{const tx=db.transaction(storeName,"readonly"),r=tx.objectStore(storeName).get("snapshot");r.onsuccess=()=>resolve(r.result||null);r.onerror=()=>reject(r.error);});}
  async function localData(){return chrome.storage.local.get(["videos","settings","draft"])}
  function serialize(data){return JSON.stringify({format:"videomark-backup",version:1,exportedAt:new Date().toISOString(),includesVideoFiles:false,includesLocalFileHandles:false,videos:data.videos||[],settings:data.settings||{},draft:data.draft||{text:"",tag:""}},null,2)}
  async function writeUnlocked(){
    try{
      const handle=await handleFor("readwrite");
      if(!handle){announce("本地自动备份需要重新授权；点击此处重新连接备份文件。");return false;}
      const writable=await handle.createWritable();await writable.write(serialize(await localData()));await writable.close();
      announce(`自动备份已更新：${handle.name}`);return true;
    }catch(e){announce(`本地自动备份暂不可用：${e?.message||"请重新连接备份文件"}`);return false;}
  }
  async function writeCurrent(){
    try{return navigator.locks?await navigator.locks.request("videomark-portable-backup-write",writeUnlocked):await writeUnlocked();}
    catch(e){announce(`本地自动备份暂不可用：${e?.message||"请重新连接备份文件"}`);return false;}
  }
  async function configure(){
    try{
      const existing=await savedHandle();
      if(existing){
        if(await existing.queryPermission({mode:"readwrite"})!=="granted"&&await existing.requestPermission({mode:"readwrite"})!=="granted"){announce("没有获得备份文件权限；笔记仍保存在当前浏览器中。");return false;}
        await autoRestoreIfEmpty();await writeCurrent();return true;
      }
    }catch{}
    if(!window.showSaveFilePicker){announce("当前浏览器不支持自动本地备份文件；仍可使用浏览器内保存和手动备份。");return false;}
    try{
      const handle=await window.showSaveFilePicker({suggestedName:"VideoMark-自动备份.json",types:[{description:"VideoMark 本地备份",accept:{"application/json":[".json"]}}]});
      const permission=await handle.requestPermission({mode:"readwrite"});if(permission!=="granted"){announce("没有获得备份文件权限；笔记仍保存在当前浏览器中。");return false;}
      const db=await openDb();await new Promise((resolve,reject)=>{const tx=db.transaction(storeName,"readwrite");tx.objectStore(storeName).put(handle,"snapshot");tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);});
      await writeCurrent();return true;
    }catch(e){if(e?.name!=="AbortError")announce(`无法连接自动备份文件：${e?.message||"未知错误"}`);return false;}
  }
  async function autoRestoreIfEmpty(){
    try{
      const existing=await savedHandle();if(!existing)return;
      const handle=await handleFor("read");if(!handle){announce("找到本地自动备份；点击‘设置本地自动备份’重新授权后，可读取并继续自动备份。");return;}
      const file=await handle.getFile(),snapshot=JSON.parse(await file.text());
      if(snapshot?.format!=="videomark-backup"||snapshot?.version!==1||!Array.isArray(snapshot.videos))return;
      const current=await localData();
      if((current.videos||[]).length||!snapshot.videos.length)return;
      await chrome.storage.local.set({videos:snapshot.videos,settings:snapshot.settings||{},draft:snapshot.draft||{text:"",tag:""}});
      announce(`已从本地备份恢复 ${snapshot.videos.length} 个视频记录。`);
    }catch(e){announce(`自动读取本地备份失败：${e?.message||"请重新连接备份文件"}`);}
  }
  const api={configure,writeCurrent,handleFor};window.videomarkPortableBackup=api;
  chrome.storage.onChanged.addListener((_changes,area)=>{if(area!=="local")return;clearTimeout(timer);timer=setTimeout(writeCurrent,800);});
  autoRestoreIfEmpty();
})();
