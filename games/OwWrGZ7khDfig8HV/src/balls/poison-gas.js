(function initializePoisonGas(root, factory) {
  const dependencies = typeof module === "object" && module.exports
    ? { ...require("../core/ball-registry.js"), ...require("../core/arena-geometry.js"),
      ...require("../core/contact-model.js"), ...require("../core/sprite-cache.js") }
    : root.BallBattle;
  const api = factory(dependencies);
  if (typeof module === "object" && module.exports) module.exports = api;
  root.BallBattle = Object.assign(root.BallBattle || {}, api);
})(globalThis, function createPoisonGasPlugin({ registerBall, resolveArenaGeometry,
  firstSegmentCircleContact, canShareContactLayer, createSpriteCache, resolveDeviceScale }) {
  const COOLDOWN = 6.8;
  const SPRAY_DURATION = 3;
  const GAS_LIFE = 3.2;
  const EMIT_INTERVAL = 0.05;
  const EXPOSURE_ID = "poison-gas-exposure";
  const EPSILON = 1e-8;
  const TAU = Math.PI * 2;
  const gasSprites = createSpriteCache();

  // One exposure state per victim, even where many gas parcels/volleys overlap.
  // Refresh extends contact, never resets the 0.2-second damage clock or stacks slows.
  function createGasExposure() {
    return {
      id: EXPOSURE_ID, duration: 0.05, combatKind: "dot", attackTags: ["poison"],
      speedFactor: 0.6, attackPeriodScale: 1 / 0.6,
      onApply({ effect, game, isRefresh }) {
        if (!isRefresh) effect.nextTick = game.time + 0.2;
      },
      update({ ball, effect, game, services }) {
        while (game.time + EPSILON >= effect.nextTick && ball.hp > 0) {
          services.dealDamage(ball, 1);
          effect.nextTick += 0.2;
        }
      }
    };
  }

  function createGasPuff(x, y, angle, random = Math.random) {
    const heading = angle + (random() - 0.5) * Math.PI / 3;
    const speed = 180 + random() * 60;
    return { x, y, vx: Math.cos(heading) * speed, vy: Math.sin(heading) * speed,
      age: 0, radius: 5, phase: random() * TAU };
  }

  // Local momentum entrainment plus a side-dependent wake curl. Only actual
  // displacement stirs the gas: frozen/stationary bodies cannot create wind.
  function disturbGas(puff, mover, dt) {
    const { x, y, dx, dy, radius } = mover;
    const speed = Math.hypot(dx, dy) / dt;
    if (speed < 1e-5) return;
    const reach = radius + puff.radius + 20;
    const segmentLength2 = dx * dx + dy * dy;
    const t = Math.max(0, Math.min(1,
      ((puff.x - x + dx) * dx + (puff.y - y + dy) * dy) / segmentLength2));
    const rx = puff.x - (x - dx + dx * t), ry = puff.y - (y - dy + dy * t);
    const distance = Math.hypot(rx, ry);
    if (distance >= reach) return;
    const weight = (1 - distance / reach) ** 2;
    const ux = dx / Math.sqrt(segmentLength2), uy = dy / Math.sqrt(segmentLength2);
    const side = (-uy * rx + ux * ry) / reach;
    const blend = 1 - Math.exp(-7 * weight * dt);
    const wakeSpeed = Math.min(500, speed);
    puff.vx += (ux * wakeSpeed * 0.75 - uy * side * wakeSpeed - puff.vx) * blend;
    puff.vy += (uy * wakeSpeed * 0.75 + ux * side * wakeSpeed - puff.vy) * blend;
    // Pressure near the moving surface pushes a parcel aside instead of
    // teleporting it to the surface or applying a force to the combatant.
    if (distance > EPSILON && distance < radius + puff.radius * 0.4) {
      const push = Math.min(180, speed) * weight * dt;
      puff.vx += rx / distance * push;
      puff.vy += ry / distance * push;
    }
  }

  function advanceGas(puff, dt, arena, movers) {
    for (const mover of movers) disturbGas(puff, mover, dt);
    // Smooth, low-energy eddies; deceleration remains dominant over the jet.
    const curl = Math.sin(puff.phase + puff.age * 2.5) * 9;
    const turn = puff.phase + puff.age * 0.65;
    puff.vx += Math.cos(turn) * curl * dt;
    puff.vy += Math.sin(turn) * curl * dt;
    const decay = Math.exp(-1.35 * dt);
    const travel = (1 - decay) / 1.35;
    const x = puff.x + puff.vx * travel, y = puff.y + puff.vy * travel;
    const wall = arena.traceSegment(puff.x, puff.y, x, y, 0);
    if (wall) {
      const normalSpeed = puff.vx * wall.normalX + puff.vy * wall.normalY;
      if (normalSpeed < 0) {
        puff.vx -= normalSpeed * wall.normalX;
        puff.vy -= normalSpeed * wall.normalY;
      }
      const point = arena.clampPoint(wall.x + puff.vx * travel * (1 - wall.t),
        wall.y + puff.vy * travel * (1 - wall.t));
      puff.x = point.x; puff.y = point.y;
    } else { puff.x = x; puff.y = y; }
    puff.vx *= decay; puff.vy *= decay;
    puff.age += dt;
    puff.radius = 5 + 11 * Math.sqrt(Math.min(1, puff.age / GAS_LIFE));
  }

  function paintGasSprite(ctx, x, y) {
    const gradient = ctx.createRadialGradient(x - 2, y - 2, 0, x, y, 16);
    gradient.addColorStop(0, "rgba(151,187,71,0.8)");
    gradient.addColorStop(0.3, "rgba(105,151,48,0.65)");
    gradient.addColorStop(0.65, "rgba(48,104,43,0.3)");
    gradient.addColorStop(1, "rgba(21,65,38,0)");
    ctx.fillStyle = gradient;
    ctx.fillRect(x - 16, y - 16, 32, 32);
  }

  function drawGasCloud({ entity }, ctx) {
    const scale = resolveDeviceScale(ctx);
    const sprite = scale ? gasSprites.get("poison-gas-soft", 32, scale, paintGasSprite) : null;
    ctx.save();
    const alpha = ctx.globalAlpha;
    for (const puff of entity.puffs) {
      const fadeIn = Math.min(1, puff.age / 0.1);
      const fadeOut = Math.min(1, (GAS_LIFE - puff.age) / 0.85);
      const opacity = fadeIn * Math.max(0, fadeOut) * 0.38;
      // Two softly overlapping lobes give the cloud an irregular silhouette.
      for (let lobe = 0; lobe < 2; lobe++) {
        const phase = puff.phase + puff.age * 0.7 + lobe * 2.7;
        const r = puff.radius * (lobe ? 0.76 : 1.2);
        ctx.save();
        ctx.globalAlpha = alpha * opacity * (lobe ? 0.7 : 1);
        ctx.translate(puff.x + Math.cos(phase) * puff.radius * 0.2,
          puff.y + Math.sin(phase) * puff.radius * 0.2);
        ctx.rotate(phase);
        ctx.scale(r / 16 * 1.15, r / 16 * 0.9);
        if (sprite) ctx.drawImage(sprite.canvas, -16, -16, sprite.worldWidth, sprite.worldWidth);
        else paintGasSprite(ctx, 0, 0);
        ctx.restore();
      }
    }
    ctx.restore();
  }

  function createGasCloud(x, y) {
    return {
      kind: "poison-gas-cloud", combatKind: "zone", lifecycle: "independent", attackTags: ["poison"],
      x, y, radius: 0, life: Number.MAX_SAFE_INTEGER, indestructible: true,
      drawLayer: "foreground", puffs: [], emitting: true, motionHistory: new Map(),
      update({ entity, game, services }, dt) {
        if (!(dt > 0)) return;
        const enemies = [], movers = [], nextMotion = new Map();
        const seen = new Set();
        function addMover(body) {
          if (!body || seen.has(body) || !canShareContactLayer(entity, body)) return;
          seen.add(body);
          const radius = Number.isFinite(body.radius) ? body.radius : 0;
          const previous = entity.motionHistory.get(body);
          const px = body.isCombatEntity
            ? (previous ? previous.x : body.previousX)
            : body.prevX;
          const py = body.isCombatEntity
            ? (previous ? previous.y : body.previousY)
            : body.prevY;
          nextMotion.set(body, { x: body.x, y: body.y });
          if (!(radius > 0) || !Number.isFinite(px) || !Number.isFinite(py)) return;
          const dx = body.x - px, dy = body.y - py;
          const distance = Math.hypot(dx, dy);
          // Discontinuous teleports are not a gust across the whole arena.
          if (distance < EPSILON || distance > Math.max(radius * 4, 1200 * dt)) return;
          movers.push({ x: body.x, y: body.y, radius, dx, dy });
        }
        services.forEachContactEnemy(target => { enemies.push(target); addMover(target); });
        services.forEachAlly(addMover);
        addMover(services.getBall(entity.ownerInstanceId));
        for (const other of game.combatEntities) {
          if (other !== entity && other.entityActive !== false && other.kind !== "poison-gas-cloud") addMover(other);
        }
        entity.motionHistory = nextMotion;
        const arena = resolveArenaGeometry(game);
        const exposed = new Set();
        let write = 0;
        for (const puff of entity.puffs) {
          const x = puff.x, y = puff.y;
          advanceGas(puff, dt, arena, movers);
          if (puff.age + EPSILON >= GAS_LIFE) continue;
          entity.puffs[write++] = puff;
          for (const target of enemies) {
            if (exposed.has(target)) continue;
            const px = Number.isFinite(target.prevX) ? target.prevX : target.x;
            const py = Number.isFinite(target.prevY) ? target.prevY : target.y;
            if (firstSegmentCircleContact(px - x, py - y, target.x - puff.x,
              target.y - puff.y, 0, 0, target.radius + puff.radius) !== null) exposed.add(target);
          }
        }
        entity.puffs.length = write;
        for (const target of exposed) services.applyEffect(target, createGasExposure());
        if (!entity.emitting && !write) entity.entityActive = false;
      },
      draw: drawGasCloud
    };
  }

  const poisonGasDefinition = {
    id: "poisonGas", name: "毒气", englishName: "Poison Gas", color: "#174c34",
    description: "每6.8秒朝敌方喷射60°毒气，持续3秒 / 气团存续3.2秒并可受移动单位扰动 / 接触每0.2秒伤害1 / 攻击及移动速度降至60%",
    stats: { radius: 15, speed: 150, maxHp: 100 }, rosterType: "normal", rionCycleDuration: COOLDOWN + SPRAY_DURATION + 0.2,
    createBehavior(services) {
      let cooldown = COOLDOWN, remaining = 0, untilEmit = 0, heading = 0, cloud = null;
      function stopSpray() {
        if (cloud) cloud.emitting = false;
        cloud = null; remaining = 0;
      }
      function emit(ball) {
        const target = services.getOpponent();
        if (target) heading = Math.atan2(target.y - ball.y, target.x - ball.x);
        const x = ball.x + Math.cos(heading) * (ball.radius + 3);
        const y = ball.y + Math.sin(heading) * (ball.radius + 3);
        if (!cloud || cloud.entityActive === false) cloud = services.spawnCombatEntity(createGasCloud(x, y));
        cloud.puffs.push(createGasPuff(x, y, heading), createGasPuff(x, y, heading));
      }
      return {
        update({ ball }, dt) {
          cooldown = Math.max(0, cooldown - dt);
          if (remaining > 0) {
            remaining -= dt; untilEmit -= dt;
            if (remaining <= EPSILON) stopSpray();
            else if (untilEmit <= EPSILON) { emit(ball); untilEmit += EMIT_INTERVAL; }
          } else if (cooldown <= EPSILON && services.getOpponent()) {
            cooldown = COOLDOWN; remaining = SPRAY_DURATION; untilEmit = EMIT_INTERVAL;
            emit(ball);
          }
        },
        getNextTransitionIn() {
          if (remaining > EPSILON) return Math.max(EPSILON, Math.min(remaining, untilEmit));
          return cooldown > EPSILON ? cooldown : undefined;
        },
        onDeath: stopSpray, onBorrowEnd: stopSpray, onAbilitySealed: stopSpray,
        onBattleEnd: stopSpray, onBattleDispose: stopSpray,
        getPoisonGasState() { return { cooldown, remaining, heading }; }
      };
    }
  };
  registerBall(poisonGasDefinition);
  return { poisonGasDefinition, createGasCloud, createGasPuff, createGasExposure,
    advanceGas, disturbGas, POISON_GAS_EXPOSURE_ID: EXPOSURE_ID };
});
