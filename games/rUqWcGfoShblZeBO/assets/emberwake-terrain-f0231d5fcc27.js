// Reusable sea obstacles. All application state (ships, waves and shots) is
// supplied by the host; routes, rewards and controls live outside this module.
function createSeaTerrain(T,{scene,waveHeight,travelPerKnot,worldContactShapes,sweepDrive,shotArc,onBump,render=true}){
  const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
  const TAU=2*Math.PI,eps=1e-7,skin=.002;
  const floes=[],islands=[],objects=[],materials=new Map();
  const ray=new T.Raycaster(),dir=V(),materialsSeed=412;
  const turn=(a,b,c)=>(b.x-a.x)*(c.z-a.z)-(b.z-a.z)*(c.x-a.x);
  function outline(points){
    const sorted=points.slice().sort((a,b)=>a.x-b.x||a.z-b.z);
    const side=()=>{
      const chain=[];
      for(const p of sorted){
        while(chain.length>1&&turn(chain.at(-2),chain.at(-1),p)<=1e-9)chain.pop();
        chain.push(p);
      }
      chain.pop();return chain;
    };
    const low=side();sorted.reverse();
    return low.concat(side());
  }
  function polygon(points){
    const rim=outline(points);
    return rim.map((p,i)=>{
      const q=rim[(i+1)%rim.length],x=q.x-p.x,z=q.z-p.z,k=1/Math.hypot(x,z);
      return {x:p.x,z:p.z,nx:z*k,nz:-x*k};
    });
  }
  // Incremental convex hull. Build at spawn only. Its outward triangles
  // are also the actual faces used for projectile casts and picking.
  function solid(input){
    const a=input[0],b=input[1],c=input[2];
    const normal=V().subVectors(b,a).cross(V().subVectors(c,a));
    const d=input.findIndex(v=>Math.abs(normal.dot(V().subVectors(v,a)))>eps);
    if(d<0)throw Error('Terrain needs volume');
    const interior=a.clone().add(b).add(c).add(input[d]).multiplyScalar(.25);
    const tmp=V(),n=input.length;
    function face(i,j,k){
      const p=input[i];
      const axis=V().subVectors(input[j],p).cross(tmp.subVectors(input[k],p)).normalize();
      if(axis.dot(tmp.subVectors(interior,p))>0){axis.negate();[j,k]=[k,j];}
      return {i,j,k,axis,w:axis.dot(p)};
    }
    let faces=[face(0,1,2),face(0,d,1),face(1,d,2),face(2,d,0)];
    for(let k=3;k<n;k++){
      if(k===d)continue;
      const horizon=new Map();
      function toggle(a,b){
        if(!horizon.delete(b*n+a))horizon.set(a*n+b,[a,b]);
      }
      faces=faces.filter(f=>{
        if(f.axis.dot(input[k])<=f.w+eps)return true;
        toggle(f.i,f.j);toggle(f.j,f.k);toggle(f.k,f.i);
        return false;
      });
      for(const [i,j] of horizon.values())faces.push(face(i,j,k));
    }
    const ids=new Map(),vertices=[],edges=[];
    function id(i){
      if(!ids.has(i)){ids.set(i,vertices.length);vertices.push(input[i]);}
      return ids.get(i);
    }
    const triangles=faces.map(({i,j,k})=>{
      for(const [a,b] of [[i,j],[j,k],[k,i]])if(a<b)edges.push(id(a),id(b));
      return [id(i),id(j),id(k)];
    });
    return {vertices,edges,triangles,rim:polygon(vertices),
      low:Math.min(...vertices.map(p=>p.y)),high:Math.max(...vertices.map(p=>p.y))};
  }
  // Tileable mineral grain and fractured vein network. A single small
  // shared texture avoids evaluating noise octaves per pixel on phones.
  function stoneMap(){
    let seed=materialsSeed;
    const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
    const size=256,bytes=new Uint8Array(size*size*4);
    const grids=[4,8,16,32,64,128].map(n=>({n,grid:Float32Array.from({length:n*n},random)}));
    const cells=Float32Array.from({length:128},random);
    for(let j=0;j<size;j++)for(let i=0;i<size;i++){
      const u=i/size,v=j/size,o=(i+j*size)*4;
      let noise=0,weight=.5,fine=0;
      for(const {n,grid} of grids){
        const x=u*n,z=v*n,a=x|0,b=z|0;
        const ax=(a+1)%n,bz=(b+1)%n;
        const value=(grid[a+b*n]*(a+1-x)+grid[ax+b*n]*(x-a))*(b+1-z)+
                    (grid[a+bz*n]*(a+1-x)+grid[ax+bz*n]*(x-a))*(z-b);
        noise+=weight*value;weight*=.5;
        if(n>16)fine+=value/3;
      }
      const x=u*8+noise*.48,z=v*8+fine*.11;
      let near=10,next=10;
      for(let y=(z|0)-1;y<=(z|0)+1;y++)for(let a=(x|0)-1;a<=(x|0)+1;a++){
        const k=2*((a&7)+(y&7)*8),ds=(a+cells[k]-x)**2+(y+cells[k+1]-z)**2;
        if(ds<near){next=near;near=ds;}else if(ds<next)next=ds;
      }
      bytes[o]=noise*255;bytes[o+1]=fine*255;
      bytes[o+2]=255*Math.max(0,1-(Math.sqrt(next)-Math.sqrt(near))*16);
      bytes[o+3]=random()*255;
    }
    const t=new T.DataTexture(bytes,size,size);
    t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;
    t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.needsUpdate=true;
    return t;
  }
  let grain;
  function material(ice){
    if(materials.has(ice))return materials.get(ice);
    if(!render){
      const mat=new T.MeshBasicMaterial({side:T.DoubleSide});
      materials.set(ice,mat);
      return mat;
    }
    grain??=stoneMap();
    const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:ice?.52:.88,side:T.DoubleSide});
    mat.customProgramCacheKey=()=>ice?'floe-v1':'shore-v1';
    mat.onBeforeCompile=shader=>{
      shader.uniforms.terrainGrain={value:grain};
      shader.vertexShader='varying vec3 terrainPos;\n'+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\nterrainPos=position+vec3(uv.x,0.,uv.y);');
      shader.fragmentShader='uniform sampler2D terrainGrain; varying vec3 terrainPos;\n'+shader.fragmentShader.replace(
        '#include <color_fragment>',`#include <color_fragment>
        vec3 p=terrainPos;
        vec2 uv=p.xz+vec2(.37,-.81)*p.y;
        vec4 detail=texture2D(terrainGrain,uv*.28+p.yy*.11);
        vec4 rockNoise=texture2D(terrainGrain,uv*${ice?'.094':'.055'}+.052*detail.rg);
        vec4 fleck=texture2D(terrainGrain,uv*.87+rockNoise.gr*.13);
        float tide=p.y+.28*(detail.r-.48)+.14*(rockNoise.g-.5)+.08*(fleck.g-.5);
        float wet=1.-smoothstep(.16,.66,tide);
        float grit=(detail.g-.5)*.68+(fleck.r-.5)*.64+(fleck.a-.5)*.22;
        ${ice?`
        float snow=smoothstep(.39,.73,diffuseColor.r+.38*(rockNoise.r-.46)+.22*(detail.r-.5));
        float fault=rockNoise.b*smoothstep(.26,.67,detail.r);
        float bubbles=smoothstep(.49,.79,detail.g+.12*fleck.r);
        diffuseColor.rgb*=1.+grit*.45+(rockNoise.r-.5)*.31;
        diffuseColor.rgb*=mix(vec3(1.),vec3(.74,.88,.94),snow);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.015,.26,.40),fault*.89);
        diffuseColor.rgb+=vec3(.11,.19,.22)*bubbles*(1.-snow);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.016,.24,.36),wet*.29);
        diffuseColor.rgb+=vec3(.23,.4,.42)*(1.-smoothstep(.02,.16,abs(tide-.135)));
        `:`
        float beds=p.y*7.4+1.12*p.x-.96*p.z+rockNoise.r*6.5+detail.r*2.5+grit;
        float strata=.5+.5*sin(beds);
        float vein=smoothstep(.93,.995,strata);
        float weather=smoothstep(.33,.68,rockNoise.r+.22*(detail.g-.5));
        diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.21,1.02,.81),weather);
        diffuseColor.rgb*=max(.1,.56+grit+rockNoise.r*.68+.22*strata);
        diffuseColor.rgb+=vec3(.071,.067,.061)*vein*smoothstep(.25,.63,detail.r);
        diffuseColor.rgb*=1.-.67*rockNoise.b*smoothstep(.25,.68,detail.r)-.32*detail.b;
        diffuseColor.rgb*=mix(vec3(1.),vec3(.21,.37,.41),wet);
        diffuseColor.rgb+=vec3(.32,.43,.41)*(1.-smoothstep(.025,.20,abs(tide-.21)))*(.13+detail.g);
        `}`).replace('#include <roughnessmap_fragment>',
        '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.21,wet);');
    };
    materials.set(ice,mat);
    return mat;
  }
  function build(parts,ice,seed,height){
    const vertices=[],colors=[],uv=[];
    const normal=V(),edge=V();
    for(const part of parts)for(const [i,j,k] of part.triangles){
      const a=part.vertices[i],b=part.vertices[j],c=part.vertices[k];
      normal.subVectors(b,a).cross(edge.subVectors(c,a)).normalize();
      const slope=normal.y,variation=.5+.5*Math.sin(i*8.2+j*4.5+seed);
      const tone=new T.Color();
      for(const v of [a,b,c]){
        vertices.push(v.x,v.y,v.z);
        uv.push(seed*2.65,seed*4.17);
        if(ice){
          const up=v.y/height;
          tone.setHex(up<-.05?0x116580:up<.18?0x3dabc0:up<.50?0x74c5d5:0xbbdfea);
          const cover=T.MathUtils.smoothstep(slope+.13*up,.58,1.04);
          tone.lerp(new T.Color(0xf7fbff),cover).multiplyScalar(.87+.16*variation);
        }else{
          const flat=T.MathUtils.smoothstep(slope,.14,.8);
          tone.setHex(v.y<.15?0x465454:v.y<2?0x6c706c:0x797775);
          tone.lerp(new T.Color(0xa79f8e),flat*.73).multiplyScalar((.74+.47*variation)*
            (.56+.44*T.MathUtils.smoothstep(v.y,part.low,part.high)));
        }
        colors.push(tone.r,tone.g,tone.b);
      }
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    g.computeVertexNormals();g.computeBoundingSphere();
    const mesh=new T.Mesh(g,material(ice));
    mesh.userData.cellAtFace=()=>null;
    return mesh;
  }
  function add(parts,x,z,seed,height,ice){
    const mesh=build(parts,ice,seed,height);
    mesh.position.set(x,0,z);
    const rim=polygon(parts.flatMap(p=>p.vertices));
    const body={mesh,parts,rim,bound:Math.max(...rim.map(p=>Math.hypot(p.x,p.z))),height,seed,ice,
      vx:0,vz:0,inv:0,low:Math.min(...parts.map(p=>p.low)),high:Math.max(...parts.map(p=>p.high))};
    mesh.userData.terrainBody=body;
    return body;
  }
  function mount(body){
    (body.ice?floes:islands).push(body);
    objects.push(body.mesh);scene.add(body.mesh);body.mesh.updateMatrixWorld(true);
  }
  function addIce(x,z,radius,height,currentX,currentZ,seed,vx=currentX,vz=currentZ,fragment=false,yaw=0){
    const thick=radius>=3;
    const n=fragment?6:thick?11:8,rot=seed*1.75+yaw,cs=Math.cos(rot),sn=Math.sin(rot);
    const at=(u,y,v)=>V(radius*(u*cs-v*sn),y,radius*(v*cs+u*sn));
    const ring=[];
    for(let i=0;i<n;i++){
      const a=(i+.19*Math.sin(i*4+seed))*TAU/n;
      const k=.92+.08*Math.cos(seed+2.26*i);
      ring.push(at(k*Math.cos(a),0,k*Math.sin(a)*(fragment?.72:.88)));
    }
    const rim=outline(ring),points=[];
    const draft=radius*(thick?.27:.21),belt=height*(thick?.40:.66);
    // Keep the widest sides vertical through the displacement band.
    for(const level of [-draft*.46,belt]){
      for(const p of rim)points.push(V(p.x,level,p.z));
    }
    for(const [i,p] of rim.entries()){
      points.push(V(p.x*.82,-draft,p.z*.82));
      const scale=thick?.88:.91;
      points.push(V(p.x*scale,belt+height*(.15+.095*Math.sin(seed+i*1.93)),p.z*scale));
    }
    if(thick)points.push(at(-.39,.64*height,-.14),at(.28,.70*height,.14));
    else points.push(at(.14,height,.08),at(-.35,height*.96,-.11));
    const part=solid(points);
    part.belt=[-draft*.46,belt];
    const parts=[part];
    if(thick){
      // Slanted plates thrust up along a fault. Each ridge has a broad
      // buried foot and a narrow, broken crest inside the waterline.
      const ridge=(cx,cz,w,d,top,tilt)=>{
        const pts=[],lean=tilt*d*.43;
        for(let i=0;i<6;i++){
          const a=TAU*i/6,dx=w*Math.cos(a),dz=d*Math.sin(a);
          pts.push(at(cx+dx,height*(.50+.055*Math.sin(i+seed)),cz+dz+dx*.18));
        }
        for(const [u,dy,k] of [[-.78,-.18,1.1],[-.17,0,.7],[.46,-.054,1],[.8,-.28,.6],[.02,-.11,-.4]])
          pts.push(at(cx+u*w,height*(top+dy),cz+lean*k+u*w*.23));
        parts.push(solid(pts));
      };
      ridge(-.04,-.10,.60+.06*Math.sin(seed),.40,1,.72*Math.cos(3*seed));
      ridge(.12,.23,.43+.08*Math.cos(seed),.31,.85+.09*Math.sin(4*seed),-.35);
    }
    const f=add(parts,x,z,seed,height,true);
    Object.assign(f,{currentX,currentZ,radius,vx,vz,thick,fragment,
      inv:(thick?.064:2.85)*((thick?4.3:1.5)/radius)**2});
    f.mesh.name=thick?'厚浮冰':fragment?'裂冰':'薄冰';
    mount(f);
    return f;
  }
  function addIsland(x,z,shore,seed=1,symmetric=false,attach=true){
    const border=polygon(shore.map(([u,v])=>V(u,0,v)));
    const parts=[],base=[];
    for(const y of [-2.3,.30])for(const p of border)base.push(V(p.x,y,p.z));
    for(const [i,p] of border.entries())base.push(V(p.x*.86,symmetric?3.8:2.7+.6*Math.sin(i*3+seed),p.z*.86));
    parts.push(solid(base));
    if(symmetric){
      const rock=add(parts,x,z,seed,12,false);
      rock.mesh.name='岩岛';
      if(attach)mount(rock);
      return rock;
    }
    // Clip every outcrop to the approved shoreline. Separate tilted
    // columns leave actual gaps in the skyline and actual ledges below it.
    function slab(cx,cz,rx,rz,y,h,lean,twist,index){
      const points=[],n=7;
      const feed=(a,b,c)=>{
        let k=1;
        for(const p of border){
          const d=a*p.nx+c*p.nz;
          if(d>0)k=Math.min(k,.992*(p.x*p.nx+p.z*p.nz)/d);
        }
        points.push(V(k*a,b,k*c));
      };
      for(const level of [0,1,2])for(let i=0;i<n;i++){
        const t=(i+.17*Math.cos(index+6*i))*TAU/n+twist;
        const size=(level===0?1:level===1?.93:.72)*(.91+.09*Math.sin(9*i+index));
        const u=rx*size*Math.cos(t),v=rz*size*Math.sin(t);
        const top=level===2;
        const dy=top?h*(.90+.11*Math.sin(index*4+i)+.095*Math.cos(t)):
          level===1?h*(.65+.08*Math.cos(index+i)):0;
        feed(cx+u+lean*dy,y+dy,cz+v-dy*.075);
      }
      parts.push(solid(points));
    }
    const extent=parts[0].rim;
    for(const [i,p] of extent.entries()){
      const b=extent[(i+1)%extent.length],t=i*3.7+seed;
      slab((p.x+b.x)*.415,(p.z+b.z)*.415,2.4,2.1,-.5,3.2+1.9*Math.sin(t),.17,t,i);
      slab(p.x*.58,p.z*.58,3.05,2.8,.1,5.3+2.3*Math.cos(t),.11,t*.36,i+13);
    }
    slab(-2.7,-.6,4.9,4,1.1,7.6,.17,.26,21);
    slab(1,2,4.1,4.8,.3,10,.15,.6,24);
    slab(.2,-1.3,2.4,3.8,2,9.3,.20,.98,28);
    slab(-3,3.2,2.6,2.7,1,7.7,.18,.32,31);
    const rock=add(parts,x,z,seed,12,false);
    rock.mesh.name='岩岛';
    if(attach)mount(rock);
    return rock;
  }
  function unmount(body){
    const list=body.ice?floes:islands;
    const index=list.indexOf(body);
    if(index<0)return false;
    list.splice(index,1);objects.splice(objects.indexOf(body.mesh),1);
    body.mesh.removeFromParent();
    return true;
  }
  function remove(body){
    if(!unmount(body))return;
    body.mesh.geometry.dispose();
    delete body.mesh.userData.terrainBody;
  }
  function clear(){
    for(const body of [...floes,...islands])remove(body);
  }
  function dispose(){
    clear();
    for(const mat of materials.values())mat.dispose();
    materials.clear();grain?.dispose();grain=null;
  }
  // For overlapping displacement bands the horizontal SAT is exact. Each
  // perimeter supplies its outward normals, including edge/vertex contacts.
  function sat(a,b,x,z){
    let depth=Infinity,nx,nz;
    for(const sign of [1,-1]){
      const src=sign===1?a:b,dst=sign===1?b:a;
      for(const e of src){
        let d=Infinity;
        for(const p of dst)d=Math.min(d,p.x*e.nx+p.z*e.nz);
        const h=(e.x-x*sign)*e.nx+(e.z-z*sign)*e.nz-d;
        if(h<=eps)return null;
        if(h<depth){depth=h;nx=sign*e.nx;nz=sign*e.nz;}
      }
    }
    return {depth,nx,nz};
  }
  // For unequal heights the forbidden relative translations form the
  // y=0 section of A-B. Its extreme points come from a vertex of either
  // solid opposite an edge at the SAME height. No arbitrary slice spacing.
  function difference(a,b,dy){
    const points=[];
    function sample(src,dst,sign){
      for(const p of src.vertices){
        const y=p.y-sign*dy;
        if(y<dst.low-eps||y>dst.high+eps)continue;
        for(let i=0;i<dst.edges.length;i+=2){
          const u=dst.vertices[dst.edges[i]],v=dst.vertices[dst.edges[i+1]];
          if(y<Math.min(u.y,v.y)-eps||y>Math.max(u.y,v.y)+eps)continue;
          const t=Math.abs(v.y-u.y)<eps?0:(y-u.y)/(v.y-u.y);
          points.push({x:sign*(p.x-u.x-(v.x-u.x)*t),z:sign*(p.z-u.z-(v.z-u.z)*t)});
        }
      }
    }
    sample(a,b,1);sample(b,a,-1);
    return polygon(points);
  }
  function overlap(a,b,x,y,z,cache){
    if(a.high<=b.low+y+eps||a.low>=b.high+y-eps)return null;
    const flat=sat(a.rim,b.rim,x,z);
    if(!flat)return null;
    if(a.belt&&b.belt&&a.belt[0]<b.belt[1]+y&&a.belt[1]>b.belt[0]+y)return flat;
    let region=cache?.get(a)?.get(b);
    if(!region){
      region=difference(a,b,y);
      if(cache){
        if(!cache.has(a))cache.set(a,new Map());
        cache.get(a).set(b,region);
      }
    }
    let depth=Infinity,nx,nz;
    for(const e of region){
      const d=(e.x-x)*e.nx+(e.z-z)*e.nz;
      if(d<=eps)return null;
      if(d<depth){depth=d;nx=e.nx;nz=e.nz;}
    }
    return region.length>=3?{depth,nx,nz}:null;
  }
  function contact(a,b,cache){
    const p=a.mesh.position,q=b.mesh.position;
    const x=q.x-p.x,z=q.z-p.z,y=q.y-p.y;
    if(x*x+z*z>=(a.bound+b.bound)**2||a.high<=b.low+y||a.low>=b.high+y)return null;
    let hit=null;
    for(const u of a.parts)for(const v of b.parts){
      const h=overlap(u,v,x,y,z,cache);
      if(h&&(!hit||h.depth>hit.depth))hit=h;
    }
    return hit;
  }
  function shipShape({group,speed,rockContact}){
    const p=group.position,parts=[];
    let bound=0,low=Infinity,high=-Infinity;
    // Reuse the host's current contact rings. Keep catamaran floats and
    // individual fittings separate; never span the open channel between them.
    for(const s of worldContactShapes({group})){
      const vertices=s.world.map(v=>v.clone().sub(p)),rim=polygon(vertices);
      const lo=s.lo-p.y,hi=s.hi-p.y;
      for(const v of rim)bound=Math.max(bound,Math.hypot(v.x,v.z));
      low=Math.min(low,lo);high=Math.max(high,hi);
      parts.push({vertices,rim,edges:s.edges,low:lo,high:hi});
    }
    return {mesh:group,parts,bound,low,high,ship:true,speed,rockContact,inv:1,vx:speed.x*travelPerKnot,vz:speed.z*travelPerKnot};
  }
  function solve(ships=[],includeIslands=true){
    const cache=new Map(),pairs=[],active=[];
    // Do not transform every ship's contact hull on open water.
    const terrain=[...floes,...islands];
    for(const spec of ships){
      const p=spec.group.position;
      if(!terrain.some(t=>(t.mesh.position.x-p.x)**2+(t.mesh.position.z-p.z)**2<(t.bound+spec.reach)**2))continue;
      const ship=shipShape(spec);
      active.push(ship);
      for(const t of terrain)if(t.ice||includeIslands)pairs.push([t,ship]);
    }
    for(let i=0;i<floes.length;i++)for(let j=i+1;j<terrain.length;j++)pairs.push([floes[i],terrain[j]]);
    for(let pass=0;pass<40;pass++){
      let changed=false;
      for(const [a,b] of pairs){
        const hit=contact(a,b,cache);
        if(!hit)continue;
        changed=true;
        const {nx,nz,depth}=hit,p=a.mesh.position,q=b.mesh.position;
        // The first pass respects the different inertia of plates and
        // heavy ridges. Balance late positional passes in packed clusters.
        const share=a.inv/(a.inv+b.inv),k=pass>=4&&a.inv&&b.ice ? .5 : share;
        const shift=depth+skin;
        p.x-=nx*k*shift;p.z-=nz*k*shift;
        q.x+=nx*(1-k)*shift;q.z+=nz*(1-k)*shift;
        const closing=(a.vx-b.vx)*nx+(a.vz-b.vz)*nz;
        if(closing>0){
          a.vx-=nx*share*closing;a.vz-=nz*share*closing;
          b.vx+=nx*(1-share)*closing;b.vz+=nz*(1-share)*closing;
        }
        if(b.ship){
          if(!a.ice&&b.rockContact&&!b.rockContact.x&&!b.rockContact.z){
            b.rockContact.x=nx;b.rockContact.z=nz;
          }
          if(!b.touched&&closing>0&&!a.ice){b.vx*=.89;b.vz*=.89;}
          b.touched=true;
          if(closing>2.5*travelPerKnot&&!b.notified){
            const rim=b.parts.flatMap(s=>s.rim);
            const v=rim.reduce((u,v)=>(u.x-v.x)*nx+(u.z-v.z)*nz>0?v:u);
            onBump?.(b.mesh,V(q.x+v.x,q.y,q.z+v.z),closing/travelPerKnot,a);
            b.notified=true;
          }
        }
      }
      if(!changed)break;
    }
    for(const s of active)if(s.touched){
      s.speed.x=s.vx/travelPerKnot;s.speed.z=s.vz/travelPerKnot;
      s.mesh.updateMatrixWorld(true);
    }
    for(const f of floes)f.mesh.updateMatrixWorld(true);
    return active.filter(s=>s.touched).map(s=>s.mesh);
  }
  function advance(dt,time){
    if(!(dt>0)||!floes.length)return;
    const substeps=Math.max(1,Math.ceil(dt*Math.max(...floes.map(f=>Math.hypot(f.vx,f.vz)/f.radius))*3));
    const h=dt/substeps,restore=1-Math.exp(-.76*h);
    for(let i=0;i<substeps;i++){
      for(const f of floes){
        const p=f.mesh.position;
        f.vx+=(f.currentX-f.vx)*restore;f.vz+=(f.currentZ-f.vz)*restore;
        p.x+=f.vx*h;p.z+=f.vz*h;
        p.y=waveHeight(p.x,p.z)*.69+Math.sin(time*.9+f.seed)*.06;
      }
      solve();
    }
  }
  function split(f,ships=[]){
    if(!f.thick||!floes.includes(f))return [];
    const {radius,currentX,currentZ,seed}=f,p=f.mesh.position,children=[];
    remove(f);
    for(let i=0;i<4;i++){
      const angle=seed+i*Math.PI/2,dx=Math.cos(angle),dz=Math.sin(angle);
      const child=addIce(p.x+dx*radius*.60,p.z+dz*radius*.60,radius*(.27+i%2*.055),.55+i%2*.21,
        currentX,currentZ,seed*4+i,currentX+1.3*dx,currentZ+1.3*dz,true);
      child.mesh.position.y=p.y;children.push(child);
    }
    solve(ships);
    return children;
  }
  function crosses(a,b,body,margin=0){
    const p=body.mesh.position;
    let enter=0,exit=1;
    for(const edge of body.rim){
      const x=p.x+edge.x,z=p.z+edge.z;
      const s=(a.x-x)*edge.nx+(a.z-z)*edge.nz-margin;
      const t=(b.x-x)*edge.nx+(b.z-z)*edge.nz-margin;
      if(s>0&&t>0)return false;
      if(s>0)enter=Math.max(enter,s/(s-t));
      else if(t>0)exit=Math.min(exit,s/(s-t));
      if(enter>exit)return false;
    }
    return true;
  }
  function cast(from,to,radius=0){
    dir.subVectors(to,from);
    const length=dir.length();
    if(length<1e-7)return null;
    dir.divideScalar(length);
    const targets=objects.filter(o=>{
      const body=o.userData.terrainBody;
      return Math.max(from.y,to.y)+radius>=o.position.y+body.low&&
        Math.min(from.y,to.y)-radius<=o.position.y+body.high&&crosses(from,to,body,radius);
    });
    if(!targets.length)return null;
    if(radius>0)return sweepDrive({userData:{driveSurfaces:targets}},from,dir,length,radius,null,null);
    ray.set(from,dir);ray.far=length;
    return ray.intersectObjects(targets,false)[0]??null;
  }
  const pathA=V(),pathB=V();
  function blocksSalvo(a,b){
    if(!objects.some(o=>crosses(a,b,o.userData.terrainBody)))return false;
    const arc=shotArc(Math.hypot(b.x-a.x,b.z-a.z));
    pathA.copy(a);
    for(let i=1;i<=12;i++){
      const t=i/12;
      pathB.lerpVectors(a,b,t);pathB.y+=4*arc*t*(1-t);
      if(cast(pathA,pathB))return true;
      pathA.copy(pathB);
    }
    return false;
  }
  function obscuresPick(pick,distance){
    ray.ray.copy(pick);ray.far=distance;
    return ray.intersectObjects(objects,false).length>0;
  }
  return {addIce,addIsland,mount,unmount,floes,islands,objects,advance,solve,split,contact,shipShape,
    crosses,cast,blocksSalvo,obscuresPick,remove,clear,dispose};
}
