/* ===========================================================
   iPadOS · shell/homeedit.js —— 主屏幕编辑：长按菜单、抖动、拖动重排（跨页/拖进拖出程序坞）、删除、小组件库、小组件换尺寸
   sys.homeEdit = { enter(), done(), isEditing }   sys.homeEditing() sys.homeDragging()
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ipados;
  const U = OSSim.u;

  NS.homeEdit = function (sys) {
    const home = sys.home, el = home.el, pager = home.pager;
    let editing = false, drag = null, pressT = 0, pressed = null;
    const data = () => home.data;

    function enter() {
      if (editing) return;
      sys.closeOverlays && sys.closeOverlays();
      editing = true; el.classList.add('editing'); sys.dock.el.classList.add('editing');
      if (home.page < 1) home.goPage(1);
      if (home.page > home.pages) home.goPage(home.pages);
      sys.dock.render(); sys.emit('home-edit', true);
    }
    function done() {
      if (!editing) return;
      editing = false; el.classList.remove('editing'); sys.dock.el.classList.remove('editing');
      home.trimPages(); home.save(); home.render(); sys.dock.render(); sys.emit('home-edit', false);
    }
    sys.homeEdit = { enter, done, get isEditing() { return editing; } };
    sys.homeEditing = () => editing;
    sys.homeDragging = () => !!drag;
    U.q('.hm-done', el).addEventListener('click', done);
    U.q('.hm-add', el).addEventListener('click', () => widgetGallery());
    /* 主屏幕空白处点按：编辑模式下什么都不做；长按空白处进入编辑 */

    /* ---------- 长按 ---------- */
    function itemOf(t) { return t.closest('.hm-item'); }
    el.addEventListener('pointerdown', e => {
      if (editing || e.button > 0 || e.target.closest('.hm-today, .hm-library, .hm-editbar, .hm-dots')) return;
      const it = itemOf(e.target);
      const sx = e.clientX, sy = e.clientY;
      clearTimeout(pressT);
      pressed = { it, sx, sy };
      pressT = setTimeout(() => {
        if (!pressed) return;
        const p = pressed; pressed = null;
        sys.G && (void 0);
        el._suppress = performance.now() + 600;
        NS.haptic(12);
        if (p.it) itemMenu(p.it); else { enter(); }
      }, 480);
    }, true);
    const cancelPress = e => { if (pressed && (!e || e.type !== 'pointermove' || Math.hypot(e.clientX - pressed.sx, e.clientY - pressed.sy) > 8)) { clearTimeout(pressT); pressed = null; } };
    el.addEventListener('pointermove', cancelPress, true);
    el.addEventListener('pointerup', () => cancelPress(), true);
    el.addEventListener('pointercancel', () => cancelPress(), true);
    el.addEventListener('click', e => { if (el._suppress && performance.now() < el._suppress) { e.stopPropagation(); e.preventDefault(); } }, true);
    el.addEventListener('contextmenu', e => { e.preventDefault(); });

    function itemMenu(it) {
      const pi = +it.getAttribute('data-pi'), ii = +it.getAttribute('data-ii');
      const item = data().pages[pi] && data().pages[pi][ii];
      if (!item) return;
      const items = [];
      if (item.t === 'w') {
        items.push({ title: '小号', checked: item.s === 's', onTap() { setSize(item, 's'); } }, { title: '中号', checked: item.s === 'm', onTap() { setSize(item, 'm'); } }, { title: '大号', checked: item.s === 'l', onTap() { setSize(item, 'l'); } }, '-');
      }
      items.push({ title: '编辑主屏幕', icon: 'square-grid-2x2', onTap: enter });
      items.push({ title: item.t === 'w' ? '移除小组件' : '移除 App', icon: 'minus-circle', danger: true, onTap() { item.t === 'w' ? removeWidget(item) : confirmRemove(item.id); } });
      NS.UI.menu(sys, it, items, { side: 'bottom' });
    }
    function setSize(item, s) {
      const pg = data().pages.find(p => p.indexOf(item) >= 0), old = item.s;
      item.s = s;
      if (!home.pack(pg).ok) { item.s = old; sys.toast('这个页面放不下更大的小组件'); return; }
      home.save(); home.render();
    }
    function removeWidget(item) { data().pages.forEach(p => { const i = p.indexOf(item); if (i >= 0) p.splice(i, 1); }); home.trimPages(); home.save(); home.render(); }
    function confirmRemove(id) {
      const def = NS.app(id); if (!def) return;
      const store = OSSim.storeApps && OSSim.storeApps.isInstalled && OSSim.storeApps.isInstalled('ipados', id);
      const btns = [{ text: '从主屏幕移除', onTap() { home.removeApp(id); if (sys.dock.has(id)) sys.dock.remove(id); sys.toast('已移到 App 资源库'); } }];
      if (store) btns.push({ text: '删除 App', style: 'destructive', onTap() { OSSim.storeApps.uninstall('ipados', id); } });
      btns.push({ text: '取消', style: 'cancel' });
      NS.UI.alert(sys.device, { title: '移除“' + def.name + '”？', message: store ? '从主屏幕移除后，仍可在 App 资源库中找到它。' : '从主屏幕移除后，仍可在 App 资源库中找到它。', buttons: btns });
    }
    U.on(el, 'click', '.hm-del', (e, d) => {
      e.stopPropagation();
      const it = d.closest('.hm-item, .dk-app');
      if (it.classList.contains('hm-widget')) { removeWidget(data().pages[+it.getAttribute('data-pi')][+it.getAttribute('data-ii')]); return; }
      confirmRemove(it.getAttribute('data-id'));
    });
    U.on(sys.dock.el, 'click', '.hm-del', (e, d) => { e.stopPropagation(); confirmRemove(d.closest('.dk-app').getAttribute('data-id')); });

    /* ---------- 拖动 ---------- */
    function ghostFor(src, r) {
      const g = src.cloneNode(true);
      g.className = (src.className + ' pd-drag-ghost').replace('hm-lifted', '');
      g.style.cssText = 'left:' + r.x + 'px;top:' + r.y + 'px;width:' + r.w + 'px;height:' + r.h + 'px;animation:none';
      sys.device.appendChild(g);
      return g;
    }
    function targetIndex(items, gx, gy, w, h) {
      const m = sys.metrics;
      const res = home.pack(items);
      let c = Math.round((gx - m.gridX) / m.colPitch), r = Math.round((gy - m.gridTop) / m.rowPitch);
      c = U.clamp(c, 0, m.cols - 1); r = U.clamp(r, 0, m.rows - 1);
      let idx = items.length;
      for (let i = 0; i < items.length; i++) { const p = res.pos[i]; if (p && (p.r > r || (p.r === r && p.c >= c))) { idx = i; break; } }
      return idx;
    }
    function lifted(item) {
      const d = data();
      const pi = d.pages.findIndex(p => p.indexOf(item) >= 0);
      return pi >= 0 ? U.q('.hm-grid[data-p="' + (pi + 1) + '"] .hm-item[data-ii="' + d.pages[pi].indexOf(item) + '"]', pager) : null;
    }
    const filter = e => editing && !e.target.closest('.hm-del, .hm-editbar') && !!itemOf(e.target);
    sys.G.pan(pager, {
      axis: 'any', threshold: 5, filter,
      start(p, e) {
        const it = itemOf(e.target); if (!it) return false;
        const pi = +it.getAttribute('data-pi'), ii = +it.getAttribute('data-ii');
        const item = data().pages[pi][ii]; if (!item) return false;
        const r = sys.rectOf(it);
        drag = { item, from: 'grid', ghost: ghostFor(it, r), ox: p.x - r.x, oy: p.y - r.y, w: r.w, h: r.h, edgeT: 0, last: -1 };
        it.classList.add('hm-lifted');
        return true;
      },
      move: dragMove, end: dragEnd, cancel: dragEnd
    });
    sys.G.pan(sys.dock.el, {
      axis: 'any', threshold: 5, filter: e => editing && !e.target.closest('.hm-del') && !!e.target.closest('.dk-app:not(.dk-recent)'),
      start(p, e) {
        const it = e.target.closest('.dk-app'), id = it.getAttribute('data-id');
        const r = sys.rectOf(it);
        drag = { item: { t: 'a', id }, from: 'dock', ghost: ghostFor(it, r), ox: p.x - r.x, oy: p.y - r.y, w: r.w, h: r.h, edgeT: 0, last: -1 };
        sys.dock.remove(id); sys.dock.el.classList.add('editing');
        return true;
      },
      move: dragMove, end: dragEnd, cancel: dragEnd
    });
    function inDock(p) { return p.y > sys.metrics.h - sys.metrics.dockH - 30; }
    function dragMove(p) {
      if (!drag) return;
      const m = sys.metrics;
      drag.ghost.style.left = (p.x - drag.ox) + 'px'; drag.ghost.style.top = (p.y - drag.oy) + 'px';
      if (inDock(p) && drag.item.t === 'a') return;
      // 边缘停留翻页
      const W = m.w, edge = p.x < 36 ? -1 : p.x > W - 36 ? 1 : 0;
      if (edge) {
        if (!drag.edgeT) drag.edgeT = setTimeout(() => {
          drag.edgeT = 0; if (!drag) return;
          let np = home.page + edge;
          if (np < 1) return;
          if (np > home.pages) { if (data().pages[data().pages.length - 1].length === 0) return; removeFromAll(drag.item); data().pages.push([]); np = data().pages.length; drag.last = -1; }
          home.goPage(np); drag.last = -1;
        }, 650);
      } else if (drag.edgeT) { clearTimeout(drag.edgeT); drag.edgeT = 0; }
      const pg = home.page - 1;
      if (pg < 0 || pg >= data().pages.length) return;
      const items = data().pages[pg].filter(x => x !== drag.item);
      const idx = targetIndex(items, p.x - drag.ox, p.y - drag.oy, drag.w, drag.h);
      const key = pg + ':' + idx;
      if (key === drag.last) return;
      const test = items.slice(); test.splice(idx, 0, drag.item);
      if (!home.pack(test).ok) return;
      drag.last = key;
      removeFromAll(drag.item);
      data().pages[pg] = test;
      home.render();
      const l = lifted(drag.item); l && l.classList.add('hm-lifted');
      U.q('.hm-grid[data-p="' + (pg + 1) + '"]', pager) && pager.classList.add('hm-anim');
    }
    function removeFromAll(item) { data().pages.forEach(p => { const i = p.indexOf(item); if (i >= 0) p.splice(i, 1); }); }
    function dragEnd(p) {
      if (!drag) return;
      const d = drag; drag = null;
      clearTimeout(d.edgeT);
      if (p && inDock(p) && d.item.t === 'a' && sys.dock.pinned.length < sys.dock.max() && !sys.dock.has(d.item.id)) {
        removeFromAll(d.item);
        const bar = sys.rectOf(sys.dock.bar), i = Math.round((p.x - bar.x) / (sys.metrics.dockIcon + 16)) - 0;
        sys.dock.add(d.item.id, U.clamp(i, 0, sys.dock.pinned.length));
      } else if (d.from === 'dock') {
        // 从程序坞拖出：放进当前页（若已在 data 里则保持），否则追加到当前页
        if (!data().pages.some(pg => pg.indexOf(d.item) >= 0)) {
          const pg = U.clamp(home.page - 1, 0, data().pages.length - 1);
          if (home.pack(data().pages[pg].concat([d.item])).ok) data().pages[pg].push(d.item); else data().pages.push([d.item]);
        }
      } else if (!data().pages.some(pg => pg.indexOf(d.item) >= 0)) {
        data().pages[Math.min(home.page - 1, data().pages.length - 1)].push(d.item);
      }
      d.ghost.remove();
      pager.classList.remove('hm-anim');
      home.save(); home.render(); sys.dock.render();
    }

    /* ---------- 小组件库 ---------- */
    function widgetGallery() {
      const Ws = NS.widgets, keys = Object.keys(Ws);
      const wrap = U.h('<div class="pd-sheet-wrap" style="z-index:150"><div class="sh-dim"></div><div class="pd-sheet wg-gallery"><div class="sh-bar"><div class="nb-left"></div><div class="sh-title">小组件</div><div class="nb-right"><button class="pd-bar-btn is-bold pd-btn wgg-x">完成</button></div></div><div class="sh-content pd-scroll"><div class="wgg-list"></div></div></div></div>');
      const list = U.q('.wgg-list', wrap);
      list.innerHTML = keys.map(k => '<div class="wgg-sec"><div class="wgg-name">' + Ws[k].name + '</div><div class="wgg-sizes">' + ['s', 'm', 'l'].filter(s => !(s === 'l' && k !== 'weather' && k !== 'calendar' && k !== 'notes' && k !== 'reminders')).map(s =>
        '<div class="wgg-item" data-k="' + k + '" data-s="' + s + '"><div class="wgg-pv wgg-' + s + '"><div class="pd-widget wg-' + k + ' wg-' + s + '">' + Ws[k].render(sys, s) + '</div></div><small>' + (s === 's' ? '小号' : s === 'm' ? '中号' : '大号') + '</small></div>').join('') + '</div></div>').join('');
      sys.modalLayer.appendChild(wrap);
      sys.modalLayer.classList.add('on');
      const close = () => { wrap.remove(); if (!sys.modalLayer.children.length) sys.modalLayer.classList.remove('on'); };
      U.q('.wgg-x', wrap).addEventListener('click', close);
      U.q('.sh-dim', wrap).addEventListener('click', close);
      U.on(list, 'click', '.wgg-item', (e, w) => {
        const it = { t: 'w', k: w.getAttribute('data-k'), s: w.getAttribute('data-s'), id: U.uid('w') };
        const pages = data().pages;
        let pg = U.clamp(home.page - 1, 0, pages.length - 1);
        if (!home.pack(pages[pg].concat([it])).ok) {
          const i = pages.findIndex(p => home.pack(p.concat([it])).ok);
          if (i >= 0) pg = i; else { pages.push([]); pg = pages.length - 1; }
        }
        pages[pg].push(it); home.save(); home.render(); home.goPage(pg + 1);
        close(); sys.toast('已添加“' + NS.widgets[it.k].name + '”小组件');
      });
    }
  };
})();
