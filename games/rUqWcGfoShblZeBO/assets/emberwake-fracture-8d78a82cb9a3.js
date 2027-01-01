// Separation belongs to the struck structure. No ship registry, encounter,
// weapon id or health bar here. Distances in root space except work and slip.
window.EmberwakeFracture=(()=>{
'use strict';

// Evaluate only dirty supports. Empty links never provide a load path.
// A link may be a parallel plank, a remaining ligament or a bolted joint.
function components(nodes,links){
  const root=new Map();
  for(const node of nodes)root.set(node,node);
  function find(a){
    while(root.get(a)!==a){root.set(a,root.get(root.get(a)));a=root.get(a)}
    return a;
  }
  for(const [a,b,capacity=1,demand=0] of links){
    if(!(capacity>demand)||!root.has(a)||!root.has(b))continue;
    const i=find(a),j=find(b);
    if(i!==j)root.set(j,i);
  }
  const islands=new Map();
  for(const node of nodes){
    const key=find(node);
    if(!islands.has(key))islands.set(key,new Set());
    islands.get(key).add(node);
  }
  return [...islands.values()];
}
// Lose a support at the actual joint, retaining anything still attached
// through another link. Existing detached nodes are not released twice.
function release(nodes,links,anchor,gone,joint){
  const attached=nodes.filter(n=>!gone.has(n)&&n!==joint);
  const out=new Set([joint]);
  for(const part of components(attached,links))if(!part.has(anchor))for(const n of part)out.add(n);
  return out;
}

// Models expose actual load surfaces and optional volumes and joints.
// Resolve a new set after a refit or detachment. No topology cached on a mesh.
function receiver(e){
  if(e.remote||e.dead)return;
  const group=e.group,body=e.structure??e.tissue?.structure;
  if(body)return {group,body,moving:true};
  const shells=group.userData.contactShapes?.filter(s=>s.plates?.[0]?.plan&&s.mesh.visible);
  if(!shells?.length)return;
  return {group,shells};
}
function projection(T,axis,sign,rows,r){
  const along=(x,z)=>axis.x*x+axis.z*z,across=(x,z)=>axis.x*z-axis.z*x;
  function sample(x,z,out={}){
    const s=along(x,z),t=across(x,z);
    let a=0,b=rows.length-1;
    while(b>a+1){
      const i=(a+b)>>1,m=rows[i];
      if(sign*(t-m.z-s*m.k)>=0)a=i;else b=i;
    }
    const l=rows[a],h=rows[b],step=h.z-l.z+s*(h.k-l.k);
    const f=step?T.MathUtils.clamp((t-l.z-s*l.k)/step,0,1):0;
    out.y=l.y+s*l.l+f*(h.y-l.y+s*(h.l-l.l));
    out.inside=s>=l.lo+f*(h.lo-l.lo)&&s<=l.hi+f*(h.hi-l.hi)&&
      sign*(t-l.z-s*l.k)>=-r&&sign*(h.z+s*h.k-t)>=-r;
    return out;
  }
  const scratch={};
  return {sample,height:(x,z)=>sample(x,z,scratch).y,across,along};
}
function row(axis,{a,b}){
  const lo=axis.x*a.x+axis.z*a.z,hi=axis.x*b.x+axis.z*b.z,dx=hi-lo;
  if(dx<1e-6||dx<.6*a.distanceTo(b))return;
  const az=axis.x*a.z-axis.z*a.x;
  const k=(axis.x*b.z-axis.z*b.x-az)/dx,l=(b.y-a.y)/dx;
  return {lo,hi,k,l,z:az-lo*k,y:a.y-lo*l};
}
// Feed successive finite segments in the receiver's frame. A withdrawn
// cutter loses its pass. Only samples with actual material work can start
// a rupture. A target moving through the segment can enter from either end.
function advance(T,engine,target,prior,sheet,hits,bites,tool){
  const {group,body,shells}=target,scale=group.scale.x,r=tool.width/scale;
  let pass=prior?.pass;
  const owner=m=>body?body.surfaces.includes(m?.userData.tissueHost??m)?body:null:
    shells.find(s=>s.mesh===m);
  const touching=hits.some(h=>h&&owner(h.object));
  if(!pass&&!touching&&!hits.some(h=>h?.object.userData.hullPost))return;
  if(pass?.held){
    if(touching)sheet.pass=pass;
    return;
  }
  if(pass&&((body&&!pass.skins.has(body))||shells?.some(s=>!pass.skins.has(s))||shells&&shells.length!==pass.skins.size))return;
  const axis=pass?.axis??prior.b.clone().sub(prior.a).setY(0).normalize();
  const u=pass?.rows.at(-1)??row(axis,prior),v=row(axis,sheet);
  if(!u||!v)return;
  const delta=v.z-u.z,sign=pass?.sign??Math.sign(delta),dt=sheet.dt;
  if(!sign||Math.abs(delta)>dt*32/scale+.12)return;
  if(!pass){
    const rows=[u];
    let half=0;
    for(const h of hits)if(h&&owner(h.object)){
      const p=group.worldToLocal(h.point.clone());
      half=Math.max(half,Math.abs(axis.x*p.x+axis.z*p.z));
    }
    pass={axis,rows,sign,done:new Set(),posts:new Map(),time:0,half,webs:new Map(),
      skins:new Map((shells??[body]).map(s=>[s,{opened:[0,0],gap:[0,0],bays:new Set()}]))};
    Object.assign(pass,projection(T,axis,sign,rows,r));
    if(shells?.some(s=>s.local.some(p=>sign*(pass.across(p.x,p.z)-u.z-u.k*pass.along(p.x,p.z))< -r)))return;
    if(prior.lead){
      let next=u;
      for(let i=prior.lead.length-2;i>=0;i--){
        const frame=prior.lead[i],last=row(axis,frame);
        if(!last||sign*(next.z-last.z)<=Math.abs(next.k-last.k)*half||
          Math.abs(next.z-last.z)>frame.dt*32/scale+.12)break;
        rows.unshift(last);pass.time+=frame.dt;next=last;
      }
      pass.initial=rows.length;
    }
  }
  // Test rotation over occupied material only, never at the distant
  // tips: a narrow target can cross a long turning edge monotonically.
  for(const hit of hits)if(hit&&owner(hit.object)){
    const p=group.worldToLocal(hit.point.clone());
    pass.half=Math.max(pass.half,Math.abs(pass.along(p.x,p.z)));
  }
  // Refuse a fold or a discontinuity. Keep stationary holds allocation-free.
  if(pass.rows.length>=768||sign*delta<Math.abs(v.k-u.k)*pass.half-.002)return;
  if(Math.abs(delta)<1e-6&&Math.abs(v.y-u.y)<1e-6){sheet.pass=pass;return}
  pass.rows.push(v);pass.time+=dt;
  sheet.pass=pass;
  for(let i=0;i<hits.length;i++){
    const hit=hits[i],scar=bites[i],m=hit?.object;
    if(!m)continue;
    if(m.userData.hullPost){
      if(scar?.hole||!pass.posts.has(m))pass.posts.set(m,!!scar?.hole);
      continue;
    }
    const skin=owner(m);
    if(!skin){
      if(!body&&scar&&!scar.hole&&!hit.partition)pass.held=true;
      continue;
    }
    const state=pass.skins.get(skin),side=i%2;
    if(!scar){
      if(!body){
        // Keep spacing in the model's material coordinate along long strakes.
        const {length,beam}=skin.plates[0].plan;
        const dx=Math.abs(axis.x-v.k*axis.z);
        const step=length>1.5*beam&&dx>.5?Math.abs(delta)*scale/dx:hit.slide??0;
        state.gap[side]+=step;
        if(state.gap[side]>2*(hit.pitch??tool.pitch)+step)pass.held=true;
      }
      continue;
    }
    if(body?!admitted(scar):!scar.hole){pass.held=true;continue}
    state.gap[side]=0;state.opened[side]++;
    if(!body)state.bays.add(hit.cell);
  }
  if(pass.held)return;
  if(body)sampleMaterial(T,target,pass);
  for(const skin of pass.skins.values())if(!skin.opened.every(Boolean))return;
  if(body&&touching)return;
  const speed=(v.z-pass.rows[0].z)*scale/pass.time;
  const slip=new T.Vector3(-axis.z,0,axis.x).multiplyScalar(speed*.16).clampLength(0,1.3);
  if(body){
    if(finishVolume(T,target,pass,slip)){sheet.pass=null;return true}
    return;
  }
  // Only full chords may be charged to interior supports.
  advanceShells(T,engine,target,pass,tool,sheet,v,delta,slip,touching);
}
function admitted(scar){
  if(scar.authority==='room')return false;
  if(scar.substrate==='shell')return scar.breach>=1;
  return scar.hole||scar.penetrated||scar.work>0&&scar.depth>0;
}


// The upper and lower webs stay connected as long as even one skin,
// divider, end post or spanning beam carries load through the proposed cut.
function advanceShells(T,engine,target,pass,tool,sheet,v,delta,slip,touching){
  const {group,shells}=target,{axis,sign,rows,height,sample,along,across}=pass;
  const scale=group.scale.x,r=tool.width/scale;
  const progress=p=>sign*(v.z+v.k*along(p.x,p.z)-across(p.x,p.z));
  const duration=travel=>sheet.dt*travel/Math.max(.001,Math.abs(delta)*scale);
  const chord=new T.Vector3(axis.x-axis.z*v.k,v.l,axis.z+axis.x*v.k).normalize();
  const feed=new T.Vector3(-chord.z*sign,0,chord.x*sign).normalize();
  function load(contact,travel){
    const c={...contact,kind:tool.kind,family:tool.family,width:tool.width,tension:tool.tension,
      travel,duration:duration(travel)};
    if(!engine.web(group,c)?.hole)pass.held=true;
  }
  for(const [post,cut] of pass.posts){
    if(cut)continue;
    const {height:h,radiusTop,radiusBottom}=post.geometry.parameters??{};
    if(!h){pass.held=true;return}
    const dir=new T.Vector3(0,1,0).applyQuaternion(post.quaternion);
    const center=post.position.clone(),t=(height(center.x,center.z)-center.y)/dir.y;
    if(!(Math.abs(t)<=h*.5)){pass.held=true;return}
    center.addScaledVector(dir,t);
    const radius=T.MathUtils.lerp(radiusBottom,radiusTop,.5+t/h);
    if(progress(center)<radius*Math.hypot(1,v.k))continue;
    const at=s=>post.worldToLocal(group.localToWorld(center.clone().addScaledVector(feed,s)));
    const from=at(-radius),to=at(radius),path=feed.clone().transformDirection(group.matrixWorld);
    load({object:post,cell:post.userData.breakCell,layer:'side',
      point:post.localToWorld(to.clone()),normal:path.clone().negate(),incoming:path,tangent:path,
      stroke:{from,to}},2*radius*scale);
    if(pass.held)return;
    pass.posts.set(post,true);
  }
  for(const shell of shells){
    if(!pass.held)sweepWebs(T,group,shell.mesh,pass,progress,chord,feed,r,scale,tool.pitch,load);
  }
  if(pass.held||touching||[...pass.posts.values()].includes(false))return;
  let extent=0,total=0,lower=0;
  const links=[],nodes=[],members=[];
  for(const shape of shells){
    const {local,ringSize:n,plates,mesh}=shape,plan=plates[0].plan;
    const panel=mesh.children.find(m=>m.partitions);
    const start=lower;
    if(panel?.partitions.some(f=>!pass.done.has(f)))return;
    const bayHits=pass.skins.get(shape).bays;
    // On a longitudinal pass both sides of every station must have
    // admitted a stroke. On oblique entry use the actual section contour.
    if(Math.abs(axis.x)>.9&&plan.length>1.5*plan.beam&&plates.some(c=>!bayHits.has(c)))return;
    let area=0;
    for(let i=0;i<local.length;i+=n){
      const dz=Math.abs(local[Math.min(local.length-n,i+n)].z-local[Math.max(0,i-n)].z);
      for(let side=0;side<2;side++){
        let p=local[i+side*(n-1)],hit;
        if(p.y>=height(p.x,p.z))return;
        for(let j=1;j<n/2;j++){
          const q=local[i+(side?n-1-j:j)];
          if(q.y>=height(q.x,q.z)){
            const a=height(p.x,p.z)-p.y,b=q.y-height(q.x,q.z);
            hit=p.clone().lerp(q,a/(a+b));
            break;
          }
          p=q;
        }
        if(!hit||!sample(hit.x,hit.z).inside)return;
        const w=Math.abs(hit.x-(plates[0].offset??0))*dz;
        lower+=w*(height(hit.x,hit.z)-local[i].y);
        area+=w*(local[i+n/2].y-local[i].y);
        extent=Math.max(extent,Math.abs(along(hit.x,hit.z)));
      }
    }
    total+=area;
    const index=members.length;
    const member={shape,index,offset:plates[0].offset??0,lower:lower-start,area};
    members.push(member);
    nodes.push(index*2,index*2+1);
  }
  if(!(lower>0&&total>lower))return;
  // Account for beams outside the shell meshes. An intact member passing
  // through the section still ties it together, even between two floats.
  const inv=group.matrixWorld.clone().invert(),p=new T.Vector3();
  const sockets=new Map();
  for(const s of group.userData.contactShapes){
    if(s.plates||!s.mesh.visible||!s.mesh.userData.loadSpan)continue;
    const support=engine.supporting?.(s.mesh);
    if(support===false)continue;
    const transform=inv.clone().multiply(s.mesh.matrixWorld);
    let low=false,high=false,lo=Infinity,hi=-Infinity;
    for(const vertex of s.local){
      p.copy(vertex).applyMatrix4(transform);
      lo=Math.min(lo,p.x);hi=Math.max(hi,p.x);
      if(p.y<height(p.x,p.z))low=true;else high=true;
    }
    if(low&&high)return;
    const seats=members.filter(({offset,shape})=>{
      const r=shape.plates[0].plan.beam*.5;
      return offset+r>lo&&offset-r<hi;
    });
    if(!seats.length)continue;
    const first=2*seats[0].index+Number(high);
    for(let i=1;i<seats.length;i++)links.push([first,2*seats[i].index+Number(high)]);
    for(const key of support?.joints??[]){
      if(!sockets.has(key))sockets.set(key,first);
      else{
        const other=sockets.get(key);
        if((other&1)!==(first&1))return;
        links.push([other,first]);
      }
    }
  }
  const islands=components(nodes,links).map(set=>{
    const side=[...set][0]%2?1:-1;
    const attached=[...set].map(k=>members[k>>1]);
    const volume=m=>side<0?m.lower:m.area-m.lower;
    const area=attached.reduce((s,m)=>s+volume(m),0);
    const offset=attached.reduce((s,m)=>s+m.offset*volume(m),0)/area;
    return {side,offset,share:area/total,shells:attached.map(m=>m.shape)};
  }).sort((a,b)=>a.side-b.side);
  if(islands.some(i=>!(i.share>0)))return;
  const eccentricity=T.MathUtils.clamp(-(v.lo+v.hi)/(v.hi-v.lo),-1,1);
  slip.addScaledVector(axis,eccentricity*slip.length()).clampLength(0,1.6);
  const range={min:Infinity,max:-Infinity};
  for(const {y,l} of rows){
    range.min=Math.min(range.min,y-extent*Math.abs(l));
    range.max=Math.max(range.max,y+extent*Math.abs(l));
  }
  sheet.pass=null;
  // Retain just the sampled field, never a target or its damage table.
  engine.split(group,{height,range,cut:0,slip:slip.applyQuaternion(group.quaternion),
    side:(x,y,z)=>y>=height(x,z)?1:-1,share:lower/total,islands});
}

function sweepWebs(T,group,skin,pass,progress,chord,feed,r,scale,pitch,load){
  const panel=skin.children.find(m=>m.partitions);
  if(!panel)return;
  const {height,sample}=pass,src=panel.intact,p=new T.Vector3();
  for(const face of panel.partitions){
    if(pass.done.has(face))continue;
    // Last unswept vertex is a separating witness. Check it before
    // walking the full face again. Invalidate naturally with the pass.
    const pending=pass.webs.get(face);
    if(pending!=null&&progress(p.fromArray(src,pending))< -r)continue;
    let last=-1;
    for(let j=face.begin;j<face.stop;j+=3){
      if(progress(p.fromArray(src,j))< -r){last=j;break}
    }
    if(last!==-1){pass.webs.set(face,last);continue}
    const points=[];
    for(let j=face.begin;j<face.stop;j+=9){
      const tri=[0,3,6].map(i=>new T.Vector3().fromArray(src,j+i));
      for(let k=0;k<3;k++){
        const a=tri[k],b=tri[(k+1)%3],above=a.y>=height(a.x,a.z);
        if(above===(b.y>=height(b.x,b.z)))continue;
        let lo=0,hi=1;
        for(let i=0;i<14;i++){
          p.lerpVectors(a,b,(lo+hi)*.5);
          if((p.y>=height(p.x,p.z))===above)lo=(lo+hi)*.5;else hi=(lo+hi)*.5;
        }
        points.push(p.clone());
      }
    }
    if(points.some(p=>!sample(p.x,p.z).inside))continue;
    pass.done.add(face);
    if(!points.length)continue;
    const {a,b,liner}=face.link,cross=a.side===b.side&&!liner,key=cross?'x':'z';
    points.sort((a,b)=>(feed[key]||1)*(a[key]-b[key]));
    const from=points[0],to=points.at(-1),span=to.distanceTo(from);
    if(span<1e-5)continue;
    const incoming=chord.clone().transformDirection(group.matrixWorld);
    const normal=new T.Vector3(cross?0:1,0,cross?1:0).transformDirection(group.matrixWorld);
    if(normal.dot(incoming)>0)normal.negate();
    load({object:panel,partition:face,cell:a.parentPlate??a,layer:'partition',
      point:panel.localToWorld(to.clone()),normal,incoming,
      tangent:to.clone().sub(from).transformDirection(group.matrixWorld),stroke:{from,to}},Math.min(span*scale,pitch));
    if(pass.held)return;
  }
}


// At passage, store the signed distance of each material point. Positions
// are read from live geometry and transformed out of moving child frames.
function sampleMaterial(T,{group,body},pass){
  if(!pass.tracks){
    pass.tracks=new Map();
    const sites=pass.sites=body.sites?.()??[];
    for(const m of [...body.surfaces,...(body.interiors?.()??[]),null]){
      const n=m?m.geometry.attributes.position.count:sites.length;
      pass.tracks.set(m,{old:new Float32Array(n*3),field:new Float32Array(n).fill(NaN)});
    }
  }
  const {axis,sign,rows}=pass,first=rows.length===(pass.initial??1)+1;
  const before=rows.at(first?0:-2),after=rows.at(-1);
  const p=new T.Vector3(),inv=group.matrixWorld.clone().invert(),m=new T.Matrix4();
  for(const [mesh,{old,field}] of pass.tracks){
    const position=mesh?.geometry.attributes.position;
    if(mesh){
      if(position.count!==field.length||!mesh.visible){pass.held=true;return}
      m.multiplyMatrices(inv,mesh.matrixWorld);
    }
    for(let i=0;i<field.length;i++){
      if(Number.isFinite(field[i]))continue;
      if(mesh)p.fromBufferAttribute(position,i).applyMatrix4(m);
      else body.place(pass.sites[i],p);
      const at=i*3,x=first?p.x:old[at],y=first?p.y:old[at+1],z=first?p.z:old[at+2];
      const u=axis.x*x+axis.z*z,v=axis.x*p.x+axis.z*p.z;
      const a=sign*(axis.x*z-axis.z*x-before.z-u*before.k);
      const d=sign*(axis.x*p.z-axis.z*p.x-after.z-v*after.k);
      if(a>=0&&d<=0&&a>d){
        const t=a/(a-d),s=u+t*(v-u);
        if(s>=before.lo+t*(after.lo-before.lo)&&s<=before.hi+t*(after.hi-before.hi)){
          const h=before.y+u*before.l;
          field[i]=y+t*(p.y-y)-h-t*(after.y+v*after.l-h);
        }
      }
      old[at]=p.x;old[at+1]=p.y;old[at+2]=p.z;
    }
  }
}

// A grazing contact or a short blade cannot complete the boundary. Check
// every surviving crossing edge, respecting draw ranges and open wounds.
function finishVolume(T,{group,body},pass,slip){
  if(pass.held)return;
  const {tracks,height,sample,sites}=pass,field=tracks.get(null).field;
  const p=new T.Vector3(),q=new T.Vector3(),inv=group.matrixWorld.clone().invert();
  let crossings=0;
  const crossed=new Set(),seams=new Map();
  for(const mesh of tracks.keys()){
    if(!mesh)continue;
    const g=mesh.geometry,ix=g.index,pos=g.attributes.position,dist=tracks.get(mesh).field;
    const end=Math.min(ix?.count??pos.count,g.drawRange.start+g.drawRange.count);
    const transform=inv.clone().multiply(mesh.matrixWorld);
    const value=i=>{
      if(Number.isFinite(dist[i]))return dist[i];
      p.fromBufferAttribute(pos,i).applyMatrix4(transform);return p.y-height(p.x,p.z);
    };
    for(let k=g.drawRange.start;k+2<end;k+=3)for(let l=0;l<3;l++){
      const i=ix?ix.getX(k+l):k+l,j=ix?ix.getX(k+(l+1)%3):k+(l+1)%3;
      const a=value(i),b=value(j);
      if((a>=0)===(b>=0))continue;
      crossings++;crossed.add(mesh);
      if(body.sections){
        if(!seams.has(mesh))seams.set(mesh,new Set());
        seams.get(mesh).add(body.sections(mesh,i,j,a/(a-b)));
      }
      if(Number.isFinite(dist[i])&&Number.isFinite(dist[j]))continue;
      p.fromBufferAttribute(pos,i).lerp(q.fromBufferAttribute(pos,j),a/(a-b)).applyMatrix4(transform);
      if(!sample(p.x,p.z).inside)return;
    }
  }
  if(crossings<3)return;
  const cut={sites,field,crossed,height,slip,tracks,seams,
    // A washed lip alone is not a severed load axis. Require continuous
    // observed material on either side of a previously intact central band.
    bisects(mesh){
      if(!crossed.has(mesh))return false;
      const {field}=tracks.get(mesh);
      let lo=Infinity,hi=-Infinity;
      for(let i=0;i<field.length;i++)if(Number.isFinite(field[i])){
        lo=Math.min(lo,field[i]);hi=Math.max(hi,field[i]);
      }
      return lo<0&&hi>0&&Math.abs(lo+hi)<=Math.min(-lo,hi);
    },
    intersects(key,radius){
      let sides=0;
      for(let i=0;i<sites.length;i++)if(key(sites[i])&&Number.isFinite(field[i])){
        sides|=field[i]<0?1:2;
        if(Math.abs(field[i])<=radius)sides|=4;
      }
      return sides===7;
    }
  };
  // The model declares which material connections matter and how a lost
  // component affects its functions. Slicing itself never declares a kill.
  if(body.connected?.(cut))return;
  const split=(seal,meshes)=>slice(T,group,cut,seal,meshes);
  return body.separate(cut,split);
}


// Clip triangles once in material coordinates. All vertex channels including
// wound depth, tint and UV follow the same interpolation as the contact edge.
function slice(T,root,{tracks,height,slip},seal,sources){
  const inv=root.matrixWorld.clone().invert(),meshes=[];
  if(sources)meshes.push(...sources);
  else root.traverseVisible(m=>{if(m.isMesh)meshes.push(m)});
  const owned=[],batchesToFree=[],ownSeal=!seal;
  seal??=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.76});
  const pieces=[new T.Group(),new T.Group()];
  root.add(...pieces);
  const p=new T.Vector3(),colors=[new T.Color(0x68292b),new T.Color(0xb76255)];
  for(const m of meshes){
    const local=inv.clone().multiply(m.matrixWorld),g=m.geometry,pos=g.attributes.position;
    const field=tracks.get(m)?.field;
    if(m.isInstancedMesh){
      // Small batched details keep their actual transforms and layers.
      const batches=[[],[]],instance=new T.Matrix4();
      for(let i=0;i<m.count;i++){
        m.getMatrixAt(i,instance);instance.premultiply(local);
        p.setFromMatrixPosition(instance);
        batches[+(p.y>=height(p.x,p.z))].push(instance.clone());
      }
      batches.forEach((instances,k)=>{
        if(!instances.length)return;
        const copy=new T.InstancedMesh(g,m.material,instances.length);
        instances.forEach((mat,i)=>copy.setMatrixAt(i,mat));
        batchesToFree.push(copy);copy.layers.mask=m.layers.mask;pieces[k].add(copy);
      });
      m.visible=false;continue;
    }
    const dist=new Float32Array(pos.count);
    for(let i=0;i<pos.count;i++){
      p.fromBufferAttribute(pos,i).applyMatrix4(local);
      dist[i]=Number.isFinite(field?.[i])?field[i]:p.y-height(p.x,p.z);
    }
    const edges=[],end=Math.min(g.index?.count??pos.count,g.drawRange.start+g.drawRange.count);
    for(let k=0;k<2;k++){
      const fields=Object.entries(g.attributes),arrays=fields.map(()=>[]),ids=[],mapped=new Map();
      function vertex(a,c=a,t=0){
        if(a===c&&mapped.has(a))return mapped.get(a);
        const id=arrays[0].length/fields[0][1].itemSize;
        if(a===c)mapped.set(a,id);
        fields.forEach(([,attr],j)=>{
          const n=attr.itemSize;
          for(let l=0;l<n;l++){
            const v=attr.array[a*n+l];arrays[j].push(v+t*(attr.array[c*n+l]-v));
          }
        });
        return id;
      }
      for(let i=g.drawRange.start;i+2<end;i+=3){
        const poly=[],rim=[];
        for(let j=0;j<3;j++){
          const a=g.index?.getX(i+j)??i+j,c=g.index?.getX(i+(j+1)%3)??i+(j+1)%3;
          if((dist[a]>=0)===!!k)poly.push(vertex(a));
          if((dist[a]>=0)===(dist[c]>=0))continue;
          const t=dist[a]/(dist[a]-dist[c]);poly.push(vertex(a,c,t));
          if(!k){
            const u=Math.floor(a/g.userData.sides),v=Math.floor(c/g.userData.sides);
            rim.push({p:new T.Vector3().fromBufferAttribute(pos,a).lerp(p.fromBufferAttribute(pos,c),t),
              row:g.userData.sides?u+(v-u)*t:null});
          }
        }
        if(rim.length===2)edges.push(rim);
        for(let j=2;j<poly.length;j++)ids.push(poly[0],poly[j-1],poly[j]);
      }
      if(!ids.length)continue;
      const geo=new T.BufferGeometry().setIndex(ids);
      fields.forEach(([name,attr],j)=>geo.setAttribute(name,new T.BufferAttribute(
        new attr.array.constructor(arrays[j]),attr.itemSize,attr.normalized)));
      owned.push(geo);
      const part=new T.Mesh(geo,m.material);part.name=m.name;part.layers.mask=m.layers.mask;
      part.applyMatrix4(local);pieces[k].add(part);
    }
    m.visible=false;
    if(!edges.length||!seal)continue;
    // Seal both exposed sections along each actual cut edge. Interpolate
    // the centre of the two lips between neighbouring anatomical rings.
    // Scanned skins need not have anatomical rings. Group disjoint
    // contours by coincident edge ends so separate limbs never share a cap.
    const rings=new Map();
    if(!g.userData.sides){
      const key=p=>[p.x,p.y,p.z].map(x=>Math.round(x*1e5)).join(',');
      const links=edges.map(edge=>edge.map(v=>v.key=key(v.p)));
      const ids=new Map();
      components(new Set(links.flat()),links).forEach((set,k)=>{
        for(const id of set)ids.set(id,k);
      });
      for(const edge of edges)for(const point of edge)point.row=ids.get(point.key);
    }
    for(const edge of edges)for(const {p,row} of edge){
      if(row%1)continue;
      if(!rings.has(row))rings.set(row,{sum:new T.Vector3(),count:0});
      const r=rings.get(row);r.sum.add(p);r.count++;
    }
    for(const r of rings.values())r.sum.divideScalar(r.count);
    for(let k=0;k<2;k++){
      const vertices=[],shades=[];
      const middle=({row,p})=>{
        const l=rings.get(Math.floor(row))?.sum??p,h=rings.get(Math.ceil(row))?.sum??p;
        const q=l.clone().lerp(h,row%1);q.y+=(k?1:-1)*Math.min(.04,q.distanceTo(p)*.055);
        return q;
      };
      for(const [a,c] of edges){
        const l=middle(a),h=middle(c);
        for(const v of [a.p,c.p,l,l,c.p,h]){
          vertices.push(v.x,v.y,v.z);
          const col=colors[+(v===a.p||v===c.p)];shades.push(col.r,col.g,col.b);
        }
      }
      const cap=new T.BufferGeometry();
      cap.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
      cap.setAttribute('color',new T.Float32BufferAttribute(shades,3));cap.computeVertexNormals();
      owned.push(cap);
      const cut=new T.Mesh(cap,seal);cut.name='切线断面';cut.layers.mask=m.layers.mask;
      cut.applyMatrix4(local);pieces[k].add(cut);
    }
  }
  const shear=slip.clone().divideScalar(root.scale.x);
  return {pieces,dispose(){
    if(ownSeal)seal.dispose();
    for(const m of batchesToFree)m.dispose();
    for(const g of owned)g.dispose();
    for(const p of pieces)p.removeFromParent();
  },step(t){
    const open=1-Math.exp(-t*2.8);
    pieces.forEach((part,i)=>{
      const side=i?1:-1;
      part.position.copy(shear).multiplyScalar(side*open);
      part.position.y+=side*(.32*open+.17*t);
      part.rotation.x=side*.27*open;part.rotation.z=-side*.04*open;
    });
  }};
}


return Object.freeze({components,release,receiver,advance,slice});
})();
