(function initializePachinko(root, factory) {
  const api = factory(typeof module === "object" && module.exports
    ? { ...require("../core/ball-registry.js"), ...require("../core/arena-geometry.js"),
      ...require("../core/knockback.js") } : root.BallBattle);
  if (typeof module === "object" && module.exports) module.exports = api;
  root.BallBattle = Object.assign(root.BallBattle || {}, api);
})(globalThis, function createPachinkoPlugin({ registerBall, resolveArenaGeometry, getArenaWallContacts, createKnockbackEffect }) {
  const COLOR = "#df259f";
  const EPSILON = 1e-8;
  const FIELD_COOLDOWN = 5;
  const FIELD_DURATION = 3;
  const FADE_TIME = 0.3;
  const PEG_RADIUS = 7.5;
  const BUILD_COOLDOWN = 7.6;
  const FLIPPER_LENGTH = 15;
  const FLIPPER_RADIUS = 2.75;
  const FLIPPER_ANIMATION = 0.25;

  function fieldOpacity(age) {
    return Math.max(0, Math.min(1, (FIELD_DURATION + FADE_TIME - age) / FADE_TIME));
  }

  function pegPositions(arena, owner, enemies) {
    const count = Math.max(3, Math.min(5, Math.round(arena.area / 10000)));
    const margin = Math.max(PEG_RADIUS, Math.min(arena.width, arena.height) * 0.17);
    const positions = [];
    const balls = [owner, ...enemies];
    // Keep the most open of a fixed pool of random points for each post.
    for (let index = 0; index < count; index++) {
      let best, bestScore = -Infinity;
      for (let attempt = 0; attempt < 20; attempt++) {
        const candidate = arena.samplePoint(Math.random, margin);
        let score = Infinity;
        for (const peg of positions) {
          score = Math.min(score, Math.hypot(candidate.x - peg.x, candidate.y - peg.y) - PEG_RADIUS * 2);
        }
        for (const ball of balls) {
          const clearance = Math.hypot(candidate.x - ball.x, candidate.y - ball.y) - ball.radius - PEG_RADIUS;
          if (clearance < 12) score = Math.min(score, clearance * 2);
        }
        if (score > bestScore) { best = candidate; bestScore = score; }
      }
      positions.push(best);
    }
    return positions;
  }

  function drawCabinet(canvas, arena, age) {
    canvas.save();
    arena.tracePath(canvas);
    canvas.clip();
    canvas.translate(arena.left, arena.top);
    canvas.scale(arena.width / 100, arena.height / 100);
    const fill = (color, x, y, width, height) => {
      canvas.fillStyle = color;
      canvas.fillRect(x, y, width, height);
    };
    const tick = Math.floor(age * 16);
    canvas.globalAlpha *= 0.83 * fieldOpacity(age) * Math.min(1, (tick + 1) / 5);
    fill("rgba(24, 17, 32, 0.76)", 0, 0, 100, 100);
    fill("#282032", 4, 14, 92, 74);
    fill("#342639", 7, 15, 86, 72);
    fill("#251e2c", 11, 16, 78, 67);
    for (let y = 19; y < 82; y += 5) {
      fill("#2b2232", 12, y, 76, 2);
      for (let x = 14 + (y % 2) * 3; x < 88; x += 6) fill("#362a3b", x, y + 1, 1, 1);
    }
    // Stepped cabinet shoulders open into two ball-return channels.
    for (const side of [1, -1]) {
      const panel = (color, x, y, w, h) => fill(color, side > 0 ? x : 100 - x - w, y, w, h);
      panel("#573749", 2, 12, 9, 3);
      panel("#674051", 3, 15, 3, 69);
      panel("#392934", 6, 17, 4, 62);
      panel("#201923", 7, 20, 2, 55);
      panel("#674051", 5, 81, 5, 4);
      panel("#573749", 8, 85, 8, 3);
      panel("#392934", 14, 88, 14, 4);
      for (let y = 23; y < 77; y += 9) panel("#634756", 4, y, 1, 4);
      const returnY = 72 - (tick * 2 + (side < 0 ? 20 : 0)) % 51;
      panel("#8c6a6a", 7, returnY, 2, 2);
      panel("#53404b", 7, returnY + 2, 2, 3);
    }

    // Header lamps chase in short blocks and the feed gate rocks through three pixel poses.
    fill("#513444", 7, 4, 86, 8);
    fill("#6d465d", 10, 3, 80, 2);
    fill("#231b28", 12, 6, 76, 4);
    for (let lamp = 0; lamp < 15; lamp++) {
      const lit = (lamp + tick) % 7;
      fill(lit === 0 ? "#d09a79" : lit === 1 ? "#945d64" : "#4a3245", 14 + lamp * 5, 7, 3, 2);
    }
    fill("#664458", 44, 11, 12, 5);
    fill("#201923", 46, 12, 8, 6);
    fill("#ad795f", 47 + Math.floor(tick / 4) % 3 * 2, 13, 2, 2);
    fill("#614359", 43, 17, 4, 2);
    fill("#614359", 53, 17, 4, 2);

    // Return slots and a stepped indicator passing underneath the grate.
    fill("#634253", 22, 86, 56, 2);
    fill("#28202c", 23, 88, 54, 8);
    for (let slot = 0; slot < 7; slot++) {
      const x = 25 + slot * 7;
      fill("#735064", x, 88, 1, 6);
      fill("#1a161e", x + 1, 89, 5, 4);
      fill(Math.floor(tick / 3) % 7 === slot ? "#c38a72" : "#624353", x + 2, 93, 3, 1);
    }
    fill("#573c50", 24, 96, 52, 1);
    canvas.restore();
  }

  function createCabinet(arena) {
    return {
      kind: "pachinko-cabinet", x: arena.centerX, y: arena.centerY,
      life: FIELD_DURATION + FADE_TIME, drawLayer: "background",
      draw({ effect }, canvas) { drawCabinet(canvas, arena, effect.age); }
    };
  }

  function applyKick(services, target, kind, nx, ny, speedMultiplier, duration) {
    services.applyEffect(target, createKnockbackEffect({ id: kind, directionX: nx, directionY: ny,
      speedMultiplier, duration }));
  }

  function createPeg({ x, y }) {
    let touching = new Set();
    let impactAge = -Infinity;
    let impactX = 0, impactY = 0;
    return {
      kind: "pachinko-peg", life: FIELD_DURATION + FADE_TIME, x, y, radius: PEG_RADIUS,
      drawLayer: "background", indestructible: true,
      update({ entity, services }) {
        if (entity.age >= FIELD_DURATION - EPSILON) return;
        const next = new Set();
        services.forEachContactEnemy(target => {
          const dx = target.x - x, dy = target.y - y;
          const distance = Math.hypot(dx, dy);
          const overlapping = distance <= PEG_RADIUS + target.radius;
          const profile = services.getContactProfile(target);
          if (profile.solid) services.notifyEntityContact(target, entity, { overlapping });
          if (!overlapping) return;
          next.add(target.instanceId);
          if (touching.has(target.instanceId)) return;
          impactX = distance > EPSILON ? dx / distance : 0;
          impactY = distance > EPSILON ? dy / distance : -1;
          if (profile.attackable) services.dealDamage(target, 5, { attackTags: ["physical", "impact"] });
          if (profile.solid) applyKick(services, target, "pachinko-peg-kick", impactX, impactY, 4, 0.2);
          impactAge = entity.age;
          services.spawnParticleBurst({ kind: "pachinko-peg-sparks",
            x: x + impactX * PEG_RADIUS, y: y + impactY * PEG_RADIUS,
            count: 8, colors: ["#fff3e1", "#e4c0a3", "#ac8c87"], life: 0.23, drag: 6,
            shape: "rect", minLength: 0.8, maxLength: 2.1, minWidth: 0.55, maxWidth: 1.1, initialRadius: 0.6,
            minSpeed: 22, maxSpeed: 69, directionAngle: Math.atan2(impactY, impactX), directionSpread: 1.65 });
          services.playSound("ability", { cue: "reflect", intensity: 0.65 });
        });
        touching = next;
      },
      draw({ entity }, canvas) {
        const sinceImpact = entity.age - impactAge;
        const recoil = sinceImpact < 0.22 ? Math.sin(sinceImpact * 46) * Math.exp(-sinceImpact * 16) : 0;
        const age = Math.min(1, entity.age / 0.17);
        canvas.save();
        canvas.globalAlpha *= fieldOpacity(entity.age);
        canvas.translate(Math.round(x), Math.round(y));
        canvas.fillStyle = "#201721";
        canvas.fillRect(-6, -5, 12, 12);
        canvas.fillRect(-4, -7, 8, 16);
        canvas.translate(-Math.round(impactX * recoil * 2), -Math.round(impactY * recoil * 2));
        const lift = 0.65 + 0.35 * (1 - (1 - age) ** 3);
        canvas.scale(lift, lift);
        canvas.fillStyle = "#755761";
        canvas.fillRect(-7, -4, 14, 8);
        canvas.fillRect(-5, -6, 10, 12);
        canvas.fillRect(-3, -7, 6, 14);
        canvas.fillStyle = "#bc958a";
        canvas.fillRect(-4, -5, 8, 2);
        canvas.fillRect(-5, -3, 2, 6);
        canvas.fillStyle = "#43303a";
        canvas.fillRect(-3, -3, 6, 6);
        canvas.fillStyle = "#261c26";
        canvas.fillRect(-2, 0, 4, 1);
        canvas.fillStyle = "#9b7174";
        canvas.fillRect(2, 4, 2, 1);
        if (sinceImpact < 0.065) {
          canvas.fillStyle = "#fff7e9";
          canvas.fillRect(Math.round(impactX * 4) - 1, Math.round(impactY * 4) - 1, 3, 3);
        }
        canvas.restore();
      }
    };
  }

  function flipperPose(entity, nx, ny, side, strikeAt) {
    const elapsed = entity.age - strikeAt;
    const upTime = 0.075, swing = 0.96;
    let lift = 0, angularSpeed = 0;
    if (elapsed < upTime) {
      lift = swing * (1 - (1 - elapsed / upTime) ** 2);
      angularSpeed = 2 * swing * (1 - elapsed / upTime) / upTime;
    } else if (elapsed < FLIPPER_ANIMATION) {
      const progress = (elapsed - upTime) / (FLIPPER_ANIMATION - upTime);
      lift = swing * (1 - progress ** 2 * (3 - 2 * progress));
      angularSpeed = -6 * swing * progress * (1 - progress) / (FLIPPER_ANIMATION - upTime);
    }
    const turn = -0.28 + lift;
    const sin = Math.sin(turn), cos = Math.cos(turn);
    const tx = -ny, ty = nx;
    return {
      x: entity.x + tx * side * 17, y: entity.y + ty * side * 17,
      dx: nx * sin - tx * side * cos, dy: ny * sin - ty * side * cos,
      swingX: nx * cos + tx * side * sin, swingY: ny * cos + ty * side * sin,
      angularSpeed
    };
  }

  function flipperContact(target, pose) {
    const along = Math.max(0, Math.min(FLIPPER_LENGTH,
      (target.x - pose.x) * pose.dx + (target.y - pose.y) * pose.dy));
    const x = pose.x + along * pose.dx, y = pose.y + along * pose.dy;
    const dx = target.x - x, dy = target.y - y;
    const distance = Math.hypot(dx, dy);
    if (distance > target.radius + FLIPPER_RADIUS + 0.75) return null;
    if (distance > EPSILON) return { x, y, nx: dx / distance, ny: dy / distance, along, distance };
    const side = target.vx * pose.swingX + target.vy * pose.swingY > 0 ? -1 : 1;
    return { x, y, nx: side * pose.swingX, ny: side * pose.swingY, along, distance };
  }

  function drawFlipper(canvas, pose) {
    canvas.save();
    canvas.translate(pose.x, pose.y);
    canvas.rotate(Math.atan2(pose.dy, pose.dx));
    canvas.fillStyle = "#231a24";
    canvas.fillRect(-4, -4, 8, 8);
    canvas.fillRect(-2, -5, 4, 10);
    canvas.fillStyle = "#b68763";
    canvas.fillRect(-2, -2, 4, 4);
    canvas.fillStyle = "#432934";
    canvas.fillRect(1, -3, FLIPPER_LENGTH - 1, 6);
    canvas.fillRect(FLIPPER_LENGTH, -2, 2, 4);
    canvas.fillStyle = "#a54660";
    canvas.fillRect(2, -2, FLIPPER_LENGTH - 2, 4);
    canvas.fillRect(FLIPPER_LENGTH, -1, 1, 2);
    canvas.fillStyle = "#ca7d69";
    canvas.fillRect(4, -2, FLIPPER_LENGTH - 8, 1);
    canvas.fillStyle = "#693449";
    for (let x = 5; x < FLIPPER_LENGTH - 2; x += 3) canvas.fillRect(x, 0, 1, 2);
    canvas.restore();
  }

  function createFlippers(arena, { x, y, normalX, normalY }) {
    const center = arena.clampPoint(x, y, 10);
    // Keep the hinges on the hit wall even on corner contacts.
    if (arena.shape === "circle") Object.assign(center, arena.clampPoint(x, y, 12));
    else if (normalY) center.x = arena.clampPoint(center.x, arena.centerY, 22).x;
    else center.y = arena.clampPoint(arena.centerX, center.y, 22).y;
    const strikes = [-Infinity, -Infinity];
    const posesAt = entity => [-1, 1].map((side, i) => flipperPose(entity, normalX, normalY, side, strikes[i]));
    let touching = new Set();
    return {
      kind: "pachinko-flippers", ...center, life: Number.MAX_SAFE_INTEGER, radius: 21,
      drawLayer: "background", indestructible: true,
      update({ entity, services }) {
        const poses = posesAt(entity);
        const next = new Set();
        services.forEachContactEnemy(target => {
          if (!services.getContactProfile(target).solid) return;
          let best = null, blade = -1;
          for (let i = 0; i < poses.length; i++) {
            const contact = flipperContact(target, poses[i]);
            if (contact && (!best || contact.distance < best.distance)) { best = contact; blade = i; }
          }
          const held = touching.has(target.instanceId);
          if (held && best) next.add(target.instanceId);
          const penetration = best ? target.radius + FLIPPER_RADIUS - best.distance : -Infinity;
          services.notifyEntityContact(target, entity, { overlapping: penetration >= 0 });
          if (penetration < 0 || services.isMovementLocked(target)) return;

          const { nx, ny, along } = best;
          const pose = poses[blade];
          const surfaceNormal = (pose.swingX * nx + pose.swingY * ny) * along;
          const incoming = target.vx * nx + target.vy * ny;
          if (held || incoming - pose.angularSpeed * surfaceNormal >= -EPSILON) return;

          // Seat the ball outside the contact face before reflecting its relative motion.
          Object.assign(target, arena.clampPoint(target.x + nx * (penetration + 0.5),
            target.y + ny * (penetration + 0.5), target.radius));
          if (entity.age - strikes[blade] >= FLIPPER_ANIMATION) {
            strikes[blade] = entity.age;
            poses[blade] = flipperPose(entity, normalX, normalY, blade === 0 ? -1 : 1, entity.age);
          }
          const impulse = 2 * (poses[blade].angularSpeed * surfaceNormal - incoming);
          const vx = target.vx + nx * impulse, vy = target.vy + ny * impulse;
          const speed = Math.hypot(vx, vy);
          applyKick(services, target, "pachinko-flipper-kick", speed > EPSILON ? vx / speed : nx,
            speed > EPSILON ? vy / speed : ny, 6, 0.4);
          next.add(target.instanceId);
          services.spawnParticleBurst({ kind: "pachinko-flipper-dust", x: best.x + nx * FLIPPER_RADIUS,
            y: best.y + ny * FLIPPER_RADIUS, count: 5, shape: "rect", colors: ["#d8a57b", "#a26b60"],
            minLength: 0.8, maxLength: 2.2, minWidth: 0.65, maxWidth: 1, life: 0.17, drag: 7,
            minSpeed: 22, maxSpeed: 67, directionAngle: Math.atan2(ny, nx), directionSpread: 1.65 });
          services.playSound("ability", { cue: "reflect", intensity: 0.85 });
        });
        touching = next;
      },
      draw({ entity }, canvas) {
        for (const pose of posesAt(entity)) drawFlipper(canvas, pose);
      }
    };
  }

  const pachinkoDefinition = {
    id: "pachinko", name: "柏青哥", englishName: "Pachinko", color: COLOR,
    description: "本体碰撞3伤害。冷却5秒展开3秒钉板，柱子5伤害并以4倍速击退0.2秒。碰边建造永久翻板，开局与建造后冷却7.6秒，触碰翻板以6倍速击退0.4秒。",
    stats: { radius: 15, speed: 150, maxHp: 100 },
    rionCycleDuration: 10,
    createBehavior(services) {
      let nextFieldAt;
      let buildRemaining = BUILD_COOLDOWN;
      return {
        onSpawn({ game }) { nextFieldAt = game.time + FIELD_COOLDOWN; },
        getNextTransitionIn({ game }) {
          const fieldRemaining = (nextFieldAt - game.time) / services.getAttackPeriodScale();
          const remaining = Math.min(fieldRemaining > EPSILON ? fieldRemaining : Infinity,
            buildRemaining > EPSILON ? buildRemaining : Infinity);
          return Number.isFinite(remaining) ? remaining : undefined;
        },
        update({ ball, game }, dt) {
          buildRemaining = Math.max(0, buildRemaining - dt);
          if (nextFieldAt == null) {
            nextFieldAt = game.time - dt * services.getAttackPeriodScale() + FIELD_COOLDOWN;
          }
          if (game.time + EPSILON < nextFieldAt || !services.getCapabilities(ball).canBodyAttack) return;
          nextFieldAt = game.time + FIELD_DURATION + FADE_TIME + FIELD_COOLDOWN;
          const arena = resolveArenaGeometry(game);
          services.spawnVisualEffect(createCabinet(arena));
          for (const position of pegPositions(arena, ball, services.getEnemies())) services.spawnCombatEntity(createPeg(position));
          services.playSound("ability", { cue: "charge", intensity: 0.7 });
        },
        onCollision({ services: contact }, target) { contact.dealDamage(target, 3); },
        onWallBounce(context) {
          if (buildRemaining > EPSILON) return;
          const [contact] = getArenaWallContacts(context);
          if (!contact) return;
          buildRemaining = BUILD_COOLDOWN;
          services.spawnCombatEntity(createFlippers(resolveArenaGeometry(context.game), contact));
          services.playSound("ability", { cue: "land", intensity: 0.65 });
        }
      };
    }
  };
  registerBall(pachinkoDefinition);
  return { pachinkoDefinition };
});
