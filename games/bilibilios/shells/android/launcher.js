/* ===========================================================
   Android · launcher.js —— Pixel 启动器
   一览小组件 / 多页图标网格 / 程序坞 / 搜索胶囊 / 应用抽屉（字母排序 + 搜索）
   长按菜单 / 图标拖动 / 小组件 / 进入动画
   =========================================================== */
(function () {
  'use strict';
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.android = OSSim.ns.android || {};
  NS.mods = NS.mods || {};
  const { h, q, qa, esc, clamp, lerp, fmtDate } = OSSim.u;

  NS.mods.launcher = function (sys) {
    const { ctx, S, art, ic, ui, EASE, tween } = sys;
    const L = sys.layers;
    L.home.innerHTML =
      '<div class="a-home">' +
        '<div class="hm-pages"><div class="hm-track"></div></div>' +
        '<div class="hm-dots"></div>' +
        '<div class="hm-dock"></div>' +
        '<div class="hm-search"><div class="hs-pill rp" data-a="search">' + ic('search', 'hs-g') + '<span class="hs-ph">搜索</span>' +
          '<button class="hs-b rp" data-a="mic" aria-label="语音搜索">' + ic('mic') + '</button><button class="hs-b rp" data-a="lens" aria-label="以图搜索">' + ic('center_focus_weak') + '</button></div></div>' +
      '</div>' +
      '<div class="a-drawer"><div class="dr-bg"></div><div class="dr-in">' +
        '<div class="dr-top"><div class="m-search dr-sb">' + ic('search') + '<input type="text" placeholder="搜索应用" spellcheck="false"><button class="m-icbtn rp dr-x hidden">' + ic('close') + '</button></div></div>' +
        '<div class="dr-list"><div class="dr-sugg"></div><div class="dr-div"></div><div class="dr-grid"></div><div class="dr-res"></div></div>' +
      '</div></div>' +
      '<div class="hm-drop"><div class="dz" data-z="remove">' + ic('close', 's20') + '移除</div><div class="dz" data-z="uninstall">' + ic('delete', 's20') + '卸载</div><div class="dz" data-z="info">' + ic('info', 's20') + '应用信息</div></div>';
    const home = q('.a-home', L.home), track = q('.hm-track', L.home), pagesEl = q('.hm-pages', L.home);
    const dotsEl = q('.hm-dots', L.home), dock = q('.hm-dock', L.home);
    const drawer = q('.a-drawer', L.home), drIn = q('.dr-in', drawer), drList = q('.dr-list', drawer), drInput = q('.dr-sb input', drawer);
    const dropBar = q('.hm-drop', L.home);

    /* ---------- 布局数据 ---------- */
    const cols = () => (S.gridCols === 5 ? 5 : 4);
    let rows = 5, page = 0, pageX = 0, drawerP = 0;
    function defaultLayout() {
      metrics();   // 先按当前屏幕算出排得下几行
      // 第一页排满：一览 + 时钟/天气小组件 + 文档/表格/幻灯片/文件（倒数第二行）+ 应用商店/相册/虚拟机/设置（最后一行），
      // 浏览器、相机在底栏。排得下 6 行时小组件下面再放一行常用应用（不留空行）；只排得下 4 行时小组件放第二页、第一页放三行应用
      const A = (id, x, y) => ({ t: 'a', id, x, y }), Wg = (w, x, y) => ({ t: 'w', w, x, y, sw: 2, sh: 2 });
      const more = ['weather', 'calendar', 'clock', 'calculator'], small = rows < 5;
      const p0 = [{ t: 'w', w: 'glance', x: 0, y: 0, sw: 4, sh: 1 }], p1 = [];
      (small ? p1 : p0).push(Wg('clock', 0, small ? 0 : 1), Wg('wx', 2, small ? 0 : 1));
      ['gdoc', 'gsheet', 'gslides', 'files'].forEach((id, i) => p0.push(A(id, i, 98)));
      ['store', 'photos', 'vm', 'settings'].forEach((id, i) => p0.push(A(id, i, 99)));
      const extraY = small ? 1 : rows >= 6 ? rows - 3 : -1, extra = extraY >= 0 ? more : [];
      extra.forEach((id, i) => p0.push(A(id, i, extraY)));
      more.filter(id => extra.indexOf(id) < 0).concat(['notes', 'recorder', 'contacts']).forEach((id, i) => p1.push(A(id, i % 4, (small ? 2 : 0) + Math.floor(i / 4))));
      return { pages: [p0, p1], dock: ['phone', 'messages', 'browser', 'camera'] };
    }
    const freshHome = !ctx.store.get('home', null);   // 新存档：默认布局已经是"排满"的，不需要迁移
    let lay = ctx.store.get('home', null) || defaultLayout();
    const saveLay = () => ctx.store.set('home', lay);

    function metrics() {
      const W = sys.W(), H = sys.H(), SB = sys.SB(), NB = sys.NB();
      const searchH = H < 700 ? 46 : 52, searchB = NB + (H < 700 ? 8 : 14);
      const dockH = H < 700 ? 74 : 86;
      const dockY = H - searchB - searchH - dockH - (H < 700 ? 2 : 8);
      const dotsY = dockY - 18;
      const top = SB + 6, bottom = dotsY - 6;
      rows = clamp(Math.floor((bottom - top) / (H < 700 ? 96 : 108)), 4, 6);
      const cw = (W - 16) / cols(), ch = (bottom - top) / rows;
      return { W, H, SB, NB, searchH, searchB, dockH, dockY, dotsY, top, bottom, cw, ch, padX: 8 };
    }
    let M = metrics();

    /* ---------- 一次性迁移：老存档的主屏幕上没有"虚拟机" → 放到第一页 ----------
       优先放第一页倒数第二行最左边，其次第一页任意空位；第一页满了放进程序坞；程序坞也满了就占第一页最后一个应用的位置，
       原来那个应用挪到第二页（不丢图标）。标记 'vmHome' 只补一次：用户之后移走/移除就不再补。 */
    if (!ctx.store.get('vmHome', 0)) {
      ctx.store.set('vmHome', 1);
      if (sys.app('vm') && !inLayout('vm')) {
        normalize();
        const freeCell = (pg, prefer) => {
          const occ = new Set();
          pg.forEach(it => { for (let yy = 0; yy < (it.sh || 1); yy++) for (let xx = 0; xx < (it.sw || 1); xx++) occ.add((it.x + xx) + ',' + (it.y + yy)); });
          const ok = (x, y) => x >= 0 && y >= 0 && x < cols() && y < rows && !occ.has(x + ',' + y);
          if (prefer && ok(prefer[0], prefer[1])) return prefer;
          for (let y = rows - 1; y >= 0; y--) for (let x = 0; x < cols(); x++) if (ok(x, y)) return [x, y];
          return null;
        };
        if (!lay.pages.length) lay.pages.push([]);
        const p0 = lay.pages[0], c = freeCell(p0, [0, rows - 2]);
        if (c) p0.push({ t: 'a', id: 'vm', x: c[0], y: c[1] });
        else if (lay.dock.length < 5) lay.dock.push('vm');
        else {
          const lastIt = p0.filter(it => it.t !== 'w').sort((a, b) => (a.y - b.y) || (a.x - b.x)).pop();
          if (lastIt) {
            let pi = 1, c2 = null;
            for (; pi < lay.pages.length && !(c2 = freeCell(lay.pages[pi])); pi++);
            if (!c2) { lay.pages.push([]); pi = lay.pages.length - 1; c2 = freeCell(lay.pages[pi]) || [0, 0]; }
            p0.push({ t: 'a', id: 'vm', x: lastIt.x, y: lastIt.y });
            lastIt.x = c2[0]; lastIt.y = c2[1];
            p0.splice(p0.indexOf(lastIt), 1); lay.pages[pi].push(lastIt);
          } else p0.push({ t: 'a', id: 'vm', x: 0, y: 0 });
        }
        saveLay();
      }
    }
    /* ---------- 一次性迁移：第一页排满 ----------
       1) 时钟/天气小组件在别的页、第一页第 2~3 行空着 → 挪到第一页；
       2) 浏览器、相机、文档、表格、幻灯片、文件、应用商店、相册、虚拟机、设置 不在第一页/程序坞（也不在文件夹里）→ 放进第一页空位
          （从下往上找）；没有空位就把第一页靠后的其它应用挪到后面的页（不丢图标），再不行放进程序坞。
       标记 'homeFill' 只补一次：用户之后移走/移除就不再补。 */
    if (!ctx.store.get('homeFill', 0) && freshHome) ctx.store.set('homeFill', 1);
    if (!ctx.store.get('homeFill', 0)) {
      ctx.store.set('homeFill', 1);
      normalize();
      if (!lay.pages.length) lay.pages.push([]);
      const p0 = lay.pages[0];
      const occ = pg => { const o = new Set(); pg.forEach(it => { for (let yy = 0; yy < (it.sh || 1); yy++) for (let xx = 0; xx < (it.sw || 1); xx++) o.add((it.x + xx) + ',' + (it.y + yy)); }); return o; };
      const areaFree = (pg, x, y, sw, sh) => { const o = occ(pg); for (let yy = 0; yy < sh; yy++) for (let xx = 0; xx < sw; xx++) if (x + xx >= cols() || y + yy >= rows || o.has((x + xx) + ',' + (y + yy))) return false; return true; };
      const freeCell = pg => { const o = occ(pg); for (let y = rows - 1; y >= 0; y--) for (let x = 0; x < cols(); x++) if (!o.has(x + ',' + y)) return [x, y]; return null; };
      const toLaterPage = it => {
        let pi = 1, c = null;
        for (; pi < lay.pages.length && !(c = freeCell(lay.pages[pi])); pi++);
        if (!c) { lay.pages.push([]); pi = lay.pages.length - 1; c = [0, 0]; }
        it.x = c[0]; it.y = c[1]; lay.pages[pi].push(it);
      };
      let changed = false;
      [['clock', 0], ['wx', 2]].forEach(([w, x]) => {
        if (p0.some(it => it.t === 'w' && it.w === w)) return;
        let src = null, from = null;
        lay.pages.forEach((p, i) => { if (i && !src) { const it = p.find(t => t.t === 'w' && t.w === w); if (it) { src = it; from = p; } } });
        if (src && areaFree(p0, x, 1, 2, 2)) { from.splice(from.indexOf(src), 1); src.x = x; src.y = 1; p0.push(src); changed = true; }
      });
      const REQ = ['browser', 'camera', 'gdoc', 'gsheet', 'gslides', 'files', 'store', 'photos', 'vm', 'settings'];
      const inFolder = id => lay.pages.some(p => p.some(it => it.t === 'f' && it.apps.includes(id)));
      REQ.forEach(id => {
        if (!sys.app(id) || lay.dock.includes(id) || p0.some(it => it.t === 'a' && it.id === id) || inFolder(id)) return;
        lay.pages.forEach((p, i) => { if (i) for (let k = p.length - 1; k >= 0; k--) if (p[k].t === 'a' && p[k].id === id) p.splice(k, 1); });
        let c = freeCell(p0);
        if (!c) {
          const victim = p0.filter(it => it.t === 'a' && REQ.indexOf(it.id) < 0).sort((a, b) => (a.y - b.y) || (a.x - b.x)).pop();
          if (victim) { c = [victim.x, victim.y]; p0.splice(p0.indexOf(victim), 1); toLaterPage(victim); }
        }
        if (c) p0.push({ t: 'a', id, x: c[0], y: c[1] });
        else if (lay.dock.length < 5) lay.dock.push(id);
        else toLaterPage({ t: 'a', id });
        changed = true;
      });
      if (changed) { lay.pages = lay.pages.filter((p, i) => i === 0 || p.length); saveLay(); }
    }

    /* ---------- 渲染 ---------- */
    function appTile(id, inDock) {
      const a = sys.app(id); if (!a) return '';
      return '<div class="hm-app" data-app="' + esc(id) + '">' + '<div class="hm-ic">' + art.appIcon(a.icon || id, S.themedIcons) + '</div>' + (inDock ? '' : '<div class="hm-lb">' + esc(a.name) + '</div>') + '</div>';
    }
    function folderTile(f) {
      return '<div class="hm-app hm-fold"><div class="hm-ic"><div class="fd-ic">' + f.apps.slice(0, 4).map(id => { const a = sys.app(id); return a ? '<i>' + art.appIcon(a.icon || id, S.themedIcons) + '</i>' : ''; }).join('') + '</div></div><div class="hm-lb">' + esc(f.name || '文件夹') + '</div></div>';
    }
    function widgetHtml(w) {
      if (w.w === 'glance') return '<div class="hm-glance"></div>';
      if (w.w === 'clock') return '<div class="wg-clock rp"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="48" class="cf"/>' +
        Array.from({ length: 12 }, (_, i) => { const a = i * Math.PI / 6; return '<circle cx="' + (50 + 39 * Math.sin(a)).toFixed(2) + '" cy="' + (50 - 39 * Math.cos(a)).toFixed(2) + '" r="' + (i % 3 ? 1.6 : 2.6) + '" class="tk"/>'; }).join('') +
        '<line x1="50" y1="50" x2="50" y2="26" class="hh"/><line x1="50" y1="50" x2="50" y2="16" class="mh"/><line x1="50" y1="56" x2="50" y2="14" class="sh"/><circle cx="50" cy="50" r="3.5" class="ct"/></svg></div>';
      if (w.w === 'wx') return '<div class="wg-wx rp"></div>';
      if (w.w === 'dclock') return '<div class="wg-dclock rp"></div>';
      return '';
    }
    function cellRect(x, y, sw, sh) { return { left: M.padX + x * M.cw, top: M.top + y * M.ch, width: (sw || 1) * M.cw, height: (sh || 1) * M.ch }; }
    function normalize() {
      // 默认布局里 y=99 表示“最后一行”、y=98 表示“倒数第二行”；超出当前行数或重叠的条目挪到空位；
      // 这一页实在放不下（屏幕矮、行数少）就顺延到下一页（没有就新建一页），不叠在别的图标上
      for (let pi = 0; pi < lay.pages.length; pi++) {
        const pg = lay.pages[pi];
        const occ = new Set();
        const mark = it => { for (let yy = 0; yy < (it.sh || 1); yy++) for (let xx = 0; xx < (it.sw || 1); xx++) occ.add((it.x + xx) + ',' + (it.y + yy)); };
        const fits = (it, x, y) => {
          if (x < 0 || y < 0 || x + (it.sw || 1) > cols() || y + (it.sh || 1) > rows) return false;
          for (let yy = 0; yy < (it.sh || 1); yy++) for (let xx = 0; xx < (it.sw || 1); xx++) if (occ.has((x + xx) + ',' + (y + yy))) return false;
          return true;
        };
        const later = [];
        pg.forEach(it => { if (it.w === 'glance') { it.sw = cols(); it.x = 0; } if (it.y !== 99 && fits(it, it.x, it.y)) mark(it); else later.push(it); });
        later.forEach(it => {
          if (it.y === 99 && fits(it, it.x, rows - 1)) { it.y = rows - 1; mark(it); return; }
          if (it.y === 98 && fits(it, it.x, rows - 2)) { it.y = rows - 2; mark(it); return; }
          for (let y = rows - 1; y >= 0; y--) for (let x = 0; x < cols(); x++) if (fits(it, x, y)) { it.x = x; it.y = y; mark(it); return; }
          if ((it.sh || 1) > rows || (it.sw || 1) > cols()) { it.x = 0; it.y = 0; return; }   // 哪一页都放不下的超大小组件：保持原样
          pg.splice(pg.indexOf(it), 1);
          if (!lay.pages[pi + 1]) lay.pages.push([]);
          it.x = -1; it.y = -1;
          lay.pages[pi + 1].push(it);
        });
      }
    }
    function render() {
      M = metrics();
      home.classList.toggle('g5', cols() === 5);
      normalize();
      const W = M.W;
      track.innerHTML = lay.pages.map((pg, pi) => '<div class="hm-page" style="left:' + (pi * W) + 'px">' + pg.map((it, ii) => {
        const r = cellRect(it.x, it.y, it.sw, it.sh);
        const st = 'left:' + r.left + 'px;top:' + r.top + 'px;width:' + r.width + 'px;height:' + r.height + 'px';
        if (it.t === 'w') return '<div class="hm-cell wg" data-p="' + pi + '" data-i="' + ii + '" data-w="' + it.w + '" style="' + st + '">' + widgetHtml(it) + '</div>';
        if (it.t === 'f') return '<div class="hm-cell fd" data-p="' + pi + '" data-i="' + ii + '" style="' + st + '">' + folderTile(it) + '</div>';
        return '<div class="hm-cell" data-p="' + pi + '" data-i="' + ii + '" style="' + st + '">' + appTile(it.id) + '</div>';
      }).join('') + '</div>').join('');
      dock.style.top = M.dockY + 'px'; dock.style.height = M.dockH + 'px';
      dock.innerHTML = lay.dock.map((id, i) => '<div class="hm-cell dk" data-d="' + i + '">' + appTile(id, true) + '</div>').join('');
      dotsEl.style.top = M.dotsY + 'px';
      dotsEl.innerHTML = lay.pages.length > 1 ? lay.pages.map((_, i) => '<i class="' + (i === page ? 'on' : '') + '"></i>').join('') : '';
      const sp = q('.hm-search', L.home); sp.style.bottom = M.searchB + 'px'; sp.style.height = M.searchH + 'px';
      setPage(page, false);
      renderGlance(); renderWidgets();
    }
    function renderGlance() {
      const g = q('.hm-glance', track); if (!g) return;
      const d = new Date(), w = sys.weather();
      g.innerHTML = '<div class="gl-row"><span class="gl-date rp" data-a="cal">' + (d.getMonth() + 1) + '月' + d.getDate() + '日' + OSSim.u.WD_S[d.getDay()] + '</span>' +
        '<span class="gl-wx rp" data-a="wx">' + ic(w.icon, 'wx-' + w.kind) + '<span>' + w.temp + '°C</span></span></div>';
    }
    function renderWidgets() {
      const d = new Date();
      qa('.wg-clock', track).forEach(el => {
        const sec = d.getSeconds(), min = d.getMinutes() + sec / 60, hr = (d.getHours() % 12) + min / 60;
        q('.hh', el).setAttribute('transform', 'rotate(' + hr * 30 + ' 50 50)');
        q('.mh', el).setAttribute('transform', 'rotate(' + min * 6 + ' 50 50)');
        q('.sh', el).setAttribute('transform', 'rotate(' + sec * 6 + ' 50 50)');
      });
      qa('.wg-wx', track).forEach(el => {
        const w = sys.weather();
        if (el._k === w.temp + w.text) return; el._k = w.temp + w.text;
        el.innerHTML = '<div class="wx-t">' + w.temp + '°</div>' + ic(w.icon, 'wx-i wx-' + w.kind) + '<div class="wx-d">' + esc(w.text) + '</div><div class="wx-r">' + w.hi + '° / ' + w.lo + '°</div>';
      });
      qa('.wg-dclock', track).forEach(el => { el.innerHTML = '<div class="dc-t tnum">' + sys.fmtTime(d) + '</div><div class="dc-d">' + (d.getMonth() + 1) + '月' + d.getDate() + '日 ' + OSSim.u.WD_L[d.getDay()] + '</div>'; });
    }
    sys.on('second', d => { if (sys.state === 'home' || sys.state === 'lock') renderWidgets(); });
    sys.on('minute', () => { renderGlance(); renderDrawerIcons(false); });
    sys.on('set:themedIcons', () => { render(); renderDrawer(); });
    sys.on('set:gridCols', () => render());
    // 应用安装 / 卸载
    sys.on('apps', ev => {
      const id = 'sa:' + ev.id;
      if (ev.installed) { if (!inLayout(id)) addToHome(id); }
      else purge(id);
      renderDrawer(); render();
    });
    function inLayout(id) { return lay.dock.includes(id) || lay.pages.some(pg => pg.some(it => it.id === id || (it.t === 'f' && it.apps.includes(id)))); }
    function purge(id) {
      lay.dock = lay.dock.filter(x => x !== id);
      lay.pages.forEach(pg => {
        for (let i = pg.length - 1; i >= 0; i--) {
          const it = pg[i];
          if (it.id === id) pg.splice(i, 1);
          else if (it.t === 'f') { it.apps = it.apps.filter(x => x !== id); dissolve(pg, it); }
        }
      });
      cleanPages(); saveLay();
    }
    function dissolve(pg, f) {
      if (f.apps.length > 1) return;
      const i = pg.indexOf(f); if (i < 0) return;
      if (f.apps.length === 1) pg.splice(i, 1, { t: 'a', id: f.apps[0], x: f.x, y: f.y }); else pg.splice(i, 1);
    }
    sys.on('set:nav', render);
    sys.on('resize', () => { render(); renderDrawer(); setDrawer(drawerP, false); });

    /* ---------- 分页 ---------- */
    function setPage(i, anim) {
      page = clamp(i, 0, lay.pages.length - 1);
      const to = -page * M.W;
      if (anim) { const from = pageX; tween(380, EASE.dec, k => { pageX = lerp(from, to, k); track.style.transform = 'translateX(' + pageX + 'px)'; }); }
      else { pageX = to; track.style.transform = 'translateX(' + pageX + 'px)'; }
      qa('i', dotsEl).forEach((d, j) => d.classList.toggle('on', j === page));
    }

    /* ---------- 应用抽屉 ---------- */
    const DCOLS = () => sys.W() < 380 ? 4 : 5;
    function sorted() { return sys.apps.filter(a => !a.hidden).sort((a, b) => (a.py || a.id).localeCompare(b.py || b.id)); }
    function renderDrawer() {
      const cols = DCOLS();
      drawer.style.setProperty('--dcols', cols);
      const used = (ctx.store.get('usage', null) || {});
      const sugg = sorted().slice().sort((a, b) => (used[b.id] || 0) - (used[a.id] || 0) || (a.py || '').localeCompare(b.py || '')).slice(0, cols);
      q('.dr-sugg', drawer).innerHTML = sugg.map(a => appTile(a.id)).join('');
      q('.dr-grid', drawer).innerHTML = sorted().map(a => appTile(a.id)).join('');
      q('.dr-top', drawer).style.paddingTop = (sys.SB() + 8) + 'px';
    }
    function renderDrawerIcons() { if (drawerP > 0) qa('.hm-app[data-app="calendar"] .hm-ic', drawer).forEach(el => { el.innerHTML = art.appIcon('calendar', S.themedIcons); }); }
    function setDrawer(p, anim, cb) {
      const from = drawerP;
      const apply = v => {
        drawerP = v;
        const H = sys.H();
        drawer.style.visibility = v > 0.001 ? 'visible' : 'hidden';
        drIn.style.transform = 'translateY(' + ((1 - v) * H * .32) + 'px)';
        drIn.style.opacity = clamp(v * 1.6 - .2, 0, 1);
        q('.dr-bg', drawer).style.opacity = v;
        home.style.opacity = 1 - clamp(v * 1.4, 0, 1);
        home.style.transform = 'translateY(' + (-v * 40) + 'px) scale(' + (1 - v * .04) + ')';
        L.wall.style.filter = v > 0.01 ? 'brightness(' + (1 - v * .15) + ')' : '';
      };
      if (anim) return tween(anim === true ? 380 : anim, EASE.dec, k => apply(lerp(from, p, k))).promise.then(() => { sys.updateBars(); cb && cb(); });
      apply(p); sys.updateBars(); cb && cb();
    }
    function openDrawer(focus) { renderDrawer(); drList.scrollTop = 0; setDrawer(1, true, () => { if (focus) drInput.focus(); }); }
    function closeDrawer(anim) {
      drInput.blur(); drInput.value = ''; filter('');
      return setDrawer(0, anim === false ? false : true);
    }
    sys.drawerOpen = () => drawerP > .5;
    let unDrawerBack = null;
    const watchDrawerBack = () => {
      if (drawerP > .5 && !unDrawerBack) unDrawerBack = 1;
      if (drawerP <= .5) unDrawerBack = null;
    };
    function filter(text) {
      const t = text.trim().toLowerCase();
      q('.dr-x', drawer).classList.toggle('hidden', !t);
      const res = q('.dr-res', drawer);
      qa('.dr-sugg, .dr-div, .dr-grid', drawer).forEach(e => e.classList.toggle('hidden', !!t));
      if (!t) { res.innerHTML = ''; return; }
      const m = sorted().filter(a => a.name.toLowerCase().includes(t) || (a.py || '').includes(t) || (a.kw || '').includes(t));
      res.innerHTML = (m.length ? '<div class="dr-rh">应用</div><div class="dr-grid">' + m.map(a => appTile(a.id)).join('') + '</div>' : '<div class="dr-none">没有找到应用</div>') +
        '<div class="dr-rh">网页</div><div class="dr-web rp" data-q="' + esc(text) + '">' + ic('search') + '<span>在浏览器中搜索“' + esc(text) + '”</span>' + ic('arrow_outward', 's20') + '</div>';
    }
    drInput.addEventListener('input', () => filter(drInput.value));
    drInput.addEventListener('keydown', e => { if (e.key === 'Enter' && drInput.value.trim()) { const v = drInput.value; closeDrawer(false); sys.openApp('browser', { args: { q: v } }); } });
    q('.dr-x', drawer).addEventListener('click', () => { drInput.value = ''; filter(''); drInput.focus(); });
    drawer.addEventListener('click', e => {
      const w = e.target.closest('.dr-web'); if (w) { closeDrawer(false); sys.openApp('browser', { args: { q: w.dataset.q } }); }
    });

    /* ---------- 图标位置（给打开/关闭动画用） ---------- */
    sys.launcherIcon = function (id) {
      let el = null;
      const fo = q('.hm-fov', L.ovl);
      if (fo) el = q('.hm-app[data-app="' + id + '"] .a-ic-wrap', fo);
      if (!el) { const pg = track.children[page]; const f = pg && qa('.hm-cell.fd', pg).find(c => { const it = lay.pages[+c.dataset.p][+c.dataset.i]; return it && it.apps.includes(id); }); if (f) el = q('.fd-ic', f); }
      if (el) return sys.rect(el);
      if (drawerP > .5) el = q('.dr-grid .hm-app[data-app="' + id + '"] .a-ic-wrap', drawer) || q('.dr-sugg .hm-app[data-app="' + id + '"] .a-ic-wrap', drawer);
      if (!el) el = q('.hm-dock .hm-app[data-app="' + id + '"] .a-ic-wrap', L.home);
      if (!el) { const pg = track.children[page]; if (pg) el = q('.hm-app[data-app="' + id + '"] .a-ic-wrap', pg); }
      if (!el) return null;
      const r = sys.rect(el);
      if (drawerP > .5) return r;
      // 抽屉关闭时 transform 可能还没恢复，按最终位置算
      return r;
    };
    sys.launcherBack = function (check) {
      const pop = q('.hm-pop', L.ovl);
      if (check) return !!pop || drawerP > .5;
      if (pop) { closePop(); return true; }
      if (drawerP > .5) { closeDrawer(); return true; }
      return false;
    };
    sys.on('home-press', () => { if (drawerP > .5) closeDrawer(); else if (page !== 0) setPage(0, true); });
    sys.on('home-enter', () => { if (drawerP > 0 && drawerP < 1) setDrawer(0, false); });
    sys.on('state', st => { if (st === 'app' && drawerP > 0) setTimeout(() => { if (sys.state === 'app') closeDrawer(false); }, 480); });

    /* 系统底部上滑（主屏幕状态）：抽屉 / 停住 → 最近任务 */
    sys.launcherGesture = function (ph, dy, a, g) {
      const H = sys.H();
      if (ph === 'start') { g.d0 = drawerP; return; }
      if (ph === 'move') {
        if (g.d0 > .5) return setDrawer(clamp(1 - Math.abs(dy) / (H * .5), 0, 1));
        setDrawer(clamp(-dy / (H * .5), 0, 1));
        return;
      }
      if (ph === 'end') {
        if (g.d0 > .5) { if (Math.abs(dy) > 60 || Math.abs(a) > .4) closeDrawer(); else setDrawer(1, true); return; }
        if (-dy > H * .12 || a < -.4) openDrawer(); else setDrawer(0, true);
      }
    };

    /* ---------- 主屏幕触摸 ---------- */
    let pop = null;
    function closePop() {
      if (!pop) return;
      const p = pop; pop = null;
      if (p._catcher) p._catcher.remove();
      if (p._unback) p._unback();
      p.classList.add('out'); setTimeout(() => p.remove(), 160);
    }
    function popAt(html, x, y, anchorRect) {
      closePop();
      const el = h('<div class="hm-pop a-modal">' + html + '</div>');
      L.ovl.appendChild(el);
      const W = sys.W(), H = sys.H(), w = el.offsetWidth, hh = el.offsetHeight;
      let px, py;
      if (anchorRect) {
        px = clamp(anchorRect.x + anchorRect.w / 2 - w / 2, 12, W - w - 12);
        py = anchorRect.y - hh - 6; if (py < sys.SB() + 8) py = anchorRect.y + anchorRect.h + 4;
        el.style.transformOrigin = (anchorRect.x + anchorRect.w / 2 - px) + 'px ' + (py < anchorRect.y ? '100%' : '0');
      } else { px = clamp(x - w / 2, 12, W - w - 12); py = clamp(y - hh - 8, sys.SB() + 8, H - hh - 12); el.style.transformOrigin = (x - px) + 'px 100%'; }
      el.style.left = px + 'px'; el.style.top = py + 'px';
      pop = el;
      el._unback = sys.pushBack(closePop);
      const catcher = h('<div class="hm-catch a-modal"></div>');
      L.ovl.insertBefore(catcher, el);
      catcher.addEventListener('pointerdown', e => { e.stopPropagation(); closePop(); });
      el._catcher = catcher;
      return el;
    }

    function homeMenu(x, y) {
      const el = popAt('<div class="hp-it rp" data-a="style">' + ic('palette') + '壁纸和样式</div><div class="hp-it rp" data-a="widgets">' + ic('widgets') + '小组件</div><div class="hp-it rp" data-a="hset">' + ic('settings') + '主屏幕设置</div>', x, y);
      el.addEventListener('click', e => {
        const it = e.target.closest('[data-a]'); if (!it) return;
        closePop();
        const a = it.dataset.a;
        if (a === 'style') sys.openApp('settings', { args: { page: 'wallpaper' }, from: null });
        else if (a === 'widgets') widgetPicker();
        else if (a === 'hset') homeSettings();
      });
    }
    function iconMenu(id, cellEl, src) {
      const a = sys.app(id); if (!a) return;
      const r = sys.rect(q('.a-ic-wrap', cellEl) || cellEl);
      const sc = (a.shortcuts || []).slice(0, 4);
      const el = popAt((sc.length ? '<div class="ip-sc">' + sc.map((s, i) => '<div class="hp-it rp" data-s="' + i + '">' + '<span class="ip-ic">' + ic(s.icon, 's20') + '</span>' + esc(s.label) + '</div>').join('') + '</div>' : '') +
        '<div class="ip-sys"><div class="ip-b rp" data-a="info">' + ic('info', 's20') + '<span>应用信息</span></div>' +
        (src === 'home' ? '<div class="ip-b rp" data-a="remove">' + ic('close', 's20') + '<span>移除</span></div>' : '<div class="ip-b rp" data-a="add">' + ic('add', 's20') + '<span>添加到主屏幕</span></div>') +
        (a.store ? '<div class="ip-b rp" data-a="uninst">' + ic('delete', 's20') + '<span>卸载</span></div>' : '') + '</div>', 0, 0, r);
      el.addEventListener('click', e => {
        const s = e.target.closest('[data-s]'), b = e.target.closest('[data-a]');
        closePop();
        if (s) { const it = sc[+s.dataset.s]; sys.openApp(id, { args: it.args }); }
        else if (b && b.dataset.a === 'info') sys.openApp('settings', { args: { page: 'appinfo', app: id }, from: null });
        else if (b && b.dataset.a === 'remove') removeItem(cellEl);
        else if (b && b.dataset.a === 'add') { addToHome(id); sys.toast('已添加到主屏幕'); }
        else if (b && b.dataset.a === 'uninst') sys.uninstall(id);
      });
    }
    function removeItem(cellEl) {
      if (cellEl.dataset.d != null) { lay.dock.splice(+cellEl.dataset.d, 1); }
      else { const pg = lay.pages[+cellEl.dataset.p]; pg.splice(+cellEl.dataset.i, 1); }
      cleanPages(); saveLay(); render();
    }
    function cleanPages() { lay.pages = lay.pages.filter((pg, i) => i === 0 || pg.length); if (page >= lay.pages.length) page = lay.pages.length - 1; }
    function freeCell(pg, sw, sh) {
      const occ = new Set();
      pg.forEach(it => { for (let yy = 0; yy < (it.sh || 1); yy++) for (let xx = 0; xx < (it.sw || 1); xx++) occ.add((it.x + xx) + ',' + (it.y + yy)); });
      for (let y = 0; y <= rows - (sh || 1); y++) for (let x = 0; x <= cols() - (sw || 1); x++) {
        let ok = true; for (let yy = 0; yy < (sh || 1) && ok; yy++) for (let xx = 0; xx < (sw || 1); xx++) if (occ.has((x + xx) + ',' + (y + yy))) { ok = false; break; }
        if (ok) return { x, y };
      }
      return null;
    }
    function addToHome(id, w) {
      const item = w ? { t: 'w', w: w.id, sw: w.sw, sh: w.sh } : { t: 'a', id };
      for (let i = 0; i < lay.pages.length; i++) {
        const c = freeCell(lay.pages[i], item.sw, item.sh);
        if (c) { Object.assign(item, c); lay.pages[i].push(item); saveLay(); render(); setPage(i, true); return; }
      }
      lay.pages.push([Object.assign(item, { x: 0, y: 0 })]); saveLay(); render(); setPage(lay.pages.length - 1, true);
    }

    /* 小组件选择器 */
    const WIDGETS = [
      { id: 'clock', name: '指针时钟', app: '时钟', sw: 2, sh: 2 },
      { id: 'dclock', name: '数字时钟', app: '时钟', sw: 4, sh: 1 },
      { id: 'wx', name: '天气', app: '天气', sw: 2, sh: 2 }
    ];
    function widgetPicker() {
      const box = h('<div class="wp"><div class="wp-h">小组件</div><div class="wp-sub">按住小组件即可将其移到主屏幕上，这里点按“添加”。</div>' +
        WIDGETS.map(w => '<div class="wp-it"><div class="wp-pv wpv-' + w.id + '">' + widgetHtml({ w: w.id }) + '</div><div class="wp-tx"><b>' + esc(w.name) + '</b><span>' + esc(w.app) + ' · ' + w.sw + '×' + w.sh + '</span></div><button class="m-btn tonal rp" data-w="' + w.id + '">添加</button></div>').join('') + '</div>');
      const sh = ui.sheet(L.ovl, box, { reg: sys.pushBack });
      sh.el.classList.add('a-modal');
      box.addEventListener('click', e => {
        const b = e.target.closest('[data-w]'); if (!b) return;
        sh.close(); addToHome(null, WIDGETS.find(w => w.id === b.dataset.w));
      });
      const d = new Date();
      qa('.wg-clock', box).forEach(el => { q('.hh', el).setAttribute('transform', 'rotate(' + ((d.getHours() % 12) * 30 + d.getMinutes() / 2) + ' 50 50)'); q('.mh', el).setAttribute('transform', 'rotate(' + d.getMinutes() * 6 + ' 50 50)'); });
      qa('.wg-wx', box).forEach(el => { const w = sys.weather(); el.innerHTML = '<div class="wx-t">' + w.temp + '°</div>' + ic(w.icon, 'wx-i wx-' + w.kind) + '<div class="wx-d">' + w.text + '</div><div class="wx-r">' + w.hi + '° / ' + w.lo + '°</div>'; });
      qa('.wg-dclock', box).forEach(el => { el.innerHTML = '<div class="dc-t tnum">' + sys.fmtTime(d) + '</div><div class="dc-d">' + (d.getMonth() + 1) + '月' + d.getDate() + '日</div>'; });
    }
    function homeSettings() {
      const box = h('<div class="wp"><div class="wp-h">主屏幕设置</div>' +
        ui.li({ title: '主题图标', sub: '与壁纸颜色协调一致的应用图标', sw: !!S.themedIcons, id: 'ti', icon: 'format_paint' }) +
        ui.li({ title: '重置主屏幕布局', sub: '恢复默认的图标和小组件位置', id: 'reset', icon: 'restart_alt' }) +
        '</div>');
      const sh = ui.sheet(L.ovl, box, { reg: sys.pushBack });
      sh.el.classList.add('a-modal');
      box.addEventListener('click', e => {
        const it = e.target.closest('[data-id]'); if (!it) return;
        if (it.dataset.id === 'ti') { e.preventDefault(); sys.toggle('themedIcons'); q('input', it).checked = S.themedIcons; }
        if (it.dataset.id === 'reset') { lay = defaultLayout(); saveLay(); page = 0; render(); sh.close(); sys.toast('已重置主屏幕布局'); }
      });
    }

    /* ---------- 拖动图标 ---------- */
    let drag = null;
    function startDrag(src, cellEl, pt) {
      closePop();
      const icEl = q('.a-ic-wrap', cellEl) || cellEl;
      const r = sys.rect(icEl);
      const ghost = h('<div class="hm-ghost">' + (cellEl.classList.contains('wg') ? '<div class="gh-w" style="width:' + cellEl.offsetWidth + 'px;height:' + cellEl.offsetHeight + 'px">' + cellEl.innerHTML + '</div>' : icEl.outerHTML) + '</div>');
      L.ovl.appendChild(ghost);
      const gw = cellEl.classList.contains('wg') ? sys.rect(cellEl) : r;
      drag = { src, cellEl, ghost, off: { x: pt.x - gw.x, y: pt.y - gw.y }, item: null, edgeT: 0, w: gw.w, h: gw.h };
      if (src === 'drawer') {
        drag.item = { t: 'a', id: (cellEl.classList.contains('hm-app') ? cellEl : cellEl.querySelector('.hm-app')).dataset.app };
        setDrawer(0, true);
      } else if (cellEl.dataset.d != null) {
        drag.item = { t: 'a', id: lay.dock[+cellEl.dataset.d] }; drag.fromDock = +cellEl.dataset.d;
        cellEl.style.opacity = '0';
      } else {
        const pg = lay.pages[+cellEl.dataset.p];
        drag.item = pg[+cellEl.dataset.i]; drag.fromPage = +cellEl.dataset.p;
        cellEl.style.opacity = '0';
      }
      dropBar.classList.add('on');
      q('[data-z="remove"]', dropBar).classList.toggle('hidden', src === 'drawer');
      q('[data-z="info"]', dropBar).classList.toggle('hidden', drag.item.t !== 'a');
      const da = drag.item.t === 'a' ? sys.app(drag.item.id) : null;
      q('[data-z="uninstall"]', dropBar).classList.toggle('hidden', !(da && da.store));
      home.classList.add('dragging');
      moveDrag(pt);
    }
    function dropTarget(pt, drag) {
      if (pt.y < sys.SB() + 56) { const z = qa('.dz', dropBar).find(d => { const r = sys.rect(d); return !d.classList.contains('hidden') && pt.x >= r.x && pt.x <= r.x + r.w; }); return z ? { zone: z.dataset.z } : null; }
      if (drag.item.t === 'a' && pt.y > M.dockY - 6 && pt.y < M.dockY + M.dockH + 6) {
        const n = Math.max(1, lay.dock.length + (drag.fromDock != null ? 0 : 1));
        return { dock: clamp(Math.floor((pt.x - 8) / ((M.W - 16) / Math.min(5, n))), 0, Math.min(4, n - 1)) };
      }
      const sw = drag.item.sw || 1, sh = drag.item.sh || 1;
      const gx = clamp(Math.round((pt.x - drag.off.x + (drag.item.t === 'w' ? 0 : -(M.cw - drag.w) / 2) - M.padX) / M.cw), 0, cols() - sw);
      const gy = clamp(Math.round((pt.y - drag.off.y + (drag.item.t === 'w' ? 0 : -8) - M.top) / M.ch), 0, rows - sh);
      return { page, x: gx, y: gy };
    }
    function moveDrag(pt) {
      drag.pt = pt;
      drag.ghost.style.transform = 'translate(' + (pt.x - drag.off.x) + 'px,' + (pt.y - drag.off.y) + 'px) scale(1.08)';
      const tg = dropTarget(pt, drag);
      qa('.dz', dropBar).forEach(d => d.classList.toggle('hot', !!tg && tg.zone === d.dataset.z));
      let hint = q('.hm-hint', track);
      if (tg && tg.page != null) {
        if (!hint) { hint = h('<div class="hm-hint"></div>'); }
        const pgEl = track.children[page]; if (pgEl && hint.parentNode !== pgEl) pgEl.appendChild(hint);
        const r = cellRect(tg.x, tg.y, drag.item.sw, drag.item.sh);
        Object.assign(hint.style, { left: r.left + 4 + 'px', top: r.top + 4 + 'px', width: r.width - 8 + 'px', height: r.height - 8 + 'px' });
      } else if (hint) hint.remove();
      // 边缘翻页
      const now = performance.now();
      if (pt.x < 14 || pt.x > M.W - 14) {
        if (!drag.edgeT) drag.edgeT = now;
        else if (now - drag.edgeT > 520) {
          drag.edgeT = now;
          if (pt.x < 14 && page > 0) setPage(page - 1, true);
          else if (pt.x > M.W - 14) { if (page === lay.pages.length - 1) { lay.pages.push([]); render(); } setPage(page + 1, true); }
        }
      } else drag.edgeT = 0;
    }
    function endDrag() {
      const d = drag; drag = null;
      dropBar.classList.remove('on'); home.classList.remove('dragging');
      const hint = q('.hm-hint', track); if (hint) hint.remove();
      d.ghost.remove();
      const tg = dropTarget(d.pt, d);
      const detach = () => {
        if (d.fromDock != null) lay.dock.splice(d.fromDock, 1);
        else if (d.fromPage != null) { const pg = lay.pages[d.fromPage]; const i = pg.indexOf(d.item); if (i >= 0) pg.splice(i, 1); }
      };
      if (!tg) { render(); return; }
      if (tg.zone === 'info') { render(); sys.openApp('settings', { args: { page: 'appinfo', app: d.item.id }, from: null }); return; }
      if (tg.zone === 'uninstall') { render(); sys.uninstall(d.item.id); return; }
      if (tg.zone === 'remove') { if (d.item.w === 'glance') { sys.toast('无法移除“一览”'); render(); return; } detach(); cleanPages(); saveLay(); render(); return; }
      if (tg.dock != null) {
        if (lay.dock.length >= 5 && d.fromDock == null) { sys.toast('程序坞已满'); render(); return; }
        detach();
        const it = { t: 'a', id: d.item.id };
        lay.dock.splice(Math.min(tg.dock, lay.dock.length), 0, it.id);
        cleanPages(); saveLay(); render(); return;
      }
      const pg = lay.pages[tg.page] || (lay.pages[tg.page] = []);
      const sw = d.item.sw || 1, sh = d.item.sh || 1;
      const overlap = pg.filter(it => it !== d.item && it.x < tg.x + sw && it.x + (it.sw || 1) > tg.x && it.y < tg.y + sh && it.y + (it.sh || 1) > tg.y);
      if (overlap.length === 1 && d.item.t === 'a' && (overlap[0].t === 'a' || overlap[0].t === 'f')) {
        // 拖到另一个图标上：建文件夹；拖到文件夹上：放进去
        const o = overlap[0];
        if (o.t === 'f' && o.apps.includes(d.item.id)) { render(); return; }
        if (o.t === 'a' && o.id === d.item.id) { render(); return; }
        detach();
        if (o.t === 'f') o.apps.push(d.item.id);
        else pg.splice(pg.indexOf(o), 1, { t: 'f', name: '文件夹', apps: [o.id, d.item.id], x: o.x, y: o.y });
        cleanPages(); saveLay(); render();
        return;
      } else if (overlap.length) { sys.toast('这里没有足够的空间'); render(); return; }
      else {
        detach();
        const it = d.src === 'drawer' || d.fromDock != null ? { t: 'a', id: d.item.id } : d.item;
        it.x = tg.x; it.y = tg.y; pg.push(it);
      }
      cleanPages(); saveLay(); render();
    }

    /* ---------- 文件夹 ---------- */
    function openFolder(f, cellEl, rename) {
      qa('.hm-fov', L.ovl).forEach(x => x.remove());
      const r = sys.rect(q('.hm-ic', cellEl) || cellEl);
      const el = h('<div class="hm-fov a-modal"><div class="fo-card"><input class="fo-name" maxlength="20" spellcheck="false"><div class="fo-grid"></div></div></div>');
      L.ovl.appendChild(el);
      const card = q('.fo-card', el), name = q('.fo-name', el), grid = q('.fo-grid', el);
      name.value = f.name || '文件夹';
      const draw = () => { grid.innerHTML = f.apps.map(id => appTile(id)).join(''); };
      draw();
      const cr = sys.rect(card);
      card.animate([{ transform: 'translate(' + (r.x + r.w / 2 - cr.x - cr.w / 2) + 'px,' + (r.y + r.h / 2 - cr.y - cr.h / 2) + 'px) scale(.2)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 320, easing: 'cubic-bezier(.05,.7,.1,1)' });
      const un = sys.pushBack(close);
      function close() { un(); name.blur(); el.classList.add('out'); setTimeout(() => el.remove(), 200); }
      function commit() { const v = name.value.trim() || '文件夹'; if (v !== f.name) { f.name = v; saveLay(); render(); } }
      name.addEventListener('change', commit);
      name.addEventListener('keydown', e => { if (e.key === 'Enter') { commit(); name.blur(); } });
      if (rename) setTimeout(() => { name.focus(); name.select(); }, 330);
      el.addEventListener('click', e => { if (e.target === el) { commit(); close(); } });
      grid.addEventListener('pointerdown', e => {
        const t = e.target.closest('.hm-app[data-app]'); if (!t) return;
        e.stopPropagation();
        const id = t.dataset.app; let lp = false;
        const tm = setTimeout(() => {
          lp = true;
          const a = sys.app(id);
          ui.menu(L.ovl, t, [{ label: '移出文件夹', icon: 'open_with' }, { label: '应用信息', icon: 'info' }].concat(a && a.store ? [{ label: '卸载', icon: 'delete' }] : []), { align: 'left', below: true }).then(it => {
            if (!it) return;
            if (it.label === '应用信息') { close(); sys.openApp('settings', { args: { page: 'appinfo', app: id }, from: null }); }
            else if (it.label === '卸载') { close(); sys.uninstall(id); }
            else {
              const pg = lay.pages.find(p2 => p2.includes(f));
              f.apps = f.apps.filter(x => x !== id);
              if (pg) dissolve(pg, f);
              saveLay(); render(); addToHome(id);
              if (f.apps.length < 2) close(); else draw();
            }
          });
        }, 480);
        const up = () => {
          clearTimeout(tm); window.removeEventListener('pointerup', up);
          if (!lp) { commit(); const ic2 = q('.a-ic-wrap', t); const rr = ic2 ? sys.rect(ic2) : null; close(); sys.openApp(id, { from: rr }); }
        };
        window.addEventListener('pointerup', up);
      });
    }

    /* ---------- 指针处理（主屏幕 + 抽屉） ---------- */
    function pointerFlow(e, area) {
      if (e.button > 0 || drag) return;
      if (e.target.closest('input')) return;
      if (e.target.closest('.hs-b')) return;
      const p0 = sys.pt(e);
      const cellEl = e.target.closest('.hm-cell, .dr-grid .hm-app, .dr-sugg .hm-app');
      const isApp = cellEl && (q('.hm-app[data-app]', cellEl) || cellEl.matches('.hm-app[data-app]'));
      const isFold = cellEl && cellEl.classList.contains('fd');
      let mode = null, lp = false, last = p0, lt = performance.now(), vx = 0, vy = 0;
      const startPageX = pageX, d0 = drawerP, st0 = drList.scrollTop;
      const lpT = setTimeout(() => {
        if (mode) return;
        lp = true;
        if (area === 'home' && !cellEl) homeMenu(p0.x, p0.y);
        else if (isFold) { const f = lay.pages[+cellEl.dataset.p][+cellEl.dataset.i]; cellEl.classList.add('lp'); const el = popAt('<div class="hp-it rp" data-a="open">' + ic('folder_open') + '打开</div><div class="hp-it rp" data-a="rn">' + ic('edit') + '重命名</div>', 0, 0, sys.rect(q('.hm-ic', cellEl))); el.addEventListener('click', ev2 => { const b = ev2.target.closest('[data-a]'); closePop(); if (!b) return; if (b.dataset.a === 'open') openFolder(f, cellEl, false); else openFolder(f, cellEl, true); }); }
        else if (isApp) {
          const id = (cellEl.querySelector('.hm-app') || cellEl).dataset.app;
          iconMenu(id, cellEl, area === 'drawer' ? 'drawer' : 'home');
          cellEl.classList.add('lp');
        } else if (cellEl && cellEl.classList.contains('wg')) {
          if (cellEl.dataset.w !== 'glance') { const el = popAt('<div class="hp-it rp" data-a="rm">' + ic('close') + '移除</div>', 0, 0, sys.rect(cellEl)); el.addEventListener('click', () => { closePop(); removeItem(cellEl); }); }
          else { const el = popAt('<div class="hp-it rp" data-a="c">' + ic('tune') + '自定义</div>', 0, 0, sys.rect(cellEl)); el.addEventListener('click', () => { closePop(); sys.openApp('settings', { args: { page: 'wallpaper' } }); }); }
        }
      }, 480);
      const mv = ev => {
        const p = sys.pt(ev), dx = p.x - p0.x, dy = p.y - p0.y, now = performance.now(), dt = Math.max(1, now - lt);
        vx = vx * .3 + .7 * (p.x - last.x) / dt; vy = vy * .3 + .7 * (p.y - last.y) / dt; last = p; lt = now;
        if (drag) { moveDrag(p); return; }
        if (lp) {
          if (Math.hypot(dx, dy) > 10 && cellEl && (isApp || isFold || cellEl.classList.contains('wg'))) { cellEl.classList.remove('lp'); startDrag(area, cellEl, p); }
          return;
        }
        if (!mode) {
          if (Math.hypot(dx, dy) < 8) return;
          clearTimeout(lpT);
          if (area === 'drawer') mode = dy > 0 && drList.scrollTop <= 0 && Math.abs(dy) > Math.abs(dx) ? 'dclose' : 'scroll';
          else mode = Math.abs(dx) > Math.abs(dy) ? 'page' : dy < 0 ? 'drawer' : 'shade';
          if (mode === 'shade') sys.shadePull('start', 0);
          if (mode === 'scroll') { scrollAnim && scrollAnim.stop(); }
        }
        if (mode === 'page') {
          let x = startPageX + dx;
          const min = -(lay.pages.length - 1) * M.W;
          if (x > 0) x = x * .3; if (x < min) x = min + (x - min) * .3;
          pageX = x; track.style.transform = 'translateX(' + pageX + 'px)';
        } else if (mode === 'drawer') setDrawer(clamp(-dy / (sys.H() * .45), 0, 1));
        else if (mode === 'shade') sys.shadePull('move', dy);
        else if (mode === 'dclose') setDrawer(clamp(d0 - Math.max(0, dy) / (sys.H() * .5), 0, 1));
        else if (mode === 'scroll') drList.scrollTop = st0 - dy;
      };
      let scrollAnim = null;
      const up = ev => {
        clearTimeout(lpT);
        if (mode || drag) sys.swallowClick();
        window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up);
        if (cellEl) cellEl.classList.remove('lp');
        if (drag) { endDrag(); return; }
        if (lp) return;
        const dy = last.y - p0.y, dx = last.x - p0.x;
        if (!mode) {
          if (ev.type === 'pointercancel') return;
          // 点按
          const t = ev.target.closest ? ev.target : null;
          const gl = e.target.closest('[data-a]');
          if (gl && gl.dataset.a === 'cal') return sys.swallowClick(), sys.openApp('calendar', { from: null });
          if (gl && gl.dataset.a === 'wx') return sys.swallowClick(), sys.openApp('weather', { from: null });
          if (gl && gl.dataset.a === 'search') return sys.swallowClick(), openDrawer(true);
          if (cellEl && cellEl.dataset.w === 'clock' || cellEl && cellEl.dataset.w === 'dclock') return sys.swallowClick(), sys.openApp('clock');
          if (cellEl && cellEl.dataset.w === 'wx') return sys.swallowClick(), sys.openApp('weather');
          if (isFold) return sys.swallowClick(), openFolder(lay.pages[+cellEl.dataset.p][+cellEl.dataset.i], cellEl, false);
          if (isApp) {
            const id = (cellEl.querySelector('.hm-app') || cellEl).dataset.app;
            const used = ctx.store.get('usage', {}) || {}; used[id] = (used[id] || 0) + 1; ctx.store.set('usage', used);
            const icw = q('.a-ic-wrap', cellEl);
            sys.swallowClick(); sys.openApp(id, { from: icw ? sys.rect(icw) : null });
          }
          return;
        }
        if (mode === 'page') {
          let target = page;
          if (dx < -M.W * .25 || vx < -.4) target = page + 1; else if (dx > M.W * .25 || vx > .4) target = page - 1;
          setPage(target, true);
        } else if (mode === 'drawer') { if (-dy > sys.H() * .12 || vy < -.4) openDrawer(); else setDrawer(0, true); }
        else if (mode === 'shade') sys.shadePull('end', dy, vy);
        else if (mode === 'dclose') { if (dy > 80 || vy > .5) closeDrawer(); else setDrawer(1, true); }
        else if (mode === 'scroll') {
          let v = -vy * 16;
          scrollAnim = tween(900, EASE.dec, (k) => {});
          let lastT = performance.now();
          const step = () => { const now = performance.now(), d = now - lastT; lastT = now; v *= Math.pow(.94, d / 16); drList.scrollTop += v * d / 16; if (Math.abs(v) > .3 && drawerP > .5) requestAnimationFrame(step); };
          if (Math.abs(v) > 1) requestAnimationFrame(step);
        }
      };
      window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
    }
    home.addEventListener('pointerdown', e => pointerFlow(e, 'home'));
    drawer.addEventListener('pointerdown', e => { if (e.target.closest('.dr-top')) { if (e.target.closest('input,button')) return; } pointerFlow(e, 'drawer'); });
    drList.addEventListener('wheel', e => { /* 原生滚动 */ }, { passive: true });
    q('.hm-search', home).addEventListener('click', e => {
      const b = e.target.closest('.hs-b'); if (!b) return;
      if (b.dataset.a === 'mic') voiceUi();
      else sys.openApp('camera', { args: { mode: 'lens' }, from: null });
    });
    function voiceUi() {
      const v = h('<div class="a-voice a-modal"><div class="vc-card"><div class="vc-dots"><i></i><i></i><i></i><i></i></div><div class="vc-t">请说话…</div></div></div>');
      L.ovl.appendChild(v);
      const un = sys.pushBack(() => close());
      const close = () => { un(); v.classList.add('out'); setTimeout(() => v.remove(), 200); };
      v.addEventListener('click', close);
      setTimeout(() => { q('.vc-t', v).textContent = '今天天气怎么样'; }, 1500);
      setTimeout(() => { if (v.isConnected) { close(); sys.openApp('weather', { from: null }); } }, 2600);
    }

    /* 解锁后图标入场动画 */
    function reveal() {
      const items = qa('.hm-page:nth-child(' + (page + 1) + ') .hm-cell, .hm-dock .hm-cell, .hm-search, .hm-dots', L.home);
      items.forEach((el, i) => {
        el.animate([{ transform: 'translateY(70px) scale(.92)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 520 + i * 18, easing: 'cubic-bezier(.05,.7,.1,1)', delay: Math.min(120, i * 10) });
      });
    }

    render(); renderDrawer(); setDrawer(0, false);
    return { render, reveal, openDrawer, closeDrawer, setPage, get page() { return page; } };
  };
})();
