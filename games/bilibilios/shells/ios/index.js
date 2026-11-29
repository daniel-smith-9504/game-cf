/* ===========================================================
   iOS 18（iPhone，简体中文）—— 界面复刻学习作品，与 Apple 无关
   结构：
     lib/    通用库（弹簧动画、手势、SF 风格图标、UIKit 组件、程序化图片）
     apps/   每个应用一个文件：NS.defineApp({ id, name, icon, render(view, api) })（+ 同名 .css）
     shell/  系统外壳：状态栏、灵动岛、锁屏、主屏幕、多任务、控制中心……
   跨文件共享统一挂在 OSSim.ns.ios（NS）上；运行状态全部在 mount() 闭包里
   =========================================================== */
(function () {
  'use strict';
  /* 应用脚本（apps/<名>.js）与样式（apps/<名>.css） */
  const APP_JS = ['seed', 'calculator', 'settings', 'settings2', 'settings3', 'settings4', 'clock', 'weather', 'compass', 'messages', 'phone', 'photos', 'camera', 'notes', 'files',
    'music', 'safari', 'appstore', 'wallet', 'maps', 'calendar', 'reminders', 'extras', 'vm', 'iwork'];
  const APP_CSS = APP_JS.filter(a => a !== 'seed' && !/^settings[0-9]/.test(a));
  const SHELL = ['system', 'statusbar', 'lockscreen', 'homescreen', 'apprunner', 'modals', 'services', 'alarm', 'storeapps', 'switcher', 'cc', 'power', 'widgets', 'library', 'spotlight', 'homeedit', 'effects', 'emergency', 'mount'];
  OSSim.defineShell({
    id: 'ios',
    styles: ['css/base.css', 'css/ui.css', 'css/shell.css', 'css/home.css', 'css/runtime.css', 'css/modals.css', 'css/services.css', 'css/overlays.css', 'css/widgets.css', 'css/library.css']
      .concat(APP_CSS.map(a => 'apps/' + a + '.css')),
    scripts: ['/shared/art/apple/icons.js', '/shared/art/apple/glyphs.js', '/shared/art/apple/wallpapers.js', '/shared/apps/catalog.js', '/shared/web/safehtml.js', '/shared/office/icons.js', '/shared/office/office.js',
      'lib/core.js', 'lib/sf.js', 'lib/art.js', 'lib/ui.js', 'lib/ui-controls.js']
      .concat(APP_JS.map(a => 'apps/' + a + '.js'))
      .concat(SHELL.map(s => 'shell/' + s + '.js')),
    mount(root, ctx) { return OSSim.ns.ios.mount(root, ctx); }
  });
})();
