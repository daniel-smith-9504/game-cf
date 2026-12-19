(function initializeFountain(root, factory) {
  const api = factory(typeof module === "object" && module.exports
    ? { ...require("../core/ball-registry.js"), ...require("../core/arena-geometry.js") }
    : root.BallBattle);
  if (typeof module === "object" && module.exports) module.exports = api;
  root.BallBattle = Object.assign(root.BallBattle || {}, api);
})(globalThis, function createFountainPlugin({ registerBall, resolveArenaGeometry }) {
  const TAU = Math.PI * 2;
  const EPSILON = 1e-9;
  const EXPAND_AT = 6.7;
  const DROP_INTERVAL = 0.134;
  const LANDING_RANGE = 80;
  const DROP_RADIUS = 2.25;
  const COLOR = "#ffad43";

  function sampleJet() {
    const angle = Math.random() * TAU;
    const distance = LANDING_RANGE * Math.sqrt(Math.random());
    return { dx: Math.cos(angle) * distance, dy: Math.sin(angle) * distance,
      flight: 0.52 + Math.random() * 0.16, apex: 25 + Math.random() * 20 };
  }

  function traceDrop(canvas, drop, from, to) {
    canvas.beginPath();
    for (let step = 0; step <= 4; step++) {
      const t = from + (to - from) * step / 4;
      const x = drop.startX + drop.dx * t;
      const y = drop.startY + drop.dy * t - 4 * drop.apex * t * (1 - t);
      if (step === 0) canvas.moveTo(x, y); else canvas.lineTo(x, y);
    }
  }

  function createDrop(origin, destination, jet) {
    const dx = destination.x - origin.x, dy = destination.y - origin.y;
    const apex = Math.max(jet.apex, dy / 4 + 12);
    return {
      kind: "fountain-drop", life: jet.flight + 0.05, radius: DROP_RADIUS,
      x: origin.x, y: origin.y, startX: origin.x, startY: origin.y, dx, dy,
      vx: dx / jet.flight, vy: (dy - 4 * apex) / jet.flight,
      contactLayer: "air", height: 0, apex, elapsed: 0,
      update({ entity: drop, services }, dt) {
        drop.elapsed = Math.min(jet.flight, drop.elapsed + dt);
        const progress = drop.elapsed / jet.flight;
        drop.x = drop.startX + drop.dx * progress;
        drop.y = drop.startY + drop.dy * progress;
        drop.height = 4 * drop.apex * progress * (1 - progress);
        if (drop.elapsed + EPSILON < jet.flight) return;

        drop.contactLayer = "ground";
        drop.x = drop.previousX = destination.x;
        drop.y = drop.previousY = destination.y;
        drop.height = 0;
        const target = services.getFirstEnemyHit(drop.x, drop.y, drop.x, drop.y, drop.radius);
        if (target) services.dealDamage(target, 2, { attackTags: ["water"] });
        services.spawnParticleBurst({
          kind: "fountain-splash", x: drop.x, y: drop.y, count: target ? 5 : 2,
          colors: ["#74c6ff", "#c4efff", "#2d8eed"], life: 0.18, drag: 4,
          minDiameter: 0.7, maxDiameter: 1.5, minSpeed: 17, maxSpeed: target ? 68 : 38
        });
        drop.entityActive = false;
      },
      draw({ entity: drop }, canvas) {
        const to = drop.elapsed / jet.flight;
        const from = Math.max(0, to - DROP_INTERVAL / jet.flight);
        canvas.save();
        canvas.lineCap = "round";
        if (to > from) {
          traceDrop(canvas, drop, from, to);
          canvas.strokeStyle = "rgba(44, 135, 255, 0.28)";
          canvas.lineWidth = 3.8;
          canvas.stroke();
          canvas.strokeStyle = "#73c8ff";
          canvas.lineWidth = 1.1;
          canvas.stroke();
        }
        canvas.fillStyle = "#c6eeff";
        canvas.beginPath(); canvas.arc(drop.x, drop.y - drop.height, 1.35, 0, TAU); canvas.fill();
        canvas.restore();
      }
    };
  }

  const fountainDefinition = {
    id: "fountain", name: "喷泉", englishName: "Fountain", color: COLOR,
    description: "从头顶喷水，水滴落在本体周围80范围内，命中造成2伤害。6.7秒后水束从1根增至6根。",
    stats: { radius: 15, speed: 150, maxHp: 100 },
    createBehavior(services) {
      const jets = [];
      let elapsed = 0;
      let nextDropAt = 0;
      return {
        afterUpdateStep({ ball, game }, dt) {
          if (jets.length === 0) jets.push(sampleJet());
          while (nextDropAt <= elapsed + dt + EPSILON) {
            if (jets.length === 1 && nextDropAt + EPSILON >= EXPAND_AT) {
              for (let i = 0; i < 5; i++) jets.push(sampleJet());
              services.playSound("ability", { cue: "charge", intensity: 0.7 });
            }
            if (services.getCapabilities(ball).canBodyAttack) {
              const arena = resolveArenaGeometry(game);
              const origin = { x: ball.x, y: ball.y - ball.radius };
              for (const jet of jets) {
                const destination = arena.clampPoint(ball.x + jet.dx, ball.y + jet.dy, DROP_RADIUS);
                services.spawnProjectile(createDrop(origin, destination, jet));
              }
            }
            nextDropAt += DROP_INTERVAL;
          }
          elapsed += dt;
        },
        getNextTransitionIn() {
          return nextDropAt - elapsed > EPSILON ? nextDropAt - elapsed : DROP_INTERVAL;
        },
        drawBefore({ ball }, canvas) {
          canvas.save();
          for (let i = 3; i > 0; i--) {
            canvas.strokeStyle = "rgba(255, 174, 58, " + 0.14 / i + ")";
            canvas.lineWidth = 1.5;
            canvas.beginPath(); canvas.arc(ball.x, ball.y, ball.radius + i * 1.5, 0, TAU); canvas.stroke();
          }
          canvas.restore();
        }
      };
    }
  };
  registerBall(fountainDefinition);
  return { fountainDefinition };
});
