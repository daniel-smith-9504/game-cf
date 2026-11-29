(function initializeBalloonMan(root, factory) {
  const api = factory(typeof module === "object" && module.exports
    ? { ...require("../core/ball-registry.js"), ...require("../core/arena-geometry.js"),
      ...require("../core/contact-model.js"), ...require("../core/knockback.js") } : root.BallBattle);
  if (typeof module === "object" && module.exports) module.exports = api;
  root.BallBattle = Object.assign(root.BallBattle || {}, api);
})(globalThis, function createBalloonManPlugin({ registerBall, resolveArenaGeometry, firstSegmentCircleContact, canShareContactLayer, createKnockbackEffect }) {
  const EPS = 1e-8, COUNT = 11, SEGMENT = 7, WIDTH = 7, COLOR = "#f5d438";
  function capsuleTouches(a, b, ball) {
    return firstSegmentCircleContact(a.x, a.y, b.x, b.y, ball.x, ball.y, ball.radius + WIDTH / 2) !== null;
  }
  function nearChain(nodes, ball) {
    return nodes.some((node, i) => i > 0 && capsuleTouches(nodes[i - 1], node, ball));
  }
  function segmentFraction(a, b, point) {
    const dx = b.x - a.x, dy = b.y - a.y, lengthSquared = dx * dx + dy * dy;
    return lengthSquared > EPS ? Math.max(0, Math.min(1,
      ((point.x - a.x) * dx + (point.y - a.y) * dy) / lengthSquared)) : 0;
  }
  function resolveBalloonImpact(before, after, ball, dt) {
    if (!(dt > 0)) return null;
    let first = null;
    const ballVx = ball.positionLocked ? 0 : (ball.vx || 0);
    const ballVy = ball.positionLocked ? 0 : (ball.vy || 0);
    for (let i = 1; i < after.length; i++) {
      const a = before[i - 1], b = before[i], c = after[i - 1], d = after[i];
      // Follow material points, not only the head. Closest projections preserve
      // side contacts; endpoints and midpoint cover the fast swept segment.
      const fractions = new Set([0, 0.5, 1, segmentFraction(a, b, ball), segmentFraction(c, d, ball)]);
      for (const u of fractions) {
        const x = a.x + (b.x - a.x) * u, y = a.y + (b.y - a.y) * u;
        const endX = c.x + (d.x - c.x) * u, endY = c.y + (d.y - c.y) * u;
        const time = firstSegmentCircleContact(x, y, endX - ballVx * dt, endY - ballVy * dt,
          ball.x, ball.y, ball.radius + WIDTH / 2);
        if (time === null) continue;
        const pointX = x + (endX - x) * time, pointY = y + (endY - y) * time;
        const vx = (endX - x) / dt - ballVx, vy = (endY - y) / dt - ballVy;
        let nx = ball.x + ballVx * dt * time - pointX, ny = ball.y + ballVy * dt * time - pointY;
        let length = Math.hypot(nx, ny);
        if (length < EPS) { nx = vx; ny = vy; length = Math.hypot(nx, ny); }
        if (length < EPS) continue;
        nx /= length; ny /= length;
        const closing = vx * nx + vy * ny;
        if (closing <= EPS) continue; // An overlap moving apart is not a strike.
        const tangentX = vx - closing * nx, tangentY = vy - closing * ny;
        const tangentSpeed = Math.hypot(tangentX, tangentY);
        // Friction carries part of the local sweep into the kick, but never
        // overcomes the outward normal or changes the configured kick strength.
        const carry = tangentSpeed > EPS ? Math.min(0.65, 0.35 * tangentSpeed / closing) / tangentSpeed : 0;
        let directionX = nx + tangentX * carry, directionY = ny + tangentY * carry;
        const magnitude = Math.hypot(directionX, directionY);
        directionX /= magnitude; directionY /= magnitude;
        if (!first || time < first.time - EPS || (Math.abs(time - first.time) <= EPS && closing > first.closing)) {
          first = { time, closing, directionX, directionY,
            x: pointX + nx * WIDTH / 2, y: pointY + ny * WIDTH / 2 };
        }
      }
    }
    return first;
  }
  function drawTube(entity, ctx) {
    const nodes = entity.nodes, end = nodes[nodes.length - 1], neck = nodes[nodes.length - 2];
    ctx.save(); ctx.lineCap = "round"; ctx.lineJoin = "round";
    function path() {
      ctx.beginPath(); ctx.moveTo(nodes[0].x, nodes[0].y);
      for (let i = 1; i < nodes.length - 1; i++) {
        ctx.quadraticCurveTo(nodes[i].x, nodes[i].y,
          (nodes[i].x + nodes[i + 1].x) / 2, (nodes[i].y + nodes[i + 1].y) / 2);
      }
      ctx.lineTo(end.x, end.y);
    }
    path(); ctx.strokeStyle = "#977815"; ctx.lineWidth = WIDTH + 1; ctx.stroke();
    path(); ctx.strokeStyle = COLOR; ctx.lineWidth = WIDTH; ctx.stroke();
    ctx.strokeStyle = "#e94b3b"; ctx.lineWidth = 1.5;
    const angle = Math.atan2(end.y - neck.y, end.x - neck.x);
    for (let i = -2; i <= 2; i++) {
      const a = angle + i * 0.24, wave = Math.sin(entity.elapsed * 10 + i) * 0.6;
      ctx.beginPath();ctx.moveTo(end.x - Math.sin(angle) * i * 1.1, end.y + Math.cos(angle) * i * 1.1);
      ctx.lineTo(end.x + Math.cos(a) * (5 + wave), end.y + Math.sin(a) * (5 + wave));ctx.stroke();
    }
    const faceX = end.x - Math.cos(angle) * 4, faceY = end.y - Math.sin(angle) * 4;
    ctx.fillStyle = "#453817";
    for (const side of [-1, 1]) {
      ctx.beginPath();ctx.arc(faceX - Math.sin(angle) * side * 1.6, faceY + Math.cos(angle) * side * 1.6, 0.7, 0, Math.PI * 2);ctx.fill();
    }
    // The physics root is inset 3.5 units. Extend the visible mounting sleeve
    // past the real wall by 1.5 units, so clipping embeds it in the board edge.
    ctx.fillStyle = "#bd9322";
    ctx.beginPath();
    for (const [i, [side, depth]] of [[-5, 1], [5, 1], [5, -5], [-5, -5]].entries()) {
      const x = entity.x + entity.tx * side + entity.nx * depth;
      const y = entity.y + entity.ty * side + entity.ny * depth;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#d6ad2d"; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(entity.x - entity.tx * 5 + entity.nx, entity.y - entity.ty * 5 + entity.ny);
    ctx.lineTo(entity.x + entity.tx * 5 + entity.nx, entity.y + entity.ty * 5 + entity.ny); ctx.stroke();
    ctx.restore();
  }
  function createBalloonTube(anchor, normal, bend = 1, arena = null) {
    const size = Math.hypot(normal.x, normal.y) || 1, nx = normal.x / size, ny = normal.y / size;
    const tx = -ny, ty = nx;
    const nodes = Array.from({ length: COUNT }, () => ({ x: anchor.x, y: anchor.y, px: 0, py: 0 }));
    // Start with a curved, slack chain; root never moves away from the wall.
    for (let i = 1; i < COUNT; i++) {
      const angle = bend * i / (COUNT - 1) * 1.8;
      nodes[i].x = nodes[i-1].x + (nx * Math.cos(angle) + tx * Math.sin(angle)) * SEGMENT;
      nodes[i].y = nodes[i-1].y + (ny * Math.cos(angle) + ty * Math.sin(angle)) * SEGMENT;
    }
    for (const n of nodes) {
      if (arena) { const p = arena.clampPoint(n.x, n.y, WIDTH / 2); n.x = p.x; n.y = p.y; }
      n.px = n.x; n.py = n.y;
    }
    return { kind: "balloon-man-tube", x: anchor.x, y: anchor.y, nx, ny, tx, ty, bend, nodes,
      elapsed: 0, nextInflation: 3, inflateTime: null, inflateFrom: null, hits: new Set(),
      radius: 3.5, life: Number.MAX_SAFE_INTEGER,
      update({ entity: e, services, game }, dt) {
        const arena = resolveArenaGeometry(game), targets = [];
        services.forEachContactEnemy(ball => { if (services.getContactProfile(ball).solid) targets.push(ball); });
        const owner = services.getBall(services.source.owner.instanceId);
        if (owner && owner.hp > 0 && canShareContactLayer(e, owner) && services.getContactProfile(owner).solid) targets.push(owner);
        services.forEachAlly(ball => {
          if (ball !== owner && canShareContactLayer(e, ball) && services.getContactProfile(ball).solid) targets.push(ball);
        });
        for (const ball of targets) services.notifyEntityContact(ball, e, { overlapping: nearChain(e.nodes, ball) });
        const targetMotion = new Map(targets.map(ball => [ball, {
          vx: Number.isFinite(ball.prevX) ? (ball.x - ball.prevX) / Math.max(EPS, dt) : (ball.vx || 0),
          vy: Number.isFinite(ball.prevY) ? (ball.y - ball.prevY) / Math.max(EPS, dt) : (ball.vy || 0)
        }]));
        let remaining = dt;
        while (remaining > EPS) {
          const step = Math.min(remaining, 1 / 120, e.inflateTime === null
            ? Math.max(EPS, e.nextInflation - e.elapsed) : Math.max(EPS, 0.1 - e.inflateTime));
          const before = e.nodes.map(n => ({ x: n.x, y: n.y }));
          if (e.inflateTime === null) {
            // Verlet inertia + damped soft attraction to a folded resting curve.
            for (let i = 1; i < COUNT; i++) {
              const n = e.nodes[i], t = i / (COUNT - 1);
              const reach = 70 / 2.6 * Math.sin(2.6 * t);
              const sway = e.bend * 70 / 2.6 * (1 - Math.cos(2.6 * t)) + Math.sin(e.elapsed * 1.6 + t * 3) * 2 * t;
              const goalX = e.x + e.nx * reach + e.tx * sway, goalY = e.y + e.ny * reach + e.ty * sway;
              const x = n.x, y = n.y, damping = Math.pow(0.85, step * 120);
              n.x += (n.x - n.px) * damping + (goalX - n.x) * 38 * step * step;
              n.y += (n.y - n.py) * damping + (goalY - n.y) * 38 * step * step;
              n.px = x; n.py = y;
            }
            for (let iteration = 0; iteration < 6; iteration++) {
              e.nodes[0].x = e.x; e.nodes[0].y = e.y;
              for (let i = 1; i < COUNT; i++) {
                const a = e.nodes[i - 1], b = e.nodes[i], dx = b.x - a.x, dy = b.y - a.y;
                const distance = Math.hypot(dx, dy) || EPS, correction = (distance - SEGMENT) / distance;
                const weight = i === 1 ? 1 : 0.5;
                b.x -= dx * correction * weight; b.y -= dy * correction * weight;
                if (i > 1) { a.x += dx * correction * weight; a.y += dy * correction * weight; }
              }
              for (let i = 1; i < COUNT; i++) {
                const n = e.nodes[i];
                for (const ball of targets) {
                  const dx = n.x - ball.x, dy = n.y - ball.y, d = Math.hypot(dx, dy), r = ball.radius + WIDTH / 2;
                  if (d >= r) continue;
                  const ux = d > EPS ? dx / d : e.tx, uy = d > EPS ? dy / d : e.ty;
                  n.x = ball.x + ux * r; n.y = ball.y + uy * r;
                  n.px += ux * (r - d) * 0.8; n.py += uy * (r - d) * 0.8;
                }
                const p = arena.clampPoint(n.x, n.y, WIDTH / 2); n.x = p.x; n.y = p.y;
              }
            }
          } else {
            e.inflateTime = Math.min(0.1, e.inflateTime + step);
            const t = e.inflateTime / 0.1, progress = t * t * (3 - 2 * t);
            for (let i = 1; i < COUNT; i++) {
              const n = e.nodes[i], from = e.inflateFrom[i];
              n.x = from.x + (e.x + e.nx * i * SEGMENT - from.x) * progress;
              n.y = from.y + (e.y + e.ny * i * SEGMENT - from.y) * progress;
              n.px = n.x; n.py = n.y;
            }
            for (const ball of targets) {
              if (ball !== owner && !services.isEnemy(ball)) continue;
              if (e.hits.has(ball.instanceId)) continue;
              const motion = targetMotion.get(ball);
              const impact = resolveBalloonImpact(before, e.nodes, {
                x: ball.x - motion.vx * remaining, y: ball.y - motion.vy * remaining,
                radius: ball.radius, vx: motion.vx, vy: motion.vy
              }, step);
              if (!impact) continue;
              e.hits.add(ball.instanceId);
              const kick = createKnockbackEffect({ id: `balloon-man-kick-${e.instanceId}`, duration: 0.3,
                speedMultiplier: 4, directionX: impact.directionX, directionY: impact.directionY });
              if (ball === owner) services.applyOwnerEffect(kick);
              else { services.dealDamage(ball, 1); services.applyEffect(ball, kick); }
              services.spawnParticleBurst({ kind: "balloon-man-impact", x: impact.x, y: impact.y,
                count: 8, colors: ["#fff4a3", COLOR, "#f06b48"], minDiameter: 1, maxDiameter: 3,
                directionAngle: Math.atan2(impact.directionY, impact.directionX), directionSpread: 1.5,
                minSpeed: 25, maxSpeed: 65, life: 0.25 });
            }
          }
          e.elapsed += step; remaining -= step;
          if (e.inflateTime !== null && e.inflateTime >= 0.1 - EPS) { e.inflateTime = null; e.inflateFrom = null; }
          if (e.inflateTime === null && e.elapsed >= e.nextInflation - EPS) {
            e.nextInflation += 3; e.inflateTime = 0; e.inflateFrom = e.nodes.map(n => ({ x: n.x, y: n.y })); e.hits.clear();
            services.playSound("ability", { cue: "balloon-inflate", intensity: 0.5 });
          }
        }
      },
      draw({ entity }, ctx) { drawTube(entity, ctx); }
    };
  }
  const balloonManDefinition = { id: "balloonMan", name: "气模人", englishName: "Inflatable Tube Man", color: COLOR,
    rosterType: "normal",
    description: "本体碰撞伤害3 / 碰墙放置黄身红发气模人，宽7长70 / 每3秒用0.1秒充气伸直，伤害1并击退0.3秒、4倍速 / 萎靡时无伤害，可被推弯 / 自身也会被弹开",
    stats: { radius: 15, speed: 150, maxHp: 100 },
    createBehavior() {
      return {
        onCollision({ services }, target) { services.dealDamage(target, 3); },
        onWallBounce({ services, wallContacts, game }) {
          for (const contact of wallContacts || []) {
            services.spawnCombatEntity(createBalloonTube(
              { x: contact.x + contact.normalX * 3.5, y: contact.y + contact.normalY * 3.5 },
              { x: contact.normalX, y: contact.normalY }, Math.random() < 0.5 ? -1 : 1, resolveArenaGeometry(game)));
          }
        }
      };
    } };
  registerBall(balloonManDefinition);
  return { balloonManDefinition, createBalloonTube, resolveBalloonImpact };
});
