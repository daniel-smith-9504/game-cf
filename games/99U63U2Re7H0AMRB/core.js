/* One density contract for geometry, audio, shadows, AO and UI.
 * Integer grid coordinates identify channels. World and normalized coordinates
 * keep the outer footprint and the musical field invariant across densities.
 */
(function(root,factory){
  if(typeof module==='object'&&module.exports)module.exports=factory();
  else root.ReactorConfig=factory();
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const DEFAULT_COUNT=2121, MAX_COUNT=2121, CHANNEL_CAPACITY=4096;
  const BASE_RADIUS=8.1, BASE_PITCH=1.04, CENTRE_RADIUS=BASE_RADIUS*BASE_PITCH;
  const BAND_REFERENCE_RADIUS=Math.sqrt(65);
  const specs=[[2121,26,26]];
  const presets={};
  for(const [count,gridHalf,gridRadius] of specs){
    const pitch=CENTRE_RADIUS/gridRadius, scale=pitch/BASE_PITCH;
    presets[count]=Object.freeze({
      count,gridHalf,gridRadius,half:gridHalf,radius:gridRadius,
      gridSize:gridHalf*2+1,gridStride:gridHalf*2+1,
      pitch,scale,plateWidth:.954*scale,plateThickness:.285,
      ringRadius:8.86,deckOuterRadius:10,centreRadius:CENTRE_RADIUS,
      channelCapacity:CHANNEL_CAPACITY,maxCount:MAX_COUNT,
      bandReferenceRadius:BAND_REFERENCE_RADIUS,baseRadius:BASE_RADIUS,
      heightTextureWidth:32,heightTextureHeight:128,maxGridSize:53,
      vertexStride:17,stroke:5.2,maxStroke:5.35
    });
  }
  Object.freeze(presets);
  function getConfig(selection=DEFAULT_COUNT){
    const count=typeof selection==='object'&&selection!==null?selection.count:Number(selection);
    if(!Object.prototype.hasOwnProperty.call(presets,count))throw new RangeError('Density must be 213, 317, 441 or 2121');
    return presets[count];
  }
  function createChannels(selection=DEFAULT_COUNT){
    const config=getConfig(selection),channels=[];
    for(let z=-config.gridHalf;z<=config.gridHalf;z++){
      for(let x=-config.gridHalf;x<=config.gridHalf;x++){
        if(x*x+z*z>config.gridRadius*config.gridRadius)continue;
        const id=channels.length,nx=x/config.gridRadius,nz=z/config.gridRadius;
        channels.push({
          x,z,id,nx,nz,worldX:x*config.pitch,worldZ:z*config.pitch,
          // The 213 baseline's exact coordinate system, sampled at a new density.
          sampleX:x*config.scale,sampleZ:z*config.scale,
          label:String(id+1).padStart(3,'0'),renderLabel:String(id+1).padStart(3,'0'),
          gridLabel:String(z+config.gridHalf+1).padStart(2,'0')+'-'+String(x+config.gridHalf+1).padStart(2,'0')
        });
      }
    }
    if(channels.length!==config.count)throw new Error('Density configuration count mismatch');
    Object.defineProperty(channels,'config',{value:config,enumerable:false});
    return channels;
  }
  function createGrid(selection=DEFAULT_COUNT){
    const config=getConfig(selection),grid=new Int16Array(config.gridSize*config.gridSize).fill(-1);
    for(const c of createChannels(config))grid[(c.z+config.gridHalf)*config.gridSize+c.x+config.gridHalf]=c.id;
    return grid;
  }
  return Object.freeze({
    version:'3.0.0',DEFAULT_COUNT,MAX_COUNT,CHANNEL_CAPACITY,
    counts:Object.freeze(specs.map(s=>s[0])),presets,getConfig,get:getConfig,
    createChannels,createGrid
  });
});

/* Camera v3: one projection and target-relative eye for WebGL, PNG and EGL.
 * Interaction never owns an audio clock. Mesh-derived component AABBs receive
 * exactly the same live channel displacement as the rendering height texture.
 */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.ReactorCamera=factory();})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const PI=Math.PI,TAU=2*PI,MIN_ELEVATION=.018,MAX_ELEVATION=PI/2-.003,MAX_DISTANCE=90;
const DEFAULT_STATE=Object.freeze({target:Object.freeze([0,-1.15,0]),distance:27.2,azimuth:.20,elevation:.66,fov:35.5,near:null,far:null});
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const finite=(v,f)=>Number.isFinite(v)?v:f;
const add=(a,b)=>a.map((v,i)=>v+b[i]);
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const scale=(a,s)=>a.map(v=>v*s);
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const norm=a=>{const d=Math.hypot(...a)||1;return scale(a,1/d);};
const mix=(a,b,t)=>a+(b-a)*t;
function createState(v={}){
 const base=DEFAULT_STATE, t=Array.isArray(v.target)||ArrayBuffer.isView(v.target)?v.target:base.target;
 return {target:[finite(t[0],base.target[0]),finite(t[1],base.target[1]),finite(t[2],base.target[2])],distance:clamp(finite(v.distance,base.distance),.24,MAX_DISTANCE),azimuth:finite(v.azimuth,base.azimuth),elevation:clamp(finite(v.elevation,base.elevation),MIN_ELEVATION,MAX_ELEVATION),fov:clamp(finite(v.fov,base.fov),20,70),near:Number.isFinite(v.near)&&v.near>0?v.near:null,far:Number.isFinite(v.far)&&v.far>1?v.far:null};
}
function mul(a,b){const out=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)for(let k=0;k<4;k++)out[c*4+r]+=a[k*4+r]*b[c*4+k];return out;}
function perspective(fov,aspect,near,far){const f=1/Math.tan(fov/2),nf=1/(near-far);return new Float32Array([f/aspect,0,0,0,0,f,0,0,0,0,(far+near)*nf,-1,0,0,2*far*near*nf,0]);}
function lookAt(e,t){const z=norm(sub(e,t)),x=norm(cross([0,1,0],z)),y=cross(z,x);return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,e),-dot(y,e),-dot(z,e),1]);}
function compute(state=DEFAULT_STATE,aspect=16/9){
 const s=createState(state),horizontal=s.distance*Math.cos(s.elevation);
 const position=[s.target[0]+Math.sin(s.azimuth)*horizontal,s.target[1]+s.distance*Math.sin(s.elevation),s.target[2]+Math.cos(s.azimuth)*horizontal];
 const forward=norm(sub(s.target,position)),right=norm(cross(forward,[0,1,0])),up=cross(right,forward);
 const near=s.near===null?clamp(.25*s.distance/27.2,.005,.25):clamp(s.near,.002,s.distance*.45);
 const far=Math.max(near+1,s.far===null?Math.max(80,s.distance+72.8,Math.hypot(position[0],position[2])+50):s.far);
 const view=lookAt(position,s.target),projection=perspective(s.fov*PI/180,Math.max(.01,aspect),near,Math.max(far,near+1));
 return {...s,position,forward,right,up,near,far,view:Array.from(view),projection:Array.from(projection),viewProj:Array.from(mul(projection,view)),aspect};
}
function screenRay(state,aspect,nx,ny){const c=compute(state,aspect),tan=Math.tan(c.fov*PI/360);return {origin:c.position,direction:norm(add(c.forward,add(scale(c.right,nx*tan*aspect),scale(c.up,ny*tan))))};}
function project(point,state,aspect=16/9){const m=compute(state,aspect).viewProj,p=[...point,1],v=[0,0,0,0];for(let r=0;r<4;r++)for(let c=0;c<4;c++)v[r]+=m[c*4+r]*p[c];return {x:v[0]/v[3],y:v[1]/v[3],z:v[2]/v[3],w:v[3]};}
function worldUnitsPerPixel(state,height){return 2*state.distance*Math.tan(state.fov*PI/360)/Math.max(1,height);}
function panState(state,dx,dy,height){const s=createState(state),c=compute(s),k=worldUnitsPerPixel(s,height);s.target=add(s.target,add(scale(c.right,-dx*k),scale(c.up,dy*k)));return s;}
function wheelPixels(event,height){const unit=event.deltaMode===1?16:event.deltaMode===2?Math.max(1,height):1;return clamp(finite(event.deltaY,0)*unit,-600,600);}
function rayPlane(ray,point,normal){const denom=dot(ray.direction,normal);if(Math.abs(denom)<1e-9)return null;const t=dot(sub(point,ray.origin),normal)/denom;return t>0?{t,point:add(ray.origin,scale(ray.direction,t))}:null;}
function rayBox(ray,min,max){
 let enter=-Infinity,exit=Infinity;
 for(let axis=0;axis<3;axis++){
  const o=ray.origin[axis],d=ray.direction[axis];
  if(Math.abs(d)<1e-12){if(o<min[axis]||o>max[axis])return null;continue;}
  let a=(min[axis]-o)/d,b=(max[axis]-o)/d;if(a>b)[a,b]=[b,a];enter=Math.max(enter,a);exit=Math.min(exit,b);if(exit<enter)return null;
 }
 if(exit<0)return null;
 return {enter,exit,t:enter>=0?enter:exit};
}
const boundsCache=new WeakMap();
function componentBounds(scene){
 if(boundsCache.has(scene))return boundsCache.get(scene);
 const channels=scene.channels||[],s=scene.config?.scale||scene.pitch/1.04||1;
 const parts=channels.map(c=>({id:c.id,parts:[]}));
 // Bounding boxes are measured from the actual uploaded rigid mesh. Splitting
 // by structural height avoids treating the wide head as a full-height column.
 if(scene.vertices&&scene.stride){
  const temporary=channels.map(()=>Array.from({length:3},()=>({min:[Infinity,Infinity,Infinity],max:[-Infinity,-Infinity,-Infinity]})));
  const v=scene.vertices,step=scene.stride;
  for(let i=0;i<v.length;i+=step){const id=Math.round(v[i+12]);if(id<0||id>=channels.length)continue;const y=v[i+1],part=y>=-.040001?0:y>=-.240001?1:2,b=temporary[id][part];for(let a=0;a<3;a++){b.min[a]=Math.min(b.min[a],v[i+a]);b.max[a]=Math.max(b.max[a],v[i+a]);}}
  for(let id=0;id<channels.length;id++)for(let j=0;j<3;j++){const b=temporary[id][j];if(Number.isFinite(b.min[0])){if(j===1)b.max[1]=Math.max(b.max[1],-.04);if(j===2)b.max[1]=Math.max(b.max[1],-.24);parts[id].parts.push({...b,name:['upperHead','lowerHead','plungerAndRails'][j]});}}
 }else{
  for(const c of channels){const x=c.worldX??c.x*scene.pitch,z=c.worldZ??c.z*scene.pitch;
   for(const [name,w,y0,y1]of[['upperHead',.954,-.04,.09],['lowerHead',.914,-.24,-.04],['plungerAndRails',.79,-3.74,-.24]])parts[c.id].parts.push({name,min:[x-w*s/2,y0,z-w*s/2],max:[x+w*s/2,y1,z+w*s/2]});
  }
 }
 boundsCache.set(scene,parts);return parts;
}
function heightAt(states,id){const item=states?.[id];return typeof item==='number'?finite(item,0):finite(item?.height,0);}
function movingBoxes(scene,states){return componentBounds(scene).map(c=>({id:c.id,parts:c.parts.map(p=>({name:p.name,min:[p.min[0],p.min[1]+heightAt(states,c.id),p.min[2]],max:[p.max[0],p.max[1]+heightAt(states,c.id),p.max[2]]}))}));}
function floorBlocks(ray,hit,scene){
 if(hit.point[1]>=-.04)return false;
 const floor=rayPlane(ray,[0,-.04,0],[0,1,0]);if(!floor||floor.t>=hit.t)return false;
 const [x,,z]=floor.point,pitch=scene.pitch||scene.config?.pitch||1.04;
 const gx=Math.round(x/pitch),gz=Math.round(z/pitch),c=(scene.channels||[]).find(c=>c.x===gx&&c.z===gz);
 if(!c)return true;
 const halfOpening=.46*(scene.config?.scale||pitch/1.04);
 return Math.abs(x-gx*pitch)>halfOpening||Math.abs(z-gz*pitch)>halfOpening;
}
function pickRay(ray,scene,states){
 let best=null;const bounds=componentBounds(scene);
 for(const channel of bounds){const h=heightAt(states,channel.id);
  for(const p of channel.parts){const min=[p.min[0],p.min[1]+h,p.min[2]],max=[p.max[0],p.max[1]+h,p.max[2]],hit=rayBox(ray,min,max);if(!hit||hit.t<.0001||best&&hit.t>=best.t)continue;best={id:channel.id,t:hit.t,point:add(ray.origin,scale(ray.direction,hit.t)),part:p.name,height:h};}
 }
 if(best&&floorBlocks(ray,best,scene))return null;
 if(best){best.worldPoint=best.point;best.channel=scene.channels[best.id];}
 return best;
}
function pick(state,aspect,nx,ny,scene,states){return pickRay(screenRay(state,aspect,nx,ny),scene,states);}
function minDistance(scene){return Math.max(.46,(scene?.config?.plateWidth||.644)*.72);}
function dollyState(state,deltaPixels,anchor,min=.46){
 const s=createState(state),distance=clamp(s.distance*Math.exp(clamp(deltaPixels,-600,600)*.0015),min,MAX_DISTANCE),ratio=distance/s.distance;
 if(anchor&&anchor.length===3&&anchor.every(Number.isFinite))s.target=add(anchor,scale(sub(s.target,anchor),ratio));
 s.distance=distance;return s;
}
function focusPoint(scene,states,id,offsetY=0){const c=scene.channels[id];if(!c)return null;return [c.worldX??c.x*scene.pitch,heightAt(states,id)+.045+offsetY,c.worldZ??c.z*scene.pitch];}
function nearestChannel(scene,point){let best=null,dist=Infinity;for(const c of scene.channels){const d=Math.hypot((c.worldX??c.x*scene.pitch)-point[0],(c.worldZ??c.z*scene.pitch)-point[2]);if(d<dist){best=c;dist=d;}}return best;}
function protect(state,scene,states){
 const s=createState(state);s.distance=clamp(s.distance,minDistance(scene),MAX_DISTANCE);
 // A viewer cannot pass through the hall floor; translating the target keeps
 // the eye/target relationship coherent even near a horizontal elevation.
 let c=compute(s);if(c.position[1]<.085)s.target[1]+=.085-c.position[1];
 s.target[0]=clamp(s.target[0],-36,36);s.target[2]=clamp(s.target[2],-36,36);s.target[1]=clamp(s.target[1],-4,20);
 if(scene&&Math.hypot(c.position[0],c.position[2])<10&&c.position[1]<4.2){
  const skin=.035,bounds=componentBounds(scene),back=scale(compute(s).forward,-1);
  for(let iteration=0;iteration<4;iteration++){
   c=compute(s);let farther=s.distance;
   for(const channel of bounds){
    // Reject distant footprints before allocating displaced bounds. A close
    // camera normally overlaps at most one or two channels, not all 441.
    if(!channel.parts.some(p=>c.position[0]>p.min[0]-skin&&c.position[0]<p.max[0]+skin&&c.position[2]>p.min[2]-skin&&c.position[2]<p.max[2]+skin))continue;
    const h=heightAt(states,channel.id);for(const p of channel.parts){
    const min=p.min.map((v,a)=>v+(a===1?h:0)-skin),max=p.max.map((v,a)=>v+(a===1?h:0)+skin);
    if(c.position.every((v,a)=>v>min[a]&&v<max[a])){const ray={origin:s.target,direction:back},hit=rayBox(ray,min,max);if(hit)farther=Math.max(farther,hit.exit+.012);}
   }}
   if(farther<=s.distance+1e-7)break;s.distance=Math.min(MAX_DISTANCE,farther);
  }
 }
 c=compute(s);if(c.position[1]<.085)s.target[1]+=.085-c.position[1];
 return s;
}
class CameraRig{
 constructor(initial={}){this.current=createState(initial);this.goal=createState(initial);this.selectedId=null;this.selection=null;this.follow=null;this.scene=null;this.states=null;this.tau=.055;this.interacting=false;this.revision=0;}
 setLocked(locked, state){
  this.setState(state || this.serialize(), {immediate:true});
  this.locked=!!locked;
  this.interacting=false;
  return this;
 }
 serialize(){return createState(this.current);}
 setState(state,options={}){this.goal=createState({...this.goal,...state});if(!options.immediate&&state.azimuth!==undefined)this.goal.azimuth=this.current.azimuth+Math.atan2(Math.sin(this.goal.azimuth-this.current.azimuth),Math.cos(this.goal.azimuth-this.current.azimuth));if(options.preserveFollow!==true)this.follow=null;if(options.immediate)this.current=createState(this.goal);this.tau=options.duration?Math.max(.03,options.duration/5):.055;this.revision++;return this;}
 reset(options={}){this.selectedId=null;this.selection=null;this.follow=null;return this.setState(DEFAULT_STATE,{duration:.34,...options});}
 orbit(dx,dy,height){this.goal.azimuth-=dx*TAU*.72/Math.max(1,height);this.goal.elevation=clamp(this.goal.elevation+dy*TAU*.55/Math.max(1,height),MIN_ELEVATION,MAX_ELEVATION);this.tau=.045;this.revision++;return this;}
 pan(dx,dy,height){this.goal=panState(this.goal,dx,dy,height);this.follow=null;this.tau=.045;this.revision++;return this;}
 dolly(deltaPixels,anchor){this.goal=dollyState(this.goal,deltaPixels,anchor,minDistance(this.scene));if(this.follow&&anchor){const p=focusPoint(this.scene,this.states,this.follow.id);if(p)this.follow.offset=sub(this.goal.target,p);}this.tau=.060;this.revision++;return this;}
 select(id,scene=this.scene){const c=scene?.channels?.[id];if(!c){this.selectedId=null;this.selection=null;this.follow=null;return null;}this.selectedId=id;this.selection={id,label:c.label,worldX:c.worldX,worldZ:c.worldZ};if(this.follow&&this.follow.id!==id)this.follow=null;return this.selection;}
 focus(id,scene=this.scene,states=this.states,options={}){
  if(!scene?.channels?.[id])return false;this.scene=scene;this.states=states;this.select(id,scene);
  const point=focusPoint(scene,states,id,options.offsetY||0);this.follow={id,offset:[0,options.offsetY||0,0]};
  const distance=options.distance??Math.max(1.25,(scene.config?.plateWidth||.644)*2.05);
  this.goal=createState({...this.goal,target:point,distance,elevation:options.elevation??this.goal.elevation});
  this.tau=options.duration?options.duration/5:.10;if(options.immediate){this.current=protect(this.goal,scene,states);this.goal=createState(this.current);}this.revision++;return true;
 }
 preset(name,scene=this.scene,states=this.states,options={}){
  if(name==='overview'||name==='reset')return this.reset(options);
  if(name==='top'){this.follow=null;this.selectedId=null;this.selection=null;return this.setState({...DEFAULT_STATE,target:[0,0,0],distance:34,elevation:MAX_ELEVATION,azimuth:0},{duration:.42,...options});}
  if(name==='close'){
   if(!scene)return this;let id=this.selectedId;
   if(id===null||!scene.channels[id]){let score=-Infinity;for(const c of scene.channels){const h=heightAt(states,c.id),d=Math.hypot(c.worldX??c.x*scene.pitch,c.worldZ??c.z*scene.pitch),s=h-.025*d;if(s>score){score=s;id=c.id;}}}
   this.focus(id,scene,states,{elevation:.83,distance:Math.max(1.35,(scene.config?.plateWidth||.644)*2.15),...options});return this;
  }
  throw new RangeError('Unknown camera preset: '+name);
 }
 onDensityChanged(scene,states){
  const oldPoint=this.selection?[this.selection.worldX,0,this.selection.worldZ]:this.current.target,followed=!!this.follow;
  this.scene=scene;this.states=states;const c=nearestChannel(scene,oldPoint);
  if(this.selection&&c)this.select(c.id,scene);
  if(followed&&c){const p=focusPoint(scene,states,c.id);this.follow={id:c.id,offset:sub(this.goal.target,p)};}
  this.goal=protect(this.goal,scene,states);this.current=protect(this.current,scene,states);this.revision++;return this;
 }
 update(dt,scene=this.scene,states=this.states){
  this.scene=scene;this.states=states;
  if(this.locked)return this.current;
  if(this.follow&&scene){const p=focusPoint(scene,states,this.follow.id);if(p)this.goal.target=add(p,this.follow.offset);else this.follow=null;}
  this.goal=protect(this.goal,scene,states);
  const alpha=1-Math.exp(-clamp(finite(dt,0),0,.2)/this.tau);
  if(alpha>0){for(let i=0;i<3;i++)this.current.target[i]=mix(this.current.target[i],this.goal.target[i],alpha);
   this.current.distance=Math.exp(mix(Math.log(this.current.distance),Math.log(this.goal.distance),alpha));
   const da=this.goal.azimuth-this.current.azimuth;this.current.azimuth+=da*alpha;
   this.current.elevation=mix(this.current.elevation,this.goal.elevation,alpha);this.current.fov=mix(this.current.fov,this.goal.fov,alpha);this.current.near=this.goal.near;this.current.far=this.goal.far;
   if(Math.abs(this.current.distance-this.goal.distance)<1e-7)this.current.distance=this.goal.distance;
   for(let i=0;i<3;i++)if(Math.abs(this.current.target[i]-this.goal.target[i])<1e-7)this.current.target[i]=this.goal.target[i];
  }
  this.current=protect(this.current,scene,states);return this.current;
 }
}
function attachControls(canvas,rig,options={}){
 const getScene=options.getScene||(()=>rig.scene),getStates=options.getStates||(()=>rig.states),onSelect=options.onSelect||(()=>{}),onChange=options.onChange||(()=>{});
 const pointers=new Map(),owner=canvas.ownerDocument?.defaultView||(typeof window!=='undefined'?window:null),listeners=[];
 let drag=null,gesture=null,lastClick=null,lastReleaseWasClick=false,disposed=false;
 const rect=()=>canvas.getBoundingClientRect(),point=e=>{const r=rect();return{x:e.clientX-r.left,y:e.clientY-r.top,nx:(e.clientX-r.left)/r.width*2-1,ny:1-(e.clientY-r.top)/r.height*2,aspect:r.width/r.height,height:r.height};};
 function changed(){rig.revision++;onChange(rig.serialize());}
 function context(e){e.preventDefault();}
 function releaseCapture(id){try{if(!canvas.hasPointerCapture||canvas.hasPointerCapture(id))canvas.releasePointerCapture?.(id);}catch(_){} }
 function cancel(){for(const id of pointers.keys())releaseCapture(id);pointers.clear();drag=null;gesture=null;rig.interacting=false;lastClick=null;lastReleaseWasClick=false;}
 function touchGesture(){const p=[...pointers.values()];if(p.length<2)return null;const a=p[0],b=p[1];return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,distance:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))};}
 function down(e){
  if(rig.locked){cancel();return;}
  if(disposed||e.button>2)return;e.preventDefault();rig.scene=getScene();rig.states=getStates();
  const p=point(e);lastReleaseWasClick=false;pointers.set(e.pointerId,{x:p.x,y:p.y,type:e.pointerType||'mouse'});
  try{canvas.setPointerCapture?.(e.pointerId);}catch(_){}
  rig.interacting=true;
  if(e.pointerType==='touch'&&pointers.size>=2){gesture=touchGesture();drag=null;lastClick=null;return;}
  drag={id:e.pointerId,x:p.x,y:p.y,startX:p.x,startY:p.y,time:e.timeStamp??Date.now(),maxMove:0,button:e.button,mode:(e.button===1||e.button===2||e.shiftKey)?'pan':(options.getDragMode?.()||'orbit'),touch:e.pointerType==='touch'};
 }
 function move(e){
  if(rig.locked){cancel();return;}
  if(disposed||!pointers.has(e.pointerId))return;e.preventDefault();const p=point(e),entry=pointers.get(e.pointerId);entry.x=p.x;entry.y=p.y;
  if(entry.type==='touch'&&pointers.size>=2){const next=touchGesture();if(gesture&&next){rig.pan(next.x-gesture.x,next.y-gesture.y,p.height);rig.goal.distance=clamp(rig.goal.distance*gesture.distance/next.distance,minDistance(getScene()),MAX_DISTANCE);rig.tau=.045;changed();}gesture=next;return;}
  if(!drag||drag.id!==e.pointerId)return;
  const dx=p.x-drag.x,dy=p.y-drag.y;drag.maxMove=Math.max(drag.maxMove,Math.hypot(p.x-drag.startX,p.y-drag.startY));
  if(drag.maxMove>=4){if(drag.mode==='pan')rig.pan(dx,dy,p.height);else if(drag.mode==='zoom')rig.dolly(dy*3.4);else rig.orbit(dx,dy,p.height);changed();}
  drag.x=p.x;drag.y=p.y;
 }
 function up(e){
  if(rig.locked){cancel();return;}
  if(!pointers.has(e.pointerId))return;e.preventDefault();const p=point(e),was=drag;releaseCapture(e.pointerId);pointers.delete(e.pointerId);
  lastReleaseWasClick=!!(was&&was.id===e.pointerId&&was.button===0&&was.mode==='orbit'&&was.maxMove<4&&(e.timeStamp??Date.now())-was.time<600);
  if(lastReleaseWasClick){
   const hit=pick(rig.current,p.aspect,p.nx,p.ny,getScene(),getStates());rig.select(hit?.id,getScene());onSelect(hit);
   const now=e.timeStamp??Date.now();
   // Native mouse double-click is handled below; touch double tap is explicit.
   if(was.touch&&hit&&lastClick&&lastClick.id===hit.id&&now-lastClick.time<420&&Math.hypot(p.x-lastClick.x,p.y-lastClick.y)<16){rig.focus(hit.id,getScene(),getStates());lastClick=null;changed();}
   else lastClick={id:hit?.id,time:now,x:p.x,y:p.y};
  }
  drag=null;gesture=null;
  if(pointers.size===1){const [id,q]=pointers.entries().next().value;drag={id,x:q.x,y:q.y,startX:q.x,startY:q.y,time:e.timeStamp??Date.now(),maxMove:5,button:0,mode:'orbit',touch:q.type==='touch'};}
  rig.interacting=pointers.size>0;
 }
 function pointerCancel(e){releaseCapture(e.pointerId);pointers.delete(e.pointerId);drag=null;gesture=null;rig.interacting=pointers.size>0;lastClick=null;lastReleaseWasClick=false;
  if(pointers.size===1){const [id,q]=pointers.entries().next().value;drag={id,x:q.x,y:q.y,startX:q.x,startY:q.y,time:e.timeStamp??Date.now(),maxMove:5,button:0,mode:'orbit',touch:q.type==='touch'};}
 }
 function lost(e){if(pointers.has(e.pointerId))pointerCancel(e);}
 function doubleClick(e){
  if(rig.locked){cancel();return;}
  if(disposed||e.button!==0||e.shiftKey||!lastReleaseWasClick||drag?.maxMove>=4)return;e.preventDefault();const p=point(e),hit=pick(rig.current,p.aspect,p.nx,p.ny,getScene(),getStates());
  if(hit){rig.select(hit.id,getScene());onSelect(hit);rig.focus(hit.id,getScene(),getStates());changed();}
 }
 function wheel(e){
  if(rig.locked){cancel();return;}
  if(disposed)return;e.preventDefault();rig.scene=getScene();rig.states=getStates();const p=point(e),ray=screenRay(rig.current,p.aspect,p.nx,p.ny),hit=pickRay(ray,getScene(),getStates());
  const plane=hit||rayPlane(ray,rig.current.target,compute(rig.current).forward);
  rig.dolly(wheelPixels(e,p.height),plane?.point);changed();
 }
 const handlers={pointerdown:down,pointermove:move,pointerup:up,pointercancel:pointerCancel,lostpointercapture:lost,dblclick:doubleClick,wheel,contextmenu:context,blur:cancel};
 for(const name of ['pointerdown','pointermove','pointerup','pointercancel','lostpointercapture','dblclick','wheel','contextmenu']){const opts={passive:false};canvas.addEventListener(name,handlers[name],opts);listeners.push([canvas,name,handlers[name],opts]);}
 if(owner?.addEventListener){owner.addEventListener('blur',cancel);listeners.push([owner,'blur',cancel]);}
 const oldTouchAction=canvas.style?.touchAction;if(canvas.style)canvas.style.touchAction='none';
 return {handlers,cancel,dispose(){if(disposed)return;disposed=true;cancel();for(const [node,name,fn,opts]of listeners)node.removeEventListener(name,fn,opts);if(canvas.style)canvas.style.touchAction=oldTouchAction||'';},get interaction(){return {pointers:pointers.size,mode:gesture?'touch-pan-pinch':drag?.mode||null};}};
}
return {version:'3.0.0',DEFAULT_STATE,MIN_ELEVATION,MAX_ELEVATION,MAX_DISTANCE,createState,compute,screenRay,project,worldUnitsPerPixel,panState,wheelPixels,rayPlane,rayBox,componentBounds,movingBoxes,pickRay,pick,minDistance,dollyState,focusPoint,nearestChannel,protect,CameraRig,attachControls};
});

/* Reactor floor geometry / matrix math, shared by WebGL2 and EGL export.
 * Every animated vertex is translated by one channel displacement. There is
 * no y scaling: cap, plunger and wear marks remain rigid at every stroke.
 */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory(require('./config.js'),require('./camera.js'));else root.ReactorScene=factory(root.ReactorConfig,root.ReactorCamera);})(typeof globalThis!=='undefined'?globalThis:this,function(Config,Camera){
'use strict';
const PI=Math.PI, TAU=PI*2, STRIDE=Config.getConfig().vertexStride;
const sub=(a,b)=>a.map((x,i)=>x-b[i]);
const dot=(a,b)=>a.reduce((v,x,i)=>v+x*b[i],0);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const norm=a=>{let d=Math.hypot(...a)||1;return a.map(x=>x/d);};
const mul=(a,b)=>{let o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)for(let k=0;k<4;k++)o[c*4+r]+=a[k*4+r]*b[c*4+k];return o;};
function perspective(fov,aspect,near,far){const f=1/Math.tan(fov/2),nf=1/(near-far);return new Float32Array([f/aspect,0,0,0,0,f,0,0,0,0,(far+near)*nf,-1,0,0,2*far*near*nf,0]);}
function ortho(l,r,b,t,n,f){return new Float32Array([2/(r-l),0,0,0,0,2/(t-b),0,0,0,0,-2/(f-n),0,-(r+l)/(r-l),-(t+b)/(t-b),-(f+n)/(f-n),1]);}
function lookAt(e,t,u=[0,1,0]){const z=norm(sub(e,t)),x=norm(cross(u,z)),y=cross(z,x);return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,e),-dot(y,e),-dot(z,e),1]);}
function camera(aspect=16/9,state=Camera.DEFAULT_STATE){return Camera.compute(state,aspect);}
function createScene(selection=Config.DEFAULT_COUNT,detail="high"){
 const lodN=n=>Math.max(6,Math.round(n*(detail==="low"?.35:detail==="medium"?.6:1)));
 const config=Config.getConfig(selection),PITCH=config.pitch,S=config.scale;
 const data=[],channels=Config.createChannels(config),grid=Array.from(Config.createGrid(config));
 const gridWidth=config.maxGridSize,gridBytes=new Uint8Array(gridWidth*gridWidth*4);
 for(let i=0;i<gridWidth*gridWidth;i++)gridBytes[i*4+3]=255;
 for(const c of channels){const off=((c.z+config.half)*gridWidth+c.x+config.half)*4,n=c.id+1;gridBytes[off]=n&255;gridBytes[off+1]=n>>8;}
 function vertex(p,n,t,uv,meta,col){data.push(...p,...n,...t,...uv,...meta,...col);}
 function quad(ps,n,tile=34,id=-1,kind=2,col=[1,1,1],uv=[[0,0],[1,0],[1,1],[0,1]]){
  const tangent=norm(sub(ps[1],ps[0]));let order=[0,1,2,0,2,3];
  if(dot(cross(sub(ps[1],ps[0]),sub(ps[2],ps[0])),n)<0)order=[0,2,1,0,3,2];
  for(const j of order)vertex(ps[j],n,tangent,uv[j],[tile,id,kind],col);
 }
 function tri(ps,n,tile,id,kind,col,uv){let order=[0,1,2];if(dot(cross(sub(ps[1],ps[0]),sub(ps[2],ps[0])),n)<0)order=[0,2,1];const tangent=norm(sub(ps[1],ps[0]));for(const j of order)vertex(ps[j],n,tangent,uv[j],[tile,id,kind],col);}
 function top(x,z,y,w,d,tile,id=-1,kind=0,col=[1,1,1]){quad([[x-w/2,y,z-d/2],[x+w/2,y,z-d/2],[x+w/2,y,z+d/2],[x-w/2,y,z+d/2]],[0,1,0],tile,id,kind,col);}
 function box(x,y,z,w,h,d,tile=34,id=-1,kind=2,col=[1,1,1],topTile=tile){
  const a=x-w/2,b=x+w/2,c=y-h/2,e=y+h/2,f=z-d/2,g=z+d/2;
  quad([[a,e,f],[b,e,f],[b,e,g],[a,e,g]],[0,1,0],topTile,id,kind,col);
  quad([[a,c,g],[b,c,g],[b,c,f],[a,c,f]],[0,-1,0],tile,id,kind,col);
  quad([[a,c,f],[a,e,f],[a,e,g],[a,c,g]],[-1,0,0],tile,id,kind,col);
  quad([[b,c,g],[b,e,g],[b,e,f],[b,c,f]],[1,0,0],tile,id,kind,col);
  quad([[a,c,g],[a,e,g],[b,e,g],[b,c,g]],[0,0,1],tile,id,kind,col);
  quad([[b,c,f],[b,e,f],[a,e,f],[a,c,f]],[0,0,-1],tile,id,kind,col);
 }
 function bevelBox(x,z,y0,y1,w,d,b,tile,id=-1,kind=0,side=32,col=[1,1,1],holeRadius=0){
  const outline=(hw,hd,c)=>[[-hw+c,-hd],[hw-c,-hd],[hw,-hd+c],[hw,hd-c],[hw-c,hd],[-hw+c,hd],[-hw,hd-c],[-hw,-hd+c]];
  const lo=outline(w/2,d/2,b),hi=outline(w/2-b,d/2-b,b*.6);
  const uv=p=>[p[0]/w+.5,p[1]/d+.5];
  for(let i=0;i<8;i++){
   let j=(i+1)%8,a=lo[i],c=lo[j],ah=hi[i],ch=hi[j];
   const sn=norm([c[1]-a[1],0,a[0]-c[0]]);
   quad([[x+a[0],y0,z+a[1]],[x+c[0],y0,z+c[1]],[x+c[0],y1-b,z+c[1]],[x+a[0],y1-b,z+a[1]]],sn,side,id,kind===0?1:kind,col,[[0,1],[1,1],[1,0],[0,0]]);
   const bn=norm([sn[0],1.1,sn[2]]);
   quad([[x+a[0],y1-b,z+a[1]],[x+c[0],y1-b,z+c[1]],[x+ch[0],y1,z+ch[1]],[x+ah[0],y1,z+ah[1]]],bn,kind===0?56:35,id,2,[1,1,1],[uv(a),uv(c),uv(ch),uv(ah)]);
   if(holeRadius>0){
    const angle=Math.acos(Math.max(-1,Math.min(1,(ah[0]*ch[0]+ah[1]*ch[1])/(Math.hypot(...ah)*Math.hypot(...ch))))),steps=Math.max(1,Math.ceil(angle/(TAU/lodN(32))));
    for(let k=0;k<steps;k++){
     const o0=ah.map((v,j)=>v+(ch[j]-v)*k/steps),o1=ah.map((v,j)=>v+(ch[j]-v)*(k+1)/steps);
     const h0=o0.map(v=>v*holeRadius/Math.hypot(...o0)),h1=o1.map(v=>v*holeRadius/Math.hypot(...o1));
     quad([[x+h0[0],y1,z+h0[1]],[x+o0[0],y1,z+o0[1]],[x+o1[0],y1,z+o1[1]],[x+h1[0],y1,z+h1[1]]],[0,1,0],tile,id,kind,col,[uv(h0),uv(o0),uv(o1),uv(h1)]);
    }
   }else tri([[x,y1,z],[x+ah[0],y1,z+ah[1]],[x+ch[0],y1,z+ch[1]]],[0,1,0],tile,id,kind,col,[[.5,.5],uv(ah),uv(ch)]);
  }
  quad([[x-w/2,y0,z-d/2],[x+w/2,y0,z-d/2],[x+w/2,y0,z+d/2],[x-w/2,y0,z+d/2]],[0,-1,0],34,id,2,[.7,.7,.7]);
 }
 function cylinder(x,z,y0,y1,r,tile=35,id=-1,col=[1,1,1],segments=12){segments=lodN(segments);
  for(let i=0;i<segments;i++){
   const a=TAU*i/segments,b=TAU*(i+1)/segments,ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b);
   const pa=[x+r*ca,y0,z+r*sa],pb=[x+r*cb,y0,z+r*sb],pc=[x+r*cb,y1,z+r*sb],pd=[x+r*ca,y1,z+r*sa];
   const nn=[Math.cos((a+b)/2),0,Math.sin((a+b)/2)];quad([pa,pb,pc,pd],nn,tile,id,2,col);
   tri([[x,y1,z],pd,pc],[0,1,0],tile,id,2,col,[[.5,.5],[.5+.5*ca,.5+.5*sa],[.5+.5*cb,.5+.5*sb]]);
  }
 }
 function ring(x,z,r0,r1,y,tile=33,id=-1,kind=3,col=[1,1,1],segments=96,gap=0){segments=lodN(segments);
  for(let i=0;i<segments;i++){
   const a=TAU*(i+gap)/segments,b=TAU*(i+1-gap)/segments;
   quad([[x+Math.cos(a)*r0,y,z+Math.sin(a)*r0],[x+Math.cos(a)*r1,y,z+Math.sin(a)*r1],[x+Math.cos(b)*r1,y,z+Math.sin(b)*r1],[x+Math.cos(b)*r0,y,z+Math.sin(b)*r0]],[0,1,0],tile,id,kind,col);
  }
 }
 // Turned annular profiles and real recessed hex sockets for close inspection.
 function profileRing(x,z,profile,tile,id,col=[1,1,1],segments=24){segments=lodN(segments);
  for(let j=0;j<profile.length-1;j++)for(let i=0;i<segments;i++){
   const [r0,y0]=profile[j],[r1,y1]=profile[j+1],a=TAU*i/segments,b=TAU*(i+1)/segments,m=(a+b)/2;
   const n=norm([(y1-y0)*Math.cos(m),r0-r1,(y1-y0)*Math.sin(m)]);
   quad([[x+r0*Math.cos(a),y0,z+r0*Math.sin(a)],[x+r0*Math.cos(b),y0,z+r0*Math.sin(b)],[x+r1*Math.cos(b),y1,z+r1*Math.sin(b)],[x+r1*Math.cos(a),y1,z+r1*Math.sin(a)]],n,tile,id,2,col,[[i/segments,0],[(i+1)/segments,0],[(i+1)/segments,1],[i/segments,1]]);
  }
 }
 function socketHead(x,z,y0,y1,r,tile,id,col=[1,1,1]){
  const bevel=r*.12,rt=r-bevel,ri=r*.34,bottom=y1-Math.min((y1-y0)*.62,r*.40);
  for(let i=0;i<6;i++){
   const a=TAU*i/6+PI/6,b=TAU*(i+1)/6+PI/6,m=(a+b)/2;
   const point=(radius,y,ang)=>[x+radius*Math.cos(ang),y,z+radius*Math.sin(ang)];
   quad([point(r,y0,a),point(r,y0,b),point(r,y1-bevel,b),point(r,y1-bevel,a)],[Math.cos(m),0,Math.sin(m)],tile,id,2,col);
   quad([point(r,y1-bevel,a),point(r,y1-bevel,b),point(rt,y1,b),point(rt,y1,a)],norm([Math.cos(m),1,Math.sin(m)]),tile,id,2,col);
   quad([point(rt,y1,a),point(rt,y1,b),point(ri,y1,b),point(ri,y1,a)],[0,1,0],tile,id,2,col);
   quad([point(ri,y1,a),point(ri,y1,b),point(ri,bottom,b),point(ri,bottom,a)],[-Math.cos(m),0,-Math.sin(m)],34,id,2,[.54,.58,.56]);
   tri([[x,bottom,z],point(ri,bottom,a),point(ri,bottom,b)],[0,1,0],59,id,2,[.5,.54,.52],[[.5,.5],[0,0],[1,0]]);
  }
 }
 // Complete structural floor, actual central aperture. No ground plane passes
 // through the wells, so their walls and moving plungers occlude correctly.
 for(let i=0;i<128;i++){
  const a=TAU*i/128,b=TAU*(i+1)/128,ps=[[9.05*Math.cos(a),-.072,9.05*Math.sin(a)],[42*Math.cos(a),-.072,42*Math.sin(a)],[42*Math.cos(b),-.072,42*Math.sin(b)],[9.05*Math.cos(b),-.072,9.05*Math.sin(b)]];
  quad(ps,[0,1,0],33,-1,3,[.9,.92,.89],ps.map(p=>[p[0]/3.25,p[2]/3.25]));
 }
 // Circular collar: shallow, flush inspection deck, segmented steel edges.
 // Coplanar disjoint collar strips: nothing rises into the outer cap shoulder.
 ring(0,0,8.84,8.88,-.04,34,-1,2,[.69,.73,.72],128);
 ring(0,0,8.88,8.965,-.04,35,-1,2,[.56,.58,.55],128);
 ring(0,0,8.965,9.03,-.04,34,-1,2,[.69,.73,.72],128);
 ring(0,0,9.03,9.92,.006,33,-1,3,[1.05,1.04,.98],64,.012);
 ring(0,0,9.92,10.0,.008,34,-1,2,[.8,.84,.81],128);
 ring(0,0,9.94,9.973,.015,35,-1,2,[.76,.78,.75],128);
 for(let k=0;k<48;k++){
  const a=k*TAU/48;for(const rr of [9.11,9.82])cylinder(Math.cos(a)*rr,Math.sin(a)*rr,.006,.026,.035,34,-1,[1.0,.98,.89],8);
 }
 for(let k=0;k<16;k++){
  const a=k*TAU/16+.05,r=9.44,cx=Math.cos(a)*r,cz=Math.sin(a)*r,rr=.28,tt=.43;
  const pts=[[-rr,-tt],[rr,-tt],[rr,tt],[-rr,tt]].map(v=>[cx+v[0]*Math.cos(a)-v[1]*Math.sin(a),.009,cz+v[0]*Math.sin(a)+v[1]*Math.cos(a)]);
  quad(pts,[0,1,0],39+k,-1,3,[1.05,1.05,1]);
 }
 // Fill the circular border around the grid without closing any square well.
 const occupied=new Set(channels.map(c=>`${c.x},${c.z}`));
 for(let z=-config.half-2;z<=config.half+2;z++)for(let x=-config.half-2;x<=config.half+2;x++)if(!occupied.has(`${x},${z}`)){
  const x0=(x-.5)*PITCH,x1=(x+.5)*PITCH,z0=(z-.5)*PITCH,z1=(z+.5)*PITCH;
  const clipped=[[x0,z0],[x1,z0],[x1,z1],[x0,z1]].map(p=>{const r=Math.hypot(...p);return r>8.86?p.map(v=>v*8.86/r):p;});
  if(Math.hypot(x*PITCH,z*PITCH)<9.7)quad(clipped.map(p=>[p[0],-.04,p[1]]),[0,1,0],33,-1,3,[.87,.9,.86]);
 }
 const channelStart=data.length;
 // One rigid cell, instanced at every channel. High density does not copy mesh data.
 for(const c of [{x:0,z:0,worldX:0,worldZ:0,id:0}]){
  const x=c.worldX,z=c.worldZ,id=c.id;
  // Static manufacturing variation, unrelated to the audio or animation clock.
  const materialHash=(Math.imul(c.x+37,73856093)^Math.imul(c.z+19,19349663))>>>0;
  const batch=materialHash%100,variant=(materialHash>>>8);
  const capTile=0; // Replaced per instance in the vertex shader.
  // X/Z spacing changes with density. Vertical head thickness, plunger length,
  // maximum stroke and all displacement remain independent of this scale.
  const b=(dx,y,dz,w,h,d,tile=34,ci=-1,kind=2,col=[1,1,1])=>box(x+dx*S,y,z+dz*S,w*S,h,d*S,tile,ci,kind,col);
  const cy=(dx,dz,y0,y1,r,tile=58,ci=-1,col=[1,1,1],n=8)=>cylinder(x+dx*S,z+dz*S,y0,y1,r*S,tile,ci,col,n);
  const ri=(dx,dz,r0,r1,y,tile,ci,kind,col,n=16)=>ring(x+dx*S,z+dz*S,r0*S,r1*S,y,tile,ci,kind,col,n);

  {
   for(const side of [-1,1]){
    const a=side*.482*S;
    quad([[x+a,-3.8,z-.482*S],[x+a,-.18,z-.482*S],[x+a,-.18,z+.482*S],[x+a,-3.8,z+.482*S]],[-side,0,0],59,-1,2,[.8,.85,.83]);
    quad([[x-.482*S,-3.8,z+a],[x+.482*S,-3.8,z+a],[x+.482*S,-.18,z+a],[x-.482*S,-.18,z+a]],[0,0,-side],59,-1,2,[.8,.85,.83]);
    top(x+a,z,-.04,.06*S,1.04*S,60,-1,2,[.94,.98,.96]);top(x,z+a,-.04,.92*S,.06*S,60,-1,2,[.94,.98,.96]);
   }
   top(x,z,-3.8,.94*S,.94*S,59,-1,2,[.36,.40,.38]);
   box(x,-1.99,z,.73*S,3.5,.73*S,32,id,1,[1.05,1.08,1.06]);
   if(detail==="shadow")box(x,-.0975,z,.954*S,.285,.954*S,0,id,0,[1,1,1]);
   else bevelBox(x,z,-.24,.045,.954*S,.954*S,.022*Math.sqrt(S),0,id,0,61,[1,1,1],detail==="shadow"||detail==="low"?0:.090*S);
   if(detail==="medium"||detail==="high"){
    profileRing(x,z,[[.090*S,.045],[.066*S,.030],[.066*S,.010],[.040*S,.010]],57,id,[.92,.95,.93],detail==="high"?16:12);
    if(detail==="high")socketHead(x,z,.011,.029,.046*S,57,id,[.96,.98,.96]);
    for(const sz of [-1,1])box(x,-.48,z+sz*.375*S,.73*S,.055,.018*S,60,id,2,[.74,.78,.75]);
   }
   continue;
  }

 }
 const prototypeVertices=new Float32Array(data.splice(channelStart));
 for(let k=0;k<prototypeVertices.length;k+=STRIDE){
  const y=prototypeVertices[k+1],tile=prototypeVertices[k+11],id=prototypeVertices[k+12];
  if(y<-.6){let factor=(-9.0+.6)/(-3.74+.6);if(id<0&&tile===59)factor=(-9.11+.6)/(-3.8+.6);if(id<0&&tile===35)factor=(-5.6+.6)/(-1.4+.6);prototypeVertices[k+1]=-.6+(y+.6)*factor;prototypeVertices[k+4]/=factor;const n=Math.hypot(prototypeVertices[k+3],prototypeVertices[k+4],prototypeVertices[k+5]);for(let j=3;j<6;j++)prototypeVertices[k+j]/=n;}
 }
 const instanceData=new Float32Array(channels.length*4);
 for(const c of channels){const hash=(Math.imul(c.x+37,73856093)^Math.imul(c.z+19,19349663))>>>0,batch=hash%100,v=hash>>>8,tile=batch<86?v%24:batch<94?24+v%4:28+v%4;instanceData.set([c.worldX,c.worldZ,c.id,tile],c.id*4);}
 // Hall floor service plates and scale cues.
 for(const x of [-11.25,11.25]){
  box(x,.005,0,.47,.12,50,34,-1,2,[.61,.65,.63]);
  box(x,.115,0,.15,.16,50,32,-1,1,[.72,.76,.72]);
  box(x,.206,0,.22,.035,50,35,-1,2,[.81,.82,.75]);
  for(let z=-22;z<25;z+=1.7){box(x,-.015,z,.82,.12,.19,34,-1,2,[.7,.73,.69]);for(const sx of [-.29,.29])cylinder(x+sx,z,.05,.072,.032,35,-1,[.5,.52,.48],6);}
 }
 for(const x of [-13.0,13.0])for(let z=-9;z<=8;z+=5.0){
  bevelBox(x,z,-.06,.008,1.9,2.6,.018,33,-1,3,34,[.92,.95,.90]);
  for(const sx of [-.79,.79])for(const sz of [-1.13,1.13])cylinder(x+sx,z+sz,.012,.028,.043,34,-1,[.74,.77,.7],8);
  top(x,z-.7,.013,.52,.12,34,-1,2,[.5,.55,.5]);
 }
 // Side-wall panels and fluorescent banks establish the room scale.
 box(17,3.5,0,.45,7,33,36,-1,4,[.94,.99,.96]);
 box(16.72,1.2,0,.08,2.4,33,32,-1,4,[.60,.72,.68]);
 for(let z=-14;z<15;z+=3.3){
  box(16.57,3.6,z,.22,6.8,.35,34,-1,2,[.72,.79,.77]);
  box(16.38,4.15,z+.85,.12,2.4,.24,34,-1,2,[.55,.61,.59]);
  quad([[16.30,2.98,z+.76],[16.30,2.98,z+.94],[16.30,5.30,z+.94],[16.30,5.30,z+.76]],[-1,0,0],34,-1,5,[.77,.96,.91]);
 }
 // Two service drains, dark mesh between physical steel edge bars.
 for(const x of [-10.63,10.63]){top(x,1,.0,.55,8,37,-1,2,[.67,.70,.68]);box(x-.29,.015,1,.035,.025,8,35,-1,2,[.4,.42,.4]);box(x+.29,.015,1,.035,.025,8,35,-1,2,[.4,.42,.4]);}
 // Rear wall, lower protective cladding and structural columns.
 box(0,3.4,-17.0,40,7,.50,36,-1,4,[.79,.82,.79]);
 box(0,.80,-16.71,40,1.75,.08,32,-1,4,[.58,.66,.60]);
 for(let x=-18;x<=18;x+=6){
  box(x,3.6,-16.35,.61,7.2,.70,34,-1,2,[.64,.68,.63]);
  box(x,.13,-16.1,.94,.34,1.05,33,-1,3,[.84,.86,.78]);
  box(x,5.5,-15.98,.92,.24,.25,35,-1,2,[.46,.49,.46]);
 }
 // Background service gallery, kept outside the moving floor.
 for(let x=-14;x<=14;x+=2.8)box(x,.55,-12.2,.055,1.10,.055,34,-1,2,[1.1,1.05,.88]);
 box(0,1.10,-12.2,28,.056,.056,35,-1,2,[.63,.66,.61]);
 box(0,.57,-12.2,28,.042,.042,34,-1,2,[.76,.78,.69]);
 for(const x of [-14.7,14.7]){
  box(x,1.1,-10.4,.62,2.15,.5,32,-1,2,[.64,.74,.67]);
  top(x,-10.4,2.19,.72,.60,35,-1,2,[.48,.52,.47]);
 }

 for(const x of [-12,-4,4,12]){
  box(x,4.2,-16.00,1.8,.18,.10,34,-1,2,[.6,.62,.58]);
  quad([[x-.78,4.15,-15.93],[x+.78,4.15,-15.93],[x+.78,4.25,-15.93],[x-.78,4.25,-15.93]],[0,0,1],34,-1,5,[1.,.58,.25]);
 }

 const key=norm([-11.0,20.0,7.0]);
 const lightViewProj=Array.from(mul(ortho(-13,13,-13,13,1,58),lookAt([-16.5,30,10.5],[0,0,0])));
 return {config,vertices:new Float32Array(data),prototypeVertices,instanceData,channels,grid,gridBytes,gridWidth,pitch:PITCH,stride:STRIDE,lightViewProj,keyDirection:key,camera:camera(),counts:{channels:channels.length,staticVertices:data.length/STRIDE,prototypeVertices:prototypeVertices.length/STRIDE,vertices:(data.length+prototypeVertices.length*channels.length)/STRIDE,triangles:(data.length+prototypeVertices.length*channels.length)/STRIDE/3,uploadedBytes:(data.length+prototypeVertices.length+instanceData.length)*4}};
}
return {createScene,camera,mul,perspective,ortho,lookAt,STRIDE};
});

/* Shared view-dependent shadow allocation; no audio-driven lighting. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory(require('./scene.js'));else root.ReactorLighting=factory(root.ReactorScene);})(typeof globalThis!=='undefined'?globalThis:this,function(Scene){
'use strict';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
function compute(state,scene,quality='high'){
 const size={low:1024,medium:1536,high:2048}[quality]||2048;
 const d=state.distance,weight=1-smooth(7,12,d),extent=clamp(d*.65+.6,1.1,8.4);
 const key=scene.keyDirection,centre=[state.target[0],Math.max(-.2,state.target[1]-.35),state.target[2]];
 // Snap the local map on its light-space texel grid to limit crawling during pan.
 const right=[key[2],0,-key[0]],rn=Math.hypot(...right);for(let i=0;i<3;i++)right[i]/=rn;
 const up=[key[1]*right[2],key[2]*right[0]-key[0]*right[2],-key[1]*right[0]];
 const worldTexel=2*extent/size;
 for(const axis of [right,up]){const c=centre.reduce((s,x,i)=>s+x*axis[i],0),q=Math.round(c/worldTexel)*worldTexel-c;for(let i=0;i<3;i++)centre[i]+=axis[i]*q;}
 const eye=centre.map((v,i)=>v+key[i]*30),near=1,far=64;
 const matrix=Array.from(Scene.mul(Scene.ortho(-extent,extent,-extent,extent,near,far),Scene.lookAt(eye,centre)));
 return {matrix,weight,size,extent,centre,bias:Math.max(.000005,(worldTexel*.12+.00025)/(far-near)),uniforms:{uDetailLightViewProj:matrix,uDetailWeight:weight,uDetailShadowTexel:1/size,uDetailShadowBias:Math.max(.000005,(worldTexel*.12+.00025)/(far-near)),uDetailShadowMap:6}};
}
return {compute};
});

/* Reactor Spectrum — audio, FFT and mechanical response.
 * Original 12 s demonstration composition and implementation, 2026-10-31.
 * No network assets. UMD: window.ReactorAudio / require('./audio.js').
 * All displacements are artist-directed actuator motion, not reactor physics.
 */
(function(root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./config.js'));
  else root.ReactorAudio = factory(root.ReactorConfig);
})(typeof globalThis !== 'undefined' ? globalThis : this, function(Config) {
  'use strict';
  const TAU = Math.PI * 2, SR = 48000, FFT_SIZE = 4096, BAND_COUNT = 64;
  const MIN_HZ = 35, MAX_HZ = 14000, PHYSICS_HZ = 240, ANALYSIS_HZ = 120;
  const clamp = (v, a=0, b=1) => Math.max(a, Math.min(b, Number.isFinite(v) ? v : a));
  const mix = (a,b,t) => a+(b-a)*t;
  const soft = x => Math.tanh(x);
  const smooth = (a,b,x) => { const t=clamp((x-a)/(b-a)); return t*t*(3-2*t); };
  if(!Config)throw new Error('Load config.js before audio.js');
  function createChannels(selection=Config.DEFAULT_COUNT) {
    // The old radius argument remains valid for callers retaining a 213 preset.
    return Config.createChannels(selection===8.1?213:selection);
  }
  function inferConfig(channels,selection){
    return Config.getConfig(selection??channels?.config??(Config.counts.includes(channels?.length)?channels.length:Config.DEFAULT_COUNT));
  }
  function makeRandom(seed) {
    return () => { seed=(seed+0x6D2B79F5)|0; let t=Math.imul(seed^(seed>>>15),1|seed);t^=t+Math.imul(t^(t>>>7),61|t);return ((t^(t>>>14))>>>0)/4294967296; };
  }
  let cachedDemo=null;
  function generateDemo(sampleRate=SR) {
    if(cachedDemo && sampleRate===SR)return cachedDemo;
    const duration=12, length=Math.round(duration*sampleRate);
    const left=new Float32Array(length),right=new Float32Array(length);
    const events=[], rng=makeRandom(0xC4E2026);
    const note=f=>440*Math.pow(2,(f-69)/12);
    function add(type,at,dur,gain,freq=0,pan=0) { events.push({type,at,dur,gain,freq,pan}); }
    // Twelve-second original D-minor mechanical study; deliberate quiet windows.
    const melody=[62,69,65,72,69,65,67,64,62,69,74,72];
    for(let i=0;i<6;i++) {
      const t=1+i*.5;
      add('kick',t,.34,i%2===0?.55:.38);
      add('bass',t,.36,.17,note(i<4?38:34),-.1);
      add('pluck',t+.11,.38,.18,note(melody[i]),i%2?-.28:.28);
      add('hat',t+.25,.07,.047,6200,i%2?.32:-.32);
      if(i%2)add('snare',t,.14,.11,185,.12);
    }
    // Drop ends at 4.2 s. A short sustained high tone gives the release a test.
    add('bow',2.05,1.15,.042,note(81),.18);
    // Main section: five louder beats with two sixteenth-note groups per beat.
    for(let i=0;i<10;i++) {
      const t=5.5+i*.5;
      add('kick',t,.34,i%4===0?.88:.67);
      add('bass',t,.44,.26,note([38,38,34,34,41,41,36,36,38,38][i]),-.12);
      add('pluck',t+.035,.46,.32,note(melody[i%melody.length]),-.25);
      add('pluck',t+.25,.25,.19,note(melody[(i+3)%melody.length]+12),.3);
      add('hat',t+.125,.055,.11,7200,-.38);
      add('hat',t+.375,.07,.13,7200,.38);
      if(i%2)add('snare',t,.17,.27,190,.05);
      if(i%4===0)add('metal',t,.48,.14,1160,-.15);
    }
    // Chord voices retain differences and slight amplitude breath from the sound itself.
    for(const [at,notes] of [[5.55,[62,65,69]],[7.55,[58,62,65]],[9.55,[62,65,69]]]) {
      for(let k=0;k<notes.length;k++) add('bow',at,k===1?1.17:.88,.049,note(notes[k]+12),(k-1)*.38);
    }
    // No events later than 10.035; fully silent final second after natural release.
    for(const e of events) {
      const begin=Math.round(e.at*sampleRate),n=Math.min(length-begin,Math.round(e.dur*sampleRate));
      const l=Math.sqrt((1-e.pan)*.5),r=Math.sqrt((1+e.pan)*.5);
      let lp=0, hpPrevious=0, metalPhase=0;
      for(let j=0;j<n;j++) {
        const t=j/sampleRate,u=t/e.dur,env=Math.min(1,t/.002)*Math.pow(1-u,2);
        let v=0;
        if(e.type==='kick') {
          const phase=TAU*(47*t+91*.021*(1-Math.exp(-t/.021)));
          v=Math.sin(phase)*Math.exp(-t/0.09)*(1-smooth(.22,.34,t));
          v+=.095*(rng()*2-1)*Math.exp(-t/.0035);
        } else if(e.type==='bass') {
          const f=e.freq, p=TAU*f*t;
          v=(Math.sin(p)+.26*Math.sin(2*p)+.12*Math.sin(3*p)+.035*Math.sin(5*p))*.72;
          v*=Math.min(1,t/.008)*Math.exp(-t/0.21)*(1-smooth(.72,1,u));
        } else if(e.type==='pluck') {
          const p=TAU*e.freq*t;
          v=(Math.sin(p)+.43*Math.sin(2.002*p)*Math.exp(-t/0.15)+.24*Math.sin(3.002*p)*Math.exp(-t/0.06)+.11*Math.sin(5.01*p)*Math.exp(-t/.035))*.73;
          v*=Math.min(1,t/.0018)*Math.exp(-t/.13)*(1-smooth(.75,1,u));
          v+=.032*(rng()*2-1)*Math.exp(-t/.007);
        } else if(e.type==='hat') {
          const n0=rng()*2-1;lp+=.23*(n0-lp);v=(n0-lp)*env*Math.exp(-t/.033);
        } else if(e.type==='snare') {
          const n0=rng()*2-1;lp+=.18*(n0-lp);
          v=((n0-lp)*.67+Math.sin(TAU*e.freq*t)*.33)*env*Math.exp(-t/.072);
        } else if(e.type==='metal') {
          const p=TAU*e.freq*t;
          v=(Math.sin(p)+.55*Math.sin(p*1.413)+.31*Math.sin(p*2.179)+.18*Math.sin(p*2.713))*.48*env*Math.exp(-t/.18);
        } else if(e.type==='bow') {
          const p=TAU*e.freq*t;
          v=(Math.sin(p)+.23*Math.sin(2*p)+.085*Math.sin(3*p))*.72;
          v*=smooth(0,.045,t)*(1-smooth(.55,1,u))*(.87+.13*Math.cos(TAU*3.2*t));
        }
        left[begin+j]+=v*e.gain*l;right[begin+j]+=v*e.gain*r;
      }
    }
    // Two quiet, fixed stereo early reflections of the actual signal, no looped tail.
    for(let ch=0;ch<2;ch++) {
      const src=(ch?right:left).slice(),out=ch?right:left;
      for(const [delay,gain] of [[.039,.10],[.081,.055]]) {
        const d=Math.round((delay+ch*.004)*sampleRate);
        for(let i=d;i<length;i++)out[i]+=src[i-d]*gain;
      }
    }
    let peak=0;
    for(let i=0;i<length;i++)peak=Math.max(peak,Math.abs(left[i]),Math.abs(right[i]));
    const gain=.89/Math.max(.89,peak);
    const mono=new Float32Array(length);
    for(let i=0;i<length;i++) {
      left[i]*=gain;right[i]*=gain;
      // Export and browser buffer share exact PCM16 samples.
      left[i]=Math.round(clamp(left[i],-1,1)*32767)/32768;
      right[i]=Math.round(clamp(right[i],-1,1)*32767)/32768;
      mono[i]=(left[i]+right[i])*.5;
    }
    const result={sampleRate,duration,left,right,mono,events,title:'Block 04 — 12 s original demonstration',bpm:120};
    if(sampleRate===SR)cachedDemo=result;
    return result;
  }
  class FFTAnalyzer {
    constructor(sampleRate=SR,size=FFT_SIZE) {
      if((size&(size-1))!==0)throw new Error('FFT size must be a power of two');
      this.sampleRate=sampleRate;this.size=size;this.real=new Float64Array(size);this.imag=new Float64Array(size);
      this.window=new Float64Array(size);this.reverse=new Uint32Array(size);this.magnitude=new Float64Array(size/2);
      this.bands=new Float32Array(BAND_COUNT);this.centres=new Float32Array(BAND_COUNT);
      const bits=Math.log2(size);let sum=0;
      for(let i=0;i<size;i++) {
        this.window[i]=.5-.5*Math.cos(TAU*i/(size-1));sum+=this.window[i];
        let x=i,v=0;for(let k=0;k<bits;k++){v=(v<<1)|(x&1);x>>>=1;}this.reverse[i]=v;
      }
      this.normalization=2/sum;this.weights=[];
      for(let b=0;b<BAND_COUNT;b++) {
        const centre=MIN_HZ*Math.pow(MAX_HZ/MIN_HZ,b/(BAND_COUNT-1));this.centres[b]=centre;
        // At bass frequencies the transform's finite resolution determines bandwidth.
        const halfWidth=Math.max(sampleRate/size*1.16,centre*.105);
        const lo=Math.max(1,Math.floor((centre-halfWidth)/(sampleRate/size)));
        const hi=Math.min(size/2-1,Math.ceil((centre+halfWidth)/(sampleRate/size)));
        const arr=[];for(let k=lo;k<=hi;k++)arr.push([k,Math.max(0,1-Math.abs(k*sampleRate/size-centre)/halfWidth)]);
        this.weights.push(arr);
      }
      this.rms=0;this.peak=0;
    }
    analyzePCM(pcm,timeSeconds) {
      const end=Math.floor(timeSeconds*this.sampleRate);
      return this.analyzeWindow(pcm,end-this.size);
    }
    analyzeWindow(pcm,start=0) {
      const N=this.size,re=this.real,im=this.imag;
      let rms=0,peak=0;
      for(let i=0;i<N;i++) {
        const idx=start+i,v=(idx>=0&&idx<pcm.length)?pcm[idx]:0;
        re[this.reverse[i]]=v*this.window[i];im[this.reverse[i]]=0;rms+=v*v;peak=Math.max(peak,Math.abs(v));
      }
      this.rms=Math.sqrt(rms/N);this.peak=peak;
      for(let len=2;len<=N;len<<=1) {
        const angle=-TAU/len,cr=Math.cos(angle),ci=Math.sin(angle);
        for(let base=0;base<N;base+=len) {
          let wr=1,wi=0;
          for(let j=0;j<len/2;j++) {
            const a=base+j,b=a+len/2,rr=re[b]*wr-im[b]*wi,ii=re[b]*wi+im[b]*wr;
            re[b]=re[a]-rr;im[b]=im[a]-ii;re[a]+=rr;im[a]+=ii;
            const tmp=wr*cr-wi*ci;wi=wr*ci+wi*cr;wr=tmp;
          }
        }
      }
      for(let k=0;k<N/2;k++)this.magnitude[k]=Math.hypot(re[k],im[k])*this.normalization;
      for(let b=0;b<BAND_COUNT;b++) {
        let pow=0,weight=0;
        for(const [k,w]of this.weights[b]){pow+=this.magnitude[k]*this.magnitude[k]*w;weight+=w;}
        const amp=Math.sqrt(pow/Math.max(1e-12,weight));
        const db=20*Math.log10(Math.max(1e-12,amp));
        const compensation=2.7*Math.log2(this.centres[b]/160);
        // Fixed calibrated per-band floor/ceiling; no auto gain that lifts silence.
        const normalized=clamp((db+58+compensation)/47);
        this.bands[b]=this.rms<0.00035?0:Math.pow(normalized,1.42);
      }
      return this.bands;
    }
  }
  class ChannelDynamics {
    constructor(channels=createChannels(),params={}) {
      this.channels=channels;this.config=inferConfig(channels,params.config??params.density??params.count);
      this.params={stroke:3.10,response:1.08,damping:.72};this.setParams(params);
      this.states=channels.map((c,i)=>({x:c.x,z:c.z,id:c.id??i,height:0,velocity:0,energy:0,impact:0,band:0,target:0,flux:0}));
      this.previous=new Float32Array(channels.length);this.local=new Float32Array(channels.length);this.neighbours=[];
      this.spectrum=new Float32Array(BAND_COUNT);this.time=0;this.tick=0;
      // A one-dimensional radial spectrum is sampled by every cover.
      // Integer squared radius guarantees identical input for equal-radius cells.
      this.radial = new Float32Array(17);
      this.filteredRadial = new Float32Array(17);
      channels.forEach((c,i)=> {
        const radius=clamp(Math.sqrt(c.x*c.x+c.z*c.z)/this.config.gridRadius);
        this.states[i].radius=radius;
        this.states[i].band=radius*16;
      });
    }
    setParams(p={}) {
      if(p.stroke!==undefined)this.params.stroke=clamp(+p.stroke,0,this.config.maxStroke);
      if(p.response!==undefined)this.params.response=clamp(+p.response,.2,2.5);
      if(p.damping!==undefined)this.params.damping=clamp(+p.damping,.35,1.25);
      return {...this.params};
    }
    reset() { this.time=0;this.tick=0;this.previous.fill(0);this.spectrum.fill(0);for(const s of this.states){s.height=s.velocity=s.energy=s.impact=s.target=s.flux=0;} }
    setSpectrum(values) {
      const count=values?.length||0;
      for(let b=0;b<BAND_COUNT;b++) {
        const at=count>1?b*(count-1)/(BAND_COUNT-1):0,lo=Math.floor(at);
        this.spectrum[b]=count?mix(clamp(+values[lo]),clamp(+values[Math.min(count-1,lo+1)]),at-lo):0;
      }
      // Frequency changes with radius only: bass core, vocal/melody body,
      // then a smaller, quicker high-frequency perimeter. No angular offsets.
      for(let k=0;k<17;k++) {
        const r=k/16;
        const hz=r<.28?35*Math.pow(180/35,r/.28):r<.83?180*Math.pow(3200/180,(r-.28)/.55):3200*Math.pow(10000/3200,(r-.83)/.17);
        const b=clamp(Math.log(hz/MIN_HZ)/Math.log(MAX_HZ/MIN_HZ)*(BAND_COUNT-1),0,BAND_COUNT-1),lo=Math.floor(b);
        this.radial[k]=mix(this.spectrum[lo],this.spectrum[Math.min(BAND_COUNT-1,lo+1)],b-lo);
      }
      // Smooth in radial space, never across X/Z neighbours. One light pass
      // gives broad peaks while retaining immediate measured audio timing.
      for(let k=0;k<17;k++)this.filteredRadial[k]=.14*this.radial[Math.max(0,k-1)]+.72*this.radial[k]+.14*this.radial[Math.min(16,k+1)];
      for(let i=0;i<this.states.length;i++) {
        const s=this.states[i],b=s.band,lo=Math.floor(b),t=b-lo;
        const energy=mix(this.filteredRadial[lo],this.filteredRadial[Math.min(16,lo+1)],t);
        this.local[i]=energy;
        const flux=Math.max(0,energy-this.previous[i]);this.previous[i]=energy;
        s.energy=energy;s.flux=flux;
        const drive=clamp((energy-.055)/.73*this.params.response);
        const v=Math.pow(drive,1.50);
        const perimeter=1-.32*smooth(.80,1,s.radius);
        s.target=this.params.stroke*perimeter*clamp(v+.30*flux);
        if(flux>.035&&s.target>s.height+.03)s.velocity+=Math.min(1.25,flux*3.2)*this.params.stroke*perimeter*.72;
      }
    }
    step(dt=1/PHYSICS_HZ) {
      const {stroke,damping}=this.params;
      const mechanicalLimit=Math.min(stroke*1.045,this.config.maxStroke);
      for(const s of this.states) {
        const target=Math.min(s.target,stroke);
        const rise=target>s.height,omega=rise?35:22+8*smooth(.72,1,s.radius);
        const zeta=rise?Math.max(.78,damping):Math.max(.90,damping);
        const force=omega*omega*(target-s.height)-2*zeta*omega*s.velocity;
        s.velocity+=force*dt;s.velocity=clamp(s.velocity,-20,24);
        s.height+=s.velocity*dt;s.impact*=Math.exp(-dt*18);
        if(s.height<0) {
          s.impact=Math.max(s.impact,clamp(-s.velocity*.18));
          s.height=0;
          s.velocity=s.velocity<-.65?-s.velocity*.075:0;
        }
        if(target===0&&s.height<.0015&&Math.abs(s.velocity)<.04){s.height=0;s.velocity=0;}
        if(s.height>mechanicalLimit){s.height=mechanicalLimit;s.velocity=Math.min(0,s.velocity);}
      }
      this.time+=dt;this.tick++;
      return this.states;
    }
    stats() {
      let max=0,avg=0,moving=0,imp=0;for(const s of this.states){max=Math.max(max,s.height);avg+=s.height;if(s.height>.012)moving++;imp=Math.max(imp,s.impact);}
      return {channels:this.states.length,maxHeight:max,meanHeight:avg/this.states.length,moving,impact:imp,simulationTime:this.time};
    }
  }
  // Bilinear interpolation transfers a physical displacement field across
  // densities. Missing corners at the circular boundary are renormalized;
  // the nearest existing channel handles the few samples outside that hull.
  function resampleMotion(oldDynamics,newChannels,newConfig) {
    const groups=new Map();
    oldDynamics.channels.forEach((c,i)=>{
      const key=c.x*c.x+c.z*c.z;
      if(!groups.has(key))groups.set(key,{radius:Math.sqrt(key)/oldDynamics.config.gridRadius,height:0,velocity:0,impact:0,n:0});
      const g=groups.get(key),state=oldDynamics.states[i];g.n++;
      for(const k of ['height','velocity','impact'])g[k]+=state[k];
    });
    const samples=Array.from(groups.values()).sort((a,b)=>a.radius-b.radius);
    for(const g of samples)for(const k of ['height','velocity','impact'])g[k]/=g.n;
    return newChannels.map(c=>{
      const r=Math.sqrt(c.x*c.x+c.z*c.z)/newConfig.gridRadius;
      let hi=samples.findIndex(g=>g.radius>=r);if(hi<0)hi=samples.length-1;
      const a=samples[Math.max(0,hi-1)],b=samples[hi],t=clamp((r-a.radius)/(b.radius-a.radius||1));
      return Object.fromEntries(['height','velocity','impact'].map(k=>[k,mix(a[k],b[k],t)]));
    });
  }
  function makeWav(data=generateDemo()) {
    const bytes=new Uint8Array(44+data.left.length*4),view=new DataView(bytes.buffer);
    const text=(at,s)=>{for(let i=0;i<s.length;i++)bytes[at+i]=s.charCodeAt(i);};
    text(0,'RIFF');view.setUint32(4,bytes.length-8,true);text(8,'WAVE');text(12,'fmt ');view.setUint32(16,16,true);view.setUint16(20,1,true);view.setUint16(22,2,true);view.setUint32(24,data.sampleRate,true);view.setUint32(28,data.sampleRate*4,true);view.setUint16(32,4,true);view.setUint16(34,16,true);text(36,'data');view.setUint32(40,bytes.length-44,true);
    for(let i=0;i<data.left.length;i++){view.setInt16(44+i*4,Math.round(data.left[i]*32768),true);view.setInt16(46+i*4,Math.round(data.right[i]*32768),true);}
    return bytes;
  }
  class Engine {
    constructor(options={}) {
      this.config=inferConfig(options.channels,options.config??options.density??options.count);
      this.channels=options.channels||createChannels(this.config);this.dynamics=new ChannelDynamics(this.channels,{...options,config:this.config});this.states=this.dynamics.states;
      this.fft=new FFTAnalyzer();this.spectrum=this.fft.bands;this.mode='idle';this.sourceName='待机';
      this.context=null;this._ownsContext=false;this.analyser=null;this.input=null;this.output=null;this.source=null;this.mediaNodes=new WeakMap();this._generation=0;
      this._pcm=null;this._timeline=0;this._startTime=0;this._lastExternal=-100;this._wallTime=0;this._accumulator=0;this.physicsHz=globalThis.ReactorDevice?.mobile?120:240;this.volume=.85;Object.defineProperty(this,"demoData",{configurable:true,enumerable:true,get(){const d=generateDemo();Object.defineProperty(this,"demoData",{value:d,writable:true,configurable:true,enumerable:true});return d;}});this.demoName='原创演示音轨 · 12 秒 / 120 BPM';
      this._zero=new Float32Array(BAND_COUNT);this._external=new Float32Array(BAND_COUNT);this._timeData=new Float32Array(FFT_SIZE);this._preview=false;
    }
    get params(){return this.dynamics.params;}
    get density(){return this.config.count;}
    setDensity(selection) {
      const config=Config.getConfig(selection);
      if(config.count===this.config.count)return this;
      const previous=this.dynamics,channels=createChannels(config);
      const transferred=resampleMotion(previous,channels,config);
      const next=new ChannelDynamics(channels,{...previous.params,config});
      // Re-evaluate only the present measured spectrum. The temporary onset
      // from seeding an empty dynamics object must not become a synthetic beat.
      next.setSpectrum(previous.spectrum);
      next.states.forEach((state,i)=>{
        state.height=transferred[i].height;
        state.velocity=transferred[i].velocity;
        state.impact=transferred[i].impact;
        state.flux=0;
        next.previous[i]=state.energy;
      });
      next.time=previous.time;next.tick=previous.tick;
      this.config=config;this.channels=channels;this.dynamics=next;this.states=next.states;
      // context, source, FFT, start time, analysis tick, frame remainder and
      // generation deliberately retain their identities and current values.
      return this;
    }
    setParams(p){if(p.volume!==undefined){this.volume=clamp(p.volume);if(this.output)this.output.gain.value=this.volume;}return this.dynamics.setParams(p);}
    reset(){this.dynamics.reset();this._timeline=0;this._accumulator=0;this.fft.bands.fill(0);return this;}
    _detach(){if(this.source){try{this.source.stop();}catch(e){}try{this.source.disconnect(this.input);}catch(e){}this.source=null;}this._generation++;}
    async _ensure(context) {
      if(context&&context!==this.context){this._detach();if(this.input)this.input.disconnect();if(this.analyser)this.analyser.disconnect();if(this.output)this.output.disconnect();if(this.context&&this._ownsContext)await this.context.close();this.context=context;this._ownsContext=false;this.analyser=null;}
      if(!this.context){const C=typeof AudioContext!=='undefined'?AudioContext:typeof webkitAudioContext!=='undefined'?webkitAudioContext:null;if(!C)throw new Error('Web Audio unavailable');this.context=new C({sampleRate:SR});this._ownsContext=true;}
      if(!this.analyser){
        this.input=this.context.createGain();this.analyser=this.context.createAnalyser();this.analyser.fftSize=FFT_SIZE;this.analyser.smoothingTimeConstant=0;
        this.output=this.context.createGain();this.output.gain.value=this.volume;
        this.input.connect(this.analyser);this.analyser.connect(this.output);this.output.connect(this.context.destination);
      }
      if(this.context.state==='suspended')await this.context.resume();return this.context;
    }
    async _playPCM(data,name,mode) {
      this._detach();await this._ensure();this.reset();this._preview=false;this._pcm=data;
      this.fft=new FFTAnalyzer(data.sampleRate);this.spectrum=this.fft.bands;
      const buffer=this.context.createBuffer(2,data.left.length,data.sampleRate);buffer.copyToChannel(data.left,0);buffer.copyToChannel(data.right,1);
      const source=this.context.createBufferSource();source.buffer=buffer;source.connect(this.input);this.source=source;
      this.output.gain.value=this.volume;this._startTime=this.context.currentTime+.025;this.mode=mode;this.sourceName=name;
      const generation=this._generation;
      source.onended=()=>{if(this._generation===generation&&this.source===source){this.mode='idle';this.source=null;this.dynamics.setSpectrum(this._zero);this.fft.bands.fill(0);this.fft.rms=0;this.fft.peak=0;}};
      source.start(this._startTime);return this;
    }
    async startDemo(){return this._playPCM(this.demoData,this.demoName,'demo');}
    async loadFile(file){const ctx=await this._ensure();const buf=await ctx.decodeAudioData(await file.arrayBuffer());const left=buf.getChannelData(0).slice(),right=(buf.numberOfChannels>1?buf.getChannelData(1):left).slice();const mono=new Float32Array(left.length);for(let i=0;i<left.length;i++)mono[i]=.5*(left[i]+right[i]);return this._playPCM({sampleRate:buf.sampleRate,duration:buf.duration,left,right,mono},file.name||'本地音频','file');}
    async connectAudio(source,options={}) {
      this._detach();await this._ensure(source&&source.context?source.context:options.context);this._preview=false;this.reset();
      const isMedia=source&&typeof source.play==='function'&&typeof source.pause==='function';let node=source;
      if(isMedia){node=this.mediaNodes.get(source);if(!node){node=this.context.createMediaElementSource(source);this.mediaNodes.set(source,node);}}
      else if(source&&typeof source.getAudioTracks==='function'){node=this.context.createMediaStreamSource(source);}
      if(node){if(typeof node.connect!=='function')throw new TypeError('Use an AudioNode, HTMLMediaElement or MediaStream');node.connect(this.input);this.source=node;}
      this.output.gain.value=(options.monitor??isMedia)?this.volume:0;this.fft=new FFTAnalyzer(this.context.sampleRate);this.spectrum=this.fft.bands;
      this.mode='connected';this.sourceName='实时音频 FFT';return this.input;
    }
    stop(){this._detach();this._preview=false;this.mode='idle';this.sourceName='静音 · 自然落座';this.dynamics.setSpectrum(this._zero);this.fft.bands.fill(0);this.fft.rms=0;this.fft.peak=0;return this;}
    setSpectrum(values){if(this.mode!=='external'){this._detach();this.mode='external';this._preview=false;this.sourceName='外部频谱';}this._lastExternal=this._wallTime;const n=values?.length||0;for(let i=0;i<BAND_COUNT;i++){const a=n>1?i*(n-1)/(BAND_COUNT-1):0,l=Math.floor(a);this._external[i]=n?mix(clamp(+values[l]),clamp(+values[Math.min(n-1,l+1)]),a-l):0;}this.spectrum.set(this._external);this.dynamics.setSpectrum(this._external);return this;}
    _advancePCM(time){const end=Math.floor(Math.max(0,time)*PHYSICS_HZ+1e-7);while(this.dynamics.tick<end){if((this.dynamics.tick&1)===0)this.dynamics.setSpectrum(this.fft.analyzePCM(this._pcm.mono,this.dynamics.tick/PHYSICS_HZ));this.dynamics.step();}this._timeline=time;return this.states;}
    sampleDemoAt(time){this._preview=true;this.mode='preview';if(this._pcm!==this.demoData||time+1e-8<this._timeline){this.reset();this._pcm=this.demoData;this.fft=new FFTAnalyzer(SR);this.spectrum=this.fft.bands;}this._pcm=this.demoData;this.sourceName=this.demoName+' · 同源 FFT';return this._advancePCM(clamp(time,0,this.demoData.duration));}
    update(dt=1/60){
      dt=clamp(dt,0,.25);this._wallTime+=dt;
      if(this._preview)return this.states;
      if(this.mode==='demo'||this.mode==='file')return this._advancePCM(Math.max(0,this.context.currentTime-this._startTime));
      if(this.mode==='connected'&&this.analyser){this.analyser.getFloatTimeDomainData(this._timeData);this.dynamics.setSpectrum(this.fft.analyzeWindow(this._timeData));}
      else if(this.mode==='external'&&this._wallTime-this._lastExternal>.12){this.spectrum.fill(0);this.dynamics.setSpectrum(this._zero);}
      else if(this.mode==='idle')this.dynamics.setSpectrum(this._zero);
      const hz=this.physicsHz||PHYSICS_HZ;this._accumulator+=dt;while(this._accumulator>=1/hz){this.dynamics.step(1/hz);this._accumulator-=1/hz;}return this.states;
    }
    getStats(){return {...this.dynamics.stats(),density:this.config.count,mode:this.mode,source:this.sourceName,rms:this.fft.rms,peak:this.fft.peak,audioTime:(this.mode==='demo'||this.mode==='file')?Math.max(0,this.context.currentTime-this._startTime):this._timeline,context:this.context?.state||null,sampleRate:this._pcm?.sampleRate||this.context?.sampleRate||SR,duration:this._pcm?.duration||(cachedDemo?cachedDemo.duration:12),fftSize:FFT_SIZE,analysisHz:ANALYSIS_HZ,physicsHz:this.physicsHz||PHYSICS_HZ};}
    async dispose(){this.stop();if(this.input)this.input.disconnect();if(this.analyser)this.analyser.disconnect();if(this.output)this.output.disconnect();if(this.context&&this._ownsContext)await this.context.close();}
  }
  return {version:'2.0.0-density441',config:Config,constants:{sampleRate:SR,fftSize:FFT_SIZE,bandCount:BAND_COUNT,minHz:MIN_HZ,maxHz:MAX_HZ,physicsHz:PHYSICS_HZ,analysisHz:ANALYSIS_HZ},createChannels,generateDemo,FFTAnalyzer,ChannelDynamics,createEngine:options=>new Engine(options),makeWav};
});

/* Deck cap layout on the accepted A8 geometry. */
(function(root){'use strict';
const original=root.ReactorScene.createScene,S=17;
const positions=[[-6,-22],[-2,-22],[2,-22],[6,-22],[-12,-20],[-8,-20],[-4,-20],[0,-20],[4,-20],[8,-20],[12,-20],[-14,-18],[-10,-18],[-6,-18],[-2,-18],[2,-18],[6,-18],[10,-18],[14,-18],[-16,-16],[-12,-16],[-4,-16],[0,-16],[4,-16],[12,-16],[16,-16],[-18,-14],[-14,-14],[-10,-14],[-6,-14],[-2,-14],[2,-14],[6,-14],[10,-14],[14,-14],[18,-14],[-20,-12],[-16,-12],[-12,-12],[-8,-12],[-4,-12],[0,-12],[4,-12],[8,-12],[12,-12],[16,-12],[20,-12],[-18,-10],[-14,-10],[-10,-10],[-6,-10],[-2,-10],[2,-10],[4,-10],[10,-10],[14,-10],[18,-10],[-20,-8],[-12,-8],[-8,-8],[-4,-8],[4,-8],[8,-8],[12,-8],[20,-8],[-22,-6],[-18,-6],[-14,-6],[-10,-6],[-6,-6],[-2,-6],[2,-6],[6,-6],[10,-6],[14,-6],[18,-6],[22,-6],[-20,-4],[-16,-4],[-12,-4],[-8,-4],[-4,-4],[0,-4],[4,-4],[8,-4],[12,-4],[16,-4],[20,-4],[-22,-2],[-18,-2],[-14,-2],[-10,-2],[-6,-2],[-2,-2],[2,-2],[6,-2],[10,-2],[14,-2],[18,-2],[22,-2],[-20,0],[-16,0],[-12,0],[-4,0],[0,0],[4,0],[12,0],[16,0],[20,0],[-22,2],[-18,2],[-14,2],[-10,2],[-6,2],[-2,2],[2,2],[6,2],[10,2],[14,2],[18,2],[22,2],[-20,4],[-16,4],[-12,4],[-8,4],[-4,4],[0,4],[4,4],[8,4],[12,4],[16,4],[20,4],[-22,6],[-18,6],[-14,6],[-10,6],[-6,6],[-2,6],[2,6],[6,6],[10,6],[14,6],[18,6],[22,6],[-20,8],[-12,8],[-8,8],[-4,8],[4,8],[8,8],[12,8],[20,8],[-18,10],[-14,10],[-10,10],[-6,10],[-2,10],[2,10],[6,10],[10,10],[14,10],[18,10],[22,10],[-20,12],[-16,12],[-12,12],[-8,12],[-4,12],[0,12],[4,12],[8,12],[12,12],[16,12],[20,12],[-18,14],[-14,14],[-10,14],[-6,14],[-2,14],[2,14],[6,14],[10,14],[14,14],[18,14],[-16,16],[-12,16],[-4,16],[0,16],[4,16],[12,16],[16,16],[-14,18],[-10,18],[-6,18],[-2,18],[2,18],[6,18],[10,18],[14,18],[-12,20],[-8,20],[-4,20],[0,20],[4,20],[8,20],[12,20],[-6,22],[-2,22],[2,22],[6,22],[10,22]],marked=new Set(positions.map(p=>p.join(',')));
function createScene(count,detail='high'){
 const base=original(count,detail),instances=base.instanceData.slice();
 for(const c of base.channels){const v=((Math.imul(c.x+37,73856093)^Math.imul(c.z+19,19349663))>>>8);instances[c.id*4+3]=marked.has(c.x+','+c.z)?24+v%4:v%24;}
 const v=Array.from(base.prototypeVertices);
 if(detail==='medium'||detail==='high'){
  for(let k=0;k<v.length;k+=S*3){const tile=v[k+11],id=v[k+12],kind=v[k+13];if(id>=0&&(kind===0||tile===57||tile===58))for(let j=0;j<3;j++)v[k+j*S+13]+=20;}
  const scale=base.config.scale,w=.954*scale,b=.022*Math.sqrt(scale),h=w/2-b,c=b*.6;
  const outline=[[-h+c,-h],[h-c,-h],[h,-h+c],[h,h-c],[h-c,h],[-h+c,h],[-h,h-c],[-h,-h+c]];
  for(let i=0;i<8;i++)for(const p of [[0,0],outline[(i+1)%8],outline[i]])v.push(p[0],.045,p[1],0,1,0,1,0,0,p[0]/w+.5,p[1]/w+.5,0,0,30,1,1,1);
 }
 const prototypeVertices=new Float32Array(v),counts={...base.counts,prototypeVertices:v.length/S};
 counts.vertices=counts.staticVertices+counts.prototypeVertices*base.channels.length;counts.triangles=counts.vertices/3;counts.uploadedBytes=base.vertices.byteLength+prototypeVertices.byteLength+instances.byteLength;
 return {...base,prototypeVertices,instanceData:instances,counts,structure:'deck-cap-layout-a8',controlReferenceCount:211};
}
root.ReactorScene={...root.ReactorScene,createScene};
root.ReactorStructure=Object.freeze({controlPositions:positions,source:'deck-grid-211',referencePitch:.25,displayPitch:8.424/26});
})(typeof globalThis!=='undefined'?globalThis:this);
