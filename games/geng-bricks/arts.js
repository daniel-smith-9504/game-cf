'use strict';
const schools=[
 ['沧浪水球','#72f6eb','击中减速，再击冻裂'],
 ['赤焰火球','#ff9956','爆炸灼伤相邻砖块'],
 ['飞剑球','#c6b2ff','穿出飞剑追击后排'],
 ['水剑','#64e4ff','剑气贯穿，沿途减速冻裂'],
 ['火剑','#ff8242','剑气贯穿，沿途引爆邻甲']
];
const armorColors=['','#d2ebe5','#ffbf48','#ea92ff'];
const thresholds=[7,18,32,49,72,97,125,151,179,207,235,265];
const arts={
 might:['破甲诀','主球每次命中额外削甲 1',2],
 dash:['踏风步','移动速度提高 16%',2],
 reach:['揽月手','接球半径增加 8',2],
 guard:['金钟罩','立即获得一层抵伤护盾',3],
 rapid:['连珠诀','常规发球间隔缩短 15%',2],
 bank:['借势','撞侧墙后下次命中额外削甲 2',1],
 twin:['双生珠','接返时额外射出一颗小灵珠',1],
 remedy:['回春','立即修复两格，并提高修复频率',1],
 snow:['寒潮','减速延长 1 秒，冻裂伤害加 1',2],
 ember:['燎原','爆炸半径增加 24，溅射加 1',2],
 edge:['万剑','额外一把飞剑，剑伤加 1',2]
};
const spec=['snow','ember','edge'];
function resetArts(){
 Object.assign(run,{school:0,slots:[0,0,0],cursor:0,lv:0,perks:{},xp:0,shield:0,fx:[],choices:[],roll:layoutSeed,proc:0});
 $('picks').hidden=true;
}
function rankOf(e,i){
 const n=(layoutSeed*13+index*11+i*7)%10;
 return stage===1?1:n<Math.floor((stage+1)/3)?3:n<4+Math.floor(stage/3)?2:1
}
function setRank(e,r){
 e.rank=r;e.hp=e.maxHp=r*2;e.slow=0;e.rate=1+(r-1)*.16;
 return e
}
function ballName(id){return ['水球','火球','飞剑','水剑','火剑'][id]}
function loadout(){return run.slots.map(ballName).join(' · ')}
function learned(s){return run.slots.includes(s)||run.slots.includes(s+3)}
function cardInfo(id){
 if(id.startsWith('add')){
  const s=+id[3];return ['加入'+schools[s][0],schools[s][2]+' · 替换重复球',s]
 }
 if(id.startsWith('mix')){
  const s=+id[3];return ['合成'+ballName(s+3),schools[s+3][2],s+3]
 }
 return [arts[id][0],arts[id][1],spec.indexOf(id)]
}
function deal(){
 const picks=[];
 for(let i=0;i<3;i++)if(stage>=[1,4,5][i]&&!learned(i))picks.push('add'+i);
 if(learned(2))for(let i of [0,1])if(stage>=7+i&&run.slots.includes(i)&&!run.slots.includes(i+3))picks.push('mix'+i);
 const deck=Object.keys(arts).filter(id=>(!spec.includes(id)||learned(spec.indexOf(id)))&&(run.perks[id]||0)<arts[id][2]);
 function roll(n){run.roll=run.roll*16807%2147483647;return run.roll%n}
 const focus=deck.filter(id=>spec.includes(id));
 if(focus.length&&picks.length<2){
  const id=focus[roll(focus.length)];picks.push(id);deck.splice(deck.indexOf(id),1)
 }
 while(picks.length<3)picks.push(deck.splice(roll(deck.length),1)[0]);
 run.choices=picks;openPicks('level')
}
function setInk(i){
 river.light=[[12,240,212],[255,129,38],[187,154,255]][i];
 river.dark=[[8,91,138],[196,43,16],[64,66,190]][i];
 river.deep=[[7,34,74],[93,21,10],[35,20,116]][i]
}
function inkType(b){return (b.element??run.school)===(learned(0)?0:run.school)}
function equip(id){
 const s=+id[3],mix=id.startsWith('mix');
 const slot=mix?run.slots.indexOf(s):run.slots.findIndex((v,i,a)=>a.indexOf(v)!==i||a.includes(v+3));
 if(slot<0||mix&&!learned(2))throw Error('invalid recipe');
 const type=mix?s+3:s;
 run.slots[slot]=type;balls[slot].element=type;
 if(learned(0))setInk(0);
 log(mix?'forge':'equip',slot,type);
 if(mix)tone(s?260:820,s?76:1670,.35,'triangle')
}
function openPicks(state){
 mode=state;clearInput();$('picks').hidden=false;$('pause').hidden=true;
 [...$('picks').children].forEach((el,i)=>{
  const card=state==='school'?schools[i]:cardInfo(run.choices[i]);
  el.setAttribute('aria-label',card[0])
 })
}
function take(i){
 if(!['level','school'].includes(mode)||i<0||i>2)return;
 if(mode==='school'){if(i!==0)return;run.school=i;run.slots.fill(i);balls.forEach(b=>b.element=i);
  if(i!==0)setInk(i);
  log('school',i,0)}
 else{
  const id=run.choices[i];
  if(!arts[id])equip(id);else run.perks[id]=(run.perks[id]||0)+1;
  if(id==='guard')run.shield++;
  if(id==='remedy')heal('回春',2)
  run.lv++;run.offerAt=tick+720;log(id,run.lv,0);notice(cardInfo(id)[0]+' · '+loadout())
 }
 $('picks').hidden=true;$('pause').hidden=false;
 clearInput();mode='run';acc=0;last=performance.now();cue('upgrade')
}
function breakArmor(e,x,y,nx,ny){
 collect(e);if(e.guard)e.dead=true;
 log(types[e.id],e.x,e.y);stats.break++;run.xp+=e.rank;
 e.state='pop';e.age=0;e.speed=0;if(e.captain){e.dead=true;defeat(e)}
 burst(e.x,e.y,gold,15+3*e.rank,nx*60,ny*50);cue('break');log('break',x,y)
}
function chip(e,dmg,x,y,nx=0,ny=0){
 if(e.dead||e.state!=='shell'||e.boss)return;
 e.hp=max(0,e.hp-dmg);e.flash=.12;log('shell',x,y);
 if(!e.hp)breakArmor(e,x,y,nx,ny);
 else burst(x,y,white,5,nx*50,ny*50)
}
function echoSword(x,y,vx,vy,power){
 const scale=540/(hypot(vx,vy)||1);
 run.shards.push({x,y,vx:vx*scale,vy:vy*scale,child:true,blade:true,power,life:.78,live:true,path:[]})
}
function strike(e,b,nx,ny){
 const p=run.perks,type=b.element??run.school,s=type>=3?type-3:type,x=b.x,y=b.y;
 let damage=b.child?(b.power||1):(b.strong?4:abs(nx)>.65?3:1)+(p.might||0)+(b.bank&&p.bank?2:0);
 b.bank=b.strong=false;
 if(!b.child||b.element>=3){
  if(s===0&&stage>=2){
   if(e.slow>tick){damage+=1+(p.snow||0);run.proc++}
   e.slow=tick+165+(p.snow||0)*120;
   run.fx.push({s,x,y,t:tick,r:24});cue('water')
  }else if(s===1){
   const r=64+24*(p.ember||0);
   run.fx.push({s,x,y,t:tick,r});cue('fire');
   for(let other of enemies){
    if(other===e||other.boss||other.dead||other.state!=='shell')continue;
    const dx=max(0,abs(other.x-x)-other.hw),dy=max(0,abs(other.y-y)-other.hh);
    if(hypot(dx,dy)<=r){chip(other,1+(p.ember||0),other.x,other.y);run.proc++}
   }
  }
  if(!b.child&&type>=2){
   const num=1+(p.edge||0);
   for(let j=0;j<num;j++){
    const a=(j-(num-1)/2)*.47;
    echoSword(x,y,-nx*cos(a)+ny*sin(a),-ny*cos(a)-nx*sin(a),1+(p.edge||0));
    const blade=run.shards[run.shards.length-1];blade.ignore=e;
    blade.element=type;blade.pierce=type>=3?2:0;blade.passed=[]
   }
   cue('blade')
  }
 }
 chip(e,damage,x,y,nx,ny)
}
function drawSword(x,y,a,k=1,type=2){
 c.save();c.translate(x,y);c.rotate(a);c.scale(k,k);
 line(type===3?'#005878':type===4?'#b52907':'#513679',6,[-10,0],[9,0]);line(schools[type][1],4,[-8,0],[9,0]);
 line(white,1.8,[-6,-1],[14,0]);line(gold,2,[-6,-5],[-6,5]);line('#ffa057',2,[-12,0],[-7,0]);c.restore()
}
function crest(s,x,y,scale=1){
 if(scale!==1){c.save();c.translate(x,y);c.scale(scale,scale);crest(s,0,0);c.restore();return}
 if(s>=2){
  if(s>2)crest(s-3,x-3,y+2);
  drawSword(x,y,-.83,1.65,s);return
 }
 const col=schools[s][1];
 c.save();c.translate(x,y);c.shadowColor=col;c.shadowBlur=12;
 c.beginPath();c.moveTo(0,-17);c.bezierCurveTo(2,-10,18,1,8,10);c.bezierCurveTo(-4,20,-20,9,-7,-6);c.quadraticCurveTo(-6,1,0,-17);
 c.fillStyle=col;c.fill();oval(-1,5,5,6,s?'#ffed9b':white);c.restore()
}
function drawPicks(){
 const first=mode==='school';
 overlay(62,521);
 txt(first?'入 关 选 术':elite&&stage===10?'破 潮 强 化  '+run.bossPicks+'/2':'灵 力 突 破',180,98,16,gold);
 txt(first?'选一颗起始灵珠':loadout(),180,139,20,white);
 for(let i=0;i<3;i++){
  const y=165+i*112,id=run.choices[i];
  let [name,desc,icon]=first?[schools[i][0],schools[i][2],i]:cardInfo(id);
  const accent=icon<0?i:icon%3,color=schools[icon<0?i:icon][1];
  const wash=c.createLinearGradient(36,y,320,y+55);
  wash.addColorStop(0,['#10685e','#71341f','#48366e'][accent]);wash.addColorStop(1,'#0c232c');
  seal(36,y,288,96,wash,color,12);
  oval(69,y+47,24,24,'#03151d6b',color,.8);
  line(color,1,[99,y+45],[194,y+45]);
  if(icon>=0)crest(icon,67,y+46);
  else{oval(67,y+46,17,17,dark,color);txt(name[0],67,y+52,17,color)}
  if(!first&&run.perks[id])name+=' · '+(run.perks[id]+1)+'重';
  const mix=!first&&id.startsWith('mix');
  txt(name,98,y+(mix?27:36),17,color,'left');
  if(mix)txt(ballName(icon-3)+' ＋ 飞剑球  ·  保留飞剑球',98,y+51,12,gold,'left');
  txt(desc,98,y+(mix?76:65),12,white,'left');
  txt('0'+(i+1),302,y+27,12,paper)
 }
 txt(first?'先装满三槽，升级可加入其他球种':'第 '+(run.lv+1)+' 阶  ·  点选或按 1 / 2 / 3',180,539,13,paper)
}
function drawRanks(time){
 for(let fx of run.fx){
  const u=(tick-fx.t)/34;
  if(u>=1)continue;
  const r=fx.r*sqrt(u);c.globalAlpha=(1-u)*.9;
  oval(fx.x,fx.y,r,r,fx.s?'#ff70213d':null,schools[fx.s][1],3);
  if(fx.s&&level)for(let j=0;j<12;j++)line(gold,1.6,[fx.x+r*cos(j*2.4),fx.y+r*sin(j*2.4)],[fx.x+r*.7*cos(j*2.4),fx.y+r*.7*sin(j*2.4)]);
  c.globalAlpha=1
 }
 for(let e of enemies){
  if(e.state!=='shell'||e.boss)continue;
  const n=e.rank,color=armorColors[n],x=e.x,y=e.y,w=e.hw,h=e.hh;
  c.save();c.lineWidth=n===3?2:1;c.strokeStyle=e.flash>0?white:color;
  c.beginPath();c.roundRect(x-w,y-h,w*2,h*2,5);c.stroke();
  if(n>1){
   const phase=time*(n===2?3:6)+e.x;
   for(let j=0;j<(n===2?2:4);j++){
    let a=phase+j*PI/2*(n===2?2:1),k=1/max(abs(cos(a)),abs(sin(a)));
    let px=x+(w-1)*k*cos(a),py=y+(h-1)*k*sin(a);
    if(level){
      c.shadowColor=color;c.shadowBlur=8;oval(px,py,2.3,2.3,white);
      if(n===3)for(let j=1;j<=3;j++){
        let q=a-.1*j,r=1/max(abs(cos(q)),abs(sin(q)));
        oval(x+(w-1)*r*cos(q),y+(h-1)*r*sin(q),2-.35*j,2-.35*j,color)
      }
    }
   }
  }
  c.restore();
  if(e.slow>tick){line(mint,3,[x-w+4,y-h+3],[x+w-4,y-h+3]);txt('冰',x,y-h+13,11,mint)}
  let by=y+h-4;
  seal(x-19,by-8,38,16,'#07161cf5',color,5);
  for(let j=0;j<n;j++){
   let xx=x-10+(j-(n-1)/2)*4.5;
   line(color,2,[xx-1,by+3],[xx+1,by-3])
  }
  txt(String(e.hp),x+7,by+5,14,e.flash>0?white:color)
 }
}
