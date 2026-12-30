'use strict';
const ink='#101d2a',gold='#ffc55b',red='#ef2e18',ivory='#fff5d4',jade='#107472';
const colors={};
function rgb(c){if(typeof c!=='string')return c;if(!colors[c]){let n=parseInt(c.slice(1),16);colors[c]=[(n>>16)/255,((n>>8)&255)/255,(n&255)/255]}return colors[c]}
const plus=(p,q)=>[p[0]+q[0],p[1]+q[1],p[2]+q[2]],sub=(p,q)=>[p[0]-q[0],p[1]-q[1],p[2]-q[2]],mul=(p,f)=>[p[0]*f,p[1]*f,p[2]*f];
const cross=(p,q)=>[p[1]*q[2]-p[2]*q[1],p[2]*q[0]-p[0]*q[2],p[0]*q[1]-p[1]*q[0]],unit=p=>mul(p,1/(Math.hypot(...p)||1));
const polar=(r,a,y=0)=>[r*sin(a),y,r*cos(a)];
// Smooth parametric surfaces keep highlights continuous across the cloth and lacquer.
class Model{
 constructor(lod=false){this.v=[];this.lod=lod}
 face(a,b,c,n,l,r,col){
  const color=rgb(col);
  this.v.push(...a,...color,...n,...b,...color,...l,...c,...color,...r)
 }
 tri(a,b,c,col){let n=unit(cross(sub(b,a),sub(c,a)));this.face(a,b,c,n,n,n,col)}
 quad(a,b,c,d,col){this.tri(a,b,c,col);this.tri(c,d,a,col)}
 surface(u,v,point,color,closed=true){
  const row=[],norm=[];
  for(let j=0;j<=v;j++){
   let p=[];
   for(let i=0;i<=u;i++)p.push(point(i/u,j/v,i,j));
   row.push(p)
  }
  for(let j=0;j<=v;j++){
   let n=[];
   for(let i=0;i<=u;i++){
    let k=row[j],a=sub(k[i===u?(closed?1:u):i+1],k[i===0?(closed?u-1:0):i-1]);
    let b=sub(row[min(v,j+1)][i],row[max(0,j-1)][i]);
    n.push(unit(cross(a,b)))
   }
   norm.push(n)
  }
  for(let j=1;j<=v;j++)for(let i=0;i<u;i++){
   let col=typeof color==='function'?color(j,i):color;
   let p=row[j-1],q=row[j],n=norm[j-1],m=norm[j];
   this.face(p[i],p[i+1],q[i+1],n[i],n[i+1],m[i+1],col);
   this.face(q[i+1],q[i],p[i],m[i+1],m[i],n[i],col)
  }
 }
 lathe(rows,n,col,pleat=0){
  this.surface(n,rows.length-1,(u,v,i,j)=>{
   let [y,r,x=0,z=0,w=1]=rows[j],a=TAU*u,d=max(.0001,r)*(1-pleat*(i%2));
   return [x+d*sin(a),y,z+w*d*cos(a)]
  },col)
 }
 ball(x,y,z,w,h,d,col,n=10){
  if(this.lod)n=min(6,n);
  this.surface(n,this.lod?3:max(4,Math.ceil(n*.55)),(u,v)=>{
   let a=u*TAU,b=(v-.5)*3.139;
   return [x+w*sin(a)*cos(b),y+h*sin(b),z+d*cos(a)*cos(b)]
  },col)
 }
 tube(p,q,r,s,col,n=7){
  if(this.lod)n=min(n,4);
  let a=unit(sub(q,p)),u=unit(cross(a,abs(a[0])<.8?[1,0,0]:[0,1,0])),v=cross(a,u);
  let t,b,last,c=rgb(col);
  for(let i=0;i<=n;i++){
   let f=plus(mul(u,cos(i*TAU/n)),mul(v,sin(i*TAU/n))),e=plus(p,mul(f,r)),h=plus(q,mul(f,s));
   if(i){this.face(t,e,h,last,f,f,c);if(s)this.face(h,b,t,f,last,last,c)}
   t=e;b=h;last=f
  }
 }
 // Smooth flexible cords, antlers and branches along a quadratic curve.
 arc(p,q,r,start,end,col,n=7,width=5){
  if(this.lod)n=min(n,3);
  let last=p,d=start;
  for(let i=1;i<=n;i++){
   let u=i/n,v=1-u,k=plus(plus(mul(p,v*v),mul(q,2*u*v)),mul(r,u*u)),w=start*v+end*u;
   this.tube(last,k,d,w,col,width);last=k;d=w
  }
 }
 end(){return new Float32Array(this.v)}
}
function blindfold(){
 // Layered matte black-ink silk band hugging the eyes and knotted at the nape.
 const m=new Model();
 const rows=[
  [1.762,.161,.160,.021],[1.780,.165,.162,.018],[1.802,.166,.160,.018],
  [1.824,.168,.163,.016],[1.844,.171,.167,.013],[1.858,.173,.169,.010]
 ];
 const cloth=['#14161f','#1d202c','#11131b','#191c27','#12141c'];
 const headPt=(u,v,lift)=>{
  const a=u*TAU,sa=sin(a),ca=cos(a),front=max(0,ca);
  const f=v*(rows.length-1),i=min(rows.length-2,floor(f)),q=f-i;
  let y=rows[i][0]*(1-q)+rows[i+1][0]*q;
  let w=rows[i][1]*(1-q)+rows[i+1][1]*q;
  let d=rows[i][2]*(1-q)+rows[i+1][2]*q;
  let z0=rows[i][3]*(1-q)+rows[i+1][3]*q;
  // Slight diagonal wuxia tilt + subtle layered cloth pleat across the brow.
  y+=.008*sa*front-.006*(1-front);
  const pleat=.0034*sin(v*Math.PI*3+sa*1.35)+.004*sin(v*Math.PI);
  const nose=.024*Math.exp(-(((w*sa)/.048)**2)-(((y-1.768)/.044)**2))*front;
  const rOut=lift+pleat;
  const x=(w+rOut)*sa;
  const z=z0+(d+rOut)*ca*(1+.185*sa*sa)+nose;
  return [x*.957,y+.019+.08*(y-1.79),z]
 };
 // Outer silk wrap + rolled top/bottom thickness lip + back knot.
 m.surface(48,10,(u,v)=>{
  const edge=v===0||v===1?-.005:0;
  return headPt(u,v,.0135+edge)
 },(j,i)=>j===1||j===10?'#262936':cloth[(j+floor(i/8))%cloth.length],true);
 // Second overlapping diagonal fold across the front for authentic draped fabric depth.
 m.surface(30,5,(u,v)=>{
  const uu=(u-.5)*.46;
  const a=uu<0?uu+1:uu;
  const vv=.18+.64*v+.07*(u-.5);
  return headPt(a,clamp(vv,0,1),.0172+.0022*sin(v*Math.PI))
 },j=>j===1||j===5?'#222533':'#12141c',false);
 // Snug fabric knot tucked cleanly at the nape.
 m.ball(0,1.808,-.178,.032,.026,.024,'#14161f',10);
 return m.end()
}
function blindfoldTails(){
 // Dual fluttering matte black silk ribbons streaming out cleanly behind the hair (joint 4 cloth wind).
 const m=new Model();
 for(let k=0;k<2;k++){
  const s=k?-1:1,len=k?.86:1.06;
  m.surface(5,16,(u,t)=>{
   const w=(.032-.014*t)*(1+.12*sin(t*5));
   const x=s*(.032+.12*t+.045*sin(t*4.2+k))+(u-.5)*w;
   const y=1.805-.34*t-.08*t*t+(k?-.02:.01)+.018*sin(t*5.5+k);
   const z=-.21-len*t;
   return [x,y,z]
  },(j,i)=>j%2?'#11131b':'#181b26',false)
 }
 return m.end()
}
function equip(id){
 const m=new Model(),p=[-.5,.95,.34],c=forms[id][4];
 if(id===4){
  // A tapered lacquer soundboard, seven raised strings and thirteen hui.
  const pt=(u,t,h)=>[-.792+u*1.572,.921+.126*u+h-.59*t,.344+t+.156*u];
  for(let i=0;i<24;i++){
   let k=i/24,l=(i+1)/24;
   function breadth(u){return .128+.044*sin(3.1*u)-.022*Math.exp(-((u-.31)**2)/.001)}
   const a=breadth(k),b=breadth(l);
   m.quad(pt(k,-a,.054),pt(k,a,.054),pt(l,b,.054),pt(l,-b,.054),'#642d20');
   for(let s of [-1,1]){
    m.quad(pt(k,s*a,.054),pt(l,s*b,.054),pt(l,s*b,-.052),pt(k,s*a,-.052),ink);
    m.tube(pt(k,s*a,.054),pt(l,s*b,.054),.007,.007,gold,4)
   }
   if(i===0||i===23){
    const u=i===0?0:1,z=breadth(u);
    m.quad(pt(u,-z,.054),pt(u,z,.054),pt(u,z,-.052),pt(u,-z,-.052),ink)
   }
  }
  for(let i=-3;i<=3;i++)m.tube(pt(.046,i*.024,.084),pt(.953,i*.031,.084),.004,.004,ivory,4);
  for(let u of [.046,.953])m.tube(pt(u,-.123,.072),pt(u,.123,.072),.018,.018,'#b07e34',6);
  for(let i=0;i<13;i++)m.ball(...pt(.111+i*.064,.121,.062),.011,.014,.011,gold,6)
 }else if(id===2){
  for(let s of [-1,1]){
   let a=plus(p,[-.25,.55*s,.052]),b=plus(p,[-.073,.845*s,.073]);
   m.arc(p,plus(p,[-.31,.29*s,0]),a,.052,.036,'#934326',10,10);
   m.arc(a,plus(p,[-.134,.667*s,.057]),b,.044,.012,gold,8,8);
   m.tube(b,plus(p,[.093,0,.086]),.005,.005,ivory)
  }
 }else if(id===3){
  for(let i=0;i<24;i++){
   const fold=j=>{let a=.22+j*.105;return plus(p,[-.608*sin(a),.642*cos(a),.256*sin(a)+(j%2)*.043])};
   let u=fold(i),v=fold(i+1);m.tri(p,u,v,i%2?'#b5ece3':ivory);
   m.tube(p,u,.009,.006,ink,4);m.tube(u,v,.013,.014,gold,4);
   m.tube(plus(p,mul(sub(u,p),.81)),plus(p,mul(sub(v,p),.81)),.026,.024,jade,5)
  }
 }else{
  const saber=id===1;
  function q(t){return plus(p,[-.244*t,-.563*t+(saber?.192*t*t:0),.774*t])}
  m.tube(q(-.233),q(.16),.031,.031,ink,12);
  for(let i=0;i<6;i++)m.tube(q(-.22+i*.062),q(-.205+i*.062),.036,.036,gold,9);
  m.ball(...q(-.258),.047,.054,.056,gold);
  for(let side of [-1,1]){
   m.arc(q(.153),plus(q(.201),[0,side*.142,0]),plus(q(.085),[0,side*.19,0]),.043,.008,gold,10,7);
   const edge=t=>plus(q(t),[side*.02,side*(saber?.106:.046)*min(1,(1.55-t)*5),0]);
   for(let j=0;j<18;j++){
    let h=.2+1.35*j/18,b=h+.075;
    m.quad(q(h),edge(h),edge(b),q(b),side>0?'#e6fafb':'#668b9b');
    m.tube(edge(h),edge(b),.005,.005,'#ffffff',3)
   }
  }
  m.ball(...q(.156),.068,.064,.071,gold);
  let t=plus(q(-.25),[.134,-.244,-.067]);
  m.arc(q(-.25),plus(t,[.024,.114,-.025]),t,.011,.012,red,8,4);
  for(let i=-2;i<=2;i++)m.tube(t,plus(t,[.011*i,-.236,.021*i]),.017,.014,red,5)
 }
 return m.end()
}
function spirit(k,lite=false){
 const m=new Model(lite),boss=k>=3,c=['#152d41','#142537','#56225f','#992329','#086560'][k],rim=k===2?'#e96dff':boss?gold:'#5f9fa9';
 const n=lite?6:boss?18:10;
 if(k===1){
  // Wolf: arched spine, tapered muzzle, raised ruff and two pairs of articulated legs.
  m.ball(0,.46,-.095,.22,.234,.52,c,n);m.ball(0,.532,.237,.283,.341,.333,ink,n);
  m.arc([0,.5,-.423],[0,.55,-.813],[0,.876,-1.1],.156,.009,c,lite?3:7);
  m.ball(0,.653,.467,.215,.205,.253,c,n);
  m.tube([0,.59,.555],[0,.524,.892],.169,.068,'#415463',n);
  m.ball(0,.525,.86,.083,.068,.084,ink,6);
  for(let s of [-1,1]){
   m.tube([s*.13,.738,.41],[s*.21,1.022,.295],.1,0,ink);
   m.tube([s*.184,.695,.571],[s*.082,.639,.748],.032,.021,'#ff3414',5);
   m.tube([s*.186,.69,.565],[s*.068,.63,.738],.017,.01,gold,5);
   for(let j=0;j<(lite?3:8);j++)m.tube([s*(.145+.05*sin(j)),.503+j*.04,.36],[s*(.38-.036*j),.49+j*.064,.005],.108,0,j===2?red:j%2?ink:c,4);
   for(let j of [-1,1]){
    let p=[s*.156,.415,j*.324],q=[s*.196,.213,j*.29-.076],r=[s*.203,.059,j*.473];
    m.tube(p,q,.114,.062,c,6);m.tube(q,r,.067,.04,ink,5);m.ball(...r,.07,.059,.11,ink,6)
   }
  }
  return m.end()
 }
 // Ghosts have pale carved fox masks, a dark cowl and separate tendrils.
 m.lathe([[.05,.146,0,-.438],[.27,.284,0,-.24],[.63,.237],[.927,.345],[1.16,.181]],n+4,c,.09);
 m.ball(0,1.054,-.012,.286,.322,.313,c,n);
 m.lathe([[.799,.043,0,.32],[.95,.17,0,.266],[1.15,.212,0,.227],[1.27,.148,0,.201],[1.32,.034,0,.167]],n+2,boss?'#262332':'#ffeacd');
 for(let s of [-1,1]){
  m.tube([s*.129,1.161,.253],[s*.256,1.434,.133],.091,0,boss?gold:ivory,6);
  m.tube([s*.056,1.02,.414],[s*.177,1.098,.313],.034,.041,boss?gold:ink);
  m.tube([s*.06,1.019,.432],[s*.171,1.09,.357],.013,.018,'#ff3116',4);
  m.tube([s*.142,.992,.364],[s*.054,.88,.39],.021,0,red,4);
  m.tube([s*.239,.892,.025],[s*.448,.505,.217],.154,.176,c,n);
  m.tube([s*.446,.513,.21],[s*.459,.481,.231],.18,.167,rim,8);
  m.tube([s*.444,.485,.227],[s*.485,.411,.347],.124,.057,ink,7);
  if(!lite)for(let i=0;i<3;i++)m.tube([s*(.441+i*.038),.426,.346],[s*(.402+i*.081),.306,.455],.027,0,ivory,4);
  for(let i=0;i<(lite?3:6);i++){
   let p=[s*(.08+.034*i),.711+.04*i,.147],q=[s*(.32+.046*i),.345,-.27],r=[s*(.104+.073*i),.075+i*.057,-.93+.067*i];
   m.arc(p,q,r,.108,0,i===4?rim:i%2?c:ink,lite?2:4,4)
  }
  if(!lite)m.arc([s*.32,1,.068],[s*.29,.92,.371],[0,.706,.291],.036,.012,rim,5,4);
  if(boss){
   // Crown and layered lamellar shoulder plates.
   m.arc([s*.131,1.181,.082],[s*.616,1.374,.032],[s*.471,1.867,-.095],.118,.002,gold,9,9);
   if(k===4)for(let j=0;j<3;j++)m.arc([s*.428,1.435+.103*j,.01],[s*.659,1.512+.07*j,.03],[s*(.774-.05*j),1.711+.102*j,.01],.051,0,ivory,5,6);
   for(let j=0;j<4;j++){
    let y=.743+j*.114,x=s*(.491-j*.04),r=.249-.016*j;
    m.lathe([[y,r,x],[y+.036,r,x],[y+.119,r*.938,x],[y+.197,.01,x]],14,h=>h===1?gold:j===3?'#a86322':ink);
    m.tube([x,y+.073,.19],[x+s*.24,y+.213,.184],.054,0,edgeColor(k))
   }
   for(let i=0;i<4;i++)m.arc([s*.22,.618+.071*i,.08],[s*.145,.56+.064*i,.36],[0,.48+.084*i,.309],.049,.018,i%2?gold:ink,6);
   m.arc([s*.21,.96,-.04],[s*.826,.672,-.12],[s*.97,.067,-.568],.242,.021,c,7,8)
  }
 }
 if(!lite){
  const thread=boss?gold:k===2?'#ffa2ed':'#9dbdb4';
  for(let s of [-1,1]){
   m.arc([s*.025,1.223,-.295],[s*.195,1.061,-.365],[0,.966,-.34],.012,.022,thread,7,4);
   m.arc([s*.175,1.14,-.247],[s*.23,.943,-.284],[s*.046,.862,-.271],.012,.002,thread,6,4)
  }
  m.ball(0,1.083,-.335,.036,.054,.018,boss?gold:red,6)
 }
 m.tube([0,1.187,.385],[0,1.066,.417],.038,0,red,5);
 if(k===2){
  m.arc([.452,.591,.26],[.667,.931,.32],[.761,.672,.44],.022,.015,gold);
  m.lathe([[.162,.068,.76,.44],[.22,.129,.76,.44],[.381,.171,.76,.44],[.54,.115,.76,.44],[.571,.06,.76,.44],[.681,.01,.76,.44]],12,j=>j===2||j===3?'#ff45ad':gold);
  m.tube([.76,.21,.44],[.76,.027,.44],.03,.062,red)
 }
 return m.end()
}
function edgeColor(k){return k===3?'#ff9d38':'#49ffd7'}
function crag(m,x,z,w,h,seed){
 const n=m.lod?9:18;
 m.surface(n,m.lod?5:10,(u,v,i,j)=>{
  let a=u*TAU,r=(1-.23*v-.515*v**7)*(.83+.112*sin(a*3+seed)+.142*hash(i%n,seed,78)+.039*sin(j*3.51+a*7));
  return [x+w*(r*sin(a)+.25*v),-.16+h*v*(.93+.13*sin(3*a+seed)),z+w*r*cos(a)*.9]
 },(j,i)=>mul(rgb(j>(m.lod?4:8)?'#558078':j>(m.lod?2:5)?'#325966':'#143845'),.68+.31*hash(i,seed,9)+j*.033));
 if(!m.lod)for(let i=0;i<6;i++){
  const a=i*2.4+seed,u=.3+.32*hash(i,seed,871);
  const top=plus([x+.215*w,h*.857-.16,z],polar(w*u,a));
  m.ball(...top,.137*w,.077*w,.194*w,i%2?'#809865':'#32665c',6);
  if(i%3===0)m.arc(top,plus(top,[.17,-.08,.17]),plus(top,[.092,-.37,.196]),.021,.004,'#849248',4,4)
 }
 m.ball(x+w*.25,h*.94-.16,z,w*.526,h*.107,w*.42,'#51785f',8);
 for(let j=0;j<(m.lod?0:5);j++){
  let p=plus([x,h*.61,z],polar(.61*w,j*2.4));
  m.tube(p,plus(p,[.09,.2+hash(j,seed,99)*.29,.06]),.024,0,j%3?'#b3ad65':'#e9d7a3',3)
 }
}
function scenery(k,lite=false){
 let m=new Model(lite||k===3);
 if(k===3||k===4){
  if(k===3){for(let i=0;i<3;i++)crag(m,i*.28,-i*.21,.21+i*.093,.36+.21*i,i)}
  else{
   for(let i=0;i<7;i++){
    let a=i*2.4,p=polar(.55+.112*sin(i),a,.036);
    m.surface(12,2,(u,t)=>plus(p,polar(.29*t,a+u*5.99,.067*t*t+.016*sin(u*24))), (j,l)=>l%4?'#297966':'#80a05d',false)
   }
   for(let i=0;i<17;i++){
    const a=i*2.4,b=i/17;
    m.surface(4,5,(u,t)=>{
     const rad=.061+t*(.082+.32*b),angle=a+(u-.5)*sin(t*Math.PI)*1.23;
     return polar(rad,angle,.04+t*(.593-.267*b)+.067*sin(u*Math.PI)*sin(t*Math.PI))
    },(j,k)=>j===5?'#ed6c85':j<3?'#ffacb5':k%3?'#fff8de':'#f69d9e',false)
   }
   m.ball(0,.346,0,.095,.09,.095,gold,9)
  }
  return m.end()
 }
 for(let i=0;i<8;i++)crag(m,sin(i*2.4)*.86,cos(i*2.4)*.75,.49+.24*sin(i*82),.5+.3*hash(i,k,33),i);
 crag(m,0,0,.91,1,56);
 if(k===2){
  for(let i=0;i<4;i++)crag(m,(i-2)*.41,cos(i*2)*.34,.72,1.74+1.38*sin(i),i+23)
 }else{
  let palette=k===1?['#6a1d24','#a4231c','#e23a19','#ff6b1f','#ffc249']:['#062634','#093938','#126155','#26836a','#7da264'];
  for(let i=0;i<7;i++){
   let a=i*TAU/7;
   m.arc([-.40,1.379,.04],polar(.68,a,.582),polar(1.179,a,.112),.127,.012,'#312d32',6,5)
  }
  m.arc([0,.56,0],[-1.055,1.623,0],[-.21,2.11,0],.282,.164,'#302431',9,10);
  m.arc([-.21,2.08,0],[.72,2.63,-.3],[.24,3.42,0],.165,.032,ink);
  for(let i=0;i<12;i+=lite?2:1){
   let a=2.4*i,y=1.81+i*.142,r=2.09-i*.131,p=[sin(a)*r,y,cos(a)*r*.779];
   m.arc([-.42+i*.084,y-.498,0],[p[0]*.742,y-.51,p[2]*.893],p,.092,.029,ink,6,6);
   for(let l=0;l<4;l++){
    let o=plus(p,polar(.43,a+l*1.6,l*.048));
    m.tube(plus(p,[0,-.22,0]),o,.033,.01,ink,4);
    let rad=.46+.26*hash(i,l,17),h=k?.199:.148;
    // Broken asymmetric cloud canopy, with leaf clusters above and below.
    m.surface(lite?6:10,4,(u,t)=>{
     const b=u*TAU,L=sin(t*3.135)*rad*(.88+.137*cos(b*4+l)+.046*sin(7*b+i));
     return plus(o,[L*sin(b),h*(t*1.52-.56)+.086*sin(b*3)*L,L*.82*cos(b)])
    },(j,i)=>palette[j===4?2:j===3?1:0]);
    if(!lite)for(let t=0;t<5;t++){
     const b=t*1.38+a;
     m.arc(o,plus(o,polar(rad*.57,b,.045)),plus(o,polar(rad*1.15,b,.163+.091*sin(t))),.022,.002,'#2e2221',4,4)
    }
    // Irregular sprays climb toward the lit tips of the canopy.
    for(let j=0;j<(lite?17:43);j++){
     let b=j*2.4+l,L=sqrt(hash(i*62+j,l,7)),w=rad*L;
     let center=plus(o,polar(w,b,h*(1.08-L*L)+hash(j,l,43)*.224-.035)),u=b+.6*sin(i+j);
     let shade=min(4,1+floor(hash(j,i,923)*2.27+.59*(1-L)+.224*l));
     for(let q=-1;q<=1;q++){
      let t=u+.63*q,len=(.193+.085*cos(i+j))*(q===0?1:.74),wide=k?.068:.037;
      m.tri(plus(center,polar(wide,t+1.57)),plus(center,polar(wide,t-1.57)),plus(center,polar(len,t,.047+.122*sin(j))),palette[shade])
     }
    }
   }
  }
 }
 return m.end()
}
function shrine(k){
 let m=new Model(true);
 if(k===2){
  for(let i=0;i<24;i++){
   let a=i*2.4,r=.22+i*.032;
   m.arc([0,.069,0],polar(r,a,.176),polar(r,a,1.14-.034*i),.18,0,i%2?gold:ivory,5,9)
  }
 }else{
  m.lathe([[0,1.523],[.12,1.51],[.16,1.39],[.24,1.36],[.27,1.4],[.321,1.37],[.321,.01]],12,j=>j===5?'#cca256':'#39575a');
  if(k===1){
   m.lathe([[.26,.74],[.5,.65],[1.95,.65],[2.18,0]],8,ink);
   for(let j=0;j<8;j++)m.tube(polar(.642,j*.785,.388),polar(.642,j*.785,1.95),.021,.021,gold);
   for(let j=0;j<3;j++)m.ball(0,.782+j*.381,.648,.109,.165,.041,gold)
  }else{
   for(let i=0;i<6;i++){
    let a=TAU*i/6;
    const next=a+TAU/6;
    for(let j=0;j<4;j++){
     const h=1.69+.122*j;
     m.tube(polar(.918,a,h),polar(.918,next,h),.041,.041,j===3?gold:'#613121',6);
     for(let s of [-1,1])m.tube(polar(.906,a,h-.07),polar(.924+.094*j,a+s*(.12+.04*j),h+.094),.062,.047,j%2?'#127167':'#9d3924',5)
    }
    m.arc(polar(1.04,a,1.849),polar(1.164,a,2.036),polar(1.623,a,2.194),.052,.041,'#652a21',6,6);
    m.tube(polar(.933,a,.3),polar(.933,a,2.1),.084,.084,'#a82917',12);
    for(let y of [.3,.49,1.79,1.928])m.tube(polar(.933,a,y),polar(.933,a,y+.046),.096,.096,gold);
    for(let y of [.6,.721,1.86])if(i)m.tube(polar(.93,a,y),polar(.93,a+TAU/6,y),.039,.039,'#8d2b1b');
    for(let j=0;j<7&&i;j++)m.tube(polar(.852,a+.084+j*.14,.321),polar(.852,a+.084+j*.14,.622),.019,.019,red,4);
    m.tube(polar(1.25,a,1.28),polar(1.25,a,2.17),.026,.02,gold);
    m.ball(...polar(1.25,a,1.74),.138,.194,.138,'#ff4c16',14);
    m.tube(polar(1.25,a,1.55),polar(1.25,a,1.31),.021,.047,red);
    m.arc(polar(.24,a,2.919),polar(1.45,a,1.81),polar(1.724,a,2.34),.044,.059,'#dd9044',8);
    m.arc(polar(1.619,a,2.278),polar(1.891,a,2.37),polar(1.866,a,2.572),.084,0,gold);
   }
   const roof=(a,v)=>polar(1.736-1.612*v,a,2.057+.951*v*v+.262*(1-v)**3*(.5+.5*cos(6*a))**3);
   m.surface(96,8,(u,v)=>roof(u*TAU,v),'#0b4147');
   for(let j=0;j<72;j+=2){
    let a=j*TAU/72;
    for(let l=0;l<6;l++)m.tube(roof(a,l/6),roof(a,(l+1)/6),.032-l*.004,.028-l*.004,'#266566',4)
   }
   for(let i=0;i<84;i++){
    const a=i*TAU/84;
    m.tube(roof(a,0),roof(a+TAU/84,0),.026,.026,'#e3ad5a',5);
    if(i%2===0)m.ball(...roof(a,0),.042,.042,.042,'#b08036',6)
   }
   m.lathe([[2.918,.154],[3.067,.193],[3.15,.052],[3.37,0]],16,gold)
  }
 }
 return m.end()
}

// One reusable mesh per local species and LOD. The head points along +Z.
function fieldSpirit(id,lite){
 const m=new Model(lite),n=lite?6:10,amber='#ffb32d',pearl='#e2d5b9',blue='#102537';
 const orb=(x,y,z,w,h,d,c)=>m.ball(x,y,z,w,h,d,c,n);
 const rod=(a,b,r,t,c)=>m.tube(a,b,r,t,c,6);
 const curl=(a,b,c,r,t,col)=>m.arc(a,b,c,r,t,col,lite?3:6,5);
 // Pointed, cambered feathers and fins with a contrasting leading edge.
 function plume(a,b,w,rise,base,trim){
  const dx=b[0]-a[0],dz=b[2]-a[2],l=Math.hypot(dx,dz)||1;
  m.surface(lite?3:5,lite?4:7,(u,t)=>{
   let k=sin(t*3.14159),f=(u*2-1)*w*k;
   return [a[0]+dx*t-f*dz/l,a[1]+(b[1]-a[1])*t+k*(rise-.09*abs(u-.5)),a[2]+dz*t+f*dx/l]
  },(j,i)=>i===0||j===(lite?4:7)?trim:base,false)
 }
 function eyes(x,y,z,size,iris=amber){
  for(let s of [-1,1]){
   orb(s*x,y,z,size*1.39,size*1.07,size,ink);
   const brow=[s*(x+size*1.72),y+size*.97,z+size*.68];
   rod([s*(x-size*.73),y+size*.33,z+size*.82],brow,size*.63,0,ink);
   rod([s*(x-size*.7),y-size*.37,z+size*1.02],[s*(x+size*1.19),y+size*.39,z+size*.95],.38*size,.13*size,'#ff270d');
   orb(s*x,y,z+size,size*.24,size*.325,size*.21,iris)
  }
 }
 if(id===0){
  // Red-capped koi, ribbon fins and a forked tail.
  m.surface(n,12,(u,t)=>{
   const a=u*TAU,r=Math.pow(max(0,sin(t*Math.PI)),.68)*(.146+.18*t);
   return [r*sin(a),.57+1.16*r*cos(a),-.72+t*1.34]
  },(j,i)=>j>=10||j<=3||j>=6&&j<=8&&i<n*.53?'#da2814':j===5||j===9?blue:pearl);
  eyes(.155,.648,.421,.058);
  for(let s of [-1,1]){
   plume([0,.55,-.45],[s*.45,.78,-1.04],.17,.05,red,amber);
   plume([s*.15,.56,.23],[s*.61,.395,-.35],.147,.07,'#ff5518',pearl);
   if(!lite)curl([s*.054,.54,.57],[s*.3,.52,.83],[s*.36,.48,.41],.022,.003,gold)
  }
  plume([0,.802,.17],[.015,.87,-.54],.06,.16,red,amber)
 }else if(id===1){
  const hide='#852610';
  orb(0,.611,0,.271,.31,.48,hide);
  rod([0,.65,.16],[0,1.05,.39],.23,.144,hide);
  orb(0,1.049,.434,.197,.23,.221,hide);
  orb(0,.982,.589,.15,.127,.178,pearl);orb(0,.997,.735,.088,.064,.057,ink);
  eyes(.139,1.079,.551,.047);
  for(let s of [-1,1]){
   for(let z of [-.261,.238]){
    const knee=[s*.178,.326,z-.074];
    rod([s*.14,.588,z],knee,.099,.051,hide);rod(knee,[s*.174,.032,z],.054,.035,ink)
   }
   rod([s*.088,1.14,.406],[s*.39,1.278,.244],.096,0,red);
   curl([s*.11,1.199,.374],[s*.29,1.49,.14],[s*.536,1.561,.061],.056,.005,gold);
   rod([s*.275,1.4,.205],[s*.263,1.674,.151],.039,0,amber);
   rod([s*.173,1.292,.298],[s*.37,1.46,.41],.041,0,gold);
   if(!lite)for(let i=0;i<3;i++)orb(s*.2,.801,-.196+i*.132,.033,.034,.039,pearl)
  }
  rod([0,.67,-.31],[0,.97,-.607],.106,0,pearl)
 }else if(id===2){
  orb(0,.69,-.064,.268,.285,.39,blue);orb(0,.843,.164,.334,.31,.289,pearl);
  for(let s of [-1,1]){
   rod([s*.136,.98,.201],[s*.29,1.26,.049],.115,0,blue);
   orb(s*.131,.867,.377,.139,.142,.064,blue);
   for(let i=0;i<5;i++){
    plume([s*.127,.79,.109-i*.075],[s*(1.018-.069*i),.894-i*.045,.246-i*.209],.162,.077,i%2?'#95c7da':pearl,blue)
   }
   plume([0,.72,-.25],[s*.155,.607,-.773],.122,.06,'#bbdeee',pearl)
  }
  eyes(.128,.872,.423,.075);
  rod([0,.793,.42],[0,.663,.54],.064,0,amber)
 }else if(id===3){
  m.lathe([[.37,.14],[.42,.283],[.56,.393],[.871,.393],[1.02,.299],[1.08,.167]],16,(j,i)=>i%2?'#ff6421':'#cd140c',.1);
  for(let y of [.345,1.04]){
   m.lathe([[y,.24],[y+.031,.255],[y+.075,.25],[y+.093,.165],[y+.1,0]],12,j=>j===2?ink:gold)
  }
  m.lathe([[1.11,.455],[1.158,.47],[1.224,.254],[1.311,.138],[1.4,0]],12,j=>j===1?amber:blue);
  for(let i=0;i<8;i++){
   const a=TAU*i/8;
   rod(polar(.409,a,.562),polar(.409,a,.896),.016,.016,amber);
   rod(polar(.141,a,.36),polar(.195,a,.046),.043,.011,i%2?gold:red)
  }
  eyes(.134,.754,.337,.08,pearl);
  for(let s of [-1,1])curl([s*.24,.978,0],[s*.654,.751,-.177],[s*.461,.202,-.436],.066,.019,gold)
 }else if(id===4){
  const leaf='#49955b';
  orb(0,.444,-.189,.179,.167,.466,jade);
  rod([0,.414,.042],[0,.933,.233],.131,.098,leaf);
  orb(0,.927,.254,.244,.14,.161,leaf);
  eyes(.145,.951,.355,.058,'#faff44');
  for(let s of [-1,1]){
   curl([s*.096,.988,.27],[s*.15,1.279,.393],[s*.394,1.28,.496],.022,.004,ink);
   for(let j of [-1,1]){
    let p=[s*.455,.487,j*.222-.18];
    rod([0,.415,j*.14-.161],p,.06,.038,jade);rod(p,[s*.572,.02,j*.41-.14],.041,.016,ink)
   }
   rod([0,.695,.179],[s*.424,.45,.367],.095,.062,jade);
   rod([s*.424,.45,.367],[s*.494,.938,.576],.081,.104,leaf);
   curl([s*.494,.938,.576],[s*.34,.758,.734],[s*.263,.476,.583],.091,.003,pearl);
   plume([0,.556,.015],[s*.24,.421,-.79],.135,.136,leaf,jade)
  }
 }else if(id===5){
  const shell='#6e1911';
  orb(0,.324,0,.327,.231,.427,shell);
  for(let i=0;i<4;i++)orb(0,.44,.163-.132*i,.267,.14,.129,i%2?shell:'#ac3710');
  eyes(.145,.396,.365,.058);
  for(let s of [-1,1]){
   for(let i=0;i<3;i++){
    let a=[s*.49,.231,.145-i*.197];
    rod([0,.297,.102-i*.117],a,.069,.043,shell);
    rod(a,[s*.624,.014,.25-i*.303],.043,.006,ink)
   }
   rod([s*.166,.33,.136],[s*.489,.383,.45],.085,.105,shell);
   orb(s*.49,.39,.466,.179,.132,.2,red);
   for(let h of [-1,1])rod([s*.49+h*.088,.39,.551],[s*.49+h*.066,.43,.828],.091,0,amber)
  }
  curl([0,.324,-.28],[0,.55,-.956],[0,1.04,-.531],.134,.073,shell);
  curl([0,1.04,-.531],[0,1.296,-.211],[0,1.041,.065],.095,.022,red);
  rod([0,1.125,-.025],[0,.922,.087],.075,0,amber)
 }else if(id===6){
  orb(0,.66,0,.105,.103,.427,blue);eyes(.048,.673,.367,.036);
  for(let s of [-1,1]){
   curl([0,.693,.29],[s*.155,.942,.461],[s*.289,.928,.421],.019,.005,gold);
   for(let i=0;i<2;i++){
    const fore=i===0;
    m.surface(lite?6:12,lite?4:7,(u,v)=>{
     const a=u*TAU,x=(fore?.493:.409)+(fore?.433:.36)*sin(a),z=(fore?.206:-.302)+.323*cos(a);
     return [s*x*v,.649+v*(x*.48+.134*z),v*z]
    },(j,i)=>j===(lite?4:7)?blue:j===(lite?3:6)?'#73dfdb':i%3===1?'#294d8d':'#6642ac');
    orb(s*(fore?.64:.539),fore?.995:.879,fore?.241:-.311,.089,.039,.091,pearl)
   }
   curl([s*.483,.916,-.385],[s*.745,.801,-.676],[s*.61,.526,-.81],.062,.003,'#8cdbff')
  }
 }else{
  const scale='#0f766e',mint='#61ffff';
  curl([0,.764,.37],[0,.253,-.058],[0,.539,-.551],.238,.117,scale);
  curl([0,.539,-.551],[.09,.884,-.797],[.038,.652,-1.144],.124,.007,mint);
  orb(0,.859,.314,.303,.291,.33,scale);orb(0,.769,.568,.22,.15,.231,pearl);
  eyes(.167,.906,.538,.069);
  for(let s of [-1,1]){
   curl([s*.12,1.032,.312],[s*.35,1.274,-.05],[s*.291,1.429,-.168],.089,0,gold);
   curl([s*.128,.79,.671],[s*.688,.585,.683],[s*.624,.965,.356],.027,.004,gold);
   for(let j=0;j<4;j++)rod([s*.191,.77+j*.072,.29],[s*(.473-.052*j),.715+j*.19,-.255],.103,0,j%2?mint:blue);
   rod([s*.055,.605,-.049],[s*.33,.473,-.242],.077,.016,amber)
  }
 }
 return m.end()
}

// Reusable three-dimensional effects. All instances of a spell share one mesh.
function spiritRelief(type){
 const m=new Model(false);
 if(type===0){
  // Double ridge with a narrow fuller, gilded cloud quillons and red pommel.
  const tip=[0,0,0],p=[0,1.86,0];
  for(let s of [-1,1]){
   const edge=[s*.108,.49,0],top=[s*.126,1.86,0];
   m.tri(tip,edge,[0,.45,.042],ivory);
   for(let t of [-1,1]){
    m.quad(edge,top,[0,1.86,t*.059],[0,.45,t*.042],s*t>0?'#fff9ce':'#e4871b');
    m.tube([0,.45,.043*t],[0,1.874,.062*t],.015,.016,'#fffce9',4)
   }
   m.tube(top,edge,.017,.01,'#fff3ab',4);
   m.arc(p,[s*.33,1.711,0],[s*.408,2.087,0],.107,.003,gold,7,6);
   m.arc(p,[s*.174,2.071,0],[s*.069,2.188,0],.07,.009,'#bd4620',6,5)
  }
  m.tube(p,[0,2.46,0],.068,.048,'#622116',9);
  for(let i=0;i<4;i++)m.tube([0,2.044+i*.113,0],[0,2.07+i*.113,0],.071,.071,gold,8);
  m.ball(0,1.91,0,.127,.14,.101,'#ff6f1a',10);
  m.ball(0,2.429,0,.095,.106,.091,gold,9)
 }else if(type===1){
  for(let i=-1;i<2;i++){
   const x=i*.184,z=i*.124,h=i===0?1.81:.77+.12*i;
   const tip=[x*2.8,h,.49+z];
   for(let n=0;n<6;n++){
    const a=n*TAU/6;
    const q=b=>plus([x,.36*h,z+.133],polar(.161,b));
    m.tri([x*.67,0,z],q(a),q(a+TAU/6),n%2?'#116590':'#33cfff');
    m.tri(tip,q(a),q(a+TAU/6),['#dffeff','#2b99ff','#acebff','#074583','#6ae7ff','#effaff'][n]);
    if(i===0&&n%2)m.tube(tip,q(a),.002,.018,'#ffffef',4)
   }
  }
 }else if(type===2){
  m.surface(8,11,(u,t)=>{
   const w=.429*(sin(Math.PI*t)**.87);
   return [(u-.5)*w*2,.21*t+.951*t*t+.106*sin(u*Math.PI)*sin(t*Math.PI),1.372*t+.16*sin(t*Math.PI)]
  },(j,i)=>i===0||i===7||j>10?'#fffad7':i===3||i===4?'#94ffdf':j<4?'#137665':j<8?'#27dbb8':'#cffff0',false)
 }else{
  // Coiling brass ribs of a short lived bell shield.
  m.arc([0,.061,1.426],[0,1.39,1.372],[0,2.12,.226],.026,.008,gold,9,5);
  for(let h of [.176,.287,1.67]){
   const r=h>1?.793:1.394;
   m.arc(polar(r,0,h),polar(r*1.026,.19635,h),polar(r,.3927,h),.027,.021,ivory,6,4)
  }
  m.ball(0,.4,1.392,.048,.11,.048,gold,7)
 }
 return m.end()
}

