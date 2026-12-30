'use strict';
let mode='home',homeTime=0,run=null,slow=false,drag=null,slowPointer=null,keyL=false,keyR=false,sequence=0;
let cleanView=false,tapTime=-1000;
function toggleView(){cleanView=!cleanView;document.body.classList.toggle('clean',cleanView);$('clean').innerText=cleanView?'显示界面':'隐藏界面';$('viewTip').hidden=!cleanView}
let targetX=0,comboTTL=0,scoreText=-1,shotClock=0,scaleEstimate=16,sampleClock=0;
function setSun(s,x=0){
 sun.position.set(x+15,21,-s+22);sun.target.position.set(x,0,-s);
}
function hero(){
 let t=homeTime;steel.uniforms.finishId.value=save.equip;saw.visible=save.equip===3;
 updateRoad(0);
 cars.forEach((c,i)=>{c.root.visible=i===0});
 let car=cars[0].root;cars[0].proxy.visible=false;cars[0].whole.visible=true;
 car.position.set(.57,0,-4.3);car.rotation.y=-.2;
 roll.group.visible=roll.shadow.visible=true;
 roll.group.position.set(-.52,radius,.23);roll.group.rotation.set(0,-.68+.045*sin(t*.52),0);
 roll.axle.rotation.x=.84;
 roll.shadow.material.opacity=.76;roll.shadow.position.set(-.52,.024,.23);roll.shadow.rotation.z=roll.group.rotation.y;
 let d=small?6.36:7.67;
 cam.fov=small?clamp(68+(.55-ratio)*42,66,79):53;cam.updateProjectionMatrix();
 cam.position.set(.45+sin(t*.5)*.23,4.53+sin(t*.64)*.093,d);
 cam.lookAt(.025,1.35,-.4);setSun(0);
}
function setSlow(flag){
 slow=flag;$('slow').classList.toggle('on',slow);
}
function release(){
 pressKey=false;tapTime=-1000;if(tour)tour.charge=0;
 for(const [el,id] of [[$('play'),drag?.id],[$('slow'),slowPointer]]){
  if(id!=null&&el.hasPointerCapture(id))el.releasePointerCapture(id)
 }
 keyL=keyR=false;drag=null;slowPointer=null;setSlow(false)
}
function switchMode(m){
 mode=m;document.body.dataset.mode=m;release();
 $('hud').style.opacity=$('pause').parentElement.style.opacity=''
}
function home(){
 prologue=null;
 if(cleanView)toggleView();
 ++sequence;dismiss();audioFX.resume();audioFX.stop();resetWrecks();clearWorld();roll.clean();switchMode('home');draw()
}
function start(type='classic',follow=false){
 const prepared=!!prologue;
 prologue=null;
 if(type!=='lab'&&type!=='endless')type='classic';
 if(cleanView&&mode==='home')toggleView();
 dismiss();
 const id=++sequence;
 let loading=audioFX.decode();
 audioFX.resume();if(!follow)audioFX.stop();
 if(!prepared){resetWrecks();clearWorld();roll.clean()}
 run={s:0,v:29,x:0,vx:0,h:0,vy:0,angle:.89,air:null,fall:0,bounce:0,bounceV:0,shake:0,impact:0,impactSpan:0,combo:0,best:0,hit:0,center:0,top:0,elapsed:0,wall:0,lastSmash:-1,nextGap:0,final:-1,crash:false,yaw:0,pan:0,lean:0,landing:0,kick:0,rock:0};
 resetHeat(run);targetX=0;comboTTL=0;scoreText=-1;
 if(type!=='classic'){createTour(type);run.v=type==='lab'?labState.speed/3.6:24;stream(run,0)}
 if(follow){
  run.pullback=clamp(17/run.v,.34,.68);
  run.angle=throwAngle(flightTime);run.bounce=1.06;run.bounceV=-1.38;
  run.spinRate=run.v/(radius*(tour?.size||1))
 }
 $('combo').textContent='';$('caption').textContent='';switchMode('run');
 Promise.resolve(loading).then(()=>{
  if(id!==sequence||mode!=='run')return;
  audioFX.music(run);if(!tour&&run.wall<.92)audioFX.play('title',.71,1.02)
 });
 wreckStep(0,0);updateRoad(0);
 last=performance.now();draw()
}
function pause(){if(mode!=='run')return;
 $('loadout').textContent=tour?(tour.type==='lab'?'沙盒 · '+tour.plan.length+' 个目标':Object.entries(tour.skills).map(([k,n])=>perks[k][0]+' ×'+n).join('　')||'每 500 米或击破 10 辆车，选择一次强化'):'';
 describeMass(tour);switchMode('pause');window.mobileUI?.paused();audioFX.pause()}
function resume(){if(mode!=='pause')return;last=performance.now();audioFX.resume();switchMode('run')}
function finishRun(){
 switchMode('end');audioFX.hum();
 if(tour){tourResults();return}
 $('ending').textContent=run.hit===12?'全车碾压！':run.crash?'重卡击破！':'冲坡完成';
 $('finalScore').textContent='撞毁 '+run.hit+' / 12 辆　·　正中 '+run.center+' 辆';
}
function steer(dt,r){
 const factor=roadFactor(),agility=factor*(1+(tour?.mods.road3||0)/100);
 if(keyL||keyR)targetX+=((keyR?1:0)-(keyL?1:0))*dt*8.65*agility;
  targetX=clamp(targetX,-laneLimit(),laneLimit());
 const grip=r.air?.76*(1+(tour?.mods.road6||0)/100):1;
 let ax=(targetX-r.x)*189-25*r.vx;
 r.vx=clamp(r.vx+clamp(ax,-114*agility,114*agility)*dt*grip,-10*agility,10*agility);
  r.x=clamp(r.x+r.vx*dt,-laneLimit()-.06,laneLimit()+.06);
 r.yaw=mix(r.yaw,clamp(-r.vx*.05,-.31,.31)+sin(r.s*.12)*.014,1-exp(-10*dt));
 r.pan=mix(r.pan,r.x,1-exp(-9*dt));
 r.lean=mix(r.lean,clamp(r.vx*-.01+Math.sign(r.x)*smooth(4.8,6.8,abs(r.x)/factor)*.35,-.37,.37),1-exp(-13*dt))
}
function setCombo(msg){run.message=msg;run.nextHeat=0;comboTTL=.72;$('combo').textContent=msg}
function contact(c,r){
 let power=strike(c,r.x,r.v,r.angle),deadOn=c.truck?abs(r.x-(c.x-2.84))<1.28:abs(r.x-c.x)<.96;
 r.hit++;if(deadOn)r.center++;
 r.combo++;r.best=max(r.best,r.combo);r.shake=c.truck?.36:.105+.077*power;
 rebound(r,c,power,r.x-c.x);
 const critical=directImpact(r,c,deadOn);
 if(critical)r.critText='暴击！ '+r.combo+' 连撞';
 r.kick=clamp((r.x-c.x)*-.216,-.29,.29)+.063*cos(c.s);r.rock+=c.truck?-.089:r.kick*.38;
 r.v*=c.truck?.55:r.rush>0?.992:.966;
 if(!c.truck)buildHeat(r);
 r.impact=r.impactSpan=c.truck?.49:.155;
 if(c.id===0)audioFX.play('mass',.64,1,.308);
 if(c.truck)r.crash=true;
 if(r.hit>1||deadOn)setCombo((deadOn?'正中！ ':'')+r.combo+' 连撞');
 if(navigator.vibrate&&!window.TESTING&&mode==='run')try{navigator.vibrate(c.truck?[48,32,63]:19)}catch{}
}
function simulate(dt,real){
 let r=run;r.elapsed+=dt;r.wall+=real;comboTTL-=real;
  r.impact=max(0,r.impact-real);r.shake*=exp(-dt*12.8);
 stepRush(r,dt);bounceStep(r,dt);
 r.landing*=exp(-dt*9);r.kick*=exp(-dt*4.73);r.rock*=exp(-dt*2.22);
 if(tour){driveTour(dt,real,r);return}
 if(r.final<0){
  steer(dt,r);
  r.v=r.v>37.56?max(37.56,r.v-dt*(r.rush>0?.4:30)):min(37.56,r.v+dt*(r.v<36?4.46:1.96));r.top=max(r.top,r.v);
  let prev=r.s;r.s+=r.v*dt;
  spinCoil(r,dt,r.s-prev);
  const gap=gaps[r.nextGap];
  if(!r.air&&gap&&r.s>=gap.a){
   let len=gap.b-gap.a+gap.extra;
   r.air={start:gap.a,end:gap.a+len,alt:gap.a===gaps.at(-1).a?3.51:1.33+.115*r.nextGap};
   r.nextGap++;
  }
  if(r.air){
   let t=clamp((r.s-r.air.start)/(r.air.end-r.air.start));
   r.h=r.air.alt*4*t*(1-t);
   if(t>=1){
    r.air=null;r.h=0;r.landing=.17;r.shake=.085;
    roll.dent(.67*sin(r.s*1.1),PI-r.angle,.29);
    audioFX.play('land'+(r.nextGap%4),.58,.93+rand()*.19);audioFX.thud(.49);vapor.dust(r.x,0,-r.s,7)
   }
  }
  for(let c of cars){
   let dx=(r.x-c.x)/cos(c.yaw);
   if(c.hit||abs(c.s-r.s)>6)continue;
   let front=c.s+dx*sin(c.yaw)-c.w-(c.truck?1.06:.82);
   if(r.s>=front&&prev<front+2*c.w+.4&&abs(dx)<c.L*.5+half-.082&&r.h<.86)contact(c,r)
  }
  for(let i=0;i<stops.length;i++)if(prev<stops[i]+4.7&&r.s>=stops[i]+4.7&&!cars.some(c=>c.idx===i&&c.hit)){
   r.heat=r.combo=0;setCombo('擦肩而过')
  }
  if(r.s>=finish-(r.crash?1.31:-1.68)){
   r.rush=r.surge=r.heat=0;r.final=0;r.finalStart=r.s;r.endX=r.x;r.endAngle=r.angle;release()
  }
 }else{
  r.final+=dt;
  let t=r.final,d=r.crash?10.2:19;
  r.s=r.finalStart+d*(1-exp(-t*2.42));
  r.v=d*2.42*exp(-t*2.42);
  r.x=r.endX+(r.crash?1.46:0)*sin(min(t,1.3)*1.18);
  r.h=r.crash?abs(sin(t*6.71))*exp(-t*2.64)*2.86:0;
  r.angle=r.endAngle-(r.s-r.finalStart)/radius;r.yaw+=dt*1.45*exp(-t);
  if(t>=2.31&&mode==='run')finishRun()
 }
 wreckStep(dt,r.s);
}
function tick(seconds){
 if(mode==='intro'){advanceIntro(seconds);return}
 const r=run;
 if(mode==='end'){
  if(r.final<4.3){r.final+=seconds;wreckStep(seconds,r.wreck?.s??r.s)}return
 }
 if(mode!=='run')return;
 let rem=seconds;
 while(rem>1e-6&&mode==='run'){
  let real=min(rem,1/120);
  // Hold the struck frame without advancing physics, wear or ability timers.
  if(r.hitStop>0){
   const hold=min(real,r.hitStop);
   r.hitStop-=hold;r.wall+=hold;r.impact=max(0,r.impact-hold);rem-=hold;
   continue
  }
  let time=slow?.205:1;
  if(r.impact>0)time*=1-(r.crash?.84:r.rush>0?.39:.72)*smooth(0,1,r.impact/r.impactSpan);
  simulate(real*time,real);rem-=real
 }
 audioFX.music(r);audioFX.hum(mode==='run'?r.v:0,!r.air&&r.bounce<.12,r.angle,slow?.46:1)
}
function chase(){
 let r=run,s=r.s,f=r.final;
 updateRoad(r.wreck?.s??s);
 const ground=floorY(r.x),gap=r.air?sin(PI*clamp((s-r.air.start)/(r.air.end-r.air.start))):0;
 roll.group.position.set(r.x,radius+ground+r.h+r.bounce+r.axleLift+.008*cos(r.angle*2),-s);
 roll.group.rotation.set(0,r.yaw+r.kick+.038*gap,r.lean+r.axleLean+r.rock*cos(r.elapsed*22)+gap*.052,'YXZ');roll.axle.rotation.x=r.angle;
 roll.group.visible=true;roll.shadow.visible=!overGap(s);
 roll.shadow.position.set(r.x,.022+ground,-s);roll.shadow.rotation.z=r.yaw;
 roll.shadow.material.opacity=.78*(1-clamp(r.h*.55+r.bounce*.54));
 let k=r.shake*(slow?.48:1);
 let intro=1-smooth(0,.76,r.wall);
 let vertical=small?69:55, distance=small?10.31:12;
 const moving=smooth(0,1,r.v/39);
 let near=0;if(tour){for(let c of cars)near=max(near,1-smooth(1,14,abs(c.s-s-1)))}else for(let z of stops)near=max(near,1-smooth(1,14,abs(z-s-1)));
 let bump=r.landing;
 cam.fov=vertical+moving*1.21+2.6*(1-smooth(0,.23,r.wall-r.lastSmash))-2.4*intro-(slow?2.8:0);
 let cx=r.pan*.91+sin(s*.032)*near*.95-.09*r.vx+intro*1.39+sin(s*.047)*.072;
 let cy=(small?6.42:6.8)+near*1.36+r.h*.55+ground*.79-bump+gap*.93-.91*intro;
 let cz=-s+distance-1.89*intro-.76*near;
 let tx=r.x*.87,ty=1.69+near*.75+ground*.56+r.h*.73,tz=-s-.15;
 if(tour){
  const size=tour.size,delta=size-1,dist=max(.03,delta),dead=tour.dead;
  roll.group.position.y+=delta*radius;
  if(tour.boost>0)cam.fov+=5.11*smooth(0,.32,tour.boost);
  cy+=dist*5.18+1.26;cz+=dist*5.92;ty+=delta*radius+.78+dist*.81;
  if(f>=0&&!dead){
   let blend=smooth(0,1.434,f);
   cx=mix(cx,clamp(r.x-3.43,-6,4),blend);tx=mix(tx,r.x*.8,blend);
   cz+=blend*2.73;cy+=blend*.55;ty+=blend*.65
  }
  animateTour()
 }else if(f>=0){
  let t=smooth(.015,1.74,f),wide=small?clamp(.89/ratio,1.22,2.18):1.48;
  let eyeS=mix(r.finalStart,finish+2.45,t);
  cx=mix(cx,-3.68-t*.54+.47*sin(f*.55),t);
  cy=mix(cy,4.56+.26*cos(.57*f),t);
  cz=mix(-r.finalStart+distance,-eyeS+10.3*wide,t);
  tx=mix(tx,1.05,t);ty=mix(1.4,1.48,t);tz=mix(-r.finalStart,-finish-.84,t);
  cam.fov=mix(cam.fov,small?65:43,t);
 }
 cy-=.44*r.bounce;ty+=.16*r.bounce;cz+=.29*r.bounce;
 cam.fov+=r.surge*8.8;cz+=r.surge*.6;cy-=r.surge*.67;
 if(r.wreck){
  const w=r.wreck,sz=tour.size,look=smooth(.09,w.stop+.24,f);
  const wide=ratio>=1.25,side=w.side,d=sz*(wide?max(8.85,13.2/ratio):max(H<700?13.1:12,6.55/ratio));
  const rise=floorY(w.x),travel=w.s-s;
  cx=mix(cx+(w.x-r.x)*.73,w.x-side*d*.63,look);
  cy=mix(cy+w.height*.49,rise+sz*.67+d*.34,look);
  cz=mix(cz-travel,-w.s+d*.705,look);
  tx=mix(tx+w.x-r.x,w.x,look);
  ty=mix(ty+w.height*.65,rise+sz*(wide?.61:H<700?.48:.55),look);
  tz=mix(tz-travel,-w.s,look);
  cam.fov=mix(cam.fov,wide?44:46,look);
  k*=1-clamp(f/w.stop)
 }
 if(r.pullback&&r.wall<r.pullback){
  const center=roll.group.position,d=matchDistance()*(tour?.size||1);
  const u=1-pow(1-r.wall/r.pullback,2);
  cx=mix(center.x,cx,u);cy=mix(center.y+d*.18,cy,u);cz=mix(center.z+d,cz,u);
  tx=mix(center.x,tx,u);ty=mix(center.y,ty,u);tz=mix(center.z,tz,u);
  cam.fov=mix(52,cam.fov,u)+sin(PI*u)*5;
  k*=u
 }
 if(r.pullback&&mode==='run'){
  const reveal=smooth(.12,.72,r.wall/r.pullback);
  $('hud').style.opacity=$('pause').parentElement.style.opacity=reveal<1?String(reveal):'';
  if(r.wall>=r.pullback)r.pullback=0
 }
 cam.position.set(cx+sin(r.wall*163)*k,cy+sin(r.wall*229)*k,cz+cos(r.wall*185)*k*.4);
 if(r.wreck)clearWreckView(r.wreck,tour.size);
 cam.lookAt(tx,ty,tz);cam.rotateZ(r.vx*-.0035*(r.wreck?1-smooth(0,.55,f):1)+k*sin(r.wall*106)*.046);
 cam.updateProjectionMatrix();
 if(r.wreck&&ratio>=1.25){
  // Leave the left side of a wide screen free for the result card.
  cam.projectionMatrix.elements[8]=-.45*smooth(.14,r.wreck.stop+.26,f);
  cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
 }
 setSun(r.wreck?.s??(tour?s:min(s,finish)),r.wreck?.x??r.x);
 rushHUD(r);
 if(tour){drawTourHUD();return}
 if(scoreText!==r.hit){$('num').textContent=r.hit;scoreText=r.hit}
 $('kmh').textContent=Math.round(r.v*3.6);
 $('bar').style.transform='scaleX('+clamp(s/finish)+')';
 $('caption').textContent=r.wall<1.57?'铁卷 VS 汽车':r.wall>=2.06&&r.wall<3.35?'131 吨':'';
}
function draw(){
 if(mode==='intro'){stage(prologue.t);return}
 if(mode==='home')hero();else chase();
 const current=mode==='home'?null:run;techFX.show(tour,current);neonTrack(current);cam.updateMatrixWorld();edgeFX(current);
 roll.update();debris.render();vapor.render();renderer.render(scene,cam)
}
const play=$('play');
play.addEventListener('pointerdown',e=>{
 if(mode!=='run'||drag||dialog||e.button!==0||run.final>=0)return;
 if(cleanView&&performance.now()-tapTime<320){pause();return}
 tapTime=performance.now();play.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX,touch:e.pointerType!=='mouse'}
});
play.addEventListener('pointermove',e=>{
 if(!drag||drag.id!==e.pointerId||mode!=='run')return;
 let dx=e.clientX-drag.x;drag.x=e.clientX;
 const span=drag.touch?clamp(min(W,H*.90),270,430):min(W,H*.90);
 targetX=clamp(targetX+dx/span*12.4*roadFactor(),-laneLimit(),laneLimit())
});
for(let name of ['pointerup','pointercancel','lostpointercapture']){
 play.addEventListener(name,e=>{if(drag?.id===e.pointerId){if(name==='pointerup')sendBoost();else if(tour)tour.charge=0;drag=null}});
 $('slow').addEventListener(name,e=>{if(slowPointer===e.pointerId){slowPointer=null;setSlow(false)}})
}
$('slow').onpointerdown=e=>{
 if(mode!=='run'||slowPointer!==null||e.button!==0||run.final>=0)return;
 e.currentTarget.setPointerCapture(e.pointerId);slowPointer=e.pointerId;setSlow(true)
};
document.addEventListener('keydown',e=>{
 if(!dialog&&['Space','ArrowLeft','ArrowRight','KeyA','KeyD'].includes(e.code))e.preventDefault();
 if(e.repeat)return;
 if(mode==='intro'){if(['Enter','Space','Escape'].includes(e.code))endIntro();return}
 if(dialog){if(dialog==='perk'&&['Digit1','Digit2','Digit3'].includes(e.code))choosePerk(tour.options[Number(e.key)-1]);if(e.code==='Escape')exitPanel();return}
 if(e.code==='ShiftLeft'||e.code==='ShiftRight'){pressKey=true;return}
 if(e.code==='Escape'||e.code==='KeyP'){mode==='pause'?resume():pause();return}
 if(e.code==='KeyR'){launch(tour?.type||'classic');return}
 if(e.code==='KeyH'&&(mode==='run'||mode==='pause')){toggleView();return}
 if(e.code==='Enter'||e.code==='Space'){
  e.preventDefault();
  if(mode==='pause')resume();else if(mode==='home')launch('endless');else if(mode!=='run')launch(tour?.type||'classic');else if(e.code==='Space')setSlow(true);return
 }
 if(mode!=='run')return;
 if(['ArrowLeft','KeyA'].includes(e.code))keyL=true;
 if(['ArrowRight','KeyD'].includes(e.code))keyR=true
});
document.addEventListener('keyup',e=>{
 if(e.code==='Space')setSlow(false);
 if(e.code==='ShiftLeft'||e.code==='ShiftRight'){pressKey=false;sendBoost()}
 if(['ArrowLeft','KeyA'].includes(e.code))keyL=false;
 if(['ArrowRight','KeyD'].includes(e.code))keyR=false
});
$('start').onclick=()=>launch('classic');$('again').onclick=$('restart').onclick=()=>launch(tour?.type||'classic');
$('back').onclick=$('return').onclick=home;
$('clean').onclick=toggleView;
$('pause').onpointerup=e=>{if(e.pointerType==='touch'&&mode==='run')pause()};$('pause').onclick=pause;$('resume').onclick=resume;
let rootEl=document.documentElement;
if(!rootEl.requestFullscreen&&!rootEl.webkitRequestFullscreen)$('full').hidden=true;
$('full').onclick=async()=>{
 try{
  if(!document.fullscreenElement&&!document.webkitFullscreenElement)await (rootEl.requestFullscreen||rootEl.webkitRequestFullscreen).call(rootEl);
  else await (document.exitFullscreen||document.webkitExitFullscreen).call(document)
 }catch{$('full').hidden=true}
};
if(matchMedia('(pointer:fine)').matches)$('gesture').textContent='拖动鼠标或按 ← → 控制方向';
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){pause();audioFX.pause()}else{last=performance.now();if(mode!=='pause')audioFX.resume()}
});
window.addEventListener('blur',()=>{release();pause()});
document.addEventListener('contextmenu',e=>e.preventDefault());
let last=performance.now(),lastMotion=0;
function frame(now){
 requestAnimationFrame(frame);
 let raw=max(0,now-last);last=now;
 if(document.hidden||mode==='pause'||mode==='pick'||dialog)return;
 let dt=min(raw*.001,.084);
 if(mode==='end'&&tour&&run.final>=4.3)return;
 if(mode==='home'){
  homeTime+=dt;if(now-lastMotion<32)return;lastMotion=now
 }else{
  if(mode==='run'&&raw<105){
   scaleEstimate=mix(scaleEstimate,raw,.045);
   if((sampleClock+=dt)>1.1){
    sampleClock=0;let pre=scale;
    if(scaleEstimate>24)scale=max(.68,scale-.11);else if(scaleEstimate<17.8)scale=min(1,scale+.055);
    if(abs(pre-scale)>.001)resize()
   }
  }
  tick(dt)
 }
 draw()
}
window.addEventListener('resize',()=>requestAnimationFrame(draw));
draw();$('loading').hidden=true;
if(!window.TESTING)requestAnimationFrame(frame);
