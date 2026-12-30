(function(global){
'use strict';
const {min,max,cos,sin,exp,hypot,PI,floor,atan2}=Math;
const tau=2*PI;
const clamp=(x,lo=0,hi=1)=>max(lo,min(hi,x));
function random(seed=271){
 let n=seed;
 return ()=>{n=(n*16807)%2147483647;return n/2147483647};
}
function buffer(w,h){
 const el=document.createElement('canvas');
 el.width=Math.round(w);el.height=Math.round(h);
 return el;
}
function fade(start,end,x){
 const t=clamp((x-start)/(end-start));
 return t*t*(3-2*t);
}
function radial(ctx,x,y,r,color,alpha=1,ratio=1){
 if(r<=0||alpha<=0)return;
 ctx.save();ctx.translate(x,y);ctx.scale(1,ratio);
 ctx.globalAlpha*=clamp(alpha);
 const g=ctx.createRadialGradient(0,0,0,0,0,r);
 g.addColorStop(0,color);g.addColorStop(.23,color+'80');g.addColorStop(1,color+'00');
 ctx.fillStyle=g;ctx.fillRect(-r,-r,r*2,r*2);ctx.restore();
}
// Semi-Lagrangian fuel and heat share a projected velocity grid. Pressure
// removes divergence after the previous step's hot gases accelerate upward.
class Flame{
 constructor(width=152,height=200,seed=382){
  this.grid=new InkFlow.Flow(width,height);
  const f=this.grid;
  this.rand=random(seed);
  this.canvas=buffer(f.w,f.h);this.c=this.canvas.getContext('2d');
  this.img=this.c.createImageData(f.w,f.h);
  for(const key of ['fuel','heat','smoke','f1','h1','s1'])this[key]=new Float32Array(f.w*f.h);
  this.t=0;
 }
 feed(x,y,r,amount,wind=0){
  const f=this.grid,w=f.w,h=f.h;
  x*=w;y*=h;r=max(1,r*w);
  for(let j=max(1,floor(y-r*2));j<min(h-1,y+r*2);j++)
   for(let i=max(1,floor(x-r*2));i<min(w-1,x+r*2);i++){
    const k=j*w+i,q=exp(-((x-i)**2+(y-j)**2)/(r*r))*amount;
    this.fuel[k]=min(1.7,this.fuel[k]+q);
    this.heat[k]=min(1.8,this.heat[k]+q*.86);
    f.u[k]+=q*wind*w;f.v[k]-=q*h*.7;
   }
 }
 step(dt){
  const g=this.grid,{w,h}=g;
  this.t+=dt;
  for(let k=0;k<this.heat.length;k++){
   g.v[k]-=dt*h*(this.heat[k]*4.5+this.smoke[k]*.25);
   g.u[k]+=dt*w*this.heat[k]*(this.rand()-.5)*5;
  }
  g.step(dt);
  const p=this.img.data;
  for(let j=1;j<h-1;j++)for(let i=1;i<w-1;i++){
   const k=j*w+i,x=i-dt*g.u[k],y=j-dt*g.v[k];
   const heat=g.sample(this.heat,x,y),fuel=g.sample(this.fuel,x,y);
   const burn=min(fuel,dt*4.8*fade(.04,.45,heat));
   const top=fade(0,h*.14,j);
   this.f1[k]=(fuel-burn)*exp(-dt*.55)*top;
   const T=this.h1[k]=min(2,(heat+burn*1.39)*exp(-dt*3.75)*top);
   const smoke=this.s1[k]=(g.sample(this.smoke,x,y)+burn*.65)*exp(-dt*1.5)*top;
   const z=T*(.95+.11*this.rand());
   p[4*k]=40+216*fade(.035,.26,z);
   p[4*k+1]=24+34*fade(0,.35,z)+200*fade(.21,1.28,z);
   p[4*k+2]=40-36*fade(.04,.2,z)+206*fade(.94,1.72,z);
   p[4*k+3]=255*clamp(smoke*.5+fade(.035,.21,z));
  }
  [this.fuel,this.f1]=[this.f1,this.fuel];
  [this.heat,this.h1]=[this.h1,this.heat];
  [this.smoke,this.s1]=[this.s1,this.smoke];
  this.c.putImageData(this.img,0,0);
 }
 draw(ctx,x,y,w,h){
  ctx.save();ctx.drawImage(this.canvas,x,y,w,h);
  ctx.globalCompositeOperation='lighter';ctx.globalAlpha*=.27;
  ctx.drawImage(this.canvas,x-w*.04,y-h*.014,w*1.08,h*1.035);
  ctx.restore();
 }
}
// Point masses advanced by Verlet integration; pin the first, enforce
// length and a soft two-link bending constraint with alternating sweeps.
class Ribbon{
 constructor(n=52,length=480){
  this.rest=length/(n-1);this.n=n;this.nodes=[];this.t=0;
 }
 reset(x,y){
  this.nodes=Array.from({length:this.n},(_,j)=>({x:x-j*this.rest,y,ox:x-j*this.rest,oy:y}));
 }
 step(dt,x,y,wind=0,gravity=210){
  dt=clamp(dt,.001,.05);
  if(!this.nodes.length)this.reset(x,y);
  const sub=Math.ceil(dt*100),h=dt/sub;
  const p=this.nodes,fromX=p[0].x,fromY=p[0].y;
  const constrain=(i,j,length,stiffness)=>{
   const a=p[i],b=p[j],dx=b.x-a.x,dy=b.y-a.y,d=hypot(dx,dy);
   const k=stiffness*(d-length)/max(d,.0001)*(i===0?1:.5);
   if(i){a.x+=dx*k;a.y+=dy*k}
   b.x-=dx*k;b.y-=dy*k;
  };
  for(let m=1;m<=sub;m++){
   this.t+=h;
   const k=exp(-2.52*h)*h/(this.prevStep||h);
   this.prevStep=h;
   p[0].x=fromX+(x-fromX)*m/sub;p[0].y=fromY+(y-fromY)*m/sub;
   for(let i=1;i<p.length;i++){
    const a=p[i],vx=a.x-a.ox,vy=a.y-a.oy;
    a.ox=a.x;a.oy=a.y;
    a.x+=vx*k+h*h*(wind+330*sin(i*.28-this.t*4));
    a.y+=vy*k+h*h*(gravity+370*cos(i*.19-this.t*5.2));
   }
   for(let pass=0;pass<12;pass++){
    for(let i=0;i<this.n-2;i++)constrain(i,i+2,this.rest*2,.18);
    for(let j=0;j<this.n-1;j++){
     const i=pass%2?this.n-2-j:j;
     constrain(i,i+1,this.rest,1);
    }
   }
   for(let i=0;i<this.n-1;i++)constrain(i,i+1,this.rest,1);
  }
 }
 draw(c,width=23,colors=['#73121c','#ff4c29','#ffaf48','#bd191f']){
  const pairs=[];
  this.nodes.forEach((p,i,nodes)=>{
   const l=nodes[max(0,i-1)],r=nodes[min(i+1,nodes.length-1)];
   const angle=atan2(r.y-l.y,r.x-l.x);
   const d=width*(.75+.25*sin(i*.13))*(1-.52*i/nodes.length)*cos(this.t*3.1-i*.158);
   pairs.push([{x:p.x+sin(angle)*d,y:p.y-cos(angle)*d},{x:p.x-sin(angle)*d,y:p.y+cos(angle)*d}]);
  });
  c.save();
  for(let j=pairs.length-1;j>0;j--){
   const [a,b]=pairs[j],[d,e]=pairs[j-1];
   const g=c.createLinearGradient(a.x,a.y,b.x,b.y);
   colors.forEach((v,k)=>g.addColorStop(k/(colors.length-1),v));
   c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.lineTo(e.x,e.y);c.lineTo(d.x,d.y);c.closePath();
   c.fillStyle=g;c.fill();c.strokeStyle=g;c.lineWidth=1.25;c.stroke();
  }
  for(const t of [0,.13,.87,1]){
   c.beginPath();
   for(const [a,b] of pairs)c.lineTo(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t);
   c.strokeStyle=t===0||t===1?'#ffdc93':'#ffda8b72';c.lineWidth=1.15;c.stroke();
  }
  c.restore();
 }
}
// A historical pair of endpoints is enough to reconstruct each slice of a cut.
class Slash{
 constructor(life=.47){this.samples=[];this.life=life}
 push(t,hilt,tip){
  const last=this.samples[this.samples.length-1];
  if(last&&hypot(last.b.x-tip.x,last.b.y-tip.y)<1.2&&t-last.t<.04)return;
  this.samples.push({a:{x:hilt.x,y:hilt.y},b:{x:tip.x,y:tip.y},t});
  if(this.samples.length>150)this.samples.shift();
 }
 draw(c,time,tint='#15d5fc'){
  const s=this.samples;
  while(s.length&&s[0].t<time-this.life)s.shift();
  c.save();c.globalCompositeOperation='lighter';
  for(let j=1;j<s.length;j++){
   const prev=s[j-1],p=s[j],k=clamp(1-(time-p.t)/this.life);
   const a=p.a,b=p.b;
   const grad=c.createLinearGradient(a.x,a.y,b.x,b.y);
   grad.addColorStop(0,tint+'00');grad.addColorStop(.63,tint+'19');
   grad.addColorStop(.93,tint+'ad');grad.addColorStop(1,'#fffbd6');
   c.globalAlpha*=k*k*.8;
   c.fillStyle=grad;c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);
   c.lineTo(prev.b.x,prev.b.y);c.lineTo(prev.a.x,prev.a.y);c.closePath();c.fill();
   c.globalAlpha=k;
   for(let d of [1,.94,.78,.55]){
    c.strokeStyle=d===1?'#fffccd':tint+'68';
    c.lineWidth=d===1?2.6:1;
    c.beginPath();c.moveTo(prev.a.x+(prev.b.x-prev.a.x)*d,prev.a.y+(prev.b.y-prev.a.y)*d);
    c.lineTo(a.x+(b.x-a.x)*d,a.y+(b.y-a.y)*d);c.stroke();
   }
   c.globalAlpha=1;
  }
  c.restore();
 }
}
class Impact{
 constructor(){this.age=99;this.power=0}
 trigger(x,y,power=1){
  this.age=0;this.x=x;this.y=y;this.power=clamp(power,0,1.5);
 }
 step(dt){this.age+=dt;return dt*(.08+.92*fade(.04,.115,this.age))}
 apply(c){
  const t=this.age,a=(max(0,1-t/.56)*this.power)**2;
  const zoom=1+this.power*.084*exp(-t*9);
  c.translate(this.x||0,this.y||0);c.scale(zoom,zoom);
  c.translate(-(this.x||0)+a*14*sin(t*111),-(this.y||0)+a*9*sin(t*167));
 }
 draw(c,r){
  const t=this.age;
  if(t>=1)return;
  c.save();c.translate(this.x,this.y);c.globalCompositeOperation='lighter';
  radial(c,0,0,r,'#ff9333',exp(-t*6)*this.power);
  radial(c,0,0,r*2,'#fff9bd',exp(-t*11),.07);
  c.globalAlpha=(1-t)**3;
  for(let k=0;k<3;k++){
   c.strokeStyle=k===1?'#d78544':'#ffe7a3';
   c.lineWidth=1.2+k;c.beginPath();c.arc(0,0,max(0,r*(1-exp(-max(0,t-.045*k)*3.9))),0,tau);c.stroke();
  }
  for(let j=0;j<110;j++){
   const a=j*2.39996,d=r*(1-exp(-t*5))*(.4+.25*sin(j*513)+.31);
   c.strokeStyle=j%3?'#ff9446':'#ffe8bf';c.lineWidth=1.9+sin(a);
   c.beginPath();c.moveTo(d*cos(a),d*sin(a));c.lineTo(d*.76*cos(a),d*.76*sin(a));c.stroke();
  }
  c.restore();
 }
}
global.GuofengFX=Object.assign(global.GuofengFX||{},{random,buffer,fade,radial,Flame,Ribbon,Slash,Impact});
})(window);
