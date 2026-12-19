(function initializeClockV2(root, factory) {
  const dependencies = typeof module === "object" && module.exports
    ? { ...require("../core/ball-registry.js"), ...require("./clock.js"), ...require("./king-visuals.js") }
    : root.BallBattle;
  const api = factory(dependencies);
  if (typeof module === "object" && module.exports) module.exports = api;
  root.BallBattle = Object.assign(root.BallBattle || {}, api);
})(globalThis, function createClockV2Plugin({ registerBall, clockDefinition, createKingSummonMist }) {
  const RULES = Object.freeze({ summonDelay: 2, minimumHp: 20, spawnDistance: 40 });
  const EPSILON = 1e-9;

  const clockV2Definition = {
    id: "clockV2", name: "时钟V2", englishName: "Clock V2",
    color: clockDefinition.color,
    description: "每1.5秒投掷时钟，1–12随机伤害，无追踪铭文弹 / 2秒后仅一次随机召唤未来自己，至少20血 / 本体血量低于分身时分身消失",
    stats: { ...clockDefinition.stats },
    createBehavior(services) {
      const attack = clockDefinition.createBehavior(services, { inscriptions: false });
      let elapsed = 0, attempted = false, rolledHp = null, retired = false;
      let future = null, parent = null;

      function dismissFuture() {
        if (future && future.active !== false && future.hp > 0) {
          services.spawnVisualEffect(createKingSummonMist(future.x, future.y));
          services.dismissSummon(future);
        }
      }
      function checkFuture() {
        if (!future || future.hp <= 0 || future.active === false) {
          return;
        }
        if (!parent || parent.hp <= 0 || parent.active === false || parent.hp < future.hp) dismissFuture();
      }
      function retire(context) {
        retired = true;
        attack.onBorrowEnd(context);
        dismissFuture();
      }
      function summon(context) {
        attempted = true; // A failed roll consumes the only opportunity too.
        const { ball, game } = context;
        rolledHp = Math.floor(Math.random() * (Math.floor(ball.hp) + 1));
        if (rolledHp < RULES.minimumHp) return;
        const angle = Math.random() * Math.PI * 2;
        const point = game.arena.clampPoint(ball.x + Math.cos(angle) * RULES.spawnDistance,
          ball.y + Math.sin(angle) * RULES.spawnDistance, ball.radius);
        parent = ball;
        const origin = ball;
        future = services.spawnSummon({
          ...clockV2Definition, id: "clockV2-future", name: "未来的时钟V2", englishName: "Future Clock V2",
          stats: { ...clockV2Definition.stats, maxHp: rolledHp },
          createBehavior(childServices) {
            return {
              ...clockV2Definition.createBehavior(childServices),
              onSpawn({ ball: child }) {
                // A status keeps the relation on the actual body through sealing
                // or borrowing, independent of whether its attack kit can run.
                childServices.applyEffect(child, {
                  id: "clock-v2-future-link", duration: Number.MAX_SAFE_INTEGER,
                  update({ ball: linked, services: linkServices }) {
                    if (origin.hp > 0 && origin.active !== false && origin.hp >= linked.hp) return;
                    linkServices.spawnVisualEffect(createKingSummonMist(linked.x, linked.y));
                    linkServices.dismissSummon(linked);
                  }
                });
              }
            };
          }
        }, { ...point, vx: Math.cos(angle) * clockV2Definition.stats.speed,
          vy: Math.sin(angle) * clockV2Definition.stats.speed });
        if (!future) return;
        services.spawnVisualEffect(createKingSummonMist(future.x, future.y));
      }
      return {
        update(context, dt) {
          checkFuture();
          if (retired) return;
          attack.update(context, dt);
          if (!attempted) elapsed = Math.min(RULES.summonDelay, elapsed + dt);
        },
        afterUpdateStep(context) {
          checkFuture();
          if (retired) return;
          attack.afterUpdateStep(context);
          if (!attempted && elapsed + EPSILON >= RULES.summonDelay) summon(context);
        },
        updateWhilePaused: checkFuture,
        afterUpdateStepWhilePaused: checkFuture,
        onDamageObserved: checkFuture,
        getNextTransitionIn() {
          if (retired) return undefined;
          const attackIn = attack.getNextTransitionIn();
          const summonIn = attempted ? undefined : Math.max(EPSILON, RULES.summonDelay - elapsed);
          if (attackIn === undefined) return summonIn;
          return summonIn === undefined ? attackIn : Math.min(attackIn, summonIn);
        },
        getClockState: attack.getClockState,
        getClockV2State() {
          return { elapsed, attempted, rolledHp, futureInstanceId: future && future.instanceId };
        },
        onDeath: retire, onBorrowEnd: retire, onBattleEnd: retire, onBattleDispose: retire
      };
    }
  };
  registerBall(clockV2Definition);
  return { clockV2Definition, CLOCK_V2_RULES: RULES };
});
