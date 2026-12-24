'use strict';
const techFX=(()=>{
 const root=new T.Group();scene.add(root);root.visible=false;
 function mesh(parent,g,c,opacity=1,add=false){
  const mat=new T.MeshBasicMaterial({color:c,side:T.DoubleSide,transparent:opacity<1||add,depthWrite:opacity>=1&&!add,opacity,blending:add?T.AdditiveBlending:T.NormalBlending});
  const o=new T.Mesh(g,mat);parent.add(o);return o
 }
 const box=new T.BoxGeometry(1,1,1);
 function cube(parent,x,y,z,w,h,d,c,alpha=1,add=false){
  const o=mesh(parent,box,c,alpha,add);o.scale.set(w,h,d);o.position.set(x,y,z);return o
 }
 // The painted footprint and the sweep both use the same road coordinates as collision.
 function paintZone(laser){
  const w=laser?512:256,c=makeCanvas(w,512),ink=laser?'#c71d16':'#db5500';
  c.fillStyle=ink+'b0';c.fillRect(0,0,w,512);
  c.save();c.beginPath();c.rect(0,0,w,512);c.clip();
  for(let i=-512;i<w+512;i+=69){
   c.fillStyle='#ffcb6142';c.beginPath();c.moveTo(i,0);c.lineTo(i+28,0);c.lineTo(i+284,512);c.lineTo(i+256,512);c.fill()
  }
  c.restore();c.strokeStyle=ink;c.lineWidth=22;c.strokeRect(0,0,w,512);
  c.strokeStyle='#ffe5a1';c.lineWidth=6;c.strokeRect(11,11,w-22,490);
  c.translate(w/2,278);c.scale(laser?1:1.12,1.5);
  c.beginPath();c.moveTo(0,-105);c.lineTo(92,57);c.lineTo(-92,57);c.closePath();
  c.fillStyle='#34191a';c.fill();c.strokeStyle='#ffeb86';c.lineJoin='round';c.lineWidth=14;c.stroke();
  c.fillStyle='#fff5bf';c.fillRect(-9,-49,18,52);c.fillRect(-9,15,18,18);
  return tex(c)
 }
 const paint=[paintZone(false),paintZone(true)];
 const guide=makeCanvas(192,512);
 for(let j=0;j<3;j++){
  guide.beginPath();guide.moveTo(22,130+j*154);guide.lineTo(96,49+j*154);guide.lineTo(170,130+j*154);
  guide.lineJoin='round';guide.lineWidth=52;guide.strokeStyle='#005753';guide.stroke();
  guide.lineWidth=32;guide.strokeStyle='#8dffb3';guide.stroke()
 }
 const clearLane=tex(guide);
 for(const map of [...paint,clearLane])map.anisotropy=min(8,renderer.capabilities.getMaxAnisotropy());
 const scanners=Array.from({length:3},()=>{
  const frame=new T.Group();root.add(frame);
  const mast=new Batch(),housing=new Batch();
  mast.box(0,.12,0,.86,.24,.85,0x505963);
  mast.rod([0,.18,0],[0,3.65,0],.129,0x879599,.72,10);
  mast.rod([0,.17,0],[0,1.44,0],.22,0x353948,.45,10);
  for(let i=0;i<3;i++)mast.rod([0,.32+i*.39,0],[0,.5+i*.39,0],.227,0xffb324,.48,10);
  mast.box(0,2.04,0,.59,.89,.52,0xdbe0d9);
  for(let i=0;i<3;i++)mast.box(0,2.12+i*.095,.27,.42,.045,.04,0x30404c);
  mast.rod([0,3.34,0],[0,3.72,0],.26,0x222d3b,.52,12);
  const post=mast.mesh();frame.add(post);
  // White weather hood, articulated swivel, fluted lens and warning light.
  housing.box(0,0,0,1.2,.92,1.67,0xe3e4d9,.56);
  housing.box(0,.48,.19,1.32,.135,2.12,0x65737d,.7);
  housing.box(0,-.05,.84,1.05,.77,.17,0x1b222e,.68);
  housing.box(0,-.04,-.82,1.23,.46,.31,0x283947,.6);
  for(let s of [-1,1]){
   housing.box(s*.61,.16,.09,.045,.15,1.44,0xf49b16);
   for(let j=0;j<5;j++)housing.box(s*.61,-.15,-.54+.13*j,.04,.23,.06,0x263349)
  }
  for(let [z,rad,col] of [[.92,.435,0x616977],[1.01,.399,0x131c2c],[1.09,.336,0x3d5567],[1.14,.291,0x090d19]]){
   housing.rod([0,-.035,z],[0,-.035,z+.1],rad,col,.84,18)
  }
  const head=housing.mesh();frame.add(head);
  const eye=mesh(head,new T.SphereGeometry(.21,16,10),0xf82d0c);eye.position.set(0,-.035,1.231);eye.scale.z=.34;
  const flare=mesh(head,plane,0xff4731,.93,true);flare.material.map=soft;flare.position.set(0,-.035,1.34);
  const road=mesh(frame,new T.PlaneGeometry(2,6.9,30,1),0xffffff,.96);
  road.material.map=paint[0];road.renderOrder=2;
  const arrows=mesh(frame,plane,0xffffff,.97);arrows.material.map=clearLane;
  arrows.rotation.x=-PI/2;arrows.scale.set(2.5,8,1);arrows.renderOrder=2;
  const sweepGeo=new T.BufferGeometry();
  sweepGeo.setAttribute('position',new T.BufferAttribute(new Float32Array(9),3));
  const sweep=mesh(frame,sweepGeo,0xff3221,.22);sweep.frustumCulled=false;
  const strip=cube(frame,0,0,0,1,.045,.155,0xff1220,.93);
  strip.renderOrder=3;
  const lamp=mesh(frame,new T.SphereGeometry(.125,10,8),0xffba1a);
  return {frame,head,post,eye,flare,road,arrows,sweep,strip,lamp}
 });
 const missiles=[-1,1].map(side=>{
  const m=new T.Group();root.add(m);
  const b=new Batch();
  b.rod([0,0,.93],[0,0,-.47],.175,0xe2e6ef,.6,12);
  b.rod([0,0,-.47],[0,0,-1.09],.178,0xff3510,.62,12,.016);
  for(let i of [-1,1]){b.box(i*.235,0,.66,.28,.055,.47,0xec2b12);b.box(0,i*.235,.66,.05,.28,.47,0xec2b12)}
  b.rod([0,0,.78],[0,0,1.01],.195,trim,.15,12);
  const body=b.mesh();m.add(body);
  cube(m,0,0,2,.18,.18,2,0xffd851);cube(m,0,0,2.5,.33,.33,3,0xff571a,.53,true);
  const track=mesh(root,new T.TorusGeometry(1.4,.063,5,36),0xff4521);return {m,track}
 });
 // A shrinking double ring marks the destination. A travelling highlight links
 // the moving cars to the same focus even when they start in different rows.
 const field=new T.Group();root.add(field);
 const fieldRing=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
  transparent:true,depthWrite:false,uniforms:{clock:{value:0},lock:{value:0}},
  vertexShader:`varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 v;uniform float clock,lock;
   void main(){
    float d=length(v),a=atan(v.y,v.x),stripe=fract(a*1.90986+clock*.82);
    float wave=fract(d*2.+clock*2.75);
    float core=1.-smoothstep(.009,.038,abs(d-.84));
    float tick=(1.-smoothstep(.022,.04,abs(d-.93)))*step(.3,stripe);
    float pulse=smoothstep(.85,.99,wave)*smoothstep(.1,.6,d)*(1.-smoothstep(.71,.82,d));
    vec3 c=mix(vec3(.56,.09,1.),vec3(.95,.4,1.),lock);
    gl_FragColor=vec4(c+vec3(.35,.55,.29)*core,clamp(.95*core+.88*tick+.44*pulse+.28*(1.-smoothstep(.57,.99,d)),0.,1.));
   }`
 }));
 fieldRing.rotation.x=-PI/2;field.add(fieldRing);
 const links=Array.from({length:5},()=>{
  const g=new T.PlaneGeometry(1,1,1,20),m=mesh(field,g,0xc44fff,.91);
  m.frustumCulled=false;
  const bead=mesh(field,new T.SphereGeometry(.145,8,6),0xffebff);
  return {m,bead}
 });
 function drawField(f,t){
  field.visible=!!f;if(!f)return;
  const line=f.parts,center=f.start+(line.at(-1).offset+line[0].offset)*.5;
  fieldRing.position.set(f.x,.089,-center);
  fieldRing.scale.set(f.extent+1.33+2.4*(1-f.u),center-f.start+1.09,1);
  fieldRing.material.uniforms.clock.value=t;fieldRing.material.uniforms.lock.value=f.u;
  links.forEach(({m,bead},i)=>{
   const c=line[i]?.c;
   m.visible=bead.visible=!!c&&!c.hit&&c.field===f&&f.u<.98;
   if(!m.visible)return;
   const p=m.geometry.attributes.position,phase=(t*2.65+i*.27)%1;
   const dx=f.x-c.x,dz=c.s-center,len=Math.hypot(dx,dz)||1;
   for(let j=0;j<=20;j++){
    const u=j/20,bow=sin(PI*u),bend=(i%2?1:-1)*bow*.68;
    const x=c.x+dx*u+dz/len*bend,z=-c.s+dz*u-dx/len*bend;
    const y=mix(1.42,.16,u)+bow*(1.32+min(2.5,len*.18)),width=(.038+.076*bow)*(1-f.u*.64);
    p.setXYZ(2*j,x-dz/len*width,y,z+dx/len*width);
    p.setXYZ(2*j+1,x+dz/len*width,y,z-dx/len*width);
    if(j===Math.round(phase*20))bead.position.set(x,y,z)
   }
   p.needsUpdate=true
  })
 }
 const pulse=new T.Group();root.add(pulse);
 const shell=mesh(pulse,new T.SphereGeometry(1,28,12),0x56eaff,.32,true);
 for(let i=0;i<5;i++){
  const m=mesh(pulse,new T.TorusGeometry(1,.012,5,80),[0x35eaff,0xf4ffff,0x46c3ff,0xffdd57,0xd34aff][i],.8,true);
  m.rotation.x=PI*.5+.32*sin(i*4.3);m.rotation.y=i*.39
 }
 const halo=new T.Group();root.add(halo);
 for(let i=0;i<3;i++){
  const m=mesh(halo,new T.TorusGeometry(1.74,.031,6,44,4.3),0x89e2ff,.72,true);m.rotation.set(PI/2,.46*i,2*i)
 }
 const party=new T.Group();root.add(party);
 const colors=[0xff49da,0xffda24,0x50fbff,0x89ff39,0xffffff,0xb379ff];
 for(let i=0;i<15;i++){
  const note=new T.Group(),c=colors[i%6];
  const head=mesh(note,new T.SphereGeometry(.138,10,6),c);head.scale.set(1.19,.77,1);
  cube(note,.115,.24,0,.065,.57,.07,c);cube(note,.202,.5,0,.21,.108,.074,c);
  note.rotation.z=.19+i*.06;party.add(note)
 }
 const disc=new T.Group();root.add(disc);
 for(let i=0;i<12;i++){
  const ring=mesh(disc,new T.RingGeometry(1.56,2.15,12,1,i*TAU/12,.48),colors[i%6],.94);
  ring.rotation.x=-PI/2
 }
 // Lit visor and articulated neon arms follow the upright axle, not the spinning drum.
 const dancer=new T.Group();root.add(dancer);
 const limbs=[-1,1].map(s=>{
  const arm=new T.Group();arm.position.set(s*.95,.02,0);dancer.add(arm);
  cube(arm,.42*s,0,0,.97,.11,.115,0xffbf31);
  const hand=mesh(arm,new T.SphereGeometry(.225,13,9),0xfffbcb);hand.position.x=.95*s;
  cube(arm,.89*s,.149,0,.144,.29,.15,0xfffbcb);return arm
 });
 cube(dancer,0,.32,1.22,1.61,.43,.19,0x140e30);cube(dancer,0,.43,1.329,1.57,.088,.042,0xff4ad2);
 for(let s of [-1,1])for(let j=0;j<4;j++)cube(dancer,.395*s+j*.075-.11,.277,1.335,.042,.13,.046,0x35eeff);
 const mouth=mesh(dancer,new T.TorusGeometry(.298,.043,6,24,PI),0xfffbdf);mouth.position.set(0,-.21,1.3);mouth.rotation.z=PI;
 const cloak=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{time:{value:0}},vertexShader:`
  varying vec3 n,v;
  void main(){vec4 p=modelViewMatrix*vec4(position,1.);v=-p.xyz;n=normalMatrix*normal;gl_Position=projectionMatrix*p;}`,
  fragmentShader:`varying vec3 n,v;uniform float time;
   void main(){float rim=pow(1.-abs(dot(normalize(n),normalize(v))),2.);
    float lines=.5+.5*cos(gl_FragCoord.y*.82+time*15.);
    gl_FragColor=vec4(.36+.46*rim,.61+.3*lines,1.,.12+.54*rim+.17*lines);}`});
 const coil=roll.axle.children[0];
 function reset(){
  root.visible=false;coil.material=steel;for(const satellite of satellites)satellite.material=steel;
 }
 function show(a,r){
  reset();if(!a||a.type!=='endless'||a.dead)return;
  root.visible=true;
  const t=r.elapsed,sz=a.size,m=a.mods,partyOn=m.dance1&&r.rush>0;
  drawField(a.field,t);
  scanners.forEach(({frame,head,post,eye,flare,road,arrows,sweep,strip,lamp},i)=>{
   const g=a.gates[i];frame.visible=!!g&&g.s-r.s<110;
   if(!frame.visible)return;
   const side=Math.sign(g.x),f=g.laser?0xff1d23:0xff7811,offset=roadFactor();
   frame.position.set(0,0,-g.s);
   if(frame.userData.target!==g){
    frame.userData.target=g;
    const x=side*7.46*offset,y=floorY(x);
    post.position.set(x,y-.3,-7.55);head.position.set(x,y+3.68,-7.55);
    lamp.position.set(x,y+1.64,-7.27);
    eye.material.color.setHex(f);flare.material.color.setHex(f);sweep.material.color.setHex(f);
    strip.material.color.setHex(g.laser?0xff3326:0xffac21);strip.scale.x=g.width*2;
    arrows.position.set(-side*3.48*offset,.059,-1.15);
    road.material.map=paint[+g.laser];
    const pos=road.geometry.attributes.position;
    for(let k=0;k<pos.count;k++){
     const X=g.x+g.width*(k%31/15-1);
     pos.setXYZ(k,X,floorY(X)+.05,k<31?-6.9:0)
    }
    pos.needsUpdate=true;road.geometry.computeBoundingSphere()
   }
   sweep.visible=road.visible=arrows.visible=flare.visible=strip.visible=!g.dead;
   if(g.dead){eye.material.color.setHex(0x526572);lamp.material.color.setHex(0x536376);return}
   const phase=sin(t*5+g.s),beam=-3.45+phase*3.29;
   lamp.material.color.setHex(phase>0?f:0xffc66e);
   flare.scale.setScalar(1.55+phase*.33);
   head.lookAt(g.x,.08,beam-g.s);
   const e=V(0,-.035,1.286).applyQuaternion(head.quaternion).add(head.position);
   const p=sweep.geometry.attributes.position;
   p.setXYZ(0,e.x,e.y,e.z);p.setXYZ(1,g.x-g.width,.07,beam);p.setXYZ(2,g.x+g.width,.07,beam);p.needsUpdate=true;
   strip.position.set(g.x,.084,beam);sweep.material.opacity=.18+.035*phase;
   arrows.material.opacity=.85+.15*phase
  });
  missiles.forEach(({m,track},i)=>{
   const p=a.rockets[i];m.visible=track.visible=!!p;
   if(!p)return;
   const u=clamp(p.t/p.duration),c=p.c;
   m.position.set(mix(p.x,c.x,u)+p.side*1.72*sin(PI*u),mix(p.y,1.2,u)+3.4*sin(PI*u),-mix(p.start,c.s,u));
   m.rotation.set(atan2(3.4*PI*cos(PI*u),c.s-p.start),-atan2(c.x-p.x+p.side*5.4*cos(PI*u),c.s-p.start),u*7,'YXZ');
   track.position.set(c.x,1.18,-c.s+1);track.scale.setScalar(1.18-.46*u)
  });
  const age=t-a.lastPulse;
  pulse.visible=age<.79;
  if(pulse.visible){
   const size=1+a.pulseSize*(1-pow(1-age/.79,2));pulse.scale.set(size,size*.28,size);
   pulse.position.set(a.blastX,.36,-a.blastS);pulse.rotation.y=t*1.5;
   pulse.children.forEach(o=>o.material.opacity=(o===shell?.29:.94)*(1-age/.79))
  }
  halo.visible=a.stealth>0;
  if(halo.visible){
   coil.material=cloak;for(const satellite of satellites)satellite.material=cloak;cloak.uniforms.time.value=t;halo.position.copy(roll.group.position);
   halo.rotation.y=t*6;halo.scale.setScalar(sz);for(const part of scrapPile)part.visible=false;
   saw.visible=tailMesh.visible=false
  }
  party.visible=disc.visible=dancer.visible=!!partyOn;
  if(!partyOn)return;
  const elapsed=r.rushMax-r.rush,f=smooth(0,.24,elapsed)*smooth(0,.22,r.rush),beat=elapsed*TAU/.375;
  const hop=sz*f*(.14+.86*abs(sin(beat*.5)));
  roll.group.position.y+=hop;
  roll.group.rotation.z+=f*(PI*.5+.28*sin(beat));
  roll.group.rotation.y+=f*.41*cos(beat*.5);
  dancer.scale.setScalar(sz*f);dancer.position.copy(roll.group.position);dancer.rotation.z=f*.28*sin(beat);
  dancer.rotation.y=f*.41*cos(beat*.5);limbs.forEach((arm,i)=>arm.rotation.z=(i?1:-1)*(.57+.92*sin(beat+i*PI)));
  party.position.copy(dancer.position);party.scale.setScalar(f*sz);
  party.children.forEach((o,i)=>{
   const u=(.79*t+i*.32)%1,v=t*2+i*2.402;
   o.position.set(cos(v)*(1.89+u),u*3.36-.86,sin(v)*1.88-.44);o.rotation.z=.49*sin(t*5+i)
  });
  disc.position.set(r.x,floorY(r.x)+.074,-r.s);disc.rotation.y=t*4;disc.scale.setScalar(sz*(1.24+.21*sin(beat)));disc.visible=!overGap(r.s)
 }
 return {show,reset}
})();
