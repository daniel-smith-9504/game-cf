/* ===========================================================
   iPadOS · shell/system.js —— 系统对象 sys：设置、屏幕度量（横竖屏）、深色模式、图层、事件、文件系统、电池、时钟节拍
   NS.createSystem(root, ctx) → sys（每次 mount 一个，状态都在闭包里）
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ipados;
  const U = OSSim.u;

  /* 图层顺序（z-index） */
  NS.Z = { wall: 1, home: 10, dock: 16, swbg: 18, apps: 20, picker: 26, switcher: 30, lock: 40, nc: 44, cc: 50, banner: 60, status: 70, modal: 80, menu: 84, hud: 86, gesture: 90, power: 95, night: 98, dim: 100, off: 110, boot: 120 };

  NS.DEFAULTS = {
    dark: false, autoDark: false, airplane: false, wifi: true, wifiName: 'BiliBiliOS-5G', bt: true, airdrop: 'contacts',
    brightness: 0.85, volume: 0.5, silent: false, focus: false, rotationLock: false, mirroring: '',
    wallLock: 'ios18-light', wallHome: 'ios18-light', wallBlurHome: false,
    passcode: '', batteryPct: true, lowPower: false, trueTone: true, nightShift: false,
    boldText: false, reduceMotion: false, autoLock: 300, keyClicks: true, use24h: true,
    deviceName: 'iPad', userName: '林小满', appleId: 'xiaoman.lin@icloud.example', notifPreview: 'always',
    stage: false, stageRecents: true, stageDock: true, multitask: true, dockRecents: true, largeIcons: true, newApps: 'home',
    location: true, searchEngine: 'baidu', ccHidden: []
  };

  NS.createSystem = function (root, ctx) {
    const em = new OSSim.Emitter();
    const store = ctx.store;
    const settings = Object.assign({}, NS.DEFAULTS, store.get('settings', {}));
    const device = U.h('<div class="pd-device"></div>');
    root.appendChild(device);
    root.style.setProperty('--ipados-icon-mask', 'url("' + NS.squircleMask + '")');
    const G = NS.gestures(ctx, device);
    G.mouseScroll();

    let live = null; // setLive 改过、还没 commit 的键
    const sys = {
      ctx, root, device, store, settings, G, em, NS, U,
      state: { mode: 'boot', locked: true, screenOff: false },
      on(type, fn) { return em.on(type, fn); },
      emit(type, data) { em.emit(type, data); },
      get(k) { return settings[k]; },
      set(k, v) {
        if (live) sys.commit();
        if (typeof k === 'object') Object.keys(k).forEach(kk => { settings[kk] = k[kk]; });
        else { if (settings[k] === v && typeof v !== 'object') return; settings[k] = v; }
        store.set('settings', settings);
        em.emit('settings', typeof k === 'object' ? k : { [k]: v });
      },
      toggle(k) { sys.set(k, !settings[k]); return settings[k]; },
      /* 拖动滑块时用：只改内存并发 'settings-live'（亮度遮罩、音量等轻量监听），不写存储、不发 'settings'（避免控制中心/设置/状态栏整块重绘）；
         松手 commit() 一次性写存储并发 'settings' */
      setLive(k, v) { if (settings[k] === v) return; settings[k] = v; (live || (live = {}))[k] = v; em.emit('settings-live', { [k]: v }); },
      commit() { if (!live) return; const ch = live; live = null; store.set('settings', settings); em.emit('settings', ch); },
      layer(name, cls, html) {
        const el = U.h('<div class="pd-layer ' + (cls || '') + '" data-layer="' + name + '">' + (html || '') + '</div>');
        el.style.zIndex = NS.Z[name] || 1;
        device.appendChild(el);
        return el;
      },
      isDark() { return !!settings.dark; },
      metrics: {},
      /* 指针事件 → 设备逻辑坐标 */
      pt(e) { const r = device.getBoundingClientRect(), sc = ctx.screen.scale || 1; return { x: (e.clientX - r.left) / sc, y: (e.clientY - r.top) / sc }; },
      rectOf(el) { return NS.UI.relRect(el, device); },
      fmtClock(d) { return settings.use24h ? d.getHours() + ':' + U.pad(d.getMinutes()) : ((d.getHours() % 12) || 12) + ':' + U.pad(d.getMinutes()); }
    };

    /* ---------- 屏幕度量 ---------- */
    function measure() {
      const w = ctx.screen.w || 1180, h = ctx.screen.h || 820;
      const m = sys.metrics;
      m.w = w; m.h = h;
      m.portrait = h > w;
      m.sat = 24;                 // 状态栏
      m.sab = 20;                 // 主屏幕指示条区域
      m.radius = ctx.screen.framed ? 20 : (Math.min(w, h) >= 600 ? 18 : 0);
      // 主屏幕网格：横屏 6×5，竖屏 5×6（大图标）；关闭"大图标"时 8×5 / 6×6（同样 30 个格子不够时只是更密）
      const large = settings.largeIcons !== false;
      m.cols = m.portrait ? (large ? 5 : 6) : (large ? 6 : 8);
      m.rows = m.portrait ? 6 : 5;
      const k = Math.min(w, h) / 820;
      m.icon = Math.round((large ? 74 : 64) * Math.min(1.15, Math.max(0.62, k)));
      m.dockIcon = Math.round(m.icon * 0.88);
      m.dockH = m.dockIcon + 28;
      m.dockBottom = 10;
      m.gridTop = m.sat + Math.round(30 * k);
      m.gridBottom = h - m.dockH - m.dockBottom - Math.round(42 * k);
      m.gridX = Math.round((m.portrait ? 54 : 86) * Math.max(0.6, w / (m.portrait ? 820 : 1180)));
      m.colPitch = (w - m.gridX * 2 - m.icon) / (m.cols - 1);
      m.rowPitch = (m.gridBottom - m.gridTop - m.icon - 18) / (m.rows - 1);
      root.style.setProperty('--ipados-w', w + 'px');
      root.style.setProperty('--ipados-h', h + 'px');
      root.style.setProperty('--ipados-screen-r', m.radius + 'px');
      root.style.setProperty('--ipados-icon', m.icon + 'px');
      root.style.setProperty('--ipados-dock-icon', m.dockIcon + 'px');
      root.classList.toggle('pd-portrait', m.portrait);
      root.classList.toggle('pd-narrow', w < 700);
    }
    measure();
    sys.measure = measure;
    ctx.on('resize', () => { measure(); em.emit('resize', sys.metrics); });
    sys.on('settings', ch => { if ('largeIcons' in ch) { measure(); em.emit('resize', sys.metrics); } });

    /* ---------- 外观 ---------- */
    function applyLook() {
      if (settings.autoDark) {
        const hr = new Date().getHours();
        const want = hr >= 19 || hr < 7;
        if (want !== settings.dark) { settings.dark = want; store.set('settings', settings); }
      }
      root.classList.toggle('pd-dark', !!settings.dark);
      root.classList.toggle('pd-bold', !!settings.boldText);
      root.classList.toggle('pd-reduce-motion', !!settings.reduceMotion);
      NS.reduceMotion = !!settings.reduceMotion;
    }
    applyLook();
    sys.on('settings', ch => {
      if ('dark' in ch || 'autoDark' in ch || 'boldText' in ch || 'reduceMotion' in ch) { applyLook(); em.emit('theme', settings.dark); }
    });

    /* ---------- 电池（有 Battery API 时用真实电量） ---------- */
    sys.battery = { level: 86, charging: false };
    try {
      if (navigator.getBattery) navigator.getBattery().then(b => {
        const upd = () => { sys.battery.level = Math.round(b.level * 100); sys.battery.charging = b.charging; em.emit('battery', sys.battery); };
        upd(); b.addEventListener('levelchange', upd); b.addEventListener('chargingchange', upd);
        ctx.cleanup(() => { b.removeEventListener('levelchange', upd); b.removeEventListener('chargingchange', upd); });
      }).catch(() => {});
    } catch (e) {}

    /* ---------- 时钟节拍 ---------- */
    let lastMin = -1;
    ctx.interval(() => {
      const d = new Date();
      em.emit('second', d);
      if (d.getMinutes() !== lastMin) { lastMin = d.getMinutes(); em.emit('minute', d); if (settings.autoDark) { const was = settings.dark; applyLook(); if (was !== settings.dark) em.emit('theme', settings.dark); } }
    }, 1000);

    /* ---------- 文件系统 ---------- */
    sys.fsReady = OSSim.VFS.open({ ns: 'ipados', style: 'posix', home: '/var/mobile', seed: () => NS.fsSeed ? NS.fsSeed() : { var: { mobile: { Documents: {} } } } })
      .then(fs => { sys.fs = fs; em.emit('fs', fs); return fs; })
      .catch(e => { console.warn('VFS', e); return null; });

    /* ---------- 壁纸 ---------- */
    sys.wallpaper = function (which) {
      const id = which === 'lock' ? settings.wallLock : settings.wallHome;
      return NS.wallpaper(id, { dark: settings.dark, w: 2360, h: 1640 });
    };

    /* ---------- 声音（WebAudio 合成；静音/音量都生效） ---------- */
    let actx = null;
    sys.audio = function () {
      if (!actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { actx = null; } }
      if (actx && actx.state === 'suspended') actx.resume().catch(() => {});
      return actx;
    };
    ctx.cleanup(() => { try { actx && actx.close(); } catch (e) {} });
    sys.beep = function (kind) {
      const a = sys.audio(); if (!a) return;
      const vol = settings.volume * (kind === 'click' ? 0.15 : 0.5);
      if (vol <= 0.001 || (settings.silent && kind !== 'alarm')) return;
      const t = a.currentTime;
      const notes = kind === 'click' ? [[1800, 0, 0.02]] : kind === 'lock' ? [[620, 0, 0.06], [420, 0.05, 0.08]] : kind === 'unlock' ? [[520, 0, 0.05], [780, 0.05, 0.06]]
        : kind === 'notify' ? [[1318, 0, 0.12], [1760, 0.13, 0.22]] : kind === 'sent' ? [[880, 0, 0.06], [1320, 0.05, 0.12]] : kind === 'shutter' ? [[2400, 0, 0.03], [1200, 0.03, 0.05]] : [[880, 0, 0.15]];
      notes.forEach(([f, d, len]) => {
        const o = a.createOscillator(), g = a.createGain();
        o.type = kind === 'click' || kind === 'shutter' ? 'square' : 'sine';
        o.frequency.value = f;
        g.gain.setValueAtTime(0, t + d); g.gain.linearRampToValueAtTime(vol, t + d + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + d + len);
        o.connect(g); g.connect(a.destination); o.start(t + d); o.stop(t + d + len + 0.02);
      });
    };
    return sys;
  };
})();
