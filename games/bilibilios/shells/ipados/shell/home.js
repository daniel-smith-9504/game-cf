/* ===========================================================
   iPadOS · shell/home.js —— 主屏幕：横向分页（今天视图 | 主屏幕各页 | App 资源库）、图标网格（横 6×5 / 竖 5×6）、小组件、页面圆点
   数据（ctx.store 'home'）：{ v, pages: [[item]], today: [{ k, s }] }   item = { t:'a', id } | { t:'w', k, s:'s'|'m'|'l', id }
   sys.home = { el, wallEl, page, pages, goPage(i), iconEl(id), pageOfApp(id), reveal(p), flyIn(), render(), data, save(), pack(items) }
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ipados;
  const U = OSSim.u;
  const SPAN = { s: [2, 2], m: [4, 2], l: [4, 4] };
  NS.WSPAN = SPAN;

  function defaults() {
    return {
      v: 2,
      pages: [
        [{ t: 'w', k: 'weather', s: 's', id: 'w1' }, { t: 'w', k: 'photos', s: 'm', id: 'w2' }, { t: 'w', k: 'calendar', s: 's', id: 'w3' },
          // 第一页排满（横 6×5 / 竖 5×6 都正好 30 格）：三个小组件 + 14 个常用 App（含 Pages、Numbers、Keynote、虚拟机）
          ...['files', 'clock', 'weather', 'reminders', 'maps', 'camera', 'appstore', 'settings', 'freeform', 'calculator', 'emulator', 'pages', 'numbers', 'keynote'].map(id => ({ t: 'a', id }))],
        [{ t: 'w', k: 'clock', s: 'm', id: 'w4' }, { t: 'w', k: 'batteries', s: 's', id: 'w5' }]
      ],
      today: [{ k: 'weather', s: 'm' }, { k: 'calendar', s: 'm' }, { k: 'reminders', s: 'm' }, { k: 'batteries', s: 'm' }, { k: 'clock', s: 'm' }, { k: 'notes', s: 'm' }, { k: 'photos', s: 'm' }]
    };
  }

  NS.homescreen = function (sys) {
    const { ctx, settings, store } = sys;
    const wallL = sys.layer('wall', 'pd-wall', '<div class="wl-img"></div>');
    const wallEl = U.q('.wl-img', wallL);
    let lastBlur = '';                   // 今天视图/资源库壁纸模糊：上次写入的值
    const el = sys.layer('home', 'pd-home', '<div class="hm-pager"></div><div class="hm-dots"></div><div class="hm-editbar"><button class="hm-add">' + NS.sf('plus', { size: 18, weight: 2.4 }) + '</button><button class="hm-done">完成</button></div>');
    const pager = U.q('.hm-pager', el), dotsEl = U.q('.hm-dots', el);
    let data = store.get('home', null);
    if (!data || data.v !== 2) { data = defaults(); store.set('homeFill', 1); }   // 新布局已经排满，不用迁移（见 dock.js）
    let page = 1, offset = 0, anim = null;

    function save() { store.set('home', data); }
    /* 新安装的 App 加到主屏幕：最后一页有空位就放进去，否则新开一页 */
    function onHome(id) { return data.pages.some(p => p.some(it => it.t === 'a' && it.id === id)) || (sys.dock && sys.dock.has(id)); }
    function addApp(id) {
      if (onHome(id)) return;
      const last = data.pages[data.pages.length - 1];
      if (pack(last.concat([{ t: 'a', id }])).ok) last.push({ t: 'a', id }); else data.pages.push([{ t: 'a', id }]);
      save(); render();
    }
    function removeApp(id) {
      data.pages.forEach(p => { const i = p.findIndex(it => it.t === 'a' && it.id === id); if (i >= 0) p.splice(i, 1); });
      trimPages(); save(); render();
    }
    function trimPages() { data.pages = data.pages.filter((p, i) => p.length || i === 0); if (!data.pages.length) data.pages.push([]); }

    /* ---------- 网格排布（行优先 + 回填空位，小组件只能放在偶数列） ---------- */
    function pack(items, cols, rows) {
      const m = sys.metrics;
      cols = cols || m.cols; rows = rows || m.rows;
      const grid = Array.from({ length: rows }, () => new Array(cols).fill(0));
      const pos = []; let ok = true;
      const fits = (r, c, w, h) => { if (c + w > cols || r + h > rows) return false; for (let y = r; y < r + h; y++) for (let x = c; x < c + w; x++) if (grid[y][x]) return false; return true; };
      items.forEach(it => {
        const [w, h] = it.t === 'w' ? SPAN[it.s] || [2, 2] : [1, 1];
        let at = null;
        for (let r = 0; r < rows && !at; r++) for (let c = 0; c < cols && !at; c++) {
          if (it.t === 'w' && c % 2) continue;
          if (fits(r, c, w, h)) at = { r, c };
        }
        if (!at) { ok = false; pos.push(null); return; }
        for (let y = at.r; y < at.r + h; y++) for (let x = at.c; x < at.c + w; x++) grid[y][x] = 1;
        pos.push({ r: at.r, c: at.c, w, h });
      });
      return { ok, pos };
    }
    function cellRect(p) {
      const m = sys.metrics;
      const x = m.gridX + p.c * m.colPitch, y = m.gridTop + p.r * m.rowPitch;
      if (p.w === 1 && p.h === 1) return { x, y, w: m.icon, h: m.icon };
      return { x, y, w: (p.w - 1) * m.colPitch + m.icon, h: (p.h - 1) * m.rowPitch + m.icon };
    }

    /* ---------- 绘制 ---------- */
    function itemHTML(it, r, pi, ii) {
      const style = 'left:' + r.x.toFixed(1) + 'px;top:' + r.y.toFixed(1) + 'px;width:' + r.w.toFixed(1) + 'px;height:' + r.h.toFixed(1) + 'px';
      const del = '<i class="hm-del">' + NS.sf('minus', { size: 13, weight: 3 }) + '</i>';
      if (it.t === 'w') {
        const W = NS.widgets && NS.widgets[it.k];
        return '<div class="hm-item hm-widget" data-pi="' + pi + '" data-ii="' + ii + '" data-k="' + it.k + '" data-s="' + it.s + '" style="' + style + ';--jd:' + (-(ii * 0.13) % 0.5).toFixed(2) + 's">' +
          '<div class="pd-widget wg-' + it.k + ' wg-' + it.s + '">' + (W ? W.render(sys, it.s) : '') + '</div><div class="hm-label">' + U.esc(W ? W.name : '') + '</div>' + del + '</div>';
      }
      const def = NS.app(it.id);
      if (!def) return '';
      const badge = sys.badges && sys.badges[it.id];
      return '<div class="hm-item hm-app" data-pi="' + pi + '" data-ii="' + ii + '" data-id="' + it.id + '" style="' + style + ';--jd:' + (-(ii * 0.13) % 0.5).toFixed(2) + 's">' +
        NS.iconHTML(def.icon || def.id, r.w) + '<div class="hm-label">' + U.esc(def.short || def.name) + '</div>' + del +
        (badge ? '<i class="hm-badge">' + badge + '</i>' : '') + '</div>';
    }
    function render() {
      const m = sys.metrics, W = m.w;
      const n = data.pages.length;
      const htmls = [];
      htmls.push('<div class="hm-page hm-today" data-p="0"></div>');
      data.pages.forEach((items, pi) => {
        const res = pack(items);
        htmls.push('<div class="hm-page hm-grid" data-p="' + (pi + 1) + '">' + items.map((it, ii) => res.pos[ii] ? itemHTML(it, cellRect(res.pos[ii]), pi, ii) : '').join('') + '</div>');
        // 转屏后放不下的，挪到下一页
        if (!res.ok) {
          const spill = items.filter((it, ii) => !res.pos[ii]);
          data.pages[pi] = items.filter((it, ii) => res.pos[ii]);
          if (!data.pages[pi + 1]) data.pages.push([]);
          data.pages[pi + 1] = spill.concat(data.pages[pi + 1]);
          save(); return render();
        }
      });
      htmls.push('<div class="hm-page hm-library" data-p="' + (n + 1) + '"></div>');
      pager.innerHTML = htmls.join('');
      U.qa('.hm-page', pager).forEach((p, i) => { p.style.left = (i * W) + 'px'; p.style.width = W + 'px'; });
      NS.todayView && NS.todayView(sys, U.q('.hm-today', pager));
      NS.appLibrary && NS.appLibrary(sys, U.q('.hm-library', pager));
      page = U.clamp(page, 0, n + 1);
      paintDots(); setOffset(page);
      sys.emit('home-render');
    }
    function paintDots() {
      const n = data.pages.length;
      dotsEl.innerHTML = Array.from({ length: n }, (x, i) => '<i data-p="' + (i + 1) + '"></i>').join('');
      dotsEl.style.visibility = n > 1 ? '' : 'hidden';
      lightDots();
    }
    function lightDots() {
      const n = data.pages.length;
      U.qa('i', dotsEl).forEach(d => d.classList.toggle('on', +d.getAttribute('data-p') === Math.round(-offset / sys.metrics.w)));
      const p = -offset / sys.metrics.w;
      dotsEl.style.opacity = String(U.clamp(Math.min(p, n + 1 - p) * 1.4, 0, 1));
      el.classList.toggle('on-today', p < 0.5);
      el.classList.toggle('on-library', p > n + 0.5);
      // 今天视图/资源库：主屏幕壁纸加模糊
      // 只在值变了时写（翻主屏页时 side 一直是 0，不用每帧改样式）
      const side = Math.max(U.clamp(1 - p, 0, 1), U.clamp(p - n, 0, 1)), blur = (side * 26).toFixed(1) + 'px';
      if (blur !== lastBlur) {
        lastBlur = blur;
        wallL.style.setProperty('--blur', blur);
        wallL.classList.toggle('wl-blur', side > 0.01);
        wallL.style.setProperty('--dimp', (side * 0.25).toFixed(3));
      }
    }
    function setOffset(p) { offset = -p * sys.metrics.w; pager.style.transform = 'translate3d(' + offset + 'px,0,0)'; lightDots(); }
    function setX(x) { offset = x; pager.style.transform = 'translate3d(' + x + 'px,0,0)'; lightDots(); }
    function goPage(i, v0) {
      const n = data.pages.length;
      i = U.clamp(i, 0, n + 1);
      if (anim) anim.stop();
      const from = offset, to = -i * sys.metrics.w;
      page = i;
      sys.emit('home-page', i);
      return (anim = NS.spring({ from, to, velocity: v0 || 0, response: 0.42, damping: 1, onUpdate: setX })).promise;
    }
    function paintWall() {
      const w = sys.wallpaper('home');
      wallEl.style.backgroundImage = 'url("' + w.bg + '")';
      U.rasterBg(wallEl, w.bg);          // 空闲时换成同尺寸位图，WebKit 重画壁纸不用重新渲染带模糊的 SVG
    }
    paintWall();
    sys.on('settings', ch => { if ('wallHome' in ch || 'dark' in ch) paintWall(); if ('largeIcons' in ch) render(); });
    sys.on('theme', paintWall);
    sys.on('resize', () => { render(); });
    sys.on('minute', () => { U.qa('.hm-widget', pager).forEach(w => { const W = NS.widgets[w.getAttribute('data-k')]; if (W && W.live) U.q('.pd-widget', w).innerHTML = W.render(sys, w.getAttribute('data-s')); }); NS.refreshDynamicIcons(el); });
    sys.on('second', () => { if (sys.state.mode === 'home') NS.refreshDynamicIcons(el); });
    sys.on('widgets-changed', () => { if (!sys.homeEditing || !sys.homeEditing()) render(); });

    /* ---------- 分页滑动 ---------- */
    sys.G.pan(el, {
      axis: 'x', threshold: 8,
      filter: e => !(sys.homeDragging && sys.homeDragging()) && !e.target.closest('.hm-lib-search, .lib-sheet, input, .hm-editbar'),
      start() { if (anim) anim.stop(); this.x0 = offset; },
      move(p) {
        const n = data.pages.length, W = sys.metrics.w;
        setX(NS.rubberBand(this.x0 + p.dx, -(n + 1) * W, 0, W));
      },
      end(p) {
        const W = sys.metrics.w;
        let target = Math.round(-offset / W);
        if (Math.abs(p.vx) > 300) target = Math.round(-this.x0 / W) + (p.vx < 0 ? 1 : -1);
        goPage(target, -p.vx / W);
      }
    });
    /* 下拉打开聚焦搜索 */
    sys.G.pan(el, {
      axis: 'y', dir: 'down', threshold: 8,
      filter: (e, p) => p.sy > 40 && !(sys.homeEditing && sys.homeEditing()) && page >= 1 && page <= data.pages.length && !e.target.closest('.hm-today, .hm-library'),
      start() { return sys.spotlight ? sys.spotlight.drag.start() : false; },
      move: p => sys.spotlight.drag.move(p), end: p => sys.spotlight.drag.end(p)
    });
    U.on(dotsEl, 'click', 'i', (e, d) => goPage(+d.getAttribute('data-p')));

    /* ---------- 点按图标 ---------- */
    U.on(pager, 'click', '.hm-app', (e, a) => {
      if (sys.homeEditing && sys.homeEditing()) return;
      if (e.target.closest('.hm-del')) return;
      sys.openApp(a.getAttribute('data-id'), { fromEl: U.q('.pd-icon', a) });
    });
    U.on(pager, 'click', '.hm-widget', (e, w) => {
      if (sys.homeEditing && sys.homeEditing()) return;
      const W = NS.widgets[w.getAttribute('data-k')];
      if (!W) return;
      const t = e.target.closest('[data-open]');
      sys.openApp(W.app, { fromEl: w, params: t ? JSON.parse(t.getAttribute('data-open')) : null });
    });

    /* ---------- 解锁时主屏幕放大淡入 ---------- */
    function reveal(p) { // 0：被锁屏盖住；1：完全显示
      const s = 1 + 0.12 * (1 - p);
      el.style.transform = p < 0.999 ? 'scale(' + s + ')' : '';
      el.style.opacity = String(U.clamp(p * 1.2, 0, 1));
      if (sys.dock) sys.dock.reveal(p);
    }
    sys.home = {
      el, wallEl, wallLayer: wallL, pager,
      get page() { return page; }, get pages() { return data.pages.length; }, get data() { return data; },
      goPage, render, save, pack, cellRect, addApp, removeApp, onHome, trimPages, reveal,
      setX, get offset() { return offset; },
      resetData() { data = defaults(); save(); render(); },
      iconEl(id) {
        if (sys.dock) { const d = sys.dock.iconEl(id); if (d && sys.dock.visible) return d; }
        const pi = data.pages.findIndex(p => p.some(it => it.t === 'a' && it.id === id));
        if (pi + 1 !== page) return null;
        const a = U.q('.hm-grid[data-p="' + (pi + 1) + '"] .hm-app[data-id="' + id + '"] .pd-icon', pager);
        return a;
      },
      pageOfApp(id) { return data.pages.findIndex(p => p.some(it => it.t === 'a' && it.id === id)) + 1; },
      flyIn() {
        NS.tween({ from: 0, to: 1, duration: 420, onUpdate: v => { reveal(v); } });
      }
    };
    render();
  };
})();
