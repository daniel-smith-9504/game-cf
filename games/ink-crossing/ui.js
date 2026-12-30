'use strict';
// Keep the high-frequency brush layer on its own software-friendly canvas.
 // The 3D scene retains hardware WebGL with the antialias path when supported.
const $=id=>document.getElementById(id),world=$('world'),overlay=$('overlay'),ctx=overlay.getContext('2d',{willReadFrequently:true}),panel=$('modal');
const icons={
 follow:'M14 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM2 21a8 8 0 0 1 15-4m2-6v8m-4-4h8',
 triple:'M3 10h4v11H3zm4 1 4-5 1-4q4 0 3 5l-.5 2H20q3 0 2 3l-2 7q-.5 2-3 2H7',
 lock:'M4 10h16v11H4zM7 10V7a5 5 0 0 1 10 0v3m-5 5v2',
 map:'M2 5l7-2 6 3 7-2v15l-7 2-6-3-7 2zm7-2v15m6-12v15',
 sword:'M4 20l5-5m-4-3 7 7m-4-6L18 3l3-1-1 5-9 9M3 18l3 3',
 robe:'M8 3 2 7l3 6 2-1-1 9h12l-1-9 2 1 3-6-6-4-4 5zM8 3l7 9m1-9-7 9m-2 1h10',
 book:'M4 3h14a2 2 0 0 1 2 2v14H6a2 2 0 0 0-2 2zm0 15a2 2 0 0 1 2-2h14M9 3v13m4-9h3m-3 4h3',
 trophy:'M6 3h12v5c0 10-12 10-12 0zM6 5H2q0 7 6 7m10-7h4q0 7-6 7m-4 4v4m-5 1h10',
 sound:'M3 9h4l6-5v16l-6-5H3zm14-1q4 4 0 8m3-11q6 7 0 14',
 mute:'M3 9h4l6-5v16l-6-5H3zm14 0 6 6m-6 0 6-6',
 screen:'M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6',pause:'M8 5v14M16 5v14',close:'M5 5l14 14M5 19 19 5'
};
function icon(k){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="'+(k==='pause'?3.7:1.8)+'" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[k]+'"/></svg>'}
document.querySelectorAll('[data-i]').forEach(el=>el.innerHTML=icon(el.dataset.i));
for(let j=0;j<19;j++){
 let e=document.createElement('i');e.style.left=(j*39%103+15)+'%';e.style.animationDuration=(9+j%9)+'s';e.style.animationDelay=(-j*2.4)+'s';e.style.opacity=.48+j%6*.088;$('leaves').appendChild(e)
}
const saveKey='ink-crossing:toy:v1',skins=['玄衣赤绶','月白听潮','绯衣金翎'];
let prefs={skin:0,weapon:0,best:0,bosses:0,sites:0,games:0,audio:true,shake:!matchMedia('(prefers-reduced-motion: reduce)').matches};
try{Object.assign(prefs,JSON.parse(localStorage.getItem(saveKey)||'{}'))}catch(e){}
convertSchools(prefs);
if(!Array.isArray(prefs.records))prefs.records=[];
let persist=true;
function save(){try{localStorage.setItem(saveKey,JSON.stringify(prefs));persist=true;return true}catch(e){persist=false;return false}}
let g=null,preview=null,mode='home',prior='home',page=0,selection=0,last=0,timer=0,low=false,slow=0,glDraw=null,lost=false;
let W,H,dpr,view={},keys={},stick=null,aim=null,toastTimer,ac,beat=0,note=0;
function initGL(){
 try{glDraw=makeGL(world)}catch(e){console.warn(e);glDraw=null}
}
let qualityTier=0,recovery=0,queued=0;
function scheduleFrame(){
 if(!queued&&!document.hidden&&W>=H&&(mode==='play'||showing()))queued=requestAnimationFrame(frame)
}
function resize(deferRender=false){
 W=innerWidth;H=innerHeight;fieldAspect=max(1,W/H);dpr=min(devicePixelRatio||1,low?1:1.65,sqrt((low?950000:2200000)/(W*H)));
 let scale=low?min(.87,sqrt((qualityTier===2?258000:460000)/(W*H))):dpr;
 world.width=Math.round(W*scale);world.height=Math.round(H*scale);
 overlay.width=Math.round(W*dpr);overlay.height=Math.round(H*dpr)
 ctx.setTransform(dpr,0,0,dpr,0,0);
 if(W<H&&mode==='play')pause();
 if(deferRender!==true&&g&&mode!=='home'&&!showing())render(g,false);
 scheduleFrame()
}
function unlock(){
 try{if(!ac)ac=new (window.AudioContext||window.webkitAudioContext)();if(ac.state==='suspended')ac.resume().catch(()=>{})}catch(e){}
}
function tone(f,end,len,vol=1,delay=0,wave='sine'){
 if(!ac||!prefs.audio||ac.state!=='running')return;
 let t=ac.currentTime+delay,o=ac.createOscillator(),v=ac.createGain();
 o.type=wave;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(end,t+len);
 v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(.065*vol,t+.008);v.gain.exponentialRampToValueAtTime(.0001,t+len);
 o.connect(v);v.connect(ac.destination);o.start(t);o.stop(t+len+.02)
}
const gates={};
let hiss;
function wind(duration,pitch,gain){
 if(!hiss){
  hiss=ac.createBuffer(1,ac.sampleRate*.6,ac.sampleRate);
  let a=hiss.getChannelData(0);
  for(let j=0;j<a.length;j++)a[j]=hash(j,273,99)*2-1
 }
 let s=ac.createBufferSource(),filter=ac.createBiquadFilter(),vol=ac.createGain(),t=ac.currentTime;
 s.buffer=hiss;filter.type='bandpass';filter.Q.value=.92;
 filter.frequency.setValueAtTime(pitch,t);filter.frequency.exponentialRampToValueAtTime(145,t+duration);
 vol.gain.setValueAtTime(.001,t);vol.gain.exponentialRampToValueAtTime(gain,t+.014);
 vol.gain.exponentialRampToValueAtTime(.0001,t+duration);
 s.connect(filter);filter.connect(vol);vol.connect(ac.destination);s.start();s.stop(t+duration)
}
function sound(k){
 if(!prefs.audio||!ac||ac.state!=='running')return;
 let now=ac.currentTime;if(gates[k]>now)return;
 gates[k]=now+({kill:.22,hit:.083,crit:.136,cut:.088,cleave:.11,heavy:.19}[k]||.06);
 if(k==='footA'||k==='footB'){
  const stepPitch=g&&[1,3,5,7].includes(g.land)?124:217;
  tone(stepPitch+(k==='footA'?20:0),53,.073,.285,0,'triangle')
 }
 if(k==='land'){tone(204,62,.18,.734,0,'triangle');wind(.156,1750,.071)}
 if(k==='break'){tone(608,1084,.198,.79);tone(835,1636,.283,.51,.043)}
 if(k==='pulse'){tone(278,78,.173,.79,0,'triangle');wind(.144,1620,.11)}
 if(k==='warn'){tone(165,143,.43,1.14,0,'triangle');tone(294,163,.24,.84,.102)}
 if(k==='evade')tone(740,996,.24,.48);
 if(k==='loose'){wind(.149,2300,.122);tone(352,171,.166,.93,0,'triangle')}
 if(k==='fan')wind(.375,1760,.165);
 if(k==='pluck'){
  let pitch=[294,392,440,587,659][g.volley%5];
  tone(pitch,pitch*.998,.8,1.11);tone(pitch*1.5,pitch*1.502,.62,.46,.021,'triangle')
 }
 if(k==='cut'||k==='dash')wind(.17,3500,.18);
 if(k==='crit'||k==='hit'){tone(k==='crit'?1520:807,281,.124,.35,0,'triangle');tone(166,50,.13,.91)}
 if(k==='cleave'||k==='heavy'){wind(.27,1800,.255);tone(192,49,.25,1.28,0,'triangle')}
 if(k==='ult'||k==='finish'){wind(.55,3600,.37);tone(94,32,.52,2.12);tone(1024,396,.4,.4,.083,'triangle')}
 if(k==='cut'){tone(440,65,.17,.58,0,'triangle');tone(1300,295,.11,.16)}
 if(k==='kill'||k==='up'||k==='ult')[392,587,784,1175].forEach((n,i)=>tone(n,n*.996,.66,.72,i*.069));
 if(k==='hurt'||k==='ult'||k==='dash')tone(k==='dash'?340:130,32,.41,1.8,0,'triangle');
 if(k==='tap')tone(620,598,.14,.61)
}
function music(){
 if(!ac||ac.currentTime<beat)return;
 let f=[294,440,523,587,660,587,392,330,294,392,440,523,440,392,330,220][note%16];
 tone(f,f*.994,1.12,.29);tone(f*2,f*2,.46,.1,.02);
 if(note%4===0)tone(f/2,f/2,2.1,.39);
 beat=ac.currentTime+(note++%4===3?.94:.49)
}
function toast(s){clearTimeout(toastTimer);$('toast').textContent=s;$('toast').hidden=false;toastTimer=setTimeout(()=>$('toast').hidden=true,1700)}
function audioIcon(){document.querySelector('[data-do="audio"]').innerHTML=icon(prefs.audio?'sound':'mute')}
function format(t){return String(floor(t/60)).padStart(2,'0')+':'+String(floor(t%60)).padStart(2,'0')}
function clear(){keys={};stick=null;aim=null;last=0;timer=0}
function showing(){return mode==='gear'||mode==='dress'||mode==='statue'}
function switchTo(s){
 mode=s;clear();if(s!=='play')$('arrival').classList.remove('sail');$('home').hidden=s!=='home';$('tools').hidden=s!=='home';$('hud').hidden=s!=='play';
 panel.hidden=s==='home'||s==='play';panel.className=showing()?'showcase':'';
 $('toast').hidden=true;world.style.transform='';overlay.style.transform='';
 $('poses').hidden=!(glDraw&&(s==='gear'||s==='dress'));
 if(!$('poses').hidden)poseMode(preview.demo||0);
 if(s==='home'||showing())ctx.clearRect(0,0,W,H);
 if(s!=='play'&&!showing()&&queued){cancelAnimationFrame(queued);queued=0}
 scheduleFrame()
}
function menu(s,title,html,kick='',close='back'){
 switchTo(s);panel.innerHTML='<div class="panel">'+(close?'<button class="close" aria-label="关闭" data-do="'+close+'">'+icon('close')+'</button>':'')+
 (kick?'<div class="kicker">'+kick+'</div>':'')+'<h1>'+title+'</h1>'+html+'</div>'
}
function btn(act,text,main=false){return '<button class="'+(main?'primary':'')+'" data-do="'+act+'">'+text+'</button>'}
function actions(...a){return '<div class="actions">'+a.join('')+'</div>'}
function start(){
 if(validRest(prefs.rest)){
  menu('resetTrip','重新开始？','<p class="sub">新行程将替换已保存的关口进度</p>'+actions(btn('home','返回'),btn('restartAnyway','重新出发',true)),'','home');return
 }
 if(!glDraw&&!lost)initGL();
 g=journey(fresh(prefs.weapon,prefs.skin),0,null,!!prefs.hard);travelIn();sound('up')
}
function home(){g=null;preview=null;switchTo('home');restButton()}
function pause(){
 if(mode!=='play'&&mode!=='pause')return;
 menu('pause','暂歇片刻','<p class="sub">'+lands[g.land]+'　·　'+format(g.played||g.t)+'　·　斩敌 '+g.kills+'　·　探访 '+g.sites+'</p>'+rack('主修')+rack('内功')+rack('外功')+'<p>Shift 慢走　·　空格踏浪　·　E / R 奇招　·　Q 绝招</p>'+
 actions(btn('artBook','奇招配装',true),btn('audio','声音 '+(prefs.audio?'开':'关')),btn('shake','震动 '+(prefs.shake?'开':'关')),btn('book','图鉴'),btn('route','行卷'))+actions(btn('leave','退出本局'),patron.link(),btn('resume','继续游历',true)),'','resume')
}
function choose(){
 let o=g.choice;
 menu('choose',o.source,'<p class="sub">择一修习　·　点按「 ! 」查看详情</p><div class="row">'+o.list.map((id,i)=>{
  let [name,type,kind,desc]=skillInfo(id),main=type==='主修',n=main?g.rank:g.learn[id]||0,r=replace(g,id);
  let same=main?g.weapon===id:n>0,tag=same?'精进 · '+levels[n+1]+'层':r.length>1?'已满 · 自选替换':r.length?'替换 '+skillInfo(r[0])[0]:'兼修 · 一层';
  if(!same&&!r.length&&!main&&pairing(id).slice(0,2).some(k=>g.learn[k]))tag='合招 · '+pairing(id)[2];
  else if(!same&&!r.length&&!main){
   const move=g.arts.hands.find(k=>techniques[k].pair===id);
   if(move!==undefined)tag='联动 · '+techniques[move].name
  }
  return '<div class="option"><button class="card '+(main?'main':type==='内功'?'inner':'')+'" data-do="pick'+i+'"><small>'+type+' · '+kind+'</small>'+art(id)+'<h2>'+name+'</h2><p>'+(main&&same?'射程 '+attackReach(id,n)+' → '+attackReach(id,n+1)+' 丈':short(id))+'</p><em class="'+(r.length?'warn':'')+'">'+tag+'</em></button>'+info(id)+'</div>'
 }).join('')+'</div>'+actions(btn('skip','放弃 · 回血 '+playerStats.放弃功法回血),g.rerolls?btn('roll','重悟 × '+g.rerolls):''),'第 '+g.lv+' 境','')
}
let choosing;
function select(i){
 let id=g.choice.list[i],r=replace(g,id);choosing=id;
 if(!r.length){let before=synergy(g,id);learn(g,id);studyAfterChoice();if(!before&&synergy(g,id))toast('合招 · '+pairing(id)[2]);return}
 let main=typeof id==='number';
 menu('replace',r.length>1?'功位已满':'功法相冲','<div class="swap">'+r.map(art).join('')+'　→　'+art(id)+'</div><p class="sub">修习「'+skillInfo(id)[0]+'」需舍弃一门旧功法</p><div class="slot">'+(main?'换修后保留主修层数，当前为'+levels[g.rank]+'层':r.length>1?'选择要舍弃的功法，其他功法不受影响':'同一路数不可兼修，舍弃后原功法层数清零')+'</div>'+actions(...r.map((k,j)=>btn('out'+j,'舍弃 '+skillInfo(k)[0]+' · '+levels[main?g.rank:g.learn[k]],true)))+actions(btn('rethink','重新考虑')),'','rethink')
}
function finish(){
 if(g.route&&g.route.training){trainingResult();return}
 let record=g.kills>prefs.best;prefs.cleared=max(prefs.cleared||0,g.bosses);prefs.games++;prefs.best=max(g.kills,prefs.best);prefs.sites+=g.sites;prefs.bosses+=g.bosses;save();
 menu('end',g.bosses>=8?'山河共主':g.bosses>=4?'纵横江湖':g.bosses?'破关侠客':g.kills>=60?'江湖豪侠':'初入江湖','<p class="kicker">'+(g.route?chapterTitle(g.route.stage)+' · '+g.route.def.title:'')+'</p><div class="score">'+g.kills+'</div><p>斩敌数'+(record?'　·　新纪录':'')+'</p><div class="slot">'+format(g.played||g.t)+'　·　第 '+g.lv+' 境　·　'+forms[g.weapon][1]+' '+levels[g.rank]+'层</div><p>最高连斩 '+g.record+'　　首领 '+g.bosses+'　　探访 '+g.sites+'</p>'+actions(btn('home','返回山门'),patron.link(),btn('start','再入江湖',true)),'此行已尽','home')
}
function poseMode(n){
 if(n===3&&preview.demo!==3){preview.savedRotation=preview.rotation;preview.rotation=.26}
 if(n!==3&&preview.demo===3)preview.rotation=preview.savedRotation??.44;
 preview.demo=n;
 for(let i=0;i<$('poses').children.length;i++)$('poses').children[i].setAttribute('aria-pressed',String(i===n))
}
function showGear(dress){
 if(!glDraw&&!lost)initGL();
 if(!preview||preview.statue!==undefined)preview={x:0,z:0,land:0,weapon:prefs.weapon,skin:prefs.skin,rotation:.44};
 if(!dress){gearScreen();return}
 preview.skin=selection;
 let unlocked=[true,prefs.sites>=3,prefs.bosses>=1],chosen=prefs.skin;
 let rows=[0,1,2].map(i=>'<div class="gearRow"><button data-do="look'+i+'" class="pick '+(selection===i?'selected':'')+'">'+(dress?'<i class="outfit fit'+i+'"></i>':art(i))+'<span>'+(dress?skins[i]:forms[i][1])+(i===chosen?'　·　已装备':'')+'<small>'+(dress?(unlocked[i]?'已拥有 · 纯外观':i===1?'探访三处奇遇　'+prefs.sites+'/3':'击败一位首领　0/1'):short(i))+'</small></span></button>'+(dress?'':info(i))+'</div>').join('');
 menu('dress','侠客行装','<p class="sub">行走江湖，解锁新衣</p>'+rows+actions(btn('home','返回'),dress&&!unlocked[selection]?'':btn('equip','选定'+(dress?'行装':'武学'),true)),'','home')
}
function book(){
 let list=page===2?keysOf(skills):forms.map((_,i)=>i);
 menu('book','江湖图鉴','<div class="grid">'+list.map(id=>{
  let [n,type,k,desc,op]=skillInfo(id);
  return '<div>'+art(id)+'<span><b>'+n+'</b><small>'+short(id)+'</small></span>'+info(id)+'</div>'
 }).join('')+'</div>'+actions(btn('tab0','五门主修',page===0),btn('tab2','内外功',page===2)))
}
function history(){
 const count=prefs.records.reduce((sum,item)=>sum+(item?item.stars:0),0);
 menu('history','江湖战绩','<p class="sub">最远 '+(prefs.cleared||0)+' 关　·　星印 '+count+' / 24　·　修罗 '+(prefs.hardWins||0)+' 关</p>'+'<div class="score">'+prefs.best+'</div><p>单局最高斩敌数</p><div class="slot">历练 '+prefs.games+' 局　　击败首领 '+prefs.bosses+' 位　　探访奇遇 '+prefs.sites+' 次</div><p>'+(persist?'本机记录 · 仅统计完整结算的对局':'本机存储不可用，当前记录仅本次有效')+'</p>'+actions(btn('home','返回'),patron.link(),btn('start','踏入江湖',true)),'','home')
}
function back(){if(prior==='pause'&&g)pauseFromBook();else home()}
function pauseFromBook(){mode='pause';pause()}
async function fullscreen(){
 try{
  if(window.requestLandscape)await window.requestLandscape();
  else if(document.fullscreenElement)await document.exitFullscreen();
  else {await document.documentElement.requestFullscreen();if(screen.orientation&&screen.orientation.lock)await screen.orientation.lock('landscape')}
 }catch(e){if(!document.fullscreenElement)toast('请使用设备横屏或浏览器全屏')}
}
document.addEventListener('click',e=>{
 let el=e.target.closest('[data-do]');if(!el||patron.visible())return;
 unlock();let a=el.dataset.do,i=Number(a.slice(-1));sound('tap');
 if(a==='support'){patron.open();return}
 artAction(a,i);
 if(a.startsWith('info')){detail(catalog[Number(a.slice(4))]);return}
 if(a==='closeInfo'){closeInfo();return}
 journeyClick(a,i);trialClick(a);
 if(a==='screen')fullscreen();
 if(a.startsWith('pose')&&showing())poseMode(i);
 if(a==='start')start();
 if(a==='pause')pause();
 if(a==='home')home();
 if(a==='back')back();
 if(a==='resume')switchTo('play');
 if(a==='history')history();
 if(a==='gear'||a==='dress'){selection=a==='gear'?prefs.weapon:prefs.skin;showGear(a==='dress')}
 if(a.startsWith('look')){selection=Number(a.slice(4));showGear(mode==='dress')}
 if(a==='equip'&&(mode==='dress'||mode==='gear')){prefs[mode==='dress'?'skin':'weapon']=selection;save();home()}
 if(a==='book'){prior=mode;page=0;book()}
 if(a.startsWith('tab')){page=i;book()}
 if(a==='leave')menu('leave','结束本局？','<p class="sub">保留已解锁武艺，本局战绩不计入纪录</p>'+actions(btn('resume','继续游历',true),btn('home','确认退出')),'','resume');
 if(a==='audio'||a==='shake'){prefs[a]=!prefs[a];audioIcon();save();if(mode==='pause')pause()}
 if(a==='skip'){g.hp=min(g.maxHp,g.hp+playerStats.放弃功法回血);g.choice=null;studyAfterChoice()}
 if(a==='roll'&&g.rerolls){g.rerolls--;offers(g,g.choice.source);choose()}
 if(a.startsWith('pick'))select(i);
 if(a==='rethink')choose();
 if(a.startsWith('out')&&learn(g,choosing,replace(g,choosing)[i])){studyAfterChoice();if(synergy(g,choosing))toast('合招 · '+pairing(choosing)[2])}
});


const direction=[0,0,1],coarseInput=matchMedia('(pointer:coarse)');
let spinHold=null;
document.addEventListener('pointerdown',e=>{
 if(!showing()||e.target.closest('.panel,button')||!preview)return;
 spinHold={id:e.pointerId,start:e.clientX,angle:preview.rotation,target:preview};
});
window.addEventListener('pointermove',e=>{
 if(showing()&&spinHold&&spinHold.target===preview&&e.pointerId===spinHold.id)
  preview.rotation=spinHold.angle+(e.clientX-spinHold.start)/W*TAU*2
});
function dropSpin(e){if(spinHold&&spinHold.id===e.pointerId)spinHold=null}
window.addEventListener('pointerup',dropSpin);window.addEventListener('pointercancel',dropSpin);
function axis(){
 let x=+(keys.KeyD||keys.ArrowRight||0)-(keys.KeyA||keys.ArrowLeft||0),z=+(keys.KeyS||keys.ArrowDown||0)-(keys.KeyW||keys.ArrowUp||0);
 if(stick){x=stick.x-stick.u;z=stick.y-stick.v;if(Math.hypot(x,z)<6)x=z=0}
 else if(aim&&!x&&!z){x=aim.x-g.x;z=aim.z-g.z;if(Math.hypot(x,z)<.2){aim=null;x=z=0}}
 direction[0]=x;direction[1]=z;
 direction[2]=(keys.ShiftLeft||keys.ShiftRight) ? .39:stick?clamp(Math.hypot(x,z)/(H*.079),.36,1):1;
 return direction
}
function fire(ult){if(mode==='play')active(g,ult,...axis())}
function fireArt(i){
 if(mode!=='play'||artWait(g,i))return;
 const linked=chained(g,i);
 if(!castArt(g,i)){
  if(!g.choice&&g.hp>0&&(!g.route||['duel','field'].includes(g.route.phase)))toast('附近没有目标');
  return
 }
 if(linked)toast('连招 · '+techniques[g.arts.hands[i]].name);
 hud()
}
document.addEventListener('pointerdown',e=>{
 if(mode!=='play'||W<H)return;
 unlock();
 if(e.target.closest('#ult')){fire(true);return}
 if(e.target.closest('#dash')){fire(false);return}
 if(e.target.closest('#artE')){fireArt(0);return}
 if(e.target.closest('#artR')){fireArt(1);return}
 if(e.target.closest('button')||stick)return;
 aim=null;stick={id:e.pointerId,u:e.clientX,v:e.clientY,x:e.clientX,y:e.clientY};
 if(e.pointerType==='mouse'){stick.u=W/2;stick.v=H/2}
});
window.addEventListener('pointermove',e=>{if(stick&&e.pointerId===stick.id){stick.x=e.clientX;stick.y=e.clientY}});
function release(e){
 if(!stick||stick.id!==e.pointerId)return;
 let p=stick;stick=null;
 if(e.type==='pointerup'&&e.pointerType!=='mouse'&&Math.hypot(p.x-p.u,p.y-p.v)<6){
  let y=(H/2-p.y)/H/1.35,z=-view.D*y/max(.2,view.S-view.C*y);
  aim={x:g.x+(p.x-W/2)/H/1.35*(view.D-z*view.C),z:g.z+z}
 }
}
window.addEventListener('pointerup',release);window.addEventListener('pointercancel',release);
window.addEventListener('keydown',e=>{
 if(W<H||e.repeat||patron.visible())return;
 if(e.code==='Enter'&&e.target.closest?.('button[data-do]'))return;
 if(mode==='story'&&e.code==='Enter'){e.preventDefault();spoils();return}
 if(mode==='intro'&&e.code==='Enter'){e.preventDefault();engage();return}
 if(mode==='loot'){if(/^Digit[123]$/.test(e.code))selectPrize(Number(e.key)-1);if(e.code==='Enter'){e.preventDefault();goNext()}return}
 if(mode==='play'){
  if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();
  keys[e.code]=1;aim=null;
  if(e.code==='Space')fire(false);if(e.code==='KeyQ')fire(true);
  if(e.code==='KeyE'||e.code==='KeyR')fireArt(e.code==='KeyE'?0:1);
  if(e.code==='Escape'||e.code==='KeyP')pause()
 }else if(mode==='pause'&&(e.code==='Escape'||e.code==='KeyP'))switchTo('play');
 else if(mode==='choose'&&/^Digit[123]$/.test(e.code))select(Number(e.key)-1);
 else if(mode==='insight'&&/^Digit[123]$/.test(e.code)&&g.arts.options[Number(e.key)-1]!==undefined)artPick(g.arts.options[Number(e.key)-1]);
 else if(mode==='artPick'&&(e.code==='KeyE'||e.code==='KeyR'))artAction('inscribe',e.code==='KeyE'?0:1);
 else if(mode==='home'&&e.code==='Enter'){unlock();start()}
 else if(e.code==='Escape'){let close=panel.querySelector('.close');if(close&&!panel.hidden)close.click()}
});
window.addEventListener('keyup',e=>delete keys[e.code]);
window.addEventListener('resize',resize);
function blurGame(){clear();if(mode==='play')pause()}
window.addEventListener('blur',blurGame);
document.addEventListener('visibilitychange',()=>{if(document.hidden){blurGame();if(ac)ac.suspend().catch(()=>{})}else{last=0;scheduleFrame()}});
world.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;glDraw=null;blurGame();resize();toast('图形中断，已切换轻量画面')});
world.addEventListener('webglcontextrestored',()=>{lost=false;initGL();resize()});
// Scratch result: consume before the next projection. Persistent ribbons keep
// their two edges in dedicated typed buffers, never a reference to this tuple.
const screenPoint=[0,0,0];
function project(x,y,z){
 let f=1.35*H/(view.D-view.S*y-view.C*z);
 screenPoint[0]=W/2+x*f;screenPoint[1]=H/2+(z*view.S-y*view.C)*f;screenPoint[2]=f;return screenPoint
}
function circle(x,y,r,col,fill=false,w=1.4){
 ctx.beginPath();ctx.arc(x,y,r,0,TAU);if(fill){ctx.fillStyle=col;ctx.fill()}else{ctx.lineWidth=w;ctx.strokeStyle=col;ctx.stroke()}
}
function label(x,y,s,col,size,bg){
 ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold '+size+'px KaiTi,serif';
 if(bg){let w=ctx.measureText(s).width+size*1.35;ctx.fillStyle='#102727df';ctx.fillRect(x-w/2,y-size*.83,w,size*1.62)}
 else{ctx.strokeStyle='#112529ca';ctx.lineWidth=3;ctx.strokeText(s,x,y)}
 ctx.fillStyle=col;ctx.fillText(s,x,y)
}
const sheets=['water','atlas','isles','cloudsea','heroFace'].map(n=>{let img=new Image();img.src=paintedTextures[n]||n+'.webp';return img});
// Cache a small front view of each local mesh for browsers without WebGL.
const creatureIcons=[];
function creatureIcon(id){
 if(creatureIcons[id])return creatureIcons[id];
 const canvas=document.createElement('canvas');canvas.width=canvas.height=144;
 const c=canvas.getContext('2d'),v=fieldSpirit(id,false),faces=[];
 for(let i=0;i<v.length;i+=27){
  let z=0;
  for(let k=i;k<i+27;k+=9)z+=v[k+1]*.6+v[k+2]*.8;
  faces.push({i,z})
 }
 faces.sort((a,b)=>a.z-b.z);
 c.lineWidth=1.14;c.lineJoin='round';
 for(let {i} of faces){
  c.beginPath();
  for(let k=i;k<i+27;k+=9)c.lineTo(72+v[k]*63,104-50*v[k+1]+38*v[k+2]);
  c.closePath();
  const b=195+60*v[i+7];
  c.fillStyle=c.strokeStyle='rgb('+floor(b*v[i+3])+','+floor(b*v[i+4])+','+floor(b*v[i+5])+')';
  c.fill();c.stroke()
 }
 return creatureIcons[id]=canvas
}
function fallback(o,show){
 let [water,atlas,isles]=sheets;
 ctx.fillStyle='#83cfc0';ctx.fillRect(0,0,W,H);
 if(water.naturalWidth){let f=ctx.createPattern(water,'repeat');ctx.fillStyle=f;ctx.fillRect(0,0,W,H)}
 function sprite(im,id,x,z,s){
  if(!im.naturalWidth)return;
  let [u,v,q]=project(x,0,z),d=s*q,w=im.naturalWidth/3,y=[0,.333,.628,.992];
  let j=floor(id/3),a=im===atlas?y[j]:j/3,b=im===atlas?y[j+1]:(j+1)/3;
  ctx.drawImage(im,w*(id%3),im.naturalHeight*a,w,im.naturalHeight*(b-a),u-d/2,v-d*.86,d,d)
 }
 if(!show){
  if(o.route){ctx.fillStyle=['#20786613','#9d39096b','#2363c55a','#0e1538b9','#0a773567','#cf691b88','#723e9375','#dcba7042'][o.land];ctx.fillRect(0,0,W,H)}
  for(let p of o.tiles)if(p.k<3)sprite(isles,p.k,p.x-o.x,p.z-o.z,3.5*p.s);
  for(let p of o.marks)if(!p.used&&(!o.route||o.route.phase==='field'))sprite(isles,p.k+3,p.x-o.x,p.z-o.z,3);
  for(let p of o.mobs){
   if(p.native>=0){
    const [x,y,q]=project(p.x-o.x,.08,p.z-o.z),w=q*2.43;
    ctx.drawImage(creatureIcon(p.native),x-w*.5,y-w*.722,w,w)
   }else sprite(atlas,p.k===5||p.k===9?4:p.k>=6?7:p.k+3,p.x-o.x,p.z-o.z,p.boss?3.35:p.elite?2.29:1.54)
  }
  for(let p of o.drops){let [x,y]=project(p.x-o.x,.23,p.z-o.z);circle(x,y,4,'#068582',true)}
 }
 if(o.statue===undefined)sprite(atlas,o.skin,0,0,2.44);
 else sprite(atlas,[6,7,4,7,7,6,4,6][o.statue],0,0,2.94)
}
let fogWash=null,fogHeight=-1,fogDpr=0;
function render(o,show){
 let t=performance.now()*.001;
 const portrait=show&&o.demo===3;
 let pitch=portrait?-.084:show?.244:.795,mag=portrait?2.46:show?(o.statue!==undefined?6.89:6.38):(o.route&&o.route.phase==='duel'?19.15:16.85)-(prefs.shake&&o.flash?.52*o.flash:0)+max(0,1.57-W/H)*4;
 view.D=mag;view.S=sin(pitch);view.C=cos(pitch);view.W=W;view.H=H;view.show=show;view.low=low;view.t=t;
 world.style.transform=overlay.style.transform=show?'none':('translate('+(prefs.shake?sin(o.t*114)*o.shake*17:0)+'px,'+(prefs.shake?cos(o.t*88)*o.shake*12:0)+'px)');
 ctx.clearRect(0,0,W,H);
 if(glDraw)glDraw(o,view);
 else{ctx.save();if(show)ctx.translate(-W*.23,H*.21);fallback(o,show);ctx.restore()}
 if(show){
  if(glDraw&&o.statue!==undefined)label(W*.242,H*.92,'左右拖动 · 转身',ivory,clamp(.022*H,11,21),true);
  return
 }
 paintCombat(o);
 let fs=clamp(H*.025,11,27);
 if(!fogWash||H!==fogHeight||dpr!==fogDpr){
  fogHeight=H;fogDpr=dpr;fogWash=ctx.createLinearGradient(0,0,0,H);
  fogWash.addColorStop(0,'#ffedc976');fogWash.addColorStop(.25,'#f0e7cd00');fogWash.addColorStop(.74,'#08283200');fogWash.addColorStop(1,'#012f3e4a')
 }
 ctx.fillStyle=fogWash;ctx.fillRect(0,0,W,H);
 for(let m of o.marks)if(!m.used&&(!o.route||o.route.phase==='field')){
  let [x,y]=project(m.x-o.x,[3.82,2.86,1.6][m.k],m.z-o.z);
  if(x>fs*3&&x<W-fs*3&&y>H*.18&&y<H*.88)label(x,y,'◇ '+places[m.k],'#ffdf86',fs,true);
  else if(m===o.target&&(!o.route||!goal(o))){
   let vx=m.x-o.x,vz=(m.z-o.z)*.8,a=atan2(vz,vx),v=min((W*.5-4.6*fs)/abs(cos(a)),H*.31/abs(sin(a)));
   x=W/2+cos(a)*v;y=H/2+sin(a)*v;
   if(x>W*.71&&y>H*.53)y=H*.51;
   label(x,y,places[m.k]+' '+Math.ceil(dist(m,o))+'丈','#ffe7a1',fs*.9,true);
   ctx.save();ctx.translate(x+cos(a)*3.55*fs,y+sin(a)*1.4*fs);ctx.rotate(a);ctx.fillStyle='#c84318';ctx.beginPath();ctx.moveTo(fs,0);ctx.lineTo(0,-fs*.5);ctx.lineTo(0,fs*.5);ctx.fill();ctx.restore()
  }
 }
 for(let m of o.mobs)if(m.hp<m.max&&!m.boss){
  let [x,y,f]=project(m.x-o.x,m.elite?2.29:1.72,m.z-o.z);ctx.fillStyle='#2d2222';ctx.fillRect(x-f*.34,y,.68*f,3);ctx.fillStyle='#ff5237';ctx.fillRect(x-f*.34,y,.68*f*m.hp/m.max,2)
 }
 let popups=0;
 for(let h of o.hits){
  if(!h.c&&o.hits.length>13||popups++>(o.flash?5:12))continue;
  let [x,y]=project(h.x-o.x,1.65+(.62-h.time)*1.85,h.z-o.z);
  ctx.globalAlpha=min(1,h.time*5);label(x,y,h.n,h.c?'#ffe15d':'#fffce5',fs*(h.c?1.58:1.1))
 }
 ctx.globalAlpha=1;
 if(o.combo>3)drawStreak(o,fs);
 if(o.route&&o.route.formStart>0&&o.t-o.route.formStart<.79){
  ctx.save();ctx.globalAlpha=min(1,(.79-o.t+o.route.formStart)*3);
  label(W*.133,H*.375,signatures[o.weapon][0],gold,fs*1.02,true);ctx.restore()
 }
 if(o.hurt){ctx.strokeStyle='rgba(195,25,9,'+o.hurt*2+')';ctx.lineWidth=H*.032;ctx.strokeRect(0,0,W,H)}
 if(stick||coarseInput.matches){
  let p=stick||{u:W*.125,v:H*.798,x:W*.125,y:H*.798},l=H*.094,a=atan2(p.y-p.v,p.x-p.u),r=min(l,Math.hypot(p.y-p.v,p.x-p.u));
  circle(p.u,p.v,l,'#0e292e38',true);circle(p.u,p.v,l,'#fffce29e');circle(p.u+cos(a)*r,p.v+sin(a)*r,l*.42,'#ffffffaf',true)
 }
}
function put(k,v){let e=$(k);if(e.textContent!==String(v))e.textContent=v}
const hudState={};
$('dash').innerHTML=insignia(10)+'<strong id="dashTime"></strong>';
$('ult').innerHTML=insignia(11)+'<strong id="ultTime"></strong>';
function hud(){
 const s=hudState,plain=coarseInput.matches,second=floor(g.played||g.t),hp=Math.ceil(g.hp);
 if(s.lv!==g.lv){s.lv=g.lv;put('level',g.lv+'境')}
 if(s.hp!==hp||s.max!==g.maxHp){
  s.hp=hp;s.max=g.maxHp;put('hp',hp+' / '+s.max);
  $('life').style.width=(100*hp/s.max)+'%'
 }
 if(s.second!==second){s.second=second;put('clock',format(g.played||g.t))}
 if(s.kills!==g.kills){s.kills=g.kills;put('count','斩 '+g.kills)}
 if(!g.route&&s.land!==g.land){s.land=g.land;put('land',lands[g.land])}
 if(s.xp!==g.xp||s.need!==g.need){s.xp=g.xp;s.need=g.need;$('xp').style.width=(100*s.xp/s.need)+'%'}
 updateRack();
 let boss=null;
 for(let i=0;i<g.mobs.length;i++)if(g.mobs[i].boss){boss=g.mobs[i];break}
 if(s.boss!==!!boss){s.boss=!!boss;$('boss').hidden=!boss;s.bossLife=-1}
 if(!g.route&&boss&&(s.bossLife!==boss.hp||s.bossType!==boss.k||s.bossMax!==boss.max)){
  s.bossLife=boss.hp;s.bossType=boss.k;s.bossMax=boss.max;
  put('boss',(boss.k===3?'赤面夜叉':'青冥山君')+'　'+Math.ceil(boss.hp)+' / '+Math.ceil(boss.max));
  $('boss').style.background='linear-gradient(90deg,#a22419 '+(boss.hp/boss.max*100)+'%,#281722 0)'
 }
 topRoad(g);
 artHud(g,plain);
 const cd=Math.ceil(g.ultCD||0),dash=Math.ceil(10*g.dash),charge=floor(g.charge);
 if(s.dash!==dash||s.mobile!==plain){
  s.dash=dash;put('dashTime',dash?(dash/10).toFixed(1):'');$('dash').className=dash?'cool':'';$('dash').dataset.key=plain?'踏浪':'空格 · 踏浪'
 }
 if(s.cd!==cd||s.charge!==charge||s.mobile!==plain){
  s.cd=cd;s.charge=charge;
  let ult=$('ult');put('ultTime',cd||'');ult.classList.toggle('cool',!!cd);ult.classList.toggle('ready',!cd&&charge===100);
  ult.style.setProperty('--charge',charge+'%');ult.dataset.key=(plain?'':'Q · ')+(cd?'调息':charge===100?'万剑归宗':charge+'%')
 }
 let hint=g.route&&g.route.phase!=='field'?2:g.t>11?2:g.t<5?0:1;
 if(s.hint!==hint||s.mobile!==plain){
  s.hint=hint;s.mobile=plain;$('hint').hidden=hint===2;
  put('hint',hint===0?(plain?'摇杆移动 · '+techStats.连招窗口秒+' 秒内接另一招':'WASD 移动 · E / R '+techStats.连招窗口秒+' 秒内连招'):'拾取青玉破境 · 暂停可换招')
 }
}
// Lower the world resolution before cosmetic detail. Allow recovery only
// after a sustained quiet window and never while a finisher is on screen.
function adaptQuality(dt){
 if(!glDraw)return;
 // While a pack fills the view, count sustained frame-time debt. A single
 // resize or first shader upload cannot trip the lower resolution tier.
 const dense=!qualityTier&&g&&g.mobs.length>=65;
 const cost=dense?clamp((dt-.0215)*200,-1,1):dt>.045?1:-1;
 slow=clamp(slow+cost,0,18);
 recovery=low?(dt<.031?recovery+dt:max(0,recovery-dt*3)):0;
 if(slow>=(qualityTier?16:13)&&qualityTier<2)qualityTier++;
 else if(qualityTier>0&&recovery>=4&&!g.nova&&g.mobs.length<65)qualityTier--;
 else return;
 low=qualityTier!==0;recovery=slow=0;resize(true)
}
function frame(now){
 queued=0;scheduleFrame();
 if(document.hidden||W<H)return;
 if(showing()){if(now-last>=30){render(preview,true);last=now}return}
 if(mode!=='play')return;
 let dt=last?min(.096,(now-last)/1000):.016;last=now;
 adaptQuality(dt);
 timer+=dt;
 while(timer>=1/60){step(g,1/60,...axis());timer-=1/60}
 if(g.hp>0&&g.route?.phase==='intro'&&fightLord(g)){
  markLordReached();
  notice(g,'迎战 · '+g.route.def.boss,1.2)
 }
 render(g,false);hud();music();
 if(g.hp<=0)finish();
 else if(g.route&&g.route.phase==='loot')spoils();
 else if(g.choice){sound('up');choose()}
}
audioIcon();resize();

