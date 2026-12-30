(function initializeTrainWeapon(root, factory) {
  const dependencies = typeof module === "object" && module.exports
    ? { ...require("../core/ball-registry.js"), ...require("../core/knockback.js"), ...require("./rail-train.js") }
    : root.BallBattle;
  const api = factory(dependencies);
  if (typeof module === "object" && module.exports) module.exports = api;
  root.BallBattle = Object.assign(root.BallBattle || {}, api);
})(globalThis, function createTrainWeaponPlugin({ registerBall, createKnockbackEffect, snapshotRailArtwork,
  createTrainKnockback, TRAIN_KNOCKBACK_DURATION, TRAIN_KNOCKBACK_SPEED_MULTIPLIER }) {
  const FIRST_CALL = 1.3, CALL_INTERVAL = 6.5; // action seconds
  const WARNING = 3.5, FADE = 1.2; // world seconds
  const SPEED = 1050, CAR_LENGTH = 36, CAR_COUNT = 6, WIDTH = 21;
  const LENGTH = CAR_COUNT * CAR_LENGTH;
  const EPSILON = 1e-8;

  function plate(ctx, color, points) {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
    ctx.closePath(); ctx.fill();
  }

  function headlamp(ctx, head, alpha) {
    // The housing cuts the cone off at the cab. The approaching beam reaches
    // the track before the locomotive crosses the arena boundary.
    const paint = ctx.createLinearGradient && ctx.createLinearGradient(head, 0, head + 108, 0);
    if (paint && typeof paint.addColorStop === "function") {
      paint.addColorStop(0, "rgba(255,247,207,0.93)");
      paint.addColorStop(0.18, "rgba(255,225,147,0.56)");
      paint.addColorStop(0.68, "rgba(247,211,119,0.17)");
      paint.addColorStop(1, "rgba(238,191,92,0)");
    }
    const color = paint && paint.addColorStop ? paint : "#ffde8f";
    for (const [spread, opacity] of [[32,0.08],[28,0.18],[24,0.25],[21,0.34]]) {
      ctx.globalAlpha = alpha * opacity;
      plate(ctx, color, [head,-2.8,head+108,-spread,head+108,spread,head,2.8]);
    }
    ctx.globalAlpha = alpha;
  }

  function drawCar(ctx, left, cab) {
    ctx.save();
    ctx.translate(left, 0);
    const right = CAR_LENGTH - 1.6;
    const nose = cab ? 8 : 2;
    ctx.fillStyle = "#413936";
    ctx.fillRect(-2, -2, 6, 4);
    for (const x of [5, 22]) {
      ctx.fillStyle = "#242630"; ctx.fillRect(x, -11.1, 8, 22.2);
      ctx.fillStyle = "#7e7472"; ctx.fillRect(x + 1, -11, 4.8, 0.8);
    }
    plate(ctx, "#9f8f84", [1,-7.4,3,-10.3,right-nose,-10.3,right,-6,right,6,right-nose,10.3,3,10.3,1,7.4]);
    plate(ctx, "#252833", [2,-7.2,3.8,-9.4,right-nose,-9.4,right-1,-5.7,right-1,5.7,right-nose,9.4,3.8,9.4,2,7.2]);
    ctx.fillStyle = "#494a54"; ctx.fillRect(4,-6.6, cab ? 16 : 26,13.2);
    ctx.fillStyle = "#71717a"; ctx.fillRect(4,-6.6, cab ? 16 : 26,0.7);
    for (let x = 6; x <= (cab ? 13 : 22); x += 8) {
      ctx.fillStyle = "#7e98a3"; ctx.fillRect(x,-8.7,4.8,1.5);
      ctx.fillStyle = "#53616b"; ctx.fillRect(x,7.3,4.8,1.2);
    }
    ctx.fillStyle = "#292c36"; ctx.fillRect(cab ? 8 : 12,-4.5,10,8.5);
    ctx.fillStyle = "#60616a";
    for (let x = 0; x < 8; x += 2.1) ctx.fillRect((cab ? 9 : 13)+x,-3.6,0.85,6.6);
    if (cab) {
      plate(ctx,"#586470",[20,-7.8,26,-7.8,29,-5.6,29,5.6,26,7.8,20,7.8]);
      plate(ctx,"#a0b4b7",[22,-6.8,26.5,-6,27.7,-1,22,-1.5]);
      plate(ctx,"#75868a",[22,1.5,27.7,1,26.5,6,22,6.8]);
      ctx.fillStyle="#fff0b9";
      for (const y of [-4.8,3]) ctx.fillRect(right-2.2,y,1.9,1.8);
    } else {
      ctx.fillStyle="#99816a"; ctx.fillRect(29,-8.2,0.9,16.4);
    }
    ctx.restore();
  }

  function paintTrain(ctx, route, age) {
    const head = (age - WARNING) * SPEED;
    const fade = Math.min(1, Math.max(0, 1 - (head - LENGTH - route.length) / (SPEED * FADE)));
    ctx.save();
    ctx.translate(route.x, route.y); ctx.rotate(route.angle);
    const alpha = ctx.globalAlpha;
    ctx.globalAlpha = alpha * fade;
    const reveal = Math.min(1, age / 0.13);
    const pulse = age < WARNING ? 0.5 + 0.5 * Math.cos(age * 5.6) : 0;
    const glow = 0.32 + pulse * 0.55;
    const warningFront = age * route.length / 0.24;
    for (let x = 4; x < route.length; x += 13) {
      const entry = Math.max(0, Math.min(1, (warningFront - x) / 24));
      const approach = Math.max(0, 1 - Math.abs(x - head - 12) / 72);
      ctx.globalAlpha = alpha * fade * reveal * entry * Math.min(1, glow + approach * 0.65);
      ctx.fillStyle = "#a9694a"; ctx.fillRect(x,-11.8,1.6,23.6);
      ctx.fillStyle = "#e0a577";
      ctx.fillRect(x,-10.1,1.8,1.8); ctx.fillRect(x,8.3,1.8,1.8);
    }
    ctx.globalAlpha = alpha * fade * reveal;
    for (const y of [-9,9]) {
      const visibleLength = Math.min(route.length, warningFront);
      ctx.fillStyle = "#5e433e"; ctx.fillRect(0,y-0.8,visibleLength,1.7);
      ctx.globalAlpha = alpha * fade * reveal * glow;
      ctx.fillStyle = "#e6ae86"; ctx.fillRect(0,y-0.7,visibleLength,0.7);
      ctx.globalAlpha = alpha * fade * reveal;
    }
    if (head > -108 && head - LENGTH < route.length) {
      headlamp(ctx,head,alpha);
      for (let i = CAR_COUNT - 1; i >= 0; i--) {
        const left = head - (i + 1) * CAR_LENGTH;
        if (left < route.length && left + CAR_LENGTH > 0) drawCar(ctx,left,i === 0);
      }
    }
    ctx.restore();
  }

  function wheelSparks(services, x, y, angle, side) {
    const backwards = angle + Math.PI - side * 0.25;
    services.spawnParticleBurst({
      kind: "conductor-wheel-sparks", shape: "ellipse", x, y, count: 4,
      initialRadius: 0.75, initialRotation: backwards,
      minLength: 2, maxLength: 5.8, minWidth: 0.45, maxWidth: 0.95,
      directionAngle: backwards, directionSpread: 0.42, minSpeed: 55, maxSpeed: 135,
      drag: 3.6, life: 0.24,
      colorOverLife: [{ at: 0, value: "#fff1ca" }, { at: 0.3, value: "#ffac64" }, { at: 1, value: "#9a4c36" }]
    });
  }

  function ballastSpray(services, x, y, angle) {
    // Low heavy chips remain close to the impact; finer dust lingers after the cars pass.
    services.spawnVisualComposition([
      { particleBurst: { kind: "conductor-ballast-chips", x, y, count: 13, shape: "rect",
        colors: ["#aaa5a0", "#717581", "#5a5863"], minLength: 1.4, maxLength: 4.1,
        minWidth: 0.9, maxWidth: 2.5, minRotationSpeed: 3, maxRotationSpeed: 11,
        directionAngle: angle, directionSpread: 1.8, minSpeed: 62, maxSpeed: 152,
        initialRadius: 3, drag: 3.6, life: 0.40 } },
      { particleBurst: { kind: "conductor-ballast-dust", x, y, count: 8,
        colors: ["#9a989c", "#807e87"], minDiameter: 1.6, maxDiameter: 4.5,
        directionAngle: angle, directionSpread: 2.2, minSpeed: 24, maxSpeed: 62,
        initialRadius: 3, drag: 4.5, life: 0.48,
        opacityOverLife: [{ at: 0, value: 0.12 }, { at: 0.19, value: 0.56 }, { at: 1, value: 0 }],
        properties: { sizeScale: { overLife: [{ at: 0, value: 0.6 }, { at: 1, value: 1.7 }] } }
      }, overrides: { drawLayer: "background" } }
    ]);
  }

  // Clip the target's motion in the moving train's frame to its full carriage footprint.
  function trainContactFraction(along, across, endAlong, endAcross, radius) {
    let enter = 0, exit = 1;
    function overlaps(start, delta, low, high) {
      if (Math.abs(delta) < EPSILON) return start >= low && start <= high;
      const a = (low - start) / delta, b = (high - start) / delta;
      enter = Math.max(enter, Math.min(a, b));
      exit = Math.min(exit, Math.max(a, b));
      return enter <= exit;
    }
    if (!overlaps(along, endAlong - along, -LENGTH - radius, radius) ||
        !overlaps(across, endAcross - across, -WIDTH / 2 - radius, WIDTH / 2 + radius)) return null;
    return enter;
  }

  function callTrain(services, arena) {
    const angle = Math.random() * Math.PI * 2;
    const dx = Math.cos(angle), dy = Math.sin(angle);
    const point = arena.samplePoint(Math.random, Math.min(arena.width, arena.height) * 0.18);
    const diagonal = Math.hypot(arena.width, arena.height);
    const back = arena.movementLimit(point.x, point.y, -dx, -dy, diagonal);
    const front = arena.movementLimit(point.x, point.y, dx, dy, diagonal);
    const route = { angle, x: point.x - dx * back, y: point.y - dy * back, length: back + front };
    const hit = new Set();
    let railJoint = 0;
    services.spawnCombatEntity({
      kind: "conductor-rail-train", combatKind: "zone", drawLayer: "background",
      x: route.x, y: route.y, route, life: WARNING + (route.length + LENGTH) / SPEED + FADE,
      getAreaContact(x, y, radius) {
        const distance = Math.min(route.length, Math.max(0, (x - route.x) * dx + (y - route.y) * dy));
        const nearest = { x: route.x + distance * dx, y: route.y + distance * dy };
        return Math.hypot(x - nearest.x, y - nearest.y) <= radius + WIDTH / 2 ? nearest : null;
      },
      snapshotAbsorptionAppearance() {
        return snapshotRailArtwork(ctx => paintTrain(ctx, route, this.age));
      },
      update({ entity, services: bound }, dt) {
        const endAge = entity.age + dt;
        const lastCarExit = WARNING + (route.length + LENGTH) / SPEED;
        if (endAge <= WARNING || entity.age >= lastCarExit || dt <= 0) return;
        if (entity.age <= WARNING) bound.playSound("ability", { cue: "charge" });
        const start = Math.max(entity.age, WARNING), end = Math.min(endAge, lastCarExit);
        const head = (start - WARNING) * SPEED, nextHead = (end - WARNING) * SPEED;
        entity.x = route.x + dx * Math.min(nextHead, route.length);
        entity.y = route.y + dy * Math.min(nextHead, route.length);
        // The front axle is 11 units behind the nose. Emit when it crosses a rail joint,
        // so the density stays the same at any simulation step or playback rate.
        for (; 11 + railJoint * 39 <= nextHead && railJoint * 39 < route.length; railJoint++) {
          const distance = railJoint * 39, side = railJoint % 2 === 0 ? 1 : -1;
          wheelSparks(bound, route.x + dx * distance - dy * 9 * side,
            route.y + dy * distance + dx * 9 * side, angle, side);
        }
        bound.forEachEnemy(target => {
          if (hit.has(target.instanceId)) return;
          const vx = target.x - target.prevX, vy = target.y - target.prevY;
          const x = target.prevX - route.x, y = target.prevY - route.y;
          const along = x * dx + y * dy, across = y * dx - x * dy;
          const forward = vx * dx + vy * dy, sideways = vy * dx - vx * dy;
          const t0 = (start - entity.age) / dt, t1 = (end - entity.age) / dt;
          const contact = trainContactFraction(along + forward * t0 - head, across + sideways * t0,
            along + forward * t1 - nextHead, across + sideways * t1, target.radius);
          if (contact === null) return;
          hit.add(target.instanceId);
          if (!bound.dealDamage(target, 20)) return;
          const t = t0 + (t1 - t0) * contact;
          const nose = head + (nextHead - head) * contact;
          const longitudinal = Math.min(nose, Math.max(nose - LENGTH, along + forward * t));
          const lateral = Math.max(-WIDTH / 2, Math.min(WIDTH / 2, across + sideways * t));
          ballastSpray(bound, route.x + dx * longitudinal - dy * lateral,
            route.y + dy * longitudinal + dx * lateral, angle + Math.sign(lateral) * 0.5);
          bound.applyEffect(target, createKnockbackEffect({
            id: "conductor-impact-" + entity.instanceId, duration: 0.35,
            directionX: dx, directionY: dy, speed: 1050
          }));
        });
      },
      draw({ entity }, ctx) { paintTrain(ctx, route, entity.age); }
    });
  }

  const trainWeaponDefinition = {
    id: "bilitoy-train-weapon", name: "列车武器", englishName: "Train Weapon", color: "#4ce66a",
    stats: { radius: 15, speed: 150, maxHp: 100 },
    description: "直轨预警后，高速列车横穿场地，对沿途敌人造成20伤害并强力击退",
    rionCycleDuration: CALL_INTERVAL,
    createBehavior(services) {
      let remaining = FIRST_CALL, dispatched = false;
      return {
        getNextTransitionIn() { return remaining; },
        update({ game }, dt) {
          remaining -= dt;
          if (remaining > EPSILON) return;
          callTrain(services, game.arena);
          dispatched = true;
          remaining = CALL_INTERVAL;
        },
        isAttackCycleComplete() { return dispatched; }
      };
    }
  };

  return { trainWeaponDefinition, createTrainKnockback, TRAIN_KNOCKBACK_DURATION, TRAIN_KNOCKBACK_SPEED_MULTIPLIER };
});
