'use strict';
// Resident meshes for chapter landmarks and two additional lord silhouettes.
function routeProp(kind){
 const m=new Model(true),wood='#61241c',steel='#293743',blue='#387f9c',flame='#ff7023';
 function tower(y,r,n=8){
  m.lathe([[y,.1],[y+.06,r],[y+.115,r],[y+.43,r*.34],[y+.68,r*.19]],n,j=>j===2?gold:steel);
  for(let i=0;i<n;i++)m.arc(polar(.11,i*TAU/n,y+.59),polar(r*.76,i*TAU/n,y),polar(r*1.22,i*TAU/n,y+.24),.037,.024,'#f5bc5e')
 }
 function lantern(x,y,z,r,c){
  m.tube([x,y-r*2,z],[x,y+r*2,z],.03,.03,gold);
  m.lathe([[y-r*1.34,.45*r,x,z],[y-r,.75*r,x,z],[y,r,x,z],[y+r,.75*r,x,z],[y+1.33*r,.45*r,x,z]],12,j=>j===1||j===4?gold:c);
  m.tube([x,y-1.53*r,z],[x,y-2.31*r,z],.028,.076,red)
 }
 if(kind<=1){
  m.lathe([[0,.5],[.145,.56],[.27,.415],[.34,.421],[.41,.131]],8,j=>j===3?gold:steel);
  m.tube([0,.31,0],[0,1.16,0],.102,.067,wood);
  lantern(0,1.39,0,.291,kind===0?'#d33615':'#ffec7d');tower(1.77,.51,6)
 }else if(kind===2){
  m.lathe([[0,.81],[.11,.86],[.26,.536],[.72,.76],[.78,.766]],10,j=>j===1||j===4?gold:steel);
  for(let i=0;i<14;i++)m.tube(polar(.46,i*2.4,.71),polar(.21,i*2.4,1.275+.437*sin(i*3.158)),.19,0,i%2?'#fff168':flame)
 }else if(kind===3){
  for(let s of [-1,1]){
   let x=1.472*s;
   m.tube([x,.015,0],[x,2.991,0],.136,.135,wood);
   for(let y of [.038,.151,2.194,2.687])m.tube([x,y,0],[x,y+.105,0],.182,.186,gold);
   lantern(s*.987,1.971,0,.225,flame);
   m.arc([0,2.979,0],[s*1.86,2.977,0],[s*2.521,3.51,0],.23,.059,steel);
   m.arc([0,2.74,0],[s*1.938,2.717,0],[s*2.515,3.434,0],.067,.041,gold)
  }
  m.tube([-1.926,2.424,0],[1.926,2.424,0],.098,.098,red);
  m.ball(0,2.59,.15,.34,.442,.084,wood);m.ball(0,2.59,.21,.19,.234,.071,gold)
 }else if(kind===4){
  for(let i=0;i<10;i++){
   const a=i*2.4,h=1.12+hash(i,31,20)*2.1,d=i*.085;
   m.tube(polar(d,a),polar(1.42*d,a,h),.368,0,i%2?blue:'#c3faff',6);
   m.tube(polar(d*.94,a,.118),polar(1.42*d,a,h+.034),.131,0,'#f1ffff',4)
  }
 }else if(kind===5){
  m.lathe([[0,1.24],[.179,1.26],[.31,1.023]],8,steel);
  for(let j=0;j<3;j++){
   let y=.27+j,r=1.058-j*.156;
   m.lathe([[y,r*.83],[y+.22,r*.77],[y+.618,r*.75],[y+.8,r*.74]],8,t=>t===2?'#ffb03b':wood);
   for(let i=0;i<16;i++)m.tube(polar(.79*r,i*TAU/16,y),polar(.79*r,i*TAU/16,y+.802),.053,.051,ink);
   tower(y+.682,r*1.22);
   for(let k=0;k<8;k++){
    const a=k*TAU/8,b=a+TAU/8;
    for(let h of [.263,.585,.723])m.tube(polar(r*.8,a,y+h),polar(r*.8,b,y+h),.026,.026,h>.6?gold:'#792414',4);
    const t=polar(r*1.46,a,y+.875);
    m.tube(t,plus(t,[0,-.247,0]),.014,.014,'#c2924b',4);
    m.ball(...plus(t,[0,-.231,0]),.053,.082,.053,'#ffbe55')
   }
  }
  m.tube([0,3.57,0],[0,4.08,0],.07,0,gold)
 }else if(kind===6){
  for(let i=0;i<3;i++){
   let x=(i-1)*.756;
   m.tube([x,0,0],[x,1.48-i*.37,0],.047,.043,wood);lantern(x,1.34-.37*i,0,.18,flame)
  }
 }else{
  // Loaded pine boughs with individual drooping needles and curved snow caps.
  m.arc([0,0,0],[-.165,1.508,.018],[.112,3.42,0],.153,.04,'#3c3034',7,8);
  for(let i=0;i<28;i++){
   const frac=i/28,a=i*2.39996,h=.44+frac*2.82;
   const span=(1.49-frac*.99)*(.79+.27*hash(i,17,2));
   const root=[0,h+.373,0],tip=polar(span,a,h);
   m.arc(root,polar(span*.61,a,h+.216),tip,.059,.013,wood,4,5);
   for(let l=0;l<2;l++){
    const center=polar(span*(.544+l*.36),a,h+.134-l*.084);
    const w=.47-.17*frac;
    m.ball(...center,w,.18,w*.864,'#0a3942');
    m.surface(9,4,(u,v)=>{
     const phi=u*TAU,L=w*(1-.94*v*v)*(1+.155*sin(3*phi+i));
     return plus(center,polar(L,phi,.082+.26*v+.054*cos(phi*3+i)*(1-v)))
    },j=>j<2?'#9fbed5':j===4?'#fffefd':'#e1f2ff');
    for(let t=0;t<7;t++){
     const phi=a+(t-3)*.74,origin=plus(center,polar(.82*w,phi,.042));
     m.tri(origin,plus(origin,polar(.112,phi+.95,.03)),plus(origin,polar(.26,phi,-.11-.127*hash(i,l,t))),t%2?'#215567':'#0e3948')
    }
   }
  }
 }
 return m.end()
}
function drawLandmarks(o,placeModel){
 const j=o.route;
 if(j.phase!=='field')return;
 if(j.id>=4){
  let p=goal(o);
  if(p&&j.id!==5&&dist(p,o)<18)placeModel(j.id===4?8:9,p.x-o.x,p.z-o.z,j.id===4?Math.PI*.5:o.t,1,1);
  return
 }
 for(let p of j.marks){
   if(p.locked||j.id===2&&j.progress>=missionLimit(j))continue;
  let x=p.x-o.x,z=p.z-o.z;
  if(abs(x)<17&&abs(z)<13)placeModel(j.id===2?2:p.done?1:0,x,z,0,1,1)
 }
}
function paintRoad(o){
 const j=o.route,fs=clamp(H*.025,11,27);
 if(j.phase==='field')for(let m of o.mobs)if(m.captain&&m.hp>0){
  const x=m.x-o.x,z=m.z-o.z;
  if(abs(x)>13||abs(z)>9)continue;
  strokeRing(x,z,1.06,.064,amber,.86,.092);
  const [u,v]=project(x,2.58,z);
  if(v>H*.22&&v<H*.86)label(u,v,'先锋',gold,fs*.9,true)
 }
 if(j.phase==='field'&&j.id>=4)painterTrial(o,j,fs);
 else if(j.phase==='field'){
  const target=goal(o);
  for(let p of j.marks){
   if(p.locked||j.id===2&&j.progress>=missionLimit(j))continue;
   let x=p.x-o.x,z=p.z-o.z;if(abs(x)>15||abs(z)>11)continue;
   let r=j.id===1?2.28:4.5,near=dist(p,o)<r;
   strokeRing(x,z,r,.072,soot,.67,.115);
   strokeRing(x,z,r,.088,p.done?'#96ffea':near?'#ffcf39':'#ffec97',1,.067);
   let ratio=j.id===2?j.progress/j.total:p.done?1:(p.charge||0)/stages.丹枫古道.每盏灯停留秒;
   if(ratio)strokeRing(x,z,r-.157,.089,'#fff8b2',1,.157,Math.PI,ratio*TAU);
   let [u,v,f]=project(x,j.id===2?1.39:1.418,z);
   wash(u,v,(.71+.115*sin(o.t*6))*f,p.done?'#fff376':'#ff9f24',.84);
   if(!glDraw){ctx.globalAlpha=1;label(u,v,j.id===2?'火':'灯',gold,fs*1.7,true)}
  }
  for(let m of j.guards)if(m.elite&&m.hp>0){
   let x=m.x-o.x,z=m.z-o.z;strokeRing(x,z,1.198,.075,amber,.89,.074);
   let [u,v]=project(x,2.59,z);
   ctx.globalAlpha=1;label(u,v,m.k===2?'掌灯':'镇山',gold,fs,true)
  }
  if(target){
   let [x,y]=project(target.x-o.x,0,target.z-o.z);
   if(x<.08*W||x>.92*W||y<.22*H||y>.8*H||abs(target.z-o.z)>11)directionPin(o,target,j.id===1?'引魂灯':j.id===2?'关火':'守将',fs);
   else if(j.id!==3){
    let [u,v]=project(target.x-o.x,j.id===2?2:2.57,target.z-o.z);
    ctx.globalAlpha=1;
    label(u,clamp(v,.249*H,.76*H),j.id===1?(target.charge?'燃灯 '+Math.ceil(stages.丹枫古道.每盏灯停留秒-target.charge)+' 息':'引魂灯'):'关火',gold,fs,true)
   }
  }
 }else if(j.phase==='duel'){
  let m=j.boss,x=m.x-o.x,z=m.z-o.z;
  let [bx,by]=project(x,1.36,z);
  if(bx<.065*W||bx>.935*W||by<.112*H||by>.822*H||abs(z)>10)directionPin(o,m,'首领',fs);
  strokeRing(j.anchor.x-o.x,j.anchor.z-o.z,8.3,.066,'#fed88c',.73,.054);
  if(j.shield>0)strokeRing(x,z,2.03,.46,'#ffda82',1,.09);
  patternArt(o,j,fs)
 }
 ctx.globalAlpha=1
}
function directionPin(o,p,name,fs){
 const a=atan2((p.z-o.z)*.81,p.x-o.x),ux=cos(a),uy=sin(a);
 const d=min(.37*W/max(.001,abs(ux)),.227*H/max(.001,abs(uy)));
 const x=W*.5+ux*d,y=H*.5+uy*d;
 ctx.globalAlpha=1;
 label(x,y,name+' '+Math.ceil(dist(o,p))+'丈',gold,fs,true);
 spire(x+ux*fs*3.4,y+uy*fs*1.39,ux*fs*.99,uy*fs*.99,fs*.49,'#b91d09',1)
}

function furtherProp(k,lite=false){
 const m=new Model(k!==13||lite),wood='#74462a';
 if(k===8){
  for(let i=-4;i<=4;i++){
   m.tube([i*.215,.154,-1.447],[i*.215,.154,1.447],.122,.122,i%2?wood:'#9b6b36',7);
   m.ball(i*.215,.154,1.47,.116,.109,.083,gold,6)
  }
  for(let s of [-1,1])m.tube([-.994,.29,s*.924],[.994,.29,s*.924],.068,.068,wood);
  m.tube([0,.27,-.69],[0,1.792,-.69],.043,.033,ink);
  m.ball(0,1.45,-.69,.187,.278,.187,red)
 }else if(k===9){
  m.lathe([[.12,0],[.64,.327],[1.31,0]],6,j=>j===1?'#d24aff':'#f6c7ff');
  for(let j=0;j<21;j++){
   let p=t=>[sin(t)*.63,cos(t)*.63+.659,0];m.tube(p(j*.30),p((j+1)*.30),.03,.03,gold,5)
  }
 }else if(k===10){
  for(let i=0;i<6;i++){
   let h=2.49+hash(i,33,54)*1.92,r=polar(.646,i*2.4),q=polar(.913,i*2.4,h);
   m.tube(r,q,.081,.043,'#165e3d');
   for(let j=1;j<=6;j++){
    let p=plus(r,mul(sub(q,r),j/7));
    m.tube(p,plus(p,[0,.046,0]),.087,.089,'#8fa14b',5);
    if(j<3)continue;
    let tip=plus(p,polar(1.053,i*4+j,.334));m.tube(p,tip,.019,.008,ink,3);
    for(let l=0;l<9;l++){
     let a=i*4+j+cos(l*2),b=plus(p,mul(sub(tip,p),l/10));
     m.tri(b,plus(b,polar(.517,a,-.112+.239*sin(l))),plus(b,polar(.22,a+.51,.089)),l%2?'#268950':'#105239')
    }
   }
  }
 }else if(k===11){
  for(let j=0;j<6;j++){
   let r=1.124-.126*j;
   m.lathe([[j*.394,r],[.127+j*.394,r+.098],[.429+j*.394,r-.082]],9,v=>v===1?'#b15a30':'#db9253')
  }
  m.tube([0,2.26,0],[0,3.48,0],.043,.022,wood);
  m.surface(19,6,(u,v)=>[u*1.39,2.729+v*.652+u*.118+.087*sin(4.33*u)+.146*u*u*cos(3.17*v),.193*sin(u*6)+.042*sin(v*7)],(j,i)=>j===1||j===6?'#edab4d':i%6===1?'#9d2214':'#d63615',false);
  for(let j=0;j<15;j++){
   let a=j*2.399,r=.51+.67*hash(j,19,59),h=.39*(1+floor(hash(j,2,47)*4));
   m.arc(polar(r,a,h),polar(r+.11,a+.11,h+.092),polar(r+.17,a+.17,h-.023),.047,.006,j%2?gold:'#db7535',4,5)
  }
 }else if(k===12){
  m.arc([0,0,0],[.731,1.483,0],[.015,2.371,0],.216,.091,wood);
  for(let j=0;j<15;j++){
   let q=polar(.614+.86*sin(j*.285),j*2.4,1.823+j*.093);
   m.tube([.31,1.6,0],q,.068,.036,wood,5);
   m.ball(...q,.53,.194,.382,j%2?'#a44162':'#d57f96');
   for(let i=0;i<18;i++){
    let u=plus(q,polar(.72*sqrt(hash(j,i,27)),i*2.39,.06+.226*hash(i,j,23)));
    m.tube(q,u,.029,.012,wood,4);
    for(let k=0;k<5;k++){
     const a=k*1.2566+i,clr=['#fff3eb','#ffcee0','#fa9fbb','#e6769c'][(i+k+j)%4];
     m.quad(u,plus(u,polar(.13,a-.72,.053)),plus(u,polar(.208,a,.105+.047*sin(i))),plus(u,polar(.13,a+.72,.042)),clr)
    }
   }
  }
 }else{
  // A cliff pine with a bent leader, exposed roots and fans of needles.
  for(let j=0;j<5;j++)crag(m,j*.38-.73,cos(j*2)*.46,.56+.1*sin(3*j),1.91+1.37*sin(j),j*8+3);
  const fork=[.06,3.14,-.09],bend=[.61,3.66,.02];
  for(let j=0;j<5;j++)m.arc(fork,polar(.61,j*1.26,2.91),polar(.82,j*1.26,1.63),.114,.009,'#35272a',5,6);
  m.arc([.18,2.31,.2],[-.41,3.36,-.23],bend,.218,.109,'#392c27',9,8);
  m.arc(bend,[1.28,3.84,.17],[1.08,4.42,.13],.112,.032,wood,7,6);
  for(let j=0;j<11;j++){
   const a=j*2.399,tip=plus(j<5?fork:bend,polar(1.48-.098*j,a,.28+.056*j));
   m.arc(j<5?fork:bend,plus(tip,[-.28,-.37,.08]),tip,.074,.023,'#32232b',6,6);
   for(let n=0;n<(lite?2:4);n++){
    const base=plus(tip,polar(.35,a+1.57*n,.056*n)),r=.36+hash(n,j,9)*.22;
    m.tube(plus(tip,[0,-.085,0]),base,.031,.012,wood,4);
    m.surface(lite?7:11,4,(u,v)=>{
     const b=u*TAU,w=r*sin(3.141*v)*(.86+.14*cos(4*b+j));
     return plus(base,[w*sin(b),.22*v+.07*sin(b*3)*w,w*.71*cos(b)])
    },i=>['#122e38','#113e3a','#1c5445','#35785e'][i-1]);
    for(let i=0;i<(lite?9:26);i++){
     const b=i*2.4,rho=sqrt(hash(i,j,n)),p=plus(base,polar(r*rho,b,.222-.12*rho));
     const col=['#0d3739','#1b5848','#337351','#789455'][Math.min(3,floor(hash(j,n,i+13)*3.3))];
     for(let k=-1;k<=1;k++){
      const t=b+k*.51;
      m.tri(plus(p,polar(.04,t-1.57)),plus(p,polar(.04,t+1.57)),plus(p,polar(.18+.086*cos(i),t,.147+.088*sin(i+n))),col)
     }
    }
   }
  }
 }
 return m.end()
}

// Coordinates are projected from the exact hazard records sampled by moveLord.
const lordInk=['#ff762e','#37c891','#70e7ff','#ffbe5c','#37ebc2','#ff8c35','#f887f2','#ffd755'];
function line3(x,z,X,Z,y,c,width,opacity){
 const [u,v]=project(x,y,z),[a,b]=project(X,y,Z);
 ctx.globalAlpha=clamp(opacity,0,1);ctx.lineWidth=width;ctx.strokeStyle=c;
 ctx.beginPath();ctx.moveTo(u,v);ctx.lineTo(a,b);ctx.stroke()
}
function sweepLine(h,o,fs,t,live,color){
 let start=h.form==='rush'?h.dist:0;
 const dx=sin(h.a),dz=cos(h.a),x=h.x-o.x,z=h.z-o.z,r=h.r;
 const X=x+dx*start,Z=z+dz*start;
 const endX=x+dx*h.d,endZ=z+dz*h.d;
 ctx.beginPath();
 for(let i=0;i<4;i++){
  let side=i===0||i===3?-r:r;
  const p=project((i<2?X:endX)+side*dz,.047,(i<2?Z:endZ)-side*dx);
  ctx.lineTo(p[0],p[1])
 }
 ctx.closePath();ctx.globalAlpha=live?.22+.179*t:.102;
 ctx.fillStyle=color;ctx.fill();
 ctx.strokeStyle=soot;ctx.globalAlpha=live?.86:.6;ctx.lineWidth=fs*.23;ctx.stroke();
 ctx.strokeStyle=color;ctx.lineWidth=fs*.125;
 if(!live)ctx.setLineDash([fs*.55,fs*.36]);ctx.stroke();if(!live)ctx.setLineDash([]);
 if(h.form==='rush'){
  const distance=h.d-start;
  for(let d=.24;d<distance-.4;d+=1.27){
   let a=X+dx*d,b=Z+dz*d;
   for(let s=-1;s<2;s+=2)line3(a+dz*s*r*.39,b-dx*s*r*.39,a+dx*.34,b+dz*.34,.066,ivory,fs*.089,.38+.54*t)
  }
  if(start>0){
   line3(x,z,X,Z,.06,soot,fs*.76,.36);
   line3(x,z,X,Z,.09,lordInk[o.route.id],fs*.148,.96)
  }
 }else{
  const step=live?t:0;
  line3(X,Z,endX,endZ,.071,ivory,fs*.081,.36+step*.58);
  if(live)for(let s=-1;s<2;s+=2){
   const side=(1-step)*r*s;
   line3(X+dz*side,Z-dx*side,endX+dz*side,endZ-dx*side,.06,ivory,fs*.061,.88)
  }
 }
}
function patternArt(o,j,fs){
 const m=j.boss,x=m.x-o.x,z=m.z-o.z,k=lordInk[j.id];
 if(j.open>0){
  const t=min(1,j.open/.31);
  for(let i=0;i<3;i++){
   const a=o.t*2.9+TAU*i/3;
   strokeRing(x,z,1.64,.093,'#062734',t,.167,a,1.74);
   strokeRing(x,z,1.64,.094,'#70ffdf',t,.081,a,1.74)
  }
  const [u,v]=project(x,1.92,z);
  if(v>H*.237&&v<H*.84&&abs(u-W*.5)>H*.13){ctx.globalAlpha=t;label(u,v,'破绽',jadeBright,fs,true)}
 }
 if(j.id===1||j.id===6){
  for(let add of o.mobs)if(add.minion&&add.hp>0){
   if(j.id===1){
    let ax=add.x-o.x,az=add.z-o.z;
    line3(x,z,ax,az,1,soot,fs*.243,.54);
    line3(x,z,ax,az,1,jadeBright,fs*.108,.89);
    const f=(o.t*1.35+add.phase)%1;
    const p=project(ax+(x-ax)*f,1,az+(z-az)*f);gleam(p[0],p[1],fs*.87,.8)
   }else{
    const [u,v]=project(x,2.67,z);ctx.globalAlpha=.98;label(u,v,'真身','#ffdd82',fs*.91,true);break
   }
  }
 }
 if(!j.used)return;
 if(!j.release){
  const focus=clamp(j.elapsed/j.warning,0,1);
  windVane(o,m,x,z,1.61+focus*.81,k,focus);
  if(!low){
   const d=1.44+.32*focus;
   for(let n=0;n<3;n++){
    const a=n*TAU/3+focus*2.7;
    sweep(x,z,.12+.69*focus,d,a,1.33,.189,k,focus*.8,.46,32+n,true)
   }
  }
 }
 const wind=clamp(j.elapsed/j.warning,0,1);
 let earliest=Infinity;
 for(let i=0;i<j.used;i++)if(!j.hazards[i].done)earliest=min(earliest,j.hazards[i].lag);
 if(j.rush){
  const h=j.hazards[0];
  const dx=sin(h.a),dz=cos(h.a),l=min(3.27,h.dist);
  for(let s=-1;s<=1;s+=2)for(let i=0;i<4;i++){
   let a=s*(.53+i*.13),x0=x+dz*a,z0=z-dx*a;
   line3(x0,z0,x0-dx*l*(1-.162*i),z0-dz*l*(1-.162*i),.29+i*.155,i%2?ivory:k,fs*(.19-i*.029),.85)
  }
 }
 if(!j.release){
  const [u,v,f]=project(x,1.951,z);
  wash(u,v,f*(.71+wind),k,.27+.4*wind);
  for(let n=0;n<7;n++){
   const a=n*TAU/7+wind*3.81,rad=(1.82-1.68*wind)*f;
   spire(u+rad*sin(a),v+rad*cos(a)*.59,-.39*f*sin(a),-.21*f*cos(a),.033*f,ivory,.48+.5*wind)
  }
 }
 for(let i=0;i<j.used;i++){
  const h=j.hazards[i],X=h.x-o.x,Z=h.z-o.z,safe=h.form==='safe';
  if(h.done)continue;
  const live=h.lag===earliest;
  const v=clamp((j.elapsed-h.begin)/(h.end-h.begin),0,1);
  const c=safe?'#ffe64d':live?'#ff2444':'#ff9645';
  if(h.form==='ring'){
   strokeRing(X,Z,h.r,.067,'#ec6a28',.81,.063);
   if(h.dist){
    strokeRing(X,Z,h.dist,.068,soot,.86,.48);
    strokeRing(X,Z,h.dist,.076,'#ff4423',1,.369);
    strokeRing(X,Z,h.dist+.179,.08,ivory,1,.047);
    for(let l=0;l<5;l++){
     let angle=l*TAU/5+o.t*1.32;
     strokeRing(X,Z,h.dist-.32,.071,soot,.74,.082,angle,.97);
     strokeRing(X,Z,h.dist+.245,.07,ivory,.83,.045,angle+.23,.74);
     for(let n=0;n<4;n++){
      const t=angle+n*.19,[u,v,f]=project(X+sin(t)*h.dist,.17+.237*sin(n),Z+cos(t)*h.dist);
      spire(u,v,sin(t)*f*.267,-.168*f,f*.039,n%2?ivory:soot,.88)
     }
    }
   }
  }else if(h.form==='lane'||h.form==='rush'){
   sweepLine(h,o,fs,v,live,c)
  }else{
   const r=h.r;
   ctx.beginPath();
   for(let l=0;l<48;l++){
    const a=l*TAU/48,p=project(X+r*sin(a),.078,Z+r*cos(a));ctx.lineTo(p[0],p[1])
   }
   ctx.closePath();ctx.globalAlpha=live?.17+.181*v:.098;ctx.fillStyle=c;ctx.fill();
   ctx.globalAlpha=1;ctx.strokeStyle=soot;ctx.lineWidth=fs*.24;ctx.stroke();
   ctx.strokeStyle=c;ctx.lineWidth=fs*.14;
   if(!live)ctx.setLineDash([fs*.55,fs*.36]);ctx.stroke();if(!live)ctx.setLineDash([]);
   strokeRing(X,Z,r*(.094+.906*v),.086,ivory,live?.9:.5,.035);
   if(safe){const [u,y]=project(X,.97,Z);ctx.globalAlpha=1;label(u,y,'入阵',gold,fs,true)}
   else if(j.id===1||j.id===5){
    for(let n=0;n<6;n++){
     const a=n*TAU/6+o.t*.72,[u,y,f]=project(X+sin(a)*r*.81,.123,Z+cos(a)*r*.81);
     spire(u,y,-sin(a)*f*.42,-cos(a)*f*.24,f*.058,c,.9)
    }
   }
  }
 }
}
const jadeBright='#7effe1';
function ripplingStep(o,f,x,z,q,b){
 const wet=o.land===0||o.land===4||o.land===6;
 const a=f.a+Math.PI,d=f.r*(1-b*b);
 if(wet||f.r>1){
  strokeRing(x,z,d,.04,ivory,b*.89,.034);
  strokeRing(x,z,d*.79,.046,soot,b*.536,.018,a,3.34);
 }
 const col=wet?'#e3ffff':o.land===2?'#fbffff':o.land===1?'#ff8929':'#e1ba7d';
 for(let i=0;i<(low?3:6);i++){
  const t=a+sin(i*25+f.b)*1.41,r=d*(.714+.34*cos(i*1.4));
  const [u,v,w]=project(x+r*sin(t),.064+q*b*f.r*(1.31+.75*sin(i)),z+r*cos(t));
  spire(u,v,.18*w*sin(t)*b,-w*.13*b,w*.026,col,b*.842)
 }
}
function traceStrike(o,f,x,z,q,b){
 const dx=sin(f.a),dz=cos(f.a),color=lordInk[o.route.id];
 for(let j=-2;j<=2;j++){
  const spread=f.b*(q*1.32+.083)*j*.41;
  const u=x+dz*spread,v=z-dx*spread;
  line3(u,v,u+dx*f.r,v+dz*f.r,.12+.24*q,j===0?ivory:color,H*(j===0?.011:.004)*b,b)
 }
 if(!low)for(let i=1;i<14;i++){
  const d=f.r*i/14,[u,v,w]=project(x+dx*d,.17+q*(.62+.44*sin(i*4)),z+dz*d);
  spire(u,v,-w*dz*.19,-w*.42,w*.04,i%2?ivory:color,b)
 }
}

