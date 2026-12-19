/* ===========================================================
   Android 15（Pixel 风格 · Material You）—— 系统注册
   界面复刻学习作品，与 Google 无关；不含任何 Google 原版图片、图标、字体、声音。
   =========================================================== */
(function () {
  'use strict';
  OSSim.ns = OSSim.ns || {};
  OSSim.ns.android = OSSim.ns.android || {};
  OSSim.defineShell({
    id: 'android',
    styles: ['m3.css', 'shell.css', 'apps.css', 'apps2.css', 'apps3.css', 'apps4.css', 'apps5.css', 'apps6.css', 'office.css'],
    scripts: [
      '/shared/apps/catalog.js', 'symbols.js', 'theme.js', 'art.js', 'ui.js', 'sound.js', 'snap.js',
      'apps/data.js', 'apps/settings.js', 'apps/settings2.js', 'apps/settings3.js', 'apps/settings4.js', 'apps/phone.js', 'apps/messages.js', 'apps/contacts.js', 'apps/camera.js', 'apps/photos.js',
      'apps/clock.js', 'apps/calculator.js', 'apps/calendar.js', 'apps/files.js', 'apps/browser.js', 'apps/weather.js',
      'apps/notes.js', 'apps/recorder.js', 'apps/store.js', 'apps/vm.js', '/shared/office/icons.js', '/shared/office/office.js', '/shared/imaging/imaging.js', 'apps/office.js', 'deskfill.js',
      'launcher.js', 'shade.js', 'lock.js', 'shell.js'
    ],
    ready() { return OSSim.ns.android.theme.loadLib().catch(e => console.warn('[android] 动态取色库加载失败，使用默认配色', e)); },
    mount(root, ctx) { return OSSim.ns.android.mount(root, ctx); },
    unmount(ctx) { const u = ctx._androidUnmount; if (u) u(); }
  });
})();
