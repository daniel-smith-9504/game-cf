/* ===========================================================
   iOS · lib/core.js —— 命名空间、应用注册、弹簧动画、手势识别、小工具
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.ios = OSSim.ns.ios || {};
  const U = OSSim.u;

  /* ---------- 应用注册（数据化定义，和外壳解耦） ----------
     NS.defineApp({ id, name, icon, category, statusBar:'auto'|'light'|'dark', bg, shortcuts:[{title, icon, action}],
                    render(view, api) → { onShow(params), onHide(), onAction(action), onTerminate() } }) */
  NS.apps = NS.apps || [];
  NS.defineApp = function (def) {
    const i = NS.apps.findIndex(a => a.id === def.id);
    if (i >= 0) NS.apps[i] = def; else NS.apps.push(def);
    return def;
  };
  NS.app = id => NS.apps.find(a => a.id === id);

  /* ---------- 弹簧动画 ----------
     spring({ from, to, velocity(单位/秒), response(秒), damping(阻尼比), onUpdate(x, v), onDone })
     → { stop(), promise, value }   response/damping 与 SwiftUI .spring(response:dampingFraction:) 含义一致 */
  function spring(o) {
    let x = o.from, v = o.velocity || 0;
    const to = o.to;
    const resp = Math.max(0.05, o.response || 0.5), zeta = o.damping == null ? 0.86 : o.damping;
    const k = Math.pow(2 * Math.PI / resp, 2), c = 4 * Math.PI * zeta / resp;
    const range = Math.abs(to - o.from) || 1;
    let raf = 0, last = 0, stopped = false, resolve;
    const promise = new Promise(r => { resolve = r; });
    if (NS.reduceMotion || o.instant) {
      x = to; v = 0; o.onUpdate && o.onUpdate(x, 0); stopped = true; o.onDone && o.onDone(); resolve(true);
      return { stop() {}, promise, get value() { return x; }, get velocity() { return 0; } };
    }
    function frame(now) {
      if (stopped) return;
      if (!last) last = now - 16;
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000)); last = now;
      const n = Math.ceil(dt / (1 / 300)), hh = dt / n;
      for (let i = 0; i < n; i++) { const a = -k * (x - to) - c * v; v += a * hh; x += v * hh; }
      if (Math.abs(x - to) < range * 0.0008 && Math.abs(v) < range * 0.02) {
        x = to; v = 0; stopped = true; o.onUpdate && o.onUpdate(x, 0); o.onDone && o.onDone(); resolve(true); return;
      }
      o.onUpdate && o.onUpdate(x, v);
      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);
    return {
      stop() { if (!stopped) { stopped = true; cancelAnimationFrame(raf); resolve(false); } },
      promise, get value() { return x; }, get velocity() { return v; }
    };
  }
  NS.spring = spring;

  /* 简单补间（有固定时长的动画用），ease = 'out' | 'inout' | fn */
  function tween(o) {
    const dur = NS.reduceMotion ? 1 : (o.duration || 300);
    const ease = typeof o.ease === 'function' ? o.ease : o.ease === 'inout' ? (t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2) : (t => 1 - Math.pow(1 - t, 3));
    let raf = 0, t0 = 0, stopped = false, resolve;
    const promise = new Promise(r => { resolve = r; });
    function frame(now) {
      if (stopped) return;
      if (!t0) t0 = now;
      const t = Math.min(1, (now - t0) / dur);
      o.onUpdate(o.from + (o.to - o.from) * ease(t));
      if (t >= 1) { stopped = true; o.onDone && o.onDone(); resolve(true); return; }
      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);
    return { stop() { if (!stopped) { stopped = true; cancelAnimationFrame(raf); resolve(false); } }, promise };
  }
  NS.tween = tween;

  /* 橡皮筋阻尼（拖过边界时） */
  NS.rubberBand = function (x, min, max, dim) {
    dim = dim || 400;
    const f = d => (1 - 1 / (Math.abs(d) * 0.55 / dim + 1)) * dim;
    if (x < min) return min - f(min - x);
    if (x > max) return max + f(x - max);
    return x;
  };

  /* ---------- 手势识别 ----------
     const G = NS.gestures(ctx, root)
     G.pan(el, { axis:'x'|'y'|'any', dir:'up'|'down'|'left'|'right', filter(e, p), threshold, mouseOnly,
                 start(p, e) → false 拒绝, move(p, e), end(p, e), tap(p, e), cancel() })
     p = { x, y, dx, dy, sx, sy, vx, vy(px/s), t }  坐标为外壳根元素内的逻辑像素
     同一指针只允许一个识别器"认领"：越深的元素越先有机会（pointerdown 冒泡顺序）
     返回解绑函数 */
  NS.gestures = function (ctx, root) {
    const claims = Object.create(null);
    let suppressUntil = 0;
    ctx.listen(root, 'click', e => {
      if (performance.now() < suppressUntil) { e.stopPropagation(); e.preventDefault(); }
    }, true);
    function scale() { return (OSSim.screen && OSSim.screen.scale) || 1; }
    function pan(el, o) {
      const thr = o.threshold == null ? 7 : o.threshold;
      function down(e) {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        if (o.mouseOnly && e.pointerType !== 'mouse') return;
        const sc = scale();
        const rr = root.getBoundingClientRect();
        const pt = ev => ({ x: (ev.clientX - rr.left) / sc, y: (ev.clientY - rr.top) / sc });
        const s = pt(e);
        const p0 = { x: s.x, y: s.y, dx: 0, dy: 0, sx: s.x, sy: s.y, vx: 0, vy: 0, t: 0 };
        if (o.filter && !o.filter(e, p0)) return;
        const id = e.pointerId, tok = {};
        let state = 0; // 0 待定 1 进行 -1 放弃
        const t0 = performance.now();
        const samples = [{ x: s.x, y: s.y, t: t0 }];
        const mk = ev => {
          const c = pt(ev), now = performance.now();
          samples.push({ x: c.x, y: c.y, t: now });
          while (samples.length > 2 && now - samples[0].t > 90) samples.shift();
          const a = samples[0], dt = Math.max(1, now - a.t);
          return { x: c.x, y: c.y, dx: c.x - s.x, dy: c.y - s.y, sx: s.x, sy: s.y, vx: (c.x - a.x) / dt * 1000, vy: (c.y - a.y) / dt * 1000, t: now - t0 };
        };
        const finish = () => {
          window.removeEventListener('pointermove', mv);
          window.removeEventListener('pointerup', up);
          window.removeEventListener('pointercancel', up);
          if (claims[id] === tok) delete claims[id];
        };
        const mv = ev => {
          if (ev.pointerId !== id) return;
          const p = mk(ev);
          if (state === 0) {
            if (claims[id] && claims[id] !== tok) { state = -1; finish(); return; }
            const adx = Math.abs(p.dx), ady = Math.abs(p.dy);
            if (adx < thr && ady < thr) return;
            let ok = true;
            if (o.axis === 'x' && adx < ady * 1.15) ok = false;
            if (o.axis === 'y' && ady < adx * 1.15) ok = false;
            if (o.dir === 'up' && p.dy > -thr * 0.7) ok = false;
            if (o.dir === 'down' && p.dy < thr * 0.7) ok = false;
            if (o.dir === 'left' && p.dx > -thr * 0.7) ok = false;
            if (o.dir === 'right' && p.dx < thr * 0.7) ok = false;
            if (!ok || (o.start && o.start(p, e) === false)) { state = -1; finish(); return; }
            state = 1; claims[id] = tok;
            try { if (el.setPointerCapture && ev.pointerType !== 'mouse') el.setPointerCapture(id); } catch (err) {}
          }
          if (state === 1) { if (ev.cancelable) ev.preventDefault(); o.move && o.move(p, ev); }
        };
        const up = ev => {
          if (ev.pointerId !== id) return;
          finish();
          if (state === 1) {
            const p = mk(ev);
            // 抬手前停顿过久时速度归零
            const lastT = samples[samples.length - 2] ? samples[samples.length - 2].t : 0;
            if (performance.now() - lastT > 80) { p.vx = 0; p.vy = 0; }
            suppressUntil = performance.now() + 400;
            if (ev.type === 'pointercancel' && o.cancel) o.cancel(p, ev); else o.end && o.end(p, ev);
          } else if (state === 0 && ev.type === 'pointerup' && o.tap) o.tap(mk(ev), ev);
        };
        window.addEventListener('pointermove', mv, { passive: false });
        window.addEventListener('pointerup', up);
        window.addEventListener('pointercancel', up);
        if (o.prevent) e.preventDefault();
      }
      el.addEventListener('pointerdown', down);
      return () => el.removeEventListener('pointerdown', down);
    }
    /* 鼠标拖动滚动（桌面浏览器里模拟手指滑动列表），带惯性和边缘回弹 */
    function mouseScroll() {
      pan(root, {
        axis: 'any', mouseOnly: true, threshold: 6,
        filter(e) {
          if (e.target.closest('input, textarea, [contenteditable="true"], .ios-noscrolldrag')) return false;
          return !!e.target.closest('.ios-scroll, .ios-hscroll');
        },
        start(p, e) {
          let n = e.target;
          const horiz = Math.abs(p.dx) > Math.abs(p.dy);
          while (n && n !== root) {
            if (n.classList && (horiz ? n.classList.contains('ios-hscroll') : n.classList.contains('ios-scroll'))) {
              const can = horiz ? n.scrollWidth > n.clientWidth + 1 : n.scrollHeight > n.clientHeight + 1;
              if (can) break;
            }
            n = n.parentNode;
          }
          if (!n || n === root) return false;
          this._el = n; this._h = horiz;
          this._s0 = horiz ? n.scrollLeft : n.scrollTop;
          if (this._anim) this._anim.stop();
          n.style.scrollSnapType = 'none';
          n.classList.add('ios-dragging');
        },
        move(p) {
          const n = this._el, h = this._h;
          const max = h ? n.scrollWidth - n.clientWidth : n.scrollHeight - n.clientHeight;
          const want = this._s0 - (h ? p.dx : p.dy);
          const clamped = U.clamp(want, 0, max);
          if (h) n.scrollLeft = clamped; else n.scrollTop = clamped;
          const over = want - clamped;
          const ov = over ? NS.rubberBand(want, 0, max, 300) - (over > 0 ? max : 0) : 0;
          n.style.transform = '';
          const inner = n.firstElementChild;
          if (inner && !n.hasAttribute('data-norubber')) inner.style.transform = ov ? (h ? 'translateX(' : 'translateY(') + (-ov) + 'px)' : '';
          this._ov = ov;
        },
        end(p) {
          const n = this._el, h = this._h;
          n.classList.remove('ios-dragging');
          const inner = n.firstElementChild;
          const v = -(h ? p.vx : p.vy);
          const snapType = n.getAttribute('data-snap');
          if (this._ov && inner) {
            const ov = this._ov;
            spring({ from: ov, to: 0, response: 0.4, damping: 1, onUpdate: x => { inner.style.transform = x ? (h ? 'translateX(' : 'translateY(') + (-x) + 'px)' : ''; } });
          }
          if (snapType) { n.style.scrollSnapType = ''; if (Math.abs(v) > 200) n.scrollBy({ [h ? 'left' : 'top']: Math.sign(v) * 60, behavior: 'smooth' }); return; }
          n.style.scrollSnapType = '';
          if (Math.abs(v) < 60) return;
          // 惯性：指数衰减
          let vel = v, last = performance.now(), stopped = false;
          const self = this;
          const step = now => {
            if (stopped) return;
            const dt = (now - last) / 1000; last = now;
            vel *= Math.pow(0.0035, dt); // 衰减系数
            const before = h ? n.scrollLeft : n.scrollTop;
            if (h) n.scrollLeft += vel * dt; else n.scrollTop += vel * dt;
            const after = h ? n.scrollLeft : n.scrollTop;
            if (Math.abs(vel) < 20 || before === after) { stopped = true; return; }
            requestAnimationFrame(step);
          };
          requestAnimationFrame(step);
          self._anim = { stop() { stopped = true; } };
        }
      });
    }
    return { pan, mouseScroll };
  };

  /* ---------- 小工具 ---------- */
  NS.haptic = function (ms) { try { if (navigator.vibrate && navigator.userActivation && navigator.userActivation.hasBeenActive) navigator.vibrate(ms || 8); } catch (e) {} };
  NS.fmtTime = function (d, sec) { return d.getHours() + ':' + U.pad(d.getMinutes()) + (sec ? ':' + U.pad(d.getSeconds()) : ''); };
  NS.fmtDur = function (ms, opt) {
    ms = Math.max(0, ms);
    const t = Math.floor(ms / 1000), h = Math.floor(t / 3600), m = Math.floor(t / 60) % 60, s = t % 60;
    if (opt === 'cs') { const cs = Math.floor(ms / 10) % 100; return U.pad(Math.floor(t / 60)) + ':' + U.pad(s) + '.' + U.pad(cs); }
    return (h ? h + ':' + U.pad(m) : m) + ':' + U.pad(s);
  };
  /* "今天 09:41" / "昨天" / "星期二" / "2026/11/3"（信息、邮件列表那种时间） */
  NS.relTime = function (ts, now) {
    now = now || Date.now();
    const d = new Date(ts), n = new Date(now);
    const day = x => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
    const diff = Math.round((day(n) - day(d)) / 864e5);
    if (diff === 0) return U.pad(d.getHours()) + ':' + U.pad(d.getMinutes());
    if (diff === 1) return '昨天';
    if (diff < 7) return U.WD_L[d.getDay()];
    return d.getFullYear() + '/' + (d.getMonth() + 1) + '/' + d.getDate();
  };
  /* 通知时间：现在 / 5分钟前 / 2小时前 / 昨天 / 星期二 */
  NS.notifTime = function (ts) {
    const m = Math.floor((Date.now() - ts) / 60e3);
    if (m < 1) return '现在';
    if (m < 60) return m + '分钟前';
    if (m < 360) return Math.floor(m / 60) + '小时前';
    return NS.relTime(ts);
  };
  /* 根据名字生成联系人头像底色（iOS 通讯录那种灰渐变 + 首字） */
  NS.avatarHTML = function (name, size, opt) {
    opt = opt || {};
    const ch = String(name || '?').trim().slice(-2, name && /[一-龥]/.test(name) ? undefined : 1) || '?';
    const txt = /[一-龥]/.test(name || '') ? String(name).slice(-1) : String(name || '?').split(/\s+/).map(s => s[0]).join('').slice(0, 2).toUpperCase();
    const pal = opt.color ? [opt.color, opt.color] : ['#a5abb8', '#858994'];
    const fs = Math.round(size * (txt.length > 1 ? 0.4 : 0.46));
    return '<div class="ios-avatar" style="width:' + size + 'px;height:' + size + 'px;font-size:' + fs + 'px;background:linear-gradient(180deg,' + pal[0] + ',' + pal[1] + ')">' + U.esc(txt || ch) + '</div>';
  };
  NS.hash = function (s) { let h = 2166136261; s = String(s); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
})();

/* 菊花转圈 HTML（UIActivityIndicatorView），各处共用 */
(function () {
  'use strict';
  const NS = OSSim.ns.ios;
  NS.spinnerHTML = function (size, color) {
    let s = '';
    for (let i = 0; i < 8; i++) s += '<i style="transform:rotate(' + (i * 45) + 'deg);animation-delay:' + (-1 + i / 8).toFixed(3) + 's"></i>';
    return '<span class="ios-spinner" style="width:' + (size || 20) + 'px;height:' + (size || 20) + 'px;color:' + (color || 'var(--ios-label2)') + '">' + s + '</span>';
  };
})();
