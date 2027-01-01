// Material work, local attachment and finite tissue loss. The rig supplies
// anatomy, geometry and the combinations of failed structures that disable it.
window.EmberwakeBio=(()=>{
  'use strict';
  const {weapon,tissue,volume:stock}=EmberwakeImpactTuning;
  let T,clock,sea,sites,tracks,serial=0;
  const listeners=new Set(),sat=x=>Math.max(0,Math.min(1,x)),V=()=>new T.Vector3();
  function reset(){sites=new WeakMap();tracks=new WeakMap()}
  function init(three,time,height){T=three;clock=time;sea=height;reset()}
  function anchor(c,local=c.object.worldToLocal(c.point.clone())){
    const m=c.object,g=m.geometry,pos=g.attributes.position;
    const ix=g.index,k=c.faceIndex*3;
    let ids=c.face?.c!=null?[c.face.a,c.face.b,c.face.c]:
      ix&&k>=0&&k+2<ix.count?[ix.getX(k),ix.getX(k+1),ix.getX(k+2)]:null;
    let weights,at=c.face?.a;
    if(ids){
      const [a,b,d]=ids.map(i=>V().fromBufferAttribute(pos,i));
      weights=T.Triangle.getBarycoord(local,a,b,d,V());
      if(weights&&Math.min(...weights.toArray())>=-.02){
        at=ids[weights.x>=weights.y&&weights.x>=weights.z?0:weights.y>=weights.z?1:2];
      }else ids=null;
    }
    if(at==null){
      let best=Infinity;
      for(let i=0,p=V();i<pos.count;i++){
        const d=p.fromBufferAttribute(pos,i).distanceToSquared(local);
        if(d<best){best=d;at=i}
      }
    }
    const offset=local.clone().sub(V().fromBufferAttribute(pos,at));
    function current(out=V()){
      if(m.geometry!==g||at>=pos.count||m.userData.arm!=null&&k>=g.drawRange.count)return null;
      if(ids&&ix&&ix===g.index&&k>=0&&ix.getX(k)===ix.getX(k+1))return null;
      if(!ids)return out.fromBufferAttribute(pos,at).add(offset);
      const p=V();out.set(0,0,0);
      for(let j=0;j<3;j++)out.addScaledVector(p.fromBufferAttribute(pos,ids[j]),weights.getComponent(j));
      return out;
    }
    return {mesh:m,at,ids,weights,current,world(){
      const p=current();return p&&m.localToWorld(p);
    }};
  }
  function cool(s,now,wet){
    s.temperature=wet?0:s.temperature*Math.exp(-.42*Math.max(0,now-s.time));
    s.time=now;
  }
  function quench(m,at){
    const site=sites.get(m)?.get(at);
    if(site)cool(site,clock(),true);
  }
  function read(mesh){
    const out=[];
    for(const s of sites.get(mesh)?.values()??[]){
      const point=s.anchor.world();
      if(!point)continue;
      const wet=point.y<=sea(point);
      cool(s,clock(),wet);
      out.push({...s,point,wet});
    }
    return out;
  }
  // Contact is measured once. Use the same work law for a shell, its
  // exposed bed and a bare organ. Units below are *local*, never global HP.
  // Only the actual contact can select an input. The keel and the bow both
  // report 'blade'. A ram under a bow blade is still a separate contact.
  function contactWork(mark,medium,c,opts){
    const {family,kind,force,incidence,temperature,brittle}=mark;
    const internal=!!opts.inside;
    const glancing=medium.glance+(1-medium.glance)*sat(incidence/tissue.glanceAngle);
    let gain=1;
    if(family==='projectile'){
      gain=glancing*machineWoundFactor(kind,internal)*(kind==='machine'?medium.smallBore??1:1);
    }else if(family==='blast'){
      gain=medium.blast*(mark.submerged?medium.waterShock:1);
    }else if(family==='heat'){
      // A dose from an already attached patch has passed the water test.
      // Zoned burns already integrate real seconds and overlapping sources.
      gain=opts.dose!=null?1:opts.thermal===false?1:
        medium.hot+medium.conduction*(medium.id==='shell'?brittle:temperature)+
        (internal?medium.exposed??0:0)+(medium.charLoss??0)*mark.char;
    }else if(family==='ram'){
      const wedge=mark.mass*mark.speed**2;
      if(kind==='ram')gain=glancing*(1+(opts.wedge??0)*(wedge>0?wedge/(wedge+24*force):0));
    }else if(family==='cut'&&c.feed>0){
      // The caller already tests actual displacement between successive bites.
      gain+=Math.min(tissue.feedLimit,c.feed*(opts.feed??0));
    }
    if(opts.purchase&&force>0&&c.slip!=null&&(kind==='blade'||kind==='ram')){
      const energy=.5*c.mass*mark.speed**2;
      gain+=.8*energy/(energy+12*force)+.55*sat((mark.depth-mark.step)/.38);
      if(kind==='blade')gain+=Math.min(1.6,Math.abs(c.slip)*2.4/force);
    }
    mark.substrate=medium.id;
    mark.inside=internal;
    // A second ray through an open lining still carries the original tool.
    // It hands over its remaining raw force, never an already scaled workload.
    const key=c.parentImpact?.inputKey??EmberwakeDamage.inputKey(kind,c.projectile,mark.keel);
    mark.inputKey=key;
    mark.work=Math.max(0,opts.dose??force)*gain*(key&&family!=='heat'?weapon[key]:1);
    if(family==='cut')mark.work/=medium.cutResistance;
    mark.glance=glancing;
    mark.layerLoss=0;
    mark.transfer=0;
  }
  // Match a material patch before changing the vertex buffer. A moving
  // attachment can pass its rest point; neither world distance nor the
  // ray-facing (flipped) normal identifies the side of a thin plate.
  function loadPlate(mark,sites,position,normal,spec){
    let patch,best=spec.radius**2;
    for(const q of sites){
      const d=q.p.distanceToSquared(position);
      if(d<best&&q.normal.dot(normal)>0){patch=q;best=d}
    }
    if(!patch){
      patch={p:position.clone(),normal:normal.clone(),total:0,hits:0,heat:0};
      sites.push(patch);
    }
    const heat=mark.family==='heat';
    if(heat)patch.heat=sat(patch.heat+spec.bake*mark.work);
    const brittle=heat?0:Math.min(tissue.brittleLimit,tissue.baked*patch.heat+tissue.brittle*mark.brittle);
    const prior=patch.total,capacity=spec.capacity;
    const applied=Math.min(mark.work*(1+brittle),spec.maxBite??Infinity);
    const loss=EmberwakeDamage.absorb(capacity-prior,applied);
    patch.total+=loss;patch.hits++;
    const ready=patch.total>=capacity&&patch.hits>=(spec.hits??1);
    mark.layerLoss=loss;
    mark.brittle=Math.max(patch.heat,mark.brittle);
    mark.breach=Math.min(.99,patch.total/capacity);
    return {patch,ready};
  }
  // A support and the tissue it carries have distinct failure modes.
  // Crushing loads can travel under intact armour, a small dent cannot.
  function support(mark,stock,trauma,key,capacity,detachable){
    const {spend,failed}=EmberwakeDamage;
    const local=spend(stock,key,mark.work,capacity);
    const severed=detachable&&failed(stock[key],capacity);
    const soft=mark.substrate!=='shell';
    const coupling=mark.family==='blast'?tissue.blastTransfer:mark.family==='ram'?tissue.ramTransfer:
      Math.max(0,mark.breach-tissue.crackStart)*tissue.crackTransfer;
    const transmitted=soft||mark.breach===1?mark.work:mark.layerLoss*coupling;
    if(soft)mark.layerLoss=local;
    mark.transfer=transmitted;
    const deep=spend(trauma,key,severed?capacity:transmitted,capacity);
    return {severed,deep,local};
  }
  // Split only real faces intersecting the sweep. A saturated patch that
  // missed every face is still a crack, never a new hole or an empty hit.
  function fracture(impact,mesh,loaded,radius,inward=null){
    if(!loaded.ready)return;
    const g=mesh.geometry,ix=g.index.array,keep=[],removed=[],center=V(),q=V(),n=V();
    const {position,normal}=g.attributes;
    for(let i=0;i<ix.length;i+=3){
      center.set(0,0,0);n.set(0,0,0);
      for(let j=i;j<i+3;j++){
        center.add(q.fromBufferAttribute(position,ix[j]));
        if(inward)n.add(q.fromBufferAttribute(normal,ix[j]));
      }
      const cut=impact.distance(center.multiplyScalar(1/3))<=radius&&(!inward||n.normalize().dot(inward)<.22);
      (cut?removed:keep).push(ix[i],ix[i+1],ix[i+2]);
    }
    if(!removed.length)return;
    loaded.patch.total=loaded.patch.hits=0;
    impact.data.breach=1;
    return {keep,removed};
  }
  // A volume query supplies only live, intersected cells and their distance
  // from the path. Empty space has no cost. A cell can only die once.
  function volume(mark,affected,budget,scale,tool,burst,strength,organs){
    const blast=mark.family==='blast';
    affected.sort((a,b)=>a.along-b.along);
    const initial=budget;
    let loss=0;
    for(const {cell,along,r} of affected){
      if(!(budget>0))break;
      const resistance=tool?stock.tool:cell.core==='heart'?stock.heart:cell.core?stock.core:stock.muscle;
      const protectedOrgan=cell.core||cell.organ==='gillL'||cell.organ==='gillR';
      const transfer=burst&&protectedOrgan?stock.shock*Math.pow(strength,.42)/(1+.32*Math.max(0,along)):
        tool?stock.toolTransfer:blast?stock.blastTransfer:stock.shotTransfer;
      const local=scale*sat(1.7-r)*transfer;
      const removed=EmberwakeDamage.absorb(Math.min(local,cell.health),budget,resistance);
      if(!removed)continue;
      cell.health-=removed;budget=Math.max(0,budget-removed*resistance);loss+=removed;
      const key=cell.core||cell.organ;
      if(key)organs[key]=(organs[key]||0)+removed;
    }
    mark.transfer=initial-budget;
    mark.layerLoss=loss;
    return loss;
  }
  function begin(c,kind,force,radius,opts={}){
    const mesh=c.object,local=mesh.worldToLocal(c.point.clone()),a=anchor(c,local);
    const g=mesh.geometry,now=clock(),point=c.point.clone(),wet=point.y<=sea(point);
    const scale=mesh.matrixWorld.getMaxScaleOnAxis()||1;
    let field=sites.get(mesh);
    if(!field||field.geometry!==g){
      sites.set(mesh,field=new Map());field.geometry=g;
    }
    const shot=c.projectile,tool=c.tool??(shot?.machineGun||shot?.bullet?'machine':kind);
    const family=EmberwakeDamage.family(tool),cut=family==='cut',blast=family==='blast';
    const heat=family==='heat',ram=family==='ram';
    const hard=opts.hard===true,defence=Math.max(.05,opts.defence??1);
    const tissueName=opts.tissue??(hard?'shell':'muscle');
    const normal=g.attributes.normal?V().fromBufferAttribute(g.attributes.normal,a.at).transformDirection(mesh.matrixWorld):
      (c.normal?.clone()??V().set(0,1,0));
    if(a.ids){
      const [u,v,w]=a.ids.map(i=>V().fromBufferAttribute(g.attributes.position,i));
      const n=v.sub(u).cross(w.sub(u));
      if(n.lengthSq()>1e-12)normal.copy(n).transformDirection(mesh.matrixWorld);
    }
    const direction=(c.incoming??normal.clone().negate()).clone().normalize();
    const reversed=normal.dot(direction)>0;
    if(reversed)normal.negate();
    const incidence=sat(-normal.dot(direction));
    const tangent=(c.tangent??direction).clone().projectOnPlane(normal).normalize();
    const bore=shot?.object?.scale?.x;
    const size=Math.max(.012,tool==='machine'?(shot?.impactRadius??.042*(bore||1)):radius||.15);
    const speed=c.speed??c.feed??c.closing??(shot?.duration&&shot.start&&shot.landing?shot.start.distanceTo(shot.landing)/shot.duration:0);
    const mass=Number.isFinite(c.mass)&&c.mass>0?c.mass:1;
    const kinetic=ram?.5*mass*speed*speed:force*(speed&&family==='projectile'?
      .65+.7*sat((speed/(tool==='machine'?135:43))**2):1);
    const energy=ram&&speed?force*(.6+.8*kinetic/(kinetic+force*12)):kinetic;
    const width=(blast?1.1+size*2:cut?.21+size*.48:ram?.54+size:tool==='machine'?.13+size:.28+size*1.5)/scale;
    let s=field.get(a.at);
    // A material vertex is the stable key, including on a swimming arm. Never use world proximity.
    if(!s||s.geometry!==g){
      s={geometry:g,anchor:a,depth:0,temperature:0,char:0,wear:0,time:now,count:0};
      field.set(a.at,s);
    }
    cool(s,now,wet);
    if(heat&&!wet){
      const dose=opts.dose??force*.16;
      s.temperature=sat(s.temperature+dose*.54);
      s.char=sat(s.char+dose*.26*s.temperature);
    }
    const brittle=hard?sat(.42*s.temperature+.58*s.char):0;
    const substrate=EmberwakeDamage.material(opts.material??(hard?'shell':'muscle'));
    const hardness=substrate.hardness*defence*(1-tissue.brittleSoftening*brittle);
    const angle=blast||heat?1:.14+.86*incidence;
    const work=Math.sqrt(Math.max(.0001,energy)/(26*hardness))*angle;
    const submerged=blast&&shot?.blastOrigin?shot.blastOrigin.y<=sea(shot.blastOrigin):wet;
    const travel=c.travel??speed*(c.duration??.18);
    const load=ram?Math.sqrt(.38/Math.max(.1,size)):
      cut?.55+.45*sat(travel/1.1):blast?(submerged?1.14:1):.7+.3*sat(size/.2);
    const step=Math.min(.26,(blast?.15:cut?.095:ram?.14:heat?.047:.105)*work*load*(heat&&opts.dose!=null?opts.dose:1));
    s.count++;s.depth=Math.min(.64,s.depth+step*(1+.24*s.wear));
    s.wear=sat(s.wear+step*substrate.wear);s.anchor=a;
    const path={from:c.stroke?.from.clone()??local.clone(),to:local.clone(),previous:null};
    if(cut||ram){
      const id=c.cutter??mesh,prev=tracks.get(id);
      if(prev&&prev.kind===tool&&prev.anchor.mesh===mesh&&now-prev.time<=.38){
        const q=prev.anchor.current();
        if(q&&q.distanceTo(local)<Math.max(width*5,1.5/scale)&&prev.normal.dot(normal)>.1){
          path.from.copy(q);path.previous=prev.anchor;
        }
      }
      tracks.set(id,{anchor:a,time:now,normal,kind:tool});
      if(path.previous)tangent.copy(local).sub(path.from).transformDirection(mesh.matrixWorld);
    }
    const chord=path.to.clone().sub(path.from),len=chord.lengthSq(),delta=V();
    function distance(p){
      if(!len)return p.distanceTo(local);
      delta.copy(p).sub(path.from);
      return delta.addScaledVector(chord,-sat(delta.dot(chord)/len)).length();
    }
    const data={id:++serial,time:now,mesh,anchor:a,point,local,normal,direction,tangent,
      kind:tool,family,part:opts.part??mesh.userData.region??mesh.name,tissue:tissueName,force,speed,energy,size,incidence,
      mass:ram?mass:null,travel:cut?travel:null,submerged,shrink:hard?0:.16*s.char,
      defence,hardness,width,step,depth:s.depth,temperature:s.temperature,char:s.char,brittle,wet,
      path:cut||ram?path:null,blastOrigin:shot?.blastOrigin?.clone()??(blast?point.clone():null),
      count:s.count,breach:0,deepLoss:0,failed:false,authority:opts.remote?'room':'local'};
    // Keep the keel action on the resolved wound, including exposed wound beds.
    if(c.stroke)data.stroke=EmberwakeDamage.stroke(c);
    if(c.landing===true||c.keelHit)data.keel=c.landing===true?'landing':c.keelHit;
    if(!opts.remote)contactWork(data,substrate,c,opts);
    return {data,distance,load(sites,position,spec){
      const n=normal.clone().transformDirection(mesh.matrixWorld.clone().invert());
      return loadPlate(data,sites,position,reversed?n.negate():n,spec);
    },finish(result={}){
      Object.assign(data,result);
      data.penetrated=data.breach>=1||data.deepLoss>0;
      data.residual=c.residual??0;
      data.stage=hard?(data.breach>=1?'broken':data.breach>.64?'cracked':data.brittle>.22?'brittle':
        s.temperature>.05?'hot':'intact'):(s.char>.84?'carbonized':s.char>.4?'charred':s.char>.1?'dry':
        s.temperature>.05?'hot':'intact');
      s.last=data;c.bioImpact=data;
      EmberwakeDamage.tissue(data,hard);
      for(const fn of listeners)try{fn(data)}catch(error){console.error('Bio impact listener',error)}
      return data;
    }};
  }
  // Fair a cut along its own rim. Welded vertices share a point; at a
  // junction or a free endpoint there is no unambiguous tangent, so pin it.
  function roundRim(edges,get,set,limit,passes=3){
    const graph=new Map();
    function link(i,j){
      let a=graph.get(i);
      if(!a){
        const p=get(i);
        graph.set(i,a={p,rest:p.clone(),to:V(),links:[]});
      }
      if(!a.links.includes(j))a.links.push(j);
    }
    for(const [a,b] of edges)if(a!==b){link(a,b);link(b,a)}
    for(let k=0;k<passes;k++){
      for(const a of graph.values())if(a.links.length===2){
        const l=graph.get(a.links[0]).p,r=graph.get(a.links[1]).p;
        const dl=a.p.distanceTo(l),dr=a.p.distanceTo(r);
        // Chord length weighting prevents a short side being pulled over
        // a long one. Bound total displacement, not each iteration.
        const t=.25+.5*dl/Math.max(.00001,dl+dr);
        a.to.lerpVectors(l,r,t).lerp(a.p,.46).sub(a.rest).clampLength(0,limit).add(a.rest);
      }
      for(const a of graph.values())if(a.links.length===2)a.p.copy(a.to);
    }
    for(const [i,a] of graph)if(a.links.length===2)set(i,a.p,a.rest);
  }

  // Split the local surface only, keeping the original face for damage
  // accounting. Adjacent faces reuse a single midpoint on their edge.
  function splitSurface(indices,count){
    const map=new Map(),links=[],triangles=[];
    function mid(i,j){
      const key=Math.min(i,j)*count+Math.max(i,j);
      let k=map.get(key);
      if(k===undefined){k=count+links.length/2;map.set(key,k);links.push(i,j)}
      return k;
    }
    for(let j=0;j<indices.length;j+=3){
      const a=indices[j],b=indices[j+1],c=indices[j+2];
      const u=mid(a,b),v=mid(b,c),w=mid(c,a);
      triangles.push(a,u,w,u,b,v,w,v,c,u,v,w);
    }
    function interpolate(data){
      for(let i=0;i<links.length;i+=2){
        const a=3*links[i],b=3*links[i+1],c=3*(count+i/2);
        for(let j=0;j<3;j++)data[c+j]=.5*(data[a+j]+data[b+j]);
      }
    }
    return {triangles,links,count:count+links.length/2,interpolate};
  }
  // Reuse the one-ring adjacency. Zero weights pin the real skin edge.
  function fairSurface(index,count,weight,passes){
    const gain=new Float32Array(count),sum=new Float32Array(count*3);
    for(let i=0;i<count;i++)gain[i]=weight(i);
    const pairs=[];
    for(let i=0;i<index.length;i+=3)for(let j=0;j<3;j++){
      const a=index[i+j],b=index[i+(j+1)%3];
      if(a>=count||b>=count||a===b)continue;
      if(gain[a])pairs.push(3*a,3*b);
      if(gain[b])pairs.push(3*b,3*a);
    }
    const refs=new Uint32Array(pairs),degree=new Uint16Array(count);
    for(let k=0;k<refs.length;k+=2)degree[refs[k]/3]++;
    for(let i=0;i<count;i++)gain[i]/=degree[i]||1;
    return xyz=>{
      for(let pass=0;pass<passes;pass++){
        sum.fill(0);
        for(let k=0;k<refs.length;k+=2){
          const a=refs[k],b=refs[k+1];
          sum[a]+=xyz[b]-xyz[a];sum[a+1]+=xyz[b+1]-xyz[a+1];sum[a+2]+=xyz[b+2]-xyz[a+2];
        }
        for(let i=0;i<count;i++)if(gain[i]){
          const a=i*3;
          xyz[a]+=sum[a]*gain[i];xyz[a+1]+=sum[a+1]*gain[i];xyz[a+2]+=sum[a+2]*gain[i];
        }
      }
    };
  }
  // Roll the ends of the elliptic rings into a rounded muscle bundle.
  function bundle(seed,vertex,triangle,sides=6){
    sides+=sides>=6?4:2;
    const rings=[],bend=.21*Math.sin(seed*2.71);
    for(const [t,r] of [[0,.68],[.16,.94],[.32,1],[.62,.91],[.83,.75],[.94,.49],[.985,.25]]){
      const ring=[];
      for(let k=0;k<sides;k++){
        const a=2*Math.PI*k/sides+.18*t+seed;
        const f=r*(1+.07*Math.cos(3*a+seed));
        ring.push(vertex(t,f*Math.cos(a)+bend*t*t,f*Math.sin(a)));
      }
      if(rings.length){
        const prev=rings.at(-1);
        for(let k=0;k<sides;k++){
          const j=(k+1)%sides;
          triangle(prev[k],prev[j],ring[k]);triangle(ring[k],prev[j],ring[j]);
        }
      }
      rings.push(ring);
    }
    const tip=vertex(1,bend,0),base=vertex(-.045,0,0);
    for(let i=0;i<sides;i++){
      const j=(i+1)%sides;
      triangle(tip,rings.at(-1)[i],rings.at(-1)[j]);triangle(base,rings[0][j],rings[0][i]);
    }
  }
  // Local frame between two real edge points and the bed beneath them.
  // A flattened ellipse gives fascia actual thickness even at grazing angles.
  function fringe(a,b,inside,seed,kind,vertex,triangle){
    const along=V().subVectors(b,a),length=along.length();
    if(length<1e-5)return false;
    along.divideScalar(length);
    const mid=V().lerpVectors(a,b,.5),up=V().subVectors(mid,inside).projectOnPlane(along);
    const height=up.length();
    if(height<1e-5)return false;
    up.divideScalar(height);
    const across=V().crossVectors(up,along);
    const flat=kind==='fascia',fine=kind==='fibre',s=Math.min(height,length*1.6);
    const wide=Math.min(length*.43,s*(flat?.52:fine?.058:.28));
    const thick=Math.min(height*.21,s*(flat?.045:fine?.054:.19));
    const reach=(flat?.68:fine?.84:.5)+.18*Math.sin(seed*2.47);
    const skew=.24*Math.sin(seed*4.31);
    const q=V();
    bundle(seed,(t,x,y)=>{
      const fraction=.5+skew*t+wide*x/length;
      const lift=t*reach-.04;
      q.lerpVectors(a,b,fraction).addScaledVector(up,height*(lift-1))
        .addScaledVector(across,thick*y+s*(t*.24+.18*t*(1-t)));
      return vertex(q,fraction,t,x,y);
    },triangle,fine?4:6);
    return true;
  }
  // Build one shared perimeter per connected cut. Only exposed edges turn
  // inwards. No internal walls between adjacent source faces.
  function woundMesh(host,faces,{species,radial,canonical=i=>i,duplicates}){
    const skin=host.geometry,src=skin.attributes.position,vertices=new Map(),edges=new Map(),patches=[];
    const nodes=[],rim=[],indices=[],source=[],layers=[],bind=[],cords=[];
    function node(i){
      const id=canonical(i);
      if(!vertices.has(id)){
        const n={i,id,adj:[],p:V(),n:V(),inset:V(),depth:0};
        nodes.push(n);vertices.set(id,n);
      }
      return vertices.get(id);
    }
    function vertex(n,level){
      bind.push({i:n.i,level});return bind.length-1;
    }
    function face(a,b,c,id,layer){
      indices.push(a,b,c);source.push(id);layers.push(layer);
    }
    const key=(a,b)=>Math.min(a.id,b.id)*src.count+Math.max(a.id,b.id);
    for(const [id,slot] of faces){
      const vs=slot.ids.map(node),sides=[];
      if(new Set(vs).size<3)continue;
      for(let i=0;i<3;i++){
        const a=vs[i],b=vs[(i+1)%3],e={a,b,id,opposite:vs[(i+2)%3]},k=key(a,b);
        if(!edges.delete(k))edges.set(k,e);
        sides.push(e);
      }
      patches.push({id,slot,vs,sides});
    }
    for(const e of edges.values()){
      e.a.adj.push(e.b);e.b.adj.push(e.a);
    }
    // Tripo has very long, thin faces across the bell. For a small
    // closed cut constrain the opening to the supported width of the
    // loop. Leave open chains and branching incisions on the spline.
    const native=!!host.material.userData?.tripoScars;
    const loops=[],visited=new Set();
    if(native)for(const start of nodes)if(start.adj.length===2&&!visited.has(start)){
      const loop=[];
      let prev=null,a=start;
      while(a?.adj.length===2&&!visited.has(a)){
        visited.add(a);loop.push(a);
        const next=a.adj[0]===prev?a.adj[1]:a.adj[0];
        prev=a;a=next;
      }
      if(a===start&&loop.length>=3&&loop.length<=10){
        const patch={loop,center:V(),normal:V(),radius:0};
        loops.push(patch);for(const node of loop)node.patch=patch;
      }
    }
    const row=n=>[vertex(n,0),vertex(n,1),vertex(n,2),vertex(n,3)];
    for(const n of nodes){
      n.row=n.adj.length?row(n):null;n.floor=n.row?.[3]??vertex(n,3);
    }
    const divisions=species===1?8:6,pins=[];
    for(const e of edges.values()){
      const {a,b,id}=e,rows=[a.row];
      for(let j=1;j<divisions;j++)rows.push(row(j*2<divisions?a:b));
      rows.push(b.row);e.rows=rows;rim.push(e);
      if(native){
        // Duplicate the two corner UVs of each skin strip. The neighbouring
        // face can be on the far side of the atlas, even for a welded rim.
        e.strip=rows.slice();
        e.strip[0]=[vertex(a,0),vertex(a,1)];
        e.strip[divisions]=[vertex(b,0),vertex(b,1)];
        for(const j of [0,divisions])for(let l=0;l<2;l++)
          bind[e.strip[j][l]].copy=rows[j][l];
      }
      for(let j=0;j<divisions;j++){
        const pin={a:a.i,b:b.i,t:j/divisions,k:rows[j][0]};
        pins.push(pin);
        for(const k of rows[j])bind[k].pin=pin;
      }
    }
    // The uncut strip keeps the host material right up to the rolled
    // edge. Only the curved opening exposes the underlying membrane.
    for(let l=0;l<3;l++)for(const edge of rim){
      const {id}=edge,rows=l===0&&native?edge.strip:edge.rows;
      for(let j=1;j<=divisions;j++){
        const u=rows[j-1],v=rows[j],layer=l===0?'hide':l===1?'fascia':'muscle';
        face(u[l],v[l],u[l+1],id,layer);face(u[l+1],v[l],v[l+1],id,layer);
      }
    }
    for(const p of patches){
      const {vs,id,sides}=p;
      if(!sides.some(e=>e.rows)){
        face(vs[0].floor,vs[1].floor,vs[2].floor,id,'vascular');continue;
      }
      p.core=vertex(vs[0],4);
      for(const e of sides){
        if(!e.rows)face(e.a.floor,e.b.floor,p.core,id,'vascular');
        else for(let j=1;j<e.rows.length;j++)face(e.rows[j-1][3],e.rows[j][3],p.core,id,'vascular');
      }
    }
    // Smooth along each continuous side of the cut after binding the new
    // pose, before placing the strand roots. The outside pins stay exact.
    const relaxBed=fairSurface(indices,bind.length,k=>{
      const b=bind[k];
      return b.copy!=null||!b.level?0:b.level===1?.15:b.level===2?.24:.19;
    },2);
    // Short strands join a recessed fold to its own muscle bed.
    const stride=Math.max(2,Math.ceil(rim.length/9));
    for(let i=0;i<rim.length;i+=stride){
      const e=rim[i],seed=1.3*e.a.id+.72*e.b.id;
      const refs=[];
      bundle(seed,(t,x,y)=>{
        const k=vertex(e.a,5);refs.push({k,t,x,y});return k;
      },(a,b,c)=>face(a,b,c,e.id,'fibre'),5);
      cords.push({e,refs});
    }
    const g=new T.BufferGeometry(),count=bind.length;
    for(const name of ['position','color','uv','fibre']){
      const size=name==='uv'?2:3;
      g.setAttribute(name,new T.BufferAttribute(new Float32Array(count*size),size));
    }
    g.setIndex(indices);g.userData.layers=layers;g.userData.sourceFaces=source;
    if(native){
      const n=pins.length*6;
      g.addGroup(0,n,1);g.addGroup(n,indices.length-n,0);
      g.setAttribute('tearField',new T.BufferAttribute(new Float32Array(count*2),2));
    }
    g.userData.perimeter=rim.length;g.userData.strands=cords.length;g.userData.edgePins=pins;
    const {position:dst,color,uv,fibre}=g.attributes;
    const palette=(species?[0x443761,0x593e70,0x71bab6,0x854668,0x48213c,0xb3c6b1]:
      [0x25445b,0x386f71,0x46b4ac,0x21505c,0x24324d,0x81cfc1]).map(c=>new T.Color(c));
    const sample=(attr,j,{i,pin})=>{
      const {array:x,itemSize:s}=attr;
      return pin?x[pin.a*s+j]*(1-pin.t)+x[pin.b*s+j]*pin.t:x[i*s+j];
    };
    bind.forEach(({i,level},k)=>{
      const tex=skin.attributes.uv;
      if(tex)uv.setXY(k,sample(tex,0,bind[k]),sample(tex,1,bind[k]));
      const tint=palette[level];
      color.setXYZ(k,tint.r,tint.g,tint.b);
    });
    const v=V(),w=V(),u=V(),nrm=V(),axis=V(),inset=V(),p=V(),side=V(),ta=V(),tb=V();
    const set=(k,q)=>dst.setXYZ(k,q.x,q.y,q.z);
    function round(patch,out,q,normal){
      const {center,normal:up,radius}=patch;
      if(!radius)return;
      const delta=u.subVectors(q,center);
      const z=delta.dot(up);
      delta.addScaledVector(up,-z);
      const r=delta.length();
      if(r<.00001)return;
      const extent=Math.min(r*.96,radius*(.89+.035*Math.sin(3*delta.x/r+2*delta.z/r)));
      out.copy(center).addScaledVector(delta,extent/r).addScaledVector(up,z*extent/r);
      normal.lerp(up,.64).normalize();
    }
    function write(r,outer,inner,normal,d){
      set(r[0],outer);
      // The original edge is flush. Roll the fascia down into the defect.
      const wave=.048*Math.sin(outer.x*3.1+outer.z*2.7)+.021*Math.cos(outer.y*4.3);
      set(r[1],v.lerpVectors(outer,inner,native?.995:.88).addScaledVector(normal,d*(.015+wave*.24)));
      set(r[2],v.copy(inner).addScaledVector(normal,-d*(.35+wave)));
      set(r[3],v.lerpVectors(inner,outer,native?.015:.09).addScaledVector(normal,-d));
      for(const k of r)fibre.setXYZ(k,axis.x,axis.y,axis.z);
    }
    function update(relax=false){
      // Only relax after a fresh pose. Move the actual shared skin edge,
      // including welded UV copies, so it cannot separate from the lip.
      if(relax&&!native)for(let pass=0;pass<2;pass++){
        for(const a of nodes)a.p.fromBufferAttribute(src,a.i);
        for(const a of nodes)if(a.adj.length===2){
          const [b,c]=a.adj;
          const f=pass?.24:.39;
          p.lerpVectors(b.p,c.p,.5).lerp(a.p,1-f);
          src.setXYZ(a.i,p.x,p.y,p.z);
          if(duplicates?.has(a.id))for(const i of duplicates.get(a.id))src.setXYZ(i,p.x,p.y,p.z);
        }
        src.needsUpdate=true;skin.boundingSphere=null;
      }
      for(const a of nodes){
        a.p.fromBufferAttribute(src,a.i);
        a.depth=radial(a.i,a.p,a.n);
        a.inset.copy(a.p);
      }
      for(const patch of loops){
        const {center,normal,loop}=patch;
        center.set(0,0,0);normal.set(0,0,0);
        for(const a of loop){center.add(a.p);normal.add(a.n)}
        center.multiplyScalar(1/loop.length);normal.normalize();
        let r=Infinity,sign=0;
        for(let i=0;i<loop.length;i++){
          w.subVectors(loop[i].p,center).projectOnPlane(normal);
          u.subVectors(loop[(i+1)%loop.length].p,center).projectOnPlane(normal);
          const area=v.crossVectors(w,u).dot(normal);
          if(area*sign<0){r=0;break}
          sign=area;
          r=Math.min(r,Math.abs(area)/Math.max(.00001,w.distanceTo(u)));
        }
        patch.radius=r;
      }
      for(const a of nodes){
        if(!a.row){set(a.floor,v.copy(a.p).addScaledVector(a.n,-a.depth));continue}
        if(a.adj.length===2){
          const [b,c]=a.adj;
          a.inset.lerp(v.lerpVectors(b.p,c.p,.5),native?.40:.46);
          axis.subVectors(b.p,c.p).normalize();
          a.depth=Math.min(a.depth,.74*(b.p.distanceTo(a.p)+c.p.distanceTo(a.p)));
        }else axis.subVectors(a.adj[0].p,a.p).normalize();
        if(a.patch)round(a.patch,a.inset,a.p,a.n);
        write(a.row,a.p,a.inset,a.n,a.depth);
      }
      for(const {a,b,opposite,rows} of rim){
        axis.subVectors(b.p,a.p).normalize();
        const length=a.p.distanceTo(b.p);
        const prev=a.adj.length===2?a.adj.find(q=>q!==b):null;
        const next=b.adj.length===2?b.adj.find(q=>q!==a):null;
        // Limit tangents on sliver triangles so a short span cannot fold
        // back across its neighbours as the animal flexes.
        ta.subVectors(b.inset,prev?.inset??a.inset).multiplyScalar(.5).clampLength(0,length);
        tb.subVectors(next?.inset??b.inset,a.inset).multiplyScalar(.5).clampLength(0,length);
        for(let j=1;j<divisions;j++){
          const t=j/divisions,f=4*t*(1-t);
          p.lerpVectors(a.p,b.p,t);nrm.lerpVectors(a.n,b.n,t).normalize();
          inset.lerpVectors(a.inset,b.inset,t*t*(3-2*t))
            .addScaledVector(ta,t*(1-t)*(1-t)).addScaledVector(tb,-t*t*(1-t));
          const d=a.depth+(b.depth-a.depth)*t;
          if(a.patch?.radius){
            const c=a.patch.center;
            u.subVectors(a.p,c).normalize();w.subVectors(b.p,c).normalize();
            w.lerpVectors(u,w,t).normalize().multiplyScalar(p.distanceTo(c)).add(c);
            round(a.patch,inset,w,nrm);
          }
          inset.addScaledVector(w.subVectors(opposite.p,p).projectOnPlane(nrm).normalize(),
            f*Math.min(length,d*1.4)*.027);
          write(rows[j],p,inset,nrm,d);
        }
      }
      for(const {core,vs,slot} of patches)if(core!==undefined){
        p.set(0,0,0);nrm.set(0,0,0);let d=0;
        for(const a of vs){p.add(v.fromBufferAttribute(dst,a.floor));nrm.add(a.n);d+=a.depth}
        set(core,p.multiplyScalar(1/3).addScaledVector(nrm.normalize(),d*(.043-.11*(slot.depth||0))));
      }
      relaxBed(dst.array);
      for(const {e,refs} of cords){
        const {a,b,rows}=e;
        u.fromBufferAttribute(dst,rows[1][1]);w.fromBufferAttribute(dst,rows[divisions-1][3]);
        axis.subVectors(w,u).normalize();side.crossVectors(axis,a.n).normalize();
        nrm.crossVectors(axis,side).normalize();
        const size=Math.min(a.depth,b.depth,a.p.distanceTo(b.p))*.066;
        for(const {k,t,x,y} of refs){
          set(k,v.lerpVectors(u,w,t).addScaledVector(side,x*size).addScaledVector(nrm,(y+1.2*t*(1-t))*size));
          fibre.setXYZ(k,axis.x,axis.y,axis.z);
        }
      }
      if(native)for(const {strip} of rim)for(const j of [0,divisions])for(const k of strip[j]){
        dst.copyAt(k,dst,bind[k].copy);fibre.copyAt(k,fibre,bind[k].copy);
      }
      dst.needsUpdate=fibre.needsUpdate=true;g.computeVertexNormals();g.boundingSphere=null;
      const s=skin.attributes,attr=g.attributes;
      for(const name of ['color','normal','tearField','bioMark','bioStrike']){
        const a=s[name],b=attr[name];
        if(!a||!b)continue;
        for(const {k} of pins){
          for(let j=0;j<a.itemSize;j++){
            const value=sample(a,j,bind[k]);
            b.array[k*b.itemSize+j]=value;
            if(native){
              const h=bind[k+1].bary;
              b.array[(k+1)*b.itemSize+j]=h?
                a.array[h.i*a.itemSize+j]*h.x+a.array[h.j*a.itemSize+j]*h.y+a.array[h.o*a.itemSize+j]*h.z:value;
            }
          }
        }
        if(native)for(const {strip} of rim)for(const j of [0,divisions])for(const k of strip[j]){
          b.copyAt(k,b,bind[k].copy);
        }
        b.needsUpdate=true;
      }
    }
    update();
    function attach(mesh){
      if(native){
        mesh.material=[mesh.material,host.material];
        // Keep UVs on the original atlas island. A corner can belong to
        // two islands even when both use the same deformed position.
        for(const {strip,id,a,b,opposite} of rim){
          const ids=faces.get(id).ids,tex=skin.attributes.uv;
          const i=ids.find(i=>canonical(i)===a.id),j=ids.find(i=>canonical(i)===b.id);
          const o=ids.find(k=>k!==i&&k!==j);
          if(!tex||o===undefined)continue;
          for(let l=0;l<=divisions;l++){
            const t=l/divisions,x=tex.getX(i)*(1-t)+tex.getX(j)*t,y=tex.getY(i)*(1-t)+tex.getY(j)*t;
            const [k,h]=strip[l];
            uv.setXY(k,x,y);
            const weights=T.Triangle.getBarycoord(p.fromBufferAttribute(dst,h),a.p,b.p,opposite.p,v);
            if(!weights||v.x+v.y+v.z<.5){uv.setXY(h,x,y);continue}
            v.max(w.set(0,0,0)).divideScalar(v.x+v.y+v.z);
            uv.setXY(h,v.x*tex.getX(i)+v.y*tex.getX(j)+v.z*tex.getX(o),
              v.x*tex.getY(i)+v.y*tex.getY(j)+v.z*tex.getY(o));
            bind[h].bary={i,j,o,x:v.x,y:v.y,z:v.z};
            if(l===0)bind[bind[h].copy].bary=bind[h].bary;
          }
        }
      }
      mesh.userData.tissueHost=host;mesh.userData.sourceVertex=k=>bind[k].i;
      window.emberTissue?.layer(mesh,species,(k,frame)=>{
        const {i,level}=bind[k],s=skin.attributes;
        if(s.bioFrame){
          const f=s.bioFrame,h=bind[k].bary;
          if(h)frame.setXYZ(k,...[0,1,2].map(j=>f.array[h.i*4+j]*h.x+f.array[h.j*4+j]*h.y+f.array[h.o*4+j]*h.z));
          else frame.setXYZ(k,sample(f,0,bind[k]),sample(f,1,bind[k]),sample(f,2,bind[k]));
        }
        frame.setZ(k,frame.getZ(k)-level*.06);
        return [[0,native?0:.85,2.45,3,4,5][level],level===0?(s.bioMark?sample(s.bioMark,0,bind[k]):0):.63+.07*level,
          s.bioMark?.getY(i)??0,s.bioMark?.getZ(i)??0];
      });
      if(native)update();
    }
    return {geometry:g,source,attach,update};
  }
  const machineWoundFactor=(kind,inside)=>kind==='machine'&&inside?tissue.machineInside:1;
  return {init,reset,anchor,begin,read,quench,machineWoundFactor,support,fracture,volume,roundRim,fairSurface,splitSurface,bundle,fringe,woundMesh,subscribe(fn){listeners.add(fn);return ()=>listeners.delete(fn)}};
})();
