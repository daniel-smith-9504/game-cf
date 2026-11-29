/* Win10 · Office 2016：Word / Excel / PowerPoint（共享办公引擎 OSSim.office，skin 'office2016'）
   图标：OSSim.office.icon / fileIcon（style 'office2016'），这里注册成 NS 图标 id（ofc-word… / file-doc / file-xls / file-ppt）
   文件关联在 lib/files.js（TYPES），"新建"菜单在 shell/fileops.js、shell/desktop.js、apps/explorer.js */
(function () {
  'use strict';
  const NS = OSSim.ns.win10;
  const O = () => OSSim.office;
  const STYLE = 'office2016';
  /* 引擎图标是独立 <svg>；NS.icon 的外层是 48×48 视框，这里嵌套进去 */
  const nest = svg => String(svg || '').replace(/^<svg[^>]*?viewBox=/, '<svg width="48" height="48" viewBox=');
  const KINDS = { doc: { id: 'word', name: 'Word', icon: 'ofc-word', file: 'file-doc' }, sheet: { id: 'excel', name: 'Excel', icon: 'ofc-excel', file: 'file-xls' }, slides: { id: 'powerpoint', name: 'PowerPoint', icon: 'ofc-powerpoint', file: 'file-ppt' } };
  Object.keys(KINDS).forEach(kind => {
    const k = KINDS[kind];
    NS.defIcon(k.icon, () => O() && O().icon ? nest(O().icon(kind, STYLE, 48)) : '');
    NS.defIcon(k.file, () => O() && O().fileIcon ? nest(O().fileIcon(kind, STYLE, 48)) : '');
  });
  const BLANK = { doc: '文档1', sheet: '工作簿1', slides: '演示文稿1' };
  const KW = { doc: 'word 文档 docx doc office 字处理', sheet: 'excel 表格 工作表 xlsx xls csv office', slides: 'powerpoint ppt pptx 演示文稿 幻灯片 office' };

  Object.keys(KINDS).forEach(kind => {
    const k = KINDS[kind];
    NS.defineApp({
      id: k.id, name: k.name, icon: k.icon, keywords: KW[kind], w: 1060, h: 680, minW: 520, minH: 360, cls: 'w10-ofc', reuse: null,
      title: a => (a.path ? NS.files.dispName(a.path) : BLANK[kind]) + ' - ' + k.name,
      render(body, api) {
        const { sys, fs, win } = api;
        let app = null, closing = false;
        body.classList.add('w10-ofc-body');
        const args = api.args || {};
        OSSim.office.mount(body, {
          kind, skin: STYLE, dark: false, appName: k.name, fs,
          path: args.path || null, dir: args.path ? fs.dirname(fs.norm(args.path)) : sys.F.P.docs,
          onTitle: t => win.setTitle(String(t).replace(/\.(docx?|xlsx?|pptx?|csv)(\*?)$/i, '$2') + ' - ' + k.name),
          onClose: () => { closing = true; win.close(true); },
          onSaved: () => {}
        }).then(a => {
          app = a;
          if (closing || !win.el.isConnected) { a.destroy(); return; }
          a.focus && a.focus();
        }).catch(e => { body.textContent = '无法启动 ' + k.name + '：' + (e && e.message || e); });
        win.opts.onClose = () => { if (app && !closing && app.isDirty()) { app.close(); return false; } return true; };
        api.cleanup(() => { closing = true; if (app) { try { app.destroy(); } catch (e) {} app = null; } });
      }
    });
  });
  /* 资源管理器/桌面"新建"菜单用：[kind, 菜单文字, 默认文件名, 扩展名] */
  NS.officeNew = [['docx', 'Microsoft Word 文档', '新建 Microsoft Word 文档'], ['pptx', 'Microsoft PowerPoint 演示文稿', '新建 Microsoft PowerPoint 演示文稿'], ['xlsx', 'Microsoft Excel 工作表', '新建 Microsoft Excel 工作表']];
  NS.officeContent = ext => OSSim.office.newContent(OSSim.office.kindOfExt(ext), { docx: 'Word', xlsx: 'Excel', pptx: 'PowerPoint' }[ext]);
})();
