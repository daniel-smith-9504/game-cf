(function initializeGroundSpikes(root, factory) {
  const dependencies = typeof module === "object" && module.exports
    ? { ...require("../core/ball-registry.js"), ...require("../core/arena-geometry.js"), ...require("../core/contact-model.js") }
    : root.BallBattle;
  const api = factory(dependencies);
  if (typeof module === "object" && module.exports) module.exports = api;
  root.BallBattle = Object.assign(root.BallBattle || {}, api);
})(globalThis, function createGroundSpikesPlugin({ registerBall, resolveArenaGeometry, firstSegmentCircleContact }) {
  const GROUND_SPIKE_RULES = Object.freeze({
    interval: 1.6, fieldRadius: 20, speed: 70, eruptionInterval: 0.1,
    turnInterval: 0.4, spikeRadius: 4.5, spikeLife: 0.36,
    hitStart: 0.045, hitEnd: 0.18, damage: 2
  });
  const EPSILON = 1e-9;
  const TAU = Math.PI * 2;
  const clamp01 = value => Math.max(0, Math.min(1, value));

  function spikeHeight(time) {
    if (time < 0.025) return 0;
    if (time < 0.09) return Math.sin(clamp01((time - 0.025) / 0.065) * Math.PI / 2);
    if (time < 0.16) return 1;
    return Math.pow(1 - clamp01((time - 0.16) / 0.16), 1.4);
  }

  function drawSpike(entity, ctx) {
    const time = entity.elapsed;
    const height = spikeHeight(time);
    const groundAlpha = Math.min(1, time / 0.025) * (1 - clamp01((time - 0.27) / 0.09));
    ctx.save(); ctx.translate(entity.x, entity.y);
    // Low, irregular fissures remain in place while the crystal retracts.
    ctx.globalAlpha *= groundAlpha;
    ctx.fillStyle = "#0a211a";
    ctx.beginPath(); ctx.ellipse(0, 1.5, 5.4, 2.3, -0.12, 0, TAU); ctx.fill();
    ctx.strokeStyle = "#315243"; ctx.lineWidth = 0.65;
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const angle = i * TAU / 5 + entity.visualPhase;
      const cosine = Math.cos(angle), sine = Math.sin(angle) * 0.52;
      ctx.moveTo(cosine * 2, 1.5 + sine * 2);
      ctx.lineTo(cosine * 4.8 - sine, 1.5 + sine * 4.8);
      ctx.lineTo(cosine * 7, 1.5 + sine * 6.5);
    }
    ctx.stroke();
    if (height > 0) {
      // Clip at the ground plane: the spike emerges, rather than scaling as a dot.
      ctx.save(); ctx.beginPath(); ctx.rect(-10, -20, 20, 22); ctx.clip();
      const buried = (1 - height) * 16;
      ctx.translate(0, buried);
      const lean = Math.sin(entity.visualPhase) * 2;
      ctx.beginPath(); ctx.moveTo(-4, 2); ctx.lineTo(lean, -14); ctx.lineTo(1.1, -1); ctx.lineTo(0.6, 2);
      ctx.closePath(); ctx.fillStyle = "#245c46"; ctx.fill();
      ctx.beginPath(); ctx.moveTo(lean, -14); ctx.lineTo(4.5, 2); ctx.lineTo(0.6, 2); ctx.lineTo(1.1, -1);
      ctx.closePath(); ctx.fillStyle = "#103c2e"; ctx.fill();
      ctx.beginPath(); ctx.moveTo(-4, 2); ctx.lineTo(lean, -14); ctx.lineTo(4.5, 2);
      ctx.strokeStyle = "#518768"; ctx.lineWidth = 0.55; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(lean, -13.5); ctx.lineTo(1.1, -1); ctx.lineTo(0.6, 1.5);
      ctx.strokeStyle = "#86b38b"; ctx.lineWidth = 0.55; ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  function createGroundSpike(point) {
    return {
      kind: "ground-spike", combatKind: "trap", lifecycle: "independent",
      life: GROUND_SPIKE_RULES.spikeLife, radius: GROUND_SPIKE_RULES.spikeRadius,
      x: point.x, y: point.y, solid: false, drawLayer: "background", elapsed: 0,
      hitTargets: new Set(), erupted: false,
      // Decorative orientation is deterministic and does not draw combat randoms.
      visualPhase: Math.sin(point.x * 12.9898 + point.y * 78.233) * 6.283,
      update({ entity, services }, dt) {
        const before = entity.elapsed;
        entity.elapsed += dt;
        if (!entity.erupted && entity.elapsed + EPSILON >= GROUND_SPIKE_RULES.hitStart) {
          entity.erupted = true;
          services.spawnParticleBurst({
            kind: "ground-spike-soil", x: entity.x, y: entity.y + 1,
            count: 4, colors: ["#476653", "#294336", "#799078"],
            minDiameter: 0.5, maxDiameter: 1.4, minSpeed: 9, maxSpeed: 23,
            life: 0.22, initialRadius: 2, drag: 4, gravityY: 35
          });
          services.playSound("ability", { cue: "ground-pierce", intensity: 0.55 });
        }
        const start = Math.max(before, GROUND_SPIKE_RULES.hitStart);
        const end = Math.min(entity.elapsed, GROUND_SPIKE_RULES.hitEnd);
        if (end + EPSILON < start || before >= GROUND_SPIKE_RULES.hitEnd) return;
        const startFraction = dt > 0 ? clamp01((start - before) / dt) : 1;
        const endFraction = dt > 0 ? clamp01((end - before) / dt) : 1;
        services.forEachEnemy(target => {
          if (entity.entityActive === false || entity.hitTargets.has(target.instanceId)) return;
          const previousX = Number.isFinite(target.prevX) ? target.prevX : target.x;
          const previousY = Number.isFinite(target.prevY) ? target.prevY : target.y;
          const dx = target.x - previousX, dy = target.y - previousY;
          const contact = firstSegmentCircleContact(
            previousX + dx * startFraction, previousY + dy * startFraction,
            previousX + dx * endFraction, previousY + dy * endFraction,
            entity.x, entity.y, target.radius + entity.radius
          );
          if (contact === null) return;
          entity.hitTargets.add(target.instanceId);
          if (services.tryConsumeEntity(target, entity)) {
            entity.entityActive = false;
          } else {
            services.dealDamage(target, GROUND_SPIKE_RULES.damage);
          }
        });
      },
      draw({ entity }, ctx) { drawSpike(entity, ctx); }
    };
  }

  function emitSpike(entity, services, arena) {
    const angle = Math.random() * TAU;
    const radius = Math.sqrt(Math.random()) * GROUND_SPIKE_RULES.fieldRadius;
    const point = { x: entity.x + Math.cos(angle) * radius, y: entity.y + Math.sin(angle) * radius };
    // No edge clamping that bunches spikes into a line; off-field eruptions are skipped.
    if (arena.contains(point.x, point.y, GROUND_SPIKE_RULES.spikeRadius)) {
      services.spawnCombatEntity(createGroundSpike(point));
    }
  }

  function createGroundSpikeCluster(origin) {
    return {
      kind: "ground-spike-cluster", combatKind: "zone", lifecycle: "independent",
      life: Number.MAX_SAFE_INTEGER, x: origin.x, y: origin.y, radius: 0, solid: false,
      elapsed: 0, nextEruption: 0, nextTurn: GROUND_SPIKE_RULES.turnInterval,
      direction: Math.random() * TAU,
      update({ entity, services, game }, dt) {
        const arena = resolveArenaGeometry(game);
        if (!arena.contains(entity.x, entity.y)) { entity.entityActive = false; return; }
        const end = entity.elapsed + dt;
        // Walk each schedule boundary so 70 units/s and 10 Hz do not depend on dt.
        while (entity.elapsed <= end + EPSILON) {
          if (entity.elapsed + EPSILON >= entity.nextTurn) {
            entity.direction = Math.random() * TAU;
            entity.nextTurn += GROUND_SPIKE_RULES.turnInterval;
          }
          if (entity.elapsed + EPSILON >= entity.nextEruption) {
            emitSpike(entity, services, arena);
            entity.nextEruption += GROUND_SPIKE_RULES.eruptionInterval;
          }
          if (entity.elapsed >= end - EPSILON) break;
          const step = Math.min(end, entity.nextTurn, entity.nextEruption) - entity.elapsed;
          const cosine = Math.cos(entity.direction), sine = Math.sin(entity.direction);
          const distance = GROUND_SPIKE_RULES.speed * step;
          const permitted = arena.movementLimit(entity.x, entity.y, cosine, sine, distance, 0);
          entity.x += cosine * permitted; entity.y += sine * permitted;
          entity.elapsed += step;
          if (permitted + EPSILON < distance) { entity.entityActive = false; return; }
        }
      }
    };
  }

  const groundSpikesDefinition = {
    id: "groundSpikes", name: "地刺", englishName: "Ground Spikes", color: "#164b38",
    description: "每1.6秒发动随机地刺群 / 中心70速游走，半径20内10Hz刺出 / 短暂接触2伤，出界结束",
    stats: { radius: 15, speed: 150, maxHp: 100 },
    createBehavior(services) {
      let remaining = GROUND_SPIKE_RULES.interval;
      return {
        update({ ball }, dt) {
          remaining -= dt;
          while (remaining <= EPSILON) {
            remaining += GROUND_SPIKE_RULES.interval;
            services.spawnCombatEntity(createGroundSpikeCluster(ball));
          }
        },
        getNextTransitionIn() { return Math.max(EPSILON, remaining); }
      };
    }
  };
  registerBall(groundSpikesDefinition);
  return { groundSpikesDefinition, createGroundSpike, createGroundSpikeCluster, GROUND_SPIKE_RULES };
});
