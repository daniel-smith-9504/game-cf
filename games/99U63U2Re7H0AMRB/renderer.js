/* Small dependency-free WebGL2 renderer. GLSL and scene.js are shared exactly
 * with tools/egl_render.py. Offscreen HDR, shadow map and photographic resolve.
 */
(function(root){'use strict';
class Renderer{
 constructor(canvas,scene,shaders,images,initialQuality,opts){
  this.canvas=canvas;this.scene=scene;this.quality=(initialQuality==='low'||initialQuality==='medium'||initialQuality==='high')?initialQuality:'medium';this.exposure=.95;this.cameraRig=new root.ReactorCamera.CameraRig();this.drawCalls=5;
  const isMob = !!root.ReactorDevice?.mobile;
  const baseAttr = {alpha:false, antialias:false, depth:true, preserveDrawingBuffer:false};
  const alphaAttr = {alpha:true, antialias:false, depth:true, preserveDrawingBuffer:false};
  let fallbackContext = false;
  let rawGL = null;
  if (isMob) {
      const mobBase = {...baseAttr, failIfMajorPerformanceCaveat:true};
      const mobAlpha = {...alphaAttr, failIfMajorPerformanceCaveat:true};
      rawGL = canvas.getContext('webgl2', mobBase);
      if (!rawGL) {
          rawGL = canvas.getContext('webgl2', mobAlpha);
          if (rawGL) fallbackContext = true;
      }
  } else {
      rawGL = canvas.getContext('webgl2', {...baseAttr, powerPreference:'high-performance'})
          || canvas.getContext('webgl2', baseAttr);
      if (!rawGL) {
          rawGL = canvas.getContext('webgl2', alphaAttr);
          if (rawGL) fallbackContext = true;
      }
  }
  const allocations = [];
  const release = {createBuffer:'deleteBuffer', createTexture:'deleteTexture',
      createShader:'deleteShader', createProgram:'deleteProgram',
      createFramebuffer:'deleteFramebuffer', createRenderbuffer:'deleteRenderbuffer',
      createVertexArray:'deleteVertexArray'};
  const gl = this.gl = rawGL && new Proxy(rawGL, {
      get(target, name) {
          const value = Reflect.get(target, name, target);
          if (typeof value !== 'function') return value;
          return function (...args) {
              const result = value.apply(target, args);
              if (result && release[name]) allocations.push([release[name], result]);
              return result;
          };
      }
  });
  if(!gl){
  const hasApi=typeof WebGL2RenderingContext==='function';
  const err=new Error(hasApi
   ?(isMob?'当前客户端 WebGL2 硬件加速不可用（为防客户端闪退已停止加载）；请点右上角分享在系统浏览器（Chrome / Edge）中打开':'浏览器未启用 WebGL2，请确认已开启硬件加速，或换用新版 Chrome / Edge 浏览器')
   :(isMob?'当前客户端内核不支持 WebGL2，请点右上角分享并在系统浏览器（Chrome / Edge）中打开':'当前浏览器不支持 WebGL2，请升级或换用新版 Chrome / Edge / Safari 浏览器'));
  err.stage='图形初始化';
  err.noAutoRetry=true;
  throw err;
 }
  try {
  this.mobile=!!root.ReactorDevice?.mobile;this.floatColor=!this.mobile&&!!gl.getExtension('EXT_color_buffer_float');this.anisotropy=gl.getExtension('EXT_texture_filter_anisotropic');
  this.info={vendor:gl.getParameter(gl.VENDOR),renderer:gl.getParameter(gl.RENDERER),webgl:gl.getParameter(gl.VERSION),hdr:this.floatColor};
  const debug=gl.getExtension('WEBGL_debug_renderer_info');if(debug)this.info.renderer=gl.getParameter(debug.UNMASKED_RENDERER_WEBGL);
  if(this.mobile&&/swiftshader|llvmpipe|softpipe|software|basic render/i.test(String(this.info.renderer||''))){
   try{rawGL.getExtension('WEBGL_lose_context')?.loseContext();}catch(_){}
   const err=new Error('当前客户端仅启用了软件渲染，为防客户端闪退已停止加载；请点右上角分享在系统浏览器（Chrome / Edge）中打开');
   err.stage='图形初始化';err.noAutoRetry=true;throw err;
  }
  const devMem=typeof navigator!=='undefined'?Number(navigator.deviceMemory):0;
  this.fallbackContext=fallbackContext;
  this.safeMobile=!!(this.mobile&&(opts?.safe||fallbackContext||(devMem>0&&devMem<=4)));
  const sceneVertex=this.mobile?shaders.sceneVert:shaders.sceneVert.replace('void main(){','invariant gl_Position;\nvoid main(){');this.program=this.makeProgram(sceneVertex,this.mobile?shaders.mobileFrag:shaders.sceneFrag);this.depthProgram=this.mobile?null:this.makeProgram(sceneVertex,shaders.sceneFrag.slice(0,shaders.sceneFrag.indexOf('void main(){'))+'void main(){int id=vMeta.y>=0.?int(vMeta.y+.1):-1;float opacity=obstacleOpacity(vWorld,id);if(opacity<.999)discard;fragColor=vec4(0.);}');this.shadowProgram=this.makeProgram(shaders.shadowVert,shaders.shadowFrag);this.postProgram=this.makeProgram(shaders.postVert,shaders.postFrag);
  this.desktopShaders=this.mobile?shaders:null;this.highTexturesReady=!this.mobile;this.useDesktopPBR=false;this._mobProg=this.program;this._pbrProg=null;
  this.resources={meshUploads:0,meshReleases:0,gridUploads:0,gridReleases:0};
  this.createGeometry(scene);
  this.emptyVAO=gl.createVertexArray();this.albedo=this.imageTexture(images.albedo);this.normal=this.imageTexture(images.normal);this.labels=this.imageTexture(images.labels);this.paintDetail=this.imageTexture(images.paintDetail);this.bareDetail=this.imageTexture(images.bareDetail);this.microDetail=this.imageTexture(images.microDetail);
  this.sceneDetail=this.imageTexture(images.sceneDetail);
  this.heights=new Float32Array(root.ReactorConfig.CHANNEL_CAPACITY);
  this.heightTex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,this.heightTex);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.R32F,32,128,0,gl.RED,gl.FLOAT,this.heights);this.nearestTexture();
  this.frame=0;this.cpuMS=0;this.lastResize='';this.shadowSize=0;
  gl.depthFunc(gl.LEQUAL);gl.frontFace(gl.CCW);gl.clearDepth(1);this.resize();
  } catch (error) {
      this.gl = rawGL;
      if (!rawGL.isContextLost()) {
          for (let i = allocations.length - 1; i >= 0; i--) {
              const [method, resource] = allocations[i];
              rawGL[method](resource);
          }
      }
      throw error;
  }
  this.gl = rawGL;
 }
 nearestTexture(){const g=this.gl;for(const param of [g.TEXTURE_MIN_FILTER,g.TEXTURE_MAG_FILTER])g.texParameteri(g.TEXTURE_2D,param,g.NEAREST);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);}
 createGeometry(scene){
  const g=this.gl,vao=g.createVertexArray(),buffer=g.createBuffer(),grid=g.createTexture();
  g.bindVertexArray(vao);g.bindBuffer(g.ARRAY_BUFFER,buffer);g.bufferData(g.ARRAY_BUFFER,scene.vertices,g.STATIC_DRAW);
  [[0,3,0],[1,3,3],[2,3,6],[3,2,9],[4,3,11],[5,3,14]].forEach(([i,n,o])=>{g.enableVertexAttribArray(i);g.vertexAttribPointer(i,n,g.FLOAT,false,scene.stride*4,o*4);});
  g.bindTexture(g.TEXTURE_2D,grid);g.texImage2D(g.TEXTURE_2D,0,g.RGBA8,scene.gridWidth,scene.gridWidth,0,g.RGBA,g.UNSIGNED_BYTE,scene.gridBytes);this.nearestTexture();
  this.createInstances(scene);
  this.vao=vao;this.buffer=buffer;this.gridTex=grid;this.scene=scene;this.resources.meshUploads++;this.resources.gridUploads++;
 }
 createInstances(scene){
  const g=this.gl;this.instanceVAO=g.createVertexArray();this.prototypeBuffer=g.createBuffer();this.instanceBuffer=g.createBuffer();
  g.bindVertexArray(this.instanceVAO);g.bindBuffer(g.ARRAY_BUFFER,this.prototypeBuffer);g.bufferData(g.ARRAY_BUFFER,scene.prototypeVertices,g.STATIC_DRAW);
  [[0,3,0],[1,3,3],[2,3,6],[3,2,9],[4,3,11],[5,3,14]].forEach(([i,n,o])=>{g.enableVertexAttribArray(i);g.vertexAttribPointer(i,n,g.FLOAT,false,scene.stride*4,o*4);});
  g.bindBuffer(g.ARRAY_BUFFER,this.instanceBuffer);g.bufferData(g.ARRAY_BUFFER,scene.instanceData,g.STATIC_DRAW);g.enableVertexAttribArray(6);g.vertexAttribPointer(6,4,g.FLOAT,false,16,0);g.vertexAttribDivisor(6,1);
  this.shadowInstanceVAO=g.createVertexArray();this.shadowPrototypeBuffer=g.createBuffer();
  g.bindVertexArray(this.shadowInstanceVAO);g.bindBuffer(g.ARRAY_BUFFER,this.shadowPrototypeBuffer);g.bufferData(g.ARRAY_BUFFER,scene.shadowPrototypeVertices||scene.prototypeVertices,g.STATIC_DRAW);
  [[0,3,0],[1,3,3],[2,3,6],[3,2,9],[4,3,11],[5,3,14]].forEach(([i,n,o])=>{g.enableVertexAttribArray(i);g.vertexAttribPointer(i,n,g.FLOAT,false,scene.stride*4,o*4);});
  g.bindBuffer(g.ARRAY_BUFFER,this.instanceBuffer);g.enableVertexAttribArray(6);g.vertexAttribPointer(6,4,g.FLOAT,false,16,0);g.vertexAttribDivisor(6,1);
 }
 drawGeometry(program,onlyInstances=false){const g=this.gl;if(!onlyInstances){this.uniforms(program,{uInstanced:0,uObstaclePass:0});g.bindVertexArray(this.vao);g.drawArrays(g.TRIANGLES,0,this.scene.counts.staticVertices);}this.uniforms(program,{uInstanced:1,uObstaclePass:0});g.bindVertexArray(program===this.shadowProgram?this.shadowInstanceVAO:this.instanceVAO);g.drawArraysInstanced(g.TRIANGLES,0,program===this.shadowProgram?(this.scene.shadowPrototypeVertices||this.scene.prototypeVertices).length/17:this.scene.counts.prototypeVertices,this.scene.channels.length);if(!onlyInstances&&program===this.program){g.depthMask(true);g.enable(g.BLEND);g.blendFuncSeparate(g.SRC_ALPHA,g.ONE_MINUS_SRC_ALPHA,g.ONE,g.ONE_MINUS_SRC_ALPHA);this.uniforms(program,{uInstanced:0,uObstaclePass:1});g.bindVertexArray(this.vao);g.drawArrays(g.TRIANGLES,0,this.scene.counts.staticVertices);g.disable(g.BLEND);this.uniforms(program,{uObstaclePass:0});}}
 replaceScene(scene){
  this.gl.deleteVertexArray(this.shadowInstanceVAO);this.gl.deleteBuffer(this.shadowPrototypeBuffer);
  const old={vao:this.vao,buffer:this.buffer,grid:this.gridTex,instanceVAO:this.instanceVAO,prototypeBuffer:this.prototypeBuffer,instanceBuffer:this.instanceBuffer};
  this.createGeometry(scene);
  this.gl.deleteVertexArray(old.instanceVAO);this.gl.deleteBuffer(old.prototypeBuffer);this.gl.deleteBuffer(old.instanceBuffer);
  this.gl.deleteVertexArray(old.vao);this.gl.deleteBuffer(old.buffer);this.gl.deleteTexture(old.grid);
  this.resources.meshReleases++;this.resources.gridReleases++;
  return this;
 }
 shader(type,text){const g=this.gl,s=g.createShader(type);g.shaderSource(s,text);g.compileShader(s);if(!g.getShaderParameter(s,g.COMPILE_STATUS)){const m=g.getShaderInfoLog(s);g.deleteShader(s);const err=new Error(m||'着色器编译失败');if(!g.isContextLost()){err.stage='着色器编译';err.noAutoRetry=true;}throw err;}return s;}
 makeProgram(v,f){const g=this.gl,p=g.createProgram(),a=this.shader(g.VERTEX_SHADER,v),b=this.shader(g.FRAGMENT_SHADER,f);g.attachShader(p,a);g.attachShader(p,b);g.linkProgram(p);g.deleteShader(a);g.deleteShader(b);if(!g.getProgramParameter(p,g.LINK_STATUS)){const err=new Error(g.getProgramInfoLog(p)||'着色器链接失败');if(!g.isContextLost()){err.stage='着色器编译';err.noAutoRetry=true;}g.deleteProgram(p);throw err;}const uniforms={};for(let i=0;i<g.getProgramParameter(p,g.ACTIVE_UNIFORMS);i++){const s=g.getActiveUniform(p,i),name=s.name.replace(/\[0\]$/,'');uniforms[name]={location:g.getUniformLocation(p,s.name),type:s.type,size:s.size};}return {p,uniforms};}
 uniforms(p,values){const g=this.gl;for(const [name,v]of Object.entries(values)){const u=p.uniforms[name];if(!u)continue;const l=u.location;switch(u.type){case g.FLOAT:if(typeof v==='number')g.uniform1f(l,v);else g.uniform1fv(l,v);break;case g.FLOAT_VEC2:g.uniform2fv(l,v);break;case g.FLOAT_VEC3:g.uniform3fv(l,v);break;case g.FLOAT_VEC4:g.uniform4fv(l,v);break;case g.FLOAT_MAT4:g.uniformMatrix4fv(l,false,v);break;case g.SAMPLER_2D:case g.INT:g.uniform1i(l,v);break;}}}
 imageTexture(image,existing){const g=this.gl,t=existing||g.createTexture();g.bindTexture(g.TEXTURE_2D,t);g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL,false);g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);g.pixelStorei(g.UNPACK_COLORSPACE_CONVERSION_WEBGL,g.NONE);if(image&&image.data)g.texImage2D(g.TEXTURE_2D,0,g.RGBA8,image.width||1,image.height||1,0,g.RGBA,g.UNSIGNED_BYTE,image.data);else g.texImage2D(g.TEXTURE_2D,0,g.RGBA8,g.RGBA,g.UNSIGNED_BYTE,image);g.generateMipmap(g.TEXTURE_2D);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);if(this.anisotropy){const e=this.anisotropy;g.texParameterf(g.TEXTURE_2D,e.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(8,g.getParameter(e.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));}return t;}
 texture(w,h,depth=false,hdr=false){const g=this.gl,t=g.createTexture();g.bindTexture(g.TEXTURE_2D,t);g.texImage2D(g.TEXTURE_2D,0,depth?g.DEPTH_COMPONENT24:hdr&&this.floatColor?g.RGBA16F:g.RGBA8,w,h,0,depth?g.DEPTH_COMPONENT:g.RGBA,depth?g.UNSIGNED_INT:hdr&&this.floatColor?g.HALF_FLOAT:g.UNSIGNED_BYTE,null);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,depth?g.NEAREST:g.LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,depth?g.NEAREST:g.LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);return t;}
 target(w,h,onlyDepth=false){const g=this.gl,fbo=g.createFramebuffer(),depth=this.texture(w,h,true),color=onlyDepth?null:this.texture(w,h,false,true);g.bindFramebuffer(g.FRAMEBUFFER,fbo);g.framebufferTexture2D(g.FRAMEBUFFER,g.DEPTH_ATTACHMENT,g.TEXTURE_2D,depth,0);if(color)g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,color,0);else{g.drawBuffers([g.NONE]);g.readBuffer(g.NONE);}if(g.checkFramebufferStatus(g.FRAMEBUFFER)!==g.FRAMEBUFFER_COMPLETE){let fallback=null;if(!onlyDepth&&this.floatColor&&color){g.deleteTexture(color);this.floatColor=false;if(this.info)this.info.hdr=false;fallback=this.texture(w,h,false,false);g.bindFramebuffer(g.FRAMEBUFFER,fbo);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,fallback,0);if(g.checkFramebufferStatus(g.FRAMEBUFFER)===g.FRAMEBUFFER_COMPLETE)return{fbo,depth,color:fallback,w,h};g.deleteTexture(fallback);}else if(color)g.deleteTexture(color);g.deleteFramebuffer(fbo);g.deleteTexture(depth);const err=new Error('帧缓冲创建失败');err.stage='图形初始化';throw err;}return{fbo,depth,color,w,h};}
 deleteTarget(t){if(t){this.gl.deleteFramebuffer(t.fbo);this.gl.deleteTexture(t.depth);if(t.color)this.gl.deleteTexture(t.color);}}
 resize(forceW,forceH){const cfg={low:{max:1152,shadow:1024},medium:{max:1920,shadow:1536},high:{max:2560,shadow:2048}}[this.quality];const bounds=this.canvas.getBoundingClientRect();const w=forceW||Math.max(320,Math.min(cfg.max,Math.round(bounds.width*Math.min(devicePixelRatio||1,this.quality==='high'?2:1.5))));const aspect=Math.max(.2,bounds.width/Math.max(1,bounds.height));const pixelCap=cfg.max*cfg.max*9/16;let rw=Math.max(1,forceW||Math.min(w,Math.round(Math.sqrt(pixelCap*aspect))));let h=Math.max(1,forceH||Math.round(rw/aspect));let sh=cfg.shadow;const maxTex=this.gl&&typeof this.gl.getParameter==='function'?Math.min(this.gl.getParameter(this.gl.MAX_TEXTURE_SIZE)||0,this.gl.getParameter(this.gl.MAX_RENDERBUFFER_SIZE)||0):0;if(maxTex>0){const over=Math.max(rw/maxTex,h/maxTex);if(over>1){rw=Math.max(1,Math.floor(rw/over));h=Math.max(1,Math.floor(h/over));}sh=Math.min(sh,maxTex);}const tag=[rw,h,sh].join('x');if(tag===this.lastResize)return;this.lastResize=tag;this.canvas.width=rw;this.canvas.height=h;this.deleteTarget(this.targetScene);this.targetScene=this.target(rw,h);if(this.shadowSize!==sh){this.deleteTarget(this.targetShadow);this.shadowSize=sh;this.targetShadow=this.target(sh,sh,true);this.deleteTarget(this.targetDetailShadow);this.targetDetailShadow=this.target(sh,sh,true);}this.width=rw;this.height=h;}
 setQuality(q){if(!['low','medium','high'].includes(q))throw new Error('Unknown quality');this.quality=q;this.resize();}
 resetView(){this.cameraRig.reset();}
 bindTexture(unit,tex){const g=this.gl;g.activeTexture(g.TEXTURE0+unit);g.bindTexture(g.TEXTURE_2D,tex);}
 render(states,time=0){const start=performance.now(),g=this.gl;if(states.length!==this.scene.channels.length)throw new Error('Channel state / geometry count mismatch');
  const hArr=this.heights,len=states.length;for(let i=0;i<len;i++)hArr[i]=states[i].height;
  this.bindTexture(3,this.heightTex);g.texSubImage2D(g.TEXTURE_2D,0,0,0,32,128,g.RED,g.FLOAT,this.heights);this.bindTexture(4,this.gridTex);const cam=root.ReactorCamera.compute(this.cameraRig.current,this.width/this.height);
  const lighting=root.ReactorLighting.compute(this.cameraRig.current,this.scene,this.quality);this.lastCamera=cam;this.lastLighting=lighting;
  const uniforms={...lighting.uniforms,uViewProj:cam.viewProj,uLightViewProj:this.scene.lightViewProj,uCamera:cam.position,uKeyDirection:this.scene.keyDirection,uShadowTexel:1/this.shadowSize,uExposure:this.exposure,uTime:time,uResolution:[this.width,this.height],uHeightTex:3,uGridTex:4,uLabels:5,uPitch:this.scene.pitch,uGridHalf:this.scene.config.half,uGridSize:this.scene.config.gridSize,uChannelCount:this.scene.channels.length,...(this.extraUniforms||{})};
  g.enable(g.DEPTH_TEST);g.depthMask(true);g.enable(g.CULL_FACE);g.cullFace(g.BACK);g.bindVertexArray(this.vao);
  g.bindFramebuffer(g.FRAMEBUFFER,this.targetShadow.fbo);g.viewport(0,0,this.shadowSize,this.shadowSize);g.clear(g.DEPTH_BUFFER_BIT);g.enable(g.POLYGON_OFFSET_FILL);g.polygonOffset(1.1,2);g.useProgram(this.shadowProgram.p);this.uniforms(this.shadowProgram,uniforms);this.drawGeometry(this.shadowProgram);g.disable(g.POLYGON_OFFSET_FILL);
  this.drawCalls=5;
  const useDetailShadow=!this.mobile&&lighting.weight>0;if(!useDetailShadow)uniforms.uDetailWeight=0;if(useDetailShadow){const dsh=this.detailShadowSize||this.shadowSize;uniforms.uDetailShadowTexel=1/dsh;
   g.bindFramebuffer(g.FRAMEBUFFER,this.targetDetailShadow.fbo);g.viewport(0,0,dsh,dsh);g.clear(g.DEPTH_BUFFER_BIT);
   g.enable(g.POLYGON_OFFSET_FILL);g.polygonOffset(1.1,2);this.uniforms(this.shadowProgram,{...uniforms,uLightViewProj:lighting.matrix});
   this.drawGeometry(this.shadowProgram,true);g.disable(g.POLYGON_OFFSET_FILL);this.drawCalls+=1;
  }
  g.bindFramebuffer(g.FRAMEBUFFER,this.targetScene.drawFbo||this.targetScene.fbo);g.viewport(0,0,this.width,this.height);g.clearColor(.08,.095,.10,1);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);if(this.depthProgram){g.colorMask(false,false,false,false);g.useProgram(this.depthProgram.p);this.uniforms(this.depthProgram,uniforms);this.drawGeometry(this.depthProgram);g.colorMask(true,true,true,true);g.depthMask(false);this.drawCalls+=2;}g.useProgram(this.program.p);this.uniforms(this.program,uniforms);this.uniforms(this.program,{uAlbedo:0,uNormalRough:1,uShadowMap:2,uDetailShadowMap:6,uPaintDetail:7,uBareDetail:8,uMicroDetail:9,uSceneDetail:10});this.bindTexture(0,this.albedo);this.bindTexture(1,this.normal);this.bindTexture(2,this.targetShadow.depth);this.bindTexture(5,this.labels);this.bindTexture(6,this.targetDetailShadow.depth);this.bindTexture(7,this.paintDetail);this.bindTexture(8,this.bareDetail);this.bindTexture(9,this.microDetail);this.bindTexture(10,this.sceneDetail);this.drawGeometry(this.program);g.depthMask(true);
  this.resolveScene();g.bindFramebuffer(g.FRAMEBUFFER,null);g.viewport(0,0,this.width,this.height);g.disable(g.DEPTH_TEST);g.disable(g.CULL_FACE);g.useProgram(this.postProgram.p);this.uniforms(this.postProgram,uniforms);this.uniforms(this.postProgram,{uScene:0,uDepth:1,uMsaa:(this.targetScene.samples||0)>=4?1:0});this.bindTexture(0,this.targetScene.color);this.bindTexture(1,this.targetScene.depth);g.bindVertexArray(this.emptyVAO);g.drawArrays(g.TRIANGLES,0,3);
  this.cpuMS=performance.now()-start;this.frame++;return this;
 }
 getStats(){return{...this.info,width:this.width,height:this.height,quality:this.quality,density:this.scene.channels.length,heightCapacity:this.heights.length,resources:{...this.resources},shadowSize:this.shadowSize,drawCalls:this.drawCalls,detailShadow:this.lastLighting?.weight||0,camera:this.cameraRig.serialize(),selectedChannel:this.cameraRig.selectedId===null?null:this.cameraRig.selectedId+1,triangles:this.scene.counts.triangles,cpuSubmitMS:this.cpuMS,frames:this.frame};}
 destroy(){if(this.depthProgram)this.gl.deleteProgram(this.depthProgram.p);this.gl.deleteVertexArray(this.shadowInstanceVAO);this.gl.deleteBuffer(this.shadowPrototypeBuffer);const g=this.gl;this.deleteTarget(this.targetScene);this.deleteTarget(this.targetShadow);this.deleteTarget(this.targetDetailShadow);for(const t of [this.albedo,this.normal,this.labels,this.sceneDetail,this.paintDetail,this.bareDetail,this.microDetail,this.heightTex,this.gridTex])g.deleteTexture(t);g.deleteVertexArray(this.instanceVAO);g.deleteBuffer(this.prototypeBuffer);g.deleteBuffer(this.instanceBuffer);g.deleteBuffer(this.buffer);g.deleteVertexArray(this.vao);g.deleteVertexArray(this.emptyVAO);for(const p of new Set([this.program,this._mobProg,this._pbrProg,this.shadowProgram,this.postProgram].filter(Boolean)))g.deleteProgram(p.p);}
 async snapshot(states,time){const w=this.width,h=this.height;this.resize(1920,1080);this.render(states,time);const blob=await new Promise((resolve,reject)=>this.canvas.toBlob(v=>v?resolve(v):reject(new Error('PNG导出失败')),'image/png'));this.resize(w,h);this.render(states,time);return blob;}
}
root.ReactorRenderer=Renderer;
})(typeof globalThis!=='undefined'?globalThis:this);

/* Multisample HDR is resolved before the photographic post pass.
 * Unsupported sample counts fall back to the same filtered single-sample path. */
(function(root){'use strict';
 const P=root.ReactorRenderer.prototype,baseTarget=P.target,baseDelete=P.deleteTarget,baseStats=P.getStats;
 P.target=function(w,h,onlyDepth=false){
  const t=baseTarget.call(this,w,h,onlyDepth);t.samples=0;if(onlyDepth||this.quality==='low'||this.mobile||root.ReactorDevice?.mobile)return t;
  const g=this.gl,format=this.floatColor?g.RGBA16F:g.RGBA8;
  this.sampleSupport=this.sampleSupport||new Map();
  if(!this.sampleSupport.has(format)){
   try{
    const colour=Array.from(g.getInternalformatParameter(g.RENDERBUFFER,format,g.SAMPLES)||[]),depth=Array.from(g.getInternalformatParameter(g.RENDERBUFFER,g.DEPTH_COMPONENT24,g.SAMPLES)||[]);
    this.sampleSupport.set(format,colour.filter(n=>n>1&&n<=4&&depth.includes(n)).sort((a,b)=>b-a));
   }catch(_){this.sampleSupport.set(format,[]);}
  }
  for(const samples of this.sampleSupport.get(format)){
   let fbo=null,colour=null,depth=null;
   try{
    if(typeof g.getError==='function')g.getError();
    fbo=g.createFramebuffer();colour=g.createRenderbuffer();depth=g.createRenderbuffer();g.bindFramebuffer(g.FRAMEBUFFER,fbo);
    g.bindRenderbuffer(g.RENDERBUFFER,colour);g.renderbufferStorageMultisample(g.RENDERBUFFER,samples,format,w,h);g.framebufferRenderbuffer(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.RENDERBUFFER,colour);
    g.bindRenderbuffer(g.RENDERBUFFER,depth);g.renderbufferStorageMultisample(g.RENDERBUFFER,samples,g.DEPTH_COMPONENT24,w,h);g.framebufferRenderbuffer(g.FRAMEBUFFER,g.DEPTH_ATTACHMENT,g.RENDERBUFFER,depth);
    const glOk=typeof g.getError!=='function'||g.getError()===(g.NO_ERROR||0);
    const complete=glOk&&g.checkFramebufferStatus(g.FRAMEBUFFER)===g.FRAMEBUFFER_COMPLETE;g.bindRenderbuffer(g.RENDERBUFFER,null);g.bindFramebuffer(g.FRAMEBUFFER,t.fbo);
    if(complete){Object.assign(t,{samples,drawFbo:fbo,sampleColour:colour,sampleDepth:depth});break;}
   }catch(_){}
   try{g.bindRenderbuffer(g.RENDERBUFFER,null);g.bindFramebuffer(g.FRAMEBUFFER,t.fbo);}catch(_){}
   if(fbo)g.deleteFramebuffer(fbo);if(colour)g.deleteRenderbuffer(colour);if(depth)g.deleteRenderbuffer(depth);
  }
  return t;
 };
 P.setFrameRate=function(fps){this.frameRate=fps;};
 P.resolveScene=function(){const g=this.gl,t=this.targetScene;if(!t.drawFbo)return;g.bindFramebuffer(g.READ_FRAMEBUFFER,t.drawFbo);g.bindFramebuffer(g.DRAW_FRAMEBUFFER,t.fbo);g.blitFramebuffer(0,0,t.w,t.h,0,0,t.w,t.h,g.COLOR_BUFFER_BIT,g.NEAREST);try{g.invalidateFramebuffer?.(g.READ_FRAMEBUFFER,[g.COLOR_ATTACHMENT0,g.DEPTH_ATTACHMENT]);}catch(_){}};
 P.deleteTarget=function(t){if(t&&t.drawFbo){const g=this.gl;g.deleteFramebuffer(t.drawFbo);g.deleteRenderbuffer(t.sampleColour);g.deleteRenderbuffer(t.sampleDepth);}baseDelete.call(this,t);};
 // Poll one elapsed-time query asynchronously. Draw cadence also works on GPUs without timers.
 const render=P.render,destroy=P.destroy;
 P.render=function(states,time){
  const g=this.gl;
  if(this.timerExtension===undefined){if(this.mobile||root.ReactorDevice?.mobile)this.timerExtension=null;else{try{this.timerExtension=g.getExtension('EXT_disjoint_timer_query_webgl2');}catch(_){this.timerExtension=null;}}}
  const ext=this.timerExtension;
  if(this.timerQuery){
   try{
    if(g.getQueryParameter(this.timerQuery,g.QUERY_RESULT_AVAILABLE)){
     this.gpuMS=ext&&g.getParameter(ext.GPU_DISJOINT_EXT)?null:g.getQueryParameter(this.timerQuery,g.QUERY_RESULT)/1e6;
     g.deleteQuery(this.timerQuery);this.timerQuery=null;
    }
   }catch(_){try{g.deleteQuery(this.timerQuery);}catch(__){}this.timerQuery=null;this.timerExtension=null;}
  }
  if(!this.timerExtension||this.timerQuery||this.frame%30)return render.call(this,states,time);
  let queryStarted=false;
  try{
   this.timerQuery=g.createQuery();g.beginQuery(ext.TIME_ELAPSED_EXT,this.timerQuery);queryStarted=true;
  }catch(_){
   if(this.timerQuery){try{g.deleteQuery(this.timerQuery);}catch(__){}this.timerQuery=null;}
   this.timerExtension=null;
  }
  if(!queryStarted)return render.call(this,states,time);
  try{return render.call(this,states,time);}finally{try{g.endQuery(ext.TIME_ELAPSED_EXT);}catch(_){this.timerExtension=null;}}
 };
 P.destroy=function(){if(this.timerQuery){try{this.gl.deleteQuery(this.timerQuery);}catch(_){}this.timerQuery=null;}destroy.call(this);};
 P.getStats=function(){const s=baseStats.call(this),t=this.targetScene;return{...s,gpuMS:this.gpuMS??null,aaSamples:t?.samples||0,aaMode:t?.samples>=4?'MSAA':t?.samples?'MSAA + FXAA':'FXAA',sceneTargetBytes:t?t.w*t.h*((this.floatColor?8:4)+4)*(1+(t.samples||0)):0};};
})(typeof globalThis!=='undefined'?globalThis:this);

/* Mobile keeps the 2121 instanced rods, with adaptive shadow size, MSAA and LDR targets. */
(function(root){'use strict';if(!root.ReactorDevice?.mobile)return;
 const P=root.ReactorRenderer.prototype,stats=P.getStats;
 P.resize=function(w,h){
  const safe=!!this.safeMobile;
  const caps=safe?{low:768,medium:960,high:1280}:{low:900,medium:1440,high:1800},b=this.canvas.getBoundingClientRect(),aspect=Math.max(.2,b.width/Math.max(1,b.height));
  if(this.resolutionScale==null)this.resolutionScale=1;
  const cap=caps[this.quality],scale=this.resolutionScale,budget=cap*cap*9/16,dprCap=safe?(this.quality==='high'?2.0:1.75):(this.quality==='high'?2.5:this.quality==='medium'?2.25:1.75);
  let width=Math.max(1,w||Math.max(160,Math.round(scale*Math.min(b.width*Math.min(root.devicePixelRatio||1,dprCap),Math.sqrt(budget*aspect)))));
  let height=Math.max(1,h||Math.round(width/aspect));
  let sh=safe?(this.quality==='high'?1024:512):(this.quality==='high'?1536:this.quality==='medium'?1024:512),dsh=1;
  const maxTex=this.gl&&typeof this.gl.getParameter==='function'?Math.min(this.gl.getParameter(this.gl.MAX_TEXTURE_SIZE)||0,this.gl.getParameter(this.gl.MAX_RENDERBUFFER_SIZE)||0):0;
  if(maxTex>0){
   const over=Math.max(width/maxTex,height/maxTex);
   if(over>1){width=Math.max(1,Math.floor(width/over));height=Math.max(1,Math.floor(height/over));}
   sh=Math.min(sh,maxTex);dsh=Math.min(dsh,maxTex);
  }
  const tag=[width,height,sh,dsh].join('x');
  if(tag===this.lastResize)return;this.lastResize=tag;this.canvas.width=width;this.canvas.height=height;
  this.deleteTarget(this.targetScene);this.targetScene=this.target(width,height);
  if(this.shadowSize!==sh){this.deleteTarget(this.targetShadow);this.shadowSize=sh;this.targetShadow=this.target(sh,sh,true);}
  if(this.detailShadowSize!==dsh){this.deleteTarget(this.targetDetailShadow);this.detailShadowSize=dsh;this.targetDetailShadow=this.target(dsh,dsh,true);}
  this.width=width;this.height=height;
 };
 P.setResolutionScale=function(scale){const next=Math.max(.7,Math.min(1,scale));if(Math.abs(next-(this.resolutionScale||1))<.01)return false;this.resolutionScale=next;this.resize();return true;};
 P.enableDesktopPBR=function(on){const want=!!(on&&!this.safeMobile&&this.highTexturesReady&&this.desktopShaders);if(want===!!this.useDesktopPBR)return false;if(want){if(!this._pbrProg)this._pbrProg=this.makeProgram(this.desktopShaders.sceneVert,this.desktopShaders.sceneFrag);this.program=this._pbrProg;this.useDesktopPBR=true;}else if(this._mobProg){this.program=this._mobProg;this.useDesktopPBR=false;}this.resize();return true;};
 P.getStats=function(){return{...stats.call(this),profile:'mobile',safeMobile:!!this.safeMobile,physicsHz:120,textureSize:this.useDesktopPBR?2048:1024,shaderProfile:this.useDesktopPBR?'desktop-pbr':'mobile',resolutionScale:this.resolutionScale||1};};
})(globalThis);
