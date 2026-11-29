/* AZ3-inspired reactor hall. The spectrum's channels and rigid moving meshes
 * are reused verbatim; this module supplies a separate architectural scene. */
(function(root){'use strict';
const original=root.ReactorScene.createScene,TAU=Math.PI*2,S=17;
const sub=(a,b)=>a.map((v,i)=>v-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),norm=a=>{const n=Math.hypot(...a)||1;return a.map(v=>v/n);};
function createScene(count,detail='low',style='industrial'){
 const base=original(count,detail);if(style!=='az3')return base;
 const data=[],steel=[.31,.35,.36],silver=[.54,.58,.58],red=[.43,.055,.038],dark=[.085,.10,.11],yellow=[.64,.44,.075];
 function quad(p,n,col=steel,kind=6,tile=34,uv=[[0,0],[1,0],[1,1],[0,1]]){const t=norm(sub(p[1],p[0]));const face=Array.isArray(n[0])?norm(n.reduce((a,v)=>a.map((q,j)=>q+v[j]),[0,0,0])):n;const order=dot(cross(sub(p[1],p[0]),sub(p[2],p[0])),face)<0?[0,2,1,0,3,2]:[0,1,2,0,2,3];for(const i of order)data.push(...p[i],...(Array.isArray(n[0])?n[i]:n),...t,...uv[i],tile,-1,kind,...col);}
 function box(x,y,z,w,h,d,col=steel,kind=6,tile=34){const a=x-w/2,b=x+w/2,c=y-h/2,e=y+h/2,f=z-d/2,g=z+d/2;quad([[a,e,f],[b,e,f],[b,e,g],[a,e,g]],[0,1,0],col,kind,tile);quad([[a,c,g],[b,c,g],[b,c,f],[a,c,f]],[0,-1,0],col,kind,tile);quad([[a,c,f],[a,e,f],[a,e,g],[a,c,g]],[-1,0,0],col,kind,tile);quad([[b,c,g],[b,e,g],[b,e,f],[b,c,f]],[1,0,0],col,kind,tile);quad([[a,c,g],[a,e,g],[b,e,g],[b,c,g]],[0,0,1],col,kind,tile);quad([[b,c,f],[b,e,f],[a,e,f],[a,c,f]],[0,0,-1],col,kind,tile);}
 function tube(a,b,r=.06,col=steel,segments=10){const axis=norm(sub(b,a)),u=norm(cross(axis,Math.abs(axis[1])>.9?[1,0,0]:[0,1,0])),v=cross(axis,u);for(let i=0;i<segments;i++){const aa=TAU*i/segments,bb=TAU*(i+1)/segments;const p=(c,t)=>c.map((n,j)=>n+r*(u[j]*Math.cos(t)+v[j]*Math.sin(t)));quad([p(a,aa),p(a,bb),p(b,bb),p(b,aa)],[aa,bb,bb,aa].map(t=>u.map((n,j)=>n*Math.cos(t)+v[j]*Math.sin(t))),col);}}
 function beam(a,b,w=.16,h=.24,col=steel){const axis=norm(sub(b,a)),u=norm(cross(axis,Math.abs(axis[1])>.9?[1,0,0]:[0,1,0])),v=norm(cross(axis,u));const pts=c=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(q=>c.map((n,j)=>n+q[0]*u[j]*w/2+q[1]*v[j]*h/2));const aa=pts(a),bb=pts(b);for(let k=0;k<4;k++){const j=(k+1)%4;quad([aa[k],aa[j],bb[j],bb[k]],norm(cross(sub(aa[j],aa[k]),axis)),col);}quad(aa,axis.map(n=>-n),col);quad(bb,axis,col);}
 function straightRail(a,b,y,col=red){const dist=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.ceil(dist/1.4));for(const hh of [.55,1.08])tube([a[0],y+hh,a[1]],[b[0],y+hh,b[1]],hh>1?.043:.025,col,8);for(let k=0;k<=n;k++){const t=k/n,x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t;tube([x,y,z],[x,y+1.1,z],.032,col,8);}}
 function deck(x0,x1,z0,z1,y){box((x0+x1)/2,y-.15,(z0+z1)/2,x1-x0,.30,z1-z0,steel);quad([[x0,y+.002,z0],[x1,y+.002,z0],[x1,y+.002,z1],[x0,y+.002,z1]],[0,1,0],steel,13);}
 function pipe(points,r=.20,col=silver){
  const path=[points[0]],add=p=>{if(Math.hypot(...sub(p,path[path.length-1]))>.00001)path.push(p);};
  for(let i=1;i<points.length-1;i++){const c=points[i],incoming=sub(points[i-1],c),outgoing=sub(points[i+1],c),trim=Math.min(.65,Math.hypot(...incoming)*.35,Math.hypot(...outgoing)*.35),u=norm(incoming),v=norm(outgoing),a=c.map((x,j)=>x+u[j]*trim),b=c.map((x,j)=>x+v[j]*trim);add(a);for(let k=1;k<=12;k++){const t=k/12;add(c.map((x,j)=>(1-t)*(1-t)*a[j]+2*t*(1-t)*x+t*t*b[j]));}}
  add(points[points.length-1]);let previous=null;const rings=[];
  for(let i=0;i<path.length;i++){
   const axis=norm(sub(path[Math.min(path.length-1,i+1)],path[Math.max(0,i-1)]));
   const u=previous?norm(previous.map((x,j)=>x-axis[j]*dot(previous,axis))):norm(cross(axis,Math.abs(axis[1])>.9?[1,0,0]:[0,1,0])),v=cross(axis,u);previous=u;
   rings.push(Array.from({length:16},(_,j)=>{const a=TAU*j/16,n=u.map((x,k)=>x*Math.cos(a)+v[k]*Math.sin(a));return{p:path[i].map((x,k)=>x+r*n[k]),n};}));
  }
  for(let i=0;i<rings.length-1;i++)for(let j=0;j<16;j++){const k=(j+1)%16,a=rings[i],b=rings[i+1];quad([a[j].p,a[k].p,b[k].p,b[j].p],[a[j].n,a[k].n,b[k].n,b[j].n],col);}
 }

 function band(r0,r1,y,col,kind=6,start=0,end=TAU,n=160){for(let i=0;i<n;i++){const a=start+(end-start)*i/n,b=start+(end-start)*(i+1)/n;quad([[r0*Math.sin(a),y,r0*Math.cos(a)],[r1*Math.sin(a),y,r1*Math.cos(a)],[r1*Math.sin(b),y,r1*Math.cos(b)],[r0*Math.sin(b),y,r0*Math.cos(b)]],[0,1,0],col,kind,34,[[0,0],[1,0],[1,1],[0,1]]);}}
 function wall(r,y0,y1,col,kind=6,start=0,end=TAU,n=160){for(let i=0;i<n;i++){const a=start+(end-start)*i/n,b=start+(end-start)*(i+1)/n,m=(a+b)/2;quad([[r*Math.sin(a),y0,r*Math.cos(a)],[r*Math.sin(b),y0,r*Math.cos(b)],[r*Math.sin(b),y1,r*Math.cos(b)],[r*Math.sin(a),y1,r*Math.cos(a)]],[Math.sin(m),0,Math.cos(m)],col,kind,34);}}
 function arcTube(r,y,start,end,col=red,rad=.04,n=80){for(let i=0;i<n;i++){const a=start+(end-start)*i/n,b=start+(end-start)*(i+1)/n;tube([r*Math.sin(a),y,r*Math.cos(a)],[r*Math.sin(b),y,r*Math.cos(b)],rad,col,8);}}
 function rail(r,y,start=0,end=TAU,panels=false,n=80){arcTube(r,y+1.05,start,end,red,.047,n);arcTube(r,y+.54,start,end,steel,.029,n);for(let i=0;i<=n;i+=2){const a=start+(end-start)*i/n;tube([r*Math.sin(a),y,r*Math.cos(a)],[r*Math.sin(a),y+1.08,r*Math.cos(a)],.036,red,8);if(panels&&i<n&&i%8<6){const b=start+(end-start)*(i+1.8)/n,m=(a+b)/2;quad([[r*Math.sin(a),y+.14,r*Math.cos(a)],[r*Math.sin(b),y+.14,r*Math.cos(b)],[r*Math.sin(b),y+.77,r*Math.cos(b)],[r*Math.sin(a),y+.77,r*Math.cos(a)]],[Math.sin(m),0,Math.cos(m)],red);}}}
 // Keep only the original flush core collar and the real gaps between wells.
 for(let k=0;k<base.vertices.length;k+=S*3){let keep=true;for(let j=0;j<3;j++)if(Math.hypot(base.vertices[k+j*S],base.vertices[k+j*S+2])>10.02)keep=false;if(keep){const v=base.vertices,aa=[v[k+17]-v[k],v[k+18]-v[k+1],v[k+19]-v[k+2]],bb=[v[k+34]-v[k],v[k+35]-v[k+1],v[k+36]-v[k+2]];if(Math.hypot(...cross(aa,bb))>1e-8)for(let j=0;j<S*3;j++)data.push(v[k+j]);}}
 // Lower hall floor and open cylindrical support under the lifted reactor deck.
 band(9.05,33,-3.2,[.36,.39,.39],11,0,TAU,160);
 wall(9.02,-3.2,-.11,[.27,.29,.30]);
 for(const y of [-2.95,-2.65,-1.72,-1.35,-.34]){band(9.03,9.23,y,silver);wall(9.23,y-.12,y,steel);}
 wall(9.035,-2.35,-1.90,red,7);wall(9.035,-.95,-.58,red,7);
 for(let i=0;i<36;i++){const a=TAU*i/36;tube([9.13*Math.sin(a),-3.05,9.13*Math.cos(a)],[9.13*Math.sin(a),-.13,9.13*Math.cos(a)],.046,silver,8);}
 band(10.0,11.7,-.13,steel,13);wall(11.7,-.43,-.13,dark);band(11.30,11.38,-.125,yellow,7);
 // Guard rails stop at the actual access bridge openings.
 const gateLo=Math.acos(4.1/11.56),gateHi=Math.acos(1.9/11.56);
 for(const [lo,hi]of [[0,gateLo],[gateHi,TAU-gateHi],[TAU-gateLo,TAU]])rail(11.56,-.13,lo,hi,true,Math.max(8,Math.ceil((hi-lo)*15)));
 for(let i=0;i<24;i++){const a=TAU*i/24,s=Math.sin(a),c=Math.cos(a);beam([9.12*s,-.50,9.12*c],[11.55*s,-.50,11.55*c],.15,.22);beam([9.18*s,-1.6,9.18*c],[11.50*s,-.55,11.50*c],.10,.10,dark);}
 // Two supported bridges meet the circular deck along an exact curved edge.
 for(const side of [-1,1]){
  for(let k=0;k<12;k++){const z0=1.9+k*2.2/12,z1=1.9+(k+1)*2.2/12,x0=side*Math.sqrt(11.7**2-z0**2),x1=side*Math.sqrt(11.7**2-z1**2),xo=side*19.6;quad([[x0,-.13,z0],[xo,-.13,z0],[xo,-.13,z1],[x1,-.13,z1]],[0,1,0],steel,13);quad([[x0,-.43,z0],[x1,-.43,z1],[xo,-.43,z1],[xo,-.43,z0]],[0,-1,0],dark);}
  for(const z of [1.9,4.1])beam([side*Math.sqrt(11.7**2-z**2),-.38,z],[side*19.6,-.38,z],.25,.35);
  for(const x of [14.5,19.1])for(const z of [2.15,3.85]){beam([side*x,-3.2,z],[side*x,-.43,z],.22,.22);box(side*x,-3.12,z,.65,.16,.65,silver);}
  straightRail([side*Math.sqrt(11.56**2-1.9**2),1.9],[side*19.6,1.9],-.13);
  straightRail([side*Math.sqrt(11.56**2-4.1**2),4.1],[side*17.55,4.1],-.13);straightRail([side*19.6,1.9],[side*19.6,4.1],-.13);
  // A real first/last landing and stringers, with <= 0.192 m risers.
  const x=side*18.5,n=16,rise=3.07/n,run=4.64/n;
  for(let k=0;k<n;k++)box(x,-.13-(k+1)*rise-.07,4.1+(k+.5)*run,1.8,.14,run,steel);
  for(const dx of [-.86,.86]){beam([x+dx,-.36,4.1],[x+dx,-3.40,8.74],.14,.25,dark);tube([x+dx,.95,4.1],[x+dx,-2.12,8.74],.04,red,10);for(let k=0;k<=n;k+=2){const z=4.1+k*run,h=-.13-k*rise;tube([x+dx,h,z],[x+dx,h+1.08,z],.03,red,8);}}
 }
 // Two rear pressure vessels, with curved skins, turned collars and pipe elbows.
 function vessel(x,z,r=1.15,y0=-3.2,y1=5.5){for(let i=0;i<48;i++){const a=TAU*i/48,b=TAU*(i+1)/48,m=(a+b)/2;quad([[x+r*Math.cos(a),y0,z+r*Math.sin(a)],[x+r*Math.cos(b),y0,z+r*Math.sin(b)],[x+r*Math.cos(b),y1,z+r*Math.sin(b)],[x+r*Math.cos(a),y1,z+r*Math.sin(a)]],[a,b,b,a].map(t=>[Math.cos(t),0,Math.sin(t)]),silver);}for(const y of [y0+.2,y0+.45,y1-.25,y1]){for(let i=0;i<48;i++){const a=TAU*i/48,b=TAU*(i+1)/48;quad([[x+(r+.07)*Math.cos(a),y-.07,z+(r+.07)*Math.sin(a)],[x+(r+.07)*Math.cos(b),y-.07,z+(r+.07)*Math.sin(b)],[x+(r+.07)*Math.cos(b),y+.07,z+(r+.07)*Math.sin(b)],[x+(r+.07)*Math.cos(a),y+.07,z+(r+.07)*Math.sin(a)]],[Math.cos((a+b)/2),0,Math.sin((a+b)/2)],dark);}}const profile=Array.from({length:13},(_,i)=>{const t=i/12*1.48;return[r*Math.cos(t),y1+.60*r*Math.sin(t)];});
 for(let j=0;j<profile.length-1;j++)for(let i=0;i<48;i++){const [ra,ya]=profile[j],[rb,yb]=profile[j+1],a=TAU*i/48,b=TAU*(i+1)/48,m=(a+b)/2;quad([[x+ra*Math.cos(a),ya,z+ra*Math.sin(a)],[x+ra*Math.cos(b),ya,z+ra*Math.sin(b)],[x+rb*Math.cos(b),yb,z+rb*Math.sin(b)],[x+rb*Math.cos(a),yb,z+rb*Math.sin(a)]],[a,b,b,a].map((t,k)=>{const rr=k<2?ra:rb,yy=k<2?ya:yb;return norm([rr*Math.cos(t),Math.max(0,yy-y1)/.36,rr*Math.sin(t)]);}),silver);}
 for(let i=0;i<12;i++){const a=TAU*i/12;tube([x+(r+.06)*Math.cos(a),y1-.10,z+(r+.06)*Math.sin(a)],[x+(r+.06)*Math.cos(a),y1+.10,z+(r+.06)*Math.sin(a)],r*.022,dark,6);}}
 for(const side of [-1,1]){const x=side*12.8,z=-9.7;vessel(x,z,1.15,-2.90,5.5);vessel(x+side*2.35,z,.74,-2.90,3.4);for(const xx of [x,x+side*2.35])box(xx,-3.05,z,2.6,.30,2.6,dark);
  pipe([[x,6.05,z],[x,7,z],[x,7,-17.4],[side*16.5,7,-17.4],[side*16.5,-1.9,-17.4],[side*16.5,-1.9,-6.38],[side*6.10,-1.9,-6.38]],.20);
  // The second vessel joins the same return circuit, not an open stub.
  pipe([[x+side*2.35,3.82,z],[x+side*2.35,4.8,z],[side*16.5,4.8,-10.8],[side*16.5,-1.9,-10.8]],.12);
  for(const zz of [-15.8,-11.0,-7.2]){beam([side*16.5,-3.2,zz],[side*16.5,-2.18,zz],.09,.09);box(side*16.5,-2.14,zz,.55,.09,.25,dark);}
 }
 // Wall-side U galleries with open staircase shafts and continuous landings.
 const levels=[-3.2,2.3,6.2,10.2];
 for(const y of levels.slice(1)){
  deck(-21.9,21.9,-21.55,-18,y);straightRail([-18.2,-18],[18.2,-18],y);
  for(const side of [-1,1]){
   const X=v=>side*v;deck(Math.min(X(18.2),X(21.9)),Math.max(X(18.2),X(21.9)),-18,-7.6,y);
   straightRail([X(18.2),-18],[X(18.2),-7.6],y);straightRail([X(21.8),-21.3],[X(21.8),-7.6],y);
   deck(Math.min(X(17),X(21.5)),Math.max(X(17),X(21.5)),-7.6,-6.2,y);
   deck(Math.min(X(17),X(18.2)),Math.max(X(17),X(18.2)),-6.2,0,y);
   straightRail([X(17),-6.2],[X(17),1.3],y);straightRail([X(18.2),-6.2],[X(18.2),0],y);straightRail([X(18.2),-6.2],[X(21.5),-6.2],y);
   deck(Math.min(X(17),X(21.5)),Math.max(X(17),X(21.5)),0,1.3,y);straightRail([X(17),1.3],[X(21.5),1.3],y);
   straightRail([X(21.5),0],[X(21.5),1.3],y);
  }
 }
 // Two switchback stairs connect the ground floor to every gallery level.
 for(const side of [-1,1])for(let level=0;level<3;level++){
  const lo=levels[level],hi=levels[level+1],mid=(lo+hi)/2,n=Math.ceil((hi-lo)/.4),rise=(hi-lo)/(2*n),run=4/n;
  const inner=side*19.0,outer=side*20.65;
  deck(Math.min(side*18.2,side*21.5),Math.max(side*18.2,side*21.5),-5.4,-4,mid);
  straightRail([side*18.2,-5.4],[side*21.5,-5.4],mid);
  for(const [x,start,direction,y0]of [[inner,0,-1,lo],[outer,-4,1,mid]]){
   for(let k=0;k<n;k++)box(x,y0+(k+1)*rise-.07,start+direction*(k+.5)*run,1.35,.14,run,steel);
   for(const dx of [-.66,.66]){beam([x+dx,y0-.25,start],[x+dx,y0+n*rise-.25,start+direction*4],.14,.22,dark);tube([x+dx,y0+1.08,start],[x+dx,y0+n*rise+1.08,start+direction*4],.038,red,8);for(let k=0;k<=n;k+=2){const z=start+direction*k*run,h=y0+k*rise;tube([x+dx,h,z],[x+dx,h+1.1,z],.028,red,8);}}
  }
 }
 // Frame columns, bolted feet and floor beams carry the gallery and crane loads.
 for(const side of [-1,1])for(const z of [-20.3,-13.8,-7.9,1.5]){const x=side*21.35;beam([x,-3.2,z],[x,17.1,z],.28,.35);box(x,-3.09,z,.8,.22,.85,silver);for(const dx of [-.26,.26])for(const dz of [-.28,.28])tube([x+dx,-2.97,z+dz],[x+dx,-2.88,z+dz],.037,dark,6);for(const y of levels.slice(1))beam([side*18.2,y-.25,z],[side*21.8,y-.25,z],.18,.38);}
 for(const x of [-14,-7,0,7,14]){beam([x,-3.2,-20.3],[x,17.1,-20.3],.28,.35);for(const y of levels.slice(1))beam([x,y-.25,-21.5],[x,y-.25,-18],.18,.38);}
 for(const side of [-1,1])for(const z of [-5.35,1.3]){beam([side*21.6,-3.2,z],[side*21.6,11.4,z],.22,.28);beam([side*17.05,-3.2,z],[side*17.05,10.1,z],.20,.20);for(const y of levels.slice(1))beam([side*17.05,y-.23,z],[side*21.6,y-.23,z],.18,.30);}
 for(const side of [-1,1])for(let k=0;k<3;k++)beam([side*21.6,levels[k]-.05,-5.35],[side*21.6,levels[k+1]-.15,1.3],.10,.10,dark);
 // Human-scale angled control desks in front of the core.
 for(const x of [-4.1,0,4.1]){box(x,-2.38,13.0,1.85,1.60,1.42,[.39,.42,.41]);box(x,-1.52,13.0,1.95,.13,1.54,dark);quad([[x-.84,-1.38,13.58],[x+.84,-1.38,13.58],[x+.84,-.84,12.43],[x-.84,-.84,12.43]],[0,.9,.43],[1,1,1],9,2);for(const side of [-1,1])box(x+side*.91,-1.10,12.99,.08,.57,1.4,dark);box(x,-2.55,13.74,1.44,.75,.05,dark);}
 // Tall concrete cladding with red lower panels, seam ribs, doors and strip lamps.
 for(let i=-5;i<=5;i++){
  const x=i*3.8;box(x,6.9,-21.8,3.76,20.2,.46,[.57,.59,.57],12);box(x,-1.55,-21.54,3.65,3.3,.08,red);box(x+1.9,6.9,-21.48,.13,20.2,.12,dark);box(x,12.8,-21.1,2.85,.11,.14,[.68,.75,.77],8);
  if(Math.abs(i)<=1||Math.abs(i)===5){box(x,-1.1,-21.43,1.5,2.8,.10,dark);box(x,-1.1,-21.36,1.3,2.55,.05,[.18,.22,.23]);}
 }
 box(-5*3.8-1.9,6.9,-21.48,.13,20.2,.12,dark);
 for(const x of [-22.2,22.2])for(let j=-4;j<=2;j++){const z=j*3.8;box(x,6.9,z,.4,20.2,3.76,[.53,.56,.55],12);box(x-Math.sign(x)*.25,-1.5,z,.08,3.4,3.67,red);box(x-Math.sign(x)*.3,6.9,z+1.9,.24,20.2,.13,dark);box(x-Math.sign(x)*.43,12.8,z,.16,.11,2.85,[.68,.75,.77],8);}
 // Braced roof and supported crane trucks; wheel bottoms meet the runway rails.
 for(const z of [-20.8,-14.9,-8.5]){beam([-22,15.3,z],[22,15.3,z],.20,.22);beam([-22,17.0,z],[22,17.0,z],.18,.20);for(let x=-22;x<22;x+=3.7){beam([x,15.3,z],[Math.min(22,x+3.7),17.0,z],.07,.07);beam([x,17.0,z],[Math.min(22,x+3.7),15.3,z],.07,.07);}}
 for(const x of [-20.5,20.5]){box(x,13.8,-8.5,.65,.9,25,steel);box(x,14.3,-8.5,.7,.13,25,yellow);for(const z of [-20.3,-13.8,-7.9])beam([Math.sign(x)*21.35,13.1,z],[x,13.1,z],.30,.50);}
 // Luminaires bolt to the underside of the rear roof truss.
 for(const x of [-8,8]){box(x,15.09,-8.5,4.2,.20,.70,dark);quad([[x-1.95,14.975,-8.79],[x+1.95,14.975,-8.79],[x+1.95,14.975,-8.21],[x-1.95,14.975,-8.21]],[0,-1,0],[.82,.90,1.0],8);}
 box(0,13.4,-15.5,41,.95,1.45,yellow);
 for(const side of [-1,1]){const x=side*20.5;box(x,14.1,-15.5,.90,.43,2.7,dark);for(const z of [-16.55,-14.45]){tube([x-.36,14.555,z],[x+.36,14.555,z],.19,dark,24);for(const dx of [-.39,.39])box(x+dx,14.40,z,.12,.50,.18,steel);}}
 box(6.25,12.7,-15.5,2.5,.50,2.45,dark);for(const x of [6.0,6.5])tube([x,12.45,-15.5],[x,5.6,-15.5],.035,dark,8);
 box(6.25,5.3,-15.5,.95,.60,.45,yellow);pipe([[6.25,5.0,-15.5],[6.25,4.6,-15.5],[6.55,4.45,-15.5],[6.78,4.7,-15.5]],.075,steel);
 // Cabinets, base pipe runs and instrument panels give legible human scale.
 for(const x of [-15,-12,-9,9,12,15]){box(x,-1.8,-19.7,1.65,2.65,.72,dark);box(x,-1.55,-19.29,1.37,1.70,.10,[.39,.42,.40]);box(x,-.35,-19.20,1.14,.52,.055,[.25,.45,.58],9,2);tube([x-.55,-2.85,-19.16],[x-.55,-.8,-19.16],.018,silver,6);}
 // Authored typographic panels mounted on unobstructed gallery fascia bays.
 box(-2.2,8.52,-17.95,4.56,2.48,.06,dark);
 quad([[-4.4,7.34,-17.90],[0.0,7.34,-17.90],[0.0,9.70,-17.90],[-4.4,9.70,-17.90]],[0,0,1],[1,1,1],9,0);
 box(-8.6,4.42,-17.95,2.52,2.04,.06,dark);
 quad([[-9.8,3.45,-17.90],[-7.4,3.45,-17.90],[-7.4,5.39,-17.90],[-9.8,5.39,-17.90]],[0,0,1],[1,1,1],9,1);
 const lightViewProj=Array.from(root.ReactorScene.mul(root.ReactorScene.ortho(-21.5,21.5,-20.5,21.5,1,72),root.ReactorScene.lookAt([-19.8,35.5,10.6],[0,-.5,-2.0])));
 const vertices=new Float32Array(data),counts={...base.counts,staticVertices:vertices.length/S};counts.vertices=counts.staticVertices+counts.prototypeVertices*base.channels.length;counts.triangles=counts.vertices/3;counts.uploadedBytes=(vertices.length+base.prototypeVertices.length+base.instanceData.length)*4;
 return {...base,vertices,counts,lightViewProj,environment:'az3'};
}
root.ReactorScene={...root.ReactorScene,createScene};
})(typeof globalThis!=='undefined'?globalThis:this);
