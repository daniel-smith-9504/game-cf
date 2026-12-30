(function initializeStoneSpeaker(root, factory) {
  const dependencies = typeof module === "object" && module.exports
    ? {
      ...require("../core/ball-registry.js"),
      ...require("../core/arena-geometry.js"),
      ...require("../core/contact-model.js"),
      ...require("../core/knockback.js"),
      ...require("../core/sprite-cache.js")
    }
    : root.BallBattle;
  const api = factory(dependencies);

  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }

  root.BallBattle = Object.assign(root.BallBattle || {}, api);
})(globalThis, function createStoneSpeakerPlugin({
  registerBall,
  resolveArenaGeometry,
  firstSegmentCircleContact,
  createKnockbackEffect,
  createSpriteCache,
  resolveDeviceScale
}) {

  const TAU = Math.PI * 2;
  const EPSILON = 1e-8;

  const NORMAL_SPEED = 150;
  const ENTRY_SPEED = 550;
  const ENTRY_DECELERATION = 300;
  const ENTRY_TIME = (ENTRY_SPEED - NORMAL_SPEED) / ENTRY_DECELERATION;

  const WAVE_SPEED = 500;
  const WAVE_DAMAGE = 2;
  const COLLISION_DAMAGE = 2;
  const SECTOR_ANGLE = Math.PI / 6; // 30°
  const HALF_SECTOR = SECTOR_ANGLE / 2; // ±15°
  const BURST_COUNT = 4;
  const BURST_INTERVAL = 0.1;
  const ATTACK_INTERVAL = 4.8;
  const SUMMON_INTERVAL = 8;

  const KNOCKBACK_EFFECT_ID = "stone-speaker-knockback";
  const KNOCKBACK_DURATION = 0.15;
  const KNOCKBACK_SPEED_MULTIPLIER = 2;

  const PULSE_DURATION = 0.14;
  const ARC_BOUNDARY_SAMPLES = 9;

  function angleDiff(a, b) {
    return Math.atan2(Math.sin(a - b), Math.cos(a - b));
  }

  function normalizeDirection(x, y, fallbackX = 1, fallbackY = 0) {
    const length = Math.hypot(x, y);
    if (length > EPSILON) {
      return { x: x / length, y: y / length };
    }
    const fallbackLength = Math.hypot(fallbackX, fallbackY) || 1;
    return { x: fallbackX / fallbackLength, y: fallbackY / fallbackLength };
  }

  function aimAngleAt(ball, target, fallback) {
    if (!target) return fallback;
    const dx = target.x - ball.x;
    const dy = target.y - ball.y;
    if (Math.hypot(dx, dy) <= EPSILON) return fallback;
    return Math.atan2(dy, dx);
  }

  function arcSweepHitsCircle(
    originX,
    originY,
    previousRadius,
    currentRadius,
    centerAngle,
    halfSpread,
    targetX,
    targetY,
    targetRadius
  ) {
    const dx = targetX - originX;
    const dy = targetY - originY;
    const distance = Math.hypot(dx, dy);
    const nearEdge = distance - targetRadius;
    const farEdge = distance + targetRadius;
    if (farEdge + EPSILON < previousRadius || nearEdge > currentRadius + EPSILON) {
      return false;
    }
    if (distance <= targetRadius + EPSILON) {
      return true;
    }
    const relAngle = angleDiff(Math.atan2(dy, dx), centerAngle);
    if (Math.abs(relAngle) <= halfSpread + EPSILON) {
      return true;
    }
    const sideAngle = centerAngle + (relAngle >= 0 ? halfSpread : -halfSpread);
    const cos = Math.cos(sideAngle);
    const sin = Math.sin(sideAngle);
    const hit = firstSegmentCircleContact(
      originX + cos * previousRadius,
      originY + sin * previousRadius,
      originX + cos * currentRadius,
      originY + sin * currentRadius,
      targetX,
      targetY,
      targetRadius
    );
    return hit !== null;
  }

  function isArcInsideArena(arena, originX, originY, radius, centerAngle, halfSpread) {
    for (let index = 0; index < ARC_BOUNDARY_SAMPLES; index += 1) {
      const theta = centerAngle - halfSpread +
        (2 * halfSpread * index) / (ARC_BOUNDARY_SAMPLES - 1);
      const px = originX + Math.cos(theta) * radius;
      const py = originY + Math.sin(theta) * radius;
      if (arena.contains(px, py, 0)) {
        return true;
      }
    }
    return false;
  }

  function createStoneSpeakerWave(source, angle, game) {
    const arena = resolveArenaGeometry(game);
    const maxDistance = Math.hypot(arena.width, arena.height) + source.radius * 4 + 120;
    const startRadius = Math.max(4, source.radius);
    const hitTargets = new Set();

    return {
      kind: "stone-speaker-wave",
      combatKind: "skill",
      life: Math.max(4, maxDistance / WAVE_SPEED),
      originX: source.x,
      originY: source.y,
      angle,
      halfSpread: HALF_SECTOR,
      speed: WAVE_SPEED,
      radius: startRadius,
      x: source.x + Math.cos(angle) * startRadius,
      y: source.y + Math.sin(angle) * startRadius,
      hitTargets,
      update({ entity, game: currentGame, services: waveServices }, dt) {
        const step = Math.max(0, dt);
        const previousRadius = entity.radius;
        entity.radius += entity.speed * step;
        entity.x = entity.originX + Math.cos(entity.angle) * entity.radius;
        entity.y = entity.originY + Math.sin(entity.angle) * entity.radius;

        waveServices.forEachEnemy((target) => {
          const key = target.instanceId || target.id;
          if (entity.hitTargets.has(key)) return;
          if (!arcSweepHitsCircle(
            entity.originX,
            entity.originY,
            previousRadius,
            entity.radius,
            entity.angle,
            entity.halfSpread,
            target.x,
            target.y,
            target.radius
          )) {
            return;
          }
          if (waveServices.dealDamage(target, WAVE_DAMAGE)) {
            entity.hitTargets.add(key);
            const direction = normalizeDirection(
              target.x - entity.originX,
              target.y - entity.originY,
              Math.cos(entity.angle),
              Math.sin(entity.angle)
            );
            waveServices.applyEffect(target, createKnockbackEffect({
              id: KNOCKBACK_EFFECT_ID,
              duration: KNOCKBACK_DURATION,
              speedMultiplier: KNOCKBACK_SPEED_MULTIPLIER,
              directionX: direction.x,
              directionY: direction.y
            }));
          }
        });

        const currentArena = resolveArenaGeometry(currentGame);
        if (!isArcInsideArena(
          currentArena,
          entity.originX,
          entity.originY,
          entity.radius,
          entity.angle,
          entity.halfSpread
        )) {
          entity.entityActive = false;
        }
      },
      draw({ entity }, context) {
        const startAngle = entity.angle - entity.halfSpread;
        const endAngle = entity.angle + entity.halfSpread;

        context.save();
        context.lineCap = "round";

        // Outer red sonic glow
        context.strokeStyle = "rgba(255, 42, 54, 0.36)";
        context.lineWidth = 6.2;
        context.beginPath();
        context.arc(entity.originX, entity.originY, entity.radius, startAngle, endAngle);
        context.stroke();

        // Trailing acoustic echo arc
        if (entity.radius > 10) {
          context.strokeStyle = "rgba(235, 36, 48, 0.42)";
          context.lineWidth = 1.6;
          context.beginPath();
          context.arc(
            entity.originX,
            entity.originY,
            entity.radius - 4.2,
            startAngle + 0.025,
            endAngle - 0.025
          );
          context.stroke();
        }

        // Main crimson sonic arc
        context.strokeStyle = "#ff2b3a";
        context.lineWidth = 2.8;
        context.beginPath();
        context.arc(entity.originX, entity.originY, entity.radius, startAngle, endAngle);
        context.stroke();

        // Bright inner crest
        context.strokeStyle = "#ffd6d8";
        context.lineWidth = 1.05;
        context.beginPath();
        context.arc(entity.originX, entity.originY, entity.radius, startAngle + 0.015, endAngle - 0.015);
        context.stroke();

        context.restore();
      }
    };
  }

  // Deterministic irregular polyhedral rock geometry (roughly spherical overall).
  const ROCK_OUTER_RING = Object.freeze([
    [-0.99, -0.22],
    [-0.78, -0.70],
    [-0.28, -0.99],
    [0.24, -0.95],
    [0.74, -0.71],
    [1.02, -0.20],
    [0.95, 0.34],
    [0.64, 0.80],
    [0.10, 0.99],
    [-0.48, 0.90],
    [-0.90, 0.48]
  ]);

  const ROCK_INNER_RING = Object.freeze([
    [-0.63, -0.14],
    [-0.47, -0.49],
    [-0.12, -0.64],
    [0.26, -0.60],
    [0.56, -0.34],
    [0.64, 0.10],
    [0.44, 0.49],
    [0.02, 0.63],
    [-0.44, 0.45]
  ]);

  // Chiseled flat rock facets linking outer silhouette and inner ridge ring.
  // Each entry: { poly, fill, ridgeHighlight }
  const ROCK_FACET_POLYGONS = Object.freeze([
    { poly: [ROCK_OUTER_RING[0], ROCK_OUTER_RING[1], ROCK_INNER_RING[1], ROCK_INNER_RING[0]], fill: "#c6ced5", lit: true },
    { poly: [ROCK_OUTER_RING[1], ROCK_OUTER_RING[2], ROCK_INNER_RING[2], ROCK_INNER_RING[1]], fill: "#d2d9df", lit: true },
    { poly: [ROCK_OUTER_RING[2], ROCK_OUTER_RING[3], ROCK_INNER_RING[3], ROCK_INNER_RING[2]], fill: "#bcc5cd", lit: true },
    { poly: [ROCK_OUTER_RING[3], ROCK_OUTER_RING[4], ROCK_INNER_RING[4], ROCK_INNER_RING[3]], fill: "#a5aeb7", lit: true },
    { poly: [ROCK_OUTER_RING[4], ROCK_OUTER_RING[5], ROCK_INNER_RING[4]], fill: "#8e97a0", lit: false },
    { poly: [ROCK_OUTER_RING[5], ROCK_OUTER_RING[6], ROCK_INNER_RING[5], ROCK_INNER_RING[4]], fill: "#7a838c", lit: false },
    { poly: [ROCK_OUTER_RING[6], ROCK_OUTER_RING[7], ROCK_INNER_RING[6], ROCK_INNER_RING[5]], fill: "#626b73", lit: false },
    { poly: [ROCK_OUTER_RING[7], ROCK_OUTER_RING[8], ROCK_INNER_RING[7], ROCK_INNER_RING[6]], fill: "#515961", lit: false },
    { poly: [ROCK_OUTER_RING[8], ROCK_OUTER_RING[9], ROCK_INNER_RING[8], ROCK_INNER_RING[7]], fill: "#5e666e", lit: false },
    { poly: [ROCK_OUTER_RING[9], ROCK_OUTER_RING[10], ROCK_INNER_RING[8]], fill: "#757e86", lit: false },
    { poly: [ROCK_OUTER_RING[10], ROCK_OUTER_RING[0], ROCK_INNER_RING[0], ROCK_INNER_RING[8]], fill: "#9aa3ac", lit: true }
  ]);

  const ROCK_CRACKS = Object.freeze([
    [[-0.86, -0.45], [-0.62, -0.34], [-0.50, -0.46]],
    [[0.40, -0.84], [0.46, -0.56], [0.64, -0.44]],
    [[0.84, 0.14], [0.68, 0.24], [0.56, 0.18]],
    [[-0.30, 0.88], [-0.22, 0.68], [-0.08, 0.62]],
    [[-0.78, 0.22], [-0.60, 0.28], [-0.48, 0.42]]
  ]);

  // Pre-generated deterministic mineral grit and rock pits in unit-radius space.
  function createRoughStoneTextureData() {
    let state = 0x57a1e3c9;
    function next() {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      return state / 4294967296;
    }

    const grains = [];
    for (let index = 0; index < 130; index += 1) {
      const angle = next() * TAU;
      const dist = Math.sqrt(next()) * 0.96;
      const x = Math.cos(angle) * dist;
      const y = Math.sin(angle) * dist;
      const toneRoll = next();
      const fill = toneRoll < 0.34
        ? "rgba(38, 43, 49, 0.46)"
        : toneRoll < 0.68
          ? "rgba(74, 81, 88, 0.38)"
          : "rgba(232, 238, 243, 0.44)";
      grains.push({
        x,
        y,
        w: 0.032 + next() * 0.068,
        h: 0.024 + next() * 0.052,
        rot: next() * Math.PI,
        fill
      });
    }

    const pits = [];
    for (let index = 0; index < 24; index += 1) {
      const angle = next() * TAU;
      const dist = 0.56 + next() * 0.38;
      pits.push({
        x: Math.cos(angle) * dist,
        y: Math.sin(angle) * dist,
        r: 0.032 + next() * 0.042
      });
    }

    return Object.freeze({ grains: Object.freeze(grains), pits: Object.freeze(pits) });
  }

  const ROUGH_STONE_TEXTURE = createRoughStoneTextureData();
  const stoneShellCache = typeof createSpriteCache === "function"
    ? createSpriteCache({ maxEntries: 16 })
    : null;

  function traceUnitPolygon(context, points, r) {
    context.beginPath();
    context.moveTo(points[0][0] * r, points[0][1] * r);
    for (let index = 1; index < points.length; index += 1) {
      context.lineTo(points[index][0] * r, points[index][1] * r);
    }
    context.closePath();
  }

  function paintStonePolyhedronShell(context, centerX, centerY, r) {
    context.save();
    context.translate(centerX, centerY);

    // Clip everything to the irregular polyhedral silhouette
    context.save();
    traceUnitPolygon(context, ROCK_OUTER_RING, r);
    context.clip();

    // Base chiseled face color
    context.fillStyle = "#959ea6";
    context.fillRect(-r * 1.15, -r * 1.15, r * 2.3, r * 2.3);

    // Draw flat-shaded chiseled collar facets
    for (const facet of ROCK_FACET_POLYGONS) {
      traceUnitPolygon(context, facet.poly, r);
      context.fillStyle = facet.fill;
      context.fill();
      context.strokeStyle = facet.lit
        ? "rgba(236, 241, 245, 0.38)"
        : "rgba(38, 44, 50, 0.45)";
      context.lineWidth = Math.max(0.55, r * 0.042);
      context.stroke();
    }

    // Center front rock plateau (flat-shaded slightly rough face)
    traceUnitPolygon(context, ROCK_INNER_RING, r);
    context.fillStyle = "#9ea7af";
    context.fill();

    // Highlight top-left ridge of inner ring and shadow bottom-right ridge
    context.lineCap = "round";
    context.lineJoin = "bevel";
    context.beginPath();
    context.moveTo(ROCK_INNER_RING[8][0] * r, ROCK_INNER_RING[8][1] * r);
    for (const idx of [0, 1, 2, 3, 4]) {
      context.lineTo(ROCK_INNER_RING[idx][0] * r, ROCK_INNER_RING[idx][1] * r);
    }
    context.strokeStyle = "rgba(235, 240, 245, 0.52)";
    context.lineWidth = Math.max(0.7, r * 0.052);
    context.stroke();

    context.beginPath();
    context.moveTo(ROCK_INNER_RING[4][0] * r, ROCK_INNER_RING[4][1] * r);
    for (const idx of [5, 6, 7, 8]) {
      context.lineTo(ROCK_INNER_RING[idx][0] * r, ROCK_INNER_RING[idx][1] * r);
    }
    context.strokeStyle = "rgba(42, 48, 54, 0.56)";
    context.lineWidth = Math.max(0.75, r * 0.056);
    context.stroke();

    // Rough mineral speckles / stone grain
    for (const grain of ROUGH_STONE_TEXTURE.grains) {
      context.save();
      context.translate(grain.x * r, grain.y * r);
      context.rotate(grain.rot);
      context.fillStyle = grain.fill;
      context.fillRect(-grain.w * r * 0.5, -grain.h * r * 0.5, grain.w * r, grain.h * r);
      context.restore();
    }

    // Pitted rock pores (dark cavity + lower-right catchlight)
    for (const pit of ROUGH_STONE_TEXTURE.pits) {
      const px = pit.x * r;
      const py = pit.y * r;
      const pr = pit.r * r;
      context.beginPath();
      context.arc(px + pr * 0.35, py + pr * 0.35, pr * 0.9, 0, TAU);
      context.fillStyle = "rgba(228, 234, 240, 0.36)";
      context.fill();

      context.beginPath();
      context.arc(px, py, pr, 0, TAU);
      context.fillStyle = "rgba(34, 39, 45, 0.52)";
      context.fill();
    }

    // Jagged hairline rock fractures
    for (const crack of ROCK_CRACKS) {
      context.beginPath();
      context.moveTo(crack[0][0] * r + 0.4, crack[0][1] * r + 0.4);
      for (let i = 1; i < crack.length; i += 1) {
        context.lineTo(crack[i][0] * r + 0.4, crack[i][1] * r + 0.4);
      }
      context.strokeStyle = "rgba(228, 234, 240, 0.32)";
      context.lineWidth = Math.max(0.5, r * 0.036);
      context.stroke();

      context.beginPath();
      context.moveTo(crack[0][0] * r, crack[0][1] * r);
      for (let i = 1; i < crack.length; i += 1) {
        context.lineTo(crack[i][0] * r, crack[i][1] * r);
      }
      context.strokeStyle = "rgba(32, 37, 43, 0.62)";
      context.lineWidth = Math.max(0.55, r * 0.04);
      context.stroke();
    }

    context.restore();

    // Crisp chiseled outer polyhedron contour
    traceUnitPolygon(context, ROCK_OUTER_RING, r);
    context.lineJoin = "bevel";
    context.strokeStyle = "#353c43";
    context.lineWidth = Math.max(1.1, r * 0.08);
    context.stroke();

    context.restore();
  }

  // Slightly organic stone-carved speaker aperture polygon
  const GRILLE_CAVITY_RING = Object.freeze([
    [1.00, 0.02], [0.88, 0.48], [0.52, 0.85], [0.02, 0.99],
    [-0.48, 0.89], [-0.86, 0.52], [-0.99, 0.04], [-0.89, -0.46],
    [-0.50, -0.87], [-0.02, -0.98], [0.50, -0.85], [0.88, -0.47]
  ]);

  function drawCarvedSpeakerGrille(context, r, facing, pulse) {
    const offset = r * 0.10;
    const gx = Math.cos(facing) * offset;
    const gy = Math.sin(facing) * offset;
    const grilleRadius = r * 0.50;

    context.save();
    context.translate(gx, gy);

    // Concave chiseled stone surround (dark upper-left, light lower-right)
    traceUnitPolygon(context, GRILLE_CAVITY_RING, grilleRadius * 1.12);
    context.fillStyle = "rgba(52, 59, 66, 0.62)";
    context.fill();

    // Deep dark acoustic cavity
    traceUnitPolygon(context, GRILLE_CAVITY_RING, grilleRadius);
    context.fillStyle = "#1e2328";
    context.fill();

    // Red sonic pulse inside the cavity when firing
    if (pulse > 0.01) {
      traceUnitPolygon(context, GRILLE_CAVITY_RING, grilleRadius * 0.95);
      context.fillStyle = `rgba(255, 48, 60, ${(pulse * 0.68).toFixed(3)})`;
      context.fill();
    }

    // Carved organic stone spider-web grille (matches reference boulder speaker)
    context.save();
    context.rotate(facing);

    const drawWebPass = (dx, dy, strokeColor, hubFill, widthScale) => {
      context.save();
      context.translate(dx, dy);
      context.strokeStyle = strokeColor;
      context.lineWidth = Math.max(1.05, r * 0.088) * widthScale;
      context.lineCap = "round";

      // Irregular inner stone ring
      context.beginPath();
      const ringSegments = 10;
      for (let i = 0; i <= ringSegments; i += 1) {
        const theta = (i * TAU) / ringSegments;
        const wobble = 0.53 + (i % 2 === 0 ? 0.05 : -0.03);
        const px = Math.cos(theta) * grilleRadius * wobble;
        const py = Math.sin(theta) * grilleRadius * wobble;
        if (i === 0) context.moveTo(px, py);
        else context.lineTo(px, py);
      }
      context.closePath();
      context.stroke();

      // 6 slightly uneven stone spokes
      const spokeAngles = [0.22, 1.24, 2.34, 3.36, 4.44, 5.46];
      for (const spokeAngle of spokeAngles) {
        const cos = Math.cos(spokeAngle);
        const sin = Math.sin(spokeAngle);
        context.beginPath();
        context.moveTo(cos * grilleRadius * 0.22, sin * grilleRadius * 0.22);
        context.lineTo(cos * grilleRadius * 1.03, sin * grilleRadius * 1.03);
        context.stroke();
      }

      // Faceted central stone island
      context.beginPath();
      for (let i = 0; i < 6; i += 1) {
        const theta = (i * TAU) / 6 + 0.15;
        const rad = grilleRadius * (i % 2 === 0 ? 0.28 : 0.24);
        const px = Math.cos(theta) * rad;
        const py = Math.sin(theta) * rad;
        if (i === 0) context.moveTo(px, py);
        else context.lineTo(px, py);
      }
      context.closePath();
      context.fillStyle = hubFill;
      context.fill();
      context.restore();
    };

    // Dark underside shadow bevel -> main weathered stone -> subtle sunlit top-left edge
    drawWebPass(0.45, 0.55, "#454d55", "#4c545c", 1.06);
    drawWebPass(0, 0, "#9ba4ac", "#a4adb5", 0.96);
    drawWebPass(-0.28, -0.32, "rgba(222, 228, 234, 0.45)", "rgba(222, 228, 234, 0.35)", 0.42);

    context.restore();

    // Concave lip edge: dark top-left inner shadow, pale bottom-right rim catchlight
    traceUnitPolygon(context, GRILLE_CAVITY_RING, grilleRadius);
    context.strokeStyle = "rgba(186, 194, 202, 0.58)";
    context.lineWidth = Math.max(0.7, r * 0.052);
    context.stroke();

    context.restore();
  }

  function drawStoneSpeakerBody(context, ball, facing, pulse) {
    const r = ball.radius;
    context.save();
    context.translate(ball.x, ball.y);

    const scale = stoneShellCache && typeof resolveDeviceScale === "function"
      ? resolveDeviceScale(context)
      : null;
    const spriteSize = r * 2.3;
    const cachedShell = scale
      ? stoneShellCache.get("stone-speaker-shell", spriteSize, scale, (offscreen, cx, cy) => {
        paintStonePolyhedronShell(offscreen, cx, cy, r);
      })
      : null;

    if (cachedShell) {
      const half = cachedShell.sizeWorld / 2;
      context.drawImage(
        cachedShell.canvas,
        -half,
        -half,
        cachedShell.worldWidth,
        cachedShell.worldWidth
      );
    } else {
      paintStonePolyhedronShell(context, 0, 0, r);
    }

    drawCarvedSpeakerGrille(context, r, facing, pulse);
    context.restore();
  }

  let stoneSpeakerDefinition;

  function createStoneSpeakerClone(entry, cloneHp) {
    return {
      ...stoneSpeakerDefinition,
      stats: { ...stoneSpeakerDefinition.stats, maxHp: cloneHp },
      summonsCountForTeamSurvival: true,
      wrapVisualCopies: false,
      collidesWithSummonFamily: true,
      createBehavior(services) {
        return createBehavior(services, entry);
      }
    };
  }

  function createBehavior(services, entry = null) {
    let owner = null;
    let facing = 0;
    let attackCooldown = ATTACK_INTERVAL;
    let burstRemaining = 0;
    let burstCooldown = 0;
    let summonCooldown = SUMMON_INTERVAL;
    let entryTime = 0;
    let entering = Boolean(entry);
    let speakerPulse = 0;
    let wavesFired = 0;
    let summonsCalled = 0;

    function setSpeed() {
      const entrySpeed = entry
        ? Math.max(NORMAL_SPEED, ENTRY_SPEED - ENTRY_DECELERATION * entryTime)
        : NORMAL_SPEED;
      const multiplier = entrySpeed / NORMAL_SPEED;
      // Reapplying an unchanged multiplier would normalize away bounce momentum.
      if (owner && Math.abs(owner.speedMultiplierBase - multiplier) > EPSILON) {
        services.setSpeedMultiplier(multiplier);
      }
    }

    function fireWave(ball, game) {
      const target = services.getOpponent();
      facing = aimAngleAt(ball, target, facing);
      services.spawnCombatEntity(createStoneSpeakerWave(ball, facing, game));
      services.playSound("shoot");
      speakerPulse = 1;
      wavesFired += 1;
    }

    function summonClone(ball, game) {
      if (!ball || ball.hp <= EPSILON) return null;
      // Half of the caster's current HP, rounded to a whole number (`.5` rounds
      // up) so HP never drifts into fractions like 4.5.
      const cloneHp = Math.max(1, Math.round(ball.hp / 2));
      if (!Number.isFinite(cloneHp) || cloneHp <= EPSILON) return null;
      const arena = resolveArenaGeometry(game);
      const boundary = arena.boundaryPoint(
        ["top", "right", "bottom", "left"][Math.floor(Math.random() * 4)],
        0.12 + Math.random() * 0.76,
        0
      );
      const clone = services.spawnSummon(createStoneSpeakerClone(boundary, cloneHp), {
        x: boundary.x,
        y: boundary.y,
        vx: boundary.normalX * ENTRY_SPEED,
        vy: boundary.normalY * ENTRY_SPEED
      });
      if (clone) {
        services.playSound("summon");
        summonsCalled += 1;
      }
      return clone;
    }

    function resetPendingAttack() {
      burstRemaining = 0;
      burstCooldown = 0;
      services.setSpeedMultiplier(1);
    }

    return {
      onSpawn({ ball }) {
        owner = ball;
        if (entry) {
          // Match sword-shield entry: start straddling the boundary, then cross
          // inward normally, without a clamp or wrap teleport into the arena.
          ball.x = ball.prevX = entry.x;
          ball.y = ball.prevY = entry.y;
          facing = Math.atan2(entry.normalY, entry.normalX);
          setSpeed();
        }
        const target = services.getOpponent();
        facing = aimAngleAt(ball, target, facing);
      },
      onAttackBorrowStart(context) {
        owner = context.ball;
        attackCooldown = 0;
        this.afterUpdateStep(context);
      },
      update({ ball }, dt) {
        owner = ball;
        const step = Math.max(0, dt);
        entryTime += step;
        speakerPulse = Math.max(0, speakerPulse - step / PULSE_DURATION);
        const target = services.getOpponent();
        facing = aimAngleAt(ball, target, facing);
        setSpeed();

        if (!services.getCapabilities(ball).canBodyAttack) return;

        attackCooldown = Math.max(0, attackCooldown - step);
        if (burstRemaining > 0) {
          burstCooldown = Math.max(0, burstCooldown - step);
        }
        summonCooldown = Math.max(0, summonCooldown - step);
      },
      afterUpdateStep({ ball, game }) {
        owner = ball;
        if (entering && resolveArenaGeometry(game).contains(ball.x, ball.y, ball.radius)) {
          entering = false;
        }
        const target = services.getOpponent();
        facing = aimAngleAt(ball, target, facing);

        const capabilities = services.getCapabilities(ball);
        if (!capabilities.canBodyAttack) return;

        if (burstRemaining > 0 && burstCooldown <= EPSILON) {
          fireWave(ball, game);
          burstRemaining -= 1;
          burstCooldown = burstRemaining > 0 ? BURST_INTERVAL : 0;
        } else if (burstRemaining === 0 && attackCooldown <= EPSILON) {
          attackCooldown = ATTACK_INTERVAL;
          fireWave(ball, game);
          burstRemaining = BURST_COUNT - 1;
          burstCooldown = BURST_INTERVAL;
        }

        if (summonCooldown <= EPSILON) {
          summonCooldown = SUMMON_INTERVAL;
          summonClone(ball, game);
        }
      },
      onCollision({ ball, services: contactServices }, target) {
        if (!target) return;
        if (!contactServices.dealDamage(target, COLLISION_DAMAGE)) return;
        const direction = normalizeDirection(
          target.x - ball.x,
          target.y - ball.y,
          Math.cos(facing),
          Math.sin(facing)
        );
        const contactX = ball.x + direction.x * ball.radius;
        const contactY = ball.y + direction.y * ball.radius;
        const impactAngle = Math.atan2(direction.y, direction.x);
        contactServices.spawnParticleBurst({
          kind: "stone-speaker-collision-debris",
          x: contactX,
          y: contactY,
          count: 14,
          colors: ["#cfd6dc", "#a4adb5", "#7c858e", "#586068", "#424950"],
          shape: "rect",
          minLength: 2.2,
          maxLength: 5.2,
          minWidth: 1.4,
          maxWidth: 3.4,
          minSpeed: 55,
          maxSpeed: 185,
          directionAngle: impactAngle,
          directionSpread: Math.PI * 1.4,
          initialRadius: 2.5,
          life: 0.42,
          drag: 3.2,
          gravityY: 95,
          minRotationSpeed: -10,
          maxRotationSpeed: 10,
          properties: {
            opacity: {
              overLife: [{ at: 0, value: 1 }, { at: 0.65, value: 0.92 }, { at: 1, value: 0 }]
            },
            sizeScale: {
              overLife: [{ at: 0, value: 1 }, { at: 0.7, value: 0.95 }, { at: 1, value: 0.55 }]
            }
          }
        });
        contactServices.spawnParticleBurst({
          kind: "stone-speaker-collision-dust",
          x: contactX,
          y: contactY,
          count: 10,
          colors: ["#d8dfe5", "#b2bbc3", "#8c959d"],
          shape: "circle",
          minDiameter: 1.6,
          maxDiameter: 4.2,
          minSpeed: 20,
          maxSpeed: 75,
          directionAngle: impactAngle,
          directionSpread: Math.PI * 1.8,
          initialRadius: 2,
          life: 0.36,
          drag: 4.2,
          gravityY: 18,
          properties: {
            opacity: {
              overLife: [{ at: 0, value: 0.72 }, { at: 0.45, value: 0.48 }, { at: 1, value: 0 }]
            },
            sizeScale: {
              overLife: [{ at: 0, value: 0.85 }, { at: 1, value: 1.35 }]
            }
          }
        });
      },
      updateWhilePaused({ ball }) {
        owner = ball;
      },
      getWallMode({ ball }) {
        return entering && entry && ball.vx * entry.normalX + ball.vy * entry.normalY >= 0
          ? "wrap"
          : "bounce";
      },
      getNextTransitionIn() {
        const times = [];
        if (burstRemaining > 0 && burstCooldown > EPSILON) {
          times.push(burstCooldown);
        } else if (attackCooldown > EPSILON) {
          times.push(attackCooldown);
        }
        if (summonCooldown > EPSILON) {
          times.push(summonCooldown);
        }
        if (entry && entryTime < ENTRY_TIME - EPSILON) {
          times.push(ENTRY_TIME - entryTime);
        }
        return times.length > 0 ? Math.min(...times) : undefined;
      },
      onAttackTransfer({ ball }) {
        owner = ball;
        entering = false;
        const target = services.getOpponent();
        facing = aimAngleAt(ball, target, facing);
        setSpeed();
      },
      onBorrowEnd() {
        resetPendingAttack();
      },
      onDeath() {
        resetPendingAttack();
      },
      onAbilitySealed() {
        resetPendingAttack();
      },
      onBattleDispose() {
        resetPendingAttack();
      },
      drawBody({ ball }, context) {
        drawStoneSpeakerBody(context, ball, facing, speakerPulse);
        return true;
      },
      getStoneSpeakerState() {
        return {
          facing,
          attackCooldown,
          burstRemaining,
          burstCooldown,
          summonCooldown,
          entryTime,
          entering,
          wavesFired,
          summonsCalled
        };
      }
    };
  }

  stoneSpeakerDefinition = {
    id: "stoneSpeaker",
    name: "石头音响",
    englishName: "Stone Speaker",
    color: "#8e959b",
    description: "碰撞伤害2 / 每4.8秒朝敌方30°扇形4连发红色音波（间隔0.1s，速500，出界消失，伤2+0.15s两倍速击退） / 每8秒从边界召唤半血分身",
    stats: {
      radius: 15,
      speed: NORMAL_SPEED,
      maxHp: 100
    },
    rosterType: "normal",
    rionCycleDuration: ATTACK_INTERVAL + 0.5,
    createBehavior
  };

  registerBall(stoneSpeakerDefinition);

  return {
    stoneSpeakerDefinition,
    createStoneSpeakerClone,
    createStoneSpeakerWave
  };
});
