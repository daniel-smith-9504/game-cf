// Half-submersible retrofit. Local +Z is forward, +Y up. Pass a dedicated
// mount in hull coordinates before finishStructure, not a scaled preview.
function fitDorsalBlade(T,hull,mount,plan,hullPoint){
  if(hull.userData.profileId!=='trim-submersible'||mount.parent!==hull)return null;
  if(mount.userData.dorsalBlade)return mount.userData.dorsalBlade;
  const deck=plan.deck;
  const seat=hullPoint(plan,.5+1.28/plan.length,0,0,deck,1,1).y+.1325;
  const V=(x,y,z)=>new T.Vector3(x,y,z);
  const colors=new Map(),pos=[],rgb=[];
  const iron=0x313e49,steel=0x647784,edge=0xddebed,brass=0xc29a61;
  const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.43,metalness:.26,
    side:T.DoubleSide,flatShading:true});
  function tri(a,b,c,tint){
    if(!colors.has(tint))colors.set(tint,new T.Color(tint));
    for(const v of [a,b,c]){pos.push(v.x,v.y-deck,v.z-1.34);colors.get(tint).toArray(rgb,rgb.length)}
  }
  function quad(a,b,c,d,tint){tri(a,b,c,tint);tri(c,d,a,tint)}
  function finish(name,parent){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
    g.computeVertexNormals();g.computeBoundingBox();pos.length=rgb.length=0;
    const m=new T.Mesh(g,material);m.position.set(0,deck,1.34);m.name=name;
    m.userData.dorsalIron=true;
    m.userData.partCapacity=.135;
    if(parent)m.userData.bearing=parent;
    else m.userData.footprint=[.67,.98];
    mount.add(m);return m;
  }
  function block(x,y,z,w,h,d,tint,top){
    const corners=s=>[[-1,-1],[-1,1],[1,1],[1,-1]].map(([a,b])=>V(x+a*w/2,y+s*h,z+b*d/2));
    const l=corners(0),u=corners(1);
    quad(...u,top);quad(...l.reverse(),iron);l.reverse();
    for(let i=0;i<4;i++){const j=(i+1)%4;quad(l[i],l[j],u[j],u[i],tint)}
  }
  // Twin feet straddle the existing ventilation slots. The fore hatch
  // remains outside the bridge, and there is no plate spanning the tower.
  for(const side of [-1,1])block(side*.317,seat,1.28,.086,.086,1.04,iron,steel);
  block(0,seat+.086,1.31,.72,.072,1.12,iron,0x687881);
  const base=finish('利刃鞍座');
  const floor=seat+.158;
  for(const side of [-1,1]){
    block(side*.111,floor,1.31,.067,.137,1.11,iron,steel);
    for(const z of [.86,1.31,1.76]){
      const a=V(side*.315,floor,z-.054),b=V(side*.315,floor,z+.054);
      const c=V(side*.142,floor+.126,z+.054),d=V(side*.142,floor+.126,z-.054);
      quad(a,b,c,d,0x566975);
      const m=V(side*.142,floor,z-.054),n=V(side*.142,floor,z+.054);
      tri(a,d,m,iron);tri(b,n,c,iron);
      // Hexagonal retaining bolts seated normal to each sloping gusset.
      const ring=(r,h)=>Array.from({length:6},(_,i)=>{
        const t=i*Math.PI/3,u=r*Math.cos(t);
        return V(side*(.232+.81*u+.59*h),floor+.060-.59*u+.81*h,z+r*Math.sin(t))
      });
      const lip=ring(.034,-.003),head=ring(.027,.017);
      for(let i=0;i<6;i++){const j=(i+1)%6;quad(lip[i],lip[j],head[j],head[i],0x826445)}
      for(let i=1;i<5;i++)tri(head[0],head[i],head[i+1],brass);
    }
  }
  // The fracture follows an irregular through-section. Both pieces have
  // their own closing faces, including the exposed metal of the stump.
  const point=([z,h,w],side)=>V(side*w,deck+h,z);
  const seam=[[.785,.735,.079],[.962,.687,.085],[1.068,.817,.087],
    [1.268,.693,.092],[1.468,.772,.085],[1.592,.69,.076],[1.804,.746,.045]];
  const foot=seam.map(([z,,w])=>[z,floor-deck,Math.min(w,.078)]);
  foot[6]=[1.858,floor-deck,.009];
  function cap(row,color){
    for(let i=1;i<row.length;i++)quad(point(row[i-1],1),point(row[i],1),point(row[i],-1),point(row[i-1],-1),color);
  }
  function panel(a,b,side,color){quad(point(a[0],side),point(a[1],side),point(b[1],side),point(b[0],side),color)}
  for(const side of [-1,1])for(let i=1;i<seam.length;i++)
    panel([foot[i-1],foot[i]],[seam[i-1],seam[i]],side,i===6?steel:0x455664);
  cap(seam,edge);cap(foot,iron);cap([foot[0],seam[0]],iron);cap([foot.at(-1),seam.at(-1)],steel);
  const root=finish('利刃根部',base);
  // A thick, recurved spine, a forged medial ridge and a polished bevel.
  // The apex is the first point to meet a level keel on ascent.
  const stations=[
    [seam[0],seam[2],seam[5],seam[6]],
    [[.92,1.09,.074],[1.125,1.09,.10],[1.58,1.09,.062],[1.693,1.09,.008]],
    [[1.01,1.48,.06],[1.146,1.48,.086],[1.436,1.48,.048],[1.537,1.48,.006]],
    [[1.06,1.805,.042],[1.152,1.805,.061],[1.299,1.805,.034],[1.378,1.805,.005]],
    [[1.038,2.016,.026],[1.092,2.016,.038],[1.18,2.016,.022],[1.236,2.016,.004]]
  ];
  const tip=[.945,2.29,0];
  stations.push([[1.007,2.148,.016],[1.038,2.148,.021],[1.104,2.148,.013],[1.135,2.148,.003]]);
  // Machine a shallow fuller between a raised spine and a narrow honed edge.
  const mix=(a,b,t,w)=>a.map((v,i)=>(v+(b[i]-v)*t)*(i===2?w:1));
  const profile=([a,b,c,d])=>[a,mix(a,b,.22,1.05),b,mix(b,c,.15,.85),
    mix(b,c,.34,.81),mix(b,c,.47,.96),c,mix(c,d,.78,1.04),d];
  const curves=stations[0].map((_,k)=>new T.CatmullRomCurve3(
    [...stations.map(row=>V(...row[k])),V(...tip)],false,'catmullrom'));
  const rows=[profile(stations[0])];
  for(let i=3;i<=3*(stations.length-1);i++)
    rows.push(profile(curves.map(c=>c.getPoint(i/(3*stations.length)).toArray())));
  const tones=[0x83959c,0x405663,0x536975,0x314753,0x83959c,0x728794,0xadbec2,edge];
  for(const side of [-1,1]){
    // Triangulate against every notch instead of bridging the break.
    for(const [start,end,j,k] of [[0,2,0,2],[2,5,2,6],[5,6,6,8]]){
      for(let i=start;i<end;i++)tri(point(seam[i],side),point(seam[i+1],side),point(rows[1][j],side),tones[j]);
      for(let i=j;i<k;i++)tri(point(seam[end],side),point(rows[1][i+1],side),point(rows[1][i],side),tones[i]);
    }
    for(let j=0;j<tones.length;j++){
      for(let i=2;i<rows.length;i++)
        panel(rows[i-1].slice(j,j+2),rows[i].slice(j,j+2),side,tones[j]);
      tri(point(rows.at(-1)[j],side),point(rows.at(-1)[j+1],side),point(tip,side),tones[j]);
    }
  }
  for(const j of [0,tones.length]){
    const strip=rows.map(r=>r[j]);cap(strip,j?edge:steel);
    tri(point(strip.at(-1),1),point(strip.at(-1),-1),point(tip,1),edge);
  }
  const blade=finish('船顶利刃',root);
  const outline=[tip,...rows.slice().reverse().map(row=>row.at(-1)),foot.at(-1)];
  const cutting=outline.map(v=>point(v,0).sub(blade.position));
  // Only the intact blade has a cutting edge. World samples follow heel,
  // pitch and parent scale. The remaining base is still ordinary geometry.
  function worldEdge(out=[]){
    out.length=cutting.length;
    for(let n=blade;n;n=n.parent)if(!n.visible){out.length=0;return out}
    if(!base.visible||!root.visible||!hull.children.includes(mount)||
       ![base,root,blade].every(m=>m.parent===mount)){out.length=0;return out}
    blade.updateWorldMatrix(true,false);
    for(let i=0;i<cutting.length;i++)(out[i]??=V()).copy(cutting[i]).applyMatrix4(blade.matrixWorld);
    return out;
  }
  function fracture(){blade.visible=false}
  const rig={base,root,blade,worldEdge,fracture};
  Object.defineProperty(mount.userData,'dorsalBlade',{value:rig,configurable:true});
  return rig;
}
