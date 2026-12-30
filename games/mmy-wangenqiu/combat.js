// 对战时间与弹道；预测和转向都保留躲避空间。
window.Combat = {
  skillDelay(f, seconds) {
    return seconds * (f.cooldownFactor || 1) * (window.GAME_RULES?.skillCooldownScale ?? 1);
  },
  aimAngle(from, target, speed, now = 0, arena = {}) {
    if (!target) return Math.atan2(from.vy || 0, from.vx || 1);
    const moving = !(target.stunnedUntil > now);
    const vx = moving ? (target.vx || 0) : 0, vy = moving ? (target.vy || 0) : 0;
    const dx = target.x - from.x, dy = target.y - from.y;
    const a = vx * vx + vy * vy - speed * speed, b = 2 * (dx * vx + dy * vy), c = dx * dx + dy * dy;
    let time = Math.sqrt(c) / Math.max(1, speed);
    if (Math.abs(a) < .0001) { if (b < -.0001) time = -c / b; }
    else {
      const disc = b * b - 4 * a * c;
      if (disc >= 0) {
        const roots = [(-b - Math.sqrt(disc)) / (2 * a), (-b + Math.sqrt(disc)) / (2 * a)].filter(t => t >= 0);
        if (roots.length) time = Math.min(...roots);
      }
    }
    time = Math.min(.65, time);
    const reflect = (value, min, max) => {
      const span = max - min;
      if (!(span > 0)) return value;
      const phase = ((value - min) % (2 * span) + 2 * span) % (2 * span);
      return min + (phase <= span ? phase : 2 * span - phase);
    };
    const r = target.type?.radius || 0, wall = arena.WALL || 0;
    const x = arena.W ? reflect(target.x + vx * time, wall + r, arena.W - wall - r) : target.x + vx * time;
    const y = arena.H ? reflect(target.y + vy * time, wall + r, arena.H - wall - r) : target.y + vy * time;
    return Math.atan2(y - from.y, x - from.x);
  },
  steer(p, target, turnRate, dt, now, arena) {
    if (!target || dt <= 0) return;
    const speed = Math.hypot(p.vx, p.vy);
    if (!speed) return;
    const current = Math.atan2(p.vy, p.vx), desired = this.aimAngle(p, target, speed, now, arena);
    const delta = Math.atan2(Math.sin(desired - current), Math.cos(desired - current));
    // 飞过敌人后不突然掉头；追踪砖头使用自己的完整追踪机制。
    if (Math.abs(delta) > 1.25) return;
    const angle = current + Math.max(-turnRate * dt, Math.min(turnRate * dt, delta));
    p.vx = Math.cos(angle) * speed; p.vy = Math.sin(angle) * speed;
    if (p.angle !== undefined) p.angle = angle;
  },
  firstHit(from, to, radius, targets) {
    const dx = to.x - from.x, dy = to.y - from.y, length2 = dx * dx + dy * dy;
    let first = null, best = Infinity;
    for (const f of targets) {
      if (f.hp <= 0) continue;
      const x = from.x - f.x, y = from.y - f.y, r = radius + f.type.radius;
      const c = x * x + y * y - r * r;
      let time = c <= 0 ? 0 : Infinity;
      if (c > 0 && length2 > .000001) {
        const b = 2 * (x * dx + y * dy), disc = b * b - 4 * length2 * c;
        if (disc >= 0) time = (-b - Math.sqrt(disc)) / (2 * length2);
      }
      if (time >= 0 && time <= 1 && time < best) { best = time; first = f; }
    }
    return first;
  }
};
