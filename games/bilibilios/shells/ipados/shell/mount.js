/* ===========================================================
   iPadOS · shell/mount.js —— 组装：系统对象 → 各外壳模块 → 手势区 → 开机 / fast 直进主屏幕
   手势区：底部横条（回主屏幕/多任务/程序坞）、顶部左侧与中间（通知中心）、右上角（控制中心）、左右边缘（侧拉）
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ipados;
  const U = OSSim.u;

  NS.mount = function (root, ctx) {
    const sys = NS.createSystem(root, ctx);
    const { G } = sys;
    sys.menuLayer = sys.layer('menu', 'pd-menu-layer');
    sys.modalLayer = sys.layer('modal', 'pd-modal-layer');

    NS.statusbar(sys);
    NS.homescreen(sys);
    NS.dock(sys);
    NS.scenes(sys);
    NS.lockscreen(sys);
    ['multitask', 'switcher', 'power', 'controlCenter', 'spotlight', 'homeEdit', 'services']
      .forEach(k => { if (NS[k]) { try { NS[k](sys); } catch (e) { console.error('[ipados ' + k + ']', e); } } });

    /* 关掉所有浮层（菜单、搜索、控制中心……） */
    sys.closeOverlays = function () {
      if (sys._menuClose) sys._menuClose();
      if (sys.spotlight && sys.spotlight.isOpen) sys.spotlight.close();
      if (sys.cc && sys.cc.isOpen) sys.cc.close();
      if (sys.lock && sys.lock.ncOpen && !sys.state.locked) sys.lock.closeNC();
    };

    /* ---------- 手势区 ---------- */
    const gl = sys.layer('gesture', 'pd-gesture-layer',
      '<div class="pd-edge ez-top-left"></div><div class="pd-edge ez-top-right"></div><div class="pd-edge ez-left"></div><div class="pd-edge ez-right"></div>' +
      '<div class="pd-homebar-zone"></div><div class="pd-homebar"></div>');
    const bar = U.q('.pd-homebar', gl), zone = U.q('.pd-homebar-zone', gl);
    sys.setHomebarStyle = st => bar.classList.toggle('hb-dark', st === 'dark');
    const paintBar = () => { const m = sys.state.mode; bar.classList.toggle('hb-hide', m === 'home' || m === 'boot'); };
    sys.on('mode', paintBar);
    let gest = null;
    G.pan(zone, {
      axis: 'any', threshold: 4,
      start(p, e) {
        const m = sys.state.mode;
        if (sys.state.screenOff || (sys.power && sys.power.open)) return false;
        if (m === 'lock' || sys.lock.ncOpen) gest = sys.lock.upDrag;
        else if (m === 'app' && sys.homeGesture) gest = sys.homeGesture;
        else if (m === 'switcher' && sys.switcher) gest = sys.switcher.barDrag;
        else if (m === 'home') gest = { start() {}, move() {}, end(pp) {
          if (sys.scenes.pick) { sys.scenes.cancelPick(); return; }
          const busy = (sys.spotlight && sys.spotlight.isOpen) || (sys.homeEditing && sys.homeEditing());
          if (pp.dy < -80 && Math.abs(pp.vy) < 350 && !busy && sys.scenes.spaces.length && sys.switcher) { sys.switcher.open(); return; }
          if (pp.dy < -20) { sys.closeOverlays(); if (sys.homeEditing && sys.homeEditing()) sys.homeEdit.done(); else if (!busy && sys.home.page !== 1) sys.home.goPage(1); }
        } };
        else return false;
        return gest.start(p, e);
      },
      move(p, e) { gest && gest.move(p, e); },
      end(p, e) { gest && gest.end(p, e); gest = null; },
      cancel(p) { if (gest && gest.cancel) gest.cancel(p); else if (gest) gest.end(p); gest = null; },
      tap() { if (sys.state.mode === 'lock') sys.lock.unlockThen(null); }
    });
    const zTL = U.q('.ez-top-left', gl), zTR = U.q('.ez-top-right', gl);
    G.pan(zTL, {
      axis: 'y', dir: 'down', threshold: 4,
      start() { if (sys.state.mode === 'lock' || sys.state.mode === 'boot' || sys.state.screenOff) return false; sys.closeOverlays(); return sys.lock.ncDrag.start(); },
      move: p => sys.lock.ncDrag.move(p), end: p => sys.lock.ncDrag.end(p)
    });
    G.pan(zTR, {
      axis: 'y', dir: 'down', threshold: 4,
      start(p) { if (sys.state.mode === 'boot' || sys.state.screenOff || !sys.cc) return false; if (sys.lock.ncOpen && !sys.state.locked) sys.lock.closeNC(); return sys.cc.drag.start(p); },
      move: p => sys.cc.drag.move(p), end: p => sys.cc.drag.end(p)
    });
    ['left', 'right'].forEach(side => {
      G.pan(U.q('.ez-' + side, gl), {
        axis: 'x', dir: side === 'right' ? 'left' : 'right', threshold: 4,
        start() { if (sys.state.mode !== 'app' && sys.state.mode !== 'home') return false; return sys.edgeSlide ? sys.edgeSlide.start(side) : false; },
        move: p => sys.edgeSlide.move(p), end: p => sys.edgeSlide.end(p)
      });
    });
    function placeZones() {
      const w = sys.metrics.w;
      zTL.style.width = Math.round(w * 0.7) + 'px';
      zTR.style.left = Math.round(w * 0.7) + 'px';
    }
    placeZones(); sys.on('resize', placeZones);
    /* 键盘：Esc / Cmd+H 回主屏幕（外接键盘习惯） */
    ctx.listen(window, 'keydown', e => {
      if (e.key === 'Escape' && sys.state.mode === 'switcher') sys.switcher.close();
      if (e.key === 'AudioVolumeUp' || e.key === 'AudioVolumeDown') { sys.volumeStep(e.key === 'AudioVolumeUp' ? 1 : -1); e.preventDefault(); }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'h' && sys.state.mode === 'app') { e.preventDefault(); sys.goHome(); }
    });

    /* ---------- 模式切换 ---------- */
    sys.on('unlocking', () => sys.statusbar.setMode('normal'));
    sys.on('unlocked', () => {
      const sp = sys.state.resumeSpace;
      sys.state.resumeSpace = null;
      if (sp && sys.scenes.spaces.indexOf(sp) >= 0) sys.scenes.activate(sp, { instant: true });
      else { sys.state.mode = 'home'; sys.emit('mode', 'home'); sys.dock.setInApp(false); sys.home.reveal(1); }
      sys.applyChrome();
    });
    sys.on('locked', () => {
      if (sys.state.mode === 'switcher') sys.switcher.close();
      if (sys.scenes.pick) sys.scenes.cancelPick();
      sys.state.resumeSpace = sys.state.mode === 'app' ? sys.scenes.active : null;
      sys.statusbar.setMode('lock');
      sys.statusbar.setStyle('light'); sys.setHomebarStyle('light');
      sys.state.mode = 'lock'; sys.emit('mode', 'lock');
    });
    sys.on('nc', () => sys.applyChrome());

    /* ---------- 硬件按键 ---------- */
    ctx.on('power-press', () => sys.power.press());
    ctx.on('power-hold', () => sys.power.hold());
    ctx.on('volume-up', () => sys.volumeStep(+1));
    ctx.on('volume-down', () => sys.volumeStep(-1));

    /* ---------- 开机 ---------- */
    const boot = sys.layer('boot', 'pd-boot', '<div class="bt-logo">' + NS.sf('apple-logo', { size: 96, color: '#fff' }) + '</div><div class="bt-bar"><i></i></div>');
    function enterHome() {
      sys.lock.hideNow();
      sys.state.mode = 'home'; sys.emit('mode', 'home');
      sys.statusbar.setMode('normal');
      sys.applyChrome();
      if (ctx.openApp) setTimeout(() => sys.openApp(ctx.openApp, { instant: true }), 30);
    }
    if (ctx.fast) { boot.remove(); enterHome(); }
    else {
      sys.state.mode = 'boot'; sys.emit('mode', 'boot');
      sys.statusbar.hide(true);
      const fill = U.q('.bt-bar i', boot);
      ctx.timeout(() => U.q('.bt-bar', boot).classList.add('on'), 900);
      [[700, 0], [1300, 22], [1900, 48], [2500, 74], [3000, 93], [3350, 100]].forEach(([t, v]) => ctx.timeout(() => { fill.style.width = v + '%'; }, t));
      ctx.timeout(() => {
        sys.lock.lock({ silent: true });
        sys.statusbar.hide(false);
        boot.classList.add('bt-done');
        ctx.timeout(() => boot.remove(), 700);
        if (ctx.openApp) ctx.timeout(() => sys.lock.unlockThen(() => sys.openApp(ctx.openApp, { instant: true })), 900);
      }, 3700);
    }
    NS.current = sys; // 调试/截图脚本用：OSSim.ns.ipados.current
    ctx.cleanup(() => { if (NS.current === sys) NS.current = null; });
    return sys;
  };
})();
