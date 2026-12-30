'use strict';
const $=id=>document.getElementById(id),canvas=document.querySelector('canvas'),c=canvas.getContext('2d'),{sin,cos,PI,hypot,min,max,abs,sqrt}=Math;
const clamp=(v,a,b)=>max(a,min(b,v)),dt=1/120,keys=new Set(),gold='#ffda69',mint='#6afce6',white='#f0fff9',red='#ff7459',dark='#08202b';
let mode='ready',finger=null,level=2,mute=false,audio,river,tick,P,balls,enemies,bits,life,stats,next,index,lastHit,events,seed,acc=0,last=0;

const types=ranch.map(r=>r.name);
for(const r of ranch)r.images=r.frames.map(uri=>{let img=new Image();img.src=uri;return img});
let world;
try{world=createWorld()}catch(err){console.warn('使用兼容画面',err)}

function portrait(e){
 const r=ranch[e.id],phase=(e.age*(e.rate||1)*1000+e.x*7)%r.ms;
 const active=e.flash>0||e.state==='warn'||e.state==='aim'||r.aRanges.some(([a,b])=>phase>=a&&phase<b);
 const frame=e.boss&&e.id===2?(e.phase==='tell'?1:0):e.id===8?(e.phase==='expose'?1:0):e.id===6?(e.state==='shell'?0:1):active?1:0,img=r.images[frame],inShell=e.state==='shell';
 const [l,t,right,bottom]=r.bounds[frame],w=right-l,h=bottom-t;
 const scale=min((inShell?2*e.hw-3:44)/w,(inShell?2*e.hh-6:48)/h);
 return {img,l,t,w,h,W:w*scale,H:h*scale,frame};
}
// [ranch index, column, row, columns, rows]. Origin is the upper left.
const wave=[],initialWave=[
 [0,[[6,0,0,1,3],[4,1,0,2,2],[7,3,0,3,1],[0,3,1,1,2],[2,4,1],[3,5,1,1,2],[7,1,2,2,1],[1,4,2]]],
 [6.5,[[7,0,0,2,1],[0,2,0,1,2],[4,3,0,2,2],[5,5,0,1,2],[2,0,1],[1,1,1]]],
 [13,[[2,0,0],[3,1,0,1,2],[7,2,0,3,1],[6,5,0,1,3],[0,0,1,1,2],[4,2,1,2,2],[1,4,1,1,2]]],
 [19.5,[[5,0,0,1,2],[7,1,0,2,1],[2,3,0],[4,4,0,2,2],[0,2,1,1,2],[3,3,1,1,2],[1,1,1]]],
 [26,[[6,0,0,1,3],[4,1,0,2,2],[0,3,0,1,2],[3,4,0,1,2],[2,5,0],[7,2,2,3,1]]]
];
function noise(){seed=seed*16807%2147483647;return seed/2147483647}
function log(type,x,y){events.push([+(tick*dt).toFixed(3),type,Math.round(x),Math.round(y)])}
function init(){
 plumes={};resetChapter();tick=index=0;P={x:180,y:536,tx:180,ty:536,v:0,safe:0,flash:0};life=3;next=42;lastHit='';seed=226;
 enemies=[];bits=[];balls=Array.from({length:3},()=>({cool:0,live:false,path:[]}));stats={break:0,catch:0,bank:0};events=[];
 river=new InkFlow.River(360,640,226);river.palette(1);river.dark=[8,91,138];river.light=[12,240,212];river.deep=[7,34,74];river.limit=420;
 ic.clearRect(0,0,360,640);if(wave.length)spawn();$('again').hidden=true;$('pause').textContent='Ⅱ';clearInput();acc=0;
}
function spawn(){
 const [s,layout]=wave[index++];
 const group=[];for(const [id,col,row,cols=1,rows=1] of layout){
  const x=36+48*(col+cols/2),y=128+48*(row+rows/2);
  const kind=[0,0,1,1,2,2,1,2][id];
  group.push({id,kind,x,y,cols,rows,hw:cols*24-2,hh:rows*24-2,s,hp:kind===2?3:2,state:'shell',age:0,jump:0,flash:0})
 }
 group.forEach((e,i)=>setRank(e,rankOf(e,i)));
 assignLoot(group,s);markCaptain(group);
 for(const e of group){
  if(enemies.some(q=>q.state==='shell'&&abs(q.x-e.x)<q.hw+e.hw&&abs(q.y-e.y)<q.hh+e.hh)){
   if(e.part==null&&e.lamp==null&&!e.captain)continue;
   for(let q of enemies)if(q.state==='shell'&&abs(q.x-e.x)<q.hw+e.hw&&abs(q.y-e.y)<q.hh+e.hh){collect(q);q.state='pop';q.age=0}
  }
  enemies.push(e)
 }
 scheduleAttack(group)
}
function clearInput(){held=false;keys.clear();finger=null;P.tx=P.x;P.ty=P.y;P.v=0}
function start(){if(mode==='ready')enterGate(book.clear?1:highestGate(),book.clear?null:book.pages[highestGate()]);else if(mode==='end'||mode==='pass')primary()}
function pause(){
 if(mode==='pause')unlock();
 if(!['run','pause'].includes(mode))return;
 clearInput();mode=mode==='run'?'pause':'run';switchScreen();$('map').hidden=mode!=='pause';$('pause').textContent=mode==='run'?'Ⅱ':'▶';
 $('auto').hidden=$('resume').hidden=mode==='run';last=performance.now();acc=0
}
$('auto').onclick=()=>{manual=!manual;$('auto').textContent=manual?'手动 · 按住发球':'自动 · 连续发球'};
$('resume').onclick=pause;$('one').onclick=()=>choose(1);$('two').onclick=()=>choose(2);
$('skip').onclick=showResults;

[...$('picks').children].forEach((b,i)=>b.onclick=()=>take(i));
$('pause').onclick=pause;$('fx').onclick=()=>{level=(level+2)%3;$('fx').textContent=['无墨','淡墨','浓墨'][level];river.a.fill(0);river.threads=[];river.traces=[];ic.clearRect(0,0,360,640)};
canvas.onclick=()=>{if(mode==='ready')start()};
canvas.onpointerdown=e=>{if(finger||!['pause','ready','run'].includes(mode))return;if(mode==='pause'){pause();return}if(mode==='ready')return;if(mode!=='run')return;finger={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId)};
canvas.onpointermove=e=>{if(finger?.id!==e.pointerId)return;let k=360/canvas.getBoundingClientRect().width;P.tx=clamp(P.tx+(e.clientX-finger.x)*k*1.18,48,312);P.ty=clamp(P.ty+(e.clientY-finger.y)*k*1.18,367,578);finger.x=e.clientX;finger.y=e.clientY};
canvas.onlostpointercapture=canvas.onpointerup=canvas.onpointercancel=e=>{if(finger?.id===e.pointerId)clearInput()};
onkeydown=e=>{let k=e.key.toLowerCase();if(activePanel){if(k==='escape')closePanel();return}if(['school','level'].includes(mode)){if(!e.repeat&&['1','2','3'].includes(k))take(+k-1);return}if(mode==='festival'){if(k===' ')showResults();return}if(mode==='choose'){if(!e.repeat&&['1','2'].includes(k))choose(+k);return}
 if(k===' '&&manual&&mode==='run'){held=true;e.preventDefault();return}
 if(['escape','p',' '].includes(k)){e.preventDefault();if(!e.repeat){if(mode==='end'||mode==='ready'||mode==='pass')start();else pause()}return}
 if(!['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].includes(k))return;
 e.preventDefault();if(mode==='ready'&&!e.repeat)start();if(mode==='run')keys.add(k)};
onkeyup=e=>{if(e.key===' ')held=false;keys.delete(e.key.toLowerCase())};
onblur=()=>{stopSpeech();if(mode==='run')pause()};document.onvisibilitychange=()=>{if(document.hidden)onblur()};
function burst(x,y,color,n,dx=0,dy=0){
 for(let i=0;i<n;i++){let a=noise()*PI*2,v=40+noise()*147;bits.push({x,y,vx:dx+cos(a)*v,vy:dy+sin(a)*v,color,t:.2+noise()*.25,r:1+noise()*3})}
 if(level){river.jet(x,y,dx*2+16,dy*2-47,n>12?23:13,.6,190);river.shed(x,y,12,n*3);if(level===2){if(n>9)river.flourish(x,y,n>18?49:31,0,1,.62);else river.filaments(x,y,15,0,1,1)}}
}
function launch(b,catching=false){
 let a=P.v*(catching?.425:.35);Object.assign(b,{x:P.x,y:P.y-20,vx:520*sin(a),vy:-520*cos(a),live:true,path:[],bank:false});log(catching?'catch':'launch',b.x,b.y);
 prime(b,catching);if(catching){stats.catch++;P.flash=.2;burst(P.x,P.y,gold,13,0,-90);cue('catch');if(level)river.vel.push(P.x,P.y,30,0,-120,165,-410)}
 else cue('shoot')
}
// Earliest contact in relative coordinates. Velocities here are per second.
function circle(x,y,v,w,r){
 let A=v*v+w*w,B=x*v+y*w,D=B*B-A*(x*x+y*y-r*r);
 if(B>=0||D<0||!A)return Infinity;
 return max(0,(-B-sqrt(D))/A)
}
function fly(b){
 let remain=dt,elapsed=0;
 for(let count=0;remain>1e-8&&count<7;count++){
 let t=remain,nx,ny,hit=null,v=b.vx,w=b.vy;
 function test(z,i,j,h){if(z>=-1e-7&&z<=t){t=max(0,z);nx=i;ny=j;hit=h}}
 if(stage===9&&elite&&!b.child){
  for(const pillar of bossShot)if(pillar.lodged&&v){
   const side=v>0?-1:1,z=(pillar.x+side*13-b.x)/v;
   if(b.x*side>pillar.x*side&&Math.abs(b.y+z*w-pillar.y)<54)test(z,side,0,'wall')
  }
 }
 if(v<0)test((34-b.x)/v,1,0,'wall');if(v>0)test((326-b.x)/v,-1,0,'wall');
 if(w<0)test((125-b.y)/w,0,1,'top');
 else if(w>0){test((634-b.y)/w,0,-1,'miss');if(b.returning)test((b.homeY-b.y)/w,0,0,'split');if(!b.child)test(circle(b.x-P.ox-P.dx*elapsed,b.y-P.oy-P.dy*elapsed,v-P.dx,w-P.dy,32+8*(run.perks.reach||0)),0,0,'catch')}
 for(let e of enemies){
 if(e===b.ignore||b.passed?.includes(e)||e.dead||e.state==='jump'||e.state==='pop'||e.age<.10&&e.state==='shell')continue;
 let x=b.x-e.x,y=b.y-e.y-e.speed*elapsed,u=w-e.speed;
 function arc(X,Y,r,i,j){let z=circle(X,Y,v,u,r);if(z>t)return;let dx=X+v*z,dy=Y+u*z,d=hypot(dx,dy)||1;if(i*dx>=0&&j*dy>=0)test(z,dx/d,dy/d,e)}
 if(e.state!=='shell'){arc(x,y,23,0,0);continue}
 for(let i of [-1,1]){
 let z=(i*(e.hw+6)-x)/v;if(v*i<0&&abs(y+u*z)<=e.hh)test(z,i,0,e);
 z=(i*(e.hh+6)-y)/u;if(u*i<0&&abs(x+v*z)<=e.hw)test(z,0,i,e);
 for(let j of [-1,1])arc(x-e.hw*i,y-e.hh*j,6,i,j)
 }
 }
 b.x+=v*t;b.y+=w*t;remain-=t;elapsed+=t;
 if(level&&t>0&&inkType(b))river.deposit(b.x,b.y,level===2?8:4,.18,.92);
 if(!hit)break;
 b.path.push([b.x,b.y,tick]);
 if(hit==='split'){b.returning=false;split(b);return}
 if(hit==='catch'){launch(b,true);return}
 if(hit==='miss'){if(!b.child)run.chain=0;b.live=false;b.cool=tick+48;log('miss',b.x,b.y);return}
 const inX=v,inY=w;let sy=hit.speed||0,dot=v*nx+(w-sy)*ny;v-=2*dot*nx;w-=2*dot*ny;
 let angle=max(110,abs(w))*Math.sign(w||1),k=520/hypot(v,angle);b.vx=v*k;b.vy=angle*k;b.x+=nx*.02;b.y+=ny*.02;
 if(typeof hit==='string'){if(hit==='wall'){b.bank=true;log('wall',b.x,b.y)}burst(b.x,b.y,mint,5,nx*70,ny*70);cue('wall')}
 else if(hit.boss){hit.wasArmor=true;strikeElite(hit,b,nx,ny)}
 else if(hit.state==='shell'){
 hit.wasArmor=true;
 if(b.bank){stats.bank++;log('bank',b.x,b.y)}
 strike(hit,b,nx,ny);
 }else{hit.wasArmor=false;hit.dead=true;defeat(hit);burst(hit.x,hit.y,mint,14);tone(350,80,.17);log('clear',hit.x,hit.y)}
 if(b.blade&&typeof hit==='object'){
  run.proc++;
  if(b.pierce>0&&!hit.boss){
   b.pierce--;b.passed.push(hit);
   // Continue on the incoming ray. The ball has already been reflected.
   b.vx=inX;b.vy=inY;continue
  }
 }
 if(magicBounce(b,hit))return
 }
 b.path.push([b.x,b.y,tick]);while(b.path.length&&tick-b.path[0][2]>14)b.path.shift()
}
function hurt(e,why,atX=e.x){
 if(life<=0)return;
 if(!e.boss)e.dead=true;
 if(e.part!=null)collect(e);
 if(e.lamp!=null){run.lost.push(e.lamp);delete e.lamp}
 if(P.safe>0&&why!=='越闸')return;
 if(run.shield){run.shield--;P.safe=1.4;vitalEvent('block',1,why,atX);return}
 P.safe=1.4;run.hits++;life=max(0,life-1);lastHit=(atX<120?'左侧':atX>240?'右侧':'中路')+' · '+types[e.id]+why;
 vitalEvent('loss',1,why,atX);log('hurt',atX,e.y);tone(152,38,.3,'sawtooth');burst(e.x,e.y,red,17)
}
function step(){
 tick++;chapterTick();if(mode!=='run')return;
 if(run.lost.length){let carrier=enemies.find(e=>e.state==='shell'&&e.lamp==null&&!e.boss&&!e.dead);if(carrier){carrier.lamp=run.lost.shift()}}
 P.ox=P.x;P.oy=P.y;P.safe-=dt;P.flash-=dt;
 let key=(a,b)=>Number(keys.has(a)||keys.has(b)),x=key('d','arrowright')-key('a','arrowleft'),y=key('s','arrowdown')-key('w','arrowup');
 if(finger){x=P.tx-P.x;y=P.ty-P.y}
 let len=hypot(x,y),boost=1+.16*(run.perks.dash||0),dist=finger?min(len,340*dt*boost):300*dt*boost;
 if(len){P.x=clamp(P.x+dist*x/len,48,312);P.y=clamp(P.y+dist*y/len,367,578)}
 P.dx=(P.x-P.ox)/dt;P.dy=(P.y-P.oy)/dt;P.v=abs(P.dx)>1?clamp(P.dx/300,-1,1):P.v*.92;
 if(tick>=next&&(!manual||held||finger)){let b;
 for(let j=0;j<3;j++){
  const slot=(run.cursor+j)%3,q=balls[slot];
  if(!q.live&&q.cool<=tick){b=q;run.cursor=(slot+1)%3;break}
 }
 if(b){launch(b);next=tick+Math.round(78*(1-.15*(run.perks.rapid||0)))}}
 for(let e of enemies)e.speed=!e.boss&&!e.guard&&e.state==='shell'&&e.age>.45?24.5*e.rate*(e.slow>tick?.45:1):0;
 for(let e of enemies)if(e.speed){
  for(let q of enemies)if(q!==e&&q.state==='shell'&&q.y>e.y&&abs(q.x-e.x)<q.hw+e.hw&&q.y-e.y<=q.hh+e.hh+4)e.speed=0
 }
 for(let b of balls)if(b.live)updateBall(b);
 for(let b of run.shards)if(b.live)fly(b);
 run.shards=run.shards.filter(b=>b.live&&(b.life-=dt)>0);
 if(elite&&elite.hp===0&&life>0){defeat(elite);if(stage===10)finish(true);else passGate();return}
 for(let e of enemies){
 if(e.dead)continue;e.age+=dt;e.flash-=dt;e.y+=e.speed*dt;if(e.boss||e.guard)continue;
 if(e.state==='shell'){
 if(abs(e.age-.3)<.004)tone(126,57,.2);
 if(e.y+e.hh>=610)hurt(e,'越闸');else if(abs(e.x-P.x)<e.hw+10&&abs(e.y-P.y)<e.hh+10)hurt(e,'撞击')
 }else if(e.state==='pop'&&e.age>.18&&e.kind!==0){
 e.age=0;e.ox=e.x;e.oy=e.y;
 if(e.kind===2){e.state='aim';e.tx=clamp(e.x+(P.x-e.x)*.58,48,312);e.ty=612;log('aim',e.x,e.y)}
 else{e.state='paw';e.target=balls.filter(b=>b.live).sort((a,b)=>a.y-b.y)[0];log('paw',e.x,e.y)}
 }else if(e.state==='paw'){
 let b=e.target;
 if(b&&b.live&&!b.pin){
 let dx=b.x-e.x,dy=b.y-e.y,d=hypot(dx,dy)||1;
 if(d<42&&e.age>.16){b.vx=(e.x<180?1:-1)*340;b.vy=394;b.returning=b.pinReturn=false;b.path.push([b.x,b.y,tick]);burst(e.x,e.y,gold,8);e.dead=true;log('deflect',b.x,b.y)}
 else{e.x+=dx/d*min(d,238*dt*e.rate);e.y+=dy/d*min(d,238*dt*e.rate)}
 }
 if(e.age>1.45)e.dead=true
 }else if(e.state==='aim'&&e.age>.8){e.state='charge';e.age=0}
 else if(e.state==='charge'){
 let u=min(1,e.age*e.rate*250/max(100,612-e.oy));e.x=e.ox+(e.tx-e.ox)*u;e.y=e.oy+(612-e.oy)*u;
 if(hypot(P.x-e.x,P.y-e.y)<28)hurt(e,'冲撞');else if(u===1){burst(e.x,e.y,gold,10);e.dead=true}
 }else if(e.state==='pop'&&e.age>.18||e.state==='rest'&&e.age>.74){
 e.state='warn';e.age=0;e.tx=P.x;e.ty=P.y;e.ox=e.x;e.oy=e.y;log('lock',e.tx,e.ty)
 }else if(e.state==='warn'&&e.age>.56){e.state='jump';e.age=0;tone(160,440)}
 else if(e.state==='jump'){
 let u=min(1,e.age*e.rate/.42);e.x=e.ox+(e.tx-e.ox)*u;e.y=e.oy+(e.ty-e.oy)*u-67*sin(PI*u);
 if(u===1){burst(e.x,e.y,red,8);if(hypot(P.x-e.x,P.y-e.y)<43)hurt(e,'扑击');else{e.state='rest';e.age=0;if(++e.jump>=2){e.dead=true;log('evade',e.x,e.y);burst(e.x,e.y,mint,12)}}}
 }else if(e.state==='rush'){e.y+=92*dt;if(e.y>=604)hurt(e,'越闸')}
 }
 attackStep();
 enemies=enemies.filter(e=>!e.dead);
 for(let p of bits){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=250*dt;p.t-=dt}bits=bits.filter(p=>p.t>0);
 if(tick%4===0&&level){
 for(let b of balls)if(b.live&&!b.pin&&inkType(b))river.jet(b.x,b.y,b.vx*.21,b.vy*.21,12,.38,47);
 river.step(1/30);updateInk();swordFlow()
 }
 if(life<=0)finish(false)
}

const ink=document.createElement('canvas');ink.width=360;ink.height=640;const ic=ink.getContext('2d');
function updateInk(){ic.clearRect(0,0,360,640);river.paint(ic,level===2?.92:.38);river.drawTraces(ic,1/30,.86)}
function rect(x,y,w,h,col,r=0){c.fillStyle=col;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()}
function oval(x,y,w,h,col,stroke,width=1){c.beginPath();c.ellipse(x,y,w,h,0,0,PI*2);if(col){c.fillStyle=col;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}}
function line(col,w,...p){c.beginPath();c.moveTo(...p[0]);for(let a of p.slice(1))c.lineTo(...a);c.strokeStyle=col;c.lineWidth=w;c.stroke()}
function txt(str,x,y,s,col=white,align='center',font='system-ui'){c.fillStyle=col;c.font='bold '+s+'px '+font;c.textAlign=align;c.fillText(str,x,y)}
function draw(){
 switchScreen();if(mode==='ready')return;
 let time=tick*dt;
 c.setTransform(2,0,0,2,0,0);c.lineCap='round';c.lineJoin='round';
 rect(0,0,360,640,'#081823');
 if(world)world.background(c,time);else if(plates[realm()].naturalWidth)c.drawImage(plates[realm()],0,0,360,640);
 realmAir(time);
 if(level){c.save();c.beginPath();c.rect(27,118,306,493);c.clip();c.globalCompositeOperation='lighter';c.globalAlpha=.82;c.drawImage(ink,0,0);c.restore();c.globalCompositeOperation='source-over'}
 spiritLayer(time);damageEdge();
 for(let e of enemies){
  c.shadowBlur=13;c.shadowColor='#030909';oval(e.x+2,e.y+(e.state==='shell'?e.hh-9:12),e.state==='shell'?e.hw:20,14,'#0009');c.shadowBlur=0;
 }
 oval(P.x,P.y+18,24,9,'#0008');
 if(world)world.render(c,enemies,P,balls,time);else for(let e of enemies){
  if(e.state==='shell')rect(e.x-e.hw,e.y-e.hh,2*e.hw,2*e.hh,['#31a884','#295ebb','#ae7229'][e.kind],6);
  let {img,l,t,w,h,W,H}=portrait(e);
  if(img.naturalWidth)c.drawImage(img,l,t,w,h,e.x-W/2,e.y-H/2-2,W,H)
 }
 for(let e of enemies)if(e.flash>0&&e.state==='shell'){
  line('#fff1b6',1.8,[e.x-17,e.y+e.hh-13],[e.x-8,e.y+e.hh-8],[e.x-13,e.y+e.hh-1])
 }
 for(let p of bits){c.globalAlpha=min(1,p.t*4);line(p.color,p.r,[p.x,p.y],[p.x-p.vx*.023,p.y-p.vy*.023])}c.globalAlpha=1;
 for(let e of enemies)if(['warn','jump'].includes(e.state)){
 let {tx:x,ty:y}=e;c.setLineDash([5,6]);line(red,1.8,[e.x,e.y+12],[x,y]);c.setLineDash([]);oval(x,y,43,43,'#ff573423',red,1.4);
 for(let a of [0,PI]){c.beginPath();c.arc(x,y,38,a-.78,a+.78);c.strokeStyle='#ff9967';c.lineWidth=4;c.stroke()}
 txt('！',x+3,y-19,17,red)
 }
 for(let e of enemies){
 if(e.state==='aim'||e.state==='charge'){
 c.setLineDash([8,5]);for(let d of [-14,14])line(red,2,[e.x+d,e.y],[e.tx+d,610]);c.setLineDash([])
 }
 if(e.state==='paw'&&e.target?.live){c.setLineDash([2,5]);line(gold,2,[e.x,e.y],[e.target.x,e.target.y]);c.setLineDash([])}
 }
 drawRanks(time);countdownArt();attackArt();drawTactics();let {x,y}=P;
 if(mode==='run'){c.setLineDash([3,5]);line('#a1fff4aa',1.5,[x,y-20],[x+54*sin(P.v*.35),y-20-54*cos(P.v*.35)]);c.setLineDash([])}
 oval(x,y+4,32+8*(run.perks.reach||0),29+8*(run.perks.reach||0),'#2ae9dc13',P.flash>0?gold:mint,P.flash>0?3:1.4);
 if(!world){c.save();c.translate(x,y);c.rotate(P.v*.22);rect(-14,-11,28,27,dark,9);rect(-12,-15,24,26,P.safe>0?red:gold,9);rect(-10,-10,20,11,dark,5);rect(-6,-8,11,3,mint,2);rect(-7,3,14,6,'#ee8534',2);
 for(let d of [-1,1]){rect(12*d-3,-4,6,13,gold,3);rect(6*d-4,11,8,6,'#8eb7bf',3)}c.restore();}
 playerFeedback();
 balls.forEach((b,i)=>{const type=run.slots[i];oval(x+(i-1)*9,y+29,3,3,b.live||b.cool<=tick?schools[type][1]:'#496872');if(!b.live)return;
 let path=b.path;for(let j=1;j<path.length;j++){let p=path[j],a=path[j-1];c.globalAlpha=.65*j/path.length;line(schools[type][1],(type===1?9:5)*j/path.length,[p[0],p[1]],[a[0],a[1]])}c.globalAlpha=1;
 const hue=schools[type][1];
 c.shadowColor=hue;c.shadowBlur=14;
 if(type>=3)swordWake(b,1);
 if(type===2)drawSword(b.x,b.y,Math.atan2(b.vy,b.vx),1.25);
 if(type===1){if(level===2&&plumes.fire){c.save();c.translate(b.x,b.y);c.rotate(Math.atan2(b.vy,b.vx)-PI/2);plumes.fire.draw(c,-13,-48,26,56);c.restore()}oval(b.x,b.y,9,9,'#ff531c');for(let i=0;i<5;i++)oval(b.x+sin(i*8+time*8)*6-b.vx*i*.009,b.y+cos(i*8+time*8)*6-b.vy*i*.009,3-i*.4,3-i*.4,gold)}
 oval(b.x,b.y,7,7,null,hue,2);oval(b.x,b.y,world?4:5.5,world?4:5.5,'white');c.shadowBlur=0});
 drawFestival(time);sayCaption()
}
function frame(now){
 let delta=clamp((now-last)/1000,0,.1);last=now;
 if(mode==='run'){acc+=delta;while(acc+1e-9>=dt&&mode==='run'){acc-=dt;step()}}
 if(mode==='festival'&&!document.hidden){finishTime+=delta;if(finishTime>=3.4)showResults()}
 draw();requestAnimationFrame(frame)
}
init();bindCampaign();audioUI();setupUI();requestAnimationFrame(frame);
