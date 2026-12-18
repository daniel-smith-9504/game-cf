/* ===========================================================
   OSSim · macOS 15 Sequoia（简体中文）外壳入口
   文件组织：
     css/*.css            样式（全部在 .os-macos 之下）
     lib/sym.js           自绘 SF Symbols 风格小图标（工具栏/侧边栏用）NS.sym(name, size)
     lib/ui.js            菜单、提醒弹窗、sheet、原生控件 NS.ui
     lib/seed.js          VFS 种子（用户目录、示例文稿、示例图片）NS.seed()
     lib/apps.js          应用注册表 NS.defineApp(def) / NS.apps
     shell-*.js           外壳各模块（NS.mod.<name>(S)），S = mount 闭包里的外壳状态
     apps/*.js            每个应用一个文件
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.macos = OSSim.ns.macos || {};

  /* 应用文件（顺序 = 启动台默认顺序之外的加载顺序，无依赖） */
  const APPS = ['finder', 'settings', 'terminal', 'about', 'forcequit', 'calculator', 'textedit', 'notes',
    'calendar', 'reminders', 'clock', 'weather', 'photos', 'preview', 'safari', 'music', 'activity', 'appstore',
    'contacts', 'messages', 'mail', 'maps', 'facetime',
    'podcasts', 'tv', 'books', 'voicememos', 'photobooth', 'freeform', 'stocks', 'home', 'findmy', 'shortcuts', 'translate', 'passwords', 'tips', 'diskutility', 'sysinfo', 'vm', 'mirroring', 'iwork'];
  NS.APP_FILES = APPS;
  const EXTRA = ['apps/finder-views.js', 'apps/settings-panes1.js', 'apps/settings-panes2.js'];   // 应用的附加脚本（在应用主文件之前加载）

  OSSim.defineShell({
    id: 'macos',
    styles: ['css/base.css', 'css/controls.css', 'css/menu.css', 'css/shell.css', 'css/dock.css', 'css/window.css',
      'css/overlays.css', 'css/spotlight.css', 'css/login.css'].concat(APPS.map(a => 'apps/' + a + '.css')),
    scripts: ['/shared/art/apple/icons.js', '/shared/art/apple/glyphs.js', '/shared/art/apple/wallpapers.js', '/shared/apps/catalog.js', '/shared/web/safehtml.js', '/shared/office/icons.js', '/shared/office/office.js', '/shared/imaging/imaging.js',
      'lib/sym.js', 'lib/ui.js', 'lib/seed.js', 'lib/apps.js', 'lib/deskfill.js',
      'shell-core.js', 'shell-windows.js', 'shell-winfx.js', 'shell-files.js', 'shell-store.js', 'shell-menubar.js', 'shell-dock.js', 'shell-desktop.js',
      'shell-cc.js', 'shell-spotlight.js', 'shell-switcher.js', 'shell-login.js', 'shell-term.js'
    ].concat(EXTRA, APPS.map(a => 'apps/' + a + '.js')),
    mount(root, ctx) { return NS.mountShell(root, ctx); },
    unmount(ctx) { if (ctx._mx && ctx._mx.dispose) ctx._mx.dispose(); }
  });
})();
