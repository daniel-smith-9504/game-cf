/* ===========================================================
   Android · lock.js —— 开机动画 / 锁屏 / 息屏显示 / PIN / 电源菜单 / 音量面板 / 关机重启
   =========================================================== */
(function () {
  'use strict';
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.android = OSSim.ns.android || {};
  NS.mods = NS.mods || {};
  const { h, q, qa, esc, clamp, lerp, sleep, fmtDate } = OSSim.u;

  NS.mods.lock = function (sys) {
    const { ctx, S, art, ic, ui, EASE, tween, root } = sys;
    const L = sys.layers;

    L.lock.innerHTML = '<div class="a-lock">' +
      '<div class="lk-wall"></div><div class="lk-scrim"></div>' +
      '<div class="lk-main">' +
        '<div class="lk-padlock">' + ic('lock.f', 's20') + '</div>' +
        '<div class="lk-glance"></div>' +
        '<div class="lk-clock big"><div class="lc-h tnum"></div><div class="lc-m tnum"></div></div>' +
        '<div class="lk-notifs"></div>' +
        '<div class="lk-bottom"><button class="lk-sc rp" data-s="flash">' + ic('flashlight_off', 's20') + '</button>' +
          '<div class="lk-fp rp">' + ic('fingerprint', 's36') + '</div>' +
          '<button class="lk-sc rp" data-s="camera">' + ic('photo_camera', 's20') + '</button></div>' +
        '<div class="lk-hint">上滑即可解锁</div>' +
      '</div>' +
      '<div class="lk-pin"><div class="pin-top">' + ic('lock', 's20') + '<div class="pin-t">输入 PIN 码</div><div class="pin-dots"></div></div>' +
        '<div class="pin-pad">' + [1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => '<button class="pk rp" data-k="' + n + '">' + n + '</button>').join('') +
        '<button class="pk fn rp" data-k="del">' + ic('backspace', 's20') + '</button><button class="pk rp" data-k="0">0</button><button class="pk ok rp" data-k="ok">' + ic('keyboard_return', 's20') + '</button></div>' +
        '<button class="pin-emg rp">紧急呼救</button></div>' +
      '<div class="a-aod"><div class="aod-in"><div class="aod-clock"><div class="ac-h tnum"></div><div class="ac-m tnum"></div></div><div class="aod-date"></div><div class="aod-ni"></div></div></div>' +
      '</div>';
    const lock = q('.a-lock', L.lock), main = q('.lk-main', lock), pin = q('.lk-pin', lock), aod = q('.a-aod', lock);
    let locked = false, resumeState = 'home', pinBuf = '', unlockCb = null;

    /* ---------- 锁屏内容 ---------- */
    function renderLock() {
      const d = new Date(), w = sys.weather();
      const hh = S.h24 ? OSSim.u.pad(d.getHours()) : String((d.getHours() % 12) || 12).padStart(2, '0'), mm = OSSim.u.pad(d.getMinutes());
      q('.lc-h', lock).textContent = hh; q('.lc-m', lock).textContent = mm;
      q('.ac-h', aod).textContent = hh; q('.ac-m', aod).textContent = mm;
      const ds = OSSim.u.WD_S[d.getDay()] + ' ' + (d.getMonth() + 1) + '月' + d.getDate() + '日';
      q('.lk-glance', lock).innerHTML = '<span>' + ds + '</span><span class="lg-sep"></span>' + ic(w.icon, 's20 wx-' + w.kind) + '<span>' + w.temp + '°C</span>';
      q('.aod-date', aod).textContent = ds + ' · ' + w.temp + '°C';
      const ns = S.lockNotifs ? sys.notifs.filter(n => !n.ongoing || n.lock) : [];
      const nb = q('.lk-notifs', lock);
      q('.lk-clock', lock).classList.toggle('big', !ns.length);
      q('.lk-clock', lock).classList.toggle('small', !!ns.length);
      if (ns.length) { nb.innerHTML = ns.slice(0, 4).map(n => sys.shade.notifHtml(n)).join('') + (ns.length > 4 ? '<div class="lk-more">还有 ' + (ns.length - 4) + ' 条通知</div>' : ''); sys.shade.bindSwipes(nb); }
      else nb.innerHTML = '';
      const apps = []; sys.notifs.forEach(n => { if (!apps.includes(n.app)) apps.push(n.app); });
      q('.aod-ni', aod).innerHTML = apps.slice(0, 5).map(a => ic(sys.appSmallIcon(a), 's16')).join('');
      q('[data-s="flash"]', lock).classList.toggle('on', !!S.flash);
      q('[data-s="flash"]', lock).innerHTML = ic(S.flash ? 'flashlight_on.f' : 'flashlight_off', 's20');
      q('.lk-padlock', lock).innerHTML = ic(S.lockType === 'pin' && S.pin ? 'lock.f' : 'lock_open', 's20');
    }
    function applyLockWall() { q('.lk-wall', lock).style.backgroundImage = 'url("' + art.wallpaperUrl(S.lockWallpaper || S.wallpaper) + '")'; }
    applyLockWall();
    sys.on('wallpaper', applyLockWall);
    sys.on('set:lockWallpaper', applyLockWall);
    sys.on('minute', () => { if (locked || sys.state === 'aod') renderLock(); });
    sys.on('notifs', () => { if (locked || sys.state === 'aod') renderLock(); });
    sys.on('set', k => { if (locked && ['flash', 'h24', 'lockType'].includes(k)) renderLock(); });

    function showLock(anim) {
      locked = true;
      renderLock();
      lock.classList.add('on'); lock.classList.remove('pin-on');
      main.style.transform = ''; main.style.opacity = '';
      q('.lk-hint', lock).classList.remove('on');
      L.nav.classList.add('lk-hide');
      sys.setState('lock');
      if (anim) {
        qa('.lk-glance, .lk-clock, .lk-notifs, .lk-bottom, .lk-padlock', lock).forEach((el, i) => el.animate([{ opacity: 0, transform: 'translateY(24px) scale(.96)' }, { opacity: 1, transform: 'none' }], { duration: 600, delay: i * 40, easing: 'cubic-bezier(.05,.7,.1,1)', fill: 'backwards' }));
        q('.lk-wall', lock).animate([{ transform: 'scale(1.12)', filter: 'brightness(.5)' }, { transform: 'none', filter: 'none' }], { duration: 800, easing: 'cubic-bezier(.05,.7,.1,1)' });
      }
    }
    function hideLock() {
      locked = false; pinBuf = '';
      lock.classList.remove('on', 'pin-on');
      L.nav.classList.remove('lk-hide');
    }
    function doUnlock() {
      const cb = unlockCb; unlockCb = null;
      const H = sys.H();
      const from = { y: parseFloat(main.dataset.y || 0) };
      main.style.transition = 'transform .35s var(--android-ease-dec), opacity .3s linear';
      main.style.transform = 'translateY(' + (-H * .25) + 'px)'; main.style.opacity = '0';
      pin.style.transition = 'opacity .25s'; pin.style.opacity = '0';
      lock.classList.add('leaving');
      const st = resumeState === 'app' && sys.cur() ? 'app' : 'home';
      sys.setState(st);
      if (st === 'home') sys.launcher.reveal();
      else { const t = sys.cur(); if (t) t.el.animate([{ transform: 'scale(.92)', opacity: .4 }, { transform: 'none', opacity: 1 }], { duration: 450, easing: 'cubic-bezier(.05,.7,.1,1)' }); }
      setTimeout(() => {
        hideLock(); lock.classList.remove('leaving');
        main.style.transition = ''; main.style.transform = ''; main.style.opacity = ''; pin.style.opacity = ''; pin.style.transition = '';
        sys.emit('unlocked');
        if (sys.afterUnlock) { const f = sys.afterUnlock; sys.afterUnlock = null; f(); }
        cb && cb();
      }, 360);
    }
    function needPin() { return S.lockType === 'pin' && S.pin; }
    function tryUnlock(cb) {
      if (cb) unlockCb = cb;
      if (needPin()) { showPin(); return; }
      doUnlock();
    }
    function showPin() {
      pinBuf = ''; drawPin('输入 PIN 码');
      lock.classList.add('pin-on');
      main.style.transition = 'transform .3s var(--android-ease-dec), opacity .25s';
      main.style.transform = 'translateY(' + (-sys.H() * .12) + 'px)'; main.style.opacity = '0';
    }
    function hidePin() {
      lock.classList.remove('pin-on'); pinBuf = '';
      main.style.transform = ''; main.style.opacity = '';
      setTimeout(() => { main.style.transition = ''; }, 320);
    }
    function drawPin(t, err) {
      q('.pin-t', pin).textContent = t;
      q('.pin-t', pin).classList.toggle('err', !!err);
      q('.pin-dots', pin).innerHTML = pinBuf.split('').map(() => '<i></i>').join('');
    }
    function pinKey(k) {
      if (k === 'del') pinBuf = pinBuf.slice(0, -1);
      else if (k === 'ok') {
        if (pinBuf === S.pin) { drawPin('输入 PIN 码'); doUnlock(); return; }
        pinBuf = ''; drawPin('PIN 码错误', true);
        q('.pin-dots', pin).animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-12px)' }, { transform: 'translateX(10px)' }, { transform: 'translateX(-6px)' }, { transform: 'none' }], { duration: 360 });
        return;
      } else if (pinBuf.length < 16) pinBuf += k;
      drawPin(pinBuf.length ? '输入 PIN 码' : '输入 PIN 码');
      if (pinBuf.length === S.pin.length && pinBuf === S.pin) setTimeout(() => { if (pinBuf === S.pin) doUnlock(); }, 120);
    }
    pin.addEventListener('click', e => {
      const k = e.target.closest('.pk'); if (k) { pinKey(k.dataset.k); return; }
      if (e.target.closest('.pin-emg')) emergency();
    });
    ctx.listen(window, 'keydown', e => {
      if (!locked || !lock.classList.contains('pin-on')) return;
      if (/^\d$/.test(e.key)) pinKey(e.key); else if (e.key === 'Backspace') pinKey('del'); else if (e.key === 'Enter') pinKey('ok');
    });

    /* 锁屏手势：上滑解锁（跟手） */
    main.addEventListener('pointerdown', e => {
      if (e.button > 0 || !locked) return;
      if (e.target.closest('.nf')) return;
      const sc = e.target.closest('.lk-sc'), fp = e.target.closest('.lk-fp');
      const p0 = sys.pt(e); let moved = false, vy = 0, last = p0, lt = performance.now(), lpDone = false;
      const lpT = sc ? setTimeout(() => {
        lpDone = true;
        sc.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.18)' }, { transform: 'scale(1)' }], { duration: 300 });
        if (sc.dataset.s === 'flash') { sys.toggle('flash'); renderLock(); }
        else { unlockCb = () => sys.openApp('camera', { from: null }); doUnlock(); }
      }, 420) : null;
      const mv = ev => {
        const p = sys.pt(ev), dy = p.y - p0.y, now = performance.now();
        vy = (p.y - last.y) / Math.max(1, now - lt); last = p; lt = now;
        if (!moved && Math.abs(dy) < 8) return;
        if (!moved) { clearTimeout(lpT); moved = true; main.style.transition = 'none'; }
        const up = Math.max(0, -dy);
        main.style.transform = 'translateY(' + (-up * .6) + 'px)'; main.style.opacity = String(1 - Math.min(1, up / (sys.H() * .45)));
        q('.lk-wall', lock).style.transform = 'scale(' + (1 + Math.min(1, up / sys.H()) * .06) + ')';
      };
      const upF = ev => {
        clearTimeout(lpT);
        window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', upF); window.removeEventListener('pointercancel', upF);
        q('.lk-wall', lock).style.transform = '';
        if (moved) sys.swallowClick();
        if (lpDone) return;
        if (!moved) {
          if (fp) return fingerprint();
          if (sc) { hint(sc.dataset.s === 'flash' ? '按住即可开启手电筒' : '按住即可打开相机'); return; }
          hint();
          return;
        }
        const up = -(last.y - p0.y);
        main.style.transition = '';
        if (up > sys.H() * .18 || vy < -.5) tryUnlock();
        else { main.style.transition = 'transform .3s var(--android-ease-dec), opacity .3s'; main.style.transform = ''; main.style.opacity = ''; }
      };
      window.addEventListener('pointermove', mv); window.addEventListener('pointerup', upF); window.addEventListener('pointercancel', upF);
    });
    pin.addEventListener('pointerdown', e => {
      if (e.target.closest('button')) return;
      const p0 = sys.pt(e);
      const upF = ev => { window.removeEventListener('pointerup', upF); if (sys.pt(ev).y - p0.y > 60) hidePin(); };
      window.addEventListener('pointerup', upF);
    });
    let hintT = null;
    function hint(t) {
      const el = q('.lk-hint', lock); el.textContent = t || (needPin() ? '上滑即可输入 PIN 码' : '上滑即可解锁');
      el.classList.add('on');
      main.animate([{ transform: 'none' }, { transform: 'translateY(-14px)' }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2,0,0,1)' });
      clearTimeout(hintT); hintT = setTimeout(() => el.classList.remove('on'), 2200);
    }
    function fingerprint() {
      const fp = q('.lk-fp', lock);
      fp.classList.add('scan');
      setTimeout(() => { fp.classList.remove('scan'); doUnlock(); }, 520);
    }

    /* ---------- 锁屏 / 息屏 ---------- */
    function lockNow() {
      if (locked) return;
      if (sys.state === 'boot' || sys.state === 'off') return;
      resumeState = sys.state === 'recents' ? 'home' : sys.state === 'aod' ? resumeState : sys.state;
      if (sys.state === 'recents') sys.leaveRecents();
      sys.closeShade(true); sys.dismissHun && sys.dismissHun();
      showLock(false);
    }
    function screenOff() {
      if (sys.state === 'boot' || sys.state === 'off') return;
      if (!locked) lockNow();
      renderLock();
      aod.classList.add('on'); lock.classList.add('aod');
      sys.setState('aod');
      aodShift();
    }
    function wake() {
      if (sys.state !== 'aod') return;
      aod.classList.remove('on'); lock.classList.remove('aod');
      showLock(true);
    }
    function aodShift() { const r = OSSim.u.rng(Date.now() % 1000); q('.aod-in', aod).style.transform = 'translate(' + Math.round((r() - .5) * 16) + 'px,' + Math.round((r() - .5) * 24) + 'px)'; }
    let aodTap = 0;
    aod.addEventListener('pointerdown', () => { const n = Date.now(); if (n - aodTap < 400) wake(); aodTap = n; });
    aod.addEventListener('dblclick', wake);

    // 自动锁屏（屏幕超时）
    let idleT = 0;
    const bump = () => { idleT = Date.now(); };
    ctx.listen(root, 'pointerdown', bump, true); ctx.listen(window, 'keydown', bump);
    bump();
    ctx.interval(() => {
      if (!['home', 'app', 'recents', 'lock'].includes(sys.state)) return;
      if (sys.cur && sys.cur() && sys.cur().keepAwake) { bump(); return; }
      const lim = (S.timeout || 300) * 1000;
      if (Date.now() - idleT > lim) screenOff();
    }, 2000);

    /* ---------- 开机 ---------- */
    async function boot() {
      sys.setState('boot');
      L.boot.innerHTML = '<div class="a-boot"><div class="bt-logo"><div class="bt-dots"><i></i><i></i><i></i><i></i></div><div class="bt-word">android</div></div></div>';
      const b = q('.a-boot', L.boot);
      await sleep(300);
      b.classList.add('go');
      await sleep(3300);
      showLock(true);
      sys.setState('lock');
      b.classList.add('out');
      await sleep(500);
      L.boot.innerHTML = '';
    }
    function skipToHome() {
      L.boot.innerHTML = '';
      hideLock();
      sys.setState('home');
    }

    /* ---------- 关机 / 重启 ---------- */
    async function powerAnim(kind) {
      closePM();
      const el = h('<div class="a-pwr a-modal"><div class="pw-card"><svg class="m-spin" viewBox="0 0 48 48"><circle cx="24" cy="24" r="18"/></svg><div>' + (kind === 'off' ? '正在关机…' : '正在重启…') + '</div></div></div>');
      L.ovl.appendChild(el);
      sys.setState('off');
      await sleep(1700);
      el.classList.add('black');
      await sleep(500);
      ctx.store.set('settings', S);
      ctx.power(kind === 'off' ? 'off' : 'restart');
    }
    sys.shutdown = () => powerAnim('off');
    sys.restart = () => powerAnim('restart');

    /* ---------- 电源菜单 ---------- */
    let pm = null, pmUn = null;
    function powerMenu() {
      if (pm || ['boot', 'off'].includes(sys.state)) return;
      if (sys.state === 'aod') wake();
      sys.closeShade(true);
      pm = h('<div class="a-pm a-modal"><div class="pm-in">' +
        '<div class="pm-grid">' +
          '<button class="pm-t sos rp" data-a="sos">' + ic('emergency_home.f', 's32') + '<span>紧急呼救</span></button>' +
          '<button class="pm-t rp" data-a="lockdown">' + ic('lock', 's32') + '<span>锁定</span></button>' +
          '<button class="pm-t rp" data-a="off">' + ic('power_settings_new', 's32') + '<span>关机</span></button>' +
          '<button class="pm-t rp" data-a="restart">' + ic('restart_alt', 's32') + '<span>重启</span></button>' +
        '</div><button class="pm-shot rp" data-a="shot">' + ic('screenshot', 's20') + '<span>屏幕截图</span></button></div></div>');
      L.ovl.appendChild(pm);
      pmUn = sys.pushBack(closePM);
      pm.addEventListener('click', e => {
        const b = e.target.closest('[data-a]');
        if (!b) { closePM(); return; }
        const a = b.dataset.a;
        if (a === 'off') return powerAnim('off');
        if (a === 'restart') return powerAnim('restart');
        closePM();
        if (a === 'lockdown') { lockNow(); sys.toast('已锁定，需使用 PIN 码或滑动解锁'); }
        else if (a === 'shot') setTimeout(() => sys.screenshot(), 300);
        else if (a === 'sos') emergency();
      });
    }
    function closePM() { if (!pm) return; const p = pm; pm = null; if (pmUn) { pmUn(); pmUn = null; } p.classList.add('out'); setTimeout(() => p.remove(), 220); }
    sys.powerMenu = powerMenu;

    function emergency() {
      let n = 5;
      const el = h('<div class="a-sos a-modal"><div class="sos-t">紧急呼救</div><div class="sos-n tnum">5</div><div class="sos-s">正在倒计时，将拨打 112（模拟，不会真的拨打）</div><button class="m-btn lg sos-c rp">取消</button></div>');
      L.ovl.appendChild(el);
      const un = sys.pushBack(close);
      const t = setInterval(() => {
        n--; q('.sos-n', el).textContent = n;
        if (n <= 0) { clearInterval(t); q('.sos-s', el).textContent = '这是界面复刻，不会拨打真实电话。'; q('.sos-c', el).textContent = '关闭'; }
      }, 1000);
      function close() { clearInterval(t); un(); el.classList.add('out'); setTimeout(() => el.remove(), 250); }
      q('.sos-c', el).addEventListener('click', close);
    }

    /* ---------- 音量面板 ---------- */
    let volEl = null, volT = null, volUn = null;
    const STREAMS = [['media', '媒体', 'music_note'], ['ring', '铃声', 'notifications'], ['alarm', '闹钟', 'alarm'], ['call', '通话', 'call']];
    function volIcon(k, v) {
      if (k === 'media') return v === 0 ? 'volume_off' : v < 6 ? 'volume_mute' : 'volume_up';
      if (k === 'ring') return S.ringer === 'vibrate' ? 'vibration' : S.ringer === 'silent' || v === 0 ? 'notifications_off' : 'notifications';
      return STREAMS.find(s => s[0] === k)[2];
    }
    function showVol(expanded) {
      if (!volEl) {
        volEl = h('<div class="a-vol"><button class="vl-ring rp"></button><div class="vl-sls"></div><button class="vl-more rp">' + ic('more_horiz') + '</button></div>');
        L.ovl.appendChild(volEl);
        volEl.addEventListener('click', e => {
          if (e.target.closest('.vl-ring')) { S.ringer = S.ringer === 'ring' ? 'vibrate' : S.ringer === 'vibrate' ? 'silent' : 'ring'; sys.set('ringer', S.ringer); drawVol(); }
          if (e.target.closest('.vl-more')) { volEl.classList.toggle('exp'); drawVol(); }
          if (e.target.closest('.vl-set')) { hideVol(); const go = () => sys.openApp('settings', { args: { page: 'sound' }, from: null }); if (locked) unlock(go); else go(); }
        });
        requestAnimationFrame(() => volEl && volEl.classList.add('on'));
        volUn = sys.pushBack(hideVol);
      }
      if (expanded) volEl.classList.add('exp');
      drawVol();
      clearTimeout(volT); volT = setTimeout(hideVol, 3000);
    }
    function drawVol() {
      const exp = volEl.classList.contains('exp');
      const ss = exp ? STREAMS : STREAMS.slice(0, 1);
      q('.vl-ring', volEl).innerHTML = ic(S.ringer === 'vibrate' ? 'vibration' : S.ringer === 'silent' ? 'notifications_off' : 'notifications_active', 's20');
      const box = q('.vl-sls', volEl);
      box.innerHTML = ss.map(s => { const v = S.vol[s[0]]; return '<div class="vl-col"><div class="vl-sl" data-k="' + s[0] + '" style="--v:' + (v / 15) + '"><div class="fill"></div>' + ic(volIcon(s[0], v), 's20 vl-i') + '</div>' + (exp ? '<div class="vl-lb">' + s[1] + '</div>' : '') + '</div>'; }).join('') +
        (exp ? '<button class="vl-set rp">' + ic('settings', 's20') + '</button>' : '');
      qa('.vl-sl', box).forEach(el => {
        el.addEventListener('pointerdown', e => {
          e.stopPropagation(); e.preventDefault();
          clearTimeout(volT);
          try { el.setPointerCapture(e.pointerId); } catch (er) {}
          const k = el.dataset.k, r = el.getBoundingClientRect();   // 按下时量一次
          let icName = volIcon(k, S.vol[k]);
          const set = ev => {
            const f = clamp(1 - (ev.clientY - r.top) / r.height, 0, 1);
            const v = Math.round(f * 15);
            if (v === S.vol[k]) return;
            // 拖动中只改内存（setLive）和这一根滑条；图标只在换档时替换
            sys.setLive('vol', Object.assign({}, S.vol, { [k]: v })); el.style.setProperty('--v', v / 15);
            const nn = volIcon(k, v); if (nn !== icName) { icName = nn; q('.vl-i', el).outerHTML = ic(nn, 's20 vl-i'); }
          };
          set(e);
          const up = () => { window.removeEventListener('pointermove', set); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); sys.commit(); volT = setTimeout(hideVol, 3000); };
          window.addEventListener('pointermove', set); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
        });
      });
    }
    function hideVol() {
      if (!volEl) return;
      const v = volEl; volEl = null; clearTimeout(volT);
      if (volUn) { volUn(); volUn = null; }
      v.classList.remove('on'); setTimeout(() => v.remove(), 250);
    }
    function vol(d) {
      if (['boot', 'off', 'aod'].includes(sys.state)) return;
      const k = 'media';
      const v = clamp(S.vol[k] + d, 0, 15);
      S.vol = Object.assign({}, S.vol, { [k]: v }); sys.set('vol', S.vol);
      showVol();
    }
    sys.showVolume = showVol;

    /* ---------- 硬件按键 ---------- */
    ctx.on('power-press', () => {
      if (pm) { closePM(); return; }
      if (sys.state === 'boot' || sys.state === 'off') return;
      if (sys.state === 'aod') wake(); else screenOff();
    });
    ctx.on('power-hold', () => powerMenu());
    // Pixel 外框的音量摇杆分上下两段，分别发 volume-up / volume-down
    ctx.on('volume-up', () => vol(1));
    ctx.on('volume-down', () => vol(-1));

    function unlock(cb) { if (!locked) { cb && cb(); return; } if (sys.state === 'aod') wake(); tryUnlock(cb); }
    return { boot, skipToHome, lock: lockNow, unlock, screenOff, wake, powerMenu, isLocked: () => locked, render: renderLock };
  };
})();
