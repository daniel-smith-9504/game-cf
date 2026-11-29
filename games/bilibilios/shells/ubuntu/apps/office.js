/* OSSim · Ubuntu —— LibreOffice Writer / Calc / Impress（共享办公引擎 OSSim.office，皮肤 libre） */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  const NS = OSSim.ns.ubuntu;
  const DEFS = [
    { id: 'libreoffice-writer', kind: 'doc', name: 'LibreOffice Writer', desc: '文字处理器', keywords: ['word', 'writer', 'doc', '文档', 'libreoffice'] },
    { id: 'libreoffice-calc', kind: 'sheet', name: 'LibreOffice Calc', desc: '电子表格', keywords: ['excel', 'calc', 'sheet', '表格', 'libreoffice'] },
    { id: 'libreoffice-impress', kind: 'slides', name: 'LibreOffice Impress', desc: '演示文稿', keywords: ['powerpoint', 'impress', 'slides', '幻灯片', 'libreoffice'] }
  ];
  NS.officeKindApp = kind => (DEFS.find(d => d.kind === kind) || {}).id || null;
  const iconOf = kind => { try { return 'svg:' + OSSim.office.icon(kind, 'libre', 128); } catch (e) { return 'text-editor'; } };
  DEFS.forEach(d => {
    NS.defineApp({
      id: d.id, name: d.name, get icon() { return iconOf(d.kind); }, desc: d.desc, keywords: d.keywords,
      w: 1000, h: 680, minW: 560, minH: 380, winCls: 'ub-office-win',
      render(body, api, opts) {
        const S = api.S, fs = api.fs;
        opts = opts || {};
        let app = null, gone = false;
        body.style.position = 'relative';
        const host = document.createElement('div');
        host.style.cssText = 'position:absolute;left:0;top:0;right:0;bottom:0;overflow:hidden';
        body.appendChild(host);
        let path = opts.path || null;
        if (path && !fs.isFile(path)) path = null;
        const docs = fs.exists(NS.HOME + '/文档') ? NS.HOME + '/文档' : NS.HOME;
        OSSim.office.mount(host, {
          kind: d.kind, skin: 'libre', appName: d.name, fs, path, dir: docs,
          onTitle: t => api.setTitle(t + ' - ' + d.name),
          onClose: () => api.win.close(true),
          onSaved: p => { S.addRecent(p); }
        }).then(a => { if (gone) { a.destroy(); return; } app = a; }).catch(e => {
          console.error(e);
          api.alert({ title: '无法启动 ' + d.name, body: '组件加载失败。' }); api.win.close(true);
        });
        api.onClose(() => { if (app && app.isDirty()) { app.close(); return false; } return true; });
        api.cleanup(() => { gone = true; if (app) { app.destroy(); app = null; } });
        api.win.on('focus', () => setTimeout(() => { if (app) app.focus(); }, 0));
        api.win.reopen = o => { if (o && o.path && app && !app.isDirty()) { api.win.close(true); NS.launch(S, d.id, { path: o.path }); } };
      }
    });
  });
})();
