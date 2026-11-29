(function initializeRocket(root, factory) {
  const dependencies = typeof module === "object" && module.exports
    ? {
      ...require("../core/ball-registry.js"),
      ...require("../core/contact-model.js"),
      ...require("../core/knockback.js")
    }
    : root.BallBattle;
  const api = factory(dependencies);

  if (typeof module === "object" && module.exports) module.exports = api;
  root.BallBattle = Object.assign(root.BallBattle || {}, api);
})(globalThis, function createRocketPlugin(dependencies) {
  "use strict";

  const { registerBall, firstSegmentCircleContact, createKnockbackEffect } = dependencies;
  const INITIAL_DELAY = 1.7;
  const RECOVERY_DURATION = 1.5;
  const CHARGE_DURATION = 0.7;
  const DASH_SPEED = 450;
  const RAM_DAMAGE = 25;
  const FRAGMENT_COUNT = 22;
  const FRAGMENT_SPEED = 1650;
  const FRAGMENT_DRAG = 11;
  const FRAGMENT_RADIUS = 2.5;
  const FRAGMENT_LIFE = 0.9;
  const FRAGMENT_SPREAD = Math.PI * 1.2;
  const PROTECTION = Object.freeze({ cancelAttack: true, blockEffects: true });
  const EXHAUST_INTERVAL = 0.035;
  const EPSILON = 1e-8;

  function drawRocketHardware(context, ball, angle, thrust, time) {
    context.save();
    context.translate(ball.x, ball.y);
    context.rotate(angle);
    context.scale(ball.radius / 15, ball.radius / 15);

    context.fillStyle = "#e8eaed";
    context.strokeStyle = "#4c4d52";
    context.lineWidth = 1;
    context.beginPath();
    context.moveTo(11, -7);
    context.lineTo(27, 0);
    context.lineTo(11, 7);
    context.closePath();
    context.fill();
    context.stroke();
    context.fillStyle = "#969ba3";
    context.beginPath();
    context.moveTo(11, 0);
    context.lineTo(26, 0);
    context.lineTo(11, 6);
    context.fill();

    for (const y of [-5, 5]) {
      if (thrust) {
        const length = 31 + 3 * Math.sin(time * 91 + y);
        const flame = context.createLinearGradient(-23, 0, -23 - length, 0);
        flame.addColorStop(0, "#fff4c1");
        flame.addColorStop(0.28, "#ffba61");
        flame.addColorStop(0.75, "#f17926");
        flame.addColorStop(1, "rgba(235, 76, 22, 0)");
        context.fillStyle = flame;
        context.beginPath();
        context.moveTo(-23, y - 5);
        context.quadraticCurveTo(-39, y - 4, -23 - length, y);
        context.quadraticCurveTo(-39, y + 4, -23, y + 5);
        context.fill();
        context.fillStyle = "#ffe7a4";
        context.beginPath();
        context.moveTo(-24, y - 2);
        context.quadraticCurveTo(-38, y - 2, -46, y);
        context.quadraticCurveTo(-36, y + 2, -24, y + 2);
        context.fill();
      }
      context.fillStyle = "#2b2e34";
      context.strokeStyle = "#a2a6ac";
      context.fillRect(-25, y - 4.5, 16, 9);
      context.strokeRect(-25, y - 4.5, 16, 9);
      context.fillStyle = "#626872";
      context.fillRect(-21, y - 3.5, 11, 2);
      context.fillStyle = "#c4c8ce";
      context.fillRect(-25, y - 4, 2, 8);
    }
    context.restore();
  }

  function createFragment(x, y, angle, speed) {
    return {
      kind: "rocket-fragment",
      x, y, angle,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      radius: FRAGMENT_RADIUS,
      life: FRAGMENT_LIFE,
      damage: 1,
      color: "#9a999c",
      update({ entity, game, services }, dt) {
        const decay = Math.exp(-FRAGMENT_DRAG * dt);
        const travel = (1 - decay) / FRAGMENT_DRAG;
        const endX = entity.x + entity.vx * travel;
        const endY = entity.y + entity.vy * travel;
        const wall = game.arena.traceSegment(entity.x, entity.y, endX, endY, entity.radius);
        const x = wall ? wall.x : endX;
        const y = wall ? wall.y : endY;
        const target = services.getFirstEnemyHit(entity.x, entity.y, x, y, entity.radius);
        if (target) {
          const progress = firstSegmentCircleContact(
            entity.x, entity.y, x, y, target.x, target.y, target.radius + entity.radius
          );
          entity.x += (x - entity.x) * progress;
          entity.y += (y - entity.y) * progress;
          services.notifyEntityContact(target, entity, { overlapping: true });
          if (entity.entityActive !== false) services.dealDamage(target, entity.damage);
          entity.entityActive = false;
        } else {
          entity.x = x;
          entity.y = y;
          entity.vx *= decay;
          entity.vy *= decay;
          if (wall) entity.entityActive = false;
        }
      },
      draw({ entity }, context) {
        context.save();
        context.translate(entity.x, entity.y);
        context.rotate(entity.angle + 7 * entity.age);
        context.globalAlpha *= Math.min(1, 2 * (1 - entity.age / entity.life));
        context.fillStyle = entity.color;
        context.strokeStyle = "#e0e0e1";
        context.lineWidth = 0.6;
        context.beginPath();
        context.moveTo(-2.5, -1.4);
        context.lineTo(0.2, -2.5);
        context.lineTo(3, -0.7);
        context.lineTo(1.4, 2.3);
        context.lineTo(-2, 1.7);
        context.closePath();
        context.fill();
        context.stroke();
        context.restore();
      }
    };
  }

  function burstSmoke(services, x, y) {
    services.spawnParticleBurst({
      kind: "rocket-explosion",
      x, y, count: 76,
      colors: ["#f7f6f3", "#d4d3d3", "#a09da0", "#727276"],
      minDiameter: 3, maxDiameter: 14,
      initialRadius: 14, minSpeed: 31, maxSpeed: 152, drag: 2.7, life: 0.76,
      properties: {
        sizeScale: { overLife: [{ at: 0, value: 0.65 }, { at: 0.35, value: 1.2 }, { at: 1, value: 0.8 }] }
      }
    });
    services.playSound("ability", { cue: "explosion" });
  }

  const rocketDefinition = {
    id: "rocket",
    name: "火箭",
    englishName: "Rocket",
    color: "#d9272b",
    description: "锁定方向，原地颤抖蓄力后直线冲刺，期间无敌免控。撞敌造成25伤害并击退，撞墙散射每枚1伤害的碎片。",
    stats: { radius: 15, speed: 150, maxHp: 100 },
    rionCycleDuration: 3.5,
    createBehavior(services) {
      let phase = "ready";
      // Recharge and wind-up run on the action clock.
      let remaining = INITIAL_DELAY;
      let angle = 0;
      let motion = null;
      let impact = null;
      let exhaustIn = 0;

      function reset() {
        phase = "ready";
        remaining = RECOVERY_DURATION;
        motion = null;
        impact = null;
      }

      function aim(ball, target) {
        angle = Math.atan2(target.y - ball.y, target.x - ball.x);
      }

      function planDash(ball, arena, dt) {
        const directionX = Math.cos(angle);
        const directionY = Math.sin(angle);
        const endX = ball.x + directionX * DASH_SPEED * dt;
        const endY = ball.y + directionY * DASH_SPEED * dt;
        const wall = arena.traceSegment(ball.x, ball.y, endX, endY, ball.radius);
        let x = wall ? wall.x : endX;
        let y = wall ? wall.y : endY;
        const target = services.getFirstEnemyHit(ball.x, ball.y, x, y, ball.radius);
        const speed = ball.speed * ball.speedMultiplier;
        motion = { x, y, vx: directionX * speed, vy: directionY * speed };
        if (target) {
          const progress = firstSegmentCircleContact(ball.x, ball.y, x, y, target.x, target.y,
            ball.radius + target.radius);
          x = ball.x + (x - ball.x) * progress;
          y = ball.y + (y - ball.y) * progress;
          motion.x = x;
          motion.y = y;
          const hitAngle = Math.atan2(target.y - y, target.x - x);
          impact = { target, directionX: Math.cos(hitAngle), directionY: Math.sin(hitAngle) };
        } else if (wall) {
          const alongNormal = directionX * wall.normalX + directionY * wall.normalY;
          motion.vx -= 2 * alongNormal * wall.normalX * speed;
          motion.vy -= 2 * alongNormal * wall.normalY * speed;
          impact = { wall };
        }
      }

      function resolveImpact(ball, { target, wall, directionX, directionY }) {
        if (target) {
          if (services.dealDamage(target, RAM_DAMAGE, ball)) {
            services.applyEffect(target, createKnockbackEffect({
              id: `rocket-ram-knockback-${ball.instanceId}`,
              duration: 0.18, speed: 650,
              directionX, directionY
            }), ball);
          }
        } else {
          const { normalX, normalY } = wall;
          const normalAngle = Math.atan2(normalY, normalX);
          for (let index = 0; index < FRAGMENT_COUNT; index += 1) {
            const offset = (index + Math.random()) / FRAGMENT_COUNT - 0.5;
            const speed = FRAGMENT_SPEED * (0.68 + 0.44 * Math.random());
            services.spawnProjectile(createFragment(
              ball.x, ball.y, normalAngle + FRAGMENT_SPREAD * offset, speed
            ));
          }
        }
        burstSmoke(services, ball.x, ball.y);
        reset();
      }

      return {
        onSpawn({ ball }) {
          const target = services.getOpponent();
          if (target) aim(ball, target);
        },
        getNextTransitionIn() {
          if (phase === "dash") return 1 / 60;
          return remaining > EPSILON ? remaining : undefined;
        },
        update({ ball, game }, dt) {
          motion = null;
          impact = null;
          if (phase === "ready") return;
          const capabilities = services.getCapabilities(ball);
          if (!capabilities.canBodyAttack || services.isMovementLocked(ball)) {
            reset();
          } else if (phase === "charge") {
            motion = { x: ball.x, y: ball.y, vx: ball.storedVx, vy: ball.storedVy };
          } else {
            planDash(ball, game.arena, dt);
          }
        },
        getPrescribedMotion() { return motion; },
        afterUpdateStep({ ball }, dt) {
          if (phase === "dash") {
            if (impact && Math.hypot(ball.x - motion.x, ball.y - motion.y) < EPSILON) {
              resolveImpact(ball, impact);
            } else if (motion) {
              exhaustIn -= dt;
              if (exhaustIn > EPSILON) return;
              exhaustIn = EXHAUST_INTERVAL;
              services.spawnParticleBurst({
                kind: "rocket-exhaust",
                x: ball.x - Math.cos(angle) * ball.radius * 2.5,
                y: ball.y - Math.sin(angle) * ball.radius * 2.5,
                directionAngle: angle + Math.PI, directionSpread: 0.65,
                count: 6, minDiameter: 0.8, maxDiameter: 3,
                minSpeed: 20, maxSpeed: 72, life: 0.32,
                colors: ["#fff0bc", "#ff9c55", "#b8aaa4"]
              });
            }
            return;
          }
          remaining = Math.max(0, remaining - dt);
          if (phase === "charge") {
            if (remaining <= EPSILON) {
              phase = "dash";
              exhaustIn = 0;
              services.playSound("ability", { cue: "wind", intensity: 0.9 });
            }
            return;
          }
          const target = services.getOpponent();
          if (target) aim(ball, target);
          if (target && remaining <= EPSILON && !services.isMovementLocked(ball) &&
              services.getCapabilities(ball).canBodyAttack) {
            phase = "charge";
            remaining = CHARGE_DURATION;
          }
        },
        updateWhilePaused() { if (phase !== "ready") reset(); },
        getCapabilityOverrides() {
          return phase === "ready" ? null : { canBeSlowed: false };
        },
        getInvulnerability() {
          return phase === "ready" ? null : PROTECTION;
        },
        onAttackTransfer() {
          motion = null;
          impact = null;
        },
        onAbilitySealed: reset,
        onBattleEnd: reset,
        onBattleDispose: reset,
        onDeath: reset,
        onBorrowEnd: reset,
        drawBefore({ ball, game }, context) {
          if (phase === "charge") {
            const frame = Math.floor(game.time * 52) % 4;
            context.translate(frame < 2 ? 1.7 : -1.7, frame % 2 ? 1.2 : -1.2);
          }
          drawRocketHardware(context, ball, angle, phase !== "ready", game.time);
        }
      };
    }
  };

  registerBall(rocketDefinition);
  return { rocketDefinition };
});
