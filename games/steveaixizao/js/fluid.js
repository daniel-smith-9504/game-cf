// Finite 2D particle fluid: gravity, viscosity, double-density relaxation and voxel collision.
const FLUID_PPC=9;
class ParticleFluid{
 constructor(width,height,isSolid){this.width=width;this.height=height;this.isSolid=isSolid;this.particles=[];this.maxParticles=Math.max(8192,width*height*FLUID_PPC);this.nextId=1;this.radius=.135;this.h=.65;this.gridWidth=Math.ceil(width/this.h)+2;this.cellStarts=new Int32Array(this.gridWidth*(Math.ceil(height/this.h)+2)+1);this.cellCursor=new Int32Array(this.cellStarts.length-1);this.particleOrder=new Int32Array(8192);this.interactionMarks=new Uint32Array(this.maxParticles);this.queryGx=new Int32Array(8192);this.queryGy=new Int32Array(8192);this.interactionEpoch=0;this.positionX=new Float64Array(8192);this.positionY=new Float64Array(8192);this.neighborIds=new Int32Array(8192);this.neighborX=new Float64Array(8192);this.neighborY=new Float64Array(8192);this.neighborWeight=new Float64Array(8192);this.bounds=new Float64Array(12);this.boundsDirty=true;this.waterCount=0;this.lavaCount=0;this.poisonCount=0;this.stats={addedWater:0,addedLava:0,removedWater:0,removedLava:0,reactedWater:0,reactedLava:0,addedPoison:0,removedPoison:0,reactedPoison:0,convertedWater:0,convertedPoison:0,frozenWater:0,frozenPoison:0,thawedWater:0,thawedPoison:0};}
 add(kind,x,y,volume=1,reason='added'){if(!['water','lava','poison'].includes(kind))throw Error('未知液体');const count=Math.round(volume*FLUID_PPC);if(!count)return 0;if(this.particles.length+count>this.maxParticles)throw Error('液体总量超过当前地图容量');this.reserve(this.particles.length+count);const side=Math.ceil(Math.sqrt(count));for(let n=0;n<count;n++){const px=x+.17+(n%side)*.66/Math.max(1,side-1),py=y+.17+Math.floor(n/side)*.66/Math.max(1,side-1);this.particles.push({id:this.nextId++,x:px,y:py,px,py,vx:0,vy:0,kind:kind==='lava'?1:kind==='poison'?2:0,hit:false,gx:0,gy:0});}if(kind==='lava')this.lavaCount+=count;else if(kind==='poison')this.poisonCount+=count;else this.waterCount+=count;this.boundsDirty=true;this.stats[reason+(kind==='lava'?'Lava':kind==='poison'?'Poison':'Water')]+=count/FLUID_PPC;return count/FLUID_PPC;}
 reserve(count){if(count<=this.particleOrder.length)return;const size=Math.min(this.maxParticles,Math.max(count,this.particleOrder.length*2));for(const name of ['particleOrder','neighborIds'])this[name]=new Int32Array(size);if(size>this.interactionMarks.length){this.interactionMarks=new Uint32Array(size);this.queryGx=new Int32Array(size);this.queryGy=new Int32Array(size);}for(const name of ['positionX','positionY','neighborX','neighborY','neighborWeight'])this[name]=new Float64Array(size);}
 volume(kind){return(kind==='lava'?this.lavaCount:kind==='poison'?this.poisonCount:this.waterCount)/FLUID_PPC;}
 removeWhere(predicate,reason='removed'){const kept=[],removed=[];for(const p of this.particles){if(predicate(p)){this.stats[reason+(p.kind===1?'Lava':p.kind===2?'Poison':'Water')]+=1/FLUID_PPC;removed.push(p.id);if(p.kind===1)this.lavaCount--;else if(p.kind===2)this.poisonCount--;else this.waterCount--;}else kept.push(p);}this.particles=kept;this.boundsDirty=true;return removed;}
 removeCell(x,y,reason='removed'){return this.removeWhere(p=>Math.floor(p.x)===x&&Math.floor(p.y)===y,reason);}
 markInteractionAabb(minX,maxX,minY,maxY){
  if(!this.particles.length)return 0;this.hash(false);let epoch=(this.interactionEpoch+1)>>>0;if(!epoch){this.interactionMarks.fill(0);epoch=1;}this.interactionEpoch=epoch;
  const gw=this.gridWidth,starts=this.cellStarts,order=this.particleOrder,left=Math.max(0,Math.floor(minX/this.h)+1),right=Math.min(gw-1,Math.floor(maxX/this.h)+1),top=Math.max(0,Math.floor(minY/this.h)+1),bottom=Math.min(Math.floor(this.height/this.h)+2,Math.floor(maxY/this.h)+1);
  for(let gy=top;gy<=bottom;gy++){const row=gy*gw;if(row+left>=starts.length)continue;const end=Math.min(starts.length-1,row+right+1);for(let n=starts[row+left];n<starts[end];n++)this.interactionMarks[order[n]]=epoch;}
  return epoch;
 }
 forMarked(epoch,callback){for(let i=0;i<this.particles.length;i++)if(this.interactionMarks[i]===epoch)callback(this.particles[i],i);}
 _displaceCellParticles(x,y,direction,affected){
  if(!affected.length)return true;let destination=null;
  if(direction){const [dx,dy]=direction,side=dx?[0,1]:[1,0];for(const[ox,oy]of[[dx,dy],side,[-side[0],-side[1]],[-dx,-dy]]){const nx=x+ox,ny=y+oy;if(nx>0&&nx<this.width-1&&ny>0&&ny<this.height-1&&!this.isSolid(nx,ny)){destination=[nx,ny];break;}}}
  else for(let r=1;r<Math.max(this.width,this.height)&&!destination;r++)for(const[dx,dy]of[[0,r],[-r,0],[r,0],[0,-r]]){const nx=x+dx,ny=y+dy;if(nx>0&&nx<this.width-1&&ny>0&&ny<this.height-1&&!this.isSolid(nx,ny)){destination=[nx,ny];break;}}
  if(!destination)return false;for(let n=0;n<affected.length;n++){const p=affected[n];if(direction){p.x=destination[0]+Math.max(.16,Math.min(.84,p.x-x+.015*direction[0]));p.y=destination[1]+Math.max(.16,Math.min(.84,p.y-y+.015*direction[1]));}else{p.x=destination[0]+.18+(n%3)*.32;p.y=destination[1]+.18+(Math.floor(n/3)%3)*.32;p.vx=p.vy=0;}p.px=p.x;p.py=p.y;p.previousX=p.x;p.previousY=p.y;}return true;
 }
 displaceCells(cells,direction=null){
  const wanted=new Set(cells);if(!wanted.size||!this.particles.length)return true;const xs=[...wanted].map(i=>i%this.width),ys=[...wanted].map(i=>Math.floor(i/this.width)),epoch=this.markInteractionAabb(Math.min(...xs),Math.max(...xs)+1,Math.min(...ys),Math.max(...ys)+1),byCell=new Map,before=[];
  this.forMarked(epoch,p=>{const cell=Math.floor(p.x)+Math.floor(p.y)*this.width;if(wanted.has(cell)){if(!byCell.has(cell))byCell.set(cell,[]);byCell.get(cell).push(p);before.push([p,{...p}]);}});
  let ok=true;for(const cell of wanted)if(!this._displaceCellParticles(cell%this.width,Math.floor(cell/this.width),direction,byCell.get(cell)||[])){ok=false;break;}
  if(!ok)for(const[p,state]of before){for(const key of Object.keys(p))delete p[key];Object.assign(p,state);}this.boundsDirty=true;return ok;
 }
 displaceCell(x,y,direction=null){return this.displaceCells([y*this.width+x],direction);}
 pushForPiston(cells,dx,dy,multiplier=1){
  const reach=dx?3.5:2.5,impulse=dx?20:12,descriptors=[...cells].map(cell=>({x:cell%this.width,y:Math.floor(cell/this.width)}));if(!descriptors.length)return 0;
  const epoch=this.markInteractionAabb(Math.min(...descriptors.map(c=>c.x+.5))-reach-.8,Math.max(...descriptors.map(c=>c.x+.5))+reach+.8,Math.min(...descriptors.map(c=>c.y+.5))-.8,Math.max(...descriptors.map(c=>c.y+.5))+.8);let pushed=0;
  for(let particleIndex=0;particleIndex<this.particles.length;particleIndex++){if(this.interactionMarks[particleIndex]!==epoch)continue;const p=this.particles[particleIndex];let strength=0;
   for(const{x,y}of descriptors){const rx=p.x-x-.5,ry=p.y-y-.5,forward=rx*dx+ry*dy,side=Math.abs(rx*dy-ry*dx);if(forward<.5||forward>reach||side>.8)continue;let blocked=false;const samples=Math.ceil(Math.hypot(rx,ry)/.25);for(let i=1;i<=samples;i++){const tx=Math.floor(x+.5+rx*i/samples),ty=Math.floor(y+.5+ry*i/samples);if((tx!==x||ty!==y)&&this.isSolid(tx,ty)){blocked=true;break;}}if(!blocked)strength=Math.max(strength,Math.max(.25,1-(forward-.5)/reach));}
   if(!strength)continue;const force=impulse*strength*(p.kind===1?.6:1)*multiplier;p.vx+=dx*force;p.vy+=dy*force+(dx?1.5*strength*multiplier:0);if(multiplier>1)p.pistonImpulse=true;pushed++;
  }return pushed;
 }
 updateBounds(){const b=this.bounds;for(let i=0;i<12;i++)b[i]=i%4<2?Infinity:-Infinity;for(const p of this.particles){const k=p.kind*4;if(p.x<b[k])b[k]=p.x;if(p.y<b[k+1])b[k+1]=p.y;if(p.x>b[k+2])b[k+2]=p.x;if(p.y>b[k+3])b[k+3]=p.y;}this.boundsDirty=false;}
 project(water,lava,poison){water.fill(0);lava.fill(0);poison?.fill(0);for(const p of this.particles){const x=Math.floor(p.x),y=Math.floor(p.y);if(x>=0&&x<this.width&&y>=0&&y<this.height){const field=p.kind===1?lava:p.kind===2?poison:water;if(field)field[y*this.width+x]+=1/FLUID_PPC;}}this.updateBounds();}
 // Stable counting sort: each cell owns a contiguous range, so three adjacent
 // cells can be traversed as one row. Keep row/cell/id order identical to the
 // former linked lists: relaxation updates neighbors in place.
 hash(writeGrid=true){
  const points=this.particles,gw=this.gridWidth,gxs=writeGrid?null:this.queryGx,gys=writeGrid?null:this.queryGy;let maxY=0;
  for(let i=0;i<points.length;i++){const p=points[i],gx=Math.floor(p.x/this.h)+1,gy=Math.floor(p.y/this.h)+1;if(writeGrid){p.gx=gx;p.gy=gy;}else{gxs[i]=gx;gys[i]=gy;}maxY=Math.max(maxY,gy+1);}
  const needed=(maxY+1)*gw;if(needed>this.cellCursor.length){this.cellStarts=new Int32Array(needed+1);this.cellCursor=new Int32Array(needed);}
  const starts=this.cellStarts,cursor=this.cellCursor,order=this.particleOrder;starts.fill(0);
  for(let i=0;i<points.length;i++){const gx=writeGrid?points[i].gx:gxs[i],gy=writeGrid?points[i].gy:gys[i];starts[gx+gy*gw+1]++;}
  for(let k=1;k<starts.length;k++)starts[k]+=starts[k-1];cursor.set(starts.subarray(0,cursor.length));
  for(let i=0;i<points.length;i++){const gx=writeGrid?points[i].gx:gxs[i],gy=writeGrid?points[i].gy:gys[i];order[cursor[gx+gy*gw]++]=i;}
 }
 neighbors(p,callback){
  const gx=Math.floor(p.x/this.h)+1,gy=Math.floor(p.y/this.h)+1,gw=this.gridWidth,starts=this.cellStarts,order=this.particleOrder;
  const left=Math.max(0,gx-1),right=Math.min(gw,gx+2);
  if(left>=right)return;
  for(let y=Math.max(0,gy-1);y<=gy+1;y++){const row=y*gw;if(row+right>=starts.length)break;for(let n=starts[row+left],end=starts[row+right];n<end;n++){const i=order[n];callback(this.particles[i],i);}}
 }
 contacts(){if(!(this.waterCount+this.poisonCount)||!this.lavaCount)return[];if(this.boundsDirty)this.updateBounds();const b=this.bounds,minX=Math.min(b[0],b[8]),minY=Math.min(b[1],b[9]),maxX=Math.max(b[2],b[10]),maxY=Math.max(b[3],b[11]);if(minX>b[6]+.38||b[4]>maxX+.38||minY>b[7]+.38||b[5]>maxY+.38)return[];this.hash();const pairs=[];for(const p of this.particles)if(p.kind!==1)this.neighbors(p,q=>{if(q.kind===1&&(p.x-q.x)**2+(p.y-q.y)**2<.38**2)pairs.push([p,q]);});return pairs;}
 contaminate(){if(!this.waterCount||!this.poisonCount)return 0;if(this.boundsDirty)this.updateBounds();const b=this.bounds;if(b[0]>b[10]+.38||b[8]>b[2]+.38||b[1]>b[11]+.38||b[9]>b[3]+.38)return 0;this.hash();const infected=[];for(const p of this.particles)if(p.kind===0){let contact=false;this.neighbors(p,q=>{if(q.kind===2&&(p.x-q.x)**2+(p.y-q.y)**2<.38**2)contact=true;});if(contact)infected.push(p);}for(const p of infected)p.kind=2;this.waterCount-=infected.length;this.poisonCount+=infected.length;this.stats.convertedWater+=infected.length/FLUID_PPC;this.stats.convertedPoison+=infected.length/FLUID_PPC;this.boundsDirty=true;return infected.length;}
 collide(p){const r=this.radius;p.x=Math.max(r,Math.min(this.width-r,p.x));p.y=Math.max(r,p.y);for(let pass=0;pass<3;pass++){let hit=false;for(let y=Math.floor(p.y-r);y<=Math.floor(p.y+r);y++)for(let x=Math.floor(p.x-r);x<=Math.floor(p.x+r);x++){if(!this.isSolid(x,y))continue;const nx=Math.max(x,Math.min(x+1,p.x)),ny=Math.max(y,Math.min(y+1,p.y)),dx=p.x-nx,dy=p.y-ny,d2=dx*dx+dy*dy;if(d2>=r*r)continue;if(d2>1e-10){const d=Math.sqrt(d2),k=(r-d)/d;p.x+=dx*k;p.y+=dy*k;}else if(p.px<x)p.x=x-r;else if(p.px>x+1)p.x=x+1+r;else if(p.py<y)p.y=y-r;else if(p.py>y+1)p.y=y+1+r;else{const ds=[p.x-x,x+1-p.x,p.y-y,y+1-p.y],n=ds.indexOf(Math.min(...ds));if(n===0)p.x=x-r;if(n===1)p.x=x+1+r;if(n===2)p.y=y-r;if(n===3)p.y=y+1+r;}p.hit=hit=true;}if(!hit)break;}}
 displaceForAnvil(x,y,speed){
  // An anvil affects one voxel only. A direct stable scan is cheaper than
  // rebuilding the whole spatial index for this small, single-cell query.
  const wet=this.particles.filter(p=>Math.floor(p.x)===x&&Math.floor(p.y)===y);if(!wet.length)return 0;
  const sides=[-1,1].filter(side=>!this.isSolid(x+side,y));for(const[i,p]of wet.entries()){const side=sides.length?sides[i%sides.length]:0;p.x=x+side+.22+(i%5)*.14;p.y=y+(side?0:1)+.20+(Math.floor(i/5)%4)*.18;p.px=p.x;p.py=p.y;p.previousX=p.x;p.previousY=p.y;p.vx=side*(4+speed*.55);p.vy=side?5+speed*.35:9+speed*.45;}this.boundsDirty=true;return wet.length;
 }
 impulse(x,y,{radius,spread,lift}){
  let splashed=0;
  const cx=Math.floor(x),cy=Math.floor(y);
  for(const p of this.particles){
   const dx=p.x-x,dy=p.y-y,d=Math.hypot(dx,dy);
   if(d>=radius)continue;
   const samples=Math.ceil(d/.35);
   let blocked=false;
   for(let i=1;i<samples;i++){
    const tx=Math.floor(x+dx*i/samples),ty=Math.floor(y+dy*i/samples);
    if((tx!==cx||ty!==cy)&&this.isSolid(tx,ty)){blocked=true;break;}
   }
   if(blocked)continue;
   const energy=(1-d/radius)**.65*(p.kind===1?.68:1);
   const length=Math.max(.12,d);
   p.vx+=energy*spread*dx/length;
   p.vy+=energy*(lift+spread*.3*dy/length);
   if(p.kind!==1)splashed++;
  }
  return splashed;
 }
 step(dt){if(!this.particles.length)return;const substeps=Math.max(1,Math.ceil(dt/(1/120))),h=this.h,h2=h*h,gw=this.gridWidth,points=this.particles,xs=this.positionX,ys=this.positionY,order=this.particleOrder,ids=this.neighborIds,normalX=this.neighborX,normalY=this.neighborY,weights=this.neighborWeight;let starts=this.cellStarts;
  for(let sub=0;sub<substeps;sub++){const ds=dt/substeps,waterDamp=Math.exp(-.02*ds),lavaDamp=Math.exp(-2.8*ds);
   // XSPH-like momentum exchange makes lava more viscous without deleting mass.
   if(this.particles.length){this.hash();starts=this.cellStarts;for(let i=0;i<points.length;i++){const p=points[i];for(let cy=-1;cy<=1;cy++){const row=(p.gy+cy)*gw;for(let n=starts[row+p.gx-1],end=starts[row+p.gx+2];n<end;n++){const j=order[n],q=points[j];if(j<=i||q.kind!==p.kind)continue;const dx=q.x-p.x,dy=q.y-p.y,d2=dx*dx+dy*dy;if(d2<=.000001||d2>=h2)continue;const d=Math.sqrt(d2),k=Math.min(.22,ds*(p.kind===1?32:.3)*(1-d/h)),vx=(q.vx-p.vx)*k,vy=(q.vy-p.vy)*k;p.vx+=vx;p.vy+=vy;q.vx-=vx;q.vy-=vy;}}}}
   for(const p of this.particles){p.px=p.x;p.py=p.y;p.hit=false;p.vy-=20*ds;const damp=(p.kind===1?lavaDamp:waterDamp),limit=p.pistonImpulse?100:25;p.vx=Math.max(-limit,Math.min(limit,p.vx*damp));p.vy=Math.max(-limit,Math.min(limit,p.vy*damp));p.x+=p.vx*ds;p.y+=p.vy*ds;this.collide(p);}
   // Numerical relaxation owns contiguous Float64 positions. Public particle
   // objects are synchronized at the collision boundary, preserving callers and
   // the original sequential solver while avoiding object reads per neighbor.
   for(let i=0;i<points.length;i++){xs[i]=points[i].x;ys[i]=points[i].y;}
   for(let iteration=0;iteration<2;iteration++){
    this.hash();starts=this.cellStarts;
    for(let i=0;i<points.length;i++){
     const px=xs[i],py=ys[i],kind=points[i].kind,gx=Math.floor(px/h)+1,gy=Math.floor(py/h)+1;
     let density=0,near=0,count=0;
     const left=Math.max(0,gx-1),right=Math.min(gw,gx+2);
     for(let cy=-1;cy<=1;cy++){
      const row=(gy+cy)*gw;if(row<0||row+right>=starts.length||left>=right)continue;
      for(let n=starts[row+left],end=starts[row+right];n<end;n++){
       const j=order[n];if(j===i)continue;
       const dx=xs[j]-px,dy=ys[j]-py,d2=dx*dx+dy*dy;
       if(d2<=.00000001||d2>=h2)continue;
       const d=Math.sqrt(d2),w=1-d/h;density+=w*w;near+=w*w*w;
       ids[count]=j;normalX[count]=dx/d;normalY[count]=dy/d;weights[count++]=w;
      }
     }
     const pressure=Math.max(kind===1?-8:-4,1100*(density-1.7)),nearPressure=(kind===1?180:100)*near;
     let sx=0,sy=0;
     for(let n=0;n<count;n++){
      const j=ids[n],nx=normalX[n],ny=normalY[n],w=weights[n],delta=Math.max(-.012,Math.min(.022,ds*ds*(pressure*w+nearPressure*w*w)*.5));
      xs[j]+=nx*delta;ys[j]+=ny*delta;sx-=nx*delta;sy-=ny*delta;
     }
     xs[i]+=sx;ys[i]+=sy;
    }
    for(let i=0;i<points.length;i++){const p=points[i];p.x=xs[i];p.y=ys[i];this.collide(p);xs[i]=p.x;ys[i]=p.y;}
   }
   for(const p of this.particles){p.vx=(p.x-p.px)/ds;p.vy=(p.y-p.py)/ds;if(p.hit)p.vx*=p.kind===1?.96:1;if(p.pistonImpulse&&Math.max(Math.abs(p.vx),Math.abs(p.vy))<=25)delete p.pistonImpulse;if(!Number.isFinite(p.x+p.y+p.vx+p.vy))throw Error('流体状态无效');}
  }this.boundsDirty=true;
 }
}
