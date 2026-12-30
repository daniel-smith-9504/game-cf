/* Teaching comparison under 义务教育化学课程标准（2022年版）: 常见金属的物理性质和化学性质. */
window.makeMetals = function makeMetals(ctx) {
  const T = THREE;
  const scene = new T.Group();
  ctx.root.add(scene);
  const targets = [];
  const standard = (color, options = {}) => new T.MeshStandardMaterial({color, roughness: .48, ...options});
  const glass = new T.MeshPhysicalMaterial({color: 0xd6f6f4, roughness: .12, metalness: .01, transparent: true, opacity: .17, side: T.DoubleSide, depthWrite: false});
  const porcelain = standard(0xcacfc5);
  const wood = standard(0x996a43);
  const steel = standard(0x9aadae, {metalness: .75, roughness: .24});
  const dark = standard(0x343e3c);
  const copperSkin = standard(0xad4d32, {metalness: .14, roughness: .55, side: T.DoubleSide});
  const copperGrains = [
    standard(0xbc6246, {metalness: .20, roughness: .43}),
    standard(0x94442e, {metalness: .10, roughness: .65})
  ];
  function mesh(parent, geometry, material, x, y, z) {
    const item = new T.Mesh(geometry, material);
    item.position.set(x,y,z);
    item.castShadow = !material.transparent;
    item.receiveShadow = !material.transparent;
    if (material === glass) item.renderOrder = 4;
    parent.add(item);
    return item;
  }
  function box(parent, x,y,z, w,h,d, mat) {return mesh(parent,new T.BoxGeometry(w,h,d),mat,x,y,z);}
  function cylinder(parent,x,y,z,top,base,height,mat) {return mesh(parent,new T.CylinderGeometry(top,base,height,32),mat,x,y,z);}
  function ring(parent,x,y,z,r,thick,mat) {
    const item = mesh(parent,new T.TorusGeometry(r,thick,6,36),mat,x,y,z);
    item.rotation.x = Math.PI / 2;
    return item;
  }
  function vessel(parent, x,y,z, profile, mat) {
    return mesh(parent,new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),40),mat,x,y,z);
  }
  function label(parent, text, x,y,z, width,height) {
    const c=document.createElement('canvas');
    c.width=384; c.height=96;
    const g=c.getContext('2d');
    g.fillStyle='#eeeeDE';g.fillRect(0,0,c.width,c.height);
    g.fillStyle='#283e37';g.font='bold 48px sans-serif';g.textAlign='center';g.textBaseline='middle';
    g.fillText(text,192,50);
    const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
    const item=mesh(parent,new T.PlaneGeometry(width,height),new T.MeshBasicMaterial({map:tex,side:T.DoubleSide}),x,y,z);
    item.renderOrder=5;
    return item;
  }
  function pick(group,action,labelText) {
    group.userData.action=action;group.userData.label=labelText;targets.push(group);
  }
  function coatingGeometry(seed) {
    // A thin, irregular shell follows the four faces and their corners.
    const contour = [[-.071,.014],[-.047,.015],[-.016,.015],[.017,.015],[.049,.015],[.071,.014],
      [.072,0],[.071,-.014],[.046,-.015],[.014,-.015],[-.018,-.015],[-.052,-.015],[-.071,-.014],[-.072,0]];
    const positions=[], indices=[];
    for(let row=0;row<=4;row++){
      for(let i=0;i<contour.length;i++){
        const [x,z]=contour[i], phase=i*2.71+seed;
        const height=.267+.022*Math.sin(phase)+.009*Math.sin(phase*2);
        const relief=.0018+.0016*Math.sin(phase+row*2.2);
        positions.push(x+Math.sign(x)*relief*.35,height*row/4,z+Math.sign(z)*relief);
        if(row<4){
          const a=row*contour.length+i,b=row*contour.length+(i+1)%contour.length;
          indices.push(a,b,a+contour.length,b,b+contour.length,a+contour.length);
        }
      }
    }
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    geometry.setIndex(indices);geometry.computeVertexNormals();
    return geometry;
  }
  const specs=[
    {key:'zn',symbol:'Zn',name:'锌',x:-.78,base:0xb9c5c5,dull:0x87928e,end:0xa9d8e3},
    {key:'fe',symbol:'Fe',name:'铁',x:0,base:0x9fa5a3,dull:0x696e70,end:0x9cd2ba},
    {key:'cu',symbol:'Cu',name:'铜',x:.78,base:0xc37750,dull:0x99593d,end:0x258cbb}
  ];
  const blue=0x258cbb;
  // A vertical rack with open slots holds the three tubes, leaving the reactions visible.
  box(scene,0,.09,0,2.23,.15,.58,wood);
  box(scene,0,.67,-.19,2.23,.09,.12,wood);
  for(const x of [-1.01,1.01])box(scene,x,.39,-.19,.1,.58,.12,wood);
  const tubes=specs.map((s,i)=>{
    ring(scene,s.x,.67,0,.149,.023,wood);
    const tube=new T.Group();tube.position.set(s.x,.17,0);scene.add(tube);
    vessel(tube,0,0,0,[[.004,.002],[.063,.02],[.108,.064],[.135,.13],[.135,.91],[.143,.924],[.135,.928],[.128,.91],[.128,.14],[.104,.073],[.061,.029],[.004,.013]],glass);
    ring(tube,0,.925,0,.139,.007,glass);
    const fluidMaterial=standard(blue,{transparent:true,opacity:.78,depthWrite:false,side:T.DoubleSide,roughness:.17});
    const fluid=vessel(tube,0,.017,0,[[.002,0],[.061,.015],[.102,.056],[.125,.123],[.125,.50],[.119,.496],[.001,.496]],fluidMaterial);
    fluid.renderOrder=2;
    for(let k=1;k<=3;k++)box(tube,.067,.25+k*.13,.112,.043,.009,.005,porcelain);
    label(scene,s.symbol+' · '+s.name,s.x,.09,.298,.48,.105);
    pick(tube,'sample-'+s.key,s.name+'组');
    const strip=new T.Group();scene.add(strip);
    const clamp=new T.Group();scene.add(clamp);
    box(clamp,0,.015,-.15,.065,.055,.32,steel);
    box(clamp,0,-.025,.023,.099,.10,.023,steel);
    box(clamp,0,-.025,-.023,.099,.10,.023,steel);
    cylinder(scene,s.x,.88,-.31,.022,.022,1.7,steel);
    cylinder(scene,s.x,.05,-.31,.105,.12,.075,dark);
    const stripMat=standard(s.dull,{metalness:.55,roughness:.56});
    box(strip,0,0,0,.14,.62,.025,stripMat);
    const deposit=new T.Group();strip.add(deposit);
    let coating;
    const flakes=[];
    if(i<2){
      coating=mesh(deposit,coatingGeometry(i*1.7),copperSkin,0,-.306,0);
      const grain=new T.IcosahedronGeometry(1,0);
      for(let k=0;k<32;k++){
        const side=k%4, along=((k*11)%31)/30;
        const x=side<2?-.047+((k*7)%17)/16*.094:(side===2?.07:-.07);
        const z=side<2?(side===0?.018:-.018):0;
        const flake=mesh(deposit,grain,copperGrains[k%3===0?1:0],x,-.28+along*.259,z);
        flake.rotation.z=Math.sin(k*2.73)*.4;
        flake.scale.set(side<2?.024+.009*(k%3):.007, .021+.008*(k%3),side<2?.0055:.016);
        flakes.push(flake);
      }
    }
    pick(strip,'sample-'+s.key,s.name+'片');
    return {s,tube,fluid,fluidMaterial,strip,stripMat,deposit,coating,flakes,clamp};
  });
  // Front tray for clean strips. A separate labelled tray receives spent solids.
  box(scene,0,.03,.57,2.18,.045,.57,porcelain);
  const wasteX=1.43,wasteZ=-.27;
  const bottle=vessel(scene,wasteX,.015,wasteZ,[[.002,0],[.19,0],[.204,.04],[.204,.51],[.112,.62],[.11,.72],[.102,.72],[.102,.62],[.194,.505],[.194,.04],[.002,.015]],glass);
  ring(scene,wasteX,.733,wasteZ,.107,.009,glass);
  const collected=cylinder(scene,wasteX,.032,wasteZ,.19,.19,.36,standard(0x538e9a,{transparent:true,opacity:.65,depthWrite:false}));
  collected.renderOrder=2;
  label(scene,'含铜废液',wasteX,.38,wasteZ+.213,.35,.093);
  pick(bottle,'waste','含铜废液收集瓶');
  const tray=new T.Group();tray.position.set(-1.48,0,-.05);scene.add(tray);
  box(tray,0,.045,0,.55,.055,.78,porcelain);
  for(const x of [-.26,.26])box(tray,x,.095,0,.035,.065,.78,porcelain);
  for(const z of [-.372,.372])box(tray,0,.095,z,.55,.065,.035,porcelain);
  label(tray,'固体回收',0,.095,.395,.49,.085);
  pick(tray,'extract','金属回收盘');
  const sand=new T.Group();scene.add(sand);
  box(sand,0,0,0,.22,.025,.14,standard(0x714b37,{roughness:1}));
  pick(sand,'paper','打磨用砂纸');
  const pipette=new T.Group();scene.add(pipette);
  vessel(pipette,0,0,0,[[.006,0],[.014,.05],[.016,.31],[.054,.38],[.055,.59],[.018,.68],[.017,.8]],glass);
  cylinder(pipette,0,.845,0,.036,.037,.12,dark);
  const pipFluid=cylinder(pipette,0,.49,0,.047,.047,.19,standard(blue,{transparent:true,opacity:.83}));
  pipFluid.renderOrder=2;
  let step, polished, immersion, recorded, anim, clean;
  const holdY=1.46, dippedY=.66;
  const clamp01=n=>Math.min(1,Math.max(0,n));
  const mix=(a,b,t)=>a+(b-a)*t;
  const smooth=t=>t*t*(3-2*t);
  const choice=(id,label,primary=false)=>({id,label,primary});
  const buttons=(items)=>items.map(([id,label],i)=>choice(id,label,!i));
  function paint(material,color){if(!material.color.equals(color)){material.color.copy(color);material.needsUpdate=true;}}
  function fluidLevel(tube,level) {tube.fluid.visible=level>.01;tube.fluid.scale.y=Math.max(.001,level);}
  function liquidInBottle(level){collected.visible=level>.001;collected.scale.y=Math.max(.001,level);collected.position.y=.039+.18*level;}
  function redraw(){
    let instruction='',actions=[],note='';
    if(step===1){
      instruction='核对三支试管。各管预装等量、同浓度的硫酸铜溶液，室温相同。以铜片组作对照。';
      actions=buttons([['inspect','核对三组样品']]);
      note='本练习取自「常见金属的物理性质和化学性质」主题。三组对照为网页设计。';
    }else if(step===2){
      instruction='用各自洁净的砂纸打磨将浸入溶液的表面，擦去粉屑。可直接点选金属片。';
      actions=tubes.filter((t,i)=>!polished[i]).map(t=>choice('sample-'+t.s.key,'打磨'+t.s.name+'片',true));
      note='去除表面氧化层或污物，有助于观察金属与溶液的接触反应。';
    }else if(step===3){
      instruction='三片已对准对应试管。选择放置位置，使相同长度的打磨面接触溶液。';
      actions=buttons([['dip','同步浸入三片'],['above','夹持在液面上方']]);
      note='每支金属片使用独立夹具，避免交叉沾染。';
    }else if(step===4){
      instruction='对照三支试管的初始颜色。推进观察时间，留意金属表面和溶液颜色。';
      actions=buttons([['wait','推进观察时间']]);note='动画压缩了观察时间。本模型设金属过量，观察期间锌组仍有硫酸铜剩余。';
    }else if(step===5){
      const questions=['锌片表面出现什么变化？','铁片浸入部分和溶液有什么变化？','对照组铜片和蓝色溶液有什么变化？'];
      instruction=questions[recorded];
      actions=recorded===0?buttons([['zn-red','析出红色铜，蓝色变浅'],['zn-gas','产生大量气泡']]):recorded===1?buttons([['fe-same','铁片及溶液均无变化'],['fe-green','析出红色铜，溶液呈浅绿色']]):buttons([['cu-same','均无明显变化'],['cu-green','析出红色铜，溶液转绿']]);
      note='可旋转、放大实验台，比较浸入段与液面上方的表面。';
    }else if(step===6){
      instruction='依据三组的现象，哪些金属能从硫酸铜溶液中置换出铜？';
      actions=buttons([['fullrank','直接得出锌比铁活泼'],['conclude','锌和铁均比铜活泼']]);
      note='铁组生成硫酸亚铁，锌组生成硫酸锌。此对照没有直接比较锌与铁。';
    }else if(step===7){
      instruction=clean===0?'取出金属片，分别放入固体回收盘。':clean===1?'将三管剩余溶液依次移入含铜废液瓶。':'将器材交回清洗，收集首遍冲洗液，完成台面整理。';
      actions=clean===0?buttons([['extract','取出三片并回收']]):clean===1?buttons([['waste','回收三管余液'],['sink','倒入水槽']]):buttons([['finish','确认整理完毕']]);
      note='回收含铜的反应残余物及首遍冲洗液，交由实验室统一处理。';
    }else{
      instruction='已完成三组对照观察和残余物分类回收。';actions=buttons([['again','重新实验']]);
    }
    if(anim){actions=actions.map(a=>({...a,disabled:true}));instruction=anim.message;}
    ctx.ui({observation:step===5?specs[recorded].x:null,title:['','核对试剂与对照组','打磨金属表面','选择浸入位置','观察置换反应','记录三组现象','归纳活动性','分类回收','实验已完成'][step],step:Math.min(7,step),total:7,instruction,actions,note,metrics:[{label:'已打磨',value:polished.filter(Boolean).length+' / 3'},{label:'现象记录',value:recorded+' / 3'}]});
  }
  function animate(duration,message,frame,done){
    anim={duration,message,frame,done,elapsed:0};frame(0);redraw();
  }
  function rest(t){t.strip.position.set(t.s.x,.079,.57);t.strip.rotation.set(Math.PI/2,0,0);}
  function upright(t,y){
    t.strip.position.set(t.s.x,y,0);t.strip.rotation.set(0,0,0);t.clamp.visible=true;t.clamp.position.set(t.s.x,y+.285,0);
  }
  function reset(){
    step=1;polished=[false,false,false];immersion=false;recorded=0;anim=null;clean=0;
    sand.position.set(-1.12,.047,.76);pipette.visible=false;liquidInBottle(0);
    tubes.forEach(t=>{rest(t);t.clamp.visible=false;t.deposit.visible=false;paint(t.stripMat,new T.Color(t.s.dull));paint(t.fluidMaterial,new T.Color(blue));t.fluidMaterial.opacity=.78;fluidLevel(t,1);});redraw();
  }
  function act(id){
    if(id==='again'){reset();return;}
    if(anim)return;
    if(step===1&&id==='inspect'){step=2;redraw();return;}
    if(step===2){
      let i=id==='paper'?polished.findIndex(v=>!v):specs.findIndex(s=>id==='sample-'+s.key);
      if(i<0)return;
      if(polished[i]){ctx.toast('这片已经打磨并擦净，请换下一片。');return;}
      const t=tubes[i];
      animate(1.2,'砂纸沿金属表面往复打磨，再擦去粉屑。',p=>{
        sand.position.set(t.s.x,.106,.48+Math.sin(p*Math.PI*10)*.10);
      },()=>{
        polished[i]=true;paint(t.stripMat,new T.Color(t.s.base));sand.position.set(-1.12,.047,.76);
        if(polished.every(Boolean)){
          animate(1.15,'将三片分别夹至各自试管上方。',p=>tubes.forEach(t=>{
            const u=smooth(p);t.strip.rotation.x=(1-u)*Math.PI/2;
            t.strip.position.set(t.s.x,mix(.079,holdY,smooth(Math.min(1,p*1.65))),mix(.57,0,smooth(clamp01((p-.38)/.62))));
          }),()=>{tubes.forEach(t=>upright(t,holdY));step=3;redraw();});
        }else redraw();
      });return;
    }
    if(step===3&&id==='above'){ctx.toast('金属片尚未接触溶液，维持此位置无法检验置换反应。');return;}
    if(step===3&&id==='dip'){
      animate(1.1,'三片同时下降，使相同长度的金属片浸入液面。',p=>tubes.forEach(t=>upright(t,mix(holdY,dippedY,smooth(p)))),()=>{immersion=true;step=4;redraw();});return;
    }
    if(step===4&&id==='wait'&&immersion){
      let tick=-1;
      animate(4.2,'时间推移中：对比锌、铁浸入段和右侧铜片。',p=>{
        const nextTick=Math.floor(p*35);if(tick===nextTick)return;tick=nextTick;
        tubes.slice(0,2).forEach((t,i)=>{
          paint(t.fluidMaterial,new T.Color(blue).lerp(new T.Color(t.s.end),p));
          // Lower absorption as Cu²⁺ is depleted; the wet copper remains visible through the liquid.
          t.fluidMaterial.opacity=mix(.78,i===0?.28:.32,p);
          t.deposit.visible=p>.035;
          t.coating.visible=p>.20;
          t.coating.scale.y=clamp01((p-.20)/.80);
          t.flakes.forEach((flake,k)=>flake.visible=k<Math.ceil(p*t.flakes.length));
        });
      },()=>{step=5;redraw();});return;
    }
    if(step===5){
      const correct=['zn-red','fe-green','cu-same'];
      if(id===correct[recorded]){recorded++;if(recorded===3)step=6;redraw();}
      else if(['zn-gas','fe-same','cu-green'].includes(id))ctx.toast(['再看锌片浸入段的红色固体和蓝色深浅。','比较铁片上下两段，再看液体的颜色。','把铜组与原来的蓝色溶液和铜片表面对照。'][recorded]);
      return;
    }
    if(step===6&&id==='fullrank'){ctx.toast('两者均能置换铜，单凭本实验无法比较锌和铁。');return;}
    if(step===6&&id==='conclude'){step=7;redraw();return;}
    if(step===7&&clean===0&&id==='extract'){
      animate(1.9,'先提起三片，再分别放入固体回收盘。',p=>tubes.forEach((t,i)=>{
        const lift=smooth(clamp01(p/.3)),shift=smooth(clamp01((p-.3)/.42)),lower=smooth(clamp01((p-.72)/.28));
        t.strip.position.set(mix(t.s.x,-1.48+(i-1)*.15,shift),mix(mix(dippedY,holdY,lift),.095,lower),mix(0,-.05,shift));
        t.strip.rotation.x=Math.PI/2*shift; t.clamp.visible=p<.3;t.clamp.position.y=mix(dippedY,holdY,lift)+.285;
      }),()=>{clean=1;redraw();});return;
    }
    if(step===7&&clean===1&&id==='sink'){ctx.toast('余液中含有金属离子，应收集到标明用途的废液瓶。');return;}
    if(step===7&&clean===1&&id==='waste'){
      pipette.visible=true;
      animate(5.4,'用移液管依次转移三组余液，收入废液瓶。',p=>{
        const passes=p*3,i=Math.min(2,Math.floor(passes)),u=passes-i,t=tubes[i];
        const draw=smooth(clamp01(u/.27)),across=smooth(clamp01((u-.40)/.22)),pour=smooth(clamp01((u-.72)/.24));
        const up=smooth(clamp01((u-.27)/.13)),down=smooth(clamp01((u-.62)/.1));
        pipette.position.set(mix(t.s.x,wasteX,across),mix(mix(.195,1.15,up),.746,down),mix(0,wasteZ,across));
        fluidLevel(t,1-draw);if(i>0)fluidLevel(tubes[i-1],0);
        paint(pipFluid.material,t.fluidMaterial.color);pipFluid.visible=draw-pour>.01;pipFluid.scale.y=Math.max(.001,draw-pour);
        liquidInBottle((i+pour)/3);
      },()=>{pipette.visible=false;clean=2;redraw();});return;
    }
    if(step===7&&clean===2&&id==='finish'){
      step=8;redraw();ctx.complete('三组对照表明锌和铁都能从硫酸铜溶液中置换出铜。金属片和含铜余液已分类回收。');return;
    }
    if(id.startsWith('sample-'))ctx.toast('请结合右侧当前步骤操作，或旋转视角观察试管。');
  }
  function update(dt){
    if(!anim)return;
    const a=anim;a.elapsed+=Math.max(0,dt);const p=clamp01(a.elapsed/a.duration);a.frame(p);
    if(p===1){anim=null;a.done();}
  }
  function dispose(){
    scene.removeFromParent();
    const geometries=new Set(),materials=new Set();
    scene.traverse(o=>{if(o.geometry)geometries.add(o.geometry);if(o.material)materials.add(o.material);});
    geometries.forEach(g=>g.dispose());materials.forEach(m=>{if(m.map)m.map.dispose();m.dispose();});
  }
  reset();
  return {act,update,reset,dispose,targets};
};
