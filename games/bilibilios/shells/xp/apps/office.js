/* ===========================================================
   OSSim · Windows XP —— Microsoft Office 2003（Word / Excel / PowerPoint）
   编辑器来自共享办公引擎 OSSim.office（shared/office/，皮肤 office2003）；
   这里只负责：应用定义、窗口标题、关窗口时的"是否保存"提示、默认保存到"我的文档"
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.xp = OSSim.ns.xp || {};
  NS.apps = NS.apps || {};

  const DEFS = [
    { id: 'winword', kind: 'doc', name: 'Microsoft Office Word 2003', title: 'Microsoft Word', exe: 'winword.exe', appName: 'Microsoft Word', mem: 18 },
    { id: 'excel', kind: 'sheet', name: 'Microsoft Office Excel 2003', title: 'Microsoft Excel', exe: 'excel.exe', appName: 'Microsoft Excel', mem: 15 },
    { id: 'powerpnt', kind: 'slides', name: 'Microsoft Office PowerPoint 2003', title: 'Microsoft PowerPoint', exe: 'powerpnt.exe', appName: 'Microsoft PowerPoint', mem: 16 }
  ];

  DEFS.forEach(d => {
    NS.apps[d.id] = {
      id: d.id, name: d.name, icon: 'of:' + d.kind, exe: d.exe, mem: d.mem, w: 860, h: 620, minW: 480, minH: 340,
      title: (a, S) => (a.path ? S.fs.basename(a.path) : OSSim.office.untitled(d.kind, 'office2003')) + ' - ' + d.title,
      render(body, api) {
        const S = api.S, fs = api.fs;
        let app = null, gone = false;
        body.style.position = 'relative';
        const host = document.createElement('div');
        host.style.cssText = 'position:absolute;left:0;top:0;right:0;bottom:0;overflow:hidden';
        body.appendChild(host);
        let path = api.args.path || null;
        if (path && !fs.isFile(path)) path = null;
        if (path) S.addRecent(fs.norm(path));
        OSSim.office.mount(host, {
          kind: d.kind, skin: 'office2003', appName: d.appName, fs, path, dir: S.paths.docs,
          onTitle: t => api.setTitle(t + ' - ' + d.title),
          onClose: () => api.close(true),
          onSaved: p => S.addRecent(p)
        }).then(a => {
          if (gone) { a.destroy(); return; }
          app = a;
        }).catch(e => {
          console.error(e);
          api.msgbox({ icon: 'error', text: '无法启动 ' + d.title + '：组件加载失败。' }).then(() => api.close(true));
        });
        api.onClose(() => {
          if (app && app.isDirty()) { app.close(); return false; }
          return true;
        });
        api.cleanup(() => { gone = true; if (app) { app.destroy(); app = null; } });
        api.win.on('focus', () => setTimeout(() => { if (app) app.focus(); }, 0));
      }
    };
  });
})();
