(function initializeHeartTissue(root, factory) {
  const api = factory(typeof module === "object" && module.exports
    ? require("../core/sprite-cache.js") : root.BallBattle);
  if (typeof module === "object" && module.exports) module.exports = api;
  root.BallBattle = Object.assign(root.BallBattle || {}, api);
})(globalThis, function createHeartTissueApi({ createSpriteCache }) {
  const SIZE = 576, GRID = 6;
  const clamp = x => Math.max(0, Math.min(1, x));
  const bell = (x, center, spread) => Math.exp(-(((x - center) / spread) ** 2));

  // A fast systolic pull, a smaller second contraction and a damped recoil.
  // Sampling a delayed pulse is deterministic even when rendering skips frames.
  function heartTissuePulse(time, gathering = false) {
    const cycle = gathering ? 0.185 : 0.91;
    const p = ((time % cycle) + cycle) % cycle / cycle;
    return bell(p, 0.16, 0.065) + 0.46 * bell(p, 0.35, 0.085) - 0.26 * bell(p, 0.57, 0.16);
  }
  function heartTissueMotion(x, y, network, time, gathering = false, lastBeat = -10) {
    const dx = x - network.center.x, dy = y - network.center.y;
    const size = Math.min(network.arena.width, network.arena.height);
    const distance = Math.hypot(dx, dy), radius = distance / size, angle = Math.atan2(dy, dx);
    const delayed = time - radius * (gathering ? 0.39 : 0.72);
    const force = heartTissuePulse(delayed, gathering);
    // A slower, angularly staggered contraction rolls through adjacent muscle
    // bundles. It continues pulling after the short cardiac impulse recoils.
    const knead = heartTissuePulse(delayed * .58 - (.21 + Math.sin(angle * 2.3) * .17), gathering);
    const drag = heartTissuePulse(delayed - (gathering ? .055 : .19), gathering);
    const sinceBeat = delayed - lastBeat;
    const hardBeat = sinceBeat >= 0 && sinceBeat < 0.9
      ? 1.5 * bell(sinceBeat, 0.12, 0.08) - 0.42 * bell(sinceBeat, 0.32, 0.12) : 0;
    const falloff = Math.exp(-radius * 2.1);
    const inward = (force * (gathering ? .16 : .085) + knead * .018 + hardBeat * .032) * size * falloff;
    const handedness = Math.sin(angle * 3 + radius * 9);
    const shear = (force * .55 + drag * .85 + knead * .45) * handedness * size * falloff * (gathering ? .075 : .045);
    const ux = dx / (distance || 1), uy = dy / (distance || 1);
    return { x: -ux * inward - uy * shear, y: -uy * inward + ux * shear,
      tension: force * falloff, delay: time - delayed,
      squeeze: Math.max(-.16, Math.min(.38, (force * .28 + knead * .16 + hardBeat * .06) * falloff * (gathering ? 1.5 : 1))),
      twist: (drag - force + knead * .5) * handedness * falloff * (gathering ? .25 : .18),
      shear: (drag - force * .6) * handedness * falloff * (gathering ? .3 : .22) };
  }
  function surface(context, width, height) {
    const document = context.canvas && context.canvas.ownerDocument;
    const canvas = document && typeof document.createElement === "function" ? document.createElement("canvas")
      : typeof OffscreenCanvas === "function" ? new OffscreenCanvas(width, height) : null;
    if (!canvas) return null;
    canvas.width = width; canvas.height = height; return canvas;
  }
  function noise(x, y, scale, seed) {
    const px = x / scale, py = y / scale, ix = Math.floor(px), iy = Math.floor(py);
    const hash = (a, b) => {
      let n = Math.imul(a + seed, 374761393) ^ Math.imul(b - seed, 668265263);
      n = Math.imul(n ^ (n >>> 13), 1274126177);
      return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
    };
    let tx = px - ix, ty = py - iy; tx *= tx * (3 - 2 * tx); ty *= ty * (3 - 2 * ty);
    return (hash(ix, iy) * (1 - tx) + hash(ix + 1, iy) * tx) * (1 - ty)
      + (hash(ix, iy + 1) * (1 - tx) + hash(ix + 1, iy + 1) * tx) * ty;
  }
  function paintTissue(ctx, width, height) {
    const count = width * height, relief = new Float32Array(count), pigment = new Float32Array(count);
    const lobes = new Float32Array(count), membrane = new Float32Array(count);
    const unit = Math.min(width, height);
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      const i = y * width + x, n0 = noise(x, y, unit * 0.16, 19), n1 = noise(x, y, unit * 0.065, 43);
      const n2 = noise(x, y, 9, 71), n3 = noise(x, y, 2.4, 91);
      const dx = x - width * 0.5 + (n0 - 0.5) * 26, dy = y - height * 0.5 + (n1 - 0.5) * 18;
      const r = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
      // Long, oblique muscle fascicles converge on the heart. No concentric
      // intestine folds or borrowed Millions texture are used here.
      const course = a * 16 + r * 0.019 + Math.sin(a * 3.4) * 1.3 + n0 * 3.8;
      const bundle = Math.pow(0.5 + 0.5 * Math.sin(course), 0.65);
      const fine = Math.sin(course * 8 + n1 * 4 + r * 0.027) * 0.6
        + Math.sin(course * 19 + n2 * 2) * 0.22;
      const sheath = clamp((n1 - 0.48) * 2.8) * (0.4 + bundle * 0.6);
      relief[i] = bundle * (11 + n0 * 7) + n1 * 4.5 + fine + n2 * 1.1 + n3 * 0.22;
      lobes[i] = bundle; pigment[i] = n0 * 0.4 + n2 * 0.6; membrane[i] = sheath;
    }
    const image = ctx.createImageData(width, height);
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      const i = y * width + x, sx = (relief[y*width+Math.max(0,x-1)]-relief[y*width+Math.min(width-1,x+1)]) * 1.15;
      const sy = (relief[Math.max(0,y-1)*width+x]-relief[Math.min(height-1,y+1)*width+x]) * 1.15;
      const n = Math.hypot(sx, sy, 1), diffuse = Math.max(0, (-sx*.37-sy*.48+.79)/n);
      const spec = Math.pow(Math.max(0, (-sx*.19-sy*.25+.95)/n), 32);
      const value = (0.37 + lobes[i] * 0.63) * (0.34 + diffuse * 0.66);
      const m = membrane[i], tint = pigment[i], wet = spec * (26 + m * 43);
      image.data[i*4] = Math.min(255, (128 + tint*44 + m*43)*value + wet);
      image.data[i*4+1] = Math.min(255, (28 + tint*17 + m*53)*value + wet*.84);
      image.data[i*4+2] = Math.min(255, (46 + tint*20 + m*45)*value + wet*.78);
      image.data[i*4+3] = 255;
    }
    ctx.putImageData(image, 0, 0);
    // Fine branching capillaries and thin collagen sheets are baked once.
    let seed = 0x592ee;
    const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
    ctx.lineCap = "round";
    for (let i = 0; i < 175; i++) {
      let x = random()*width, y = random()*height;
      let a = Math.atan2(y-height/2,x-width/2) + (random()-.5)*1.2;
      const length = 12 + random()*55;
      ctx.beginPath();ctx.moveTo(x,y);
      for(let j=0;j<8;j++) {
        a += (random()-.5)*.45;x+=Math.cos(a)*length/8;y+=Math.sin(a)*length/8;ctx.lineTo(x,y);
      }
      ctx.strokeStyle=i%5?"rgba(55,7,29,0.42)":"rgba(237,176,161,0.26)";
      ctx.lineWidth=i%5 ? .55+random()*.7 : .4;ctx.stroke();
    }
  }
  function paintHeartMuscle(ctx, size) {
    const count=size*size,relief=new Float32Array(count),pigment=new Float32Array(count);
    const fascia=new Float32Array(count),volume=new Float32Array(count);
    const dome=(x,y,cx,cy,rx,ry)=>Math.sqrt(Math.max(0,1-((x-cx)/rx)**2-((y-cy)/ry)**2));
    for(let y=0;y<size;y++)for(let x=0;x<size;x++) {
      const i=y*size+x,u=(x/size-.5)*2.5,v=(y/size-.5)*2.5;
      const coarse=noise(x,y,size*.18,123),grain=noise(x,y,size*.035,151);
      const fine=noise(x,y,2,173);
      const left=dome(u,v,-.35,-.04,.64,.79),right=dome(u,v,.25,.16,.64,.91);
      const atrium=dome(u,v,-.31,-.62,.55,.31);
      const maximum=Math.max(left*.92,right,atrium*.68),blend=.18;
      // A smooth union is essential here: a raw max creates an abrupt normal
      // change where chambers meet, reading as a cut plastic panel in lighting.
      const muscle=maximum+blend*Math.log(Math.exp((left*.92-maximum)/blend)
        +Math.exp((right-maximum)/blend)+Math.exp((atrium*.68-maximum)/blend));
      const seamX=-.35+.71*clamp((v+.6)/1.65)**1.55;
      const seam=Math.exp(-(((u-seamX)/.065)**2))*clamp((v+.78)*6)*clamp((1.12-v)*7);
      // Oblique helical fascicles wrap the ventricles; the short outer fibres
      // cross them. Height-derived normals give each groove its own lighting.
      const flow=v*14+u*7+Math.sin(v*2.4-u*2)*2.3+coarse*5;
      const bundle=(.5+.5*Math.sin(flow))**.72;
      const fibre=Math.sin(flow*17+grain*4)*.55+Math.sin(flow*41+fine*5)*.22;
      const sheath=clamp((coarse-.48)*3.6)*(.45+grain*.55);
      relief[i]=size*(muscle*.14+bundle*.007+fibre*.0003+grain*.002-seam*.009)+(fine-.5)*.08;
      pigment[i]=grain;fascia[i]=sheath;volume[i]=muscle;
    }
    const image=ctx.createImageData(size,size);
    for(let y=0;y<size;y++)for(let x=0;x<size;x++) {
      const i=y*size+x,sx=(relief[y*size+Math.max(0,x-1)]-relief[y*size+Math.min(size-1,x+1)])*1.55;
      const sy=(relief[Math.max(0,y-1)*size+x]-relief[Math.min(size-1,y+1)*size+x])*1.55;
      const n=Math.hypot(sx,sy,1),diffuse=Math.max(0,(-sx*.38-sy*.46+.8)/n);
      const spec=Math.pow(Math.max(0,(-sx*.2-sy*.25+.947)/n),22);
      const light=(.33+diffuse*.67)*(.58+volume[i]*.42),m=fascia[i],p=pigment[i];
      const wet=spec*(15+m*52);
      image.data[i*4]=(151+p*37+m*38)*light+wet;
      image.data[i*4+1]=(33+p*24+m*63)*light+wet*.83;
      image.data[i*4+2]=(45+p*22+m*51)*light+wet*.76;
      image.data[i*4+3]=255;
    }
    ctx.putImageData(image,0,0);
    // Subsurface capillaries are part of the material, not detached line art.
    let seed=0x4184ee;
    const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    ctx.lineCap="round";
    for(let i=0;i<140;i++) {
      const x=random()*size,y=random()*size,length=(.015+random()*.075)*size;
      const angle=.45+Math.sin(y/size*6)*.8+(random()-.5)*.65;
      const dx=Math.cos(angle)*length,dy=Math.sin(angle)*length;
      ctx.beginPath();ctx.moveTo(x,y);ctx.bezierCurveTo(x+dx*.3,y+dy*.1,x+dx*.65,y+dy*.9,x+dx,y+dy);
      ctx.strokeStyle=i%6?"rgba(66,7,30,0.21)":"rgba(237,177,157,0.2)";
      ctx.lineWidth=size*(i%6 ? .001 : .0014);ctx.stroke();
    }
  }
  function createHeartMuscleMaterial() {
    let cache=null;
    return {
      get(ctx,body=false) {
        if(!cache)cache=createSpriteCache({maxEntries:2,maxPixels:512*512+160*160,
          createCanvas:()=>surface(ctx,1,1)});
        const size=body?160:512;
        const entry=cache.get("heart-myocardium",size,1,paint=>paintHeartMuscle(paint,size));
        return entry?entry.canvas:null;
      },
      dispose(){if(cache)cache.clear();cache=null;}
    };
  }
  function tissuePatches(ctx, texture, network) {
    const {width,height}=texture,{arena}=network,patches=[];
    const cellWidth=width/GRID,cellHeight=height/GRID,pad=28;
    for(let row=0;row<GRID;row++)for(let col=0;col<GRID;col++) {
      const left=Math.max(0,Math.floor(col*cellWidth-pad)),top=Math.max(0,Math.floor(row*cellHeight-pad));
      const right=Math.min(width,Math.ceil((col+1)*cellWidth+pad));
      const bottom=Math.min(height,Math.ceil((row+1)*cellHeight+pad));
      const canvas=surface(ctx,right-left,bottom-top),paint=canvas.getContext("2d");
      paint.drawImage(texture,left,top,canvas.width,canvas.height,0,0,canvas.width,canvas.height);
      paint.globalCompositeOperation="destination-in";
      for(const vertical of [false,true]) {
        const extent=vertical?canvas.height:canvas.width;
        const mask=paint.createLinearGradient(0,0,vertical?0:extent,vertical?extent:0);
        mask.addColorStop(0,"rgba(0,0,0,0)");mask.addColorStop(Math.min(.4,pad/extent),"#000");
        mask.addColorStop(Math.max(.6,1-pad/extent),"#000");mask.addColorStop(1,"rgba(0,0,0,0)");
        paint.fillStyle=mask;paint.fillRect(0,0,canvas.width,canvas.height);
      }
      const sx=(left+right)/2,sy=(top+bottom)/2;
      const point={x:arena.left+sx/width*arena.width,y:arena.top+sy/height*arena.height};
      patches.push({canvas,...point,sx,sy,anchor:vesselAnchor(point,network)});
    }
    return patches;
  }
  function vesselAnchor(point, network) {
    let distance=Infinity;
    for (const edge of network.edges) for(let i=1;i<edge.points.length;i++) {
      const a=edge.points[i-1],b=edge.points[i],dx=b.x-a.x,dy=b.y-a.y;
      const t=clamp(((point.x-a.x)*dx+(point.y-a.y)*dy)/(dx*dx+dy*dy||1));
      distance=Math.min(distance,Math.hypot(point.x-a.x-dx*t,point.y-a.y-dy*t)-edge.width/2);
    }
    // Only underlying muscle slides here: combat vessels are drawn separately
    // at their unchanged centerlines. A near-zero weight made entire bundles
    // motionless merely because their center happened to be under a vessel.
    return .5+.5*clamp(distance/12);
  }
  function createHeartTissueLayer() {
    let texture=null,frame=null,patches=null,cachedNetwork=null,lastTick=null;
    return {
      dispose(){texture=null;frame=null;patches=null;cachedNetwork=null;lastTick=null;},
      draw(ctx, network, time, gathering, lastBeat) {
        const {arena}=network;
        if(cachedNetwork!==network) {this.dispose();cachedNetwork=network;}
        if(!texture) {
          const ratio=arena.width/arena.height;
          const width=ratio>=1?SIZE:Math.max(1,Math.round(SIZE*ratio));
          const height=ratio>=1?Math.max(1,Math.round(SIZE/ratio)):SIZE;
          texture=surface(ctx,width,height); if(!texture)return false;
          const paint=texture.getContext("2d");
          if(!paint||typeof paint.createImageData!=="function"){texture=null;return false;}
          paintTissue(paint,width,height);frame=surface(ctx,width,height);
          patches=tissuePatches(ctx,texture,network);
        }
        const tick=Math.floor(time*45),key=`${tick}:${gathering}:${lastBeat}`;
        if(lastTick!==key) {
          const paint=frame.getContext("2d"),width=frame.width,height=frame.height;
          paint.drawImage(texture,0,0);
          // Pre-feathered muscle patches share a static deep layer underneath.
          // Local squeezing, twisting and translation use 36 cached sprites,
          // without per-frame pixel uploads or clipped texture triangles.
          for(const p of patches) {
            const motion=heartTissueMotion(p.x,p.y,network,tick/45,gathering,lastBeat);
            const x=p.sx+motion.x*p.anchor*width/arena.width,y=p.sy+motion.y*p.anchor*height/arena.height;
            const angle=Math.atan2(p.y-network.center.y,p.x-network.center.x);
            const squeeze=motion.squeeze*(.7+.3*p.anchor),radial=1-squeeze,tangent=1+squeeze*.72;
            const c=Math.cos(angle),s=Math.sin(angle);
            paint.save();paint.translate(x,y);paint.rotate(motion.twist);
            // Squash radially, bulge sideways, then shear the local fibres.
            // This is deliberately not one uniform scale for the whole field.
            paint.transform(c*c*radial+s*s*tangent,c*s*(radial-tangent),
              c*s*(radial-tangent),s*s*radial+c*c*tangent,0,0);
            paint.transform(1,0,motion.shear,1,0,0);
            paint.drawImage(p.canvas,-p.canvas.width/2,-p.canvas.height/2);
            paint.restore();
          }
          lastTick=key;
        }
        ctx.save();ctx.globalAlpha*=.72;
        ctx.drawImage(frame,arena.left,arena.top,arena.width,arena.height);ctx.restore();return true;
      }
    };
  }
  return { createHeartTissueLayer, createHeartMuscleMaterial, heartTissuePulse, heartTissueMotion };
});
