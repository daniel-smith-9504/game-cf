/* ===========================================================
   iPadOS · shell/power.js —— 电源键（短按锁屏/熄屏、长按"滑动来关机"）、音量 HUD、横幅通知、提示条、角标、自动锁定、夜览
   sys.power = { press(), hold(), showOff(), shutdown(), restart() }   sys.volumeStep(±1)   sys.toast(text, { icon })
   sys.deliver(n) 推送通知（锁屏/通知中心 + 解锁时的横幅）   sys.setBadge(id, n)
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ipados;
  const U = OSSim.u;

  NS.power = function (sys) {
    const { ctx, settings } = sys;

    /* ---------- 熄屏 ---------- */
    const off = sys.layer('off', 'pd-screenoff');
    function screenOff() {
      sys.state.screenOff = true; off.classList.add('on');
      if (!sys.state.locked) sys.lock.lock({});
      sys.emit('screen', false);
    }
    function screenOn() { sys.state.screenOff = false; off.classList.remove('on'); sys.lock.refresh(); sys.emit('screen', true); poke(); }
    off.addEventListener('click', screenOn);

    /* ---------- 滑动来关机 ---------- */
    const pw = sys.layer('power', 'pd-poweroff',
      '<div class="po-slider"><div class="po-fill"></div><div class="po-knob">' + NS.sf('power', { size: 26, weight: 2.4 }) + '</div><span class="po-text">滑动来关机</span></div>' +
      '<button class="po-cancel">' + NS.sf('xmark', { size: 24, weight: 2.4 }) + '</button><div class="po-cancel-t">取消</div>' +
      '<div class="po-spin"><span class="pd-spinner">' + '<i></i>'.repeat(8) + '</span></div>');
    U.qa('.po-spin i', pw).forEach((i, k) => { i.style.transform = 'rotate(' + (k * 45) + 'deg)'; i.style.animationDelay = (k * 0.125 - 1) + 's'; });
    const knob = U.q('.po-knob', pw), fill = U.q('.po-fill', pw), text = U.q('.po-text', pw);
    let pwOpen = false;
    function showOff() {
      sys.closeOverlays && sys.closeOverlays();
      pwOpen = true; pw.classList.add('on'); pw.classList.remove('shutting');
      setKnob(0);
    }
    function hideOff() { pwOpen = false; pw.classList.remove('on'); }
    const trackW = () => U.q('.po-slider', pw).clientWidth - 68;
    function setKnob(x) { knob.style.transform = 'translateX(' + x + 'px)'; fill.style.width = (x + 64) + 'px'; text.style.opacity = String(Math.max(0, 1 - x / (trackW() * 0.5))); }
    sys.G.pan(knob, {
      axis: 'x', threshold: 0,
      move(p) { setKnob(U.clamp(p.dx, 0, trackW())); },
      end(p) {
        if (p.dx >= trackW() * 0.92) { setKnob(trackW()); shutdown(); }
        else NS.spring({ from: U.clamp(p.dx, 0, trackW()), to: 0, response: 0.3, damping: 1, onUpdate: setKnob });
      }
    });
    U.q('.po-cancel', pw).addEventListener('click', hideOff);
    function shutdown(action) {
      pw.classList.add('on', 'shutting');
      sys.emit('shutdown');
      ctx.timeout(() => ctx.power(action || 'off'), 2200);
    }

    /* ---------- 电源键 ---------- */
    sys.power = {
      press() {
        if (pwOpen) { hideOff(); return; }
        if (sys.state.mode === 'boot') return;
        if (sys.state.screenOff) screenOn(); else screenOff();
      },
      hold() { if (sys.state.mode === 'boot') return; if (sys.state.screenOff) screenOn(); showOff(); },
      showOff, shutdown, restart() { shutdown('restart'); },
      get open() { return pwOpen; }, hideOff
    };

    /* ---------- 自动锁定 ---------- */
    let idle = Date.now();
    function poke() { idle = Date.now(); }
    ['pointerdown', 'keydown', 'wheel'].forEach(t => ctx.listen(sys.device, t, poke, { passive: true }));
    ctx.interval(() => {
      const lim = settings.autoLock;
      if (!lim || sys.state.screenOff || sys.state.mode === 'boot' || sys.state.keepAwake) return;
      if (Date.now() - idle > lim * 1000) screenOff();
    }, 5000);

    /* ---------- 音量 HUD：细长胶囊紧贴屏幕边缘，与外框音量键对齐；按住拖动变粗可调音量，约 1.5 秒无操作缩回 ---------- */
    const hud = sys.layer('hud', 'pd-hud', '<div class="hud-vol"><div class="vh-track"><i></i><span class="vh-ic"></span></div></div><div class="pd-toast"></div>');
    const hv = U.q('.hud-vol', hud), hvBar = U.q('.vh-track i', hud), hvIc = U.q('.vh-ic', hud), hvTrack = U.q('.vh-track', hud);
    let hvT = null, hvDrag = false;
    let hvIcK = null;
    function paintVol() {
      const v = settings.volume;
      hvBar.style.transform = 'scaleY(' + v + ')';   // transform，不触发布局；图标只在档位变化时换
      const ik = v <= 0.001 ? 'speaker-slash-fill' : v < 0.5 ? 'speaker-fill' : 'speaker-wave-fill';
      if (ik !== hvIcK) { hvIcK = ik; hvIc.innerHTML = NS.sf(ik, { size: 18, color: '#fff' }); }
    }
    /* 按外框上音量键的实际位置摆放；没有外框时放在右边缘 */
    function placeVol() {
      const dev = sys.device && sys.device.closest ? sys.device.closest('.ossim-device') : null;
      const a = dev && dev.querySelector('.dev-btn.vol-up'), b = dev && dev.querySelector('.dev-btn.vol-down');
      const sr = sys.device.getBoundingClientRect(), k = sys.device.offsetWidth ? sr.width / sys.device.offsetWidth : 1;
      let top = 80, h = 150, right = true;
      if (a && b) {
        const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
        top = (Math.min(ra.top, rb.top) - sr.top) / k; h = (Math.max(ra.bottom, rb.bottom) - Math.min(ra.top, rb.top)) / k;
        right = (ra.left + ra.right) / 2 > (sr.left + sr.right) / 2;
      }
      h = Math.max(h, 130); hv.style.top = Math.max(60, top) + 'px'; hv.style.height = h + 'px';
      hv.classList.toggle('r', right);
    }
    function hideSoon(ms) { clearTimeout(hvT); hvT = setTimeout(() => { if (!hvDrag) hv.classList.remove('on'); }, ms || 1500); }
    function showVol() { placeVol(); paintVol(); hv.classList.add('on'); hideSoon(1500); }
    sys.volumeStep = function (d) {
      sys.set('volume', Math.round(U.clamp(settings.volume + d / 16, 0, 1) * 16) / 16);
      showVol();
      sys.beep('click');
    };
    sys.G.pan(hv, { axis: 'y', threshold: 2,
      start() { this.v0 = settings.volume; this.h = hvTrack.offsetHeight || 150; hvDrag = true; hv.classList.add('drag'); clearTimeout(hvT); },
      move(p) { sys.setLive('volume', U.clamp(this.v0 - p.dy / this.h, 0, 1)); paintVol(); clearTimeout(hvT); },
      end() { hvDrag = false; hv.classList.remove('drag'); sys.commit(); hideSoon(1500); sys.beep('click'); },
      cancel() { hvDrag = false; hv.classList.remove('drag'); sys.commit(); hideSoon(1500); } });
    hv.addEventListener('pointerdown', () => clearTimeout(hvT));
    sys.on('settings', ch => { if ('volume' in ch) paintVol(); });
    sys.on('settings-live', ch => { if ('volume' in ch) paintVol(); });
    paintVol();

    /* ---------- 提示条 ---------- */
    const toastEl = U.q('.pd-toast', hud);
    let toastT = null;
    sys.toast = function (t, o) {
      o = o || {};
      toastEl.innerHTML = (o.icon ? NS.sf(o.icon, { size: 18 }) : '') + '<span>' + U.esc(t) + '</span>';
      toastEl.classList.add('on');
      clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('on'), o.ms || 2200);
    };

    /* ---------- 横幅通知 ---------- */
    const bl = sys.layer('banner', 'pd-banners');
    sys.deliver = function (n) {
      if ((settings.notifOff || {})[n.app]) return { id: 0, blocked: true };
      const it = sys.notifs.push(n);
      if (n.sound !== false) sys.beep('notify');
      if (sys.state.locked || sys.state.screenOff) { if (sys.state.screenOff && !settings.focus) { screenOn(); } return it; }
      if (settings.focus) return it;
      // 正在看这个 App 就不弹横幅
      if (sys.state.mode === 'app' && sys.scenes.visibleApps().indexOf(n.app) >= 0 && !n.force) return it;
      const def = NS.app(n.app);
      const b = U.h('<div class="pd-banner">' + NS.iconHTML(def ? def.icon || def.id : 'app-generic', 38) + '<div class="bn-body"><div class="bn-top"><b>' + U.esc(n.title || '') + '</b><span>现在</span></div><div class="bn-text">' + U.esc(n.body || '') + '</div></div></div>');
      bl.appendChild(b);
      requestAnimationFrame(() => b.classList.add('on'));
      let gone = false;
      const close = () => { if (gone) return; gone = true; b.classList.remove('on'); setTimeout(() => b.remove(), 400); };
      const t = setTimeout(close, 5000);
      b.addEventListener('click', () => { clearTimeout(t); close(); sys.notifs.remove(it.id); sys.openApp(n.app, { params: n.params }); });
      sys.G.pan(b, { axis: 'y', dir: 'up', end() { clearTimeout(t); close(); } });
      return it;
    };

    /* ---------- 角标 ---------- */
    sys.badges = sys.store.get('badges', { messages: 2, mail: 3 });
    sys.setBadge = function (id, n) {
      n = Math.max(0, n | 0);
      if ((sys.badges[id] || 0) === n) return;
      if (n) sys.badges[id] = n; else delete sys.badges[id];
      sys.store.set('badges', sys.badges);
      U.qa('.hm-app[data-id="' + id + '"]', sys.device).forEach(a => {
        let bd = U.q('.hm-badge', a);
        if (!n) { if (bd) bd.remove(); return; }
        if (!bd) { bd = U.h('<i class="hm-badge"></i>'); a.appendChild(bd); }
        bd.textContent = n;
      });
      sys.emit('badges', sys.badges);
    };

    /* ---------- 夜览（暖色滤镜）与亮度 ---------- */
    const night = sys.layer('night', 'pd-night');
    const dim = sys.layer('dim', 'pd-dimmer');
    function paintScreen() {
      night.style.opacity = settings.nightShift ? '1' : '0';
      dim.style.opacity = String(Math.max(0, 0.85 - settings.brightness) / 0.85 * 0.7);
    }
    paintScreen();
    sys.on('settings', ch => { if ('nightShift' in ch || 'brightness' in ch) paintScreen(); });
    sys.on('settings-live', ch => { if ('brightness' in ch) paintScreen(); });
  };
})();
