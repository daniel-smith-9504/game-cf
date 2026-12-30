'use strict';
const T=THREE, $=id=>document.getElementById(id), PI=Math.PI, TAU=PI*2, {abs,sin,cos,min,max,pow,sqrt,atan2,exp}=Math;
const clamp=(v,a=0,b=1)=>max(a,min(b,v)), mix=(a,b,t)=>a+(b-a)*t;
function smooth(a,b,v){v=clamp((v-a)/(b-a));return v*v*(3-2*v)}
function randGen(seed){return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)}
const rand=randGen(1381), V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z), color=n=>new T.Color(n), unitY=V(0,1,0);
let tour=null;
const scene=new T.Scene(), cam=new T.PerspectiveCamera(68,1,.12,1800);
let renderer;
try{
 renderer=new T.WebGLRenderer({canvas:$('play'),powerPreference:'high-performance',antialias:true,alpha:false,stencil:false});
}catch(e){$('loading').innerText='请在支持 WebGL 的浏览器中打开游戏';throw e}
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=T.PCFShadowMap;
renderer.setClearColor(0xb9e8fa);
const hemi=new T.HemisphereLight(0xfffaff,0xffe2ca,1.25), sun=new T.DirectionalLight(0xfff6e7,2.79);
scene.add(hemi,sun,sun.target);
sun.castShadow=true;
sun.shadow.mapSize.set(1024,1024);
Object.assign(sun.shadow.camera,{left:-14,right:14,top:15,bottom:-15,near:.5,far:75});
sun.shadow.normalBias=.018;sun.shadow.bias=-.00032;
scene.fog=new T.FogExp2(0xfff3db,.005);
let W=0,H=0,ratio=1,baseDpr=1,scale=1,small=false;
function resize(){
 W=window.innerWidth;H=window.innerHeight;ratio=W/H;
 small=ratio<.88;
 cam.aspect=ratio;
 cam.updateProjectionMatrix();
 baseDpr=Math.min(devicePixelRatio||1,2.5,sqrt(2160000/(W*H)));
 renderer.setPixelRatio(baseDpr*scale);
 renderer.setSize(W,H,false);
}
window.addEventListener('resize',resize);resize();
function makeCanvas(w,h=w){let c=document.createElement('canvas');c.width=w;c.height=h;return c.getContext('2d')}
function tex(c,repeat=false){let t=new T.CanvasTexture(c.canvas);t.colorSpace=T.SRGBColorSpace;if(repeat)t.wrapS=t.wrapT=T.RepeatWrapping;return t}
function blobTex(){
 let c=makeCanvas(96),g=c.createRadialGradient(48,48,1,48,48,48);
 [0,.45,.65,.86,1].forEach((x,i)=>g.addColorStop(x,'rgba(255,255,255,'+[1,.82,.57,.15,0][i]+')'));c.fillStyle=g;c.fillRect(0,0,96,96);return tex(c)
}
const soft=blobTex(), plane=new T.PlaneGeometry(1,1);
function shade(w,d,opacity=.5){
 let m=new T.Mesh(plane,new T.MeshBasicMaterial({map:soft,transparent:true,opacity,color:0x1e130f,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));
 m.rotation.x=-PI/2;m.scale.set(w,d,1);return m
}
const rgbCache=new Map();
function rgb(n){if(!rgbCache.has(n))rgbCache.set(n,color(n).toArray());return rgbCache.get(n)}
// Mesh batching keeps paint, glazing, trim and rubber in one draw per moving assembly.
class Batch{
 constructor(){this.p=[];this.c=[];this.i=[];this.g=[]}
 vertex(p,col,gloss=.28){
  let i=this.p.length/3;this.p.push(...p);this.c.push(...rgb(col));this.g.push(gloss);return i
 }
 quad(a,b,c,d,col,g){
  let k=this.vertex(a,col,g);this.vertex(b,col,g);this.vertex(c,col,g);this.vertex(d,col,g);this.i.push(k,k+1,k+2,k,k+2,k+3)
 }
 tri(a,b,c,col,g){
  let k=this.vertex(a,col,g);this.vertex(b,col,g);this.vertex(c,col,g);this.i.push(k,k+1,k+2)
 }
 box(x,y,z,w,h,d,col,g){
  w*=.5;h*=.5;d*=.5;
  let a=[x-w,y-h,z-d],b=[x+w,y-h,z-d],c=[x+w,y+h,z-d],e=[x-w,y+h,z-d],f=[x-w,y-h,z+d],i=[x+w,y-h,z+d],j=[x+w,y+h,z+d],k=[x-w,y+h,z+d];
  this.quad(f,i,j,k,col,g);this.quad(b,a,e,c,col,g);this.quad(k,j,c,e,col,g);this.quad(a,b,i,f,col,g);this.quad(a,f,k,e,col,g);this.quad(i,b,c,j,col,g)
 }
 rod(a,b,r,col,g=.2,n=6,r2=r){
  const A=V(...a),B=V(...b),dir=B.clone().sub(A).normalize(),u=V().crossVectors(dir,abs(dir.y)<.92?unitY:V(1,0,0)).normalize(),v=V().crossVectors(dir,u);
  let k=this.p.length/3;
  for(let i=0;i<n;i++){
   let q=i*TAU/n,p=u.clone().multiplyScalar(cos(q)).addScaledVector(v,sin(q));
   this.vertex(A.clone().addScaledVector(p,r).toArray(),col,g); this.vertex(B.clone().addScaledVector(p,r2).toArray(),col,g);
   let j=k+2*i,l=k+(i+1)%n*2;
   this.i.push(j,l,l+1,j,l+1,j+1);
  }
  for(let end=0;end<2;end++){
   let o=this.p.length/3;
   for(let j=0;j<n;j++){let m=(k+j*2+end)*3;this.vertex(this.p.slice(m,m+3),col,g)}
   for(let j=1;j<n-1;j++)if(end)this.i.push(o,o+j,o+j+1);else this.i.push(o,o+j+1,o+j);
  }
 }
 geometry(){
  let b=new T.BufferGeometry();
  for(let [name,data,n] of [['position',this.p,3],['color',this.c,3],['gloss',this.g,1]])b.setAttribute(name,new T.Float32BufferAttribute(data,n));
  b.setIndex(this.i);b.computeVertexNormals();return b
 }
 mesh(m=paintMat){let o=new T.Mesh(this.geometry(),m);o.castShadow=true;o.receiveShadow=true;return o}
}
const paintMat=new T.MeshPhongMaterial({side:T.DoubleSide,vertexColors:true,shininess:48,specular:0x282931});
paintMat.onBeforeCompile=s=>{
 s.vertexShader='attribute float gloss; varying float coat;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ncoat=gloss;');
 s.fragmentShader='varying float coat;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
  vec3 e=normalize(vViewPosition);
  vec3 r=inverseTransformDirection(reflect(-e,normal),viewMatrix);
  float sky=smoothstep(.03,.21,r.y);
  float fr=pow(1.0-abs(dot(normal,e)),3.);
  vec3 env=mix(vec3(.29,.21,.16),mix(vec3(.72,.85,1.),vec3(.08,.18,.37),max(0.,r.y)),sky);
  env*=1.-.88*(1.-smoothstep(.02,.095,abs(r.y-.065+.03*sin(r.x*19.)+.02*sin(r.z*51.))));
  env+=vec3(.96)*pow(max(0.,dot(r,normalize(vec3(.6,.52,.58)))),18.);
  env+=vec3(.85,.85,.92)*smoothstep(.985,.999,max(0.,1.-abs(r.y-.37)));
  outgoingLight+=env*(.068+fr*.64)*coat+pow(max(0.,dot(r,normalize(vec3(.46,.75,.52)))),170.)*3.2*coat;
  #include <opaque_fragment>`);
};
const frameMat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
function showError(e){$('loading').hidden=false;$('loading').textContent='加载出现问题，请重新打开网页。'+String(e.message||e).slice(0,120)}
window.addEventListener('error',e=>showError(e.error||e));

