'use strict';
const signatures=[
 ['剑雨归川','七道剑气贯穿前路',talents[0].绝学间隔秒],
 ['沧海潮生','双重刀浪震退近敌',talents[1].绝学间隔秒],
 ['贯日连星','锁定六名敌人，分别射出追星箭',talents[2].绝学间隔秒],
 ['金风玉露','八扇折返，恢复 3 点气血',talents[3].绝学间隔秒],
 ['高山流水','音波荡开周身群敌，恢复 4 点气血',talents[4].绝学间隔秒]
];
function hasSignature(o){return !!(o.route&&o.bosses&&o.rank>=5)}
function showForm(o){
 if(!hasSignature(o))return;
 const j=o.route,w=o.weapon,entry=signatures[w];
 if(j.formAt>o.t)return;
 const reach=attackReach(w,o.rank)+.8;
 let m=nearest(o,o,reach);if(!m)return;
 j.formAt=o.t+entry[2];j.formStart=o.t;
 const a=atan2(m.x-o.x,m.z-o.z),c=forms[w][4],d=42+o.rank*9;
 sound(w===4?'pluck':w===3?'fan':w===2?'loose':'cleave');
 if(w===0){
  for(let i=-3;i<=3;i++)shoot(o,a+i*.151,d*.74,c,18,.38,.89,false,o,reach);
  effect(o,'slice',o.x,o.z,2.78,c,.43,a,1)
 }else if(w===1){
  wave(o,o,5.76,d*1.51,c,9);effect(o,'slice',o.x,o.z,5.65,c,.43,a,-1);effect(o,'slice',o.x,o.z,3.41,c,.43,a,1)
 }else if(w===2){
  const token=++o.boltId;
  for(let i=0;i<6;i++){
   const e=nearest(o,o,reach,token);if(!e)break;
   e.lastBolt=token;shootArrow(o,atan2(e.x-o.x,e.z-o.z),d*1.64,c,reach)
  }
 }else if(w===3){
  for(let i=0;i<8;i++){
   let s=shoot(o,a+i*TAU/8,d*.63,c,9,.428,reach/9+1,false,o,reach);
   if(s)s.returning=true
  }
  o.hp=min(o.maxHp,o.hp+3);effect(o,'note',o.x,o.z,2.14,c,.57)
 }else{
  wave(o,o,6.25,d*1.17,c,6);effect(o,'note',o.x,o.z,6.25,c,.64);o.hp=min(o.maxHp,o.hp+4)
 }
}
function arrowInk(x,y,a,f){
 ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.scale(f,f);
 ctx.globalAlpha=.94;ctx.fillStyle='#593826';
 ctx.fillRect(-1.31,-.029,1.35,.058);
 spire(-.174,0,.389,0,.099,'#ffdf87',1);
 spire(-.158,.009,.264,0,.046,ivory,1);
 for(let s of [-1,1])spire(-1.09,.042*s,-.38,.088*s,.061,'#e42e12',1);
 spire(-.77,0,-1.84,0,.052,'#ffb232',.61);ctx.restore()
}
function fanInk(x,z,t,c){
 let [u,v,f]=project(x,.83,z);
 if(f<0)return;
 ctx.save();ctx.translate(u,v);ctx.rotate(t*11+x*.22);ctx.scale(f,f*.74);
 ctx.globalAlpha=.96;ctx.fillStyle='#fff7dd';ctx.strokeStyle='#145448';ctx.lineWidth=.043;
 ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,.64,-1.24,1.24);ctx.closePath();ctx.fill();ctx.stroke();
 for(let i=-4;i<=4;i++)spire(0,0,.6*cos(i*.286),.6*sin(i*.286),.019,jade,.93);
 ctx.restore();sweep(x,z,.83,.713,t*11+2.6,3.33,.23,c,.89,.26,41,true)
}
function schoolArt(o,f){
 let t=1-f.left/f.life,x=f.x-o.x,z=f.z-o.z;
 if(f.k==='note'){
  if(!low&&f.r>3)trailingSilk(x,z,f.r,t,f.color,67,20);
  for(let j=0;j<3;j++){
   let r=f.r*(1-(1-t)**2)*(.62+.186*j);
   strokeRing(x,z,r,.51,f.color,1-t,.054);strokeRing(x,z,r*.967,.51,ivory,1-t,.014)
  }
 }else{
  if(t<f.b*.039)return;
  const [u,v,k]=project(x,1,z),[a,b]=project(f.r-o.x,1,f.a-o.z);
  let len=Math.hypot(a-u,b-v)||1,dx=(b-v)/len,dy=(u-a)/len;
  for(let j=-1;j<=1;j++){
   let amp=k*(j*.26+.166*sin(19*t+2*j));
   ctx.beginPath();ctx.moveTo(u,v);
   ctx.bezierCurveTo(u+(a-u)*.35+dx*amp,v+(b-v)*.35+dy*amp,u+(a-u)*.65-dx*amp,v+(b-v)*.65-dy*amp,a,b);
   ctx.globalAlpha=1-t;ctx.strokeStyle='#802962';ctx.lineWidth=.108*k;ctx.stroke();
   ctx.strokeStyle=j?f.color:ivory;ctx.lineWidth=.049*k;ctx.stroke()
  }
  if(!low&&f.b===0)trailingSilk(f.r-o.x,f.a-o.z,1.08,t,f.color,87,10);
  gleam(a,b,k*.47,1-t)
 }
}
function gearScreen(){
 preview.weapon=selection;
 const choices=forms.map((a,i)=>'<button data-do="look'+i+'" class="typePick '+(i===selection?'chosen':'')+'">'+art(i)+'<b>'+a[0]+'</b></button>').join('');
 menu('gear','初始武学','<p class="sub">五门择一　·　途中换修保留层数</p><div class="typeList">'+choices+'</div><div class="gearRow choiceCopy"><h2>'+forms[selection][1]+(selection===prefs.weapon?' · 已选':'')+'</h2><p>'+forms[selection][2]+' · 普攻 '+attackReach(selection,1)+' 丈</p>'+info(selection)+'</div><p class="sub">五层绝学　'+signatures[selection][0]+'</p>'+actions(btn('home','返回'),btn('equip','选定武学',true)),'','home')
}
function convertSchools(p){
 if(p.armoryVersion!==2){
  const convert=k=>legacySchool[k]===undefined?0:legacySchool[k];
  p.weapon=convert(p.weapon);
  if(p.rest&&p.rest.hero)p.rest.hero.weapon=convert(p.rest.hero.weapon);
  p.armoryVersion=2
 }
 if(!Number.isInteger(p.weapon)||!forms[p.weapon])p.weapon=0;
}

