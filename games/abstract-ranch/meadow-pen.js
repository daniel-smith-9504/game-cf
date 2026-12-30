(function () {
  "use strict";
  const entrance = window.RanchPlots[0].points;
  const passageEnds = [].concat(...window.RanchPassages.map(passage => passage.ends));
  const TAU = Math.PI * 2;

  function bounds(points) {
    const xs = points.map(p => p[0]), ys = points.map(p => p[1]);
    return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  }

  function inside([x,y], points) {
    let odd = false;
    for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
      const [ax,ay] = points[i], [bx,by] = points[j];
      if ((ay > y) !== (by > y) && x < ax + (bx - ax) * (y - ay) / (by - ay)) odd = !odd;
    }
    return odd;
  }

  function distance(p, a, b) {
    const dx = b[0]-a[0], dy = b[1]-a[1];
    const t = Math.max(0, Math.min(1, ((p[0]-a[0])*dx + (p[1]-a[1])*dy) / (dx*dx+dy*dy || 1)));
    return Math.hypot(p[0]-a[0]-t*dx, p[1]-a[1]-t*dy);
  }

  function side(a,b,p) { return (b[0]-a[0])*(p[1]-a[1]) - (b[1]-a[1])*(p[0]-a[0]); }
  function clearPath(a,b,margin,points = entrance) {
    if (!inside(a,points) || !inside(b,points)) return false;
    return points.every((c,i) => {
      const d = points[(i+1)%points.length];
      if (side(a,b,c)*side(a,b,d)<0 && side(c,d,a)*side(c,d,b)<0) return false;
      return Math.min(distance(a,c,d),distance(b,c,d),distance(c,a,b),distance(d,a,b)) >= margin;
    });
  }

  // Fence rails and walking limits share the same plot vertices.
  const sprites = {
    plank: [20,210,480,138], bark: [523,185,485,170], gate: [1049,129,449,292],
    post: [143,535,248,422], stake: [634,531,238,424], rope: [1025,680,499,126]
  };

  function fenceLayer(atlas, front, plot, index) {
    const pts = plot.points;
    const [left,top,right,bottom] = bounds(pts);
    const canvas = document.createElement("canvas");
    canvas.width = right-left+40;
    canvas.height = bottom-top+72;
    canvas.className = "pen-fence " + (front ? "pen-front" : "pen-back");
    Object.assign(canvas.style,{left:(left-20)+"px",top:(top-58)+"px",width:canvas.width+"px",height:canvas.height+"px"});
    canvas.setAttribute("aria-hidden","true");
    const ctx = canvas.getContext("2d");
    ctx.translate(20-left,58-top);
    ctx.imageSmoothingQuality = "high";
    const cord = index === 2 || index === 3;
    const height = [37,29,27,29,32][index];
    const posts = new Map();
    function rememberPost(x,y,seed,gate) {
      const id = x.toFixed(2)+","+y.toFixed(2);
      const old = posts.get(id);
      if (!old || gate) posts.set(id,{x,y,seed,gate});
    }
    function rail(asset,x,y,xx,yy,lift,thickness,mirror) {
      if (xx < x) { [x,xx]=[xx,x]; [y,yy]=[yy,y]; }
      const length = Math.hypot(xx-x,yy-y);
      ctx.save();
      ctx.translate((x+xx)/2,(y+yy)/2-lift);
      ctx.rotate(Math.atan2(yy-y,xx-x));
      if (mirror) ctx.scale(-1,1);
      ctx.drawImage(atlas,...sprites[asset],-length/2-1,-thickness/2,length+2,thickness);
      ctx.restore();
    }
    pts.forEach(([ax,ay],i) => {
      const [bx,by] = pts[(i+1)%pts.length];
      if ((bx<ax) !== front) return;
      const end = passageEnds.find(end => end.plot === index && end.edge === i);
      const segments = end ? [[0, end.opening[0]], [end.opening[1], 1]] : [[0, 1]];
      if (end) {
        for (const fraction of end.opening) {
          rememberPost(ax + (bx-ax)*fraction, ay + (by-ay)*fraction, i*37, true);
        }
      }
      for (const [from,to] of segments) {
        if (to <= from) continue;
        const spans = Math.max(1,Math.round(Math.hypot(bx-ax,by-ay)*(to-from)/(cord?89:76)));
        for(let k=0;k<spans;k++) {
          const t = from+(to-from)*k/spans, next = from+(to-from)*(k+1)/spans;
          const x=ax+(bx-ax)*t, y=ay+(by-ay)*t;
          const xx=ax+(bx-ax)*next, yy=ay+(by-ay)*next;
          const gate=!end && i===plot.gate && k===Math.floor(spans/2);
          if(gate) {
            const forward=xx>=x;
            const dx=Math.abs(xx-x), dy=forward?yy-y:y-yy;
            ctx.save();
            ctx.translate(forward?x:xx,forward?y:yy);
            if (plot.openGate) {
              // Foreshorten the door as it swings away from the entrance trail.
              ctx.transform(-1,0.68,0,1,0,0);
              ctx.drawImage(atlas,...sprites.gate,-2,-height-2,dx*0.31,height+1);
            } else {
              ctx.transform(1,dy/Math.max(1,dx),0,1,0,0);
              ctx.drawImage(atlas,...sprites.gate,-2,-height-2,dx+4,height+1);
            }
            ctx.restore();
          } else if(cord) {
            rail("rope",x,y,xx,yy,height*.56,11,false);
          } else {
            rail("plank",x,y,xx,yy,height*.29,8.5,index%2===1);
            rail("bark",x,y,xx,yy,height*.74,10.5,(k+i)%2===1);
          }
          rememberPost(x,y,i*37+k,gate);
          rememberPost(xx,yy,i*37+k+1,gate);
        }
      }
    });
    for(const {x,y,seed,gate} of Array.from(posts.values()).sort((a,b)=>a.y-b.y)) {
      const h=height+3+Math.sin(seed)*2+(gate?4:0);
      const sprite=cord&&!gate?sprites.stake:sprites.post;
      const w=h*sprite[2]/sprite[3];
      ctx.save();
      ctx.translate(x,y+2);
      if(seed%2) ctx.scale(-1,1);
      ctx.drawImage(atlas,...sprite,-w/2,-h,w,h);
      ctx.restore();
    }
    return canvas;
  }

  class MeadowPen {
    constructor(actors, random = Math.random, points = entrance) {
      this.points = points;
      this.limits = bounds(points);
      this.actors = actors;
      this.random = random;
      this.pairs = new Set();
      this.lastTime = null;
      this.walkers = [];
      for (const [key, actor] of actors) this.add(key, actor);
    }

    add(key, actor) {
      this.walkers.push({
        key, actor, x: actor.x, y: actor.y, wait: 0.35 + this.random() * 1.6,
        speed: 19 + this.random() * 18, stride: this.random() * TAU, goal: null
      });
    }

    target(walker) {
      const [left,top,right,bottom] = this.limits;
      const start = [walker.x,walker.y];
      const margin = walker.actor.size * 0.16;
      for (let n=0; n<48; n++) {
        const candidate = [left+(right-left)*this.random(), top+(bottom-top)*this.random()];
        if (clearPath(start,candidate,margin,this.points)) return candidate;
      }
      return start;
    }

    update(now, held, reduced) {
      const dt = this.lastTime === null ? 0 : Math.min(0.08, Math.max(0, now - this.lastTime) / 1000);
      this.lastTime = now;
      for (const w of this.walkers) {
        let tilt = 0;
        if (!held(w.key) && w.wait <= 0) {
          if (!w.goal) w.goal = this.target(w);
          const dx = w.goal[0] - w.x, dy = w.goal[1] - w.y;
          const distance = Math.hypot(dx, dy);
          const pace = w.actor.walkMultiplier || 1;
          const t = Math.min(1, w.speed * pace * dt / Math.max(distance, 0.001));
          w.x += dx * t;
          w.y += dy * t;
          w.stride += dt * 8.2 * pace;
          if (!reduced) tilt = Math.sin(w.stride) * 4.6;
          if (t === 1) {
            w.goal = null;
            w.wait = 0.55 + this.random() * 1.8;
          }
        } else if (!held(w.key)) w.wait -= dt * (w.actor.walkMultiplier || 1);
        const pet = w.actor;
        pet.x = w.x;
        pet.y = w.y;
        pet.el.style.left = w.x.toFixed(2) + "px";
        pet.el.style.top = w.y.toFixed(2) + "px";
        pet.el.style.zIndex = Math.round(w.y);
        pet.el.style.setProperty("--walk-tilt", tilt.toFixed(2) + "deg");
      }
      return this.contacts();
    }

    contacts() {
      const neighbors = this.walkers.map(() => []);
      const entered = new Set();
      for (let i = 0; i < this.walkers.length; i++) {
        for (let j = i + 1; j < this.walkers.length; j++) {
          const a = this.walkers[i], b = this.walkers[j], pair = i + "," + j;
          const radius = (a.actor.size + b.actor.size) * 0.19;
          const distance = Math.hypot(a.x - b.x, (a.y - b.y) * 1.72);
          if (distance > radius + (this.pairs.has(pair) ? 11 : 0)) {
            this.pairs.delete(pair);
            continue;
          }
          if (!this.pairs.has(pair)) { this.pairs.add(pair); entered.add(i); }
          neighbors[i].push(j);
          neighbors[j].push(i);
        }
      }
      const groups = [], seen = new Set();
      for (const start of entered) {
        if (seen.has(start)) continue;
        const group = [], stack = [start];
        while (stack.length) {
          const i = stack.pop();
          if (seen.has(i)) continue;
          seen.add(i);
          group.push(this.walkers[i].key);
          stack.push(...neighbors[i]);
        }
        groups.push(group);
      }
      return groups;
    }
  }
  window.MeadowPen = MeadowPen;
  window.MeadowPen.fenceLayer = fenceLayer;
  window.MeadowPen.clearPath = clearPath;
}());
