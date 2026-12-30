(function initializeYouRen(root, factory) {
  const dependencies = typeof module === "object" && module.exports
    ? Object.assign({}, Object.assign({}, require("../core/ball-registry.js"), require("../core/arena-geometry.js")), require("../core/contact-model.js"))
    : root.BallBattle;
  const api = factory(dependencies);
  if (typeof module === "object" && module.exports) module.exports = api;
  root.BallBattle = Object.assign(root.BallBattle || {}, api);
})(globalThis, function createYouRenPlugin(dependencies) {
  "use strict";
  const { resolveArenaGeometry, registerBall, firstSegmentCircleContact } = dependencies;
  const RULES = Object.freeze({
    damage: 2, bladeCount: 5, bladeLength: 24, bladeRadius: 2,
    thrustSpeed: 520, returnSpeed: 660, reach: 145, thrustInterval: 0.18,
    thrustRamp: 0.075, returnRamp: 0.09, swordQiLife: 0.2,
    equipTime: 0.06, minimumPark: 0.18, maximumPark: 1.1,
    stepMultiplier: 3.6, stepTime: 0.13, stepCooldown: 0.48, thinkInterval: 0.06,
    orbitRadius: 27, orbitSpeed: Math.PI * 3, orbitTrailLife: 0.085, openingOrbitTime: 0.35,
    spinCooldown: 5, spinReach: 72, spinArcRadius: 20, spinArcAngle: Math.PI * 1.5,
    spinRate: Math.PI * 10, spinOutboundTime: 0.34, spinRoamTime: 0.88, spinReturnTime: 0.37,
    spinRamp: 0.1, spinCenterTrailLife: 0.19, spinTipTrailLife: 0.12
  });
  const EPSILON = 1e-7;
  const TAU = Math.PI * 2;
  const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
  const live = (entity) => entity && entity.entityActive !== false && entity.age < entity.life;
  const OUTBOUND_QI = { aura: "#43c9ac", edge: "#8bf5d9", core: "#e4fff7" };
  const RETURN_QI = { aura: "#e6a64f", edge: "#ffd88c", core: "#fff5d3" };

  function unit(x, y) {
    const distance = Math.hypot(x, y);
    return distance > EPSILON ? { x: x / distance, y: y / distance } : { x: 1, y: 0 };
  }

  function predict(ball, time, size) {
    const motion = resolveArenaGeometry(size).advanceMotion({ x: ball.x, y: ball.y, vx: ball.vx || 0, vy: ball.vy || 0, radius: ball.radius }, time);
    return { x: motion.x, y: motion.y };
  }

  function orbitAngle(index, angle) {
    return angle + index * TAU / RULES.bladeCount;
  }

  function readyPosition(owner, index, angle, arena) {
    const radial = orbitAngle(index, angle);
    const x = owner.x + Math.cos(radial) * RULES.orbitRadius;
    const y = owner.y + Math.sin(radial) * RULES.orbitRadius;
    return arena ? arena.clampPoint(x, y, RULES.bladeLength / 2) : { x, y };
  }

  function readyBladeAngle(index, angle) {
    return orbitAngle(index, angle) + Math.PI / 2;
  }

  // Integrate a trapezoidal velocity profile exactly; short flights use a triangle.
  function sampleYouRenFlight(distance, maxSpeed, rampTime, age) {
    if (distance <= EPSILON) return { distance: 0, speed: 0, duration: 0 };
    const acceleration = maxSpeed / rampTime;
    const ramp = Math.min(rampTime, Math.sqrt(distance / acceleration));
    const peak = acceleration * ramp;
    const cruise = Math.max(0, (distance - peak * ramp) / peak);
    const duration = ramp * 2 + cruise;
    const time = clamp(age, 0, duration);
    if (time >= duration) return { distance, speed: 0, duration };
    if (time < ramp) return { distance: acceleration * time * time / 2, speed: acceleration * time, duration };
    if (time < ramp + cruise) return { distance: peak * (time - ramp / 2), speed: peak, duration };
    const remaining = duration - time;
    return { distance: distance - acceleration * remaining * remaining / 2, speed: acceleration * remaining, duration };
  }

  function travelTime(distance, returning) {
    return sampleYouRenFlight(distance, returning ? RULES.returnSpeed : RULES.thrustSpeed,
      returning ? RULES.returnRamp : RULES.thrustRamp, 0).duration;
  }

  function startFlight(blade, destination) {
    blade.flightX = blade.x; blade.flightY = blade.y;
    blade.flightDistance = Math.hypot(destination.x - blade.x, destination.y - blade.y);
    blade.flightAge = 0; blade.motionSpeed = 0;
  }

  function startSpinRoam(blade) {
    const direction = unit(blade.x - blade.flightX, blade.y - blade.flightY);
    const radius = RULES.spinArcRadius;
    blade.phase = "roaming";
    blade.spinArc = {
      x: blade.x - direction.x * radius,
      y: blade.y - direction.y * radius,
      angle: Math.atan2(direction.y, direction.x)
    };
    blade.flightDistance = RULES.spinArcAngle * radius;
    blade.flightAge = 0;
    blade.motionSpeed = 0;
  }

  function turnToward(angle, target, dt, turnSpeed = 18) {
    const difference = Math.atan2(Math.sin(target - angle), Math.cos(target - angle));
    return angle + clamp(difference, -turnSpeed * dt, turnSpeed * dt);
  }

  function launchYouRenBlade(blade, destination) {
    if (!live(blade) || blade.phase !== "ready" || blade.equip > 0) return false;
    blade.phase = "outbound";
    blade.endX = destination.x; blade.endY = destination.y;
    startFlight(blade, destination);
    blade.hits.clear();
    return true;
  }

  function recallYouRenBlade(blade, arena) {
    if (!live(blade) || blade.phase !== "parked") return false;
    blade.phase = "returning";
    startFlight(blade, readyPosition(blade.owner, blade.index, blade.formationAngle, arena));
    blade.hits.clear();
    return true;
  }

  function drawSwordQi(entity, context) {
    const baseAlpha = context.globalAlpha;
    context.save();
    for (const sample of entity.trail) {
      const dx = sample.endX - sample.x, dy = sample.endY - sample.y;
      if (Math.hypot(dx, dy) <= EPSILON) continue;
      const { x, y } = unit(dx, dy);
      const color = sample.returning ? RETURN_QI : OUTBOUND_QI;
      const life = sample.maxLife;
      const fade = clamp(sample.life / life, 0, 1);
      const startFade = clamp((sample.life - sample.dt) / life, 0, 1);
      const width = (0.5 + sample.power * (sample.spinning ? 5.2 : 3.3)) * fade;
      const startWidth = (0.5 + sample.startPower * (sample.spinning ? 5.2 : 3.3)) * startFade;
      context.globalAlpha = baseAlpha * fade * fade * (sample.spinning ? 0.54 : 0.35);
      context.fillStyle = color.aura;
      context.beginPath();
      context.moveTo(sample.x + y * startWidth, sample.y - x * startWidth);
      context.lineTo(sample.endX + y * width, sample.endY - x * width);
      context.lineTo(sample.endX - y * width, sample.endY + x * width);
      context.lineTo(sample.x - y * startWidth, sample.y + x * startWidth);
      context.closePath();
      context.fill();
      context.globalAlpha = baseAlpha * fade * (0.44 + sample.power * 0.48);
      context.strokeStyle = color.edge;
      context.lineWidth = 0.3 + fade * sample.power * 1.25;
      context.beginPath();
      context.moveTo(sample.x, sample.y);
      context.lineTo(sample.endX, sample.endY);
      context.stroke();
    }
    if (!entity.spinning && (entity.phase === "outbound" || entity.phase === "returning")) {
      const returning = entity.phase === "returning";
      const color = returning ? RETURN_QI : OUTBOUND_QI;
      const speed = returning ? RULES.returnSpeed : RULES.thrustSpeed;
      const power = clamp(entity.motionSpeed / speed, 0, 1);
      const tip = RULES.bladeLength / 2 + 1 + power * 5;
      const tail = -17 - power * 22;
      const spread = 3 + power * 3.5;
      context.translate(entity.x, entity.y);
      context.rotate(entity.motionAngle);
      context.globalAlpha = baseAlpha * power * 0.38;
      context.fillStyle = color.aura;
      context.beginPath();
      context.moveTo(tip, 0);
      context.quadraticCurveTo(0, -spread * 1.65, tail, 0);
      context.quadraticCurveTo(0, spread * 1.65, tip, 0);
      context.fill();
      context.globalAlpha = baseAlpha * power * 0.9;
      context.strokeStyle = color.core;
      context.lineWidth = 0.85;
      for (const sign of [-1, 1]) {
        context.beginPath();
        context.moveTo(tail * 0.69, sign * 1.7);
        context.quadraticCurveTo(3, sign * spread, tip, 0);
        context.stroke();
      }
    }
    context.restore();
  }

  function recordSwordQi(entity, x, y, dt, power, startPower, maxLife, returning = false, spinning = false) {
    if (Math.hypot(entity.x - x, entity.y - y) <= EPSILON) return;
    entity.trail.push({ x, y, endX: entity.x, endY: entity.y,
      power, startPower, returning, spinning, dt, life: maxLife, maxLife });
    if (entity.trail.length > 24) entity.trail.shift();
  }

  function recordSpinTip(entity, startX, startY, startAngle, dt, returning) {
    const turn = entity.angle - startAngle;
    // Subdivide the angle so a fast tip leaves a curve even at 60 Hz.
    const segments = Math.min(24, Math.max(1, Math.ceil(Math.abs(turn) / 0.13)));
    const radius = RULES.bladeLength / 2;
    let x = startX + Math.cos(startAngle) * radius;
    let y = startY + Math.sin(startAngle) * radius;
    for (let index = 1; index <= segments; index++) {
      const t = index / segments;
      const angle = startAngle + turn * t;
      const endX = startX + (entity.x - startX) * t + Math.cos(angle) * radius;
      const endY = startY + (entity.y - startY) * t + Math.sin(angle) * radius;
      const life = RULES.spinTipTrailLife - dt * (1 - t);
      if (life > 0) entity.tipTrail.push({ x, y, endX, endY, life, returning });
      x = endX;
      y = endY;
    }
    if (entity.tipTrail.length > 64) entity.tipTrail.splice(0, entity.tipTrail.length - 64);
  }

  function drawSpinTip(entity, context) {
    if (entity.tipTrail.length === 0) return;
    const baseAlpha = context.globalAlpha;
    context.save();
    context.lineCap = "round";
    for (const sample of entity.tipTrail) {
      const fade = clamp(sample.life / RULES.spinTipTrailLife, 0, 1);
      const color = sample.returning ? RETURN_QI : OUTBOUND_QI;
      context.beginPath();
      context.moveTo(sample.x, sample.y);
      context.lineTo(sample.endX, sample.endY);
      context.globalAlpha = baseAlpha * fade * fade * 0.38;
      context.strokeStyle = color.edge;
      context.lineWidth = 1.5 + fade * 3;
      context.stroke();
      context.globalAlpha = baseAlpha * fade * 0.95;
      context.strokeStyle = color.core;
      context.lineWidth = 0.45 + fade * 0.9;
      context.stroke();
    }
    context.restore();
  }

  function drawBladeHit({ effect }, context) {
    const fade = 1 - effect.age / effect.life;
    const length = 5 + (1 - fade) * 7;
    const width = 0.6 + fade * 1.4;
    const baseAlpha = context.globalAlpha;
    context.save();
    context.translate(effect.x, effect.y);
    context.rotate(effect.angle);
    context.globalAlpha = baseAlpha * fade * 0.6;
    context.fillStyle = effect.color.edge;
    context.beginPath();
    context.moveTo(-length, -length * 0.25);
    context.lineTo(2, -width);
    context.lineTo(length, length * 0.25);
    context.lineTo(-2, width);
    context.closePath();
    context.fill();
    context.globalAlpha = baseAlpha * fade * fade * 0.88;
    context.fillStyle = effect.color.core;
    context.fillRect(-length * 0.4, -0.55, length * 0.8, 1.1);
    context.restore();
  }

  function hitBlade(entity, services, target, x, y, angle, returning) {
    const normal = unit(x - target.x, y - target.y);
    x = target.x + normal.x * target.radius;
    y = target.y + normal.y * target.radius;
    if (!services.dealDamage(target, RULES.damage)) return;
    const color = returning ? RETURN_QI : OUTBOUND_QI;
    services.spawnVisualEffect({ kind: "you-ren-blade-hit", x, y, life: 0.12,
      angle, color, draw: drawBladeHit });
    services.spawnParticleBurst({ x, y, count: 4,
      minDiameter: 0.5, maxDiameter: 1.3, life: 0.12,
      colors: [color.core, color.edge], minSpeed: 18, maxSpeed: 45,
      directionAngle: angle, directionSpread: Math.PI * 0.7 });
  }

  // Sample the moving sword capsule, including the sweep of its two tips.
  // Each sample advances at most about one blade radius at the farthest tip.
  function sweepRotatingBlade(entity, services, start, orbiting) {
    const dx = entity.x - start.x, dy = entity.y - start.y;
    const rotation = entity.angle - start.angle;
    const half = RULES.bladeLength / 2;
    const previousContacts = entity.orbitContacts;
    const contacts = orbiting ? new Set() : null;
    const caps = orbiting ? services.getCapabilities(entity.owner) : null;
    const canHit = !orbiting || (caps.canAct && caps.canBodyAttack);
    services.forEachEnemy(target => {
      const key = target.instanceId;
      if (!orbiting && entity.hits.has(key)) return;
      const targetX = target.prevX == null ? target.x : target.prevX;
      const targetY = target.prevY == null ? target.y : target.prevY;
      const relativeX = dx - (target.x - targetX), relativeY = dy - (target.y - targetY);
      const reach = half + RULES.bladeRadius + target.radius;
      if (firstSegmentCircleContact(start.x - targetX, start.y - targetY,
        entity.x - target.x, entity.y - target.y, 0, 0, reach) === null) return;
      const steps = Math.min(128, Math.max(1, Math.ceil(
        (Math.hypot(relativeX, relativeY) + Math.abs(rotation) * half) / RULES.bladeRadius
      )));
      const radius = RULES.bladeRadius + target.radius;
      let hit = null;
      for (let index = 0; index <= steps; index++) {
        const t = index / steps;
        const x = start.x - targetX + relativeX * t, y = start.y - targetY + relativeY * t;
        const angle = start.angle + rotation * t;
        const u = Math.cos(angle), v = Math.sin(angle);
        const along = clamp(-x * u - y * v, -half, half);
        const contactX = x + along * u, contactY = y + along * v;
        if (contactX * contactX + contactY * contactY > radius * radius) continue;
        if (!hit) hit = { x: target.x + contactX, y: target.y + contactY, angle };
        if (!orbiting) break;
        if (index === steps) contacts.add(key);
      }
      if (!hit || !canHit || (orbiting && previousContacts.has(key))) return;
      if (!orbiting) entity.hits.add(key);
      hitBlade(entity, services, target, hit.x, hit.y, hit.angle, entity.phase === "returning");
    });
    if (orbiting) entity.orbitContacts = contacts;
  }

  function createBlade(owner, index, angle, arena) {
    const position = readyPosition(owner, index, angle, arena);
    return {
      kind: "you-ren-blade", combatKind: "skill", lifecycle: "owner-bound", life: 86400,
      indestructible: true, targetable: false, damage: RULES.damage,
      // Fixed weapons have no breakable surface for the shield/steel-coil prop solver.
      shieldBreakPoints: [],
      attackTags: ["physical", "piercing"], radius: RULES.bladeRadius,
      x: position.x, y: position.y, index, angle: readyBladeAngle(index, angle), formationAngle: angle,
      flightAge: 0, motionSpeed: 0, motionAngle: angle, spinning: false,
      phase: "ready", equip: 0, parkedAge: 0, hits: new Set(), orbitContacts: new Set(), trail: [], tipTrail: [],
      update({ entity, game, services }, dt) {
        const owner = entity.owner;
        const arena = resolveArenaGeometry(game);
        const previousFormation = entity.formationAngle;
        entity.equip = Math.max(0, entity.equip - dt);
        entity.formationAngle += RULES.orbitSpeed * dt;
        for (const sample of entity.trail) sample.life -= dt;
        entity.trail = entity.trail.filter(sample => sample.life > 0);
        if (entity.tipTrail.length) {
          for (const sample of entity.tipTrail) sample.life -= dt;
          entity.tipTrail = entity.tipTrail.filter(sample => sample.life > 0);
        }
        if (entity.phase === "ready") {
          const point = readyPosition(owner, entity.index, entity.formationAngle, arena);
          const previous = {
            x: owner.prevX == null ? owner.x : owner.prevX,
            y: owner.prevY == null ? owner.y : owner.prevY
          };
          // Across an arena wrap, start a new sweep on the arrival side.
          const wrapped = Math.hypot(owner.x - previous.x, owner.y - previous.y) >
            Math.min(arena.width, arena.height) / 2;
          const start = readyPosition(wrapped ? owner : previous, entity.index, previousFormation, arena);
          if (wrapped) {
            entity.orbitContacts.clear();
            entity.trail.length = 0;
            entity.tipTrail.length = 0;
          }
          start.angle = readyBladeAngle(entity.index, previousFormation);
          entity.x = point.x; entity.y = point.y;
          entity.angle = readyBladeAngle(entity.index, entity.formationAngle);
          if (dt > 0) recordSwordQi(entity, start.x, start.y, dt, 0.68, 0.68, RULES.orbitTrailLife);
          sweepRotatingBlade(entity, services, start, true);
          return;
        }
        if (entity.phase === "parked") { entity.parkedAge += dt; return; }
        const returning = entity.phase === "returning";
        const roaming = entity.phase === "roaming";
        const spinning = entity.spinning;
        const spinDuration = roaming ? RULES.spinRoamTime : returning ? RULES.spinReturnTime : RULES.spinOutboundTime;
        const rampTime = spinning ? RULES.spinRamp : returning ? RULES.returnRamp : RULES.thrustRamp;
        const maxSpeed = spinning ? entity.flightDistance / (spinDuration - rampTime)
          : returning ? RULES.returnSpeed : RULES.thrustSpeed;
        const startX = entity.x, startY = entity.y, startAngle = entity.angle;
        const lastAge = entity.flightAge;
        entity.flightAge += dt;
        const sample = sampleYouRenFlight(entity.flightDistance, maxSpeed, rampTime, entity.flightAge);
        const duration = spinning ? spinDuration : sample.duration;
        const finished = entity.flightAge + EPSILON >= duration;
        const progress = finished ? 1 : entity.flightDistance > EPSILON ? sample.distance / entity.flightDistance : 0;
        if (roaming) {
          const arc = entity.spinArc;
          const angle = arc.angle + RULES.spinArcAngle * progress;
          Object.assign(entity, arena.clampPoint(arc.x + Math.cos(angle) * RULES.spinArcRadius,
            arc.y + Math.sin(angle) * RULES.spinArcRadius, RULES.bladeLength / 2));
        } else {
          const destination = returning ? readyPosition(owner, entity.index, entity.formationAngle, arena)
            : { x: entity.endX, y: entity.endY };
          // A moving return endpoint blends into the ready slot.
          entity.x = entity.flightX + (destination.x - entity.flightX) * progress;
          entity.y = entity.flightY + (destination.y - entity.flightY) * progress;
        }
        const direction = unit(entity.x - startX, entity.y - startY);
        entity.motionAngle = Math.atan2(direction.y, direction.x);
        const previousSpeed = entity.motionSpeed;
        entity.motionSpeed = sample.speed;
        if (spinning) {
          entity.angle += RULES.spinRate * Math.max(0, Math.min(entity.flightAge, duration) - lastAge);
          if (returning && progress > 0.75) {
            const dockAngle = readyBladeAngle(entity.index, entity.formationAngle);
            entity.angle += Math.atan2(Math.sin(dockAngle - entity.angle), Math.cos(dockAngle - entity.angle)) *
              (progress - 0.75) * 4;
          }
        } else {
          const dockAngle = readyBladeAngle(entity.index, entity.formationAngle);
          const angle = returning && progress > 0.75
            ? turnToward(entity.motionAngle, dockAngle, (progress - 0.75) / 0.25, Math.PI)
            : entity.motionAngle;
          entity.angle = turnToward(entity.angle, angle, dt, 36);
        }
        const power = maxSpeed > EPSILON ? clamp(sample.speed / maxSpeed, 0, 1) : 0;
        const startPower = maxSpeed > EPSILON ? clamp(previousSpeed / maxSpeed, 0, 1) : 0;
        recordSwordQi(entity, startX, startY, dt, power, startPower,
          spinning ? RULES.spinCenterTrailLife : RULES.swordQiLife, returning, spinning);
        if (spinning) {
          recordSpinTip(entity, startX, startY, startAngle, dt, returning);
          sweepRotatingBlade(entity, services, { x: startX, y: startY, angle: startAngle }, false);
        } else {
          const half = RULES.bladeLength / 2;
          const sweepX = startX - direction.x * half, sweepY = startY - direction.y * half;
          const sweepEndX = entity.x + direction.x * half, sweepEndY = entity.y + direction.y * half;
          services.forEachEnemy(target => {
            if (entity.hits.has(target.instanceId) || !services.getContactProfile(target).attackable) return;
            const hit = firstSegmentCircleContact(sweepX, sweepY, sweepEndX, sweepEndY,
              target.x, target.y, target.radius + RULES.bladeRadius);
            if (hit === null) return;
            entity.hits.add(target.instanceId);
            hitBlade(entity, services, target, sweepX + (sweepEndX - sweepX) * hit,
              sweepY + (sweepEndY - sweepY) * hit, entity.motionAngle, returning);
          });
        }
        if (!finished) return;
        if (returning) {
          entity.phase = "ready"; entity.equip = RULES.equipTime;
          entity.spinning = false;
          entity.orbitContacts = new Set(entity.hits);
          entity.hits.clear();
        } else if (spinning && !roaming) {
          startSpinRoam(entity);
        } else {
          entity.phase = "parked"; entity.parkedAge = 0;
          Object.assign(entity, arena.clampPoint(entity.x, entity.y, RULES.bladeLength / 2));
          if (roaming) {
            entity.spinArc = null;
            recallYouRenBlade(entity, arena);
          }
        }
      },
      draw({ entity }, context) {
        context.save();
        drawSwordQi(entity, context);
        drawSpinTip(entity, context);
        context.translate(entity.x, entity.y);
        context.rotate(entity.angle);
        if (entity.spinning) {
          const color = entity.phase === "returning" ? RETURN_QI : OUTBOUND_QI;
          // Like the flying axe, a short exposure makes the rotation readable between frames.
          context.globalAlpha *= 0.18;
          context.strokeStyle = color.edge;
          context.lineWidth = 2.5;
          context.beginPath();
          const radius = RULES.bladeLength / 2;
          context.arc(0, 0, radius, -1.25, 0);
          context.stroke();
        }
        context.globalAlpha = 1;
        context.lineWidth = 0.65; context.strokeStyle = "#344b48";
        context.fillStyle = entity.phase === "returning" ? "#fff0c6" : "#deefeb";
        context.beginPath(); context.moveTo(12, 0); context.lineTo(6, -2);
        context.lineTo(-7, -2); context.lineTo(-7, 2); context.lineTo(6, 2);
        context.closePath(); context.fill(); context.stroke();
        context.strokeStyle = "#ffffff"; context.lineWidth = 0.5;
        context.beginPath(); context.moveTo(-6, 0); context.lineTo(11, 0); context.stroke();
        context.fillStyle = "#ccae68"; context.fillRect(-8, -3.2, 1.5, 6.4);
        context.fillStyle = "#528e82"; context.fillRect(-12, -1.3, 4, 2.6);
        if (entity.phase === "parked" || entity.equip > 0) {
          const docking = entity.phase === "ready";
          const pulse = docking ? entity.equip / RULES.equipTime : 0.32 + 0.13 * Math.sin(entity.parkedAge * 8);
          const color = docking ? RETURN_QI : OUTBOUND_QI;
          context.globalAlpha = pulse;
          context.strokeStyle = color.edge;
          context.lineWidth = 0.8;
          context.beginPath();
          for (const side of [-1, 1]) {
            context.moveTo(-10, side * 5);
            context.lineTo(1, side * 5);
            context.lineTo(5, side * 3.5);
          }
          context.stroke();
        }
        context.restore();
      }
    };
  }

  function incomingShots(game, services) {
    return game.combatEntities.filter(entity => live(entity) && entity.isProjectile &&
      entity.damage > 0 && Number.isFinite(entity.vx) && Number.isFinite(entity.vy) && services.isEnemy(entity));
  }

  function movementRisk(ball, x, y, time, enemies, shots, size) {
    let risk = 0;
    for (const enemy of enemies) {
      for (const fraction of [0.35, 0.7, 1]) {
        const point = predict(enemy, time * fraction, size);
        const gap = Math.hypot(ball.x + (x - ball.x) * fraction - point.x,
          ball.y + (y - ball.y) * fraction - point.y) - ball.radius - enemy.radius;
        if (gap < 12) risk += (12 - gap) * 4;
      }
    }
    for (const shot of shots) {
      const intersection = firstSegmentCircleContact(shot.x - ball.x, shot.y - ball.y,
        shot.x + shot.vx * time - x, shot.y + shot.vy * time - y, 0, 0,
        ball.radius + (shot.radius || 2) + 3);
      if (intersection !== null) risk += 100;
    }
    return risk;
  }

  function chooseWalkingDirection(ball, target, game, services, sign) {
    const radial = unit(target.x - ball.x, target.y - ball.y);
    const distance = Math.hypot(target.x - ball.x, target.y - ball.y);
    const approach = clamp((distance - 68) / 24, -2, 2);
    const preferred = Math.atan2(radial.y * approach + radial.x * sign, radial.x * approach - radial.y * sign);
    const enemies = services.getEnemies(), shots = incomingShots(game, services);
    const time = 0.16, travel = ball.speed * ball.speedMultiplier * time;
    const future = predict(target, time, game);
    let best = null;
    for (let i = 0; i < 12; i++) {
      const angle = preferred + i * TAU / 12;
      const dx = Math.cos(angle), dy = Math.sin(angle);
      const x = ball.x + dx * travel, y = ball.y + dy * travel;
      if (!resolveArenaGeometry(game).contains(x, y, ball.radius + 1)) continue;
      const score = Math.cos(angle - preferred) * 8 - Math.abs(Math.hypot(x - future.x, y - future.y) - 68) * 0.3 -
        movementRisk(ball, x, y, time, enemies, shots, game);
      if (!best || score > best.score) best = { x: dx, y: dy, score };
    }
    return best || unit(game.arenaSize / 2 - ball.x, game.arenaSize / 2 - ball.y);
  }

  function predictRecall(blade, owner, delay, arena) {
    const angle = blade.formationAngle + RULES.orbitSpeed * delay;
    const startingSlot = readyPosition(owner, blade.index, angle, arena);
    const distance = Math.hypot(startingSlot.x - blade.x, startingSlot.y - blade.y);
    const duration = travelTime(distance, true);
    const path = [{ x: blade.x, y: blade.y, time: delay }];
    // The slot keeps orbiting during recall, so the path curves before docking.
    for (let i = 1; i <= 8; i++) {
      const time = duration * i / 8;
      const flight = sampleYouRenFlight(distance, RULES.returnSpeed, RULES.returnRamp, time);
      const progress = distance > EPSILON ? flight.distance / distance : 1;
      const dock = readyPosition(owner, blade.index, angle + RULES.orbitSpeed * time, arena);
      path.push({ x: blade.x + (dock.x - blade.x) * progress,
        y: blade.y + (dock.y - blade.y) * progress, time: delay + time });
    }
    return path;
  }

  function recallPathHits(path, enemy, arena) {
    let previous = path[0];
    let previousTarget = predict(enemy, previous.time, arena);
    const radius = enemy.radius + RULES.bladeRadius;
    for (let i = 1; i < path.length; i++) {
      const point = path[i];
      const target = predict(enemy, point.time, arena);
      if (firstSegmentCircleContact(previous.x - previousTarget.x, previous.y - previousTarget.y,
        point.x - target.x, point.y - target.y, 0, 0, radius) !== null) return true;
      previous = point;
      previousTarget = target;
    }
    return false;
  }

  // Compare a bounded set of reachable positions. No hidden knowledge of an enemy's next decision.
  function chooseYouRenStep(ball, target, blades, game, services) {
    const enemies = services.getEnemies();
    const parked = blades.filter(blade => live(blade) && blade.phase === "parked" && blade.parkedAge >= RULES.minimumPark);
    const shots = incomingShots(game, services);
    const arena = resolveArenaGeometry(game);
    const travel = ball.speed * ball.speedMultiplier * RULES.stepMultiplier * RULES.stepTime;
    const heading = Math.atan2(target.y - ball.y, target.x - ball.x);
    function evaluate(x, y, time) {
      const risk = movementRisk(ball, x, y, time, enemies, shots, game);
      let score = 0;
      const recall = [], angles = [];
      for (const blade of parked) {
        let hits = 0;
        const path = predictRecall(blade, { x, y }, time, arena);
        for (const enemy of enemies) if (recallPathHits(path, enemy, arena)) hits++;
        if (hits) { recall.push(blade); score += hits * 70; angles.push(Math.atan2(blade.y - target.y, blade.x - target.x)); }
      }
      for (let i = 1; i < angles.length; i++) score += Math.abs(Math.sin(angles[i] - angles[0])) * 15;
      const future = predict(target, time, game);
      score -= Math.abs(Math.hypot(x - future.x, y - future.y) - 68) * 0.35;
      score -= risk;
      return { x, y, recall, score, risk };
    }
    const baselinePoint = resolveArenaGeometry(game).clampPoint(ball.x + ball.vx * RULES.stepTime, ball.y + ball.vy * RULES.stepTime, ball.radius);
    const baseline = evaluate(baselinePoint.x, baselinePoint.y, RULES.stepTime);
    let best = null;
    for (const length of [travel * 0.5, travel]) {
      for (let index = 0; index < 12; index++) {
        const angle = heading + index * TAU / 12;
        const { x: x, y: y } = resolveArenaGeometry(game).clampPoint(ball.x + Math.cos(angle) * length, ball.y + Math.sin(angle) * length, ball.radius + 2);
        if (Math.hypot(x - ball.x, y - ball.y) < 20) continue;
        const candidate = evaluate(x, y, RULES.stepTime * length / Math.max(travel, EPSILON));
        if (!best || candidate.score > best.score) best = candidate;
      }
    }
    return best && (best.score > baseline.score + 8 || (baseline.risk > 20 && best.risk < baseline.risk * 0.6)) ? best : null;
  }

  const youRenDefinition = {
    id: "youRen", name: "游刃", englishName: "You Ren", color: "#639f93", rosterType: "elite",
    collisionDamage: RULES.damage,
    description: "五剑绕身，接触造成2伤害 / 加速突刺、侧步交叉收剑 / 每5秒尝试让五剑向不同方向旋出，再旋转收回",
    stats: { radius: 15, speed: 150, maxHp: 100 },
    createBehavior(services) {
      let blades = [], baseMultiplier = 1, shotTimer = RULES.openingOrbitTime, thinkTimer = 0, stepTimer = 0;
      let step = null, retired = false, orbitSign = 1, walk = { x: 1, y: 0 };
      let trail = null, spinTimer = RULES.spinCooldown;
      const counts = { thrusts: 0, recalls: 0, steps: 0, crossedRecalls: 0, spinVolleys: 0 };
      function speed(ball, multiplier) {
        const value = baseMultiplier * multiplier;
        if (Math.abs(ball.speedMultiplierBase - value) > EPSILON) services.setSpeedMultiplier(value);
      }
      function steer(ball, x, y) {
        if (services.isMovementLocked(ball)) return;
        const direction = unit(x, y), value = ball.speed * ball.speedMultiplier;
        ball.vx = ball.storedVx = direction.x * value;
        ball.vy = ball.storedVy = direction.y * value;
      }
      function recall(selected, arena) {
        const capabilities = blades.length ? services.getCapabilities(blades[0].owner) : null;
        if (!capabilities || !capabilities.canAct || !capabilities.canDealDamage) return;
        let recalled = 0;
        for (const blade of selected) if (recallYouRenBlade(blade, arena)) { counts.recalls++; recalled++; }
        if (recalled > 1) counts.crossedRecalls++;
        if (recalled) services.playSound("shoot", { intensity: 0.5 });
      }
      function spinVolley(arena) {
        if (!blades.every(blade => live(blade) && blade.phase === "ready" && blade.equip <= 0)) {
          recall(blades, arena);
          return;
        }
        for (const blade of blades) {
          const angle = orbitAngle(blade.index, blade.formationAngle);
          const half = RULES.bladeLength / 2;
          let dx = Math.cos(angle) * RULES.spinReach;
          let dy = Math.sin(angle) * RULES.spinReach;
          const wall = arena.traceSegment(blade.x, blade.y, blade.x + dx, blade.y + dy, half);
          if (wall && wall.t < 0.22) {
            // Reflect the initial direction when there is barely room to launch.
            const projection = 2 * (dx * wall.normalX + dy * wall.normalY);
            dx -= projection * wall.normalX;
            dy -= projection * wall.normalY;
          }
          const destination = arena.clampPoint(blade.x + dx, blade.y + dy, half);
          launchYouRenBlade(blade, destination);
          blade.spinning = true;
        }
        spinTimer = RULES.spinCooldown;
        counts.spinVolleys++;
        services.playSound("shoot", { intensity: 0.8 });
      }
      function stepDust(ball, heading, arriving) {
        services.spawnParticleBurst({
          kind: arriving ? "you-ren-step-land" : "you-ren-step-launch",
          x: ball.x, y: ball.y, initialRadius: ball.radius * 0.45,
          count: arriving ? 5 : 7, colors: ["#c5bbaa", "#a49e93", "#8d8a83"],
          minDiameter: 1.1, maxDiameter: 3.7, life: 0.23, opacity: 0.58,
          minSpeed: 20, maxSpeed: 66, drag: 5,
          directionAngle: arriving ? heading : heading + Math.PI,
          directionSpread: arriving ? Math.PI * 1.55 : Math.PI * 0.8
        }, { drawLayer: "background" });
      }
      function finishStep(ball, arena) {
        stepDust(ball, step.heading, true);
        recall(step.recall, arena);
        stop({ ball });
        thinkTimer = 0;
      }
      function stop({ ball }) { step = null; speed(ball, 1); }
      function retire(context) {
        retired = true; stop(context);
        if (trail) trail.end(true);
        for (const blade of blades) { blade.entityActive = false; blade.hits.clear(); }
      }
      return {
        onSpawn({ ball, game }) {
          baseMultiplier = ball.speedMultiplierBase;
          const arena = resolveArenaGeometry(game);
          const target = services.getOpponent();
          const angle = target ? Math.atan2(target.y - ball.y, target.x - ball.x) : Math.atan2(ball.vy, ball.vx);
          blades = Array.from({ length: RULES.bladeCount }, (_, index) => services.spawnCombatEntity(createBlade(ball, index, angle, arena)));
          trail = services.spawnAfterimageTrail({ kind: "you-ren-step-trail", color: youRenDefinition.color,
            sampleLife: 0.12, sampleInterval: 0.02, maxSamples: 8, maxAlpha: 0.22,
            widthRatio: 0.65, maxStretch: 1.5 }, { lifecycle: "owner-bound" });
        },
        update({ ball, game }, dt) {
          if (retired) return;
          shotTimer = Math.max(0, shotTimer - dt);
          thinkTimer = Math.max(0, thinkTimer - dt);
          stepTimer = Math.max(0, stepTimer - dt);
          spinTimer = Math.max(0, spinTimer - dt);
          const target = services.getOpponent();
          if (!target || services.isMovementLocked(ball)) { stop({ ball }); return; }
          if (step) {
            step.remaining -= dt;
            if (Math.hypot(step.x - ball.x, step.y - ball.y) < 6) {
              finishStep(ball, resolveArenaGeometry(game));
            } else { steer(ball, step.x - ball.x, step.y - ball.y); return; }
          }
          if (thinkTimer <= EPSILON) {
            thinkTimer = RULES.thinkInterval;
            walk = chooseWalkingDirection(ball, target, game, services, orbitSign);
            const plan = stepTimer <= EPSILON ? chooseYouRenStep(ball, target, blades, game, services) : null;
            if (plan) {
              step = plan;
              speed(ball, RULES.stepMultiplier);
              step.remaining = Math.min(RULES.stepTime, Math.hypot(plan.x - ball.x, plan.y - ball.y) /
                Math.max(1, ball.speed * ball.speedMultiplier)) - dt;
              stepTimer = RULES.stepCooldown; counts.steps++;
              step.heading = Math.atan2(plan.y - ball.y, plan.x - ball.x);
              stepDust(ball, step.heading, false);
              steer(ball, plan.x - ball.x, plan.y - ball.y);
              return;
            }
            const arena = resolveArenaGeometry(game);
            const useful = blades.filter(blade => {
              if (blade.phase !== "parked" || blade.parkedAge < RULES.minimumPark) return false;
              return blade.parkedAge >= RULES.maximumPark ||
                recallPathHits(predictRecall(blade, ball, 0, arena), target, arena);
            });
            recall(useful, arena);
          }
          steer(ball, walk.x, walk.y);
        },
        afterUpdateStep({ ball, game }) {
          if (retired) return;
          if (services.isMovementLocked(ball)) { stop({ ball }); return; }
          const arena = resolveArenaGeometry(game);
          if (step) {
            trail.emit(ball.x, ball.y, ball.radius, { heading: Math.atan2(ball.vy, ball.vx), speed: Math.hypot(ball.vx, ball.vy) });
            if (step.remaining <= EPSILON) finishStep(ball, arena);
          }
          const caps = services.getCapabilities(ball);
          if (!caps.canDealDamage) return;
          const target = services.getOpponent();
          if (!target) return;
          if (spinTimer <= EPSILON && caps.canBodyAttack) {
            spinVolley(arena);
            return;
          }
          if (shotTimer > EPSILON || blades.some(blade => blade.spinning)) return;
          const blade = blades.find(candidate => candidate.phase === "ready" && candidate.equip <= EPSILON);
          if (!blade) return;
          let future = predict(target, travelTime(Math.hypot(target.x - blade.x, target.y - blade.y), false), game);
          future = predict(target, travelTime(Math.hypot(future.x - blade.x, future.y - blade.y), false), game);
          const aim = unit(future.x - blade.x, future.y - blade.y);
          if (Math.hypot(future.x - blade.x, future.y - blade.y) > RULES.reach + target.radius) return;
          const travel = Math.min(RULES.reach, Math.hypot(future.x - blade.x, future.y - blade.y) + target.radius + 24);
          const half = RULES.bladeLength / 2;
          if (launchYouRenBlade(blade, arena.clampPoint(blade.x + aim.x * travel, blade.y + aim.y * travel, half))) {
            shotTimer = RULES.thrustInterval; counts.thrusts++; services.playSound("shoot", { intensity: 0.5 });
          }
        },
        getNextTransitionIn() {
          const stepBoundary = step ? Math.max(EPSILON, step.remaining) : Infinity;
          const spinBoundary = spinTimer > EPSILON ? spinTimer : Infinity;
          const next = Math.min(stepBoundary, spinBoundary);
          return Number.isFinite(next) ? next : undefined;
        },
        updateWhilePaused: stop,
        afterUpdateStepWhilePaused: stop,
        onWallBounceWhileControlled(...args) { return this.onWallBounce(...args); },
        onWallBounce() { orbitSign *= -1; },
        onArenaWrap: stop,
        onArenaWrapWhileControlled: stop,
        onCollision(context, target) { context.services.dealDamage(target, RULES.damage); },
        onAttackTransfer({ ball, previousBall, game }) {
          if (step && previousBall) previousBall.speedMultiplierBase = baseMultiplier;
          step = null;
          baseMultiplier = ball.speedMultiplierBase;
          const arena = resolveArenaGeometry(game);
          for (const blade of blades) {
            blade.orbitContacts.clear();
            if (blade.phase === "ready") {
              Object.assign(blade, readyPosition(ball, blade.index, blade.formationAngle, arena));
            } else if (blade.phase === "returning") {
              startFlight(blade, readyPosition(ball, blade.index, blade.formationAngle, arena));
            }
          }
        },
        onDeath: retire,
        onBorrowEnd: retire,
        getYouRenState() { return Object.assign({}, counts, { stepping: Boolean(step), phases: blades.map(blade => blade.phase) }); }
      };
    }
  };
  registerBall(youRenDefinition);
  return { youRenDefinition, YOU_REN_RULES: RULES, launchYouRenBlade, recallYouRenBlade, chooseYouRenStep, sampleYouRenFlight };
});
