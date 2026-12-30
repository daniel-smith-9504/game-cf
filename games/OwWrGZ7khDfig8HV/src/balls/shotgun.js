(function initializeShotgun(root, factory) {
  const dependencies = typeof module === "object" && module.exports
    ? { ...require("../core/ball-registry.js"), ...require("../core/arena-geometry.js"),
      ...require("../core/contact-model.js") }
    : root.BallBattle;
  const api = factory(dependencies);
  if (typeof module === "object" && module.exports) module.exports = api;
  root.BallBattle = Object.assign(root.BallBattle || {}, api);
})(globalThis, function createShotgunPlugin({ registerBall, resolveArenaGeometry, firstSegmentCircleContact }) {
  const FIRE_INTERVAL = 1.3;
  const PELLET_COUNT = 9;
  const HALF_SPREAD = Math.PI / 8;
  const PELLET_SPEED = 400;
  const PELLET_RADIUS = 1.6;
  const PELLET_DAMAGE = 1;
  const GUN_LENGTH = 29;
  const RECOIL_TIME = 0.11;
  const EPSILON = 1e-9;

  function aimAt(ball, target, fallback) {
    if (!target || (target.x === ball.x && target.y === ball.y)) return fallback;
    return Math.atan2(target.y - ball.y, target.x - ball.x);
  }

  function drawGun(canvas, ball, angle, recoil) {
    canvas.save();
    canvas.translate(ball.x, ball.y);
    canvas.rotate(angle);
    canvas.translate(ball.radius, 0);
    // Stock and heel stay anchored to the ball while the metal assembly recoils.
    canvas.fillStyle = "#232b20";
    canvas.beginPath();
    canvas.moveTo(0, -3.2); canvas.lineTo(5.8, -2.5); canvas.lineTo(9, -1.1);
    canvas.lineTo(9, 2.2); canvas.lineTo(4.2, 4.2); canvas.lineTo(0, 4.2);
    canvas.closePath(); canvas.fill();
    canvas.fillStyle = "#899279"; canvas.fillRect(0, -3.2, 1, 7.4);
    canvas.fillStyle = "#77835a"; canvas.fillRect(1.5, -2.25, 4, 0.65);

    canvas.translate(-recoil * 2.4, 0);
    // Barrel above the tube magazine. Both finish at a dark muzzle crown.
    canvas.fillStyle = "#20272b"; canvas.fillRect(7, -3.5, 22, 5.8);
    canvas.fillStyle = "#687777"; canvas.fillRect(10, -3, 18.5, 0.8);
    canvas.fillStyle = "#525d5d"; canvas.fillRect(14, 1, 14, 1);
    canvas.fillStyle = "#171e21"; canvas.fillRect(27.7, -3.9, 1.3, 5.4);
    canvas.fillStyle = "#a6b5ae"; canvas.fillRect(24.8, -4.65, 1.25, 1.2);
    canvas.fillStyle = "#404c4c"; canvas.fillRect(6.1, -2.9, 8.3, 6.2);
    canvas.fillStyle = "#141b1d"; canvas.fillRect(8.3, -1.75, 4.5, 2.5);
    canvas.fillStyle = "#a2aba0"; canvas.fillRect(9, -1.4, 2.9, 0.65);
    canvas.strokeStyle = "#343e3c"; canvas.lineWidth = 0.75;
    canvas.strokeRect(7.2, 3.1, 4.3, 2.5);

    canvas.fillStyle = "#5c6649"; canvas.fillRect(15, 0.45, 8.6, 2.95);
    canvas.fillStyle = "#909a6d"; canvas.fillRect(15, 0.45, 8.6, 0.65);
    canvas.fillStyle = "#38412c";
    for (let x = 16.5; x < 23; x += 1.7) canvas.fillRect(x, 0.95, 0.58, 2.45);
    canvas.restore();
  }

  function createPellet(x, y, angle, life) {
    return {
      kind: "shotgun-pellet", life, radius: PELLET_RADIUS,
      x, y, vx: Math.cos(angle) * PELLET_SPEED, vy: Math.sin(angle) * PELLET_SPEED,
      update({ entity: shot, game, services }, dt) {
        const arena = resolveArenaGeometry(game);
        const x = shot.x + shot.vx * dt, y = shot.y + shot.vy * dt;
        const wall = arena.traceSegment(shot.x, shot.y, x, y, shot.radius);
        const endX = wall ? wall.x : x, endY = wall ? wall.y : y;
        const hit = services.getFirstEnemyHit(shot.x, shot.y, endX, endY, shot.radius);
        if (hit) {
          const progress = firstSegmentCircleContact(shot.x, shot.y, endX, endY,
            hit.x, hit.y, hit.radius + shot.radius);
          const offsetX = shot.x + (endX - shot.x) * progress - hit.x;
          const offsetY = shot.y + (endY - shot.y) * progress - hit.y;
          // A point-blank pellet can start at the target center. Use the entry side there.
          const direction = Math.hypot(offsetX, offsetY) > EPSILON
            ? Math.atan2(offsetY, offsetX) : Math.atan2(-shot.vy, -shot.vx);
          const impactX = hit.x + Math.cos(direction) * hit.radius;
          const impactY = hit.y + Math.sin(direction) * hit.radius;
          if (services.dealDamage(hit, PELLET_DAMAGE)) {
            services.spawnParticleBurst({
              kind: "shotgun-pellet-impact", x: impactX, y: impactY,
              count: 3, colors: ["#fff2cc", "#eeb756", "#c88045"],
              minDiameter: 0.65, maxDiameter: 1.75, minSpeed: 28, maxSpeed: 94,
              directionAngle: direction, directionSpread: Math.PI * 0.8,
              initialRadius: 0.4, life: 0.16, drag: 5
            });
          }
          shot.entityActive = false;
          return;
        }
        shot.x = endX;
        shot.y = endY;
        if (wall) shot.entityActive = false;
      },
      draw({ entity }, canvas) {
        canvas.save();
        canvas.fillStyle = "#ffe3a7";
        canvas.beginPath(); canvas.arc(entity.x, entity.y, entity.radius, 0, Math.PI * 2); canvas.fill();
        canvas.restore();
      }
    };
  }

  const shotgunDefinition = {
    id: "shotgun", name: "散弹枪", englishName: "Shotgun", color: "#586741",
    description: "持枪瞄准最近敌人 / 每1.3秒向45°扇形发射9颗圆弹 / 弹速400，每颗1伤害",
    stats: { radius: 15, speed: 150, maxHp: 100 },
    createBehavior(services) {
      let remaining = FIRE_INTERVAL;
      let aim = 0;
      let lastShotAt = -Infinity;

      return {
        update(_context, dt) { remaining -= dt; },
        getNextTransitionIn() { return remaining > EPSILON ? remaining : undefined; },
        afterUpdateStep({ ball, game }) {
          const target = services.getOpponent();
          aim = aimAt(ball, target, aim);
          if (remaining > EPSILON) return;
          remaining = FIRE_INTERVAL;
          const capabilities = services.getCapabilities(ball);
          if (!target || !capabilities.canBodyAttack || !capabilities.canDealDamage) return;

          const arena = resolveArenaGeometry(game);
          const dx = Math.cos(aim), dy = Math.sin(aim);
          const muzzleDistance = ball.radius + GUN_LENGTH;
          const targetDistance = Math.hypot(target.x - ball.x, target.y - ball.y);
          // At point-blank range the enemy can cover the barrel. Let the spread hit it inside that span.
          const launchDistance = arena.movementLimit(ball.x, ball.y, dx, dy,
            Math.min(muzzleDistance, targetDistance), PELLET_RADIUS);
          const x = ball.x + dx * launchDistance, y = ball.y + dy * launchDistance;
          const life = Math.hypot(arena.width, arena.height) / PELLET_SPEED + 0.05;
          for (let index = 0; index < PELLET_COUNT; index++) {
            const offset = HALF_SPREAD * (2 * index / (PELLET_COUNT - 1) - 1);
            services.spawnProjectile(createPellet(x, y, aim + offset, life));
          }
          lastShotAt = game.time;
          services.playSound("shoot", { intensity: 1 });
          services.spawnParticleBurst({
            kind: "shotgun-muzzle", x, y, count: 12, colors: ["#fff2ce", "#ffd278", "#cf9961", "#b6b3a1"],
            directionAngle: aim, directionSpread: HALF_SPREAD * 2, initialRadius: 1.5,
            minDiameter: 0.85, maxDiameter: 3.2, minSpeed: 38, maxSpeed: 175, drag: 7, life: 0.15
          });
        },
        drawBefore({ ball, game }, canvas) {
          const recoil = Math.max(0, 1 - (game.time - lastShotAt) / RECOIL_TIME);
          drawGun(canvas, ball, aimAt(ball, services.getOpponent(), aim), recoil * recoil);
        }
      };
    }
  };
  registerBall(shotgunDefinition);
  return { shotgunDefinition };
});
