
// Each duck is its own reservoir. The waterline fills the body, with no floating bar.
class DuckView{
 constructor(THREE,scene,textures){
  this.groups=[];
  const box=new THREE.BoxGeometry(1,1,1),special=new THREE.MeshLambertMaterial({map:textures.diamond_block,color:'#bffaff',emissive:'#168eae',emissiveIntensity:.8}),gold=new THREE.MeshLambertMaterial({map:textures.gold_block,color:'#ffe993'}),eye=new THREE.MeshLambertMaterial({map:textures.wool_colored_black}),pose=new THREE.Object3D;
  for(let i=0;i<3;i++){
   const root=new THREE.Group,body=new THREE.Group;root.add(body);
   const fillUniform={value:0},reservoir=new THREE.MeshBasicMaterial({map:textures.sponge});
   reservoir.customProgramCacheKey=()=> 'duck-reservoir-solid-v2';
   reservoir.onBeforeCompile=shader=>{
    shader.uniforms.duckFill=fillUniform;shader.uniforms.duckWaterMap={value:textures.water_still};
    shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying float vDuckY;').replace('#include <begin_vertex>',`#include <begin_vertex>
vec4 duckPosition=vec4(transformed,1.);
#ifdef USE_INSTANCING
 duckPosition=instanceMatrix*duckPosition;
#endif
vDuckY=duckPosition.y;`);
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying float vDuckY;uniform float duckFill;uniform sampler2D duckWaterMap;').replace('#include <map_fragment>',`#include <map_fragment>
float duckLevel=mix(-.34,.395,duckFill);
float filled=step(.0001,duckFill)*step(vDuckY,duckLevel);
float border=1.-step(.055,min(min(vMapUv.x,1.-vMapUv.x),min(vMapUv.y,1.-vMapUv.y)));
vec3 duckWater=mix(vec3(.04,.34,.88),texture2D(duckWaterMap,vMapUv).rgb+vec3(0.,.12,.25),.24);
float rim=(1.-smoothstep(.008,.035,abs(vDuckY-duckLevel)))*step(.0001,duckFill);
vec3 drySponge=diffuseColor.rgb*vec3(1.,.94,.64);
diffuseColor.rgb=mix(drySponge,duckWater,filled*.86);
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.90,.85,.45),border*.8);
diffuseColor.rgb+=vec3(.12,.23,.30)*rim;
diffuseColor.a=1.;`);
   };
   const skin=new THREE.InstancedMesh(box,reservoir,3);body.add(skin);
   [[.72,.44,.5,-.12,-.12,0],[.43,.43,.44,.2,.18,.02],[.25,.24,.4,-.52,-.04,0]].forEach(([w,h,d,x,y,z],n)=>{pose.position.set(x,y,z);pose.scale.set(w,h,d);pose.updateMatrix();skin.setMatrixAt(n,pose.matrix);});skin.computeBoundingSphere();
   const part=(w,h,d,x,y,z,material)=>{const mesh=new THREE.Mesh(box,material);mesh.scale.set(w,h,d);mesh.position.set(x,y,z);body.add(mesh);return mesh;};
   part(.29,.13,.38,.49,.09,.03,gold);part(.075,.09,.035,.28,.26,.255,eye);
   const crest=part(.22,.12,.3,.2,.46,.02,gold);crest.visible=false;
   const glow=new THREE.Mesh(new THREE.PlaneGeometry(2.5,2.5),new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{strength:{value:.6}},vertexShader:'varying vec2 glowUv;void main(){glowUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 glowUv;uniform float strength;void main(){float a=pow(max(0.,1.-length(glowUv-.5)*2.),2.)*strength;gl_FragColor=vec4(.15,.8,1.,a);}'}));
   glow.position.z=-.25;root.add(glow);
   const ring=new THREE.Mesh(new THREE.RingGeometry(.64,.675,32),new THREE.MeshBasicMaterial({color:'#6eeeff',transparent:true,opacity:.65,blending:THREE.AdditiveBlending,depthWrite:false}));ring.position.z=-.15;root.add(ring);
   const light=new THREE.PointLight('#55dfff',2.2,3.5,2);light.position.set(0,.1,1);root.add(light);
   const sparks=Array.from({length:4},()=>{const mesh=new THREE.Mesh(new THREE.PlaneGeometry(.08,.08),new THREE.MeshBasicMaterial({color:'#d0fcff',transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));mesh.rotation.z=Math.PI/4;root.add(mesh);return mesh;});
   glow.visible=ring.visible=light.visible=false;for(const spark of sparks)spark.visible=false;
   scene.add(root);this.groups.push({root,body,skin,crest,reservoir,fillUniform,special,glow,ring,light,sparks,lastPercent:-1,lastSpecial:false});
  }
 }
 update(world,time=0,camera=null,canvas=null,alpha=1){
  let changed=false;
  world.ducks.forEach((duck,i)=>{
   const v=this.groups[i],progress=duckHydration(duck),moving=duck.carrier!=null||duck.falling;
   const x=moving?(duck.previousX??duck.x)*(1-alpha)+duck.x*alpha:duck.x,y=moving?(duck.previousY??duck.y)*(1-alpha)+duck.y*alpha:duck.y,scale=progress.special?1.18:duck.carriedSize?.65:1;
   v.root.position.set(x,y,1.15);v.root.scale.set(scale*(world.zombies?.actors[duck.carrier]?.facing||duck.facing||1),scale,scale);
   v.body.visible=true;v.skin.material=progress.special?v.special:v.reservoir;v.crest.visible=progress.special;v.fillUniform.value=progress.percent/100;v.body.position.y=progress.special?Math.sin(time*2+i)*.07:0;
   v.glow.visible=v.ring.visible=v.light.visible=progress.special;v.glow.material.uniforms.strength.value=.55+Math.sin(time*3+i)*.12;v.light.intensity=2.2+Math.sin(time*3+i)*.3;
   v.ring.scale.setScalar(1+Math.sin(time*2+i)*.08);
   v.sparks.forEach((spark,n)=>{spark.visible=progress.special;const angle=time*.6+n*Math.PI/2;spark.position.set(Math.cos(angle)*.85,Math.sin(angle)*.72,.3);spark.material.opacity=.5+Math.sin(time*4+n)*.35;});
   if(progress.percent!==v.lastPercent||progress.special!==v.lastSpecial){changed=true;v.lastPercent=progress.percent;v.lastSpecial=progress.special;}
  });
  return changed;
 }
}
