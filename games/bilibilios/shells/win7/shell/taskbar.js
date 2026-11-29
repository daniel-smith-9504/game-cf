/* ===========================================================
   Win7 · 任务栏（超级栏）：开始球、固定/运行按钮、缩略图与 Aero Peek、跳转列表、
   通知区（隐藏图标/操作中心/网络/音量）、时钟日历、显示桌面
   =========================================================== */
(function () {
  'use strict';
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.win7 = OSSim.ns.win7 || {};
  const { h, esc, pad, svgUrl } = OSSim.u;

  const PIN_SVG = '<svg width="16" height="16" viewBox="0 0 16 16"><path d="M9.5 1.5l5 5-1.4.6-2.6 2.6.3 2.6-1.3 1.3-2.4-2.4-3.6 3.6H2.9v-.6l3.6-3.6-2.4-2.4L5.4 7l2.6.3 2.6-2.6z" fill="#e8eef5" stroke="#4a5562" stroke-width=".9" stroke-linejoin="round"/></svg>';
  const UNPIN_SVG = PIN_SVG.replace('<path', '<path transform="rotate(30 8 8)"') ;
  const X_SVG = '<svg width="16" height="16" viewBox="0 0 16 16"><path d="M4 4l8 8M12 4l-8 8" stroke="#c42b1c" stroke-width="2.2" stroke-linecap="round"/></svg>';
  const KB_SVG = '<svg width="14" height="10" viewBox="0 0 14 10"><rect x=".5" y=".5" width="13" height="9" rx="1" fill="none" stroke="#fff"/><path d="M2.5 3h1M5 3h1M7.5 3h1M10 3h1M2.5 5h1M5 5h1M7.5 5h1M10 5h1M4 7.2h6" stroke="#fff"/></svg>';

  /* 圆形时钟（时钟弹出框/小工具共用） */
  NS.clockSvg = function (d, size, o) {
    o = o || {};
    const hh = d.getHours() % 12, mm = d.getMinutes(), ss = d.getSeconds();
    const ah = (hh + mm / 60) * 30, am = (mm + ss / 60) * 6, as = ss * 6;
    let ticks = '';
    for (let i = 0; i < 60; i++) {
      const big = i % 5 === 0;
      ticks += '<rect x="' + (big ? 49 : 49.5) + '" y="' + (big ? 9 : 10) + '" width="' + (big ? 2 : 1) + '" height="' + (big ? 6 : 3) + '" fill="' + (big ? '#333' : '#888') + '" transform="rotate(' + i * 6 + ' 50 50)"/>';
    }
    return '<svg viewBox="0 0 100 100" width="' + size + '" height="' + size + '"><defs>' +
      '<radialGradient id="cf" cx=".45" cy=".35" r=".75"><stop offset="0" stop-color="#ffffff"/><stop offset=".8" stop-color="#eef2f6"/><stop offset="1" stop-color="#c9d2dc"/></radialGradient>' +
      '<linearGradient id="cr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + (o.dark ? '#5a6470' : '#f4f6f8') + '"/><stop offset="1" stop-color="' + (o.dark ? '#1d2025' : '#8b96a3') + '"/></linearGradient>' +
      '<linearGradient id="cg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>' +
      '<circle cx="50" cy="50" r="48" fill="url(#cr)" stroke="#6b7785"/><circle cx="50" cy="50" r="43" fill="url(#cf)" stroke="#9aa5b1"/>' + ticks +
      '<rect x="48" y="25" width="4" height="28" rx="2" fill="#2b2f36" transform="rotate(' + ah + ' 50 50)"/>' +
      '<rect x="48.8" y="13" width="2.4" height="40" rx="1.2" fill="#2b2f36" transform="rotate(' + am + ' 50 50)"/>' +
      (o.noSec ? '' : '<g transform="rotate(' + as + ' 50 50)"><rect x="49.5" y="12" width="1" height="46" fill="#d0301c"/><circle cx="50" cy="50" r="2.6" fill="#d0301c"/></g>') +
      '<circle cx="50" cy="50" r="1.5" fill="#fff"/>' +
      '<ellipse cx="50" cy="30" rx="34" ry="20" fill="url(#cg)" opacity=".55"/></svg>';
  };
  /* 月历 */
  NS.renderCal = function (el, o) {
    o = o || {};
    let view = new Date(); view.setDate(1);
    const today = new Date();
    function draw() {
      const y = view.getFullYear(), m = view.getMonth();
      const first = new Date(y, m, 1).getDay();
      const start = new Date(y, m, 1 - first);
      let cells = '';
      for (let i = 0; i < 42; i++) {
        const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
        const cls = ['d']; if (d.getMonth() !== m) cls.push('o');
        if (d.toDateString() === today.toDateString()) cls.push('t');
        cells += '<div class="' + cls.join(' ') + '">' + d.getDate() + '</div>';
      }
      el.innerHTML = '<div class="w7-cal"><div class="ch"><i data-d="-1">◀</i><b>' + y + '年' + (m + 1) + '月</b><i data-d="1">▶</i></div><div class="cg">' +
        ['日', '一', '二', '三', '四', '五', '六'].map(w => '<div class="wd">' + w + '</div>').join('') + cells + '</div></div>';
    }
    el.addEventListener('click', e => { const b = e.target.closest('[data-d]'); if (b) { view.setMonth(view.getMonth() + +b.getAttribute('data-d')); draw(); } });
    draw();
    return { redraw: draw };
  };

  NS.cloneWin = function (win, mw, mh) {
    const r = win.rect; const k = Math.min(mw / r.w, mh / r.h, 1);
    const wrap = h('<div class="th-clone"></div>');
    const c = win.el.cloneNode(true);
    c.classList.remove('wm-min', 'wm-opening', 'wm-closing', 'wm-anim', 'wm-minimizing', 'w7-peek-target');
    Object.assign(c.style, { width: r.w + 'px', height: r.h + 'px', transform: '', opacity: '', zIndex: '' });
    const oc = win.el.querySelectorAll('canvas'), cc = c.querySelectorAll('canvas');
    oc.forEach((o, i) => { try { const g = cc[i].getContext('2d'); cc[i].width = o.width; cc[i].height = o.height; g.drawImage(o, 0, 0); } catch (e) {} });
    const oi = win.el.querySelectorAll('textarea,input'), ci = c.querySelectorAll('textarea,input');
    oi.forEach((o, i) => { if (o.tagName === 'TEXTAREA') ci[i].textContent = o.value; else ci[i].setAttribute('value', o.value); });
    Object.assign(wrap.style, { width: r.w + 'px', height: r.h + 'px', transform: 'scale(' + k + ')', left: Math.round((mw - r.w * k) / 2) + 'px', top: Math.round((mh - r.h * k) / 2) + 'px' });
    wrap.appendChild(c);
    return wrap;
  };

  NS.mkTaskbar = function (sys) {
    const { ctx, root, wm, ui, store } = sys;
    const el = sys.taskbarEl;
    el.innerHTML =
      '<button class="w7-orb" data-tip="开始"><span class="orb"></span><span class="orb-hot"></span></button>' +
      '<div class="w7-tasks"></div>' +
      '<div class="w7-tray">' +
      '<div class="w7-lang" data-tip="中文(简体，中国)&#10;微软拼音 - 简捷 2010">CH ' + KB_SVG + '</div>' +
      '<button class="w7-tray-btn" data-k="up" data-tip="显示隐藏的图标">' + NS.icon('tray-up', 16) + '</button>' +
      '<div class="w7-tray-icons">' +
      '<button class="w7-tray-btn" data-k="flag" data-tip="解决 PC 问题: 1 条消息">' + NS.icon('tray-flag-alert', 16) + '</button>' +
      '<button class="w7-tray-btn" data-k="net" data-tip="网络&#10;Internet 访问">' + NS.icon('tray-net', 16) + '</button>' +
      '<button class="w7-tray-btn" data-k="vol" data-tip="">' + NS.icon('tray-vol', 16) + '</button></div>' +
      '<button class="w7-clock" data-tip=""><span class="t"></span><span class="d"></span></button>' +
      '<button class="w7-showdesk" data-tip="显示桌面"></button></div>';
    const q = s => el.querySelector(s);
    q('.orb').style.backgroundImage = 'url("' + svgUrl(NS.orbSvg(false)) + '")';
    q('.orb-hot').style.backgroundImage = 'url("' + svgUrl(NS.orbSvg(true)) + '")';
    const tasks = q('.w7-tasks');
    let pinned = store.get('pinned', ['ie', 'explorer', 'wmp']).filter(id => NS.apps[id]);
    const order = []; // 运行中但未固定的应用（按首次打开顺序）
    let thumbPop = null, thumbFor = null, thumbT = 0, hideT = 0, peekT = 0, thumbN = 0, jumpEl = null, fly = null, peeking = false;

    /* ---------- 按钮 ---------- */
    const shown = w => !w.opts.noTask && w.app && w.app[0] !== '_';
    function groups() {
      const wins = wm.list().filter(shown);
      wins.forEach(w => { if (pinned.indexOf(w.app) < 0 && order.indexOf(w.app) < 0) order.push(w.app); });
      for (let i = order.length - 1; i >= 0; i--) if (!wins.some(w => w.app === order[i])) order.splice(i, 1);
      return pinned.concat(order.filter(a => pinned.indexOf(a) < 0)).map(app => ({ app, wins: wins.filter(w => w.app === app) }));
    }
    function hexRgb(hex) { const n = parseInt(hex.slice(1), 16); return (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255); }
    function render() {
      const gs = groups();
      const act = wm.active();
      const keep = new Set();
      gs.forEach((g, i) => {
        let b = tasks.querySelector('.w7-tb[data-app="' + g.app + '"]');
        const def = NS.apps[g.app] || { name: g.app, icon: 'file' };
        if (!b) {
          b = h('<div class="w7-tb" data-app="' + g.app + '"><span class="hl"></span>' + NS.icon(def.icon, 32) + '</div>');
          b.style.setProperty('--hot', hexRgb(NS.icon.hot(def.icon)));
        }
        if (tasks.children[i] !== b) tasks.insertBefore(b, tasks.children[i] || null);
        b.classList.toggle('run', g.wins.length > 0);
        b.classList.toggle('multi', g.wins.length > 1);
        b.classList.toggle('active', !!act && g.wins.indexOf(act) >= 0);
        b.setAttribute('data-tip', g.wins.length ? '' : def.name);
        keep.add(b);
      });
      Array.from(tasks.children).forEach(c => { if (!keep.has(c)) c.remove(); });
      if (thumbFor && !gs.some(g => g.app === thumbFor && g.wins.length)) hideThumbs(true);
      else if (thumbFor && thumbPop) { const g = gs.find(x => x.app === thumbFor); if (g && g.wins.length !== thumbN) showThumbs(g.app, true); }
    }
    ['open', 'close', 'focus', 'state', 'title', 'icon'].forEach(t => wm.on(t, () => { renderSoon(); }));
    let rq = 0;
    function renderSoon() { if (rq) return; rq = requestAnimationFrame(() => { rq = 0; render(); }); }
    ctx.cleanup(() => cancelAnimationFrame(rq));
    render();

    function groupOf(app) { return groups().find(g => g.app === app) || { app, wins: [] }; }
    function rectFor(win) { const b = tasks.querySelector('.w7-tb[data-app="' + win.app + '"]'); return b ? b.getBoundingClientRect() : null; }

    tasks.addEventListener('pointermove', e => {
      const b = e.target.closest('.w7-tb'); if (!b) return;
      const r = b.getBoundingClientRect();
      b.style.setProperty('--mx', Math.round((e.clientX - r.left) / r.width * 100) + '%');
    });
    tasks.addEventListener('click', e => {
      const b = e.target.closest('.w7-tb'); if (!b) return;
      const app = b.getAttribute('data-app'), g = groupOf(app);
      hideJump();
      if (e.shiftKey || !g.wins.length) { hideThumbs(true); sys.launch(app, {}); return; }
      if (g.wins.length === 1) {
        const w = g.wins[0];
        hideThumbs(true);
        if (w.state === 'min') w.restore();
        else if (wm.active() === w) w.minimize();
        else w.focus();
        return;
      }
      // 多个窗口：点击循环切换到最近的，同时显示缩略图
      const act = wm.active();
      const i = g.wins.indexOf(act);
      if (thumbFor === app && thumbPop) { const w = g.wins[(i + 1) % g.wins.length]; if (w.state === 'min') w.restore(); w.focus(); }
      else showThumbs(app);
    });
    tasks.addEventListener('auxclick', e => { if (e.button === 1) { const b = e.target.closest('.w7-tb'); if (b) sys.launch(b.getAttribute('data-app'), {}); } });
    tasks.addEventListener('pointerover', e => {
      const b = e.target.closest('.w7-tb'); if (!b) return;
      clearTimeout(hideT);
      const app = b.getAttribute('data-app');
      if (thumbPop && thumbFor !== app && groupOf(app).wins.length) { showThumbs(app); return; }
      clearTimeout(thumbT);
      if (jumpEl) return;
      thumbT = setTimeout(() => { if (groupOf(app).wins.length && !jumpEl) showThumbs(app); }, 420);
    });
    tasks.addEventListener('pointerout', e => {
      const b = e.target.closest('.w7-tb'); if (!b || b.contains(e.relatedTarget)) return;
      clearTimeout(thumbT);
      scheduleHide();
    });
    tasks.addEventListener('contextmenu', e => {
      e.preventDefault();
      const b = e.target.closest('.w7-tb');
      if (b) { hideThumbs(true); showJump(b.getAttribute('data-app'), b); }
      else barMenu(e);
    });

    /* ---------- 缩略图 + Aero Peek ---------- */
    function scheduleHide() { clearTimeout(hideT); hideT = setTimeout(() => hideThumbs(), 380); }
    function hideThumbs(now) {
      clearTimeout(thumbT); clearTimeout(hideT); clearTimeout(peekT);
      unpeek();
      if (thumbPop) { thumbPop.remove(); thumbPop = null; }
      thumbFor = null;
    }
    function showThumbs(app, refresh) {
      const g = groupOf(app); if (!g.wins.length) return;
      const b = tasks.querySelector('.w7-tb[data-app="' + app + '"]'); if (!b) return;
      if (thumbPop) thumbPop.remove();
      thumbFor = app; thumbN = g.wins.length;
      const W = root.clientWidth;
      const listMode = g.wins.length * 214 > W - 40;
      const html = (listMode ? '<div class="w7-thumblist">' : '<div class="w7-thumbs">') + g.wins.map(w =>
        '<div class="w7-thumb' + (wm.active() === w ? ' active' : '') + '" data-w="' + w.id + '"><div class="th-t">' + (w.icon || '') + '<span>' + esc(w.title) + '</span></div>' +
        '<div class="th-x" data-tip="关闭"></div>' + (listMode ? '' : '<div class="th-v"></div>') + '</div>').join('') + '</div>';
      thumbPop = ui.glassPop(html, ui.rectOf(b), { gap: 4 });
      if (!listMode) thumbPop.querySelectorAll('.w7-thumb').forEach(t => {
        const w = wm.byId(t.getAttribute('data-w')); if (!w) return;
        t.querySelector('.th-v').appendChild(NS.cloneWin(w, 182, 120));
      });
      thumbPop.addEventListener('pointerenter', () => clearTimeout(hideT));
      thumbPop.addEventListener('pointerleave', () => { unpeek(); scheduleHide(); });
      thumbPop.addEventListener('pointerover', e => {
        const t = e.target.closest('.w7-thumb'); clearTimeout(peekT);
        if (!t) return;
        const w = wm.byId(t.getAttribute('data-w'));
        peekT = setTimeout(() => peek(w), peeking ? 0 : 520);
      });
      thumbPop.addEventListener('click', e => {
        const t = e.target.closest('.w7-thumb'); if (!t) return;
        const w = wm.byId(t.getAttribute('data-w')); if (!w) return;
        if (e.target.closest('.th-x')) { w.close(); return; }
        hideThumbs(true);
        if (w.state === 'min') w.restore(); w.focus();
      });
      void refresh;
    }
    function peek(win) {
      if (!win) return;
      peeking = true;
      sys.layer.classList.add('w7-peeking');
      wm.list().forEach(w => w.el.classList.toggle('w7-peek-target', w === win));
    }
    function unpeek() {
      if (!peeking) return; peeking = false;
      sys.layer.classList.remove('w7-peeking');
      wm.list().forEach(w => w.el.classList.remove('w7-peek-target'));
    }
    sys.peek = peek; sys.unpeek = unpeek;

    /* ---------- 跳转列表 ---------- */
    function hideJump() { if (jumpEl) { jumpEl.remove(); jumpEl = null; tasks.querySelectorAll('.w7-tb.jl').forEach(x => x.classList.remove('jl')); } }
    function showJump(app, b) {
      hideJump(); ui.closeMenus(); closeFly();
      const def = NS.apps[app] || { name: app, icon: 'file' };
      const g = groupOf(app);
      const secs = def.jump ? def.jump(sys) : [];
      const isPinned = pinned.indexOf(app) >= 0;
      const items = [];
      let html = '<div class="jl-in">';
      secs.forEach(s => {
        html += '<div class="jl-h">' + esc(s.header) + '</div>';
        if (!s.items.length) html += '<div class="jl-empty">' + esc(s.empty || '（无）') + '</div>';
        s.items.forEach(it => { items.push(it); html += '<div class="jl-i" data-i="' + (items.length - 1) + '"' + (it.tip ? ' data-tip="' + esc(it.tip) + '"' : '') + '>' + (it.icon ? NS.icon(it.icon, 16) : '') + '<span>' + esc(it.label) + '</span></div>'; });
      });
      const foot = [{ label: def.name, icon: NS.icon(def.icon, 16), action: () => sys.launch(app, {}) },
        { label: isPinned ? '将此程序从任务栏解锁' : '将此程序锁定到任务栏', icon: isPinned ? UNPIN_SVG : PIN_SVG, action: () => togglePin(app) }];
      if (g.wins.length) foot.push({ label: g.wins.length > 1 ? '关闭所有窗口' : '关闭窗口', icon: X_SVG, action: () => g.wins.slice().forEach(w => w.close()) });
      html += '<div class="jl-foot">' + foot.map((f, i) => { items.push(f); return '<div class="jl-i" data-i="' + (items.length - 1) + '">' + f.icon + '<span>' + esc(f.label) + '</span></div>'; }).join('') + '</div></div>';
      jumpEl = ui.glassPop(html, ui.rectOf(b), { cls: 'w7-jump', gap: 2 });
      const r = ui.rectOf(b);
      jumpEl.style.left = Math.max(0, Math.min(root.clientWidth - jumpEl.offsetWidth, r.x)) + 'px';
      b.classList.add('jl');
      jumpEl.addEventListener('click', e => { const it = e.target.closest('.jl-i'); if (!it) return; const x = items[+it.getAttribute('data-i')]; hideJump(); x.action && x.action(); });
      jumpEl.addEventListener('contextmenu', e => e.preventDefault());
    }
    function togglePin(app) {
      const i = pinned.indexOf(app);
      if (i >= 0) pinned.splice(i, 1); else pinned.push(app);
      store.set('pinned', pinned); render();
    }
    sys.pin = app => { if (pinned.indexOf(app) < 0) togglePin(app); };
    sys.isPinned = app => pinned.indexOf(app) >= 0;
    sys.togglePin = togglePin;
    ctx.listen(document, 'pointerdown', e => {
      if (jumpEl && !jumpEl.contains(e.target)) hideJump();
      if (fly && !fly.el.contains(e.target) && !(fly.btn && fly.btn.contains(e.target))) closeFly();
      if (thumbPop && !thumbPop.contains(e.target) && !tasks.contains(e.target)) hideThumbs(true);
    }, true);

    /* ---------- 任务栏右键 ---------- */
    function arrange(kind) {
      const ws = wm.list().filter(w => shown(w) && w.state !== 'min');
      const b = sys.bounds();
      ws.forEach((w, i) => {
        if (w.state === 'max') w.unmaximize();
        if (kind === 'cascade') w.setRect({ x: b.x + 20 + i * 26, y: b.y + 20 + i * 26, w: Math.min(w.rect.w, b.w * 0.6), h: Math.min(w.rect.h, b.h * 0.6) });
        else if (kind === 'stack') { const hh = b.h / ws.length; w.setRect({ x: b.x, y: b.y + i * hh, w: b.w, h: hh }); }
        else { const ww = b.w / ws.length; w.setRect({ x: b.x + i * ww, y: b.y, w: ww, h: b.h }); }
      });
    }
    function barMenu(e) {
      const p = ui.local(e.clientX, e.clientY);
      ui.menu([
        { label: '工具栏(T)', sub: [{ label: '地址' }, { label: '链接' }, { label: 'Tablet PC 输入面板' }, { label: '桌面' }, '-', { label: '新建工具栏(N)...', disabled: true }] },
        '-',
        { label: '层叠窗口(D)', action: () => arrange('cascade') },
        { label: '堆叠显示窗口(T)', action: () => arrange('stack') },
        { label: '并排显示窗口(I)', action: () => arrange('side') },
        { label: '显示桌面(S)', action: () => wm.toggleDesktop() },
        '-',
        { label: '启动任务管理器(K)', action: () => sys.launch('taskmgr') },
        '-',
        { label: '锁定任务栏(L)', checked: true },
        { label: '属性(R)', action: () => sys.launch('control', { page: 'taskbar' }) }
      ], { x: p.x, y: p.y });
    }

    /* ---------- 开始按钮 ---------- */
    const orb = q('.w7-orb');
    orb.addEventListener('click', () => { hideJump(); closeFly(); sys.start.toggle(); });
    orb.addEventListener('contextmenu', e => {
      e.preventDefault();
      const p = ui.local(e.clientX, e.clientY);
      ui.menu([{ label: '属性(R)', action: () => sys.launch('control', { page: 'taskbar' }) }, { label: '打开 Windows 资源管理器(P)', bold: true, action: () => sys.launch('explorer', { path: '::libraries' }) }], { x: p.x, y: p.y });
    });
    sys.on('start', open => orb.classList.toggle('open', open));

    /* ---------- 通知区弹出框 ---------- */
    function closeFly() { if (fly) { fly.el.remove(); if (fly.btn) fly.btn.classList.remove('open'); if (fly.off) fly.off(); fly = null; } }
    function openFly(btn, html, cls, init) {
      const same = fly && fly.btn === btn; closeFly(); if (same) return;
      hideJump(); ui.closeMenus(); if (sys.start) sys.start.close();
      const elx = ui.glassPop(html, ui.rectOf(btn), { cls: 'w7-flyout ' + cls, gap: 6 });
      const r = ui.rectOf(btn);
      const x = Math.min(root.clientWidth - elx.offsetWidth - 6, Math.max(6, r.x + r.w / 2 - elx.offsetWidth / 2));
      elx.style.left = x + 'px';
      btn.classList.add('open');
      fly = { el: elx, btn };
      if (init) fly.off = init(elx);
      elx.style.top = Math.max(0, r.y - elx.offsetHeight - 6) + 'px';
    }
    sys.closeFly = closeFly;
    const trayBtn = k => el.querySelector('.w7-tray-btn[data-k="' + k + '"]');
    let volIc = '';
    function volIcon() {
      const b = trayBtn('vol');
      const ic = sys.muted || sys.volume === 0 ? 'tray-vol-mute' : 'tray-vol';
      if (ic !== volIc) { b.innerHTML = NS.icon(ic, 16); volIc = ic; }   // 图标只在静音状态变化时重建
      b.setAttribute('data-tip', '扬声器: ' + (sys.muted ? '静音' : sys.volume + '%'));
    }
    volIcon();
    /* 存储写入合并：拖动滑块时每次 pointermove 都同步写 localStorage 会卡，改为停手 250ms 后写一次（卸载/关页时立即写） */
    let volDirty = false, volT = 0;
    const flushVol = () => { clearTimeout(volT); if (!volDirty) return; volDirty = false; store.set('volume', sys.volume); store.set('muted', sys.muted); };
    sys.ctx.cleanup(flushVol);
    sys.ctx.listen(window, 'pagehide', flushVol);
    sys.setVolume = (v, mute) => {
      if (v != null) sys.volume = Math.max(0, Math.min(100, Math.round(v)));
      if (mute != null) sys.muted = mute;
      volDirty = true; clearTimeout(volT); volT = setTimeout(flushVol, 250);
      volIcon(); sys.emit('volume', { v: sys.volume, muted: sys.muted });
    };
    trayBtn('vol').addEventListener('wheel', e => { e.preventDefault(); sys.setVolume(sys.volume + (e.deltaY < 0 ? 2 : -2)); }, { passive: false });
    trayBtn('vol').addEventListener('click', e => openFly(e.currentTarget,
      '<div class="fo-in"><div class="vt">扬声器</div>' + NS.icon('devices', 32).replace('class="w7-ico"', 'class="w7-ico" style="width:32px;height:32px"') +
      '<div class="vtrack"><div class="vfill"></div><div class="vthumb"></div></div><div class="vmute" data-tip="静音"></div><a class="fo-link">合成器</a></div>', 'w7-vol', box => {
        const tr = box.querySelector('.vtrack'), th = box.querySelector('.vthumb'), fill = box.querySelector('.vfill'), mute = box.querySelector('.vmute');
        const vt = box.querySelector('.vt');
        let muteSt = null;
        const upd = () => {
          const y = 4 + (1 - sys.volume / 100) * 131; th.style.top = y + 'px'; fill.style.height = (135 - y + 4) + 'px';
          if (muteSt !== sys.muted) {   // 静音图标只在状态变化时重建（每次移动都换 <img src> 会反复解码图片）
            muteSt = sys.muted;
            mute.innerHTML = '<img src="' + svgUrl('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" width="22" height="22"><path d="M1.8 6H4.6L8.4 2.6V13.4L4.6 10H1.8Z" fill="#3a6ea5"/>' + (sys.muted ? '<circle cx="12.4" cy="11" r="3.4" fill="#d8261c"/><path d="M10.9 9.5L13.9 12.5M13.9 9.5L10.9 12.5" stroke="#fff"/>' : '<path d="M10.4 5.4Q11.8 8 10.4 10.6M12.2 3.8Q14.8 8 12.2 12.2" stroke="#3a6ea5" stroke-width="1.2" fill="none"/>') + '</svg>') + '">';
          }
          vt.textContent = '扬声器 ' + sys.volume;
        };
        upd();
        const setY = cy => { const r = tr.getBoundingClientRect(); const s = (OSSim.screen.scale || 1); const y = (cy - r.top) / s; sys.setVolume((1 - (y - 9) / 131) * 100, false); upd(); };
        OSSim.u.drag(tr, { start: e => setY(e.clientY), move: e => setY(e.clientY) });
        mute.onclick = () => { sys.setVolume(null, !sys.muted); upd(); };
        box.querySelector('.fo-link').onclick = () => { closeFly(); NS.volumeMixer(sys); };
      }));
    trayBtn('net').addEventListener('click', e => openFly(e.currentTarget,
      '<div class="fo-in"><div class="nh">当前连接到:</div><div class="ni">' + NS.icon('network', 32) + '<div><b>网络</b><small>Internet 访问</small></div></div>' +
      '<div class="nsep"></div><div class="nh">拨号和 VPN</div><div class="ni" style="color:#6d6d6d">' + NS.icon('drive-net', 16) + '<span>宽带连接</span></div>' +
      '<a class="fo-link" data-a="center">打开网络和共享中心</a></div>', 'w7-net', box => {
        box.querySelector('[data-a="center"]').onclick = () => { closeFly(); sys.launch('control', { page: 'network' }); };
      }));
    trayBtn('flag').addEventListener('click', e => openFly(e.currentTarget,
      '<div class="fo-in"><div class="ac-b"><h4>解决 PC 问题: 1 条重要消息</h4>' + '<div style="display:flex;gap:10px;align-items:flex-start;margin:8px 0">' + NS.icon('shield', 24) +
      '<div><b style="font-weight:400">设置 Windows 备份</b><br><span style="color:#6d6d6d">您的文件尚未备份。</span></div></div></div><a class="fo-link" data-a="ac">打开操作中心</a></div>', 'w7-ac', box => {
        box.querySelector('[data-a="ac"]').onclick = () => { closeFly(); sys.launch('control', { page: 'action' }); };
      }));
    trayBtn('up').addEventListener('click', e => openFly(e.currentTarget,
      '<div class="fo-in"><div class="hi" data-tip="安全删除硬件并弹出媒体">' + NS.icon('drive', 16) + '</div><div class="hi" data-tip="Windows Defender">' + NS.icon('shield', 16) + '</div><div class="hi" data-tip="自定义...">' +
      '<span style="font-size:11px;color:#1e3287">自定义...</span></div></div>', 'w7-hidden-icons', box => {
        box.querySelectorAll('.hi')[2].onclick = () => { closeFly(); sys.launch('control', { page: 'tray' }); };
      }));

    /* ---------- 时钟 ---------- */
    const clk = q('.w7-clock');
    let lastMin = '';
    function tick() {
      const d = new Date();
      const t = d.getHours() + ':' + pad(d.getMinutes());
      if (t !== lastMin) {
        lastMin = t;
        clk.querySelector('.t').textContent = t;
        clk.querySelector('.d').textContent = d.getFullYear() + '/' + (d.getMonth() + 1) + '/' + d.getDate();
        clk.setAttribute('data-tip', d.getFullYear() + '年' + (d.getMonth() + 1) + '月' + d.getDate() + '日 ' + OSSim.u.WD_L[d.getDay()]);
      }
    }
    tick(); ctx.interval(tick, 1000);
    clk.addEventListener('click', e => {
      const d = new Date();
      openFly(e.currentTarget,
        '<div class="fo-in"><div class="cf-top"><a class="cf-date">' + d.getFullYear() + '年' + (d.getMonth() + 1) + '月' + d.getDate() + '日</a></div>' +
        '<div class="cf-body"><div class="cf-cal"></div><div class="cf-clock"><div class="cf-c"></div><div class="cf-t"></div><div class="cf-w" style="color:#6d6d6d"></div></div></div>' +
        '<a class="fo-link" data-a="dt">更改日期和时间设置...</a></div>', 'w7-cal-fly', box => {
          NS.renderCal(box.querySelector('.cf-cal'));
          const upd = () => {
            const n = new Date();
            box.querySelector('.cf-c').innerHTML = NS.clockSvg(n, 126);
            box.querySelector('.cf-t').textContent = n.getHours() + ':' + pad(n.getMinutes()) + ':' + pad(n.getSeconds());
            box.querySelector('.cf-w').textContent = OSSim.u.WD_L[n.getDay()];
          };
          upd();
          const t = setInterval(upd, 1000);
          box.querySelector('[data-a="dt"]').onclick = () => { closeFly(); sys.launch('control', { page: 'datetime' }); };
          box.querySelector('.cf-date').onclick = () => { closeFly(); sys.launch('control', { page: 'datetime' }); };
          return () => clearInterval(t);
        });
    });

    /* ---------- 显示桌面 ---------- */
    const sd = q('.w7-showdesk');
    let sdT = 0;
    sd.addEventListener('pointerenter', () => { sdT = setTimeout(() => { sys.layer.classList.add('w7-peeking'); peeking = true; }, 500); });
    sd.addEventListener('pointerleave', () => { clearTimeout(sdT); unpeek(); });
    sd.addEventListener('click', () => { clearTimeout(sdT); unpeek(); wm.toggleDesktop(); });
    sd.addEventListener('contextmenu', e => { e.preventDefault(); const p = ui.local(e.clientX, e.clientY); ui.menu([{ label: '显示桌面(S)', action: () => wm.toggleDesktop() }, { label: '桌面预览(P)', checked: true }], { x: p.x, y: p.y }); });

    /* ---------- 托盘气球 ---------- */
    let balloon = null;
    sys.balloon = function (title, text, icon, onClick) {
      if (balloon) balloon.remove();
      const flag = trayBtn('flag');
      const b = h('<div class="w7-balloon"><b>' + (icon ? NS.icon(icon, 16) : '') + esc(title) + '</b><div>' + esc(text) + '</div><div class="bx">×</div></div>');
      root.appendChild(b);
      const r = ui.rectOf(flag);
      b.style.left = Math.max(4, r.x + r.w / 2 - b.offsetWidth + 52) + 'px'; b.style.top = (r.y - b.offsetHeight - 14) + 'px';
      balloon = b;
      const close = () => { if (balloon === b) { b.remove(); balloon = null; } };
      b.querySelector('.bx').onclick = e => { e.stopPropagation(); close(); };
      b.onclick = () => { close(); onClick && onClick(); };
      setTimeout(close, 9000);
    };

    return { render, rectFor, hideThumbs, closeFly, el };
  };
})();
