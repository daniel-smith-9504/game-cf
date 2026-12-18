/* ===========================================================
   macOS 应用 · 照片（自绘生成的风景照片网格、年/月/全部、单张浏览、编辑调整、收藏）
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  const NS = OSSim.ns.macos;
  const { h, esc, fmtDate } = OSSim.u;
  const cache = new Map();
  NS.photoUrl = function (p) {
    const k = p.seed + p.kind;
    if (!cache.has(k)) cache.set(k, OSSim.u.svgUrl(NS.photo(p.seed, p.kind)));
    return cache.get(k);
  };
  const PLACES = { mountain: '四姑娘山', sea: '三亚', forest: '莫干山', city: '上海', desert: '敦煌', aurora: '漠河', flower: '婺源', lake: '大理', snow: '长白山', sunset: '青岛' };

  NS.defineApp({
    id: 'photos', name: '照片', icon: 'photos', bundle: '照片.app', procName: 'Photos', keywords: 'photos 相册 图片 照片',
    titlebar: 'toolbar', sidebar: 200, w: 1020, h: 660, minW: 600, minH: 360, single: true,
    about: { version: '10.0', build: '742.3.120' },
    menus(api, S) {
      const P = api.ph, has = !!(P && api.win);
      return [
        { title: '文件', items: [{ label: '新建相簿', key: '⌘N', disabled: true }, { label: '导入…', key: '⇧⌘I', disabled: true }, '-', { label: '导出', disabled: !has || !P.cur(), sub: [{ label: '导出 1 张照片…', action: () => P.export() }] }, '-', { label: '关闭', key: '⌘W', disabled: !has, action: () => api.close() }] },
        S.stdEditMenu(),
        { title: '图像', items: [
          { label: '显示简介', key: '⌘I', disabled: !has || !P.cur(), action: () => P.info() },
          { label: '个人收藏', key: '.', disabled: !has || !P.cur(), action: () => P.fav() },
          { label: '向左旋转', key: '⌘R', disabled: !has || !P.cur(), action: () => P.rotate() }, '-',
          { label: '调整日期和时间…', disabled: true }, { label: '删除照片', key: '⌘⌫', disabled: !has || !P.cur(), action: () => P.del() }
        ] },
        { title: '显示', items: [
          { label: '年', key: '⌘1', disabled: !has, action: () => P.setMode('year') }, { label: '月', key: '⌘2', disabled: !has, action: () => P.setMode('month') }, { label: '全部照片', key: '⌘3', disabled: !has, action: () => P.setMode('all') }, '-',
          { label: '放大', key: '⌘+', disabled: !has, action: () => P.zoomBy(1) }, { label: '缩小', key: '⌘-', disabled: !has, action: () => P.zoomBy(-1) }
        ] }
      ];
    },
    render(body, api) {
      const S = api.shell, store = api.store;
      const meta = store.get('meta', {});   // { seed: { fav, del, rot, adj:{light,color,bw} } }
      const P = api.ph = { view: 'grid', mode: 'all', album: 'library', idx: -1, zoom: store.get('zoom', 4), sel: null };
      const save = () => store.set('meta', meta);
      const M = p => meta[p.seed] || (meta[p.seed] = {});
      body.innerHTML = '<div class="mx-sidebar ph-sb"></div><div class="mx-main ph-main"><div class="ph-grid-wrap"></div><div class="ph-one"><div class="ph-one-img"><img></div><div class="ph-edit"></div></div></div>';
      const sb = body.querySelector('.ph-sb'), wrap = body.querySelector('.ph-grid-wrap'), one = body.querySelector('.ph-one'), img = one.querySelector('img'), editEl = one.querySelector('.ph-edit');
      const SB = [['照片', [['library', '图库', 'photo'], ['favs', '个人收藏', 'heart'], ['recent', '最近项目', 'clock'], ['map', '地图', 'location']]],
        ['媒体类型', [['landscape', '风景', 'photo'], ['shots', '截屏', 'desktop'], ['live', '实况照片', 'sparkle']]],
        ['相簿', [['travel', '旅行', 'folder'], ['night', '夜景', 'folder']]]];
      sb.innerHTML = SB.map(([hd, items]) => '<div class="mx-sb-head">' + hd + '</div>' + items.map(([k, n, ic]) => '<div class="mx-sb-item" data-al="' + k + '">' + NS.sym(ic) + '<span class="mx-sb-label">' + n + '</span></div>').join('')).join('');
      const tbGrid = '<div class="ph-zoom"><button class="mx-tbtn" data-a="zout">' + NS.sym('minus') + '</button><div class="ph-zs"></div><button class="mx-tbtn" data-a="zin">' + NS.sym('plus') + '</button></div><span class="mx-spacer"></span>' +
        NS.ui.segHtml([{ v: 'year', label: '年' }, { v: 'month', label: '月' }, { v: 'all', label: '全部照片' }], P.mode, 'data-k="mode" class="ph-modes"') + '<span class="mx-spacer"></span>' +
        '<button class="mx-tbtn" data-a="share">' + NS.sym('share') + '</button><div class="mx-search ph-search"><span class="mx-sym">' + NS.symSvg('search') + '</span><input placeholder="搜索"></div>';
      const tbOne = '<button class="mx-tbtn" data-a="back">' + NS.sym('nav-back') + '</button><div class="ph-one-t"><b></b><span></span></div><span class="mx-spacer"></span>' +
        '<button class="mx-tbtn" data-a="info">' + NS.sym('info') + '</button><button class="mx-tbtn" data-a="share">' + NS.sym('share') + '</button><button class="mx-tbtn" data-a="fav">' + NS.sym('heart') + '</button><button class="mx-tbtn" data-a="rot">' + NS.sym('rotate-left') + '</button><button class="mx-btn ph-editbtn" data-a="edit">编辑</button>';

      function list() {
        let arr = NS.PHOTOS.filter(p => !M(p).del);
        if (P.album === 'favs') arr = arr.filter(p => M(p).fav != null ? M(p).fav : p.fav);
        else if (P.album === 'recent') arr = arr.slice(0, 8);
        else if (P.album === 'shots') arr = [];
        else if (P.album === 'travel') arr = arr.filter(p => ['mountain', 'sea', 'desert', 'lake', 'snow'].includes(p.kind));
        else if (P.album === 'night') arr = arr.filter(p => ['city', 'aurora', 'sunset'].includes(p.kind));
        else if (P.album === 'live') arr = arr.filter((p, i) => i % 3 === 0);
        if (P.q) arr = arr.filter(p => (PLACES[p.kind] + p.name).indexOf(P.q) >= 0);
        return arr.sort((a, b) => a.date - b.date);
      }
      P.list = list;
      P.cur = () => P.view === 'one' ? list()[P.idx] : (P.sel != null ? list().find(p => p.seed === P.sel) : null);
      const isFav = p => M(p).fav != null ? M(p).fav : p.fav;
      const filt = p => { const a = M(p).adj || {}; return 'brightness(' + (1 + (a.light || 0) * .5) + ') saturate(' + (1 + (a.color || 0)) + ') grayscale(' + (a.bw || 0) + ') contrast(' + (1 + (a.contrast || 0) * .4) + ')'; };

      function renderGrid() {
        const arr = list();
        api.toolbar.innerHTML = tbGrid;
        NS.ui.slider(api.toolbar.querySelector('.ph-zs'), { value: (P.zoom - 2) / 6, onInput: v => { P.zoom = Math.round(2 + v * 6); store.set('zoom', P.zoom); applyZoom(); } });
        const search = api.toolbar.querySelector('input'); search.value = P.q || '';
        search.addEventListener('input', () => { P.q = search.value.trim(); renderGrid(); setTimeout(() => { const s = api.toolbar.querySelector('input'); s.focus(); s.setSelectionRange(99, 99); }, 0); });
        search.addEventListener('keydown', e => e.stopPropagation());
        sb.querySelectorAll('[data-al]').forEach(x => x.classList.toggle('mx-sel', x.dataset.al === P.album));
        if (!arr.length) { wrap.innerHTML = '<div class="ph-empty">' + NS.symSvg('photo', 48) + '<b>' + (P.album === 'shots' ? '没有截屏' : '没有照片') + '</b></div>'; return; }
        if (P.mode === 'year' || P.mode === 'month') {
          const groups = new Map();
          arr.slice().reverse().forEach(p => { const d = new Date(p.date); const k = P.mode === 'year' ? d.getFullYear() + '年' : d.getFullYear() + '年' + (d.getMonth() + 1) + '月'; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(p); });
          wrap.innerHTML = '<div class="ph-cards">' + [...groups].map(([k, ps]) => '<div class="ph-card" data-seed="' + ps[0].seed + '"><img src="' + NS.photoUrl(ps[0]) + '" style="filter:' + filt(ps[0]) + '"><div class="ph-card-t"><b>' + k + '</b><span>' + esc([...new Set(ps.map(p => PLACES[p.kind]))].slice(0, 3).join('、')) + ' · ' + ps.length + ' 张照片</span></div></div>').join('') + '</div>';
          return;
        }
        let html = '<div class="ph-head"><b>' + fmtDate(new Date(arr[0].date), 'YYYY年M月D日') + ' – ' + fmtDate(new Date(arr[arr.length - 1].date), 'YYYY年M月D日') + '</b><span>' + arr.length + ' 张照片</span></div><div class="ph-grid">';
        arr.forEach(p => { html += '<div class="ph-cell' + (P.sel === p.seed ? ' mx-sel' : '') + '" data-seed="' + p.seed + '"><img loading="lazy" src="' + NS.photoUrl(p) + '" style="filter:' + filt(p) + ';transform:rotate(' + (-(M(p).rot || 0) * 90) + 'deg)">' + (isFav(p) ? '<i class="ph-fav">' + NS.symSvg('heart-fill', 12) + '</i>' : '') + '</div>'; });
        wrap.innerHTML = html + '</div>';
        applyZoom();
        wrap.scrollTop = wrap.scrollHeight;
      }
      function applyZoom() { const g = wrap.querySelector('.ph-grid'); if (g) g.style.gridTemplateColumns = 'repeat(' + (11 - P.zoom) + ', 1fr)'; }
      P.zoomBy = d => { P.zoom = Math.max(2, Math.min(8, P.zoom + d)); store.set('zoom', P.zoom); renderGrid(); };
      P.setMode = m => { P.mode = m; P.view = 'grid'; show(); };

      function renderOne() {
        const arr = list(), p = arr[P.idx];
        if (!p) { P.view = 'grid'; show(); return; }
        api.toolbar.innerHTML = tbOne;
        api.toolbar.querySelector('.ph-one-t b').textContent = PLACES[p.kind];
        api.toolbar.querySelector('.ph-one-t span').textContent = fmtDate(new Date(p.date), 'YYYY年M月D日 HH:mm');
        api.toolbar.querySelector('[data-a="fav"]').innerHTML = NS.sym(isFav(p) ? 'heart-fill' : 'heart');
        img.src = NS.photoUrl(p);
        img.style.filter = filt(p);
        img.style.transform = 'rotate(' + (-(M(p).rot || 0) * 90) + 'deg)';
      }
      function show() {
        body.classList.toggle('ph-show-one', P.view === 'one');
        one.classList.toggle('ph-editing', !!P.editing);
        if (P.view === 'one') renderOne(); else renderGrid();
        api.refreshMenus();
      }
      P.open = seed => { P.idx = list().findIndex(p => p.seed === seed); P.view = 'one'; P.editing = false; show(); };
      P.fav = () => { const p = P.cur(); if (!p) return; M(p).fav = !isFav(p); save(); show(); };
      P.rotate = () => { const p = P.cur(); if (!p) return; M(p).rot = ((M(p).rot || 0) + 1) % 4; save(); show(); };
      P.del = async () => {
        const p = P.cur(); if (!p) return;
        const r = await api.alert({ title: '你确定要删除这张照片吗？', message: '此照片将被移到"最近删除"相簿。', buttons: [{ label: '删除', primary: true }, { label: '取消', cancel: true }] });
        if (r.index === 0) { M(p).del = true; save(); if (P.view === 'one') { P.idx = Math.min(P.idx, list().length - 1); } show(); }
      };
      P.info = () => {
        const p = P.cur(); if (!p) return;
        api.alert({ icon: '<img src="' + NS.photoUrl(p) + '" style="width:120px;border-radius:6px">', title: p.name, message: fmtDate(new Date(p.date), 'YYYY年M月D日 dddd HH:mm') + '\n' + PLACES[p.kind] + ' · 4032 × 3024 · 2.4 MB\nBiliBiliOS 虚拟相机 · ƒ/1.8 1/120 ISO 64' });
      };
      P.export = () => {
        const p = P.cur(); if (!p) return;
        const nm = S.fs.uniqueName('/Users/user/Pictures', p.name.replace('.HEIC', ''), '.jpg');
        S.fs.write('/Users/user/Pictures/' + nm, NS.photo(p.seed, p.kind), { mime: 'image/svg+xml' });
        api.notify({ title: '已导出 1 张照片', body: '已存储到"图片"文件夹：' + nm });
      };
      function openEdit() {
        const p = P.cur(); if (!p) return;
        P.editing = true;
        const a = Object.assign({ light: 0, color: 0, bw: 0, contrast: 0 }, M(p).adj || {});
        editEl.innerHTML = '<div class="ph-ed-tabs">' + NS.ui.segHtml([{ v: 'adj', label: '调整' }, { v: 'flt', label: '滤镜' }, { v: 'crop', label: '裁剪' }], 'adj') + '</div>' +
          [['light', '光效'], ['color', '颜色'], ['contrast', '对比度'], ['bw', '黑白']].map(([k, n]) => '<div class="ph-ed-row"><div class="ph-ed-h">' + NS.symSvg('chev-down', 9) + '<b>' + n + '</b></div><div class="ph-ed-sl" data-k="' + k + '"></div></div>').join('') +
          '<div class="ph-ed-btns"><button class="mx-btn" data-e="reset">复原</button><button class="mx-btn mx-primary" data-e="done">完成</button></div>';
        editEl.querySelectorAll('.ph-ed-sl').forEach(el => {
          const k = el.dataset.k, bw = k === 'bw';
          NS.ui.slider(el, { value: bw ? a[k] : (a[k] + 1) / 2, onInput: v => { a[k] = bw ? v : v * 2 - 1; M(p).adj = a; img.style.filter = filt(p); } });
        });
        editEl.addEventListener('click', e => {
          const b = e.target.closest('[data-e]'); if (!b) return;
          if (b.dataset.e === 'reset') { delete M(p).adj; save(); openEdit(); img.style.filter = filt(p); return; }
          save(); P.editing = false; show();
        });
        show();
      }

      sb.addEventListener('click', e => { const it = e.target.closest('[data-al]'); if (!it) return; P.album = it.dataset.al; P.view = 'grid'; P.sel = null; if (P.album === 'map') { wrap.innerHTML = ''; } show(); if (P.album === 'map') wrap.innerHTML = '<div class="ph-map">' + list().map((p, i) => '<div class="ph-pin" style="left:' + (15 + (p.seed * 37) % 70) + '%;top:' + (15 + (p.seed * 53) % 65) + '%" data-seed="' + p.seed + '"><img src="' + NS.photoUrl(p) + '"></div>').join('') + '</div>'; });
      wrap.addEventListener('click', e => { const c = e.target.closest('[data-seed]'); if (!c) return; if (c.classList.contains('ph-card')) { P.mode = 'all'; show(); return; } P.sel = +c.dataset.seed; wrap.querySelectorAll('.ph-cell').forEach(x => x.classList.toggle('mx-sel', x === c)); api.refreshMenus(); if (c.classList.contains('ph-pin')) P.open(P.sel); });
      wrap.addEventListener('dblclick', e => { const c = e.target.closest('.ph-cell'); if (c) P.open(+c.dataset.seed); });
      api.toolbar.addEventListener('click', e => {
        const b = e.target.closest('[data-a]'); if (!b) return;
        const k = b.dataset.a;
        if (k === 'back') { if (P.editing) { P.editing = false; } P.view = 'grid'; show(); }
        else if (k === 'zin') P.zoomBy(1); else if (k === 'zout') P.zoomBy(-1);
        else if (k === 'fav') P.fav(); else if (k === 'rot') P.rotate(); else if (k === 'info') P.info();
        else if (k === 'edit') P.editing ? (P.editing = false, show()) : openEdit();
        else if (k === 'share') api.menu([{ label: '隔空投送', disabled: true }, { label: '备忘录', action: () => S.openApp('notes', { newNote: '来自"照片"的分享' }) }, { label: '导出到"图片"文件夹', disabled: !P.cur(), action: () => P.export() }], { anchor: b, side: 'bottom', align: 'end', gap: 2 });
      });
      api.toolbar.addEventListener('click', e => { const s = e.target.closest('.ph-modes > button'); if (s) P.setMode(s.dataset.v); });
      api.listen(document, 'keydown', e => {
        if (!api.isActive() || /^(INPUT|TEXTAREA)$/.test(e.target.tagName)) return;
        if (P.view === 'one' && !P.editing) {
          if (e.key === 'ArrowRight') { P.idx = Math.min(list().length - 1, P.idx + 1); renderOne(); }
          else if (e.key === 'ArrowLeft') { P.idx = Math.max(0, P.idx - 1); renderOne(); }
          else if (e.key === 'Escape') { P.view = 'grid'; show(); }
        } else if (P.view === 'grid' && e.key === ' ' && P.sel != null) { e.preventDefault(); P.open(P.sel); }
      });
      show();
    }
  });
})();
