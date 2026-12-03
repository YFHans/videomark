(() => {
  const scan = root => {
    const found = [...root.querySelectorAll?.("video") || []];
    for (const el of root.querySelectorAll?.("*") || []) {
      if (el.shadowRoot) found.push(...scan(el.shadowRoot));
      if (el.tagName === "IFRAME") { try { if (el.contentDocument) found.push(...scan(el.contentDocument)); } catch {} }
    }
    return found;
  };
  const getVideo = () => scan(document).filter(v=>v.getClientRects().length>0&&v.offsetWidth>0&&v.offsetHeight>0)
    .sort((a,b)=>(b.videoWidth*b.videoHeight)-(a.videoWidth*a.videoHeight))[0]||null;
  const meta = names => { for (const name of names) { const m=document.querySelector(`meta[property="${name}"],meta[name="${name}"]`); if(m?.content)return m.content; } return ""; };
  const jsonLd = () => { for(const s of document.querySelectorAll('script[type="application/ld+json"]'))try{const x=JSON.parse(s.textContent);const o=Array.isArray(x)?x[0]:x; if(o)return o;}catch{} return {}; };
  const title = video => {
    const platform=document.querySelector("[data-e2e='video-desc'],[data-e2e='video-title'],[class*='video-desc'],[class*='note-text']")?.textContent?.trim();
    return meta(["og:title","twitter:title"]) || platform || jsonLd().name || document.title || location.hostname;
  };
  const author = () => {
    const direct=meta(["author","og:video:tag","twitter:creator"]); if(direct)return direct.replace(/^@/,"");
    const data=jsonLd().author; if(typeof data==="string")return data; if(data?.name)return data.name;
    const selectors=["[data-e2e='video-author-nickname']","[data-e2e='user-info-nickname']","[data-testid*='author']","[class*='author-name']","[class*='user-name']","a[href*='/user/profile/']","a[href*='/user/']"];
    for(const sel of selectors){for(const e of document.querySelectorAll(sel)){const text=e?.textContent?.trim();if(text&&text.length<80&&!/关注|粉丝|作者/.test(text))return text;}}
    return "";
  };
  const thumbnail = video => video?.poster || meta(["og:image","twitter:image","twitter:image:src"]) || jsonLd().thumbnailUrl ||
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
    const seek=()=>{const v=getVideo();if(v&&v.readyState>0){v.currentTime=Math.max(0,Math.min(v.duration||Infinity,target));return;}if(++tries<80)setTimeout(seek,250)};seek();
  };
  chrome.runtime.onMessage.addListener((message,_sender,reply)=>{
    if(message?.type!=="videomark:command")return;
    const video=getVideo();if(!video){reply({ok:false,error:"当前页面还没有可读取的播放器。"});return;}
    if(message.command==="probe")reply(info(video));
    else if(message.command==="capture"){video.pause();reply(info(video));}
    else if(message.command==="seek"){video.currentTime=Math.max(0,Math.min(video.duration||Infinity,Number(message.time)||0));reply({ok:true});}
    else if(message.command==="play"){video.play().then(()=>reply({ok:true})).catch(()=>reply({ok:false}));return true;}
    else if(message.command==="pause"){video.pause();reply({ok:true});}
  });
  jumpFromHistory();
})();
