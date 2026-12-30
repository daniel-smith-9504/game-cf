// Cosmetic intake streaks. Sources come from actual attraction/absorption;
// no fluid particles, forces or scores are created by this view.
class DuckAirflowView{
 constructor(THREE,scene,textures){
  this.THREE=THREE;this.clock=0;this.world=null;this.activeDucks=0;this.peak=0;
  this.pulses=Array.from({length:3},()=>({remaining:0,x:0,y:0,kind:0}));
  this.pose=new THREE.Object3D;this.color=new THREE.Color;
  this.mesh=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshBasicMaterial({map:textures.wool_colored_white,color:'#e0f5ff',transparent:true,opacity:.72,depthWrite:false}),225);
  this.mesh.count=0;this.mesh.frustumCulled=false;this.mesh.renderOrder=2;this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);scene.add(this.mesh);
 }
 clear(world=null){this.world=world;this.clock=0;this.mesh.count=0;this.activeDucks=0;this.peak=0;for(const p of this.pulses)p.remaining=0;}
 event(ev){if(ev.type!=='duck-drink'||!this.pulses[ev.index])return;const p=this.pulses[ev.index];p.remaining=.65;p.x=ev.fromX;p.y=ev.fromY;p.kind=ev.kind;}
 stream(world,duck,source,slot,fade=1){
  let ax=source.x,ay=source.y,dx=duck.x-ax,dy=duck.y-ay,length=Math.hypot(dx,dy);
  if(length<.25){ax=duck.x-.75;ay=duck.y+.22;dx=duck.x-ax;dy=duck.y-ay;length=Math.hypot(dx,dy);}
  const nx=-dy/length,ny=dx/length,bx=duck.x-dx/length*.27,by=duck.y-dy/length*.27;
  for(let lane=0;lane<3;lane++){
   const offset=(lane-1)*.17,bend=(lane-1)*.18;
   for(let dash=0;dash<5;dash++){
    if(this.mesh.count>=this.mesh.instanceMatrix.count)return;
    const t=(this.clock*1.65+dash/5+lane*.073+slot*.13)%1,tail=Math.max(0,t-.065),curve=(1-t)*offset+Math.sin(t*Math.PI)*bend,backCurve=(1-tail)*offset+Math.sin(tail*Math.PI)*bend,x=ax+(bx-ax)*t+nx*curve,y=ay+(by-ay)*t+ny*curve,px=ax+(bx-ax)*tail+nx*backCurve,py=ay+(by-ay)*tail+ny*backCurve;
    // Offset lanes must not draw through a wall beside the real straight pull path.
    if(world.get(Math.floor(x),Math.floor(y))||world.get(Math.floor(px),Math.floor(py))||world.get(Math.floor((x+px)/2),Math.floor((y+py)/2)))continue;
    const segment=Math.hypot(x-px,y-py),taper=Math.min(1,t*9,(1-t)*7)*fade;if(segment<.005||taper<.025)continue;
    const n=this.mesh.count++,pose=this.pose;pose.position.set((x+px)/2,(y+py)/2,1.12);pose.rotation.set(0,0,Math.atan2(y-py,x-px));pose.scale.set(Math.min(.24,segment)*taper,.045*taper,.018);pose.updateMatrix();this.mesh.setMatrixAt(n,pose.matrix);
    this.color.set(source.kind===1?'#ffe8c4':source.kind===2?'#eddbff':'#e4faff');this.mesh.setColorAt(n,this.color);
   }
  }
 }
 update(dt,world){
  if(this.world!==world)this.clear(world);this.clock+=Math.max(0,dt);this.mesh.count=0;this.activeDucks=0;
  world.ducks.forEach((duck,i)=>{
   const pulse=this.pulses[i];pulse.remaining=Math.max(0,pulse.remaining-dt);let active=false;
   if(pulse.remaining>0){active=true;this.stream(world,duck,pulse,i*4+4,Math.min(1,pulse.remaining/.22));}
   if(active)this.activeDucks++;
  });
  this.peak=Math.max(this.peak,this.mesh.count);if(this.mesh.count){this.mesh.instanceMatrix.needsUpdate=true;this.mesh.instanceColor.needsUpdate=true;}
 }
}
