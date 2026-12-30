"use strict";
const IceHost=(()=>{
  const root=document.getElementById("game");
  const standalone=location.protocol==="file:"&&!window.toy;
  const author="305845535";
  const videoTitle="别人用冰块搓歌，我搓了个音游";
  const pinned="BV1jWS4zLEEK";
  const supported=new Set();
  const script=document.getElementById("toy-sdk");
  const wait=(promise,ms=4800)=>new Promise((resolve,reject)=>{
    const t=setTimeout(()=>reject(Error("请求超时，请稍后再试。")),ms);
    Promise.resolve(promise).then(v=>{clearTimeout(t);resolve(v)},e=>{clearTimeout(t);reject(e)});
  });
  async function has(name,api=window.toy){
    if(typeof api?.[name]!=="function"||typeof api.isSupport!=="function")return false;
    try{return await wait(api.isSupport(name),1800)===true}catch{return false}
  }
  const can=name=>supported.has(name)&&typeof window.toy?.[name]==="function";
  let generation=0,revision=0,off=null,resizeTimer,connected=false;
  root.classList.add("hosted");
  function layout(state){
    const v=state?.viewport,s=state?.safeArea;
    if(!(v?.width>0&&v?.height>0&&s))return;
    const px=x=>Number.isFinite(x)&&x>=0?x:0;
    if(px(s.left)+px(s.right)>=v.width||px(s.top)+px(s.bottom)>=v.height)return;
    revision++;
    const css=document.documentElement.style;
    for(const k of ["top","right","bottom","left"])css.setProperty("--toy-"+k,px(s[k])+"px");
    css.setProperty("--toy-w",v.width+"px");
    css.setProperty("--toy-h",v.height+"px");
    window.dispatchEvent(new Event("toy-layout"));
  }
  async function refresh(){
    const api=window.toy,id=generation,r=++revision;
    if(!connected||!await has("getContainerState",api)||id!==generation)return;
    try{
      const state=await wait(api.getContainerState());
      if(id===generation&&r===revision)layout(state);
    }catch{}
  }
  function stop(){
    generation++;connected=false;clearTimeout(resizeTimer);
    if(typeof off==="function")try{off()}catch{}
    off=null;supported.clear();
  }
  async function connect(){
    const api=window.toy;
    if(!api||standalone||connected)return;
    connected=true;
    const id=++generation;
    for(const m of ["navigate","getRankList","getMyRank","submitScore","saveMediaToAlbum","saveImageToAlbum","sharePicture"]){
      has(m,api).then(ok=>{if(ok&&id===generation)supported.add(m)});
    }
    if(await has("onContainerChange",api)&&id===generation){
      try{off=api.onContainerChange(s=>{if(id===generation)layout(s)})}catch{}
    }
    if(id===generation)refresh();
  }
  function resize(){
    clearTimeout(resizeTimer);
    if(!off&&connected)resizeTimer=setTimeout(refresh,160);
  }
  window.addEventListener("resize",resize);
  window.addEventListener("pagehide",stop);
  window.addEventListener("pageshow",connect);
  window.addEventListener("focus",connect);
  if(script)script.addEventListener("load",()=>{connect();window.dispatchEvent(new Event("toy-ready"))});
  connect();

  // One explicit BV takes priority. Otherwise only use one exact title from the UP's own uploads.
  const validBV=id=>/^BV[0-9A-Za-z]{10}$/.test(id);
  let found="",lookup=null;
  async function search(){
    if(!await has("getAuthorVideoRange"))return "";
    const end=Math.floor(Date.now()/1000),ids=new Set();
    let start=end-365*86400;
    for(let page=0;page<6;page++){
      const resp=await wait(window.toy.getAuthorVideoRange({start,end}));
      if(!Array.isArray(resp?.items))return "";
      for(const v of resp.items){
        if(!v||v.isCooperation||!validBV(v.bvid))continue;
        if(String(v.title||"").trim()===videoTitle)ids.add(v.bvid);
      }
      if(!resp.hasMore)return ids.size===1?[...ids][0]:"";
      const next=resp.items[resp.items.length-1]?.publishTime;
      if(!(next>start&&next<=end))return "";
      start=next;
    }
    return "";
  }
  async function video(){
    if(pinned)return pinned;
    if(found)return found;
    if(!window.toy)return "";
    if(!lookup)lookup=wait(search(),5200).then(v=>found=v).finally(()=>lookup=null);
    return lookup;
  }
  function navigate(bv){
    if(!can("navigate"))throw Error("请从作品页打开UP主空间。");
    return wait(window.toy.navigate(bv?{type:"video",id:bv}:{type:"space",id:author}));
  }
  // The SDK keeps the highest value on board 1. Write only after a personal best.
  const query={board:1,period:"all"};
  let sent=0,pending=0,writing=null,cached=null,backoff=0,epoch=0;
  function throttle(err){
    if([err?.code,err?.errCode,err?.errno].some(n=>Number(n)===307044)){
      backoff=Date.now()+30000+Math.random()*15000;
      return {errCode:2009};
    }
    return err||{};
  }
  async function submit(score){
    if(!Number.isSafeInteger(score)||score<1||score<=sent)return;
    if(score>16777216)throw Error("score range");
    pending=Math.max(pending,score);
    if(writing)return writing;
    if(Date.now()<backoff||!can("submitScore"))return;
    const e=epoch,value=pending;
    cached=null;
    writing=(async()=>{
      try{
        const result=await wait(window.toy.submitScore({board:1,score:value}));
        if(e===epoch&&Number.isInteger(result?.score))sent=Math.max(sent,value);
      }catch(err){throw throttle(err)}
    })().finally(()=>{
      if(e!==epoch)return;
      writing=null;cached=null;
      if(pending>value)submit(pending).catch(()=>{});
    });
    return writing;
  }
  const ranks={
    enabled:()=>can("getRankList"),
    submit,
    reset(){epoch++;sent=pending=0;cached=writing=null},
    async read(total){
      if(Date.now()<backoff)throw {errCode:2009};
      if(cached&&cached.total===total&&Date.now()-cached.at<30000)return cached.response;
      if(writing)await writing.catch(()=>{});
      else if(total>sent&&pending>sent)await submit(total).catch(()=>{});
      if(Date.now()<backoff)throw {errCode:2009};
      const response=(async()=>{
        const [list,me]=await Promise.all([
          wait(window.toy.getRankList({...query,limit:100})),
          can("getMyRank")?wait(window.toy.getMyRank(query)).catch(e=>{throttle(e);return null}):null
        ]);
        if(!Array.isArray(list))throw Error("invalid leaderboard");
        const valid=r=>Number.isSafeInteger(r?.score)&&r.score>=0&&Number.isSafeInteger(r.rank)&&r.rank>0;
        const mine=me?.ranked===true&&valid(me)?{rank:me.rank,score:me.score,status:"EXACT"}:
          {status:me?.ranked===false?"EMPTY":"UNKNOWN"};
        return {list:list.filter(valid).sort((a,b)=>a.rank-b.rank),mine,
          pending:total>Math.max(sent,mine.score||0)&&pending>sent};
      })();
      cached={total,at:Date.now(),response};
      try{return await response}catch(e){if(cached?.response===response)cached=null;throw throttle(e)}
    }
  };
  function download(src,name){
    const link=document.createElement("a");
    link.href=src;link.download=name;document.body.appendChild(link);link.click();link.remove();
    return "已请求浏览器下载，请查看下载记录。";
  }
  const replay={
    cardLabel:()=>can("sharePicture")?"分享战报":can("saveImageToAlbum")?"保存战报":"下载战报",
    videoLabel:()=>can("saveMediaToAlbum")?"保存视频":"下载视频",
    async send(cover,file){
      if(file){
        const ext=file.type.includes("webm")?"webm":"mp4",fileName="搓冰进行曲-回放."+ext;
        if(can("saveMediaToAlbum")){
          if(Math.ceil(file.size/3)*4+64>20*1024*1024)throw Error("视频过大，可分享本局战报。");
          const info=await wait(window.toy.saveMediaToAlbum({type:"video",blob:file,fileName,mimeType:"video/"+ext,hintMsg:"保存演奏回放"}),30000);
          return info?.localPath?"视频已保存到相册。":"请在相册中确认视频。";
        }
        const url=URL.createObjectURL(file);
        try{return download(url,fileName)}finally{setTimeout(()=>URL.revokeObjectURL(url),60000)}
      }
      if(!cover)throw Error("无法读取本局战报。");
      if(can("sharePicture")&&cover.length<2*1024*1024){
        await wait(window.toy.sharePicture({base64Data:cover}),30000);
        return "请在分享面板确认。";
      }
      if(can("saveImageToAlbum")){
        const res=await wait(window.toy.saveImageToAlbum({base64Data:cover.split(",")[1],hintMsg:"保存演奏战报"}),30000);
        return res?.localPath?"战报已保存到相册。":"请在相册中确认战报。";
      }
      return download(cover,"搓冰进行曲-战报.jpg");
    }
  };
  return {
    read(key,done){done(localStorage.getItem(key))},
    write(key,raw){localStorage.setItem(key,raw)},
    erase(key,done){localStorage.removeItem(key);done()},
    pulse(ms){if(navigator.vibrate)navigator.vibrate(ms)},
    interaction:standalone?null:{has,wait,navigate,video,videoTitle,validBV},
    ranks:standalone?null:ranks,replay
  };
})();
