/* ===========================================================
   OSSim 共享办公引擎 · 加载器 + 文件格式 + 应用骨架（OSSim.office）
   外壳在 scripts 里加载 '/shared/office/icons.js'、'/shared/office/office.js'（都很小），
   其余文件在第一次 mount 时懒加载。

   文件格式（.docx / .xlsx / .pptx 只是扩展名；内容是本项目自定义的 JSON，不是真正的 OOXML）：
     { "$header": "OSSim Office 文档 · JSON · 不是 OOXML", "format": "ossim-office", "version": 1,
       "kind": "doc" | "sheet" | "slides", "meta": { "created", "modified", "app" }, "data": { ... } }
     doc    data = { html, page: { size:'A4', orient:'portrait'|'landscape', margin:[上,右,下,左](mm) } }
     sheet  data = { active, sheets: [{ name, cells: { A1: { v:'=SUM(A2:A5)', s:{ b,i,u,fmt,dec,al,bg,fg,bd } } }, colW:{}, rowH:{}, freeze, filter, charts:[] }] }
     slides data = { theme, ratio:'16:9', slides: [{ layout, trans, notes, items: [{ t:'text'|'image', x,y,w,h, html|src, role }] }] }

   OSSim.office.mount(container, {
     kind: 'doc'|'sheet'|'slides', skin: 'office2003'|'office2010'|'office2016'|'office365'|'iwork'|'libre'|'gdocs',
     mobile, dark, appName ('Word'…), fs (VFS 实例), path (null = 新文档), dir (默认保存目录),
     onTitle(text), onClose(), onSaved(path), onOpenPath(path)  // 可选：外壳想自己开新窗口打开别的文件
   }) → Promise<app>   app = { el, save(), saveAs(), close(), isDirty(), destroy(), run(cmdId) }
   =========================================================== */
(function () {
  'use strict';
  const O = OSSim.office = OSSim.office || {};
  const U = OSSim.u;

  O.HEADER = 'OSSim Office 文档 · JSON · 不是 OOXML';
  O.EXT = { doc: 'docx', sheet: 'xlsx', slides: 'pptx' };
  const EXT_KIND = { docx: 'doc', doc: 'doc', odt: 'doc', pages: 'doc', rtf: 'doc', xlsx: 'sheet', xls: 'sheet', ods: 'sheet', numbers: 'sheet', csv: 'sheet', pptx: 'slides', ppt: 'slides', odp: 'slides', key: 'slides' };
  O.kindOfExt = ext => EXT_KIND[String(ext || '').toLowerCase().replace(/^\./, '')] || null;
  O.kindOfPath = p => O.kindOfExt((/\.([^.\/\\]+)$/.exec(p || '') || [])[1]);
  O.kinds = O.kinds || {};      // 各引擎注册：O.kinds.doc = { blank(), create(app) }
  O.NAMES = { doc: '文档', sheet: '工作簿', slides: '演示文稿' };

  /* ---------- 文件格式 ---------- */
  const BLANK = { doc: () => ({ html: '<p><br></p>', page: { size: 'A4', orient: 'portrait', margin: [25.4, 31.8, 25.4, 31.8] } }),
    sheet: () => ({ active: 0, sheets: [{ name: 'Sheet1', cells: {}, colW: {}, rowH: {}, freeze: { rows: 0, cols: 0 }, filter: null, charts: [] }] }),
    slides: () => ({ theme: 'office', ratio: '16:9', slides: [{ layout: 'title', trans: 'none', notes: '' }] }) };
  O.blank = function (kind) { return O.kinds[kind] ? O.kinds[kind].blank() : (BLANK[kind] ? BLANK[kind]() : {}); };
  O.serialize = function (kind, data, appName) {
    const now = new Date().toISOString();
    return JSON.stringify({ $header: O.HEADER, format: 'ossim-office', version: 1, kind, meta: { modified: now, app: appName || '' }, data }, null, 1);
  };
  O.parse = function (text, kindHint) {
    const s = String(text == null ? '' : text);
    if (/^\s*\{/.test(s)) {
      try { const j = JSON.parse(s); if (j && j.format === 'ossim-office' && j.data) return { kind: j.kind, data: j.data, meta: j.meta || {}, native: true }; } catch (e) { /* 当普通文本处理 */ }
    }
    const kind = kindHint || 'doc';
    if (!s.trim()) return { kind, data: O.blank(kind), meta: {} };
    if (kind === 'sheet') return { kind, data: O.fromCSV(s), meta: {} };
    if (kind === 'slides') { const d = O.blank('slides'); return { kind, data: d, meta: {} }; }
    const html = /<\/?(p|div|h\d|table|ul|ol|br)\b/i.test(s) && /^\s*</.test(s) ? s
      : s.split(/\r?\n/).map(l => '<p>' + (U.esc(l) || '<br>') + '</p>').join('');
    return { kind: 'doc', data: Object.assign(O.blank('doc'), { html }), meta: {} };
  };
  O.newContent = (kind, appName) => O.serialize(kind, O.blank(kind), appName);
  /* CSV → 表格数据（简单 RFC4180） */
  O.fromCSV = function (text) {
    const rows = []; let row = [], cur = '', q = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (q) { if (c === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; }
      else if (c === '"') q = true;
      else if (c === ',') { row.push(cur); cur = ''; }
      else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cur); rows.push(row); row = []; cur = ''; }
      else cur += c;
    }
    if (cur || row.length) { row.push(cur); rows.push(row); }
    const d = O.blank('sheet'); const cells = d.sheets[0].cells = {};
    rows.forEach((r, y) => r.forEach((v, x) => { if (v !== '') cells[O.colName(x) + (y + 1)] = { v }; }));
    return d;
  };
  O.colName = function (i) { let s = ''; i++; while (i > 0) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; };
  O.colIndex = function (s) { let n = 0; for (const ch of s.toUpperCase()) n = n * 26 + (ch.charCodeAt(0) - 64); return n - 1; };

  /* ---------- 懒加载 ---------- */
  const COMMON = ['common.js', 'glyphs.js', 'chrome.js', 'chrome2.js', 'dialogs.js'];
  const FILES = { doc: ['doc.js', 'doc2.js', 'doc3.js'], sheet: ['calc.js', 'chart.js', 'sheet.js', 'sheet2.js', 'sheet3.js', 'sheet4.js'], slides: ['chart.js', 'slides.js', 'slides2.js', 'slides3.js'] };
  const CSS = ['office.css', 'office2.css', 'office3.css', 'skins.css', 'skins2.css'];
  const loading = {};
  O.ready = function (kind) {
    kind = kind || 'doc';
    if (loading[kind]) return loading[kind];
    const base = p => OSSim.url('shared/office/' + p);
    const p = Promise.all(CSS.map(c => U.loadCSS(base(c)).catch(() => {}))
      .concat(COMMON.concat(FILES[kind] || []).map(f => U.loadScript(base(f)))));
    loading[kind] = p;
    p.catch(() => { delete loading[kind]; });
    return p;
  };

  /* ---------- 应用骨架 ---------- */
  O.mount = async function (container, opts) {
    opts = Object.assign({ kind: 'doc', skin: 'office2016', appName: '' }, opts);
    await O.ready(opts.kind);
    const kind = opts.kind;
    const root = U.h('<div class="ossim-office ofx-skin-' + opts.skin + ' ofx-k-' + kind + (opts.mobile ? ' ofx-mobile' : '') + (opts.dark ? ' ofx-dark' : '') + '" tabindex="-1"></div>');
    container.appendChild(root);
    const app = new OSSim.Emitter();
    Object.assign(app, { O, opts, kind, el: root, fs: opts.fs || null, path: opts.path || null, dirty: false, cmds: {}, disposers: [] });
    app.isDirty = () => app.dirty;
    app.fileName = () => app.path ? (app.fs ? app.fs.basename(app.path) : app.path) : (O.untitled(kind, opts.skin));
    app.updateTitle = () => {
      const t = app.fileName();
      opts.onTitle && opts.onTitle(t, app);
      app.emit('title', t);
    };
    app.setDirty = (v) => { v = v !== false; if (app.dirty !== v) { app.dirty = v; app.updateTitle(); } app.emit('change'); };
    app.listen = (t, type, fn, o) => { t.addEventListener(type, fn, o); app.disposers.push(() => t.removeEventListener(type, fn, o)); };
    app.timer = (fn, ms) => { const id = setTimeout(fn, ms); app.disposers.push(() => clearTimeout(id)); return id; };

    /* 读文件 */
    let parsed;
    try { parsed = app.path && app.fs && app.fs.isFile(app.path) ? O.parse(app.fs.read(app.path), kind) : { kind, data: O.blank(kind) }; }
    catch (e) { parsed = { kind, data: O.blank(kind) }; }
    if (parsed.kind !== kind) parsed = { kind, data: O.blank(kind) };
    app.data = parsed.data;
    // 打开的是纯文本格式（.csv/.txt/.html）：第一次"保存"走另存为，不能把 JSON 写回原文件把它毁掉
    app.native = !app.path || !!parsed.native;
    if (O.dialogs) O.dialogs.attach(app);
    app.editor = O.kinds[kind].create(app);      // 编辑区（各引擎）：{ el, commands, ui, getData, setData, focus, refresh, destroy, status }
    Object.assign(app.cmds, O.fileCommands(app), app.editor.commands);
    O.chrome.build(app);                          // 工具栏/功能区/菜单（按皮肤）
    app.updateTitle();
    app.refresh = () => { O.chrome.refresh(app); };
    app.run = (id, arg) => { const c = app.cmds[id]; if (c && !(c.state && (c.state() || {}).disabled)) { c.run(arg); app.refresh(); } };
    app.listen(root, 'keydown', e => O.chrome.key(app, e));
    app.on('change', U.throttle ? U.throttle(() => app.refresh(), 120) : () => app.refresh());
    app.destroy = () => {
      app.disposers.forEach(f => { try { f(); } catch (e) { /* 忽略 */ } });
      app.editor.destroy && app.editor.destroy();
      root.remove();
    };
    app.focus = () => app.editor.focus && app.editor.focus();
    setTimeout(() => { app.refresh(); app.focus(); }, 0);
    return app;
  };

  O.untitled = function (kind, skin) {
    if (skin === 'iwork') return { doc: '未命名', sheet: '未命名', slides: '未命名' }[kind];
    if (skin === 'libre') return { doc: '无标题 1', sheet: '无标题 1', slides: '无标题 1' }[kind];
    if (skin === 'gdocs') return { doc: '无标题文档', sheet: '无标题电子表格', slides: '无标题演示文稿' }[kind];
    return { doc: '文档1', sheet: '工作簿1', slides: '演示文稿1' }[kind];
  };

  /* ---------- 通用文件命令 ---------- */
  O.fileCommands = function (app) {
    const kind = app.kind, ext = O.EXT[kind];
    const D = () => app.dlg;
    function writeTo(path) {
      const text = O.serialize(kind, app.editor.getData(), app.opts.appName);
      app.fs.write(path, text, { mime: 'application/x-ossim-office' });
      app.path = path; app.native = true; app.dirty = false; app.updateTitle(); app.emit('saved', path);
      app.opts.onSaved && app.opts.onSaved(path, app);
    }
    async function saveAs() {
      if (!app.fs) { D().alert('没有可用的文件系统。'); return false; }
      const nm = !app.path ? app.fileName() + '.' + ext : app.native ? app.fs.basename(app.path) : app.fs.basename(app.path).replace(/\.[^.]+$/, '') + '.' + ext;
      const p = await D().saveFile({ title: '另存为', ext, name: nm, dir: app.path ? app.fs.dirname(app.path) : app.opts.dir });
      if (!p) return false;
      try { writeTo(p); D().toast('已保存到 ' + p); return true; } catch (e) { D().alert('无法保存：' + (e.message || e)); return false; }
    }
    async function save() {
      if (!app.path || !app.fs || !app.native) return saveAs();
      try { writeTo(app.path); D().toast('已保存'); return true; } catch (e) { D().alert('无法保存：' + (e.message || e)); return false; }
    }
    async function confirmDiscard() {
      if (!app.dirty) return true;
      const r = await D().ask('是否保存对"' + app.fileName() + '"的更改？', ['保存', '不保存', '取消']);
      if (r === 0) return save();
      return r === 1;
    }
    async function exportAs(ext2, mime, content) {
      const base = app.fileName().replace(/\.[^.]+$/, '');
      const p = await D().saveFile({ title: '导出', ext: ext2, name: base + '.' + ext2, dir: app.path ? app.fs.dirname(app.path) : app.opts.dir });
      if (!p) return;
      try { app.fs.write(p, content(), { mime }); D().toast('已导出 ' + p); } catch (e) { D().alert('导出失败：' + (e.message || e)); }
    }
    app.save = save; app.saveAs = saveAs; app.confirmDiscard = confirmDiscard; app.exportAs = exportAs;
    app.close = async () => { if (await confirmDiscard()) { app.opts.onClose && app.opts.onClose(app); return true; } return false; };
    const exts = { doc: ['docx', 'doc', 'odt', 'pages', 'txt', 'html', 'htm', 'rtf'], sheet: ['xlsx', 'xls', 'csv', 'ods', 'numbers'], slides: ['pptx', 'ppt', 'odp', 'key'] }[kind];
    return {
      new: { label: '新建', icon: 'new', key: 'Ctrl+N', run: async () => {
        if (!(await confirmDiscard())) return;
        app.path = null; app.editor.setData(O.blank(kind)); app.dirty = false; app.updateTitle();
      } },
      open: { label: '打开…', icon: 'open', key: 'Ctrl+O', run: async () => {
        if (!app.fs) return;
        const p = await D().openFile({ title: '打开', exts, dir: app.path ? app.fs.dirname(app.path) : app.opts.dir });
        if (!p) return;
        if (app.opts.onOpenPath && app.dirty) { app.opts.onOpenPath(p); return; }
        if (!(await confirmDiscard())) return;
        try {
          const ex = (/\.([^.]+)$/.exec(p) || [])[1] || '';
          let par = O.parse(app.fs.read(p), kind);
          if (par.kind !== kind) { D().alert('这个文件不是' + O.NAMES[kind] + '。'); return; }
          app.editor.setData(par.data);
          app.path = /^(txt|html?|csv|rtf)$/i.test(ex) ? null : p; app.native = !app.path || !!par.native; app.dirty = false; app.updateTitle();
        } catch (e) { D().alert('无法打开：' + (e.message || e)); }
      } },
      save: { label: '保存', icon: 'save', key: 'Ctrl+S', run: save },
      saveAs: { label: '另存为…', icon: 'saveas', key: 'F12', run: saveAs },
      print: { label: '打印预览', icon: 'print', key: 'Ctrl+P', run: () => app.editor.printPreview ? app.editor.printPreview() : null },
      close: { label: '关闭', icon: 'close', run: () => app.close() },
      about: { label: '关于', icon: 'info', run: () => D().alert((app.opts.appName || '办公') + '\n界面复刻学习作品，与原厂无关。\n文件是 OSSim 自定义的 JSON 格式（扩展名沿用 .' + ext + '）。') }
    };
  };
})();
