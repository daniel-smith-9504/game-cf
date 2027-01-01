// Emberwake surface library. All state is visual and keyed by the actual render object.
// The shared atlas is sRGB: deck / tarred planks / end grain / painted steel.
window.createMarineMaterials=function(T,{stock,liner,hullPoint,hullBeamShader,boardMillimeters,waveHeight,clock,redraw,lowQuality}){
 const V=T.Vector3,states=new WeakMap(),finishes=new WeakMap(),paints=new Map();
 const atlas={value:null},house={value:null},ready={value:false};
 let pending;
 function load(){
  if(pending)return pending;
  const source=document.getElementById('marine-atlas');
  if(!source)return Promise.resolve(false);
  pending=new Promise((resolve,reject)=>{
   const script=document.createElement('script');
   script.src=source.dataset.src;
   script.onload=async()=>{
    try{
     const image=new Image();image.src=window.emberwakeOakAtlas;
     const detail=new Image();detail.src=window.emberwakeHouseAtlas;
     delete window.emberwakeOakAtlas;delete window.emberwakeHouseAtlas;
     await Promise.all([image.decode(),detail.decode()]);
     if(detail.width!==512||detail.height!==512)throw Error('house atlas');
     if(image.width!==1024||image.height!==1024)throw Error('atlas');
     const texture=new T.Texture(image);
     texture.name='oak-steel';texture.colorSpace=T.SRGBColorSpace;
     texture.flipY=false;texture.needsUpdate=true;
     const pilot=new T.Texture(detail);
     pilot.name='pilot-house';pilot.colorSpace=T.SRGBColorSpace;
     pilot.flipY=false;pilot.anisotropy=4;pilot.needsUpdate=true;
     house.value=pilot;atlas.value=texture;ready.value=true;resolve(true);redraw();
    }catch(e){reject(e)}
    finally{script.remove()}
   };
   script.onerror=()=>{script.remove();reject(Error('atlas'))};
   document.head.append(script);
  }).catch(()=>{pending=null;return false});
  return pending;
 }
 // Use rest coordinates on the real cuttable hull, before the existing wet
 // film, exposed wood, armor, and scorch passes.
 const racerSurface=`
  if(!lining&&metalLayer<.5){
   float t=clamp(panelUV.x/5.61+.5,0.,1.),u=1.-t;
   float v=onDeck?panelUV.y*.5+.5:(.56+.28*(t*t*t*t+.45*u*u*u*u*u)-panelUV.y)/1.2;
   vec2 stYacht=vec2(8.5+1007.*t,(onDeck?8.5:384.5)+(onDeck?359.:183.)*clamp(v,0.,1.))/1024.;
   bool keel=seaCoord.z<-.5;
   timber=keel?vec3(.006512,.016807,.031896):texture2D(racerPaint,stYacht).rgb;
   vec2 mr=racerDetailed?texture2D(racerMR,stYacht).gb:vec2(.42,.07);
   dryRough=keel?.47:mr.x;
   dryMetal=keel?.09:mr.y;
  }`;
 const wood=`
  vec2 panelUV=seaCoord.xy;
  bool onDeck=seaCoord.z>.5, lining=panelUV.x>10.;
  float metalLayer=onDeck?cladding.x:(seaCoord.z<-.5?cladding.z:cladding.y);
  vec2 tile=lining?vec2(0.,.5):onDeck?vec2(0.):vec2(.5,0.);
  vec2 st=lining?panelUV/.53:onDeck?vec2(.41+panelUV.x/4.35,.5+panelUV.y/2.21)
      :vec2(.36+panelUV.x/4.85,.84-panelUV.y/1.77);
  vec3 oak=texture2D(marineSheet,tile+.006+.488*abs(mod(st+1.,2.)-1.)).rgb;
  vec3 timber=lining?oak*vec3(1.25,1.08,.87):onDeck?oak*vec3(.87,1.12,1.39):
    mix(oak*vec3(1.65,1.55,1.45),diffuseColor.rgb*(.34+oak*7.),.23+.71*smoothstep(.24,.55,diffuseColor.r));
#ifdef FISHING_SURFACE
  if(!lining){
   if(onDeck){
    float value=dot(timber,vec3(.30,.56,.14));
    timber=mix(timber,vec3(1.17,1.07,.95)*value,.24);
   }else{
    float z=clamp(panelUV.x/6.9+.5,0.,1.);
    float bow=z*z*z*z,aft=1.-z;
    float down=.94+.37*(bow+.45*aft*aft*aft*aft*aft)-panelUV.y;
    float patina=clamp(.38+5.9*oak.g,.42,1.6);
    vec3 coat=vec3(.024,.193,.17);
    float seam=smoothstep(.12,.14,down)-smoothstep(.205,.216,down);
    coat=mix(coat,vec3(.89,.74,.45),seam);
    coat=mix(coat,vec3(.20,.039,.021),1.-smoothstep(.10,.138,panelUV.y));
    float scuff=smoothstep(.17,.32,oak.r)*(1.-seam);
    timber=mix(coat*patina,oak*1.28,.44*scuff);
   }
  }
#elif defined(LINER_SURFACE)
  if(!lining){
   if(onDeck)timber*=vec3(1.10,1.12,1.1);
   else{
    float t=clamp(panelUV.x/8.1+.5,0.,1.),u=1.-t;
    float below=.99+.23*(t*t*t*t+.45*u*u*u*u*u)-panelUV.y;
    float grain=clamp(.46+oak.g*5.3,.5,1.44);
    vec3 coat=mix(vec3(.246,.028,.014),vec3(.018,.046,.082),smoothstep(.106,.14,panelUV.y));
    float lightRail=1.-smoothstep(.05,.075,below);
    float gold=1.-smoothstep(.017,.027,abs(below-.178));
    coat=mix(coat,vec3(.89,.73,.49),lightRail);
    coat=mix(coat,vec3(.85,.51,.15),gold);
    timber=coat*grain;
   }
  }
#endif
  float dryRough=roughness,dryMetal=metalness;
  // STOCK_HULL
  if(marineReady&&metalLayer<.5)diffuseColor.rgb=timber;
 `;
 // Reuse the existing oak sample. Only damaged hulls compile this branch.
 const cutFinish=`
  float brightEdge=0.;
  if(lining||edgeWear>0.){
   float skinDepth=onDeck?coatDepth.x:(seaCoord.z<-.5?coatDepth.z:coatDepth.y);
   float grain=clamp(oak.r*1.45+oak.g,.0,1.);
   float raw=lining?1.:smoothstep(.26,.71,edgeWear*(.72+.72*grain));
   if(!lining)diffuseColor.rgb*=1.-.37*smoothstep(.0,.24,edgeWear);
   float core=lining?clamp(edgeWear,0.,1.):0.;
   float steelSkin=metalLayer>.5?(lining?1.-smoothstep(skinDepth*.7,skinDepth+.015,core):1.):0.;
   vec3 fibres=mix(vec3(.34,.109,.026),vec3(1.,.72,.365),grain);
   fibres*=1.-.60*core;
   vec3 bevel=vec3(.72,.85,.95)*(.90+.17*grain);
   diffuseColor.rgb=mix(diffuseColor.rgb,mix(fibres,bevel,steelSkin),raw);
   brightEdge=steelSkin*raw;
  }
 `;
 const wet=`
  vec2 grid=vec2(panelUV.x/filmSize.x+.5,onDeck?.5+.5*panelUV.y/max(.01,beamAt(panelUV.x/filmSize.x+.5)):
              (panelUV.y+filmSize.z)/filmSize.w);
  vec4 history=readFilm(grid);
  float moisture=(lining||(metalLayer>.5&&!(factoryIron&&onDeck)))?0.:(onDeck?history.b:seaCoord.w<0.?history.r:history.g);
  float filmMix=smoothstep(0.,.96,moisture);
  if(onDeck&&!lining&&metalLayer<.5&&history.a>0.){
   float scorch=history.a*(1.12+.42*(oak.r-oak.g)-.53*oak.g);
   diffuseColor.rgb*=mix(vec3(1.),vec3(.57,.24,.105),smoothstep(.02,.31,scorch));
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.009,.008,.007)+oak*.075,smoothstep(.18,.59,scorch));
  }
  diffuseColor.rgb*=mix(vec3(1.),vec3(.39,.43,.48),filmMix);
 `;
 const washGLSL=`
  ${hullBeamShader?.()??`float fairBreadth(float t,float stern){
    return t<.59?stern+(1.-stern)*sin(t/.59*1.57079633):pow(max(0.,cos((t-.59)/.41*1.57079633)),1.04);
  }`}
  uniform vec4 filmSize;
  uniform float sternFactor;
  uniform sampler2D marineFilm;
  float beamAt(float t){
   return filmSize.y*max(.014,fairBreadth(t,sternFactor));
  }
  vec4 readFilm(vec2 p){
   return texture2D(marineFilm,(clamp(p,0.,1.)*vec2(31.,23.)+.5)/vec2(32.,24.));
  }
 `;
 const wall=`
  vec3 axis=abs(normalize(wallNormal));
  vec2 st=axis.z>.85?wallPoint.xy/1.4:axis.x>.85?wallPoint.zy/1.4:
       vec2(wallPoint.x+wallPoint.y,wallPoint.z)*2.5;
  vec2 tile=vec2(0.,max(axis.x,axis.z)>.85?0.:.5);
  st=st*vec2(.55,.89)+vec2(.47,.16);
  if(marineReady)diffuseColor.rgb=texture2D(marineSheet,tile+.006+.488*abs(mod(st+1.,2.)-1.)).rgb*vec3(.85,.82,.75);
 `;
 const wallBurn=`
  float t=clamp(.5+wallPoint.z/filmSize.x,0.,1.);
  float y=deckY.x+deckY.y*(pow(t,4.)+.45*pow(1.-t,5.));
  if(factoryIron&&wallPoint.y>y-.022){
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.084,.091,.096),smoothstep(y-.022,y-.008,wallPoint.y));
  }
  if(wallPoint.y>y-.18){
   float soot=readFilm(vec2(t,.5+.5*wallPoint.x/beamAt(t))).a;
   diffuseColor.rgb*=1.-.94*smoothstep(.02,.53,soot)*smoothstep(y-.18,y-.035,wallPoint.y);
  }
 `;
 // Roles 0/10 = red/green container, 1..3 and 11..13 = separate roof
 // boards on each level, 4 wall, 5/8 side/end pane, 6 frame, 7 floor.
 // 9 = deck hatch, 14..16 = single-level fishing roof.
 // +20 for pre-expanded baked panes, +40 for the passenger atlas in the same batch.
 const paint=`
  float design=floor((paintCoord.z+.5)/40.);
  bool saloon=design==1.&&linerReady;
  float panelID=mod(floor(paintCoord.z+.5),20.);
  bool fishRoof=panelID>=14.;
  float role=fishRoof?panelID-13.:mod(panelID,10.);
  vec2 pq=paintCoord.xy,cell=vec2(0.,1.);
  vec3 tint=vec3(1.);
  float faceRough=.69,faceMetal=.045;
  if(saloon){
   // All three roof strips form one sheet. Use the long deck below as
   // a plain promenade, never print a second skylight under the wheelhouse.
   if(role>8.5){
    cell=vec2(0.);
    pq=vec2(.04+.14*pq.x,.06+.86*pq.y);
    tint=vec3(.32,.16,.072);faceRough=.73;
   }else if(role<3.5){
    if(paintCoord.w>.6){
     cell=vec2(0.);
     pq.y=(role-1.+pq.y)/3.;
     if(panelID>10.){
      pq.x=.036+.132*abs(pq.x*2.-1.);
      tint=vec3(.97,.93,.84);
     }else{
      float dy=pq.y-.5;
      pq.y=.5+sign(dy)*min(abs(dy)*1.33,.395+.246*(abs(dy)-.295));
      faceRough=.4;
     }
    }else{
     pq=vec2(.11+.78*pq.x,.62+.375*pq.y);
     faceMetal=.09;
    }
   }else if(role<4.5){
    tint=vec3(.99,.98,.92);
   }else if(role==5.||role==8.){
    cell=vec2(1.,0.);
    // Short and long faces have different window pitches.
    if(role==5.)pq.x=abs(mod(pq.x*3.,2.)-1.);
    faceRough=.22;faceMetal=.12;
    tint=vec3(1.1,1.38,1.59);
   }else if(role==6.){
    pq=vec2(.045+.16*pq.x,.05+.53*pq.y);
   }else{
    pq=vec2(.17+.65*pq.x,.88+.11*pq.y);
   }
  }else if(role<.5){
   cell=vec2(1.);
   tint=panelID>9.?vec3(.69,1.14,1.07):vec3(.91,1.04,1.);
   faceMetal=.19;faceRough=.64;
  }else if(role>8.5){
   cell=vec2(0.);
   pq=paintCoord.w>.6?.237+.526*pq:vec2(.21,.08);
   tint=vec3(.58,.61,.55);faceMetal=.28;faceRough=.58;
  }else if(role<3.5){
   if(paintCoord.w>.6){
    cell=vec2(0.);
    pq.y=(role-1.+pq.y)/3.;
    if(fishRoof){
     float x=pq.x-.5;
     pq.x=.5+sign(x)*min(abs(x)*1.10,.26+.90*(abs(x)-.235));
    }else if(panelID>9.)pq.x=.04+.18*abs(2.*pq.x-1.);
    else{
     float x=pq.x-.5;
     pq.x=.5+sign(x)*min(abs(x)*1.88,.285+.606*(abs(x)-.145));
    }
    tint=vec3(1.14,1.23,1.22);
   }else pq=vec2(.12+.76*pq.x,.1+.82*pq.y);
  }else if(role<4.5)tint*=.93;
  else if(role<5.5||role>7.5){
   cell=vec2(1.,0.);
   float glass=smoothstep(.062,.088,min(min(pq.x,pq.y),min(1.-pq.x,1.-pq.y)));
   faceRough=mix(.48,.2,glass);faceMetal=.1;
   tint+=glass*vec3(.13,.32,.48);
  }else if(role<6.5)pq=vec2(.03+.45*pq.x,.06+.69*pq.y);
  else pq=vec2(.1+.8*pq.x,.82+.09*pq.y);
  vec2 tileUV=(cell+.009+.982*clamp(pq,0.,1.))*.5;
  vec3 steel=saloon?texture2D(saloonMap,tileUV).rgb:texture2D(pilotAtlas,tileUV).rgb;
  ${stock?.house??''}
  if(fishRoof&&paintCoord.w>.6){
   float enamel=smoothstep(.008,.035,steel.b-steel.r);
   steel=mix(steel,vec3(5.*steel.g,.73*steel.g,.185*steel.b),enamel);
  }
  if(role<.5&&panelID>9.)steel=mix(vec3(dot(steel,vec3(.47,.42,.11))),steel,.08);
 `;
 // Existing oxidation shows around the boundary. Fresh exposed metal stays bright.
 const exposedSteel=`
  float wear=clamp(caseWear+.38*(.30-steel.g),0.,1.);
  float bare=smoothstep(.19,.39,wear);
  float oxide=1.-smoothstep(.28,.53,wear);
  vec3 scratch=vec3(.25,.31,.35)*(.49+steel.g*1.68);
  vec3 stain=mix(vec3(.043,.012,.005),vec3(.46,.124,.019),clamp(steel.r+wear*.4,0.,1.));
  scratch=mix(scratch,vec3(.69,.8,.88),smoothstep(1.,1.52,caseWear));
  diffuseColor.rgb=mix(diffuseColor.rgb,mix(scratch,stain,oxide),bare);
 `;
 function bind(mat,kind,state=null,worn=false){
  const base=mat.onBeforeCompile,baseKey=mat.customProgramCacheKey();
  const live=!!state?.film;
  finishes.set(mat,kind);
  // Wall grain and soot use the shared atlas and the individual hull film.
  // Hull paint, model and saw type never enter the wall shader. A recentered
  // half uses the same program with its own longitudinal translation.
  // Hull offsets move film sampling on the CPU. Both cut hulls use
  // the same UVs, cutWear and uniforms in the vertex/fragment programs.
  const wallSurface=kind==='wall';
  mat.customProgramCacheKey=wallSurface?()=>[baseKey,'marine','wall',+live,+worn].join('/'):
   ()=>[baseKey,'marine',kind,+live,+worn,kind!=='wood'&&!!state?.offset,kind==='wood'&&!!state?.cuts,!!state?.fishing,!!state?.liner,state?.stock?(state.stock.trimaran?4:state.stock.racer?3:state.stock.saw?2:1):0].join('/');
  mat.onBeforeCompile=(shader,renderer)=>{
   base.call(mat,shader,renderer);
   const u=shader.uniforms;
   if(stock)Object.assign(u,stock.uniforms);
   u.factoryIron={value:false};
   if(!wallSurface&&state?.stock)Object.assign(u,state.stock.params);
   u.marineSheet=atlas;u.marineReady=ready;
   if(live)Object.assign(u,state.film.uniforms);
   let decl='',assign='',body='',rough='',metal='',fragment='';
   if(kind==='wood'){
    decl='varying vec4 seaCoord;';
    if(!shader.vertexShader.includes('attribute float deckFace;'))
     shader.vertexShader='attribute float deckFace;\n'+shader.vertexShader;
    u.floatX={value:state?.lateral??0};
    shader.vertexShader='uniform float floatX;\n'+shader.vertexShader;
    assign='seaCoord=vec4(uv,deckFace,position.x-floatX);';
    u.cladding=state?.armor??{value:new V()};
    fragment=(state?.fishing?'\n#define FISHING_SURFACE\n':state?.liner?'\n#define LINER_SURFACE\n':'')+'uniform vec3 cladding;';
    if(state?.stock?.racer)fragment+='uniform sampler2D racerPaint,racerMR;uniform bool racerDetailed;';
    const trial=state?.stock?.trimaran;
    if(trial)fragment+='uniform sampler2D trimaranAtlas;';
    const surface=state?.stock?wood.replace('// STOCK_HULL',trial?.surface??(state.stock.racer?racerSurface:state.stock.saw?stock.sawHull:stock.hull)):wood;
    const finish=live?(trial?wet.replace(/vec2 grid=[^;]+;/,trial.grid):wet):'';
    body=surface+finish;
    if(state?.stock){rough='roughnessFactor=dryRough;';metal='metalnessFactor=dryMetal;'}
    if(live)rough+='roughnessFactor=mix(roughnessFactor,.315,filmMix);';
    if(state?.cuts){
     shader.vertexShader='attribute float cutWear;\n'+shader.vertexShader;
     decl+='varying float edgeWear;';
     assign+='edgeWear=cutWear;';
     fragment+='uniform vec3 coatDepth;';u.coatDepth=state.depth;
     body=surface+cutFinish+finish;
     rough+='roughnessFactor=mix(roughnessFactor,.31,brightEdge);';
     metal+='metalnessFactor=mix(metalnessFactor,.57,brightEdge);';
    }
   }else if(kind==='wall'){
    decl='varying vec3 wallPoint,wallNormal;';
    assign='wallPoint=position; wallNormal=normal;';
    u.wallShift={value:state?.offset??0};
    shader.vertexShader='uniform float wallShift;\n'+shader.vertexShader;
    assign+='wallPoint.z-=wallShift;';
    body=wall+(live?wallBurn:'');
    if(live)fragment='uniform vec2 deckY;';
   }else{
    u.pilotAtlas=house;
    u.saloonMap=liner?.map??{value:null};u.linerReady=liner?.ready??{value:false};
    fragment='uniform sampler2D pilotAtlas,saloonMap;uniform bool linerReady;';
    decl='varying vec4 paintCoord;';
    shader.vertexShader='attribute float coatRole;\n'+shader.vertexShader;
    assign=`
     vec2 panel=vec2(uv.x,1.-uv.y);
     if(mod(coatRole,10.)<.5&&abs(normal.y)>.5)panel=vec2(1.-uv.y,uv.x);
     paintCoord=vec4(panel,coatRole,normal.y);
     float localRole=mod(coatRole,40.);
     // Only the visible edging extends into the open lintel. Physics uses position.
     if(localRole==5.)transformed*=vec3(1.,1.14,1.27);
     if(localRole==8.){
      transformed.x*=1.2;
      transformed.y=position.y*1.51+.368*abs(position.y);
     }
    `;
    body=paint;
    if(kind==='hotCase'){
     // Thermal vertex colours already contain the glow and the cooled crust.
     u.paintLoss={get value(){return state.loss}};
     fragment+='uniform float paintLoss;';
     body+=`
      if(marineReady){
       float rib=clamp(.23+steel.r*3.32,.29,1.18);
       float scaleLoss=smoothstep(.35,1.05,paintLoss);
       diffuseColor.rgb*=mix(rib,1.,scaleLoss);
       totalEmissiveRadiance*=mix(rib,1.,scaleLoss);
      }
     `;
    }else{
     body+='if(marineReady)diffuseColor.rgb=steel*tint;';
     rough='roughnessFactor=faceRough;';metal='metalnessFactor=faceMetal;';
    }
    if(worn){
     decl+='varying float caseWear;';
     shader.vertexShader='attribute float exposedPaint;\n'+shader.vertexShader;
     assign+='caseWear=exposedPaint;';
     body+=`if(marineReady)diffuseColor.rgb*=vColor.rgb;`;
     if(kind==='scarCabin'){
      body+=`
       float torn=smoothstep(.12,.71,caseWear);
       vec3 breach=role==5.||role==8.?vec3(.41,.64,.68):vec3(.34,.16,.056);
       diffuseColor.rgb=mix(diffuseColor.rgb,breach*vColor.rgb,torn);
       faceRough=mix(faceRough,.92,torn);
      `;
     }else{
      body+=exposedSteel;
      rough+='roughnessFactor=mix(roughnessFactor,mix(.56,.93,oxide),bare);';
      metal+='metalnessFactor=mix(metalnessFactor,mix(.52,.03,oxide),bare);';
     }
    }
   }
   shader.vertexShader=decl+'\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+assign);
   shader.fragmentShader=decl+'uniform bool marineReady,factoryIron;uniform sampler2D marineSheet;'+
    (stock&&!wallSurface&&(state?.stock||kind!=='wood')?stock.common:'')+
    (!wallSurface&&state?.stock?'uniform vec4 dims,finishInfo,seatXZ;uniform vec3 hullTone,railTone,deckTone;uniform vec2 markBase;':'')+fragment+
    (live?washGLSL:'')+'\n'+shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+body)
    .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n'+rough)
    .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\n'+metal);
  };
 }
 // 32 longitudinal sections. Share rest samples, never a vessel's history.
 const sections=new WeakMap(),point=new V();
 function stations(plan){
  if(sections.has(plan))return sections.get(plan);
  const profile=plan.flares??[.08,.58,.84,.88,.96,1,1];
  const rows=Array.from({length:32},(_,i)=>{
   const at=(side,r,flare)=>hullPoint(plan,i/31,side,0,plan.deck-plan.draft*(1-r),r,flare);
   return [at(-1,0,profile[0]),at(-1,.48,profile[2]),at(-1,1,1),at(0,1,1),
           at(1,1,1),at(1,.48,profile[2]),at(1,0,profile[0])];
  });
  sections.set(plan,rows);
  return rows;
 }
 function makeFilm(mesh,plan,offset,inherited,lateral){
  const columns=stations(plan),heads=new Float32Array(7);
  const bytes=new Uint8Array(32*24*4),levels=new Float32Array(bytes.length);
  if(inherited){bytes.set(inherited.bytes);levels.set(inherited.levels)}
  const texture=new T.DataTexture(bytes,32,24,T.RGBAFormat);
  texture.minFilter=texture.magFilter=T.LinearFilter;
  texture.needsUpdate=true;
  const uniforms={
   marineFilm:{value:texture},
   filmSize:{value:new T.Vector4(plan.length,plan.beam/2,plan.draft-plan.deck,plan.draft+plan.rise)},
   sternFactor:{value:plan.platform?-1:plan.stern},deckY:{value:new T.Vector2(plan.deck,plan.rise)}
  };
  const step=T.MathUtils.smoothstep,mix=T.MathUtils.lerp;
  let last=null,changed=false,dry=1,dirty=false,burns=[];
  function refreshBurns(){
   const next=(mesh.userData.scars??[]).filter(m=>m.kind==='burn'&&m.deck&&!m.metal&&m.thermal);
   if(!next.length&&!burns.length)return;
   burns=next;dirty=true;
  }
  function stamp(){
   for(let k=3;k<bytes.length;k+=4)bytes[k]=0;
   for(const m of burns){
    const heat=step(m.thermal.loss,.08,.8);
    for(let i=0;i<32;i++){
     const row=columns[i];
     if(Math.abs(row[3].z-m.p.z)>m.r*1.32)continue;
     for(let j=0;j<24;j++){
      point.lerpVectors(row[2],row[4],j/23);point.x+=lateral;
      const weight=heat*(1-step(point.distanceTo(m.p)/m.r,.19,1.32));
      const slot=(i+j*32)*4+3;
      bytes[slot]=Math.max(bytes[slot],Math.round(255*weight));
     }
    }
   }
   dirty=false;texture.needsUpdate=true;
  }
  function touch(k,contact){
   levels[k]=Math.max(contact,levels[k]*dry);
   const q=Math.round(255*levels[k]);
   if(q!==bytes[k]){bytes[k]=q;changed=true}
  }
  function update(){
   if(dirty)stamp();
   const now=clock(),dt=last===null?0:now-last;
   if(last!==null&&dt>=0&&dt<(lowQuality()?.1:.05))return;
   last=now;dry=Math.exp(-Math.max(0,dt)/3.1);changed=false;
   const samples=mesh.parent?.userData.deckWash?.bands[mesh.userData.trimaranWash??(lateral>0?1:0)]?.samples;
   for(let i=0;i<32;i++){
    const row=columns[i];
    for(let j=0;j<7;j++){
     point.copy(row[j]);point.x+=lateral;point.z+=offset;point.applyMatrix4(mesh.matrixWorld);
     heads[j]=waveHeight(point.x,point.z)-point.y;
    }
    const ix=samples?2*Math.floor(i*samples.length/64):0;
    const left=samples?.[ix].reach??0,right=samples?.[ix+1].reach??0;
    const depth=row[2].y+plan.draft-plan.deck;
    for(let j=0;j<24;j++){
     const f=j/23,slot=(i+j*32)*4;
     const a=Math.min(1,f*(plan.draft+plan.rise)/depth),b=a<.48?a/.48:(a-.48)/.52;
     const port=a<.48?mix(heads[0],heads[1],b):mix(heads[1],heads[2],b);
     const star=a<.48?mix(heads[6],heads[5],b):mix(heads[5],heads[4],b);
     const top=f<.5?mix(heads[2],heads[3],f*2):mix(heads[3],heads[4],f*2-1);
     touch(slot,step(port,-.065,.018));touch(slot+1,step(star,-.065,.018));
     touch(slot+2,Math.max(step(left-f,0,.065),step(right+f-1,0,.065),step(top,-.015,.04)));
    }
   }
   if(changed)texture.needsUpdate=true;
  }
  function reset(){bytes.fill(0);levels.fill(0);last=null;burns=[];dirty=false;texture.needsUpdate=true}
  return {uniforms,texture,bytes,levels,update,refreshBurns,reset,flush(){if(dirty)stamp()}};
 }
 function plating(state,d){
  const ratio=(layer,mm=0)=>mm/(mm+boardMillimeters(state.plan,layer));
  state.armor.value.set(+!!d.deckIronThickness,+!!d.ironThickness,+!!d.bottomIron);
  state.depth.value.set(ratio('deck',d.deckIronThickness),ratio('side',d.ironThickness),ratio('bottom',d.bottomIron));
 }
 function armor(group){
  const d=group.userData;
  const floor=states.get(d.platformFloor);
  if(floor)plating(floor,d);
  for(const shape of d.contactShapes??[]){
   const state=states.get(shape.mesh);
   if(state)plating(state,d);
  }
 }
 function shell(mesh,plan,data,source=null,center=0){
  load();
  const offset=(source?.offset??0)-center;
  const state={plan,offset,stock:source?.stock??plan.trimaranPaint??data?.stockFinish,lateral:source?.lateral??mesh.userData.floatX??0,fishing:source?.fishing??!!data?.fishingFinish,liner:source?.liner??!!data?.linerFinish,
   cuts:!!source,armor:{value:source?source.armor.value.clone():new V()},
   depth:{value:source?source.depth.value.clone():new V()}};
  if(!source)plating(state,data);
  states.set(mesh,state);
  if(source?.film||data?.parts||data?.marineOpponent){
   source?.film?.flush();
   const film=state.film=makeFilm(mesh,plan,offset,source?.film,state.lateral);
   mesh.onBeforeRender=film.update;
   mesh.material.addEventListener('dispose',()=>film.texture.dispose());
  }
  bind(mesh.material,'wood',state);
  return state;
 }
 function panel(skin,m){
  const state=states.get(skin);
  if(state)bind(m.material,'wall',state);
 }
 // Bulkhead coordinates are retained when the solid plate is re-cut. The
 // finish also works on uncoated ships and the two independent wreck halves.
 const wallMarks=new WeakMap();
 function bulkheadFinish(mesh,steel){
  const mat=mesh.material,base=mat.onBeforeCompile,key=mat.customProgramCacheKey();
  const marks=Array.from({length:6},()=>new T.Vector4(0,0,0,0));
  wallMarks.set(mesh,{marks,sites:[]});
  mat.customProgramCacheKey=()=>key+'/bulkhead/'+Number(steel);
  mat.onBeforeCompile=(shader,renderer)=>{
   base.call(mat,shader,renderer);
   shader.uniforms.bulkMarks={value:marks};
   const decl='varying vec3 bulkP,bulkN;\n';
   shader.vertexShader=decl+shader.vertexShader.replace('#include <begin_vertex>',
    '#include <begin_vertex>\nbulkP=position;bulkN=normal;');
   shader.fragmentShader=decl+'uniform vec4 bulkMarks[6];\n'+shader.fragmentShader.replace('#include <alphatest_fragment>',`
    #include <alphatest_fragment>
    vec3 bAxis=abs(normalize(bulkN));
    vec2 bUV=bAxis.z>.72?bulkP.xy:bAxis.x>.72?bulkP.zy:bulkP.xz;
    float row=bUV.y*${steel?'2.8':'5.7'};
    float joint=abs(fract(row+.018)-.5);
    float aa=min(.24,fwidth(row));
    float edge=1.-smoothstep(.008,.025+aa,joint);
    float tone=fract(sin(dot(floor(vec2(row+.518,bUV.x*.38)),vec2(18.1,31.5)))*413.9);
    ${steel?`
    vec2 bolt=fract(bUV*vec2(3.1,2.8)+vec2(.5,.12))-.5;
    float rivet=1.-smoothstep(.033,.058+aa,length(bolt));
    diffuseColor.rgb=mix(vec3(.071,.111,.136),vec3(.145,.206,.22),tone)
        *(1.-.48*edge)+vec3(.14,.144,.13)*rivet;`:`
    float grain=sin(84.*bUV.y+sin(8.*bUV.x+tone*5.)+1.5*sin(17.*bUV.y));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.29,.136,.055),.23)*
       (.84+.29*tone+.115*grain*(1.-smoothstep(.04,.16,aa))-.51*edge);`}
    float charred=0.;
    for(int i=0;i<6;i++){
      vec4 spot=bulkMarks[i];
      if(spot.w>0.)charred=max(charred,1.-smoothstep(.32*spot.w,spot.w,distance(spot.xyz,bulkP)));
    }
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.022,.014,.011),.94*charred);
   `);
  };
  if(steel){mat.metalness=.46;mat.roughness=.64}
 }
 function bulkheadMark(mesh,site,point,radius){
  const state=wallMarks.get(mesh);if(!state)return;
  const {marks,sites}=state;
  let i=sites.indexOf(site);
  if(i<0){
   if(sites.length===marks.length){sites.shift();marks.push(marks.shift())}
   i=sites.push(site)-1;
  }
  marks[i].set(point.x,point.y,point.z,radius);
 }
 function casePaint(material){
  material.roughness=.63;material.metalness=.16;
  bind(material,'paint');
 }
 function paintGeometry(mesh){
  const g=mesh.geometry;
  g.setAttribute('coatRole',new T.BufferAttribute(new Uint16Array(g.attributes.position.count).fill(mesh.userData.coatRole),1));
 }
 function bridge(group,templates,batch){
  const offset=40*(group.userData.stockFinish?.code??(group.userData.linerFinish?1:0));
  const apply=(m,role)=>crate(m,templates.get(m.geometry),batch,role+offset);
  for(const level of group.userData.cabins){
   level.roof.forEach((m,i)=>apply(m,(group.userData.fishingFinish?14:level.below?1:11)+i));
   apply(level.floor,7);
   for(const wall of level.walls){
    apply(wall,4);
    for(const m of wall.children){
     if(m.geometry?.type!=='BoxGeometry')continue;
     const {width,depth}=m.geometry.parameters;
     apply(m,width<=.03?5:depth<=.04?8:6);
    }
   }
  }
 }
 // A baked fleet or wreck uses ship-space positions. Expand trim in the
 // original pane axes first and mark the baked role so it is not applied twice.
 function panePoint(role,p){
  role%=40;
  if(role===5){p.z*=1.27;p.y*=1.14}
  if(role===8){p.x*=1.2;p.y=p.y*1.51+.368*Math.abs(p.y)}
  return p;
 }
 function crate(mesh,template,batch,role=mesh.position.z>0?0:10){
  mesh.userData.coatRole=role;
  paintGeometry(mesh);
  const source=mesh.material;
  if(!paints.has(source)){
   const mat=source.clone();
   casePaint(mat);paints.set(source,mat);
  }
  mesh.material=template.material=paints.get(source);
  template.batch=template.coatedBatch??batch;
 }
 function damage(mesh){
  const d=mesh.userData;
  if(d.hullSkin){
   const state=states.get(mesh);
   if(state){
    state.film?.refreshBurns();
    const cuts=!!d.scars?.some(m=>m.hole||m.paths||m.kind==='toothSide');
    if(cuts!==state.cuts){state.cuts=cuts;mesh.material.needsUpdate=true}
   }
   return;
  }
  if(d.coatRole==null||!d.preScarMaterial)return;
  const mat=mesh.material;
  paintGeometry(mesh);
  if(d.smelting){
   if(finishes.get(mat)!=='hotCase'){
    mat.onBeforeCompile=T.Material.prototype.onBeforeCompile;
    mat.customProgramCacheKey=T.Material.prototype.customProgramCacheKey;
    bind(mat,'hotCase',d.smelting);mat.needsUpdate=true;
   }
   return;
  }
  const g=mesh.geometry,pos=g.attributes.position;
  const exposure=new Float32Array(pos.count);
  for(const mark of d.scars){
   if(mark.kind==='burn')continue;
   const r=Math.max(.001,mark.r);
   for(let j=0;j<pos.count;j++){
    point.fromBufferAttribute(pos,j).sub(mark.p);
    if(mark.kind==='scrape'){
     // Reuse the actual tooth tangent. A glancing strike strips a narrow
     // stripe of paint without introducing a hole or a circular rust halo.
     const x=point.dot(mark.t)/r,y=point.dot(mark.b)/(r*mark.aspect),z=point.dot(mark.n)/r;
     const slot=1-Math.sqrt(x*x+y*y+z*z);
     if(slot>0)exposure[j]=Math.max(exposure[j],1+slot);
    }else exposure[j]=Math.max(exposure[j],1-point.length()/(r*1.25));
   }
  }
  g.setAttribute('exposedPaint',new T.BufferAttribute(exposure,1));
  if(!finishes.has(mat)){bind(mat,d.cargoSteel?'paint':'scarCabin',null,true);mat.needsUpdate=true}
 }
 // Render board thickness only along edges opened by a new overload tear.
 // A hull already separated by holes keeps its own ragged lining instead.
 function lineBreak(part,state){
  const g=part.geometry,edges=g.userData.cutEdges;
  if(!edges?.length)return;
  const {position:p,uv,deckFace:tag}=g.attributes;
  const xyz=[],coords=[],wear=[],deck=[],colors=[],indices=[];
  const a=new V(),b=new V(),inward=new V(),v=new V();
  for(let i=0;i<edges.length;i+=2){
   const j=edges[i],k=edges[i+1];
   if(uv.getX(j)>10||uv.getX(k)>10)continue;
   a.fromBufferAttribute(p,j);b.fromBufferAttribute(p,k);
   inward.set(a.y-b.y,b.x-a.x,0);
   if(inward.lengthSq()<1e-12)continue;
   const type=tag.getX(j),top=type>.5,base=type<-.5;
   if(top?inward.y>0:base?inward.y<0:inward.x*(a.x+b.x)>0)inward.negate();
   const depth=state.depth.value,ratio=top?depth.x:base?depth.z:depth.y;
   const mm=boardMillimeters(state.plan,top?'deck':base?'bottom':'side');
   inward.setLength(.001*mm/(1-ratio));
   const start=wear.length;
   for(const edge of [a,b])for(const inside of [0,1]){
    v.copy(edge).addScaledVector(inward,inside);
    xyz.push(v.x,v.y,v.z);deck.push(type);wear.push(inside);
    coords.push(20+v.x,v.y);colors.push(.61,.33,.14);
   }
   indices.push(start,start+1,start+2,start+2,start+1,start+3);
  }
  delete g.userData.cutEdges;
  if(!indices.length)return;
  const strip=new T.BufferGeometry();
  for(const [key,data,size] of [['position',xyz,3],['uv',coords,2],['deckFace',deck,1],['color',colors,3],['cutWear',wear,1]])
   strip.setAttribute(key,new T.Float32BufferAttribute(data,size));
  strip.setIndex(indices);strip.computeVertexNormals();
  const lining=new T.Mesh(strip,part.material);
  strip.computeBoundingSphere();
  lining.userData.cutLining=boardMillimeters(state.plan,'side')*.001/(2*strip.boundingSphere.radius);
  lining.raycast=()=>{};
  lining.layers.mask=3;
  part.add(lining);
 }
 function detached(original,part,center,parentSkin,matrix){
  const role=original.userData.coatRole;
  if(role%40===5||role%40===8){
   const src=original.geometry.attributes.position,attr=part.geometry.attributes;
   for(let i=0;i<src.count;i++){
    panePoint(role,point.fromBufferAttribute(src,i)).applyMatrix4(matrix);
    attr.position.setXYZ(i,point.x,point.y,point.z-center);
    attr.coatRole.setX(i,role+20);
   }
  }
  const kind=finishes.get(original.material);
  if(!kind)return;
  if(kind==='wood'){
   const state=shell(part,states.get(original).plan,null,states.get(original),center);
   lineBreak(part,state);
  }
  else if(kind==='wall'&&parentSkin){
   const state=states.get(parentSkin);
   if(state)bind(part.material,'wall',state);
  }else loosePaint(original,part);
 }
 function loosePaint(original,part){
  const kind=finishes.get(original.material);
  if(part.material!==original.material&&['paint','scarCabin','hotCase'].includes(kind)){
   bind(part.material,kind,kind==='hotCase'?{loss:original.userData.smelting.loss}:null,!!part.geometry.attributes.exposedPaint);
  }
 }
 // Use the lathe's existing rings. Colours multiply the original iron, so
 // impact registration still reads the exact same iron code from material.
 const guns=new Map();
 function gunFinish(base){
  if(!guns.has(base)){
   const mat=base.clone();mat.vertexColors=true;
   mat.flatShading=false;mat.metalness=.54;mat.roughness=.43;
   guns.set(base,mat);
  }
  return guns.get(base);
 }
 function cannon(mesh){
  mesh.userData.turnedIron=true;
  mesh.material=gunFinish(mesh.material);
  const g=mesh.geometry,uv=g.attributes.uv,colors=new Float32Array(uv.count*3);
  for(let i=0;i<uv.count;i++){
   const ring=Math.round(uv.getY(i)*(g.parameters.points.length-1));
   const band=[2,6,7,10,11,14,15,19].includes(ring);
   const k=ring>=21?.085:ring===20?.48:band?4.9:ring>=17?.71:1.48;
   colors.set([.86*k,k,1.12*k],3*i);
  }
  g.setAttribute('color',new T.BufferAttribute(colors,3));
 }
 // The local net is shared across voyages. Only swap its precomputed
 // colours when the vessel changes; keep the moving knot positions intact.
 const netLooks=new WeakMap(),lineMaterials=new Map();
 function trawl(net,enabled,sides,rows){
  const d=net.userData;
  if(!!d.trawlerColours===enabled)return;
  const web=d.web.geometry.attributes.color;
  let look=netLooks.get(net);
  if(!look){
   const base=web.array.slice(),line=new Float32Array(base.length);
   for(let i=0;i<web.count;i++){
    const row=Math.floor(i/sides),angle=(i%sides+.5*(row%2))*Math.PI*2/sides;
    const k=(.78+.22*Math.cos(angle))*(1-.35*row/rows);
    line.set((row<2||row>rows-3?[.62,.441,.188]:[.13,.4,.335]).map(t=>t*k),3*i);
   }
   const parts=[d.ropes,d.cork,d.bands,d.leads].map((m,i)=>{
    const src=m.material;
    if(!lineMaterials.has(src)){
     const mat=src.clone();
     mat.color.setHex([0xe0b66d,0xe35b22,0xffefc8,0x435359][i]);
     mat.roughness=i===3?.41:.79;mat.metalness=i===3?.44:.01;
     lineMaterials.set(src,mat);
    }
    return {m,src,tint:lineMaterials.get(src)};
   });
   netLooks.set(net,look={base,line,parts});
  }
  d.trawlerColours=enabled;
  web.array.set(enabled?look.line:look.base);web.needsUpdate=true;
  for(const {m,src,tint} of look.parts)m.material=enabled?tint:src;
 }
 return {load,shell,panel,bulkheadFinish,bulkheadMark,trawl,loosePaint,casePaint,crate,bridge,paintGeometry,panePoint,cannon,gunFinish,armor,damage,detached,bind,
  kind:mat=>finishes.get(mat),state:mesh=>states.get(mesh)};
};
