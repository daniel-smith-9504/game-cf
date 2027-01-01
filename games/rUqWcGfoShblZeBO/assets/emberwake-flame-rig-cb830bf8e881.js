// Offline and runtime share the same local coordinates. Y up, Z along bore.
window.EmberwakeFlame=(()=>{
function mount(T){
  const root=new T.Group(),carriage=new T.Group(),pitch=new T.Group(),muzzle=new T.Object3D();
  root.name='喷火枪';root.add(carriage);carriage.add(pitch);pitch.position.y=.363;
  const steel=0x354650,black=0x19252b,brass=0xb98944,bright=0xe2b977,red=0x903b2a;
  const mats=new Map(),parts=[];
  function part(parent,geo,col,x,y,z,name){
    if(!mats.has(col))mats.set(col,new T.MeshStandardMaterial({color:col,metalness:col===black?.18:.46,roughness:col===brass?.36:.58}));
    const m=new T.Mesh(geo,mats.get(col));m.name=name;m.position.set(x,y,z);parent.add(m);parts.push(m);return m
  }
  function box(g,col,x,y,z,w,h,d,n){return part(g,new T.BoxGeometry(w,h,d),col,x,y,z,n)}
  function tube(g,col,x,y,z,r,h,n,axis='z',steps=10){
    const m=part(g,new T.CylinderGeometry(r,r,h,steps),col,x,y,z,n);
    if(axis==='z')m.rotation.x=Math.PI/2;
    if(axis==='x')m.rotation.z=Math.PI/2;
    return m
  }
  const bed=tube(root,steel,0,.032,0,.253,.086,'固定底座','y',14);
  tube(root,black,0,.096,0,.209,.046,'滚道','y',14);
  tube(carriage,brass,0,.138,0,.222,.045,'回转齿圈','y',14);
  tube(carriage,steel,0,.18,0,.188,.047,'回转台','y',12);
  for(const s of [-1,1]){
    box(carriage,steel,.131*s,.292,0,.059,.213,.20,'耳轴架');
    tube(carriage,brass,.147*s,.363,0,.071,.083,'耳轴','x');
    tube(carriage,black,.195*s,.363,0,.036,.017,'压帽','x',6);
    tube(carriage,red,s*.112,.294,-.222,.086,.217,'储油筒','y');
    for(const y of [.213,.371])tube(carriage,brass,s*.112,y,-.222,.09,.026,'箍带','y');
    tube(carriage,black,s*.112,.422,-.222,.046,.044,'油阀','y',8);
    const points=[[.112,.438,-.222],[.153,.511,-.24],[.212,.486,-.16],[.211,.36,-.061],[.179,.362,0]];
    part(carriage,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(([x,y,z])=>new T.Vector3(x*s,y,z))),7,.016,5,false),black,0,0,0,'耐压管');
  }
  box(pitch,steel,0,0,.03,.184,.147,.241,'阀体');
  tube(pitch,brass,0,0,.158,.093,.089,'调压套','z',8);
  tube(pitch,black,0,0,.278,.072,.171,'供油管');
  const nozzle=new T.Group();pitch.add(nozzle);
  tube(nozzle,steel,0,0,.526,.054,.41,'枪管');
  for(const z of [.36,.416,.472])tube(nozzle,brass,0,0,z,.079,.025,'散热肋');
  box(nozzle,black,0,-.072,.556,.034,.036,.409,'引火管');
  tube(nozzle,bright,0,-.074,.765,.026,.086,'点火嘴','z',7);
  const profile=[[.053,.63],[.082,.67],[.101,.801],[.098,.832],[.076,.832],[.060,.715],[.038,.709],[.038,.63],[.053,.63]];
  part(nozzle,new T.LatheGeometry(profile.map(v=>new T.Vector2(...v)),12),brass,0,0,0,'喷口护罩').rotation.x=Math.PI/2;
  tube(nozzle,black,0,0,.724,.042,.064,'喷芯');
  nozzle.add(muzzle);muzzle.position.z=.837;muzzle.name='燃油出口';
  const stump=tube(pitch,0x381e17,0,.006,.334,.066,.05,'断管');stump.visible=false;stump.rotation.z=.29;
  const aim=(yaw,elevation)=>{carriage.rotation.y=yaw;pitch.rotation.x=-T.MathUtils.clamp(elevation,-.16,.56)};
  function damage(broken){
    nozzle.visible=!broken;stump.visible=broken;
    muzzle.userData.disabled=broken;
  }
  let pedestal;
  function uninstall(){
    root.removeFromParent();root.position.set(0,0,0);root.scale.setScalar(1);
    if(!pedestal)return;
    pedestal.removeFromParent();
    for(const m of parts.slice())if(m.parent===pedestal){m.geometry.dispose();parts.splice(parts.indexOf(m),1)}
    pedestal=null
  }
  function install(parent,origin,scale,raised=false,side=-1){
    uninstall();pedestal=new T.Group();
    pedestal.name='炮位适配座';
    parent.add(pedestal);pedestal.position.copy(origin);pedestal.scale.setScalar(scale);
    pedestal.add(root);
    if(raised){
      box(pedestal,steel,-side*.111,.145,0,.108,.328,.218,'承重柱');
      box(pedestal,black,-side*.112,-.01,0,.145,.052,.258,'座脚');
      box(pedestal,steel,side*.044,.299,0,.422,.039,.336,'外伸台');
      for(const s of [-1,1])box(pedestal,brass,-side*.111,.154,s*.11,.065,.239,.014,'加强筋');
      root.position.set(side*.098,.326,0);root.scale.setScalar(.62);
    }
    pedestal.updateMatrixWorld(true);
    return pedestal
  }
  return {root,carriage,pitch,muzzle,bed,nozzle,parts,aim,damage,install,uninstall,
    dispose(){uninstall();for(const p of parts)p.geometry.dispose();for(const m of mats.values())m.dispose()}}
}
// The caller owns heat accumulation. Damage never follows instantaneous temperature down.
function plate(T,kind){
  const wood=kind==='wood',w=4.6,h=2.55,nx=88,ny=50;
  const V=(...a)=>new T.Vector3(...a),geo=new T.BufferGeometry(),xyz=[],colors=[],uv=[],faces=[];
  const rough=(x,y)=>Math.sin(113*x+29*y)*Math.cos(47*y+11*x);
  const pitch=w/nx;
  for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
    const x=(i/nx-.5)*w,y=(j/ny-.5)*h,k=xyz.length/3;
    const grain=wood?.006*Math.sin(31*y+Math.sin(x*5)):.002*rough(x,y);
    xyz.push(x,y,grain);uv.push(i/nx,j/ny);colors.push(1,1,1);
    if(i<nx&&j<ny){
      const a=k+1,b=k+nx+1,c=b+1;
      faces.push([k,a,c],[k,c,b])
    }
  }
  const rest=Float32Array.from(xyz),position=new T.Float32BufferAttribute(xyz,3),color=new T.Float32BufferAttribute(colors,3);
  geo.setAttribute('position',position);geo.setAttribute('color',color);geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=560;
  const ctx=canvas.getContext('2d'),data=ctx.createImageData(canvas.width,canvas.height);
  for(let y=0;y<560;y++)for(let x=0;x<1024;x++){
    const j=4*(y*1024+x),noise=rough(x,y),row=Math.floor(y/80),fibre=y+.9*Math.sin(.017*x+row*4)+.54*Math.sin(.07*x+y*.054);
    const shade=wood?(.92+.1*Math.sin(row*8)+.05*Math.sin(fibre*1.83)+.058*Math.sin(fibre*.61)+noise*.08):
      .96+.04*Math.sin(y*.14)+.07*noise+.025*Math.sin(.009*x+.02*y);
    const v=wood?[154,104,64]:[106,132,141];
    for(let q=0;q<3;q++)data.data[j+q]=v[q]*shade;
    data.data[j+3]=255
  }
  ctx.putImageData(data,0,0);
  for(let y=0;y<560;y+=wood?80:280){
    ctx.fillStyle='#101619a8';ctx.fillRect(0,y,1024,3);ctx.fillStyle='#ffffff44';ctx.fillRect(0,y+3,1024,2);
    for(const x of wood?[28,991]:[24,119,225,334,445,551,666,777,889,1000]){
      for(const [off,c] of [[2,'#161619af'],[-1,'#dbc09b96'],[0,wood?'#44291c':'#687e82']]){
        ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y+17+off,wood?4:6,0,Math.PI*2);ctx.fill()
      }
    }
  }
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  const skin=new T.MeshStandardMaterial({map:tex,vertexColors:true,roughness:wood?.88:.51,metalness:wood?0:.44,side:T.DoubleSide});
  const mesh=new T.Mesh(geo,skin),edge=new T.Mesh(new T.BufferGeometry(),new T.MeshStandardMaterial({color:wood?0x261810:0x473a30,side:T.DoubleSide,roughness:.82}));
  mesh.name=kind;mesh.add(edge);
  const marks=[],holes=[],corner=V(),local=V(),world=V(),C=new T.Color();
  const scar=new Float32Array(position.count),heat=new Float32Array(position.count);
  function stamp(point,radius,temp,loss){
    for(let i=0;i<position.count;i++){
      const x=rest[i*3]-point.x,y=rest[i*3+1]-point.y;
      const d=Math.hypot(x*(wood?.75:1),y*(wood?1.24:1))/radius;
      if(d>1.7)continue;
      const hash=rough(x,y);
      const torn=wood?.17*Math.sin(95*y)+.09*hash:.085*hash;
      const amount=Math.max(0,1-(d+torn)*.67);
      heat[i]=Math.max(heat[i],temp*amount);
      scar[i]=Math.max(scar[i],loss*amount);
    }
  }
  function rebuild(){
    const ix=[],rim=[],border=new Map();holes.length=0;
    for(let i=0;i<position.count;i++){
      const x=rest[3*i],y=rest[3*i+1],loss=scar[i],warm=heat[i],p=Math.min(1,loss),noise=rough(x,y);
      let z=rest[3*i+2];
      if(wood){
        z-=p*p*(.074+.044*noise);
        C.setScalar(1-.965*Math.min(1,p*1.46));C.r+=warm*warm*1.8;C.g+=warm**3*.38;
      }else{
        const buckle=T.MathUtils.smoothstep(p,.32,1);
        z+=buckle*(.12+.092*Math.sin(17*x+11*y)+.073*noise);
        C.setRGB(1-.67*p+warm*warm*6,1-.77*p+.19*warm,1-.52*p-.35*warm);
      }
      position.setZ(i,z);color.setXYZ(i,C.r,C.g,Math.max(.02,C.b))
    }
    for(const f of faces){
      const [a,b,c]=f;
      if(scar[a]+scar[b]+scar[c]<3){ix.push(a,b,c);continue}
      holes.push(f);
      for(let j=0;j<3;j++){
        const lo=f[j],hi=f[(j+1)%3],key=Math.min(lo,hi)*position.count+Math.max(lo,hi);
        if(!border.delete(key))border.set(key,[lo,hi])
      }
    }
    for(const [a,b] of border.values()){
      const A=V().fromBufferAttribute(position,a),B=V().fromBufferAttribute(position,b);
      const u=A.clone(),v=B.clone();u.z-=.089;v.z-=.089;
      for(const p of [A,B,u,B,v,u])rim.push(p.x,p.y,p.z)
    }
    if(!geo.index||geo.index.count!==ix.length){geo.dispose();geo.setIndex(ix)}position.needsUpdate=color.needsUpdate=true;geo.computeVertexNormals();geo.computeBoundingSphere();geo.computeBoundingBox();
    const g=edge.geometry;g.dispose();g.setAttribute('position',new T.Float32BufferAttribute(rim,3));g.computeVertexNormals();g.computeBoundingSphere();
  }
  function update(list){
    heat.fill(0);for(const m of list)stamp(m.local,m.radius,m.heat,m.damage);
    rebuild()
  }
  function aperture(surface,callback){
    mesh.updateWorldMatrix(true,false);
    let area=0;
    for(const f of holes){
      local.set(0,0,0);
      for(const i of f)local.add(corner.fromBufferAttribute(position,i));
      local.multiplyScalar(1/3);world.copy(local).applyMatrix4(mesh.matrixWorld);
      const depth=surface(world.x,world.z)-world.y;
      if(depth<=0)continue;
      const da=pitch*h/ny*.5;
      area+=da;callback?.(world,depth,da)
    }
    return area
  }
  rebuild();
  return {mesh,edge,holes,marks,w,h,update,aperture,
    contact(hit,ship,radius){
      const normal=hit.face.normal.clone().applyNormalMatrix(new T.Matrix3().getNormalMatrix(mesh.matrixWorld));
      return {local:mesh.worldToLocal(hit.point.clone()),point:ship.worldToLocal(hit.point.clone()),normal:normal.transformDirection(ship.matrixWorld.clone().invert()),radius}
    },
    reset(){marks.length=0;scar.fill(0);heat.fill(0);rebuild()},
    dispose(){mesh.removeFromParent();geo.dispose();edge.geometry.dispose();edge.material.dispose();tex.dispose();skin.dispose()}
  }
}
// Sample the flow in time for collisions. Fill between neighbouring samples
// in world space so turning the weapon cannot move previously emitted fuel.
const streamSpec={seconds:2.4,extension:.8,recharge:3,interval:.05};
function flameTrail(T,scene,renderer,low=false){
  // Each pair spans two actual adjacent packets. Coordinates are flight
  // seconds, so the eddies travel through the joins, even while turning.
  const capacity=low?1536:3072,geo=new T.BufferGeometry()
  const attr=(name,size)=>{
    const a=new T.BufferAttribute(new Float32Array(capacity*4*size),size)
    geo.setAttribute(name,a.setUsage(T.DynamicDrawUsage));return a
  }
  const pos=attr('position',3),axis=attr('along',4),shape=attr('shape',4)
  const ix=new Uint16Array(6*capacity)
  for(let i=0;i<capacity;i++){
    const k=i*4;ix.set([k,k+1,k+2,k+2,k+1,k+3],6*i)
  }
  geo.setIndex(new T.BufferAttribute(ix,1))
  // Tileable, bilinearly filtered noise without consuming simulation RNG.
  const values=new Uint8Array(128*128)
  let state=34567
  for(let i=0;i<values.length;i++){
    state=(Math.imul(state,1664525)+1013904223)>>>0;values[i]=state>>>24
  }
  const tex=new T.DataTexture(values,128,128,T.RedFormat)
  tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.needsUpdate=true
  const mat=new T.ShaderMaterial({
    transparent:true,side:T.DoubleSide,depthWrite:false,forceSinglePass:true,
    uniforms:{grain:{value:tex},clock:{value:0},height:{value:1}},
    defines:low?{SMALL_JET:1}:{},
    vertexShader:`attribute vec4 along;attribute vec4 shape;varying float cap;
      uniform float height;
      varying vec4 v;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        vec3 dir=mat3(modelViewMatrix)*along.xyz;cap=along.w;
        vec2 d=dir.xy*p.z-p.xy*dir.z;
        vec2 side=vec2(-d.y,d.x)*inversesqrt(max(dot(d,d),.000001));
        float grow=1.-exp(-shape.y*8.);
        float size=abs(shape.x)*(.134+.48*grow+.29*shape.z);
        float pixel=-2.*p.z/(height*projectionMatrix[1][1]);
        p.xy+=side*sign(shape.x)*max(size,2.35*pixel);
        gl_Position=projectionMatrix*p;
        v=vec4(sign(shape.x),shape.yzw);
      }`,
    fragmentShader:`uniform sampler2D grain;uniform float clock;varying float cap;
      varying vec4 v;
      float noise(vec2 p){return texture2D(grain,(p+.5)/128.).r;}
      void main(){
        float age=v.y,travel=v.z,seed=v.w;
        float spread=smoothstep(.0,.72,travel);
        float ends=smoothstep(.54,1.07,travel);
        float u=age*19.-clock*14.8;
        float roll=noise(vec2(u+seed,clock*2.3+seed));
        float bend=noise(vec2(age*11.-clock*6.2,seed+clock*1.8));
        float x=v.x-(bend-.5)*(.09+.51*spread);
        vec2 flow=vec2(u*1.64+seed,4.2*x+roll*2.+seed);
        float fold=noise(flow+vec2(1.2*bend,-clock*2.));
        float grit=noise(flow*2.35+vec2(4.*clock,fold*1.6));
        #ifndef SMALL_JET
          grit=mix(grit,noise(flow*5.7+vec2(roll,3.*fold)),.33);
        #endif
        float swirl=.46*(fold-.5)+.48*(grit-.5)+.31*(roll-.5);
        #ifndef SMALL_JET
          float thread=noise(vec2(u*2.65+grit,14.*x+fold*2.4+seed+clock*2.));
          swirl+=.24*(thread-.5);
        #endif
        float width=.39+.086*(roll-.5)-.125*spread-.095*ends;
        float fuel=width-abs(x)+swirl*(.52+.73*spread);
        // Split the entrained sheet downwind of the crest. Keep a narrow
        // liquid heart until it begins to break into separate streaks.
        float strand=abs(x-(roll-.5)*.93);
        fuel=max(fuel,spread*(.18+.45*swirl)-strand-.09);
        float core=(.13-.165*ends)-abs(x+.085*(fold-.5))+.08*(grit-.5);
        fuel=max(fuel,core);
        float torn=smoothstep(.015,.58,cap+.32*(grit-.5)-abs(x)*.14);
        fuel-=.38*(1.-torn);
        float hot=smoothstep(-.08,.30,fuel+.08*grit);
        vec3 c=mix(vec3(.98,.226,.026),vec3(1.,.705,.094),hot);
        c=mix(c,vec3(1.,.982,.735),smoothstep(.20,.54,fuel+.17*roll+.08*grit));
        float fringe=(1.-smoothstep(.2,1.,abs(v.x)));
        float alpha=mix(.105*fringe,smoothstep(-.12,.055,fuel),.96);
        alpha=max(alpha,.21*fringe*(.46+fold));
        float haze=smoothstep(.24,.85,abs(x))*(.025+.075*grit);
        gl_FragColor=vec4(c,(alpha+haze)*torn*(1.-smoothstep(.77,1.,abs(v.x))));
      }`
  })
  const cloud=new T.Mesh(geo,mat);cloud.frustumCulled=false;cloud.renderOrder=3
  scene.add(cloud);cloud.visible=false
  let n=0,epoch=0,serial=0
  const flows=new WeakMap(),demo={},dir=new T.Vector3(),join=new T.Vector3()
  function line(a,b,start,end,width,scale=1,d){
    if(n>=capacity||a.distanceToSquared(b)<1e-10)return
    const stream=d?.stream??demo
    let f=flows.get(stream)
    if(!f){f={seed:(++serial*37.217)%113,dir:new T.Vector3()};flows.set(stream,f)}
    const k=n++*4,flight=d?.flight??1,r=scale*width
    dir.subVectors(b,a).normalize()
    join.copy(dir)
    const joined=f.epoch===epoch&&f.last===a&&dir.dot(f.dir)>-.55
    if(joined){
      join.add(f.dir).normalize()
      axis.setXYZW(f.k,join.x,join.y,join.z,1);axis.setXYZW(f.k+1,join.x,join.y,join.z,1)
    }
    for(let j=0;j<4;j++){
      const p=j<2?a:b,t=j<2?start:end,q=j<2?join:dir
      pos.setXYZ(k+j,p.x,p.y,p.z)
      // Fade free ends only. At the outlet and surface the flame stays rooted.
      const pinned=j<2?joined||a===stream.hit?.p:end===0
      axis.setXYZW(k+j,q.x,q.y,q.z,pinned?1:j<2&&end>0?.37:0)
      shape.setXYZW(k+j,j%2?r:-r,t,Math.min(1.2,t/flight),f.seed)
    }
    f.epoch=epoch;f.k=k+2;f.last=b;f.dir.copy(dir)
  }
  function finish(){
    cloud.visible=n>0;geo.setDrawRange(0,n*6);mat.uniforms.height.value=renderer.domElement.height
    if(n)for(const a of [pos,axis,shape]){
      a.clearUpdateRanges();a.addUpdateRange(0,n*4*a.itemSize);a.needsUpdate=true
    }
  }
  // Detached smoke, stripped fuel and impact spray reuse the surface batch.
  // No heat, collision, networking or additional lights are created here.
  const motes=[],limit=low?144:360
  let count=0
  function emit(p,v,size,type,seed,life,opacity){
    if(count===limit)return
    const m=motes[count++]??={p:new T.Vector3(),v:new T.Vector3()}
    m.p.copy(p);m.v.copy(v);m.size=size;m.type=type;m.seed=seed
    m.life=life;m.t=0;m.opacity=opacity
  }
  const vel=new T.Vector3(),normal=new T.Vector3(),slide=new T.Vector3(),side=new T.Vector3(),up=new T.Vector3(0,1,0)
  function spray(d,contact,water){
    const seed=d.serial*2.399+d.p.x
    if(water)normal.copy(up)
    else if(contact.normal?.isVector3)normal.copy(contact.normal)
    else if(contact.face?.normal&&contact.object)normal.copy(contact.face.normal).transformDirection(contact.object.matrixWorld)
    else normal.copy(d.v).normalize().negate()
    normal.normalize()
    if(normal.dot(d.v)>0)normal.negate()
    slide.copy(d.v).normalize().projectOnPlane(normal)
    side.crossVectors(normal,slide)
    if(side.lengthSq()<.001)side.set(1,0,0).projectOnPlane(normal)
    side.normalize()
    const push=1.25+Math.abs(normal.dot(d.v))*.051
    for(let i=0;i<(low?2:4);i++){
      const phi=seed+i*2.4
      vel.copy(slide).multiplyScalar(4.6).addScaledVector(side,3.5*Math.sin(phi))
      vel.addScaledVector(normal,push*(.58+.39*Math.cos(phi)));vel.y+=.95+.48*Math.sin(phi*3)
      emit(d.p,vel,d.width*(i?.148:.46),i?2:0,phi,.21+.056*Math.sin(phi),.92)
    }
    if(water){
      vel.copy(slide).multiplyScalar(1.6);vel.y=1.8
      emit(d.p,vel,1.2,4,seed,.43,.47)
    }
  }
  function wake(d){
    const t=d.age/d.flight,band=Math.floor(t*6)
    if(d.jetBand===undefined&&d.stream.nozzle&&d.serial===d.stream.serial&&d.age<.08){
      vel.copy(d.v).multiplyScalar(.065);vel.y+=.52
      emit(d.stream.nozzle,vel,.235*d.width,0,d.serial*.71,.135,.70)
    }
    if(d.jetBand===band)return
    d.jetBand=band
    if(band<1||t>1||low&&band%2===0)return
    const seed=d.serial*3.883+band*1.734+d.p.z*.42
    vel.copy(d.v).multiplyScalar(.13)
    vel.y=1.12+.71*Math.sin(seed)
    if((d.serial+band)%3===0)emit(d.p,vel,d.width*(.53+1.02*t),1,seed,.59,.35)
    if(t>.41&&Math.sin(seed*7)>.2){
      vel.copy(d.v).multiplyScalar(.43);vel.x+=1.3*Math.cos(seed);vel.z+=1.3*Math.sin(seed);vel.y+=1.1
      emit(d.p,vel,d.width*.124,2,seed,.18,.87)
    }
  }
  function drift(field,dt){
    for(let i=count-1;i>=0;i--){
      const m=motes[i],u=(m.t+=dt)/m.life
      if(u>=1){motes[i]=motes[--count];motes[count]=m;continue}
      const fog=m.type===1||m.type===4
      m.p.addScaledVector(m.v,dt)
      m.v.y+=dt*(fog?1.2:-11)
      m.v.multiplyScalar(Math.exp(-dt*(fog?2.7:3.4)))
      field.dot(m.p.x,m.p.y,m.p.z,m.size*(fog?.54+1.15*u:1-.37*u),m.type,m.seed,m.opacity*(1-u)*(fog?Math.min(1,6*u):1))
    }
  }
  return {line,finish,cloud,wake,spray,drift,get lingering(){return count>0},
    begin(t){epoch++;n=0;mat.uniforms.clock.value=t},clear(){cloud.visible=false;count=0}}
}
// Keep the same two light slots across ignition and quench. Adding lights
// mid-frame would compile a new variant of every visible lit material.
const pools=new WeakMap()
function fireLights(T,scene){
  let pool=pools.get(scene)
  if(!pool){
    pool=[]
    for(let j=0;j<2;j++){
      const l=new T.PointLight(0xff872d,0,3,1.5)
      l.name='附着火光';scene.add(l);pool.push(l)
    }
    pools.set(scene,pool)
  }
  return pool
}
// Each anchor feeds a swept three-dimensional volume. Rings drift and
// distort in world space. A camera change never rotates the flame.
function convectedFire(T,parent,clock){
  const geometry=new T.InstancedBufferGeometry(),steps=11,sides=8,vertices=[],indices=[]
  for(let j=0;j<=steps;j++)for(let i=0;i<sides;i++){
    const angle=2*Math.PI*i/sides
    vertices.push(Math.cos(angle),j/steps,Math.sin(angle))
    const a=j*sides+i,b=j*sides+(i+1)%sides
    if(j)indices.push(a-sides,a,b-sides,b-sides,a,b)
  }
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geometry.setIndex(indices)
  const limit=7*Math.ceil(4096/23)
  function attribute(name){
    const attr=new T.InstancedBufferAttribute(new Float32Array(limit*4),4)
    geometry.setAttribute(name,attr.setUsage(T.DynamicDrawUsage))
    return attr
  }
  const foot=attribute('foot'),flow=attribute('flow'),form=attribute('form')
  // Pack neighbouring Z levels into RG. Two filtered reads interpolate
  // a 3-D scalar field. There are no stored flame shapes or animation frames.
  const pixels=new Uint8Array(128*128*2)
  let state=701
  for(let i=0;i<pixels.length;i+=2){
    state=(Math.imul(state,1664525)+1013904223)>>>0;pixels[i]=state>>>24
  }
  for(let y=0;y<128;y++)for(let x=0;x<128;x++)
    pixels[2*(y*128+x)+1]=pixels[2*(((y+37)%128)*128+(x+17)%128)]
  const tile=new T.DataTexture(pixels,128,128,T.RGFormat)
  tile.wrapS=tile.wrapT=T.RepeatWrapping;tile.magFilter=tile.minFilter=T.LinearFilter;tile.needsUpdate=true
  const field=`
    uniform sampler2D grain;
    uniform float clock;
    varying vec3 coord;
    varying vec4 gas;
    float noise3(vec3 p){
      vec3 a=floor(p),b=fract(p);
      b=b*b*(3.-2.*b);
      vec2 uv=a.xy+b.xy+vec2(17.,37.)*a.z;
      vec2 pair=texture2D(grain,(uv+.5)/128.).rg;
      return mix(pair.x,pair.y,b.z);
    }`
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    uniforms:{clock,grain:{value:tile}},
    vertexShader:field+`
      attribute vec4 foot,flow,form;
      void main(){
        float y=position.y,phase=form.x;
        float t=clock*(1.48+.18*sin(phase));
        float lag=clock-y*(.38+.073*cos(phase));
        vec3 packet=vec3(phase,lag*4.7,form.y);
        float surge=noise3(packet);
        float gust=noise3(vec3(form.y,lag*3.1,1.2));
        vec2 eddy=vec2(surge-.5,noise3(packet+8.1)-.5);
        float twist=phase+.67*y+2.1*surge;
        float sn=sin(twist),cs=cos(twist);
        vec2 ring=mat2(cs,sn,-sn,cs)*position.xz;
        float fold=noise3(vec3(phase+ring.x,5.*y-t*3.4,ring.y+form.y));
        float lobe=ring.x*ring.y*2.*sin(lag*7.+phase);
        float width=form.w*(.62+.79*sin(3.54*y))*(1.-.71*y)
          *(.38+.91*fold+.32*(surge-.5)+.12*lobe)*(1.-smoothstep(.77,1.,y))
          *(.25+.75*smoothstep(.0,.27,y));
        vec3 center=foot.xyz;
        center.y+=foot.w*y*(.94+.085*gust+.054*lobe+.075*(fold-.5));
        center.xz+=foot.w*(flow.xy*y*(.24+.76*y)+flow.zw*(1.-exp(-6.*y)));
        center.xz+=foot.w*y*(.34*eddy+vec2(.27,-.15)*(gust-.5));
        center.xz+=foot.w*width*ring;
        vec4 view=modelViewMatrix*vec4(center,1.);
        gl_Position=projectionMatrix*view;
        vec3 radial=mat3(modelViewMatrix)*vec3(ring.x,.08+.55*y,ring.y);
        gas=vec4(phase,t,form.z,dot(normalize(radial),normalize(-view.xyz)));
        coord=vec3(ring.x,y,ring.y);
      }`,
    fragmentShader:field+`
      void main(){
        float y=coord.y,t=gas.y,seed=gas.x;
        vec3 q=vec3(coord.x*1.38+seed,4.1*y-t*3.4,coord.z*1.38+seed*.41);
        float plume=noise3(q*.73);
        float roll=noise3(q+vec3(plume*1.9,0.,-plume));
        q.xz+=vec2(roll-.5,plume-.5)*(1.1+y);
        float curl=noise3(q*2.36+vec3(roll,t*.76,plume));
        float shred=noise3(q*4.23+vec3(curl*1.9,roll,plume));
        float rim=smoothstep(-.12,.92,gas.w);
        float fuel=.43-.86*y+.26*rim+(.63+.34*y)*(plume-.5)
          +.54*(roll-.5)+.48*(curl-.5)+.32*(shred-.5);
        float veil=smoothstep(.0,.165,y)*(1.-smoothstep(.71,1.,y));
        float alpha=smoothstep(-.115,.29,fuel)*(.065+.69*rim)*veil*gas.z;
        vec3 c=mix(vec3(.52,.033,.004),vec3(1.,.27,.012),smoothstep(-.12,.27,fuel));
        c=mix(c,vec3(1.,.76,.18),smoothstep(.12,.56,fuel));
        c=mix(c,vec3(1.,.98,.72),smoothstep(.47,.91,fuel));
        gl_FragColor=vec4(c,alpha);
      }`
  })
  const mesh=new T.Mesh(geometry,material)
  mesh.frustumCulled=false;mesh.renderOrder=parent.renderOrder+.1
  mesh.visible=false;parent.add(mesh)
  let count=0
  return {
    reset(){count=0;geometry.instanceCount=0;mesh.visible=false},
    rise(root,h,windX,windZ,normal,phase,seed,energy,width){
      if(count>=limit)return
      foot.setXYZW(count,root.x,root.y,root.z,h)
      flow.setXYZW(count,windX,windZ,normal.x*.17,normal.z*.17)
      form.setXYZW(count++,phase,seed,energy,width)
    },
    finish(){
      mesh.visible=count>0;geometry.instanceCount=count
      if(count)for(const a of [foot,flow,form]){
        a.clearUpdateRanges();a.addUpdateRange(0,4*count);a.needsUpdate=true
      }
    }
  }
}
// A shared world-space flame bed. Adjacent deposits sample the same eddies.
function oilFilm(T,parent,clock){
  const geo=new T.BufferGeometry(),sides=12,limit=128,stride=sides+1
  const pos=new T.BufferAttribute(new Float32Array(limit*stride*3),3)
  const fuel=new T.BufferAttribute(new Float32Array(limit*stride*2),2)
  const index=[]
  for(let j=0;j<limit;j++)for(let i=0,b=j*stride;i<sides;i++)
    index.push(b,b+1+i,b+1+(i+1)%sides)
  geo.setAttribute('position',pos);geo.setAttribute('fuel',fuel);geo.setIndex(index)
  const mesh=new T.Mesh(geo,new T.ShaderMaterial({
    uniforms:{clock},transparent:true,depthWrite:false,side:T.DoubleSide,
    vertexShader:`attribute vec2 fuel;varying vec2 f,q;
      void main(){f=fuel;q=position.xz;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform float clock;varying vec2 f,q;
      float hash(vec2 p){vec3 a=fract(p.xyx*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
      float noise(vec2 p){vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
        return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y);}
      void main(){
        vec2 p=q*2.-clock*vec2(.38,.21);
        float roll=noise(p),lace=noise(p*3.2+roll*2.-clock*.55);
        float d=f.x+.28*(roll-.5)+.12*(lace-.5);
        float heat=smoothstep(.13,.65,d+.37*(lace-.5));
        vec3 c=mix(vec3(.19,.065,.036),vec3(1.,.255,.018),smoothstep(.01,.25,d));
        c=mix(c,vec3(1.,.76,.16),heat*(.25+.75*lace));
        gl_FragColor=vec4(c,f.y*smoothstep(.0,.18,d)*.92);
      }`
  }))
  mesh.material.forceSinglePass=true;mesh.frustumCulled=false;mesh.renderOrder=3;parent.add(mesh)
  let count=0
  return {reset(){count=0;mesh.visible=false},add(p,r,a,seed,water,t){
    if(count>=limit)return
    const b=count++*stride
    pos.setXYZ(b,p.x,p.y+.035,p.z);fuel.setXY(b,1,a)
    for(let i=0;i<sides;i++){
      const u=i*Math.PI*2/sides,rad=r*(1+.12*Math.sin(3*u+seed+t*.83)+.07*Math.cos(5*u-seed-t))
      const x=p.x+rad*Math.cos(u)*1.12,z=p.z+rad*Math.sin(u)
      pos.setXYZ(b+i+1,x,water?water(x,z)+.08:p.y+.035,z);fuel.setXY(b+i+1,-.12,a)
    }
  },finish(){
    mesh.visible=count>0
    if(count){geo.setDrawRange(0,count*sides*3);pos.needsUpdate=fuel.needsUpdate=true}
  }}
}
function surfaceFire(T,scene,renderer,reflection=new T.Vector4(0,0,0,0),camera=null){
  const capacity=4096,geo=new T.BufferGeometry();
  const position=new T.BufferAttribute(new Float32Array(capacity*3),3);
  const effect=new T.BufferAttribute(new Float32Array(capacity*4),4);
  geo.setAttribute('position',position);geo.setAttribute('effect',effect);
  const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    uniforms:{height:{value:1},clock:{value:0}},
    vertexShader:`attribute vec4 effect;uniform float height;varying vec3 v;
      void main(){
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        gl_PointSize=clamp(height*projectionMatrix[1][1]*.5*effect.x/max(.01,gl_Position.w),1.,220.);
        if(effect.y>4.5){
          gl_Position.y+=.62*gl_PointSize/height*gl_Position.w;
          gl_Position.z-=.000012*gl_Position.w;
        }
        v=effect.yzw;
      }`,
    fragmentShader:`uniform float clock;varying vec3 v;
      float hash(vec2 p){
        vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
        p3+=dot(p3,p3.yzx+33.33);
        return fract((p3.x+p3.y)*p3.z);
      }
      float noise(vec2 p){
        vec2 a=floor(p),b=fract(p);b=b*b*(3.-2.*b);
        return mix(mix(hash(a),hash(a+vec2(1,0)),b.x),
                   mix(hash(a+vec2(0,1)),hash(a+vec2(1)),b.x),b.y);
      }
      void main(){
        vec2 p=gl_PointCoord*2.-1.;
        float r=dot(p,p);
        if(r>1.)discard;
        vec3 c;float a;
        if(v.x<.5){
          float y=.5-.5*p.y;
          vec2 uv=vec2(p.x*3.+v.y,y*3.1-clock*3.5);
          float w=noise(uv),f=noise(uv*2.91+vec2(clock,0.));
          float x=p.x+(w-.5)*(.34+.54*y)+.12*sin(7.*y+clock*4.+v.y)*y;
          float detail=noise(uv*vec2(5.8,4.1)+w*2.);
          float d=1.-abs(x)*1.38-y*y*1.43+.70*(w-.5)+.58*(f-.5)+.34*(detail-.5);
          a=smoothstep(-.11,.31,d)*(.67+.33*f)*smoothstep(0.,.23,y)*(1.-smoothstep(.72,1.,r));
          c=mix(vec3(.92,.075,.007),vec3(1.,.53,.035),smoothstep(.08,.62,d));
          c=mix(c,vec3(1.,.99,.68),smoothstep(.55,.98,d));
        }else if(v.x>4.5){
          // Vertical convection carries the large billows and shreds the
          // outer flame. Limit high frequencies on small follow-camera fires.
          float y=clamp((.81-gl_PointCoord.y)*1.25,0.,1.);
          float phase=v.y;
          float t=clock*2.85;
          float x=p.x-(v.x-5.)*y*(.47+1.32*y);
          vec2 column=vec2(2.55*x+phase,3.5*y-t);
          float plume=noise(column);
          x+=(plume-.5)*(.18+.68*y)+y*y*(.17*sin(phase+t)+.1*sin(2.*t-y*8.));
          vec2 uv=vec2(x*5.7+phase,y*4.4-t*1.5);
          float eddy=noise(uv+vec2(plume,.25*plume));
          float fine=noise(uv*2.8+vec2(eddy,plume)*2.);
          float lobes=abs(x)*1.44+.66*y+.34*y*y;
          float fuel=.76-lobes+.65*(plume-.45)+.43*(eddy-.46)+.34*(fine-.5);
          float base=smoothstep(-.06,.055,.81-gl_PointCoord.y+.044*(fine-.45));
          float broken=smoothstep(-.18,.13,fuel);
          float haze=1.-smoothstep(.53,1.,r);
          a=base*haze*(.06+.85*broken)*(.64+.36*eddy);
          c=mix(vec3(.52,.033,.004),vec3(1.,.27,.012),smoothstep(-.12,.27,fuel));
          c=mix(c,vec3(1.,.76,.18),smoothstep(.12,.56,fuel));
          c=mix(c,vec3(1.,.98,.72),smoothstep(.47,.91,fuel));
        }else if(v.x>3.5){
          float f=noise(p*2.7+vec2(v.y,-clock*.9));
          c=mix(vec3(.55,.68,.72),vec3(.93,.97,.98),f);
          a=(1.-smoothstep(.02,.95,r))*(.38+.61*f);
        }else if(v.x<1.5){
          float f=noise(p*2.+vec2(v.y,clock*.66));
          c=mix(vec3(.085,.062,.057),vec3(.26,.245,.24),f);
          a=(1.-smoothstep(.06,.97,r))*(.47+.63*f);
        }else{
          c=v.x<2.5?vec3(1.,.72,.13):vec3(1.,.19,.018);
          a=(1.-r)*(1.-r);
        }
        gl_FragColor=vec4(c,v.z*a);
      }`
  });
  const cloud=new T.Points(geo,mat);cloud.frustumCulled=false;cloud.renderOrder=4;cloud.visible=false;scene.add(cloud);
  const tongues=convectedFire(T,cloud,mat.uniforms.clock)
  const film=oilFilm(T,cloud,mat.uniforms.clock)
  const recentOil=Array.from({length:6},()=>({center:new T.Vector3()}))
  let deposits=0
  const motion=new WeakMap()
  let n=0,time=0;
  function dot(x,y,z,size,style,seed,alpha){
    if(n>=capacity||alpha<.008)return;
    position.setXYZ(n,x,y,z);effect.setXYZW(n++,size,style,seed,alpha)
  }
  // Bind a small set of roots to the receiving triangles. Reuse their
  // barycentric coordinates as the hull rolls or the surface deforms.
  const footprints=new WeakMap(),roots=Array.from({length:7},()=>new T.Vector3());
  const normal=new T.Vector3(),side=new T.Vector3(),across=new T.Vector3(),local=new T.Vector3();
  const tri=new T.Triangle(),closest=new T.Vector3(),matrix=new T.Matrix3();
  const up=new T.Vector3(0,1,0),right=new T.Vector3(1,0,0);
  function footprint(patch,mesh,point,dir,r){
    const g=mesh.geometry,attr=g.attributes.position,index=g.index,world=mesh.matrixWorld;
    const scale=world.getMaxScaleOnAxis()||1;
    local.copy(point).applyMatrix4(inverse.copy(world).invert());
    let f=footprints.get(patch);
    const count=Math.min(g.drawRange.count,(index?index.count:attr.count)-g.drawRange.start);
    if(!f||f.geo!==g||f.index!==index||f.version!==index?.version||f.count!==count||r>1.35*f.radius||
       (!patch.anchor&&!patch.site&&f.local.distanceToSquared(local)*scale*scale>r*r*.16)||
       (patch.site&&patch.site!==f.site&&f.at!==patch.site.at)){
      const targets=roots.map(()=>({p:new T.Vector3(),w:new T.Vector3(),dist:Infinity}));
      const reach=(r+.25)/scale,limit=reach*reach;
      const end=g.drawRange.start+count;
      // The central foot also recovers the normal of living meshes.
      const face=patch.contact?.face;
      if(dir)normal.copy(dir);
      else if(face&&face.c!=null&&Math.max(face.a,face.b,face.c)<attr.count){
        tri.setFromAttributeAndIndices(attr,face.a,face.b,face.c);
        tri.getNormal(normal).applyNormalMatrix(matrix.getNormalMatrix(world));
        if(patch.contact.incoming&&normal.dot(patch.contact.incoming)>0)normal.negate();
      }else normal.copy(up);
      if(normal.lengthSq()<.5)normal.copy(up);
      side.crossVectors(normal,Math.abs(normal.y)>.87?right:up).normalize();
      across.crossVectors(normal,side);
      for(let i=0;i<targets.length;i++){
        const a=i*2.4+patch.seed,spread=r*.82*Math.sqrt(i/6);
        targets[i].p.copy(point).addScaledVector(side,spread*Math.cos(a))
          .addScaledVector(across,spread*Math.sin(a)).applyMatrix4(inverse);
      }
      for(let j=g.drawRange.start;j+2<end;j+=3){
        const a=index?index.getX(j):j,b=index?index.getX(j+1):j+1,c=index?index.getX(j+2):j+2;
        if(a===b||a===c||b===c)continue;
        tri.setFromAttributeAndIndices(attr,a,b,c);
        // Most faces lie outside the small fuel footprint.
        const {a:u,b:v,c:w}=tri;
        if(Math.min(u.x,v.x,w.x)>local.x+reach||Math.max(u.x,v.x,w.x)<local.x-reach||
           Math.min(u.y,v.y,w.y)>local.y+reach||Math.max(u.y,v.y,w.y)<local.y-reach||
           Math.min(u.z,v.z,w.z)>local.z+reach||Math.max(u.z,v.z,w.z)<local.z-reach)continue;
        tri.closestPointToPoint(local,closest);
        const d=closest.distanceToSquared(local);
        if(d>limit||!Number.isFinite(d))continue;
        for(const target of targets){
          tri.closestPointToPoint(target.p,closest);
          const dist=target.p.distanceToSquared(closest);
          if(dist>=target.dist||!Number.isFinite(dist))continue;
          if(!tri.getBarycoord(closest,weights))continue;
          target.dist=dist;target.a=a;target.b=b;target.c=c;target.w.copy(weights);
        }
      }
      f={geo:g,index,version:index?.version,count,radius:r,targets,local:local.clone(),at:patch.site?.at,site:patch.site,axis:normal.clone().transformDirection(inverse)};
      footprints.set(patch,f);
    }
    if(!Number.isFinite(f.targets[0].dist))return false;
    for(let i=0;i<roots.length;i++){
      const {a,b,c,w,dist}=f.targets[i];
      if(!Number.isFinite(dist)){roots[i].copy(roots[0]);continue}
      tri.setFromAttributeAndIndices(attr,a,b,c);
      roots[i].copy(tri.a).multiplyScalar(w.x).addScaledVector(tri.b,w.y).addScaledVector(tri.c,w.z).applyMatrix4(world);
      if(!i){
        tri.getNormal(normal).applyNormalMatrix(matrix.getNormalMatrix(world));
        if(normal.dot(dir||closest.copy(f.axis).transformDirection(world))<0)normal.negate();
        if(dir&&Math.abs(normal.dot(dir))<.25)normal.copy(dir);
      }
    }
    return true;
  }
  const inverse=new T.Matrix4(),weights=new T.Vector3();
  // Two unshadowed lights shared by ALL surface fires, independent of
  // the particle count. Only the main scene receives the glow.
  const lights=fireLights(T,scene),hotspots=[];
  let hot=0;
  const clip=new T.Vector3();
  function illuminate(p,r,e,seed){
    if(camera){
      clip.copy(p).project(camera);
      if(Math.abs(clip.x)>1.13||Math.abs(clip.y)>1.16||clip.z>1||clip.z< -1)return;
    }
    const spot=hotspots[hot]??={pos:new T.Vector3()};
    spot.pos.copy(p).addScaledVector(normal,.22+r*.28);
    spot.pos.y+=.16+r*.24;
    spot.r=r;spot.seed=seed;spot.power=e*(.54+r);
    hot++;
  }
  function nozzle(p,width,energy){
    const start=hot
    normal.copy(up)
    illuminate(p,.3*width,.47*energy,p.x*1.3+p.z)
    if(start!==hot)hotspots[start].pos.copy(p)
  }
  function finishLight(){
    reflection.w=0;
    if(!hot){for(const l of lights)l.intensity=0;return}
    let first;
    for(const light of lights){
      let best=null;
      for(let i=0;i<hot;i++){
        const s=hotspots[i];
        if(first&&s.pos.distanceToSquared(first.pos)<(1.45+first.r)**2)continue;
        if(!best||s.power>best.power)best=s;
      }
      light.visible=true;
      if(!best){light.intensity=0;continue}
      first=best;
      light.position.copy(best.pos);
      light.distance=Math.min(5.6,2.1+best.r*2.1);
      light.intensity=best.power*(7.6+1.25*Math.sin(12*time+best.seed)+.7*Math.sin(19*time+best.seed*3));
      if(light===lights[0])reflection.set(best.pos.x,best.pos.y,best.pos.z,Math.min(1.4,light.intensity*.108));
    }
  }
  // Cargo settles and the boss flexes after damage is applied. Resolve
  // the footprint at the end of the step, after the deformed vertices exist.
  const pending=[];
  let queued=0;
  function attach(patch,mesh,point,dir,r,energy,dx=0,dz=0){
    if(energy<=.001||queued*23>=capacity)return;
    const q=pending[queued++]??={};
    q.patch=patch;q.mesh=mesh;q.p=point;q.dir=dir;
    q.r=r;q.energy=energy;q.dx=dx;q.dz=dz;
  }
  function flush(){
    for(let i=0;i<queued;i++){
      const q=pending[i];
      if(n<capacity&&footprint(q.patch,q.mesh,q.p,q.dir,q.r))
        burn(roots[0],q.r,q.energy,q.patch.seed,q.dx,q.dz,false,roots,q.patch);
      q.patch=q.mesh=q.p=q.dir=null;
    }
    queued=0;
  }
  function burn(p,r,energy,seed,driftX=0,driftZ=0,water=false,feet=null,patch=null,slick=null,level=null){
    if(energy<=.001)return;
    let fade=1;
    const t=time+Math.abs(seed)
    let windX=.28-driftX*.37,windZ=.17-driftZ*.37
    if(patch){
      // Hull velocity alone misses rolling decks and the travel of a flipper.
      // Follow the measured root, with a finite relaxation after sharp turns.
      let m=motion.get(patch)
      if(!m||time<m.time||time-m.time>.28){
        m={p:p.clone(),time,x:windX,z:windZ};motion.set(patch,m)
      }
      const dt=time-m.time
      if(dt>1e-5){
        const gain=1-Math.exp(-dt*8)
        const bound=Math.max(1,Math.hypot(m.p.x-p.x,m.p.z-p.z)/(dt*10))
        m.x+=(.28+.37*(m.p.x-p.x)/(dt*bound)-m.x)*gain
        m.z+=(.17+.37*(m.p.z-p.z)/(dt*bound)-m.z)*gain
        m.time=time;m.p.copy(p)
      }
      windX=m.x;windZ=m.z
      // Remaining seconds drive the silhouette independently of damage.
      // Remember the peak so brief hits can still reach full flame.
      const left=Math.max(0,patch.life??((patch.oil||0)+(patch.emberTime||0)))
      if(!left)return
      m.peak=Math.max(left,m.peak||0)
      fade=Math.min(1,left/Math.min(1.26,.89*m.peak))
    }
    const h=(water?.62:.97)*(.53+r*1.36)*Math.sqrt(energy)
    for(let i=0;i<(water?2:4);i++){
      const k=(t*(water?.85:.73+.093*i)+i*.25)%1;
      const lag=water?0:k*(.22*Math.sin(time*3.3-3.5*k+seed)+.09*Math.sin(6.3*time+i))
      dot(p.x+windX*k+.14*Math.cos(t*3+i)+lag,p.y+h*(.58+k*1.48),p.z+windZ*k-.53*lag,
        h*(.62+.91*k),1,i*9.2+seed,.55*Math.sin(k*Math.PI)*energy*fade);
    }
    if(water){
      normal.copy(up);illuminate(p,r,.32*energy,seed)
    }else{
      if(!feet)normal.copy(up);
      illuminate(p,r*fade,energy*fade*fade,seed);
      const gust=.17*Math.sin(3.7*time+seed)+.105*Math.sin(7.9*time+seed*.73)
      const wx=.8*Math.tanh(windX*.29)+gust,wz=.8*Math.tanh(windZ*.29)+.11*Math.cos(time*5.33+seed)
      const view=camera?.matrixWorld.elements
      const style=5+T.MathUtils.clamp(view?(wx*view[0]+wz*view[2])*.4:wx*.4,-.39,.39)
      for(let i=0;i<7;i++){
        const root=feet?feet[i]:p
        const phase=seed+2.4*i,local=time*(.91+.14*Math.cos(phase))
        const surge=.5+.5*Math.sin(6.5*local+phase+1.3*Math.sin(3.71*local+phase*1.7))
        const stop=i===0?0:.075*i+.052*(1+Math.sin(phase*4.3))
        const life=Math.max(0,(fade-stop)/(1-stop))
        if(life<.014)continue
        const strength=energy*Math.min(1,life*2.3)*(.53+.47*life)
        const size=h*life*(.91+.09*life)
        const height=size*(1.09+life*(.62*(surge-.37)+.081*Math.sin(4.8*time+seed)))*(1-.053*i)
        tongues.rise(root,height,wx,wz,normal,phase,seed,strength,.277+.045*Math.cos(phase))
        // Keep the foot pinned while the column above it shears away.
        dot(root.x,root.y,root.z,size*(.33+.12*surge),style,phase,strength*.79)
        if(i<4)dot(root.x,root.y,root.z,size*.27,style,phase+4.2,strength*.58)
        const flight=local*.94+i*.36+Math.abs(seed),k=flight%1
        const ember=.5+.5*Math.sin(Math.floor(flight)*73.13+phase*9.87)
        dot(root.x+windX*k+.13*k*Math.sin(8*k+phase),root.y+size*(.11+(1.15+ember*.74)*k),
          root.z+windZ*k+.18*k*Math.cos(6*k+phase),.086*(1-.57*k),2,0,strength*life*ember*4*k*(1-k))
      }
      dot(p.x,p.y+.04,p.z,(.6+r*2.1)*fade,3,0,.27*energy*fade);
      return;
    }
    // The same deposit can be topped up. Spread from the impact and
    // retire the outside tongues first as the remaining oil contracts.
    const age=slick?time-(slick.landedAt??=time):1
    // 3.2 s deposit: radial spread, short full pool, then perimeter recession.
    // Top-ups reset the fuel clock but never restart the spreading front.
    const live=slick?T.MathUtils.smoothstep(slick.life,0,1.62):Math.sqrt(energy)
    const u=Math.max(0,Math.min(1,age/1.28))
    const spread=.19+.81*u*(2-u)
    const radius=(.62+1.69*(slick?slick.r:r))*spread*Math.pow(live,.55)
    const alpha=Math.min(1,live*2.6)
    const wave=typeof level==='function'?level:null
    film.add(p,radius,alpha,seed,wave,time)
    // Bridge neighbouring wet edges without merging damage or lifetime.
    let near=null,best=1.42
    for(let j=0;j<Math.min(deposits,6);j++){
      const q=recentOil[j],ratio=q.center.distanceTo(p)/(radius+q.radius)
      if(ratio>.45&&ratio<best){near=q;best=ratio}
    }
    if(near){
      const mid=roots[0].lerpVectors(p,near.center,radius/(radius+near.radius))
      if(wave)mid.y=wave(mid.x,mid.z)+.05
      const w=Math.min(radius,near.radius)*.79,a=Math.min(near.alpha,alpha,(1.42-best)*3)
      film.add(mid,w,a,seed,wave,time)
      tongues.rise(mid,w*(.87+.16*Math.sin(4*time+seed)),.19,.13,up,seed+8,seed,a,.43)
    }
    const sample=recentOil[deposits++%6]
    sample.center.copy(p);sample.radius=radius;sample.alpha=alpha
    for(let i=0;i<7;i++){
      const phase=seed+i*2.4,k=Math.sqrt(i/7)
      const strength=Math.min(1,Math.max(0,live*2.3-.85*k))
      if(strength<.02)continue
      const root=roots[i],rho=radius*k*.74
      const x=p.x+rho*Math.cos(phase),z=p.z+rho*Math.sin(phase)
      root.set(x,wave?wave(x,z)+.055:p.y,z)
      const surge=.5+.5*Math.sin(4.7*time+phase+1.3*Math.sin(2.8*time+phase*3))
      const height=(.42+.68*radius)*(.82+.47*surge)*strength*(1-.31*k)*Math.sqrt(live)
      tongues.rise(root,height,.22+.08*Math.sin(time*3+phase),.13,up,phase,seed,strength,.36)
    }
  }
  function clear(){film.reset();tongues.reset();cloud.visible=false;hot=queued=pending.length=0;finishLight()}
  return {cloud,burn,dot,attach,nozzle,clear,begin(t){deposits=0;film.reset();tongues.reset();time=t;n=0;hot=0},finish(trail,dt){
    flush();film.finish();tongues.finish();trail?.drift(this,dt);finishLight();
    cloud.visible=n>0||deposits>0;geo.setDrawRange(0,n);
    mat.uniforms.height.value=renderer.domElement.height;mat.uniforms.clock.value=time;
    if(n)position.needsUpdate=effect.needsUpdate=true
  }}
}
// The intact crate stays a cheap box. Only the exposed crate gains a
// subdivided skin. Its Y scale also carries the ribs and their hit volumes.
function softenCargo(T,mesh,parts){
  const d=mesh.userData,base=d.impactBase||mesh.geometry;
  const {width:w,height:h,depth:l}=base.parameters;
  const y0=mesh.position.y,sy=mesh.scale.y,foot=y0-h*sy/2;
  const steel=(d.preScarMaterial??mesh.material).color.clone(),dark=new T.Color(0x343940);
  const ribs=parts.filter(r=>r.parent===mesh||r.userData.bearing===mesh).map(r=>({
    part:r,position:r.position.clone(),scale:r.scale.clone(),child:r.parent===mesh
  }));
  let geometry,rest,tint,clock=-1,joins;
  const state={loss:0,heat:0,center:new T.Vector3(),surface,apply,restore};
  function surface(marks,cut){
    // One continuous sheet per face. The burn mark tracks the heat source,
    // but the ordinary impact crater would buckle the same sheet a second time.
    const plate=new T.BoxGeometry(w,h,l,18,9,22);
    const wounds=marks.filter(m=>m.kind!=='burn'||m.hole);
    joins=null;
    if(!wounds.length){
      plate.setAttribute('color',new T.BufferAttribute(new Float32Array(plate.attributes.position.count*3).fill(1),3));
      return {g:plate,smooth:true};
    }
    // Retain actual perforations, face order and the sharp edges of cut walls.
    // The cutter emits separate triangles. Share normals only on unbent stock.
    const shaped=cut(plate,wounds),{position:p,normal:n}=shaped.g.attributes;
    plate.dispose();
    const groups=new Map();
    for(let i=0;i<p.count;i++){
      const axis=Math.abs(n.getY(i))>.99999?1:Math.abs(n.getX(i))>.99999?0:Math.abs(n.getZ(i))>.99999?2:-1;
      if(axis<0)continue;
      const key=[axis,Math.sign(n.getComponent(i,axis)),p.getX(i),p.getY(i),p.getZ(i)].join('/');
      if(!groups.has(key))groups.set(key,[]);
      groups.get(key).push(i);
    }
    joins=[...groups.values()].filter(ids=>ids.length>1);
    shaped.smooth=true;
    return shaped;
  }
  const normal=new T.Vector3(),face=new T.Vector3();
  function apply(time,force=false){
    const g=mesh.geometry;
    if(!force&&geometry===g&&time-clock<.04&&time>=clock&&state.heat>0)return;
    clock=time;
    const {position:p,color:c}=g.attributes;
    if(!c)return;
    if(g!==geometry){
      geometry=g;rest=p.array.slice();tint=c.array.slice();
    }
    const melt=T.MathUtils.smoothstep(state.loss,.25,1.16),hot=state.heat;
    const focus=state.center;
    mesh.position.y=foot-Math.min(.044,Math.max(0,foot-d.breakCell.plan.deck))*melt+h*sy*.5*(1-.90*melt);
    mesh.scale.y=sy*(1-.90*melt);
    const sink=T.MathUtils.smoothstep(melt,.16,.90);
    for(const rib of ribs){
      const {part,position,scale,child}=rib;
      const x=child?position.x:position.x-mesh.position.x;
      const z=child?position.z:position.z-mesh.position.z;
      part.position.set(x*(1-.36*sink)+(child?0:mesh.position.x),
        child?position.y:mesh.position.y+(position.y-y0)*(1-.9*melt),
        z*(1-.36*sink)+(child?0:mesh.position.z));
      part.scale.copy(scale).multiplyScalar(1-.58*sink);
      part.scale.y*=(child?1:1-.9*melt)*(1-.14*melt);
    }
    mesh.material.color.setScalar(1);
    mesh.material.roughness=.72-.40*hot-.09*melt;
    mesh.material.metalness=.18+.32*melt;
    mesh.material.emissive.setRGB(hot*hot*(.10+.55*melt),.029*melt*hot**3,0);
    const sx=focus.x/w,sz=focus.z/l,sy0=focus.y/h;
    const settle=T.MathUtils.smoothstep(state.loss,0,.62);
    const soften=1-Math.exp(-state.loss*15);
    const spread=T.MathUtils.smoothstep(melt,.27,1),out=Math.sign(mesh.position.x)||1;
    for(let i=0;i<p.count;i++){
      const j=3*i,x=rest[j],y=rest[j+1],z=rest[j+2],u=x/w,v=z/l;
      const rise=T.MathUtils.clamp(y/h+.5,0,1);
      const dist=(u-sx)**2+(v-sz)**2,spot=Math.exp(-dist*3.7);
      const grain=Math.sin(15*u+22*v)*Math.cos(27*v-7*u);
      const flow=hot*Math.sin(13*u+15*v+time*3.6);
      // A broad sag between the corner posts, plus a smaller depression at
      // the flame. Use the same continuous map on lid and walls, fixed at the foot.
      const local=Math.exp(-16*dist-6*(y/h-sy0)**2);
      const span=Math.max(0,1-4*u*u)*Math.max(0,1-4*v*v);
      const sag=.105*soften*local+.19*settle*spot+.085*settle*span;
      const wave=.035*melt*Math.sin(6*u+5*v)*Math.cos(7*v-2*u);
      const edge=Math.max(0,2*out*u)**3;
      const lip=spread*edge*(.084+.019*Math.sin(9*v)+.012*Math.cos(13*v));
      const inward=.105*soften*local*rise+.045*spread*(4*u*v)**2;
      p.setXYZ(i,x*(1-inward)+out*lip,
        y+h*rise*(wave-sag-.17*spread*edge),z*(1-inward));
      const scar=Math.min(.97,(.15+state.loss)*(.49+spot)+melt*.4);
      const crust=.62+.30*grain+.12*flow;
      const rivulet=Math.sin(36*(u+v)+2*Math.sin(8*rise+time*4));
      const glow=hot*hot*Math.min(1,.10+spot*1.2+melt*.68)*(crust+.26*Math.max(0,rivulet));
      const crustLight=melt*(.06+.055*grain);
      const r=steel.r*(1-scar)+dark.r*scar+crustLight,gc=steel.g*(1-scar)+dark.g*scar+crustLight,b=steel.b*(1-scar)+dark.b*scar+crustLight;
      const soot=1-.60*local;
      c.setXYZ(i,r*tint[j]*soot+glow*3.4,gc*tint[j+1]*soot+glow**3*1.18,b*tint[j+2]*soot+glow**5*.12)
    }
    p.needsUpdate=c.needsUpdate=true;
    g.computeVertexNormals();
    if(joins){
      const n=g.attributes.normal;
      for(const ids of joins){
        normal.set(0,0,0);
        for(const i of ids)normal.add(face.fromBufferAttribute(n,i));
        normal.normalize();
        for(const i of ids)n.setXYZ(i,normal.x,normal.y,normal.z);
      }
    }
    g.computeBoundingBox();g.computeBoundingSphere();
    mesh.updateWorldMatrix(true,true)
  }
  function restore(){
    mesh.position.y=y0;mesh.scale.y=sy;
    for(const r of ribs){r.part.position.copy(r.position);r.part.scale.copy(r.scale)}
    delete d.smelting;
  }
  return state
}
return {mount,plate,streamSpec,flameTrail,surfaceFire,fireLights,softenCargo}
})();

