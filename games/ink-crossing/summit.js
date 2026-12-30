'use strict';
// Second scroll. Stage and boss state live in the same run as the first scroll.
function newTrial(o,j){
 if(j.id===4)j.marks=[{x:0,z:0}];
 if(j.id===5)j.idols=0;
 if(j.id===6){
  j.marks=[{x:-6,z:-2},{x:-12,z:7},{x:1,z:10},{x:8,z:1}];
  j.breakAt=o.kills+stages.镜月泽.每枚镜心所需斩敌;j.revealed=false
 }
 if(j.id===7){
  j.assault=0;j.nextStorm=o.t+5.73;j.strike=0;j.stormX=0;j.stormZ=0;
 }
}
function ceilIdol(j){return Math.ceil((stages.赤砂窟.金身气血+1350*j.cycle)*(j.hard?1.21:1))}
function secondGoal(o,j,dt){
 if(j.id===4){
  const p=j.marks[0];
  if(j.progress<missionLimit(j)&&dist(p,o)<4.16){
   j.progress=min(missionLimit(j),j.progress+dt);
   p.x=j.progress*1.875;p.z=sin(j.progress*.57)*3.7;
   if(floor(j.progress/5)>j.stamp){
    j.stamp=floor(j.progress/5);
    if(j.stamp>0&&j.progress<j.total){
     notice(o,'竹筏遇袭 · 守住金圈');
     for(let i=0;i<9&&o.mobs.length<92;i++)enemy(o,3+i*.16,9,1)
    }
   }
  }
 }else if(j.id===5){
  if(j.idols<missionLimit(j)&&o.mobs.length<112){
   const i=j.idols++,p=enemy(o,0,1,0);
   p.x=o.x+[-6,7,1][i];p.z=o.z+[-2,-4,6][i];
   p.hp=p.max=ceilIdol(j);p.elite=p.idol=true;p.cast=1.55+.58*i;j.guards.push(p);
   notice(o,'第'+levels[i+1]+'尊金身现世')
  }
  if(j.progress>j.stamp){
   j.stamp=j.progress;
   if(j.progress>0&&j.progress<3){
    for(let i=0;i<13&&o.mobs.length<90;i++)enemy(o,TAU*i/13,8,2);
    notice(o,'金身已破 · 沙海震荡')
   }
  }
 }else if(j.id===6){
  const p=j.marks[j.progress];
  if(!j.revealed&&j.progress<missionLimit(j)&&o.kills>=j.breakAt){
   j.revealed=true;notice(o,'镜心显形 · 靠近拾取');sound('up')
  }
  if(j.revealed&&dist(p,o)<1.67){
   p.done=true;j.progress++;o.sites++;o.hp=min(o.maxHp,o.hp+8);o.charge=min(100,o.charge+22);
   j.breakAt=o.kills+stages.镜月泽.每枚镜心所需斩敌;j.revealed=false;
   effect(o,'wave',p.x,p.z,4.51,'#ef8dfc',.57);sound('up')
  }
 }else{
  const beat=min(2,floor(j.field/(j.span/3)));
  if(beat>j.assault){j.assault=beat;notice(o,beat===1?'第二阵 · 墨狼过隙':'第三阵 · 百灯压境');sound('warn')}
  if(j.strike>0){
   j.strike-=dt;
   if(j.strike<=0){
    const d=Math.hypot(o.x-j.stormX,o.z-j.stormZ);
    if(d<=2.22)hurt(o,17);
    effect(o,'fall',j.stormX,j.stormZ,6,'#ffce40',.41);sound('heavy')
   }
  }else if(o.t>j.nextStorm){
   j.strike=1.15;j.stormX=o.x;j.stormZ=o.z;j.nextStorm=o.t+3.1;sound('warn')
  }
 }
}
function skyPattern(o,m){
 const j=o.route,phase=j.enraged,id=j.id;
 const angle=atan2(o.x-m.x,o.z-m.z),b=angle+1.57,sign=j.counter%2?1:-1;
 const across=(x,z,dir,w,lag)=>hazard(j,'lane',x-sin(dir)*8.7,z-cos(dir)*8.7,w,dir,17.4,lag);
 if(id===4){
  const a=phase?j.counter*.53:.43*sign;
  for(let pos=0;pos<3;pos++){
   const i=(pos-1)*sign;
   across(o.x+cos(a)*i*3.28,o.z-sin(a)*i*3.28,a,.68,pos*.31)
  }
  if(phase)across(o.x,o.z,a+Math.PI/2,.67,.94)
 }else if(id===5){
  if(phase&&sign===1){
   sanctuary(j,m.x,m.z,3.1);
   j.warning=max(j.warning,1.49,(dist(m,o)-2.1)/playerStats.移动速度);j.remaining=j.warning
  }else{
   j.move=0;hazard(j,'circle',o.x,o.z,2.62,0,0,.52);
   for(let i=0;i<6;i++){
    const a=TAU*i/6+o.t;
    hazard(j,'circle',o.x+sin(a)*4.71,o.z+cos(a)*4.71,1.45)
   }
  }
 }else if(id===6){
  targetLane(j,m,angle,dist(o,m)+3.04,1.12);
  if(phase)for(let i=0;i<2;i++){
   const a=b+i*Math.PI;
   hazard(j,'circle',o.x+sin(a)*3.03,o.z+cos(a)*3.03,1.89)
  }
 }else{
  if(j.move===2&&sign===1){
   const a=atan2(j.anchor.x-o.x,j.anchor.z-o.z)+sign*.45;
   sanctuary(j,o.x+sin(a)*4.36,o.z+cos(a)*4.36,2.15)
  }else{
   let n=phase?3:2;
   for(let i=0;i<n;i++)across(o.x,o.z,b+i*Math.PI/n,.739,i*.275);
   if(j.move===2)hazard(j,'circle',o.x,o.z,2.19,0,0,1.06)
  }
 }
}
function resolveSky(o,m){
 const j=o.route;
 const count=[14,10,9,18][j.id-4]+(j.enraged?4:0);
 if(j.id===6){
  for(let k=0;k<2&&o.mobs.length<6;k++){
   let p=enemy(o,k*Math.PI+o.t,4.71,1);p.minion=true;p.hp=p.max=m.max*.005;
   p.echo=true
  }
 }
 if(j.id===4||j.id===7||j.id===5&&j.enraged){
  const a=atan2(o.x-m.x,o.z-m.z);
  for(let i=0;i<count;i++){
   if(i%5===0)continue;
   shoot(o,a+TAU*i/count+(j.counter%2)*.07,13+j.cycle*3,'#ff1234',j.id===4?3.77:4.52,.229,3.14,true,m)
  }
 }
 if(j.id===7){
  for(let i=0;i<(j.lastStand?3:1)&&o.mobs.length<6;i++){
   const p=enemy(o,i*2.4+j.counter,7.68,2);p.minion=true;p.hp=p.max=Math.ceil(p.hp*.77)
  }
 }
}
function trialHint(o,j){
 if(j.id===4)return (dist(j.marks[0],o)<4.16?'随筏穿林':'返回竹筏')+'　'+floor(j.progress)+' / '+j.total+' 秒';
 if(j.id===6)return j.revealed?'拾取镜心　'+(j.progress+1)+' / 4':'斩敌唤镜　'+(stages.镜月泽.每枚镜心所需斩敌-j.breakAt+o.kills)+' / '+stages.镜月泽.每枚镜心所需斩敌+'　◆ '+j.progress+'/4';
 if(j.id===7)return ['墨潮','狼阵','灯阵'][j.assault]+'　'+j.progress+' / '+j.total;
 return '击碎金身　'+j.progress+' / 3'
}
function painterTrial(o,j,fs){
 if(j.id===7&&j.strike>0){
  const x=j.stormX-o.x,z=j.stormZ-o.z,remaining=j.strike/1.15;
  strokeRing(x,z,2.22,.1,soot,1,.177);
  strokeRing(x,z,2.22,.1,'#ff1f3a',1,.112);
  strokeRing(x,z,2.22*(1-remaining),.12,'#ff2d24',.89,.13);
 }
 if(j.id===4||j.id===5||j.id===6){
  let p=goal(o);if(!p)return;
  const r=j.id===4?4.16:1.67,name=j.id===4?'竹筏':j.id===5?'金身':'镜心';
  for(let item of j.id===5?j.guards:[p]){
   if(j.id===5&&(!item.idol||item.hp<=0))continue;
   let x=item.x-o.x,z=item.z-o.z;
   if(abs(z)>14||abs(x)>20)continue;
   const [u,v,f]=project(x,.11,z);
   if(j.id===4){
    strokeRing(x,z,r,.02,soot,.71,.136);
    strokeRing(x,z,r,.04,amber,1,.062);
    strokeRing(x,z,r-.193,.06,ivory,.86,.112,Math.PI,j.progress*TAU/j.total)
   }else{
    strokeRing(x,z,r,.061,j.id===6?'#fe87ff':amber,1,.061);
    wash(u,v,1.074*f,amber,.39)
   }
   const [U,V]=project(x,j.id===5?3.24:1.67,z);
   if(U>W*.07&&U<W*.93&&V>H*.21&&V<H*.87&&!(j.id===4&&dist(item,o)<2)){
    ctx.globalAlpha=1;label(U,V,name,ivory,fs,true)
   }
  }
  const [x,y]=project(p.x-o.x,0,p.z-o.z);
  if(x<W*.09||x>W*.91||y<H*.21||y>H*.85||abs(p.z-o.z)>11)directionPin(o,p,name,fs)
 }
}
