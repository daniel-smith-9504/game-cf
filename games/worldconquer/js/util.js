'use strict';
/* ============ 通用工具：随机数 / 数学 / DOM / 存档 / 音效 ============ */

// 确定性随机数（mulberry32），保证每关地图固定
function mulberry32(seed) {
  let t = seed >>> 0;
  return function () {
    t += 0x6D2B79F5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const dist2d = (x1, y1, x2, y2) => Math.hypot(x2 - x1, y2 - y1);

function $(sel, root) { return (root || document).querySelector(sel); }
function $all(sel, root) { return Array.from((root || document).querySelectorAll(sel)); }

/* ---------------- 存档 ---------------- */
const Save = {
  data: null,
  // 补全缺省字段（旧本地档 / 云端档都可能缺字段）
  normalize(d) {
    d = d || {};
    if (d.unlocked == null) d.unlocked = 0;
    if (!d.stars) d.stars = {};
    if (!d.seen) d.seen = {};
    if (d.muted == null) d.muted = false;
    if (d.pts == null) d.pts = 0;      // 升级点
    if (!d.upg) d.upg = {};             // 升级等级
    if (!d.followed) d.followed = false; // 是否已关注UP主
    if (!d.bestFinal) d.bestFinal = 0;    // 终局关最快通关用时（秒）
    if (!d.endlessBest) d.endlessBest = 0; // 无尽远征最深层数
    if (!d.endlessFloor || d.endlessFloor < 1) d.endlessFloor = 1; // 无尽远征当前进度层（下次继续）
    if (!d.endlessRelics) d.endlessRelics = {}; // 远征遗物 {id: 次数}（随进度层走，结束远征清零）
    if (d.ratio == null) d.ratio = 0.5;   // 出兵比例
    if (d.patterns == null) d.patterns = false; // 无障碍：花纹区分阵营
    if (!d.savedAt) d.savedAt = 0;        // 最近一次写入时间戳（云端合并用）
    return d;
  },
  load() {
    try { this.data = JSON.parse(localStorage.getItem('qdp_save_v1')) || {}; }
    catch (e) { this.data = {}; }
    return this.normalize(this.data);
  },
  save() {
    this.data.savedAt = Date.now();
    try { localStorage.setItem('qdp_save_v1', JSON.stringify(this.data)); } catch (e) {}
    // 异步落一份到 Toy 云存档（防抖合并写）；无 Toy 环境时静默跳过。
    // 注意 Toy 是 const 全局绑定（不在 window 上），且 toy.js 晚于本文件加载
    if (typeof Toy !== 'undefined' && Toy.scheduleCloudPush) Toy.scheduleCloudPush();
  },
};

/* ---------------- 颜色 ---------------- */
function hexToRgb(hex) {
  const h = hex.replace('#', '');
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}
function mixColor(c1, c2, t) {
  const a = hexToRgb(c1), b = hexToRgb(c2);
  const r = Math.round(lerp(a[0], b[0], t));
  const g = Math.round(lerp(a[1], b[1], t));
  const bl = Math.round(lerp(a[2], b[2], t));
  return `rgb(${r},${g},${bl})`;
}
const tint = (hex, t) => mixColor(hex, '#ffffff', t);

/* ---------------- 音效（WebAudio 程序合成，无素材） ---------------- */
const Sfx = {
  ctx: null, master: null,
  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
    return true;
  },
  tone(freq, dur, type, vol, slideTo, delay) {
    if (Save.data.muted || !this.ensure()) return;
    const t0 = this.ctx.currentTime + (delay || 0);
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
    g.gain.setValueAtTime(vol || 0.15, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    o.connect(g); g.connect(this.master);
    o.start(t0); o.stop(t0 + dur + 0.02);
  },
  play(name) {
    // 同名冷却：混战时每秒几十次 hit 会拖垮音频线程，节流到可感知范围
    const cd = { hit: 90, send: 60, capture: 80 }[name] || 0;
    if (cd) {
      const now = performance.now();
      this._last = this._last || {};
      if (now - (this._last[name] || 0) < cd) return;
      this._last[name] = now;
    }
    switch (name) {
      case 'click': this.tone(700, 0.05, 'square', 0.06, 900); break;
      case 'send': this.tone(340, 0.14, 'square', 0.08, 90); break;
      case 'hit': this.tone(220, 0.08, 'triangle', 0.12, 140); break;
      case 'capture':
        this.tone(620, 0.09, 'sine', 0.14);
        this.tone(930, 0.12, 'sine', 0.14, null, 0.07);
        break;
      case 'skill': this.tone(420, 0.22, 'triangle', 0.15, 1250); break;
      case 'lose': [420, 320, 230].forEach((f, i) => this.tone(f, 0.22, 'sawtooth', 0.09, f * 0.8, i * 0.16)); break;
      case 'win': [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.16, 'triangle', 0.14, null, i * 0.12)); break;
      case 'star': this.tone(1200, 0.18, 'sine', 0.12, 1800); break;
    }
  },
};
