/* ===========================================================
   macOS 应用 · 系统设置（Ventura 以后的侧边栏样式）
   侧边栏：搜索、Apple 账户、分组面板；右侧：前进/后退 + 标题 + 分组行
   面板渲染在 settings-panes1.js / settings-panes2.js：NS.setPanes[key] = { title, render(S, P) → html, bind(el, S, P) }
   控件约定（自动绑定到 S.settings）：
     <button class="mx-switch" data-k="s:键">  <label class="mx-popup" data-k="s:键">  <div class="st-sl" data-sl="键" data-min data-max>
     .mx-seg[data-k="s:键"]  .mx-check[data-k="s:键"]  [data-go="面板"] 点击跳转子面板
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  const NS = OSSim.ns.macos;
  const { h, esc } = OSSim.u;
  NS.setPanes = NS.setPanes || {};

  /* 侧边栏条目：[键, 名称, 图标, 颜色] */
  const SIDE = [
    [['wifi', 'Wi-Fi', 'wifi', '#0a84ff'], ['bluetooth', '蓝牙', 'bluetooth', '#0a84ff'], ['network', '网络', 'globe', '#0a84ff'], ['battery', '电池', 'battery', '#34c759']],
    [['general', '通用', 'gear', '#8e8e93'], ['accessibility', '辅助功能', 'accessibility', '#0a84ff'], ['appearance', '外观', 'appearance', '#1d1d1f'], ['siri', 'Apple 智能与 Siri', 'siri', 'linear-gradient(135deg,#ff375f,#bf5af2 50%,#0a84ff)'],
      ['controlcenter', '控制中心', 'cc', '#8e8e93'], ['dock', '桌面与程序坞', 'dock', '#1d1d1f'], ['displays', '显示器', 'sun', '#0a84ff'], ['screensaver', '屏幕保护程序', 'screensaver', '#30b0c7'],
      ['spotlight', '聚焦', 'search', '#8e8e93'], ['wallpaper', '墙纸', 'wallpaper', '#32ade6']],
    [['notifications', '通知', 'bell', '#ff3b30'], ['sound', '声音', 'speaker', '#ff2d55'], ['focus', '专注模式', 'moon', '#5e5ce6'], ['screentime', '屏幕使用时间', 'hourglass', '#5e5ce6']],
    [['lockscreen', '锁定屏幕', 'lock', '#1d1d1f'], ['privacy', '隐私与安全性', 'hand', '#0a84ff'], ['touchid', '触控 ID 与密码', 'touchid', '#ff3b30'], ['users', '用户与群组', 'users', '#0a84ff']],
    [['accounts', '互联网账户', 'globe', '#0a84ff'], ['gamecenter', 'Game Center', 'game', 'linear-gradient(135deg,#ff9f0a,#ff375f 45%,#5e5ce6)'], ['wallet', '钱包与 Apple Pay', 'wallet', '#1d1d1f']],
    [['keyboard', '键盘', 'keyboard', '#8e8e93'], ['mouse', '鼠标', 'mouse', '#8e8e93'], ['trackpad', '触控板', 'trackpad', '#8e8e93'], ['printers', '打印机与扫描仪', 'printer', '#8e8e93']]
  ];
  const ALL = SIDE.reduce((a, g) => a.concat(g), []);
  NS.SET_SIDE = ALL;
  const APPEAR_SVG = '<svg viewBox="0 0 16 16" width="13" height="13"><circle cx="8" cy="8" r="6" fill="none" stroke="#fff" stroke-width="1.4"/><path d="M8 2a6 6 0 0 1 0 12Z" fill="#fff"/></svg>';
  NS.setIcon = function (key, size) {
    const it = ALL.find(x => x[0] === key) || ['', '', 'gear', '#8e8e93'];
    const s = size || 20;
    const glyph = it[2] === 'appearance' ? APPEAR_SVG : NS.symSvg(it[2], Math.round(s * .66));
    const bg = /gradient/.test(it[3]) ? it[3] : it[3];
    return '<span class="st-ic" style="width:' + s + 'px;height:' + s + 'px;background:' + bg + (it[0] === 'touchid' ? ';background:#fff;color:#ff3b30' : '') + '">' + glyph + '</span>';
  };

  /* 面板公用 HTML 助手 */
  const P = NS.setUI = {
    group(rows, o) { o = o || {}; return (o.title ? '<div class="mx-group-title">' + o.title + '</div>' : '') + '<div class="mx-group' + (o.cls ? ' ' + o.cls : '') + '">' + rows.filter(Boolean).join('') + '</div>' + (o.foot ? '<div class="st-foot">' + o.foot + '</div>' : ''); },
    row(label, ctl, o) {
      o = o || {};
      return '<div class="mx-row' + (o.go ? ' mx-link' : '') + '"' + (o.go ? ' data-go="' + o.go + '"' : '') + (o.attr ? ' ' + o.attr : '') + '>' + (o.icon || '') +
        '<div class="mx-lbl">' + label + (o.sub ? '<span class="mx-sub">' + o.sub + '</span>' : '') + '</div>' + (ctl || '') + (o.go ? '<span class="mx-chev">' + NS.symSvg('nav-fwd', 12) + '</span>' : '') + '</div>';
    },
    sw: (S, k, inv) => NS.ui.switchHtml(inv ? !S.settings[k] : !!S.settings[k], 'data-k="s:' + k + '"' + (inv ? ' data-inv="1"' : '')),
    swv: (on, attr) => NS.ui.switchHtml(on, attr || ''),
    pop: (S, k, opts) => NS.ui.popupHtml(opts.map(o => Array.isArray(o) ? { v: o[0], label: o[1] } : { v: o, label: String(o) }), S.settings[k], 'data-k="s:' + k + '"'),
    popv: (opts, v) => NS.ui.popupHtml(opts.map(o => Array.isArray(o) ? { v: o[0], label: o[1] } : { v: o, label: String(o) }), v),
    sl: (k, min, max, o) => '<div class="st-slrow">' + (o && o.l ? '<span class="st-sl-l">' + o.l + '</span>' : '') + '<div class="st-sl" data-sl="' + k + '" data-min="' + min + '" data-max="' + max + '"' + (o && o.ticks ? ' data-ticks="' + o.ticks + '"' : '') + '></div>' + (o && o.r ? '<span class="st-sl-r">' + o.r + '</span>' : '') + '</div>',
    val: s => '<span class="mx-val">' + s + '</span>',
    btn: (s, attr) => /class="/.test(attr || '') ? '<button ' + attr + '>' + s + '</button>' : '<button class="mx-btn" ' + (attr || '') + '>' + s + '</button>',
    hero(key, title, desc) { return '<div class="st-hero">' + NS.setIcon(key, 46) + '<b>' + title + '</b><p>' + desc + '</p></div>'; },
    ic: (glyph, color) => '<span class="mx-badge-icon" style="background:' + color + '">' + NS.sym(glyph) + '</span>'
  };

  NS.defineApp({
    id: 'settings', name: '系统设置', icon: 'settings', bundle: '系统设置.app', procName: 'System Settings', single: true, quitOnClose: true,
    keywords: 'system settings preferences 系统偏好设置 设置', titlebar: 'toolbar', sidebar: 230, w: 716, h: 620, minW: 716, minH: 420, cls: 'st-win',
    about: { version: '15.1', build: '300.5' },
    menus: (api, S) => [
      { title: '编辑', items: S.stdEditMenu().items.slice(0, 7) },
      { title: '显示', items: [
        { label: '返回', key: '⌘[', disabled: !api.st || api.st.hi <= 0, action: () => api.st.back() },
        { label: '前进', key: '⌘]', disabled: !api.st || api.st.hi >= api.st.hist.length - 1, action: () => api.st.fwd() }, '-',
        ...ALL.map(([k, n]) => ({ label: n, action: () => api.st ? api.st.go(k) : S.openApp('settings', { pane: k }) }))
      ] }
    ],
    render(body, api) {
      const S = api.shell;
      const st = api.st = { hist: [], hi: -1, pane: null };
      body.innerHTML = '<div class="mx-sidebar st-sb"><div class="mx-search mx-small st-search"><span class="mx-sym">' + NS.symSvg('search') + '</span><input placeholder="搜索"></div><div class="st-list"></div></div>' +
        '<div class="mx-main st-main"><div class="st-content"></div></div>';
      api.toolbar.innerHTML = '<div class="mx-tgroup st-nav"><button class="mx-tbtn" data-act="back">' + NS.sym('nav-back') + '</button><button class="mx-tbtn" data-act="fwd">' + NS.sym('nav-fwd') + '</button></div><div class="mx-tb-title st-title"></div>';
      const list = body.querySelector('.st-list'), content = body.querySelector('.st-content'), search = body.querySelector('.st-search input');

      function renderList() {
        const q = search.value.trim().toLowerCase();
        let html = '';
        if (!q) html += '<div class="st-acct" data-go="account">' + S.A.avatar({ size: 40, name: S.settings.userName }) + '<div><b>' + esc(S.settings.userName) + '</b><span>Apple 账户</span></div></div>';
        SIDE.forEach(g => {
          const items = g.filter(([k, n]) => !q || n.toLowerCase().indexOf(q) >= 0 || k.indexOf(q) >= 0 || ((NS.setPanes[k] || {}).keywords || '').indexOf(q) >= 0);
          if (!items.length) return;
          html += '<div class="st-gap"></div>' + items.map(([k, n]) => '<div class="mx-sb-item st-item" data-go="' + k + '">' + NS.setIcon(k, 20) + '<span class="mx-sb-label">' + n + '</span></div>').join('');
        });
        if (q && !html) html = '<div class="st-noresult">无结果</div>';
        list.innerHTML = html;
        paintSel();
      }
      function paintSel() {
        const top = st.pane && (NS.setPanes[st.pane] || {}).parent || st.pane;
        list.querySelectorAll('[data-go]').forEach(el => el.classList.toggle('mx-sel', el.dataset.go === top));
      }
      st.go = function (key, noHist) {
        if (!NS.setPanes[key]) key = 'general';
        st.pane = key;
        if (!noHist) { st.hist = st.hist.slice(0, st.hi + 1); st.hist.push(key); st.hi = st.hist.length - 1; }
        const pn = NS.setPanes[key];
        api.toolbar.querySelector('.st-title').textContent = pn.title;
        api.toolbar.querySelector('[data-act="back"]').disabled = st.hi <= 0;
        api.toolbar.querySelector('[data-act="fwd"]').disabled = st.hi >= st.hist.length - 1;
        if (st.unbind) { st.unbind.forEach(f => f()); }
        st.unbind = [];
        content.innerHTML = '<div class="st-pane st-pane-' + key + '">' + pn.render(S, P, api) + '</div>';
        content.scrollTop = 0;
        bind(content.firstChild, pn);
        paintSel();
        S.emit('menus');
      };
      st.back = () => { if (st.hi > 0) { st.hi--; st.go(st.hist[st.hi], true); } };
      st.fwd = () => { if (st.hi < st.hist.length - 1) { st.hi++; st.go(st.hist[st.hi], true); } };
      st.refresh = () => { const top = content.scrollTop; st.go(st.pane, true); content.scrollTop = top; };

      function bind(el, pn) {
        NS.ui.bindControls(el, (k, v, ctl) => {
          if (!k || k.indexOf('s:') !== 0) return;
          const key = k.slice(2);
          let val = v;
          if (ctl.dataset.inv) val = !v;
          if (typeof S.settings[key] === 'number' && typeof val === 'string' && val !== '' && !isNaN(+val)) val = +val;
          if (val === 'true') val = true; if (val === 'false') val = false;
          S.set(key, val);
          if (pn.onChange) pn.onChange(key, val, el, S);
        });
        el.querySelectorAll('.st-sl').forEach(s => {
          const k = s.dataset.sl, min = +s.dataset.min, max = +s.dataset.max;
          const cur = typeof S.settings[k] === 'number' ? S.settings[k] : (min + max) / 2;
          NS.ui.slider(s, {
            value: (cur - min) / (max - min), ticks: +s.dataset.ticks || 0,
            /* 拖动中：亮度无过渡即时生效；程序坞大小每帧最多重排一次、只在取整值变化时、不写存储（松手 onChange 再存） */
            onInput: v => {
              const nv = min + v * (max - min);
              if (/^dock/.test(k)) {
                const rv = Math.round(nv); if (rv === S.settings[k] && !s._raf) return;
                S.settings[k] = rv; cancelAnimationFrame(s._raf); s._raf = requestAnimationFrame(() => { s._raf = 0; if (S.dockPreview) S.dockPreview(); else S.set(k, S.settings[k], { live: true }); });
                return;
              }
              S.settings[k] = nv; if (k === 'brightness') S.applyDisplay(true);
            },
            onChange: v => S.set(k, /^dock/.test(k) ? Math.round(min + v * (max - min)) : min + v * (max - min))
          });
        });
        el.addEventListener('click', e => {
          const g = e.target.closest('[data-go]');
          if (g && el.contains(g) && !e.target.closest('.mx-switch,.mx-popup,.mx-btn')) st.go(g.dataset.go);
        });
        if (pn.bind) pn.bind(el, S, P, api, st);
      }

      list.addEventListener('click', e => { const g = e.target.closest('[data-go]'); if (g) st.go(g.dataset.go); });
      search.addEventListener('input', renderList);
      search.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') { const f = list.querySelector('[data-go]'); if (f) st.go(f.dataset.go); } });
      api.toolbar.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (!b) return; b.dataset.act === 'back' ? st.back() : st.fwd(); });
      api.sub('settings', keys => {
        if (keys.some(k => /^(userName|appearance|accent)$/.test(k))) renderList();
        const pn = NS.setPanes[st.pane];
        if (pn && pn.live && keys.some(k => pn.live.includes(k))) st.refresh();
      });
      api.onArgs(a => { if (a && a.pane) st.go(a.pane); });
      renderList();
      st.go((api.args && api.args.pane) || 'appearance');
    }
  });
})();
