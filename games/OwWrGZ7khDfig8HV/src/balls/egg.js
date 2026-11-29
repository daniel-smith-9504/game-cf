(function initializeEgg(root, factory) {
  const api = factory(typeof module === "object" && module.exports
    ? { ...require("../core/ball-registry.js"), ...require("../core/arena-geometry.js") }
    : root.BallBattle);
  if (typeof module === "object" && module.exports) module.exports = api;
  root.BallBattle = Object.assign(root.BallBattle || {}, api);
})(globalThis, function createEggPlugin(dependencies) {
  "use strict";
  const { registerBall, resolveArenaGeometry } = dependencies;
  const TAU = Math.PI * 2, EPS = 1e-8;
  const EGG_COLOR = "#f3e5c8";
  const EGG_RULES = Object.freeze({ throwInterval: 1, flightDuration: 0.6, flightHeight: 150,
    hatchChance: 0.15, burstRadius: 25, burstDamage: 2, chickRadius: 7.5, henRadius: 12.5, growTime: 5,
    layInterval: 3, offspringHp: 10, chickDamage: 1, henDamage: 2, henHits: 5 });
  const clamp01 = x => Math.max(0, Math.min(1, x));
  const smooth = x => { const t = clamp01(x); return t * t * (3 - 2 * t); };

  // Six discrete silhouettes, not a continuously rotated sprite. Wings and feet
  // change on the pixel grid; the renderer only scales the finished pixel art.
  const CHICK_BODY = [
    "................", "................", "......oooo......", ".....oyyyyoo....",
    "....oyhhyyyyo...", "...oyhhhyykyob..", "..oyyyyyyyyobb..", ".oyyyyyyyyyyo...",
    ".oyyyyyyyyyyo...", "..oyyyyyyyyo....", "...oyyyyyyo.....", "....oooooo......",
    "................", "................", "................", "................"
  ];
  const HEN_BODY = [
    ".........rr.....", "........rrr.....", ".......owwwo....", "......owhhkwo...",
    "......owwwwobb..", "..o...owwwwor...", ".owo.owwwwwwo...", "owwwowwhhwwwwo..",
    ".owwwwhhhhwwwwo.", "..owwwwwwwwwwwo.", "...owwwwwwwwwwo.", "....osssssssso..",
    ".....ooooooo....", "................", "................", "................"
  ];
  const PALETTE = { o: "#79583d", y: "#f5cb51", h: "#fff1b2", k: "#282735",
    b: "#e68a30", w: "#f6ecd5", s: "#ccb899", r: "#d95b4c", f: "#e4a440" };
  function makeFrames(hen) {
    return Array.from({ length: 6 }, (_, frame) => {
      const grid = (hen ? HEN_BODY : CHICK_BODY).map(row => row.split(""));
      function pixel(x, y, color) { if (grid[y] && x >= 0 && x < 16) grid[y][x] = color; }
      const wing = hen ? [[5, 8, 5, 2], [5, 7, 5, 2], [4, 7, 5, 2],
        [4, 8, 5, 2], [5, 9, 5, 2], [6, 9, 5, 2]][frame]
        : [[2, 8, 5, 2], [0, 5, 5, 2], [1, 1, 2, 6],
          [0, 3, 3, 5], [0, 7, 5, 2], [2, 9, 5, 2]][frame];
      for (let y = 0; y < wing[3]; y++) for (let x = 0; x < wing[2]; x++) {
        pixel(wing[0] + x, wing[1] + y, x === 0 ? "o" : y === wing[3] - 1 ? (hen ? "s" : "y") : "h");
      }
      if (hen) {
        pixel(9, 3, frame === 4 ? "w" : "k");
        pixel(3, [6, 5, 5, 6, 7, 7][frame], "w");
      } else {
        pixel(6, 12, "f"); pixel(9, 12, "f");
        pixel(5 + (frame % 3), 13, "f"); pixel(9 + ((frame + 1) % 2), 13, "f");
      }
      const runs = [];
      grid.forEach((row, y) => {
        for (let x = 0; x < row.length;) {
          const c = row[x], start = x++;
          while (x < row.length && row[x] === c) x++;
          if (c !== ".") runs.push([start, y, x - start, PALETTE[c]]);
        }
      });
      return runs;
    });
  }
  const CHICK_FRAMES = makeFrames(false), HEN_FRAMES = makeFrames(true);
  function drawPoultry(ctx, ball, hen, frame, facing) {
    ctx.save();
    ctx.translate(ball.x, ball.y);
    const unit = ball.radius * 2 / 14;
    ctx.scale(unit * facing, unit);
    for (const [x, y, width, color] of (hen ? HEN_FRAMES : CHICK_FRAMES)[frame % 6]) {
      ctx.fillStyle = color; ctx.fillRect(x - 8, y - 7, width, 1);
    }
    ctx.restore();
  }
  function drawShadow(ctx, x, y, radius, height) {
    ctx.save(); ctx.fillStyle = `rgba(59,48,37,${0.19 - Math.min(0.1, height / 1500)})`;
    ctx.beginPath(); ctx.ellipse(x, y + radius * 0.55, radius * (1 - height / 450), radius * 0.32, 0, 0, TAU);
    ctx.fill(); ctx.restore();
  }
  function shellBurst(services, x, y) {
    services.spawnParticleBurst({ kind: "egg-shell", x, y, count: 22, shape: "rect",
      colors: [EGG_COLOR, "#fff8e7", "#cdb78f", "#fffdf5"], minDiameter: 0.8, maxDiameter: 2.5,
      minSpeed: 35, maxSpeed: 105, gravityY: 80, drag: 2.5, life: 0.55 });
    services.spawnVisualEffect({ kind: "egg-shell-shards", x, y, life: 0.65,
      draw({ effect }, ctx) {
        const t = effect.age, travel = (1 - Math.exp(-4 * t)) / 4;
        ctx.save(); ctx.globalAlpha *= clamp01((effect.life - t) / 0.2);
        for (let i = 0; i < 14; i++) {
          const angle = i * 2.39996, speed = 35 + (i % 5) * 14, size = 1.7 + (i % 3) * 0.8;
          ctx.save(); ctx.translate(effect.x + Math.cos(angle) * speed * travel,
            effect.y + Math.sin(angle) * speed * travel + 35 * t * t - 10 * t);
          ctx.rotate(angle + (i % 2 ? 1 : -1) * t * 8);
          ctx.fillStyle = i % 2 ? "#fff9ec" : EGG_COLOR;
          ctx.strokeStyle = "#c4ab83"; ctx.lineWidth = 0.5;
          ctx.beginPath(); ctx.moveTo(-size, -size * 0.6); ctx.lineTo(size * 0.7, -size);
          ctx.lineTo(size, size * 0.35); ctx.lineTo(0, size * 0.8);
          ctx.lineTo(-size * 0.45, 0); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
        }
        ctx.restore();
      } });
    services.playSound("ability", { cue: "egg-crack", intensity: 0.35 });
  }
  function feathers(services, ball, hen, height) {
    // Fixed angular distribution keeps visual decoration out of gameplay RNG.
    services.spawnVisualEffect({ kind: "egg-feathers", x: ball.x, y: ball.y - height,
      life: 0.85, draw({ effect }, ctx) {
        const t = effect.age, fade = clamp01((effect.life - t) / 0.22);
        ctx.save(); ctx.globalAlpha *= fade;
        for (let i = 0; i < 12; i++) {
          const a = i * TAU / 12, speed = 28 + (i % 4) * 12;
          const travel = (1 - Math.exp(-3 * t)) / 3;
          ctx.save(); ctx.translate(effect.x + Math.cos(a) * speed * travel + Math.sin(t * 13 + i) * t * 3,
            effect.y + Math.sin(a) * speed * travel + 32 * t * t);
          ctx.rotate(a + Math.sin(t * 9 + i) * 0.8);
          ctx.fillStyle = hen ? "#fff5df" : "#ffe389";
          ctx.fillRect(-1, -4, 2, 8); ctx.fillRect(-2, -2, 4, 4);
          ctx.fillStyle = hen ? "#baa783" : "#d2a538"; ctx.fillRect(0, -3, 1, 6);
          ctx.restore();
        }
        ctx.restore();
      } });
  }
  function createThrownEgg(ball, destination) {
    const startX = ball.x, startY = ball.y;
    return { kind: "egg-lob", x: startX, y: startY, radius: 4,
      vx: (destination.x - startX) / 0.6 || 0.01, vy: (destination.y - startY) / 0.6,
      flightElapsed: 0, height: 0, contactLayer: "air", life: 0.7,
      update({ entity, services }, dt) {
        entity.flightElapsed = Math.min(0.6, entity.flightElapsed + dt);
        const t = entity.flightElapsed / 0.6;
        entity.x = startX + (destination.x - startX) * t;
        entity.y = startY + (destination.y - startY) * t;
        entity.height = 600 * t * (1 - t);
        if (t < 1 - EPS) return;
        entity.contactLayer = "ground";
        entity.previousX = entity.x; entity.previousY = entity.y;
        shellBurst(services, entity.x, entity.y);
        services.forEachEnemy(target => {
          if (Math.hypot(target.x - entity.x, target.y - entity.y) <= EGG_RULES.burstRadius + target.radius) {
            services.dealDamage(target, EGG_RULES.burstDamage);
          }
        });
        if (Math.random() < EGG_RULES.hatchChance * services.getTriggerChanceScale()) {
          services.spawnSummon(createChickenDefinition(), { x: entity.x, y: entity.y });
        }
        entity.entityActive = false; entity.life = 0;
      },
      draw({ entity }, ctx) {
        ctx.save(); ctx.translate(entity.x, entity.y - entity.height);
        ctx.rotate(entity.flightElapsed * 9);
        ctx.fillStyle = EGG_COLOR; ctx.strokeStyle = "#b59a73"; ctx.lineWidth = 0.8;
        ctx.beginPath(); ctx.ellipse(0, 0, 3.7, 5.2, 0, 0, TAU); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#fff9e9"; ctx.fillRect(-1.8, -3, 1.5, 2.5); ctx.restore();
      } };
  }

  function createChickenDefinition() {
    return { id: "egg-chicken", name: "小鸡", englishName: "Chick", color: "#f5cb51",
      stats: { radius: 7.5, speed: 60, maxHp: 1 },
      createBehavior(services) {
        let age = 0, hen = false, layRemaining = 3, animation = 0;
        let hop = null, rest = 0.15, height = 0, facing = 1, motion = null;
        const entityHits = new WeakMap();
        function beginHop(ball, game) {
          const angle = Math.random() * TAU, distance = 30 + Math.random() * 45;
          const point = resolveArenaGeometry(game).clampPoint(ball.x + Math.cos(angle) * distance,
            ball.y + Math.sin(angle) * distance, ball.radius);
          const length = Math.hypot(point.x - ball.x, point.y - ball.y);
          hop = { startX: ball.x, startY: ball.y, x: point.x, y: point.y,
            elapsed: 0, duration: Math.max(0.35, length / 60) };
          facing = point.x < ball.x ? -1 : 1;
        }
        function consumeContact(context) {
          if (context.ball.hp > 0) context.services.dealDamage(context.ball, 1, { showHitText: false });
        }
        function consumeEntityContact({ ball, entity }) {
          const now = services.getTime();
          if (entityHits.get(entity) === now) return;
          entityHits.set(entity, now);
          if (ball.hp > 0) services.dealDamage(ball, 1, ball, { showHitText: false });
        }
        return {
          update({ ball, game }, dt) {
            animation += dt; age += dt;
            if (!hen && age + EPS >= 5) {
              hen = true; hop = null; height = 0; layRemaining = 3;
              ball.radius = 12.5; ball.maxHp = ball.hp = 5; ball.name = "母鸡";
              const point = resolveArenaGeometry(game).clampPoint(ball.x, ball.y, ball.radius);
              ball.x = point.x; ball.y = point.y;
              services.spawnParticleBurst({ kind: "egg-growth-down", x: ball.x, y: ball.y,
                count: 8, colors: ["#fff2c9", "#ffe083"], minDiameter: 1, maxDiameter: 2,
                minSpeed: 12, maxSpeed: 30, gravityY: 30, life: 0.5 });
            } else if (hen) {
              layRemaining -= dt;
              if (layRemaining <= EPS) {
                layRemaining += 3;
                const angle = Math.random() * TAU;
                services.spawnSummon(createOffspringEggDefinition(), {
                  x: ball.x + Math.cos(angle) * 29, y: ball.y + Math.sin(angle) * 29,
                  vx: Math.cos(angle) * 150, vy: Math.sin(angle) * 150 });
                services.spawnParticleBurst({ kind: "egg-laid", x: ball.x, y: ball.y, count: 6,
                  colors: [EGG_COLOR, "#fff6da"], minDiameter: 1, maxDiameter: 2,
                  minSpeed: 10, maxSpeed: 25, life: 0.3 });
              }
            }
            motion = { x: ball.x, y: ball.y, vx: 0, vy: 0 };
            ball.vx = ball.vy = ball.storedVx = ball.storedVy = 0;
            if (hen) return;
            if (!hop) { rest -= dt; if (rest <= 0) beginHop(ball, game); }
            if (!hop) return;
            hop.elapsed = Math.min(hop.duration, hop.elapsed + dt);
            const t = hop.elapsed / hop.duration;
            motion = { x: hop.startX + (hop.x - hop.startX) * t,
              y: hop.startY + (hop.y - hop.startY) * t,
              vx: (hop.x - hop.startX) / hop.duration, vy: (hop.y - hop.startY) / hop.duration };
            // Arrive along a straight ground path, then gently settle in place.
            height = 15 * smooth(hop.elapsed / 0.18);
            if (t >= 1 - EPS) {
              rest = 0.35 + Math.random() * 0.4; hop = null;
            }
          },
          afterUpdateStep(context, dt) {
            if (!hop && !hen) height = Math.max(0, height - 45 * dt);
          },
          getNextTransitionIn() {
            return Math.max(1e-6, hen ? layRemaining : 5 - age);
          },
          getPrescribedMotion({ ball }) { return motion || { x: ball.x, y: ball.y, vx: 0, vy: 0 }; },
          getRenderOffset() { return { x: 0, y: -height }; },
          onBeforeDamage({ ball }, event) {
            // Body contact spends exactly one life in the contact callback, even
            // when the other ball has zero or enormous body damage.
            if (event.kind === "body" && event.actor !== ball) return { amount: 0, showHitText: false };
            if (event.entity && event.amount > 0) {
              const now = services.getTime();
              if (entityHits.get(event.entity) === now) return { amount: 0, showHitText: false };
              entityHits.set(event.entity, now);
            }
            if (hen && event.amount > 0) return { amount: 1 };
          },
          onCollision(context, target) {
            context.services.dealDamage(target, hen ? 2 : 1);
            consumeContact(context);
          },
          onCollisionWhileControlled: consumeContact,
          onEntityCollision: consumeEntityContact,
          onEntityCollisionWhileControlled: consumeEntityContact,
          onDeath({ ball }) { ball.fade = 0; feathers(services, ball, hen, height); },
          getHpDisplay({ ball }) { return hen ? { text: String(Math.ceil(ball.hp)) } : { hidden: true }; },
          drawArenaBackground({ ball }, ctx) {
            drawShadow(ctx, ball.x, ball.y, ball.radius, height);
            if (!hen) return;
            ctx.save(); ctx.strokeStyle = "#baa47c"; ctx.lineWidth = 1.2;
            for (let i = 0; i < 9; i++) {
              const a = i * TAU / 9, x = ball.x + Math.cos(a) * 11, y = ball.y + 7 + Math.sin(a) * 3;
              ctx.beginPath(); ctx.moveTo(x - 3, y - 1); ctx.lineTo(x + 3, y + 1); ctx.stroke();
            }
            ctx.restore();
          },
          drawBody({ ball }, ctx) {
            const frame = Math.floor(animation / (hen ? 0.18 : 0.085)) % 6;
            drawPoultry(ctx, ball, hen, frame, facing); return true;
          },
          getEggChickenState() { return { hen, age, height, layRemaining, frame: Math.floor(animation / (hen ? 0.18 : 0.085)) % 6 }; }
        };
      } };
  }

  function createEggBehavior(services) {
    let remaining = 1;
    return {
      update({ ball }, dt) {
        remaining -= dt;
        if (remaining > EPS) return;
        remaining += 1;
        const target = services.getOpponent();
        if (!target) return;
        const point = { x: target.x, y: target.y };
        services.spawnProjectile(createThrownEgg(ball, point));
        services.playSound("shoot", { cue: "egg-toss", intensity: 0.25 });
      },
      getNextTransitionIn() { return Math.max(1e-6, remaining); }
    };
  }
  const eggDefinition = { id: "egg", name: "鸡蛋", englishName: "Egg", color: EGG_COLOR,
    rosterType: "normal",
    description: "每秒朝敌方出手时位置抛蛋，高度150、滞空0.6秒 / 碎裂直径50、伤害2 / 15%孵出小鸡，碰撞伤害1且一碰即死 / 5秒长成母鸡，5次碰撞寿命、伤害2 / 母鸡每3秒产下10血鸡蛋",
    stats: { radius: 15, speed: 150, maxHp: 100 }, rionCycleDuration: 1,
    createBehavior: createEggBehavior };
  function createOffspringEggDefinition() {
    return { ...eggDefinition, stats: { ...eggDefinition.stats, maxHp: 10 }, summonsCountForTeamSurvival: true };
  }
  registerBall(eggDefinition);
  return { eggDefinition, createChickenDefinition, createOffspringEggDefinition, createThrownEgg,
    drawEggPoultry: drawPoultry, EGG_CHICK_FRAMES: CHICK_FRAMES, EGG_HEN_FRAMES: HEN_FRAMES, EGG_RULES };
});
