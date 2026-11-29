/* ===========================================================
   iPadOS · shell/cc.js —— 控制中心（右上角下拉）：飞行模式/Wi-Fi/蓝牙/隔空投送、媒体、旋转锁定、勿扰、亮度、音量、夜览、深色、低电量、静音、快捷 App
   sys.cc = { el, isOpen, open(), close(), toggle(), drag:{start,move,end} }；媒体：应用设置 sys.media = { title, artist, playing, toggle(), next(), prev() }
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ipados;
  const U = OSSim.u;
  NS.controlCenter = function (sys) {
    const { settings } = sys;
    const el = sys.layer('cc', 'pd-cc');
    el.innerHTML = '<div class="cc-shade"></div><div class="cc-panel"></div>';
    const shade = U.q('.cc-shade', el), panel = U.q('.cc-panel', el);
    el.style.display = 'none';
    let open = false, prog = 0, anim = null;
    const sf = (n, s) => NS.sf(n, { size: s || 22, weight: 2 });
    const pill = (k, ic, name) => '<button class="cc-btn" data-k="' + k + '" title="' + name + '">' + sf(ic, 22) + '</button>';
    const tile = (k, ic, name) => '<button class="cc-sq" data-k="' + k + '" title="' + name + '">' + sf(ic, 24) + '</button>';
    const vslider = (k, ic) => '<div class="cc-vs" data-k="' + k + '"><i></i><span>' + sf(ic, 22) + '</span></div>';
    const APPS = ['clock:timer', 'calculator:calculator', 'camera:camera-fill', 'notes:doc-text'];

    panel.innerHTML = '<div class="cc-grid">' +
      '<div class="cc-card cc-conn">' + pill('airplane', 'airplane', '飞行模式') + pill('wifi', 'wifi', 'Wi-Fi') + pill('bt', 'bluetooth', '蓝牙') + pill('airdrop', 'airdrop', '隔空投送') + '</div>' +
      '<div class="cc-card cc-media"><div class="cm-t"></div><div class="cm-c"><button data-m="prev">' + sf('forward-fill', 22) + '</button><button data-m="play"></button><button data-m="next">' + sf('forward-fill', 22) + '</button></div></div>' +
      '<div class="cc-col">' + tile('rotationLock', 'lock-rotation', '旋转锁定') + tile('focus', 'moon-fill', '勿扰模式') + '</div>' +
      '<div class="cc-col">' + tile('nightShift', 'sun-min-fill', '夜览') + tile('dark', 'sun-max-fill', '深色模式') + '</div>' +
      '<div class="cc-card cc-v">' + vslider('brightness', 'sun-max-fill') + '</div><div class="cc-card cc-v">' + vslider('volume', 'speaker-wave-fill') + '</div>' +
      ['silent:bell:静音', 'lowPower:battery-100:低电量模式', 'flash:flashlight:手电筒', 'location:location-fill:定位服务'].map(s => { const a = s.split(':'); return tile(a[0], a[1], a[2]); }).join('') +
      APPS.map(s => { const a = s.split(':'); return '<button class="cc-sq cc-app" data-app="' + a[0] + '" title="' + (NS.app(a[0]) ? NS.app(a[0]).name : a[0]) + '">' + sf(a[1], 24) + '</button>'; }).join('') +
      '</div>';
    const flash = sys.layer('night', 'pd-flash');
    flash.style.zIndex = NS.Z.cc - 1; flash.style.display = 'none';
    function paint() {
      const hid = settings.ccHidden || [];
      U.qa('.cc-sq', panel).forEach(t => { const k = t.classList.contains('cc-app') ? 'app:' + t.getAttribute('data-app') : t.getAttribute('data-k'); t.style.display = hid.indexOf(k) >= 0 ? 'none' : ''; });
      const sg = (k, on) => { const b = U.q('[data-k="' + k + '"]', panel); if (b) b.classList.toggle('on', !!on); };
      sg('airplane', settings.airplane); sg('wifi', settings.wifi && !settings.airplane); sg('bt', settings.bt && !settings.airplane); sg('airdrop', settings.airdrop !== 'off' && !settings.airplane);
      sg('rotationLock', settings.rotationLock); sg('focus', settings.focus); sg('nightShift', settings.nightShift); sg('dark', settings.dark);
      sg('silent', settings.silent); sg('lowPower', settings.lowPower); sg('flash', sys.state.flash); sg('location', settings.location);
      U.q('[data-k="silent"]', panel).innerHTML = sf(settings.silent ? 'speaker-slash-fill' : 'bell', 24);
      ['brightness', 'volume'].forEach(paintVs);
      const m = sys.media;
      U.q('.cm-t', panel).innerHTML = m && m.title ? '<b>' + U.esc(m.title) + '</b><small>' + U.esc(m.artist || '') + '</small>' : '<b>未在播放</b><small>点按播放键打开音乐</small>';
      U.q('[data-m="play"]', panel).innerHTML = sf(m && m.playing ? 'pause-fill' : 'play-fill', 30);
    }
    /* 竖滑块填充：只改 transform（scaleY），不触发布局 */
    function paintVs(k) { U.q('.cc-vs[data-k="' + k + '"] i', panel).style.transform = 'scaleY(' + U.clamp(k === 'brightness' ? settings.brightness / 0.85 : settings.volume, 0, 1) + ')'; }
    sys.on('settings', paint); sys.on('media', paint); paint();

    U.on(panel, 'click', '.cc-btn, .cc-sq:not(.cc-app)', (e, b) => {
      const k = b.getAttribute('data-k');
      if (k === 'airplane') { const on = sys.toggle('airplane'); sys.toast(on ? '飞行模式已打开' : '飞行模式已关闭', { icon: 'airplane' }); }
      else if (k === 'wifi') { if (settings.airplane) sys.set('airplane', false); sys.set('wifi', !(settings.wifi && !settings.airplane)); }
      else if (k === 'bt') { if (settings.airplane) sys.set('airplane', false); sys.set('bt', !(settings.bt && !settings.airplane)); }
      else if (k === 'airdrop') { if (settings.airplane) sys.set('airplane', false); sys.set('airdrop', settings.airdrop === 'off' ? 'contacts' : 'off'); }
      else if (k === 'flash') {
        sys.state.flash = !sys.state.flash; flash.style.display = sys.state.flash ? '' : 'none';
        flash.style.background = '#fff'; flash.style.opacity = '0.92'; flash.style.pointerEvents = 'none';
        sys.toast(sys.state.flash ? '手电筒已打开（再点一次关闭）' : '手电筒已关闭', { icon: 'flashlight' }); paint();
      } else {
        const v = sys.toggle(k);
        if (k === 'silent') sys.toast(v ? '静音模式' : '响铃模式', { icon: 'bell' });
        if (k === 'focus') sys.toast(v ? '勿扰模式已打开' : '勿扰模式已关闭', { icon: 'moon-fill' });
        if (k === 'lowPower') sys.toast(v ? '低电量模式已打开' : '低电量模式已关闭', { icon: 'battery-25' });
      }
      sys.beep('click');
    });
    U.on(panel, 'click', '[data-m]', (e, b) => {
      const m = sys.media, a = b.getAttribute('data-m');
      if (!m || !m.title) { close(); sys.openApp('music'); return; }
      if (a === 'play') m.toggle(); else if (a === 'next') m.next(); else m.prev();
      paint();
    });
    U.on(panel, 'click', '.cc-app', (e, b) => { close(); sys.openApp(b.getAttribute('data-app')); });
    U.qa('.cc-vs', panel).forEach(s => {
      const k = s.getAttribute('data-k');
      // 和原版一样是"相对拖动"：按下不跳值，手指移动多少就加减多少（按下时量一次滑块高度）；
      // 拖动中只写内存（setLive）并只改这一个填充条；松手/取消时写一次存储（commit）
      let r = null, y0 = 0, f0 = 0;
      const cur = () => U.clamp(k === 'brightness' ? settings.brightness / 0.85 : settings.volume, 0, 1);
      function setFrom(ev) {
        const v = U.clamp(f0 - (ev.clientY - y0) / r.height, 0, 1);
        if (k === 'brightness') sys.setLive('brightness', Math.max(0.05, v * 0.85)); else sys.setLive('volume', v);
        paintVs(k);
      }
      s.addEventListener('pointerdown', ev => { try { s.setPointerCapture(ev.pointerId); } catch (e) {} r = s.getBoundingClientRect(); y0 = ev.clientY; f0 = cur(); s.onpointermove = setFrom; ev.stopPropagation(); });
      const fin = () => { if (!s.onpointermove) return; s.onpointermove = null; sys.commit(); if (k === 'volume') sys.beep('click'); };
      s.addEventListener('pointerup', fin); s.addEventListener('pointercancel', fin); s.addEventListener('lostpointercapture', fin);
    });

    function place(p) {
      prog = p;
      el.style.display = p > 0.001 || open ? '' : 'none';
      shade.style.opacity = String(Math.min(1, p));
      panel.style.opacity = String(U.clamp(p * 1.6, 0, 1));
      panel.style.transform = 'translate3d(0,' + ((p - 1) * 40) + 'px,0) scale(' + (0.9 + 0.1 * Math.min(1, p)) + ')';
      el.style.pointerEvents = p > 0.05 ? 'auto' : 'none';
    }
    function go(to, v) {
      if (anim) anim.stop();
      if (to) { open = true; paint(); }
      anim = NS.spring({ from: prog, to, velocity: v || 0, response: 0.4, damping: 0.88, onUpdate: place, onDone: () => { open = !!to; place(to); } });
    }
    function close() { if (!open && prog < 0.01) return; open = false; go(0); }
    shade.addEventListener('click', close);
    sys.G.pan(panel, { axis: 'y', dir: 'up', threshold: 10, filter: e => !e.target.closest('.cc-vs'), start() { return true; }, move() {}, end(p) { if (p.dy < -30) close(); } });
    sys.cc = {
      el, get isOpen() { return open || prog > 0.02; },
      open() { paint(); go(1); }, close, toggle() { if (open) close(); else sys.cc.open(); },
      drag: {
        start() { if (anim) anim.stop(); paint(); open = false; return true; },
        move(p) { place(U.clamp(p.dy / 220, 0, 1.08)); },
        end(p) { go(p.dy > 90 || p.vy > 300 ? 1 : 0, p.vy / 220); }
      }
    };
  };
})();
