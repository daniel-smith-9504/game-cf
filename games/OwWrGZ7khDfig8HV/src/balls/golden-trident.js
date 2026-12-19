(function initializeGoldenTrident(root, factory) {
  const dependencies = typeof module === "object" && module.exports
    ? { ...require("../core/ball-registry.js"), ...require("../core/contact-model.js"), ...require("../core/particle-burst.js") }
    : root.BallBattle;
  const api = factory(dependencies);
  if (typeof module === "object" && module.exports) module.exports = api;
  root.BallBattle = Object.assign(root.BallBattle || {}, api);
})(globalThis, function createGoldenTridentPlugin({ registerBall, firstSegmentCircleContact, createParticleBurst }) {
  const TAU = Math.PI * 2, EPSILON = 1e-8;
  const REACH = 63, TIP = 39, THROW_SPEED = 850;
  const TURN_TIME = 0.22, TURNS = 3, PIN_TIME = 1.65, RETURN_TIME = 0.46; // world seconds
  const ATTACK_GAP = 2.6; // action seconds after the weapon is back in hand

  const clamp01 = value => Math.min(1, Math.max(0, value));
  const mix = (a, b, t) => a + (b - a) * t;
  const smooth = t => t * t * (3 - 2 * t);
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

  function polygon(ctx, color, points) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
    ctx.closePath();
    ctx.fill();
  }

  function goldFlakes(options) {
    const burst = createParticleBurst({
      initialRadius: 1.6, minDiameter: 1.2, maxDiameter: 3.4,
      minSpeed: 44, maxSpeed: 125, directionSpread: 1.05, drag: 2.7, gravityY: 26,
      minRotationSpeed: 7, maxRotationSpeed: 14, life: 0.36, ...options
    });
    for (const p of burst.particles) {
      p.fold = options.random() * TAU;
      p.rotationSpeed *= options.random() < 0.5 ? -1 : 1;
      p.visibleLife = burst.life * (0.70 + 0.30 * options.random());
    }
    // One face catches the light as the flake turns; edge-on it becomes a hairline.
    burst.draw = ({ effect }, ctx) => {
      const alpha = ctx.globalAlpha;
      for (const p of effect.particles) {
        const age = effect.age / p.visibleLife;
        if (age >= 1) continue;
        const face = Math.sin(p.fold + effect.age * p.rotationSpeed);
        const length = p.diameter * (1.35 - age * 0.3);
        const width = p.diameter * (0.10 + 0.42 * Math.abs(face));
        ctx.save();
        ctx.globalAlpha = alpha * Math.min(1, (1 - age) * 3.2);
        ctx.translate(p.x, p.y); ctx.rotate(p.rotation);
        polygon(ctx, face > 0 ? "#f3ce75" : "#b5853b", [-length,0,-0.18*length,-width,length,0,0.25*length,width]);
        polygon(ctx, face > 0.62 ? "#fff8d8" : "#e2ad54", [-length,0,-0.18*length,-width,length,0]);
        ctx.restore();
      }
    };
    return burst;
  }

  function shedEdge(services, pose, spinDirection, count, kind) {
    const dx = Math.cos(pose.angle), dy = Math.sin(pose.angle);
    services.createVisualEffect(goldFlakes, {
      kind, x: pose.x + TIP * pose.size * dx, y: pose.y + TIP * pose.size * dy,
      count, directionAngle: pose.angle + spinDirection * Math.PI / 2
    });
  }

  // Each tine has a dark bevel and a separate lit cutting face.
  function drawFork(ctx, x, y, angle, size = 1, roll = 0) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(size, size);
    const bladeWidth = 0.82 + 0.18 * Math.cos(roll);
    polygon(ctx, "#57321b", [-26,0,-21,-1.9,13,-1.45,21,-2.5,22,1.8,-19,1.65]);
    polygon(ctx, "#dcaa57", [-23,-0.65,19,-1.15,18,0.45,-20,0.75]);
    polygon(ctx, "#fff0ad", [-17,-0.85,12,-1.35,10,-0.72,-18,-0.35]);
    polygon(ctx, "#a5783c", [-29,0,-23,-2.4,-20,0,-23,2.4]);
    polygon(ctx, "#ffe4a0", [-29,0,-23,-2.4,-23,0]);
    ctx.fillStyle = "#6e4a2b";
    ctx.fillRect(-10,-1.35,12,2.7);
    for (let u = -10; u < 2; u += 2.2)
      polygon(ctx, "#dbaa61", [u,-1.45,u+0.75,-1.45,u+1.9,1.45,u+1.2,1.45]);
    ctx.scale(1, bladeWidth);
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.scale(1, side);
      polygon(ctx, "#794b25", [14,0,18,-2,21,-5.9,28,-6.7,30,-8.5,36,-6,29,-3.9,23,-4.2,20,-1,23,0]);
      polygon(ctx, "#f1c877", [16,-0.7,20,-2.6,22,-5.35,29,-5.95,30,-7.6,35,-6,29,-5,22.7,-4.8,20.3,-1.5]);
      polygon(ctx, "#fff3c6", [29,-5.95,30,-7.6,35,-6,31,-6.45]);
      ctx.restore();
    }
    polygon(ctx, "#875325", [15,0,20,-2.6,23,-1,29,-1,32,-3.1,TIP,0,32,3.1,29,1,22,1,19,2.5]);
    polygon(ctx, "#f9ce75", [16,0,20,-1.9,23,-0.65,31,-0.66,32,-2.7,TIP,0,21,0.45]);
    polygon(ctx, "#fff6d4", [32,-2.7,TIP,0,32.4,-0.65]);
    ctx.fillStyle = "#ffe2a0";
    for (const band of [-21,-19,11.5,14]) ctx.fillRect(band,-1.75,0.85,3.5);
    ctx.restore();
  }

  function drawMedallion(ctx, ball) {
    ctx.save();
    ctx.translate(ball.x, ball.y);
    ctx.scale(ball.radius / 15, ball.radius / 15);
    for (const [radius, color] of [[15,"#80521f"],[14.1,"#ffe097"],[12.7,"#ad762e"],[11.9,"#f1c56c"]]) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(0,0,radius,0,TAU);
      ctx.fill();
    }
    polygon(ctx, "#a5722d", [-1,10,-1,-3,-5,-4,-7,-7,-7,-2,-9,-5,-6,-10,-4,-6,-5,-6,-4,-4,-1,-2,-1,-7,-2,-7,0,-11,2,-7,1,-7,1,-2,4,-4,5,-6,4,-6,6,-10,9,-5,7,-2,7,-7,5,-4,1,-3,1,10,0,12]);
    ctx.strokeStyle = "#fff0ae";
    ctx.lineWidth = 0.8;
    ctx.beginPath(); ctx.arc(0,0,13.5,2.9,4.8); ctx.stroke();
    ctx.restore();
    return true;
  }

  // Short world-space exposure of the two ends of the actual weapon.
  // Sample between physics frames so a fast stroke still has a continuous edge.
  const EXPOSURE = 0.098;
  function sweepTrail() {
    const samples = [];
    let clock = 0;
    return {
      clear() { samples.length = 0; },
      advance(dt, poseAt) {
        const count = Math.max(1, Math.ceil(Math.min(dt, EXPOSURE) * 180));
        const first = Math.max(0, dt - EXPOSURE);
        if (!samples.length) samples.push({ ...poseAt(first), time: clock + first });
        for (let i = 1; i <= count; i++) {
          const offset = mix(first, dt, i / count);
          samples.push({ ...poseAt(offset), time: clock + offset });
        }
        clock += dt;
        while (samples.length > 1 && samples[1].time <= clock - EXPOSURE) samples.shift();
        if (samples.length > 40) samples.splice(0, samples.length - 40);
      },
      draw(ctx) {
        if (samples.length < 2) return;
        ctx.save();
        for (const reach of [TIP, -25]) {
          const edge = [], inner = [];
          for (const p of samples) {
            const weight = clamp01(1 - (clock - p.time) / EXPOSURE);
            const extent = p.size * reach;
            const dx = Math.cos(p.angle), dy = Math.sin(p.angle);
            const root = extent * (0.05 + 0.86 * (1 - weight) ** 2);
            edge.push({ x: p.x + extent * dx, y: p.y + extent * dy });
            inner.push({ x: p.x + root * dx, y: p.y + root * dy });
          }
          const first = edge[0], last = edge[edge.length - 1];
          if (Math.hypot(first.x - last.x, first.y - last.y) < 1) continue;
          const paint = ctx.createLinearGradient(first.x, first.y, last.x, last.y);
          paint.addColorStop(0, "rgba(159,95,21,0)");
          paint.addColorStop(0.36, "rgba(211,150,55,0.19)");
          paint.addColorStop(0.76, "rgba(255,219,127,0.65)");
          paint.addColorStop(1, reach > 0 ? "rgba(255,249,218,0.96)" : "rgba(255,233,170,0.76)");
          ctx.fillStyle = paint;
          ctx.beginPath();
          ctx.moveTo(first.x,first.y);
          for (let i=1; i<edge.length; i++) ctx.lineTo(edge[i].x,edge[i].y);
          for (let i=inner.length-1; i>=0; i--) ctx.lineTo(inner[i].x,inner[i].y);
          ctx.closePath(); ctx.fill();
          ctx.strokeStyle = paint;
          ctx.lineWidth = 0.85;
          ctx.beginPath(); ctx.moveTo(first.x,first.y);
          for (let i=1; i<edge.length; i++) ctx.lineTo(edge[i].x,edge[i].y);
          ctx.stroke();
        }
        ctx.restore();
      }
    };
  }

  // A stroke accelerates through contact and rolls out into the next stroke.
  function sweepAngle(turn, t) {
    const p = clamp01(t);
    const weight = [0.76, 0.88, 0.96][turn];
    return TAU * mix(p, smooth(p), weight);
  }

  function cleavePose(x, y, heading, age) {
    const beats = age / TURN_TIME;
    const turn = Math.min(TURNS - 1, Math.floor(beats));
    const swing = sweepAngle(turn, beats - turn);
    const angle = heading + TAU * turn + swing;
    const extension = smooth(clamp01(age / 0.052)) * smooth(clamp01((TURNS * TURN_TIME - age) / 0.075));
    return { x, y, angle, size: mix(1, REACH / TIP, extension), roll: 0.95 * Math.sin(swing) };
  }

  function makeCleave(ball, heading) {
    const trail = sweepTrail();
    const hit = new Set();
    let lastTurn = -1;
    return {
      kind: "golden-trident-cleave", phase: "cleave", combatKind: "skill",
      lifecycle: "owner-bound", attachedToOwner: true, drawLayer: "background",
      ...cleavePose(ball.x, ball.y, heading, 0), life: TURNS * TURN_TIME,
      reanchor(owner) { this.x = owner.x; this.y = owner.y; trail.clear(); },
      update({ entity, services }, dt) {
        const owner = entity.owner;

        const caps = services.getCapabilities(owner);
        if (!caps.canAct || !caps.canBodyAttack) { entity.entityActive = false; return; }
        const endTime = Math.min(entity.life, entity.age + dt);
        const duration = endTime - entity.age;
        if (Math.hypot(owner.x - entity.x, owner.y - entity.y) > 2 * REACH) entity.reanchor(owner);
        const poseAt = offset => {
          const t = duration > 0 ? offset / duration : 1;
          return cleavePose(mix(entity.x, owner.x, t), mix(entity.y, owner.y, t), heading, entity.age + offset);
        };
        trail.advance(duration, poseAt);
        for (let turn = Math.floor(entity.age / TURN_TIME); turn < TURNS && turn * TURN_TIME < endTime; turn++) {
          if (turn !== lastTurn) { hit.clear(); lastTurn = turn; }
          const from = Math.max(entity.age, turn * TURN_TIME);
          const to = Math.min(endTime, (turn + 1) * TURN_TIME);
          const crest = (turn + 0.46) * TURN_TIME;
          if (from < crest && to >= crest) {
            shedEdge(services, poseAt(crest - entity.age), 1, 3 + turn * 2, "golden-trident-edge-flakes");
          }
          const slices = Math.max(1, Math.ceil((to - from) * 240));
          for (let i = 0; i <= slices; i++) {
            const offset = mix(from, to, i / slices) - entity.age;
            const p = poseAt(offset);
            const reach = TIP * p.size;
            const tipX = p.x + Math.cos(p.angle) * reach, tipY = p.y + Math.sin(p.angle) * reach;
            services.forEachEnemy(target => {
              if (hit.has(target.instanceId)) return;
              const t = clamp01(offset / dt);
              const x = mix(target.prevX, target.x, t), y = mix(target.prevY, target.y, t);
              const touch = firstSegmentCircleContact(p.x, p.y, tipX, tipY, x, y, target.radius + 2);
              if (touch === null) return;
              hit.add(target.instanceId);
              if (services.dealDamage(target, 4)) services.createVisualEffect(goldFlakes, {
                kind: "golden-trident-cut-flakes", x: mix(p.x, tipX, touch), y: mix(p.y, tipY, touch),
                directionAngle: p.angle + Math.PI / 2, count: 5 + turn * 2,
                minSpeed: 65, maxSpeed: 145, directionSpread: 1.4, life: 0.31
              });
            });
          }
        }
        Object.assign(entity, poseAt(duration));
      },
      draw({ entity }, ctx) {
        trail.draw(ctx);
        drawFork(ctx, entity.x, entity.y, entity.angle, entity.size, entity.roll);
      }
    };
  }

  function makeSkewer(ball, angle, launchArena) {
    const dx = Math.cos(angle), dy = Math.sin(angle);
    const offset = launchArena.movementLimit(ball.x, ball.y, dx, dy, TIP);
    const returnHits = new Set();
    const trail = sweepTrail();
    let catchAngle, arcSide;
    let captive = null, pinId, elapsed = 0, returnX, returnY;
    let struck = false, nextFlightMark = 30;
    const launchX = ball.x + dx * offset, launchY = ball.y + dy * offset;

    function release(services) {
      if (!captive) return;
      const target = captive;
      captive = null;
      services.clearEffect(target, pinId);
    }
    function carry(entity, arena, services) {
      if (!captive) return;
      if (captive.hp <= 0 || captive.active === false || !services.isEnemy(captive) || !captive.effects.has(pinId) ||
          captive.positionLocked || services.getCapabilities(captive).canMove) {
        release(services);
        return;
      }
      const point = arena.clampPoint(entity.x - dx * captive.radius * 0.6,
        entity.y - dy * captive.radius * 0.6, captive.radius);
      captive.vx = captive.vy = 0;
      captive.x = captive.prevX = point.x;
      captive.y = captive.prevY = point.y;
    }
    return {
      kind: "golden-trident-skewer", combatKind: "projectile", lifecycle: "owner-bound",
      drawLayer: "background", phase: "outbound", radius: 4, angle,
      vx: dx * THROW_SPEED, vy: dy * THROW_SPEED,
      x: launchX, y: launchY, life: Number.MAX_SAFE_INTEGER,
      release,
      update({ entity, game, services }, dt) {
        const arena = game.arena;
        if (entity.phase === "outbound") {
          const distance = arena.movementLimit(entity.x, entity.y, dx, dy, Math.hypot(arena.width, arena.height));
          const travel = Math.min(distance, THROW_SPEED * dt);
          const x = entity.x + dx * travel, y = entity.y + dy * travel;
          const target = !struck && services.getFirstEnemyHit(entity.x, entity.y, x, y, entity.radius);
          if (target) {
            struck = true;
            if (services.dealDamage(target, 5) && target.hp > 0 && !target.positionLocked) {
              pinId = "golden-trident-pin-" + entity.instanceId;
              const pin = services.applyEffect(target, {
                id: pinId, locksMovement: true,
                duration: distance / THROW_SPEED + PIN_TIME + 0.1,
                update({ ball: holder, services: bound }) {
                  if (entity.entityActive === false || holder !== captive) bound.clearEffect(holder, pinId);
                }
              });
              if (pin) captive = target;
            }
          }
          const traveled = (x - launchX) * dx + (y - launchY) * dy;
          for (; nextFlightMark <= traveled; nextFlightMark += 36) {
            // Leave motes in the wake of the collar, behind the moving tines.
            services.createVisualEffect(goldFlakes, { kind: "golden-trident-flight-motes",
              x: launchX + dx * (nextFlightMark - 19), y: launchY + dy * (nextFlightMark - 19),
              count: 2, minDiameter: 0.7, maxDiameter: 1.45, minSpeed: 13, maxSpeed: 34,
              directionAngle: angle + Math.PI, directionSpread: 0.78, life: 0.23 });
          }
          entity.x = x;
          entity.y = y;
          carry(entity, arena, services);
          if (travel + EPSILON < distance) return;
          entity.vx = entity.vy = 0;
          entity.phase = "lodged";
          const wall = arena.traceSegment(x, y, x + dx, y + dy);
          const inward = wall ? Math.atan2(wall.normalY, wall.normalX) : angle + Math.PI;
          for (const side of [-1, 1]) {
            const fan = inward + side * 1.12;
            services.spawnParticleBurst({ kind: "golden-trident-wall-sparks",
              x: x + 2 * Math.cos(inward), y: y + 2 * Math.sin(inward), shape: "ellipse",
              count: 6, initialRadius: 0.9, minLength: 2.4, maxLength: 6.8, minWidth: 0.65, maxWidth: 1.35,
              initialRotation: fan, directionAngle: fan, directionSpread: 0.65,
              colorOverLife: [{ at: 0, value: "#fff5cf" }, { at: 0.38, value: "#e9bb75" }, { at: 1, value: "#95734b" }],
              minSpeed: 85, maxSpeed: 200, drag: 2.5, life: 0.31 });
          }
          dt = Math.max(0, dt - travel / THROW_SPEED);
        }
        if (entity.phase === "lodged") {
          carry(entity, arena, services);
          elapsed += dt;
          if (elapsed + EPSILON < PIN_TIME) return;
          release(services);
          dt = Math.max(0, elapsed - PIN_TIME);
          elapsed = 0;
          // Switch from the leading tine to the grip as the pivot for the return spin.
          returnX = entity.x - dx * TIP;
          returnY = entity.y - dy * TIP;
          services.playSound("ability", { cue: "throw" });
          const target = services.getOpponent();
          const aim = target ? Math.atan2(target.y - entity.owner.y, target.x - entity.owner.x) : angle;
          arcSide = (entity.owner.x - returnX) * dy - (entity.owner.y - returnY) * dx < 0 ? -1 : 1;
          catchAngle = angle + arcSide * TAU + wrap(aim - angle);
          entity.phase = "returning";
        }
        const previous = elapsed;
        elapsed = Math.min(RETURN_TIME, elapsed + dt);
        const duration = elapsed - previous;
        const owner = entity.owner;
        const poseAt = offset => {
          const t = clamp01((previous + offset) / RETURN_TIME);
          const progress = smooth(t);
          const step = dt > 0 ? clamp01((dt - duration + offset) / dt) : 1;
          const endX = mix(owner.prevX, owner.x, step), endY = mix(owner.prevY, owner.y, step);
          const vx = endX - returnX, vy = endY - returnY, distance = Math.hypot(vx, vy);
          const bow = arcSide * Math.min(0.16, 18 / Math.max(1, distance)) * 4 * progress * (1 - progress);
          return { x: returnX + vx * progress - vy * bow, y: returnY + vy * progress + vx * bow,
            angle: mix(angle, catchAngle, smooth(t)), size: 1, roll: Math.sin(t * TAU) };
        };
        trail.advance(duration, poseAt);
        for (const beat of [0.24, 0.52, 0.75]) {
          const when = beat * RETURN_TIME;
          if (previous < when && elapsed >= when) {
            shedEdge(services, poseAt(when - previous), Math.sign(catchAngle - angle),
              beat === 0.52 ? 5 : 3, "golden-trident-recall-flakes");
          }
        }
        const { x, y, angle: spin } = poseAt(duration);
        services.forEachEnemy(target => {
          if (returnHits.has(target.instanceId)) return;
          if (firstSegmentCircleContact(entity.x, entity.y, x, y,
            target.x, target.y, target.radius + 30) === null) return;
          returnHits.add(target.instanceId);
          services.dealDamage(target, 5);
        });
        entity.x = x;
        entity.y = y;
        entity.angle = spin;
        if (elapsed >= RETURN_TIME) entity.entityActive = false;
      },
      draw({ entity }, ctx) {
        if (entity.phase === "returning") {
          trail.draw(ctx);
          drawFork(ctx, entity.x, entity.y, entity.angle, 1, Math.sin(elapsed / RETURN_TIME * TAU));
          return;
        }
        // The entity position is the leading tine during flight and while embedded.
        const x = entity.x - TIP * dx, y = entity.y - TIP * dy;
        if (entity.phase === "outbound") {
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(angle);
          // Weapon-local coordinates: the bright cut runs from the rear grip
          // to the fork collar, spanning 26 units across the shaft.
          const distance = (entity.x - launchX) * dx + (entity.y - launchY) * dy;
          const tailX = -25 - Math.min(155, distance);
          const light = ctx.createLinearGradient(tailX, 0, 22, 0);
          light.addColorStop(0, "rgba(164,109,32,0)");
          light.addColorStop(0.29, "rgba(201,149,55,0.32)");
          light.addColorStop(0.70, "rgba(247,210,121,0.76)");
          light.addColorStop(1, "rgba(255,249,221,0.95)");
          polygon(ctx, light, [tailX,-7,-14,17,22,-9]);
          ctx.restore();
        }
        // The tines stay planted. Impact vibration decays from the pommel inward.
        if (entity.phase === "lodged") {
          const rock = 0.11 * Math.exp(-elapsed * 14) * Math.sin(elapsed * 78);
          drawFork(ctx, entity.x - TIP * Math.cos(angle + rock), entity.y - TIP * Math.sin(angle + rock), angle + rock);
        } else drawFork(ctx, x, y, angle);
      }
    };
  }

  const goldenTridentDefinition = {
    id: "goldenTrident", name: "黄金三叉戟", englishName: "Golden Trident", color: "#efbe43",
    description: "近身旋斩三段，各4伤 / 远投贯敌钉墙5伤，旋转回收再造成5伤",
    stats: { radius: 15, speed: 150, maxHp: 100 }, rionCycleDuration: 6.5,
    createBehavior(services) {
      let weapon = null, angle = -Math.PI / 2, windup = 0, cock = 0, remaining = ATTACK_GAP, launched = false;
      function retire() {
        if (weapon) {
          if (weapon.release) weapon.release(services);
          weapon.entityActive = false;
          weapon = null;
        }
      }
      return {
        getNextTransitionIn() { return !weapon && remaining > EPSILON ? remaining : undefined; },
        update({ ball, game }, dt) {
          if (weapon && weapon.entityActive !== false) return;
          if (weapon) angle = weapon.angle;
          weapon = null;
          remaining = Math.max(0, remaining - dt);
          const target = services.getOpponent();
          if (!target) return;
          const x = target.x - ball.x, y = target.y - ball.y;
          const aim = Math.atan2(y, x);
          const near = Math.hypot(x, y) <= REACH + target.radius;
          angle += wrap(aim - angle) * (1 - Math.exp(-dt * 17));
          windup = smooth(clamp01(1 - remaining / 0.24));
          cock += ((near ? 1 : 0) - cock) * (1 - Math.exp(-dt * 24));
          if (remaining > EPSILON || !services.getCapabilities(ball).canBodyAttack) return;
          weapon = services.spawnCombatEntity(near ? makeCleave(ball, aim - 0.98) : makeSkewer(ball, aim, game.arena));
          windup = 0;
          if (near) services.playSound("ability", { cue: "slash" });
          launched = true;
          remaining = ATTACK_GAP;
        },
        isAttackCycleComplete() { return launched && (!weapon || weapon.entityActive === false); },
        drawBefore({ ball }, ctx) {
          if (weapon && weapon.entityActive !== false) return;
          const aim = weapon ? weapon.angle : angle;
          const pull = (1 - cock) * 8 * Math.sin(Math.PI * windup);
          const catchBlend = weapon ? 0 : smooth(clamp01((ATTACK_GAP - remaining) / 0.16));
          const side = 0.48 * ball.radius * (1 - windup) * catchBlend;
          drawFork(ctx, ball.x - Math.cos(aim) * pull - Math.sin(aim) * side,
            ball.y - Math.sin(aim) * pull + Math.cos(aim) * side,
            aim - 0.98 * windup * cock, 1, windup * 0.8);
        },
        drawBody({ ball }, ctx) { return drawMedallion(ctx, ball); },
        onAttackTransfer({ ball }) {
          if (weapon && weapon.phase === "cleave") weapon.reanchor(ball);
          const target = services.getOpponent();
          if (target) angle = Math.atan2(target.y - ball.y, target.x - ball.x);
        },
        onAbilitySealed: retire, onBorrowEnd: retire, onDeath: retire,
        onBattleDispose: retire, onBattleEnd: retire
      };
    }
  };
  registerBall(goldenTridentDefinition);
  return { goldenTridentDefinition };
});
