// Presentation only: accumulate particle kernels in one instanced GPU draw.
// Physics positions, mass and the solver are never changed by this pass.
class FluidDensityPass{
 constructor(THREE){
  this.THREE=THREE;this.count=0;this.width=0;this.height=0;this.scale=0;
  const capacity=8192*4;
  this.centers=new Float32Array(capacity*4);this.clips=new Float32Array(capacity*2);
  this.geometry=new THREE.InstancedBufferGeometry();
  this.geometry.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,1,0]),3));
  this.geometry.setIndex([0,1,2,0,2,3]);
  this.centerAttribute=new THREE.InstancedBufferAttribute(this.centers,4).setUsage(THREE.DynamicDrawUsage);
  this.clipAttribute=new THREE.InstancedBufferAttribute(this.clips,2).setUsage(THREE.DynamicDrawUsage);
  this.geometry.setAttribute('centerKind',this.centerAttribute);this.geometry.setAttribute('clipCell',this.clipAttribute);
  const canvas=document.createElement('canvas');canvas.width=canvas.height=40;
  const ctx=canvas.getContext('2d'),gradient=ctx.createRadialGradient(20,20,0,20,20,20);
  gradient.addColorStop(0,'rgba(255,255,255,1)');gradient.addColorStop(.4,'rgba(255,255,255,.92)');gradient.addColorStop(.72,'rgba(255,255,255,.46)');gradient.addColorStop(1,'rgba(255,255,255,0)');ctx.fillStyle=gradient;ctx.fillRect(0,0,40,40);
  this.stamp=new THREE.CanvasTexture(canvas);this.stamp.minFilter=this.stamp.magFilter=THREE.LinearFilter;this.stamp.generateMipmaps=false;
  this.material=new THREE.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,toneMapped:false,
   blending:THREE.CustomBlending,blendEquation:THREE.AddEquation,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,
   uniforms:{stamp:{value:this.stamp}},
   vertexShader:`attribute vec4 centerKind;attribute vec2 clipCell;varying vec2 kernelUV,worldXY,sealedCell;varying vec3 liquidColor;
void main(){kernelUV=position.xy*.5+.5;worldXY=centerKind.xy+position.xy*centerKind.z;sealedCell=clipCell;
 liquidColor=centerKind.w<.5?vec3(1.,0.,0.):centerKind.w<1.5?vec3(0.,1.,0.):vec3(0.,0.,1.);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(worldXY,0.,1.);}`,
   fragmentShader:`uniform sampler2D stamp;varying vec2 kernelUV,worldXY,sealedCell;varying vec3 liquidColor;
void main(){if(sealedCell.x>=0.&&(worldXY.x<sealedCell.x||worldXY.x>sealedCell.x+1.||worldXY.y<sealedCell.y||worldXY.y>sealedCell.y+1.))discard;
 gl_FragColor=vec4(liquidColor*texture2D(stamp,kernelUV).a,0.);}`});
  this.scene=new THREE.Scene();this.mesh=new THREE.Mesh(this.geometry,this.material);this.mesh.frustumCulled=false;this.scene.add(this.mesh);
  this.camera=new THREE.OrthographicCamera(0,1,1,0,.1,10);this.camera.position.z=1;this.clearColor=new THREE.Color();
  this.target=new THREE.WebGLRenderTarget(1,1,{minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,depthBuffer:false,stencilBuffer:false,generateMipmaps:false});
 }
 append(x,y,r,kind,cx,cy){
  const n=this.count++,i=n*4,j=n*2;
  this.centers[i]=x;this.centers[i+1]=y;this.centers[i+2]=r;this.centers[i+3]=kind;
  this.clips[j]=cx;this.clips[j+1]=cy;
 }
 render(renderer,view,particles,alpha){
  const width=view.width,height=view.height+view.sky,scale=view.scale;
  if(this.width!==width||this.height!==height||this.scale!==scale){this.width=width;this.height=height;this.scale=scale;this.target.setSize(width*scale,height*scale);this.camera.right=width;this.camera.top=height;this.camera.updateProjectionMatrix();}
  this.count=0;
  for(const p of particles){
   const r=p.kind===1?.38:.36,x=(p.previousX??p.x)*(1-alpha)+p.x*alpha,y=(p.previousY??p.y)*(1-alpha)+p.y*alpha,cx=Math.floor(x),cy=Math.floor(y);
   const mx=x-cx<r&&view.isWall(cx-1,cy)?2*cx-x:cx+1-x<r&&view.isWall(cx+1,cy)?2*(cx+1)-x:null;
   const my=y-cy<r&&view.isWall(cx,cy-1)?2*cy-y:cy+1-y<r&&view.isWall(cx,cy+1)?2*(cy+1)-y:null;
   const clip=mx!==null&&my!==null,clipX=clip?cx:-1,clipY=clip?cy:-1;
   this.append(x,y,r,p.kind,clipX,clipY);
   if(mx!==null)this.append(mx,y,r,p.kind,clipX,clipY);
   if(my!==null)this.append(x,my,r,p.kind,clipX,clipY);
   if(clip)this.append(mx,my,r,p.kind,clipX,clipY);
  }
  this.geometry.instanceCount=this.count;this.centerAttribute.needsUpdate=true;this.clipAttribute.needsUpdate=true;
  const previous=renderer.getRenderTarget(),alphaBefore=renderer.getClearAlpha(),autoClear=renderer.autoClear;
  renderer.getClearColor(this.clearColor);
  try{renderer.setRenderTarget(this.target);renderer.setClearColor(0,0);renderer.autoClear=false;renderer.clear();renderer.render(this.scene,this.camera);}
  finally{renderer.setRenderTarget(previous);renderer.setClearColor(this.clearColor,alphaBefore);renderer.autoClear=autoClear;}
  return this.target.texture;
 }
 dispose(){this.target.dispose();this.geometry.dispose();this.material.dispose();this.stamp.dispose();}
}
