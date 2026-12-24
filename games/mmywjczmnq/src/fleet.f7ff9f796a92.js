'use strict';
// Each archetype owns its static meshes. Only live wrecks need private deformable buffers.
const classics=cars.slice(),models=classics.slice(),pool=[],railRed=0xde3121,yellow=0xffad10;
const targetTypes=[
 ['拉力车',2,800],['轿车',2,800],['敞篷车',2,800],['跑车',2,950],['老爷车',2,950],['赛车',2,900],['拉力车',2,800],['旅行车',3,1000],['肌肉车',3,1150],['SUV',4,1500],['跑车',2,900],['重卡',15,6000],
 ['油罐车',12,4800],['大巴',8,3000],['坦克',30,15000],['列车',50,50000],['战机',17,8500],['集装箱',6,2700],['摩托车',.5,300],['自行车',.1,100],['塔楼',26,13000],['货轮',35,17000],['机甲',42,26000],['直升机',18,9600],['起重机',22,11500],['陨石',33,20000]
];
function customModel(id,L,Wd,C,fn){
 makeCar([id%10,'unit'+id,0,C,black,yellow,0,L,Wd,2,fn],id);
 let c=cars.pop();c.root.visible=false;models[id]=c;
}
function wheels(add,places,r,w){
 for(let x of places)for(let side of [-1,1])add('wheel',b=>{
  let pos=w*side;
  b.rod([x,r,pos-.155],[x,r,pos+.155],r,rubber,.05,14);
  b.rod([x,r,pos-.16],[x,r,pos+.16],r*.67,alloy,.75,12);
  b.rod([x,r,pos-.17],[x,r,pos+.17],r*.44,trim,.24,12);
  b.rod([x,r,pos-.18],[x,r,pos+.18],r*.185,brightSteel,.71,8)
 })
}
function cab(add,x,C,w){
 add('bonnet',b=>{
  b.box(x,1.2,0,2.16,1.46,w*2,C,.81);
  b.box(x+.68,2.46,0,.793,1.23,w*2,C,.82);
  b.box(x-.37,2.37,0,1.3,1.04,1.94*w,glass,1.24);
  b.box(x,2.98,0,2.18,.23,w*2.04,C,.66);
  b.box(x-1.1,1.14,0,.11,.97,1.25,black,.18);
  for(let j=0;j<5;j++)b.box(x-1.162,.836+j*.16,0,.02,.04,1.21,alloy);
  for(let s of [-1,1]){
   b.box(x-1.026,2.39,w*.97*s,.082,1.24,.082,C);
   b.box(x-1.113,.815,w*.8*s,.12,.22,.346,0xffffca);
   b.box(x,1.52,w*s,2.12,.13,.034,brightSteel)
  }
 })
}
customModel(12,8.8,2.42,0xd83414,(add,C,w,l)=>{
 cab(add,-3.24,C,w);
 add('shell',b=>b.box(0,.77,0,l*2,.41,w*1.66,trim));
 add('roof',b=>{
  b.rod([-2,2.06,0],[4.18,2.06,0],1.128,0xdce2e9,.84,22);
  for(let x of [-1.95,-1.73,1.01,3.94,4.085])b.rod([x,2.06,0],[x+.084,2.06,0],1.166,railRed,.77,24);
  for(let s of [-1,1]){
   b.box(1.06,2.07,s*1.13,6.11,.31,.032,railRed);
   b.quad([.98,2.68,1.17*s],[.44,2.06,1.17*s],[.98,1.44,1.17*s],[1.52,2.06,1.17*s],yellow);
   b.box(.98,2.16,1.18*s,.13,.437,.02,black);b.box(.98,1.817,1.18*s,.121,.12,.02,black)
  }
  b.rod([1.1,3.16,0],[1.1,3.35,0],.41,railRed,.7,10)
 });
 wheels(add,[-3.1,2.29,3.47],.5,1.04)
});
customModel(13,8,2.44,0xffbc15,(add,C,w,l)=>{
 add('shell',b=>{
  b.box(0,1,0,7.96,1.31,2*w,C,.76);b.box(0,.44,0,8.09,.27,2*w,trim);
  b.box(0,2.14,0,7.97,1,2*w-.09,glass,1.3);
  for(let s of [-1,1]){
   for(let i=-4;i<=4;i++)b.box(i*.965,2.12,s*w,.101,1.26,.073,C);
   b.box(.2,1.32,s*w,7.45,.12,.087,trim);b.box(-2.23,1.446,s*(w+.04),.82,1.92,.038,glass)
  }
 });add('roof',b=>{b.box(0,2.72,0,8,.3,w*2,0xf8f5e5);b.box(.85,2.92,0,2.41,.2,1.27,alloy)});
 wheels(add,[-2.81,2.6],.477,w-.144)
});
customModel(14,6.55,2.95,0x6f803d,(add,C,w,l)=>{
 add('shell',b=>{
  b.box(0,.91,0,6.41,.862,2.73,C);b.box(0,1.416,0,5.936,.31,2.97,0x83924c);
  for(let s of [-1,1]){
   b.box(0,.586,1.211*s,6.31,1,.54,trim);
   for(let i=-3;i<=3;i++){
    let x=i*.862;b.rod([x,.566,1.39*s],[x,.566,1.517*s],.392,C,.52,10);
    b.rod([x,.566,1.518*s],[x,.566,1.556*s],.171,0x424432,.23,9)
   }
   for(let i=0;i<6;i++)b.box(i-2.55,1.327,s*1.435,.94,.56,.22,i%2?C:0x4e612d)
  }
 });
 add('roof',b=>{
  b.rod([0,1.44,0],[0,2.44,0],1.47,0x566838,.3,8,1.179);
  b.rod([.27,2.37,0],[.27,2.73,0],.535,C,.28,10);
  b.rod([-.91,2.16,0],[-4.687,2.55,.53],.172,0x4a562c,.3,10,.12);
  b.rod([-4.29,2.5,.48],[-4.74,2.56,.54],.206,trim,.3,10);
  b.rod([.84,2.26,.41],[1.12,3.38,.42],.026,black);
  b.box(.14,1.92,1.322,.69,.268,.067,0xebeee7)
 })
});
customModel(15,15.6,2.5,0xc4311a,(add,C,w,l)=>{
 add('shell',b=>{
  b.box(0,.73,0,15.6,.51,2.31,trim,.41);
  for(let s of [-1,1]){
   b.box(0,1.96,1.32*s,2.21,2.083,.095,0xffc410);
   for(let i=0;i<4;i++)b.rod([0,1.93,s*(1.41+i*.024)],[0,1.93,s*(1.42+i*.024)],.859-.211*i,i%2?0xfcce28:0xc82b18,.35,16)
  }
  for(let j=-3;j<=3;j++){
   b.box(j*2,1.276,0,1.975,.69,2.51,C,.81);b.box(j*2,1.803,0,1.975,.343,2.51,0xf1eee4,.66);
   b.box(j*2,2.451,0,1.975,1.09,2.37,C,.71);
   for(let s of [-1,1])b.box(j*2,2.41,s*1.19,1.641,.69,.07,glass,1.4)
  }
  for(let s of [-1,1]){
   b.box(s*7.33,1.728,0,1.07,1.776,2.475,C);
   b.box(s*7.232,2.41,0,1.14,1.013,2.34,glass,.84);
   for(let j=-3;j<4;j++)b.box(j*2+.959,2.4,s*1.218,.08,1.261,.043,0xf7ecce)
  }
  
 });
 for(let j of [-1,0,1])add('roof',b=>{
  b.box(j*5.16,3.057,0,5.146,.292,2.445,alloy,.59);b.box(j*5.16,3.255,0,1.93,.198,1.367,trim);
  for(let i=0;i<8;i++)b.box(j*5.16-.866+i*.246,3.377,0,.101,.058,1.26,alloy)
 });
 wheels(add,[-6.5,-5.27,5.27,6.5],.495,1.046)
});
function airplane(add,C,w,l,heli=false){
 add('shell',b=>{
  b.rod([-l*.722,1.359,0],[l*.833,1.36,0],.891,C,.72,12,heli?.182:.549);
  b.rod([-l*.722,1.359,0],[-l,1.36,0],.891,C,.74,12,.115);
  b.rod([-l*.818,1.69,0],[-l*.37,1.736,0],.545,glass,1.12,12,.732);
  b.tri([l*.52,1.46,0],[l,1.43,0],[l*.915,3.058,0],C);
  for(let s of [-1,1])b.rod([-.47,.787,.33*s],[-.37,.217,.723*s],.081,trim)
 });
 for(let s of [-1,1])add('wing',b=>{
  if(heli){
   b.rod([-.835,2.17,0],[-.835,2.71,0],.11,trim);
   b.box(-.835+s*1.953,2.727,s*.147,4,.071,.232,black);
   b.box(-.835,2.744,1.98*s,.231,.07,4,trim);
   b.box(-1.1,.123,.783*s,3.25,.154,.111,black)
  }else{
   b.quad([-1.93,1.31,.51*s],[1.764,1.31,.56*s],[2.09,1.431,w*s],[1.11,1.431,w*s],C,.66);
   b.rod([-.32,1.092,1.77*s],[1.901,1.094,1.77*s],.324,trim,.73,10);
   b.tri([l*.53,1.434,0],[l*.95,1.48,2*s],[l*.93,1.49,0],railRed)
  }
 })
}
customModel(16,9.5,8.1,0xbacde2,airplane);
customModel(17,6,2.41,0x16849f,(add,C,w,l)=>{
 add('shell',b=>{b.box(0,1.19,0,5.96,2.37,2.357,C,.29);
  for(let s of [-1,1])for(let j=0;j<20;j++)b.box(-2.849+j*.3,1.19,s*1.201,.095,2.31,.094,C,.55)});
 add('roof',b=>b.box(0,2.41,0,6.09,.128,2.49,0x17647a));
 for(let s of [-1,1])add('door',b=>{b.box(s*3,1.25,0,.083,2.27,2.39,C);for(let k of [-1,1])b.box(s*3.068,1.24,k*.63,.068,2.19,.081,alloy)})
});
for(let id of [18,19])customModel(id,2.31,.71,id===18?railRed:0x05cba8,(add,C)=>{
 add('shell',b=>{
  for(let [a,h,x,y] of [[-.83,.36,-.543,1.3],[-.64,.984,.11,.383],[.11,.383,.829,.36],[.83,.36,.52,1.014],[.52,1.014,-.641,.94],[.11,.383,.516,.95]])b.rod([a,h,0],[x,y,0],.049,C);
  b.box(.493,1.06,0,.456,.093,.251,black);b.box(-.536,1.27,0,.107,.06,.68,trim);
  if(id===18){b.box(.031,.652,0,.74,.532,.503,trim);b.rod([-.38,.987,0],[.21,.955,0],.25,C,.77,9)}
 });
 for(let x of [-.82,.82])add('wheel',b=>{
  for(let i=0;i<14;i++){
   let p=a=>[x+.35*cos(a),.36+.35*sin(a),0];
   b.rod(p(i*TAU/14),p((i+1)*TAU/14),id===18?.071:.024,black,.12,4);
   b.rod([x,.36,0],p(i*TAU/14),.009,alloy,.5,3)
  }
 })
});
customModel(20,5.4,3.6,0x426c8d,(add,C,w,l)=>{
 for(let j=0;j<3;j++)add(['shell','bonnet','roof'][j],b=>{
  for(let i=0;i<3;i++){
   let y=(j*3+i)*.84;b.box(0,y+.42,0,5.3,.84,3.48,C,.76);b.box(0,y+.753,0,5.38,.112,3.55,alloy);
   for(let s of [-1,1])for(let q=-3;q<=3;q++)b.box(q*.719,y+.39,s*1.77,.511,.457,.053,(q+i+j)%3?glass:0xffde83,.8)
  }
 })
});
customModel(21,11.4,3.44,0x183854,(add,C,w,l)=>{
 add('shell',b=>{b.rod([-4.52,1.257,0],[4.885,1.25,0],1.51,C,.39,8);b.rod([-4.52,1.257,0],[-5.75,1.76,0],1.519,C,.36,8,.35);b.box(0,2.44,0,10.23,.37,w*2,railRed)});
 add('roof',b=>{b.box(3.291,3.381,0,2.19,1.584,2.9,0xf1eee9);b.box(3.291,3.86,0,2.28,.45,3.15,glass);b.rod([3.45,4.08,0],[3.45,5.234,0],.441,railRed)});
 for(let i=0;i<3;i++)add('door',b=>b.box(-3.374+i*1.95,3.164,0,1.85,1.112,2.74,[yellow,0x008da4,railRed][i]))
});
customModel(22,6.9,2.6,0xc54322,(add,C)=>{
 for(let s of [-1,1])add('door',b=>{
  b.box(s*1.21,.44,.21,1.54,.81,2.32,trim);b.rod([s*1.21,.72,0],[s*.807,3.178,0],.716,C,.64,7);
  b.box(s*2.37,4.276,0,1.63,1.55,2.13,C,.69);b.rod([s*2.58,4.183,0],[s*2.838,2.046,.718],.586,trim,.27,8)
 });
 add('shell',b=>{b.box(0,3.96,0,3.1,2.08,2.15,trim);b.rod([0,3.919,.61],[0,3.92,1.217],.681,yellow,.56,12)});
 add('roof',b=>{b.box(0,5.56,0,1.83,1.2,1.73,C);b.box(0,5.65,.922,1.51,.33,.13,0x44faff)})
});
customModel(23,8.8,2.52,0xeab126,(add,C,w,l)=>airplane(add,C,w,l,true));
customModel(24,8.4,2.5,0xffa011,(add,C,w,l)=>{
 cab(add,-2.96,C,w);wheels(add,[-3,1.94,3.15],.497,1.06);
 add('shell',b=>{b.box(0,.91,0,8.411,.551,2.365,trim);b.box(1.21,1.676,0,3.513,.988,2.199,C)});
 add('roof',b=>{
  b.rod([2,2.13,0],[-3.95,5.55,0],.57,C,.63,5,.211);b.rod([1.13,2.1,.29],[-2.29,4.35,.29],.22,alloy,.61,8);
  b.rod([-3.95,5.55,0],[-3.95,3.51,0],.051,black);b.box(-3.95,3.482,0,.42,.52,.13,trim)
 })
});
customModel(25,5.03,4.11,0x5a4032,(add,C)=>{
 for(let j=0;j<5;j++)add(j?'bonnet':'shell',b=>{
  let x=1.2*cos(j*1.32),y=1.762+sin(j*1.32);
  b.rod([x-.63,y-.61,-.4],[x+.62,y+.57,.3],1.393,C,.25,6,1.21);
  b.rod([x-.735,y-.59,-.4],[x+.52,y+.52,.31],1.401,0xff6611,.4,6,1.224)
 })
});
function borrow(id,x,s,yaw=0){
 let c=pool.find(p=>!p.used&&p.id===id);
 if(!c){
  const a=models[id],root=new T.Group(),whole=a.whole.clone(),proxy=a.proxy.clone(),shadow=a.shadow.clone();
  root.add(whole,proxy,shadow);root.rotation.order='YXZ';scene.add(root);
  c={...a,root,whole,proxy,shadow,parts:[]};pool.push(c)
 }
 Object.assign(c,{used:true,hit:false,age:-1,x,s,yaw,baseX:x,sway:0,boss:false,chain:false,row:null,field:null});
 c.root.visible=c.whole.visible=true;c.proxy.visible=false;c.root.position.set(x,floorY(x)+.02,-s);c.root.rotation.set(0,yaw,0,'YXZ');
 cars.push(c);return c
}
function prepareWreck(c){
 if(!c.used||c.parts.length)return;
 c.parts=models[c.id].parts.map(p=>{
  const node=p.node.clone();node.geometry=p.node.geometry.clone();node.visible=false;c.root.add(node);
  return {...p,node,bent:null,fixed:false,free:false}
 })
}
function recycle(c){
 c.root.visible=c.used=false;
 for(let p of c.parts){if(p.node.parent!==c.root)c.root.add(p.node);p.node.visible=false;p.node.position.set(0,0,0);p.node.quaternion.identity();p.free=p.fixed=false}
}

