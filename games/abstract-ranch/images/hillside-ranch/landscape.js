(function () {
  "use strict";
  const W = 1536, H = 1120;
  const clouds = [
    [190,90,420,235,84,35,203], [1075,95,384,185,864,28,175],
    [86,420,268,167,370,103,98], [625,272,708,335,528,27,264],
    [78,615,1383,331,1031,113,470]
  ];
  const plants = [
    [0,208,536,44],[2,299,550,38],[6,372,477,41],[1,635,574,39],
    [7,747,622,40],[4,908,604,31],[3,1131,520,46],[9,1413,488,49],
    [8,1086,734,43],[8,1441,754,48],[10,1494,822,38],[11,1301,992,48],
    [5,1037,1034,49],[0,758,1010,49],[7,458,1008,36],[3,175,977,38],
    [2,79,867,44],[5,397,716,46],[4,673,704,40],[0,696,923,44],[3,336,885,40]
  ];
  // Source rectangles for the prominent trees painted into the terrain plate.
  const canopies = [
    [75,176,224,146],[0,265,115,147],[0,489,145,194],[491,208,129,102],
    [839,221,140,101],[1149,162,78,85],[1385,143,144,107],[1468,339,68,108]
  ];
  function load(src) {
    return new Promise((resolve,reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error("Missing illustration: " + src));
      image.src = src;
    });
  }
  function place(node,x,y,w,h) {
    Object.assign(node.style,{position:"absolute",inset:"auto",pointerEvents:"none",
      left:(x/W*100)+"%",top:(y/H*100)+"%",width:(w/W*100)+"%",height:(h/H*100)+"%"});
    return node;
  }
  function tile(image,crop,w,h) {
    const c=document.createElement("canvas");
    c.width=Math.ceil(w*1.5); c.height=Math.ceil(h*1.5);
    const ctx=c.getContext("2d");
    ctx.imageSmoothingQuality="high";
    ctx.drawImage(image,...crop,0,0,c.width,c.height);
    return c;
  }
  // Warp a small canopy patch only. The sides, top edge and trunk stay pinned.
  // Cache seven possible poses; subsequent gusts just blit the selected pose.
  function canopyPose(img,x,y,w,h,level) {
    const c=document.createElement("canvas");
    c.width=w; c.height=h;
    const ctx=c.getContext("2d");
    for(let row=0; row<h; row+=4) {
      const rows=Math.min(4,h-row);
      const t=(row+rows/2)/h;
      const delta=level*Math.sin(t*Math.PI)*(1-t)*1.7;
      const edge=Math.floor(w/4);
      ctx.drawImage(img,x,y+row,edge,rows,0,row,edge+delta,rows);
      ctx.drawImage(img,x+edge,y+row,w-2*edge,rows,edge+delta,row,w-2*edge,rows);
      ctx.drawImage(img,x+w-edge,y+row,edge,rows,w-edge+delta,row,edge-delta,rows);
    }
    return c;
  }
  function paintPathSpurs(terrain) {
    const layer = document.createElement("canvas");
    layer.width = W;
    layer.height = H;
    const ctx = layer.getContext("2d");
    const sample = tile(terrain, [345, 500, 17, 10], 25, 15);
    const texture = ctx.createPattern(sample, "repeat");
    ctx.lineCap = "round";
    for (const passage of window.RanchPassages) {
      for (const points of passage.spurs) {
        ctx.beginPath();
        ctx.moveTo(...points[0]);
        for (let i = 1; i < points.length - 1; i++) {
          const [x, y] = points[i], [nextX, nextY] = points[i + 1];
          ctx.quadraticCurveTo(x, y, (x + nextX) / 2, (y + nextY) / 2);
        }
        ctx.lineTo(...points[points.length - 1]);
        ctx.strokeStyle = "#e6bd86";
        ctx.lineWidth = 26;
        ctx.filter = "blur(3px)";
        ctx.stroke();
        ctx.strokeStyle = texture;
        ctx.lineWidth = 19;
        ctx.filter = "blur(1.2px)";
        ctx.stroke();
        ctx.filter = "none";
      }
    }
    return layer;
  }

  async function mount(canvas, artRoot, landmarkPath) {
    const paths=["sky.png","sun.png","clouds.png","terrain-v2.webp","decor-atlas.png","fence-stickers.webp"];
    const [sky,sun,cloudAtlas,terrain,decor,fenceAtlas,landmarks] =
      await Promise.all(paths.map(p=>load(artRoot+p)).concat(load(landmarkPath)));
    const group=document.createElement("div");
    Object.assign(group.style,{position:"absolute",inset:"0",zIndex:"0",pointerEvents:"none",overflow:"hidden"});
    group.setAttribute("aria-hidden","true");
    const ctx=canvas.getContext("2d");
    ctx.drawImage(sky,0,0,W,H);
    ctx.drawImage(sun,340,84,856,856,1250,12,141,141);
    const parts=[];
    function attach(node,kind,x,y,w,h,extra={}) {
      place(node,x,y,w,h);
      group.appendChild(node);
      if(kind) {
        node.dataset.wind=kind;
        parts.push({node,kind,x,y,w,h,...extra});
      }
    }
    for(const [sx,sy,sw,sh,x,y,w] of clouds) {
      const h=w*sh/sw;
      attach(tile(cloudAtlas,[sx,sy,sw,sh],w,h),"cloud",x,y,w,h);
    }
    attach(terrain,null,0,96,W,1024);
    attach(paintPathSpurs(terrain),null,0,0,W,H);
    for(const [x,y,w,h] of canopies) {
      const c=document.createElement("canvas");
      c.width=w;c.height=h;
      attach(c,"tree",x,y+96,w,h,{sourceY:y,poses:new Map(),level:null});
    }
    for(const [id,x,y,w] of plants) {
      const cw=decor.width/4,ch=decor.height/3,h=w*ch/cw;
      const node=tile(decor,[(id%4)*cw,Math.floor(id/4)*ch,cw,ch],w,h);
      node.style.transformOrigin="50% 91%";
      attach(node,id===10?null:"plant",x-w/2,y-h,w,h,{strength:[5,6,5,8,9,10,7,4,8,3,0,2][id]});
    }
    attach(tile(landmarks,[538,94,468,384],79,65),null,323,376,79,65);
    attach(tile(landmarks,[1028,94,497,384],65,50),null,794,428,65,50);
    for(const front of [false,true]) {
      window.RanchPlots.forEach((plot,index)=>{
        const layer=window.MeadowPen.fenceLayer(fenceAtlas,front,plot,index);
        place(layer,parseFloat(layer.style.left),parseFloat(layer.style.top),layer.width,layer.height);
        // Front rails must cover the character feet, outside the scenery group.
        if(front) canvas.parentElement.appendChild(layer);
        else group.appendChild(layer);
      });
    }
    canvas.after(group);
    let last=-Infinity, staticPose=false;
    return function wind(now,view,reduced) {
      if(reduced && staticPose) return;
      if(!reduced && now-last<49) return;
      last=now;staticPose=reduced;
      const time=now/1000;
      for(const p of parts) {
        if(!reduced && view && (p.x+p.w+45<view.left || p.x-45>view.right ||
          p.y+p.h+8<view.top || p.y-8>view.bottom)) continue;
        const phase=p.x*.004+p.y*.0016;
        const gust=reduced?0:Math.sin(time*1.48-phase)*.65 + Math.sin(time*.79-phase*.48)*.35;
        if(p.kind==="tree") {
          const level=Math.round(gust*3);
          if(level===p.level) continue;
          p.level=level;
          if(!p.poses.has(level)) p.poses.set(level,canopyPose(terrain,p.x,p.sourceY,p.w,p.h,level));
          const dc=p.node.getContext("2d");
          dc.clearRect(0,0,p.w,p.h);
          dc.drawImage(p.poses.get(level),0,0);
        } else if(p.kind==="cloud") {
          const drift=reduced?0:Math.sin(time*.085+phase)*33+Math.sin(time*.16+phase)*5;
          p.node.style.transform="translateX("+(drift/p.w*100).toFixed(2)+"%)";
        } else p.node.style.transform="skewX("+(-gust*p.strength).toFixed(2)+"deg)";
      }
    };
  }
  window.RanchLandscape={mount};
}());
