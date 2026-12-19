/* OSSim · Ubuntu —— 终端（GNOME Terminal 外观 + Ubuntu 配色）
   命令引擎来自 OSSim.Term（bash 方言）；这里只接 sys 钩子与 Ubuntu 特有命令（apt / snap / dpkg / systemctl / hostnamectl …） */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  const NS = OSSim.ns.ubuntu;
  const { h, q, qa, esc } = OSSim.u;
  const ui = NS.ui;

  /* ---------------- 软件包数据库（模拟） ---------------- */
  const PKGS = {
    htop: ['3.3.0-4build1', 171, '交互式进程查看器'], vim: ['2:9.1.0016-1ubuntu7.3', 1786, 'Vi IMproved - 增强的 vi 编辑器'], git: ['1:2.43.0-1ubuntu7.1', 3679, '快速、可扩展的分布式版本控制系统'],
    curl: ['8.5.0-2ubuntu10.4', 227, '用 URL 语法传输数据的命令行工具'], tree: ['2.1.1-2ubuntu3', 47, '以树状格式列出目录内容'], neofetch: ['7.1.0-4', 87, '用 Bash 编写的系统信息显示工具'],
    'build-essential': ['12.10ubuntu1', 4, '构建 Debian 软件包所需的工具清单'], 'python3-pip': ['24.0+dfsg-1ubuntu1', 1317, 'Python 3 软件包安装器'], gimp: ['2.10.36-3ubuntu0.24.04.1', 4520, 'GNU 图像处理程序'],
    vlc: ['3.0.20-3build6', 18, '多媒体播放器与流媒体服务器'], cowsay: ['3.03+dfsg2-8', 18, '可配置的会说话的牛'], sl: ['5.02-1build1', 12, '修正 ls 的拼写错误（小火车）'], cmatrix: ['2.0-6', 16, '模拟《黑客帝国》终端显示效果'],
    nodejs: ['18.19.1+dfsg-6ubuntu5', 13470, '基于事件的服务器端 JavaScript 引擎'], npm: ['9.2.0~ds1-2', 2112, 'Node.js 的软件包管理器'], 'openssh-server': ['1:9.6p1-3ubuntu13.5', 522, 'SSH 服务器'],
    'net-tools': ['2.10-0.1ubuntu4', 204, 'NET-3 网络工具包'], 'gnome-tweaks': ['46.0-2', 482, '调整 GNOME 的高级设置'], ffmpeg: ['7:6.1.1-3ubuntu5', 1964, '音视频转换工具'],
    'docker.io': ['24.0.7-0ubuntu4.1', 29109, 'Linux 容器运行时'], 'default-jdk': ['2:1.21-75+exp1', 1, 'Java 开发套件（默认版本）'], 'gnome-mines': ['1:40.1-1build3', 452, '扫雷游戏'],
    'gnome-calculator': ['1:46.1-1ubuntu1~24.04.1', 1612, 'GNOME 桌面计算器'], 'gnome-terminal': ['3.52.0-1ubuntu2', 252, 'GNOME 终端模拟器'], nautilus: ['1:46.2-0ubuntu0.2', 1024, 'GNOME 文件管理器'],
    'gnome-text-editor': ['46.3-0ubuntu2', 562, 'GNOME 简单文本编辑器'], 'firefox': ['1:1snap1-0ubuntu5', 75, 'Firefox 网页浏览器（snap 过渡包）'], 'ubuntu-desktop': ['1.539.1', 3, 'Ubuntu 桌面系统'],
    bash: ['5.2.21-2ubuntu4', 1868, 'GNU Bourne Again SHell'], coreutils: ['9.4-3ubuntu6', 2861, 'GNU 核心工具'], 'python3': ['3.12.3-0ubuntu2', 26, '交互式高级面向对象语言（默认 python3 版本）'],
    snapd: ['2.66.1+24.04', 32000, '用于管理 snap 软件包的守护进程与工具'], 'linux-generic': ['6.8.0-49.49', 2, '完整的通用 Linux 内核与头文件'], gdm3: ['46.2-1ubuntu1~24.04.1', 1120, 'GNOME 显示管理器']
  };
  const BASE_INSTALLED = ['bash', 'coreutils', 'python3', 'snapd', 'linux-generic', 'gdm3', 'ubuntu-desktop', 'gnome-terminal', 'nautilus', 'gnome-text-editor', 'gnome-calculator', 'gnome-mines', 'firefox', 'htop', 'curl'];
  const SNAPS = [
    ['bare', '1.0', '5', 'latest/stable', 'canonical✓', 'base'], ['core22', '20241001', '1663', 'latest/stable', 'canonical✓', 'base'], ['core24', '20240920', '609', 'latest/stable', 'canonical✓', 'base'],
    ['firefox', '132.0.2-1', '5239', 'latest/stable/…', 'mozilla✓', '-'], ['firmware-updater', '0+git.5007558', '147', '1/stable/…', 'canonical✓', '-'],
    ['gnome-42-2204', '0+git.510a601', '176', 'latest/stable/…', 'canonical✓', '-'], ['gtk-common-themes', '0.1-81-g442e511', '1535', 'latest/stable/…', 'canonical✓', '-'],
    ['snap-store', '0+git.e09616d1', '1216', '2/stable/…', 'canonical✓', '-'], ['snapd', '2.66.1', '23258', 'latest/stable', 'canonical✓', 'snapd'],
    ['snapd-desktop-integration', '0.9', '253', 'latest/stable/…', 'canonical✓', '-'], ['thunderbird', '128.4.3esr-1', '608', 'latest/stable/…', 'canonical✓', '-']
  ];
  const SERVICES = { ssh: 'OpenBSD Secure Shell server', 'NetworkManager': 'Network Manager', gdm: 'GNOME Display Manager', 'snapd': 'Snap Daemon', cron: 'Regular background program processing daemon', 'systemd-resolved': 'Network Name Resolution', bluetooth: 'Bluetooth service', cups: 'CUPS Scheduler', 'docker': 'Docker Application Container Engine', 'apache2': 'The Apache HTTP Server', 'ufw': 'Uncomplicated firewall' };

  function aptState(S) {
    const st = S.ctx.store.get('apt', null) || { installed: BASE_INSTALLED.slice(), upgradable: ['firefox', 'snapd', 'gdm3'], updated: false };
    return st;
  }
  function saveApt(S, st) { S.ctx.store.set('apt', st); }

  function makeCommands(S) {
    const isRoot = t => t.root || t._sudo;
    const lockErr = (io) => { io.err('E: 无法打开锁文件 /var/lib/dpkg/lock-frontend - open (13: 权限不够)\nE: 无法获取 dpkg 前端锁 (/var/lib/dpkg/lock-frontend)，请查看您是否正以 root 用户运行？\n'); return 100; };
    const sleep = (io, ms) => io.sleep ? io.sleep(ms) : new Promise(r => setTimeout(r, ms));
    const kb = n => n >= 1000 ? (n / 1000).toFixed(1).replace(/\.0$/, '') + ' MB' : n + ' kB';
    const C = (c, s) => '\x1b[' + c + 'm' + s + '\x1b[0m';

    async function readingLists(io) {
      io.out('正在读取软件包列表... '); await sleep(io, 260); io.out('完成\n');
      io.out('正在分析软件包的依赖关系树... '); await sleep(io, 220); io.out('完成\n');
      io.out('正在读取状态信息... '); await sleep(io, 120); io.out('完成\n');
    }
    async function confirm(io) {
      if (!io.readLine) { io.out('您希望继续执行吗？ [Y/n] Y\n'); return true; }
      const a = (await io.readLine('您希望继续执行吗？ [Y/n] ')) || 'y';
      if (/^n/i.test(a.trim())) { io.out('中止。\n'); return false; }
      return true;
    }
    async function apt(args, io, t, legacy) {
      const st = aptState(S);
      const sub = args[0];
      const SA = OSSim.storeApps;
      const SAI = n => !!(SA && SA.get(n));
      const PK = Object.assign({}, PKGS);
      if (SA) SA.list().forEach(x => { PK[x.id] = [x.version + '-0ubuntu1', Math.round(parseFloat(x.size) * 1000) || 900, x.name + '：' + x.desc]; });
      const isInst = n => SAI(n) ? SA.isInstalled(NS.OS_ID, n) : st.installed.includes(n);
      const allInstalled = () => st.installed.concat(SA ? SA.installed(NS.OS_ID) : []);
      const yes = args.includes('-y') || args.includes('--yes') || args.includes('--assume-yes');
      const names = args.slice(1).filter(a => a[0] !== '-');
      if (!sub || sub === '-h' || sub === '--help') {
        io.out('apt 2.7.14 (amd64)\n用法： apt [选项] 命令\n\napt 是一个提供软件包管理功能的命令行工具。\n\n常用命令：\n  list - 根据名称列出软件包\n  search - 搜索软件包描述\n  show - 显示软件包细节\n  install - 安装软件包\n  reinstall - 重新安装软件包\n  remove - 移除软件包\n  autoremove - 卸载所有自动安装且不再使用的软件包\n  update - 更新可用软件包列表\n  upgrade - 通过 安装/升级 软件来更新系统\n  full-upgrade - 通过 卸载/安装/升级 来更新系统\n  edit-sources - 编辑软件源信息文件\n  satisfy - 使系统满足依赖关系字符串\n\n参见 apt(8) 以获取更多关于可用命令的信息。\n程序配置选项及语法都已经在 apt.conf(5) 中阐明。\n欲知如何配置软件源，请参阅 sources.list(5)。\n软件包及其来源的偏好选项可通过 preferences(5) 指定。\n安全方面的细节可参考 apt-secure(8).\n                                         本 APT 具有超级牛力。\n');
        return 0;
      }
      if (!legacy && !io.stdout_tty && false) io.err('\nWARNING: apt does not have a stable CLI interface. Use with caution in scripts.\n\n');
      if (sub === 'update') {
        if (!isRoot(t)) { io.err('正在读取软件包列表... 完成\nE: 无法对目录 /var/lib/apt/lists/ 加锁\n'); return 100; }
        const lines = [['命中', 'http://cn.archive.ubuntu.com/ubuntu noble InRelease', ''], ['获取', 'http://cn.archive.ubuntu.com/ubuntu noble-updates InRelease', '126 kB'], ['获取', 'http://cn.archive.ubuntu.com/ubuntu noble-backports InRelease', '126 kB'],
          ['获取', 'http://security.ubuntu.com/ubuntu noble-security InRelease', '126 kB'], ['获取', 'http://cn.archive.ubuntu.com/ubuntu noble-updates/main amd64 Packages', '689 kB'], ['获取', 'http://cn.archive.ubuntu.com/ubuntu noble-updates/main Translation-zh_CN', '35.2 kB'],
          ['获取', 'http://cn.archive.ubuntu.com/ubuntu noble-updates/universe amd64 Packages', '712 kB'], ['获取', 'http://security.ubuntu.com/ubuntu noble-security/main amd64 Packages', '512 kB']];
        let i = 1;
        for (const l of lines) { if (io.aborted) return 130; io.out(l[0] + ':' + (i++) + ' ' + l[1] + (l[2] ? ' [' + l[2] + ']' : '') + '\n'); await sleep(io, 130 + Math.random() * 220); }
        io.out('已下载 2,326 kB，耗时 2秒 (1,163 kB/s)\n');
        await readingLists(io);
        st.updated = true; saveApt(S, st);
        io.out(st.upgradable.length ? '有 ' + st.upgradable.length + ' 个软件包可以升级。请执行 ‘apt list --upgradable’ 来查看它们。\n' : '所有软件包均为最新。\n');
        return 0;
      }
      if (sub === 'list') {
        io.out('正在列表... 完成\n');
        let list = Object.keys(PK);
        if (args.includes('--installed')) list = allInstalled();
        if (args.includes('--upgradable')) list = st.upgradable;
        if (names[0]) { const re = new RegExp('^' + names[0].replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.') + '$'); list = list.filter(n => re.test(n)); }
        list.sort().forEach(n => {
          const p = PK[n] || ['1.0', 10]; const inst = isInst(n), up = st.upgradable.includes(n);
          io.out(C('32', n) + '/noble-updates' + (up ? ',noble-security' : '') + ' ' + p[0] + ' amd64' + (inst ? (up ? ' [已安装，可升级至：' + p[0].replace(/(\d)$/, d => +d + 1) + ']' : ' [已安装]') : '') + '\n');
        });
        return 0;
      }
      if (sub === 'search') {
        if (!names[0]) { io.err('E: 您必须给出至少一个搜索模式\n'); return 100; }
        io.out('正在排序... 完成\n全文搜索... 完成\n');
        const qs = names[0].toLowerCase();
        Object.keys(PK).filter(n => n.indexOf(qs) >= 0 || PK[n][2].toLowerCase().indexOf(qs) >= 0).forEach(n => {
          io.out(C('32', n) + '/noble ' + PK[n][0] + ' amd64' + (isInst(n) ? ' [已安装]' : '') + '\n  ' + PK[n][2] + '\n\n');
        });
        return 0;
      }
      if (sub === 'show') {
        const n = names[0], p = PK[n];
        if (!p) { io.err('N: 无法找到软件包 ' + (n || '') + '\nE: 没有找到任何软件包\n'); return 100; }
        io.out('Package: ' + n + '\nVersion: ' + p[0] + '\nPriority: optional\nSection: universe/utils\nOrigin: Ubuntu\nMaintainer: Ubuntu Developers <ubuntu-devel-discuss@lists.ubuntu.com>\nInstalled-Size: ' + kb(p[1] * 2.5 | 0) + '\nDownload-Size: ' + kb(p[1]) + '\nAPT-Sources: http://cn.archive.ubuntu.com/ubuntu noble/universe amd64 Packages\nDescription: ' + p[2] + '\n\n');
        return 0;
      }
      if (sub === 'install' || sub === 'reinstall') {
        if (!names.length) { await readingLists(io); io.out('升级了 0 个软件包，新安装了 0 个软件包，要卸载 0 个软件包，有 ' + st.upgradable.length + ' 个软件包未被升级。\n'); return 0; }
        if (!isRoot(t)) return lockErr(io);
        await readingLists(io);
        const bad = names.find(n => !PK[n]);
        if (bad) { io.err('E: 无法定位软件包 ' + bad + '\n'); return 100; }
        const todo = names.filter(n => sub === 'reinstall' || !isInst(n));
        names.filter(n => isInst(n) && sub !== 'reinstall').forEach(n => io.out(n + ' 已经是最新版 (' + PK[n][0] + ')。\n'));
        if (!todo.length) { io.out('升级了 0 个软件包，新安装了 0 个软件包，要卸载 0 个软件包，有 ' + st.upgradable.length + ' 个软件包未被升级。\n'); return 0; }
        const size = todo.reduce((a, n) => a + PK[n][1], 0);
        io.out('下列【新】软件包将被安装：\n  ' + todo.join(' ') + '\n升级了 0 个软件包，新安装了 ' + todo.length + ' 个软件包，要卸载 0 个软件包，有 ' + st.upgradable.length + ' 个软件包未被升级。\n需要下载 ' + kb(size) + ' 的归档。\n解压缩后会消耗 ' + kb(Math.round(size * 2.6)) + ' 的额外空间。\n');
        if (!yes && size > 300 && !(await confirm(io))) return 1;
        let i = 1;
        for (const n of todo) { io.out('获取:' + (i++) + ' http://cn.archive.ubuntu.com/ubuntu noble/universe amd64 ' + n + ' amd64 ' + PK[n][0] + ' [' + kb(PK[n][1]) + ']\n'); await sleep(io, 300 + PK[n][1] / 40); if (io.aborted) return 130; }
        io.out('已下载 ' + kb(size) + '，耗时 1秒 (' + kb(Math.round(size * .8)) + '/s)\n');
        for (const n of todo) {
          io.out('正在选中未选择的软件包 ' + n + '。\n(正在读取数据库 ... 系统当前共安装有 ' + (198765 + i * 37) + ' 个文件和目录。)\n准备解压 .../' + n + '_' + PK[n][0].replace(/^\d+:/, '') + '_amd64.deb  ...\n正在解压 ' + n + ' (' + PK[n][0] + ') ...\n');
          await sleep(io, 260);
        }
        for (const n of todo) { io.out('正在设置 ' + n + ' (' + PK[n][0] + ') ...\n'); await sleep(io, 180); if (SAI(n)) await S.installStoreApp(n, { quiet: true }); else if (!st.installed.includes(n)) st.installed.push(n); }
        io.out('正在处理用于 man-db (2.12.0-4build2) 的触发器 ...\n');
        if (todo.some(n => /gimp|vlc|tweaks/.test(n))) io.out('正在处理用于 desktop-file-utils (0.27-2build1) 的触发器 ...\n正在处理用于 hicolor-icon-theme (0.17-2) 的触发器 ...\n');
        saveApt(S, st);
        return 0;
      }
      if (sub === 'remove' || sub === 'purge' || sub === 'autoremove') {
        if (!isRoot(t)) return lockErr(io);
        await readingLists(io);
        if (sub === 'autoremove' && !names.length) { io.out('升级了 0 个软件包，新安装了 0 个软件包，要卸载 0 个软件包，有 ' + st.upgradable.length + ' 个软件包未被升级。\n'); return 0; }
        const todo = names.filter(n => isInst(n));
        names.filter(n => !isInst(n)).forEach(n => io.out('软件包 ' + n + ' 未安装，所以不会被卸载\n'));
        if (!todo.length) { io.out('升级了 0 个软件包，新安装了 0 个软件包，要卸载 0 个软件包，有 ' + st.upgradable.length + ' 个软件包未被升级。\n'); return 0; }
        if (todo.includes('ubuntu-desktop') || todo.includes('bash')) io.out(C('1;33', '警告：') + '将要卸载系统关键软件包！\n');
        io.out('下列软件包将被【卸载】：\n  ' + todo.join(' ') + '\n升级了 0 个软件包，新安装了 0 个软件包，要卸载 ' + todo.length + ' 个软件包，有 ' + st.upgradable.length + ' 个软件包未被升级。\n解压缩后将会空出 ' + kb(todo.reduce((a, n) => a + PK[n][1] * 2.6 | 0, 0)) + ' 的空间。\n');
        if (!yes && !(await confirm(io))) return 1;
        io.out('(正在读取数据库 ... 系统当前共安装有 198765 个文件和目录。)\n');
        for (const n of todo) { io.out('正在卸载 ' + n + ' (' + PK[n][0] + ') ...\n'); await sleep(io, 240); }
        todo.filter(SAI).forEach(n => S.uninstallStoreApp(n)); st.installed = st.installed.filter(n => !todo.includes(n)); st.upgradable = st.upgradable.filter(n => !todo.includes(n));
        io.out('正在处理用于 man-db (2.12.0-4build2) 的触发器 ...\n');
        saveApt(S, st);
        return 0;
      }
      if (sub === 'upgrade' || sub === 'full-upgrade' || sub === 'dist-upgrade') {
        if (!isRoot(t)) return lockErr(io);
        io.out('正在读取软件包列表... 完成\n正在分析软件包的依赖关系树... 完成\n正在读取状态信息... 完成\n正在计算更新... 完成\n');
        await sleep(io, 300);
        if (!st.upgradable.length) { io.out('升级了 0 个软件包，新安装了 0 个软件包，要卸载 0 个软件包，有 0 个软件包未被升级。\n'); return 0; }
        const up = st.upgradable.slice();
        io.out('下列软件包将被升级：\n  ' + up.join(' ') + '\n升级了 ' + up.length + ' 个软件包，新安装了 0 个软件包，要卸载 0 个软件包，有 0 个软件包未被升级。\n需要下载 ' + kb(up.reduce((a, n) => a + PK[n][1], 0)) + ' 的归档。\n');
        if (!yes && !(await confirm(io))) return 1;
        let i = 1;
        for (const n of up) { io.out('获取:' + (i++) + ' http://cn.archive.ubuntu.com/ubuntu noble-updates/main amd64 ' + n + ' amd64 ' + PK[n][0] + ' [' + kb(PK[n][1]) + ']\n'); await sleep(io, 260); }
        for (const n of up) { io.out('准备解压 .../' + n + '_amd64.deb  ...\n正在解压 ' + n + ' (' + PK[n][0] + ') 并覆盖 (' + PK[n][0].replace(/(\d)$/, d => Math.max(0, d - 1)) + ') ...\n'); await sleep(io, 200); }
        for (const n of up) { io.out('正在设置 ' + n + ' (' + PK[n][0] + ') ...\n'); await sleep(io, 120); }
        io.out('正在处理用于 libc-bin (2.39-0ubuntu8.3) 的触发器 ...\n');
        st.upgradable = []; saveApt(S, st);
        return 0;
      }
      if (sub === 'edit-sources') { S.launch('text-editor', { path: '/etc/apt/sources.list.d/ubuntu.sources' }); return 0; }
      io.err('E: 无效的操作 ' + sub + '\n');
      return 100;
    }

    const cmds = {
      apt: (a, io, t) => apt(a, io, t, false),
      'apt-get': (a, io, t) => apt(a, io, t, true),
      'apt-cache': (a, io, t) => apt(a[0] === 'policy' ? ['show'].concat(a.slice(1)) : a, io, t, true),
      dpkg(args, io) {
        const st = aptState(S);
        if (args[0] === '-l' || args[0] === '--list') {
          io.out('期望状态=未知(u)/安装(i)/删除(r)/清除(p)/保持(h)\n| 状态=未安装(n)/已安装(i)/仅存配置(c)/仅解压缩(U)/配置失败(F)/不完全安装(H)/触发器等待(W)/触发器未决(T)\n|/ 错误?=(无)/须重装(R) (状态，错误：大写=故障)\n||/ 名称                  版本                       体系结构     描述\n+++-=====================-==========================-============-=================================\n');
          st.installed.filter(n => !args[1] || n.indexOf(args[1].replace(/\*/g, '')) >= 0).sort().forEach(n => { const p = PKGS[n] || ['1.0', 0, '']; io.out('ii  ' + OSSim.Term.padR(n, 22) + OSSim.Term.padR(p[0], 27) + OSSim.Term.padR('amd64', 13) + p[2] + '\n'); });
          return 0;
        }
        if (args[0] === '-s' || args[0] === '--status') { const n = args[1], p = PKGS[n]; if (!p || !st.installed.includes(n)) { io.err('dpkg-query: 系统没有安装软件包 ' + n + '，因而没有可供使用的信息\n'); return 1; } io.out('Package: ' + n + '\nStatus: install ok installed\nPriority: optional\nArchitecture: amd64\nVersion: ' + p[0] + '\nDescription: ' + p[2] + '\n'); return 0; }
        if (args[0] === '-i') { io.err('dpkg: 错误: 请求的操作需要超级用户权限\n'); return 2; }
        if (args[0] === '--version') { io.out('Debian “dpkg” 软件包管理程序版本 1.22.6 (amd64)。\n'); return 0; }
        io.out('用法：dpkg [<选项>...] <命令>\n输入 dpkg --help 可获得安装和卸载软件包的帮助\n'); return 2;
      },
      async snap(args, io, t) {
        const SA = OSSim.storeApps;
        const P = OSSim.Term.padR;
        const sub = args[0];
        const names = args.slice(1).filter(x => x[0] !== '-');
        const storeRow = a => [a.id, a.version, String(100 + (a.id.length * 37) % 900), 'latest/stable', a.developer.replace(/\s/g, '') + '✓', '-'];
        const installedStore = () => (SA ? SA.installed(NS.OS_ID).map(id => SA.get(id)).filter(Boolean) : []);
        if (!sub || sub === 'list') {
          io.out(P('名称', 26) + P('版本', 18) + P('修订版本', 9) + P('追踪', 18) + P('发布者', 13) + '注记\n');
          SNAPS.concat(installedStore().map(storeRow)).sort((a, b) => a[0].localeCompare(b[0])).forEach(r => io.out(P(r[0], 26) + P(r[1], 18) + P(r[2], 9) + P(r[3], 18) + P(r[4], 13) + r[5] + '\n'));
          return 0;
        }
        if (sub === 'version') { io.out('snap    2.66.1+24.04\nsnapd   2.66.1+24.04\nseries  16\nubuntu  24.04\nkernel  ' + NS.KERNEL + '\n'); return 0; }
        if (sub === 'find' || sub === 'search') {
          const qs = (names[0] || '').toLowerCase();
          const list = (SA ? SA.list() : []).filter(a => !qs || (a.id + a.name + a.desc + a.category).toLowerCase().indexOf(qs) >= 0);
          if (!list.length) { io.err('找不到与“' + qs + '”匹配的结果\n'); return 1; }
          io.out(P('名称', 14) + P('版本', 10) + P('发布者', 16) + P('注记', 6) + '摘要\n');
          list.forEach(a => io.out(P(a.id, 14) + P(a.version, 10) + P(a.developer + '✓', 16) + P('-', 6) + a.name + '：' + a.desc + '\n'));
          return 0;
        }
        if (sub === 'install' || sub === 'remove') {
          const n = names[0];
          if (!n) { io.err('error: 未指定 snap 名称\n'); return 1; }
          if (!t.root && !t._sudo) { io.err('error: access denied (try with sudo)\n'); return 1; }
          if (SNAPS.some(r => r[0] === n)) { io.out(sub === 'install' ? 'snap "' + n + '" 已安装，参见 \'snap help refresh\'\n' : ''); if (sub === 'remove') { io.err('error: 无法移除 "' + n + '"：snap "' + n + '" 是系统必需的\n'); return 1; } return 0; }
          const a = SA && SA.get(n);
          if (!a) { io.err('error: snap "' + n + '" not found\n'); return 1; }
          const inst = SA.isInstalled(NS.OS_ID, n);
          if (sub === 'install') {
            if (inst) { io.out('snap "' + n + '" 已安装，参见 \'snap help refresh\'\n'); return 0; }
            for (const s of ['确保 snap "' + n + '" 的先决条件可用', '下载 snap "' + n + '"（来自频道 "stable"）', '获取并检查 snap "' + n + '" 的断言', '挂载 snap "' + n + '"', '设置 snap "' + n + '" 的安全配置文件', '运行 snap "' + n + '" 的安装钩子']) { io.out(s + '\n'); await sleep(io, 340); if (io.aborted) return 130; }
            await S.installStoreApp(n, { quiet: true });
            io.out(n + ' ' + a.version + ' 来自 ' + a.developer + '✓ 已安装\n');
          } else {
            if (!inst) { io.err('snap "' + n + '" 未安装\n'); return 1; }
            for (const s of ['停止 snap "' + n + '" 的服务', '保存 snap "' + n + '" 的数据', '移除 snap "' + n + '"']) { io.out(s + '\n'); await sleep(io, 300); }
            S.uninstallStoreApp(n);
            io.out(n + ' 已移除\n');
          }
          return 0;
        }
        if (sub === 'run') { const n = names[0]; if (SA && SA.isInstalled(NS.OS_ID, n)) { S.launch('sa:' + n); return 0; } io.err('error: snap "' + (n || '') + '" is not installed\n'); return 1; }
        if (sub === 'refresh') { if (!t.root && !t._sudo) { io.err('error: access denied (try with sudo)\n'); return 1; } await sleep(io, 900); io.out('所有 snap 均为最新。\n'); return 0; }
        if (sub === 'info') {
          const n = names[0];
          const r = SNAPS.find(x => x[0] === n), a = SA && SA.get(n);
          if (!r && !a) { io.err('error: no snap found for "' + (n || '') + '"\n'); return 1; }
          if (a) { io.out('name:      ' + a.id + '\nsummary:   ' + a.name + '：' + a.desc + '\npublisher: ' + a.developer + '✓\nlicense:   Proprietary\ndescription: |\n  ' + (a.longDesc || a.desc) + '\nchannels:\n  latest/stable: ' + a.version + '  (' + a.size + ')\n' + (SA.isInstalled(NS.OS_ID, n) ? 'installed: ' + a.version + '\n' : '')); return 0; }
          io.out('name:      ' + r[0] + '\npublisher: ' + r[4] + '\ntracking:  ' + r[3] + '\ninstalled: ' + r[1] + '  (' + r[2] + ')\n'); return 0;
        }
        io.err('error: unknown command "' + sub + '", see \'snap help\'.\n'); return 1;
      },
      async systemctl(args, io, t) {
        const sub = args[0] || 'list-units';
        const svc = (args[1] || '').replace(/\.service$/, '');
        if (sub === 'status') {
          if (!svc) { io.out(C('1;32', '●') + ' ' + NS.HOST + '\n    State: ' + C('1;32', 'running') + '\n    Units: 312 loaded (incl. loaded aliases)\n     Jobs: 0 queued\n   Failed: 0 units\n    Since: ' + new Date(Date.now() - 3600e3).toLocaleString('zh-CN') + '\n  systemd: 255.4-1ubuntu8.4\n'); return 0; }
          if (!SERVICES[svc]) { io.err('Unit ' + svc + '.service could not be found.\n'); return 4; }
          const off = /docker|apache2|ssh/.test(svc) && !(aptState(S).installed.includes(svc === 'ssh' ? 'openssh-server' : svc === 'docker' ? 'docker.io' : svc));
          if (off) { io.err('Unit ' + svc + '.service could not be found.\n'); return 4; }
          io.out(C('1;32', '●') + ' ' + svc + '.service - ' + SERVICES[svc] + '\n     Loaded: loaded (/usr/lib/systemd/system/' + svc + '.service; enabled; preset: enabled)\n     Active: ' + C('1;32', 'active (running)') + ' since ' + OSSim.u.fmtDate(new Date(Date.now() - 3500e3), 'ddd YYYY-MM-DD HH:mm:ss') + ' CST; 58min ago\n       Docs: man:' + svc + '(8)\n   Main PID: ' + (800 + svc.length * 37) + ' (' + svc + ')\n      Tasks: 3 (limit: 9387)\n     Memory: ' + (2 + svc.length) + '.4M (peak: ' + (4 + svc.length) + '.1M)\n        CPU: 312ms\n     CGroup: /system.slice/' + svc + '.service\n\n');
          return 0;
        }
        if (['start', 'stop', 'restart', 'enable', 'disable', 'reload'].includes(sub)) {
          if (!t.root && !t._sudo) {
            io.out('==== AUTHENTICATING FOR org.freedesktop.systemd1.manage-units ====\n需要认证才能管理系统服务或单元。\nAuthenticating as: ' + S.user.full + ',,, (' + S.user.name + ')\n');
            if (io.readLine) await io.readLine('Password: ', { hidden: true });
            io.out('==== AUTHENTICATION COMPLETE ====\n');
          }
          if (!SERVICES[svc]) { io.err('Failed to ' + sub + ' ' + svc + '.service: Unit ' + svc + '.service not found.\n'); return 5; }
          await sleep(io, 400);
          if (sub === 'enable') io.out('Synchronizing state of ' + svc + '.service with SysV service script with /usr/lib/systemd/systemd-sysv-install.\nExecuting: /usr/lib/systemd/systemd-sysv-install enable ' + svc + '\n');
          return 0;
        }
        if (sub === 'list-units' || sub === '--type=service') {
          const P = OSSim.Term.padR;
          io.out('  ' + P('UNIT', 34) + P('LOAD', 7) + P('ACTIVE', 7) + P('SUB', 8) + 'DESCRIPTION\n');
          Object.keys(SERVICES).filter(s => !/docker|apache2/.test(s)).forEach(s => io.out('  ' + P(s + '.service', 34) + P('loaded', 7) + P('active', 7) + P('running', 8) + SERVICES[s] + '\n'));
          io.out('\nLegend: LOAD   → Reflects whether the unit definition was properly loaded.\n        ACTIVE → The high-level unit activation state, i.e. generalization of SUB.\n        SUB    → The low-level unit activation state, values depend on unit type.\n\n9 loaded units listed.\n');
          return 0;
        }
        if (sub === 'poweroff' || sub === 'reboot' || sub === 'suspend') { NS.screens[sub === 'suspend' ? 'suspend' : 'shutdown'](S, sub === 'reboot' ? 'restart' : 'off'); return 0; }
        io.err('Unknown command verb \'' + sub + '\'.\n'); return 1;
      },
      hostnamectl(args, io, t) {
        if (args[0] === 'set-hostname' && args[1]) { if (!t.root && !t._sudo) { io.err('Could not set static hostname: Access denied\n'); return 1; } S.setOpt('hostname', args[1]); try { S.fs.write('/etc/hostname', args[1] + '\n'); } catch (e) {} return 0; }
        io.out(' Static hostname: ' + S.set.hostname + '\n       Icon name: computer-laptop\n         Chassis: laptop 💻\n      Machine ID: 3f9c2b7e6a5d4c1e8b2a0f9e7d6c5b4a\n         Boot ID: 7e1d9c2b3a4f5e6d8c7b9a0f1e2d3c4b\nOperating System: Ubuntu 24.04.1 LTS\n          Kernel: Linux ' + NS.KERNEL + '\n    Architecture: x86-64\n Hardware Vendor: BiliBiliOS\n  Hardware Model: Virtual Platform\nFirmware Version: 1.0.0\n   Firmware Date: Mon 2024-04-01\n    Firmware Age: 7month 2w 4d\n');
        return 0;
      },
      timedatectl(args, io) { const d = new Date(); io.out('               Local time: ' + OSSim.u.fmtDate(d, 'ddd YYYY-MM-DD HH:mm:ss') + ' CST\n           Universal time: ' + OSSim.u.fmtDate(new Date(d.getTime() + d.getTimezoneOffset() * 60000), 'ddd YYYY-MM-DD HH:mm:ss') + ' UTC\n                 RTC time: ' + OSSim.u.fmtDate(new Date(d.getTime() + d.getTimezoneOffset() * 60000), 'ddd YYYY-MM-DD HH:mm:ss') + '\n                Time zone: Asia/Shanghai (CST, +0800)\nSystem clock synchronized: yes\n              NTP service: active\n          RTC in local TZ: no\n'); return 0; },
      'update-manager'() { S.launch('app-center', { page: 'updates' }); return 0; },
      'gnome-control-center'(a) { S.launch('settings', { page: a[0] }); return 0; },
      nautilus(a, io) { S.launch('files', { path: a[0] ? io.resolve(a[0]) : NS.HOME }); return 0; },
      firefox(a) { S.launch('firefox', { url: a[0] }); return 0; },
      'gnome-calculator'() { S.launch('calculator'); return 0; },
      'gnome-system-monitor'() { S.launch('system-monitor'); return 0; },
      'gnome-mines'() { S.launch('mines'); return 0; },
      loupe(a, io) { S.launch('image-viewer', { path: a[0] ? io.resolve(a[0]) : null }); return 0; },
      'snap-store'() { S.launch('app-center'); return 0; },
      'app-center'() { S.launch('app-center'); return 0; },
      'gnome-terminal'() { S.launch('terminal', { fresh: true }); return 0; },
      'gnome-clocks'() { S.launch('clocks'); return 0; },
      yelp() { S.launch('help'); return 0; },
      'gnome-session-quit'(a) { NS.screens.endSessionDialog(S, a.includes('--power-off') ? 'off' : a.includes('--reboot') ? 'restart' : 'logout'); return 0; },
      'ubuntu-drivers'(a, io) { io.out(a[0] === 'devices' ? '== /sys/devices/pci0000:00/0000:00:02.0 ==\nmodalias : pci:v00008086d000046A6sv00001D72sd00001701bc03sc00i00\nvendor   : Intel Corporation\nmodel    : Alder Lake-P Integrated Graphics Controller\ndriver   : xserver-xorg-video-intel - distro free builtin\n\n' : '用法：ubuntu-drivers [选项] <命令>\n\n命令：\n  autoinstall  已弃用，请使用 "install"\n  devices      显示所有设备以及推荐的驱动\n  install      安装驱动\n  list         显示适用于此系统的驱动\n'); return 0; }
    };
    return cmds;
  }

  const LOGO_COLOR = '38;5;202';

  NS.defineApp({
    id: 'terminal', name: '终端', icon: 'terminal', desc: '使用命令行', keywords: ['shell', 'bash', 'console', 'command', '命令行', 'terminal', 'zhongduan'],
    w: 740, h: 470, minW: 360, minH: 200, winCls: 'ub-term-win',
    actions: [{ label: '新建窗口', opts: { fresh: true } }],
    render(body, api, opts) {
      const S = api.S;
      opts = opts || {};
      body.innerHTML = '<div class="ub-term-tabs"></div><div class="ub-term-stack"></div><div class="ub-term-find"><input class="ub-entry" placeholder="查找"><button class="ub-btn flat" data-f="up">' + ui.ic('go-up') + '</button><button class="ub-btn flat" data-f="down">' + ui.ic('go-down') + '</button><button class="ub-btn flat circular" data-f="x">' + ui.ic('window-close') + '</button></div>';
      api.hb.start.innerHTML = '<button class="ub-btn flat ub-hb-btn" data-a="newtab" title="新建标签页">' + ui.ic('tab-new') + '</button>';
      api.hb.end.innerHTML = '<button class="ub-btn flat ub-hb-btn" data-a="find" title="查找">' + ui.ic('edit-find') + '</button><button class="ub-btn flat ub-hb-btn" data-a="menu" title="菜单">' + ui.ic('open-menu') + '</button>';
      const tabsEl = q('.ub-term-tabs', body), stack = q('.ub-term-stack', body);
      const tabs = [];
      let cur = null, zoom = 1;
      const commands = makeCommands(S);
      const titleOf = t => S.user.name + '@' + S.set.hostname + ': ' + (t.cwd === NS.HOME ? '~' : t.cwd.indexOf(NS.HOME + '/') === 0 ? '~' + t.cwd.slice(NS.HOME.length) : t.cwd);
      function sys() {
        return {
          os: 'Ubuntu 24.04.1 LTS', kernel: 'Linux ' + NS.KERNEL, arch: 'x86_64', hostname: S.set.hostname,
          cpu: '12th Gen Intel i5-1240P (4) @ 4.400GHz', gpu: 'Intel Alder Lake-P GT2 [Iris Xe Graphics]', model: 'BiliBiliOS Virtual Platform', memory: 8 * 1024 ** 3,
          uptime: () => (performance.now() / 1000) + 1234,
          processes: () => NS.processList(S),
          kill: (pid) => NS.killPid(S, pid),
          open: (target) => {
            if (/^(https?:|www\.)/.test(target)) { S.launch('firefox', { url: target }); return true; }
            if (S.fs.exists(target)) { S.openFile(target); return true; }
            return false;
          },
          edit: (p) => { S.launch('text-editor', { path: p }); return true; },
          power: (a) => { if (a === 'reboot' || a === 'restart') NS.screens.shutdown(S, 'restart'); else if (a === 'logout') NS.screens.endSessionDialog(S, 'logout'); else NS.screens.shutdown(S, 'off'); return true; },
          neofetch: { color: LOGO_COLOR, info: { 'WM Theme': 'Yaru', Theme: 'Yaru [GTK2/3]', Icons: 'Yaru [GTK2/3]', Terminal: 'gnome-terminal', DE: 'GNOME 46.0' } }
        };
      }
      function addTab(cwd) {
        const pane = h('<div class="ub-term-pane"></div>');
        stack.appendChild(pane);
        const tab = { pane, term: null, title: '' };
        const t = OSSim.Term.create(pane, {
          fs: S.fs, dialect: 'bash', user: S.user.name, host: S.set.hostname, cwd: cwd || NS.HOME, sys: sys(), commands,
          onExit: () => closeTab(tab),
          onTitle: tt => { tab.title = tt; paint(); },
          onCwd: () => { tab.title = titleOf(t); paint(); }
        });
        tab.term = t;
        tab.title = titleOf(t);
        tabs.push(tab);
        select(tab);
        return tab;
      }
      function select(tab) {
        cur = tab;
        tabs.forEach(x => x.pane.classList.toggle('on', x === tab));
        paint();
        setTimeout(() => tab.term.focus(), 0);
        api.win.term = tab.term;
      }
      function closeTab(tab) {
        const i = tabs.indexOf(tab);
        if (i < 0) return;
        tabs.splice(i, 1);
        try { tab.term.dispose(); } catch (e) {}
        tab.pane.remove();
        if (!tabs.length) { api.close(); return; }
        select(tabs[Math.min(i, tabs.length - 1)]);
      }
      function paint() {
        if (!cur) return;
        api.setTitle(cur.title);
        body.classList.toggle('multi', tabs.length > 1);
        tabsEl.innerHTML = tabs.length > 1 ? tabs.map((t, i) => '<div class="ub-term-tab' + (t === cur ? ' on' : '') + '" data-i="' + i + '"><span class="tt">' + esc(t.title) + '</span><button class="ub-btn flat circular x">' + ui.ic('window-close') + '</button></div>').join('') : '';
      }
      tabsEl.addEventListener('click', e => {
        const tb = e.target.closest('.ub-term-tab'); if (!tb) return;
        const tab = tabs[+tb.getAttribute('data-i')];
        if (e.target.closest('.x')) closeTab(tab); else select(tab);
      });
      tabsEl.addEventListener('auxclick', e => { const tb = e.target.closest('.ub-term-tab'); if (tb && e.button === 1) closeTab(tabs[+tb.getAttribute('data-i')]); });
      function setZoom(z) { zoom = Math.max(.6, Math.min(2.2, z)); body.style.setProperty('--term-zoom', zoom); }
      const find = q('.ub-term-find', body), findIn = q('input', find);
      function doFind(dir) {
        const s = findIn.value; if (!s || !cur) return;
        if (window.find) { const sel = window.getSelection(); if (!cur.pane.contains(sel.anchorNode)) { sel.removeAllRanges(); } window.find(s, false, dir === 'up', true); }
      }
      find.addEventListener('click', e => { const b = e.target.closest('[data-f]'); if (!b) return; const f = b.getAttribute('data-f'); if (f === 'x') { body.classList.remove('finding'); cur && cur.term.focus(); } else doFind(f); });
      findIn.addEventListener('keydown', e => { if (e.key === 'Enter') doFind(e.shiftKey ? 'up' : 'down'); if (e.key === 'Escape') { body.classList.remove('finding'); cur && cur.term.focus(); } });
      function menu(pos) {
        api.menu([
          { label: '新建窗口', accel: 'Shift+Ctrl+N', action: () => S.launch('terminal', { fresh: true }) },
          { label: '新建标签页', accel: 'Shift+Ctrl+T', action: () => addTab(cur && cur.term.cwd) },
          { sep: true },
          { label: '全屏', accel: 'F11', action: () => api.win.toggleMax() },
          { html: '<div class="ub-menu-zoom"><span>缩放</span><span class="flex"></span><button class="ub-btn flat circular" data-z="-">' + ui.ic('zoom-out') + '</button><span class="pct">' + Math.round(zoom * 100) + '%</span><button class="ub-btn flat circular" data-z="+">' + ui.ic('zoom-in') + '</button></div>', mount: x => x.addEventListener('click', e => { const b = e.target.closest('[data-z]'); if (!b) return; e.stopPropagation(); setZoom(zoom + (b.getAttribute('data-z') === '+' ? .1 : -.1)); q('.pct', x).textContent = Math.round(zoom * 100) + '%'; }) },
          { sep: true },
          { label: '查找…', accel: 'Shift+Ctrl+F', action: () => { body.classList.add('finding'); findIn.focus(); } },
          { label: '清除滚动历史', action: () => cur && cur.term.clear() },
          { sep: true },
          { label: '首选项', action: () => api.alert({ title: '首选项', body: '配置文件“未命名”\n字体：Ubuntu Sans Mono 12\n配色方案：Ubuntu（茄紫背景）\n\nBiliBiliOS 中只读展示。' }) },
          { label: '键盘快捷键', action: () => api.alert({ title: '键盘快捷键', body: 'Shift+Ctrl+T  新建标签页\nShift+Ctrl+N  新建窗口\nShift+Ctrl+W  关闭标签页\nShift+Ctrl+C / V  复制 / 粘贴\nCtrl+L  清屏\nCtrl+C  中断\nCtrl++ / Ctrl+-  放大 / 缩小' }) },
          { label: '帮助', accel: 'F1', action: () => S.launch('help', { page: 'terminal' }) },
          { label: '关于 终端', action: () => api.alert({ title: '终端', body: 'GNOME Terminal 3.52.0（BiliBiliOS 复刻）\n使用 VTE 0.76 风格渲染\n\n界面复刻学习作品，与 GNOME 项目及 Canonical 无关。' }) }
        ], pos, { cls: 'ub-hb-menu' });
      }
      api.hb.el.addEventListener('click', e => {
        const b = e.target.closest('[data-a]'); if (!b) return;
        const a = b.getAttribute('data-a');
        if (a === 'newtab') addTab(cur && cur.term.cwd);
        else if (a === 'find') { body.classList.toggle('finding'); if (body.classList.contains('finding')) findIn.focus(); else cur && cur.term.focus(); }
        else if (a === 'menu') menu({ anchor: b, side: 'bottom', align: 'end', gap: 4 });
      });
      stack.addEventListener('contextmenu', e => {
        e.preventDefault();
        const sel = String(window.getSelection());
        const p = api.point(e);
        api.menu([
          { label: '复制', accel: 'Shift+Ctrl+C', disabled: !sel, action: () => { try { navigator.clipboard.writeText(sel); } catch (x) {} } },
          { label: '粘贴', accel: 'Shift+Ctrl+V', action: async () => { try { const tx = await navigator.clipboard.readText(); cur.term.write && cur.term.focus(); document.execCommand('insertText', false, tx); } catch (x) {} } },
          { sep: true },
          { label: '只读', checked: false, action: () => {} },
          { sep: true },
          { label: '新建窗口', action: () => S.launch('terminal', { fresh: true, cwd: cur.term.cwd }) },
          { label: '新建标签页', action: () => addTab(cur.term.cwd) },
          { sep: true },
          { label: '显示菜单栏', checked: false, action: () => {} },
          { label: '首选项', action: () => menu(p) }
        ], p);
      });
      body.addEventListener('keydown', e => {
        if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 't') { e.preventDefault(); e.stopPropagation(); addTab(cur && cur.term.cwd); }
        else if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'w') { e.preventDefault(); e.stopPropagation(); cur && closeTab(cur); }
        else if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'n') { e.preventDefault(); e.stopPropagation(); S.launch('terminal', { fresh: true }); }
        else if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'f') { e.preventDefault(); body.classList.add('finding'); findIn.focus(); }
        else if (e.ctrlKey && (e.key === '+' || e.key === '=')) { e.preventDefault(); setZoom(zoom + .1); }
        else if (e.ctrlKey && e.key === '-') { e.preventDefault(); setZoom(zoom - .1); }
        else if (e.ctrlKey && e.key === '0') { e.preventDefault(); setZoom(1); }
      }, true);
      addTab(opts.cwd);
      api.win.on('focus', () => { if (cur) setTimeout(() => cur.term.focus(), 0); });
      api.cleanup(() => tabs.forEach(t => { try { t.term.dispose(); } catch (e) {} }));
      if (opts.run) setTimeout(() => cur.term.exec(opts.run), 200);
    }
  });

  /* 进程列表（给 ps / top / 系统监视器 共用） */
  NS.processList = function (S) {
    const base = [
      [1, 'systemd', 'root', 0, 0.1, '/sbin/init splash'], [2, 'kthreadd', 'root', 0, 0, '[kthreadd]'], [412, 'systemd-journal', 'root', 0, 0.3, '/usr/lib/systemd/systemd-journald'],
      [612, 'systemd-resolve', 'systemd-resolve', 0, 0.2, '/usr/lib/systemd/systemd-resolved'], [801, 'NetworkManager', 'root', 0.1, 0.4, '/usr/sbin/NetworkManager --no-daemon'],
      [812, 'snapd', 'root', 0, 0.6, '/usr/lib/snapd/snapd'], [845, 'gdm3', 'root', 0, 0.1, '/usr/sbin/gdm3'], [1288, 'pipewire', S.user.name, 0.3, 0.2, '/usr/bin/pipewire'],
      [1290, 'wireplumber', S.user.name, 0.1, 0.4, '/usr/bin/wireplumber'], [1520, 'gnome-shell', S.user.name, 2.4, 4.8, '/usr/bin/gnome-shell'],
      [1588, 'ibus-daemon', S.user.name, 0.1, 0.3, 'ibus-daemon --panel disable'], [1702, 'gsd-power', S.user.name, 0, 0.3, '/usr/libexec/gsd-power'], [1907, 'Xwayland', S.user.name, 0.2, 1.1, '/usr/bin/Xwayland :0 -rootless'],
      [2104, 'gjs', S.user.name, 0.1, 1.2, '/usr/bin/gjs -m /usr/share/gnome-shell/extensions/ding@rastersoft.com/app/ding.js'], [2210, 'tracker-miner-f', S.user.name, 0, 0.9, '/usr/libexec/tracker-miner-fs-3']
    ];
    const EXE = { files: 'nautilus', terminal: 'gnome-terminal-server', 'text-editor': 'gnome-text-editor', settings: 'gnome-control-center', calculator: 'gnome-calculator', firefox: 'firefox', 'app-center': 'snap-store', 'system-monitor': 'gnome-system-monitor', 'image-viewer': 'loupe', mines: 'gnome-mines', clocks: 'gnome-clocks', help: 'yelp' };
    const out = base.map(b => ({ pid: b[0], name: b[1], user: b[2], cpu: b[3], mem: b[4], cmd: b[5] }));
    if (S.wm) {
      const seen = {};
      S.wm.list().forEach((w, i) => {
        if (seen[w.app] && w.app !== 'firefox') return; seen[w.app] = true;
        const pid = 3000 + (parseInt(w.id.slice(1), 10) || i) * 17;
        out.push({ pid, name: EXE[w.app] || w.app, user: S.user.name, cpu: w.app === 'firefox' ? 3.1 : 0.4, mem: w.app === 'firefox' ? 6.2 : 1.1, cmd: '/usr/bin/' + (EXE[w.app] || w.app), win: w.id });
        if (w.app === 'terminal') out.push({ pid: pid + 5, name: 'bash', user: S.user.name, cpu: 0, mem: 0.1, cmd: 'bash' });
      });
    }
    return out;
  };
  NS.killPid = function (S, pid) {
    const p = NS.processList(S).find(x => x.pid === +pid);
    if (!p) return false;
    if (p.win) { const w = S.wm.byId(p.win); if (w) { S.wm.findAll(w.app).forEach(x => x.close(true)); return true; } }
    if (p.name === 'gnome-shell') { S.notify({ app: 'GNOME Shell', title: '正在重新启动…', body: 'GNOME Shell 已重新启动' }); return true; }
    return true;
  };
})();
