/* ===========================================================
   ChromeOS（Material You 风格，简体中文，设备名 Chromebook）—— 系统注册
   界面复刻学习作品，与 Google 无关；不含任何 Google 原版图片、图标、标志、字体、声音。
   =========================================================== */
(function () {
  'use strict';
  OSSim.ns = OSSim.ns || {};
  OSSim.ns.chromeos = OSSim.ns.chromeos || {};
  OSSim.defineShell({
    id: 'chromeos',
    styles: ['css/base.css', 'css/shell.css', 'css/bubbles.css', 'css/screens.css', 'css/apps.css', 'css/apps2.css', 'css/settings.css', 'css/browser.css', 'css/media.css', 'css/term.css', 'css/store.css', 'css/vm.css', 'css/apps3.css'],
    scripts: [
      'symbols.js', 'theme.js', 'art.js', 'ui.js', 'seed.js', 'deskfill.js', '/shared/apps/catalog.js',
      'apps/registry.js', 'apps/calc.js', 'apps/editor.js', 'apps/clock.js', 'apps/files.js', 'apps/settings.js', 'apps/settings2.js', 'apps/personalize.js', 'apps/browser.js', 'apps/browser2.js', 'apps/camera.js', 'apps/gallery.js', 'apps/terminal.js', 'apps/store.js', 'apps/explore.js', 'apps/vm.js', '/shared/office/icons.js', '/shared/office/office.js', '/shared/imaging/imaging.js', 'apps/office.js',
      'windows.js', 'overview.js', 'shelf.js', 'launcher.js', 'quick.js', 'calendar.js', 'capture.js', 'screens.js', 'behave.js', 'shell.js'
    ],
    ready() { return OSSim.ns.chromeos.theme.loadLib().catch(e => console.warn('[chromeos] 动态取色库加载失败，使用默认配色', e)); },
    mount(root, ctx) { return OSSim.ns.chromeos.mount(root, ctx); },
    unmount(ctx) { const u = ctx._crUnmount; if (u) u(); }
  });
})();
