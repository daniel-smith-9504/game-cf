/* ===========================================================
   macOS · 菜单栏：苹果菜单、当前应用菜单、右侧状态图标、时钟；菜单快捷键分发
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  const NS = OSSim.ns.macos;
  const { h, esc, fmtDate } = OSSim.u;

  NS.mod.menubar = function (S) {
    const ctx = S.ctx, bar = S.el.menubar, A = S.A;
    bar.innerHTML = '<div class="mx-mb-left"></div><div class="mx-mb-right"></div><div class="mx-mb-hot"></div>';
    const left = bar.querySelector('.mx-mb-left'), right = bar.querySelector('.mx-mb-right');
    let openIdx = -1, openMenu = null, items = [];

    /* ---------- 标准菜单 ---------- */
    function appleMenu() {
      const recents = (S.recentItems ? S.recentItems() : []);
      return [
        { label: '关于本机', action: () => S.openApp('about') }, '-',
        { label: '系统设置…', action: () => S.openApp('settings') },
        { label: 'App Store…', action: () => S.openApp('appstore') }, '-',
        { label: '最近使用的项目', sub: () => recents.length ? recents.concat(['-', { label: '清除菜单', action: () => S.clearRecents && S.clearRecents() }]) : [{ header: '应用程序' }, { label: '无', disabled: true }] }, '-',
        { label: '强制退出…', key: '⌥⌘⎋', action: () => S.openApp('forcequit') }, '-',
        { label: '睡眠', action: () => S.sleep && S.sleep() },
        { label: '重新启动…', action: () => S.powerDialog && S.powerDialog('restart') },
        { label: '关机…', action: () => S.powerDialog && S.powerDialog('off') }, '-',
        { label: '锁定屏幕', key: '⌃⌘Q', action: () => S.lock && S.lock() },
        { label: '退出登录"' + S.settings.userName + '"…', key: '⇧⌘Q', action: () => S.logoutDialog && S.logoutDialog() }
      ];
    }
    function appMenuFor(def, api) {
      const nm = def.name;
      return [
        { label: '关于' + nm, action: () => def.id === 'finder' ? S.showAbout('finder') : S.showAbout(def.id) }, '-',
        def.settings ? { label: '设置…', key: '⌘,', action: () => def.settings(api, S) } : { label: '设置…', key: '⌘,', disabled: true },
        ...(def.appMenu ? ['-'].concat(def.appMenu(api, S)) : []), '-',
        { label: '服务', sub: [{ label: '没有可用的服务', disabled: true }, '-', { label: '服务设置…', action: () => S.openApp('settings', { pane: 'keyboard' }) }] }, '-',
        { label: '隐藏' + nm, key: '⌘H', action: () => S.hideApp(def.id) },
        { label: '隐藏其他', key: '⌥⌘H', action: () => S.hideOthers() },
        { label: '全部显示', action: () => S.showAll() },
        ...(def.id === 'finder' ? [] : ['-', { label: '退出' + nm, key: '⌘Q', action: () => S.quitApp(def.id) }])
      ];
    }
    S.stdEditMenu = function (extra) {
      const ex = c => () => { try { document.execCommand(c); } catch (e) {} };
      return { title: '编辑', items: [
        { label: '撤销', key: '⌘Z', action: ex('undo') }, { label: '重做', key: '⇧⌘Z', action: ex('redo') }, '-',
        { label: '剪切', key: '⌘X', action: ex('cut') }, { label: '拷贝', key: '⌘C', action: ex('copy') },
        { label: '粘贴', key: '⌘V', action: () => S.pasteText && S.pasteText() }, { label: '全选', key: '⌘A', action: ex('selectAll') },
        ...(extra || []), '-',
        { label: '自动填充', sub: [{ label: '联系人…', disabled: true }, { label: '密码…', disabled: true }] },
        { label: '开始听写…', disabled: true },
        { label: '表情与符号', key: 'fn E', action: () => S.notify && S.notify({ app: 'settings', title: '表情与符号', body: '字符检视器在复刻中未提供。' }) }
      ] };
    };
    function windowMenu(def) {
      const wins = S.appWindows(def.id);
      const act = S.activeWindow();
      return { title: '窗口', items: [
        { label: '最小化', key: '⌘M', disabled: !act, action: () => S.minimizeActive() },
        { label: '缩放', disabled: !act, action: () => S.zoomActive() },
        { label: '填充', key: '⌃⌥F', disabled: !act, action: () => S.tile('fill') },
        { label: '居中', key: '⌃⌥C', disabled: !act, action: () => S.tile('center') }, '-',
        { label: '移动与调整大小', disabled: !act, sub: () => S.tileMenu() },
        { label: act && act.fullscreen ? '退出全屏幕' : '进入全屏幕', key: '⌃⌘F', disabled: !act || !act.opts.maximizable, action: () => S.toggleFullscreen() }, '-',
        { label: '循环切换窗口', key: '⌘`', disabled: wins.length < 2, action: () => S.cycleWindows() }, '-',
        { label: '前置全部窗口', action: () => S.bringAllToFront() },
        ...(wins.length ? ['-'] : []),
        ...wins.map(w => ({ label: w.title || def.name, checked: w === act ? true : (w.state === 'min' ? '-' : false), action: () => w.state === 'min' ? w.restore() : w.focus() }))
      ] };
    }
    function helpMenu(def) {
      return { title: '帮助', items: [
        { html: '<span class="mx-help-search">' + NS.symSvg('search', 12) + '<input placeholder="搜索"></span>', disabled: true, tall: true },
        { label: def.name + '使用手册', action: () => S.alert({ icon: S.icon(def.icon, 64), title: def.name + '使用手册', message: '这是界面复刻学习作品，使用手册在复刻中未提供。' }) },
        ...(def.id === 'finder' ? [{ label: 'macOS 帮助', action: () => S.openApp('safari', { url: 'support.apple.com' }) }, { label: '新功能', action: () => S.openApp('safari', { url: 'whatsnew' }) }] : [])
      ] };
    }
    function activeApi(def) {
      const w = S.wm.active();
      if (w && w.app === def.id && w.api) return w.api;
      const ws = S.appWindows(def.id);
      return ws.length && ws[ws.length - 1].api ? ws[ws.length - 1].api : { shell: S, def, id: def.id, fs: S.fs, win: null, store: S.appStore(def.id) };
    }
    S.getMenus = function () {
      const def = S.activeDef();
      const api = activeApi(def);
      let menus = def.menus ? def.menus(api, S) : [{ title: '文件', items: [{ label: '关闭窗口', key: '⌘W', action: () => S.closeActive() }] }, S.stdEditMenu()];
      menus = menus.filter(Boolean);
      if (!menus.some(m => m.title === '窗口')) menus.push(windowMenu(def));
      menus.push(helpMenu(def));
      return [{ title: '', apple: true, items: appleMenu() }, { title: def.name, bold: true, items: appMenuFor(def, api) }].concat(menus);
    };

    /* ---------- 渲染左侧 ---------- */
    function renderLeft() {
      items = S.getMenus();
      left.innerHTML = items.map((m, i) => m.apple
        ? '<div class="mx-mb-item mx-apple" data-i="0">' + NS.sym('apple-logo') + '</div>'
        : '<div class="mx-mb-item' + (m.bold ? ' mx-appname' : '') + '" data-i="' + i + '">' + esc(m.title) + '</div>').join('');
    }
    S.on('active', renderLeft);
    S.on('menus', () => { if (openIdx < 0) renderLeft(); });
    S.on('setting:userName', renderLeft);

    function openAt(i, viaKey) {
      if (openMenu) { const m = openMenu; openMenu = null; m.close(true); }
      const el = left.querySelector('[data-i="' + i + '"]');
      if (!el) return;
      left.querySelectorAll('.mx-open').forEach(x => x.classList.remove('mx-open'));
      el.classList.add('mx-open');
      openIdx = i;
      items = S.getMenus();
      const m = S.menu(items[i].items, { anchor: el, side: 'bottom', align: 'start', gap: 1, dy: 0 }, {
        minWidth: i === 0 ? 236 : 210,
        selectFirst: viaKey,
        ignore: e => bar.contains(e.target),
        onNav: d => { const n = items.length; openAt((openIdx + d + n) % n, true); },
        onClose: () => { if (openMenu === m) { openMenu = null; openIdx = -1; el.classList.remove('mx-open'); if (S.fullscreenWin) maybeHide(); } }
      });
      openMenu = m;
    }
    S.closeMenubar = () => { if (openMenu) openMenu.close(true); };
    left.addEventListener('pointerdown', e => {
      const it = e.target.closest('.mx-mb-item'); if (!it) return;
      e.preventDefault();
      const i = +it.dataset.i;
      if (openIdx === i) { openMenu && openMenu.close(true); return; }
      closeStatus();
      openAt(i);
    });
    left.addEventListener('pointerover', e => {
      const it = e.target.closest('.mx-mb-item'); if (!it || openIdx < 0) return;
      const i = +it.dataset.i; if (i !== openIdx) openAt(i);
    });

    /* ---------- 快捷键分发（遍历当前应用的菜单） ---------- */
    S.dispatchMenuKey = function (e) {
      const menus = S.getMenus();
      let hit = null;
      (function walk(list) {
        for (const it0 of (typeof list === 'function' ? list() : list) || []) {
          if (hit) return;
          const it = it0;
          if (!it || it === '-' || it.sep) continue;
          if (it.sub && typeof it.sub !== 'function') walk(it.sub);
          if (it.key && it.action && NS.ui.matchKey(e, it.key)) {
            const dis = typeof it.disabled === 'function' ? it.disabled() : it.disabled;
            if (!dis) hit = it;
          }
        }
      })(menus.reduce((a, m) => a.concat(m.items), []));
      if (!hit) return false;
      // 菜单标题闪一下
      setTimeout(() => hit.action(), 0);
      return true;
    };

    /* ---------- 右侧状态栏 ---------- */
    function renderRight() {
      const st = S.settings;
      const wifiLv = st.wifi ? 3 : 0;
      right.innerHTML =
        (st.focus ? '<div class="mx-mb-item" data-s="focus">' + NS.sym('moon') + '</div>' : '') +
        (st.mbDisplay === 'show' ? '<div class="mx-mb-item" data-s="display">' + A.glyph('sun', { size: 16 }) + '</div>' : '') +
        (st.mbSound === 'show' || (st.mbSound === 'active' && S.nowPlaying && (S.nowPlaying() || {}).playing) ? '<div class="mx-mb-item" data-s="sound">' + soundGlyph(st.volume) + '</div>' : '') +
        '<div class="mx-mb-item mx-battery" data-s="battery">' + (st.batteryPct ? '<span class="mx-pct">' + batt() + '%</span>' : '') + A.glyph('battery', { size: 25, level: batt(), charging: false }) + '</div>' +
        '<div class="mx-mb-item" data-s="wifi">' + (st.wifi ? A.glyph('wifi', { size: 16, level: wifiLv }) : A.glyph('wifi-off', { size: 16 })) + '</div>' +
        '<div class="mx-mb-item" data-s="spotlight">' + A.glyph('search', { size: 15, weight: 'medium' }) + '</div>' +
        '<div class="mx-mb-item" data-s="cc">' + A.glyph('control-center', { size: 16 }) + '</div>' +
        '<div class="mx-mb-item mx-clock" data-s="clock"></div>';
      tick();
    }
    function soundGlyph(v) { return A.glyph(v < .01 ? 'speaker-mute' : 'speaker', { size: 16, level: Math.ceil(v * 3) }); }
    let battLevel = 87;
    function batt() { return Math.round(battLevel); }
    ctx.interval(() => { battLevel = Math.max(9, battLevel - 0.12); }, 60000);
    function tick() {
      const el = right.querySelector('.mx-clock'); if (!el) return;
      const d = new Date(), st = S.settings;
      let s = '';
      if (st.showDate) s += (d.getMonth() + 1) + '月' + d.getDate() + '日 ';
      if (st.showWeekday) s += OSSim.u.WD_S[d.getDay()] + ' ';
      if (st.clock24) s += fmtDate(d, 'HH:mm' + (st.showSeconds ? ':ss' : ''));
      else s += fmtDate(d, 'Ah:mm' + (st.showSeconds ? ':ss' : ''));
      el.textContent = s.trim();
    }
    ctx.interval(tick, 1000);
    ['wifi', 'focus', 'batteryPct', 'clock24', 'showSeconds', 'showDate', 'showWeekday', 'mbSound', 'mbDisplay'].forEach(k => S.on('setting:' + k, renderRight));
    S.on('nowplaying', () => { if (S.settings.mbSound === 'active' && !statusOpen) renderRight(); });
    /* 音量变化（控制中心/设置/键盘）时只换菜单栏喇叭图标，不重建整排 */
    let mbLvl = -2;
    const paintSoundIcon = v => { const it = right.querySelector('[data-s="sound"]'); const l = v < .01 ? -1 : Math.ceil(v * 3); if (it && l !== mbLvl) { mbLvl = l; it.innerHTML = soundGlyph(v); } };
    S.on('volume', paintSoundIcon); S.on('setting:volume', v => { mbLvl = -2; paintSoundIcon(v); });

    let statusOpen = null;
    function closeStatus() { if (statusOpen) { const s = statusOpen; statusOpen = null; s.close(); } }
    S.closeStatus = closeStatus;
    right.addEventListener('pointerdown', e => {
      const it = e.target.closest('.mx-mb-item'); if (!it) return;
      e.preventDefault(); e.stopPropagation();
      const k = it.dataset.s;
      if (openMenu) openMenu.close(true);
      if (statusOpen && statusOpen.key === k) { closeStatus(); return; }
      closeStatus();
      if (k === 'spotlight') { S.toggleSpotlight && S.toggleSpotlight(); return; }
      if (k === 'cc') { S.toggleCC && S.toggleCC(it); return; }
      if (k === 'clock') { S.toggleNC && S.toggleNC(); return; }
      if (k === 'battery') statusOpen = statusPanel(it, k, batteryPanel());
      else if (k === 'wifi') statusOpen = statusPanel(it, k, wifiPanel());
      else if (k === 'sound' || k === 'display') { statusOpen = statusPanel(it, k, k === 'sound' ? soundPanel() : displayPanel()); bindPanelSlider(statusOpen); }
      else if (k === 'focus') { S.toggleCC && S.toggleCC(it); }
    });

    /* 状态栏下拉面板（Wi-Fi / 电池 风格：带开关和分组标题的菜单） */
    function statusPanel(anchor, key, html) {
      const p = h('<div class="mx-menu mx-mbpanel mx-noindent">' + html + '</div>');
      S.el.pop.appendChild(p);
      const a = NS.ui.localRect(anchor, S.el.pop);
      p.style.left = Math.round(Math.min(a.x, S.screenW() - p.offsetWidth - 6)) + 'px';
      p.style.top = (a.y + a.h + 1) + 'px';
      anchor.classList.add('mx-open');
      const out = e => { if (!p.contains(e.target) && !anchor.contains(e.target)) api.close(); };
      const esc = e => { if (e.key === 'Escape') { e.stopPropagation(); api.close(); } };
      setTimeout(() => { document.addEventListener('pointerdown', out, true); document.addEventListener('keydown', esc, true); }, 0);
      const api = { key, el: p, close() { document.removeEventListener('pointerdown', out, true); document.removeEventListener('keydown', esc, true); anchor.classList.remove('mx-open'); p.classList.add('mx-closing'); setTimeout(() => p.remove(), 160); if (statusOpen === api) statusOpen = null; } };
      p.addEventListener('click', e => {
        const t = e.target.closest('[data-act]'); if (!t) return;
        const act = t.dataset.act;
        if (act === 'wifi-toggle') { S.set('wifi', !S.settings.wifi); api.close(); statusOpen = statusPanel(right.querySelector('[data-s="wifi"]'), 'wifi', wifiPanel()); return; }
        if (act === 'net') { S.set('wifiName', t.dataset.n); if (!S.settings.wifi) S.set('wifi', true); }
        if (act === 'wifi-settings') S.openApp('settings', { pane: 'wifi' });
        if (act === 'battery-settings') S.openApp('settings', { pane: 'battery' });
        if (act === 'sound-settings') S.openApp('settings', { pane: 'sound' });
        if (act === 'display-settings') S.openApp('settings', { pane: 'displays' });
        if (act === 'night') { S.set('nightShift', !S.settings.nightShift); t.classList.toggle('mx-on', S.settings.nightShift); return; }
        if (act === 'out') { p.querySelectorAll('[data-act="out"]').forEach(x => x.classList.toggle('mx-checked', x === t)); S.set('soundOut', t.dataset.o); return; }
        api.close();
      });
      return api;
    }
    function wifiPanel() {
      const st = S.settings, cur = st.wifiName;
      const nets = ['Home-5G', 'Home-2.4G', 'CMCC-8F2A', 'ChinaNet-Guest', 'TP-LINK_3A71', 'iPhone'];
      const row = (n, on) => '<div class="mx-mi mx-net' + (on ? ' mx-net-on' : '') + '" data-act="net" data-n="' + esc(n) + '"><span class="mx-net-ic">' + A.glyph('wifi', { size: 14, level: n === 'iPhone' ? 3 : 2 + (n.length % 2) }) + '</span><span class="mx-mi-label">' + esc(n) + '</span>' + (n === 'iPhone' ? '' : NS.sym('lock', { cls: 'mx-net-lock' })) + '</div>';
      return '<div class="mx-mbp-head"><b>Wi-Fi</b><span class="mx-grow"></span>' + NS.ui.switchHtml(st.wifi, 'data-act="wifi-toggle"') + '</div>' +
        (st.wifi ? '<div class="mx-msep"></div><div class="mx-mi mx-header">已知网络</div>' + row(cur, true) +
        '<div class="mx-mi mx-header">其他网络</div>' + nets.filter(n => n !== cur).map(n => row(n, false)).join('') : '') +
        '<div class="mx-msep"></div><div class="mx-mi" data-act="wifi-settings"><span class="mx-mi-label">Wi-Fi 设置…</span></div>';
    }
    /* 声音 / 显示器 面板：滑块跟手（拖动中只改样式和音量/亮度遮罩，松手才写存储） */
    function soundPanel() {
      const outs = [['builtin', 'MacBook Air 扬声器'], ['airpods', '用户的 AirPods Pro'], ['hdmi', 'LG HDR 4K']];
      const cur = S.settings.soundOut || 'builtin';
      return '<div class="mx-mbp-head"><b>声音</b></div><div class="mx-mbp-sl"><div class="mx-mbp-slider" data-sl="volume"></div></div>' +
        '<div class="mx-msep"></div><div class="mx-mi mx-header">输出</div>' +
        outs.map(([v, n]) => '<div class="mx-mi' + (v === cur ? ' mx-checked' : '') + '" data-act="out" data-o="' + v + '"><span class="mx-mi-label">' + n + '</span><span class="mx-mbp-ck">✓</span></div>').join('') +
        '<div class="mx-msep"></div><div class="mx-mi" data-act="sound-settings"><span class="mx-mi-label">声音设置…</span></div>';
    }
    function displayPanel() {
      return '<div class="mx-mbp-head"><b>显示器</b></div><div class="mx-mbp-sl"><div class="mx-mbp-slider" data-sl="brightness"></div></div>' +
        '<div class="mx-msep"></div><div class="mx-mbp-head"><span>夜览</span><span class="mx-grow"></span>' + NS.ui.switchHtml(S.settings.nightShift, 'data-act="night"') + '</div>' +
        '<div class="mx-msep"></div><div class="mx-mi" data-act="display-settings"><span class="mx-mi-label">显示器设置…</span></div>';
    }
    function bindPanelSlider(api) {
      const el = api.el.querySelector('.mx-mbp-slider'); if (!el) return;
      const k = el.dataset.sl;   // volume | brightness
      NS.ui.slider(el, {
        value: S.settings[k],
        onInput: v => { S.settings[k] = v; if (k === 'brightness') S.applyDisplay(true); else S.emit('volume', v); },
        onChange: v => S.set(k, v)
      });
    }
    function batteryPanel() {
      return '<div class="mx-mbp-head"><b>电池</b><span class="mx-grow"></span><span class="mx-dim">' + batt() + '%</span></div>' +
        '<div class="mx-mi mx-disabled"><span class="mx-mi-label">电源：电池</span></div><div class="mx-msep"></div>' +
        '<div class="mx-mi mx-header">使用大量电能的 App</div><div class="mx-mi mx-disabled"><span class="mx-mi-label">无使用大量电能的 App</span></div>' +
        '<div class="mx-msep"></div><div class="mx-mi" data-act="battery-settings"><span class="mx-mi-label">电池设置…</span></div>';
    }

    /* ---------- 全屏时自动隐藏 ---------- */
    const hot = bar.querySelector('.mx-mb-hot');
    let hideT = null;
    function maybeHide() { clearTimeout(hideT); hideT = setTimeout(() => { if (S.fullscreenWin && !openMenu && !statusOpen && !bar.matches(':hover')) bar.classList.add('mx-hidden-fs'); }, 500); }
    S.on('fullscreen', w => { bar.classList.toggle('mx-hidden-fs', !!w); S.root.classList.toggle('mx-mb-autohide', !!w); });
    ctx.listen(document, 'pointermove', e => {
      if (!S.fullscreenWin) return;
      const sr = S.el.stage.getBoundingClientRect(), y = (e.clientY - sr.top) / (ctx.screen.scale || 1);
      if (y <= 3) { clearTimeout(hideT); bar.classList.remove('mx-hidden-fs'); }
      else if (y > 30 && !bar.classList.contains('mx-hidden-fs')) maybeHide();
    });

    renderLeft();
    renderRight();
    S.renderMenubar = () => { renderLeft(); renderRight(); };
  };
})();
