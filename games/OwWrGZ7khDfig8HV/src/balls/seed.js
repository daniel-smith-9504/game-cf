(function initializeSeed(root, factory) {
  const api = factory(typeof module === "object" && module.exports
    ? { ...require("../core/ball-registry.js"), ...require("../core/arena-geometry.js"), ...require("../core/contact-model.js") }
    : root.BallBattle);
  if (typeof module === "object" && module.exports) module.exports = api;
  root.BallBattle = Object.assign(root.BallBattle || {}, api);
})(globalThis, function createSeedPlugin({ registerBall, resolveArenaGeometry, getArenaWallContacts,
  firstSegmentCircleContact, canShareContactLayer }) {
  const COLOR = "#46ab4b";
  const ROOT_COLOR = "#665545";
  const BARK_COLOR = "#a0876b";
  const ROOT_LIFE = 14;
  const ROOT_LIMIT = 5;
  const FADE_TIME = 0.45;
  const GROWTH_LIMIT = 120;
  const GROWTH_TIME = 2.7;
  const DAMAGE_INTERVAL = 0.2;
  const EPSILON = 1e-8;

  function rootBranches(arena, wall) {
    const segments = [];
    const anchor = { x: wall.x, y: wall.y, distance: 0 };
    const inward = Math.atan2(wall.normalY, wall.normalX);

    function growPath(start, count, heading, width, stepLength, turn) {
      const path = [];
      for (let index = 0; index < count; index++) {
        heading += turn + (Math.random() - 0.5) * 0.46;
        const dx = Math.cos(heading), dy = Math.sin(heading);
        const length = arena.movementLimit(start.x, start.y, dx, dy, stepLength * (0.8 + 0.35 * Math.random()));
        if (length < 1) break;
        const segment = {
          parent: start, x: start.x + dx * length, y: start.y + dy * length,
          dx, dy, distance: start.distance + length, length,
          width: width * (1 - 0.64 * index / count),
          visible: 0, broken: false
        };
        segments.push(segment);
        path.push(segment);
        start = segment;
      }
      return path;
    }

    const spine = growPath(anchor, 9, inward + (Math.random() - 0.5) * 0.42, 4.5, 10, 0);
    for (const [index, side, length] of [[0, -1, 5], [1, 1, 5], [3, -1, 5], [4, 1, 4], [6, -1, 3], [6, 1, 3]]) {
      const joint = spine[index];
      if (!joint) continue;
      const branchHeading = Math.atan2(joint.dy, joint.dx) + side * (index < 2 ? 1.05 : 0.72);
      const branch = growPath(joint, length, branchHeading, 2.9 - index * 0.18, 8, side * 0.055);
      if (branch[1]) growPath(branch[1], 3, branchHeading + side * 0.65, 1.25, 5.5, side * 0.08);
    }
    return segments;
  }

  function updateGrowth(segments, age) {
    const available = GROWTH_LIMIT * (1 - Math.exp(-age / GROWTH_TIME));
    for (const segment of segments) {
      if (segment.parent.broken) segment.broken = true;
      segment.visible = segment.broken ? 0 : Math.max(0, Math.min(segment.length, available - segment.parent.distance));
    }
  }

  function wasCrushed(segment, target, startX, startY) {
    const { parent, visible, dx, dy } = segment;
    const radius = target.radius + segment.width / 2;
    const ax = startX - parent.x, ay = startY - parent.y;
    const bx = target.x - parent.x, by = target.y - parent.y;
    if (Math.min(ax, bx) > Math.max(0, dx * visible) + radius ||
        Math.max(ax, bx) < Math.min(0, dx * visible) - radius ||
        Math.min(ay, by) > Math.max(0, dy * visible) + radius ||
        Math.max(ay, by) < Math.min(0, dy * visible) - radius) return false;

    const alongA = ax * dx + ay * dy, alongB = bx * dx + by * dy;
    const acrossA = ay * dx - ax * dy, acrossB = by * dx - bx * dy;
    // The endpoints handle the round caps. The two sides catch a fast pass across the middle.
    if (alongA >= 0 && alongA <= visible && Math.abs(acrossA) <= radius) return true;
    const sweep = acrossB - acrossA;
    if (Math.abs(sweep) > EPSILON) {
      const side = acrossA > 0 ? radius : -radius;
      const t = (side - acrossA) / sweep;
      const along = alongA + (alongB - alongA) * t;
      if (t >= 0 && t <= 1 && along >= 0 && along <= visible) return true;
    }
    return firstSegmentCircleContact(alongA, acrossA, alongB, acrossB, 0, 0, radius) !== null ||
      firstSegmentCircleContact(alongA, acrossA, alongB, acrossB, visible, 0, radius) !== null;
  }

  function drawRoots(segments, canvas, opacity) {
    canvas.save();
    canvas.globalAlpha *= opacity;
    canvas.lineCap = "round";
    for (const segment of segments) {
      if (segment.visible <= EPSILON) continue;
      const { parent, dx, dy, visible, width } = segment;
      const x = parent.x + dx * visible, y = parent.y + dy * visible;
      canvas.beginPath();
      canvas.moveTo(parent.x, parent.y);
      canvas.lineTo(x, y);
      canvas.strokeStyle = ROOT_COLOR;
      canvas.lineWidth = width;
      canvas.stroke();
      if (width < 1.7 || visible < 3) continue;
      const offset = width * 0.24;
      canvas.beginPath();
      canvas.moveTo(parent.x - dy * offset, parent.y + dx * offset);
      canvas.lineTo(x - dy * offset - dx * 1.5, y + dx * offset - dy * 1.5);
      canvas.strokeStyle = BARK_COLOR;
      canvas.lineWidth = 0.55;
      canvas.stroke();
    }
    canvas.restore();
  }

  function createRoots(arena, wall, nextDamageAt) {
    const segments = rootBranches(arena, wall);
    const reach = segments.reduce((max, segment) => Math.max(max, segment.distance), 0);
    return {
      kind: "seed-roots", combatKind: "trap", drawLayer: "background",
      x: wall.x, y: wall.y, life: ROOT_LIFE, targetable: false,
      cameraFocus: false, segments, fading: false,
      update({ entity, game, services }, dt) {
        const age = entity.age + dt;
        if (entity.fading || age >= entity.life - FADE_TIME) return;
        updateGrowth(segments, age);
        services.forEachContactEnemy(target => {
          if (!services.getContactProfile(target).solid || !canShareContactLayer(entity, target)) return;
          let startX = Number.isFinite(target.prevX) ? target.prevX : target.x;
          let startY = Number.isFinite(target.prevY) ? target.prevY : target.y;
          // A wrap discontinuity is not travel through the middle of the arena.
          if (Math.abs(target.x - startX) > arena.width / 2 || Math.abs(target.y - startY) > arena.height / 2) {
            startX = target.x;
            startY = target.y;
          }
          const range = reach + target.radius + 3;
          if (firstSegmentCircleContact(startX, startY, target.x, target.y, wall.x, wall.y, range) === null) return;
          let crush;
          for (const segment of segments) {
            if (segment.parent.broken) {
              segment.broken = true;
              segment.visible = 0;
            }
            if (segment.visible <= EPSILON || !wasCrushed(segment, target, startX, startY)) continue;
            crush = crush || segment;
            segment.broken = true;
            segment.visible = 0;
          }
          if (!crush) return;
          services.notifyEntityContact(target, entity, { overlapping: true });
          const next = nextDamageAt.get(target);
          if ((next === undefined || game.time + EPSILON >= next) && services.dealDamage(target, 1)) {
            nextDamageAt.set(target, game.time + DAMAGE_INTERVAL);
          }
          const along = Math.max(0, Math.min(crush.length,
            (target.x - crush.parent.x) * crush.dx + (target.y - crush.parent.y) * crush.dy));
          services.spawnParticleBurst({ kind: "seed-root-splinters",
            x: crush.parent.x + crush.dx * along, y: crush.parent.y + crush.dy * along,
            shape: "rect", count: 7, colors: [ROOT_COLOR, BARK_COLOR, "#4d4136"],
            minLength: 1.5, maxLength: 4.5, minWidth: 0.5, maxWidth: 1.4,
            minSpeed: 18, maxSpeed: 53, life: 0.28, drag: 5 });
          services.playSound("ability", { cue: "wood-impact", intensity: 0.34 });
        });
        if (segments.every(segment => segment.broken)) entity.entityActive = false;
      },
      draw({ entity }, canvas) {
        drawRoots(segments, canvas, Math.min(1, Math.max(0, (entity.life - entity.age) / FADE_TIME)));
      }
    };
  }

  const seedDefinition = {
    id: "seed", name: "种子", englishName: "Seed", color: COLOR,
    description: "碰边长出逐渐减速生长的枯木根系，最多保留5片。敌人穿过时碾碎根系，同一敌人每0.2秒最多受到1点伤害。",
    stats: { radius: 15, speed: 150, maxHp: 100 },
    createBehavior(services) {
      const roots = [];
      const nextDamageAt = new WeakMap();
      return {
        onWallBounce(context) {
          const walls = getArenaWallContacts(context);
          const arena = resolveArenaGeometry(context.game);
          for (const wall of walls) {
            const root = services.spawnCombatEntity(createRoots(arena, wall, nextDamageAt));
            if (!root) continue;
            for (let index = roots.length - 1; index >= 0; index--) {
              if (!roots[index].entityActive || roots[index].age >= roots[index].life - FADE_TIME) roots.splice(index, 1);
            }
            roots.push(root);
            if (roots.length > ROOT_LIMIT) {
              const oldest = roots.shift();
              oldest.fading = true;
              oldest.life = Math.min(oldest.life, oldest.age + FADE_TIME);
            }
            services.playSound("ability", { cue: "wood-build", intensity: 0.25 });
          }
        },
        onBorrowEnd() {
          for (const root of roots) {
            root.fading = true;
            root.life = Math.min(root.life, root.age + FADE_TIME);
          }
        }
      };
    }
  };
  registerBall(seedDefinition);
  return { seedDefinition };
});
