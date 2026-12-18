/* ===========================================================
   iOS · shell/system.js —— 系统对象 sys：设置、屏幕度量、深色模式、图层、事件、文件系统
   NS.createSystem(root, ctx) → sys（每次 mount 一个，状态都在闭包里）
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ios;
  const U = OSSim.u;

  /* 图层顺序（z-index） */
  NS.Z = { wall: 1, home: 10, apps: 20, switcher: 30, lock: 40, cc: 50, banner: 60, status: 70, island: 72, sheet: 78, modal: 80, hud: 85, gesture: 90, power: 95, dim: 100, off: 110, boot: 120 };

  NS.DEFAULTS = {
    dark: false, autoDark: false, airplane: false, wifi: true, wifiName: 'BiliBiliOS-5G', bt: true, cellular: true, hotspot: false,
    brightness: 0.85, volume: 0.5, ringVolume: 0.6, silent: false, focus: null, rotationLock: true, mirroring: false,
    wallLock: 'ios-depth-peaks', wallHome: 'ios18-light', wallDepth: true, wallDim: true,
    passcode: false, faceid: true, batteryPct: true, lowPower: false, trueTone: true, nightShift: false,
    boldText: false, reduceMotion: false, showSearch: true, autoLock: 120, haptics: true, keyClicks: true,
    deviceName: 'iPhone', userName: '林小满', appleId: 'xiaoman.lin@icloud.example', carrier: '中国移动', notifPreview: 'always'
  };

  NS.createSystem = function (root, ctx) {
    const em = new OSSim.Emitter();
    const store = ctx.store;
    const settings = Object.assign({}, NS.DEFAULTS, store.get('settings', {}));
    const device = U.h('<div class="ios-device"></div>');
    root.appendChild(device);
    root.style.setProperty('--ios-icon-mask', 'url("' + NS.squircleMask + '")');
    const G = NS.gestures(ctx, device);
    G.mouseScroll();

    let live = null; // setLive 改过、还没 commit 的键
    const sys = {
      ctx, root, device, store, settings, G, em,
      NS, U,
      state: { mode: 'boot', locked: true, screenOff: false },
      on(type, fn) { return em.on(type, fn); },
      emit(type, data) { em.emit(type, data); },
      get(k) { return settings[k]; },
      set(k, v) {
        if (live) sys.commit();
        if (typeof k === 'object') { Object.keys(k).forEach(kk => { settings[kk] = k[kk]; }); }
        else { if (settings[k] === v) return; settings[k] = v; }
        store.set('settings', settings);
        em.emit('settings', typeof k === 'object' ? k : { [k]: v });
      },
      toggle(k) { sys.set(k, !settings[k]); return settings[k]; },
      /* 拖动滑块时用：只改内存里的值并发 'settings-live'（亮度遮罩、音量显示等轻量监听），不写存储、不发 'settings'（避免整面板重绘）；
         松手时 commit() 一次性写存储并发 'settings' */
      setLive(k, v) { if (settings[k] === v) return; settings[k] = v; (live || (live = {}))[k] = v; em.emit('settings-live', { [k]: v }); },
      commit() { if (!live) return; const ch = live; live = null; store.set('settings', settings); em.emit('settings', ch); },
      layer(name, cls, html) {
        const el = U.h('<div class="ios-layer ' + (cls || '') + '" data-layer="' + name + '">' + (html || '') + '</div>');
        el.style.zIndex = NS.Z[name] || 1;
        device.appendChild(el);
        return el;
      },
      isDark() { return !!settings.dark; },
      metrics: {}
    };

    /* ---------- 屏幕度量：安全区、主屏幕网格 ---------- */
    function measure() {
      const w = ctx.screen.w || 393, h = ctx.screen.h || 852;
      const m = sys.metrics;
      m.w = w; m.h = h;
      m.small = h < 760;
      m.sat = h < 700 ? 50 : h < 760 ? 54 : 59;
      m.sab = h < 700 ? 22 : h < 760 ? 26 : 34;
      m.radius = ctx.screen.framed ? 54 : (h > 700 ? 48 : 0);
      // 主屏幕图标网格（393 宽：图标 61、左右边距 27）
      const k = Math.min(1.08, w / 393);
      m.icon = Math.round(Math.min(64, 61 * k));
      m.marginX = Math.round(27 * k);
      m.colGap = (w - m.marginX * 2 - m.icon * 4) / 3;
      m.dockH = Math.round(m.icon + 32);
      m.dockBottom = m.small ? 8 : 12;
      m.gridTop = m.sat + (m.small ? 6 : 14);
      const searchH = 44;
      const avail = h - m.gridTop - m.dockH - m.dockBottom - searchH;
      m.rows = Math.max(4, Math.min(6, Math.floor(avail / (m.icon + 30))));
      m.rowPitch = Math.min(Math.round(m.icon + 41), Math.floor(avail / m.rows));
      root.style.setProperty('--ios-sat', m.sat + 'px');
      root.style.setProperty('--ios-sab', m.sab + 'px');
      root.style.setProperty('--ios-w', w + 'px');
      root.style.setProperty('--ios-h', h + 'px');
      root.style.setProperty('--ios-screen-r', m.radius + 'px');
      root.style.setProperty('--ios-icon', m.icon + 'px');
    }
    measure();
    ctx.on('resize', () => { measure(); em.emit('resize', sys.metrics); });

    /* ---------- 外观 ---------- */
    function applyLook() {
      if (settings.autoDark) {
        const hr = new Date().getHours();
        const want = hr >= 19 || hr < 7;
        if (want !== settings.dark) { settings.dark = want; store.set('settings', settings); }
      }
      root.classList.toggle('ios-dark', !!settings.dark);
      root.classList.toggle('ios-bold', !!settings.boldText);
      root.classList.toggle('ios-reduce-motion', !!settings.reduceMotion);
      NS.reduceMotion = !!settings.reduceMotion;
    }
    applyLook();
    sys.on('settings', ch => {
      if ('dark' in ch || 'autoDark' in ch || 'boldText' in ch || 'reduceMotion' in ch) { applyLook(); em.emit('theme', settings.dark); }
    });

    /* ---------- 电池 ---------- */
    sys.battery = { level: 82, charging: false };
    try {
      if (navigator.getBattery) navigator.getBattery().then(b => {
        const upd = () => { sys.battery.level = Math.round(b.level * 100); sys.battery.charging = b.charging; em.emit('battery', sys.battery); };
        upd(); b.addEventListener('levelchange', upd); b.addEventListener('chargingchange', upd);
        ctx.cleanup(() => { b.removeEventListener('levelchange', upd); b.removeEventListener('chargingchange', upd); });
      }).catch(() => {});
    } catch (e) {}

    /* ---------- 时钟节拍：整秒 / 整分广播 ---------- */
    let lastMin = -1;
    ctx.interval(() => {
      const d = new Date();
      em.emit('second', d);
      if (d.getMinutes() !== lastMin) { lastMin = d.getMinutes(); em.emit('minute', d); if (settings.autoDark) applyLook(); }
    }, 1000);

    /* ---------- 文件系统 ---------- */
    sys.fsReady = OSSim.VFS.open({ ns: 'ios', style: 'posix', home: '/var/mobile', seed: () => NS.fsSeed ? NS.fsSeed() : { var: { mobile: { Documents: {}, Media: { DCIM: { '100APPLE': {} } }, Library: { Notes: {} } } } } })
      .then(fs => { sys.fs = fs; return fs; })
      .catch(e => { console.warn('VFS', e); return null; });

    /* ---------- 壁纸 ---------- */
    sys.wallpaper = function (which) {
      const id = which === 'lock' ? settings.wallLock : settings.wallHome;
      return NS.wallpaper(id, { dark: settings.dark, w: 1179, h: 2556 });
    };
    return sys;
  };
})();
