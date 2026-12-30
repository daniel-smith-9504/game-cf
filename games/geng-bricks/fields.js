(function(FX){
'use strict';
const {sin,cos,PI,min,max,hypot,exp}=Math;
// A tangent driver acts on the velocity field, so all transported channels
// see the same guide. curve(u) can describe any open or closed stroke.
function guide(flow,curve,radius,speed,dt,samples=44){
 let a=curve(0);
 for(let i=1;i<=samples;i++){
  const b=curve(i/samples),dx=b.x-a.x,dy=b.y-a.y;
  const k=dt*speed*2.6/radius;
  flow.push((a.x+b.x)*.5,(a.y+b.y)*.5,radius,dx*k,dy*k);
  a=b;
 }
}
function collide(flow,w,h,x,y,dt,force=1){
 const r=min(w,h)*.096;
 for(const s of [-1,1]){
  const bank=s<0?w*.08:w*.92;
  guide(flow,u=>({x:bank+(x-bank)*u,y:y+s*r*.58*sin(PI*u)}),r,r*13*force,dt,16);
  for(const d of [-1,1]){
   const turn=x+s*r*1.85;
   flow.push(turn,y+d*r*1.8,r*1.43,0,0,-s*d*r*36*force*dt);
   flow.push(turn+s*r*1.3,y+d*r*3,r*1.35,s*r*24*force*dt,0);
  }
 }
}
class Tracers{
 constructor(w,h,n=3400,seed=912){
  this.w=w;this.h=h;this.random=FX.random(seed);
  this.sheet=FX.buffer(w,h);this.ctx=this.sheet.getContext('2d');
  this.points=Array.from({length:n},(_,i)=>({age:0,side:i%2?1:-1}));
 }
 draw(c,f,dt,spawn,life=3.3,colors=['#76faff','#ffc569']){
  const {ctx:g,w,h,random}=this;
  g.globalCompositeOperation='destination-out';
  g.fillStyle='rgba(0,0,0,'+(1-exp(-dt*3))+')';g.fillRect(0,0,w,h);
  g.globalCompositeOperation='lighter';g.lineCap='round';
  for(const p of this.points){
   if((p.age-=dt)<=0||p.x<0||p.x>w||p.y<0||p.y>h){
    const a=spawn(p.side,random);
    p.x=a.x;p.y=a.y;p.age=life*(.14+.86*random());
    p.bold=random()<.095;
   }
   const x=p.x/f.s+1,y=p.y/f.s+1;
   const dx=f.sample(f.u,x,y)*dt*f.s,dy=f.sample(f.v,x,y)*dt*f.s;
   g.strokeStyle=colors[p.side<0?0:1];g.lineWidth=p.bold?1.52:.75;
   g.globalAlpha=min(1,p.age*4)*min(1,hypot(dx,dy)/2)*(p.bold?.75:.33);
   g.beginPath();g.moveTo(p.x,p.y);p.x+=dx;p.y+=dy;g.lineTo(p.x,p.y);g.stroke();
  }
  g.globalAlpha=1;c.save();c.globalCompositeOperation='lighter';c.drawImage(this.sheet,0,0);c.restore();
 }
}
Object.assign(FX,{guide,collide,Tracers});
})(window.GuofengFX);
