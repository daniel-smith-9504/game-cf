(function initializePoop(root, factory) {
  const dependencies = typeof module === "object" && module.exports
    ? { ...require("../core/ball-registry.js"), ...require("../core/arena-geometry.js"), ...require("../core/contact-model.js"),
        poopBallTexture: require("../assets/materials/poop-ball-texture.js") }
    : root.BallBattle;
  const api = factory(dependencies);
  if (typeof module === "object" && module.exports) module.exports = api;
  root.BallBattle = Object.assign(root.BallBattle || {}, api);
})(globalThis, function createPoopPlugin({ registerBall, resolveArenaGeometry, firstSegmentCircleContact, poopBallTexture }) {
  const POOP_RULES = Object.freeze({ speed: 200, spread: Math.PI / 18, initialRate: 0.1, acceleration: 0.14, maxRate: 51.4, slowFactor: 0.91 });
  const POOP_STATUS_ID = "poop-stacks";
  const PROJECTILE_RADIUS = 3.5;
  const EPSILON = 1e-9;
  // Three bounded rendering resources. Workers and Node need no Image API.
  function loadTexture(texture) {
    if (typeof Image !== "function" || !texture) return null;
    const image = new Image(); image.src = texture.dataUrl;
    return image;
  }
  const bodyTextureImage = loadTexture(poopBallTexture);
  const globTextureImage = loadTexture(poopBallTexture == null ? undefined : poopBallTexture.glob);
  const smearTextureImage = loadTexture(poopBallTexture == null ? undefined : poopBallTexture.smear);
  const PULP_COLORS = ["#9a6d3d", "#70441f", "#b58b53", "#51321e"];

  function drawPulp(ctx, image, x, y, width, height, rotation = 0) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotation);
    if (image != null && image.complete && image.naturalWidth) {
      ctx.drawImage(image, -width / 2, -height / 2, width, height);
    } else {
      ctx.fillStyle = "#70441f";
      ctx.beginPath(); ctx.ellipse(0, 0, width * 0.35, height * 0.3, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  function spawnLaunchPulp(services, ball, projectile) {
    const angle = Math.atan2(projectile.vy, projectile.vx);
    services.spawnParticleBurst({
      kind: "poop-launch", x: ball.x + Math.cos(angle) * ball.radius, y: ball.y + Math.sin(angle) * ball.radius,
      colors: PULP_COLORS, count: 8, life: 0.28, initialRadius: 1.2,
      minDiameter: 0.9, maxDiameter: 2.5, minSpeed: 36, maxSpeed: 95,
      directionAngle: angle, directionSpread: 0.8, drag: 4,
      shape: "ellipse", minLength: 1.3, maxLength: 3.6, minWidth: 0.8, maxWidth: 1.8,
      properties: { opacity: { overLife: [{ at: 0, value: 1 }, { at: 0.4, value: 0.8 }, { at: 1, value: 0 }] },
        sizeScale: { overLife: [{ at: 0, value: 1 }, { at: 1, value: 0.4 }] } }
    });
  }

  function createStickyPulp({ target, angle, random }) {
    const strands = Array.from({ length: 3 }, (_, i) => ({
      tangent: (i - 1) * 2.8, reach: 4 + random() * 5,
      drift: (random() - 0.5) * 5, radius: 0.7 + random() * 0.65
    }));
    return {
      kind: "poop-sticky-pulp", life: 0.38, drawLayer: "foreground",
      x: target.x + Math.cos(angle) * target.radius, y: target.y + Math.sin(angle) * target.radius,
      update({ effect }) {
        if (target.hp <= 0 || target.active === false || !target.effects.has(POOP_STATUS_ID)) { effect.life = 0; return; }
        effect.x = target.x + Math.cos(angle) * target.radius;
        effect.y = target.y + Math.sin(angle) * target.radius;
      },
      draw({ effect }, ctx) {
        const t = Math.min(1, (effect.age || 0) / effect.life);
        const stretch = Math.sin(Math.PI * t);
        ctx.save(); ctx.translate(effect.x, effect.y); ctx.rotate(angle);
        ctx.globalAlpha *= Math.min(1, (1 - t) * 3);
        ctx.lineCap = "round";
        for (const strand of strands) {
          const tipX = 1 + strand.reach * stretch;
          const tipY = strand.tangent + strand.drift * stretch;
          ctx.beginPath(); ctx.moveTo(-0.6, strand.tangent * 0.5);
          ctx.quadraticCurveTo(tipX * 0.45, strand.tangent + 1.6 * stretch, tipX, tipY);
          ctx.strokeStyle = "#59371e"; ctx.lineWidth = Math.max(0.18, (1 - t) * 1.15); ctx.stroke();
          ctx.strokeStyle = "rgba(179, 129, 70, 0.7)"; ctx.lineWidth = Math.max(0.1, (1 - t) * 0.35); ctx.stroke();
          const size = strand.radius * (1 - t * 0.6) * 2.5;
          drawPulp(ctx, globTextureImage, tipX, tipY, size * 1.2, size, 0);
        }
        ctx.restore();
      }
    };
  }

  function spawnStickyImpact(services, target, angle) {
    services.spawnParticleBurst({
      kind: "poop-impact", x: target.x + Math.cos(angle) * target.radius, y: target.y + Math.sin(angle) * target.radius,
      colors: PULP_COLORS, count: 10, life: 0.36, initialRadius: 1,
      minDiameter: 0.8, maxDiameter: 2.3, minSpeed: 22, maxSpeed: 65,
      directionAngle: angle, directionSpread: Math.PI * 1.25, drag: 5,
      shape: "ellipse", minLength: 1.1, maxLength: 3, minWidth: 0.6, maxWidth: 1.6,
      minRotationSpeed: 1, maxRotationSpeed: 5,
      properties: { opacity: { overLife: [{ at: 0, value: 1 }, { at: 0.5, value: 0.85 }, { at: 1, value: 0 }] },
        sizeScale: { overLife: [{ at: 0, value: 1 }, { at: 1, value: 0.45 }] } }
    });
    services.createVisualEffect(createStickyPulp, { target, angle });
    services.playSound("ability", { cue: "wet-stick" });
  }

  function createPoopStack(angle) {
    return {
      id: POOP_STATUS_ID,
      duration: Number.MAX_SAFE_INTEGER,
      onApply({ effect, game, isRefresh }) {
        effect.stacks = (isRefresh ? effect.stacks : 0) + 1;
        // Keep numeric scaling finite even in an extremely long battle. No stack cap.
        effect.speedFactor = Math.max(1 / Number.MAX_VALUE, Math.pow(POOP_RULES.slowFactor, effect.stacks));
        effect.attackPeriodScale = Math.min(Number.MAX_VALUE, 1 / effect.speedFactor);
        // Only the visible surface is bounded; damage and slowing use every stack.
        effect.splats = isRefresh ? effect.splats.slice(-47) : [];
        effect.splats.push({ angle, bornAt: game.time, turn: ((effect.stacks * 0.61803398875) % 1 - 0.5) * 0.8 });
      },
      draw({ ball, effect, game }, ctx) {
        for (const splat of effect.splats) {
          const elapsed = Math.max(0, game.time - splat.bornAt);
          const squash = Math.exp(-elapsed * 15) * Math.sin(elapsed * 28);
          const angle = splat.angle + splat.turn * 0.1;
          drawPulp(ctx, smearTextureImage, ball.x + Math.cos(angle) * (ball.radius - 0.4),
            ball.y + Math.sin(angle) * (ball.radius - 0.4), 11.8 * (1 + squash * 0.25),
            10 * (1 - squash * 0.3), angle + Math.PI / 2 + splat.turn * 0.2);
        }
      }
    };
  }

  function createPoopProjectile(ball, target, game) {
    const arena = resolveArenaGeometry(game);
    const angle = Math.atan2(target.y - ball.y, target.x - ball.x) + (Math.random() * 2 - 1) * POOP_RULES.spread;
    return {
      kind: "poop-projectile", radius: PROJECTILE_RADIUS, color: "#8c512c",
      bodyClearTime: ball.radius / POOP_RULES.speed,
      life: (Math.hypot(arena.width, arena.height) + PROJECTILE_RADIUS * 2) / POOP_RULES.speed,
      x: ball.x, y: ball.y,
      vx: Math.cos(angle) * POOP_RULES.speed, vy: Math.sin(angle) * POOP_RULES.speed,
      update({ entity, game, services }, dt) {
        const x = entity.x, y = entity.y;
        entity.x += entity.vx * dt; entity.y += entity.vy * dt;
        const target = services.getFirstEnemyHit(x, y, entity.x, entity.y, entity.radius);
        if (target) {
          const t = firstSegmentCircleContact(x, y, entity.x, entity.y, target.x, target.y, target.radius + entity.radius);
          entity.x = x + (entity.x - x) * t; entity.y = y + (entity.y - y) * t;
          if (!services.tryConsumeEntity(target, entity, { physical: true })) {
            const contactAngle = Math.atan2(entity.y - target.y, entity.x - target.x);
            if (services.applyEffect(target, createPoopStack(contactAngle))) spawnStickyImpact(services, target, contactAngle);
          }
          entity.entityActive = false;
        } else if (!resolveArenaGeometry(game).intersectsCircle(entity.x, entity.y, entity.radius)) {
          entity.entityActive = false;
        }
      },
      draw({ entity }, ctx) {
        // Keep the in-body launch phase from drawing over the owner's HP text.
        if ((entity.age || 0) < entity.bodyClearTime) return;
        const flex = Math.sin((entity.age || 0) * 23) * 0.07;
        drawPulp(ctx, globTextureImage, entity.x, entity.y, entity.radius * 2.5 * (1.06 + flex),
          entity.radius * 2.5 * (0.94 - flex), Math.atan2(entity.vy, entity.vx));
      }
    };
  }

  const poopDefinition = {
    id: "poop", name: "屎", englishName: "Poop", color: "#8c512c",
    description: "加速连射 / 糊屎叠加减速 / 本体碰撞每层1伤并清空",
    stats: { radius: 15, speed: 150, maxHp: 100 },
    createBehavior(services) {
      let rate = POOP_RULES.initialRate;
      let phase = 0;
      return {
        update({ ball, game }, dt) {
          // Integrate Hz over the action clock, including the exact rate-cap boundary.
          const ramp = Math.min(dt, (POOP_RULES.maxRate - rate) / POOP_RULES.acceleration);
          phase += rate * ramp + POOP_RULES.acceleration * ramp * ramp / 2 + POOP_RULES.maxRate * (dt - ramp);
          rate = Math.min(POOP_RULES.maxRate, rate + POOP_RULES.acceleration * ramp);
          while (phase >= 1 - EPSILON) {
            phase = Math.max(0, phase - 1);
            const target = services.getOpponent();
            if (target) {
              const projectile = createPoopProjectile(ball, target, game);
              services.spawnProjectile(projectile);
              spawnLaunchPulp(services, ball, projectile);
            }
          }
        },
        getNextTransitionIn() {
          const remaining = Math.max(EPSILON, 1 - phase);
          const ramp = (POOP_RULES.maxRate - rate) / POOP_RULES.acceleration;
          const rampShots = rate * ramp + POOP_RULES.acceleration * ramp * ramp / 2;
          return remaining <= rampShots
            ? 2 * remaining / (Math.sqrt(rate * rate + 2 * POOP_RULES.acceleration * remaining) + rate)
            : ramp + (remaining - rampShots) / POOP_RULES.maxRate;
        },
        onCollision({ services: contactServices }, target) {
          const poopStatus = target.effects.get(POOP_STATUS_ID);
          const stacks = poopStatus == null ? 0 : (poopStatus.stacks || 0);
          if (stacks > 0) {
            contactServices.dealDamage(target, stacks);
            contactServices.clearEffect(target, POOP_STATUS_ID);
            contactServices.spawnParticleBurst({
              kind: "poop-shed", x: target.x, y: target.y, colors: PULP_COLORS,
              count: Math.min(16, 5 + stacks), life: 0.42, initialRadius: target.radius * 0.8,
              minDiameter: 0.8, maxDiameter: 2.6, minSpeed: 24, maxSpeed: 65, drag: 4
            });
          }
          contactServices.playSound("ability", { cue: "collision-music" });
        },
        drawBody({ ball }, ctx) {
          if (!bodyTextureImage || !bodyTextureImage.complete || !bodyTextureImage.naturalWidth) return false;
          const size = ball.radius * 2 * poopBallTexture.width / poopBallTexture.diameter;
          ctx.drawImage(bodyTextureImage, ball.x - size / 2, ball.y - size / 2, size, size);
          return true;
        }
      };
    }
  };
  registerBall(poopDefinition);
  return { poopDefinition, createPoopStack, createPoopProjectile, createStickyPulp, POOP_RULES, POOP_STATUS_ID };
});
