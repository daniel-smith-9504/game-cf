'use strict';
// The second tree reuses the original radial sockets and purchase rules.
const wildNodes=[],starterKeys=['wrap','armor','rocket','magnet','plow','bullseye','fire','arc','blast','split','forge','gamble'];
const initial=k=>[perks[k][0],{
 wrap:'开局带无限缠绕。每辆车额外增重，撞得更宽。',armor:'开局带钢铁之躯，碰撞损耗降低 30%。',
 rocket:'开局常速提高约 6 km/h，蓄力更快，冲击更久。',magnet:'开局吸引前方车辆，扩大拾取范围。',
 plow:'开局撞车掉速降低 25%。',bullseye:'开局命中弱点时，额外增加 25% 得分。',
 fire:'开局自带火焰，撞击会引爆附近车辆。',arc:'开局自带电弧，撞击时追击前方目标。',
 blast:'开局自带延迟爆炸，波及邻近车辆。',split:'开局左右各加一枚小钢卷，共享耐久。',
 forge:'开局增加 60 吨，结算额外获得 12 块废铁。',gamble:'点亮后每局首次选择赌狗强化必定翻倍。'
}[k],k==='gamble'?'首赌必胜':k==='forge'?'开局生效':'开局 +1 级',perks[k][2],k];
const designs=[
 ['舞力全开','#fb80eb',[
  ['钢卷热舞','燃爆时竖起钢卷踩点旋转，每次击破得分翻倍。','得分 ×2','M9 17V5l11-3v13M9 9l11-3M9 17a3 3 0 1 1-6 0 3 3 0 1 1 6 0M20 15a3 3 0 1 1-6 0 3 3 0 1 1 6 0'],
  ['空中转体','腾空命中目标时额外加分。','每辆 +600'],['节拍炸点','热舞期间每次击破额外加分。','每辆 +800'],
  ['飞天舞步','热舞腾空命中时得分再乘 1.5。','得分 ×1.5'],['雷霆落地','热舞落地时震碎半径 12 米内的普通目标。','范围 12 米'],
  ['加演一曲','燃爆与热舞延长 1 秒。','持续 +1 秒'],['舞王附体','把热舞期间的基础倍率从 2 倍提升到 3 倍。','得分 ×3']
 ]],
 ['导弹工厂','#ff9959',[
  ['追踪导弹','每 4 秒自动发射导弹，击毁前方普通车，双倍计分。','导弹 ×2','M5 14C6 7 13 2 21 3q0 11-14 15ZM6 12l-4 3 4 1m5 2-3 4v-5M4 19l-2 3M15 8h1'],
  ['自动装填','导弹发射间隔缩短至 3 秒。','间隔 3 秒'],['双联发射','第二枚导弹追踪另一辆车。','齐射 2 枚'],
  ['穿云弹','搜索更远的目标。','射程 135 米'],['精准制导','把导弹击破得分提高到 3 倍。','导弹 ×3'],
  ['弹片风暴','导弹命中后，对附近普通目标触发二次爆破。','半径 16 米'],['空袭补给','导弹击破每辆车额外获得 2 块废铁。','废铁 +2']
 ]],
 ['核聚变','#65e7ff',[
  ['聚变爆发','每直接撞毁 6 辆车，震碎周围普通目标，爆炸击破双倍计分。','聚变 ×2','M3 12a9 4 0 1 0 18 0 9 4 0 1 0-18 0M12 3a4 9 0 1 0 0 18 4 9 0 1 0 0-18M12 12h.1'],
  ['能量回路','每直接撞毁 5 辆即可引爆。','门槛 5 辆'],['冲击扩散','扩大聚变爆炸范围。','半径 46 米'],
  ['临界质量','重量达到 260 吨时，聚变门槛再减 1 辆。','门槛 −1 辆'],['高能余波','聚变后的 3 秒内每次击破加分。','每辆 +1200'],
  ['白热核心','聚变击破从 2 倍升至 4 倍。','聚变 ×4'],['电磁脉冲','聚变爆炸同时让附近监测和激光设备失效。','清除 90 米']
 ]],
 ['死息隐匿','#a59aff',[
  ['死息','松手冲击后隐身 1.5 秒，穿过监测和激光无损耗，击破双倍。','隐身 ×2','M4 20V10a8 8 0 0 1 16 0v10l-4-3-4 4-4-4ZM9 9v2m6-2v2'],
  ['隔光镀层','降低进入红色激光扫描区的耐久损耗。','激光 −35%'],['信号干扰','降低进入橙色监测区的耐久损耗。','监测 −40%'],
  ['折射护盾','激光总减伤提高至 75%。','激光 −75%'],['暗影延长','隐身由 1.5 秒延长到 2.5 秒。','持续 +1 秒'],
  ['信号屏蔽','监测器总减伤提高至 80%。','监测 −80%'],['幽灵穿行','在隐身状态下穿过危险区域，额外获得分数。','每次 +3000']
 ]],
 ['开局改装','#5be4ac',[...starterKeys.slice(0,6).map(initial),['压路机','每次直接撞车额外加分。','每辆 +400']]],
 ['开局火力','#ffd65b',[...starterKeys.slice(6).map(initial),['连锁赏金','每次间接击破额外加分。','每辆 +900']]]
];
// Children have their own silhouettes so neighboring choices are distinguishable at map scale.
const techIcons={
 dance2:'M12 18V3M6 9l6-6 6 6M6 13c-7 2-6 8 6 8s13-6 6-8',
 dance3:'M2 12h4l3-9 5 18 3-9h5',
 dance4:'M4 10a8 8 0 1 1 3 9M4 4v6h6M12 8v8m-3-3 3 3 3-3',
 dance5:'M12 2v12M7 9l5 5 5-5M2 15l5 5h10l5-5M3 8l2 4m16-4-2 4',
 dance6:'M12 5a8 8 0 1 0 .1 0M9 2h6M12 9v8m-4-4h8',
 dance7:'M4 17 2 6l6 5 4-8 4 8 6-5-2 11ZM5 21h14',
 missile2:'M4 10a8 8 0 0 1 15-2l1 2M20 5v5h-5M4 14l1 2a8 8 0 0 0 15-2M4 19v-5h5',
 missile3:'M3 18V8l3-5 3 5v10ZM15 18V8l3-5 3 5v10ZM4 21h4m8 0h4',
 missile4:'M2 21 21 3M9 3h12v12M2 14l5-5m3 13 5-5',
 missile5:'M12 4a8 8 0 1 0 .1 0M12 1v6m0 10v6M1 12h6m10 0h6M12 12h.1',
 missile6:'M3 3l7 3-4 4ZM21 3l-7 3 4 4ZM3 21l7-3-4-4ZM21 21l-7-3 4-4ZM12 12h.1',
 missile7:'M3 8h18v12H3ZM7 8V4h10v4M12 11v6m-3-3h6',
 fusion2:'M15 2 5 13h6l-2 9 10-12h-6Z',
 fusion3:'M3 9V3h6m6 0h6v6m0 6v6h-6M9 21H3v-6M3 3l6 6m6 6 6 6M3 21l6-6m6-6 6-6',
 fusion4:'M12 3a3 3 0 1 0 .1 0M6 9h12l4 12H2ZM12 12v6m-3-3h6',
 fusion5:'M8 7q-6 5 0 10M5 3q-10 9 0 18M16 7q6 5 0 10m3-14q10 9 0 18M12 10a2 2 0 1 0 .1 0',
 fusion6:'M12 7a5 5 0 1 0 .1 0M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',
 fusion7:'M4 20 19 5M5 8a8 8 0 0 0 11 11ZM16 3h5v5M8 21H3v-5',
 ghost2:'M3 3h6v18H3zm10 3h9m-9 6h9m-9 6h9',
 ghost3:'M3 8q9-9 18 0M6 12q6-6 12 0m-9 4q3-3 6 0m-3 4h.1M3 3l18 18',
 ghost4:'M12 2 3 6v6q1 7 9 10 8-3 9-10V6ZM7 14l5-6 5 6',
 ghost5:'M4 3h16M4 21h16M6 3v4l6 5-6 5v4m12-18v4l-6 5 6 5v4',
 ghost6:'M4 11a8 8 0 1 1 16 0M8 11a4 4 0 1 1 8 0M12 10 6 21h12ZM9 17h6',
 ghost7:'M2 12q10-14 20 0-10 14-20 0ZM12 9a3 3 0 1 0 .1 0M3 21 21 3',
 kit7:'M4 7h9v10H4a2 5 0 0 1 0-10ZM13 7a2 5 0 0 1 0 10m5-5h4m-2-3 3 3-3 3',
 arsenal7:'M9 15l6-6M10 7l2-2a5 5 0 0 1 7 7l-2 2M7 10l-2 2a5 5 0 0 0 7 7l2-2'
};
designs.forEach(([label,tint,items],i)=>{
 const family=['dance','missile','fusion','ghost','kit','arsenal'][i];
 items.forEach(([name,what,effect,path,perk],j)=>{
  const source=talentNodes[7*i+j],id=family+(j+1);
  const parent=j?talentById[family+Math.floor((j+1)/2)]:rootPoint;
  const n={...source,id,label,name,tint,what,effect,perk,path:path||techIcons[id],max:1,cost:j===0?2:j<3?4:7,parent,branch:family,wild:true};
  talentById[id]=n;wildNodes.push(n)
 })
});
showBank();
function wildStart(a){
 const active=a.type==='endless';
 for(const n of wildNodes){
  const on=active&&talentLevel(n.id)>0;
  a.mods[n.id]=+on;
  if(!on||!n.perk||n.perk==='gamble')continue;
  if(n.perk==='forge'){a.mass+=60;a.extraIron+=12}
  else a.skills[n.perk]=min(perks[n.perk][3],(a.skills[n.perk]||0)+1)
 }
 Object.assign(a,{stealth:0,afterglow:0,reactor:0,pulses:0,launchIn:2.7,rockets:[],gates:[],nextGate:248,
  lastPulse:-20,pulseSize:0,radarHits:0,laserHits:0,evaded:0,volley:0,lastLabel:'',labelUntil:0,blastQueued:false})
}
function wildPower(a,r,source,air){
 const m=a.mods,dance=r.rush>0&&m.dance1,ghost=a.stealth>0;
 const multi=(dance?(m.dance7?3:2):1)*(dance&&air&&m.dance4?1.5:1)*(ghost?2:1)*
  (source==='rocket'?(m.missile5?3:2):source==='fusion'?(m.fusion6?4:2):1);
 const extra=(dance?800*m.dance3:0)+(air?600*m.dance2:0)+(a.afterglow>0?1200:0)+(source?m.arsenal7*900:m.kit7*400);
 return {multi,extra}
}
function wildHit(a,r,c,source){
 const m=a.mods;
 if(source==='rocket')a.extraIron+=2*m.missile7;
 if(!source&&m.fusion1){
  const limit=6-m.fusion2-(a.mass>=260?m.fusion4:0);
  if(++a.reactor>=limit){a.reactor=0;a.blastQueued=true}
 }
}
function wave(a,r){
 a.blastQueued=false;a.pulses++;
 const range=a.mods.fusion3?46:29;
 a.lastPulse=r.elapsed;a.pulseSize=range;a.blastX=r.x;a.blastS=r.s;
 if(a.mods.fusion5)a.afterglow=3;
 if(a.mods.fusion7)for(const g of a.gates)if(g.s-r.s<90)g.dead=true;
 nova(r.x,r.s,true);audioFX.play('boom',.91,.64);audioFX.thud(1.23);
 for(const c of cars)if(!c.hit&&!c.boss&&Math.hypot(c.s-r.s,c.x-r.x)<range)obliterate(c,c.x,'fusion')
}
function wildLabel(a,msg){a.lastLabel=msg;a.labelUntil=run.elapsed+1.12}
function scanLoss(g,m){
 return g.laser?6*(m.ghost4?.25:m.ghost2?.65:1):4*(m.ghost6?.2:m.ghost3?.6:1)
}
const scanRange=r=>min(98,max(54,r.v*1.82));
const inScan=(g,a,r)=>abs(g.x-r.x)<=g.width+half*a.size;
const scanDistance=(g,a,r)=>g.s-r.s-1.05*a.size;
function gateStep(a,r){
 if(a.type!=='endless')return;
 const offset=roadFactor();
 while(a.nextGate-r.s<151){
  const n=Math.round((a.nextGate-248)/100),laser=n%2===0;
  if(n%10!==7)a.gates.push({s:a.nextGate,laser,x:(laser?(n%4===0?1:-1)*2.92:(n%4===1?-.9:1.8))*offset,width:(laser?3.33:1.22)*offset,dead:false});
  a.nextGate+=100
 }
 while(a.gates.length&&a.gates[0].s<r.s-18)a.gates.shift();
 for(const g of a.gates){
  if(g.dead)continue;
  const left=scanDistance(g,a,r);
  if(left<scanRange(r))g.warned=true;
  if(g.warned&&!g.beep&&inScan(g,a,r)&&!a.stealth){g.beep=true;ping(g.laser?810:660)}
  if(left>0)continue;
  g.dead=true;
  if(!inScan(g,a,r))continue;
  if(a.stealth>0){
   a.evaded++;a.value+=3000*a.mods.ghost7;ping(1010);
   wildLabel(a,'隐身穿越'+(a.mods.ghost7?'  +3000':''));continue
  }
  const loss=scanLoss(g,a.mods);
  wear(a,loss);if(g.laser)a.laserHits++;else a.radarHits++;
  r.shake=max(.17,r.shake);audioFX.play('debris',.57,1.66);audioFX.thud(.61);
  debris.grind(r.x,floorY(r.x),-r.s,r.v,26);
  wildLabel(a,(g.laser?'激光':'监测器')+'  耐久 −'+(+loss.toFixed(1))+'%')
 }
}
function wildStep(a,r,dt){
 if(a.type!=='endless')return;
 const m=a.mods;a.stealth=max(0,a.stealth-dt);a.afterglow=max(0,a.afterglow-dt);
 if(a.blastQueued&&!a.fatal)wave(a,r);
 gateStep(a,r);if(a.fatal)return;
 if(!m.missile1)return;
 a.launchIn-=dt;
 if(a.launchIn<=0){
  const targets=cars.filter(c=>!c.hit&&!c.boss&&c.s-r.s>22&&c.s-r.s<(m.missile4?135:84)).sort((l,h)=>l.s-h.s);
  if(targets.length){
   const shots=min(targets.length,1+m.missile3);a.launchIn=m.missile2?3:4;
   a.volley++;ping(732);audioFX.play('debris',.34,1.6);
   for(let i=0;i<shots;i++){
    const c=targets[i];
    a.rockets.push({c,start:r.s,x:r.x+(i?1:-1)*a.size*.73,y:floorY(r.x)+r.h+r.bounce+a.size*1.72,t:0,
      duration:min(.79,(c.s-r.s)/(r.v+41)),side:i?1:-1})
   }
  }else a.launchIn=.16
 }
 for(let i=a.rockets.length-1;i>=0;i--){
  const p=a.rockets[i],c=p.c;p.t+=dt;
  if(c.hit||!c.used||p.t>=p.duration){
   a.rockets.splice(i,1);
   if(c.hit||!c.used)continue;
   obliterate(c,c.x,'rocket');nova(c.x,c.s);
   if(m.missile6)a.delay.push({at:r.elapsed+.15,x:c.x,s:c.s,range:16})
  }
 }
}
function wildStatus(a,r){
 const g=a.gates.find(g=>!g.dead&&g.s>r.s&&(g.warned||scanDistance(g,a,r)<scanRange(r)));
 if(g){
  const arrow=g.x>0?'← 靠左':'靠右 →';
  const safe=!inScan(g,a,r),loss=+scanLoss(g,a.mods).toFixed(1),name=g.laser?'激光扫描':'道路监测';
  return [name+' '+Math.ceil(max(0,scanDistance(g,a,r)))+'m · '+(a.stealth>0?'隐身免伤':safe?'安全路线':('耐久 −'+loss+'%  '+arrow)),!a.stealth&&!safe,'scan']
 }
 if(a.labelUntil>r.elapsed)return [a.lastLabel,a.lastLabel.includes('耐久')];
 if(a.field)return [(a.field.u>=.93?'磁场锁定':'聚车磁场')+'  ·  '+a.field.live+' 辆',false];
 const m=a.mods,dance=r.rush>0&&m.dance1;
 if(dance||a.stealth>0)return [(dance?'钢卷热舞':'')+(a.stealth>0?' 死息隐身':'')+'  ×'+wildPower(a,r,false,r.h+r.bounce>.18).multi,false];
 if(a.afterglow>0)return ['高能余波  +1200 / 辆',false];
 if(m.fusion1&&!r.rush)return ['聚变充能  '+a.reactor+' / '+(6-m.fusion2-(a.mass>=260?m.fusion4:0)),false];
 return null
}
