/* ===========================================================
   iOS · shell/switcher.js —— 底部横条手势（上滑回主屏 / 上滑停住进多任务 / 左右滑切换应用）+ App 切换器
   sys.homeGesture = { start, move, end }（mount.js 的底部手势区在应用模式下调用）
   sys.switcher = { open(), close(), barDrag }
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ios;
  const U = OSSim.u;
  const lerp = (a, b, t) => a + (b - a) * t;

  NS.switcher = function (sys) {
    const { ctx, G } = sys;
    const A = () => sys.apps;
    const layer = sys.layer('switcher', 'ios-switcher', '<div class="sw-cards"></div>');
    const cardsEl = U.q('.sw-cards', layer);
    const K = 0.64; // 卡片缩放
    let s = 0, items = [], anim = null, open = false;

    /* ---------- 卡片布局 ---------- */
    const W = () => sys.metrics.w, H = () => sys.metrics.h;
    function cardFrame(t) {
      // t = 0 聚焦；t > 0 更早的应用（向左堆叠）；t < 0 更新的（向右飞出）
      const w = W(), h = H();
      const cw = w * K;
      const x = t >= 0 ? w * 0.5 + 18 - t * w * 0.43 - Math.max(0, t - 1) * w * 0.06 : w * 0.5 + 18 - t * w * 0.98;
      const kk = K * (t > 0 ? 1 - Math.min(t, 3) * 0.015 : 1);
      return { cx: x, cy: h * 0.47, W: w * kk, H: h * kk, R: sys.metrics.radius || 40, icon: 0 };
    }
    function layout() {
      items.forEach((it, i) => {
        const t = i - s;
        const f = cardFrame(t);
        if (it.dragY) f.cy += it.dragY;
        A().setFrame(it.inst, f);
        it.inst.el.style.zIndex = String(100 - i);
        it.inst.el.style.opacity = it.dragY && it.dragY < -H() * 0.3 ? String(Math.max(0, 1 + (it.dragY + H() * 0.3) / (H() * 0.4))) : '';
        const hb = it.hit;
        hb.style.transform = 'translate3d(' + (f.cx - f.W / 2) + 'px,' + (f.cy - f.H / 2) + 'px,0)';
        hb.style.width = f.W + 'px'; hb.style.height = f.H + 'px';
        hb.style.zIndex = String(100 - i);
        const lab = it.label;
        lab.style.transform = 'translate3d(' + (f.cx - f.W / 2) + 'px,' + (f.cy - f.H / 2 - 38) + 'px,0)';
        lab.style.opacity = String(U.clamp(1.2 - Math.abs(t + 0.15) * 0.5, 0, 1) * (it.dragY ? 0 : 1));
        lab.style.zIndex = String(100 - i);
      });
    }
    function buildItems() {
      cardsEl.innerHTML = '';
      items = A().order.map(id => A().get(id)).filter(Boolean).map(inst => {
        const hit = U.h('<div class="sw-hit" data-app="' + inst.def.id + '"></div>');
        const label = U.h('<div class="sw-label">' + NS.iconHTML(inst.def.icon || inst.def.id, 30) + '<span>' + U.esc(inst.def.short || inst.def.name) + '</span></div>');
        cardsEl.appendChild(hit); cardsEl.appendChild(label);
        inst.el.classList.add('app-in-switcher');
        return { inst, hit, label, dragY: 0 };
      });
    }
    function setS(v) { s = v; layout(); }
    function snapTo(target, v0) {
      if (anim) anim.stop();
      target = U.clamp(Math.round(target), 0, Math.max(0, items.length - 1));
      return (anim = NS.spring({ from: s, to: target, velocity: v0 || 0, response: 0.45, damping: 1, onUpdate: setS })).promise;
    }

    /* ---------- 打开 / 关闭 ---------- */
    function enter(fromFrame, v0) {
      if (anim) anim.stop();
      A().stopAnim();
      buildItems();
      if (!items.length) { sys.goHome(); return; }
      open = true;
      sys.setMode('switcher');
      layer.classList.add('on');
      sys.home.wallEl.classList.add('wl-switcher');
      A().homeProgress(1);
      A().layer.classList.add('apps-on', 'in-switcher');
      sys.statusbar.setStyle('light'); sys.setHomebarStyle('light');
      const cur = A().current;
      s = 0;
      // 当前应用从手指位置过渡到卡片位置
      const starts = items.map((it, i) => (it.inst === cur && fromFrame) ? fromFrame : null);
      const targets = items.map((it, i) => cardFrame(i));
      items.forEach((it, i) => { if (!starts[i]) { const tf = targets[i]; starts[i] = Object.assign({}, tf, { cx: tf.cx - W() * 0.6 }); } });
      anim = NS.spring({
        from: 0, to: 1, response: 0.42, damping: 0.92,
        onUpdate: p => { items.forEach((it, i) => { A().setFrame(it.inst, A().lerpFrame(starts[i], targets[i], p)); it.inst.el.style.zIndex = String(100 - i); }); },
        onDone: layout
      });
      layout();
      items.forEach((it, i) => A().setFrame(it.inst, starts[i]));
      layer.classList.add('labels-in');
    }
    function leave() {
      open = false;
      layer.classList.remove('on', 'labels-in');
      sys.home.wallEl.classList.remove('wl-switcher');
      A().layer.classList.remove('in-switcher');
      items.forEach(it => { it.inst.el.classList.remove('app-in-switcher'); it.inst.el.style.zIndex = ''; it.inst.el.style.opacity = ''; });
      cardsEl.innerHTML = '';
    }
    /* 从切换器打开某个应用：卡片放大到全屏 */
    function launch(inst) {
      if (anim) anim.stop();
      const from = inst.frame, to = A().fullFrame();
      const others = items.filter(it => it.inst !== inst);
      A().setCurrent(inst);
      A().touchOrder(inst.def.id);
      leave();
      inst.el.classList.add('app-visible');
      others.forEach(it => { it.inst.el.classList.remove('app-visible'); A().clearFrame(it.inst); });
      sys.setMode('app');
      A().show(inst);
      sys.applyChrome();
      sys.emit('app-open', inst.def.id);
      inst.el.classList.add('app-anim');
      anim = NS.spring({ from: 0, to: 1, response: 0.42, damping: 0.95, onUpdate: p => A().setFrame(inst, A().lerpFrame(from, to, p)), onDone: () => { inst.el.classList.remove('app-anim'); A().clearFrame(inst); } });
    }
    /* 关闭切换器回主屏幕 */
    function closeToHome() {
      if (anim) anim.stop();
      const snap = items.map(it => ({ inst: it.inst, from: it.inst.frame }));
      leave();
      A().setCurrent(null);
      sys.setMode('home');
      sys.applyChrome();
      snap.forEach(x => x.inst.el.classList.add('app-visible', 'app-anim'));
      A().layer.classList.add('apps-on');
      anim = NS.spring({
        from: 0, to: 1, response: 0.4, damping: 1,
        onUpdate: p => {
          snap.forEach(x => { const f = Object.assign({}, x.from); f.W *= 1 - 0.25 * p; f.H *= 1 - 0.25 * p; A().setFrame(x.inst, f); x.inst.el.style.opacity = String(1 - p); });
          A().homeProgress(1 - p);
        },
        onDone: () => { snap.forEach(x => { x.inst.el.classList.remove('app-visible', 'app-anim'); x.inst.el.style.opacity = ''; A().clearFrame(x.inst); A().hide(x.inst); }); A().layer.classList.remove('apps-on'); A().homeProgress(0); }
      });
      sys.home.flyIn(1.06);
    }

    /* ---------- 切换器里的手势：横向滚动 / 上划关闭 / 点按 ---------- */
    let dragItem = null, s0 = 0;
    G.pan(layer, {
      axis: 'any', threshold: 6,
      filter: () => open,
      start(p, e) {
        if (anim) anim.stop();
        const hit = e.target.closest('.sw-hit');
        if (Math.abs(p.dy) > Math.abs(p.dx) && p.dy < 0 && hit) {
          dragItem = items.find(it => it.hit === hit); return;
        }
        dragItem = null; s0 = s;
      },
      move(p) {
        if (dragItem) { dragItem.dragY = p.dy < 0 ? p.dy : p.dy * 0.2; layout(); return; }
        setS(NS.rubberBand(s0 + p.dx / (W() * 0.43), 0, Math.max(0, items.length - 1), 2));
      },
      end(p) {
        if (dragItem) {
          const it = dragItem; dragItem = null;
          if (p.dy < -H() * 0.22 || p.vy < -700) {
            const y0 = it.dragY;
            NS.spring({ from: y0, to: -H(), velocity: p.vy, response: 0.35, damping: 1, onUpdate: v => { it.dragY = v; layout(); } }).promise.then(() => {
              A().terminate(it.inst.def.id);
              items = items.filter(x => x !== it); it.hit.remove(); it.label.remove();
              if (!items.length) { closeToHome(); return; }
              snapTo(Math.min(s, items.length - 1));
              layout();
            });
          } else NS.spring({ from: it.dragY, to: 0, response: 0.35, damping: 0.8, onUpdate: v => { it.dragY = v; layout(); } });
          return;
        }
        const v = p.vx / (W() * 0.43);
        snapTo(s + v * 0.25, v);
      },
      tap(p, e) {
        const hit = e.target.closest('.sw-hit');
        if (hit) { const it = items.find(x => x.hit === hit); if (it) launch(it.inst); }
        else closeToHome();
      }
    });

    /* ---------- 应用里的底部横条手势 ---------- */
    let g = null;
    sys.homeGesture = {
      start(p) {
        const cur = A().current;
        if (!cur) return false;
        A().stopAnim(); if (anim) anim.stop();
        const horiz = Math.abs(p.dx) > Math.abs(p.dy) * 1.2;
        g = { cur, horiz, held: false, holdT: null, prev: null, next: null };
        if (horiz) {
          const ord = A().order;
          const prevId = ord[1], nextId = fwd[fwd.length - 1];
          g.prev = prevId ? A().get(prevId) : null;
          g.next = nextId && A().get(nextId) ? A().get(nextId) : null;
          [g.prev, g.next].forEach(x => { if (x) { x.el.classList.add('app-visible'); A().setFrame(x, A().fullFrame()); x.el.style.transform = 'translate3d(' + W() * 2 + 'px,0,0)'; } });
        }
        cur.el.classList.add('app-anim');
      },
      move(p) {
        if (!g) return;
        const w = W(), h = H();
        if (g.horiz) {
          const dx = (!g.prev && p.dx > 0) || (!g.next && p.dx < 0) ? p.dx * 0.25 : p.dx;
          const fr = A().fullFrame();
          const lift = Math.min(0, p.dy) * 0.3;
          A().setFrame(g.cur, Object.assign({}, fr, { cx: fr.cx + dx, cy: fr.cy + lift }));
          if (g.prev) A().setFrame(g.prev, Object.assign({}, fr, { cx: fr.cx + dx - w - 16, cy: fr.cy + lift }));
          if (g.next) A().setFrame(g.next, Object.assign({}, fr, { cx: fr.cx + dx + w + 16, cy: fr.cy + lift }));
          return;
        }
        const up = Math.max(0, -p.dy);
        const u = up / (h * 0.55);
        const k = 1 - 0.42 * Math.min(1, u) - 0.08 * Math.max(0, Math.min(1, u - 1));
        const f = { cx: w / 2 + p.dx * 0.85, cy: h - up * 0.92 - (h * k) / 2 + (up < 30 ? 0 : 0), W: w * k, H: h * k, R: Math.max(sys.metrics.radius, 34), icon: 0 };
        f.cy = Math.min(h / 2, f.cy);
        A().setFrame(g.cur, f);
        A().homeProgress(U.clamp(1 - u * 1.4, 0, 1));
        // 停顿检测：停住 → 进入切换器的提示
        clearTimeout(g.holdT);
        if (u > 0.18 && Math.abs(p.vy) < 160) g.holdT = setTimeout(() => { if (g && !g.held) { g.held = true; NS.haptic(10); peekOthers(true); } }, 200);
        else if (Math.abs(p.vy) > 500 && g.held) { g.held = false; peekOthers(false); }
      },
      end(p) {
        if (!g) return;
        const st = g; g = null;
        clearTimeout(st.holdT);
        const h = H(), w = W();
        if (st.horiz) {
          const goPrev = st.prev && (p.dx > w * 0.3 || p.vx > 500);
          const goNext = st.next && (p.dx < -w * 0.3 || p.vx < -500);
          const target = goPrev ? st.prev : goNext ? st.next : null;
          const from = { cur: st.cur.frame, prev: st.prev && st.prev.frame, next: st.next && st.next.frame };
          const shift = goPrev ? w + 16 : goNext ? -(w + 16) : 0;
          const fr = A().fullFrame();
          NS.spring({ from: 0, to: 1, response: 0.4, damping: 1, onUpdate: q => {
            A().setFrame(st.cur, A().lerpFrame(from.cur, Object.assign({}, fr, { cx: fr.cx + shift }), q));
            if (st.prev) A().setFrame(st.prev, A().lerpFrame(from.prev, Object.assign({}, fr, { cx: fr.cx + shift - w - 16 }), q));
            if (st.next) A().setFrame(st.next, A().lerpFrame(from.next, Object.assign({}, fr, { cx: fr.cx + shift + w + 16 }), q));
          } }).promise.then(() => {
            st.cur.el.classList.remove('app-anim');
            [st.cur, st.prev, st.next].forEach(x => { if (x && x !== (target || st.cur)) { x.el.classList.remove('app-visible'); A().clearFrame(x); } });
            if (target) {
              if (goPrev) fwd.push(st.cur.def.id); else fwd.pop();
              A().hide(st.cur);
              A().setCurrent(target); A().clearFrame(target); A().show(target);
              const keepFwd = fwd.slice(); A().touchOrder(target.def.id); fwd = keepFwd;
              sys.applyChrome(); sys.emit('app-open', target.def.id);
            } else A().clearFrame(st.cur);
          });
          return;
        }
        const up = Math.max(0, -p.dy), u = up / (h * 0.55);
        peekOthers(false, true);
        st.cur.el.classList.remove('app-anim');
        if (u < 0.1 && p.vy > -300) { // 回到应用
          const from = st.cur.frame;
          NS.spring({ from: 0, to: 1, response: 0.35, damping: 0.9, onUpdate: q => { A().setFrame(st.cur, A().lerpFrame(from, A().fullFrame(), q)); A().homeProgress(lerp(1 - u * 1.4, 1, q)); }, onDone: () => A().clearFrame(st.cur) });
          return;
        }
        if ((st.held && p.vy > -600) || (u > 0.25 && Math.abs(p.vy) < 120)) { enter(st.cur.frame); return; }
        sys.goHome({ velocity: Math.max(0, -p.vy / h), fromHome: U.clamp(1 - u * 1.4, 0, 1) });
      }
    };
    let fwd = [];
    const origOpen = sys.openApp;
    sys.openApp = function (id, o) { fwd = []; return origOpen(id, o); };
    function peekOthers(on, instant) {
      // 停住时，上一个应用的卡片从左边探出来
      const ord = A().order;
      const prev = ord[1] && A().get(ord[1]);
      if (!prev) return;
      if (on) {
        prev.el.classList.add('app-visible', 'app-in-switcher');
        const f = cardFrame(1);
        prev.el.style.zIndex = '1';
        const from = Object.assign({}, f, { cx: f.cx - W() * 0.5 });
        NS.spring({ from: 0, to: 1, response: 0.35, damping: 1, onUpdate: q => { if (g) A().setFrame(prev, A().lerpFrame(from, f, q)); } });
      } else if (!open) {
        prev.el.classList.remove('app-visible', 'app-in-switcher'); prev.el.style.zIndex = ''; A().clearFrame(prev);
      }
    }

    sys.switcher = {
      open: () => enter(null), close: closeToHome, get isOpen() { return open; },
      barDrag: { start() {}, move() {}, end(p) { if (p.dy < -30) closeToHome(); } }
    };
    sys.on('resize', () => { if (open) layout(); });
  };
})();
