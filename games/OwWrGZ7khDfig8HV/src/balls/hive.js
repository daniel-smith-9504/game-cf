(function initializeHive(root, factory) {
  const dependencies = typeof module === "object" && module.exports
    ? {
      ...require("../core/ball-registry.js"),
      ...require("../core/contact-model.js"),
      ...require("./hive-v2-visuals.js")
    }
    : root.BallBattle;
  const api = factory(dependencies);

  if (typeof module === "object" && module.exports) module.exports = api;
  root.BallBattle = Object.assign(root.BallBattle || {}, api);
})(globalThis, function createHivePlugin({ registerBall, firstSegmentCircleContact, drawHiveV2Bee }) {
  const VOLLEY_INTERVAL = 3;
  const BEE_INTERVAL = 0.15;
  const BEE_RADIUS = 5;
  const BEE_SPEED = 275;
  const BEE_TURN_RATE = 14;
  const BEE_CHASE_LIFE = 2.2;
  const BEE_RETREAT_SPEED = 120;
  const BEE_RETREAT_LIFE = 0.85;
  const STING_DAMAGE = 1;
  const STINGER_CHANCE = 0.75;
  const STINGER_TICK = 0.3;
  const STINGER_DURATION = 2 * STINGER_TICK;
  const EPSILON = 1e-9;
  const TWO_PI = Math.PI * 2;

  function drawHiveBody({ ball }, context) {
    context.save();
    context.translate(ball.x, ball.y);
    context.scale(ball.radius / 15, ball.radius / 15);
    context.beginPath();
    context.arc(0, 0, 15, 0, TWO_PI);
    context.clip();
    const glaze = context.createRadialGradient(-5, -9, 1, -2, -4, 22);
    glaze.addColorStop(0, "#ffe47f");
    glaze.addColorStop(0.47, "#ffc54d");
    glaze.addColorStop(0.82, "#e48e20");
    glaze.addColorStop(1, "#9d4e0e");
    context.fillStyle = glaze;
    context.fillRect(-15, -15, 30, 30);
    for (const y of [-13, -8, -2, 4, 10]) {
      context.beginPath();
      context.moveTo(-16, y - 3);
      context.quadraticCurveTo(0, y + 3, 16, y - 3);
      context.strokeStyle = "#a55b18";
      context.lineWidth = 1.25;
      context.stroke();
      context.beginPath();
      context.moveTo(-16, y - 2);
      context.quadraticCurveTo(0, y + 4, 16, y - 2);
      context.strokeStyle = "rgba(255,225,125,0.55)";
      context.lineWidth = 0.6;
      context.stroke();
    }
    context.beginPath();
    context.ellipse(0, 5.4, 3, 4.1, 0, 0, TWO_PI);
    context.fillStyle = "#271507";
    context.strokeStyle = "#ad6016";
    context.lineWidth = 0.85;
    context.fill();
    context.stroke();
    context.restore();
    return true;
  }

  function createStinger(bee, angle) {
    return {
      id: `hive-stinger-${bee.instanceId}`,
      duration: STINGER_DURATION,
      attackTags: ["poison"],
      onApply({ effect, game }) {
        effect.nextTick = game.time + STINGER_TICK;
      },
      update({ ball, effect, game, services }) {
        while (ball.hp > 0 && effect.nextTick <= effect.expiresAt + EPSILON &&
            effect.nextTick <= game.time + EPSILON) {
          effect.nextTick += STINGER_TICK;
          services.dealDamage(ball, STING_DAMAGE);
        }
      },
      draw({ ball }, context) {
        context.save();
        context.translate(ball.x, ball.y);
        context.rotate(angle);
        context.beginPath();
        context.moveTo(ball.radius - 1, -1);
        context.lineTo(ball.radius + 4, 1.2);
        context.lineTo(ball.radius - 1, 0.8);
        context.closePath();
        context.fillStyle = "#f3ece1";
        context.fill();
        context.restore();
      }
    };
  }

  function steerBee(bee, target, dt) {
    const heading = Math.atan2(bee.vy, bee.vx);
    let desired = Math.atan2(target.y - bee.y, target.x - bee.x);
    if (Math.hypot(target.x - bee.x, target.y - bee.y) < EPSILON) desired = heading;
    const angleDelta = Math.atan2(Math.sin(desired - heading), Math.cos(desired - heading));
    const turn = Math.max(-BEE_TURN_RATE * dt, Math.min(BEE_TURN_RATE * dt, angleDelta));
    bee.vx = Math.cos(heading + turn) * BEE_SPEED;
    bee.vy = Math.sin(heading + turn) * BEE_SPEED;
  }

  function stingOnPath(bee, services, segments) {
    for (const { x1, y1, x2, y2, t0, t1 } of segments) {
      const target = services.getFirstEnemyHit(x1, y1, x2, y2, bee.radius);
      if (!target) continue;
      const progress = firstSegmentCircleContact(x1, y1, x2, y2,
        target.x, target.y, target.radius + bee.radius);
      bee.x = x1 + (x2 - x1) * progress;
      bee.y = y1 + (y2 - y1) * progress;
      services.notifyEntityContact(target, bee, { overlapping: true });
      if (bee.entityActive === false || services.tryConsumeEntity(target, bee)) {
        bee.entityActive = false;
        return t0 + (t1 - t0) * progress;
      }
      const angle = Math.atan2(bee.y - target.y, bee.x - target.x);
      const hpBefore = target.hp;
      services.dealDamage(target, STING_DAMAGE);
      if (target.hp > 0 && target.hp < hpBefore &&
          Math.random() < STINGER_CHANCE * services.getTriggerChanceScale(bee.owner)) {
        services.applyEffect(target, createStinger(bee, angle));
      }
      services.spawnParticleBurst({
        kind: "hive-sting", x: bee.x, y: bee.y, count: 6,
        minDiameter: 0.8, maxDiameter: 2.2, minSpeed: 15, maxSpeed: 48,
        colors: ["#ffe298", "#cc8b34", "#f3ece1"], life: 0.24
      });
      bee.retreating = true;
      bee.vx = Math.cos(angle) * BEE_RETREAT_SPEED;
      bee.vy = Math.sin(angle) * BEE_RETREAT_SPEED;
      return t0 + (t1 - t0) * progress;
    }
    return null;
  }

  function updateBee({ entity, game, services }, dt) {
    let elapsed = 0;
    const target = entity.retreating ? null : services.getOpponent();
    while (entity.entityActive !== false) {
      const remaining = Math.min(dt - elapsed, entity.life - entity.age - elapsed);
      if (remaining <= EPSILON) return;
      const step = entity.retreating ? remaining : Math.min(remaining, 1 / 60);
      if (target && !entity.retreating) steerBee(entity, target, step);
      const motion = game.arena.advanceMotion(entity, step);
      const impactTime = entity.retreating ? null : stingOnPath(entity, services, motion.segments);
      if (impactTime !== null) {
        elapsed += impactTime;
        entity.life = entity.age + elapsed + BEE_RETREAT_LIFE;
      } else {
        entity.x = motion.x;
        entity.y = motion.y;
        entity.vx = motion.vx;
        entity.vy = motion.vy;
        elapsed += step;
      }
    }
  }

  function createBee(ball, target, arena) {
    const aim = Math.atan2(target.y - ball.y, target.x - ball.x);
    const side = Math.random() < 0.5 ? -1 : 1;
    const angle = aim + side * (0.7 + Math.random() * 0.9);
    const directionX = Math.cos(angle);
    const directionY = Math.sin(angle);
    return {
      kind: "hive-bee",
      attackTags: ["physical", "piercing"],
      ...arena.clampPoint(ball.x + directionX * ball.radius * 0.72,
        ball.y + directionY * ball.radius * 0.72, BEE_RADIUS),
      vx: directionX * BEE_SPEED,
      vy: directionY * BEE_SPEED,
      radius: BEE_RADIUS,
      life: BEE_CHASE_LIFE,
      damage: STING_DAMAGE,
      color: "#edb64a",
      update: updateBee,
      draw({ entity }, context) {
        context.save();
        context.globalAlpha *= Math.min(1, Math.max(0, (entity.life - entity.age) / 0.16));
        drawHiveV2Bee({
          x: entity.x, y: entity.y, angle: Math.atan2(entity.vy, entity.vx),
          age: entity.age, scale: 2.45
        }, context);
        context.restore();
      }
    };
  }

  const hiveDefinition = {
    id: "hive",
    name: "蜂巢",
    englishName: "Hive",
    color: "#f5ad32",
    description: "每3秒从本体放出一轮追踪蜂，首轮1只，此后每轮+1只。蜇中造成1伤并飞离，有概率留下蜂刺，每0.3秒追加1伤，共2次，蜂刺可叠加。",
    stats: { radius: 15, speed: 150, maxHp: 100 },
    rionCycleDuration: 5.8,
    createBehavior(services) {
      // Volley and launch spacing use the combatant's action clock.
      let volleyIn = VOLLEY_INTERVAL;
      let nextBeeIn = 0;
      let beesRemaining = 0;
      let volleySize = 0;
      return {
        update(_context, dt) {
          volleyIn -= dt;
          if (beesRemaining > 0) nextBeeIn -= dt;
        },
        getNextTransitionIn() {
          return Math.max(EPSILON, beesRemaining > 0 ? Math.min(volleyIn, nextBeeIn) : volleyIn);
        },
        afterUpdateStep({ ball, game }) {
          if (volleyIn <= EPSILON) {
            volleyIn = VOLLEY_INTERVAL;
            beesRemaining = ++volleySize;
            nextBeeIn = 0;
          }
          if (beesRemaining <= 0 || nextBeeIn > EPSILON) return;
          beesRemaining -= 1;
          nextBeeIn = Math.min(BEE_INTERVAL, VOLLEY_INTERVAL / volleySize);
          if (!services.getCapabilities(ball).canBodyAttack) return;
          const target = services.getOpponent();
          if (target) services.spawnProjectile(createBee(ball, target, game.arena));
        },
        drawBody: drawHiveBody
      };
    }
  };

  registerBall(hiveDefinition);
  return { hiveDefinition };
});
