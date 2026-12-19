
// Smooth metaball surface, clipped at the exact terrain front with mirrored wall density.
const FLUID_FRONT_Z=.4405;
class FluidView{
 constructor(THREE,scene,waterTexture,lavaTexture,width,height){this.THREE=THREE;this.width=width;this.height=height;this.sky=20;this.scale=12;this.canvas=document.createElement('canvas');this.canvas.width=width*this.scale;this.canvas.height=(height+this.sky)*this.scale;this.ctx=this.canvas.getContext('2d');this.field=new THREE.CanvasTexture(this.canvas);this.field.minFilter=this.field.magFilter=THREE.LinearFilter;this.field.generateMipmaps=false;this.solidBytes=new Uint8Array(width*(height+this.sky));this.solid=new THREE.DataTexture(this.solidBytes,width,height+this.sky,THREE.RedFormat);this.solid.minFilter=this.solid.magFilter=THREE.NearestFilter;this.stamps=[this.stamp('255,0,0'),this.stamp('0,255,0'),this.stamp('0,0,255')];this.last=-1;this.world=null;this.revision=-1;
  this.material=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{field:{value:this.field},solid:{value:this.solid},waterMap:{value:waterTexture},lavaMap:{value:lavaTexture},texel:{value:new THREE.Vector2(1/this.canvas.width,1/this.canvas.height)},size:{value:new THREE.Vector2(width,height+this.sky)},time:{value:0}},vertexShader:'varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',fragmentShader:`
varying vec2 vUv;uniform sampler2D field,solid,waterMap,lavaMap;uniform vec2 texel,size;uniform float time;
void main(){if(texture2D(solid,vUv).r>.5)discard;
 // Linear filtering must not blend density through the neighboring solid at a corner.
 vec2 grid=vUv*size,cell=floor(grid),local=fract(grid),inset=texel*size*.5,uv=vUv;
 if(local.x<inset.x||local.x>1.-inset.x){vec2 neighbor=(cell+vec2(local.x<.5?-.5:1.5,.5))/size;if(texture2D(solid,neighbor).r>.5)uv.x=clamp(uv.x,cell.x/size.x+texel.x*.5,(cell.x+1.)/size.x-texel.x*.5);}
 if(local.y<inset.y||local.y>1.-inset.y){vec2 neighbor=(cell+vec2(.5,local.y<.5?-.5:1.5))/size;if(texture2D(solid,neighbor).r>.5)uv.y=clamp(uv.y,cell.y/size.y+texel.y*.5,(cell.y+1.)/size.y-texel.y*.5);}
 vec3 d=texture2D(field,uv).rgb;float wa=smoothstep(.28,.42,d.r),la=smoothstep(.28,.42,d.g),pa=smoothstep(.28,.42,d.b);float alpha=max(max(wa*.94,la),pa*.96);if(alpha<.02)discard;
 // Shade only the free upper boundary. Density ripples inside the pool are not bubbles.
 vec2 above=vUv+vec2(0.,texel.y*2.);vec3 upper=texture2D(field,above).rgb;
 float airAbove=1.-step(.5,texture2D(solid,above).r);float waterRim=wa*(1.-smoothstep(.20,.40,upper.r))*airAbove;float lavaRim=la*(1.-smoothstep(.20,.40,upper.g))*airAbove;
 vec2 tile=fract(vUv*size+vec2(time*.018,time*.027));vec3 wc=mix(vec3(.035,.34,.79),texture2D(waterMap,tile).rgb+vec3(0.,.12,.23),.16);wc+=vec3(.16,.29,.30)*waterRim;
 vec3 lc=texture2D(lavaMap,fract(vUv*size+vec2(-time*.005,time*.008))).rgb;lc=mix(lc,vec3(1.,.43,.04),.18);lc+=vec3(.16,.06,0.)*lavaRim;
 vec3 pc=vec3(.36,.055,.58)+texture2D(waterMap,tile).rgb*vec3(.10,.04,.18);pc+=vec3(.23,.10,.30)*pa*(1.-smoothstep(.20,.40,upper.b))*airAbove;gl_FragColor=vec4((wc*wa+lc*la+pc*pa)/(wa+la+pa+.0001),alpha);
}`});this.mesh=new THREE.Mesh(new THREE.PlaneGeometry(width,height+this.sky),this.material);this.mesh.position.set(width/2,(height+this.sky)/2,FLUID_FRONT_Z);scene.add(this.mesh);
 }
 resize(width,height){if(width===this.width&&height===this.height)return;const THREE=this.THREE;this.width=width;this.height=height;this.scale=Math.min(12,Math.floor(768/Math.max(width,height+this.sky)));this.canvas.width=width*this.scale;this.canvas.height=(height+this.sky)*this.scale;this.field.dispose();this.field=new THREE.CanvasTexture(this.canvas);this.field.minFilter=this.field.magFilter=THREE.LinearFilter;this.field.generateMipmaps=false;this.solid.dispose();this.solidBytes=new Uint8Array(width*(height+this.sky));this.solid=new THREE.DataTexture(this.solidBytes,width,height+this.sky,THREE.RedFormat);this.solid.minFilter=this.solid.magFilter=THREE.NearestFilter;this.material.uniforms.field.value=this.field;this.material.uniforms.solid.value=this.solid;this.material.uniforms.texel.value.set(1/this.canvas.width,1/this.canvas.height);this.material.uniforms.size.value.set(width,height+this.sky);this.mesh.geometry.dispose();this.mesh.geometry=new THREE.PlaneGeometry(width,height+this.sky);this.mesh.position.set(width/2,(height+this.sky)/2,FLUID_FRONT_Z);this.world=null;this.revision=-1;}
 stamp(rgb){const c=document.createElement('canvas');c.width=c.height=40;const g=c.getContext('2d'),gradient=g.createRadialGradient(20,20,0,20,20,20);gradient.addColorStop(0,'rgba('+rgb+',1)');gradient.addColorStop(.4,'rgba('+rgb+',.92)');gradient.addColorStop(.72,'rgba('+rgb+',.46)');gradient.addColorStop(1,'rgba('+rgb+',0)');g.fillStyle=gradient;g.fillRect(0,0,40,40);return c;}
 isWall(x,y){return x>=0&&x<this.width&&y>=0&&y<this.height&&!!this.solidBytes[y*this.width+x];}
 drawParticle(p,alpha){
  const s=this.scale,r=p.kind===1?.38:.36,x=(p.previousX??p.x)*(1-alpha)+p.x*alpha,y=(p.previousY??p.y)*(1-alpha)+p.y*alpha;
  const cx=Math.floor(x),cy=Math.floor(y);
  // Mirror only the density kernel into touching solids. The solid mask still
  // clips it, so water reaches the wall without changing simulation volume.
  const mx=x-cx<r&&this.isWall(cx-1,cy)?2*cx-x:cx+1-x<r&&this.isWall(cx+1,cy)?2*(cx+1)-x:null;
  const my=y-cy<r&&this.isWall(cx,cy-1)?2*cy-y:cy+1-y<r&&this.isWall(cx,cy+1)?2*(cy+1)-y:null;
  const draw=(px,py)=>{
   const stamp=this.stamps[p.kind],dx=(px-r)*s,dy=(this.height+this.sky-py-r)*s,diameter=2*r*s;
   if(mx===null||my===null){this.ctx.drawImage(stamp,dx,dy,diameter,diameter);return;}
   // Two perpendicular walls seal the opposite diagonal. All four reflected
   // kernels may fill this air cell, but none may paint a puddle beyond that seal.
   const left=Math.max(dx,cx*s),top=Math.max(dy,(this.height+this.sky-cy-1)*s),right=Math.min(dx+diameter,(cx+1)*s),bottom=Math.min(dy+diameter,(this.height+this.sky-cy)*s);
   if(right<=left||bottom<=top)return;
   const sourceScale=stamp.width/diameter;
   this.ctx.drawImage(stamp,(left-dx)*sourceScale,(top-dy)*sourceScale,(right-left)*sourceScale,(bottom-top)*sourceScale,left,top,right-left,bottom-top);
  };
  draw(x,y);
  if(mx!==null)draw(mx,y);
  if(my!==null)draw(x,my);
  if(mx!==null&&my!==null)draw(mx,my);
 }
 update(now,world,alpha=1,renderer=null){this.resize(world.width??this.width,world.height??this.height);this.material.uniforms.time.value=now;const changed=this.world!==world||this.revision!==world.revision;if(changed){for(let i=0;i<this.solidBytes.length;i++)this.solidBytes[i]=world.blocks[i]?255:0;this.solid.needsUpdate=true;this.world=world;this.revision=world.revision;}this.last=now;this.mesh.visible=world.fluidEngine.particles.length>0;if(!this.mesh.visible)return;
  if(renderer){this.densityPass??=new FluidDensityPass(this.THREE);this.material.uniforms.field.value=this.densityPass.render(renderer,this,world.fluidEngine.particles,alpha);return;}
  this.material.uniforms.field.value=this.field;const ctx=this.ctx;ctx.globalCompositeOperation='source-over';ctx.fillStyle='#000';ctx.fillRect(0,0,this.canvas.width,this.canvas.height);ctx.globalCompositeOperation='lighter';for(const p of world.fluidEngine.particles)this.drawParticle(p,alpha);this.field.needsUpdate=true;
 }
}
