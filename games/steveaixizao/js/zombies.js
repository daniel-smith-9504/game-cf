
const MAX_ZOMBIES=16,ZOMBIE_HEIGHT=.96,ZOMBIE_ADULT_HEIGHT=1.95,ZOMBIE_HALF_WIDTH=.28,ZOMBIE_FATAL_FALL=10;
const MAX_ZOMBIE_POTIONS=64,ZOMBIE_POTIONS=['fire_resistance','jump_boost'];
const ZOMBIE_EPS=.0001;
const zombieHeight=(kind='baby')=>kind==='adult'?ZOMBIE_ADULT_HEIGHT:ZOMBIE_HEIGHT;
function zombieIntersectsCell(x,y,cellX,cellY,kind='baby'){
 return x+ZOMBIE_HALF_WIDTH>cellX&&x-ZOMBIE_HALF_WIDTH<cellX+1&&y+zombieHeight(kind)>cellY&&y<cellY+1;
}
function zombieBlocked(world,x,y,kind='baby'){
 for(let cy=Math.floor(y+ZOMBIE_EPS);cy<=Math.floor(y+zombieHeight(kind)-ZOMBIE_EPS);cy++)for(let cx=Math.floor(x-ZOMBIE_HALF_WIDTH+ZOMBIE_EPS);cx<=Math.floor(x+ZOMBIE_HALF_WIDTH-ZOMBIE_EPS);cx++){
  if(cx<0||cx>=world.width||cy<0)return true;
  if(cy<world.height&&world.blocks[cy*world.width+cx])return true;
 }
 return false;
}
function steveBounds(world){
 const pose=world.zombies?.steve||stevePoseTarget(world);
 return{left:pose.x-.375,right:pose.x+.375,bottom:pose.y-.65625,top:pose.y+2.34375,x:pose.x};
}
class ZombieSystem{
 constructor(world){this.world=world;this.actors=[];this.potions=[];this.steve=null;this.clock=0;this.version=0;this.seed=987654321;}
 random(){this.seed=(Math.imul(this.seed,1664525)+1013904223)>>>0;return this.seed/4294967296;}
 reset(positions=[],version=10){
  for(const duck of this.world.ducks||[])duck.carrier=null;
  this.seed=987654321;
  this.actors=positions.map(([x,y,kind='baby'],index)=>{const direction=this.random()<.5?1:-1;return{x,y,kind,previousX:x,previousY:y,vy:0,facing:direction,direction,grounded:false,walk:0,stepDistance:0,stroke:0,voiceAt:3.5+index*.65,hurtAt:0,splashAt:0,alive:true,deadTime:0,burning:false,burnTime:0,peak:y,fallFrom:y,duckIndex:null,jumpTrial:null,jumpTrials:0,turns:0,walkState:'walking',swimming:false,waterSurface:0,buffs:{fire_resistance:false,jump_boost:false}};});
  this.steve=null;this.clock=0;this.version=Math.max(version>=10?version:0,positions.some(p=>p[2]==='adult')?11:0);
 }
 resetPotions(records=[],version=12){this.potions=records.map(([x,y,kind])=>({x,y,kind,active:true}));this.version=Math.max(this.version,version>=12?12:0);}
 emit(z,type,extra={}){this.world.events.push({type,x:z.x,y:z.y,creature:z.kind,...extra});}
 collectPotions(z){
  const height=zombieHeight(z.kind);
  for(const p of this.potions){
   if(!p.active||z.buffs[p.kind]||Math.abs(p.x-z.x)>.52||p.y<z.y-.15||p.y>z.y+height+.15||!this.lineOpen(z.x,z.y+height*.5,p.x,p.y))continue;
   p.active=false;z.buffs[p.kind]=true;
   if(p.kind==='fire_resistance'){if(z.burning)this.emit(z,'zombie-extinguish');z.burning=false;z.burnTime=0;}
   this.emit(z,'potion-pickup',{kind:p.kind,y:z.y+height});
  }
 }
 waterAt(z,water){
  let surface=-Infinity,count=0;const height=zombieHeight(z.kind);
  for(const p of water)if(Math.abs(p.x-z.x)<.48&&p.y>z.y-.35&&p.y<z.y+height+.25){surface=Math.max(surface,p.y+.135);count++;}
  return count>=3&&surface>z.y+height*.32?surface:null;
 }
 releaseActivatedDuck(index){
  const duck=this.world.ducks[index];
  const wasCarried=duck.carrier!=null;
  if(duck.carrier!=null){const z=this.actors[duck.carrier];if(z?.duckIndex===index)z.duckIndex=null;}
  duck.carrier=null;duck.falling=wasCarried;duck.vy=0;duck.carriedSize=false;duck.previousX=duck.x;duck.previousY=duck.y;
  if(wasCarried)this.world.events.push({type:'duck-drop',index,x:duck.x,y:duck.y,cause:'activated'});
 }
 occupies(x,y){return this.actors.some(z=>z.alive&&zombieIntersectsCell(z.x,z.y,x,y,z.kind));}
 releaseDuck(z){
  if(z.duckIndex===null)return;
  const duck=this.world.ducks[z.duckIndex];
  if(duck){duck.carrier=null;duck.falling=true;duck.vy=0;duck.pickupDelay=.5;this.world.events.push({type:'duck-drop',index:z.duckIndex,x:duck.x,y:duck.y});}
  z.duckIndex=null;
 }
 kill(z,cause){
  if(!z.alive)return;
  this.releaseDuck(z);z.alive=false;z.burning=false;z.deadTime=0;
  this.emit(z,'zombie-death',{y:z.y+zombieHeight(z.kind)/2,cause});
 }
 blast(x,y){
  const w=this.world;
  for(const z of this.actors){
   if(!z.alive)continue;
   const dx=z.x-x-.5,dy=z.y+zombieHeight(z.kind)/2-y-.5;
   if(dx*dx+dy*dy>3.1*3.1)continue;
   const steps=Math.max(1,Math.ceil(Math.hypot(dx,dy)/.12));let blocked=false;
   for(let step=1;step<=steps;step++)if(w.get(Math.floor(x+.5+dx*step/steps),Math.floor(y+.5+dy*step/steps))){blocked=true;break;}
   if(!blocked)this.kill(z,'explosion');
  }
 }
 moveAxis(z,axis,delta){
  const count=Math.max(1,Math.ceil(Math.abs(delta)/.1)),step=delta/count;
  for(let n=0;n<count;n++){
   const start=z[axis],x=axis==='x'?start+step:z.x,y=axis==='y'?start+step:z.y;
   if(!zombieBlocked(this.world,x,y,z.kind)){z[axis]+=step;continue;}
   let low=0,high=1;
   for(let attempt=0;attempt<10;attempt++){
    const fraction=(low+high)/2;
    if(zombieBlocked(this.world,axis==='x'?start+step*fraction:z.x,axis==='y'?start+step*fraction:z.y,z.kind))high=fraction;else low=fraction;
   }
   z[axis]=start+step*low;return true;
  }
  return false;
 }
 lineOpen(x,y,tx,ty){
  const steps=Math.max(1,Math.ceil(Math.hypot(tx-x,ty-y)/.12));
  for(let i=0;i<=steps;i++)if(this.world.get(Math.floor(x+(tx-x)*i/steps),Math.floor(y+(ty-y)*i/steps)))return false;
  return true;
 }
 carry(z,index){
  const w=this.world,height=zombieHeight(z.kind),centerY=z.y+height*.5;
  if(z.duckIndex!==null&&w.ducks[z.duckIndex]?.collected)this.releaseActivatedDuck(z.duckIndex);
  if(z.duckIndex===null){
   const duckIndex=w.ducks.findIndex(d=>!d.collected&&d.carrier==null&&!(d.pickupDelay>0)&&Math.abs(d.x-z.x)<.75&&d.y>z.y-.2&&d.y<z.y+height+.25&&this.lineOpen(z.x,centerY,d.x,d.y));
   if(duckIndex>=0){z.duckIndex=duckIndex;const duck=w.ducks[duckIndex];duck.carrier=index;duck.falling=false;duck.carriedSize=true;w.events.push({type:'duck-pickup',index:duckIndex,x:duck.x,y:duck.y});}
  }
  if(z.duckIndex!==null){
   const d=w.ducks[z.duckIndex],x=z.x+z.facing*.38,y=z.y+height*.5;
   const clear=this.lineOpen(z.x,centerY,x,y)&&[-.3,.3].every(dx=>[-.22,.22].every(dy=>!w.get(Math.floor(x+dx),Math.floor(y+dy))));
   d.previousX=d.x;d.previousY=d.y;d.x=clear?x:z.x;d.y=y;d.facing=z.facing;
  }
 }
 droppedDucks(dt){
  for(const d of this.world.ducks){
   d.pickupDelay=Math.max(0,(d.pickupDelay||0)-dt);
   if(!d.falling||d.carrier!=null)continue;
   d.previousX=d.x;d.previousY=d.y;d.vy=Math.max(-18,(d.vy||0)-18*dt);
   const parts=Math.max(1,Math.ceil(Math.abs(d.vy*dt)/.1));
   for(let i=0;i<parts;i++){
    const next=d.y+d.vy*dt/parts,bottom=Math.floor(next-.24);
    if(this.world.get(Math.floor(d.x),bottom)){if(d.vy< -2.5)this.world.events.push({type:'duck-land',x:d.x,y:bottom+1+.24});d.y=bottom+1+.24;d.vy=0;d.falling=false;break;}
    d.y=next;
   }
  }
 }
 step(dt){
  if(this.world.failed)return;
  const w=this.world;this.clock+=dt;
  const pose=stevePoseTarget(w,this.clock),blend=1-Math.exp(-dt*4);
  if(!this.steve)this.steve={x:pose.x,y:pose.y};else{this.steve.x+=(pose.x-this.steve.x)*blend;this.steve.y+=(pose.y-this.steve.y)*blend;}
  this.droppedDucks(dt);
  const target=steveBounds(w),lava=w.fluidEngine.particles.filter(p=>p.kind===1),water=w.fluidEngine.particles.filter(p=>p.kind===0);
  for(let index=0;index<this.actors.length;index++){
   const z=this.actors[index],height=zombieHeight(z.kind);z.previousX=z.x;z.previousY=z.y;
   if(!z.alive){z.deadTime+=dt;continue;}
   this.collectPotions(z);
   if(zombieBlocked(w,z.x,z.y,z.kind)){
    if(zombieBlocked(w,z.x,z.y+1,z.kind)){z.vy=0;this.carry(z,index);continue;}
    z.y+=1;z.peak=z.y;z.fallFrom=z.y;
   }
   z.grounded=z.vy>=-.45&&zombieBlocked(w,z.x,z.y-.04,z.kind);
   const wasSwimming=z.swimming,surface=this.waterAt(z,water);z.swimming=surface!==null;z.waterSurface=surface??0;
   if(z.swimming&&!wasSwimming&&this.clock>=z.splashAt){this.emit(z,'zombie-splash');z.splashAt=this.clock+1;}
   if(z.grounded&&z.vy<=0&&!z.jumpTrial){z.fallFrom=z.y;if(Math.abs(z.y-Math.round(z.y))<.045)z.y=Math.round(z.y);}
   if(z.direction)z.facing=z.direction;
   const previousX=z.x,hit=this.moveAxis(z,'x',z.direction*(z.kind==='adult'?1:1.65)*(z.swimming&&!z.jumpTrial?.75:1)*dt);
   z.walk+=Math.abs(z.x-previousX);
   if(hit&&z.direction&&(z.grounded||z.swimming)&&!z.jumpTrial){
    z.jumpTrial={x:z.x,y:z.y,age:0,airborne:false};z.jumpTrials++;z.vy=z.buffs.jump_boost?14:6.8;z.fallFrom=z.y;
    this.emit(z,'zombie-jump',{boosted:z.buffs.jump_boost});
   }
   if(z.grounded&&!z.swimming&&!z.jumpTrial){z.stepDistance+=Math.abs(z.x-previousX);if(z.stepDistance>=(z.kind==='baby'?.5:.6)){z.stepDistance=0;this.emit(z,'zombie-step',{material:w.get(Math.floor(z.x),Math.floor(z.y-.1))});}}
   if(z.jumpTrial){z.jumpTrial.age+=dt;z.jumpTrial.airborne=z.jumpTrial.airborne||z.vy>0||!z.grounded;}
   z.walkState=z.jumpTrial?'testing-jump':z.swimming?'swimming':z.direction?'walking':'idle';
   z.peak=Math.max(z.peak,z.y);
   const buoyant=z.swimming&&!z.jumpTrial,targetY=surface-height*.55;
   if(buoyant)z.vy=Math.max(-3,Math.min(3,z.vy+((targetY-z.y)*30-z.vy*8)*dt));
   if(z.grounded&&z.vy<=0&&!buoyant)z.vy=0;
   else{
    if(!buoyant)z.vy=Math.max(-22,z.vy-18*dt);const falling=z.vy<0;
    if(this.moveAxis(z,'y',z.vy*dt)){
     const distance=Math.max(0,z.fallFrom-Math.round(z.y));
     if(falling&&!z.swimming&&z.vy< -2.5)this.emit(z,'zombie-land',{distance,speed:-z.vy,material:w.get(Math.floor(z.x),Math.round(z.y)-1)});
     if(falling&&!z.swimming&&distance>=ZOMBIE_FATAL_FALL-1e-6){this.carry(z,index);this.kill(z,'fall');continue;}
     z.vy=0;z.grounded=falling;if(falling){z.y=Math.round(z.y);z.peak=z.y;}
    }
   }
   const trial=z.jumpTrial,waterLanding=z.swimming&&z.vy<=0&&z.y<=targetY+.08;
   if(trial&&trial.airborne&&((z.grounded&&z.vy<=0)||(waterLanding&&trial.age>.15))){
    if(zombieBlocked(w,z.x+z.direction*.16,z.y,z.kind)){z.direction=-z.direction;z.facing=z.direction;z.turns++;}
    z.jumpTrial=null;z.walkState=z.swimming?'swimming':'walking';z.fallFrom=z.y;
   }
   if(z.grounded&&z.vy===0)z.peak=z.y;
   if(z.swimming&&!z.jumpTrial){z.stroke+=Math.abs(z.x-previousX)+Math.abs(z.y-z.previousY)*.2;if(z.stroke>=.5){z.stroke=0;this.emit(z,'zombie-swim');}}
   this.carry(z,index);
   this.collectPotions(z);
   if(!z.buffs.fire_resistance&&!z.burning&&lava.some(p=>{const dx=Math.max(z.x-ZOMBIE_HALF_WIDTH,Math.min(z.x+ZOMBIE_HALF_WIDTH,p.x))-p.x,dy=Math.max(z.y,Math.min(z.y+height,p.y))-p.y;return dx*dx+dy*dy<=.13*.13;})){
    z.burning=true;this.emit(z,'zombie-fire');
   }
   if(z.burning){if(this.clock>=z.hurtAt){this.emit(z,'zombie-hurt',{cause:'lava'});z.hurtAt=this.clock+.85;}z.burnTime+=dt;if(z.burnTime>=3){this.kill(z,'lava');continue;}}
   if(!z.burning&&!z.jumpTrial&&this.clock>=z.voiceAt){this.emit(z,'zombie-idle');z.voiceAt=this.clock+5+(index%3)*.7;}
   if(!w.goalReached&&z.x+ZOMBIE_HALF_WIDTH>target.left&&z.x-ZOMBIE_HALF_WIDTH<target.right&&z.y<target.top&&z.y+height>target.bottom){w.failed=true;w.failureReason='zombie';this.emit(z,'zombie-hit');return;}
  }
 }
}
