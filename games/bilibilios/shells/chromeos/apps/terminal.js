/* ===========================================================
   ChromeOS · apps/terminal.js —— 终端：开启 Linux 后是 Crostini 风格的 penguin 容器（bash，user@penguin），
   没开启（或 Ctrl+Alt+T）时是 crosh。命令引擎来自 core/term.js（bash 方言），这里补充 crosh 命令、apt、cowsay、fortune。
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.chromeos;
  const { h, q, qa, esc } = OSSim.u;
  const ic = (n, c) => NS.ic(n, c);
  const LOGO = ['      .--.      ', '     |o_o |     ', '     |:_/ |     ', '    //   \\ \\    ', '   (|     | )   ', "  /'\\_   _/`\\   ", '  \\___)=(___/   '];
  const PKGS = { cowsay: '一只会说话的 ASCII 牛', fortune: '随机格言', figlet: '大字横幅（简化版）', tree: '树状目录列表（已内置）', htop: '进程查看器（已内置）' };

  function cow(text) {
    const lines = String(text || '哞！').split('\n'), w = Math.max.apply(null, lines.map(l => l.length));
    return ' ' + '_'.repeat(w + 2) + '\n' + lines.map((l, i) => (lines.length === 1 ? '< ' : i === 0 ? '/ ' : i === lines.length - 1 ? '\\ ' : '| ') + l + ' '.repeat(w - l.length) + (lines.length === 1 ? ' >' : i === 0 ? ' \\' : i === lines.length - 1 ? ' /' : ' |')).join('\n') + '\n ' + '-'.repeat(w + 2) + '\n        \\   ^__^\n         \\  (oo)\\_______\n            (__)\\       )\\/\\\n                ||----w |\n                ||     ||\n';
  }
  const FORTUNES = ['千里之行，始于足下。', '学而不思则罔，思而不学则殆。', '代码写得好不好，要看三个月后你还看不看得懂。', '过早优化是万恶之源。', '先让它工作，再让它正确，最后让它快。', '不积跬步，无以至千里。'];

  function commands(S, mode, openCtl) {
    const inst = () => S.store.get('apt', []) || [];
    const cmds = {
      cowsay(args, io) { if (inst().indexOf('cowsay') < 0) { io.err('bash: cowsay: 未找到命令（试试 sudo apt install cowsay）\n'); return 127; } io.out(cow(args.join(' '))); },
      fortune(args, io) { if (inst().indexOf('fortune') < 0) { io.err('bash: fortune: 未找到命令（试试 sudo apt install fortune）\n'); return 127; } io.out(FORTUNES[Math.floor(Math.random() * FORTUNES.length)] + '\n'); },
      figlet(args, io) { if (inst().indexOf('figlet') < 0) { io.err('bash: figlet: 未找到命令（试试 sudo apt install figlet）\n'); return 127; } io.out('\n ' + args.join(' ').toUpperCase().split('').join(' ') + '\n ' + '=' .repeat(Math.max(1, args.join(' ').length * 2)) + '\n'); },
      apt(args, io) {
        const sub = args.filter(a => a[0] !== '-')[0], names = args.filter(a => a[0] !== '-').slice(1);
        if (sub === 'update') { io.out('命中:1 http://deb.debian.org/debian bookworm InRelease\n正在读取软件包列表... 完成\n所有软件包均为最新。\n'); return; }
        if (sub === 'install') {
          if (!names.length) { io.err('E: 未指定要安装的软件包\n'); return 100; }
          const cur = inst();
          for (const n of names) { if (!PKGS[n]) { io.err('E: 无法定位软件包 ' + n + '\n'); return 100; } if (cur.indexOf(n) < 0) { cur.push(n); io.out('正在安装 ' + n + ' ...\n设置 ' + n + ' (1.0-1) ...\n'); } else io.out(n + ' 已经是最新版本。\n'); }
          S.store.set('apt', cur); return;
        }
        if (sub === 'remove') { S.store.set('apt', inst().filter(x => names.indexOf(x) < 0)); io.out('已移除 ' + names.join(' ') + '\n'); return; }
        if (sub === 'list' || sub === 'search') { Object.keys(PKGS).forEach(k => io.out(k + '/stable ' + (inst().indexOf(k) >= 0 ? '[已安装]' : '') + ' - ' + PKGS[k] + '\n')); return; }
        io.out('用法：apt [update|install|remove|list] [软件包]\n');
      }
    };
    /* Crostini 的 penguin 容器里 sudo 不要密码（原来会弹"[sudo] user 的密码"，接下来输入的那行命令被当成密码吃掉） */
    if (mode === 'linux' && OSSim.Term && OSSim.Term.posix && OSSim.Term.posix.sudo) cmds.sudo = (args, io, t) => { if (t) t._sudoUntil = Infinity; return OSSim.Term.posix.sudo(args, io, t); };
    if (mode === 'crosh') {
      Object.assign(cmds, {
        help(a, io) { io.out('可用命令：\n  help      显示此帮助\n  shell     进入 Linux 开发环境（需先在设置中开启）\n  ping      测试网络连通性\n  version   显示 ChromeOS 版本\n  top       查看进程\n  battery_test  电池信息\n  exit      关闭终端\n\n也支持常见的 bash 命令（ls、cat、echo……）。\n'); },
        shell(a, io) { if (!S.linuxOn()) { io.err('尚未开启 Linux 开发环境。请前往 设置 → Linux 开发环境。\n'); return 1; } io.out('正在连接到 penguin 容器…\n'); openCtl.switchToLinux(); },
        ping(a, io) { const host = a[0]; if (!host) { io.err('用法：ping <主机>\n'); return 1; } if (!S.set.wifi || S.set.airplane) { io.err('ping: 网络不可用\n'); return 1; } io.out('PING ' + host + ': 56 数据字节\n'); for (let i = 0; i < 4; i++) io.out('64 字节来自 ' + host + ': icmp_seq=' + i + ' ttl=57 时间=' + (12 + Math.random() * 20).toFixed(1) + ' ms\n'); io.out('4 个数据包已发送，4 个已接收，0% 丢包\n'); },
        version(a, io) { io.out('ChromeOS 版本 ' + S.set.version + '（正式版本）64 位\n'); },
        battery_test(a, io) { io.out('电量：' + Math.round(S.battery.level * 100) + '%，' + (S.battery.charging ? '正在充电' : '放电中') + '\n'); },
        top(a, io) { io.out('PID  进程\n' + S.wm.list().map((w, i) => String(2000 + i) + '  ' + w.title).join('\n') + '\n'); }
      });
    }
    return cmds;
  }

  NS.defineApp({
    id: 'terminal', name: '终端', w: 780, h: 480, minW: 360, minH: 220, winCls: 'cr-term-win', keywords: ['terminal', 'crosh', 'linux', 'bash', 'zhongduan', 'penguin', '命令行'],
    reuse(win, o) { if (o.crosh && win.api.crosh) win.api.crosh(); },
    render(body, api) {
      const S = api.S; let term = null, mode = null;
      body.classList.add('cr-term');
      function sys(m) {
        return { os: m === 'linux' ? 'Debian GNU/Linux 12 (bookworm)' : 'ChromeOS ' + S.set.version, kernel: m === 'linux' ? 'Linux 6.6.30-crostini' : 'Linux 6.6.30-chromeos', arch: 'x86_64', hostname: m === 'linux' ? 'penguin' : 'localhost', cpu: 'BiliBiliOS 虚拟 8 核', gpu: 'BiliBiliOS Virtual GPU', model: 'BiliBiliOS Chromebook Plus', memory: 8 * 1024 ** 3, uptime: () => performance.now() / 1000 + 600,
          processes: () => S.wm.list().map((w, i) => ({ pid: 2000 + i, name: w.title, user: m === 'linux' ? 'user' : 'chronos', cpu: 0.5 + (i * 1.7) % 6, mem: 1 + (i * 3.1) % 9, cmd: w.app })),
          kill: pid => { const w = S.wm.list()[pid - 2000]; if (w && w.app !== 'terminal') { w.close(); return true; } return false; },
          open: t => { if (/^(https?:|www\.)/.test(t)) { S.launch('browser', { url: /^www\./.test(t) ? 'http://' + t : t, fresh: true }); return true; } if (t && S.fs.exists(t)) { S.openFile(t); return true; } return false; },
          edit: p => { S.launch('editor', { path: p }); return true; }, power: a => S.power(a === 'reboot' || a === 'restart' ? 'restart' : 'off'),
          neofetch: { logo: LOGO, color: m === 'linux' ? '38;5;177' : '38;5;75', info: { Shell: 'bash', DE: 'ChromeOS', Terminal: 'crosh/crostini' } } };
      }
      function open(m) {
        if (term) { try { term.dispose(); } catch (e) {} body.innerHTML = ''; }
        mode = m; const linux = m === 'linux';
        const ctl = { switchToLinux: () => setTimeout(() => open('linux'), 300) };
        term = OSSim.Term.create(body, {
          fs: S.fs, dialect: 'bash', user: linux ? 'user' : 'chronos', host: linux ? 'penguin' : 'localhost', cwd: linux ? S.paths.linux : S.paths.dl, sys: sys(m), commands: commands(S, linux ? 'linux' : 'crosh', ctl),
          banner: linux ? 'Linux penguin 6.6.30-crostini #1 SMP x86_64\n欢迎使用 Linux 开发环境（Debian 12）。输入 help 查看常用命令。\n' : 'Welcome to crosh, the ChromeOS developer shell.\n\n如果你不是在开发 ChromeOS，请不要把任何东西粘贴到这里。输入 help 查看命令列表。\n\n',
          prompt: linux ? undefined : (() => 'crosh> '),
          onExit: () => { if (!linux || mode !== 'linux') api.close(); else if (!S.linuxOn()) api.close(); else api.close(); },
          onTitle: t => api.setTitle(t + ' - 终端')
        });
        api.setTitle(linux ? 'user@penguin: ~ - 终端' : 'crosh - 终端'); api.win.term = term; setTimeout(() => term.focus(), 30);
      }
      api.crosh = () => open('crosh');
      body.addEventListener('contextmenu', e => { e.preventDefault(); NS.ui.menu([{ label: '清屏', icon: 'backspace', action: () => term.clear() }, { label: mode === 'linux' ? '切换到 crosh' : '切换到 Linux（penguin）', icon: 'terminal', disabled: mode !== 'linux' && !S.linuxOn(), action: () => open(mode === 'linux' ? 'crosh' : 'linux') }], NS.ui.point(e)); });
      api.win.on('focus', () => term && term.focus());
      api.onClose(() => { try { term && term.dispose(); } catch (e) {} });
      open(S.linuxOn() && !api.opts.crosh ? 'linux' : 'crosh');
    }
  });
})();
