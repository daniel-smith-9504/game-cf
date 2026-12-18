/* ===========================================================
   iOS · shell/mount.js —— 组装：系统对象 → 各外壳模块 → 手势区 → 开机 / fast 直进主屏幕
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ios;
  const U = OSSim.u;

  NS.mount = function (root, ctx) {
    const sys = NS.createSystem(root, ctx);
    const { settings, G } = sys;
    root.classList.toggle('ios-small', sys.metrics.small);
    sys.on('resize', m => root.classList.toggle('ios-small', m.small));

    NS.statusbar(sys);
    NS.island(sys);
    NS.homescreen(sys);
    NS.apprunner(sys);
    NS.lockscreen(sys);
    ['notifications', 'switcher', 'controlCenter', 'spotlight', 'homeEdit', 'power', 'modals', 'emergency', 'webClips', 'hud', 'services', 'alarmSystem', 'storeAppsShell', 'effects']
      .forEach(k => { if (NS[k]) { try { NS[k](sys); } catch (e) { console.error('[ios ' + k + ']', e); } } });

    /* ---------- 手电筒（锁屏按钮与控制中心共用） ---------- */
    sys.state.flashlight = false;
    sys.setFlashlight = on => { sys.state.flashlight = !!on; sys.emit('flashlight', sys.state.flashlight); };

    /* ---------- 亮度遮罩 ---------- */
    const dim = sys.layer('dim', 'ios-dim');
    const paintDim = () => { dim.style.opacity = String(Math.max(0, 0.8 - settings.brightness) / 0.8 * 0.72); };
    paintDim();
    sys.on('settings', ch => { if ('brightness' in ch) paintDim(); });
    sys.on('settings-live', ch => { if ('brightness' in ch) paintDim(); });

    /* ---------- 手势区：底部横条、左上（通知中心）、右上（控制中心） ---------- */
    const gl = sys.layer('gesture', 'ios-gesture-layer',
      '<div class="ios-edge-zone ez-left"></div><div class="ios-edge-zone ez-right"></div><div class="ios-homebar-zone"></div><div class="ios-homebar"></div>');
    const bar = U.q('.ios-homebar', gl), zone = U.q('.ios-homebar-zone', gl);
    const zl = U.q('.ez-left', gl), zr = U.q('.ez-right', gl);
    sys.setHomebarStyle = st => { bar.classList.toggle('hb-dark', st === 'dark'); };
    function placeZones() {
      const half = sys.metrics.w / 2;
      zl.style.width = (half - 66) + 'px';
      zr.style.width = (half - 66) + 'px';
    }
    placeZones(); sys.on('resize', placeZones);
    function paintBar() {
      const m = sys.state.mode;
      bar.classList.toggle('hb-hide', m === 'home' || m === 'boot' || (m === 'lock' && false));
    }
    sys.on('mode', paintBar);
    let gest = null;
    G.pan(zone, {
      axis: 'any', threshold: 4,
      start(p, e) {
        const m = sys.state.mode;
        if (sys.state.screenOff) return false;
        if (m === 'lock' || (sys.lock.ncOpen)) { gest = sys.lock.upDrag; }
        else if (m === 'app' && sys.homeGesture) gest = sys.homeGesture;
        else if (m === 'switcher' && sys.switcher) gest = sys.switcher.barDrag;
        else if (m === 'home') gest = { start() {}, move() {}, end(pp) {
          // 主屏幕上从底部上滑并停住 → 多任务；快速上滑 → 关闭搜索/编辑等浮层、回到第一页
          if (pp.dy < -70 && Math.abs(pp.vy) < 350 && sys.apps.order.length && sys.switcher) sys.switcher.open();
          else if (pp.dy < -20) { const busy = (sys.spotlight && sys.spotlight.isOpen) || (sys.homeEditing && sys.homeEditing()); sys.closeOverlays && sys.closeOverlays(); if (!busy && sys.home.page !== 1) sys.home.goPage(1); }
        } };
        else return false;
        return gest.start(p, e);
      },
      move(p, e) { gest && gest.move(p, e); },
      end(p, e) { gest && gest.end(p, e); gest = null; },
      tap() { if (sys.state.mode === 'lock') sys.lock.el.querySelector('.lk-hint').click(); }
    });
    G.pan(zl, {
      axis: 'y', dir: 'down', threshold: 4,
      start() { if (sys.state.mode === 'lock' || sys.state.mode === 'boot' || sys.state.screenOff) return false; return sys.lock.ncDrag.start(); },
      move: p => sys.lock.ncDrag.move(p), end: p => sys.lock.ncDrag.end(p),
      tap: () => sys.emit('statusbar-tap')
    });
    G.pan(sys.island.el, { axis: 'y', dir: 'down', threshold: 6,
      start() { if (sys.state.mode === 'lock' || sys.state.mode === 'boot' || sys.island.expanded) return false; return sys.lock.ncDrag.start(); },
      move: p => sys.lock.ncDrag.move(p), end: p => sys.lock.ncDrag.end(p) });
    G.pan(zr, {
      axis: 'y', dir: 'down', threshold: 4,
      start(p) {
        if (sys.state.mode === 'boot' || sys.state.screenOff || !sys.cc) return false;
        if (settings.ccInApps === false && sys.state.mode === 'app') return false;
        if (settings.ccOnLock === false && sys.state.mode === 'lock') return false;
        return sys.cc.drag.start(p);
      },
      move: p => sys.cc.drag.move(p), end: p => sys.cc.drag.end(p),
      tap: () => sys.emit('statusbar-tap')
    });
    // 状态栏点按：当前应用里最近的滚动容器回到顶部
    sys.on('statusbar-tap', () => {
      const inst = sys.apps.current;
      if (!inst || sys.state.mode !== 'app') return;
      const sc = U.qa('.ios-scroll', inst.view).filter(s => s.offsetParent && s.scrollTop > 0)[0];
      if (sc) sc.scrollTo({ top: 0, behavior: 'smooth' });
    });

    /* ---------- 模式切换 ---------- */
    sys.setMode = m => { sys.state.mode = m; sys.emit('mode', m); };
    sys.on('unlocking', () => { sys.statusbar.setMode('normal'); });
    sys.on('unlocked', () => {
      const last = sys.state.resumeApp;
      sys.state.resumeApp = null;
      if (last && sys.apps.get(last)) { sys.setMode('home'); sys.openApp(last, { instant: true }); }
      else { sys.setMode('home'); sys.home.flyIn(1.15); }
      sys.applyChrome();
    });
    sys.on('locked', () => {
      if (sys.apps.current) { sys.state.resumeApp = sys.apps.current.def.id; }
      sys.statusbar.setMode('lock');
      sys.statusbar.setStyle('light'); sys.setHomebarStyle('light');
      sys.setMode('lock');
    });
    sys.on('nc', open => { sys.statusbar.setStyle(open ? 'light' : (sys.state.mode === 'app' && sys.apps.current ? sys.apps.current.api && (sys.applyChrome(), sys.statusbar.style) : 'light')); if (!open) sys.applyChrome(); });
    // 'app-open'/'app-close' 时同步 mode 事件
    sys.on('app-open', () => sys.emit('mode', 'app'));
    sys.on('app-close', () => sys.emit('mode', 'home'));

    /* ---------- 硬件按键（外框） ---------- */
    ctx.on('power-press', () => sys.power ? sys.power.press() : null);
    ctx.on('power-hold', () => sys.power ? sys.power.hold() : null);
    ctx.on('volume-up', () => sys.volumeStep && sys.volumeStep(+1));
    ctx.on('volume-down', () => sys.volumeStep && sys.volumeStep(-1));
    ctx.on('action-press', () => sys.actionButton && sys.actionButton());
    ctx.on('action-hold', () => sys.actionButton && sys.actionButton());

    /* ---------- 开机 ---------- */
    const boot = sys.layer('boot', 'ios-boot', '<div class="bt-logo">' + NS.glyph('apple-logo', { size: 84, color: '#fff' }) + '</div><div class="bt-bar"><i></i></div>');
    function enterHome() {
      sys.lock.hideNow();
      sys.setMode('home');
      sys.statusbar.setMode('normal');
      sys.applyChrome();
      if (ctx.openApp) {
        const id = ctx.openApp;
        setTimeout(() => sys.openApp(id, { instant: true }), 30);
      }
    }
    if (ctx.fast) {
      boot.remove();
      enterHome();
    } else {
      sys.setMode('boot');
      sys.statusbar.hide(true);
      const fill = U.q('.bt-bar i', boot);
      const steps = [[700, 0], [1300, 18], [1900, 46], [2500, 71], [3000, 92], [3350, 100]];
      ctx.timeout(() => U.q('.bt-bar', boot).classList.add('on'), 900);
      steps.forEach(([t, v]) => ctx.timeout(() => { fill.style.width = v + '%'; }, t));
      ctx.timeout(() => {
        sys.lock.lock({ noFace: false });
        sys.statusbar.hide(false);
        boot.classList.add('bt-done');
        ctx.timeout(() => boot.remove(), 700);
        if (ctx.openApp) ctx.timeout(() => sys.lock.finishUnlock(true).then(() => sys.openApp(ctx.openApp, { instant: true })), 900);
      }, 3700);
    }
    NS.current = sys; // 调试用：当前挂载实例（截图脚本里 OSSim.ns.ios.current）
    ctx.cleanup(() => { if (NS.current === sys) NS.current = null; });
    return sys;
  };
})();
