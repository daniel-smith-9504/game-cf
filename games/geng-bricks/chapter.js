'use strict';
let layoutSeed=2027,run,elite,manual=false,held=false,finishTime=0;
const paths=['普通灵珠','钉返球','回影球'],parts=['齿钉','弹簧','裂珠','回钩'],lamps=['平安','如意','迎春'];
const formations=[
 [[2,0,0],[4,2,0,2,2],[3,5,0,1,2],[1,1,1],[0,4,0,1,2]],
 [[7,0,0,3,1],[1,1,1],[2,2,1],[6,5,0,1,3],[3,4,0,1,2]],
 [[0,0,0,1,2],[5,1,0,1,2],[2,2,0],[4,4,0,2,2],[1,3,1]],
 [[3,1,0,1,2],[7,2,0,2,1],[2,4,0],[5,4,1,1,2],[1,2,1]],
 [[6,0,0,1,3],[0,1,1,1,2],[3,4,1,1,2],[5,5,0,1,2],[7,1,0,3,1]],
 [[4,0,0,2,2],[2,2,0],[5,3,0,1,2],[1,4,0],[3,5,0,1,2]]
];
function resetChapter(){
 run={lost:[],lit:[false,false,false],bag:[],drops:[],skill:0,uses:0,chain:0,record:0,hits:0,
  shards:[],notes:[],win:false,grace:0,banked:0,earned:0,offerAt:0};
 resetArts();elite=null;finishTime=0;held=false;
 prepareStage();
 for(let id of ['again','other','one','two','auto','resume','skip'])$(id).hidden=true;
 $('pause').hidden=false;
}
function notice(text,color=gold){
 run.notes.push({text,color,until:tick+220});run.notes=run.notes.slice(-2)
}
function assignLoot(group,s){
 const lamp=[1,Math.floor(wave.length/3),Math.floor(wave.length*2/3)].indexOf(index);
 if(lamp>=0)(group.find(e=>e.kind===2)||group[0]).lamp=lamp;
 if(stage>=9&&(index===4||index===8)){group[0].part=index===4?0:2;group[group.length-1].part=index===4?1:3}
}
function collect(e){
 if(e.part!=null){
  run.drops.push({x:e.x,y:e.y,id:e.part,start:tick});log('drop'+e.part,e.x,e.y);delete e.part
 }
 if(e.lamp!=null){
  let i=e.lamp;delete e.lamp;
  if(!run.lit[i]){run.lit[i]=true;heal('点亮'+lamps[i]+'灯');notice(lamps[i]+'灯亮了 · '+run.lit.filter(Boolean).length+'/3');tone(770,390,.5);log('lamp'+i,e.x,e.y)}
 }
}
function heal(source='回血',amount=1){
 if(life<=0||life>=3)return;
 const gained=min(3-life,amount);
 life+=gained;vitalEvent('heal',gained,source)
}
function chapterTick(){
 for(const item of run.drops)if(tick-item.start===66){
  run.bag.push(item.id);notice('拾得 · '+parts[item.id],mint);tone(450,890)
 }
 run.drops=run.drops.filter(d=>tick-d.start<66);
 for(let e of enemies)if(e.state==='shell'&&e.part!=null&&e.age>=6){
  collect(e);burst(e.x,e.y,gold,9);e.state='pop';e.age=0
 }
 run.fx=run.fx.filter(f=>tick-f.t<34);
 if(stage===10&&elite&&run.bossPicks<2&&elite.hp<=elite.maxHp*(2-run.bossPicks)/3){
  run.bossPicks++;deal();return
 }
 if(stage>=2&&index>=1+Math.floor(run.lv*(wave.length-2)/stageCaps[stage])&&tick>=run.offerAt&&run.lv<stageCaps[stage]&&run.xp>=thresholds[run.lv]&&!elite&&tick>=240){deal();return}
 if(!run.skill&&stage>=9&&run.bag.length===4&&tick>=45){
  clearInput();mode='choose';$('one').hidden=$('two').hidden=false;$('pause').hidden=true;
  log('offer',P.x,P.y);return
 }
 campaignTick()
}
function choose(id){
 if(mode!=='choose'||![1,2].includes(id)||run.bag.length!==4)return;
 run.skill=id;run.bag=[];$('one').hidden=$('two').hidden=true;$('pause').hidden=false;
 clearInput();last=performance.now();acc=0;mode='run';cue('fuse');log(paths[id],P.x,P.y);
 notice(id===1?'钉返 · 回到金线接球':'回影 · 离开旧位再分裂');
}
function prime(b,catching){
 const strong=catching&&b.pinReturn;
 Object.assign(b,{homeX:P.x,homeY:P.y-20,pin:0,used:false,returning:false,pinReturn:false,strong,skill:b===balls[0]?run.skill:0});
 if(strong){b.x=run.ray.x;b.vx=0;b.vy=-520;b.used=true;trigger(b)}
 if(catching){
  run.record=max(run.record,++run.chain);
  if(run.perks.twin&&!strong)run.shards.push({x:b.x,y:b.y,child:true,vx:b.vx>0?-215:215,vy:-474,life:.91,path:[],live:true});
  const goal=run.perks.remedy?8:12;
  if(++run.banked>=goal){
   run.banked=0;
   if(stage!==10||run.tideBonus>tick)heal('接返'+goal+'次')
  }
 }
}
function trigger(b){
 run.uses++;log('trigger'+b.skill,b.x,b.y);burst(b.x,b.y,b.skill===1?gold:mint,15,0,-65);tone(880,1350)
}
function split(b){
 if(abs(P.x-b.homeX)<60)return;
 for(let d of [-1,1])run.shards.push({x:b.x,y:b.y,vx:d*310,vy:-417,life:.85,path:[],live:true,child:true});
 trigger(b)
}
function magicBounce(b,hit){
 if(b.child){if(typeof hit!=='string')b.live=false;return !b.live}
 if(b.returning){b.returning=false;return false}
 if(b.used)return false;
 if(b.skill===1&&typeof hit==='object'&&hit.wasArmor){
  b.used=true;b.pin=96;b.vx=b.vy=0;log('pin',b.x,b.y);return true
 }
 if(b.skill===2&&b.vy>0&&b.y<b.homeY-24){
  let dx=b.homeX-b.x,dy=b.homeY-b.y,k=520/hypot(dx,dy);
  b.vx=dx*k;b.vy=dy*k;b.used=b.returning=true;log('return',b.x,b.y)
 }
 return false
}
function updateBall(b){
 if(b.pin>0){
  if(!--b.pin){b.pinReturn=abs(P.x-b.x)<=26&&P.y>b.y;
   if(b.pinReturn){
    burst(b.x,b.y,gold,9);run.ray={x:b.x,y:b.y,py:P.y,at:tick};
    launch(b,true)
   }else{b.vy=520;b.vx=0}}
  return
 }
 fly(b)
}
function startElite(){
 cue('boss');
 for(let e of enemies)if(e.lamp!=null)run.lost.push(e.lamp);
 enemies=[];elite={id:encounter(),kind:2,cols:2,rows:2,hw:46,hh:46,x:180,y:178,age:1,flash:0,state:'shell',boss:true,
  phase:'push',clock:0,round:0,hp:27,maxHp:27,speed:0,hitAt:-100,ram:false};
 enemies.push(elite);if(stage!==3){beginSpecial();return}elite.hp=elite.maxHp=25;setPhase('push');notice('守关 · 草地牛  /  拆侧墙，攻背甲')
}
function setPhase(phase){
 const a=elite;a.phase=phase;a.clock=0;a.x0=a.x;a.y0=a.y;a.ram=false;log(phase,a.x,a.y);
 if(phase==='push'){
  a.follow=false;a.round++;a.x=180;a.y=177+min(54,(a.round-1)*12);
  for(let d of [-1,1])enemies.push(setRank({id:5,kind:2,x:62+118*(d+1),y:a.y+76,
   hw:22,hh:46,cols:1,rows:2,hp:3,state:'shell',age:1,flash:0,speed:0,guard:d},a.round>1?3:2))
 }
 if(phase==='aim'){
  for(let e of enemies)if(e.guard){collect(e);e.dead=true;burst(e.x,e.y,gold,8)}
  a.tx=clamp(P.x,78,282);a.ty=542
 }
 if(phase==='open'){tone(95,40,.31,'triangle');burst(a.x,a.y,gold,23);notice('背甲已开 · 连续反弹',mint)}
}
function advanceElite(){
 let a=elite,t=a.clock+=dt;
 if(a.phase==='push'){
  let u=min(1,t/7);
  a.y=177+min(54,(a.round-1)*12)+95*u;
  for(let e of enemies)if(e.guard){e.x=180+e.guard*(118-81*u);e.y=a.y+103}
  if(t>=(a.hp<=12?4.3:5.7)||t>3.8&&!enemies.some(e=>e.guard))setPhase('aim')
 }else if(a.phase==='aim'){
  if(t>=.94){tone(114,37,.62,'triangle');setPhase('roll')}
 }else if(a.phase==='roll'){
  let u=min(1,t/1.07);a.x=a.x0+(a.tx-a.x0)*u;a.y=a.y0+(a.ty-a.y0)*u;
  if(!a.ram&&hypot(P.x-a.x,P.y-a.y)<53){hurt(a,'冲撞');a.ram=true}
  if(u===1)setPhase('open')
 }else if(a.phase==='open'){
  a.y=542-210*min(1,t/1.75);
  if(t>=3.85){if(a.hp<=12&&!a.follow){a.follow=true;setPhase('aim')}else setPhase('retreat')}
 }else if(a.phase==='retreat'){
  a.y=a.y0-(a.y0-209)*min(1,t/1.25);a.x=a.x0+(180-a.x0)*min(1,t/1.25);
  if(t>=1.25)setPhase(a.round>=8?'last':'push')
 }else if(a.phase==='last'){
  a.y=209+max(0,t-2)*46;
  if(a.y+46>=610){lastHit='中路 · 草地牛冲破水关';life=0}
 }
}
function strikeElite(a,b,nx,ny){
 if(stage===10&&a.hp<=a.maxHp/2&&!run.crossed){
  tone(180,100,.08);b.strong=false;return
 }
 const exposed=['open','last','expose'].includes(a.phase)||stage===6||(stage===10&&(a.phase==='tell'||run.tideBonus>tick));
 const side=(a.phase==='push'||stage===9)&&(ny<-.5||abs(nx)>.65);
 if((exposed||side||b.strong)&&tick-a.hitAt>=26){
  a.hitAt=tick;a.hp=max(0,a.hp-(b.strong?3:stage===10&&a.phase==='expose'?2:1));a.flash=.15;burst(b.x,b.y,gold,10);tone(290,62,.16);
  log('armor',a.hp,tick)
 }else tone(240,180,.08,'triangle');
 b.strong=false
}
function finish(won){
 if(mode!=='run')return;
 if(won){
  enemies=[];run.shards=[];run.ray=null;bits=[];
  for(let b of balls)b.live=false;
  ic.clearRect(0,0,360,640)
 }
 clearInput();run.win=won;mode=won?'festival':'end';finishTime=0;
 if(won){recordGate();book.clear=true}
 const best=book.best||{};
 if(won){best.time=min(best.time||Infinity,tick);best.paths=(best.paths||0)|run.skill;best.clean=best.clean||run.hits===0}
 best.streak=max(best.streak||0,run.record);run.best=book.best=best;saveBook();
 $('pause').hidden=true;
 if(won){cue('win');$('skip').hidden=false;tone(385,360,2);tone(773,739,1.4);tone(106,89,1.6)}
 else {cue('fail');showResults()}
}
function showResults(){
 mode='end';switchScreen();$('again').textContent=run.win?'再战大肥鱼':'重试本关';$('other').textContent='查看关卡';$('skip').hidden=true;$('again').hidden=$('other').hidden=false
}
