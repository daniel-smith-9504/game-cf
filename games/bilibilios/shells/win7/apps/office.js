/* ===========================================================
   Win7 · Microsoft Office 2010（Word / Excel / PowerPoint）
   编辑器来自共享办公引擎 OSSim.office（shared/office/，皮肤 office2010）；
   这里只负责：应用定义、窗口标题、关窗口时的"是否保存"提示、默认保存到"文档"
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.win7;

  const DEFS = [
    { id: 'winword', kind: 'doc', name: 'Microsoft Word 2010', title: 'Microsoft Word', exe: 'winword', appName: 'Microsoft Word', kw: 'word winword 文档 文字处理 docx' },
    { id: 'excel', kind: 'sheet', name: 'Microsoft Excel 2010', title: 'Microsoft Excel', exe: 'excel', appName: 'Microsoft Excel', kw: 'excel 表格 工作簿 电子表格 xlsx' },
    { id: 'powerpnt', kind: 'slides', name: 'Microsoft PowerPoint 2010', title: 'Microsoft PowerPoint', exe: 'powerpnt', appName: 'Microsoft PowerPoint', kw: 'powerpoint powerpnt ppt 幻灯片 演示文稿 pptx' }
  ];

  DEFS.forEach(d => {
    NS.defineApp({
      id: d.id, name: d.name, icon: 'of:' + d.kind, exe: d.exe, menu: 'Microsoft Office', keywords: d.kw,
      w: 940, h: 640, minW: 520, minH: 360,
      title: a => (a && a.path ? String(a.path).split('\\').pop() : OSSim.office.untitled(d.kind, 'office2010')) + ' - ' + d.title,
      render(body, api) {
        const { sys, win, fs } = api;
        let app = null, gone = false;
        body.style.position = 'relative';
        const host = document.createElement('div');
        host.style.cssText = 'position:absolute;left:0;top:0;right:0;bottom:0;overflow:hidden';
        body.appendChild(host);
        let path = api.args.path || null;
        if (path && !fs.isFile(path)) path = null;
        OSSim.office.mount(host, {
          kind: d.kind, skin: 'office2010', appName: d.appName, fs, path, dir: sys.F.P.docs,
          onTitle: t => win.setTitle(t + ' - ' + d.title),
          onClose: () => win.close(true),
          onSaved: p => { if (sys.addRecentFile) sys.addRecentFile(d.id, p); }
        }).then(a => {
          if (gone) { a.destroy(); return; }
          app = a;
        }).catch(e => {
          console.error(e);
          sys.ui.msgbox({ owner: win, title: d.name, icon: 'error', text: '无法启动 ' + d.title + '：组件加载失败。' }).then(() => win.close(true));
        });
        win.opts.onClose = () => {
          if (app && app.isDirty()) { app.close(); return false; }
          return true;
        };
        api.cleanup(() => { gone = true; if (app) { app.destroy(); app = null; } });
        win.on('focus', () => setTimeout(() => { if (app) app.focus(); }, 0));
      }
    });
  });
})();
