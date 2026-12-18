/* ===========================================================
   OSSim · Windows XP Professional 简体中文版（Luna 蓝色主题）
   界面复刻学习作品，与 Microsoft 无关；全部美术为原创绘制
   =========================================================== */
(function () {
  'use strict';
  OSSim.defineShell({
    id: 'xp',
    styles: ['vendor/xp.scoped.css', 'xp.css', 'apps.css'],
    scripts: [
      '/shared/apps/catalog.js', '/shared/web/safehtml.js',
      'art/icons.js', 'art/wallpaper.js',
      'seed.js', 'ui.js',
      'apps/explorer.js', 'apps/notepad.js', 'apps/paintkit.js', 'apps/paint.js', 'apps/calc.js', 'apps/winmine.js',
      'apps/cmd.js', 'apps/iepages.js', 'apps/iexplore.js', 'apps/wmplayer.js', 'apps/control.js', 'apps/control2.js', 'apps/control3.js', 'apps/control4.js', 'apps/taskmgr.js',
      '/shared/office/icons.js', '/shared/office/office.js',
      'apps/help.js', 'apps/imgview.js', 'apps/wordpad.js', 'apps/office.js', 'apps/sol.js', 'apps/misc.js',
      'apps/storehost.js', 'apps/setup.js', 'apps/download.js', 'apps/iesoft.js', 'apps/vmkit.js', 'apps/vpc.js', 'apps/deskkit.js', 'apps/desk.js',
      'shell.js'
    ],
    mount(root, ctx) { return OSSim.ns.xp.mount(root, ctx); },
    unmount(ctx) { const NS = OSSim.ns.xp; if (NS.unmount) NS.unmount(ctx); }
  });
})();
