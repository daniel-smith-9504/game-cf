'use strict';
const TAU=Math.PI*2, {cos,sin,sqrt,abs,min,max,floor,atan2,random}=Math;
const clamp=(x,l,h)=>max(l,min(x,h)), pick=a=>a[floor(random()*a.length)], dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const forms=[
 ['剑','流云剑诀','一线贯穿，第三式分化为三道剑气',0,'#20e6df'],
 ['刀','断浪刀经','近身环斩，震退四周群敌',1,'#ff4b21'],
 ['弓','逐日弓','蓄力后扇射，每支箭只伤一敌',2,'#ffaf30'],
 ['扇','秋水扇','旋风绕身，飞扇折返回手再伤一次',3,'#56febb'],
 ['琴','九霄琴','拨弦隔空跳击，每第三拍重奏首音',4,'#ff86c9']
];
const playerStats=BALANCE.侠客, growth=BALANCE.破境, schools=BALANCE.主修, internal=BALANCE.内功;
const relicStats=BALANCE.秘宝;
const dashStats=BALANCE.踏浪,ultimate=BALANCE.万剑归宗,duelStats=BALANCE.首领对决,hardStats=BALANCE.修罗道;
const critPerLevel=internal.观澜心法每层暴击率百分比/100;
const talents=forms.map(f=>schools[f[0]]);
// A weapon starts at rank one. School swaps retain rank, never stack bonuses.
const attackReach=(id,rank)=>Number((talents[id].普攻距离+clamp(rank-1,0,8)*schools.每层增加普攻距离).toFixed(5));
const basePower=(id,n)=>(schools.基础威力+schools.每层追加威力*(n-1))*talents[id].威力倍率;
function heroMaxHp(o){return playerStats.初始气血+internal.金刚经每层气血*(o.learn.body||0)+(o.route?relicStats.长生璧气血*o.route.bag[1]:0)}
const arrowCount=n=>5+2*floor(n/3),fanCount=n=>3+floor(n/2);
const legacySchool=[0,1,0,2,3,1,1,4,1,0,3,1,2,4,4,3,0,4];
const skills={
 sun:['赤阳诀','内功','阳脉','伤害每层提高 '+internal.赤阳诀每层增伤百分比+'%','moon'],
 moon:['寒潭经','内功','阴脉','命中减速，每层加深寒意与增伤 '+internal.寒潭经每层增伤百分比+'%','sun'],
 flow:['归元心经','内功','调息','每层每秒恢复 '+internal.归元心经每层每秒回血+' 点气血'],
 swift:['听风引','内功','周天','每层出招速度提高 '+internal.听风引每层攻速百分比+'%'],
 body:['金刚经','内功','护体','每层气血上限 +'+internal.金刚经每层气血+'，减伤 '+internal.金刚经每层减伤百分比+'%'],
 luck:['观澜心法','内功','凝神','每层暴击率 +'+internal.观澜心法每层暴击率百分比+'%，暴击伤害 ×'+playerStats.暴击伤害倍率],
 fly:['御剑阵','外功','御物','飞剑自动连射，每层多一柄','fan'],
 fan:['暴雨梨花','外功','御物','向四周散射飞针，每层增加四枚','fly'],
 palm:['摧山掌','外功','掌劲','周期爆发气浪，每层扩大范围','bolt'],
 bolt:['引雷手','外功','指劲','召唤连锁落雷，每层多劈两人','palm'],
 lotus:['青莲步','外功','身法','每层移速 +'+BALANCE.外功.青莲步.每层移速百分比+'%，踏水留下伤敌青莲'],
 ring:['明月轮','外功','护法','身周旋转月轮，每层多一轮']
};
const keysOf=Object.keys, levels=['','一','二','三','四','五','六','七','八','九'];
const pairs=[
 ['sun','bolt','天火雷','引雷手首击炸开一圈烈焰'],
 ['moon','fly','霜剑阵','御剑阵齐射时追加两柄寒剑'],
 ['flow','lotus','步生春','每次踏浪闪避恢复 8 点气血'],
 ['luck','fan','星罗雨','暴雨梨花追加六枚飞针'],
 ['body','palm','金钟震','摧山掌出招时护体 0.45 秒'],
 ['swift','ring','追风轮','明月轮追加一轮，环绕提速']
];
function pairing(id){return pairs.find(p=>p[0]===id||p[1]===id)}
function synergy(o,id){let p=pairing(id);return p&&o.learn[p[0]]&&o.learn[p[1]]}
function skillInfo(id){
 if(typeof id==='number')return [forms[id][1],'主修',forms[id][0]+'法',forms[id][2]];
 return skills[id];
}
function region(x,z){return ((floor((x+24)/48)+2*floor((z+24)/48))%3+3)%3}
const lands=['烟雨渡','丹枫古道','寒玉关','长明城','听雨竹海','赤砂窟','镜月泽','问天峰'], places=['藏经阁','武圣碑','还魂莲'];
function hash(x,z,s){let n=Math.imul(x,1597334677)^Math.imul(z,3812015801)^s;n=Math.imul(n^(n>>>16),2246822519);n=Math.imul(n^(n>>>13),3266489917);return ((n^(n>>>16))>>>0)/4294967296}
// A run owns its storage. Live lists preserve spawn order for targeting and layering.
// Retired records remain available without reallocating at the next burst.
class Pool{
 constructor(capacity,create){
  this.capacity=capacity;
  this.free=Array.from({length:capacity},(_,i)=>create(i));
  this.taken=0;this.returned=0;this.peak=0
 }
 take(list){
  const item=this.free.pop();
  if(!item)throw Error('Combat pool exhausted: '+this.capacity);
  list.push(item);this.taken++;this.peak=max(this.peak,list.length);
  return item
 }
 put(item){this.returned++;this.free.push(item)}
 remove(list,index){
  this.put(list[index]);
  for(let j=index+1;j<list.length;j++)list[j-1]=list[j];
  list.length--
 }
 compact(list,key,cutoff){
  let to=0;
  for(let j=0;j<list.length;j++){
   let item=list[j];
   if(item[key]>cutoff)list[to++]=item;else this.put(item)
  }
  list.length=to
 }
 clear(list){while(list.length)this.put(list.pop())}
}
const MAX_SHOTS=210,MAX_MOBS=113,MAX_DROPS=180,MAX_IMPACTS=60,MAX_HITS=34;
const basicMobs=['墨灵','墨狼','灯使'].map(name=>BALANCE.小怪[name]);
const SHOT_CD=talents.map(v=>v.出招间隔秒),SPEED=basicMobs.map(v=>v.移速).concat([2.8,3.4]);
const outer=Object.fromEntries(keysOf(skills).filter(k=>skills[k][1]==='外功').map(k=>[k,BALANCE.外功[skills[k][0]]]));
function outerPower(id,n){return outer[id].基础威力+n*outer[id].每层威力}
const TIMERS=['shake','hurt','flash','safe','dash','cd','swing','chain','rush','ultCD','streak','lockFX','draw'];
function combatPools(){
 return {
  // 140 visual slots plus a reserve for ongoing lotus damage.
  fx:new Pool(148,()=>({k:'',x:0,z:0,r:0,color:'',life:0,left:0,a:0,b:0})),
  // Each emitter holds the velocity and size of 18 ink drops and 11 sparks.
  impacts:new Pool(MAX_IMPACTS,()=>({x:0,z:0,a:0,t:0,seed:0,c:'',dead:false,force:0,ready:false,particles:new Float32Array(76)})),
  drift:new Pool(16,()=>({x:0,z:0,t:0,a:0})),
  hits:new Pool(MAX_HITS,()=>({x:0,z:0,n:0,c:false,time:0})),
  drops:new Pool(MAX_DROPS,()=>({x:0,z:0,n:0,pull:false})),
  shots:new Pool(MAX_SHOTS,slot=>({slot,serial:0,x:0,z:0,x0:0,z0:0,reach:0,remaining:0,a:0,d:0,c:'',v:0,size:0,life:0,bad:false,born:0,returning:false,back:false})),
  mobs:new Pool(MAX_MOBS,()=>({x:0,z:0,k:0,native:-1,inView:0,absent:0,boss:false,hp:0,max:0,dir:0,phase:0,hit:0,chill:0,kx:0,kz:0,cast:0,ring:0,
    elite:false,minion:false,lastBolt:0,seen:new Float64Array(MAX_SHOTS)}))
 }
}
// Travel, facing and attack aim are different directions. The gait consumes
// actual distance after arena clamping, never input magnitude or real time.
const angleDiff=(to,from)=>atan2(sin(to-from),cos(to-from));
function resetMotion(g){
 g.walk={face:g.dir,bearing:g.dir,pace:0,blend:0,speed:0,turn:0,twist:0,lean:0,
  settle:0,step:0,cloth:0,rush:0,planted:0,grip:0,lead:0};
 g.stride=0
}
function advanceMotion(g,dx,dz,dt){
 const w=g.walk,d=Math.hypot(dx,dz),moving=d>.0001,rushing=g.rush>0;
 const speed=d/dt,pace=clamp((speed-2.18)/3.42,0,1);
 if(moving)w.bearing=atan2(dx,dz);
 const aim=g.swing>0||g.drawTotal>0;
 const facing=rushing?g.rushDir:aim?g.dir:moving?w.bearing:w.face;
 const delta=angleDiff(facing,w.face);
 const turn=clamp(delta*(1-Math.exp(-dt*(aim?19:14))),-dt*16,dt*16);
 w.face=angleDiff(w.face+turn,0);
 w.turn+=(turn/dt-w.turn)*(1-Math.exp(-dt*13));
 const twist=aim&&!rushing?clamp(angleDiff(g.dir,w.face),-.94,.94):0;
 w.twist+=(twist-w.twist)*(1-Math.exp(-dt*24));
 w.grip+=(Number(aim)-w.grip)*(1-Math.exp(-dt*18));
 w.lead+=(Number(rushing)-w.lead)*(1-Math.exp(-dt*29));
 w.blend+=(Number(moving)-w.blend)*(1-Math.exp(-dt*(moving?25:17)));
 w.lean+=(clamp(speed/5.6,0,1)-w.lean)*(1-Math.exp(-dt*13));
 w.cloth+=(clamp(speed/5.6,0,1.68)-w.cloth)*(1-Math.exp(-dt*6));
 if(moving)w.pace+=(pace-w.pace)*(1-Math.exp(-dt*18));
 w.speed=speed;
 if(w.rush&&!rushing){w.settle=.165;effect(g,'foot',g.x,g.z,1.09,'#fff9d9',.51,w.bearing,1);sound('land')}
 w.rush=rushing?1:0;
 w.settle=max(0,w.settle-dt);
 if(rushing){
  if(g.next<g.t){effect(g,'ripple',g.x,g.z,1.32,'#fffbe6',.421);g.next=g.t+.038}
 }else if(moving){
  const last=g.stride;
  const length=1.42+.99*w.pace+max(0,speed-5.6)*.109;
  g.stride=(g.stride+d/length*TAU)%TAU;
  if(floor(last/Math.PI)!==floor(g.stride/Math.PI)){
   const side=g.stride<Math.PI?1:-1;
   w.step++;w.planted=side;
   const r=(.52-.175*w.pace)*length*.5;
   const x=g.x+sin(w.bearing)*r+side*.17*cos(w.face);
   const z=g.z+cos(w.bearing)*r-side*.17*sin(w.face);
   effect(g,'foot',x,z,.46+w.pace*.21,'#f4ffff',.435,w.bearing,side);
   sound(side===1?'footA':'footB')
  }
 }
}
function fresh(weapon,skin){
 let g={seed:floor(random()*2e9),x:0,z:0,dir:.5,move:0,stride:0,skin,weapon,volley:0,draw:0,drawTotal:0,rank:1,learn:{},hp:playerStats.初始气血,maxHp:playerStats.初始气血,t:0,played:0,upperTime:0,kills:0,bosses:0,sites:0,lv:1,xp:0,need:6,charge:ultimate.开局能量,cd:0,dash:0,safe:0,hurt:0,shake:0,flash:0,stop:0,combo:0,chain:0,record:0,
  pool:combatPools(),shotId:0,boltId:0,rackVersion:0,cellX:NaN,cellZ:NaN,novaData:{x:0,z:0,t:0},mobs:[],drops:[],shots:[],fx:[],impacts:[],drift:[],streak:0,lockFX:0,hits:[],marks:[],tiles:[],used:new Set(),cell:'',next:0,bossTime:55,spawn:.6,at:{},rerolls:playerStats.初始重悟次数,pending:[],choice:null,land:0};
 g.arts=newArts(weapon);resetMotion(g);terrain(g);
 for(let i=0;i<12;i++)enemy(g,i*2.4,3.8+i*.58,i%5===4?1:0);
 return g;
}
function terrain(g){
 let u=Math.round(g.x/12),v=Math.round(g.z/12);
 if(g.cell&&g.cellX===u&&g.cellZ===v)return;
 g.cellX=u;g.cellZ=v;g.cell=u+','+v;g.tiles.length=0;g.marks.length=0;
 if(abs(u)<3&&abs(v)<3)g.tiles.push({x:-7.5,z:-3.7,k:1,s:1.17,a:1.6},{x:6.48,z:5.72,k:0,s:.82,a:2},{x:-6.9,z:5.45,k:2,s:.77,a:2.82});
 const gap=BALANCE.长卷.资源点间隔格数;
 for(let j=v-3;j<=v+2;j++)for(let i=u-3;i<=u+3;i++){
  let h=hash(i,j,g.seed),x=i*12,z=j*12,b=g.route?g.land:region(x,z),id=i+','+j;
  if((i%gap===0&&j%gap===0)||(i===1&&j===0&&(!g.route||g.route.stage===0))){
   if(id==='0,0')continue;
   if(i===1&&j===0){x=8.5;z=-3}
   else{
    // Reproducible offsets break up straight farming lanes. Neighbouring
    // sites remain at least 6*(gap+1) apart on the displaced axis.
    const spread=3*(gap-1);
    x+=(2*h-1)*spread;z+=(2*hash(i,j,g.seed^0x3ae61f)-1)*spread
   }
   g.marks.push({x,z,id,k:id==='1,0'?0:floor(hash(i,j,g.seed+1)*3),used:g.used.has(id)});
  }else g.tiles.push({x:x+h*5-2.5,z:z+hash(i,j,57)*6-3,k:(b===1?(h<.23?2:1):b===2?(h<.67?2:0):b===3?(h<.7?0:2):h<.24?2:h<.48?1:0),s:.65+hash(i,j,47)*.68,a:h*TAU});
  for(let a=0;a<4;a++){
   let px=x+hash(i+a,j,127)*10-5,pz=z+hash(i,j+a,88)*10-5;
   g.tiles.push({x:px,z:pz,k:3+a%2,a:h*TAU,s:.45+h*.8})
  }
 }
}
function enemy(g,a,r,k){
 let boss=k>2,life=(boss?850+g.bosses*720:basicMobs[k].气血)*(1+g.t*.009+g.t*g.t*.000013);
 if(g.route&&!boss)life=basicMobs[k].气血*g.route.hpFactor;
 const m=g.pool.mobs.take(g.mobs);m.native=-1;m.emerge=-1;m.inView=m.absent=0;m.captain=false;m.frozen=0;m.elite=m.idol=m.echo=m.minion=false;
 m.x=g.x+cos(a)*r;m.z=g.z+sin(a)*r;m.k=k;m.boss=boss;m.hp=m.max=life;m.dir=m.phase=a;
 m.hit=m.chill=m.kx=m.kz=m.ring=m.lastBolt=0;m.cast=boss?2:1+random()*2;
 if(k>2||g.route&&(g.route.id===3||g.route.id===5)){m.volleyStamp=m.volleyStamp||Object.create(null);for(let key in m.volleyStamp)m.volleyStamp[key]=-1}
 m.seen.fill(0);return m
}
function effect(g,k,x,z,r,color,life,a=0,b=0){
 if(g.fx.length>=140){
  const i=g.fx.findIndex(f=>f.k==='ripple'||f.k==='foot'||f.k==='wake'||f.k==='bolt');
  if(i>=0)g.pool.fx.remove(g.fx,i);else if(k!=='lotus')return
 }
 const f=g.pool.fx.take(g.fx);
 f.k=k;f.x=x;f.z=z;f.r=r;f.color=color;f.life=f.left=life;f.a=a;f.b=b
}
function impact(g,m,c,crit,dead){
 const force=m.boss&&dead?3:dead?1.4:crit?1.1:.69;
 let seed=hash(floor(m.x*179),floor(m.z*179),floor(g.t*600));
 if(g.impacts.length===MAX_IMPACTS){
  // Keep the boss defeat visible even when an ultimate hits a full crowd.
  g.pool.impacts.remove(g.impacts,g.impacts[0].force===3?1:0)
 }
 const hit=g.pool.impacts.take(g.impacts);
 hit.x=m.x;hit.z=m.z;hit.a=atan2(m.x-g.x,m.z-g.z);hit.t=g.t;hit.seed=seed;
 hit.c=c;hit.dead=dead;hit.force=force;hit.ready=false;
 if(dead||crit)sound(m.boss&&dead?'finish':crit?'crit':'hit');
 if(dead&&g.lastGroup!==g.t){g.lastGroup=g.t;g.group=0}
 if(dead&&++g.group===4){g.shake=max(g.shake,.15);sound('heavy')}
}
// Field enemies need a short visible approach, including against lingering shots.
function fieldHitAllowed(g,m){
 return onStage(g,m)&&(m.elite||m.inView>=.25||dist(g,m)<=1.65)
}
function damage(g,m,d,c,push=0){
 if(m.hp<=0)return;
 const route=g.route;
 if(route){
  if(route.phase==='clear'||m.boss&&route.shield>0)return;
  if(route.phase==='field'&&!fieldHitAllowed(g,m))return;
  if(m.boss&&route.open>0)d*=1+duelStats.破绽增伤百分比/100;
  d*=1+relicStats.赤羽增伤百分比/100*route.bag[0]+(m.boss?relicStats.破军印首领增伤百分比/100*route.bag[7]:0);
  if(m.boss&&route.id===1&&g.mobs.some(unit=>unit.minion&&unit.hp>0))d*=.55
 }
 let l=g.learn,crit=random()<playerStats.初始暴击率百分比/100+(l.luck||0)*critPerLevel;
 d=Math.ceil(d*(1+(l.sun||0)*(internal.赤阳诀每层增伤百分比/100)+(l.moon||0)*(internal.寒潭经每层增伤百分比/100)+g.lv*(playerStats.每境增伤百分比/100))*(crit?playerStats.暴击伤害倍率:1));
 if(m.boss&&route&&!route.enraged&&m.hp-d<=m.max*.5){
  d=max(0,m.hp-floor(m.max*.5));route.enraged=true;route.shield=.62;
  g.hp=min(g.maxHp,g.hp+Math.ceil(g.maxHp*BALANCE.长卷.破势回血百分比/100));
  interruptArt(route);route.counter=0;m.cast=.175;
  g.shake=.26;sound('heavy');notice(g,'破势 · '+route.def.attacks[1],1.13)
 }
 if(route&&route.id===7&&m.boss&&route.enraged&&!route.lastStand&&m.hp-d<=m.max*.2){
  d=max(0,m.hp-floor(m.max*.2));route.lastStand=true;route.shield=.69;route.used=0;route.counter=0;m.cast=.19;
  notice(g,'终势 · 天门龙怒',1.22);sound('ult');g.shake=.34
 }
 m.hp-=d;m.hit=.1;if(l.moon)m.chill=1.2;
 if(push&&!m.boss&&!m.elite){let f=push/max(.1,dist(g,m));m.kx=(m.x-g.x)*f;m.kz=(m.z-g.z)*f}
 if(g.hits.length<MAX_HITS){
  let h=g.pool.hits.take(g.hits);h.x=m.x;h.z=m.z;h.n=d;h.c=crit;h.time=.62
 }
 impact(g,m,c,crit,m.hp<=0);if(m.hp>0)return;
 g.kills++;g.combo++;g.chain=2;g.record=max(g.combo,g.record);if(!g.flash)g.charge=min(100,g.charge+ultimate.击杀回能);
 if(g.drops.length===MAX_DROPS){
  const n=g.drops[0].n;g.pool.drops.remove(g.drops,0);g.drops[0].n=min(8,g.drops[0].n+n)
 }
 let drop=g.pool.drops.take(g.drops);drop.x=m.x;drop.z=m.z;drop.n=m.boss?16:m.k===2?3:1;drop.pull=false;
 if(route&&route.bag[3]&&g.kills%relicStats.回春葫所需斩敌===0)g.hp=min(g.maxHp,g.hp+relicStats.回春葫回血*route.bag[3]);
 if(route&&m.captain){
  g.hp=min(g.maxHp,g.hp+Math.ceil(g.maxHp*BALANCE.长卷.击破精英回血百分比/100));g.charge=min(100,g.charge+12);drop.n=BALANCE.长卷.击破精英掉落青玉;
  effect(g,'wave',m.x,m.z,2.9,'#fada7f',.55);sound('break')
 }else if(route&&m.elite){
  const guard=route.guards.indexOf(m);if(guard>=0)route.guards.splice(guard,1);
  route.progress++;g.charge=min(100,g.charge+30);drop.n=10;
  if(!m.idol)notice(g,'城门守将已破　'+route.progress+' / 2')
 }
 if(m.boss&&route){drop.n=0;afterLord(g)}
 else if(m.boss){g.bosses++;g.pending.push('首领遗卷');g.shake=.42;g.rerolls++;g.hp=min(g.maxHp,g.hp+35);g.bossTime=g.t+55}
 if(g.combo%10===0||m.boss){if(g.lockFX<=0||m.boss){g.stop=max(g.stop,m.boss?.082:.038);g.lockFX=g.route?1.2:.25}g.shake=max(g.shake,.16);g.streak=.55;sound('kill')}
}
// Project the torso into the playable field, excluding the top HUD and controls.
let fieldAspect=16/9;
function fieldDistance(aspect){return 16.85+max(0,1.57-aspect)*4}
function onStage(g,m){
 const x=m.x-g.x,z=m.z-g.z;
 if(x*x+z*z<10)return true;
 const aspect=g.aspect||fieldAspect;
 const f=1.35/(fieldDistance(aspect)-.557-.7*z);
 if(f<=0)return false;
 const u=.5+x*f/aspect,v=.5+(.714*z-.546)*f;
 return u>.058&&u<.942&&v>.14&&v<.906&&!(u>.745&&v>.55)&&!(u<.24&&v>.69)&&!(abs(u-.5)<.153&&v<.25)&&!(u<.26&&v<.215)
}
function roamTarget(g,m){
 if(!g.route||g.route.phase!=='field')return true;
 const x=m.x-g.x,z=m.z-g.z,r2=x*x+z*z;
 if(r2<=10)return true;
 if(!onStage(g,m))return false;
 if(m.elite||m.k===2&&m.cast<.84)return true;
 return m.inView>=.94
}
function nearest(g,p,r,ban,manual=false,reach=Infinity){
 let best=null;
 // Use the original distance and strict ordering for ties on spawn rings.
 for(let m of g.mobs)if(m.hp>0&&m.lastBolt!==ban&&(manual?(!g.route||g.route.phase!=='field'||onStage(g,m)):roamTarget(g,m))){
  if(reach!==Infinity&&dist(g,m)>reach)continue;
  const d=dist(p,m);if(d<r||!best&&d===r){r=d;best=m}
 }
 return best;
}
function wave(g,p,r,d,c,push){
 effect(g,'wave',p.x,p.z,r,c,.42);
 for(let m of g.mobs)if(dist(p,m)<r+.42)damage(g,m,d,c,push)
}
function lightning(g,p,count,d,c,manual=false){
 let ban=++g.boltId;
 for(let i=0;i<count;i++){
  let m=nearest(g,p,i?5:manual?6.8:5.8,ban,manual,manual?6.8:5.8);if(!m)break;
  effect(g,'bolt',p.x,p.z,m.x,c,.33,m.z,i);
  damage(g,m,d,c);m.lastBolt=ban;p=m;
 }
}
function shoot(g,a,d,c,v=15,size=.43,life=.89,bad=false,p=g,reach=0){
 if(g.shots.length>=MAX_SHOTS)return;
 const s=g.pool.shots.take(g.shots);
 s.x=p.x;s.z=p.z;s.a=a;s.d=d;s.c=c;s.v=v;s.size=size;s.life=life;s.bad=bad;
 s.x0=p.x;s.z0=p.z;s.reach=reach;s.remaining=reach;
 s.born=g.t;s.returning=false;s.back=false;s.arrow=false;s.serial=++g.shotId;return s
}
function shootArrow(o,a,d,c,reach){
 const s=shoot(o,a,d,c,22,.373,.721,false,o,reach);
 if(s)s.arrow=true
}
function pluck(o,target,d,color,count,reach){
 const ban=++o.boltId;
 let p=o,m=target;
 for(let i=0;i<count&&m;i++){
  effect(o,'chord',p.x,p.z,m.x,color,.42,m.z,i);
  damage(o,m,d*(i?.86:1),color);
  m.lastBolt=ban;p=m;m=nearest(o,p,3.2,ban,false,reach)
 }
}
function attack(g){
 const w=g.weapon,c=forms[w][4],n=g.rank,reach=attackReach(w,n),t=nearest(g,g,reach);
 if(!t){g.draw=g.drawTotal=0;return}
 const a=atan2(t.x-g.x,t.z-g.z),d=basePower(w,n);
 const cd=SHOT_CD[w]/(1+internal.听风引每层攻速百分比/100*(g.learn.swift||0)+schools.每层攻速加成百分比/100*n);
 g.dir=a;
 if(w===2&&!g.drawTotal){g.draw=g.drawTotal=cd*.39;g.cd=g.draw;return}
 g.side=!g.side;g.swing=.28;g.volley++;g.cd=cd;
 if(w===0){
  sound('cut');effect(g,'slice',g.x,g.z,2.3,c,.275,a,g.side?1:-1);
  let count=g.volley%3===0?3:1;
  for(let i=0;i<count;i++)shoot(g,a+(i-(count-1)*.5)*.244,d,c,20,.67+n*.052,.89,false,g,reach)
 }else if(w===1){
  sound('cleave');
  const r=reach;
  effect(g,'slice',g.x,g.z,r,c,.38,a,g.side?1:-1);
  effect(g,'wave',g.x,g.z,r,c,.42);
  for(let m of g.mobs){
   let distance=dist(g,m);
   if(distance<=r)damage(g,m,d*((m.boss||m.elite)&&distance<3.1?1.18:1),c,7)
  }
  g.shake=max(g.shake,.09)
 }else if(w===2){
  sound('loose');g.draw=g.drawTotal=0;g.cd=cd*.61;
  let count=arrowCount(n);
  for(let i=0;i<count;i++)shootArrow(g,a+(i-(count-1)/2)*1.49/(count-1),d,c,reach)
 }else if(w===3){
  sound('fan');const count=fanCount(n);
  for(let i=0;i<count;i++){
   let s=shoot(g,a+i*TAU/count,d,c,9,.71,reach/9+1,false,g,reach);
   if(s)s.returning=true
  }
 }else{
  sound('pluck');effect(g,'note',g.x,g.z,2.25,c,.528);
  pluck(g,t,d,c,n+3,reach);
  if(g.volley%3===0)damage(g,t,d*.7,c)
 }
}
function active(g,ult,x,z){
 if(g.route&&g.route.phase!=='field'&&g.route.phase!=='duel')return;
 if(ult){
  if(g.charge<100||g.ultCD)return;
  g.ultCD=ultimate.冷却秒;
  g.charge=0;g.safe=ultimate.护体秒;g.shake=.47;g.flash=.6;g.stop=.072;g.lockFX=.26;g.nova=g.novaData;g.nova.t=g.t;g.nova.x=g.x;g.nova.z=g.z;sound('ult');
  wave(g,g,10,ultimate.爆发基础威力+g.lv*ultimate.爆发每境威力,'#ffb525',14);for(let s of g.shots)if(s.bad)s.life=0;
  g.pool.shots.compact(g.shots,'life',0);
  for(let i=0;i<32;i++)shoot(g,i*TAU/32,ultimate.剑气威力,'#ffd56a',16,.46);
 }else{
  if(g.dash>0)return;
  g.dashedAt=g.t;
  let a=x||z?atan2(x,z):g.dir;g.dash=max(.3,dashStats.冷却秒-(g.route?relicStats.流云履减冷却秒*g.route.bag[2]:0));g.safe=max(g.safe,g.route&&forms[g.weapon][3]===1?dashStats.刀法护体秒:dashStats.护体秒);g.rush=.16;g.rushDir=a;
  if(synergy(g,'flow'))g.hp=min(g.maxHp,g.hp+8);
  sound('dash');wave(g,g,2.5,dashStats.威力,'#9affee',4);
  if(g.route&&g.route.bag[4])lightning(g,g,3+g.route.bag[4],relicStats.紫电珠雷击威力*g.route.bag[4],'#db87ff')
 }
}
function hurt(g,n){
 if(g.safe>0||g.hp<=0)return;
 if(g.route&&g.route.phase==='duel'&&g.route.id<4)n*=BALANCE.长卷.上卷首领伤害倍率;
 if(g.route&&g.route.id>=4){
  n*=BALANCE.长卷.下卷伤害倍率;
  if(g.route.phase==='duel')n*=1+g.route.erosion*BALANCE.长卷.墨蚀每层增伤百分比/100
 }
 if(g.route&&g.route.hard)n*=1+hardStats.受伤加成百分比/100;
 if(g.route&&g.route.ward){g.route.ward=0;g.route.wardAt=g.t+wardPeriod(g.route);g.safe=.72;effect(g,'wave',g.x,g.z,2.22,'#ffed86',.54);sound('up');return}
 if(g.route&&g.route.phase==='duel'){
  g.route.injuries++;
  if(g.route.used)g.route.failed=true;
  if(g.route.id>=4)g.route.erosion=min(3,g.route.erosion+1)
 }
 g.hp=max(0,g.hp-Math.ceil(n*(1-(g.learn.body||0)*(internal.金刚经每层减伤百分比/100))));g.safe=playerStats.受击保护秒;g.hurt=.32;g.shake=.22;sound('hurt');
}
function extras(g){
 let l=g.learn;
 for(let id in l){
  let n=l[id];
  if(g.at[id]>g.t||skills[id][1]!=='外功')continue;
  g.at[id]=g.t+outer[id].间隔秒;
  if(id==='fly'){
   let m=nearest(g,g,5.8);let extra=synergy(g,id)?2:0;if(m)for(let i=0;i<=n+extra;i++)shoot(g,atan2(m.x-g.x,m.z-g.z)+(i-(n+extra)/2)*.21,outerPower(id,n),'#51ffff',15,.43,.89,false,g,5.8)
  }
  if(id==='fan'){
   let count=6+n*4+(synergy(g,id)?6:0);
   for(let i=0;i<count;i++)shoot(g,i*TAU/count,outerPower(id,n),'#ffbc46',12,.29,.89,false,g,5.2)
  }
  if(id==='palm')wave(g,g,3+n,outerPower(id,n),'#ff9930',12);
  if(id==='palm'&&synergy(g,id))g.safe=max(.45,g.safe);
  if(id==='bolt'){
   let m=nearest(g,g,5.8);
   lightning(g,g,2+2*n,outerPower(id,n),'#d66cff');
   if(m&&synergy(g,id)){wave(g,m,2.55,38+6*n,'#ff621e',4);effect(g,'fall',m.x,m.z,4,'#ff5212',.38)}
  }
  if(id==='lotus')effect(g,'lotus',g.x,g.z,1.4,'#00ad95',2.8,g.t);
  if(id==='ring')for(let i=0;i<=n+(synergy(g,id)?1:0);i++){
   let a=ringAngle(g,i);
   for(let m of g.mobs)if(Math.hypot(m.x-g.x-sin(a)*2.6,m.z-g.z-cos(a)*2.6)<1.42)damage(g,m,outerPower(id,n),'#ffe06b')
  }
 }
}
function ringAngle(g,i){
 let fast=synergy(g,'ring');return g.t*(fast?4.2:3)+i*TAU/(g.learn.ring+(fast?2:1))
}
function offers(g,source){
 let all=keysOf(skills).filter(k=>!(g.learn[k]>=4)),known=all.filter(k=>g.learn[k]),list=[];
 function add(a){let pool=a.filter(i=>list.indexOf(i)<0);if(pool.length)list.push(pick(pool))}
 let weapons=forms.map((f,i)=>i).filter(i=>i!==g.weapon);
 if(source==='武圣碑'){add(weapons);add(weapons)}
 else if(source==='藏经阁'){add(all.filter(i=>skills[i][1]==='内功'));add(all.filter(i=>skills[i][1]==='外功'))}
 else{
  if(g.rank<9&&(!g.route||g.rank<1+Math.ceil(g.lv/2)))add([g.weapon]);else add(known);
  let match=all.filter(id=>!g.learn[id]&&pairing(id).slice(0,2).some(k=>g.learn[k]));
  if(match.length&&random()<.41)add(match);
  else if(known.length&&random()<.45)add(known);else add(all);
 }
 if(list.length<3&&(source==='首领遗卷'||random()<.39))add(weapons);
 while(list.length<3)add(all.concat(weapons));
 g.choice={source,list};
}
function replace(g,id){
 if(typeof id==='number')return id===g.weapon?[]:[g.weapon];
 if(g.learn[id])return [];
 let group=keysOf(g.learn).filter(k=>skills[k][1]===skills[id][1]);
 return g.learn[skills[id][4]]?[skills[id][4]]:group.length>=3?group:[];
}
function learn(g,id,out){
 let valid=replace(g,id);
 if(valid.length&&valid.indexOf(out)<0)return false;
 if(typeof id==='number'){
  if(id===g.weapon){if(g.rank>=9)return false;g.rank++}else{g.weapon=id;g.draw=g.drawTotal=g.volley=g.swing=0;if(g.route)g.route.formStart=0}
 }else{
  let old=g.maxHp;
  if(out)delete g.learn[out];
  g.learn[id]=(g.learn[id]||0)+1;
  g.maxHp=heroMaxHp(g);
  g.hp=min(g.maxHp,g.hp+max(g.maxHp-old,0));
 }
 g.rackVersion++;g.choice=null;g.safe=max(g.safe,.78);g.cd=0;sound('up');return true
}

function step(g,dt,x,z,throttle=1){
 if(g.choice||g.hp<=0)return;
 const journeyState=g.route;
 if(journeyState){
  if(journeyState.phase==='intro'||journeyState.phase==='loot')return;
  if(journeyState.phase==='clear'){tickClear(g,dt);return}
 }
 if(journeyState){
  g.played=(g.played||0)+dt;
  if(journeyState.phase==='field')journeyState.field+=dt
 }
 if(g.stop>0){if(journeyState&&finishField(g,journeyState))return;g.stop-=dt;return}
 g.t+=dt;
 if(g.nova&&g.t-g.nova.t>1.07)g.nova=null;
 if(g.impacts.length&&g.t-g.impacts[0].t>.71)g.pool.impacts.compact(g.impacts,'t',g.t-.71);
 if(g.drift.length&&g.t-g.drift[0].t>.29)g.pool.drift.compact(g.drift,'t',g.t-.29);
 if(g.rush){const p=g.pool.drift.take(g.drift);p.x=g.x;p.z=g.z;p.t=g.t;p.a=g.rushDir}
 for(let k of TIMERS)g[k]=max(0,(g[k]||0)-dt);
 if(!g.chain)g.combo=0;
 if(journeyState&&journeyState.phase==='field')g.hp=min(g.maxHp,g.hp+dt*BALANCE.长卷.野外每秒回血);
 if(g.learn.flow)g.hp=min(g.maxHp,g.hp+dt*g.learn.flow*internal.归元心经每层每秒回血);
 g.charge=min(100,g.charge+dt*((journeyState&&journeyState.phase==='duel'?ultimate.首领战每秒回能:ultimate.野外每秒回能)+(journeyState?relicStats.引魂灯每秒回能*journeyState.bag[8]:0)));
 const wasX=g.x,wasZ=g.z;
 let speed=playerStats.移动速度*(1+outer.lotus.每层移速百分比/100*(g.learn.lotus||0))*clamp(throttle,0,1),len=Math.hypot(x,z);
 if(g.rush){x=sin(g.rushDir);z=cos(g.rushDir);len=1;speed=dashStats.冲刺速度}
 g.move=len;
 if(len){
  if(!g.swing)g.dir=atan2(x,z);
  g.x+=x/len*dt*speed;g.z+=z/len*dt*speed;
 }
 if(journeyState&&journeyState.phase==='duel'){
  let p=journeyState.anchor,d=dist(p,g);
  if(d>8.3){g.x=p.x+(g.x-p.x)*8.3/d;g.z=p.z+(g.z-p.z)*8.3/d}
 }
 terrain(g);
 if(!journeyState)g.land=region(g.x,g.z);
 if(journeyState){
  handleGoal(g,dt);
  if(journeyState.phase==='intro')return
 }
 let best=Infinity;g.target=null;
 for(let m of g.marks)if(!m.used&&(!journeyState||journeyState.phase==='field')){
  let d=dist(g,m);
  if(d<1.9){
   m.used=true;g.used.add(m.id);g.sites++;
   if(m.k===2){g.hp=min(g.maxHp,g.hp+50);g.charge=100;g.ultCD=0;sound('up');effect(g,'wave',m.x,m.z,4,'#ffe77f',.75)}
   else g.pending.push(places[m.k]);
  }else if(d<best){g.target=m;best=d}
 }
 g.spawn-=dt;
 if(journeyState){if(g.spawn<=0)chapterSpawn(g)}
 else if(g.spawn<=0){
  g.spawn=max(.19,.68-g.t*.0032);
  let a=random()*TAU;
  for(let j=0;j<min(6,2+floor(g.t/31));j++)if(g.mobs.length<112)
    enemy(g,a+j*.22,11+random()*3,g.t>14&&random()<.125?2:random()<.25?1:0)
 }
 if(!journeyState&&g.t>=g.bossTime){enemy(g,Math.PI,8,3+g.bosses%2);g.bossTime=Infinity;sound('ult')}
 if(journeyState&&journeyState.phase==='field')for(const m of g.mobs){
  if(onStage(g,m)){m.inView+=dt;m.absent=0}
  else m.absent+=dt
 }
 if(!g.cd)attack(g);
 advanceMotion(g,g.x-wasX,g.z-wasZ,dt);
 if(journeyState)showForm(g);
 extras(g);
 if(journeyState&&finishField(g,journeyState))return;
 for(let m of g.mobs){
  if(m.hp<=0)continue;
  if(journeyState&&m.boss){moveLord(g,m,dt);continue}
  m.hit=max(0,m.hit-dt);m.chill=max(0,m.chill-dt);m.ring=max(0,m.ring-dt);
  if(m.frozen>g.t)continue;
  let a=m.dir=atan2(g.x-m.x,g.z-m.z),d=dist(m,g);
  let sp=(SPEED[m.k]+(journeyState?min(2.88,journeyState.stage*.225):min(3.2,g.t*.009)))*(m.chill?.58-.065*(g.learn.moon||0):1);
  if(journeyState)sp*=1-relicStats.凝霜晶减速百分比/100*journeyState.bag[6];
  if(m.native>=0){
   // Drift around the pack at range, converge on the true target up close.
   const type=wildlife[m.native],beat=sin(g.t*type.rate+m.phase);
   sp*=type.speed+type.pulse*beat;
   const arc=type.turn*clamp((d-1.3)*.38,0,1);
   a+=arc*(type.flank?(cos(m.phase)>0?1:-1):beat);
   m.dir=a
  }
  if(m.elite)sp=m.idol?0:sp*(m.captain?1.18:1.5);
  if(m.k===2||m.boss||m.elite){
   if(m.k===2&&d<(journeyState?3.25:6))sp=0;
   if(!journeyState||journeyState.phase!=='field'||m.absent===0)m.cast-=dt;
   else m.cast=max(.8,m.cast);
   if(m.cast<.8){
    if(m.boss)sp=0;
    if(m.cast<=0){
     if(m.boss){
      for(let i=0;i<14;i++)shoot(g,a+i*TAU/14,17,'#fe2443',5.4,.25,2.9,true,m);
      effect(g,'wave',m.x,m.z,3.5,'#ff234c',.38);if(d<3.5)hurt(g,28)
     }else if(m.elite){
      for(let i=-2;i<=2;i++)shoot(g,a+.29*i,13,'#ff1559',5,.22,2.6,true,m)
     }else shoot(g,a,BALANCE.小怪.灯使飞弹伤害,'#ff1559',5,.22,2.6,true,m);
     m.cast=m.boss?3.3:m.elite?(m.captain?3.8:2.38):BALANCE.小怪.灯使出招间隔秒;
    }
   }
  }
  if(!m.idol&&(d>21||m.absent>2.1&&d>10)){
   const b=random()*TAU;
   if(journeyState&&journeyState.phase==='field'){
    positionWave(g,m,b,1);
    m.inView=m.absent=m.kx=m.kz=0;m.cast=max(1,m.cast)
   }else{m.x=g.x+sin(b)*13;m.z=g.z+cos(b)*13}
   continue
  }
  if(d<(m.boss?1.22:.69)){hurt(g,m.boss?24:journeyState?(m.elite?16:BALANCE.小怪.近身基础伤害)+journeyState.stage:11+floor(g.t/45));sp=0}
  m.x+=(sin(a)*sp+m.kx)*dt;m.z+=(cos(a)*sp+m.kz)*dt;
  m.kx*=.86;m.kz*=.86;
 }
 // Soft spacing keeps the pack readable, without blocking the player's dash.
 for(let i=0;i<g.mobs.length;i++){
  let m=g.mobs[i];for(let j=0;j<i;j++){
   let o=g.mobs[j];if(journeyState&&(m.boss||o.boss||m.idol||o.idol))continue;
   let dx=m.x-o.x,dz=m.z-o.z,r=m.boss||o.boss?1.25:.69;
   if(abs(dx)>r||abs(dz)>r)continue;
   let d=sqrt(dx*dx+dz*dz);if(d>=r||d===0)continue;
   let f=(r-d)*.19/d;m.x+=dx*f;m.z+=dz*f;o.x-=dx*f;o.z-=dz*f
  }
 }
 for(let s of g.shots){
  s.life-=dt;
  if(s.returning){
   if(s.reach?s.remaining>0:s.life>.78)s.a+=dt*1.3;
   else{
    if(!s.back){s.back=true;s.serial=++g.shotId}
    s.a=atan2(g.x-s.x,g.z-s.z);s.v=12;if(dist(s,g)<.34)s.life=0
   }
  }
  // Limit travel and damage separately so collision width cannot extend range.
  let travel=s.v*dt;
  if(s.reach&&!s.back){
   travel=min(s.remaining,travel);s.remaining=max(0,s.remaining-travel);
   if(!s.remaining&&!s.returning)s.life=0
  }
  s.x+=sin(s.a)*travel;s.z+=cos(s.a)*travel;
  if(s.bad){if(dist(s,g)<.57){hurt(g,s.d);s.life=0}continue}
  // The slot stays fixed while the serial changes on reuse or a boomerang turn.
  for(let i=0;i<g.mobs.length;i++){
   const m=g.mobs[i],r=s.size+(m.boss?.92:.38),dx=s.x-m.x;
   if(abs(dx)>=r||m.hp<=0)continue;
   const dz=s.z-m.z;
   if(abs(dz)>=r||m.seen[s.slot]===s.serial||Math.hypot(dx,dz)>=r)continue;
   if(journeyState&&journeyState.phase==='field'&&!fieldHitAllowed(g,m))continue;
   if(s.reach){
    const x=m.x-(s.back?g.x:s.x0),z=m.z-(s.back?g.z:s.z0);
    if(x*x+z*z>s.reach*s.reach)continue
   }
   m.seen[s.slot]=s.serial;
   let scale=1;
   if(journeyState&&(m.boss||m.elite)){
    // A single fan of projectiles cannot multiply its full damage on a large target.
    const token=s.back?'return':s.c;
    if(m.volleyStamp[token]===s.born)scale=s.back?.17:.12;
    else m.volleyStamp[token]=s.born
   }
   damage(g,m,s.d*scale,s.c,1.5);
   if(s.arrow){s.life=0;break}
  }
 }
 for(let f of g.fx){
  f.left-=dt;
  
  if(f.k==='lotus'&&g.learn.lotus&&g.t>=f.a){
   f.a=g.t+.55;
   for(let m of g.mobs)if(dist(f,m)<1.55)damage(g,m,outerPower('lotus',g.learn.lotus),f.color)
  }
 }
 if(journeyState&&finishField(g,journeyState))return;
 for(let h of g.hits)h.time-=dt;
 const pool=g.pool;
 pool.fx.compact(g.fx,'left',0);pool.hits.compact(g.hits,'time',0);
 pool.mobs.compact(g.mobs,'hp',0);pool.shots.compact(g.shots,'life',0);
 let keep=0;
 for(let i=0;i<g.drops.length;i++){
  const p=g.drops[i],d=dist(p,g);
  if(d<.64){g.xp+=p.n;pool.drops.put(p);continue}
  if(d>=40){pool.drops.put(p);continue}
  if(d<playerStats.青玉吸取距离||p.pull||g.t<12||g.flash){p.pull=true;let f=min(1,dt*13/d);p.x+=(g.x-p.x)*f;p.z+=(g.z-p.z)*f}
  g.drops[keep++]=p
 }
 g.drops.length=keep;
 if(journeyState&&journeyState.phase!=='field')return;
 if(journeyState&&g.t<journeyState.studyAt)return;
 if(g.xp>=g.need){g.xp-=g.need;g.lv++;g.need=journeyState?floor(growth.后续基础青玉+g.lv*growth.每境系数+g.lv*g.lv*growth.境界平方系数):floor(6+g.lv*3+g.lv*g.lv*.12);g.pending.push('破境悟道')}
 if(g.pending.length&&g.hp>0&&(!g.nova||g.t-g.nova.t>.49)){
  offers(g,g.pending.shift());if(journeyState)journeyState.studyAt=g.t+growth.选功间隔秒;
 }
}

// Active techniques belong to this run. The two slots remember their own recovery,
// even when a learned technique is moved to the other hand.
const techStats=BALANCE.奇招,sealStats=BALANCE.招印;
const techniques=[
 {name:'归墟',color:'#30efe2',tag:'聚敌',brief:'潮眼牵引四周敌人',desc:'近敌处卷起 4 丈潮眼，牵引小怪并造成伤害。首领与精英只受伤。',chain:'潮眼扩大到 5.5 丈，卷入者减速',pair:'palm',bond:'震荡威力提升 40%'},
 {name:'惊雷',color:'#c597ff',tag:'连锁',brief:'雷光跳击五名敌人',desc:'雷光从最近的敌人开始，在相邻目标间传导，优先打击不同敌人。',chain:'多跳四人，首击引爆雷池',pair:'bolt',bond:'首击追加一道落雷'},
 {name:'凝霜',color:'#7fdcff',tag:'控场',brief:'冰封周围小怪',desc:'霜气覆盖身边 4.8 丈。小怪冻结 '+techStats.凝霜.冻结秒+' 秒，首领与精英只受伤。',chain:'冻结 '+techStats.凝霜.连招冻结秒+' 秒，冰爆威力翻倍',pair:'moon',bond:'霜气半径扩大到 6 丈'},
 {name:'金罡',color:'#ffd668',tag:'护身',brief:'护体并震散飞弹',desc:'护体 '+techStats.金罡.护体秒+' 秒，震退近敌并清除 4 丈内的敌方飞弹。',chain:'震波扩大至 7 丈，护体 '+techStats.金罡.连招护体秒+' 秒',pair:'body',bond:'护体额外延长 0.4 秒'},
 {name:'星陨',color:'#ff8340',tag:'爆发',brief:'锁定强敌降下火雨',desc:'优先锁定 6.8 丈内的首领、精英或最近小怪，轰击其周围 2.8 丈。',chain:'燃起六朵火莲，灼击外围敌人',pair:'sun',bond:'中心爆发威力提升 35%'},
 {name:'回春',color:'#9bf79b',tag:'续航',brief:'疗伤并吸取青玉',desc:'回复 '+techStats.回春.回血百分比+'% 气血上限，聚拢场上青玉，在脚下绽放伤敌青莲。',chain:'额外恢复 '+techStats.回春.连招额外回血百分比+'% 气血，踏浪调息缩短 1 秒',pair:'lotus',bond:'莲花绽放时额外回能 10'}
];
for(const t of techniques)t.cd=techStats[t.name].冷却秒;
const seals=[
 {name:'疾风',color:'#8df4e3',brief:'本招调息缩短 '+sealStats.疾风减冷却百分比+'%',desc:'只影响此位接下来施放的招式。换招不会刷新调息。'},
 {name:'叠浪',color:'#88baff',brief:'出招时追加环形气浪',desc:'施放时在自身周围 3.6 丈追加一圈伤敌气浪。'},
 {name:'蓄势',color:'#ffb947',brief:'出招时绝招回能 '+sealStats.蓄势回能,desc:'万剑归宗回能 '+sealStats.蓄势回能+'，上限 100。'},
 {name:'化境',color:'#f78cc0',brief:'起手也能触发连招',desc:'无需前置招式即可触发本招的连招效果，也能为另一招起手。'}
];
const techniqueStarts=talents.map(t=>t.起手奇招.map(name=>techniques.findIndex(d=>d.name===name)));
// Leave at least two discoveries unseen each run so the last draw is a real choice.
const insightLevels=growth.奇招参悟境界;
function newArts(weapon){
 const hands=techniqueStarts[weapon].slice();
 return {hands,seals:[-1,-1],known:hands.slice(),until:[0,0],locks:[0,0,0,0,0,0],span:[0,0],lead:-1,limit:0,studied:0,options:null,links:0}
}
function refreshArts(o){
 const a=o.arts;
 a.until.fill(0);a.locks.fill(0);a.lead=-1;a.limit=0
}
function artWait(o,i){
 const a=o.arts;
 return max(0,max(a.until[i],a.locks[a.hands[i]])-o.t)
}
function chained(o,i){
 const a=o.arts;
 return a.seals[i]===3||a.lead===1-i&&o.t<a.limit
}
function insightOptions(o){
 const a=o.arts;
 if(a.options)return a.options;
 const moves=[],marks=[];
 for(let n=0;n<techniques.length+seals.length;n++)if(!a.known.includes(n))(n<techniques.length?moves:marks).push(n);
 const list=[];
 function take(pool){if(pool.length)list.push(pool.splice(floor(random()*pool.length),1)[0])}
 take(moves);take(marks);
 const rest=moves.concat(marks);
 while(list.length<3&&rest.length)take(rest);
 return a.options=list
}
function putArt(o,key,i,unlock=false){
 const a=o.arts,mark=key>=techniques.length,slots=mark?a.seals:a.hands,n=mark?key-techniques.length:key;
 if((i!==0&&i!==1)||!Number.isInteger(key)||key<0||key>=techniques.length+seals.length)return false;
 if(unlock){
  if(!a.options||!a.options.includes(key)||a.known.includes(key))return false;
  a.known.push(key);a.options=null
 }else if(!a.known.includes(key))return false;
 if(slots[1-i]===n)slots[1-i]=slots[i];
 slots[i]=n;a.lead=-1;a.limit=0;
 return true
}
function castArt(o,i){
 const a=o.arts,j=o.route;
 if((i!==0&&i!==1)||o.choice||o.hp<=0||artWait(o,i)>0||j&&j.phase!=='field'&&j.phase!=='duel')return false;
 const id=a.hands[i],def=techniques[id],sig=a.seals[i],link=chained(o,i),bond=!!o.learn[def.pair];
 const stats=techStats[def.name],c=def.color,power=1+techStats.每境成长百分比/100*(o.lv-1)+techStats.每层主修成长百分比/100*(o.rank-1);
 let target=nearest(o,o,6.8,undefined,true);
 if(id===4)for(let m of o.mobs)if(m.hp>0&&(m.boss||m.elite)&&dist(o,m)<6.8&&(j?.phase!=='field'||onStage(o,m))){target=m;break}
 if((id===0||id===1||id===4)&&!target)return false;
 const origin=id===0||id===4?target:o;
 a.span[i]=def.cd*(sig===0?1-sealStats.疾风减冷却百分比/100:1);
 a.until[i]=a.locks[id]=o.t+a.span[i];
 if(link)a.links++;
 a.lead=i;a.limit=o.t+techStats.连招窗口秒;
 o.shake=max(o.shake,link?.166:.082);
 sound(['fan','pulse','pluck','heavy','cleave','evade'][id]);
 if(link)sound('break');
 const seal=(r)=>effect(o,'seal',origin.x,origin.z,r,c,.64,id,Number(link));
 if(id===0){
  const r=link?5.5:4;seal(r);
  for(let m of o.mobs)if(m.hp>0&&dist(target,m)<=r){
   damage(o,m,(m.boss||m.elite?stats.强敌威力:stats.威力)*power*(bond?1.4:1),c);
   if(!m.boss&&!m.elite){
    const speed=6.5;
    m.kx=(target.x-m.x)*speed;m.kz=(target.z-m.z)*speed;
    if(link)m.chill=max(2.3,m.chill)
   }
  }
 }else if(id===1){
  seal(2.36);
  lightning(o,o,link?9:5,stats.威力*power,c,true);
  if(link)wave(o,target,2.64,stats.雷池威力*power,c,0);
  if(bond){
   effect(o,'fall',target.x,target.z,3.5,c,.38);
   damage(o,target,48*power,c)
  }
 }else if(id===2){
  const r=bond?6:4.8;seal(r);
  for(let m of o.mobs)if(m.hp>0&&dist(o,m)<=r){
   damage(o,m,(link?2:1)*stats.威力*power,c);
   if(!m.elite&&!m.boss){m.frozen=o.t+(link?stats.连招冻结秒:stats.冻结秒);m.chill=max(m.chill,link?stats.连招冻结秒:stats.冻结秒)}
  }
 }else if(id===3){
  const r=link?7:4;seal(r);o.safe=max(o.safe,(link?stats.连招护体秒:stats.护体秒)+(bond?.4:0));
  for(let s of o.shots)if(s.bad&&dist(o,s)<=r)s.life=0;
  o.pool.shots.compact(o.shots,'life',0);
  wave(o,o,r,stats.威力*power,c,14)
 }else if(id===4){
  seal(2.8);effect(o,'fall',target.x,target.z,4.6,c,.49);
  wave(o,target,2.8,stats.威力*power*(bond?1.35:1),c,2);
  if(link){
   for(let k=0;k<6;k++)effect(o,'fall',target.x+3.46*sin(k*TAU/6),target.z+3.46*cos(k*TAU/6),2.1,c,.48);
   for(let m of o.mobs)if(m.hp>0&&dist(target,m)>2.8&&dist(target,m)<5.6)damage(o,m,stats.火莲威力*power,c)
  }
 }else{
  seal(3.6);o.hp=min(o.maxHp,o.hp+Math.ceil(o.maxHp*((stats.回血百分比+(link?stats.连招额外回血百分比:0))/100)));
  for(let d of o.drops)d.pull=true;
  if(link)o.dash=max(0,o.dash-1);
  if(bond)o.charge=min(100,o.charge+10);
  wave(o,o,3.6,stats.威力*power,c,2)
 }
 if(sig===1)wave(o,o,3.6,sealStats.叠浪威力*power,seals[1].color,3);
 if(sig===2)o.charge=min(100,o.charge+sealStats.蓄势回能);
 return true
}
