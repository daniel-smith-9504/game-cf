
const STEVE_MAX_HEALTH=100;
function freshSteveHealth(){return{hp:STEVE_MAX_HEALTH,maxHP:STEVE_MAX_HEALTH,contact:null,hurtCooldown:0,hurtTime:0,hurtFlash:0,dead:false};}
function steveIntersectsCell(world,x,y){
 const b=steveBounds(world);
 return x+1>b.left&&x<b.right&&y+1>b.bottom&&y<b.top;
}
function steveLiquidContact(world){
 const b=steveBounds(world);let poison=false;
 for(const p of world.fluidEngine.particles){
  if(p.kind===0)continue;
  const x=Math.max(b.left,Math.min(b.right,p.x)),y=Math.max(b.bottom,Math.min(b.top,p.y));
  if((p.x-x)**2+(p.y-y)**2>.13**2||world.get(Math.floor(x),Math.floor(y)))continue;
  if(p.kind===1)return'lava';poison=true;
 }
 return poison?'poison':null;
}
function updateSteveHealth(world,dt){
 const state=world.steveHealth;if(world.failed||state.dead)return;
 const contact=steveLiquidContact(world),previous=state.contact;state.contact=contact;
 if(!contact)return;
 const b=steveBounds(world),event=type=>world.events.push({type,x:b.x,y:b.bottom+1,cause:contact,hp:state.hp});
 if(contact!==previous)event('steve-danger');
 state.hp=0;state.hurtTime+=dt;state.hurtFlash=.45;state.dead=true;world.failed=true;world.failureReason=contact;
 event('steve-hurt');event('steve-death');
}
