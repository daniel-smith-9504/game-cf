/* ===========================================================
   OSSim 内核 · touch.js —— 桌面系统的触屏模式（类 ToDesk 的"触屏模式"，不做指针/触控板模式）
   何时启用（只对 form === 'desktop' 的系统，由 runtime.makeDesktopScreen 调 OSSim.touch.attach）：
     · URL 参数 touch=1 强制开、touch=0 强制关（参数会传给虚拟机里的下一层）
     · 否则：纯触屏设备（有触点且没有任何精确指针）或主指针是粗指针 → 开；电脑/带触屏的笔记本 → 关（行为完全不变）
     · 虚拟机里：上一层是触屏模式的桌面系统 → 本层 'lite'（只做手势转换，不显示悬浮球、不缩放，捏合交给最外层）；
       上一层是手机/平板系统（或不在触屏模式）→ 本层 'full'
   'full'：桌面逻辑分辨率固定为横屏（高 680～900，宽 = 高 × 屏幕长边/短边，至少 1000），转屏只重新缩放；
           画面可捏合放大 1×～4× 并平移，OSSim.screen.scale = 适应比例 × 放大倍数
   手势：单指轻点=左键 · 快速点两下=双击 · 长按 500ms=右键 · 按住拖动=左键拖动 · 双指捏合=缩放/平移 ·
         双指滑动=滚轮 · 双指轻点=右键 · 放大后拖到边缘自动平移
   API：OSSim.touch.mode ('off'|'full'|'lite')  .view.{zoom, reset(), panBy(), pinchStart/Move/End}  .top()
        .ev（合成事件，touch-events.js） .keys（键盘，touch-keys.js） .ui（悬浮球等，touch-ui.js）
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  const T = OSSim.touch = OSSim.touch || {};
  const P = new URLSearchParams(location.search);
  const NEST = Math.max(0, parseInt(P.get('nest') || '0', 10) || 0);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const mm = q => { try { return matchMedia(q).matches; } catch (e) { return false; } };
  const SLOP = 10, LONG = 500, DTAP_MS = 330, DTAP_PX = 30, EDGE = 30;

  T.mode = 'off';
  T.deviceTouch = () => (navigator.maxTouchPoints > 0 && !mm('(any-pointer: fine)')) || mm('(pointer: coarse)');
  T.wanted = function () { const p = P.get('touch'); return p === '0' ? false : p === '1' ? true : T.deviceTouch(); };
  function parentT() {
    if (!NEST || window.parent === window) return null;
    try { return (window.parent.OSSim && window.parent.OSSim.touch) || null; } catch (e) { return null; }
  }
  T.decide = function () {
    if (!T.wanted()) return 'off';
    const pt = parentT();
    return pt && (pt.mode === 'full' || pt.mode === 'lite') ? 'lite' : 'full';
  };
  /* 最近的 'full' 控制器（自己或外层）：悬浮球、缩放、右键模式、粘滞键都以它为准 */
  T.top = function () {
    if (T.mode === 'full') return T;
    if (T.mode !== 'lite') return null;
    let w = window;
    while (w.parent && w.parent !== w) {
      let t = null;
      try { w = w.parent; t = w.OSSim && w.OSSim.touch; } catch (e) { return null; }
      if (!t || t.mode === 'off') return null;
      if (t.mode === 'full') return t;
    }
    return null;
  };
  T.takeRightOnce = () => !!(T.ui && T.ui.takeRightOnce && T.ui.takeRightOnce());
  /* 本窗口的视口坐标 → 最外层 full 窗口的视口坐标（穿过各层虚拟机 iframe） */
  function toTop(x, y, top) {
    let w = window;
    while (top && w.OSSim && w.OSSim.touch !== top) {
      const fe = w.frameElement;
      if (!fe) break;
      const r = fe.getBoundingClientRect(), k = fe.offsetWidth ? r.width / fe.offsetWidth : 1;
      x = r.left + (fe.clientLeft + x) * k; y = r.top + (fe.clientTop + y) * k;
      w = w.parent;
    }
    return { x, y };
  }

  /* ================= 画面：固定横屏逻辑分辨率 + 缩放平移 ================= */
  let app = null, el = null, emit = null, params = null;
  const V = { LW: 0, LH: 0, fit: 1, z: 1, ox: 0, oy: 0, vw: 0, vh: 0, stable: null, p: null };
  function visH() { const vv = window.visualViewport; return vv ? Math.min(window.innerHeight, Math.round(vv.height)) : window.innerHeight; }
  function clampPan() {
    const s = V.fit * V.z, cw = V.LW * s, ch = V.LH * s;
    V.ox = cw <= V.vw + 0.5 ? (V.vw - cw) / 2 : clamp(V.ox, V.vw - cw, 0);
    V.oy = ch <= V.vh + 0.5 ? (V.vh - ch) / 2 : clamp(V.oy, V.vh - ch, 0);
  }
  function apply() {
    const s = V.fit * V.z, scr = OSSim.screen;
    Object.assign(el.style, { width: V.LW + 'px', height: V.LH + 'px', left: '0px', top: '0px', transform: 'translate(' + V.ox.toFixed(2) + 'px,' + V.oy.toFixed(2) + 'px) scale(' + s + ')' });
    scr.w = V.LW; scr.h = V.LH; scr.scale = s;
  }
  function layout() {
    const VW = window.innerWidth, VH = visH();
    if (!V.LW) {
      const fw = +params.get('w') || 0, fh = +params.get('h') || 0;
      if (fw && fh) { V.LW = fw; V.LH = fh; }
      else {
        const lo = Math.max(VW, VH) || 1000, sh = Math.min(VW, VH) || 620;
        V.LH = Math.round(clamp(sh, 680, 900));
        V.LW = Math.max(1000, Math.round(V.LH * lo / sh));
      }
    }
    // 输入法弹出：宽度不变、高度变小 → 适应比例不变（可以平移看下面），收起后复原
    let fh = VH;
    if (V.stable && Math.abs(V.stable.w - VW) < 2 && VH < V.stable.h) fh = V.stable.h; else V.stable = { w: VW, h: VH };
    const first = !V.vw, s0 = V.fit * V.z;
    const cx = first ? 0 : (V.vw / 2 - V.ox) / s0, cy = first ? 0 : (V.vh / 2 - V.oy) / s0;
    V.vw = VW; V.vh = VH;
    const fit = Math.min(VW / V.LW, fh / V.LH), changed = first || Math.abs(fit - V.fit) > 1e-6;
    V.fit = fit;
    if (!first) { const s = fit * V.z; V.ox = VW / 2 - cx * s; V.oy = VH / 2 - cy * s; }
    clampPan(); apply();
    if (fh !== VH) revealFocus();
    if (changed && emit) emit('resize', { w: V.LW, h: V.LH, scale: OSSim.screen.scale });
    if (T.ui && T.mode === 'full') T.ui.relayout();
  }
  /* 输入法挡住了正在输入的框：把画面往上推 */
  function revealFocus() {
    let a = document.activeElement;
    if (!a || a === document.body || !el.contains(a)) return;
    const r = a.getBoundingClientRect(), vv = window.visualViewport, bottom = vv ? vv.offsetTop + vv.height : V.vh;
    if (r.bottom > bottom - 12) view.panBy(0, -(r.bottom - bottom + 24));
  }
  const view = T.view = {
    get zoom() { return V.z; },
    pinchStart(cx, cy) { const s = V.fit * V.z; V.p = { lx: (cx - V.ox) / s, ly: (cy - V.oy) / s, z0: V.z }; el.classList.remove('ossim-touch-anim'); },
    pinchMove(cx, cy, ratio) {
      if (!V.p) return;
      V.z = clamp(V.p.z0 * ratio, 1, 4);
      const s = V.fit * V.z;
      V.ox = cx - V.p.lx * s; V.oy = cy - V.p.ly * s;
      clampPan(); apply();
      T.ui && T.ui.zoomLabel(V.z);
    },
    pinchEnd() { V.p = null; if (V.z < 1.04 && V.z !== 1) { V.z = 1; clampPan(); apply(); T.ui && T.ui.zoomLabel(1); } },
    panBy(dx, dy) { const ox = V.ox, oy = V.oy; V.ox += dx; V.oy += dy; clampPan(); apply(); return Math.abs(V.ox - ox) > 0.01 || Math.abs(V.oy - oy) > 0.01; },
    reset(anim) {
      if (anim) { el.classList.add('ossim-touch-anim'); setTimeout(() => el && el.classList.remove('ossim-touch-anim'), 260); }
      V.z = 1; clampPan(); apply();
      T.ui && T.ui.zoomLabel(1);
    },
    state: () => ({ LW: V.LW, LH: V.LH, fit: V.fit, zoom: V.z, ox: V.ox, oy: V.oy })
  };

  /* ================= 手势识别 ================= */
  const pts = new Map();          // identifier → { x, y, sx, sy }
  let g = null, lastTap = null, edgeRaf = 0, inert = 0, acc = null, wheelMode = null;
  const dist = (a, b) => Math.hypot(b.x - a.x, b.y - a.y);
  const mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
  function firstTwo() { const it = pts.values(); return [it.next().value, it.next().value]; }

  function onStart(e) {
    if (e.cancelable) e.preventDefault();
    T.lastTouch = performance.now();
    stopInertia();
    for (const t of Array.from(e.changedTouches)) pts.set(t.identifier, { x: t.clientX, y: t.clientY, sx: t.clientX, sy: t.clientY });
    if (!g) { if (pts.size === 1) startOne(); else startTwo(); return; }
    if ((g.k === 'one' || g.k === 'drag' || g.k === 'long' || g.k === 'pan') && pts.size >= 2) {
      if (g.k === 'drag') { const p = pts.get(g.id); stopEdge(); T.ev.up(p ? p.x : g.sx, p ? p.y : g.sy); }
      clearOne();
      startTwo();
    }
  }
  function onMove(e) {
    if (e.cancelable) e.preventDefault();
    for (const t of Array.from(e.changedTouches)) { const p = pts.get(t.identifier); if (p) { p.x = t.clientX; p.y = t.clientY; } }
    if (!g) return;
    if (g.k === 'one') {
      const p = pts.get(g.id);
      if (!p || Math.hypot(p.x - g.sx, p.y - g.sy) <= SLOP) return;
      clearOne(); lastTap = null;
      T.ev.hover(g.sx, g.sy);
      if (T.ev.down(g.sx, g.sy, 0, 1)) { g.k = 'drag'; T.ev.move(p.x, p.y); startEdge(); }
      else { g.k = 'pan'; g.px = p.x; g.py = p.y; }         // 从黑边开始：放大时单指平移画面
    } else if (g.k === 'drag') { const p = pts.get(g.id); if (p) T.ev.move(p.x, p.y); }
    else if (g.k === 'pan') { const p = pts.get(g.id); if (p && T.mode === 'full') { view.panBy(p.x - g.px, p.y - g.py); g.px = p.x; g.py = p.y; } }
    else if (g.k === 'two') twoMove();
  }
  function onEnd(e) {
    if (e.cancelable) e.preventDefault();
    T.lastTouch = performance.now();
    const cancel = e.type === 'touchcancel';
    let mine = null;
    for (const t of Array.from(e.changedTouches)) {
      const p = pts.get(t.identifier);
      if (p) { p.x = t.clientX; p.y = t.clientY; if (g && t.identifier === g.id) mine = p; }
      pts.delete(t.identifier);
    }
    if (!g) return;
    if (g.k === 'one' && mine) { clearOne(); if (!cancel) tap(g.sx, g.sy); g = null; }
    else if (g.k === 'drag' && mine) { stopEdge(); T.ev.up(mine.x, mine.y); g = null; }
    else if ((g.k === 'long' || g.k === 'pan') && mine) g = null;
    else if (g.k === 'two' && pts.size < 2) { twoEnd(cancel); g = null; }
    if (!g && pts.size) g = { k: 'rest' };          // 还有手指没抬起：等全部抬起再开始新手势
    if (!pts.size && g && g.k === 'rest') g = null;
  }

  function startOne() {
    const [id, p] = pts.entries().next().value;
    g = { k: 'one', id, sx: p.x, sy: p.y, timer: setTimeout(longFire, LONG), ring: T.ui ? T.ui.ring(p.x, p.y) : null };
  }
  function clearOne() {
    if (!g) return;
    clearTimeout(g.timer); g.timer = null;
    if (g.ring) { g.ring.cancel(); g.ring = null; }
  }
  function longFire() {
    if (!g || g.k !== 'one') return;
    g.k = 'long'; g.timer = null;
    if (g.ring) { g.ring.done(); g.ring = null; }
    try { if (navigator.vibrate) navigator.vibrate(25); } catch (e) {}
    lastTap = null;
    T.ev.rightClick(g.sx, g.sy);
  }
  function tap(x, y) {
    const now = performance.now();
    let n = 1;
    if (lastTap && now - lastTap.t < DTAP_MS && Math.hypot(x - lastTap.x, y - lastTap.y) < DTAP_PX) {
      n = lastTap.n >= 3 ? 1 : lastTap.n + 1;
      if (n > 1) { x = lastTap.x; y = lastTap.y; }          // 第二下对准第一下的位置，保证双击落在同一个目标上
    }
    const top = T.top();
    if (top && top.takeRightOnce()) { lastTap = null; if (T.ui) T.ui.ripple(x, y, true); T.ev.rightClick(x, y); return; }
    if (T.ui) T.ui.ripple(x, y);
    T.ev.click(x, y, n);
    lastTap = { t: now, x, y, n };
  }

  function startTwo() {
    const [a, b] = firstTwo();
    if (!a || !b) return;
    g = { k: 'two', d0: dist(a, b), c0: mid(a, b), t0: performance.now(), m: null, moved: false, lc: null, lt: 0, v: { x: 0, y: 0 }, top: null, dp: 1 };
    wheelMode = null;
    T.ev.wheelEnd();
  }
  function twoMove() {
    const [a, b] = firstTwo();
    if (!a || !b) return;
    const d = dist(a, b), c = mid(a, b);
    if (dist(c, g.c0) > 8 || Math.abs(d - g.d0) > 8) g.moved = true;
    if (!g.m) {
      if (Math.abs(d - g.d0) > 24) {
        const top = T.top();
        if (top && top.view) {
          g.m = 'pinch'; g.top = top;
          const ta = toTop(a.x, a.y, top), tb = toTop(b.x, b.y, top), tc = mid(ta, tb);
          g.dp = dist(ta, tb) || 1;
          top.view.pinchStart(tc.x, tc.y);
        } else g.m = 'none';
      } else if (dist(c, g.c0) > 12) { g.m = 'scroll'; g.lc = c; g.lt = performance.now(); }
    }
    if (g.m === 'pinch') {
      const ta = toTop(a.x, a.y, g.top), tb = toTop(b.x, b.y, g.top), tc = mid(ta, tb);
      g.top.view.pinchMove(tc.x, tc.y, dist(ta, tb) / g.dp);
    } else if (g.m === 'scroll') {
      const now = performance.now(), dx = c.x - g.lc.x, dy = c.y - g.lc.y, dt = Math.max(1, now - g.lt);
      g.v.x = g.v.x * 0.5 + (dx / dt) * 0.5; g.v.y = g.v.y * 0.5 + (dy / dt) * 0.5;
      g.lc = c; g.lt = now;
      scrollBy(c.x, c.y, dx, dy);
    }
  }
  function twoEnd(cancel) {
    if (g.m === 'pinch') g.top.view.pinchEnd();
    else if (g.m === 'scroll') { if (performance.now() - g.lt > 80) g.v = { x: 0, y: 0 }; startInertia(g.lc, g.v); return; }
    else if (!cancel && !g.moved && performance.now() - g.t0 < 350) {      // 双指轻点 = 右键
      if (T.ui) T.ui.ripple(g.c0.x, g.c0.y, true);
      lastTap = null;
      T.ev.rightClick(g.c0.x, g.c0.y);
    }
    T.ev.wheelEnd();
  }
  /* 双指滑动 → 滚轮（每帧合并一次）；画面放大且手指下没有能滚的东西时，改为平移画面 */
  function scrollBy(x, y, dx, dy) {
    if (!acc) { acc = { x, y, dx: 0, dy: 0 }; requestAnimationFrame(flushScroll); }
    acc.x = x; acc.y = y; acc.dx += dx; acc.dy += dy;
  }
  function flushScroll() {
    const a = acc; acc = null;
    if (!a || (!a.dx && !a.dy) || T.mode === 'off') return;
    const s = OSSim.screen.scale || 1;
    if (wheelMode !== 'pan') {
      const r = T.ev.wheel(a.x, a.y, -a.dx / s, -a.dy / s);
      if (!wheelMode) wheelMode = r ? 'wheel' : (T.mode === 'full' && V.z > 1.001 ? 'pan' : 'wheel');
    }
    if (wheelMode === 'pan') view.panBy(a.dx, a.dy);
  }
  function startInertia(c, v) {
    if (!c || Math.hypot(v.x, v.y) < 0.3) { T.ev.wheelEnd(); return; }
    let vx = v.x, vy = v.y, last = performance.now();
    const step = now => {
      if (!inert) return;
      const dt = Math.min(48, now - last); last = now;
      const k = Math.pow(0.94, dt / 16); vx *= k; vy *= k;
      if (Math.hypot(vx, vy) < 0.03) { stopInertia(); return; }
      scrollBy(c.x, c.y, vx * dt, vy * dt);
      inert = requestAnimationFrame(step);
    };
    inert = requestAnimationFrame(step);
  }
  function stopInertia() { if (inert) { cancelAnimationFrame(inert); inert = 0; T.ev.wheelEnd(); } }
  /* 放大后拖到画面边缘：自动平移 */
  function startEdge() { if (T.mode === 'full' && !edgeRaf) edgeRaf = requestAnimationFrame(edgeTick); }
  function stopEdge() { if (edgeRaf) cancelAnimationFrame(edgeRaf); edgeRaf = 0; }
  function edgeTick() {
    edgeRaf = 0;
    if (!g || g.k !== 'drag') return;
    const p = pts.get(g.id);
    if (p && V.z > 1.001) {
      const sp = 14;
      const vx = p.x < EDGE ? (EDGE - p.x) / EDGE * sp : p.x > V.vw - EDGE ? -(p.x - V.vw + EDGE) / EDGE * sp : 0;
      const vy = p.y < EDGE ? (EDGE - p.y) / EDGE * sp : p.y > V.vh - EDGE ? -(p.y - V.vh + EDGE) / EDGE * sp : 0;
      if ((vx || vy) && view.panBy(vx, vy)) T.ev.move(p.x, p.y);
    }
    edgeRaf = requestAnimationFrame(edgeTick);
  }

  /* ================= 接入 / 卸载（runtime 调用） ================= */
  const TT = ['touchstart', 'touchmove', 'touchend', 'touchcancel'];
  const H = { touchstart: onStart, touchmove: onMove, touchend: onEnd, touchcancel: onEnd };
  /* 返回 full 模式的布局函数（runtime 用它代替默认布局）；lite 返回 null（沿用默认布局）；不启用也返回 null */
  T.attach = function (screenEl, o) {
    T.detach();
    const mode = T.decide();
    if (mode === 'off' || !T.ev) return null;
    T.mode = mode;
    el = screenEl; app = el.parentElement || document.body;
    emit = o && o.emit; params = (o && o.params) || P;
    document.documentElement.classList.add('ossim-touch', 'ossim-touch-' + mode);
    T.ev.install(app);
    TT.forEach(t => app.addEventListener(t, H[t], { passive: false }));
    if (mode !== 'full') return null;
    Object.assign(V, { LW: 0, LH: 0, fit: 1, z: 1, ox: 0, oy: 0, vw: 0, vh: 0, stable: null, p: null });
    if (T.ui) T.ui.install();
    return layout;
  };
  T.detach = function () {
    if (T.mode === 'off') return;
    stopInertia(); stopEdge(); clearOne();
    g = null; lastTap = null; acc = null; pts.clear();
    if (app) TT.forEach(t => app.removeEventListener(t, H[t], { passive: false }));
    T.ev.uninstall();
    if (T.keys) T.keys.uninstall();
    if (T.ui) T.ui.uninstall();
    document.documentElement.classList.remove('ossim-touch', 'ossim-touch-full', 'ossim-touch-lite');
    if (el) el.classList.remove('ossim-touch-anim');
    T.mode = 'off'; el = null; app = null; emit = null;
  };
})();
