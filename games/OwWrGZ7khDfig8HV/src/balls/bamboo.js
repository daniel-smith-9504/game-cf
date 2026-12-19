(function initializeBamboo(root, factory) {
  const dependencies = typeof module === "object" && module.exports
    ? { ...require("../core/ball-registry.js"), ...require("../core/arena-geometry.js"),
      ...require("../core/contact-model.js") } : root.BallBattle;
  const api = factory(dependencies);
  if (typeof module === "object" && module.exports) module.exports = api;
  root.BallBattle = Object.assign(root.BallBattle || {}, api);
})(globalThis, function createBambooPlugin({ registerBall, resolveArenaGeometry, getArenaWallContacts,
  firstSegmentCircleContact }) {
  const RULES = Object.freeze({ width: 4, segmentHeight: 18, growthInterval: 3.5, damage: 1 });
  const COLOR = "#6b9b3a";
  const EPSILON = 1e-8;

  function local(stalk, x, y) {
    const dx = x - stalk.anchorX, dy = y - stalk.anchorY;
    return { x: dx * stalk.inwardX + dy * stalk.inwardY,
      y: -dx * stalk.inwardY + dy * stalk.inwardX };
  }
  function world(stalk, x, y) {
    return { x: stalk.anchorX + x * stalk.inwardX - y * stalk.inwardY,
      y: stalk.anchorY + x * stalk.inwardY + y * stalk.inwardX };
  }
  function contactAt(stalk, x, y, radius, length = stalk.length) {
    if (length <= 0) return null;
    const point = local(stalk, x, y), half = RULES.width / 2;
    let cx = Math.max(0, Math.min(length, point.x));
    let cy = Math.max(-half, Math.min(half, point.y));
    const dx = point.x - cx, dy = point.y - cy, distance = Math.hypot(dx, dy);
    if (distance > radius + EPSILON) return null;
    let nx, ny, penetration;
    if (distance > EPSILON) {
      nx = dx / distance; ny = dy / distance; penetration = Math.max(0, radius - distance);
    } else {
      const faces = [{ gap: point.x, nx: -1, ny: 0 }, { gap: length - point.x, nx: 1, ny: 0 },
        { gap: point.y + half, nx: 0, ny: -1 }, { gap: half - point.y, nx: 0, ny: 1 }];
      const face = faces.reduce((best, next) => next.gap < best.gap ? next : best);
      nx = face.nx; ny = face.ny; penetration = radius + face.gap;
      cx += nx * face.gap; cy += ny * face.gap;
    }
    return { ...world(stalk, cx, cy), penetration,
      normalX: nx * stalk.inwardX - ny * stalk.inwardY,
      normalY: nx * stalk.inwardY + ny * stalk.inwardX };
  }
  function sweptContact(stalk, target) {
    const current = contactAt(stalk, target.x, target.y, target.radius);
    if (!Number.isFinite(target.prevX) || !Number.isFinite(target.prevY) ||
        contactAt(stalk, target.prevX, target.prevY, target.radius)) return current;
    const start = local(stalk, target.prevX, target.prevY), end = local(stalk, target.x, target.y);
    const dx = end.x - start.x, dy = end.y - start.y, half = RULES.width / 2;
    let first = Infinity;
    for (const x of [0, stalk.length]) {
      if (Math.abs(dx) > EPSILON) {
        const t = (x + (x === 0 ? -target.radius : target.radius) - start.x) / dx;
        if (t >= 0 && t <= 1 && Math.abs(start.y + dy * t) <= half) first = Math.min(first, t);
      }
      for (const y of [-half, half]) {
        const t = firstSegmentCircleContact(start.x, start.y, end.x, end.y, x, y, target.radius);
        if (t !== null) first = Math.min(first, t);
      }
    }
    if (Math.abs(dy) > EPSILON) {
      for (const sign of [-1, 1]) {
        const t = (sign * (half + target.radius) - start.y) / dy;
        if (t >= 0 && t <= 1 && start.x + dx * t >= 0 && start.x + dx * t <= stalk.length) first = Math.min(first, t);
      }
    }
    if (!Number.isFinite(first)) return current;
    const point = world(stalk, start.x + dx * first, start.y + dy * first);
    const contact = contactAt(stalk, point.x, point.y, target.radius + EPSILON);
    return contact && { ...contact, sweptX: point.x, sweptY: point.y };
  }

  function drawBamboo(canvas, stalk, mapPoint = (x, y) => ({ x, y })) {
    function point(x, y) { const p = world(stalk, x, y); return mapPoint(p.x, p.y); }
    function polygon(vertices, color) {
      canvas.beginPath();
      vertices.forEach(([x, y], index) => {
        const p = point(x, y);
        if (index === 0) canvas.moveTo(p.x, p.y); else canvas.lineTo(p.x, p.y);
      });
      canvas.closePath(); canvas.fillStyle = color; canvas.fill();
    }
    function strip(start, end, bottom, top, color) {
      const vertices = [[start, bottom]];
      for (let x = start + 2; x < end; x += 2) vertices.push([x, bottom]);
      vertices.push([end, bottom], [end, top]);
      for (let x = end - 2; x > start; x -= 2) vertices.push([x, top]);
      vertices.push([start, top]); polygon(vertices, color);
    }
    if (!stalk.segments) {
      polygon([[0, -2], [0, 2], [7, 0]], "#4d722c");
      polygon([[0, -2], [3.8, -0.9], [1, 0.2]], "#a99952");
      polygon([[0, 2], [4.6, 0.7], [2, -0.2]], "#c4b26b");
      polygon([[3, -0.8], [7, 0], [3.8, 0.7]], "#8cb94e");
      return;
    }
    for (let segment = 0; segment < stalk.segments; segment += 1) {
      const start = segment * RULES.segmentHeight, end = Math.min(stalk.length, start + RULES.segmentHeight);
      strip(start, end, -2, 2, "#3d6826");
      strip(start, end, -1.3, 1.5, COLOR);
      strip(start + 0.5, Math.max(start + 0.5, end - 0.5), -0.9, -0.3, "#a7c96a");
      strip(Math.max(start, end - 1), end, -2, 2, "#a4bb64");
      strip(Math.max(start, end - 1.4), Math.max(start, end - 1), -2, 2, "#304e20");
    }
  }

  function createBambooStalk(contact, arenaDescriptor) {
    const arena = resolveArenaGeometry(arenaDescriptor);
    const magnitude = Math.hypot(contact.normalX, contact.normalY);
    const inwardX = contact.normalX / magnitude, inwardY = contact.normalY / magnitude;
    const half = RULES.width / 2;
    let anchorX = contact.x, anchorY = contact.y;
    if (arena.shape === "circle") {
      const radius = arena.width / 2;
      const inset = radius - Math.sqrt(Math.max(0, radius * radius - half * half)) + EPSILON;
      anchorX += inwardX * inset; anchorY += inwardY * inset;
    } else {
      if (inwardX === 0) anchorX = Math.max(arena.left + half, Math.min(arena.right - half, anchorX));
      if (inwardY === 0) anchorY = Math.max(arena.top + half, Math.min(arena.bottom - half, anchorY));
    }
    const maxLength = Math.min(...[-half, half].map(offset => arena.movementLimit(
      anchorX - inwardY * offset, anchorY + inwardX * offset, inwardX, inwardY, arena.width + arena.height)));
    function resize(stalk) {
      stalk.length = Math.min(maxLength, stalk.segments * RULES.segmentHeight);
      stalk.extension = stalk.length;
      stalk.solid = stalk.segments > 0;
      stalk.x = anchorX + inwardX * stalk.length / 2;
      stalk.y = anchorY + inwardY * stalk.length / 2;
    }
    return {
      kind: "bamboo-stalk", combatKind: "trap", lifecycle: "independent", life: Number.MAX_SAFE_INTEGER,
      drawLayer: "background", color: COLOR, solid: false,
      anchorX, anchorY, inwardX, inwardY, x: anchorX, y: anchorY,
      angle: Math.atan2(inwardY, inwardX), width: RULES.width, length: 0, extension: 0,
      segments: 0, growthElapsed: 0, maxLength, contacts: new Set(),
      contactAt(x, y, radius) { return contactAt(this, x, y, radius); },
      getAreaContact(x, y, radius) { return contactAt(this, x, y, radius, this.segments ? this.length : 7); },
      snapshotAbsorptionAppearance() {
        const saved = { ...this };
        return { draw(canvas, mapPoint) { drawBamboo(canvas, saved, mapPoint); } };
      },
      update({ entity, services }, dt) {
        entity.growthElapsed += dt;
        while (entity.growthElapsed + EPSILON >= RULES.growthInterval) {
          entity.growthElapsed = Math.max(0, entity.growthElapsed - RULES.growthInterval);
          if (entity.length + EPSILON >= maxLength) continue;
          entity.segments += 1; resize(entity);
        }
        if (!entity.segments) return;
        const touching = new Set();
        services.forEachContactEnemy(target => {
          if (entity.entityActive === false) return;
          if (!services.getContactProfile(target).solid) {
            services.notifyEntityContact(target, entity, { overlapping: false });
            return;
          }
          const hit = sweptContact(entity, target);
          const near = contactAt(entity, target.x, target.y, target.radius + 0.05);
          if (near) touching.add(target.instanceId);
          services.notifyEntityContact(target, entity, { overlapping: !!hit });
          if (!hit || entity.entityActive === false) return;
          touching.add(target.instanceId);
          if (services.tryConsumeEntity(target, entity, { physical: true })) { entity.entityActive = false; return; }
          if (!services.isMovementLocked(target)) {
            if (Number.isFinite(hit.sweptX)) { target.x = hit.sweptX; target.y = hit.sweptY; }
            Object.assign(target, arena.clampPoint(target.x + hit.normalX * hit.penetration,
              target.y + hit.normalY * hit.penetration, target.radius));
            const incoming = target.vx * hit.normalX + target.vy * hit.normalY;
            if (incoming < 0) {
              target.vx -= 2 * incoming * hit.normalX; target.vy -= 2 * incoming * hit.normalY;
              target.storedVx = target.vx; target.storedVy = target.vy;
            }
          }
          if (entity.contacts.has(target.instanceId)) return;
          services.dealDamage(target, RULES.damage);
          entity.segments -= 1;
          services.spawnParticleBurst({ kind: "bamboo-splinters", x: hit.x, y: hit.y,
            colors: [COLOR, "#a7c96a", "#d0cb8b"], count: 6, shape: "rect",
            minLength: 1, maxLength: 4, minWidth: 0.5, maxWidth: 1,
            minSpeed: 15, maxSpeed: 45, life: 0.3 });
          services.playSound("ability", { cue: "wood-impact" });
          resize(entity);
          if (entity.segments === 0) { entity.entityActive = false; return; }
        });
        entity.contacts = touching;
      },
      draw({ entity }, canvas) { drawBamboo(canvas, entity); }
    };
  }

  const bambooDefinition = {
    id: "bamboo", name: "竹子", englishName: "Bamboo", color: COLOR,
    description: "碰边种竹笋 / 每3.5秒长出1节宽4高18的竹节直到边界 / 敌方碰撞受1伤并消耗1节，耗尽彻底消失",
    stats: { radius: 15, speed: 150, maxHp: 100 },
    createBehavior(services) {
      return {
        onWallBounce(context) {
          for (const contact of getArenaWallContacts(context)) {
            services.spawnCombatEntity(createBambooStalk(contact, context.game));
            services.playSound("ability", { cue: "wood-build", intensity: 0.4 });
          }
        }
      };
    }
  };
  registerBall(bambooDefinition);
  return { bambooDefinition, createBambooStalk, BAMBOO_RULES: RULES };
});
