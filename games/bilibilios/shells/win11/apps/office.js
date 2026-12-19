/* Win11 · Microsoft 365：Word / Excel / PowerPoint（共享办公引擎 OSSim.office，skin 'office365'，深色跟随"应用模式"）
   图标：OSSim.office.icon / fileIcon（style 'office365'）；文件图标以 getter 挂到 NS.FILE_ICONS（每次生成独立渐变 id）
   文件关联在 lib/files.js（TYPES），"新建"菜单项在 shell/fileops.js（NS.NEW_TYPES） */
(function () {
  'use strict';
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.win11 = OSSim.ns.win11 || {};
  const STYLE = 'office365';
  const O = () => OSSim.office;
  const nest = svg => String(svg || '').replace(/^<svg[^>]*?viewBox=/, '<svg width="48" height="48" viewBox=');
  const KINDS = {
    doc: { id: 'word', name: 'Word', py: 'W', file: 'file-doc', blank: '文档1', kw: 'word 文档 docx doc office 365 字处理' },
    sheet: { id: 'excel', name: 'Excel', py: 'E', file: 'file-xls', blank: '工作簿1', kw: 'excel 表格 工作表 xlsx xls csv office 365' },
    slides: { id: 'powerpoint', name: 'PowerPoint', py: 'P', file: 'file-ppt', blank: '演示文稿1', kw: 'powerpoint ppt pptx 演示文稿 幻灯片 office 365' }
  };
  NS.FILE_ICONS = NS.FILE_ICONS || {};
  Object.keys(KINDS).forEach(kind => {
    Object.defineProperty(NS.FILE_ICONS, KINDS[kind].file, { configurable: true, enumerable: true, get: () => ['', O() && O().fileIcon ? nest(O().fileIcon(kind, STYLE, 48)) : ''] });
  });

  Object.keys(KINDS).forEach(kind => {
    const k = KINDS[kind];
    NS.defineApp({
      id: k.id, name: k.name, icon: k.id, py: k.py, keywords: k.kw, w: 1080, h: 700, minW: 520, minH: 360, cls: 'w11-ofc', reuse: null,
      iconHtml: s => (O() && O().icon ? O().icon(kind, STYLE, s || 32).replace('<svg ', '<svg class="w11-ic" ') : ''),
      title: a => (a.path ? a.path.split('\\').pop().replace(/\.[^.]+$/, '') : k.blank) + ' - ' + k.name,
      render(body, api) {
        const { sys, fs, win } = api;
        const args = api.args || {};
        let app = null, closing = false;
        body.classList.add('w11-ofc-body');
        const dark = () => { const p = sys.prefs ? sys.prefs() : {}; return p.appMode === 'dark'; };
        OSSim.office.mount(body, {
          kind, skin: STYLE, dark: dark(), appName: k.name, fs,
          path: args.path || null, dir: args.path ? fs.dirname(fs.norm(args.path)) : NS.files.P.docs,
          onTitle: t => win.setTitle(String(t).replace(/\.(docx?|xlsx?|pptx?|csv)(\*?)$/i, '$2') + ' - ' + k.name),
          onClose: () => { closing = true; win.close(true); },
          onSaved: () => {}
        }).then(a => {
          app = a;
          if (closing || !win.el.isConnected) { a.destroy(); return; }
          a.focus && a.focus();
        }).catch(e => { body.textContent = '无法启动 ' + k.name + '：' + (e && e.message || e); });
        win.opts.onClose = () => { if (app && !closing && app.isDirty()) { app.close(); return false; } return true; };
        api.onClose(() => { closing = true; if (app) { try { app.destroy(); } catch (e) {} app = null; } });
      }
    });
  });
  /* "新建"菜单项（shell/fileops.js 拼进 NS.NEW_TYPES）；data 用 getter，每次新建时生成空白文档 */
  const mkNew = (label, kind, base, app) => ({ label, icon: KINDS[kind].file, ext: '.' + OSSim.office.EXT[kind], base, get data() { return OSSim.office.newContent(kind, app); } });
  NS.officeNewTypes = () => !OSSim.office || !OSSim.office.newContent ? [] : [
    mkNew('Microsoft Word 文档', 'doc', '新建 Microsoft Word 文档', 'Word'),
    mkNew('Microsoft PowerPoint 演示文稿', 'slides', '新建 Microsoft PowerPoint 演示文稿', 'PowerPoint'),
    mkNew('Microsoft Excel 工作表', 'sheet', '新建 Microsoft Excel 工作表', 'Excel')
  ];
})();
