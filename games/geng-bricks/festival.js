'use strict';
const silk='#122e31',paper='#ffebbd',brass='#bf9355';
function clockText(t){
 return String(Math.floor(t/60)).padStart(2,'0')+':'+String(Math.floor(t%60)).padStart(2,'0')
}
function seal(x,y,w,h,fill=silk,border=brass,r=10){
 rect(x,y,w,h,fill,r);c.strokeStyle=border;c.lineWidth=1;c.stroke()
}
function label(s,x,y,size,color=paper){
 c.save();c.shadowColor='#020b0e';c.shadowBlur=7;txt(s,x,y,size,color);c.restore()
}
function lantern(x,y,on,k=1){
 c.save();c.translate(x,y);c.scale(k,k);
 if(on){
 const glow=c.createRadialGradient(0,0,1,0,0,32);
 glow.addColorStop(0,'#ff8c23ad');glow.addColorStop(1,'#ff8c2300');oval(0,0,32,32,glow)
 }
 line(brass,1,[0,-16],[0,19]);line(on?'#ff552c':'#745e52',2,[0,15],[0,22]);
 oval(0,0,10,11,on?'#b22817':'#323934',brass);
 oval(0,0,7,11,on?'#ff622a':'#523e33');
 oval(0,0,3.8,10,on?'#ffcc57':'#64503e');
 for(let s of [-1,1])rect(-5,s*10-1,10,2.5,on?gold:brass,1);
 c.restore()
}
function drawTactics(){
 if(run.win)return;
 for(let e of enemies){
  if(e.lamp!=null)lantern(e.x+e.hw-7,e.y-e.hh+8,true,.8);
  if(e.part!=null){seal(e.x-18,e.y-8,36,17,'#132328ed');txt(parts[e.part],e.x,e.y+5,12,gold)}
 }
 for(let d of run.drops){
  let u=(tick-d.start)/66;
  let x=d.x+(180-d.x)*u,y=d.y+(592-d.y)*u-40*sin(PI*u);
  oval(x,y,14,14,dark,gold);txt(parts[d.id],x,y+4,11,gold)
 }
 if(elite){
  bossArt();
  let a=elite;
  if(a.phase!=='roll'&&stage===3){
   let x=a.x,y=a.y-47;
   c.beginPath();c.moveTo(x-19,y);c.lineTo(x-21,y-13);c.lineTo(x-10,y-6);
   c.lineTo(x,y-19);c.lineTo(x+10,y-6);c.lineTo(x+21,y-13);c.lineTo(x+19,y);c.closePath();
   c.fillStyle='#bd6231';c.fill();c.strokeStyle=gold;c.lineWidth=2;c.stroke();
   oval(x,y-7,4,4,mint,dark)
  }
  if(a.phase==='aim'||a.phase==='roll'||a.phase==='open'){
   const u=min(1,a.clock*2);
   if(a.phase==='aim')for(let side of [-1,1]){
    c.save();c.globalAlpha=1-u;c.translate(a.x+side*(23+80*u),a.y+45*u*u);
    c.rotate(side*u);seal(-21,-44,42,88,'#813f20',gold,6);c.restore()
   }
   oval(a.x,a.y,46,46,null,a.phase==='open'?gold:red,2)
  }
  if(['aim','roll'].includes(a.phase)){
   for(let d of [-1,1])line(red,2,[a.x+48*d,a.y],[a.tx+48*d,a.ty]);
   oval(a.tx,a.ty,48,36,'#ff6d3726',red,2);label('避',a.tx,a.ty+6,17)
  }
  if(a.phase==='push'){
  for(let d of [-1,1]){line(gold,2,[a.x+d*48,a.y-34],[a.x+d*48,a.y+30]);oval(a.x+d*48,a.y,4,4,white)}
 }
 if(a.phase==='open'||a.phase==='last'){
   for(let d of [-1,1])line(gold,3,[a.x+d*51,a.y-23],[a.x+d*51,a.y+23]);
   label('破绽',a.x,a.y-48,13,gold)
  }
 }
 let b=balls[0];
 if(b.live&&b.skill){
  const color=b.skill===1?gold:mint;
  oval(b.x,b.y,11,11,null,color,1.7);
  if(b.pin){
   rect(b.x-26,b.y,52,max(0,602-b.y),'#ffe29019');
   c.setLineDash([6,4]);for(let d of [-26,26])line(gold,1.4,[b.x+d,b.y],[b.x+d,599]);c.setLineDash([]);
   c.beginPath();c.arc(b.x,b.y,17,-PI/2,PI*2*b.pin/96-PI/2);c.strokeStyle=gold;c.lineWidth=3;c.stroke();
   label(abs(P.x-b.x)<=26&&P.y>b.y?'锁定':'抢列',clamp(b.x,50,310),597,13,gold)
  }
  if(b.skill===2&&(!b.used||b.returning)){
   const x=b.homeX,y=b.homeY,open=abs(P.x-x)>=60;
   oval(x,y,15,15,'#091a1a80',mint);
   if(b.returning){c.setLineDash([3,6]);line(mint,1,[b.x,b.y],[x,y]);c.setLineDash([])}
   for(let d of [-1,1])line(open?mint:'#92bdb7',2,[x,y],[x+d*(open?25:7),y-26])
  }
 }
 if(run.ray&&tick-run.ray.at<25){const r=run.ray;c.globalAlpha=1-(tick-r.at)/25;line(gold,5,[r.x,r.y],[r.x,r.py]);c.globalAlpha=1}
 for(let s of run.shards){if(s.blade&&s.element>=3){swordWake(s,.68);continue}if(s.blade){drawSword(s.x,s.y,Math.atan2(s.vy,s.vx));continue}line(mint,3,[s.x,s.y],[s.x-s.vx*.05,s.y-s.vy*.05]);oval(s.x,s.y,5,5,white,mint,2)}
}
function overlay(y,h){
 rect(0,0,360,640,'#00151cd6');
 const g=c.createLinearGradient(0,y,0,y+h);
 g.addColorStop(0,'#205155');g.addColorStop(.22,'#11383d');g.addColorStop(1,'#061d28');
 seal(17,y,326,h,g,'#e9bd72',17);
 seal(22,y+5,316,h-10,'#0000','#cba76e55',13);
 for(let d of [-1,1]){
  const x=180+130*d;
  line(brass,1,[x,y+29],[x-d*48,y+29]);
  for(let i=0;i<3;i++){let cx=x-d*12*i;line(gold,1.3,[cx-4,y+29],[cx,y+25],[cx+4,y+29],[cx,y+33],[cx-4,y+29])}
  for(let j=0;j<3;j++){c.beginPath();c.arc(180+d*93,y+h-20,7+j*6,PI,2*PI);c.strokeStyle='#dfc08544';c.stroke()}
 }
}
function choice(){
 overlay(105,397);
 txt('灵 珠 合 成',180,140,15,gold);
 txt('选择本关的灵珠轨迹',180,178,21,white);
 for(let j=0;j<2;j++){
  let x=110+j*140,color=j?mint:gold;
  seal(x-64,201,128,175,j?'#103f44':'#3a3220',color);
  txt(parts[j*2]+' ＋ '+parts[j*2+1],x,226,12,color);
  rect(x-24,242,48,15,color,3);
  if(j){
   line(mint,2,[x+33,253],[x,304],[x-40,256]);line(mint,2,[x,304],[x+42,277]);oval(x,304,9,9,dark,mint);
   line(white,2,[x+12,305],[x+44,305],[x+39,300])
  }else{
   c.setLineDash([4,3]);line(gold,2,[x,254],[x,311]);c.setLineDash([]);line(white,2,[x-43,301],[x,301],[x,266],[x-5,272]);oval(x,256,6,6,white)
  }
  txt(j?'离开旧位':'跑进金线',x,340,16,white);
  txt(j?'回程分成两翼':'接回强力反击',x,360,13,color)
 }
 txt('战斗已暂停   ·   点选或按 1 / 2',180,465,12,paper)
}
// Trace the year with a tapered brush. Each contour has its own arc-length clock.
const strokes=[
 [[5,21],[8,10],[17,4],[30,3],[43,8],[47,18],[44,30],[35,41],[6,71],[25,69],[49,70]],
 [[28,3],[16,6],[8,17],[5,33],[7,54],[14,66],[25,71],[36,68],[45,56],[48,36],[45,18],[38,7],[26,3]],
 [[5,20],[10,9],[20,4],[35,4],[45,11],[47,22],[42,34],[26,49],[5,71],[29,69],[49,70]],
 [[5,6],[47,4],[32,34],[20,71]]
].map(points=>{
 let path=new Path2D(),length=0;path.moveTo(...points[0]);
 for(let i=1;i<points.length;i++){
  let [x,y]=points[i],[a,b]=points[i-1],next=points[i+1];
  length+=Math.hypot(x-a,y-b);
  if(!next||i===1&&points.length===4||y===71)path.lineTo(x,y);
  else path.quadraticCurveTo(x,y,(x+next[0])/2,(y+next[1])/2)
 }
 return {path,length}
});
function celebration(){
 let u=finishTime;
 rect(0,0,360,640,'#05191fcf');
 const glow=c.createRadialGradient(180,110,0,180,110,185);
 glow.addColorStop(0,'#ffce8b70');glow.addColorStop(1,'#fd842600');
 c.fillStyle=glow;c.fillRect(0,0,360,306);
 for(let i=0;i<36;i++){
  const x=180+sin(17*i)*132,y=605-(i*53+u*32)%435;
  c.globalAlpha=.35+.25*sin(i+u*4);oval(x,y,1.2,1.2,gold)
 }
 c.globalAlpha=1;
 for(let i=0;i<4;i++){
  let p=clamp((u-i*.53-.12)/1.35,0,1),x=[82,283,172,258][i],y=[183,119,87,226][i];
  if(!p)continue;
  c.globalAlpha=1-p;
  for(let j=0;j<(level?32:12);j++){
   let a=j*2.4,r=(35+j%5*14)*sqrt(p);
   line(i%2?'#7efbea':gold,1.6,[x+r*cos(a),y+r*sin(a)+50*p*p],[x+.89*r*cos(a),y+.89*r*sin(a)+50*p*p])
  }c.globalAlpha=1
 }
 txt('水 关 已 开',180,240,18,paper);
 strokes.forEach(({path,length},i)=>{
  let p=clamp(u*2.35-i,0,1);if(!p)return;
  c.save();c.translate(55+66*i,268);c.setLineDash([p*length,length*2]);
  c.shadowColor='#ff8f11';c.shadowBlur=18;c.strokeStyle='#e9a439';c.lineWidth=9;c.stroke(path);
  c.shadowBlur=0;c.strokeStyle='#fff4bd';c.lineWidth=4;c.stroke(path);
  c.translate(5,1);c.lineWidth=.85;c.strokeStyle=gold;c.stroke(path);c.restore()
 });
 let tip=38+clamp((u-1.66)*2.3,0,1)*282;
 for(let j=0;j<4;j++)line(gold,1,[38,359+j],[tip,356-j]);
 if(u>1.9)txt('旧岁已过关，新岁皆顺遂',180,407,18,white);
}
function drawFestival(time){
 rect(0,0,360,45,'#071417c9');
 lifeHud(time);
 line('#cb5539',1,[15,123],[15,415]);
 for(let j=0;j<3;j++){
  lantern(15,201+98*j,run.lit[j],.88);
  if(run.lit[j])for(let i=0;i<5;i++){
    let x=33+i*2,y=204+98*j+3*i+sin(time*2+i);
    line('#ffc06070',1,[x,y],[x+5*sin(time*3+i*2),y])
  }
 }
 if(mode==='run'){
  const phase=regions[realm()];
  seal(9,47,342,27,'#061e22ed','#99764a',9);
  txt('第'+stage+'关  '+phase,20,64,12,paper,'left');
  run.slots.forEach((id,i)=>{
   const x=122+i*30;
   if(balls[i].live)oval(x,60,11,11,'#428b8044',schools[id][1],1);
   crest(id,x,60,.56)
  });
  txt(elite?'首领战':'第 '+index+' / '+wave.length+' 波',336,64,12,elite?gold:white,'right');
  if(run.shield)txt('盾'+run.shield,215,64,11,mint);
  if(!elite&&run.lv<stageCaps[stage]){
   let lo=thresholds[run.lv-1]||0;
   rect(87,71,186,3,dark);rect(87,71,186*min(1,(run.xp-lo)/(thresholds[run.lv]-lo)),3,schools[run.school][1])
  }
  if(stage===10&&elite)label('+'+run.bossPicks,259,64,11,gold);
  
  if(elite){
   rect(60,84,240,7,dark,3);rect(60,84,240*elite.hp/elite.maxHp,7,gold,3);
   for(let x of [140,220])rect(x,84,2,7,dark);
   label(stage===10?'大肥鱼 · 鲸落归潮 · '+(elite.hp<=elite.maxHp/2&&!run.crossed?'穿过浪隙破盾':elite.phase==='tell'?'进浪隙':elite.phase==='expose'?'进食双倍伤害':run.tideBonus>tick?'穿浪破防':'潮盾 · 等待进食'):stage===6?'千灯裂爪 · 避开连扫':stage===9?'天门万剑阵 · 借剑反弹':({push:'拆开两翼  ·  侧击',aim:'踏浪裂桥 · 快让开',roll:'避开冲撞',open:'打背甲！',retreat:'回撤',last:'最后一击！守住闸门'})[elite.phase],180,111,13,white)
  }
  let note=run.notes[run.notes.length-1];if(note&&note.until<=tick)note=null;
  if(note&&!elite&&!run.attack){seal(78,78,204,24,'#0a2225ee',brass);txt(note.text,180,95,12,note.color)}
  if(time<4&&!note&&!elite&&!run.attack){seal(65,80,230,24,'#071b21ee',brass);txt('数字为剩余护甲 · 正击 1，侧击 3',180,97,13,gold)}
  if(stage>=6&&!run.skill&&run.bag.length)label(run.bag.map(i=>parts[i]).join('  ·  '),180,604,12,gold)
 }
 rect(0,615,360,25,'#110f0bea');txt('破壳  '+stats.break,53,633,12);txt('借墙  '+stats.bank,180,633,12,gold);txt('接返  '+stats.catch,305,633,12,mint);
 if(mode==='choose')choice();
 if(mode==='level'||mode==='school')drawPicks();
 if(mode==='pause'){
  overlay(135,407);txt('暂 停 守 关',180,170,15,gold);
  txt('金框蓄力时破甲可打断 · 红区要躲',180,211,15,white);
  txt('银 2 击 · 金 4 击 · 紫 6 击  /  侧击削 3',180,241,13,paper);
  const skills=Object.entries(run.perks).map(([id,n])=>arts[id][0]+n);
  txt(skills.slice(0,5).join(' ')||'尚未升级',180,261,11,paper);
  txt(skills.slice(5).join(' '),180,277,11,paper);
  txt(run.skill===1?'金线收拢前回列，打出钉返':run.skill===2?'离开发球旧位，让回影分叉':unlocks[stage],180,298,13,mint);
  txt('第 '+stage+' 关 · 精英 '+run.cleared+' 只 · 手动按住空格',180,326,12,gold)
 }
 gateOverlay();if(mode==='festival')celebration();
 if(mode==='end'){
  overlay(95,508);txt('岁 末 点 灯',180,130,15,gold);
  txt(run.win?'新岁平安':'水关失守',180,180,31,paper);
  txt(run.win?'旧岁已过关，新岁皆顺遂':lastHit,180,210,16,run.win?mint:red);
  for(let j=0;j<3;j++)lantern(116+j*64,249,run.lit[j],1.1);
  txt(fixedTime(tick)+'   ·   '+paths[run.skill]+'   ·   阵号 '+layoutSeed,180,299,14,paper);
  txt('破甲 '+stats.break+'     接返 '+stats.catch+'     融合触发 '+run.uses,180,331,14,white);
  txt(loadout()+'  '+run.lv+'阶  连返 '+run.record+(run.win&&!run.hits?'  ·  无伤':''),180,360,13,gold);
  txt('本关精英 '+run.cleared+'   ·   十关最佳合计 '+sumBest(),180,390,12,mint);
  txt(syncLabel,180,531,11,paper)
 }
}
