/* ===========================================================
   Windows 11 专业版 24H2（简体中文）· 系统注册
   应用定义：NS.defineApp({ id, name, icon, w, h, minW, minH, single, ctb, start, py, keywords, exe, render(body, api) })
     ctb    自定义标题栏：应用自己画顶栏（含 [data-wm-drag]），右上角的最小化/最大化/关闭由外壳叠加
     start  false = 不出现在「所有应用」；py = 名称拼音首字母（中文名排序分组用）
   全部状态在 NS.mount() 的闭包里；跨文件共享的函数挂在 OSSim.ns.win11 上
   =========================================================== */
(function () {
  'use strict';
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.win11 = OSSim.ns.win11 || {};
  NS.apps = NS.apps || {};
  NS.defineApp = function (def) { NS.apps[def.id] = def; return def; };

  const ART = ['fluent-r1', 'fluent-r2', 'fluent-f', 'glyphs', 'icons-apps', 'icons-apps2', 'icons-files', 'icons-files2', 'navicons', 'bloom', 'wallpaper'];
  const LIB = ['files', 'ui', 'dialogs'];
  const APPS = ['explorer-view', 'explorer-bind', 'explorer', 'notepad', 'calc', 'settings-pages', 'settings', 'terminal', 'taskmgr', 'paintsel', 'paint', 'photos', 'clock', 'edge', 'store', 'vmkit', 'hyperv', 'misc', 'sa', 'office', 'deskkit', 'desk'];
  const SHELL = ['seed', 'theme', 'fileops', 'main', 'session', 'desktop', 'taskbar', 'start', 'flyouts', 'flyouts2', 'keys'];
  const CSS = ['base', 'shell', 'flyouts', 'apps', 'apps2', 'apps3', 'vm'];

  OSSim.defineShell({
    id: 'win11',
    styles: CSS.map(c => 'css/' + c + '.css'),
    scripts: ['/shared/apps/catalog.js', '/shared/office/icons.js', '/shared/office/office.js', '/shared/imaging/imaging.js']
      .concat(ART.map(a => 'art/' + a + '.js'), LIB.map(a => 'lib/' + a + '.js'), APPS.map(a => 'apps/' + a + '.js'), SHELL.map(a => 'shell/' + a + '.js')),
    mount(root, ctx) { return NS.mount(root, ctx); }
  });
})();
