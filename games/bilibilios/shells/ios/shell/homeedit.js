/* ===========================================================
   iOS · shell/homeedit.js —— 长按图标快捷菜单、编辑模式（抖动、减号移除、拖动排序/跨页/进出程序坞）、添加小组件
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ios;
  const U = OSSim.u;

  NS.homeEdit = function (sys) {
    const home = sys.home, el = home.el, { G } = sys;
    const bar = U.h('<div class="he-bar"><button class="he-btn he-add" data-he="edit">' + NS.sf('plus', { size: 17, weight: 2.6 }) + '</button><button class="he-btn he-done" data-he="done">完成</button></div>');
    el.appendChild(bar);
    let editing = false;
    const devPt = r => { const dr = sys.device.getBoundingClientRect(), sc = sys.ctx.screen.scale || 1; return { x: (r.left - dr.left) / sc, y: (r.top - dr.top) / sc, w: r.width / sc, h: r.height / sc }; };
    const itemOf = node => node.classList.contains('hs-widget') ? node.getAttribute('data-item') : node.getAttribute('data-app');

    function enter() {
      if (editing) return;
      closeMenu();
      home.normalize(); home.save(); home.build();
      editing = true; el.classList.add('hs-editing'); NS.haptic(12); sys.statusbar.hide(true);
      sys.emit('home-edit', true);
    }
    function exit() {
      if (!editing) return;
      editing = false; el.classList.remove('hs-editing'); sys.statusbar.hide(false);
      // 去掉空页
      const d = home.dataPages; for (let i = d.length - 1; i > 0; i--) if (!d[i].length) d.splice(i, 1);
      home.save(); home.build();
      sys.emit('home-edit', false);
    }
    U.q('[data-he=done]', bar).addEventListener('click', exit);
    U.q('[data-he=edit]', bar).addEventListener('click', () => addWidget());
    el.addEventListener('click', e => { if (editing && !e.target.closest('.hs-app, .hs-widget, .he-bar, .hs-dock, .hs-search, .ios-spot')) exit(); });
    const prevClose = sys.closeOverlays;
    sys.closeOverlays = function () { exit(); closeMenu(); if (prevClose) prevClose(); };

    /* ---------- 长按 ---------- */
    let lpT = null, lpStart = null;
    el.addEventListener('pointerdown', e => {
      if (sys.state.mode !== 'home' || (sys.spotlight && sys.spotlight.isOpen) || e.button > 0) return;
      if (e.target.closest('.hs-del, .he-bar, .ios-spot, .hs-search, .al-overlay, .he-menu-wrap, .tv-in, .al-in')) return;
      const node = e.target.closest('.hs-app, .hs-widget');
      if (editing && node) return;
      lpStart = { x: e.clientX, y: e.clientY };
      clearTimeout(lpT);
      lpT = setTimeout(() => { lpT = null; if (node) showMenu(node); else if (e.target.closest('.hs-grid, .hs-dock')) enter(); }, node ? 480 : 620);
    });
    const cancelLp = e => { if (lpT && (!e || !lpStart || Math.hypot(e.clientX - lpStart.x, e.clientY - lpStart.y) > 9)) { clearTimeout(lpT); lpT = null; } };
    sys.ctx.listen(window, 'pointermove', cancelLp);
    sys.ctx.listen(window, 'pointerup', () => { clearTimeout(lpT); lpT = null; });
    el.addEventListener('contextmenu', e => e.preventDefault());

    /* ---------- 快捷菜单 ---------- */
    let menuWrap = null;
    function closeMenu() { if (!menuWrap) return; const w = menuWrap; menuWrap = null; w.classList.remove('on'); setTimeout(() => w.remove(), 260); }
    function showMenu(node) {
      closeMenu();
      NS.haptic(14);
      const isW = node.classList.contains('hs-widget');
      const id = itemOf(node);
      const def = isW ? null : NS.app(id);
      const target = isW ? U.q('.hs-wbox', node) : U.q('.ios-icon', node);
      const r = devPt(target.getBoundingClientRect());
      const clone = target.cloneNode(true);
      clone.classList.add('he-lift');
      Object.assign(clone.style, { left: r.x + 'px', top: r.y + 'px', width: r.w + 'px', height: r.h + 'px', position: 'absolute' });
      const items = [];
      if (def) (def.shortcuts || []).forEach(s => items.push({ t: s.title, ic: s.icon, fn: () => { sys.openApp(id, { fromEl: target }); setTimeout(() => sys.apps.action(id, s.action), 420); } }));
      items.push({ sep: items.length > 0, t: '编辑主屏幕', ic: 'apps-iphone', fn: enter });
      if (def) items.push({ t: '共享 App', ic: 'share', fn: () => NS.copyText('https://apps.ossim.local/app/' + id, '已拷贝"' + def.name + '"的链接', sys) });
      items.push({ t: isW ? '移除小组件' : '移除 App', ic: 'minus-circle', red: true, fn: () => remove(node) });
      menuWrap = U.h('<div class="he-menu-wrap"><div class="he-dim"></div><div class="he-menu">' + items.map((it, i) =>
        (it.sep ? '<div class="mn-sep"></div>' : '') + '<button class="mn-item' + (it.red ? ' destructive' : '') + '" data-i="' + i + '"><span class="mn-t">' + U.esc(it.t) + '</span><span class="mn-ic">' + NS.sf(it.ic, { size: 19, knock: 'transparent' }) + '</span></button>').join('') + '</div></div>');
      menuWrap.insertBefore(clone, menuWrap.children[1]);
      el.appendChild(menuWrap);
      const menu = U.q('.he-menu', menuWrap);
      const W = sys.metrics.w, H = sys.metrics.h, mw = Math.min(254, W - 32);
      menu.style.width = mw + 'px';
      const mh = menu.offsetHeight;
      let x = r.x + r.w / 2 < W / 2 ? r.x - 4 : r.x + r.w - mw + 4;
      x = U.clamp(x, 14, W - mw - 14);
      let y = r.y + r.h + 12, below = true;
      if (y + mh > H - 40) { y = r.y - mh - 12; below = false; }
      Object.assign(menu.style, { left: x + 'px', top: y + 'px', transformOrigin: (r.x + r.w / 2 - x) + 'px ' + (below ? '0' : '100%') });
      requestAnimationFrame(() => menuWrap && menuWrap.classList.add('on'));
      U.on(menuWrap, 'click', '.mn-item', (e, b) => { const it = items[+b.getAttribute('data-i')]; closeMenu(); setTimeout(it.fn, 60); });
      U.q('.he-dim', menuWrap).addEventListener('pointerdown', e => { e.preventDefault(); closeMenu(); });
      clone.addEventListener('click', () => { closeMenu(); if (def) sys.openApp(id, { fromEl: target }); });
    }

    /* ---------- 移除 ---------- */
    function remove(node) {
      const id = itemOf(node), isW = node.classList.contains('hs-widget');
      const drop = () => {
        home.dataPages.forEach(p => { const i = p.indexOf(id); if (i >= 0) p.splice(i, 1); });
        const di = home.dock.indexOf(id); if (di >= 0) home.dock.splice(di, 1);
        home.save(); home.build();
      };
      if (isW) { sys.alert({ title: '移除"' + ((NS.widgets[id.split(':')[1]] || {}).label || '') + '"小组件？', message: '移除这个小组件不会删除任何数据。', buttons: [{ text: '取消', style: 'cancel' }, { text: '移除', style: 'destructive', onTap: drop }] }); return; }
      NS.removeAppDialog(sys, id, drop);
    }
    U.on(el, 'click', '.hs-del', (e, b) => { e.stopPropagation(); remove(b.closest('.hs-app, .hs-widget')); });

    /* ---------- 拖动排序 ---------- */
    let drag = null, edgeT = null;
    G.pan(el, {
      axis: 'any', threshold: 4,
      filter: e => editing && !!e.target.closest('.hs-app, .hs-widget') && !e.target.closest('.hs-del'),
      start(p, e) {
        const node = e.target.closest('.hs-app, .hs-widget');
        const id = itemOf(node), inDock = !!node.closest('.hs-dock');
        const r = devPt(node.getBoundingClientRect());
        const ghost = node.cloneNode(true);
        ghost.classList.add('he-ghost');
        Object.assign(ghost.style, { left: r.x + 'px', top: r.y + 'px', width: r.w + 'px' });
        el.appendChild(ghost);
        node.style.visibility = 'hidden';
        drag = { id, node, ghost, r, inDock, page: home.page - 1, lastKey: '' };
        el.classList.add('hs-dragging-icon');
      },
      move(p) {
        if (!drag) return;
        const d = drag, m = sys.metrics;
        d.ghost.style.left = (d.r.x + p.dx) + 'px'; d.ghost.style.top = (d.r.y + p.dy) + 'px';
        const cx = p.x, cy = p.y;
        // 拖到左右边缘停一下翻页
        clearTimeout(edgeT);
        if ((cx < 18 || cx > m.w - 18) && !d.inDock) edgeT = setTimeout(() => flipPage(cx < 18 ? -1 : 1), 550);
        const dockTop = m.h - m.dockBottom - m.dockH;
        if (cy > dockTop - 6 || d.inDock || home.isWidget(d.id)) return;
        // 当前页内重新排序
        const col = U.clamp(Math.round((cx - m.marginX - m.icon / 2) / (m.icon + m.colGap)), 0, 3);
        const row = U.clamp(Math.floor((cy - m.gridTop + 10) / m.rowPitch), 0, m.rows - 1);
        const key = row + ':' + col;
        if (key === d.lastKey) return;
        d.lastKey = key;
        const items = home.dataPages[d.page] || [];
        const f = home.flow(items, m.rows);
        const hit = f.placed.find(pl => row >= pl.r && row < pl.r + pl.ch && col >= pl.c && col < pl.c + pl.cw);
        const from = items.indexOf(d.id);
        let to = hit ? items.indexOf(hit.it) : items.length - 1;
        if (from < 0 || to < 0 || from === to) return;
        items.splice(from, 1); items.splice(to, 0, d.id);
        el.classList.add('he-anim');
        home.relayout(d.page, d.node);
      },
      end(p) {
        clearTimeout(edgeT);
        if (!drag) return;
        const d = drag; drag = null;
        const m = sys.metrics;
        const dockTop = m.h - m.dockBottom - m.dockH;
        if (!home.isWidget(d.id)) {
          const dock = home.dock;
          const slot = U.clamp(Math.round((p.x - m.marginX - m.icon / 2) / (m.icon + m.colGap)), 0, 3);
          if (p.y > dockTop - 6) {
            if (d.inDock) { dock.splice(dock.indexOf(d.id), 1); dock.splice(Math.min(slot, dock.length), 0, d.id); }
            else if (dock.length < 4) { const pg = home.dataPages[d.page]; pg.splice(pg.indexOf(d.id), 1); dock.splice(Math.min(slot, dock.length), 0, d.id); }
          } else if (d.inDock) {
            dock.splice(dock.indexOf(d.id), 1);
            (home.dataPages[Math.max(0, home.page - 1)] || home.dataPages[0]).push(d.id);
          }
        }
        d.ghost.remove();
        el.classList.remove('hs-dragging-icon', 'he-anim');
        home.save(); home.build();
      }
    });
    function flipPage(dir) {
      if (!drag) return;
      const d = drag, pages = home.dataPages;
      const target = d.page + dir;
      if (target < 0) return;
      if (target >= pages.length) pages.push([]);
      const src = pages[d.page]; src.splice(src.indexOf(d.id), 1);
      pages[target].push(d.id);
      d.page = target; d.lastKey = '';
      home.save(); home.build();
      home.goPage(target + 1);
      const n = U.q('[data-app="' + d.id + '"], [data-item="' + d.id + '"]', home.pages[target + 1]);
      if (n) { n.style.visibility = 'hidden'; d.node = n; }
    }

    /* ---------- 添加小组件 ---------- */
    function addWidget() {
      const kinds = ['weather', 'calendar', 'clock', 'photos', 'screentime'];
      const wrap = U.h('<div class="he-wsheet"><div class="he-ws-dim"></div><div class="he-ws"><div class="he-ws-grab"></div><div class="he-ws-t">小组件</div><div class="he-ws-grid ios-scroll"><div class="he-ws-in"></div></div></div></div>');
      el.appendChild(wrap);
      const inn = U.q('.he-ws-in', wrap);
      kinds.forEach(k => {
        const b = U.h('<button class="he-ws-item"><div class="hs-wbox"></div><span>' + U.esc(NS.widgets[k].label) + '</span></button>');
        inn.appendChild(b);
        try { NS.widgets[k].render(U.q('.hs-wbox', b), sys, 's'); } catch (e) {}
        U.q('.hs-wbox', b).onclick = null;
        b.addEventListener('click', () => {
          const pi = Math.max(0, home.page - 1);
          (home.dataPages[pi] || home.dataPages[0]).unshift('w:' + k + ':s');
          close(); home.save(); home.build();
        });
      });
      requestAnimationFrame(() => wrap.classList.add('on'));
      const close = () => { wrap.classList.remove('on'); setTimeout(() => wrap.remove(), 400); };
      U.q('.he-ws-dim', wrap).addEventListener('click', close);
    }
    sys.homeEditing = () => editing;
    sys.home.enterEdit = enter; sys.home.exitEdit = exit;
  };
})();
