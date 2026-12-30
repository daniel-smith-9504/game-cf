'use strict';
const plates=waterscapes.map(src=>{const i=new Image();i.src=src;return i});
const regions=['烟雨柳埠','赤巷灯市','霜峰剑台','鲸吞岁末'];
const stageCaps=[0,0,5,6,7,8,8,9,9,10,8];
const unlocks=['','水球 · 借墙打侧面，接住再发','灵力三选一 · 连击冻裂','踏浪裂桥 · 躲冲锋打侧背','火球入阵 · 炸开相邻护甲','飞剑入阵 · 击穿后排','精英出没 · 留意猫爪','水剑入阵 · 穿透冻裂','火剑入阵 · 穿透引爆','收集四件 · 借剑绕盾','先破护潮阵 · 再战大肥鱼'];
function realm(){return Math.floor((stage-1)/3)}
function stageKit(){
 // Entry kits also normalise old saves without changing their unlocked gates.
 run.slots=[stage>=7?3:0,stage>=8?4:stage>=4?1:0,stage>=5?2:0];
 run.school=0;run.cleared=0;run.bossPicks=0;run.offerAt=0;
 balls.forEach((b,i)=>b.element=run.slots[i]);setInk(0)
}
function realmAir(t){
 const id=realm();
 if(!id){rect(28,118,304,493,'#03384322')}
 if(!level)return;
 c.save();
 for(let i=0;i<(level===2?33:10);i++){
  const r=i%2===0?1:-1;
  let x=180+r*(132+32*sin(i*7.5+t*.5)),y=110+((i*113+t*(id===1||id===3?-24:19)+50000)%510);
  c.globalAlpha=.48+.35*sin(i+t*1.6);
  if(!id){c.save();c.translate(x,y);c.rotate(t*1.5+i);oval(0,0,1.4,5,'#bada71');c.restore()}
  if(id===1){line('#ffca5e',1.65,[x,y],[x+1,y-3]);if(i%5===1){oval(x,y,3,2,'#ff5642')}}
  if(id===2)oval(180+(x-180)*(.1+i%8*.13),y,1.4,1.4,white);
  if(id===3)oval(x,y,2+i%3,2+i%3,null,'#78f2ff',.7)
 }
 for(let i=0;i<5;i++){
  if(id===0){let u=(i*.21+t*.32)%1;c.globalAlpha=.5*(1-u);oval(i%2?313:45,128+i*96,3+20*u,2+6*u,null,mint)}
  if(id===1){
   let q=90+sin(t*.8)*12;c.globalAlpha=.25+.1*cos(t*3);oval(180,77,q,15,null,gold,1.6);
   for(let d of [-1,1])oval(15+d*8+(i%2?322:0),132+90*i,6,9,'#ff9a22')
  }
 }
 c.restore()
}
function summon(id,x,y,width,opacity,angle=0,flip=1){
 const img=plates[id];if(!img.naturalWidth||opacity<=0)return;
 const h=width*img.naturalHeight/img.naturalWidth;
 c.save();c.globalAlpha=clamp(opacity,0,1);c.translate(x,y);c.rotate(angle);c.scale(flip,1);
 c.drawImage(img,-width/2,-h/2,width,h);c.restore()
}
function sigil(x,y,r,t,color){
 c.save();c.translate(x,y);c.scale(1,.57);c.rotate(t*.64);
 for(let k of [1,.94,.65])oval(0,0,r*k,r*k,null,color,k===1?2:.8);
 for(let i=0;i<8;i++){
  c.rotate(PI/4);
  for(let j=0;j<3;j++){const h=r*(.73+j*.07);
   if(i&(1<<j)){line(color,2,[-9,h],[-2,h]);line(color,2,[2,h],[9,h])}
   else line(color,2,[-9,h],[9,h])
  }
 }
 c.restore()
}
function greatSword(x,y,a,k){
 c.save();c.translate(x,y);c.rotate(a);c.scale(k,k);
 if(level){c.shadowBlur=14;c.shadowColor='#bb66ff'}
 const tip=[0,38];c.fillStyle='#9265fe';c.strokeStyle='#efeaff';c.lineWidth=1.4;
 c.beginPath();c.moveTo(-6,-17);c.lineTo(-4,26);c.lineTo(...tip);c.lineTo(4,26);c.lineTo(6,-17);c.closePath();c.fill();c.stroke();
 line(white,1.3,[0,-18],tip);line(gold,3,[0,-35],[0,-19]);line(gold,2.8,[-14,-22],[-9,-16],[0,-19],[9,-16],[14,-22]);oval(0,-18,4,5,'#712db9',gold,2);
 c.restore()
}
function spiritLayer(t){
 const a=elite;if(!a||run.win||mode==='end')return;
 c.save();c.beginPath();c.rect(12,77,336,530);c.clip();
 const strength=level===2?1:level===1?.72:.38;
 if(stage===3){
  const aim=a.phase==='aim',roll=a.phase==='roll';
  if(aim||roll){
   const p=aim?min(1,a.clock*2):1;
   const end=a.ty,dx=a.tx-a.x,dy=end-a.y;
   c.beginPath();c.moveTo(a.x-48,a.y);c.lineTo(a.tx-48,end);c.lineTo(a.tx+48,end);c.lineTo(a.x+48,a.y);c.fillStyle='#ff95293c';c.fill();
   for(let i=0;i<13;i++)for(let d of [-1,1]){
    let u=i/13,X=a.x+dx*u+48*d,Y=a.y+dy*u;
    c.save();c.translate(X,Y);c.rotate(d*(.5+sin(i*7+t*4)*.3));
    rect(-6,-5,12,9,'#2b4953',2);line('#fdd37e',1,[-5,-4],[5,-4]);c.restore()
   }
   summon(4,a.x,a.y-60,238*p,Math.min(1,p*2)*strength)
  }
 }
 if(stage===6){
  for(let d of [-1,1]){
   const punch=bossShot.find(q=>q.claw&&q.side===d&&q.delay<=0);
   if(punch)summon(5,punch.x,punch.y-37,122,strength,-d*.3,d);
   else summon(5,a.x+d*76,a.y+sin(t*5+d)*10,90,(a.phase==='tell'?.98:.45)*strength,-d*.45,d)
  }
 }
 if(stage===9){
  const up=a.phase==='tell'?min(1,.78+a.volley*.65):.95;
  sigil(a.x,a.y,96,t,'#ea99ff');
  for(let i=-5;i<=5;i++){
   let theta=i*.27;
   greatSword(a.x+sin(theta)*103*up,a.y-cos(theta)*72*up,PI+theta,.83*up)
  }
 }
 if(stage===10){
  const up=a.phase==='tell'?a.volley:a.phase==='expose'?max(0,2.9-a.volley)*.55:.12;
  const x=180+15*sin(t*1.7);
  summon(6,x,174-18*up+7*sin(t*3),246+68*up,(.64+.36*up)*strength,.05*sin(t*2));
  sigil(a.x,a.y+60,82,t,'#5fffe8')
 }
 c.restore()
}
function clawPos(side,u){return side*(u<.5?70+42*sin(PI*u):112-83*(u-.5)*2)}
function drawClaw(s){
 if(s.delay>0){
   c.save();c.setLineDash([5,4]);c.strokeStyle=gold;c.lineWidth=2;c.beginPath();
   for(let j=0;j<=30;j++)c.lineTo(180+clawPos(s.side,j/30),246+j*12.1);
   c.stroke();c.restore();label('贰',180+s.side*97,455,16,gold);return
  }
 for(let j=-1;j<=1;j++){
  let prev;
  for(let i=0;i<=12;i++){
   let u=max(0,s.u-(12-i)*.04),point=[180+clawPos(s.side,u)+j*13,246+363*u];
   if(prev){
    c.globalAlpha=i/12;
    line('#ff4318',7,prev,point);line('#ffdb63',2.3,prev,point);
   }
   prev=point
  }
  c.globalAlpha=1
 }
}
function drawTide(l,r,y,d){
 if(r<=l)return;
 c.save();c.beginPath();c.rect(l,y-58,r-l,73);c.clip();
 const g=c.createLinearGradient(0,y-35,0,y+12);g.addColorStop(0,'#093f9e44');g.addColorStop(.75,'#10bfff');g.addColorStop(1,'#093d8e');rect(l,y-35,r-l,46,g);
 for(let j=0;j<3;j++){
  const x=d<0?r-10-j*44:l+10+j*44;
  c.save();c.translate(x,y+4);c.scale(-d*(1-j*.15),1-j*.15);
  c.beginPath();c.moveTo(-68,0);c.bezierCurveTo(-34,-2,-32,-50,0,-41);c.quadraticCurveTo(13,-37,9,-23);c.bezierCurveTo(0,-40,-17,-20,1,0);
  c.fillStyle='#077fcf';c.fill();c.strokeStyle='#aafaff';c.lineWidth=2.3;c.stroke();
  for(let n=0;n<4;n++){c.beginPath();c.moveTo(-57,-2+n);c.quadraticCurveTo(-34,-6,-13,-35+n*4);c.strokeStyle=n%2?gold:'#55edfc';c.lineWidth=1;c.stroke()}
  for(let n=0;n<8;n++)oval(-n*4,-38+sin(n*2+tick*.08)*6+n*n*.32,1.1,1.1,white);
  c.restore()
 }
 line(red,2,[l,y+10],[r,y+10]);c.restore()
}
