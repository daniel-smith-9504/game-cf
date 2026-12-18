/* ===========================================================
   iPadOS · shell/scenes.js —— 应用运行时 + 场景布局（全屏 / 分屏浏览 / 侧拉 / 台前调度）
   · 每个 App 一个实例，元素直接挂在 apps 图层里、绝对定位；布局只改位置尺寸，从不移动 DOM（虚拟机的 iframe 不会重载）
   · 空间 space = { id, apps:[左, 右?], ratio }：多任务界面里的一张卡片；分屏的两个 App 是同一个空间
   · 侧拉 slide = { ids:[最上面的在前], shown, side }；台前调度时每个空间 = 一个"舞台"，space.wins[appId] = 窗口矩形
   sys.openApp(id, { fromEl, params, instant, space })   sys.goHome()   sys.scenes.{ layout, activate, close, terminate, recentApps, … }
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ipados;
  const U = OSSim.u;
  const lerp = (a, b, t) => a + (b - a) * t;
  const DIV = 10;

  NS.scenes = function (sys) {
    const { ctx, settings } = sys;
    const layer = sys.layer('apps', 'pd-apps');
    const divider = U.h('<div class="pd-divider"><i></i></div>');
    layer.appendChild(divider); divider.style.display = 'none';
    const insts = new Map();
    let spaces = [], active = null, anim = null;
    const slide = { ids: [], shown: true, side: 'right', dx: 0 };
    let pick = null;
    let sid = 0;
    const W = () => sys.metrics.w, H = () => sys.metrics.h;

    /* ---------- 几何 ---------- */
    function slideW() { return W() >= 1000 ? 375 : W() >= 760 ? 340 : Math.min(320, W() - 40); }
    function slideRect(off) {
      const w = slideW(), y = 30, h = H() - y - 12;
      const x = slide.side === 'right' ? W() - w - 10 : 10;
      const hide = slide.shown ? 0 : (slide.side === 'right' ? w + 30 : -(w + 30));
      return { x: x + hide + (off || 0), y, w, h };
    }
    function splitRects(sp) {
      const lw = Math.round(W() * sp.ratio - DIV / 2);
      return [{ x: 0, y: 0, w: lw, h: H() }, { x: lw + DIV, y: 0, w: W() - lw - DIV, h: H() }];
    }
    function stageArea() {
      const left = settings.stageRecents ? 112 : 14;
      const bottom = settings.stageDock ? sys.metrics.dockH + sys.metrics.dockBottom + 12 : 14;
      return { x: left, y: 32, w: W() - left - 14, h: H() - 32 - bottom };
    }
    function defaultWin(sp, id) {
      const a = stageArea(), n = Object.keys(sp.wins || {}).length;
      const w = Math.round(Math.min(a.w * 0.78, 920)), h = Math.round(a.h * 0.9);
      return { x: Math.round(a.x + (a.w - w) / 2 + n * 36), y: Math.round(a.y + (a.h - h) / 2 + n * 26), w, h };
    }
    function rectsOf(sp) {
      if (!sp) return {};
      const out = {};
      if (settings.stage && !sp.full) {
        sp.wins = sp.wins || {};
        sp.apps.forEach(id => { if (!sp.wins[id]) sp.wins[id] = defaultWin(sp, id); out[id] = sp.wins[id]; });
        return out;
      }
      if (sp.apps.length === 2) { const r = splitRects(sp); out[sp.apps[0]] = r[0]; out[sp.apps[1]] = r[1]; }
      else out[sp.apps[0]] = { x: 0, y: 0, w: W(), h: H() };
      return out;
    }

    /* ---------- 实例 ---------- */
    function statusStyle(inst) {
      const s = inst.sbStyle || inst.def.statusBar || 'auto';
      if (s === 'auto') return settings.dark ? 'light' : 'dark';
      return s;
    }
    function applyChrome() {
      const m = sys.state.mode;
      if ((m === 'app') && active && !(sys.lock && sys.lock.ncOpen)) {
        const at = x => { const r = rectsOf(active); const id = Object.keys(r).find(k => x >= r[k].x && x <= r[k].x + r[k].w && r[k].y < 20); return id ? insts.get(id) : null; };
        const l = at(60), rr = at(W() - 60);
        sys.statusbar.setStyle(l ? statusStyle(l) : 'light', rr ? statusStyle(rr) : (l ? statusStyle(l) : 'light'));
        sys.setHomebarStyle && sys.setHomebarStyle(rr || l ? statusStyle(rr || l) : 'light');
      } else { sys.statusbar.setStyle('light'); sys.setHomebarStyle && sys.setHomebarStyle('light'); }
    }
    sys.applyChrome = applyChrome;
    sys.on('theme', () => { applyChrome(); insts.forEach(i => { try { i.hooks.onTheme && i.hooks.onTheme(settings.dark); } catch (e) {} }); });

    function makeApi(inst) {
      const def = inst.def, offs = [];
      const api = {
        id: def.id, def, sys, ctx, settings, U, NS,
        get el() { return inst.el; }, get view() { return inst.view; },
        get fs() { return sys.fs; },
        get screen() { return sys.metrics; },
        get size() { return { w: inst.rect ? inst.rect.w : W(), h: inst.rect ? inst.rect.h : H() }; },
        get compact() { return (inst.rect ? inst.rect.w : W()) < 600; },
        get params() { return inst.params || {}; },
        get mode() { return inst.mode; },
        store: {
          get: (k, d) => sys.store.get('app.' + def.id + '.' + k, d),
          set: (k, v) => sys.store.set('app.' + def.id + '.' + k, v),
          del: k => sys.store.del('app.' + def.id + '.' + k)
        },
        on(type, fn) { const off = sys.on(type, fn); offs.push(off); return off; },
        listen(t, type, fn, o) { t.addEventListener(type, fn, o); offs.push(() => t.removeEventListener(type, fn, o)); },
        interval(fn, ms) { const t = setInterval(fn, ms); offs.push(() => clearInterval(t)); return t; },
        timeout(fn, ms) { const t = setTimeout(fn, ms); offs.push(() => clearTimeout(t)); return t; },
        cleanup(fn) { offs.push(fn); },
        close() { closeApp(def.id); },
        open(id, params) { sys.openApp(id, { params }); },
        setStatusBar(s) { inst.sbStyle = s; applyChrome(); },
        isDark: () => !!settings.dark,
        isActive: () => sys.state.mode === 'app' && isVisible(def.id),
        alert: o => NS.UI.alert(inst.el, o),
        menu: (a, items, o) => NS.UI.menu(sys, a, items, o),
        toast: (t, o) => sys.toast && sys.toast(t, o),
        notify: n => sys.notifs && sys.deliver(Object.assign({ app: def.id }, n)),
        badge: n => sys.setBadge(def.id, n),
        pan: (el, o) => sys.G.pan(el, o)
      };
      inst.offs = offs;
      api.ui = NS.UI.create(api);
      return api;
    }
    function create(id) {
      const def = NS.app(id);
      const el = U.h('<div class="pd-app" data-app="' + id + '"><div class="pd-app-view"></div>' +
        '<div class="pd-app-mt"><button class="mt-dots" title="多任务"><i></i><i></i><i></i></button></div>' +
        '<div class="pd-app-grab"></div><div class="pd-app-rs"></div><div class="pd-app-slidebar"><i></i></div>' +
        '<div class="pd-app-cover"><img alt="" src="' + NS.iconURL(def.icon || def.id) + '"></div></div>');
      if (def.bg) el.style.setProperty('--ipados-app-bg', def.bg);
      layer.appendChild(el);
      const inst = { def, el, view: U.q('.pd-app-view', el), cover: U.q('.pd-app-cover', el), hooks: {}, params: null, rect: null, mode: 'full', last: 0 };
      inst.api = makeApi(inst);
      insts.set(id, inst);
      try { inst.hooks = def.render(inst.view, inst.api) || {}; }
      catch (e) { console.error(e); inst.view.innerHTML = '<div class="pd-app-crash">「' + U.esc(def.name) + '」出错了<br><small>' + U.esc(e.message) + '</small></div>'; }
      return inst;
    }
    function terminate(id) {
      const inst = insts.get(id);
      if (!inst) return;
      try { inst.hooks.onTerminate && inst.hooks.onTerminate(); } catch (e) { console.error(e); }
      (inst.offs || []).forEach(f => { try { f(); } catch (e) {} });
      inst.el.remove();
      insts.delete(id);
      detach(id);
      sys.emit('apps-changed');
    }
    /* 把某个 App 从所有空间/侧拉里拿出来 */
    function detach(id) {
      slide.ids = slide.ids.filter(x => x !== id);
      spaces.forEach(sp => { sp.apps = sp.apps.filter(x => x !== id); if (sp.wins) delete sp.wins[id]; });
      const dead = spaces.filter(sp => !sp.apps.length);
      spaces = spaces.filter(sp => sp.apps.length);
      if (active && dead.indexOf(active) >= 0) active = null;
    }
    function spaceOf(id) { return spaces.find(sp => sp.apps.indexOf(id) >= 0) || null; }
    function newSpace(apps, ratio) { const sp = { id: 's' + (++sid), apps: apps.slice(), ratio: ratio || 0.5 }; spaces.unshift(sp); return sp; }
    function touch(sp) { spaces = [sp].concat(spaces.filter(x => x !== sp)); sp.apps.forEach(id => { const i = insts.get(id); if (i) i.last = Date.now(); }); sys.emit('apps-changed'); }
    function isVisible(id) { return (active && active.apps.indexOf(id) >= 0) || (slide.shown && slide.ids[0] === id); }

    function setRect(inst, r, mode) {
      inst.rect = r; inst.mode = mode;
      const e = inst.el.style;
      e.left = r.x + 'px'; e.top = r.y + 'px'; e.width = r.w + 'px'; e.height = r.h + 'px';
      const top = r.y < 2 && mode !== 'stage' && mode !== 'slide';
      inst.el.style.setProperty('--ipados-sat', top ? '24px' : mode === 'stage' ? '14px' : '10px');
      inst.el.style.setProperty('--ipados-sab', r.y + r.h > H() - 2 && mode !== 'slide' ? '20px' : '8px');
      inst.el.className = 'pd-app m-' + mode + (inst.el.classList.contains('app-visible') ? ' app-visible' : '') + (top ? ' at-top' : '');
      const w = Math.round(r.w), h = Math.round(r.h);
      if (!(sys.scenes && sys.scenes.resizing) && (inst._w !== w || inst._h !== h)) { inst._w = w; inst._h = h; try { inst.hooks.onResize && inst.hooks.onResize(w, h); } catch (err) { console.error(err); } }
    }
    function showInst(inst, params) {
      const was = inst.el.classList.contains('app-visible');
      inst.el.classList.add('app-visible');
      if (params) inst.params = params;
      if (!was || params) { try { inst.hooks.onShow && inst.hooks.onShow(params || null); } catch (e) { console.error(e); } }
    }
    function hideInst(inst) {
      if (!inst.el.classList.contains('app-visible')) return;
      inst.el.classList.remove('app-visible');
      inst.el.style.transform = ''; inst.el.style.opacity = '';
      try { inst.hooks.onHide && inst.hooks.onHide(); } catch (e) { console.error(e); }
    }

    /* ---------- 布局 ---------- */
    function layout() {
      const visible = new Set();
      const mode = sys.state.mode;
      if (active && (mode === 'app' || mode === 'lock' || mode === 'home-anim')) {
        const rs = rectsOf(active);
        const stageMode = settings.stage && !active.full;
        active.apps.forEach((id, i) => {
          const inst = insts.get(id); if (!inst) return;
          setRect(inst, rs[id], stageMode ? 'stage' : active.apps.length === 2 ? 'split' : 'full');
          inst.el.style.zIndex = stageMode ? String(10 + (active.z || []).indexOf(id) + 1) : '10';
          visible.add(id);
        });
      }
      // 侧拉：只显示最上面的一个
      const top = slide.ids[0];
      slide.ids.forEach(id => {
        const inst = insts.get(id); if (!inst) return;
        setRect(inst, slideRect(slide.dx), 'slide');
        inst.el.style.zIndex = '40';
        if (id === top && (mode === 'app' || mode === 'home') && !(settings.stage)) visible.add(id);
      });
      insts.forEach((inst, id) => {
        if (visible.has(id)) showInst(inst); else if (!inst.parked && !inst.inSwitcher && !inst.inStrip) hideInst(inst);
      });
      // 分隔条
      const split = active && active.apps.length === 2 && !(settings.stage && !active.full) && (mode === 'app');
      divider.style.display = split ? '' : 'none';
      if (split) { const r = splitRects(active)[0]; divider.style.left = (r.w) + 'px'; divider.style.width = DIV + 'px'; }
      layer.classList.toggle('apps-on', visible.size > 0);
      sys.emit('layout');
      applyChrome();
    }
    sys.on('resize', () => { if (anim) anim.stop(); clearTransforms(); layout(); });
    sys.on('settings', ch => { if ('stage' in ch || 'stageRecents' in ch || 'stageDock' in ch) { spaces.forEach(sp => { sp.full = false; if (ch.stage) sp.wins = null; }); layout(); } });

    function clearTransforms() { insts.forEach(i => { if (!i.inSwitcher && !i.inStrip && !i.parked) { i.el.style.transform = ''; i.el.style.opacity = ''; i.el.style.borderRadius = ''; i.cover.style.opacity = 0; } }); }

    /* ---------- 帧动画（从图标放大 / 缩回图标） ----------
       frame = { cx, cy, W, H, R, icon }；把实例元素（真实尺寸 inst.rect）等比缩放到帧，裁成圆角矩形 */
    function setFrame(inst, f) {
      const r = inst.rect || { x: 0, y: 0, w: W(), h: H() };
      const k = Math.max(0.0001, f.W / r.w);
      const visH = Math.min(r.h, f.H / k);
      const inset = (r.h - visH) / 2;
      inst.el.style.transform = 'translate3d(' + (f.cx - (r.x + r.w / 2)) + 'px,' + (f.cy - (r.y + r.h / 2)) + 'px,0) scale(' + k + ')';
      inst.el.style.clipPath = 'inset(' + inset.toFixed(2) + 'px 0px ' + inset.toFixed(2) + 'px 0px round ' + Math.max(0, f.R / k).toFixed(2) + 'px)';
      inst.cover.style.opacity = U.clamp(f.icon, 0, 1);
    }
    function clearFrame(inst) { inst.el.style.transform = ''; inst.el.style.clipPath = ''; inst.cover.style.opacity = 0; }
    const rectFrame = (r, icon) => ({ cx: r.x + r.w / 2, cy: r.y + r.h / 2, W: r.w, H: r.h, R: r.w * 0.225, icon: icon == null ? 1 : icon });
    const fullFrameOf = inst => { const r = inst.rect; return { cx: r.x + r.w / 2, cy: r.y + r.h / 2, W: r.w, H: r.h, R: inst.mode === 'full' ? sys.metrics.radius : 12, icon: 0 }; };
    const lerpFrame = (a, b, t) => ({ cx: lerp(a.cx, b.cx, t), cy: lerp(a.cy, b.cy, t), W: lerp(a.W, b.W, t), H: lerp(a.H, b.H, t), R: lerp(a.R, b.R, t), icon: lerp(a.icon, b.icon, t) });
    function homeProgress(p) {
      const home = sys.home && sys.home.el, wall = sys.home && sys.home.wallLayer;
      if (!home) return;
      if (p <= 0.001) { home.style.transform = ''; home.style.opacity = ''; home.style.visibility = ''; wall.style.transform = ''; }
      else {
        home.style.visibility = p >= 0.999 ? 'hidden' : '';
        home.style.transform = 'scale(' + (1 + 0.06 * p) + ')';
        home.style.opacity = String(1 - Math.min(1, p * 1.2));
        wall.style.transform = 'scale(' + (1 + 0.03 * p) + ')';
      }
      if (sys.dock) sys.dock.el.style.opacity = sys.state.mode === 'app' ? '' : String(1 - Math.min(1, p * 1.2));
    }

    /* ---------- 打开 ---------- */
    function enterApp() {
      sys.state.mode = 'app';
      sys.dock && sys.dock.setInApp(true);
      sys.emit('mode', 'app');
    }
    function activate(sp, o) {
      o = o || {};
      if (anim) anim.stop();
      const prev = active;
      active = sp;
      touch(sp);
      const fromHome = sys.state.mode !== 'app';
      enterApp();
      if (prev && prev !== sp) prev.apps.forEach(id => { if (sp.apps.indexOf(id) < 0) { const i = insts.get(id); if (i) hideInst(i); } });
      if (o.params) sp.apps.forEach(id => { if (id === o.paramsFor) { const i = insts.get(id); if (i) i.params = o.params; } });
      layout();
      if (o.params && o.paramsFor) { const i = insts.get(o.paramsFor); if (i) showInst(i, o.params); }
      sys.emit('app-open', sp.apps[0]);
      if (o.instant || !fromHome || !o.fromEl || sp.apps.length > 1 || (settings.stage && !sp.full)) {
        homeProgress(1);
        if (o.fade !== false && !o.instant) sp.apps.forEach(id => { const i = insts.get(id); if (!i) return; i.el.animate([{ opacity: 0, transform: 'scale(.94)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.2,.8,.2,1)' }); });
        return Promise.resolve();
      }
      const inst = insts.get(sp.apps[0]);
      const ir = sys.rectOf(o.fromEl);
      const from = rectFrame(ir), to = fullFrameOf(inst);
      setFrame(inst, from);
      return (anim = NS.spring({
        from: 0, to: 1, response: 0.48, damping: 0.92,
        onUpdate: p => { setFrame(inst, lerpFrame(from, to, p)); inst.cover.style.opacity = U.clamp(1 - p * 2.6, 0, 1); homeProgress(Math.min(1, p)); },
        onDone: () => { clearFrame(inst); homeProgress(1); }
      })).promise;
    }
    sys.openApp = function (id, opts) {
      opts = opts || {};
      const def = NS.app(id);
      if (!def) { sys.toast && sys.toast('找不到这个 App'); return Promise.resolve(); }
      if (sys.state.locked) { sys.lock.unlockThen(() => sys.openApp(id, Object.assign({}, opts, { instant: true }))); return Promise.resolve(); }
      sys.closeOverlays && sys.closeOverlays();
      if (sys.homeEditing && sys.homeEditing()) sys.homeEdit.done();
      if (!insts.get(id)) create(id);
      if (pick) return finishPick(id, opts);
      // 在侧拉里的 App：从图标打开 = 变成全屏
      if (slide.ids.indexOf(id) >= 0) { slide.ids = slide.ids.filter(x => x !== id); }
      let sp = spaceOf(id);
      if (settings.stage) {
        if (!sp) sp = newSpace([id]);
        sp.z = (sp.z || sp.apps.slice()).filter(x => x !== id).concat([id]);
      } else if (!sp) sp = newSpace([id]);
      if (active === sp && sys.state.mode === 'app') { if (opts.params) showInst(insts.get(id), opts.params); return Promise.resolve(); }
      return activate(sp, { fromEl: opts.fromEl, params: opts.params, paramsFor: id, instant: opts.instant });
    };

    /* ---------- 回主屏幕 ---------- */
    sys.goHome = function (o) {
      o = o || {};
      if (sys.state.mode === 'switcher' && sys.switcher) return sys.switcher.close();
      if (pick) { cancelPick(); return Promise.resolve(); }
      if (sys.state.mode !== 'app' || !active) {
        if (sys.state.mode === 'home') { sys.closeOverlays && sys.closeOverlays(); if (sys.homeEditing && sys.homeEditing()) sys.homeEdit.done(); else if (sys.home.page !== 1) sys.home.goPage(1); }
        return Promise.resolve();
      }
      if (anim) anim.stop();
      const sp = active;
      sys.state.mode = 'home';
      sys.dock && sys.dock.setInApp(false);
      sys.emit('mode', 'home');
      applyChrome();
      sys.emit('app-close', sp.apps[0]);
      const single = sp.apps.length === 1 && !(settings.stage && !sp.full) ? insts.get(sp.apps[0]) : null;
      const startHome = o.fromHome == null ? 1 : o.fromHome;
      const fromT = o.fromT || null; // 手势结束时的缩放状态
      if (single) {
        const id = single.def.id;
        const pg = sys.home.pageOfApp(id);
        if (pg > 0 && pg !== sys.home.page && !sys.dock.has(id)) sys.home.goPage(pg);
        const ic = sys.home.iconEl(id);
        const ir = ic && ic.offsetWidth ? sys.rectOf(ic) : null;
        const from = fromT ? fromT : fullFrameOf(single);
        single.el.style.borderRadius = '';
        const to = ir ? rectFrame(ir) : Object.assign(rectFrame({ x: W() / 2 - 40, y: H() / 2 - 40, w: 80, h: 80 }), { icon: 0 });
        return (anim = NS.spring({
          from: 0, to: 1, response: 0.44, damping: 0.9, velocity: o.velocity || 0,
          onUpdate: p => { const f = lerpFrame(from, to, p); if (!ir) f.icon = 0; setFrame(single, f); if (ir) single.cover.style.opacity = U.clamp((p - 0.4) * 3, 0, 1); else single.el.style.opacity = String(1 - p); homeProgress(Math.max(0, startHome * (1 - p))); },
          onDone: () => { clearFrame(single); single.el.style.opacity = ''; finishHome(sp); }
        })).promise;
      }
      // 分屏/台前调度：整体缩小淡出
      const els = sp.apps.map(id => insts.get(id)).filter(Boolean);
      const s0 = o.fromScale || 1;
      return (anim = NS.spring({
        from: 0, to: 1, response: 0.4, damping: 1,
        onUpdate: p => { const s = lerp(s0, 0.3, p); els.forEach(i => applySpaceT(i, s, 0, (o.fromTy || 0) * (1 - p), 18)); els.forEach(i => { i.el.style.opacity = String(1 - p); }); homeProgress(Math.max(0, startHome * (1 - p))); },
        onDone: () => { els.forEach(i => { i.el.style.transform = ''; i.el.style.opacity = ''; i.el.style.borderRadius = ''; }); finishHome(sp); }
      })).promise;
    };
    function finishHome(sp) {
      if (active === sp) active = null;
      homeProgress(0);
      layout();
    }
    /* 整个空间一起缩放：s 缩放、tx/ty 平移，围绕屏幕中心 */
    function applySpaceT(inst, s, tx, ty, radius) {
      const r = inst.rect; if (!r) return;
      const cx = W() / 2, cy = H() / 2;
      const a = (1 - s) * (cx - r.x) + tx, b = (1 - s) * (cy - r.y) + ty;
      inst.el.style.transformOrigin = '0 0';
      inst.el.style.transform = 'translate3d(' + a + 'px,' + b + 'px,0) scale(' + s + ')';
      inst.el.style.borderRadius = radius ? (radius / s) + 'px' : '';
    }

    /* ---------- 关闭（多任务里上划、台前调度的"关闭"） ---------- */
    function closeApp(id) {
      const wasActive = active && active.apps.indexOf(id) >= 0;
      const inSlide = slide.ids.indexOf(id) >= 0;
      if (wasActive && active.apps.length === 1 && !(settings.stage)) { sys.goHome().then(() => terminate(id)); return; }
      terminate(id);
      if (wasActive && active && active.apps.length) layout();
      else if (wasActive) { sys.state.mode = 'home'; sys.dock.setInApp(false); sys.emit('mode', 'home'); homeProgress(0); layout(); }
      else if (inSlide) layout();
    }

    /* ---------- 选取第二个 App（分屏浏览 / 侧拉） ---------- */
    function startPick(kind, id) {
      const inst = insts.get(id); if (!inst) return;
      const sp = spaceOf(id);
      if (sp && sp.apps.length === 2) { // 已经在分屏里：另一边变全屏
        const other = sp.apps.find(x => x !== id);
        detach(id); spaces.unshift(sp); sp.apps = [other];
      } else if (slide.ids.indexOf(id) >= 0) slide.ids = slide.ids.filter(x => x !== id);
      else detach(id);
      pick = { kind, id };
      inst.parked = true;
      active = null;
      sys.state.mode = 'home'; sys.dock.setInApp(false); sys.emit('mode', 'home');
      homeProgress(0);
      layout();
      // 停在屏幕边缘的一小条
      const r = inst.rect || { x: 0, y: 0, w: W(), h: H() };
      setRect(inst, { x: 0, y: 0, w: W() * 0.5, h: H() }, 'full');
      inst.el.classList.add('app-visible', 'pd-parked');
      const target = kind === 'split' ? -W() * 0.5 + 54 : W() - 54;
      inst.el.style.zIndex = '60';
      inst.el.animate([{ transform: 'translate3d(' + (r.x) + 'px,0,0) scale(1)' }, { transform: 'translate3d(' + target + 'px,' + (H() * 0.1) + 'px,0) scale(.8)' }], { duration: 380, easing: 'cubic-bezier(.2,.8,.2,1)' });
      inst.el.style.transformOrigin = '0 0';
      inst.el.style.transform = 'translate3d(' + target + 'px,' + (H() * 0.1) + 'px,0) scale(.8)';
      inst.el.style.borderRadius = '22px';
      sys.toast && sys.toast(kind === 'split' ? '选取另一个 App 进行分屏浏览' : '选取要在后面显示的 App', { icon: kind === 'split' ? 'mt-split' : 'mt-slide' });
      sys.emit('pick', pick);
    }
    function unpark(inst) { inst.parked = false; inst.el.classList.remove('pd-parked'); inst.el.style.transform = ''; inst.el.style.borderRadius = ''; inst.el.style.transformOrigin = ''; }
    function cancelPick() {
      if (!pick) return;
      const inst = insts.get(pick.id); const kind = pick.kind; pick = null;
      if (!inst) return;
      unpark(inst);
      const sp = newSpace([inst.def.id]);
      activate(sp, { fade: true });
      sys.emit('pick', null);
    }
    function finishPick(id, opts) {
      const p = pick; pick = null;
      const parked = insts.get(p.id);
      if (parked) unpark(parked);
      sys.emit('pick', null);
      if (id === p.id) { return activate(newSpace([id]), {}); }
      detach(id);
      if (p.kind === 'split') {
        const sp = newSpace([p.id, id], 0.5);
        return activate(sp, { params: opts.params, paramsFor: id });
      }
      slide.ids.unshift(p.id); slide.shown = true;
      const sp = spaceOf(id) || newSpace([id]);
      return activate(sp, { params: opts.params, paramsFor: id });
    }

    /* ---------- 多任务动作 ---------- */
    function makeFull(id) {
      const sp = spaceOf(id);
      if (slide.ids.indexOf(id) >= 0) { slide.ids = slide.ids.filter(x => x !== id); const n = newSpace([id]); return activate(n, {}); }
      if (settings.stage && sp) { sp.full = !sp.full; if (sp.apps.length > 1 && sp.full) { const others = sp.apps.filter(x => x !== id); sp.apps = [id]; others.forEach(o => newSpace([o])); spaces = [sp].concat(spaces.filter(x => x !== sp)); } layout(); return; }
      if (sp && sp.apps.length === 2) {
        const other = sp.apps.find(x => x !== id);
        sp.apps = [id];
        const os = { id: 's' + (++sid), apps: [other], ratio: 0.5 };
        spaces.splice(1, 0, os);
        layout(); applyChrome(); sys.emit('apps-changed');
      }
    }
    function makeSlide(id) {
      const sp = spaceOf(id);
      if (sp && sp.apps.length === 2) {
        const other = sp.apps.find(x => x !== id);
        sp.apps = [other];
        slide.ids.unshift(id); slide.shown = true;
        layout(); sys.emit('apps-changed'); return;
      }
      startPick('slide', id);
    }
    function makeSplit(id) {
      if (slide.ids.indexOf(id) >= 0 && active && active.apps.length === 1) {
        slide.ids = slide.ids.filter(x => x !== id);
        active.apps = [active.apps[0], id]; active.ratio = 0.5;
        layout(); sys.emit('apps-changed'); return;
      }
      startPick('split', id);
    }

    sys.scenes = {
      layer, divider, insts, slide,
      get spaces() { return spaces; }, set spaces(v) { spaces = v; },
      get active() { return active; }, set active(v) { active = v; },
      get pick() { return pick; },
      layout, activate, create, terminate, detach, closeApp, spaceOf, newSpace, touch, rectsOf, splitRects, slideRect, slideW, stageArea, defaultWin,
      setFrame, clearFrame, rectFrame, lerpFrame, fullFrameOf, homeProgress, applySpaceT, clearTransforms, setRect, showInst, hideInst,
      makeFull, makeSlide, makeSplit, startPick, cancelPick, enterApp, applyChrome,
      get(id) { return insts.get(id); },
      stopAnim() { if (anim) anim.stop(); },
      recentApps() { return spaces.reduce((a, sp) => a.concat(sp.apps), []).concat(slide.ids).filter((x, i, a) => a.indexOf(x) === i); },
      visibleApps() { const r = active ? active.apps.slice() : []; if (slide.shown && slide.ids[0] && !settings.stage) r.push(slide.ids[0]); return r; },
      action(id, act) { const i = insts.get(id); if (i && i.hooks.onAction) i.hooks.onAction(act); }
    };
    sys.apps = { get current() { return active ? insts.get(active.apps[0]) : null; }, get: id => insts.get(id), get order() { return sys.scenes.recentApps(); }, terminate };
  };
})();
