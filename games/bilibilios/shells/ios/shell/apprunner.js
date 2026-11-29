/* ===========================================================
   iOS · shell/apprunner.js —— 应用运行时：启动/挂起/切换、从图标放大与缩回动画、应用 API
   卡片几何用"帧"描述：{ cx, cy, W, H, R, icon }（中心点、可见宽高、圆角、图标遮盖透明度）
   sys.openApp(id, { fromEl, params })  sys.goHome({ velocity })  sys.apps.{ current, running, order, setFrame, … }
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ios;
  const U = OSSim.u;
  const lerp = (a, b, t) => a + (b - a) * t;

  NS.apprunner = function (sys) {
    const { ctx, settings } = sys;
    const layer = sys.layer('apps', 'ios-apps');
    const running = new Map();
    let current = null, order = [], anim = null;

    /* ---------- 帧 ---------- */
    const fullFrame = () => ({ cx: sys.metrics.w / 2, cy: sys.metrics.h / 2, W: sys.metrics.w, H: sys.metrics.h, R: sys.metrics.radius, icon: 0 });
    function rectFrame(r) { return { cx: r.x + r.w / 2, cy: r.y + r.h / 2, W: r.w, H: r.h, R: r.w * 0.225, icon: 1 }; }
    function lerpFrame(a, b, t) { return { cx: lerp(a.cx, b.cx, t), cy: lerp(a.cy, b.cy, t), W: lerp(a.W, b.W, t), H: lerp(a.H, b.H, t), R: lerp(a.R, b.R, t), icon: lerp(a.icon, b.icon, t) }; }
    function setFrame(inst, f) {
      const w = sys.metrics.w, h = sys.metrics.h;
      const k = Math.max(0.0001, f.W / w);
      const visH = Math.min(h, f.H / k);
      const inset = (h - visH) / 2;
      const el = inst.el;
      el.style.transform = 'translate3d(' + (f.cx - w / 2) + 'px,' + (f.cy - h / 2) + 'px,0) scale(' + k + ')';
      const r = Math.max(0, f.R / k);
      el.style.clipPath = 'inset(' + inset.toFixed(2) + 'px 0px ' + inset.toFixed(2) + 'px 0px round ' + r.toFixed(2) + 'px)';
      inst.cover.style.opacity = U.clamp(f.icon, 0, 1);
      inst.frame = f;
    }
    function clearFrame(inst) {
      inst.el.style.transform = ''; inst.el.style.clipPath = ''; inst.cover.style.opacity = 0;
      inst.frame = fullFrame();
    }
    function iconRect(id) {
      const ic = sys.home && sys.home.iconEl(id);
      if (!ic) return null;
      const rr = sys.device.getBoundingClientRect(), r = ic.getBoundingClientRect(), sc = ctx.screen.scale || 1;
      if (r.width < 2) return null;
      return { x: (r.left - rr.left) / sc, y: (r.top - rr.top) / sc, w: r.width / sc, h: r.height / sc };
    }
    function fallbackRect() { const m = sys.metrics; const s = m.icon; return { x: m.w / 2 - s / 2, y: m.h / 2 - s / 2, w: s, h: s }; }

    /* ---------- 主屏幕在应用打开过程中的缩放/淡出 ---------- */
    function homeProgress(p) {
      const home = sys.home && sys.home.el, wall = sys.home && sys.home.wallEl;
      if (!home) return;
      if (p <= 0.001) { home.style.transform = ''; home.style.opacity = ''; home.style.visibility = ''; wall.style.transform = ''; return; }
      home.style.visibility = p >= 0.999 ? 'hidden' : '';
      home.style.transform = 'scale(' + (1 + 0.07 * p) + ')';
      home.style.opacity = String(1 - Math.min(1, p * 1.25));
      wall.style.transform = 'scale(' + (1 + 0.035 * p) + ')';
    }

    /* ---------- 应用实例 ---------- */
    function statusStyle(inst) {
      const s = inst.sbStyle || inst.def.statusBar || 'auto';
      if (s === 'auto') return settings.dark ? 'light' : 'dark';
      return s;
    }
    function applyChrome() {
      if (sys.state.mode === 'app' && current) {
        const st = statusStyle(current);
        sys.statusbar.setStyle(st);
        sys.setHomebarStyle && sys.setHomebarStyle(st);
      } else {
        const st = sys.state.mode === 'home' && !(sys.lock && sys.lock.ncOpen) && !(sys.cc && sys.cc.isOpen) ? (sys.state.homeSb || 'light') : 'light';
        sys.statusbar.setStyle(st);
        sys.setHomebarStyle && sys.setHomebarStyle('light');
      }
    }
    sys.on('theme', applyChrome);
    sys.applyChrome = applyChrome;

    function makeApi(inst) {
      const def = inst.def, offs = [];
      const api = {
        id: def.id, def, sys, ctx, settings, U, NS,
        get fs() { return sys.fs; },
        get screen() { return sys.metrics; },
        get params() { return inst.params || {}; },
        store: {
          get: (k, d) => sys.store.get('app.' + def.id + '.' + k, d),
          set: (k, v) => sys.store.set('app.' + def.id + '.' + k, v),
          del: k => sys.store.del('app.' + def.id + '.' + k)
        },
        on(type, fn) { const off = sys.on(type, fn); offs.push(off); return off; },
        listen(t, type, fn, o) { t.addEventListener(type, fn, o); offs.push(() => t.removeEventListener(type, fn, o)); },
        interval(fn, ms) { const t = setInterval(fn, ms); offs.push(() => clearInterval(t)); return t; },
        timeout(fn, ms) { const t = setTimeout(fn, ms); offs.push(() => clearTimeout(t)); return t; },
        close() { if (current === inst) sys.goHome(); },
        open(id, params) { sys.openApp(id, { params }); },
        setStatusBar(s) { inst.sbStyle = s; if (current === inst) applyChrome(); },
        isDark: () => !!settings.dark,
        isActive: () => current === inst && sys.state.mode === 'app',
        alert: o => sys.ownModal(sys.alert(o), def.id),
        sheet: o => sys.ownModal(sys.actionSheet(o), def.id),
        toast: (t, o) => sys.toast && sys.toast(t, o),
        notify: n => sys.notifs && sys.notifs.push(Object.assign({ app: def.id }, n)),
        pan: (el, o) => sys.G.pan(el, o)
      };
      inst.offs = offs;
      if (NS.UI) api.ui = NS.UI.create(api, inst);
      return api;
    }
    function create(def) {
      const el = U.h('<div class="ios-app" data-app="' + def.id + '"><div class="ios-app-view"></div><div class="ios-app-cover"><img alt="" src="' + NS.iconURL(def.icon || def.id) + '"></div></div>');
      if (def.bg) el.style.setProperty('--ios-app-bg', def.bg);
      layer.appendChild(el);
      const inst = { def, el, view: U.q('.ios-app-view', el), cover: U.q('.ios-app-cover', el), hooks: {}, params: null };
      inst.api = makeApi(inst);
      try { inst.hooks = def.render(inst.view, inst.api) || {}; }
      catch (e) { console.error(e); inst.view.innerHTML = '<div class="ios-app-crash">「' + U.esc(def.name) + '」出错了<br><small>' + U.esc(e.message) + '</small></div>'; }
      running.set(def.id, inst);
      return inst;
    }
    function terminate(id) {
      const inst = running.get(id);
      if (!inst) return;
      try { inst.hooks.onTerminate && inst.hooks.onTerminate(); } catch (e) { console.error(e); }
      (inst.offs || []).forEach(f => { try { f(); } catch (e) {} });
      inst.el.remove();
      running.delete(id);
      order = order.filter(x => x !== id);
      if (current === inst) current = null;
      sys.emit('apps-changed');
    }
    function show(inst, params) {
      inst.params = params || inst.params;
      inst.el.classList.add('app-visible');
      try { inst.hooks.onShow && inst.hooks.onShow(params || null); } catch (e) { console.error(e); }
    }
    function hide(inst) {
      inst.el.classList.remove('app-visible');
      try { inst.hooks.onHide && inst.hooks.onHide(); } catch (e) { console.error(e); }
    }
    function touchOrder(id) { order = [id].concat(order.filter(x => x !== id)); sys.emit('apps-changed'); }

    /* ---------- 打开 ---------- */
    sys.openApp = function (id, opts) {
      opts = opts || {};
      const def = NS.app(id);
      if (!def) { sys.toast && sys.toast('「' + id + '」尚未安装'); return; }
      if (sys.state.locked) { sys.lock.finishUnlock(true).then(() => sys.openApp(id, opts)); return; }
      sys.closeOverlays && sys.closeOverlays();
      if (current && current.def.id === id && sys.state.mode === 'app') {
        if (opts.params) show(current, opts.params);
        return;
      }
      if (anim) anim.stop();
      const prev = current;
      const inst = running.get(id) || create(def);
      if (prev && prev !== inst) { hide(prev); clearFrame(prev); }
      current = inst;
      touchOrder(id);
      sys.state.mode = 'app';
      layer.classList.add('apps-on');
      show(inst, opts.params);
      applyChrome();
      sys.emit('app-open', id);
      if (opts.instant || (prev && prev !== inst && !opts.fromEl)) { clearFrame(inst); homeProgress(1); return Promise.resolve(); }
      const ir = (opts.fromEl && rectOf(opts.fromEl)) || iconRect(id) || fallbackRect();
      const from = rectFrame(ir), to = fullFrame();
      inst.el.classList.add('app-anim');
      setFrame(inst, from);
      return (anim = NS.spring({
        from: 0, to: 1, response: 0.5, damping: 0.9,
        onUpdate: p => { setFrame(inst, lerpFrame(from, to, p)); inst.cover.style.opacity = U.clamp(1 - p * 2.6, 0, 1); homeProgress(Math.min(1, p)); },
        onDone: () => { inst.el.classList.remove('app-anim'); clearFrame(inst); homeProgress(1); }
      })).promise;
    };
    function rectOf(el) {
      const rr = sys.device.getBoundingClientRect(), r = el.getBoundingClientRect(), sc = ctx.screen.scale || 1;
      return { x: (r.left - rr.left) / sc, y: (r.top - rr.top) / sc, w: r.width / sc, h: r.height / sc };
    }

    /* ---------- 回主屏幕（缩回图标） ---------- */
    sys.goHome = function (o) {
      o = o || {};
      if (sys.state.mode === 'switcher' && sys.switcher) return sys.switcher.close();
      if (sys.state.mode !== 'app' || !current) { if (sys.state.mode === 'home') sys.homeTap && sys.homeTap(); return Promise.resolve(); }
      const inst = current;
      if (anim) anim.stop();
      sys.state.mode = 'home';
      current = null;
      applyChrome();
      sys.emit('app-close', inst.def.id);
      // 图标所在页
      const pg = sys.home.pageOfApp(inst.def.id);
      if (pg > 0 && pg !== sys.home.page && !sys.home.iconEl(inst.def.id)) sys.home.goPage(pg);
      const ir = iconRect(inst.def.id);
      const from = inst.frame || fullFrame();
      const to = ir ? rectFrame(ir) : Object.assign(rectFrame(fallbackRect()), { icon: 0 });
      inst.el.classList.add('app-anim');
      const startHome = o.fromHome == null ? 1 : o.fromHome;
      return (anim = NS.spring({
        from: 0, to: 1, response: 0.46, damping: 0.88, velocity: o.velocity || 0,
        onUpdate: p => {
          const f = lerpFrame(from, to, p);
          if (!ir) f.icon = 0;
          setFrame(inst, f);
          if (ir) inst.cover.style.opacity = U.clamp((p - 0.45) * 3, 0, 1);
          else inst.el.style.opacity = String(1 - p);
          homeProgress(Math.max(0, startHome * (1 - p)));
        },
        onDone: () => { inst.el.classList.remove('app-anim'); inst.el.style.opacity = ''; hide(inst); clearFrame(inst); homeProgress(0); if (!sys.apps.current) layer.classList.remove('apps-on'); }
      })).promise;
    };

    sys.apps = {
      layer, running, get order() { return order; }, get current() { return current; },
      setFrame, clearFrame, fullFrame, rectFrame, lerpFrame, iconRect, homeProgress, terminate, show, hide, create, touchOrder,
      setCurrent(inst) { current = inst; },
      stopAnim() { if (anim) anim.stop(); },
      get(id) { return running.get(id); },
      action(id, act) { const i = running.get(id); if (i && i.hooks.onAction) i.hooks.onAction(act); }
    };
  };
})();
