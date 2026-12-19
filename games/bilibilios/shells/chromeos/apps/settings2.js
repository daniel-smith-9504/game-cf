/* ===========================================================
   ChromeOS · apps/settings2.js —— 设置页面：个性化 / 隐私 / 应用 / Linux / 系统 / 账号 / 关于
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.chromeos;
  const { h, q, qa, esc } = OSSim.u;
  const ic = (n, c) => NS.ic(n, c);
  const sw = (on, key) => NS.ui.sw(on, 'data-sw="' + key + '"');
  const row = NS.sRow, card = NS.sCard;

  NS.defSettings('personal', { name: '个性化', icon: 'palette', keywords: '壁纸 主题 深色 浅色 强调色 颜色 样式 wallpaper theme dark', sub: [['壁纸', '壁纸 背景'], ['深色主题', '深色 浅色 自动'], ['强调色', '颜色 动态取色']],
    render(el, S) {
      const s = S.set;
      el.innerHTML = '<div class="st-wall" style="background-image:url(&quot;' + S.wallUrl() + '&quot;)"><button class="cr-btn primary" data-a="pz">' + ic('wallpaper') + '设置壁纸和样式</button></div>' +
        card('主题', row('颜色模式', '浅色、深色或随时间自动切换', NS.sOpts([['light', '浅色'], ['dark', '深色'], ['auto', '自动（日出日落）']], s.theme, 'theme')) +
          row('强调色来源', '', NS.sOpts([['wallpaper', '跟随壁纸'], ['basic', '基本颜色']], s.colorMode, 'colorMode')) +
          row('配色风格', '', NS.sOpts(Object.keys(NS.theme.VARIANTS).map(k => [k, NS.theme.VARIANTS[k]]), s.variant, 'variant'))) +
        card('文件架', row('文件架位置', '', NS.sOpts([['bottom', '底部'], ['left', '左侧'], ['right', '右侧']], s.shelfPos, 'shelfPos')) + row('自动隐藏文件架', '', sw(s.shelfAuto, 'shelfAuto')) + row('显示桌面按钮', '', sw(s.deskBtn, 'deskBtn')));
      NS.sBind(el, S, () => {});
      el.onclick = e => { if (e.target.closest('[data-a="pz"]')) S.launch('personalization'); };
      return S.on('wallpaper', () => { const w = q('.st-wall', el); if (w) w.style.backgroundImage = 'url("' + S.wallUrl() + '")'; });
    } });

  NS.defSettings('privacy', { name: '隐私和安全', icon: 'security', keywords: '权限 摄像头 麦克风 位置 搜索引擎 浏览数据 privacy', sub: [['网站权限', '摄像头 麦克风 位置'], ['搜索引擎', '哔哩哔哩 bilibili 地址栏 搜索'], ['清除浏览数据', '历史记录 书签']],
    render(el, S) {
      const p = S.set.perm;
      el.innerHTML = card('权限（应用和网页请求时是否允许）', row(ic('photo_camera') + ' 摄像头', '允许应用使用摄像头', sw(p.camera, 'perm.camera')) + row(ic('mic') + ' 麦克风', '', sw(p.mic, 'perm.mic')) + row(ic('location_on') + ' 位置信息', '', sw(p.location, 'perm.location'))) +
        /* 浏览器只能上哔哩哔哩（shared/web/bilibili.js），地址栏和启动器的网页搜索都走哔哩哔哩搜索，这里只读显示 */
        card('搜索', row('地址栏使用的搜索引擎', '地址栏和启动器里的网页搜索都使用哔哩哔哩', '<span>哔哩哔哩</span>')) +
        card('浏览数据', row('清除浏览数据', '删除浏览历史记录和最近访问页面', '<button class="cr-btn tonal sm" data-a="clr">清除</button>')) +
        card('锁定', row('从睡眠状态唤醒时显示锁屏', '设置了密码时需要输入密码才能解锁（睡眠：快速设置 › 电源按钮 › 睡眠）', sw(S.set.lockOnSleep, 'lockOnSleep')));
      NS.sBind(el, S, () => {});
      el.onclick = e => { if (e.target.closest('[data-a="clr"]')) NS.ui.confirm('清除浏览数据？', '浏览历史记录将被删除。', '清除').then(ok => { if (ok) { S.store.set('browser:history', []); S.toast('已清除浏览数据'); } }); };
    } });

  NS.defSettings('apps', { name: '应用', icon: 'apps', keywords: '应用 通知 卸载 管理 app', sub: [['应用管理', '已安装应用 卸载'], ['通知', '应用通知']],
    render(el, S, api, o) {
      const paint = () => {
        const ids = S.allApps().filter(id => S.appDef(id) && (S.appDef(id).store || id === o.app));
        const all = S.allApps();
        el.innerHTML = (o.app && S.appDef(o.app) ? card('应用信息', row('<img class="st-ai" src="' + S.iconUrl(o.app) + '"> ' + esc(S.appName(o.app)), (S.appDef(o.app).store ? '来自 Play 商店' : '系统应用'), '<button class="cr-btn tonal sm" data-open="' + esc(o.app) + '">打开</button>')) : '') +
          card('已从 Play 商店安装', (all.filter(id => S.appDef(id).store).map(id => row('<img class="st-ai" src="' + S.iconUrl(id) + '"> ' + esc(S.appName(id)), esc(S.appDef(id).desc || ''), '<button class="cr-btn text sm" data-un="' + esc(id) + '">卸载</button>')).join('')) || row('还没有安装任何应用', '前往 Play 商店获取', '<button class="cr-btn tonal sm" data-open="store">打开商店</button>')) +
          card('应用通知', all.map(id => row('<img class="st-ai" src="' + S.iconUrl(id) + '"> ' + esc(S.appName(id)), '', NS.ui.sw(!S.set.notifOff[id], 'data-nf="' + esc(id) + '"'))).join(''));
        void ids;
      };
      paint();
      el.addEventListener('change', e => { const n = e.target.closest('[data-nf]'); if (n) { const m = Object.assign({}, S.set.notifOff); if (e.target.checked) delete m[n.getAttribute('data-nf')]; else m[n.getAttribute('data-nf')] = true; S.setKey('notifOff', m); } });
      el.onclick = e => { const u = e.target.closest('[data-un]'), o2 = e.target.closest('[data-open]'); if (u) S.uninstallApp(u.getAttribute('data-un')); else if (o2) S.launch(o2.getAttribute('data-open')); };
      return S.on('apps', paint);
    } });

  NS.defSettings('linux', { name: 'Linux 开发环境', icon: 'terminal', keywords: 'linux crostini penguin 终端 开发', sub: [['开启 Linux', 'crostini']],
    render(el, S) {
      const on = S.linuxOn();
      el.innerHTML = card('', row('Linux 开发环境（Crostini）', on ? '已开启：文件应用中会显示“Linux 文件”，终端提供 penguin 容器' : '在 Chromebook 上运行 Linux 命令行工具', on ? '<button class="cr-btn tonal sm" data-a="off">移除</button>' : '<button class="cr-btn primary sm" data-a="on">开启</button>')) +
        (on ? card('容器信息', row('容器名称', 'penguin'.replace(/^/, ''), '') + row('用户名', 'user', '') + row('主目录', esc(S.paths.linux), '<button class="cr-btn text sm" data-a="open">在文件中查看</button>') + row('终端', '', '<button class="cr-btn text sm" data-a="term">打开终端</button>')) : '');
      el.onclick = e => {
        const a = e.target.closest('[data-a]'); if (!a) return; const k = a.getAttribute('data-a');
        if (k === 'on') { try { if (!S.fs.exists(S.paths.linux)) S.fs.mkdir(S.paths.linux, { parents: true }); } catch (er) {} S.setKey('linux', true); S.toast('Linux 开发环境已开启', { icon: 'terminal' }); NS.settingsPageDefs.linux.render(el, S); }
        else if (k === 'off') NS.ui.confirm('移除 Linux 开发环境？', 'Linux 文件夹将不再显示，终端回到 crosh。', '移除', { danger: true }).then(ok => { if (ok) { S.setKey('linux', false); NS.settingsPageDefs.linux.render(el, S); } });
        else if (k === 'open') S.launch('files', { path: S.paths.linux }); else if (k === 'term') S.launch('terminal');
      };
    } });

  NS.defSettings('system', { name: '系统偏好设置', icon: 'tune', keywords: '时间 24小时 日期 语言 启动 重置 powerwash', sub: [['日期和时间', '24 小时制'], ['重置设置', 'powerwash 恢复出厂']],
    render(el, S) {
      el.innerHTML = card('日期和时间', row('使用 24 小时制', '当前时间 ' + S.timeText(), sw(S.set.clock24, 'clock24'))) +
        card('启动', row('登录后恢复应用', '', NS.sOpts([['ask', '每次询问'], ['always', '始终恢复'], ['never', '不恢复']], S.set.restoreApps, 'restoreApps'))) +
        card('语言', row('设备语言', '', '<span>简体中文</span>')) +
        card('重置', row('Powerwash（恢复出厂设置）', '删除所有账号、文件和设置，并重新启动', '<button class="cr-btn danger sm" data-a="wipe">重置</button>'));
      NS.sBind(el, S, () => NS.settingsPageDefs.system.render(el, S));
      el.onclick = e => { if (e.target.closest('[data-a="wipe"]')) NS.ui.confirm('要重置这台 Chromebook 吗？', '所有本地数据（设置、文件、已安装应用）都将被清除，且无法恢复。', '重置并重启', { danger: true }).then(ok => { if (ok) S.ctx.wipe(); }); };
    } });

  NS.defSettings('accounts', { name: '账号', icon: 'account_circle', keywords: '密码 头像 用户名 登录 锁屏 account password', sub: [['密码', '锁屏密码 登录密码'], ['头像', '更换头像']],
    render(el, S) {
      const u = S.set.user;
      const av = Array.from({ length: NS.AVATARS }, (_, i) => '<img class="st-av' + (u.avatar === i ? ' on' : '') + '" data-av="' + i + '" src="' + NS.avatarUrl(i) + '">').join('');
      el.innerHTML = '<div class="st-me"><img src="' + NS.avatarUrl(u.avatar) + '"><div><b>' + esc(u.name) + '</b><small>' + esc(u.email) + '</small></div></div>' +
        card('个人资料', row('名称', '', '<button class="cr-btn tonal sm" data-a="name">' + esc(u.name) + '　更改</button>') + row('头像', '', '<div class="st-avs">' + av + '</div>')) +
        card('登录与锁定', row('密码', S.set.password ? '已设置，登录和解锁时需要输入' : '未设置，登录时无需密码', '<button class="cr-btn tonal sm" data-a="pw">' + (S.set.password ? '更改密码' : '设置密码') + '</button>' + (S.set.password ? '<button class="cr-btn text sm" data-a="nopw">移除</button>' : '')) + row('立即锁定屏幕', '也可以按 Ctrl+Alt+L', '<button class="cr-btn text sm" data-a="lock">锁定</button>') + row('退出登录', '', '<button class="cr-btn text sm" data-a="out">退出</button>'));
      el.onclick = async e => {
        const a = e.target.closest('[data-a]'), v = e.target.closest('[data-av]');
        if (v) { S.setKey('user', Object.assign({}, u, { avatar: +v.getAttribute('data-av') })); NS.settingsPageDefs.accounts.render(el, S); return; }
        if (!a) return; const k = a.getAttribute('data-a');
        if (k === 'name') { const n = await NS.ui.prompt('更改名称', '名称', u.name, { validate: x => x.trim() ? '' : '名称不能为空' }); if (n) { S.setKey('user', Object.assign({}, u, { name: n.trim() })); NS.settingsPageDefs.accounts.render(el, S); } }
        else if (k === 'pw') { const p = await NS.ui.prompt(S.set.password ? '更改密码' : '设置密码', '新密码（至少 4 位）', '', { type: 'password', validate: x => x.length < 4 ? '密码至少 4 位' : '' }); if (p) { S.setKey('password', p); S.toast('密码已设置'); NS.settingsPageDefs.accounts.render(el, S); } }
        else if (k === 'nopw') { S.setKey('password', ''); NS.settingsPageDefs.accounts.render(el, S); }
        else if (k === 'lock') S.lock(); else if (k === 'out') S.signOutConfirm();
      };
    } });

  NS.defSettings('about', { name: '关于 ChromeOS', icon: 'info', keywords: '版本 关于 设备 存储 about version',
    render(el, S) {
      let used = 0; try { used = S.fs.usage('/'); } catch (e) {}
      const total = 64 * 1024 * 1024 * 1024;
      el.innerHTML = '<div class="st-abt"><div class="lg">' + NS.logo(72) + '</div><b>ChromeOS</b><small>版本 ' + esc(S.set.version) + '（正式版本）（64 位）</small><small class="ok">' + ic('check_circle', 'ok') + ' 你的 Chromebook 已是最新版本</small></div>' +
        card('设备', row('设备型号', '', 'BiliBiliOS Chromebook Plus') + row('处理器', '', 'BiliBiliOS 虚拟 8 核') + row('内存', '', '8 GB') + row('存储空间', '已使用 ' + OSSim.u.fmtBytes(used) + '，共 64 GB', '<div class="st-bar"><i style="width:' + Math.max(1, used / total * 100).toFixed(2) + '%"></i></div>')) +
        card('', '<div class="st-note">这是一个 Chrome OS 界面的复刻学习作品，与 Google 无关；不含任何 Google 原版图片、图标或字体。</div>');
    } });
})();
