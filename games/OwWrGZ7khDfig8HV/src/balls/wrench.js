(function initializeWrench(root, factory) {
  const api = factory(typeof module === "object" && module.exports
    ? { ...require("../core/ball-registry.js"), ...require("../core/arena-geometry.js") }
    : root.BallBattle);
  if (typeof module === "object" && module.exports) module.exports = api;
  root.BallBattle = Object.assign(root.BallBattle || {}, api);
})(globalThis, function createWrenchPlugin({ registerBall, resolveArenaGeometry }) {
  const TAU = Math.PI * 2;
  const LENGTH = 50;
  const HALF_LENGTH = LENGTH / 2;
  const EDGE_RADIUS = Math.hypot(HALF_LENGTH, 5.2);
  const JAW_SEAT = 19.55;
  const RING_X = -20.85;
  const RING_RADIUS = 3.15;
  const SPEED = 300;
  const SPIN = TAU * 1.65;
  const MAX_CONTACT_STEP = 1 / 240;
  const CATCH_RADIUS = 8;
  const REPAIR_TIME = 2.8;
  const REPAIR_HEAL = 5;
  const EPSILON = 1e-9;
  const COLOR = "#a6abb2";
  // Sample the drawn metal outline in local coordinates, including both jaws and their notch.
  const OUTLINE = [
    [-16.8, -2.2], [13, -2.55], [16.5, -4.1], [20.3, -6.6], [24.8, -6.3], [25, -5.2],
    [20.7, -3.15], [JAW_SEAT, 0], [20.7, 3.15], [25, 5.2], [24.8, 6.3], [20.3, 6.6],
    [16.5, 4.1], [13, 2.55], [-16.8, 2.2], [-18.8, 4.15], [-21.5, 4.65], [-23.9, 3.3],
    [-24.95, 0], [-23.9, -3.3], [-21.5, -4.65], [-18.8, -4.15]
  ];

  function handPosition(ball, arena) {
    return arena.clampPoint(ball.x + ball.radius, ball.y, 2);
  }

  function drawWrench(canvas, x, y, angle) {
    canvas.save();
    canvas.translate(x, y);
    canvas.rotate(angle);
    canvas.beginPath();
    canvas.moveTo(-16.8, -2.2);
    canvas.lineTo(13, -2.55);
    canvas.bezierCurveTo(17, -2.55, 19.7, -9.1, 24.8, -6.3);
    canvas.lineTo(25, -5.2); canvas.lineTo(20.7, -3.15);
    canvas.lineTo(JAW_SEAT, 0); canvas.lineTo(20.7, 3.15);
    canvas.lineTo(25, 5.2); canvas.lineTo(24.8, 6.3);
    canvas.bezierCurveTo(19.7, 9.1, 17, 2.55, 13, 2.55);
    canvas.lineTo(-16.8, 2.2);
    canvas.bezierCurveTo(-18.3, 4.9, -21.7, 5.45, -23.9, 3.3);
    canvas.bezierCurveTo(-25.35, 1.9, -25.35, -1.9, -23.9, -3.3);
    canvas.bezierCurveTo(-21.7, -5.45, -18.3, -4.9, -16.8, -2.2);
    canvas.closePath();
    canvas.moveTo(RING_X + RING_RADIUS, 0);
    canvas.arc(RING_X, 0, RING_RADIUS, 0, TAU, true);
    canvas.closePath();
    canvas.lineJoin = "round";
    canvas.lineWidth = 3.8;
    canvas.strokeStyle = "rgba(168, 198, 244, 0.17)";
    canvas.stroke();
    canvas.fillStyle = "#dce4ee";
    canvas.fill("evenodd");
    canvas.lineWidth = 0.8;
    canvas.strokeStyle = "#f1f7ff";
    canvas.stroke();
    canvas.restore();
  }

  function wrenchContact(entity, x, y, radius, cos, sin) {
    const dx = x - entity.x, dy = y - entity.y;
    if (dx * dx + dy * dy > (EDGE_RADIUS + radius) ** 2) return null;
    const localX = dx * cos + dy * sin, localY = -dx * sin + dy * cos;
    let closestX, closestY, normalX, normalY, distanceSq = Infinity;
    let inside = false;
    for (let i = 0; i < OUTLINE.length; i++) {
      const [x1, y1] = OUTLINE[i], [x2, y2] = OUTLINE[(i + 1) % OUTLINE.length];
      const edgeX = x2 - x1, edgeY = y2 - y1;
      if ((y1 > localY) !== (y2 > localY) && localX < x1 + edgeX * (localY - y1) / edgeY) inside = !inside;
      const projection = ((localX - x1) * edgeX + (localY - y1) * edgeY) / (edgeX * edgeX + edgeY * edgeY);
      const t = Math.max(0, Math.min(1, projection));
      const px = x1 + edgeX * t, py = y1 + edgeY * t;
      const distance = (localX - px) ** 2 + (localY - py) ** 2;
      if (distance >= distanceSq) continue;
      closestX = px; closestY = py; distanceSq = distance;
      normalX = edgeY; normalY = -edgeX;
    }

    const ringDx = localX - RING_X;
    const ringDistance = Math.hypot(ringDx, localY);
    if (ringDistance < RING_RADIUS) inside = false;
    if ((ringDistance - RING_RADIUS) ** 2 < distanceSq) {
      normalX = ringDistance > EPSILON ? -ringDx / ringDistance : -1;
      normalY = ringDistance > EPSILON ? -localY / ringDistance : 0;
      closestX = RING_X - normalX * RING_RADIUS;
      closestY = -normalY * RING_RADIUS;
      distanceSq = (ringDistance - RING_RADIUS) ** 2;
    }
    if (!inside && distanceSq > radius * radius) return null;

    const distance = Math.sqrt(distanceSq);
    if (distance > EPSILON) {
      const sign = inside ? -1 : 1;
      normalX = sign * (localX - closestX) / distance;
      normalY = sign * (localY - closestY) / distance;
    } else {
      const length = Math.hypot(normalX, normalY);
      normalX /= length; normalY /= length;
    }
    return { x: entity.x + closestX * cos - closestY * sin, y: entity.y + closestX * sin + closestY * cos,
      nx: normalX * cos - normalY * sin, ny: normalX * sin + normalY * cos };
  }

  function bounceAtContact(entity, target, { x, y, nx, ny }, locked) {
    // Include the velocity of the spinning metal at the actual contact point.
    const surfaceVx = entity.vx - (y - entity.y) * SPIN;
    const surfaceVy = entity.vy + (x - entity.x) * SPIN;
    const targetVx = locked ? 0 : target.vx;
    const targetVy = locked ? 0 : target.vy;
    const closing = (surfaceVx - targetVx) * nx + (surfaceVy - targetVy) * ny;
    if (closing <= EPSILON) return;

    // Exchange normal velocity for two moving bodies. A locked body acts like a wall.
    const impulse = (locked ? 2 : 1) * closing;
    const vx = entity.vx - impulse * nx, vy = entity.vy - impulse * ny;
    const magnitude = Math.hypot(vx, vy);
    entity.vx = SPEED * (magnitude > EPSILON ? vx / magnitude : -nx);
    entity.vy = SPEED * (magnitude > EPSILON ? vy / magnitude : -ny);
    if (locked) return;

    const speed = Math.hypot(targetVx, targetVy);
    const storedSpeed = Math.hypot(target.storedVx, target.storedVy);
    const nextVx = targetVx + impulse * nx, nextVy = targetVy + impulse * ny;
    const nextMagnitude = Math.hypot(nextVx, nextVy);
    const headingX = nextMagnitude > EPSILON ? nextVx / nextMagnitude : nx;
    const headingY = nextMagnitude > EPSILON ? nextVy / nextMagnitude : ny;
    target.vx = (speed || nextMagnitude) * headingX;
    target.vy = (speed || nextMagnitude) * headingY;
    target.storedVx = (storedSpeed || speed || nextMagnitude) * headingX;
    target.storedVy = (storedSpeed || speed || nextMagnitude) * headingY;
  }


  function impactParticles(services, x, y) {
    services.spawnParticleBurst({ kind: "wrench-sparks", x, y, count: 7,
      colors: ["#c7d9ed", "#ffffff", "#90a8c5"], life: 0.19, drag: 5,
      minDiameter: 0.65, maxDiameter: 1.75, minSpeed: 25, maxSpeed: 100 });
  }

  function createWrench(origin, angle, onCatch) {
    let touching = new Set();
    let nextTouching = new Set();
    return {
      kind: "thrown-wrench", combatKind: "projectile", lifecycle: "owner-bound",
      indestructible: true, life: Number.MAX_SAFE_INTEGER, radius: EDGE_RADIUS,
      x: origin.x, y: origin.y, vx: Math.cos(angle) * SPEED, vy: Math.sin(angle) * SPEED,
      angle, bounced: false, drawLayer: "foreground",
      update({ entity, game, services }, dt) {
        const arena = resolveArenaGeometry(game);
        const hand = handPosition(entity.owner, arena);
        let remaining = dt;
        const samples = Math.ceil(dt / MAX_CONTACT_STEP) + 64;
        for (let step = 0; remaining > EPSILON && step < samples; step++) {
          const slice = Math.min(remaining, MAX_CONTACT_STEP);
          const motion = arena.advanceMotion(entity, slice, { maxSegments: 1 });
          const elapsed = slice - motion.remainingTime;
          remaining -= elapsed;
          entity.x = motion.x; entity.y = motion.y;
          entity.vx = motion.vx; entity.vy = motion.vy;
          entity.angle += SPIN * elapsed;
          const wall = motion.segments[0].hit;
          if (wall) {
            entity.bounced = true;
            impactParticles(services, entity.x - wall.normalX * EDGE_RADIUS,
              entity.y - wall.normalY * EDGE_RADIUS);
          }
          const cos = Math.cos(entity.angle), sin = Math.sin(entity.angle);
          if (entity.bounced && wrenchContact(entity, hand.x, hand.y, CATCH_RADIUS, cos, sin)) {
            entity.entityActive = false;
            onCatch(entity);
            return;
          }
          services.forEachContactEnemy(target => {
            const contact = wrenchContact(entity, target.x, target.y, target.radius, cos, sin);
            if (!contact) {
              if (touching.has(target.instanceId)) services.notifyEntityContact(target, entity, { overlapping: false });
              return;
            }
            nextTouching.add(target.instanceId);
            const profile = services.getContactProfile(target);
            if (profile.solid) services.notifyEntityContact(target, entity);
            if (touching.has(target.instanceId)) return;
            if (profile.solid) bounceAtContact(entity, target, contact, services.isMovementLocked(target));
            if (profile.attackable && services.dealDamage(target, 5, { attackTags: ["physical", "impact"] })) {
              impactParticles(services, contact.x, contact.y);
            }
          });
          touching.clear();
          [touching, nextTouching] = [nextTouching, touching];
        }

        entity.angle %= TAU;
      },
      draw({ entity }, canvas) { drawWrench(canvas, entity.x, entity.y, entity.angle); }
    };
  }

  const wrenchDefinition = {
    id: "wrench", name: "扳手", englishName: "Wrench", color: COLOR,
    description: "以300速度投出50长扳手，反弹接回。碰撞5伤害并转向。维修2.8秒恢复5生命后再投。",
    stats: { radius: 15, speed: 150, maxHp: 100 },
    createBehavior(services) {
      let flight = null;
      let repairRemaining = 0;
      let caughtPose = null;
      function cleanUp() {
        if (flight) flight.entityActive = false;
        flight = null;
        repairRemaining = 0;
      }
      return {
        update({ ball }, dt) {
          if (repairRemaining <= 0) return;
          repairRemaining = Math.max(0, repairRemaining - dt);
          if (repairRemaining > EPSILON) return;
          repairRemaining = 0;
          ball.hp += REPAIR_HEAL;
          services.spawnHitText(ball, "+" + REPAIR_HEAL, { color: "#a7e9bc" });
          services.playSound("ability", { cue: "charge", intensity: 0.55 });
          impactParticles(services, ball.x, ball.y - ball.radius);
        },
        getNextTransitionIn() { return repairRemaining > EPSILON ? repairRemaining : undefined; },
        afterUpdateStep({ ball, game }) {
          if (flight || repairRemaining > 0) return;
          const target = services.getOpponent();
          const capabilities = services.getCapabilities(ball);
          if (!target || !capabilities.canBodyAttack || !capabilities.canDealDamage) return;
          const arena = resolveArenaGeometry(game);
          const hand = handPosition(ball, arena);
          const origin = arena.clampPoint(hand.x, hand.y, EDGE_RADIUS);
          const angle = Math.atan2(target.y - origin.y, target.x - origin.x);
          flight = services.spawnCombatEntity(createWrench(origin, angle, caught => {
            flight = null;
            caughtPose = { x: caught.x - caught.owner.x, y: caught.y - caught.owner.y, angle: caught.angle };
            repairRemaining = REPAIR_TIME;
            services.playSound("ability", { cue: "land", intensity: 0.5 });
          }));
          services.playSound("shoot", { intensity: 0.8 });
        },
        drawBefore({ ball }, canvas) {
          canvas.save();
          for (let i = 3; i > 0; i--) {
            canvas.strokeStyle = "rgba(198, 221, 249, " + 0.13 / i + ")";
            canvas.lineWidth = 1.5;
            canvas.beginPath(); canvas.arc(ball.x, ball.y, ball.radius + i * 1.5, 0, TAU); canvas.stroke();
          }
          canvas.restore();
        },
        drawAfter({ ball, game }, canvas) {
          if (flight) return;
          const hand = handPosition(ball, resolveArenaGeometry(game));
          if (repairRemaining > 0) {
            const elapsed = REPAIR_TIME - repairRemaining;
            const lift = Math.min(1, elapsed / 0.24);
            const lower = Math.max(0, 1 - repairRemaining / 0.18);
            const sweep = Math.sin(elapsed * TAU * 1.45) * 0.29;
            const repairAngle = Math.PI / 2 + sweep;
            const reach = ball.radius + 0.9 + JAW_SEAT;
            const x = ball.x + caughtPose.x * (1 - lift) - Math.cos(repairAngle) * reach * lift;
            const y = ball.y + caughtPose.y * (1 - lift) - Math.sin(repairAngle) * reach * lift;
            const turn = Math.atan2(Math.sin(repairAngle - caughtPose.angle), Math.cos(repairAngle - caughtPose.angle));
            const target = services.getOpponent();
            const nextAngle = target ? Math.atan2(target.y - hand.y, target.x - hand.x) : 0;
            const angle = caughtPose.angle + turn * lift;
            const lowerTurn = Math.atan2(Math.sin(nextAngle - angle), Math.cos(nextAngle - angle));
            drawWrench(canvas, x + (hand.x - x) * lower, y + (hand.y - y) * lower, angle + lowerTurn * lower);
          } else {
            const target = services.getOpponent();
            const angle = target ? Math.atan2(target.y - hand.y, target.x - hand.x) : 0;
            drawWrench(canvas, hand.x, hand.y, angle);
          }
        },
        onDeath: cleanUp, onBorrowEnd: cleanUp, onAbilitySealed: cleanUp, onBattleDispose: cleanUp
      };
    }
  };
  registerBall(wrenchDefinition);
  return { wrenchDefinition };
});
