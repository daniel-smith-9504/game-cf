"use strict";
(() => {
  const $=id=>document.getElementById(id);
  const canvas=$("rink"), rink=IceRink(canvas), sound=SoundEngine();
  const storageKey="ice-rondo.toy.v1";
  // Keep the original score IDs stable. Only the browsing order changes.
  const order=i=>Library[i].iceOrder||Library.length+i;
  const playlist=Library.map((s,i)=>i).sort((a,b)=>order(a)-order(b));
  const defaults=()=>({music:true,effects:true,vibrate:true,index:playlist[0],best:{}});
  let data=defaults(),readFailed=false,toastTimer;
  const board=ScoreBoard({state:()=>data,modal,save,home:goHome,toast});
  const gates=IceHost.interaction&&SongGates({state:()=>data,modal,save,beginRound,goHome});
  const movie=IceReplay({sound,modal,toast,state:()=>data});
  let mode="home",dialog="",run=null,preview=null,origin=0,offset=0,beatIndex=0,count=0;
  let song, audioClock=true;
  const hands=new Map(), scale=[0,2,4,5,7,9,11,12], keys=["KeyD","KeyF","KeyJ","KeyK"];
  const clock=()=>audioClock?sound.now():performance.now()/1000;
  const time=()=>clock()-origin;
  const clamp=(v,l,h)=>Math.max(l,Math.min(v,h));
  function toast(message){
    clearTimeout(toastTimer);$("toast").textContent=message;$("toast").hidden=false;
    toastTimer=setTimeout(()=>$("toast").hidden=true,2400);
  }
  let loading=true,openingPending=true,homeTouched=false,manual=false;
  function restored(raw,failed){
    if(!loading)return;
    loading=false;
    try{
      if(failed)throw Error();
      if(!raw)return;
      const old=JSON.parse(raw);
      if(!old||typeof old.best!=="object"||!old.best||!Number.isInteger(old.index)||!Library[old.index])throw Error();
      data=Object.assign({},data,old);
      board.restore();
      delete data.iceList;
      sound.settings(data);select(data.index);
      if(gates)gates.restore();
    }catch(e){readFailed=true;toast("存档读取失败，本次仅在内存中记录")}
    finally{
      if(!dialog&&mode==="home")movie.incoming();
      if(dialog||gates?.preparing()||mode!=="home")openingPending=false;
      openConcert();
    }
  }
  function load(){
    try{IceHost.read(storageKey,restored)}catch(e){restored(null,true)}
    if(loading)setTimeout(()=>restored(null,true),1600);
  }
  function save(){
    if(readFailed||loading)return;
    try{IceHost.write(storageKey,JSON.stringify(data),()=>toast("暂时无法保存，成绩仅在本次有效"))}
    catch(e){toast("暂时无法保存，成绩仅在本次有效")}
  }
  function vibrate(ms=9){
    if(data.vibrate)try{IceHost.pulse(ms)}catch(e){}
  }
  function unlock(){
    sound.init();
  }
  function stopAll(){
    for(const a of hands.values())if(a.voice)a.voice.end();
    hands.clear();
    stopPreview();rink.reset();
  }
  function resize(){
    rink.resize(song);
    if(mode==="home"){
      rink.frame(performance.now()/1000);rink.home(new Set(),hands);
    }else if(dialog&&run){
      rink.frame(performance.now()/1000);rink.play(run,offset,false,0);
    }
  }
  function select(index){
    stopAll();
    data.index=(index+Library.length)%Library.length;
    song=Library[data.index];
    board.header(data.index);
    $("name").textContent=song.name;
    $("name").className=titleStyle(song.name);
    $("speed").textContent=song.bpm+" BPM";
    $("stars").innerHTML=[0,1,2].map(i=>'<svg class="'+(i>=song.level?"empty":"")+'"><use href="#star"/></svg>').join("");
    $("stars").setAttribute("aria-label","难度 "+song.level+" 星");
    $("preview").setAttribute("aria-label","试听"+song.name);
    resize();
  }
  function titleStyle(name){
    return name.length>15?"twoLines":name.length>6?"longName":"";
  }
  function chooseSong(index){
    select(index);
    save();
    listen();
  }
  function skipSong(dir){
    const index=playlist.indexOf(data.index);
    chooseSong(playlist[(index+dir+playlist.length)%playlist.length]);
  }
  function goHome(){
    closeDialog();mode="home";run=null;
    $("playing").hidden=true;$("home").hidden=false;
    if(preview&&song===Library[data.index]){board.header(data.index);return}
    select(data.index);
    if(!loading&&!manual)listen();
  }
  // Only a fresh launch picks a random song or checks for the opening panel.
  function openConcert(){
    if(!openingPending||loading||document.hidden)return;
    openingPending=false;
    if(dialog||mode!=="home")return;
    select(playlist[Math.floor(Math.random()*playlist.length)]);
    listen();
    if(gates)gates.onHomeOpen(()=>!homeTouched&&mode==="home"&&!dialog&&!document.hidden&&!!preview);
  }
  function stopPreview(){
    sound.stop();preview=null;
    $("hintText").textContent="划过冰块，自由演奏";
    $("preview").classList.remove("sounding");
    $("listenIcon").setAttribute("href","#play");
    if(song)$("preview").setAttribute("aria-label","试听"+song.name);
  }
  function previewState(){
    return {cursor:0,until:0,key:-1,voice:null};
  }
  function listen(){
    manual=false;
    if(data.music||data.effects)unlock();
    // WebViews may keep a fresh AudioContext suspended until the first tap.
    // Keep the keys moving and never queue a backlog of sound on that clock.
    audioClock=false;origin=clock()+.09;beatIndex=0;
    preview=previewState();
    $("preview").classList.add("sounding");
    concertHint();
  }
  function concertHint(){
    const enabled=data.music||data.effects;
    const muted=!enabled||sound.silent(),offerPlay=enabled&&muted&&sound.suspended();
    if(preview.muted===muted&&preview.offerPlay===offerPlay)return;
    preview.muted=muted;preview.offerPlay=offerPlay;
    $("hintText").textContent=offerPlay?"轻点唱片，听冰块演奏":muted?"静音演示中，点冰块接手":"自动演奏中，点冰块接手";
    $("listenIcon").setAttribute("href",offerPlay?"#play":"#restart");
    $("preview").setAttribute("aria-label",(offerPlay?"试听":"从头演奏")+song.name);
  }
  function playBacking(t,audible=true){
    while(beatIndex*song.seconds<t+.115 && beatIndex<song.harmony.length*song.chordBeats){
      const delta=beatIndex*song.seconds-t;
      if(audible&&delta>-.14)sound.beat(song,beatIndex,sound.now()+delta);
      beatIndex++;
    }
  }
  function listenFrame(t){
    if(t>=song.length){
      sound.stop();beatIndex=0;
      t%=song.length;origin=clock()-t;
      preview=previewState();
    }
    concertHint();
    const audible=!preview.muted;
    playBacking(t,audible);
    if(t>=preview.until){
      if(preview.voice)preview.voice.end();
      preview.voice=null;preview.key=-1;
    }
    let n=song.notes[preview.cursor];
    while(n && t>=n.time){
      if(t-n.time>Math.max(.19,n.hold||0)){
        n=song.notes[++preview.cursor];continue;
      }
      const pitch=n.pitch-song.transpose;
      const tone=pitch===12?12:(pitch+12)%12;
      preview.key=scale.reduce((a,b)=>Math.abs(b-tone)<Math.abs(a-tone)?b:a,0);
      preview.key=scale.indexOf(preview.key);
      if(preview.voice)preview.voice.end();
      preview.voice=audible?sound.ice(n.pitch):null;rink.freeHit(preview.key);
      preview.heldSince=n.hold?n.time:null;
      preview.until=n.time+(n.hold||Math.min(.34,n.beats*song.seconds*.77));
      n=song.notes[++preview.cursor];
    }
    if(preview.voice&&preview.heldSince!==null){
      const age=t-preview.heldSince;
      if(age>.105)preview.voice.rub(.56+.28*Math.sin(age*17));
    }
  }
  function freeKey(id,key,y,x=0){
    if(key<0)return;
    manual=true;
    if(preview){stopPreview();rink.reset()}
    const old=hands.get(id);
    if(old&&old.voice)old.voice.end();
    const silent=sound.silent();
    const voice=silent?null:sound.ice(scale[key]);
    rink.freeHit(key);
    hands.set(id,{key,voice,y,x,startX:x,startY:y,lastMove:performance.now()});
    vibrate(7);
  }
  function stats(){
    $("score").textContent=run.score;
    $("lives").innerHTML="♥".repeat(run.lives)+"<span>"+"♥".repeat(3-run.lives)+"</span>";
    $("lives").setAttribute("aria-label","剩余 "+run.lives+" 颗心");
  }
  function start(){
    if(dialog==="gate"||!["home","paused","done"].includes(mode))return;
    stopAll();
    if(gates)gates.start();
    else beginRound();
  }
  function beginRound(){
    closeDialog();stopAll();
    mode="ready";
    run={song,cursor:0,combo:0,max:0,hits:0,perfect:0,lives:3,score:0,hold:null,lastMiss:-1,lastHit:-1,events:[],moves:[]};
    $("onAir").textContent="首拍开录";
    offset=0;beatIndex=0;count=0;
    $("home").hidden=true;$("playing").hidden=false;
    $("playingName").textContent=song.name;
    $("playingName").className=titleStyle(song.name);
    $("progress").firstElementChild.style.width="0";
    stats();resize();
  }
  function mark(t,type,index){
    const events=run.events;
    const stamp=Math.min(Math.round((song.length+1)*100),Math.round(t*100));
    events.push([Math.max(events.length?events[events.length-1][0]:0,stamp),type,index]);
  }
  function lose(lane,why,t){
    run.combo=0;
    const stray=why==="踩空了",code=stray?"x":why==="松早了"?"s":"m";
    mark(t,t-run.lastMiss<.21?code.toUpperCase():code,stray?lane:run.cursor-1);
    if(t-run.lastMiss<.21)return;
    run.lastMiss=t;run.lives--;
    sound.feedback("miss");rink.hit(lane,why);vibrate(42);
    stats();
    if(!run.lives)finish(false);
  }
  function award(n,precise,extra,t){
    mark(t,precise?"p":"g",run.cursor);
    run.combo++;run.hits++;run.max=Math.max(run.combo,run.max);
    if(precise)run.perfect++;
    run.score+=(precise?100:65)+5*Math.min(run.combo-1,20)+(n.hold?50:0)+(extra?50:0);
    run.cursor++;
    rink.hit(n.lane,extra?"搓冰 +50":precise?"完美！":"不错",extra);
    if(extra||run.combo%10===0)sound.feedback("bonus");
    stats();
  }
  function releaseHold(t){
    const h=run.hold;
    if(!h)return;
    h.voice.end();run.hold=null;
    if(t>=h.n.time+h.n.hold-.145) {
      award(h.n,h.precise,h.bonus,t);
      vibrate(8);
    }else{
      run.cursor++;lose(h.n.lane,"松早了",t);
    }
  }
  function missWindow(n){
    const next=song.notes[run.cursor+1];
    return next?Math.min(.218,(next.time-n.time)*.68):.218;
  }
  function advance(t){
    if(mode!=="play")return;
    if(run.hold && t>=run.hold.n.time+run.hold.n.hold) releaseHold(t);
    while(mode==="play"&&!run.hold&&run.cursor<song.notes.length){
      const n=song.notes[run.cursor];
      if(t<=n.time+missWindow(n))break;
      run.cursor++;lose(n.lane,"漏掉了",t);
    }
    if(mode==="play"&&run.cursor===song.notes.length&&t>=song.length-.03)finish(true);
  }
  function press(lane,id,x,y){
    if(lane<0||dialog||!run)return;
    if(mode==="ready"){
      if(lane!==song.notes[0].lane){toast("先点白线上的第一块冰");return}
      $("toast").hidden=true;
      audioClock=!sound.silent();mode="play";origin=clock();
      $("onAir").textContent="录制中";
    }
    if(mode!=="play")return;
    const t=time();
    advance(t);
    if(mode!=="play"||run.hold||run.cursor>=song.notes.length)return;
    const n=song.notes[run.cursor],diff=t-n.time;
    if(lane!==n.lane || diff<-.215){
      if(t-run.lastHit>.10 && t-run.lastMiss>.21)lose(lane,"踩空了",t);
      return;
    }
    run.lastHit=t;
    const precise=Math.abs(diff)<.108;
    const voice=sound.ice(n.pitch);
    vibrate(11);
    if(n.hold){
      run.hold={id,n,x,y,voice,precise,bonus:false,distance:0,shift:0,slide:0,lastMove:performance.now(),
        eventStart:run.events.length,moveStart:run.moves.length};
      mark(t,"h",run.cursor);
      rink.hit(lane,"按住搓！",true);
    }else{
      voice.end(Math.min(.31,n.beats*song.seconds*.7));
      award(n,precise,false,t);
    }
  }
  function moveIce(h,x,y,inRun){
    const dx=x-h.x,dy=y-h.y,distance=Math.hypot(dx,dy);
    if(distance<.45)return;
    const ms=performance.now(),elapsed=clamp(ms-h.lastMove,4,54);
    // Measure velocity in ice widths per second to keep 60/120Hz touch similar.
    const unit=inRun?rink.laneSize():rink.keySize();
    const speed=Math.min(1,distance/elapsed*145/unit);
    const turn=h.dir && (h.dir.x*dx+h.dir.y*dy)<-.52*distance && ms-h.lastMove<110;
    h.dir={x:dx/distance,y:dy/distance};
    h.lastMove=ms;h.x=x;h.y=y;
    if(h.voice)h.voice.rub(speed,turn);
    if(inRun)addTravel(h,distance/unit,speed);
  }
  function addTravel(h,f,speed=1){
    h.distance+=f;
    const t=time(),cs=Math.round(t*100);
    if(h.sample===undefined||cs-h.sample>=7){
      run.moves.push([cs,Math.round(100*h.shift),Math.round(100*h.slide),Math.round(100*speed)]);
      h.sample=cs;
    }
    if(!h.bonus&&h.distance>.54){h.bonus=true;mark(t,"r",run.cursor);vibrate(10);sound.feedback("bonus")}
  }
  function lift(id){
    const hand=hands.get(id);
    if(hand){
      if(hand.voice)hand.voice.end();
      else {
        // Some touch browsers first allow sound on release. Play just the
        // final key instead of a burst of every crossed note at once.
        unlock();sound.ice(scale[hand.key]).end(.18);
      }
      hands.delete(id);
    }
    if(mode==="play"&&run.hold&&run.hold.id===id)releaseHold(time());
  }
  function finish(passed){
    mode="done";sound.stop();sound.feedback(passed?"pass":"fail");
    run.passed=passed;
    movie.keep(run,time());
    if(gates)gates.remember(run);
    run.gain=board.record(data.index,run.score);
    if(!run.gain)save();
    result();
  }
  function result(){
    const passed=run.passed;
    const title=passed?(run.max===song.notes.length?"全连通关！":"演奏完成！"):"冰块滑走啦";
    modal("result",title,
      '<p>'+song.name+(run.gain?"　·　新纪录！":"")+'</p><div class="total">'+run.score+'</div>'+
      '<div class="summary"><div><b>'+run.hits+'/'+song.notes.length+'</b>命中</div><div><b>'+run.perfect+'</b>完美</div><div><b>'+run.max+'</b>最高连击</div></div>'+
      board.resultLink(run.gain)+
      button("watch",IceHost.replay?"播放录制 · 分享":"播放本局录制","takeLink")+
      (passed?"":"<p>等冰块滑到白线，再点对应的列</p>")+
      button("retry","再来一局","primary")+button("home","返回选曲"));
  }
  function pause(){
    if(dialog==="gate")return;
    if(mode==="resume"){mode="paused";sound.stop();pauseMenu();return}
    if(mode!=="play"&&mode!=="ready")return;
    const ready=mode==="ready";
    offset=ready?0:time();
    if(run.hold){
      // Replay an interrupted hold on resume without charging a life.
      run.events.length=run.hold.eventStart;run.moves.length=run.hold.moveStart;
      offset=Math.max(0,run.hold.n.time-.46);run.hold=null;
    }
    mode="paused";run.wasReady=ready;sound.stop();
    if(gates){gates.remember(run);save()}
    pauseMenu();
  }
  function resume(){
    closeDialog();
    if(run.wasReady){mode="ready";return}
    mode="resume";count=0;audioClock=!sound.silent();
    origin=clock()+1.8-offset;
    beatIndex=Math.max(0,Math.ceil(offset/song.seconds));
  }
  function pauseMenu(){
    modal("pause","暂停演奏",'<p>'+song.name+" · "+run.score+" 分</p>"+
      button("resume","继续演奏","primary")+button("retry","重新挑战")+
      button("config","设置")+button("home","返回选曲"));
  }
  function closeDialog(){
    dialog="";$("curtain").hidden=true;
    if(document.activeElement instanceof HTMLElement)document.activeElement.blur();
  }
  function modal(id,title,content){
    if(mode==="home"&&hands.size)stopAll();
    dialog=id;$("modalTitle").textContent=title;$("content").innerHTML=content;
    $("curtain").firstElementChild.classList.toggle("catalogPanel",id==="catalog");
    $("curtain").firstElementChild.classList.toggle("boardPanel",id==="rank");
    $("curtain").firstElementChild.classList.toggle("resultPanel",id==="result");
    $("curtain").firstElementChild.classList.toggle("moviePanel",id==="movie");
    $("curtain").firstElementChild.classList.toggle("gatePanel",id==="gate");
    $("curtain").hidden=false;$("curtain").firstElementChild.scrollTop=0;
    $("closeBtn").hidden=id==="result"||id==="gate";
  }
  function button(action,label,style="secondary"){
    return '<button data-action="'+action+'" class="'+style+'">'+label+'</button>';
  }
  function config(){
    const toggle=(key,label)=>'<button class="toggle" aria-pressed="'+data[key]+'" data-action="'+key+'">'+label+
      '<span>'+(data[key]?"开":"关")+'</span></button>';
    modal("config","设置",toggle("music","背景音乐")+toggle("effects","音效与冰块声")+toggle("vibrate","震动")+
      (mode==="home"&&movie.last()?button("watch","上次录制 · "+movie.last().song.name,"takeLink"):"")+
      button("clear","清空游戏数据","quiet"));
  }
  function help(){
    modal("help","怎么玩",
      '<div class="lesson"><img src="img/ice.26eb533f2c3e.webp" alt=""><div><b>蓝冰轻点</b><br>滑到白线时，点冰块所在的列。</div></div>'+
      '<div class="lesson"><img class="gold" src="img/ice.26eb533f2c3e.webp" alt=""><div><b>金冰长按</b><br>按到尾巴过线，搓动加 50 分。</div></div>'+
      '<p>踩空、漏接或松早都会掉一颗心。<br>保住爱心，把整首曲子演奏完！</p>'+
      '<p>首拍自动记录本局操作，结束后可看回放。设置里保留最近一局，不录相机和麦克风。</p>'+
      '<p>首页切歌自动演奏，点冰块接手。<br>点唱片从头播放，按 1–8 试音。<br>D F J K 接冰，长按时再按空格搓冰。</p>'+button("back","知道了","primary"));
  }
  function catalog(){
    modal("catalog","曲库 · "+Library.length+" 首",
      '<input id="findSong" type="search" autocomplete="off" placeholder="搜歌名或歌手" aria-label="搜索歌名或歌手">'+
      '<div class="songGrid" id="songGrid"></div>'+
      '<div class="pages"><button id="pageBack">上一页</button>'+
      '<span aria-live="polite" id="pageNo"></span><button id="pageNext">下一页</button></div>');
    const field=$("findSong"), grid=$("songGrid");
    const curtain=$("curtain"),style=getComputedStyle(curtain);
    const room=curtain.clientHeight-parseFloat(style.paddingTop)-parseFloat(style.paddingBottom);
    const size=2*clamp(Math.floor((room*.90-184)/70),1,6);
    const selectedPage=Math.floor(playlist.indexOf(data.index)/size);
    let page=selectedPage;
    const normal=s=>s.toLowerCase().replace(/℃/g,"°c").replace(/[\s.°·，,、！!？?《》]/g,"");
    const keys=Library.map(s=>[s.name,s.artist||"",s.alias||""].map(normal));
    function show(){
      const q=normal(field.value);
      const items=q?playlist.filter(i=>keys[i].some(k=>k.includes(q))):playlist;
      if(q)items.sort((a,b)=>Number(keys[b][0]===q)-Number(keys[a][0]===q));
      const count=Math.ceil(items.length/size);
      grid.innerHTML=items.slice(page*size,(page+1)*size).map(i=>{
        const s=Library[i];
        return '<button data-song="'+i+'" aria-pressed="'+(i===data.index)+'"><strong class="'+titleStyle(s.name)+'">'+s.name+
          '</strong><small><span>'+"★".repeat(s.level)+'</span>'+(s.artist||s.bpm+' BPM')+'</small></button>';
      }).join("")||'<p>没有找到这首歌</p>';
      $("pageNo").textContent=count?(page+1)+" / "+count:"0 / 0";
      $("pageBack").disabled=page===0;
      $("pageNext").disabled=page+1>=count;
      grid.scrollTop=0;
    }
    $("pageBack").onclick=()=>{page--;show()};
    $("pageNext").onclick=()=>{page++;show()};
    field.oninput=()=>{page=normal(field.value)?0:selectedPage;show()};
    show();
  }
  function back(){
    if(dialog==="gate")return;
    if(dialog==="movie"){
      movie.close();
      if(mode==="done")result();else {closeDialog();if(!manual)listen()}
      return;
    }
    if(dialog==="rank"){board.close();if(mode==="done")result();else closeDialog();return}
    if(dialog==="result"){goHome();return}
    if(dialog==="clear")config();
    else if(dialog==="config"&&mode==="paused")pauseMenu();
    else if(dialog==="pause")resume();
    else closeDialog();
  }
  const actions={
    rank:()=>board.open(mode==="home"),
    prev:()=>skipSong(-1),nextSong:()=>skipSong(1),
    preview:()=>{stopAll();listen()},catalog,help,settings:config,start,pauseBtn:pause,closeBtn:back,back,
    retry:start,resume,home:goHome,config,watch:()=>{stopAll();movie.open()},
    clear:()=>modal("clear","清空游戏数据？","<p>本机所有玩家的分数、录制和设置都会清空，无法恢复。"+(IceHost.ranks?"已提交的公开榜成绩会保留。":"")+"</p>"+
      button("back","取消","primary")+button("erase","确认清空")),
    erase(){
      const failed=()=>toast("未能确认清空，请稍后重试");
      try{IceHost.erase(storageKey,()=>{
        board.clear();readFailed=false;data=defaults();manual=false;sound.settings(data);goHome();
      },failed)}catch(e){failed()}
    }
  };
  // Suppress a late launch panel after interaction, independently of playback.
  for(const type of ["pointerdown","touchstart","mousedown","keydown","wheel","click"])
    document.addEventListener(type,()=>{homeTouched=true},{capture:true,passive:true,once:true});
  // Capture the enabled state before a page button can disable itself in onclick.
  document.addEventListener("click",e=>{
    const button=e.target.closest("button");
    if(loading||gates?.preparing()||!button||button.disabled||(dialog&&!$("curtain").contains(button)))return;
    const key=button.dataset.action||button.id;
    if(e.isTrusted&&key!=="vibrate")vibrate();
    unlock();
    if(dialog==="movie"&&key!=="closeBtn"&&key!=="back"){
      movie.action(key);button.blur();return;
    }else if(dialog==="gate"){
      if(button.dataset.gate)gates.action(button);
    }else if(dialog==="rank"&&button.dataset.board!==undefined){
      board.action(button.dataset.board);
    }else if(dialog==="catalog"&&button.dataset.song!==undefined){
      const id=Number(button.dataset.song);
      closeDialog();chooseSong(id);
    }else if(["music","effects","vibrate"].includes(key)){
      data[key]=!data[key];save();sound.settings(data);
      button.setAttribute("aria-pressed",String(data[key]));
      button.querySelector("span").textContent=data[key]?"开":"关";
    }else if(actions[key])actions[key]();
    if(e.isTrusted&&key==="vibrate")vibrate();
    if(key!=="erase"&&key!=="watch")sound.feedback("button");
    button.blur();
  },true);
  canvas.addEventListener("pointerdown",e=>{
    if(loading||gates?.preparing()||dialog||e.button>0)return;
    e.preventDefault();unlock();
    try{canvas.setPointerCapture(e.pointerId)}catch(err){}
    const {pointerId:id}=e,box=canvas.getBoundingClientRect();
    const x=e.clientX-box.left,y=e.clientY-box.top;
    if(mode==="home")freeKey(id,rink.freeIndex(x,y),y,x);
    else press(rink.laneAt(x,y),id,x,y);
  });
  canvas.addEventListener("pointermove",e=>{
    const {pointerId:id}=e,box=canvas.getBoundingClientRect();
    const x=e.clientX-box.left,y=e.clientY-box.top;
    if(dialog)return;
    const hand=hands.get(id);
    if(mode==="home"&&hand){
      const k=rink.freeIndex(x,y,true);
      if(k>=0 && k!==hand.key)freeKey(id,k,y,x);
      else moveIce(hand,x,y,false);
    }else if(mode==="play"&&run.hold&&run.hold.id===id){
      const h=run.hold;
      h.shift=clamp(h.shift+(x-h.x)/rink.laneSize(),-.36,.36);
      h.slide=clamp(h.slide+(y-h.y)/rink.laneSize(),-.28,.16);
      moveIce(h,x,y,true);
    }else if(mode==="home"&&e.buttons===1&&canvas.hasPointerCapture&&canvas.hasPointerCapture(id)){
      freeKey(id,rink.freeIndex(x,y),y,x);
    }else if(mode==="home" && e.pointerType==="mouse"){
      canvas.style.cursor=rink.freeIndex(x,y)>=0?"pointer":"default";
    }
  });
  for(const event of ["pointerup","pointercancel","lostpointercapture"])
    canvas.addEventListener(event,e=>lift(e.pointerId));
  document.addEventListener("keydown",e=>{
    if(loading||gates?.preparing()||e.repeat||e.ctrlKey||e.metaKey||e.altKey)return;
    const code=e.code;
    if(code==="Escape"){if(dialog)back();else pause();return}
    if(dialog||e.target instanceof HTMLButtonElement)return;
    unlock();
    if(mode==="home"){
      if(/^Digit[1-8]$/.test(code))freeKey(code,Number(code.slice(-1))-1,0);
      else if(code==="Enter")start();
      else if(code==="ArrowLeft")actions.prev();
      else if(code==="ArrowRight")actions.nextSong();
    }else if(keys.includes(code))press(keys.indexOf(code),code,0,0);
    else if(mode==="play"&&code==="Space"&&run.hold){
      const h=run.hold;h.voice.rub(1,true);h.shift=h.shift>0?-.24:.24;addTravel(h,1);
    }
    else if(code==="KeyP")pause();
  });
  document.addEventListener("keyup",e=>lift(e.code));
  function update(){
    const t=time();
    if(mode==="home"){
      if(preview)listenFrame(t);
      for(const [id,h] of hands){
        if(typeof id==="string"&&h.voice){
          const age=(performance.now()-h.lastMove)*.001;
          if(age>.14)h.voice.rub(.53+.25*Math.sin(age*17));
        }
      }
      const notes=new Set([...hands.values()].map(v=>v.key));
      if(preview&&preview.key>=0)notes.add(preview.key);
      rink.home(notes,hands);
    }else{
      if(mode==="resume"){
        const left=Math.ceil((offset-t-.0001)/.6);
        if(left<=0){mode="play";count=0}
        else if(left!==count){count=left;sound.feedback("count")}
      }
      if(mode==="play"){
        playBacking(t);advance(t);
        if(run.hold&&typeof run.hold.id==="string"&&t-run.hold.n.time>.13){
          run.hold.voice.rub(.45+.18*Math.sin(t*17));
        }
        $("progress").firstElementChild.style.width=(100*clamp(t/song.length,0,1))+"%";
      }
      rink.play(run,mode==="ready"?0:mode==="play"?t:offset,mode==="ready",mode==="resume"?count:0);
    }
  }
  function render(ms){
    if(dialog==="movie")movie.tick();
    if(preview?preview.pausedAt==null:!dialog){rink.frame(ms/1000);update();rink.effects()}
    requestAnimationFrame(render);
  }
  function leavePage(){
    if(preview){
      if(preview.pausedAt==null)preview.pausedAt=time();
      sound.stop();preview.voice=null;
    }else if(hands.size)stopAll();
    else pause();
  }
  function returnToPage(){
    if(document.hidden)return;
    if(preview&&preview.pausedAt!=null){
      origin=clock()-preview.pausedAt;
      preview.pausedAt=null;
      if(data.music||data.effects)unlock();
    }
    openConcert();
  }
  window.addEventListener("resize",resize);
  window.addEventListener("toy-layout",resize);
  window.addEventListener("blur",leavePage);
  window.addEventListener("focus",returnToPage);
  window.addEventListener("pageshow",returnToPage);
  document.addEventListener("visibilitychange",()=>{
    if(document.hidden){if(dialog==="movie")movie.interrupt();leavePage()}
    else returnToPage();
  });
  window.addEventListener("pagehide",()=>{if(dialog==="movie")movie.interrupt();leavePage();sound.stop()});
  sound.settings(data);goHome();load();requestAnimationFrame(render);
})();
