/* ===========================================================
   macOS · 程序坞：鱼眼放大（光标下的图标保持不动）、名称气泡、运行指示点、启动弹跳、
   分隔线（拖动调大小 / 右键程序坞选项）、最近使用、下载叠放、最小化窗口缩略图、废纸篓、
   右键菜单、拖动排序/拖出移除、自动隐藏、左/下/右三种位置
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  const NS = OSSim.ns.macos;
  const { h, esc, clamp } = OSSim.u;
  const PAD = 4, SEP = 15, GAP = 4;

  NS.mod.dock = function (S) {
    const ctx = S.ctx, A = S.A;
    const layer = S.el.docklayer;
    layer.innerHTML = '<div class="mx-dock"><div class="mx-dock-bg"></div><div class="mx-dock-items"></div></div><div class="mx-dk-tip"></div><div class="mx-dock-hot"></div>';
    const dock = layer.querySelector('.mx-dock'), bg = layer.querySelector('.mx-dock-bg'), wrap = layer.querySelector('.mx-dock-items');
    const tip = layer.querySelector('.mx-dk-tip'), hot = layer.querySelector('.mx-dock-hot');
    let model = [];          // [{ k, kind:'app'|'sep'|'stack'|'trash'|'win', id, label, el, base, s, ts }]
    let mouse = null;        // 主轴坐标（相对基准行起点）或 null
    let raf = 0, revealed = false, hideTimer = null, dragging = false;
    const lastRects = {};
    const recentApps = [];

    const pinned = () => (S.settings.dock || NS.DOCK_DEFAULT.filter(id => id === 'launchpad' || NS.apps[id])).filter(id => !NS.isHiddenApp(id));
    const pos = () => S.settings.dockPos || 'bottom';
    const vertical = () => pos() !== 'bottom';
    /* 程序坞放不下时自动缩小图标（和真 Mac 一样） */
    const size = () => {
      const b = clamp(S.settings.dockSize || 50, 24, 110);
      const n = model.filter(m => m.kind !== 'sep').length || 1, ns = model.length - n;
      const avail = (pos() !== 'bottom' ? S.screenH() - (S.fullscreenWin ? 0 : S.menubarH) : S.screenW()) - 28 - ns * SEP;
      return Math.max(16, Math.min(b, Math.floor(avail / n)));
    };
    const magSize = () => S.settings.dockMag ? Math.max(size(), S.settings.dockMagSize || 82) : size();
    const autohide = () => S.settings.dockAutohide || !!S.fullscreenWin;

    S.dockReserve = function () {
      if (autohide()) return { left: 0, right: 0, bottom: 0 };
      const t = size() + PAD * 2 + 6;
      return { left: pos() === 'left' ? t : 0, right: pos() === 'right' ? t : 0, bottom: pos() === 'bottom' ? t : 0 };
    };

    /* ---------- 模型 ---------- */
    function appLabel(id) { return id === 'launchpad' ? '启动台' : (NS.apps[id] ? NS.apps[id].name : id); }
    function appIcon(id) { return id === 'launchpad' ? 'launchpad' : (NS.apps[id] ? NS.apps[id].icon : id); }
    function buildModel() {
      const pins = pinned();
      const list = [];
      pins.forEach(id => list.push({ k: 'app:' + id, kind: 'app', id, pinned: true }));
      S.running.forEach((r, id) => { if (!pins.includes(id) && NS.apps[id] && !NS.apps[id].noDock) list.push({ k: 'app:' + id, kind: 'app', id }); });
      const rec = S.settings.dockRecents ? recentApps.filter(id => !list.some(x => x.id === id)).slice(0, 3) : [];
      if (rec.length) { list.push({ k: 'sep:1', kind: 'sep' }); rec.forEach(id => list.push({ k: 'app:' + id, kind: 'app', id, recent: true })); }
      list.push({ k: 'sep:2', kind: 'sep', main: true });
      list.push({ k: 'stack:dl', kind: 'stack', path: '/Users/user/Downloads', label: '下载' });
      if (!S.settings.minimizeToApp) S.wm.list().filter(w => w.state === 'min' && !w.opts.mxPanel).forEach(w => list.push({ k: 'win:' + w.id, kind: 'win', win: w, label: w.title }));
      list.push({ k: 'trash', kind: 'trash', label: '废纸篓' });
      return list;
    }
    function itemHtml(m) {
      if (m.kind === 'sep') return '<div class="mx-dk-sep"><i></i></div>';
      if (m.kind === 'app') return '<div class="mx-dk-item"><div class="mx-dk-icon">' + NS.iconSvg(appIcon(m.id), { size: 128, mode: 'mac', date: new Date() }) + '</div><i class="mx-dk-dot"></i></div>';
      if (m.kind === 'trash') return '<div class="mx-dk-item"><div class="mx-dk-icon">' + NS.iconSvg(trashFull() ? 'trash-full' : 'trash', { size: 128 }) + '</div></div>';
      if (m.kind === 'stack') return '<div class="mx-dk-item mx-dk-stack"><div class="mx-dk-icon">' + stackIcon(m.path) + '</div></div>';
      if (m.kind === 'win') return '<div class="mx-dk-item mx-dk-win"><div class="mx-dk-icon"><div class="mx-dk-thumb"></div><div class="mx-dk-badge">' + NS.iconSvg(appIcon(m.win.app), { size: 64 }) + '</div></div></div>';
      return '';
    }
    function trashFull() { try { return S.fs.list(S.trashDir, null, { hidden: true }).length > 0; } catch (e) { return false; } }
    function stackIcon(path) {
      let files = [];
      try { files = S.fs.list(path).sort((a, b) => b.mtime - a.mtime).slice(0, 3); } catch (e) {}
      if (!files.length || S.settings.stackAsFolder) return NS.iconSvg('folder-downloads', { size: 128 });
      return '<div class="mx-dk-pile">' + files.reverse().map((f, i) => '<span style="transform:rotate(' + ((i - files.length + 1) * 7) + 'deg)">' + NS.iconSvg(NS.fileIcon(f, f.path), { size: 96 }) + '</span>').join('') + '</div>';
    }

    function render() {
      const next = buildModel();
      const old = new Map(model.map(m => [m.k, m]));
      wrap.innerHTML = '';
      next.forEach(m => {
        const o = old.get(m.k);
        m.s = o ? o.s : 1; m.ts = 1;
        m.el = h(itemHtml(m));
        m.el.dataset.k = m.k;
        wrap.appendChild(m.el);
        if (m.kind === 'win') fillThumb(m);
      });
      model = next;
      layer.style.setProperty('--mx-dock-size', size() + 'px');
      updateDots();
      layout(true);
    }
    function fillThumb(m) {
      const t = m.el.querySelector('.mx-dk-thumb');
      const w = m.win, r = w.rect;
      const c = w.el.cloneNode(true);
      c.classList.remove('wm-min', 'mx-app-hidden', 'wm-anim');
      c.classList.add('mx-dk-clone');
      Object.assign(c.style, { left: '0', top: '0', width: r.w + 'px', height: r.h + 'px', transform: '', opacity: '' });
      t.appendChild(c);
      m.thumb = { c, w: r.w, h: r.h };
    }
    function updateDots() {
      model.forEach(m => {
        if (m.kind !== 'app') return;
        const run = S.running.has(m.id) || (m.id === 'finder');
        m.el.classList.toggle('mx-running', run && S.settings.dockIndicators !== false);
      });
    }

    /* ---------- 布局（鱼眼） ---------- */
    function baseLen(m) { return m.kind === 'sep' ? SEP : size(); }
    function layout(instant) {
      const b = size(), M = magSize(), vert = vertical();
      const lens = model.map(baseLen);
      const total = lens.reduce((a, x) => a + x, 0);
      // 目标放大倍数
      let acc = 0;
      model.forEach((m, i) => {
        m.base = acc; acc += lens[i];
        if (m.kind === 'sep' || mouse == null || !S.settings.dockMag || dragging) { m.ts = 1; return; }
        const c = m.base + lens[i] / 2, d = Math.abs(mouse - c) / (b * 2.6);
        m.ts = d >= 1 ? 1 : 1 + (M / b - 1) * (Math.cos(Math.PI * d) + 1) / 2;
      });
      let moving = false;
      model.forEach(m => {
        const t = m.ts;
        if (instant) m.s = t; else { m.s += (t - m.s) * .38; if (Math.abs(t - m.s) < .002) m.s = t; else moving = true; }
      });
      const lens2 = model.map((m, i) => m.kind === 'sep' ? SEP : b * m.s);
      const total2 = lens2.reduce((a, x) => a + x, 0);
      // 让光标下的点保持不动
      let start = 0;
      if (mouse != null && total2 !== total) {
        let k = model.findIndex((m, i) => mouse >= m.base && mouse < m.base + lens[i]);
        if (k < 0) k = mouse < 0 ? 0 : model.length - 1;
        const frac = clamp((mouse - model[k].base) / lens[k], 0, 1);
        let before = 0; for (let i = 0; i < k; i++) before += lens2[i];
        start = mouse - before - frac * lens2[k];
        start = clamp(start, total - total2, 0);
      }
      const W = S.screenW(), H = S.screenH();
      const screenMain = vert ? H - (S.fullscreenWin ? 0 : S.menubarH) : W;
      const offMain = vert ? (S.fullscreenWin ? 0 : S.menubarH) : 0;
      const baseStart = offMain + (screenMain - total) / 2;
      let p = start;
      model.forEach((m, i) => {
        const L = lens2[i], st = m.el.style;
        if (vert) {
          st.top = (baseStart + p) + 'px'; st.height = L + 'px';
          st.width = (m.kind === 'sep' ? b : L) + 'px';
        } else {
          st.left = (baseStart + p) + 'px'; st.width = L + 'px';
          st.height = (m.kind === 'sep' ? b : L) + 'px';
        }
        m.pos = baseStart + p; m.len = L;
        if (m.kind === 'win' && m.thumb) {
          const box = L * .84, sc = Math.min(box / m.thumb.w, box / m.thumb.h);
          m.thumb.c.style.transform = 'translate(' + ((L - m.thumb.w * sc) / 2) + 'px,' + ((L - m.thumb.h * sc) / 2) + 'px) scale(' + sc + ')';
        }
        p += L;
      });
      const bgStart = baseStart + start - PAD - 2, bgLen = total2 + PAD * 2 + 4;
      if (vert) { bg.style.top = bgStart + 'px'; bg.style.height = bgLen + 'px'; bg.style.width = (b + PAD * 2) + 'px'; bg.style.left = ''; }
      else { bg.style.left = bgStart + 'px'; bg.style.width = bgLen + 'px'; bg.style.height = (b + PAD * 2) + 'px'; bg.style.top = ''; }
      positionTip();
      cacheRects();
      if (moving) { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => layout(false)); }
    }
    function cacheRects() {
      model.forEach(m => {
        if (m.kind === 'win') lastRects[m.win.id] = rectOf(m);
        if (m.kind === 'app') lastRects['app:' + m.id] = rectOf(m);
      });
    }
    function rectOf(m) {
      const b = size(), vert = vertical(), W = S.screenW(), H = S.screenH(), gap = 4 + PAD;
      const cross = pos() === 'bottom' ? H - gap - m.len : pos() === 'left' ? gap : W - gap - m.len;
      return vert ? { x: cross, y: m.pos, w: m.len, h: m.len } : { x: m.pos, y: cross, w: m.len, h: m.len };
    }
    S.minimizeTarget = function (win, restoring) {
      if (S.settings.minimizeToApp) return lastRects['app:' + win.app] || null;
      return lastRects[win.id] || lastRects['app:' + win.app] || null;
    };
    S.dockIconRect = id => lastRects['app:' + id] || null;

    /* ---------- 名称气泡 ---------- */
    let tipFor = null;
    function positionTip() {
      if (!tipFor || !tipFor.el.isConnected) { tip.classList.remove('mx-show'); return; }
      const m = tipFor, r = rectOf(m), p = pos();
      tip.dataset.side = p;
      if (p === 'bottom') { tip.style.left = (r.x + r.w / 2 - tip.offsetWidth / 2) + 'px'; tip.style.top = (r.y - tip.offsetHeight - 11) + 'px'; }
      else if (p === 'left') { tip.style.left = (r.x + r.w + 11) + 'px'; tip.style.top = (r.y + r.h / 2 - tip.offsetHeight / 2) + 'px'; }
      else { tip.style.left = (r.x - tip.offsetWidth - 11) + 'px'; tip.style.top = (r.y + r.h / 2 - tip.offsetHeight / 2) + 'px'; }
    }
    function showTip(m) {
      if (tipFor === m) return;
      tipFor = m;
      if (!m || m.kind === 'sep' || NS.ui.menuOpen()) { tip.classList.remove('mx-show'); return; }
      tip.textContent = m.kind === 'app' ? appLabel(m.id) : m.label;
      tip.classList.add('mx-show');
      positionTip();
    }

    /* ---------- 指针 ---------- */
    function mainCoord(e) {
      const sr = S.el.stage.getBoundingClientRect(), s = ctx.screen.scale || 1;
      const x = (e.clientX - sr.left) / s, y = (e.clientY - sr.top) / s;
      const lens = model.map(baseLen), total = lens.reduce((a, b) => a + b, 0);
      const vert = vertical();
      const screenMain = vert ? S.screenH() - (S.fullscreenWin ? 0 : S.menubarH) : S.screenW();
      const offMain = vert ? (S.fullscreenWin ? 0 : S.menubarH) : 0;
      return (vert ? y : x) - (offMain + (screenMain - total) / 2);
    }
    dock.addEventListener('pointermove', e => {
      if (dragging) return;
      mouse = mainCoord(e);
      const it = e.target.closest('[data-k]');
      showTip(it ? model.find(m => m.k === it.dataset.k) : null);
      cancelAnimationFrame(raf); raf = requestAnimationFrame(() => layout(false));
    });
    dock.addEventListener('pointerleave', () => {
      mouse = null; showTip(null);
      cancelAnimationFrame(raf); raf = requestAnimationFrame(() => layout(false));
      scheduleHide();
    });
    dock.addEventListener('pointerenter', () => { clearTimeout(hideTimer); });

    dock.addEventListener('click', e => {
      const it = e.target.closest('[data-k]'); if (!it || dragging) return;
      const m = model.find(x => x.k === it.dataset.k); if (!m) return;
      if (m.kind === 'app') {
        if (m.id === 'finder') { const ws = S.appWindows('finder'); if (!ws.length) S.openWindow('finder', {}); else S.openApp('finder'); S.setActiveApp('finder'); }
        else S.openApp(m.id);
        if (m.id !== 'launchpad') noteRecent(m.id);
      } else if (m.kind === 'win') m.win.restore();
      else if (m.kind === 'trash') S.openWindow('finder', { path: S.trashDir });
      else if (m.kind === 'stack') openStack(m);
    });
    dock.addEventListener('contextmenu', e => {
      e.preventDefault();
      const it = e.target.closest('[data-k]');
      const m = it && model.find(x => x.k === it.dataset.k);
      showTip(null);
      if (!m || m.kind === 'sep') { S.menu(dockOptionsMenu(), (p => (p.y -= 6, p))(S.evPos(e))); return; }
      const anchor = m.el;
      const side = pos() === 'bottom' ? 'top' : 'right';
      const place = pos() === 'bottom' ? { anchor, side: 'top', align: 'center', gap: 8 } : { anchor, side: 'right' };
      if (pos() === 'right') { const r = rectOf(m); place.anchor = null; place.x = r.x - 240; place.y = r.y; }
      S.menu(itemMenu(m), place.anchor ? place : { x: place.x, y: place.y }, { minWidth: 200 });
    });

    function itemMenu(m) {
      if (m.kind === 'trash') return [{ label: '打开', action: () => S.openWindow('finder', { path: S.trashDir }) }, '-', { label: '清倒废纸篓', disabled: !trashFull(), action: () => S.emptyTrash && S.emptyTrash() }];
      if (m.kind === 'win') return [{ label: '恢复', action: () => m.win.restore() }, { label: '关闭', action: () => m.win.close() }];
      if (m.kind === 'stack') return [
        { label: '排序方式', sub: [{ label: '名称', checked: S.settings.stackSort === 'name', action: () => S.set('stackSort', 'name') }, { label: '添加日期', checked: S.settings.stackSort !== 'name', action: () => S.set('stackSort', 'date') }] },
        { label: '显示为', sub: [{ label: '叠放', checked: !S.settings.stackAsFolder, action: () => S.set('stackAsFolder', false) }, { label: '文件夹', checked: !!S.settings.stackAsFolder, action: () => S.set('stackAsFolder', true) }] },
        { label: '内容显示为', sub: ['扇状', '网格', '列表', '自动'].map((n, i) => ({ label: n, checked: (S.settings.stackView || '自动') === n, action: () => S.set('stackView', n) })) }, '-',
        { label: '打开"下载"', action: () => S.openWindow('finder', { path: m.path }) }
      ];
      const id = m.id, def = NS.apps[id], run = S.running.has(id) || id === 'finder';
      const wins = run ? S.appWindows(id) : [];
      const items = [];
      if (wins.length) { wins.forEach(w => items.push({ label: w.title || appLabel(id), checked: w.isActive, action: () => w.state === 'min' ? w.restore() : w.focus() })); items.push('-'); }
      if (id === 'finder') items.push({ label: '新建访达窗口', action: () => { S.openWindow('finder', {}); S.setActiveApp('finder'); } }, { label: '新建智能文件夹', disabled: true }, { label: '查找…', action: () => S.toggleSpotlight && S.toggleSpotlight() }, '-');
      if (def && def.dockMenu) items.push(...def.dockMenu(S), '-');
      const inDock = pinned().includes(id);
      items.push({ label: '选项', sub: [
        ...(id === 'finder' ? [] : [{ label: '在程序坞中保留', checked: inDock, action: () => togglePin(id) }]),
        { label: '登录时打开', checked: (S.settings.loginItems || []).includes(id), action: () => { const l = (S.settings.loginItems || []).slice(); const i = l.indexOf(id); if (i >= 0) l.splice(i, 1); else l.push(id); S.set('loginItems', l); } },
        { label: '在访达中显示', action: () => S.reveal(def ? (def.utility ? '/Applications/Utilities/' : '/Applications/') + def.bundle : '/Applications') },
        '-', { header: '指定到' }, { label: '所有桌面' }, { label: '此桌面', checked: true }, { label: '无' }
      ] });
      if (run && id !== 'launchpad') {
        items.push('-', { label: '显示所有窗口', disabled: !wins.length, action: () => S.missionControl && S.missionControl(id) });
        items.push({ label: S.running.get(id) && S.running.get(id).hidden ? '取消隐藏' : '隐藏', action: () => (S.running.get(id) && S.running.get(id).hidden) ? S.openApp(id) : S.hideApp(id) });
        if (id !== 'finder') items.push({ label: '退出', action: () => S.quitApp(id) });
      } else if (id !== 'launchpad') items.push('-', { label: '打开', action: () => S.openApp(id) });
      return items;
    }
    function dockOptionsMenu() {
      return [
        { label: autohide() ? '关闭隐藏' : '打开隐藏', key: '⌥⌘D', action: () => S.set('dockAutohide', !S.settings.dockAutohide) },
        { label: S.settings.dockMag ? '关闭放大' : '打开放大', action: () => S.set('dockMag', !S.settings.dockMag) },
        { label: '屏幕上的位置', sub: [['left', '左'], ['bottom', '底部'], ['right', '右']].map(([v, n]) => ({ label: n, checked: pos() === v, action: () => S.set('dockPos', v) })) },
        { label: '最小化效果', sub: [['genie', '神奇效果'], ['scale', '缩放效果']].map(([v, n]) => ({ label: n, checked: S.settings.minimizeEffect === v, action: () => S.set('minimizeEffect', v) })) },
        '-', { label: '程序坞设置…', action: () => S.openApp('settings', { pane: 'dock' }) }
      ];
    }
    function togglePin(id) {
      const l = pinned().slice(); const i = l.indexOf(id);
      if (i >= 0) l.splice(i, 1); else l.push(id);
      S.set('dock', l);
    }
    S.dockPin = togglePin;

    /* ---------- 弹跳 ---------- */
    S.bounceDock = function (id, attention) {
      const m = model.find(x => x.k === 'app:' + id);
      if (!m || S.settings.dockBounce === false) return;
      const ic = m.el.querySelector('.mx-dk-icon');
      ic.classList.remove('mx-bounce', 'mx-bounce-att'); void ic.offsetWidth;
      ic.classList.add(attention ? 'mx-bounce-att' : 'mx-bounce');
      setTimeout(() => ic.classList.remove('mx-bounce', 'mx-bounce-att'), attention ? 2400 : 1300);
    };
    function noteRecent(id) {
      if (NS.apps[id] && (NS.apps[id].noDock || NS.apps[id].system)) return;
      if (!NS.apps[id]) return;
      const i = recentApps.indexOf(id); if (i >= 0) recentApps.splice(i, 1);
      recentApps.unshift(id); if (recentApps.length > 10) recentApps.pop();
    }
    S.noteRecentApp = noteRecent;
    S.on('running', (id, on) => { if (on) noteRecent(id); });

    /* ---------- 下载叠放 ---------- */
    function openStack(m) {
      let files = [];
      try { files = S.fs.list(m.path); } catch (e) {}
      files.sort((a, b) => S.settings.stackSort === 'name' ? a.name.localeCompare(b.name, 'zh-CN') : b.mtime - a.mtime);
      const r = rectOf(m);
      const mode = S.settings.stackView === '扇状' || (S.settings.stackView !== '网格' && S.settings.stackView !== '列表' && files.length <= 8 && pos() === 'bottom') ? 'fan' : (S.settings.stackView === '列表' ? 'list' : 'grid');
      const pop = h('<div class="mx-stackpop mx-stack-' + mode + '"></div>');
      if (mode === 'fan') {
        pop.innerHTML = files.slice(0, 10).map((f, i) => '<div class="mx-fan-item" data-p="' + esc(f.path) + '" style="--i:' + i + '"><span class="mx-fan-name">' + esc(f.name) + '</span>' + S.icon(NS.fileIcon(f, f.path), 48) + '</div>').join('') +
          '<div class="mx-fan-item mx-fan-open" data-open="1" style="--i:' + Math.min(files.length, 10) + '"><span class="mx-fan-name">在访达中打开</span><span class="mx-fan-arrow">' + NS.symSvg('nav-fwd', 14) + '</span></div>';
      } else {
        pop.innerHTML = '<div class="mx-stack-title">下载</div><div class="mx-stack-body">' + (files.length ? files.map(f => '<div class="mx-stack-item" data-p="' + esc(f.path) + '">' + S.icon(NS.fileIcon(f, f.path), mode === 'list' ? 24 : 56) + '<span>' + esc(f.name) + '</span></div>').join('') : '<div class="mx-dim" style="padding:20px">无项目</div>') +
          '</div><div class="mx-stack-foot" data-open="1">在访达中打开</div>';
      }
      S.el.pop.appendChild(pop);
      if (mode === 'fan') { pop.style.left = (r.x + r.w / 2) + 'px'; pop.style.top = (r.y - 8) + 'px'; }
      else {
        const pw = pop.offsetWidth, ph = pop.offsetHeight;
        if (pos() === 'bottom') { pop.style.left = clamp(r.x + r.w / 2 - pw / 2, 6, S.screenW() - pw - 6) + 'px'; pop.style.top = (r.y - ph - 14) + 'px'; }
        else { pop.style.left = (pos() === 'left' ? r.x + r.w + 14 : r.x - pw - 14) + 'px'; pop.style.top = clamp(r.y + r.h / 2 - ph / 2, 30, S.screenH() - ph - 6) + 'px'; }
      }
      requestAnimationFrame(() => pop.classList.add('mx-in'));
      const close = () => { document.removeEventListener('pointerdown', out, true); pop.classList.remove('mx-in'); setTimeout(() => pop.remove(), 220); };
      const out = e => { if (!pop.contains(e.target)) close(); };
      setTimeout(() => document.addEventListener('pointerdown', out, true), 0);
      pop.addEventListener('click', e => {
        const it = e.target.closest('[data-p],[data-open]'); if (!it) return;
        close();
        if (it.dataset.open) S.openWindow('finder', { path: m.path }); else S.openFile(it.dataset.p);
      });
    }

    /* ---------- 分隔线拖动改大小 + 拖动排序/移除 ---------- */
    OSSim.u.drag(dock, {
      threshold: 6, prevent: false,
      filter: e => e.button === 0 && !!e.target.closest('[data-k]'),
      start: (e) => {
        const it = e.target.closest('[data-k]');
        const m = model.find(x => x.k === it.dataset.k);
        if (!m) return false;
        if (m.kind === 'sep') { dragging = { sep: true, size0: size(), sx: e.clientX, sy: e.clientY }; return; }
        if (m.kind !== 'app') return false;
        dragging = { m, ghost: h('<div class="mx-dk-ghost">' + NS.iconSvg(appIcon(m.id), { size: 128 }) + '</div>') };
        S.el.pop.appendChild(dragging.ghost);
        m.el.classList.add('mx-dk-dragging');
        showTip(null);
      },
      move: (e, p) => {
        if (!dragging) return;
        if (dragging.sep) {
          const d = vertical() ? (pos() === 'left' ? e.clientX - dragging.sx : dragging.sx - e.clientX) : dragging.sy - e.clientY;
          const ns = clamp(Math.round(dragging.size0 + d / (ctx.screen.scale || 1)), 24, 110);
          if (ns !== S.settings.dockSize) { S.settings.dockSize = ns; layout(true); }
          return;
        }
        const sr = S.el.stage.getBoundingClientRect(), s = ctx.screen.scale || 1;
        const x = (e.clientX - sr.left) / s, y = (e.clientY - sr.top) / s, b = size();
        Object.assign(dragging.ghost.style, { left: (x - b / 2) + 'px', top: (y - b / 2) + 'px', width: b + 'px', height: b + 'px' });
        const far = pos() === 'bottom' ? y < S.screenH() - b - 90 : pos() === 'left' ? x > b + 90 : x < S.screenW() - b - 90;
        dragging.ghost.classList.toggle('mx-remove', far && dragging.m.id !== 'finder');
        dragging.far = far;
        if (!far) {
          const mc = mainCoord(e);
          const apps = model.filter(m => m.kind === 'app' && m.pinned);
          let idx = apps.findIndex(m => mc < m.base + size() / 2);
          if (idx < 0) idx = apps.length;
          dragging.idx = idx;
        }
      },
      end: () => {
        const d = dragging; setTimeout(() => { dragging = false; }, 0);
        if (!d) return;
        if (d.sep) { S.set('dockSize', S.settings.dockSize); return; }
        d.ghost.remove(); d.m.el.classList.remove('mx-dk-dragging');
        const l = pinned().slice(), id = d.m.id, cur = l.indexOf(id);
        if (d.far && id !== 'finder') {
          if (cur >= 0) { l.splice(cur, 1); S.set('dock', l); poof(d.ghost.style.left, d.ghost.style.top); }
          return;
        }
        if (d.idx != null) {
          if (cur >= 0) l.splice(cur, 1);
          let at = d.idx; if (cur >= 0 && cur < at) at--;
          l.splice(clamp(at, 0, l.length), 0, id);
          S.set('dock', l);
        }
      }
    });
    function poof(x, y) {
      const p = h('<div class="mx-poof" style="left:' + x + ';top:' + y + '"></div>');
      S.el.pop.appendChild(p); setTimeout(() => p.remove(), 500);
    }

    /* ---------- 自动隐藏 ---------- */
    function applyPos() {
      layer.dataset.pos = pos();
      layer.style.setProperty('--mx-dock-size', size() + 'px');
      layer.classList.toggle('mx-autohide', autohide());
      if (!autohide()) revealed = false;
      layer.classList.toggle('mx-revealed', revealed);
    }
    function scheduleHide() {
      if (!autohide()) return;
      clearTimeout(hideTimer);
      hideTimer = setTimeout(() => { if (!NS.ui.menuOpen() && !dock.matches(':hover')) { revealed = false; applyPos(); } }, 350);
    }
    hot.addEventListener('pointerenter', () => { if (autohide()) { clearTimeout(hideTimer); revealed = true; applyPos(); } });

    /* ---------- 事件 ---------- */
    const rerender = () => { applyPos(); render(); S.wm.relayout(); };
    ['dock', 'dockPos', 'dockRecents', 'dockIndicators', 'minimizeToApp', 'stackAsFolder'].forEach(k => S.on('setting:' + k, rerender));
    ['dockSize', 'dockMag', 'dockMagSize', 'dockAutohide'].forEach(k => S.on('setting:' + k, () => { applyPos(); layout(true); S.wm.relayout(); }));
    S.dockPreview = () => { applyPos(); layout(true); };   // 设置里拖大小滑块时的轻量预览（不重排窗口、不写存储）
    S.on('running', () => render());
    S.on('windows', () => render());
    S.on('fullscreen', () => { applyPos(); layout(true); });
    S.on('resize', () => layout(true));
    S.fs.on('change', ev => {
      if (/^\/Users\/user\/(\.Trash|Downloads)/.test(ev.path || '') || /^\/Users\/user\/(\.Trash|Downloads)/.test(ev.path2 || '')) {
        model.forEach(m => {
          if (m.kind === 'trash') m.el.querySelector('.mx-dk-icon').innerHTML = NS.iconSvg(trashFull() ? 'trash-full' : 'trash', { size: 128 });
          if (m.kind === 'stack') m.el.querySelector('.mx-dk-icon').innerHTML = stackIcon(m.path);
        });
      }
    });
    S.on('active', updateDots);
    // 日历/时钟图标每分钟刷新
    ctx.interval(() => model.forEach(m => { if (m.kind === 'app' && (m.id === 'calendar' || m.id === 'clock')) m.el.querySelector('.mx-dk-icon').innerHTML = NS.iconSvg(appIcon(m.id), { size: 128, date: new Date() }); }), 60000);
    applyPos();
    render();
  };
})();
