// Based on Dongguan's junior secondary practical assessment, physics task 3, page 1.
window.makeDensity = function makeDensity(ctx) {
  const T = window.THREE, scene = new T.Group(), owned = new Set(), targets = [];
  ctx.root.add(scene);
  const own = item => (owned.add(item), item);
  const metal = (color, metalness, roughness) => own(new T.MeshStandardMaterial({color, metalness, roughness}));
  const glass = own(new T.MeshPhysicalMaterial({color:0xdaf2e9,transparent:true,opacity:.18,clearcoat:1,roughness:.08,side:T.DoubleSide,depthWrite:false}));
  const lip = own(new T.MeshStandardMaterial({color:0xd8ebe7,transparent:true,opacity:.67,roughness:.14,depthWrite:false}));
  const liquid = own(new T.MeshStandardMaterial({color:0x83bfce,transparent:true,opacity:.55,roughness:.16,depthWrite:false}));
  const enamel = metal(0x45685c,.49,.35), dark = metal(0x293735,.58,.36),
    steel = metal(0xc1c9c3,.72,.27), aluminum = metal(0xa6adb0,.79,.32),
    brass = metal(0xc39b55,.67,.34), cream = metal(0xd3c9b0,.06,.75),
    thread = metal(0x544739,.03,.78), wood = metal(0x755337,.12,.69);
  function group(parent=scene) {const g=new T.Group();parent.add(g);return g;}
  function mesh(geo,mat,x,y,z,parent=scene) {
    const o=new T.Mesh(own(geo),mat);o.position.set(x,y,z);o.castShadow=!mat.transparent;
    o.receiveShadow=!mat.transparent;parent.add(o);return o;
  }
  function box(w,h,d,mat,x,y,z,p) {return mesh(new T.BoxGeometry(w,h,d),mat,x,y,z,p);}
  function cylinder(rt,rb,h,mat,x,y,z,p,open=false,n=36) {
    return mesh(new T.CylinderGeometry(rt,rb,h,n,1,open),mat,x,y,z,p);
  }
  function ring(r,t,m,x,y,z,p) {
    const o=mesh(new T.TorusGeometry(r,t,6,48),m,x,y,z,p);o.rotation.x=Math.PI/2;return o;
  }
  function rod(a,b,r,m,p) {
    const origin=new T.Vector3(...a),end=new T.Vector3(...b),delta=end.clone().sub(origin);
    const o=cylinder(r,r,delta.length(),m,0,0,0,p,false,8);
    o.position.addVectors(origin,end).multiplyScalar(.5);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize());return o;
  }
  function graphic(w,h,px,py,paint,x,y,z,p,curveRadius=0) {
    const can=document.createElement('canvas');can.width=px;can.height=py;const c=can.getContext('2d');paint(c);
    const map=own(new T.CanvasTexture(can));map.colorSpace=T.SRGBColorSpace;
    const surface=curveRadius
      ? new T.CylinderGeometry(curveRadius,curveRadius,h,16,1,true,-w/(2*curveRadius),w/curveRadius)
      : new T.PlaneGeometry(w,h);
    return mesh(surface,own(new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,side:T.DoubleSide})),x,y,z,p);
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
    const volume=mesh(geo,material,0,0,0,parent);volume.renderOrder=2;volume.frustumCulled=false;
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
      const slope=Math.tan(angle);let lo=-r*Math.abs(slope),hi=cap+r*Math.abs(slope);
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
  const mass=32.4, volume=12, perMl=.0125, bore=.18, radius=.118;
  const sampleHeight=volume*perMl*(bore/radius)**2;
  const bx=-.63, cx=.74, cz=.045, jarX=1.44, jarZ=-.22;
  const balance=group();balance.position.set(bx,0,0);
  box(1.41,.12,.55,enamel,0,.12,0,balance);
  for(const x of [-.56,.56])for(const z of [-.17,.17])cylinder(.061,.076,.065,dark,x,.033,z,balance);
  box(.20,.33,.24,enamel,0,.31,-.015,balance);
  const beam=group(balance);beam.position.set(0,.48,0);
  box(1.24,.065,.09,steel,0,0,0,beam);
  box(.75,.046,.065,dark,.18,-.08,.21,beam);
  for(const x of [-.18,.54])rod([x,0,0],[x,-.08,.21],.013,steel,beam);
  graphic(.72,.064,640,88,c=>{c.fillStyle='#e7dfc8';c.fillRect(0,0,640,88);c.fillStyle='#292f2a';c.font='22px sans-serif';
    for(let i=0;i<=25;i++){let x=13+i*24.5;c.fillRect(x,0,2,i%5?19:31);if(i%5===0)c.fillText(i/5,x-5,58);}},
    .18,-.08,.246,beam);
  const rider=box(.046,.092,.09,brass,0,-.064,.22,beam);
  const dial=graphic(.35,.16,380,170,c=>{c.fillStyle='#e4dac1';c.fillRect(0,0,380,170);for(let i=-5;i<=5;i++){
    c.fillStyle=i?'#333b34':'#ac4b39';c.fillRect(187+i*30,9,i?3:6,i%5?32:49);}c.fillStyle='#354238';c.font='23px sans-serif';c.fillText('0',184,82);},
    0,.708,-.038,balance);
  const pointer=rod([0,0,.018],[0,.263,.018],.009,dark,beam);
  const nut=cylinder(.047,.047,.079,brass,.65,.005,0,beam);nut.rotation.z=Math.PI/2;
  const left=group(balance),right=group(balance);
  function pan(p) {
    cylinder(.034,.042,.075,steel,0,0,0,p);
    const dish=cylinder(.257,.113,.052,steel,0,.060,0,p);
    ring(.253,.008,steel,0,.087,0,p); return dish;
  }
  const leftDish=pan(left), rightDish=pan(right);
  const towel=box(.49,.023,.32,cream,-1.27,.018,.52);
  for(let i=0;i<3;i++)box(.012,.002,.317,enamel,-1.43+.024*i,.031,.52);
  const sample=group(), slug=cylinder(radius,radius,sampleHeight,aluminum,0,sampleHeight/2,0,sample);
  ring(radius,.0035,steel,0,.013,0,sample);ring(radius,.0035,steel,0,sampleHeight-.012,0,sample);
  const eye=mesh(new T.TorusGeometry(.024,.007,6,16),dark,0,sampleHeight+.018,0,sample);
  const cord=rod([0,sampleHeight+.035,0],[0,sampleHeight+.235,0],.0035,thread,sample);
  const weightValues=[20,10,2], weights=[];
  const tray=box(.61,.062,.24,wood,-.32,.041,.49);
  for(let i=0;i<weightValues.length;i++){
    const g=group(),size=[.069,.055,.039][i];
    cylinder(size,size*.96,size*1.65,brass,0,size*.825,0,g);
    graphic(size*1.85,size*.8,176,76,c=>{
      c.font='bold 62px sans-serif';c.textAlign='center';c.textBaseline='middle';
      c.fillStyle='#523916';c.fillText(String(weightValues[i]),88,40);
    },0,size*.83,0,g,size*1.01);
    cylinder(size*.42,size*.36,.031,brass,0,size*1.65+.015,0,g);
    cylinder(size*.55,size*.55,.022,brass,0,size*1.65+.042,0,g);
    cylinder(size*1.06,size*1.06,.008,dark,-.52+i*.19,.076,.49);weights.push(g);
  }
  const tweezers=group();tweezers.position.set(-.14,.037,.71);tweezers.rotation.y=.19;
  for(const s of [-1,1])rod([-.16,0,0],[.16,.003,s*.034],.009,steel,tweezers);
  const tube=group();tube.position.set(cx,0,cz);
  cylinder(.235,.26,.063,glass,0,.041,0,tube,false,6);
  cylinder(bore+.008,bore+.008,1.36,glass,0,.75,0,tube,true);
  ring(bore+.008,.008,lip,0,1.43,0,tube);
  const zero=.115;
  const tubeWater=liquidBody(tube,bore,zero,1.43,liquid);
  const meniscus=ring(bore-.002,.0045,lip,0,zero,0,tube);
  const ticks=graphic(.12,100*perMl,128,1024,c=>{
    c.font='bold 21px sans-serif';c.fillStyle='#344b42';for(let n=0;n<=100;n++){
      let y=1022-n*10.2;c.fillRect(2,y,n%10===0?48:n%5===0?36:21,n%5?1.5:2.5);
      if(n%10===0&&n>0)c.fillText(n,52,Math.max(21,y+6));
    }},0,zero+50*perMl,bore+.01,tube);
  const jar=group();jar.position.set(jarX,.001,jarZ);
  const jarRadius=.26,jarPerMl=perMl*(bore/jarRadius)**2;
  cylinder(jarRadius+.006,jarRadius+.006,.65,glass,0,.35,0,jar,true);
  cylinder(jarRadius+.007,jarRadius+.007,.025,glass,0,.022,0,jar);
  ring(jarRadius+.006,.009,lip,0,.675,0,jar);
  const jarWater=liquidBody(jar,jarRadius,.035,.675,liquid);
  graphic(.21,.28,192,256,c=>{c.fillStyle='#53635b';c.font='bold 26px sans-serif';c.fillText('100 mL',22,42);
    for(let k=0;k<4;k++)c.fillRect(10,70+k*50,k%2?40:65,3);},0,.30,jarRadius+.01,jar);
  const stream=cylinder(.012,.012,1,liquid,0,0,0,scene,false,10);
  let stage,riderMass,nutSetting,loaded,onPan,depth,eyeLevel,reading,first,second,waterMl,removed,returned,done,flow;
  const targetsFor=(...entries)=>{targets.length=0;for(const [obj,action,label] of entries){obj.userData.action=action;obj.userData.label=label;targets.push(obj);}};
  const weightSum=()=>weightValues.reduce((sum,m,i)=>sum+(loaded[i]?m:0),0);
  const difference=()=>weightSum()+riderMass-(onPan?mass:0)+nutSetting;
  function submerged() {
    if(stage!==3&&stage!==4 || removed)return 0;
    const bottom=1.49-depth*.01335;
    return Math.max(0,Math.min(sampleHeight,(zero+waterMl*perMl-bottom)/(1-(radius/bore)**2)))/sampleHeight;
  }
  const readingMl=()=>waterMl+volume*submerged();
  function synchronize() {
    const angle=-.087*Math.tanh(difference()/4);
    beam.rotation.z=angle;nut.position.x=.64+nutSetting*.013;
    rider.position.x=-.18+.72*riderMass/5+.023;
    left.position.set(-.56*Math.cos(angle),.48-.56*Math.sin(angle),0);
    right.position.set(.56*Math.cos(angle),.48+.56*Math.sin(angle),0);
    weights.forEach((g,i)=>{
      const offset=[[-.083,.019],[.066,-.054],[.064,.075]][i];
      if(loaded[i])g.position.set(bx+right.position.x+offset[0],right.position.y+.087,offset[1]);
      else g.position.set(-.52+i*.19,.08,.49);
    });
    if(stage>=3&&stage<=4&&!removed)sample.position.set(cx,1.49-depth*.01335,cz);
    else if(onPan)sample.position.set(bx+left.position.x,left.position.y+.087,0);
    else sample.position.set(towel.position.x+.035,.033,towel.position.z);
    cord.visible=stage>=3&&stage<=4&&!removed;
    const cordLength=Math.max(.09,2.02-sample.position.y-sampleHeight-.035);
    cord.scale.y=cordLength/.2;cord.position.y=sampleHeight+.035+cordLength/2;
    jar.rotation.z=tube.rotation.z=0;jar.position.set(jarX,.001,jarZ);tube.position.set(cx,0,cz);
    stream.visible=false;
    if(flow){
      const forward=flow.dir===1,progress=flow.t/1.6;
      const travel=Math.min(1,progress/.25,(1-progress)/.25);
      const source=forward?jar:tube, water=forward?jarWater:tubeWater;
      const height=forward?.675:1.43, radiusAtLip=forward?jarRadius:bore;
      const amount=forward?(74-waterMl)*jarPerMl:waterMl*perMl;
      const angle=water.pouringAngle(Math.max(.002,amount))*travel*(forward?1:-1);
      source.rotation.z=angle;
      const localLip=new T.Vector3((forward?-1:1)*radiusAtLip,height,0);
      const tilted=localLip.clone().applyAxisAngle(new T.Vector3(0,0,1),angle);
      const fromX=forward?jarX:cx, fromZ=forward?jarZ:cz;
      const toX=forward?cx+.035:jarX-.045, toZ=forward?cz:jarZ;
      const start=localLip.clone().add(new T.Vector3(fromX,0,fromZ));
      const end=new T.Vector3(toX,forward?1.53:.785,toZ);
      const lipWorld=start.lerp(end,travel);
      source.position.copy(lipWorld).sub(tilted);
      if(progress>.25&&progress<.75){
        const target=new T.Vector3(toX,forward?zero+waterMl*perMl:.035+(74-waterMl)*jarPerMl,toZ);
        const delta=lipWorld.clone().sub(target);stream.visible=true;stream.scale.y=delta.length();
        stream.position.addVectors(lipWorld,target).multiplyScalar(.5);
        stream.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize());
      }
    }
    tubeWater.refresh(readingMl()*perMl,-tube.rotation.z);jarWater.refresh((74-waterMl)*jarPerMl,-jar.rotation.z);
    meniscus.visible=waterMl>.01&&Math.abs(tube.rotation.z)<.001;meniscus.position.y=zero+readingMl()*perMl;
  }
  const action=(id,label,primary=false)=>({id,label,primary});
  const control=(id,label,min,max,step,value,unit='')=>({id,label,min,max,step,value,unit});
  const stateNames=['调平托盘天平','称出金属块的质量','读取量筒内的水量','测量浸没后的总体积','整理实验器材'];
  function panel() {
    let instruction='',note='',actions=[],controls=[],metrics=[],readout=null;
    targetsFor();
    if(stage===0) {
      instruction='先把游码左边缘拨到标尺零刻度，再旋动横梁端部的平衡螺母，让指针对准中线。';
      controls=[control('rider','游码示数',0,5,.2,riderMass,' g'),control('nut','平衡螺母位置',-4,4,1,nutSetting,' 格')];
      actions=[action('level','确认横梁水平',true)];targetsFor([dial,'level','检查指针是否居中']);
    } else if(stage===1) {
      instruction=onPan?'用镊子从大到小试加或取下右盘砝码，最后拨动游码。横梁平衡时，正对游码左边缘读数。':'将系好细线的干燥金属块放在左盘。';
      if(onPan) {
        controls=[control('rider','游码示数',0,5,.2,riderMass,' g')];
        actions=weightValues.map((m,i)=>action('w'+i,(loaded[i]?'取下 ':'夹取 ')+m+' g'));
        actions.push(action('weigh','平视游码，读取质量',true));
        targetsFor(...weights.map((g,i)=>[g,'w'+i,'镊子'+(loaded[i]?'取下':'夹取')+weightValues[i]+' g']));
        metrics.push({label:'右盘砝码',value:weightSum()+' g'});
        readout={kind:'rider',value:riderMass,weights:weightValues.filter((_,i)=>loaded[i])};
      } else {actions=[action('place','把金属块放上左盘',true)];targetsFor([slug,'place','将金属块放上左盘'],[leftDish,'place','放入金属块']);}
    } else if(stage===2||stage===3) {
      const isInitial=stage===2;
      instruction=isInitial?'把烧杯里的适量水倒入桌面上的量筒，平视凹液面最低处，读取并记录初始体积。':'提住细线缓慢下放金属块。待金属块完全浸没，平视凹液面最低处，读取并记录总体积。';
      if(flow)instruction='水正在转移，请等液面稳定后读数。';
      if(isInitial&&waterMl===0&&!flow){
        actions=[action('pour','将水倒入量筒',true)];targetsFor([jar,'pour','加水']);
      } else if(!flow) {
        if(!isInitial)controls.push(control('depth','沿细线下放',0,100,1,depth,'%'));
        actions=[action('eye',eyeLevel?'已平视凹液面':'将视线移至液面',!eyeLevel),action('record','记录 '+(isInitial?'V₁':'V₂'),eyeLevel)];
        controls.push(control('read','填写读数',0,100,1,reading,' mL'));
        if(eyeLevel)readout={kind:'volume',value:readingMl(),division:1,max:100};
        if(!isInitial)metrics.push({label:'金属块',value:submerged()>.999?'完全浸没':submerged()>0?'部分浸没':'液面上方'});
        targetsFor([ticks,'eye','平视量筒刻度']);
      }
      if(first!==null)metrics.push({label:'初始体积 V₁',value:first+' mL'});
    } else {
      instruction=done?'测量完成。结合质量和排水体积，可以推算这块金属的密度。':'从量筒中提出金属块，把水倒回烧杯，再擦干金属块和桌面，收好砝码和游码。';
      if(done){actions=[action('again','重新测量')];note='拓展计算　32.4 ÷ ('+second+' − '+first+') = 2.70 g/cm³。';}
      else if(!removed){actions=[action('lift','用细线提出金属块',true)];targetsFor([slug,'lift','取出金属块']);}
      else if(!returned&&!flow){actions=[action('return','将水倒回烧杯',true)];targetsFor([tube,'return','回收量筒中的水']);}
      else if(returned){actions=[action('tidy','擦干并收好器材',true)];targetsFor([towel,'tidy','擦干金属块和桌面']);}
      metrics=[{label:'初始体积 V₁',value:first+' mL'},{label:'浸没后 V₂',value:second+' mL'}];
    }
    if(stage<=1) {
      const diff=difference();
      metrics.push({label:'横梁状态',value:Math.abs(diff)<.05?'指针居中':diff>0?'右盘偏低':'左盘偏低'});
      note=stage===1?'称量时保持平衡螺母的位置。砝码质量与游码示数之和即为金属块质量。':'天平放在水平台面上，空盘调平。';
    }
    if(stage>=2)metrics.unshift({label:'金属块质量',value:'32.4 g'});
    ctx.ui({title:stateNames[stage],instruction,note,step:stage+1,total:5,actions,controls,metrics,readout});
  }
  const clamp=(value,min,max)=>Math.min(max,Math.max(min,value));
  function act(id,value) {
    const numeric=Number(value);
    if(id==='again'){if(done)reset();return;}
    if(done||flow)return;
    if(id==='rider'&&(stage===0||stage===1&&onPan)&&Number.isFinite(numeric))riderMass=clamp(Math.round(numeric*5)/5,0,5);
    else if(id==='nut'&&stage<=1&&Number.isFinite(numeric)) {
      if(stage===1)return ctx.toast('称量时只能调整砝码或游码。');
      if(riderMass!==0){panel();return ctx.toast('先将游码移回零刻度，再调节平衡螺母。');}
      nutSetting=clamp(Math.round(numeric),-4,4);
    } else if(id==='level'&&stage===0) {
      if(riderMass!==0||nutSetting!==0)return ctx.toast('检查游码零刻度和指针中线，再确认横梁平衡。');
      stage=1;
    } else if(id==='place'&&stage===1)onPan=true;
    else if(/^w[012]$/.test(id)&&stage===1&&onPan) {const i=Number(id[1]);loaded[i]=!loaded[i];}
    else if(id==='weigh'&&stage===1&&onPan) {
      if(Math.abs(difference())>.05)return ctx.toast('横梁尚未平衡，请观察哪一盘偏低。');
      onPan=false;loaded.fill(false);riderMass=0;stage=2;
    } else if(id==='pour'&&stage===2&&waterMl===0)flow={dir:1,t:0};
    else if(id==='eye'&&(stage===2&&waterMl>0||stage===3))eyeLevel=true;
    else if(id==='read'&&(stage===2||stage===3)&&Number.isFinite(numeric))reading=clamp(Math.round(numeric),0,100);
    else if(id==='depth'&&stage===3&&Number.isFinite(numeric)) {depth=clamp(Math.round(numeric),0,100);}
    else if(id==='record'&&(stage===2||stage===3)) {
      if(!eyeLevel)return ctx.toast('保持量筒直立，把视线移到凹液面最低处。');
      if(stage===3&&submerged()<.999)return ctx.toast('金属块仍有一部分露出水面，请继续缓慢下放。');
      if(reading!==Math.round(readingMl()))return ctx.toast('再看一下凹液面最低处。量筒每小格为 1 mL。');
      if(stage===2){first=reading;stage=3;reading=first;eyeLevel=false;}
      else {second=reading;stage=4;}
    } else if(id==='lift'&&stage===4)removed=true;
    else if(id==='return'&&stage===4&&removed&&!returned)flow={dir:-1,t:0};
    else if(id==='tidy'&&stage===4&&returned){
      done=true;synchronize();panel();ctx.complete('已完成天平称量和两次量筒读数。质量为 32.4 g，水面从 '+first+' mL 升至 '+second+' mL。拓展计算：排开水的体积为 12 cm³，金属块密度为 2.70 g/cm³。');return;
    } else return;
    synchronize();panel();
  }
  function update(dt) {
    if(!flow)return;
    flow.t=Math.min(1.6,flow.t+Math.min(.12,Math.max(0,Number(dt)||0)));
    const fraction=clamp((flow.t/1.6-.25)/.5,0,1);
    waterMl=40*(flow.dir===1?fraction:1-fraction);
    if(flow.t>=1.6){if(flow.dir===-1)returned=true;flow=null;synchronize();panel();}
    else synchronize();
  }
  function reset() {
    stage=0;riderMass=1;nutSetting=-2;loaded=[false,false,false];onPan=false;
    depth=0;eyeLevel=false;reading=0;first=second=null;waterMl=0;removed=returned=done=false;flow=null;
    synchronize();panel();
  }
  function dispose() {targets.length=0;ctx.root.remove(scene);owned.forEach(o=>o.dispose());}
  reset();return {act,update,targets,reset,dispose};
};
