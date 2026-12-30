

const bathClamp=value=>Math.max(0,Math.min(1,value));
function bathProgressState(world){
 const target=Number.isFinite(world.target)&&world.target>0?world.target:4;
 const collected=Number.isFinite(world.collected)?Math.max(0,world.collected):0;
 const ratio=world.goalReached?1:bathClamp(collected/target);
 return{ratio,percent:Math.floor(ratio*100+1e-7),collected,target,remaining:world.goalReached?0:Math.max(0,target-collected)};
}

// Unroll the existing U-shaped bath rim: left wall down, floor right, right wall up.
function bathFrameCells(world){
 const g=world.goal,cells=[];if(!g)return cells;
 const add=(x,y,axis,direction)=>{if(world.get(x,y)===T.IRON)cells.push({x,y,index:y*world.width+x,axis,direction});};
 for(let y=g.y+g.height-1;y>=g.y;y--)add(g.x-1,y,'y',-1);
 for(let x=g.x-1;x<=g.x+g.width;x++)add(x,g.y-1,'x',1);
 for(let y=g.y;y<g.y+g.height;y++)add(g.x+g.width,y,'y',1);
 return cells;
}

class BathProgressView{
 constructor(THREE,scene,textures){
  this.world=null;this.frame=[];this.frameIndices=new Set;this.lastRatio=-1;this.pose=new THREE.Object3D;
  const geometry=new THREE.BoxGeometry(1,1,.88),capacity=MAX_MAP_SIDE*3+2;
  this.iron=new THREE.InstancedMesh(geometry,new THREE.MeshLambertMaterial({map:textures.iron_block}),capacity);
  this.diamond=new THREE.InstancedMesh(geometry,new THREE.MeshLambertMaterial({map:textures.diamond_block}),capacity);
  for(const mesh of [this.iron,this.diamond]){mesh.count=0;mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);scene.add(mesh);}
 }
 reset(world){this.world=world;this.frame=bathFrameCells(world);this.frameIndices=new Set(this.frame.map(c=>c.index));this.lastRatio=-1;this.update(world);}
 update(world){
  if(this.world!==world){this.reset(world);return;}
  const ratio=bathProgressState(world).ratio;if(ratio===this.lastRatio)return;this.lastRatio=ratio;
  let iron=0,diamond=0;const pose=this.pose;
  for(let i=0;i<this.frame.length;i++){
   const c=this.frame[i],fill=bathClamp(ratio*this.frame.length-i);
   // Split the current cuboid into two materials, keeping its original outer bounds.
   for(const [mesh,fraction,offset] of [[this.diamond,fill,c.direction*(fill-1)/2],[this.iron,1-fill,c.direction*fill/2]]){
    if(fraction<=1e-7)continue;
    pose.position.set(c.x+.5,c.y+.5,0);pose.position[c.axis]+=offset;pose.scale.set(1,1,1);pose.scale[c.axis]=fraction;pose.updateMatrix();
    mesh.setMatrixAt(mesh===this.iron?iron++:diamond++,pose.matrix);
   }
  }
  this.iron.count=iron;this.diamond.count=diamond;this.iron.instanceMatrix.needsUpdate=true;this.diamond.instanceMatrix.needsUpdate=true;
 }
 diagnostics(){const s=bathProgressState(this.world);return{percent:s.percent,collected:+s.collected.toFixed(3),target:+s.target.toFixed(3),remaining:+s.remaining.toFixed(3),frameBlocks:this.frame.length,diamondBlocks:Math.floor(s.ratio*this.frame.length+1e-7)};}
}
