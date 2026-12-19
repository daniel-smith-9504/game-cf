const ANVIL=17;

function createAnvilGeometry(THREE){
 const result=new THREE.BufferGeometry();
 const parts=[
  {w:.76,h:.24,d:.76,y:-.36},
  {w:.40,h:.40,d:.46,y:-.04},
  {w:.98,h:.30,d:.68,y:.29}
 ];
 const attributes={position:[],normal:[],uv:[]};
 for(const {w,h,d,y} of parts){
  const box=new THREE.BoxGeometry(w,h,d);
  const part=box.toNonIndexed();
  part.translate(0,y,0);
  for(const name of Object.keys(attributes))attributes[name].push(...part.getAttribute(name).array);
  part.dispose();
  box.dispose();
 }
 for(const [name,values] of Object.entries(attributes))result.setAttribute(name,new THREE.Float32BufferAttribute(values,name==='uv'?2:3));
 return result;
}

class FallingAnvils{
 constructor(world){this.world=world;this.cells=new Map;this.flying=[];this.pending=[];this.nextFlightId=1;}
 add(i){this.cells.set(i,{speed:0,offset:0,drop:0,wet:false});}
 queueLaunch(i,dx,dy,distance=8,delay=.08){if(this.cells.has(i))this.pending.push({i,dx,dy,distance,delay});}
 launch(i,dx,dy,distance=8){
  const w=this.world,state=this.cells.get(i);if(!state||w.blocks[i]!==ANVIL)return false;
  const x=i%w.width+.5,y=Math.floor(i/w.width)+.5;
  this.cells.delete(i);w.blocks[i]=0;w.damage[i]=0;w.revision++;
  const speed=distance/.55;
  this.flying.push({id:this.nextFlightId++,x,y,dx,dy,speed,remaining:distance,travel:0,arc:0,arcVelocity:2.4,gravity:24,rotation:0,spin:-dx*8,state});
  w.events.push({type:'anvil-launch',x:x-.5,y:y-.5,distance,dx,dy});
  return true;
 }
 landFlight(f){
  const w=this.world;let x=Math.max(1,Math.min(w.width-2,Math.floor(f.x))),y=Math.max(1,Math.min(w.height-2,Math.floor(f.y)));
  while(y>1&&w.get(x,y)!==0)y--;
  if(w.get(x,y)!==0)return false;
  const i=w.at(x,y);w.blocks[i]=ANVIL;this.cells.set(i,{speed:0,offset:0,drop:0,wet:false});w.revision++;w.events.push({type:'anvil-land',x,y});return true;
 }
 step(dt){
  const w=this.world;
  if(this.pending.length){for(const p of [...this.pending]){p.delay-=dt;if(p.delay>0)continue;this.pending.splice(this.pending.indexOf(p),1);this.launch(p.i,p.dx,p.dy,p.distance);}}
  if(this.flying.length){
   for(const f of [...this.flying]){
    const ox=f.x,oy=f.y,advance=Math.min(f.remaining,f.speed*dt),nextArc=f.dy===0?f.arc+f.arcVelocity*dt:0,arcDelta=nextArc-f.arc,nx=f.x+f.dx*advance-f.dy*arcDelta,ny=f.y+f.dy*advance+f.dx*arcDelta;
    const cx=Math.floor(nx),cy=Math.floor(ny);
    if(cx<1||cx>=w.width-1||cy<1||cy>=w.height-1||(w.get(cx,cy)!==0&&w.get(cx,cy)!==12)){f.x=ox;f.y=oy;f.remaining=0;this.landFlight(f);this.flying.splice(this.flying.indexOf(f),1);continue;}
    f.x=nx;f.y=ny;f.travel+=advance;f.remaining-=advance;f.arc=nextArc;f.arcVelocity=f.dy===0?f.arcVelocity-f.gravity*dt:0;f.rotation+=f.spin*dt;
    if(f.remaining<=1e-6){this.landFlight(f);this.flying.splice(this.flying.indexOf(f),1);}
   }
  }
  if(!this.cells.size)return;
  let moved=false;
  // Lower anvils move first so a stack can settle in one tick. A queued inertia launch holds its final pushed cell until the launch frame.
  const pendingCells=new Set(this.pending.map(p=>p.i));
  for(const i of [...this.cells.keys()].sort((a,b)=>a-b)){
   if(pendingCells.has(i))continue;
   const state=this.cells.get(i);
   const x=i%w.width;
   let y=Math.floor(i/w.width);
   const supported=()=>y===0||w.get(x,y-1)!==0;
   if(!supported()){
    state.speed=Math.min(22,state.speed+36*dt);
    state.offset+=state.speed*dt;
    while(state.offset>=1&&!supported()){
     const displaced=w.fluidEngine.displaceForAnvil(x,y-1,state.speed);
     w.set(x,y,0);
     w.set(x,--y,ANVIL);
     this.cells.set(w.at(x,y),state);
     state.offset--;
     state.drop++;
     moved=true;
     if(displaced&&!state.wet){
      const lift=Math.min(23,10+state.speed*.7);
      const splash=w.fluidEngine.impulse(x+.5,y+.92,{radius:2.8,spread:lift*.8,lift});
      w.events.push({type:'anvil-splash',x,y,splash:Math.max(displaced,splash)});
     }
     state.wet=displaced>0;
    }
   }
   if(supported()){
    if(state.drop)w.events.push({type:'anvil-land',x,y});
    state.speed=state.offset=state.drop=0;
    state.wet=false;
   }
  }
  if(moved)w.syncFluids();
 }
}
