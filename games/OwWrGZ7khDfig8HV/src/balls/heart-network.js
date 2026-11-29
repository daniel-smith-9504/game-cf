(function initializeHeartNetwork(root, factory) {
  const api = factory(typeof module === "object" && module.exports
    ? { ...require("../core/arena-geometry.js"), ...require("../core/contact-model.js") } : root.BallBattle);
  if (typeof module === "object" && module.exports) module.exports = api;
  root.BallBattle = Object.assign(root.BallBattle || {}, api);
})(globalThis, function createHeartNetworkApi({ resolveArenaGeometry, firstSegmentCircleContact }) {
  const TAU = Math.PI * 2, EPS = 1e-8;
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  function measure(points) {
    const distances = [0];
    for (let i = 1; i < points.length; i++) distances.push(distances[i - 1] + Math.hypot(points[i].x-points[i-1].x, points[i].y-points[i-1].y));
    return { points, distances, length: distances.at(-1) };
  }
  function sample(path, distance) {
    const d = clamp(distance, 0, path.length);
    let i = 1;
    while (i < path.points.length - 1 && path.distances[i] < d) i++;
    const a = path.points[i-1], b = path.points[i];
    const t = (d-path.distances[i-1]) / (path.distances[i]-path.distances[i-1] || 1);
    return { x:a.x+(b.x-a.x)*t, y:a.y+(b.y-a.y)*t };
  }
  function slice(path, from, to) {
    const reverse = to < from, lo = Math.min(from,to), hi = Math.max(from,to);
    const points = [sample(path,lo)];
    for (let i=1;i<path.points.length-1;i++) if(path.distances[i]>lo+EPS&&path.distances[i]<hi-EPS)points.push(path.points[i]);
    points.push(sample(path,hi));
    return reverse ? points.reverse() : points;
  }
  function nearest(path, x, y) {
    let best = { distance:Infinity };
    for(let i=1;i<path.points.length;i++) {
      const a=path.points[i-1],b=path.points[i],dx=b.x-a.x,dy=b.y-a.y;
      const t=clamp(((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy||1));
      const px=a.x+dx*t,py=a.y+dy*t,distance=Math.hypot(x-px,y-py);
      if(distance<best.distance)best={x:px,y:py,distance,along:path.distances[i-1]+Math.hypot(dx,dy)*t};
    }
    return best;
  }
  function createHeartNetwork(arenaValue, random = Math.random) {
    const arena=resolveArenaGeometry(arenaValue),center={x:arena.centerX,y:arena.centerY};
    const nodes=[center],edges=[],roots=[],rings=[[],[],[]],count=24;
    function edge(a,b,width) {
      const start=nodes[a],end=nodes[b],dx=end.x-start.x,dy=end.y-start.y,length=Math.hypot(dx,dy);
      const nx=-dy/(length||1),ny=dx/(length||1),bend=(random()-.5)*length*.65;
      const c1={x:start.x+dx*.3+nx*bend,y:start.y+dy*.3+ny*bend};
      const c2={x:start.x+dx*.7-nx*bend*.8,y:start.y+dy*.7-ny*bend*.8};
      const points=[];
      for(let i=0;i<=12;i++) {
        const t=i/12,u=1-t;
        points.push({x:u*u*u*start.x+3*u*u*t*c1.x+3*u*t*t*c2.x+t*t*t*end.x,
          y:u*u*u*start.y+3*u*u*t*c1.y+3*u*t*t*c2.y+t*t*t*end.y});
      }
      const value={...measure(points),a,b,width,id:edges.length};edges.push(value);return value;
    }
    for(let i=0;i<count;i++) {
      const angle=TAU*(i+(random()-.5)*.4)/count;
      const dx=Math.cos(angle),dy=Math.sin(angle),far=Math.hypot(arena.width,arena.height)*2;
      const boundary=arena.traceSegment(center.x,center.y,center.x+dx*far,center.y+dy*far,0);
      const reach=Math.hypot(boundary.x-center.x,boundary.y-center.y)+15;
      let previous=0;const parts=[];
      for(let ring=0;ring<3;ring++) {
        const fraction=ring===2?1:[.36,.68][ring]+(random()-.5)*.17;
        const twist=ring===2?0:(random()-.5)*.36;
        const node={x:center.x+Math.cos(angle+twist)*reach*fraction,y:center.y+Math.sin(angle+twist)*reach*fraction};
        const index=nodes.push(node)-1;rings[ring].push(index);
        parts.push(edge(previous,index,Math.max(2,9-ring*2+random())));previous=index;
      }
      roots.push({...measure(parts.flatMap((part,j)=>j?part.points.slice(1):part.points)),width:parts[0].width,
        edges:parts.map(p=>p.id),id:i});
    }
    // Anastomoses make a connected vascular mesh instead of unrelated radial rails.
    for(let ring=0;ring<2;ring++)for(let i=0;i<count;i++) {
      if(i%3===ring)continue;
      edge(rings[ring][i],rings[(i%4===0)?1-ring:ring][(i+1)%count],2+random()*2);
    }
    const adjacency=nodes.map(()=>[]);
    for(const e of edges){adjacency[e.a].push(e);adjacency[e.b].push(e);}
    const area=arena.shape==="circle"?Math.PI*(arena.width/2)**2:arena.width*arena.height;
    return {arena,center,nodes,edges,roots,adjacency,coreRadius:Math.min(Math.sqrt(area*.1/Math.PI),Math.min(arena.width,arena.height)*.3)};
  }
  function locate(network,point) {
    let best=null;
    for(const edge of network.edges) {
      const value=nearest(edge,point.x,point.y);
      if(!best||value.distance<best.distance)best={...value,edge};
    }
    return best;
  }
  function routeHeartBlood(network,from,to) {
    const start=locate(network,from),goal=locate(network,to),cost=network.nodes.map(()=>Infinity),previous=[],visited=new Set();
    cost[start.edge.a]=start.along;cost[start.edge.b]=start.edge.length-start.along;
    for(let step=0;step<network.nodes.length;step++) {
      let node=-1;
      for(let i=0;i<cost.length;i++)if(!visited.has(i)&&(node<0||cost[i]<cost[node]))node=i;
      if(node<0||!Number.isFinite(cost[node]))break;
      visited.add(node);
      for(const e of network.adjacency[node]) {
        const other=e.a===node?e.b:e.a,next=cost[node]+e.length;
        if(next<cost[other]){cost[other]=next;previous[other]={node,edge:e};}
      }
    }
    const end=cost[goal.edge.a]+goal.along<=cost[goal.edge.b]+goal.edge.length-goal.along?goal.edge.a:goal.edge.b;
    if(start.edge===goal.edge&&Math.abs(start.along-goal.along)<=cost[end]+(end===goal.edge.a?goal.along:goal.edge.length-goal.along))
      return measure(slice(start.edge,start.along,goal.along));
    const steps=[];let node=end;
    while(previous[node]){const p=previous[node];steps.unshift({edge:p.edge,from:p.node,to:node});node=p.node;}
    const points=slice(start.edge,start.along,node===start.edge.a?0:start.edge.length);
    for(const step of steps)points.push(...slice(step.edge,step.from===step.edge.a?0:step.edge.length,step.to===step.edge.b?step.edge.length:0).slice(1));
    points.push(...slice(goal.edge,end===goal.edge.a?0:goal.edge.length,goal.along).slice(1));
    return measure(points);
  }
  function sweptHeartVesselContact(path,target,width,limit=path.length) {
    const sx=Number.isFinite(target.prevX)?target.prevX:target.x,sy=Number.isFinite(target.prevY)?target.prevY:target.y;
    const mx=target.x-sx,my=target.y-sy,r=target.radius+width/2;let best=null;
    for(let i=1;i<path.points.length&&path.distances[i-1]<limit;i++) {
      const a=path.points[i-1],b=path.distances[i]>limit?sample(path,limit):path.points[i];
      const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);if(len<EPS)continue;
      const ux=dx/len,uy=dy/len,nx=-uy,ny=ux;
      const x=(sx-a.x)*ux+(sy-a.y)*uy,y=(sx-a.x)*nx+(sy-a.y)*ny;
      const vx=mx*ux+my*uy,vy=mx*nx+my*ny;
      const candidates=[firstSegmentCircleContact(sx,sy,target.x,target.y,a.x,a.y,r),firstSegmentCircleContact(sx,sy,target.x,target.y,b.x,b.y,r)];
      if(Math.hypot(x-clamp(x,0,len),y)<=r)candidates.push(0);
      if(Math.abs(vy)>EPS)for(const side of [-r,r]){const t=(side-y)/vy;if(t>=0&&t<=1&&x+vx*t>=0&&x+vx*t<=len)candidates.push(t);}
      for(const t of candidates)if(t!==null&&(!best||t<best.t)) {
        const px=sx+mx*t,py=sy+my*t,along=clamp((px-a.x)*ux+(py-a.y)*uy,0,len);
        const cx=a.x+ux*along,cy=a.y+uy*along,d=Math.hypot(px-cx,py-cy);
        const sign=y<0?-1:1;
        best={t,x:px,y:py,normalX:d>EPS?(px-cx)/d:nx*sign,normalY:d>EPS?(py-cy)/d:ny*sign,penetration:Math.max(0,r-d)};
      }
    }
    return best;
  }
  return {createHeartNetwork,routeHeartBlood,heartPathSample:sample,heartPathSlice:slice,
    heartPathNearest:nearest,heartPathMeasure:measure,sweptHeartVesselContact};
});
