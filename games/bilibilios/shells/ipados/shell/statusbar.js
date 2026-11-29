/* ===========================================================
   iPadOS · shell/statusbar.js —— 状态栏：左边时间和日期，右边专注/方向锁定/定位/无线局域网/电池
   左右两半可以分别是深色或浅色字（分屏浏览时各自跟随下面的应用）
   sys.statusbar.setStyle(left, right?)  'light' | 'dark'      sys.statusbar.hide(bool)   sys.statusbar.setMode('lock'|'normal')
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ipados;
  const U = OSSim.u;

  NS.statusbar = function (sys) {
    const { settings } = sys;
    const el = sys.layer('status', 'pd-statusbar',
      '<div class="sb-left"><span class="sb-time"></span><span class="sb-date"></span></div>' +
      '<div class="sb-right"><span class="sb-extra"></span><span class="sb-wifi"></span><span class="sb-pct"></span><span class="sb-batt"></span></div>');
    const L = U.q('.sb-left', el), R = U.q('.sb-right', el);
    const time = U.q('.sb-time', el), date = U.q('.sb-date', el), wifi = U.q('.sb-wifi', el), pct = U.q('.sb-pct', el), batt = U.q('.sb-batt', el), extra = U.q('.sb-extra', el);
    let mode = 'normal';

    function paintTime() {
      const d = new Date();
      time.textContent = sys.fmtClock(d);
      date.textContent = (d.getMonth() + 1) + '月' + d.getDate() + '日' + U.WD_S[d.getDay()];
    }
    function paintIcons() {
      const ex = [];
      if (settings.focus) ex.push(NS.sf('moon-fill', { size: 14 }));
      if (settings.mirroring) ex.push(NS.sf('screen-mirroring', { size: 15 }));
      if (settings.rotationLock) ex.push(NS.sf('lock-rotation', { size: 15 }));
      if (sys.state.locationActive && settings.location) ex.push(NS.sf('location-fill', { size: 12 }));
      if (sys.state.alarmOn) ex.push(NS.sf('alarm-fill', { size: 14 }));
      if (settings.airplane) ex.push(NS.sf('airplane', { size: 16 }));
      extra.innerHTML = ex.join('');
      wifi.innerHTML = settings.wifi && !settings.airplane ? NS.sbGlyph('wifi', { level: 3 }) : (settings.wifi && settings.airplane ? NS.sbGlyph('wifi', { level: 3 }) : '');
      wifi.style.display = settings.wifi ? '' : 'none';
      const b = sys.battery;
      pct.textContent = settings.batteryPct ? b.level + '%' : '';
      batt.innerHTML = NS.sbGlyph('battery', { level: b.level, charging: b.charging, lowPower: settings.lowPower });
    }
    paintTime(); paintIcons();
    sys.on('minute', paintTime);
    sys.on('settings', ch => { if ('use24h' in ch) paintTime(); paintIcons(); });
    sys.on('battery', paintIcons);
    sys.on('status-icons', paintIcons);

    sys.statusbar = {
      el,
      left: 'light', right: 'light',
      setStyle(l, r) {
        r = r || l;
        this.left = l; this.right = r;
        L.classList.toggle('sb-dark', l === 'dark'); R.classList.toggle('sb-dark', r === 'dark');
      },
      hide(b) { el.classList.toggle('sb-hidden', !!b); },
      setMode(m) { mode = m; el.classList.toggle('sb-lock', m === 'lock'); },
      get mode() { return mode; },
      refresh: paintIcons
    };
  };
})();
