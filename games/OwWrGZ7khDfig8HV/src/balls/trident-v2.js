(function initializeTridentV2(root, factory) {
  const dependencies = typeof module === "object" && module.exports
    ? { ...require("../core/ball-registry.js"), ...require("../core/damage-reduction.js"),
        ...require("../core/contact-model.js"), ...require("../core/knockback.js"),
        ...require("../core/arena-geometry.js") }
    : root.BallBattle;
  const api = factory(dependencies);
  if (typeof module === "object" && module.exports) module.exports = api;
  root.BallBattle = Object.assign(root.BallBattle || {}, api);
})(globalThis, function createTridentV2Plugin(dependencies) {
  "use strict";
  const { registerBall, resolveArenaGeometry, applyDamageReduction, firstSegmentCircleContact,
    createKnockbackEffect } = dependencies;
  const EPSILON = 1e-8;
  const TAU = Math.PI * 2;
  const LENGTH = 60;
  const GRIP_BACK = 18; // 握点到矛尾的距离；游龙时握点滑到矛身正中（30）。
  const HEAD = 15; // 叉头（含叉座）长度；整把叉宽不超过 7。
  const RULES = Object.freeze({
    baseSpeed: 150, damageReduction: 0.33, stunDurationFactor: 0.5,
    actionGap: 1.3,
    // 1 刺击
    thrustWindup: 0.2, thrustStrike: 0.09, thrustRecover: 0.2, thrustSpearDamage: 10,
    waveCount: 10, waveSpread: Math.PI / 6, waveDamage: 2, waveSpeed: 250, waveSpeedVariation: 30,
    waveBaseRadius: 3, waveGrowth: 0.085,
    // 2 遨游：潮汐值由波浪命中积攒
    tideMax: 24, surgeReach: 30, surgeAcceleration: 260, surgeMaxSpeed: 800,
    surgeContactDamage: 3, surgeRehit: 0.3, surgeDamageReduction: 0.9, surgeTurnRate: 1.6,
    surgeTimeout: 12, surgeLaunchDuration: 1, surgeLaunchHeight: 110, surgeSplashDamage: 8,
    // 3 标枪：敌人拉开距离时出手
    javelinMinDistance: 90, javelinCooldown: 9, javelinWindup: 0.8, javelinSpeed: 1000,
    javelinPinDuration: 2, javelinEdgeDamage: 5, javelinFlingDamage: 5,
    javelinReturn: 0.3, javelinFling: 0.18, javelinStuck: 0.5,
    javelinKnockbackDuration: 0.2, javelinKnockbackMultiplier: 4,
    // 4 横扫：每第三次出手
    sweepEvery: 3, sweepSlowSpeed: 50, sweepWindup: 0.9, sweepSwing: 0.28, sweepRecover: 0.3,
    sweepArc: TAU / 3, sweepWaves: 24,
    // 5 气贯长虹：受伤积攒怒涛
    rageMax: 25, rainbowRaise: 0.45, rainbowSlam: 0.1, rainbowRecover: 0.3,
    rainbowRadius: 40, rainbowLink: 30, rainbowLinkJitter: 10, rainbowAngleJitter: 0.45,
    rainbowInterval: 0.03, rainbowDamage: 3, rainbowMaxLinks: 48,
    // 6 游龙：贴身碰撞触发
    dragonCooldown: 13, dragonDuration: 5, dragonSpeed: 80, dragonDamageReduction: 0.5,
    dragonSpin: 7, dragonOrbit: 2, dragonRamp: 1.2, dragonDamage: 4
  });
  const WATER = Object.freeze(["#ffffff", "#dff6ff", "#8fdcff", "#3aa8ff"]);
  const GOLDEN = Object.freeze(["#ffffff", "#fff4b8", "#ffd23e", "#ffb52e"]);
  const STONE = Object.freeze(["#d9e2e6", "#9aa6ad", "#5f6b73"]);
  const RAINBOW = Object.freeze(["#ff6b6b", "#ffa94d", "#ffe066", "#69db7c", "#4dabf7", "#9775fa"]);
  const OUTLINE = "#127561"; // 与系统默认描边一致：本体色 ×0.58，线宽 1。
  const RIBBON_WATER = Object.freeze({ fill: "#7fd8ff", band: "#e8fbff", edge: "#ffffff" });
  const RIBBON_GOLD = Object.freeze({ fill: "#ffd23e", band: "#fff4b8", edge: "#fffbe0" });
  const RIBBON_DRAGON_TIP = Object.freeze({ fill: "#2fbbeb", band: "#bff5ff", edge: "#f1feff", strength: 1.55, width: 1.2 });
  const RIBBON_DRAGON_BUTT = Object.freeze({ fill: "#289fbc", band: "#80e8e4", edge: "#abfff4", strength: 1.25, width: 1 });
  const DRAGON_WATER = ["#297f9d", "#29aeae", "#4c8ac3", "#76cacf", "#76b2ed", "#b4e6e3"];
  const LAUNCH_ID = "trident-v2-launch";
  const LAUNCH_DROP = 0.86; // 挑飞眩晕前 86% 是大抛物线，剩下的时间落地小弹一下。
  const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (t) => { const c = clamp(t, 0, 1); return c * c * (3 - 2 * c); };
  const easeOut = (t) => { const c = clamp(t, 0, 1); return 1 - (1 - c) * (1 - c) * (1 - c); };
  const easeIn = (t) => { const c = clamp(t, 0, 1); return c * c * c; };
  const wrapAngle = (angle) => Math.atan2(Math.sin(angle), Math.cos(angle));
  const alive = (target) => !!target && target.hp > 0 && target.active !== false;
  // 确定性的伪随机：只给纯绘制用（泡沫点位置），不消耗任何随机数流。
  const hash = (n) => { const s = Math.sin(n * 12.9898 + 78.233) * 43758.5453; return s - Math.floor(s); };
  const DRAGON_DROPLETS = Array.from({ length: 72 }, (_, index) => ({
    phase: hash(index * 2.37),
    angle: index % 3 * TAU / 3 + (hash(index * 3.29) - 0.5) * 1.2,
    rate: 0.55 + hash(index * 5.73) * 0.70,
    drift: (hash(index * 7.17) - 0.5) * 11,
    size: 0.36 + hash(index * 9.07) * 0.91,
    color: DRAGON_WATER[Math.floor(hash(index * 11.13) * DRAGON_WATER.length)]
  }));

  function drawDragonWater(canvas, x, y, bodyRadius, elapsed, orbit) {
    const fade = smooth(elapsed / 0.4) * smooth((RULES.dragonDuration - elapsed) / 0.4);
    if (fade <= 0) return;
    const alpha = canvas.globalAlpha;
    const scale = bodyRadius / 15;
    for (const drop of DRAGON_DROPLETS) {
      const phase = (drop.phase + elapsed * drop.rate) % 1;
      const angle = orbit * 0.42 + drop.angle - 2.2 * phase + 0.16 * Math.sin(elapsed * 3 + drop.angle);
      const radius = bodyRadius + (4 + 36 * (1 - phase) + drop.drift) * scale;
      const size = drop.size * scale * (1 - phase * 0.38);
      canvas.globalAlpha = alpha * (0.16 + drop.size * 0.12) * fade * Math.sin(phase * Math.PI);
      canvas.fillStyle = drop.color;
      canvas.beginPath();
      canvas.ellipse(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius,
        size * (1.5 + phase * 1.4), size * 0.65, angle + Math.PI / 2, 0, TAU);
      canvas.fill();
    }
    canvas.globalAlpha = alpha;
  }

  function rgba(hex, alpha) {
    const value = Number.parseInt(hex.slice(1), 16);
    return `rgba(${(value >> 16) & 255}, ${(value >> 8) & 255}, ${value & 255}, ${clamp(alpha, 0, 1).toFixed(3)})`;
  }
  function traceRoundRect(canvas, x, y, w, h, r) {
    canvas.beginPath();
    canvas.moveTo(x + r, y);
    canvas.lineTo(x + w - r, y); canvas.quadraticCurveTo(x + w, y, x + w, y + r);
    canvas.lineTo(x + w, y + h - r); canvas.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    canvas.lineTo(x + r, y + h); canvas.quadraticCurveTo(x, y + h, x, y + h - r);
    canvas.lineTo(x, y + r); canvas.quadraticCurveTo(x, y, x + r, y);
    canvas.closePath();
  }
  // 沿折线平移 offset 后用二次曲线过中点抹圆，画彩虹带的一条色带。
  function traceBand(canvas, points, offset) {
    const shifted = points.map((point, index) => {
      const prev = points[Math.max(0, index - 1)], next = points[Math.min(points.length - 1, index + 1)];
      const dx = next.x - prev.x, dy = next.y - prev.y, length = Math.hypot(dx, dy) || 1;
      return { x: point.x - dy / length * offset, y: point.y + dx / length * offset };
    });
    canvas.beginPath();
    canvas.moveTo(shifted[0].x, shifted[0].y);
    for (let index = 1; index < shifted.length - 1; index += 1) {
      canvas.quadraticCurveTo(shifted[index].x, shifted[index].y,
        (shifted[index].x + shifted[index + 1].x) / 2, (shifted[index].y + shifted[index + 1].y) / 2);
    }
    const last = shifted[shifted.length - 1];
    canvas.lineTo(last.x, last.y);
  }

  // 坐标以中央矛尖为原点，三根尖齿朝 +x；全长 60，宽不超过 7。
  // rig 是纯表演的联动量：bend 矛杆挠曲、tilt 叉头绕叉座的摆角、roll 绕矛轴的自转、flare 侧齿张开。
  function drawGoldenTrident(canvas, x, y, angle, glow = 0, rig = null) {
    const bend = rig ? rig.bend : 0, tilt = rig ? rig.tilt : 0;
    const roll = rig ? rig.roll : 0, flare = rig ? rig.flare : 0;
    const collar = -HEAD, butt = -LENGTH, mid = (butt + collar) / 2;
    canvas.save();
    canvas.translate(x, y);
    canvas.rotate(angle);
    canvas.lineJoin = "round";
    canvas.lineCap = "round";
    const shaft = () => { canvas.beginPath(); canvas.moveTo(butt, 0); canvas.quadraticCurveTo(mid, bend, collar, 0); canvas.stroke(); };
    if (glow > 0) { canvas.shadowColor = "rgba(120, 220, 255, 0.95)"; canvas.shadowBlur = 4 + glow * 8; }
    canvas.strokeStyle = "#7a4c08"; canvas.lineWidth = 2.8; shaft();
    canvas.shadowBlur = 0;
    canvas.strokeStyle = "#f0b92c"; canvas.lineWidth = 1.7; shaft();
    // 高光沿着杆身随自转滑动，转起来有圆柱感。
    canvas.strokeStyle = "rgba(255, 244, 184, 0.9)"; canvas.lineWidth = 0.55;
    const shine = -0.45 * Math.cos(roll);
    canvas.beginPath(); canvas.moveTo(butt + 3, shine); canvas.quadraticCurveTo(mid, bend + shine, collar - 2, shine); canvas.stroke();
    // 杆上各节点：尾锥、握把缠带、两道箍环；挠曲时随杆身偏移。
    const bendAt = (u) => { const t = (u - butt) / (collar - butt); return 2 * t * (1 - t) * bend; };
    const grip = butt + GRIP_BACK;
    canvas.strokeStyle = "#1c8f8a"; canvas.lineWidth = 0.8;
    canvas.beginPath();
    for (let band = grip - 5; band <= grip + 4; band += 2.2) {
      const o = bendAt(band), slant = 0.7 * Math.cos(roll + band);
      canvas.moveTo(band - slant, o - 1.3); canvas.lineTo(band + slant, o + 1.3);
    }
    canvas.stroke();
    canvas.fillStyle = "#ffd23e"; canvas.strokeStyle = "#7a4c08"; canvas.lineWidth = 0.6;
    for (const u of [grip - 6.5, grip + 5.5, collar - 7]) {
      const o = bendAt(u);
      canvas.beginPath(); canvas.ellipse(u, o, 0.9, 1.9, 0, 0, TAU); canvas.fill(); canvas.stroke();
    }
    canvas.beginPath(); canvas.moveTo(butt - 3, 0); canvas.lineTo(butt + 1.2, -1.6);
    canvas.lineTo(butt + 1.2, 1.6); canvas.closePath(); canvas.fill(); canvas.stroke();
    // 叉头：绕叉座转动，侧齿随自转压扁、随出击张开。
    canvas.translate(collar, 0);
    canvas.rotate(Math.atan2(-bend, collar - mid) + tilt);
    const spread = (2.3 + flare * 0.7) * Math.cos(roll);
    canvas.strokeStyle = "#7a4c08"; canvas.lineWidth = 1.8;
    const tines = () => {
      canvas.beginPath();
      canvas.moveTo(0, 0); canvas.lineTo(HEAD - 6, 0);
      for (const s of [-1, 1]) {
        canvas.moveTo(1.5, 0); canvas.quadraticCurveTo(3, s * spread, 5.5, s * spread); canvas.lineTo(HEAD - 4.5, s * spread);
      }
      canvas.stroke();
    };
    tines();
    canvas.strokeStyle = "#ffd23e"; canvas.lineWidth = 0.9; tines();
    canvas.fillStyle = "#ffe58a"; canvas.strokeStyle = "#7a4c08"; canvas.lineWidth = 0.5;
    for (const tine of [{ x: HEAD, y: 0, l: 6.5, w: 1.5 }, { x: HEAD - 2, y: -spread, l: 4, w: 1.05 }, { x: HEAD - 2, y: spread, l: 4, w: 1.05 }]) {
      canvas.beginPath(); canvas.moveTo(tine.x, tine.y);
      canvas.lineTo(tine.x - tine.l, tine.y - tine.w);
      canvas.lineTo(tine.x - tine.l * 0.75, tine.y);
      canvas.lineTo(tine.x - tine.l, tine.y + tine.w);
      canvas.closePath(); canvas.fill(); canvas.stroke();
    }
    // 叉座上的海蓝宝石：转到背面时变暗变窄。
    const face = Math.sin(roll);
    canvas.fillStyle = face >= 0 ? "#3be0d2" : "#1b8f88"; canvas.strokeStyle = "#0d5f66"; canvas.lineWidth = 0.5;
    canvas.beginPath(); canvas.ellipse(0.5, 0, 1.6, 0.6 + 1.2 * Math.abs(Math.cos(roll)), 0, 0, TAU); canvas.fill(); canvas.stroke();
    if (face >= -0.3) {
      canvas.fillStyle = "rgba(255, 255, 255, 0.85)";
      canvas.beginPath(); canvas.arc(0, -0.4, 0.45, 0, TAU); canvas.fill();
    }
    canvas.restore();
  }

  // 标枪残影的形状注入：整把叉的剪影，交给统一残影拖尾去做渐隐、缩小与模糊。
  function drawGhostTrident(canvas, sample, scale) {
    canvas.save();
    canvas.translate(sample.x, sample.y);
    canvas.rotate(Number.isFinite(sample.angle) ? sample.angle : 0);
    canvas.scale(scale, scale);
    canvas.strokeStyle = sample.color; canvas.lineWidth = 2.6;
    canvas.lineCap = "round"; canvas.lineJoin = "round";
    canvas.beginPath();
    canvas.moveTo(-LENGTH, 0); canvas.lineTo(0, 0);
    for (const s of [-1, 1]) {
      canvas.moveTo(-HEAD + 1.5, 0); canvas.quadraticCurveTo(-HEAD + 3, s * 2.3, -HEAD + 5.5, s * 2.3); canvas.lineTo(-2, s * 2.3);
    }
    canvas.stroke();
    canvas.restore();
  }

  function traceCrescent(canvas, r) {
    canvas.beginPath();
    canvas.arc(-r * 0.5, 0, r * 1.12, -1.1, 1.1);
    canvas.arc(-r, 0, r * 1.35, 0.83, -0.83, true);
    canvas.closePath();
  }

  // 月牙浪：刚出矛尖时半透明，飞出 12 像素后完全成形；浪身由深到浅，浪尖一道白冠、几颗泡沫。
  function drawWave(entity, canvas) {
    const fade = clamp((entity.life - entity.age) / (entity.life * 0.3), 0, 1);
    const r = entity.radius;
    canvas.save();
    canvas.translate(entity.x, entity.y);
    canvas.rotate(entity.angle);
    canvas.globalAlpha = fade * (0.35 + 0.65 * clamp(entity.traveled / 12, 0, 1));
    canvas.lineCap = "round";
    // 两只浪角拖出的细尾流
    const hornX = -r * 0.5 + Math.cos(1.1) * r * 1.12, hornY = Math.sin(1.1) * r * 1.12;
    canvas.strokeStyle = "rgba(200, 240, 255, 0.45)"; canvas.lineWidth = 0.7;
    canvas.beginPath();
    canvas.moveTo(hornX, -hornY); canvas.lineTo(hornX - 4 - r * 0.6, -hornY * 1.08);
    canvas.moveTo(hornX, hornY); canvas.lineTo(hornX - 4 - r * 0.6, hornY * 1.08);
    canvas.stroke();
    traceCrescent(canvas, r);
    let fill = "rgba(70, 180, 255, 0.55)";
    if (typeof canvas.createLinearGradient === "function") {
      fill = canvas.createLinearGradient(-r * 0.2, 0, r * 0.62, 0);
      fill.addColorStop(0, "rgba(30, 120, 230, 0.1)");
      fill.addColorStop(0.55, "rgba(80, 190, 255, 0.6)");
      fill.addColorStop(1, "rgba(230, 250, 255, 0.95)");
    }
    canvas.fillStyle = fill;
    canvas.fill();
    canvas.lineWidth = Math.min(1.8, 0.7 + r * 0.07);
    canvas.strokeStyle = "#ffffff";
    canvas.beginPath(); canvas.arc(-r * 0.5, 0, r * 1.12, -1.1, 1.1); canvas.stroke();
    canvas.strokeStyle = "rgba(190, 240, 255, 0.7)"; canvas.lineWidth = 0.6;
    canvas.beginPath(); canvas.arc(-r * 0.72, 0, r * 1.12, -0.8, 0.8); canvas.stroke();
    canvas.fillStyle = "#ffffff";
    for (let index = 0; index < 3; index += 1) {
      const spot = (hash(entity.seed * 7 + index) - 0.5) * 1.6 + Math.sin(entity.age * 18 + index * 2) * 0.1;
      canvas.beginPath();
      canvas.arc(-r * 0.5 + Math.cos(spot) * r * 1.16, Math.sin(spot) * r * 1.16,
        0.5 + r * 0.05 * (1 + hash(entity.seed + index)), 0, TAU);
      canvas.fill();
    }
    canvas.restore();
  }

  // ---- 纯视效工厂：随机数全部来自视效 RNG，不碰战斗随机流 ----

  // 地面水环：一块迅速散开的泡沫盘 + 三道错开扩散的水环。
  function createRippleVisual({ x, y, radius }) {
    return {
      kind: "trident-v2-ripple", life: 0.62, drawLayer: "background", x, y, radius,
      draw({ effect }, canvas) {
        const t = clamp(effect.age / effect.life, 0, 1);
        canvas.save();
        canvas.translate(effect.x, effect.y);
        const foam = 1 - smooth(t / 0.45);
        if (foam > 0) {
          canvas.globalAlpha = foam * 0.45;
          canvas.fillStyle = "#dff6ff";
          canvas.beginPath(); canvas.arc(0, 0, effect.radius * (0.3 + 0.35 * easeOut(t / 0.45)), 0, TAU); canvas.fill();
        }
        for (let ring = 0; ring < 3; ring += 1) {
          const local = (t - ring * 0.14) / (1 - ring * 0.14);
          if (local <= 0 || local >= 1) continue;
          canvas.globalAlpha = (1 - local) * (0.85 - ring * 0.2);
          canvas.strokeStyle = ring === 0 ? "#ffffff" : "#8fdcff";
          canvas.lineWidth = (1 - local) * (2.6 - ring * 0.6) + 0.4;
          canvas.beginPath(); canvas.arc(0, 0, effect.radius * easeOut(local) * (1 - ring * 0.12), 0, TAU); canvas.stroke();
        }
        canvas.restore();
      }
    };
  }

  // 命中闪光：叠加混合的径向光斑 + 四芒星，只亮 0.16 秒。
  function createFlashVisual({ x, y, radius = 24, color = "#ffffff", random }) {
    return {
      kind: "trident-v2-flash", life: 0.16, x, y, radius, color, tilt: random() * Math.PI,
      draw({ effect }, canvas) {
        const t = clamp(effect.age / effect.life, 0, 1);
        const fade = 1 - t;
        const size = effect.radius * (0.55 + 0.45 * easeOut(t));
        canvas.save();
        canvas.globalCompositeOperation = "lighter";
        canvas.translate(effect.x, effect.y);
        if (typeof canvas.createRadialGradient === "function") {
          const glow = canvas.createRadialGradient(0, 0, 0, 0, 0, size);
          glow.addColorStop(0, rgba("#ffffff", 0.9 * fade));
          glow.addColorStop(0.35, rgba(effect.color, 0.55 * fade));
          glow.addColorStop(1, rgba(effect.color, 0));
          canvas.fillStyle = glow;
        } else {
          canvas.globalAlpha = 0.5 * fade;
          canvas.fillStyle = effect.color;
        }
        canvas.beginPath(); canvas.arc(0, 0, size, 0, TAU); canvas.fill();
        canvas.rotate(effect.tilt);
        canvas.globalAlpha = fade;
        canvas.fillStyle = "#ffffff";
        const long = effect.radius * (0.9 + 0.5 * t), thin = 1.6 * fade + 0.3;
        canvas.beginPath();
        canvas.moveTo(-long, 0); canvas.lineTo(0, -thin); canvas.lineTo(long, 0); canvas.lineTo(0, thin); canvas.closePath();
        canvas.moveTo(0, -long * 0.7); canvas.lineTo(thin, 0); canvas.lineTo(0, long * 0.7); canvas.lineTo(-thin, 0);
        canvas.closePath();
        canvas.fill();
        canvas.restore();
      }
    };
  }

  // 冲击速度线：一束向外射出、尾端追着头端收掉的细线。
  function createStreakVisual({ x, y, angle = 0, spread = TAU, count = 8, length = 30, color = "#ffffff", random }) {
    const lines = [];
    for (let index = 0; index < count; index += 1) {
      lines.push({ angle: angle + (random() - 0.5) * spread, start: 4 + random() * 6,
        length: length * (0.55 + random() * 0.6), width: 0.8 + random() * 1.4 });
    }
    return {
      kind: "trident-v2-streak", life: 0.24, x, y, lines, color,
      draw({ effect }, canvas) {
        const t = clamp(effect.age / effect.life, 0, 1);
        const head = easeOut(t), tail = easeOut((t - 0.25) / 0.75);
        canvas.save();
        canvas.translate(effect.x, effect.y);
        canvas.strokeStyle = effect.color;
        canvas.lineCap = "round";
        canvas.globalAlpha = 1 - t * t;
        for (const line of effect.lines) {
          const dx = Math.cos(line.angle), dy = Math.sin(line.angle);
          const from = line.start + line.length * tail, to = line.start + line.length * head;
          canvas.lineWidth = line.width * (1 - t * 0.6);
          canvas.beginPath(); canvas.moveTo(dx * from, dy * from); canvas.lineTo(dx * to, dy * to); canvas.stroke();
        }
        canvas.restore();
      }
    };
  }

  // 连锁水爆的水柱：先冲起再塌落，顶端甩出几颗水珠。
  function createGeyserVisual({ x, y, height = 30, width = 8, random }) {
    const drops = [];
    for (let index = 0; index < 5; index += 1) {
      drops.push({ dx: (random() - 0.5) * width * 3, rise: 0.6 + random() * 0.5, size: 0.9 + random() * 1.4 });
    }
    return {
      kind: "trident-v2-geyser", life: 0.5, x, y, height, width, drops,
      draw({ effect }, canvas) {
        const t = clamp(effect.age / effect.life, 0, 1);
        const rise = t < 0.3 ? easeOut(t / 0.3) : 1 - easeIn((t - 0.3) / 0.7);
        const h = effect.height * rise, w = effect.width * (0.75 + 0.5 * t);
        canvas.save();
        canvas.translate(effect.x, effect.y);
        canvas.lineCap = "round";
        if (h > 0.5) {
          canvas.globalAlpha = 0.8 * (1 - t * 0.4);
          let fill = "rgba(110, 205, 255, 0.7)";
          if (typeof canvas.createLinearGradient === "function") {
            fill = canvas.createLinearGradient(0, 0, 0, -h);
            fill.addColorStop(0, "rgba(58, 168, 255, 0.75)");
            fill.addColorStop(1, "rgba(240, 252, 255, 0.95)");
          }
          canvas.fillStyle = fill;
          canvas.beginPath();
          canvas.moveTo(-w, 0);
          canvas.quadraticCurveTo(-w * 0.35, -h * 0.55, -w * 0.3, -h);
          canvas.quadraticCurveTo(0, -h - w * 0.7, w * 0.3, -h);
          canvas.quadraticCurveTo(w * 0.35, -h * 0.55, w, 0);
          canvas.closePath(); canvas.fill();
          canvas.strokeStyle = "rgba(255, 255, 255, 0.8)"; canvas.lineWidth = 0.8;
          canvas.beginPath(); canvas.moveTo(-w * 0.25, -1);
          canvas.quadraticCurveTo(-w * 0.2, -h * 0.5, -w * 0.08, -h + 1); canvas.stroke();
        }
        canvas.globalAlpha = 0.6 * (1 - t);
        canvas.fillStyle = "#eaf9ff";
        canvas.beginPath(); canvas.ellipse(0, 0, w * 1.5, w * 0.5, 0, 0, TAU); canvas.fill();
        const fall = clamp((t - 0.25) / 0.75, 0, 1);
        if (fall > 0) {
          canvas.globalAlpha = 1 - fall;
          canvas.fillStyle = "#dff6ff";
          for (const drop of effect.drops) {
            canvas.beginPath();
            canvas.arc(drop.dx * (0.3 + fall), -effect.height * drop.rise * (1 - fall) * (0.6 + fall), drop.size, 0, TAU);
            canvas.fill();
          }
        }
        canvas.restore();
      }
    };
  }

  // 墙面裂纹：标枪钉墙/扎空时在墙上崩出的放射裂缝与凹坑，0.08 秒裂开，最后 0.4 秒淡出。
  function createCrackVisual({ x, y, angle = 0, size = 22, random }) {
    const branches = [];
    for (let index = 0; index < 6; index += 1) {
      let heading = angle + (index / 5 - 0.5) * 2.9 + (random() - 0.5) * 0.3;
      const steps = 3 + Math.floor(random() * 2), reach = size * (0.55 + random() * 0.5);
      const points = [{ x: 0, y: 0 }];
      let px = 0, py = 0;
      for (let step = 0; step < steps; step += 1) {
        heading += (random() - 0.5) * 0.9;
        px += Math.cos(heading) * reach / steps; py += Math.sin(heading) * reach / steps;
        points.push({ x: px, y: py });
      }
      branches.push(points);
    }
    return {
      kind: "trident-v2-crack", life: 1.6, drawLayer: "background", x, y, size, branches,
      draw({ effect }, canvas) {
        const reveal = clamp(effect.age / 0.08, 0, 1);
        canvas.save();
        canvas.translate(effect.x, effect.y);
        canvas.globalAlpha = clamp((effect.life - effect.age) / 0.4, 0, 1);
        canvas.fillStyle = "rgba(20, 30, 36, 0.45)";
        canvas.beginPath(); canvas.arc(0, 0, effect.size * 0.22 * reveal, 0, TAU); canvas.fill();
        canvas.lineJoin = "round"; canvas.lineCap = "round";
        for (const [nudge, style, width] of [[0, "rgba(10, 18, 24, 0.75)", 1.6], [0.5, "rgba(220, 235, 240, 0.45)", 0.6]]) {
          canvas.strokeStyle = style; canvas.lineWidth = width;
          canvas.beginPath();
          for (const points of effect.branches) {
            const shown = Math.max(1, Math.ceil(reveal * (points.length - 1)));
            canvas.moveTo(points[0].x + nudge, points[0].y + nudge);
            for (let index = 1; index <= shown; index += 1) canvas.lineTo(points[index].x + nudge, points[index].y + nudge);
          }
          canvas.stroke();
        }
        canvas.restore();
      }
    };
  }

  // 蓄力聚气：一圈水珠（金屑）沿螺线吸进矛尖，核心光点随蓄力变亮。anchor 返回 null 即熄灭。
  function createGatherVisual({ anchor, palette = WATER, life = 0.8, radius = 36, random }) {
    const motes = [];
    for (let index = 0; index < 14; index += 1) {
      motes.push({ angle: random() * TAU, offset: random(), size: 0.8 + random() * 1.4,
        spin: (random() < 0.5 ? -1 : 1) * (1.5 + random() * 2), color: palette[index % palette.length] });
    }
    return {
      kind: "trident-v2-gather", life, radius, motes, palette, anchor, point: null,
      update({ effect }) {
        const point = effect.anchor();
        if (!point) { effect.visualActive = false; return; }
        effect.point = { x: point.x, y: point.y };
      },
      draw({ effect }, canvas) {
        if (!effect.point) return;
        const t = clamp(effect.age / effect.life, 0, 1);
        canvas.save();
        canvas.translate(effect.point.x, effect.point.y);
        canvas.lineCap = "round";
        const at = (mote, q) => {
          const distance = effect.radius * (1 - q * q), angle = mote.angle + mote.spin * q;
          return { x: Math.cos(angle) * distance, y: Math.sin(angle) * distance };
        };
        for (const mote of effect.motes) {
          const phase = (t * 2.4 + mote.offset) % 1;
          const head = at(mote, phase), tail = at(mote, Math.max(0, phase - 0.07));
          canvas.globalAlpha = Math.sin(Math.PI * phase) * Math.min(1, t * 5);
          canvas.strokeStyle = mote.color; canvas.lineWidth = mote.size;
          canvas.beginPath(); canvas.moveTo(tail.x, tail.y); canvas.lineTo(head.x, head.y); canvas.stroke();
        }
        const pulse = 2 + 3.5 * t + Math.sin(effect.age * 40) * 0.8;
        canvas.globalCompositeOperation = "lighter";
        canvas.globalAlpha = 0.35 + 0.5 * t;
        canvas.fillStyle = effect.palette[2];
        canvas.beginPath(); canvas.arc(0, 0, pulse, 0, TAU); canvas.fill();
        canvas.globalAlpha = 0.6 + 0.4 * t;
        canvas.fillStyle = "#ffffff";
        canvas.beginPath(); canvas.arc(0, 0, pulse * 0.45, 0, TAU); canvas.fill();
        canvas.restore();
      }
    };
  }

  // 气贯长虹的虹带：沿连锁路径铺开的六色细带 + 一层白色光晕，连锁结束后 0.9 秒淡出。
  function createRainbowBandVisual({ band }) {
    return {
      kind: "trident-v2-rainbow-band", life: 3, drawLayer: "background", band, fadeFrom: null,
      update({ effect }) {
        if (effect.band.done && effect.fadeFrom === null) effect.fadeFrom = effect.age;
        if (effect.fadeFrom !== null && effect.age - effect.fadeFrom >= 0.9) effect.visualActive = false;
      },
      draw({ effect }, canvas) {
        const points = effect.band.points;
        if (points.length < 2) return;
        const fade = effect.fadeFrom === null ? 1 : clamp(1 - (effect.age - effect.fadeFrom) / 0.9, 0, 1);
        const grow = clamp(effect.age / 0.12, 0, 1);
        canvas.save();
        canvas.lineCap = "round"; canvas.lineJoin = "round";
        canvas.globalAlpha = 0.1 * fade;
        canvas.strokeStyle = "#ffffff"; canvas.lineWidth = 22;
        traceBand(canvas, points, 0); canvas.stroke();
        canvas.globalAlpha = 0.26 * fade;
        canvas.lineWidth = 3 * grow;
        for (let index = 0; index < RAINBOW.length; index += 1) {
          canvas.strokeStyle = RAINBOW[index];
          traceBand(canvas, points, (index - 2.5) * 2.8); canvas.stroke();
        }
        canvas.restore();
      }
    };
  }

  // 挑飞的地面戏：原地留影子，一根水柱把目标托上去，到顶后水柱先塌、人再落下。
  function createLaunchGroundVisual({ target }) {
    return {
      kind: "trident-v2-launch-ground", life: RULES.surgeLaunchDuration + 0.6, drawLayer: "background",
      target, x: target.x, y: target.y, radius: target.radius, lift: 0, peak: RULES.surgeLaunchHeight,
      column: 0, peaked: false, endedAt: null,
      update({ effect }, dt) {
        const launch = effect.target && effect.target.effects instanceof Map
          ? effect.target.effects.get(LAUNCH_ID) : null;
        if (launch && effect.endedAt === null) {
          effect.x = effect.target.x; effect.y = effect.target.y;
          const lift = Number.isFinite(launch.lift) ? launch.lift : 0;
          if (lift < effect.lift - 1e-6) effect.peaked = true;
          effect.lift = lift;
          if (Number.isFinite(launch.peak)) effect.peak = launch.peak;
        } else if (effect.endedAt === null) {
          effect.endedAt = effect.age; effect.lift = 0;
        }
        effect.column = effect.peaked ? Math.max(0, effect.column - 420 * dt) : Math.max(effect.column, effect.lift);
      },
      draw({ effect }, canvas) {
        const fade = effect.endedAt === null ? 1 : clamp(1 - (effect.age - effect.endedAt) / 0.6, 0, 1);
        if (fade <= 0) return;
        const r = effect.radius, base = r * 0.6;
        const k = clamp(effect.lift / Math.max(1, effect.peak), 0, 1);
        canvas.save();
        canvas.translate(effect.x, effect.y);
        if (effect.endedAt === null) {
          canvas.globalAlpha = 0.36 - 0.2 * k;
          canvas.fillStyle = "#06222e";
          canvas.beginPath();
          canvas.ellipse(0, r * 0.7, r * (1 - 0.4 * k), r * 0.36 * (1 - 0.4 * k), 0, 0, TAU);
          canvas.fill();
        }
        const h = effect.column;
        if (h > 1) {
          const w = r * 0.62, wobble = Math.sin(effect.age * 38) * 1.6, sway = Math.cos(effect.age * 29) * 1.3;
          let fill = "rgba(90, 190, 255, 0.55)";
          if (typeof canvas.createLinearGradient === "function") {
            fill = canvas.createLinearGradient(0, base, 0, base - h);
            fill.addColorStop(0, "rgba(58, 168, 255, 0.65)");
            fill.addColorStop(1, "rgba(223, 246, 255, 0.85)");
          }
          canvas.globalAlpha = fade;
          canvas.fillStyle = fill;
          canvas.beginPath();
          canvas.moveTo(-w * 1.35, base);
          canvas.quadraticCurveTo(-w * 0.45 + wobble, base - h * 0.5, -w * 0.62 + sway, base - h);
          canvas.quadraticCurveTo(0, base - h - w * 0.7, w * 0.62 + sway, base - h);
          canvas.quadraticCurveTo(w * 0.45 - wobble, base - h * 0.5, w * 1.35, base);
          canvas.closePath(); canvas.fill();
          canvas.strokeStyle = "rgba(255, 255, 255, 0.75)"; canvas.lineWidth = 0.8; canvas.lineCap = "round";
          canvas.beginPath();
          for (let strand = -1; strand <= 1; strand += 1) {
            canvas.moveTo(strand * w * 0.5, base - 1);
            canvas.quadraticCurveTo(strand * w * 0.3 + Math.sin(effect.age * 30 + strand * 2) * 1.5, base - h * 0.5,
              strand * w * 0.35 + sway, base - h + 2);
          }
          canvas.stroke();
        }
        const foam = 1 + 0.12 * Math.sin(effect.age * 22);
        canvas.globalAlpha = 0.55 * fade;
        canvas.fillStyle = "#eaf9ff";
        canvas.beginPath(); canvas.ellipse(0, base, r * 1.3 * foam, r * 0.42 * foam, 0, 0, TAU); canvas.fill();
        canvas.globalAlpha = 0.7 * fade;
        canvas.strokeStyle = "#8fdcff"; canvas.lineWidth = 1;
        canvas.beginPath();
        canvas.ellipse(0, base, r * (1.5 + effect.age * 0.6), r * (0.5 + effect.age * 0.2), 0, 0, TAU);
        canvas.stroke();
        canvas.restore();
      }
    };
  }

  // 水花爆炸：地面水环 + 抛物线水冠 + 向上冲的水箭 + 水雾 + 白沫碎片 + 震屏。
  // scale 1 = 遨游/标枪的大爆炸；气贯长虹连锁用小档，否则 0.03s 一发会糊成一片白。
  function spawnSplash(services, x, y, radius, scale = 1, gold = false) {
    const palette = gold ? GOLDEN : WATER;
    services.createVisualEffect(createRippleVisual, { x, y, radius: radius * 1.25 });
    services.spawnParticleBurst({
      kind: "trident-v2-splash-crown", x, y, count: Math.round(6 + 20 * scale), colors: palette,
      minDiameter: 1.2, maxDiameter: 4, minSpeed: radius * 1.6, maxSpeed: radius * 6,
      initialRadius: radius * 0.2, life: 0.55, drag: 2.4, gravityY: 380,
      ...(scale >= 0.8 ? { ring: { color: gold ? "#fff4b8" : "#dff6ff", lineWidth: 2.2,
        startRadius: radius * 0.2, endRadius: radius * 1.15 } } : {})
    });
    services.spawnParticleBurst({
      kind: "trident-v2-splash-jets", x, y, count: Math.round(4 + 12 * scale), colors: palette, shape: "ellipse",
      minDiameter: 1.5, maxDiameter: 3, minLength: 3, maxLength: 7, minWidth: 1, maxWidth: 2,
      minSpeed: radius * 3, maxSpeed: radius * 7, directionAngle: -Math.PI / 2, directionSpread: 1.1,
      initialRotation: -Math.PI / 2, initialRadius: radius * 0.15, life: 0.6, drag: 1.2, gravityY: 520
    });
    if (scale >= 0.4) {
      services.spawnParticleBurst({
        kind: "trident-v2-splash-mist", x, y, count: Math.round(4 + 6 * scale), colors: ["#ffffff", "#dff6ff"],
        minDiameter: radius * 0.3, maxDiameter: radius * 0.6, minSpeed: radius * 0.6, maxSpeed: radius * 1.6,
        initialRadius: radius * 0.3, life: 0.6, drag: 3, opacity: 0.3,
        properties: { sizeScale: { overLife: [{ at: 0, value: 0.5 }, { at: 1, value: 1.6 }] } }
      });
    }
    services.spawnParticleBurst({
      kind: "trident-v2-splash-foam", x, y, count: Math.round(4 + 8 * scale), colors: ["#ffffff", "#eaf9ff"],
      shape: "rect", minDiameter: 1, maxDiameter: 2, minLength: 2, maxLength: 5, minWidth: 0.8, maxWidth: 1.6,
      minSpeed: radius * 2, maxSpeed: radius * 4.5, minRotationSpeed: 4, maxRotationSpeed: 12,
      initialRadius: radius * 0.2, life: 0.45, drag: 3, gravityY: 200
    });
    services.shakeArena({ intensity: 2 + 3 * scale, duration: 0.1 });
    services.playSound("ability", { cue: "explosion", intensity: 0.6 + 0.4 * scale });
  }

  // 波浪拍中目标：顺着浪向溅开的蓝白水沫。
  function spawnWaveSlap(services, x, y, angle) {
    services.spawnParticleBurst({
      kind: "trident-v2-wave-slap", x, y, count: 9, colors: WATER,
      minDiameter: 1, maxDiameter: 3, minSpeed: 40, maxSpeed: 150,
      directionAngle: angle, directionSpread: Math.PI * 0.9, life: 0.32, drag: 2.4, gravityY: 120,
      ring: { color: "#dff6ff", lineWidth: 1.2, startRadius: 2, endRadius: 11 }
    });
  }

  function spawnDebris(services, x, y, angle, count) {
    services.spawnParticleBurst({
      kind: "trident-v2-debris", x, y, count, colors: STONE, shape: "rect",
      minDiameter: 1.2, maxDiameter: 3.2, minLength: 1.5, maxLength: 3.6, minWidth: 1.2, maxWidth: 2.6,
      minSpeed: 60, maxSpeed: 220, directionAngle: angle, directionSpread: 2.2,
      minRotationSpeed: 6, maxRotationSpeed: 16, initialRadius: 2, life: 0.55, drag: 2.2, gravityY: 260
    });
  }

  function createWave(arena, x, y, angle, onHit) {
    const dx = Math.cos(angle), dy = Math.sin(angle);
    const speed = RULES.waveSpeed + (Math.random() * 2 - 1) * RULES.waveSpeedVariation;
    const wallDistance = arena.movementLimit(x, y, dx, dy, Math.hypot(arena.width, arena.height));
    const hitTargets = new Set();
    return {
      kind: "trident-v2-wave", combatKind: "projectile", attackTags: ["physical", "area"],
      lifecycle: "independent", life: wallDistance / speed + EPSILON,
      radius: RULES.waveBaseRadius, x, y, angle, traveled: 0, seed: hash(x * 0.37 + y * 0.71 + angle * 13),
      update({ entity, services }, dt) {
        const startX = entity.x, startY = entity.y;
        entity.traveled = Math.min(wallDistance, entity.traveled + speed * dt);
        entity.x = x + dx * entity.traveled;
        entity.y = y + dy * entity.traveled;
        entity.radius = RULES.waveBaseRadius + entity.traveled * RULES.waveGrowth;
        services.forEachEnemy((enemy) => {
          if (hitTargets.has(enemy.instanceId)) return;
          const reach = enemy.radius + entity.radius * 0.9;
          if (firstSegmentCircleContact(startX, startY, entity.x, entity.y, enemy.x, enemy.y, reach) === null) return;
          hitTargets.add(enemy.instanceId);
          if (!services.dealDamage(enemy, RULES.waveDamage)) return;
          const away = Math.hypot(entity.x - enemy.x, entity.y - enemy.y) || 1;
          spawnWaveSlap(services, enemy.x + (entity.x - enemy.x) / away * enemy.radius,
            enemy.y + (entity.y - enemy.y) / away * enemy.radius, angle);
          onHit();
        });
        if (entity.traveled < wallDistance - EPSILON) return;
        services.spawnParticleBurst({
          kind: "trident-v2-wave-break", x: entity.x, y: entity.y, count: 4, colors: WATER,
          minDiameter: 1, maxDiameter: 2.4, minSpeed: 30, maxSpeed: 90,
          directionAngle: angle + Math.PI, directionSpread: 2.4, life: 0.3, drag: 2.5
        });
        entity.entityActive = false;
      },
      draw({ entity }, canvas) { drawWave(entity, canvas); }
    };
  }

  function holdApply({ ball, effect, isRefresh }) {
    if (!isRefresh) {
      effect.savedVx = ball.storedVx != null ? ball.storedVx : ball.vx;
      effect.savedVy = ball.storedVy != null ? ball.storedVy : ball.vy;
    }
    ball.vx = 0; ball.vy = 0;
  }

  function createHoldEffect(id, duration, extra) {
    return Object.assign({
      id, visualType: "stun", duration, locksMovement: true, preventsAttack: true, pausesBehavior: true,
      clock: 0,
      onApply: holdApply,
      update({ ball, effect }, dt) { ball.vx = 0; ball.vy = 0; effect.clock += dt; },
      onExpire({ ball, effect }) {
        ball.vx = effect.savedVx; ball.vy = effect.savedVy;
        ball.storedVx = effect.savedVx; ball.storedVy = effect.savedVy;
      }
    }, extra);
  }

  function launchLift(effect) {
    const p = clamp(effect.clock / Math.max(EPSILON, effect.duration), 0, 1);
    if (p < LAUNCH_DROP) { const q = p / LAUNCH_DROP; return effect.peak * 4 * q * (1 - q); }
    const q = (p - LAUNCH_DROP) / (1 - LAUNCH_DROP);
    return effect.peak * (10 / RULES.surgeLaunchHeight) * 4 * q * (1 - q);
  }

  // 遨游挑飞：本体沿高抛物线离地（最高 110，贴近竞技场上沿时自动压低），
  // 上升时竖向拉长、落地时压扁回弹，再小弹一下；影子和托举水柱画在地面层。
  function createLaunchEffect() {
    return createHoldEffect(LAUNCH_ID, RULES.surgeLaunchDuration, {
      peak: RULES.surgeLaunchHeight, lift: 0, landed: false, dripTimer: 0,
      onApply(context) {
        holdApply(context);
        const { ball, effect, game, isRefresh } = context;
        if (isRefresh || !ball || !game) return;
        const room = ball.y - resolveArenaGeometry(game).top - ball.radius + 12;
        if (Number.isFinite(room)) effect.peak = clamp(room, 64, RULES.surgeLaunchHeight);
      },
      update({ ball, effect, services }, dt) {
        ball.vx = 0; ball.vy = 0;
        effect.clock += dt;
        effect.lift = launchLift(effect);
        effect.dripTimer -= dt;
        if (services && effect.lift > 6 && effect.dripTimer <= 0) {
          effect.dripTimer = 0.05;
          services.spawnParticleBurst({
            kind: "trident-v2-launch-drips", x: ball.x, y: ball.y - effect.lift + ball.radius * 0.6, count: 3,
            colors: WATER, minDiameter: 1, maxDiameter: 2.6, minSpeed: 10, maxSpeed: 50,
            directionAngle: Math.PI / 2, directionSpread: 1.4, initialRadius: ball.radius * 0.5,
            life: 0.4, drag: 0.6, gravityY: 420
          });
        }
        if (effect.landed || effect.clock < effect.duration * LAUNCH_DROP) return;
        effect.landed = true;
        if (!services) return;
        spawnSplash(services, ball.x, ball.y + ball.radius * 0.5, 18, 0.4);
        services.shakeArena({ intensity: 4, duration: 0.1 });
      },
      getRenderOffset({ effect }) { return { x: 0, y: -launchLift(effect) }; },
      getBodyDeform({ effect }) {
        const p = clamp(effect.clock / Math.max(EPSILON, effect.duration), 0, 1);
        if (p < LAUNCH_DROP) {
          const stretch = Math.abs(1 - 2 * p / LAUNCH_DROP);
          return { angle: -Math.PI / 2, stretch: 1 + 0.18 * stretch, squash: 1 - 0.1 * stretch };
        }
        const q = (p - LAUNCH_DROP) / (1 - LAUNCH_DROP);
        const k = (1 - q) * Math.cos(1.5 * Math.PI * q);
        return { angle: -Math.PI / 2, stretch: 1 - 0.22 * k, squash: 1 + 0.15 * k };
      },
      draw({ ball, effect }, canvas) {
        if (!ball || !(effect.lift > 4)) return;
        const spin = effect.clock * 14;
        canvas.save();
        canvas.lineCap = "round";
        for (let index = 0; index < 3; index += 1) {
          const start = spin + index * TAU / 3;
          canvas.globalAlpha = 0.7 - index * 0.15;
          canvas.strokeStyle = index === 0 ? "#ffffff" : "#8fdcff";
          canvas.lineWidth = 1.8 - index * 0.4;
          canvas.beginPath(); canvas.arc(ball.x, ball.y, ball.radius + 4 + index * 1.5, start, start + 1.2); canvas.stroke();
        }
        canvas.restore();
      }
    });
  }

  // 气贯长虹：独立实体沿拍击方向一路连锁到场外。伤害判定与本体后续状态无关。
  // band 只是给虹带视效记路径点，不参与判定。
  function createRainbowChain(x, y, angle, band) {
    return {
      kind: "trident-v2-rainbow", combatKind: "skill", attackTags: ["physical", "area"],
      lifecycle: "independent", indestructible: true, drawLayer: "background",
      life: RULES.rainbowMaxLinks * RULES.rainbowInterval + 1, x, y, angle, timer: 0, links: 0,
      update({ entity, game, services }, dt) {
        entity.timer += dt;
        const arena = resolveArenaGeometry(game);
        while (entity.entityActive !== false && entity.timer + EPSILON >= 0) {
          entity.timer -= RULES.rainbowInterval;
          entity.links += 1;
          const cx = entity.x, cy = entity.y;
          spawnSplash(services, cx, cy, RULES.rainbowRadius, 0.35);
          services.createVisualEffect(createGeyserVisual, { x: cx, y: cy, height: 30, width: 8 });
          services.forEachEnemy((enemy) => {
            if (Math.hypot(enemy.x - cx, enemy.y - cy) <= RULES.rainbowRadius + enemy.radius) {
              services.dealDamage(enemy, RULES.rainbowDamage);
            }
          });
          const link = RULES.rainbowLink + (Math.random() * 2 - 1) * RULES.rainbowLinkJitter;
          const heading = entity.angle + (Math.random() * 2 - 1) * RULES.rainbowAngleJitter;
          entity.x += Math.cos(heading) * link;
          entity.y += Math.sin(heading) * link;
          const inside = arena.contains(entity.x, entity.y, 0);
          if (band) band.points.push(inside ? { x: entity.x, y: entity.y } : arena.clampPoint(entity.x, entity.y, 0));
          if (!inside || entity.links >= RULES.rainbowMaxLinks) {
            if (band) band.done = true;
            entity.entityActive = false; entity.life = 0;
          }
        }
      },
      draw() {}
    };
  }

  // 碧蓝绿鳞甲：整球铺一层交错的 U 形鳞片，一道高光沿对角线周期性扫过，读作"闪闪发亮"。
  // tight（0..1）= 鳞片收紧的程度：遨游时 1（细密、泛白），游龙时 0.5。
  // twist = 鳞纹相对光照的转角：扭身、旋舞时鳞片跟着转，高光留在原处，身体才有体积感。
  function drawScaleArmor(canvas, ball, time, tight, twist = 0) {
    const { x, y, radius: r } = ball;
    canvas.save();
    canvas.beginPath(); canvas.arc(x, y, r, 0, TAU); canvas.clip();
    let fill = ball.color;
    if (typeof canvas.createRadialGradient === "function") {
      fill = canvas.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
      fill.addColorStop(0, tight > 0.5 ? "#e4fff8" : "#a8f9e4");
      fill.addColorStop(0.45, "#1fc9a8");
      fill.addColorStop(1, "#08707e");
    }
    canvas.fillStyle = fill;
    canvas.fillRect(x - r, y - r, r * 2, r * 2);
    canvas.save();
    if (twist) { canvas.translate(x, y); canvas.rotate(twist); canvas.translate(-x, -y); }
    const cell = lerp(6.4, 4.4, tight), rowStep = cell * 0.62;
    canvas.lineWidth = lerp(0.8, 0.6, tight);
    let row = 0;
    for (let cy = y - r - cell; cy <= y + r; cy += rowStep, row += 1) {
      for (let cx = x - r - (row % 2 ? cell / 2 : 0); cx <= x + r + cell; cx += cell) {
        if (Math.hypot(cx - x, cy - y) > r + cell) continue;
        const sweep = Math.sin(time * 2.6 - (cx - x) * 0.21 - (cy - y) * 0.29);
        if (sweep > 0.5) {
          canvas.fillStyle = `rgba(236, 255, 250, ${((sweep - 0.5) * (1.1 + tight * 0.6)).toFixed(3)})`;
          canvas.beginPath(); canvas.arc(cx, cy, cell / 2, 0, Math.PI); canvas.fill();
        }
        canvas.strokeStyle = tight > 0.5 ? "rgba(6, 84, 96, 0.9)" : "rgba(6, 84, 96, 0.62)";
        canvas.beginPath(); canvas.arc(cx, cy, cell / 2, 0, Math.PI); canvas.stroke();
        canvas.strokeStyle = "rgba(190, 255, 240, 0.42)";
        canvas.beginPath(); canvas.arc(cx, cy - 0.8, cell / 2 - 0.9, 0.5, Math.PI - 0.5); canvas.stroke();
      }
    }
    canvas.restore();
    for (let glint = 0; glint < 3; glint += 1) {
      const phase = time * 1.7 + glint * 2.1;
      const alpha = Math.max(0, Math.sin(phase * 2.3));
      if (alpha <= 0.05) continue;
      const gx = x + Math.cos(phase * 0.6 + glint) * r * 0.55, gy = y + Math.sin(phase * 0.8 + glint * 2) * r * 0.55;
      const size = 1.2 + alpha * 2.2;
      canvas.fillStyle = `rgba(255, 255, 255, ${(alpha * 0.9).toFixed(3)})`;
      canvas.beginPath();
      canvas.moveTo(gx - size, gy); canvas.lineTo(gx, gy - size * 0.3); canvas.lineTo(gx + size, gy);
      canvas.lineTo(gx, gy + size * 0.3); canvas.closePath();
      canvas.moveTo(gx, gy - size); canvas.lineTo(gx + size * 0.3, gy); canvas.lineTo(gx, gy + size);
      canvas.lineTo(gx - size * 0.3, gy); canvas.closePath();
      canvas.fill();
    }
    if (tight > 0.5) {
      // 遨游时鳞甲收紧，边缘一圈水光。
      canvas.strokeStyle = "rgba(234, 255, 251, 0.75)"; canvas.lineWidth = 1;
      canvas.beginPath(); canvas.arc(x, y, r - 1.2, 0, TAU); canvas.stroke();
    }
    canvas.restore();
    canvas.save();
    canvas.strokeStyle = OUTLINE;
    canvas.lineWidth = 1;
    canvas.beginPath(); canvas.arc(x, y, r, 0, TAU); canvas.stroke();
    canvas.restore();
  }

  // ---- 灭霸大刀同款扫掠缎带 ----
  // 每帧在矛上取一条线段 A→B 留在世界坐标里，相邻两帧连成半透明四边形；
  // 一帧转得太多就在两帧之间内插，跳变离谱（脱手、瞬移）就断开重起一条。
  function createRibbon(life, palette, edges) { return { life, palette, edges, samples: [], last: null }; }
  function ageRibbon(ribbon, dt) {
    for (const sample of ribbon.samples) sample.age += dt;
    while (ribbon.samples.length > 0 && ribbon.samples[0].age >= ribbon.life) ribbon.samples.shift();
  }
  function cutRibbon(ribbon) { ribbon.last = null; }
  function ribbonSegment(frame, age, brk) {
    const dx = Math.cos(frame.angle), dy = Math.sin(frame.angle);
    return { ax: frame.gx + dx * frame.u0 - dy * frame.v0, ay: frame.gy + dy * frame.u0 + dx * frame.v0,
      bx: frame.gx + dx * frame.u1 - dy * frame.v1, by: frame.gy + dy * frame.u1 + dx * frame.v1, age, brk };
  }
  function feedRibbon(ribbon, frame, dt) {
    const last = ribbon.last;
    ribbon.last = frame;
    const turn = last ? wrapAngle(frame.angle - last.angle) : 0;
    const jump = last ? Math.hypot(frame.gx - last.gx, frame.gy - last.gy) : 0;
    if (!last || Math.abs(turn) > 2.5 || jump > 40) {
      ribbon.samples.push(ribbonSegment(frame, 0, true));
    } else {
      const steps = clamp(Math.ceil(Math.max(Math.abs(turn) / 0.15, jump / 6)), 1, 12);
      for (let step = 1; step <= steps; step += 1) {
        const k = step / steps;
        ribbon.samples.push(ribbonSegment({
          gx: lerp(last.gx, frame.gx, k), gy: lerp(last.gy, frame.gy, k), angle: last.angle + turn * k,
          u0: lerp(last.u0, frame.u0, k), u1: lerp(last.u1, frame.u1, k),
          v0: lerp(last.v0, frame.v0, k), v1: lerp(last.v1, frame.v1, k)
        }, dt * (1 - k), false));
      }
    }
    while (ribbon.samples.length > 64) ribbon.samples.shift();
  }
  function drawRibbon(canvas, ribbon) {
    const samples = ribbon.samples, palette = ribbon.palette;
    if (samples.length < 2) return;
    canvas.save();
    const opacity = canvas.globalAlpha * (palette.strength == null ? 1 : palette.strength);
    canvas.lineCap = "round"; canvas.lineJoin = "round";
    for (let index = 1; index < samples.length; index += 1) {
      const next = samples[index];
      if (next.brk) continue;
      const prev = samples[index - 1];
      const fade = (1 - clamp((prev.age + next.age) / 2 / ribbon.life, 0, 1)) ** 2;
      if (fade <= 0.001) continue;
      canvas.globalAlpha = 0.18 * fade * opacity;
      canvas.fillStyle = palette.fill;
      canvas.beginPath();
      canvas.moveTo(prev.ax, prev.ay); canvas.lineTo(prev.bx, prev.by);
      canvas.lineTo(next.bx, next.by); canvas.lineTo(next.ax, next.ay); canvas.closePath();
      canvas.fill();
      // 外缘 40% 再叠一层亮带，像刀光的锋口。
      canvas.globalAlpha = 0.3 * fade * opacity;
      canvas.fillStyle = palette.band;
      canvas.beginPath();
      canvas.moveTo(lerp(prev.ax, prev.bx, 0.6), lerp(prev.ay, prev.by, 0.6)); canvas.lineTo(prev.bx, prev.by);
      canvas.lineTo(next.bx, next.by); canvas.lineTo(lerp(next.ax, next.bx, 0.6), lerp(next.ay, next.by, 0.6));
      canvas.closePath(); canvas.fill();
      canvas.globalAlpha = Math.min(1, 0.7 * fade * opacity);
      canvas.strokeStyle = palette.edge; canvas.lineWidth = palette.width == null ? 0.8 : palette.width;
      canvas.beginPath();
      canvas.moveTo(prev.bx, prev.by); canvas.lineTo(next.bx, next.by);
      if (ribbon.edges === "both") { canvas.moveTo(prev.ax, prev.ay); canvas.lineTo(next.ax, next.ay); }
      canvas.stroke();
    }
    canvas.restore();
  }

  // 标枪脱手后，一道水链从身侧连到矛尾。
  function drawTether(canvas, hx, hy, tx, ty, time, strength) {
    const dx = tx - hx, dy = ty - hy, length = Math.hypot(dx, dy);
    if (length < 4 || strength <= 0) return;
    const nx = -dy / length, ny = dx / length;
    const segments = clamp(Math.round(length / 14), 4, 24);
    canvas.save();
    canvas.lineCap = "round"; canvas.lineJoin = "round";
    canvas.globalAlpha = strength;
    for (const [style, width, phase] of [["rgba(58, 168, 255, 0.35)", 2.6, 0], ["rgba(223, 246, 255, 0.8)", 0.9, 1.7]]) {
      canvas.strokeStyle = style; canvas.lineWidth = width;
      canvas.beginPath(); canvas.moveTo(hx, hy);
      for (let index = 1; index <= segments; index += 1) {
        const t = index / segments;
        const wave = Math.sin(t * length * 0.12 - time * 18 + phase) * 2.2 * Math.sin(Math.PI * t);
        canvas.lineTo(hx + dx * t + nx * wave, hy + dy * t + ny * wave);
      }
      canvas.stroke();
    }
    canvas.restore();
  }
  // 遨游时矛尖破开的艏浪。
  function drawBowWave(canvas, pose, time, maxed) {
    const pulse = 0.5 + 0.5 * Math.sin(time * 30);
    canvas.save();
    canvas.translate(pose.x, pose.y);
    canvas.rotate(pose.angle);
    canvas.lineCap = "round";
    for (let layer = 0; layer < (maxed ? 3 : 2); layer += 1) {
      canvas.globalAlpha = (maxed ? 0.85 : 0.55) - layer * 0.2;
      canvas.strokeStyle = layer === 0 ? "#ffffff" : "#8fdcff";
      canvas.lineWidth = 1.8 - layer * 0.4;
      canvas.beginPath(); canvas.arc(-8 - layer * 4, 0, 9 + layer * 3 + pulse, -0.95, 0.95); canvas.stroke();
    }
    canvas.restore();
  }

  const PIN_ID = "trident-v2-pin";
  const PIN_BASE = 6; // 钉刺效果的名义时长；实际解除由标枪流程掌控，按目标眩晕抗性折算。

  const tridentV2Definition = {
    id: "tridentV2", name: "三叉戟V2", englishName: "Trident V2", color: "#1fc9a8",
    rosterType: "elite",
    description: "33%减伤 / 50%眩晕抗性 / 刺击10+十道波浪 / 每三击蓄力横扫 / 潮汐满槽遨游冲锋挑飞 / 远距标枪钉墙回拉 / 受伤蓄怒气贯长虹 / 贴身触发游龙5秒",
    stats: { radius: 15, speed: RULES.baseSpeed, maxHp: 100 },
    createBehavior(services) {
      let weapon = null, free = null, jav = null;
      let mode = "idle", modeTime = 0, actionTimer = RULES.actionGap;
      let aim = 0, thrusts = 0, tide = 0, rage = 0;
      let javelinCooldown = 3, dragonCooldown = 4, dragonPending = false;
      let speedNow = RULES.baseSpeed, speedFrom = RULES.baseSpeed, recoverDuration = 0.3;
      let struck = false, wavesFired = 0, surgeMaxed = false, trailTimer = 0;
      let orbit = 0, spin = 0;
      const surgeHits = new Map();
      let dragonContacts = new Set(), sampledDragonContacts = new Set();
      // ---- 纯表演状态：不进入任何判定 ----
      let surgeTrail = null, ghost = null, releaseAt = 0, quake = null;
      let surgeShakeTimer = 0, dragonSprayTimer = 0;
      const look = { key: null, from: null, start: 0, duration: 0, last: null, time: null, tip: null, rel: null };
      // 武器联动：显示角度带惯性追随判定角，矛杆挠曲、叉头摆动、矛轴自转、侧齿张合、尾穗摆荡各自是一根弹簧。
      const rig = { angle: null, vel: 0, bend: 0, bendV: 0, tilt: 0, tiltV: 0, roll: 0, rollV: 0, flare: 0,
        tassel: null };
      const ribbons = {
        gold: createRibbon(0.16, RIBBON_GOLD, "b"),
        blade: createRibbon(0.14, RIBBON_WATER, "b"),
        head: createRibbon(0.12, RIBBON_WATER, "both"),
        dragonTip: createRibbon(0.105, RIBBON_DRAGON_TIP, "b"),
        dragonButt: createRibbon(0.085, RIBBON_DRAGON_BUTT, "b")
      };
      const ribbonList = Object.values(ribbons);

      function setSpeed(value) {
        speedNow = value;
        services.setSpeedMultiplier(value / RULES.baseSpeed);
      }
      function begin(next) {
        mode = next; modeTime = 0; struck = false; wavesFired = 0; speedFrom = speedNow;
      }
      function finish() { mode = "idle"; modeTime = 0; actionTimer = RULES.actionGap; }
      function recover(duration) { begin("recover"); recoverDuration = duration; }
      function tick(map, dt) {
        for (const [key, left] of map) { if (left - dt <= 0) map.delete(key); else map.set(key, left - dt); }
      }
      // 握点在瞄准方向的左侧，所以要多偏一个 asin(side/d)，矛身的延长线才真正穿过目标。
      function aimAt(ball, target) {
        const distance = Math.hypot(target.x - ball.x, target.y - ball.y);
        if (distance < EPSILON) return aim;
        return Math.atan2(target.y - ball.y, target.x - ball.x) +
          Math.asin(Math.min(0.95, (ball.radius + 3) / distance));
      }

      // 判定用的握持参数：握点侧偏 side、前探 reach、握点到矛尾 back，以及矛的朝向。
      function heldParams(ball, angleOverride) {
        let angle = angleOverride === undefined ? aim : angleOverride;
        let side = ball.radius + 3, reach = 0;
        if (angleOverride !== undefined) {
          // 标枪回手后的甩击：只换角度。
        } else if (mode === "thrust") {
          const strikeAt = RULES.thrustWindup, recoverAt = strikeAt + RULES.thrustStrike;
          if (modeTime < strikeAt) reach = -7 * smooth(modeTime / strikeAt);
          else if (modeTime < recoverAt) reach = lerp(-7, 12, (modeTime - strikeAt) / RULES.thrustStrike);
          else reach = 12 * (1 - smooth((modeTime - recoverAt) / RULES.thrustRecover));
        } else if (mode === "sweep") {
          const cock = RULES.sweepArc / 2 + 0.25, swingAt = RULES.sweepWindup, endAt = swingAt + RULES.sweepSwing;
          if (modeTime < swingAt) angle = aim - cock * smooth(modeTime / (swingAt * 0.6));
          else if (modeTime < endAt) angle = aim + lerp(-cock, cock, (modeTime - swingAt) / RULES.sweepSwing);
          else angle = aim + cock * (1 - smooth((modeTime - endAt) / RULES.sweepRecover));
        } else if (mode === "surge") {
          const blend = smooth(modeTime / 0.25);
          side *= 1 - blend;
          reach = (ball.radius + RULES.surgeReach - (LENGTH - GRIP_BACK)) * blend;
        } else if (mode === "javelin") {
          reach = -12 * smooth(modeTime / RULES.javelinWindup);
        } else if (mode === "rainbow") {
          const slamAt = RULES.rainbowRaise, endAt = slamAt + RULES.rainbowSlam;
          const settle = 1 - smooth((modeTime - endAt) / RULES.rainbowRecover);
          if (modeTime < slamAt) { angle = aim - 2.3 * smooth(modeTime / slamAt); reach = -4 * smooth(modeTime / slamAt); }
          else if (modeTime < endAt) { angle = aim + lerp(-2.3, 0.12, (modeTime - slamAt) / RULES.rainbowSlam); reach = 6; }
          else { angle = aim + 0.12 * settle; reach = 6 * settle; }
        }
        return { angle, side, reach, back: GRIP_BACK };
      }
      // 由握持参数和本体中心拼出整把矛（x,y 为中央矛尖）；dragonBlend 非空时握点滑向公转位并改由自转定向。
      function composePose(cx, cy, radius, params, dragonBlend) {
        let { angle, back } = params;
        let dx = Math.cos(angle), dy = Math.sin(angle);
        let gx = cx + dy * params.side + dx * params.reach, gy = cy - dx * params.side + dy * params.reach;
        if (dragonBlend !== null) {
          gx = lerp(gx, cx + Math.cos(orbit) * (radius + 6), dragonBlend);
          gy = lerp(gy, cy + Math.sin(orbit) * (radius + 6), dragonBlend);
          back = lerp(GRIP_BACK, LENGTH / 2, dragonBlend);
          angle = spin; dx = Math.cos(angle); dy = Math.sin(angle);
        }
        return { x: gx + dx * (LENGTH - back), y: gy + dy * (LENGTH - back), angle,
          buttX: gx - dx * back, buttY: gy - dy * back, gripX: gx, gripY: gy, back };
      }
      // 纯函数：判定用的矛姿态。draw 走另一套表演姿态，但两者在出手瞬间重合。
      function heldPose(ball, angleOverride) {
        return composePose(ball.x, ball.y, ball.radius, heldParams(ball, angleOverride),
          mode === "dragon" && angleOverride === undefined ? smooth(modeTime / 0.3) : null);
      }
      function weaponPose(ball) { return free || heldPose(ball); }
      function pickPose(pose) { return { x: pose.x, y: pose.y, angle: pose.angle }; }

      // ---- 表演层 ----
      // 叠加在判定姿态上的动作设计：蓄力颤抖、出手过冲、收势回弹、待机呼吸。
      function displayParams(ball, time) {
        const params = heldParams(ball);
        const r = ball.radius;
        const tremble = (amount) => Math.sin(time * 70) * amount;
        if (mode === "thrust") {
          const strikeAt = RULES.thrustWindup, recoverAt = strikeAt + RULES.thrustStrike;
          if (modeTime < strikeAt) {
            const u = modeTime / strikeAt;
            params.reach = -8 * easeOut(u) + tremble(0.6 * u);
            params.side = r + 3 + 1.5 * easeOut(u);
          } else if (modeTime < recoverAt) {
            params.reach = lerp(-8, 14, easeOut((modeTime - strikeAt) / RULES.thrustStrike));
          } else {
            const w = clamp((modeTime - recoverAt) / RULES.thrustRecover, 0, 1);
            params.reach = 14 * (1 - smooth(w)) - 3 * Math.sin(Math.PI * w);
          }
        } else if (mode === "sweep") {
          const cock = RULES.sweepArc / 2 + 0.25, swingAt = RULES.sweepWindup, endAt = swingAt + RULES.sweepSwing;
          if (modeTime < swingAt) {
            const u = modeTime / swingAt;
            params.angle = aim - (cock + 0.25) * easeOut(u / 0.6);
            params.reach = -5 * easeOut(u / 0.6);
            if (u > 0.6) params.angle += tremble(0.03 * (u - 0.6) / 0.4);
          } else if (modeTime < endAt) {
            const v = (modeTime - swingAt) / RULES.sweepSwing;
            params.angle = aim + lerp(-cock - 0.25, cock + 0.3, v);
            params.reach = 6 * Math.sin(Math.PI * v);
          } else {
            const w = clamp((modeTime - endAt) / RULES.sweepRecover, 0, 1);
            params.angle = aim + (cock + 0.3) * Math.exp(-5 * w) * Math.cos(2.2 * Math.PI * w);
          }
        } else if (mode === "surge") {
          params.angle += Math.sin(time * 55) * 0.025 * (surgeMaxed ? 2 : 1);
        } else if (mode === "javelin") {
          const u = clamp(modeTime / RULES.javelinWindup, 0, 1);
          params.reach = -14 * easeOut(u);
          params.side = lerp(r + 3, r + 7, easeOut(u));
          if (u > 0.7) params.angle += tremble(0.035 * (u - 0.7) / 0.3);
        } else if (mode === "rainbow") {
          const slamAt = RULES.rainbowRaise, endAt = slamAt + RULES.rainbowSlam;
          if (modeTime < slamAt) {
            const u = modeTime / slamAt;
            params.angle = aim - 2.45 * easeOut(u); params.reach = -4 * easeOut(u);
          } else if (modeTime < endAt) {
            const v = (modeTime - slamAt) / RULES.rainbowSlam;
            params.angle = aim + lerp(-2.45, 0.2, easeIn(v)); params.reach = 7 * easeIn(v);
          } else {
            const w = clamp((modeTime - endAt) / RULES.rainbowRecover, 0, 1);
            params.angle = aim + 0.2 * Math.exp(-4 * w) * Math.cos(3 * Math.PI * w);
            params.reach = 7 * (1 - smooth(w));
          }
        } else if (mode === "recover") {
          // 收势挽个枪花：矛头向外一甩再归位。
          const u = clamp(modeTime / Math.max(EPSILON, recoverDuration), 0, 1);
          params.angle = aim - 1.1 * Math.sin(Math.PI * u);
          params.reach = 6 * Math.sin(Math.PI * u);
        } else if (mode === "idle") {
          params.angle += Math.sin(time * 2.1) * 0.06;
          params.reach += Math.sin(time * 1.4 + 1) * 1.2;
        }
        return params;
      }

      // 气贯长虹的小跳：举矛时离地，拍下时砸回地面。
      function hopHeight() {
        if (mode !== "rainbow") return 0;
        const slamAt = RULES.rainbowRaise, endAt = slamAt + RULES.rainbowSlam;
        if (modeTime < slamAt) return 14 * easeOut((modeTime / slamAt - 0.2) / 0.45);
        if (modeTime < endAt) { const v = (modeTime - slamAt) / RULES.rainbowSlam; return 14 * (1 - v * v); }
        return 0;
      }

      // 本体的绘制中心：跟着自身的小跳和身上状态的渲染位移（比如被别人挑飞）。
      function bodyAnchor(ball, game) {
        let x = ball.x, y = ball.y - hopHeight();
        if (ball.effects instanceof Map) {
          for (const effect of ball.effects.values()) {
            if (!effect || effect.visualActive === false || typeof effect.getRenderOffset !== "function") continue;
            try {
              const offset = effect.getRenderOffset({ ball, effect, game, services: effect.services || null });
              if (offset && Number.isFinite(offset.x)) x += offset.x;
              if (offset && Number.isFinite(offset.y)) y += offset.y;
            } catch (_error) {
              // 纯表演，读不到位移就按原位画。
            }
          }
        }
        return { x, y };
      }

      // 当前要画的矛：动作切换时从上一帧的样子平滑过渡，脱手瞬间直接切。
      function presentPose(owner, anchor, time) {
        const key = free ? "free" : mode;
        let target;
        if (free) {
          const dx = Math.cos(free.angle), dy = Math.sin(free.angle);
          target = { gx: free.x - dx * (LENGTH - GRIP_BACK), gy: free.y - dy * (LENGTH - GRIP_BACK),
            angle: free.angle, back: GRIP_BACK };
        } else {
          const params = displayParams(owner, time);
          const pose = composePose(anchor.x, anchor.y, owner.radius, params,
            mode === "dragon" ? smooth(modeTime / 0.3) : null);
          target = { gx: pose.gripX, gy: pose.gripY, angle: pose.angle, back: pose.back };
        }
        if (key !== look.key) {
          if (look.last) {
            look.from = { rx: look.last.gx - look.last.ax, ry: look.last.gy - look.last.ay,
              angle: look.last.angle, back: look.last.back };
            look.duration = key === "free" ? 0 : look.key === "free" ? 0.22
              : look.key === "surge" || look.key === "dragon" ? 0.3 : 0.16;
            look.start = time;
          }
          look.key = key;
        }
        let shown = target;
        if (look.from && time - look.start < look.duration) {
          const k = smooth((time - look.start) / look.duration);
          shown = {
            gx: lerp(anchor.x + look.from.rx, target.gx, k), gy: lerp(anchor.y + look.from.ry, target.gy, k),
            angle: look.from.angle + wrapAngle(target.angle - look.from.angle) * k,
            back: lerp(look.from.back, target.back, k)
          };
        }
        look.last = { ...shown, ax: anchor.x, ay: anchor.y };
        const dx = Math.cos(shown.angle), dy = Math.sin(shown.angle);
        const pose = { x: shown.gx + dx * (LENGTH - shown.back), y: shown.gy + dy * (LENGTH - shown.back),
          angle: shown.angle, buttX: shown.gx - dx * shown.back, buttY: shown.gy - dy * shown.back,
          gripX: shown.gx, gripY: shown.gy, back: shown.back };
        look.tip = { x: pose.x, y: pose.y };
        return pose;
      }

      function feedRibbons(pose, anchor, dt) {
        for (const ribbon of ribbonList) ageRibbon(ribbon, dt);
        const tipU = LENGTH - pose.back;
        const frame = (u0, u1, v0, v1) => ({ gx: pose.gripX, gy: pose.gripY, angle: pose.angle, u0, u1, v0, v1 });
        const relX = pose.x - anchor.x, relY = pose.y - anchor.y;
        const tipSpeed = look.rel ? Math.hypot(relX - look.rel.x, relY - look.rel.y) / dt : 0;
        look.rel = { x: relX, y: relY };
        // 矛头相对身体甩得够快才拖出缎带：刺出、横扫、拍击各自都有，待机晃动不会有。
        if (!free && mode !== "dragon" && tipSpeed > 240) feedRibbon(ribbons.head, frame(tipU - 3, tipU - 3, -3, 3), dt);
        else cutRibbon(ribbons.head);
        const swinging = (mode === "sweep" && modeTime >= RULES.sweepWindup - 0.02 &&
          modeTime < RULES.sweepWindup + RULES.sweepSwing + 0.04) || (!!jav && jav.phase === "fling");
        if (swinging) feedRibbon(ribbons.blade, frame(9, tipU, 0, 0), dt);
        else cutRibbon(ribbons.blade);
        const slamAt = RULES.rainbowRaise, endAt = slamAt + RULES.rainbowSlam;
        if (mode === "rainbow" && modeTime >= slamAt - 0.03 && modeTime < endAt + 0.05) {
          feedRibbon(ribbons.gold, frame(0, tipU, 0, 0), dt);
        } else cutRibbon(ribbons.gold);
        if (mode === "dragon" && !free) {
          feedRibbon(ribbons.dragonTip, frame(tipU - 17, tipU, 0, 0), dt);
          feedRibbon(ribbons.dragonButt, frame(-pose.back + 13, -pose.back, 0, 0), dt);
        } else { cutRibbon(ribbons.dragonTip); cutRibbon(ribbons.dragonButt); }
      }

      // 阻尼弹簧一步：返回新的 [值, 速度]。stiffness 为 ωn²，damping 为 2ζωn。
      function spring(value, velocity, target, stiffness, damping, dt) {
        velocity += ((target - value) * stiffness - velocity * damping) * dt;
        return [value + velocity * dt, velocity];
      }
      // 武器的二级运动：判定姿态不动，只改显示。握点固定，绕握点的角度带惯性过冲；
      // 角速度带动矛杆反向挠曲、叉头甩鞭；各招式驱动矛轴自转和侧齿张合。
      function updateRig(pose, owner, dt, time) {
        const held = !free;
        if (rig.angle === null || dt <= 0 || !held) {
          if (rig.angle !== null && dt > 0) rig.vel = wrapAngle(pose.angle - rig.angle) / dt;
          rig.angle = pose.angle;
          if (!held) rig.vel *= 0.5;
        } else {
          // ωn≈60、ζ≈0.5：大幅挥动收势时会甩过头再弹回。卡顿帧按 1/120 秒分步，避免弹簧发散。
          const steps = Math.ceil(dt * 120), h = dt / steps;
          for (let step = 0; step < steps; step += 1) {
            rig.vel += (wrapAngle(pose.angle - rig.angle) * 3600 - rig.vel * 62) * h;
            rig.angle = wrapAngle(rig.angle + rig.vel * h);
          }
          const lag = wrapAngle(pose.angle - rig.angle);
          if (Math.abs(lag) > 1.2) rig.angle = pose.angle - Math.sign(lag) * 1.2;
        }
        const omega = clamp(rig.vel, -40, 40);
        if (dt > 0) {
          const steps = Math.ceil(dt * 120), h = dt / steps;
          for (let step = 0; step < steps; step += 1) {
            [rig.bend, rig.bendV] = spring(rig.bend, rig.bendV, clamp(-omega * 0.13, -4.5, 4.5), 900, 26, h);
            [rig.tilt, rig.tiltV] = spring(rig.tilt, rig.tiltV, clamp(-omega * 0.02, -0.45, 0.45), 1600, 22, h);
          }
          // 扎住时整根杆像被拨过的弦一样嗡鸣，矛尖与矛尾不动。
          if (jav && jav.phase === "pinned") rig.bend += Math.sin(time * 62) * 1.1;
          else if (jav && jav.phase === "stuck") rig.bend += Math.sin(time * 75) * 3.2 * clamp(jav.timer / RULES.javelinStuck, 0, 1);
          let spinRate = 0;
          if (jav && jav.phase === "flight") spinRate = 34;
          else if (jav && jav.phase === "return") spinRate = -22;
          else if (mode === "dragon" && held) spinRate = 14;
          else if (mode === "surge" && held) spinRate = surgeMaxed ? 16 : 7;
          else if (mode === "sweep" && modeTime >= RULES.sweepWindup && modeTime < RULES.sweepWindup + RULES.sweepSwing) spinRate = 20;
          if (spinRate !== 0) { rig.rollV = spinRate; rig.roll += spinRate * dt; }
          else {
            const rest = Math.round(rig.roll / Math.PI) * Math.PI;
            for (let left = dt; left > 1e-9; left -= 1 / 120) {
              [rig.roll, rig.rollV] = spring(rig.roll, rig.rollV, rest, 500, 18, Math.min(left, 1 / 120));
            }
          }
          let flare = 0;
          if (mode === "thrust") {
            const strikeAt = RULES.thrustWindup;
            flare = modeTime < strikeAt ? -0.5 * (modeTime / strikeAt) : modeTime < strikeAt + RULES.thrustStrike + 0.08 ? 1 : 0;
          } else if (mode === "rainbow") flare = modeTime >= RULES.rainbowRaise ? 1 : -0.3;
          else if (jav && jav.phase === "flight") flare = -0.7;
          else if (mode === "javelin") flare = -0.5 * clamp(modeTime / RULES.javelinWindup, 0, 1);
          rig.flare = lerp(rig.flare, flare, Math.min(1, dt * 16));
        }
        const dx = Math.cos(rig.angle), dy = Math.sin(rig.angle), tipU = LENGTH - pose.back;
        const shown = { ...pose, angle: rig.angle,
          x: pose.gripX + dx * tipU, y: pose.gripY + dy * tipU,
          buttX: pose.gripX - dx * pose.back, buttY: pose.gripY - dy * pose.back };
        updateTassel(shown, dt);
        return shown;
      }
      // 尾穗：挂在矛尾的四节链，世界坐标下自由摆荡，长度约束逐节拉回。
      const TASSEL_LINK = 3.2;
      function updateTassel(pose, dt) {
        const dx = Math.cos(pose.angle), dy = Math.sin(pose.angle);
        const hx = pose.buttX - dx * 2.5, hy = pose.buttY - dy * 2.5;
        if (!rig.tassel || dt <= 0) {
          if (!rig.tassel) {
            rig.tassel = [];
            for (let index = 0; index <= 4; index += 1) {
              const x = hx - dx * TASSEL_LINK * index, y = hy - dy * TASSEL_LINK * index;
              rig.tassel.push({ x, y, px: x, py: y });
            }
          }
          return;
        }
        const nodes = rig.tassel;
        nodes[0].x = hx; nodes[0].y = hy; nodes[0].px = hx; nodes[0].py = hy;
        for (let index = 1; index < nodes.length; index += 1) {
          const node = nodes[index];
          const vx = (node.x - node.px) * 0.9, vy = (node.y - node.py) * 0.9;
          node.px = node.x; node.py = node.y;
          // 轻微地往矛轴反方向垂：俯视视角下没有重力，只给一点回正。
          node.x += vx - dx * 1.5 * dt; node.y += vy - dy * 1.5 * dt;
        }
        for (let pass = 0; pass < 3; pass += 1) {
          for (let index = 1; index < nodes.length; index += 1) {
            const a = nodes[index - 1], b = nodes[index];
            const ex = b.x - a.x, ey = b.y - a.y, d = Math.hypot(ex, ey) || EPSILON;
            const k = (d - TASSEL_LINK) / d;
            if (index === 1) { b.x -= ex * k; b.y -= ey * k; }
            else { a.x += ex * k * 0.5; a.y += ey * k * 0.5; b.x -= ex * k * 0.5; b.y -= ey * k * 0.5; }
          }
        }
      }
      function drawTassel(canvas) {
        const nodes = rig.tassel;
        if (!nodes) return;
        canvas.save();
        canvas.lineCap = "round"; canvas.lineJoin = "round";
        for (const [style, width] of [["#0d5f66", 2.1], ["#2fd0c0", 1.2]]) {
          canvas.strokeStyle = style; canvas.lineWidth = width;
          canvas.beginPath(); canvas.moveTo(nodes[0].x, nodes[0].y);
          for (let index = 1; index < nodes.length; index += 1) canvas.lineTo(nodes[index].x, nodes[index].y);
          canvas.stroke();
        }
        // 节点上的小金环就是“联轴”，末端缀一颗水珠。
        canvas.fillStyle = "#ffd23e"; canvas.strokeStyle = "#7a4c08"; canvas.lineWidth = 0.5;
        for (let index = 1; index < nodes.length - 1; index += 1) {
          canvas.beginPath(); canvas.arc(nodes[index].x, nodes[index].y, 0.8, 0, TAU); canvas.fill(); canvas.stroke();
        }
        const end = nodes[nodes.length - 1];
        canvas.fillStyle = "rgba(143, 220, 255, 0.95)"; canvas.strokeStyle = "#1c6fa8";
        canvas.beginPath(); canvas.arc(end.x, end.y, 1.3, 0, TAU); canvas.fill(); canvas.stroke();
        canvas.restore();
      }

      function drawWeapon(entity, game, canvas) {
        const owner = entity.owner;
        if (!owner) return;
        const time = game ? game.time : 0;
        const dt = look.time === null ? 0 : clamp(time - look.time, 0, 0.1);
        look.time = time;
        const anchor = bodyAnchor(owner, game);
        const pose = updateRig(presentPose(owner, anchor, time), owner, dt, time);
        if (dt > 0) feedRibbons(pose, anchor, dt);
        const glow = jav && jav.phase === "flight" ? 1
          : mode === "surge" ? 0.8
          : mode === "javelin" && !jav ? clamp(modeTime / RULES.javelinWindup, 0, 1)
          : mode === "sweep" ? clamp(modeTime / RULES.sweepWindup, 0, 1) * 0.8
          : mode === "rainbow" || mode === "dragon" ? 0.7 : 0;
        canvas.save();
        for (const ribbon of ribbonList) drawRibbon(canvas, ribbon);
        drawTassel(canvas);
        drawGoldenTrident(canvas, pose.x, pose.y, pose.angle, glow, rig);
        if (jav && jav.phase !== "fling") {
          const gx = pose.buttX - anchor.x, gy = pose.buttY - anchor.y, gap = Math.hypot(gx, gy) || 1;
          drawTether(canvas, anchor.x + gx / gap * owner.radius, anchor.y + gy / gap * owner.radius,
            pose.buttX, pose.buttY, time, jav.phase === "return" ? 1 - smooth(jav.timer / RULES.javelinReturn) : 1);
        }
        if (mode === "surge" && !free) drawBowWave(canvas, pose, time, surgeMaxed);
        canvas.restore();
      }

      // 本体形变：刺击前倾、横扫扭身、遨游拉长、标枪后仰再送出、拍击先拉后压、游龙鳞纹旋转。
      function bodyPose(ball, time) {
        const pose = { angle: aim, shift: 0, stretch: 1, squash: 1, twist: 0 };
        if (mode === "thrust") {
          const strikeAt = RULES.thrustWindup, recoverAt = strikeAt + RULES.thrustStrike;
          let lean;
          if (modeTime < strikeAt) lean = -easeOut(modeTime / strikeAt);
          else if (modeTime < recoverAt) lean = lerp(-1, 1, easeOut((modeTime - strikeAt) / RULES.thrustStrike));
          else lean = 1 - smooth((modeTime - recoverAt) / RULES.thrustRecover);
          pose.shift = lean * (lean > 0 ? 2.5 : 1.5);
          pose.twist = lean * 0.12;
          pose.stretch = 1 + Math.max(0, lean) * 0.07;
          pose.squash = 1 - Math.max(0, lean) * 0.05;
        } else if (mode === "sweep") {
          pose.twist = wrapAngle(displayParams(ball, time).angle - aim) * 0.3;
          if (modeTime < RULES.sweepWindup) pose.shift = -1.5 * easeOut(modeTime / (RULES.sweepWindup * 0.6));
        } else if (mode === "surge") {
          const blend = smooth(modeTime / 0.25);
          pose.stretch = 1 + (surgeMaxed ? 0.15 : 0.1) * blend;
          pose.squash = 1 - 0.07 * blend;
        } else if (mode === "javelin") {
          if (!jav) {
            const u = easeOut(modeTime / RULES.javelinWindup);
            pose.shift = -2.5 * u; pose.twist = -0.25 * u;
          } else {
            const k = clamp(1 - (time - releaseAt) / 0.25, 0, 1);
            pose.shift = 3 * k * k; pose.twist = 0.2 * k;
            pose.stretch = 1 + 0.06 * k; pose.squash = 1 - 0.04 * k;
          }
        } else if (mode === "rainbow") {
          pose.angle = -Math.PI / 2;
          const slamAt = RULES.rainbowRaise, endAt = slamAt + RULES.rainbowSlam;
          if (modeTime < slamAt) {
            const u = easeOut(modeTime / slamAt);
            pose.stretch = 1 + 0.12 * u; pose.squash = 1 - 0.08 * u; pose.twist = -0.2 * u;
          } else if (modeTime < endAt) {
            const v = (modeTime - slamAt) / RULES.rainbowSlam;
            pose.stretch = 1 + 0.12 * (1 - v); pose.squash = 1 - 0.08 * (1 - v); pose.twist = lerp(-0.2, 0.1, v);
          } else {
            const w = clamp((modeTime - endAt) / RULES.rainbowRecover, 0, 1);
            const k = Math.exp(-6 * w) * Math.cos(2.5 * Math.PI * w);
            pose.stretch = 1 - 0.18 * k; pose.squash = 1 + 0.14 * k; pose.twist = 0.1 * k;
          }
        } else if (mode === "dragon") {
          pose.twist = orbit;
        } else if (mode === "recover") {
          pose.twist = -0.3 * Math.sin(Math.PI * clamp(modeTime / Math.max(EPSILON, recoverDuration), 0, 1));
        } else {
          const breath = Math.sin(time * 2.1);
          pose.angle = -Math.PI / 2; pose.stretch = 1 + 0.015 * breath; pose.squash = 1 - 0.015 * breath;
        }
        return pose;
      }

      // 身下的水势：小跳影子、遨游水膜与 V 形尾迹、蓄力收拢水环、游龙漩涡。
      function drawGround(canvas, ball, time) {
        const { x, y, radius: r } = ball;
        canvas.save();
        canvas.lineCap = "round"; canvas.lineJoin = "round";
        const hop = hopHeight();
        if (hop > 0.5) {
          const k = hop / 14;
          canvas.globalAlpha = 0.32 - 0.12 * k;
          canvas.fillStyle = "#06222e";
          canvas.beginPath(); canvas.ellipse(x, y + r * 0.7, r * (1 - 0.2 * k), r * 0.36 * (1 - 0.2 * k), 0, 0, TAU);
          canvas.fill();
        }
        if (mode === "surge") {
          const dx = Math.cos(aim), dy = Math.sin(aim), blend = smooth(modeTime / 0.25);
          canvas.globalAlpha = 0.22 * blend;
          canvas.fillStyle = "#3aa8ff";
          canvas.beginPath(); canvas.ellipse(x - dx * r * 0.8, y - dy * r * 0.8, r * 2.1, r * 1.2, aim, 0, TAU);
          canvas.fill();
          canvas.strokeStyle = "#dff6ff";
          for (let index = 0; index < 4; index += 1) {
            const phase = (time * (surgeMaxed ? 5 : 3) + index / 4) % 1;
            const back = r * 0.6 + phase * 46, arm = 8 + phase * 22;
            const cx = x - dx * back, cy = y - dy * back;
            canvas.globalAlpha = (1 - phase) * 0.55 * blend;
            canvas.lineWidth = 1.6 * (1 - phase) + 0.4;
            canvas.beginPath();
            canvas.moveTo(cx + Math.cos(aim + Math.PI - 0.55) * arm, cy + Math.sin(aim + Math.PI - 0.55) * arm);
            canvas.lineTo(cx, cy);
            canvas.lineTo(cx + Math.cos(aim + Math.PI + 0.55) * arm, cy + Math.sin(aim + Math.PI + 0.55) * arm);
            canvas.stroke();
          }
        } else if (mode === "dragon") {
          drawDragonWater(canvas, x, y, r, modeTime, orbit);
        } else {
          const windup = mode === "sweep" ? RULES.sweepWindup : mode === "javelin" && !jav ? RULES.javelinWindup
            : mode === "rainbow" ? RULES.rainbowRaise : 0;
          if (windup > 0 && modeTime < windup) {
            const p = modeTime / windup;
            canvas.strokeStyle = mode === "rainbow" ? "#ffd23e" : "#8fdcff";
            canvas.globalAlpha = 0.2 + 0.5 * p;
            canvas.lineWidth = 1 + 1.4 * p;
            canvas.beginPath(); canvas.arc(x, y, r + 3 + 22 * (1 - easeOut(p)), 0, TAU); canvas.stroke();
            canvas.globalAlpha = 0.45 * p;
            canvas.lineWidth = 1.2;
            for (let index = 0; index < 6; index += 1) {
              const start = time * 4 + index * TAU / 6;
              canvas.beginPath(); canvas.arc(x, y, r + 8 + 10 * (1 - p), start, start + 0.5); canvas.stroke();
            }
          }
        }
        canvas.restore();
      }

      // 持续震屏：系统单次震动最长 0.1 秒，重击用每 0.05 秒续一次、强度逐渐衰减。
      function rumble(power, duration) {
        if (quake && power < quake.power * quake.left / quake.total) return;
        quake = { power, left: duration, total: duration, timer: 0.05 };
        services.shakeArena({ intensity: power, duration: 0.1 });
      }
      function rumbleTick(dt) {
        if (!quake) return;
        quake.left -= dt; quake.timer -= dt;
        if (quake.left <= 0) { quake = null; return; }
        if (quake.timer > 0) return;
        quake.timer = 0.05;
        services.shakeArena({ intensity: Math.max(1, quake.power * quake.left / quake.total), duration: 0.1 });
      }
      function gatherAt(name, until, palette, radius) {
        services.createVisualEffect(createGatherVisual, {
          anchor: () => (mode === name && !jav && modeTime < until && look.tip ? look.tip : null),
          palette, life: until, radius
        }, { lifecycle: "owner-bound" });
      }
      function endSurgeTrail() {
        if (surgeTrail) surgeTrail.end();
        surgeTrail = null;
      }
      function endGhost() {
        if (ghost) ghost.end();
        ghost = null;
      }

      function spearTouches(enemy, x1, y1, x2, y2) {
        return firstSegmentCircleContact(x1, y1, x2, y2, enemy.x, enemy.y, enemy.radius + 2.5) !== null;
      }
      function spearSparks(bound, x, y, angle) {
        bound.spawnParticleBurst({
          kind: "trident-v2-spear-hit", x, y, count: 10, colors: ["#fff4b8", "#ffd23e", "#dff6ff"],
          minDiameter: 1, maxDiameter: 3, minSpeed: 50, maxSpeed: 190,
          directionAngle: angle, directionSpread: Math.PI * 0.8, life: 0.26, drag: 2.5
        });
      }
      function onWaveHit() { if (mode !== "surge") tide = Math.min(RULES.tideMax, tide + 1); }
      function fireWave(game, x, y, angle) {
        const arena = resolveArenaGeometry(game);
        const origin = arena.clampPoint(x, y, 1);
        services.spawnCombatEntity(createWave(arena, origin.x, origin.y, angle, onWaveHit));
      }

      function strike(ball, game) {
        const dx = Math.cos(aim), dy = Math.sin(aim);
        const pose = heldPose(ball);
        services.forEachEnemy((enemy) => {
          if (!spearTouches(enemy, pose.buttX, pose.buttY, pose.x, pose.y)) return;
          if (services.dealDamage(enemy, RULES.thrustSpearDamage, ball,
            { attackTags: ["physical", "piercing", "melee"] })) spearSparks(services, pose.x, pose.y, aim);
        });
        for (let index = 0; index < RULES.waveCount; index += 1) {
          fireWave(game, pose.x - dx * 2, pose.y - dy * 2, aim + (Math.random() * 2 - 1) * RULES.waveSpread);
        }
        services.playSound("ability", { cue: "slash", intensity: 0.8 });
        // 矛尖喷出一束水箭 + 一点闪光，刺出才有"顶出去"的力度。
        services.spawnParticleBurst({
          kind: "trident-v2-thrust-spray", x: pose.x, y: pose.y, count: 10, colors: WATER, shape: "rect",
          minDiameter: 1, maxDiameter: 2.6, minLength: 2.5, maxLength: 6, minWidth: 0.8, maxWidth: 1.6,
          minSpeed: 120, maxSpeed: 320, directionAngle: aim, directionSpread: 0.7, initialRotation: aim,
          initialRadius: 2, life: 0.3, drag: 3.2
        });
        services.createVisualEffect(createFlashVisual, { x: pose.x, y: pose.y, radius: 14, color: "#8fdcff" });
        services.shakeArena({ intensity: 2, duration: 0.07 });
      }

      function launch(ball, enemy) {
        const gap = Math.hypot(enemy.x - ball.x, enemy.y - ball.y) || 1;
        const hitX = enemy.x - (enemy.x - ball.x) / gap * enemy.radius;
        const hitY = enemy.y - (enemy.y - ball.y) / gap * enemy.radius;
        spawnSplash(services, hitX, hitY, 32, 1);
        services.dealDamage(enemy, RULES.surgeSplashDamage, ball, { attackTags: ["physical", "impact"] });
        if (alive(enemy)) services.applyEffect(enemy, createLaunchEffect(), ball);
        // 挑飞的冲击：白闪、速度线、冲天水箭、持续震屏，地面再起一根托举水柱。
        const heading = Math.atan2(enemy.y - ball.y, enemy.x - ball.x);
        services.createVisualEffect(createFlashVisual, { x: hitX, y: hitY, radius: 40 });
        services.createVisualEffect(createStreakVisual, { x: hitX, y: hitY, angle: heading, spread: 2.2, count: 10, length: 40 });
        services.spawnParticleBurst({
          kind: "trident-v2-launch-spray", x: enemy.x, y: enemy.y, count: 14, colors: WATER, shape: "rect",
          minDiameter: 1.2, maxDiameter: 3, minLength: 3, maxLength: 8, minWidth: 1, maxWidth: 2,
          minSpeed: 220, maxSpeed: 480, directionAngle: -Math.PI / 2, directionSpread: 0.7,
          initialRotation: -Math.PI / 2, initialRadius: enemy.radius * 0.6, life: 0.7, drag: 1.2, gravityY: 700
        });
        if (enemy.effects instanceof Map && enemy.effects.has(LAUNCH_ID)) {
          services.createVisualEffect(createLaunchGroundVisual, { target: enemy });
        }
        rumble(9, 0.3);
        endSurgeTrail();
        recover(0.35);
      }

      function updateSurge(ball, target, dt) {
        setSpeed(Math.min(RULES.surgeMaxSpeed, speedNow + RULES.surgeAcceleration * dt));
        surgeMaxed = speedNow >= RULES.surgeMaxSpeed - EPSILON;
        const speed = Math.hypot(ball.vx, ball.vy);
        if (speed > EPSILON) {
          let heading = Math.atan2(ball.vy, ball.vx);
          if (target) {
            // 游弋感：朝敌人缓缓偏转，但不是追踪导弹，高速下仍然会冲过头撞墙反弹。
            heading += clamp(wrapAngle(Math.atan2(target.y - ball.y, target.x - ball.x) - heading),
              -RULES.surgeTurnRate * dt, RULES.surgeTurnRate * dt);
            ball.vx = Math.cos(heading) * speed; ball.vy = Math.sin(heading) * speed;
          }
          aim += wrapAngle(heading - aim) * Math.min(1, dt * 20);
          if (surgeTrail) surgeTrail.emit(ball.x, ball.y, ball.radius, { heading, speed });
        }
        // 艏部两侧劈开的 V 形水花。
        trailTimer -= dt;
        if (trailTimer <= 0) {
          trailTimer = 0.03;
          const bowX = ball.x + Math.cos(aim) * ball.radius, bowY = ball.y + Math.sin(aim) * ball.radius;
          for (const side of [-1, 1]) {
            const direction = aim + Math.PI + side * 0.9;
            services.spawnParticleBurst({
              kind: "trident-v2-surge-spray", x: bowX, y: bowY, count: surgeMaxed ? 4 : 2, colors: WATER,
              shape: "rect", minDiameter: 1, maxDiameter: 2.6, minLength: 2, maxLength: 5, minWidth: 0.8, maxWidth: 1.6,
              minSpeed: 60, maxSpeed: surgeMaxed ? 220 : 140, directionAngle: direction, directionSpread: 0.5,
              initialRotation: direction, initialRadius: 3, life: 0.4, drag: 2
            });
          }
        }
        surgeShakeTimer -= dt;
        if (surgeMaxed && surgeShakeTimer <= 0) {
          surgeShakeTimer = 0.08;
          services.shakeArena({ intensity: 1.2, duration: 0.1 });
        }
        tick(surgeHits, dt);
        const pose = heldPose(ball);
        let launched = null;
        services.forEachEnemy((enemy) => {
          if (launched || !spearTouches(enemy, ball.x, ball.y, pose.x, pose.y)) return;
          if (surgeMaxed) { launched = enemy; return; }
          if (surgeHits.has(enemy.instanceId)) return;
          surgeHits.set(enemy.instanceId, RULES.surgeRehit);
          if (services.dealDamage(enemy, RULES.surgeContactDamage, ball,
            { attackTags: ["physical", "piercing"] })) spearSparks(services, pose.x, pose.y, aim);
        });
        if (launched) launch(ball, launched);
        else if (modeTime >= RULES.surgeTimeout) { endSurgeTrail(); recover(0.35); }
      }

      function updateDragon(ball, dt) {
        const ramp = clamp(modeTime / RULES.dragonRamp, 0, 1);
        setSpeed(lerp(speedFrom, RULES.dragonSpeed, clamp(modeTime / 0.6, 0, 1)));
        // 每步取三次矛姿态。分离后立即允许下一次命中，持续重叠只记一次。
        for (let part = 0; part < 3; part += 1) {
          orbit += TAU * RULES.dragonOrbit * ramp * dt / 3;
          spin += TAU * RULES.dragonSpin * ramp * dt / 3;
          const pose = heldPose(ball);
          services.forEachEnemy((enemy) => {
            if (!spearTouches(enemy, pose.buttX, pose.buttY, pose.x, pose.y)) return;
            sampledDragonContacts.add(enemy.instanceId);
            if (dragonContacts.has(enemy.instanceId)) return;
            if (!services.dealDamage(enemy, RULES.dragonDamage, ball,
              { attackTags: ["physical", "piercing", "melee"] })) return;
            const gap = Math.hypot(enemy.x - ball.x, enemy.y - ball.y) || 1;
            spearSparks(services, enemy.x - (enemy.x - ball.x) / gap * enemy.radius,
              enemy.y - (enemy.y - ball.y) / gap * enemy.radius, spin + Math.PI / 2);
            services.playSound("ability", { cue: "slash", intensity: 0.6 });
            services.shakeArena({ intensity: 2.5, duration: 0.08 });
          });
          dragonContacts.clear();
          const previousContacts = dragonContacts;
          dragonContacts = sampledDragonContacts;
          sampledDragonContacts = previousContacts;
        }
        // 两端沿切线甩出水珠。
        dragonSprayTimer -= dt;
        if (dragonSprayTimer <= 0) {
          dragonSprayTimer = 0.04;
          const pose = heldPose(ball);
          for (const [x, y, angle] of [[pose.x, pose.y, spin], [pose.buttX, pose.buttY, spin + Math.PI]]) {
            services.spawnParticleBurst({
              kind: "trident-v2-dragon-spray", x, y, count: 2, colors: WATER,
              minDiameter: 1, maxDiameter: 2.4, minSpeed: 60, maxSpeed: 160,
              directionAngle: angle + Math.PI / 2, directionSpread: 0.6, life: 0.32, drag: 2.4
            });
          }
        }
        if (modeTime >= RULES.dragonDuration) {
          dragonContacts.clear();
          recover(0.4);
        }
      }

      // ---- 标枪：出手后的全部流程跑在武器实体里，本体被控住时矛也照常飞行/回收 ----
      function releaseJavelin(ball, game) {
        const pose = heldPose(ball);
        const start = resolveArenaGeometry(game).clampPoint(pose.x, pose.y, 1);
        free = { x: start.x, y: start.y, angle: aim };
        jav = { phase: "flight", target: null, timer: 0, scale: 1, pierced: new Set(), trail: 0 };
        services.playSound("shoot", { speed: RULES.javelinSpeed });
        releaseAt = game.time;
        ghost = services.spawnAfterimageTrail({
          kind: "trident-v2-javelin-afterimage", drawSample: drawGhostTrident, sampleExtent: 66,
          sampleInterval: 0.016, sampleLife: 0.18, stretchGain: 0, minScale: 0.6, maxBlur: 1.6,
          color: "#8fdcff", maxAlpha: 0.5
        }, { lifecycle: "owner-bound" });
        services.shakeArena({ intensity: 2.5, duration: 0.08 });
      }
      function endJavelin() {
        free = null; jav = null;
        javelinCooldown = RULES.javelinCooldown;
        finish();
        endGhost();
      }
      function startReturn() {
        jav.phase = "return"; jav.timer = 0;
        jav.fromX = free.x; jav.fromY = free.y; jav.fromAngle = free.angle;
      }
      function carry(arena, target, offset) {
        const held = arena.clampPoint(free.x + Math.cos(free.angle) * offset,
          free.y + Math.sin(free.angle) * offset, target.radius);
        target.x = held.x; target.y = held.y;
      }
      function updateJavelin(owner, game, bound, dt) {
        const arena = resolveArenaGeometry(game);
        let target = jav.target;
        if (target && (!alive(target) || bound.getCapabilities(target).canMove !== false)) {
          // 目标阵亡或被净化：矛空手而归。
          bound.clearEffect(target, PIN_ID);
          target = jav.target = null;
          if (jav.phase === "pinned" || jav.phase === "fling") startReturn();
        }
        if (jav.phase === "flight") {
          const dx = Math.cos(free.angle), dy = Math.sin(free.angle);
          const travel = RULES.javelinSpeed * dt;
          jav.trail -= dt;
          if (jav.trail <= 0) {
            // 矛身后两股螺旋缠绕的水线。
            jav.trail = 0.012;
            jav.helix = (jav.helix || 0) + 1;
            const swirl = Math.sin(jav.helix * 0.9) * 5;
            for (const side of [-1, 1]) {
              bound.spawnParticleBurst({
                kind: "trident-v2-javelin-trail", x: free.x - dx * 14 - dy * swirl * side,
                y: free.y - dy * 14 + dx * swirl * side, count: 2, colors: WATER,
                minDiameter: 1, maxDiameter: 2.6, minSpeed: 10, maxSpeed: 60,
                directionAngle: free.angle + Math.PI, directionSpread: 0.8, initialRadius: 1.5, life: 0.32, drag: 2.4
              });
            }
          }
          if (ghost) ghost.emit(free.x, free.y, 6, { angle: free.angle, heading: free.angle });
          if (!target) {
            const wall = arena.movementLimit(free.x, free.y, dx, dy, arena.size * 2);
            const distance = Math.min(travel, wall);
            const x = free.x + dx * distance, y = free.y + dy * distance;
            const hit = bound.getFirstEnemyHit(free.x, free.y, x, y, 2.5);
            if (hit && !jav.pierced.has(hit.instanceId)) {
              const t = firstSegmentCircleContact(free.x, free.y, x, y, hit.x, hit.y, hit.radius + 2.5);
              free.x += (x - free.x) * (t === null ? 1 : t);
              free.y += (y - free.y) * (t === null ? 1 : t);
              spearSparks(bound, free.x, free.y, free.angle + Math.PI);
              bound.shakeArena({ intensity: 5, duration: 0.1 });
              bound.createVisualEffect(createFlashVisual, { x: free.x, y: free.y, radius: 20 });
              const applied = bound.applyEffect(hit, createHoldEffect(PIN_ID, PIN_BASE));
              if (!applied || bound.getCapabilities(hit).canMove !== false) {
                // 钉不住的目标（免控/霸体）：只吃一次贯穿伤害，矛继续飞。
                if (applied) bound.clearEffect(hit, PIN_ID);
                jav.pierced.add(hit.instanceId);
                bound.dealDamage(hit, RULES.javelinEdgeDamage, { attackTags: ["physical", "piercing"] });
              } else {
                jav.target = hit;
                jav.scale = Number.isFinite(applied.duration) ? clamp(applied.duration / PIN_BASE, 0, 1) : 1;
              }
              return;
            }
            free.x = x; free.y = y;
            if (travel + EPSILON >= wall) {
              jav.phase = "stuck"; jav.timer = RULES.javelinStuck;
              spawnWaveSlap(bound, x, y, free.angle + Math.PI);
              spawnDebris(bound, x, y, free.angle + Math.PI, 7);
              bound.createVisualEffect(createCrackVisual, { x, y, angle: free.angle + Math.PI, size: 14 });
              bound.shakeArena({ intensity: 4, duration: 0.1 });
              endGhost();
            }
            return;
          }
          const limit = arena.movementLimit(target.x, target.y, dx, dy, arena.size * 2, target.radius);
          const distance = Math.min(travel, limit);
          target.x += dx * distance; target.y += dy * distance;
          free.x = target.x + dx * (target.radius + 2); free.y = target.y + dy * (target.radius + 2);
          if (travel + EPSILON >= limit) {
            jav.phase = "pinned"; jav.timer = RULES.javelinPinDuration * jav.scale;
            jav.holdX = target.x; jav.holdY = target.y;
            const wallX = target.x + dx * target.radius, wallY = target.y + dy * target.radius;
            spawnSplash(bound, wallX, wallY, 30, 1);
            bound.dealDamage(target, RULES.javelinEdgeDamage, { attackTags: ["physical", "pin"] });
            // 连人带矛钉进墙：碎石、裂墙、持续震屏。
            spawnDebris(bound, wallX, wallY, free.angle + Math.PI, 12);
            bound.createVisualEffect(createCrackVisual, { x: wallX, y: wallY, angle: free.angle + Math.PI, size: 22 });
            rumble(8, 0.22);
            endGhost();
          }
        } else if (jav.phase === "pinned") {
          target.x = jav.holdX; target.y = jav.holdY;
          jav.timer -= dt;
          jav.drip = (jav.drip || 0) - dt;
          if (jav.drip <= 0) {
            jav.drip = 0.08;
            bound.spawnParticleBurst({
              kind: "trident-v2-pin-drips", x: target.x, y: target.y, count: 2, colors: WATER,
              minDiameter: 1, maxDiameter: 2.2, minSpeed: 10, maxSpeed: 40, directionAngle: Math.PI / 2,
              directionSpread: 1.2, initialRadius: target.radius * 0.6, life: 0.4, drag: 1, gravityY: 240
            });
          }
          if (jav.timer <= EPSILON) startReturn();
        } else if (jav.phase === "stuck") {
          jav.timer -= dt;
          if (jav.timer <= EPSILON) startReturn();
        } else if (jav.phase === "return") {
          jav.timer += dt;
          const t = smooth(jav.timer / RULES.javelinReturn);
          const end = heldPose(owner, aim);
          free.x = lerp(jav.fromX, end.x, t); free.y = lerp(jav.fromY, end.y, t);
          free.angle = jav.fromAngle + wrapAngle(end.angle - jav.fromAngle) * t;
          // 回程中目标从"被矛尖贯穿"滑到"挂在矛尖前"，收回手里时才不会和本体叠在一起。
          if (target) carry(arena, target, lerp(-(target.radius + 2), target.radius - 4, t));
          if (jav.timer + EPSILON < RULES.javelinReturn) return;
          if (!target) { endJavelin(); return; }
          jav.phase = "fling"; jav.timer = 0; jav.flingFrom = aim;
          bound.playSound("ability", { cue: "slash", intensity: 1 });
        } else if (jav.phase === "fling") {
          jav.timer += dt;
          const pose = heldPose(owner, jav.flingFrom + 1.7 * smooth(jav.timer / RULES.javelinFling));
          free.x = pose.x; free.y = pose.y; free.angle = pose.angle;
          carry(arena, target, target.radius - 4);
          if (jav.timer + EPSILON < RULES.javelinFling) return;
          bound.clearEffect(target, PIN_ID);
          bound.dealDamage(target, RULES.javelinFlingDamage, { attackTags: ["physical", "piercing", "melee"] });
          const gap = Math.hypot(target.x - owner.x, target.y - owner.y) || 1;
          if (alive(target)) bound.applyEffect(target, createKnockbackEffect({
            id: "trident-v2-fling", duration: RULES.javelinKnockbackDuration,
            speedMultiplier: RULES.javelinKnockbackMultiplier,
            directionX: (target.x - owner.x) / gap, directionY: (target.y - owner.y) / gap
          }));
          spearSparks(bound, free.x, free.y, free.angle);
          spawnWaveSlap(bound, target.x, target.y, Math.atan2(target.y - owner.y, target.x - owner.x));
          bound.shakeArena({ intensity: 6, duration: 0.1 });
          bound.createVisualEffect(createFlashVisual, { x: free.x, y: free.y, radius: 26 });
          bound.createVisualEffect(createStreakVisual, { x: target.x, y: target.y,
            angle: Math.atan2(target.y - owner.y, target.x - owner.x), spread: 1.4, count: 8, length: 34 });
          endJavelin();
        }
      }

      function ensure(ball) {
        if (weapon && weapon.entityActive !== false) return;
        weapon = services.spawnCombatEntity(Object.assign({
          kind: "trident-v2-weapon", combatKind: "skill", lifecycle: "owner-bound",
          indestructible: true, targetable: false, drawLayer: "foreground",
          life: Number.MAX_SAFE_INTEGER, radius: 2,
          update({ entity, game, services: bound }, dt) {
            if (jav) updateJavelin(entity.owner, game, bound, dt);
            const pose = weaponPose(entity.owner);
            entity.x = pose.x; entity.y = pose.y; entity.angle = pose.angle;
            rumbleTick(dt);
          },
          draw({ entity, game }, canvas) { drawWeapon(entity, game, canvas); }
        }, pickPose(heldPose(ball))));
      }

      function currentReduction() {
        return mode === "surge" ? RULES.surgeDamageReduction
          : mode === "dragon" ? RULES.dragonDamageReduction : RULES.damageReduction;
      }

      // 六个技能各有各的扳机：怒涛(受伤) > 潮汐(波浪命中) > 距离(标枪) > 第三击(横扫) > 普通刺击；
      // 游龙走贴身碰撞，不占出手节拍。
      function chooseAction(ball, target) {
        if (rage >= RULES.rageMax) {
          rage = 0; begin("rainbow");
          services.playSound("ability", { cue: "charge", intensity: 1 });
          gatherAt("rainbow", RULES.rainbowRaise, GOLDEN, 40);
        } else if (tide >= RULES.tideMax) {
          tide = 0; surgeMaxed = false; surgeHits.clear(); trailTimer = 0;
          begin("surge");
          services.playSound("ability", { cue: "wind", intensity: 1 });
          endSurgeTrail();
          surgeTrail = services.spawnAfterimageTrail({
            kind: "trident-v2-surge-afterimage", color: "#6fd2ff", radius: ball.radius, maxAlpha: 0.45,
            sampleInterval: 0.02, sampleLife: 0.26, minScale: 0.3, widthRatio: 0.7, speedFloor: 160, speedRamp: 400
          }, { lifecycle: "owner-bound" });
          spawnSplash(services, ball.x, ball.y, 22, 0.5);
        } else if (javelinCooldown <= 0 &&
            Math.hypot(target.x - ball.x, target.y - ball.y) >= RULES.javelinMinDistance) {
          begin("javelin");
          services.playSound("ability", { cue: "charge", intensity: 0.8 });
          gatherAt("javelin", RULES.javelinWindup, WATER, 36);
        } else {
          thrusts += 1;
          if (thrusts % RULES.sweepEvery === 0) {
            begin("sweep");
            services.playSound("ability", { cue: "charge", intensity: 0.6 });
            gatherAt("sweep", RULES.sweepWindup, WATER, 30);
          } else begin("thrust");
        }
      }

      function updateSweep(ball, game) {
        const swingAt = RULES.sweepWindup, endAt = swingAt + RULES.sweepSwing;
        if (modeTime < swingAt) {
          setSpeed(lerp(speedFrom, RULES.sweepSlowSpeed, modeTime / swingAt));
          return;
        }
        if (!struck) {
          struck = true;
          setSpeed(RULES.sweepSlowSpeed);
          services.playSound("ability", { cue: "slash", intensity: 1 });
          services.shakeArena({ intensity: 3, duration: 0.1 });
        }
        // 波浪跟着矛尖扫过的角度依次甩出，而不是一帧全放。
        const due = Math.min(RULES.sweepWaves,
          Math.floor((modeTime - swingAt) / RULES.sweepSwing * RULES.sweepWaves) + 1);
        while (wavesFired < due) {
          const angle = aim + lerp(-0.5, 0.5, (wavesFired + 0.5) / RULES.sweepWaves) * RULES.sweepArc;
          const pose = heldPose(ball, angle);
          fireWave(game, pose.x, pose.y, angle);
          if (wavesFired % 3 === 0) {
            services.spawnParticleBurst({
              kind: "trident-v2-sweep-foam", x: pose.x, y: pose.y, count: 3, colors: WATER,
              minDiameter: 1, maxDiameter: 2.4, minSpeed: 40, maxSpeed: 130,
              directionAngle: angle, directionSpread: 0.9, life: 0.3, drag: 2.5
            });
          }
          wavesFired += 1;
        }
        if (modeTime < endAt) return;
        setSpeed(lerp(RULES.sweepSlowSpeed, RULES.baseSpeed, clamp((modeTime - endAt) / RULES.sweepRecover, 0, 1)));
        if (modeTime >= endAt + RULES.sweepRecover) finish();
      }

      function updateRainbow(ball, game) {
        const slamAt = RULES.rainbowRaise + RULES.rainbowSlam;
        if (!struck && modeTime >= slamAt) {
          struck = true;
          const pose = heldPose(ball);
          const origin = resolveArenaGeometry(game).clampPoint(pose.x, pose.y, 1);
          const band = { points: [{ x: origin.x, y: origin.y }], done: false };
          services.spawnCombatEntity(createRainbowChain(origin.x, origin.y, aim, band));
          services.playSound("ability", { cue: "land", intensity: 1 });
          // 金色拍击：虹带铺开、金浪炸开、金闪 + 速度线、持续震屏。
          services.createVisualEffect(createRainbowBandVisual, { band });
          spawnSplash(services, origin.x, origin.y, 30, 0.9, true);
          services.createVisualEffect(createFlashVisual, { x: origin.x, y: origin.y, radius: 34, color: "#ffd23e" });
          services.createVisualEffect(createStreakVisual, { x: origin.x, y: origin.y, angle: aim, spread: 1.6,
            count: 9, length: 42, color: "#fff4b8" });
          rumble(8, 0.3);
        }
        if (modeTime >= slamAt + RULES.rainbowRecover) finish();
      }

      function cleanup() {
        if (jav && jav.target) services.clearEffect(jav.target, PIN_ID);
        if (weapon) weapon.entityActive = false;
        weapon = null; free = null; jav = null;
        mode = "idle"; modeTime = 0; dragonPending = false;
        dragonContacts.clear();
        sampledDragonContacts.clear();
        setSpeed(RULES.baseSpeed);
        if (surgeTrail) surgeTrail.end(true);
        if (ghost) ghost.end(true);
        surgeTrail = null; ghost = null; quake = null;
        for (const ribbon of ribbonList) { ribbon.samples.length = 0; ribbon.last = null; }
        rig.angle = null; rig.tassel = null; rig.vel = rig.bend = rig.bendV = rig.tilt = rig.tiltV = 0;
      }

      return {
        onSpawn({ ball }) { ensure(ball); },
        update({ ball, game }, dt) {
          ensure(ball);
          const target = services.getOpponent();
          javelinCooldown = Math.max(0, javelinCooldown - dt);
          dragonCooldown = Math.max(0, dragonCooldown - dt);
          modeTime += dt;
          const tracking = mode === "idle" || mode === "recover" || mode === "dragon" || !!jav ||
            (mode === "thrust" && modeTime < RULES.thrustWindup) ||
            (mode === "sweep" && modeTime < RULES.sweepWindup) ||
            (mode === "javelin" && modeTime < RULES.javelinWindup) ||
            (mode === "rainbow" && modeTime < RULES.rainbowRaise);
          if (target && tracking) aim += wrapAngle(aimAt(ball, target) - aim) * Math.min(1, dt * 12);
          if (mode === "idle") {
            if (dragonPending && dragonCooldown <= 0) {
              dragonPending = false; dragonCooldown = RULES.dragonCooldown;
              begin("dragon");
              orbit = aim - Math.PI / 2; spin = aim;
              services.playSound("ability", { cue: "wind", intensity: 0.8 });
              services.shakeArena({ intensity: 3, duration: 0.1 });
              return;
            }
            dragonPending = false;
            actionTimer -= dt;
            if (actionTimer > EPSILON || !target ||
                services.getCapabilities(ball).canDealDamage === false) return;
            chooseAction(ball, target);
          } else if (mode === "thrust") {
            if (!struck && modeTime >= RULES.thrustWindup + RULES.thrustStrike) { struck = true; strike(ball, game); }
            if (modeTime >= RULES.thrustWindup + RULES.thrustStrike + RULES.thrustRecover) finish();
          } else if (mode === "sweep") updateSweep(ball, game);
          else if (mode === "surge") updateSurge(ball, target, dt);
          else if (mode === "javelin") {
            if (!jav && modeTime >= RULES.javelinWindup) releaseJavelin(ball, game);
          } else if (mode === "rainbow") updateRainbow(ball, game);
          else if (mode === "dragon") updateDragon(ball, dt);
          else if (mode === "recover") {
            setSpeed(lerp(speedFrom, RULES.baseSpeed, clamp(modeTime / recoverDuration, 0, 1)));
            if (modeTime >= recoverDuration) finish();
          }
        },
        onCollision({ ball }, target) {
          if (!alive(target) || !services.getEnemies().includes(target)) return;
          if (mode === "surge" && surgeMaxed) launch(ball, target);
          else if (mode !== "dragon" && mode !== "surge") dragonPending = true;
        },
        // 遨游撞墙：墙边炸一朵水花。
        onWallBounce(_context, details) {
          const contacts = details && details.wallContacts !== undefined ? details.wallContacts : _context.wallContacts;
          if (mode !== "surge" || !Array.isArray(contacts)) return;
          for (const contact of contacts) {
            if (contact && Number.isFinite(contact.x) && Number.isFinite(contact.y)) {
              spawnSplash(services, contact.x, contact.y, 20, 0.55);
            }
          }
        },
        onDamaged(_context, event) {
          if (mode === "rainbow" || !event || !(event.amount > 0)) return;
          rage = Math.min(RULES.rageMax, rage + event.amount);
        },
        onBeforeDamage(context, event) {
          if (!event || event.actor === context.ball || event.kind === "self") return event;
          return applyDamageReduction(event, currentReduction(), Math.random);
        },
        onBeforeEffect(_context, definition) {
          if (!definition || definition.visualType !== "stun" || !Number.isFinite(definition.duration)) return definition;
          return { ...definition, duration: definition.duration * RULES.stunDurationFactor };
        },
        onAttackTransfer({ ball }) {
          dragonContacts.clear();
          if (weapon && !free) Object.assign(weapon, pickPose(heldPose(ball)));
        },
        getRenderOffset() {
          const hop = hopHeight();
          return hop > 0 ? { x: 0, y: -hop } : null;
        },
        drawArenaBackground({ ball, game }, canvas) {
          if (ball) drawGround(canvas, ball, game ? game.time : 0);
        },
        drawBody({ ball, game }, canvas) {
          const time = game ? game.time : 0;
          const body = bodyPose(ball, time);
          const ca = Math.cos(body.angle), sa = Math.sin(body.angle);
          canvas.save();
          canvas.translate(ball.x + ca * body.shift, ball.y + sa * body.shift);
          canvas.rotate(body.angle);
          canvas.scale(body.stretch, body.squash);
          canvas.rotate(-body.angle);
          canvas.translate(-ball.x, -ball.y);
          drawScaleArmor(canvas, ball, time, mode === "surge" ? 1 : mode === "dragon" ? 0.5 : 0, body.twist);
          canvas.restore();
          return true;
        },
        onDeath: cleanup, onBorrowEnd: cleanup, onAbilitySealed: cleanup,
        onBattleDispose: cleanup,
        getTridentV2State() {
          return { mode, modeTime, tide, rage, thrusts, speed: speedNow, aim, surgeMaxed,
            javelinPhase: jav ? jav.phase : mode === "javelin" ? "windup" : "none",
            javelinCooldown, dragonCooldown, damageReduction: currentReduction(),
            weapon, pose: weapon ? weaponPose(weapon.owner) : null };
        }
      };
    }
  };

  registerBall(tridentV2Definition);
  return { tridentV2Definition, TRIDENT_V2_RULES: RULES };
});
