/* OSSim · Ubuntu —— 文件（Nautilus 46）
   侧边栏、路径栏、网格/列表视图、搜索、最近/星标/回收站/其他位置、右键菜单、复制粘贴重命名、拖放、属性 */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  const NS = OSSim.ns.ubuntu;
  const { h, q, qa, esc } = OSSim.u;
  const ui = NS.ui;

  const ZOOMS = [48, 64, 96, 128, 160];

  NS.defineApp({
    id: 'files', name: '文件', icon: 'files', desc: '访问和整理文件', keywords: ['nautilus', 'folder', 'file', 'manager', 'explorer', '文件夹', '文件管理器', 'wenjian'],
    w: 960, h: 620, minW: 520, minH: 320, winCls: 'ub-files-win',
    render(body, api, opts) {
      const S = api.S, fs = api.fs, HOME = NS.HOME;
      opts = opts || {};
      api.setSidebar(232);
      const st = {
        path: opts.path || HOME, hist: [], fwd: [], sel: new Set(), view: S.set.filesView || 'grid', zoom: S.set.filesZoom != null ? S.set.filesZoom : 2,
        sort: S.set.filesSort || 'name', desc: false, hidden: !!S.set.filesHidden, search: null, editing: false
      };
      const PLACES = [
        { id: 'recent:///', name: '最近', icon: 'document-open-recent' },
        { id: 'starred:///', name: '已加星标', icon: 'starred' },
        { id: HOME, name: '主目录', icon: 'user-home' },
        { sep: true },
        { id: HOME + '/桌面', name: '桌面', icon: 'user-desktop' },
        { id: HOME + '/文档', name: '文档', icon: 'folder-documents' },
        { id: HOME + '/下载', name: '下载', icon: 'folder-download' },
        { id: HOME + '/音乐', name: '音乐', icon: 'folder-music' },
        { id: HOME + '/图片', name: '图片', icon: 'folder-pictures' },
        { id: HOME + '/视频', name: '视频', icon: 'folder-videos' },
        { id: 'trash:///', name: '回收站', icon: 'user-trash' },
        { sep: true },
        { id: 'other-locations:///', name: '其他位置', icon: 'list-add' }
      ];
      body.innerHTML =
        '<div class="ub-split">' +
          '<div class="ub-sidebar ub-files-side"><div class="ub-side-list"></div></div>' +
          '<div class="ub-files-main">' +
            '<div class="ub-files-banner"></div>' +
            '<div class="ub-files-view" tabindex="0"></div>' +
            '<div class="ub-files-float"></div>' +
          '</div>' +
        '</div>';
      const side = q('.ub-side-list', body), view = q('.ub-files-view', body), floatEl = q('.ub-files-float', body), banner = q('.ub-files-banner', body);
      api.hb.side.innerHTML = '<span class="flex"></span><button class="ub-btn flat ub-hb-btn" data-a="mainmenu" title="主菜单">' + ui.ic('open-menu') + '</button>';
      api.hb.start.innerHTML =
        '<button class="ub-btn flat ub-hb-btn" data-a="back" title="后退">' + ui.ic('go-previous') + '</button>' +
        '<button class="ub-btn flat ub-hb-btn" data-a="fwd" title="前进">' + ui.ic('go-next') + '</button>' +
        '<div class="ub-pathbar"></div>';
      api.hb.end.innerHTML =
        '<button class="ub-btn flat ub-hb-btn" data-a="search" title="搜索">' + ui.ic('edit-find') + '</button>' +
        '<div class="ub-linked"><button class="ub-btn flat ub-hb-btn" data-a="toggleview" title="切换视图"></button><button class="ub-btn flat ub-hb-btn ub-dd-arrow" data-a="viewmenu" title="视图选项">' + ui.ic('pan-down') + '</button></div>';
      const pathbar = q('.ub-pathbar', api.hb.start);

      /* ---------- 工具 ---------- */
      const isVirt = p => /^[a-z-]+:\/\/\//.test(p);
      const nameOf = p => {
        const pl = PLACES.find(x => x.id === p);
        if (pl) return pl.name;
        if (p === '/') return '计算机';
        return fs.basename(p);
      };
      const starred = () => S.set.starred || [];
      const isStar = p => starred().includes(p);
      function setStar(paths, on) {
        let s = starred().filter(x => !paths.includes(x));
        if (on) s = s.concat(paths);
        S.setOpt('starred', s);
      }
      function countOf(s) { try { return fs.list(s.path, null, { hidden: st.hidden }).length; } catch (e) { return 0; } }
      function sortList(list0) {
        const k = st.sort, m = st.desc ? -1 : 1;
        return list0.slice().sort((a, b) => {
          if (a.isDir !== b.isDir) return a.isDir ? -1 : 1;
          let r = 0;
          if (k === 'size') r = (a.isDir ? countOf(a) : a.size) - (b.isDir ? countOf(b) : b.size);
          else if (k === 'mtime') r = b.mtime - a.mtime;
          else if (k === 'type') r = ui.fileKind(a).localeCompare(ui.fileKind(b), 'zh-CN');
          if (!r) r = a.name.localeCompare(b.name, 'zh-CN', { numeric: true, sensitivity: 'base' });
          return r * m;
        });
      }
      function sizeText(s) { return s.isDir ? countOf(s) + ' 个项目' : ui.fmtSize(s.size); }
      function entries() {
        const p = st.path;
        if (st.search != null && st.search.trim()) {
          const qs = st.search.trim().toLowerCase(), out = [];
          const root = isVirt(p) ? HOME : p;
          fs.walk(root, s => { if (s.hidden && !st.hidden) return false; if (s.path !== root && s.name.toLowerCase().indexOf(qs) >= 0 && out.length < 200) out.push(s); });
          return out;
        }
        if (p === 'recent:///') return (S.set.recent || []).map(x => fs.stat(x)).filter(Boolean);
        if (p === 'starred:///') return starred().map(x => fs.stat(x)).filter(Boolean);
        if (p === 'trash:///') { try { return fs.list(S.trashDir, null, { hidden: true }); } catch (e) { return []; } }
        if (p === 'other-locations:///') return [];
        try { return fs.list(p, null, { hidden: st.hidden }); } catch (e) { return null; }
      }
      function thumbOf(s) {
        if (!s || !/^image\//.test(s.mime) || s.size > 3e6) return null;
        try { return NS.imageSrc(fs.read(s.path)); } catch (e) { return null; }
      }

      /* ---------- 侧边栏 ---------- */
      function paintSide() {
        const cur = st.path;
        side.innerHTML = PLACES.map(p => p.sep ? '<div class="ub-side-sep"></div>' :
          '<button class="ub-side-item' + (p.id === cur && st.search == null ? ' on' : '') + '" data-p="' + esc(p.id) + '">' + ui.ic(p.id === 'trash:///' && S.trashCount() ? 'user-trash-full' : p.icon) + '<span>' + esc(p.name) + '</span></button>').join('');
      }
      side.addEventListener('click', e => { const b = e.target.closest('.ub-side-item'); if (b) go(b.getAttribute('data-p')); });
      side.addEventListener('contextmenu', e => {
        const b = e.target.closest('.ub-side-item'); if (!b) return;
        e.preventDefault();
        const p = b.getAttribute('data-p');
        const items = [{ label: '打开', action: () => go(p) }, { label: '在新窗口中打开', action: () => api.launch('files', { path: p }) }];
        if (p === 'trash:///') items.push({ sep: true }, { label: '清空回收站…', disabled: !S.trashCount(), action: () => NS.confirmEmptyTrash(S).then(refresh) });
        else if (!isVirt(p)) items.push({ sep: true }, { label: '属性', action: () => props([p]) });
        api.menu(items, api.point(e));
      });
      side.addEventListener('dragover', e => { const b = e.target.closest('.ub-side-item'); if (b && (!isVirt(b.getAttribute('data-p')) || b.getAttribute('data-p') === 'trash:///')) { e.preventDefault(); b.classList.add('drop'); } });
      side.addEventListener('dragleave', e => { const b = e.target.closest('.ub-side-item'); b && b.classList.remove('drop'); });
      side.addEventListener('drop', e => {
        const b = e.target.closest('.ub-side-item'); if (!b) return;
        e.preventDefault(); b.classList.remove('drop');
        const paths = dragPaths(e); if (!paths) return;
        const dst = b.getAttribute('data-p');
        if (dst === 'trash:///') { toTrash(paths); return; }
        moveInto(paths, dst, e.ctrlKey);
      });

      /* ---------- 路径栏 ---------- */
      function paintPath() {
        const p = st.path;
        if (st.search != null) {
          pathbar.innerHTML = '<div class="ub-search-entry ub-files-search">' + ui.ic('edit-find') + '<input type="text" placeholder="搜索' + esc(nameOf(p)) + '"></div>';
          const inp = q('input', pathbar);
          inp.value = st.search;
          inp.addEventListener('input', () => { st.search = inp.value; paintView(); });
          inp.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); closeSearch(); } if (e.key === 'Enter') view.focus(); });
          setTimeout(() => { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }, 0);
          return;
        }
        if (st.editing) {
          pathbar.innerHTML = '<input class="ub-entry ub-path-entry" type="text" value="' + esc(p) + '">';
          const inp = q('input', pathbar);
          setTimeout(() => { inp.focus(); inp.select(); }, 0);
          inp.addEventListener('keydown', e => {
            if (e.key === 'Enter') { const v = inp.value.trim(); st.editing = false; const np = isVirt(v) ? v : fs.norm(v.replace(/^~/, HOME), HOME); if (isVirt(np) || fs.isDir(np)) go(np); else { paintPath(); api.toast('无法找到“' + v + '”'); } }
            if (e.key === 'Escape') { e.stopPropagation(); st.editing = false; paintPath(); }
          });
          inp.addEventListener('blur', () => { setTimeout(() => { if (st.editing) { st.editing = false; paintPath(); } }, 150); });
          return;
        }
        let crumbs = [];
        if (isVirt(p)) crumbs = [{ p, name: nameOf(p), icon: (PLACES.find(x => x.id === p) || {}).icon }];
        else if (p === HOME || p.indexOf(HOME + '/') === 0) {
          crumbs.push({ p: HOME, name: '主目录', icon: 'user-home' });
          let acc = HOME;
          p.slice(HOME.length).split('/').filter(Boolean).forEach(r => { acc += '/' + r; crumbs.push({ p: acc, name: r }); });
        } else {
          crumbs.push({ p: '/', name: '', icon: 'drive-harddisk' });
          let acc = '';
          p.split('/').filter(Boolean).forEach(r => { acc += '/' + r; crumbs.push({ p: acc, name: r }); });
        }
        pathbar.innerHTML = '<div class="ub-crumbs">' + crumbs.map((c, i) => (i ? '<span class="ub-crumb-sep">/</span>' : '') +
          '<button class="ub-crumb' + (i === crumbs.length - 1 ? ' cur' : '') + '" data-p="' + esc(c.p) + '">' + (c.icon ? ui.ic(c.icon) : '') + (c.name ? '<span>' + esc(c.name) + '</span>' : '') + '</button>').join('') +
          '</div><button class="ub-crumb-menu" title="当前文件夹菜单">' + ui.ic('view-more') + '</button>';
        const cr = q('.ub-crumbs', pathbar);
        cr.scrollLeft = cr.scrollWidth;
      }
      pathbar.addEventListener('click', e => {
        const c = e.target.closest('.ub-crumb');
        if (c) { if (c.classList.contains('cur')) { if (!isVirt(st.path)) { st.editing = true; paintPath(); } } else go(c.getAttribute('data-p')); return; }
        const m = e.target.closest('.ub-crumb-menu');
        if (m) { e.stopPropagation(); bgMenu({ anchor: m, side: 'bottom', align: 'end', gap: 4 }); return; }
        if ((e.target === pathbar || e.target.classList.contains('ub-crumbs')) && !isVirt(st.path)) { st.editing = true; paintPath(); }
      });

      /* ---------- 主视图 ---------- */
      let list = [];
      function status(icon, title, desc) { return '<div class="ub-status-page">' + ui.ic(icon, 'ub-sp-sym') + '<div class="ub-sp-title">' + esc(title) + '</div>' + (desc ? '<div class="ub-sp-desc dim">' + esc(desc) + '</div>' : '') + '</div>'; }
      function paintView() {
        const p = st.path;
        const ents = entries();
        banner.innerHTML = '';
        banner.className = 'ub-files-banner';
        view.className = 'ub-files-view ' + (st.view === 'list' ? 'list' : 'grid');
        view.style.setProperty('--fz', ZOOMS[st.zoom] + 'px');
        if (p === 'trash:///' && st.search == null) {
          banner.classList.add('show');
          banner.innerHTML = '<span class="flex">' + (ents.length ? '回收站中的项目可以恢复，或被永久删除' : '回收站为空') + '</span><button class="ub-btn small" data-a="restoreall"' + (ents.length ? '' : ' disabled') + '>全部恢复</button><button class="ub-btn small destructive" data-a="emptytrash"' + (ents.length ? '' : ' disabled') + '>清空…</button>';
        }
        if (p === 'other-locations:///' && st.search == null) { paintOther(); return; }
        if (ents == null) { view.innerHTML = status('dialog-warning', '无法显示此位置', '文件夹不存在或已被移动。'); list = []; return; }
        list = sortList(ents);
        if (!list.length) {
          const msg = st.search ? ['system-search', '没有结果', '请尝试其他搜索关键词'] :
            p === 'trash:///' ? ['user-trash', '回收站为空', ''] :
            p === 'starred:///' ? ['starred', '没有星标文件', '为文件添加星标后，它们会显示在这里'] :
            p === 'recent:///' ? ['document-open-recent', '没有最近使用的文件', ''] : ['folder', '文件夹为空', ''];
          view.innerHTML = status(msg[0], msg[1], msg[2]);
          paintFloat();
          return;
        }
        const inTrash = p === 'trash:///';
        const cut = s => S.clip && S.clip.op === 'cut' && S.clip.paths.includes(s.path);
        if (st.view === 'grid') {
          view.innerHTML = '<div class="ub-fgrid">' + list.map((s, i) => {
            const th = thumbOf(s);
            return '<div class="ub-fi' + (st.sel.has(s.path) ? ' sel' : '') + (cut(s) ? ' cut' : '') + '" data-i="' + i + '" draggable="true">' +
              '<div class="ub-fi-ic' + (th ? ' thumb' : '') + '"><img src="' + (th || ui.fileIconUrl(s, { home: HOME })) + '" draggable="false">' + (isStar(s.path) ? '<span class="ub-fi-star">' + ui.ic('starred') + '</span>' : '') + '</div>' +
              '<div class="ub-fi-name">' + esc(s.name) + '</div></div>';
          }).join('') + '</div>';
        } else {
          const col = (k, label) => '<button class="ub-lh ' + k + (st.sort === k ? ' on' : '') + '" data-sort="' + k + '"><span>' + label + '</span>' + (st.sort === k ? ui.ic(st.desc ? 'pan-up' : 'pan-down') : '') + '</button>';
          view.innerHTML = '<div class="ub-flist"><div class="ub-flist-head">' + col('name', '名称') + col('size', '大小') + col('mtime', inTrash ? '删除时间' : '修改时间') + '<span class="star"></span></div>' +
            list.map((s, i) => '<div class="ub-fr' + (st.sel.has(s.path) ? ' sel' : '') + (cut(s) ? ' cut' : '') + '" data-i="' + i + '" draggable="true">' +
              '<span class="name"><img src="' + ui.fileIconUrl(s, { home: HOME }) + '" draggable="false"><span class="t">' + esc(s.name) + '</span>' + (st.search ? '<span class="loc">' + esc(fs.dirname(s.path).replace(HOME, '~')) + '</span>' : '') + '</span>' +
              '<span class="size">' + esc(sizeText(s)) + '</span><span class="mtime">' + esc(ui.fmtTime(s.mtime)) + '</span>' +
              '<button class="star' + (isStar(s.path) ? ' on' : '') + '" title="' + (isStar(s.path) ? '取消星标' : '加星标') + '">' + ui.ic(isStar(s.path) ? 'starred' : 'non-starred') + '</button></div>').join('') + '</div>';
        }
        paintFloat();
      }
      function paintOther() {
        list = [];
        const used = fs.usage('/'), total = 64e9, base = 18.6e9;
        view.className = 'ub-files-view other';
        view.innerHTML = '<div class="ub-other"><div class="ub-other-h">在此计算机上</div>' +
          '<div class="ub-list"><button class="ub-other-row" data-p="/"><img src="' + ui.base + 'places/drive-harddisk.png"><span class="t">计算机</span><span class="s">' + ui.fmtSize(total - base - used) + ' / ' + ui.fmtSize(total) + ' 可用</span><span class="p">/</span></button></div>' +
          '<div class="ub-other-h">网络</div>' +
          '<div class="ub-list"><button class="ub-other-row" data-net="1"><img src="' + ui.base + 'places/network-workgroup.png"><span class="t">Windows 网络</span><span class="s"></span><span class="p"></span></button></div>' +
          '</div><div class="ub-other-connect"><span>连接到服务器</span><input class="ub-entry" placeholder="输入服务器地址…"><button class="ub-btn" disabled>连接</button></div>';
        const inp = q('.ub-other-connect input', view), btn = q('.ub-other-connect button', view);
        inp.addEventListener('input', () => { btn.disabled = !inp.value.trim(); });
        btn.addEventListener('click', () => api.alert({ title: '无法访问位置', body: '无法连接到“' + inp.value + '”。\n（BiliBiliOS 中没有网络服务器）' }));
        qa('.ub-other-row', view).forEach(b => b.addEventListener('click', () => { if (b.hasAttribute('data-p')) go('/'); else api.toast('网络上没有找到共享'); }));
        paintFloat();
      }
      function paintFloat() {
        const sel = [...st.sel].map(p => list.find(s => s.path === p)).filter(Boolean);
        if (!sel.length) { floatEl.classList.remove('show'); return; }
        let txt;
        if (sel.length === 1) txt = '已选中“' + sel[0].name + '”' + (sel[0].isDir ? '（包含 ' + countOf(sel[0]) + ' 个项目）' : '（' + ui.fmtSize(sel[0].size) + '）');
        else txt = '已选中 ' + sel.length + ' 个项目' + (sel.some(s => !s.isDir) ? '（' + ui.fmtSize(sel.filter(s => !s.isDir).reduce((a, s) => a + s.size, 0)) + '）' : '');
        floatEl.textContent = txt;
        floatEl.classList.add('show');
      }
      function paintHb() {
        q('[data-a="back"]', api.hb.start).disabled = !st.hist.length;
        q('[data-a="fwd"]', api.hb.start).disabled = !st.fwd.length;
        q('[data-a="toggleview"]', api.hb.end).innerHTML = ui.ic(st.view === 'grid' ? 'view-list' : 'view-grid');
        q('[data-a="search"]', api.hb.end).classList.toggle('checked', st.search != null);
        api.win.setTitle(st.search != null ? '搜索' : nameOf(st.path));
      }
      function refresh() { paintSide(); paintPath(); paintView(); paintHb(); }
      function go(p, o) {
        o = o || {};
        if (!isVirt(p) && !fs.isDir(p)) { api.toast('“' + p + '”不是文件夹'); return; }
        if (p !== st.path && !o.nohist) { st.hist.push(st.path); st.fwd = []; }
        st.path = p; st.sel = new Set(); st.search = null; st.editing = false;
        if (o.select) st.sel.add(o.select);
        refresh();
        view.scrollTop = 0;
      }
      function back() { if (!st.hist.length) return; st.fwd.push(st.path); go(st.hist.pop(), { nohist: true }); }
      function fwd() { if (!st.fwd.length) return; st.hist.push(st.path); go(st.fwd.pop(), { nohist: true }); }
      function up() { if (isVirt(st.path) || st.path === '/') return; go(fs.dirname(st.path)); }
      function closeSearch() { st.search = null; refresh(); view.focus(); }

      /* ---------- 选择与打开 ---------- */
      let anchor = -1, rubberMoved = false;
      function itemAt(e) { const el = e.target.closest('.ub-fi, .ub-fr'); return el ? { el, i: +el.getAttribute('data-i'), s: list[+el.getAttribute('data-i')] } : null; }
      function setSel(paths) { st.sel = new Set(paths); qa('.ub-fi, .ub-fr', view).forEach(el => el.classList.toggle('sel', st.sel.has(list[+el.getAttribute('data-i')].path))); paintFloat(); }
      function selected() { return list.filter(s => st.sel.has(s.path)); }
      function openItem(s, o) {
        if (!s) return;
        if (st.path === 'trash:///') { props([s.path], true); return; }
        if (s.isDir) { if (o && o.newWin) api.launch('files', { path: s.path }); else go(s.path); return; }
        api.openFile(s.path);
      }
      view.addEventListener('click', e => {
        const star = e.target.closest('button.star');
        if (star) { const it = itemAt(e); if (it) { setStar([it.s.path], !isStar(it.s.path)); paintView(); } return; }
        const lh = e.target.closest('.ub-lh');
        if (lh) { const k = lh.getAttribute('data-sort'); if (st.sort === k) st.desc = !st.desc; else { st.sort = k; st.desc = false; } paintView(); return; }
        const it = itemAt(e);
        if (!it) { if (!e.ctrlKey && !e.shiftKey && !rubberMoved) setSel([]); return; }
        if (e.ctrlKey) { const s2 = new Set(st.sel); s2.has(it.s.path) ? s2.delete(it.s.path) : s2.add(it.s.path); setSel([...s2]); anchor = it.i; }
        else if (e.shiftKey && anchor >= 0) { const a = Math.min(anchor, it.i), b = Math.max(anchor, it.i); setSel(list.slice(a, b + 1).map(s => s.path)); }
        else { setSel([it.s.path]); anchor = it.i; }
      });
      view.addEventListener('dblclick', e => { const it = itemAt(e); if (it) openItem(it.s); });
      view.addEventListener('auxclick', e => { if (e.button === 1) { const it = itemAt(e); if (it && it.s.isDir) api.launch('files', { path: it.s.path }); } });
      view.addEventListener('pointerdown', e => {
        if (e.button !== 0 || itemAt(e) || e.target.closest('.ub-flist-head, .ub-other, .ub-other-connect, button, input')) return;
        rubberMoved = false;
        const vr = view.getBoundingClientRect(), sc = OSSim.screen.scale;
        const sx = (e.clientX - vr.left) / sc + view.scrollLeft, sy = (e.clientY - vr.top) / sc + view.scrollTop;
        let rb = null;
        const base = e.ctrlKey ? new Set(st.sel) : new Set();
        const mv = ev => {
          const x = (ev.clientX - vr.left) / sc + view.scrollLeft, y = (ev.clientY - vr.top) / sc + view.scrollTop;
          if (!rubberMoved && Math.hypot(x - sx, y - sy) < 5) return;
          rubberMoved = true;
          if (!rb) { rb = h('<div class="ub-frubber"></div>'); view.appendChild(rb); }
          const l = Math.min(x, sx), t = Math.min(y, sy), w = Math.abs(x - sx), hh = Math.abs(y - sy);
          Object.assign(rb.style, { left: l + 'px', top: t + 'px', width: w + 'px', height: hh + 'px' });
          const s2 = new Set(base);
          qa('.ub-fi, .ub-fr', view).forEach(el => {
            const r = el.getBoundingClientRect();
            const el0 = (r.left - vr.left) / sc + view.scrollLeft, et = (r.top - vr.top) / sc + view.scrollTop, ew = r.width / sc, eh = r.height / sc;
            if (el0 < l + w && el0 + ew > l && et < t + hh && et + eh > t) s2.add(list[+el.getAttribute('data-i')].path);
          });
          setSel([...s2]);
        };
        const upf = () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', upf); if (rb) rb.remove(); setTimeout(() => { rubberMoved = false; }, 0); };
        window.addEventListener('pointermove', mv); window.addEventListener('pointerup', upf);
      });

      /* ---------- 拖放 ---------- */
      function dragPaths(e) { try { const d = e.dataTransfer.getData('application/x-ossim-paths'); return d ? JSON.parse(d) : null; } catch (x) { return null; } }
      view.addEventListener('dragstart', e => {
        const it = itemAt(e); if (!it || st.path === 'trash:///') { e.preventDefault(); return; }
        if (!st.sel.has(it.s.path)) setSel([it.s.path]);
        e.dataTransfer.setData('application/x-ossim-paths', JSON.stringify([...st.sel]));
        e.dataTransfer.effectAllowed = 'copyMove';
      });
      view.addEventListener('dragover', e => {
        const it = itemAt(e);
        qa('.drop', view).forEach(x => x.classList.remove('drop'));
        if (it && it.s.isDir && !st.sel.has(it.s.path)) { e.preventDefault(); it.el.classList.add('drop'); }
        else if (!isVirt(st.path)) e.preventDefault();
      });
      view.addEventListener('drop', e => {
        e.preventDefault();
        qa('.drop', view).forEach(x => x.classList.remove('drop'));
        const paths = dragPaths(e); if (!paths) return;
        const it = itemAt(e);
        const dst = it && it.s.isDir ? it.s.path : st.path;
        if (isVirt(dst)) return;
        moveInto(paths, dst, e.ctrlKey);
      });
      function moveInto(paths, dst, copy) {
        let n = 0;
        paths.forEach(p => {
          if (p === dst || (fs.dirname(p) === dst && !copy)) return;
          if ((dst + '/').indexOf(p + '/') === 0) return;
          try {
            const s = fs.stat(p); let name = s.name;
            if (fs.exists(dst + '/' + name)) { const ext = s.isDir ? '' : (name.match(/(\.[^.]+)?$/) || [''])[0]; name = fs.uniqueName(dst, name.slice(0, name.length - ext.length), ext); }
            if (copy) fs.cp(p, dst + '/' + name, { recursive: true }); else fs.mv(p, dst + '/' + name);
            n++;
          } catch (err) { console.warn(err); }
        });
        if (n) api.toast((copy ? '已复制 ' : '已移动 ') + n + ' 个项目到“' + nameOf(dst) + '”');
      }

      /* ---------- 文件操作 ---------- */
      function newFolder() {
        if (isVirt(st.path)) return;
        api.prompt({ title: '新建文件夹', value: fs.uniqueName(st.path, '未命名文件夹'), okLabel: '创建' }).then(name => {
          if (!name) return;
          if (/\//.test(name)) { api.toast('文件夹名称不能包含“/”'); return; }
          try { fs.mkdir(st.path + '/' + name); st.sel = new Set([st.path + '/' + name]); paintView(); } catch (e) { api.alert({ title: '无法创建文件夹', body: e.code === 'EEXIST' ? '已存在同名的文件夹。' : e.message }); }
        });
      }
      function newDoc(tpl) {
        if (isVirt(st.path)) return;
        const ext = tpl.ext ? '.' + tpl.ext : '';
        const nm = fs.uniqueName(st.path, tpl.name.replace(/\.[^.]+$/, ''), ext);
        fs.write(st.path + '/' + nm, fs.read(tpl.path));
        st.sel = new Set([st.path + '/' + nm]);
      }
      function rename(s) {
        api.prompt({ title: s.isDir ? '重命名文件夹' : '重命名文件', value: s.name, okLabel: '重命名', selectBase: !s.isDir }).then(name => {
          if (!name || name === s.name) return;
          if (/\//.test(name)) { api.toast('名称不能包含“/”'); return; }
          try { const np = fs.dirname(s.path) + '/' + name; fs.mv(s.path, np); if (isStar(s.path)) { setStar([s.path], false); setStar([np], true); } st.sel = new Set([np]); }
          catch (e) { api.alert({ title: '无法重命名', body: e.code === 'EEXIST' ? '已存在名为“' + name + '”的项目。' : e.message }); }
        });
      }
      function toTrash(paths) {
        if (!paths.length) return;
        const before = new Set(fs.list(S.trashDir, null, { hidden: true }).map(x => x.name));
        const n = S.trash(paths);
        st.sel = new Set();
        S.emit('trash');
        const added = fs.list(S.trashDir, null, { hidden: true }).map(x => x.name).filter(x => !before.has(x));
        api.toast(n === 1 ? '已将“' + fs.basename(paths[0]) + '”移到回收站' : '已将 ' + n + ' 个项目移到回收站', { action: '撤销', onAction: () => { added.forEach(x => S.restoreTrash(x)); S.emit('trash'); } });
      }
      function deleteForever(paths) {
        api.alert({ title: paths.length === 1 ? '永久删除“' + fs.basename(paths[0]) + '”？' : '永久删除 ' + paths.length + ' 个所选项目？', body: '如果删除项目，它将永久丢失。', buttons: [{ id: 'c', label: '取消' }, { id: 'd', label: '删除', style: 'destructive' }] })
          .then(id => { if (id !== 'd') return; paths.forEach(p => { fs.rm(p, { recursive: true, force: true }); fs.rm(S.trashInfo + '/' + fs.basename(p) + '.trashinfo', { force: true }); }); S.emit('trash'); });
      }
      function restore(paths) { paths.forEach(p => S.restoreTrash(fs.basename(p))); S.emit('trash'); api.toast('已恢复 ' + paths.length + ' 个项目'); }
      function copy(cut) {
        const ps = [...st.sel]; if (!ps.length || st.path === 'trash:///') return;
        S.clip = { op: cut ? 'cut' : 'copy', paths: ps }; paintView();
        api.toast(ps.length === 1 ? '“' + fs.basename(ps[0]) + '”已' + (cut ? '剪切' : '复制') + '到剪贴板' : ps.length + ' 个项目已' + (cut ? '剪切' : '复制') + '到剪贴板', { timeout: 2500 });
      }
      function paste(dst) {
        dst = dst || st.path;
        if (isVirt(dst) || !S.clip || !S.clip.paths.length) return;
        NS.pasteInto(S, dst);
      }
      function compress(sel) {
        const base = sel.length === 1 ? sel[0].name.replace(/\.[^.]+$/, '') : '归档';
        api.prompt({ title: '创建压缩文件', value: base, okLabel: '创建', hint: '.zip — 与大多数操作系统兼容' }).then(name => {
          if (!name) return;
          const nm = fs.uniqueName(st.path, name, '.zip');
          fs.write(st.path + '/' + nm, 'PK (模拟压缩包：' + sel.map(s => s.name).join(', ') + ')', { mime: 'application/zip' });
        });
      }

      /* ---------- 菜单 ---------- */
      function itemMenu(pos) {
        const sel = selected();
        if (!sel.length) return;
        const one = sel.length === 1 ? sel[0] : null;
        if (st.path === 'trash:///') {
          api.menu([{ label: '恢复', action: () => restore(sel.map(s => s.path)) }, { label: '永久删除…', danger: true, action: () => deleteForever(sel.map(s => s.path)) }, { sep: true }, { label: '属性', action: () => props(sel.map(s => s.path), true) }], pos);
          return;
        }
        const items = [];
        if (one) {
          items.push({ label: '打开', accel: 'Enter', action: () => openItem(one) });
          if (one.isDir) items.push({ label: '在新窗口中打开', accel: 'Shift+Enter', action: () => api.launch('files', { path: one.path }) });
          else items.push({ label: '打开方式', submenu: [{ label: '文本编辑器', action: () => api.launch('text-editor', { path: one.path }) }, { label: '图像查看器', disabled: !/^image\//.test(one.mime), action: () => api.launch('image-viewer', { path: one.path }) }, { label: 'Firefox', action: () => api.launch('firefox', { url: 'file://' + one.path }) }] });
          if (one.isDir) items.push({ label: '在终端中打开', action: () => api.launch('terminal', { cwd: one.path, fresh: true }) });
          items.push({ sep: true });
        }
        items.push({ label: '剪切', accel: 'Ctrl+X', action: () => copy(true) });
        items.push({ label: '复制', accel: 'Ctrl+C', action: () => copy(false) });
        if (one && one.isDir) items.push({ label: '粘贴到文件夹', disabled: !(S.clip && S.clip.paths.length), action: () => paste(one.path) });
        items.push({ label: '移至…', action: () => pickFolder('选择移动目标', d => moveInto(sel.map(s => s.path), d, false)) });
        items.push({ label: '复制到…', action: () => pickFolder('选择复制目标', d => moveInto(sel.map(s => s.path), d, true)) });
        items.push({ sep: true });
        if (one) items.push({ label: '重命名…', accel: 'F2', action: () => rename(one) });
        items.push({ label: '压缩…', action: () => compress(sel) });
        items.push({ label: '移到回收站', accel: 'Delete', action: () => toTrash(sel.map(s => s.path)) });
        items.push({ sep: true });
        const allStar = sel.every(s => isStar(s.path));
        items.push({ label: allStar ? '取消星标' : '加星标', action: () => { setStar(sel.map(s => s.path), !allStar); paintView(); } });
        if (one && /^image\//.test(one.mime)) items.push({ label: '设为背景', action: () => { S.setOpt('wallpaperFile', one.path); api.toast('已设为背景'); } });
        if (st.search != null || st.path === 'recent:///' || st.path === 'starred:///') items.push({ label: '打开所在位置', action: () => go(fs.dirname(sel[0].path), { select: sel[0].path }) });
        items.push({ sep: true });
        items.push({ label: '属性', accel: 'Ctrl+I', action: () => props(sel.map(s => s.path)) });
        api.menu(items, pos);
      }
      function bgMenu(pos) {
        if (isVirt(st.path)) {
          const items = [{ label: '在新窗口中打开', action: () => api.launch('files', { path: st.path }) }];
          if (st.path === 'trash:///') items.push({ sep: true }, { label: '清空回收站…', disabled: !S.trashCount(), action: () => NS.confirmEmptyTrash(S).then(refresh) });
          api.menu(items, pos);
          return;
        }
        const tpls = (() => { try { return fs.list(HOME + '/模板').filter(s => !s.isDir); } catch (x) { return []; } })();
        api.menu([
          { label: '新建文件夹…', accel: 'Shift+Ctrl+N', action: newFolder },
          { label: '新建文档', submenu: tpls.length ? tpls.map(t => ({ label: t.name.replace(/\.[^.]+$/, ''), action: () => newDoc(t) })) : [{ label: '“模板”文件夹为空', disabled: true }] },
          { sep: true },
          { label: '粘贴', accel: 'Ctrl+V', disabled: !(S.clip && S.clip.paths && S.clip.paths.length), action: () => paste() },
          { label: '全选', accel: 'Ctrl+A', action: () => setSel(list.map(s => s.path)) },
          { sep: true },
          { label: '在终端中打开', action: () => api.launch('terminal', { cwd: st.path, fresh: true }) },
          { label: isStar(st.path) ? '取消星标' : '加星标', disabled: st.path === HOME, action: () => setStar([st.path], !isStar(st.path)) },
          { sep: true },
          { label: '属性', action: () => props([st.path]) }
        ], pos);
      }
      view.addEventListener('contextmenu', e => {
        e.preventDefault();
        const it = itemAt(e);
        const pos = api.point(e);
        if (it) { if (!st.sel.has(it.s.path)) setSel([it.s.path]); itemMenu(pos); }
        else { setSel([]); bgMenu(pos); }
      });
      function mainMenu(btn) {
        api.menu([
          { label: '新建窗口', accel: 'Ctrl+N', action: () => api.launch('files', { path: st.path }) },
          { sep: true },
          { label: '显示隐藏文件', accel: 'Ctrl+H', checked: st.hidden, action: () => { st.hidden = !st.hidden; S.setOpt('filesHidden', st.hidden); paintView(); } },
          { sep: true },
          { label: '首选项', action: () => api.alert({ title: '首选项', body: '常规：先排列文件夹 ✓\n双击打开项目 ✓\n展开文件夹 ✗\n\nBiliBiliOS 中只读展示。' }) },
          { label: '键盘快捷键', action: () => api.alert({ title: '键盘快捷键', body: 'Ctrl+L  输入位置\nCtrl+F  搜索\nCtrl+H  显示隐藏文件\nCtrl+1 / Ctrl+2  列表 / 网格\nCtrl++ / Ctrl+-  放大 / 缩小\nShift+Ctrl+N  新建文件夹\nF2  重命名\nDelete  移到回收站\nAlt+← / → / ↑  后退 / 前进 / 上一级' }) },
          { label: '帮助', accel: 'F1', action: () => api.launch('help', { page: 'files' }) },
          { label: '关于 文件', action: () => api.alert({ title: '文件', body: '版本 46.2（BiliBiliOS 复刻）\n\n访问和整理文件。\n界面复刻学习作品，与 GNOME 项目及 Canonical 无关。' }) }
        ], { anchor: btn, side: 'bottom', align: 'end', gap: 4 });
      }
      function viewMenu(btn) {
        const pct = () => Math.round(ZOOMS[st.zoom] / 96 * 100) + '%';
        api.menu([
          { header: '排序' },
          { label: 'A-Z', radio: st.sort === 'name' && !st.desc, action: () => sortBy('name', false) },
          { label: 'Z-A', radio: st.sort === 'name' && st.desc, action: () => sortBy('name', true) },
          { label: '最后修改', radio: st.sort === 'mtime' && !st.desc, action: () => sortBy('mtime', false) },
          { label: '最早修改', radio: st.sort === 'mtime' && st.desc, action: () => sortBy('mtime', true) },
          { label: '大小', radio: st.sort === 'size', action: () => sortBy('size', false) },
          { label: '类型', radio: st.sort === 'type', action: () => sortBy('type', false) },
          { sep: true },
          { html: '<div class="ub-menu-zoom"><span>图标大小</span><span class="flex"></span><button class="ub-btn flat circular" data-z="-">' + ui.ic('zoom-out') + '</button><span class="pct">' + pct() + '</span><button class="ub-btn flat circular" data-z="+">' + ui.ic('zoom-in') + '</button></div>',
            mount: x => x.addEventListener('click', e => { const b = e.target.closest('[data-z]'); if (!b) return; e.stopPropagation(); zoom(b.getAttribute('data-z') === '+' ? 1 : -1); q('.pct', x).textContent = pct(); }) },
          { label: '重置为默认', action: () => { st.zoom = 2; S.setOpt('filesZoom', 2); paintView(); } }
        ], { anchor: btn, side: 'bottom', align: 'end', gap: 4 });
      }
      function sortBy(k, d) { st.sort = k; st.desc = d; S.setOpt('filesSort', k); paintView(); }
      function zoom(d) { st.zoom = Math.max(0, Math.min(ZOOMS.length - 1, st.zoom + d)); S.setOpt('filesZoom', st.zoom); paintView(); }
      function setView(v) { st.view = v; S.setOpt('filesView', v); paintView(); paintHb(); }
      api.hb.el.addEventListener('click', e => {
        const b = e.target.closest('[data-a]'); if (!b) return;
        const a = b.getAttribute('data-a');
        if (a === 'back') back();
        else if (a === 'fwd') fwd();
        else if (a === 'search') { if (st.search != null) closeSearch(); else { st.search = ''; paintPath(); paintHb(); paintSide(); } }
        else if (a === 'toggleview') setView(st.view === 'grid' ? 'list' : 'grid');
        else if (a === 'viewmenu') viewMenu(b);
        else if (a === 'mainmenu') mainMenu(b);
      });
      banner.addEventListener('click', e => {
        const b = e.target.closest('[data-a]'); if (!b) return;
        if (b.getAttribute('data-a') === 'emptytrash') NS.confirmEmptyTrash(S).then(refresh);
        if (b.getAttribute('data-a') === 'restoreall') restore(list.map(s => s.path));
      });

      /* ---------- 选择文件夹（移至 / 复制到） ---------- */
      function pickFolder(title, cb) {
        let cur = !isVirt(st.path) ? st.path : HOME;
        const scrim = h('<div class="ub-sheet-scrim"><div class="ub-sheet ub-picker"><div class="ub-sheet-hb"><button class="ub-btn" data-x>取消</button><span>' + esc(title) + '</span><button class="ub-btn suggested" data-ok>选择</button></div><div class="ub-picker-path"></div><div class="ub-sheet-body ub-picker-list"></div></div></div>');
        q('.ub-frame', api.win.el).appendChild(scrim);
        requestAnimationFrame(() => scrim.classList.add('show'));
        const paint = () => {
          q('.ub-picker-path', scrim).innerHTML = '<button class="ub-btn flat small" data-up>' + ui.ic('go-up') + '</button><span>' + esc(cur.replace(HOME, '~')) + '</span>';
          let dirs = [];
          try { dirs = fs.list(cur).filter(s => s.isDir); } catch (e) {}
          q('.ub-picker-list', scrim).innerHTML = dirs.length ? dirs.map(d => '<button class="ub-picker-row" data-p="' + esc(d.path) + '"><img src="' + ui.fileIconUrl(d, { home: HOME }) + '"><span>' + esc(d.name) + '</span></button>').join('') : '<div class="dim" style="padding:20px;text-align:center">没有子文件夹</div>';
        };
        paint();
        const close = () => { scrim.classList.remove('show'); setTimeout(() => scrim.remove(), 180); };
        scrim.addEventListener('click', e => {
          if (e.target.closest('[data-x]')) close();
          else if (e.target.closest('[data-ok]')) { close(); cb(cur); }
          else if (e.target.closest('[data-up]')) { if (cur !== '/') { cur = fs.dirname(cur); paint(); } }
          else { const r = e.target.closest('.ub-picker-row'); if (r) { cur = r.getAttribute('data-p'); paint(); } }
        });
      }

      /* ---------- 属性 ---------- */
      function props(paths, trashed) {
        const ss = paths.map(p => fs.stat(p)).filter(Boolean);
        if (!ss.length) return;
        const one = ss.length === 1 ? ss[0] : null;
        let size = 0, files = 0, dirs = 0;
        ss.forEach(s => fs.walk(s.path, x => { if (x.path === s.path && x.isDir) return; if (x.isDir) dirs++; else { files++; size += x.size; } }));
        const th = one ? thumbOf(one) : null;
        const icon = one ? (th || ui.fileIconUrl(one, { home: HOME })) : ui.folderIcon('folder');
        const row = (t, v) => '<div class="ub-row property"><div class="ub-row-text"><div class="ub-row-title">' + t + '</div><div class="ub-row-sub">' + esc(v) + '</div></div></div>';
        let info = '';
        if (one && one.path === '/') info = row('文件系统', 'ext4 · 64.0 GB') + row('可用空间', ui.fmtSize(64e9 - 18.6e9 - fs.usage('/')));
        else {
          if (one && one.isDir) info += row('内容', (files + dirs) + ' 个项目，总计 ' + ui.fmtSize(size));
          else if (one) info += row('大小', ui.fmtSize(one.size) + '（' + one.size.toLocaleString() + ' 字节）');
          else info += row('内容', ss.length + ' 个项目，总计 ' + ui.fmtSize(size));
          if (one) info += row('类型', ui.fileKind(one) + (one.isDir ? '' : '（' + one.mime + '）'));
          if (trashed && one) { try { const m = /Path=(.*)/.exec(fs.read(S.trashInfo + '/' + one.name + '.trashinfo')); info += row('原始位置', m ? fs.dirname(m[1]) : '未知'); } catch (e) {} }
          else info += row('父文件夹', fs.dirname(ss[0].path));
          if (one) { info += row('修改时间', OSSim.u.fmtDate(new Date(one.mtime), 'YYYY年M月D日 HH:mm')); info += row('创建时间', OSSim.u.fmtDate(new Date(one.ctime), 'YYYY年M月D日 HH:mm')); }
        }
        const nm = one ? (one.path === HOME ? '主目录' : one.path === '/' ? '计算机' : one.name) : ss.length + ' 个项目';
        const scrim = h('<div class="ub-sheet-scrim"><div class="ub-sheet ub-props"><div class="ub-sheet-hb"><span></span><span>属性</span><button class="ub-btn flat circular" data-x>' + ui.ic('window-close') + '</button></div><div class="ub-sheet-body">' +
          '<div class="ub-props-head"><img class="' + (th ? 'thumb' : '') + '" src="' + icon + '"><div class="nm">' + esc(nm) + '</div>' + (one && !one.isDir ? '<div class="dim">' + esc(ui.fmtSize(one.size)) + '</div>' : '') + '</div>' +
          '<div class="ub-list">' + info + '</div>' +
          (one && !trashed && one.path !== '/' ? '<div class="ub-list" style="margin-top:14px"><div class="ub-row act"><div class="ub-row-text"><div class="ub-row-title">权限</div><div class="ub-row-sub">' + (one.path.indexOf(HOME) === 0 ? '可读写' : '只读（所有者：root）') + '</div></div>' + ui.ic('go-next', 'ub-row-arrow') + '</div>' +
          (one.isDir ? '' : '<div class="ub-row act"><div class="ub-row-text"><div class="ub-row-title">默认打开方式</div><div class="ub-row-sub">' + ({ 'text-editor': '文本编辑器', 'image-viewer': '图像查看器', firefox: 'Firefox' }[NS.appForFile(one)] || '无') + '</div></div>' + ui.ic('go-next', 'ub-row-arrow') + '</div>') + '</div>' : '') +
          '</div></div></div>');
        q('.ub-frame', api.win.el).appendChild(scrim);
        requestAnimationFrame(() => scrim.classList.add('show'));
        const close = () => { scrim.classList.remove('show'); setTimeout(() => scrim.remove(), 180); };
        scrim.addEventListener('click', e => { if (e.target === scrim || e.target.closest('[data-x]')) close(); });
      }

      /* ---------- 键盘 ---------- */
      body.addEventListener('keydown', e => {
        if (e.target.closest('input')) return;
        const k = e.key.toLowerCase();
        const sel = selected();
        if (e.ctrlKey && k === 'l') { e.preventDefault(); st.editing = true; st.search = null; paintPath(); }
        else if (e.ctrlKey && k === 'f') { e.preventDefault(); st.search = ''; paintPath(); paintHb(); }
        else if (e.ctrlKey && k === 'h') { e.preventDefault(); st.hidden = !st.hidden; S.setOpt('filesHidden', st.hidden); paintView(); }
        else if (e.ctrlKey && k === 'a') { e.preventDefault(); setSel(list.map(s => s.path)); }
        else if (e.ctrlKey && k === 'c') copy(false);
        else if (e.ctrlKey && k === 'x') copy(true);
        else if (e.ctrlKey && k === 'v') paste();
        else if (e.ctrlKey && k === 'i') { e.preventDefault(); if (sel.length) props(sel.map(s => s.path)); }
        else if (e.ctrlKey && e.shiftKey && k === 'n') { e.preventDefault(); newFolder(); }
        else if (e.ctrlKey && k === 'n') { e.preventDefault(); api.launch('files', { path: st.path }); }
        else if (e.ctrlKey && k === '1') setView('list');
        else if (e.ctrlKey && k === '2') setView('grid');
        else if (e.ctrlKey && (k === '+' || k === '=')) { e.preventDefault(); zoom(1); }
        else if (e.ctrlKey && k === '-') { e.preventDefault(); zoom(-1); }
        else if (k === 'delete') { if (sel.length) { if (st.path === 'trash:///' || e.shiftKey) deleteForever(sel.map(s => s.path)); else toTrash(sel.map(s => s.path)); } }
        else if (k === 'f2') { if (sel.length === 1) rename(sel[0]); }
        else if (k === 'enter') { if (sel.length === 1) openItem(sel[0], { newWin: e.shiftKey }); }
        else if (e.altKey && k === 'arrowleft') back();
        else if (e.altKey && k === 'arrowright') fwd();
        else if ((e.altKey && k === 'arrowup') || k === 'backspace') up();
        else if (k === 'escape') { if (st.search != null) closeSearch(); else setSel([]); }
        else if (/^arrow/.test(k) && list.length) {
          e.preventDefault();
          const cur = sel.length ? list.indexOf(sel[sel.length - 1]) : -1;
          const cell = q('.ub-fi', view);
          const cols = st.view === 'grid' && cell ? Math.max(1, Math.round(q('.ub-fgrid', view).clientWidth / cell.offsetWidth)) : 1;
          let n = cur;
          if (k === 'arrowright') n = cur + 1; else if (k === 'arrowleft') n = cur - 1; else if (k === 'arrowdown') n = cur + cols; else if (k === 'arrowup') n = cur - cols;
          n = Math.max(0, Math.min(list.length - 1, n));
          setSel([list[n].path]); anchor = n;
          const el = q('[data-i="' + n + '"]', view); el && el.scrollIntoView({ block: 'nearest' });
        }
        else if (!e.ctrlKey && !e.altKey && !e.metaKey && e.key.length === 1 && st.search == null && e.key !== ' ') { st.search = ''; paintPath(); paintHb(); }
      });
      view.addEventListener('wheel', e => { if (e.ctrlKey) { e.preventDefault(); zoom(e.deltaY < 0 ? 1 : -1); } }, { passive: false });

      /* ---------- 监听 ---------- */
      const rerender = OSSim.u.debounce(() => { if (st.editing) return; paintView(); paintSide(); }, 50);
      api.onFs(rerender);
      api.on('set:accent', () => paintView());
      api.on('trash', rerender);
      api.win.reopen = o => { if (o && o.path) go(o.path); };
      if (opts.select) st.sel.add(opts.select.indexOf('/') === 0 ? opts.select : st.path + '/' + opts.select);
      refresh();
      if (opts.props) setTimeout(() => props([opts.props.indexOf('/') === 0 ? opts.props : st.path + '/' + opts.props]), 60);
      setTimeout(() => view.focus({ preventScroll: true }), 60);
    }
  });
})();
