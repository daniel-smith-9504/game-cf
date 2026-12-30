









const W=32,H=28,N=W*H;
const T={AIR:0,DIRT:1,WOOD:2,STONE:3,OBSIDIAN:4,TNT:5,BEDROCK:6,GRASS:7,IRON:8,COBBLE:9,PISTON:10,STICKY_PISTON:11,PISTON_HEAD:12,LAMP:13,ICE:14,POISON_ICE:15,REDSTONE_BLOCK,ANVIL,SUPER_PISTON};
const LEVELS=[
 {name:'第一关 · 让清泉向下流',hint:'水量有限。挖开水源下方的泥土，让水顺着沟槽流进下方浴池，别让清水漏进死角。',gates:[1,1,1]},
 {name:'第二关 · 矿洞里的回声',hint:'默认铲子挖泥土。TNT 上预装了拉杆：点击小拉杆通电，4 秒后爆破石墙。',gates:[1,3,3]},
 {name:'第三关 · 冷却岩浆',hint:'水和岩浆都是有限流体。满一格岩浆碰水变黑曜石；未满一格的岩浆与水在同一格接触变石头。',gates:[1,2,3]}
];
const at=(x,y)=>y*W+x;
class BathWorld{
 constructor(level=0,{width=32,height=28,empty=false}={}){Object.assign(this,validateMapSize(width,height));this.level=level;this.goal={x:Math.min(21,width-10),y:2,width:8,height:4};this.loadout=defaultLoadout();this.inventory={...this.loadout};configureExtras(this,DEFAULT_EXTRAS);this.blocks=new Uint8Array(this.size);this.water=new Float32Array(this.size);this.lava=new Float32Array(this.size);this.poison=new Float32Array(this.size);this.poisonTime=0;this.failureReason=null;this.damage=new Uint8Array(this.size);this.collected=0;this.target=4;this.failed=false;this.goalReached=false;this.steveHealth=freshSteveHealth();this.tick=0;this.events=[];this.fires=new Map;this.fuses=new Map;this.levers=new Map;this.circuit=new RedstoneCircuit(this);this.frost=new FrostSystem(this);this.anvils=new FallingAnvils(this);this.zombies=new ZombieSystem(this);this.digs=0;this.revision=0;this.leverRevision=0;this.resetDucks();if(!empty){if(width===32&&height===28)this.build();else this.buildEmpty();}const water=[],lava=[];for(let i=0;i<this.size;i++){if(this.water[i])water.push([i%this.width,Math.floor(i/this.width),this.water[i]]);if(this.lava[i])lava.push([i%this.width,Math.floor(i/this.width),this.lava[i]]);}this.resetFluids(water,lava);}
 at(x,y){return y*this.width+x;}
 valid(x,y){return Number.isInteger(x)&&Number.isInteger(y)&&x>=0&&x<this.width&&y>=0&&y<this.height;}
 resetDucks(positions){this.ducks=freshDucks(positions);if(!positions)for(const d of this.ducks){d.x=Math.min(this.width-1.5,d.x);d.y=Math.min(this.height-1.5,d.y);}this.stars=0;}
 igniteWood(x,y,cause='lava'){const i=this.at(x,y);if(this.get(x,y)!==T.WOOD||this.fires.has(i))return false;this.fires.set(i,{age:0,spread:0});this.events.push({type:'fire',x,y,cause});return true;}
 // Side contact with water is not immunity. Water must fill the upper flame cell;
 // direct lava and neighboring mature fire keep supplying heat even when wet.
 fireCovered(x,y){return this.get(x,y+1)===T.AIR&&(this.water[this.at(x,y+1)]+this.poison[this.at(x,y+1)])>=.45;}
 updateFire(dt,hot=new Set){
  const spread=[],heated=new Set(hot),neighbors=[[-1,0],[1,0],[0,-1],[0,1],[0,2]];
  // Take one heat snapshot so propagation does not depend on Map iteration order.
  for(const[i,fire]of this.fires){
   const x=i%this.width,y=Math.floor(i/this.width);
   if(this.get(x,y)!==T.WOOD||fire.age+1e-6<1.5)continue;
   for(const[dx,dy]of neighbors){
    if(dy===2&&this.get(x,y+1)!==T.AIR)continue;
    if(this.get(x+dx,y+dy)===T.WOOD)heated.add(this.at(x+dx,y+dy));
   }
  }
  for(const[i,fire]of[...this.fires]){
   const x=i%this.width,y=Math.floor(i/this.width);
   if(this.get(x,y)!==T.WOOD){this.fires.delete(i);continue;}
   if(!heated.has(i)&&this.fireCovered(x,y)){this.fires.delete(i);this.events.push({type:'extinguish',x,y});continue;}
   fire.age+=dt;fire.spread+=dt;
   if(fire.age+1e-6>=1.5&&fire.spread+1e-6>=.5){
    fire.spread=0;
    for(const[dx,dy]of neighbors){
     if(dy===2&&this.get(x,y+1)!==T.AIR)continue;
     const nx=x+dx,ny=y+dy,t=this.get(nx,ny);
     if(t===T.WOOD)spread.push([nx,ny]);
     if(t===T.TNT)this.ignite(nx,ny,'fire');
    }
   }
   if(fire.age+1e-6>=10){this.mine(x,y,true);this.events.push({type:'burnout',x,y});}
  }
  for(const[x,y]of spread)this.igniteWood(x,y,'spread');
 }
 absorbDucks(){
  const used=new Set;
  for(let index=0;index<this.ducks.length;index++){
   const d=this.ducks[index];if(d.collected||this.get(Math.floor(d.x),Math.floor(d.y)))continue;
   const before=d.absorbed;let fromX=d.x,fromY=d.y,kind=0,farthest=-1;
   for(const p of this.fluidEngine.particles){
    if(d.absorbed>=DUCK_WATER_PARTICLES)break;
    const distance=(p.x-d.x)**2+(p.y-d.y)**2;
    if(p.kind!==0||used.has(p.id)||distance>.65**2)continue;
    let blocked=false;for(const f of[.25,.5,.75])if(this.get(Math.floor(d.x+(p.x-d.x)*f),Math.floor(d.y+(p.y-d.y)*f))){blocked=true;break;}if(blocked)continue;
    used.add(p.id);d.absorbed++;if(p.kind===0)d.absorbedWater++;
    if(distance>farthest){farthest=distance;fromX=p.x;fromY=p.y;kind=p.kind;}
   }
   if(d.absorbed>before)this.events.push({type:'duck-drink',index,x:d.x,y:d.y,fromX,fromY,kind,count:d.absorbed-before});
   if(d.absorbed>=DUCK_WATER_PARTICLES){d.collected=true;this.zombies.releaseActivatedDuck(index);for(const source of d.suction)source.distance=0;this.stars=Math.min(3,this.stars+1);this.events.push({type:'duck-star',index,x:d.x,y:d.y});}
  }
  if(used.size){this.fluidEngine.removeWhere(p=>used.has(p.id));this.syncFluids();}
 }

 get(x,y){return this.valid(x,y)?this.blocks[this.at(x,y)]:(Number.isInteger(x)&&Number.isInteger(y)&&x>=0&&x<this.width&&y>=this.height?T.AIR:T.BEDROCK);}
 clearLiquid(i){this.fluidEngine?.removeCell(i%this.width,Math.floor(i/this.width));this.water[i]=this.lava[i]=this.poison[i]=0;}
 set(x,y,t){if(!this.valid(x,y))return;const i=this.at(x,y),before=this.blocks[i];if(before!==t){this.frost?.removeIce(i);if(before===T.ANVIL)this.anvils.cells.delete(i);if(t===T.ANVIL)this.anvils.add(i);}this.blocks[i]=t;this.circuit?.blockChanged(i,t,before);this.fires?.delete(i);if(t)this.clearLiquid(i);if(t!==T.TNT)this.fuses.delete(i);if(before!==t&&this.levers.delete(i))this.leverRevision++;this.revision++;}
 bath(x,y){const g=this.goal||{x:21,y:2,width:8,height:4};return x>=g.x&&x<g.x+g.width&&y>=g.y&&y<g.y+g.height;}
 resetFluids(water=[],lava=[],poison=[]){this.fluidEngine=new ParticleFluid(this.width,this.height,(x,y)=>!!this.get(x,y)||!!this.circuit.reserved?.has(this.at(x,y)));for(const[x,y,v]of water)this.fluidEngine.add('water',x,y,v);for(const[x,y,v]of lava)this.fluidEngine.add('lava',x,y,v);for(const[x,y,v]of poison)this.fluidEngine.add('poison',x,y,v);this.syncFluids();this.initialWater=this.fluidEngine.volume('water')+this.frost.volume('water');this.fluidEngine.stats.addedWater+=this.frost.volume('water');this.fluidEngine.stats.addedPoison+=this.frost.volume('poison');this.initialLava=this.fluidEngine.volume('lava');this.initialPoison=this.fluidEngine.volume('poison')+this.frost.volume('poison');this.poisonTime=0;this.target=this.initialWater>0?Math.min(4,this.initialWater):4;}
 syncFluids(){this.fluidEngine.project(this.water,this.lava,this.poison);}
 addVolume(kind,x,y,volume=1){if(!this.valid(x,y)||this.get(x,y))return 0;if(!this.fluidEngine){(kind==='water'?this.water:kind==='poison'?this.poison:this.lava)[this.at(x,y)]+=volume;return volume;}if(this.fluidEngine.particles.length+this.frost.particles()+Math.round(volume*FLUID_PPC)>this.fluidEngine.maxParticles)return 0;const added=this.fluidEngine.add(kind,x,y,volume);if(kind==='water')this.initialWater+=added;this.syncFluids();return added;}
 buildEmpty(){for(let y=0;y<this.height;y++)for(let x=0;x<this.width;x++)if(!x||x===this.width-1||!y)this.set(x,y,T.BEDROCK);const g=this.goal;for(let x=g.x-1;x<=g.x+g.width;x++)this.set(x,g.y-1,T.IRON);for(let y=g.y;y<g.y+g.height;y++){this.set(g.x-1,y,T.IRON);this.set(g.x+g.width,y,T.IRON);}}
 build(){
  for(let y=0;y<26;y++)for(let x=0;x<this.width;x++)this.set(x,y,x===0||x===31||y===0?6:y===25?7:y<3?3:1);
  const clear=(x0,x1,y0,y1)=>{for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)this.set(x,y,0);};
  clear(8,9,16,20);clear(8,16,16,18);clear(15,16,10,17);clear(15,23,10,12);clear(22,23,4,11);
  for(let y=20;y<=25;y++)for(let x=2;x<=10;x++)this.set(x,y,x===2||x===10||y===20?4:0);
  for(let x=3;x<=9;x++)for(let y=21;y<=24;y++)this.addVolume('water',x,y);
  const gates=LEVELS[this.level].gates;for(let x=8;x<=9;x++)this.set(x,20,gates[0]);for(let y=16;y<=18;y++)this.set(13,y,gates[1]);for(let y=10;y<=12;y++)this.set(20,y,gates[2]);
  clear(21,28,2,5);for(let x=20;x<=29;x++)this.set(x,1,8);for(let y=2;y<=5;y++){this.set(20,y,8);this.set(29,y,8);}
  for(let x=7;x<=14;x++)this.set(x,15,3);for(let x=14;x<=21;x++)this.set(x,9,3);
  for(const [x,y]of [[4,11],[5,11],[6,11],[4,10],[5,10],[11,6],[12,6],[13,6],[27,18],[28,18],[28,17],[5,6]])this.set(x,y,3);
  if(this.level>0){for(const[x,y]of[[13,17],[20,11]]){this.set(x,y,5);this.attachLever(x,y);}}
  if(this.level===2){clear(23,28,14,16);for(let x=23;x<=29;x++)this.set(x,13,4);this.set(23,13,2);for(let x=24;x<=28;x++)for(let y=14;y<=16;y++)this.addVolume('lava',x,y);}
 }
 mine(x,y,force=false,tool='shovel'){const device=this.circuit.devices.get(this.at(x,y));if(!force&&device?.kind==='wire'&&hasItem(this.inventory,tool)){this.circuit.remove(this.at(x,y));spendWorldItem(this,tool);this.events.push({type:'wire-wash',x,y});return true;}const t=this.get(x,y);if(!t||t===T.BEDROCK||t===T.IRON||(force&&t===T.OBSIDIAN)||(!force&&(!canMine(tool,t)||!hasItem(this.inventory,tool))))return false;const i=this.at(x,y);if(this.fuses.has(i))return false;this.set(x,y,0);this.damage[i]=0;if(!force)spendWorldItem(this,tool);this.digs++;this.events.push({type:'break',x,y,material:t});return true;}
 useItem(id,x,y,direction='right'){if(isIceTile(this.get(x,y))&&!['pickaxe','diamond_pickaxe'].includes(id))return this.frost.meltCell(x,y);const def=ITEM_DEFS.find(d=>d.id===id);if(!def||!hasItem(this.inventory,id))return false;if(def.kind==='tool')return this.mine(x,y,false,id);let done=false;if(def.kind==='block')done=this.place(x,y,def.tile);else if(def.kind==='redstone')done=this.circuit.attach(def.device,x,y,direction);else if(def.kind==='lever')done=this.attachLever(x,y);else if(def.kind==='bucket')done=this.addVolume(def.liquid,x,y,1)>0;if(done){spendWorldItem(this,id);if(def.kind==='redstone')this.events.push({type:'place',x,y,material:RS_TILES[def.device]||3});if(def.kind==='block')this.events.push({type:'place',x,y,material:def.tile});if(def.kind==='bucket')this.events.push({type:'bucket',x,y,liquid:def.liquid});}return done;}
 place(x,y,t){if(!this.valid(x,y)||this.get(x,y)||(this.bath(x,y)&&steveIntersectsCell(this,x,y))||this.zombies.occupies(x,y)||this.zombies.potions.some(p=>p.active&&Math.floor(p.x)===x&&Math.floor(p.y)===y))return false;if(!this.fluidEngine.displaceCell(x,y))return false;this.set(x,y,t);this.syncFluids();return true;}
 attachLever(x,y){const i=this.at(x,y);if(!this.get(x,y)||this.get(x,y)===T.PISTON_HEAD||this.levers.has(i)||this.fuses.has(i)||['wire','button'].includes(this.circuit.devices.get(i)?.kind))return false;this.levers.set(i,false);this.leverRevision++;this.circuit.changed();return true;}
 toggleLever(x,y){const i=this.at(x,y);if(!this.levers.has(i))return false;const on=!this.levers.get(i);this.levers.set(i,on);this.leverRevision++;this.circuit.changed();this.events.push({type:'lever',x,y,on});if(on)this.ignite(x,y,'lever');return true;}
 ignite(x,y,cause='lava',seconds=4){const i=this.at(x,y);if(this.get(x,y)!==T.TNT||this.fuses.has(i))return false;this.fuses.set(i,seconds);this.events.push({type:'fuse',x,y,cause,seconds});return true;}
 explode(x,y){const own=this.at(x,y);this.fuses.delete(own);this.set(x,y,0);for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++)if(dx*dx+dy*dy<=6){const nx=x+dx,ny=y+dy;if(!this.valid(nx,ny))continue;const i=this.at(nx,ny);if(this.blocks[i]===T.TNT){const short=.5+((nx*13+ny*7)%21)/20;if(this.fuses.has(i))this.fuses.set(i,Math.min(this.fuses.get(i),short));else this.ignite(nx,ny,'chain',short);}else{const d=this.circuit.devices.get(i);if(d&&['wire','button'].includes(d.kind))this.circuit.remove(i);this.mine(nx,ny,true);}}
  this.zombies.blast(x,y);
  const splash=this.fluidEngine.impulse(x+.5,y+.5,{radius:5.4,spread:24,lift:26});
  this.events.push({type:'explosion',x,y,splash});
 }
 react(){const engine=this.fluidEngine,contacts=engine.contacts();if(!contacts.length)return;const fill=new Float32Array(this.lava),alive=new Set(engine.particles.map(p=>p.id)),converted=new Set;for(const[water,lava]of contacts){if(!alive.has(water.id)||!alive.has(lava.id))continue;const x=Math.floor(lava.x),y=Math.floor(lava.y),i=this.at(x,y),sameCell=Math.floor(water.x)===x&&Math.floor(water.y)===y,full=fill[i]>=1-1e-5;if(!this.valid(x,y)||converted.has(i)||this.get(x,y)||(!sameCell&&!full))continue;const t=full?T.OBSIDIAN:T.STONE;for(const id of engine.removeCell(x,y,'reacted'))alive.delete(id);if(alive.has(water.id))for(const id of engine.removeWhere(p=>p.id===water.id,'reacted'))alive.delete(id);this.set(x,y,t);converted.add(i);this.events.push({type:'steam',x,y,material:t});}if(converted.size)this.syncFluids();}
 step(dt=1/40){this.tick++;this.circuit.step(dt);this.frost.step(dt);this.frost.meltHot();
  for(const[i,time]of[...this.fuses]){if(time<=dt)this.explode(i%this.width,Math.floor(i/this.width));else this.fuses.set(i,time-dt);}
  this.anvils.step(dt);this.react();this.fluidEngine.step(dt);this.syncFluids();this.frost.meltHot();this.react();this.poisonTime+=dt;if(this.poisonTime+1e-6>=.1){this.poisonTime=0;if(this.fluidEngine.contaminate())this.syncFluids();}
  const hotWood=new Set;for(const p of this.fluidEngine.particles)if(p.kind===1)for(let y=Math.floor(p.y-.28);y<=Math.floor(p.y+.28);y++)for(let x=Math.floor(p.x-.28);x<=Math.floor(p.x+.28);x++){const t=this.get(x,y);if(t!==T.TNT&&t!==T.WOOD)continue;const nx=Math.max(x,Math.min(x+1,p.x)),ny=Math.max(y,Math.min(y+1,p.y));if((p.x-nx)**2+(p.y-ny)**2>.28**2)continue;if(t===T.WOOD)hotWood.add(this.at(x,y));else this.ignite(x,y,'lava');}for(const i of hotWood)this.igniteWood(i%this.width,Math.floor(i/this.width),'lava');this.updateFire(dt,hotWood);
  this.zombies.step(dt);
  this.absorbDucks();if(this.initialWater>0)this.target=Math.min(4,Math.max(1/FLUID_PPC,this.initialWater-this.ducks.reduce((n,d)=>n+d.absorbedWater/FLUID_PPC,0)));this.collected=0;const goal=this.goal||{x:21,y:2,width:8,height:4};for(let y=goal.y;y<goal.y+goal.height;y++)for(let x=goal.x;x<goal.x+goal.width;x++){const i=this.at(x,y);this.collected+=this.water[i];}updateSteveHealth(this,dt);if(!this.failed&&!this.steveHealth.contact&&this.collected+1e-5>=this.target)this.goalReached=true;
 }
}



