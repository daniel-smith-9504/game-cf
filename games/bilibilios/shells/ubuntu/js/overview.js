/* OSSim · Ubuntu —— 活动概览（窗口平铺、工作区卡片与缩略图、搜索）与应用网格（分页、文件夹） */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.ubuntu = OSSim.ns.ubuntu || {};
  const { h, q, qa, esc, clamp } = OSSim.u;
  const ui = NS.ui;

  NS.Overview = function (S) {
    const O = { isOpen: false, mode: null };
    const ov = S.el.ov, chrome = S.el.ovChrome;
    ov.innerHTML = '<div class="ub-ov-bg"></div><div class="ub-ov-cards"></div>';
    chrome.innerHTML =
      '<div class="ub-ov-search"><span class="ic">' + ui.ic('system-search') + '</span><input type="text" placeholder="输入以搜索" spellcheck="false"><button class="clr">' + ui.ic('edit-clear') + '</button></div>' +
      '<div class="ub-ov-thumbs"></div>' +
      '<div class="ub-ov-hits"></div>' +
      '<div class="ub-ov-grid"><div class="ub-grid-pages"></div><div class="ub-grid-dots"></div><button class="ub-grid-arrow prev">' + ui.ic('go-previous') + '</button><button class="ub-grid-arrow next">' + ui.ic('go-next') + '</button></div>' +
      '<div class="ub-ov-results"></div>';
    const cardsEl = q('.ub-ov-cards', ov), thumbsEl = q('.ub-ov-thumbs', chrome), hitsEl = q('.ub-ov-hits', chrome);
    const gridEl = q('.ub-ov-grid', chrome), pagesEl = q('.ub-grid-pages', chrome), dotsEl = q('.ub-grid-dots', chrome), resEl = q('.ub-ov-results', chrome);
    const search = q('.ub-ov-search input', chrome);
    let G = null;      // 当前几何
    let page = 0, pageCount = 1;
    let query = '';

    /* ---------------- 几何 ---------------- */
    function geom(mode) {
      const W = S.ctx.screen.w, H = S.ctx.screen.h, P = S.PANEL_H, D = S.dockThick();
      const pos = S.set.dockPos;
      const L = pos === 'left' ? D : 0, R = pos === 'right' ? D : 0, B = pos === 'bottom' ? D : 0;
      const area = { x: L, y: P, w: W - L - R, h: H - P - B };
      const sw = 330, sh = 36;
      const searchR = { x: area.x + (area.w - sw) / 2, y: P + 16, w: sw, h: sh };
      const th = Math.round(clamp(area.h * .1, 54, 110)), tw = Math.round(th * W / H);
      const thumbsY = searchR.y + sh + 16;
      let card;
      if (mode === 'apps') {
        const ch = Math.round(clamp(area.h * .14, 70, 150)), cw = ch * W / H;
        card = { x: area.x + (area.w - cw) / 2, y: searchR.y + sh + 16, w: cw, h: ch };
      } else {
        const top = thumbsY + th + 22, bottom = area.y + area.h - 30;
        let chh = bottom - top, cww = chh * W / H;
        const maxW = area.w - 150;
        if (cww > maxW) { cww = maxW; chh = cww * H / W; }
        card = { x: area.x + (area.w - cww) / 2, y: top + (bottom - top - chh) / 2, w: cww, h: chh };
      }
      return { W, H, area, search: searchR, thumbs: { y: thumbsY, w: tw, h: th }, card, s: card.w / W };
    }

    /* 窗口平铺布局（行式，求最大统一缩放） */
    function spread(wins, box) {
      if (!wins.length) return [];
      const pad = Math.max(16, box.w * .035), gap = Math.max(16, box.w * .03);
      const aw = box.w - pad * 2, ah = box.h - pad * 2 - 18;
      const sorted = wins.slice().sort((a, b) => (a.rect.y + a.rect.h / 2) - (b.rect.y + b.rect.h / 2) || (a.rect.x - b.rect.x));
      let best = null;
      for (let rows = 1; rows <= sorted.length; rows++) {
        const per = Math.ceil(sorted.length / rows);
        const rs = [];
        for (let i = 0; i < sorted.length; i += per) rs.push(sorted.slice(i, i + per).sort((a, b) => a.rect.x - b.rect.x));
        let k = Infinity;
        rs.forEach(r => { const sw = r.reduce((t, w) => t + w.rect.w, 0); k = Math.min(k, (aw - gap * (r.length - 1)) / sw); });
        const sh = rs.reduce((t, r) => t + Math.max(...r.map(w => w.rect.h)), 0);
        k = Math.min(k, (ah - gap * (rs.length - 1)) / sh, 1);
        if (!best || k > best.k + .001) best = { k, rs };
      }
      const k = best.k, out = [];
      const rowHs = best.rs.map(r => Math.max(...r.map(w => w.rect.h)) * k);
      const totalH = rowHs.reduce((a, b) => a + b, 0) + gap * (best.rs.length - 1);
      let y = box.y + pad + (ah - totalH) / 2;
      best.rs.forEach((r, ri) => {
        const rw = r.reduce((t, w) => t + w.rect.w * k, 0) + gap * (r.length - 1);
        let x = box.x + pad + (aw - rw) / 2;
        r.forEach(w => {
          const ww = w.rect.w * k, wh = w.rect.h * k;
          out.push({ win: w, x, y: y + (rowHs[ri] - wh) / 2, w: ww, h: wh, k });
          x += ww + gap;
        });
        y += rowHs[ri] + gap;
      });
      return out;
    }

    function wsWins(i) { return S.wm.list().filter(w => (w.data.sticky ? i === S.ws.active : (w.data.ws || 0) === i)); }
    function miniWins(i, scale) {
      return wsWins(i).filter(w => w.state !== 'min').sort((a, b) => (+a.el.style.zIndex) - (+b.el.style.zIndex)).map(w => {
        const r = w.rect, app = NS.appDef(w.app) || {};
        return '<div class="ub-mini-win" style="left:' + (r.x * scale) + 'px;top:' + (r.y * scale) + 'px;width:' + (r.w * scale) + 'px;height:' + (r.h * scale) + 'px">' + (r.w * scale > 40 ? ui.appImg(app.icon) : '') + '</div>';
      }).join('');
    }

    /* ---------------- 绘制 ---------------- */
    function paintCards(animFrom) {
      const g = G, wp = "url('" + S.wallpaperUrl() + "')";
      let html = '';
      for (let i = 0; i < S.ws.n; i++) {
        const off = i - S.ws.active;
        if (O.mode === 'apps' && off !== 0) continue;
        const gapX = g.card.w + Math.max(24, g.area.w * .03);
        const r = { x: g.card.x + off * gapX, y: g.card.y, w: g.card.w, h: g.card.h };
        html += '<div class="ub-ws-card' + (off === 0 ? ' cur' : '') + '" data-ws="' + i + '" style="left:' + r.x + 'px;top:' + r.y + 'px;width:' + r.w + 'px;height:' + r.h + 'px;background-image:' + wp + '">' +
          (off !== 0 ? miniWins(i, g.s) : '') + '</div>';
      }
      cardsEl.innerHTML = html;
      if (animFrom) {
        const cur = q('.ub-ws-card.cur', cardsEl);
        if (cur) {
          const t = { left: cur.style.left, top: cur.style.top, width: cur.style.width, height: cur.style.height };
          Object.assign(cur.style, { left: '0px', top: '0px', width: g.W + 'px', height: g.H + 'px', borderRadius: '0px' });
          cur.classList.add('noanim'); void cur.offsetWidth; cur.classList.remove('noanim');
          requestAnimationFrame(() => { Object.assign(cur.style, t); cur.style.borderRadius = ''; });
        }
      }
    }
    function paintThumbs() {
      const g = G;
      if (O.mode === 'apps' || S.ws.n < 2 && !S.set.dynamicWs) { thumbsEl.innerHTML = ''; return; }
      const sc = g.thumbs.w / g.W, wp = "url('" + S.wallpaperUrl() + "')";
      let html = '';
      for (let i = 0; i < S.ws.n; i++) html += '<div class="ub-thumb' + (i === S.ws.active ? ' cur' : '') + '" data-ws="' + i + '" style="width:' + g.thumbs.w + 'px;height:' + g.thumbs.h + 'px;background-image:' + wp + '">' + miniWins(i, sc) + '</div>';
      thumbsEl.innerHTML = html;
      Object.assign(thumbsEl.style, { top: g.thumbs.y + 'px', left: g.area.x + 'px', width: g.area.w + 'px' });
    }
    function placeWindows() {
      const g = G;
      const all = S.wm.list();
      const cur = wsWins(S.ws.active);
      all.forEach(w => { if (!cur.includes(w)) { w.el.classList.remove('ub-ov-win'); w.el.style.transform = ''; } });
      const box = g.card;
      const slots = spread(cur, box);
      let hits = '';
      slots.forEach(sl => {
        const w = sl.win, r = w.rect;
        w.el.classList.add('ub-ov-win');
        if (w.state === 'min') w.el.classList.add('ub-ov-showmin');
        w.el.style.transformOrigin = '0 0';
        w.el.style.transform = 'translate(' + (sl.x - r.x) + 'px,' + (sl.y - r.y) + 'px) scale(' + sl.k + ')';
        const app = NS.appDef(w.app) || {};
        hits += '<div class="ub-ov-hit" data-wid="' + w.id + '" style="left:' + sl.x + 'px;top:' + sl.y + 'px;width:' + sl.w + 'px;height:' + sl.h + 'px">' +
          '<div class="ub-ov-border"></div>' +
          '<div class="ub-ov-icon">' + ui.appImg(app.icon) + '</div>' +
          '<div class="ub-ov-title"><span>' + esc(w.title) + '</span></div>' +
          '<button class="ub-ov-close">' + ui.ic('window-close') + '</button></div>';
      });
      hitsEl.innerHTML = hits;
    }
    function clearWindows() {
      S.wm.list().forEach(w => { w.el.style.transform = ''; });
      setTimeout(() => S.wm && S.wm.list().forEach(w => { if (!O.isOpen) { w.el.classList.remove('ub-ov-win', 'ub-ov-showmin'); w.el.style.transformOrigin = ''; } }), 260);
      hitsEl.innerHTML = '';
    }
    function layout(anim) {
      G = geom(O.mode);
      Object.assign(q('.ub-ov-search', chrome).style, { left: G.search.x + 'px', top: G.search.y + 'px', width: G.search.w + 'px', height: G.search.h + 'px' });
      paintCards(anim);
      paintThumbs();
      if (query) { placeNone(); return; }
      placeWindows();
      if (O.mode === 'apps') paintGrid();
    }
    function placeNone() {
      S.wm.list().forEach(w => { w.el.classList.add('ub-ov-win'); });
      hitsEl.innerHTML = '';
    }

    /* ---------------- 打开 / 关闭 ---------------- */
    O.open = function (mode) {
      mode = mode || 'windows';
      if (!S.el.session || S.locked) return;
      ui.closeMenus();
      if (O.isOpen) { O.setMode(mode); return; }
      O.isOpen = true; O.mode = mode;
      S.root.classList.add('ub-ov-open');
      S.root.classList.toggle('ub-ov-apps', mode === 'apps');
      query = ''; search.value = ''; chrome.classList.remove('searching');
      page = 0;
      layout(true);
      if (mode === 'apps') gridEnter();
      requestAnimationFrame(() => S.root.classList.add('ub-ov-shown'));
      setTimeout(() => { if (O.isOpen) search.focus({ preventScroll: true }); }, 50);
      S.emit('overview', true);
      NS.renderDock(S);
    };
    O.close = function (instant) {
      if (!O.isOpen) return;
      O.isOpen = false;
      const cur = q('.ub-ws-card.cur', cardsEl);
      if (cur && G && !instant) Object.assign(cur.style, { left: '0px', top: '0px', width: G.W + 'px', height: G.H + 'px', borderRadius: '0px' });
      S.root.classList.remove('ub-ov-shown');
      clearWindows();
      closeFolder();
      search.blur();
      const done = () => { if (O.isOpen) return; S.root.classList.remove('ub-ov-open', 'ub-ov-apps'); O.mode = null; cardsEl.innerHTML = ''; thumbsEl.innerHTML = ''; resEl.innerHTML = ''; NS.renderDock(S); };
      if (instant) done(); else setTimeout(done, 260);
      S.emit('overview', false);
      const top = S.wm && S.wm.active();
      if (top && top.term) setTimeout(() => top.term.focus(), 280);
    };
    O.toggle = function (mode) {
      if (O.isOpen && (O.mode === mode || !mode)) { if (mode === 'apps' || O.mode === 'windows') { O.close(); return; } }
      if (O.isOpen && mode === 'windows' && O.mode === 'apps') { O.close(); return; }
      O.open(mode);
    };
    O.setMode = function (mode) {
      if (O.mode === mode) return;
      O.mode = mode;
      S.root.classList.toggle('ub-ov-apps', mode === 'apps');
      if (mode === 'apps') { page = 0; gridEnter(); }
      layout(false);
      NS.renderDock(S);
    };
    O.relayout = () => { if (O.isOpen) layout(false); };
    S.son('resize', O.relayout);
    S.son('ws', () => { if (O.isOpen) layout(false); });
    S.son('windows', () => { if (O.isOpen && !dragging) layout(false); });
    S.son('wallpaper', () => { if (O.isOpen) layout(false); });
    S.son('storeapps', () => { if (O.isOpen) layout(false); });

    /* ---------------- 交互：窗口 ---------------- */
    let dragging = false;
    hitsEl.addEventListener('pointerdown', e => {
      const hit = e.target.closest('.ub-ov-hit');
      if (!hit || e.button !== 0) return;
      if (e.target.closest('.ub-ov-close')) return;
      const win = S.wm.byId(hit.getAttribute('data-wid'));
      const sx = e.clientX, sy = e.clientY, scl = OSSim.screen.scale;
      const r0 = { l: parseFloat(hit.style.left), t: parseFloat(hit.style.top) };
      const base = win.el.style.transform;
      let moved = false;
      const mv = ev => {
        const dx = (ev.clientX - sx) / scl, dy = (ev.clientY - sy) / scl;
        if (!moved && Math.hypot(dx, dy) < 6) return;
        moved = true; dragging = true;
        hit.classList.add('drag');
        hit.style.left = (r0.l + dx) + 'px'; hit.style.top = (r0.t + dy) + 'px';
        win.el.style.setProperty('transition', 'none', 'important');   // 概览里窗口带 !important 过渡，拖动时要用 important 覆盖才跟手
        win.el.style.transform = 'translate(' + dx + 'px,' + dy + 'px) ' + base;
        qa('.ub-thumb', thumbsEl).forEach(t => { const r = t.getBoundingClientRect(); t.classList.toggle('drop', ev.clientX >= r.left && ev.clientX <= r.right && ev.clientY >= r.top && ev.clientY <= r.bottom); });
      };
      const up = ev => {
        window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up);
        win.el.style.transition = '';
        if (!moved) {
          if ((win.data.ws || 0) !== S.ws.active && !win.data.sticky) S.switchWs(win.data.ws, { instant: true });
          O.close();
          if (win.state === 'min') win.restore(); else win.focus();
          return;
        }
        dragging = false;
        const t = q('.ub-thumb.drop', thumbsEl);
        if (t) { NS.moveWinWs(S, win, +t.getAttribute('data-ws')); }
        layout(false);
      };
      window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
    });
    hitsEl.addEventListener('click', e => {
      const b = e.target.closest('.ub-ov-close');
      if (!b) return;
      e.stopPropagation();
      const win = S.wm.byId(b.closest('.ub-ov-hit').getAttribute('data-wid'));
      win && win.close();
    });
    hitsEl.addEventListener('auxclick', e => { if (e.button === 1) { const hit = e.target.closest('.ub-ov-hit'); const w = hit && S.wm.byId(hit.getAttribute('data-wid')); w && w.close(); } });
    thumbsEl.addEventListener('click', e => { const t = e.target.closest('.ub-thumb'); if (t) S.switchWs(+t.getAttribute('data-ws'), { instant: true }); });
    // 点击空白处关闭；点击旁边工作区切换
    chrome.addEventListener('click', e => {
      if (e.target !== chrome && e.target !== hitsEl) return;
      const card = cardAt(e);
      if (card != null && card !== S.ws.active) { S.switchWs(card, { instant: true }); return; }
      if (O.mode === 'apps') { O.close(); return; }
      if (!query) O.close();
    });
    function cardAt(e) {
      const els = qa('.ub-ws-card', cardsEl);
      for (const c of els) { const r = c.getBoundingClientRect(); if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) return +c.getAttribute('data-ws'); }
      return null;
    }
    chrome.addEventListener('wheel', e => {
      if (!O.isOpen) return;
      if (O.mode === 'apps') { e.preventDefault(); wheelPage(e); return; }
      if (e.target.closest('.ub-ov-results')) return;
      e.preventDefault();
      const now = Date.now();
      if (now - (O._wt || 0) < 350) return; O._wt = now;
      S.switchWs(S.ws.active + ((e.deltaY || e.deltaX) > 0 ? 1 : -1), { instant: true });
    }, { passive: false });

    /* ---------------- 搜索 ---------------- */
    const SETTINGS_PAGES = [['wifi', 'Wi-Fi', 'network-wireless-signal-excellent'], ['network', '网络', 'network-wired'], ['bluetooth', '蓝牙', 'bluetooth-active'], ['displays', '显示器', 'video-display'], ['sound', '声音', 'audio-speakers'], ['power', '电源', 'ac-adapter'],
      ['appearance', '外观', 'preferences-desktop-appearance'], ['ubuntu-desktop', 'Ubuntu 桌面', 'preferences-ubuntu-panel'], ['notifications', '通知', 'preferences-system-notifications'], ['mouse', '鼠标和触摸板', 'input-mouse'], ['keyboard', '键盘', 'input-keyboard'], ['privacy', '隐私和安全', 'preferences-system-privacy'], ['system', '系统', 'emblem-system'], ['about', '关于', 'help-about']];
    function allApps() {
      return NS.allApps();
    }
    O.allApps = allApps;
    function match(s, qs) { return String(s || '').toLowerCase().indexOf(qs) >= 0; }
    function doSearch() {
      query = search.value.trim();
      chrome.classList.toggle('searching', !!query);
      q('.ub-ov-search', chrome).classList.toggle('has-text', !!search.value);
      if (!query) { resEl.innerHTML = ''; layout(false); return; }
      const qs = query.toLowerCase();
      placeNone();
      const apps = allApps().filter(a => match(a.name, qs) || match(a.id, qs) || (a.keywords || []).some(k => match(k, qs)) || match(a.desc, qs));
      const sets = SETTINGS_PAGES.filter(p => match(p[1], qs) || match(p[0], qs));
      const files = [];
      try {
        S.fs.walk(NS.HOME, st => { if (st.hidden) return false; if (st.path !== NS.HOME && match(st.name, qs) && files.length < 6) files.push(st); });
      } catch (e) {}
      let html = '';
      if (apps.length) html += '<div class="ub-res-apps">' + apps.slice(0, 8).map((a, i) => '<button class="ub-res-app' + (i === 0 ? ' sel' : '') + '" data-app="' + esc(a.id) + '">' + ui.appImg(a.icon) + '<span>' + esc(a.name) + '</span></button>').join('') + '</div>';
      if (sets.length) html += '<div class="ub-res-prov"><div class="ub-res-src">' + ui.appImg('settings') + '<span>设置</span></div><div class="ub-res-list">' + sets.slice(0, 5).map(p => '<button class="ub-res-item" data-set="' + p[0] + '">' + ui.ic(p[2]) + '<span class="t">' + esc(p[1]) + '</span></button>').join('') + '</div></div>';
      if (files.length) html += '<div class="ub-res-prov"><div class="ub-res-src">' + ui.appImg('files') + '<span>文件</span></div><div class="ub-res-list">' + files.map(f => '<button class="ub-res-item" data-path="' + esc(f.path) + '"><img src="' + ui.fileIconUrl(f, { home: NS.HOME }) + '"><span class="t">' + esc(f.name) + '</span><span class="s">' + esc(f.path.replace(NS.HOME, '~')) + '</span></button>').join('') + '</div></div>';
      if (/^[\d+\-*/().\s]+$/.test(query) && /\d/.test(query) && /[+\-*/]/.test(query)) {
        let v = null; try { v = Function('"use strict";return (' + query + ')')(); } catch (e) {}
        if (typeof v === 'number' && isFinite(v)) html = '<div class="ub-res-prov"><div class="ub-res-src">' + ui.appImg('calculator') + '<span>计算器</span></div><div class="ub-res-list"><button class="ub-res-item" data-app="calculator"><span class="t big">= ' + (+v.toPrecision(12)) + '</span><span class="s">' + esc(query) + '</span></button></div></div>' + html;
      }
      if (!html) html = '<div class="ub-res-none">没有结果。</div>';
      resEl.innerHTML = html;
      resEl.style.top = (G.search.y + G.search.h + 28) + 'px';
      resEl.style.left = G.area.x + 'px'; resEl.style.width = G.area.w + 'px';
    }
    search.addEventListener('input', doSearch);
    q('.clr', chrome).addEventListener('click', () => { search.value = ''; doSearch(); search.focus(); });
    resEl.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.hasAttribute('data-app')) S.launch(b.getAttribute('data-app'));
      else if (b.hasAttribute('data-set')) S.launch('settings', { page: b.getAttribute('data-set') });
      else if (b.hasAttribute('data-path')) { O.close(); S.openFile(b.getAttribute('data-path')); }
    });
    O.key = function (e, inField) {
      if (e.key === 'Escape') {
        e.preventDefault();
        if (folderEl) { closeFolder(); return; }
        if (search.value) { search.value = ''; doSearch(); return; }
        if (O.mode === 'apps') { O.setMode('windows'); return; }
        O.close(); return;
      }
      if (e.key === 'Enter' && query) { const f = q('.ub-res-app, .ub-res-item', resEl); if (f) { e.preventDefault(); f.click(); } return; }
      if (O.mode === 'apps' && !query && (e.key === 'PageDown' || e.key === 'PageUp')) { e.preventDefault(); goPage(page + (e.key === 'PageDown' ? 1 : -1)); return; }
      if (!inField && e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) search.focus();
    };

    /* ---------------- 应用网格 ---------------- */
    let gridItems = [];
    function buildGridItems() {
      const ids = [];
      const inFolder = new Set();
      Object.keys(NS.FOLDERS).forEach(k => NS.folderApps(S, k).forEach(a => inFolder.add(a)));
      NS.GRID.forEach(id => { if (id[0] === '@' || (NS.apps[id] && !NS.apps[id].hidden)) ids.push(id); });
      Object.keys(NS.apps).forEach(id => { if (!NS.apps[id].hidden && !ids.includes(id) && !inFolder.has(id)) ids.push(id); });
      NS.storeInstalled().forEach(id => { if (!ids.includes(id) && !inFolder.has(id)) ids.push(id); });
      gridItems = ids;
    }
    function cellHtml(id) {
      if (id[0] === '@') {
        const f = NS.FOLDERS[id.slice(1)];
        return '<button class="ub-grid-cell folder" data-folder="' + id.slice(1) + '"><span class="ub-folder-ic">' + NS.folderApps(S, id.slice(1)).slice(0, 4).map(a => { const x = NS.appDef(a); return x ? ui.appImg(x.icon) : ''; }).join('') + '</span><span class="lbl">' + esc(f.name) + '</span></button>';
      }
      const a = NS.appDef(id);
      if (!a) return '';
      const running = S.wm.list().some(w => w.app === id);
      return '<button class="ub-grid-cell' + (running ? ' running' : '') + '" data-app="' + esc(id) + '">' + ui.appImg(a.icon) + '<span class="lbl">' + esc(a.name) + '</span><i class="dot"></i></button>';
    }
    let GD = null;
    function paintGrid() {
      buildGridItems();
      const g = G;
      const top = g.card.y + g.card.h + 28, bottom = g.area.y + g.area.h - 46;
      const gw = Math.min(g.area.w - 140, 1240), gh = bottom - top;
      const cell = 136;
      const cols = clamp(Math.floor(gw / (cell + 8)), 3, 8), rows = clamp(Math.floor(gh / (cell + 6)), 2, 4);
      const per = cols * rows;
      pageCount = Math.max(1, Math.ceil(gridItems.length / per));
      page = clamp(page, 0, pageCount - 1);
      GD = { cols, rows, per, top, gh, gw };
      Object.assign(gridEl.style, { top: top + 'px', left: g.area.x + 'px', width: g.area.w + 'px', height: (bottom - top + 40) + 'px' });
      let html = '';
      for (let p = 0; p < pageCount; p++) {
        html += '<div class="ub-grid-page" style="width:' + g.area.w + 'px;grid-template-columns:repeat(' + cols + ',' + cell + 'px);grid-template-rows:repeat(' + rows + ',' + cell + 'px);height:' + gh + 'px">' +
          gridItems.slice(p * per, p * per + per).map(cellHtml).join('') + '</div>';
      }
      pagesEl.innerHTML = html;
      pagesEl.style.transform = 'translateX(' + (-page * g.area.w) + 'px)';
      dotsEl.innerHTML = pageCount > 1 ? Array.from({ length: pageCount }, (_, i) => '<button class="' + (i === page ? 'on' : '') + '" data-p="' + i + '"><i></i></button>').join('') : '';
      dotsEl.style.top = gh + 8 + 'px';
      q('.prev', gridEl).classList.toggle('show', page > 0);
      q('.next', gridEl).classList.toggle('show', page < pageCount - 1);
    }
    function gridEnter() {
      gridEl.classList.remove('enter'); void gridEl.offsetWidth; gridEl.classList.add('enter');
    }
    function goPage(p) {
      p = clamp(p, 0, pageCount - 1);
      if (p === page) return;
      page = p;
      pagesEl.style.transform = 'translateX(' + (-page * G.area.w) + 'px)';
      qa('button', dotsEl).forEach((b, i) => b.classList.toggle('on', i === page));
      q('.prev', gridEl).classList.toggle('show', page > 0);
      q('.next', gridEl).classList.toggle('show', page < pageCount - 1);
    }
    let wheelT = 0;
    function wheelPage(e) {
      const now = Date.now();
      if (now - wheelT < 400) return;
      const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (Math.abs(d) < 4) return;
      wheelT = now;
      goPage(page + (d > 0 ? 1 : -1));
    }
    dotsEl.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { e.stopPropagation(); goPage(+b.getAttribute('data-p')); } });
    q('.prev', gridEl).addEventListener('click', e => { e.stopPropagation(); goPage(page - 1); });
    q('.next', gridEl).addEventListener('click', e => { e.stopPropagation(); goPage(page + 1); });
    // 拖动翻页
    let gdrag = null;
    pagesEl.addEventListener('pointerdown', e => { if (e.button !== 0) return; gdrag = { x: e.clientX, moved: false }; });
    S.slisten(window, 'pointermove', e => {
      if (!gdrag) return;
      const dx = (e.clientX - gdrag.x) / OSSim.screen.scale;
      if (Math.abs(dx) > 8) gdrag.moved = true;
      if (gdrag.moved) { pagesEl.classList.add('dragging'); pagesEl.style.transform = 'translateX(' + (-page * G.area.w + dx) + 'px)'; }
    });
    S.slisten(window, 'pointerup', e => {
      if (!gdrag) return;
      const g0 = gdrag; gdrag = null;
      pagesEl.classList.remove('dragging');
      if (!g0.moved) return;
      O._suppressClick = true; setTimeout(() => { O._suppressClick = false; }, 50);
      const dx = (e.clientX - g0.x) / OSSim.screen.scale;
      if (Math.abs(dx) > 80) goPage(page + (dx < 0 ? 1 : -1));
      else pagesEl.style.transform = 'translateX(' + (-page * G.area.w) + 'px)';
    });
    gridEl.addEventListener('click', e => {
      if (O._suppressClick) return;
      const c = e.target.closest('.ub-grid-cell');
      if (!c) { if (e.target === gridEl || e.target.classList.contains('ub-grid-page')) O.close(); return; }
      e.stopPropagation();
      if (c.hasAttribute('data-folder')) { openFolder(c.getAttribute('data-folder'), c); return; }
      S.launch(c.getAttribute('data-app'));
    });
    gridEl.addEventListener('contextmenu', e => {
      const c = e.target.closest('.ub-grid-cell[data-app]');
      if (!c) return;
      e.preventDefault();
      appMenu(c.getAttribute('data-app'), c);
    });
    function appMenu(id, anchor) {
      const fav = S.set.fav.includes(id);
      const inst = NS.isStoreId(id);
      const items = [{ label: '新建窗口', action: () => S.launch(id, { fresh: true }) }, { sep: true },
        { label: fav ? '从程序坞中取消固定' : '固定到程序坞', action: () => S.setOpt('fav', fav ? S.set.fav.filter(x => x !== id) : S.set.fav.concat(id)) },
        { label: '应用详情', action: () => S.launch('app-center', { app: id }) }];
      if (inst) items.push({ sep: true }, { label: '卸载', action: () => { S.uninstallStoreApp(id.slice(3)); if (O.isOpen) layout(false); } });
      ui.menu(items, { anchor, side: 'bottom', align: 'center', gap: -10 }, { shell: true });
    }

    /* 文件夹弹层 */
    let folderEl = null;
    function openFolder(key, cell) {
      closeFolder();
      const f = NS.FOLDERS[key];
      folderEl = h('<div class="ub-folder-scrim"><div class="ub-folder-dlg"><div class="ub-folder-title">' + esc(f.name) + '</div><div class="ub-folder-grid">' +
        NS.folderApps(S, key).map(id => { const x = NS.appDef(id); return x ? '<button class="ub-grid-cell" data-app="' + esc(id) + '">' + ui.appImg(x.icon) + '<span class="lbl">' + esc(x.name) + '</span></button>' : ''; }).join('') + '</div></div></div>');
      chrome.appendChild(folderEl);
      const dlg = q('.ub-folder-dlg', folderEl);
      const cr = cell.getBoundingClientRect(), pr = chrome.getBoundingClientRect(), sc = OSSim.screen.scale;
      dlg.style.transformOrigin = ((cr.left - pr.left) / sc + cr.width / sc / 2 - (G.W - 560) / 2) + 'px ' + ((cr.top - pr.top) / sc - (G.H - 420) / 2) + 'px';
      requestAnimationFrame(() => folderEl.classList.add('show'));
      folderEl.addEventListener('click', e => {
        const c = e.target.closest('.ub-grid-cell');
        if (c) { e.stopPropagation(); closeFolder(); S.launch(c.getAttribute('data-app')); return; }
        if (!e.target.closest('.ub-folder-dlg')) { e.stopPropagation(); closeFolder(); }
      });
      folderEl.addEventListener('contextmenu', e => { const c = e.target.closest('.ub-grid-cell'); if (c) { e.preventDefault(); appMenu(c.getAttribute('data-app'), c); } });
    }
    function closeFolder() {
      if (!folderEl) return;
      const el = folderEl; folderEl = null;
      el.classList.remove('show');
      setTimeout(() => el.remove(), 200);
    }

    return O;
  };
})();
