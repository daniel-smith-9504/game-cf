/* ===========================================================
   OSSim · Windows XP —— 控制面板（分类视图 / 经典视图 / 用户帐户 / 安全中心）
   小程序（声音、添加删除程序、Internet 选项、鼠标）在 control2.js
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.xp = OSSim.ns.xp || {};
  NS.apps = NS.apps || {};
  const { q, qa, esc } = OSSim.u;

  /* 控制面板小程序：名称、图标、说明、动作 */
  const APPLETS = {
    display: { n: '显示', ic: 'display', run: S => S.launch('display') },
    taskbar: { n: '任务栏和「开始」菜单', ic: 'taskbar', run: S => S.launch('taskbarprops') },
    folderopts: { n: '文件夹选项', ic: 'folderopts', run: S => S.launch('folderopts') },
    inetopts: { n: 'Internet 选项', ic: 'internet', run: S => S.launch('inetopts') },
    netconn: { n: '网络连接', ic: 'netconn', run: S => S.launch('netconn') },
    addremove: { n: '添加或删除程序', ic: 'addremove', run: S => S.launch('addremove') },
    sound: { n: '声音和音频设备', ic: 'sound', run: S => S.launch('sndprops') },
    power: { n: '电源选项', ic: 'power', run: S => S.launch('powercfg') },
    system: { n: '系统', ic: 'system', run: S => S.launch('sysprops') },
    printers: { n: '打印机和传真', ic: 'printer', run: S => S.openPath('::printers') },
    users: { n: '用户帐户', ic: 'users', run: S => S.launch('control', { page: 'users' }) },
    datetime: { n: '日期和时间', ic: 'datetime', run: S => S.launch('datetime') },
    regional: { n: '区域和语言选项', ic: 'regional', run: S => S.launch('regional') },
    mouse: { n: '鼠标', ic: 'mouse', run: S => S.launch('mouseprops') },
    access: { n: '辅助功能选项', ic: 'access', run: S => S.launch('access') },
    fonts: { n: '字体', ic: 'fonts', run: S => S.openPath('C:\\WINDOWS\\Fonts') },
    security: { n: '安全中心', ic: 'security', run: S => S.launch('control', { page: 'security' }) },
    autoupdate: { n: '自动更新', ic: 'internet', run: S => S.launch('sysprops', { tab: 2 }) },
    vpc: { n: '虚拟机', ic: 'vpc', run: S => S.launch('vpc') }
  };
  const CATS = [
    { k: 'appearance', n: '外观和主题', ic: 'appearance', tasks: [['更改计算机的主题', S => S.launch('display', { tab: 0 })], ['更改桌面背景', S => S.launch('display', { tab: 1 })], ['选择一个屏幕保护程序', S => S.launch('display', { tab: 2 })], ['更改屏幕分辨率', S => S.launch('display', { tab: 4 })]], icons: ['display', 'folderopts', 'taskbar'] },
    { k: 'network', n: '网络和 Internet 连接', ic: 'internet', tasks: [['设置或更改您的 Internet 连接', S => S.launch('inetopts')], ['查看网络连接状态', S => S.launch('netconn')]], icons: ['inetopts', 'netconn'] },
    { k: 'addremove', n: '添加/删除程序', ic: 'addremove', go: S => S.launch('addremove') },
    { k: 'sound', n: '声音、语音和音频设备', ic: 'sound', tasks: [['调整系统音量', S => S.launch('sndprops')], ['更改声音方案', S => S.launch('sndprops', { tab: 1 })]], icons: ['sound'] },
    { k: 'perf', n: '性能和维护', ic: 'perf', tasks: [['查看有关这台计算机的基本信息', S => S.launch('sysprops')], ['调整电源设置', S => S.launch('powercfg')], ['清理磁盘空间', S => S.cleanup('C:')]], icons: ['power', 'system', 'vpc'] },
    { k: 'hardware', n: '打印机和其它硬件', ic: 'hardware', tasks: [['查看安装的打印机或传真打印机', S => S.openPath('::printers')], ['调整鼠标设置', S => S.launch('mouseprops')]], icons: ['printers', 'mouse'] },
    { k: 'users', n: '用户帐户', ic: 'users' },
    { k: 'regional', n: '日期、时间、语言和区域设置', ic: 'regional', tasks: [['更改日期和时间', S => S.launch('datetime')], ['更改数字、日期和时间的格式', S => S.launch('regional')]], icons: ['datetime', 'regional'] },
    { k: 'access', n: '辅助功能选项', ic: 'access', tasks: [['调整屏幕的对比度', S => S.launch('access')], ['使用大号鼠标指针', S => S.launch('access')]], icons: ['access'] },
    { k: 'security', n: '安全中心', ic: 'security' }
  ];
  NS.APPLETS = APPLETS;

  NS.apps.control = {
    id: 'control', name: '控制面板', icon: 'control', w: 780, h: 540, minW: 420, minH: 260, single: true,
    render(body, api) {
      const S = api.S;
      let page = api.args.page || (api.store.get('classic', false) ? 'classic' : 'home');
      let hist = [], fwd = [], userStep = 'list';
      body.innerHTML = '<div class="ex-bar ex-tools"><span class="xp-tbtn big cp-back">' + NS.ico('back', 24) + '<span>后退</span></span><span class="xp-tbtn big cp-fwd">' + NS.ico('forward', 24) + '</span>' +
        '<span class="xp-tbtn big cp-up">' + NS.ico('folder-up', 24) + '</span><span class="ex-sep"></span><span class="xp-tbtn big cp-search">' + NS.ico('searchbig', 24) + '<span>搜索</span></span><span class="xp-tbtn big cp-folders">' + NS.ico('folder-tree', 24) + '<span>文件夹</span></span><span class="ex-sep"></span><span class="xp-tbtn big">' + NS.ico('views', 24) + '<span class="dd"></span></span></div>' +
        '<div class="ex-bar ex-addr"><span class="ex-al">地址(<u>D</u>)</span><div class="ex-abox"><span class="ex-aic"></span><input type="text" readonly><span class="ex-add"></span></div><span class="xp-tbtn ex-go">' + NS.ico('go', 18) + '<span>转到</span></span></div>' +
        '<div class="ex-main"><div class="ex-side"></div><div class="cp-main"></div></div>';
      api.menubar([
        { label: '文件(&F)', items: [{ label: '关闭(&C)', action: () => api.close() }] },
        { label: '编辑(&E)', items: [{ label: '撤消(&U)', disabled: true }, '-', { label: '全选(&A)', disabled: true }] },
        { label: '查看(&V)', items: () => [{ label: '分类视图', radio: page !== 'classic', action: () => go('home') }, { label: '经典视图', radio: page === 'classic', action: () => go('classic') }, '-', { label: '刷新(&R)', action: render }] },
        { label: '收藏(&A)', items: [{ label: '添加到收藏夹(&A)...', disabled: true }] },
        { label: '工具(&T)', items: [{ label: '文件夹选项(&O)...', action: () => applet('folderopts') }] },
        { label: '帮助(&H)', items: [{ label: '帮助和支持中心(&H)', action: () => S.launch('help') }, '-', { label: '关于 Windows(&A)', action: () => api.about() }] }
      ], { brand: true });
      const side = q('.ex-side', body), main = q('.cp-main', body);
      function go(p) { if (p === page) { render(); return; } hist.push(page); fwd = []; page = p; if (p === 'users') userStep = 'list'; if (p === 'classic' || p === 'home') api.store.set('classic', p === 'classic'); render(); }
      q('.cp-back', body).addEventListener('click', () => { if (!hist.length) return; fwd.push(page); page = hist.pop(); render(); });
      q('.cp-fwd', body).addEventListener('click', () => { if (!fwd.length) return; hist.push(page); page = fwd.pop(); render(); });
      q('.cp-up', body).addEventListener('click', () => { if (page === 'home' || page === 'classic') S.openPath('::mycomputer'); else go(api.store.get('classic', false) ? 'classic' : 'home'); });
      q('.cp-folders', body).addEventListener('click', () => S.launch('explorer', { path: '::mycomputer', folders: true }));
      q('.cp-search', body).addEventListener('click', () => S.launch('explorer', { path: '::mycomputer', search: true }));
      function pane(title, links, strong) {
        return '<div class="tp' + (strong ? ' strong' : '') + '"><div class="tph"><span>' + esc(title) + '</span><span class="tpb"></span></div><div class="tpbody">' +
          links.map(l => '<div class="tpl" data-l="' + esc(l[2] || '') + '">' + (l[1] ? NS.ico(l[1], 16) : '') + '<span>' + esc(l[0]) + '</span></div>').join('') + '</div></div>';
      }
      function renderSide() {
        let html = pane('控制面板', page === 'classic' ? [['切换到分类视图', 'control', 'home']] : [['切换到经典视图', 'control', 'classic']], true);
        if (page === 'security') html += pane('资源', [['获得最新的安全和病毒信息', 'internet', 'wu'], ['检查 Windows Update 的最新更新', 'internet', 'wu'], ['获得关于安全中心的支持', 'help', 'help']]);
        html += pane('请参阅', [['Windows Update', 'internet', 'wu'], ['帮助和支持', 'help', 'help'], ['其它控制面板选项', 'control', 'classic']]);
        side.innerHTML = html;
      }
      side.addEventListener('click', e => {
        const hd = e.target.closest('.tph'); if (hd) { hd.parentElement.classList.toggle('col'); return; }
        const l = e.target.closest('.tpl'); if (!l) return;
        const a = l.getAttribute('data-l');
        if (a === 'home' || a === 'classic') go(a);
        else if (a === 'help') S.launch('help');
        else if (a === 'wu') S.launch('iexplore', { url: 'http://windowsupdate.example/' });
      });
      function applet(k) { const A = APPLETS[k]; if (A) A.run(S); }
      function render() {
        const cat = CATS.find(c => c.k === page && c.tasks);
        const title = cat ? cat.n : page === 'users' ? '用户帐户' : page === 'security' ? 'Windows 安全中心' : '控制面板';
        api.setTitle(title);
        q('.ex-aic', body).innerHTML = NS.ico(cat ? cat.ic : page === 'users' ? 'users' : page === 'security' ? 'security' : 'control', 16);
        q('.ex-abox input', body).value = title;
        q('.cp-back', body).classList.toggle('dis', !hist.length); q('.cp-back img', body).src = NS.iconUrl(hist.length ? 'back' : 'back-off');
        q('.cp-fwd', body).classList.toggle('dis', !fwd.length); q('.cp-fwd img', body).src = NS.iconUrl(fwd.length ? 'forward' : 'forward-off');
        renderSide();
        main.className = 'cp-main cp-' + (cat ? 'cat' : page);
        if (page === 'home') {
          main.innerHTML = '<div class="cp-home"><div class="cp-h1">选择一个类别</div><div class="cp-grid">' +
            CATS.map(c => '<div class="cp-catitem" data-c="' + c.k + '">' + NS.ico(c.ic, 48) + '<span>' + esc(c.n) + '</span></div>').join('') + '</div></div>';
        } else if (page === 'classic') {
          const keys = Object.keys(APPLETS).sort((a, b) => APPLETS[a].n.localeCompare(APPLETS[b].n, 'zh-CN'));
          main.innerHTML = '<div class="ex-view v-icons cp-classic">' + keys.map(k => '<div class="ex-it" data-a="' + k + '">' + NS.ico(APPLETS[k].ic, 32) + '<div class="nm">' + esc(APPLETS[k].n) + '</div></div>').join('') + '</div>';
        } else if (page === 'users') renderUsers();
        else if (page === 'security') renderSecurity();
        else if (cat) {
          main.innerHTML = '<div class="cp-cat"><div class="cp-cath">' + NS.ico(cat.ic, 48) + '<span>' + esc(cat.n) + '</span></div>' +
            '<div class="cp-h2">选择一个任务...</div><div class="cp-tasks">' + cat.tasks.map((t, i) => '<div class="cp-task' + (t[1] ? '' : ' dis') + '" data-t="' + i + '"><i></i><span>' + esc(t[0]) + '</span></div>').join('') + '</div>' +
            '<div class="cp-h2">或选择一个控制面板图标</div><div class="cp-icons">' + cat.icons.map(k => '<div class="cp-ic" data-a="' + k + '">' + NS.ico(APPLETS[k].ic, 32) + '<span>' + esc(APPLETS[k].n) + '</span></div>').join('') + '</div></div>';
        } else { page = 'home'; render(); }
      }
      main.addEventListener('click', async e => {
        const c = e.target.closest('.cp-catitem');
        if (c) { const k = c.getAttribute('data-c'); const cat = CATS.find(x => x.k === k); if (cat.go) cat.go(S); else go(k); return; }
        const t = e.target.closest('.cp-task[data-t]');
        if (t) { const cat = CATS.find(x => x.k === page); cat.tasks[+t.getAttribute('data-t')][1](S); return; }
        const ic = e.target.closest('.cp-ic'); if (ic) { applet(ic.getAttribute('data-a')); return; }
        const it = e.target.closest('.cp-classic .ex-it'); if (it) { qa('.cp-classic .ex-it', main).forEach(x => x.classList.toggle('sel', x === it)); return; }
        if (page !== 'users') return;
        const av = e.target.closest('[data-av]');
        if (av) { S.set('avatar', av.getAttribute('data-av')); userStep = 'edit'; renderUsers(); return; }
        const u = e.target.closest('[data-u]'); if (!u) return;
        const k = u.getAttribute('data-u');
        if (k === 'edit' || k === 'pic' || k === 'list') { userStep = k; renderUsers(); }
        else if (k === 'name') { const v = await api.prompt({ title: '更改您的名称', label: '为您的名称键入一个新名称:', value: S.settings.userName }); if (v && v.trim()) { S.set('userName', v.trim().slice(0, 20)); renderUsers(); } }
        else if (k === 'pw') { const v = await api.prompt({ title: '为您的帐户创建一个密码', label: '键入一个新密码（下次在欢迎屏幕登录时使用）:' }); if (v) { S.set('password', v); renderUsers(); } }
        else if (k === 'nopw') { S.set('password', ''); renderUsers(); }
      });
      main.addEventListener('dblclick', e => { const it = e.target.closest('.cp-classic .ex-it'); if (it) applet(it.getAttribute('data-a')); });

      /* ---------- 用户帐户 ---------- */
      function renderUsers() {
        const st = S.settings;
        const card = '<div class="ua-card">' + NS.ico('avatar-' + st.avatar, 48) + '<div><b>' + esc(st.userName) + '</b><br>计算机管理员' + (st.password ? '<br>密码保护' : '') + '</div></div>';
        if (userStep === 'list') {
          main.innerHTML = '<div class="ua"><div class="ua-h">用户帐户</div><div class="cp-h2">挑选一项任务...</div><div class="cp-tasks"><div class="cp-task" data-u="edit"><i></i><span>更改帐户</span></div></div>' +
            '<div class="cp-h2">或挑一个帐户做更改</div><div class="ua-cards"><div class="ua-pick" data-u="edit">' + card + '</div></div></div>';
        } else if (userStep === 'edit') {
          main.innerHTML = '<div class="ua"><div class="ua-h">您想更改您的帐户的什么?</div><div class="ua-row"><div class="cp-tasks"><div class="cp-task" data-u="name"><i></i><span>更改我的名称</span></div><div class="cp-task" data-u="pw"><i></i><span>' + (st.password ? '更改我的密码' : '创建密码') + '</span></div>' + (st.password ? '<div class="cp-task" data-u="nopw"><i></i><span>删除我的密码</span></div>' : '') +
            '<div class="cp-task" data-u="pic"><i></i><span>更改我的图片</span></div></div>' + card + '</div><div class="ua-btns"><button class="xp-btn" data-u="list">后退</button></div></div>';
        } else {
          main.innerHTML = '<div class="ua"><div class="ua-h">为您的帐户挑选一个新图像</div><div class="ua-p">您选择的图片将会出现在欢迎屏幕上和「开始」菜单上。</div><div class="ua-pics">' +
            NS.avatars.map(a => '<div class="ua-pic' + (a === st.avatar ? ' sel' : '') + '" data-av="' + a + '" title="' + esc(NS.avatarNames[a] || a) + '">' + NS.ico('avatar-' + a, 48) + '</div>').join('') + '</div><div class="ua-btns"><button class="xp-btn" data-u="edit">取消</button></div></div>';
        }
      }

      /* ---------- 安全中心 ---------- */
      function renderSecurity() {
        const row = (cls, ic, t, st, d) => '<div class="sc-item ' + cls + '"><div class="sc-bar">' + NS.ico(ic, 24) + '<b>' + t + '</b><span class="sc-st">' + st + '</span></div><div class="sc-d">' + d + '</div></div>';
        main.innerHTML = '<div class="sc"><div class="sc-head">' + NS.ico('security', 48) + '<div><div class="sc-t">Windows 安全中心</div><div class="sc-s">帮助保护您的电脑</div></div></div>' +
          '<div class="sc-body"><div class="sc-h">安全要素</div><div class="sc-p">安全中心帮助您管理 Windows 安全设置。为了帮助保护您的计算机，请确认三个安全要素均被标记为“启用”或“确定”。</div>' +
          row('ok', 'security', '防火墙', '● 启用', 'Windows 防火墙已启用。防火墙帮助保护您的计算机免受病毒和其它安全威胁。') +
          row('bad', 'internet', '自动更新', '● 关闭', '自动更新已关闭。您的计算机更容易受到病毒和其它安全威胁。（离线模拟）') +
          row('bad', 'warning', '病毒防护', '● 未找到', 'Windows 没有找到这台计算机上的防病毒软件。') +
          '<div class="sc-h">管理安全设置:</div><div class="sc-mg"><span data-a="inetopts">' + NS.ico('internet', 32) + 'Internet 选项</span><span data-a="firewall">' + NS.ico('security', 32) + 'Windows 防火墙</span><span data-a="autoupdate">' + NS.ico('internet', 32) + '自动更新</span></div></div></div>';
        qa('.sc-mg span', main).forEach(s => s.addEventListener('click', () => { const a = s.getAttribute('data-a'); if (a === 'firewall') api.msgbox({ title: 'Windows 防火墙', icon: 'info', text: 'Windows 防火墙已启用（推荐）。\n\n例外: 文件和打印机共享、远程协助。' }); else applet(a); }));
      }
      api.win.data.reuse = a => { if (a.page && a.page !== page) { if (a.page === 'sound') S.launch('sndprops'); else if (a.page === 'internet') S.launch('inetopts'); else if (a.page === 'addremove') S.launch('addremove'); else go(a.page); } };
      if (page === 'sound') { page = 'home'; setTimeout(() => S.launch('sndprops'), 0); }
      if (page === 'internet') { page = 'home'; setTimeout(() => S.launch('inetopts'), 0); }
      if (page === 'addremove') { page = 'home'; setTimeout(() => S.launch('addremove'), 0); }
      render();
    }
  };
})();
