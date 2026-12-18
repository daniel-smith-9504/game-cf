/* OSSim · Ubuntu —— 应用注册表、商店应用（OSSim.storeApps）接入、文件关联
   内置应用定义（数据化，与外壳解耦）：
   NS.apps[id] = { id, name, icon, desc, keywords, w, h, minW, minH, single, hidden, render(body, api) }
   商店应用：id 前缀 'sa:'，定义由 NS.appDef() 按 OSSim.storeApps 目录动态生成，打开时用 libadwaita 窗口包住 storeApps.mount() */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.ubuntu = OSSim.ns.ubuntu || {};
  NS.apps = NS.apps || {};

  NS.defineApp = function (def) { NS.apps[def.id] = def; return def; };

  /* 应用网格初始布局（第一页）与"工具"文件夹 */
  NS.GRID = ['firefox', 'files', 'text-editor', 'settings', 'app-center', 'boxes', 'calendar', 'rhythmbox', 'videos', 'calculator', 'clocks', 'mines', 'help', 'libreoffice-writer', 'libreoffice-calc', 'libreoffice-impress', '@utilities'];
  NS.FOLDERS = { utilities: { name: '工具', apps: ['system-monitor', 'terminal', 'image-viewer'] } };
  NS.folderApps = function (S, key) { return NS.FOLDERS[key].apps.filter(id => NS.apps[id]); };
  NS.FAVORITES = ['firefox', 'files', 'rhythmbox', 'text-editor', 'app-center', 'boxes', 'help'];

  /* 桌面启动器（~/桌面/*.desktop，像从应用网格拖到桌面的快捷方式）：
     读 Name / X-OSSim-App（或 Exec 第一个词）→ { id, name, app }；不是有效启动器时返回 null */
  NS.launcherInfo = function (fs, st) {
    if (!st || st.isDir || st.ext !== 'desktop') return null;
    let txt = '';
    try { txt = String(fs.read(st.path) || ''); } catch (e) { return null; }
    if (!/^\[Desktop Entry\]/m.test(txt) || !/^Type=Application\s*$/m.test(txt)) return null;
    const get = k => { const m = new RegExp('^' + k + '=(.*)$', 'm').exec(txt); return m ? m[1].trim() : ''; };
    const exec = get('Exec').split(/\s+/)[0];
    const id = get('X-OSSim-App') || (NS.apps[exec] ? exec : '');
    const app = id && NS.appDef(id);
    if (!app) return null;
    return { id, app, name: get('Name') || app.name };
  };
  /* 在桌面放一个应用启动器（已有同名文件时不重复放） */
  NS.addDesktopLauncher = function (fs, id, file) {
    const app = NS.appDef(id); if (!app) return null;
    const dir = NS.HOME + '/桌面', p = dir + '/' + (file || app.name + '.desktop');
    if (fs.exists(p)) return p;
    if (!fs.exists(dir)) fs.mkdir(dir, { parents: true });
    fs.write(p, '[Desktop Entry]\nVersion=1.0\nType=Application\nName=' + app.name + '\nComment=' + (app.desc || '') + '\nExec=' + id + '\nIcon=' + id + '\nTerminal=false\nX-OSSim-App=' + id + '\n');
    return p;
  };

  /* ---------------- 商店应用 ---------------- */
  NS.OS_ID = 'ubuntu';
  const SA = () => OSSim.storeApps || null;
  NS.isStoreId = id => typeof id === 'string' && id.indexOf('sa:') === 0;
  NS.storeList = () => (SA() ? SA().list() : []);
  NS.storeInstalled = () => (SA() ? SA().installed(NS.OS_ID).map(id => 'sa:' + id) : []);
  const iconCache = {};
  NS.storeIcon = function (sid) {
    if (iconCache[sid]) return iconCache[sid];
    const svg = SA() ? SA().icon(sid, { size: 128, style: 'gnome' }) : '';
    return (iconCache[sid] = 'svg:' + svg);
  };
  const defCache = {};
  /* 任意应用 id → 定义（内置 / 已安装的商店应用） */
  NS.appDef = function (id) {
    if (NS.apps[id]) return NS.apps[id];
    if (!NS.isStoreId(id) || !SA()) return null;
    const sid = id.slice(3), a = SA().get(sid);
    if (!a) return null;
    if (defCache[id]) return defCache[id];
    return (defCache[id] = {
      id, sid, store: true, name: a.name, icon: NS.storeIcon(sid), desc: a.desc, keywords: [a.short, a.category, sid],
      w: (a.w || 640), h: (a.h || 520) + 47, minW: Math.max(320, a.minW || 320), minH: (a.minH || 360) + 47, resizable: a.resizable !== false, maximizable: a.resizable !== false,
      winCls: 'ub-sa-win',
      render(body, api) {
        const S = api.S;
        body.classList.add('ub-sa-body');
        api.hb.end.innerHTML = '<button class="ub-btn flat ub-hb-btn" data-a="menu" title="主菜单">' + NS.ui.ic('open-menu') + '</button>';
        const theme = () => ({ dark: !!S.set.dark, accent: (NS.ACCENTS[S.set.accent] || NS.ACCENTS.orange).c, font: getComputedStyle(S.root).getPropertyValue('--ub-font').trim(), radius: 12, platform: 'gnome' });
        let inst = null, dead = false;
        body.innerHTML = '<div class="ub-sa-loading">' + NS.ui.spinner(28) + '</div>';
        SA().mount(sid, body, {
          os: NS.OS_ID, theme: theme(), fs: S.fs,
          setTitle: t => api.setTitle(t || a.name),
          close: () => api.close(),
          notify: (t, b) => S.notify({ app: a.name, icon: NS.storeIcon(sid), appId: id, title: t, body: b || '' })
        }).then(r => {
          if (dead) { r.destroy(); return; }
          inst = r;
          const ld = body.querySelector('.ub-sa-loading'); ld && ld.remove();
        }).catch(err => {
          body.innerHTML = '<div class="ub-status-page"><img class="ub-sp-icon" src="' + NS.ui.appIconUrl(NS.storeIcon(sid)) + '"><div class="ub-sp-title">无法启动“' + OSSim.u.esc(a.name) + '”</div><div class="ub-sp-desc dim">' + OSSim.u.esc(err && err.message || '应用文件加载失败') + '</div><button class="ub-btn pill" data-a="retry" style="margin-top:14px">重试</button></div>';
          const b = body.querySelector('[data-a="retry"]');
          b && b.addEventListener('click', () => { api.close(); setTimeout(() => S.launch(id), 250); });
        });
        const off = [S.on('set:dark', () => inst && inst.setTheme(theme())), S.on('set:accent', () => inst && inst.setTheme(theme()))];
        api.hb.el.addEventListener('click', e => {
          const b = e.target.closest('[data-a="menu"]'); if (!b) return;
          api.menu([
            { label: '应用详情', action: () => S.launch('app-center', { app: id }) },
            { label: '关于 ' + a.name, action: () => api.alert({ title: a.name, body: a.desc + '\n\n版本 ' + a.version + ' · ' + a.developer + '\n来自应用中心（Snap）' }) },
            { sep: true },
            { label: '退出', accel: 'Ctrl+Q', action: () => api.close() }
          ], { anchor: b, side: 'bottom', align: 'end', gap: 4 });
        });
        api.cleanup(() => { dead = true; off.forEach(f => f()); inst && inst.destroy(); });
      }
    });
  };
  /* 所有可在网格/搜索中出现的应用 */
  NS.allApps = function () {
    return Object.keys(NS.apps).filter(id => !NS.apps[id].hidden).map(id => NS.apps[id]).concat(NS.storeInstalled().map(NS.appDef).filter(Boolean));
  };

  /* 文件关联：按 MIME/扩展名选默认应用 */
  NS.appForFile = function (st) {
    if (!st) return null;
    if (st.isDir) return 'files';
    const m = st.mime || '', ext = st.ext || '';
    if (/^image\//.test(m)) return 'image-viewer';
    const okd = OSSim.office && OSSim.office.kindOfPath && OSSim.office.kindOfPath(st.path || st.name || '');
    if (okd && NS.officeKindApp) return NS.officeKindApp(okd);
    if (/^audio\//.test(m)) return 'rhythmbox';
    if (/^video\//.test(m)) return 'videos';
    if (/^text\/html/.test(m)) return 'firefox';
    if (/^(text\/|application\/(json|javascript|x-shellscript|xml))/.test(m) || ['txt', 'md', 'log', 'conf', 'cfg', 'ini', 'csv', 'py', 'sh', 'js', 'json', 'css', 'c', 'h', 'desktop', 'sources'].includes(ext) || !ext) return 'text-editor';
    return null;
  };
  NS.imageSrc = function (data) {
    data = String(data || '');
    if (data.indexOf('@wallpaper:') === 0) return NS.art.wallpaperUrl(data.slice(11), false);
    if (data.indexOf('data:') === 0) return data;
    if (/^\s*<svg/.test(data)) return OSSim.u.svgUrl(data);
    if (/^https?:/.test(data)) return data;
    return null;
  };
})();
