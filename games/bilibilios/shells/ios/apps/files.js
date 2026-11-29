/* ===========================================================
   iOS · 文件（iOS 18）：标签栏 最近项目/共享/浏览；位置（iCloud 云盘 /var/mobile/iCloud、我的 iPhone /var/mobile/Documents、最近删除）、
   个人收藏、标签；文件夹图标/列表视图、排序、搜索、选择、长按快捷菜单（快速查看/重新命名/复制/移动/标签/删除）、全屏快速查看
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ios;
  const U = OSSim.u;
  const ICLOUD = '/var/mobile/iCloud', LOCAL = '/var/mobile/Documents', TRASH = '/var/mobile/Library/Files/Trash', DL = LOCAL + '/下载';
  const LOCS = [{ id: 'icloud', path: ICLOUD, name: 'iCloud 云盘', icon: 'cloud' }, { id: 'local', path: LOCAL, name: '我的 iPhone', icon: 'apps-iphone' }];
  const TAGS = [
    { id: 'red', name: '红色', color: '#ff3b30' }, { id: 'orange', name: '橙色', color: '#ff9500' }, { id: 'yellow', name: '黄色', color: '#ffcc00' },
    { id: 'green', name: '绿色', color: '#34c759' }, { id: 'blue', name: '蓝色', color: '#007aff' }, { id: 'purple', name: '紫色', color: '#af52de' },
    { id: 'gray', name: '灰色', color: '#8e8e93' }, { id: 'work', name: '工作' }, { id: 'home', name: '家庭' }, { id: 'imp', name: '重要' }
  ];
  const DEFAULT_TAGS = {};
  DEFAULT_TAGS[LOCAL + '/文稿/年终总结草稿.md'] = ['orange', 'work'];
  DEFAULT_TAGS[LOCAL + '/下载/大理旅行攻略.pdf'] = ['green'];
  DEFAULT_TAGS[ICLOUD + '/文稿/项目周报 第 46 周.md'] = ['blue', 'work'];
  DEFAULT_TAGS[LOCAL + '/Numbers/家庭预算 2026.numbers'] = ['home'];
  DEFAULT_TAGS[LOCAL + '/待办事项.txt'] = ['red', 'imp'];

  NS.sfDefine('folder-badge-person', 'f:M2.8 7A2.2 2.2 0 0 1 5 4.8h4.2l2 2.1h7.8A2.2 2.2 0 0 1 21.2 9v9a2.2 2.2 0 0 1-2.2 2.2H5A2.2 2.2 0 0 1 2.8 18z|K:12,12.2,2.2|k:M8.4 18c.6-1.8 2-2.8 3.6-2.8s3 1 3.6 2.8');
  NS.sfDefine('cloud', 's:M7 19.5a4.5 4.5 0 0 1-.7-9 6 6 0 0 1 11.5-1.4A5.3 5.3 0 0 1 17.5 19.5z');
  NS.sfDefine('tag', 's:M3.5 4.8v6.3l9.3 9.3a1.5 1.5 0 0 0 2.1 0l5.5-5.5a1.5 1.5 0 0 0 0-2.1L11.1 3.5H4.8a1.3 1.3 0 0 0-1.3 1.3z|C:7.8,7.8,1.4');
  NS.sfDefine('arrow-up-arrow-down', 's:M7.5 20V4.5M3.5 8.5l4-4 4 4M16.5 4v15.5M12.5 15.5l4 4 4-4');
  NS.sfDefine('archivebox', 's:M3.5 4.5h17v4h-17zM5 8.5V19a1.5 1.5 0 0 0 1.5 1.5h11A1.5 1.5 0 0 0 19 19V8.5M10 12.5h4');
  NS.sfDefine('doc-viewfinder', 's:M3.5 8V5.5a2 2 0 0 1 2-2H8M16 3.5h2.5a2 2 0 0 1 2 2V8M20.5 16v2.5a2 2 0 0 1-2 2H16M8 20.5H5.5a2 2 0 0 1-2-2V16|s:M9 8h6M9 12h6M9 16h4');
  NS.sfDefine('server-rack', 'r:3.5,4,17,6.5,1.8|r:3.5,13.5,17,6.5,1.8|C:7,7.2,1|C:7,16.8,1');
  NS.sfDefine('arrow-uturn-left', 's:M9 14 4.5 9.5 9 5|s:M4.8 9.5h9.7a5 5 0 0 1 0 10H11');
  NS.sfDefine('info-circle-2', 'c:12,12,9.5|C:12,7.7,1.3|s:M12 11v6');
  NS.sfDefine('square-grid-2x2-o', 'r:3.5,3.5,7,7,1.8|r:13.5,3.5,7,7,1.8|r:3.5,13.5,7,7,1.8|r:13.5,13.5,7,7,1.8');

  /* ---------- 文件夹图标（iOS 文件 App 的浅蓝文件夹） ---------- */
  const GLYPH = {
    '下载': '<circle cx="50" cy="51" r="13" fill="none" stroke="#2f8fe0" stroke-width="3.6"/><path d="M50 43v15M44 52.5l6 6 6-6" fill="none" stroke="#2f8fe0" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>',
    '共享': '<circle cx="50" cy="46" r="6" fill="#2f8fe0"/><path d="M38 62c1.6-6 6.4-9.4 12-9.4S60.4 56 62 62z" fill="#2f8fe0"/>',
    '文稿': '<path d="M42 38h11l7 7v19H42z" fill="none" stroke="#2f8fe0" stroke-width="3.2" stroke-linejoin="round"/><path d="M53 38v7h7" fill="none" stroke="#2f8fe0" stroke-width="3.2" stroke-linejoin="round"/>',
    '桌面': '<rect x="36" y="40" width="28" height="18" rx="2.5" fill="none" stroke="#2f8fe0" stroke-width="3.2"/><path d="M45 63h10M50 58v5" stroke="#2f8fe0" stroke-width="3.2" stroke-linecap="round"/>',
    'Keynote': '<path d="M38 56h24l-3-15H41z" fill="#2f8fe0"/><path d="M50 56v8M44 64h12" stroke="#2f8fe0" stroke-width="3.2" stroke-linecap="round"/>',
    'Pages': '<path d="M44 62l14-24 4 2.4-14 24-5.4 3z" fill="#2f8fe0"/>',
    'Numbers': '<rect x="39" y="49" width="5.5" height="13" rx="1.2" fill="#2f8fe0"/><rect x="47.3" y="40" width="5.5" height="22" rx="1.2" fill="#2f8fe0"/><rect x="55.6" y="45" width="5.5" height="17" rx="1.2" fill="#2f8fe0"/>'
  };
  const folderCache = {};
  function folderURL(name) {
    const g = GLYPH[name] || '';
    if (folderCache[name || '']) return folderCache[name || ''];
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 80"><defs>' +
      '<linearGradient id="b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4fa9f2"/><stop offset="1" stop-color="#3b95e6"/></linearGradient>' +
      '<linearGradient id="f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#93d1fd"/><stop offset=".12" stop-color="#7cc4fb"/><stop offset="1" stop-color="#5fb2f6"/></linearGradient></defs>' +
      '<path d="M6 11.5A5.5 5.5 0 0 1 11.5 6h22.3a5 5 0 0 1 3.6 1.5l5 5.2h46.1A5.5 5.5 0 0 1 94 18.2V68H6z" fill="url(#b)"/>' +
      '<path d="M3.6 26.4A5.4 5.4 0 0 1 9 21h82a5.4 5.4 0 0 1 5.4 5.4v42.1A5.5 5.5 0 0 1 90.9 74H9.1a5.5 5.5 0 0 1-5.5-5.5z" fill="url(#f)"/>' +
      '<path d="M9 21.6h82a4.8 4.8 0 0 1 4.8 4.8" fill="none" stroke="#c4e6ff" stroke-width="1.2" opacity=".9"/>' + (g ? '<g opacity=".85">' + g + '</g>' : '') + '</svg>';
    return (folderCache[name || ''] = U.svgUrl(svg));
  }

  /* ---------- 小工具 ---------- */
  const extOf = n => { const i = n.lastIndexOf('.'); return i > 0 ? n.slice(i + 1).toLowerCase() : ''; };
  const baseOf = n => { const i = n.lastIndexOf('.'); return i > 0 ? n.slice(0, i) : n; };
  function kindOf(st) {
    if (st.isDir) return 'dir';
    const e = st.ext || extOf(st.name);
    if (/^(png|jpe?g|gif|svg|webp|bmp|heic)$/.test(e) || /^image\//.test(st.mime)) return 'image';
    if (/^(txt|log|csv|json|js|css|html)$/.test(e)) return 'text';
    if (e === 'md') return 'md';
    if (e === 'pdf') return 'pdf';
    if (e === 'key' || e === 'pptx') return 'key';
    if (e === 'pages' || e === 'docx') return 'pages';
    if (e === 'numbers' || e === 'xlsx') return 'numbers';
    if (e === 'zip') return 'zip';
    if (/^(mp3|m4a|wav|aac)$/.test(e)) return 'audio';
    if (/^(mp4|mov|webm|m4v)$/.test(e)) return 'video';
    return 'other';
  }
  const KIND_NAME = { dir: '文件夹', image: '图像', text: '纯文本', md: 'Markdown 文稿', pdf: 'PDF 文稿', key: 'Keynote 演示文稿', pages: 'Pages 文稿', numbers: 'Numbers 电子表格', zip: 'ZIP 压缩包', audio: '音频', video: '影片', other: '文稿' };
  function fmtSize(n) {
    if (n < 1000) return n + ' 字节';
    if (n < 1e6) return Math.round(n / 1000) + ' KB';
    if (n < 1e9) return (n / 1e6).toFixed(1).replace(/\.0$/, '') + ' MB';
    return (n / 1e9).toFixed(1) + ' GB';
  }
  function fmtDate(t) {
    const d = new Date(t), n = new Date();
    const day = x => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
    const diff = Math.round((day(n) - day(d)) / 864e5), hm = d.getHours() + ':' + U.pad(d.getMinutes());
    if (diff === 0) return '今天 ' + hm;
    if (diff === 1) return '昨天 ' + hm;
    return d.getFullYear() + '/' + (d.getMonth() + 1) + '/' + d.getDate();
  }
  function readJSON(fs, p) { try { return JSON.parse(fs.read(p)); } catch (e) { return null; } }
  function readText(fs, p) { try { return String(fs.read(p)); } catch (e) { return ''; } }
  const pdfText = t => t.split('\n').filter(l => l[0] !== '%').join('\n').trim();

  /* 图片 URL（SVG 文本 / data URL → blob:），按路径 + 修改时间缓存 */
  const urlCache = new Map();
  function fileURL(fs, st) {
    const key = st.path, sig = st.mtime + ':' + st.size, c = urlCache.get(key);
    if (c && c.sig === sig) return c.url;
    let d = readText(fs, st.path), blob;
    try {
      if (/^data:/.test(d)) { const i = d.indexOf(','), mime = d.slice(5, i).split(';')[0], bin = atob(d.slice(i + 1)), a = new Uint8Array(bin.length); for (let k = 0; k < bin.length; k++) a[k] = bin.charCodeAt(k); blob = new Blob([a], { type: mime }); }
      else blob = new Blob([d], { type: st.mime || 'image/svg+xml' });
    } catch (e) { return ''; }
    if (c) URL.revokeObjectURL(c.url);
    const url = URL.createObjectURL(blob);
    urlCache.set(key, { sig, url });
    return url;
  }

  /* ---------- 缩略图 ----------  size: 'g' 网格（约 84px） | 'l' 列表（约 40px） | 'p' 预览大图 */
  function md2html(t) {
    const inl = s => U.esc(s).replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/`([^`]+)`/g, '<code>$1</code>');
    let out = '', list = false;
    t.split('\n').forEach(l => {
      let m;
      if ((m = /^(#{1,3})\s+(.*)$/.exec(l))) { if (list) { out += '</ul>'; list = false; } out += '<h' + m[1].length + '>' + inl(m[2]) + '</h' + m[1].length + '>'; return; }
      if ((m = /^\s*(?:[-*]|\d+\.)\s+(.*)$/.exec(l))) { if (!list) { out += '<ul>'; list = true; } out += '<li>' + inl(m[1]) + '</li>'; return; }
      if (list) { out += '</ul>'; list = false; }
      out += l.trim() ? '<p>' + inl(l) + '</p>' : '';
    });
    return out + (list ? '</ul>' : '');
  }
  function slideHTML(doc, s, i) {
    return '<div class="fl-slide fl-slide-' + U.esc(doc.theme || 'gradient') + '"><b>' + U.esc(s.title || '') + '</b><span>' + U.esc(s.sub || '') + '</span>' + (i != null ? '<i>' + (i + 1) + '</i>' : '') + '</div>';
  }
  function sheetHTML(doc) {
    return '<table class="fl-tbl">' + (doc.sheet || []).map((r, i) => '<tr>' + r.map(v => (i ? '<td>' : '<th>') + U.esc(v) + (i ? '</td>' : '</th>')).join('') + '</tr>').join('') + '</table>';
  }
  function pageInner(fs, st, k) {
    if (k === 'md') return '<div class="fl-md">' + md2html(readText(fs, st.path).slice(0, 1500)) + '</div>';
    if (k === 'pdf') { const t = pdfText(readText(fs, st.path)), ls = t.split('\n'); return '<div class="fl-pdf"><h1>' + U.esc(ls[0] || '') + '</h1>' + ls.slice(1).filter(Boolean).map(l => '<p>' + U.esc(l) + '</p>').join('') + '</div>'; }
    if (k === 'pages') { const d = readJSON(fs, st.path) || {}; return '<div class="fl-pdf"><h1>' + U.esc(d.title || '') + '</h1>' + (d.body || []).map(p => '<p>' + U.esc(p) + '</p>').join('') + '</div>'; }
    if (k === 'numbers') { const d = readJSON(fs, st.path) || {}; return '<div class="fl-num"><b>' + U.esc(d.title || '') + '</b>' + sheetHTML(d) + '</div>'; }
    return '<pre class="fl-txt">' + U.esc(readText(fs, st.path).slice(0, 1200)) + '</pre>';
  }
  function thumbHTML(fs, st, size) {
    const k = kindOf(st);
    if ((k === 'key' || k === 'pages' || k === 'numbers') && NS.officeFileIconURL && (readJSON(fs, st.path) || {}).format === 'ossim-office') return '<img class="fl-img fl-office" src="' + NS.officeFileIconURL(st) + '" alt="" draggable="false">';
    if (k === 'dir') return '<img class="fl-fold" src="' + folderURL(st.name) + '" alt="" draggable="false">';
    if (k === 'image') return '<img class="fl-img" src="' + fileURL(fs, st) + '" alt="" draggable="false">';
    if (k === 'key') { const d = readJSON(fs, st.path) || {}; return '<div class="fl-key">' + slideHTML(d, (d.slides || [])[0] || {}) + '</div>'; }
    if (/^(text|md|pdf|pages|numbers)$/.test(k)) return '<div class="fl-page' + (k === 'numbers' ? ' fl-page-l' : '') + '"><div class="fl-page-in">' + pageInner(fs, st, k) + '</div></div>';
    const icon = { zip: 'file-zip', audio: 'file-audio', video: 'file-video' }[k] || 'file-generic';
    return '<img class="fl-art" src="' + NS.iconURL(icon) + '" alt="" draggable="false">';
  }
  NS._files = { ICLOUD, LOCAL, TRASH, DL, LOCS, TAGS, DEFAULT_TAGS, folderURL, extOf, baseOf, kindOf, KIND_NAME, fmtSize, fmtDate, readJSON, readText, pdfText, fileURL, md2html, slideHTML, sheetHTML, pageInner, thumbHTML };
})();

/* ---------- 文件：页面（浏览 / 文件夹 / 最近项目 / 共享 / 标签 / 最近删除） ---------- */
(function () {
  'use strict';
  const NS = OSSim.ns.ios;
  const U = OSSim.u;
  const F = NS._files;
  const { ICLOUD, LOCAL, TRASH, DL, LOCS, TAGS, extOf, baseOf, kindOf, fmtSize, fmtDate, thumbHTML } = F;

  const locOf = p => LOCS.find(l => p === l.path || p.indexOf(l.path + '/') === 0);
  function displayPath(p) {
    if (p.indexOf(TRASH) === 0) return '最近删除';
    const l = locOf(p); if (!l) return p;
    return [l.name].concat(p.slice(l.path.length).split('/').filter(Boolean)).join(' › ');
  }
  function ls(c, p) { try { return c.fs.list(p); } catch (e) { return []; } }
  function walkFiles(c, root, fn) { try { c.fs.walk(root, s => { if (s.hidden) return false; if (s.path !== root) fn(s); }); } catch (e) {} }
  function sortItems(c, arr) {
    const k = c.api.store.get('sort', 'name'), cmpN = (a, b) => baseOf(a.name).localeCompare(baseOf(b.name), 'zh-CN', { numeric: true }) || a.name.localeCompare(b.name);
    const f = k === 'date' ? (a, b) => b.mtime - a.mtime : k === 'size' ? (a, b) => (b.isDir ? 1e15 + childCount(c, b) : b.size) - (a.isDir ? 1e15 + childCount(c, a) : a.size)
      : k === 'kind' ? (a, b) => (kindOf(a) === 'dir' ? -1 : 0) - (kindOf(b) === 'dir' ? -1 : 0) || F.KIND_NAME[kindOf(a)].localeCompare(F.KIND_NAME[kindOf(b)], 'zh-CN') || cmpN(a, b) : cmpN;
    return arr.slice().sort(f);
  }
  const childCount = (c, st) => ls(c, st.path).length;
  const dispName = (c, st) => st.isDir || c.api.store.get('ext', false) ? st.name : baseOf(st.name);
  function tagsOf(c, p) { return (c.tags()[p] || []).map(id => TAGS.find(t => t.id === id)).filter(Boolean); }
  const dots = (c, p) => tagsOf(c, p).filter(t => t.color).map(t => '<i class="fl-tagdot" style="background:' + t.color + '"></i>').join('');
  function metaLine(c, st, o) {
    if (o && o.trash) { const e = c.trashIdx()[st.name]; const left = e ? Math.max(1, 30 - Math.floor((Date.now() - e.del) / 864e5)) : 30; return ['剩余 ' + left + ' 天', st.isDir ? childCount(c, st) + ' 项' : fmtSize(st.size)]; }
    return [fmtDate(st.mtime), st.isDir ? childCount(c, st) + ' 项' : fmtSize(st.size)];
  }
  function cellHTML(c, st, o) {
    const m = metaLine(c, st, o);
    return '<div class="fl-cell" data-p="' + U.esc(st.path) + '"><div class="fl-th">' + thumbHTML(c.fs, st, 'g') + '<span class="fl-chk"></span></div>' +
      '<div class="fl-name">' + U.esc(dispName(c, st)) + '</div>' + (dots(c, st.path) ? '<div class="fl-dots">' + dots(c, st.path) + '</div>' : '') +
      '<div class="fl-meta">' + U.esc(o && o.sub ? o.sub(st) : m[0]) + '</div><div class="fl-meta">' + U.esc(m[1]) + '</div></div>';
  }
  function rowHTML(c, st, o) {
    const m = metaLine(c, st, o);
    return '<div class="fl-lrow" data-p="' + U.esc(st.path) + '"><span class="fl-chk"></span><div class="fl-lth">' + thumbHTML(c.fs, st, 'l') + '</div><div class="fl-ltx"><div class="fl-lname"><span>' + U.esc(dispName(c, st)) + '</span>' + dots(c, st.path) + '</div>' +
      '<div class="fl-lsub">' + U.esc(o && o.sub ? o.sub(st) : m[0] + ' - ' + m[1]) + '</div></div>' + (st.isDir ? '<span class="fl-lchev">' + NS.sf('chevron-right', { size: 14, weight: 3 }) + '</span>' : '') + '</div>';
  }
  function itemsHTML(c, arr, mode, o) {
    if (!arr.length) return '';
    return mode === 'list' ? '<div class="fl-list">' + arr.map(st => rowHTML(c, st, o)).join('') + '</div>' : '<div class="fl-grid">' + arr.map(st => cellHTML(c, st, o)).join('') + '</div>';
  }
  /* 绑定：点按打开 / 选择，长按或右键 → 快捷菜单 */
  function bindItems(c, el, arr, o) {
    U.qa('.fl-cell, .fl-lrow', el).forEach(node => {
      const st = arr.find(s => s.path === node.getAttribute('data-p'));
      if (!st) return;
      node.addEventListener('click', () => {
        if (Date.now() - (c.suppress || 0) < 700) return;
        if (o.sel && o.sel.on) { o.sel.toggle(st, node); return; }
        if (o.trash) { c.trashActions(st); return; }
        c.openItem(st, arr.filter(s => !s.isDir));
      });
      node.addEventListener('contextmenu', e => { e.preventDefault(); if (!(o.sel && o.sel.on)) c.ctxMenu(node, st, o); });
      U.longPress(node, 480, () => { if (o.sel && o.sel.on) return; c.suppress = Date.now(); c.ctxMenu(node, st, o); });
    });
  }

  /* ---------- 浏览 ---------- */
  function browseSpec(c) {
    let q = '';
    const spec = {
      title: '浏览', large: true, bg: 'grouped', cls: 'fl-browse',
      search: { placeholder: '搜索', onInput: v => { q = v; paint(); }, onCancel: () => { q = ''; paint(); } },
      render(el, page) { spec.page = page; paint(); },
      repaint: () => paint(), onShow: () => paint()
    };
    function paint() {
      const el = spec.page && spec.page.content;
      if (!el || !c.fs) return;
      el.innerHTML = '';
      if (q) { c.paintSearch(el, [ICLOUD, LOCAL], q); return; }
      const col = c.api.store.get('collapsed', {});
      const sec = (id, title, rows) => {
        const h = U.h('<div class="fl-sec-h' + (col[id] ? ' fl-col' : '') + '"><span>' + title + '</span>' + NS.sf('chevron-down', { size: 15, weight: 2.6 }) + '</div>');
        h.addEventListener('click', () => { col[id] = !col[id]; c.api.store.set('collapsed', col); paint(); });
        el.appendChild(h);
        if (!col[id]) el.appendChild(c.ui.group({ rows, cls: 'fl-bgroup' }));
        else el.appendChild(U.h('<div class="fl-sec-gap"></div>'));
      };
      sec('loc', '位置', [
        { title: 'iCloud 云盘', icon: { sf: 'cloud', color: '#1a8cff' }, chevron: true, onTap: () => c.openFolder(ICLOUD, 'iCloud 云盘') },
        { title: '我的 iPhone', icon: { sf: 'apps-iphone', color: 'var(--ios-label2)' }, chevron: true, onTap: () => c.openFolder(LOCAL, '我的 iPhone') },
        { title: '最近删除', icon: { sf: 'trash', color: 'var(--ios-label2)' }, chevron: true, onTap: () => c.nav().push(folderSpec(c, TRASH, '最近删除', { kind: 'trash' })) }
      ]);
      sec('fav', '个人收藏', [{ title: '下载', icon: { html: '<span class="fl-favic">' + NS.sf('arrow-down-circle-o', { size: 23, color: '#1a8cff', weight: 1.8 }) + '</span>' }, chevron: true, onTap: () => c.openFolder(DL, '下载') }]);
      sec('tag', '标签', TAGS.map(t => ({ title: t.name, icon: { html: '<span class="fl-tagic' + (t.color ? '' : ' fl-tag-o') + '"' + (t.color ? ' style="background:' + t.color + '"' : '') + '></span>' }, chevron: true, onTap: () => c.nav().push(folderSpec(c, null, t.name, { kind: 'tag', tag: t.id })) })));
    }
    return spec;
  }
  NS.sfDefine('arrow-down-circle-o', 'c:12,12,9.5|s:M12 7.2v9.4M8 12.8l4 4 4-4');

  /* ---------- 文件夹（以及：最近项目、共享、标签、最近删除） ---------- */
  function folderSpec(c, path, title, o) {
    o = o || {};
    let q = '';
    const trash = o.kind === 'trash';
    const sel = { on: false, set: new Set(), toggle(st, node) { if (sel.set.has(st.path)) sel.set.delete(st.path); else sel.set.add(st.path); node.classList.toggle('fl-on', sel.set.has(st.path)); updSel(); } };
    const spec = {
      title, large: true, bg: 'plain', cls: 'fl-folder' + (o.kind ? ' fl-k-' + o.kind : ''), backLabel: title.length > 8 ? '返回' : title,
      search: { placeholder: '搜索', onInput: v => { q = v; paint(); }, onCancel: () => { q = ''; paint(); } },
      right: [{ icon: 'ellipsis-circle', onTap: (e, el) => menu(el) }],
      render(el, page) {
        spec.page = page;
        page.selbar = U.h('<div class="fl-selbar"><div class="fl-selbar-bg"></div><div class="fl-selbar-in">' +
          [['share', 'share'], ['dup', 'square-on-square'], ['move', 'folder'], ['del', 'trash']].map(a => '<button class="ios-btn" data-a="' + a[0] + '">' + NS.sf(a[1], { size: 24, weight: 1.7 }) + '</button>').join('') + '<span class="fl-selcount"></span></div></div>');
        page.el.appendChild(page.selbar);
        U.on(page.selbar, 'click', 'button', (e, b) => selAction(b.getAttribute('data-a')));
        paint();
      },
      repaint: () => paint(), onShow: () => paint(),
      onHide: () => { if (sel.on) setSel(false); }
    };
    function items() {
      if (o.kind === 'recents') { const a = []; [ICLOUD, LOCAL].forEach(r => walkFiles(c, r, s => { if (!s.isDir) a.push(s); })); return a.sort((x, y) => y.mtime - x.mtime).slice(0, 24); }
      if (o.kind === 'tag') { const t = c.tags(); return Object.keys(t).filter(p => t[p].indexOf(o.tag) >= 0 && c.fs.exists(p)).map(p => c.fs.stat(p)); }
      if (o.kind === 'shared') return ls(c, ICLOUD + '/共享');
      return ls(c, path);
    }
    function paint() {
      const el = spec.page && spec.page.content;
      if (!el || !c.fs) return;
      let arr = items();
      if (q) {
        if (o.kind) arr = arr.filter(s => s.name.toLowerCase().includes(q.toLowerCase()));
        else { c.paintSearch(el, [path], q); return; }
      }
      if (o.kind !== 'recents') arr = sortItems(c, arr);
      const mode = c.api.store.get('view', 'grid');
      const opt = { trash, sel, sub: o.kind === 'shared' ? (() => '由 陈思 共享') : o.kind === 'recents' || o.kind === 'tag' ? (st => displayPath(st.path.slice(0, st.path.lastIndexOf('/')))) : null };
      let html = '';
      if (trash && arr.length) html += '<div class="fl-tip">项目会在这里保留 30 天，之后将被永久删除。</div>';
      if (o.kind === 'shared' && arr.length) html += '<div class="fl-grp-h">由 陈思 共享</div>';
      html += itemsHTML(c, arr, mode, opt);
      if (!arr.length) html += '<div class="fl-empty">' + NS.sf(trash ? 'trash' : o.kind === 'shared' ? 'folder-badge-person' : o.kind === 'recents' ? 'clock' : 'folder', { size: 54, weight: 1.3 }) + '<b>' + (q ? '无结果' : trash ? '没有最近删除的项目' : o.kind === 'shared' ? '没有共享项目' : o.kind === 'recents' ? '没有最近项目' : '文件夹为空') + '</b>' + (o.kind === 'shared' && !q ? '<p>别人与你共享的文件会显示在这里。</p>' : '') + '</div>';
      else if (!o.kind || trash) html += '<div class="fl-foot">' + arr.length + ' 个项目' + (path === ICLOUD || path === LOCAL ? '，可用 ' + (path === ICLOUD ? '37.6' : '84.2') + ' GB' : '') + '</div>';
      el.innerHTML = html;
      el.classList.toggle('fl-selecting', sel.on);
      U.qa('.fl-cell, .fl-lrow', el).forEach(n => n.classList.toggle('fl-on', sel.set.has(n.getAttribute('data-p'))));
      bindItems(c, el, arr, opt);
    }
    function setSel(on) {
      sel.on = on; sel.set.clear();
      spec.page.setRight(on ? [{ text: '完成', bold: true, onTap: () => setSel(false) }] : [{ icon: 'ellipsis-circle', onTap: (e, el) => menu(el) }]);
      spec.page.el.classList.toggle('fl-selmode', on);
      c.tabs.setHidden(on);
      paint(); updSel();
    }
    function updSel() {
      const n = sel.set.size, bar = spec.page.selbar;
      U.q('.fl-selcount', bar).textContent = n ? '已选择 ' + n + ' 项' : '选择项目';
      U.qa('button', bar).forEach(b => { b.disabled = !n; });
    }
    function selAction(a) {
      const sts = Array.from(sel.set).map(p => c.fs.stat(p)).filter(Boolean);
      if (!sts.length) return;
      if (a === 'share') { if (!navigator.clipboard) c.api.toast('无法访问剪贴板'); else navigator.clipboard.writeText(sts.map(s => s.path).join('\n')).then(() => c.api.toast('已拷贝 ' + sts.length + ' 个项目的路径'), () => c.api.toast('无法访问剪贴板')); }
      if (a === 'dup') sts.forEach(st => c.duplicate(st));
      if (a === 'move') c.movePicker(sts, () => setSel(false));
      if (a === 'del') { sts.forEach(st => trash ? c.purge(st) : c.remove(st)); setSel(false); return; }
      if (a !== 'move') setSel(false);
    }
    function menu(anchor) {
      const st = c.api.store, v = st.get('view', 'grid'), s = st.get('sort', 'name'), re = () => c.repaintAll();
      const items = [];
      if (trash) items.push({ text: '全部恢复', icon: 'arrow-uturn-left', onTap: () => ls(c, TRASH).forEach(x => c.restore(x)) }, { text: '全部删除', icon: 'trash', style: 'destructive', onTap: () => { const a = ls(c, TRASH); if (a.length) c.api.sheet({ title: '这些项目将被立即删除。此操作无法撤销。', items: [{ text: '删除 ' + a.length + ' 个项目', style: 'destructive', onTap: () => a.forEach(x => c.purge(x)) }] }); } });
      items.push({ text: '选择', icon: 'checkmark-circle', sep: !!trash, onTap: () => setSel(true) });
      if (!o.kind) items.push({ text: '新建文件夹', icon: 'folder-badge-plus-f', onTap: () => c.newFolder(path) });
      items.push(
        { text: '图标', icon: 'square-grid-2x2-o', checked: v === 'grid', sep: true, onTap: () => { st.set('view', 'grid'); re(); } },
        { text: '列表', icon: 'list-bullet', checked: v === 'list', onTap: () => { st.set('view', 'list'); re(); } }
      );
      if (o.kind !== 'recents') [['name', '名称'], ['kind', '种类'], ['date', '日期'], ['size', '大小']].forEach((x, i) => items.push({ text: x[1], checked: s === x[0], sep: i === 0, onTap: () => { st.set('sort', x[0]); re(); } }));
      items.push({ text: st.get('ext', false) ? '隐藏所有扩展名' : '显示所有扩展名', icon: 'doc', sep: true, onTap: () => { st.set('ext', !st.get('ext', false)); re(); } });
      c.api.sheet({ menu: true, anchor, items });
    }
    return spec;
  }
  NS.sfDefine('folder-badge-plus-f', 's:M12.4 20.2H5A2.2 2.2 0 0 1 2.8 18V7A2.2 2.2 0 0 1 5 4.8h4.2l2 2.1h7.8A2.2 2.2 0 0 1 21.2 9v3|s:M18.4 14.3v6.4M15.2 17.5h6.4');

  /* ---------- 控制器：文件操作、快捷菜单、移动、标签、简介、搜索 ---------- */
  function makeCtl(api, view) {
    const c = { api, ui: api.ui, view, fs: null, suppress: 0 };
    c.nav = () => c.tabs.nav(c.tabs.selected);
    c.repaintAll = () => ['recents', 'shared', 'browse'].forEach(id => { const n = c.tabs && c.tabs.nav(id); if (n) n.stack.forEach(p => { try { p.spec.repaint && p.spec.repaint(); } catch (e) { console.error(e); } }); });
    c.tags = () => { const t = api.store.get('tags', null); return t || Object.assign({}, F.DEFAULT_TAGS); };
    c.trashIdx = () => api.store.get('trash', {});
    const parent = p => p.slice(0, p.lastIndexOf('/'));
    function retag(from, to) {
      const t = c.tags(), out = {};
      Object.keys(t).forEach(p => { if (p === from || p.indexOf(from + '/') === 0) { if (to) out[to + p.slice(from.length)] = t[p]; } else out[p] = t[p]; });
      api.store.set('tags', out);
    }
    function uniq(dir, base, ext, sep) { let n = base + ext, i = 2; while (c.fs.exists(dir + '/' + n)) n = base + (sep || ' ') + (i++) + ext; return n; }
    const splitName = st => st.isDir ? [st.name, ''] : [baseOf(st.name), st.name.indexOf('.') > 0 ? '.' + extOf(st.name) : ''];
    c.openFolder = (p, title) => c.nav().push(folderSpec(c, p, title));
    c.openItem = (st, sibs) => { if (st.isDir) c.openFolder(st.path, st.name); else if (NS.officeAppOf && NS.officeAppOf(st)) c.api.sys.openApp(NS.officeAppOf(st), { params: { path: st.path } }); else quickLook(c, st, sibs); };
    c.remove = st => {
      c.fs.mkdir(TRASH, { parents: true });
      const sp = splitName(st), name = uniq(TRASH, sp[0], sp[1]);
      const idx = c.trashIdx(); idx[name] = { from: st.path, del: Date.now() }; api.store.set('trash', idx);
      c.fs.mv(st.path, TRASH + '/' + name); retag(st.path, TRASH + '/' + name);
    };
    c.restore = st => {
      const idx = c.trashIdx(), e = idx[st.name] || {};
      let dir = e.from ? parent(e.from) : LOCAL;
      if (!c.fs.isDir(dir)) dir = LOCAL;
      const want = e.from ? e.from.split('/').pop() : st.name, sp = splitName({ name: want, isDir: st.isDir }), name = uniq(dir, sp[0], sp[1]);
      c.fs.mv(st.path, dir + '/' + name); retag(st.path, dir + '/' + name);
      delete idx[st.name]; api.store.set('trash', idx);
      api.toast('已恢复到"' + displayPath(dir) + '"');
    };
    c.purge = st => { try { c.fs.rm(st.path, { recursive: true, force: true }); } catch (e) {} retag(st.path, null); const idx = c.trashIdx(); delete idx[st.name]; api.store.set('trash', idx); };
    c.trashActions = st => api.sheet({ title: dispName(c, st), message: '此项目将在 30 天内保留在"最近删除"中。', items: [{ text: '恢复', onTap: () => c.restore(st) }, { text: '立即删除', style: 'destructive', onTap: () => c.purge(st) }] });
    c.duplicate = st => { const dir = parent(st.path), sp = splitName(st); let i = 2; while (c.fs.exists(dir + '/' + sp[0] + ' ' + i + sp[1])) i++; c.fs.cp(st.path, dir + '/' + sp[0] + ' ' + i + sp[1], { recursive: true }); };
    c.rename = st => {
      const sp = splitName(st), showExt = api.store.get('ext', false);
      api.alert({ title: '重新命名', input: { value: showExt ? st.name : sp[0], placeholder: '名称' }, buttons: [{ text: '取消', style: 'cancel' }, { text: '完成', bold: true, onTap: v => {
        v = String(v || '').trim().replace(/[\/\\]/g, '');
        if (!v) return;
        const name = showExt || st.isDir ? v : v + sp[1], np = parent(st.path) + '/' + name;
        if (name === st.name) return;
        if (c.fs.exists(np)) { api.alert({ title: '名称"' + name + '"已被使用。', message: '请选取一个不同的名称。' }); return; }
        c.fs.mv(st.path, np); retag(st.path, np);
      } }] });
    };
    c.newFolder = dir => api.alert({ title: '新建文件夹', input: { value: '未命名文件夹', placeholder: '名称' }, buttons: [{ text: '取消', style: 'cancel' }, { text: '创建', bold: true, onTap: v => {
      v = String(v || '').trim().replace(/[\/\\]/g, '') || '未命名文件夹';
      c.fs.mkdir(dir + '/' + uniq(dir, v, ''), { parents: true });
    } }] });
    c.compress = st => {
      const dir = parent(st.path), name = uniq(dir, splitName(st)[0], '.zip');
      let list = st.name + '\n';
      if (st.isDir) c.fs.walk(st.path, s => { if (s.path !== st.path) list += s.path.slice(dir.length + 1) + (s.isDir ? '/' : '') + '\n'; });
      c.fs.write(dir + '/' + name, 'PK\u0003\u0004 BiliBiliOS 压缩包占位\n' + list, { mime: 'application/zip' });
    };
    c.move = (sts, dest) => {
      let n = 0;
      sts.forEach(st => {
        if (parent(st.path) === dest || dest === st.path || dest.indexOf(st.path + '/') === 0) return;
        const sp = splitName(st), name = uniq(dest, sp[0], sp[1]);
        try { c.fs.mv(st.path, dest + '/' + name); retag(st.path, dest + '/' + name); n++; } catch (e) {}
      });
      if (n) api.toast('已移动 ' + n + ' 个项目到"' + displayPath(dest).split(' › ').pop() + '"');
    };
    c.movePicker = (sts, done) => {
      const paths = sts.map(s => s.path), rows = [];
      LOCS.forEach(l => {
        (function rec(p, depth, name) {
          if (paths.some(x => p === x || p.indexOf(x + '/') === 0)) return;
          rows.push({ p, depth, name, root: depth === 0, icon: depth === 0 ? l.icon : null });
          if (depth < 3) ls(c, p).filter(s => s.isDir).forEach(s => rec(s.path, depth + 1, s.name));
        })(l.path, 0, l.name);
      });
      c.ui.sheet({
        title: sts.length > 1 ? '移动 ' + sts.length + ' 个项目' : '移动"' + dispName(c, sts[0]) + '"', cls: 'fl-move-sheet', left: [{ text: '取消' }],
        render(el, ctl) {
          el.innerHTML = '<div class="fl-move-tip">选取一个位置</div><div class="fl-move">' + rows.map((r, i) => '<button class="fl-mrow' + (r.root ? ' fl-mroot' : '') + '" data-i="' + i + '" style="padding-left:' + (16 + r.depth * 22) + 'px">' +
            (r.root ? NS.sf(r.icon, { size: 22, color: r.icon === 'cloud' ? '#1a8cff' : 'var(--ios-label2)' }) : '<img src="' + F.folderURL(r.name) + '" alt="">') + '<span>' + U.esc(r.name) + '</span></button>').join('') + '</div>';
          U.on(el, 'click', '.fl-mrow', (e, b) => { const r = rows[+b.getAttribute('data-i')]; ctl.close(); c.move(sts, r.p); done && done(); });
        }
      });
    };
    c.tagPicker = (st, anchor) => {
      const t = c.tags(), cur = t[st.path] || [];
      api.sheet({ menu: true, anchor, items: TAGS.map(g => ({ text: g.name, checked: cur.indexOf(g.id) >= 0, onTap: () => {
        const tt = c.tags(), a = (tt[st.path] || []).slice(), i = a.indexOf(g.id);
        if (i >= 0) a.splice(i, 1); else a.push(g.id);
        if (a.length) tt[st.path] = a; else delete tt[st.path];
        api.store.set('tags', tt); c.repaintAll();
      } })) });
    };
    c.info = st => {
      const k = kindOf(st), tg = tagsOf(c, st.path).map(t => t.name).join('、');
      c.ui.sheet({
        title: '', cls: 'fl-info-sheet grouped', right: [{ text: '完成', bold: true }],
        render(el) {
          el.innerHTML = '<div class="fl-info-hd"><div class="fl-th fl-info-th">' + thumbHTML(c.fs, st, 'g') + '</div><b>' + U.esc(st.name) + '</b><span>' + F.KIND_NAME[k] + ' - ' + (st.isDir ? childCount(c, st) + ' 项' : fmtSize(st.size)) + '</span></div>';
          const d = t => { const x = new Date(t); return x.getFullYear() + '年' + (x.getMonth() + 1) + '月' + x.getDate() + '日 ' + x.getHours() + ':' + U.pad(x.getMinutes()); };
          c.ui.list(el, [{ header: '信息', rows: [
            { title: '种类', value: F.KIND_NAME[k] }, { title: '大小', value: st.isDir ? childCount(c, st) + ' 项' : fmtSize(st.size) + '（' + st.size.toLocaleString() + ' 字节）' },
            { title: '位置', value: displayPath(parent(st.path)) }, { title: '创建时间', value: d(st.ctime) }, { title: '修改时间', value: d(st.mtime) }
          ] }, { header: '标签', rows: [{ title: tg || '添加标签', tint: !tg, onTap: (e, row) => c.tagPicker(st, row) }] }]);
        }
      });
    };
    c.paintSearch = (el, roots, q) => {
      const ql = q.toLowerCase(), res = [];
      roots.forEach(r => walkFiles(c, r, s => { if (s.name.toLowerCase().includes(ql)) res.push(s); }));
      res.sort((a, b) => b.mtime - a.mtime);
      const arr = res.slice(0, 80), o = { sub: st => displayPath(st.path.slice(0, st.path.lastIndexOf('/'))) };
      el.innerHTML = arr.length ? '<div class="fl-grp-h">' + arr.length + ' 个结果</div>' + itemsHTML(c, arr, 'list', o) : '<div class="fl-empty">' + NS.sf('magnifyingglass', { size: 50, weight: 1.4 }) + '<b>无结果</b><p>没有找到与"' + U.esc(q) + '"相符的项目。</p></div>';
      bindItems(c, el, arr, o);
    };
    /* 快捷菜单：模糊背景 + 抬起的缩略图 + 菜单 */
    c.ctxMenu = (node, st, o) => {
      o = o || {};
      NS.haptic(12);
      const sc = (api.sys.ctx.screen && api.sys.ctx.screen.scale) || 1, vr = view.getBoundingClientRect();
      const th = node.querySelector('.fl-th > :first-child, .fl-lth > :first-child') || node, r = th.getBoundingClientRect();
      const x = (r.left - vr.left) / sc, y = (r.top - vr.top) / sc, w = r.width / sc, h = r.height / sc, W = api.screen.w, H = api.screen.h;
      const items = o.trash ? [
        [{ t: '恢复', i: 'arrow-uturn-left', f: () => c.restore(st) }],
        [{ t: '立即删除', i: 'trash', d: 1, f: () => c.purge(st) }]
      ] : [
        [st.isDir ? { t: '打开', i: 'folder', f: () => c.openItem(st) } : { t: '快速查看', i: 'eye', f: () => c.openItem(st, [st]) },
          { t: '重新命名', i: 'pencil', f: () => c.rename(st) }, { t: '压缩', i: 'archivebox', f: () => c.compress(st) },
          { t: '复制', i: 'square-on-square', f: () => c.duplicate(st) }, { t: '移动', i: 'folder', f: () => c.movePicker([st]) }],
        [{ t: '拷贝', i: 'share', f: () => ((st) => { let d = ''; try { d = c.fs.read(st.path); } catch (e) {} const txt = /^text\/|json|markdown/.test(st.mime || '') && !/^data:/.test(d) ? d : st.path; if (!navigator.clipboard) { c.api.toast('无法访问剪贴板'); return; } navigator.clipboard.writeText(txt).then(() => c.api.toast(txt === d ? '已拷贝内容' : '已拷贝文件路径'), () => c.api.toast('无法访问剪贴板')); })(st) }, { t: '标签', i: 'tag', f: () => c.tagPicker(st, node) }, { t: '显示简介', i: 'info-circle-2', f: () => c.info(st) }],
        [{ t: '删除', i: 'trash', d: 1, f: () => c.remove(st) }]
      ];
      const flat = [].concat.apply([], items);
      const ov = U.h('<div class="fl-ctx"><div class="fl-ctx-bg"></div><div class="fl-ctx-prev"></div><div class="fl-ctx-menu">' +
        items.map((g, gi) => (gi ? '<div class="fl-msep"></div>' : '') + g.map(it => '<button class="fl-mi' + (it.d ? ' fl-danger' : '') + '" data-i="' + flat.indexOf(it) + '"><span>' + it.t + '</span>' + NS.sf(it.i, { size: 19, weight: 1.8 }) + '</button>').join('')).join('') + '</div></div>');
      const prev = U.q('.fl-ctx-prev', ov), mn = U.q('.fl-ctx-menu', ov);
      prev.appendChild(th.cloneNode(true));
      const k = U.clamp(132 / Math.max(w, h), 1.15, 2.6);
      Object.assign(prev.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px' });
      view.appendChild(ov);
      const mw = Math.min(250, W - 32), mh = mn.offsetHeight, ph = h * k, cy = y + h / 2;
      let ty = 0;
      const below = cy + ph / 2 + 12;
      let my = below;
      if (below + mh > H - 24) { my = cy - ph / 2 - 12 - mh; if (my < api.screen.sat + 8) { my = H - 24 - mh; ty = my - 12 - (cy + ph / 2); } }
      const cx = x + w / 2, mx = cx > W / 2 ? U.clamp(cx + ph / 2 * 0 + w / 2 - mw, 12, W - mw - 12) : U.clamp(x, 12, W - mw - 12);
      Object.assign(mn.style, { left: mx + 'px', top: Math.max(api.screen.sat + 8, my) + 'px', width: mw + 'px', transformOrigin: (cx - mx) + 'px ' + (my > cy ? '0' : '100%') });
      prev.style.setProperty('--fl-k', k); prev.style.setProperty('--fl-ty', ty + 'px');
      requestAnimationFrame(() => requestAnimationFrame(() => ov.classList.add('on')));
      const close = () => { ov.classList.remove('on'); ov.classList.add('off'); setTimeout(() => ov.remove(), 260); };
      U.q('.fl-ctx-bg', ov).addEventListener('click', close);
      prev.addEventListener('click', () => { close(); if (!o.trash) c.openItem(st, [st]); });
      U.on(mn, 'click', '.fl-mi', (e, b) => { const it = flat[+b.getAttribute('data-i')]; close(); setTimeout(() => it.f(), 120); });
    };
    return c;
  }

  /* ---------- 快速查看（全屏，从底部滑入；左右滑切换；图片双击放大、拖动；下拉关闭） ---------- */
  function quickLook(c, st, list) {
    const api = c.api, view = c.view;
    list = (list && list.length ? list : [st]).filter(s => !s.isDir);
    let idx = Math.max(0, list.findIndex(s => s.path === st.path)), zoom = { s: 1, x: 0, y: 0 }, cur = null;
    const ov = U.h('<div class="fl-ql"><div class="fl-ql-body"></div>' +
      '<div class="fl-ql-bar"><div class="fl-ql-bar-bg"></div><div class="fl-ql-row"><button class="ios-btn fl-ql-done">完成</button><div class="fl-ql-title"><b></b><small></small></div>' +
      '<button class="ios-btn fl-ql-more">' + NS.sf('ellipsis-circle', { size: 24 }) + '</button></div></div>' +
      '<div class="fl-ql-tb"><div class="fl-ql-bar-bg"></div><div class="fl-ql-tb-in">' +
      [['share', 'share'], ['tag', 'tag'], ['info', 'info-circle-2'], ['del', 'trash']].map(a => '<button class="ios-btn" data-a="' + a[0] + '">' + NS.sf(a[1], { size: 24, weight: 1.7 }) + '</button>').join('') + '</div></div></div>');
    const body = U.q('.fl-ql-body', ov);
    view.appendChild(ov);
    const H = () => api.screen.h;
    const setY = y => { ov.style.transform = y ? 'translate3d(0,' + y + 'px,0)' : ''; };
    function render() {
      cur = list[idx];
      zoom = { s: 1, x: 0, y: 0 };
      const fs = c.fs, k = kindOf(cur);
      U.q('.fl-ql-title b', ov).textContent = cur.name;
      U.q('.fl-ql-title small', ov).textContent = list.length > 1 ? (idx + 1) + ' / ' + list.length : fmtSize(cur.size);
      ov.className = 'fl-ql fl-ql-' + k + (ov.classList.contains('fl-ql-chrome-off') ? ' fl-ql-chrome-off' : '') + ' on';
      let h = '';
      if (k === 'image') h = '<div class="fl-ql-imgwrap"><img class="fl-ql-img" src="' + F.fileURL(fs, cur) + '" alt="" draggable="false"></div>';
      else if (k === 'text') h = '<div class="fl-ql-sc ios-scroll"><pre class="fl-ql-text">' + U.esc(F.readText(fs, cur.path)) + '</pre></div>';
      else if (k === 'md') h = '<div class="fl-ql-sc ios-scroll"><div class="fl-ql-doc fl-md">' + F.md2html(F.readText(fs, cur.path)) + '</div></div>';
      else if (k === 'pdf' || k === 'pages') h = '<div class="fl-ql-sc ios-scroll fl-ql-gray"><div class="fl-ql-pg">' + F.pageInner(fs, cur, k) + '</div><div class="fl-ql-pgno">1 / 1</div></div>';
      else if (k === 'numbers') { const d = F.readJSON(fs, cur.path) || {}; h = '<div class="fl-ql-sc ios-scroll fl-ql-gray"><div class="fl-ql-sheet"><div class="fl-ql-sheet-t">' + U.esc(d.title || '') + '</div>' + F.sheetHTML(d) + '</div><div class="fl-ql-tabs"><span class="on">工作表 1</span></div></div>'; }
      else if (k === 'key') { const d = F.readJSON(fs, cur.path) || {}; h = '<div class="fl-ql-sc ios-scroll fl-ql-gray"><div class="fl-ql-slides">' + (d.slides || []).map((s, i) => F.slideHTML(d, s, i)).join('') + '</div></div>'; }
      else {
        const lines = k === 'zip' ? F.readText(fs, cur.path).split('\n').slice(1).filter(Boolean) : [];
        h = '<div class="fl-ql-sc ios-scroll fl-ql-gray"><div class="fl-ql-gen">' + thumbHTML(fs, cur, 'g') + '<b>' + U.esc(cur.name) + '</b><span>' + F.KIND_NAME[k] + ' - ' + fmtSize(cur.size) + '</span>' +
          (lines.length ? '<div class="fl-ql-zip">' + lines.map(l => '<div>' + NS.sf(/\/$/.test(l) ? 'folder' : 'doc', { size: 16 }) + U.esc(l) + '</div>').join('') + '</div>' : '<p>无法预览此类型的文件。</p>') + '</div></div>';
      }
      body.innerHTML = h;
      api.setStatusBar(k === 'image' && ov.classList.contains('fl-ql-chrome-off') ? 'light' : 'auto');
    }
    function applyZoom() { const img = U.q('.fl-ql-img', body); if (img) img.style.transform = 'translate(' + zoom.x + 'px,' + zoom.y + 'px) scale(' + zoom.s + ')'; }
    function close() {
      NS.spring({ from: parseFloat((ov.style.transform.match(/,([-\d.]+)px/) || [0, 0])[1]) || 0, to: H(), response: 0.42, damping: 1, onUpdate: setY }).promise.then(() => { ov.remove(); api.setStatusBar('auto'); });
    }
    render();
    setY(H());
    NS.spring({ from: H(), to: 0, response: 0.48, damping: 1, onUpdate: setY });
    U.q('.fl-ql-done', ov).addEventListener('click', close);
    U.q('.fl-ql-more', ov).addEventListener('click', e => api.sheet({ menu: true, anchor: e.currentTarget, items: [
      { text: '重新命名', icon: 'pencil', onTap: () => { close(); c.rename(cur); } },
      { text: '复制', icon: 'square-on-square', onTap: () => { c.duplicate(cur); api.toast('已复制'); } },
      { text: '移动', icon: 'folder', onTap: () => { close(); c.movePicker([cur]); } }
    ] }));
    U.on(U.q('.fl-ql-tb', ov), 'click', 'button', (e, b) => {
      const a = b.getAttribute('data-a');
      if (a === 'share') api.sheet({ title: cur.name, items: [{ text: '拷贝', onTap: () => ((st) => { let d = ''; try { d = c.fs.read(st.path); } catch (e) {} const txt = /^text\/|json|markdown/.test(st.mime || '') && !/^data:/.test(d) ? d : st.path; if (!navigator.clipboard) { c.api.toast('无法访问剪贴板'); return; } navigator.clipboard.writeText(txt).then(() => c.api.toast(txt === d ? '已拷贝内容' : '已拷贝文件路径'), () => c.api.toast('无法访问剪贴板')); })(cur) }, { text: '存储到"文件"', onTap: () => { c.duplicate(cur); api.toast('已存储副本'); } }] });
      if (a === 'tag') c.tagPicker(cur, b);
      if (a === 'info') c.info(cur);
      if (a === 'del') api.sheet({ items: [{ text: '删除"' + cur.name + '"', style: 'destructive', onTap: () => { c.remove(cur); list.splice(idx, 1); if (!list.length) close(); else { idx = Math.min(idx, list.length - 1); render(); } } }] });
    });
    /* 图片：点按切换界面、双击放大 */
    let lastTap = 0;
    body.addEventListener('click', e => {
      if (kindOf(cur) !== 'image') return;
      const now = Date.now();
      if (now - lastTap < 300) {
        lastTap = 0;
        const r = body.getBoundingClientRect(), sc = r.width / body.offsetWidth, px = (e.clientX - r.left) / sc - body.offsetWidth / 2, py = (e.clientY - r.top) / sc - body.offsetHeight / 2;
        const to = zoom.s > 1 ? { s: 1, x: 0, y: 0 } : { s: 2.5, x: -px * 1.5, y: -py * 1.5 }, from = Object.assign({}, zoom);
        NS.spring({ from: 0, to: 1, response: 0.38, damping: 1, onUpdate: t => { zoom.s = from.s + (to.s - from.s) * t; zoom.x = from.x + (to.x - from.x) * t; zoom.y = from.y + (to.y - from.y) * t; applyZoom(); } });
        return;
      }
      lastTap = now;
      setTimeout(() => { if (lastTap === now) { ov.classList.toggle('fl-ql-chrome-off'); api.setStatusBar(ov.classList.contains('fl-ql-chrome-off') ? 'light' : 'auto'); } }, 300);
    });
    api.listen(body, 'wheel', e => { if (kindOf(cur) !== 'image' || !e.ctrlKey) return; e.preventDefault(); zoom.s = U.clamp(zoom.s * (e.deltaY < 0 ? 1.1 : 0.9), 1, 5); if (zoom.s === 1) { zoom.x = 0; zoom.y = 0; } applyZoom(); }, { passive: false });
    /* 拖动：放大时平移；否则横滑切换、下拉关闭 */
    let mode = null, z0 = null;
    api.pan(body, {
      axis: 'any',
      filter: e => !e.target.closest('.fl-ql-sc') || kindOf(cur) === 'image',
      start(p) { z0 = Object.assign({}, zoom); mode = zoom.s > 1 ? 'pan' : Math.abs(p.dx) > Math.abs(p.dy) ? (list.length > 1 ? 'swipe' : null) : (p.dy > 0 ? 'down' : null); if (!mode) return false; },
      move(p) {
        if (mode === 'pan') { zoom.x = z0.x + p.dx; zoom.y = z0.y + p.dy; applyZoom(); }
        else if (mode === 'swipe') body.style.transform = 'translate3d(' + p.dx + 'px,0,0)';
        else setY(Math.max(0, p.dy));
      },
      end(p) {
        if (mode === 'pan') return;
        if (mode === 'down') { if (p.dy > 120 || p.vy > 700) close(); else NS.spring({ from: Math.max(0, p.dy), to: 0, response: 0.4, damping: 1, onUpdate: setY }); return; }
        const W = api.screen.w, dir = p.dx < -W * 0.25 || p.vx < -500 ? 1 : p.dx > W * 0.25 || p.vx > 500 ? -1 : 0, ni = idx + dir;
        if (!dir || ni < 0 || ni >= list.length) { NS.spring({ from: p.dx, to: 0, response: 0.35, damping: 1, onUpdate: x => { body.style.transform = x ? 'translate3d(' + x + 'px,0,0)' : ''; } }); return; }
        NS.spring({ from: p.dx, to: -dir * W, response: 0.3, damping: 1, onUpdate: x => { body.style.transform = 'translate3d(' + x + 'px,0,0)'; } }).promise.then(() => {
          idx = ni; render();
          NS.spring({ from: dir * W * 0.4, to: 0, response: 0.35, damping: 1, onUpdate: x => { body.style.transform = x ? 'translate3d(' + x + 'px,0,0)' : ''; } });
        });
      }
    });
    api.pan(U.q('.fl-ql-bar', ov), { axis: 'y', dir: 'down', move: p => setY(Math.max(0, p.dy)), end: p => { if (p.dy > 120 || p.vy > 700) close(); else NS.spring({ from: Math.max(0, p.dy), to: 0, response: 0.4, damping: 1, onUpdate: setY }); } });
    return { close };
  }

  /* ---------- 应用 ---------- */
  NS.defineApp({
    id: 'files', name: '文件', icon: 'files', category: 'productivity', bg: 'var(--ios-bg)',
    shortcuts: [{ title: '最近项目', icon: 'clock', action: 'recents' }, { title: '浏览', icon: 'folder', action: 'browse' }, { title: '搜索', icon: 'magnifyingglass', action: 'search' }],
    render(view, api) {
      view.classList.add('fl-app');
      const c = makeCtl(api, view);
      c.tabs = api.ui.tabs(view, [
        { id: 'recents', title: '最近项目', icon: 'clock-fill', render: el => api.ui.nav(el, folderSpec(c, null, '最近项目', { kind: 'recents' })) },
        { id: 'shared', title: '共享', icon: 'folder-badge-person', render: el => api.ui.nav(el, folderSpec(c, null, '共享', { kind: 'shared' })) },
        { id: 'browse', title: '浏览', icon: 'folder-fill', render: el => api.ui.nav(el, browseSpec(c)) }
      ], { selected: 'browse' });
      const refresh = U.debounce(() => c.repaintAll(), 60);
      let off = null;
      const ready = fs => {
        if (!fs) return;
        c.fs = fs;
        try { NS.fixSeedDates && NS.fixSeedDates(fs); } catch (e) {}
        off = fs.on('change', ev => { const p = ((ev && ev.path) || '') + '|' + ((ev && ev.path2) || ''); if (/\/var\/mobile\/(iCloud|Documents|Library\/Files)/.test(p) || ev.op === 'reset') refresh(); });
        c.repaintAll();
      };
      if (api.fs) ready(api.fs); else api.sys.fsReady.then(ready);
      return {
        onShow(params) {
          if (params && params.path && c.fs && c.fs.exists(params.path)) { c.tabs.select('browse'); const st = c.fs.stat(params.path); c.openItem(st, [st]); }
        },
        onAction(a) {
          c.tabs.select(a === 'recents' ? 'recents' : 'browse');
          if (a === 'search') { const n = c.nav(); const pg = n && n.top; if (pg && pg.searchBar) setTimeout(() => pg.searchBar.input.focus(), 300); }
        },
        onTerminate() { off && off(); }
      };
    }
  });
})();
