'use strict';
// Chapter pacing is based on active play time. Menus never advance the simulation.
const stages=BALANCE.关卡;
const chapters=[
 {title:'烟雨渡',boss:'赤面夜叉',sign:'渡',task:'斩退墨潮',brief:'斩敌 '+stages.烟雨渡.斩敌目标+'，逼出拦江的夜叉。',story:'渡船尽没，江面只剩一声铜铃。',counter:'震地后水浪向外扩散，踏浪穿过。冲撞时侧闪。',adds:0,attacks:['裂江震','踏浪冲'],floor:0},
 {title:'丹枫古道',boss:'青冥山君',sign:'枫',task:'点燃引魂灯',brief:'循金色箭头在三盏灯旁各停 '+stages.丹枫古道.每盏灯停留秒+' 息，打破迷阵。',story:'枫林认灯不认路，三灯齐明，方见山君。',counter:'先避脚下藤印，再走花瓣空隙。鹿灵会为山君减伤。',adds:2,attacks:['缚地藤','万木劫'],floor:1},
 {title:'寒玉关',boss:'霜牙狼王',sign:'雪',task:'护住关火',brief:'守在火盆金圈内累计 '+stages.寒玉关.守火秒+' 秒，离圈暂停计时。',story:'孤关封雪，最后一缕火光引来了狼群。',counter:'侧移躲过扑击。半血后留一次踏浪给回扑。',adds:1,attacks:['踏雪扑','回锋掠影'],floor:2},
 {title:'长明城',boss:'无相城主',sign:'夜',task:'击败两名守将',brief:'每斩 '+stages.长明城.每名守将所需斩敌+' 敌，引出一位守将。',story:'一城万盏灯，每一盏都困着一缕魂。',counter:'两道光带先后落下，天蚀时站进金圈。',adds:0,attacks:['十方劫','天蚀·入金圈'],floor:3},
 {title:'听雨竹海',boss:'断弦夫人',sign:'琴',task:'护送竹筏',brief:'跟随金圈中的竹筏，护送 '+stages.听雨竹海.护送秒+' 秒穿过竹林。',story:'一声琵琶，十里竹海尽折。',counter:'按次序断弦。第一弦散去后，移向它留下的空位。',attacks:['三弦叠影','纵横断弦'],floor:4},
 {title:'赤砂窟',boss:'焚心明王',sign:'砂',task:'破除三座金身',brief:'循印击碎三座金身，小心守像齐射。',story:'砂海之底，有人以千年香火铸了一尊神。',counter:'六枚外印先爆，中央大印随后落下。焚天贴近明王。',attacks:['六道火印','焚天·近身'],floor:5},
 {title:'镜月泽',boss:'九尾镜妖',sign:'镜',task:'拾取镜心',brief:'每斩 '+stages.镜月泽.每枚镜心所需斩敌+' 敌，循金标拾一枚镜心。',story:'白狐落水，映出了九轮残月。',counter:'看准朱印真身，先避两侧镜花，再横移躲突袭。',attacks:['飞影','镜花三重'],floor:6},
 {title:'问天峰',boss:'玄天墨龙',sign:'龙',task:'破三重天阵',brief:'顶住三阵敌潮，闪开脚下落雷。',story:'山河尽处，一笔浓墨点破天光。',counter:'逐道闪过龙息，龙怒时入金圈，提防最后一记落雷。',attacks:['双龙裂空','三才断岳','天门龙怒'],floor:7}
];
for(const d of chapters){
 const map=stages[d.title],boss=BALANCE.首领[d.boss];
 Object.assign(d,{life:boss.气血,warning:boss.预警秒,interval:boss.出招间隔秒,health:map.小怪气血倍率,spawn:map.刷怪间隔秒,count:map.每波数量,span:map.历练秒,opening:map.开场普通怪,moveSpeed:boss.追击移速})
}
const treasures=['赤羽','长生璧','流云履','回春葫','紫电珠','金钟','凝霜晶','破军印','引魂灯'];
const treasureMax=[Infinity,Infinity,3,5,5,3,3,Infinity,5];
const chapterTitle=n=>'第'+(n<9?levels[n+1]:n+1)+'关';
// Local field creatures use the ordinary contact and loot rules. No new ranged volleys.
const wildlife=[
 {name:'赤尾锦鲤',rate:3.1,turn:.48,pulse:.08},
 {name:'丹枫灵鹿',rate:4.2,turn:.41,pulse:.14,flank:true},
 {name:'霜翎雪鸮',rate:2.7,turn:.31,pulse:.25},
 {name:'赤灯魅',rate:1.9,turn:.36,pulse:.09},
 {name:'碧竹螳',rate:4.1,turn:.26,pulse:.31},
 {name:'赤砂蝎',rate:3.6,turn:.48,pulse:.12,flank:true},
 {name:'镜月蝶',rate:3.2,turn:.67,pulse:.12},
 {name:'青雷虬',rate:2.8,turn:.37,pulse:.21}
];
for(const entry of wildlife){
 const cfg=BALANCE.地图小怪[entry.name];
 entry.hp=cfg.气血;entry.speed=cfg.移速倍率;entry.every=cfg.加怪间隔波数
}
function localCreature(o,a,r){
 const j=o.route,m=enemy(o,a,r,0);
 m.native=j.id;m.hp=m.max=wildlife[j.id].hp*j.hpFactor;
 return m
}
function journey(o,stage=0,bag,hard=false){
 refreshArts(o);
 const id=stage%8,cycle=floor(stage/8),def=chapters[id];
 const j=o.route={stage,id,cycle,def,hard,span:def.span,field:0,chapterBeat:0,nextRaid:BALANCE.长卷.首轮精英出现秒,nextHard:hard,formStart:0,formAt:o.t+.62,bag:bag||Array(9).fill(0),phase:'field',start:o.t,studyAt:o.t+(stage?1.72:0),base:o.kills,
  total:[stages.烟雨渡.斩敌目标+cycle*10,3,stages.寒玉关.守火秒,2,stages.听雨竹海.护送秒,3,4,stages.问天峰.斩敌目标+cycle*30][id],progress:0,marks:[],boss:null,guards:[],move:0,warning:0,shield:0,
  ward:0,wardAt:0,stamp:-1,alert:'',until:0,hpFactor:(cycle?5.24+(stage-8)*.63+cycle*cycle*.21:def.health)*(hard?1+hardStats.小怪气血加成百分比/100:1),wave:0,
  hazards:Array.from({length:8},()=>({x:0,z:0,r:0,a:0,d:0,form:''})),used:0,ink:0};
 o.land=id;o.x=o.z=o.stride=o.move=o.rush=o.stop=o.flash=o.shake=o.hurt=o.dash=o.combo=o.chain=o.swing=o.streak=0;
 o.draw=o.drawTotal=o.volley=0;o.dir=.32;o.dashedAt=-2;resetMotion(o);o.cd=.26;o.safe=1.45;o.cell='';o.used.clear();o.at={};o.nova=null;o.target=null;
 o.bossTime=Infinity;o.spawn=.72;o.next=o.t;o.choice=null;
 if(!stage)o.need=growth.首次所需青玉;
 if(stage){o.seed=floor(random()*2e9);o.hp=min(o.maxHp,o.hp+ceilHeal(o));o.ultCD=0;o.charge=max(o.charge,48)}
 if(id===1)j.marks=[{x:5,z:-2,locked:true},{x:17,z:5,locked:true},{x:31,z:-3,locked:true}];
 if(id===2)j.marks=[{x:0,z:-.5}];
 clearBattle(o);terrain(o);
 for(let i=0;i<def.opening;i++)enemy(o,i*2.4,4.05+i*.44,i%5===4?1:0);
 localCreature(o,-.48,5.77);localCreature(o,-2.73,5.53);
 j.summoned=0;
 if(id>=4)newTrial(o,j);
 if(j.bag[5]){j.ward=1;j.wardAt=o.t+wardPeriod(j)}
 return o
}
function clearBattle(o){
 for(let k in o.pool)o.pool[k].clear(o[k])
}
function ceilHeal(o){return Math.ceil(o.maxHp*(playerStats.过关回血百分比/100))}
function wardSeconds(n){return relicStats.金钟首次间隔秒-(n-1)*relicStats.金钟每次叠加缩短秒}
function wardPeriod(j){return wardSeconds(j.bag[5])}
function notice(o,s,life=1.6){o.route.alert=s;o.route.until=o.t+life}
// Each map unfolds in six timed waves. Tasks are earned independently of time.
const waveTitles=['探路','夹击','破阵','夜袭','合围','决战'];
function missionLimit(j){
 const parts=j.id===4?4:j.id===3?2:j.id===6?4:3;
 const open=clamp(1+floor((j.field/j.span-.08)*parts),0,parts);
 return j.id===2||j.id===4?j.total*open/parts:open
}
function raid(o,j){
 const beat=min(5,floor(j.field*6/j.span));
 if(beat!==j.chapterBeat){
  j.chapterBeat=beat;notice(o,'第'+levels[beat+1]+'阵 · '+waveTitles[beat],1.48);
  sound('warn')
 }
 if(j.field<j.nextRaid)return;
 const count=beat>=4||j.id>=4?2:1;
 // Don't spend a raid when the field is full, or queue a burst afterwards.
 if(o.mobs.length+count>112)return;
 j.nextRaid=j.field+(j.id<4?BALANCE.长卷.上卷精英间隔秒:BALANCE.长卷.下卷精英间隔秒);
 for(let i=0;i<count;i++){
  const a=j.wave*.79+i*Math.PI;
  const m=positionWave(o,enemy(o,a,0,0),a,.94);
  m.captain=m.elite=true;
  m.volleyStamp=m.volleyStamp||Object.create(null);
  for(const k in m.volleyStamp)m.volleyStamp[k]=-1;
  m.hp=m.max=Math.ceil((280+255*j.id+beat*48)*(j.id>=4?BALANCE.长卷.下卷精英气血倍率:1)*(j.hard?1.24:1)*(1+j.cycle))
 }
 notice(o,'破阵先锋 · 击败可回血',1.12);
 const escort=5+floor(beat*.6);
 for(let i=0;i<escort&&o.mobs.length<110;i++)enemy(o,TAU*i/escort,8.4,i%4===1?1:0)
}
function goal(o){
 const j=o.route;
 if(j.id===2||j.id===4)return j.progress<missionLimit(j)?j.marks[0]:null;
 if(j.id===6)return j.revealed?j.marks[j.progress]:null;
 let item=null,best=Infinity;
 const list=j.id===3||j.id===5?j.guards:j.marks;
 for(let m of list){
  if(m.done||m.locked||((j.id===3||j.id===5)&&(!m.elite||m.captain||m.hp<=0)))continue;
  const d=dist(m,o);if(d<best){best=d;item=m}
 }
 return item
}
function handleGoal(o,dt){
 const j=o.route;
 if(j.bag[5]&&!j.ward&&o.t>=j.wardAt)j.ward=1;
 if(j.phase!=='field')return;
 if(finishField(o,j))return;
 if(j.id>=4)secondGoal(o,j,dt);
 else if(j.id===0){
  if(j.progress>=stages.烟雨渡.斩敌目标/2&&j.stamp<0){
   j.stamp=1;notice(o,'伏兵 · 墨狼奔袭');
   for(let i=0;i<6&&o.mobs.length<100;i++)enemy(o,i*1.047,7,1)
  }
 }else if(j.id===1){
  for(let i=0;i<3;i++)j.marks[i].locked=i>=missionLimit(j);
  for(let p of j.marks)if(!p.done&&!p.locked&&dist(p,o)<2.28){
   p.charge=(p.charge||0)+dt;if(p.charge<stages.丹枫古道.每盏灯停留秒)continue;
   p.done=true;j.progress++;o.sites++;o.charge=min(100,o.charge+18);
   sound('up');wave(o,p,4.4,85,'#ffd65a',9);
   notice(o,'引魂灯亮起　'+j.progress+' / 3');
   for(let i=0;i<7&&o.mobs.length<96;i++)enemy(o,TAU*i/7,6+i*.24,i%3)
  }
 }else if(j.id===2){
  const inside=dist(j.marks[0],o)<4.5;
  if(inside&&j.progress<missionLimit(j))j.progress=min(missionLimit(j),j.progress+dt);
  let beat=floor(j.progress/(j.total/3));
  if(beat>0&&beat<3&&beat>j.stamp){
   j.stamp=beat;notice(o,beat===1?'北风骤起 · 狼群来袭':'最后 '+Math.ceil(j.total-j.progress)+' 息 · 守住关火');
   for(let i=0;i<12&&o.mobs.length<100;i++)enemy(o,TAU*i/12,8,beat===1?1:i%3)
  }
 }else if(j.summoned<missionLimit(j)&&o.kills-j.base>=(j.summoned+1)*stages.长明城.每名守将所需斩敌&&o.mobs.length<112){
  const m=enemy(o,-2.49+j.summoned*1.71,5.95,j.summoned?2:0);
  m.elite=true;m.hp=m.max=Math.round(1920*(1+1.22*j.cycle));j.guards.push(m);j.summoned++;
  notice(o,j.summoned===1?'金甲守将 · 镇山':'金甲守将 · 掌灯');sound('warn')
 }
 if(!finishField(o,j))raid(o,j)
}
// Call only between combat passes. Clearing a pool while damage is iterating
// it can recycle the same monster twice or drop the last jade reward.
function finishField(o,j){
 if(j.phase!=='field'||o.hp<=0)return false;
 if(j.id===0||j.id===7)j.progress=min(o.kills-j.base,j.total);
 if(j.progress<j.total)return false;
 j.phase='intro';o.draw=o.drawTotal=o.swing=0;j.used=0;o.safe=2;
 for(let p of o.drops)o.xp+=p.n;
 clearBattle(o);resetMotion(o);o.rush=o.flash=o.shake=o.stop=0;o.nova=o.target=null;
 j.guards.length=0;j.until=0;
 o.charge=min(100,o.charge+28);o.hp=min(o.maxHp,o.hp+playerStats.首领战前回血);
 return true
}
function fightLord(o){
 const j=o.route;if(!j||j.phase!=='intro')return false;
 o.arts.lead=-1;o.arts.limit=0;
 j.phase='duel';j.injuries=0;j.erosion=0;j.launch=o.t;j.fightStart=o.played;j.anchor={x:o.x,z:o.z};j.used=0;
 const m=enemy(o,-2.56,5.85,3+j.id);
 const hp=j.def.life*(1+j.cycle*.65+j.cycle*j.cycle*.15);
 j.boss=m;m.hp=m.max=Math.ceil(hp*(j.hard?1+hardStats.首领气血加成百分比/100:1));
 m.cast=.94;m.dir=atan2(o.x-m.x,o.z-m.z);
 o.safe=1.28;o.cd=.21;o.ultCD=min(1,o.ultCD||0);o.spawn=99;
 j.enraged=false;j.lastStand=false;j.counter=0;interruptArt(j);j.perfects=0;j.breaks=0;j.until=0;j.shield=0;j.extra=0;
 sound('heavy');return true
}
// The same cast records feed the warning, the live strike and its afterimage.
// No timers outside the 60 Hz simulation. Hit tests consume each stage once.
function interruptArt(j){
 j.used=j.elapsed=j.remaining=j.warning=j.rush=j.after=j.recovery=j.open=j.extra=0;
 j.release=false;j.failed=false;j.avoided=false;j.breakTime=-10;
 j.burst=-1;j.contact=false;j.action='approach';
}
function hazard(j,form,x,z,r,a=0,d=0,lag=0){
 if(j.used>=j.hazards.length)throw Error('首领招式超出预警容量');
 const h=j.hazards[j.used++];
 h.form=form;h.x=x;h.z=z;h.r=r;h.a=a;h.d=d;h.lag=lag;h.done=false;h.armed=true;h.dist=0;
 return h
}
function inHazard(h,p){
 const x=p.x-h.x,z=p.z-h.z;
 if(h.form==='lane'||h.form==='rush'){
  const along=x*sin(h.a)+z*cos(h.a);
  return along>=0&&along<=h.d&&abs(x*cos(h.a)-z*sin(h.a))<=h.r
 }
 if(h.form==='safe')return x*x+z*z>h.r*h.r;
 return x*x+z*z<=h.r*h.r
}
const lordDamage=chapters.map(d=>BALANCE.首领[d.boss].招式伤害);
const recoveryTime=chapters.map(d=>BALANCE.首领[d.boss].收招秒);
function targetLane(j,m,a,length,r){
 // Stop the sweep at the arena rim, including when aimed away from the centre.
 const x=m.x-j.anchor.x,z=m.z-j.anchor.z,k=x*sin(a)+z*cos(a);
 const reach=sqrt(max(0,k*k+8.3*8.3-x*x-z*z))-k;
 return hazard(j,'rush',m.x,m.z,r,a,min(length,max(0,reach)))
}
function sanctuary(j,x,z,r){
 const dx=x-j.anchor.x,dz=z-j.anchor.z,k=min(1,(8.23-r)/max(.001,Math.hypot(dx,dz)));
 return hazard(j,'safe',j.anchor.x+dx*k,j.anchor.z+dz*k,r)
}
function telegraph(o,m){
 const j=o.route,rage=j.enraged,id=j.id,a=atan2(o.x-m.x,o.z-m.z);
 j.counter++;j.used=0;j.warning=(j.def.warning+(id===3&&rage?.37:0))*(j.hard?hardStats.预警倍率:1);
 j.elapsed=0;j.action='windup';j.release=false;j.remaining=j.warning;
 j.rush=0;j.burst=-1;j.open=j.recovery=0;
 if(!j.extra){j.failed=false;j.avoided=false;j.injuriesBefore=j.injuries}
 m.dir=a;
 j.move=j.lastStand?2:rage?1:0;
 if(id>=4)skyPattern(o,m);
 else if(id===0&&!rage){
  hazard(j,'circle',m.x,m.z,3.4);
  hazard(j,'ring',m.x,m.z,6.28,0,.61,.09)
 }else if(id===1){
  // One root at the cast point, then the petals. The gaps stay traversable.
  hazard(j,'circle',o.x,o.z,1.84);
  const total=rage?5:3;
  for(let i=0;i<total;i++){
   let b=i*TAU/total+j.counter*1.28;
   hazard(j,'circle',o.x+sin(b)*3.94,o.z+cos(b)*3.94,rage?1.48:1.22,0,0,.41)
  }
 }else if(id===3){
  if(rage&&j.counter%2===1){
   const dir=atan2(j.anchor.x-o.x,j.anchor.z-o.z)+.38;
   sanctuary(j,o.x+sin(dir)*3.88,o.z+cos(dir)*3.88,2.03)
  }else{
   j.move=0;
   for(let i=0;i<2;i++){
    let b=j.counter*.45+i*Math.PI/2;
    hazard(j,'lane',o.x-sin(b)*8.8,o.z-cos(b)*8.8,.862,b,17.6,i*.42)
   }
  }
 }else{
  if(j.extra)j.warning=j.hard?.63:.74;
  targetLane(j,m,a,dist(m,o)+2.85,id===0?1.28:1.06)
 }
 j.remaining=j.warning;
 for(let i=0;i<j.used;i++){
  const h=j.hazards[i];
  let previous=0;
  for(let k=0;k<j.used;k++)if(j.hazards[k].lag<h.lag)previous=max(previous,j.hazards[k].lag+j.warning);
  h.begin=previous;h.end=j.warning+h.lag
 }
 sound('warn')
}
function caught(o,j){
 if(j.failed)return;
 if(o.safe>0){
  if(o.t-o.dashedAt<=duelStats.看破窗口秒&&!j.avoided){
   j.avoided=true;j.perfects++;o.dash=max(0,o.dash-duelStats.看破减少踏浪冷却秒);
   o.charge=min(100,o.charge+duelStats.看破回能);sound('evade');
   effect(o,'read',o.x,o.z,1.74,'#ffde83',.48);
   notice(o,'看破 · 回能 +'+duelStats.看破回能,.62)
  }
  return
 }
 const before=o.hp;hurt(o,lordDamage[j.id]+3*j.cycle);if(o.hp<before)j.failed=true
}
function hitMoment(o,j,h){
 h.done=true;
 if(h.form==='lane')effect(o,'strikeLine',h.x,h.z,h.d,'#ff6758',.318,h.a,h.r);
 if(h.form==='circle'&&j.id===1)effect(o,'bloomVine',h.x,h.z,h.r,'#36c397',.447);
 if(h.form==='circle'&&j.id===5)effect(o,'fall',h.x,h.z,3.8,'#ff9827',.455)
 j.after=.25;j.shock=o.t;
 if(h.form==='circle'||h.form==='safe')effect(o,'wave',h.x,h.z,h.r,h.form==='safe'?'#ffd454':'#ff6933',.38);
 if(h.form==='lane'||h.form==='circle'||h.form==='safe'){
  if(inHazard(h,o))caught(o,j)
 }
 if(j.burst!==o.t){
  sound(j.id===4?'pluck':'pulse');j.burst=o.t;
  o.shake=max(.12,o.shake)
 }
}
function finishArt(o,m){
 const j=o.route,id=j.id,rage=j.enraged;
 j.action='recover';j.rush=0;j.after=.25;j.shock=o.t;
 j.used=0;j.remaining=0;
 if(id===2&&rage&&!j.extra){
  j.extra=1;j.recovery=.178;m.cast=.082;sound('warn');return
 }
 j.extra=0;
 const clean=!j.failed&&j.injuries===j.injuriesBefore;
 j.recovery=recoveryTime[id]*(j.hard?hardStats.收招倍率:1);
 if(clean){
  j.open=j.recovery;j.breaks++;j.erosion=max(0,j.erosion-1);
  o.hp=min(o.maxHp,o.hp+Math.ceil(o.maxHp*BALANCE.长卷.无伤收招回血百分比/100));
  o.charge=min(100,o.charge+duelStats.无伤回能);j.breakTime=o.t;
  sound('break')
 }
 // Cooldown includes recovery. The boss is stationary and vulnerable before chasing.
 m.cast=max(.35,j.def.interval*(j.id>=4?BALANCE.长卷.下卷首领出招倍率:1)*(rage?.86:1)*(j.hard?hardStats.出招间隔倍率:1)-j.recovery);
 if(id>=4)resolveSky(o,m);
 if(id===0||id===3||j.hard&&id!==2){
  const count=(id===3?12:id===0?8:6)+(j.hard?3:0),toward=atan2(o.x-m.x,o.z-m.z);
  // A deliberate opening along the player's bearing on the recovery frame.
  for(let i=1;i<count;i++){
   if(i%5===0)continue;
   shoot(o,toward+TAU*i/count,11+2*j.cycle,'#ff2445',id===3?4.45:3.75,.23,2.74,true,m)
  }
 }
 if(id===1||id===2&&rage){
  for(let i=0;i<(id===2?1:rage?3:2)&&o.mobs.length<9;i++){
   let add=enemy(o,i*2.4+j.counter,6.6,id===1?0:1);
   add.minion=true;add.hp=add.max=Math.ceil(add.hp*.73)
  }
 }
}
function moveCharge(o,m,dt){
 const j=o.route,h=j.hazards[0];
 const x=m.x,z=m.z;
 j.rush=max(0,j.rush-dt);
 const t=1-j.rush/j.duration;
 h.dist=h.d*t*(2-t);
 m.x=h.x+sin(h.a)*h.dist;m.z=h.z+cos(h.a)*h.dist;
 // Continuous sweep, relative to the moving player. Crossing the wake is safe.
 const ax=x-j.lastX,az=z-j.lastZ,dx=m.x-o.x-ax,dz=m.z-o.z-az;
 const closest=clamp(-(ax*dx+az*dz)/max(.000001,dx*dx+dz*dz),0,1);
 const inWidth=Math.hypot(ax+dx*closest,az+dz*closest)<=h.r;
 if(!j.contact&&inWidth){
  j.contact=true;caught(o,j)
 }
 j.lastX=o.x;j.lastZ=o.z;
 if(!j.rush){
  h.done=true;
  effect(o,'wave',m.x,m.z,1.72,'#ffd675',.32);o.shake=max(.16,o.shake);
  finishArt(o,m)
 }
}
function advanceCast(o,m,dt){
 const j=o.route;
 if(j.rush>0){moveCharge(o,m,dt);return}
 j.elapsed+=dt;j.remaining=max(0,j.warning-j.elapsed);
 if(j.remaining>0)return;
 if(!j.release){
  j.release=true;j.action='release';j.after=.25;sound('heavy')
 }
 const lead=j.hazards[0],since=j.elapsed-j.warning;
 let pending=0;
 for(let i=0;i<j.used;i++){
  let h=j.hazards[i];
  if(h.done||h.form==='rush')continue;
  const age=since-h.lag;
  if(age<0){pending++;continue}
  if(h.form==='ring'){
   const last=max(3.4,h.dist);h.dist=3.4+(h.r-3.4)*clamp(age/h.d,0,1);
   let distNow=Math.hypot(o.x-h.x,o.z-h.z);
   if(h.armed&&distNow>=max(3.4,last)-.21&&distNow<=h.dist+.21){h.armed=false;caught(o,j)}
   if(age<h.d){pending++;continue}
   h.done=true
  }else hitMoment(o,j,h)
 }
 if(!pending&&lead.form==='rush'){
  j.duration=j.id===0?.42:j.id===6?.38:.333;
  j.rush=j.duration;j.action='charge';j.contact=false;
  j.lastX=o.x;j.lastZ=o.z;sound('dash');return
 }
 if(!pending)finishArt(o,m)
}
function moveLord(o,m,dt){
 const j=o.route;
 m.hit=max(0,m.hit-dt);m.chill=max(0,m.chill-dt);
 j.after=max(0,j.after-dt);
 if(j.shield>0){j.shield=max(0,j.shield-dt);return}
 if(j.used){advanceCast(o,m,dt);return}
 if(j.recovery>0){
  j.recovery=max(0,j.recovery-dt);j.open=max(0,j.open-dt);
  if(!j.recovery)j.action='approach';
  return
 }
 const d=dist(o,m),a=atan2(o.x-m.x,o.z-m.z);
 m.dir+=clamp(angleDiff(a,m.dir),-dt*9,dt*9);
 if(d>(j.id===1||j.id===3?2.76:1.73)){
  let speed=min(8,j.def.moveSpeed+(d>6?2:0)+j.cycle*.26);
  m.x+=sin(a)*dt*speed;m.z+=cos(a)*dt*speed
 }
 if(d<1.1)hurt(o,12+2*j.cycle);
 m.cast-=dt;if(m.cast<=0)telegraph(o,m)
}
function afterLord(o){
 const j=o.route;
 if(j.id===3)o.upperTime=o.played;
 interruptArt(j);j.phase='clear';j.victoryAt=o.t;j.until=o.t+1.05;j.used=0;j.rush=0;o.safe=5;o.shake=.36;
 o.bosses++;o.rerolls++;o.charge=min(100,o.charge+20);
 sound('finish');
}
function tickClear(o,dt){
 const j=o.route;o.t+=dt;o.shake=max(0,o.shake-dt);o.flash=max(0,o.flash-dt);
 for(let h of o.hits)h.time-=dt;
 for(let f of o.fx)f.left-=dt;
 o.pool.hits.compact(o.hits,'time',0);o.pool.fx.compact(o.fx,'left',0);
 if(o.t>=j.until){
  for(let p of o.drops)o.xp+=p.n;
  clearBattle(o);o.nova=null;j.phase='loot';j.selected=0;j.bonus=j.hard?1:-1;
  j.options=[];
  const pool=treasures.map((_,i)=>i).filter(i=>j.bag[i]<treasureMax[i]);
  for(let i=0;i<3;i++)j.options.push(pool.splice(floor(random()*pool.length),1)[0])
 }
}
function nextChapter(o,slot){
 if(typeof patron!=='undefined'&&!patron.passed(o))return false;
 const j=o.route;
 if(!j||j.phase!=='loot'||!Number.isInteger(slot)||slot<0||slot>2)return false;
 const picks=[slot];
 if(j.hard){
  if(!Number.isInteger(j.bonus)||j.bonus<0||j.bonus>2||j.bonus===slot)return false;
  picks.push(j.bonus)
 }
 for(let n of picks){
  let id=j.options[n];j.bag[id]++;
  if(id===1){o.maxHp+=relicStats.长生璧气血;o.hp+=relicStats.长生璧气血}
 }
 journey(o,j.stage+1,j.bag,!!j.nextHard);sound('up');return true
}
// Spawn near the edge of the playable ellipse, keeping the lower corners
// free of arrivals under the stick, skill bar and top mission panel.
function positionWave(o,m,a,scale){
 const x=cos(a),z=sin(a),aspect=o.aspect||fieldAspect;
 const rx=clamp(aspect*4.85,5.8,9.3);
 let dx=x*rx*scale,dz=(z>0?5.16:6.52)*z*scale;
 if(dz>0&&dx>rx*.43)dz*=.28;
 if(dz<0&&abs(dx)<rx*.42)dx=(dx<0?-1:1)*(rx*.43+abs(dx)*.44);
 if(dz<0&&dx< -rx*.64)dz*=.72;
 m.x=o.x+dx;m.z=o.z+dz;m.emerge=o.t;
 return m
}
function chapterSpawn(o){
 const j=o.route;if(j.phase!=='field')return;
 j.wave++;
 let pack=j.def.count+min(3,j.cycle)+(j.hard?hardStats.每波额外数量:0);
 o.spawn=max(.19,j.def.spawn*(1-.034*j.chapterBeat)-j.cycle*.046);
 if(j.hard&&j.wave%6===0&&o.mobs.length<100){
  const v=enemy(o,-1.55,7,2);v.minion=true;v.hp*=2.6;v.max=v.hp;v.cast=1.05
 }
 const extra=j.wave%wildlife[j.id].every===0;
 let a=random()*TAU,placed=false;
 for(let i=0;i<pack&&o.mobs.length<112;i++){
  let k=random()<[0,.23,.09,.22,.14,.12,.1,j.assault===2?.31:.063][j.id]?2:random()<[.22,.24,.55,.28,.27,.33,.61,j.assault===1?.81:.24][j.id]?1:0;
  const r=.91+random()*.12;
  const angle=j.chapterBeat===1||j.chapterBeat===3?a+(i%2)*Math.PI+i*.19:j.chapterBeat>=4?a+i*TAU/pack:a+i*.29;
  // Preserve the original wolf and caster mix. Trade one spirit on regular waves.
  if(!extra&&!placed&&k===0){
   positionWave(o,localCreature(o,angle,0),angle,r);placed=true
  }else positionWave(o,enemy(o,angle,0,k),angle,r)
 }
 if(extra&&o.mobs.length<112)positionWave(o,localCreature(o,a-.36,0),a-.36,1)
}
