'use strict';
// All feedback uses combat ticks so pause and choice screens freeze its timing.
function vitalEvent(kind,amount,source='',atX=P.x){
 const previous=run.vital;
 if(previous?.tick===tick&&previous.kind===kind){
  amount+=previous.amount;
  if(kind==='heal'&&previous.source!==source)source=previous.source+' · '+source
 }
 const lane=atX<120?0:atX>240?2:1;
 run.vital={kind,amount,tick,lane,source,x:P.x,y:P.y};
 if(kind==='loss'){
  tone(104,39,.27,'triangle');
  if(life===1)tone(385,174,.54,'sine')
 }else if(kind==='block')tone(1100,480,.24,'triangle');
 else tone(520,1030,.18)
}
function heart(x,y,k,color){
 c.save();c.translate(x,y);c.scale(k,k);
 c.beginPath();c.moveTo(0,9);c.bezierCurveTo(-18,-3,-6,-14,0,-6);
 c.bezierCurveTo(6,-14,18,-3,0,9);
 c.fillStyle=color;c.fill();c.lineWidth=1.2;c.strokeStyle='#ffcf9a';c.stroke();
 oval(-4,-4,2,1.4,'#ffebe3');c.restore()
}
function lifeHud(time){
 const v=run.vital,age=v?(tick-v.tick)/120:99,low=life===1;
 const pulse=low&&mode==='run'?.5+.5*sin(time*6):0;
 const loss=age<.65&&v.kind==='loss';
 const restore=age<.8&&v.kind==='heal';
 c.save();
 if(loss&&level&&age<.19)c.translate(3*sin(age*93)*(1-age/.19),0);
 seal(6,4,131,37,low?'#521926':'#201b22',low?'#ff7d63':'#bc965f',9);
 heart(22,22,1.08+pulse*.16,restore?'#24c193':'#f7444b');
 const status=age<1.15?(v.kind==='loss'?'受击 −'+v.amount:v.kind==='block'?'护盾抵挡':'回血 +'+v.amount):low?'仅剩一格':'生命';
 txt(status,39,19,11.5,restore||age<1.15&&v.kind==='block'?mint:low||loss?'#ffad96':paper,'left');
 txt(life+'/3',126,19,14,white,'right');
 for(let j=0;j<3;j++){
  const x=39+30*j;
  rect(x,24,27,11,'#070f18',3);
  if(j<life){
   c.shadowColor=low?'#ff3d23':'transparent';c.shadowBlur=low?4+10*pulse:0;
   rect(x,24,27,11,restore&&j>=life-v.amount?'#1ab995':'#ee3846',3);
   c.shadowBlur=0;rect(x+1,25,25,3,restore?'#99ffe1':'#ff9683',2)
  }else{
   if(loss&&j<life+v.amount)rect(x,24,27*max(0,1-age/.65),11,'#ffc570',2);
   line('#a98170',1.4,[x+11,32],[x+15,27])
  }
 }
 c.restore();
 txt(clockText(time),173,29,18,white,'center','monospace')
}
function damageEdge(){
 if(mode!=='run')return;
 const v=run.vital,age=v?(tick-v.tick)/120:99;
 const flash=age<.48&&v.kind==='loss'?1-age/.48:0;
 if(!flash&&life!==1)return;
 c.save();
 for(let side of [0,1]){
  const selected=flash&&(v.lane===1||v.lane===side*2);
  const width=selected?26+32*flash:19;
  const x=side*360,dx=side?-width:width;
  const g=c.createLinearGradient(x,0,x+dx,0);
  g.addColorStop(0,'#ff221c');g.addColorStop(1,'#ff221c00');
  c.globalAlpha=selected?.76*flash+.16:life===1?.42+.13*sin(tick*.05):.12;
  rect(side?360-width:0,45,width,567,g)
 }
 c.restore()
}
function playerFeedback(){
 if(mode!=='run')return;
 const v=run.vital,age=v?(tick-v.tick)/120:99;
 c.save();
 if(P.safe>0){
  const angle=-PI/2+2*PI*min(1,P.safe/1.4);
  for(const [w,col] of [[5,'#082136'],[3,'#b8eaff']]){
   c.beginPath();c.arc(P.x,P.y+2,26,-PI/2,angle);c.strokeStyle=col;c.lineWidth=w;c.stroke()
  }
 }
 const duration=v?.kind==='heal'?1.45:1;
 if(age<duration){
  const loss=v.kind==='loss',block=v.kind==='block',accent=loss?'#ff6b53':block?'#78d7ff':mint;
  if(age<.32){
   c.globalAlpha=1-age/.32;
   oval(v.x,v.y,20+age*90,20+age*90,null,accent,4);
   if(loss)oval(P.x,P.y,22,23,'#ff341f66');
  }
  c.globalAlpha=min(1,(duration-age)*4);
  const msg=loss?['左侧','中路','右侧'][v.lane]+' −'+v.amount:block?'抵挡':v.source+' +'+v.amount;
  const size=loss||block?14:13;
  c.font='bold '+size+'px system-ui';
  const w=max(62,Math.ceil(c.measureText(msg).width)+20);
  const x=clamp(v.x,10+w/2,350-w/2),y=v.y-52-age*26;
  seal(x-w/2,y-13,w,23,loss?'#5d121a':'#083339',accent,8);
  txt(msg,x,y+4,size,loss||block?white:mint);
 }
 c.restore()
}
