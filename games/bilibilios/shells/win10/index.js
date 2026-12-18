/* ===========================================================
   Windows 10 专业版 22H2（简体中文）· 系统注册
   界面复刻学习作品，与 Microsoft 无关；全部图标、壁纸为自绘 SVG / Canvas。
   应用定义：NS.defineApp({ id, name, icon, w, h, minW, minH, single, chrome, letter, keywords, tile, hidden, render(body, api) })
     chrome   'win32'（默认：图标 + 标题）| 'uwp'（无图标，标题靠左，可有返回键）| 'none'（应用自己画标题栏，需要 [data-wm-drag]）
     hidden   不出现在开始菜单应用列表（对话框类：属性、运行……）
   =========================================================== */
(function () {
  'use strict';
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.win10 = OSSim.ns.win10 || {};
  NS.apps = NS.apps || {};
  NS.defineApp = function (def) { NS.apps[def.id] = def; return def; };


  const APPS = ['terminal', 'notepad', 'calc', 'explorer', 'settings', 'settings2', 'taskmgr', 'small', 'store', 'vmkit', 'hyperv', 'edge', 'clock', 'paintsel', 'paint', 'photos', 'office', 'deskkit', 'desk'];   // apps/<id>.js，做完一个加一个
  const CSS = ['shell', 'taskbar', 'start', 'ui', 'panels', 'dialogs', 'apps', 'vm'];   // css/<name>.css

  OSSim.defineShell({
    id: 'win10',
    styles: CSS.map(c => 'css/' + c + '.css'),
    scripts: ['/shared/apps/catalog.js', '/shared/office/icons.js', '/shared/office/office.js', '/shared/imaging/imaging.js', 'art/glyphs.js', 'art/icons.js', 'art/icons-apps.js', 'art/icons-misc.js', 'art/icons-files.js', 'art/icons-doc.js', 'art/icons-small.js', 'art/walls.js', 'art/wall-hero.js', 'art/walls2.js', 'lib/files.js', 'lib/ui.js', 'lib/ui2.js', 'lib/seed.js', 'shell/theme.js', 'shell/fileops.js']
      .concat(APPS.map(a => 'apps/' + a + '.js'))
      .concat(['shell/boot.js', 'shell/taskbar.js', 'shell/start.js', 'shell/flyouts.js', 'shell/action.js', 'shell/taskview.js', 'shell/desktop.js', 'shell/keys.js', 'shell/main.js']),
    mount(root, ctx) { return NS.mount(root, ctx); }
  });
})();
