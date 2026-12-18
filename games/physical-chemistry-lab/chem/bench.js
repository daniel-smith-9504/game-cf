// Interactive bench. Coordinates are in scene units; the vessel capacity is calibrated separately.
window.makeChemBench = function(canvas, reagents, solidColors) {
  'use strict';
  const T=THREE;
  let renderer;
  try { renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'low-power'}); }
  catch (_) {
    renderer=new LabSoftwareRenderer();
    const replacement=renderer.domElement;
    for(const a of canvas.attributes) replacement.setAttribute(a.name,a.value);
    canvas.replaceWith(replacement); canvas=replacement;
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));
  renderer.outputColorSpace=T.SRGBColorSpace;
  renderer.toneMapping=T.ACESFilmicToneMapping; renderer.toneMappingExposure=1.0;
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(36,1,.028,65);
  makeRoom(renderer,scene); labDaylight(scene);
  const v=(x,y,z)=>new T.Vector3(x,y,z);
  const mat=(color,settings={})=>new T.MeshStandardMaterial({color,roughness:.45,...settings});
  const glass=new T.MeshPhysicalMaterial({color:0xe4f5fa,roughness:.10,metalness:.11,transparent:true,opacity:.075,side:T.DoubleSide,clearcoat:1,envMapIntensity:1.4,depthWrite:false});
  glass.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      float grazing=pow(1.0-clamp(abs(dot(normalize(normal),normalize(vViewPosition))),0.0,1.0),2.8);
      diffuseColor.a=clamp(opacity+.67*grazing,0.0,.89);
      outgoingLight=mix(outgoingLight,vec3(.14,.32,.35),.58*grazing);
      #include <opaque_fragment>`);
  };
  const edge=mat(0xbad4d7,{metalness:.28,roughness:.22,transparent:true,opacity:.76});
  const steel=mat(0x9ba9ac,{metalness:.72,roughness:.29}), dark=mat(0x25393c), ivory=mat(0xe0e2d9), teal=mat(0x276c6b), rubber=mat(0x4c4144);
  const group=(parent,x=0,y=0,z=0)=>{const o=new T.Group();o.position.set(x,y,z);parent.add(o);return o;};
  const mesh=(parent,geo,m,x=0,y=0,z=0)=>{const o=new T.Mesh(geo,m);o.position.set(x,y,z);parent.add(o);return o;};
  const cube=new T.BoxGeometry(1,1,1),sphere=new T.SphereGeometry(1,12,8), unitRod=new T.CylinderGeometry(1,1,1,12);
  const box=(p,x,y,z,w,h,d,m)=>{const o=mesh(p,cube,m,x,y,z);o.scale.set(w,h,d);return o;};
  function cyl(p,x,y,z,top,base,h,m,open=false){return mesh(p,new T.CylinderGeometry(top,base,h,32,1,open),m,x,y,z);}
  function round(p,x,y,z,sx,sy,sz,m){const o=mesh(p,sphere,m,x,y,z);o.scale.set(sx,sy,sz);return o;}
  function ring(p,x,y,z,r,w,m){const o=mesh(p,new T.TorusGeometry(r,w,8,44),m,x,y,z);o.rotation.x=Math.PI/2;return o;}
  function align(o,a,b,r){const delta=v(0,0,0).subVectors(b,a);o.position.copy(a).lerp(b,.5);o.scale.set(r,Math.max(.00001,delta.length()),r);o.quaternion.setFromUnitVectors(v(0,1,0),delta.normalize());}
  function rod(p,a,b,r,m){const o=mesh(p,unitRod,m);align(o,a,b,r);return o;}
  function lathe(p,points,m){return mesh(p,new T.LatheGeometry(points.map(([y,r])=>new T.Vector2(r,y)),48),m);}
  function label(p,top,bottom,w,h,x,y,z,background='#f6f3e8',wrapRadius=0){
    const c=document.createElement('canvas');c.width=512;c.height=192;const g=c.getContext('2d');
    if(background){g.fillStyle=background;g.fillRect(0,0,512,192);g.fillStyle='#285350';g.fillRect(0,0,512,10);}
    g.textAlign='center';g.fillStyle='#182d32';g.font=background?'bold 57px sans-serif':'bold 124px sans-serif';g.fillText(top,256,background?86:134,490);
    g.font='38px sans-serif';g.fillText(bottom,256,150,482);
    const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
    const geo=wrapRadius?new T.CylinderGeometry(wrapRadius,wrapRadius,h,20,1,true,-w/(2*wrapRadius),w/wrapRadius):new T.PlaneGeometry(w,h);
    return mesh(p,geo,new T.MeshBasicMaterial({map,side:T.FrontSide,toneMapped:false,transparent:!background,depthWrite:!!background}),x,y,z);
  }
  const contactCanvas=document.createElement('canvas');contactCanvas.width=contactCanvas.height=96;
  const cp=contactCanvas.getContext('2d'),shadowGrad=cp.createRadialGradient(48,48,2,48,48,48);
  shadowGrad.addColorStop(0,'rgba(25,30,26,.45)');shadowGrad.addColorStop(.65,'rgba(25,30,26,.22)');shadowGrad.addColorStop(1,'rgba(25,30,26,0)');cp.fillStyle=shadowGrad;cp.fillRect(0,0,96,96);
  const contactMap=new T.CanvasTexture(contactCanvas);
  function contact(p,x,y,z,w,d){
    const m=new T.MeshBasicMaterial({map:contactMap,transparent:true,depthWrite:false});
    const o=mesh(p,new T.PlaneGeometry(w,d),m,x,y,z);o.rotation.x=-Math.PI/2;o.renderOrder=-1;
  }
  const chipGeo=new T.IcosahedronGeometry(1,0);
  const rgb=a=>new T.Color('rgb('+a.slice(0,3).map(Math.round).join(',')+')');
  const sampleMats=new Map();
  function sampleMat(r){if(!sampleMats.has(r.id))sampleMats.set(r.id,mat(rgb(r.color),{roughness:r.solid ? .58:.27,metalness:['Zn','Na','FeMetal','MgMetal','AlMetal','CuMetal'].includes(r.id) ? .38:0}));return sampleMats.get(r.id);}
  function specimen(parent,r,x,y,z,scale=1){
    const m=sampleMat(r);
    let o;
    if(r.id==='KNO3'){
      o=cyl(parent,x,y,z,.006,.008,.049,m);o.rotation.z=.84+x*4;o.rotation.x=.35+z*8;
    }else if(r.id==='CuMetal'||r.id==='AlMetal')o=box(parent,x,y,z,.076,.009,.034,m);
    else if(r.id==='MgMetal'){o=ring(parent,x,y,z,.023,.005,m);o.rotation.x=1.15;}
    else {o=mesh(parent,chipGeo,m,x,y,z);const k=r.id==='Na' ? .021:.014;o.scale.set(k*1.3,k,k*.85);o.rotation.set(.32,x*13,.15);}
    o.scale.multiplyScalar(scale);return o;
  }
  // Electric ceramic hotplate, with its heating indicator tied to the engine.
  const station=group(scene,.22,0,.25);
  contact(station,0,.004,0,1.20,1.02);
  box(station,0,.086,0,.89,.14,.78,teal);
  for(const x of [-.34,.34])for(const z of [-.26,.26])cyl(station,x,.015,z,.045,.05,.03,rubber);
  box(station,0,.178,0,.84,.045,.74,ivory);
  const dial=cyl(station,.25,.094,.405,.046,.046,.037,dark);dial.rotation.x=Math.PI/2;
  const lamp=round(station,-.26,.096,.403,.013,.013,.006,mat(0x46645d));
  label(station,'恒温加热板','HEATING PLATE',.29,.079,-.025,.091,.397);
  const vessel=group(station,0,.202,0);
  contact(vessel,0,.001,0,.65,.65);
  const shell=[[.0,.012],[.008,.236],[.030,.270],[.073,.281],[.13,.27],[.48,.118],[.515,.084],[.55,.078],[.752,.078],[.760,.089]];
  lathe(vessel,[...shell,[.767,.081],[.757,.074],[.55,.073],[.515,.079],[.483,.115],[.13,.263],[.073,.272],[.029,.260],[.012,.025]],glass).renderOrder=8;
  ring(vessel,0,.763,0,.085,.0065,edge).renderOrder=9;ring(vessel,0,.027,0,.264,.0045,edge).renderOrder=8;
  // Use the vessel's internal profile for BOTH the graduations and liquid volume.
  const {profile,radius,height}=ChemVessel;
  // Short graduations and etched values follow the conical wall.
  for(const ml of [50,100,150,200,250]){
    const y=height(ml),r=radius(y)+.011;
    rod(vessel,v(r*.58,y,r*.84),v(r*.76,y,r*.69),.0028,dark);
    const mark=label(vessel,String(ml),ml===250?'mL':'',.082,.055,r*.31,y+.004,r*.98,null);
    mark.rotation.y=.28;mark.renderOrder=9;
  }
  const hazeColor=new T.Color();
  const liquidMat=new T.MeshBasicMaterial({color:0xabcfd7,transparent:true,opacity:.52,depthWrite:false,side:T.DoubleSide,toneMapped:false});
  const levels=profile.map(()=>new T.Vector2(1,0));levels.push(new T.Vector2(1,0),new T.Vector2(0,0));
  const liquid=mesh(vessel,new T.LatheGeometry(levels,44),liquidMat);liquid.renderOrder=3;liquid.frustumCulled=false;
  const pos=liquid.geometry.attributes.position;
  // An annular meniscus makes even a shallow colourless layer visible.
  const meniscus=ring(vessel,0,0,0,1,.009,liquidMat);meniscus.renderOrder=4;
  let prevMl=-1;
  function fill(ml){
    const y=height(ml);
    if(Math.abs(ml-prevMl)>.001||ml===0&&prevMl!==0){
      prevMl=ml; liquid.visible=ml>.001;meniscus.visible=liquid.visible;meniscus.position.y=y;meniscus.scale.setScalar(radius(y));
      for(let j=0;j<=44;j++){
        const a=j*Math.PI*2/44;
        for(let i=0;i<levels.length;i++){
          const h=i<profile.length?Math.min(y,profile[i][0]):y;
          const r=i===levels.length-1?0:radius(h);
          pos.setXYZ(j*levels.length+i,Math.sin(a)*r,h,Math.cos(a)*r);
        }
      }
      pos.needsUpdate=true;liquid.geometry.computeVertexNormals();
    }
    return y;
  }
  const toolBase=group(scene,1.07,0,-.15);
  box(scene,1.28,.018,.15,.55,.032,.41,ivory);box(scene,1.28,.074,-.04,.54,.12,.026,dark);
  box(toolBase,0,.023,0,.58,.046,.33,dark);for(const x of [-.24,.24])rod(toolBase,v(x,.04,0),v(x,.57,0),.012,steel);
  box(toolBase,0,.53,0,.54,.025,.12,teal);
  const tools={},slots={pour:1.02,drop:.91,spoon:1.10,forceps:1.26,gas:1.47};
  for(const method of Object.keys(slots))tools[method]=group(scene);
  const measure=tools.pour;
  lathe(measure,[[0,.053],[.006,.056],[.32,.056],[.327,.061]],glass).renderOrder=6;
  cyl(measure,0,.005,0,.08,.08,.01,ivory);ring(measure,0,.325,0,.057,.003,edge);
  for(let i=1;i<9;i++)rod(measure,v(.015,.033*i,.056),v(i%2 ? .030:.041,.033*i,.045),.0018,dark);
  const measured=cyl(measure,0,0,0,.05,.05,1,mat(0xcadfea,{transparent:true,opacity:.56,depthWrite:false}));measured.renderOrder=3;
  const pip=tools.drop;
  lathe(pip,[[0,.002],[.035,.007],[.075,.014],[.265,.014],[.28,.009]],glass).renderOrder=6;
  const column=cyl(pip,0,.11,0,.007,.004,.11,liquidMat.clone());
  round(pip,0,.32,0,.028,.059,.028,mat(0xa85151));
  const spoon=tools.spoon;rod(spoon,v(0,.0,0),v(.015,.37,0),.007,steel);round(spoon,0,0,0,.029,.008,.048,steel);
  const forceps=tools.forceps;
  for(const sign of [-1,1]){rod(forceps,v(sign*.012,0,0),v(sign*.024,.12,0),.005,steel);rod(forceps,v(sign*.024,.12,0),v(sign*.003,.91,0),.006,steel);}
  const tube=tools.gas;rod(tube,v(0,0,0),v(0,.78,0),.008,edge);
  rod(tube,v(0,.78,0),v(.07,.85,0),.009,edge);rod(tube,v(.07,.85,0),v(.34,.85,0),.012,rubber);
  const rodGlass=rod(vessel,v(.033,.06,0),v(.005,.87,0),.008,edge);
  // The apparatus is illuminated independently of the switch controlling its heat.
  const stirRest=group(toolBase);rod(stirRest,v(-.2,.055,.10),v(.25,.055,.12),.008,edge);
  const streams=Array.from({length:profile.length+1},()=>{const o=mesh(vessel,unitRod,liquidMat.clone());o.renderOrder=4;return o;});
  // A gas syringe has a visible source, plunger and hose leading to the delivery tube.
  const gasSupply=group(scene,1.10,.33,-.40);
  const barrel=cyl(gasSupply,0,0,0,.058,.058,.34,glass,true);barrel.rotation.z=Math.PI/2;
  const gasPiston=box(gasSupply,.10,0,0,.018,.096,.096,rubber);
  const gasShaft=box(gasSupply,.20,0,0,.16,.012,.012,steel);
  for(const x of [-.12,.12]){rod(gasSupply,v(x,-.30,0),v(x,-.057,0),.012,steel);box(gasSupply,x,-.312,0,.10,.022,.10,dark);}
  const hosePath=new T.CatmullRomCurve3([v(0,0,0),v(.1,0,0),v(.2,.1,0),v(.3,.1,0)]);
  const hoseParts=Array.from({length:12},()=>mesh(scene,unitRod,rubber));
  const drops=Array.from({length:9},()=>round(vessel,0,0,0,.008,.010,.008,liquidMat.clone()));
  const bubbles=Array.from({length:24},()=>round(vessel,0,0,0,.008,.008,.008,edge));
  const transferPiece=mesh(vessel,chipGeo,mat(0x777777));
  // Model solid phases independently, including deposits and unreacted stock.
  const grains=new T.InstancedMesh(chipGeo,mat(0xffffff,{roughness:.76}),300);grains.count=0;grains.frustumCulled=false;vessel.add(grains);
  const temp=new T.Object3D(),col=new T.Color(),metalBodies=new Map();
  for(const [id,species] of [['CuMetal','copper'],['AlMetal','metalAl'],['MgMetal','metalMg'],['Zn','metalZn'],['chalk','caco3'],['CaO','quicklime'],['KNO3','kno3Crystal'],['carbon','carbon']]){
    const r=reagents.find(x=>x.id===id);
    const node=group(vessel);const chunks=[];
    for(let k=0;k<3;k++)chunks.push(specimen(node,r,-.09+k*.07,.037+k*.004,.025*Math.sin(k*2),1.65));
    metalBodies.set(id,{node,chunks,species});
  }
  const sodiumModels=[];
  const sodiumMetal=mat(0xc9d1d8,{metalness:.42,roughness:.22});
  const bubbleFilm=new T.MeshBasicMaterial({color:0xcce4ec,transparent:true,opacity:.65,wireframe:false,depthWrite:false});
  function sodiumAtSurface(S,y){
    while(sodiumModels.length<S.sodiumPieces.length){
      const node=group(vessel);
      const bead=mesh(node,sphere.clone(),sodiumMetal);
      const gas=Array.from({length:6},()=>mesh(node,sphere,bubbleFilm));
      const trail=Array.from({length:10},()=>mesh(node,sphere,new T.MeshBasicMaterial({
        color:0xea418e,transparent:true,opacity:.2,depthWrite:false
      })));
      for(const item of [...gas,...trail])item.renderOrder=5;
      sodiumModels.push({node,bead,gas,trail});
    }
    sodiumModels.forEach(({node,bead,gas,trail},i)=>{
      const piece=S.sodiumPieces[i];
      node.visible=!!piece;if(!piece)return;
      const span=radius(y),r=.017*Math.cbrt(piece.remaining);
      const x=piece.x*span,z=piece.z*span;
      const cy=piece.reacting ? y-r*.32 : .021+r*.78;
      const melt=Math.min(1,piece.age/.38);
      if(bead.userData.melt!==melt){
        const original=sphere.attributes.position,shape=bead.geometry.attributes.position;
        for(let j=0;j<shape.count;j++){
          const u=original.getX(j),v=original.getY(j),w=original.getZ(j);
          const block=.81/Math.max(Math.abs(u),Math.abs(v),Math.abs(w));
          const scale=block+(1-block)*melt;
          shape.setXYZ(j,u*scale,v*scale,w*scale);
        }
        shape.needsUpdate=true;bead.geometry.computeVertexNormals();bead.userData.melt=melt;
      }
      bead.position.set(x,cy,z);bead.scale.setScalar(r);
      gas.forEach((o,k)=>{
        o.visible=piece.reacting;if(!o.visible)return;
        const life=(piece.age*3.9+k/gas.length)%1,theta=k*2.4+piece.phase;
        const drift=r*(.8+life*.9);
        o.position.set(x+Math.cos(theta)*drift,y+r*(life*.40-.12),z+Math.sin(theta)*drift);
        o.scale.setScalar(r*(.12+.25*life));
      });
      trail.forEach((o,k)=>{
        const mark=piece.trail[k];o.visible=!!mark;if(!mark)return;
        const life=Math.min(1,(piece.age-mark.time)/.82);
        o.position.set(mark.x*span,y+.0002,mark.z*span);
        o.scale.set(.015+life*.025,.0017,.012+life*.019);
        o.material.opacity=.34*(1-life);
      });
    });
  }
  function phases(S,y){
    let count=0;
    for(const [id,color] of Object.entries(solidColors)){
      let amount=S.species[id]||0;
      if(id==='metalMg'||id==='metalAl')continue;
      if([...metalBodies].some(([stock,record])=>record.species===id&&S.contents[stock]))continue;
      if(amount<=1e-8)continue;
      const number=Math.min(75,Math.max(3,Math.ceil(Math.sqrt(amount)*70)));
      const particles=S.precip.filter(p=>p.tag===id);
      col.copy(rgb(color));
      for(let k=0;k<number&&count<grains.instanceMatrix.count;k++,count++){
        const a=k*2.39996,h=.025+((k%4)*.004);
        const normalized=(k*.61803)%1;
        const particle=particles.length?particles[k%particles.length]:null;
        const suspended=particle&&!particle.rest ? (S.stir>0 ? .92:.62) : 0;
        const yy=h+Math.max(0,y-h)*suspended*normalized;
        const rr=radius(yy)*.88*Math.sqrt(normalized);
        temp.position.set(rr*Math.cos(a),yy,rr*Math.sin(a));temp.rotation.set(a*.4,a,a*.2);
        temp.scale.setScalar(.007+Math.min(.008,amount*.006));temp.updateMatrix();
        grains.setMatrixAt(count,temp.matrix);grains.setColorAt(count,col);
      }
    }
    grains.count=count;grains.instanceMatrix.needsUpdate=true;if(grains.instanceColor)grains.instanceColor.needsUpdate=true;
    for(const [id,{node,chunks,species}] of metalBodies){
      const n=S.species[species]||0;
      node.visible=!!S.contents[id]&&n>1e-8;
      const perChunk={chalk:.5,CaO:.25,KNO3:.5,carbon:.5,CuMetal:.5,AlMetal:.5,MgMetal:.5,Zn:1}[id];
      chunks.forEach((o,k)=>{o.visible=k<Math.min(3,S.contents[id]||0,Math.ceil(n/perChunk));});
      if(id==='Zn'&&S.deposit&&solidColors[S.deposit]){
        for(const o of chunks)o.material=matForDeposit(S.deposit);
      }else if(id==='Zn')for(const o of chunks)o.material=sampleMat(reagents.find(r=>r.id==='Zn'));
    }
  }
  const depositMats=new Map();
  function matForDeposit(id){if(!depositMats.has(id))depositMats.set(id,mat(rgb(solidColors[id]),{metalness:.4}));return depositMats.get(id);}
  const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
  function machinery(S,ml,dose){
    const p=S.pour,t=p?p.t/p.dur:0,reach=ease((t-.14)/.17)*(1-ease((t-.76)/.11));
    const progress=ease((t-.33)/.41);
    const y=fill(ChemVessel.visibleVolume(ml,p,dose));
    const c=S.color;liquidMat.color.copy(rgb(c));liquidMat.opacity=Math.min(.97,.23+c[3]*.92);
    // Suspended solids scatter light; withdrawal of a precipitate clears the suspension.
    let suspended=0;hazeColor.setRGB(0,0,0);
    for(const grain of S.precip){
      if(grain.rest||!grain.tag||!solidColors[grain.tag]||S.contents.chalk&&grain.tag==='caco3')continue;
      const tint=solidColors[grain.tag];
      hazeColor.r+=tint[0];hazeColor.g+=tint[1];hazeColor.b+=tint[2];suspended++;
    }
    if(suspended&&ml>0){
      const cloud=Math.min(.73,1-Math.exp(-suspended*4/Math.max(4,ml)));
      hazeColor.multiplyScalar(1/(suspended*255)).convertSRGBToLinear();
      liquidMat.color.lerp(hazeColor,cloud);liquidMat.opacity+=(.96-liquidMat.opacity)*cloud;
    }
    lamp.material.color.setHex(S.heating?0xe97435:0x46645d);
    rodGlass.visible=S.stir>0;stirRest.visible=!rodGlass.visible;
    if(rodGlass.visible){const a=S.time*5;align(rodGlass,v(.07*Math.cos(a),Math.max(.026,y*.23),.07*Math.sin(a)),v(.025*Math.cos(a),.91,.025*Math.sin(a)),.008);}
    for(const [kind,obj] of Object.entries(tools)){
      obj.rotation.set(0,0,0);obj.position.set(slots[kind],kind==='pour' ? .002:.05,kind==='pour' ? .29:-.07);
      if(kind==='forceps'||kind==='gas'||kind==='spoon'){obj.rotation.x=-1.33;obj.position.z=.30;}
      if(kind==='drop'){obj.position.y=.245;obj.position.z=-.15;}
    }
    measured.visible=false;column.visible=false;streams.forEach(o=>o.visible=false);transferPiece.visible=false;drops.forEach(o=>o.visible=false);
    const mouth=.762, worldHeight=vessel.position.y+station.position.y;
    if(p){
      const r=p.r,kind=p.method,obj=tools[kind],color=rgb(r.color);
      const home=obj.position.clone(),homeRotation=obj.quaternion.clone();
      const base=v(station.position.x,worldHeight,station.position.z);
      const tx=kind==='pour' ? .065:kind==='forceps' ? .017:0;
      const target=kind==='gas'?(ml>0?Math.max(.027,y-.044):.48):kind==='spoon' ? .718:kind==='forceps'?(r.id==='Na'&&ml>0?y+.019:.042):mouth+.045;
      const tipY=mouth+.105+reach*(target-mouth-.105);
      obj.rotation.set(0,0,0);obj.position.copy(base).add(v(tx,tipY,0));
      if(kind==='pour'){
        obj.rotation.z=(.45+1.24*reach+.19*progress)*reach;
        const spout=v(-.056,.325,0).applyQuaternion(obj.quaternion);
        obj.position.sub(spout);
        measured.visible=progress<.995;
        // Liquid in the tilted cylinder has a horizontal free surface. Clip its
        // cross section in vessel coordinates and integrate the remaining volume.
        cylinderFill(obj.rotation.z,1-progress,color);
        if(t>.33&&t<.74){
          const points=[v(.065,tipY,0)];
          for(let i=profile.length-1;i>=0;i--){const [h,r]=profile[i];if(h<=y)break;points.push(v(r-.003,h,0));}
          points.push(v(radius(y)-.003,y,0));
          for(let i=1;i<points.length;i++){const o=streams[i-1];align(o,points[i-1],points[i],.004);o.visible=true;o.material.color.copy(color);}
        }
      }else if(kind==='drop'){
        column.visible=true;column.material.color.copy(color);
        for(const [i,start] of [.34,.53].entries()){
          const k=(t-start)/.16;
          if(k>=0&&k<1){
            const o=drops[i];o.visible=true;o.material.color.copy(color);o.scale.set(.0065,.008,.0065);
            o.position.set(0,tipY-k*k*(tipY-y),0);
          }
        }
      }else if(kind==='spoon'){
        obj.rotation.z=-(.12+progress*1.05);
        for(let i=0;i<drops.length;i++){
          const k=Math.max(0,(t-.36-i*.012)/.28);
          const o=drops[i];o.visible=k<1;o.material.color.copy(color);o.material.opacity=1;
          o.scale.setScalar(.0045);o.position.set(.012*Math.sin(i*3),tipY-k*k*(tipY-y),.014*Math.cos(i*3));
        }
      }else if(kind==='forceps'){
        transferPiece.visible=t<.55;transferPiece.material=sampleMat(r);
        transferPiece.position.set(tx,tipY-.01,0);
        transferPiece.scale.set(r.id==='CuMetal'||r.id==='AlMetal' ? .009:.015,.019,.01);
      }
      const travel=ease(t/.14)*(1-ease((t-.87)/.13));
      obj.position.lerp(home,1-travel);obj.position.y+=Math.sin(Math.PI*travel)*.20;
      obj.quaternion.slerp(homeRotation,1-travel);
      if(transferPiece.visible){
        const attached=obj.localToWorld(v(0,-.011,0));transferPiece.position.copy(vessel.worldToLocal(attached));
      }
    }
    const gasActive=p?.method==='gas';
    gasPiston.position.x=.10-(gasActive ? .10*progress:0);gasShaft.position.x=gasPiston.position.x+.10;
    gasSupply.updateWorldMatrix(true,false);tools.gas.updateWorldMatrix(true,false);
    const a=gasSupply.localToWorld(v(-.17,0,0)),b=tools.gas.localToWorld(v(.34,.85,0));
    hosePath.points=[a,a.clone().add(v(-.08,.16,-.04)),b.clone().add(v(.07,-.04,0)),b];
    for(let i=0;i<hoseParts.length;i++)align(hoseParts[i],hosePath.getPoint(i/12),hosePath.getPoint((i+1)/12),.009);
    const gasWet=p?.method==='gas'&&ml>0&&reach>.98&&t<.76;
    const reactive=S.bubbleRate+S.znBubble+(S.temp>=98&&S.heating?1:0);
    for(let i=0;i<bubbles.length;i++){
      const o=bubbles[i],gas=gasWet&&i<5;
      o.visible=y>.022&&(gas||i<Math.min(24,Math.ceil(reactive*8))&&reactive>.045);
      if(!o.visible)continue;
      const age=(S.time*(gas?2.4:1.43)+i*.387)%1,baseY=gas?Math.max(.024,y-.044):.023;
      const spread=gas ? .01:Math.min(.115,radius(y)*.67);
      o.position.set(spread*Math.sin(i*5.39+age*.25),baseY+(y-baseY)*age,spread*Math.cos(i*3.21));
      o.scale.setScalar(.003+age*.005);
    }
    phases(S,y);
    sodiumAtSurface(S,y);
  }
  // Mesh the fluid left in an open 25 mL graduated cylinder. Each vertical
  // column is clipped by the same world-horizontal plane; solve for the fill.
  const sliceCount=36, liquidPositions=[], liquidIndices=[];
  for(let j=0;j<=sliceCount;j++){
    const a=2*Math.PI*j/sliceCount;
    for(const [radius,top] of [[0,0],[.050,0],[.050,1],[0,1]])liquidPositions.push(Math.cos(a)*radius,top*.30,Math.sin(a)*radius);
    if(j<sliceCount)for(let k=0;k<3;k++){const b=j*4+k;liquidIndices.push(b,b+4,b+1,b+1,b+4,b+5);}
  }
  measured.geometry.dispose();
  const fluidGeo=new T.BufferGeometry();measured.geometry=fluidGeo;
  fluidGeo.setAttribute('position',new T.Float32BufferAttribute(liquidPositions,3));fluidGeo.setIndex(liquidIndices);measured.frustumCulled=false;
  measured.material.side=T.DoubleSide;
  function cylinderFill(tilt,fraction,color){
    // Clip a closed cylinder with a horizontal plane using a fixed sample mesh.
    // March around its footprint along the gravity direction (valid at all tilts).

    const c=Math.cos(tilt),s=Math.sin(tilt),r=.05,h=.30;

    let low=-.39,high=.39;
    const portion=(x,level)=>Math.abs(c)<.00001?Number(s*x<=level):Math.max(0,Math.min(1,(level-s*x)/(c*h)));
    for(let k=0;k<13;k++){
      const mid=(low+high)/2;let sum=0;
      for(let a=0;a<24;a++)for(let b=0;b<4;b++){
        const x=r*Math.sqrt((b+.5)/4)*Math.cos(a*Math.PI/12);
        const u=portion(x,mid);sum+=c>=0?u:1-u;
      }
      if(sum/96<fraction*.8)low=mid;else high=mid;
    }
    const attr=fluidGeo.attributes.position;
    for(let j=0;j<=sliceCount;j++)for(let k=0;k<4;k++){
      const id=j*4+k,x=liquidPositions[3*id],z=liquidPositions[3*id+2];
      const u=portion(x,(low+high)/2);
      const y=c>=0?(k<2?0:h*u):(k<2?h*u:h);
      attr.setXYZ(id,x,y+.01,z);
    }
    attr.needsUpdate=true;fluidGeo.computeVertexNormals();measured.material.color.copy(color);
  }
  const aim=v(0,0,0);
  let yaw=.22,pitch=.28,distance=2.4,mode='bench',width=0,heightPx=0,dirty=true,lastPaint=-1000;
  function view(which){
    mode=which;const aspect=(canvas.clientWidth||800)/(canvas.clientHeight||500);
    if(which==='mouth'){aim.copy(station.position).add(v(0,.80,0));yaw=.15;pitch=.27;distance=1.34;}
    else if(which==='room'){aim.set(-.12,.45,-.06);yaw=.30;pitch=.29;distance=Math.max(3.45,4.85/aspect);}
    else{aim.copy(station.position).add(v(0,.69,0));yaw=.23;pitch=.28;distance=Math.max(2.50,1.88/aspect);}
    document.querySelectorAll('[data-chem-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.chemView===mode)));
    dirty=true;
  }
  document.querySelectorAll('[data-chem-view]').forEach(b=>b.onclick=()=>view(b.dataset.chemView));
  const pointers=new Map();
  let moved=false,lastGap=0,downX=0,downY=0;
  function orbit(dx,dy){yaw-=dx*.008;pitch=Math.max(.07,Math.min(1.17,pitch+dy*.006));dirty=true;}
  function zoom(f){distance=Math.max(.96,Math.min(5.3,distance*f));dirty=true;}
  function gap(){const a=[...pointers.values()];return a.length===2?Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y):0;}
  canvas.onpointerdown=e=>{if(e.button!==0)return;canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pointers.size===1){downX=e.clientX;downY=e.clientY;moved=false;}else moved=true;lastGap=gap();};
  canvas.onpointermove=e=>{const prev=pointers.get(e.pointerId);if(!prev)return;
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(pointers.size===1){if(Math.hypot(e.clientX-downX,e.clientY-downY)>4)moved=true;if(moved)orbit(e.clientX-prev.x,e.clientY-prev.y);}
    else{const g=gap();if(g>0&&lastGap>0)zoom(lastGap/g);lastGap=g;}};
  canvas.onpointerup=e=>{pointers.delete(e.pointerId);};
  canvas.onpointercancel=e=>{pointers.delete(e.pointerId);moved=true;};
  canvas.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(Math.max(-120,Math.min(120,e.deltaY))*.002));},{passive:false});
  canvas.onkeydown=e=>{const keys={ArrowLeft:[12,0],ArrowRight:[-12,0],ArrowUp:[0,10],ArrowDown:[0,-10]};
    if(keys[e.key]){e.preventDefault();orbit(...keys[e.key]);}else if(e.key==='+'||e.key==='=')zoom(.9);else if(e.key==='-')zoom(1.1);else if(e.key==='Home'){e.preventDefault();view('bench');}};
  function resize(){
    width=canvas.clientWidth;heightPx=canvas.clientHeight;if(!width||!heightPx)return;
    if(renderer.isSoftwareRenderer){const k=Math.min(1,620/width,440/heightPx);renderer.setSize(width*k,heightPx*k);}
    else renderer.setSize(width,heightPx,false);
    camera.aspect=width/heightPx;camera.updateProjectionMatrix();dirty=true;
  }
  view('bench');
  let lastState=null;
  function render(state,volume,dose,now){
    if(width!==canvas.clientWidth||heightPx!==canvas.clientHeight)resize();
    const active=state.pour||state.stir>0||state.heating||state.running||state.bubbleRate>.04||state.sodiumPieces.some(p=>p.reacting)||state.precip.some(p=>!p.rest);
    const stateKey=[volume,...state.color.map(c=>Math.round(c*255)/255),state.temp.toFixed(1),Object.values(state.species).join(','),Boolean(active)].join('|');
    if(!dirty&&!active&&lastState===stateKey)return;
    if(!dirty&&now-lastPaint<(renderer.isSoftwareRenderer?85:32))return;
    lastState=stateKey;lastPaint=now;dirty=false;
    camera.position.set(aim.x+distance*Math.sin(yaw)*Math.cos(pitch),aim.y+distance*Math.sin(pitch),aim.z+distance*Math.cos(yaw)*Math.cos(pitch));
    camera.lookAt(aim);machinery(state,volume,dose);renderer.render(scene,camera);
  }
  return {canvas,render,view,resize};
};
