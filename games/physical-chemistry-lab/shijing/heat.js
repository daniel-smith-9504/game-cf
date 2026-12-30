/* The sequence follows the observation and 0.5 min sampling activity in
   the Grade 8 physics textbook, figures 3.3-2 and 3.3-3. */
window.makeHeat = function makeHeat(ctx) {
  const T = window.THREE, group = new T.Group();
  ctx.root.add(group);
  const resources = new Set(), targets = [];
  let dead = false;
  function own(o) { resources.add(o); return o; }
  const metal = (color, roughness = .28, metalness = .85) =>
    own(new T.MeshStandardMaterial({color, metalness, roughness}));
  const clear = (color, opacity, roughness = .12) => own(new T.MeshPhysicalMaterial({
    color, opacity, transparent:true, roughness, metalness:.12, clearcoat:1,
    clearcoatRoughness:.09, depthWrite:false, side:T.DoubleSide, envMapIntensity:1.5
  }));
  const chrome=metal(0xc4ced0,.19), black=metal(0x293237,.48,.61),
    brass=metal(0xbba16a,.33), ceramic=metal(0xb1aaa0,.81,.05),
    glass=clear(0xc8e6e8,.23), rim=clear(0xe3fbfa,.66),
    water=clear(0x9ccdd3,.47,.09), spirit=clear(0xc6c4a2,.40);
  function mesh(geo,mat,x=0,y=0,z=0,parent=group) {
    own(geo);
    const o = new T.Mesh(geo,mat); parent.add(o);o.position.set(x,y,z);
    o.castShadow=!mat.transparent;o.receiveShadow=!mat.transparent;
    return o;
  }
  function cyl(top,bottom,h,m,x,y,z,p=group,n=48,open=false) {
    return mesh(new T.CylinderGeometry(top,bottom,h,n,1,open),m,x,y,z,p);
  }
  function ell(rx,ry,rz,m,x,y,z,p=group) {
    const o=mesh(new T.SphereGeometry(1,24,16),m,x,y,z,p);o.scale.set(rx,ry,rz);return o;
  }
  function ring(radius,tube,m,x,y,z,p=group){
    const o=mesh(new T.TorusGeometry(radius,tube,8,72),m,x,y,z,p);o.rotation.x=Math.PI/2;return o;
  }
  function rod(a,b,r,m,p=group){
    const d=new T.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
    const o=cyl(r,r,d.length(),m,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,p,16);
    o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return o;
  }
  function lathe(profile,m,x,y,z,p=group){
    return mesh(new T.LatheGeometry(profile.map(v=>new T.Vector2(...v)),72),m,x,y,z,p);
  }
  function canvasTexture(w,h,paint) {
    const c=document.createElement("canvas");c.width=w;c.height=h;paint(c.getContext("2d"),w,h);
    const t=own(new T.CanvasTexture(c)); if(T.SRGBColorSpace)t.colorSpace=T.SRGBColorSpace;return t;
  }
  function plate(w,h,d,m,x,y,z,rad=.07) {
    const s=new T.Shape();let a=-w/2,b=-d/2;
    s.moveTo(a+rad,b);s.lineTo(-a-rad,b);s.quadraticCurveTo(-a,b,-a,b+rad);
    s.lineTo(-a,-b-rad);s.quadraticCurveTo(-a,-b,-a-rad,-b);
    s.lineTo(a+rad,-b);s.quadraticCurveTo(a,-b,a,-b-rad);s.lineTo(a,b+rad);s.quadraticCurveTo(a,b,a+rad,b);
    const o=mesh(new T.ExtrudeGeometry(s,{depth:h,bevelEnabled:true,bevelThickness:.009,bevelSize:.009,bevelSegments:2}), m,x,y,z);
    o.rotation.x=-Math.PI/2;return o;
  }
  function assembly(x=0,y=0,z=0){const g=new T.Group();g.position.set(x,y,z);group.add(g);return g;}
  function mark(o,id,label){o.userData.action=id;o.userData.label=label;targets.push(o);}

  // A cast-iron base, screw bosses, ring clamp and thermometer clamp.
  const base=plate(1.38,.051,.93,black,-.14,.022,-.065);
  for(const x of [-.70,.43])for(const z of [-.43,.30])cyl(.055,.06,.036,black,x,.018,z);
  const px=-.55,pz=-.30,bx=.08,bz=.07,deck=.79;
  cyl(.111,.137,.078,black,px,.106,pz);cyl(.055,.061,.031,brass,px,.153,pz);
  rod([px,.15,pz],[px,2.03,pz],.029,chrome);
  ell(.03,.013,.03,chrome,px,2.03,pz);
  function clamp(y,end,offset=0) {
    cyl(.066,.066,.113,black,px,y,pz);
    rod([px-.10,y,pz+.02],[px+.07,y,pz-.012],.019,chrome);
    rod([px-.098,y-.038,pz+.02],[px-.098,y+.038,pz+.02],.013,black);
    rod([px,y,pz],[end[0],end[1],end[2]],.019,chrome);
    cyl(.043,.043,.06,brass,px+.035,y+.004,pz+.016);
  }
  clamp(deck-.04,[bx-.30,deck-.04,bz]);ring(.38,.021,black,bx,deck-.04,bz);
  // The square woven gauze and central ceramic pad are visually distinct.
  const gauzeMap=canvasTexture(256,256,(p,w,h)=>{
    p.clearRect(0,0,w,h);p.strokeStyle="#899395";p.lineWidth=1.8;
    p.beginPath();for(let v=0;v<256;v+=7){p.moveTo(v,0);p.lineTo(v,256);p.moveTo(0,v);p.lineTo(256,v);}p.stroke();
  });
  const gauzeMat=own(new T.MeshStandardMaterial({map:gauzeMap,transparent:true,alphaTest:.30,side:T.DoubleSide,metalness:.72,roughness:.45}));
  const gauze=mesh(new T.PlaneGeometry(.81,.81),gauzeMat,bx,deck-.018,bz);
  gauze.rotation.x=-Math.PI/2;gauze.rotation.z=.12;
  cyl(.26,.26,.015,ceramic,bx,deck-.008,bz);

  const lamp=assembly(bx,.076,bz);
  lathe([[.001,0],[.141,0],[.165,.008],[.185,.03],[.205,.116],[.202,.16],[.185,.20],[.13,.25],[.082,.267],[.079,.294],[.072,.299]],glass,0,0,0,lamp);
  lathe([[.002,.01],[.141,.01],[.182,.04],[.195,.115],[.19,.159],[.001,.159]],spirit,0,0,0,lamp);
  ring(.165,.008,rim,0,.011,0,lamp);ring(.191,.0035,rim,0,.159,0,lamp);
  cyl(.063,.073,.034,brass,0,.294,0,lamp);
  cyl(.043,.054,.045,ceramic,0,.330,0,lamp);
  cyl(.017,.021,.032,black,0,.361,0,lamp,16);
  // Short strand of wick visible through reservoir glass.
  rod([.013,.30,0],[-.026,.035,.03],.009,ceramic,lamp);
  const cap=assembly(bx,.076,bz);
  lathe([[.076,0],[.082,.015],[.074,.130],[.05,.174],[.008,.177]],metal(0x8a7350,.5,.55),0,.27,0,cap);
  ring(.079,.006,brass,0,.28,0,cap);
  mark(cap,"cap","灯帽");
  const flameGroup=assembly(bx,.456,bz);
  let flameGeo=own(new T.LatheGeometry([[.002,0],[.034,.025],[.054,.082],[.045,.15],[.028,.205],[.009,.27],[.001,.30]].map(v=>new T.Vector2(...v)),40));
  function flame(color,opacity,s,tall,y){
    const mat=own(new T.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false,blending:T.AdditiveBlending}));
    const o=new T.Mesh(flameGeo,mat);flameGroup.add(o);o.scale.set(s,tall,s);o.position.y=y;o.renderOrder=5;return o;
  }
  flame(0xff7c28,.68,1,1,0);flame(0xffec7a,.75,.62,.71,.01);flame(0x517fff,.90,.73,.32,-.003);
  const fireLight=new T.PointLight(0xffa24b,.65,2,1.7); flameGroup.add(fireLight);

  // Thin-walled beaker, continuous rolled rim shaped into a pouring lip.
  const beaker=assembly(bx,deck,bz), r=.322, h=.64;
  const vessel=lathe([[.001,0],[.277,0],[.303,.013],[.314,.032],[r,h-.027],[r+.006,h-.006],[r+.002,h],[r-.005,h-.005],[r-.009,.031],[.294,.022],[.001,.022]],glass,0,0,0,beaker);
  const bpos=vessel.geometry.attributes.position;
  for(let i=0;i<bpos.count;i++){
    const x=bpos.getX(i),z=bpos.getZ(i),y=bpos.getY(i),a=Math.atan2(z,x);
    let f=Math.pow(Math.max(0,Math.cos(a-2.45)),40)*Math.pow(Math.max(0,(y-.44)/.20),2);
    bpos.setXYZ(i,x*(1+.17*f),y-.018*f,z*(1+.17*f));
  }
  vessel.geometry.computeVertexNormals();vessel.renderOrder=5;
  ring(.301,.007,rim,0,.026,0,beaker);
  const fillHeight=.373, waterTop=deck+fillHeight;
  const liquid=lathe([[.001,.023],[.291,.023],[.302,.036],[.314,fillHeight],[.308,fillHeight+.006],[.296,fillHeight-.001],[.001,fillHeight-.001]],water,0,0,0,beaker);
  liquid.renderOrder=2;ring(.309,.0035,rim,0,fillHeight+.001,0,beaker);
  const markings=canvasTexture(384,512,(p)=>{
    p.fillStyle="#e8f2ec";p.strokeStyle="#e8f2ec";p.lineWidth=3;p.font='600 28px sans-serif';
    for(let i=0;i<9;i++){let y=450-i*39,w=i%2?40:70;p.beginPath();p.moveTo(48,y);p.lineTo(48+w,y);p.stroke();if(i%2===0)p.fillText(String(20+i*20),131,y+9);}
    p.font="600 22px sans-serif";p.fillText("200 mL",160,65);p.font="15px sans-serif";p.fillText("BORO 3.3",162,91);
  });
  const print=own(new T.MeshBasicMaterial({map:markings,transparent:true,depthWrite:false,side:T.DoubleSide,opacity:.95}));
  const decal=mesh(new T.CylinderGeometry(r+.003,r+.001,.505,40,1,true,-.275,1.62),print,0,.329,0,beaker);
  decal.renderOrder=8;

  const tx=bx+.005,tz=bz-.014,clampY=1.624;
  clamp(clampY,[tx-.046,clampY,tz-.019]);
  for(let i=-1;i<=1;i+=2){
    rod([tx-.07,clampY,tz],[tx-.018,clampY,tz+i*.032],.013,chrome);
    rod([tx-.018,clampY,tz+i*.032],[tx+.027,clampY,tz+i*.022],.014,black);
  }
  const thermo=assembly(tx,0,tz);
  const stemH=1.02;
  cyl(.022,.022,stemH,glass,0,stemH/2+.032,0,thermo,24);
  const tglass=clear(0xf0fcf5,.47);
  ell(.028,.062,.028,tglass,0,.037,0,thermo);
  const red=metal(0xc72314,.22,.05);
  ell(.018,.042,.018,red,0,.037,0,thermo);
  const fluidColumn=cyl(.008,.008,1,red,0,.15,0,thermo,12);
  const meterTexture=canvasTexture(128,1024,(p)=>{
    p.fillStyle="#faf7dd";p.fillRect(0,0,128,1024);p.fillStyle="#101715";p.strokeStyle="#101715";
    for(let i=0;i<=110;i++){let y=960-i*8,len=i%10===0?50:i%5===0?39:20;
      p.lineWidth=i%5===0?4:2.5;p.beginPath();p.moveTo(0,y);p.lineTo(len,y);p.stroke();
      if(i%10===0){p.font="bold 31px sans-serif";p.fillText(String(i),55,y+8);}}
  });
  const scaleMat=own(new T.MeshStandardMaterial({map:meterTexture,roughness:.60,side:T.DoubleSide}));
  const scaleStrip=mesh(new T.PlaneGeometry(.069,.84),scaleMat,.024,.55,-.009,thermo);scaleStrip.rotation.y=.55;scaleStrip.renderOrder=3;
  ring(.017,.003,chrome,0,1.064,0,thermo);
  mark(thermo,"thermometer","温度计");
  const bubbleMat=clear(0xe1ffff,.72);
  const bubbles=mesh(new T.SphereGeometry(1,8,6),bubbleMat,0,0,0,beaker);
  bubbles.visible=false;
  const bubbleCount=42;
  const inst=new T.InstancedMesh(bubbles.geometry,bubbleMat,bubbleCount);
  inst.frustumCulled=false;inst.renderOrder=4;beaker.add(inst);
  const steamTex=canvasTexture(96,96,(p)=>{const grd=p.createRadialGradient(48,48,1,48,48,47);grd.addColorStop(0,"rgba(230,239,236,.64)");grd.addColorStop(.42,"rgba(230,239,236,.25)");grd.addColorStop(1,"rgba(230,239,236,0)");p.fillStyle=grd;p.fillRect(0,0,96,96);});
  const wisps=[];
  for(let i=0;i<7;i++){const m=own(new T.SpriteMaterial({map:steamTex,color:0xf0f5f2,transparent:true,depthWrite:false,opacity:0}));const p=new T.Sprite(m);p.renderOrder=6;group.add(p);wisps.push(p);}
  const dummy=new T.Object3D();
  let stage=0,depth=20,temp=86,sim=0,since90=0,next=0,on=false,waiting=false,uncapped=false;
  let reading=86;
  let data=[],cappedAfter=false,hasSample=false,displayTimer=0,phase=0;
  const acc=20;
  function actBtn(id,label,primary=true){return {id,label,primary};}
  const validDepth=()=>depth>=32&&depth<=79;
  const bulbY=()=>Math.max(deck+.046,1.188-depth*.00445);
  function fmt(t){return t.toFixed(1);}
  const titles=["固定温度计","点燃酒精灯","记录温度","熄灭酒精灯","分析实验曲线","整理实验台","实验已完成"];
  function panel(){
    if(dead)return;
    const tempRead=stage===0&&!validDepth()?"待定位":fmt(temp)+" ℃";
    let instruction="",actions=[],controls=[],note="";
    switch(stage){
      case 0:
        instruction="移动温度计，使玻璃泡完全浸入水中，并与杯底保持距离。";
        controls=[{id:"depth",label:"温度计插入深度",min:0,max:100,step:1,value:depth,unit:"%"}];
        actions=[actBtn("fix","夹紧温度计")];
        note=depth<32?"玻璃泡仍靠近水面":depth>79?"玻璃泡过于靠近杯底":"玻璃泡已浸没，未触碰杯底";break;
      case 1:
        instruction=uncapped?"灯帽已取下。点燃灯芯，观察水温变化。":"先取下酒精灯灯帽，再点燃灯芯。";
        actions=uncapped?[actBtn("ignite","点燃酒精灯")]:[actBtn("cap","取下灯帽"),actBtn("ignite","尝试点燃",false)];
        note="起始水温 86 ℃ · 标准大气压";break;
      case 2:
        instruction=waiting?"平视有色液柱顶端，对齐刻度，输入这一时刻的读数。":"观察有色液柱上升，等待读数时刻。";
        if(waiting)controls=[{id:"reading",label:"我读到的温度",min:85,max:105,step:1,value:reading,unit:" ℃"}];
        actions=[actBtn("sample","记录读数")];
        note=waiting?"教学计时已暂停，记录后继续加热":"模拟时间 ×20 · 接近 90 ℃ 开始，每隔 0.5 分钟记录";
        break;
      case 3:
        instruction="比较沸腾前后的读数，再用灯帽熄灭酒精灯。";
        actions=[actBtn("putcap","用灯帽熄灭")];note="已完成两次以上沸腾后的记录";break;
      case 4:
        instruction="根据曲线判断，水沸腾后继续吸热，温度怎样变化？";
        actions=[actBtn("constant","基本保持不变"),actBtn("rise","继续明显上升",false),actBtn("fall","持续下降",false)];
        note="依据你记录的数据作答";break;
      case 5:
        instruction="温度曲线已记录。等待器材冷却后，整理实验台。";
        actions=[actBtn("clean","冷却并整理")];note="使用教学快进完成冷却";break;
      default:
        instruction="实验完成。可查看刚才记录的温度曲线。";actions=[];
        note="同一气压下，沸腾的水继续吸热，温度基本保持不变。";
    }
    const focus=stage===0?thermo:stage===1?(uncapped?lamp:cap):stage===2?thermo:stage===3?cap:null;
    const meshAction=stage===0?"fix":stage===1?(uncapped?"ignite":"cap"):stage===2?"sample":stage===3?"putcap":null;
    targets.length=0;
    if(focus&&meshAction)focus.traverse(o=>{if(o.isMesh){o.userData.action=meshAction;targets.push(o);}});
    ctx.ui({title:titles[stage],step:Math.min(stage+1,6),total:6,instruction,actions,controls,note,
      readout:stage===2?{kind:"thermometer",value:temp}:null,
      metrics:[stage===2?{label:"温度计分度值",value:"1 ℃"}:{label:"水温",value:tempRead},{label:"记录时间",value:fmt(since90/60)+" min"},{label:"已记录",value:data.length+" 次"}],chart:data.map(d=>({...d}))});
  }
  function act(id,value){
    if(dead)return;
    if(id==="depth"&&stage===0){
      depth=Math.max(0,Math.min(100,Number(value)||0));thermo.position.y=bulbY();panel();return;
    }
    if(id==="reading"&&stage===2&&waiting){
      const n=Number(value);if(!Number.isFinite(n))return;
      reading=Math.max(85,Math.min(105,Math.round(n)));panel();return;
    }
    if(id==="thermometer"){ctx.toast(stage===0?"使用插入深度调节温度计。":"平视液柱顶端与刻度的交点。");return;}
    if(id==="fix"&&stage===0){
      if(!validDepth()){ctx.toast(depth<32?"玻璃泡应全部浸在水中。":"抬高温度计，避免玻璃泡靠近杯底。");return;}
      stage=1;
    }else if(id==="cap"&&stage===1){uncapped=true;}
    else if(id==="ignite"&&stage===1){if(!uncapped){ctx.toast("先取下灯帽。");return;}on=true;stage=2;}
    else if(id==="sample"&&stage===2){
      if(!waiting){ctx.toast("到达下一次读数时刻后再记录。");return;}
      if(reading!==Math.round(temp)){ctx.toast("再看一次液柱顶端。相邻小刻线相差 1 ℃。");return;}
      data.push({x:Math.round(since90/3)/20,y:reading});waiting=false;next+=30;
      if(data.filter(d=>d.y>=99.95).length>=3){stage=3;}
    } else if((id==="putcap"||id==="cap")&&stage===3) {on=false;cappedAfter=true;stage=4;}
    else if((id==="rise"||id==="fall")&&stage===4){ctx.toast("看曲线末段：继续加热时，几次温度读数相同。");return;}
    else if(id==="constant"&&stage===4){stage=5;}
    else if(id==="clean"&&stage===5){stage=6;temp=25;panel();ctx.complete("你记录了 "+data.length+" 次读数，观察到水在标准大气压下沸腾后，继续吸热而温度基本保持在 100 ℃。");return;}
    else return;
    panel();
  }
  function reset(){
    stage=0;depth=20;temp=86;reading=86;since90=0;next=0;sim=0;on=false;waiting=false;uncapped=false;
    data=[];cappedAfter=false;hasSample=false;displayTimer=0;phase=0;
    thermo.position.y=bulbY();cap.position.set(bx,.076,bz);cap.rotation.set(0,0,0);panel();update(0,0);
  }
  function update(dt,t){
    if(dead)return;
    dt=Math.min(.12,Math.max(0,Number(dt)||0));phase+=dt;
    if(on&&stage===2&&!waiting){
      
      if(!hasSample){
        temp=Math.min(90,temp+dt*acc*.119);
        if(temp>=90){hasSample=true;since90=0;waiting=true;next=0;}
      }else{
        let add=Math.min(dt*acc,next-since90);
        since90+=add;temp=Math.min(100,90+since90*(10/100));
        if(since90>=next-1e-5)waiting=true;
      }
      sim+=dt*acc;displayTimer+=dt;
      if(waiting||displayTimer>.35){displayTimer=0;panel();}
    }
    // Once recorded, readings remain on the chart while the equipment cools.
    if (!on&&cappedAfter&&stage<6)temp=Math.max(26,temp-dt*.16);
    if(!on&&cappedAfter&&stage<6){displayTimer+=dt;if(displayTimer>.9){displayTimer=0;panel();}}
    const capLift=uncapped&&!cappedAfter;
    const targetX=capLift?bx+.70:bx, targetY=capLift?-.261:.076, targetZ=capLift?bz+.23:bz;
    const mix=1-Math.exp(-dt*12);
    cap.position.lerp(new T.Vector3(targetX,targetY,targetZ),mix);
    flameGroup.visible=on;
    const flicker=1+.045*Math.sin(phase*18)+.027*Math.sin(phase*31);
    flameGroup.scale.set(1/flicker,flicker,1);flameGroup.rotation.z=.034*Math.sin(phase*9);
    fireLight.intensity=on?.62*flicker:0;
    fluidColumn.scale.y=.128+.00656*temp;
    fluidColumn.position.y=.055+fluidColumn.scale.y/2;
    const emission=on?Math.max(0,Math.min(1,(temp-86)/14)):0;
    inst.visible=emission>.03;
    let n=Math.floor(emission*35)+3;inst.count=n;
    if(inst.visible){
      for(let i=0;i<n;i++){
        let f=(phase*(.49+.24*((i*137)%31)/31)+i*.4851)%1;
        let ang=i*2.399963+Math.sin(f*5+i)*.038;
        let radius=.26*Math.sqrt(((i*73+13)%101)/101);
        let size=.005+Math.pow(f,1.4)*(.006+.012*emission)*(1+((i*7)%11)/20);
        dummy.position.set(Math.cos(ang)*radius,.042+f*(fillHeight-.05),Math.sin(ang)*radius);
        dummy.scale.set(size,size*(1+.30*emission),size);
        dummy.updateMatrix();inst.setMatrixAt(i,dummy.matrix);
      }
      inst.instanceMatrix.needsUpdate=true;
    }
    for(let i=0;i<wisps.length;i++){
      let f=(phase*.34+i/wisps.length)%1;
      let intensity=on?Math.min(1,(temp-80)/20):cappedAfter&&stage<6?Math.max(0,(temp-60)/65):0;
      const s=wisps[i];s.visible=intensity>.04;
      s.position.set(bx+.13*Math.sin(1.8*i+f*3)+.13*f,deck+h+f*.56,bz+.11*Math.cos(i*3.2+f*2));
      s.scale.set(.12+f*.35,.10+f*.38,1);s.material.opacity=Math.sin(f*Math.PI)*.18*intensity;
    }
    if(stage===6){thermo.position.y=1.03;}
  }
  function dispose(){dead=true;ctx.root.remove(group);inst.dispose?.();resources.forEach(o=>o.dispose?.());}
  reset();
  return {act,update,reset,dispose,targets};
};
