'use strict';
// Physics and the pause display use the same reference coil.
const massLoss=tons=>clamp(pow(131/tons,.37),.2,1.75);
const massDrag=tons=>clamp(131/tons,.16,1.5);
const rollScale=tons=>clamp(pow(tons/131,.24),.76,2.39);
const testScore=tons=>clamp(tons/131*.45+.55,.6,8);
function describeMass(a){
 const el=$('massReadout');
 el.hidden=!a;if(!a)return;
 const lab=a.type==='lab',m=a.mass,pct=v=>Math.abs(v-1)<.0001?'基准':(v>1?'+':'−')+(Math.round(Math.abs(v-1)*1000)/10)+'%';
 const net=scoreCredit(a.value);
 const items=[lab?['得分倍率',testScore(m).toFixed(2)+'×']:['碰撞损耗',pct(massLoss(m))],['碰撞掉速',pct(massDrag(m))],['钢卷宽度',pct(a.size)]];
 el.innerHTML='<strong>'+m.toLocaleString()+' 吨 · 重量效果</strong><p>'+(lab?'沙盒单独设置尺寸，吨位影响得分和掉速。':'越重，撞车损耗和掉速越少，能压到的范围越宽。增重不补耐久。')+'</p>'+
 '<div class="stats">'+items.map(([k,v])=>'<span>'+k+'<b>'+v+'</b></span>').join('')+'</div>'+
 '<p>与 131 吨普通钢卷相比，未计入护甲和冲刺。'+(lab?'':'增至 262 吨时，普通碰撞掉速减半。')+'</p>'+
 '<p class="gold">连续击破 4 辆，燃爆冲刺 '+(3+a.mods.dance6)+' 秒。每正中 3 次，或冲击时正中，触发双倍暴击。</p>'+
 (lab?'':'<p>本局 '+a.value.toLocaleString()+' 分 ＋ 结余 '+save.credit.toLocaleString()+' 分，预计获得 '+net.gain+' 点。每 5 万分换 1 点，余分累计。</p>')
}
$('massInfo').onclick=()=>pause();
const rushDuration=3,rushThreshold=4;
function resetHeat(r){
 Object.assign(r,{heat:0,rush:0,rushCount:0,surge:0,rushTrail:0,touchdown:-1,rimKick:0,lastGrinding:-1,spinRate:0,surface:radius,pitch:0,axleLift:0,axleLean:0,axleV:0});
 Object.assign(r,{aimCount:0,crits:0,hitStop:0,flashAt:-1,critAt:-1,critText:'',stopAt:-1});
}
// Only a direct hit can advance the three-weak-point bonus.
function directImpact(r,c,aimed,boost=false){
 const critical=aimed&&(++r.aimCount%3===0||boost||c.boss);
 const heavy=c.boss||c.truck||c.id===12;
 if(r.wall-r.stopAt>.18){
  r.stopAt=r.wall;r.hitStop=critical?.063:heavy?.048:aimed?.034:.023
 }
 if(r.wall-r.flashAt>.36){
  r.flashAt=r.wall;r.flashStrength=critical?.45:heavy?.28:.19
 }
 if(critical){
  if(r.wall-r.critAt>.24){
   audioFX.play('boom',.56,.73,.018);audioFX.ping(880);
   debris.grind(r.x,floorY(r.x)+.7,-c.s,r.v,30)
  }
  r.crits++;r.critAt=r.wall;r.shake=max(.235,r.shake);
  flare.scale.multiplyScalar(1.32)
 }
 return !!critical
}
function spinCoil(r,dt,travel){
 const a=tour,weightSize=a?.size||1,damage=a?.type==='endless'?1-a.hp*.01:0;
 const worn=smooth(.24,.96,damage),airborne=r.h>.05||r.bounce>.08;
 roll.wear(damage);
 const omega=travel/(dt*weightSize*mix(radius,r.surface,worn));
 if(!r.spinRate||!airborne)r.spinRate=omega;
 else r.spinRate*=exp(-dt*.12);
 r.angle-=r.spinRate*dt;
 roll.contact(r);
 const edge=(r.surface-radius)*weightSize,tilt=r.pitch*worn;
 if(airborne){
  r.axleV=0;r.axleLift*=exp(-dt*6);r.axleLean*=exp(-dt*4.8);return
 }
 // The axle follows the support radius of the buckled steel. It can lose contact
 // over a flat spot, then strikes the road again as the full rim rolls under it.
 const base=worn*edge;
 r.axleV-=27*dt;
 r.axleLift+=r.axleV*dt;
 if(r.axleLift<=base){
  const approach=(base-r.axleLift)/dt;
  if(worn>.34&&approach>1.1&&r.elapsed-r.lastGrinding>.16){
   r.lastGrinding=r.elapsed;
   const side=Math.sign(tilt)||1;
   r.vx+=clamp(tilt*6,-.65,.65);r.v*=1-.008*worn;
   r.rimKick=side*.075*worn;
   const x=r.x+side*weightSize*.83;
   audioFX.thud(.21*worn);audioFX.play('debris',.084*worn,.71+rand()*.18);
   debris.grind(x,floorY(x),-r.s,r.v,Math.ceil(9*worn))
  }
  r.axleV=clamp(r.axleV+approach,0,.94*worn);r.axleLift=base
 }
 r.axleLift=min(r.axleLift,.115*weightSize);
 r.rimKick*=exp(-dt*12);
 r.axleLean=mix(r.axleLean,tilt*1.47+r.rimKick,1-exp(-dt*32));
}
function buildHeat(r){
 if(r.rush>0||r.final>=0||tour?.fatal)return;
 if(++r.heat<rushThreshold)return;
 r.heat=0;r.rushMax=rushDuration+(tour?.mods.dance6||0);r.rush=r.rushMax;r.rushCount++;
 r.v+=25;r.shake=max(r.shake,.21);
 audioFX.thud(.85);audioFX.roar(r.rushMax);audioFX.play('boom',.46,1.4);
 if(!window.TESTING&&navigator.vibrate)try{navigator.vibrate([30,38,54])}catch{}
}
function stepRush(r,dt){
 r.rush=max(0,r.rush-dt);
 r.surge=smooth(0,.22,(r.rushMax||rushDuration)-r.rush)*smooth(0,.46,r.rush);
 if(r.rush>0){
  r.rushTrail-=dt;
  if(r.rushTrail<=0){
   const size=tour?.size||1,y=floorY(r.x)+r.h+r.bounce;
   r.rushTrail=.029;
   for(let side of [-1,1]){
    const x=r.x+side*size*.82;
    vapor.spawn('fire',x,y+size*.83,-r.s+.76*size,(.71+.46*rand())*size,V(side*(rand()-.44)*3,rand()*3+1,-r.v*.55),.13+.097*rand());
    vapor.spawn('fire',x+side*.19,y+size*1.69,-r.s+.41*size,.64*size,V(side*rand(),2+rand()*4,-r.v*.66),.18);
   }
  }
 }
}
function rushHUD(r){
 const box=$('streak'),live=r.rush>0;
 if(r.nextHeat>r.wall&&r.heatHits===r.hit&&r.final<0&&r.lastUIHeat===r.heat)return;
 r.heatHits=r.hit;r.lastUIHeat=r.heat;r.nextHeat=r.wall+.024;
 box.classList.toggle('lit',live);box.hidden=r.final>=0;
 const text=live?'燃爆 '+(Math.ceil(r.rush*10)/10).toFixed(1)+'s':'点火 '+r.heat+' / 4';
 if(!box.title)box.title='连续撞到 4 辆车，自动燃爆冲刺';
 if(box.querySelector('b').textContent!==text)box.querySelector('b').textContent=text;
 box.querySelector('i').style.transform='scaleX('+(live?r.rush/r.rushMax:r.heat/rushThreshold)+')';
 const age=r.wall-r.critAt,critical=age<.84;
 const ignite=r.rush>(r.rushMax||rushDuration)-.65;
 $('combo').classList.toggle('ignition',ignite);
 $('combo').classList.toggle('critical',critical);
 const msg=critical?r.critText:ignite?(tour?.mods.dance1?'舞力全开！':'燃爆冲刺！'):r.message||'';
 if($('combo').textContent!==msg)$('combo').textContent=msg;
 $('combo').style.opacity=critical?1-smooth(.68,.84,age):ignite?1:clamp(comboTTL*4);
 $('combo').style.scale=critical?String(1+.18*(1-smooth(0,.18,age))):''
}

// Emissive pavement and skyline are in world space, so gaps and vehicles keep their depth.
const neonTrack=(()=>{
 const level={value:0},clock={value:0},pace={value:0};
 const shades=[0x11edff,0xf72595,0xb382ff,0x7eefff],night=new T.Color(0x33115d);
 const daylight=[hemi.color,hemi.groundColor,sun.color,scene.fog.color].map(c=>c.clone());
 const sky=new T.Color(0xb9e8fa),cool=new T.Color(0x61aafa),violet=new T.Color(0xa333ab),blue=new T.Color(0x74baff);
 const roadShader=s=>{
  s.uniforms.surge=level;s.uniforms.clock=clock;
  s.vertexShader='varying vec3 track;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntrack=vec3(position.xy,(modelMatrix*vec4(position,1.)).z);');
  s.fragmentShader='varying vec3 track;uniform float surge,clock;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
   if(surge>.001){
    float x=abs(track.x),z=track.z;
    vec3 lane=mix(vec3(.015,.76,1.),vec3(1.,.016,.37),step(0.,track.x));
    vec2 p=vec2(track.x+sign(track.x)*track.y*.59,z)*vec2(.56,.36);
    vec2 g=abs(fract(p-.5)-.5)/max(fwidth(p),vec2(.0001));
    float grid=1.-smoothstep(.4,1.05,min(g.x,g.y));
    vec3 base=vec3(.005,.009,.036)+outgoingLight*vec3(.017,.028,.089);
    base+=grid*vec3(.027,.058,.137);
    float u=abs(x-4.58),rail=abs(track.y-2.82);
    float edge=exp(-u*1.9)+exp(-rail*2.6);
    base+=lane*(edge*.23+1.5*(1.-smoothstep(.035,.11,min(u,rail))));
    float lineDist=abs(x-2.22);
    base+=vec3(.09,.65,.95)*.53*(1.-smoothstep(.02,.054,lineDist))*step(.52,fract(z*.137));
    float h=abs(fract((z-x*.85)*.13)-.5);
    float arrow=(1.-smoothstep(.027,.042,h))*smoothstep(3.,3.16,x)*(1.-smoothstep(4.07,4.17,x));
    h=abs(fract((z+track.y*1.15)*.22)-.5);
    arrow+=smoothstep(.44,.66,track.y)*(1.-smoothstep(1.87,2.03,track.y))*(1.-smoothstep(.055,.081,h));
    base+=lane*(arrow*1.52+.08*smoothstep(.1,.9,cos(z*.45+clock*6.))*edge);
    outgoingLight=mix(outgoingLight,base,surge);
   }
   #include <opaque_fragment>`)
 };
 for(const g of [...roads,...trackParts.flat()]){
  const m=g.children[0].material;m.onBeforeCompile=roadShader
 }
 const oldCoast=terrain.material.onBeforeCompile;
 terrain.material.onBeforeCompile=s=>{
  oldCoast(s);s.uniforms.surge=level;
  s.vertexShader='varying vec3 ray;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nray=(modelMatrix*vec4(position,1.)).xyz-cameraPosition;');
  s.fragmentShader='varying vec3 ray;uniform float surge;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
   if(surge>.001){
    vec3 dir=normalize(ray);
    vec2 p=dir.xy/max(-dir.z,.1);
    vec2 uv=(p-vec2(.0,.093));
    float dist=length(uv);
    vec3 sky=mix(vec3(.007,.002,.056),vec3(.29,.009,.28),exp(-abs(uv.y+.09)*5.));
    sky+=vec3(.69,.009,.14)*exp(-dist*8.);
    vec3 disk=mix(vec3(1.,.02,.31),vec3(1.,.64,.09),smoothstep(-.06,.086,uv.y));
    sky=mix(sky,disk,(1.-smoothstep(.098,.1,dist))*step(.18-.95*uv.y,fract(uv.y*81.)));
    vec2 tile=floor(p*138.);
    sky+=step(.992,fract(sin(dot(tile,vec2(12.56,78.21)))*42853.))*vec3(.08,.22,.5)*smoothstep(.13,.25,dist);
    outgoingLight=mix(outgoingLight,sky,surge);
   }
   #include <opaque_fragment>`)
 };
 const city=new T.Group(),b=new Batch(),rnd=randGen(775);
 for(let side of [-1,1]){
  for(let i=0;i<11;i++){
   const x=side*(17+rnd()*14),z=-i*9.7,h=9+37*rnd(),w=4+5*rnd(),color=shades[(i+(side>0?1:0))%4];
   b.box(x,h*.5-22,z,w,h+44,7,0x0d112d);
   b.box(x,h+.09,z,w,.18,7.02,color);
   b.box(x-side*w*.492,h/2,z+3.55,.128,h+7,.138,color);
   if(i%3===0)b.rod([x,h,z],[x,h+7,z],.068,color,.5,4);
   for(let y=4;y<h;y+=1.7){
    if(rnd()>.45)b.box(x,y,z+3.54,w*.84,.21,.04,rnd()>.6?color:0x53258d);
    if(rnd()>.42)b.box(x-side*w*.505,y,z,.055,.24,6.42,0x3361b4)
   }
  }
  for(let j=0;j<4;j++){
   const z=-25*j,x=side*10.6;
   b.rod([x,4.8,z],[x,10.7,z],.23,0x202348,.6,5);
   b.rod([x,5.4,z+.2],[x,10.7,z+.2],.111,side<0?shades[0]:shades[1],.5,5);
   if(!(j%2)){
    b.rod([x,10.7,z],[x*.45,15,z],.25,0x292051,.6,5);
    b.rod([x,10.7,z+.2],[x*.45,15,z+.2],.117,side<0?shades[0]:shades[1],.5,5);
    b.box(x*.227,15,z,abs(x)*.46,.16,.18,side<0?shades[0]:shades[1])
   }
  }
 }
 const lightMat=new T.MeshBasicMaterial({vertexColors:true,transparent:true,side:T.DoubleSide,opacity:0});
 const block=b.mesh(lightMat);block.castShadow=block.receiveShadow=false;
 for(let i=-1;i<=2;i++){let o=block.clone();o.position.z=-100*i;city.add(o)}
 scene.add(city);city.visible=false;
 // Twin banks of tapered fire stream behind the axle. UV noise travels with the exhaust.
 const jetMat=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
  uniforms:{clock,surge:level,pace},
  vertexShader:`
   uniform float clock,pace;varying vec2 vUv;
   void main(){
    vUv=uv;float t=uv.y;vec3 p=position;
    p.x*=.96-.49*t;
    p.x+=t*(sin(clock*21.-t*11.)*.19+sin(clock*27.-t*12.)*.08);
    p.y=t*t*.52+.112*sin(5.*t-8.*clock)*t;p.z=t*(2.3+pace*1.58);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
   }`,
  fragmentShader:`
   varying vec2 vUv;uniform float clock,surge;
   void main(){
    float t=vUv.y,x=vUv.x*2.-1.;
    float ripple=sin(19.*t-21.*clock+x*7.)*.115+sin(32.*t-26.*clock+x*13.)*.092+sin(x*21.+clock*7.-t*14.)*.081;
    float h=1.-abs(x+.1*sin(t*18.-17.*clock)*t)-t*.78+ripple*(.4+t);
    vec3 c=mix(vec3(.91,.026,.001),vec3(1.,.45,.008),smoothstep(.04,.54,h));
    c=mix(c,vec3(1.,.98,.53),smoothstep(.41,.73,h));
    float a=smoothstep(-.06,.25,h)*smoothstep(0.,.105,t)*(1.-smoothstep(.27,1.,t))*surge;
    gl_FragColor=vec4(c,a);
    #include <colorspace_fragment>
   }`});
 const jets=new T.Group();
 for(const side of [-1,1]){
  const jet=new T.Mesh(new T.PlaneGeometry(1.42,1,8,18),jetMat);
  jet.position.set(side*.86,.28,.5);jet.renderOrder=7;jet.frustumCulled=false;jets.add(jet)
 }
 jets.visible=false;scene.add(jets);
 function light(r){
  let t=r?.surge||0;
  if(level.value===0&&!t)return;
  level.value=t;clock.value=r?.elapsed||0;pace.value=clamp((r?.v||0)/60);
  steel.uniforms.heat.value=t;
  hemi.color.copy(daylight[0]).lerp(cool,t);hemi.groundColor.copy(daylight[1]).lerp(violet,t);
  sun.color.copy(daylight[2]).lerp(blue,t*.72);scene.fog.color.copy(daylight[3]).lerp(night,t);
  renderer.setClearColor(sky.setHex(0xb9e8fa).lerp(night,t));
  city.visible=jets.visible=!!t;
  if(!t)return;
  const size=tour?.size||1;
  city.position.z=-100*Math.floor(r.s/100);city.scale.x=roadFactor();
  lightMat.opacity=t;
  jets.position.copy(roll.group.position);jets.quaternion.copy(roll.group.quaternion);jets.scale.setScalar(size)
 }
 return light
})();
// Screen-space streaks stay outside the driving corridor.
const edgeFX=(()=>{
 const cv=$('wind'),c=cv.getContext('2d'),rnd=randGen(42893);
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const lines=Array.from({length:78},(_,i)=>[i%2?-1:1,rnd(),rnd()*1.27-.48,.46+rnd(),rnd()*2.3+.6]);
 let cleared=true;
 return r=>{
  const hit=r?1-smooth(.012,.255,r.wall-r.lastSmash):0;
  const slam=r?1-smooth(.01,.21,r.wall-r.touchdown):0;
  const burst=r?1-smooth(.04,.36,r.wall-r.critAt):0;
  const t=r?.surge||0,boost=r&&tour?.boost>0?.32:0,intensity=max(t,boost,.64*hit,.4*slam,burst);
  if(!intensity&&cleared)return;
  const w=Math.round(W*min(1,1280/max(W,H))),h=Math.round(H*min(1,1280/max(W,H)));
  if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}
  c.clearRect(0,0,w,h);cleared=!intensity;if(cleared)return;
  const flash=1-smooth(.013,.112,r.wall-r.flashAt);
  if(flash&&!reduced.matches){
   c.globalAlpha=flash*r.flashStrength;c.fillStyle='#fff';c.fillRect(0,0,w,h)
  }
  if(burst){
   const p=roll.group.position.clone().project(cam);
   const size=min(w,h),rad=size*(.15+.44*(1-burst));
   c.save();c.translate((1+p.x)*w/2,(1-p.y)*h/2);
   c.rotate(.23*(1-burst));c.globalAlpha=burst*.9;
   c.lineWidth=size*(.004+burst*.008);c.strokeStyle='#fff7b9';
   c.beginPath();c.arc(0,0,rad,0,TAU);c.stroke();
   for(let j=0;j<22;j++){
    c.rotate(TAU/22);
    const inner=rad*(1.02+.12*sin(j*9)),tip=inner+size*(.13+.08*cos(j*13));
    c.fillStyle=j%2?'#ff961f':'#fff5a6';c.beginPath();c.moveTo(inner,-size*.011);
    c.lineTo(tip,0);c.lineTo(inner,size*.007);c.fill()
   }
   c.restore()
  }
  for(let sign of [-1,1]){
   const x=sign<0?0:w,g=c.createLinearGradient(x,0,x-sign*w*.22,0);
   g.addColorStop(0,t>.2?(sign<0?'#0ddcff':'#fc187c'):'#ff7608');
   g.addColorStop(.55,t>.2?'#4527bf41':'#ff760821');g.addColorStop(1,'transparent');
   c.globalAlpha=intensity*.75;c.fillStyle=g;c.fillRect(0,0,w,h)
  }
  const pulse=max(hit,slam);
  if(pulse){
   const g=c.createLinearGradient(0,h,0,h*.71);
   g.addColorStop(0,'#ff9a26');g.addColorStop(1,'#ff5a0500');
   c.globalAlpha=pulse*.42;c.fillStyle=g;c.fillRect(0,h*.71,w,h*.29)
  }
  for(const [side,seed,y,vel,thick] of lines){
   const phase=(r.elapsed*vel*2.86+seed)%1;
   const x0=w*.5,y0=h*.35,dx=w*side*(.32+.29*phase),dy=y*h*(.64+.51*phase);
   c.globalAlpha=clamp(sin(phase*PI)*intensity*.9);c.fillStyle=seed<.4?'#fff5ca':t>.2?(side<0?'#53fbff':'#ff79d2'):'#ffcd39';
   c.beginPath();c.moveTo(x0+dx,y0+dy);c.lineTo(x0+dx*1.31,y0+dy*1.31+thick);c.lineTo(x0+dx*1.31,y0+dy*1.31-thick);c.fill()
  }
 }
})();

