/**
 * 2.5D 满屏切纸物理引擎：
 * - 飞入 PPT / Word / 代码 / 甲方红卡 / 珍珠奶茶 对象管理
 * - 划屏折扇刀光轨迹 + 线段-圆高精度碰撞（快速甩屏绝不漏切！）
 * - 纸张一分为二飞散 + 红金国风印章 + 纸屑粒子 + 飘字跳分 + 自动折扇分身 / 算力激光
 */

import { FILE_KINDS } from './memes-data.js';
import { WEAPONS } from './rules.js';

const PAPER_GRAVITY = 560 * 0.72;

function distToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-4) return Math.hypot(px - x1, py - y1);
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

export class SliceField {
  constructor() {
    this.w = 800;
    this.h = 600;
    this.files = [];
    this.halves = [];
    this.stamps = [];
    this.sparks = [];
    this.floats = [];
    this.bolts = [];
    this.trail = [];
    this.clones = [];
    this.shake = 0;
    this.spawnTimer = 0.25;
    this.teaTimer = 11;
    this.cloneTick = 0;
    this.refillTimer = 0;
    this.nextLane = 0;
    this.nextId = 1;
  }

  resize(w, h) {
    this.w = Math.max(300, w);
    this.h = Math.max(1, h);
  }

  addTrailPoint(x, y) {
    this.trail.push({ x, y, life: 0.22, maxLife: 0.22 });
    if (this.trail.length > 28) this.trail.shift();
  }

  spawnFile(kindKey, { fromTop = false, x = null, y = null } = {}) {
    if (this.files.length >= 26) return null;
    const def = FILE_KINDS[kindKey] || FILE_KINDS.ppt;
    const margin = Math.min(82, this.w * 0.14);
    const sx = x !== null ? x : (margin + Math.random() * (this.w - margin * 2));
    const sy = y !== null ? y : (fromTop ? -44 : this.h + 46);
    const tx = this.w * (0.22 + Math.random() * 0.56);
    const vx = (tx - sx) * (0.42 + Math.random() * 0.35);
    const vy = fromTop
      ? (130 + Math.random() * 90)
      : -Math.sqrt(2 * PAPER_GRAVITY * (46 + this.h * (0.55 + Math.random() * 0.25)));
    const name = def.names[Math.floor(Math.random() * def.names.length)];
    const f = {
      id: this.nextId++,
      kind: def.id,
      def,
      name,
      x: sx,
      y: sy,
      vx,
      vy,
      rot: (Math.random() - 0.5) * 0.45,
      vrot: (Math.random() - 0.5) * 1.4,
      hp: def.hp,
      maxHp: def.hp,
      r: def.radius * (this.w < 460 ? 0.88 : 1.0),
      hitFlash: 0,
      visibleTime: 0,
      lastHitAt: -1,
    };
    this.files.push(f);
    return f;
  }

  /** 主动空投一杯续命珍珠奶茶 */
  dropMilkTea() {
    return this.spawnFile('tea', { fromTop: true, x: this.w * (0.3 + Math.random() * 0.4) });
  }

  // 分身、大招和连锁攻击共用目标规则。保留手切目标及最后一份 PPT。
  _autoTarget(preferRed = false) {
    let count = 0, slides = 0;
    for (const f of this.files) {
      if (!this._playable(f)) continue;
      count++;
      if (f.kind === 'ppt') slides++;
    }
    if (count <= 2) return -1;
    let best = -1;
    for (let i = 0; i < this.files.length; i++) {
      const f = this.files[i];
      if (!this._playable(f) || f.visibleTime < 0.48) continue;
      if (f.kind === 'ppt' && slides <= 1) continue;
      if (preferRed && f.kind === 'red') return i;
      if (best < 0 || f.visibleTime > this.files[best].visibleTime) best = i;
    }
    return best;
  }

  _playable(f) {
    return !f.def.isTea && f.y >= 42 && f.y <= this.h - 88;
  }

  /** 划屏/点击切割检测，返回被击中或击碎的事件数组 */
  slash(x1, y1, x2, y2, state, now) {
    const w = WEAPONS[state.weapon] || WEAPONS[0];
    const hitRadiusBonus = Math.max(14, w.radius * 0.32);
    const events = [];

    // 3 阶以上法宝产生国风旋风吸附附近文件
    if (w.vortex > 0) {
      const mx = (x1 + x2) * 0.5;
      const my = (y1 + y2) * 0.5;
      for (const f of this.files) {
        const d = Math.hypot(mx - f.x, my - f.y);
        if (d > 24 && d < w.vortex) {
          const pull = (1 - d / w.vortex) * 18;
          f.x += ((mx - f.x) / d) * pull;
          f.y += ((my - f.y) / d) * pull;
        }
      }
    }

    for (let i = this.files.length - 1; i >= 0; i--) {
      const f = this.files[i];
      if (now - f.lastHitAt < 0.085) continue;
      const d = distToSegment(f.x, f.y, x1, y1, x2, y2);
      if (d <= f.r + hitRadiusBonus) {
        events.push(this._damageFile(i, state, now, w.redInstant));
      }
    }

    // 4 阶以上法宝：每刀发射自动锁敌星环激光秒打角落文件
    if (events.length > 0 && w.autoBolts > 0 && this.files.length > 0) {
      let shots = Math.min(w.autoBolts, this.files.length);
      for (let s = 0; s < shots && this.files.length > 0; s++) {
        const idx = this._autoTarget();
        if (idx < 0) break;
        const target = this.files[idx];
        this.bolts.push({
          x1: x2, y1: y2, x2: target.x, y2: target.y,
          color: w.trailB, life: 0.22, maxLife: 0.22,
        });
        events.push(this._damageFile(idx, state, now, true));
      }
    }
    return events;
  }

  /** 全屏「大小姐驾到」或神回复一键清场 */
  clearMatching(predicate, state, now) {
    const events = [];
    for (let i = this.files.length - 1; i >= 0; i--) {
      if (this._playable(this.files[i]) && predicate(this.files[i])) {
        events.push(this._damageFile(i, state, now, true));
      }
    }
    return events;
  }

  _damageFile(idx, state, now, instantKill = false) {
    const f = this.files[idx];
    const dmg = instantKill || state.burstLeft > 0
      ? f.hp
      : (f.kind === 'code' && (state.helpers[2] || 0) > 0 ? 2 : 1);
    f.hp -= dmg;
    f.hitFlash = 0.16;
    f.lastHitAt = now;

    if (f.hp <= 0) {
      this.files.splice(idx, 1);
      this._spawnBreakFx(f);
      return { broken: true, file: f };
    }
    // 没碎也弹一点火花和弹跳
    f.vy = Math.min(f.vy, -180);
    this._spawnSparks(f.x, f.y, f.def.color, 6);
    return { broken: false, file: f };
  }

  _spawnBreakFx(f) {
    // 1. 纸张一分为二飞散
    for (const side of [-1, 1]) {
      this.halves.push({
        x: f.x + side * 12,
        y: f.y,
        vx: side * (110 + Math.random() * 120),
        vy: -140 - Math.random() * 90,
        rot: f.rot,
        vrot: side * (4 + Math.random() * 4),
        color: f.def.color,
        accent: f.def.accent,
        label: f.def.label,
        side,
        life: 0.62,
        maxLife: 0.62,
      });
    }
    // 2. 国风印章
    // 同一位置只保留最新的一枚，避免连切时整片文字堆在一起。
    for (let i = this.stamps.length - 1; i >= 0; i--) {
      const stamp = this.stamps[i];
      if (Math.abs(stamp.x - f.x) < 108 && Math.abs(stamp.y - f.y) < 46) this.stamps.splice(i, 1);
    }
    const stampText = f.def.stamps[Math.floor(Math.random() * f.def.stamps.length)];
    this.stamps.push({
      x: f.x,
      y: f.y,
      text: stampText,
      color: f.def.isTea ? '#ffd24c' : (f.def.isThreat ? '#ff8fb4' : '#ff967c'),
      rot: (Math.random() - 0.5) * 0.32,
      life: 0.72,
      maxLife: 0.72,
    });
    // 3. 彩色纸屑火花
    this._spawnSparks(f.x, f.y, f.def.isTea ? '#ffd966' : f.def.color, 12);
    this.shake = Math.min(11, this.shake + (f.def.isThreat || f.def.isTea ? 7 : 3.5));
  }

  _spawnSparks(x, y, color, count) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 80 + Math.random() * 240;
      this.sparks.push({
        x, y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 40,
        size: 3 + Math.random() * 5,
        color: i % 3 === 0 ? '#ffe68c' : color,
        life: 0.45 + Math.random() * 0.25,
        maxLife: 0.65,
      });
    }
  }

  addFloat(x, y, text, color = '#ffe588', big = false) {
    this.floats.push({
      x, y, text, color, big,
      vy: big ? -95 : -68,
      life: big ? 1.05 : 0.78,
      maxLife: big ? 1.05 : 0.78,
    });
    if (this.floats.length > 36) this.floats.shift();
  }

  update(dt, state, now, onEvent) {
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 28);

    // 1. 定时刷文件（暴走期间高密度爽刷！）
    const fast = state.burstLeft > 0;
    const paperCount = this.files.reduce((n, f) => n + Number(!f.def.isTea), 0);
    // 连切后从分散的落点补纸，不等常规刷新的长间隔。限制场上数量避免堆叠。
    this.refillTimer -= dt;
    if (paperCount < (fast ? 5 : 3) && this.refillTimer <= 0) {
      const lane = [0.22, 0.78, 0.5][this.nextLane++ % 3];
      const paper = this.spawnFile('ppt', { x: this.w * lane, y: this.h - 58 });
      if (paper) {
        paper.vx *= .4;
        paper.vy = -Math.sqrt(2 * PAPER_GRAVITY * Math.max(45, paper.y - this.h * (.24 + Math.random() * .21)));
      }
      this.refillTimer = fast ? .1 : .17;
    }
    this.spawnTimer = Math.min(this.spawnTimer, fast ? .16 : .92) - dt;
    if (this.spawnTimer <= 0) {
      this.spawnTimer = fast ? 0.16 : Math.max(0.38, 0.92 - state.weapon * 0.08);
      const r = Math.random();
      let kind = 'ppt';
      if (r < 0.46 || !this.files.some(f => f.kind === 'ppt')) kind = 'ppt';
      else if (r < 0.72) kind = 'doc';
      else if (r < 0.89) kind = 'code';
      else kind = 'red';
      if (paperCount < (this.w < 460 ? 8 : 11)) {
        this.spawnFile(kind, { fromTop: Math.random() < 0.35 });
      }
    }

    // 2. 定时空投续命珍珠奶茶（奶茶配送队加速空投！）
    const teaTeamLv = state.helpers[0] || 0;
    this.teaTimer -= dt * (1 + Math.min(2.2, teaTeamLv * 0.12));
    if (this.teaTimer <= 0) {
      this.teaTimer = 13 + Math.random() * 5;
      this.dropMilkTea();
    }

    // 3. 暴走「大小姐驾到」全屏自动狂切 + 折扇小分身巡逻切割
    this.cloneTick -= dt;
    const hasClones = (state.helpers[1] || 0) > 0;
    const hasPr = (state.helpers[5] || 0) > 0;
    if (this.cloneTick <= 0 && (fast || hasClones || hasPr)) {
      const idx = this._autoTarget(hasPr);
      if (idx >= 0) {
        const f = this.files[idx];
        this.cloneTick = fast ? .16 : Math.max(.28, 1.05 - (state.helpers[1] || 0) * .04);
        this.bolts.push({
          x1: fast ? this.w * .5 : f.x - 56, y1: fast ? this.h * .85 : f.y - 38,
          x2: fast ? f.x : f.x + 56, y2: fast ? f.y : f.y + 38,
          color: fast ? '#ffd966' : '#9b7bff', life: .2, maxLife: .2,
        });
        const ev = this._damageFile(idx, state, now, fast || (hasPr && f.kind === 'red'));
        if (onEvent) onEvent(ev, true);
      }
    }

    // 4. 更新飞纸物理
    for (let i = this.files.length - 1; i >= 0; i--) {
      const f = this.files[i];
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.vy += (f.def.isTea ? PAPER_GRAVITY / 2 : PAPER_GRAVITY) * dt;
      if (this._playable(f)) f.visibleTime += dt;
      f.rot += f.vrot * dt;
      if (f.hitFlash > 0) f.hitFlash -= dt;

      // 边界轻反弹，保证在屏内好切
      if (f.x < 42) { f.x = 42; f.vx = Math.abs(f.vx) * 0.7; }
      if (f.x > this.w - 42) { f.x = this.w - 42; f.vx = -Math.abs(f.vx) * 0.7; }

      if (f.y > this.h + 90 && f.vy > 0) {
        this.files.splice(i, 1);
        if (f.def.isThreat && onEvent) {
          onEvent({ missedThreat: true, file: f }, false);
        }
      }
    }

    // 5. 更新碎片/印章/火花/飘字/刀光
    for (let i = this.halves.length - 1; i >= 0; i--) {
      const p = this.halves[i];
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 680 * dt; p.rot += p.vrot * dt; p.life -= dt;
      if (p.life <= 0) this.halves.splice(i, 1);
    }
    for (let i = this.stamps.length - 1; i >= 0; i--) {
      this.stamps[i].life -= dt;
      if (this.stamps[i].life <= 0) this.stamps.splice(i, 1);
    }
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 420 * dt; s.life -= dt;
      if (s.life <= 0) this.sparks.splice(i, 1);
    }
    for (let i = this.floats.length - 1; i >= 0; i--) {
      const fl = this.floats[i];
      fl.y += fl.vy * dt; fl.life -= dt;
      if (fl.life <= 0) this.floats.splice(i, 1);
    }
    for (let i = this.bolts.length - 1; i >= 0; i--) {
      this.bolts[i].life -= dt;
      if (this.bolts[i].life <= 0) this.bolts.splice(i, 1);
    }
    for (let i = this.trail.length - 1; i >= 0; i--) {
      this.trail[i].life -= dt;
      if (this.trail[i].life <= 0) this.trail.splice(i, 1);
    }
  }

  /** 绘制 2.5D 透视战场（随阶段进化：豪门闺房 -> 深夜战场 -> 万卡算力殿堂）+ 所有实体特效 */
  draw(ctx, state, tier, t) {
    const { w, h } = this;
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    if (this.shake > 0.2) {
      ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
    }

    // 1. 2.5D 递进国风背景层
    this._drawStageBackdrop(ctx, w, h, tier, t, state.burstLeft > 0);

    // 2. 切开的纸片两半
    for (const p of this.halves) {
      const a = Math.max(0, p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = '#fffdf8';
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      if (p.side < 0) {
        ctx.roundRect(-42, -26, 40, 52, 6);
      } else {
        ctx.roundRect(2, -26, 40, 52, 6);
      }
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // 3. 自动折扇 / 星环激光
    for (const b of this.bolts) {
      const a = Math.max(0, b.life / b.maxLife);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.strokeStyle = b.color;
      ctx.lineWidth = 5 * a + 1.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(b.x1, b.y1);
      ctx.lineTo(b.x2, b.y2);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2 * a;
      ctx.stroke();
      ctx.restore();
    }

    // 4. 红金国风印章
    for (const st of this.stamps) {
      const u = 1 - st.life / st.maxLife;
      const scale = u < 0.18 ? (1.45 - u * 2.5) : 1.0;
      const a = u > 0.65 ? Math.max(0, (1 - u) / 0.35) : 0.95;
      ctx.save();
      ctx.globalAlpha = a;
      ctx.translate(st.x, st.y);
      ctx.rotate(st.rot);
      ctx.scale(scale, scale);
      ctx.fillStyle = 'rgba(20, 12, 26, 0.72)';
      ctx.strokeStyle = st.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(-52, -19, 104, 38, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = st.color;
      ctx.font = '800 16px "Microsoft YaHei", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(st.text, 0, 1);
      ctx.restore();
    }

    // 5. 火花纸屑
    for (const s of this.sparks) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, s.life / s.maxLife);
      ctx.fillStyle = s.color;
      ctx.translate(s.x, s.y);
      ctx.rotate(s.life * 9);
      ctx.fillRect(-s.size * 0.5, -s.size * 0.5, s.size, s.size * 0.65);
      ctx.restore();
    }

    // 6. 可切文件覆盖旧碎片和印章，保持文件名和血量清晰。
    for (const f of this.files) this._drawFileCard(ctx, f, t);

    // 7. 折扇蓝紫鎏金刀光轨迹
    if (this.trail.length >= 2) {
      const wep = WEAPONS[state.weapon] || WEAPONS[0];
      for (let i = 1; i < this.trail.length; i++) {
        const p0 = this.trail[i - 1];
        const p1 = this.trail[i];
        const a = Math.max(0, p1.life / p1.maxLife);
        ctx.save();
        ctx.globalAlpha = a * 0.9;
        ctx.strokeStyle = state.burstLeft > 0 ? '#ffd858' : wep.trailA;
        ctx.lineWidth = (14 + state.weapon * 3) * a;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.stroke();
        ctx.strokeStyle = wep.trailB;
        ctx.lineWidth = 4 * a;
        ctx.stroke();
        ctx.restore();
      }
    }

    // 8. 跳分飘字
    for (const fl of this.floats) {
      const a = Math.max(0, fl.life / fl.maxLife);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.font = fl.big ? '900 24px "Microsoft YaHei", sans-serif' : '800 18px "Microsoft YaHei", sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(12, 8, 28, 0.9)';
      ctx.strokeText(fl.text, fl.x, fl.y);
      ctx.fillStyle = fl.color;
      ctx.fillText(fl.text, fl.x, fl.y);
      ctx.restore();
    }

    ctx.restore();
  }

  _drawStageBackdrop(ctx, w, h, tier, t, isBurst) {
    // 静态月窗在画布下层。不同进度仅叠加天色，避免重复绘制大图。
    ctx.fillStyle = isBurst ? 'rgba(105, 32, 156, .33)' :
      ['rgba(33, 20, 85, .24)', 'rgba(18, 10, 63, .53)', 'rgba(12, 52, 130, .46)'][tier];
    ctx.fillRect(0, 0, w, h);
    if (isBurst || tier === 2) {
      ctx.save();
      ctx.translate(w / 2, h * .20);
      ctx.rotate(t * (isBurst ? 1.1 : .32));
      ctx.strokeStyle = isBurst ? '#ffe699' : '#a2edff';
      ctx.setLineDash([2, 7, 14, 7]);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, Math.min(w, h) * .16, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 飘动金色云纹粒子
    ctx.save();
    ctx.fillStyle = isBurst ? 'rgba(255, 224, 118, 0.55)' : 'rgba(255, 239, 182, 0.7)';
    for (let i = 0; i < 16; i++) {
      const px = ((i * 137.5 + t * (16 + (i % 5) * 6)) % (w + 40)) - 20;
      const py = ((i * 89.3 + Math.sin(t + i) * 24) % (h * 0.78)) + 20;
      ctx.beginPath();
      const r = 2.5 + 2 * Math.sin(t * 2 + i);
      ctx.moveTo(px, py - r * 1.6);
      ctx.lineTo(px + r * .36, py - r * .32);
      ctx.lineTo(px + r, py);
      ctx.lineTo(px + r * .36, py + r * .32);
      ctx.lineTo(px, py + r * 1.6);
      ctx.lineTo(px - r * .36, py + r * .32);
      ctx.lineTo(px - r, py);
      ctx.lineTo(px - r * .36, py - r * .32);
      ctx.fill();
    }
    ctx.restore();
  }

  _drawFileCard(ctx, f, t) {
    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.rotate(f.rot);

    if (f.def.isTea) {
      // 闪耀珍珠奶茶空投！
      const pulse = 1 + Math.sin(t * 9) * 0.08;
      ctx.scale(pulse, pulse);
      const rg = ctx.createRadialGradient(0, 0, 6, 0, 0, 52);
      rg.addColorStop(0, 'rgba(255,216,88,0.68)');
      rg.addColorStop(1, 'rgba(255,216,88,0)');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(0, 0, 52, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#fff7e0';
      ctx.strokeStyle = '#ffae2b';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.roundRect(-28, -32, 56, 64, 14);
      ctx.fill();
      ctx.stroke();

      ctx.font = '34px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('🧋', 0, -4);
      ctx.fillStyle = '#9e4700';
      ctx.font = '800 12px "Microsoft YaHei", sans-serif';
      ctx.fillText('奶茶续命!', 0, 22);
      ctx.restore();
      return;
    }

    const cw = Math.max(112, f.r * 2.52);
    const ch = Math.max(66, f.r * 1.44);
    // 阴影与主体文档卡
    ctx.shadowColor = f.def.isThreat ? 'rgba(255, 43, 85, 0.55)' : 'rgba(10, 6, 26, 0.45)';
    ctx.shadowBlur = f.def.isThreat ? 18 : 10;
    ctx.fillStyle = f.hitFlash > 0 ? '#fff2b8' : '#fffdf8';
    ctx.strokeStyle = f.def.color;
    ctx.lineWidth = f.def.isThreat ? 3.5 : 2.5;
    ctx.beginPath();
    ctx.roundRect(-cw / 2, -ch / 2, cw, ch, 10);
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;

    // 顶部彩条标签
    ctx.fillStyle = f.def.color;
    ctx.beginPath();
    ctx.roundRect(-cw / 2, -ch / 2, cw, 20, [8, 8, 0, 0]);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.font = '800 11px "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(f.def.label, -cw / 2 + 8, -ch / 2 + 10);

    if (f.maxHp > 1) {
      ctx.textAlign = 'right';
      ctx.fillText(`HP ${f.hp}/${f.maxHp}`, cw / 2 - 8, -ch / 2 + 10);
    }

    // 职场爆笑文件名（限制最大宽度，防止超窄屏贴边）
    ctx.fillStyle = '#241b38';
    ctx.font = '700 12px "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center';
    const shortName = f.name.length > 10 ? f.name.slice(0, 9) + '…' : f.name;
    ctx.fillText(shortName, 0, 5, cw - 18);

    // 迷你文档内容线条装饰
    ctx.fillStyle = f.def.accent;
    ctx.fillRect(-cw / 2 + 10, 18, cw * 0.62, 4);
    ctx.fillRect(-cw / 2 + 10, 25, cw * 0.42, 4);

    ctx.restore();
  }
}
