'use strict';
// Distances are measured along the chute. Gravity acts in both the track and normal directions.
const stops=[62,112,164,218,275,334,395,459,526,596,683], finish=stops.at(-1);
const stages=stops.map((s,i)=>({s,start:i?stops[i-1]+(i===10?42:33+min(5,i)): -40,end:s+(i===10?23:14)}));
const gaps=stages.slice(0,-1).map((q,i)=>({a:q.end,b:stages[i+1].start,extra:i===9?13:6}));
function overGap(s){if(tour)return tour.type==='endless'&&s>0&&s%100>80&&s%100<96;return gaps.some(g=>s>g.a&&s<g.b)}
const floorHalf=4.6, bend=5.45;
function roadFactor(){return tour?.widthFactor||1}
function laneLimit(){return 6.56*roadFactor()}
function floorY(x){let a=max(0,abs(x)/roadFactor()-floorHalf);return bend-sqrt(max(0,bend*bend-a*a))}
function concrete(){
 const n=1536,c=makeCanvas(n),r=randGen(53739);
 c.fillStyle='#ead5b8';c.fillRect(0,0,n,n);
 for(let i=0;i<3300;i++){
  let w=6+r()*135,x=r()*n,y=r()*n;
  c.globalAlpha=r()*.028;c.fillStyle=r()<.53?'#734937':'#fffceb';
  c.beginPath();c.ellipse(x,y,w,w*(.05+r()*.8),0,0,TAU);c.fill()
 }
 c.globalAlpha=1;
 let img=c.getImageData(0,0,n,n),data=img.data;
 for(let i=0;i<data.length;i+=4){let v=(r()-.5)*13+(r()-.5)*7-pow(r(),80)*24;data[i]+=v;data[i+1]+=v;data[i+2]+=v}
 c.putImageData(img,0,0);
 function line(x,y,x2,y2,w,ink){
  c.strokeStyle=ink;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);c.stroke()
 }
 for(let i=0;i<7600;i++){
  let x=r()*n,y=r()*n; c.globalAlpha=.1+r()*.57;
  line(x,y,x+r()*1.5,y+1+r()**5*5,r()*1.7,r()<.7?'#735640':'#fff4ca')
 }
 for(let i=0;i<7;i++){
  let x=i*n/6;
  for(let j=0;j<2;j++){
   c.save();if(j){c.translate(n,0);c.rotate(PI/2)}
   c.globalAlpha=.16;line(x,0,x,n,5,'#987458');c.globalAlpha=.8;
   line(x+1.1,0,x+1.1,n,1.6,'#fff8e3');line(x,0,x,n,1.35,'#714f38');
   for(let k=0;k<54;k++){
    let a=r()*n,b=(r()-.5)*2;c.globalAlpha=.18+r()*.8;
    line(x+b,a,x+b*.5,a+r()*24,r()*2.2,'#553921')
   }
   c.restore()
  }
 }
 // Skids, chipped expansion joints, and hairline cracks.
 for(let i=0;i<147;i++){
  let x=r()*n,y=r()*n,dx=(r()-.5)*1.4,dy=r()-.17,f=.25+r()**3*2.4;
  for(let j=0,l=2+r()**3*33;j<l;j++){
   let u=x+dx*11+(r()-.5)*4,v=y+dy*12+(r()-.5)*4;
   c.globalAlpha=r()*.93;if(r()<.91)line(x,y,u,v,f*r()+.48,'#362012');
   if(r()<.28){c.globalAlpha=r()*.61;line(x,y,u+2,v-2,r()*4,'#533b2c')}
   x=u;y=v;dx+=(r()-.5)*.23;dy+=(r()-.5)*.18
  }
 }
 c.globalAlpha=.08;
 for(let i=0;i<37;i++){let x=r()*n,y=r()*n;line(x,y,x+r()*7,y+r()*390,2+r()*7,'#926340')}
 let t=tex(c,true);t.anisotropy=min(renderer.capabilities.getMaxAnisotropy(),8);return t
}
const roadTex=concrete(),roadMat=new T.MeshLambertMaterial({map:roadTex,vertexColors:true,side:T.DoubleSide});
let roads=[];
function buildRoad(q,idx){
 let group=new T.Group(), b=new Batch(),p=[],uv=[],indices=[],cs=[];
 const z1=-q.start,z2=-q.end,F=floorHalf,R=bend,points=[];
 function point(x,y,u,shade){points.push([x,y,u,shade])}
 for(let i=20;i>0;i--){let a=i*PI/40;point(-F-R*sin(a),R*(1-cos(a)),-F-R*a,1-.05*(i/20))}
 for(let i=-5;i<=5;i++)point(i*F/5,0,i*F/5,1);
 for(let i=1;i<=20;i++){let a=i*PI/40;point(F+R*sin(a),R*(1-cos(a)),F+R*a,1-.61*smooth(0,10,i))}
 for(let i=0;i<points.length;i++){
  let [x,y,u,v]=points[i];
  for(let z of [z1,z2]){p.push(x,y,z);uv.push(u/12+.5+idx*.224,z/12);cs.push(v,v,v)}
  if(i){let k=2*i;indices.push(k-2,k,k+1,k-2,k+1,k-1)}
 }
 let geo=new T.BufferGeometry();geo.setIndex(indices);
 for(let [k,a,n] of [['position',p,3],['uv',uv,2],['color',cs,3]])geo.setAttribute(k,new T.Float32BufferAttribute(a,n));
 geo.computeVertexNormals();
 const ramp=new T.Mesh(geo,roadMat);ramp.receiveShadow=true;group.add(ramp);
 for(let j=1;j<points.length;j++){
  const [x,y]=points[j-1],[u,v]=points[j];
  const outer=([x,y])=>[x+clamp((abs(x)-F)/R)*Math.sign(x)*.37,y-.37*(1-y/R)];
  let [a,h]=outer(points[j-1]),[l,k]=outer(points[j]);
  for(let z of [z1,z2])b.quad([x,y,z],[u,v,z],[l,k,z],[a,h,z],0xfff3cc);
  b.quad([a,h,z1],[l,k,z1],[l,k,z2],[a,h,z2],0xbea681)
 }
 for(let side of [-1,1]){
  let x=(F+R+.14)*side,z=(z1+z2)/2,d=z1-z2;
  b.box(x,R+.04,z,.67,.1,d,0xf5e4c2);
  for(let y of [.62,1.09])b.box(x,R+y,z,.085,.08,d,0xfffbee);
  let n=Math.ceil(d/3.4);
  for(let k=0;k<=n;k++){
   let zz=mix(z1-.09,z2+.09,k/n);
   b.box(x,R+.61,zz,.104,1.1,.104,0xe7e3d5);b.box(x,R+.145,zz,.24,.095,.27,0xa39d91)
  }
 }
 let trim=b.mesh(frameMat);group.add(trim);
 scene.add(group);roads.push(group)
}
stages.forEach(buildRoad);
let terrain;
function coast(){
 const tex=new T.TextureLoader().load(coastImage,()=>{if(typeof draw==='function')draw()});
 tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.MirroredRepeatWrapping;tex.anisotropy=4;
 const width=1060,h=1590,alpha=.665;
 let g=new T.PlaneGeometry(3400,2650,36,65),p=g.attributes.position,uv=g.attributes.uv;
 for(let i=0;i<p.count;i++){
  let x=p.getX(i),y=p.getY(i);
  x=Math.sign(x)*pow(abs(x/1700),1.5)*1700;y=Math.sign(y)*pow(abs(y/1325),1.46)*1325;p.setXY(i,x,y);
  uv.setXY(i,.531+x/width+.179*smooth(126,464,-y),.728+y/h);
  let rise=smooth(22,160,y)*(.6+.28*sin(.036*x+y*.012)+.16*cos(.068*x-y*.026));
  p.setZ(i,rise*(48+max(y-130,0)*.4))
 }
 let mat=new T.MeshBasicMaterial({map:tex,fog:false,color:0xffffff});
 const beach=new T.TextureLoader().load(beachImage,()=>{if(typeof draw==='function')draw()});
 beach.colorSpace=T.SRGBColorSpace;beach.anisotropy=4;
 mat.onBeforeCompile=s=>{
  s.uniforms.beach={value:beach};
  s.vertexShader='varying vec2 sandUV;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nsandUV=vec2(.5,.51)+position.xy/126.;');
  s.fragmentShader='uniform sampler2D beach; varying vec2 sandUV;\n'+s.fragmentShader.replace('#include <map_fragment>',`
   #include <map_fragment>
   vec2 edge=abs(sandUV-.5);
   float weight=1.-smoothstep(.32,.5,max(edge.x,edge.y));
   diffuseColor=mix(diffuseColor,texture2D(beach,sandUV),weight);
  `)
 };
 let land=terrain=new T.Mesh(g,mat);land.rotation.x=alpha-PI/2;land.position.set(0,-5,-finish-31);scene.add(land);
 // Local ground axes follow the real coast plane at the foot of the decline.
 let palms=new Batch(),r=randGen(839);
 for(let i=0;i<33;i++){
  let x=(r()-.5)*128,z=-(18+r()*32),h=4+r()*6,m=x+r()*3-1.5;
  palms.rod([x,-2.6,z],[m,h,z],.24,0x796049,.1,6,.12);
  for(let j=0;j<12;j++){
   let a=j*2.4+r()*.5,l=(2.2+r()*2.5)*h/9,dx=cos(a)*l,dz=sin(a)*l,lift=r()*3-1.7;
   const pt=(t,w)=>[m+t*dx+dz*w,h+lift*t+l*(.41*sin(PI*t)-abs(w)*.7),z+t*dz-dx*w];
   let col=[0x3a6521,0x7b991e,0x607f15,0x526d16,0x1f5415,0x94a641][j%6];
   for(let k=0;k<10;k++){
    let t=k/10;
    for(let d of [-1,1]){
     let w=(.056+.103*sin(t*PI))*d;
     palms.quad(pt(t,0),pt(t+.108,0),pt(t+.16,w*.73),pt(t+.08,w),col)
    }
   }
  }
 }
 let m=palms.mesh(frameMat);m.castShadow=m.receiveShadow=false;m.position.copy(land.position);m.rotation.x=alpha;scene.add(m);
 return m
}
const trees=coast();
function updateRoad(s){
 if(tour){drawWorld(s);return}
 roads.forEach((m,i)=>{m.visible=stages[i].end>s-30&&stages[i].start<s+265;m.children[1].castShadow=abs(stages[i].s-s)<66});
 trees.visible=finish-s<195;
}

