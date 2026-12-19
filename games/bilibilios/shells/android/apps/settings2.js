/* ===========================================================
   Android · 设置（第 2 部分：壁纸和样式、选壁纸）
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.android;
  const { h, q, qa, esc } = OSSim.u;

  NS.settingsPages2 = function (H, PAGES) {
    const { api, sys, ui, ic, S, st, list, swOf, set } = H;
    const P = {};
    P.wallpaper = () => {
      const p = ui.page({ title: '壁纸和样式', large: true });
      p.content.innerHTML = '<div class="ws-pv"><div class="ws-ph ws-lock on"><div class="wl-g"></div><div class="wl-c"><div class="lc-h tnum"></div><div class="lc-m tnum"></div></div></div><div class="ws-ph ws-home"><div class="wh-gl"></div><div class="wh-ics"></div><div class="wh-sb"></div></div></div>' +
        '<div class="ws-tabs"><button class="ws-tab rp on" data-t="lock">' + ic('lock', 's18') + '锁定屏幕</button><button class="ws-tab rp" data-t="home">' + ic('home', 's18') + '主屏幕</button></div>' +
        '<div class="ws-chg rp" data-x="wall"><div class="wc-ic">' + ic('wallpaper') + '</div><div class="wc-t"><b>更改壁纸</b><span>选择原创壁纸或您自己的照片</span></div>' + ic('chevron_right', 's20') + '</div>' +
        '<div class="ws-col"><div class="m-tabs ws-ct"><div class="m-tab on" data-c="wallpaper">壁纸颜色</div><div class="m-tab" data-c="basic">基本颜色</div></div><div class="ws-sw"></div><div class="ws-vn"></div></div><div class="ws-more"></div>';
      const more = list([
        { title: '主题图标', sub: '系统应用的图标与壁纸颜色协调一致', ...swOf('themedIcons') },
        { title: '深色主题', sub: () => S.saver ? '省电模式开启时无法更改' : '整个系统和应用都会切换配色', ...swOf('dark'), dis: () => S.saver },
        { title: '应用网格', sub: () => (S.gridCols === 5 ? 5 : 4) + ' 列', onClick: () => H.choose('应用网格', [{ label: '4 列', value: 4 }, { label: '5 列', value: 5 }], S.gridCols === 5 ? 5 : 4, v => set('gridCols', v)) }
      ], q('.ws-more', p));
      let target = 'lock', tab = S.colorSource === 'basic' ? 'basic' : 'wallpaper', swReq = 0;
      function drawPv() {
        const d = new Date();
        q('.ws-lock', p).style.backgroundImage = 'url("' + api.art.wallpaperUrl(S.lockWallpaper || S.wallpaper) + '")';
        q('.ws-home', p).style.backgroundImage = 'url("' + api.art.wallpaperUrl(S.wallpaper) + '")';
        q('.wl-c .lc-h', p).textContent = OSSim.u.pad(d.getHours()); q('.wl-c .lc-m', p).textContent = OSSim.u.pad(d.getMinutes());
        q('.wl-g', p).textContent = OSSim.u.WD_S[d.getDay()] + ' ' + (d.getMonth() + 1) + '月' + d.getDate() + '日';
        q('.wh-gl', p).textContent = (d.getMonth() + 1) + '月' + d.getDate() + '日' + OSSim.u.WD_S[d.getDay()];
        q('.wh-ics', p).innerHTML = ['phone', 'messages', 'browser', 'camera'].map(id => '<div>' + api.art.appIcon(id, S.themedIcons) + '</div>').join('');
      }
      async function drawSw() {
        const my = ++swReq;
        qa('.ws-ct .m-tab', p).forEach(t => t.classList.toggle('on', t.dataset.c === tab));
        const lib = sys.lib(), box = q('.ws-sw', p);
        if (!lib) { box.innerHTML = '<div class="st-hint">动态取色库未加载</div>'; return; }
        const opts = tab === 'wallpaper'
          ? (await sys.wallOptions(S.wallpaper)).map((o, i) => ({ seed: o.seed, v: o.v, sel: S.colorSource !== 'basic' && (S.wallOption || 0) === i, i }))
          : NS.theme.BASIC.map((b, i) => ({ seed: lib.argb(b.seed), v: b.v, sel: S.colorSource === 'basic' && S.basicSeed === b.seed && S.basicVariant === b.v, i, name: b.name, hex: b.seed }));
        if (my !== swReq) return;
        box.innerHTML = opts.map(o => { const c = NS.theme.swatch(lib, o.seed, o.v); return '<button class="ws-s' + (o.sel ? ' sel' : '') + '" data-i="' + o.i + '" title="' + esc(o.name || NS.theme.VARIANT_NAMES[o.v]) + '"><span class="sw-c"><i style="background:' + c[0] + '"></i><i style="background:' + c[1] + '"></i><i style="background:' + c[2] + '"></i></span>' + (o.sel ? '<span class="sw-k">' + ic('check', 's18') + '</span>' : '') + '</button>'; }).join('');
        const sel = opts.find(o => o.sel);
        q('.ws-vn', p).textContent = sel ? (sel.name ? sel.name + ' · ' : '配色方案：') + NS.theme.VARIANT_NAMES[sel.v] : '';
        box._opts = opts;
      }
      q('.ws-sw', p).addEventListener('click', e => {
        const b = e.target.closest('.ws-s'); if (!b) return;
        const o = q('.ws-sw', p)._opts[+b.dataset.i];
        if (tab === 'wallpaper') { S.wallOption = o.i; sys.set('wallOption', o.i); sys.set('colorSource', 'wallpaper'); }
        else { S.basicSeed = o.hex; S.basicVariant = o.v; sys.set('basicSeed', o.hex); sys.set('basicVariant', o.v); sys.set('colorSource', 'basic'); }
        sys.applyTheme(); setTimeout(drawSw, 30);
      });
      q('.ws-ct', p).addEventListener('click', e => { const t = e.target.closest('.m-tab'); if (t) { tab = t.dataset.c; drawSw(); } });
      q('.ws-tabs', p).addEventListener('click', e => { const t = e.target.closest('.ws-tab'); if (!t) return; target = t.dataset.t; qa('.ws-tab', p).forEach(x => x.classList.toggle('on', x === t)); qa('.ws-ph', p).forEach(x => x.classList.toggle('on', x.classList.contains('ws-' + target))); });
      q('[data-x="wall"]', p).addEventListener('click', () => st.push(wallPicker(target)));
      const off = sys.on('set', k => { drawPv(); more._redraw(); if (k === 'wallpaper') drawSw(); });
      const off2 = sys.on('theme', drawPv);
      p._onPop = () => { off(); off2(); };
      p._onResume = () => { drawPv(); drawSw(); };
      drawPv(); drawSw();
      return p;
    };
    function wallPicker(target) {
      const p = ui.page({ title: target === 'lock' ? '锁定屏幕壁纸' : '主屏幕壁纸', large: true });
      const photos = [];
      try { sys.fs.list('/storage/emulated/0/DCIM/Camera').forEach(f => { if (/\.(jpe?g|png)$/i.test(f.name)) photos.push(f.path); }); } catch (e) {}
      const cur = target === 'lock' ? (S.lockWallpaper || S.wallpaper) : S.wallpaper;
      p.content.innerHTML = (photos.length ? '<div class="wp-sec">我的照片</div><div class="wp-row">' + photos.slice(0, 8).map(ph => '<div class="wp-th ph rp" data-ph="' + esc(ph) + '" style="background-image:url(&quot;' + sys.fs.read(ph) + '&quot;)"></div>').join('') + '</div>' : '') +
        '<div class="wp-sec">原创壁纸</div><div class="wp-grid">' + api.art.WALLPAPERS.map(w => '<div class="wp-th rp' + (cur === w.id ? ' cur' : '') + '" data-w="' + w.id + '" style="background-image:url(&quot;' + api.art.wallpaperUrl(w.id) + '&quot;)"><span>' + esc(w.name) + '</span></div>').join('') + '</div>';
      p.content.addEventListener('click', e => { const t = e.target.closest('.wp-th'); if (t) preview(t.dataset.w || sys.fs.read(t.dataset.ph)); });
      function preview(id) {
        const v = h('<div class="wp-prev"><div class="wpp-img" style="background-image:url(&quot;' + api.art.wallpaperUrl(id) + '&quot;)"></div><div class="wpp-clock tnum">' + sys.fmtTime() + '</div>' +
          '<div class="wpp-bar"><button class="m-icbtn rp" data-x="close">' + ic('close') + '</button><span></span><button class="m-btn rp" data-x="set">设置壁纸</button></div></div>');
        api.view.appendChild(v);
        api.statusBar('light');
        const un = api.onBack(close);
        function close() { un(); api.statusBar('auto'); v.classList.add('out'); setTimeout(() => v.remove(), 220); }
        v.addEventListener('click', e => {
          const x = e.target.closest('[data-x]'); if (!x) return;
          if (x.dataset.x === 'close') return close();
          api.dialog({ title: '设置壁纸', options: [{ label: '主屏幕', value: 'home' }, { label: '锁定屏幕', value: 'lock' }, { label: '主屏幕和锁定屏幕', value: 'both' }], selected: target === 'lock' ? 'lock' : 'both' }).then(w => {
            if (!w) return;
            if (w === 'home' || w === 'both') { S.wallOption = 0; S.colorSource = 'wallpaper'; sys.set('colorSource', 'wallpaper'); sys.set('wallpaper', id); }
            if (w === 'lock') sys.set('lockWallpaper', id); else if (w === 'both') sys.set('lockWallpaper', null);
            close(); api.toast('已设置壁纸'); setTimeout(() => st.pop(), 260);
          });
        });
      }
      return p;
    }
    return Object.assign(P, NS.settingsPages3(H, PAGES));
  };
})();
