
function bathPoseTarget(world){
 const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
 const smooth=(min,max,value)=>{
  const t=clamp((value-min)/(max-min),0,1);
  return t*t*(3-2*t);
 };
 const g=world.goal||{x:21,y:2,width:8,height:4};
 let water=0;
 for(const p of world.fluidEngine.particles){
  if(p.kind===0&&p.x>=g.x&&p.x<g.x+g.width&&p.y>=g.y&&p.y<g.y+g.height)water+=1/FLUID_PPC;
 }
 const depth=Math.min(g.height,water/g.width);
 const floating=smooth(.75,1.6,depth);
 return{x:g.x+g.width*.52,y:clamp(g.y+Math.max(.67,depth-.65),g.y+.67,g.y+g.height-1.6),depth,floating,wet:smooth(.025,.25,depth),state:world.failed||world.steveHealth?.contact?'worried':world.goalReached?'happy':water>.2?'bathing':'waiting'};
}

function stevePoseTarget(world,time=0){
 const target=bathPoseTarget(world);
 const bath=world.goal||{y:2,height:4};
 target.y=Math.min(target.y+Math.sin(time*2)*.035*target.floating,bath.y+bath.height-2.8);
 return target;
}
