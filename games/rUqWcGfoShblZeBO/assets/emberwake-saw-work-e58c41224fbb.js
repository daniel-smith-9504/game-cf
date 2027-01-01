// One tooth drive for hulls and living targets. Geometry stays with the target.
// Only an accepted contact spends a bite. Sweeps may visit many empty candidates.
window.EmberwakeSaw=(()=>{
  'use strict';
  const {drive,saw}=EmberwakeImpactTuning;
  const wearFor=key=>EmberwakeDamage.material(key).sawWear;
  const sharp=w=>1-drive.wearLoss*w.wear;
  function advance(w,dt){w.delay=Math.max(0,(w.delay??0)-dt)}
  function load(w,speed,relative=0){
    return (Math.min(drive.maxLoad,drive.standing+speed*drive.speed)+Math.min(drive.relativeCap,relative*drive.relative))*sharp(w);
  }
  // The sprint cut advances by the surviving span on every swept substep.
  function feed(w,teeth,closing,across){
    const span=sharp(w)*teeth/w.teeth.length;
    return {span,force:Math.min(drive.sprintCap,closing*drive.sprint)*across*span};
  }
  function spend(w,boost,wear,plating=false){
    // Only the hull abrasion path applies the ship's melee reinforcement.
    w.setWear(w.wear+wear,!plating,plating);
    w.delay=drive.period/boost;
  }
  function plate(w,speed,boost,metal,shipBoss=false){
    if(w.delay>0)return false;
    spend(w,boost,wearFor(metal?'steel':'wood')*(.6+Math.min(1,speed/25)*.4)*
      (shipBoss?EmberwakeImpactTuning.shipWear.saw:1),true);
    return true;
  }
  // Contact modes preserve the calibrated resistance and tissue wound tags.
  // The exposed edge on a hide or joint feeds less deeply than a full cut.
  const edge=base=>(w,speed)=>base*(1-saw.edgeWearLoss*w.wear)+Math.min(saw.edgeSpeedCap,speed*saw.edgeSpeed);
  const soft=edge(saw.edgeMuscle),hard=edge(saw.edgeShell);
  const shell={force:hard,material:'shell'},muscle={force:soft,material:'muscle'};
  const deep={force:load,wear:saw.deepWear,blade:true},hide={force:soft,wear:saw.deepWear,blade:true};
  const scaled=durability=>({force:load,wear:1/(saw.scaledBites*durability)});
  function cut(w,c,from,to,speed,boost,response,wound,remote=false){
    if(w.wear>=1||w.delay>0)return false;
    c.cutter=w;c.speed=speed;c.tangent=to.clone().sub(from).normalize();
    if(response.blade)c.tool='saw';
    if(!wound(c,response.blade?'blade':'saw',response.force(w,speed),.17))return false;
    spend(w,boost,(response.wear??wearFor(response.material))*(remote||c.bioImpact?.authority==='room'?1:saw.tissueWear));
    return true;
  }
  // Grip contacts share a room clock across all teeth. Its six-tick limit
  // applies to the physical grip, independently of the local sweep cooldown.
  function grip(w,state,tick){
    if(w.wear>=1||tick<(state.nextBite??0))return 0;
    return Math.round(10+28*(1-w.wear)*w.size);
  }
  function spendGrip(w,state,tick,solo=false){
    state.nextBite=tick+6;
    w.setWear(w.wear+wearFor('muscle')*(solo?saw.tissueWear:1)+1e-12,true);
  }
  return {advance,load,feed,plate,cut,shell,muscle,deep,hide,scaled,grip,spendGrip};
})();
