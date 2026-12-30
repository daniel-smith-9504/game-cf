'use strict';
// A short, skippable shot. The GLB meshes and their original UV maps are local.
let prologue=null,stage=null;
const throwEnd=2.56,flightTime=throwEnd-2.04;
// Match the angle, distance and framing on both sides of the cut.
const throwAngle=dt=>2.47+dt*16;
const matchDistance=()=>1.265+clamp(.52/ratio,.24,.44);
function villageStage(){
 const world=new T.Scene(),lens=new T.PerspectiveCamera(42,1,.035,125);
 world.background=color(0x95d2f4);world.fog=new T.Fog(0xffedd2,6,31);
 const light=new T.DirectionalLight(0xffedd2,2.3);light.position.set(3.6,6,3);
 light.castShadow=true;light.shadow.mapSize.set(1024,1024);Object.assign(light.shadow.camera,{near:.2,far:16,top:3,bottom:-2,left:-3,right:3});light.shadow.bias=-.00025;light.shadow.normalBias=.009;
 world.add(light,new T.HemisphereLight(0xf2f6ff,0xffd2ac,1.7));
 const rim=new T.DirectionalLight(0xffdc9c,1.38);rim.position.set(-3,2,-4);world.add(rim);
 function model(data){
  const parts=data.slice(0,4).map(q=>Uint8Array.from(atob(q),s=>s.charCodeAt(0)).buffer);
  const geo=new T.BufferGeometry();
  ['position','normal','uv'].forEach((n,i)=>geo.setAttribute(n,new T.BufferAttribute(new Float32Array(parts[i]),i===2?2:3)));
  geo.setIndex(new T.BufferAttribute(new Uint16Array(parts[3]),1));
  const map=new T.TextureLoader().load('data:image/jpeg;base64,'+data[4],()=>{if(prologue)draw()});map.colorSpace=T.SRGBColorSpace;map.flipY=false;map.anisotropy=4;
  const m=new T.Mesh(geo,new T.MeshStandardMaterial({map,roughness:.86,side:T.DoubleSide}));
  m.castShadow=m.receiveShadow=true;m.frustumCulled=false;world.add(m);return m
 }
 const man=model(launchMeshes[0]),hat=model(launchMeshes[1]),g=man.geometry,p=g.attributes.position;
 const rest=p.array.slice(),paint=[],skin=[];
 for(let i=0;i<p.count;i++){
  const X=p.getX(i),x=abs(X),y=p.getY(i)+.958,z=p.getZ(i),side=X>=0?1:-1;
  rest[3*i+1]=y;
  // The fingertips end at y=.755. Keep the entire hand on the forearm.
  const arm=smooth(.203-.063*smooth(1.02,1.52,y),.237-.03*smooth(1.05,1.52,y),x)*(1-smooth(1.48,1.6,y))*smooth(.68,.75,y);
  const leg=(1-smooth(.86,1.048,y))*(1-arm),head=smooth(1.49,1.645,y);
  const blend=1-smooth(1.08,1.27,y),shin=1-smooth(.436,.623,y),foot=1-smooth(.07,.205,y);
  const weights=[1-arm-leg-head,head,arm*(1-blend),arm*blend,leg*(1-shin),leg*shin*(1-foot),leg*shin*foot];
  skin.push(weights.map((v,j)=>[j<2?j:j+(side<0?5:0),v]).filter(k=>k[1]>.0001));
  const coat=y>.918&&y<1.576&&!(arm>.6&&y<.96);
  if(coat)paint.push(.119,.231,.30);
  else if(y<.18)paint.push(.12,.108,.084);
  else paint.push(.97,.885,.81)
 }
 g.setAttribute('color',new T.Float32BufferAttribute(paint,3));man.material.vertexColors=true;
 // Pin both feet, solve two segments for each arm and leg, and blend the joints in the original mesh.
 const matrices=Array.from({length:12},()=>new T.Matrix4());
 function transform(i,from,to,rotation){
  matrices[i].makeRotationFromQuaternion(rotation).setPosition(to.clone().sub(from.clone().applyQuaternion(rotation)))
 }
 function chain(first,a,b,c,start,end,bend){
  const d=end.clone().sub(start),len=max(.001,d.length()),l=a.distanceTo(b),m=b.distanceTo(c),dir=d.normalize();
  const along=clamp((l*l-m*m+len*len)/(2*len),-l,l);
  const mid=start.clone().addScaledVector(dir,along).addScaledVector(bend.addScaledVector(dir,-bend.dot(dir)).normalize(),sqrt(max(0,l*l-along*along)));
  for(const [i,o,q,u,v] of [[first,a,b,start,mid],[first+1,b,c,mid,end]]){
   transform(i,o,u,new T.Quaternion().setFromUnitVectors(q.clone().sub(o).normalize(),v.clone().sub(u).normalize()))
  }
 }
 const prop=roll.axle.children[0].clone();prop.scale.setScalar(.315);prop.castShadow=true;world.add(prop);
 const shade1=shade(1.28,.72,.74),shade2=shade(1.14,.82,.8);world.add(shade1,shade2);
 const temp=V(),out=V(),base=V();
 function pose(t){
  const crouch=smooth(.39,1.49,t),drive=smooth(1.48,2.04,t),recoil=smooth(2.05,2.46,t);
  const load=crouch-drive,dip=.052+.31*load+.092*recoil,forward=.13+.56*load+.22*drive+.21*recoil;
  const hip=V(0,.974-dip,-.096-.197*load+.19*drive);
  const rot=new T.Quaternion().setFromEuler(new T.Euler(forward,-.21*load+.12*drive,0,'YXZ'));
  transform(0,V(0,.974,0),hip,rot);
  const neck=V(0,1.536,.005).applyMatrix4(matrices[0]);
  const gaze=new T.Quaternion().setFromEuler(new T.Euler(.07+.24*load-.18*drive+.13*recoil,.1*drive,0));
  transform(1,V(0,1.536,.005),neck,gaze);
  hat.quaternion.copy(gaze);hat.position.copy(V(0,-.548,.005).applyQuaternion(gaze)).add(neck);hat.scale.setScalar(1.06);
  const held=V(-.12*load,1.018-.434*load+.407*drive,.448+.059*load+.462*drive);
  for(const side of [-1,1]){
   const first=side>0?2:7;
   const shoulder=V(side*.209,1.462,-.014),elbow=V(side*.26,1.165,.007),hand=V(side*.283,.814,.069);
   const target=held.clone().add(V(side*(.305+.126*recoil),-.072-.25*recoil,-.054-.1*recoil));
   chain(first,shoulder,elbow,hand,shoulder.clone().applyMatrix4(matrices[0]),target,V(.51*side,-.76,-.63));
   const upper=V(.115*side,.938,0),knee=V(.127*side,.53,.026),ankle=V(.135*side,.113,-.027);
   const foot=V(.29*side,.113,.175*side-.038);
   chain(first+2,upper,knee,ankle,upper.clone().applyMatrix4(matrices[0]),foot,V(side*.61,0,1));
   transform(first+4,ankle,foot,new T.Quaternion().setFromAxisAngle(unitY,side*.24))
  }
  for(let i=0;i<skin.length;i++){
   base.fromArray(rest,i*3);out.set(0,0,0);
   for(let pair of skin[i])out.addScaledVector(temp.copy(base).applyMatrix4(matrices[pair[0]]),pair[1]);
   p.setXYZ(i,out.x,out.y,out.z)
  }
  p.needsUpdate=true;g.computeVertexNormals();
  let dt=max(0,t-2.04);
  prop.position.copy(held);prop.position.y+=1.82*dt-4.92*dt*dt;prop.position.z+=dt*6.85;
  const match=smooth(.29,flightTime,dt);
  prop.rotation.set(dt?throwAngle(dt):.76+drive*1.71,(.07+.06*load)*(1-match),(.065*load-.036*drive)*(1-match),'YXZ');
  shade1.position.set(0,.006,0);shade2.position.set(prop.position.x,.008,prop.position.z);
  shade2.material.opacity=clamp(1.06-.49*prop.position.y,.22,.86);
  const open=smooth(0,.98,t),push=smooth(1.42,2.06,t),close=smooth(2.02,2.57,t);
  const distance=small?4.22:3.62;
  lens.aspect=ratio;lens.fov=(small?36+max(0,.52-ratio)*37:41)+6*open-4*push;lens.updateProjectionMatrix();
  lens.position.set(mix(.14,1.56,open)*(1-close),mix(1.67,1.045,open)+.24*push+.33*close,mix(1.8,distance,open)+.52*close);
  lens.lookAt(0,mix(1.56,.94,open)+.21*push+.56*close,.316+.29*close);
  if(close>0){
   const dir=V(0,0,-1).applyQuaternion(lens.quaternion);
   const d=matchDistance()*.315;
   lens.position.lerp(prop.position.clone().add(V(0,d*.18,d)),match);
   const aim=prop.position.clone().sub(lens.position).normalize();
   lens.lookAt(lens.position.clone().add(dir.lerp(aim,smooth(.025,.7,close))));
   lens.fov=mix(lens.fov,52,match);lens.updateProjectionMatrix()
  }
  renderer.render(world,lens)
 }
 const yard=new T.Mesh(new T.PlaneGeometry(55,55),new T.MeshStandardMaterial({map:roadTex,color:0xb79b7d}));
 yard.rotation.x=-PI/2;yard.receiveShadow=true;world.add(yard);
 yard.material.map=roadTex.clone();yard.material.map.repeat.set(6,6);
 const village=new Batch(),rng=randGen(287);
 for(let i=-3;i<=3;i++){
  const x=i*4.7,z=-6-rng()*2;
  village.box(x,1.32,z,4.6,2.66,4,0xd8ccaf);
  village.box(x,.18,z+2,.0+4.62,.36,.1,0x675c50);
  village.box(x,1.07,z+2.01,1.27,2.16,.07,0x543027);
  for(let j of [-1,1]){
   village.box(x+j*1.47,1.38,z+2,.87,.91,.12,0x272c2c);
   for(let k=-1;k<=1;k++)village.box(x+j*1.47+k*.23,1.38,z+2.074,.032,.91,.033,0x976348);
   village.box(x+j*.69,1.17,z+2.089,.115,2.03,.03,0xb91f0c);
   for(let k=0;k<7;k++)village.box(x+j*.69,.36+k*.27,z+2.117,.06,.095,.018,0xffc03a);
   for(let k=0;k<17;k++)village.box(x,2.55+k*.055,z+j*(2.39-k*.146),4.89,.125,.213,k%2?0x4c4c4e:0x55545a);
  }
  village.box(x,2.32,z+2.05,1.55,.22,.12,0xa61809);
  for(let k=0;k<3;k++)village.box(x,.058*k,z+2.54-k*.152,1.75,.1,.44,0xa49683)
 }
 for(let side of [-1,1]){
  const x=side*1.65;
  for(let j=0;j<24;j++)village.rod([x,0,2-j*.32],[x+.027*sin(j),.84+rng()*.16,2-j*.32],.035,0x99612e,.4,6);
  for(let y of [.24,.67])village.rod([x,y,2],[x,y,-5.4],.034,0xc1914c,.5,7);
  for(let j=0;j<570;j++){
   const v=x+side*(.17+rng()*3.6),z=2-rng()*7;
   village.tri([v,0,z],[v+.076,.01,z],[v+.24*rng()-.125,.12+rng()*.56,z+.14],j%2?0x95a441:0x526e21)
  }
 }
 const houses=village.mesh(frameMat);houses.receiveShadow=true;world.add(houses);
 for(let j=-4;j<=4;j++){
  const hill=new T.Mesh(new T.SphereGeometry(1,20,14),new T.MeshLambertMaterial({color:j%2?0x558555:0x446c43}));
  hill.position.set(j*6,-1,-19-rng()*6);hill.scale.set(9,6+rng()*6,7);world.add(hill)
 }
 const sign=makeCanvas(512,184);sign.fillStyle='#471e11';sign.fillRect(0,0,512,184);
 sign.lineWidth=6;sign.strokeStyle='#c19754';sign.strokeRect(9,9,494,166);sign.fillStyle='#ffd58a';sign.font='900 125px "KaiTi","Microsoft YaHei"';sign.textAlign='center';sign.fillText('吴家村',256,135);
 const plaque=new T.Mesh(new T.PlaneGeometry(1.81,.64),new T.MeshBasicMaterial({map:tex(sign)}));plaque.position.set(0,2.41,-3.75);world.add(plaque);
 return pose
}
if(typeof requestIdleCallback==='function')requestIdleCallback(()=>{if(!stage)stage=villageStage()},{timeout:1200});
function launch(type){
 if(prologue)return;
 if(type==='endless')window.coilToy?.check();
 ++sequence;dismiss();release();audioFX.decode();audioFX.resume();audioFX.stop();
 resetWrecks();clearWorld();roll.clean();roll.update();techFX.reset();neonTrack(null);edgeFX(null);
 if(!stage)stage=villageStage();
 steel.uniforms.finishId.value=type==='classic'?0:save.equip;
 prologue={type,t:0};switchMode('intro');draw();last=performance.now()
}
function endIntro(follow=false){
 if(!prologue)return;
 if(prologue.type==='endless'&&window.coilToy?.pending){
  const scene=prologue;
  if(!scene.waiting){
   scene.waiting=true;$('skipIntro').textContent='正在核验…';
   window.coilToy.pending.then(()=>{if(prologue===scene){scene.waiting=false;endIntro(follow)}})
  }
  return
 }
 $('skipIntro').textContent='跳过开场  »';
 start(prologue.type,follow)
}
function advanceIntro(dt){
 if(prologue.waiting)return;
 let prev=prologue.t,t=prologue.t+=dt;
 if(prev<.69&&t>=.69)audioFX.play('debris',.32,.67);
 if(prev<1.54&&t>=1.54)audioFX.throwSound();
 if(prev<2.04&&t>=2.04)audioFX.thud(1.22);
 if(t>=throwEnd)endIntro(true)
}
$('skipIntro').onclick=()=>endIntro();
