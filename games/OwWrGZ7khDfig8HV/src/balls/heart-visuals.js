(function initializeHeartVisuals(root, factory) {
  const api = factory(typeof module === "object" && module.exports
    ? { ...require("./heart-network.js"), ...require("./heart-tissue.js") } : root.BallBattle);
  if (typeof module === "object" && module.exports) module.exports = api;
  root.BallBattle = Object.assign(root.BallBattle || {}, api);
})(globalThis, function createHeartVisualsApi({ heartPathSlice, heartPathSample, createHeartTissueLayer,
  heartTissuePulse, heartTissueMotion, createHeartMuscleMaterial }) {
  const TAU = Math.PI * 2;
  const clamp = x => Math.max(0, Math.min(1, x));
  function stroke(ctx, points, width, color) {
    if (points.length < 2) return;
    ctx.beginPath(); ctx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i++) ctx.lineTo(points[i].x, points[i].y);
    ctx.lineWidth = width; ctx.strokeStyle = color; ctx.stroke();
  }
  function coronaryStroke(ctx, points, width, color) {
    ctx.beginPath(); ctx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length - 1; i++) {
      const p = points[i], next = points[i + 1];
      ctx.quadraticCurveTo(p.x, p.y, (p.x + next.x) / 2, (p.y + next.y) / 2);
    }
    const last = points.at(-1); ctx.lineTo(last.x, last.y);
    ctx.lineWidth = width; ctx.strokeStyle = color; ctx.stroke();
  }
  function heartOutline(ctx, left = 0, right = 0, atrium = 0) {
    const point=(x,y)=>{
      const p=organPoint({x,y},left,right);
      if(y<-.45){p.x*=1-atrium*.3;p.y+=atrium*.14;}
      return [p.x,p.y];
    };
    ctx.beginPath();ctx.moveTo(...point(-.19,-.67));
    ctx.bezierCurveTo(...point(-.92,-.95),...point(-1.09,-.2),...point(-.79,.28));
    ctx.bezierCurveTo(...point(-.6,.67),...point(-.12,.92),...point(.35,1.06));
    ctx.bezierCurveTo(...point(.58,1.12),...point(.96,.3),...point(.87,-.14));
    ctx.bezierCurveTo(...point(.84,-.63),...point(.44,-.9),...point(-.19,-.67));
    ctx.closePath();
  }
  function organPoint(p, left, right) {
    const seam=-.35+.71*clamp((p.y+.6)/1.65)**1.55;
    const w=clamp((p.x-seam+.4)/.8);
    const lx=p.x*(1-left*.7)+left*.5,rx=p.x*(1-right*.58)-right*.34;
    return {x:lx+(rx-lx)*w,y:p.y*(1+(left+right)*.05)};
  }
  function organCurve(points,left,right,steps=20) {
    const [a,b,c,d]=points;
    return Array.from({length:steps+1},(_,i)=>{
      const t=i/steps,u=1-t;
      return organPoint({x:u*u*u*a[0]+3*u*u*t*b[0]+3*u*t*t*c[0]+t*t*t*d[0],
        y:u*u*u*a[1]+3*u*u*t*b[1]+3*u*t*t*c[1]+t*t*t*d[1]},left,right);
    });
  }
  function drawOrganVessel(ctx,points,width,pale=false) {
    const skin=vesselSkin({points,width,id:3});
    for(let i=0;i<skin.length;i++)skin[i].radius*=1-i/(skin.length-1)*.64;
    stroke(ctx,points,width*1.8,"rgba(222,171,132,0.14)");
    skinOutline(ctx,skin,1.25);ctx.fillStyle="rgba(39,5,24,0.58)";ctx.fill();
    skinOutline(ctx,skin);ctx.fillStyle=pale?"#9c5256":"#6c263c";ctx.fill();
    const highlight=skin.map(p=>({...p,x:p.x-p.radius*.23,y:p.y-p.radius*.35,radius:p.radius*.22}));
    skinOutline(ctx,highlight);ctx.fillStyle=pale?"rgba(239,168,143,0.36)":"rgba(185,112,119,0.3)";ctx.fill();
  }
  function drawOrganArteries(ctx,texture,atrium) {
    for(const [sx,sy,ex,ey,width,color,bend] of [
      [-.42,-.5,-.53,-.94,.25,"#935652",-.09],
      [-.05,-.53,-.12,-1.04,.31,"#ab5b59",.11],
      [.37,-.43,.62,-.82,.28,"#776275",.15]
    ]) {
      const points=organCurve([[sx,sy],[sx+bend,-.78],[ex-bend*.3,ey+.12],[ex,ey]],0,0,18);
      for(let i=0;i<points.length;i++){points[i].x+=atrium*(i/points.length-.5);points[i].y+=atrium*.2;}
      const skin=vesselSkin({points,width,id:1});
      for(let i=0;i<skin.length;i++)skin[i].radius*=1.1-i/skin.length*.26;
      skinOutline(ctx,skin,1.12);ctx.fillStyle="#3d1625";ctx.fill();
      ctx.save();skinOutline(ctx,skin);ctx.clip();
      ctx.fillStyle=color;ctx.fillRect(-1.2,-1.25,2.4,1.3);
      if(texture){ctx.globalAlpha*=.48;ctx.drawImage(texture,ex-width*.8,ey-.18,width*1.8,.85);ctx.globalAlpha/=.48;}
      const shade=ctx.createLinearGradient(ex-width/2,0,ex+width/2,0);
      shade.addColorStop(0,"rgba(32,5,22,0.55)");shade.addColorStop(.4,"rgba(246,198,169,0.16)");
      shade.addColorStop(.7,"rgba(120,56,67,0)");shade.addColorStop(1,"rgba(24,4,19,0.62)");
      ctx.fillStyle=shade;ctx.fillRect(-1.2,-1.25,2.4,1.3);ctx.restore();
      const end=points.at(-1),r=skin.at(-1).radius;
      ctx.beginPath();ctx.ellipse(end.x,end.y,r*1.12,r*.56,-.2,0,TAU);ctx.fillStyle="#9a655f";ctx.fill();
      ctx.strokeStyle="rgba(231,179,148,0.42)";ctx.lineWidth=.011;ctx.stroke();
      ctx.beginPath();ctx.ellipse(end.x+.006,end.y+.006,r*.75,r*.36,-.2,0,TAU);ctx.fillStyle="#270d1e";ctx.fill();
      ctx.beginPath();ctx.ellipse(end.x,end.y,r*.82,r*.4,-.2,Math.PI,TAU);
      ctx.strokeStyle="rgba(53,16,32,0.76)";ctx.lineWidth=.019;ctx.stroke();
    }
  }
  function drawVentricularMaterial(ctx,texture,left,right,body) {
    // Adjacent strips share source/destination endpoints, so independently
    // contracting chambers have one continuous material, without a cut seam.
    const rows=body?12:32,cols=4,scaleY=1+(left+right)*.05;
    for(let row=0;row<rows;row++)for(let col=0;col<cols;col++) {
      const u=col/cols*2.5-1.25,v=row/rows*2.5-1.25,h=2.5/rows;
      const a=organPoint({x:u,y:v+h/2},left,right),b=organPoint({x:u+2.5/cols,y:v+h/2},left,right);
      ctx.drawImage(texture,col/cols*texture.width,row/rows*texture.height,texture.width/cols,texture.height/rows,
        a.x-.001,v*scaleY-.001,b.x-a.x+.002,h*scaleY+.002);
    }
  }
  // Shared by the central organ and its small playable body, with per-owner
  // material caches; draw calls never modify combat or presentation time.
  function drawAnatomicalHeart(ctx, x, y, radius, time, { gathering = false, pulse = 0, alpha = 1, body = false, material = null } = {}) {
    const beat = heartTissuePulse(time, gathering);
    const following = heartTissuePulse(time - (gathering ? .037 : .06), gathering);
    const kick = Math.sin(clamp(pulse) * Math.PI) * 0.2;
    const left = beat * (body ? .09 : gathering ? .36 : .17);
    const right = following * (body ? .08 : gathering ? .4 : .18);
    const atrium = heartTissuePulse(time + .05, gathering) * (body ? .035 : gathering ? .16 : .065);
    const texture=material?material.get(ctx,body):null;
    ctx.save(); ctx.globalAlpha *= alpha; ctx.translate(x, y);
    ctx.rotate(-0.2 + (left - right) * .17);
    ctx.scale(radius * (1 + kick), radius * (1 + kick));
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    drawOrganArteries(ctx,texture,atrium);
    const muscle = ctx.createRadialGradient(-0.26, -0.35, 0.06, 0.16, 0.12, 1.18);
    muscle.addColorStop(0, "#ca7770"); muscle.addColorStop(0.29, "#a74450");
    muscle.addColorStop(0.67, "#721d35"); muscle.addColorStop(1, "#290c1e");
    heartOutline(ctx, left, right, atrium); ctx.fillStyle = muscle; ctx.fill();
    ctx.strokeStyle = "#4b1726"; ctx.lineWidth = 0.018; ctx.stroke();
    ctx.save(); heartOutline(ctx, left, right, atrium); ctx.clip();
    if(texture)drawVentricularMaterial(ctx,texture,left,right,body);
    const groove=organCurve([[-.34,-.65],[-.51,-.08],[-.03,.36],[.35,1.05]],left,right);
    stroke(ctx,groove,.065,"rgba(41,6,23,0.33)");
    stroke(ctx,groove,.023,"rgba(38,4,21,0.35)");
    const branches = [
      [[-.34,-.65],[-.48,-.13],[-.06,.42],[.34,.96]],
      [[-.38,-.14],[-.66,-.06],[-.65,.16],[-.88,.29]],
      [[-.15,.3],[.09,.18],[.49,.46],[.7,.38]],
      [[-.33,-.3],[-.04,-.53],[.29,-.4],[.65,-.45]],
      [[.09,-.47],[.3,-.26],[.49,-.01],[.71,.04]],
      [[.09,.62],[-.07,.52],[-.32,.76],[-.43,.7]]
    ];
    for (let i = 0; i < branches.length; i++) {
      const points=organCurve(branches[i],left,right);
      drawOrganVessel(ctx,points,i ? (body ? .032 : .022) : (body ? .055 : .038),i%2===0);
      for(let j=0;j<(body?1:3);j++) {
        const p=points[5+j*4],next=points[6+j*4],a=Math.atan2(next.y-p.y,next.x-p.x)+(j%2?-.8:.8);
        const length=.12+(j%2)*.1,dx=Math.cos(a)*length,dy=Math.sin(a)*length;
        const branch=organCurve([[p.x,p.y],[p.x+dx*.35,p.y+dy*.12],
          [p.x+dx*.6,p.y+dy*.85],[p.x+dx,p.y+dy]],0,0,9);
        drawOrganVessel(ctx,branch,.009+j*.002,i%2===0);
      }
    }
    // The pericardial sheen moves with the flesh; narrow streaks only catch
    // the tops of selected folds, leaving the deeper grooves matte and dark.
    for(let i=0;i<(body?3:12);i++) {
      const px=-.64+(i%3)*.38,py=-.47+Math.floor(i/3)*.32;
      const p=organPoint({x:px,y:py},left,right);
      ctx.save();ctx.translate(p.x,p.y);ctx.rotate(-.5+py*.8);ctx.scale(.10+(i%3)*.035,.025);
      const gloss=ctx.createRadialGradient(0,0,0,0,0,1);
      gloss.addColorStop(0,`rgba(255,231,199,${.12+Math.max(0,beat)*.13})`);
      gloss.addColorStop(1,"rgba(249,199,170,0)");
      ctx.fillStyle=gloss;ctx.beginPath();ctx.arc(0,0,1,0,TAU);ctx.fill();ctx.restore();
    }
    ctx.restore(); ctx.restore();
  }
  function createAnatomicalHeartVisual() {
    const material=createHeartMuscleMaterial();
    return {draw(ctx,x,y,radius,time,options={}){drawAnatomicalHeart(ctx,x,y,radius,time,{...options,material});},
      dispose(){material.dispose();}};
  }
  function drawHeartBlood({ entity }, ctx) {
    const tail = heartPathSlice(entity.path, Math.max(0, entity.distance - 19), entity.distance);
    ctx.save(); ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.globalCompositeOperation = "lighter";
    const bright = entity.charged;
    stroke(ctx, tail, bright ? 10 : 6, "rgba(255,75,73,0.055)");
    stroke(ctx, tail, bright ? 6 : 4, bright ? "rgba(255,210,176,0.18)" : "rgba(246,81,84,0.12)");
    // One continuous, tapered clot: overlapping round strokes would turn
    // additive blood into a row of bright LED dots.
    const length=Math.min(19,entity.distance),start=entity.distance-length,skin=[];
    for(let i=0;i<=12;i++) {
      const d=start+length*i/12,p=heartPathSample(entity.path,d);
      const a=heartPathSample(entity.path,Math.max(0,d-.4)),b=heartPathSample(entity.path,d+.4);
      const n=Math.hypot(b.x-a.x,b.y-a.y)||1;
      skin.push({...p,nx:-(b.y-a.y)/n,ny:(b.x-a.x)/n,radius:.2+Math.sin(i/12*Math.PI)*(bright?1.45:1.05)});
    }
    ctx.globalCompositeOperation="source-over";
    skinOutline(ctx,skin);ctx.fillStyle=bright?"#f0b19a":"#e85c65";ctx.fill();
    stroke(ctx,skin.slice(3,10).map(p=>({x:p.x-.3,y:p.y-.4})),bright ? .8 : .45,
      bright?"rgba(255,249,223,0.85)":"rgba(255,191,165,0.7)");
    ctx.restore();
  }
  // The upper membrane follows the same delayed contraction as the muscle
  // texture; the vessels themselves stay on their combat centerlines.
  function createHeartMembrane() {
    let seed = 0x48ea17;
    const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
    const folds = [];
    for (let i = 0; i < 26; i++) folds.push({ angle: i * TAU / 26 + random() * 0.15,
      length: 0.22 + random() * 0.24, bend: (random() - 0.5) * 0.25 });
    return folds;
  }
  function drawHeartMembrane(ctx, network, time, folds, gathering, lastBeat) {
    const { center, arena } = network, size = Math.min(arena.width, arena.height);
    ctx.save(); ctx.lineCap = "round";
    for (const fold of folds) {
      const c = Math.cos(fold.angle), s = Math.sin(fold.angle), points = [];
      let tension = 0;
      for (let j = 0; j <= 8; j++) {
        const t = j / 8, along = size * (0.18 + t * fold.length);
        const across = Math.sin(t * Math.PI) * fold.bend * size;
        const x = center.x + c * along - s * across, y = center.y + s * along + c * across;
        const motion = heartTissueMotion(x, y, network, time, gathering, lastBeat);
        points.push({ x: x + motion.x, y: y + motion.y });
        tension += Math.max(0, motion.tension) / 9;
      }
      coronaryStroke(ctx, points, size * .012, "rgba(24,4,19,0.12)");
      coronaryStroke(ctx, points, size * .005, `rgba(224,164,154,${.035 + tension * .06})`);
      coronaryStroke(ctx, points.slice(2, 6), .35 + tension * .18,
        `rgba(255,223,200,${.07 + tension * .16})`);
    }
    ctx.restore();
  }

  function vesselSkin(edge) {
    return edge.points.map((p, i, points) => {
      const a = points[Math.max(0, i - 1)], b = points[Math.min(points.length - 1, i + 1)];
      const length = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      return { ...p, nx: -(b.y - a.y) / length, ny: (b.x - a.x) / length,
        radius: edge.width * (.43 + .055 * Math.sin(i * .67 + edge.id * 1.9)) };
    });
  }
  function skinOutline(ctx, skin, scale = 1) {
    ctx.beginPath();
    for (let i = 0; i < skin.length; i++) {
      const p = skin[i], x = p.x + p.nx * p.radius * scale, y = p.y + p.ny * p.radius * scale;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    for (let i = skin.length - 1; i >= 0; i--) {
      const p = skin[i]; ctx.lineTo(p.x - p.nx * p.radius * scale, p.y - p.ny * p.radius * scale);
    }
    ctx.closePath();
  }
  function paintVessels(ctx, network, skins) {
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    // Concave collagen webs span real forks, embedding them in surrounding
    // tissue instead of covering intersections with circular pipe joints.
    for (let i = 1; i < network.nodes.length; i++) {
      const node = network.nodes[i], edges = network.adjacency[i];
      if (edges.length < 3) continue;
      const tips = edges.map(edge => {
        const p = heartPathSample(edge, edge.a === i ? Math.min(12, edge.length * .3)
          : edge.length - Math.min(12, edge.length * .3));
        return { ...p, angle: Math.atan2(p.y - node.y, p.x - node.x) };
      }).sort((a, b) => a.angle - b.angle);
      ctx.beginPath(); ctx.moveTo(tips[0].x, tips[0].y);
      for (let j = 1; j <= tips.length; j++) {
        const next = tips[j % tips.length];
        ctx.quadraticCurveTo(node.x, node.y, next.x, next.y);
      }
      ctx.closePath(); ctx.fillStyle = "rgba(206,145,140,0.12)"; ctx.fill();
      ctx.strokeStyle = "rgba(242,186,165,0.14)"; ctx.lineWidth = .55; ctx.stroke();
    }
    // Broad buried shadow, narrow muscular wall, then an off-center soft
    // reflection. All silhouette variations stay within the original width.
    for (const edge of network.edges) {
      stroke(ctx, edge.points, edge.width + 3.5, "rgba(22,3,17,0.24)");
      stroke(ctx, edge.points, edge.width + 1.3, "rgba(40,8,27,0.48)");
    }
    for (const edge of network.edges) {
      const skin = skins[edge.id];
      skinOutline(ctx, skin); ctx.fillStyle = "rgba(117,43,60,0.62)"; ctx.fill();
      for (const p of [skin[0], skin.at(-1)]) {
        ctx.beginPath();ctx.arc(p.x,p.y,p.radius,0,TAU);ctx.fill();
      }
      skinOutline(ctx, skin, .64); ctx.fillStyle = "rgba(164,83,86,0.26)"; ctx.fill();
      const glint = skin.map(p => ({ x: p.x - p.radius * .18 - .3, y: p.y - p.radius * .28 - .2 }));
      stroke(ctx, glint, edge.width * .22, "rgba(224,155,140,0.14)");
      for (let j = 1; j < skin.length - 1; j++) {
        const p = skin[j], r = p.radius;
        ctx.beginPath(); ctx.moveTo(p.x - p.nx * r * .72, p.y - p.ny * r * .72);
        ctx.quadraticCurveTo(p.x - .5, p.y - .6, p.x + p.nx * r * .72, p.y + p.ny * r * .72);
        ctx.strokeStyle = j % 3 ? "rgba(236,174,159,0.05)" : "rgba(47,9,29,0.11)";
        ctx.lineWidth = .35; ctx.stroke();
      }
    }
  }
  function createVesselLayer() {
    let cachedNetwork = null, canvas = null, skins = [];
    return {
      dispose() { cachedNetwork = null; canvas = null; skins = []; },
      draw(ctx, network) {
        const { arena } = network;
        if (cachedNetwork !== network) {
          this.dispose(); cachedNetwork = network; skins = network.edges.map(vesselSkin);
          const document = ctx.canvas && ctx.canvas.ownerDocument;
          const scale = Math.min(3, 1200 / Math.max(arena.width, arena.height));
          const width = Math.max(1, Math.round(arena.width * scale)), height = Math.max(1, Math.round(arena.height * scale));
          canvas = document && typeof document.createElement === "function" ? document.createElement("canvas")
            : typeof OffscreenCanvas === "function" ? new OffscreenCanvas(width, height) : null;
          if (canvas) {
            canvas.width = width; canvas.height = height;
            const paint = canvas.getContext("2d");
            paint.scale(width / arena.width, height / arena.height); paint.translate(-arena.left, -arena.top);
            paintVessels(paint, network, skins);
          }
        }
        if (canvas) ctx.drawImage(canvas, arena.left, arena.top, arena.width, arena.height);
        else paintVessels(ctx, network, skins);
      }
    };
  }
  function createHeartFieldVisual() {
    const membrane = createHeartMembrane(), tissue = createHeartTissueLayer(), vessels = createVesselLayer();
    const organ=createAnatomicalHeartVisual();
    return {
      dispose() { tissue.dispose(); vessels.dispose(); organ.dispose(); },
      draw({ entity }, ctx) {
        const { network } = entity, { arena, center, coreRadius } = network;
        const time = entity.elapsed, gathering = entity.phase === "gathering";
        ctx.save(); ctx.beginPath();
        if (arena.shape === "circle") ctx.arc(center.x, center.y, arena.width / 2, 0, TAU);
        else ctx.rect(arena.left, arena.top, arena.width, arena.height);
        ctx.clip();
        ctx.fillStyle = "rgba(48,10,27,0.6)"; ctx.fillRect(arena.left, arena.top, arena.width, arena.height);
        tissue.draw(ctx, network, time, gathering, entity.lastBeat);
        drawHeartMembrane(ctx, network, time, membrane, gathering, entity.lastBeat);
        const shade = ctx.createRadialGradient(center.x, center.y, coreRadius * 0.4, center.x, center.y, arena.width * 0.7);
        shade.addColorStop(0, "rgba(28,2,18,0.25)"); shade.addColorStop(.5, "rgba(34,4,22,0.02)");
        shade.addColorStop(1, "rgba(16,3,15,0.3)");
        ctx.fillStyle = shade; ctx.fillRect(arena.left, arena.top, arena.width, arena.height);
        ctx.lineCap = "round"; ctx.lineJoin = "round";
        vessels.draw(ctx, network);
        for (const batch of entity.glows) {
          const fade = batch.retiredAt == null ? 1 : clamp(1 - (time - batch.retiredAt) / 0.55);
          const progress = clamp((time - batch.startedAt) / 0.8);
          ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha *= fade;
          for (const id of batch.ids) {
            const path = network.roots[id], end = path.length * progress;
            const points = heartPathSlice(path, 0, end);
            stroke(ctx, points, path.width + 5, "rgba(255,160,137,0.045)");
            stroke(ctx, points, path.width * .85, "rgba(229,155,135,0.12)");
            stroke(ctx, points, path.width * .52, "rgba(252,212,184,0.25)");
            stroke(ctx, points, path.width * .18, "rgba(255,241,211,0.35)");
            if (progress < 1) {
              stroke(ctx, heartPathSlice(path, Math.max(0, end - 18), end), path.width * 0.43, "rgba(255,244,221,0.84)");
              const head = heartPathSample(path, end);
              ctx.fillStyle = "#fff1d7"; ctx.beginPath(); ctx.arc(head.x, head.y, path.width * 0.23, 0, TAU); ctx.fill();
            }
          }
          ctx.restore();
        }
        const pulse = clamp(1 - (time - entity.lastBeat) / 0.43);
        const bed = ctx.createRadialGradient(center.x, center.y, coreRadius * .55,
          center.x, center.y, coreRadius * 1.18);
        bed.addColorStop(0, "rgba(23,2,16,0.75)"); bed.addColorStop(.72, "rgba(30,3,20,0.3)");
        bed.addColorStop(1, "rgba(30,3,20,0)");
        ctx.fillStyle = bed; ctx.fillRect(center.x-coreRadius*1.2, center.y-coreRadius*1.2, coreRadius*2.4, coreRadius*2.4);
        organ.draw(ctx, center.x, center.y, coreRadius, time, { alpha: 0.92, pulse, gathering });
        ctx.restore();
      }
    };
  }
  return { drawAnatomicalHeart, createAnatomicalHeartVisual, drawHeartBlood, createHeartFieldVisual };
});
