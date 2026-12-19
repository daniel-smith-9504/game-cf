(function initializeHeart(root, factory) {
  const api = factory(typeof module === "object" && module.exports
    ? { ...require("../core/ball-registry.js"), ...require("../core/knockback.js"),
      ...require("../core/contact-model.js"), ...require("./heart-network.js"), ...require("./heart-visuals.js") }
    : root.BallBattle);
  if (typeof module === "object" && module.exports) module.exports = api;
  root.BallBattle = Object.assign(root.BallBattle || {}, api);
})(globalThis, function createHeartPlugin({ registerBall, createKnockbackEffect, canShareContactLayer,
  firstSegmentCircleContact, createHeartNetwork, routeHeartBlood, heartPathSample, heartPathSlice,
  heartPathMeasure, heartPathNearest, sweptHeartVesselContact, createAnatomicalHeartVisual, drawHeartBlood,
  createHeartFieldVisual }) {
  const EPS = 1e-8, FOREVER = Number.MAX_SAFE_INTEGER;
  function bloodSpark(services, x, y, pale = false) {
    services.spawnParticleBurst({ kind: "heart-blood-spark", x, y, count: pale ? 12 : 7,
      colors: pale ? ["#ffffff", "#ffd8c9", "#ef566e"] : ["#f44c65", "#b31e44", "#ffab9c"],
      minDiameter: 1, maxDiameter: 2.8, minSpeed: 18, maxSpeed: 65, life: 0.32, drag: 3 });
  }
  function createHeartBlood(field, path, gathering = false) {
    const start = heartPathSample(path, 0);
    return {
      kind: gathering ? "heart-gather-blood" : "heart-seeking-blood", combatKind: "projectile",
      lifecycle: "owner-bound", drawLayer: "background", life: FOREVER,
      x: start.x, y: start.y, radius: 3, path, field, distance: 0,
      speed: gathering ? 260 : 80, gathering, charged: false, hitTargets: new Set(),
      update({ entity, services }, dt) {
        if (field.entityActive === false) { entity.entityActive = false; return; }
        const previous = entity.distance;
        entity.distance = Math.min(path.length, previous + entity.speed * dt);
        const sweep = heartPathSlice(path, previous, entity.distance);
        const end = sweep.at(-1); entity.x = end.x; entity.y = end.y;
        services.forEachContactEnemy(target => {
          if (entity.entityActive === false || entity.hitTargets.has(target.instanceId)) return;
          let touched = false;
          for (let i = 1; i < sweep.length; i++) {
            const a = sweep[i - 1], b = sweep[i];
            const share = (i - 1) / (sweep.length - 1), next = i / (sweep.length - 1);
            const px = Number.isFinite(target.prevX) ? target.prevX : target.x;
            const py = Number.isFinite(target.prevY) ? target.prevY : target.y;
            const dx = target.x - px, dy = target.y - py;
            if (firstSegmentCircleContact(a.x - px - dx * share, a.y - py - dy * share,
              b.x - px - dx * next, b.y - py - dy * next, 0, 0, target.radius + entity.radius) !== null) {
              touched = true; break;
            }
          }
          if (!touched) return;
          entity.hitTargets.add(target.instanceId);
          const hp = target.hp;
          services.dealDamage(target, gathering ? 1 : 3);
          if (target.hp < hp) {
            entity.charged = true; bloodSpark(services, target.x, target.y, gathering);
          }
          // Returning packets may touch multiple enemies but heal only once.
          if (!gathering) entity.entityActive = false;
        });
        if (entity.distance + EPS < path.length) return;
        if (gathering && entity.charged && entity.owner.hp > 0) {
          entity.owner.hp += 1;
          services.spawnHitText(entity.owner, "+1", { color: "#35e878" });
          bloodSpark(services, field.x, field.y, true);
        }
        entity.entityActive = false;
      },
      draw: drawHeartBlood
    };
  }
  function chooseVessels(network, excluded) {
    const candidates = network.roots.map(root => root.id).filter(id => !excluded.includes(id));
    const count = 3 + Math.floor(Math.random() * 3), ids = [];
    while (ids.length < count) ids.push(candidates.splice(Math.floor(Math.random() * candidates.length), 1)[0]);
    return ids;
  }
  function beatHeart(field, services) {
    field.lastBeat = field.elapsed;
    services.forEachContactEnemy(target => {
      const dx = target.x - field.x, dy = target.y - field.y;
      if (Math.hypot(dx, dy) > field.network.coreRadius + target.radius) return;
      services.applyEffect(target, createKnockbackEffect({
        id: `heart-beat-${field.instanceId}`, duration: 0.1, speedMultiplier: 6,
        directionX: Math.hypot(dx, dy) > EPS ? dx : 1, directionY: dy
      }));
    });
    services.playSound("ability", { cue: "heart-beat" });
  }
  function beginHardening(field, services) {
    for (const glow of field.glows) if (glow.retiredAt == null) glow.retiredAt = field.elapsed;
    field.selected = chooseVessels(field.network, field.selected);
    field.glows.push({ ids: field.selected.slice(), startedAt: field.elapsed, retiredAt: null });
    field.contacts.clear(); field.hardenedAt = field.elapsed;
    beatHeart(field, services);
  }
  function vesselContacts(field, services) {
    const progress = Math.min(1, (field.elapsed - field.hardenedAt) / 0.8);
    const keep = new Set();
    services.forEachContactEnemy(target => {
      if (!canShareContactLayer(field, target) || !services.getContactProfile(target).solid) return;
      let reported = false;
      for (const id of field.selected) {
        const root = field.network.roots[id], limit = root.length * progress;
        const key = `${id}:${target.instanceId}`;
        const clipped = heartPathMeasure(heartPathSlice(root, 0, limit));
        const near = heartPathNearest(clipped, target.x, target.y).distance;
        if (near <= target.radius + root.width / 2 + 0.7) keep.add(key);
        const hit = sweptHeartVesselContact(root, target, root.width, limit);
        if (!hit) continue;
        keep.add(key); reported = true;
        if (!services.isMovementLocked(target)) {
          const point = field.network.arena.clampPoint(hit.x + hit.normalX * (hit.penetration + 0.05),
            hit.y + hit.normalY * (hit.penetration + 0.05), target.radius);
          target.x = point.x; target.y = point.y;
          const incoming = target.vx * hit.normalX + target.vy * hit.normalY;
          if (incoming < 0) {
            target.vx -= 2 * incoming * hit.normalX; target.vy -= 2 * incoming * hit.normalY;
            target.storedVx = target.vx; target.storedVy = target.vy;
            services.reportCombatInteraction("block", target);
          }
        }
        services.notifyEntityContact(target, field);
        if (!field.contacts.has(key)) {
          field.contacts.add(key); services.dealDamage(target, 2);
          bloodSpark(services, hit.x - hit.normalX * target.radius, hit.y - hit.normalY * target.radius, true);
        }
        // Do not reflect the same body sweep repeatedly at a vascular junction.
        break;
      }
      if (!reported) services.notifyEntityContact(target, field, { overlapping: false });
    });
    for (const key of field.contacts) if (!keep.has(key)) field.contacts.delete(key);
  }
  function createHeartField(arena) {
    const network = createHeartNetwork(arena), visual = createHeartFieldVisual();
    const selected = chooseVessels(network, []);
    return {
      kind: "heart-vascular-field", combatKind: "zone", lifecycle: "owner-bound", drawLayer: "background",
      x: network.center.x, y: network.center.y, radius: 0, life: FOREVER,
      network, phase: "hardening", elapsed: 0, round: 1, nextPhaseAt: 5,
      selected, glows: [{ ids: selected.slice(), startedAt: 0, retiredAt: null }],
      contacts: new Set(), packets: new Set(), hardenedAt: 0,
      lastBeat: 0, pendingBeat: true, nextGatherAt: 0,
      update({ entity, services }, dt) {
        if (entity.pendingBeat) { entity.pendingBeat = false; beatHeart(entity, services); }
        entity.elapsed += dt;
        if (entity.elapsed + EPS >= entity.nextPhaseAt) {
          if (entity.phase === "gathering") {
            entity.phase = "hardening"; entity.round = 1;
            entity.nextPhaseAt += 5; beginHardening(entity, services);
          } else if (entity.round < 3) {
            entity.round++; entity.nextPhaseAt += 5; beginHardening(entity, services);
          } else {
            entity.phase = "gathering"; entity.nextPhaseAt += 3;
            entity.nextGatherAt = entity.elapsed;
            for (const glow of entity.glows) if (glow.retiredAt == null) glow.retiredAt = entity.elapsed;
            entity.selected = []; entity.contacts.clear();
          }
        }
        entity.glows = entity.glows.filter(g => g.retiredAt == null || entity.elapsed - g.retiredAt < 0.55);
        if (entity.phase === "hardening") vesselContacts(entity, services);
        else {
          while (entity.elapsed + EPS >= entity.nextGatherAt) {
            const root = network.roots[Math.floor(Math.random() * network.roots.length)];
            const packet = services.spawnCombatEntity(createHeartBlood(entity,
              heartPathMeasure(heartPathSlice(root, root.length, 0)), true));
            entity.packets.add(packet); entity.nextGatherAt += 1 / (10 + Math.random() * 5);
          }
        }
        for (const packet of entity.packets) if (packet.entityActive === false) entity.packets.delete(packet);
      },
      draw(context, ctx) { visual.draw(context, ctx); },
      dispose() {
        this.entityActive = false;
        for (const packet of this.packets) packet.entityActive = false;
        this.packets.clear(); this.contacts.clear(); visual.dispose();
      }
    };
  }
  const heartDefinition = {
    id: "heart", name: "心脏", englishName: "Heart", color: "#a9384b", rosterType: "normal",
    description: "场地系 / 3–5根血管每5秒硬化，碰撞伤害2 / 每秒沿血管注入3伤害血液 / 三轮后聚血3秒，命中血液回心后恢复1血",
    stats: { radius: 15, speed: 100, maxHp: 100 }, rionCycleDuration: 19,
    createBehavior(services) {
      let field = null, injectionClock = 0;
      const bodyVisual=createAnatomicalHeartVisual();
      function ensureField(game) {
        if (!field || field.entityActive === false) field = services.spawnCombatEntity(createHeartField(game.arena || game.arenaSize));
        return field;
      }
      function cleanup() { if (field) field.dispose(); field = null; bodyVisual.dispose(); }
      return {
        onSpawn({ game }) { ensureField(game); },
        update({ ball, game }, dt) {
          const current = ensureField(game); injectionClock += dt;
          if (injectionClock + EPS < 1) return;
          injectionClock -= 1;
          const target = services.getOpponent(); if (!target) return;
          const path = routeHeartBlood(current.network, ball, target);
          current.packets.add(services.spawnCombatEntity(createHeartBlood(current, path)));
          const start = heartPathSample(path, 0); bloodSpark(services, start.x, start.y);
          services.playSound("shoot");
        },
        getNextTransitionIn() { return Math.max(EPS, 1 - injectionClock); },
        onAttackTransfer() {
          // Spatially fixed network: engine rebinds source/packets, not positions.
          if (field) field.contacts.clear();
        },
        onAbilitySealed: cleanup, onDeath: cleanup, onBorrowEnd: cleanup,
        onBattleEnd: cleanup, onBattleDispose: cleanup,
        drawBody({ ball, game }, ctx) {
          bodyVisual.draw(ctx, ball.x, ball.y, ball.radius * 0.88, game.time, { body: true });
          return true;
        }
      };
    }
  };
  registerBall(heartDefinition);
  return { heartDefinition, createHeartField, createHeartBlood };
});
