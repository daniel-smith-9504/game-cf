'use strict';
// Bounded fragment pools. Metal retains momentum, glass glints and sparks cool in flight.
const debris=(()=>{
  const count=620,parts=[],form=new T.OctahedronGeometry(1),inst=new T.InstancedMesh(form,new T.MeshBasicMaterial({vertexColors:false,side:T.DoubleSide}),count);
 inst.frustumCulled=false;inst.count=0;inst.instanceMatrix.setUsage(T.DynamicDrawUsage);
 const m=new T.Object3D();scene.add(inst);
 const hot=new T.Color(0xffe698),cool=new T.Color(0xe63b06);
 function burst(c,x,power,speed,secondary){
   for(let i=0,n=secondary?68:c.truck?210:148;i<n;i++){
   let r=rand(),d=rand()*2-1,spark=r<.44,g=r>.74;
   let scale=(spark?.019:g?.079:.12)*(.37+rand());
   let col=g?[0xc2f4ff,0x4585ad,0x83d6f6,0xecfdff][i%4]:[c.body,trim,c.accent,brightSteel,black,c.body][i%6];
   parts.push({p:V(x+d*.84,.53+rand()*.95,-c.s+rand()-.52),
    v:V((d*10+Math.sign(d)*(spark?8:3)*rand())*power,(rand()*10+1.9)*power,-speed*(.28+.36*rand())+d*4),
    a:V(rand()*25,rand()*15,rand()*22),s:scale,spark,col:color(col),life:spark?.19+rand()*.39:1.7+rand()*1.5})
  }
  if(parts.length>count)parts.splice(0,parts.length-count)
 }
 function tick(dt){
  for(let i=parts.length-1;i>=0;i--){
   let p=parts[i];
   if((p.life-=dt)<0){parts[i]=parts[parts.length-1];parts.pop();continue}
   p.v.y-=21*dt;p.p.addScaledVector(p.v,dt);
   if(overGap(-p.p.z))continue;
   let h=floorY(p.p.x),edge=9.5*roadFactor();
   if(p.p.y<h){p.p.y=h+.011;p.v.y=abs(p.v.y)*.39;p.v.x*=.68;p.v.z*=.64;p.a.multiplyScalar(.7)}
   if(abs(p.p.x)>edge){p.v.x*=-.6;p.p.x=clamp(p.p.x,-edge,edge)}
  }
 }
 let dir=V();
 function render(){
  inst.count=parts.length;inst.visible=!!parts.length;
  for(let i=0;i<parts.length;i++){
   let p=parts[i];
   m.position.copy(p.p);
   if(p.spark){
    m.quaternion.setFromUnitVectors(unitY,dir.copy(p.v).normalize());m.scale.set(.024,.23*p.life*3,.022);p.col.copy(cool).lerp(hot,min(1,p.life*3.3))
   }else{
    m.rotation.set(p.a.x*p.life,p.a.y*p.life,p.a.z*p.life);m.scale.set(p.s*.7,p.s*1.4,p.s*.129)
   }
   m.updateMatrix();inst.setMatrixAt(i,m.matrix);inst.setColorAt(i,p.col)
  }
  inst.instanceMatrix.needsUpdate=true;if(inst.instanceColor)inst.instanceColor.needsUpdate=true
 }
 function grind(x,y,z,speed,n){
  for(let i=0;i<n;i++){
   if(parts.length===count)parts.shift();
   const side=rand()-.5;
   parts.push({p:V(x+side,.075+y,z),v:V(side*10,1+rand()*3.4,-speed*(.12+.34*rand())),a:V(),spark:true,col:color(0xffd361),life:.12+.265*rand()})
  }
 }
 return {burst,grind,tick,render,reset(){parts.length=0;render()}}
})();
const vapor=(()=>{
 const n=110,ps=[],shapes=[];
 let c=makeCanvas(128);
 for(let i=0;i<185;i++){
  let a=TAU*rand(),l=rand()*.73,x=64+cos(a)*l*64,y=64+sin(a)*l*64,k=rand()*22+7;
  let g=c.createRadialGradient(x,y,.5,x,y,k);g.addColorStop(0,'rgba(255,255,255,.39)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(x-k,y-k,2*k,2*k)
 }
 const puff=tex(c);
 const plume=new T.InstancedBufferGeometry().copy(plane);
 const offsets=new T.InstancedBufferAttribute(new Float32Array(n*3),3).setUsage(T.DynamicDrawUsage);
 const sizes=new T.InstancedBufferAttribute(new Float32Array(n*3),3).setUsage(T.DynamicDrawUsage);
 const cols=new T.InstancedBufferAttribute(new Float32Array(n*4),4).setUsage(T.DynamicDrawUsage);
 plume.setAttribute('offset',offsets);plume.setAttribute('sizeAngle',sizes);plume.setAttribute('shade',cols);
 const cloud=new T.Mesh(plume,new T.ShaderMaterial({
  uniforms:{map:{value:puff}},transparent:true,depthWrite:false,
  vertexShader:`
  attribute vec3 offset,sizeAngle;attribute vec4 shade;
  varying vec2 tc;varying vec4 paint;
  void main(){
   vec4 v=modelViewMatrix*vec4(offset,1.);
   float a=sizeAngle.z;vec2 p=position.xy*sizeAngle.xy;
   v.xy+=mat2(cos(a),sin(a),-sin(a),cos(a))*p;
   gl_Position=projectionMatrix*v;paint=shade;tc=uv;
  }`,
  fragmentShader:`
  uniform sampler2D map;varying vec2 tc;varying vec4 paint;
  void main(){
   float a=texture2D(map,tc).a;
   gl_FragColor=vec4(paint.rgb,a*paint.a);
   #include <colorspace_fragment>
  }`
 }));
 cloud.frustumCulled=false;cloud.renderOrder=5;scene.add(cloud);
 function spawn(type,x,y,z,k=1,launch,ttl){
  const d=type==='dust',fire=type==='fire',l=fire?.26+rand()*.33:d?.45+rand()*.33:1.056+rand()*.91;
  let v=V((rand()-.5)*(d?8:1.89),fire?rand()*3.66+2:d?.32+rand()*1.9:1.76+rand()*2.1,(rand()-.5)*(d?6:2.11));
  if(ps.length>=n)ps.shift();
  ps.push({type,l:ttl||l,t:0,k,p:V(x,y,z),v:launch||v,r:rand()*PI})
 }
 function dust(x,y,z,n=12){for(let i=0;i<n;i++)spawn('dust',x+rand()*2-1,y+.08+rand()*.32,z+rand()-.5,.6+rand()*.74)}
 function tick(dt){
  for(let i=ps.length-1;i>=0;i--){
   let p=ps[i];p.t+=dt;
   if(p.t>p.l){ps[i]=ps[ps.length-1];ps.pop();continue}
   p.p.addScaledVector(p.v,dt)
  }
 }
 function render(){
  cloud.visible=ps.length>0;plume.instanceCount=ps.length;
  for(let i=0;i<ps.length;i++){
   let p=ps[i],t=p.t/p.l,d=p.type==='dust',fire=p.type==='fire';
   let size=p.k*(fire?1.31-t*.99:(d?.61:.74)+t*2.3);
   let col=rgb(d?0xe9d2b1:fire?(t<.22?0xfff1a4:t<.47?0xff940b:t<.83?0xf34005:0x96220e):0x352e29);
   offsets.setXYZ(i,p.p.x,p.p.y,p.p.z);sizes.setXYZ(i,size,size*(fire?1.67:.93),fire?p.r*.23-.28:p.r+t*.75);
   cols.setXYZW(i,col[0],col[1],col[2],(fire?.78:d?.36:.45)*pow(1-t,.84))
  }
  offsets.needsUpdate=sizes.needsUpdate=cols.needsUpdate=true
 }
 return {spawn,dust,render,tick,reset(){ps.length=0;render()}}
})();
const blaze=new T.PointLight(0xff621d,0,8);scene.add(blaze);
let burning=null,blastTimer=-1;
const movers=[];
const flare=new T.Sprite(new T.SpriteMaterial({map:soft,color:0xffbb52,blending:T.AdditiveBlending,depthWrite:false}));
flare.renderOrder=6;flare.visible=false;scene.add(flare);
let flareTime=0;
function shatter(c,x,power,speed,secondary){
 const f=clamp(.67+.4*power,.8,1.34),base=floorY(x);
 debris.burst(c,x,f,speed,secondary);
 vapor.dust(x,base+.14,-c.s,secondary?4:10);
 for(let i=0;i<(secondary?6:14);i++){
  const side=i%2?1:-1;
  vapor.spawn('fire',x+side*rand()*.96,base+.55+rand()*.55,-c.s+rand()-.5,
   (.73+rand()*.91)*f,V(side*(5+rand()*9)*f,rand()*6+2,-speed*(.22+rand()*.35)),.19+.23*rand());
  if(i<4)vapor.spawn('smoke',x+side*.72,base+.65,-c.s,1.2,V(side*(5+rand()*4),2+rand()*4,-speed*.31),.58+rand()*.4)
 }
 if(!secondary){
  flareTime=.126;flare.visible=true;flare.material.opacity=1;
  flare.position.set(x,base+1.46,-c.s);flare.scale.set(6.9*f,4.6*f,1)
 }
}
// The energy limit keeps a rapid series of impacts from stacking into a jump.
const bounceGravity=20;
function rebound(r,c,power,offset){
 r.lastSmash=r.wall;
 const heavy=c.truck||c.boss||c.id===12,center=1-clamp(abs(offset)/max(c.L*.5,1));
 const load=clamp(pow(131/(tour?.mass||131),.095),.68,1.12);
 const lift=((heavy?1.32:.79)+.29*center+.14*clamp(power-.62)+.15*clamp((r.v-24)/25))*load;
 // A glancing strike in mid-air must not keep resetting gravity.
 if(r.bounce<.13&&r.bounceV<=1.65){
  r.bounceV=sqrt(2*bounceGravity*max(0,lift-r.bounce));
  r.rock+=clamp(-offset*.065,-.14,.14)
 }
 r.shake=max(r.shake,.13+.036*power)
}
function bounceStep(r,dt){
 if(r.bounce<=0&&!r.bounceV)return;
 r.bounce+=r.bounceV*dt-.5*bounceGravity*dt*dt;
 r.bounceV-=bounceGravity*dt;
 if(r.bounce<=0){
  const speed=-r.bounceV;
  r.bounce=0;r.bounceV=0;
  if(speed>2.5&&!r.air&&!overGap(r.s)&&!tour?.dead&&r.final<0){
   r.bounceV=speed*.21;r.landing=max(r.landing,.27);r.shake=max(r.shake,.14);
   r.touchdown=r.wall;
   if(tour?.mods.dance5&&r.rush>0){
    tour.delay.push({at:r.elapsed+.02,x:r.x,s:r.s,range:12,light:true,source:'dance'})
   }
   audioFX.thud(.66);audioFX.play('land'+(r.hit%4),.31,1.16);
   for(const side of [-1,1]){
    const x=r.x+side*.86*(tour?.size||1),y=floorY(x);
    vapor.dust(x,y,-r.s,6);debris.grind(x,y,-r.s,r.v,13)
   }
  }
 }
}
function ignite(c,localX){
 let pos=V(localX,1.01,0).applyQuaternion(c.root.quaternion).add(c.root.position);
 burning={pos,next:0,life:0};blastTimer=.9;blaze.position.copy(pos);blaze.position.y+=.6
}
function fiery(dt){
 if(!burning)return;
 if(tour&&burning.life>1.65){burning=null;blaze.intensity=0;return}
 let b=burning,p=b.pos;b.next-=dt;b.life+=dt;
 if(blastTimer>=0&&(blastTimer-=dt)<0){
  audioFX.play('boom',.89,.88);audioFX.thud(.81);run.shake=max(run.shake,.17);
  for(let i=0;i<20;i++)vapor.spawn('fire',p.x+rand()*2.6-1.3,p.y+.4,p.z+rand()-.5,1.45+rand())
 }
 if(b.next<=0){
  b.next=.035;
  vapor.spawn('smoke',p.x+rand()-.5,p.y+1.22,p.z,.78+rand()*.5);
  for(let i=0;i<3;i++)vapor.spawn('fire',p.x+rand()*1.77-.885,p.y-.49,p.z+rand()*.98-.49,.6+rand()*.94)
 }
 blaze.intensity=15+7*sin(b.life*27);
}
function resetWrecks(){
 flareTime=0;flare.visible=false;movers.length=0;debris.reset();vapor.reset();blaze.intensity=0;burning=null;blastTimer=-1;
 for(let c of cars){
  c.root.position.set(c.x,floorY(c.x)+.022,-c.s);c.root.rotation.set(0,c.yaw,0,'YXZ');c.hit=false;c.whole.visible=true;c.proxy.visible=false;
  c.age=-1;
  for(let p of c.parts){if(p.node.parent!==c.root)c.root.add(p.node);p.node.visible=false;p.node.position.set(0,0,0);p.node.quaternion.identity();p.free=p.fixed=false}
 }
}
function strike(c,px,speed,angle,secondary=false){
 if(tour)prepareWreck(c);
 c.hit=true;c.whole.visible=c.proxy.visible=false;c.age=0;
 const x=clamp((px-c.x)/cos(c.yaw),-.5*c.L,.5*c.L);
 const magnitude=tour?clamp(.49+.32*Math.log2(1+tour.mass/131)+.19*speed/34+(tour.boost>0?.25:0),.6,1.75):1;
 const power=(c.truck?1.08:clamp((c.L*.5+.53-abs(x))*.54,.43,1))*magnitude;
 const where=clamp(c.x+x*cos(c.yaw),px-.8,px+.8);
 c.force=power;c.dir=x>=0?1:-1;c.splice=x;
 const cabStrike=c.truck&&x<-1.1;
 for(let part of c.parts){
  let {center:nameAt,base,node,name}=part;
  const dist=abs(nameAt.x-x),near=dist<1.39+part.size.x*.31;
  let free= name==='glass'||(name==='door'&&near&&(nameAt.z>0||rand()<.68))||(name==='wheel'&&dist<1.06&&rand()<.72)||(name==='wing'&&rand()<.88)||((name==='bonnet'||name==='trunk'||name==='bumper')&&(near||rand()<.41))||(name==='roof'&&near&&!c.truck&&![3,4,9].includes(c.id));
  if(c.id<11)free=name!=='cabin';
  if(tour&&c.id>=12&&name==='roof')free=near||c.id!==15;
  if(c.truck)free=cabStrike?(['glass','door','bumper'].includes(name)||name==='wheel'&&dist<.84):(name==='wheel'&&near);
  node.visible=name!=='glass'||(c.truck&&!cabStrike);
  if(!node.visible)continue;
  const pos=node.geometry.attributes.position,arr=pos.array;
  for(let i=0;i<arr.length;i+=3){
   let a=base[i],h=base[i+1],d=base[i+2],offset=a-x;
   let k=1-smooth(.49*(tour?.54+.46*tour.size:1),1.60+power*.67+(tour?.55*(tour.size-1):0),abs(offset-d*sin(c.yaw)));
   let pinch=k*(.82+sin(8*a+4*d)*.145+.115*cos(d*11+a*13));
   if(name==='roof'&&!free)pinch*=.81+.25*cos(a*11+6*d);
   if(name==='wheel'&&free)pinch=0;
   if(c.truck&&name==='wheel'&&!free)pinch=0;
   if(c.truck&&name!=='chassis'&&name!=='wheel'&&!free){
    if(cabStrike){
     const ang=-.635,dx=a+2.38,dy=h-1.14;
     a=-2.38+dx*cos(ang)-dy*sin(ang);
     h=1.14+dx*sin(ang)+dy*cos(ang);
     pinch*=.44
    }else pinch*=.34
   }
   let warped=h-.115;
   let crush=(name==='frame'?.86:free?.49:c.truck?.56:name==='cabin'?.71:.945)*clamp(magnitude,.63,1.12);
   arr[i]=a+pinch*(.126*sin(9*a+6*h)+.13*offset)*crush;
   arr[i+1]=max(.063,h-warped*pinch*crush+.082*k*sin(d*6+a*7));
   arr[i+2]=d+pinch*(-.46+.22*sin(4*d+a*3))+(h>.82?k*.123*sin(h*6+a*9):0);
   if(free){arr[i]-=nameAt.x;arr[i+1]-=nameAt.y;arr[i+2]-=nameAt.z}
  }
  pos.needsUpdate=true;node.geometry.computeVertexNormals();
  if(!free){
   if(!part.bent)part.bent=new Float32Array(arr.length);
   part.bent.set(arr);arr.set(base)
  }
  if(!free)continue;
  part.free=true;scene.add(node);node.position.copy(nameAt).applyQuaternion(c.root.quaternion).add(c.root.position);node.quaternion.copy(c.root.quaternion);
  let sign=Math.sign(nameAt.x-x)||1;
  let v=V(sign*(2.8+rand()*8),3.1+rand()*10,-(rand()*17+1)).multiplyScalar(power);
  if(name==='door'){v.z=nameAt.z>0?rand()*6:-rand()*16;v.x*=.89}
  if(name==='roof'||name==='bonnet'){v.y+=4;v.z=-speed*(.64+rand()*.45)}
  const spin=V(rand()*14-7,rand()*14-7,rand()*14-7);
  if(c.id<11){
   const side=Math.sign(nameAt.x)||sign,force=clamp(.76+power*.28,.8,1.29);
   if(name==='frame'){
    v.set(side*(6.8+rand()*2),4.2+rand()*2,-speed*(.38+rand()*.17));
    spin.set(rand()*4-2,side*(1+rand()*3),-side*(3+rand()*3))
   }else if(name==='wheel'){
    v.set(side*(9+rand()*6),5+rand()*6,-speed*(.36+rand()*.5));
    spin.z=side*(12+rand()*13)
   }else v.set(side*(4+rand()*8),4+rand()*7,-speed*(.26+rand()*.48));
   v.x*=force;v.y*=force
  }
  v.applyQuaternion(c.root.quaternion);
  movers.push({node,v,spin,r:name==='wheel'?.32:name==='frame'?.39:.093,age:0,owner:c,name})
 }
 if(!secondary)roll.dent(clamp(c.x-px,-.74,.74)+rand()*.21,PI-.8-angle,c.truck?1.4:power*(.65+rand()*.48));
 shatter(c,where,power,speed,secondary);
 audioFX.play('hit'+c.idx,secondary?.36:c.id===6?.62:.88,.92+rand()*.11);
 if(!secondary){
  audioFX.thud(c.truck?1.36:power*.97);
  if(run.wall-run.lastSmash>.16){
   if(c.id<11)audioFX.play('boom',.33,1.34+rand()*.13,.022);
   audioFX.play('debris',.29,1.08+rand()*.24,.083)
  }
 }
 if(c.truck&&!tour)ignite(c,cabStrike?-1.17:x);
 return power
}
function wreckStep(dt,s){
 for(let c of cars){
  let dz=c.s-s;
  c.root.visible=dz<170&&dz>(c.truck?-43:-32);
  if(!c.root.visible)continue;
  if(tour&&dz< -13&&!c.truck&&c.hit){c.root.visible=false;continue}
  c.proxy.visible=!c.hit&&dz>(tour?26:37);c.whole.visible=!c.hit&&!c.proxy.visible;
  c.whole.castShadow=abs(dz)<24;
  if(!c.hit)continue;
  c.age+=dt;
  if(c.age<.155){
   let f=smooth(0,c.truck?.119:.076,c.age);
   for(let p of c.parts){
    if(p.free||!p.node.visible||p.fixed)continue;
    const attr=p.node.geometry.attributes.position,arr=attr.array;
    for(let j=0;j<arr.length;j+=3){
     const k=c.truck?f:smooth(0,1,f*1.53-.265*(1-p.base[j+2]));
     arr[j]=mix(p.base[j],p.bent[j],k);
     arr[j+1]=mix(p.base[j+1],p.bent[j+1],k);
     arr[j+2]=mix(p.base[j+2],p.bent[j+2],k)
    }
    attr.needsUpdate=true;if(f>=1){arr.set(p.bent);p.fixed=true}
   }
  }
  let t=1-exp(-c.age*5.42);
  let weight=c.truck?.29:(.88+.19*sin(c.id*2));
  c.root.position.z=-c.s-t*weight*(1.2+c.force*1.81);
  c.root.position.x=c.x-t*weight*c.dir*.76;
  c.root.position.y=floorY(c.x)+.025+weight*(sin(min(PI,c.age*8.21))*.6*c.force);
  c.root.rotation.x=-sin(min(PI,c.age*6.3))*.54*c.force*weight;
  c.root.rotation.y=c.yaw+t*weight*c.dir*(1.37-c.force*.79);
  c.root.rotation.z=sin(min(PI,c.age*7.69))*weight*c.dir*.275
 }
 for(let i=movers.length-1;i>=0;i--){
  let b=movers[i],m=b.node;
  if(!b.owner.root.visible||b.node.position.z+s>18||b.node.position.y<-8){
   m.visible=false;movers[i]=movers[movers.length-1];movers.pop();continue
  }
  if((b.age+=dt)>3.25)continue
  b.v.y-=19*dt;
  m.position.addScaledVector(b.v,dt);
  m.rotation.x+=b.spin.x*dt;m.rotation.y+=b.spin.y*dt;m.rotation.z+=b.spin.z*dt;
  if(overGap(-m.position.z))continue;
  const a=m.position.x;
  let floor=floorY(a)+b.r;if(abs(a)>9.5*roadFactor())b.v.x=-Math.sign(a)*abs(b.v.x)*.71;
  if(m.position.y<floor){
   m.position.y=floor;b.v.y=abs(b.v.y)*.36;b.v.x*=.86;b.v.z*=.82;b.spin.multiplyScalar(.787);
   if(b.v.y<1.6&&b.name!=='wheel'){
    m.rotation.x=mix(m.rotation.x,b.name==='door'?PI*.5:0,.26);m.rotation.z*=.73
   }
  }
 }
 if(flare.visible){flareTime-=dt;flare.material.opacity=clamp(flareTime/.126)**2;flare.visible=flareTime>0}
 fiery(dt);vapor.tick(dt);debris.tick(dt)
}

