
const REDSTONE_TEXTURES=['rs_redstone_dust_dot','rs_redstone_dust_line0','rs_redstone_dust_line1','rs_redstone_lamp','rs_redstone_lamp_on','rs_piston_side','rs_piston_top','rs_piston_top_sticky','rs_piston_bottom','rs_lever','rs_redstone','rs_redstone_block'];

// Texture/model state only: no custom glows, rings, particles or UI overlays.
class RedstoneView{
 constructor(THREE,scene,textures){
  this.THREE=THREE;this.pose=new THREE.Object3D;this.color=new THREE.Color;this.world=null;this.version='';this.meshes={};this.counts={};
  const plane=new THREE.PlaneGeometry(1,1),box=new THREE.BoxGeometry(1,1,1);
  const make=(name,map,geometry=plane,transparent=true)=>{const mesh=new THREE.InstancedMesh(geometry,new THREE.MeshBasicMaterial({map:textures[map],transparent,alphaTest:.1,depthWrite:!transparent}),256);mesh.count=0;mesh.frustumCulled=false;mesh.renderOrder=2;scene.add(mesh);this.meshes[name]=mesh;this.counts[name]=0;};
  // Vanilla dust sprites are vertical strips. Crop padding and rotate only the
  // horizontal UVs so the original artwork forms continuous connections.
  const dustGeometry=kind=>{const geometry=plane.clone(),uv=geometry.attributes.uv;for(let i=0;i<uv.count;i++){const u=uv.getX(i),v=uv.getY(i);uv.setXY(i,kind==='dot'?.25+u*.5:.375+(kind==='lineX'?v:u)*.25,kind==='dot'?.25+v*.5:kind==='lineX'?u:v);}return geometry;};
  make('dot','rs_redstone_dust_dot',dustGeometry('dot'));make('lineX','rs_redstone_dust_line0',dustGeometry('lineX'));make('lineY','rs_redstone_dust_line1',dustGeometry('lineY'));
  make('normal','rs_piston_top');make('sticky','rs_piston_top_sticky');make('lampOff','rs_redstone_lamp');make('lampOn','rs_redstone_lamp_on');make('button','stone',box,false);make('head','planks_oak',box,false);make('shaft','iron_block',box,false);
 }
 ensureCapacity(size){for(const[name,old]of Object.entries(this.meshes)){const needed=size*(name==='lineX'||name==='lineY'?2:1);if(old.instanceMatrix.count>=needed)continue;const mesh=new this.THREE.InstancedMesh(old.geometry,old.material,needed);mesh.count=0;mesh.frustumCulled=false;mesh.renderOrder=2;old.parent.add(mesh);old.parent.remove(old);old.dispose();this.meshes[name]=mesh;}}
 write(name,x,y,z,sx,sy,rotation=0,color='#ffffff',sz=1){const n=this.counts[name]++,mesh=this.meshes[name],p=this.pose;p.position.set(x,y,z);p.rotation.set(0,0,rotation);p.scale.set(sx,sy,sz);p.updateMatrix();mesh.setMatrixAt(n,p.matrix);this.color.set(color);mesh.setColorAt(n,this.color);}
 update(world){
  const c=world.circuit,key=c.version+':'+world.revision+':'+world.leverRevision;if(this.world===world&&this.version===key)return false;this.ensureCapacity(world.size);this.world=world;this.version=key;for(const name in this.meshes)this.counts[name]=0;
  const connected=i=>c.devices.has(i)||world.levers.has(i)||c.sources.has(i);
  for(const[i,d]of c.devices){const x=i%world.width+.5,y=Math.floor(i/world.width)+.5,signal=c.power[i];
   if(d.kind==='wire'){
    const color='#'+Math.round(76+179*signal/15).toString(16).padStart(2,'0')+'0000';this.write('dot',x,y,.98,.38,.38,0,color);
    for(const[dx,dy]of Object.values(RS_DIRECTIONS)){const j=i+dx+dy*world.width;if((dx<0&&i%world.width===0)||(dx>0&&i%world.width===world.width-1)||j<0||j>=world.size||!connected(j))continue;this.write(dx?'lineX':'lineY',x+dx*.26,y+dy*.26,.97,dx?.57:.16,dy?.57:.16,0,color);}
   }else if(d.kind==='button')this.write('button',x,y,.64,.42,.25,0,'#ffffff',d.remaining>0?.07:.2);
   else if(d.kind==='lamp')this.write(c.input(i)>0?'lampOn':'lampOff',x,y,.475,.99,.99);
   else{const[dx,dy]=RS_DIRECTIONS[d.direction],angle=Math.atan2(dy,dx);const color=d.kind==='super_piston'?'#68e5f5':'#ffffff';this.write(d.kind==='sticky_piston'?'sticky':'normal',x,y,.475,.96,.96,angle,color);if(d.extended){const stroke=d.stroke||1;this.write('shaft',x+dx*(stroke/2+.2),y+dy*(stroke/2+.2),.03,stroke-.12,.2,angle,d.kind==='super_piston'?color:'#bbac87',.25);this.write('head',x+dx*(stroke+.32),y+dy*(stroke+.32),.02,.2,.94,angle,d.kind==='sticky_piston'?'#91bd60':color,.88);}}
  }
  for(const[name,mesh]of Object.entries(this.meshes)){mesh.count=this.counts[name];if(mesh.count){mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true;}}return true;
 }
}
