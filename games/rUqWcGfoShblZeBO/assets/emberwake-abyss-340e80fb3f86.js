// The finisher uses the battle renderer and a disposable, isolated scene.
// Nothing in this scene participates in sailing, damage or settlement.
window.createAbyssFinisher=function(T,model,canvas,mobile,source=null,seaLevel=()=>0){
  const {sin,cos,PI,exp,pow,min,max,sqrt}=Math;
  const tau=2*PI, clamp=x=>min(1,max(0,x));
  function smooth(a,b,x){const u=clamp((x-a)/(b-a));return u*u*(3-2*u)}
  function pulse(x,w){return exp(-x*x/(w*w))}
  function seed(n){return ()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)}
  const rng=seed(426);
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(32,1.94,.3,240);

  const g=canvas.getContext('2d');
  const V=(x,y,z)=>new T.Vector3(x,y,z);
  const ship=new T.Group(),copies=[];
  // Share live geometry and finishes until settlement. Copy transforms only:
  // deep cloning ship userData would follow cyclic hull and mount references.
  if(source){
    source.updateWorldMatrix(true,true);
    const inverse=source.matrixWorld.clone().invert(),instance=new T.Matrix4(),paint=new T.Color();
    model=new T.Group();
    model.scale.copy(source.scale);
    for(const node of source.children)node.traverseVisible(o=>{
      if(!o.isMesh&&!o.isLine)return;
      let proxy;
      if(o.isInstancedMesh){
        proxy=new T.InstancedMesh(o.geometry,o.material,o.count);
        for(let i=0;i<o.count;i++){
          o.getMatrixAt(i,instance);proxy.setMatrixAt(i,instance);
          if(o.instanceColor){o.getColorAt(i,paint);proxy.setColorAt(i,paint)}
        }
        copies.push(proxy);
      }else proxy=o.isMesh?new T.Mesh(o.geometry,o.material):o.isLineSegments?
        new T.LineSegments(o.geometry,o.material):new T.Line(o.geometry,o.material);
      proxy.matrixAutoUpdate=false;proxy.matrix.multiplyMatrices(inverse,o.matrixWorld);
      proxy.renderOrder=o.renderOrder;proxy.layers.mask=o.layers.mask;
      model.add(proxy);
    });
    ship.quaternion.copy(source.quaternion);
  }
  const bounds=new T.Box3().setFromObject(model),center=bounds.getCenter(V());
  const size=bounds.getSize(V()),scale=min(26/max(size.z,.1),10/max(size.x,.1),9/max(size.y,.1));
  if(!size.length()||!Number.isFinite(size.length()))throw Error('Missing wreck geometry');
  model.position.sub(center);
  ship.add(model);ship.scale.setScalar(scale);scene.add(ship);
  const focus=source?center.clone().applyQuaternion(ship.quaternion).add(source.position):null;
  const waterline=focus?seaLevel(focus.x,focus.z):0;
  // Keep the original waterline through the dissolve. Compress only the
  // empty water column above a fully submerged wreck.
  const depth=focus?min(6,(waterline-focus.y)*scale):2.8;
  if(focus)focus.y=waterline;
  const half=size.clone().multiplyScalar(scale*.5);
  const bow=V(0,0,1).applyQuaternion(ship.quaternion);
  const yaw=Math.atan2(bow.x,bow.z);
  const basis=V(cos(yaw),0,-sin(yaw)),forward=V(sin(yaw),0,cos(yaw));
  const top=V(0,1,0);
  const inv=ship.quaternion.clone().invert();
  function extent(axis){
    const v=axis.clone().applyQuaternion(inv);
    return Math.abs(v.x)*half.x+Math.abs(v.y)*half.y+Math.abs(v.z)*half.z;
  }
  const wide=extent(basis),long=extent(forward),high=extent(top);
  const distance=view=>{
    const fov=view.getEffectiveFOV()*PI/360;
    const right=V(1,0,0).applyQuaternion(view.quaternion),up=V(0,1,0).applyQuaternion(view.quaternion);
    const fit=max(11,extent(up)+3.2,(extent(right)+5)/view.aspect);
    return (fit/Math.tan(fov)+extent(V(0,0,1).applyQuaternion(view.quaternion))*.55)/scale;
  };
  const sun=new T.DirectionalLight(0xffebce,2.55),rim=new T.DirectionalLight(0xb3ddff,3.3);
  sun.position.set(-8,18,3);rim.position.set(13,7,-4);
  const light=new T.PointLight(0x31ffcf,0,45,1.5);
  light.position.set(-3,7,0);
  scene.add(sun,rim,light,new T.HemisphereLight(0xe0efff,0x53657e,1.22));
  // Tileable noise packs the two wave slopes and the foam mask into RGB.
  const N=256,noise=new Float32Array(N*N);
  for(let i=0;i<noise.length;i++)noise[i]=rng();
  const pick=(x,y)=>noise[(x&255)+((y&255)<<8)];
  function field(x,y) {
    const i=Math.floor(x),j=Math.floor(y),a=smooth(0,1,x-i),b=smooth(0,1,y-j);

    return (1-b)*((1-a)*pick(i,j)+a*pick(i+1,j))+b*((1-a)*pick(i,j+1)+a*pick(i+1,j+1));
  }
  const surf=new Uint8Array(N*N*4);
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){
    const k=(x+y*N)*4;
    let v=0;
    for(let a=16;a>=1;a/=2)v+=field(x/a,y/a)*sqrt(a)/11.25;
    surf[k+2]=255*v;surf[k+3]=255;
  }
  for(let i=0;i<N*N;i++){
    const height=(dx,dy)=>surf[4*(((i+dx)&255)+((i+dy*N)&65280))+2];
    surf[i*4]=255*clamp(.5+(height(1,0)-height(-1,0))/96);
    surf[i*4+1]=255*clamp(.5+(height(0,1)-height(0,-1))/96);
  }
  const tex=new T.DataTexture(surf,N,N);
  tex.wrapS=tex.wrapT=T.RepeatWrapping;
  tex.generateMipmaps=true;tex.minFilter=T.LinearMipMapLinearFilter;tex.magFilter=T.LinearFilter;tex.needsUpdate=true;
  const uniform={basin:{value:V(wide+3.7,long+3.2,depth+high+1.3)},open:{value:0},clock:{value:0},grain:{value:tex},impact:{value:0},swirl:{value:0},tint:{value:new T.Color()},axis:{value:new T.Vector3()},wake:{value:1}};
  const water=new T.Mesh(new T.PlaneGeometry(240,240,mobile?96:180,mobile?96:180),new T.ShaderMaterial({
    uniforms:uniform,
    vertexShader:`
      varying vec3 pos;
      uniform float clock,swirl,open;
      uniform vec3 axis,basin;
      void main(){
        pos=vec3(position.x,0.,-position.y);
        float r=length(pos.xz);
        vec2 local=vec2(dot(pos.xz,axis.xy),dot(pos.xz,vec2(-axis.y,axis.x)));
        float d=length(local/basin.xy);
        float front=.38+1.08*open;
        float split=1.-smoothstep(front-.48,front+.23,d);
        pos.y=.12*sin(pos.z*1.27-clock*2.)+.10*sin(pos.x*1.65+.82*pos.z+clock*1.75)
             +swirl*(1.15*exp(-pow(abs(r-12.)/2.8,2.))-3.*exp(-r*r*.023))
             +open*(1.35*exp(-pow(abs(d-front)/.16,2.))-basin.z*split);
        gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
      }`,
    fragmentShader:`
      uniform sampler2D grain;
      uniform float clock,impact,swirl,wake;
      uniform vec3 tint,axis,basin;
      uniform float open;
      varying vec3 pos;
      float bell(float x){return exp(-x*x);}
      void main(){
        float t=clock;
        vec2 p=pos.xz;
        float r=length(p);
        float a=swirl*(t*.57-r*.066);
        vec2 uv=mat2(cos(a),sin(a),-sin(a),cos(a))*p;
        vec3 n=texture2D(grain,uv*vec2(.013,.021)+t*vec2(.008,.009)).xyz;
        vec3 m=texture2D(grain,uv.yx*vec2(.038,.024)-t*.012+n.rg*.007).xyz;
        vec3 detail=texture2D(grain,uv*.105+t*.021).xyz;
        vec2 slope=n.xy-.5+.45*(m.yx-.5)+.18*(detail.xy-.5);
        vec3 norm=normalize(vec3(slope.x,.86,slope.y));
        vec3 eye=normalize(cameraPosition-pos);
        float sparkle=dot(norm,normalize(eye+normalize(vec3(.8,.5,-.6))));
        float variation=(n.z+.35*m.z+.18*detail.z);
        vec3 col=mix(vec3(.013,.085,.133),vec3(.11,.32,.405),smoothstep(.39,1.2,variation+.42*slope.y));
        col+=vec3(.38,.61,.78)*(pow(max(0.,sparkle),170.)*.85+pow(max(0.,sparkle),19.)*.16);
        col+=vec3(.13,.24,.3)*smoothstep(.84,1.05,variation-.1*slope.x);
        float x=abs(dot(p,axis.xy)),z=dot(p,vec2(-axis.y,axis.x))-axis.z;
        col*=1.-.72*wake*bell(x/3.7)*bell(z/13.);
        float hull=abs(x-2.3+1.9*smoothstep(4.,15.,z)+min(0.,z+7.)*.19);
        float foam=bell(hull/(.51+.5*m.z))*smoothstep(-32.,-10.,z)*(1.-smoothstep(13.,16.,z));
        foam+=.4*bell(x/3.)*(1.-smoothstep(-17.,-12.,z))*smoothstep(-48.,-22.,z);
        float dBank=length(vec2(x,z)/basin.xy);
        float bank=bell((dBank-.38-1.08*open+.16*(m.z-.5))/.094);
        col*=1.-.49*open*(1.-smoothstep(.65,1.43,dBank));
        col+=open*bank*vec3(.30,.51,.58)*smoothstep(.32,.89,variation);
        float ring=r+(m.z-.5)*1.5;
        float shock=bell((ring-19.*(t-1.24))/.82)+.6*bell((ring-14.*(t-1.44))/1.3);
        float funnel=sin(atan(uv.y,uv.x)*7.-r*.4+variation*5.+t*3.);
        float shade=swirl*bell(r/15.);
        col*=1.-shade*.94;
        col+=tint*(.3+funnel*.26)*swirl*bell((r-11.)/4.)*(.25+detail.z);
        col+=vec3(.52,.78,.84)*(foam*wake+.45*shock*impact+swirl*bell((r-13.)/2.5)*max(0.,funnel))*smoothstep(.44,.91,variation);
        vec2 d=p+4.*slope;
        col+=tint*impact*(.45+1.7*max(0.,slope.x+.5*slope.y))*exp(-.011*dot(d,d));
        col+=tint*impact*.8*bell(dot(d,vec2(.49,.87))/2.5)*bell(r/18.)*max(0.,.7+slope.y);
        gl_FragColor=vec4(mix(col,vec3(.36,.51,.58),smoothstep(36.,128.,r)),1.);
      }`
  }));
  water.frustumCulled=false;
  scene.add(water);
  const arms=[];
  // In a capsized ship the visible top can be the keel. Build transverse
  // sections in gravity space, independent of the model's deck normal.
  ship.updateMatrixWorld(true);
  const transverse=basis,vertical=bow.clone().cross(transverse).normalize();
  const points=[];
  model.traverseVisible(o=>{
    if(!o.isMesh||o.isInstancedMesh)return;
    const pos=o.geometry.attributes.position,p=V();
    if(!pos)return;
    for(let j=0;j<pos.count;j++){
      p.fromBufferAttribute(pos,j).applyMatrix4(o.matrixWorld);
      points.push(p.dot(transverse),p.dot(vertical),p.dot(bow));
    }
  });
  const exits=[];
  function krakenArm(side,station,delay){
    const a=station*half.z;
    const bounds=new T.Box2();
    for(let j=0;j<points.length;j+=3){
      if(Math.abs(points[j+2]-a)>max(1.6,half.z*.17))continue;
      bounds.expandByPoint(new T.Vector2(points[j],points[j+1]));
    }
    const c=bounds.isEmpty()?new T.Vector2():bounds.getCenter(new T.Vector2());
    const span=bounds.isEmpty()?new T.Vector2(2*half.x,2*half.y):bounds.getSize(new T.Vector2());
    const rx=max(1,span.x*.5),ry=max(.8,span.y*.5);
    const center=bow.clone().multiplyScalar(a).addScaledVector(transverse,c.x).addScaledVector(vertical,c.y);
    const width=min(2.06,max(1.02,half.z*.165))*(station<0?1:.91);
    const twist=station>0?-1:1;
    const at=(x,y,z=0)=>center.clone().addScaledVector(transverse,side*x).addScaledVector(vertical,y).addScaledVector(bow,z);
    const outside=at(rx+5.6,0,-twist*min(4,half.z*.38));
    exits.push({outside,delay});
    const rows=mobile?34:58,cols=12;
    const uv=[];
    const geo=new T.BufferGeometry(),positions=new Float32Array((rows+1)*cols*3),idx=[],colors=[];
    for(let i=0;i<=rows;i++)for(let j=0;j<cols;j++){
      const k=i*cols+j,next=i*cols+(j+1)%cols;
      if(i<rows)idx.push(k,next,next+cols,k,next+cols,k+cols);
      const color=new T.Color(0x163039).lerp(new T.Color(0x43958c),.55+.37*cos(tau*j/cols)+rng()*.08);
      if(j===3||j===9)color.setHex(0x79e7ca);
      color.multiplyScalar(.64+.46*rng());
      colors.push(color.r,color.g,color.b);
      uv.push(j/cols,i/rows*3);
    }
    geo.setAttribute('position',new T.BufferAttribute(positions,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    geo.setIndex(idx);
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    const body=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,bumpMap:tex,bumpScale:.15,roughness:.4,side:T.DoubleSide}));
    const cups=new T.InstancedMesh(new T.TorusGeometry(.21,.065,5,10),new T.MeshStandardMaterial({color:0x95cdbb,emissive:0x123531}),rows);
    body.add(cups);scene.add(body);
    body.frustumCulled=cups.frustumCulled=false;
    const dummy=new T.Object3D(),dir=new T.Vector3(),point=new T.Vector3();
    const arc=[];
    // Follow the outside contour from one bilge over the exposed face,
    // then tuck the end around the far side. Each tip advances first.
    for(let i=0;i<=24;i++){
      const f=i/24,theta=-.53+4.65*f;
      const shape=x=>Math.sign(x)*pow(Math.abs(x),.66);
      const pad=width*(.70-.52*f);
      arc.push(at((rx+pad)*shape(cos(theta)),(ry+pad)*shape(sin(theta)),twist*((f-.32)*min(5.9,half.z*.58)+.46*sin(f*tau*1.3))));
    }
    return time=>{
      const t=time-delay;
      const emerge=smooth(.49,1.02,t),wrap=smooth(.80,1.80,t),tight=smooth(1.34,1.94,t);
      const down=smooth(2.28,3.33,time);
      body.visible=emerge>0&&down<1;
      if(!body.visible)return;
      const gap=(1-tight)*1.82;
      const knots=[
        V(outside.x,-depth-high-13,outside.z),
        V(outside.x,-depth-5,outside.z),
        at(rx+3.1+gap,-ry*.82-1.4,-twist*2.5).add(ship.position)
      ];
      const reach=1+23*wrap;
      for(let i=0;i<=reach;i++){
        const fraction=i/24,theta=-.53+4.65*fraction;
        const swell=gap*(1+.23*sin(6*t-4*fraction))*(.65+.45*sin(fraction*PI));
        const p=arc[i].clone().add(ship.position);
        p.addScaledVector(vertical,swell*sin(theta)).addScaledVector(transverse,side*swell*cos(theta));
        knots.push(p);
      }
      const k=Math.floor(reach);
      if(k<24)knots.push(knots.at(-1).clone().addScaledVector(arc[k+1].clone().sub(arc[k]),reach-k));
      // The incoming limb pays out from below. Avoid a downward swing
      // through the deck and keep the grip moving with the falling hull.
      for(let i=1;i<knots.length;i++){
        const p=knots[i];
        p.y-=(1-emerge)*(high+depth+6);
        if(i===1)p.y-=down*12;
      }
      const path=new T.CatmullRomCurve3(knots);
      path.arcLengthDivisions=rows*2;
      // Use the hull axis to keep the suckers facing the grip. A fresh
      // Frenet frame can flip by a quarter turn as the tip bends.
      const n=V(),b=V(),tangent=V();
      let count=0;
      for(let i=0;i<=rows;i++){
        const u=i/rows,p=path.getPointAt(u);
        path.getTangentAt(u,tangent);
        n.crossVectors(bow,tangent).multiplyScalar(side);
        if(n.lengthSq()<1e-6)n.copy(transverse);
        n.normalize();b.crossVectors(tangent,n).normalize();
        const radius=width*pow(1.006-u,.58)*(1+.045*sin(88*u+2*t));
        for(let j=0;j<cols;j++){
          const a=j*tau/cols;
          dir.copy(n).multiplyScalar(cos(a)).addScaledVector(b,sin(a));
          point.copy(p).addScaledVector(dir,radius);
          point.toArray(positions,3*(i*cols+j));
          if(i%3===1&&i<rows-2&&(j===2||j===10)){
            dummy.position.copy(point);dummy.lookAt(point.add(dir));dummy.scale.setScalar(radius*1.24);
            dummy.updateMatrix();cups.setMatrixAt(count++,dummy.matrix);
          }
        }
      }
      cups.count=count;cups.instanceMatrix.needsUpdate=true;
      geo.attributes.position.needsUpdate=true;geo.computeVertexNormals();
    };
  }
  arms.push(krakenArm(1,-.47,0),krakenArm(-1,.42,.11),krakenArm(-1,-.05,.23));

  // The effect layer is projected through the same lens as the hull. All motion is a function of time.
  const W=1440,H=742;
  let aspect=0;
  function project(point){
    const p=point.project(camera);
    return [(p.x+1)*W/2,H/2-p.y*W/(2*aspect)];
  }
  function surface(x,y,z){return project(V(x,y,z))}
  const dust=Array.from({length:620},()=>({a:rng()*tau,d:rng(),h:rng(),r:rng(),s:rng(),b:rng()}));
  function glow(x,y,r,color,strength,ratio=1){
    if(strength<=.002||r<1)return;
    g.save();g.translate(x,y);g.scale(1,ratio);g.globalCompositeOperation='lighter';
    g.globalAlpha=clamp(strength);
    const halo=g.createRadialGradient(0,0,0,0,0,r);
    halo.addColorStop(0,color);halo.addColorStop(.28,color+'85');halo.addColorStop(1,color+'00');
    g.fillStyle=halo;g.fillRect(-r,-r,2*r,2*r);g.restore();
  }
  function stroke(points,color,width,alpha){
    g.globalAlpha=clamp(alpha);g.strokeStyle=color;g.lineWidth=width;g.beginPath();
    points.forEach(([x,y])=>g.lineTo(x,y));g.stroke();g.globalAlpha=1;
  }
  function spray(x,y,t,size,offset){
    if(t<=0||t>1.65)return;
    for(let i=0;i<(mobile?54:142);i++){
      const p=dust[i+offset],age=t-p.d*.15;
      if(age<0)continue;
      const dx=cos(p.a)*size*(45+210*p.s);
      const dy=-size*(105+390*p.h)+sin(p.a)*115;
      const X=x+dx*age,Y=y+age*(dy+355*age);
      if(Y>y+age*sin(p.a)*120+12)continue;
      stroke([[X,Y],[X-dx*.023,Y-(dy+710*age)*.023]],'#a2ffeb',1+p.r*3,(1-age*.68)*p.b*.86);
    }
  }
  function abyss(t){
    const strength=smooth(.26,1.35,t)*smooth(3.8,2.55,t);
    if(!strength)return;
    const [x,y]=surface(0,0,0);
    glow(x,y,490,'#14c99b',.2*strength,.53);
    for(const [i,{outside,delay}] of exits.entries()){
      const pos=surface(outside.x,0,outside.z);
      spray(...pos,t-.82-delay,.55,i*145);
      glow(...pos,95,'#39ffc6',strength*.35,.37);
    }
    for(let i=0;i<(mobile?155:340);i++){
      const p=dust[i],life=(p.s+t*.45)%1;
      const a=p.a+t*1.86+life*1.4,r=20-13*life;
      const dot=dt=>surface(r*cos(a+dt),1+life*2*p.d,r*sin(a+dt));
      stroke([dot(0),dot(.008+.044*p.b)],'#8cffe5',1+1.6*p.h,strength*p.r*sin(life*PI));
    }
    for(let i=0;i<4;i++)spray(...surface(-3,0,i*3-5),t-2.15-i*.07,1.18,50*i);
    glow(x,y,350,'#52ffdb',pulse(t-2.55,.25)*.7,.42);
  }


  uniform.tint.value.setHex(0x32dbad);

  // Keep the live camera orientation and scale its offset from the wreck.
  // Both renders then put a given point on the deck at the same pixel.
  const zero=new T.Vector2();
  const screen=new T.Scene(),lens=new T.OrthographicCamera(-1,1,1,-1,0,1);
  const fade=new T.ShaderMaterial({
    transparent:true,depthTest:false,depthWrite:false,
    uniforms:{battle:{value:null},alpha:{value:1}},
    vertexShader:'varying vec2 p;void main(){p=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:'varying vec2 p;uniform sampler2D battle;uniform float alpha;void main(){gl_FragColor=vec4(texture2D(battle,p).rgb,alpha);}'
  });
  const plane=new T.PlaneGeometry(2,2);
  screen.add(new T.Mesh(plane,fade));
  const overlap=.46;
  let frame,entryFov;
  const offset=V();
  function capture(renderer,view,target,progress){
    entryFov=view.getEffectiveFOV();
    camera.quaternion.copy(view.quaternion);
    offset.copy(view.position).sub(focus).multiplyScalar(scale);
    const {width,height}=renderer.domElement;
    if(progress>=1){
      frame?.dispose();frame=fade.uniforms.battle.value=null;
      return;
    }
    if(!frame||frame.image.width!==width||frame.image.height!==height){
      frame?.dispose();
      frame=fade.uniforms.battle.value=new T.FramebufferTexture(width,height);
    }
    renderer.copyFramebufferToTexture(zero,frame);
    fade.uniforms.alpha.value=1-smooth(0,1,progress);
  }
  function draw(renderer,t,width,height){
    if(aspect!==width/height){
      camera.aspect=aspect=width/height;
      canvas.width=mobile?800:1280;
      canvas.height=Math.round(canvas.width/aspect);
      const ratio=canvas.width/W;
      g.setTransform(ratio,0,0,ratio,0,(canvas.height-H*ratio)/2);
    }
    const power=.72*pulse(t-2.16,.93);
    const sink=smooth(2.28,3.33,t);
    const maelstrom=smooth(.42,1.88,t)*smooth(3.94,2.68,t);
    ship.position.set(0,-depth-(high+14)*sink,0);
    ship.visible=sink<1;
    ship.updateMatrixWorld(true);
    camera.fov=entryFov||36;
    camera.updateProjectionMatrix();
    if(entryFov){
      camera.position.copy(offset);
    }else{
      camera.position.set(-26,28,15).multiplyScalar(max(1,1.7/aspect));
      camera.lookAt(0,0,0);
    }
    camera.updateMatrixWorld();
    uniform.axis.value.set(basis.x,basis.z,0);
    uniform.wake.value=0;
    uniform.open.value=smooth(.04,.94,t)*smooth(3.24,2.24,t);
    uniform.clock.value=t;uniform.swirl.value=maelstrom;uniform.impact.value=power;

    light.intensity=115*power;
    for(const updateArm of arms)updateArm(t);
    renderer.render(scene,camera);
    if(frame){
      const clear=renderer.autoClear;
      renderer.autoClear=false;
      try{renderer.render(screen,lens)}finally{renderer.autoClear=clear}
    }
    g.clearRect(0,-H,W,3*H);
    abyss(t);
  }
  function dispose(){
    frame?.dispose();plane.dispose();fade.dispose();
    ship.remove(model);
    for(const copy of copies)copy.dispose();
    tex.dispose();
    scene.traverse(object=>{
      if(object.isInstancedMesh)object.dispose();
      object.geometry?.dispose();
      object.material?.dispose();
    });
  }
  function warmup(renderer,width,height){
    // Some drivers defer pipeline creation until the first real draw. The
    // battle pass overwrites this tiny region within the same frame.
    const rect=renderer.getScissor(new T.Vector4()),enabled=renderer.getScissorTest();
    try{
      renderer.setScissorTest(true);
      renderer.setScissor(0,0,2,2);
      // Include the arm and cup programs in the warm-up. Leave no spray
      // over the live camera during the approach.
      draw(renderer,1.65,width,height);
      g.clearRect(0,-H,W,3*H);
      renderer.render(screen,lens);
    }finally{
      renderer.setScissor(rect);
      renderer.setScissorTest(enabled);
    }
  }
  return {draw,dispose,warmup,capture,overlap,focus,distance};
};
