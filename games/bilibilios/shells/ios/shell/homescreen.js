/* ===========================================================
   iOS · shell/homescreen.js —— 主屏幕：多页网格（图标+小组件）、程序坞、搜索胶囊、横滑翻页
   页序：[今天视图] [主屏页 1..n] [App 资源库]
   布局数据 store 'home' = { pages: [[item…]…], dock: [id…] }；item = 应用 id 或 'w:<小组件>:<s|m|l>'
   sys.home = { el, iconRect(id), goPage(i), relayout(), items… }
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ios;
  const U = OSSim.u;

  NS.HOME_DEFAULT = {
    pages: [
      // 第一页排满 4×6：天气/日历小组件 + 16 个常用 App（含 文件、Pages、Numbers、Keynote）；
      // "虚拟机"放在第二行开头：屏幕再矮（只排得下 4 行）也一定在第一页
      ['w:weather:s', 'w:calendar:s', 'facetime', 'calendar', 'photos', 'camera', 'vm', 'mail', 'notes', 'files',
        'pages', 'numbers', 'keynote', 'appstore', 'clock', 'weather', 'maps', 'settings'],
      ['w:photos:s', 'reminders', 'calculator', 'health', 'wallet', 'contacts', 'compass', 'stocks', 'translate', 'voice-memos', 'tips', 'books', 'podcasts', 'tv', 'home', 'find-my', 'shortcuts', 'freeform', 'passwords']
    ],
    dock: ['phone', 'safari', 'messages', 'music']
  };
  /* 第一页（或程序坞）一定要有的 App：老存档用 'homeFill' 标记补一次 */
  NS.HOME_REQUIRED = ['safari', 'photos', 'camera', 'vm', 'files', 'pages', 'numbers', 'keynote', 'appstore', 'settings'];
  NS.widgets = NS.widgets || {};
  /* 主屏幕图标下的短名字（iOS 主屏幕上显示的就是短名） */
  NS.SHORT_NAMES = { facetime: 'FaceTime', safari: 'Safari', appstore: 'App Store', 'voice-memos': '语音备忘录', 'find-my': '查找', tv: 'TV' };
  NS.shortName = def => def.short || NS.SHORT_NAMES[def.id] || def.name;
  const SIZE = { s: [2, 2], m: [4, 2], l: [4, 4] };

  NS.homescreen = function (sys) {
    const { ctx, settings, G } = sys;
    const wallEl = sys.layer('wall', 'ios-wall', '<div class="wl-img"></div><div class="wl-blur"></div><div class="wl-dim"></div>');
    const el = sys.layer('home', 'ios-home',
      '<div class="hs-track"></div>' +
      '<div class="hs-search"><button class="hs-search-pill">' + NS.sf('magnifyingglass', { size: 14, color: 'currentColor', weight: 2.4 }) + '<span>搜索</span></button><div class="hs-dots"></div></div>' +
      '<div class="hs-dock"><div class="hs-dock-bg"></div><div class="hs-dock-in"></div></div>');
    const track = U.q('.hs-track', el), dock = U.q('.hs-dock', el), dockIn = U.q('.hs-dock-in', el);
    const searchWrap = U.q('.hs-search', el), dotsEl = U.q('.hs-dots', el);
    const wlImg = U.q('.wl-img', wallEl), wlBlur = U.q('.wl-blur', wallEl);

    let data = sys.store.get('home', null);
    if (!data || !data.pages) { data = JSON.parse(JSON.stringify(NS.HOME_DEFAULT)); sys.store.set('homeFill', 1); }   // 新存档：默认布局已经排满，不用迁移
    const save = () => sys.store.set('home', data);
    let pagesEls = [], displayPages = [], idx = 1, x = 0, anim = null;
    const extra = { today: null, library: null };

    const exists = id => !!NS.app(id);
    const badges = sys.store.get('badges', { messages: 5, phone: 1 }); // 首次启动时与信息/电话的种子数据一致
    const isWidget = it => typeof it === 'string' && it.indexOf('w:') === 0;

    /* ---------- 一次性迁移：老存档里"虚拟机"在第二页（旧默认布局）或不在主屏幕 → 挪到第一页 ----------
       第一页还有空位就放到最后；满了就占第一页最后一个 App 的位置，原来那个 App 顺延到下一页（不丢图标）。
       标记 'vmHome' 只补一次：用户之后把它移走或移除，就不再补。 */
    if (!sys.store.get('vmHome', 0)) {
      sys.store.set('vmHome', 1);
      const VM = 'vm';
      if (exists(VM) && !(data.pages[0] && data.pages[0].indexOf(VM) >= 0) && data.dock.indexOf(VM) < 0) {
        data.pages.forEach(p => { const i = p.indexOf(VM); if (i >= 0) p.splice(i, 1); });
        if (!data.pages.length) data.pages.push([]);
        const p0 = data.pages[0], rows = sys.metrics.rows;
        if (!flow(p0.concat([VM]), rows).over.length) p0.push(VM);
        else {
          const lastApp = flow(p0, rows).placed.filter(pl => !isWidget(pl.it)).pop();
          p0.splice(lastApp ? p0.indexOf(lastApp.it) : p0.length, 0, VM);
        }
        data.pages = data.pages.filter((p, i) => i === 0 || p.length);
        save();
      }
    }
    /* ---------- 一次性迁移：第一页补齐常用 App（Safari、照片、相机、文件、Pages、Numbers、Keynote、App Store、设置、虚拟机） ----------
       不在第一页也不在程序坞的 → 从别的页挪到第一页；第一页放不下时，把第一页靠后的其它 App 顺延到第二页开头（不丢图标）。
       标记 'homeFill' 只补一次：用户之后移走或移除，就不再补。 */
    if (!sys.store.get('homeFill', 0)) {
      sys.store.set('homeFill', 1);
      const REQ = NS.HOME_REQUIRED;
      if (!data.pages.length) data.pages.push([]);
      const p0 = data.pages[0], rows = sys.metrics.rows;
      const miss = REQ.filter(id => exists(id) && p0.indexOf(id) < 0 && data.dock.indexOf(id) < 0);
      if (miss.length) {
        data.pages.forEach((p, i) => { if (i) miss.forEach(id => { const k = p.indexOf(id); if (k >= 0) p.splice(k, 1); }); });
        miss.forEach(id => p0.push(id));
        const moved = [];
        for (let guard = 0; guard < 60; guard++) {
          const f = flow(p0, rows);
          if (!f.over.length) break;
          const victim = f.over.some(it => REQ.indexOf(it) >= 0) && f.placed.filter(pl => !isWidget(pl.it) && REQ.indexOf(pl.it) < 0).pop();
          if (!victim) { f.over.forEach(it => { p0.splice(p0.indexOf(it), 1); moved.push(it); }); break; }
          p0.splice(p0.indexOf(victim.it), 1); moved.unshift(victim.it);
        }
        if (moved.length) { if (!data.pages[1]) data.pages.push([]); data.pages[1] = moved.concat(data.pages[1]); }
        data.pages = data.pages.filter((p, i) => i === 0 || p.length);
        save();
      }
    }

    /* ---------- 壁纸 ---------- */
    function paintWall() {
      const wp = NS.wallpaper(settings.wallHome, { dark: settings.dark });
      wlImg.style.backgroundImage = 'url("' + wp.bg + '")';
      U.rasterBg(wlImg, wp.bg);          // 空闲时换成同尺寸位图：开关应用时壁纸缩放，WebKit 不用每帧重新渲染 SVG
      wallEl.classList.toggle('wl-darkened', !!(settings.dark && settings.wallDim));
      // 按壁纸顶部亮度决定主屏幕状态栏用黑字还是白字（iOS 也是这样）
      const img = new Image();
      img.onload = () => {
        try {
          // CPU 画布（willReadFrequently）：GPU 画布读回要等开机时整页的光栅化做完，Chrome 里主线程会卡住约 1 秒
          const c = document.createElement('canvas'); c.width = 40; c.height = 87;
          const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, 40, 87);
          const px = g.getImageData(4, 0, 32, 7).data; let L = 0;
          for (let i = 0; i < px.length; i += 4) L += (0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2]) / 255;
          L /= px.length / 4;
          const darkened = settings.dark && settings.wallDim ? 0.75 : 1;
          sys.state.homeSb = L * darkened > 0.66 ? 'dark' : 'light';
          sys.applyChrome && sys.applyChrome();
        } catch (e) { sys.state.homeSb = 'light'; }
      };
      img.src = wp.bg;
    }
    paintWall();
    sys.on('settings', ch => { if ('wallHome' in ch || 'dark' in ch || 'wallDim' in ch) paintWall(); if ('showSearch' in ch) updateDots(); });

    /* ---------- 网格排布 ---------- */
    function flow(items, rows) {
      const occ = []; for (let r = 0; r < rows; r++) occ.push([0, 0, 0, 0]);
      const placed = [], over = [];
      items.forEach(it => {
        let cw = 1, ch = 1;
        if (isWidget(it)) { const s = SIZE[it.split(':')[2]] || SIZE.s; cw = s[0]; ch = s[1]; }
        else if (!exists(it)) return;
        let done = false;
        for (let r = 0; r + ch <= rows && !done; r++) {
          for (let c = 0; c + cw <= 4 && !done; c++) {
            if (cw === 2 && c % 2) continue;
            let ok = true;
            for (let i = 0; i < ch && ok; i++) for (let j = 0; j < cw && ok; j++) if (occ[r + i][c + j]) ok = false;
            if (ok) {
              for (let i = 0; i < ch; i++) for (let j = 0; j < cw; j++) occ[r + i][c + j] = 1;
              placed.push({ it, r, c, cw, ch }); done = true;
            }
          }
        }
        if (!done) over.push(it);
      });
      return { placed, over };
    }
    function computeDisplay() {
      const rows = sys.metrics.rows;
      const out = [];
      let carry = [];
      data.pages.forEach((p, i) => {
        let items = carry.concat(p); carry = [];
        const f = flow(items, rows);
        out.push({ src: i, placed: f.placed });
        carry = f.over;
      });
      while (carry.length) { const f = flow(carry, rows); out.push({ src: -1, placed: f.placed }); if (!f.placed.length) break; carry = f.over; }
      return out.filter(p => p.placed.length || p.src === 0);
    }
    function cellRect(r, c, cw, ch) {
      const m = sys.metrics;
      const x0 = m.marginX + c * (m.icon + m.colGap), y0 = m.gridTop + r * m.rowPitch;
      if (cw === 1) return { x: x0, y: y0, w: m.icon, h: m.icon };
      const w = cw * m.icon + (cw - 1) * m.colGap + 6, hgt = ch === 4 ? (3 * m.rowPitch + m.icon + 6) : (w < 200 ? w : m.rowPitch + m.icon + 6);
      return { x: x0 - 3, y: y0 - 3, w, h: Math.min(hgt, (ch - 1) * m.rowPitch + m.icon + 6) };
    }
    function appHTML(id, size, cls) {
      const def = NS.app(id);
      return '<div class="hs-app ' + (cls || '') + '" data-app="' + id + '"><div class="hs-icon-wrap">' + NS.iconHTML(def.icon || id, size) +
        '<span class="hs-badge' + (badges[id] ? ' on' : '') + '">' + (badges[id] ? (badges[id] > 99 ? '99+' : badges[id]) : '') + '</span><button class="hs-del">' + NS.sf('minus', { size: 12, color: '#000', weight: 3 }) + '</button></div>' +
        '<div class="hs-label">' + U.esc(NS.shortName(def)) + '</div></div>';
    }
    function build() {
      const m = sys.metrics;
      displayPages = computeDisplay();
      track.innerHTML = '';
      pagesEls = [];
      // 今天视图
      const today = U.h('<div class="hs-page hs-today"></div>');
      track.appendChild(today); pagesEls.push(today);
      if (NS.todayView) extra.today = NS.todayView(sys, today);
      displayPages.forEach((p, pi) => {
        const pg = U.h('<div class="hs-page hs-grid" data-page="' + pi + '"></div>');
        p.placed.forEach(pl => {
          const rc = cellRect(pl.r, pl.c, pl.cw, pl.ch);
          let node;
          if (isWidget(pl.it)) {
            const [, kind, size] = pl.it.split(':');
            node = U.h('<div class="hs-widget hs-w-' + size + '" data-widget="' + kind + '" data-item="' + pl.it + '"><div class="hs-wbox"></div><div class="hs-label">' + U.esc((NS.widgets[kind] && NS.widgets[kind].label) || kind) + '</div><button class="hs-del">' + NS.sf('minus', { size: 12, color: '#000', weight: 3 }) + '</button></div>');
            Object.assign(node.style, { left: rc.x + 'px', top: rc.y + 'px', width: rc.w + 'px' });
            U.q('.hs-wbox', node).style.height = rc.h + 'px';
            const w = NS.widgets[kind];
            if (w) { try { w.render(U.q('.hs-wbox', node), sys, size); } catch (e) { console.error(e); } }
          } else {
            node = U.h(appHTML(pl.it, m.icon));
            Object.assign(node.style, { left: (rc.x - 10) + 'px', top: rc.y + 'px', width: (m.icon + 20) + 'px' });
          }
          node.setAttribute('data-r', pl.r); node.setAttribute('data-c', pl.c);
          pg.appendChild(node);
        });
        track.appendChild(pg); pagesEls.push(pg);
      });
      const lib = U.h('<div class="hs-page hs-library"></div>');
      track.appendChild(lib); pagesEls.push(lib);
      if (NS.appLibrary) extra.library = NS.appLibrary(sys, lib);
      // 程序坞
      dockIn.innerHTML = data.dock.filter(exists).map(id => appHTML(id, m.icon, 'hs-dock-app')).join('');
      const n = dockIn.children.length;
      Array.from(dockIn.children).forEach((a, i) => {
        const cx = m.marginX + (n === 4 ? i : i + (4 - n) / 2) * (m.icon + m.colGap) - 10;
        a.style.left = cx + 'px';
      });
      layoutChrome();
      idx = U.clamp(idx, 0, pagesEls.length - 1);
      place(-idx * m.w);
      updateDots();
      sys.emit('home-built');
    }
    function layoutChrome() {
      const m = sys.metrics;
      Object.assign(dock.style, { height: m.dockH + 'px', bottom: m.dockBottom + 'px' });
      Object.assign(searchWrap.style, { bottom: (m.dockBottom + m.dockH + 10) + 'px' });
      pagesEls.forEach(p => { p.style.width = m.w + 'px'; });
    }

    /* ---------- 翻页 ---------- */
    const pageCount = () => pagesEls.length;
    function place(v) {
      x = v;
      const m = sys.metrics, w = m.w;
      track.style.transform = 'translate3d(' + v + 'px,0,0)';
      const pos = -v / w; // 0 = 今天视图
      const last = pageCount() - 1;
      const edge = Math.max(U.clamp(1 - pos, 0, 1), U.clamp(pos - (last - 1), 0, 1)); // 靠近今天视图/资源库时 0→1
      wlBlur.style.opacity = edge;
      dock.style.opacity = 1 - edge;
      dock.style.transform = edge ? 'translate3d(0,' + (edge * 30) + 'px,0) scale(' + (1 - edge * 0.06) + ')' : '';
      searchWrap.style.opacity = 1 - edge;
      dock.style.pointerEvents = edge > 0.5 ? 'none' : '';
      paintDots(pos);
    }
    function goPage(i, v0) {
      const w = sys.metrics.w;
      i = U.clamp(i, 0, pageCount() - 1);
      idx = i;
      if (anim) anim.stop();
      return (anim = NS.spring({ from: x, to: -i * w, velocity: v0 || 0, response: 0.42, damping: 1, onUpdate: place, onDone: () => { el.classList.remove('hs-swiping'); } })).promise;
    }
    let dotsT = null;
    function updateDots() {
      const n = displayPages.length;
      dotsEl.innerHTML = '<i class="hs-dot-today">' + NS.sf('magnifyingglass', { size: 8, weight: 3.5 }) + '</i>' + '<i></i>'.repeat(n) + '<i class="hs-dot-lib">' + NS.sf('square-grid-2x2-fill', { size: 8 }) + '</i>';
      searchWrap.classList.toggle('hs-no-search', !settings.showSearch);
      paintDots(-x / sys.metrics.w);
    }
    function paintDots(pos) {
      U.qa('i', dotsEl).forEach((d, i) => d.classList.toggle('on', Math.round(pos) === i));
    }
    function showDots() {
      searchWrap.classList.add('hs-show-dots');
      clearTimeout(dotsT);
      dotsT = setTimeout(() => searchWrap.classList.remove('hs-show-dots'), 1400);
    }
    G.pan(el, {
      axis: 'x',
      filter: e => !el.classList.contains('hs-dragging-icon') && !(el.classList.contains('hs-editing') && e.target.closest('.hs-app, .hs-widget')) && !e.target.closest('.hs-dock, .ios-hscroll, .hs-noswipe, input, .ios-spot, .he-menu-wrap, .he-wsheet, .al-overlay'),
      start() { if (anim) anim.stop(); el.classList.add('hs-swiping'); showDots(); this.x0 = x; },
      move(p) {
        const w = sys.metrics.w, min = -(pageCount() - 1) * w;
        place(NS.rubberBand(this.x0 + p.dx, min, 0, w));
      },
      end(p) {
        const w = sys.metrics.w;
        let target = Math.round(-x / w);
        if (Math.abs(p.vx) > 300) target = Math.round(-this.x0 / w) - Math.sign(p.vx);
        target = U.clamp(target, 0, pageCount() - 1);
        const dist = Math.abs(-target * w - x) || 1;
        goPage(target, p.vx);
        showDots();
      }
    });
    U.on(dotsEl, 'click', 'i', (e, d) => goPage(Array.from(dotsEl.children).indexOf(d)));

    /* ---------- 点击图标打开应用 ---------- */
    U.on(el, 'click', '.hs-app', (e, a) => {
      if (el.classList.contains('hs-editing')) return;
      const id = a.getAttribute('data-app');
      sys.openApp(id, { fromEl: U.q('.ios-icon', a) });
    });
    U.on(el, 'click', '.hs-search-pill', () => { if (sys.spotlight) sys.spotlight.open(); });

    /* ---------- 动态图标刷新 ---------- */
    sys.on('second', () => { if (sys.state.mode === 'home' || sys.state.mode === 'lock') NS.refreshDynamicIcons(el); });
    sys.on('resize', () => build());

    /* ---------- 解锁/返回主屏幕时图标"飞入" ---------- */
    function flyIn(fromScale) {
      el.classList.remove('hs-fly');
      el.style.setProperty('--ios-hs-fly', fromScale || 1.12);
      void el.offsetWidth;
      el.classList.add('hs-fly');
      setTimeout(() => el.classList.remove('hs-fly'), 650);
    }

    sys.home = {
      el, wallEl, track, data, save, build, goPage, flyIn, showDots,
      get page() { return idx; }, get pages() { return pagesEls; }, get displayPages() { return displayPages; },
      firstPage() { return goPage(1); },
      iconEl(id) {
        const cur = pagesEls[idx];
        return (cur && U.q('.hs-app[data-app="' + id + '"] .ios-icon', cur)) || U.q('.hs-dock-app[data-app="' + id + '"] .ios-icon', dock) || null;
      },
      pageOfApp(id) { for (let i = 0; i < pagesEls.length; i++) if (U.q('.hs-app[data-app="' + id + '"]', pagesEls[i])) return i; return -1; },
      setData(d) { Object.assign(data, d); save(); build(); },
      /* 图标角标：setBadge(appId, 数字或 0) */
      setBadge(id, n) {
        n = Math.max(0, n | 0);
        if (n) badges[id] = n; else delete badges[id];
        sys.store.set('badges', badges);
        U.qa('.hs-app[data-app="' + id + '"] .hs-badge', el).forEach(b => { b.classList.toggle('on', !!n); b.textContent = n ? (n > 99 ? '99+' : n) : ''; });
        sys.emit('badge', { id, n });
      },
      badge: id => badges[id] || 0,
      flow, cellRect, isWidget, appHTML,
      /* 编辑模式：把显示页固定成数据页（溢出的已经挪到下一页） */
      normalize() { data.pages = displayPages.map(p => p.placed.map(pl => pl.it)); if (!data.pages.length) data.pages = [[]]; },
      /* 只重新排布某一页里已有的节点（拖动排序时用，带过渡） */
      relayout(pi, skipEl) {
        const pg = pagesEls[pi + 1]; if (!pg) return [];
        const f = flow(data.pages[pi] || [], sys.metrics.rows);
        const m = sys.metrics;
        f.placed.forEach(pl => {
          const node = isWidget(pl.it) ? U.q('[data-item="' + pl.it + '"]', pg) : U.q('.hs-app[data-app="' + pl.it + '"]', pg);
          if (!node || node === skipEl) return;
          const rc = cellRect(pl.r, pl.c, pl.cw, pl.ch);
          node.style.left = (isWidget(pl.it) ? rc.x : rc.x - 10) + 'px'; node.style.top = rc.y + 'px';
        });
        return f.over;
      },
      get dataPages() { return data.pages; }, get dock() { return data.dock; }
    };
    build();
    sys.fsReady.then(() => { if (sys.state.mode !== 'app') build(); });
  };
})();
