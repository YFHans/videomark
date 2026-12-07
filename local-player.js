const $=id=>document.getElementById(id),params=new URLSearchParams(location.search),recordKey=params.get("key"),seekTo=Number(params.get("time")||0);let videos=[],record=null,handle=null,objectUrl=null,editing=null,settings={submitKey:"ctrlEnter",newlineKey:"shiftEnter"};
let thoughtTime = null, saving = false, draftRevision = 0;
const fmt=s=>{s=Math.floor(Number(s)||0);const h=Math.floor(s/3600),m=Math.floor(s%3600/60),r=s%60;return h?`${String(h).padStart(2,"0")}:${String(m).padStart(2,"0")}:${String(r).padStart(2,"0")}`:`${String(m).padStart(2,"0")}:${String(r).padStart(2,"0")}`};
function db(){return new Promise((resolve,reject)=>{const r=indexedDB.open("videomark-files",1);r.onupgradeneeded=()=>r.result.createObjectStore("handles");r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})}
async function getHandle(id){const d=await db();return new Promise((resolve,reject)=>{const r=d.transaction("handles").objectStore("handles").get(id);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})}
async function putHandle(id,h){const d=await db();return new Promise((resolve,reject)=>{const t=d.transaction("handles","readwrite");t.objectStore("handles").put(h,id);t.oncomplete=resolve;t.onerror=()=>reject(t.error)})}
async function load(){const data=await chrome.storage.local.get(["videos","settings"]);videos=data.videos||[];settings={...settings,...(data.settings||{})};const keyOptions=["enter","ctrlEnter","shiftEnter","altEnter"];if(!keyOptions.includes(settings.submitKey)||!keyOptions.includes(settings.newlineKey)||settings.submitKey===settings.newlineKey)settings={submitKey:"ctrlEnter",newlineKey:"shiftEnter"};$("submit-key").value=settings.submitKey;$("newline-key").value=settings.newlineKey;record=videos.find(v=>v.key===recordKey);if(!record){showStatus("找不到这条视频记录。",true);return}$("title").textContent=record.title;$("path").textContent=record.path||"";render();try{handle=await getHandle(record.id);if(handle)await playHandle(handle)}catch{showStatus("原视频位置不可用，请重新定位文件。",true)}}
async function playHandle(h){if(await h.queryPermission({mode:"read"})!=="granted"&&await h.requestPermission({mode:"read"})!=="granted"){showStatus("需要授权读取视频文件。",true);return}const f=await h.getFile();if(objectUrl)URL.revokeObjectURL(objectUrl);objectUrl=URL.createObjectURL(f);$("video").src=objectUrl;$("video").onloadedmetadata=()=>{if(seekTo){$("video").currentTime=seekTo;$("video").play().catch(()=>{})}};$("path").textContent=f.name;showStatus("已打开本地视频。",false)}
function showStatus(t,e){$("status").textContent=t;$("status").style.color=e?"#a45145":"#71805d"}
function render(){const ns=(record.notes||[]).slice().sort((a,b)=>a.time-b.time);$("count").textContent=`${ns.length} 条`;$("notes").innerHTML=ns.map(n=>`<article class="note"><div class="note-head"><button class="note-time" data-seek="${n.time}">▶ ${fmt(n.time)} <span>跳转</span></button>${n.tag?`<span class="tag">${n.tag}</span>`:""}</div><div class="note-text">${n.text.replace(/[&<>]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;"}[c]))}</div><div class="note-actions"><button data-edit="${n.id}">编辑</button><button data-delete="${n.id}">删除</button></div></article>`).join("")||'<div class="empty">还没有标记</div>'}
function showTime(time) {
  $("stamp").textContent = fmt(time);
  $("stamp").dataset.seconds = time;
}
function beginThought() {
  if (editing || thoughtTime !== null || !$("video").src) return;
  thoughtTime = $("video").currentTime;
  showTime(thoughtTime);
}
function onDraftInput() {
  draftRevision++;
  if (editing) return;
  if ($("text").value.trim() || $("tag").value.trim()) beginThought();
  else thoughtTime = null;
}
async function save() {
  const text = $("text").value.trim(), tag = $("tag").value.trim();
  if (!record || !text || saving) return;
  const revision = draftRevision;
  let time = thoughtTime ?? $("video").currentTime;
  let note = editing ? record.notes.find(n => n.id === editing) : null;
  if (note) {
    const value = prompt("调整时间点（例如 01:23）：",fmt(note.time));
    if (value == null) return;
    if (!/^\d{1,2}:\d{2}(:\d{2})?$/.test(value.trim())) {
      showStatus("时间格式不正确。",true);
      return;
    }
    time = value.split(":").reduce((seconds, part) => seconds * 60 + Number(part), 0);
    Object.assign(note, {text,tag,time,updatedAt:new Date().toISOString()});
  } else {
    record.notes.push({id:crypto.randomUUID(),time,text,tag,createdAt:new Date().toISOString()});
  }
  saving = true;
  try {
    await persist();
    editing = null;
    $("edit-title").textContent = "记一条想法";
    if (revision === draftRevision) {
      thoughtTime = null;
      $("text").value = "";
      $("tag").value = "";
    }
    showStatus("已自动保存。",false);
    render();
  } catch {
    showStatus("暂时无法保存，请重试。",true);
  } finally {
    saving = false;
  }
}
async function persist(){const i=videos.findIndex(v=>v.key===record.key);videos[i]=record;await chrome.storage.local.set({videos})}
$("video").addEventListener("timeupdate",()=>{if (!editing && thoughtTime === null) showTime($("video").currentTime);});
$("save").addEventListener("click",save);
$("text").addEventListener("focus",beginThought);
$("tag").addEventListener("focus",beginThought);
$("text").addEventListener("input",onDraftInput);
$("tag").addEventListener("input",onDraftInput);
$("settings-toggle").addEventListener("click",()=>{$("settings-panel").hidden=!$("settings-panel").hidden;});$("settings-close").addEventListener("click",()=>$("settings-panel").hidden=true);
async function saveSettings(changed){const submit=$("submit-key").value,newline=$("newline-key").value;if(submit===newline){$(changed==="submitKey"?"submit-key":"newline-key").value=settings[changed];$("shortcut-error").textContent="这两个操作不能使用同一个快捷键，请换一个。";$("shortcut-error").style.color="#a45145";return}settings={submitKey:submit,newlineKey:newline};await chrome.storage.local.set({settings});$("shortcut-error").textContent="快捷键已保存。两项设置不能相同。";$("shortcut-error").style.color="#71805d"}$("submit-key").addEventListener("change",()=>saveSettings("submitKey"));$("newline-key").addEventListener("change",()=>saveSettings("newlineKey"));
const shortcutMatches=(e,key)=>e.key==="Enter"&&((key==="enter"&&!e.ctrlKey&&!e.shiftKey&&!e.altKey)||(key==="ctrlEnter"&&e.ctrlKey&&!e.shiftKey&&!e.altKey)||(key==="shiftEnter"&&e.shiftKey&&!e.ctrlKey&&!e.altKey)||(key==="altEnter"&&e.altKey&&!e.ctrlKey&&!e.shiftKey));
$("text").addEventListener("keydown",e=>{if(e.key!=="Enter"||e.repeat||e.isComposing||e.keyCode===229)return;if(shortcutMatches(e,settings.newlineKey)){e.preventDefault();const t=e.currentTarget,s=t.selectionStart,end=t.selectionEnd;t.setRangeText("\n",s,end,"end");return}if(shortcutMatches(e,settings.submitKey)){e.preventDefault();return save()}});
$("notes").addEventListener("click",async e=>{
  const button = e.target.closest("[data-seek],[data-edit],[data-delete]");
  if (!button || !record) return;
  if (button.dataset.seek !== undefined) {
    $("video").currentTime = Number(button.dataset.seek);
    return;
  }
  if (saving) return;
  const note = record.notes.find(n => n.id === (button.dataset.edit || button.dataset.delete));
  if (!note) return;
  if (button.dataset.delete) {
    record.notes = record.notes.filter(n => n.id !== note.id);
    await persist();
    render();
    return;
  }
  editing = note.id;
  thoughtTime = null;
  $("text").value = note.text;
  $("tag").value = note.tag || "";
  showTime(note.time);
  $("edit-title").textContent = "编辑想法";
});
$("relink").addEventListener("click",async()=>{try{if(window.showOpenFilePicker){const[h]=await showOpenFilePicker({multiple:false});await putHandle(record.id,h);handle=h;record.path=(await h.getFile()).name;await persist();await playHandle(h)}else $("file").click()}catch(e){if(e.name!=="AbortError")showStatus("无法定位文件。",true)}});
$("file").addEventListener("change",async e=>{const f=e.target.files?.[0];if(!f)return;showStatus("当前浏览器不支持保存文件授权；此页面会话内可播放。",true);if(objectUrl)URL.revokeObjectURL(objectUrl);objectUrl=URL.createObjectURL(f);$("video").src=objectUrl});
$("export").addEventListener("click",()=>{const content=`---\ntitle: ${JSON.stringify(record.title)}\nsource: ${JSON.stringify(record.path||"")}\nwatched: ${record.date||""}\nformat: videomark-v1\n---\n\n${(record.notes||[]).slice().sort((a,b)=>a.time-b.time).map(n=>`## ${fmt(n.time)}${n.tag?` [${n.tag}]`:""}\n\n${n.text}\n`).join("\n")}`;const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([content],{type:"text/markdown"}));a.download=`${record.title}.md`;a.click()});load();
