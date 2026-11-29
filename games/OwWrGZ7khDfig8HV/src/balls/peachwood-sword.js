(function(root, factory) {
  const deps = typeof module === "object" && module.exports
    ? { ...require("../core/ball-registry.js"), ...require("../core/arena-geometry.js"), ...require("./taoist-visuals.js"), ...require("./thunder-visuals.js") }
    : root.BallBattle;
  const api = factory(deps);
  if (typeof module === "object" && module.exports) module.exports = api;
  root.BallBattle = Object.assign(root.BallBattle || {}, api);
})(globalThis, function(dependencies) {
  "use strict";
  const { registerBall, resolveArenaGeometry, drawPeachSword, drawDaoHat, spawnThunderStormVisual, thunderDescendingFlash } = dependencies;
  const TAU = Math.PI * 2;
  const RULES = Object.freeze({ interval: 3, orbitDuration: 2, tick: .2, orbitRadius: 40,
    turnsPerSecond: 1.5, waveRadius: 20, damage: 3, releaseSpeed: 120, swordLength: 25 });
  const EPS = 1e-8;
  const PEACHWOOD_PALETTE = Object.freeze({
    glow: "rgba(255,194,43,.12)", ring: "#ffe08a", strand: "rgba(255,225,154,.65)", flash: "#fff1b0",
    colors: ["#fff9de", "#ffe8a5", "#eebb42", "#d18c26"], sparks: ["#fff7d7", "#ffdc81"]
  });
  function orbit(owner, angle) { return { x: owner.x + Math.cos(angle) * RULES.orbitRadius, y: owner.y + Math.sin(angle) * RULES.orbitRadius }; }
  function createPeachWave(owner, index) {
    const initialAngle = index * Math.PI / 2;
    return { kind: "peachwood-thunder-wave", combatKind: "zone", life: 86400,
      ...orbit(owner, initialAngle), radius: RULES.waveRadius, elapsed: 0, nextTick: 0, index, initialAngle,
      released: false, releaseX: 0, releaseY: 0, vx: 0, vy: 0,
      update({ entity, game, services }, dt) {
        if (entity.entityActive === false) return;
        const arena = resolveArenaGeometry(game);
        // EntitySystem needs a finite lifetime. This geometric upper bound exceeds
        // every possible in-arena straight path, including the next out-of-bounds tick.
        entity.life = RULES.orbitDuration + Math.hypot(arena.width, arena.height) / RULES.releaseSpeed + RULES.tick * 2;
        const before = entity.elapsed, end = Math.min(entity.life, before + dt), source = entity.owner;
        // Sample the caster's motion at each event, rather than stacking missed ticks at the last point.
        const ownerAt = t => {
          const u = dt > 0 ? Math.max(0, Math.min(1, (t - before) / dt)) : 1;
          const px = source.prevX == null ? source.x : source.prevX;
          const py = source.prevY == null ? source.y : source.prevY;
          return { x: px + (source.x - px) * u, y: py + (source.y - py) * u };
        };
        if (!entity.released && end + EPS >= RULES.orbitDuration) {
          const angle = initialAngle + RULES.orbitDuration * TAU * RULES.turnsPerSecond;
          const p = orbit(ownerAt(RULES.orbitDuration), angle);
          entity.releaseX = p.x; entity.releaseY = p.y;
          entity.vx = -Math.sin(angle) * RULES.releaseSpeed; entity.vy = Math.cos(angle) * RULES.releaseSpeed;
          entity.released = true;
        }
        const position = t => t < RULES.orbitDuration ? orbit(ownerAt(t), initialAngle + t * TAU * RULES.turnsPerSecond)
          : { x: entity.releaseX + entity.vx * (t - RULES.orbitDuration), y: entity.releaseY + entity.vy * (t - RULES.orbitDuration) };
        while (entity.nextTick <= end + EPS) {
          const t = entity.nextTick, p = position(t);
          entity.nextTick += RULES.tick;
          // Test the strike center, not the storm's radius: an edge strike remains
          // valid even when part of its light spills beyond the arena.
          if (!arena.contains(p.x, p.y)) {
            if (t >= RULES.orbitDuration - EPS) {
              entity.elapsed = t; Object.assign(entity, p); entity.entityActive = false; return;
            }
            continue;
          }
          services.createVisualEffect(thunderDescendingFlash, { ...p, palette: PEACHWOOD_PALETTE });
          spawnThunderStormVisual(services, p.x, p.y, RULES.waveRadius, PEACHWOOD_PALETTE);
          services.shakeArena({ intensity: 4 });
          services.playSound("ability", { cue: "taoist-thunder", intensity: .65 });
          services.forEachEnemy(target => {
            const u = dt > 0 ? Math.max(0, Math.min(1, (t - before) / dt)) : 1;
            const px = target.prevX == null ? target.x : target.prevX;
            const py = target.prevY == null ? target.y : target.prevY;
            const x = px + (target.x - px) * u;
            const y = py + (target.y - py) * u;
            if (Math.hypot(x - p.x, y - p.y) <= RULES.waveRadius + target.radius) services.dealDamage(target, RULES.damage, { arenaShake: false });
          });
        }
        entity.elapsed = end; Object.assign(entity, position(end));
      }
    };
  }
  const peachwoodSwordDefinition = { id: "peachwoodSword", name: "桃木剑", englishName: "Peachwood Sword", color: "#edc341",
    description: "每3秒举起桃木剑，四方黄雷以1.5圈/秒绕身2秒；随后沿切线传播，每0.2秒降雷震荡并造成3点伤害，直到各自的落点越出战场。",
    stats: { radius: 15, speed: 150, maxHp: 100 }, rionCycleDuration: 6,
    createBehavior(services) {
      let elapsed = 0, nextCast = RULES.interval, waves = [];
      const alive = e => e.entityActive !== false && (e.age || 0) < e.life;
      function cleanup() { for (const wave of waves) wave.entityActive = false; waves = []; }
      return {
        update({ ball }, dt) {
          elapsed += dt; waves = waves.filter(alive);
          while (elapsed + EPS >= nextCast) {
            for (let i = 0; i < 4; i++) waves.push(services.spawnCombatEntity(createPeachWave(ball, i)));
            services.playSound("ability", { cue: "taoist-cast", intensity: .8 }); nextCast += RULES.interval;
          }
        },
        getNextTransitionIn() { return Math.max(EPS, nextCast - elapsed); },
        onBorrowEnd: cleanup, onBattleDispose: cleanup,
        onAttackTransfer({ ball }) { for (const wave of waves) if (!wave.released && alive(wave)) Object.assign(wave, orbit(ball, wave.initialAngle + wave.elapsed * TAU * RULES.turnsPerSecond)); },
        drawBody({ ball }, ctx) { ctx.save(); ctx.fillStyle = "#edc341"; ctx.beginPath(); ctx.arc(ball.x, ball.y, ball.radius, 0, TAU); ctx.fill(); ctx.restore(); return true; },
        drawAfter({ ball }, ctx) {
          drawDaoHat(ctx, ball.x, ball.y, ball.radius);
          const active = waves.find(e => alive(e) && e.elapsed < RULES.orbitDuration);
          const anticipation = Math.max(0, 1 - (nextCast - elapsed) / .22);
          const lift = active ? Math.min(1, (RULES.orbitDuration - active.elapsed) / .18) : anticipation;
          const x = ball.x + ball.radius + 6, y = ball.y + 1 - lift * 16;
          drawPeachSword(ctx, x, y, -.45 - lift * (Math.PI / 2 - .45));
          if (active) {
            ctx.save(); ctx.strokeStyle = "rgba(255,224,134,.65)"; ctx.lineWidth = .6;
            ctx.beginPath(); ctx.arc(x, y - 10, 3 + Math.sin(active.elapsed * 24) * 1.2, 0, TAU); ctx.stroke(); ctx.restore();
          }
        },
        getPeachState() { return { elapsed, nextCast, waves }; }
      };
    }
  };
  registerBall(peachwoodSwordDefinition);
  return { peachwoodSwordDefinition, createPeachWave, PEACHWOOD_RULES: RULES, PEACHWOOD_PALETTE };
});
