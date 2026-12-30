'use strict';
// All paths use the same camera and simulation time as the 3D scene.
// Hashes belong to the brush only. They never advance gameplay randomness.
const soot='#061c29', silkWhite='#fffbe5', amber='#ffbd42';
// Unit gradients are independent of screen size. The palette is fixed by the skills.
const glowColors=new Map(),tailColors=new Map();
function wash(x,y,r,c,opacity){
 if(r<1||opacity<=0||x+r<0||y+r<0||x-r>W||y-r>H)return;
 let light=glowColors.get(c);
 if(!light){
  light=ctx.createRadialGradient(0,0,0,0,0,1);
  light.addColorStop(0,c);light.addColorStop(1,c+'00');glowColors.set(c,light)
 }
 ctx.save();ctx.translate(x,y);ctx.scale(r,r);
 ctx.globalAlpha=min(1,opacity);ctx.fillStyle=light;ctx.fillRect(-1,-1,2,2);ctx.restore()
}
function spire(x,y,u,v,w,c,opacity){
 ctx.globalAlpha=clamp(opacity,0,1);ctx.fillStyle=c;ctx.beginPath();spikePath(x,y,u,v,w);ctx.fill()
}
function spikePath(x,y,u,v,w){
 let f=w/(sqrt(u*u+v*v)||1),dx=-v*f,dy=u*f;
 ctx.moveTo(x-.21*u,y-.21*v);ctx.lineTo(x+dx,y+dy);ctx.lineTo(x+u,y+v);ctx.lineTo(x-dx,y-dy);ctx.closePath()
}
function gleam(x,y,r,a){
 wash(x,y,r,amber,.33*a);
 spire(x,y,r*.85,-r*.39,r*.048,silkWhite,a);
 spire(x,y,-r*.78,r*.36,r*.041,silkWhite,a);
 spire(x,y,-r*.24,-r*.55,r*.052,silkWhite,a);
 spire(x,y,r*.25,r*.55,r*.052,silkWhite,a)
}
// A dry brush ribbon is a series of varying-width sections in the attack plane.
// Its two edges project independently so a tipped stroke narrows with perspective.
// Edge coordinates are transient. One ribbon is drawn completely before the next.
const frontX=new Float32Array(65),frontY=new Float32Array(65);
const edgeX=new Float32Array(65),edgeY=new Float32Array(65);
const taper=new Float32Array(65),edgeNoise=new Float32Array(130);
for(let i=0;i<=64;i++)taper[i]=Math.pow(max(.00001,sin(Math.PI*i/64)),.61)*(.47+.78*i/64);
function brushLayer(from,to,spread,col,opacity,alpha,j0,j1){
 ctx.fillStyle=col;ctx.globalAlpha=min(1,opacity*alpha);ctx.beginPath();
 for(let j=j0;j<=j1;j++){
  const f=from+edgeNoise[j]*spread;
  ctx.lineTo(frontX[j]+f*edgeX[j],frontY[j]+f*edgeY[j])
 }
 for(let j=j1;j>=j0;j--){
  const f=to+edgeNoise[65+j]*spread;
  ctx.lineTo(frontX[j]+f*edgeX[j],frontY[j]+f*edgeY[j])
 }
 ctx.closePath();ctx.fill()
}
function sweep(x,z,h,r,angle,span,width,color,alpha,tilt=0,seed=0,light=false){
 if(alpha<=.015||r<.05)return;
 const limit=(view.D-view.C*(z-r))*W/H/2.7;
 if(abs(x)>limit+r+1||z>6.7+r||z<-12-r)return;
 const n=light?(low?12:20):low?32:64,scale=project(x,h,z)[2],step=span/n;
 if(scale<=0)return;
 const dx=sin(step),dz=cos(step);
 let v=sin(angle),w=cos(angle);
 for(let i=0;i<=n;i++){
  const u=i/n,s=taper[Math.round(64*u)],d=r*(.91+.124*u)+width*sin(u*9+seed)*.061;
  const y=h+(u-.5)*tilt;
  let p=project(x+v*d,y,z+w*d);
  frontX[i]=p[0];frontY[i]=p[1];
  p=project(x+v*(d-width*s),y-.09*s,z+w*(d-width*s));
  edgeX[i]=p[0]-frontX[i];edgeY[i]=p[1]-frontY[i];
  edgeNoise[i]=hash(i,seed,198)-.5;edgeNoise[65+i]=hash(i,seed,59)-.5;
  const next=v*dz+w*dx;w=w*dz-v*dx;v=next
 }
 function layer(from,to,spread,col,opacity,j0=0,j1=n){
  brushLayer(from,to,spread,col,opacity,alpha,j0,j1)
 }
 layer(-.13,1.36,.31,soot,.19);
 layer(-.043,1.05,.34,soot,.94);
 layer(-.013,.765,.181,color,.96);
 const mid=floor(n*.54);
 let core=light?silkWhite:ctx.createLinearGradient(frontX[0],frontY[0],frontX[mid],frontY[mid]);
 if(!light){core.addColorStop(0,color);core.addColorStop(.51,silkWhite);core.addColorStop(1,'#fffcec')}
 layer(.083,.375,.086,core,.96);
 if(!light){
 layer(.37,.52,.166,silkWhite,.29);
 layer(.52,.579,.132,soot,.28,3,n-3);
 layer(.16,.191,.01,color,.56,1,floor(n*.7));
 }
 layer(-.23,-.195,.007,color,.91,3,n-2);
 if(!light){
  for(let i=0;i<(low?5:14);i++){
   let offset=.34+hash(i,seed,9)*1.071,start=floor(hash(i,seed,43)*n*.59);
   layer(offset,offset+.017+.029*hash(i,seed,6),.018,i%3?soot:silkWhite,.69,start,min(n,start+floor(n*.41)))
  }
  for(let pass=0;pass<2;pass++){
   ctx.beginPath();
   for(let j=0;j<(low?18:48);j++){
    if((j%4===0)!==(pass===1))continue;
    const id=floor(hash(j,seed,82)*n),f=(j%2?1:-1)*(.26+hash(j,seed,4)*1.28);
    const l=(.009+.04*hash(j,seed,67))*scale,X=frontX[id]+edgeX[id]*f,Y=frontY[id]+edgeY[id]*f;
    ctx.moveTo(X+l,Y);ctx.arc(X,Y,l,0,TAU)
   }
   ctx.globalAlpha=.88*alpha;ctx.fillStyle=pass?amber:soot;ctx.fill()
  }
 }
 const tip=Math.round(n*.9375);gleam(frontX[tip],frontY[tip],scale*width*.89,alpha)
}
function strokeRing(x,z,r,h,c,opacity,thick,angle=0,arc=TAU){
 const f=project(x,h,z)[2];
 if(f<=0||r<=0||opacity<=0)return;
 ctx.globalAlpha=min(opacity,1);ctx.strokeStyle=c;ctx.lineWidth=max(.6,f*thick);ctx.beginPath();
 // Short broken seals need only a handful of points, not an entire circle.
 const n=clamp(Math.ceil(arc*sqrt(f*r)*.63),3,72),ds=sin(arc/n),dc=cos(arc/n);
 let si=sin(angle),co=cos(angle);
 for(let i=0;i<=n;i++){
  const p=project(x+si*r,h,z+co*r);ctx.lineTo(p[0],p[1]);
  const a=si*dc+co*ds;co=co*dc-si*ds;si=a
 }
 ctx.stroke()
}
function flashStrike(x,y,a,len,w,c,full,bright){
 // Point follows the centre of the hurt volume. Only the tail is decorative.
 if(len<1||x<-len||x>W+len||y<-len||y>H+len)return;
 ctx.save();ctx.translate(x,y);ctx.rotate(a);
 let fade=tailColors.get(c);
 if(!fade){
  fade=ctx.createLinearGradient(-1,0,0,0);
  fade.addColorStop(0,c+'00');fade.addColorStop(.54,c+'b0');fade.addColorStop(1,silkWhite);
  tailColors.set(c,fade)
 }
 ctx.save();ctx.scale(len,w);ctx.globalAlpha=.93;
 ctx.fillStyle=fade;ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(-.4,-1.34,-1,-.23);
 ctx.quadraticCurveTo(-.46,1.12,0,0);ctx.fill();ctx.restore();
 let l=len*.595;
 spire(-.37*l,0,l*.514,0,w*.37,soot,.94);
 spire(-.32*l,0,l*.49,0,w*.245,c,1);
 spire(-.31*l,0,l*.477,0,w*.086,silkWhite,1);
 spire(-.35*l,-w*.43,-len*.41,-w*.41,.76,c,.79);
 if(full){
  spire(-l*.444,0,0,-w*.67,w*.104,amber,1);spire(-l*.444,0,0,w*.67,w*.109,amber,1);
  spire(-l*.41,0,-l*.344,0,w*.132,amber,.95)
 }
 if(bright)gleam(0,0,w*1.76,.89);
 ctx.restore()
}
// Compute particle directions once, only for visible hits. Positions remain
// analytic in simulation time so pausing never advances or duplicates a burst.
function prepareParticles(hit,seed){
 const p=hit.particles;
 if(hit.dead)for(let j=0;j<18;j++){
  const d=hit.a+(hash(j,seed,126)-.5)*4.45,l=.184+hash(j,seed,826)*.74;
  p[j]=sin(d)*l;p[j+18]=cos(d)*l;p[j+36]=.013+hash(j,seed,93)*.042
 }
 for(let j=0;j<11;j++){
  const d=hit.a+(hash(j,seed,333)-.5)*5.3,l=.45+.82*hash(j,seed,449);
  p[j+54]=l*sin(d);p[j+65]=l*cos(d)
 }
 hit.ready=true
}
const stainX=new Float32Array(34),stainY=new Float32Array(34);
for(let j=0;j<34;j++){stainX[j]=cos(TAU*j/34)*1.32;stainY[j]=sin(TAU*j/34)}
function spill(hit,g,time,rich){
 let q=time-hit.t;if(q>.69)return;
 let dead=hit.dead,c=hit.c,seed=floor(hit.seed*907),a=hit.a;
 let [x,y,s]=project(hit.x-g.x,.67,hit.z-g.z);
 if(x<-s||x>W+s||y<-s||y>H+s||s<=0)return;
 if(!hit.ready)prepareParticles(hit,seed);
 const p=hit.particles;
 const f=s*hit.force,u=min(1,.09+q*3.25),rad=f*(1-(1-u)**3),fade=max(0,1-q*1.47);
 if(dead){
  ctx.save();ctx.translate(x,y+s*q*.69);ctx.rotate(-a+1.57);ctx.scale(rad,rad*.72);
  ctx.globalAlpha=fade*.78;ctx.fillStyle=soot;ctx.beginPath();
  for(let j=0;j<34;j++){
   let w=.124+.294*hash(j,seed,23);
   ctx.lineTo(w*stainX[j],w*stainY[j])
  }
  ctx.fill();ctx.restore();
  for(let j=0;j<(rich?18:7);j++){
   const dx=p[j]*rad,dy=p[j+18]*rad;
   let X=x+dx,Y=y+dy*.67+q*q*f*.71,b=p[j+36];
   if(j%3===0)spire(X,Y,.22*dx,.19*dy,b*f*.54,soot,fade);
   else{ctx.globalAlpha=fade;circle(X,Y,max(.4,b*f),j%5?soot:c,true)}
  }
 }
 if(q<.34){
  let k=1-q/.34;
  if(hit.force>1.5||seed%4===1){
   ctx.save();ctx.translate(x,y);ctx.rotate(seed*.747);
   gleam(0,0,(.57+.19*sin(seed))*k*f,k);ctx.restore()
  }else{
   let d=seed*.864;
   spire(x,y,.48*k*f*sin(d),.48*k*f*cos(d),.035*k*f,silkWhite,k)
  }
  for(let pass=0;pass<2;pass++){
   ctx.beginPath();
   for(let j=0;j<(rich?11:5);j++){
    if((j%3===0)!==(pass===1))continue;
    const dx=rad*p[j+54],dy=rad*p[j+65];
    spikePath(x+dx,y+dy+.12*q*f,dx*.55*k,dy*.55*k,k*f*.026)
   }
   ctx.fillStyle=pass?silkWhite:amber;ctx.globalAlpha=k;ctx.fill()
  }
 }
}
function lightningPath(f,g,x,z,q){
 let progress=clamp((q-f.b*.042)*5.8,0,1);
 if(!progress)return;
 let [u,v,zoom]=project(x,1,z),[X,Y]=project(f.r-g.x,1,f.a-g.z);
 let dx=X-u,dy=Y-v,len=Math.hypot(dx,dy),n=clamp(Math.ceil(len/16),6,28);
 let w=clamp(H/720,.53,1.8);
 ctx.beginPath();ctx.moveTo(u,v);
 let seed=floor((f.x+f.z)*42)+floor(f.left*14);
 for(let j=1;j<=n;j++){
  let k=j/n*progress,s=(hash(j,seed,2)-.5)*sin(k*Math.PI)*min(39,len*.18)/max(1,len);
  let a=u+k*dx+dy*s,b=v+k*dy-dx*s;
  ctx.lineTo(a,b);
  if(j%5===3&&!low){
   ctx.lineTo(a+(dx-dy)*.158,b+(dy+dx)*.128);ctx.moveTo(a,b)
  }
 }
 ctx.globalAlpha=min(1,1.52*(1-q));
 ctx.lineWidth=8*w;ctx.strokeStyle=soot;ctx.stroke();
 ctx.lineWidth=5.6*w;ctx.strokeStyle=f.color;ctx.stroke();
 ctx.lineWidth=1.85*w;ctx.strokeStyle=silkWhite;ctx.stroke()
 if(progress===1)gleam(X,Y,zoom*.68,1-q)
}
function cast(f,g){
 let x=f.x-g.x,z=f.z-g.z,b=f.left/f.life,q=1-b,c=f.color,r=f.r;
 if(f.k==='seal'){
  const id=f.a,rise=sin(q*Math.PI),h=.11+rise*.38;
  trailingSilk(x,z,r,q,c,22+id,f.b?45:27);
  if(f.b)sealScript(x,z,r*.89,.32*q,b,c);
  if(id===0){
   for(let i=0;i<4;i++){
    const t=i*1.57+q*5.4;
    sweep(x,z,h,r*(.16+.82*b),t,2.11,.52,c,b,.63,i*19,true);
    sweep(x,z,.16,r*(.32+.57*b),t-.28,1.89,.21,ivory,b,.22,i*11,true)
   }
  }else if(id===3){
   for(let i=0;i<3;i++)sweep(x,z,.18+i*.43,1.47+.21*rise,q*4+i*1.86,4.95,.31,c,b,.61,31+i,true)
  }else{
   const count=id===2?12:id===5?8:6;
   for(let i=0;i<count;i++){
    const a=i*TAU/count+q*(id===5?.47:.18),d=r*(id===5?.28:.74)*(1-b*b*b);
    const [u,v,w]=project(x+sin(a)*d,.19,z+cos(a)*d);
    if((id===2||id===5)&&glDraw){if(!(i%2))gleam(u,v,w*(.23+.36*rise),b);continue}
    if(id===2)spire(u,v,w*.48*sin(a),-w*rise*(1+i%3*.27),w*.156,i%2?c:ivory,b);
    else if(id===5)spire(u,v,w*1.33*sin(a),w*(.83*cos(a)-rise*.78),w*.39,i%2?c:ivory,b);
    else gleam(u,v,w*rise*.39,b)
   }
  }
  for(let i=0;i<3;i++){
   const a=i*TAU/3+q*2.51;
   strokeRing(x,z,r*(1-b*b*b),.112,soot,b*.8,.122,a,1.82);
   strokeRing(x,z,r*(1-b*b*b),.122,f.b?gold:c,b,.063,a,1.82)
  }
  return
 }
 if(f.k==='read'){
  for(let i=0;i<3;i++)sweep(x,z,.42+q*.73,1.09+q*1.27,i*TAU/3+q*3.45,1.94,.225,c,b,.129,14,true);
  return
 }
 if(f.k==='foot'){ripplingStep(g,f,x,z,q,b);return}
 if(f.k==='strikeLine'){traceStrike(g,f,x,z,q,b);return}
 if(f.k==='chord'||f.k==='note'){schoolArt(g,f);return}
 if(f.k==='bloomVine'){
  for(let i=0;i<8;i++){
   let a=i*TAU/8;
   const [u,v,w]=project(x+sin(a)*r*.65,.08,z+cos(a)*r*.65);
   spire(u,v,-sin(a)*w*.34,-q*b*w*5.8,w*.082,i%2?ivory:c,b)
  }
  return
 }
 if(f.k==='bolt'){lightningPath(f,g,x,z,q);return}
 if(abs(x)>18||z<-19||z>10)return;
 if(f.k==='slice'){
  let wide=r>3,turn=wide?4.98:2.94,spin=1-(1-q)**3;
  let angle=f.a-f.b*(turn*.51+.85)+f.b*(spin*1.31+q*1.86);
  let arc=f.b*turn*(.41+sin((q*.69+.084)*Math.PI)*.62),size=r*(.68+.325*spin);
  sweep(x,z,1.04,size,angle,arc,wide?.975:.638,c,min(1,1.62*b),f.b*.95,22+floor(f.a*19));
  if(!low&&f.life>.21)trailingSilk(x,z,size,q,c,17+floor(f.a*39),wide?17:11);
  if(wide)sweep(x,z,.39,size*.817,angle+3.08,arc*.798,.39,amber,b,-.4,71,true)
 }else if(f.k==='wave'||f.k==='ripple'){
  let u=r*(1-b*b*b);
  if(f.k==='ripple'){
   strokeRing(x,z,u,.05,ivory,b*.74,.029);
   strokeRing(x,z,u*.61,.04,'#09646a',b*.7,.016,g.t,3.41);
  }else{
   strokeRing(x,z,u,.12,soot,b*.68,.114);
   strokeRing(x,z,u,.13,c,min(1,b*1.7),.072);
   for(let j=0;j<3;j++)strokeRing(x,z,u*(.987-j*.027),.138,silkWhite,b,.021+j*.011,q*3+j*2.4,2.56)
  }
 }else if(f.k==='lotus'){
  let [u,v,s]=project(x,.046,z);
  wash(u,v,r*s,c,.38*b);
  for(let j=0;j<9;j++){
   let a=j*TAU/9+q*2,t=s*r*.61;spire(u+sin(a)*t*.42,v+cos(a)*t*.25,t*sin(a),t*.63*cos(a),t*.211,j%2?ivory:c,.72*b)
  }
 }else if(f.k==='fall'){
  let [u,v,s]=project(x,.012,z);
  flashStrike(u,v+(1-min(1,q*6))*-s*r,Math.PI*.5,s*r*b,s*.49,c,true,true);
  if(q>.12)sweep(x,z,.39,1.99*(1-b*b),f.a+q*4,4.93,.56,c,b,.4,43,true)
 }
}

function thousandSwords(g){
 const warning=g.route?.phase==='duel'&&g.route.used;
 let x=g.nova.x-g.x,z=g.nova.z-g.z,t=g.t-g.nova.t,fade=clamp(1.6-t*1.55,0,1);
 let [u,v,f]=project(x,.14,z),r=3.47+.67*(1-Math.exp(-t*10))+.8*t;
 let clockwise=t*2.69;
 const phase=clamp(t/1.07,0,1);
 if(warning)fade*=.55;
 else trailingSilk(x,z,r*1.39,phase,gold,94,64);
 sealScript(x,z,r*1.04,-.76*clockwise,fade,amber);
 if(!low){
  for(let i=0;i<5;i++){
   const a=TAU*i/5-clockwise*.92;
   sweep(x,z,.176,r*(1.21-.46*phase),a,1.047,.175,ivory,fade*.71,.25,54+i,true)
  }
 }
 // Golden seals ride the wave front, interrupted by the black brush tips.
 for(let [h,c,w] of [[.94,soot,.083],[.94,amber,.028],[1,ivory,.013],[.763,amber,.014]]){
  strokeRing(x,z,r*h,.13,c,fade,w)
 }
 for(let i=0;i<16;i++){
  let a=i*TAU/16+clockwise;
  strokeRing(x,z,r*.84,.125,amber,fade,.051,a,.239);
  strokeRing(x,z,r*.868,.128,ivory,fade,.028,a,.132);
  let p=project(x+sin(a)*r,.19,z+cos(a)*r);
  spire(p[0],p[1],f*.51*sin(a),f*.42*cos(a),.064*f,amber,fade)
 }
 for(let i=0;i<3;i++){
  let a=i*TAU/3+clockwise*1.45;
  sweep(x,z,.41,r*1.22,a,2.31,.741,amber,fade,.48,82+i,true)
 }
 if(!warning&&t<.45)sweep(x,z,.65,2.82+2.8*t,t*9,4.08,.74,'#ff5218',1-t/.45,-.85,11);
 for(let j=0;j<18;j+=low||warning?2:1){
  let q=(t-.03-(j%6)*.067)*2.62;
  if(q<=0||q>1)continue;
  let a=TAU*j/18,d=4.64+(j%3)*.88,peak=clamp(1-q*2.74,0,1);
  let X=x+sin(a)*d,Z=z+cos(a)*d;
  const [px,py,sz]=project(X,.065+peak*peak*4.8,Z);
  if(!glDraw||peak>.02){
   flashStrike(px,py,Math.PI*.5,sz*(glDraw?2.1:4.6)*(1-q),sz*.266*(1-q),'#ffb02a',true,true)
  }
  if(!peak){
   const power=max(0,1-(q-.365)*1.76);
   strokeRing(X,Z,.16+(1-power)*1.17,.136,ivory,power,.041);
   gleam(px,py,.79*sz*power,power);
   if(!low&&power>.27)for(let k=0;k<5;k++){
    const t=k*2.39+a,ln=(1-power)*sz;
    spire(px+sin(t)*ln,py+cos(t)*ln*.63,sin(t)*sz*.23,-sz*(.26+.22*sin(k)),sz*.032,k%2?amber:soot,power)
   }
  }
 }
}
function brushBack(x,y,fs,w,h){
 ctx.fillStyle=soot;let opacity=ctx.globalAlpha;
 for(let i=0;i<16;i++){
  let b=h*((i/15)*2-1),d=sin(i*18),l=w*(.79+.2*sin(7*i));
  ctx.globalAlpha=opacity*(.61+.28*d);ctx.beginPath();
  ctx.moveTo(x-fs*l,y+b*fs);ctx.lineTo(x+fs*w*(.86+.23*d),y+fs*(b*.83-.28));ctx.lineTo(x+fs*(w-.86+d*.68),y+fs*(b+.072));ctx.lineTo(x-fs*(l-.23),y+fs*(b+.28));ctx.fill()
 }
 ctx.globalAlpha=opacity
}
function drawStreak(o,fs){
 let k=o.streak/.55;
 ctx.save();ctx.translate(W*.093,H*.296);ctx.rotate(-.101);
 ctx.scale(1+k*.14,1+k*.14);
 ctx.transform(1,0,-.17,1,0,0);
 brushBack(0,0,fs,3.71,1.14)
 ctx.textBaseline='middle';ctx.textAlign='center';
 ctx.font='italic 900 '+(fs*2.19)+'px Georgia';ctx.fillStyle=k>.76?'#fff1ac':'#ffcb5b';ctx.fillText(o.combo,0,0);
 ctx.font='bold '+fs*.94+'px KaiTi,serif';ctx.fillStyle=ivory;ctx.fillText('连斩',fs*2.59,0);
 ctx.restore()
}
function paintCombat(o){
 ctx.save();ctx.lineJoin='round';ctx.lineCap='round';
 let t=o.t,small=low||o.mobs.length>64;
 // Subtle movement in the water and wind. All warning markers are drawn last.
 if(!o.route||o.route.phase==='field')for(let m of o.marks){
  if(m.used)continue;
  let x=m.x-o.x,z=m.z-o.z;
  if(abs(x)>16||abs(z)>12)continue;
  strokeRing(x,z,1.9,.035,amber,.89,.034);
  strokeRing(x,z,1.9+.43*(t%1),.035,ivory,.87*(1-t%1),.022)
 }
 for(let m of o.tiles){
  let x=m.x-o.x,z=m.z-o.z;
  if(abs(x)>15||abs(z)>11||m.k>2)continue;
  if(o.land===0||o.land===6){
   const r=m.s*(1.51+.119*sin(t*2+x));
   for(let h=0;h<(small?2:5);h++){
    const phase=(t*.39+h*.223)%1;
    strokeRing(x,z,r*(.84+.46*phase),.053,h%2?ivory:'#daf9f6',.62*(1-phase),.018+.017*(1-phase),h*2.34+x+t*.33,2.72+.72*sin(h))
   }
  }
 }
 for(let j=0;j<(small?27:74);j++){
  let a=j*2.35+t*.82;
  let x=(j*54.2+t*.993)%27-13,z=sin(j*5.1)*10;
  let [u,v,f]=project(x,3.7-((j*.713+t*.57)%3.69),z);
  if(u>W||u<0||v>H||v<0)continue;
  let l=f*(.089+.061*sin(j*24));
  if(o.land===2||o.land===3||o.land===5||o.land===7){
   ctx.globalAlpha=.78;circle(u,v,l*.244,o.land===3?gold:ivory,true);
   if(o.land===3&&j%4===0)wash(u,v,l*1.85,amber,.433);continue
  }
  let c=o.land===4?'#387236':o.land===6?'#ffbddc':j%4===1?amber:'#ce2a14';
  spire(u,v,l*cos(a),l*sin(a),l*.27,c,.93);
  spire(u,v,l*.63*cos(a+1),l*.63*sin(a+1),l*.21,c,.87);
  spire(u,v,l*.64*cos(a-1),l*.64*sin(a-1),l*.216,c,.87)
 }
 strokeRing(0,0,.748,.042,'#ffe490',.65,.023,t*.35,5.48);
 if(o.safe>.12)strokeRing(0,0,.895,.12,'#f9ffd5',min(1,o.safe*3),.061,t*4,4.867);
 for(let p of o.drops){
  let [x,y,f]=project(p.x-o.x,.29+.08*sin(t*4+p.x-o.x),p.z-o.z);
  if(f<=0||x<0||x>W||y<0||y>H)continue;
  if(!small)wash(x,y,f*.37,'#5affd7',.38);
  if(p.pull&&(!small||p.n>1)){
   const dx=p.x-o.x,dz=p.z-o.z,l=min(.38,1.08/(Math.sqrt(dx*dx+dz*dz)||1));
   spire(x,y,f*dx*l,f*dz*l*view.S,f*.038,p.n>1?amber:'#baffeb',.56)
  }
  spire(x,y,0,-f*.137,f*.045,'#fffdd2',.93)
 }
 if(o.drift.length){
  for(let h of o.drift){
   let [x,y,f]=project(h.x-o.x,1,h.z-o.z),v=1-(t-h.t)/.29;
   spire(x,y,-f*sin(h.a),-f*.7*cos(h.a),f*.235,soot,max(0,v*.41));
   spire(x,y,-1.3*f*sin(h.a),-f*cos(h.a),f*.059,'#c2fff5',v)
  }
 }
 let visibleImpacts=0;
 for(let j=o.impacts.length-1;j>=0;j--){
  let h=o.impacts[j];
  if(visibleImpacts>(small?14:27)&&h.force<2)continue;
  if(abs(h.x-o.x)>14||abs(h.z-o.z)>11)continue;
  spill(h,o,t,visibleImpacts++<8&&!small)
 }
 for(let f of o.fx)if(f.k!=='slice')cast(f,o);
 if(o.nova)thousandSwords(o);
 if(o.drawTotal>0){
  const ratio=1-o.draw/o.drawTotal;
  for(let j=-1;j<=1;j++){
   let a=o.dir+j*.745,pt=project(sin(a)*(2.12-ratio),1,cos(a)*(2.12-ratio));
   gleam(pt[0],pt[1],pt[2]*(.29+.15*ratio),.38+.58*ratio)
  }
 }
 for(let s of o.shots){
  if(s.bad)continue;
  let x=s.x-o.x,z=s.z-o.z;
  if(abs(x)>(view.D-view.C*z)*W/H/2.7+4||z>10||z<-15)continue;
  const dx=sin(s.a),dz=cos(s.a);
  let [u,v,f]=project(x,.798,z),p=project(x-dx,.798,z-dz);
  let r=clamp((t-s.born)*s.v,.01,s.size*2.8+1.024);
  if(o.flash&&s.c==='#ffd56a'&&r<1.08)continue;
  if(s.returning)fanInk(x,z,t,s.c);
  else if(s.arrow)arrowInk(u,v,atan2(v-p[1],u-p[0]),f);
  else flashStrike(u,v,atan2(v-p[1],u-p[0]),r*f,f*min(.416,.105+s.size*.203),s.c,s.size>.31,!small&&s.size>.54)
 }
 if(o.learn.ring)for(let j=0;j<=o.learn.ring+(synergy(o,'ring')?1:0);j++){
  let b=ringAngle(o,j);
  sweep(0,0,.82,2.74,b-.81,1.11,.263,amber,.93,.184,18,true)
 }
 for(let f of o.fx)if(f.k==='slice')cast(f,o);
 if(o.route)paintRoad(o);
 for(let m of o.mobs){
  if(o.route&&m.boss||!m.boss&&m.k!==2&&!m.elite||m.cast>.8)continue;
  let x=m.x-o.x,z=m.z-o.z,v=1-m.cast/.8;
  if(m.boss){
   strokeRing(x,z,3.5,.07,soot,.87,.116);
   strokeRing(x,z,3.5,.08,'#ff2339',1,.078);
   strokeRing(x,z,3.5*v,.08,'#ff3744',.62,.18)
  }
  let [u,w,f]=project(x,m.boss?3.3:1.55,z);
  wash(u,w,.56*f,'#ff1827',.92);gleam(u,w,.51*f,v)
 }
 for(let s of o.shots)if(s.bad){
  let [u,v,f]=project(s.x-o.x,.524,s.z-o.z);
  if(f<0)continue;
  wash(u,v,f*.57,'#ff164a',.89);
  ctx.globalAlpha=1;
  circle(u,v,f*.266,'#420628',true);circle(u,v,f*.227,'#ff1251',true);circle(u,v,f*.126,'#fff6ae',true)
 }
 ctx.restore()
 if(o.nova&&t-o.nova.t<.65&&o.route?.phase!=='duel'){
  let v=t-o.nova.t;
  ctx.save();ctx.globalAlpha=min(1,(.65-v)*5);
  let f=H*.047;
  brushBack(W*.5,H*.245,f,4.33,.71);
  label(W*.5,H*.245,'万 剑 归 宗','#ffdc8b',f);ctx.restore()
 }
}

// Frame-invariant placement prevents flicker. Positions are functions of elapsed
// spell time; no extra particles or timers enter the combat simulation.
function trailingSilk(x,z,r,t,inkColor,seed,count=27){
 const opacity=sin(Math.PI*t);if(opacity<=0)return;
 const n=low?8:count;
 for(let i=0;i<n;i++){
  const a=i*2.399+seed+t*(.24+.63*hash(i,seed,7));
  const d=r*(.38+.71*hash(i,seed,9))*(1-(1-t)**3);
  const h=.12+(1.1+hash(i,seed,13)*2.27)*t*(1-t)*3.22;
  const [u,v,f]=project(x+sin(a)*d,h,z+cos(a)*d);
  if(f<=0||u<0||u>W||v<0||v>H)continue;
  const w=(.043+.126*hash(i,seed,19))*f;
  const ax=w*sin(a+i+t*4.1),ay=w*cos(a+i+t*3.57);
  const c=i%5===0?soot:i%3===1?gold:i%3===0?ivory:inkColor;
  if(i%8===0&&!low)gleam(u,v,w*2.63,opacity);
  else{
   ctx.globalAlpha=opacity*.91;ctx.fillStyle=c;ctx.beginPath();
   ctx.moveTo(u-ax,v-ay);ctx.quadraticCurveTo(u-ay*.89,v+ax*.78,u+ax*1.3,v+ay*1.3);ctx.quadraticCurveTo(u+ay*.31,v-ax*.28,u-ax,v-ay);ctx.fill()
  }
 }
}
function sealScript(x,z,r,rot,alpha,c){
 // Broken concentric brush tracks and eight trigram groups projected on water.
 for(let i=0;i<8;i++){
  const a=i*Math.PI/4+rot;
  strokeRing(x,z,r,.106,soot,alpha*.81,.137,a,.695);
  strokeRing(x,z,r,.114,c,alpha,.052,a,.71);
  if(low)continue;
  for(let n=0;n<3;n++){
   const d=r*(.783+.043*n);
   if(i&(1<<n)){
    strokeRing(x,z,d,.117,ivory,alpha,.066,a+.199,.13);
    strokeRing(x,z,d,.117,ivory,alpha,.066,a+.387,.13)
   }else strokeRing(x,z,d,.117,ivory,alpha,.066,a+.199,.318)
  }
 }
}
function windVane(o,m,x,z,h,col,strength){
 const t=o.t;
 if(strength<.01)return;
 const count=low?6:12;
 for(let n=0;n<count;n++){
  const a=n*TAU/count+t*(1.68+n%3*.318),r=1.44+.29*sin(n*7+t*4);
  const [u,v,f]=project(x+r*sin(a),h+sin(n*5+t*2.7)*.38,z+r*cos(a));
  if(f<=0||v<0||v>H)continue;
  const dx=f*.17*cos(a),dy=f*(-.12-.082*sin(a));
  spire(u,v,dx*1.3,dy*1.3,f*.061,soot,strength);
  spire(u,v,dx,dy,f*.037,n%2?col:ivory,strength)
 }
}

