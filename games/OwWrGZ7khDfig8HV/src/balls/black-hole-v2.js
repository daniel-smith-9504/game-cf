(function initializeBlackHoleV2(root, factory) {
  const dependencies = typeof module === "object" && module.exports
    ? { ...require("../core/ball-registry.js"), ...require("../core/contact-model.js"),
      ...require("./shield-tool.js") }
    : root.BallBattle;
  const api = factory(dependencies);
  if (typeof module === "object" && module.exports) module.exports = api;
  root.BallBattle = Object.assign(root.BallBattle || {}, api);
})(globalThis, function createBlackHoleV2Plugin({ registerBall, firstSegmentCircleContact, getShieldEntityContact }) {
  const RULES = Object.freeze({ firstDelay: 2, duration: 3, cooldown: 4,
    radius: 150, tickInterval: 0.5, damage: 2, orbitRate: 2.2, pullTime: 0.25 });
  const EPSILON = 1e-9;
  const TAU = Math.PI * 2;
  // The reach of gravity is independent of the established compact vortex art.
  const VISUAL_FIELD_RADIUS = 50;
  const EYE_RADIUS = 25;

  function createHold(id, duration, angle) {
    return {
      id, duration, locksMovement: true, pausesBehavior: true, preventsAttack: true,
      angle, stretch: 1,
      onApply({ ball, effect, isRefresh }) {
        if (!isRefresh) {
          effect.savedVx = ball.storedVx;
          effect.savedVy = ball.storedVy;
        }
      },
      getContactProfile() { return { solid: false, bodyContact: false }; },
      getBodyDeform({ effect, game }) {
        const lastTugAt = effect.lastTugAt == null ? -Infinity : effect.lastTugAt;
        const tug = Math.max(0, 1 - (game.time - lastTugAt) / 0.18);
        const stretch = effect.stretch + tug * 0.12;
        return { angle: effect.angle - 0.18, stretch, squash: 1 / Math.sqrt(stretch), shift: tug * 1.5 };
      },
      onExpire({ ball, effect }) {
        // Redirect the saved heading tangentially; this is not an extra-speed knockback.
        const speed = Math.hypot(effect.savedVx, effect.savedVy) || Math.hypot(ball.storedVx, ball.storedVy);
        if (speed <= EPSILON) return;
        ball.vx = ball.storedVx = effect.orbiting ? -Math.sin(effect.angle) * speed : effect.savedVx;
        ball.vy = ball.storedVy = effect.orbiting ? Math.cos(effect.angle) * speed : effect.savedVy;
      }
    };
  }

  const clamp01 = value => Math.max(0, Math.min(1, value));
  const smooth = value => { const t = clamp01(value); return t * t * (3 - 2 * t); };

  function circle(canvas, radius, color, width, alpha) {
    canvas.globalAlpha = alpha;
    canvas.strokeStyle = color;
    canvas.lineWidth = width;
    canvas.beginPath(); canvas.arc(0, 0, radius, 0, TAU); canvas.stroke();
  }

  // A tapered crescent of accretion gas, rather than a spoke reaching into the eye.
  function crescent(canvas, radius, angle, sweep, width, color, alpha, flatten = 1) {
    canvas.globalAlpha = alpha;
    canvas.fillStyle = color;
    canvas.beginPath();
    for (let side = 0; side < 2; side += 1) {
      for (let step = 0; step <= 18; step += 1) {
        const t = side === 0 ? step / 18 : 1 - step / 18;
        const a = angle + sweep * t;
        const taper = Math.pow(Math.sin(Math.PI * t), 0.75);
        const r = radius + Math.sin(t * Math.PI) * 1.5 + (side === 0 ? width * taper : 0);
        const x = Math.cos(a) * r, y = Math.sin(a) * r * flatten;
        if (side === 0 && step === 0) canvas.moveTo(x, y); else canvas.lineTo(x, y);
      }
    }
    canvas.closePath(); canvas.fill();
  }

  function drawVortex(canvas, x, y, bodyRadius, time, activity, opening, tug) {
    const scale = bodyRadius / 15;
    const horizon = (15 + activity * (EYE_RADIUS - 15)) * scale;
    const strength = 0.18 + activity * 0.82;
    const spin = time * 4.6;
    canvas.save();
    canvas.translate(x, y);
    const alpha = canvas.globalAlpha;
    // Sparse, broken lensing contours give the whole field its 100-unit footprint.
    for (let ring = 0; ring < 5; ring += 1) {
      const radius = (29 + ring * 5 + Math.sin(time * 2.4 + ring) * 1.2) * scale;
      canvas.globalAlpha = alpha * activity * (0.13 - ring * 0.018);
      canvas.strokeStyle = ring % 2 ? "#b1adc7" : "#71618e";
      canvas.lineWidth = 0.35 * scale;
      const angle = -spin * 0.22 + ring * 1.9;
      canvas.beginPath(); canvas.arc(0, 0, radius, angle, angle + 1.5 + ring * 0.18); canvas.stroke();
    }
    for (let arm = 0; arm < 4; arm += 1) {
      const angle = spin * (arm % 2 ? 0.72 : 1) + arm * 1.8;
      const radius = horizon + (3 + arm * 1.2) * scale;
      crescent(canvas, radius, angle, 0.62 + arm * 0.12,
        (1.3 + activity * 1.8) * scale, arm % 2 ? "#59418d" : "#c2c3ee",
        alpha * activity * (arm % 2 ? 0.65 : 0.9), 0.82 + arm * 0.04);
    }
    // The eye is empty black. Keep the HP medallion separate from the photon rim.
    canvas.globalAlpha = alpha;
    canvas.fillStyle = "#020104";
    canvas.beginPath(); canvas.arc(0, 0, horizon, 0, TAU); canvas.fill();
    circle(canvas, horizon + 1.65 * scale, "#766aa5", 0.5 * scale, alpha * activity * 0.55);
    circle(canvas, horizon + (-0.6 + activity * 1.05) * scale, "#f4f2ff", (1.05 + tug * 0.3) * scale, alpha * strength);
    circle(canvas, horizon - 1.05 * scale, "#9998d0", 0.55 * scale, alpha * strength * 0.82);
    circle(canvas, bodyRadius * 0.73, "#d6d5e9", 0.65 * scale, alpha * 0.8);
    circle(canvas, bodyRadius * 0.91, "#736981", 0.45 * scale, alpha * 0.45);
    for (let arc = 0; arc < 3; arc += 1) {
      crescent(canvas, bodyRadius * (0.65 + arc * 0.06 + activity * 0.25), -spin * 0.3 + arc * 2.1,
        1.7, scale * 0.55, "#b9b6ce", alpha * 0.32);
    }
    for (let index = 0; index < 13; index += 1) {
      const phase = (time * 0.4 + index * 0.618) % 1;
      const angle = index * 2.4 - spin * 0.45 + phase * 0.7;
      const distance = (13 + activity * (14 + phase * 20)) * scale;
      const size = (index % 4 === 0 ? 0.8 : 0.35) * scale;
      const px = Math.cos(angle) * distance, py = Math.sin(angle) * distance;
      canvas.globalAlpha = alpha * (0.15 + activity * 0.6) * Math.sin(phase * Math.PI);
      canvas.fillStyle = index % 4 === 0 ? "#ffffff" : "#9181c4";
      canvas.beginPath();
      canvas.moveTo(px, py - size); canvas.lineTo(px + size, py);
      canvas.lineTo(px, py + size); canvas.lineTo(px - size, py);
      canvas.closePath(); canvas.fill();
    }
    if (opening > 0 && opening < 1) {
      circle(canvas, (25 + opening * 27) * scale, "#b8addb", 0.45 * scale,
        alpha * Math.sin(opening * Math.PI) * 0.32);
    }
    canvas.restore();
  }

  function createAccretion({ ball, getSink, count, random }) {
    const colors = ["#180d26", "#281632", "#35204e", "#63319c", "#8543af", "#574066", "#49304f"];
    const particles = Array.from({ length: count }, (_, index) => ({
      angle: random() * TAU, distance: RULES.radius * (0.92 + random() * 0.08),
      size: 0.6 + random() * 1.8, color: colors[index % colors.length], phase: random() * 0.12
    }));
    function position(particle, progress, effect) {
      const p = clamp01(progress);
      const distance = particle.distance * (1 - p * p) + 12 * p * p;
      const angle = particle.angle + p * 1.5 + p * p * 0.7;
      return { x: effect.x + Math.cos(angle) * distance, y: effect.y + Math.sin(angle) * distance };
    }
    return {
      kind: "black-hole-v2-accretion", x: ball.x, y: ball.y, life: 0.9,
      drawLayer: "background", particles,
      update({ effect }, dt) {
        const sink = getSink();
        if (!sink) return; // Already emitted dust finishes toward the last eye position.
        const follow = 1 - Math.exp(-dt * 9);
        effect.x += (sink.x - effect.x) * follow;
        effect.y += (sink.y - effect.y) * follow;
      },
      draw({ effect }, canvas) {
        canvas.save();
        const alpha = canvas.globalAlpha;
        for (const particle of particles) {
          const p = clamp01((effect.age / effect.life - particle.phase) / (1 - particle.phase));
          const point = position(particle, p, effect);
          const opacity = smooth(p / 0.12) * (1 - smooth((p - 0.75) / 0.25));
          canvas.globalAlpha = alpha * opacity;
          canvas.fillStyle = particle.color;
          canvas.beginPath(); canvas.arc(point.x, point.y, particle.size * (1 - p * 0.7), 0, TAU); canvas.fill();
          // A muted purple edge keeps dark grains visible against the black arena.
          canvas.strokeStyle = "#8560a3"; canvas.lineWidth = 0.25; canvas.stroke();
        }
        canvas.restore();
      }
    };
  }

  // Traveling bends precede contraction. Each original vertex retains its distance
  // phase, so long rails writhe instead of rotating as a single rigid prop.
  function sampleAbsorptionPoint(x, y, origin, sink, progress) {
    const p = clamp01(progress);
    const dx = x - origin.x, dy = y - origin.y;
    const distance = Math.hypot(dx, dy);
    const shrink = 1 - smooth((p - 0.18) / 0.82);
    const wave = Math.sin(distance * 0.13 - p * TAU * 2.5) * 13 *
      Math.sin(Math.PI * Math.min(1, p / 0.7)) * shrink * Math.min(1, distance / 25);
    const twist = smooth((p - 0.18) / 0.82) * (2.4 + Math.min(1.5, distance / 160));
    const angle = Math.atan2(dy, dx) + twist;
    const follow = smooth(p / 0.45);
    return {
      x: origin.x + (sink.x - origin.x) * follow + Math.cos(angle) * distance * shrink - Math.sin(angle) * wave,
      y: origin.y + (sink.y - origin.y) * follow + Math.sin(angle) * distance * shrink + Math.cos(angle) * wave
    };
  }

  function snapshotEntityGeometry(entity, fallback) {
    const x = Number.isFinite(entity.x) ? entity.x : fallback.x;
    const y = Number.isFinite(entity.y) ? entity.y : fallback.y;
    const color = entity.color || "#ada5bb";
    let points;
    let line = false;
    const width = Math.max(0.5, entity.width || 2);
    if ([entity.startX, entity.startY, entity.endX, entity.endY].every(Number.isFinite)) {
      line = true;
      const steps = Math.max(1, Math.ceil(Math.hypot(entity.endX - entity.startX, entity.endY - entity.startY) / 3));
      points = Array.from({ length: steps + 1 }, (_, i) => ({
        x: entity.startX + (entity.endX - entity.startX) * i / steps,
        y: entity.startY + (entity.endY - entity.startY) * i / steps
      }));
    } else if (Array.isArray(entity.vertices) && entity.vertices.length) {
      points = entity.vertices.map(point => ({ x: point.x, y: point.y }));
    } else if (entity.width && entity.height) {
      const angle = entity.angle || 0;
      points = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => ({
        x: x + a * entity.width / 2 * Math.cos(angle) - b * entity.height / 2 * Math.sin(angle),
        y: y + a * entity.width / 2 * Math.sin(angle) + b * entity.height / 2 * Math.cos(angle)
      }));
    } else {
      const radius = entity.radius || 3;
      points = Array.from({ length: 24 }, (_, i) => ({ x: x + Math.cos(i * TAU / 24) * radius,
        y: y + Math.sin(i * TAU / 24) * radius }));
    }
    return { draw(canvas, mapPoint, scale) {
      canvas.beginPath();
      points.forEach((point, index) => {
        const mapped = mapPoint(point.x, point.y);
        if (index === 0) canvas.moveTo(mapped.x, mapped.y); else canvas.lineTo(mapped.x, mapped.y);
      });
      if (line) { canvas.strokeStyle = color; canvas.lineWidth = width * scale; canvas.stroke(); }
      else { canvas.closePath(); canvas.fillStyle = color; canvas.fill(); }
    } };
  }

  function createEntityAbsorption({ ball, appearance, detailed, getEyeRadius }) {
    const origin = { x: ball.x, y: ball.y };
    return {
      kind: "black-hole-v2-absorbed-entity", x: ball.x, y: ball.y,
      life: detailed ? 1.4 : 0.8, drawLayer: "background",
      update({ effect }) { effect.x = ball.x; effect.y = ball.y; },
      draw({ effect, game }, canvas) {
        const p = clamp01(effect.age / effect.life);
        const scale = 1 - smooth((p - 0.18) / 0.82);
        canvas.save();
        // Background visuals render after the hole: occlude the swallowed artwork
        // without painting over its photon rim, enemy bodies or renderer-owned HP.
        canvas.beginPath(); canvas.rect(effect.x - 10000, effect.y - 10000, 20000, 20000);
        const eyeRadius = Math.max(0, getEyeRadius(game ? game.time : undefined) - 1);
        canvas.moveTo(effect.x + eyeRadius, effect.y);
        canvas.arc(effect.x, effect.y, eyeRadius, 0, TAU);
        canvas.clip("evenodd");
        canvas.globalAlpha *= 1 - smooth((p - 0.92) / 0.08);
        appearance.draw(canvas, (x, y) => sampleAbsorptionPoint(x, y, origin, effect, p), scale);
        canvas.restore();
      }
    };
  }

  // Pure visual fragments follow a curved path into a fixed snapshot of the eye.
  // The combat entity has already been consumed; these shards cannot attack.
  function createInfall({ x, y, centerX, centerY, color = "#aca5bf", radius = 4, random }) {
    const distance = Math.hypot(x - centerX, y - centerY);
    const angle = Math.atan2(y - centerY, x - centerX);
    const particles = Array.from({ length: 9 }, (_, index) => ({
      angle: angle + (random() - 0.5) * 0.3,
      distance: distance + (random() - 0.5) * radius * 2,
      size: 0.7 + random() * Math.min(3, radius * 0.3),
      delay: index * 0.015, color: index % 3 ? color : "#e1ddf0"
    }));
    return {
      kind: "black-hole-v2-infall", x, y, life: 0.42, drawLayer: "foreground", particles,
      draw({ effect }, canvas) {
        canvas.save();
        const alpha = canvas.globalAlpha;
        for (const shard of effect.particles) {
          const progress = clamp01((effect.age - shard.delay) / (effect.life - shard.delay));
          const radius = shard.distance * (1 - progress * progress);
          const angle = shard.angle + progress * 2.8;
          const px = centerX + Math.cos(angle) * radius;
          const py = centerY + Math.sin(angle) * radius;
          canvas.globalAlpha = alpha * (1 - progress);
          canvas.strokeStyle = shard.color;
          canvas.lineWidth = shard.size * (1 - progress * 0.8);
          canvas.beginPath();
          canvas.moveTo(px, py);
          const tail = angle - 0.1 - progress * 0.12;
          canvas.lineTo(centerX + Math.cos(tail) * (radius + 2), centerY + Math.sin(tail) * (radius + 2));
          canvas.stroke();
        }
        canvas.restore();
      }
    };
  }

  const blackHoleV2Definition = {
    id: "blackHoleV2", name: "黑洞V2", englishName: "Black Hole V2", color: "#a18bcc",
    description: "开局2秒化为有效直径300黑洞，持续3秒后冷却4秒 / 快速卷入敌人每0.5秒2伤，吸收第三方实体",
    stats: { radius: 15, speed: 150, maxHp: 100 },
    rionCycleDuration: 5,
    createBehavior(services) {
      let active = false;
      let phaseElapsed = 0; // Action-clock seconds; normal controls pause this timer.
      let phaseDuration = RULES.firstDelay;
      let openedAt = -Infinity, closedAt = -Infinity, lastTugAt = -Infinity; // World presentation times.
      let dustElapsed = 0, flowElapsed = 0, dustSerial = 0;
      let lensTrail = null;
      const contacts = new Map();

      function appearance(game) {
        const opening = active ? clamp01((game.time - openedAt) / 0.2) : 1;
        const activity = active ? smooth(opening) : 1 - smooth((game.time - closedAt) / 0.28);
        return { activity, opening, tug: Math.max(0, 1 - (game.time - lastTugAt) / 0.16) };
      }
      function emitDust(ball, count = 4) {
        const angle = dustSerial++ * 2.39996;
        const radius = 39 + Math.sin(dustSerial * 1.7) * 8;
        services.createVisualEffect(createAccretion, { ball, count: Math.max(7, count),
          getSink: () => active ? ball : null });
        services.spawnParticleBurst({
          kind: "black-hole-v2-stardust", x: ball.x + Math.cos(angle) * radius,
          y: ball.y + Math.sin(angle) * radius, count, initialRadius: 6,
          colors: ["#ece9f1", "#a18bcf", "#ffffff"], shape: "rect",
          minDiameter: 0.5, maxDiameter: 1.65, initialRotation: Math.PI / 4,
          minSpeed: 3, maxSpeed: 13, directionAngle: angle + Math.PI * 0.65,
          directionSpread: 0.7, drag: 1.8, life: 0.85,
          properties: {
            opacity: { value: 1, overLife: [{ at: 0, value: 0 }, { at: 0.08, value: 1 },
              { at: 0.6, value: 0.7 }, { at: 1, value: 0 }] },
            sizeScale: { overLife: [{ at: 0, value: 1 }, { at: 0.7, value: 0.7 }, { at: 1, value: 0.1 }] }
          }
        }, { drawLayer: "background" });
      }
      function infall(ball, x, y, color, radius) {
        services.createVisualEffect(createInfall, { x, y, centerX: ball.x, centerY: ball.y, color, radius });
      }
      function consumeWithAppearance(ball, entity, contact) {
        if (entity.entityActive === false) return false;
        // Material-bearing entities own local removal and surviving collision.
        const partial = typeof entity.extractAbsorptionArea === "function";
        const detailed = partial ? entity.extractAbsorptionArea(ball.x, ball.y, RULES.radius)
          : typeof entity.snapshotAbsorptionAppearance === "function" ? entity.snapshotAbsorptionAppearance() : null;
        if (partial && !detailed) return false;
        const saved = detailed || snapshotEntityGeometry(entity, contact || ball);
        services.createVisualEffect(createEntityAbsorption, { ball, appearance: saved, detailed: !!detailed,
          getEyeRadius: time => (15 + (EYE_RADIUS - 15) *
            (time === undefined ? 1 : appearance({ time }).activity)) * ball.radius / 15 });
        if (!partial) entity.entityActive = false;
        return true;
      }
      function stopTrail(hard) {
        if (lensTrail) lensTrail.end(hard);
        lensTrail = null;
      }
      function advancePresentation(ball, dt) {
        if (!lensTrail) lensTrail = services.spawnAfterimageTrail({
          kind: "black-hole-v2-lens-wake", drawLayer: "background", color: "#a49aae",
          sampleLife: 0.45, maxAlpha: 0.17, minScale: 0.92, maxSamples: 7,
          sampleInterval: 0.08, blurRatio: 0.015, stretchGain: 0, widthRatio: 1,
          speedFloor: 20, speedRamp: 80, fallbackPasses: [{ alpha: 1, scale: 1 }],
          drawSample(canvas, sample, scale) {
            canvas.strokeStyle = sample.color; canvas.lineWidth = 0.3;
            canvas.beginPath();
            canvas.arc(sample.x, sample.y, sample.radius * scale,
              sample.heading + Math.PI * 0.6, sample.heading + Math.PI * 1.4);
            canvas.stroke();
          }
        }, { lifecycle: "owner-bound" });
        lensTrail.emit(ball.x, ball.y, VISUAL_FIELD_RADIUS * 0.78, { heading: Math.atan2(ball.vy, ball.vx), speed: Math.hypot(ball.vx, ball.vy) });
        dustElapsed += dt; flowElapsed += dt;
        while (dustElapsed + EPSILON >= 0.065) {
          dustElapsed -= 0.065; emitDust(ball);
        }
        if (flowElapsed + EPSILON >= 0.24) {
          flowElapsed %= 0.24;
          services.playSound("ability", { cue: "vortex-flow", intensity: 0.7 });
        }
      }

      function release(record) {
        const { target, hold } = record;
        record.hold = null;
        if (hold && target.effects.get(hold.id) === hold) services.clearEffect(target, hold.id);
      }
      function releaseAll() {
        for (const record of contacts.values()) release(record);
        contacts.clear();
      }
      function end() {
        if (active) closedAt = services.getTime();
        stopTrail(true);
        releaseAll(); active = false; phaseElapsed = 0; phaseDuration = RULES.cooldown;
        dustElapsed = 0; flowElapsed = 0;
      }
      function canAttack(ball) {
        const capabilities = services.getCapabilities(ball);
        return capabilities.canAct && capabilities.canBodyAttack && capabilities.canDealDamage;
      }
      function attachHold(record, ball) {
        const target = record.target;
        if (record.hold || target.positionLocked) return;
        const duration = Math.max(0.05, (RULES.duration - phaseElapsed) * services.getAttackPeriodScale() + 0.05);
        record.hold = services.applyEffect(target,
          createHold(`black-hole-v2-hold:vortex-capture:${ball.instanceId}`, duration, record.angle));
        if (record.hold && services.getCapabilities(target).canMove) release(record);
      }
      function absorb(context) {
        const { ball, game } = context;
        let absorbed = 0;
        for (const entity of game.combatEntities) {
          if (entity.entityActive === false || entity.age >= entity.life || entity.ownerInstanceId === ball.instanceId) continue;
          // This ability explicitly absorbs any third-party entity, including large,
          // indestructible and held weapons. HP-bearing summons remain combatants.
          const contact = typeof entity.getAreaContact === "function"
            ? entity.getAreaContact(ball.x, ball.y, RULES.radius)
            : getShieldEntityContact(entity, ball.x, ball.y, RULES.radius);
          const airborneContact = entity.contactLayer === "air" && Number.isFinite(entity.x) &&
            Number.isFinite(entity.y) && Math.hypot(entity.x - ball.x, entity.y - ball.y) <=
              RULES.radius + (entity.radius || 0);
          const swept = entity.isProjectile && Number.isFinite(entity.prevX) && Number.isFinite(entity.prevY) &&
            firstSegmentCircleContact(entity.prevX, entity.prevY, entity.x, entity.y,
              ball.x, ball.y, RULES.radius + (entity.radius || 0)) !== null;
          if (contact || airborneContact || swept) {
            if (consumeWithAppearance(ball, entity, contact)) absorbed += 1;
          }
        }
        if (absorbed > 0) services.playSound("ability", { cue: "vortex-absorb" });
      }
      function advanceVortex(context, dt) {
        const { ball, game } = context;
        if (!canAttack(ball)) { releaseAll(); return; }
        advancePresentation(ball, dt);
        const seen = new Set();
        services.forEachEnemy(target => {
          const distance = Math.hypot(target.x - ball.x, target.y - ball.y);
          let record = contacts.get(target.instanceId);
          if (record && record.hold && target.effects.get(record.hold.id) !== record.hold) {
            contacts.delete(target.instanceId); record = null;
          }
          if (distance > RULES.radius + target.radius) return;
          seen.add(target.instanceId);
          if (!record) {
            record = { target, elapsed: 0, tick: 0, distance,
              angle: Math.atan2(target.y - ball.y, target.x - ball.x), hold: null };
            contacts.set(target.instanceId, record);
            attachHold(record, ball);
            infall(ball, target.x, target.y, target.color, target.radius * 0.4);
            return; // Entry is instantaneous: do not charge the preceding substep.
          }
          attachHold(record, ball);
          record.elapsed += dt;
          record.tick += dt;
          if (record.hold && services.getCapabilities(target).canMove) release(record);
          if (record.hold && !target.positionLocked) {
            const refreshed = services.applyEffect(target, { id: record.hold.id,
              duration: Math.max(0.05, (RULES.duration - phaseElapsed) * services.getAttackPeriodScale() + 0.05) });
            if (!refreshed) { release(record); return; }
            record.hold = refreshed;
            record.angle += TAU * RULES.orbitRate * dt;
            const progress = Math.min(1, record.elapsed / RULES.pullTime);
            const orbit = Math.max(0, RULES.radius * 0.5 - target.radius - 5);
            const radius = record.distance + (orbit - record.distance) * progress * (2 - progress);
            Object.assign(target, game.arena.clampPoint(ball.x + Math.cos(record.angle) * radius,
              ball.y + Math.sin(record.angle) * radius, target.radius));
            record.hold.angle = record.angle;
            record.hold.orbiting = true;
            record.hold.stretch = 1 + progress * 0.06;
          }
          while (record.tick + EPSILON >= RULES.tickInterval && target.hp > 0) {
            record.tick = Math.max(0, record.tick - RULES.tickInterval);
            if (services.dealDamage(target, RULES.damage, ball)) {
              lastTugAt = game.time;
              if (record.hold) record.hold.lastTugAt = game.time;
              infall(ball, target.x, target.y, target.color, 3);
            }
          }
        });
        for (const [id, record] of contacts) {
          if (seen.has(id)) continue;
          contacts.delete(id); release(record);
        }
        absorb(context);
      }
      return {
        update(_context, dt) { phaseElapsed = Math.min(phaseDuration, phaseElapsed + dt); },
        getNextTransitionIn({ ball }) {
          if (!active && phaseElapsed + EPSILON >= phaseDuration && !canAttack(ball)) return undefined;
          return Math.max(EPSILON, phaseDuration - phaseElapsed);
        },
        afterUpdateStep(context, dt) {
          if (active) advanceVortex(context, dt);
          if (phaseElapsed + EPSILON < phaseDuration) return;
          if (active) {
            services.playSound("ability", { cue: "vortex-close" });
            for (let index = 0; index < 4; index += 1) emitDust(context.ball, 4);
            stopTrail(false);
            end(); return;
          }
          if (!canAttack(context.ball)) return;
          active = true; phaseElapsed = 0; phaseDuration = RULES.duration;
          openedAt = context.game.time;
          services.playSound("ability", { cue: "vortex-open" });
          for (let index = 0; index < 6; index += 1) emitDust(context.ball);
          advanceVortex(context, 0);
        },
        afterUpdateStepWhilePaused() { releaseAll(); stopTrail(false); },
        getContactProfile() { return active ? { solid: false, attackable: false } : {}; },
        onBeforeEntityContact({ ball }, event) {
          if (!active || !canAttack(ball)) return false;
          const absorbed = consumeWithAppearance(ball, event.entity);
          if (absorbed) services.playSound("ability", { cue: "vortex-absorb" });
          return absorbed;
        },
        onAttackTransfer() { releaseAll(); stopTrail(true); },
        onBorrowEnd: end, onDeath: end, onAbilitySealed: end, onBattleEnd: end, onBattleDispose: end,
        drawArenaBackground({ ball, game }, canvas) {
          const visual = appearance(game);
          if (!active && visual.activity <= 0) return;
          drawVortex(canvas, ball.x, ball.y, ball.radius, game.time, visual.activity, visual.opening, visual.tug);
        },
        drawBody({ ball, game }, canvas) {
          if (!active && appearance(game).activity <= 0) drawVortex(canvas, ball.x, ball.y, ball.radius, game.time, 0, 1, 0);
          return true;
        },
        getBlackHoleV2State() { return { active, phaseElapsed, phaseDuration, capturedCount: contacts.size }; }
      };
    }
  };
  registerBall(blackHoleV2Definition);
  return { blackHoleV2Definition, BLACK_HOLE_V2_RULES: RULES, sampleAbsorptionPoint };
});
