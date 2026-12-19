/* Dongguan 2026, chemistry task 8, page 4. The density readings are simulated. */
window.makeSolution = function makeSolution(ctx) {
  const T = THREE;
  const root = new T.Group();
  ctx.root.add(root);
  const targets = [], textures = new Set(), materials = [];
  function group(parent,x=0,y=0,z=0) {
    const g = new T.Group();parent.add(g);g.position.set(x,y,z);return g;
  }
  function mat(color,options={}) {
    const m = new T.MeshStandardMaterial({color,roughness:.4,...options});materials.push(m);return m;
  }
  const glass = new T.MeshPhysicalMaterial({color:0xcde5e1,metalness:0,roughness:.075,transparent:true,
    opacity:.16,depthWrite:false,side:T.DoubleSide,clearcoat:1,envMapIntensity:1.6});
  materials.push(glass);
  const rim=mat(0xc5e5df,{roughness:.1,metalness:.2,transparent:true,opacity:.52,depthWrite:false});
  const waterMat=mat(0xa2d0cb,{roughness:.09,metalness:.12,transparent:true,opacity:.45,depthWrite:false,side:T.DoubleSide});
  const metal=mat(0xbabfc2,{roughness:.22,metalness:.82});
  const navy=mat(0x34484b), putty=mat(0xd9d9ca), rubber=mat(0x343c36),saltMat=mat(0xf5f2e6,{roughness:.81});
  const blue=mat(0x446c75),amber=mat(0x7a421d,{roughness:.19,metalness:.17});
  function mesh(p,geo,m,x=0,y=0,z=0) {
    const o=new T.Mesh(geo,m);o.position.set(x,y,z);p.add(o);o.castShadow=!m.transparent;o.receiveShadow=true;return o;
  }
  function cyl(p,r1,r2,h,m,x=0,y=0,z=0,n=32){return mesh(p,new T.CylinderGeometry(r1,r2,h,n),m,x,y,z);}
  function box(p,w,h,d,m,x=0,y=0,z=0){return mesh(p,new T.BoxGeometry(w,h,d),m,x,y,z);}
  function lathe(p,profile,m) {return mesh(p,new T.LatheGeometry(profile.map(v=>new T.Vector2(...v)),40),m);}
  function ring(p,r,t,y,m){const o=mesh(p,new T.TorusGeometry(r,t,6,40),m,0,y,0);o.rotation.x=Math.PI/2;return o;}
  function label(p,word,w,h,x,y,z,ink='#213a3b',bg='',font=80,wrapAngle=null) {
    const c=document.createElement('canvas');c.width=512;c.height=128;
    const dc=c.getContext('2d');let tx=null;
    const m=mat(0xffffff,{transparent:true,depthWrite:false,roughness:.8});
    const geometry=new T.PlaneGeometry(w,h,wrapAngle===null?1:20,1);
    if(wrapAngle!==null){
      const pos=geometry.attributes.position;
      for(let i=0;i<pos.count;i++){
        const angle=wrapAngle+pos.getX(i)/z;
        pos.setXYZ(i,z*Math.sin(angle),pos.getY(i),z*Math.cos(angle));
      }
      pos.needsUpdate=true;geometry.computeVertexNormals();
    }
    const o=mesh(p,geometry,m,x,y,wrapAngle===null?z:0);o.renderOrder=3;
    function change(v) {
      dc.clearRect(0,0,512,128);if(bg){dc.fillStyle=bg;dc.fillRect(0,0,512,128);}
      dc.fillStyle=ink;dc.textAlign='center';dc.textBaseline='middle';dc.font='bold '+font+'px sans-serif';dc.fillText(v,256,64);
      if(tx){textures.delete(tx);tx.dispose();}
      tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;textures.add(tx);m.map=tx;m.needsUpdate=true;
    }
    change(word);return {o,change};
  }
  function pick(obj,labelText) {targets.push(obj);obj.userData.label=labelText;return obj;}
  const scale=group(root,-.91,0,.20);
  for(const x of [-.39,.39])for(const z of [-.29,.29])cyl(scale,.057,.062,.043,rubber,x,.025,z,12);
  box(scale,.99,.13,.87,navy,0,.105,0);
  box(scale,.97,.08,.85,putty,0,.2,0);
  cyl(scale,.327,.337,.039,navy,-.045,.258,-.085);
  const pan=pick(cyl(scale,.342,.337,.029,metal,-.045,.288,-.085),'电子秤');
  ring(scale,.319,.006,.303,metal).position.set(-.045,.303,-.085);
  const screen=group(scale,-.115,.245,.316);screen.rotation.x=-1.20;
  box(screen,.43,.16,.018,rubber);
  const lcd=label(screen,'0.00 g',.393,.124,0,0,.012,'#254637','#c5d5ac',78);
  for(let n=0;n<2;n++){const b=box(scale,.109,.022,.082,n?blue:navy,.212+n*.135,.251,.31);pick(b,n?'去皮键':'电子秤');}
  const paper=group(root);
  box(paper,.403,.007,.321,mat(0xece6d2));
  for(const sign of [-1,1]){const edge=box(paper,.049,.005,.321,saltMat,sign*.218,.01,0);edge.rotation.z=.41*sign;}
  const crystals=group(paper,0,.01,0);
  const grainGeo=new T.IcosahedronGeometry(.028,0);
  for(let i=0;i<36;i++){
    const a=i*2.399963,r=.1*Math.sqrt((i+.3)/36);
    const o=mesh(crystals,grainGeo,saltMat,Math.cos(a)*r,.01+.051*(1-r/.11),Math.sin(a)*r*.8);
    o.rotation.set(i*.7,i*.31,i*.5);
  }
  const bottle=group(root,-1.25,0,-.59);
  lathe(bottle,[[.01,.015],[.18,.015],[.191,.054],[.191,.48],[.12,.57],[.119,.63]],amber);
  const lid=cyl(bottle,.132,.132,.062,rubber,0,.65,0);
  for(let i=0;i<20;i++){const a=i*Math.PI/10;cyl(lid,.008,.008,.053,navy,Math.cos(a)*.13,0,Math.sin(a)*.13,5);}
  pick(label(bottle,'NaCl',.355,.15,0,.31,.194,'#1e302a','#f5edda',100,.37).o,'氯化钠');
  const scoop=group(root,-.55,.04,.79);scoop.rotation.y=1.24;
  box(scoop,.25,.011,.027,metal,-.138,0,0);
  const bowl=mesh(scoop,new T.SphereGeometry(.075,16,8),metal,.049,.008,0);bowl.scale.set(1,.23,.60);
  // Both vessels have a spout, raised graduation marks and an open glass lip.
  function vessel(x,z,r,h,graduated) {
    const g=group(root,x,0,z),bottom=graduated?.105:.030,span=h-bottom-.115;
    if(graduated){
      cyl(g,r*1.51,r*1.59,.045,blue,0,.025,0,6);
      cyl(g,r*.69,r*.76,.048,glass,0,.065,0);
    }
    const wall=lathe(g,[[.001,bottom-.02],[r*.89,bottom-.02],[r,bottom+.005],[r,h],[r*.975,h],[r*.966,bottom+.016]],glass);
    const top=ring(g,r,.0065,h,rim);
    // Pull the negative-x rim out into a small pouring lip.
    for(const o of [wall,top]){
      const a=o.geometry.attributes.position;
      for(let i=0;i<a.count;i++){
        const y=a.getY(i),x=a.getX(i);
        if(x<-.69*r&&(o===top||y>h-.02))a.setX(i,x-.048*Math.pow((-x/r-.69)/.31,2));
      }
      a.needsUpdate=true;o.geometry.computeVertexNormals();
    }
    const capacity=graduated?50:100;
    const increment=graduated?1:10;
    for(let ml=increment;ml<=capacity;ml+=increment){
      const y=bottom+.016+span*ml/capacity,major=ml%(graduated?10:20)===0;
      const tick=box(g,major?r*.67:r*.32,major?.0055:.0035,.003,navy,r*.24,y,r*.97);
      tick.rotation.y=.16;
      if(major)label(g,String(ml),r*.70,.043,-r*.26,y,r*1.012,'#334c53','',88);
    }
    pick(wall,graduated?'50 mL 量筒':'100 mL 烧杯');
    return {g,r,h,bottom:bottom+.016,span,capacity,wall,volume:0};
  }
  const cup=vessel(.10,.15,.315,.68,false),tube=vessel(1.05,.12,.15,1.19,true);
  // Preserve an approximately horizontal meniscus while an instrument is tipped.
  // Solve for the tilted plane height by matching liquid volume across its disk.
  function liquid(v) {
    const seg=32,rings=5, positions=[],idx=[];
    for(let j=0;j<=rings;j++)for(let i=0;i<=seg;i++){
      const a=i*2*Math.PI/seg,r=v.r*.958*j/rings;positions.push(r*Math.cos(a),0,r*Math.sin(a));
    }
    for(let j=0;j<rings;j++)for(let i=0;i<seg;i++){
      const a=j*(seg+1)+i,b=a+seg+1;idx.push(a,b+1,b,a,a+1,b+1);
    }
    const skirt=positions.length/3;
    for(let i=0;i<=seg;i++){
      const iTop=rings*(seg+1)+i;positions.push(positions[iTop*3],0,positions[iTop*3+2]);
      if(i<seg)idx.push(iTop,skirt+i,skirt+i+1,iTop,skirt+i+1,iTop+1);
    }
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setIndex(idx);
    const o=mesh(v.g,geo,waterMat);o.renderOrder=1;o.frustumCulled=false;
    // A separately lit top surface shows the meniscus against the glass and its scale.
    const topGeo=new T.BufferGeometry();
    topGeo.setAttribute('position',geo.attributes.position);
    topGeo.setIndex(idx.slice(0,6*rings*seg));
    const surface=mesh(v.g,topGeo,mat(0x76aca9,{roughness:.14,metalness:.25,
      transparent:true,opacity:.46,depthWrite:false,side:T.DoubleSide}));
    surface.renderOrder=2;surface.frustumCulled=false;
    let lastVol=-1,lastAngle=-3;
    return function setVolume(vol){
      const a=v.g.rotation.z;v.volume=vol;surface.visible=o.visible=vol>.015;
      if(!o.visible||Math.abs(vol-lastVol)<.0001&&Math.abs(a-lastAngle)<.0001)return;
      lastVol=vol;lastAngle=a;
      const pos=geo.attributes.position,H=v.h-v.bottom,slope=-Math.tan(a);
      const target=vol*v.span/v.capacity;
      let lo=-Math.abs(slope)*v.r,hi=H+Math.abs(slope)*v.r;
      const clamp=h=>Math.max(0,Math.min(H,h));
      for(let n=0;Math.abs(a)>.0001&&n<13;n++){
        const mid=(lo+hi)/2;let sum=0;
        for(let r=0;r<5;r++)for(let k=0;k<16;k++)sum+=clamp(mid+slope*v.r*.958*Math.sqrt((r+.5)/5)*Math.cos(k*Math.PI/8));
        if(sum/80<target)lo=mid;else hi=mid;
      }
      const center=Math.abs(a)<.0001?target:(lo+hi)/2;
      const rise=(v===tube?.024:.013)*Math.max(0,Math.cos(a))*Math.min(1,vol/2);
      for(let i=0;i<pos.count;i++){
        const radial=Math.floor(i/(seg+1))/rings;
        const curve=rise*Math.pow(radial,4.5);
        pos.setY(i,v.bottom+(i>=skirt?0:clamp(center+slope*pos.getX(i)+curve)));
      }
      pos.needsUpdate=true;geo.computeVertexNormals();topGeo.computeVertexNormals();
    };
  }
  const cupFill=liquid(cup),tubeFill=liquid(tube);
  const rod=group(root);cyl(rod,.012,.012,.77,rim);const rodEnd=cyl(rod,.015,.015,.04,glass,0,-.38,0);pick(rodEnd,'玻璃棒');
  const jar=group(root,.58,0,-.64);
  lathe(jar,[[.002,.016],[.173,.016],[.19,.041],[.19,.54],[.109,.655],[.108,.705]],mat(0xc9dcd8,{roughness:.35,transparent:true,opacity:.67}));
  const jarCap=cyl(jar,.113,.113,.07,blue,0,.729,0);
  label(jar,'蒸馏水',.31,.135,0,.35,.193,'#253b3f','#eef3e9',98,.22);
  const pipette=group(root);cyl(pipette,.017,.006,.36,rim,0,-.18,0);cyl(pipette,.043,.035,.13,blue,0,.046,0);
  const stream=cyl(root,.014,.011,1,waterMat,0,0,0,10);stream.renderOrder=1;
  const cupSalt=group(cup.g,0,cup.bottom+.012,0);
  for(let i=0;i<25;i++){const a=i*2.399963,r=.103*Math.sqrt(i/25);mesh(cupSalt,grainGeo,saltMat,r*Math.cos(a),.027*(1-r/.103),r*Math.sin(a));}
  const jarHome=jar.position.clone();
  const cupHome=new T.Vector3(.1,0,.15),tubeHome=new T.Vector3(1.05,0,.12);
  const panPos=new T.Vector3(-.955,.306,.115);
  const sampleDensity=1.032,glassMass=48.6,solutionVol=50/sampleDensity;
  const s={};let motion=null,display='';
  const sections=['计算用量','称取氯化钠','量取蒸馏水','溶解','称量总质量','倒出并测量','计算密度','清洗整理'];
  const data={
    inspect:[0,'核对 50 mL 量筒、电子秤、称量纸、烧杯、玻璃棒和胶头滴管。','清点器材'],
    calculate:[0,'要配制 50 g、质量分数 5% 的氯化钠溶液。按水的密度 1.0 g/mL 计算，选择所需用量。','2.5 g 盐 + 47.5 mL 水'],
    paper:[1,'将电子秤放平并开机，在秤盘中央放置称量纸。','放上称量纸'],
    tare:[1,'称量纸有质量。按去皮键，让显示值回到零。','去皮调零'],
    salt:[1,'用药匙逐步增减氯化钠，读数稳定后记录所需质量。多余样品另行收集。','记录盐的质量'],
    transfer:[1,'折起称量纸，将已称好的氯化钠全部转移到洁净烧杯中。','转移氯化钠'],
    fill:[2,'将 50 mL 量筒放平，先加入接近目标体积且略少的蒸馏水。','先加至 45 mL'],
    drop:[2,'用胶头滴管调整水量，视线与凹液面最低处齐平，记录体积。滑块可取走过量的水。','平视并记录体积'],
    pour:[2,'将量筒内已量好的蒸馏水全部倒入盛有氯化钠的烧杯。','沿杯口倒入水'],
    stir:[3,'用玻璃棒轻轻绕圈搅拌，观察盐粒逐渐消失，取出玻璃棒。','搅拌至完全溶解'],
    full:[4,'电子秤空载归零后，放上装有溶液的烧杯，记录总质量 m₁。','称量并记录 m₁'],
    portion:[5,'选定取样体积，将部分溶液倒入空量筒，烧杯保留剩余溶液。','倒出部分溶液'],
    residual:[5,'把盛有剩余溶液的烧杯放回电子秤，记录质量 m₂。','称量并记录 m₂'],
    volume:[5,'平视量筒内凹液面的最低处，记录倒出的溶液体积 V。','平视并记录 V'],
    density:[6,'由两次称量之差求取样质量，再除以量筒内的体积。调整计算结果，保留三位小数。','核对密度'],
    clean:[7,'将样液交至指定回收容器，洗涤烧杯、量筒及玻璃棒，将器材归位。','回收样液并整理'],
    done:[7,'器材已归位。配制用量、质量和体积读数均已记录。','重新实验']
  };
  const order=Object.keys(data);
  function metric(label,value){return {label,value};}
  function control(id,label,min,max,step,value,unit) {return {id,label,min,max,step,value,unit};}
  function ui(){
    const key=s.key,[i,instruction,button]=data[key],busy=!!motion;
    const actions=[{id:key==='done'?'again':key,label:busy?'操作中…':button,primary:true,disabled:busy}];
    const controls=[];
    if(key==='calculate')actions.push({id:'extraWater',label:'2.5 g 盐 + 50 mL 水'});
    if(key==='salt')controls.push(control('dose','秤盘中的氯化钠',0,4,.1,s.dose,' g'));
    if(key==='drop')controls.push(control('water','滴管调节后的水量',45,50,.1,s.water,' mL'));
    if(key==='portion'&&!busy)controls.push(control('sample','准备倒出的体积',10,25,1,s.sample,' mL'));
    if(key==='density')controls.push(control('answer','计算得到的密度',.98,1.08,.001,s.answer,' g/mL'));
    let metrics=[metric('配制目标','50 g'),metric('溶质质量分数','5%')];
    if(i===1)metrics=[metric('电子秤',display||'0.00 g'),metric('目标盐量','2.50 g')];
    if(i===2||i===3)metrics=[metric('氯化钠','2.50 g'),metric('量取的水',s.water.toFixed(1)+' mL')];
    if(i>=4)metrics=[metric('总质量 m₁',s.m1===null?'待测':s.m1.toFixed(2)+' g'),metric('余量 m₂',s.m2===null?'待测':s.m2.toFixed(2)+' g'),metric('体积 V',s.V===null?'待测':s.V.toFixed(1)+' mL')];
    if(i===2&&busy)metrics[1]=metric('量筒','正在移液');
    const measureTube=!busy&&['fill','drop','pour','portion','residual','volume'].includes(key);
    const readout=measureTube?{kind:'volume',value:tube.volume,division:1,max:50}:null;
    ctx.ui({title:sections[i],step:i+1,total:8,instruction,actions,controls,metrics,readout,
      note:i>=6?'ρ = (m₁ − m₂) / V。读数为本次仿真的测量值。':i===0?'质量分数 = 溶质质量 ÷ 溶液质量 × 100%':'本台配制 50 g、5% 的盐水，用于后续密度测量。'});
    targets.forEach(t=>{t.userData.action='';});
    let t=({inspect:pan,paper:pan,tare:scale.children[scale.children.length-1],salt:pan,transfer:pan,fill:tube.wall,drop:tube.wall,pour:tube.wall,stir:rodEnd,full:pan,portion:cup.wall,residual:pan,volume:tube.wall})[key];
    if(t&&!busy)t.userData.action=key;
  }
  function read(v){const next=v.toFixed(2)+' g';if(display!==next){display=next;lcd.change(next);}}
  function next(){s.key=order[order.indexOf(s.key)+1];ui();}
  function begin(name,duration,draw,finish){
    motion={name,duration,time:0,draw,finish};ui();draw(0);
  }
  function linkedStream(a,b){
    const d=b.clone().sub(a);stream.visible=true;stream.position.copy(a).add(b).multiplyScalar(.5);
    stream.scale.y=d.length();stream.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());
  }
  function pour(from,to,fromStart,toStart,amount,fromSet,toSet){
    const origin=from.g.position.clone(),dest=to.g.position.clone();
    const sign=dest.x<=origin.x?1:-1;
    const theta=sign*(from===tube?1.52:1.37);
    // Keep the lowered lip above the receiving vessel throughout the liquid transfer.
    const lip=new T.Vector3(-sign*(from.r+(sign>0?.044:0)),from.h,0);
    const rotated=lip.clone().applyAxisAngle(new T.Vector3(0,0,1),theta);
    const target=dest.clone().add(new T.Vector3(sign*to.r*.20,to.h+.17,0)).sub(rotated);
    begin('pour',1.9,p=>{
      const q=Math.min(1,p/.27,(1-p)/.27),u=Math.max(0,Math.min(1,(p-.27)/.46)),ease=q*q*(3-2*q);
      from.g.position.lerpVectors(origin,target,ease);from.g.rotation.z=theta*ease;
      fromSet(fromStart-amount*u);toSet(toStart+amount*u);
      if(p>.27&&p<.73){
        const a=from.g.localToWorld(lip.clone()),b=to.g.localToWorld(new T.Vector3(0,to.bottom+(toStart+amount*u)*to.span/to.capacity+.012,0));
        root.worldToLocal(a);root.worldToLocal(b);linkedStream(a,b);
      }else stream.visible=false;
    },()=>{from.g.position.copy(origin);from.g.rotation.z=0;fromSet(fromStart-amount);toSet(toStart+amount);stream.visible=false;next();});
  }
  function weigh(value,register){
    const origin=cup.g.position.clone();
    begin('weigh',.85,p=>{cup.g.position.lerpVectors(origin,panPos,p);cup.g.position.y+=Math.sin(p*Math.PI)*.25;},()=>{
      read(value);register();next();
    });
  }
  function reset(){
    motion=null;Object.assign(s,{key:'inspect',dose:0,water:0,sample:15,answer:1,m1:null,m2:null,V:null});
    jar.position.copy(jarHome);jar.rotation.z=0;jarCap.visible=true;read(0);cup.g.position.copy(cupHome);tube.g.position.copy(tubeHome);cup.g.rotation.z=tube.g.rotation.z=0;
    cupFill(0);tubeFill(0);crystals.visible=cupSalt.visible=false;cupSalt.scale.setScalar(1);
    stream.visible=false;paper.position.set(-.65,.014,-.47);paper.rotation.set(0,-.12,0);paper.visible=true;
    rod.position.set(.55,.03,.68);rod.rotation.set(0,0,-Math.PI/2);
    pipette.position.set(1.42,.32,-.24);pipette.rotation.z=-.26;ui();
  }
  function act(id,value){
    if(motion)return;
    const key=s.key;
    if(key==='done'&&id==='again'){reset();return;}
    if(key==='calculate'&&id==='extraWater'){ctx.toast('50 g 包含氯化钠和水。先从溶液总质量中减去溶质质量。');return;}
    if(id==='dose'&&key==='salt'&&Number.isFinite(value)){
      s.dose=Math.round(Math.max(0,Math.min(4,value))*10)/10;crystals.visible=s.dose>0;
      crystals.scale.setScalar(Math.cbrt(s.dose/2.5));read(s.dose);ui();return;
    }
    if(id==='water'&&key==='drop'&&Number.isFinite(value)){
      s.water=Math.round(Math.max(45,Math.min(50,value))*10)/10;tubeFill(s.water);ui();return;
    }
    if(id==='sample'&&key==='portion'&&Number.isFinite(value)){s.sample=Math.round(Math.max(10,Math.min(25,value)));ui();return;}
    if(id==='answer'&&key==='density'&&Number.isFinite(value)){s.answer=Math.round(Math.max(.98,Math.min(1.08,value))*1000)/1000;ui();return;}
    if(id!==key)return;
    switch(key){
      case 'paper':paper.position.copy(panPos);paper.position.y+=.005;paper.rotation.set(0,0,0);read(.32);break;
      case 'tare':read(0);break;
      case 'salt':if(s.dose!==2.5){ctx.toast(s.dose<2.5?'盐量偏少，请继续取样。':'盐量偏多，请取出少量样品。');return;}break;
      case 'transfer':{
        const start=paper.position.clone(),above=cupHome.clone().add(new T.Vector3(-.16,.84,0));
        begin('saltTransfer',1.45,p=>{
          const u=Math.min(1,p/.57);paper.position.lerpVectors(start,above,u);paper.position.y+=.19*Math.sin(u*Math.PI);
          paper.rotation.z=-1.05*Math.max(0,(p-.52)/.48);crystals.visible=p<.82;cupSalt.visible=p>=.82;
        },()=>{paper.visible=false;read(0);next();});return;
      }
      case 'fill':{
        const lip=new T.Vector3(.103,.70,0),tilt=-1.08;
        const target=tubeHome.clone().add(new T.Vector3(0,tube.h+.18,0))
          .sub(lip.clone().applyAxisAngle(new T.Vector3(0,0,1),tilt));
        jarCap.visible=false;
        begin('fillWater',1.5,p=>{
          const q=Math.min(1,p/.27,(1-p)/.23),u=Math.max(0,Math.min(1,(p-.27)/.50));
          jar.position.lerpVectors(jarHome,target,q);jar.rotation.z=tilt*q;tubeFill(45*u);
          if(p>.27&&p<.77){
            const a=root.worldToLocal(jar.localToWorld(lip.clone()));
            linkedStream(a,tubeHome.clone().add(new T.Vector3(0,tube.bottom+45*u*tube.span/tube.capacity,0)));
          }else stream.visible=false;
        },()=>{jar.position.copy(jarHome);jar.rotation.z=0;jarCap.visible=true;s.water=45;
          pipette.position.set(1.07,1.63,.12);pipette.rotation.z=-.1;next();});return;
      }
      case 'drop':if(s.water!==47.5){ctx.toast(s.water<47.5?'液面偏低，再逐滴加水。':'液面偏高，用滴管吸出少量水。');return;}
        pipette.position.set(1.42,.32,-.24);pipette.rotation.z=-.26;break;
      case 'pour':pour(tube,cup,47.5,0,47.5,tubeFill,cupFill);return;
      case 'stir':
        begin('stir',2.2,p=>{
          rod.rotation.z=.16;rod.position.set(cupHome.x+Math.cos(p*24)*.11,.49,cupHome.z+Math.sin(p*24)*.11);
          cupSalt.scale.setScalar(Math.max(.001,1-p));cupFill(47.5+(solutionVol-47.5)*p);
        },()=>{cupSalt.visible=false;rod.position.set(.55,.03,.68);rod.rotation.z=-Math.PI/2;next();});return;
      case 'full':weigh(glassMass+50,()=>s.m1=glassMass+50);return;
      case 'portion':
        // The sample is poured toward the beaker's spout (local negative x).
        read(0);
        begin('arrangeSample',.55,p=>{
          cup.g.position.lerpVectors(panPos,cupHome,p);cup.g.position.y+=.21*Math.sin(p*Math.PI);
          tube.g.position.lerpVectors(tubeHome,new T.Vector3(-.34,0,.76),p);tube.g.position.y+=.20*Math.sin(p*Math.PI);
        },()=>pour(cup,tube,solutionVol,0,s.sample,cupFill,tubeFill));return;
      case 'residual':{
        const value=Math.round((glassMass+50-s.sample*sampleDensity)*100)/100;
        weigh(value,()=>s.m2=value);return;
      }
      case 'volume':s.V=s.sample;break;
      case 'density':{
        const correct=Math.round((s.m1-s.m2)/s.V*1000)/1000;
        if(s.answer!==correct){ctx.toast('先算取样质量 '+(s.m1-s.m2).toFixed(2)+' g，再除以 '+s.V.toFixed(1)+' mL。');return;}break;
      }
      case 'clean':
        cup.g.position.copy(cupHome);tube.g.position.copy(tubeHome);cupFill(0);tubeFill(0);read(0);next();
        ctx.complete('已配制 50 g 质量分数为 5% 的氯化钠溶液。用两次称量和 '+s.V.toFixed(1)+' mL 取样体积，测得本次模拟密度为 '+s.answer.toFixed(3)+' g/mL。');return;
    }
    next();
  }
  function update(dt){
    if(!motion)return;
    const m=motion;m.time=Math.min(m.duration,m.time+Math.max(0,dt));m.draw(m.time/m.duration);
    if(m.time>=m.duration){motion=null;m.finish();}
  }
  function dispose(){
    const geo=new Set();root.traverse(o=>{if(o.geometry)geo.add(o.geometry);});
    geo.forEach(g=>g.dispose());textures.forEach(t=>t.dispose());materials.forEach(m=>m.dispose());root.removeFromParent();
  }
  reset();return {act,update,reset,dispose,targets};
};
