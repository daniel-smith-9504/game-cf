'use strict';
const radius=1.265, half=.95, eye=.48;
const steel=new T.ShaderMaterial({
 uniforms:{finishId:{value:0},fuel:{value:0},heat:{value:0},wearLevel:{value:0},crush:{value:0}},
 side:T.DoubleSide,
 vertexShader:`
 attribute vec3 info;
 varying vec3 nrm,view,st;
 varying vec2 detail;
 void main(){
  st=info;detail=uv;
  vec4 mv=modelViewMatrix*vec4(position,1.);
  nrm=normalMatrix*normal;
  view=-mv.xyz;
  gl_Position=projectionMatrix*mv;
 }`,
 fragmentShader:`
 uniform float finishId,fuel,heat,wearLevel,crush;
 varying vec3 nrm,view,st;
 varying vec2 detail;
 float hash(vec2 p){vec3 k=fract(p.xyx*vec3(.1031,.11369,.13787));k+=dot(k,k.yzx+19.19);return fract((k.x+k.y)*k.z);}
 float glint(float x,float center,float width){float u=(x-center)/width;return exp(-u*u);}
 void main(){
  float a=detail.y; float x=detail.x;
  vec3 n=normalize(nrm);if(!gl_FrontFacing)n=-n;
  vec3 v=normalize(view);
  vec3 r=(vec4(reflect(-v,n),0.)*viewMatrix).xyz;
  vec3 worldN=(vec4(n,0.)*viewMatrix).xyz;
  float brushed=hash(vec2(floor(x*450.),floor(a*22.)))-.5;
  float t=r.y+.009*sin(a*71.+x*.8)+.016*sin(14.*a+x*1.1)+brushed*.018;
  vec3 sky=mix(vec3(.047,.038,.041),vec3(.38,.32,.28),smoothstep(-1.,.0,t));
  sky=mix(sky,vec3(.36,.43,.59),smoothstep(-.07,.11,t));
  sky=mix(sky,vec3(.105,.138,.211),smoothstep(.14,1.,t));
  sky+=vec3(.24,.22,.24)*glint(t,.11,.056);
  sky+=vec3(.15,.15,.165)*glint(t,-.09,.16);
  sky+=vec3(.88,.79,.76)*glint(t,.05,.055)*glint(r.x,.21,.19);
  sky+=vec3(.35,.38,.45)*glint(t,.69,.15);
  sky-=vec3(.082,.075,.067)*glint(t,.54,.09);
  sky+=vec3(1.,.94,.84)*2.1*glint(r.y,.51,.085)*glint(r.x,.59,.24)*max(r.z,0.);
  float edge=pow(1.-abs(dot(n,v)),3.);
  sky+=vec3(.18,.195,.195)*edge;
  float stripe=(brushed+.52*(hash(vec2(floor(x*690.),0.))-.5))*.047;
  vec3 c=sky*(.65+stripe+.009*sin(a*127.));
  if(st.x>0.5 && st.x<1.5){
   float s=x*88.-a/6.283;
   float wave=1.-smoothstep(.0,.8,fwidth(s));
   float rings=mix(.74,.37+.28*sin(s*6.283)+.15*cos(s*12.566),wave);
   float rim=step(1.244,x)+1.-step(.499,x);
   float tone=dot(worldN,normalize(vec3(.5,.9,.6)))*.24+.36;
   c=vec3(.84,.89,.99)*(tone*(rings+.12*sin(x*174.)+.038*sin(x*322.))+rim*.17);
   c+=sky*(.56+.38*sin(a*2.))*.5;
   c*=mix(.37,1.,smoothstep(.48,.59,x));
   c+=vec3(.5)*glint(x,1.255,.007);
  }else if(st.x>1.5 && st.x<2.5){
   c=sky*.11+vec3(.014,.012,.016);
   c*=.32+pow(abs(x),2.);
  }else{
   c+=.009*sin(x*2.65+sin(a*5.))+.007*glint(x,-.75,.05)+.019*cos(a*5.);
   c+=.2*glint(abs(x),.939,.006);
   c*=1.-.44*glint(abs(x),.924,.004);
   c*=1.-.71*glint(abs(a),.008,.014);
   c*=1.-.042*glint(sin(a*3.+.06*x),.25,.07);
   c+=.12*glint(a,.034,.011);
   if(st.x>2.5)c*=.22;
  }
  float scuff=hash(floor(vec2(x*227.,a*108.)));
  c*=1.-st.y*(.61+scuff*.21);
  c+=st.y*(step(.93,scuff)*.16+glint(sin(a*135.+x*8.),.4,.12)*.14);
  c*=.69+.31*smoothstep(-.86,.34,worldN.y);
  if(finishId>.5&&st.x<2.5){
   if(finishId<1.5)c=c*vec3(1.94,1.12,.14)+vec3(.087,.031,.001);
   else if(finishId<2.5)c=c*vec3(.55,.12,.045)+vec3(.99,.1,.006)*(.36+.41*sin(a*12.+x*7.)+.23*sin(a*27.-x*23.));
   else if(finishId<3.5)c=mix(c,vec3(.65,.14,.021),step(.66,abs(x))*.9);
   else if(finishId<4.5)c=c*vec3(.16,.27,.39)+vec3(.008,.014,.03);
   else if(finishId<5.5)c=c*vec3(.43,.028,.96)+vec3(.053,.001,.14)*abs(sin(a*12.+x*16.));
   else c=st.x>1.5?c*vec3(2.2,1.27,.72):vec3(.97,.955,.91)*(.64+.35*worldN.y+.04*cos(x*93.)*sin(a*87.))*(.95+.05*sign(sin(18.*a)));
  }
  c+=fuel*vec3(1.,.34,.015)*(glint(abs(x),.88,.055)+.12);
  if(wearLevel>.01&&st.x<.5){
   float gouge=sin(a*9.+sin(a*3.)*.7+x*.28);
   float streak=hash(vec2(floor(x*248.),floor(a*1.27)));
   float torn=smoothstep(.89-.23*wearLevel,1.,abs(x)+.045*sin(a*16.));
   float grit=smoothstep(.5,.98,streak+.16*scuff)*(.35+.65*glint(gouge,.1,.84));
   c*=1.-wearLevel*(.13+.64*grit+.17*torn);
   c=mix(c,vec3(.11,.049,.028),wearLevel*torn*streak*.74);
   float line=glint(gouge+.05*sin(96.*x),0.,.047)*smoothstep(.04,.64,abs(x+.46*sin(a*2.)));
   c*=1.-.79*wearLevel*line;
   c+=wearLevel*(vec3(.63,.76,.88)*step(.97,scuff)*grit+vec3(.41,.36,.26)*glint(abs(x),.835+.02*sin(4.*a),.009));
  }
  if(crush>0.){
   // Expose the laminated rim and bare steel along the scraped folds.
   float endcap=step(.5,st.x)*(1.-step(1.5,st.x));
   float layers=fract(x*16.-a/6.283+.04*sin(5.*a));
   float seams=(1.-smoothstep(.04,.14,layers))*(1.-smoothstep(.1,.65,fwidth(x*24.)));
   float scratch=hash(floor(vec2(x*154.,a*1.8)));
   float nick=step(.93,scratch)*(.34+.66*scuff);
   vec3 metal=mix(c,vec3(dot(c,vec3(.28,.57,.15)))*vec3(.9,.97,1.05),.6);
   metal=mix(metal,sky*.55+vec3(.021,.019,.016),.49*(1.-endcap));
   metal*=.89-.13*scuff-.65*endcap*seams;
   metal+=vec3(.67,.67,.63)*(.18*endcap*glint(layers,.19,.06)+.11*nick);
   metal*=.6+.4*smoothstep(-.15,.48,worldN.y+.21*endcap);
   metal*=mix(1.,smoothstep(.45,.72,x)*.86+.14,endcap);
   if(st.x>1.5 && st.x<2.5)metal*=.09+.14*pow(abs(x),5.);
   c=mix(c,metal,crush);
  }
  if(heat>0.){
   float band=st.x<.5?abs(x):x*.75;
   float flame=glint(band,.866,.108)+glint(band,.722,.018)*.74;
   c+=heat*(vec3(1.,.128,.012)*(.16+edge*.56+flame*2.2)+vec3(1.,.83,.23)*glint(band,.875,.047)*2.);
   c+=heat*vec3(.036,.56,.97)*glint(band,.61,.015);
  }
  gl_FragColor=vec4(max(c,vec3(.001)),1.);
  #include <colorspace_fragment>
 }`
});
function makeRoll(){
 const group=new T.Group(), axle=new T.Group();
 let pos=[],uv=[],ix=[],info=[],shape=[];
 function sheet(type,N,M,fn){
  let base=shape.length;
  for(let j=0;j<=M;j++)for(let i=0;i<=N;i++){
   let u=i/N,v=j/M;
   let [x,r,a]=fn(u,v);
   shape.push([x,r,a]);pos.push(x,cos(a)*r,sin(a)*r);uv.push(type===1?r:x,a);info.push(type,0,0);
   if(i&&j){let k=base+i+j*(N+1);ix.push(k-N-2,k-1,k,k-N-2,k,k-N-1)}
  }
 }
 sheet(0,128,24,(u,v)=>[half*(2*v-1),radius+.013*(1-u)+.024*exp(-u*65),u*TAU]);
 for(let side of [-1,1])sheet(1,128,7,(u,v)=>[half*side,eye+v*(radius-eye+.013*(1-u)+.024*exp(-u*65)),u*TAU]);
 sheet(2,80,2,(u,v)=>[(v*2-1)*half,eye,u*TAU]);
 sheet(3,24,2,(u,v)=>[half*(u*2-1),radius+.037*v,0]);
 let g=new T.BufferGeometry();
 g.setIndex(ix);g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('info',new T.Float32BufferAttribute(info,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();
 let spool=new T.Mesh(g,steel);axle.add(spool);spool.castShadow=true;group.add(axle);scene.add(group);
 let shadow=shade(3.35,1.32,.76);scene.add(shadow);
 let impacts=0,dirty=false,grade=0;
 const support=new Float32Array(128*3);
 const cut=new Float32Array(shape.length*3);
 // Keep dents and scuffs until the next run, with bounded deformation per vertex.
 function dent(x,a,force){
  x=clamp(x,-.92,.92);let wide=2.35+.76*cos(a),skew=.52*sin(a);
  for(let i=0;i<shape.length;i++){
   const [u,r,t]=shape[i];if(r<=eye)continue;
   let x1=(u-x)*wide;if(abs(x1)>2.65)continue;
   let y=sin(.5*(t-a))*8.8+x1*skew+.12*sin(u*17),q=x1*x1+y*y;if(q>7)continue;
   let m=exp(-q*1.27),j=i*3;
   let d=force*(.013*exp(-abs(q-1.3)*3)-m*(.117+.032*sin(27*u+18*t)+.012*cos(81*t-15*u)));
   const sc=m*force*1.3,dx=m*.068*Math.sign(u)*force;
   cut[j]=d<0?max(-.21,cut[j]+d*(1+min(0,cut[j])/.21)):cut[j]<0?cut[j]:max(cut[j],d);
   cut[j+1]=min(1,cut[j+1]+sc*(1-cut[j+1]));
   cut[j+2]=clamp(cut[j+2]+dx,-.125,.125)
  }
  impacts++;dirty=true
 }
 function wear(value){
  const amount=Math.round(smooth(.12,1,value)*60)/60;
  if(grade!==amount){grade=amount;steel.uniforms.wearLevel.value=grade;dirty=true}
 }
 function rebake(){
  const p=g.attributes.position,inf=g.attributes.info;
  for(let i=0;i<shape.length;i++){
   const [x,r,a]=shape[i];
   let d=cut[i*3],scuff=cut[i*3+1],dx=cut[i*3+2],depth=pow(clamp((r-eye)/(radius-eye)),1.8);
   let sprout=exp(-a*11)*min(.112,impacts*.011)*(.53+x*.38+.19*sin(5*x));
   // The crushed patch on the left edge and the buckle on the right recur once per turn.
   const flat=exp(-5*(1-cos(a-.9-x*.43))),kink=exp(-8*(1-cos(a-3.74+x*.43)));
   const deformation=grade*(.052*cos(2*a)+.038*sin(3*a+x*1.3)-(.226-.122*x)*flat-(.126+.108*x)*kink+.028*sin(8*a+4*x));
   let rr=r+depth*(d+sprout+deformation);
   if(inf.getX(i)===3)rr=r+depth*(d+deformation+sprout*(r-radius)/.037);
   const lip=grade*depth*pow(abs(x)/half,5)*(.032*sin(6*a)+.028*sin(11*a+2*x));
   p.setXYZ(i,x+dx*depth+lip,cos(a)*rr,sin(a)*rr);inf.setY(i,clamp(scuff)*depth)
  }
  // Cache the lowest projection at the left rim, centre and right rim for each angle.
  for(let k=0;k<128;k++){
   const sy=cos(k*TAU/128),sz=sin(k*TAU/128);
   for(let row=0;row<3;row++){
    let h=0;
    for(let j=-13;j<=13;j++){
     const index=row*12*129+((k+j)&127);
     h=max(h,p.getY(index)*sy+p.getZ(index)*sz)
    }
    support[k*3+row]=h
   }
  }
  p.needsUpdate=inf.needsUpdate=true;g.computeVertexNormals();dirty=false
 }
 function contact(r){
  if(dirty)rebake();
  const q=(PI-r.angle)*128/TAU,slot=Math.floor(q),u=q-slot,j=(slot&127)*3,k=((slot+1)&127)*3;
  const l=mix(support[j],support[k],u),m=mix(support[j+1],support[k+1],u),rr=mix(support[j+2],support[k+2],u);
  r.surface=max((l+rr)*.5,m);r.pitch=clamp((rr-l)/(2*half),-.15,.15)
 }
 return {group,axle,shadow,spool,
  dent,wear,contact,
  clean(){cut.fill(0);impacts=0;wear(0);steel.uniforms.crush.value=0;g.boundingSphere=null;dirty=true},
  update(){if(dirty)rebake()}
 }
}
const roll=makeRoll();

