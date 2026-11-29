(function(root, factory) {
  const deps = typeof module === "object" && module.exports
    ? { ...require("../core/ball-registry.js"), ...require("../core/arena-geometry.js"), ...require("../core/contact-model.js"), ...require("../core/knockback.js"), ...require("./taoist-visuals.js") }
    : root.BallBattle;
  const api = factory(deps);
  if (typeof module === "object" && module.exports) module.exports = api;
  root.BallBattle = Object.assign(root.BallBattle || {}, api);
})(globalThis, function(dependencies) {
  "use strict";
  const { registerBall, resolveArenaGeometry, firstSegmentCircleContact, canShareContactLayer, createKnockbackEffect, drawCopperCoin, drawCoinSword, goldenPulse } = dependencies;
  const RULES = Object.freeze({ lineWidth: 2, coinDiameter: 14, explosionRadius: 65, explosionDamage: 5,
    knockbackDuration: .05, knockbackMultiplier: 7.8, swordLength: 40, swordDamage: 2, swordCooldown: 3, impulseDuration: .45 });
  const live = e => e && e.entityActive !== false && (e.age || 0) < e.life;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  function curve(start, end, center) {
    const dx = end.x - start.x, dy = end.y - start.y, length = Math.hypot(dx, dy), points = [];
    const towardCenter = center ? (center.x - (start.x + end.x) / 2) * -dy + (center.y - (start.y + end.y) / 2) * dx : 0;
    const inward = towardCenter < 0 ? -1 : 1;
    const count = Math.max(1, Math.ceil(length / 4)), sag = Math.min(18, length * .055) * inward;
    let s = 0;
    for (let i = 0; i <= count; i++) {
      const t = i / count, bend = Math.sin(t * Math.PI) * sag;
      const p = { x: start.x + dx * t - dy / (length || 1) * bend, y: start.y + dy * t + dx / (length || 1) * bend, s: 0 };
      if (i) s += Math.hypot(p.x - points[i - 1].x, p.y - points[i - 1].y);
      p.s = s; points.push(p);
    }
    return points;
  }
  function atDistance(points, s) {
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1], b = points[i];
      if (s <= b.s || i === points.length - 1) {
        const t = clamp((s - a.s) / Math.max(1e-9, b.s - a.s), 0, 1);
        return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, angle: Math.atan2(b.y - a.y, b.x - a.x) };
      }
    }
    return { ...points[0], angle: 0 };
  }
  function nearest(points, x, y) {
    let best = null;
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1], b = points[i], dx = b.x - a.x, dy = b.y - a.y;
      const t = clamp(((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy || 1), 0, 1);
      const p = { x: a.x + dx * t, y: a.y + dy * t, s: a.s + (b.s - a.s) * t };
      p.distance = Math.hypot(x - p.x, y - p.y);
      if (!best || p.distance < best.distance) best = p;
    }
    return best;
  }
  // Exact moving circle / polyline capsule contact, including the long sides.
  function lineContact(points, target, swept = true) {
    const sx = swept ? (target.prevX == null ? target.x : target.prevX) : target.x;
    const sy = swept ? (target.prevY == null ? target.y : target.prevY) : target.y;
    const vx = target.x - sx, vy = target.y - sy, radius = target.radius + RULES.lineWidth / 2;
    let earliest = Infinity;
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1], b = points[i], length = b.s - a.s;
      for (const p of [a, b]) {
        const t = firstSegmentCircleContact(sx, sy, target.x, target.y, p.x, p.y, radius);
        if (t !== null) earliest = Math.min(earliest, t);
      }
      if (length < 1e-9) continue;
      const ux = (b.x - a.x) / length, uy = (b.y - a.y) / length;
      const normal = (sx - a.x) * -uy + (sy - a.y) * ux, vn = vx * -uy + vy * ux;
      for (const side of [-radius, radius]) {
        const t = Math.abs(normal) <= radius ? 0 : Math.abs(vn) > 1e-9 ? (side - normal) / vn : -1;
        const along = (sx + vx * t - a.x) * ux + (sy + vy * t - a.y) * uy;
        if (t >= 0 && t <= 1 && along >= 0 && along <= length) earliest = Math.min(earliest, t);
      }
    }
    return Number.isFinite(earliest) ? nearest(points, sx + vx * earliest, sy + vy * earliest) : null;
  }
  function placeCoin(line, s) {
    if (line.coins.some(c => Math.abs(c.s - s) < 15)) return false;
    line.coins.push({ s, previousS: s, impulseAge: RULES.impulseDuration, velocity: 0, glow: .4 });
    return true;
  }
  function attractCoins(line, s, random = Math.random) {
    for (const coin of line.coins) {
      const distance = Math.min(Math.abs(s - coin.s), 10 + random() * 20);
      coin.velocity = Math.sign(s - coin.s) * distance * 3 / RULES.impulseDuration;
      coin.impulseAge = 0; coin.glow = .45;
    }
  }
  function vibrateCoinLine(line, s) { line.ripples.push({ s, age: 0 }); }
  function coinLineVisualPoint(line, s) {
    const p = atDistance(line.points, s), length = line.points[line.points.length - 1].s;
    let offset = 0, energy = 0;
    for (const ripple of line.ripples) {
      const d = Math.abs(s - ripple.s), front = d - ripple.age * 340;
      const envelope = Math.exp(-((front / 28) ** 2)) * Math.exp(-ripple.age * 3.6);
      offset += Math.sin(front * .24) * envelope * 5.2;
      energy += envelope;
    }
    offset *= Math.min(1, s / 15, Math.max(0, length - s) / 15);
    return { x: p.x - Math.sin(p.angle) * offset, y: p.y + Math.cos(p.angle) * offset, angle: p.angle, energy: Math.min(1, energy) };
  }
  function explode(services, point) {
    services.createVisualEffect(goldenPulse, { ...point, radius: RULES.explosionRadius });
    services.spawnParticleBurst({ kind: "coin-blast-sparks", x: point.x, y: point.y, count: 82,
      colors: ["#fff8cf", "#ffe69b", "#efc447", "#d88924"], minDiameter: .5, maxDiameter: 1.8,
      minSpeed: 100, maxSpeed: 340, life: .62, drag: 5.5, initialRadius: 4 });
    services.spawnParticleBurst({ kind: "coin-blast-fragments", x: point.x, y: point.y, count: 30, shape: "rect",
      colors: ["#f4ce71", "#ab6d29", "#ffdf91"], minLength: 1.5, maxLength: 4.2, minWidth: .5, maxWidth: 1.5,
      minSpeed: 50, maxSpeed: 190, life: .7, drag: 3.4, gravityY: 50, minRotationSpeed: 5, maxRotationSpeed: 15 });
    services.spawnParticleBurst({ kind: "coin-blast-dust", x: point.x, y: point.y, count: 100,
      colors: ["#e9b549", "#a86a25", "#ffdc79"], minDiameter: .5, maxDiameter: 1.2, initialRadius: 10,
      minSpeed: 25, maxSpeed: 110, life: .95, drag: 2.6, opacity: .65, gravityY: 12 });
    services.playSound("ability", { cue: "coin-burst", intensity: 1 });
    services.forEachEnemy(target => {
      if (Math.hypot(target.x - point.x, target.y - point.y) > RULES.explosionRadius + target.radius) return;
      if (services.dealDamage(target, RULES.explosionDamage)) services.applyEffect(target, createKnockbackEffect({
        id: "copper-coin-blast", duration: RULES.knockbackDuration, speedMultiplier: RULES.knockbackMultiplier,
        directionX: target.x - point.x || .001, directionY: target.y - point.y
      }));
    });
  }
  function createCoinLine(start, end = start, arena = null) {
    const center = arena ? { x: arena.centerX, y: arena.centerY } : null;
    return { kind: "copper-red-line", combatKind: "trap", life: 86400, x: start.x, y: start.y,
      start: { x: start.x, y: start.y }, end: { x: end.x, y: end.y }, points: curve(start, end, center), coins: [], contacts: new Set(), signals: [],
      laying: false, ownerTouching: true, ripples: [], drawLayer: "background", radius: 1,
      setEnd(p) { this.end = { x: p.x, y: p.y }; this.points = curve(this.start, this.end, center); },
      getAreaContact(x, y, radius) { const p = nearest(this.points, x, y); return p && p.distance <= radius + 7 ? p : null; },
      update({ entity, services }, dt) {
        entity.ripples = entity.ripples.filter(r => (r.age += dt) < .75);
        entity.signals.length = 0;
        const touching = new Set();
        services.forEachEnemy(target => {
          if (!canShareContactLayer(entity, target)) return;
          const contact = lineContact(entity.points, target);
          if (lineContact(entity.points, target, false)) touching.add(target.instanceId);
          if (!contact || entity.contacts.has(target.instanceId)) return;
          attractCoins(entity, contact.s); vibrateCoinLine(entity, contact.s);
          const capability = services.getCapabilities(entity.owner);
          if (capability.canAct && capability.canBodyAttack) entity.signals.push(contact);
          services.playSound("ability", { cue: "coin-thread", intensity: .5 });
          services.spawnParticleBurst({ x: contact.x, y: contact.y, count: 6, colors: ["#ef5146", "#ffd496"],
            minDiameter: .6, maxDiameter: 1.5, minSpeed: 10, maxSpeed: 36, life: .22, drag: 4 });
        });
        entity.contacts = touching;
        const length = entity.points[entity.points.length - 1].s;
        for (const coin of entity.coins) {
          coin.previousS = coin.s;
          const before = Math.min(1, coin.impulseAge / RULES.impulseDuration);
          coin.impulseAge += dt;
          const after = Math.min(1, coin.impulseAge / RULES.impulseDuration);
          coin.s = clamp(coin.s + coin.velocity * RULES.impulseDuration / 3 * ((1 - before) ** 3 - (1 - after) ** 3), 0, length);
          coin.glow = Math.max(0, coin.glow - dt);
        }
        // Sweep in arc distance so fast converging coins cannot tunnel past one another.
        const consumed = new Set();
        for (let i = 0; i < entity.coins.length; i++) for (let j = i + 1; j < entity.coins.length; j++) {
          if (consumed.has(i) || consumed.has(j)) continue;
          const a = entity.coins[i], b = entity.coins[j], old = a.previousS - b.previousS, now = a.s - b.s;
          if (Math.abs(now) > RULES.coinDiameter && old * now > 0) continue;
          const t = Math.abs(old - now) > 1e-9 ? clamp((Math.abs(old) - RULES.coinDiameter) / Math.abs(old - now), 0, 1) : 1;
          const s = (a.previousS + b.previousS + ((a.s - a.previousS) + (b.s - b.previousS)) * t) / 2;
          consumed.add(i); consumed.add(j); explode(services, atDistance(entity.points, s));
        }
        entity.coins = entity.coins.filter((_, i) => !consumed.has(i));
      },
      draw({ entity }, ctx) {
        ctx.save(); ctx.lineJoin = "round"; ctx.lineCap = "round";
        const points = entity.points.map(p => coinLineVisualPoint(entity, p.s));
        ctx.beginPath(); points.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y));
        ctx.lineWidth = 3.5; ctx.strokeStyle = "rgba(72,12,19,.4)"; ctx.stroke();
        ctx.lineWidth = 2; ctx.strokeStyle = "#b52e37"; ctx.stroke();
        ctx.lineWidth = .55; ctx.strokeStyle = "#f56c5c"; ctx.stroke();
        for (let i = 1; i < points.length; i++) {
          const a = points[i - 1], b = points[i]; if (b.energy < .04) continue;
          ctx.strokeStyle = `rgba(255,214,142,${b.energy * .9})`; ctx.lineWidth = 1.1;
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        }
        for (const p of [entity.start, entity.end]) { ctx.fillStyle = "#8e252a"; ctx.beginPath(); ctx.arc(p.x, p.y, 2, 0, Math.PI * 2); ctx.fill(); }
        for (const coin of entity.coins) {
          const p = coinLineVisualPoint(entity, coin.s);
          if (coin.glow > 0) { ctx.strokeStyle = `rgba(255,209,105,${coin.glow})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(p.x, p.y, 8.5, 0, Math.PI * 2); ctx.stroke(); }
          drawCopperCoin(ctx, p.x, p.y, 7, p.angle);
        }
        ctx.restore();
      }
    };
  }
  const dock = owner => ({ x: owner.x + owner.radius + 9, y: owner.y });
  function createCoinSword(owner) {
    const p = dock(owner);
    return { kind: "copper-coin-sword", combatKind: "skill", lifecycle: "owner-bound", life: 86400,
      x: p.x, y: p.y, angle: -Math.PI / 2, radius: 4, attachedToOwner: true, phase: "ready", hits: new Set(), trail: [],
      launch(point) { if (this.phase !== "ready") return false; this.phase = "outbound"; this.attachedToOwner = false; this.destination = { ...point }; this.hits.clear(); return true; },
      update({ entity, services }, dt) {
        entity.trail = entity.trail.filter(p => (p.life -= dt) > 0);
        if (entity.phase === "ready") { Object.assign(entity, dock(entity.owner)); entity.angle = -Math.PI / 2; return; }
        const destination = entity.phase === "returning" ? dock(entity.owner) : entity.destination;
        const dx = destination.x - entity.x, dy = destination.y - entity.y, distance = Math.hypot(dx, dy), step = Math.min(distance, (entity.phase === "returning" ? 660 : 520) * dt);
        const ux = dx / (distance || 1), uy = dy / (distance || 1), sx = entity.x, sy = entity.y;
        entity.x += ux * step; entity.y += uy * step; entity.angle = Math.atan2(uy, ux);
        entity.trail.push({ x: entity.x, y: entity.y, life: .14 });
        services.forEachEnemy(target => {
          if (entity.hits.has(target.instanceId)) return;
          if (firstSegmentCircleContact(sx - ux * 20, sy - uy * 20, entity.x + ux * 20, entity.y + uy * 20, target.x, target.y, target.radius + 4) === null) return;
          if (services.dealDamage(target, RULES.swordDamage)) entity.hits.add(target.instanceId);
        });
        if (distance <= step + 1e-8) {
          entity.phase = entity.phase === "outbound" ? "returning" : "ready"; entity.attachedToOwner = entity.phase === "ready"; entity.hits.clear();
          services.playSound("ability", { cue: "coin-sword", intensity: .5 });
        }
      },
      draw({ entity }, ctx) {
        ctx.save();
        for (let i = 1; i < entity.trail.length; i++) {
          const a = entity.trail[i - 1], b = entity.trail[i]; ctx.strokeStyle = `rgba(255,218,119,${b.life * 3})`; ctx.lineWidth = 1 + b.life * 22;
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        }
        drawCoinSword(ctx, entity.x, entity.y, entity.angle); ctx.restore();
      }
    };
  }
  const copperCoinDefinition = { id: "copperCoin", name: "铜钱", englishName: "Copper Coin", color: "#bc8b3c",
    description: "碰墙交替拉出弯曲红线，停线时穿线布钱。敌人触线牵动铜钱，钱币相撞引发金光爆破；铜钱剑往返穿刺，击发冷却3秒。",
    stats: { radius: 15, speed: 150, maxHp: 100 }, rionCycleDuration: 10,
    createBehavior(services) {
      let lines = [], laying = null, sword = null, swordCooldown = 0;
      function cleanup() { for (const line of lines) line.entityActive = false; if (sword) sword.entityActive = false; lines = []; laying = sword = null; }
      return {
        onSpawn({ ball }) { sword = services.spawnCombatEntity(createCoinSword(ball)); },
        onWallBounce({ ball, wallContacts, game }) {
          const p = (wallContacts && wallContacts[0]) || ball;
          if (!live(laying)) { laying = services.spawnCombatEntity(createCoinLine(p, ball, game ? resolveArenaGeometry(game) : null)); laying.laying = true; lines.push(laying); }
          else { laying.setEnd(p); laying.laying = false; laying.ownerTouching = true; laying = null; }
        },
        update({ ball }, dt) {
          swordCooldown = Math.max(0, swordCooldown - dt);
          lines = lines.filter(live); if (!live(laying)) laying = null;
          if (!live(sword)) sword = services.spawnCombatEntity(createCoinSword(ball));
          for (const line of lines) {
            if (line.signals.length && sword.phase === "ready" && swordCooldown <= 1e-8) {
              sword.launch(line.signals[0]); swordCooldown = RULES.swordCooldown;
              services.playSound("ability", { cue: "coin-sword", intensity: .7 });
            }
            line.signals.length = 0;
          }
        },
        afterUpdateStep({ ball }) {
          if (live(laying)) laying.setEnd(ball);
          for (const line of lines) {
            if (!live(line)) continue;
            const contact = lineContact(line.points, ball), touching = !!lineContact(line.points, ball, false);
            if (!laying && contact && !line.ownerTouching && placeCoin(line, contact.s)) {
              vibrateCoinLine(line, contact.s);
              services.playSound("ability", { cue: "coin-thread", intensity: .65 });
            }
            line.ownerTouching = touching;
          }
        },
        afterUpdateStepWhilePaused({ ball }) { if (live(laying)) laying.setEnd(ball); for (const line of lines) { line.signals.length = 0; line.ownerTouching = !!lineContact(line.points, ball, false); } },
        onAttackTransfer({ ball }) { if (live(laying)) laying.setEnd(ball); if (live(sword)) { Object.assign(sword, dock(ball)); sword.phase = "ready"; sword.attachedToOwner = true; sword.hits.clear(); sword.trail.length = 0; } for (const line of lines) { line.signals.length = 0; line.ownerTouching = true; } },
        onBorrowEnd: cleanup, onBattleDispose: cleanup,
        drawBody({ ball }, ctx) { drawCopperCoin(ctx, ball.x, ball.y, ball.radius); return true; },
        getCoinState() { return { lines, laying, sword, swordCooldown }; }
      };
    }
  };
  registerBall(copperCoinDefinition);
  return { copperCoinDefinition, createCoinLine, createCoinSword, coinLineContact: lineContact, coinLinePoint: atDistance,
    coinLineVisualPoint, vibrateCoinLine, placeCoin, attractCoins, COPPER_COIN_RULES: RULES };
});
