'use strict';
// One local plume per element, shared by all its swords. Only active on the high preset.
let plumes={};
function swordFlow(){
 if(level!==2)return;
 const FX=GuofengFX,h=1/30;
 if(learned(1)){
  const flame=plumes.fire??=new FX.Flame(70,155,437);
  for(let j=-2;j<=2;j++)flame.feed(.5+j*.055,.82+.03*cos(tick*.08+j),.075,h*(j?7:14),.22*sin(tick*.06+j));
  flame.step(h)
 }
 if(run.slots.includes(3)){
  const flow=plumes.flow??=new InkFlow.Flow(176,70);
  const mist=plumes.mist??=new FX.Tracers(176,70,260,226);
  const sheet=plumes.water??=FX.buffer(176,70),g=sheet.getContext('2d');
  for(const d of [-1,1]){
   FX.guide(flow,u=>({x:10+158*u,y:35+d*18*sin(PI*u)+5*sin(6*u+tick*.03)}),11,195,h,14);
   flow.push(91,35+d*17,12,0,0,d*475*h)
  }
  flow.step(h);g.clearRect(0,0,176,70);
  mist.draw(g,flow,h,(_,r)=>({x:35*r(),y:18+34*r()}),1.05,['#75fff9','#5fbaff']);
  g.globalCompositeOperation='destination-in';
  const fade=g.createLinearGradient(0,0,176,0);
  fade.addColorStop(0,'transparent');fade.addColorStop(.38,'white');fade.addColorStop(1,'white');
  g.fillStyle=fade;g.fillRect(0,0,176,70);g.globalCompositeOperation='source-over'
 }
}
function swordWake(b,scale){
 const a=Math.atan2(b.vy,b.vx),id=b.element;
 c.save();c.translate(b.x,b.y);c.rotate(a);c.scale(scale,scale);
 if(level===2){
  c.globalCompositeOperation='lighter';c.globalAlpha=.78;
  if(id===4&&plumes.fire){
   c.save();c.rotate(-PI/2);plumes.fire.draw(c,-17,-82,34,93);c.restore()
  }
  if(id===3&&plumes.water){
   for(let j=0;j<22;j++){
    let h=36-29*(j/22)**2;
    c.drawImage(plumes.water,j*8,0,8,70,-86+4*j,-h/2,4.2,h)
   }
  }
 }
 if(level){
  const ink=id===4?'#ffb341':'#7dfcff';
  for(let d of [-1,1]){
   c.strokeStyle=ink;c.lineWidth=1;c.beginPath();c.moveTo(-6,d*2);
   c.bezierCurveTo(-28,d*14,-39,d*10*sin(tick*.09),-64,4*d);c.stroke()
  }
 }
 c.restore();drawSword(b.x,b.y,a,scale*1.6,id)
}
