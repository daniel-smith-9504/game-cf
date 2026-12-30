(function initializeJavelin(root, factory) {
  const dependencies = typeof module === "object" && module.exports
    ? { ...require("../core/ball-registry.js"), ...require("../core/arena-geometry.js") }
    : root.BallBattle;
  const api = factory(dependencies);

  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }

  root.BallBattle = Object.assign(root.BallBattle || {}, api);
})(globalThis, function createJavelinPlugin({ registerBall, resolveArenaGeometry }) {
  const JAVELIN_LENGTH = 45;
  const JAVELIN_RADIUS = 2;
  const JAVELIN_THROW_SPEED = 1200;
  const JAVELIN_THROW_COOLDOWN = 5;
  const JAVELIN_BLEED_INTERVAL = 0.3;
  const JAVELIN_BLEED_DAMAGE = 1;
  const JAVELIN_IMPALE_OFFSET = 20;
  const JAVELIN_HAND_OFFSET = 13;
  const JAVELIN_GRAB_MARGIN = 2;
  const JAVELIN_HEAD_LENGTH = 7;
  const JAVELIN_HEAD_HALF_WIDTH = 2.6;
  const JAVELIN_SHAFT_WIDTH = 2.2;
  const JAVELIN_DRIP_INTERVAL = 0.12;
  const IMPALE_DURATION = 3600;
  const PERMANENT_LIFE = Number.MAX_SAFE_INTEGER;
  const EPSILON = 1e-9;
  const TWO_PI = Math.PI * 2;
  const JAVELIN_RED = "#e63946";
  const JAVELIN_WHITE = "#f8f9fa";
  const JAVELIN_OUTLINE = "#7a1f2b";
  const BLOOD_COLORS = ["#c81e1e", "#8f1414", "#e5383b"];

  function normalize(x, y, fallbackX = 1, fallbackY = 0) {
    let length = Math.hypot(x, y);
    if (length <= EPSILON) {
      x = fallbackX;
      y = fallbackY;
      length = Math.hypot(x, y) || 1;
    }
    return { x: x / length, y: y / length };
  }

  // 枪尖在 (tipX, tipY)，枪身沿 -dir 展开整根 45 单位。手持/飞行/钉墙共用。
  function drawJavelin(canvasContext, tipX, tipY, dirX, dirY) {
    const tailX = tipX - dirX * JAVELIN_LENGTH;
    const tailY = tipY - dirY * JAVELIN_LENGTH;
    const shaftEndX = tipX - dirX * JAVELIN_HEAD_LENGTH;
    const shaftEndY = tipY - dirY * JAVELIN_HEAD_LENGTH;
    const normalX = -dirY;
    const normalY = dirX;
    canvasContext.save();
    canvasContext.lineCap = "butt";
    canvasContext.strokeStyle = JAVELIN_OUTLINE;
    canvasContext.lineWidth = JAVELIN_SHAFT_WIDTH + 1;
    canvasContext.beginPath();
    canvasContext.moveTo(tailX, tailY);
    canvasContext.lineTo(shaftEndX, shaftEndY);
    canvasContext.stroke();
    const bands = 8;
    const bandLength = (JAVELIN_LENGTH - JAVELIN_HEAD_LENGTH) / bands;
    canvasContext.lineWidth = JAVELIN_SHAFT_WIDTH;
    for (let index = 0; index < bands; index += 1) {
      canvasContext.strokeStyle = index % 2 === 0 ? JAVELIN_WHITE : JAVELIN_RED;
      canvasContext.beginPath();
      canvasContext.moveTo(
        tailX + dirX * bandLength * index,
        tailY + dirY * bandLength * index
      );
      canvasContext.lineTo(
        tailX + dirX * bandLength * (index + 1),
        tailY + dirY * bandLength * (index + 1)
      );
      canvasContext.stroke();
    }
    canvasContext.fillStyle = JAVELIN_RED;
    canvasContext.strokeStyle = JAVELIN_OUTLINE;
    canvasContext.lineWidth = 0.8;
    canvasContext.beginPath();
    canvasContext.moveTo(tipX, tipY);
    canvasContext.lineTo(
      shaftEndX + normalX * JAVELIN_HEAD_HALF_WIDTH,
      shaftEndY + normalY * JAVELIN_HEAD_HALF_WIDTH
    );
    canvasContext.lineTo(
      shaftEndX - normalX * JAVELIN_HEAD_HALF_WIDTH,
      shaftEndY - normalY * JAVELIN_HEAD_HALF_WIDTH
    );
    canvasContext.closePath();
    canvasContext.fill();
    canvasContext.stroke();
    canvasContext.restore();
  }

  function drawStripedBody(ball, canvasContext) {
    const { x, y, radius } = ball;
    canvasContext.save();
    canvasContext.beginPath();
    canvasContext.arc(x, y, radius, 0, TWO_PI);
    canvasContext.clip();
    canvasContext.fillStyle = JAVELIN_WHITE;
    canvasContext.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    canvasContext.fillStyle = JAVELIN_RED;
    const bandHeight = radius * 2 / 6;
    for (let index = 0; index < 6; index += 2) {
      canvasContext.fillRect(
        x - radius,
        y - radius + index * bandHeight,
        radius * 2,
        bandHeight
      );
    }
    canvasContext.restore();
    canvasContext.save();
    canvasContext.strokeStyle = JAVELIN_OUTLINE;
    canvasContext.lineWidth = 1;
    canvasContext.beginPath();
    canvasContext.arc(x, y, radius, 0, TWO_PI);
    canvasContext.stroke();
    canvasContext.restore();
    return true;
  }

  function bloodBurst(x, y, count, spurt) {
    return {
      x,
      y,
      count,
      colors: BLOOD_COLORS,
      minDiameter: 1,
      maxDiameter: spurt ? 2.8 : 2,
      minSpeed: spurt ? 18 : 6,
      maxSpeed: spurt ? 62 : 22,
      directionAngle: Math.PI / 2,
      directionSpread: Math.PI * 0.9,
      gravityY: 150,
      drag: 1.4,
      life: spurt ? 0.6 : 0.5,
      initialRadius: 3
    };
  }

  const javelinDefinition = {
    id: "javelin",
    name: "标枪",
    englishName: "Javelin",
    color: JAVELIN_RED,
    description: "红白横条纹 / 标枪贯穿敌人钉入板边 / 流血直到拔出",
    stats: {
      radius: 15,
      speed: 150,
      maxHp: 100
    },
    rionCycleDuration: 8,
    createBehavior(services) {
      let ownerBall = null;
      let phase = "held";
      let readyAt = 0;
      let heldEntity = null;
      let javelinEntity = null;
      let impaledTarget = null;
      let impaleEffectId = null;
      let throwCount = 0;
      let impaleCount = 0;
      let retrieveCount = 0;

      function aimDirection(ball) {
        const target = services.getOpponent();
        if (target && target.hp > 0) {
          const deltaX = target.x - ball.x;
          const deltaY = target.y - ball.y;
          if (Math.hypot(deltaX, deltaY) > EPSILON) return normalize(deltaX, deltaY);
        }
        return normalize(ball.storedVx || ball.vx, ball.storedVy || ball.vy);
      }

      // 右手位：瞄准方向的右侧垂挂点，贴在本体边缘。
      function handPoint(ball, dir) {
        return {
          x: ball.x + dir.y * JAVELIN_HAND_OFFSET,
          y: ball.y - dir.x * JAVELIN_HAND_OFFSET
        };
      }

      function ensureHeldEntity(ball) {
        if (heldEntity && heldEntity.entityActive !== false) return heldEntity;
        const dir = aimDirection(ball);
        const grip = handPoint(ball, dir);
        heldEntity = services.spawnCombatEntity({
          kind: "javelin-held",
          combatKind: "zone",
          life: PERMANENT_LIFE,
          lifecycle: "owner-bound",
          attachedToOwner: true,
          drawLayer: "background",
          radius: JAVELIN_RADIUS,
          x: grip.x + dir.x * JAVELIN_LENGTH * 0.5,
          y: grip.y + dir.y * JAVELIN_LENGTH * 0.5,
          dirX: dir.x,
          dirY: dir.y,
          update({ entity }) {
            if (!ownerBall || ownerBall.hp <= 0 || phase !== "held") {
              entity.entityActive = false;
              return;
            }
            const aim = aimDirection(ownerBall);
            const hand = handPoint(ownerBall, aim);
            entity.dirX = aim.x;
            entity.dirY = aim.y;
            entity.x = hand.x + aim.x * JAVELIN_LENGTH * 0.5;
            entity.y = hand.y + aim.y * JAVELIN_LENGTH * 0.5;
          },
          draw({ entity }, canvasContext) {
            drawJavelin(canvasContext, entity.x, entity.y, entity.dirX, entity.dirY);
          }
        });
        return heldEntity;
      }

      function createImpaleEffect(dirX, dirY, now) {
        return {
          id: impaleEffectId,
          duration: IMPALE_DURATION,
          // 只锁移动：不暂停行为、不封印攻击，也没有眩晕标记。
          locksMovement: true,
          woundDirX: dirX,
          woundDirY: dirY,
          nextTickAt: now + JAVELIN_BLEED_INTERVAL,
          nextDripAt: now + JAVELIN_DRIP_INTERVAL,
          onApply({ ball }) {
            ball.vx = 0;
            ball.vy = 0;
          },
          update({ ball, effect, game, services: effectServices }) {
            ball.vx = 0;
            ball.vy = 0;
            while (ball.hp > 0 && game.time >= effect.nextTickAt) {
              effectServices.dealDamage(ball, JAVELIN_BLEED_DAMAGE);
              effectServices.spawnParticleBurst(bloodBurst(
                ball.x + effect.woundDirX * 10,
                ball.y + effect.woundDirY * 10,
                6,
                true
              ));
              effect.nextTickAt += JAVELIN_BLEED_INTERVAL;
            }
            while (ball.hp > 0 && game.time >= effect.nextDripAt) {
              effectServices.spawnParticleBurst(bloodBurst(
                ball.x + effect.woundDirX * 8,
                ball.y + effect.woundDirY * 8,
                2,
                false
              ));
              effect.nextDripAt += JAVELIN_DRIP_INTERVAL;
            }
          }
        };
      }

      function tryImpale(entity, target, entityServices, game) {
        if (target.positionLocked) return;
        for (const effectId of target.effects.keys()) {
          if (effectId.startsWith("javelin-impale")) return;
        }
        impaleEffectId = `javelin-impale-${ownerBall.instanceId}`;
        const applied = entityServices.applyEffect(
          target,
          createImpaleEffect(entity.dirX, entity.dirY, game.time)
        );
        // 免疫移动锁的目标不能被钉住：立即撤销，标枪继续飞。
        if (!applied || entityServices.getCapabilities(target).canMove !== false) {
          if (applied) entityServices.clearEffect(target, impaleEffectId);
          impaleEffectId = null;
          return;
        }
        impaledTarget = target;
        impaleCount += 1;
        phase = "carrying";
        entityServices.playSound("ability", { cue: "slash", intensity: 0.9 });
        entityServices.spawnParticleBurst(bloodBurst(target.x, target.y, 8, true));
      }

      function syncImpaledTarget(entity, arena, entityServices) {
        if (!impaledTarget) return;
        const target = impaledTarget;
        if (
          target.hp <= 0 || target.active === false ||
          services.getBall(target.instanceId) !== target
        ) {
          entityServices.clearEffect(target, impaleEffectId);
          impaledTarget = null;
          impaleEffectId = null;
          if (phase === "carrying") phase = "flying";
          return;
        }
        const point = arena.clampPoint(
          entity.x - entity.dirX * JAVELIN_IMPALE_OFFSET,
          entity.y - entity.dirY * JAVELIN_IMPALE_OFFSET,
          target.radius
        );
        target.x = point.x;
        target.y = point.y;
        target.prevX = point.x;
        target.prevY = point.y;
        target.vx = 0;
        target.vy = 0;
      }

      function tryRetrieve(entity, entityServices) {
        const owner = ownerBall;
        if (!owner || owner.hp <= 0 || owner.active === false) return;
        const reach = owner.radius + JAVELIN_GRAB_MARGIN;
        const tailX = entity.x - entity.dirX * JAVELIN_LENGTH;
        const tailY = entity.y - entity.dirY * JAVELIN_LENGTH;
        if (
          Math.hypot(owner.x - entity.x, owner.y - entity.y) > reach &&
          Math.hypot(owner.x - tailX, owner.y - tailY) > reach
        ) return;
        if (impaledTarget) {
          entityServices.clearEffect(impaledTarget, impaleEffectId);
          impaledTarget = null;
          impaleEffectId = null;
        }
        entity.entityActive = false;
        javelinEntity = null;
        phase = "returning";
        retrieveCount += 1;
        entityServices.playSound("ability", { cue: "throw", intensity: 0.6 });
      }

      function updateJavelin({ entity, game, services: entityServices }, dt) {
        const arena = resolveArenaGeometry(game);
        if (phase === "flying" || phase === "carrying") {
          const travel = JAVELIN_THROW_SPEED * Math.max(0, dt);
          let endX = entity.x + entity.dirX * travel;
          let endY = entity.y + entity.dirY * travel;
          const wallHit = arena.traceSegment(entity.x, entity.y, endX, endY, JAVELIN_RADIUS);
          if (wallHit) {
            endX = wallHit.x;
            endY = wallHit.y;
          }
          if (!impaledTarget) {
            const target = entityServices.getFirstEnemyHit(
              entity.x, entity.y, endX, endY, JAVELIN_RADIUS
            );
            if (target) tryImpale(entity, target, entityServices, game);
          }
          entity.x = endX;
          entity.y = endY;
          syncImpaledTarget(entity, arena, entityServices);
          if (wallHit) {
            phase = "stuck";
            entityServices.playSound("ability", { cue: "land", intensity: 0.8 });
          }
          return;
        }
        if (phase === "stuck") {
          syncImpaledTarget(entity, arena, entityServices);
          tryRetrieve(entity, entityServices);
        }
      }

      function throwJavelin(context) {
        const ball = context.ball;
        const target = services.getOpponent();
        if (!target || target.hp <= 0) return false;
        const aim = aimDirection(ball);
        const grip = handPoint(ball, aim);
        // 从右手位出发指向目标，而不是与瞄准线平行偏移，否则正前方也会投空。
        const dir = normalize(target.x - grip.x, target.y - grip.y, aim.x, aim.y);
        if (heldEntity) {
          heldEntity.entityActive = false;
          heldEntity = null;
        }
        // A persistent, retrievable weapon, not a disposable/interceptable
        // bullet. Keep projectile damage attribution without isProjectile.
        javelinEntity = services.spawnCombatEntity({
          kind: "javelin",
          combatKind: "projectile",
          life: PERMANENT_LIFE,
          drawLayer: "background",
          radius: JAVELIN_RADIUS,
          color: JAVELIN_RED,
          x: grip.x,
          y: grip.y,
          vx: dir.x * JAVELIN_THROW_SPEED,
          vy: dir.y * JAVELIN_THROW_SPEED,
          dirX: dir.x,
          dirY: dir.y,
          update: updateJavelin,
          draw({ entity }, canvasContext) {
            drawJavelin(canvasContext, entity.x, entity.y, entity.dirX, entity.dirY);
          }
        });
        phase = "flying";
        impaledTarget = null;
        impaleEffectId = null;
        throwCount += 1;
        return true;
      }

      function releaseEverything() {
        if (impaledTarget && impaleEffectId) {
          services.clearEffect(impaledTarget, impaleEffectId);
        }
        impaledTarget = null;
        impaleEffectId = null;
        if (javelinEntity) javelinEntity.entityActive = false;
        if (heldEntity) heldEntity.entityActive = false;
        javelinEntity = null;
        heldEntity = null;
        phase = "held";
        readyAt = 0;
      }

      function reenterHeld() {
        phase = "held";
        readyAt = services.getAttackTime() + JAVELIN_THROW_COOLDOWN;
      }

      return {
        onSpawn(context) {
          ownerBall = context.ball;
          ensureHeldEntity(context.ball);
        },
        update(context) {
          ownerBall = context.ball;
          if (phase === "returning") reenterHeld();
          if (phase === "held") {
            ensureHeldEntity(context.ball);
            if (services.getAttackTime() + EPSILON >= readyAt) throwJavelin(context);
          }
        },
        updateWhilePaused(context) {
          ownerBall = context.ball;
          if (phase === "returning") reenterHeld();
          if (phase === "held") ensureHeldEntity(context.ball);
        },
        getNextTransitionIn() {
          if (phase !== "held") return undefined;
          const remaining = readyAt - services.getAttackTime();
          return remaining > EPSILON ? remaining : undefined;
        },
        onAttackTransfer(context) {
          ownerBall = context.ball;
          if (heldEntity && heldEntity.entityActive !== false && phase === "held") {
            const dir = aimDirection(context.ball);
            const grip = handPoint(context.ball, dir);
            heldEntity.dirX = dir.x;
            heldEntity.dirY = dir.y;
            heldEntity.x = grip.x + dir.x * JAVELIN_LENGTH * 0.5;
            heldEntity.y = grip.y + dir.y * JAVELIN_LENGTH * 0.5;
          }
        },
        onBorrowEnd() {
          releaseEverything();
        },
        onBattleDispose() {
          releaseEverything();
        },
        drawBody(context, canvasContext) {
          return drawStripedBody(context.ball, canvasContext);
        },
        getJavelinState() {
          return {
            phase,
            throwCount,
            impaleCount,
            retrieveCount,
            cooldownRemaining: Math.max(0, readyAt - services.getAttackTime()),
            impaledTarget,
            impaleEffectId,
            javelin: javelinEntity && javelinEntity.entityActive !== false
              ? {
                x: javelinEntity.x,
                y: javelinEntity.y,
                dirX: javelinEntity.dirX,
                dirY: javelinEntity.dirY
              }
              : null
          };
        }
      };
    }
  };

  registerBall(javelinDefinition);
  return {
    javelinDefinition,
    drawJavelin,
    JAVELIN_LENGTH,
    JAVELIN_RADIUS,
    JAVELIN_THROW_SPEED,
    JAVELIN_THROW_COOLDOWN,
    JAVELIN_BLEED_INTERVAL,
    JAVELIN_BLEED_DAMAGE,
    JAVELIN_IMPALE_OFFSET,
    JAVELIN_HAND_OFFSET,
    JAVELIN_GRAB_MARGIN
  };
});
