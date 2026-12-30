(function(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.BallBattle = Object.assign(root.BallBattle || {}, api);
})(globalThis, function() {
  "use strict";
  const TAU = Math.PI * 2;
  function drawCopperCoin(ctx, x, y, radius, angle = 0) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
    const h = radius * .27;
    const metal = ctx.createLinearGradient(-radius, -radius, radius, radius);
    metal.addColorStop(0, "#fff0a4"); metal.addColorStop(.28, "#d6a449");
    metal.addColorStop(.55, "#ab702c"); metal.addColorStop(.79, "#e8be62"); metal.addColorStop(1, "#70451d");
    ctx.beginPath(); ctx.arc(0, 0, radius, 0, TAU); ctx.rect(-h, -h, h * 2, h * 2);
    ctx.fillStyle = metal; ctx.fill("evenodd");
    ctx.strokeStyle = "#65441e"; ctx.lineWidth = .8; ctx.stroke();
    ctx.strokeStyle = "#ffe3a0"; ctx.lineWidth = .6;
    ctx.beginPath(); ctx.arc(0, 0, radius - 1.1, Math.PI * .87, Math.PI * 1.93); ctx.stroke();
    ctx.strokeStyle = "#775025"; ctx.lineWidth = .55;
    ctx.beginPath(); ctx.arc(0, 0, radius * .79, 0, TAU); ctx.stroke();
    ctx.strokeStyle = "#ffe5a2"; ctx.strokeRect(-h - .7, -h - .7, h * 2 + 1.4, h * 2 + 1.4);
    // Four engraved seal-like marks, with an offset highlight on the cut edges.
    for (let i = 0; i < 4; i++) {
      ctx.save(); ctx.rotate(i * Math.PI / 2); ctx.translate(0, -radius * .59);
      for (const [offset, color] of [[.45, "#f8d582"], [0, "#775026"]]) {
        ctx.save(); ctx.translate(offset, offset); ctx.strokeStyle = color; ctx.lineWidth = Math.max(.5, radius * .045);
        const u = radius * .12;
        ctx.beginPath(); ctx.moveTo(-u, -u); ctx.lineTo(u, -u); ctx.lineTo(u, u); ctx.lineTo(-u, u);
        ctx.moveTo(0, -u * 1.4); ctx.lineTo(0, u * 1.6); ctx.moveTo(-u * 1.4, 0); ctx.lineTo(u * 1.4, 0); ctx.stroke(); ctx.restore();
      }
      ctx.restore();
    }
    ctx.restore();
  }
  function drawCoinSword(ctx, x, y, angle) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
    ctx.strokeStyle = "#872a22"; ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.moveTo(-20, 0); ctx.lineTo(20, 0); ctx.stroke();
    for (let i = 0; i < 6; i++) drawCopperCoin(ctx, -8 + i * 4.8, 0, 3.9, Math.PI / 4);
    drawCopperCoin(ctx, -11, -4, 3.5); drawCopperCoin(ctx, -11, 4, 3.5);
    ctx.fillStyle = "#8e2927"; ctx.fillRect(-20, -1.8, 8, 3.6);
    ctx.strokeStyle = "#ef7f54"; ctx.lineWidth = .55;
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-19 + i * 1.7, -1.8); ctx.lineTo(-18 + i * 1.7, 1.8); ctx.stroke(); }
    ctx.restore();
  }
  function drawPeachSword(ctx, x, y, angle) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
    ctx.beginPath(); ctx.moveTo(-5, -2.1); ctx.lineTo(9, -1.5); ctx.lineTo(12.5, 0);
    ctx.lineTo(9, 1.5); ctx.lineTo(-5, 2.1); ctx.closePath(); ctx.fillStyle = "#b76b37"; ctx.fill();
    ctx.strokeStyle = "#f3c17a"; ctx.lineWidth = .65; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-4, 0); ctx.lineTo(11, 0); ctx.stroke();
    ctx.fillStyle = "#653921"; ctx.fillRect(-12.5, -1.6, 7, 3.2);
    ctx.fillStyle = "#d59b51"; ctx.fillRect(-6.5, -4.5, 2, 9);
    ctx.strokeStyle = "#f4bb67"; ctx.lineWidth = .5;
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-11 + i * 1.8, -1.5); ctx.lineTo(-10 + i * 1.8, 1.5); ctx.stroke(); }
    ctx.strokeStyle = "#ad3929"; ctx.lineWidth = .7;
    ctx.beginPath(); ctx.moveTo(-12, 0); ctx.quadraticCurveTo(-17, 3, -15, 7); ctx.stroke(); ctx.restore();
  }
  function drawDaoHat(ctx, x, y, radius) {
    ctx.save(); ctx.translate(x, y - radius + 3);
    ctx.beginPath(); ctx.moveTo(-12, 1); ctx.lineTo(-11, -20); ctx.quadraticCurveTo(0, -25, 11, -20);
    ctx.lineTo(13, 1); ctx.closePath();
    const fabric = ctx.createLinearGradient(-12, 0, 12, -10);
    fabric.addColorStop(0, "#11151c"); fabric.addColorStop(.55, "#30333b"); fabric.addColorStop(1, "#090c12");
    ctx.fillStyle = fabric; ctx.fill(); ctx.strokeStyle = "#585861"; ctx.lineWidth = .65; ctx.stroke();
    ctx.strokeStyle = "#e6e3d2"; ctx.lineWidth = 1.4;
    for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(i * 4 - 1, -19); ctx.bezierCurveTo(i * 4 + 3, -15, i * 4 - 3, -11, i * 4 + 1, -7); ctx.stroke(); }
    ctx.fillStyle = "#10121a"; ctx.fillRect(-13, -5, 26, 7);
    ctx.strokeStyle = "#484346"; ctx.lineWidth = .6; ctx.strokeRect(-13, -5, 26, 7);
    ctx.fillStyle = "#eae3ce"; ctx.fillRect(-3, -4, 6, 5);
    ctx.fillStyle = "#a69871"; ctx.fillRect(-.4, -3, .8, 3); ctx.restore();
  }
  function goldenPulse({ x, y, radius = 65, random }) {
    // A short luminous pressure front breaks into fast filaments and slow dust.
    // All variation is sampled from the visual RNG, never from the combat stream.
    const rays = Array.from({ length: 68 }, (_, i) => ({ a: (i + random() * .85) / 68 * TAU,
      reach: radius * (.45 + random() * .6), width: .35 + random() * 1.15, delay: random() * .035,
      life: .2 + random() * .34, bend: (random() - .5) * .22 }));
    const clouds = Array.from({ length: 17 }, () => ({ a: random() * TAU, d: radius * (.1 + random() * .48),
      r: radius * (.13 + random() * .2), delay: random() * .06 }));
    function bloom(ctx, px, py, r, alpha, hot) {
      if (r <= 0 || alpha <= 0) return;
      const gradient = ctx.createRadialGradient(px, py, 0, px, py, r);
      gradient.addColorStop(0, hot ? "rgba(255,255,220,.95)" : "rgba(255,204,62,.6)");
      gradient.addColorStop(.2, "rgba(255,225,104,.7)"); gradient.addColorStop(.55, "rgba(238,157,26,.25)");
      gradient.addColorStop(1, "rgba(160,88,12,0)");
      ctx.globalAlpha = alpha; ctx.fillStyle = gradient; ctx.fillRect(px - r, py - r, r * 2, r * 2);
    }
    return { kind: "coin-golden-explosion", life: .85,
      draw({ effect }, ctx) {
        const t = effect.age, fade = Math.max(0, 1 - t / effect.life), expansion = 1 - Math.exp(-t * 18);
        ctx.save(); const inheritedAlpha = ctx.globalAlpha; ctx.globalCompositeOperation = "lighter";
        bloom(ctx, x, y, radius * (.18 + expansion * .82), inheritedAlpha * .7 * Math.exp(-t * 5), false);
        for (const cloud of clouds) {
          const age = Math.max(0, t - cloud.delay), spread = 1 - Math.exp(-age * 9);
          bloom(ctx, x + Math.cos(cloud.a) * cloud.d * spread, y + Math.sin(cloud.a) * cloud.d * spread,
            cloud.r * (.3 + spread), inheritedAlpha * .22 * fade * Math.exp(-age * 3), false);
        }
        for (const ray of rays) {
          const age = t - ray.delay; if (age < 0 || age > ray.life) continue;
          const u = age / ray.life, d = ray.reach * (1 - Math.exp(-u * 3.8));
          const tail = Math.max(0, d - (5 + ray.reach * .32) * (1 - u));
          const a = ray.a + ray.bend * u;
          ctx.globalAlpha = inheritedAlpha * Math.pow(1 - u, .8);
          ctx.beginPath(); ctx.moveTo(x + Math.cos(ray.a) * tail, y + Math.sin(ray.a) * tail);
          ctx.quadraticCurveTo(x + Math.cos(a) * (tail + d) / 2, y + Math.sin(a) * (tail + d) / 2,
            x + Math.cos(a) * d, y + Math.sin(a) * d);
          ctx.strokeStyle = "rgba(241,170,34,.35)"; ctx.lineWidth = ray.width * 3; ctx.stroke();
          ctx.strokeStyle = "#ffeab1"; ctx.lineWidth = ray.width * .65; ctx.stroke();
          ctx.fillStyle = "#fff7d4"; ctx.fillRect(x + Math.cos(a) * d - .6, y + Math.sin(a) * d - .6, 1.2, 1.2);
        }
        bloom(ctx, x, y, radius * (.08 + .43 * (1 - Math.exp(-t * 35))), inheritedAlpha * Math.exp(-t * 19), true);
        ctx.restore();
      }
    };
  }
  return { drawCopperCoin, drawCoinSword, drawPeachSword, drawDaoHat, goldenPulse };
});
