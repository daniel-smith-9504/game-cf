


const FX_TEXTURES=['fx_flame','fx_splash','fx_bubble','fx_star',...Array.from({length:12},(_,i)=>'fx_smoke_'+i),...Array.from({length:16},(_,i)=>'fx_explosion_'+i)];
function fluidSurfaceOpen(world,p){const x=Math.floor(p.x),y=Math.floor(p.y+.65);return x>=0&&x<world.width&&y>=0&&y<world.height&&!world.get(x,y)&&world.water[y*world.width+x]<.2&&world.lava[y*world.width+x]<.2&&(world.poison?.[y*world.width+x]??0)<.2;}
// Fixed storage, compact active range. Effects never add particles to the fluid solver.
class FeedbackPool {
 constructor(capacity=512,random=Math.random){this.capacity=capacity;this.random=random;this.count=0;this.stride=14;this.data=new Float32Array(capacity*this.stride);}
 clear(){this.count=0;}
 spawn(x,y,tile,{count=1,size=.25,life=.7,speed=2,up=1,gravity=-7,growth=0,opacity=1,animation=0}={}){
  const d=this.data,r=this.random;for(let n=0;n<count&&this.count<this.capacity;n++){const i=this.count++*this.stride;d[i]=x;d[i+1]=y;d[i+2]=(r()-.5)*speed;d[i+3]=r()*speed+up;d[i+4]=life;d[i+5]=life;d[i+6]=size*(.8+r()*.4);d[i+7]=tile;d[i+8]=gravity;d[i+9]=growth;d[i+10]=opacity;d[i+11]=animation;d[i+12]=r()*.7;d[i+13]=r()*.7;}
 }
 update(dt){const d=this.data,s=this.stride;for(let n=0;n<this.count;){const i=n*s;d[i+4]-=dt;if(d[i+4]<=0){this.count--;if(n<this.count)d.copyWithin(i,this.count*s,(this.count+1)*s);continue;}d[i+3]+=d[i+8]*dt;d[i]+=d[i+2]*dt;d[i+1]+=d[i+3]*dt;n++;}}
}
class FeedbackView {
 constructor(THREE,scene,images){
  this.pool=new FeedbackPool;this.tiles=['dirt','planks_oak','stone','obsidian','tnt_side','bedrock','grass_side_carried','iron_block','cobblestone',...FX_TEXTURES,'frost_snow','frost_ice','rs_redstone_block','anvil'];this.indices=Object.fromEntries(this.tiles.map((key,i)=>[key,i]));this.sampleTime=0;this.fireTime=0;this.flowing=0;this.lavaPops=0;this.splashes=0;
  const atlas=document.createElement('canvas');atlas.width=atlas.height=512;const ctx=atlas.getContext('2d');ctx.imageSmoothingEnabled=false;this.tiles.forEach((key,i)=>{const img=images[key];ctx.drawImage(img,0,0,img.width,img.width,(i%8)*64,Math.floor(i/8)*64,64,64);});
  const texture=new THREE.CanvasTexture(atlas);texture.magFilter=texture.minFilter=THREE.NearestFilter;texture.generateMipmaps=false;texture.colorSpace=THREE.SRGBColorSpace;
  this.geometry=new THREE.BufferGeometry;this.positions=new Float32Array(512*3);this.appearance=new Float32Array(512*4);this.crops=new Float32Array(512*2);
  this.geometry.setAttribute('position',new THREE.BufferAttribute(this.positions,3).setUsage(THREE.DynamicDrawUsage));this.geometry.setAttribute('appearance',new THREE.BufferAttribute(this.appearance,4).setUsage(THREE.DynamicDrawUsage));this.geometry.setAttribute('crop',new THREE.BufferAttribute(this.crops,2).setUsage(THREE.DynamicDrawUsage));this.geometry.setDrawRange(0,0);
  this.material=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{atlas:{value:texture},viewport:{value:innerHeight}},vertexShader:`attribute vec4 appearance;attribute vec2 crop;uniform float viewport;varying vec4 vAppearance;varying vec2 vCrop;void main(){vAppearance=appearance;vCrop=crop;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=clamp(appearance.x*projectionMatrix[1][1]*viewport*.5,1.,128.);}`,fragmentShader:`uniform sampler2D atlas;varying vec4 vAppearance;varying vec2 vCrop;void main(){float tile=vAppearance.y;vec2 uv=vec2(gl_PointCoord.x,1.-gl_PointCoord.y);if(vAppearance.w>.5)uv=uv*.25+vCrop;vec2 cell=vec2(mod(tile,8.),7.-floor(tile/8.));vec4 c=texture2D(atlas,(cell+clamp(uv,.008,.992))/8.);if(c.a<.1)discard;gl_FragColor=vec4(c.rgb,c.a*vAppearance.z);#include <colorspace_fragment>
}`.replace(';#include',';\n#include')});
  this.mesh=new THREE.Points(this.geometry,this.material);this.mesh.frustumCulled=false;this.mesh.renderOrder=3;scene.add(this.mesh);
 }
 emit(key,x,y,options){this.pool.spawn(x,y,this.indices[key],options);}
 event(ev){const x=ev.x+.5,y=ev.y+.5;
  if(ev.type==='freeze')this.emit('frost_snow',x,y,{count:5,size:.13,life:.5,speed:1.1,up:.25,gravity:-.7});
  if(ev.type==='melt')this.emit('fx_splash',x,y,{count:6,size:.15,life:.45,speed:1.2,up:.3});
  if(ev.type==='break'&&isIceTile(ev.material))this.emit('frost_ice',x,y,{count:10,size:.18,life:.55,speed:2,up:.4});
  else if(ev.type==='break')this.emit(ev.material===ANVIL?'anvil':ev.material===REDSTONE_BLOCK?'rs_redstone_block':this.tiles[Math.min(8,Math.max(0,ev.material-1))],x,y,{count:10,size:.23,life:.6,speed:3,up:.6});
  if(ev.type==='place')this.emit(ev.material===ANVIL?'anvil':ev.material===REDSTONE_BLOCK?'rs_redstone_block':this.tiles[Math.min(8,Math.max(0,ev.material-1))],x,y,{count:4,size:.14,life:.3,speed:1,up:.2});
  if(ev.type==='explosion'){this.emit('fx_explosion_0',x,y,{count:1,size:3.6,life:.65,speed:0,up:0,gravity:0,animation:16});this.emit('fx_smoke_0',x,y,{count:14,size:.65,life:1.4,speed:3,up:.8,gravity:.15,growth:1.1,opacity:.75,animation:12});}
  if(ev.type==='steam'||ev.type==='extinguish')this.emit('fx_smoke_0',x,y,{count:9,size:.4,life:1.1,speed:1,up:1,gravity:.4,growth:1.1,opacity:.65,animation:12});
  if((ev.type==='explosion'||ev.type==='anvil-splash')&&ev.splash){
   const blast=ev.type==='explosion';
   this.emit('fx_splash',x,y+(blast?.45:.85),{count:Math.min(blast?40:24,8+ev.splash),size:.28,life:blast?1.1:.85,speed:blast?12:8,up:blast?10:7,gravity:-16});
  }
  if(ev.type==='zombie-death')this.emit('fx_smoke_0',ev.x,ev.y,{count:7,size:.2,life:.5,speed:1.5,up:.7,gravity:.2,animation:12});
  if(ev.type==='anvil-land')this.emit('anvil',x,y-.4,{count:8,size:.16,life:.35,speed:3,up:1});
  if(ev.type==='duck-star')this.emit('fx_splash',ev.x,ev.y,{count:12,size:.16,life:.65,speed:1.5,up:.5,gravity:.3,growth:.1});
  if(ev.type==='fuse')this.emit('fx_smoke_0',x,y+.6,{count:3,size:.2,life:.5,speed:.3,up:.4,gravity:.2,animation:12});
  if(ev.type==='bucket'&&ev.liquid==='water')this.emit('fx_splash',x,y,{count:7,size:.2,life:.5,speed:2,up:.6});
 }
 clear(){this.pool.clear();this.geometry.setDrawRange(0,0);this.flowing=this.lavaPops=this.splashes=0;this.sampleTime=this.fireTime=0;}
 update(dt,world,pixelHeight){
  this.pool.update(dt);this.sampleTime+=dt;this.fireTime+=dt;
  if(this.sampleTime>=.2){this.sampleTime=0;this.lavaPops=0;let moving=0,splashes=0;const points=world.fluidEngine.particles,stride=Math.max(1,Math.ceil(points.length/64));for(let n=0;n<points.length;n+=stride){const p=points[n];if(p.kind!==1&&p.vx*p.vx+p.vy*p.vy>.8)moving++;if(p.kind!==1&&splashes<3&&p.vy<-.8&&fluidSurfaceOpen(world,p)&&world.get(Math.floor(p.x),Math.floor(p.y-.45))){this.emit('fx_splash',p.x,p.y,{count:2,size:.18,life:.35,speed:1.4,up:.7});splashes++;}else if(p.kind===1&&n%3===0&&Math.random()<.12&&fluidSurfaceOpen(world,p)){this.lavaPops++;this.emit('fx_flame',p.x,p.y+.2,{size:.2,life:.65,speed:.2,up:.5,gravity:.15});}}this.flowing=moving;this.splashes=splashes;}
  if(this.fireTime>=.22){this.fireTime=0;let count=0;for(const[i]of world.fires){if(count++>=12)break;this.emit('fx_smoke_0',i%world.width+.5,Math.floor(i/world.width)+1.1,{size:.25,life:1.2,speed:.25,up:.65,gravity:.15,growth:.6,opacity:.65,animation:12});}let fuseCount=0;for(const[i]of world.fuses){if(fuseCount++>=8)break;this.emit('fx_smoke_0',i%world.width+.5,Math.floor(i/world.width)+1,{size:.16,life:.5,speed:.2,up:.55,gravity:.1,animation:12});}}
  const d=this.pool.data;for(let n=0;n<this.pool.count;n++){const i=n*this.pool.stride,k=n*4,j=n*3,age=1-d[i+4]/d[i+5];this.positions[j]=d[i];this.positions[j+1]=d[i+1];this.positions[j+2]=1.24;this.appearance[k]=d[i+6]*(1+d[i+9]*age);this.appearance[k+1]=d[i+7]+Math.min(Math.max(0,d[i+11]-1),Math.floor(age*d[i+11]));this.appearance[k+2]=d[i+10]*Math.min(1,d[i+4]*5);this.appearance[k+3]=d[i+7]<9?1:0;this.crops[n*2]=d[i+12];this.crops[n*2+1]=d[i+13];}
  this.geometry.setDrawRange(0,this.pool.count);if(this.pool.count){this.geometry.attributes.position.needsUpdate=true;this.geometry.attributes.appearance.needsUpdate=true;this.geometry.attributes.crop.needsUpdate=true;}this.material.uniforms.viewport.value=pixelHeight;
 }
}
