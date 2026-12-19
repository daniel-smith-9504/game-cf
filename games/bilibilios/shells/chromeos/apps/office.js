/* OSSim · ChromeOS —— 文档 / 表格 / 幻灯片（共享办公引擎 OSSim.office，皮肤 gdocs） */
(function () {
  'use strict';
  const NS = OSSim.ns.chromeos;
  const DEFS = [
    { id: 'gdoc', kind: 'doc', name: '文档', keywords: ['docs', 'word', 'document', 'wendang'] },
    { id: 'gsheet', kind: 'sheet', name: '表格', keywords: ['sheets', 'excel', 'spreadsheet', 'biaoge'] },
    { id: 'gslides', kind: 'slides', name: '幻灯片', keywords: ['slides', 'powerpoint', 'huandengpian'] }
  ];
  NS.officeAppOf = kind => (DEFS.find(d => d.kind === kind) || {}).id || null;
  NS.officeIconUrl = kind => { try { return OSSim.office.iconUrl(kind, 'gdocs', 96); } catch (e) { return NS.appIconUrl('editor'); } };
  DEFS.forEach(d => {
    NS.defineApp({
      id: d.id, name: d.name, kind: d.kind, w: 960, h: 660, minW: 520, minH: 380, keywords: d.keywords,
      iconUrl: () => NS.officeIconUrl(d.kind),
      render(body, api) {
        const S = api.S, fs = S.fs;
        let app = null, gone = false;
        body.style.position = 'relative';
        const host = document.createElement('div');
        host.style.cssText = 'position:absolute;left:0;top:0;right:0;bottom:0;overflow:hidden';
        body.appendChild(host);
        let path = api.opts.path || null;
        if (path && !fs.isFile(path)) path = null;
        OSSim.office.mount(host, {
          kind: d.kind, skin: 'gdocs', dark: !!S.dark, appName: d.name, fs, path, dir: S.paths.docs,
          onTitle: t => api.setTitle(t + ' - ' + d.name),
          onClose: () => api.close()
        }).then(a => { if (gone) { a.destroy(); return; } app = a; }).catch(e => { console.error(e); S.toast('无法启动 ' + d.name); api.close(); });
        api.guard(() => { if (app && app.isDirty()) { app.close(); return false; } return true; });
        api.onClose(() => { gone = true; if (app) { app.destroy(); app = null; } });
      }
    });
  });
})();
