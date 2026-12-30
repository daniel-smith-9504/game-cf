'use strict';
const ping=f=>audioFX.ping(f);
let pressKey=false;
const saw=new T.Group(),attachments=new T.Group(),satellites=[],scrapPile=[];
roll.axle.add(attachments);attachments.add(saw);
for(let side of [-1,1]){
 const a=new Batch();
 const p=(i,r)=>[side*.89,r*cos(i*TAU/36),r*sin(i*TAU/36)];
 for(let j=0;j<36;j++)a.tri(p(j,1.195),p(j+.667,1.487),p(j+1,1.23),0xffbe23,.99);
 saw.add(a.mesh());
 let s=roll.axle.children[0].clone();s.visible=false;s.scale.setScalar(.638);s.castShadow=true;scene.add(s);satellites.push(s)
}
for(let j=0;j<12;j++){
 let a=new Batch(),side=j%2===0?1:-1;
 const c=[0xda2c18,0x037eb5,0xffc11b,0xd1d5d7,0x395477,0x13a08d][j%6];
 a.box(0,.03,.01,.913,.182,.421,c,.86);
 for(let k of [-1,1]){
  a.rod([k*.292,.053,-.24],[k*.292,.053,.24],.101,rubber,.14,9);
  a.rod([k*.292,.053,-.252],[k*.292,.053,.252],.064,alloy,.8,9);
  a.box(.474*k,.061,0,.038,.053,.387,trim);
  for(let z of [-1,1])a.box(.476*k,.124,z*.149,.022,.043,.102,k>0?red:0xfffcea);
  a.quad([-.277,.109,k*.173],[-.118,.229,k*.154],[.172,.201,k*.161],[.316,.117,k*.194],glass,1.12);
  a.quad([-.277,.109,k*.173],[-.118,.229,k*.154],[-.118,.229,-k*.154],[-.277,.109,-k*.173],glass,1.27);
  a.rod([.044,.111,k*.189],[.043,.215,k*.167],.011,c,.51,4)
 }
 a.quad([.172,.201,.161],[.316,.117,.194],[.316,.117,-.194],[.172,.201,-.161],glass,1.27);
 a.quad([-.118,.23,-.164],[.059,.267,.158],[.174,.21,.16],[.172,.21,-.169],c,.97);
 a.tri([-.119,.23,-.164],[-.119,.233,.164],[.059,.267,.158],c,.69);
 let m=a.mesh(),ang=j*2.39;m.position.set(side*.541,cos(ang)*1.277,sin(ang)*1.277);
 m.rotation.set(ang,.44*sin(j),.19*side);attachments.add(m);scrapPile.push(m)
}
const tailMesh=new T.Mesh(new T.PlaneGeometry(1,1,12,42),steel);
tailMesh.frustumCulled=false;tailMesh.castShadow=true;scene.add(tailMesh);
const shock=new T.Mesh(new T.RingGeometry(.89,1,48),new T.MeshBasicMaterial({color:0xffb82e,transparent:true,side:T.DoubleSide,depthWrite:false}));
shock.rotation.x=-PI/2;scene.add(shock);
const zap=new T.Line(new T.BufferGeometry(),new T.LineBasicMaterial({color:0x72faff}));
zap.frustumCulled=false;scene.add(zap);
const boostLines=new T.Group();scene.add(boostLines);
for(let k=0;k<20;k++){
 let m=new T.Mesh(new T.BoxGeometry(.024,.021,2+k%4),new T.MeshBasicMaterial({color:k%2?0xffffec:yellow,opacity:.73,transparent:true}));
 boostLines.add(m)
}
function hideEffects(){
 attachments.visible=true;attachments.scale.setScalar(1);
 for(let m of [saw,tailMesh,shock,zap,boostLines,...satellites,...scrapPile])m.visible=false
}
hideEffects();
function animateTour(){
 let a=tour,r=run,sz=a.size,t=r.elapsed,s=r.s;
 if(a.dead){drawWreck(r.wreck,sz);return}
 steel.uniforms.fuel.value=a.boost>0?1:a.charge*.65;
 saw.visible=a.skin===3;
 for(let j=0;j<scrapPile.length;j++)scrapPile[j].visible=j<a.scraps;
 for(let i=0;i<2;i++){
  let m=satellites[i];m.visible=!!a.skills.split&&!a.dead;
  let x=clamp(r.x+(i*2-1)*2.32*sz,-8.44*roadFactor(),8.44*roadFactor());
  m.position.set(x,r.h+r.bounce*.67+floorY(x)+.81*sz,-s+.62);
  m.scale.setScalar(sz*.638);m.rotation.set(r.angle*1.5,r.yaw,0)
 }
 tailMesh.visible=a.hp<26&&a.type==='endless';
 if(tailMesh.visible)wreckDetails.band(r,sz);
 const age=t-a.shock;
 shock.visible=age<.34;
 if(shock.visible){shock.scale.setScalar(.6+age*24);shock.material.opacity=.86*(1-age/.34)}
 zap.visible=t-a.arc<.28;
 boostLines.visible=a.boost>0&&!a.dead;
 if(boostLines.visible)boostLines.children.forEach((m,i)=>{
  let angle=i*2.4;m.position.set(r.x+cos(angle)*(sz+1.23),sz+sin(angle)*(sz+.57)+r.h,-s+((14*i+t*57)%11)-6)
 })
}
function nova(x,s,light=false){
 const a=tour;a.shock=run.elapsed;shock.position.set(x,.117+floorY(x),-s);
 shock.material.color.setHex(light?0x36ecfe:0xffbb2a);
 audioFX.thud(.84);if(!light)audioFX.play('boom',.53,1.21);
 for(let i=0;i<14;i++)vapor.spawn(light?'dust':'fire',x+rand()*3-1.5,rand()*1.43,-s+rand()*2-1,1.25+rand());
 run.shake=max(.137,run.shake)
}
function makeArc(x,z,x2,z2){
 let pts=[];
 for(let j=0;j<=22;j++){
  const k=j/22;
  pts.push(V(mix(x,x2,k)+rand()*.64-.32,1.71+.55*rand()+sin(PI*k)*1.66,-mix(z,z2,k)))
 }
 zap.geometry.setFromPoints(pts);tour.arc=run.elapsed;ping(1160)
}
function createTour(type){
 const lab=type==='lab',skin=save.equip,plan=lab?labPlan():null,seed=(Math.random()*0xffffffff)>>>0;
 const a={type,skin,plan,next:0,hp:100,level:0,value:0,iron:0,extraIron:0,mass:lab?labState.weight:rolls[skin].mass,peak:0,size:lab?labState.scale:1,skills:{},scraps:0,mods:talentEffects(lab),random:randGen(seed),nextPick:500,nextHits:10,charge:0,boost:0,cool:0,dead:false,arc:-4,shock:-4,fx:0,delay:[],tally:0,paid:false,finish:lab?plan.at(-1).s+3:Infinity};
 const m=a.mods;
 if(!lab&&window.coilToy){
  a.nextHits=1;a.usedRevive=false;a.bonusAtStart=window.coilToy.active;
 }
 a.widthFactor=1+(m.road1+m.road2+m.road4+m.road5)/100;
 a.rowSeed=seed;
 a.traffic=trafficPlan(m);
 a.threshold=(32+m.charge6)/100;a.recovery=1.12+m.charge3;
 if(skin===2)a.skills.fire=1;
 if(skin===5)a.skills.magnet=1;
 if(skin===6)a.skills.wrap=1;
 wildStart(a);a.peak=a.mass;
 if(!lab)a.size=rollScale(a.mass);
 for(let c of classics)c.root.visible=false;
 cars.length=0;tour=a;document.body.dataset.tour=type;
 steel.uniforms.finishId.value=skin;roll.group.scale.setScalar(a.size);roll.shadow.scale.set(3.35*a.size,1.32*a.size,1);
 $('loadout').textContent='';$('reedit').hidden=!lab;
 return a
}
function sendBoost(){
 let a=tour;
 if(a&&mode==='run'&&run.final<0&&a.charge>=a.threshold&&a.cool<=0){
  if(a.mods.ghost1)a.stealth=a.mods.ghost5?2.5:1.5;
  let k=a.charge;a.boost=.29+.69*k+(a.skills.rocket||0)*.32+a.mods.charge2;
  a.cool=a.boost+a.recovery;a.strength=k;
  run.v=min(130,run.v+8+10*k+a.mods.charge4/3.6);
  audioFX.play('debris',.39,1.38);audioFX.thud(.58);ping(390);
  if(k>.94)setCombo('满蓄力！')
 }
 if(a)a.charge=0
}
function setMass(a,amount){
 a.mass=clamp(Math.round(amount),30,Number.MAX_SAFE_INTEGER);a.peak=max(a.mass,a.peak);
 a.size=rollScale(a.mass);
 roll.group.scale.setScalar(a.size);roll.shadow.scale.set(3.35*a.size,1.32*a.size,1)
}
function obliterate(c,x,secondary=false){
 let a=tour,r=run;
 if(c.hit||a.dead||a.fatal)return;
 let [name,cost,score]=targetTypes[c.id],offset=x-c.x,oil=c.id===12,loc=c.truck?-2.84:oil?1.08:0;
 const m=a.mods,heavy=cost>=10;
 let aimed=abs(offset-loc)<(c.boss?1.69:c.truck?1.37:oil?1.46:1.06)+m.impact4,hot=a.boost>0;
 const {multi,extra}=wildPower(a,r,secondary,r.h+r.bounce>.18);
 let power=strike(c,x,clamp(r.v,14,59),r.angle,secondary);r.hit++;
 if(aimed)r.center++;
 r.combo++;r.best=max(r.best,r.combo);
 let pct=(aimed?.68:1)*(hot?1-.71*(a.strength||1):1)*pow(.7,a.skills.armor||0)*(a.skin===4?.72:1);
 pct*=(1+m.armor1/100)*(heavy?1+m.armor3/100:1)*(a.hp<30?1+m.armor4/100:1)*(aimed?1+m.armor7/100:1)*(hot?1+m.charge7/100:1);
 let dmg=secondary?0:cost*pct*massLoss(a.mass)*(.78+.004*min(cost,20)+.28*smooth(3300,8100,r.s));
 if(c.boss){
  if(aimed)dmg*=.44;
  if(!aimed&&!hot)dmg=max(21,dmg*1.17);
  dmg*=1+m.armor6/100
 }
 const bonus=(1+m.impact1/100)*(aimed?1+m.impact2/100+(a.skills.bullseye||0)*.25:1)*(secondary?1+m.impact3/100:1)*(heavy?1+m.impact5/100:1)*(hot?1+m.charge5/100:1);
 const critical=!secondary&&directImpact(r,c,aimed,hot);
 const base=Math.round(score*(aimed?1.48:1)*(hot?1.61:1)*(1+min(2+m.impact7,r.combo*(.052+m.impact6/100)))*multi*bonus*(a.skin===1?2:1)*(a.skin===3?1.2:1)*(a.type==='lab'?testScore(a.mass):1));
 const earned=base*(critical?2:1)+extra;
 if(critical)r.critText=(c.boss?'击穿':'暴击')+' ×2  +'+earned.toLocaleString('zh-CN');
 a.value+=earned;a.iron+=1+Math.floor(cost/8)+(aimed?1:0);
 if(!secondary){
  r.shake=max(r.shake,min(.29,.093+cost*.005));
  rebound(r,c,power,offset);
  r.kick=clamp(offset*-.144,-.245,.245)*(1+m.road7/100);r.rock+=.48*r.kick;
  r.impact=r.impactSpan=c.boss?.39:cost>10?.198:.16;
  r.v*=max(.67,1-(min(37,cost)*.008+.029)*pow(.75,a.skills.plow||0)*(hot?.14:1)*(a.skin===3?.48:1)*massDrag(a.mass)*(r.rush>0?.18:1));
  r.v=max(r.v,10);
  if(navigator.vibrate&&!window.TESTING)try{navigator.vibrate(cost>=15?45:16)}catch{}
 }
 // Damage, rebound and speed loss all use the mass before absorbing the wreck.
 if(a.type==='endless'){
  wear(a,dmg);
  if(r.hit%5===0)a.extraIron+=m.salvage5;
  setMass(a,a.mass+max(1,Math.round(cost*.4))+m.salvage3+(a.skills.wrap||0)*Math.ceil(cost*1.24+4)+(a.skills.wrap?m.salvage6:0));
  if(a.skills.wrap)a.scraps=min(12,a.scraps+1);
 }
 wildHit(a,r,c,secondary);buildHeat(r);
 let message=c.boss?(aimed?'击穿弱点！':'列车击破！'):secondary?'连锁爆破':aimed?'正中 '+r.aimCount%3+'/3':name;
 if(oil&&!secondary){
  if(offset<-2.1){message='驾驶室压扁';ignite(c,-2.94)}
  else if(offset>2.64){message='油罐脱落'}
  else{message='油罐引爆！';nova(x,c.s);ignite(c,1);a.delay.push({at:r.elapsed+.086,x,s:c.s,range:14})}
 }
 if(c.truck||c.boss||a.skills.fire){
  ignite(c,offset);blastTimer=.12;
  if(a.skills.fire&&!secondary)a.delay.push({at:r.elapsed+.145,x,s:c.s,range:11+4*a.skills.fire})
 }
 if(!secondary&&a.skills.blast)a.delay.push({at:r.elapsed+.246,x,s:c.s,range:17+7*a.skills.blast});
 if(!secondary&&a.skills.arc){
  let d=cars.filter(o=>!o.hit&&!o.boss&&o.s>=c.s-4&&o.s-c.s<43+15*a.skills.arc).sort((v,w)=>v.s-w.s)[0];
  if(d){makeArc(c.x,c.s,d.x,d.s);a.delay.push({at:r.elapsed+.093,x:d.x,s:d.s,range:3,light:true})}
 }
 if(c.boss){nova(x,c.s);a.iron+=20}
 if(secondary==='rocket')message='导弹命中';if(secondary==='fusion')message='聚变爆发';
 if(secondary==='dance')message='落地震波';
 if(secondary==='pull')message='磁场连破';
 setCombo(message+(multi>1?' ×'+multi:'')+'  +'+earned);
 if(!secondary&&c.field&&!a.fatal)breakPack(a,c)
}
// Durability only changes here between spawning a coil and settling the run.
function wear(a,loss){
 if(a.type!=='endless'||a.fatal||!(loss>0)||a.shieldUntil>run.elapsed)return;
 a.hp=max(0,a.hp-loss);
 if(!a.hp)a.fatal=true
}
function driveTour(dt,real,r){
 let a=tour;
 const lab=a.type==='lab';
 if(r.final>=0){
  r.final+=dt;
  if(lab){r.v*=exp(-6*dt);let dx=r.v*dt;r.s+=dx;r.angle-=dx/(radius*a.size)}
  else slideWreck(r,a,dt);
  if(r.final>=(lab?1.53:r.wreck.stop+.36))finishRun();
  wreckStep(dt,r.wreck?.s??r.s);return
 }
 steer(dt,r);a.cool=max(0,a.cool-dt);a.boost=max(0,a.boost-dt);
 if((drag||pressKey)&&a.cool<=0)a.charge=min(1,a.charge+dt*(1.18+(a.skills.rocket||0)*.24)*(1+a.mods.charge1/100));
 let speed=lab?labState.speed/3.6:26+min(19,r.s/370)+(a.skills.rocket||0)*1.62;
 speed=min(104,speed+(a.boost>0?13+9*a.strength:0)+(r.rush>0?25:0));
 r.v=mix(r.v,speed,1-exp(-dt*1.85));r.top=max(r.top,r.v);
 const old=r.s;r.s+=dt*r.v;spinCoil(r,dt,r.s-old);
 if(!lab){
  wear(a,(r.s-old)*(.012+.00000135*r.s+.000031*max(0,r.s-7600))*(1+a.mods.armor2/100)*(r.v*3.6>150?1+a.mods.armor5/100:1));
  let i=Math.floor(r.s/100);
  if(r.s%100>80&&!r.air){
   r.air={start:i*100+80,end:i*100+101,alt:1.31+min(1.2,r.v*.02)};r.nextGap++
  }
  if(r.air){
   let t=clamp((r.s-r.air.start)/21);
   r.h=4*t*(1-t)*r.air.alt;
   if(t>=1){r.air=null;r.landing=.158;r.shake=.071;audioFX.play('land'+i%4,.41);audioFX.thud(.33);vapor.dust(r.x,0,-r.s,7)}
  }
  
 }
 stream(r,dt);wildStep(a,r,dt);
 for(let j=a.delay.length-1;j>=0;j--){
  let p=a.delay[j];if(p.at>r.elapsed)continue;
  a.delay.splice(j,1);nova(p.x,p.s,p.light);
  for(let c of cars)if(!c.hit&&(c.s-p.s)**2+(c.x-p.x)**2<p.range**2&&!c.boss)obliterate(c,c.x,p.source||true)
 }
 for(let c of cars){
  let dist=c.s-r.s;
  if(c.hit||abs(dist)>9)continue;
  for(let j of (a.skills.split?[0,1,-1]:[0])){
   let x=clamp(r.x+j*2.32*a.size,-8.44*roadFactor(),8.44*roadFactor()),dx=(x-c.x)/cos(c.yaw),h=a.size*(j?.638:1);
   let front=c.s+dx*sin(c.yaw)-c.w-.82*h+(j?.62:0);
   if(r.s>=front&&old<front+2*c.w+1.12*h&&abs(dx)<c.L*.5+half*h-.04&&r.h<.76){
    obliterate(c,x);break
   }
  }
  if(!c.hit&&dist<-6&&dist+(r.s-old)>=-6&&!c.row?.some(m=>m.hit))r.heat=r.combo=0
 }
 a.fx-=dt;
 if(a.fx<0){
  a.fx=.036;
  if(a.boost>0||a.skills.fire){
   for(let s of [-1,1])vapor.spawn('fire',r.x+s*a.size*.82,.42+r.h+r.bounce+floorY(r.x),-r.s+.68,.76)
  }
  if(!lab&&!r.air&&r.bounce<.1&&a.hp<26){
   const x=r.x+.5*sin(r.angle);debris.grind(x,floorY(x),-r.s+3.5,r.v,3);vapor.dust(x,floorY(x),-r.s+2.7,2)
  }
 }
 wreckStep(dt,r.s);
 if(a.fatal||a.hp<=0||lab&&r.s>=a.finish){
  if(!lab&&window.coilToy&&!a.usedRevive){window.coilToy.reviveOffer();return}
  stopTour(r,a);return
 }
 const due=window.coilToy?r.hit>=a.nextHits||r.s>=a.nextPick&&r.hit>(a.lastPickHits||0):r.hit>=a.nextHits||r.s>=a.nextPick;
 if(!lab&&due&&(!r.rush||window.coilToy&&r.hit>=a.nextHits+4)&&(r.wall-r.lastSmash>.28||r.hit>=a.nextHits+4)&&!cars.some(c=>c.boss&&!c.hit&&c.s>r.s&&c.s-r.s<76)){
  a.lastPickHits=r.hit;a.nextPick=r.s+500;a.nextHits=r.hit+10;offerPerks()
 }
}
function stopTour(r,a){
 r.rush=r.surge=r.heat=0;
 a.dead=!!a.fatal||a.hp<=0;r.final=0;r.finalStart=r.s;r.endX=r.x;release();
 if(a.dead)beginWreck(r,a)
}
function drawTourHUD(){
 const r=run,a=tour,lab=a.type==='lab',range=lab?a.finish:a.nextPick;
 if(mode!=='run'||(r.wall<(a.nextHud||0)&&a.hudHits===r.hit))return;
 a.nextHud=r.wall+.027;a.hudHits=r.hit;
 $('dist').textContent=Math.floor(r.s).toLocaleString('zh-CN');
 $('area').textContent=lab?'沙盒实验':zones[zoneAt(r.s)];
 $('health').textContent=lab?'无限耐久':'耐久 '+Math.ceil(a.hp)+'%';
 $('integrity').style.width=a.hp+'%';
 $('integrity').style.background=a.hp<26?'#ff5138':a.hp<51?'#ffb425':'#2dc895';
 $('massVal').textContent=a.mass+' 吨';$('points').textContent=a.value.toLocaleString('zh-CN')+' 分';
 $('bar').style.transform='scaleX('+clamp(lab?r.s/range:max(1-(range-r.s)/500,1-(a.nextHits-r.hit)/10))+')';
 $('caption').textContent='';
 if(!lab){
  const tp=scoreCredit(a.value);
  $('tpRun').textContent='预计天赋 +'+tp.gain;
  $('tpTrack').querySelector('i').style.transform='scaleX('+(tp.credit/pointPrice)+')'
 }
 $('powerText').textContent=a.boost>0?'冲击中':a.cool>0?'冷却中':a.charge>.98?'满蓄力！':a.charge>=a.threshold?'松手冲击':a.charge>.01?'正在蓄力':'长按蓄力';
 $('powerBar').style.transform='scaleX('+(a.boost>0?1:a.cool>0?clamp(1-a.cool/a.recovery):a.charge)+')';
 let w=$('warning'),boss=cars.find(c=>c.boss&&!c.hit&&c.s-r.s<95&&c.s-r.s>0);
 w.classList.toggle('danger',!!boss);
 w.textContent=boss?'列车来袭  ·  瞄准靶心减伤加分':r.wall<4.05?(lab?'左右滑动转向  ·  松手冲击':'左右滑动  ·  按住蓄力，松手冲击'):!lab&&r.s>72&&r.s<115?'金色补给增加废铁和得分':r.combo>=3?r.combo+' 连撞':'';
 if(!boss&&r.final<0){
  if(r.rush>0)w.textContent='燃爆加速  +90 km/h';
  else if(r.heat===3)w.textContent='再撞 1 辆触发燃爆';
  else if(r.wall>4.05&&r.wall<7.6)w.textContent=lab?'吨位越高，掉速越少':'越重越抗撞 · 点吨位看效果';
  else if(r.wall>=7.6&&r.wall<11)w.textContent='连撞 4 辆 · 着火冲刺 '+(3+a.mods.dance6)+' 秒';
  else if(!lab&&a.hp<26&&r.combo<3)w.textContent='钢带松脱  ·  注意偏摆'
 }
 if(!lab&&r.s>=7600&&!boss&&!r.rush&&r.combo<3)w.textContent='高温磨损加剧';
 const note=wildStatus(a,r);
 w.classList.toggle('scan',!boss&&note?.[2]==='scan');
 if(note&&!boss){w.textContent=note[0];w.classList.toggle('danger',note[1])}
 if(r.final>=0)w.textContent='';
 $('kmh').textContent=Math.round(r.v*3.6);
}

