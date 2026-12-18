/* ===========================================================
   macOS · 应用注册表（数据化应用定义，和外壳解耦）
   NS.defineApp({
     id, name, icon,                 // icon = 美术包图标 id（默认同 id）
     bundle: 'Safari.app',           // /Applications 下的包名（默认 name + '.app'）
     w, h, minW, minH, resizable, maximizable,
     titlebar: 'toolbar' | 'plain' | 'none',   // 52px 统一工具栏 / 28px 普通标题栏 / 只有红黄绿
     sidebar: 0 | 宽度,              // 侧边栏延伸到标题栏下（Big Sur 样式），此时 body 从窗口顶部开始
     single: true,                   // 只允许一个窗口（再次打开 = 激活）
     background: true,               // 无窗口时也保持运行（访达）
     category, launchpad: false,     // 启动台里隐藏
     appMenu(api) → [...],           // 应用菜单里"关于"之后、"服务"之前的项
     menus(api) → [{ title, items }],// 文件/编辑/显示…（窗口、帮助由外壳补上）
     render(body, api),              // 窗口内容；api 见 shell-windows.js 的 makeApi
     launch(args, shell) → 可选，自定义"打开应用"的行为（返回 true 表示已处理）
     about: { version, copyright }   // 关于面板
   })
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.macos = OSSim.ns.macos || {};
  NS.apps = NS.apps || {};
  NS.appList = NS.appList || [];
  NS.removeApp = function (id) { delete NS.apps[id]; const i = NS.appList.indexOf(id); if (i >= 0) NS.appList.splice(i, 1); };
  /* 暂时隐藏的应用（界面还没做完，代码保留）：不进程序坞 / 启动台 / 聚焦搜索 / 访达"应用程序"，也打不开。
     做完一个就从这里删掉它的 id。 */
  NS.HIDDEN_APPS = ['tips', 'shortcuts', 'books'];
  NS.isHiddenApp = id => !!id && NS.HIDDEN_APPS.indexOf(id) >= 0;
  /* 访达列目录时去掉隐藏应用的 .app 包 */
  NS.hideAppEntries = list => list.filter(s => !(s && /\.app$/.test(s.name) && NS.isHiddenApp(NS.bundleApp(s.name))));
  NS.defineApp = function (def) {
    if (!def || !def.id) throw new Error('defineApp 需要 id');
    def.icon = def.icon || def.id;
    def.bundle = def.bundle || (def.name + '.app');
    if (NS.isHiddenApp(def.id)) { def.launchpad = false; def.hiddenApp = true; }
    if (!NS.apps[def.id]) NS.appList.push(def.id);
    NS.apps[def.id] = def;
    return def;
  };

  /* 启动台默认顺序（第一页像真 Mac 的出厂排列） */
  NS.LAUNCHPAD_ORDER = ['appstore', 'safari', 'mail', 'contacts', 'calendar', 'reminders', 'notes', 'facetime', 'messages', 'maps', 'findmy', 'photobooth', 'photos', 'music', 'vm', 'podcasts',
    'tv', 'voicememos', 'weather', 'stocks', 'books', 'clock', 'calculator', 'home', 'shortcuts', 'freeform', 'settings', 'translate', 'passwords', 'tips', 'mirroring', 'pages', 'numbers', 'keynote',
    'textedit', 'preview', 'terminal', 'activity', 'diskutility', 'sysinfo'];

  /* 默认程序坞（"虚拟机"放在靠前位置） */
  NS.DOCK_DEFAULT = ['finder', 'launchpad', 'vm', 'safari', 'messages', 'mail', 'maps', 'photos', 'facetime', 'calendar', 'contacts', 'reminders', 'notes', 'music', 'appstore', 'settings'];

  /* 一次性迁移（版本 1）：老存档里也补上"虚拟机"——程序坞（启动台后面）+ 桌面替身；用户之后删掉就不再补。
     settings 是外壳的设置对象，fs 是本系统 VFS；返回 true 表示改了设置需要保存 */
  NS.migrateVmShortcuts = function (settings, fs) {
    if ((settings.vmShortcuts | 0) >= 1) return false;
    if (Array.isArray(settings.dock) && settings.dock.indexOf('vm') < 0) {
      const d = settings.dock.slice(), i = d.indexOf('launchpad');
      d.splice(i >= 0 ? i + 1 : Math.min(1, d.length), 0, 'vm');
      settings.dock = d;
    }
    const app = '/Applications/' + ((NS.apps.vm && NS.apps.vm.bundle) || '虚拟机.app'), link = '/Users/user/Desktop/虚拟机';
    try {
      if (!fs.exists(app)) { fs.mkdir(app + '/Contents/MacOS', { parents: true }); fs.write(app + '/Contents/MacOS/vm', '#!binary'); }
      if (!fs.exists(link)) fs.write(link, JSON.stringify({ alias: app }), { mime: 'application/x-alias' });
    } catch (e) { console.warn('[macos] 虚拟机替身', e); }
    settings.vmShortcuts = 1;
    return true;
  };

  /* 文件类型 → 默认打开方式 */
  NS.openWith = function (stat) {
    if (!stat) return null;
    if (stat.isDir) return /\.app$/.test(stat.name) ? 'app' : 'finder';
    const e = stat.ext, m = stat.mime || '';
    if (/^image\//.test(m) || ['png', 'jpg', 'jpeg', 'gif', 'svg', 'webp', 'heic', 'bmp'].includes(e)) return 'preview';
    if (e === 'pdf') return 'preview';
    if (/^audio\//.test(m) || ['mp3', 'm4a', 'wav', 'aac', 'flac'].includes(e)) return 'music';
    if (['html', 'htm', 'webloc'].includes(e)) return 'safari';
    if (['sh', 'command', 'zsh'].includes(e)) return 'terminal';
    return 'textedit';
  };

  /* 文件图标（美术包 id） */
  NS.fileIcon = function (stat, path) {
    if (!stat) return 'file-generic';
    if (stat.isDir) {
      if (/\.app$/.test(stat.name)) return NS.bundleIcon(stat.name) || 'app-generic';
      const p = path || stat.path || '';
      const m = {
        '/Users/user/Desktop': 'folder-desktop', '/Users/user/Documents': 'folder-documents', '/Users/user/Downloads': 'folder-downloads',
        '/Applications': 'folder-applications', '/Users/user': 'folder-home', '/Users/user/Music': 'folder-music', '/Users/user/Pictures': 'folder-pictures',
        '/Users/user/Movies': 'folder-movies', '/Users/user/Library': 'folder-library', '/Library': 'folder-library', '/System/Library': 'folder-library',
        '/Applications/Utilities': 'folder-utilities', '/Users/user/Public': 'folder'
      };
      return m[p] || 'folder';
    }
    const e = stat.ext;
    if (['txt', 'md', 'log', 'csv'].includes(e)) return 'file-text';
    if (['rtf', 'rtfd', 'doc', 'docx', 'pages'].includes(e)) return 'file-rtf';
    if (e === 'pdf') return 'file-pdf';
    if (/^image\//.test(stat.mime) || ['png', 'jpg', 'jpeg', 'gif', 'svg', 'heic', 'webp'].includes(e)) return 'file-image';
    if (/^audio\//.test(stat.mime) || ['mp3', 'm4a', 'wav'].includes(e)) return 'file-audio';
    if (/^video\//.test(stat.mime) || ['mp4', 'mov', 'm4v'].includes(e)) return 'file-video';
    if (['zip', 'gz', 'tar', 'dmg', 'pkg'].includes(e)) return 'file-zip';
    if (['js', 'py', 'sh', 'c', 'cpp', 'swift', 'html', 'css', 'json', 'xml', 'zsh', 'command'].includes(e)) return 'file-code';
    return 'file-generic';
  };
  NS.bundleIcon = function (bundleName) {
    for (const id of NS.appList) if (NS.apps[id].bundle === bundleName) return NS.apps[id].icon;
    const extra = { '邮件.app': 'mail', '信息.app': 'messages', '地图.app': 'maps', 'FaceTime 通话.app': 'facetime', '通讯录.app': 'contacts', '无边记.app': 'freeform',
      '播客.app': 'podcasts', 'TV.app': 'tv', '图书.app': 'books', '股市.app': 'stocks', '家庭.app': 'home', '语音备忘录.app': 'voice-memos', '查找.app': 'find-my',
      '快捷指令.app': 'shortcuts', '翻译.app': 'translate', '密码.app': 'passwords', '提示.app': 'tips', 'Photo Booth.app': 'photo-booth',
      '磁盘工具.app': 'disk-utility', '系统信息.app': 'system-information' };
    return extra[bundleName] || null;
  };
  NS.bundleApp = function (bundleName) {
    for (const id of NS.appList) if (NS.apps[id].bundle === bundleName) return id;
    return null;
  };

  /* 访达里用的中文显示名 */
  NS.DISPLAY_NAMES = {
    '/Users/user/Desktop': '桌面', '/Users/user/Documents': '文稿', '/Users/user/Downloads': '下载', '/Users/user/Pictures': '图片',
    '/Users/user/Music': '音乐', '/Users/user/Movies': '影片', '/Users/user/Library': '资源库', '/Users/user/Public': '公共',
    '/Applications': '应用程序', '/Applications/Utilities': '实用工具', '/System': '系统', '/Library': '资源库', '/Users': '用户',
    '/System/Library': '资源库', '/Users/Shared': '共享', '/Users/user/.Trash': '废纸篓', '/': 'Macintosh HD'
  };
  NS.displayName = function (path, name) {
    if (NS.DISPLAY_NAMES[path]) return NS.DISPLAY_NAMES[path];
    if (path === '/Users/user') return 'user';
    if (/\.app$/.test(name || '')) return name.replace(/\.app$/, '');
    return name != null ? name : path.split('/').pop();
  };
})();
