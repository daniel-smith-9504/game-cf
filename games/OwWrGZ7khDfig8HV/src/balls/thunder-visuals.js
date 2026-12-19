(function initializeThunderVisuals(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.BallBattle = Object.assign(root.BallBattle || {}, api);
})(globalThis, function createThunderVisuals() {
  "use strict";
  const TAU = Math.PI * 2;
  const COLORS = ["#eafcff", "#a5eaff", "#449fff", "#3877ef"];

  function polygon(ctx, points, fill, stroke = "#243b50") {
    ctx.beginPath(); ctx.moveTo(points[0][0], points[0][1]);
    for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
    ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 0.65; ctx.stroke(); }
  }

  // Local x runs from the end of the handle to the head: total lengths 50 / 30.
  function drawThunderWeapon(ctx, weapon, charge = 0) {
    ctx.save(); ctx.translate(weapon.x, weapon.y); ctx.rotate(weapon.angle);
    if (weapon.weapon === "axe") {
      polygon(ctx, [[0,-1.8],[11,-2.6],[24,-1.6],[39,-3],[44,-2],
        [44,2],[29,2.1],[15,1.8],[2,2.5]], "#72503b");
      ctx.strokeStyle = "#b18b62"; ctx.lineWidth = .65;
      ctx.beginPath(); ctx.moveTo(3,0); ctx.bezierCurveTo(14,-2,24,2,40,-.8); ctx.stroke();
      ctx.strokeStyle = "#3d302c";
      for (let i=0; i<4; i++) { ctx.beginPath(); ctx.moveTo(9+i*3,-2); ctx.lineTo(11+i*3,2); ctx.stroke(); }
      // Broad crescent blade and the blunt hammer poll.
      polygon(ctx, [[35,-2],[36,-8],[32,-13],[37,-17],[45,-15],[50,-9],
        [49,-3],[45,2],[45,8],[37,8],[35,3]], "#9ab3c4");
      polygon(ctx, [[32,-13],[37,-17],[45,-15],[50,-9],[49,-3],[46,-6],[43,-12],[37,-14]], "#e4f3f7");
      polygon(ctx, [[37,3],[45,3],[45,8],[37,8]], "#657f96");
      ctx.strokeStyle = "#d3e6ec"; ctx.lineWidth = .8;
      ctx.beginPath(); ctx.moveTo(39,-10); ctx.lineTo(41,-3); ctx.lineTo(39,5); ctx.stroke();
    } else {
      polygon(ctx, [[0,-1.5],[24,-1.5],[24,1.5],[0,1.5]], "#745344");
      ctx.strokeStyle = "#c4a58b"; ctx.lineWidth = .7;
      for (let i=3;i<21;i+=3) { ctx.beginPath(); ctx.moveTo(i,-1.5); ctx.lineTo(i+1.8,1.5); ctx.stroke(); }
      polygon(ctx, [[20,-8],[28,-8],[30,-5.5],[30,5.5],[28,8],[20,8],[18,5.5],[18,-5.5]], "#a6bdcb");
      polygon(ctx, [[20,-8],[28,-8],[30,-5.5],[20,-5.5],[18,-3],[18,-5.5]], "#e3edf0");
      polygon(ctx, [[28,-5.5],[30,-5.5],[30,5.5],[28,8],[28,4]], "#6c879e");
      ctx.strokeStyle = "#d6e6e8"; ctx.lineWidth = .5;
      ctx.strokeRect(21,-4.8,5,9.6);
      ctx.beginPath(); ctx.ellipse(-2.5,0,3,2,0,0,TAU); ctx.strokeStyle="#8b7562"; ctx.stroke();
    }
    if (charge > 0) {
      const hx = weapon.weapon === "axe" ? 42 : 24;
      ctx.globalAlpha *= charge; ctx.strokeStyle = "#c4f8ff"; ctx.lineWidth = .9;
      ctx.beginPath(); ctx.moveTo(hx-5,-8); ctx.lineTo(hx+1,-3);
      ctx.lineTo(hx-2,1); ctx.lineTo(hx+4,7); ctx.stroke();
    }
    ctx.restore();
  }

  function thunderEdgeTrail({length}) {
    const samples=[];
    let stopped=false, clock=0, lastEmitted=0;
    function point(sample,fraction) {
      return {x:sample.x+Math.cos(sample.angle)*length*fraction,
        y:sample.y+Math.sin(sample.angle)*length*fraction};
    }
    return {kind:"thunder-weapon-trail",life:86400,drawLayer:"background",finished:false,samples,
      push(x,y,_radius,{angle}) {
        if(stopped)return;
        samples.push({x,y,angle,bornAt:clock});lastEmitted=clock;
        if(samples.length>256)samples.splice(0,samples.length-256);
      },
      end(){stopped=true;},
      update({effect},dt) {
        clock+=dt;
        while(samples.length && clock-samples[0].bornAt>=.4)samples.shift();
        if(!samples.length && (stopped||clock-lastEmitted>=.4)) {
          effect.finished=true;effect.visualActive=false;
        }
      },
      draw(_context,ctx) {
        ctx.save();const alpha=ctx.globalAlpha;
        for(let i=1;i<samples.length;i++) {
          const a=point(samples[i-1],1),b=point(samples[i],1),
            c=point(samples[i],.68),d=point(samples[i-1],.68);
          const fade=Math.pow(Math.max(0,1-(clock-samples[i].bornAt)/.4),2);
          ctx.globalAlpha=alpha*fade*.2;
          polygon(ctx,[[a.x,a.y],[b.x,b.y],[c.x,c.y],[d.x,d.y]],"#9bc9e5",null);
          ctx.globalAlpha=alpha*fade*.65;ctx.strokeStyle="#dcf8ff";ctx.lineWidth=.65;
          ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();
        }
        ctx.restore();
      }
    };
  }

  function feedThunderWeaponTrail(services, weapon, previous) {
    const length = weapon.weapon === "axe" ? 50 : 30;
    if (!weapon.trail || weapon.trail.finished) weapon.trail = services.createVisualEffect(thunderEdgeTrail,{length});
    const start = previous || weapon;
    const steps = Math.max(1, Math.ceil(Math.abs(weapon.angle-start.angle)/.18));
    for (let i=1; i<=steps; i++) {
      const t=i/steps, a=start.angle+(weapon.angle-start.angle)*t;
      weapon.trail.push(start.x+(weapon.x-start.x)*t,
        start.y+(weapon.y-start.y)*t, length, { angle:a });
    }
  }

  function drawBolt(ctx, points, alpha) {
    ctx.save(); ctx.globalAlpha *= alpha; ctx.lineJoin="round"; ctx.lineCap="round";
    ctx.beginPath(); points.forEach((p,i)=>i ? ctx.lineTo(p.x,p.y) : ctx.moveTo(p.x,p.y));
    ctx.strokeStyle="rgba(49,128,255,.2)"; ctx.lineWidth=5; ctx.stroke();
    ctx.strokeStyle="#70caff"; ctx.lineWidth=1.8; ctx.stroke();
    ctx.strokeStyle="#edffff"; ctx.lineWidth=.65; ctx.stroke(); ctx.restore();
  }

  function thunderBoltVisual({ points, random }) {
    const branches=[];
    for (let i=2; i<points.length-1;i+=3) {
      const p=points[i], a=random()*TAU, d=4+random()*9;
      branches.push([p,{x:p.x+Math.cos(a)*d*.5,y:p.y+Math.sin(a)*d*.3},
        {x:p.x+Math.cos(a)*d,y:p.y+Math.sin(a)*d}]);
    }
    return { kind:"thunder-lightning-flash", life:.16,
      draw({effect},ctx) {
        const alpha=Math.pow(1-effect.age/effect.life,1.5);
        drawBolt(ctx,points,alpha); branches.forEach(p=>drawBolt(ctx,p,alpha*.45));
      }
    };
  }

  function thunderChargeVisual({ x, y, strength, random }) {
    const arcs=[];
    for (let k=0;k<3;k++) {
      const a=random()*TAU, r=6+strength*13, p=[];
      for(let i=0;i<5;i++) { const t=a+i*.33, d=r*(.7+random()*.3); p.push({x:x+Math.cos(t)*d,y:y+Math.sin(t)*d}); }
      arcs.push(p);
    }
    return {kind:"thunder-charge",life:.15,draw({effect},ctx) {
      arcs.forEach(p=>drawBolt(ctx,p,(1-effect.age/effect.life)*(.3+strength*.5)));
    }};
  }

  function thunderStormVisual({ x,y,radius,random,palette=null }) {
    const strands=Array.from({length:9},()=>({a:random()*TAU,r:.3+random()*.6,p:random()*TAU}));
    const glow=(palette&&palette.glow)||"rgba(58,137,255,.12)";
    const ring=(palette&&palette.ring)||"#8adfff";
    const strandColor=(palette&&palette.strand)||"rgba(154,230,255,.65)";
    return {kind:"thunder-storm-core",life:.32,draw({effect},ctx) {
      const t=effect.age, f=1-t/effect.life, expansion=Math.min(1,t/.05);
      ctx.save(); ctx.translate(x,y); ctx.globalAlpha*=f;
      ctx.fillStyle=glow; ctx.beginPath(); ctx.arc(0,0,radius*expansion,0,TAU);ctx.fill();
      ctx.strokeStyle=ring;ctx.lineWidth=1.1;
      ctx.beginPath();ctx.arc(0,0,radius*(.2+.8*Math.min(1,t/.18)),0,TAU);ctx.stroke();
      for(const s of strands) {
        const a=s.a+t*5, r=radius*s.r*expansion;
        ctx.strokeStyle=strandColor;ctx.lineWidth=1.2+Math.sin(s.p+t*42)*.6;
        ctx.beginPath();ctx.moveTo(Math.cos(a)*r,Math.sin(a)*r);
        ctx.bezierCurveTo(Math.cos(a+1)*r,Math.sin(a+1)*r,Math.cos(a-1)*r*.3,
          Math.sin(a-1)*r*.3,Math.cos(a+2)*r*.7,Math.sin(a+2)*r*.7);ctx.stroke();
      }
      ctx.restore();
    }};
  }

  function spawnThunderStormVisual(services,x,y,radius=25,palette=null) {
    const spread=Math.max(1,radius/25);
    services.createVisualEffect(thunderStormVisual,{x,y,radius,palette});
    services.spawnParticleBurst({kind:"thunder-thunder-particles",x,y,count:Math.round(14*spread),initialRadius:2*spread,
      colors:(palette&&palette.colors)||COLORS,minDiameter:1,maxDiameter:3.5,minSpeed:25*spread,maxSpeed:95*spread,life:.35,drag:3});
    services.spawnParticleBurst({kind:"thunder-falling-sparks",x,y,count:Math.round(9*spread),initialRadius:2*spread,shape:"rect",
      colors:(palette&&palette.sparks)||["#f3ffff","#8cddff"],minLength:2,maxLength:5,minWidth:.5,maxWidth:1,
      minSpeed:15*spread,maxSpeed:65*spread,gravityY:160,life:.42,drag:1});
  }

  // Exactly .03 world seconds; the particle-burst helper's minimum is .05.
  function thunderDescendingFlash({x,y,random,palette=null}) {
    const strips=Array.from({length:5},()=>({x:x+(random()-.5)*15,h:25+random()*35,w:.6+random()*1.3}));
    const flash=(palette&&palette.flash)||"#d5f8ff";
    return {kind:"thunder-descending-flash",life:.03,draw({effect},ctx) {
      ctx.save();ctx.globalAlpha*=1-effect.age/.03;ctx.fillStyle=flash;
      for(const s of strips) ctx.fillRect(s.x,y-s.h,s.w,s.h);
      ctx.restore();
    }};
  }
  return { drawThunderWeapon, feedThunderWeaponTrail, thunderBoltVisual, thunderChargeVisual,
    spawnThunderStormVisual, thunderDescendingFlash };
});
