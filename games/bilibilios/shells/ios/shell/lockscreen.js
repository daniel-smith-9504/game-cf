/* ===========================================================
   iOS · shell/lockscreen.js —— 锁屏 / 通知中心（同一个"封面"）+ 密码页
   封面位置 y：0 = 盖住屏幕；-h = 收起在屏幕上方
   sys.lock = { lock(), isLocked, open(dyStart) 拖拽解锁, showNC(), hideNC(), dragFromTop(p) … }
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ios;
  const U = OSSim.u;

  NS.lockscreen = function (sys) {
    const { ctx, settings, G } = sys;
    const el = sys.layer('lock', 'ios-lock',
      '<div class="lk-wall"></div>' +
      '<div class="lk-dim"></div>' +
      '<div class="lk-top"><div class="lk-padlock"></div><div class="lk-date"></div><div class="lk-time"></div></div>' +
      '<div class="lk-wall-fg"></div>' +
      '<div class="lk-widgets"></div>' +
      '<div class="lk-notifs ios-scroll"><div class="lk-notifs-in"></div></div>' +
      '<div class="lk-actions"><button class="lk-act" data-act="flash"></button><button class="lk-act" data-act="camera"></button></div>' +
      '<div class="lk-hint">向上轻扫以打开</div>' +
      '<div class="lk-pass"></div>');
    const wall = U.q('.lk-wall', el), fgWall = U.q('.lk-wall-fg', el), timeEl = U.q('.lk-time', el), dateEl = U.q('.lk-date', el);
    const pad = U.q('.lk-padlock', el), widgets = U.q('.lk-widgets', el), notifIn = U.q('.lk-notifs-in', el), passEl = U.q('.lk-pass', el);
    const hint = U.q('.lk-hint', el);
    let y = 0, anim = null, locked = true, nc = false, unlockedFace = false;

    /* ---------- 绘制 ---------- */
    function paintWall() {
      const wp = NS.wallpaper(settings.wallLock, { dark: settings.dark });
      wall.style.backgroundImage = 'url("' + wp.bg + '")';
      const depth = wp.fg && settings.wallDepth;
      fgWall.style.backgroundImage = depth ? 'url("' + wp.fg + '")' : 'none';
      U.rasterBg(wall, wp.bg); U.rasterBg(fgWall, depth ? wp.fg : null);   // 空闲时换成位图（解锁/通知中心拖动时不用每帧重新渲染 SVG）
      el.classList.toggle('lk-has-depth', !!depth);
    }
    function paintClock() {
      const d = new Date();
      const t = NS.fmtTime(d);
      const w = sys.metrics.w;
      const fs = Math.round(Math.min(118, w * 0.3));
      timeEl.innerHTML = '<svg width="' + w + '" height="' + Math.round(fs * 0.98) + '" viewBox="0 0 ' + w + ' ' + Math.round(fs * 0.98) + '">' +
        '<text x="' + (w / 2) + '" y="' + Math.round(fs * 0.86) + '" text-anchor="middle" font-size="' + fs + '" font-weight="620" letter-spacing="' + (-fs * 0.035).toFixed(1) +
        '" fill="#fff" stroke="#fff" stroke-width="' + (fs * 0.035).toFixed(1) + '" stroke-linejoin="round" paint-order="stroke" font-family="\'SF Pro Rounded\', \'OSSim Inter\', sans-serif" style="font-feature-settings:\'tnum\' 0,\'ss01\'">' + t + '</text></svg>';
      dateEl.textContent = (d.getMonth() + 1) + '月' + d.getDate() + '日 ' + U.WD_L[d.getDay()];
    }
    function paintWidgets() {
      const lv = sys.battery.level;
      const ring = (p, inner) => '<svg viewBox="0 0 48 48" class="lkw-ring"><circle cx="24" cy="24" r="20.5" fill="none" stroke="rgba(255,255,255,.28)" stroke-width="4"/>' +
        '<circle cx="24" cy="24" r="20.5" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-dasharray="' + (128.8 * p).toFixed(1) + ' 200" transform="rotate(-90 24 24)"/></svg>' + inner;
      widgets.innerHTML =
        '<div class="lkw lkw-circ">' + ring(lv / 100, '<div class="lkw-c">' + NS.sf('battery-100', { size: 18, color: '#fff' }) + '<b>' + lv + '</b></div>') + '</div>' +
        '<div class="lkw lkw-circ"><div class="lkw-c lkw-wx">' + NS.sf('cloud-fill', { size: 20, color: '#fff' }) + '<b>14°</b></div></div>' +
        '<div class="lkw lkw-rect"><div class="lkw-r1">' + NS.sf('calendar', { size: 13, color: '#fff', weight: 2.2 }) + '<span>明天</span></div><div class="lkw-r2">项目周会</div><div class="lkw-r3">10:00 · 3 号会议室</div></div>';
    }
    function paintPad() {
      pad.innerHTML = NS.sf(locked && !unlockedFace && !nc ? 'lock-fill' : 'lock-open-fill', { size: 20, color: '#fff', weight: 2.2 });
      pad.classList.toggle('lk-pad-open', !(locked && !unlockedFace) || nc);
    }
    paintWall(); paintClock(); paintWidgets(); paintPad();
    sys.on('minute', paintClock);
    sys.on('battery', paintWidgets);
    sys.on('settings', ch => { if ('wallLock' in ch || 'dark' in ch || 'wallDepth' in ch) paintWall(); });
    sys.on('resize', () => { paintClock(); place(y); });

    /* ---------- 底部按钮：手电筒 / 相机 ---------- */
    const btnFlash = U.q('[data-act=flash]', el), btnCam = U.q('[data-act=camera]', el);
    function paintActs() {
      const on = !!sys.state.flashlight;
      btnFlash.classList.toggle('on', on);
      btnFlash.innerHTML = NS.sf(on ? 'flashlight-on' : 'flashlight', { size: 26, color: on ? '#000' : '#fff' });
      btnCam.innerHTML = NS.sf('camera-fill', { size: 26, color: '#fff' });
    }
    paintActs();
    sys.on('flashlight', paintActs);
    btnFlash.addEventListener('click', () => { sys.setFlashlight(!sys.state.flashlight); NS.haptic(12); });
    btnCam.addEventListener('click', () => { NS.haptic(12); finishUnlock(true).then(() => sys.openApp && sys.openApp('camera')); });

    /* ---------- 通知 ---------- */
    function paintNotifs() {
      const list = sys.notifs ? sys.notifs.list() : [];
      notifIn.innerHTML = liveHTML() + (nc ? '<div class="lk-nc-title">' + (list.length ? '通知中心' : '') + '</div>' : '') +
        list.map(n => NS.notifCardHTML(n, sys)).join('') +
        (nc && !list.length ? '<div class="lk-nc-empty">没有旧通知</div>' : '');
    }
    NS.notifCardHTML = NS.notifCardHTML || function (n) {
      return '<div class="ios-notif" data-id="' + n.id + '">' + NS.iconHTML(n.app, 38) + '<div class="nt-body"><div class="nt-head"><b>' + U.esc(n.title) + '</b><span>' + U.esc(NS.notifTime(n.time)) + '</span></div><div class="nt-text">' + U.esc(n.body) + '</div></div></div>';
    };
    /* 实时活动：正在播放 / 计时器（锁屏和通知中心顶部） */
    function liveHTML() {
      let h = '';
      const mu = sys.music;
      if (mu && mu.active) {
        const tr = mu.track, p = mu.pos(), d = tr.d * 1000;
        h += '<div class="lk-live lk-np"><div class="np-top"><span class="np-art" style="background-image:url(\'' + NS.albumArt(tr, 96) + '\')"></span><div class="np-t"><b>' + U.esc(tr.t) + '</b><span>' + U.esc(tr.a) + '</span></div><span class="np-air">' + NS.sf('airplay', { size: 20, color: 'currentColor' }) + '</span></div>' +
          '<div class="np-bar"><span class="np-t0">' + NS.fmtDur(p) + '</span><div class="np-track"><i style="width:' + (p / d * 100).toFixed(1) + '%"></i></div><span class="np-t1">-' + NS.fmtDur(d - p) + '</span></div>' +
          '<div class="np-ctl"><button data-np="prev">' + NS.sf('backward-fill', { size: 26 }) + '</button><button data-np="play">' + NS.sf(mu.playing ? 'pause-fill' : 'play-fill', { size: 32 }) + '</button><button data-np="next">' + NS.sf('forward-fill', { size: 26 }) + '</button></div></div>';
      }
      const tm = sys.clock && sys.clock.timer.state();
      if (tm && tm.running) h += '<div class="lk-live lk-tm"><span class="lt-ic">' + NS.sf('timer', { size: 22, color: '#ff9f0a', weight: 2.2 }) + '</span><div class="lt-t"><span>' + U.esc(tm.label) + '</span><b class="lt-left">' + NS.fmtDur(tm.remain + 999) + '</b></div><button data-tm="' + (tm.paused ? 'resume' : 'pause') + '">' + NS.sf(tm.paused ? 'play-fill' : 'pause-fill', { size: 18, color: '#ff9f0a' }) + '</button><button data-tm="cancel" class="x">' + NS.sf('xmark', { size: 16, color: '#fff', weight: 2.6 }) + '</button></div>';
      return h;
    }
    U.on(notifIn, 'click', '[data-np]', (e, b) => { e.stopPropagation(); const a = b.getAttribute('data-np'); if (a === 'play') sys.music.toggle(); else if (a === 'next') sys.music.next(); else sys.music.prev(); });
    U.on(notifIn, 'click', '[data-tm]', (e, b) => { e.stopPropagation(); sys.clock.timer[b.getAttribute('data-tm')](); });
    sys.on('music', () => paintNotifs());
    sys.on('timer', () => paintNotifs());
    sys.on('second', () => {
      if (y <= -sys.metrics.h + 1) return;
      const mu = sys.music;
      if (mu && mu.active && mu.playing) { const tr = mu.track, p = mu.pos(), d = tr.d * 1000; const t = U.q('.np-track i', notifIn); if (t) { t.style.width = (p / d * 100).toFixed(1) + '%'; U.q('.np-t0', notifIn).textContent = NS.fmtDur(p); U.q('.np-t1', notifIn).textContent = '-' + NS.fmtDur(d - p); } }
      const tm = sys.clock && sys.clock.timer.state(); const lt = U.q('.lt-left', notifIn); if (tm && tm.running && lt) lt.textContent = NS.fmtDur(tm.remain + 999);
    });
    sys.on('notifs', paintNotifs);
    U.on(notifIn, 'click', '.ios-notif', (e, card) => {
      const n = sys.notifs && sys.notifs.get(card.getAttribute('data-id'));
      if (!n) return;
      finishUnlock().then(() => { sys.notifs.remove(n.id); if (n.app && sys.openApp) sys.openApp(n.app, n.params); });
    });
    paintNotifs();

    /* ---------- 位置与动画 ---------- */
    function place(v) {
      y = v;
      const h = sys.metrics.h;
      el.style.transform = v ? 'translate3d(0,' + v + 'px,0)' : '';
      el.style.visibility = v <= -h + 0.5 ? 'hidden' : '';
      const p = U.clamp(-v / h, 0, 1); // 0 盖住 → 1 收起
      sys.emit('cover', p);
    }
    function animateTo(target, v0) {
      if (anim) anim.stop();
      const h = sys.metrics.h;
      return (anim = NS.spring({ from: y, to: target, velocity: v0 || 0, response: 0.42, damping: 1, onUpdate: place })).promise;
    }

    /* 解锁完成（或进入密码页） */
    function finishUnlock(skipPass) {
      if (nc) { return hideNC(); }
      if (locked && settings.passcode && !settings.faceid && !skipPass) { showPass(); return Promise.resolve(false); }
      locked = false;
      sys.state.locked = false;
      const h = sys.metrics.h;
      sys.emit('unlocking');
      return animateTo(-h, -1200).then(() => { sys.emit('unlocked'); el.classList.remove('lk-passmode'); return true; });
    }
    function lock(opts) {
      opts = opts || {};
      if (anim) anim.stop();
      locked = true; nc = false; unlockedFace = false;
      sys.state.locked = true;
      el.classList.remove('lk-ncmode', 'lk-passmode');
      passEl.innerHTML = '';
      place(0);
      paintPad(); paintNotifs(); paintClock();
      sys.emit('locked');
      if (settings.faceid && !opts.noFace) faceScan();
    }
    let faceT = null;
    function faceScan() {
      clearTimeout(faceT);
      faceT = ctx.timeout(() => {
        if (!locked || sys.state.screenOff) return;
        unlockedFace = true; paintPad();
        pad.classList.add('lk-pad-bounce');
        hint.textContent = '向上轻扫以打开';
        setTimeout(() => pad.classList.remove('lk-pad-bounce'), 500);
      }, 900);
    }
    sys.on('wake', () => { if (locked) { unlockedFace = false; paintPad(); if (settings.faceid) faceScan(); } });

    /* ---------- 通知中心（解锁状态下从顶部拉下封面） ---------- */
    function showNC(v0) {
      nc = true; el.classList.add('lk-ncmode'); paintPad(); paintNotifs();
      sys.emit('nc', true);
      return animateTo(0, v0);
    }
    function hideNC(v0) {
      const h = sys.metrics.h;
      return animateTo(-h, v0 || -800).then(() => { nc = false; el.classList.remove('lk-ncmode'); sys.emit('nc', false); return true; });
    }
    const ncDrag = {
      start() { if (anim) anim.stop(); nc = true; el.classList.add('lk-ncmode'); paintPad(); paintNotifs(); el.style.visibility = ''; },
      move(p) { const h = sys.metrics.h; place(Math.min(0, -h + Math.max(0, p.dy))); },
      end(p) {
        const h = sys.metrics.h;
        if (p.vy > 300 || (p.vy > -200 && y > -h * 0.6)) showNC(p.vy); else hideNC(p.vy);
      }
    };

    /* ---------- 上滑解锁（底部横条或锁屏下半部分） ---------- */
    const upDrag = {
      start() { if (anim) anim.stop(); hint.classList.add('lk-hint-hide'); },
      move(p) {
        const dy = Math.min(0, p.dy);
        place(passEl.firstChild && el.classList.contains('lk-passmode') ? 0 : dy);
      },
      end(p) {
        const h = sys.metrics.h;
        hint.classList.remove('lk-hint-hide');
        if (p.vy < -350 || y < -h * 0.28) finishUnlock();
        else animateTo(0, p.vy);
      }
    };
    G.pan(el, {
      axis: 'y', dir: 'up',
      filter(e, p) { return !e.target.closest('.lk-act, .lk-pass, .ios-notif') && (p.y > sys.metrics.h * 0.55 || nc); },
      start: upDrag.start, move: upDrag.move, end: upDrag.end
    });
    hint.addEventListener('click', () => { hint.classList.remove('lk-hint-nudge'); void hint.offsetWidth; hint.classList.add('lk-hint-nudge'); });

    /* ---------- 密码页 ---------- */
    let code = '';
    function showPass() {
      code = '';
      el.classList.add('lk-passmode');
      animateTo(0);
      const keys = [['1', ''], ['2', 'A B C'], ['3', 'D E F'], ['4', 'G H I'], ['5', 'J K L'], ['6', 'M N O'], ['7', 'P Q R S'], ['8', 'T U V'], ['9', 'W X Y Z'], ['0', '']];
      passEl.innerHTML = '<div class="pc-in"><div class="pc-lock">' + NS.sf('lock-fill', { size: 18, color: '#fff' }) + '</div><div class="pc-title">输入密码</div>' +
        '<div class="pc-dots">' + '<i></i>'.repeat(6) + '</div><div class="pc-keys">' +
        keys.slice(0, 9).map(k => '<button class="pc-key" data-k="' + k[0] + '"><b>' + k[0] + '</b><small>' + k[1] + '</small></button>').join('') +
        '<span></span><button class="pc-key" data-k="0"><b>0</b></button><span></span></div>' +
        '<div class="pc-foot"><button data-pc="sos">紧急情况</button><button data-pc="cancel">取消</button></div></div>';
      paintDots();
    }
    function paintDots() {
      U.qa('.pc-dots i', passEl).forEach((d, i) => d.classList.toggle('on', i < code.length));
      const c = U.q('[data-pc=cancel]', passEl); if (c) c.textContent = code.length ? '删除' : '取消';
    }
    U.on(passEl, 'click', '.pc-key', (e, b) => {
      if (code.length >= 6) return;
      code += b.getAttribute('data-k'); paintDots(); NS.haptic(6);
      if (code.length === 6) setTimeout(() => { locked = false; sys.state.locked = false; finishUnlock(true); setTimeout(() => { passEl.innerHTML = ''; }, 500); }, 160);
    });
    U.on(passEl, 'click', '[data-pc]', (e, b) => {
      const k = b.getAttribute('data-pc');
      if (k === 'cancel') { if (code.length) { code = code.slice(0, -1); paintDots(); } else { el.classList.remove('lk-passmode'); setTimeout(() => { if (!el.classList.contains('lk-passmode')) passEl.innerHTML = ''; }, 400); } }
      if (k === 'sos' && sys.emergency) sys.emergency.dialer();
    });

    /* 通知左滑清除 */
    G.pan(notifIn, {
      axis: 'x', dir: 'left',
      filter: e => !!e.target.closest('.ios-notif'),
      start(p, e) { this.card = e.target.closest('.ios-notif'); this.card.style.transition = 'none'; },
      move(p) { this.card.style.transform = 'translateX(' + Math.min(0, p.dx) + 'px)'; this.card.style.opacity = String(1 + Math.min(0, p.dx) / 400); },
      end(p) {
        const card = this.card; card.style.transition = 'transform .3s cubic-bezier(.3,1,.5,1), opacity .3s';
        if (p.dx < -120 || p.vx < -600) { card.style.transform = 'translateX(-110%)'; card.style.opacity = '0'; setTimeout(() => sys.notifs && sys.notifs.remove(card.getAttribute('data-id')), 260); }
        else { card.style.transform = ''; card.style.opacity = ''; }
      }
    });
    /* 锁屏向左滑：打开相机 */
    G.pan(el, {
      axis: 'x', dir: 'left',
      filter: e => locked && !nc && !e.target.closest('.ios-notif, .lk-live, .lk-pass, .lk-act'),
      start() { el.style.transition = 'none'; },
      move(p) { el.style.transform = 'translate3d(' + Math.min(0, p.dx) + 'px,0,0)'; },
      end(p) {
        const w = sys.metrics.w;
        if (p.dx < -w * 0.35 || p.vx < -700) {
          el.style.transition = 'transform .3s cubic-bezier(.3,1,.5,1)'; el.style.transform = 'translate3d(' + -w + 'px,0,0)';
          setTimeout(() => { el.style.transition = ''; finishUnlock(true).then(() => sys.openApp('camera', { instant: true })); }, 280);
        } else { el.style.transition = 'transform .35s cubic-bezier(.3,1.2,.5,1)'; el.style.transform = ''; setTimeout(() => { el.style.transition = ''; }, 360); }
      }
    });

    sys.lock = {
      el, lock, finishUnlock, showNC, hideNC, ncDrag, upDrag,
      get isLocked() { return locked; }, get ncOpen() { return nc && y > -sys.metrics.h + 1; },
      hideNow() { if (anim) anim.stop(); locked = false; sys.state.locked = false; place(-sys.metrics.h); },
      get y() { return y; }
    };
  };
})();
