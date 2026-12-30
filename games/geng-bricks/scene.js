// Orthographic view. The ground projects 1:1 to simulation coordinates.
function createWorld(){
 const T=THREE,renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
 renderer.setSize(720,1280,false);
 const scene=new T.Scene(),f=1/Math.hypot(1,.46),cam=new T.OrthographicCamera(-180,180,320*f,-320*f,1,2000);
 cam.position.set(180,-780,1000);cam.lookAt(180,-320,0);
 scene.add(new T.HemisphereLight(0xd9ffff,0xbc9176,1.85));
 function sun(x,y,z,col,w){let l=new T.DirectionalLight(col,w);l.position.set(x,y,z);scene.add(l)}
 sun(-5,7,7,0xfff1ce,2.45);sun(5,-3,1,0x78ddff,1.55);
 const geom={},mats={},sphere=new T.SphereGeometry(1,16,12),vec=new T.Vector3();
 function group(parent,x=0,y=0,z=0){let g=new T.Group();parent.add(g);g.position.set(x,-y,z);return g}
 function mesh(g,shape,col,x,y,z){
 let m=mats[col]??=(col.startsWith('!')?new T.MeshBasicMaterial({color:col.slice(1)}):new T.MeshPhongMaterial({color:col,shininess:26,specular:0x595450}));
 let o=new T.Mesh(shape,m);g.add(o);o.position.set(x,-y,z);return o
 }
 function egg(g,col,x,y,z,a,b=a,d=a){let o=mesh(g,sphere,col,x,y,z);o.scale.set(a,b,d);return o}
 function box(g,col,x,y,z,w,h,d,r=0){
 let key=[w,h,d,r].join();
 if(!geom[key]){
 let b=new T.BoxGeometry(w,h,d,r?4:1,r?4:1,r?4:1),p=b.attributes.position;
 if(r){let bound=new T.Vector3(w/2-r,h/2-r,d/2-r),lo=bound.clone().negate();
 for(let i=0;i<p.count;i++){vec.fromBufferAttribute(p,i);let a=vec.clone().clamp(lo,bound);vec.sub(a).normalize().multiplyScalar(r).add(a);p.setXYZ(i,vec.x,vec.y,vec.z)}b.computeVertexNormals()}
 geom[key]=b}
 return mesh(g,geom[key],col,x,y,z)
 }
 const units=group(scene),gold='#faba55',cream='#ffebbc',dark='#281b1a';
 function cone(g,col,x,y,z,r,h){
 let o=mesh(g,geom[r+'c'+h]??=new T.ConeGeometry(r,h,24),col,x,y,z);return o
 }
 // Camera-facing ranch portraits. Sample the original WebP, including
 // its hand-drawn outline. Only the armor changes proportions.
 const faces=ranch.map(r=>r.images.map((img,i)=>{
  const map=new T.Texture(img);map.colorSpace=T.SRGBColorSpace;
  function ready(){
   const [l,t,x,y]=r.bounds[i];
   map.offset.set(l/img.naturalWidth,1-y/img.naturalHeight);
   map.repeat.set((x-l)/img.naturalWidth,(y-t)/img.naturalHeight);
   map.needsUpdate=true
  }
  if(img.naturalWidth)ready();else img.addEventListener('load',ready,{once:true});
  return new T.MeshBasicMaterial({map,transparent:true,alphaTest:.03,depthWrite:false})
 }));
 const quad=new T.PlaneGeometry(1,1);
 function beast(e){
 const {hw:x,hh:y,kind}=e,g=group(units),shell=group(g);
 const face=new T.Mesh(quad,faces[e.id][0]);face.quaternion.copy(cam.quaternion);g.add(face);
 const color=['#2c9d89','#224b9d','#995320'][kind],inset=['#125448','#112f60','#593321'][kind];
 box(shell,gold,0,0,8,2*x,2*y-6,14,4);
 box(shell,color,0,-1,12,2*x-2,2*y-7,12,4);
 box(shell,inset,0,-1,18,2*x-7,2*y-13,3,1.4);
 box(shell,color,0,y-5,11,2*x-2,8,12,3);
 box(shell,gold,0,y-9,17,2*x-6,1.3,2,.5);
 for(let d of [-1,1]){
  for(let j of [-1,1]){
   egg(shell,gold,d*(x-4),j*(y-7),18,3.3,3.3,2);
   egg(shell,'#814722',d*(x-4),j*(y-7),20,1.5);
  }
  box(shell,'!#ffdf89',d*(x-2),0,18,1.6,11,1,.4);
  if(x>30)for(let k=15;k<x-6;k+=9)box(shell,gold,k*d,y-4,17,4,3,2,.7).rotation.z=d*.55
 }
 if(e.cols===3)for(let d of [-1,1]){
  const trim=group(shell,d*49,0,19);
  box(trim,gold,0,0,0,12,12,2,1).rotation.z=Math.PI/4;
  box(trim,inset,0,0,1,9,9,2,1).rotation.z=Math.PI/4;
  egg(trim,gold,0,0,3,2);
  for(let j of [-1,1])box(trim,gold,j*12,0,1,6,1,1)
 }
 let marks=[-1,0,1].map(i=>box(shell,'!#ffe59c',i*5,y-3,18,3,1.6,1));
 return {g,shell,marks,face}
 }
 const hero=group(units),navy='#254064';
 for(let d of [-1,1]){
 egg(hero,'#784123',7*d,14,6,5,6,5);egg(hero,navy,12*d,5,12,5,8,7);egg(hero,gold,13*d,1,16,5,4,5)
 }
 egg(hero,navy,0,8,10,13,12,10);box(hero,gold,0,11,19,21,3,3,1);
 hero.scale.setScalar(1.28);
 for(let d of [-1,1]){
  box(hero,'#ffedba',d*4,7,21,12,2,2,.7).rotation.z=d*.62;
  egg(hero,gold,d*14,0,21,4,4,2);
  egg(hero,'#6e3419',d*14,0,23,2,2,1)
 }
 const scarf=group(hero,10,1,14);
 for(let i=0;i<6;i++)box(scarf,'#e23214',i*4,-Math.sin(i)*2,0,6,5-i*.4,2,.7);
 egg(hero,'#603316',0,-3,22,14,12,11);
 for(let d of [-1,1])egg(hero,'!#60ffca',5*d,-1,32,2.4,3.4,2);
 let hat=cone(hero,'#d18b40',0,-16,24,21,14);hat.rotation.x=.42;
 egg(hero,'#ffe19b',0,-10,25,21,2,19).rotation.x=.42;
 egg(hero,'#51dc9a',0,-23,28,3.4);
 for(let i=-3;i<=3;i++)box(hero,'#965022',i*2.8,-15,37-Math.abs(i)*1.1,.72,12,1).rotation.z=i*.25;
 const brush=group(hero,-15,4,26);box(brush,'#874323',0,-10,0,3,31,3,1);
 egg(brush,gold,0,-23,0,4,3,4);egg(brush,cream,0,-30,0,4,7,4);cone(brush,'#0c776c',0,-37,0,3,8);
 const pool=new Map(),orbs=Array.from({length:3},()=>egg(units,'#fff4c4',0,0,90,6));
 // Project the painted gate onto the raised parapets, channels and floor.
 let image=null;const tex=new T.Texture();
 
 const coords=[],uv=[],indices=[];
 const cols=[[0,25],[11,24],[12,1],[21,1],[22,13],[29,13],[31,0],[329,0],[331,13],[338,13],[339,1],[348,1],[349,24],[360,25]];
 const rows=[[0,58],[35,54],[44,36],[57,25],[103,24],[119,3],[123,0],[608,0],[616,9],[640,9]];
 rows.forEach(([y,h],j)=>cols.forEach(([x,w],i)=>{
  const z=-75+Math.max(h,w),k=j*cols.length+i;
  coords.push(x,-y-.46*z,z);uv.push(x/360,1-y/640);
  if(i&&j)indices.push(k-cols.length-1,k-1,k,k-cols.length-1,k,k-cols.length)
 }));
 const deck=new T.BufferGeometry();
 deck.setAttribute('position',new T.Float32BufferAttribute(coords,3));
 deck.setAttribute('uv',new T.Float32BufferAttribute(uv,2));deck.setIndex(indices);
 const water=new T.ShaderMaterial({
  uniforms:{art:{value:tex},clock:{value:0},isWet:{value:1}},side:T.DoubleSide,
  vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform sampler2D art;uniform float clock;uniform float isWet;varying vec2 v;
  void main(){
   vec2 p=vec2(v.x,1.-v.y);float edge=min(p.x,1.-p.x);
   float lane=smoothstep(.029,.039,edge)*(1.-smoothstep(.053,.062,edge))*step(.19,p.y)*step(p.y,.95);
   float fall=(1.-smoothstep(.012,.028,abs(p.y-.189)))*smoothstep(.28,.36,edge);
   float ripple=sin(610.*p.y-clock*5.+sin(p.x*78.))*cos(p.x*120.+clock*2.);
   vec2 sampleUV=v+vec2(.0018*ripple,.003*sin(260.*p.y-clock*4.))*(lane+fall)*isWet;
   vec3 light=texture2D(art,sampleUV).rgb;
   float lamp=exp(-42.*distance(vec2(edge,p.y),vec2(.19,.105)));
   light+=vec3(1.,.7,.22)*lamp*(.11+.05*sin(clock*3.));
   light+=vec3(.10,.22,.22)*ripple*(.55*lane+.68*fall)*isWet;
   gl_FragColor=vec4(light,1.);
  }`
 });
 const terrain=new T.Mesh(deck,water);scene.add(terrain);
 const backdrop=document.createElement('canvas');backdrop.width=720;backdrop.height=1280;
 let stamp=-1;
 return {background(ctx,t){
 const id=realm();
 if(image!==plates[id]&&plates[id].naturalWidth){
  image=plates[id];tex.dispose();tex.image=image;tex.needsUpdate=true;stamp=-1;
  water.uniforms.isWet.value=id===0||id===3?1:0
 }
 if(!image?.naturalWidth)return;
 if(stamp!==Math.floor(t*15)){
  stamp=Math.floor(t*15);water.uniforms.clock.value=t;terrain.visible=true;units.visible=false;
  renderer.render(scene,cam);backdrop.getContext('2d').drawImage(renderer.domElement,0,0);
  terrain.visible=false;units.visible=true
 }
 ctx.drawImage(backdrop,0,0,360,640)
 },render(ctx,actors,player,balls,t){
 terrain.visible=false;
 for(const slot of pool.values())slot.used=0;
 for(const e of actors){
 const key=[e.kind,e.cols,e.rows].join('-');
 if(!pool.has(key))pool.set(key,{used:0,list:[]});
 const slot=pool.get(key),o=slot.list[slot.used++]??=beast(e),shell=e.state==='shell';
 o.g.visible=true;o.shell.visible=shell&&(!e.boss||e.phase==='push'||e.phase==='retreat');o.marks.forEach((m,i)=>m.visible=i<(e.boss?Math.ceil(e.hp/9):e.hp));
 o.g.position.set(e.x,-e.y-6,0);
 const {W,H,frame}=portrait(e);
 o.face.material=faces[e.id][frame];
 const k=e.state==='pop'?1+.15*Math.sin(e.age*17):1;
 o.face.scale.set(W*k,H*k*f,1);
 o.face.position.set(0,6-.46*60+(shell?2:0)+Math.sin(t*4+e.x)*.8,60);
 o.face.quaternion.copy(cam.quaternion);
 o.face.rotateZ(e.phase==='roll'?(e.tx<180?1:-1)*Math.PI*2*e.clock/1.4:e.state==='charge'?e.age*10:e.flash>0?.055:0)
 }
 for(const slot of pool.values())for(let i=slot.used;i<slot.list.length;i++)slot.list[i].g.visible=false;
 hero.position.set(player.x,-player.y-7,0);hero.rotation.z=-player.v*.12;
 scarf.rotation.z=Math.sin(t*6)*.22;brush.rotation.z=.24-player.v*.33;
 orbs.forEach((o,i)=>{let b=balls[i];o.visible=b.live;if(b.live)o.position.set(b.x,-b.y-41.4,90)});
 renderer.render(scene,cam);ctx.drawImage(renderer.domElement,0,0,360,640)
 }}
}
