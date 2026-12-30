'use strict';
// Scripts create immutable target areas. Telegraph and collision share coordinates.
const tactics=[
 ['荷塘连震','移出水圈'],
 ['袋鼠截路','反向走位'],
 ['三爪封路','前后挪开'],
 ['蕉皮陷阱','绕开落点'],
 ['震地蛮牛','前后挪开'],
 ['牛角夹击','找中间空隙'],
 ['冰面横扫','前后挪开'],
 ['交叉刀阵','斜向撤离']
];
function scheduleAttack(group){
 if(stage===1&&![7,10,14,17,20].includes(index)||stage===2&&index%2)return;
 const pool=group.filter(e=>enemies.includes(e)&&e.state==='shell');
 if(!pool.length)return;
 const first=pool.find(e=>e.captain)||pool[(index*7+stage)%pool.length];
 const bonus=stage>=7||stage===3||stage>=4&&first.captain;
 const order=[first,...pool.filter(e=>e!==first)];
 run.orders=order.slice(0,bonus?2:1).map((unit,i)=>({unit,due:tick+(i?342:54)}));
}
function windup(e){
 const id=e.id,x=P.x,y=P.y,dir=P.dx?Math.sign(P.dx):x>180?-1:1;
 const delay=stage<3?174:e.captain?126:stage>=7?132:150;
 const a={e,id,start:tick,release:tick+delay,areas:[],landed:false};
 const add=(kind,x,y,r,after=0,duration=23)=>{
  const at=a.release+after;
  a.areas.push({kind,x,y,r,at,until:at+duration})
 };
 switch(id){
  case 0:
   add('disc',x,y,49);add('disc',clamp(x+dir*95,55,305),y,45,54);break;
  case 1:
   add('col',clamp(x+dir*55,72,288),y,53);
   add('disc',x,y,43,44);break;
  case 2:
   add('row',x,y,30,0,30);break;
  case 3:{
   const ball=balls.find(b=>b.live&&b.vy>0);
   const target=ball?clamp(ballX(ball,y),56,304):clamp(x+dir*100,56,304);
   add('disc',x,y,43,0,166);
   if(abs(target-x)>76)add('disc',target,y,39,0,166);
   break
  }
  case 4:
   add('row',x,y,36);add('row',x,y,36,70);break;
  case 5:{
   const gap=clamp(x+(x>180?-63:63),96,264);
   add('col',(gap-44+28)/2,y,(gap-44-28)/2);
   add('col',(gap+44+332)/2,y,(332-gap-44)/2);break
  }
  case 6:
   add('row',x,y,39,0,77);break;
  case 7:
   add('row',x,y,25);add('col',x,y,32,32);break
 }
 run.attack=a;log('cast',id,index);cue('alert')
}
function ballX(ball,y){
 const px=ball.x+ball.vx*max(0,y-ball.y)/ball.vy;
 return 34+292-abs(((px-34)%584+584)%584-292)
}
function insideStrike(q,x,y){
 if(q.kind==='row')return abs(y-q.y)<=q.r;
 if(q.kind==='col')return abs(x-q.x)<=q.r;
 return hypot(x-q.x,y-q.y)<=q.r
}
function attackStep(){
 if(elite){run.attack=null;run.orders=[];return}
 const queue=run.orders;
 if(!run.attack&&queue?.length&&tick>=queue[0].due){
  const {unit}=queue.shift();
  if(!unit.dead&&unit.state==='shell'&&enemies.includes(unit))windup(unit)
 }
 const a=run.attack;if(!a)return;
 if(!a.fired&&(a.e.dead||a.e.state!=='shell')){
  run.attack=null;run.interrupts=(run.interrupts||0)+1;
  log('interrupt',a.id,index);notice('破甲打断 · '+tactics[a.id][0],mint);tone(680,1180,.12);return
 }
 if(tick>=a.release&&!a.fired){a.fired=true;log('release',a.id,index)}
 let pending=false;
 for(const q of a.areas){
  if(tick>=q.until)continue;
  pending=true;
  if(tick<q.at)continue;
  if(tick===q.at){
   tone(a.id===4?115:440,65,.21,'triangle');
   burst(q.x,q.y,red,7)
  }
  if(!a.landed&&insideStrike(q,P.x,P.y)){
   a.landed=true;log('strike',a.id,index);
   // A projectile can outlive its caster. Never remove the actor on contact.
   hurt({id:a.id,x:q.x,y:q.y},'·'+tactics[a.id][0],P.x)
  }
 }
 if(!pending)run.attack=null
}
function attackArt(){
 const a=run.attack;if(!a||elite||mode!=='run')return;
 const [name,hint]=tactics[a.id],e=a.e;
 const left=max(0,a.release-tick),progress=1-left/(a.release-a.start);
 const color=a.fired?'#ff583d':'#ffd267';
 c.save();
 if(!a.fired){
  const x=e.x,y=e.y;
  c.setLineDash([2,5]);line('#ffb867c0',1,[x,y],[a.areas[0].x,a.areas[0].y]);c.setLineDash([]);
  seal(x-e.hw-1,y-e.hh-1,e.hw*2+2,e.hh*2+2,'#ffce2015',gold,5);
  const tagY=y-e.hh+6;
  if(!e.captain){seal(x-17,tagY-8,34,16,'#541d12ed',gold,5);txt('打断',x,tagY+4,11,white)}
  for(const d of [-1,1])line(gold,2.2,[x+d*(e.hw+6),y-5],[x+d*e.hw,y],[x+d*(e.hw+6),y+5])
 }
 c.beginPath();c.rect(28,351,304,255);c.clip();
 for(const q of a.areas){
  if(tick>=q.until)continue;
  if(q.at>a.release&&a.id===4&&tick<a.release+23)continue;
  const {x,y,r}=q,active=tick>=q.at,disc=q.kind==='disc',row=q.kind==='row';
  const edge=active?'#ffefe0':'#ff8052';
  const xx=row?28:x-r,yy=row?y-r:351,w=row?304:2*r,h=row?2*r:255;
  c.fillStyle=active?'#ff391967':'#e3331d2f';c.strokeStyle=edge;c.lineWidth=active?2.6:1.8;
  c.setLineDash(active?[]:[6,4]);c.beginPath();
  if(disc)c.arc(x,y,r,0,PI*2);else c.rect(xx,yy,w,h);
  c.fill();c.stroke();c.setLineDash([]);
  const p=clamp((tick-a.start)/(q.at-a.start),0,1);
  if(disc){
   c.beginPath();c.arc(x,y,r-4,-PI/2,PI*(2*p-.5));c.strokeStyle=gold;c.stroke();
   if(a.id===3){
    for(let d of [-1,1])line('#ffe065',5,[x,y-9],[x+4*d,y+6],[x+16*d,y+10])
   }else label(active?'震':'！',x,y+6,17,white)
  }else if(row){
   const k=active?1:p;
   for(let j=-1;j<=1;j++){
    const at=y+j*r*.57;
    line(active?'#ff6332':'#ffcc7caa',active?4:1.2,[28,at],[28+304*k,at]);
    if(active)line(a.id===6?mint:gold,1.5,[28,at],[28+304*k,at])
   }
   if(a.id===6)for(let i=0;i<10;i++){
    const cx=43+i*30,cy=y+sin(i*3+tick*.04)*8;
    line(mint,1.6,[cx-6,cy],[cx,cy-10],[cx+6,cy],[cx,cy+10],[cx-6,cy])
   }
   if(a.id===4)for(let i=0;i<7;i++)label('震',55+42*i,y+5,13,gold);
   for(let x of [68,292])for(let d of [-1,1]){
    const z=y+d*(r+12);line(white,2,[x-6,z-5*d],[x,z],[x+6,z-5*d])
   }
  }else{
   line(active?'#ff7444':gold,active?6:2,[x,351],[x,351+255*p]);
  }
 }
 c.restore();
 seal(57,77,246,26,'#331615f5',color,7);
 const eta=a.areas.find(q=>q.until>tick)?.at-tick;
 txt(name+'  ·  '+hint+'  '+(eta>0?(eta/120).toFixed(1)+'秒':'闪避'),180,94,13,white);
 rect(61,99,238*progress,2,color)
}
