(() => {
window.makeBurnScene = function (host, effects) {
  const T = THREE;
  const ctx = effects.getContext('2d');
  let renderer;
  try {
    renderer = new T.WebGLRenderer({antialias:true, powerPreference:'low-power'});
  } catch (_) {
    renderer = new LabSoftwareRenderer();
  }
  host.append(renderer.domElement);
  renderer.setPixelRatio(Math.min(2,devicePixelRatio || 1));
  const scene = new T.Scene();
  scene.background = new T.Color(0x182e38);
  const camera = new T.PerspectiveCamera(32,1,.04,50);
  const v = (x,y,z=0) => new T.Vector3(x,y,z);
  scene.add(new T.HemisphereLight(0xe0f3ff,0x647277,1.8));
  const sun = new T.DirectionalLight(0xfff0dd,2.3);
  sun.position.set(-3,5,4); scene.add(sun);
  const rim = new T.DirectionalLight(0xbae4ff,1.6);
  rim.position.set(3,2,-3); scene.add(rim);
  const material = (color,extra={}) => new T.MeshStandardMaterial({color,roughness:.56,...extra});
  const steel = material(0x8d9fa6,{metalness:.46,roughness:.29});
  const black = material(0x292b2a), white = material(0xf6f2e7), base = material(0x334f57);
  const ash = material(0xf0efeb), sand = material(0xc4ac84), wax = material(0xffefd5);
  const glass = new T.MeshPhysicalMaterial({color:0xc6efff,transparent:true,opacity:.105,side:T.DoubleSide,depthWrite:false,roughness:.11});
  const lip = new T.MeshBasicMaterial({color:0xd1f5fd,transparent:true,opacity:.54,depthWrite:false});
  const water = material(0x81cde2,{transparent:true,opacity:.34,depthWrite:false});
  function mesh(p,geometry,m,x,y,z=0) {
    const obj = new T.Mesh(geometry,m);
    obj.position.set(x,y,z);p.add(obj);return obj;
  }
  const ballGeo = new T.SphereGeometry(1,18,12);
  const boxGeo = new T.BoxGeometry(1,1,1);
  function ball(p,m,x,y,z,a,b=a,c=a) {
    const o=mesh(p,ballGeo,m,x,y,z);o.scale.set(a,b,c);return o;
  }
  function block(p,m,x,y,z,w,h,d) {
    const o=mesh(p,boxGeo,m,x,y,z);o.scale.set(w,h,d);return o;
  }
  function cylinder(p,m,y,r,h,top=r) {
    return mesh(p,new T.CylinderGeometry(top,r,h,48),m,0,y);
  }
  function ring(p,m,y,r,thickness) {
    const o=mesh(p,new T.TorusGeometry(r,thickness,8,60),m,0,y);
    o.rotation.x=Math.PI/2;return o;
  }
  function profile(p,m,coords) {
    const g=new T.LatheGeometry(coords.map(([r,y])=>new T.Vector2(r,y)),56);
    return mesh(p,g,m,0,0);
  }
  function line(p,m,a,b,r) {
    const d=b.clone().sub(a);
    const o=mesh(p,new T.CylinderGeometry(r,r,d.length(),10),m,0,0);
    o.position.copy(a).lerp(b,.5);
    o.quaternion.setFromUnitVectors(v(0,1),d.normalize());
    return o;
  }
  function texture(width,height,paint) {
    const c=document.createElement('canvas');c.width=width;c.height=height;
    paint(c.getContext('2d'),width,height);
    const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
    return new T.MeshBasicMaterial({map});
  }
  const panel=texture(1024,512,(c,w,h)=>{
    const g=c.createLinearGradient(0,0,0,h);
    g.addColorStop(0,'#091a25');g.addColorStop(.7,'#254451');g.addColorStop(1,'#152b36');
    c.fillStyle=g;c.fillRect(0,0,w,h);
    for(let i=0;i<w;i+=86) {
      c.fillStyle='#08182355';c.fillRect(i,0,2,h);
      c.fillStyle='#93c8d62b';c.fillRect(i+2,0,1,h);
    }
    c.fillStyle='#badec91b';c.fillRect(0,h-50,w,2);
  });
  mesh(scene,new T.PlaneGeometry(14,6),panel,0,2.98,-1.23);
  const tile=texture(1024,1024,(c,w,h)=>{
    c.fillStyle='#526470';c.fillRect(0,0,w,h);
    for(let i=0;i<45000;i++){
      c.fillStyle=i%2?'#ffffff0c':'#050d160e';c.fillRect(Math.random()*w,Math.random()*h,1,1);
    }
    for(let i=0;i<w;i+=128){
      c.fillStyle='#20364466';c.fillRect(i,0,1,h);c.fillRect(0,i,w,1);
    }
  });
  const desk=mesh(scene,new T.PlaneGeometry(12,12),tile,0,-.008);desk.rotation.x=-Math.PI/2;
  const shadow=texture(128,128,c=>{
    const g=c.createRadialGradient(64,64,12,64,64,64);
    g.addColorStop(0,'#071019bd');g.addColorStop(1,'#07101900');
    c.fillStyle=g;c.fillRect(0,0,128,128);
  });
  shadow.transparent=true;shadow.depthWrite=false;
  // Dedicated apparatus. The dimensions below use the same local coordinates
  // as the classic diagrams. Liquid levels are measured from the inside floor.
  const teal=material(0x107868),bronze=material(0xbc9254,{metalness:.36});
  const clear=material(0x93d9ed,{transparent:true,opacity:.32,depthWrite:false,roughness:.18});
  const red=material(0xbc3e2d), char=material(0x1c1919);
  const fuelKinds=new Set(['H2','CO','CH4','EtOH','C2H4','C2H2']);
  const pairKinds=new Set(['C','S','Fe','wax','wood','P','test']);
  function tube(p,m,points,r){
    for(let i=1;i<points.length;i++){
      line(p,m,points[i-1],points[i],r);
      if(i<points.length-1)ball(p,m,...points[i].toArray(),r);
    }
  }
  function cup(p,r,h){
    profile(p,glass,[[.001,.07],[r-.02,.07],[r,.09],[r,h],[r+.008,h+.009]]).renderOrder=3;
    ring(p,lip,h,r,.01);ring(p,lip,.09,r-.004,.008);
  }
  function fuelApparatus({p,kind}){
    if(kind==='EtOH'){
      profile(p,glass,[[.001,.07],[.28,.07],[.337,.098],[.36,.16],[.347,.25],[.26,.343],[.129,.413],[.118,.47],[.136,.48]]).renderOrder=3;
      profile(p,clear,[[.001,.087],[.272,.087],[.32,.109],[.342,.169],[.337,.235],[.001,.235]]);
      ring(p,lip,.235,.334,.005);ring(p,lip,.482,.132,.011);
      cylinder(p,white,.49,.108,.073,.118);cylinder(p,white,.54,.055,.05,.04);
      cylinder(p,black,.585,.026,.065);
      tube(p,white,[v(0,.49),v(-.015,.25),v(.12,.098)],.021);
      return;
    }
    const wide=kind==='CH4';
    const radius=wide ? .083:.047;
    cylinder(p,black,.085,.288,.04);
    cylinder(p,teal,.122,.28,.05,.223);
    cylinder(p,steel,.17,.22,.05,.132);
    cylinder(p,bronze,.235,.105,.09);
    line(p,bronze,v(-.25,.25,0),v(0,.25,0),.044);
    line(p,black,v(-.13,.25),v(-.13,.33),.025);
    block(p,teal,-.13,.34,0,.14,.037,.042);
    tube(p,black,[v(-.23,.25),v(-.34,.25,-.06),v(-.38,.2,-.26),v(-.395,.048,-.48),v(-.395,.04,-1.23)],.039);
    cylinder(p,steel,.371,.095,.152);
    cylinder(p,bronze,.34,.101,.084);
    if(wide)for(const d of [-1,1])block(p,black,d*.044,.342,.085,.044,.052,.016);
    cylinder(p,steel,.527,.095,.18,radius);
    ring(p,bronze,.618,radius,.009);
    cylinder(p,black,.618,radius*.85,.005);
  }
  function detection(part){
    const {p,second}=part;
    if(!second){
      block(p,steel,0,.109,0,.826,.07,.29);
      block(p,teal,0,.163,-.025,.77,.067,.11);
      block(p,glass,0,.685,0,.74,1.08,.042);
      for(const d of [-1,1]){
        block(p,lip,d*.37,.685,0,.012,1.08,.044);
        block(p,lip,0,.685+d*.54,0,.75,.012,.044);
        block(p,steel,.295*d,.213,.026,.07,.103,.071);
      }
      tube(p,steel,[v(0,.1,.33),v(0,.245,.33),v(0,.305,.25)],.042);
      cylinder(p,bronze,.134,.067,.115).position.z=.33;
    }else{
      cup(p,.344,.98);
      const solution=material(0x9bd5e7,{transparent:true,opacity:.29,roughness:.21,depthWrite:false});
      part.solution=cylinder(p,solution,.357,.334,.539);
      ring(p,lip,.628,.332,.005);
      for(let i=0;i<6;i++)block(p,lip,-.19,.23+i*.119,.293,i%2 ? .09:.055,.008,.01);
      tube(p,lip,[v(.09,.209),v(.09,1.148),v(.164,1.235),v(.55,1.235)],.025);
      tube(p,black,[v(.49,1.235),v(.58,1.22,-.13),v(.58,.93,-.33),v(.58,.05,-.65),v(.58,.04,-1.23)],.033);
      line(p,steel,v(.53,.04,-.17),v(.53,1.27,-.17),.014);
      line(p,steel,v(.53,1.235,-.17),v(.36,1.235),.013);
      block(p,teal,.36,1.235,0,.084,.085,.073);
      block(p,base,.53,.026,-.17,.152,.052,.27);
    }
  }
  function phosphorus(part){
    const {p,second}=part;
    cup(p,.408,second ? .865:1.215);
    part.water=cylinder(p,material(0x74cde0,{transparent:true,opacity:.48,depthWrite:false}),.14,.40,.1);
    part.surface=ring(p,lip,.18,.4,.005);
    if(second)return;
    cylinder(p,black,1.219,.407,.082,.438);
    cylinder(p,teal,1.269,.436,.027);
    for(let i=0;i<=5;i++){
      block(p,i===1?white:lip,-.263,.18+.2*i,.317,.135,.011,.014);
      if(i===1||i===0)ring(p,lip,.18+.2*i,.409,.003);
    }
    const route=[v(.205,.905),v(.205,1.42),v(.275,1.494),v(1.256,1.494),v(1.34,1.41),v(1.34,.191)];
    tube(p,lip,route,.032);
    part.inlet=route.slice(1).map((b,i)=>{
      const a=route[i];const o=line(p,material(0x45b2d8),a,b,.019);
      return {o,a,b};
    });
    block(p,black,.67,1.493,0,.335,.072,.076);
    block(p,steel,.67,1.439,0,.116,.033,.098);
    block(p,steel,.735,1.501,0,.026,.153,.106);
    block(p,steel,.67,1.572,0,.152,.025,.106);
    part.clamp=block(p,red,.67,1.536,0,.077,.055,.12);
    line(p,steel,v(-.168,1.326),v(-.168,.69),.014);
    line(p,steel,v(-.168,.69),v(-.118,.643),.014);
    profile(p,steel,[[.001,.567],[.084,.578],[.131,.615],[.14,.662],[.123,.658],[.106,.624],[.001,.588]]);
    part.sample=ball(p,material(0x922c23),0,.649,0,.12,.064,.112);
  }
  function magnesiumResidue(p,carbon){
    const geometry=new T.DodecahedronGeometry(1,0);
    const gray=material(0xb6b8b8);
    return Array.from({length:carbon?86:46},(_,i)=>{
      const r=.024+.213*Math.sqrt((i*.718)%1),a=2.4*i;
      const pigment=carbon&&i%5<2 ? char : i%4===0 ? gray : ash;
      const o=mesh(p,geometry,pigment,r*Math.cos(a),(carbon ? .133:.113)+.018*(1-r/.237),r*Math.sin(a));
      o.scale.set(.026+.024*Math.abs(Math.sin(i*8)),.007+.008*Math.cos(a)**2,.013+.021*Math.cos(i)**2);
      o.rotation.set(.22*Math.sin(i),a,.24*Math.cos(i));
      return o;
    });
  }
  function carbonFilm(p){
    // Irregular soot patches follow the curvature of the inner wall.
    const film=material(0x171719,{transparent:true,opacity:.64,side:T.DoubleSide,depthWrite:false});
    return Array.from({length:68},(_,i)=>{
      const n=i%4;
      const a=[-1.11,1.38,1.03,-1.29][n]+Math.sin(i*12.1)*.177;
      const y=[.265,.393,.301,.453][n]+Math.sin(i*.62)*.032+Math.cos(i*3.47)*.023;
      const w=.026+.06*(Math.cos(i*4.2)**2);
      const g=new T.CylinderGeometry(.427,.427,.011+.028*(Math.sin(i)**2),4,1,true,a-w,2*w);
      return mesh(p,g,film,0,y,0);
    });
  }
  function insertJarSample(part){
    const {p,kind}=part;
    if(kind==='wood'){
      part.stick=new T.Group();p.add(part.stick);
      block(part.stick,material(0xcd945d),0,.492,0,.067,.977,.046);
      part.tip=block(part.stick,char,0,.048,0,.069,.10,.048);
      return;
    }
    // A refractory dish catches the two different solid products.
    cylinder(p,white,.107,.323,.039,.357);
    ring(p,white,.131,.349,.013);
    line(p,steel,v(0,1.411),v(0,1.061),.018);
    block(p,steel,0,1.06,0,.103,.069,.05);
    part.sample=block(p,steel,0,.77,0,.074,.52,.014);
    part.ash=block(p,ash,0,.6,0,.074,.2,.017);
    part.dust=magnesiumResidue(p,true);
    part.smudges=carbonFilm(p);
  }
  const milk=new T.Color(0xf1f6f2);
  function assembly(kind,x,second) {
    const p=new T.Group();scene.add(p);p.position.x=x;
    const contact=mesh(p,new T.PlaneGeometry(1.55,1.55),shadow,0,.001);
    contact.rotation.x=-Math.PI/2;
    cylinder(p,base,.034,.515,.062);
    ring(p,steel,.059,.502,.009);
    const jar=['C','S','Fe','wood','MgCO2'].includes(kind);
    const part={p,x,kind,second,jar};
    if(fuelKinds.has(kind)) fuelApparatus(part);
    else if(kind==='test') detection(part);
    else if(kind==='P') phosphorus(part);
    else if(jar) {
      profile(p,glass,[[.001,.066],[.40,.066],[.43,.09],[.43,1.08],[.422,1.12],[.34,1.20],[.34,1.29],[.355,1.30]]).renderOrder=2;
      ring(p,lip,1.30,.352,.013);ring(p,lip,.09,.423,.011);
      ring(p,lip,1.20,.342,.005);
      // A clamp on a retort stand holds the sample clear of the vessel.
      const side=second?1:-1;
      const poleX=.54*side;
      const gripX=kind==='Fe'||kind==='wood'||kind==='MgCO2'?0:-.245;
      block(p,base,poleX,.022,-.33,.22,.05,.47);
      line(p,steel,v(poleX,.04,-.33),v(poleX,1.52,-.33),.015);
      line(p,steel,v(poleX,1.41,-.33),v(gripX,1.41),.013);
      block(p,black,poleX,1.41,-.33,.065,.075,.072);
      block(p,steel,gripX,1.407,0,.068,.049,.063);
      if(kind==='wood'||kind==='MgCO2')insertJarSample(part);
      else if(kind==='Fe') {
        cylinder(p,sand,.126,.414,.089);
        const path=[];
        for(let i=0;i<=110;i++){
          const a=i*.32;path.push(v(.074*Math.cos(a),.43+i*.0054,.074*Math.sin(a)));
        }
        const curve=new T.CatmullRomCurve3(path);
        part.coil=mesh(p,new T.TubeGeometry(curve,110,.012,7,false),steel,0,0);
        line(p,steel,path.at(-1),v(0,1.40),.011);
        part.globules=Array.from({length:8},(_,i)=>ball(p,black,.18*Math.cos(i*2.2),.184,.13*Math.sin(i*3.7),.022+i*.002,.016,.025));
      } else {
        if(kind==='S')cylinder(p,water,.14,.419,.13);
        profile(p,steel,[[.001,.505],[.09,.516],[.144,.551],[.155,.60],[.144,.60],[.132,.562],[.076,.532],[.001,.523]]);
        line(p,steel,v(-.13,.57),v(-.245,.70),.014);
        line(p,steel,v(-.245,.70),v(-.245,1.43),.014);

        if(kind==='C'){
          part.sample=mesh(p,new T.DodecahedronGeometry(.126,0),material(0x242424),0,.628);
          part.sample.rotation.set(.4,.8,.6);
        } else part.sample=ball(p,material(0xf8d149),0,.586,0,.126,.06,.123);
      }
    } else {
      profile(p,white,[[.001,.067],[.31,.067],[.395,.113],[.411,.148],[.40,.155],[.28,.104],[.001,.104]]);
      if(kind==='wax'){
        cylinder(p,wax,.349,.115,.51);
        ring(p,wax,.60,.097,.018);
        cylinder(p,black,.642,.009,.092);
        if(second){
          part.cover=new T.Group();p.add(part.cover);
          profile(part.cover,glass,[[.46,.07],[.46,1.04],[.451,1.12],[.408,1.19],[.31,1.24],[.16,1.27],[.001,1.27]]);
          ring(part.cover,lip,.077,.458,.014);ring(part.cover,lip,1.08,.455,.006);
          ball(part.cover,lip,0,1.332,0,.075,.067,.075);
        }
      } else if(kind==='Mg'){
        block(p,base,.65,.025,-.24,.29,.05,.44);
        line(p,steel,v(.65,.025,-.24),v(.65,1.48,-.24),.021);
        line(p,steel,v(.65,1.36,-.24),v(.65,1.36),.018);
        block(p,black,.65,1.36,-.24,.085,.09,.095);
        for(const side of [-1,1]){
          line(p,steel,v(.01,1.015,side*.014),v(.27,1.13,side*.048),.018);
          line(p,steel,v(.27,1.13,side*.048),v(.70,1.39,side*.012),.022);
        }
        part.sample=block(p,steel,0,.77,0,.075,.52,.012);
        part.ash=block(p,ash,0,.6,0,.073,.2,.017);
        part.dust=magnesiumResidue(p,false);
      } else {
        profile(p,white,[[.001,.102],[.164,.102],[.235,.295],[.22,.30],[.146,.145],[.001,.145]]);
        part.sample=block(p,steel,0,.266,0,.162,.18,.155);
        part.melt=ball(p,material(0xc8d0d3),0,.247,0,.141,.074,.135);
        part.solid=ball(p,material(0xf1df84),0,.272,0,.169,.077,.157);
      }
    }
    return part;
  }
  const arrangements=new Map();
  let width=0,height=0,yaw=0,pitch=.19,dirty=true,parts=[],activeKind,sceneKey='',lastDraw=-1000;
  function home(){yaw=0;pitch=.19;dirty=true;}
  let drag;
  host.onpointerdown=e=>{
    if(e.button!==0)return;
    host.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,yaw,pitch};
  };
  host.onpointermove=e=>{
    if(!drag)return;
    yaw=Math.max(-.46,Math.min(.46,drag.yaw+(e.clientX-drag.x)*.006));
    pitch=Math.max(.06,Math.min(.48,drag.pitch+(e.clientY-drag.y)*.005));dirty=true;
  };
  host.onpointercancel=host.onpointerup=()=>{drag=null;};
  function size(){
    width=host.parentElement.clientWidth;height=host.parentElement.clientHeight;
    const scale=Math.min(2,devicePixelRatio||1);
    effects.width=Math.round(width*scale);effects.height=Math.round(height*scale);
    ctx.setTransform(scale,0,0,scale,0,0);
    renderer.setSize(width,height,false);
    if(renderer.isSoftwareRenderer)renderer.drawKey='';
    camera.aspect=width/height;camera.updateProjectionMatrix();dirty=true;
  }
  function draw(state,now){
    const {classic,progress,covered,lit}=state;
    const kind=state.stage==='test'?'test':state.kind;
    if(!host.parentElement.clientWidth)return;
    if(width!==host.parentElement.clientWidth||height!==host.parentElement.clientHeight)size();
    if(kind!==activeKind) {
      parts.forEach(o=>o.p.visible=false);
      if(!arrangements.has(kind)){
        const pair=pairKinds.has(kind);
        arrangements.set(kind,pair?[assembly(kind,-.67,false),assembly(kind,.67,true)]:[assembly(kind,0,false)]);
      }
      parts=arrangements.get(kind);parts.forEach(o=>o.p.visible=true);activeKind=kind;home();
    }
    // Only update solid geometry when the sample changes. Flame motion stays independent.
    const step=kind==='wax'||fuelKinds.has(kind) ? 0 :
      kind==='Na' ? (progress<.125 ? 0 : progress<.83 ? 1 : 2) :
      kind==='test' ? Math.floor(testLevel(state)*36) : Math.floor(progress*120);
    const key=[kind,state.stage,state.kind,classic,covered,lit,step,state.out,state.limited,state.done].join('/');
    if(!dirty && key===sceneKey && (!lit||state.paused))return;
    if(!dirty && lit && !state.paused && now-lastDraw<30 && !state.out)return;
    lastDraw=now;
    const span=parts.length===2?2.85:1.91;
    const vertical=fuelKinds.has(kind)?1.84:2.05;
    const aim=fuelKinds.has(kind) ? .596:.695;
    const distance=Math.max(vertical,span*height/width)/(2*Math.tan(16*Math.PI/180));
    camera.position.set(distance*Math.sin(yaw)*Math.cos(pitch),aim+distance*Math.sin(pitch),distance*Math.cos(yaw)*Math.cos(pitch));
    camera.lookAt(0,aim,0);camera.updateMatrixWorld();
    const needScene=dirty || key!==sceneKey;
    sceneKey=key;dirty=false;
    host.style.visibility=classic?'hidden':'visible';
    ctx.clearRect(0,0,width,height);
    const zoom=Math.min(height/vertical,width/span);
    const project=(x,y,z=0)=>{
      if(classic)return [width/2+x*zoom,height/2+(aim-y)*zoom];
      const loc=v(x,y,z).project(camera);return [(1+loc.x)*width/2,(1-loc.y)*height/2];
    };
    if(classic)diagramBackground(ctx,width,height,project(0,0)[1]);
    const captions=document.getElementById('burnCaptions').children;
    parts.forEach((o,i)=>{
      const x=project(o.x,0)[0];
      captions[i].style.left=x+'px';
    });
    for(const part of parts){
      const burn=part.second ? progress : progress*.60;
      if(kind==='wax'&&part.cover)part.cover.visible=covered;
      if(kind==='test'){
        if(part.second){
          const d=state.products.co2?testLevel(state):0;
          const material=part.solution.material;
          material.color.setHex(0x92c9dc).lerp(milk,d);
          material.opacity=.26+.69*d;
        }
      }else if(kind==='P'){
        const h=phosphorusLevel(state,part.second)-.08;
        part.water.scale.y=h/.1;part.water.position.y=.08+h/2;
        part.surface.position.y=.08+h;
        if(!part.second){
          const r=phosphorusScale(state);
          part.sample.scale.set(.12*r,.064*r,.112*r);
          part.sample.position.y=.602+r*.048;
          part.clamp.position.y=state.stage==='fill'?1.589:1.536;
          part.inlet.forEach(({o,a,b},i)=>{
            const f=state.stage==='fill'?Math.min(1,Math.max(0,progress*29-(4-i))):0;
            o.visible=f>0;
            o.scale.y=f;o.position.copy(b).lerp(a,f/2);
          });
        }
      }else if(kind==='wood'){
        part.stick.position.y=woodY(state);
        const h=.11+(part.second ? .145:.02)*progress;
        part.tip.scale.y=h;part.tip.position.y=h/2;
      }else if(kind==='Fe'){
        const used=part.second?Math.floor(progress*91):0;
        const geo=part.coil.geometry;
        if(renderer.isSoftwareRenderer){
          // The software renderer reads the complete index buffer.
          if(!part.fullIndex)part.fullIndex=geo.index.array.slice();
          if(part.cut!==used){
            geo.index.array.set(part.fullIndex);
            geo.index.array.fill(0,0,used*42);
            geo.attributes.position.needsUpdate=true;
            part.cut=used;
          }
        }else geo.setDrawRange(used*42,(110-used)*42);
        part.globules.forEach((o,i)=>o.visible=part.second && progress>(i+1)/9);
      }else if(kind==='C'){
        part.sample.scale.setScalar(1-.73*burn);
        part.sample.position.y=.628-.08*burn;
        part.sample.material.color.setHex(lit?(part.second?0xffd98b:0xb33214):0x242424);
      }else if(kind==='S'){
        const melt=Math.min(1,progress/.12);
        part.sample.scale.y=.06*(1-.68*melt)*(1-burn);
        part.sample.position.y=.53+part.sample.scale.y;
        part.sample.scale.x=part.sample.scale.z=.126*(1-.8*burn);
        part.sample.visible=burn<.995;
        part.sample.material.color.setHex(lit && melt>.45 ? 0xda8438 : 0xf8d149);
      }else if(kind==='Mg'||kind==='MgCO2'){
        part.sample.scale.y=.52*(1-progress);part.sample.position.y=.77+.26*progress;
        part.ash.scale.y=.32*progress;part.ash.position.y=.51+.36*progress;
        part.ash.visible=progress>.02;
        part.dust.forEach((o,i)=>o.visible=progress>(i+1)/(part.dust.length+1));
        part.smudges?.forEach((o,i)=>o.visible=progress>.23+.71*(i/part.smudges.length));
      }else if(kind==='Na'){
        part.sample.visible=progress<.125;part.melt.visible=progress>=.125&&progress<.83;part.solid.visible=progress>=.83;
      }
    }
    if(!classic && needScene)renderer.render(scene,camera);
    for(const part of parts){
      const {x,second}=part;
      if(classic)diagram(ctx,part,project,zoom,state);
      if(kind==='P'&&second)continue;
      if(kind==='test'){drawDetection(ctx,part,state,project);continue;}
      const y=sourceHeight(kind,second,state);
      const [sx,sy]=project(x,y);
      const scale=Math.abs(project(x,y+.3)[1]-sy)/.3;
      ctx.save();ctx.translate(sx,sy);ctx.scale(scale,scale);
      drawReaction(ctx,kind,second,state);
      ctx.restore();
    }
  }
  return {draw,home};
};
const clamp01=x=>Math.min(1,Math.max(0,x));
const testLevel=s=>clamp01((s.progress-.18)/.69);
const phosphorusScale=s=>s.stage==='fill' ? .46:1-.54*clamp01(s.progress/.52);
function phosphorusLevel(s,second){
  const u=s.stage==='fill'?clamp01((s.progress-.18)/.82):0;
  // Equal bores, five equal initial gas volumes. A roughly one-division displacement.
  const delta=.2*(1-(1-u)**2);
  return second ? .67-delta:.18+delta;
}
const woodY=s=>.67-.215*clamp01(s.progress/.18);
function sourceHeight(kind,second,s){
  switch(kind){
    case 'P':return .668;
    case 'wood':return woodY(s)+.05+(second ? .119:.014)*s.progress;
    case 'Mg':case 'MgCO2':return .51+.52*s.progress;
    case 'Fe':return .43+(second ? .49*s.progress:0);
    case 'Na':return .33;
    case 'wax':return .66;
    case 'C':return .642-.08*(second?s.progress:.6*s.progress);
    case 'S':return .565;
    default:return .613;
  }
}
function drawDetection(c,part,s,project){
  const level=testLevel(s);
  function point(x,y,z,r,fill){
    const [a,b]=project(x+part.x,y,z),edge=project(x+part.x,y+r,z);
    const radius=Math.max(.4,Math.abs(b-edge[1]));
    c.beginPath();c.arc(a,b,radius,0,Math.PI*2);c.fillStyle=fill;c.fill();
  }
  if(!part.second && s.products.water){
    for(let i=0;i<53;i++){
      const n=clamp01(level*1.6-.6*((i*.618)%1));
      if(!n)continue;
      const x=.3*Math.sin(i*2.7)*(.68+.3*Math.cos(2.1*i));
      const y=1.145-.72*((i*.719)%1)-n*n*(.03+.089*(i%3===0));
      const r=(.011+.005*(i%4))*Math.sqrt(n);
      point(x,y,.031,r,'#c6f5ffb8');point(x,y+.001,.032,r*.78,'#316581c2');
      point(x-.24*r,y+.36*r,.034,r*.32,'#f1ffff');
    }
  }else if(part.second && s.lit){
    for(let i=0;i<12;i++){
      const t=s.time*.99-i*.085;
      if(t<0||t>2.99)continue;
      const age=t%1;
      const x=.09+.10*Math.sin(age*5.7+i*2)*age;
      const y=.215+age*.388,z=.015+.03*Math.cos(i*13.4);
      const r=.009+(i%4)*.005;
      point(x,y,z,r,'#d7f6ffe3');point(x,y,z,r*.72,'#4670818f');
    }
  }
}
function diagramBackground(c,w,h,baseY){
  c.fillStyle='#112632';c.fillRect(0,0,w,h);
  c.strokeStyle='#203744';c.lineWidth=1;
  c.beginPath();
  for(let x=0;x<w;x+=32){c.moveTo(x,0);c.lineTo(x,baseY);}
  for(let y=baseY;y>0;y-=32){c.moveTo(0,y);c.lineTo(w,y);}
  c.stroke();c.fillStyle='#344d5b';c.fillRect(0,baseY,w,h-baseY);
}
function diagram(c,part,project,u,s){
  const {kind,second,jar}=part;
  const [x,y]=project(part.x,0);
  c.save();c.translate(x,y);c.scale(u,-u);
  c.lineWidth=.016;c.lineJoin='round';c.lineCap='round';
  function path(points,color,fill){
    c.beginPath();points.forEach(([a,b],i)=>i?c.lineTo(a,b):c.moveTo(a,b));
    if(fill){c.fillStyle=fill;c.fill();}
    c.strokeStyle=color;c.stroke();
  }
  const steel='#aabac3',rim='#b6e6ed';
  c.fillStyle='#668894';c.fillRect(-.5,0,1,.065);
  function ellipse(x,y,rx,ry,fill){
    c.fillStyle=fill;c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fill();
  }
  function rect(x,y,w,h,fill){c.fillStyle=fill;c.fillRect(x,y,w,h);}
  const strokeGlass='#bde6f8',fillGlass='#bceefd14';
  if(kind==='test'){
    if(!second){
      path([[-.37,.15],[.37,.15],[.37,1.225],[-.37,1.225],[-.37,.15]],strokeGlass,fillGlass);
      rect(-.42,.07,.84,.082,steel);rect(-.357,.153,.714,.055,'#0e8576');
      path([[0,.13],[0,.277]],steel);
    }else{
      path([[-.345,.98],[-.345,.08],[.345,.08],[.345,.98]],strokeGlass,fillGlass);
      rect(-.337,.087,.674,.54,'#539bb69c');
      if(s.products.co2)rect(-.337,.087,.674,.54,'rgba(239,245,242,'+testLevel(s)*.94+')');
      for(let i=0;i<6;i++)rect(-.33,.23+i*.119,i%2 ? .09:.055,.008,rim);
      c.lineWidth=.033;path([[.09,.21],[.09,1.17],[.15,1.235],[.55,1.235]],strokeGlass);
    }
  }else if(kind==='P'){
    const level=phosphorusLevel(s,second);
    rect(-.4,.08,.8,level-.08,'#559ebb');
    const top=second ? .865:1.215;
    path([[-.409,top],[-.409,.08],[.409,.08],[.409,top]],rim,fillGlass);
    if(!second){
      for(let i=0;i<=5;i++)rect(-.408,.18+.2*i,.15,.012,i===1?'white':rim);
      rect(-.43,1.18,.86,.09,'#080e12');rect(-.44,1.257,.88,.029,'#147364');
      path([[-.17,1.32],[-.17,.687],[-.13,.645]],steel);
      path([[-.14,.66],[-.109,.57],[.109,.57],[.14,.66]],steel,'#68797c');
      const scale=phosphorusScale(s);
      ellipse(0,.615+.043*scale,.119*scale,.059*scale,'#b73726');
      c.lineWidth=.04;
      path([[.205,.905],[.205,1.42],[.275,1.494],[1.256,1.494],[1.34,1.41],[1.34,.191]],s.stage==='fill'?'#65c6ea':rim);
      rect(.521,1.458,.3,.071,'#344757');
      c.lineWidth=.016;path([[.603,1.437],[.744,1.437],[.744,1.59],[.62,1.59]],steel);
      rect(.622,s.stage==='fill'?1.56:1.512,.086,.061,'#e55234');
    }
  }else if(kind==='EtOH'){
    path([[-.13,.48],[-.13,.418],[-.315,.295],[-.36,.166],[-.292,.078],[.292,.078],[.36,.166],[.315,.295],[.13,.418],[.13,.48]],rim,fillGlass);
    path([[-.328,.236],[-.338,.155],[-.276,.091],[.276,.091],[.338,.155],[.328,.236]],'#6896ab','#588ba1');
    path([[.118,.109],[0,.234],[0,.5]],'#eee');
    rect(-.123,.466,.246,.06,'#f3ede1');rect(-.052,.512,.104,.057,'#e2dbbc');rect(-.026,.568,.052,.048,'#1c1c18');
  }else if(['H2','CO','CH4','C2H4','C2H2'].includes(kind)){
    c.lineWidth=.066;path([[-.47,0],[-.337,.246],[0,.246]],'#121e26');
    rect(-.294,.066,.588,.07,'#0a8a78');rect(-.221,.136,.442,.064,steel);
    rect(-.105,.195,.21,.24,'#ae8b53');rect(-.225,.214,.23,.053,'#ae8b53');
    const r=kind==='CH4' ? .085:.049;
    path([[-.093,.439],[-r,.616],[r,.616],[.093,.439]],steel,steel);
    rect(-r,.612,2*r,.013,'#1b2731');
  }else if(jar){
    path([[-.36,1.30],[-.34,1.3],[-.34,1.19],[-.43,1.10],[-.43,.07],[.43,.07],[.43,1.10],[.34,1.19],[.34,1.3],[.36,1.3]],rim,'#6cc0cd10');
    if(kind==='Fe'||kind==='S'){
      c.fillStyle=kind==='S'?'#4389a9':'#c8aa81';c.fillRect(-.42,.08,.84,.108);
    }
    if(kind==='wood'){
      const bottom=woodY(s);
      rect(-.029,bottom,.058,.981,'#e6b880');
      rect(-.032,bottom,.064,.11+(second ? .145:.02)*s.progress,'#161112');
    }else if(kind==='MgCO2'){
      path([[0,1.42],[0,1.046]],steel);rect(-.055,1.009,.11,.08,steel);
      rect(-.037,.51+.52*s.progress,.074,.52*(1-s.progress),steel);
      rect(-.037,.51+.2*s.progress,.074,.32*s.progress,'#fff');
      rect(-.35,.087,.70,.043,'#e1e6e7');
      for(let i=0;i<Math.floor(34*s.progress);i++){
        ellipse(.24*Math.cos(i*4.29),.159+.019*Math.sin(i),.031,.02,i%3?'#fff':'#0e0d0a');
      }
      for(let i=0;i<Math.floor(68*clamp01((s.progress-.23)/.71));i++){
        const d=i%2?1:-1;
        ellipse(d*(.392+.019*Math.cos(i*3)),.284+.065*Math.sin(i)+.08*(i%2),.016,.012,'#111a');
      }
    }else if(kind==='Fe'){
      const points=[[0,1.41],[0,1.03]];
      const cut=second?Math.floor(12*s.progress):0;
      for(let i=0;i<15-cut;i++)points.push([i%2 ? .075:-.075,1.01-i*.04]);
      path(points,steel);
      c.fillStyle='#121a1d';
      for(let i=0;i<cut;i++)c.fillRect(Math.sin(i*3.5)*.20,.19,.044,.034);
    }else{
      path([[-.42,1.44],[-.25,1.44],[-.25,.69],[-.14,.57]],steel);
      path([[-.16,.59],[-.12,.51],[.12,.51],[.16,.59]],steel,'#68828d');
      const burn=s.progress*(second?1:.6);
      const size=1-burn*(kind==='C' ? .73:.8);
      const melt=Math.min(1,s.progress/.12);
      const height=kind==='C' ? .10*size:.05*(1-.68*melt)*(1-burn);
      c.fillStyle=kind==='C'?'#101619':s.lit&&melt>.45?'#da8438':'#efc634';
      if(height>0){c.beginPath();c.ellipse(0,.525+height,.12*size,height,0,0,Math.PI*2);c.fill();}
    }
  }else{
    path([[-.4,.14],[-.30,.07],[.30,.07],[.40,.14]],'#fff','#e1e7ec');
    if(kind==='wax'){
      c.fillStyle='#f5e4c2';c.fillRect(-.118,.11,.236,.50);
      path([[0,.61],[0,.69]],'#533b2e');
      if(second&&s.covered){
        path([[-.46,.07],[-.46,1.1],[-.38,1.22],[-.22,1.27],[.22,1.27],[.38,1.22],[.46,1.1],[.46,.07]],rim,'#92c8d21c');
        c.beginPath();c.arc(0,1.335,.06,0,Math.PI*2);c.stroke();
      }
    }else if(kind==='Mg'){
      path([[.7,1.39],[0,1.02],[.33,1.13]],steel);
      c.fillStyle=steel;c.fillRect(-.035,.51+.52*s.progress,.07,.52*(1-s.progress));
      c.fillStyle='white';c.fillRect(-.035,.51+.20*s.progress,.07,.32*s.progress);
      c.fillRect(-.17,.13,.34,.062*s.progress);
    }else{
      path([[-.24,.29],[-.17,.114],[.17,.114],[.24,.29]],'#e5eff3','#baccd3');
      c.fillStyle=s.progress>=.83?'#f6df8e':'#c7d2d9';
      if(s.progress<.125)c.fillRect(-.08,.19,.16,.17);
      else{c.beginPath();c.ellipse(0,.25,.15,.08,0,0,Math.PI*2);c.fill();}
    }
  }
  c.restore();
}
function drawReaction(c,kind,second,s){
  const t=s.time+(second ? .28:0),p=s.progress;
  const glow=(x,y,r,color)=>{
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color);g.addColorStop(1,color.startsWith('#')?color.slice(0,7)+'00':color.replace(/,[^,]+\)$/,',0)'));
    c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
  };
  const puff=(i,age,opacity)=>{
    const dx=.078*Math.sin(i*3.71+age*5)+.04*Math.sin(age*10);
    glow(dx*age,-age*.64,.033+age*.115,'rgba(232,241,243,'+opacity*(1-age)+')');
  };
  if(kind==='wax'&&second&&s.out){
    if(s.smoke<2)for(let i=0;i<15;i++){
      const age=(s.smoke-i*.046)/1.3;
      if(age>0&&age<1)puff(i,age,.36);
    }
    return;
  }
  if(kind==='P'&&s.stage==='fill'){
    if(p>.18&&p<.955){
      const h=phosphorusLevel(s,false);
      c.strokeStyle='#87dbffbf';c.lineWidth=.014*(1-p)+.004;
      c.beginPath();c.moveTo(.205,-.236);c.lineTo(.205,.67-h);c.stroke();
    }
    return;
  }
  if(!s.lit&&kind!=='wood')return;
  if(kind==='S'&&p<.13)return;
  const strength=Math.min(1,s.time*3.5,kind==='wax'||kind==='wood'?1:(1-p)*9);
  c.globalAlpha=strength;
  function flame(height,width,colors,phase=0){
    const diffusive=kind==='C2H2'||kind==='C2H4'||s.limited||kind==='wood';
    const flicker=diffusive?1.77:.73;
    const h=height*(1+flicker*(.045*Math.sin(17*t+phase)+.024*Math.sin(37*t+phase)));
    const dx=flicker*(.039*Math.sin(8*t+phase)*h+.03*h*Math.sin(15*t));
    const g=c.createLinearGradient(0,0,0,-h);
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
    c.fillStyle=g;c.beginPath();
    const bend=(diffusive ? .32:.08)*width*Math.sin(14*t+phase);
    c.moveTo(0,.01);c.bezierCurveTo(-width,.01,-width*1.14,-h*.27,-width*.55+bend,-h*.49);
    c.bezierCurveTo(-width*.31+bend,-h*.63,dx-bend,-h*.78,dx,-h);
    c.bezierCurveTo(dx-bend,-h*.81,width*.38+bend,-h*.64,width*.61+bend,-h*.48);
    c.bezierCurveTo(width*1.02,-h*.26,width,-h*.025,0,.01);c.fill();
  }
  if(kind==='P'){
    const smoke=clamp01(p*3.7)*clamp01((.965-p)*2.65);
    c.globalAlpha=clamp01((.54-p)*10)*clamp01(t*4);
    if(p<.54){
      glow(0,-.106,.36,'#ffb643c3');
      for(let i=-1;i<=1;i++){
        c.save();c.translate(i*.049,0);
        flame(.28-Math.abs(i)*.068,.086,['#fffef2','#ffecaa','#ffac49c3','#ff703000'],i);
        c.restore();
      }
    }
    c.globalAlpha=smoke;
    for(let i=0;i<94;i++){
      const age=(i*.373+t*.41)%1;
      const extent=Math.min(1,p*4);
      const x=.274*Math.sin(i*1.723+age*1.8)*extent;
      const y=-(.13+.20*age+.09*Math.sin(i*7.4+t))+.36*Math.sin(i*3.1)*clamp01((p-.25)*3);
      glow(x,Math.max(-.385,Math.min(.284,y)),.115+age*.06,'#eef4ff50');
    }
  }else if(kind==='wood'){
    c.globalAlpha=second?1:clamp01(1-p*1.65);
    glow(0,0,.125,'#ef4e16cd');glow(0,0,.045,'#ffb74aff');
    if(second&&p>.22){
      const size=clamp01((p-.22)*7);
      glow(.035,-.126,.285*size,'#ee78285e');
      flame(.49*size,.117*size,['#ff7426','#ffdb51','#ffc038','#fd681107']);
      flame(.308*size,.071*size,['#ffdc8c','#ffffe0','#ffd345d2'],1);
    }
  }else if(['H2','CO','CH4','EtOH','C2H4','C2H2'].includes(kind)){
    const smoky=s.limited||kind==='C2H4'||kind==='C2H2';
    if(smoky){
      const acetylene=kind==='C2H2';
      const h=acetylene ? .617:kind==='C2H4' ? .523:.48;
      const density=acetylene ? .88:kind==='C2H4' ? .42:.205;
      for(let i=0;i<48;i++){
        const a=t*.91-i*.035;
        if(a<0)continue;
        const age=a%1;
        const x=(.042+.098*age)*Math.sin(i*13.822+age*4)+.097*age*Math.sin(t*4-age*5);
        const y=-h*.67-age*.642;
        glow(x,y,.05+.139*age,'rgba(9,10,14,'+density*(1-age*age)+')');
      }
      glow(0,-.205,h*.68,'#ffb14370');
      flame(h,.145,['#416af0','#ff942b','#ffca25','#ffa30e','#dd610000']);
      flame(h*.78,.104,['#23adff','#ffdb54','#fffecc','#ffe65c99'],1);
      flame(h*.31,.06,['#294189','#665959','#ffdd8f22'],-1);
    }else if(kind==='H2'){
      glow(0,-.14,.255,'#7bd3ff26');
      flame(.406,.078,['#9ae7ffb5','#9cd4ff78','#b8ecfc4d','#abe7ff00']);
      flame(.22,.047,['#225584a8','#70c1ff46','#afeaff00'],2);
    }else if(kind==='CO'){
      glow(0,-.127,.254,'#3471ff52');
      flame(.375,.108,['#57c6ffed','#478affdf','#4571fb99','#4660ff00']);
      flame(.202,.063,['#16305c','#378ef7','#64cdff48']);
    }else if(kind==='EtOH'){
      glow(0,-.15,.297,'#7acaff4b');
      flame(.43,.132,['#70b7ffba','#83d5ffb9','#98d2ff74','#a0e2ff00']);
      flame(.28,.086,['#2d529a','#2385d9bb','#92ddff55']);
      flame(.17,.05,['#364055','#5886b6','#30a9ff11']);
    }else{
      glow(0,-.184,.331,'#498bff55');
      flame(.501,.136,['#356efb','#3493f0b5','#559dff91','#559cff00']);
      const h=.242+.005*Math.sin(t*13);
      c.fillStyle='#153462';c.strokeStyle='#89f3ff';c.lineWidth=.014;
      c.beginPath();c.moveTo(-.076,0);c.lineTo(0,-h);c.lineTo(.076,0);c.fill();c.stroke();
    }
  }else if(kind==='C'){
    const r=(second ? .162:.124)*(1-(second ? .73:.44)*p);
    glow(0,0,r*2.3,second?'#ffcd46ee':'#fa4512bf');
    for(let i=0;i<17;i++){
      const a=i*2.4+t*.07;
      glow(Math.cos(a)*r*.65,Math.sin(a)*r*.53,r*.63,second?'#ffffd5':'#ff4810');
    }
    glow(-.02,0,r*.8,second?'#fffffa':'#ff8a30');
  }else if(kind==='Fe'){
    if(!second){
      c.globalAlpha*=Math.max(0,1-p*2.5);glow(0,0,.097,'#ff5a24');
      return;
    }
    glow(0,0,.24,'#ff9429cc');glow(0,0,.083,'#ffffc5');
    // A glowing droplet lands just before each patch of black residue appears.
    const next=Math.floor(p*9);
    const age=(p*9-next-.56)/.44;
    if(next<8 && age>0){
      const dx=age*.18*Math.cos(next*2.2);
      const dy=(.43+.49*p-.184)*age*age;
      glow(dx,dy,.061,'#ff7b22');
      c.fillStyle='#ffdc8b';c.beginPath();c.arc(dx,dy,.014,0,Math.PI*2);c.fill();
    }
    c.lineCap='round';
    for(let i=0;i<38;i++){
      const age=(t*(1.4+.18*(i%5))+i*.617)%1;
      const a=i*2.4+Math.floor(t*(1.4+.18*(i%5))+i*.617);
      const x=.365*Math.sin(a)*age;
      const y=(.34+.49*p)*age*age-.43*Math.cos(a)*age;
      if(y>.23+.49*p || y<-.40)continue;
      c.strokeStyle=i%3?'#ffc35d':'#fffde2';c.lineWidth=.003+.006*(1-age);
      c.beginPath();c.moveTo(x,y);c.lineTo(x*.92,y-.065*((.68+.98*p)*age-.43*Math.cos(a)));c.stroke();
    }
  }else if(kind==='Mg'||kind==='MgCO2'){
    for(let i=0;i<43;i++){
      const age=(i*.071+t*.67)%1;
      if(age<t*.85)puff(i,age,.37);
    }
    if(p>.09){
      const phase=(t*2.7)%1;
      const x=.081*Math.sin(t*7)*phase, y=(.38+.52*p)*phase*phase;
      c.save();c.translate(x,y);c.rotate(phase*7);
      c.fillStyle='#f0eee3';c.fillRect(-.012,-.006,.026,.013);c.restore();
    }
    glow(0,0,.44,'#ddf3ffe6');glow(0,0,.19,'#ffffff');glow(0,0,.14,'#ffffff');
    c.fillStyle='#fff';c.beginPath();c.arc(0,0,.054+.003*Math.sin(t*10),0,Math.PI*2);c.fill();
  }else if(kind==='S'){
    const a=(second ? .35:.19)*(1-.48*p**3);
    glow(0,-a*.3,a*.80,second?'#6952ffb5':'#61c8ff6b');
    for(let i=-2;i<=2;i++){
      c.save();c.translate(i*.045,0);
      flame(a*(1-.15*Math.abs(i)+.08*Math.sin(t*7+i)),.055,second?['#c4eaff','#4f72ffed','#7756ffcc','#8d54ff00']:['#c2faffb5','#65caff88','#57bfff00'],i);
      c.restore();
    }
  }else if(kind==='Na'){
    if(p<.22)return;
    glow(0,-.135,.45,'#ffbb196f');
    for(let i=-2;i<=2;i++){
      c.save();c.translate(.046*i,0);
      flame(.50-.079*Math.abs(i),.086,['#fffbe7','#ffe330','#ffc215','#ff9a1200'],i);
      c.restore();
    }
  }else if(kind==='wax'){
    const level=second?Math.max(.035,1-p**2):1;
    glow(0,-.11*level,.33*level,'#ffab3066');
    flame(.325*level,.084*Math.sqrt(level),['#538cff','#fff8c5','#ffe079','#ffad29','#ff831633']);
    flame(.15*level,.044*Math.sqrt(level),['#1e4e87','#ffdc75','#ffffff']);
  }
}
})();
