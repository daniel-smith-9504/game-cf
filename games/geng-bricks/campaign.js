'use strict';
// Persist only gate access, fixed layout seed and per-gate best times.
const gates=[
 ['初入水关',[-1,-2,-3],0],
 ['双猫拨珠',[0,1,3,5],0],
 ['铜牛镇闸',[2,3,0],4,25],
 ['斜巷回声',[4,1,5,2],0],
 ['长桥合围',[3,4,0,5,1],0],
 ['猫爪迷阵',[0,3,1],2,19],
 ['霜河疾走',[5,0,4,2,1],0],
 ['重甲连城',[2,5,2,3,4],0],
 ['刀盾破阵',[4,2,5],7,24],
 ['鲸吞岁末',[4,0,1,3],8,54]
];
let stage=1,entry=null,book={pages:{},clear:false},bossShot=[],stageClock=0;
const slotKey='wallbreak.ten.v1';
if(!hosted){
 const existing=localRead(slotKey);
 if(existing?.pages)book=existing;
 book.best=localRead(bestKey)||book.best||{}
}
function saveBook(){scheduleSync()}
function gateName(n=stage){return '第 '+n+' 关 · '+gates[n-1][0]}
function encounter(){return gates[stage-1][2]}
function prepareStage(){
 const [,rows]=gates[stage-1];
 stageClock=0;bossShot=[];wave.length=0;
 let rng=(layoutSeed+stage*1031)%2147483647;
 Array.from({length:waveCount[stage]},(_,i)=>i).forEach(i=>{
  const id=i<rows.length?rows[i]:(i%4===3?rows[(i+stage)%rows.length]:(i+stage+Math.floor(i/4))%formations.length);
  rng=rng*16807%2147483647;
  let mirror=stage>1&&rng%2;
  const source=id<0?initialWave[-id-1][1]:formations[id];
  const layout=source.map(([id,x,y,w=1,h=1])=>[id,mirror?6-x-w:x,y,w,h]);
  const easy=[[[0,0,0,1,2],[2,2,0],[0,3,0,1,2],[7,4,0,2,1]],[[2,0,0],[7,1,0,2,1],[1,3,0],[0,5,0,1,2]],[[0,1,0,1,2],[7,2,0,2,1],[2,4,0]]];
  const pattern=(stage===1&&(i<4||i%3!==0)||stage===4&&i<3)?easy[i%3].map(([id,x,y,w=1,h=1])=>[id,mirror?6-x-w:x,y,w,h]):layout;
  if((stage===1||stage===4)&&i>2&&i%2)for(const e of pattern)e[1]=6-e[1]-e[3];
  wave.push([i*6.65,pattern])
 });
 for(const id of ['atlas','continueRun','map','closeMap'])$(id).hidden=true;
}
function enterGate(n,data){
 if(hosted&&n>2&&!granted){openSupport(n);return}
 stopSpeech();unlock();stage=n;entry=null;layoutSeed=data?.layoutSeed||2027;
 init();stageKit();openGate()
}
function openGate(){
 mode='run';last=performance.now();acc=0;clearInput();

 switchScreen();log('gate',stage,layoutSeed);notice(unlocks[stage])
}
function passGate(){
 recordGate();const page={layoutSeed};
 book.pages[stage+1]=page;saveBook();
 mode='pass';clearInput();$('pause').hidden=true;
 $('again').textContent='进入第 '+(stage+1)+' 关  ›';$('again').hidden=false;
 $('other').textContent='查看关卡';$('other').hidden=false;cue('win');switchScreen();if(stage===2&&hosted&&!granted)openSupport(0)
}
function primary(){
 if(mode==='pass')enterGate(stage+1,book.pages[stage+1]);
 else if(mode==='end')enterGate(stage,book.pages[stage])
}
let mapFrom='ready';
function showMap(){
 if(mode!=='map')mapFrom=mode;mode='map';switchScreen();clearInput();
 for(let id of ['again','other','resume','auto','pause','continueRun','map'])$(id).hidden=true;
 $('atlas').hidden=$('closeMap').hidden=false;
 [...$('atlas').children].forEach((button,i)=>{
  const n=i+1,g=gates[i],open=n===1||!!book.pages[n];
  button.disabled=!open;button.className=g[2]?'chief':'';
  button.textContent=String(n).padStart(2,'0')+'  '+g[0]+(g[2]?'  ◆':'');
  const note=document.createElement('small');
  note.textContent=open?(book.times?.[n]?fixedTime(book.times[n]):hosted&&n>2&&!granted?'待验证':'可挑战'):'未解锁';
  button.append(note)
 })
}
function homeButtons(){
 $('map').style.left='18%';
 $('map').hidden=false;$('continueRun').hidden=!book.pages[2];
 $('continueRun').textContent='续关 · 第 '+highestGate()+' 关'
}
function highestGate(){return Math.max(1,...Object.keys(book.pages).map(Number))}
function bindCampaign(){
 gates.forEach((_,i)=>{
  let b=document.createElement('button');b.onclick=()=>enterGate(i+1,book.pages[i+1]);$('atlas').appendChild(b)
 });
 $('again').onclick=primary;$('map').onclick=showMap;
 $('other').onclick=showMap;
 $('continueRun').onclick=()=>enterGate(highestGate(),book.pages[highestGate()]);
 $('closeMap').onclick=()=>{
  $('atlas').hidden=$('closeMap').hidden=true;mode=mapFrom;switchScreen();
  if(mode==='ready'){homeButtons();$('pause').hidden=false}
  else if(mode==='pause'){$('pause').hidden=$('resume').hidden=$('auto').hidden=$('map').hidden=false}
  else $('again').hidden=$('other').hidden=false
 };
 homeButtons()
}
function campaignTick(){
 stageClock=tick/120;
 if(!elite&&index<wave.length&&stageClock>=wave[index][0])spawn();
 if(!elite&&index===wave.length){
  const timeout=stageClock>=wave[wave.length-1][0]+12;
  const empty=!enemies.some(e=>!e.dead);
  if((empty||timeout)&&!run.drops.length&&!run.attack){
   if(encounter())startElite();else{
    for(const e of enemies)if(e.lamp!=null)run.lost.push(e.lamp);
    passGate();return
   }
  }
 }
 if(elite){if(stage===3)advanceElite();else bossCycle()}
}
function beginSpecial(){
 const a=elite;a.phase='sweep';a.clock=0;a.volley=0;a.cycle=0;
 a.hw=stage===10?60:stage===9?70:46;a.hh=stage===10?72:46;
 a.cols=stage>=9?3:2;a.rows=stage===10?3:2;a.y=stage===10?213:189;
 a.kind=stage===6?1:2;a.hp=a.maxHp=gates[stage-1][3];
 log('boss',stage,a.id);bossShot=[]
}
function bossCycle(){
 const a=elite,t=a.clock+=dt;
 a.volley+=dt;
 const fish=stage===10,cat=stage===6;
 const rage=fish&&a.hp<=a.maxHp/2;
 a.x=180+(fish?71:cat?96:65)*sin(t*(cat?1.55:fish?.82:1.08));
 a.y=(fish?222:195)+18*sin(t*1.8);
 if(a.volley>(rage?3.1:cat?(a.hp<10?3.4:4.2):(a.hp<=12?3.6:4.3))){
  a.volley=0;a.cycle++;a.phase='tell';
  a.gap=clamp(P.x+(P.x>180?-67:67),86,274);
  
  a.lock=P.x;a.origin=a.x;a.sign=P.x>180?1:-1;cue('alert');log('tell',a.x,a.gap)
 }
 if(a.phase==='tell'&&a.volley>1.05){
  a.phase='expose';cue(fish?'tide':cat?'fire':'blade');
  if(fish){
   for(let j=0;j<(rage?2:1);j++)bossShot.push({wave:true,gap:a.gap,y:a.y+68-j*82,v:rage?173:148})
  }else if(cat){
   const ball=balls.filter(b=>b.live&&!b.pin).sort((x,y)=>x.y-y.y)[0];
   if(ball){ball.vx=a.x>180?-325:325;ball.vy=406;ball.returning=false;ball.path=[]}
   for(let side of [a.sign,-a.sign])bossShot.push({claw:true,side,delay:side===a.sign?0:(a.hp<=9?.72:1.04),u:0,x:180+side*70,y:246})
  }else{
   for(let x of swordLanes(a))bossShot.push({x,y:205,v:360,dx:0,blade:true,age:0})
  }
 }
 if(a.phase==='expose'&&a.volley>2.95)a.phase='sweep';
 for(let s of bossShot){
  if(s.claw){
   s.delay-=dt;if(s.delay>0)continue;
   s.u+=dt/(a.hp<=9?.95:1.19);s.y=246+363*s.u;s.x=180+clawPos(s.side,s.u);
   if(!s.hit&&Math.abs(s.y-P.y)<18&&Math.abs(s.x-P.x)<31){s.hit=true;hurt(a,'裂爪',s.x)}
   continue
  }
  if(s.blade){
   if(s.lodged){s.age+=dt;if(s.age>1.1)s.y=700;continue}
   if(s.y>=493){s.y=493;s.lodged=true;burst(s.x,s.y+44,'#bf8cff',13);continue}
  }
  s.y+=s.v*dt;
  if(!s.wave)s.x+=s.dx*dt;
  if(s.wave&&!s.hit&&!s.safe&&Math.abs(P.y-s.y)<13&&Math.abs(P.x-s.gap)<=44){
   s.safe=true;run.crossed=true;run.tideBonus=tick+264;log('safeWave',P.x,P.y);tone(440,890)
  }
  if(!s.hit&&(s.wave?abs(P.y-s.y)<13&&abs(P.x-s.gap)>44:hypot(P.x-s.x,P.y-s.y)<22)){
   s.hit=true;hurt(a,fish?'潮汐':cat?'爪击':'刀锋',s.wave?P.x:s.x)
  }
 }
 bossShot=bossShot.filter(s=>s.y<610)
}
function swordLanes(a){return a.hp<=12&&a.cycle%2===0?[118,242]:[86,274]}
function bossArt(){
 let a=elite;if(!a||stage===3||run.win)return;
 const fish=stage===10,cat=stage===6;
 if(fish){
  for(let j=0;j<2;j++){
   let p=(a.clock*.6+j/2)%1;
   c.globalAlpha=(1-p)*.85;oval(a.x,a.y+56,70+p*36,16+p*15,null,mint,2);c.globalAlpha=1
  }
  if(a.phase==='expose')label('进食中',a.x,a.y+92,14,gold)
 }
 if(a.phase==='tell'){
  c.setLineDash([6,5]);
  if(fish){
   for(let d of [-1,1])line(mint,2,[a.gap+d*44,333],[a.gap+d*44,600]);
   label('浪隙',a.gap,393,13,mint)
  }else if(cat){
   for(let side of [a.sign,-a.sign]){
    c.strokeStyle=side===a.sign?red:gold;c.lineWidth=2;c.beginPath();
    for(let i=0;i<=20;i++)c.lineTo(180+clawPos(side,i/20),246+i*18);c.stroke();
    label(side===a.sign?'壹':'贰',180+side*97,458,18,side===a.sign?red:gold)
   }
  }else for(let x of swordLanes(a))line(red,4,[x,a.y],[x,545]);
  c.setLineDash([])
 }
 if(stage===9&&a.phase!=='expose')line(gold,5,[a.x-61,a.y+47],[a.x+61,a.y+47]);
 for(let s of bossShot){
  if(s.wave){
   for(const [l,r] of [[28,s.gap-44],[s.gap+44,332]]){
    if(l>=r)continue;
    drawTide(l,r,s.y,l===28?-1:1)
   }
  }else if(cat)drawClaw(s);
  else{
   greatSword(s.x,s.y,0,1.55);
   if(s.lodged){oval(s.x,s.y+54,31,10,null,'#efcaff',2);for(let d of [-1,1])line('#ab86ff',3,[s.x,s.y+54],[s.x+d*26,s.y+25])}
  }
 }
}
function gateOverlay(){
 if(mode==='map'){
  overlay(47,553);txt(book.clear?'十 关 已 破':'十 关 水 路',180,84,18,gold);
  txt('◆ 守关首领  ·  选择已解锁的关卡',180,119,13,white);
  txt('已通关  '+Object.keys(book.times||{}).length+' / 10   ·   '+(totalTicks()?fixedTime(totalTicks()):'逐关挑战'),180,472,15,mint);
  txt('关卡独立 · 每关重新积灵选招',180,504,12,paper)
 }else if(mode==='pass'){
  overlay(89,516);txt('水 关 已 过',180,125,16,gold);txt(gateName(),180,178,22,white);
  for(let j=0;j<3;j++){
   const x=88+j*92;
   seal(x-42,205,84,64,'#06252a','#c6a3676a',8);
   txt(['通关用时','破甲','接返'][j],x,225,11,paper);
   txt([fixedTime(tick),stats.break,stats.catch][j],x,254,j?21:16,j?mint:gold)
  }
  txt(loadout()+'  '+run.lv+'阶  ·  精英 '+run.cleared,180,291,14,mint);
  txt('下一关 · '+unlocks[stage+1],180,320,13,gold);const n=gates[stage];
  txt(n[2]?types[n[2]]:n[0],180,351,21,white);
  txt(hosted&&stage===2&&!granted?'验证关注与三连后继续':syncLabel,180,383,12,paper)
 }
}
