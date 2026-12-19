/* ===========================================================
   Windows 7 旗舰版（Aero）· 系统注册
   应用定义：NS.defineApp({ id, name, icon, w, h, menu, exe, keywords, single, glass, ui, jump(sys), render(body, api) })
     menu   在「所有程序」里的位置（'' 顶层，'附件'、'附件/系统工具'、'游戏'、'维护'）
     glass  窗口内容区透明（应用自己画玻璃扩展区和 .w7-cl 白色客户区）
     ui     body 加 .w7ui，使用 7.css 的标准控件样式
   =========================================================== */
(function () {
  'use strict';
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.win7 = OSSim.ns.win7 || {};
  NS.apps = NS.apps || {};
  NS.defineApp = function (def) { NS.apps[def.id] = def; return def; };

  const APPS = ['explorer', 'notepad', 'calc', 'mines', 'terminal', 'control', 'cpanel-pages', 'cpanel-pages2', 'personalize', 'system', 'taskmgr', 'ie', 'wmp', 'paint',
    'photos', 'snip', 'sticky', 'gadgets', 'run', 'help', 'solitaire', 'props', 'store', 'ie-dl', 'softdl', 'vmkit', 'vpc', 'saver', 'office', 'deskkit', 'desk'];

  OSSim.defineShell({
    id: 'win7',
    styles: ['vendor/7.win7.css', 'win7.css', 'apps.css'],
    scripts: ['art/flag.js', 'art/icons.js', 'art/icons-folders.js', 'art/icons-system.js', 'art/icons-files.js', 'art/icons-apps.js', 'art/avatars.js', 'art/wallpapers.js', 'lib/files.js', 'lib/ui.js', 'lib/dialogs.js', 'lib/seed.js', '/shared/apps/catalog.js', '/shared/office/icons.js', '/shared/office/office.js']
      .concat(APPS.map(a => 'apps/' + a + '.js'))
      .concat(['shell/boot.js', 'shell/taskbar.js', 'shell/startmenu.js', 'shell/desktop.js', 'shell/switcher.js', 'shell/main.js']),
    mount(root, ctx) { return NS.mount(root, ctx); }
  });
})();
