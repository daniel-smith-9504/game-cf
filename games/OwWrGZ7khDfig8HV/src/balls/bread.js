(function initializeBread(root, factory) {
  const api = factory(typeof module === "object" && module.exports
    ? require("../core/ball-registry.js") : root.BallBattle);
  if (typeof module === "object" && module.exports) module.exports = api;
  root.BallBattle = Object.assign(root.BallBattle || {}, api);
})(globalThis, function createBreadPlugin({ registerBall }) {
  const TAU = Math.PI * 2;
  const EPSILON = 1e-9;

  function breadContact(ball, angle, length, target) {
    const dx = Math.cos(angle), dy = Math.sin(angle);
    const x = target.x - ball.x, y = target.y - ball.y;
    const forward = x * dx + y * dy, side = -x * dy + y * dx;
    const u = Math.max(ball.radius, Math.min(ball.radius + length, forward));
    const v = Math.max(-4, Math.min(4, side));
    return { distance: Math.hypot(forward - u, side - v),
      x: ball.x + dx * u - dy * v, y: ball.y + dy * u + dx * v };
  }

  function reflectBreadContact(owner, target, contact, angle, length) {
    let normalX = target.x - contact.x, normalY = target.y - contact.y;
    if (contact.distance > EPSILON) {
      normalX /= contact.distance;
      normalY /= contact.distance;
    } else {
      const dx = Math.cos(angle), dy = Math.sin(angle);
      const x = target.x - owner.x, y = target.y - owner.y;
      const side = -x * dy + y * dx;
      // Match Giant Yokan: use the closest side or outer end when the center is inside.
      if (owner.radius + length - (x * dx + y * dy) <= 4 - Math.abs(side)) {
        normalX = dx;
        normalY = dy;
      } else {
        const sign = Math.sign(side) || (target.vx * dy - target.vy * dx >= 0 ? 1 : -1);
        normalX = -dy * sign;
        normalY = dx * sign;
      }
    }
    const incoming = target.vx * normalX + target.vy * normalY;
    if (incoming >= -EPSILON) return;
    const speed = Math.hypot(target.vx, target.vy);
    const storedSpeed = Math.hypot(target.storedVx, target.storedVy) || speed;
    target.vx -= 2 * incoming * normalX;
    target.vy -= 2 * incoming * normalY;
    target.storedVx = target.vx * storedSpeed / speed;
    target.storedVy = target.vy * storedSpeed / speed;
  }

  function drawBread(ctx, ball, angle, length) {
    ctx.save();
    ctx.translate(ball.x, ball.y);
    ctx.rotate(angle);
    const x = ball.radius;
    ctx.beginPath();
    ctx.moveTo(x + 4, -4);
    ctx.lineTo(x + length - 4, -4);
    ctx.quadraticCurveTo(x + length, -4, x + length, 0);
    ctx.quadraticCurveTo(x + length, 4, x + length - 4, 4);
    ctx.lineTo(x + 4, 4);
    ctx.quadraticCurveTo(x, 4, x, 0);
    ctx.quadraticCurveTo(x, -4, x + 4, -4);
    ctx.closePath();
    ctx.fillStyle = "#cf913e";
    ctx.fill();
    ctx.strokeStyle = "#905823";
    ctx.lineWidth = 0.7;
    ctx.stroke();
    ctx.strokeStyle = "#ffe3a0";
    ctx.lineWidth = 1.6;
    ctx.lineCap = "round";
    for (let p = 7; p < length - 3; p += 8) {
      ctx.beginPath();
      ctx.moveTo(x + p - 2, 1.8);
      ctx.quadraticCurveTo(x + p, 0, x + p + 1, -2);
      ctx.stroke();
    }
    ctx.restore();
  }

  const breadDefinition = {
    id: "bread", name: "面包", englishName: "Bread", color: "#e6c88b",
    description: "法棍初始长30宽8，以1r/s旋转，碰撞后反转。初始伤害1，碰撞使迎面敌人转向，每次出伤长度+10、伤害+1。",
    stats: { radius: 15, speed: 150, maxHp: 100 }, rosterType: "normal",
    rionCycleDuration: 6,
    createBehavior(services) {
      let owner, weapon;
      let angle = 0, previousAngle = 0, length = 30, damage = 1, direction = 1;
      let tick = 0, processedTick = 0;
      let touching = new Set();
      function anchor() {
        if (!weapon || !owner) return;
        weapon.x = owner.x + Math.cos(angle) * (owner.radius + length / 2);
        weapon.y = owner.y + Math.sin(angle) * (owner.radius + length / 2);
      }
      function ensureWeapon() {
        if (weapon && weapon.entityActive !== false) return;
        weapon = services.spawnCombatEntity({
          kind: "bread-baguette", combatKind: "zone", lifecycle: "owner-bound",
          attachedToOwner: true, life: Number.MAX_SAFE_INTEGER, radius: 4,
          x: owner.x + Math.cos(angle) * (owner.radius + length / 2),
          y: owner.y + Math.sin(angle) * (owner.radius + length / 2),
          drawLayer: "background",
          draw(context, ctx) { drawBread(ctx, owner, angle, length); },
          update({ services: combat }) {
            anchor();
            if (processedTick === tick) return;
            processedTick = tick;
            const next = new Set();
            const impactLength = length;
            const swing = angle - previousAngle;
            const samples = Math.max(1, Math.ceil(Math.abs(swing) * (owner.radius + length) / 2));
            combat.forEachEnemy(target => {
              const profile = combat.getContactProfile(target);
              if (!profile.attackable && !profile.solid) return;
              let contact = null;
              let contactAngle = previousAngle;
              for (let i = 0; i <= samples; i += 1) {
                contactAngle = previousAngle + swing * i / samples;
                const c = breadContact(owner, contactAngle, impactLength, target);
                if (c.distance <= target.radius) { contact = c; break; }
              }
              if (!contact) return;
              next.add(target.instanceId);
              if (profile.solid && !combat.isMovementLocked(target)) {
                reflectBreadContact(owner, target, contact, contactAngle, impactLength);
              }
              if (touching.has(target.instanceId)) return;
              direction *= -1;
              if (!profile.attackable) return;
              const hp = target.hp;
              combat.dealDamage(target, damage);
              if (!(target.hp < hp)) return;
              length += 10;
              damage += 1;
              combat.spawnParticleBurst({ x: contact.x, y: contact.y, count: 18,
                colors: ["#ffe3a0", "#e6c88b", "#cf913e", "#905823"],
                shape: "rect", minDiameter: 1, maxDiameter: 3, minSpeed: 35,
                maxSpeed: 110, life: 0.48, directionAngle: Math.atan2(target.y - contact.y, target.x - contact.x),
                directionSpread: Math.PI * 1.2 });
            });
            touching = next;
            anchor();
          }
        });
      }
      function cleanup() { if (weapon) weapon.entityActive = false; weapon = null; touching.clear(); }
      return {
        onSpawn({ ball }) { owner = ball; ensureWeapon(); },
        update({ ball }, dt) {
          owner = ball; ensureWeapon(); previousAngle = angle;
          angle += direction * TAU * dt; tick += 1;
        },
        onAttackTransfer({ ball }) {
          owner = ball; previousAngle = angle; processedTick = tick;
          touching.clear(); anchor();
        },
        onBorrowEnd: cleanup, onDeath: cleanup, onBattleDispose: cleanup,
        getBreadState() { return { angle, length, damage, direction }; }
      };
    }
  };
  registerBall(breadDefinition);
  return { breadDefinition, breadContact, drawBread };
});
