/* OSSim · Ubuntu 24.04 LTS（GNOME 46 + Yaru，简体中文）
   界面复刻学习作品，与 Canonical Ltd. 无关 */
OSSim.defineShell({
  id: 'ubuntu',
  styles: ['css/shell.css', 'css/widgets.css', 'css/apps.css', 'css/apps-docs.css', 'css/apps-more.css', 'css/apps-web.css', 'css/apps-store.css', 'css/apps-tools.css', 'css/apps-misc.css', 'css/apps-media.css'],
  scripts: [
    '/shared/apps/catalog.js', 'js/art.js', 'js/ui.js', 'js/seed.js', 'js/apps.js', 'js/chooser.js', 'js/audio.js', 'js/capture.js', 'js/screenshot.js', 'js/effects.js',
    'apps/files.js', 'apps/terminal.js', 'apps/editor.js', 'apps/settings.js', 'apps/settings-pages1.js', 'apps/settings-pages2.js', 'apps/calculator.js',
    'apps/firefox.js', 'apps/appcenter.js', 'apps/sysmon.js', 'apps/imageviewer.js', 'apps/mines.js',
    'apps/clocks.js', 'apps/help.js', 'apps/boxes.js', 'apps/calendar.js', 'apps/rhythmbox.js', 'apps/videos.js', '/shared/office/icons.js', '/shared/office/office.js', '/shared/imaging/imaging.js', 'apps/office.js', 'js/deskfill.js',
    'js/screens.js', 'js/overview.js', 'js/panel.js', 'js/shell.js'
  ],
  mount(root, ctx) { return OSSim.ns.ubuntu.mount(root, ctx); },
  unmount(ctx) { const NS = OSSim.ns.ubuntu; NS.unmount && NS.unmount(ctx); }
});
