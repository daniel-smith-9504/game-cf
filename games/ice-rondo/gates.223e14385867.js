"use strict";
function SongGates({state,modal,save,beginRound,goHome}){
  const api=IceHost.interaction;
  const $=id=>document.getElementById(id);
  const journey=()=>state().journeys?.[state().player||0];
  let active=null,serial=0,busy=false,verified=false,taps=0,returnTimer;
  let press=null,view="",target="";
  const game=$("game");
  let preparing=false;
  function prepare(value){
    preparing=value;
    game.toggleAttribute("inert",value);
    game.toggleAttribute("data-preparing",value);
  }
  // Keep the durable receipt in the SDK's per-account, per-Toy storage.
  // A local save can be shared by two people on the same device.
  const receiptKey=bv=>"ice_triple_v1_"+bv;
  let session=new WeakMap();
  function dropSession(){session=new WeakMap()}
  window.addEventListener("pagehide",dropSession);
  window.addEventListener("blur",dropSession);
  document.addEventListener("visibilitychange",()=>{if(document.hidden)dropSession()});
  async function claimed(bv){
    const j=journey(),cache=session,key=receiptKey(bv);
    if(cache.get(j)===bv)return true;
    try{
      if(!await api.has("getCloudStorage"))return false;
      const data=await api.wait(window.toy.getCloudStorage([key]),1200);
      if(data?.[key]==="1"&&session===cache){cache.set(j,bv);return true}
    }catch{}
    return false;
  }
  async function saveClaim(bv){
    const cache=session;
    if(!api.validBV(bv)||cache.get(journey())===bv)return;
    cache.set(journey(),bv);
    try{
      if(await api.has("setCloudStorage")&&session===cache)
        await api.wait(window.toy.setCloudStorage({[receiptKey(bv)]:"1"}));
    }catch{}
  }
  function live(p){return !!p&&active===p&&journey()?.pending===p}
  function clearInput(){press=null;taps=0}
  const icon=document.createElement("span");
  icon.className="gateLock";icon.textContent="🔒";icon.setAttribute("aria-hidden","true");
  function down(id,x,y){
    if(live(active)&&icon.isConnected)press={id,x,y};
  }
  function move(id,x,y){
    if(press?.id===id&&Math.hypot(x-press.x,y-press.y)>18)press=null;
  }
  function up(id,x,y){
    move(id,x,y);
    if(!press||press.id!==id)return;
    press=null;
    if(live(active)&&icon.isConnected)taps=Math.min(10,taps+1);
  }
  if(window.PointerEvent){
    // A complete pointer sequence is sufficient. Mobile WebViews may skip
    // compatibility clicks, or send one after the pointer has already ended.
    icon.onpointerdown=e=>{
      if(e.button!==0||!e.isPrimary)return;
      down(e.pointerId,e.clientX,e.clientY);
      try{icon.setPointerCapture(e.pointerId)}catch{}
    };
    icon.onpointermove=e=>move(e.pointerId,e.clientX,e.clientY);
    icon.onpointerup=e=>up(e.pointerId,e.clientX,e.clientY);
    icon.onpointercancel=icon.onlostpointercapture=e=>{if(press?.id===e.pointerId)press=null};
  }else{
    // Suppress synthesized mouse events only on this element in legacy browsers.
    const touch=fn=>e=>{
      if(e.cancelable)e.preventDefault();
      const t=e.changedTouches[0];
      if(t)fn(t.identifier,t.clientX,t.clientY);
    };
    for(const [event,fn] of [["touchstart",down],["touchmove",move],["touchend",up]])
      icon.addEventListener(event,touch(fn),{passive:false});
    icon.ontouchcancel=()=>{press=null};
    icon.onmousedown=e=>{if(e.button===0)down("mouse",e.clientX,e.clientY)};
    icon.onmouseup=e=>{if(e.button===0)up("mouse",e.clientX,e.clientY)};
    icon.onmouseleave=()=>{press=null};
  }
  function reset(){
    active=null;serial++;busy=verified=false;view=target="";clearInput();
    prepare(false);
    clearTimeout(returnTimer);
  }
  function enter(){
    const j=journey();reset();
    delete j.pending;j.turn++;j.last=null;
    save();beginRound();
  }
  function remember(run){
    const j=journey();
    if(j&&!j.pending)j.last={song:run.song.recordId,score:run.score,max:run.max};
  }
  function start(){
    if(active)return;
    const d=state(),id=d.player||0;
    if(!Array.isArray(d.journeys))d.journeys=[];
    if(!journey()){
      d.journeys[id]={at:Math.random()<.5?2:3,turn:0};
      enter();return;
    }
    const j=journey();
    if(j.turn===0){enter();return}
    const p=j.pending={song:Library[d.index].recordId,kind:j.turn+1>=j.at?"check":"triple",bv:"",opened:false};
    save();activate(p);
  }
  function restore(){
    const j=journey();
    if(!j)return;
    if(![2,3].includes(j.at)||!Number.isSafeInteger(j.turn)||j.turn<1){
      delete state().journeys[state().player||0];return;
    }
    const p=j.pending;
    if(!p)return;
    if(!["check","follow","triple"].includes(p.kind)||p.song!==Library[state().index].recordId){
      delete j.pending;return;
    }
    // The stored song survives a reload, but the video target must be resolved afresh.
    p.bv="";
    activate(p);
  }
  function activate(p){
    reset();active=p;prepare(true);check(p);
  }
  function show(p,msg){
    const checking=p.kind==="check",follow=p.kind==="follow",triple=p.kind==="triple";
    const needsTarget=triple&&!p.bv;
    const j=journey(),last=j.last;
    const title=checking?"正在检测关注状态":follow?"关注解锁下一首":"三连解锁下一首";
    const retry=follow?"重新检测关注状态":"重新检测三连";
    const step=verified?"解锁":checking?"检测中…":follow?"去关注":needsTarget?"重新查找视频":"去一键三连";
    const goal=triple?"video":"follow";
    if(target!==goal||verified)clearInput();
    target=goal;
    // Keep the same hit targets during background checks and late SDK replies.
    const layout=[p.kind,needsTarget,verified].join(":");
    if(view===layout&&icon.isConnected){
      const buttons=$("content").querySelectorAll('[data-gate]:not([data-gate="back"])');
      for(const button of buttons){
        if(busy)button.setAttribute("aria-busy","true");else button.removeAttribute("aria-busy");
        if(button.dataset.gate==="verify")button.textContent=busy?"检测中…":retry;
      }
      $("content").querySelector(".gateNote").textContent=msg;
      return;
    }
    view=layout;
    const prompt=follow?"关注UP主「胖狗侦探想吃鱼」\n返回游戏后会自动检测":"《"+api.videoTitle+"》\n点赞、投币、收藏，三项都要完成";
    const btn=(key,label,secondary)=>'<button data-gate="'+key+'" class="'+(secondary?'secondary':'primary')+'"'+
      (busy?' aria-busy="true"':'')+'>'+label+'</button>';
    const badge=last&&songsById.has(last.song)&&Number.isSafeInteger(last.score)&&last.score>0?
      '<p class="iceLast">上一首 · '+last.score+' 分</p>':'';
    modal("gate",title,'<div class="nextPiece"></div>'+badge+
      (!checking&&!verified?'<p class="gatePrompt"></p>':'')+
      '<p class="gateNote" role="status"></p>'+btn("main",step,false)+
      (!verified&&!checking&&!needsTarget?btn("verify",busy?"检测中…":retry,true):'')+
      '<button class="quiet" data-gate="back">返回选曲</button>');
    document.querySelector(".nextPiece").textContent="第 "+(j.turn+1)+" 首 · "+Library[state().index].name;
    const instruction=document.querySelector(".gatePrompt");
    if(instruction)instruction.textContent=prompt;
    document.querySelector(".gateNote").textContent=msg;
    $("modalTitle").prepend(icon);
  }
  function status(r){
    if(r?.status==="ok")return;
    const hint={denied:"请允许读取互动状态，再重新检测。",unauthorized:"请登录哔哩哔哩后重新检测。",
      video_invisible:"配套视频暂不可见，请稍后重试。"};
    throw Error(hint[r?.status]||"暂时无法核验，请重新检测。");
  }
  async function verify(method,params){
    if(!await api.has(method))throw Error("请在支持互动核验的哔哩哔哩中打开。");
    let r;
    try{r=await api.wait(params?window.toy[method](params):window.toy[method]())}
    catch{throw Error(method==="getAuthorRelation"?"暂时无法读取关注状态，请稍后重试。":"暂时无法读取三连状态，请稍后重试。")}
    status(r);return r;
  }
  async function check(p){
    if(!live(p)||busy||verified)return;
    busy=true;
    const seq=++serial,valid=()=>live(p)&&seq===serial;
    const done=(msg,success=false)=>{
      if(!valid())return;
      // Already eligible on entry: no dialog, including during the SDK calls.
      // A newly completed action on an open prompt still needs one claim.
      if(preparing&&success){
        if(p.kind==="triple")saveClaim(p.bv);
        enter();return;
      }
      // An inconclusive first check offers follow, without granting it. Keep
      // this turn on the same gate after retry, navigation or page restore.
      if(!success&&p.kind==="check"){p.kind="follow";save()}
      prepare(false);busy=false;verified=success;show(p,msg);
    };
    if(!preparing)show(p,p.kind==="follow"?"正在检测关注状态…":"正在检测三连状态…");
    try{
      if(p.kind!=="triple"){
        const res=await verify("getAuthorRelation");
        if(!valid())return;
        const followed=res.data?.isFollowing;
        if(typeof followed!=="boolean")return done("未能确认关注状态，请重试。");
        if(!followed){
          p.kind="follow";save();
          return done(p.opened?"暂未检测到关注，状态同步后可重试。":"");
        }
        if(p.kind==="follow")return done("已确认关注，准备演奏！",true);
        p.kind="triple";save();
      }
      // Never redirect to another game's upload or accept a BV supplied by a URL.
      const bv=await api.video();
      if(!valid())return;
      if(!bv)return done("暂时无法确认配套视频，请重新检测。");
      if(!api.validBV(bv))return done("视频信息有误。");
      p.bv=bv;save();
      if(preparing){
        const alreadyClaimed=await claimed(bv);
        if(!valid())return;
        if(alreadyClaimed){enter();return}
      }else show(p,"正在检测三连状态…");
      const res=await verify("getVideoUserActions",{videos:[{bvid:bv}]});
      if(!valid())return;
      const item=Array.isArray(res.items)&&res.items.find(i=>i?.bvid===bv);
      status(item);
      if((item.ref?.bvid&&item.ref.bvid!==bv)||typeof item.liked!=="boolean"||
        typeof item.favorited!=="boolean"||!Number.isInteger(item.coinCount)||item.coinCount<0)
        return done("互动信息不完整，请重新检测。");
      const missing=[!item.liked&&"点赞",!item.coinCount&&"投币",!item.favorited&&"收藏"].filter(Boolean);
      if(missing.length)return done("还差"+missing.join("、")+"。");
      done("三连已确认，准备演奏！",true);
    }catch(e){
      done(p.kind==="triple"&&!p.bv?"配套视频查询失败，请重试。":e.message);
    }
  }
  function action(button){
    const p=active;
    if(!p||!live(p))return;
    const action=button.dataset.gate;
    if(action==="back"){
      reset();delete journey().pending;save();goHome();return;
    }
    if(taps>=10){enter();return}
    if(verified){
      if(p.kind==="triple")saveClaim(p.bv);
      enter();return;
    }
    if(busy)return;
    clearInput();
    if(action==="verify"||p.kind==="check"||p.kind==="triple"&&!p.bv){check(p);return}
    const seq=++serial;
    p.opened=true;save();show(p,"回来后将重新检测。");
    const failed=()=>{if(live(p)&&seq===serial)show(p,p.kind==="follow"?"请从作品页打开UP主空间。":"请在UP主空间找到本作视频，操作后返回检测。")};
    try{api.navigate(p.kind==="triple"?p.bv:"").catch(failed)}catch{failed()}
  }
  function returned(){
    if(document.hidden||!active||verified)return;
    const p=active;
    clearTimeout(returnTimer);
    returnTimer=setTimeout(()=>{if(live(p)&&!document.hidden&&!busy)check(p)},260);
  }
  for(const event of ["focus","pageshow","toy-ready"])window.addEventListener(event,returned);
  document.addEventListener("visibilitychange",returned);
  return {start,restore,remember,action,preparing:()=>preparing,onHomeOpen(){}};
}
