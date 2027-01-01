// One renderer-local field. All coordinates live on existing tissue vertices.
// No collision geometry, health, pressure, hit radius or resistance is written here.
window.createLivingSurface=function(T,clock,low){
 const hooked=new WeakSet(),maps=new WeakMap(),now={get value(){return clock()}};
 const smooth=T.MathUtils.smoothstep;
 // Periodic cellular section and two scales of longitudinal striation. Pack
 // the septum distance separately to keep thin membranes antialiased in mips.
 let atlas;
 function bundles(){
  if(atlas)return atlas;
  const N=low?128:256,data=new Uint8Array(N*N*4),tau=Math.PI*2;
  const seeds=Array.from({length:64},(_,i)=>[.5+.31*Math.sin(i*4.75),.5+.35*Math.cos(i*17.4),.5+.5*Math.sin(i*3.85)]);
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){
   const u=i/N,v=j/N,a=u*tau,b=v*tau;
   const x=8*u+.22*Math.sin(2*b+a),y=8*v+.17*Math.sin(3*a-b);
   let d=10,e=10,tone=0;
   for(let l=Math.floor(y)-1;l<=Math.floor(y)+1;l++)for(let k=Math.floor(x)-1;k<=Math.floor(x)+1;k++){
    const seed=seeds[(k&7)+8*(l&7)],r=(k+seed[0]-x)**2+(l+seed[1]-y)**2;
    if(r<d){e=d;d=r;tone=seed[2]}else if(r<e)e=r;
   }
   const at=4*(j*N+i);
   data[at]=255*Math.min(1,(Math.sqrt(e)-Math.sqrt(d))*2.6);
   data[at+1]=255*(.24+.44*tone+.32*Math.max(0,1-2*d));
   // Warp the cross-grain coordinate before assigning fascicles. Neighbouring
   // filaments branch and reunite without a stack of equidistant sine waves.
   const lane=v*13+.43*Math.sin(a+2*b)+.23*Math.sin(3*a-b)+.16*Math.cos(2*a+5*b);
   const row=Math.floor(lane),f=lane-row;
   const h=seeds[(row+13)%13],t=seeds[(row+14)%13];
   const width=.54+.34*h[2],ridge=Math.sin(Math.PI*f);
   const belly=Math.max(0,1-Math.abs(f-width)*1.71);
   const grain=.50+.31*Math.sin(6.283*(lane*3+Math.sin(2*a+b)*.42))+.18*Math.sin(6.283*lane*5+.72*Math.cos(a*3-b));
   const trace=(h[2]*(1-f)+t[2]*f)*.23+ridge*(.21+.20*h[2])+.18*belly+.22*grain;
   data[at+2]=255*Math.min(1,Math.max(0,(trace-.47)*1.33+.48));
   data[at+3]=255*(.5+.28*Math.cos(3*a+2*b)+.14*Math.sin(7*b-3*a)+.08*Math.sin(19*a+29*b));
  }
  atlas=new T.DataTexture(data,N,N);
  atlas.wrapS=atlas.wrapT=T.RepeatWrapping;
  atlas.generateMipmaps=true;atlas.minFilter=T.LinearMipmapLinearFilter;atlas.magFilter=T.LinearFilter;
  atlas.needsUpdate=true;return atlas;
 }
 const source=`
 uniform sampler2D bundleMap;
 uniform float tissueClock;
 varying vec4 vFibre,vInjury;
 varying vec4 vStrike,vKeel;
 uniform vec4 keelPort,keelStarboard;
 `;
 // All surface coordinates are rest coordinates. X follows the fibre;
 // YZ is the cut plane. Use material constants so the GLSL compiler can
 // discard the other three species without a new program for each injury.
 const surface=`
 float injured=max(vInjury.x,vInjury.y);
 vec3 plane=cross(dFdx(vFibre.xyz),dFdy(vFibre.xyz));
 float fluid=0.,burnt=0.,tissueRelief=0.,coverage=0.,transmission=0.;
 if(injured>.001||max(abs(vKeel.y),abs(vKeel.w))>.001){
  vec3 p=vFibre.xyz;
  float layer=vFibre.w,d=vInjury.x;
  vec2 st=vStrike.xy;
  float kind=floor(vInjury.z/max(.0001,d)+.5);
  float age=max(0.,tissueClock-vInjury.w);
  float cooling=exp(-.42*max(0.,tissueClock-vStrike.w));
  float heat=max(0.,vInjury.y-.29*vStrike.z*(1.-cooling));
  float hard=step(1.5,bioSpecies);
  float cut=step(.8,layer);
  float endOn=abs(plane.x)*inversesqrt(max(dot(plane,plane),1e-16));
  float section=max(smoothstep(4.45,4.94,layer),smoothstep(.62,.94,endOn)*smoothstep(2.24,2.9,layer));
  float wall=smoothstep(.71,1.4,layer)*(1.-smoothstep(2.21,2.87,layer));
  float organ=smoothstep(3.28,3.89,layer)*(1.-smoothstep(4.08,4.6,layer));
  float shell=hard*(1.-step(.8,layer));
  float shaft=0.;
  vec2 uv=vec2(p.x,.77*p.y+.63*p.z);
  vec2 crossUV=p.yz;
  vec2 pitch=vec2(1.25,2.2);
  vec3 deepTone=vec3(.025,.074,.103),pale=vec3(.20,.34,.37);
  vec3 fasciaTint=vec3(.73,.735,.622),lip=vec3(.39,.405,.377);
  // A thick subcutaneous layer on the whale. Lobes slope towards the spine.
  if(bioSpecies==0.){
   uv=vec2(p.x+.18*p.y,p.z+.16*p.x+.13*p.y);
   shaft=smoothstep(2.75,3.1,layer)*smoothstep(.50,.84,endOn);
  }else if(bioSpecies==1.){
   if(!bioArm){
    uv=vec2(.85*p.x+.26*p.y-.39*p.z,.17*p.x+.28*p.y+.89*p.z);
    section*=.42;
   }
   pitch=bioArm?vec2(.89,1.87):vec2(1.67,2.68);
   deepTone=vec3(.042,.018,.094);pale=vec3(.355,.165,.31);
   fasciaTint=vec3(.66,.55,.70);lip=vec3(.28,.17,.35);
  }else if(bioSpecies==2.){
   // Compact opposing muscles sweeping towards the apodeme.
   uv=vec2(p.x+.28*p.z,p.y+.48*p.z+.31*abs(p.x));
   pitch=vec2(1.16,2.45);
   deepTone=vec3(.042,.087,.088);pale=vec3(.37,.463,.38);
   lip=vec3(.61,.47,.253);fasciaTint=vec3(.86,.79,.56);
  }else{
   // Shrimp grain is already bent around the joint by the anatomy mesh.
   uv=vec2(p.x+.21*p.z,p.y+.27*p.z);
   pitch=vec2(.84,1.71);
   deepTone=vec3(.079,.16,.19);pale=vec3(.57,.71,.716);
   lip=vec3(.70,.563,.34);fasciaTint=vec3(.85,.876,.80);
  }
  // Distinct length scales for lobes, fine striae and cut fascicles.
  vec2 sideUV=vec2(p.x-.32*p.y+.19*p.z,p.z-.24*p.x+.27*p.y);
  vec4 lobe=texture2D(bundleMap,sideUV*pitch*.65+vec2(.27,-.18)*p.y);
  vec2 strandUV=uv*pitch+vec2(lobe.a-.5,lobe.g-.5)*vec2(.064,.049);
  vec4 strand=texture2D(bundleMap,strandUV*vec2(1.17,1.82));
  vec4 ends=texture2D(bundleMap,(crossUV+p.x*vec2(-.26,.34))*(bioSpecies==2.?2.23:1.88)+.061*lobe.ag);
  float noise=lobe.a-.5,chips=ends.g-.5;
  float split=(1.-smoothstep(.015,.31,ends.r))*smoothstep(.08,.79,lobe.a+.24*strand.g);
  float fibre=.59*strand.b+.25*lobe.b+.16*ends.a;
  #ifndef BIO_LOW
   vec4 thread=texture2D(bundleMap,sideUV*pitch*vec2(1.86,2.72)+.044*strand.ag);
   fibre+=.32*(thread.b-.5);
  #endif
  float furrow=(1.-smoothstep(.025,.42,lobe.r))*(.18+.70*strand.a);
  float planes=mix(.34*lobe.g+.19*strand.g+.31*fibre+.16*ends.g-.13*furrow,
                   .46*ends.g+.10*ends.r+.23*lobe.g+.21*strand.a-.14*split,section);
  float holding=1.-smoothstep(.31,.67,abs(lobe.g-strand.g));
  float fray=holding*smoothstep(.54,.82,strand.b);
  float silk=smoothstep(.59,.86,fibre)*smoothstep(.16,.66,lobe.a);
  // Interrupted pearlescent septa and finer end grain. The two samples
  // run at unrelated scales and orientations, keeping the end from tiling.
  float membrane=mix(silk,split*strand.a*.51,section);
  float dotting=0.;
  if(section>.01){
    vec2 transverse=mat2(.81,-.59,.59,.81)*crossUV;
    vec4 micro=texture2D(bundleMap,transverse*vec2(4.33,5.67)+.095*ends.ga);
    dotting=(micro.g-.52)*section;
    planes+=.38*dotting+.11*(micro.a-.5)*section;
    membrane+=section*.15*smoothstep(.6,.84,micro.g)*strand.g;
  }
  float vein=0.,fat=0.;
  if(bioSpecies==0.){
   fat=wall*(.31+.63*ends.g)+.19*shaft*smoothstep(.48,.78,lobe.a);
   planes+=.14*noise+.061*strand.a;
   membrane+=.28*smoothstep(4.3,4.96,layer);
   lip=vec3(.166,.285,.324);
   membrane+=.32*furrow*smoothstep(.34,.62,lobe.g);
  }else if(bioSpecies==1.){
   // The closed wrist has a central cord, radial septa and a circular
   // mantle. Keep this pattern off the long shaft and uncut skin.
   float r=length(crossUV);
   float core=section*(1.-smoothstep(.105,.22,r+.036*noise));
   vec2 bend=crossUV+vec2(.028,-.044)+.049*(lobe.ag-.5);
   float turn=atan(bend.y,bend.x+.0001);
   float spoke=abs(sin(turn*4.+sin(turn*3.)*.47+1.66*noise+1.44*r));
   float fan=section*smoothstep(.13,.34,r)*(1.-smoothstep(.79,.95,r));
   // Flexor bundles around the central nerve cord emerge in a transverse
   // slice. Vary their radius and offset, keeping gaps between groups.
   if(bioArm&&section>.01){
    vec2 pair=vec2(abs(bend.x),bend.y);
    float upper=length((pair-vec2(.27,.46))*vec2(4.9,3.68));
    float lower=length((pair-vec2(.23,-.41))*vec2(5.45,3.28));
    float outer=length((pair-vec2(.57,.01))*vec2(4.85,3.11));
    float band=min(min(upper,lower),outer)+.20*chips+.23*noise;
    planes+=section*.20*(1.-smoothstep(.1,1.26,band));
    membrane+=section*.30*(1.-smoothstep(.035,.21,abs(band-.92)))*(.33+strand.a);
   }
   membrane+=fan*(1.-smoothstep(.035,.24,spoke))*(.12+.36*strand.a)+.31*wall;
   planes+=fan*(.26*spoke-.14)+.17*strand.g-.16*core;
   vein=core+.37*section*smoothstep(.75,.97,r);
   if(!bioArm)planes=mix(planes,.52*ends.g+.48*strand.a,.46*smoothstep(.29,.77,lobe.a));
   else pale=vec3(.49,.28,.423);
  }else if(bioSpecies==2.){
   membrane+=.47*wall+.29*furrow+.24*smoothstep(4.33,4.93,layer);
   vein=smoothstep(.63,.92,strand.g)*smoothstep(.33,.69,lobe.g);
   planes+=.13*vein-.06*split;
  }else{
   float arch=abs(p.y)+.035*noise;
   float junction=1.-smoothstep(.01,.075,arch);
   float flexor=length((vec2(arch,p.z)-vec2(.46,-.21))*vec2(2.41,2.04));
   membrane+=.38*junction+.29*section*(1.-smoothstep(.03,.16,abs(flexor-.84)));
   planes+=.12*section*(1.-smoothstep(.17,.91,flexor))+.075*strand.a;
   pale=mix(pale,vec3(.50,.61,.57),.63*section);
   fat=.22*wall*ends.g;
  }
  float radial=length(st);
  float fracture=smoothstep(.43,1.16,d);
  float crush=smoothstep(.16,.97,d)*(1.-smoothstep(.22,1.28,radial));
  float shred=0.,bruise=0.;
  if(kind==3.){
   float edge=abs(st.y+.091*noise+.07*chips);
   shred=(1.-smoothstep(.055,.38,edge))*smoothstep(.18,.84,d);
   membrane+=shred*smoothstep(.52,.8,fibre)*.63;
   planes-=shred*(.09+.32*furrow);
  }else if(kind==2.||kind==4.){
   bruise=crush*(.51+.53*strand.a);
   planes=mix(planes,.18+.36*ends.g,bruise*.69);
  }else if(kind==1.)bruise=.53*crush;
  float scar=d*(1.+.37*noise+.24*chips);
  float open=max(cut,(1.-shell)*smoothstep(.26,.61,scar));
  vec3 muscle=mix(deepTone,pale,smoothstep(.09,.88,planes));
  vec3 sheath=bioSpecies==1.?vec3(.44,.34,.54):bioSpecies==3.?vec3(.78,.68,.54):vec3(.57,.63,.56);
  muscle=mix(muscle,sheath,.21*fray*(1.-section));
  muscle*=mix(vec3(.87,.91,1.02),vec3(1.09,1.02,.97),lobe.g);
  muscle*=1.-.16*fracture-.23*furrow*(1.-section);
  muscle+=vec3(.035,.044,.05)*smoothstep(.61,.8,ends.a)*smoothstep(.49,.8,strand.g);
  muscle=mix(muscle,deepTone*.52,clamp(.56*organ+.43*vein+.45*bruise,0.,.86));
  muscle=mix(muscle,fasciaTint,clamp(.50*membrane+fat,0.,.87));
  vec3 tissue=mix(mix(lip*.73,deepTone,smoothstep(.1,.35,scar)),muscle,open);
  if(hard>.5&&cut>.5){
   float rim=1.-smoothstep(1.49,2.33,layer+.21*noise);
   tissue=mix(tissue,lip*(.67+.36*ends.g+.18*strand.a),rim);
  }
  if(cut<.5){
   float rim=4.*open*(1.-open);
   tissue=mix(tissue,fasciaTint,.13*rim*strand.g);
   if(kind==3.)tissue+=lip*.31*shred*strand.b;
   if(kind==2.)tissue*=1.-.47*furrow*smoothstep(.14,.53,radial);
  }
  coverage=max(cut,smoothstep(.001,.055,d)*smoothstep(.015,.35,scar+.04*noise));
  // At follow distance several fascicles merge in one pixel. Keep the
  // anatomical silhouette readable using the existing lip and depth masks.
  float farView=smoothstep(15.,36.,vViewPosition.z);
  float rolled=cut>.5?wall:4.*open*(1.-open);
  float border=farView*smoothstep(.22,.61,d);
  tissue*=1.+border*(.47*open-.42*organ-.34*(1.-open));
  tissue=mix(tissue,fasciaTint,border*clamp(.64*rolled+.17*open,0.,.78));
  float wetness=exp(-age*.24);
  float beads=split*strand.a;
  float seep=smoothstep(.44,.82,strand.a+.12*sin(6.*p.x+4.*lobe.a-min(age,16.)*2.2));
  fluid=open*(.38+.55*wetness)*(.18+.62*strand.a+.39*beads+.46*seep+.23*membrane);
  float groove=planes+.30*dotting;
  vec3 base=mix(diffuseColor.rgb,tissue,coverage);
  // Apply these before thermal drying. A live cut can expose damp fibres,
  // but never paints a wet ribbon across an already carbonised opening.
  float crushMark=max(0.,-min(vKeel.y,vKeel.w));
  vec2 track=vec2(vKeel.x,vKeel.z)*4.;
  vec2 contact=max(vec2(0.),vec2(vKeel.y,vKeel.w));
  vec2 lateral=abs(track+vec2(chips,noise)*.19);
  vec2 incision=contact*(1.-smoothstep(vec2(.11),vec2(.88),lateral));
  float bite=smoothstep(.019,.58,max(incision.x,incision.y));
  vec2 margin=contact*(1.-smoothstep(vec2(.91),vec2(1.91),lateral));
  float shoulder=max(margin.x,margin.y);
  if(max(crushMark,shoulder)>.001){
   float repeated=smoothstep(.26,.74,shoulder);
   float relief=max(crushMark,shoulder);
   float exposed=1.-shell;
   float crack=split*smoothstep(.09,.47,relief)*shell;
   float ridge=smoothstep(.038,.56,shoulder)*(1.-.95*bite);
   float strandEdge=smoothstep(.26,.72,fibre+.36*noise);
   vec3 rim=mix(fasciaTint,lip,shell);
   base=mix(base,deepTone*.37,smoothstep(.04,.73,crushMark)*(.67+.30*lobe.a));
   base=mix(base,rim,clamp(ridge*(.38+.38*strandEdge)+crushMark*.29*strand.g,0.,.78));
   base*=1.-.72*crack;
   base=mix(base,deepTone*.16,bite*(.72+.25*repeated));
   base=mix(base,fasciaTint,exposed*repeated*ridge*(.24+.49*strandEdge));
   tissueRelief+=.24*ridge-.31*bite-.19*crushMark-.16*crack;
   coverage=max(coverage,max(relief,max(bite,ridge)));
   fluid+=exposed*(.19*ridge+.21*bite)*wetness;
  }
  if(layer>.8){
   // Rolled shell edge, torn septa and the deep cut are distinct even
   // after the underlying contact triangle has been removed.
   float tear=shred*(.41+.59*fracture);
   base=mix(base,fasciaTint,tear*membrane*.30);
   base*=1.-.26*tear*furrow-.13*wall*fracture;
   tissueRelief+=tear*(.14*silk-.13*furrow);
   // The cross section sits between a torn tendon and the recessed
   // muscle. Keep the exposed fibre ends lighter than the spaces between.
   float bundleEnd=section*smoothstep(2.2,3.,layer);
   float undercut=clamp(vein*.48+furrow*.55+split*.46,0.,.77);
   float tendril=membrane*smoothstep(.23,.74,strand.a);
   base=mix(base,deepTone*.43,bundleEnd*undercut);
   base=mix(base,fasciaTint,bundleEnd*.47*tendril);
   tissueRelief+=bundleEnd*(.15*tendril-.21*undercut);
   fluid+=bundleEnd*wetness*.17*strand.g;
  }
  float dry=smoothstep(.001,.16,heat);
  float bake=smoothstep(.11,.59,heat+.14*noise*dry);
  burnt=smoothstep(.49,.98,heat+.17*chips*dry);
  // A carapace and its exposed muscle share a species, not a surface.
  float adipose=mix(1.,smoothstep(2.28,2.86,layer),hard);
  float oil=adipose*smoothstep(.085,.37,heat)*(1.-burnt)*exp(-.24*age)*smoothstep(.01,.28,vStrike.z*cooling);
  float bubble=smoothstep(.61,.86,ends.g)*smoothstep(.27,.65,strand.b);
  float glint=0.;
  if(bioSpecies==0.)oil*=.65+.35*smoothstep(.15,1.3,abs(p.z));
  if(bioSpecies==1.)oil*=.25;
  if(oil>.001){
    // Bubbles swell at fixed pores, break at different times and reveal
    // darkening fibre. Coordinates are in the resting tissue frame.
    vec2 pores=vec2(p.x+.63*p.z,p.y-.51*p.z)*7.3+.19*strand.ga;
    vec2 cell=floor(pores);
    float id=fract(52.982*fract(dot(cell,vec2(.06711,.00584))));
    float beat=fract(tissueClock*(.85+id*1.46)+id*8.);
    vec2 q=fract(pores)-.32-.36*vec2(id,fract(id*91.));
    float radius=.08+.29*smoothstep(.0,.85,beat);
    float dome=(1.-smoothstep(.83,1.,beat))*(1.-smoothstep(radius*.62,radius,length(q)));
    glint=dome*(.12+.88*(1.-smoothstep(.0,.13,length(q+vec2(.08,-.075)))));
    bubble+=.39*dome;
    tissueRelief+=oil*dome*.38;
  }
  fluid=fluid*(1.-dry)+oil*(.24+.76*seep)*(.48+.86*beads+.78*bubble);
  base=mix(base,base*vec3(1.23,.87,.59)+vec3(.042,.024,.009),dry*.74);
  base=mix(base,vec3(.136,.063,.029)*(.55+strand.b),bake);
  base=mix(base,vec3(.023,.019,.017)*(.48+ends.g)*(1.-.86*split),burnt);
  // Only the thermal field can dry a cut. Retain desiccated torn septa
  // after quenching without reviving the oil film on a cold wound.
  base+=vec3(.043,.038,.032)*membrane*burnt*cut;
  base*=1.-.25*burnt*furrow*cut;
  base=mix(base,base*vec3(.58,.76,.7)+vec3(.074,.058,.025),oil*seep);
  base+=(vec3(.19,.15,.081)*bubble+vec3(.84,.55,.21)*glint)*oil;
  diffuseColor.rgb=base;
  coverage=max(coverage,dry);
  // Thin, moist membranes catch oblique light. Deep and carbonized tissue
  // remain diffuse. Preserve the exposure and highlights of untouched skin.
  float hydrated=1.-dry;
  transmission=open*hydrated*clamp(.09+.31*membrane+.12*fat+(bioSpecies==3.?.21:.0),0.,.54);
  fluid=clamp(fluid,0.,1.);
  tissueRelief+=coverage*((groove-.5)*.53+membrane*.12-.10*furrow-.21*shred-.18*bruise+.12*beads*fluid-.31*burnt*split);
  #ifdef STANDARD
   roughnessFactor=mix(roughnessFactor,clamp(.63+.13*organ+.24*dry-.38*fluid-.13*transmission,.30,.96),coverage);
   metalnessFactor*=1.-coverage;
  #endif
  totalEmissiveRadiance*=1.-coverage;
 }
 // Compression is reversible and keyed to the load on this material.
 // Never add it to bioMark or let it initiate heat, cracks or a breach.
 if(keelPort.w+keelStarboard.w>0.){
  vec3 a=(viewMatrix*vec4(keelPort.xyz,1.)).xyz+vViewPosition;
  vec3 b=(viewMatrix*vec4(keelStarboard.xyz,1.)).xyz+vViewPosition;
  vec2 d2=vec2(dot(a,a),dot(b,b));
  vec2 weight=vec2(keelPort.w,keelStarboard.w);
  vec2 pad=weight*(1.-smoothstep(vec2(.04),vec2(1.42),d2));
  float force=max(pad.x,pad.y);
  float edge=max(pad.x*(1.-pad.x),pad.y*(1.-pad.y));
  vec3 rim=bioSpecies==1.?vec3(.47,.33,.53):bioSpecies==0.?vec3(.31,.51,.55):vec3(.59,.51,.31);
  diffuseColor.rgb*=1.-force*.62;
  diffuseColor.rgb=mix(diffuseColor.rgb,rim,edge*(1.-burnt)*.86);
  tissueRelief-=.28*force;
  coverage=max(coverage,force);
  #ifdef STANDARD
   roughnessFactor=mix(roughnessFactor,.67,force*(1.-burnt));
  #endif
 }`;
 function hook(mat,species,arm){
  if(!mat||hooked.has(mat)||!(mat.isMeshStandardMaterial||mat.isMeshPhongMaterial))return;
  hooked.add(mat);
  const pressure=[new T.Vector4(0,0,0,0),new T.Vector4(0,0,0,0)];
  presses.set(mat,pressure);
  const prev=mat.onBeforeCompile,key=mat.customProgramCacheKey();
  mat.customProgramCacheKey=()=>key+'/tissue/'+species+'/'+arm;
  mat.defaultAttributeValues={...mat.defaultAttributeValues,bioFrame:[0,0,0,0],bioMark:[0,0,0,0],bioStrike:[0,0,0,0],bioKeel:[0,0,0,0]};
  mat.onBeforeCompile=function(s,r){
   prev.call(this,s,r);
   s.uniforms.keelPort={value:pressure[0]};s.uniforms.keelStarboard={value:pressure[1]};
   s.uniforms.bundleMap={value:bundles()};s.uniforms.tissueClock=now;
   s.vertexShader='attribute vec4 bioFrame,bioMark;attribute vec4 bioStrike,bioKeel;varying vec4 vFibre,vInjury,vStrike,vKeel;\n'+s.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    vFibre=bioFrame;vInjury=bioMark;vInjury.z*=bioMark.x;vStrike=bioStrike;vKeel=bioKeel;`);
   s.fragmentShader=(low?'#define BIO_LOW\n':'')+source+'const bool bioArm='+arm+'; const float bioSpecies='+species+'.;\n'+s.fragmentShader
    .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
     ${surface}
     vec2 ridgeGrad=vec2(dFdx(tissueRelief),dFdy(tissueRelief));
     if(coverage>.0){
      vec3 slope=vec3(-ridgeGrad,0.);
      normal=normalize(normal+(slope-normal*dot(normal,slope))*.94);
     }`)
    .replace('#include <lights_phong_fragment>',`#include <lights_phong_fragment>
     material.specularColor=mix(material.specularColor,vec3(.028+.054*fluid),coverage);
     material.specularShininess=mix(material.specularShininess,13.+49.*fluid,coverage);`)
    .replace('#include <opaque_fragment>',`
     if(coverage>.0){
      vec3 viewer=normalize(vViewPosition);
      vec3 ray=inverseTransformDirection(reflect(-viewer,normal),viewMatrix);
      float sky=smoothstep(.20,.92,ray.y);
      float gleam=pow(max(0.,dot(ray,normalize(vec3(-.41,.73,.54)))),36.);
      float rim=1.-clamp(dot(viewer,normal),0.,1.);
      vec3 scatter=diffuseColor.rgb*(.54+.36*rim);
      outgoingLight=mix(outgoingLight,scatter,coverage*(.16+transmission*.54));
      float film=pow(max(0.,dot(ray,normalize(vec3(.28,.8,-.53)))),16.);
      outgoingLight+=vec3(.76,.86,.94)*(gleam*.48+film*.27+sky*.076+.17*rim*rim)*fluid*coverage;
      outgoingLight*=1.-.31*burnt;
     }
     #include <opaque_fragment>`);
  };
  mat.needsUpdate=true;
 }

 function prepare(m,species){
  const g=m.geometry,attr=g.attributes;
  const arm=species===1&&(m.userData.tissueHost??m).userData.arm!=null;
  for(const mat of Array.isArray(m.material)?m.material:[m.material])hook(mat,species,arm);
  if(maps.has(g))return maps.get(g);
  const n=attr.position.count;
  function buffer(key,size){
   const field=new T.BufferAttribute(new Float32Array(n*size),size);
   if(attr[key])return attr[key];g.setAttribute(key,field);return field;
  }
  const frame=buffer('bioFrame',4),mark=buffer('bioMark',4),strike=buffer('bioStrike',4);
  const origin=attr.unmarked??attr.position;
  const sides=g.userData.sides;
  for(let i=0;i<n;i++){
   const x=origin.getX(i),y=origin.getY(i),z=origin.getZ(i);
   if(species===1&&m.userData.arm!=null&&sides){
    const a=i%sides*Math.PI*2/Math.max(1,sides-1);
    frame.setXYZW(i,Math.floor(i/sides)*.17,Math.cos(a)*.49,Math.sin(a)*.49,0);
   }else if(species===1)frame.setXYZW(i,y*7.08,z*3.78,x*3.78,0);
   else if(species===0)frame.setXYZW(i,x,y,z,0);
   else frame.setXYZW(i,z,x,y,0);
  }
  const data={frame,mark,strike,species,heated:new Map()};
  maps.set(g,data);return data;
 }
 const q=new T.Vector3();
 function hit(m,species,point,radius,kind,amount,direction,event){
  if(!m?.geometry?.attributes.position||!(radius>0))return;
  const a=m.geometry.attributes.position,data=prepare(m,species),{mark,strike}=data;
  const mode=kind==='explosive'||kind==='torpedo'||kind===1||kind===2?2:
   kind==='blade'||kind==='saw'||kind==='chain'||kind===4?3:kind==='ram'||kind==='collision'?4:1;
  const axis=direction?.clone().transformDirection(m.matrixWorld.clone().invert())??new T.Vector3(1,0,0);
  const up=new T.Vector3(0,1,0);
  const normal=m.geometry.attributes.normal;
  let best=event?.anchor.at??-1,dist=Infinity;
  if(best<0)for(let i=0;i<a.count;i++){
   const r=q.fromBufferAttribute(a,i).distanceToSquared(point);
   if(r<dist){dist=r;best=i}
  }
  if(best<0)return;
  if(normal)up.fromBufferAttribute(normal,best).normalize();
  axis.projectOnPlane(up);
  if(axis.lengthSq()<.001)axis.set(Math.abs(up.x)>.8?0:1,0,Math.abs(up.x)>.8?1:0).projectOnPlane(up);
  axis.normalize();
  const side=up.clone().cross(axis).normalize();
  for(let i=0;i<a.count;i++){
   q.fromBufferAttribute(a,i);
   const path=event?.path;
   const distance=path?Math.sqrt(newDistance(q,path))/radius:0;
   q.sub(point).divideScalar(radius);
   const x=q.dot(axis),y=q.dot(side);
   const r=event?.path?.previous?distance:Math.sqrt(Math.max(0,q.lengthSq()-(mode===3?.82:mode===4?.41:0)*x*x));
   const f=Math.max(i===best?.81:0,1-smooth(r,.08,1));
   if(f<=0){
    if(r<6.4&&mark.getX(i)<.01)strike.setXY(i,x,y);
    continue;
   }
   const previous=mark.getX(i);
   if(f>.34||previous<.09){
    strike.setXY(i,x,y);mark.setZ(i,mode);
   }
   mark.setW(i,clock());
   mark.setX(i,Math.min(1.25,previous+f*amount*(mode===3?.64+.36*Math.cos(y*13):1)));
  }
  mark.needsUpdate=strike.needsUpdate=true;
  return data;
 }
 function layer(m,species,write){
  const data=prepare(m,species);
  const cap=species===2&&m.userData.stump&&m.userData.axis;
  const axis=cap&&cap.clone().normalize();
  const across=cap&&new T.Vector3().crossVectors(axis,Math.abs(axis.y)<.8?new T.Vector3(0,1,0):new T.Vector3(1,0,0)).normalize();
  const vertical=cap&&new T.Vector3().crossVectors(axis,across);
  for(let i=0;i<data.frame.count;i++){
   const [type,loss,heat=0,kind=0]=write(i,data.frame);
   // Generated mantle walls and centres can inherit a single corner's
   // source vertex. Freeze their actual shape once, before the next pose.
   if(species===1&&type>0&&m.userData.tissueHost&&m.userData.tissueHost.userData.arm==null){
    const a=m.geometry.attributes.position;
    data.frame.setXYZ(i,a.getY(i)-3.75,a.getZ(i),a.getX(i));
   }
   // The smoothed lining has many more vertices than the shell. A nearest
   // shell corner collapses whole triangles of muscle into one texel.
   if(species===2||species===0&&type>0&&m.userData.tissueHost){
    q.fromBufferAttribute(m.geometry.attributes.position,i);
    if(cap)data.frame.setXYZ(i,q.dot(axis),q.dot(across),q.dot(vertical));
    else if(species===2)data.frame.setXYZ(i,q.z,q.x,q.y);
    else data.frame.setXYZ(i,q.x,q.y,q.z);
   }
   if(species===3&&m.userData.anatomy!=='断面'){
    // Keep the anatomical longitudinal direction but include true depth
    // across the recessed bed and the two sides of a muscular lobe.
    q.fromBufferAttribute(m.geometry.attributes.position,i);
    data.frame.setXYZ(i,q.z,.73*q.x+.27*data.frame.getY(i),q.y);
   }
   data.frame.setW(i,type);data.mark.setXYZW(i,loss,heat,kind,clock());
  }
  return data;
 }
 function seam(g,to,from){
  const d=maps.get(g);
  if(!d)return;
  for(const a of [d.frame,d.mark,d.strike])a.copyAt(to,a,from);
 }
 const chord=new T.Vector3(),delta=new T.Vector3();
 // A facet may tear away before the flame emitter receives its quench.
 // Retain the heated vertex on the live mesh for the optical cooling period.
 const recent=new Map();
 function immerse(height){
  if(!recent.size)return;
  const time=clock();
  for(const [m,data] of recent){
   if(!m.parent||maps.get(m.geometry)!==data){recent.delete(m);continue}
   const attr=m.geometry.attributes.position;
   let active=false;
   for(const [at,patch] of data.heated){
    if(!patch.active)continue;
    const age=time-patch.stamp;
    if(age<0||age>12||at>=attr.count){patch.active=false;continue}
    q.fromBufferAttribute(attr,at).applyMatrix4(m.matrixWorld);
    if(q.y<height(q.x,q.z)-.08)quench(m,at);
    else active=true;
   }
   if(!active)recent.delete(m);
  }
 }
 // Two independent floats can cross the same face. Keep signed lateral
 // coordinates and work masks separate. Negative work denotes a blunt hit.
 // No surface buffer for simple support, misses or untouched creatures.
 const presses=new WeakMap(),lit=new Set(),seen=new WeakMap();
 const forward=new T.Vector3(),across=new T.Vector3(),inv=new T.Matrix4(),offset=new T.Vector3();
 function groove(event,heading){
  const e=event.impact;
  if(!e?.anchor||!e.local||!(e.step>0||e.breach>0||e.deepLoss>0))return;
  const mesh=e.mesh,g=mesh.geometry,field=maps.get(g);
  if(!field||!mesh.parent)return;
  const cut=event.kind!=='landing',lane=event.side<0?0:2;
  const pos=g.attributes.position;
  const attr=g.attributes.bioKeel??new T.BufferAttribute(new Int16Array(pos.count*4),4,true).setUsage(T.DynamicDrawUsage);
  if(!g.attributes.bioKeel)g.setAttribute('bioKeel',attr);
  const scale=mesh.matrixWorld.getMaxScaleOnAxis()||1;
  const width=Math.max(e.width,(cut?.34:.82)/scale);
  const reach=width*(cut?2.15:1.65);
  const path=e.path?.previous&&e.path;
  // Follow actual travel when the cutter is feeding. The first tooth
  // has no previous position, so its groove follows the keel.
  forward.copy(path&&e.tangent.lengthSq()>1e-6?e.tangent:heading);
  across.crossVectors(e.normal,forward);
  if(across.lengthSq()<1e-7)across.crossVectors(e.normal,heading);
  across.transformDirection(inv.copy(mesh.matrixWorld).invert());
  const depth=Math.min(1,.28+e.depth*2.6+.38*e.breach+.12*Math.min(2,e.count-1));
  const ids=e.anchor.ids;
  for(let i=0;i<pos.count;i++){
   offset.fromBufferAttribute(pos,i);
   const d=path?newDistance(offset,path):offset.distanceToSquared(e.local);
   const at=i===e.anchor.at||ids?.includes(i);
   if(d>reach*reach*4&&!at)continue;
   const side=offset.sub(e.local).dot(across)/width;
   const weight=Math.max(at?.69:0,1-smooth(d,.02*reach*reach,reach*reach));
   const k=i*4+lane,arr=attr.array;
   const old=Math.abs(arr[k+1])/32767;
   const strength=weight*depth;
   if(old&&(!strength||!cut&&arr[k+1]>0))continue;
   if(strength>=old*.78){
    arr[k]=Math.round(32767*T.MathUtils.clamp(side*.25,-1,1));
    arr[k+1]=Math.round(32767*Math.max(old,strength)*(cut?1:-1));
   }
  }
  attr.needsUpdate=true;
 }
 function release(){
  for(const pair of lit){pair[0].w=pair[1].w=0}
  lit.clear();
 }
 function bearing(ride,group){
  if(!ride){if(lit.size)release();return}
  if(seen.get(ride)===ride.frame)return;
  seen.set(ride,ride.frame);release();
  for(const c of ride.contacts){
   const point=c.anchor.world();
   if(!point||!(c.share>0))continue;
   const intensity=Math.min(1,Math.sqrt(c.share)*(.28+2.4*c.load+.064*Math.max(0,c.closing)));
   const list=Array.isArray(c.object.material)?c.object.material:[c.object.material];
   for(const mat of list){
    const pair=presses.get(mat);
    if(!pair)continue;
    const pad=pair[c.side<0?0:1];
    if(intensity>pad.w)pad.set(point.x,point.y,point.z,intensity);
    lit.add(pair);
   }
  }
  if(!ride.events.length)return;
  forward.set(0,0,1).transformDirection(group.matrixWorld);
  const heading=forward.clone();
  for(const event of ride.events)groove(event,heading);
 }
 function reset(){recent.clear();release()}
 function newDistance(p,path){
  chord.subVectors(path.to,path.from);delta.subVectors(p,path.from);
  const t=T.MathUtils.clamp(delta.dot(chord)/Math.max(.00001,chord.lengthSq()),0,1);
  return delta.addScaledVector(chord,-t).lengthSq();
 }
 // Only the solver publishes work. Reuse a small material-vertex stencil
 // while the flame is on the same facet; never re-run the thermal solver.
 function receive(e){
  const m=e.mesh,g=m.geometry,data=maps.get(g);
  if(!data||!e.anchor||!e.local)return;
  const {species,mark,heated}=data,at=e.anchor.at;
  if(e.family==='heat'){
   if(e.wet)return;
   let stencil=heated.get(at);
   if(!stencil){
    const flesh=species===3&&m.userData.anatomy;
    const a=g.attributes.position,rad=Math.max(e.width, species===0?.56:species===1?.51:flesh?.84:.48);
    stencil=[];
    for(let i=0;i<a.count;i++){
     const d=q.fromBufferAttribute(a,i).distanceTo(e.local);
     if(i===at||d<rad)stencil.push([i,i===at?1:1-smooth(d,flesh?.29:0,rad)]);
    }
    if(heated.size>=24)heated.delete(heated.keys().next().value);
    heated.set(at,stencil);
   }
   stencil.active=true;stencil.stamp=clock();recent.set(m,data);
   const value=Math.min(1.15,.056+.33*e.temperature+.87*e.char);
   for(const [i,f] of stencil){
    mark.setY(i,Math.max(mark.getY(i),value*f));mark.setW(i,clock());
    data.strike.setZ(i,e.temperature*f);data.strike.setW(i,clock());
   }
   mark.needsUpdate=data.strike.needsUpdate=true;
   return;
  }
  const scale=e.family==='blast'?1.27:e.family==='cut'?1.15:1;
  const r=Math.max(e.kind==='machine'?.14:.27,e.width*scale);
  const level=Math.min(1.16,.083+e.step*2.7+.44*e.depth+.21*e.breach);
  hit(m,species,e.local,r,e.kind,level,e.tangent,e);
 }
 function quench(m,at){
  const data=maps.get(m.geometry),patch=data?.heated.get(at);
  if(!patch)return;
  patch.active=false;
  // Remove only the transient thermal term. Repeated immersion preserves the char floor.
  for(const [i] of patch){
   data.mark.setY(i,Math.max(0,data.mark.getY(i)-.29*data.strike.getZ(i)));
   data.strike.setZ(i,0);
  }
  data.mark.needsUpdate=data.strike.needsUpdate=true;
 }
 window.EmberwakeBio?.subscribe(receive);
 return {prepare,layer,seam,now,quench,immerse,reset,bearing,prime:(mat,species,arm=false)=>hook(mat,species,arm)};
};
