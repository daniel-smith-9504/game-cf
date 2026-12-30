'use strict';
const rubber=0x101117, trim=0x23242b,black=0x080b10,glass=0x0c1822,alloy=0xbac7d3,brightSteel=0xe0e7ee,red=0xe31418;
const cars=[], kinds=[
 // stage, model, offset, body, roof, accent, yaw, length, width, height
 [0,'rally',2.12,0x191c1b,0xff1622,0xffc325,-.04,4.48,1.86,1.34],
 [1,'saloon',-.37,0x007bc2,0x111622,0x0085d1,.068,4.9,1.93,1.4],
 [2,'spider',-1,0xf5f4ed,black,0xe62c1f,-.055,3.74,1.72,1.18],
 [3,'gt',.16,0xfaf9f1,0xfdfcf2,0x1451db,-.045,4.55,1.95,1.25],
 [4,'classic',-.62,0x4b5d70,0x293440,0x989fa4,.048,5.15,2.04,1.49],
 [5,'gt',1.73,0xece7df,0xfcf4ee,0xe42d28,-.16,4.52,1.89,1.35],
 [5,'rally',2.01,0xe02212,0xfcbb15,0xffdb14,-.13,4.53,1.85,1.33],
 [6,'estate',.78,0x092ec5,0x1139d9,0x101123,.074,5.01,1.96,1.53],
 [7,'muscle',-.08,0xffce15,0xffdc21,0x121218,-.047,4.88,1.94,1.35],
 [8,'van',.62,0xffdf37,0x17161d,0x151820,.31,5.2,2.04,1.84],
 [9,'gt',-.63,0xffffff,black,0xe10531,.08,4.76,1.98,1.21],
 [10,'truck',1.28,0xfffbef,0xfffbef,0xa62216,-.046,8.48,2.48,3.69]
];
function wheel(b,x,y,z,r,side,style){
 const drum=(s,t,r,c,g=.2,n=20,r2=r)=>b.rod([x,y,z+s*side],[x,y,z+t*side],r,c,g,n,r2);
 drum(-.166,.09,r,rubber,.015,24);drum(.092,.134,r,rubber,.015,24,r*.89);
 drum(.133,.139,r*.79,0x202127,.1,24);drum(.139,.148,r*.684,alloy,1,24);drum(.148,.151,r*.612,0x101218,.12);
 drum(.152,.155,r*.44,0x565961,.22,16);
 b.box(x-r*.35,y,z+side*.16,r*.185,r*.51,.012,0xda3020);
 for(let i=0,n=style==='van'?12:7;i<n;i++){
  let a=i*TAU/n;
  const p=(a,l)=>[x+r*l*cos(a),y+r*l*sin(a),z+side*(.173-l*.026)];
  b.quad(p(a-.3,.145),p(a+.28,.15),p(a+.27,.66),p(a+.08,.66),style==='gt'?0x575c66:alloy,1.4)
 }
 drum(.156,.179,r*.182,brightSteel,.95,10);drum(.18,.182,r*.112,trim,.44,10)
}
function joinParts(parts){
 const values=new Batch();
 for(let part of parts){
  let b=part.batch,k=values.p.length/3;
  for(let n of b.i)values.i.push(k+n);
  for(let s of ['p','c','g'])for(let n of b[s])values[s].push(n);
  let g=part.node.geometry;
  g.computeBoundingBox();let center=g.boundingBox.getCenter(V());
  part.center=center;part.base=g.attributes.position.array.slice();
  part.size=g.boundingBox.getSize(V());part.batch=null
 }
 return values.mesh()
}
function makeDistant(parts,truck,w,r,f,back){
 const b=new Batch();
 for(let part of parts){
  if(['wheel','cabin','door'].includes(part.name))continue;
  let p=part.batch,k=b.p.length/3;
  for(let i of p.i)b.i.push(i+k);
  for(let s of ['p','g','c'])for(let n of p[s])b[s].push(n)
 }
 for(let x of truck?[f,back,back+1.27]:[f,back]){
  for(let s of [-1,1]){
   b.rod([x,r,s*(w-.25)],[x,r,s*w],r,black,.1,10);
   b.rod([x,r,s*w],[x,r,s*(w+.016)],r*.6,0x697078,.41,8)
  }
 }
 let proxy=b.mesh(frameMat);proxy.receiveShadow=proxy.castShadow=proxy.visible=false;
 return proxy
}
function makeCar(config,id){
 const [idx,kind,cx,body,roof,accent,yaw,L,Wd,Ht]=config;
 const root=new T.Group(),parts=[], x1=cx,z=-stops[idx]+(id===6?-1.16:id===5?1.15:0),height=floorY(cx);
 root.position.set(x1,height+.02,z);root.rotation.order='YXZ';root.rotation.y=yaw;
 const add=(name,fn)=>{
  let b=new Batch();fn(b);
  let node=b.mesh();node.visible=false;node.frustumCulled=false;
  parts.push({node,batch:b,name});root.add(node)
 };
 const w=Wd*.5, l=L*.5, long=kind==='van'||kind==='estate',sedan=kind==='saloon'||kind==='classic'||long,open=kind==='spider',truck=kind==='truck',stripe=['rally','muscle','gt'].includes(kind);
 const R=truck?.52:long?.378:Ht<1.3?.323:.348, f=truck?-l+1.27:-l*.642,back=truck?l-2.23:l*.64;
 const belt=truck?1.48:min(.98,Ht*.621),rc=Ht*.99, roof1=long?-.51:sedan?-.43:-.33,roof2=long?l-.32:sedan?.78:.58,wind=-l*(long?.71:sedan?.567:.593), tail=long?l-.13:l*.66;
 if(config[10])config[10](add,body,w,l);
 else if(!truck){
  let stations=[-l,-l+.09,-l+.23,wind,roof1,roof2,tail,0,l-.22,l-.08,l];
  for(let a of [f,back])for(let i=0;i<=12;i++)stations.push(a+(R+.058)*cos(PI*i/12));
  stations=Array.from(new Set(stations)).sort((a,b)=>a-b);
  function dims(x){
   let front=1-smooth(-l,-l+.51,x),rear=smooth(l-.4,l,x);
   let v=w*(1-.16*front-.13*rear)-.018*cos(3*x);
   let h=belt-.169*front-.053*rear+.039*sin(x*1.14)+.036*exp(-((x-f)**2)/.24);
   let delta=min(abs(x-f),abs(x-back));
   let bottom=delta<=R+.054?.335+sqrt(max(0,(R+.054)**2-delta**2)):.16;
   return {v,h,bottom}
  }
  function shoulder(x,side,t=0){let {v,h}=dims(x);return [x,h+.027-t,(v-.066)*side]}
  // A continuous body at rest, with a seam through the cabin for two independent wrecks.
  for(const end of [-1,1])add('frame',b=>{
   b.box(end*(L-.3)*.25,.187,0,(L-.3)*.5,.124,Wd*.76,black,.05);
   b.box(end*L*.1025,.29,0,L*.205,.22,Wd*.92,trim,.05);
   b.box(end*.16,.41,0,.18,.204,Wd*.81,0x43464b);
   b.box(end*.019,.36,0,.04,.28,Wd*.88,trim,.26);
   for(let s of [-1,1]){
    const section=x=>{
     let {v,h,bottom:y}=dims(x);
     return [[x,y,(v-.043)*s],[x,y+(h-y)*.28,(v-.006)*s],[x,y+(h-y)*.78,(v+.01)*s],[x,h-.025,(v-.001)*s],shoulder(x,s),[x,h+.026,(v-.139)*s],[x,y+.02,(v-.116)*s]]
    };
    for(let i=1;i<stations.length;i++){
     if((stations[i-1]+stations[i])*end<0)continue;
     let a=section(stations[i-1]),d=section(stations[i]);
     for(let j=0;j<6;j++){
      let cc=j===0&&stripe?accent:j===5?black:body;
      b.quad(a[j],d[j],d[j+1],a[j+1],cc,j===5?.11:.85)
     }
     if(d[0][1]>.2)b.rod(a[0],d[0],.014,trim,.28,4)
    }
    b.box(end*(back-f-.6)/4,.151,s*(w-.025),(back-f-.6)/2,.077,.093,stripe?accent:trim,.47);
    for(let x of sedan?[wind+.2,.27,tail-.15]:[wind+.02,.67]){
     x=clamp(x,f+.45,back-.43);
     if(x*end<0)continue;
     b.rod([x,.23,s*(w-.002)],[x+.04,belt-.016,s*(w+.005)],.009,trim,.1,4)
    }
    if(stripe&&end===-1){
     let d=s*(w+.025);
     b.quad([-.87,.29,d],[.97,belt-.08,d],[.95,belt-.22,d],[-.91,.25,d],accent,.42);
     b.quad([-.89,.33,d],[.6,belt-.08,d],[.46,belt-.07,d],[-.86,.4,d],kind==='gt'?black:red,.42);
     if(kind==='rally'){b.box(-.28,.53,d,.55,.235,.012,brightSteel);for(let j=0;j<3;j++)b.box(-.4+j*.12,.53,d+s*.012,.06,.169,.015,black)}
    }
   }
   let x=end<0?f:back;
   b.rod([x,R,-w+.18],[x,R,w-.18],.076,black,.1);
   // Cast engine, cooling fins and exhaust
   if(end<0){
    b.box(f,.43,0,.84,.36,1.04,trim,.24);b.box(f+.03,.635,0,.49,.113,.79,0x6a7279,.56);
    for(let j=0;j<6;j++)b.box(f+.03,.696,-.33+j*.132,.454,.018,.039,alloy,.8);
    b.box(-l+.18,.397,0,.16,.36,Wd*.83,black)
   }else{
    b.box(l-.32,.41,0,.44,.42,Wd*.74,trim);
    b.rod([l-.2,.197,.57],[l+.06,.197,.57],.069,0x949a9d,.83,10)
   }
  });
  // A crown across each lid catches sky reflections as the sheet metal folds.
  for(let isRear of [0,1])add(isRear?'trunk':'bonnet',b=>{
   let x0=isRear?tail:-l,x1=isRear?l:wind;
   let grid=(x,z)=>{
    let {h,v}=dims(x);return [x,h+.033+.041*(1-z*z),z*(v-.074)]
   };
   for(let j=0;j<6;j++)for(let p of [[-1,-.72],[-.72,-.345],[-.345,-.07],[-.07,.07],[.07,.345],[.345,.72],[.72,1]]){
    let x=mix(x0,x1,j/6),u=mix(x0,x1,(j+1)/6),[a,d]=p;
    let racing=stripe&&abs(d+a)>.2&&abs(d+a)<.62;
    b.quad(grid(x,a),grid(u,a),grid(u,d),grid(x,d),racing?accent:kind==='rally'?red:body,.91)
   }
   if(!isRear&&kind==='gt')for(let s of [-1,1])for(let j=0;j<4;j++){
    let x=-l+.61+j*.069,[,y,z]=grid(x,.57*s);b.box(x,y+.012,z,.03,.02,.26,black)
   }
  });
  add('cabin',b=>{
   b.box(wind+.19,belt-.19,0,.367,.32,Wd*.78,black,.05);
   for(let s of [-1,1]){
    let cc=stripe||open?0x8e171d:0x302a29;
    b.box(0,.48,s*.383,.582,.18,.53,cc,.075);
    b.box(.266,belt-.05,s*.386,.16,.576,.514,cc,.05);
    b.box(.27,belt+.249,s*.382,.172,.221,.315,black,.035);
    b.box(.264,belt-.06,s*.383,.184,.45,.357,trim,.05);b.box(.142,.51,s*.376,.429,.176,.333,0x882c20,.14)
   }
   b.rod([wind+.23,belt-.06,.39],[wind+.455,belt+.072,.396],.12,black,.1,14,.153);
   b.box(.027,.592,0,.89,.14,.197,trim,.3)
  });
  let topW=w*(long?.837:.755);
  function post(x,y,z,x2,y2,z2){return [[x,y,z],[x2,y2,z2]]}
  for(let s of [-1,1]){
   add('door',b=>{
    const A=shoulder(wind,s),B=[roof1,rc-.035,s*topW],C=[roof2,rc-.045,s*topW],D=shoulder(tail,s);
    let c0=shoulder(min(.67,back-.48),s),c1=shoulder(max(wind,f+.416),s);
    for(let p of [c0,c1])p[2]=s*(w-.012);
    b.quad(c0,c1,[c1[0],.255,s*(w-.029)],[c0[0],.255,s*(w-.029)],body,.75);
    b.rod(A,D,.025,kind==='saloon'?brightSteel:trim,.88);
    b.rod(A,B,.046,body,.88);
    if(!open){
     b.rod(B,C,.04,body,.92);
     b.rod(C,D,long?.076:.094,body,.8);
     b.rod([.24,belt+.014,s*(w-.058)],[.235,rc-.044,s*topW],.044,black,.24)
    }
    b.box(.396,belt-.099,s*(w+.02),.211,.035,.048,kind==='classic'?alloy:trim,.7);
    b.rod([wind+.241,belt+.047,s*(w-.064)],[wind+.284,belt+.11,s*(w+.133)],.028,black);
    b.box(wind+.3,belt+.134,s*(w+.105),.124,.101,.198,body,.84)
   });
   if(!open)add('glass',b=>{
    let A=shoulder(wind,s),B=[roof1,rc-.035,s*topW],C=[roof2,rc-.045,s*topW],D=shoulder(tail,s);
    const p=(t,j)=>{
     let a=mix(A[0],D[0],t),u=mix(B[0],C[0],t),z=mix(A[2],D[2],t);
     return [mix(a,u,j),mix(mix(A[1],D[1],t),mix(B[1],C[1],t),j),mix(z,s*topW,j)+s*.054*sin(PI*t)*sin(PI*j)]
    };
    for(let i=0;i<6;i++)for(let j=0;j<3;j++)b.quad(p(i/6,j/3),p((i+1)/6,j/3),p((i+1)/6,(j+1)/3),p(i/6,(j+1)/3),glass,1.05)
   })
  }
  for(let rear of open?[false]:[false,true])add('glass',b=>{
   let a=rear?tail:wind,d=rear?roof2:roof1;
   function p(t,k){let [x,y,z]=shoulder(a,k);return [mix(x,d,t),mix(y+.039*(1-k*k),rc-.022*k*k,t),mix(z,k*topW,t)]}
   for(let i=-3;i<3;i++)b.quad(p(0,i/3),p(1,i/3),p(1,(i+1)/3),p(0,(i+1)/3),glass,1.26);
   if(open)b.rod(p(1,-1),p(1,1),.032,trim)
  });
  if(!open)add('roof',b=>{
   const grid=(x,z)=>[mix(roof1,roof2,x),rc+.048*sin(x*PI)-.039*z*z,z*topW];
   for(let i=0;i<6;i++)for(let j=-6;j<6;j++){
    let cc=stripe&&abs(j+.5)<2?accent:roof;
    b.quad(grid(i/6,j/6),grid(i/6,(j+1)/6),grid((i+1)/6,(j+1)/6),grid((i+1)/6,j/6),cc,.95)
   }
  });
  for(let s of [-1,1])add('bumper',b=>{
   let x=l*s, {h,v}=dims(x);
   b.box(x,.25,0,.119,.149,2*v,body,.9);
   b.box(x,.165,0,.16,.048,2*v+.083,trim,.21);
   b.box(x,.414,0,.098,.231,v*1.97,body,.76);
   b.box(x,h-.066,0,.08,.21,v*2,body,.72);
   b.box(x+s*.07,h-.11,0,.075,.203,v*.93,s<0?black:body,.3);
   b.box(x+s*.068,.365,0,.073,.126,v*.97,black,.35);
   for(let j=0;j<5;j++)b.box(x+s*.108,h-.196+j*.041,0,.017,.011,v*.922,j===4?brightSteel:trim,.65);
   b.box(x+s*.125,.385,0,.02,.118,.4,0xf9eed6,.2);
   for(let j=-3;j<=3;j++)b.box(x+s*.139,.392,j*.043,.008,.058,.021,black,.1);
   for(let k of [-1,1]){
    let a=s<0?0xdeefff:0xe9040a;
    b.box(x+s*.057,h-.057,k*v*.753,.061,.16,v*.481,black,.42);
    b.box(x+s*.094,h-.05,k*v*.753,.026,.102,v*.435,a,1);
    b.box(x+s*.113,h-.07,k*v*.916,.021,.097,.061,0xff9520,.79);
    let lamp=(u,t)=>[x-s*u,h-.117+.155*t+u*(s===-1?.236:.09),k*(v+.018+u*.519)];
    b.quad(lamp(0,0),lamp(.316,.38),lamp(.307,1),lamp(0,.94),a,.8);
    b.rod(lamp(.025,.82),lamp(.29,.91),.015,s<0?0xffffff:0xfe321d,.96);
    b.rod(lamp(.01,0),lamp(.26,.28),.013,trim,.5);
    b.box(x+s*.09,.335,k*v*.756,.028,.131,v*.341,black,.17);
    b.box(x+s*.105,.326,k*v*.716,.018,.044,.114,s<0?brightSteel:red,.61)
   }
  });
  if(kind==='gt'||kind==='rally')add('wing',b=>{
   for(let s of [-1,1]){
    b.rod([l-.23,belt,s*.511],[l-.121,belt+.311,s*.511],.037,trim);
    b.box(l-.111,belt+.324,w*s,.28,.124,.031,trim,.51)
   }
   b.box(l-.111,belt+.322,0,.251,.044,Wd,black,.75)
  });
 }else buildTruck(add,body,w,l);
 if(!config[10])for(let X of truck?[f,back,back+1.27]:[f,back]){
  for(let s of [-1,1])add('wheel',b=>wheel(b,X,R,s*(w-.127),R,s,kind))
 }
 let proxy=config[10]?null:makeDistant(parts,truck,w,R,f,back),whole=joinParts(parts);if(!proxy){proxy=new T.Mesh(whole.geometry,frameMat);proxy.visible=false};root.add(whole,proxy);scene.add(root);
 let shadow=shade(L*1.37,Wd*1.45,.91);shadow.position.y=.02;root.add(shadow);
 const car={id,idx,kind,root,whole,proxy,parts,x:cx,s:-z,yaw,L,w,truck,body,accent,hit:false,shadow};
 cars.push(car)
}

function buildTruck(add,body,w,l){
 const cab=-l+1.31;
 add('chassis',b=>{
  for(let s of [-1,1]){
   b.box(0,.71,s*.456,l*2,.39,.181,0x5a241c,.51);
   b.box(.11,.944,s*.456,2*l,.093,.212,trim,.25);
   b.rod([-.16,.599,s*.891],[1.15,.599,s*.891],.323,alloy,.78,16);
   for(let x of [.066,.895])b.rod([x,.599,s*.89],[x+.072,.599,s*.89],.337,trim,.26,16);
   b.box(-.88,.666,s*.84,1.26,.56,.692,trim,.34);
   b.box(-.847,.717,s*1.188,1.22,.071,.028,alloy,.83);
   b.box(-.96,1.036,s*.89,1.421,.107,.634,red,.51)
  }
  for(let x of [-2.97,2,3.26]){
   b.rod([x,.5,-1.1],[x,.5,1.1],.137,trim);b.box(x,.52,0,.46,.391,.831,black);
   b.box(x,.89,0,.206,.121,1.729,0x4c3634)
  }
  b.box(2.49,1.09,0,1.52,.16,1.4,trim,.36);b.rod([2.46,1.1,0],[2.46,1.29,0],.515,black,.32,14)
 });
 add('shell',b=>{
  b.box(cab,1.407,0,2.63,.67,2.27,0x92231c,.6);
  b.box(cab-.14,1.889,0,2.45,.53,2.337,body,.79);
  b.box(cab+1.08,2.62,0,.194,1.63,2.329,body,.7);
  b.box(cab+.29,2.3,.512,.451,.787,.531,trim);
  b.box(cab+.29,2.3,-.512,.451,.787,.531,trim);
  for(let s of [-1,1]){
   b.rod([cab-1.27,2.099,s*1.13],[cab-.966,3.136,s*1.13],.076,body,.82);
   b.box(cab+1.337,2.22,s*1.004,.13,2.16,.143,black)
  }
 });
 add('roof',b=>{
  b.box(cab+.05,3.176,0,2.256,.224,2.42,body,.71);
  b.box(cab+.33,3.398,0,1.651,.26,2.326,body,.77);
  b.quad([cab-1.039,3.215,-1.19],[cab-.492,3.54,-1.161],[cab-.492,3.54,1.161],[cab-1.039,3.215,1.19],body,.78);
  b.box(cab-.049,3.556,0,.66,.058,1.18,alloy,.9);
  for(let j=-2;j<=2;j++)b.box(cab-1.098,3.22,j*.451,.104,.072,.143,0xf4971c,.74)
 });
 add('glass',b=>b.quad([cab-1.26,2.093,-1.11],[cab-.965,3.137,-1.11],[cab-.965,3.137,1.11],[cab-1.26,2.093,1.11],glass,1.52));
 add('bumper',b=>{
  b.box(-l-.08,.754,0,.305,.58,2.47,body,.71);
  b.box(-l-.163,1.454,0,.134,1.214,2.241,body,.83);
  b.box(-l-.238,1.44,0,.06,1.211,1.473,black);
  for(let i=0;i<10;i++)b.box(-l-.28,.944+i*.117,0,.04,.026,1.45,alloy,.8);
  for(let s of [-1,1])b.box(-l-.221,.746,.942*s,.083,.235,.461,0xe3eeff,.96);
  b.box(-l-.223,.56,0,.156,.168,1.82,black)
 });
 for(let s of [-1,1]){
  add('door',b=>{
   b.box(cab-.128,1.795,s*1.184,2.236,.847,.095,body,.76);
   b.box(cab-.112,1.717,s*1.235,2.19,.13,.024,0xba1a0c,.65);
   b.box(cab+.756,2.616,s*1.13,.521,1.055,.105,body,.7);
   b.box(cab+.334,2.566,s*1.15,.103,1.151,.096,trim);
   b.box(cab+.156,2.036,s*1.256,.27,.086,.06,black);
   for(let j=0;j<5;j++)b.box(cab+.779,2.704-j*.076,s*1.197,.27,.032,.024,trim,.77);
   b.box(cab-.393,1.957,s*1.245,.73,.168,.029,0x9e1511,.67);
   for(let j=0;j<3;j++)b.box(cab-.636+j*.181,1.96,s*1.263,.073,.105,.02,0xffe2ae,.45);
   b.rod([cab-.885,2.265,s*1.15],[cab-1.17,2.849,s*1.493],.044,black);
   b.box(cab-1.11,2.652,s*1.498,.167,.392,.151,trim);
   for(let j=0;j<3;j++)b.box(cab+.855,.64+.24*j,s*1.093,.685,.093,.393,alloy,.84)
  });
  add('glass',b=>b.quad([cab-1.23,2.19,s*1.144],[cab-.956,3.115,s*1.144],[cab+.316,3.115,s*1.144],[cab+.316,2.19,s*1.144],glass,1.244))
 }
}
kinds.forEach(makeCar);


