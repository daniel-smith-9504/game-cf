'use strict';
const wreckDetails=(()=>{
 const root=new T.Group();root.visible=false;scene.add(root);
 const foot=new T.PlaneGeometry(1,1,22,1);
 const shade=new T.Mesh(foot,new T.MeshBasicMaterial({map:soft,transparent:true,color:0x19121c,depthWrite:false,side:T.DoubleSide}));
 shade.frustumCulled=false;root.add(shade);
 // Reuse the actual steel shader for the loose, buckled end of the sheet.
 const sheet=tailMesh.geometry,info=[],uv=sheet.attributes.uv;
 for(let i=0;i<uv.count;i++){
  const u=uv.getX(i),v=uv.getY(i);
  info.push(0,.37+abs(u-.5)*.5,0);uv.setXY(i,(u*2-1)*half,.2+v*3.8)
 }
 sheet.setAttribute('info',new T.Float32BufferAttribute(info,3));
 const tracks=new T.PlaneGeometry(1,1,1,28);
 const marks=[-.64,-.51,.36,.69].map((dx,j)=>{
  const m=new T.Mesh(tracks.clone(),new T.MeshBasicMaterial({color:j===2?0xa3aab3:0x30231f,
   transparent:true,opacity:[.23,.34,.48,.32][j],depthWrite:false,side:T.DoubleSide}));
  m.frustumCulled=false;root.add(m);return {m,dx}
 });
 function draw(w,size){
  root.visible=true;shade.visible=!overGap(w.s);
  shade.material.opacity=.86*(1-clamp(w.height*.62));
  const pos=foot.attributes.position;
  for(let i=0;i<pos.count;i++){
   const x=w.x+(i%23/22-.5)*3.98*size;
   pos.setXYZ(i,x,floorY(x)+.027,-w.s+(i<23?-1:1)*size*(1.14+1.23*w.crush))
  }
  pos.needsUpdate=true;
  for(const {m,dx} of marks){
   m.visible=w.slide>0;if(!m.visible)continue;
   const p=m.geometry.attributes.position;
   for(let j=0;j<=28;j++){
    const u=w.slide*j/28,t=w.flight+w.duration*(1-sqrt(1-u));
    const x=wreckX(w,t)+size*dx+.019*sin(u*29+dx*43);
    const width=size*(.012+.024*abs(dx))*(1-.61*u)*smooth(0,.065,u);
    for(let k=0;k<2;k++){
     const a=x+(k?width:-width);
     p.setXYZ(j*2+k,a,floorY(a)+.022,-w.contactS-u*w.skid)
    }
   }
   p.needsUpdate=true
  }
  band(run,size)
 }
 function band(r,size){
  const w=r.wreck,slide=w?.slide||0,crush=w?.crush||0,side=w?.side||0;
  const px=w?.x??r.x,s=w?.s??r.s,height=w?.height??(r.h+r.bounce);
  const time=r.elapsed;
  const pos=sheet.attributes.position;
  const length=w?mix(5.55,min(2.66*size,w.skid+1.2*size),slide):5.55;
  for(let j=0;j<=42;j++){
   const q=j/42,drag=slide*q;
   const width=mix(.61,.82,crush);
   for(let k=0;k<=12;k++){
    const u=k/6-1,d=u*size*width;
    const x=px+d-side*drag*(.58+.18*q)*size+.11*q*sin(q*9)+.23*q*sin(time*14+q*4)*(1-slide);
    const z=-s+length*q-drag*d*.23*side+drag*(.042*sin(7*u)+.018*sin(14*u));
    const fold=q+.041*u*side;
    const lip=.31*exp(-abs(fold-.71)*21)+.096*exp(-abs(fold-.92)*34);
    const raised=.046*(1+sin(4*u+q*11))+.035*u*u;
    const y=.042+(height+.24*size)*(1-q)**2+(lip+raised*q)*size*crush
      +(.32+.075*d)*abs(sin(18*q-13*time))*q*(1-slide);
    pos.setXYZ(j*13+k,x,floorY(x)+y,z)
   }
  }
  pos.needsUpdate=true;sheet.computeVertexNormals()
 }
 return {draw,band,hide(){root.visible=false},root}
})();
function wreckX(w,t){
 const k=clamp(t/w.stop);
 return mix(w.startX,w.endX,1-(1-k)**2*(1+1.38*k))
}
// The last scored position stays at run.s. Only the physical wreck coasts on.
function beginWreck(r,a){
 if(a.field)releasePack(a);
 const size=a.size,wide=roadFactor(),speed=clamp(r.v,12,64);
 const side=Math.sign(r.x+.26*r.vx+2*r.kick)||1;
 const height=r.h+r.bounce,up=clamp(r.bounceV,2.7,6.1);
 const edge=80-r.s%100,clearance=2.1*size+.55;
 let flight=clamp((up+sqrt(up*up+40*height))/20,.36,.75);
 let rollOut=speed*flight*.86,skid=clamp(speed*.22,4.2,12);
 // If the roll is already committed to a jump, carry it onto the next slab.
 // Otherwise stop short of the lip. Never leave it hovering over a gap.
 const jump=edge<max(8,rollOut*.72)+clearance;
 if(jump){
  rollOut=max(rollOut,edge+16+clearance);
  flight=clamp(rollOut/speed,.44,1.12);
 }else{
  const shorten=min(1,(edge-clearance)/(rollOut+skid));
  rollOut*=shorten;skid*=shorten
 }
 let endX=side*(6.04*wide-.57*(size-1));
 // Look for a clear shoulder, so an unhit car cannot swallow the resting coil.
 const center=r.s+rollOut;
 let best=Infinity,distance=skid;
 for(const sign of [side,-side]){
  if(sign!==side&&abs(r.x)>2.4*wide)break;
  for(const d of [skid,.68*skid,1.32*skid,.44*skid,1.64*skid]){
   if(!jump&&rollOut+d>edge-clearance+.001)continue;
   const x=sign*abs(endX);
   let cost=(sign===side?0:2)+abs(d-skid)*.22;
   for(const c of cars)if(!c.hit&&abs(c.x-x)<c.L*.5+1.83*size)
    cost+=max(0,c.w+size*1.95+1-abs(c.s-center-d))*4;
   if(cost<best){best=cost;endX=x;distance=d}
  }
 }
 skid=distance;
 const duration=clamp(.66+skid*.037,.77,1.04);
 const spin=min(rollOut/(radius*size),flight*(r.spinRate||speed/(radius*size)));
 r.wreck={x:r.x,startX:r.x,s:r.s,contactS:center,height,initialHeight:height,flight,rollOut,skid,duration,stop:flight+duration,
  side:Math.sign(endX),endX,startAngle:r.angle,angle:r.angle,spin,impactAngle:r.angle-spin,
  yaw:r.yaw+r.kick,initialYaw:r.yaw+r.kick,bank:r.lean+r.axleLean+r.rock*cos(r.elapsed*22),
  bankFrom:r.lean+r.axleLean+r.rock*cos(r.elapsed*22),crush:0,slide:0,grind:0,jump};
 a.boost=a.stealth=0;r.pullback=0;
 r.bounce=r.bounceV=r.h=0;r.air=null;
 // Scoring has closed. Don't leave a salvage token between the lens and the wreck.
 for(const p of pickups)p.node.visible=p.under.visible=false;
 steel.uniforms.fuel.value=0;hideEffects();roll.wear(1);roll.update();
 saw.visible=a.skin===3;tailMesh.visible=true;
 for(let i=0;i<scrapPile.length;i++)scrapPile[i].visible=i<a.scraps;
 audioFX.play('debris',.45,.68)
}
function slideWreck(r,a,dt){
 const w=r.wreck,t=r.final,air=clamp(t/w.flight),age=t-w.flight;
 const u=clamp(age/w.duration),side=w.side;
 w.slide=1-(1-u)**2;
 w.s=r.finalStart+w.rollOut*air*(1.14-.14*air)+w.skid*w.slide;
 r.v=age<0?w.rollOut/w.flight*(1.14-.28*air):2*w.skid/w.duration*(1-u);
 w.x=wreckX(w,t);
 w.height=w.initialHeight*(1-air)+min(w.jump?9:4,10*w.flight*w.flight)*air*(1-air);
 w.angle=w.startAngle-w.spin*air-.18*(1-exp(-max(0,age)*18))*(1-u)**2;
 w.yaw=mix(w.initialYaw,-side*.37,smooth(0,1,air));
 const grade=atan2(floorY(w.x+.32)-floorY(w.x-.32),.64);
 w.bank=mix(w.bankFrom,-side*.36,air*air);
 if(age<0)return;
 const settle=smooth(0,.27,age);
 w.crush=.82*(1-pow(1-clamp(age/.134),2))+.18*smooth(.13,.31,age);
 w.yaw+=side*.65*w.slide;
 w.bank=mix(w.bank,grade,settle)+side*.11*sin(age*25)*exp(-age*5.8)*(1-u);
 w.angle+=.071*sin(19*age)*exp(-age*4.3)*(1-u);
 if(!w.landed){
  w.landed=true;
  r.shake=max(r.shake,.21);r.landing=.22;r.touchdown=r.wall;
  audioFX.thud(1.35);audioFX.play('land2',.83,.68);audioFX.play('debris',.48,.58,.08);
  const x=w.x+side*.8*a.size;
  vapor.dust(x,floorY(x),-w.s,17);debris.grind(x,floorY(x),-w.s,r.v,23)
 }
 if(age>.19&&!w.folded){
  w.folded=true;audioFX.thud(.51);audioFX.play('land0',.34,.81)
 }
 if(u<.9&&(w.grind-=dt)<=0){
  w.grind=.041+.05*u;
  const x=w.x+side*.57*a.size,y=floorY(x),z=-w.s+.9*a.size;
  debris.grind(x,y,z,r.v,Math.ceil(9*(1-u)));
  vapor.dust(x,y,z,3);
  if(!w.scraped&&u>.26){w.scraped=true;audioFX.play('debris',.31,.75)}
 }
}

// Bake the buckling in the orientation of the first ground strike. Keep the
// original vertices, UVs, exposed spiral and the scars accumulated this run.
function foldSteel(w,geo,size){
 const p=geo.attributes.position;
 if(!w.source){
  const sa=sin(w.impactAngle),ca=cos(w.impactAngle);
  const grade=atan2(floorY(w.endX+.32)-floorY(w.endX-.32),.64);
  const sb=sin(grade),cb=cos(grade),sy=sin(w.side*.28),cy=cos(w.side*.28);
  const base=floorY(w.endX)+.565*size/cb;
  const from=w.source=p.array.slice(),to=w.fold=new Float32Array(from.length);
  for(let i=0;i<from.length;i+=3){
   const x=from[i],y=ca*from[i+1]-sa*from[i+2],z=sa*from[i+1]+ca*from[i+2];
   const top=smooth(0,.88,y),rim=smooth(.63,.96,abs(x)),outer=smooth(.54,1.23,Math.hypot(y,z));
   const fold=z+.23*x*w.side+.067*sin(5*x);
   const crease=exp(-abs(fold+.18)*6.4),ridge=exp(-abs(fold-.16)*8);
   const split=.039*sin(9*z+4*x)+.054*sin(5*x-4*z);
   const edge=rim*(.026*sin(12*y+3*x)+.032*sin(6*z+4*y));
   // Layers shear out along the axle, the eye pinches nearly shut and the
   // lower surface takes a permanent flat where it scraped the concrete.
   const X=x*(1.135+.025*cos(6*z)+.04*crease)+edge+.08*y*w.side;
   const Y=max(-.61,y*(.42+.21*outer)-.036*outer+top*(-.27*crease+.074*ridge+split)+.026*sin(4*z));
   const Z=z*(1.38+.04*sin(5*x+2*y))+.105*y+rim*.026*sin(9*y-2*x);
   // The bottom layers take a set against the curved shoulder.
   const across=cy*X+sy*Z,roadX=w.endX+size*(cb*across-sb*Y);
   const press=max(0,(floorY(roadX)-base)/size-sb*across-cb*Y);
   const dy=Y+press*cb,dz=Z+press*sb*sy;
   to[i]=X+press*sb*cy;to[i+1]=ca*dy+sa*dz;to[i+2]=-sa*dy+ca*dz
  }
 }
 if(w.baked===w.crush)return;
 for(let i=0;i<p.array.length;i++)p.array[i]=mix(w.source[i],w.fold[i],w.crush);
 w.baked=steel.uniforms.crush.value=w.crush;
 p.needsUpdate=true;geo.computeVertexNormals();geo.computeBoundingSphere()
}
function drawWreck(w,size){
 const g=roll.spool.geometry;
 if(w.crush)foldSteel(w,g,size);
 const root=roll.group;
 root.rotation.set(0,w.yaw,w.bank,'ZYX');roll.axle.rotation.x=w.angle;
 roll.shadow.visible=false;
 if(w.parked){root.position.copy(w.parked);return}
 // The wrapped metal and teeth rotate up to impact and buckle into the core.
 attachments.visible=w.crush<.82;
 attachments.scale.set(1-.26*w.crush,1-.81*w.crush,1-.81*w.crush);
 // Find the supporting point against the actual curved, widened road.
 const p=g.attributes.position,sa=sin(w.angle),ca=cos(w.angle);
 const sy=sin(w.yaw),cy=cos(w.yaw),sb=sin(w.bank),cb=cos(w.bank);
 let rest=0;
 for(let i=0;i<p.count;i++){
  const y=p.getY(i)*ca-p.getZ(i)*sa,z=p.getY(i)*sa+p.getZ(i)*ca;
  const x=cy*p.getX(i)+sy*z;
  rest=max(rest,floorY(w.x+size*(cb*x-sb*y))-size*(sb*x+cb*y))
 }
 root.position.set(w.x,rest+w.height+.012,-w.s);
 wreckDetails.draw(w,size);
 if(w.slide===1)w.parked=root.position.clone()
}
// Keep foreground vehicles from blocking the close-up on the shoulder.
function clearWreckView(w,size){
 if(!w.landed)return;
 if(!w.foreground){
  w.foreground=cars.filter(c=>!c.hit&&c.s<w.contactS+w.skid+3&&c.s>w.contactS-14*size)
   .map(c=>({c,box:new T.Box3().setFromObject(c.whole).expandByScalar(.46*size)}));
  w.ray=new T.Ray();w.point=V()
 }
 const origin=cam.position,target=roll.group.position;
 w.ray.origin.copy(origin);w.ray.direction.subVectors(target,origin).normalize();
 for(const item of w.foreground){
  if(!item.hidden&&w.ray.intersectBox(item.box,w.point)&&w.point.distanceToSquared(origin)<target.distanceToSquared(origin))item.hidden=true;
  if(item.hidden)item.c.root.visible=false
 }
}
