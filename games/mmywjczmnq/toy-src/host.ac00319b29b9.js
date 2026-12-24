'use strict';
window.coilToy=(()=>{
 const sdk=coilBridge;
 let request=null,boardView=0;
 const assets={
  picks:'M5 6 2 7l3 13 3-1M19 6l3 1-3 13-3-1M8 3h8v16H8zM12 8l-1.5 3h3L12 14',
  life:'M12 21 4 13C-3 6 6-1 12 6 18-1 27 6 20 13ZM9 11h6m-3-3v6',
  tree:'M12 3v13M5 12V8m14 4V8M5 12l7 4 7-4M3 4h4v4H3zM17 4h4v4h-4zM10 16h4v5h-4z',
  video:'M3 6h18v14H3zM8 2l4 4 4-4M10 10l5 3-5 3z',
  lock:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3m-4 5v2',
  ok:'M4 12l5 5L21 5'
 };
 const svg=k=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+assets[k]+'"/></svg>';
 const active=()=>sdk.state.ok===true;
 $('home').insertAdjacentHTML('beforeend','<button id="giftBtn">'+svg('life')+'<span>解锁奖励</span></button>');
 $('giftBtn').onclick=()=>ask();
 $('recordsBtn').setAttribute('aria-label','无尽总分榜与本机纪录');
 $('recordsBtn').onclick=()=>leaderboard();
 function ask(choice=null){
  request=choice?{choice,run,tour}:null;
  const title=choice==='life'?'解锁本局复活':choice?'解锁「'+perks[choice][0]+'」':active()?'无尽奖励已开启':'解锁无尽奖励';
  panel('benefits',title,`<div class="benefitGrid"><div class="benefitList">
   <div>${svg('picks')}<section><strong>撞击强化 · 三选一</strong><small>击破车辆，挑一项强化带走</small></section></div>
   <div>${svg('life')}<section><strong>每局复活 1 次</strong><small>满耐久继续，保留本局分数</small></section></div>
   <div>${svg('tree')}<section><strong>各主干首个技能 +1 级</strong><small>仅限两棵树中与中心直接相连的技能</small></section></div>
   </div><div class="verifySide">
   <strong>关注作者，给介绍视频三连</strong>
   <div class="checklist">${['关注','点赞','收藏','投币'].map((v,i)=>'<span id="task'+i+'"><i>'+svg('ok')+'</i><b>'+v+'</b></span>').join('')}</div>
   <p id="verifyText" role="status"></p>
   <button id="watchVideo" class="go">${svg('video')}去看视频</button>
   <div class="verifyOps"><button id="verifyNow">重新检查</button><button id="leaveBenefits">${choice==='life'?'返回复活':choice?'返回选卡':'先玩游戏'}</button></div>
   </div></div>`);
  $('watchVideo').onclick=sdk.openVideo;
  $('verifyNow').onclick=sdk.check;
  $('leaveBenefits').onclick=closeBenefits;
  syncBenefits()
 }
 function syncBenefits(){
  const s=sdk.state;
  if(dialog!=='benefits')return;
  [s.follow,s.liked,s.favorited,s.coins>=2].forEach((v,i)=>$('task'+i).classList.toggle('checked',v));
  $('task3').querySelector('b').textContent='投币 '+Math.min(2,s.coins)+'/2';
  $('verifyNow').disabled=!!s.waiting;
  $('verifyText').textContent=s.message||'关注并点赞、收藏、投满 2 枚币。';
  if(!request)$('leaveBenefits').textContent=s.ok?'继续游戏':'先玩游戏'
 }
 function closeBenefits(){
  const dest=request;request=null;
  if(dest&&dest.run===run&&dest.tour===tour&&mode==='pick'){
   if(dest.choice==='life')reviveOffer();else showPerks()
  }else dismiss()
 }
 function update(s,first){
  $('giftBtn').classList.toggle('complete',s.ok);
  $('giftBtn').querySelector('span').textContent=s.ok?'奖励已启用':'解锁奖励';
  showBank();treeSession?.render();
  if(dialog==='benefits'){
   if(s.ok){
    const dest=request;
    closeBenefits();
    if(dest&&dest.run===run&&dest.tour===tour&&mode==='pick'){
     if(dest.choice==='life')revive();else choosePerk(dest.choice)
    }
   }else syncBenefits()
  }else if(dialog==='perk')stylePicks();
  else if(dialog==='revive')updateRevive();
  else if(first&&!s.ok&&!dialog&&mode==='home')ask()
 }
 function stylePicks(){
  if(dialog!=='perk')return;
  const locked=!active();
  $('panelTitle').textContent=locked?'强化三选一':'选择强化';
  const wrap=$('panelBody');
  if(!$('skipPick')){
   wrap.querySelector('.minor').insertAdjacentHTML('afterend','<div class="pickOps"><span></span><button id="skipPick">跳过 »</button></div>');
   $('skipPick').onclick=()=>{
    if(mode!=='pick'||dialog!=='perk')return;
    tour.options=[];dismiss();switchMode('run');last=performance.now();audioFX.resume()
   }
  }
  wrap.querySelector('.pickOps span').textContent=locked?'尚未解锁 · 点击想要的强化去解锁':'选一项，本局生效';
  wrap.querySelectorAll('.pick').forEach(el=>{
   const k=el.dataset.pk;
   let badge=el.querySelector('small');
   if(!badge){badge=document.createElement('small');el.append(badge)}
   badge.hidden=!locked;badge.innerHTML=svg('lock')+'解锁';
   el.setAttribute('aria-label',perks[k][0]+(locked?'，点击解锁':'，选择强化'))
  })
 }
 function updateRevive(){
  $('restore').textContent=active()?'满耐久复活':'解锁并复活';
  $('reviveNote').textContent=active()?'每局仅一次 · 复活后保护 2 秒':'每局一次 · 解锁后可满耐久继续'
 }
 function reviveOffer(){
  if(tour?.type!=='endless'||tour.usedRevive||tour.paid)return;
  switchMode('pick');audioFX.hum();audioFX.pause();
  panel('revive','再滚一程？',`<div class="reviveContent">
   <div class="lifeHero">${svg('life')}<div><b>${Math.floor(run.s).toLocaleString()} 米</b><span>本局 ${tour.value.toLocaleString()} 分</span></div></div>
   <strong>保留得分、吨位和强化，原地继续</strong>
   <p id="reviveNote"></p><div class="choicePair"><button id="settleNow">直接结算</button><button class="go" id="restore"></button></div>
   </div>`,true);
  updateRevive();
  $('restore').onclick=()=>active()?revive():ask('life');
  $('settleNow').onclick=()=>{
   if(dialog!=='revive'||mode!=='pick')return;
   dismiss();switchMode('run');audioFX.resume();last=performance.now();stopTour(run,tour)
  }
 }
 function revive(){
  if(!active()||mode!=='pick'||dialog!=='revive'||tour.usedRevive||tour.paid)return;
  const a=tour,r=run;
  a.usedRevive=true;a.fatal=a.dead=false;a.hp=100;a.shieldUntil=r.elapsed+2;
  a.cool=a.boost=a.charge=0;a.nextHud=0;
  r.v=max(23,r.v);r.hitStop=r.axleLift=r.axleV=r.axleLean=r.rimKick=r.shake=0;
  roll.clean();dismiss();switchMode('run');audioFX.resume();ping(830);
  setCombo('满耐久复活 · 保护 2 秒');last=performance.now();draw()
 }
 function settle(a){
  if(a.type!=='endless'||!a.paid||a.receipt)return;
  const job=a.receipt={score:a.value,busy:false};
  $('finalScore').insertAdjacentHTML('afterend','<div id="submission"><span role="status"></span><button id="retryScore" hidden>重试</button><button id="openBoard">总分榜 ›</button></div>');
  const bar=$('submission'),retry=$('retryScore'),note=bar.querySelector('span');
  $('openBoard').onclick=()=>leaderboard();
  async function send(){
   if(job.busy||job.done||tour!==a||mode!=='end')return;
   job.busy=true;retry.hidden=true;note.textContent='正在提交本局成绩…';
   const response=await sdk.submit(job.score);
   job.busy=false;job.done=!response.retry;
   if(tour!==a||!bar.isConnected)return;
   note.textContent=response.text;retry.hidden=!response.retry
  }
  retry.onclick=send;send()
 }
 function person(item,index){
  const row=document.createElement('div');row.className='rankRow';
  const at=document.createElement('b'),photo=document.createElement('i'),name=document.createElement('span'),points=document.createElement('strong');
  at.textContent=String(Number.isInteger(item.rank)&&item.rank>0?item.rank:index+1);
  photo.className='rankPhoto';photo.innerHTML='<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>';
  try{
   if(typeof item.avatar==='string'&&/^https:\/\//i.test(item.avatar)){
    const url=new URL(item.avatar);
    if(url.protocol==='https:'&&!url.username&&!url.password){
     const img=new Image();img.alt='';img.referrerPolicy='no-referrer';img.onerror=()=>img.remove();img.src=url.href;photo.append(img)
    }
   }
  }catch{}
  name.textContent=typeof item.nickname==='string'&&item.nickname.trim()?item.nickname:'B站玩家';
  name.title=name.textContent;points.textContent=sdk.formatScore(item.score);
  row.append(at,photo,name,points);return row
 }
 async function leaderboard(force=false){
  const token=++boardView;
  panel('board','无尽总分榜',`<div class="boardHead"><span>单局总分 · 前 20 名</span><button id="localRank">本机纪录</button><button id="freshRank" disabled>刷新</button></div>
   <div class="myRank" role="status">正在加载榜单…</div><div id="boardList"></div><div id="boardPages"></div>`);
  const me=document.querySelector('.myRank'),list=$('boardList');
  $('localRank').onclick=()=>stats();
  $('freshRank').onclick=()=>leaderboard(true);
  const data=await sdk.rankings(force);
  if(token!==boardView||dialog!=='board'||!list.isConnected)return;
  $('freshRank').disabled=false;
  if(data.error){me.textContent=data.error;return}
  me.textContent=data.me.ranked?'我的排名  #'+data.me.rank+'　　'+sdk.formatScore(data.me.score):'我还未上榜';
  if(!data.items.length){list.textContent='还没有成绩，来挑战第一名！';return}
  data.items.forEach((item,i)=>list.append(person(item,i)));
  mobileUI.pages(list,$('boardPages'))
 }
 return {init:()=>sdk.init(update),check:sdk.check,ask,closeBenefits,stylePicks,reviveOffer,settle,leaderboard,get active(){return active()},get pending(){return sdk.pending}}
})();
window.coilToy.init();
