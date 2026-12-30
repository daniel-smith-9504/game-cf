// Original Canvas 2D implementation, adapted from 四季入墨 1.1.0.
(function(global){
'use strict';
const PI=Math.PI,TAU=PI*2,{sin,cos,sqrt,abs,floor,min,max,exp,atan2}=Math;
const clamp=(n,a,b)=>max(a,min(b,n)), mix=(a,b,t)=>a+(b-a)*t;


// Velocities in cells/second. A one-cell reflecting boundary keeps dye inside the view.
class Flow {
 constructor(width,height){
  this.force=1;this.curlStrength=88;
  this.s=max(min(width,height)/72,sqrt(width*height/9800));
  this.w=Math.ceil(width/this.s)+2;
  this.h=Math.ceil(height/this.s)+2;
  for(const k of ['u','v','a','b','p','q','curl','div']) this[k]=new Float32Array(this.w*this.h);
 }
 sample(f,x,y){
  const w=this.w;
  x=clamp(x,0,w-1.001);y=clamp(y,0,this.h-1.001);
  const i=(x|0)+w*(y|0);x-=x|0;y-=y|0;
  return mix(mix(f[i],f[i+1],x),mix(f[i+w],f[i+1+w],x),y);
 }
 push(x,y,r,dx,dy,spin=0,out=0){
  if(!(r>0)||!Number.isFinite(x+y+r+dx+dy+spin+out))return;
  const {s,w,h,u,v}=this;
  x=x/s+1;y=y/s+1;r/=s;
  const l=max(1,floor(x-2.3*r)),m=min(w-2,x+2.3*r),b=min(h-2,y+2.3*r);
  for(let j=max(1,floor(y-2.3*r));j<=b;j++)for(let i=l;i<=m;i++){
   const X=(i-x)/r,Y=(j-y)/r,k=j*w+i,g=exp(-X*X-Y*Y)/s*this.force;
   u[k]+=g*(dx-Y*spin+X*out);v[k]+=g*(dy+X*spin+Y*out);
  }
 }
 edges(f,sx,sy){
  const w=this.w,e=w*(this.h-1);
  for(let i=1;i<w-1;i++){f[i]=sy*f[i+w];f[e+i]=sy*f[e+i-w]}
  for(let i=w;i<e;i+=w){f[i]=sx*f[i+1];f[i+w-1]=sx*f[i+w-2]}
 }
 step(dt){
  let {u,v,w,h,a,b,p,q,div,curl}=this;
  const damp=exp(-.54*dt),end=(h-1)*w;
  this.edges(u,-1,1);this.edges(v,1,-1);
  for(let j=1;j<h-1;j++)for(let i=1;i<w-1;i++){
   const k=i+j*w,X=i-dt*u[k],Y=j-dt*v[k];
   a[k]=damp*this.sample(u,X,Y);b[k]=damp*this.sample(v,X,Y);
  }
  this.edges(a,-1,1);this.edges(b,1,-1);
  for(let i=w+1;i<end-1;i++)curl[i]=.5*(b[i+1]-b[i-1]-a[i+w]+a[i-w]);
  // Vorticity confinement compensates for numerical diffusion.
  for(let j=1;j<h-1;j++)for(let i=j*w+1;i<(j+1)*w-1;i++){
   const dx=abs(curl[i+1])-abs(curl[i-1]),dy=abs(curl[i+w])-abs(curl[i-w]);
   const spin=abs(curl[i]);
   const c=dt*.105*this.curlStrength*spin/(spin+2.7)*curl[i]/sqrt(dx*dx+dy*dy+.01);
   a[i]=clamp(a[i]+dy*c,-215,215);b[i]=clamp(b[i]-dx*c,-215,215);
   p[i]*=.79;
  }
  // Paired backward divergence and forward gradient form the five-point Laplacian.
  for(let j=1;j<h-1;j++){a[j*w]=0;a[(j+1)*w-2]=0}
  for(let i=1;i<w-1;i++){b[i]=0;b[end-w+i]=0}
  for(let j=1;j<h-1;j++)for(let i=j*w+1;i<(j+1)*w-1;i++)
   div[i]=a[i]-a[i-1]+b[i]-b[i-w];
  for(let n=0;n<10;n++){
   this.edges(p,1,1);
   for(let j=1;j<h-1;j++)for(let i=j*w+1;i<(j+1)*w-1;i++)
    q[i]=.25*(p[i-1]+p[i+1]+p[i-w]+p[i+w]-div[i]);
   let tmp=p;p=q;q=tmp;
  }
  this.edges(p,1,1);
  for(let j=1;j<h-1;j++)for(let i=j*w+1;i<(j+1)*w-1;i++){
   u[i]=a[i]-(p[i+1]-p[i]);v[i]=b[i]-(p[i+w]-p[i]);
  }
  this.edges(u,-1,1);this.edges(v,1,-1);
 }
}
const makeCanvas=(w,h)=>{
 const el=document.createElement('canvas');
 el.width=Math.round(w);el.height=Math.round(h);
 return el;
};
const context=el=>el.getContext('2d');
function randomSeed(start){
 let n=Math.abs(Math.floor(start))%2147483647||1;
 return ()=>{n=n*16807%2147483647;return n/2147483647};
}
const noiseSource=randomSeed(728);
const lattice=Float32Array.from({length:65536},noiseSource);
function noise(x,y){
 const i=floor(x),j=floor(y);
 const at=(a,b)=>lattice[(a&255)+((b&255)<<8)];
 let u=x-i,v=y-j;u*=u*(3-2*u);v*=v*(3-2*v);
 return mix(mix(at(i,j),at(i+1,j),u),mix(at(i,j+1),at(i+1,j+1),u),v);
}
function fiber(x,y){
 return noise(x*4,y*5)*.45+noise(x*13,y*14)*.28+noise(x*41,y*48)*.16+noise(x*120,y*167)*.11-.5;
}
// Optical density, mineral colour and the arrival of the new photograph
// are transported by the same velocity field as the suspended grains.
const minerals=[
 [[165,25,61],[255,142,134],[20,82,76]],
 [[0,72,89],[12,204,169],[8,48,67]],
 [[157,29,11],[255,149,22],[63,32,25]],
 [[23,43,77],[136,208,233],[15,49,65]]
];
function smooth(edge0,edge1,value){
 const x=clamp((value-edge0)/(edge1-edge0),0,1);
 return x*x*(3-2*x);
}
function pickup(image){
 const miniature=makeCanvas(120,144);
 const c=context(miniature);
 c.drawImage(image,0,0,120,144);
 return c.getImageData(0,0,120,144).data;
}
function sampleColor(data,u,v){
 const offset=4*(floor(clamp(v,0,.999)*144)*120+floor(clamp(u,0,.999)*120));
 return 'rgb('+data[offset]+','+data[offset+1]+','+data[offset+2]+')';
}
class InkRiver{
 constructor(w,h,seed=101){
  if(!(w>0&&h>0&&Number.isFinite(w+h)))throw RangeError('invalid size');
  this.w=w;this.h=h;this.unit=min(w,h);this.vel=new Flow(w,h);
  this.rng=randomSeed(seed);
  const scale=min(155/this.unit,sqrt(41000/(w*h)));
  const cols=this.cols=max(2,Math.ceil(w*scale)),rows=this.rows=max(2,Math.ceil(h*scale));
  this.ink=makeCanvas(cols,rows);
  this.alpha=makeCanvas(cols,rows);
  this.inkData=context(this.ink).createImageData(cols,rows);
  this.mask=context(this.alpha).createImageData(cols,rows);
  this.front=makeCanvas(w,h);
  // Two pigment densities, wet-front delay, and the original x/y of each
  // suspended fragment. The last two components transport actual imagery.
  this.a=new Float32Array(cols*rows*5);
  this.b=this.a.slice();
  this.fibers=new Float32Array(cols*rows);
  for(let k=0;k<this.fibers.length;k++){
   this.fibers[k]=fiber((k%cols)/cols*3,floor(k/cols)/rows*3)+.15*(this.rng()-.5);
  }
  this.traces=[];this.threads=[];this.level=0;this.season=0;this.lastTip=null;
  this.transition=false;this.limit=4400;
  this.grainCount=5000;
  this.palette(0);
 }
 palette(i){
  if(!Number.isInteger(i)||!minerals[i])throw RangeError('palette index must be 0..3');
  const src=this.pigment;
  const [dark,light,deep]=minerals[i];
  this.dark=src?dark.map((n,j)=>mix(n,src[j],.56)):dark;
  this.light=src?light.map((n,j)=>mix(n,min(255,src[j]*1.55+35),.36)):light;
  this.deep=deep.slice();this.season=i;
 }
 // Pencil and brush travel share the same injection code. Counter-rotating
 // impulses on either bank roll the wake into two distinct eddies.
 jet(x,y,dx,dy,r,amount=.45,spin=0){
  const velocity=this.vel;
  const speed=max(1,Math.hypot(dx,dy));
  const nx=-dy/speed,ny=dx/speed;
  velocity.push(x,y,r*1.22,dx,dy,spin);
  for(const side of [-1,1]){
   velocity.push(x+side*nx*r,y+side*ny*r,r*.78,0,0,side*speed*1.32);
   this.deposit(x+side*nx*r*.32,y+side*ny*r*.32,r*(side>0?1:.77),amount,side>0? .08:.96);
  }
  this.level=1;
 }
 deposit(x,y,r,amount=.4,tone=.5){
  if(!(r>0)||!Number.isFinite(x+y+r+amount+tone))return;
  tone=clamp(tone,0,1);
  amount=clamp(amount,0,2);
  this.level=1;
  const {cols,rows,w,h,a}=this;
  const cx=x*cols/w,cy=y*rows/h,radius=max(1,r*cols/w);
  const bottom=min(rows-1,cy+radius*1.75),right=min(cols-1,cx+radius*1.75);
  for(let j=max(0,floor(cy-radius*1.75));j<=bottom;j++){
   const v=(j-cy)/radius;
   for(let i=max(0,floor(cx-radius*1.75));i<=right;i++){
    const u=(i-cx)/radius,offset=(i+j*cols)*5;
    const k=amount*exp(-2*(u*u+v*v))*(.7+.6*this.rng());
    a[offset]=min(2,a[offset]+k*(1-tone));
    a[offset+1]=min(2,a[offset+1]+k*tone);
   }
  }
 }
 splash(x,y,dx,dy,pressure=1){
  const r=this.unit*.082*pressure;
  const speed=Math.hypot(dx,dy);
  const f=min(1,1.4*this.unit/max(speed,1));
  this.jet(x,y,dx*f,dy*f,r,.43,.48*this.unit);
  this.shed(x,y,r,115);
  if(this.threads.length<22)this.filaments(x,y,r*1.65,atan2(dy,dx),1,2);
 }
 shed(x,y,r,count){
  const rand=this.rng;
  for(let i=0;i<count;i++){
   const phi=rand()*TAU,offset=rand()*r;
   const X=x+cos(phi)*offset,Y=y+sin(phi)*offset;
   const gold=rand()<.43;
   const color=gold?(rand()<.45?'#ffedaa':'#ffa92b'):
    (this.photo?sampleColor(this.photo,X/this.w,Y/this.h):'rgb('+this.dark.join(',')+')');
   this.traces.push({x:X,y:Y,a:phi,size:.44+rand()**4*2.3,life:.56+rand()*1.55,color,gold});
  }
  if(this.traces.length>this.limit)this.traces.splice(0,this.traces.length-this.limit);
 }
 // A fine line is a chain of passive tracers. Subdivide while stretching
 // and break the stroke where separated particles no longer share a curl.
 filaments(cx,cy,r,rotation,sign,count){
  count=clamp(floor(count),0,28);
  this.threads.splice(0,max(0,this.threads.length+count-28));
  for(let j=0;j<count;j++){
   const points=[],spread=this.rng()*.25;
   for(let k=0;k<=135;k++){
    const t=k/135,phi=rotation+sign*(t*7.8+spread);
    const length=r*(.045+t*t*1.28+spread*.22);
    points.push({x:cx+length*cos(phi),y:cy+length*sin(phi)});
   }
   this.threads.push({points,life:1.25+this.rng()*.8,tone:j%4});
  }
 }
 drawThreads(c,dt,alpha){
  const scale=clamp(this.unit/425,.72,3);
  c.save();
  this.threads=this.threads.filter(line=>line.life>0);
  for(const thread of this.threads){
   const {points,tone}=thread;
   thread.life-=dt;
   for(const point of points)this.drift(point,dt);
   c.beginPath();
   let prev=points[0];
   c.moveTo(prev.x,prev.y);
   for(let i=1;i<points.length;i++){
    const q=points[i],dx=q.x-prev.x,dy=q.y-prev.y;
    const dist2=(dx*dx+dy*dy)/(scale*scale);
    if(dist2>1300)c.moveTo(q.x,q.y);
    else{
     c.lineTo(q.x,q.y);
     if(dist2>30&&points.length<360){
      points.splice(i,0,{x:(q.x+prev.x)*.5,y:(q.y+prev.y)*.5});i++;
     }
    }
    prev=q;
   }
   c.globalAlpha=.58*alpha*smooth(.18,1.34,thread.life);
   c.lineWidth=scale*(tone===0? .85:.44);
   c.strokeStyle=['#fff0b3dd','#ffa638b8','#fffbe6a6','#fff3a477'][tone];
   c.stroke();
  }
  c.restore();
 }
 flourish(cx,cy,r,rotation=0,sign=1,power=1){
  const {vel,unit}=this;
  this.filaments(cx,cy,r,rotation,sign,6);
  vel.push(cx,cy,r,0,0,sign*unit*1.39*power);
  for(let j=0;j<95;j++){
   const u=(j+1)/96,phi=rotation+sign*u*7.8;
   const radius=r*(.045+u*u*1.28),x=cx+radius*cos(phi),y=cy+radius*sin(phi);
   const width=r*(.026+.14*u)*(.6+this.rng()*.9);
   if(j%21===0)vel.push(x,y,r*.25,0,0,-sign*unit*.48*power);
   this.deposit(x,y,width,.32*power,.5+.49*cos(u*16));
   this.deposit(x+cos(phi)*width*.86,y+sin(phi)*width*.86,width*.22,.68*power,.98);
   this.shed(x,y,width*1.35,6);
  }
  this.level=1;
 }
 // Old and new image samples are paired at rest positions. Drag releases
 // them into the flow; the target colour settles first at the advancing edge.
 begin(index,from,to,x=.12,y=.48){
  this.palette(index);
  this.progress=0;
  const outgoing=pickup(from),incoming=pickup(to);
  this.photo=incoming;
  const {cols,rows,rng,unit}=this;
  const texture=makeCanvas(cols,rows);
  const tc=texture.getContext('2d',{willReadFrequently:true});
  tc.drawImage(from,0,0,cols,rows);
  this.before=tc.getImageData(0,0,cols,rows).data;
  tc.clearRect(0,0,cols,rows);tc.drawImage(to,0,0,cols,rows);
  this.after=tc.getImageData(0,0,cols,rows).data;
  this.transition=true;this.back=from;this.next=to;
  const dir=index%2===0?1:-1;
  this.lastTip=null;
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
   const u=i/cols,v=j/rows,k=j*cols+i;
   const dist=Math.hypot((u-x)*this.w,(v-y)*this.h)/Math.hypot(this.w,this.h);
   const arrival=.075+.55*dist+.29*(dir>0?u:1-u)+.09*sin(v*7+index)+this.fibers[k]*.24;
   this.a[k*5+2]=arrival;
   this.a[k*5+3]=i;
   this.a[k*5+4]=j;
  }
  this.grains=[];
  const count=this.grainCount;
  for(let j=0;j<count;j++){
   const u=rng(),v=rng(),sx=this.w*u,sy=this.h*v;
   const arrival=this.a[(floor(v*rows)*cols+floor(u*cols))*5+2];
   const phi=rng()*TAU;
   this.grains.push({
    x:sx,y:sy,sx,sy,start:clamp(arrival*.53+rng()*.07,.025,.52),
    end:clamp(.5+arrival*.4+rng()*.09,.54,.975),
    old:sampleColor(outgoing,u,v),newColor:sampleColor(incoming,u,v),
    size:.55+1.7*rng()**3,dx:unit*.067*cos(phi),dy:unit*.067*sin(phi)
   });
  }
  const origins=[[.31,.52,.78,.34],[.68,.58,.19,.39],[.41,.36,.77,.67],[.61,.41,.23,.62]][index];
  this.flourish(this.w*origins[0],this.h*origins[1],unit*.298,-1.7,dir,1.12);
  this.flourish(this.w*origins[2],this.h*origins[3],unit*.225,.55,-dir,1.05);
 }
 // Midpoint semi-Lagrangian advection at a higher resolution than pressure.
 step(dt){
  const {vel,cols,rows,w,h,a,b}=this;
  vel.step(dt);
  this.level*=exp(-dt*1.65);
  if(this.level<.006&&!this.transition){if(this.level>0)this.a.fill(0);this.level=0;return;}
  const decay=exp(-dt*(this.transition?1.75:2.15));
  const kx=w/cols/vel.s,ky=h/rows/vel.s;
  for(let y=0;y<rows;y++){
   const sy=y*ky+1;
   for(let x=0;x<cols;x++){
    const sx=x*kx+1;
    const hx=sx-vel.sample(vel.u,sx,sy)*dt*.5,hy=sy-vel.sample(vel.v,sx,sy)*dt*.5;
    const u=clamp(x-vel.sample(vel.u,hx,hy)*dt/kx,0,cols-1.001);
    const v=clamp(y-vel.sample(vel.v,hx,hy)*dt/ky,0,rows-1.001);
    const cell=(floor(v)*cols+floor(u))*5,base=cell+cols*5,idx=(y*cols+x)*5;
    const fx=u-floor(u),fy=v-floor(v);
    for(let ch=0;ch<(this.transition?5:2);ch++){
     const i=cell+ch,j=base+ch;
     const value=mix(mix(a[i],a[i+5],fx),mix(a[j],a[j+5],fx),fy);
     b[idx+ch]=ch>=2?value:decay*value;
    }
   }
  }
  this.a=b;this.b=a;
 }
 paint(c,alpha=1){
  if(this.level<.006&&!this.transition)return;
  const {w,h,a,inkData,mask,fibers,light,dark,deep,cols}=this;
  const pixels=inkData.data;
  const p=this.progress||0;
  for(let k=0;k<fibers.length;k++){
   const j=k*5,i=k*4;
   const noise=fibers[k];
   const first=a[j],second=a[j+1],density=first+second;
   const wet=(p*1.34-.09-a[j+2]-noise*.065);
   let edge=0;
   if(this.transition){
    mask.data[i+3]=255*smooth(-.035,.035,wet);
    edge=(1-smooth(.006,.088,abs(wet)))*smooth(0,.14,p);
   }
   const opacity=clamp(density*1.73+edge*.56,0,1);
   let texture=0,texel=0,blend=0;
   if(this.transition){
    const dx=a[j+3]-k%cols,dy=a[j+4]-floor(k/cols);
    const displacement=min(1,(dx*dx+dy*dy)*.005);
    texture=displacement*smooth(.035,.22,p)*(1-smooth(.57,.88,p));
    texture*=.38+.62*(1-smooth(.06,.34,abs(wet)));
    texel=4*(clamp(Math.round(a[j+3]+noise*2),0,cols-1)+cols*clamp(Math.round(a[j+4]+noise*2),0,this.rows-1));
    blend=smooth(-.11,.09,wet);
   }
   if(opacity+texture<.006){pixels[i+3]=0;continue}
   const ratio=second/(density+.0001);
   const grain=1+.48*noise;
   const filament=abs(first-(a[j-5]||0))+abs(second-(a[j-cols*5+1]||0));
   const highlights=clamp((filament-.033)*8,0,1);
   const rich=clamp((ratio-.08)*1.22+noise*.23,0,1);
   const shadow=clamp((density-.27)*1.65,0,.88)*(1-rich);
   for(let ch=0;ch<3;ch++){
    const body=mix(mix(dark[ch],light[ch],rich),deep[ch],shadow);
    let value=body*grain+highlights*(ch===2?62:122);
    if(texture>0){
     const suspended=mix(this.before[texel+ch],this.after[texel+ch],blend);
     const pigmentShare=clamp(opacity/(opacity+texture*.44),0,1);
     value=mix(suspended*(1+noise*.18),value,pigmentShare);
    }
    pixels[i+ch]=value;
   }
   pixels[i+3]=255*max(texture,opacity*clamp(.88+noise*.4,0,1));
  }
  if(this.transition){
   context(this.alpha).putImageData(mask,0,0);
   const fc=context(this.front);
   fc.globalCompositeOperation='source-over';fc.clearRect(0,0,w,h);fc.drawImage(this.next,0,0,w,h);
   fc.globalCompositeOperation='destination-in';fc.drawImage(this.alpha,0,0,w,h);
   c.drawImage(this.back,0,0,w,h);
   c.drawImage(this.front,0,0,w,h);
  }
  context(this.ink).putImageData(inkData,0,0);
  c.save();c.globalAlpha=alpha;
  c.drawImage(this.ink,0,0,w,h);c.restore();
 }
 drift(q,dt){
  const {vel}=this,x=q.x/vel.s+1,y=q.y/vel.s+1;
  const xmid=x+vel.sample(vel.u,x,y)*dt*.5;
  const ymid=y+vel.sample(vel.v,x,y)*dt*.5;
  q.x+=vel.sample(vel.u,xmid,ymid)*dt*vel.s;
  q.y+=vel.sample(vel.v,xmid,ymid)*dt*vel.s;
 }
 drawTraces(c,dt,alpha=1){
  this.drawThreads(c,dt,alpha);
  const scale=clamp(this.unit/435,.75,2.7);
  c.save();
  let valid=0;
  for(const q of this.traces){
   q.life-=dt;
   if(q.life<0)continue;
   this.traces[valid++]=q;
   const x=q.x,y=q.y;
   this.drift(q,dt);
   const size=q.size*scale;
   c.globalAlpha=alpha*min(q.life*1.6,1);
   c.fillStyle=q.color;
   c.fillRect(q.x,q.y,size,size);
   if(q.gold&&q.size>1.23){
    c.globalAlpha*=.64;
    c.fillRect(mix(q.x,x,.34),mix(q.y,y,.34),size*.8,size*.8);
    c.fillRect(mix(q.x,x,.7),mix(q.y,y,.7),size*.5,size*.5);
   }
  }
  this.traces.length=valid;
  if(this.transition){
   for(const q of this.grains){
    const t=(this.progress-q.start)/(q.end-q.start);
    if(t<=0||t>=1)continue;
    this.drift(q,dt);
    q.x+=q.dx*dt;q.y+=q.dy*dt;
    const settle=smooth(.53,1,t);
    const x=mix(q.x,q.sx,settle),y=mix(q.y,q.sy,settle);
    const size=q.size*scale*(.86+.55*sin(t*PI));
    c.globalAlpha=alpha*.9*sin(t*PI);
    c.fillStyle=t<.5?q.old:q.newColor;
    c.fillRect(x,y,size,.73*size);
   }
  }
  c.restore();
 }
 draw(c,dt,p,tip){
  const {unit,w,h}=this;
  if(!this.transition)return;
  p=clamp(p,0,1);
  const change=max(0,p-this.progress);
  this.progress=p;
  const direction=this.season%2===0?1:-1;
  const u=clamp(p*1.31,0,1);
  const x=tip?tip.x:w*(direction>0?u:1-u);
  const y=tip?tip.y:h*(.5+.147*sin(u*TAU+this.season*1.3));
  if(change>0&&p<.83){
   const prev=this.lastTip||{x,y};
   const force=min(1,change*28);
   this.jet(x,y,clamp(x-prev.x,-unit*.13,unit*.13)*7,
    clamp(y-prev.y,-unit*.13,unit*.13)*7,unit*.08,.31*force,direction*unit*.49*force);
   this.shed(x,y,unit*.14,110);
   this.lastTip={x,y};
  }
  this.step(dt);
  const alpha=1-smooth(.64,.99,p);
  this.paint(c,alpha);
  this.drawTraces(c,dt,alpha);
  if(p>=1){
   c.drawImage(this.next,0,0,w,h);
   this.transition=false;
   this.level=0;this.a.fill(0);this.traces.length=0;this.threads.length=0;this.grains=[];
   this.back=this.next=this.before=this.after=null;
  }
 }
}

global.InkFlow={River:InkRiver,Flow:Flow};
})(window);
