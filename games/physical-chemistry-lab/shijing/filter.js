/* Coarse-salt filtration. Dongguan 2026, chemistry task 6 (dissolution and filtration). */
window.makeFilter = function makeFilter(ctx) {
  const T = THREE;
  const root = new T.Group();
  ctx.root.add(root);
  const targets = [], textures = [], disposable = new Set();
  const V = (x,y,z) => new T.Vector3(x,y,z);
  function mat(color, props = {}) {
    const m = new T.MeshStandardMaterial({color, roughness:.42, ...props});
    disposable.add(m);
    return m;
  }
  const steel = mat(0xb0b9b8,{metalness:.94,roughness:.24});
  const iron = mat(0x252f2b,{metalness:.7,roughness:.32});
  const enamel = mat(0x373f36,{metalness:.38,roughness:.39});
  const paperMat = mat(0xf1ecdd,{roughness:.91,side:T.DoubleSide});
  const wetMat = mat(0xdad2b8,{roughness:.69,side:T.DoubleSide});
  const glass = new T.MeshPhysicalMaterial({color:0xcbe9dc,metalness:0,roughness:.075,transparent:true,opacity:.17,depthWrite:false,side:T.FrontSide,clearcoat:1,envMapIntensity:1.75});
  const rim = new T.MeshPhysicalMaterial({color:0xc9e6de,roughness:.11,metalness:.18,transparent:true,opacity:.43,depthWrite:false,clearcoat:1});
  const clearWater = mat(0x9cc9bd,{transparent:true,opacity:.42,depthWrite:false,roughness:.1,metalness:.16});
  const muddy = mat(0xb59b72,{transparent:true,opacity:.69,depthWrite:false,roughness:.28});
  const earth = mat(0x776347,{roughness:.92});
  const salt = mat(0xefebe0,{roughness:.72});
  const splash = mat(0xadd5c7,{transparent:true,opacity:.76,roughness:.18,metalness:.18});
  
  const amber = mat(0x74401b,{roughness:.23,metalness:.14});
  const rubber = mat(0x393a32,{roughness:.85});

  [glass,rim].forEach(x=>disposable.add(x));
  function group(parent=root,x=0,y=0,z=0) {
    const g = new T.Group(); g.position.set(x,y,z); parent.add(g); return g;
  }
  function mesh(parent,geom,material,x=0,y=0,z=0) {
    const o = new T.Mesh(geom,material); parent.add(o); o.position.set(x,y,z);
    o.castShadow = !material.transparent; o.receiveShadow = true; return o;
  }
  function cyl(p,r1,r2,h,m,x,y,z,n=40) { return mesh(p,new T.CylinderGeometry(r1,r2,h,n),m,x,y,z); }
  function box(p,w,h,d,m,x,y,z) {return mesh(p,new T.BoxGeometry(w,h,d),m,x,y,z);}
  function ring(p,r,thick,m,x,y,z) {
    const o=mesh(p,new T.TorusGeometry(r,thick,8,64),m,x,y,z);
    o.rotation.x=Math.PI/2; return o;
  }
  function lathe(p,points,material) {
    return mesh(p,new T.LatheGeometry(points.map(([x,y])=>new T.Vector2(x,y)),64),material);
  }
  function line(p,a,b,r,m) {
    const d=b.clone().sub(a);
    const o=cyl(p,r,r,d.length(),m,0,0,0,12);
    o.position.copy(a).add(b).multiplyScalar(.5);
    o.quaternion.setFromUnitVectors(V(0,1,0),d.normalize()); return o;
  }
  function decal(p,label,w,h,radius,y,angle=0,inner=false) {
    const c=document.createElement('canvas');c.width=512;c.height=256;
    const g=c.getContext('2d'); g.fillStyle=inner?'#ded4ad':'rgba(0,0,0,0)';g.fillRect(0,0,512,256);
    g.fillStyle=inner?'#333d32':'#f3f1df'; g.textAlign='center';
    g.font='600 62px Arial';g.fillText(label[0],256,115);g.font='36px Arial';g.fillText(label[1],256,176);
    const tex=new T.CanvasTexture(c); textures.push(tex);
    if(T.SRGBColorSpace) tex.colorSpace=T.SRGBColorSpace;
    const m=new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,side:T.FrontSide});disposable.add(m);
    const o=mesh(p,new T.CylinderGeometry(radius,radius,h,44,1,true,angle-w/(2*radius),w/radius),m,0,y,0);
    o.renderOrder=5; return o;
  }
  function beaker(x,z,r,h,label) {
    const g=group(root,x,0,z);
    const o=lathe(g,[[.002,.012],[r*.88,.012],[r*.98,.041],[r,h*.88],[r*1.01,h],[r*.971,h],[r*.956,.05],[.001,.041]],glass);
    o.renderOrder=3;
    // A flared, continuous rolled lip has a single pouring tip on the +X side.
    const lip=[];
    for(let i=0;i<96;i++){
      const angle=i*Math.PI*2/96, flare=Math.pow(Math.max(0,Math.cos(angle)),64);
      lip.push(V(Math.cos(angle)*r*(1+.13*flare),h+.008*flare,Math.sin(angle)*r));
    }
    mesh(g,new T.TubeGeometry(new T.CatmullRomCurve3(lip,true),96,.0042,7,true),rim);
    ring(g,r*.94,.0052,rim,0,.034,0);
    const c=document.createElement('canvas');c.width=384;c.height=640;
    const pen=c.getContext('2d');pen.fillStyle='#f7f4e6';pen.font='600 65px Arial';pen.textAlign='left';
    for(let i=1;i<=9;i++){
      const yy=610-i*62;const major=i%2===0;
      pen.fillRect(12,yy,major?144:76,major?13:9);
      if(major)pen.fillText(String(i*10),170,yy+19);
    }
    const tex=new T.CanvasTexture(c);textures.push(tex);if(T.SRGBColorSpace)tex.colorSpace=T.SRGBColorSpace;
    const ink=new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,side:T.FrontSide});disposable.add(ink);
    const grad=mesh(g,new T.CylinderGeometry(r*1.014,r*1.014,h*.85,56,1,true,.60,.95),ink,0,.51*h,0);grad.renderOrder=5;
    decal(g,[label,'100 mL'],r*1.47,h*.30,r*1.022,h*.49,-.22);
    return g;
  }
  // Intersect a rotating cylindrical vessel with a level free surface. Integrate
  // horizontal slices of its circular footprint to keep the same liquid volume.
  function liquidBody(parent,r,floor,lip,material) {
    const n=40, attrs=new Float32Array((n+1)*4*3), idx=[];
    const geo=new T.BufferGeometry(),coord=[];
    for(let i=0;i<=n;i++){
      const x=-r*Math.cos(Math.PI*i/n),z=Math.sqrt(Math.max(0,r*r-x*x));
      coord.push([x,z]);
      if(i===n)break;
      const j=i*4;
      for(const [a,b,c,d] of [[0,1,5,4],[2,6,7,3],[0,4,6,2],[1,3,7,5]])idx.push(j+a,j+c,j+b,j+a,j+d,j+c);
    }
    geo.setAttribute('position',new T.BufferAttribute(attrs,3));geo.setIndex(idx);
    const volume=mesh(parent,geo,material);volume.renderOrder=2;volume.frustumCulled=false;
    const cap=lip-floor;let before='';
    function meanHeight(level,slope){
      let h=0,area=0;
      for(let i=0;i<n;i++){
        const [xa,za]=coord[i],[xb,zb]=coord[i+1],w=(xb-xa)*(za+zb);
        h+=w*Math.min(cap,Math.max(0,level+(xa+xb)*.5*slope));area+=w;
      }
      return h/area;
    }
    function pouringAngle(amount){
      let lo=0,hi=18;
      for(let i=0;i<12;i++){
        const slope=(lo+hi)*.5;
        if(meanHeight(cap-r*slope,slope)>amount)lo=slope;else hi=slope;
      }
      return Math.atan((lo+hi)*.5);
    }
    function refresh(amount,angle){
      volume.visible=amount>.0004;
      if(!volume.visible)return;
      const key=Math.round(amount*10000)+'/'+Math.round(angle*3200);
      if(before===key)return;before=key;
      const slope=Math.tan(angle);let lo=-r*slope,hi=cap+r*slope;
      for(let i=0;i<13;i++){const mid=(lo+hi)*.5;if(meanHeight(mid,slope)<amount)lo=mid;else hi=mid;}
      const level=(lo+hi)*.5;
      for(let i=0;i<=n;i++){
        const [x,z]=coord[i],top=floor+Math.min(cap,Math.max(0,level+slope*x));
        attrs.set([x,top,z,x,top,-z,x,floor,z,x,floor,-z],i*12);
      }
      geo.attributes.position.needsUpdate=true;geo.computeVertexNormals();
    }
    return {refresh,pouringAngle};
  }
  // The stand deck covers the receiver's entire setup and adjustment envelope.
  const standTop=.1125;
  const base=group(root,.56,0,-.06);
  const deck=box(base,1.22,.095,1.05,enamel,.05,standTop-.0475,.165);
  deck.name='filtration-stand-deck';
  for(const x of [-.48,.58]) for(const z of [-.275,.605]) cyl(base,.054,.062,.031,rubber,x,.0155,z);
  const px=.35,pz=-.20;
  cyl(base,.075,.085,.12,steel,px,.17,pz);
  cyl(base,.025,.027,1.88,steel,px,1.13,pz);
  const standX=.45,standZ=.06;
  line(root,V(.91,1.24,-.26),V(standX+.27,1.24,standZ),.023,steel);
  ring(root,.256,.017,iron,standX,1.24,standZ);
  box(root,.16,.137,.16,iron,.91,1.24,-.26);
  line(root,V(.92,1.24,-.20),V(1.01,1.24,-.06),.021,steel);
  line(root,V(.94,1.24,-.03),V(1.07,1.24,-.10),.018,iron);
  const funnel=group(root,standX,1.00,standZ);
  const stemEnd=-.50,stemRadius=.023;
  const funnelWall=lathe(funnel,[[stemRadius,stemEnd],[stemRadius,-.01],[.374,.392],[.365,.404],[.015,.008],[.015,stemEnd]],glass);
  // A bevel at the bottom carries the stream toward the inner wall of the receiver.
  const fp=funnelWall.geometry.attributes.position;
  for(let j=0;j<fp.count;j++)if(fp.getY(j)<-.49)fp.setY(j,stemEnd+fp.getX(j)*.68);
  fp.needsUpdate=true;funnelWall.geometry.computeVertexNormals();funnelWall.renderOrder=3;
  ring(funnel,.372,.011,rim,0,.397,0);
  const bevel=Array.from({length:40},(_,i)=>{
    const a=i*Math.PI/20,x=.020*Math.cos(a);
    return V(x,stemEnd+x*.68,.020*Math.sin(a));
  });
  mesh(funnel,new T.TubeGeometry(new T.CatmullRomCurve3(bevel,true),48,.0022,6,true),rim);
  const stemY=1+stemEnd-stemRadius*.68;
  const innerR=localY=>.252*(.956+(.971-.956)*Math.max(0,Math.min(1,(localY-.05)/(.63-.05))));
  const receiverY=standTop-.012+.00035;
  const wallOffset=innerR(stemY-receiverY)-stemRadius;
  // Ruler readout is rounded to a whole millimetre. The end stop is evaluated
  // from the actual vessel profile, so all interaction paths share one limit.
  const travelMM=Math.round(wallOffset*100);

  const src=beaker(-.71,.12,.268,.61,'NaCl');
  const dest=beaker(.46,.38,.252,.63,'FILTRATE');
  dest.position.y=receiverY;dest.name='filtration-receiver';
  const measure=beaker(-1.29,-.27,.242,.56,'H₂O');
  const reservoir=liquidBody(measure,.23,.043,.556,clearWater);
  const sourceWater=liquidBody(src,.253,.044,.603,muddy);
  const destWater=cyl(dest,.236,.233,1,clearWater,0,0,0);destWater.renderOrder=2;
  const meniscus=ring(dest,.236,.005,rim,0,.15,0);
  const bottle=group(root,-1.64,0,.10);
  lathe(bottle,[[.001,0],[.175,.012],[.19,.05],[.19,.48],[.168,.535],[.09,.59],[.09,.69],[.001,.69]],amber);
  cyl(bottle,.105,.105,.103,rubber,0,.702,0);
  for(let i=0;i<7;i++)ring(bottle,.105,.003,iron,0,.66+.013*i,0);
  decal(bottle,['粗盐','SODIUM CHLORIDE'],.49,.25,.192,.29,.4,true);
  const spoon=group(root,-1.18,.048,.56);
  line(spoon,V(-.23,0,0),V(.29,0,-.08),.013,steel);
  const bowl=mesh(spoon,new T.SphereGeometry(.077,18,12),steel,-.24,0,0);bowl.scale.set(1.32,.20,.75);
  // Small visible irregular crystals and insoluble grains.
  const saltPile=group(src,0,.058,0), sediment=group(src,0,.064,0), retained=group(funnel,0,.12,0);
  let seed=52;function rand(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;}
  function grains(parent,num,startRadius,material,s,cone=false) {
    const geo=new T.IcosahedronGeometry(1,0);
    const field=new T.InstancedMesh(geo,material,num); parent.add(field);
    const dummy=new T.Object3D();
    for(let i=0;i<num;i++){
      const r=Math.sqrt(rand())*startRadius,phi=rand()*6.283;
      dummy.position.set(r*Math.sin(phi),cone?r*1.10-.10:rand()*.016,r*Math.cos(phi));
      dummy.rotation.set(rand()*4,rand()*4,rand()*4);
      const a=s*(.55+rand()*.8);dummy.scale.set(a,a*(.53+.6*rand()),a*.84);dummy.updateMatrix();field.setMatrixAt(i,dummy.matrix);
    }
    field.instanceMatrix.needsUpdate=true;field.castShadow=true;
  }
  grains(saltPile,90,.17,salt,.014);grains(sediment,40,.17,earth,.008);grains(retained,72,.17,earth,.010,true);
  const paper=group(root,1.20,.017,.46);
  const paperStages = [0,1,2].map((st)=>{
    const angle=[Math.PI*2,Math.PI,Math.PI/2][st];
    const o=mesh(paper,new T.CircleGeometry(.303,48,st===0?0:-Math.PI/4,angle),paperMat);
    o.rotation.x=-Math.PI/2; return o;
  });
  const conePaper=lathe(paper,[[.003,.012],[.337,.376]],paperMat);conePaper.renderOrder=4;
  // Extra paper leaves occupy only the folded half of the filter. Slender ridges,
  // staggered lips and the unequal paper thickness remain readable in close-up.
  const creaseAngle=1.465;
  const leaf=mat(0xcfc4a7,{roughness:.9,side:T.DoubleSide});
  const creaseInk=mat(0xa99b7c,{roughness:.92});
  const leafEdge=mat(0xf4ead1,{roughness:.83});
  const ridges=group(paper);
  for(let layer=0;layer<2;layer++){
    const y=.368-.010*layer, radius=.003+.334*(y-.012)/.364-.004*(layer+1);
    const arc=Math.PI-.12*layer, start=Math.PI/2-creaseAngle-arc/2;
    const body=new T.LatheGeometry([new T.Vector2(.002,.014),new T.Vector2(radius,y)],44,start,arc);
    const layerMesh=mesh(ridges,body,leaf);layerMesh.name='filter-paper-inner-layer';
    const pts=[];
    for(let j=0;j<=44;j++){
      const a=start+arc*j/44;
      pts.push(V(radius*Math.sin(a),y,radius*Math.cos(a)));
    }
    mesh(ridges,new T.TubeGeometry(new T.CatmullRomCurve3(pts),44,.0024,6,false),leafEdge);
  }
  for(const a of [creaseAngle-.21,creaseAngle,creaseAngle+.21]){
    const x=Math.cos(a),z=Math.sin(a);
    line(ridges,V(.005*x,.021,.005*z),V(.314*x,.367,.314*z),.0032,creaseInk);
    line(ridges,V(.006*x,.022,.006*z),V(.318*x,.37,.318*z),.0014,leafEdge);
  }
  const rod=group(root);
  const glassRod=mesh(rod,new T.CylinderGeometry(.015,.015,1,18),rim);glassRod.renderOrder=4;
  const rodStripe=mat(0xeaf9ed,{roughness:.18,metalness:.10,transparent:true,opacity:.72,depthWrite:false});
  const stripe=line(rod,V(.010,-.494,.009),V(.010,.494,.009),.0028,rodStripe);
  stripe.renderOrder=5;
  const rodEnd=mesh(rod,new T.SphereGeometry(.015,16,10),rim,0,-.5,0);
  rodEnd.name='filter-rod-rounded-tip';rodEnd.renderOrder=5;
  const endGlint=mesh(rod,new T.SphereGeometry(.0043,10,6),rodStripe,.010,-.506,.008);
  endGlint.renderOrder=6;
  function setRod(a,b){
    const d=b.clone().sub(a);
    rod.position.copy(a).add(b).multiplyScalar(.5);rod.scale.y=d.length();
    rod.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());
  }
  const jet=mesh(root,new T.CylinderGeometry(.012,.009,1,12),muddy);
  const waterJet=mesh(root,new T.CylinderGeometry(.010,.007,1,12),splash);
  const spoutSource=V(.268*1.13,.618,0), spoutMeas=V(.242*1.13,.568,0);
  const rodEndY=1.168;
  const filterRadius=.003+(.337-.003)*(rodEndY-1.002-.012)/(.376-.012);
  const wallNormalX=1/Math.sqrt(1+((.337-.003)/(.376-.012))**2);
  const rodContactR=filterRadius-.008-.015/wallNormalX;
  const rodFoot=V(standX+rodContactR*Math.cos(creaseAngle),rodEndY,standZ+rodContactR*Math.sin(creaseAngle));
  const guide=V(.14,1.70,.18), rodTop=guide.clone().addScaledVector(guide.clone().sub(rodFoot),.20);
  function poseVessel(g,home,spout,contact,angle,factor){
    const a=-angle*factor,cs=Math.cos(a),sn=Math.sin(a);
    const placed=V(contact.x-spout.x*cs+spout.y*sn,contact.y-spout.x*sn-spout.y*cs,contact.z);
    g.position.copy(home).lerp(placed,factor);g.rotation.z=a;
    return V(g.position.x+spout.x*cs-spout.y*sn,g.position.y+spout.x*sn+spout.y*cs,g.position.z);
  }
  const droplets=Array.from({length:5},()=>{const d=mesh(root,new T.SphereGeometry(.009,12,8),splash);d.scale.set(.8,2.15,1);d.name='filtration-wall-drop';return d;});
  const pool=cyl(funnel,.001,.001,.01,muddy,0,.10,0);
  // Funnel liquid is a shallow horizontal surface whose radius follows the cone.
  const funnelSurface=mesh(funnel,new T.CircleGeometry(1,44),muddy);funnelSurface.rotation.x=-Math.PI/2;funnelSurface.renderOrder=5;
  const trash=group(root,1.84,0,-.51);trash.name='filtration-dry-waste';
  lathe(trash,[[.001,.005],[.19,.007],[.225,.39],[.215,.39],[.182,.028],[.001,.027]],enamel);
  ring(trash,.222,.01,iron,0,.39,0);decal(trash,['废物','WASTE'],.32,.18,.22,.21,.3,true);
  const wasteLiquid=group(root,1.43,0,.05);wasteLiquid.name='filtration-waste-liquid';
  lathe(wasteLiquid,[[.001,.006],[.172,.006],[.188,.042],[.19,.49],[.18,.49],[.166,.043],[.001,.043]],glass).renderOrder=3;
  ring(wasteLiquid,.186,.009,rim,0,.488,0);
  decal(wasteLiquid,['废液','LIQUID WASTE'],.33,.18,.192,.258,.25,true);
  const wasteLayer=cyl(wasteLiquid,.176,.172,1,muddy,0,.06,0);wasteLayer.renderOrder=2;
  const tweezers=group(root,1.24,.033,.78);
  for(const side of [-1,1]){
    line(tweezers,V(-.18,0,side*.009),V(.06,.004,side*.029),.009,steel);
    line(tweezers,V(.06,.004,side*.029),V(.20,0,side*.007),.007,steel);
  }
  const paperRest = V(1.54,.022,.75);
  const paperSeat = V(standX,1.002,standZ);
  const names=['清点与溶解','折叠滤纸','润湿滤纸','安装过滤装置','过滤粗盐水','清理实验台'];
  let s;
  function reset() {
    s={phase:0,sub:0,water:0,filtrate:0,held:0,flow:0,pouring:false,fold:0,paperWet:false,aligned:false,rodReady:false,particle:0,stir:0,tilt:0,errors:0,loss:0,peak:0,done:false,drainAt:0,wait:0,filtrationDone:false,uiT:0,stirClock:0,saltAdded:false,saltScale:1,offset:0,offsetEdited:false,removed:0,wasteH:0,removedDone:false,waterAnim:-1,wasteAnim:-1,waterWaste:0};
    drawUI(); update(0,0);
  }
  function entry(id,label,primary=false){return {id,label,primary};}
  function drawUI(){
    const p=s.phase,steps=s.done?6:p+1,A=[],controls=[];
    let instruction='';
    if(p===0){
      instruction=['核对烧杯、漏斗、玻璃棒、滤纸、铁架台，以及粗盐和蒸馏水。','用药匙取少量粗盐，放进洁净烧杯。','用小烧杯粗略量取约 20 mL 蒸馏水，再加入粗盐。','用玻璃棒轻轻搅拌至粗盐不再溶解，留下的细砂需要过滤。'][s.sub];
      A.push([entry('inspect','清点实验用品',true),entry('salt','取少量粗盐',true),entry('water','加入约 20 mL 水',true),entry('stir',s.stir>0?'正在搅拌…':'搅拌溶解',true)][s.sub]);
    }else if(p===1){
      instruction=['将圆形滤纸对折一次。','沿直径再次对折，形成四分之一圆。','从一层和三层滤纸之间展开，形成锥形。'][s.fold];
      A.push(entry(s.fold<2?'fold':'open',s.fold===0?'第一次对折':s.fold===1?'第二次对折':'展开成锥形',true));
    }else if(p===2){
      instruction=s.sub===0?'把锥形滤纸装入漏斗，纸边略低于漏斗口。':'用少量水润湿，使滤纸紧贴内壁、排出夹层气泡。';
      A.push(entry(s.sub===0?'seat':'wet',s.sub===0?'装入滤纸':'润湿并贴合',true));
    }else if(p===3){
      instruction=s.sub===0?'左右移动烧杯，让漏斗管口轻靠内壁。可使用滑块调整，也可选择辅助对齐。':'让玻璃棒末端轻靠三层滤纸的一侧。';
      if(s.sub===0){
        controls.push({id:'offset',label:'烧杯横移',min:0,max:travelMM,step:1,value:s.offset,unit:'mm'});
        A.push(entry('align','核对管口位置',true),entry('assist','辅助对齐'),entry('center','测试居中位置'));
      }else A.push(entry('rod','玻璃棒靠三层侧',true),entry('thin','靠在单层侧'));
    }else if(p===4){
      instruction=s.filtrationDone?'滤液已有足够样品，细砂留在滤纸上，溶解的盐随水通过。':'沿玻璃棒慢慢倾倒。调节流量，使液面低于滤纸边缘。';
      if(s.filtrationDone) A.push(entry('observe','比较滤液和滤渣',true));
      else {
        A.push(entry('pour',s.pouring?'暂停倾倒':'开始倾倒',true));
        controls.push({id:'rate',label:'倾倒流量',min:1,max:5,step:1,value:s.flow||2,unit:'档'});
      }
    }else{
      instruction=s.done?'粗盐中的难溶性杂质已分离，台面已经整理。':['将剩余粗盐水和滤液倒入废液缸。','用镊子取出滤纸与滤渣，放入废物缸。','洗涤使用过的仪器，将其归位并擦净台面。'][s.sub];
      if(!s.done)A.push([entry('waste','处理废液',true),entry('paperWaste','回收滤纸与滤渣',true),entry('clean','清洗并整理',true)][s.sub]);
      else A.push(entry('again','重新实验',true));
    }
    ctx.ui({title:names[Math.min(5,p)],step:steps,total:6,instruction,actions:A,controls,
      observation:p===3?'filter-tip':null,
      readout:p===3?{kind:'filter-tip',value:s.offset/travelMM}:null,
      metrics:[{label:'滤纸',value:s.done?'已回收':s.paperWet?'已润湿':s.fold===3?'锥形':'干燥'},{label:'滤液',value:s.filtrate.toFixed(1)+' mL'}]});
    targets.length=0;
    let focus=p===0?[bottle,spoon,measure,rod][s.sub]:p===1?paper:p===2?paper:p===3?(s.sub===0?dest:rod):p===4?src:trash;
    if(A[0]&&focus)focus.traverse(o=>{if(o.isMesh||o.isInstancedMesh){o.userData.action=A[0].id; targets.push(o);}});
  }
  function toPhase(i){s.phase=i;s.sub=0;drawUI();}
  function act(id,value) {
    if(id==='again'){reset();return;}
    if(id==='rate'&&s.phase===4){s.flow=Math.max(1,Math.min(5,+value||2));return;}
    if(id==='offset'&&s.phase===3&&s.sub===0){
      const raw=Number(value)||0,next=Math.max(0,Math.min(travelMM,Math.round(raw)));
      if(next===s.offset&&s.offsetEdited)return;
      s.offset=next;s.offsetEdited=true;
      if(next===travelMM)ctx.toast('漏斗管口已轻触烧杯左内壁，继续推移会被挡住。');
      drawUI();
      return;
    }
    if(s.done)return;
    if(s.phase===0){
      if(['inspect','salt','water','stir'][s.sub]!==id)return;
      if(id==='salt')s.saltAdded=true;
      if(id==='water'){s.water=20;s.waterAnim=0;}
      if(id==='stir'){if(s.stir===0){s.stir=1.65;s.stirClock=0;drawUI();}return;}
      s.sub++;drawUI();
    }else if(s.phase===1){
      if(id==='fold'&&s.fold<2){s.fold++;drawUI();}
      else if(id==='open'&&s.fold===2){s.fold=3;toPhase(2);}
    }else if(s.phase===2){
      if(id==='seat'&&s.sub===0){s.sub++;drawUI();}
      else if(id==='wet'&&s.sub===1){s.paperWet=true;toPhase(3);}
    }else if(s.phase===3){
      if(id==='center'&&s.sub===0){s.offset=0;s.offsetEdited=true;s.errors++;drawUI();ctx.toast('漏斗管口悬在杯中央，滤液容易飞溅。请移动烧杯，让管口贴壁。');return;}
      if(id==='thin'&&s.sub===1){s.errors++;ctx.toast('单层滤纸容易被玻璃棒戳破。请将末端移到三层一侧。');return;}
      if(id==='assist'&&s.sub===0){s.offset=travelMM;s.offsetEdited=true;id='align';}
      if(id==='align'&&s.sub===0){
        if(s.offset<travelMM){
          s.errors++;ctx.toast('管口和杯壁之间还有空隙。向右移动烧杯，直到管口贴住左侧内壁。');
          drawUI();return;
        }
        s.offset=travelMM;s.aligned=true;s.sub++;drawUI();
      }
      else if(id==='rod'&&s.sub===1){s.rodReady=true;s.flow=2;toPhase(4);}
    }else if(s.phase===4){
      if(id==='pour'&&!s.filtrationDone){s.pouring=!s.pouring;drawUI();}
      else if(id==='observe'&&s.filtrationDone){ctx.toast('滤纸上是泥沙等难溶性杂质；滤液澄清，仍含有食盐。');toPhase(5);}
    }else if(s.phase===5){
      if(['waste','paperWaste','clean'][s.sub]!==id)return;
      if(id==='paperWaste'){s.removed=.0001;}
      if(id==='waste'){s.wasteAnim=0;s.waterWaste=s.water;s.wasteH=.26;s.filtrate=0;s.water=0;s.held=0;}
      if(id==='clean'){
        s.done=true;drawUI();ctx.complete('粗盐水过滤完成：难溶性杂质留在滤纸上，氯化钠仍溶解在滤液中。');return;
      }
      s.sub++;drawUI();
    }
  }
  function animateStream(object,a,b,width) {
    const d=b.clone().sub(a);
    object.position.copy(a).add(b).multiplyScalar(.5);
    object.scale.set(width,d.length(),width);
    object.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());
  }
  function update(dt,t) {
    dt=Math.min(Math.max(0,dt),.09);
    const ease=dt===0?1:1-Math.exp(-7*dt);
    if(s.stir>0){
      s.stir=Math.max(0,s.stir-dt);s.stirClock+=dt;s.saltScale=Math.max(.001,s.stir/1.65);
      if(s.stir===0){s.saltScale=.001;toPhase(1);}
    }
    const p=s.phase,draining=p===4&&!s.filtrationDone;
    const pouring=draining&&s.pouring&&s.water>.02;
    if(draining){
      const input=pouring&&s.tilt>.90?Math.min(s.water,dt*(.64+s.flow*.63)):0;
      s.water-=input;s.held+=input;
      const filtered=Math.min(s.held,dt*1.68);
      s.held-=filtered;s.filtrate+=filtered;s.particle+=filtered;
      if(s.held>5.5){
        s.held=5.5;s.pouring=false;s.errors++;
        ctx.toast('液面接近纸边，已扶正烧杯。待液面下降后，以较小流量继续。');
        drawUI();
      }
      if((s.filtrate>=6&&s.held<.06)||(s.filtrate>=10)){
        s.filtrationDone=true;s.pouring=false;
        drawUI();
      }
      if(s.water<.02)s.pouring=false;
      s.uiT+=dt;
      if(s.uiT>=.48){s.uiT=0;drawUI();}
    }else if(s.held>0&&p===5&&s.sub===0){
      const d=Math.min(s.held,1.68*dt);s.held-=d;s.filtrate+=d;
    }
    s.tilt+=((pouring?1:0)-s.tilt)*ease;
    if(!Number.isFinite(s.tilt))s.tilt=0;
    const clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
    if(s.waterAnim>=0)s.waterAnim=Math.min(1.75,s.waterAnim+dt);
    if(s.wasteAnim>=0)s.wasteAnim=Math.min(1.9,s.wasteAnim+dt);
    const add=s.waterAnim>=0?smooth((s.waterAnim-.40)/.78):0;
    const measuredTilt=s.waterAnim<0?0:smooth(s.waterAnim/.42)*(1-smooth((s.waterAnim-1.16)/.57));
    const measureAmount=.104*(1-add);
    const measAngle=measuredTilt>.002?reservoir.pouringAngle(Math.max(.007,measureAmount)):.95;
    const measLip=poseVessel(measure,V(-1.29,0,-.27),spoutMeas,V(-.73,.76,.12),measAngle,measuredTilt);
    reservoir.refresh(measureAmount,measAngle*measuredTilt);
    const discarded=s.wasteAnim<0?0:smooth((s.wasteAnim-.55)/.72);
    const wastePose=s.wasteAnim<0?0:smooth(s.wasteAnim/.56)*(1-smooth((s.wasteAnim-1.25)/.64));
    const sourceAmount=.108*((s.wasteAnim<0?s.water:s.waterWaste*(1-discarded))/20)*add;
    const sourceFactor=Math.max(s.tilt,wastePose);
    const sourceAngle=sourceFactor>.002?sourceWater.pouringAngle(Math.max(.005,sourceAmount)):1;
    const sourceTarget=wastePose>.001?V(wasteLiquid.position.x,.64,wasteLiquid.position.z):guide;
    const srcLip=poseVessel(src,V(-.71,0,.12),spoutSource,sourceTarget,sourceAngle,sourceFactor);
    sourceWater.refresh(sourceAmount,sourceAngle*sourceFactor);
    waterJet.visible=(s.waterAnim>.40&&s.waterAnim<1.16)||(s.wasteAnim>.55&&s.wasteAnim<1.25);
    if(waterJet.visible){
      const disc=s.wasteAnim>=0;
      animateStream(waterJet,disc?srcLip:measLip,disc?V(wasteLiquid.position.x,.13+.15*discarded,wasteLiquid.position.z):V(-.73,.055+sourceAmount,.12),.88);
    }
    const placing=(p>=3&&!s.done);
    const offset=placing?wallOffset*Math.min(1,Math.max(0,s.offset/travelMM)):0;
    dest.position.x+=((standX+offset)-dest.position.x)*ease;
    dest.position.z+=((placing?standZ:.26)-dest.position.z)*ease;
    wasteLayer.visible=s.wasteH>.01;
    const wasteHeight=wasteLayer.scale.y+((s.wasteH||.001)-wasteLayer.scale.y)*ease;
    wasteLayer.scale.y=wasteHeight;wasteLayer.position.y=.035+wasteHeight/2;
    if(s.removed>0){s.removed=Math.min(1.40,s.removed+dt);s.removedDone=s.removed>=1.18;}
    const tweezerRest=V(1.24,.033,.78);
    if(s.removed>0&&s.removed<1.18){
      const a=Math.min(1,s.removed/.36),b=Math.max(0,Math.min(1,(s.removed-.36)/.77));
      const pickup=V(standX-.16,1.35,standZ);
      const release=V(trash.position.x-.15,.56,trash.position.z);
      tweezers.position.copy(tweezerRest).lerp(pickup,a).lerp(release,b);
      tweezers.position.y+=.37*Math.sin(b*Math.PI);
    }else tweezers.position.lerp(tweezerRest,ease);
    bottle.visible=true;spoon.visible=true;
    saltPile.visible=s.saltAdded&&s.saltScale>.01&&!s.done;
    saltPile.scale.y=s.saltScale; saltPile.scale.x=saltPile.scale.z=.4+.6*s.saltScale;
    sediment.visible=s.saltAdded&&!s.done&&!(p===5&&s.sub>0);
    const dh=.112*(s.filtrate/20);
    destWater.visible=meniscus.visible=dh>.002;
    destWater.scale.y=dh;destWater.position.y=.041+dh/2;
    meniscus.position.y=.041+dh;
    paperStages.forEach((o,i)=>o.visible=i===s.fold&&s.fold<3);
    conePaper.visible=ridges.visible=s.fold===3;
    paper.visible=!s.removedDone&&(!s.done||s.removed>0);
    const seated=s.paperWet||p===2&&s.sub===1;
    const pos=seated?paperSeat:paperRest;
    paper.position.lerp(pos,ease);
    if(s.removed>.36){
      const b=Math.min(1,(s.removed-.36)/.77);
      paper.position.copy(paperSeat).lerp(V(trash.position.x,.22,trash.position.z),b);
      paper.position.y+=.37*Math.sin(b*Math.PI);
      paper.scale.setScalar(1-.58*b);
    }else paper.scale.setScalar(1);
    conePaper.material=s.paperWet?wetMat:paperMat;
    retained.visible=s.particle>.05&&paper.visible&&s.removed<.38;
    retained.scale.setScalar(Math.min(1,.40+.06*s.particle));
    if(s.stir>0){
      const a=s.stirClock*10;
      setRod(V(-.71+.072*Math.cos(a),.11,.12+.072*Math.sin(a)),V(-.50+.04*Math.cos(a),1.13,.12+.04*Math.sin(a)));
    }else if(s.rodReady&&p<=4){
      setRod(rodFoot,rodTop);
    }else{
      setRod(V(-.5,.019,.86),V(.57,.019,.77));
    }
    jet.visible=pouring&&s.tilt>.90;
    if(jet.visible)animateStream(jet,srcLip,rodFoot,.45+s.flow*.21);
    const dripping=(draining&&s.filtrate>.07&&(s.pouring||s.held>.01))||(p===5&&s.held>.01);
    for(let i=0;i<droplets.length;i++){
      const drop=droplets[i],frac=(t*2.13+i*.23)%1;
      drop.visible=dripping&&frac>.03;
      const liquidSurface=dest.position.y+.041+dh;
      const dropY=stemY-(stemY-liquidSurface)*frac;
      const wall=dest.position.x-innerR(dropY-dest.position.y);
      drop.position.set(wall+.006,dropY,dest.position.z);
    }
    pool.visible=false;funnelSurface.visible=draining&&(s.held>.07||jet.visible);
    const liquidH=Math.min(.356,.045+.30*Math.cbrt(s.held/5.5));
    funnelSurface.position.y=liquidH;funnelSurface.scale.setScalar(liquidH*.86);
  }
  function dispose(){
    root.traverse(o=>{if(o.geometry)o.geometry.dispose();});
    disposable.forEach(m=>m.dispose());textures.forEach(tex=>tex.dispose());root.removeFromParent();
  }
  reset();
  return {update,act,reset,dispose,targets};
};
