/* iPadOS · 照片：侧边栏 + 年/月/日/全部网格 + 全屏查看器 + 编辑 + 多选 + 相簿 + 最近删除 + 搜索（数据：NS.photoLib） */
(function () {
  'use strict';
  const NS = OSSim.ns.ipados;
  const U = OSSim.u;
  const esc = U.esc;
  const sf = (n, s, c, w) => NS.sf(n, { size: s || 20, color: c, weight: w });
  const pad = n => String(n).padStart(2, '0');
  const dstr = t => { const d = new Date(t); return d.getFullYear() + '年' + (d.getMonth() + 1) + '月' + d.getDate() + '日'; };
  const tstr = t => { const d = new Date(t); return pad(d.getHours()) + ':' + pad(d.getMinutes()); };
  const MEDIA = [
    { id: 'video', t: '视频', ic: 'video-fill', f: it => it.video },
    { id: 'live', t: '实况照片', ic: 'livephoto', f: it => it.live },
    { id: 'portrait', t: '人像', ic: 'person-circle', f: it => it.portrait },
    { id: 'pano', t: '全景照片', ic: 'photo-on-rect', f: it => it.pano },
    { id: 'selfie', t: '自拍', ic: 'person-fill', f: it => it.selfie },
    { id: 'shot', t: '截图', ic: 'square-on-square', f: it => it.shot }
  ];
  const FILTERS = [
    ['原图', ''], ['鲜明', 'saturate(1.35) contrast(1.1)'], ['鲜暖色', 'saturate(1.25) sepia(.22) brightness(1.04)'], ['鲜冷色', 'saturate(1.2) hue-rotate(-14deg) brightness(1.02)'],
    ['戏剧', 'contrast(1.35) saturate(.85) brightness(.95)'], ['单色', 'grayscale(1)'], ['银色调', 'grayscale(1) contrast(1.15) brightness(1.08)'], ['黑白胶片', 'grayscale(1) contrast(1.5) brightness(.9)'],
    ['复古', 'sepia(.6) contrast(.95) saturate(1.2)'], ['褪色', 'saturate(.6) contrast(.9) brightness(1.1)']
  ];

  NS.defineApp({
    id: 'photos', name: '照片', category: '创意', statusBar: 'auto', bg: '#fff',
    render(view, api) {
      const sys = api.sys;
      let fs = null, items = [], gone = [], meta = { albums: [], memories: [] };
      const store = api.store;
      const st = { sec: 'lib', lv: store.get('lv', 'day'), off: store.get('off', 0), sel: false, picked: new Set(), q: '', side: true, list: [], vi: -1 };
      let searchInput = null;

      view.innerHTML = '<div class="ph">' +
        '<aside class="ph-side"><div class="ph-side-list pd-scroll"></div></aside><div class="ph-scrim"></div>' +
        '<section class="ph-main"><div class="ph-top"><div class="ph-top-l"></div><div class="ph-top-c"></div><div class="ph-top-r"></div></div>' +
        '<div class="ph-scroll pd-scroll"><div class="ph-body"></div></div><div class="ph-selbar"></div></section>' +
        '<div class="ph-viewer"></div></div>';
      const root = U.q('.ph', view), sideList = U.q('.ph-side-list', view), topL = U.q('.ph-top-l', view), topC = U.q('.ph-top-c', view), topR = U.q('.ph-top-r', view);
      const scroller = U.q('.ph-scroll', view), body = U.q('.ph-body', view), selbar = U.q('.ph-selbar', view), viewer = U.q('.ph-viewer', view);

      /* ---------- 数据 ---------- */
      function reload() {
        fs = api.fs;
        if (!fs) return false;
        try { items = NS.photoLib.list(fs); gone = NS.photoLib.deleted(fs); meta = NS.photoLib.meta(fs); } catch (e) { console.error(e); items = []; gone = []; }
        meta.albums = meta.albums || [];
        return true;
      }
      const saveMeta = () => NS.photoLib.saveMeta(fs, meta);
      const byName = n => items.find(i => i.name === n) || gone.find(i => i.name === n);
      const url = it => NS.photoLib.url(fs, it);
      function albumItems(a) {
        if (a.items) return items.filter(i => a.items.indexOf(i.name) >= 0);
        if (a.tag) return items.filter(i => (i.tags || []).indexOf(a.tag) >= 0);
        return [];
      }
      const albumById = id => meta.albums.find(a => a.name === id);
      function filtered() {
        const s = st.sec;
        if (st.q) return search(st.q);
        if (s === 'lib') return items;
        if (s === 'fav') return items.filter(i => i.fav);
        if (s === 'del') return gone;
        if (s.indexOf('m:') === 0) return items.filter(i => i.mem === s.slice(2));
        if (s.indexOf('a:') === 0) { const a = albumById(s.slice(2)); return a ? albumItems(a) : []; }
        const m = MEDIA.find(x => x.id === s);
        return m ? items.filter(m.f) : items;
      }
      function hay(it) {
        const d = new Date(it.t);
        const s = [it.name, it.loc, (it.tags || []).join(' '), it.pet, it.person, dstr(it.t), (d.getMonth() + 1) + '月', d.getFullYear() + '年', d.getDate() + '日', U.WD_L[d.getDay()]];
        if (it.video) s.push('视频'); if (it.fav) s.push('收藏 喜欢'); if (it.live) s.push('实况'); if (it.portrait) s.push('人像'); if (it.pano) s.push('全景'); if (it.selfie) s.push('自拍');
        const m = (meta.memories || []).find(x => x.id === it.mem); if (m) s.push(m.title);
        meta.albums.forEach(a => { if (albumItems(a).indexOf(it) >= 0) s.push(a.name); });
        return s.filter(Boolean).join(' ').toLowerCase();
      }
      function search(q) {
        const ts = q.toLowerCase().split(/\s+/).filter(Boolean);
        return items.filter(it => { const h = hay(it); return ts.every(t => h.indexOf(t) >= 0); });
      }

      /* ---------- 侧边栏 ---------- */
      const compact = () => (view.clientWidth || 1000) < 720;
      function secTitle() {
        const s = st.sec;
        if (st.q) return '搜索';
        if (s === 'lib') return '图库'; if (s === 'fav') return '收藏'; if (s === 'del') return '最近删除'; if (s === 'mem') return '回忆';
        if (s.indexOf('m:') === 0) { const m = (meta.memories || []).find(x => x.id === s.slice(2)); return m ? m.title : '回忆'; }
        if (s.indexOf('a:') === 0) return s.slice(2);
        const m = MEDIA.find(x => x.id === s); return m ? m.t : '照片';
      }
      function paintSide() {
        const row = (id, t, ic, n) => '<button class="ph-srow' + (st.sec === id && !st.q ? ' on' : '') + '" data-sec="' + esc(id) + '">' + sf(ic, 21) + '<span class="t">' + esc(t) + '</span>' + (n != null ? '<span class="n">' + n + '</span>' : '') + '</button>';
        let h = '<div class="ph-stitle">照片</div>' + row('lib', '图库', 'photo', items.length) + row('mem', '回忆', 'sparkles', (meta.memories || []).length) + row('fav', '收藏', 'heart', items.filter(i => i.fav).length);
        const med = MEDIA.filter(m => items.some(m.f));
        if (med.length) h += '<div class="ph-sh">媒体类型</div>' + med.map(m => row(m.id, m.t, m.ic, items.filter(m.f).length)).join('');
        h += '<div class="ph-sh">相簿<button class="ph-add" data-act="newalbum" title="新建相簿">' + sf('plus', 19) + '</button></div>' + meta.albums.map(a => row('a:' + a.name, a.name, a.items ? 'photo-stack' : 'folder-fill', albumItems(a).length)).join('');
        h += '<div class="ph-sh">实用工具</div>' + row('del', '最近删除', 'trash', gone.length);
        sideList.innerHTML = h;
      }
      U.on(sideList, 'click', '[data-act=newalbum]', (e) => { e.stopPropagation(); newAlbum(); });
      U.on(sideList, 'click', '[data-sec]', (e, b) => go(b.getAttribute('data-sec')));
      function go(sec) {
        st.sec = sec; st.q = ''; st.sel = false; st.picked.clear();
        if (searchInput) searchInput.value = '';
        root.classList.remove('side-open');
        paint(true);
      }
      function toggleSide() {
        if (compact()) root.classList.toggle('side-open');
        else { st.side = !st.side; root.classList.toggle('side-off', !st.side); }
      }
      U.on(view, 'click', '.ph-scrim', () => root.classList.remove('side-open'));

      /* ---------- 顶栏 ---------- */
      topR.innerHTML = '<label class="ph-search">' + sf('magnifyingglass', 16, null, 2.2) + '<input type="search" placeholder="搜索"><button class="ph-sclr" title="清除">' + sf('xmark-circle-fill', 16) + '</button></label><span class="ph-btns"></span>';
      searchInput = U.q('.ph-search input', view);
      const searchBox = U.q('.ph-search', view), btns = U.q('.ph-btns', view);
      searchInput.addEventListener('input', () => {
        st.q = searchInput.value.trim(); searchBox.classList.toggle('has', !!searchInput.value);
        st.sel = false; st.picked.clear(); paint(true);
      });
      U.q('.ph-sclr', view).addEventListener('click', e => { e.preventDefault(); searchInput.value = ''; searchInput.dispatchEvent(new Event('input')); });
      const segs = ['年份', '月份', '日', '所有照片'], LV = ['year', 'month', 'day', 'all'];
      function paintTop() {
        const lib = st.sec === 'lib' && !st.q;
        topL.innerHTML = '<button class="ph-tb" data-a="side" title="边栏">' + sf('line-3-horizontal', 23, null, 1.9) + '</button>' + (st.sec.indexOf('m:') === 0 ? '<button class="ph-tb" data-a="memback">' + sf('chevron-left', 22) + '</button>' : '');
        if (lib) {
          topC.innerHTML = '';
          const sg = api.ui.segmented(segs, LV.indexOf(st.lv), i => { st.lv = LV[i]; store.set('lv', st.lv); paint(true); }, { cls: 'ph-seg' });
          topC.appendChild(sg.el);
        } else topC.innerHTML = '<div class="ph-title">' + esc(st.sel ? (st.picked.size ? '已选择 ' + st.picked.size + ' 项' : '选择项目') : secTitle()) + '</div>';
        if (lib && st.sel) topC.innerHTML = '<div class="ph-title">' + esc(st.picked.size ? '已选择 ' + st.picked.size + ' 项' : '选择项目') + '</div>';
        let b = '';
        const can = filtered().length > 0 && st.sec !== 'mem';
        if (can || st.sel) b += '<button class="ph-tb txt" data-a="select">' + (st.sel ? '完成' : '选择') + '</button>';
        if (!st.sel) b += '<button class="ph-tb" data-a="more" title="更多">' + sf('ellipsis-circle', 24, null, 1.7) + '</button>';
        btns.innerHTML = b;
      }
      U.on(topL, 'click', '[data-a=side]', () => toggleSide());
      U.on(topL, 'click', '[data-a=memback]', () => go('mem'));
      U.on(btns, 'click', '[data-a=select]', () => { st.sel = !st.sel; st.picked.clear(); paint(false); });
      U.on(btns, 'click', '[data-a=more]', (e, el) => {
        const zin = () => { st.off = Math.min(st.off + 1, 6); store.set('off', st.off); paintBody(false); }, zout = () => { st.off = Math.max(st.off - 1, -6); store.set('off', st.off); paintBody(false); };
        const m = [];
        if (st.sec === 'lib' && !st.q) LV.forEach((k, i) => m.push({ title: segs[i], checked: st.lv === k, onTap() { st.lv = k; store.set('lv', k); paint(true); } }));
        if (m.length) m.push('-');
        m.push({ title: '放大', icon: 'plus', onTap: zin }, { title: '缩小', icon: 'minus-circle', onTap: zout }, '-');
        if (st.sec.indexOf('a:') === 0) {
          const a = albumById(st.sec.slice(2));
          m.push({ title: '重命名相簿', icon: 'pencil', onTap: () => renameAlbum(a) }, { title: '删除相簿', icon: 'trash', danger: true, onTap: () => delAlbum(a) });
        } else if (st.sec === 'del') {
          m.push({ title: '全部恢复', icon: 'arrow-clockwise', disabled: !gone.length, onTap: () => { gone.slice().forEach(i => NS.photoLib.restore(fs, i.name)); api.toast('已恢复 ' + gone.length + ' 项'); refresh(); } },
            { title: '全部删除', icon: 'trash', danger: true, disabled: !gone.length, onTap: () => confirmPurge(gone.slice()) });
        } else {
          m.push({ title: '新建相簿', icon: 'plus-circle-fill', onTap: () => newAlbum() });
          m.push({ title: '显示 ' + items.length + ' 项', disabled: true });
        }
        api.ui.menu(el, m, { align: 'right' });
      });

      /* ---------- 网格 ---------- */
      const colsN = () => { const w = scroller.clientWidth || 800; return Math.max(2, Math.min(14, Math.round(w / 150) - st.off)); };
      function cellHTML(it, extra) {
        const picked = st.picked.has(it.name);
        let badge = '';
        if (it.video) badge = '<span class="ph-dur">' + sf('video-fill', 11, '#fff') + (it.dur ? fmtDur(it.dur) : '') + '</span>';
        else if (it.pano) badge = '<span class="ph-dur">' + sf('photo-on-rect', 11, '#fff') + '</span>';
        else if (it.live) badge = '<span class="ph-live">' + sf('livephoto', 15, '#fff') + '</span>';
        let days = '';
        if (it.del) days = '<span class="ph-days">' + Math.max(1, 30 - Math.floor((Date.now() - it.del) / 864e5)) + ' 天</span>';
        return '<div class="ph-cell' + (picked ? ' picked' : '') + '" data-n="' + esc(it.name) + '"><img loading="lazy" decoding="async" draggable="false" alt="" src="' + url(it) + '">' + badge + days +
          (it.fav && !it.del ? '<span class="ph-fav">' + sf('heart', 13, '#fff') + '</span>' : '') +
          (st.sel ? '<span class="ph-chk">' + (picked ? sf('checkmark', 15, '#fff', 3) : '') + '</span>' : '') + (extra || '') + '</div>';
      }
      const fmtDur = s => { s = Math.round(s); return Math.floor(s / 60) + ':' + pad(s % 60); };
      const key = (it, lv) => { const d = new Date(it.t); return lv === 'year' ? '' + d.getFullYear() : lv === 'month' ? d.getFullYear() + '-' + pad(d.getMonth() + 1) : d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
      function groupBy(list, lv) {
        const g = [], idx = {};
        list.forEach(it => { const k = key(it, lv); if (idx[k] == null) { idx[k] = g.length; g.push({ k, items: [] }); } g[idx[k]].items.push(it); });
        return g;
      }
      function emptyHTML(ic, t, s) { return '<div class="ph-empty">' + sf(ic, 64, 'var(--ipados-label3)', 1.2) + '<div class="t">' + esc(t) + '</div><div class="s">' + esc(s) + '</div></div>'; }
      function paintBody(reset) {
        const list = filtered();
        st.list = list;
        const prevTop = scroller.scrollTop;
        body.style.setProperty('--c', colsN());
        body.className = 'ph-body';
        const lib = st.sec === 'lib' && !st.q;
        let h = '';
        if (st.sec === 'mem' && !st.q) {
          const mems = meta.memories || [];
          h = '<div class="ph-cards">' + mems.map(m => {
            const its = items.filter(i => i.mem === m.id); if (!its.length) return '';
            return '<div class="ph-card mem" data-mem="' + esc(m.id) + '"><img alt="" src="' + url(its[0]) + '"><div class="cap"><b>' + esc(m.title) + '</b><span>' + its.length + ' 张 · ' + dstr(its[0].t) + '</span></div></div>';
          }).join('') + '</div>';
          if (!mems.length) h = emptyHTML('sparkles', '没有回忆', '拍摄更多照片后，这里会自动生成回忆。');
        } else if (!list.length) {
          if (st.q) h = emptyHTML('magnifyingglass', '无结果', '没有找到与「' + st.q + '」相关的照片。试试地点、日期、"猫"、"日落"。');
          else if (st.sec === 'del') h = emptyHTML('trash', '没有最近删除的项目', '删除的照片和视频会保留 30 天，之后将被永久删除。');
          else if (st.sec === 'fav') h = emptyHTML('heart', '没有收藏', '点按照片上的心形即可收藏。');
          else if (st.sec.indexOf('a:') === 0) h = emptyHTML('photo-stack', '此相簿是空的', '在图库中选择照片，点"添加到相簿"。');
          else h = emptyHTML('photo', '没有照片或视频', '使用相机拍摄后会显示在这里。');
        } else if (lib && st.lv === 'year') {
          h = '<div class="ph-cards big">' + groupBy(list, 'year').map(g => '<div class="ph-card" data-lv="month" data-k="' + g.k + '"><img alt="" src="' + url(g.items[g.items.length - 1]) + '"><div class="cap"><b>' + g.k + ' 年</b><span>' + g.items.length + ' 项</span></div></div>').join('') + '</div>';
        } else if (lib && st.lv === 'month') {
          h = '<div class="ph-cards">' + groupBy(list, 'month').reverse().map(g => { const p = g.k.split('-'); return '<div class="ph-card" data-lv="day" data-k="' + g.k + '"><img alt="" src="' + url(g.items[g.items.length - 1]) + '"><div class="cap"><b>' + (+p[1]) + ' 月</b><span>' + p[0] + ' 年 · ' + g.items.length + ' 项</span></div></div>'; }).join('') + '</div>';
        } else if (lib && st.lv === 'day' || (!lib && st.sec !== 'del' && list.length > 12 && !st.q)) {
          h = groupBy(list, 'day').map(g => '<div class="ph-day" data-k="' + g.k + '" data-m="' + g.k.slice(0, 7) + '"><div class="ph-dh"><b>' + esc(NS.photoLib.dayLabel(g.items[0].t)) + '</b><span>' + esc(g.items[0].loc || '') + '</span></div><div class="ph-grid">' + g.items.map(i => cellHTML(i)).join('') + '</div></div>').join('');
        } else {
          h = '<div class="ph-grid flat">' + list.map(i => cellHTML(i)).join('') + '</div>';
          if (st.sec === 'del') h = '<div class="ph-note">项目将在 30 天后永久删除。选择项目后可恢复或删除。</div>' + h;
        }
        h += '<div class="ph-foot">' + (list.length && st.sec !== 'mem' ? (list.length + ' 项' + (st.sec === 'lib' && !st.q ? '：' + items.filter(i => !i.video).length + ' 张照片，' + items.filter(i => i.video).length + ' 个视频' : '')) : '') + '</div>';
        body.innerHTML = h;
        if (reset) scroller.scrollTop = (lib && st.lv !== 'year' && st.lv !== 'month') || st.sec === 'lib' ? 1e7 : 0; else scroller.scrollTop = prevTop;
      }
      U.on(body, 'click', '.ph-cell', (e, c) => {
        const n = c.getAttribute('data-n');
        if (st.sel) {
          if (st.picked.has(n)) st.picked.delete(n); else st.picked.add(n);
          c.classList.toggle('picked', st.picked.has(n));
          const ck = U.q('.ph-chk', c); if (ck) ck.innerHTML = st.picked.has(n) ? sf('checkmark', 15, '#fff', 3) : '';
          paintTop(); paintSelbar(); NS.haptic && NS.haptic(4);
        } else openViewer(st.list.findIndex(i => i.name === n), c);
      });
      U.on(body, 'contextmenu', '.ph-cell', (e, c) => {
        e.preventDefault();
        const it = byName(c.getAttribute('data-n')); if (!it) return;
        api.ui.menu(c, itemMenu(it), {});
      });
      U.on(body, 'click', '.ph-card[data-mem]', (e, c) => go('m:' + c.getAttribute('data-mem')));
      U.on(body, 'click', '.ph-card[data-lv]', (e, c) => {
        st.lv = c.getAttribute('data-lv'); store.set('lv', st.lv); const k = c.getAttribute('data-k'); paint(false); paintTop();
        const t = st.lv === 'month' ? body.querySelector('.ph-day[data-m^="' + k + '"]') : body.querySelector('.ph-day[data-m^="' + k + '"]');
        scroller.scrollTop = t ? t.offsetTop - 60 : 0;
      });
      scroller.addEventListener('wheel', e => { if (e.ctrlKey) { e.preventDefault(); const d = e.deltaY < 0 ? 1 : -1; st.off = Math.max(-6, Math.min(6, st.off + d)); store.set('off', st.off); body.style.setProperty('--c', colsN()); } }, { passive: false });

      /* ---------- 选择栏 ---------- */
      function paintSelbar() {
        selbar.classList.toggle('on', st.sel);
        if (!st.sel) { selbar.innerHTML = ''; return; }
        const n = st.picked.size;
        const b = (a, ic, t, danger) => '<button data-a="' + a + '"' + (n ? '' : ' disabled') + (danger ? ' class="danger"' : '') + '>' + sf(ic, 24) + '<span>' + t + '</span></button>';
        selbar.innerHTML = st.sec === 'del' ? b('restore', 'arrow-clockwise', '恢复') + b('purge', 'trash', '删除', 1) : b('share', 'share', '共享') + b('fav', 'heart', '收藏') + b('album', 'photo-stack', '加入相簿') + b('del', 'trash', '删除', 1);
      }
      const picked = () => Array.from(st.picked).map(byName).filter(Boolean);
      U.on(selbar, 'click', 'button', (e, b) => {
        const a = b.getAttribute('data-a'), its = picked(); if (!its.length) return;
        if (a === 'share') shareMenu(b, its);
        else if (a === 'fav') { const on = !its.every(i => i.fav); its.forEach(i => NS.photoLib.setFav(fs, i.name, on)); api.toast(on ? '已收藏' : '已取消收藏'); st.sel = false; st.picked.clear(); refresh(); }
        else if (a === 'album') albumPicker(its, () => { st.sel = false; st.picked.clear(); refresh(); });
        else if (a === 'del') confirmDelete(its);
        else if (a === 'restore') { its.forEach(i => NS.photoLib.restore(fs, i.name)); api.toast('已恢复 ' + its.length + ' 项'); st.sel = false; st.picked.clear(); refresh(); }
        else if (a === 'purge') confirmPurge(its);
      });

      function confirmDelete(its) {
        api.alert({ title: its.length === 1 ? '删除此项目？' : '删除 ' + its.length + ' 个项目？', message: '项目将移到"最近删除"，30 天内可恢复。', buttons: [{ text: '取消', style: 'cancel' },
          { text: '删除', style: 'destructive', onTap() { its.forEach(i => NS.photoLib.remove(fs, i.name)); st.sel = false; st.picked.clear(); api.toast('已删除 ' + its.length + ' 项', { icon: 'trash' }); viewerAfterChange(); refresh(); } }] });
      }
      function confirmPurge(its) {
        api.alert({ title: '永久删除 ' + its.length + ' 项？', message: '此操作无法撤销。', buttons: [{ text: '取消', style: 'cancel' },
          { text: '删除', style: 'destructive', onTap() { its.forEach(i => NS.photoLib.purge(fs, i.name)); st.sel = false; st.picked.clear(); refresh(); } }] });
      }

      /* ---------- 相簿 ---------- */
      function newAlbum(then) {
        api.alert({ title: '新建相簿', message: '请为此相簿输入名称。', input: { placeholder: '标题' }, buttons: [{ text: '取消', style: 'cancel' }, { text: '存储', bold: true, onTap(v) {
          const name = (typeof v === 'string' ? v : (U.q('.al-input', api.el) || {}).value || '').trim();
          if (!name) return;
          if (meta.albums.some(a => a.name === name)) { api.toast('相簿已存在'); return; }
          meta.albums.push({ name, items: [] }); saveMeta(); refresh(); then && then(name);
        } }] });
      }
      function renameAlbum(a) {
        if (!a) return;
        api.alert({ title: '重命名相簿', input: { value: a.name }, buttons: [{ text: '取消', style: 'cancel' }, { text: '存储', bold: true, onTap(v) {
          const name = (typeof v === 'string' ? v : (U.q('.al-input', api.el) || {}).value || '').trim();
          if (!name || name === a.name || meta.albums.some(x => x.name === name)) return;
          a.name = name; saveMeta(); st.sec = 'a:' + name; refresh();
        } }] });
      }
      function delAlbum(a) {
        api.alert({ title: '删除相簿「' + a.name + '」？', message: '相簿中的照片不会被删除。', buttons: [{ text: '取消', style: 'cancel' }, { text: '删除', style: 'destructive', onTap() {
          meta.albums = meta.albums.filter(x => x !== a); saveMeta(); st.sec = 'lib'; refresh();
        } }] });
      }
      function albumPicker(its, done) {
        const sh = api.ui.sheet({ title: '添加到相簿', width: 420, height: 520, grouped: true, left: [{ text: '取消' }], render(el, s) {
          const mine = meta.albums.filter(a => a.items);
          const rows = [{ title: '新建相簿…', icon: { sf: 'plus', bg: 'var(--ipados-tint)' }, onTap() { s.close(); newAlbum(name => { const a = albumById(name); add(a); }); } }]
            .concat(mine.map(a => ({ title: a.name, subtitle: albumItems(a).length + ' 项', icon: { sf: 'photo-stack', bg: '#8e8e93' }, onTap() { s.close(); add(a); } })));
          el.appendChild(api.ui.group({ rows }));
          if (!mine.length) el.appendChild(U.h('<div class="ph-note">还没有自己的相簿。先新建一个。</div>'));
        } });
        function add(a) {
          its.forEach(i => { if (a.items.indexOf(i.name) < 0) a.items.push(i.name); });
          saveMeta(); api.toast('已添加到「' + a.name + '」', { icon: 'checkmark-circle-fill' }); done && done();
        }
      }

      /* ---------- 菜单 / 共享 ---------- */
      function itemMenu(it) {
        if (it.del) return [{ title: '恢复', icon: 'arrow-clockwise', onTap() { NS.photoLib.restore(fs, it.name); api.toast('已恢复'); refresh(); } }, { title: '永久删除', icon: 'trash', danger: true, onTap() { confirmPurge([it]); } }];
        return [{ title: it.fav ? '取消收藏' : '收藏', icon: 'heart', onTap() { NS.photoLib.setFav(fs, it.name, !it.fav); refresh(); } },
          { title: '添加到相簿', icon: 'photo-stack', onTap() { albumPicker([it], refresh); } },
          { title: '复制', icon: 'square-on-square', onTap() { dup(it); } },
          { title: '下载', icon: 'square-and-arrow-down', onTap() { download(it); } },
          '-', { title: '删除', icon: 'trash', danger: true, onTap() { confirmDelete([it]); } }];
      }
      function dup(it) {
        try {
          const n = NS.photoLib.add(fs, fs.read(it.path), { mime: it.mime, w: it.w, h: it.h, loc: it.loc, tags: it.tags, cam: it.cam, video: it.video, dur: it.dur });
          api.toast('已复制 ' + n, { icon: 'checkmark-circle-fill' }); refresh();
        } catch (e) { api.toast('复制失败'); }
      }
      function download(it) {
        const a = document.createElement('a'); a.href = url(it); a.download = it.name; document.body.appendChild(a); a.click(); a.remove();
        api.toast('正在下载 ' + it.name);
      }
      function toCanvas(it, max) {
        return new Promise((res, rej) => {
          const im = new Image();
          im.onload = () => { const k = Math.min(1, max / Math.max(im.naturalWidth || 1, im.naturalHeight || 1)); const w = Math.round((im.naturalWidth || 1000) * k), h = Math.round((im.naturalHeight || 1000) * k); const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(im, 0, 0, w, h); res(c); };
          im.onerror = rej; im.src = url(it);
        });
      }
      function shareMenu(anchor, its) {
        const one = its.length === 1 ? its[0] : null;
        api.ui.menu(anchor, [
          { title: '拷贝', icon: 'doc', disabled: !one || one.video, onTap() {
            toCanvas(one, 1600).then(c => c.toBlob(b => { try { navigator.clipboard.write([new ClipboardItem({ 'image/png': b })]).then(() => api.toast('已拷贝'), () => api.toast('浏览器不允许写入剪贴板')); } catch (e) { api.toast('浏览器不允许写入剪贴板'); } }, 'image/png'));
          } },
          { title: '存储到"文件"', icon: 'folder-fill', onTap() {
            try { its.forEach(i => fs.write('/var/mobile/Documents/下载/' + i.name, fs.read(i.path), { mime: i.mime, parents: true })); api.toast('已存储到"文件 > 下载"', { icon: 'checkmark-circle-fill' }); } catch (e) { api.toast('存储失败'); }
          } },
          { title: '下载', icon: 'square-and-arrow-down', onTap() { its.forEach(download); } },
          { title: '复制', icon: 'square-on-square', onTap() { its.forEach(dup); } },
          { title: '添加到相簿', icon: 'photo-stack', onTap() { albumPicker(its, refresh); } }
        ], {});
      }

      /* ---------- 全屏查看器 ---------- */
      const V = { open: false, i: 0, z: 1, tx: 0, ty: 0, list: [], chrome: true, info: false, ptr: new Map(), dx: 0, moved: false };
      viewer.innerHTML = '<div class="pv-bg"></div><div class="pv-bar top"></div><div class="pv-stage"><div class="pv-slide"></div></div>' +
        '<button class="pv-nav prev">' + sf('chevron-left', 26, '#fff', 2.4) + '</button><button class="pv-nav next">' + sf('chevron-right', 26, '#fff', 2.4) + '</button>' +
        '<div class="pv-strip pd-hscroll"></div><aside class="pv-info"></aside>';
      const vbar = U.q('.pv-bar', viewer), stage = U.q('.pv-stage', viewer), slide = U.q('.pv-slide', viewer), strip = U.q('.pv-strip', viewer), vinfo = U.q('.pv-info', viewer);
      const vcur = () => V.list[V.i];
      function openViewer(i, srcEl) {
        if (i < 0) return;
        V.list = st.list.slice(); V.i = i; V.open = true; V.info = false; V.chrome = true;
        viewer.classList.remove('hide-chrome', 'info-on');
        viewer.classList.add('on');
        showSlide(true);
        if (srcEl) {
          const r = srcEl.getBoundingClientRect(), vr = viewer.getBoundingClientRect(), k = sysScale();
          const sx = r.width / k / (vr.width / k), cx = (r.left + r.width / 2 - vr.left - vr.width / 2) / k, cy = (r.top + r.height / 2 - vr.top - vr.height / 2) / k;
          viewer.animate([{ opacity: 0, transform: 'translate(' + cx + 'px,' + cy + 'px) scale(' + Math.max(.12, sx) + ')' }, { opacity: 1, transform: 'none' }], { duration: 300, easing: 'cubic-bezier(.2,.8,.2,1)' });
        }
        viewer.focus();
      }
      const sysScale = () => (OSSim.screen && OSSim.screen.scale) || 1;
      function closeViewer() {
        if (!V.open) return;
        V.open = false;
        const v = slide.querySelector('video'); if (v) v.pause();
        const a = viewer.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180 });
        a.onfinish = () => { if (!V.open) viewer.classList.remove('on'); };
        if (!V.open) setTimeout(() => { if (!V.open) viewer.classList.remove('on'); }, 220);
        slide.innerHTML = '';
      }
      function resetZoom() { V.z = 1; V.tx = 0; V.ty = 0; applyT(); }
      function applyT(anim) {
        const el = slide.firstElementChild; if (!el || el.tagName === 'VIDEO') return;
        el.style.transition = anim ? 'transform .25s cubic-bezier(.2,.8,.2,1)' : 'none';
        el.style.transform = 'translate(' + V.tx + 'px,' + V.ty + 'px) scale(' + V.z + ')';
      }
      function showSlide(first, dir) {
        const it = vcur(); if (!it) { closeViewer(); return; }
        V.z = 1; V.tx = 0; V.ty = 0;
        slide.innerHTML = it.video ? '<video controls playsinline autoplay src="' + url(it) + '"></video>' : '<img draggable="false" alt="" src="' + url(it) + '">';
        if (dir && !first) slide.animate([{ opacity: .2, transform: 'translateX(' + (dir * 60) + 'px)' }, { opacity: 1, transform: 'none' }], { duration: 240, easing: 'cubic-bezier(.2,.8,.2,1)' });
        const v = slide.querySelector('video'); if (v) { v.volume = Math.min(1, sys.get('volume') == null ? 1 : sys.get('volume')); }
        paintVbar(); paintStrip(); paintInfo();
        U.q('.pv-nav.prev', viewer).style.display = V.i > 0 ? '' : 'none';
        U.q('.pv-nav.next', viewer).style.display = V.i < V.list.length - 1 ? '' : 'none';
      }
      function paintVbar() {
        const it = vcur(); if (!it) return;
        const b = (a, ic, t, cls) => '<button class="pv-b ' + (cls || '') + '" data-a="' + a + '" title="' + t + '">' + sf(ic, 23, null, 1.8) + '</button>';
        vbar.innerHTML = '<button class="pv-b back" data-a="close">' + sf('chevron-left', 22, null, 2.4) + '<span>' + esc(secTitle()) + '</span></button>' +
          '<div class="pv-ttl"><b>' + esc(NS.photoLib.dayLabel(it.t)) + '</b><span>' + tstr(it.t) + (it.loc ? ' · ' + esc(it.loc) : '') + '</span></div><div class="pv-acts">' +
          (it.del ? b('restore', 'arrow-clockwise', '恢复') + b('purge', 'trash', '永久删除', 'red') :
            b('share', 'share', '共享') + b('fav', 'heart', '收藏', it.fav ? 'faved' : '') + b('info', 'info-circle', '信息', V.info ? 'on' : '') + (it.video ? '' : b('edit', 'slider-horizontal', '编辑')) + b('del', 'trash', '删除')) + '</div>';
        const f = U.q('[data-a=fav] svg', vbar); if (f && it.fav) f.parentNode.innerHTML = sf('heart', 23, 'var(--ipados-tint)', 1.8).replace('fill="none"', 'fill="currentColor"');
      }
      function paintStrip() {
        strip.innerHTML = V.list.map((it, i) => '<div class="pv-th' + (i === V.i ? ' cur' : '') + '" data-i="' + i + '"><img alt="" draggable="false" src="' + url(it) + '"></div>').join('');
        const c = strip.children[V.i]; if (c) strip.scrollLeft = c.offsetLeft - strip.clientWidth / 2 + c.offsetWidth / 2;
      }
      function paintInfo() {
        const it = vcur(); if (!it) return;
        viewer.classList.toggle('info-on', V.info);
        if (!V.info) return;
        const row = (k, v) => v ? '<div class="r"><span>' + k + '</span><b>' + esc(v) + '</b></div>' : '';
        vinfo.innerHTML = '<div class="h">信息<button class="x" data-a="info">' + sf('xmark-circle-fill', 24, 'var(--ipados-label3)') + '</button></div>' +
          '<input class="cap" placeholder="添加说明" value="' + esc(it.cap || '') + '">' +
          '<div class="g">' + row('日期', dstr(it.t) + ' ' + U.WD_L[new Date(it.t).getDay()]) + row('时间', tstr(it.t)) + row('位置', it.loc) + row('文件名', it.name) + row('类型', it.video ? '视频' : (it.mime || '').replace('image/', '').toUpperCase()) +
          row('尺寸', it.w && it.h ? it.w + ' × ' + it.h + '（' + (it.w * it.h / 1e6).toFixed(1) + ' 百万像素）' : '') + row('大小', U.fmtBytes(it.size || 0)) + row('相机', it.cam) + row('时长', it.dur ? fmtDur(it.dur) : '') + row('人物/宠物', it.person || it.pet) + '</div>' +
          ((it.tags || []).length ? '<div class="tg">' + it.tags.map(t => '<span>' + esc(t) + '</span>').join('') + '</div>' : '');
        const ci = U.q('.cap', vinfo);
        ci.addEventListener('change', () => { NS.photoLib.update(fs, it.name, { cap: ci.value.trim() }); it.cap = ci.value.trim(); });
      }
      function step(d) {
        const n = V.i + d; if (n < 0 || n >= V.list.length) { resetZoom(); return; }
        V.i = n; showSlide(false, d);
      }
      U.on(vbar, 'click', '[data-a]', (e, b) => {
        const a = b.getAttribute('data-a'), it = vcur();
        if (a === 'close') closeViewer();
        else if (a === 'share') shareMenu(b, [it]);
        else if (a === 'fav') { NS.photoLib.setFav(fs, it.name, !it.fav); it.fav = it.fav ? 0 : 1; refresh(true); }
        else if (a === 'info') { V.info = !V.info; paintVbar(); paintInfo(); }
        else if (a === 'edit') openEditor(it);
        else if (a === 'del') confirmDelete([it]);
        else if (a === 'restore') { NS.photoLib.restore(fs, it.name); api.toast('已恢复'); refresh(); }
        else if (a === 'purge') confirmPurge([it]);
      });
      U.on(vinfo, 'click', '[data-a=info]', () => { V.info = false; paintInfo(); paintVbar(); });
      U.on(strip, 'click', '.pv-th', (e, t) => { const i = +t.getAttribute('data-i'); const d = i > V.i ? 1 : -1; if (i !== V.i) { V.i = i; showSlide(false, d); } });
      U.q('.pv-nav.prev', viewer).addEventListener('click', () => step(-1));
      U.q('.pv-nav.next', viewer).addEventListener('click', () => step(1));
      function viewerAfterChange() { /* 删除等操作之后由 refresh 处理 */ }
      function zoomAt(nz, cx, cy) {
        nz = Math.max(1, Math.min(8, nz));
        const r = stage.getBoundingClientRect(), k = sysScale();
        const px = (cx - r.left - r.width / 2) / k, py = (cy - r.top - r.height / 2) / k, f = nz / V.z;
        V.tx = px - (px - V.tx) * f; V.ty = py - (py - V.ty) * f; V.z = nz;
        if (nz === 1) { V.tx = 0; V.ty = 0; }
        applyT();
      }
      stage.addEventListener('wheel', e => {
        if (!V.open || vcur() && vcur().video) return;
        e.preventDefault();
        zoomAt(V.z * Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0025)), e.clientX, e.clientY);
      }, { passive: false });
      stage.addEventListener('dblclick', e => { if (vcur() && vcur().video) return; zoomAt(V.z > 1.05 ? 1 : 2.6, e.clientX, e.clientY); applyT(true); });
      let pinch0 = null;
      stage.addEventListener('pointerdown', e => {
        if (e.target.tagName === 'VIDEO') return;
        stage.setPointerCapture && stage.setPointerCapture(e.pointerId);
        V.ptr.set(e.pointerId, { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY }); V.moved = false; V.dx = 0;
        if (V.ptr.size === 2) { const [a, b] = Array.from(V.ptr.values()); pinch0 = { d: Math.hypot(a.x - b.x, a.y - b.y), z: V.z }; }
      });
      stage.addEventListener('pointermove', e => {
        const p = V.ptr.get(e.pointerId); if (!p) return;
        const k = sysScale(), ddx = (e.clientX - p.x) / k, ddy = (e.clientY - p.y) / k;
        p.x = e.clientX; p.y = e.clientY;
        if (Math.abs(e.clientX - p.sx) + Math.abs(e.clientY - p.sy) > 6) V.moved = true;
        if (V.ptr.size >= 2 && pinch0) {
          const [a, b] = Array.from(V.ptr.values()); zoomAt(pinch0.z * Math.hypot(a.x - b.x, a.y - b.y) / pinch0.d, (a.x + b.x) / 2, (a.y + b.y) / 2);
        } else if (V.z > 1.02) { V.tx += ddx; V.ty += ddy; applyT(); }
        else { V.dx += ddx; slide.style.transform = 'translateX(' + V.dx + 'px)'; slide.style.opacity = String(1 - Math.min(.5, Math.abs(V.dx) / 600)); }
      });
      const pend = e => {
        if (!V.ptr.has(e.pointerId)) return;
        V.ptr.delete(e.pointerId); if (V.ptr.size < 2) pinch0 = null;
        if (V.ptr.size) return;
        slide.style.transform = ''; slide.style.opacity = '';
        if (V.z <= 1.02 && Math.abs(V.dx) > 70) step(V.dx < 0 ? 1 : -1);
        else if (!V.moved && e.type === 'pointerup') { V.chrome = !V.chrome; viewer.classList.toggle('hide-chrome', !V.chrome); }
        else if (V.z < 1.02) resetZoom();
        V.dx = 0;
      };
      stage.addEventListener('pointerup', pend); stage.addEventListener('pointercancel', pend);
      api.listen(window, 'keydown', e => {
        if (!V.open || !api.isActive() || /INPUT|TEXTAREA/.test((e.target || {}).tagName || '')) return;
        if (e.key === 'ArrowLeft') step(-1); else if (e.key === 'ArrowRight') step(1); else if (e.key === 'Escape') closeViewer();
        else if (e.key === '+' || e.key === '=') { const r = stage.getBoundingClientRect(); zoomAt(V.z * 1.4, r.left + r.width / 2, r.top + r.height / 2); applyT(true); }
        else if (e.key === '-') { const r = stage.getBoundingClientRect(); zoomAt(V.z / 1.4, r.left + r.width / 2, r.top + r.height / 2); applyT(true); }
      });

      /* ---------- 刷新 / 绘制 ---------- */
      function paint(reset) {
        paintSide(); paintTop(); paintBody(reset); paintSelbar();
      }
      function refresh(keepViewer) {
        if (!reload()) return;
        paint(false);
        if (V.open) {
          const cur = vcur(), nl = st.list.slice();
          V.list = nl;
          if (!nl.length) { closeViewer(); return; }
          const ni = cur ? nl.findIndex(i => i.name === cur.name) : -1;
          if (ni >= 0) V.i = ni; else V.i = Math.min(V.i, nl.length - 1);
          if (keepViewer === true && cur && ni >= 0) { paintVbar(); paintInfo(); paintStrip(); } else showSlide(true);
        }
      }

      /* ---------- 编辑器（canvas：调整 / 滤镜 / 裁剪旋转） ---------- */
      const ADJ = [['bright', '亮度', 'sun-max-fill', -1, 1], ['contrast', '对比度', 'circle', -1, 1], ['sat', '饱和度', 'flower', -1, 1], ['warm', '色温', 'sun-min-fill', -1, 1], ['vig', '暗角', 'moon-fill', 0, 1]];
      const RATIOS = [['原始', 0], ['1:1', 1], ['4:3', 4 / 3], ['3:4', 3 / 4], ['16:9', 16 / 9], ['9:16', 9 / 16]];
      function openEditor(it) {
        const ed = U.h('<div class="pe"><div class="pe-bar"><button class="pe-b" data-a="cancel">取消</button><div class="pe-t">编辑</div><button class="pe-b ok" data-a="done">完成</button></div>' +
          '<div class="pe-view"><canvas></canvas></div><div class="pe-panel"></div>' +
          '<div class="pe-tabs"><button data-t="adj" class="on">' + sf('slider-horizontal', 24) + '<span>调整</span></button><button data-t="flt">' + sf('sparkles', 24) + '<span>滤镜</span></button><button data-t="crop">' + sf('camera-rotate', 24) + '<span>裁剪</span></button></div></div>');
        root.appendChild(ed);
        const cv = U.q('canvas', ed), panel = U.q('.pe-panel', ed);
        const E = { raster: null, tab: 'adj', ratio: 0, rot: 0, flip: 0, ang: 0, flt: 0, adj: { bright: 0, contrast: 0, sat: 0, warm: 0, vig: 0 }, dirty: false };
        function css() {
          const a = E.adj;
          let f = FILTERS[E.flt][1] + ' brightness(' + (1 + a.bright * 0.55) + ') contrast(' + (1 + a.contrast * 0.6) + ') saturate(' + (1 + a.sat * 0.9) + ')';
          if (a.warm > 0) f += ' sepia(' + (a.warm * 0.45) + ') saturate(' + (1 + a.warm * 0.15) + ')'; else if (a.warm < 0) f += ' hue-rotate(' + (a.warm * 22) + 'deg) saturate(' + (1 - a.warm * 0.1) + ')';
          return f;
        }
        function draw(c, maxDim, flt) {
          const im = E.raster; if (!im) return;
          const sw = im.width, sh = im.height, q = E.rot % 2;
          const rw = q ? sh : sw, rh = q ? sw : sh;
          let ow = rw, oh = rh;
          if (E.ratio) { const r = E.ratio; if (rw / rh > r) ow = rh * r; else oh = rw / r; }
          const k = Math.min(1, maxDim / Math.max(ow, oh));
          const cw = Math.max(1, Math.round(ow * k)), ch = Math.max(1, Math.round(oh * k));
          c.width = cw; c.height = ch;
          const g = c.getContext('2d'), a = Math.abs(E.ang * Math.PI / 180);
          const z = Math.cos(a) + Math.sin(a) * Math.max(cw / ch, ch / cw);
          g.save(); g.fillStyle = '#000'; g.fillRect(0, 0, cw, ch);
          g.filter = flt == null ? css() : flt;
          g.translate(cw / 2, ch / 2); g.rotate(E.ang * Math.PI / 180 + E.rot * Math.PI / 2); g.scale(z * (E.flip ? -1 : 1), z);
          g.drawImage(im, -sw * k / 2, -sh * k / 2, sw * k, sh * k);
          g.restore(); g.filter = 'none';
          const v = E.adj.vig;
          if (v > 0 && flt == null) { const rg = g.createRadialGradient(cw / 2, ch / 2, Math.min(cw, ch) * 0.25, cw / 2, ch / 2, Math.max(cw, ch) * 0.75); rg.addColorStop(0, 'rgba(0,0,0,0)'); rg.addColorStop(1, 'rgba(0,0,0,' + (v * 0.85) + ')'); g.fillStyle = rg; g.fillRect(0, 0, cw, ch); }
        }
        let raf = 0;
        const redraw = () => { E.dirty = true; if (raf) return; raf = requestAnimationFrame(() => { raf = 0; draw(cv, 1100); }); };
        function paintPanel() {
          U.qa('.pe-tabs button', ed).forEach(b => b.classList.toggle('on', b.getAttribute('data-t') === E.tab));
          if (E.tab === 'adj') {
            panel.innerHTML = '<div class="pe-adj">' + ADJ.map(x => '<label><span class="l">' + sf(x[2], 16) + x[1] + '</span><input type="range" min="' + x[3] * 100 + '" max="' + x[4] * 100 + '" value="' + Math.round(E.adj[x[0]] * 100) + '" data-k="' + x[0] + '"><b>' + Math.round(E.adj[x[0]] * 100) + '</b></label>').join('') + '</div>';
          } else if (E.tab === 'flt') {
            panel.innerHTML = '<div class="pe-flts pd-hscroll">' + FILTERS.map((f, i) => '<button class="pe-f' + (i === E.flt ? ' on' : '') + '" data-i="' + i + '"><canvas width="84" height="84"></canvas><span>' + f[0] + '</span></button>').join('') + '</div>';
            U.qa('.pe-f canvas', panel).forEach((c, i) => { const s = Math.min(E.raster.width, E.raster.height), g = c.getContext('2d'); g.filter = FILTERS[i][1] || 'none'; g.drawImage(E.raster, (E.raster.width - s) / 2, (E.raster.height - s) / 2, s, s, 0, 0, 84, 84); });
          } else {
            panel.innerHTML = '<div class="pe-crop"><div class="row">' + RATIOS.map(r => '<button class="chip' + (E.ratio === r[1] ? ' on' : '') + '" data-r="' + r[1] + '">' + r[0] + '</button>').join('') + '</div>' +
              '<div class="row"><button class="chip" data-x="rot">' + sf('arrow-clockwise', 16) + ' 旋转 90°</button><button class="chip' + (E.flip ? ' on' : '') + '" data-x="flip">' + sf('arrow-left-right', 16) + ' 水平翻转</button></div>' +
              '<label class="pe-ang"><span class="l">拉直</span><input type="range" min="-30" max="30" value="' + E.ang + '" data-k="ang"><b>' + E.ang + '°</b></label></div>';
          }
        }
        U.on(panel, 'input', 'input[type=range]', (e, inp) => {
          const k = inp.getAttribute('data-k'), v = +inp.value;
          if (k === 'ang') E.ang = v; else E.adj[k] = v / 100;
          inp.nextElementSibling.textContent = k === 'ang' ? v + '°' : v; redraw();
        });
        U.on(panel, 'dblclick', 'input[type=range]', (e, inp) => { inp.value = 0; inp.dispatchEvent(new Event('input', { bubbles: true })); });
        U.on(panel, 'click', '.pe-f', (e, b) => { E.flt = +b.getAttribute('data-i'); U.qa('.pe-f', panel).forEach(x => x.classList.toggle('on', x === b)); redraw(); });
        U.on(panel, 'click', '[data-r]', (e, b) => { E.ratio = +b.getAttribute('data-r'); U.qa('[data-r]', panel).forEach(x => x.classList.toggle('on', x === b)); redraw(); });
        U.on(panel, 'click', '[data-x]', (e, b) => {
          if (b.getAttribute('data-x') === 'rot') E.rot = (E.rot + 1) % 4; else { E.flip = E.flip ? 0 : 1; b.classList.toggle('on', !!E.flip); }
          redraw();
        });
        U.on(ed, 'click', '.pe-tabs button', (e, b) => { E.tab = b.getAttribute('data-t'); paintPanel(); });
        const close = () => { ed.classList.add('out'); setTimeout(() => ed.remove(), 220); };
        function save(overwrite) {
          const out = document.createElement('canvas'); draw(out, 2400);
          const data = out.toDataURL('image/jpeg', 0.92);
          const keep = { t: it.t, fav: it.fav, loc: it.loc, tags: it.tags, mem: it.mem, pet: it.pet, person: it.person, cap: it.cap, edited: 1 };
          const n = NS.photoLib.add(fs, data, { mime: 'image/jpeg', w: out.width, h: out.height, loc: it.loc, tags: it.tags, cam: it.cam });
          NS.photoLib.update(fs, n, overwrite ? keep : Object.assign({}, keep, { t: Date.now() > it.t ? it.t + 1000 : it.t, fav: 0 }));
          if (overwrite) {
            NS.photoLib.remove(fs, it.name); NS.photoLib.purge(fs, it.name);
            meta = NS.photoLib.meta(fs); meta.albums.forEach(a => { if (a.items) { const i = a.items.indexOf(it.name); if (i >= 0) a.items[i] = n; } }); saveMeta();
          }
          api.toast(overwrite ? '已存储编辑' : '已存储为新照片', { icon: 'checkmark-circle-fill' });
          close();
          reload(); st.list = filtered(); refresh();
          if (V.open) { V.list = st.list.slice(); const ni = V.list.findIndex(i => i.name === n); if (ni >= 0) V.i = ni; showSlide(true); }
        }
        U.on(ed, 'click', '.pe-bar .pe-b', (e, b) => {
          const a = b.getAttribute('data-a');
          if (a === 'cancel') { if (E.dirty) api.alert({ title: '放弃编辑？', buttons: [{ text: '继续编辑', style: 'cancel' }, { text: '放弃更改', style: 'destructive', onTap: close }] }); else close(); }
          else api.ui.menu(b, [{ title: '存储为新照片', icon: 'plus-circle-fill', onTap() { save(false); } }, { title: '覆盖原照片', icon: 'checkmark-circle-fill', onTap() { save(true); } },
            { title: '还原为默认', icon: 'arrow-clockwise', onTap() { Object.assign(E, { ratio: 0, rot: 0, flip: 0, ang: 0, flt: 0, adj: { bright: 0, contrast: 0, sat: 0, warm: 0, vig: 0 } }); paintPanel(); redraw(); E.dirty = false; } }], { align: 'right' });
        });
        toCanvas(it, 2000).then(c => { E.raster = c; paintPanel(); draw(cv, 1100); E.dirty = false; }).catch(() => { api.toast('无法载入照片'); close(); });
      }

      /* ---------- 启动 ---------- */
      function boot() {
        if (!reload()) { api.timeout(boot, 300); return; }
        paint(true);
      }
      boot();
      if (typeof ResizeObserver === 'function') {
        let lw = 0;
        const ro = new ResizeObserver(() => {
          const w = view.clientWidth; root.classList.toggle('compact', compact());
          if (Math.abs(w - lw) > 4 && fs) { lw = w; body.style.setProperty('--c', colsN()); }
        });
        ro.observe(view); api.cleanup(() => ro.disconnect());
      }
      root.classList.toggle('compact', compact());
      api.on('settings', () => { /* 深色模式由 CSS 变量处理 */ });
      return {
        onShow(params) {
          if (reload()) { refresh(); }
          if (params && params.album && albumById(params.album)) go('a:' + params.album);
          if (params && params.name) { const n = params.name; const i = items.findIndex(x => x.name === n); if (i >= 0) { st.sec = 'lib'; st.q = ''; paint(false); st.list = filtered(); openViewer(st.list.findIndex(x => x.name === n)); } }
          if (params && params.last && items.length) { st.sec = 'lib'; st.q = ''; paint(false); st.list = filtered(); openViewer(st.list.length - 1); }
        },
        onHide() { const v = slide.querySelector('video'); if (v) v.pause(); },
        onResize() { if (fs) body.style.setProperty('--c', colsN()); root.classList.toggle('compact', compact()); },
        onAction(a) { if (a === 'back' && V.open) { closeViewer(); return true; } },
        onTheme() {},
        onTerminate() {}
      };
    }
  });
})();
