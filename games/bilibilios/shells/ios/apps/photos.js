/* ===========================================================
   iOS · 照片（iOS 18 单页设计）
   上：图库网格（3 列，年/月/全部 毛玻璃分段胶囊）；下：精选集（最近几天、人物与宠物、回忆、精选照片、相簿、媒体类型、实用工具）
   查看器（photos 第二块）：从缩略图放大、左右滑、双击/捏合缩放、下拉关闭、信息面板、喜欢、删除（移入"最近删除"）
   数据：NS.photoLib（seed.js）——/var/mobile/Media/DCIM/100APPLE + PhotoData/meta.json；相机拍的照片自动出现
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ios;
  const U = OSSim.u;
  const PH = NS.photosParts = NS.photosParts || {};
  const L = () => NS.photoLib;

  NS.sfDefine('ph-sort', 's:M7.5 4v15.5M4 16l3.5 3.5L11 16M16.5 20V4.5M13 8l3.5-3.5L20 8');
  NS.sfDefine('ph-selfie', 'r:3.5,3.5,17,17,4|c:12,10,2.8|s:M7.5 17.2c1-2 2.6-3 4.5-3s3.5 1 4.5 3');
  NS.sfDefine('ph-cube', 's:M12 3 4 7.5v9L12 21l8-4.5v-9zM4 7.5 12 12l8-4.5M12 12v9');
  NS.sfDefine('ph-pano', 's:M3 7.2c6-2 12-2 18 0v9.6c-6-2-12-2-18 0z');
  NS.sfDefine('ph-slomo', 'c:12,12,8.6|s:M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4');
  NS.sfDefine('ph-timelapse', 'c:12,12,9|C:12,3,1.2|C:21,12,1.2|C:12,21,1.2|C:3,12,1.2|C:18.4,5.6,1|C:18.4,18.4,1|C:5.6,18.4,1|C:5.6,5.6,1');
  NS.sfDefine('ph-screenshot', 'r:6,2.5,12,19,2.6|s:M3.5 8V5.5a2 2 0 0 1 2-2M20.5 8V5.5a2 2 0 0 0-2-2M3.5 16v2.5a2 2 0 0 0 2 2M20.5 16v2.5a2 2 0 0 1-2 2');
  NS.sfDefine('ph-dup', 'r:3.5,3.5,12,12,2.5|r:8.5,8.5,12,12,2.5');
  NS.sfDefine('ph-video', 'r:2.5,6.5,13,11,2.5|s:M15.5 10.5l6-3.3v9.6l-6-3.3');
  NS.sfDefine('ph-play', 'f:M8 5.4v13.2c0 .7.8 1.2 1.4.8l10.3-6.6a.9.9 0 0 0 0-1.6L9.4 4.6C8.8 4.2 8 4.7 8 5.4z');

  const fmtDur = s => Math.floor(s / 60) + ':' + U.pad(Math.floor(s % 60));
  function countText(items) {
    const v = items.filter(i => i.video).length, p = items.length - v;
    if (!items.length) return '没有照片';
    return (p ? p.toLocaleString('en-US') + ' 张照片' : '') + (p && v ? '、' : '') + (v ? v + ' 个视频' : '');
  }
  const dayKey = t => { const d = new Date(t); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
  const monKey = t => { const d = new Date(t); return d.getFullYear() + '-' + (d.getMonth() + 1); };
  const monLabel = t => { const d = new Date(t); return d.getFullYear() + '年' + (d.getMonth() + 1) + '月'; };
  function rangeLabel(list) {
    if (!list.length) return '';
    const a = new Date(list[0].t), b = new Date(list[list.length - 1].t);
    if (a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth()) return a.getFullYear() + '年' + (a.getMonth() + 1) + '月';
    if (a.getFullYear() === b.getFullYear()) return a.getFullYear() + '年' + (a.getMonth() + 1) + '月 – ' + (b.getMonth() + 1) + '月';
    return a.getFullYear() + '年 – ' + b.getFullYear() + '年';
  }
  PH.fmtDur = fmtDur; PH.countText = countText; PH.rangeLabel = rangeLabel;

  /* 缩略图格子（网格通用） */
  PH.cellHTML = function (S, it, i, o) {
    o = o || {};
    const url = L().url(S.fs, it);
    const f = it.focus ? 'background-position:' + Math.round(it.focus[0] * 100) + '% ' + Math.round(it.focus[1] * 100) + '%;' : '';
    return '<div class="ph-cell' + (S.sel && S.sel.has(it.name) ? ' sel' : '') + '" data-i="' + i + '" data-name="' + U.esc(it.name) + '" style="background-image:url(' + url + ');' + f + '">' +
      (it.video ? '<span class="ph-dur">' + fmtDur(it.dur || 0) + '</span>' : '') +
      (it.fav && o.fav !== false ? '<span class="ph-favb">' + NS.sf('heart-fill', { size: 13, color: '#fff' }) + '</span>' : '') +
      (o.badge ? '<span class="ph-dur">' + U.esc(o.badge(it)) + '</span>' : '') +
      '<span class="ph-check">' + NS.sf('checkmark-circle-fill', { size: 22, color: 'var(--ios-blue)', knock: '#fff' }) + '</span></div>';
  };
  /* 相对 app 视图的矩形 */
  PH.rectIn = function (S, el) {
    const vr = S.view.getBoundingClientRect(), r = el.getBoundingClientRect(), k = vr.width / S.api.screen.w || 1;
    return { x: (r.left - vr.left) / k, y: (r.top - vr.top) / k, w: r.width / k, h: r.height / k };
  };
  /* 网格点按：选择模式下勾选，否则打开查看器 */
  PH.bindGrid = function (S, el, getList, o) {
    U.on(el, 'click', '.ph-cell', (e, c) => {
      const list = getList(), i = +c.getAttribute('data-i'), it = list[i];
      if (!it) return;
      if (S.selecting && !(o && o.noSelect)) { PH.toggleSel(S, it.name, c); return; }
      if (o && o.onTap) { o.onTap(it, i, c); return; }
      PH.openViewer(S, list, i, { from: el });
    });
  };

  /* ---------- 根页面：图库 + 精选集 ---------- */
  function buildRoot(S, el, page) {
    const pg = page.el;
    pg.insertAdjacentHTML('beforeend',
      '<div class="ph-head"><div class="ph-head-bg"></div><div class="ph-head-row"><div class="ph-head-t"><b>图库</b><span class="ph-count"></span></div>' +
      '<div class="ph-head-btns"><button class="ph-pill ph-selbtn">选择</button><button class="ph-circ ph-srch">' + NS.sf('magnifyingglass', { size: 17, weight: 2.3 }) + '</button>' +
      '<button class="ph-circ ph-avatar"><span>满</span></button></div></div></div>' +
      '<div class="ph-selbar"><button class="ios-btn ph-sb-share">' + NS.sf('share', { size: 24 }) + '</button><span class="ph-sb-t">选择项目</span><button class="ios-btn ph-sb-del">' + NS.sf('trash', { size: 24 }) + '</button></div>');
    el.innerHTML = '<section class="ph-lib"><div class="ph-libin"></div><div class="ph-segbar"><button class="ph-circ ph-sort">' + NS.sf('ph-sort', { size: 18, weight: 2 }) + '</button>' +
      '<div class="ph-seg"><i class="ph-seg-th"></i><button data-m="years">年</button><button data-m="months">月</button><button data-m="all">全部</button></div></div></section><section class="ph-coll"></section>';
    S.head = U.q('.ph-head', pg); S.libIn = U.q('.ph-libin', el); S.lib = U.q('.ph-lib', el); S.coll = U.q('.ph-coll', el); S.scroller = page.scroll;
    U.q('.ph-selbtn', pg).addEventListener('click', () => PH.setSelecting(S, !S.selecting));
    U.q('.ph-srch', pg).addEventListener('click', () => PH.pushSearch(S));
    U.q('.ph-avatar', pg).addEventListener('click', () => PH.account(S));
    U.q('.ph-sb-del', pg).addEventListener('click', () => PH.deleteSelected(S));
    U.q('.ph-sb-share', pg).addEventListener('click', () => { if (S.sel.size) PH.share(S, S.items.filter(i => S.sel.has(i.name))); });
    U.on(el, 'click', '.ph-seg button', (e, b) => setMode(S, b.getAttribute('data-m')));
    U.q('.ph-sort', el).addEventListener('click', e => filterMenu(S, e.currentTarget));
    PH.bindGrid(S, S.libIn, () => S.viewItems);
    U.on(S.libIn, 'click', '.ph-mcard', (e, c) => {
      if (S.mode === 'years') { setMode(S, 'months'); return; }
      const k = c.getAttribute('data-k');
      setMode(S, 'all', () => { const cell = U.q('.ph-cell[data-mk="' + k + '"]', S.libIn); if (cell) S.scroller.scrollTop = Math.max(0, cell.offsetTop - S.api.screen.sat - 70); });
    });
    bindColl(S);
  }
  function filtered(S) {
    const f = S.filter;
    return S.items.filter(i => f === 'all' || (f === 'fav' && i.fav) || (f === 'video' && i.video) || (f === 'photo' && !i.video) || (f === 'live' && i.live));
  }
  function setMode(S, m, after) {
    const sc = S.scroller, fromBottom = S.lib.offsetHeight - sc.scrollTop;
    S.mode = m;
    paintLib(S);
    requestAnimationFrame(() => {
      if (after) after();
      else sc.scrollTop = Math.max(0, S.lib.offsetHeight - Math.min(fromBottom, S.api.screen.h * 0.66));
      onScroll(S);
    });
  }
  PH.setMode = setMode;
  function filterMenu(S, anchor) {
    const set = f => { S.filter = f; paintLib(S); requestAnimationFrame(() => { S.scroller.scrollTop = Math.max(0, S.lib.offsetHeight - S.api.screen.h * 0.66); }); };
    S.api.sheet({ menu: true, anchor, items: [
      { text: '按拍摄日期排序', icon: 'calendar', checked: S.sort !== 'added', onTap: () => { S.sort = 'taken'; PH.refresh(S); } },
      { text: '按最近添加排序', icon: 'clock', checked: S.sort === 'added', onTap: () => { S.sort = 'added'; PH.refresh(S); } },
      { text: '全部项目', icon: 'photo-stack', checked: S.filter === 'all', sep: true, onTap: () => set('all') },
      { text: '个人收藏', icon: 'heart', checked: S.filter === 'fav', onTap: () => set('fav') },
      { text: '照片', icon: 'photo', checked: S.filter === 'photo', onTap: () => set('photo') },
      { text: '视频', icon: 'ph-video', checked: S.filter === 'video', onTap: () => set('video') },
      { text: '实况照片', icon: 'livephoto', checked: S.filter === 'live', onTap: () => set('live') }
    ] });
  }

  function paintLib(S) {
    const items = filtered(S);
    S.viewItems = items;
    const seg = U.q('.ph-seg', S.lib), idx = { years: 0, months: 1, all: 2 }[S.mode];
    U.qa('button', seg).forEach((b, i) => b.classList.toggle('on', i === idx));
    U.q('.ph-seg-th', seg).style.transform = 'translateX(' + (idx * 100) + '%)';
    U.q('.ph-sort', S.lib).classList.toggle('on', S.filter !== 'all');
    U.q('.ph-count', S.head).textContent = countText(items);
    S.lib.setAttribute('data-mode', S.mode);
    if (!items.length) { S.libIn.innerHTML = '<div class="ph-empty">' + NS.sf('photo-stack', { size: 60, weight: 1.2 }) + '<b>' + (S.filter === 'all' ? '没有照片或视频' : '没有符合条件的项目') + '</b><p>用相机拍摄的照片和视频会显示在这里。</p></div>'; return; }
    if (S.mode === 'all') {
      let html = '<div class="ph-grid">', lastM = '';
      items.forEach((it, i) => {
        const mk = monKey(it.t);
        html += PH.cellHTML(S, it, i).replace('class="ph-cell', (mk !== lastM ? 'data-mk="' + mk + '" ' : '') + 'class="ph-cell');
        lastM = mk;
      });
      S.libIn.innerHTML = html + '</div>';
      return;
    }
    const groups = [];
    items.forEach(it => { const k = S.mode === 'years' ? String(new Date(it.t).getFullYear()) : monKey(it.t); const g = groups[groups.length - 1]; if (g && g.k === k) g.list.push(it); else groups.push({ k, list: [it] }); });
    S.libIn.innerHTML = '<div class="ph-mcards ' + S.mode + '">' + groups.map(g => {
      const key = g.list.find(i => i.fav) || g.list[g.list.length - 1];
      const locs = Array.from(new Set(g.list.map(i => (i.loc || '').split(' · ')[0]).filter(x => x && x !== '家'))).slice(0, 3);
      const title = S.mode === 'years' ? g.k : monLabel(g.list[0].t);
      const thumbs = S.mode === 'months' ? '<div class="ph-mstrip">' + g.list.slice(-4).map(i => '<i style="background-image:url(' + L().url(S.fs, i) + ')"></i>').join('') + '</div>' : '';
      return '<div class="ph-mcard" data-k="' + g.k + '" style="background-image:url(' + L().url(S.fs, key) + ')"><div class="ph-mshade"></div><div class="ph-mtxt"><b>' + title + '</b><span>' +
        U.esc(locs.join('、') || countText(g.list)) + '</span></div>' + thumbs + '<span class="ph-mcount">' + g.list.length + ' 项</span></div>';
    }).join('') + '</div>';
  }

  /* ---------- 精选集 ---------- */
  const secH = (t, act) => '<button class="ph-sec-h" data-sec="' + act + '"><b>' + t + '</b>' + (act === 'media' || act === 'utils' ? '' : NS.sf('chevron-right', { size: 15, weight: 3 })) + '</button>';
  const hrow = inner => '<div class="ph-hrow ios-hscroll"><div class="ph-hin">' + inner + '</div></div>';
  function people(S) {
    const map = new Map();
    S.items.forEach(it => { [it.pet, it.person].forEach(n => { if (n) { if (!map.has(n)) map.set(n, { name: n, pet: it.pet === n, list: [] }); map.get(n).list.push(it); } }); });
    return Array.from(map.values()).sort((a, b) => b.list.length - a.list.length);
  }
  function memories(S) {
    const out = [];
    (S.meta.memories || []).forEach(m => {
      const list = S.items.filter(i => m.pets ? !!i.pet : i.mem === m.id);
      if (list.length) out.push(Object.assign({}, m, { list, key: list.find(i => i.fav) || list[0] }));
    });
    return out.reverse();
  }
  function albums(S) {
    const out = [{ name: '个人收藏', list: S.items.filter(i => i.fav), fav: 1 }, { name: '最近项目', list: S.items }];
    (S.meta.albums || []).forEach(a => out.push({ name: a.name, list: S.items.filter(i => (i.tags || []).indexOf(a.tag) >= 0) }));
    const taken = S.items.filter(i => i.taken);
    if (taken.length) out.push({ name: '相机拍摄', list: taken });
    return out;
  }
  PH.people = people; PH.memories = memories; PH.albums = albums;
  const MEDIA = [
    ['视频', 'ph-video', i => i.video], ['自拍', 'ph-selfie', i => i.selfie], ['实况照片', 'livephoto', i => i.live], ['人像', 'ph-cube', i => i.portrait],
    ['全景照片', 'ph-pano', i => i.pano], ['慢动作', 'ph-slomo', i => i.slomo], ['延时摄影', 'ph-timelapse', i => i.timelapse], ['截屏', 'ph-screenshot', i => i.screenshot]
  ];
  PH.MEDIA = MEDIA;

  function paintColl(S) {
    const it = S.items, now = Date.now();
    const bg = (x, extra) => 'style="background-image:url(' + L().url(S.fs, x) + ');' + (extra || '') + '"';
    let h = '';
    const days = [];
    it.slice().reverse().forEach(x => { if (now - x.t > 30 * 864e5) return; const k = dayKey(x.t), g = days[days.length - 1]; if (g && g.k === k) g.list.push(x); else days.push({ k, list: [x] }); });
    if (days.length) h += '<div class="ph-sec">' + secH('最近几天', 'days') + hrow(days.slice(0, 10).map((g, i) => {
      const key = g.list.find(x => x.fav) || g.list[0], d = new Date(key.t), lab = L().dayLabel(key.t);
      const big = lab === '今天' || lab === '昨天' ? lab : (d.getMonth() + 1) + '月' + d.getDate() + '日';
      return '<div class="ph-day" data-day="' + i + '" ' + bg(key) + '><div class="ph-shade"></div><b>' + big + '</b><span>' + U.WD_L[d.getDay()] + (g.list.length > 1 ? ' · ' + g.list.length + ' 项' : '') + '</span></div>';
    }).join('')) + '</div>';
    S._days = days;
    const ppl = people(S);
    if (ppl.length) h += '<div class="ph-sec">' + secH('人物与宠物', 'people') + hrow(ppl.map((p, i) => {
      const key = p.list.find(x => x.focus) || p.list[0], fc = key.focus || [0.5, 0.5];
      return '<div class="ph-face" data-p="' + i + '"><i ' + bg(key, 'background-size:260%;background-position:' + Math.round(fc[0] * 100) + '% ' + Math.round(fc[1] * 100) + '%') + '></i><b>' + U.esc(p.name) + '</b></div>';
    }).join('')) + '</div>';
    S._people = ppl;
    const mem = memories(S);
    if (mem.length) h += '<div class="ph-sec">' + secH('回忆', 'memories') + hrow(mem.map((m, i) =>
      '<div class="ph-mem" data-m="' + i + '"><i ' + bg(m.key) + '></i><div class="ph-shade"></div><div class="ph-mem-t"><b>' + U.esc(m.title) + '</b><span>' + rangeLabel(m.list) + '</span></div></div>').join('')) + '</div>';
    S._mem = mem;
    const feat = it.filter(x => x.fav).reverse().concat(it.filter(x => !x.fav && (x.live || x.portrait)).reverse()).slice(0, 8);
    if (feat.length) h += '<div class="ph-sec">' + secH('精选照片', 'featured') + hrow(feat.map((x, i) => '<div class="ph-feat" data-f="' + i + '" ' + bg(x) + '></div>').join('')) + '</div>';
    S._feat = feat;
    const al = albums(S);
    h += '<div class="ph-sec">' + secH('相簿', 'albums') + hrow(al.map((a, i) => {
      const key = a.list[a.list.length - 1];
      return '<div class="ph-alb" data-a="' + i + '"><i ' + (key ? bg(key) : '') + '>' + (a.fav ? '<em>' + NS.sf('heart-fill', { size: 16, color: '#fff' }) + '</em>' : '') + '</i><b>' + U.esc(a.name) + '</b><span>' + a.list.length + '</span></div>';
    }).join('')) + '</div>';
    S._albums = al;
    h += '<div class="ph-sec">' + secH('媒体类型', 'media') + '<div class="ph-list-media"></div></div><div class="ph-sec">' + secH('实用工具', 'utils') + '<div class="ph-list-utils"></div></div>';
    S.coll.innerHTML = h;
    const ui = S.api.ui;
    const mrows = MEDIA.filter(m => it.some(m[2])).map(m => ({ title: m[0], icon: m[1], value: String(it.filter(m[2]).length), chevron: true, onTap: () => PH.pushGrid(S, m[0], () => S.items.filter(m[2])) }));
    if (mrows.length) U.q('.ph-list-media', S.coll).appendChild(ui.group({ rows: mrows })); else U.q('.ph-list-media', S.coll).parentNode.remove();
    const del = L().deleted(S.fs).length;
    U.q('.ph-list-utils', S.coll).appendChild(ui.group({ rows: [
      { title: '重复项', icon: 'ph-dup', value: String(PH.dupGroups(S).length || ''), chevron: true, onTap: () => PH.pushDups(S) },
      { title: '已隐藏', icon: 'eye-slash', value: S.hidden.length ? String(S.hidden.length) : '', html: '<span class="ph-lock">' + NS.sf('lock-fill', { size: 15 }) + '</span>', chevron: true, onTap: () => PH.pushHidden(S) },
      { title: '最近删除', icon: 'trash', value: del ? String(del) : '', html: '<span class="ph-lock">' + NS.sf('lock-fill', { size: 15 }) + '</span>', chevron: true, onTap: () => PH.pushDeleted(S) }
    ] }));
  }
  function bindColl(S) {
    const c = S.coll;
    U.on(c, 'click', '.ph-sec-h', (e, b) => {
      const k = b.getAttribute('data-sec');
      if (k === 'days') PH.pushDays(S);
      else if (k === 'people') PH.pushPeople(S);
      else if (k === 'memories') PH.pushMemories(S);
      else if (k === 'featured') PH.pushGrid(S, '精选照片', () => S._feat.slice());
      else if (k === 'albums') PH.pushAlbums(S);
    });
    U.on(c, 'click', '.ph-day', (e, d) => { const g = S._days[+d.getAttribute('data-day')]; PH.pushGrid(S, L().dayLabel(g.list[0].t), () => g.list.slice().reverse()); });
    U.on(c, 'click', '.ph-face', (e, d) => { const p = S._people[+d.getAttribute('data-p')]; PH.pushGrid(S, p.name, () => S.items.filter(i => i.pet === p.name || i.person === p.name)); });
    U.on(c, 'click', '.ph-mem', (e, d) => PH.playMemory(S, S._mem[+d.getAttribute('data-m')]));
    U.on(c, 'click', '.ph-feat', (e, d) => PH.openViewer(S, S._feat, +d.getAttribute('data-f'), { el: d }));
    U.on(c, 'click', '.ph-alb', (e, d) => { const i = +d.getAttribute('data-a'); PH.pushGrid(S, S._albums[i].name, () => albums(S)[i].list); });
  }

  /* 头部状态：网格上方 = 渐变 + 大字标题；滚到精选集 = 毛玻璃导航栏 */
  function onScroll(S) {
    if (!S.lib) return;
    const gridEnd = S.lib.offsetHeight - S.scroller.scrollTop;
    S.head.classList.toggle('on-coll', gridEnd < S.api.screen.sat + 70);
  }
  PH.onScroll = onScroll;

  PH.refresh = function (S, keep) {
    if (!S.fs) return;
    S.meta = L().meta(S.fs);
    const all = L().list(S.fs);
    if (S.sort === 'added') all.sort((a, b) => a.name < b.name ? -1 : 1);
    S.items = all.filter(i => !i.hidden); S.hidden = all.filter(i => i.hidden);
    if (!S.lib) return;
    const sc = S.scroller, fromBottom = S.lib.offsetHeight - sc.scrollTop, had = S.painted;
    paintLib(S); paintColl(S); S.painted = true;
    if (S.selecting) PH.syncSel(S);
    const fix = () => {
      if (!had || !keep) sc.scrollTop = Math.max(0, S.lib.offsetHeight - S.api.screen.h * 0.66);
      else sc.scrollTop = Math.max(0, S.lib.offsetHeight - fromBottom);
      onScroll(S);
    };
    fix(); requestAnimationFrame(fix);
    S.nav.stack.slice(1).forEach(p => p.spec.reload && p.spec.reload(p));
    if (S.viewer) S.viewer.sync();
  };

  /* ---------- 选择模式 ---------- */
  PH.setSelecting = function (S, on) {
    S.selecting = on; S.sel.clear();
    S.root.el.classList.toggle('ph-selecting', on);
    U.q('.ph-selbtn', S.head).textContent = on ? '取消' : '选择';
    U.qa('.ph-cell.sel', S.view).forEach(c => c.classList.remove('sel'));
    PH.syncSel(S);
  };
  PH.toggleSel = function (S, name, cell) {
    if (S.sel.has(name)) S.sel.delete(name); else S.sel.add(name);
    if (cell) cell.classList.toggle('sel', S.sel.has(name));
    NS.haptic(5);
    PH.syncSel(S);
  };
  PH.syncSel = function (S) {
    const n = S.sel.size, t = n ? '已选择 ' + n + ' 项' : '选择项目';
    U.q('.ph-sb-t', S.root.el).textContent = t;
    U.q('.ph-head-t b', S.head).textContent = S.selecting ? t : '图库';
    U.q('.ph-sb-del', S.root.el).disabled = !n; U.q('.ph-sb-share', S.root.el).disabled = !n;
  };
  PH.deleteSelected = function (S) {
    const names = Array.from(S.sel);
    if (!names.length) return;
    S.api.sheet({ message: '这些项目将从你所有设备上的 iCloud 照片中删除。它们将在"最近删除"中保留 30 天。', items: [{ text: '删除 ' + names.length + ' 项', style: 'destructive', onTap: () => {
      names.forEach(n => { try { L().remove(S.fs, n); } catch (e) { console.warn(e); } });
      PH.setSelecting(S, false);
    } }] });
  };

  /* ---------- 应用定义 ---------- */
  NS.defineApp({
    id: 'photos', name: '照片', icon: 'photos', category: 'photo',
    shortcuts: [{ title: '最近项目', icon: 'photo', action: 'recent' }, { title: '个人收藏', icon: 'heart', action: 'favorites' }, { title: '回忆', icon: 'play-circle-fill', action: 'memories' }, { title: '搜索', icon: 'magnifyingglass', action: 'search' }],
    render(view, api) {
      const S = { api, view, fs: null, items: [], hidden: [], sort: 'taken', meta: { memories: [], albums: [] }, mode: 'all', filter: 'all', selecting: false, sel: new Set(), viewer: null, pending: null };
      view.classList.add('ph-app');
      S.nav = api.ui.nav(view, { title: '图库', cls: 'ph-root', render(el, page) { S.root = page; buildRoot(S, el, page); }, onScroll() { onScroll(S); } });
      function handle(p) {
        if (!S.fs) { S.pending = p; return; }
        if (p.photo) {
          const i = S.items.findIndex(x => x.name === p.photo);
          if (i >= 0) { if (S.viewer) S.viewer.close(true); while (S.nav.stack.length > 1) S.nav.pop({ animated: false }); PH.openViewer(S, S.items, i, { instant: true }); }
        } else if (p.action === 'favorites') PH.pushGrid(S, '个人收藏', () => S.items.filter(i => i.fav));
        else if (p.action === 'search') PH.pushSearch(S);
        else if (p.action === 'memories') PH.pushMemories(S);
        else if (p.action === 'recent') { if (S.viewer) S.viewer.close(true); while (S.nav.stack.length > 1) S.nav.pop({ animated: false }); setMode(S, 'all'); }
      }
      const ready = fs => {
        if (!fs || S.fs) return;
        S.fs = fs; NS.fixSeedDates(fs);
        PH.refresh(S);
        const re = U.debounce(() => PH.refresh(S, true), 120);
        S.offFs = fs.on('change', ev => { if (L().isPhotoPath(ev.path) || L().isPhotoPath(ev.path2)) re(); });
        if (S.pending) { const p = S.pending; S.pending = null; handle(p); }
      };
      if (api.fs) ready(api.fs); else api.sys.fsReady.then(ready);
      return {
        onShow(params) { if (params) handle(params); },
        onAction(a) { handle({ action: a }); },
        onHide() { if (S.memory) S.memory.close(); },
        onTerminate() { if (S.offFs) S.offFs(); if (S.viewer) S.viewer.close(true); }
      };
    }
  });
})();

/* ---------- 照片（二）：全屏查看器 ---------- */
(function () {
  'use strict';
  const NS = OSSim.ns.ios;
  const U = OSSim.u;
  const PH = NS.photosParts;
  const L = () => NS.photoLib;
  const GAP = 20;
  const lerp = (a, b, t) => a + (b - a) * t;
  const lerpR = (a, b, t) => ({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), w: lerp(a.w, b.w, t), h: lerp(a.h, b.h, t) });

  PH.openViewer = function (S, list, index, o) {
    o = o || {};
    if (S.viewer) S.viewer.close(true);
    if (!list[index]) return;
    const api = S.api, W = () => api.screen.w, H = () => api.screen.h;
    let items = list.slice(), cur = index, z = { s: 1, tx: 0, ty: 0 }, info = false, immersive = false, closed = false, anim = null, pageAnim = null;
    const el = U.h('<div class="ph-viewer"><div class="pv-bg"></div><div class="pv-track"></div>' +
      '<div class="pv-top"><button class="pv-cbtn pv-back">' + NS.sf('chevron-left', { size: 20, weight: 2.6 }) + '</button><div class="pv-title"><b></b><span></span></div><button class="pv-cbtn pv-more">' + NS.sf('ellipsis', { size: 20 }) + '</button></div>' +
      '<div class="pv-live">' + NS.sf('livephoto', { size: 15, weight: 1.6 }) + '<span>实况</span></div>' +
      '<div class="pv-vctl"><button class="pv-play">' + NS.sf('ph-play', { size: 22 }) + '</button><span class="pv-vt">0:00</span><div class="pv-vbar"><i></i></div><span class="pv-vd">0:00</span></div>' +
      '<div class="pv-strip ios-hscroll"><div class="pv-strip-in"></div></div>' +
      '<div class="pv-bot"><button class="pv-b pv-share">' + NS.sf('share', { size: 25 }) + '</button><button class="pv-b pv-fav"></button><button class="pv-b pv-inf">' + NS.sf('info-circle', { size: 25 }) + '</button><button class="pv-b pv-edit" title="编辑">' + NS.sf('slider-horizontal', { size: 25 }) + '</button><button class="pv-b pv-del">' + NS.sf('trash', { size: 25 }) + '</button></div>' +
      '<div class="pv-panel ios-scroll"><div class="pv-panel-in"></div></div></div>');
    S.view.appendChild(el);
    const track = U.q('.pv-track', el), bg = U.q('.pv-bg', el), panel = U.q('.pv-panel', el), strip = U.q('.pv-strip-in', el);
    let slots = [];

    const panelH = () => Math.min(H() * 0.5, 420);
    function fit(it, inf) {
      const top = inf ? api.screen.sat + 48 : 0, bot = inf ? H() - panelH() - 6 : H(), aw = W(), ah = bot - top;
      const k = Math.min(aw / it.w, ah / it.h), w = it.w * k, h = it.h * k;
      return { x: (aw - w) / 2, y: top + (ah - h) / 2, w, h };
    }
    function setRect(f, r) { Object.assign(f.style, { left: r.x + 'px', top: r.y + 'px', width: r.w + 'px', height: r.h + 'px' }); }
    function media(it) {
      const url = L().url(S.fs, it, true);
      return it.video ? '<video src="' + url + '" playsinline preload="metadata"></video><span class="pv-bigplay">' + NS.sf('ph-play', { size: 34, color: '#fff' }) + '</span>' : '<img src="' + url + '" alt="" draggable="false">';
    }
    function build() {
      track.innerHTML = ''; slots = [];
      track.style.transform = '';
      [-1, 0, 1].forEach(d => {
        const it = items[cur + d];
        if (!it) return;
        const s = U.h('<div class="pv-slide"><div class="pv-frame">' + media(it) + '</div></div>');
        s.style.transform = 'translate3d(' + (d * (W() + GAP)) + 'px,0,0)';
        track.appendChild(s);
        const f = U.q('.pv-frame', s);
        setRect(f, fit(it, info && d === 0));
        slots.push({ d, it, s, f });
      });
      z = { s: 1, tx: 0, ty: 0 };
      chrome();
    }
    const curSlot = () => slots.find(x => x.d === 0);
    function applyZ() { const c = curSlot(); if (c) c.f.style.transform = z.s === 1 && !z.tx && !z.ty ? '' : 'translate3d(' + z.tx + 'px,' + z.ty + 'px,0) scale(' + z.s + ')'; }
    function clampZ(t, rubber) {
      const it = items[cur], r = fit(it, info), mx = Math.max(0, (r.w * z.s - W()) / 2), my = Math.max(0, (r.h * z.s - H()) / 2);
      const c = (v, m) => rubber ? NS.rubberBand(v, -m, m, 200) : U.clamp(v, -m, m);
      return { s: t.s, tx: c(t.tx, mx), ty: c(t.ty, my) };
    }
    function animZ(to) {
      const from = Object.assign({}, z);
      if (anim) anim.stop();
      anim = NS.spring({ from: 0, to: 1, response: 0.38, damping: 1, onUpdate: p => { z = { s: lerp(from.s, to.s, p), tx: lerp(from.tx, to.tx, p), ty: lerp(from.ty, to.ty, p) }; applyZ(); } });
    }
    function zoomAt(px, py, s) {
      const r = fit(items[cur], info), cx = r.x + r.w / 2, cy = r.y + r.h / 2;
      const qx = (px - cx - z.tx) / z.s, qy = (py - cy - z.ty) / z.s;
      return { s, tx: px - cx - qx * s, ty: py - cy - qy * s };
    }

    /* ---------- 顶部/底部信息 ---------- */
    function chrome() {
      const it = items[cur];
      if (!it) return;
      const d = new Date(it.t), lab = L().dayLabel(it.t);
      U.q('.pv-title b', el).textContent = lab === '今天' || lab === '昨天' ? lab : (d.getFullYear() !== new Date().getFullYear() ? d.getFullYear() + '年' : '') + (d.getMonth() + 1) + '月' + d.getDate() + '日';
      U.q('.pv-title span', el).textContent = NS.fmtTime(d);
      U.q('.pv-fav', el).innerHTML = NS.sf(it.fav ? 'heart-fill' : 'heart', { size: 25 });
      U.q('.pv-fav', el).classList.toggle('on', !!it.fav);
      el.classList.toggle('pv-is-live', !!it.live && !it.video);
      el.classList.toggle('pv-is-video', !!it.video);
      U.q('.pv-vd', el).textContent = PH.fmtDur(it.dur || 0);
      U.q('.pv-vt', el).textContent = '0:00'; U.q('.pv-vbar i', el).style.width = '0';
      paintStrip();
      if (info) paintInfo();
      const v = curVideo();
      if (v) {
        v.ontimeupdate = () => { const du = v.duration && isFinite(v.duration) ? v.duration : (it.dur || 1); U.q('.pv-vt', el).textContent = PH.fmtDur(v.currentTime); U.q('.pv-vbar i', el).style.width = Math.min(100, v.currentTime / du * 100) + '%'; };
        v.defaultPlaybackRate = v.playbackRate = it.slomo ? 0.25 : it.timelapse ? 4 : 1;
        v.onplay = v.onpause = v.onended = () => { el.classList.toggle('pv-playing', !v.paused && !v.ended); U.q('.pv-play', el).innerHTML = NS.sf(!v.paused && !v.ended ? 'pause-fill' : 'ph-play', { size: 22 }); };
      }
    }
    const curVideo = () => { const c = curSlot(); return c ? U.q('video', c.f) : null; };
    function paintStrip() {
      strip.innerHTML = items.map((it, i) => '<i data-i="' + i + '" class="' + (i === cur ? 'on' : '') + '" style="background-image:url(' + L().url(S.fs, it) + ')"></i>').join('');
      const on = U.q('.on', strip);
      if (on) { const sc = strip.parentNode; sc.scrollLeft = on.offsetLeft - sc.clientWidth / 2 + on.offsetWidth / 2; }
    }
    function exif(it) {
      const h = NS.hash(it.name), iso = [32, 50, 64, 80, 100, 125, 200, 400, 800][h % 9], sh = ['1/60', '1/120', '1/250', '1/500', '1/30', '1/1000'][(h >> 4) % 6];
      const ev = ['0 ev', '-0.3 ev', '+0.3 ev', '0 ev'][(h >> 8) % 4], mp = Math.round(it.w * it.h / 1e6);
      return { iso, sh, ev, mp, size: it.size > 200000 ? U.fmtBytes(it.size) : ((1.6 + (h % 30) / 10).toFixed(1) + ' MB') };
    }
    function mapSVG(it) {
      const h = NS.hash(it.loc || 'x'), r = U.rng(h);
      let roads = '';
      for (let i = 0; i < 5; i++) { const x = 20 + i * 70 + r() * 40; roads += '<path d="M' + x.toFixed(0) + ' -5 L' + (x + (r() - .5) * 60).toFixed(0) + ' 150" stroke="#fff" stroke-width="' + (i === 2 ? 7 : 3 + r() * 2).toFixed(1) + '" fill="none"/>'; }
      for (let i = 0; i < 3; i++) { const y = 15 + i * 50 + r() * 20; roads += '<path d="M-5 ' + y.toFixed(0) + ' L365 ' + (y + (r() - .5) * 40).toFixed(0) + '" stroke="' + (i === 1 ? '#ffd98a' : '#fff') + '" stroke-width="' + (i === 1 ? 6 : 3) + '" fill="none"/>'; }
      const water = '<path d="M' + (200 + r() * 60) + ' -5 C' + (150 + r() * 40) + ' 40 ' + (260 + r() * 40) + ' 90 ' + (190 + r() * 60) + ' 150 L365 150 L365 -5Z" fill="#a8d4f2"/>';
      return '<svg viewBox="0 0 360 140" preserveAspectRatio="xMidYMid slice"><rect width="360" height="140" fill="#eae6df"/><rect x="40" y="20" width="70" height="40" fill="#cfe5c0"/><rect x="120" y="90" width="50" height="34" fill="#cfe5c0"/>' + water + roads + '</svg>';
    }
    function paintInfo() {
      const it = items[cur], d = new Date(it.t), e = exif(it);
      U.q('.pv-panel-in', el).innerHTML =
        '<input class="pvi-cap" placeholder="添加说明" maxlength="120" value="' + U.esc(it.caption || '') + '">' +
        '<div class="pvi-date"><b>' + d.getFullYear() + '年' + (d.getMonth() + 1) + '月' + d.getDate() + '日 ' + U.WD_L[d.getDay()] + ' · ' + NS.fmtTime(d) + '</b><button class="ios-btn pvi-adj">调整</button></div>' +
        '<div class="pvi-card"><div class="pvi-h"><b>' + (it.selfie ? 'Apple iPhone 16 Pro 前置' : 'Apple iPhone 16 Pro') + '</b><span class="pvi-tag">' + (it.video ? 'WEBM' : /svg|jpe?g/.test(it.mime) ? (it.taken ? 'JPEG' : 'HEIF') : 'PNG') + '</span></div>' +
        '<div class="pvi-l">' + U.esc(it.cam || '主摄 — 24 mm ƒ1.78') + '</div>' +
        '<div class="pvi-l">' + (it.video ? 'HD · 30 fps · ' + PH.fmtDur(it.dur || 0) : e.mp + ' MP · ' + it.w + ' × ' + it.h) + ' · ' + e.size + '</div>' +
        '<div class="pvi-ex"><span>ISO ' + e.iso + '</span><span>24 mm</span><span>' + e.ev + '</span><span>ƒ1.78</span><span>' + e.sh + ' s</span></div></div>' +
        (it.loc ? '<div class="pvi-map">' + mapSVG(it) + '<span class="pvi-pin" style="background-image:url(' + L().url(S.fs, it) + ')"></span><b>' + U.esc(it.loc) + '</b></div>' : '<div class="pvi-l pvi-noloc">无位置信息</div>');
    }
    function editDate() {
      const it = items[cur], d = new Date(it.t);
      const v = d.getFullYear() + '/' + (d.getMonth() + 1) + '/' + d.getDate() + ' ' + U.pad(d.getHours()) + ':' + U.pad(d.getMinutes());
      api.alert({ title: '调整日期和时间', message: '格式：年/月/日 时:分', input: { value: v }, buttons: [{ text: '取消', style: 'cancel' }, { text: '调整', onTap: s => {
        const m = /^(\d{4})\D+(\d{1,2})\D+(\d{1,2})\D*\s+(\d{1,2})\s*[:：]\s*(\d{1,2})$/.exec((s || '').trim());
        const t = m ? new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]).getTime() : NaN;
        if (!m || isNaN(t)) { api.toast('日期格式不正确'); return; }
        it.t = t; L().update(S.fs, it.name, { t }); chrome();
      } }] });
    }
    U.on(panel, 'click', '.pvi-adj', editDate);
    U.on(panel, 'change', '.pvi-cap', (e, inp) => { const it = items[cur]; it.caption = inp.value.trim(); L().update(S.fs, it.name, { caption: it.caption }); });
    U.on(panel, 'keydown', '.pvi-cap', (e, inp) => { if (e.key === 'Enter') inp.blur(); });
    function setInfo(on) {
      if (items[cur].video && on) { const v = curVideo(); if (v) v.pause(); }
      info = on; el.classList.toggle('pv-info-on', on);
      if (on) paintInfo();
      const c = curSlot(); if (!c) return;
      const from = { x: c.f.offsetLeft, y: c.f.offsetTop, w: c.f.offsetWidth, h: c.f.offsetHeight }, to = fit(items[cur], on);
      z = { s: 1, tx: 0, ty: 0 }; applyZ();
      NS.spring({ from: 0, to: 1, response: 0.42, damping: 1, onUpdate: p => setRect(c.f, lerpR(from, to, p)) });
    }
    function setImmersive(on) { immersive = on; el.classList.toggle('pv-immersive', on); api.setStatusBar(on || api.isDark() ? 'light' : 'dark'); }

    /* ---------- 打开/关闭 ---------- */
    function cellRect(it) {
      let cell = null;
      if (o.el && items[cur] === list[index]) cell = o.el;
      const top = S.nav.top.el;
      cell = cell && document.contains(cell) ? cell : U.q('.ph-cell[data-name="' + it.name + '"]', top);
      if (!cell) return null;
      let r = PH.rectIn(S, cell);
      if (r.y + r.h < api.screen.sat + 50 || r.y > H() - api.screen.sab - 60) {
        const sc = cell.closest('.ios-scroll');
        if (sc) { sc.scrollTop += r.y - H() / 2 + r.h / 2; r = PH.rectIn(S, cell); }
      }
      return r;
    }
    function setP(p) { bg.style.opacity = p; el.style.setProperty('--pv-ui', U.clamp(p * 1.4 - 0.4, 0, 1)); }
    const close = function (instant) {
      if (closed) return; closed = true;
      const v = curVideo(); if (v) v.pause();
      el.classList.remove('pv-info-on');
      S.viewer = null;
      api.setStatusBar('auto');
      api.listen && null;
      window.removeEventListener('keydown', onKey);
      const c = curSlot(), it = items[cur];
      if (instant || !c) { el.remove(); return; }
      const r0 = { x: c.f.offsetLeft, y: c.f.offsetTop, w: c.f.offsetWidth, h: c.f.offsetHeight };
      const cx = r0.x + r0.w / 2 + z.tx, cy = r0.y + r0.h / 2 + z.ty;
      const from = { x: cx - r0.w * z.s / 2, y: cy - r0.h * z.s / 2, w: r0.w * z.s, h: r0.h * z.s };
      c.f.style.transform = ''; track.style.transform = '';
      slots.forEach(x => { if (x !== c) x.s.style.visibility = 'hidden'; });
      const to = cellRect(it), b0 = parseFloat(bg.style.opacity || 1);
      el.classList.add('pv-closing');
      if (!to) { NS.tween({ from: 1, to: 0, duration: 220, onUpdate: p => { el.style.opacity = p; }, onDone: () => el.remove() }); return; }
      c.f.classList.add('pv-cropping');
      NS.spring({ from: 0, to: 1, response: 0.4, damping: 0.92, onUpdate: p => { setRect(c.f, lerpR(from, to, p)); c.f.style.borderRadius = (p * 2) + 'px'; bg.style.opacity = b0 * (1 - p); },
        onDone: () => el.remove() });
    };
    function go(d, v0) {
      const n = cur + d;
      if (!items[n]) { springTrack(0, v0); return; }
      const v = curVideo(); if (v) v.pause();
      const target = -d * (W() + GAP), from = parseFloat((track.style.transform.match(/translate3d\(([-\d.]+)px/) || [0, 0])[1]) || 0;
      if (pageAnim) pageAnim.stop();
      pageAnim = NS.spring({ from, to: target, velocity: v0 || 0, response: 0.36, damping: 1, onUpdate: x => { track.style.transform = 'translate3d(' + x + 'px,0,0)'; }, onDone: () => { cur = n; build(); } });
    }
    function springTrack(to, v0) {
      const from = parseFloat((track.style.transform.match(/translate3d\(([-\d.]+)px/) || [0, 0])[1]) || 0;
      if (pageAnim) pageAnim.stop();
      pageAnim = NS.spring({ from, to, velocity: v0 || 0, response: 0.36, damping: 1, onUpdate: x => { track.style.transform = 'translate3d(' + x + 'px,0,0)'; } });
    }

    /* ---------- 手势：翻页 / 平移 / 下拉关闭 / 上滑信息 / 捏合 / 双击 ---------- */
    const ptrs = new Map();
    let g = null, lastTap = 0, tapT = null, liveT = null;
    const pt = e => { const vr = S.view.getBoundingClientRect(), k = vr.width / W() || 1; return { x: (e.clientX - vr.left) / k, y: (e.clientY - vr.top) / k, t: performance.now() }; };
    function down(e) {
      if (closed || (e.pointerType === 'mouse' && e.button !== 0)) return;
      if (e.target.closest('.pv-top, .pv-bot, .pv-strip, .pv-vctl, .pv-panel')) return;
      const p = pt(e);
      ptrs.set(e.pointerId, p);
      if (anim) anim.stop();
      if (ptrs.size === 2) {
        const [a, b] = Array.from(ptrs.values());
        g = { kind: 'pinch', d0: Math.hypot(a.x - b.x, a.y - b.y) || 1, z0: Object.assign({}, z), m0: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } };
        clearTimeout(liveT);
        return;
      }
      if (ptrs.size > 2) return;
      g = { kind: 0, sx: p.x, sy: p.y, z0: Object.assign({}, z), samples: [p], t0: p.t };
      if (items[cur].live && !items[cur].video) liveT = setTimeout(() => { const c = curSlot(); if (c && g && !g.kind) { c.f.classList.remove('pv-liveplay'); void c.f.offsetWidth; c.f.classList.add('pv-liveplay'); NS.haptic(10); } }, 380);
      window.addEventListener('pointermove', move, { passive: false });
      window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
    }
    function move(e) {
      if (!ptrs.has(e.pointerId) || !g) return;
      const p = pt(e); ptrs.set(e.pointerId, p);
      if (g.kind === 'pinch') {
        const [a, b] = Array.from(ptrs.values()), d = Math.hypot(a.x - b.x, a.y - b.y), m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
        const s = U.clamp(g.z0.s * d / g.d0, 0.6, 6);
        z = g.z0; const nz = zoomAt(g.m0.x, g.m0.y, s); nz.tx += m.x - g.m0.x; nz.ty += m.y - g.m0.y; z = nz; applyZ();
        if (e.cancelable) e.preventDefault();
        return;
      }
      g.samples.push(p); while (g.samples.length > 2 && p.t - g.samples[0].t > 90) g.samples.shift();
      const dx = p.x - g.sx, dy = p.y - g.sy;
      if (!g.kind) {
        if (Math.hypot(dx, dy) < 8) return;
        clearTimeout(liveT);
        g.kind = z.s > 1.02 ? 'pan' : Math.abs(dx) > Math.abs(dy) ? 'page' : dy > 0 ? (info ? 'infoClose' : 'dismiss') : 'info';
        if (g.kind === 'dismiss') { el.classList.add('pv-dragging'); const v = curVideo(); if (v) v.pause(); }
      }
      if (e.cancelable) e.preventDefault();
      if (g.kind === 'pan') { z = clampZ({ s: z.s, tx: g.z0.tx + dx, ty: g.z0.ty + dy }, true); applyZ(); }
      else if (g.kind === 'page') {
        const atEdge = (dx > 0 && !items[cur - 1]) || (dx < 0 && !items[cur + 1]);
        track.style.transform = 'translate3d(' + (atEdge ? NS.rubberBand(dx, 0, 0, 260) : dx) + 'px,0,0)';
      } else if (g.kind === 'dismiss') {
        const k = 1 - Math.min(0.45, Math.max(0, dy) / H() * 0.9);
        z = { s: k, tx: dx, ty: dy }; applyZ();
        bg.style.opacity = String(1 - Math.min(1, Math.max(0, dy) / (H() * 0.35)));
      } else if (g.kind === 'info' || g.kind === 'infoClose') {
        z = { s: 1, tx: 0, ty: g.kind === 'info' ? Math.max(-panelH() * 0.6, dy * 0.6) : Math.max(0, dy) * 0.6 }; applyZ();
      }
    }
    function up(e) {
      if (!ptrs.has(e.pointerId)) return;
      ptrs.delete(e.pointerId);
      clearTimeout(liveT);
      const c = curSlot(); if (c) c.f.classList.remove('pv-liveplay');
      if (g && g.kind === 'pinch') {
        if (ptrs.size) { const q = Array.from(ptrs.values())[0]; g = { kind: 'pan', sx: q.x, sy: q.y, z0: Object.assign({}, z), samples: [q] }; return; }
        animZ(z.s < 1 ? { s: 1, tx: 0, ty: 0 } : clampZ({ s: Math.min(z.s, 5), tx: z.tx, ty: z.ty }));
        g = null; cleanup(); return;
      }
      if (ptrs.size) return;
      cleanup();
      const gg = g; g = null;
      if (!gg) return;
      const p = pt(e), a = gg.samples[0], dt = Math.max(1, p.t - a.t), vx = (p.x - a.x) / dt * 1000, vy = (p.y - a.y) / dt * 1000, dx = p.x - gg.sx, dy = p.y - gg.sy;
      el.classList.remove('pv-dragging');
      if (!gg.kind) { tap(p); return; }
      if (gg.kind === 'pan') animZ(clampZ(z));
      else if (gg.kind === 'page') { if (dx < -W() * 0.28 || vx < -450) go(1, vx); else if (dx > W() * 0.28 || vx > 450) go(-1, vx); else springTrack(0, vx); }
      else if (gg.kind === 'dismiss') { if (dy > 110 || vy > 650) close(); else { animZ({ s: 1, tx: 0, ty: 0 }); NS.tween({ from: parseFloat(bg.style.opacity) || 0, to: 1, duration: 200, onUpdate: x => { bg.style.opacity = x; } }); } }
      else if (gg.kind === 'info') { z = { s: 1, tx: 0, ty: 0 }; applyZ(); if (dy < -50 || vy < -400) setInfo(true); }
      else if (gg.kind === 'infoClose') { z = { s: 1, tx: 0, ty: 0 }; applyZ(); if (dy > 50 || vy > 400) setInfo(false); }
    }
    function cleanup() { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); }
    function tap(p) {
      const now = performance.now();
      if (now - lastTap < 300) {
        clearTimeout(tapT); lastTap = 0;
        if (items[cur].video) return;
        animZ(z.s > 1.05 ? { s: 1, tx: 0, ty: 0 } : clampZ(zoomAt(p.x, p.y, 2.6)));
        return;
      }
      lastTap = now;
      tapT = setTimeout(() => {
        if (closed) return;
        if (items[cur].video && !info) { const v = curVideo(); if (v) { if (v.paused) { v.play().catch(() => {}); setImmersive(true); } else { v.pause(); setImmersive(false); } return; } }
        if (info) setInfo(false); else setImmersive(!immersive);
      }, 290);
    }
    function onKey(e) {
      if (closed || !api.isActive()) return;
      if (e.key === 'ArrowRight') go(1); else if (e.key === 'ArrowLeft') go(-1); else if (e.key === 'Escape') close();
    }
    el.addEventListener('pointerdown', down);
    el.addEventListener('wheel', e => {
      if (!e.ctrlKey && Math.abs(e.deltaX) < 30) return;
      e.preventDefault();
      if (e.ctrlKey) { const p = pt(e); z = clampZ(zoomAt(p.x, p.y, U.clamp(z.s * Math.exp(-e.deltaY / 200), 1, 5))); applyZ(); }
      else if (!el._wheelLock) { el._wheelLock = 1; setTimeout(() => { el._wheelLock = 0; }, 450); go(e.deltaX > 0 ? 1 : -1); }
    }, { passive: false });
    window.addEventListener('keydown', onKey);

    /* ---------- 按钮 ---------- */
    U.q('.pv-back', el).addEventListener('click', () => close());
    U.on(strip, 'click', 'i', (e, t) => { const i = +t.getAttribute('data-i'); if (i !== cur) { cur = i; build(); } });
    U.q('.pv-inf', el).addEventListener('click', () => setInfo(!info));
    U.q('.pv-play', el).addEventListener('click', () => { const v = curVideo(); if (v) { if (v.paused) v.play().catch(() => {}); else v.pause(); } });
    U.q('.pv-share', el).addEventListener('click', () => PH.share(S, [items[cur]]));
    U.q('.pv-edit', el).addEventListener('click', () => PH.edit(S, items[cur]));
    U.q('.pv-fav', el).addEventListener('click', e => {
      const it = items[cur], on = !it.fav;
      it.fav = on ? 1 : 0;
      L().setFav(S.fs, it.name, on);
      chrome();
      if (on) { const b = e.currentTarget; b.classList.remove('pv-pop'); void b.offsetWidth; b.classList.add('pv-pop'); NS.haptic(8); }
    });
    U.q('.pv-del', el).addEventListener('click', () => {
      const it = items[cur];
      api.sheet({ message: '此' + (it.video ? '视频' : '照片') + '将从你所有设备上的 iCloud 照片中删除。它将在"最近删除"中保留 30 天。', items: [{ text: '删除' + (it.video ? '视频' : '照片'), style: 'destructive', onTap: () => {
        const c = curSlot();
        if (c) { c.f.style.transition = 'transform .28s, opacity .28s'; c.f.style.transform = 'scale(.6)'; c.f.style.opacity = '0'; }
        setTimeout(() => {
          try { L().remove(S.fs, it.name); } catch (err) { console.warn(err); }
          items = items.filter(x => x.name !== it.name);
          if (!items.length) { close(true); return; }
          cur = Math.min(cur, items.length - 1); build();
        }, 260);
      } }] });
    });
    U.q('.pv-more', el).addEventListener('click', e => {
      const it = items[cur];
      api.sheet({ menu: true, anchor: e.currentTarget, items: [
        it.video ? null : { text: '拷贝', icon: 'square-on-square', onTap: () => PH.copy(S, it) },
        { text: '复制', icon: 'ph-dup', onTap: () => PH.duplicate(S, [it]) },
        { text: it.hidden ? '取消隐藏' : '隐藏', icon: it.hidden ? 'eye' : 'eye-slash', onTap: () => { const on = !it.hidden; close(true); PH.setHidden(S, [it], on); } },
        { text: '添加到相簿', icon: 'photo-stack', sep: true, onTap: () => PH.addToAlbum(S, [it]) },
        { text: '存储到"文件"', icon: 'folder', onTap: () => PH.toFiles(S, [it]) },
        { text: '幻灯片放映', icon: 'play-circle-fill', onTap: () => { close(true); PH.playMemory(S, { title: '幻灯片放映', list: items.slice(cur).concat(items.slice(0, cur)) }); } },
        { text: '调整日期和时间', icon: 'calendar', onTap: editDate }
      ].filter(Boolean) });
    });

    /* ---------- 入场 ---------- */
    build();
    S.viewer = { el, close, sync, get item() { return items[cur]; } };
    function sync() {
      const fresh = new Map(S.items.map(x => [x.name, x]));
      const name = items[cur] && items[cur].name;
      items = items.map(x => fresh.get(x.name)).filter(Boolean);
      if (!items.length) { close(true); return; }
      const i = items.findIndex(x => x.name === name);
      if (i >= 0) { cur = i; chrome(); } else { cur = Math.min(cur, items.length - 1); build(); }
    }
    api.setStatusBar(api.isDark() ? 'light' : 'dark');
    const c = curSlot(), target = fit(items[cur], false), from = o.instant ? null : cellRect(items[cur]);
    if (!from) { setP(1); el.classList.add('pv-fadein'); return S.viewer; }
    setP(0);
    c.f.classList.add('pv-cropping');
    setRect(c.f, from);
    anim = NS.spring({ from: 0, to: 1, response: 0.42, damping: 0.86, onUpdate: p => { setRect(c.f, lerpR(from, target, p)); setP(Math.min(1, p)); },
      onDone: () => { c.f.classList.remove('pv-cropping'); setRect(c.f, target); setP(1); anim = null; } });
    return S.viewer;
  };
})();

/* ---------- 照片（三）：子页面（网格/最近几天/人物/回忆/相簿/已隐藏/重复项/最近删除/搜索）、共享表、拷贝、回忆播放器 ---------- */
(function () {
  'use strict';
  const NS = OSSim.ns.ios;
  const U = OSSim.u;
  const PH = NS.photosParts;
  const L = () => NS.photoLib;
  const bgOf = (S, x, extra) => 'style="background-image:url(' + L().url(S.fs, x) + ');' + (extra || '') + '"';
  const gridHTML = (S, list, o) => '<div class="ph-grid">' + list.map((it, i) => PH.cellHTML(S, it, i, o)).join('') + '</div>';

  /* 通用网格页（相簿、人物、媒体类型、某一天……） */
  PH.pushGrid = function (S, title, getList, o) {
    o = o || {};
    let list = [];
    return S.nav.push({
      title, large: true, cls: 'ph-sub', backTitle: o.back, right: o.right,
      render(el, page) {
        page.content.innerHTML = '<div class="ph-sub-count"></div><div class="ph-sub-grid"></div><div class="ph-sub-foot"></div>';
        PH.bindGrid(S, U.q('.ph-sub-grid', el), () => list, { noSelect: true });
        page.spec.reload(page);
      },
      reload(page) {
        list = getList();
        U.q('.ph-sub-count', page.content).textContent = list.length ? PH.countText(list) : '';
        U.q('.ph-sub-grid', page.content).innerHTML = list.length ? gridHTML(S, list) : S.api.ui.empty(o.emptyIcon || 'photo-stack', o.emptyTitle || '没有照片', o.emptyText || '相关的照片和视频会显示在这里。');
        U.q('.ph-sub-foot', page.content).textContent = list.length > 9 ? PH.countText(list) : '';
      }
    });
  };

  /* 最近几天：按天分组 */
  PH.pushDays = function (S) {
    return S.nav.push({
      title: '最近几天', large: true, cls: 'ph-sub',
      render(el, page) { PH.bindGrid(S, page.content, () => page._all || [], { noSelect: true }); page.spec.reload(page); },
      reload(page) {
        let all = [];
        page.content.innerHTML = (S._days || []).map(g => {
          const list = g.list.slice().reverse(), base = all.length;
          all = all.concat(list);
          const locs = Array.from(new Set(list.map(i => i.loc).filter(Boolean))).slice(0, 2).join('、');
          return '<div class="ph-dayblk"><div class="ph-dayh"><b>' + L().dayLabel(list[0].t) + '</b><span>' + U.esc(locs) + '</span></div><div class="ph-grid">' + list.map((it, i) => PH.cellHTML(S, it, base + i)).join('') + '</div></div>';
        }).join('') || S.api.ui.empty('calendar', '最近没有照片', '最近 30 天拍摄的照片会按天显示在这里。');
        page._all = all;
      }
    });
  };

  /* 人物与宠物 */
  PH.pushPeople = function (S) {
    return S.nav.push({
      title: '人物与宠物', large: true, cls: 'ph-sub',
      render(el) {
        const ppl = PH.people(S);
        el.innerHTML = '<div class="ph-pgrid">' + ppl.map((p, i) => {
          const key = p.list.find(x => x.focus) || p.list[0], fc = key.focus || [0.5, 0.5];
          return '<div class="ph-face big" data-p="' + i + '"><i ' + bgOf(S, key, 'background-size:260%;background-position:' + Math.round(fc[0] * 100) + '% ' + Math.round(fc[1] * 100) + '%') + '></i><b>' + U.esc(p.name) + '</b><span>' + p.list.length + ' 项 · ' + (p.pet ? '宠物' : '人物') + '</span></div>';
        }).join('') + '</div><p class="ph-note">照片会在 iPhone 锁定并接通电源时识别人物和宠物。</p>';
        U.on(el, 'click', '.ph-face', (e, d) => { const p = ppl[+d.getAttribute('data-p')]; PH.pushGrid(S, p.name, () => S.items.filter(i => i.pet === p.name || i.person === p.name)); });
      }
    });
  };

  /* 回忆 */
  PH.pushMemories = function (S) {
    return S.nav.push({
      title: '回忆', large: true, cls: 'ph-sub',
      render(el) {
        const mem = PH.memories(S);
        el.innerHTML = '<div class="ph-memlist">' + mem.map((m, i) => '<div class="ph-mem wide" data-m="' + i + '"><i ' + bgOf(S, m.key) + '></i><div class="ph-shade"></div><div class="ph-mem-t"><b>' + U.esc(m.title) + '</b><span>' + PH.rangeLabel(m.list) + ' · ' + m.list.length + ' 项</span></div><span class="ph-memplay">' + NS.sf('ph-play', { size: 18, color: '#fff' }) + '</span></div>').join('') + '</div>';
        U.on(el, 'click', '.ph-mem', (e, d) => PH.playMemory(S, mem[+d.getAttribute('data-m')]));
      }
    });
  };

  /* 相簿（两列）+ 新建相簿 */
  PH.newAlbum = function (S, then) {
    S.api.alert({ title: '新建相簿', message: '为此相簿输入名称。', input: { placeholder: '标题' }, buttons: [{ text: '取消', style: 'cancel' }, { text: '存储', onTap: v => {
      v = (v || '').trim(); if (!v) return;
      const m = L().meta(S.fs);
      if (!m.albums.some(a => a.name === v)) m.albums.push({ name: v, tag: v });
      L().saveMeta(S.fs, m);
      if (then) then(v);
    } }] });
  };
  PH.pushAlbums = function (S) {
    return S.nav.push({
      title: '相簿', large: true, cls: 'ph-sub',
      right: [{ icon: 'plus', onTap: () => PH.newAlbum(S) }],
      render(el, page) { U.on(page.content, 'click', '.ph-alb', (e, d) => { const i = +d.getAttribute('data-a'); PH.pushGrid(S, PH.albums(S)[i].name, () => (PH.albums(S)[i] || { list: [] }).list, { back: '相簿' }); }); page.spec.reload(page); },
      reload(page) {
        page.content.innerHTML = '<div class="ph-agrid">' + PH.albums(S).map((a, i) => {
          const key = a.list[a.list.length - 1];
          return '<div class="ph-alb" data-a="' + i + '"><i ' + (key ? bgOf(S, key) : '') + '>' + (a.fav ? '<em>' + NS.sf('heart-fill', { size: 16, color: '#fff' }) + '</em>' : '') + (key ? '' : NS.sf('photo-stack', { size: 36, weight: 1.3 })) + '</i><b>' + U.esc(a.name) + '</b><span>' + a.list.length + '</span></div>';
        }).join('') + '</div>';
      }
    });
  };
  PH.addToAlbum = function (S, list, anchor) {
    const m = L().meta(S.fs);
    const put = tag => { list.forEach(it => { const tags = (it.tags || []).slice(); if (tags.indexOf(tag) < 0) tags.push(tag); L().update(S.fs, it.name, { tags }); }); S.api.toast('已添加到"' + (m.albums.find(a => a.tag === tag) || { name: tag }).name + '"'); };
    S.api.sheet({ title: '添加到相簿', items: m.albums.map(a => ({ text: a.name, onTap: () => put(a.tag) })).concat([{ text: '新建相簿…', onTap: () => PH.newAlbum(S, put) }]) });
  };

  /* 已隐藏 */
  PH.setHidden = function (S, list, on) {
    list.forEach(it => L().update(S.fs, it.name, { hidden: on ? 1 : 0 }));
    S.api.toast(on ? '已隐藏 ' + list.length + ' 项，可在"已隐藏"相簿中查看' : '已取消隐藏');
  };
  PH.pushHidden = function (S) {
    return PH.pushGrid(S, '已隐藏', () => S.hidden.slice(), { emptyIcon: 'eye-slash', emptyTitle: '没有隐藏的项目', emptyText: '在照片的"…"菜单中选择"隐藏"，项目就会只显示在这里。' });
  };

  /* 重复项：内容完全相同的照片，可合并（保留最早的一张，其余移到最近删除） */
  PH.dupGroups = function (S) {
    const map = new Map();
    S.items.forEach(it => { let d = ''; try { d = S.fs.read(it.path); } catch (e) {} const k = NS.hash(d) + ':' + d.length; if (!map.has(k)) map.set(k, []); map.get(k).push(it); });
    return Array.from(map.values()).filter(g => g.length > 1);
  };
  PH.pushDups = function (S) {
    return S.nav.push({
      title: '重复项', large: true, cls: 'ph-sub',
      render(el, page) {
        U.on(page.content, 'click', '.ph-merge', (e, b) => {
          const g = page._groups[+b.getAttribute('data-g')];
          S.api.sheet({ message: '合并会保留质量最高、信息最完整的一张，其余 ' + (g.length - 1) + ' 张移到"最近删除"。', items: [{ text: '合并 ' + g.length + ' 张照片', onTap: () => { g.slice(1).forEach(it => L().remove(S.fs, it.name)); S.api.toast('已合并'); } }] });
        });
        PH.bindGrid(S, page.content, () => page._all || [], { noSelect: true });
        page.spec.reload(page);
      },
      reload(page) {
        const gs = page._groups = PH.dupGroups(S);
        let all = [];
        page.content.innerHTML = gs.length ? gs.map((g, k) => { const base = all.length; all = all.concat(g); return '<div class="ph-dupblk"><div class="ph-dayh"><b>' + g.length + ' 张完全相同</b><button class="ios-btn ph-merge" data-g="' + k + '">合并</button></div><div class="ph-grid">' + g.map((it, i) => PH.cellHTML(S, it, base + i)).join('') + '</div></div>'; }).join('')
          : S.api.ui.empty('ph-dup', '没有重复项', '图库中完全相同的照片会显示在这里，可以一键合并。');
        page._all = all;
      }
    });
  };

  /* 最近删除：剩余天数、恢复 / 永久删除 */
  PH.pushDeleted = function (S) {
    let list = [];
    const left = it => Math.max(1, 30 - Math.floor((Date.now() - (it.del || Date.now())) / 864e5)) + ' 天';
    return S.nav.push({
      title: '最近删除', large: true, cls: 'ph-sub',
      right: [{ icon: 'ellipsis-circle', onTap: (e, b) => { if (!list.length) return; S.api.sheet({ menu: true, anchor: b, items: [
        { text: '全部恢复', icon: 'arrow-clockwise', onTap: () => { const n = list.length; list.forEach(it => L().restore(S.fs, it.name)); S.api.toast('已恢复 ' + n + ' 项'); } },
        { text: '全部删除', icon: 'trash', style: 'destructive', onTap: () => S.api.sheet({ message: '这些项目将被永久删除。此操作无法撤销。', items: [{ text: '从此 iPhone 删除 ' + list.length + ' 项', style: 'destructive', onTap: () => list.forEach(it => L().purge(S.fs, it.name)) }] }) }
      ] }); } }],
      render(el, page) {
        el.innerHTML = '<p class="ph-note top">照片和视频在被永久删除前会显示剩余天数，最长保留 30 天。</p><div class="ph-sub-grid"></div>';
        PH.bindGrid(S, U.q('.ph-sub-grid', el), () => list, { noSelect: true, onTap: it => S.api.sheet({ message: (it.video ? '视频' : '照片') + '将在 ' + left(it) + '后永久删除', items: [
          { text: '恢复', onTap: () => { L().restore(S.fs, it.name); S.api.toast('已恢复到图库'); } },
          { text: '从此 iPhone 删除', style: 'destructive', onTap: () => S.api.sheet({ message: '此项目将被永久删除。此操作无法撤销。', items: [{ text: '删除' + (it.video ? '视频' : '照片'), style: 'destructive', onTap: () => L().purge(S.fs, it.name) }] }) }
        ] }) });
        page.spec.reload(page);
      },
      reload(page) {
        list = L().deleted(S.fs);
        U.q('.ph-sub-grid', page.content).innerHTML = list.length ? gridHTML(S, list, { badge: left, fav: false }) : S.api.ui.empty('trash', '没有最近删除的项目', '删除的照片和视频会在这里保留 30 天。');
      }
    });
  };

  /* ---------- 搜索 ---------- */
  const CHIPS = ['猫', '狗', '日落', '海', '夜景', '花', '旅行', '雪山', '咖啡', '秋天', '云', '星空'];
  function match(it, q) {
    const d = new Date(it.t), words = [it.loc, it.pet, it.person, it.caption, (it.tags || []).join(' '), (d.getMonth() + 1) + '月', d.getFullYear() + '年', L().dayLabel(it.t),
      it.video ? '视频' : '照片', it.live ? '实况' : '', it.portrait ? '人像' : '', it.pano ? '全景' : '', it.fav ? '个人收藏 收藏 喜欢' : '', it.selfie ? '自拍' : '', it.taken ? '相机' : ''].join(' ').toLowerCase();
    return q.toLowerCase().split(/\s+/).every(w => words.indexOf(w) >= 0);
  }
  PH.pushSearch = function (S) {
    let res = [];
    const page = S.nav.push({
      title: '搜索', large: true, cls: 'ph-sub ph-search',
      search: { placeholder: '地点、物体、人物…', onInput: q => paint(q), onSubmit: q => paint(q) },
      render(el) { el.innerHTML = '<div class="ph-sres"></div>'; PH.bindGrid(S, U.q('.ph-sres', el), () => res, { noSelect: true }); }
    });
    function paint(q) {
      const box = U.q('.ph-sres', page.content);
      if (!q) {
        res = [];
        const locs = Array.from(new Set(S.items.map(i => i.loc).filter(x => x && x !== '家'))).reverse().slice(0, 8);
        box.innerHTML = '<div class="ph-sh">类别</div><div class="ph-chips">' + CHIPS.map(c => {
          const it = S.items.slice().reverse().find(i => match(i, c));
          return it ? '<button class="ph-chip" data-q="' + c + '"><i ' + bgOf(S, it) + '></i><span>' + c + '</span></button>' : '';
        }).join('') + '</div><div class="ph-sh">地点</div><div class="ph-locs">' + locs.map(l => '<button class="ph-loc" data-q="' + U.esc(l) + '">' + NS.sf('location-fill', { size: 15 }) + '<span>' + U.esc(l) + '</span><em>' + S.items.filter(i => i.loc === l).length + '</em></button>').join('') + '</div>';
        return;
      }
      res = S.items.filter(i => match(i, q)).reverse();
      box.innerHTML = res.length ? '<div class="ph-sh">' + U.esc(PH.countText(res)) + '</div>' + gridHTML(S, res) : '<div class="ph-nores"><b>无结果</b><span>没有找到"' + U.esc(q) + '"的结果。试试新的搜索。</span></div>';
    }
    page.spec.reload = () => paint(page.searchBar ? page.searchBar.value : '');
    U.on(page.content, 'click', '.ph-chip, .ph-loc', (e, b) => { const q = b.getAttribute('data-q'); page.searchBar.input.value = q; page.searchBar.el.classList.add('has-text', 'focused'); paint(q); });
    paint('');
    setTimeout(() => { try { page.searchBar.input.focus({ preventScroll: true }); } catch (e) {} }, 480);
    return page;
  };

  /* ---------- 拷贝到剪贴板（PNG） ---------- */
  PH.copy = function (S, it) {
    const api = S.api;
    if (it.video || !navigator.clipboard || !window.ClipboardItem) { api.toast('无法拷贝此项目'); return; }
    const blob = new Promise((res, rej) => {
      const img = new Image();
      img.onload = () => {
        const k = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas');
        c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        c.toBlob(b => b ? res(b) : rej(new Error('blob')), 'image/png');
      };
      img.onerror = rej;
      img.src = L().url(S.fs, it);
    });
    navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]).then(() => api.toast('已拷贝'), () => api.toast('无法访问剪贴板'));
  };
  PH.duplicate = function (S, list) {
    list.forEach(it => { const n = L().add(S.fs, S.fs.read(it.path), { mime: it.mime, w: it.w, h: it.h, loc: it.loc, tags: it.tags, live: it.live, dur: it.dur, cam: it.cam }); L().update(S.fs, n, { t: it.t + 1000, taken: it.taken || 0 }); });
    S.api.toast('已复制 ' + list.length + ' 项');
  };
  PH.toFiles = function (S, list) {
    const dir = '/var/mobile/Documents/下载';
    S.fs.mkdir(dir, { parents: true });
    list.forEach(it => { const ext = it.name.split('.').pop(); S.fs.cp(it.path, dir + '/' + S.fs.uniqueName(dir, it.name.replace(/\.[^.]+$/, ''), '.' + ext)); });
    S.api.toast('已存储到"文件"›下载');
  };
  PH.toNotes = function (S, list) {
    const dir = '/var/mobile/Library/Notes', d = new Date(), title = '照片 ' + (d.getMonth() + 1) + '月' + d.getDate() + '日';
    S.fs.write(dir + '/' + S.fs.uniqueName(dir, title, '.txt'), title + '\n' + list.map(i => '[[照片:' + i.name + ']]').join('\n') + '\n', { parents: true });
    S.api.toast('已新建备忘录"' + title + '"');
  };

  /* ---------- 共享表 ---------- */
  PH.share = function (S, list) {
    if (!list.length) return;
    const api = S.api, first = list[0], photos = list.filter(i => !i.video);
    const apps = [['notes', '备忘录', () => PH.toNotes(S, list)], ['files', '存储到"文件"', () => PH.toFiles(S, list)]].filter(a => NS.app(a[0]));
    api.ui.sheet({
      cls: 'ph-share grouped', height: Math.min(api.screen.h - api.screen.sat - 30, 560) + 'px',
      render(el, sh) {
        el.innerHTML = '<div class="phs-head"><i ' + bgOf(S, first) + '></i><div><b>已选择 ' + list.length + ' ' + (list.every(i => i.video) ? '个视频' : '项') + '</b><span>' + U.esc(first.loc || L().dayLabel(first.t)) + '</span></div><button class="phs-x">' + NS.sf('xmark', { size: 14, weight: 3 }) + '</button></div>' +
          '<div class="phs-apps ios-hscroll"><div class="phs-in">' + apps.map((a, i) => '<button class="phs-a" data-a="' + i + '">' + NS.iconHTML(a[0], 62) + '<span>' + a[1] + '</span></button>').join('') + '</div></div><div class="phs-acts"></div>';
        U.q('.phs-x', el).addEventListener('click', () => sh.close());
        U.on(el, 'click', '.phs-a', (e, b) => { sh.close(); apps[+b.getAttribute('data-a')][2](); });
        U.q('.phs-acts', el).appendChild(api.ui.group({ rows: [
          list.length === 1 && photos.length === 1 ? { title: '拷贝照片', icon: 'square-on-square', onTap: () => { sh.close(); PH.copy(S, first); } } : null,
          { title: '添加到相簿', icon: 'photo-stack', onTap: () => { sh.close(); PH.addToAlbum(S, list); } },
          { title: '复制', icon: 'ph-dup', onTap: () => { sh.close(); PH.duplicate(S, list); } },
          { title: '隐藏', icon: 'eye-slash', onTap: () => { sh.close(); if (S.viewer) S.viewer.close(true); PH.setHidden(S, list, true); if (S.selecting) PH.setSelecting(S, false); } },
          { title: '幻灯片放映', icon: 'play-circle-fill', onTap: () => { sh.close(); if (S.viewer) S.viewer.close(true); PH.playMemory(S, { title: '幻灯片放映', list }); } },
          { title: '存储到"文件"', icon: 'folder', onTap: () => { sh.close(); PH.toFiles(S, list); } }
        ] }));
      }
    });
  };

  /* 账户卡片（右上角头像） */
  PH.account = function (S) {
    const api = S.api, name = api.sys.get('userName') || '林小满';
    api.ui.sheet({
      title: '', cls: 'grouped', right: [{ text: '完成', bold: true }],
      render(el, sh) {
        el.innerHTML = '<div class="ph-acct">' + NS.avatarHTML(name, 84, { color: '#8e9aaf' }) + '<b>' + U.esc(name) + '</b><span>' + U.esc(api.sys.get('appleId') || '') + '</span></div>';
        api.ui.list(el, [
          { header: 'iCloud 照片', footer: '图库已与 iCloud 同步。', rows: [{ title: '图库', value: PH.countText(S.items), icon: { sf: 'cloud-fill', bg: '#3e8ef7' } }, { title: '最近删除', value: String(L().deleted(S.fs).length), chevron: true, icon: { sf: 'trash', bg: '#8e8e93' }, onTap: () => { sh.close(); PH.pushDeleted(S); } }] },
          { rows: [{ title: '通知', chevron: true, icon: { sf: 'bell-fill', bg: '#ff3b30' }, onTap: () => api.open('settings', { page: 'notifications' }) }, { title: '设置', chevron: true, icon: { app: 'settings' }, onTap: () => api.open('settings') }] }
        ]);
      }
    });
  };

  /* ---------- 回忆 / 幻灯片放映 ---------- */
  PH.playMemory = function (S, m) {
    if (!m || !m.list || !m.list.length) return;
    if (S.memory) S.memory.close();
    const api = S.api, list = m.list;
    const el = U.h('<div class="ph-memplayer"><div class="pm-stage"></div><div class="pm-title"><b>' + U.esc(m.title || '') + '</b><span>' + PH.rangeLabel(list.slice().sort((a, b) => a.t - b.t)) + '</span></div>' +
      '<div class="pm-bars">' + list.map(() => '<i><em></em></i>').join('') + '</div><button class="pm-x">' + NS.sf('xmark', { size: 15, weight: 3, color: '#fff' }) + '</button><button class="pm-pp">' + NS.sf('pause-fill', { size: 15, color: '#fff' }) + '</button></div>');
    S.view.appendChild(el);
    api.setStatusBar('light');
    const stage = U.q('.pm-stage', el), bars = U.qa('.pm-bars i', el), DUR = 3200;
    let i = -1, t = null, closed = false, paused = false;
    function show(n) {
      if (closed) return;
      i = (n + list.length) % list.length;
      const img = U.h('<div class="pm-img pm-kb' + (i % 3) + '" style="background-image:url(' + L().url(S.fs, list[i]) + ');animation-duration:' + (DUR + 900) + 'ms"></div>');
      stage.appendChild(img);
      requestAnimationFrame(() => img.classList.add('on'));
      const old = U.qa('.pm-img', stage); if (old.length > 2) old[0].remove();
      bars.forEach((b, k) => { b.className = k < i ? 'done' : k === i ? 'run' : ''; U.q('em', b).style.animationDuration = DUR + 'ms'; });
      el.classList.toggle('pm-past', i > 0);
      clearTimeout(t);
      if (!paused) t = setTimeout(() => { if (i === list.length - 1) close(); else show(i + 1); }, DUR);
    }
    function close() { if (closed) return; closed = true; clearTimeout(t); el.classList.add('pm-out'); setTimeout(() => el.remove(), 320); api.setStatusBar('auto'); S.memory = null; }
    U.q('.pm-x', el).addEventListener('click', e => { e.stopPropagation(); close(); });
    U.q('.pm-pp', el).addEventListener('click', e => {
      e.stopPropagation(); paused = !paused; el.classList.toggle('pm-paused', paused);
      e.currentTarget.innerHTML = NS.sf(paused ? 'ph-play' : 'pause-fill', { size: 15, color: '#fff' });
      if (paused) clearTimeout(t); else show(i);
    });
    el.addEventListener('click', e => { const r = el.getBoundingClientRect(); show(e.clientX - r.left < r.width / 3 ? i - 1 : i + 1); });
    S.memory = { close };
    show(0);
  };
})();

/* ===================== 照片编辑（查看器底栏"编辑"）：调整 / 滤镜 / 裁剪旋转，完成后替换原图或存为新照片 ===================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ios;
  const U = OSSim.u;
  const PH = NS.photosParts;
  const L = () => NS.photoLib;
  const FILTERS = [['原始', ''], ['鲜明', 'saturate(1.35) contrast(1.1)'], ['鲜暖色', 'saturate(1.25) sepia(.22) brightness(1.04)'], ['鲜冷色', 'saturate(1.2) hue-rotate(-14deg) brightness(1.02)'],
    ['戏剧', 'contrast(1.35) saturate(.85) brightness(.95)'], ['单色', 'grayscale(1)'], ['银色调', 'grayscale(1) contrast(1.15) brightness(1.08)'], ['黑白', 'grayscale(1) contrast(1.5) brightness(.9)']];
  const ADJ = [['bright', '亮度', 'sun-max-fill', -1], ['contrast', '对比度', 'circle', -1], ['sat', '饱和度', 'drop-fill', -1], ['warm', '色温', 'thermometer', -1], ['vig', '晕影', 'moon-fill', 0]];
  const RATIOS = [['原始', 0], ['正方形', 1], ['4:3', 4 / 3], ['3:4', 3 / 4], ['16:9', 16 / 9]];
  PH.edit = function (S, it) {
    const api = S.api, host = S.view;
    if (it.video) { api.toast('视频暂不支持编辑'); return; }
    const sf = (n, s) => NS.sf(n, { size: s || 22 });
    const ed = U.h('<div class="phe"><div class="phe-top"><button class="phe-b" data-a="cancel">取消</button><span class="phe-t">编辑</span><button class="phe-b ok" data-a="done">完成</button></div>' +
      '<div class="phe-view"><canvas></canvas></div><div class="phe-panel"></div>' +
      '<div class="phe-tabs"><button data-t="adj" class="on">' + sf('slider-horizontal') + '<span>调整</span></button><button data-t="flt">' + sf('sparkles') + '<span>滤镜</span></button><button data-t="crop">' + sf('camera-rotate') + '<span>裁剪</span></button></div></div>');
    host.appendChild(ed);
    api.setStatusBar('light');
    const cv = U.q('canvas', ed), panel = U.q('.phe-panel', ed);
    const E = { img: null, tab: 'adj', k: 'bright', ratio: 0, rot: 0, flip: 0, flt: 0, adj: { bright: 0, contrast: 0, sat: 0, warm: 0, vig: 0 }, dirty: false };
    const css = () => {
      const a = E.adj;
      let f = (FILTERS[E.flt][1] || '') + ' brightness(' + (1 + a.bright * 0.55) + ') contrast(' + (1 + a.contrast * 0.6) + ') saturate(' + (1 + a.sat * 0.9) + ')';
      if (a.warm > 0) f += ' sepia(' + (a.warm * 0.45) + ')'; else if (a.warm < 0) f += ' hue-rotate(' + (a.warm * 22) + 'deg)';
      return f;
    };
    function draw(c, maxDim) {
      const im = E.img; if (!im) return;
      const sw = im.naturalWidth || im.width, sh = im.naturalHeight || im.height, q = E.rot % 2;
      const rw = q ? sh : sw, rh = q ? sw : sh;
      let ow = rw, oh = rh;
      if (E.ratio) { if (rw / rh > E.ratio) ow = rh * E.ratio; else oh = rw / E.ratio; }
      const k = Math.min(1, maxDim / Math.max(ow, oh));
      const cw = Math.max(1, Math.round(ow * k)), ch = Math.max(1, Math.round(oh * k));
      c.width = cw; c.height = ch;
      const g = c.getContext('2d');
      g.save(); g.filter = css();
      g.translate(cw / 2, ch / 2); g.rotate(E.rot * Math.PI / 2); g.scale(E.flip ? -1 : 1, 1);
      g.drawImage(im, -sw * k / 2, -sh * k / 2, sw * k, sh * k);
      g.restore(); g.filter = 'none';
      if (E.adj.vig > 0) { const rg = g.createRadialGradient(cw / 2, ch / 2, Math.min(cw, ch) * 0.25, cw / 2, ch / 2, Math.max(cw, ch) * 0.75); rg.addColorStop(0, 'rgba(0,0,0,0)'); rg.addColorStop(1, 'rgba(0,0,0,' + (E.adj.vig * 0.85) + ')'); g.fillStyle = rg; g.fillRect(0, 0, cw, ch); }
    }
    let raf = 0;
    const redraw = () => { if (raf) return; raf = requestAnimationFrame(() => { raf = 0; draw(cv, 1000); }); };   // 拖滑块时每帧最多画一次
    function paintPanel() {
      U.qa('.phe-tabs button', ed).forEach(b => b.classList.toggle('on', b.getAttribute('data-t') === E.tab));
      panel.innerHTML = '';
      if (E.tab === 'adj') {
        const a = ADJ.find(x => x[0] === E.k), lo = a[3];
        panel.innerHTML = '<div class="phe-k">' + a[1] + ' <b>' + Math.round(E.adj[E.k] * 100) + '</b></div><div class="phe-icons">' + ADJ.map(x => '<button class="phe-ic' + (x[0] === E.k ? ' on' : '') + (E.adj[x[0]] ? ' set' : '') + '" data-k="' + x[0] + '">' + sf(x[2], 20) + '</button>').join('') + '</div>';
        const sl = api.ui.slider({ value: (E.adj[E.k] - lo) / (1 - lo), onInput: v => { E.adj[E.k] = Math.round((lo + v * (1 - lo)) * 100) / 100; E.dirty = true; U.q('.phe-k b', panel).textContent = Math.round(E.adj[E.k] * 100); redraw(); } });
        panel.appendChild(sl.el);
      } else if (E.tab === 'flt') {
        panel.innerHTML = '<div class="phe-flts ios-hscroll"><div>' + FILTERS.map((f, i) => '<button class="phe-f' + (i === E.flt ? ' on' : '') + '" data-i="' + i + '"><canvas width="70" height="70"></canvas><span>' + f[0] + '</span></button>').join('') + '</div></div>';
        U.qa('.phe-f canvas', panel).forEach((c, i) => { const im = E.img, s = Math.min(im.naturalWidth, im.naturalHeight), g = c.getContext('2d'); g.filter = FILTERS[i][1] || 'none'; g.drawImage(im, (im.naturalWidth - s) / 2, (im.naturalHeight - s) / 2, s, s, 0, 0, 70, 70); });
      } else {
        panel.innerHTML = '<div class="phe-crop">' + RATIOS.map(r => '<button class="phe-chip' + (E.ratio === r[1] ? ' on' : '') + '" data-r="' + r[1] + '">' + r[0] + '</button>').join('') + '</div>' +
          '<div class="phe-crop"><button class="phe-chip" data-x="rot">' + sf('arrow-clockwise', 16) + ' 旋转</button><button class="phe-chip' + (E.flip ? ' on' : '') + '" data-x="flip">' + sf('arrow-left-right', 16) + ' 翻转</button></div>';
      }
    }
    U.on(panel, 'click', '.phe-ic', (e, b) => { E.k = b.getAttribute('data-k'); paintPanel(); });
    U.on(panel, 'click', '.phe-f', (e, b) => { E.flt = +b.getAttribute('data-i'); E.dirty = true; U.qa('.phe-f', panel).forEach(x => x.classList.toggle('on', x === b)); redraw(); });
    U.on(panel, 'click', '[data-r]', (e, b) => { E.ratio = +b.getAttribute('data-r'); E.dirty = true; U.qa('[data-r]', panel).forEach(x => x.classList.toggle('on', x === b)); redraw(); });
    U.on(panel, 'click', '[data-x]', (e, b) => { if (b.getAttribute('data-x') === 'rot') E.rot = (E.rot + 1) % 4; else { E.flip = E.flip ? 0 : 1; b.classList.toggle('on', !!E.flip); } E.dirty = true; redraw(); });
    U.on(ed, 'click', '.phe-tabs button', (e, b) => { E.tab = b.getAttribute('data-t'); paintPanel(); });
    const close = () => { ed.classList.add('out'); setTimeout(() => ed.remove(), 220); api.setStatusBar(api.isDark() ? 'light' : 'dark'); };
    function save(overwrite) {
      const out = document.createElement('canvas'); draw(out, 2400);
      const data = out.toDataURL('image/jpeg', 0.92);
      const n = L().add(S.fs, data, { mime: 'image/jpeg', w: out.width, h: out.height, loc: it.loc, tags: it.tags, cam: it.cam });
      L().update(S.fs, n, { t: it.t + (overwrite ? 0 : 1000), fav: overwrite ? it.fav : 0, edited: 1 });
      if (overwrite) L().remove(S.fs, it.name);
      api.toast(overwrite ? '已存储编辑' : '已存储为新照片', { icon: 'checkmark' });
      close();
    }
    U.on(ed, 'click', '.phe-top .phe-b', (e, b) => {
      if (b.getAttribute('data-a') === 'cancel') { if (E.dirty) api.sheet({ items: [{ text: '放弃更改', style: 'destructive', onTap: close }] }); else close(); return; }
      if (!E.dirty) { close(); return; }
      api.sheet({ items: [{ text: '存储编辑（替换原照片）', onTap: () => save(true) }, { text: '存储为新照片', onTap: () => save(false) }] });
    });
    const img = new Image();
    img.onload = () => { E.img = img; paintPanel(); draw(cv, 1000); };
    img.onerror = () => { api.toast('无法载入照片'); close(); };
    img.src = L().url(S.fs, it, true);
  };
})();
