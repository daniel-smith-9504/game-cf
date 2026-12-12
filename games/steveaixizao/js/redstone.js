

// Side-cutaway circuits: four-neighbour surface wiring, 15-level attenuation.
// No Java quasi-connectivity or 3D dust slopes; liquid rules remain in ParticleFluid.
const RS_DIRECTIONS={right:[1,0],up:[0,1],left:[-1,0],down:[0,-1]};
const REDSTONE_BLOCK=16;
const SUPER_PISTON=18;
const RS_TILES={piston:10,sticky_piston:11,lamp:13,super_piston:SUPER_PISTON};
const RS_KINDS=['wire','button','piston','sticky_piston','lamp','super_piston'];
const RS_NAMES={wire:'红石粉',button:'石按钮',piston:'活塞',sticky_piston:'黏性活塞',lamp:'红石灯',super_piston:'超级活塞'};
class RedstoneCircuit{
 constructor(world){this.world=world;this.devices=new Map;this.sources=new Set;this.power=new Uint8Array(this.world.size);this.queue=new Int32Array(this.world.size*16);this.dirty=true;this.version=0;this.reserved=null;}
 changed(){this.dirty=true;this.version++;}
 blockChanged(i,t,previous=0){
  if(t===REDSTONE_BLOCK)this.sources.add(i);
  else if(previous===REDSTONE_BLOCK)this.sources.delete(i);
  if(t===REDSTONE_BLOCK||previous===REDSTONE_BLOCK)this.changed();
  if(previous===12&&t!==12){for(const[base,d]of this.devices){const[dx,dy]=RS_DIRECTIONS[d.direction],step=dx+dy*this.world.width;if(d.extended&&Array.from({length:d.stroke||1},(_,n)=>base+step*(n+1)).includes(i)){this.remove(base);this.world.blocks[base]=0;if(this.world.levers.delete(base))this.world.leverRevision++;this.world.revision++;break;}}}if(t<10&&!this.devices.has(i)){if(this.devices.size||this.sources.size)this.changed();return;}const old=this.devices.get(i);if(old)this.remove(i);const kind=Object.keys(RS_TILES).find(k=>RS_TILES[k]===t);if(kind)this.devices.set(i,{kind,direction:'right',extended:false,powered:false,remaining:0});if(this.devices.size||old)this.changed();}
 clearArm(i,d){const w=this.world,[dx,dy]=RS_DIRECTIONS[d.direction],step=dx+dy*w.width;for(let n=1;n<=(d.stroke||1);n++){const head=i+step*n;if(w.blocks[head]===12){w.blocks[head]=0;w.revision++;}}}
 remove(i,clearBody=false){const d=this.devices.get(i);if(!d)return false;const w=this.world;if(d.extended)this.clearArm(i,d);this.devices.delete(i);if(clearBody&&w.blocks[i]===RS_TILES[d.kind]){w.blocks[i]=0;w.revision++;}this.changed();return true;}
 attach(kind,x,y,direction='right'){
  const w=this.world,i=y*this.world.width+x;if(!RS_KINDS.includes(kind)||(typeof direction!=='string'||!Object.hasOwn(RS_DIRECTIONS,direction))||!w.valid(x,y)||x<1||x>=this.world.width-1||y<1||y>=this.world.height-1||this.devices.has(i)||w.levers.has(i))return false;
  if(kind==='button'&&!w.get(x,y))return false;
  if(RS_TILES[kind]&&!w.place(x,y,RS_TILES[kind]))return false;
  this.devices.set(i,{kind,direction,extended:false,powered:false,remaining:0});this.changed();return true;
 }
 press(x,y){const d=this.devices.get(y*this.world.width+x);if(d?.kind!=='button')return false;if(d.remaining>0)return false;d.remaining=1;this.changed();this.world.events.push({type:'button',x,y,on:true});return true;}
 adjacent(i,callback){const x=i%this.world.width,y=Math.floor(i/this.world.width);if(x)callback(i-1);if(x<this.world.width-1)callback(i+1);if(y)callback(i-this.world.width);if(y<this.world.height-1)callback(i+this.world.width);}
 recompute(){
  this.power.fill(0);
  let head=0,tail=0;
  const source=i=>{
   if(this.power[i]===15)return;
   this.power[i]=15;
   this.queue[tail++]=i;
  };
  for(const i of this.sources)source(i);
  for(const[i,on]of this.world.levers)if(on&&this.world.blocks[i])source(i);
  for(const[i,d]of this.devices)if(d.kind==='button'&&d.remaining>0)source(i);
  while(head<tail){const i=this.queue[head++],p=this.devices.get(i)?.kind==='wire'&&!this.sources.has(i)?this.power[i]-1:15;if(p<=0)continue;this.adjacent(i,j=>{if(this.devices.get(j)?.kind==='wire'&&p>this.power[j]){this.power[j]=p;this.queue[tail++]=j;}});}
  this.dirty=false;this.version++;
 }
 input(i,exclude=-1){let signal=this.power[i];this.adjacent(i,j=>{if(j!==exclude)signal=Math.max(signal,this.power[j]);});return signal;}
 movable(i,allowAnvil=false){const w=this.world,t=w.blocks[i],d=this.devices.get(i);return !!t&&![4,6,8,12].includes(t)&&!(t===ANVIL&&!allowAnvil)&&!w.fuses.has(i)&&!d?.extended;}
 displace(occupied,direction){
  const w=this.world,points=w.fluidEngine.particles.filter(p=>occupied.has(Math.floor(p.x)+Math.floor(p.y)*this.world.width)),before=points.map(p=>[p,{...p}]);this.reserved=occupied;let ok=true;
  try{ok=w.fluidEngine.displaceCells(occupied,direction);}finally{this.reserved=null;}
  if(!ok)for(const[p,state]of before){for(const key of Object.keys(p))delete p[key];Object.assign(p,state);}w.syncFluids();return ok;
 }
 moveBlocks(moves){const w=this.world,carriedAnvils=new Map(moves.map(([from,to])=>[to,w.anvils.cells.get(from)]).filter(([,state])=>state));for(const[from,to]of moves){const device=this.devices.get(from),fire=w.fires.get(from),ice=w.frost.ice.get(from);w.frost.ice.delete(from);w.frost.ice.delete(to);if(ice)w.frost.ice.set(to,ice);w.blocks[to]=w.blocks[from];w.blocks[from]=0;
   this.sources.delete(from);
   if(w.blocks[to]===REDSTONE_BLOCK)this.sources.add(to);
   else this.sources.delete(to);
   w.damage[from]=w.damage[to]=0;w.fires.delete(from);w.fires.delete(to);if(fire)w.fires.set(to,fire);if(w.levers.delete(from))w.leverRevision++;if(w.levers.delete(to))w.leverRevision++;this.devices.delete(to);this.devices.delete(from);if(device&&RS_TILES[device.kind])this.devices.set(to,device);}for(const[from,to]of moves){w.anvils.cells.delete(from);w.anvils.cells.delete(to);}for(const[to,state]of carriedAnvils)w.anvils.cells.set(to,state);w.revision++;this.changed();}
 extend(i,d){
  const w=this.world,[dx,dy]=RS_DIRECTIONS[d.direction],step=dx+dy*w.width,superPiston=d.kind==='super_piston',limit=superPiston?5:12,maxStroke=superPiston?5:1;
  let stroke=0,front=null,anvilLaunchCell=null;
  // Sweep one cell at a time so blocks and liquid cannot jump over obstacles.
  for(let distance=1;distance<=maxStroke;distance++){
   const moves=[];let x=i%w.width+dx*distance,y=Math.floor(i/w.width)+dy*distance,blocked=false;
   for(let count=0;;count++,x+=dx,y+=dy){
    if(x<1||x>=w.width-1||y<1||y>=w.height-1||(w.bath(x,y)&&steveIntersectsCell(w,x,y))){blocked=true;break;}
    const cell=y*w.width+x;if(!w.blocks[cell])break;
    if(count>=limit||!this.movable(cell,superPiston)){blocked=true;break;}moves.unshift([cell,cell+step]);
   }
   if(blocked)break;
   const head=i+step*distance,occupied=new Set([head,...moves.map(move=>move[1])]);
   if(!this.displace(occupied,[dx,dy]))break;
   this.moveBlocks(moves);for(const[from,to]of moves)if(w.blocks[to]===ANVIL)anvilLaunchCell=to;this.remove(head);if(w.levers.delete(head))w.leverRevision++;w.blocks[head]=12;w.revision++;stroke=distance;front=occupied;
  }
  if(!stroke)return false;
  d.stroke=stroke;d.extended=true;w.fluidEngine.pushForPiston(front,dx,dy,superPiston?5:1);this.changed();
  if(superPiston&&anvilLaunchCell!==null)w.anvils.queueLaunch(anvilLaunchCell,dx,dy,8);
  w.events.push({type:'piston',x:i%w.width,y:Math.floor(i/w.width),extended:true,stroke,kind:d.kind});return true;
 }
 retract(i,d){const w=this.world,[dx,dy]=RS_DIRECTIONS[d.direction],step=dx+dy*w.width,head=i+step,source=i+step*2;this.clearArm(i,d);d.extended=false;d.stroke=0;if(d.kind==='sticky_piston'&&this.movable(source)&&this.displace(new Set([head]),[-dx,-dy]))this.moveBlocks([[source,head]]);this.changed();w.events.push({type:'piston',x:i%w.width,y:Math.floor(i/w.width),extended:false,kind:d.kind});}
 step(dt){
  if(!this.devices.size&&!this.sources.size){
   if(this.dirty){this.power.fill(0);this.dirty=false;}
   return;
  }
  const w=this.world;for(const[i,d]of this.devices){if(d.kind==='button'&&d.remaining>0){d.remaining=Math.max(0,d.remaining-dt);if(d.remaining<1e-6){d.remaining=0;this.changed();w.events.push({type:'button',x:i%this.world.width,y:Math.floor(i/this.world.width),on:false});}}if(d.kind==='wire'&&!w.blocks[i]&&(w.water[i]+w.lava[i]+w.poison[i])>.2){this.remove(i);w.events.push({type:'wire-wash',x:i%this.world.width,y:Math.floor(i/this.world.width)});}}
  if(!this.dirty)return;this.recompute();const devices=[...this.devices];
  for(const[i,d]of devices){if(this.devices.get(i)!==d)continue;if(['piston','sticky_piston','super_piston'].includes(d.kind)){const[dx,dy]=RS_DIRECTIONS[d.direction],on=this.input(i,i+dx+dy*this.world.width)>0;if(on&&!d.extended)this.extend(i,d);else if(!on&&d.extended)this.retract(i,d);}else if(d.kind==='lamp'){const on=this.input(i)>0;if(d.powered!==on){d.powered=on;this.version++;}}}
  for(let i=0;i<w.blocks.length;i++)if(w.blocks[i]===5&&this.input(i)>0)w.ignite(i%this.world.width,Math.floor(i/this.world.width),'redstone');
 }
}
