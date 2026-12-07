const $ = id => document.getElementById(id);
const state = { source: null, localUrl: null, videos: [], editingId: null, thoughtStart: null, draftRevision: 0, saving: false, settings: {submitKey:"ctrlEnter",newlineKey:"shiftEnter"} };
const key = source => source?.kind === "local" ? `local:${source.id}` : `web:${canonicalVideoUrl(source?.url || "")}${source?.videoId?`#${source.videoId}`:""}`;
const localDate = () => {const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;};
const fmt = seconds => {
  if (!Number.isFinite(seconds)) return "00:00";
  const s = Math.floor(Math.max(0, seconds)), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
  return h ? `${String(h).padStart(2,"0")}:${String(m).padStart(2,"0")}:${String(r).padStart(2,"0")}` : `${String(m).padStart(2,"0")}:${String(r).padStart(2,"0")}`;
};
const parseTime = value => value.split(":").reduce((n, part) => n * 60 + Number(part || 0), 0);
const esc = value => String(value || "").replace(/[&<>"']/g, ch => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
const cleanAuthor = value => {const s=String(value||"").trim().replace(/^@/,"");return /^(我的|我|首页|关注|朋友|消息|作者|抖音|小红书|粉丝|赞|收藏|分享|评论)$/.test(s)?"":s;};
const cleanVideoTitle = value => {const s=String(value||"").trim();return /^(清屏|展开|收起|倍速|智能|弹幕|评论|分享|收藏|关注|播放|暂停|下一章|章节要点)$/.test(s)?"":s;};
const isSocialHost = host => /(^|\.)(douyin\.com|iesdouyin\.com|xiaohongshu\.com|xhslink\.com)$/.test(host||"");
const cleanPageUrl = value => {try{const u=new URL(value);u.searchParams.delete("videomark_seek");return u.href;}catch{return value||"";}};
const isBilibiliUrl = value => {try{return /(^|\.)(bilibili\.com|b23\.tv)$/.test(new URL(value).hostname);}catch{return false;}};
function canonicalVideoUrl(value){
  const clean=cleanPageUrl(value);if(!isBilibiliUrl(clean))return clean;
  try{const u=new URL(clean),bvid=u.pathname.match(/\/(BV[\w]+)/i)?.[1];if(!bvid)return clean;const part=u.searchParams.get("p");u.pathname=`/video/${bvid}/`;u.search="";if(part)u.searchParams.set("p",part);return u.href;}catch{return clean;}
}
function bilibiliIdentity(value,videoId=""){
  try{const u=new URL(value),bvid=String(videoId||u.pathname.match(/\/(BV[\w]+)/i)?.[1]||u.searchParams.get("bvid")||"").toLowerCase();if(!bvid)return "";return `${bvid}|p=${u.searchParams.get("p")||"1"}`;}catch{return "";}
}
function findWebRecord(url,videoId="",host=""){
  const canonical=canonicalVideoUrl(url),bilibili=isBilibiliUrl(canonical)||/bilibili|b23\.tv/i.test(host),identity=bilibili?bilibiliIdentity(canonical,videoId):"";
  return state.videos.find(v=>v.kind==="web"&&(bilibili&&identity?bilibiliIdentity(v.url,v.videoId)===identity:canonicalVideoUrl(v.url)===canonical&&(v.videoId||"")===(videoId||"")))||null;
}
function openHandleDb(){return new Promise((resolve,reject)=>{const r=indexedDB.open("videomark-files",1);r.onupgradeneeded=()=>r.result.createObjectStore("handles");r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});}
async function saveHandle(id,handle){const db=await openHandleDb();return new Promise((resolve,reject)=>{const tx=db.transaction("handles","readwrite");tx.objectStore("handles").put(handle,id);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);});}
async function chooseLocalFile(){try{if(!window.showOpenFilePicker){$("file").click();return;}const [handle]=await window.showOpenFilePicker({multiple:false,types:[{description:"视频文件",accept:{"video/*":[".mp4",".mkv",".webm",".mov",".avi"]}}]});const f=await handle.getFile();const id=`${f.name}:${f.size}:${f.lastModified}`;await saveHandle(id,handle);useLocalFile(f,id);}catch(e){if(e.name!=="AbortError")status("无法打开所选文件。",true);}}
function useLocalFile(file,id){if(state.localUrl)URL.revokeObjectURL(state.localUrl);state.localUrl=URL.createObjectURL(file);id ||= `${file.name}:${file.size}:${file.lastModified}`;const record=state.videos.find(v=>v.key===`local:${id}`)||{kind:"local",id,path:file.name,title:file.name.replace(/\.[^.]+$/, ""),date:localDate(),notes:[]};record.key=`local:${id}`;setSource(record);persist(record);status("本地录屏已打开；保存想法后会出现在视频历史中。",false);$("local-video").onloadedmetadata=()=>{try{const c=document.createElement("canvas");c.width=320;c.height=180;c.getContext("2d").drawImage($("local-video"),0,0,320,180);record.thumbnail=c.toDataURL("image/jpeg",.65);persist(record);}catch{}};}

async function load() {
  const data = await chrome.storage.local.get(["videos", "draft", "settings"]);
  state.videos = data.videos || [];
  state.settings = {...state.settings,...(data.settings||{})};
  const keyOptions=["enter","ctrlEnter","shiftEnter","altEnter"];
  if(!keyOptions.includes(state.settings.submitKey)||!keyOptions.includes(state.settings.newlineKey)||state.settings.submitKey===state.settings.newlineKey)state.settings={submitKey:"ctrlEnter",newlineKey:"shiftEnter"};
  $("submit-key").value=state.settings.submitKey;$("newline-key").value=state.settings.newlineKey;
  if (data.draft) { $("note-text").value = data.draft.text || ""; $("tag-input").value = data.draft.tag || ""; }
  await detectTab();
}
function frameVideoCommand(command,time){
  const scan=root=>{const out=[...root.querySelectorAll?.("video")||[]];for(const el of root.querySelectorAll?.("*")||[]){if(el.shadowRoot)out.push(...scan(el.shadowRoot));if(el.tagName==="IFRAME"){try{if(el.contentDocument)out.push(...scan(el.contentDocument))}catch{}}}return out};
  const visible=v=>v.getClientRects().length&&v.offsetWidth>0&&v.offsetHeight>0&&getComputedStyle(v).visibility!=="hidden"&&getComputedStyle(v).display!=="none";
  const inYoutubePlayer=v=>{for(let e=v;e;){if(e.matches?.("ytd-player,#movie_player,.html5-video-player"))return true;const root=e.getRootNode?.();e=e.parentElement||root?.host||null;}return false;};
  const list=scan(document).filter(visible).map(v=>{let modal=0;for(let e=v;e&&e!==document.body;){if(e.matches?.('[role="dialog"],[aria-modal="true"],[class*="modal" i],[class*="dialog" i]')){modal=1;break;}const root=e.getRootNode?.();e=e.parentElement||root?.host||null;}const r=v.getBoundingClientRect(),area=r.width*r.height,player=/(^|\.)youtube\.com$|^youtu\.be$/.test(location.hostname)&&inYoutubePlayer(v)?6:1;return {v,score:area*player*(modal?5:1)*(v.paused?1:1.15)};}).sort((a,b)=>b.score-a.score);
  const chosen=list[0],v=chosen?.v;if(!v){const social=/douyin|iesdouyin|xiaohongshu|xhslink/.test(location.hostname),modal=document.querySelector('[role="dialog"],[aria-modal="true"],[class*="modal" i],[class*="dialog" i]'),scope=modal||document,a=[...scope.querySelectorAll("[data-e2e='video-author-nickname'],[data-e2e='user-info-nickname'],[class*='author-name'],[class*='nickname'],a[href*='/user/']")].find(e=>e.getClientRects().length),raw=a?.getAttribute("aria-label")||a?.getAttribute("title")||a?.textContent?.trim()||"",name=raw.replace(/^@/,"").replace(/\s+/g," "),valid=name.length<80&&!/^(我的|首页|关注|朋友|消息|我|作者|抖音|小红书|粉丝|赞|收藏|分享|评论|私信)$/.test(name)&&!/关注|粉丝|获赞|私信/.test(name)?name:"",img=scope.querySelector("[data-e2e='video-cover'] img,[data-testid*='cover'] img,[class*='video-cover'] img");const u=new URL(location.href),videoId=u.searchParams.get("modal_id")||u.searchParams.get("item_id")||u.searchParams.get("video_id")||u.searchParams.get("v")||u.pathname.match(/\/(?:video|note|explore)\/([\w-]+)/)?.[1]||"";return {ok:false,author:valid,thumbnail:img?.currentSrc||"",title:scope.querySelector("[data-e2e='video-desc'],[data-e2e='video-title']")?.textContent?.trim()||"",videoId,url:location.href,hasModal:!!modal};}if(command==="seek")v.currentTime=Math.max(0,Math.min(v.duration||Infinity,Number(time)||0));
  const meta=names=>{for(const n of names){const e=document.querySelector(`meta[property="${n}"],meta[name="${n}"]`);if(e?.content)return e.content}return ""};
  const roots=[];for(let el=v.parentElement,depth=0;el&&el!==document.body&&depth<9;el=el.parentElement,depth++){if(el.querySelectorAll("video").length<=1)roots.push(el);if(el.matches?.('[role="dialog"],[aria-modal="true"],[class*="modal" i],[class*="dialog" i]'))break;}
  const validText=e=>{const t=(e?.getAttribute?.("aria-label")||e?.getAttribute?.("title")||e?.textContent||"").trim().replace(/\s+/g," ").replace(/^@/,"");return t&&t.length<80&&!/^(我的|首页|关注|朋友|消息|我|作者|抖音|小红书|粉丝|赞|收藏|分享|评论|私信)$/.test(t)&&!/关注|粉丝|获赞|私信|作品\s*\d/.test(t)?t:""};
  const scopedText=selectors=>{for(const root of roots)for(const selector of selectors)for(const el of root.querySelectorAll(selector)){const t=validText(el);if(t&&visible(el))return t;}return ""};
  const url=new URL(location.href),videoId=url.searchParams.get("modal_id")||url.searchParams.get("item_id")||url.searchParams.get("video_id")||url.searchParams.get("v")||url.pathname.match(/\/(?:video|note|explore)\/([\w-]+)/)?.[1]||url.pathname.match(/\/(BV[\w]+)/i)?.[1]||"";
  const social=/douyin|iesdouyin|xiaohongshu|xhslink/.test(location.hostname),youtube=/(^|\.)youtube\.com$|^youtu\.be$/.test(location.hostname);
  const profileAuthor=()=>{for(const root of roots){for(const link of root.querySelectorAll("a[href*='/user/'],a[href*='/profile/']")){for(const el of [link,link.parentElement,link.parentElement?.parentElement]){if(!el||!visible(el))continue;const raw=(el.getAttribute?.("aria-label")||el.getAttribute?.("title")||el.textContent||"").trim().replace(/^@/,"").replace(/\s+/g," ");const cleaned=raw.replace(/\s*[·•].*$/," ").replace(/(?:已?关注|关注|粉丝|获赞|私信).*$/," ").trim();if(cleaned&&cleaned.length<50&&!/^(我的|我|首页|消息|作者|抖音|小红书)$/.test(cleaned))return cleaned;}}}return ""};
  const validTitle=value=>{const t=String(value||"").trim().replace(/\s+/g," ").replace(/\s*[-|_]\s*(?:哔哩哔哩(?:_bilibili)?|YouTube)\s*$/i,"").trim();return t&&t.length>1&&t.length<500&&!/^(清屏|展开|收起|倍速|智能|弹幕|评论|分享|收藏|关注|播放|暂停|下一章|章节要点)$/.test(t)?t:""};
  const scopedTitle=selectors=>{for(const root of roots)for(const selector of selectors)for(const el of root.querySelectorAll(selector)){if(!visible(el))continue;const t=validTitle(el.getAttribute?.("content")||el.textContent);if(t)return t;}return ""};
  const pageTitle=selectors=>{for(const selector of selectors){const el=document.querySelector(selector);if(!el||!visible(el))continue;const t=validTitle(el.getAttribute?.("content")||el.textContent);if(t)return t;}return ""};
  const youtubeAuthor=()=>pageTitle(["ytd-watch-metadata ytd-channel-name a","ytd-watch-metadata #channel-name a","ytd-video-owner-renderer #channel-name a","#owner #channel-name a","#upload-info ytd-channel-name a"]);
  const author=youtube?(youtubeAuthor()||meta(["author","twitter:creator"])):scopedText(["[data-e2e='video-author-nickname']","[data-e2e='user-info-nickname']","[data-testid*='author']","[class*='nickname']","[class*='author-name']","[class*='user-name']","[class*='user-info']","[class*='author']","a[href*='/user/profile/']","a[href*='/user/']","a[href*='/profile/']"])||profileAuthor()||(!social?meta(["author","twitter:creator"]):"");
  // Use page-level video metadata first: visible title selectors can match a
  // Bilibili P-part label or stale/neighboring text during YouTube SPA changes.
  const biliTitle=()=>validTitle(meta(["og:title","title","twitter:title"])||document.title);
  const youtubeTitle=()=>pageTitle(["ytd-watch-metadata #title h1 yt-formatted-string","ytd-watch-metadata h1 yt-formatted-string","ytd-watch-metadata h1"])||validTitle(meta(["og:title","title","twitter:title"])||document.title);
  const douyinTitle=()=>scopedTitle(["[data-e2e='video-title']","[data-e2e='video-desc']","[class*='video-desc']"]);
  const xhsTitle=()=>scopedTitle(["#detail-title","[data-testid='note-title']","[class*='note-title']",".note-detail .title","h1"]);
  const hostname=location.hostname;
  const title=/bilibili\.com$|^b23\.tv$/.test(hostname)?biliTitle():(/(^|\.)youtube\.com$|^youtu\.be$/.test(hostname)?youtubeTitle():social?validTitle(/xiaohongshu|xhslink/.test(hostname)?xhsTitle():douyinTitle()):validTitle(meta(["og:title","twitter:title"])||document.title));
  let thumbnail=youtube?meta(["og:image","twitter:image"]):"";
  if(social&&v.readyState>=2&&v.videoWidth){try{const c=document.createElement("canvas");c.width=320;c.height=180;c.getContext("2d").drawImage(v,0,0,320,180);thumbnail=c.toDataURL("image/jpeg",.62)}catch{}}
  if(!thumbnail&&social){for(const root of roots){const img=root.querySelector("[data-e2e='video-cover'] img,[data-testid*='cover'] img,[class*='video-cover'] img,[class*='poster'] img,[class*='cover'] img");if(img&&visible(img)&&img.currentSrc){thumbnail=img.currentSrc;break;}}}
  thumbnail||=v.poster||"";
  thumbnail||=(!social?meta(["og:image","twitter:image"]):"")||"";
  return {ok:true,time:v.currentTime||0,paused:v.paused,title,url:location.href,videoId:videoId||(/douyin|iesdouyin/.test(location.hostname)?v.currentSrc?.split("?")[0]||"":""),duration:v.duration||null,thumbnail,author,score:chosen.score};
}
async function pageCommand(tabId,command,time=0){
  try{const tab=await chrome.tabs.get(tabId),host=new URL(tab.url).hostname;const frames=await chrome.scripting.executeScript({target:{tabId,allFrames:true},func:frameVideoCommand,args:["probe",0]}),youtube=/(^|\.)youtube\.com$|^youtu\.be$/.test(host);let candidates=frames.filter(x=>x.result?.ok);if(youtube){const main=candidates.filter(x=>x.frameId===0);if(main.length)candidates=main;}candidates.sort((a,b)=>(b.result.score||0)-(a.result.score||0));if(candidates.length){const social=isSocialHost(host),best=candidates[0],main=frames.find(x=>x.frameId===0)?.result,sameVideo=frames.filter(x=>x.frameId===0&&x.result?.videoId&&x.result.videoId===best.result.videoId).map(x=>x.result),extras=youtube?[main].filter(Boolean):social?sameVideo:frames.map(x=>x.result).filter(Boolean),r=command==="probe"?{...best.result}:(await chrome.scripting.executeScript({target:{tabId,frameIds:[best.frameId]},func:frameVideoCommand,args:[command,time]}))[0]?.result;if(r?.ok){r.url=cleanPageUrl(tab.url)||r.url;r.frameUrl=best.result.url;r.videoId=best.result.videoId||r.videoId;r.author||=extras.find(x=>x.author)?.author||"";r.thumbnail||=extras.find(x=>x.thumbnail)?.thumbnail||"";r.title||=extras.find(x=>x.title)?.title||"";return r;}if(command==="seek")return {ok:true};}}catch{}
  try{const tab=await chrome.tabs.get(tabId);if(tab.url&&isSocialHost(new URL(tab.url).hostname))return null;}catch{}
  try{return await chrome.tabs.sendMessage(tabId,{type:"videomark:command",command,time});}catch{return null;}
}
async function detectTab() {
  clearInterval(state.autoProbe);
  clearInterval(state.videoMonitor);
  const [tab] = await chrome.tabs.query({active:true,currentWindow:true});
  state.tabId = tab?.id;
  if(!tab?.url||!/^https?:/.test(tab.url)){state.source=null;showSource();status("切换到视频网页，或选择本地录屏。",false);return;}
  if (tab?.url && /^https?:/.test(tab.url)) {
    const today=localDate(),host=new URL(tab.url).hostname,supported=/(^|\.)(bilibili\.com|b23\.tv|douyin\.com|iesdouyin\.com|xiaohongshu\.com|xhslink\.com|youtube\.com|youtu\.be)$/.test(host);
    try {
      let found=null;if(supported)for(let attempt=0;attempt<8;attempt++){found=await pageCommand(tab.id,"probe");if(found?.ok)break;await new Promise(resolve=>setTimeout(resolve,350));}
      if(found?.ok){if(tab.id!==state.tabId)return;const canonical=canonicalVideoUrl(found.url||tab.url),videoId=found.videoId||"",urlRecord=findWebRecord(canonical,videoId,host),sameUrlFallback=/xiaohongshu|xhslink/.test(host)?state.videos.find(v=>v.kind==="web"&&canonicalVideoUrl(v.url)===canonical):null;let record=urlRecord||sameUrlFallback||{kind:"web",url:canonical,videoId,date:today,notes:[]};const previousKey=record.key;record.url=canonical;record.videoId=videoId;record.key=key(record);if(previousKey&&previousKey!==record.key)state.videos=state.videos.filter(v=>v.key!==previousKey);record.detected=true;record.title=cleanVideoTitle(found.title)||(isSocialHost(host)?"视频标题未读取":cleanVideoTitle(tab.title)||record.title);record.thumbnail=found.thumbnail||record.thumbnail;record.author=cleanAuthor(found.author)||(isSocialHost(host)?"":cleanAuthor(record.author));record.lastViewed=today;await persist(record);if(tab.id!==state.tabId)return;setSource(record);$("time-label").textContent=fmt(found.time);status("已自动识别当前视频。",false);if(host.includes("douyin")||host.includes("iesdouyin"))startDouyinMonitor(tab.id);return;}
    } catch {}
    const saved=(host.includes("douyin")||host.includes("iesdouyin"))?null:findWebRecord(tab.url,"",host);
    state.source=saved||{kind:"web",url:canonicalVideoUrl(tab.url),title:tab.title||"网页视频",date:today,notes:[],detected:false};showSource();
    status(host.includes("douyin")||host.includes("iesdouyin")?"正在等待抖音播放器加载……":"正在等待页面播放器加载……",false);
    if(supported)state.autoProbe=setInterval(async()=>{if(state.tabId!==tab.id){clearInterval(state.autoProbe);return;}const r=await pageCommand(tab.id,"probe");if(!r?.ok)return;clearInterval(state.autoProbe);const url=canonicalVideoUrl(r.url||tab.url),videoId=r.videoId||"";let record=findWebRecord(url,videoId,host)||state.source;record={...record,key:key({url,videoId}),kind:"web",url,videoId,detected:true,title:cleanVideoTitle(r.title)||(isSocialHost(host)?"视频标题未读取":cleanVideoTitle(record.title)),thumbnail:r.thumbnail||record.thumbnail,author:cleanAuthor(r.author)||(isSocialHost(host)?"":cleanAuthor(record.author)),lastViewed:today,notes:record.notes||[]};await persist(record);if(state.tabId===tab.id){setSource(record);$("time-label").textContent=fmt(r.time);status("已识别当前视频。",false);if(host.includes("douyin")||host.includes("iesdouyin"))startDouyinMonitor(tab.id);}},1200);
  }
}
function startDouyinMonitor(tabId){clearInterval(state.videoMonitor);state.videoMonitor=setInterval(async()=>{if(state.tabId!==tabId){clearInterval(state.videoMonitor);return;}const r=await pageCommand(tabId,"probe");if(!r?.ok)return;const url=r.url||state.source?.url,videoId=r.videoId||"",changed=url!==state.source?.url||videoId!==(state.source?.videoId||"");if(changed){let record=state.videos.find(v=>v.kind==="web"&&v.url===url&&(v.videoId||"")===videoId)||{kind:"web",url,videoId,date:localDate(),notes:[]};record={...record,key:key(record),detected:true,title:cleanVideoTitle(r.title)||"视频标题未读取",thumbnail:r.thumbnail||record.thumbnail,author:cleanAuthor(r.author)||"",lastViewed:localDate()};await persist(record);if(state.tabId===tabId){setSource(record);status("已切换到当前抖音视频。",false);}}else if((!state.source.thumbnail&&r.thumbnail)||(!cleanAuthor(state.source.author)&&r.author)){state.source.thumbnail||=r.thumbnail;state.source.author=cleanAuthor(r.author)||"";await persist(state.source);}},1500);}
function setSource(source) {
  state.source = {...source}; showSource(); renderNotes();
}
function showSource() {
  const s = state.source;
  $("video-title").textContent = cleanVideoTitle(s?.title) || (s?.kind==="web"?"视频标题未读取":"打开一个视频页面，或选择本地录屏");
  $("video-author").textContent = s?.author ? `作者：${s.author}` : "";
  $("video-url").textContent = s?.kind === "local" ? s.path : (s?.url || "");
  $("source-kind").textContent = s?.kind === "local" ? "本地录屏" : "网页";
  $("local-video").hidden = s?.kind !== "local";
  const video = $("local-video");
  if (s?.kind === "local" && state.localUrl && video.src !== state.localUrl) video.src = state.localUrl;
  renderNotes();
}
function currentRecord() {
  if (!state.source) return null;
  const k = key(state.source);
  return state.videos.find(v => v.key === k) || {...state.source,key:k,notes:[]};
}
async function persist(record) {
  const idx = state.videos.findIndex(v => v.key === record.key);
  if (!(record.notes||[]).length) { if(idx>=0)state.videos.splice(idx,1); await chrome.storage.local.set({videos:state.videos}); return; }
  if (idx < 0) state.videos.unshift(record); else state.videos[idx] = record;
  await chrome.storage.local.set({videos:state.videos});
}
async function activeTime(source, tabId) {
  if (source.kind === "local") return {time:$("local-video").currentTime || 0,ok:true};
  return tabId ? pageCommand(tabId,"probe") : null;
}
function beginThought() {
  const {source, tabId, thoughtStart} = state;
  if (state.editingId || !source) return null;
  const sourceKey = key(source);
  if (thoughtStart && (thoughtStart.hasDraft || (thoughtStart.sourceKey === sourceKey && thoughtStart.tabId === tabId))) return thoughtStart;
  const thought = {sourceKey, tabId, hasDraft: false};
  state.thoughtStart = thought;
  thought.ready = activeTime(source, tabId).then(result => {
    if (state.thoughtStart !== thought || sourceKey !== key(state.source) || tabId !== state.tabId) return null;
    if (!result?.ok || !Number.isFinite(result.time)) {
      if (!thought.hasDraft) state.thoughtStart = null;
      status("暂时读不到视频时间；继续写也可以，保存时会再读取。",true);
      return null;
    }
    $("time-label").textContent = fmt(result.time);
    status(`想法起点已锁定在 ${fmt(result.time)}。`,false);
    return result.time;
  });
  return thought;
}
function onDraftInput() {
  const text = $("note-text").value, tag = $("tag-input").value;
  state.draftRevision++;
  if (!state.editingId) {
    if (text.trim() || tag.trim()) {
      const thought = beginThought();
      if (thought) thought.hasDraft = true;
    } else {
      state.thoughtStart = null;
    }
  }
  chrome.storage.local.set({draft:{text,tag}});
}
async function saveNote() {
  if (state.saving) return;
  state.saving = true;
  try {
    await saveCurrentNote();
  } catch {
    status("暂时无法保存，请重试。",true);
  } finally {
    state.saving = false;
  }
}
async function saveCurrentNote() {
  const text = $("note-text").value.trim();
  if (!text) { status("先写下一条想法。",true); return; }
  if (!state.source) { status("先连接网页视频或打开本地录屏。",true); return; }
  const tag = $("tag-input").value.trim();
  const {source, tabId, draftRevision, editingId} = state;
  const sourceKey = key(source);
  const thought = editingId ? null : beginThought();
  if (thought && thought.sourceKey !== sourceKey) { status("这段草稿是在另一个视频上开始的。请切回原视频再保存，避免把想法记错视频。",true); return; }
  const [lockedStart, result] = await Promise.all([thought?.ready, activeTime(source, tabId)]);
  const expectedBili = isBilibiliUrl(source.url) ? bilibiliIdentity(source.url) : "";
  const actualBili = expectedBili && result?.ok ? bilibiliIdentity(result.url) : "";
  if (sourceKey !== key(state.source) || tabId !== state.tabId || (actualBili && expectedBili !== actualBili)) {
    status("视频已切换，草稿仍在输入框。请切回原视频再保存。",true);
    return;
  }
  if (state.editingId !== editingId) return;
  const locked = lockedStart != null;
  if(state.source.kind==="web"&&!result?.ok&&(state.source.url||"").match(/douyin|iesdouyin/)){status("正在切换或加载抖音视频。想法保留在输入框里，识别到当前视频后再保存，避免记到上一条。",true);return;}
  let time = lockedStart ?? result?.time;
  if (time == null || (state.source.kind === "web" && result?.ok === false && !locked)) {
    const manual = prompt("暂时无法读取播放器时间。请输入时间，例如 01:23 或 00:01:23：");
    if (manual == null || !/^\d{1,2}:\d{2}(:\d{2})?$/.test(manual.trim())) { status("没有保存：请输入有效时间点。",true); return; }
    time = parseTime(manual.trim());
  }
  if(state.editingId){const prior=currentRecord()?.notes?.find(n=>n.id===state.editingId);const revised=prompt("调整这条笔记的时间点（例如 01:23）：",fmt(prior?.time??time));if(revised==null)return;if(!/^\d{1,2}:\d{2}(:\d{2})?$/.test(revised.trim())){status("时间格式不正确。",true);return;}time=parseTime(revised.trim());}
  if(state.source.kind==="web"&&result?.ok&&result.url){const resultUrl=canonicalVideoUrl(result.url),host=new URL(resultUrl).hostname,changed=resultUrl!==canonicalVideoUrl(state.source.url)||(result.videoId||"")!==(state.source.videoId||"");if(changed){const found=findWebRecord(resultUrl,result.videoId||"",host);state.source=found||{kind:"web",url:resultUrl,videoId:result.videoId||"",title:result.title,thumbnail:result.thumbnail,author:cleanAuthor(result.author),date:localDate(),notes:[]};state.source.url=resultUrl;state.source.videoId=result.videoId||state.source.videoId||"";state.source.detected=true;state.source.key=key(state.source);setSource(state.source);}else{state.source.detected=true;state.source.url=resultUrl;state.source.title=result.title||state.source.title;state.source.thumbnail=result.thumbnail||state.source.thumbnail;state.source.author=cleanAuthor(result.author)||cleanAuthor(state.source.author);}}
  const record = currentRecord();
  if (result?.title) record.title = result.title;
  if (result?.url) record.url = result.url;
  record.date ||= localDate();
  record.notes ||= [];
  if(state.editingId){const old=record.notes.find(n=>n.id===state.editingId);if(old){old.text=text;old.tag=tag;old.time=time;old.manual=!result?.ok&&state.source.kind==="web";old.updatedAt=new Date().toISOString();}state.editingId=null;$("save").textContent="记下并继续";}else record.notes.push({id:crypto.randomUUID(),time,manual:!result?.ok&&!locked&&state.source.kind==="web",text,tag,createdAt:new Date().toISOString()});
  await persist(record);
  if (state.draftRevision === draftRevision) {
    state.thoughtStart = null;
    $("note-text").value = ""; $("tag-input").value = "";
    $("time-label").textContent = fmt(time);
    status("已保存到浏览器。",false);
    await chrome.storage.local.set({draft:{text:"",tag:""}});
  }
  renderNotes();
}
function status(text,error) { $("status").textContent=text; $("status").style.color=error?"#a45145":"#71805d"; }
function renderNotes() {
  const record = currentRecord(), notes = (record?.notes || []).slice().sort((a,b)=>a.time-b.time);
  $("count").textContent = `${notes.length} 条`;
  $("notes").innerHTML = notes.length ? notes.map(n=>`<article class="note"><div class="note-head"><button class="note-time" aria-label="跳回视频 ${fmt(n.time)}" title="跳回视频 ${fmt(n.time)}" data-seek="${n.time}">▶ ${fmt(n.time)} <span>跳转</span></button>${n.tag?`<span class="tag">${esc(n.tag)}</span>`:""}</div><div class="note-text">${esc(n.text)}</div><div class="note-actions"><button data-edit="${esc(n.id)}">编辑</button><button data-delete="${esc(n.id)}">删除</button></div></article>`).join("") : '<div class="empty">还没有标记。看到有想法的地方，就在旁边记一句。</div>';
}
async function seek(time) {
  if (state.source?.kind === "local") { const v=$("local-video"); v.currentTime=time; v.play(); return; }
  try { await pageCommand(state.tabId,"seek",time); }
  catch { status("当前网页播放器暂时不可跳转。",true); }
}
function markdown(record) {
  const link = record.url || record.path || "";
  let host="";try{host=new URL(record.url||"").hostname}catch{}const title=cleanVideoTitle(record.title)||(isSocialHost(host)?"视频标题未读取":"未命名视频");
  return `---\ntitle: ${JSON.stringify(title)}\nsource: ${JSON.stringify(link)}\nwatched: ${record.date || ""}\ntags: []\nformat: videomark-v1\n---\n\n${(record.notes||[]).slice().sort((a,b)=>a.time-b.time).map(n=>`## ${fmt(n.time)}${n.tag?` [${n.tag.replace(/[\]\n]/g,"")}]`:""}\n\n${n.text}\n`).join("\n")}`;
}
function download(name, content, type="text/markdown") {
  const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([content],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}
$("save").addEventListener("click",saveNote);
$("settings-toggle").addEventListener("click",()=>{const open=$("settings-panel").hidden;$("settings-panel").hidden=!open;$("settings-toggle").setAttribute("aria-expanded",String(open));});
$("settings-close").addEventListener("click",()=>{$("settings-panel").hidden=true;$("settings-toggle").setAttribute("aria-expanded","false");});
async function saveSettings(changed){const submit=$("submit-key").value,newline=$("newline-key").value;if(submit===newline){$(changed==="submitKey"?"submit-key":"newline-key").value=state.settings[changed];$("shortcut-error").textContent="这两个操作不能使用同一个快捷键，请换一个。";$("shortcut-error").style.color="#a45145";return;}state.settings={submitKey:submit,newlineKey:newline};await chrome.storage.local.set({settings:state.settings});$("shortcut-error").textContent="快捷键已保存。两项设置不能相同。";$("shortcut-error").style.color="#71805d";}
$("submit-key").addEventListener("change",()=>saveSettings("submitKey"));$("newline-key").addEventListener("change",()=>saveSettings("newlineKey"));
$("history").addEventListener("click",()=>chrome.tabs.create({url:chrome.runtime.getURL("history.html")}));
$("note-text").addEventListener("focus",beginThought);$("tag-input").addEventListener("focus",beginThought);
$("note-text").addEventListener("input",onDraftInput);
const shortcutMatches=(e,key)=>e.key==="Enter"&&((key==="enter"&&!e.ctrlKey&&!e.shiftKey&&!e.altKey)||(key==="ctrlEnter"&&e.ctrlKey&&!e.shiftKey&&!e.altKey)||(key==="shiftEnter"&&e.shiftKey&&!e.ctrlKey&&!e.altKey)||(key==="altEnter"&&e.altKey&&!e.ctrlKey&&!e.shiftKey));
$("note-text").addEventListener("keydown",e=>{if(e.key!=="Enter"||e.repeat||e.isComposing||e.keyCode===229)return;if(shortcutMatches(e,state.settings.newlineKey)){e.preventDefault();const el=e.currentTarget,start=el.selectionStart,end=el.selectionEnd;el.setRangeText("\n",start,end,"end");el.dispatchEvent(new Event("input",{bubbles:true}));return;}if(shortcutMatches(e,state.settings.submitKey)){e.preventDefault();return saveNote();}});
$("tag-input").addEventListener("input",onDraftInput);
$("open-local").addEventListener("click",chooseLocalFile);
$("file").addEventListener("change",e=>{const f=e.target.files?.[0];if(f)useLocalFile(f);});
$("notes").addEventListener("click",async e=>{
  const seekButton=e.target.closest("[data-seek]"); if(seekButton){await seek(Number(seekButton.dataset.seek));return;}
  const edit=e.target.closest("[data-edit]");if(edit){if(state.saving)return;const rec=currentRecord(),note=rec.notes.find(n=>n.id===edit.dataset.edit);if(note){state.thoughtStart=null;state.editingId=note.id;$("note-text").value=note.text;$("tag-input").value=note.tag||"";$("time-label").textContent=fmt(note.time);$("save").textContent="保存修改";status(`编辑中：${fmt(note.time)}。保存时可修改时间点。`,false);}return;}
  const del=e.target.closest("[data-delete]");if(del){const rec=currentRecord();rec.notes=rec.notes.filter(n=>n.id!==del.dataset.delete);await persist(rec);renderNotes();}
});
$("export").addEventListener("click",()=>{
  const rec=currentRecord();if(!rec){status("没有可导出的笔记。",true);return;}
  const base=(rec.title||"video-notes").replace(/[\\/:*?"<>|]/g,"_").slice(0,70);
  download(`${base}.md`,markdown(rec));
});
chrome.storage.onChanged.addListener((changes,area)=>{if(area==="local"&&changes.videos){state.videos=changes.videos.newValue||[];renderNotes();}});
chrome.tabs.onActivated.addListener(()=>detectTab());
chrome.tabs.onUpdated.addListener((tabId,change)=>{if(tabId===state.tabId&&change.url)detectTab();});
let pageChangeTimer;
chrome.runtime.onMessage.addListener((message,sender)=>{if(message?.type!=="videomark:page-changed"||sender.tab?.id!==state.tabId)return;clearTimeout(pageChangeTimer);pageChangeTimer=setTimeout(()=>detectTab(),350);});
load();
