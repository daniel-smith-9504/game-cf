
const ICE=14,POISON_ICE=15,FROST_RADIUS=1.5,MAX_SNOW_GOLEMS=8;
const GOLEM_HALF_WIDTH=.39,GOLEM_HEIGHT=1.96,GOLEM_EPS=.001;
const isIceTile=t=>t===ICE||t===POISON_ICE;
class FrostSystem{
 constructor(world){this.world=world;this.ice=new Map;this.golems=[];this.cooldowns=new Map;this.clock=0;this.scan=0;this.seed=123456789;this.version=6;}
 random(){let s=this.seed;s^=s<<13;s^=s>>>17;s^=s<<5;this.seed=s>>>0;return this.seed/4294967296;}
 reset(ice=[],golems=[],version=6){this.ice.clear();this.cooldowns.clear();this.version=version;this.clock=this.scan=0;this.seed=123456789;for(const[x,y,water,poison]of ice)this.ice.set(this.world.at(x,y),{water,poison});this.golems=golems.map(([x,y],i)=>({x,y,previousX:x,previousY:y,vy:0,direction:i%2?-1:1,facing:i%2?-1:1,decision:Infinity,grounded:false,walk:0,jumpCooldown:0,stalled:0}));}
 volume(kind){let n=0;for(const record of this.ice.values())n+=record[kind]||0;return n;}
 particles(){return Math.round((this.volume('water')+this.volume('poison'))*FLUID_PPC);}
 removeIce(i){const r=this.ice.get(i);if(!r)return;this.world.fluidEngine.stats.removedWater+=r.water;this.world.fluidEngine.stats.removedPoison+=r.poison;this.ice.delete(i);}
 freezeCells(cells){
  const w=this.world,records=new Map;
  for(const i of cells)if(!w.blocks[i]&&!this.cooldowns.has(i)&&!w.lava[i])records.set(i,{water:0,poison:0});
  if(!records.size)return 0;
  for(const p of w.fluidEngine.particles){const r=records.get(w.at(Math.floor(p.x),Math.floor(p.y)));if(r&&p.kind!==1)r[p.kind===2?'poison':'water']+=1/FLUID_PPC;}
  for(const[i,r]of records)if(r.water+r.poison<1e-6)records.delete(i);
  if(!records.size)return 0;
  w.fluidEngine.removeWhere(p=>p.kind!==1&&records.has(w.at(Math.floor(p.x),Math.floor(p.y))),'frozen');
  for(const[i,r]of records){const x=i%w.width,y=Math.floor(i/w.width);w.set(x,y,r.poison>0?POISON_ICE:ICE);this.ice.set(i,r);w.events.push({type:'freeze',x,y,poison:r.poison>0});}
  w.syncFluids();this.version=7;return records.size;
 }
 freezeCell(x,y){return this.world.valid(x,y)?this.freezeCells(new Set([this.world.at(x,y)])):0;}
 meltCell(x,y,cause='click'){
  const w=this.world,i=w.at(x,y),r=this.ice.get(i);if(!r||w.fluidEngine.particles.length+Math.round((r.water+r.poison)*FLUID_PPC)>w.fluidEngine.maxParticles)return false;
  this.ice.delete(i);w.set(x,y,0);this.cooldowns.set(i,1.25);
  if(r.water)w.fluidEngine.add('water',x,y,r.water,'thawed');if(r.poison)w.fluidEngine.add('poison',x,y,r.poison,'thawed');w.syncFluids();w.events.push({type:'melt',x,y,cause,poison:r.poison>0});return true;
 }
 meltHot(){if(!this.ice.size||!this.world.fluidEngine.lavaCount)return;const w=this.world,hot=new Set;for(const p of w.fluidEngine.particles)if(p.kind===1)for(let y=Math.floor(p.y-.29);y<=Math.floor(p.y+.29);y++)for(let x=Math.floor(p.x-.29);x<=Math.floor(p.x+.29);x++){if(!w.valid(x,y))continue;const i=w.at(x,y);if(!this.ice.has(i))continue;const nx=Math.max(x,Math.min(x+1,p.x)),ny=Math.max(y,Math.min(y+1,p.y));if((p.x-nx)**2+(p.y-ny)**2<=.29**2)hot.add(i);}for(const i of hot)this.meltCell(i%w.width,Math.floor(i/w.width),'lava');}
 blocked(x,y,ignore=null){const w=this.world;for(let cy=Math.floor(y+GOLEM_EPS);cy<=Math.floor(y+GOLEM_HEIGHT-GOLEM_EPS);cy++)for(let cx=Math.floor(x-GOLEM_HALF_WIDTH+GOLEM_EPS);cx<=Math.floor(x+GOLEM_HALF_WIDTH-GOLEM_EPS);cx++)if((!w.valid(cx,cy)&&!(cx>=0&&cx<w.width&&cy>=w.height))||(w.valid(cx,cy)&&w.get(cx,cy)&&!ignore?.has(w.at(cx,cy))))return true;return false;}
 unstick(g){
  if(!this.blocked(g.x,g.y))return true;
  const w=this.world,embedded=new Set,candidates=[];
  for(let y=Math.floor(g.y);y<=Math.floor(g.y+GOLEM_HEIGHT);y++)for(let x=Math.floor(g.x-GOLEM_HALF_WIDTH);x<=Math.floor(g.x+GOLEM_HALF_WIDTH);x++)if(w.valid(x,y)&&w.get(x,y))embedded.add(w.at(x,y));
  // Stand on new ice where possible; otherwise escape sideways. Never cross a new wall/roof.
  for(let n=1;n<=4;n++)candidates.push({x:g.x,y:Math.floor(g.y)+n});
  const facing=g.direction||g.facing||1;
  for(const distance of [.25,.5,.75,1,1.25,1.5,2])for(const sign of [facing,-facing])for(const rise of [0,1])candidates.push({x:g.x+sign*distance,y:g.y+rise});
  candidates.sort((a,b)=>(a.x-g.x)**2+(a.y-g.y)**2-((b.x-g.x)**2+(b.y-g.y)**2));
  for(const p of candidates){
   if(this.blocked(p.x,p.y))continue;let clear=true;const steps=Math.ceil(Math.hypot(p.x-g.x,p.y-g.y)/.12);
   for(let n=1;n<=steps;n++)if(this.blocked(g.x+(p.x-g.x)*n/steps,g.y+(p.y-g.y)*n/steps,embedded)){clear=false;break;}
   if(clear){g.x=g.previousX=p.x;g.y=g.previousY=p.y;g.vy=0;g.stalled=0;g.grounded=this.blocked(g.x,g.y-.04);return true;}
  }
  return false;
 }
 moveAxis(g,axis,delta){
  const parts=Math.max(1,Math.ceil(Math.abs(delta)/.12)),step=delta/parts;let hit=false;
  for(let n=0;n<parts;n++){const start=g[axis],end=start+step;if(!this.blocked(axis==='x'?end:g.x,axis==='y'?end:g.y)){g[axis]=end;continue;}
   let low=0,high=1;for(let i=0;i<9;i++){const middle=(low+high)/2,value=start+step*middle;if(this.blocked(axis==='x'?value:g.x,axis==='y'?value:g.y))high=middle;else low=middle;}g[axis]=start+step*low;hit=true;break;
  }
  return hit;
 }
 turnGolem(index){const g=this.golems[index];if(!g)return false;g.direction=-(g.direction||g.facing||1);g.facing=g.direction;g.decision=1.5;g.stalled=0;this.world.events.push({type:'golem-turn',x:g.x,y:g.y});return true;}
 step(dt){
  this.clock+=dt;for(const[i,t]of this.cooldowns)if(t<=dt)this.cooldowns.delete(i);else this.cooldowns.set(i,t-dt);
  const w=this.world;
  for(const g of this.golems){g.x=Math.max(GOLEM_HALF_WIDTH,Math.min(w.width-GOLEM_HALF_WIDTH,g.x));g.y=Math.max(0,g.y);g.previousX=g.x;g.previousY=g.y;g.jumpCooldown=Math.max(0,(g.jumpCooldown||0)-dt);if(!g.direction)g.direction=g.facing||1;g.direction=g.direction<0?-1:1;g.facing=g.direction;if(!this.unstick(g)){g.vy=0;continue;}
   g.grounded=this.blocked(g.x,g.y-.04);if(g.grounded&&g.vy< -2.5)w.events.push({type:'golem-land',x:g.x,y:g.y});
   const ahead=Math.floor(g.x+g.direction*(GOLEM_HALF_WIDTH+.15));if(g.grounded&&g.direction&&!w.get(ahead,Math.floor(g.y-.05))&&!w.get(ahead,Math.floor(g.y-1.05))){g.direction=-g.direction;g.facing=g.direction;g.decision=.8;}
   const startX=g.x,nx=g.x+g.direction*1.05*dt,hit=this.moveAxis(g,'x',g.direction*1.05*dt);
   if(hit&&g.direction){if(g.grounded&&g.jumpCooldown===0&&!this.blocked(g.x,g.y+1.02)&&!this.blocked(nx,g.y+1.02)){g.vy=6.7;g.jumpCooldown=.6;w.events.push({type:'golem-jump',x:g.x,y:g.y});}else if(g.grounded||g.jumpCooldown===0){g.direction=-g.direction;g.facing=g.direction;g.decision=.8;}}
   const moved=Math.abs(g.x-startX);g.walk+=moved;if(g.grounded&&g.jumpCooldown===0){g.stepDistance=(g.stepDistance||0)+moved;if(g.stepDistance>=.6){g.stepDistance=0;w.events.push({type:'golem-step',x:g.x,y:g.y});}}g.stalled=g.direction&&moved<.001?(g.stalled||0)+dt:0;if(g.stalled>.7){g.direction=-(g.direction||g.facing||1);g.facing=g.direction;g.decision=1;g.stalled=0;}
   if(g.grounded&&g.vy<=0)g.vy=0;else{g.vy=Math.max(-8,g.vy-18*dt);const falling=g.vy<=0;if(this.moveAxis(g,'y',g.vy*dt)){if(falling&&g.vy< -2.5)w.events.push({type:'golem-land',x:g.x,y:g.y});g.vy=0;g.grounded=falling;}else g.grounded=this.blocked(g.x,g.y-.04);}
  }
  this.scan-=dt;if(!this.golems.length||this.scan>0)return;this.scan=.1;
  const cells=new Set;for(const p of w.fluidEngine.particles)if(p.kind!==1&&w.valid(Math.floor(p.x),Math.floor(p.y)))for(const g of this.golems)if((p.x-g.x)**2+(p.y-g.y-.9)**2<=FROST_RADIUS**2){cells.add(w.at(Math.floor(p.x),Math.floor(p.y)));break;}
  if(this.freezeCells(cells))for(const g of this.golems)this.unstick(g);
 }
}
