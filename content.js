(() => {
  const scan = root => {
    const found = [...root.querySelectorAll?.("video") || []];
    for (const el of root.querySelectorAll?.("*") || []) {
      if (el.shadowRoot) found.push(...scan(el.shadowRoot));
      if (el.tagName === "IFRAME") { try { if (el.contentDocument) found.push(...scan(el.contentDocument)); } catch {} }
    }
    return found;
  };
  const inYoutubePlayer=v=>{for(let e=v;e;){if(e.matches?.("ytd-player,#movie_player,.html5-video-player"))return true;const root=e.getRootNode?.();e=e.parentElement||root?.host||null;}return false;};
  const getVideo = () => scan(document).filter(v=>v.getClientRects().length>0&&v.offsetWidth>0&&v.offsetHeight>0)
    .map(v=>{let modal=0;for(let e=v;e&&e!==document.body;){if(e.matches?.('[role="dialog"],[aria-modal="true"],[class*="modal" i],[class*="dialog" i]')){modal=1;break;}const root=e.getRootNode?.();e=e.parentElement||root?.host||null;}const r=v.getBoundingClientRect(),area=r.width*r.height,player=/(^|\.)youtube\.com$/.test(location.hostname)&&inYoutubePlayer(v)?6:1;return {v,score:area*player*(modal?5:1)*(v.paused?1:1.15)}})
    .sort((a,b)=>b.score-a.score)[0]?.v||null;
  const meta = names => { for (const name of names) { const m=document.querySelector(`meta[property="${name}"],meta[name="${name}"]`); if(m?.content)return m.content; } return ""; };
  const jsonLd = () => { for(const s of document.querySelectorAll('script[type="application/ld+json"]'))try{const x=JSON.parse(s.textContent);const o=Array.isArray(x)?x[0]:x; if(o)return o;}catch{} return {}; };
  const title = video => {
    const firstText=selectors=>{for(const selector of selectors){const el=document.querySelector(selector),text=el?.getAttribute?.("content")||el?.textContent||"";if(text.trim())return text.trim();}return "";};
    const clean=value=>String(value||"").replace(/\s+/g," ").replace(/\s*[-|_]\s*(?:哔哩哔哩(?:_bilibili)?|YouTube)\s*$/i,"").trim();
    const host=location.hostname,isBilibili=/(^|\.)bilibili\.com$/.test(host)||host==="b23.tv",isYoutube=/(^|\.)youtube\.com$/.test(host)||host==="youtu.be";
    // Keep Bilibili's multipart navigation and YouTube's surrounding page text
    // out of the title. Their page-level share metadata describes the video itself.
    const value=isBilibili
      ? firstText(["meta[property='og:title']","meta[name='title']","meta[name='twitter:title']"])||jsonLd().name||document.title
      : isYoutube
        ? firstText(["ytd-watch-metadata #title h1 yt-formatted-string","ytd-watch-metadata h1 yt-formatted-string","ytd-watch-metadata h1","meta[property='og:title']","meta[name='title']","meta[name='twitter:title']"])||jsonLd().name||document.title
      : firstText(["[data-e2e='video-title']","[data-e2e='video-desc']","[data-testid='note-title']","#detail-title","meta[property='og:title']","meta[name='twitter:title']"])||jsonLd().name||document.title;
    return clean(value)||location.hostname;
  };
  const author = () => {
    if(/(^|\.)youtube\.com$/.test(location.hostname)||location.hostname==="youtu.be"){
      for(const selector of ["ytd-watch-metadata ytd-channel-name a","ytd-watch-metadata #channel-name a","ytd-video-owner-renderer #channel-name a","#owner #channel-name a","#upload-info ytd-channel-name a"]){const value=document.querySelector(selector)?.textContent?.trim();if(value)return value;}
    }
    const direct=meta(["author","twitter:creator"]); if(direct)return direct.replace(/^@/,"");
    const data=jsonLd().author; if(typeof data==="string")return data; if(data?.name)return data.name;
    const selectors=["[data-e2e='video-author-nickname']","[data-e2e='user-info-nickname']","[data-testid*='author']","[class*='author-name']","[class*='user-name']","a[href*='/user/profile/']","a[href*='/user/']"];
    for(const sel of selectors){for(const e of document.querySelectorAll(sel)){const text=e?.textContent?.trim();if(text&&text.length<80&&!/关注|粉丝|作者/.test(text))return text;}}
    return "";
  };
  const thumbnail = video => meta(["og:image","twitter:image","twitter:image:src"]) || video?.poster || jsonLd().thumbnailUrl ||
    document.querySelector("[data-e2e='video-cover'] img, [class*='cover'] img, [class*='poster'] img, img[class*='cover'], img[class*='poster']")?.currentSrc || "";
  const identity = video => {
    const page=new URL(location.href),id=page.searchParams.get("modal_id")||page.searchParams.get("item_id")||page.searchParams.get("video_id")||page.searchParams.get("v")||page.pathname.match(/\/(?:video|note|explore)\/([\w-]+)/)?.[1]||page.pathname.match(/\/(BV[\w]+)/i)?.[1]||"";
    let direct="";for(let el=video;el&&el!==document.body;el=el.parentElement){const a=el.querySelector?.("a[href*='/video/'],a[href*='modal_id='],a[href*='/explore/']");if(a){direct=a.href;break;}}
    const url=direct||location.href,match=url.match(/(?:\/video\/|\/explore\/|modal_id=|item_id=|video_id=)([\w-]+)/),douyin=/douyin|iesdouyin/.test(location.hostname);
    return {url,videoId:id||match?.[1]||(douyin?video.currentSrc?.split("?")[0]||"":"")};
  };
  const info = video => {const source=identity(video);return {ok:true,time:video.currentTime||0,title:title(video),url:source.url,videoId:source.videoId,duration:video.duration||null,thumbnail:thumbnail(video),author:author()};};
  const jumpFromHistory = () => {
    const u=new URL(location.href),target=Number(u.searchParams.get("videomark_seek"));if(!Number.isFinite(target))return;
    u.searchParams.delete("videomark_seek");history.replaceState(null,"",u.href);let tries=0;
    const seek=()=>{const v=getVideo();if(v&&v.readyState>=1){try{const end=Number.isFinite(v.duration)?v.duration:Infinity,point=Math.max(0,Math.min(end,target));v.currentTime=point;if(Math.abs(v.currentTime-point)<1||tries>8)return;}catch{}}if(++tries<80)setTimeout(seek,250)};seek();
  };
  const watchPageChanges=()=>{try{if(window!==window.top)return;}catch{return;}let last="";const signature=()=>{const v=document.querySelector("video");return [location.href,document.title,meta(["og:title"]),document.querySelector("ytd-watch-metadata h1")?.textContent?.trim()||"",v?.currentSrc||"",v?.poster||""].join("\n")};setInterval(()=>{const next=signature();if(!last){last=next;return;}if(next!==last){last=next;chrome.runtime.sendMessage({type:"videomark:page-changed"}).catch(()=>{});}},700);};
  chrome.runtime.onMessage.addListener((message,_sender,reply)=>{
    if(message?.type!=="videomark:command")return;
    const video=getVideo();if(!video){reply({ok:false,error:"当前页面还没有可读取的播放器。"});return;}
    if(message.command==="probe")reply(info(video));
    else if(message.command==="capture"){reply({...info(video),paused:video.paused});}
    else if(message.command==="seek"){video.currentTime=Math.max(0,Math.min(video.duration||Infinity,Number(message.time)||0));reply({ok:true});}
    else if(message.command==="play"){video.play().then(()=>reply({ok:true})).catch(()=>reply({ok:false}));return true;}
    else if(message.command==="pause"){video.pause();if(!video.paused)video.pause();reply({ok:true,paused:video.paused});}
  });
  jumpFromHistory();
  watchPageChanges();
})();
