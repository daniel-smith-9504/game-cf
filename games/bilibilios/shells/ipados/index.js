/* ===========================================================
   iPadOS 18（iPad Air，简体中文）—— 界面复刻学习作品，与 Apple 无关
   结构：
     lib/    通用库（弹簧动画、手势、SF 风格图标、美术包适配、UIKit 组件 iPad 版、种子数据）
     shell/  系统外壳：状态栏、锁屏/通知中心、主屏幕（今天视图/App 资源库/编辑）、程序坞、场景与多任务、控制中心、聚焦搜索……
     apps/   每个应用一个文件：NS.defineApp({ id, name, icon, render(view, api) })（+ 同名 .css）
   跨文件共享统一挂在 OSSim.ns.ipados（NS）上；运行状态全部在 mount() 闭包里
   =========================================================== */
(function () {
  'use strict';
  const APPS = ['settings', 'files', 'notes', 'safari', 'photos', 'calculator', 'clock', 'calendar', 'reminders', 'weather', 'music', 'messages', 'mail', 'maps', 'camera', 'freeform', 'appstore', 'emulator', 'iwork'];
  const APP_JS = ['musicengine', 'mapsworld'].concat(APPS);
  const SHELL = ['system', 'statusbar', 'home', 'homeedit', 'library', 'widgets', 'dock', 'scenes', 'multitask', 'switcher', 'lockscreen', 'power', 'cc', 'spotlight', 'services', 'mount'];
  OSSim.defineShell({
    id: 'ipados',
    styles: ['css/base.css', 'css/ui.css', 'css/shell.css', 'css/home.css', 'css/scenes.css', 'css/overlays.css', 'css/widgets.css', 'css/cc.css']
      .concat(APPS.map(a => 'apps/' + a + '.css')),
    scripts: ['/shared/art/apple/icons.js', '/shared/art/apple/glyphs.js', '/shared/art/apple/wallpapers.js', '/shared/apps/catalog.js', '/shared/web/safehtml.js', '/shared/office/icons.js', '/shared/office/office.js',
      'lib/core.js', 'lib/sf.js', 'lib/art.js', 'lib/ui-controls.js', 'lib/ui.js', 'lib/seed.js']
      .concat(APP_JS.map(a => 'apps/' + a + '.js'))
      .concat(SHELL.map(s => 'shell/' + s + '.js')),
    mount(root, ctx) { return OSSim.ns.ipados.mount(root, ctx); }
  });
})();
