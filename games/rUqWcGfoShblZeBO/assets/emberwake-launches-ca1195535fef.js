// Eight gun foundations around an octagonal caisson. The timber between them
// stays part of the cuttable hull mesh. No second floor across a breach.
const platformBackingMaterials=new WeakMap();
// Circular steam battery. The outer bulwark follows the fixed caisson;
// each rotating assembly is carried by the original turntable.
function fitRoundBattery(group,plan,deck,{T,piece,box,skinDetail}){
 const y=plan.deck,iron=0x35424c,tar=0x1d252b,ash=0x546169,ivory=0xede7d6,white=0xfffaeb,
 brass=0xc59450,wood=0xa37246,oak=0x59372b,rust=0x872d23,glass=0x152935,black=0x10161c;
 const pi=Math.PI,tau=2*pi,V=(...a)=>new T.Vector3(...a);
 const cylinder=(r,h,n=24)=>new T.CylinderGeometry(r,r,h,n);
 function part(parent,label,g,t,x,h,z){
  const m=piece(parent,g,t,x,h,z);m.name=label;return m
 }
 // A single mesh per breakable assembly, including its stays and trim.
 function detail(m,base,build){
  skinDetail(m,base,(b,p,add)=>{
   function wire(t,a,d,r=.011,n=5){
    const line=V(...d).sub(V(...a)),mid=V(...a).addScaledVector(line,.5);
    const g=new T.CylinderGeometry(r,r,line.length(),n,1,r<.025);
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0),line.normalize()));
    add(g,t,...mid.toArray())
   }
   function rim(t,r,h,w,n=48,start=0,arc=tau){
    add(new T.TorusGeometry(r,w,5,n,arc),t,0,h,0,-pi/2,0,start)
   }
   function ring(t,r1,r2,h,n=48){
    add(new T.RingGeometry(r1,r2,n),t,0,h,0,-pi/2)
   }
   build(b,p,add,wire,rim,ring)
  })
 }
 // The base contains no full-width plate over the damageable deck.
 const drum=part(deck,'圆形炮廓',new T.CylinderGeometry(1.43,1.48,.413,48),ivory,0,y+.207,0);
 drum.userData.footprint=[1.34,1.34];
 detail(drum,ivory,(b,p,add,wire,rim,ring)=>{
  p(iron,0,.206,0,1.487,.064,48);
  rim(brass,1.473,-.103,.013);
  ring(ash,.72,1.45,.24);
  for(let i=0;i<32;i++){
   const a=i*tau/32,dx=Math.sin(a),dz=Math.cos(a);
   wire(iron,[dx*1.451,.025,dz*1.451],[dx*1.464,.025,dz*1.464],.079,10);
   // Dark ports on the curved panels.
   b(glass,dx*1.466,.027,dz*1.466,.094,.092,.024,0,a);
   if(i%2===0)wire(ivory,[dx*1.416,.232,dz*1.416],[dx*1.416,.451,dz*1.416],.014)
  }
  rim(white,1.416,.45,.015);rim(ivory,1.416,.348,.01);
  for(const sign of [-1,1]){
   for(let k=0;k<5;k++)b(k%2?ash:iron,sign*.23,-.151+k*.082,1.83-k*.085,.426,.067,.107);
   wire(ivory,[sign*.449,-.047,1.89],[sign*.449,.389,1.463],.017)
  }
 });
 const well=part(drum,'中央露炮座',cylinder(.789,.225,40),iron,0,.348,0);
 detail(well,iron,(b,p,add,wire,rim,ring)=>{
  p(tar,0,.125,0,.721,.038,40);
  rim(white,.769,.163,.074,40);
  ring(white,.72,.829,.191,40);
  rim(brass,.8,-.029,.018);
  for(let i=0;i<24;i++){
   const a=i*tau/24;
   b(ash,.658*Math.sin(a),.198,.658*Math.cos(a),.035,.138,.046,0,a)
  }
  for(const s of [-1,1]){
   b(iron,s*.206,.229,-.054,.34,.134,.833);
   for(const side of [-1,1])b(ash,s*.206+side*.123,.342,-.047,.053,.226,.567);
   // Capped display tubes on chocks, never registered as firing slots.
   const x=s*.206;
   wire(tar,[x,.37,-.429],[x,.541,.944],.092,12);
   wire(iron,[x,.37,-.429],[x,.45,.212],.126,12);
   for(const z of [-.32,.174,.883]){
    const h=.37+.125*(z+.429);
    wire(z<.5?ash:brass,[x,h,z],[x,h+.007,z+.055],z<.5?.14:.104,12)
   }
   wire(oak,[x,.541,.938],[x,.544,.965],.095,12);
   b(brass,x,.335,-.469,.145,.123,.052)
  }
 });
 for(const s of [-1,1]){
  // The narrow catwalks sit between adjacent open gun foundations.
  const a=s*3*pi/8,walk=part(drum,'侧翼栈桥',new T.BoxGeometry(.224,.052,1.34),ash,2.059*Math.sin(a),.213,2.059*Math.cos(a));
  walk.rotation.y=a;
  detail(walk,ash,(b,p,add,wire)=>{
   for(const x of [-.103,.103]){
    for(let i=0;i<5;i++){
     const z=-.661+i*.332;
     b(ivory,x,.1,z,.018,.16,.018);
     if(i<4)wire(iron,[x,-.023,z],[x,-.154,z+.329],.016)
    }
    b(white,x,.177,0,.019,.021,1.355);
    b(ivory,x,.09,0,.015,.014,1.355);
    b(iron,x,-.149,0,.022,.027,1.332)
   }
   b(ivory,0,.176,.661,.219,.023,.021)
  });
  // Tall paired funnels, with an open soot-black lip and a collar bolted to the deck.
  const stack=part(drum,'蒸汽烟囱',cylinder(.231,.247,20),ivory,s*1.061,.352,-.218);
  detail(stack,ivory,(b,p,add,wire,rim,ring)=>{
   const pipe=new T.CylinderGeometry(.157,.184,1.052,24,1,true);
   add(pipe,ash,0,.624,0);
   p(iron,0,.152,0,.195,.069,20);
   add(new T.CylinderGeometry(.162,.167,.248,24,1,true),tar,0,1.044,0);
   const throat=new T.LatheGeometry([new T.Vector2(.141,1.17),new T.Vector2(.141,.952)],24);
   add(throat,black);p(black,0,.948,0,.15,.014,24);
   ring(iron,.14,.165,1.168,24);rim(iron,.157,1.166,.013,24);
   for(const [h,r] of [[.355,.183],[.876,.169],[.927,.169]])rim(h===.927?brass:iron,r,h,.012,24);
   for(const z of [-1,1])wire(tar,[0,.968,z*.142],[s*.111,-.103,z*.619],.009);
   b(iron,0,.496,-.188,.08,.76,.035);
   for(let k=0;k<8;k++)b(0xadbabb,0,.207+k*.089,-.211,.131,.014,.023)
  });
  for(const [x,z,r] of [[.991,.341,.108],[.655,-.824,.082]]){
   const vent=part(drum,'鹅颈通风筒',cylinder(r,.303,12),ivory,s*x,.389,z);
   detail(vent,ivory,(b,p,add,wire,rim,ring)=>{
    add(new T.SphereGeometry(r,12,6),ivory,0,.151,0);
    add(new T.CylinderGeometry(r*1.24,r,r*1.38,12),white,0,.152,.069,pi/2);
    p(rust,0,.152,.07+r*.703,r*.97,.016,12,pi/2);
    add(new T.TorusGeometry(r*1.118,.014,4,12),white,0,.152,.08+r*.69,0)
   });
   vent.rotation.y=s*.31
  }
  const skiff=part(drum,'舢板',new T.CylinderGeometry(.155,.085,.134,12),ivory,s*1.496,.001,-.604);
  detail(skiff,null,(b,p,add,wire)=>{
   const hull=new T.CylinderGeometry(.149,.085,.15,14);hull.scale(1,1,3.18);
   add(hull,ivory,0,0,0);
   const cover=cylinder(.135,.02,14);cover.scale(1,1,3.19);add(cover,wood,0,.076,0);
   for(const z of [-.201,.201]){
    b(0xf8e8c7,0,.099,z,.26,.026,.066);
    wire(tar,[-s*.247,.237,z],[s*.011,.16,z],.016);
    wire(iron,[s*.011,.16,z],[s*.011,.09,z],.009)
   }
  });
  skiff.rotation.y=-s*.402
 }
 const house=part(drum,'艉部舵房',new T.BoxGeometry(.849,.31,.395),ivory,0,.384,-1.088);
 detail(house,ivory,(b,p,add,wire)=>{
  b(iron,0,.163,0,.97,.047,.504);
  for(let i=-2;i<=2;i++)for(const s of [-1,1])b(glass,i*.156,.044,s*.202,.119,.104,.018);
  for(const s of [-1,1])b(glass,s*.429,.044,0,.019,.096,.23);
  p(wood,0,.643,0,.023,.94,8);p(brass,0,1.126,0,.035,.057,8);
  b(iron,0,.865,0,.623,.023,.033);
  for(const s of [-1,1])wire(tar,[0,.92,0],[s*.467,.189,-.169],.007);
  for(let i=0;i<4;i++)b(i%2?0xa63226:ivory,.052+i*.101,1.03+.021*Math.sin(i*1.9),.022*Math.sin(i*1.8),.109,.143-i*.027,.014,0,0,-.06)
 });
 
 
 // The fixed guard rail is split by compartment; losing a section takes its rails with it.
 for(let i=0;i<16;i++){
  const a=tau*(i+.5)/16,side=Math.sign(Math.sin(a)),r=3.152;
  const m=part(group,'舷缘栏杆',new T.BoxGeometry(.049,.193,.047),ivory,Math.sin(a)*r,y+.123,Math.cos(a)*r);
  m.rotation.y=a;
  const bay=T.MathUtils.clamp(Math.floor((m.position.z/plan.length+.5)*7),0,6);
  group.userData.cells.find(c=>c.side===side&&c.bay===bay).fittings.push(m);
  detail(m,ivory,(b,p,add,wire)=>{
   const at=(i,h)=>[r*Math.sin(i*pi/32),h,r*(Math.cos(i*pi/32)-1)];
   for(const j of [-2,-1,1])wire(ivory,at(j,-.104),at(j,.095),.014);
   for(const h of [.095,.004])for(let j=-2;j<2;j++)wire(ivory,at(j,h),at(j+1,h),h>0?.013:.009);
   for(let j=-2;j<2;j++)b(iron,...at(j+.5,-.084),.313,.079,.094,0,(j+.5)*pi/32);
  })
 }
}

function fitSeaPlatform(group,plan,{T,box,rod,piece,seaPlatformSocket,skinDetail}){
  const round=!!plan.roundBattery;
  const y=plan.deck,iron=0x36474c,rim=0x768889,brass=0xca9048,cream=0xcac7ac,
    paint=0x586e71,shadow=0x192c32,rust=0x994c32;
  const seats=group.userData.platformSeats={port:[],starboard:[]};
  const deck=group.userData.platformDeck=new T.Group();
  deck.name='回转上层';
  group.add(deck);
  deck.add(group.userData.platformFloor);
  function drum(parent,name,color,h,r1,r2,depth,n=r1>.4?24:12){
    const m=piece(parent,new T.CylinderGeometry(r2,r1,depth,n),color,0,h,0);
    // Only 0.0015 and 0.002 separate the backing from the brass caps.
    // The tapered supports are independent draws. Leave the shared iron
    // and the instanced hardware on every other vessel untouched.
    if(name==='炮位承重座'||name==='系缆桩'){
      const base=m.material;
      if(!platformBackingMaterials.has(base)){
        const backing=base.clone();
        backing.polygonOffset=true;backing.polygonOffsetUnits=2;
        platformBackingMaterials.set(base,backing);
      }
      m.material=platformBackingMaterials.get(base);
    }
    m.name=name;return m;
  }
  for(const station of ['port','starboard'])for(let slot=0;slot<4;slot++){
    const {x,z,yaw}=seaPlatformSocket(station,slot);
    const seat=drum(deck,'炮位承重座',iron,y+.062,.50,.45,.124,16);
    seat.position.set(x,y+.062,z);
    seat.rotation.y=yaw;
    seat.userData.footprint=[.60,.60];
    seat.userData.platformSeat=true;
    seats[station].push(seat);
    drum(seat,'回转座圈',brass,.051,.47,.47,.025,16);
    drum(seat,'炮座承盘',rim,.065,.41,.41,.021,16);
    drum(seat,'轴心孔',shadow,.077,.16,.16,.009,12);
    drum(seat,'承重轴',iron,.122,.113,.099,.10,12);
    // Raised radial trusses sit in the gaps between the firing arcs.
    const a=yaw+Math.PI/8,dx=Math.sin(a),dz=Math.cos(a);
    const brace=box(deck,iron,dx*2.31,y+.039,dz*2.31,round?.098:.16,.078,1.45);
    brace.name='径向甲板梁';brace.rotation.y=a;
    brace.userData.footprint=[.22,.22];
    box(brace,rim,0,.044,0,round?.048:.092,.016,1.38);
    if(round)continue;
    const bit=drum(group,'系缆桩',iron,y+.127,.164,.124,.254);
    bit.position.set(dx*3.315,y+.127,dz*3.315);
    bit.userData.footprint=[.18,.18];
    drum(bit,'系缆桩帽',brass,.105,.18,.18,.048);
    const knee=box(bit,rim,0,-.35,.075,.22,.83,.13);
    knee.name='舷角包铁';bit.rotation.y=a;
  }
  if(round)return fitRoundBattery(group,plan,deck,{T,piece,box,skinDetail});
  const tower=drum(deck,'平台指挥所基座',iron,y+.15,1.23,1.15,.30);
  tower.rotation.y=Math.PI/8;
  tower.userData.footprint=[1.32,1.32];
  drum(tower,'环形步道',rim,.165,1.24,1.24,.07);
  const house=drum(tower,'指挥所围壁',paint,.43,.91,.84,.48);
  drum(house,'下窗楣',cream,.225,.90,.90,.074);
  drum(house,'观察窗',shadow,.397,.83,.77,.28);
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4;
    const frame=box(house,cream,.805*Math.sin(a),.39,.805*Math.cos(a),.081,.32,.096);
    frame.rotation.y=a;frame.name='观察窗柱';
    const s=a+Math.PI/8;
    // Recessed inspection covers on alternate facets, flashings on the others.
    const cover=box(house,i%2?iron:rim,.875*Math.sin(s),.003,.875*Math.cos(s),.32,.268,.043);
    cover.name='检修盖';cover.rotation.y=s;
    box(cover,i%2?rim:iron,0,.027,.025,.211,.048,.026);
    const rail=(r,h,t)=>[r*Math.sin(t),h,r*Math.cos(t)];
    rod(tower,iron,rail(1.15,.19,a),rail(1.15,.45,a),.022);
    for(let j=0;j<3;j++)rod(tower,cream,rail(1.15,.45,a+j*Math.PI/12),rail(1.15,.45,a+(j+1)*Math.PI/12),.018);
  }
  const roof=drum(house,'指挥所顶盖',cream,.575,.935,.90,.105);
  drum(roof,'通风座',iron,.14,.48,.43,.19);
  drum(roof,'信号灯座',brass,.25,.28,.24,.078);
  drum(roof,'航标灯',0xffd281,.4,.16,.16,.25);
  drum(roof,'航标灯帽',rust,.57,.22,.052,.12);
  for(const sx of [-1,1])for(const sz of [-1,1])
    rod(roof,iron,[sx*.118,.28,sz*.118],[sx*.118,.52,sz*.118],.014);
}
// Called in playerModel after hull(), in place of the generic deck fittings.
// The host still owns gun sockets, propulsion, refits and finishStructure().
function fitLaunchModel(group,plan,id,color,{box,rod,cabin,hullPoint,fairing=box}){
  if(!['smoke-launch','interceptor-escort','trim-submersible','wake-launch'].includes(id))return false;
  const deck=plan.deck,L=plan.length,cream=0xe6d7ae,iron=0x36454c,black=0x202e33,
    glass=0x234653,bronze=0xc48b49,red=0xb74c32,grey=0x859499;
  // Keep every fitting in the normal damage pass. Deck bases carry the parts
  // above them in load order, even where the visible object overhangs the stern.
  function fix(mesh,parent){
    if(parent)mesh.userData.bearing=parent;
    return mesh;
  }
  const plate=(c,x,h,z,w,t,d,parent,kind=parent?.geometry.userData.fairing)=>{
    const roof=kind==='fore'||kind==='aft';
    return fix(roof?fairing(group,c,x,deck+h,z,w,t,d,kind):box(group,c,x,deck+h,z,w,t,d),parent);
  };
  const cover=(c,x,h,z,w,t,d,parent,kind)=>fix(fairing(group,c,x,deck+h,z,w,t,d,kind),parent);
  const pipe=(c,x,h,z,u,k,v,r,parent)=>fix(rod(group,c,[x,deck+h,z],[u,deck+k,v],r),parent);
  const post=(c,x,h,z,r,t,parent)=>pipe(c,x,h,z,x,h+t,z,r,parent);
  const sheer=z=>hullPoint(plan,.5+z/L,1,0,0,1,1).y;
  function hatch(x,h,z,r,parent){
    const seat=post(iron,x,h,z,r,.046,parent);
    if(!parent)seat.userData.footprint=[r*1.6,r*1.6];
    const cover=post(grey,x,h+.046,z,r*.83,.032,seat);
    plate(cream,x,h+.093,z,r*.84,.03,.045,cover);
  }
  for(const s of [-1,1]){
    const p=hullPoint(plan,id==='trim-submersible'?.805:.84,s,0,0,1,.76);
    const pin=plate(iron,p.x,p.y+.042,p.z,.068,.104,.075);
    plate(iron,p.x,p.y+.103,p.z,.082,.038,.21,pin);
  }
  if(id==='smoke-launch'){
    const stacks=group.userData.sternStacks=[];
    const house=cabin(group,0,deck+.02,.85,.77,.63,1.04,cream);
    for(const panel of house.roof)
      plate(color,0,.707,panel.position.z,.89,.045,.337,panel);
    const vent=post(iron,0,.725,.85,.123,.095,house.roof[1]);
    post(bronze,0,.82,.85,.154,.047,vent);
    hatch(0,sheer(1.94)-.02,1.94,.19);
    // Two independent smoke generators with strapped drums, feed lines and
    // swept exhaust stacks. Nothing links the two damage chains.
    for(const s of [-1,1]){
      const x=s*.182;
      const bed=plate(iron,x,.121,-1.43,.33,.226,1.98);
      const tank=pipe(0xb97740,x,.39,-2.3,x,.39,-.56,.161,bed);
      if(group.userData.missionKit)(group.userData.smokeTanks??=[]).push(tank);
      for(const z of [-2.19,-1.43,-.67])
        pipe(iron,x,.39,z-.042,x,.39,z+.042,.176,tank);
      for(const z of [-2.31,-.55])
        pipe(bronze,x,.39,z-.035,x,.39,z+.035,.144,tank);
      const valve=post(iron,x,.53,-.96,.074,.148,tank);
      post(red,x,.678,-.96,.105,.035,valve);
      const elbow=pipe(iron,x,.39,-2.33,s*.47,.415,-2.64,.115,bed);
      const base=plate(color,s*.47,.182,-2.63,.279,.283,.314);
      post(iron,s*.47,.32,-2.63,.163,.136,base);
      const stack=pipe(0x48585a,s*.47,.38,-2.62,s*.47,.946,-2.98,.149,base);
      stacks.push(stack);
      pipe(bronze,s*.47,.768,-2.866,s*.47,.846,-2.916,.161,stack);
      const lip=pipe(iron,s*.47,.923,-2.966,s*.47,1.012,-3.023,.186,stack);
      pipe(0x141e22,s*.47,1.01,-3.022,s*.47,1.018,-3.027,.143,lip);
      pipe(bronze,x,.45,-.565,x,.28,.34,.032,tank);
      pipe(bronze,s*.33,.39,-1.98,s*.47,.49,-2.7,.035,elbow);
    }
  }else if(id==='interceptor-escort'){
    const blue=0x354e65;
    const bridge=cabin(group,0,deck+.025,.46,.91,.81,1.24,0xb8c7c6);
    for(const roof of bridge.roof)
      plate(blue,0,.927,roof.position.z,1.06,.057,.41,roof);
    for(const s of [-1,1]){
      const shield=plate(blue,s*.246,.262,1.184,.54,.46,.067,bridge.walls[s<0?9:11]);
      shield.rotation.y=s*.42;
      const pane=plate(glass,s*.246,.625,1.184,.534,.274,.047,shield);
      pane.rotation.y=s*.42;
      plate(cream,s*.246,.814,1.184,.546,.125,.08,shield).rotation.y=s*.42;
      plate(blue,s*.479,.64,1.079,.056,.36,.07,shield);
      const rail=plate(cream,s*.36,.21,-2.40,.043,.285,.05);
      pipe(cream,s*.36,.337,-2.42,s*.36,.337,-3.14,.024,rail);
      plate(cream,s*.36,.21,-3.12,.043,.283,.05);
    }
    plate(blue,0,.918,1.146,.82,.072,.121,bridge.roof[2]);
    plate(blue,0,.918,1.241,.385,.072,.085,bridge.roof[2]);
    plate(cream,0,.628,1.296,.04,.286,.049,bridge.walls[10]);
    // Tripod director and transverse optical rangefinder.
    const mast=post(blue,0,.952,.46,.082,1.28,bridge.roof[1]);
    for(const s of [-1,1]){
      pipe(grey,s*.42,.95,.16,0,1.89,.46,.039,bridge.roof[0]);
      pipe(iron,0,1.52,.46,s*.75,1.52,.46,.028,mast);
      post(s<0?red:0x38956f,s*.72,1.52,.46,.052,.09,mast);
    }
    const scope=pipe(blue,-.7,1.96,.46,.7,1.96,.46,.09,mast);
    group.userData.interceptDirector=scope;
    for(const s of [-1,1]){
      const head=plate(cream,s*.657,1.96,.46,.224,.245,.31,scope);
      pipe(black,s*.657,1.96,.612,s*.657,1.96,.667,.083,head);
    }
    post(bronze,0,2.23,.46,.065,.135,mast);
    const housing=cover(blue,0,.183,-1.20,.72,.35,1.82);
    for(const z of [-.87,-1.51]){
      const funnel=pipe(grey,0,.31,z,0,.998,z-.18,.232,housing);
      pipe(blue,0,.892,z-.153,0,1.06,z-.196,.252,funnel);
      pipe(black,0,1.06,z-.196,0,1.071,z-.199,.195,funnel);
    }
    hatch(0,sheer(2.24)-.018,2.24,.272);
    hatch(0,sheer(-2.77)-.012,-2.77,.245);
  }else if(id==='trim-submersible'){
    // Low, closed casing. Short sections leave the hull's own deck cuttable.
    for(const [z,len,w] of [[-2.57,1.02,.56],[-1.52,1.045,.446],[-.14,1.68,.87],
                            [1.28,1.12,.79],[2.31,.88,.55]]){
      const h=sheer(z);
      const casing=plate(color,0,h+.054,z,w,.157,len);
      for(const s of [-1,1])pipe(0x53646c,s*w*.49,h+.052,z-len*.5,s*w*.49,h+.052,z+len*.5,.079,casing);
      if(Math.abs(z)>2)hatch(0,h+.133,z,.207,casing);
      else if(Math.abs(z)>1)for(let j=-2;j<=2;j++)
        plate(black,0,h+.137,z+j*.147,w*.68,.019,.065,casing);
    }
    // Three separately supported sections form a round-ended observation sail.
    const tower=plate(0x586b71,0,.485,-.14,.592,.937,.79);
      if(group.userData.missionKit)group.userData.sail=tower;
    const windows=plate(glass,0,1.046,-.14,.565,.184,.79,tower);
    for(const z of [-.4,-.14,.12])plate(grey,0,1.046,z,.595,.19,.038,windows);
    const crown=plate(color,0,1.178,-.14,.62,.087,.794,tower);
    for(const z of [-.535,.255]){
      const end=post(0x586b71,0,.018,z,.296,.935);
      end.userData.footprint=[.48,.48];
      post(glass,0,.953,z,.282,.185,end);
      post(color,0,1.137,z,.31,.084,end);
    }
    hatch(0,1.222,-.30,.184,crown);
    const neck=post(iron,0,1.222,.121,.093,.156,crown);
    const scope=post(grey,0,1.378,.121,.047,.38,neck);
    pipe(iron,0,1.73,.098,0,1.73,.301,.063,scope);
    pipe(bronze,0,1.73,.298,0,1.73,.331,.055,scope);
    for(const s of [-1,1]){
      const pivot=plate(iron,s*.533,-.085,-2.61,.165,.19,.49);
      const fin=plate(color,s*.893,-.094,-2.68,.739,.087,.425,pivot);
      fin.rotation.y=s*.23;
      plate(grey,s*1.212,-.094,-2.754,.088,.094,.436,fin).rotation.y=s*.23;
    }
  }else{
    const teal=0x23605f;
    // A raked windscreen, low engine fairing and split transom tabs.
    const cockpit=cover(teal,0,.17,.61,.81,.32,1.52);
    const cowl=cover(cream,0,.233,1.635,.75,.234,.86,cockpit);
    cowl.rotation.x=.22;
    const screen=plate(glass,0,.523,1.09,.805,.062,.82,cockpit);
    screen.rotation.x=.63;
    const lid=cover(cream,0,.768,.339,.885,.11,.891,cockpit,'sole');
      if(group.userData.missionKit)group.userData.canopy=lid;
    cover(teal,0,.822,.339,.201,.024,.835,lid);
    plate(glass,0,.523,-.068,.78,.415,.05,cockpit);
    for(const s of [-1,1]){
      plate(glass,s*.382,.528,.342,.051,.398,.792,cockpit);
      pipe(cream,s*.401,.77,.76,s*.401,.297,1.42,.033,cockpit);
      plate(cream,s*.396,.551,-.045,.064,.464,.08,cockpit);
      const motor=cover(teal,s*.219,.194,-1.301,.413,.36,2.066);
      motor.name='引浪艇动力罩';
      if(group.userData.missionKit)(group.userData.wakeDrives??=[]).push(motor);
      for(let n=0;n<6;n++)
        cover(cream,s*.219,.363,-.527-n*.262,.33,.052,.143,motor,'wing').rotation.x=-.23;
      const root=cover(teal,s*.512,.164,-2.733,.61,.255,.79);
      const blade=cover(cream,s*.855,.156,-3.191,1.063,.145,.725,root,'wing');
      blade.name='引浪翼面';
      blade.rotation.set(-.205,s*.314,0,'YXZ');
      const skeg=cover(teal,s*1.004,.44,-3.207,.136,.555,.623,blade,'fin');
      skeg.name='圆梢尾鳍';
      if(group.userData.missionKit)(group.userData.wakeFins??=[]).push(skeg);
      skeg.rotation.x=-.28;
      // A cap fitted to the swept end of the fin, clear of its leading edge.
      cover(red,s*1.004,.678,-3.333,.103,.099,.282,skeg,'wing').rotation.x=-.28;
      pipe(iron,s*.504,.232,-2.473,s*.79,.417,-2.861,.051,root);
      pipe(grey,s*.79,.417,-2.861,s*1.01,.41,-3.161,.035,blade);
      cover(cream,s*.461,.288,-2.738,.072,.035,.544,root);
    }
  }
  return true;
}

// Reviewed hulls use the host's hull, damage cells, gun racks and refit slots.
// No fleet entries, talent selection, skill timers or hit awards live here.
function fitReviewedLaunch(group,plan,id,color,host){
  if(!['saw-launch','drift-racer','fireboat','deck-saw'].includes(id))return false;
  const {T,box,piece,cabin,hullPoint,sideFitting,registerPart,withRefits,exposed,updateFittingCenters}=host;
  const V=(...p)=>new T.Vector3(...p),y=plan.deck,L=plan.length;
  const steel=0x36454c,bronze=0xbe884b,cream=0xeadfca,rubber=0x1e292e,glass=0x183945,red=0xa23b2e;
  const rig=group.userData.launchRig??={id:group.userData.profileId??id};
  function link(mesh,base,label){
    if(base){
      mesh.userData.bearing=base;
      // A side skin socket has no deck footprint, but losing it must still
      // wake the support solver for its outboard children.
      base.userData.supportedPart=true;
    }
    if(label)mesh.name=label;
    return mesh;
  }
  const plate=(c,x,h,z,w,t,d,base,label)=>{
    const end=base?.geometry?.userData.fairing;
    const kind=end==='fore'||end==='aft'?end:
      (label==='动力舱盖'||id==='fireboat'&&['水带架','高压泵座'].includes(label))?'cowl':null;
    return link(kind&&host.fairing?host.fairing(group,c,x,y+h,z,w,t,d,kind):box(group,c,x,y+h,z,w,t,d),base,label);
  };
  function tube(c,a,b,r,base,label,r2=r){
    const v=V(...b).sub(V(...a)),mid=V(...a).addScaledVector(v,.5);
    const m=piece(group,new T.CylinderGeometry(r2,r,v.length(),r>.31?20:12),c,mid.x,y+mid.y,mid.z);
    m.quaternion.setFromUnitVectors(V(0,1,0),v.normalize());
    return link(m,base,label);
  }
  const post=(c,x,h,z,r,t,base,label)=>tube(c,[x,h,z],[x,h+t,z],r,base,label);
  const live=m=>exposed(m)&&!m.userData.breakCell?.collapsed&&m.userData.breakCell?.level!==3;
  function fitSaws(){
    const compact=.8;
    rig.wheels=[];
    // Each convex part follows its own mesh, including the bearing's
    // rotation and the refit's non-uniform scaling. The ball uses a low-poly convex proxy.
    function fitContacts(w,band,collar){
      if(!host.registerContactShape)return; // Older standalone preview hosts.
      const add=(mesh,rings)=>host.registerContactShape(group,mesh,rings,null,w);
      for(const mesh of [w.seat,band,w.axle,w.disc,collar,w.brace,...w.joints]){
        const {width,height,depth,radiusTop,radialSegments}=mesh.geometry.parameters;
        if(mesh===w.bearing){
          const r=mesh.geometry.parameters.radius;
          add(mesh,[-.82,-.39,.39,.82].map(t=>Array.from({length:8},(_,i)=>{
            const a=i*Math.PI/4,q=r*Math.sqrt(1-t*t);
            return V(q*Math.cos(a),t*r,q*Math.sin(a));
          })));
        }else if(radiusTop){
          add(mesh,[-height/2,height/2].map(h=>Array.from({length:radialSegments},(_,i)=>{
            const a=2*Math.PI*i/radialSegments;
            return V(radiusTop*Math.sin(a),h,radiusTop*Math.cos(a));
          })));
        }else{
          const x=width/2,z=depth/2;
          add(mesh,[-height/2,height/2].map(h=>[V(-x,h,-z),V(x,h,-z),V(x,h,z),V(-x,h,z)]));
        }
      }
      for(const {mesh,edge} of w.teeth)add(mesh,[[edge[0],edge[2],edge[4]],[edge[1],edge[3],edge[5]]]);
    }
    // Solve a fixed-length two-link arm in the vertical
    // plane from shoulder to ball. The ram spans two real clevis pins.
    function hydraulicArm(w,band){
      const {bow,seat,brace,knuckle,rod,beam,axle,bearing,rotor,joints}=w;let side=w.side;
      const up=V(0,1,0),dir=V(),across=V(),normal=V(),tmp=V(),frame=new T.Matrix4();
      const spin=new T.Quaternion(),discPlane=new T.Quaternion();
      let baseY=y+(bow?.12:0);
      const shoulder=V(),pin=w.pivot,ball=w.socket,hub=rotor.position;
      const guardLoad=.35,guardPitch=.48,guardLiftSpeed=4.2;
      const guardNormalY=Math.cos(.52+.27*guardLoad+guardPitch);
      function armAngle(dx,dz){
        let angle=T.MathUtils.clamp(Math.atan2(dz,dx),-.83,.83);
        // A middle mount must respect the neighbours on both sides.
        for(const peer of rig.sideArms){
          if(peer===w||peer.side!==side||!peer.ready())continue;
          const gap=peer.shoulder.z-shoulder.z;
          const limit=Math.asin(T.MathUtils.clamp((Math.abs(gap)*.5-.63*rotor.scale.x)/w.maxReach,0,1));
          angle=gap>0?Math.min(angle,limit):Math.max(angle,-limit);
        }
        return angle;
      }
      function guardPose(point){
        const dx=(point.x-shoulder.x)*side,dz=point.z-shoulder.z;
        const angle=armAngle(dx,dz),span=Math.hypot(dx,dz);
        const reach=T.MathUtils.clamp(span-.23*rotor.scale.x,Math.min(w.rest/Math.cos(angle),w.maxReach),w.maxReach);
        const centre=y+.14-guardLoad*(y-.015);
        const high=2*(shoulder.y-.27*guardNormalY)-w.minHub(reach,guardNormalY);
        return {angle,span,reach,height:Math.min(point.y,high)-centre};
      }
      const fit=(m,parent,name)=>{link(m,parent,name);joints.push(m);return m;};
      const drum=(r,h,c,parent,name)=>fit(piece(beam,new T.CylinderGeometry(r,r,h,10),c,0,0,0),parent,name);
      const race=joints.find(m=>m.name==='万向轴承外座');
      const ring=drum(.209,.042,bronze,seat,'回转齿圈');
      const base=drum(.168,.12,steel,ring,'回转台');
      const root=drum(.123,.227,bronze,base,'肩轴');
      link(brace,root,'主臂');
      const boss=drum(.082,.234,steel,knuckle,'销盖');
      const sleeve=drum(.063,.465,bronze,brace,'液压缸');
      const piston=drum(.034,1,0xced4cd,sleeve,'活塞杆');
      const pad=drum(.056,.146,steel,piston,'推杆座');
      const lug=drum(.068,.146,steel,sleeve,'缸底座');
      const strip=fit(box(beam,bronze,0,0,0,.042,.028,1),rod,'短臂铜脊');
      const clevis=drum(.118,.145,steel,rod,'腕座');
      for(const m of [brace,band])m.scale.y=m.scale.z=compact;
      for(const m of [rod,piston,sleeve,lug,pad,clevis])m.scale.x=m.scale.z=compact;
      strip.scale.x=strip.scale.y=compact;
      const a=V(),b=V(),p=V(),v=V(),lift=V(),tip=V();
      const station=side>0?'port':'starboard';
      const place=(mesh,pt,axis)=>{
        mesh.position.copy(pt);mesh.quaternion.setFromUnitVectors(up,axis);
      };
      function scale(m,key,value){
        m.scale[key]=value;
        const original=m.userData.breakCell?.originalScale;
        if(original)original[key]=value;
      }
      function solve(guard=false){
        const yaw=w.yaw,c=Math.cos(yaw),s=Math.sin(yaw);
        const motion=w.railSlide?.motion;
        const hand=motion?.hand??side;
        if(motion)dir.set(motion.x,0,motion.z);
        else if(bow)dir.set(0,0,1);else dir.set(side*c,0,s);
        across.crossVectors(dir,up);
        const tilt=(.52+.27*w.load+w.pitch)*hand;
        normal.copy(up).multiplyScalar(Math.cos(tilt)).addScaledVector(across,Math.sin(tilt));
        if(bow)normal.set(1,0,0);
        hub.copy(shoulder).addScaledVector(dir,w.distance);
        hub.y=(bow?.67-.29*w.load:y+.14-w.load*(y-.015))+w.heave;
        const low=w.minHub(w.distance,normal.y);
        hub.y=Math.max(hub.y,low);
        if(guard)hub.y=Math.min(hub.y,2*(shoulder.y-.27*normal.y)-low);
        ball.copy(hub).addScaledVector(normal,.27);
        const delta=v.subVectors(ball,shoulder),d=delta.length();
        const x=(d*d+w.upper*w.upper-w.short*w.short)/(2*d);
        const h=Math.sqrt(Math.max(0,w.upper*w.upper-x*x));
        delta.divideScalar(d);
        lift.copy(up).addScaledVector(delta,-delta.y).normalize();
        pin.copy(shoulder).addScaledVector(delta,x).addScaledVector(lift,h);
        across.crossVectors(delta,up).normalize();
        place(root,shoulder,across);
        place(knuckle,pin,across);place(boss,pin,across);
        tmp.subVectors(pin,shoulder).normalize();
        brace.position.lerpVectors(shoulder,pin,.5);
        p.crossVectors(across,tmp);
        brace.quaternion.setFromRotationMatrix(frame.makeBasis(tmp,p,across));
        band.position.copy(brace.position).addScaledVector(p,.093*compact);
        band.quaternion.copy(brace.quaternion);
        const lower=tmp.subVectors(ball,pin).normalize();
        place(rod,p.lerpVectors(pin,ball,.5),lower);
        p.crossVectors(across,lower);
        strip.position.copy(rod.position).addScaledVector(p,.093*compact);
        strip.quaternion.setFromRotationMatrix(frame.makeBasis(p,across,lower));
        place(clevis,p.copy(ball).addScaledVector(lower,-.13),lower);
        place(race,p.copy(ball).addScaledVector(normal,.093),normal);
        bearing.position.copy(ball);
        place(axle,p.lerpVectors(ball,hub,.5),normal);
        a.lerpVectors(shoulder,pin,.36).addScaledVector(across,compact*(bow?-.125:.125*hand));
        b.lerpVectors(pin,ball,.66).addScaledVector(across,compact*(bow?-.125:.125*hand));
        place(lug,a,across);place(pad,b,across);
        const span=v.subVectors(b,a).normalize();
        const barrel=Math.min(.465,a.distanceTo(b)*.78);
        scale(sleeve,'y',barrel/.465);
        place(sleeve,p.copy(a).addScaledVector(span,barrel/2),span);
        tip.copy(a).addScaledVector(span,barrel-.04);
        place(piston,p.lerpVectors(tip,b,.5),span);
        scale(piston,'y',tip.distanceTo(b));
        discPlane.setFromUnitVectors(up,normal);
        rotor.quaternion.copy(discPlane).multiply(spin);
        if(brace.userData.breakCell)updateFittingCenters(group,beam);
      }
      Object.assign(w,{arm:true,hydraulic:!bow,station:bow?null:station,deckSlot:bow?null:1,shoulder,piston,sleeve,load:0,yaw:0,heave:0,pitch:0,
        mount(point,station=this.station,index=this.deckSlot){
          if(!bow){
            if(id==='deck-saw'||group.userData.rails)baseY=point.y;
            this.station=station;this.deckSlot=index;
            this.side=side=station==='port'?1:-1;
            Object.assign(seat.userData,{station,slot:index,sideSaw:true});
            if(group.userData.rails?.[index])seat.userData.bearing=group.userData.rails[index];
          }
          seat.position.set(point.x,baseY+.068,!group.userData.rails&&index===1&&this.railSeatZ!=null?this.railSeatZ:point.z);
          // Open boats have a recessed floor inside the gunwale. A cannon
          // overhangs on inboard feet, but the saw needs its own flat seat.
          if(!bow&&plan.open&&point.x!==0){
            const [width,length]=seat.userData.footprint;
            const rim=z=>hullPoint(plan,.5+z/L,1,0,0,.42,.84).x;
            const edge=Math.min(rim(point.z-length/2),rim(point.z+length/2));
            seat.position.x=side*Math.max(0,Math.min(Math.abs(point.x),edge-width/2));
          }
          shoulder.copy(seat.position).setY(baseY+.276);
          ring.position.copy(seat.position).setY(baseY+.137);
          base.position.copy(seat.position).setY(baseY+.208);
          this.resize();
          if(seat.userData.breakCell)updateFittingCenters(group,seat);
        },
        setGrowthScale(scale){
          if(scale===(this.growthScale??1))return;
          this.growthScale=scale;
          this.resize();
        },
        resize(){
          const slide=this.railSlide;
          if(slide&&!slide.start){
            slide.start={side:slide.source==='port'?1:-1,yaw:this.yaw,distance:this.distance,load:this.load,pitch:this.pitch,heave:this.heave};
            slide.angle=rig.angle??0;
            slide.phase=slide.start.side*slide.angle+(this.spinOffset??0);
            slide.motion={};
            this.release();
          }
          const size=parts.largeSaws?.installed?1.30:1;
          const growth=this.growthScale??1;
          this.size=size;
          rotor.scale.set(size*compact*growth,growth,size*compact*growth);
          const rail=id==='deck-saw'?Math.max(Math.abs(shoulder.x)+.26,plan.beam*.5+.16):1.265;
          const extraSpan=Math.max(0,rail-Math.abs(shoulder.x)-.95);
          const reachRanks=(parts.longSawArms?.rank??0)+(group.userData.techPhysics?.contact>=4?1:0);
          const extension=(this.floatClearance??0)+extraSpan+.628*(size-1)+reachRanks*.628*size;
          const lost=.628*size*(1-compact);
          this.radialLoss=lost;
          this.pressSpan=2.01+extension;
          this.maxReach=1.79+extension+lost;
          this.rest=rail-Math.abs(shoulder.x)+.628*rotor.scale.x+(this.floatClearance??0);
          if(bow){
            this.distance=this.rest=L/2+.68-shoulder.z+extension+lost;
            this.maxReach=this.rest+.48;
          }
          // The original farthest tooth must also reach the same depth.
          // Solve both components at full press, allowing for the axle.
          const sin=bow?1:Math.sin(1.33),sideOffset=.27*sin;
          const drop=Math.sqrt(Math.max(0,this.pressSpan**2-(this.maxReach-lost)**2-sideOffset**2));
          const span=Math.hypot(this.maxReach,drop+lost*sin,sideOffset)+.015;
          this.upper=(span+.045)/2;this.short=(span-.045)/2;
          if(slide){
            // Keep the arm in ship space across the logical station change.
            const start=slide.start,u=slide.progress,t=u*u*(3-2*u);
            const lift=Math.sin(Math.PI*t),remain=1-t;
            const turn=start.yaw*remain+(shoulder.z<0?-1:1)*Math.PI*t;
            const m=slide.motion;
            m.x=start.side*Math.cos(turn);m.z=Math.sin(turn);
            m.hand=start.side*Math.cos(Math.PI*t);
            this.distance=(start.distance*remain+this.rest*t)*(1-.58*lift);
            this.load=start.load*remain;this.pitch=start.pitch*remain;
            this.heave=start.heave*remain+1.05*lift;this.yaw=0;
            const angle=rig.angle??0;
            slide.phase+=m.hand*((angle-slide.angle+2*Math.PI)%(2*Math.PI));
            slide.angle=angle;
            spin.setFromAxisAngle(up,slide.phase);
            if(u>=1)this.spinOffset=(slide.phase-side*angle)%(2*Math.PI);
          }else{
            this.distance=this.rest;this.load=this.yaw=this.pitch=this.heave=0;
            this.release();
          }
          scale(brace,'x',this.upper);scale(band,'x',this.upper*.83);
          scale(rod,'y',this.short);scale(strip,'z',this.short*.79);
          solve();
        },
        // Lowest reachable hub with the ball offset and a slight bend left in the elbow.
        minHub(distance,normalY){
          const shaft=.27,span=this.upper+this.short-.015;
          const sin=Math.sqrt(Math.max(0,1-normalY*normalY)),offset=shaft*sin;
          const limit=Math.sqrt(Math.max(0,span*span-distance*distance-offset*offset));
          // Hydraulic stop: retain the tooth envelope between the stowed
          // and extended positions as well as at full reach.
          const u=bow?1:T.MathUtils.clamp((distance-this.rest)/Math.max(.001,this.maxReach-this.rest),0,1);
          const reference=distance+(1-2*u)*this.radialLoss;
          const stroke=Math.sqrt(Math.max(0,this.pressSpan**2-reference**2-offset**2))+this.radialLoss*sin;
          return shoulder.y-shaft*normalY-Math.min(limit,stroke);
        },
        guardTravel(point,radius){
          const dx=(point.x-shoulder.x)*side,dz=point.z-shoulder.z;
          if(dx<=0)return Infinity;
          const {angle,span,reach,height}=guardPose(point);
          const clearance=this.tipRadius()+radius;
          const hubY=Math.max(y+.14-guardLoad*(y-.015)+height,
            this.minHub(reach,guardNormalY));
          if(Math.abs(Math.sin(Math.atan2(dz,dx)-angle))*span>clearance*.5||
             Math.hypot(span-reach,point.y-hubY)>clearance*.88)return Infinity;
          return Math.max(Math.abs(angle-this.yaw)/3.7,Math.abs(reach-this.distance)/3.6,
            Math.abs(height-this.heave)/guardLiftSpeed,Math.abs(guardPitch-this.pitch)/2.6);
        },
        track(point,dt,below=false,balance=0,guard=false,sprint=false,deck=false){
          if(!point&&!this.load&&!balance&&this.distance===this.rest)return;
          const dx=point?(point.x-shoulder.x)*side:0,dz=point?point.z-shoulder.z:0;
          const step=(key,goal,speed)=>{
            const delta=goal-this[key];
            this[key]+=T.MathUtils.clamp(delta*(1-Math.exp(-13*dt)),-speed*dt,speed*dt);
          };
          const depth=below&&point?point.y+this.tipRadius()*(bow?1:Math.sin(1.33))-.105:null;
          if(bow){
            const reach=point?T.MathUtils.clamp(dz-(below?0:.42*this.size-this.radialLoss),this.rest,this.maxReach):this.rest;
            step('distance',reach,4);step('load',point?1:0,4);
            // At sprint speed keep the rising teeth in the deck planks.
            const low=this.minHub(reach,0);
            const aim=deck?T.MathUtils.clamp(point.y,low,2*shoulder.y-low)-.38:
              point?T.MathUtils.clamp(point.y-.16,-.09,.10):0;
            step('heave',sprint?Math.min(.10,this.radialLoss):depth!==null?depth-.38:aim,3);
            if(!point&&this.load<1e-5){this.load=this.heave=0;this.distance=this.rest}
            solve();return;
          }
          if(guard){
            const {angle,reach,height}=guardPose(point);
            step('yaw',angle,3.7);step('distance',reach,3.6);
            step('load',guardLoad,3.4);step('heave',height,guardLiftSpeed);step('pitch',guardPitch,2.6);
            solve(true);return;
          }
          if(deck){
            const angle=Math.atan2(dz,dx);
            const turn=Math.atan2(Math.sin(angle-this.yaw),Math.cos(angle-this.yaw));
            const reach=T.MathUtils.clamp(Math.hypot(dx,dz)-.62*this.tipRadius(),.24,this.maxReach);
            const low=this.minHub(reach,1),high=2*(shoulder.y-.27)-low;
            const height=T.MathUtils.clamp(point.y,low,high);
            step('yaw',this.yaw+turn,3.7);step('distance',reach,3.6);
            step('load',1,3.4);step('pitch',-.79,2.6);step('heave',height-.155,4.2);
            solve();return;
          }
          const angle=point?armAngle(dx,dz):0;
          // The parked wheel preserves the inner tangent. During a side
          // cut restore the outer tangent and the height of the low teeth.
          // Keep close targets inside the travel of the smaller rim.
          const press=point&&!below?Math.min(2*this.radialLoss-.031,Math.max(0,dx-this.rest)):0;
          const min=(this.rest+press)/Math.cos(angle);
          const reach=point?T.MathUtils.clamp(Math.hypot(dx,dz)-(below?0:.46*rotor.scale.x),Math.min(min,this.maxReach),this.maxReach):
            T.MathUtils.lerp(this.rest,Math.max(this.rest,this.maxReach),balance);
          step('yaw',angle,3.7);step('distance',reach,3.6);
          step('load',point?1:0,3.4);
          step('heave',depth!==null?depth-.155:point?T.MathUtils.clamp(point.y-.155-this.radialLoss-.015,-.13,.24):0,3);
          step('pitch',depth!==null?.54:point?T.MathUtils.clamp(dz*.06,-.13,.13):0,2.6);
          if(!point&&!balance&&this.load<1e-5&&Math.abs(this.distance-this.rest)<1e-5){
            this.distance=this.rest;this.load=this.yaw=this.pitch=this.heave=0;
          }
          solve();
        },
        setCutAngle(direction,dt,sprint=false){
          if(!direction&&!sprint)return this.track(null,dt);
          if(bow)return this.track(tip.set(0,.16,shoulder.z+this.maxReach+.63),sprint?dt*3:dt,false,0,false,sprint);
          tip.set(direction?.x??side,0,direction?.z??0).setLength(this.maxReach+.46*rotor.scale.x).add(shoulder);
          this.track(tip.setY(.155),dt);
        },
        pose(angle){
          if(!this.ready())return;
          spin.setFromAxisAngle(up,side*angle+(this.spinOffset??0));
          rotor.quaternion.copy(discPlane).multiply(spin);
          updateFittingCenters(group,rotor);
        }
      });
      w.mount(bow?V(0,0,2.55):V(side*plan.beam*.43,0,-.03*L));
    }
    rig.stem=V(0,y-plan.draft*.80,L/2);
    const sides=registerPart(group,'sawWheels','sides.saws');
    const parts=group.userData.parts;
    sides.visible=parts.sawWheels.installed=true;
    const bowRack=withRefits&&id==='saw-launch'?registerPart(group,'bowSaw','bow.saw'):null;
    rig.sideArms=[];
    rig.addWheel=function(mount){
      const bow=mount===0,side=mount||1,rack=bow?bowRack:sides;
      const jointSize=1;
      const seat=piece(rack,new T.CylinderGeometry(.214,.214,.136,12),steel,0,0,0);
      seat.userData.footprint=bow?[.23,.23]:[.29,.31];
      seat.name='轮架安装座';
      seat.userData.launchSocket=true;
      const joints=[],beam=new T.Group(),elbow=new T.Group(),swivel=new T.Group();
      rack.add(beam);
      const pivot=V(),socket=V();
      function fitting(node,mesh,parent,name){
        link(mesh,parent,name);node.add(mesh);joints.push(mesh);return mesh;
      }
      const up=V(0,1,0);
      const brace=link(box(beam,0x30475b,0,0,0,1,.187,.17),seat,'长杆');
      const band=link(box(beam,bronze,0,0,0,1,.021,.074),brace,'长杆铜条');
      const drum=(node,r,h,metal,parent,label,dir)=>{
        const m=fitting(node,piece(node,new T.CylinderGeometry(r*jointSize,r*jointSize,h,10),metal,0,0,0),parent,label);
        m.quaternion.setFromUnitVectors(up,dir);return m;
      };
      const knuckle=drum(beam,.145,.21,bronze,brace,'肘销',up);
      beam.add(elbow);
      const rod=drum(elbow,.097,1,0x365468,knuckle,'活动短杆',up);
      const race=drum(elbow,.103,.05,rubber,rod,'万向轴承外座',up);
      elbow.add(swivel);
      const bearing=fitting(swivel,piece(swivel,new T.SphereGeometry(.114*jointSize,12,8),bronze,0,0,0),race,'球形万向节');
      const axle=link(piece(swivel,new T.CylinderGeometry(.054,.054,.27,10),steel,0,0,0),bearing,'轮轴');
      const rotor=new T.Group();swivel.add(rotor);
      const disc=piece(rotor,new T.CylinderGeometry(.458,.458,.075,24),0x606e73,0,0,0);
      link(disc,axle,'锯盘');
      const collar=piece(rotor,new T.CylinderGeometry(.17,.17,.105,12),bronze,0,0,0);
      link(collar,disc);
      const teeth=[];
      for(let i=0;i<12;i++){
        // Local +Z points at the tooth tip so wear can compress just the
        // radial dimension. The contact edges use this same mesh transform.
        const a=i*Math.PI/6+side*.18;
        const at=(r,angle)=>V(r*Math.sin(angle),0,r*Math.cos(angle));
        const p=at(.428,-side*.425),q=at(.628,0),r=at(.428,side*.05);
        const mid=p.clone().add(q).add(r).multiplyScalar(1/3);
        const verts=[p,q,r].flatMap(v=>[-.031,.031].map(h=>v.clone().sub(mid).setY(h)));
        const points=[];
        for(const j of [1,3,5,0,4,2,0,1,5,0,5,4,2,3,1,2,1,0,4,5,3,4,3,2])
          points.push(...verts[j].toArray());
        if(side<0)for(let k=0;k<points.length;k+=9)
          for(let l=k;l<k+3;l++)[points[l],points[l+3]]=[points[l+3],points[l]];
        const geo=new T.BufferGeometry();
        geo.setAttribute('position',new T.Float32BufferAttribute(points,3));geo.computeVertexNormals();
        const center=mid.applyAxisAngle(V(0,1,0),a);
        const mesh=link(piece(rotor,geo,0xbac2c1,...center.toArray()),disc,'锯齿');
        mesh.rotation.y=a;
        teeth.push({mesh,center,edge:[verts[3],verts[2],verts[1],verts[0],verts[5],verts[4]]});
      }
      const wheel={side,bow,seat,brace,axle,disc,rotor,teeth,wear:0,
        tipRadius(){return (.628-(this.flushWear?.17:.068)*this.wear)*rotor.scale.x},
        joints,rod,bearing,knuckle,elbow,swivel,beam,pivot,socket,
        alignedForSprint:()=>!bow||wheel.load>.95,
        release(){this.tips=null;this.cutTarget=null;this.slot=null;this.angleTarget=null;this.below=false;this.aimIn=0;this.feedSide=0;},
        setWear(value,flush=false,abrasion=false){
          // Only scale new contact wear. Repair and snapshot restoration set absolute values.
          if(abrasion&&value>this.wear){
            const level=group.userData.techPhysics?.contact??0;
            if(level>=3)value=this.wear+(value-this.wear)*.82*(level>=5?.55:1);
            value=this.wear+(value-this.wear)/(group.userData.techPhysics?.meleeStrength??1);
          }
          const wear=T.MathUtils.clamp(value,0,1);
          if(wear===this.wear)return;
          this.wear=wear;
          this.refreshFinish?.();
          this.flushWear=wear>0&&(flush||this.flushWear);
          // Keep the root buried in the disc. Do not undo damage to the tooth's thickness.
          for(const {mesh,center,edge} of teeth){
            // On the world beast a worn tooth recedes to the .458 disc rim.
            const cell=mesh.userData.breakCell,scale=1-(this.flushWear ? .85 : .34)*wear;
            (cell.originalScale??=mesh.scale.clone()).z=mesh.scale.z=scale;
            mesh.position.copy(center).addScaledVector(V(0,0,1).applyQuaternion(mesh.quaternion),
              (.628-edge[0].z-.428)*(scale-1));
          }
          this.tips=null;
          updateFittingCenters(group,rotor);
        },
        clearFloat(){if(!bow){this.floatClearance=.48;this.resize()}},
        reinforce(enabled){
          // Preserve existing damage and missing parts, including a broken support on one side.
          const ratio=enabled?2:.5;
          for(const m of [seat,brace,band,axle,...joints,disc,collar,...teeth.map(t=>t.mesh)]){
            const cell=m.userData.breakCell;
            cell.capacity*=ratio;
            cell.loss*=ratio;
            cell.reinforcedSaw=enabled;
          }
          const scale=(m,axis,factor)=>{
            const value=enabled?factor:1/factor;
            m.scale[axis]*=value;
            const original=m.userData.breakCell.originalScale;
            if(original)original[axis]*=value;
          };
          scale(axle,'x',1.4);scale(axle,'z',1.4);
          for(const m of joints)if(m.name==='活动短杆'){
            scale(m,'x',1.25);scale(m,'z',1.25);
          }
          scale(brace,bow?'y':'z',1.35);scale(disc,'y',1.45);
          scale(collar,'x',1.25);scale(collar,'z',1.25);
          scale(collar,'y',1.25);
        },
        supported(mesh){
          if(this.sold)return false;
          for(let m=mesh;m;m=m.userData.bearing)if(!live(m))return false;
          return true;
        },
        ready:()=>!wheel.railSlide&&wheel.supported(disc),
        forEachEdge(visit){
          if(!this.ready())return;
          rotor.updateWorldMatrix(true,true);
          for(const {mesh,edge} of teeth)if(live(mesh))visit(mesh,edge,mesh.matrixWorld);
        }};
      hydraulicArm(wheel,band);
      fitContacts(wheel,band,collar);
      rig.wheels.push(wheel);
      if(!bow)rig.sideArms.push(wheel);
      return wheel;
    };
    if(id==='saw-launch')for(const mount of (bowRack?[1,-1,0]:[1,-1]))rig.addWheel(mount);
    rig.occupies=(station,index,moving)=>rig.sideArms.some(w=>!w.sold&&w.seat!==moving&&w.station===station&&w.deckSlot===index);
    if(withRefits){
      registerPart(group,'largeSaws','sides.sawSize');
      registerPart(group,'reinforcedSaws','sides.sawBracing');
      registerPart(group,'longSawArms','saws.reach');
      if(bowRack)parts.bowSaw.onFit=()=>{rig.wheels.find(w=>w.bow).release()};
      parts.largeSaws.onFit=()=>{for(const wheel of rig.wheels)wheel.resize()};
      parts.longSawArms.onRank=parts.largeSaws.onFit;
      parts.longSawArms.onFit=installed=>{
        parts.longSawArms.rank=installed?1:0;
        parts.largeSaws.onFit();
      };
      parts.reinforcedSaws.onFit=enabled=>{for(const wheel of rig.wheels)wheel.reinforce(enabled)};
    }
    const syncOther=rig.syncDamage;
    rig.syncDamage=()=>{
      syncOther?.();
      for(const wheel of rig.wheels)if(!wheel.ready())wheel.release();
    };
  }
  if(id==='deck-saw'){
    fitSaws();
  }else if(id==='saw-launch'){
    const house=cabin(group,0,y+.03,-.82,.88,.67,1.12,0xc8ad80);
    for(const roof of house.roof)plate(color,0,.77,roof.position.z,1.02,.055,.37,roof);
    const hatch=plate(steel,0,.13,-2.11,.91,.20,1.09,null,'动力舱盖');
    for(let i=-2;i<=2;i++)plate(rubber,0,.245,-2.11+.15*i,.68,.045,.079,hatch).rotation.x=.22;
    for(const s of [-1,1]){
      const stack=tube(steel,[s*.35,.20,-2.44],[s*.35,.74,-2.64],.104,hatch);
      tube(bronze,[s*.35,.63,-2.60],[s*.35,.70,-2.63],.114,stack);
      tube(rubber,[s*.35,.74,-2.64],[s*.35,.752,-2.644],.076,stack);
      const rail=tube(steel,[s*.51,.13,1.66],[s*.12,.23,2.96],.066,null,'艏部加强筋');
      sideFitting(group,plan,s,0,rail);
    }
    const drum=post(steel,0,.025,1.8,.22,.19);
    drum.userData.footprint=[.36,.36];
    post(bronze,0,.21,1.8,.254,.058,drum);
    fitSaws();
  }else if(id==='drift-racer'){
    // Deck stations were measured on the original 7.48-unit yacht.
    const longitudinal=L/7.48;
    if(!group.userData.modernWarship&&host.racerYacht){
      host.racerYacht.cabin(group,false);
    }else{
    const firstCabinPart=group.children.length;
    // The two skins retain their own cabin dress and original damage slots.
    const pearl=0xfff3dd,leather=0xab5e35,piping=0x673924,seaGlass=0x487c90,seal=0x192328,gold=0xd3a45b;
    const deck=z=>hullPoint(plan,.5+z/L,0,0,y,1,1).y-y;
    const tau=Math.PI*2,round=(v,n)=>Math.sign(v)*Math.pow(Math.abs(v),n);
    // Join rings with outward winding. Solid cushions have two caps, coamings
    // close around the opening without making an invisible ceiling over it.
    function skin(tint,label,base,rows,hollow=false){
      const n=rows[0].length,pos=[],ix=[];
      for(const row of rows)for(const p of row)pos.push(...p);
      for(let j=0;j<rows.length-(hollow?0:1);j++)for(let i=0;i<n;i++){
        const a=j*n,b=(j+1)%rows.length*n,k=(i+1)%n;
        ix.push(a+i,a+k,b+k,a+i,b+k,b+i);
      }
      if(!hollow){
        const top=(rows.length-1)*n;
        for(let i=1;i<n-1;i++)ix.push(0,i+1,i,top,top+i,top+i+1);
      }
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setIndex(ix);
      geo.computeBoundingBox();
      const center=geo.boundingBox.getCenter(V()),size=geo.boundingBox.getSize(V());
      const uv=[];
      for(let i=0;i<pos.length;i+=3)uv.push(.5+(pos[i]-center.x)/size.x,.5+(pos[i+2]-center.z)/size.z);
      geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
      geo.translate(-center.x,-center.y,-center.z);geo.computeVertexNormals();
      geo.userData.fairing='sole';
      const mesh=link(piece(group,geo,tint,center.x,y+center.y,center.z),base,label);
      if(tint===seaGlass){
        const tones=[],p=geo.attributes.position;
        for(let i=0;i<p.count;i++){
          const v=.5+p.getY(i)/size.y;
          const sky=.27+.98*v+.48*Math.exp(-(((v-.82)*9)**2));
          tones.push(sky*.89,sky,sky*1.05);
        }
        geo.setAttribute('color',new T.Float32BufferAttribute(tones,3));
        mesh.material=new T.MeshStandardMaterial({color:tint,roughness:.21,metalness:.11,vertexColors:true});
        mesh.userData.ownedMaterial=true;
      }
      if(!base)mesh.userData.footprint=[size.x,size.z];
      return mesh;
    }
    // Rounded rectangular stations with a softer, swept forward half.
    function contour(x,z,w,d,h,r=.39,slope=0,n=24){
      return Array.from({length:n},(_,i)=>{
        const t=tau*i/n,a=round(Math.sin(t),r),b=round(Math.cos(t),r);
        return [x+w*a,h+slope*b,z+d*b];
      });
    }
    function pad(tint,label,base,x,z,w,d,lo,hi,r=.4,slope=0,n=20){
      const edge=Math.min(.032,(hi-lo)*.27,d*.36,w*.29);
      const ring=(u,v)=>contour(x,z,w-u*edge,d-u*edge,v,r,slope,n);
      return skin(tint,label,base,[ring(.68,lo),ring(0,lo+edge),ring(.08,hi-edge),
        ring(.43,hi-edge*.32),ring(1.2,hi)]);
    }
    const foreZ=2.13,fy=deck(foreZ);
    const hatch=(tint,label,base,w,d,a,b)=>pad(tint,label,base,0,foreZ,w,d,fy+a,fy+b,.38,d*.138);
    const fore=hatch(gold,'舱窗铜框',null,.234,.217,-.016,.032);
    const rubberLip=hatch(seal,'舱窗包边',fore,.204,.194,.031,.04);
    hatch(seaGlass,'前舱天窗',rubberLip,.184,.173,.039,.052);
    const cleat=pad(bronze,'艏缆桩',null,0,2.575,.055,.121,deck(2.575)-.019,deck(2.575)+.035,.6,.021,12);
    pad(gold,'艏缆桩横耳',cleat,0,2.575,.042,.148,deck(2.575)+.033,deck(2.575)+.069,.6,.025,12);

    const cockpit=(inset,h)=>Array.from({length:36},(_,i)=>{
      const t=tau*i/36,s=Math.sin(t),c=Math.cos(t),p=c>0?.87:.68;
      return [(.508-inset)*round(s,p),h+.025*c,.472+((c>0?.675:.608)-inset)*round(c,p)];
    });
    const well=skin(0x342521,'驾驶舱底座',null,[cockpit(.017,.012),cockpit(.006,.082)]);
    const wall=(tint,name,base,profile)=>skin(tint,name,base,profile.map(([r,h])=>cockpit(r,h)),true);
    wall(0x563327,'舱内衬板',well,[[.039,.066],[.039,.185],[.069,.178],[.077,.081]]);
    const lipSeat=wall(pearl,'座舱舷墙',well,[[.013,.019],[-.001,.058],[0,.16],[.009,.184],[.029,.194],[.055,.192],[.067,.175],[.067,.062]]);
    wall(bronze,'舱缘饰条',lipSeat,[[-.002,.055],[-.005,.074],[.004,.074],[.004,.055]]);
    // A curved wraparound windscreen whose outboard ends taper into the rim.
    function canopy(label,tint,owner,a,b,thick,left=-1,right=1,n=24){
      const rows=[];
      for(let i=0;i<=n;i++){
        const u=left+(right-left)*i/n,t=u*1.98,s=Math.sin(t),c=Math.cos(t);
        const point=(v,out)=>{
          const reach=Math.cos(u*1.54);
          return [s*(.476+out-.042*v*reach),.198+.025*c+v*(.03+.314*reach),.472+c*(.639+out)-.253*v*reach];
        };
        rows.push([point(a,thick),point(a,-thick),point(b,-thick),point(b,thick)]);
      }
      return skin(tint,label,owner,rows);
    }
    const windshield=canopy('弧形风挡',seaGlass,lipSeat,0,1,.011);
    canopy('风挡压条',gold,windshield,.954,1.03,.019);
    canopy('风挡中梃',gold,windshield,0,1,.016,-.012,.012,2);
    const dash=pad(0x38271e,'驾驶台',well,0,.756,.365,.168,.082,.302,.74);
    for(let i=-1;i<=1;i++)
      tube(i===0?gold:steel,[i*.103,.25,.622],[i*.103,.25,.577],i===0?.047:.037,dash,'仪表');
    const shaft=tube(gold,[-.195,.237,.675],[-.195,.293,.477],.025,dash,'舵柱');
    const wheel=link(piece(group,new T.TorusGeometry(.104,.014,6,24),0x65331f,-.195,y+.293,.477),shaft,'舵轮');
    wheel.rotation.x=-.42;
    for(const sign of [-1,1])tube(gold,[-.195,.293,.477],[-.195+sign*.099,.303,.473],.009,wheel,'舵轮辐条');

    for(const side of [-1,1]){
      const x=side*.206;
      const seat=pad(piping,'驾驶座',well,x,.215,.184,.198,.072,.152,.455);
      pad(0xb56b45,'座垫',seat,x,.234,.17,.164,.146,.185,.48);
      const back=pad(piping,'座椅靠背',seat,x,.039,.19,.076,.122,.362,.64);
      back.rotation.x=-.146;
      for(let i=-1;i<=1;i++){
        const rib=pad(leather,'皮革靠垫',back,x+i*.111,.057,.058,.082,.159,.376-.014*i*i,.54,0,12);
        rib.rotation.x=-.146;
      }
    }

    // Low sun bed with rounded corners and individually supported sewn panels.
    const loungeStart=group.children.length;
    const aft=pad(pearl,'艉部日光平台',null,0,-2.396,.739,.325,.05,.134,.45,-.025,32);
    const edging=pad(bronze,'日光垫包边',aft,0,-2.396,.704,.304,.13,.155,.465,-.025,32);
    const bed=pad(0xd4b592,'艉部软垫',edging,0,-2.396,.69,.287,.148,.181,.46,-.025,32);
    for(let i=-3;i<=3;i++){
      const edge=Math.abs(i)/3;
      pad(cream,'绗缝软垫',bed,i*.19,-2.396,.094,.274-.044*edge**4,.171,.203-.009*edge**2,.41,-.025,16);
    }
    // Stock position extends toward the cockpit. The two sliding bed rails are
    // inside the pad. Their deployed length is taken up by the aft carriage.
    for(const part of group.children.slice(loungeStart)){
      part.position.z=-2.14+(part.position.z+2.396)*1.77;
      part.scale.z*=1.77;
    }
    aft.userData.footprint=[1.47,1.15];
    for(const part of group.children.slice(firstCabinPart))part.userData.railCabinFitting=true;
    }
    // Carry the trim straight across the transom. Only the two ends turn in.
    const lip=[-.795,-.76,-.38,0,.38,.76,.795].map(x=>{
      const t=Math.abs(x)>.76?.004:.001;
      return [x,hullPoint(plan,t,0,0,0,1,1).y+.02,L*(t-.5)];
    });
    for(let i=1;i<lip.length;i++)tube(0xfff3dd,lip[i-1],lip[i],.028,null,'艉板包边');
    const bottom=(z,side)=>hullPoint(plan,.5+z/L,side,0,y-plan.draft,0,plan.flares[0]);
    rig.keel=[2.74,.65,-1.5,-3.55].map(z=>bottom(z*longitudinal,0));
    rig.tabs=[1,-1].map(side=>{
      const x=side*.544,z=-L/2;
      const hinge=sideFitting(group,plan,side,0,tube(bronze,[x-.19,-.49,z],[x+.19,-.49,z],.046,null,'稳向板轴'));
      hinge.userData.launchSocket=true;
      const pivot=new T.Group();pivot.position.set(x,y-.49,z);group.add(pivot);
      const fin=link(box(pivot,steel,0,0,-.216,.36,.036,.45),hinge,'稳向板');
      link(box(pivot,bronze,0,.009,-.42,.36,.035,.047),fin);
      return {side,hinge,pivot,fin,emitter:V(x,y-.49,z-.41),
        chine:[2.2,.25,-1.7,-3.59].map(v=>hullPoint(plan,.5+v*longitudinal/L,side,0,y-plan.draft*.77,.23,plan.flares[1])),
        ready:()=>live(hinge)&&live(fin),
        pose(angle){
          if(!this.ready())return;
          pivot.rotation.x=T.MathUtils.clamp(angle,-.42,.32);
          updateFittingCenters(group,pivot);
        }};
    });
    if(withRefits){
      rig.flail=fitSternFlail(group,plan,host,link,live);
      rig.syncDamage=rig.flail.syncDamage;
    }
    const samples=[...rig.keel,...rig.tabs.flatMap(tab=>tab.chine)];
    rig.waterContact=(heightAt)=>{
      group.updateWorldMatrix(true,false);
      const point=V(),p=V();
      let gap=Infinity;
      for(const local of samples){
        p.copy(local).applyMatrix4(group.matrixWorld);
        const dy=p.y-heightAt(p.x,p.z);
        if(dy<gap){point.copy(p);gap=dy;}
      }
      return {point,gap};
    };
  }else{
    if(group.userData.modernWarship){fitMonitor();return true;}
    const house=cabin(group,0,y+.018,-.8,1.35,.8,1.57,cream);
    for(const roof of house.roof)plate(red,0,.89,roof.position.z,1.48,.074,.52,roof);
    const ventilator=plate(steel,0,.969,-1.12,.56,.105,.44,house.roof[0]);
    plate(cream,0,1.052,-1.12,.61,.069,.49,ventilator);
    const lamp=post(steel,0,.908,-.41,.104,.146,house.roof[2]);
    post(0xdc8b38,0,1.054,-.41,.088,.106,lamp);
    const reel=plate(red,0,.166,-2.51,1.14,.24,.77,null,'水带架');
    for(const s of [-1,1]){
      const leg=plate(steel,s*.48,.38,-2.51,.081,.49,.39,reel);
      tube(red,[s*.405,.55,-2.51],[s*.476,.55,-2.51],.377,leg);
      tube(bronze,[s*.46,.55,-2.51],[s*.562,.55,-2.51],.113,leg);
      const ring=piece(group,new T.TorusGeometry(.187,.052,5,16),0xd8713e,s*.717,y+.38,-.83);
      ring.rotation.y=Math.PI/2;link(ring,house.walls[s>0?3:2]);
      tube(cream,[s*.33,.15,-.02],[s*.33,.16,1.67],.093,house.floor);
      const bollard=post(steel,s*.81,.072,-3.13,.08,.15);
      bollard.userData.footprint=[.13,.13];
      post(cream,s*.81,.222,-3.13,.1,.043,bollard);
    }
    for(let i=-3;i<=3;i++)tube(i%2?0xb69258:0xd4b478,[i*.113-.057,.55,-2.51],[i*.113+.055,.55,-2.51],.317,reel);
    fitMonitor();
  }
  return true;

  function fitMonitor(){
    const modern=group.userData.modernWarship,rail=modern&&group.userData.escortTrackLayout;
    const z=rail?2.454:1.67,offset=rail?.167:0;
    const red=modern?0xe44b27:0xa23b2e,bronze=modern?0x627a88:0xbe884b;
    const pad=rail?plate(steel,0,.136,z,.996,.08,.872,null,'泵座承台'):null;
    const pump=plate(red,0,.214+offset,z,.86,.376,.81,pad,'高压泵座');
    if(modern){
      plate(steel,0,.391+offset,z,.88,.045,.826,pump,'泵盖');
      for(const side of [-1,1]){
        plate(steel,side*.432,.218+offset,z,.018,.186,.51,pump,'泵舱检修板');
        for(let i=-2;i<=2;i++)plate(cream,side*.445,.218+offset,z+i*.078,.013,.125,.02,pump,'散热条');
      }
    }
    const neck=post(cream,0,.394+offset,z,.253,.448,pump,'供水立管');
    post(bronze,0,.475+offset,z,.284,.087,neck);
    const yaw=new T.Group();group.add(yaw);yaw.position.set(0,y+.828+offset,z);yaw.name='回转轴';
    const base=link(piece(yaw,new T.CylinderGeometry(.31,.31,.128,12),red,0,.058,0),neck,'转座');
    for(const s of [-1,1]){
      link(box(yaw,red,s*.192,.251,0,.083,.348,.224),base);
      const pin=piece(yaw,new T.CylinderGeometry(.095,.095,.09,12),bronze,s*.231,.377,0);
      pin.rotation.z=Math.PI/2;link(pin,base);
    }
    const pitch=new T.Group();yaw.add(pitch);pitch.position.y=.377;pitch.name='俯仰轴';
    function barrel(c,z0,z1,r,r2,parent,name){
      const m=piece(pitch,new T.CylinderGeometry(r2,r,z1-z0,12),c,0,0,(z1+z0)/2);
      m.rotation.x=Math.PI/2;
      return link(m,parent,name);
    }
    const tubeBody=barrel(red,-.241,.453,.159,.112,base,'水炮身');
    barrel(steel,-.286,-.217,.127,.147,tubeBody);
    const nozzle=barrel(bronze,.445,.793,.124,.064,tubeBody,'喷嘴');
    barrel(steel,.734,.833,.081,.081,nozzle);
    barrel(rubber,.833,.84,.058,.058,nozzle);
    if(modern){
      const casing=new T.CylinderGeometry(.145,.195,.419,8,1,false,Math.PI/8);
      const cover=link(piece(pitch,casing,0xdee5df,0,0,.064),tubeBody,'水炮整流罩');
      cover.rotation.x=Math.PI/2;
      link(box(pitch,steel,0,.167,.038,.127,.099,.22),tubeBody,'水炮瞄具');
      link(box(pitch,glass,0,.168,.153,.094,.063,.014),tubeBody,'水炮瞄窗');
      barrel(red,.525,.58,.119,.11,nozzle);
    }
    const outlet=new T.Group();outlet.name='出水点 +Z';outlet.position.z=.84;pitch.add(outlet);
    let water;
    function ready(){return [pump,neck,base,tubeBody,nozzle].every(live);}
    rig.syncDamage=()=>{if(water&&!ready())water.stop();};
    rig.monitor={pump,neck,yaw,base,pitch,tubeBody,nozzle,outlet,ready,
      pose(azimuth,elevation){
        if(!ready()){this.spray(0);return;}
        yaw.rotation.y=azimuth;
        pitch.rotation.x=-T.MathUtils.clamp(elevation,-.56,.92);
        updateFittingCenters(group,yaw);
      },
      ray(out=new T.Ray()){
        if(!ready())return null;
        outlet.getWorldPosition(out.origin);outlet.getWorldDirection(out.direction);
        return out;
      },
      // Includes the aft wheelhouse, fittings and any reassigned gun seats.
      // Keep a separate mask for the host's LOS check against other vessels.
      selfBlockers(){
        return group.userData.hitMeshes.filter(m=>live(m)&&!yaw.getObjectById(m.id));
      },
      // World-space length to the first obstruction. "hole" and "plate"
      // come from the host's ray result. Neither one modifies waterCells.
      spray(length,hit='miss',time=0,strength=1,heightAt=null){
        const enabled=length>0&&Number.isFinite(length)&&strength>0&&Number.isFinite(time)&&ready();
        if(!enabled){water?.stop();return;}
        water??=makeMonitorWater(T,outlet);
        water.draw(length,hit,time,strength,heightAt);
      }
    };
  }
}

function fitSternFlail(group,plan,host,link,live){
  const {T,box,piece,registerPart,updateFittingCenters}=host;
  const rack=registerPart(group,'sternFlail','stern.flail');
  const stern=-plan.length*.5;
  const eye=new T.Vector3(0,plan.deck+.04,stern-.23);
  const seat=box(rack,0x465054,0,plan.deck+.045,stern+.24,.47,.13,.36);
  seat.name='流星锤底座';
  seat.userData.footprint=[.40,.30];
  const anchor=link(box(rack,0x363a37,0,eye.y,stern+.015,.28,.16,.55),seat,'流星锤链座');
  let previous=anchor;
  const linkShape=new T.TorusGeometry(.146,.025,4,8);
  linkShape.scale(.54,1,1);
  const links=Array.from({length:8},(_,i)=>{
    const mesh=piece(rack,linkShape.clone(),i%2?0x465054:0x363a37,0,eye.y,eye.z);
    link(mesh,previous,'流星锤链环');
    previous=mesh;
    return mesh;
  });
  linkShape.dispose();
  const headRadius=.235;
  const head=link(piece(rack,new T.IcosahedronGeometry(headRadius,1),0x465054,0,eye.y-.12,eye.z-.76),
    previous,'流星锤锤头');
  const train=[...links,head];
  if(host.dropFlail)train.forEach((m,i)=>m.userData.flailIndex=i);
  head.userData.flailHead=true;
  // This accessory has a swept projectile contact rather than a fixed hull slice.
  // Every visible part still enters the ship's normal damage registry.
  const position=new T.Vector3(),velocity=new T.Vector3(),pivot=new T.Vector3();
  const previousPivot=new T.Vector3(),stepPivot=new T.Vector3(),start=new T.Vector3(),next=new T.Vector3();
  const localHead=new T.Vector3(),span=new T.Vector3(),axis=new T.Vector3(),up=new T.Vector3(0,1,0);
  const backwards=new T.Vector3(),previousBackwards=new T.Vector3(),nextBackwards=new T.Vector3();
  const rearPlane=new T.Vector3(),rearSpeed=new T.Vector3(),rest=new T.Vector3(),worldScale=new T.Vector3();
  const lateral=new T.Vector3(),aft=new T.Vector3(),outerRadius=new T.Vector3(),castPoint=new T.Vector3();
  const hullCenter=new T.Vector3(),previousCenter=new T.Vector3(),stepCenter=new T.Vector3();
  const course=new T.Vector3(),previousCourse=new T.Vector3(),centerVelocity=new T.Vector3();
  const offset=new T.Vector3(),ownerVelocity=new T.Vector3(),targetVelocity=new T.Vector3();
  const headVelocity=new T.Vector3(),relative=new T.Vector3(),from=new T.Vector3(),to=new T.Vector3(),point=new T.Vector3();
  const hitNormal=new T.Vector3();
  const inverse=new T.Matrix4();
  const restLength=.82,extendedLength=4.85,coastDuration=.55;
  let enlarged=false,initialized=false,length=restLength,locked=null,previousYaw=0;
  let wasSliding=false,coastTime=0,castTime=0,castSide=0;

  function ready(){
    return live(seat)&&live(anchor)&&live(head)&&links.every(live);
  }
  // Keep the last two world poses. An unsupported link is a sibling of
  // the hammer, so the mesh hierarchy alone cannot convey its momentum.
  const history=train.map(()=>({point:new T.Vector3(),v:new T.Vector3()}));
  let attached=train.length,sampled=false,slackTime=0;
  const looseStart=new T.Vector3(),looseEnd=new T.Vector3(),joint=new T.Vector3();
  function sample(dt){
    for(let i=0;i<attached;i++){
      const h=history[i];
      point.setFromMatrixPosition(train[i].matrixWorld);
      if(sampled)h.v.subVectors(point,h.point).divideScalar(dt).clampLength(0,24);
      else h.v.copy(velocity);
      h.point.copy(point);
    }
    sampled=true;
  }
  function syncDamage(){
    if(!rack.visible||!host.dropFlail)return;
    let count=0;
    if(live(seat)&&live(anchor))while(count<attached&&live(train[count]))count++;
    if(count===attached)return;
    rack.updateWorldMatrix(true,true);
    const tail=train.slice(count,attached);
    host.dropFlail(group,tail,history.slice(count,attached),head,headRadius);
    attached=count;
    slackTime=0;
    if(count){
      const last=links[count-1];
      looseStart.set(0,.16*last.scale.y,0).applyQuaternion(last.quaternion).add(last.position);
    }
    initialized=false;locked=null;coastTime=castTime=0;wasSliding=false;
    flail.lastHit=null;velocity.set(0,0,0);
  }
  // Only intact links remain hittable. Let the unloaded end sag aft of
  // the transom without ever running the hammer sweep on this branch.
  function settle(dt){
    if(!attached||attached>links.length||slackTime>=1.05)return;
    slackTime+=dt;
    const n=attached/links.length;
    const decay=Math.exp(-5*slackTime);
    looseEnd.copy(eye);
    looseEnd.y-=.57*n;
    looseEnd.z-=.88*n;
    looseEnd.lerp(looseStart,decay);
    looseEnd.x=looseStart.x*decay*Math.cos(8*slackTime);
    joint.copy(eye);
    for(let i=0;i<attached;i++){
      const m=links[i],t=(i+1)/attached;
      point.lerpVectors(eye,looseEnd,t);
      point.y-=.48*n*(1-decay)*t*(1-t);
      span.subVectors(point,joint);
      m.position.lerpVectors(joint,point,.5);
      m.scale.y=(span.length()+.022)/.342;
      m.quaternion.setFromUnitVectors(up,span.normalize());
      if(i%2)m.rotateY(Math.PI/2);
      joint.copy(point);
    }
    updateFittingCenters(group,rack);
  }
  function draw(local){
    head.position.copy(local);
    span.copy(local).sub(eye);
    const distance=span.length();
    axis.copy(span).normalize();
    for(const [i,mesh] of links.entries()){
      const t=(i+.5)/links.length;
      mesh.position.copy(eye).addScaledVector(span,t);
      mesh.quaternion.setFromUnitVectors(up,axis);
      if(i%2)mesh.rotateY(Math.PI/2);
      mesh.scale.y=(distance/links.length+.022)/(.292+.05);
    }
    if(head.userData.breakCell)updateFittingCenters(group,rack);
  }
  function reset(){
    attached=train.length;sampled=false;slackTime=0;
    for(const h of history)h.v.set(0,0,0);
    initialized=false;
    length=restLength;
    wasSliding=false;
    coastTime=0;
    locked=null;
    flail.lastHit=null;
    velocity.set(0,0,0);
    localHead.set(eye.x,eye.y-.15,eye.z-restLength*.98);
    rack.updateWorldMatrix(true,false);
    position.copy(localHead).applyMatrix4(rack.matrixWorld);
    previousYaw=group.rotation.y;
    draw(localHead);
  }
  function fitLength(next,pivot,maxLength,radius,taut=false){
    // The fairlead clears the transom. Keep the head's radius aft of it
    // when the hull changes heading faster than the chain can follow.
    offset.copy(next).sub(pivot);
    const clearance=radius*.82-offset.dot(backwards);
    if(clearance>0){
      const sideways=rearPlane.copy(offset).addScaledVector(backwards,-offset.dot(backwards));
      const sideLimit=Math.sqrt(maxLength**2-(radius*.82)**2);
      if(taut)sideways.setLength(sideLimit);
      else sideways.clampLength(0,sideLimit);
      next.copy(pivot).add(sideways).addScaledVector(backwards,radius*.82);
    }else if(taut||offset.lengthSq()>maxLength**2){
      next.copy(pivot).add(offset.setLength(maxLength));
    }
  }
  function step(dt,targets,combat){
    if(!rack.visible||dt<=0){initialized=false;return;}
    if(!ready()){
      syncDamage();
      settle(dt);
      if(attached){rack.updateWorldMatrix(true,true);sample(dt)}
      initialized=false;return;
    }
    rack.updateWorldMatrix(true,false);
    pivot.copy(eye).applyMatrix4(rack.matrixWorld);
    hullCenter.setFromMatrixPosition(group.matrixWorld);
    nextBackwards.set(0,0,-1).transformDirection(rack.matrixWorld);
    const scale=worldScale.setFromMatrixScale(rack.matrixWorld).z;
    const radius=flail.radius*scale;
    const active=Boolean(group.userData.launchRig.sliding);
    const yaw=group.rotation.y;
    if(!initialized||previousPivot.distanceToSquared(pivot)>Math.max(1.5*scale,dt*32)**2){
      previousPivot.copy(pivot);
      previousCenter.copy(hullCenter);
      previousCourse.set(0,0,0);
      previousBackwards.copy(nextBackwards);
      previousYaw=yaw;
      position.set(eye.x,eye.y-.15,eye.z-restLength*.98).applyMatrix4(rack.matrixWorld);
      velocity.set(group.userData.groundX??0,0,group.userData.groundZ??0).multiplyScalar(combat.travelPerKnot);
      wasSliding=false;
      coastTime=0;
      initialized=true;
    }
    if(active){
      coastTime=0;
      if(!wasSliding){castTime=0;castSide=0;}
    }
    else if(wasSliding){
      const reach=position.distanceTo(previousPivot)/scale;
      if(reach>restLength+.35){
        // Take up the chain only after the released head has swung about the stern.
        length=Math.min(length,reach);
        coastTime=coastDuration;
      }
    }
    wasSliding=active;
    ownerVelocity.copy(pivot).sub(previousPivot).multiplyScalar(1/dt);
    centerVelocity.copy(hullCenter).sub(previousCenter).setY(0).multiplyScalar(1/dt);
    rearSpeed.copy(nextBackwards).sub(previousBackwards).multiplyScalar(1/dt);
    const turn=Math.atan2(Math.sin(yaw-previousYaw),Math.cos(yaw-previousYaw));
    const yawRate=turn/dt;
    course.copy(centerVelocity).normalize();
    const courseAngle=Math.atan2(previousCourse.z*course.x-previousCourse.x*course.z,previousCourse.dot(course));
    const courseTurn=courseAngle/dt;
    if(Math.abs(courseTurn)>.22)castSide=Math.sign(courseTurn);
    else if(!castSide&&Math.abs(yawRate)>.12)castSide=Math.sign(yawRate);
    const orbitSpeed=centerVelocity.length()+Math.abs(courseTurn)*(extendedLength-eye.z)*scale;
    const velocityLimit=active?Math.min(74,Math.max(22,orbitSpeed+10)):
      Math.min(24,Math.max(9,ownerVelocity.length()+Math.abs(yawRate)*scale+3));
    const nearby=targets.filter(body=>body.group!==group&&!body.removed&&
      body.group.position.distanceToSquared(pivot)<(body.radius+extendedLength*scale+Math.hypot(body.vx,body.vz)*dt+radius)**2);
    const steps=Math.min(24,Math.ceil(dt*120)),h=dt/steps;
    for(let n=0;n<steps;n++){
      const t=(n+1)/steps;
      backwards.lerpVectors(previousBackwards,nextBackwards,t).normalize();
      stepPivot.lerpVectors(previousPivot,pivot,t);
      const coasting=coastTime>0;
      coastTime=Math.max(0,coastTime-h);
      if(!coasting)length=T.MathUtils.lerp(length,active?extendedLength:restLength,1-Math.exp(-h*(active?18:4)));
      const maxLength=length*scale;
      start.copy(position);
      if(!active){
        rest.copy(stepPivot).addScaledVector(backwards,restLength*.94*scale);
        offset.copy(rest).sub(position).setY(0);
        velocity.addScaledVector(offset,24*h);
        const damping=1-Math.exp(-h*(coasting?3.2:6));
        velocity.x=T.MathUtils.lerp(velocity.x,ownerVelocity.x,damping);
        velocity.z=T.MathUtils.lerp(velocity.z,ownerVelocity.z,damping);
      }else{
        const drag=Math.exp(-h*.85);
        velocity.x*=drag;velocity.z*=drag;
        castTime+=h;
        // Transfer the opening snap of the stern to the outgoing hammer.
        // Nothing in the cast depends on an enemy's position.
        const cast=Math.max(0,1-castTime/.24)*T.MathUtils.clamp(yawRate,-2.4,2.4)*
          T.MathUtils.clamp(ownerVelocity.length()/4,0,1)*3.7*scale*h;
        velocity.x-=backwards.z*cast;
        velocity.z+=backwards.x*cast;
        if(castSide&&!locked&&centerVelocity.lengthSq()>1){
          // The outward radius is perpendicular to the path over ground, not
          // to the hull heading. A sliding hull points inside its own curve.
          stepCenter.lerpVectors(previousCenter,hullCenter,t);
          // The displacement gives the tangent at the middle of this step.
          // Advance it to the substep's actual position along the curve.
          outerRadius.copy(course).applyAxisAngle(up,courseAngle*(t-.5));
          outerRadius.set(-castSide*outerRadius.z,0,castSide*outerRadius.x);
          aft.copy(backwards).setY(0).normalize();
          lateral.set(-aft.z,0,aft.x);
          offset.copy(stepPivot).sub(stepCenter);
          const stern=offset.dot(aft),height=position.y-stepPivot.y;
          const reach=Math.sqrt(Math.max(0,maxLength**2-height**2));
          const margin=radius*.84;
          const sideReach=Math.sqrt(Math.max(0,reach**2-margin**2));
          // During the first part of the cast the ideal ray can cross the
          // stern. Lead around the end of the transom until the ray clears.
          const angle=Math.atan2(outerRadius.dot(lateral),outerRadius.dot(aft));
          const sideOffset=offset.dot(lateral);
          const limit=Math.atan2(sideReach+Math.sign(angle)*sideOffset,stern+margin);
          const safeAngle=T.MathUtils.clamp(angle,-Math.max(0,limit),Math.max(0,limit));
          outerRadius.copy(aft).multiplyScalar(Math.cos(safeAngle)).addScaledVector(lateral,Math.sin(safeAngle));
          offset.y=0;
          const along=offset.dot(outerRadius);
          const span=Math.sqrt(Math.max(0,reach**2-(offset.lengthSq()-along**2)));
          castPoint.copy(stepCenter).addScaledVector(outerRadius,along+span);
          relative.copy(castPoint).sub(position).setY(0).divideScalar(h).clampLength(0,velocityLimit);
          velocity.x=relative.x;velocity.z=relative.z;
        }
      }
      const water=combat.waveHeight(position.x,position.z);
      const height=T.MathUtils.clamp(water+radius*.12,stepPivot.y-.4*scale,stepPivot.y+.20*scale);
      velocity.y+=(height-position.y)*h*34;
      velocity.y*=Math.exp(-h*4);
      velocity.clampLength(0,velocityLimit);
      headVelocity.copy(velocity);
      next.copy(start).addScaledVector(velocity,h);
      // The moving tether and rotating transom can carry the head. Transfer
      // their motion directly and keep position corrections out of the impact velocity.
      relative.copy(headVelocity).sub(ownerVelocity);
      offset.copy(next).sub(stepPivot);
      if(offset.dot(backwards)<radius*.82){
        const clearanceSpeed=relative.dot(backwards)+offset.dot(rearSpeed);
        headVelocity.addScaledVector(backwards,-Math.min(0,clearanceSpeed));
      }
      if(coasting||offset.lengthSq()>maxLength**2){
        offset.normalize();
        relative.copy(headVelocity).sub(ownerVelocity);
        const radialSpeed=relative.dot(offset);
        if(radialSpeed>1.6&&active)
          combat.worldSound?.('chainPull',stepPivot,Math.min(.52,.12+radialSpeed*.042),.86+Math.min(.4,radialSpeed*.032));
        headVelocity.addScaledVector(offset,-(coasting?radialSpeed:Math.max(0,radialSpeed)));
      }
      headVelocity.clampLength(0,velocityLimit);
      fitLength(next,stepPivot,maxLength,radius,coasting);
      if(locked){
        locked.time+=h;
        const {body,local,normal}=locked;
        if(locked.time>=.30){
          body.group.updateWorldMatrix(true,false);
          point.copy(local).applyMatrix4(body.group.matrixWorld);
          offset.copy(start).sub(point);
          const gap=radius*2.45;
          if(offset.dot(hitNormal.copy(normal).transformDirection(body.group.matrixWorld))>gap||
            start.distanceToSquared(body.group.position)>(body.radius+gap)**2)locked=null;
        }
      }
      let nearest=null;
      for(const body of nearby){
        if(body.removed)continue;
        targetVelocity.set(body.vx,0,body.vz);
        // Sweep in the target's current frame, including crossings between samples.
        from.copy(start).addScaledVector(targetVelocity,dt-n*h);
        to.copy(next).addScaledVector(targetVelocity,dt-(n+1)*h);
        const distance=from.distanceTo(to);
        if(distance<.0001||from.distanceToSquared(body.group.position)>(body.radius+radius+distance)**2)continue;
        const contact=combat.shellContact(body.group,from,to,radius,body);
        if(contact&&(!nearest||contact.distance/distance<nearest.t))
          nearest={body,contact,t:contact.distance/distance};
      }
      if(!nearest){
        position.copy(next);
        velocity.copy(headVelocity);
        continue;
      }
      const {body,contact}=nearest,normal=contact.normal;
      coastTime=0;
      position.lerpVectors(start,next,T.MathUtils.clamp(nearest.t,0,1)).addScaledVector(normal,.035*scale);
      fitLength(position,stepPivot,maxLength,radius);
      const surfaceVelocity=body.velocityAt?.(contact);
      if(surfaceVelocity)targetVelocity.copy(surfaceVelocity);
      else targetVelocity.set(body.vx+body.spin*(contact.point.z-body.center.z),0,body.vz-body.spin*(contact.point.x-body.center.x));
      relative.copy(headVelocity).sub(targetVelocity);
      const speed=Math.max(0,-relative.dot(normal));
      if(speed>.01)velocity.copy(relative).addScaledVector(normal,speed).multiplyScalar(.32)
        .addScaledVector(normal,.16*speed).add(targetVelocity);
      else velocity.copy(headVelocity);
      if(!locked&&active&&speed>=1.1){
        locked={body,local:body.group.worldToLocal(contact.point.clone()),
          normal:normal.clone().transformDirection(inverse.copy(body.group.matrixWorld).invert()),time:0};
        if(!body.wreck){
          const force=Math.min(49,1.30*speed**1.52);
          const result=combat.collisionDamage(body,{mesh:contact.object,plates:contact.object.userData.hullSkin},
            contact.point,normal.x,normal.z,force,'flail',contact.incoming,contact);
          if(result)combat.flailImpact?.(body,contact,result,relative,speed);
          if(body.cutContact){
            body.removed=combat.checkHullFracture(body.enemy,{...body.cutContact,collision:true});
            body.cutContact=null;
          }
          if(result){
            const volume=Math.min(.96,.34+speed*.056);
            if(combat.worldSound){
              combat.worldSound(result.metal?'hammerSteel':'hammerWood',contact.point,volume,1.12-.23*volume);
              if(result.hole)combat.worldSound('hammerHole',contact.point,.67*volume);
            }else combat.collisionSound(contact.point,result.metal,null,speed,0);
          }
          flail.lastHit={body,point:contact.point.clone(),speed,force,hole:!!result?.hole,metal:!!result?.metal,
            before:headVelocity.clone(),after:velocity.clone()};
        }
      }
    }
    previousPivot.copy(pivot);
    previousCenter.copy(hullCenter);
    previousCourse.copy(course);
    previousBackwards.copy(nextBackwards);
    previousYaw=yaw;
    inverse.copy(rack.matrixWorld).invert();
    draw(localHead.copy(position).applyMatrix4(inverse));
    sample(dt);
  }
  function enlarge(){
    if(enlarged)return;
    enlarged=true;
    const original=head.userData.breakCell?.originalScale;
    original?.multiplyScalar(1.25);
    head.scale.multiplyScalar(1.25);
    if(head.userData.breakCell)updateFittingCenters(group,head);
  }
  const flail={anchor,head,links,position,velocity,lastHit:null,ready,reset,step,syncDamage,enlarge,
    get radius(){return headRadius*head.scale.x;}};
  group.userData.parts.sternFlail.onFit=reset;
  reset();
  return flail;
}

// Visuals only. Keep the first obstruction supplied by the host authoritative.
// One curved sheet for the aerated core, one batch of world-space drops and mist.
function makeMonitorWater(T,outlet,wide=false){
  const jet=new T.Group();
  jet.name='高压水流';outlet.add(jet);
  function effect(geo,shader){
    const mat=new T.ShaderMaterial({...shader,transparent:true,depthWrite:false,side:T.DoubleSide});
    mat.forceSinglePass=true;
    const fx=new T.Mesh(geo,mat);
    fx.frustumCulled=false;fx.userData.ownedMaterial=true;
    jet.add(fx);
    return fx;
  }
  const uniforms={clock:{value:0},radius:{value:0},arc:{value:0},free:{value:0},fade:{value:0},opacity:{value:1}};
  effect(new T.PlaneGeometry(1,1,1,wide?72:36),{
    defines:wide?{WIDE_OUTLET:1}:{},uniforms,
    vertexShader:`
      uniform float radius,arc,free,clock;
      varying vec3 flow;
      void main(){
        float u=uv.y;
        vec3 line=modelMatrix[2].xyz;
        float lengthAlong=length(line)*u;
        float phase=lengthAlong-13.*clock;
        vec3 p=modelMatrix[3].xyz+line*u;
        p.y+=arc*u*(1.-u-free);
        vec3 tangent=line+vec3(0.,arc*(1.-2.*u-free),0.);
        vec3 side=cross(tangent,cameraPosition-p);
        side*=inversesqrt(max(dot(side,side),.000001));
        #ifdef WIDE_OUTLET
          // A wide jet has slower cross-stream displacement. Small
          // aerated streaks travel inside the jet rather than zigzagging.
          float churn=.72*sin(phase*1.28)+.34*sin(phase*2.8+1.);
        #else
          float churn=sin(phase*5.7)+.53*sin(phase*11.3+1.);
        #endif
        float spread=min(lengthAlong,11.);
        float width=radius*(1.+spread*.33)*(1.+.12*churn);
        float across=uv.x*2.-1.;
        p+=side*width*(across+.085*churn*sin(u*3.14159));
        flow=vec3(across,lengthAlong,u);
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      uniform float clock,fade,opacity;
      varying vec3 flow;
      float randomAt(vec2 p){
        vec3 h=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
        h+=dot(h,h.yzx+33.33);
        return fract((h.x+h.y)*h.z);
      }
      float noise2d(vec2 p){
        vec2 q=floor(p),f=fract(p);
        f=f*f*(3.-2.*f);
        return mix(mix(randomAt(q),randomAt(q+vec2(1.,0.)),f.x),
                   mix(randomAt(q+vec2(0.,1.)),randomAt(q+1.),f.x),f.y);
      }
      void main(){
        float x=flow.x,d=flow.y;
        #ifdef WIDE_OUTLET
          float foam=noise2d(vec2(x*6.,(d-clock*18.)*.84));
        #else
          float foam=noise2d(vec2(x*4.,(d-clock*13.)*3.));
        #endif
        float streak=noise2d(vec2(x*10.+foam,(d-clock*11.)*1.7));
        float aerated=smoothstep(.1,7.,d);
        float edge=abs(x)+(foam-.5)*(.24+.6*aerated);
        float body=1.-smoothstep(.16,1.,edge);
        float flecks=smoothstep(.32,.84,.46*foam+.54*streak);
        vec3 water=mix(vec3(.33,.59,.66),vec3(.93,.98,1.),.17+.76*flecks+.12*aerated);
        float a=body*(.60+.55*flecks-.22*aerated)+.09*(1.-x*x);
        a*=1.-fade*smoothstep(.46,1.,flow.z);
        gl_FragColor=vec4(water,a*opacity);
      }`
  });
  const limit=320,geo=new T.InstancedBufferGeometry();
  geo.setIndex([0,1,2,0,2,3]);
  geo.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));
  function field(name){
    const attr=new T.InstancedBufferAttribute(new Float32Array(limit*4),4);
    attr.setUsage(T.DynamicDrawUsage);geo.setAttribute(name,attr);return attr;
  }
  const center=field('centerSize'),trail=field('motionAlpha');
  effect(geo,{
    vertexShader:`
      attribute vec4 centerSize,motionAlpha;
      varying vec2 q;
      varying float alpha;
      void main(){
        q=position.xy;
        alpha=motionAlpha.w;
        vec4 p=viewMatrix*vec4(centerSize.xyz,1.);
        vec2 v=(mat3(viewMatrix)*motionAlpha.xyz).xy;
        float speed=length(v);
        vec2 axis=speed>.0001?v/speed:vec2(1.,0.);
        p.xy+=(axis*q.x+vec2(-axis.y,axis.x)*q.y)*centerSize.w+v*q.x;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      varying vec2 q;
      varying float alpha;
      void main(){
        float mask=max(0.,1.-dot(q,q));
        gl_FragColor=vec4(.87,.96,.98,mask*mask*alpha);
      }`
  }).renderOrder=1;
  const V=()=>new T.Vector3(),origin=V(),axis=V(),side=V(),up=V(),end=V();
  // Small deterministic pool. Never draw from the game's combat RNG.
  const drops=Array.from({length:limit},()=>({p:V(),v:V(),life:0}));
  let seed=673,last=-Infinity,next=0,budget=0;
  function rand(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;}
  function stop(){
    jet.visible=false;geo.instanceCount=0;last=-Infinity;budget=0;
    for(const drop of drops)drop.life=0;
  }
  function draw(length,hit,time,strength,heightAt,curve){
    outlet.updateWorldMatrix(true,false);
    const scale=axis.setFromMatrixColumn(outlet.matrixWorld,2).length();
    axis.normalize();origin.setFromMatrixPosition(outlet.matrixWorld);
    side.setFromMatrixColumn(outlet.matrixWorld,0).normalize();
    up.crossVectors(axis,side);end.copy(origin).addScaledVector(axis,length);
    const impact=hit==='hole'||hit==='plate';
    const free=hit==='miss';
    const power=Math.sqrt(Math.min(strength,1.6));
    let arc=curve??(4.905*Math.min(.92,length/14)**2);
    // A miss may land on the sea before reaching the host's range limit.
    // Clip the visual arc only. No hit, water volume or wave impulse is awarded.
    let sea=hit==='sea';
    if(free&&heightAt){
      const gap=u=>{
        end.copy(origin).addScaledVector(axis,length*u);
        end.y-=arc*u*u;
        return end.y-heightAt(end.x,end.z);
      };
      if(gap(1)<0){
        let lo=0,hi=1;
        for(let k=0;k<8;k++){
          const mid=(lo+hi)*.5;
          if(gap(mid)>0)lo=mid;else hi=mid;
        }
        gap(lo);length*=lo;arc*=lo*lo;sea=lo>0;
        if(!sea){stop();return;}
      }
    }
    if(time<last||time-last>.25)stop();
    const dt=Number.isFinite(last)?time-last:1/24;
    last=time;
    jet.visible=true;jet.scale.z=length/scale;
    uniforms.clock.value=time;uniforms.arc.value=arc;
    uniforms.radius.value=.073*scale*power;
    uniforms.free.value=free?1:0;
    uniforms.fade.value=impact?0:sea?.38:1;
    uniforms.opacity.value=Math.min(1,power);
    // Shed water along the stream. At the plate, send a separate fan of
    // rebounding drops back out. A breach swallows most of that fan.
    budget+=dt*(impact||sea?960:630)*power;
    while(budget>=1){
      budget--;
      const d=drops[next];next=(next+1)%limit;
      const bounce=(impact||sea)&&rand()<(hit==='hole'?.21:.54);
      const mist=rand()<.25,angle=rand()*Math.PI*2;
      const cos=Math.cos(angle),sin=Math.sin(angle);
      if(bounce){
        const energy=(hit==='hole'?.56:1.2)*power;
        const lateral=(.8+4.3*rand())*energy;
        d.p.copy(end);
        d.v.copy(axis).multiplyScalar(-(.5+rand()*2.6)*energy)
          .addScaledVector(side,cos*lateral).addScaledVector(up,sin*lateral);
        if(sea){
          d.v.copy(side).multiplyScalar(cos*lateral).addScaledVector(axis,rand()*2.9);
          d.v.y=1.2+rand()*3.1;
        }else d.v.y+=1.8*energy;
        d.life=.19+.32*rand();
      }else{
        const u=Math.sqrt(rand());
        const spread=(.024+.016*u*length)*rand()*scale;
        d.p.copy(origin).addScaledVector(axis,length*u)
          .addScaledVector(side,cos*spread).addScaledVector(up,sin*spread);
        d.p.y+=arc*u*((free?0:1)-u);
        const speed=4+rand()*7;
        d.v.copy(axis).multiplyScalar(speed).addScaledVector(side,cos*1.22).addScaledVector(up,sin*1.22);
        d.v.y+=arc*((free?0:1)-2*u)*speed/length;
        d.life=Math.min(.14+.19*rand(),(1-u)*length/speed);
      }
      d.born=time-rand()*dt;
      d.radius=scale*(mist?.09+.14*rand():.014+.024*rand());
      d.opacity=power*(mist?.16:.55+.4*rand());
      d.stretch=mist?.002:.004+rand()*.009;
      d.drag=mist?5:1.5;
    }
    let n=0;
    for(const d of drops){
      const t=time-d.born;
      if(!d.life||t>=d.life)continue;
      const k=t/d.life;
      const drag=Math.exp(-d.drag*t),dist=(1-drag)/d.drag;
      const r=d.radius*(d.drag===5?1+1.4*k:1-.44*k);
      center.setXYZW(n,d.p.x+d.v.x*dist,d.p.y+d.v.y*dist-4.905*t*t,d.p.z+d.v.z*dist,r);
      const s=d.stretch;
      trail.setXYZW(n,d.v.x*drag*s,(d.v.y*drag-9.81*t)*s,d.v.z*drag*s,d.opacity*(1-k*k));
      n++;
    }
    geo.instanceCount=n;
    center.needsUpdate=trail.needsUpdate=true;
  }
  return {draw,stop};
}
