/* ===========================================================
   OSSim 内核 · term-win.js —— cmd.exe 与 Windows PowerShell 命令（简体中文 Windows 输出格式）
   sys.winver：'xp'（5.1.2600）| '7'（6.1.7601）——影响版本号、日期格式、可用命令
   sys.open(target, { app })：notepad/calc/start 等外部程序交给系统外壳打开
   sys.power('shutdown'|'restart'|'logoff')：shutdown 命令
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  const Term = OSSim.Term;
  const W = Term.win, PS = Term.ps;
  const { padL, padR, strW, parseOpts } = Term;
  const C = (code, s) => '\x1b[' + code + 'm' + s + '\x1b[0m';
  const xp = io => (io.sys.winver || '7') === 'xp';
  const comma = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const dstr = (io, ms) => OSSim.u.fmtDate(new Date(ms), xp(io) ? 'YYYY-MM-DD  HH:mm' : 'YYYY/MM/DD  HH:mm');
  const SERIAL = '5C3A-8F21';

  /* /x 风格开关解析：flagsOf(['/s','/Q','x']) → { flags:{s:true,q:true}, rest:['x'] } */
  function sw(args) {
    const flags = {}, rest = [];
    args.forEach(a => {
      const m = /^\/([a-z?])(?::?(.*))?$/i.exec(a);
      if (m) flags[m[1].toLowerCase()] = m[2] || true; else rest.push(a);
    });
    return { flags, rest };
  }
  function drivesOf(fs) { try { return fs.list('', null, { hidden: true }).filter(s => /^[A-Z]:$/i.test(s.name)).map(s => s.name.toUpperCase()); } catch (e) { return ['C:']; } }
  function freeBytes(io, drive) { const used = io.fs.usage(drive); return Math.max(0, (drive === 'C:' ? (xp(io) ? 21.5 : 63.2) : 98.4) * 1024 ** 3 - used - (drive === 'C:' ? 9.8 * 1024 ** 3 : 1.2 * 1024 ** 3)); }

  /* ---------- 盘符切换 ---------- */
  W._drive = function (args, io, t) {
    const d = io.argv[0].toUpperCase();
    if (!io.fs.exists(d + '\\')) { io.err('系统找不到指定的驱动器。\n'); return 1; }
    t._driveCwd = t._driveCwd || {};
    t._driveCwd[t.cwd.slice(0, 2).toUpperCase()] = t.cwd;
    io.setCwd(t._driveCwd[d] || io.fs.norm(d + '\\'));
    return 0;
  };

  /* ---------- 目录 ---------- */
  W.dir = function (args, io, t) {
    const { flags, rest } = sw(args);
    const target = rest[0] || '.';
    let dirPath, pattern = null;
    const abs = io.fs.norm(target, t.cwd);
    if (/[*?]/.test(target)) { dirPath = io.fs.dirname(abs); pattern = Term.globToRe(abs.split('\\').pop(), true); }
    else if (io.fs.isDir(abs)) dirPath = abs;
    else if (io.fs.isFile(abs)) { dirPath = io.fs.dirname(abs); pattern = Term.globToRe(abs.split('\\').pop(), true); }
    else {
      io.out(' 驱动器 ' + abs[0] + ' 中的卷没有标签。\n 卷的序列号是 ' + SERIAL + '\n\n ' + io.fs.display(io.fs.isDir(io.fs.dirname(abs)) ? io.fs.dirname(abs) : t.cwd) + ' 的目录\n\n');
      io.err('找不到文件\n'); return 1;
    }
    const drive = dirPath.slice(0, 2);
    const head = ' 驱动器 ' + drive[0] + ' 中的卷' + (drive === 'C:' ? '没有标签。' : '是 数据') + '\n 卷的序列号是 ' + SERIAL + '\n';
    let totalFiles = 0, totalBytes = 0, totalDirs = 0;
    const listOne = (dp, showHeader) => {
      let items = io.fs.list(dp, null, { hidden: !!flags.a });
      if (pattern) items = items.filter(s => pattern.test(s.name));
      if (flags.o) { const k = String(flags.o).toLowerCase(); if (/s/.test(k)) items.sort((a, b) => a.size - b.size); else if (/d/.test(k)) items.sort((a, b) => a.mtime - b.mtime); if (/-/.test(k)) items.reverse(); }
      if (flags.a === 'd' || flags.a === 'D') items = items.filter(s => s.isDir);
      const st = io.fs.stat(dp);
      const isRoot = /^[A-Z]:\\?$/i.test(io.fs.display(dp));
      if (flags.b) { items.forEach(s => io.out((flags.s ? io.fs.display(s.path) : s.name) + '\n')); return items; }
      if (showHeader) io.out('\n ' + io.fs.display(dp) + ' 的目录\n\n');
      let nf = 0, nb = 0, nd = 0;
      const rows = [];
      if (!pattern && !isRoot) { rows.push(['.', st, true]); rows.push(['..', st, true]); nd += 2; }
      items.forEach(s => { rows.push([s.name, s, s.isDir]); if (s.isDir) nd++; else { nf++; nb += s.size; } });
      if (flags.w) {
        io.out(io.columns(rows.map(r => r[2] ? '[' + r[0] + ']' : r[0])));
      } else rows.forEach(([name, s, isDir]) => io.out(dstr(io, s.mtime) + (isDir ? '    ' + padR('<DIR>', 15) : padL(comma(s.size), 18) + ' ') + name + '\n'));
      io.out(padL(String(nf), 16) + ' 个文件' + padL(comma(nb), 15) + ' 字节\n');
      if (!flags.s) io.out(padL(String(nd), 16) + ' 个目录' + padL(comma(freeBytes(io, drive)), 15) + ' 可用字节\n');
      totalFiles += nf; totalBytes += nb; totalDirs += nd;
      return items;
    };
    if (flags.b && !flags.s) { listOne(dirPath, false); return 0; }
    if (!flags.b) io.out(head);
    if (flags.s) {
      (function rec(dp) { const items = listOne(dp, true); items.filter(s => s.isDir).forEach(s => rec(s.path)); })(dirPath);
      if (!flags.b) io.out('\n     所列文件总数:\n' + padL(String(totalFiles), 16) + ' 个文件' + padL(comma(totalBytes), 15) + ' 字节\n' + padL(String(totalDirs), 16) + ' 个目录 ' + padL(comma(freeBytes(io, drive)), 15) + ' 可用字节\n');
    } else listOne(dirPath, true);
    return 0;
  };
  W.cd = function (args, io, t) {
    const { flags, rest } = sw(args);
    let p = rest.join(' ').replace(/^"|"$/g, '');
    if (!p) { io.out(io.fs.display(t.cwd) + '\n'); return 0; }
    const abs = io.fs.norm(p, t.cwd);
    if (!io.fs.isDir(abs)) { io.err(io.fs.isFile(abs) ? '目录名称无效。\n' : '系统找不到指定的路径。\n'); return 1; }
    const sameDrive = abs.slice(0, 2).toUpperCase() === t.cwd.slice(0, 2).toUpperCase();
    t._driveCwd = t._driveCwd || {};
    if (!sameDrive && !flags.d) { t._driveCwd[abs.slice(0, 2).toUpperCase()] = abs; return 0; }
    io.setCwd(abs);
    return 0;
  };
  W.chdir = W.cd;
  W.md = function (args, io, t) {
    if (!args.length) { io.err('命令语法不正确。\n'); return 1; }
    let code = 0;
    args.forEach(p => {
      p = p.replace(/^"|"$/g, '');
      if (io.fs.exists(p, t.cwd)) { io.err('子目录或文件 ' + p + ' 已经存在。\n'); code = 1; return; }
      io.fs.mkdir(p, { cwd: t.cwd, parents: true });
    });
    return code;
  };
  W.mkdir = W.md;
  W.rd = async function (args, io, t) {
    const { flags, rest } = sw(args);
    if (!rest.length) { io.err('命令语法不正确。\n'); return 1; }
    for (const p0 of rest) {
      const p = p0.replace(/^"|"$/g, '');
      const st = io.fs.stat(p, t.cwd);
      if (!st) { io.err('系统找不到指定的文件。\n'); return 2; }
      if (!st.isDir) { io.err('目录名称无效。\n'); return 267; }
      if (!flags.s && io.fs.list(st.path, null, { hidden: true }).length) { io.err('目录不是空的。\n'); return 145; }
      if (flags.s && !flags.q) { const a = await io.readLine(p + ', 是否确认(Y/N)? '); if (!a || !/^y/i.test(a)) continue; }
      if ((t.cwd + '\\').toLowerCase().indexOf((st.path + '\\').toLowerCase()) === 0) { io.err('另一个程序正在使用此文件，进程无法访问。\n'); return 32; }
      io.fs.rm(st.path, { recursive: true });
    }
    return 0;
  };
  W.rmdir = W.rd;
  W.del = async function (args, io, t) {
    const { flags, rest } = sw(args);
    if (!rest.length) { io.err('命令语法不正确。\n'); return 1; }
    let code = 0;
    for (const p0 of rest) {
      const p = p0.replace(/^"|"$/g, '');
      const abs = io.fs.norm(p, t.cwd);
      let targets = [];
      if (/[*?]/.test(p)) {
        const dp = io.fs.dirname(abs), re = Term.globToRe(abs.split('\\').pop(), true);
        try { targets = io.fs.list(dp, null, { hidden: true }).filter(s => !s.isDir && re.test(s.name)).map(s => s.path); } catch (e) {}
        if (p === '*' || p === '*.*' || /\\\*(\.\*)?$/.test(p)) { if (!flags.q) { const a = await io.readLine(io.fs.display(dp) + '\\*, 是否确认(Y/N)? '); if (!a || !/^y/i.test(a)) continue; } }
      } else if (io.fs.isDir(abs)) {
        if (!flags.q) { const a = await io.readLine(io.fs.display(abs) + '\\*, 是否确认(Y/N)? '); if (!a || !/^y/i.test(a)) continue; }
        targets = io.fs.list(abs, null, { hidden: true }).filter(s => !s.isDir).map(s => s.path);
      } else if (io.fs.isFile(abs)) targets = [abs];
      if (!targets.length) { io.err('找不到 ' + io.fs.display(abs) + '\n'); code = 1; continue; }
      targets.forEach(x => { io.fs.rm(x); if (flags.s) io.out('删除文件 - ' + io.fs.display(x) + '\n'); });
    }
    return code;
  };
  W.erase = W.del;
  W.ren = function (args, io, t) {
    const rest = sw(args).rest.map(a => a.replace(/^"|"$/g, ''));
    if (rest.length < 2) { io.err('命令语法不正确。\n'); return 1; }
    if (/[\\/]/.test(rest[1])) { io.err('命令语法不正确。\n'); return 1; }
    const src = io.fs.norm(rest[0], t.cwd);
    if (!io.fs.exists(src)) { io.err('系统找不到指定的文件。\n'); return 1; }
    const dst = io.fs.norm(rest[1], io.fs.dirname(src));
    if (io.fs.exists(dst) && dst.toLowerCase() !== src.toLowerCase()) { io.err('存在一个重名文件，或是找不到文件。\n'); return 1; }
    io.fs.mv(src, dst, { overwrite: true });
    return 0;
  };
  W.rename = W.ren;
  W.copy = async function (args, io, t) {
    const { flags, rest } = sw(args);
    const r = rest.map(a => a.replace(/^"|"$/g, ''));
    if (!r.length) { io.err('命令语法不正确。\n'); return 1; }
    const src = io.fs.norm(r[0], t.cwd);
    let files = [];
    if (/[*?]/.test(r[0])) { const re = Term.globToRe(src.split('\\').pop(), true); files = io.fs.list(io.fs.dirname(src)).filter(s => !s.isDir && re.test(s.name)).map(s => s.path); }
    else if (io.fs.isDir(src)) files = io.fs.list(src).filter(s => !s.isDir).map(s => s.path);
    else if (io.fs.isFile(src)) files = [src];
    if (!files.length) { io.err('系统找不到指定的文件。\n'); io.out('已复制         0 个文件。\n'); return 1; }
    const dst = r[1] ? io.fs.norm(r[1], t.cwd) : t.cwd;
    let n = 0;
    for (const f of files) {
      let target = io.fs.isDir(dst) ? io.fs.norm(f.split('\\').pop(), dst) : dst;
      if (io.fs.exists(target) && !flags.y) { const a = await io.readLine('覆盖 ' + io.fs.display(target) + ' 吗? (Yes/No/All): '); if (!a || !/^[ya]/i.test(a)) continue; }
      if (files.length > 1 || /[*?]/.test(r[0])) io.out(f.split('\\').pop() + '\n');
      io.fs.cp(f, target, { overwrite: true }); n++;
    }
    io.out('已复制' + padL(String(n), 10) + ' 个文件。\n');
    return 0;
  };
  W.xcopy = W.copy;
  W.move = function (args, io, t) {
    const r = sw(args).rest.map(a => a.replace(/^"|"$/g, ''));
    if (r.length < 2) { io.err('命令语法不正确。\n'); return 1; }
    const src = io.fs.norm(r[0], t.cwd);
    if (!io.fs.exists(src)) { io.err('系统找不到指定的文件。\n'); return 1; }
    io.fs.mv(src, io.fs.norm(r[1], t.cwd), { overwrite: true });
    io.out(xp(io) ? '' : '移动了' + padL('1', 10) + ' 个文件。\n');
    return 0;
  };
  W.type = function (args, io, t) {
    const r = sw(args).rest.map(a => a.replace(/^"|"$/g, ''));
    if (!r.length) { io.err('命令语法不正确。\n'); return 1; }
    let code = 0;
    r.forEach(p => {
      if (/^nul$/i.test(p)) return;
      const st = io.fs.stat(p, t.cwd);
      if (!st) { io.err('系统找不到指定的文件。\n'); code = 1; return; }
      if (st.isDir) { io.err('拒绝访问。\n'); code = 1; return; }
      if (r.length > 1) io.err('\n' + p + '\n\n\n');
      let d = io.fs.read(st.path);
      if (/^data:/.test(d)) d = '‰PNG\n\x1a\n';
      io.out(d.replace(/\n?$/, '\n'));
    });
    return code;
  };
  W.tree = function (args, io, t) {
    const { flags, rest } = sw(args);
    const root = io.fs.norm(rest[0] || '.', t.cwd);
    if (!io.fs.isDir(root)) { io.err('无效的路径 - ' + (rest[0] || '').toUpperCase() + '\n'); return 1; }
    const ascii = !!flags.a;
    io.out('文件夹 PATH 列表' + (root.slice(0, 2) === 'C:' ? '' : '(卷 数据)') + '\n卷序列号为 ' + SERIAL + '\n' + (rest[0] ? io.fs.display(root).toUpperCase() : root.slice(0, 2) + '.') + '\n');
    let any = false;
    (function rec(p, prefix) {
      const items = io.fs.list(p);
      const dirs = items.filter(s => s.isDir), files = items.filter(s => !s.isDir);
      if (flags.f) files.forEach(f => { io.out(prefix + (dirs.length ? (ascii ? '|   ' : '│  ') : '    ') + f.name + '\n'); any = true; });
      if (flags.f && files.length) io.out(prefix + (dirs.length ? (ascii ? '|   ' : '│  ') : '') + '\n');
      dirs.forEach((d, i) => {
        const last = i === dirs.length - 1;
        io.out(prefix + (last ? (ascii ? '\\---' : '└─') : (ascii ? '+---' : '├─')) + d.name + '\n'); any = true;
        rec(d.path, prefix + (last ? '    ' : (ascii ? '|   ' : '│  ')));
      });
    })(root, '');
    if (!any) io.out('没有子文件夹 \n\n');
    return 0;
  };
  W.cls = (a, io, t) => { t.clear(); };
  W.echo = function (args, io) {
    const raw = io.argv.slice(1).join(' ');
    if (!args.length) { io.out('ECHO 处于' + (io.term._echoOff ? '关闭' : '打开') + '状态。\n'); return; }
    if (/^\.$/.test(args[0]) && args.length === 1) { io.out('\n'); return; }
    if (/^(on|off)$/i.test(raw)) { io.term._echoOff = /off/i.test(raw); return; }
    io.out(raw.replace(/^[.:]\s?/, '') + '\n');
  };
  W.ver = (a, io) => { io.out('\n' + (xp(io) ? 'Microsoft Windows XP [版本 5.1.2600]' : 'Microsoft Windows [版本 6.1.7601]') + '\n'); };
  W.vol = (a, io, t) => { const d = (a[0] || t.cwd.slice(0, 2)).toUpperCase(); io.out(' 驱动器 ' + d[0] + ' 中的卷' + (d === 'C:' ? '没有标签。' : '是 数据') + '\n 卷的序列号是 ' + SERIAL + '\n'); };
  W.title = (a, io, t) => { t.setTitle(io.argv.slice(1).join(' ')); };
  W.color = function (args, io, t) {
    const pal = ['#000000', '#000080', '#008000', '#008080', '#800000', '#800080', '#808000', '#c0c0c0', '#808080', '#0000ff', '#00ff00', '#00ffff', '#ff0000', '#ff00ff', '#ffff00', '#ffffff'];
    const v = (args[0] || '07').toLowerCase();
    if (!/^[0-9a-f]{1,2}$/.test(v)) { io.err('设置 COLOR 命令的默认控制台前景和背景颜色。\n\nCOLOR [attr]\n'); return 1; }
    const bg = v.length === 2 ? parseInt(v[0], 16) : 0, fg = parseInt(v[v.length - 1], 16);
    if (bg === fg) return 1;
    t.el.style.background = pal[bg]; t.el.style.color = pal[fg]; t.syncColors && t.syncColors();
    return 0;
  };
  W.prompt = (args, io, t) => { t.env.PROMPT = io.argv.slice(1).join(' ') || '$P$G'; };
  W.set = function (args, io, t) {
    const raw = io.argv.slice(1).join(' ');
    if (!raw) { Object.keys(t.env).sort((a, b) => a.toLowerCase().localeCompare(b.toLowerCase())).forEach(k => io.out(k + '=' + t.env[k] + '\n')); return 0; }
    const m = /^\/a\s+(?:"?)([A-Za-z_]\w*)\s*=\s*(.+?)"?$/i.exec(raw);
    if (m) { try { const v = Math.trunc(Term.calc(m[2])); t.env[m[1]] = String(v); if (io.isTTY) io.out(String(v)); return 0; } catch (e) { io.err('缺少操作数。\n'); return 1; } }
    if (/^\/a\s+/i.test(raw)) { try { io.out(String(Math.trunc(Term.calc(raw.replace(/^\/a\s+/i, ''))))); return 0; } catch (e) { io.err('缺少操作数。\n'); return 1; } }
    const i = raw.indexOf('=');
    if (i < 0) {
      const ks = Object.keys(t.env).filter(k => k.toLowerCase().indexOf(raw.toLowerCase()) === 0);
      if (!ks.length) { io.err('环境变量 ' + raw + ' 没有定义\n'); return 1; }
      ks.forEach(k => io.out(k + '=' + t.env[k] + '\n')); return 0;
    }
    const k = raw.slice(0, i), v = raw.slice(i + 1);
    const ex = Object.keys(t.env).find(x => x.toLowerCase() === k.toLowerCase());
    if (v === '') delete t.env[ex || k]; else t.env[ex || k] = v;
    return 0;
  };
  W.path = (a, io, t) => { if (a.length) t.env.PATH = io.argv.slice(1).join(' '); else io.out('PATH=' + t.env.PATH + '\n'); };
  W.date = async function (args, io) {
    const d = OSSim.u.fmtDate(new Date(), xp(io) ? 'YYYY-MM-DD ddd' : 'YYYY/MM/DD ddd').replace('周', '星期');
    if (/^\/t$/i.test(args[0] || '')) { io.out(d + '\n'); return; }
    io.out('当前日期: ' + d + '\n');
    await io.readLine('输入新日期: (年月日) ');
    io.err('客户端没有所需的特权。\n'); return 1;
  };
  W.time = async function (args, io) {
    const tm = OSSim.u.fmtDate(new Date(), 'H:mm:ss') + '.' + OSSim.u.pad(Math.floor(Math.random() * 100));
    if (/^\/t$/i.test(args[0] || '')) { io.out(OSSim.u.fmtDate(new Date(), 'HH:mm') + '\n'); return; }
    io.out('当前时间: ' + tm + '\n');
    await io.readLine('输入新时间: ');
    io.err('客户端没有所需的特权。\n'); return 1;
  };
  W.pause = async function (args, io) { await io.readLine('请按任意键继续. . . '); };
  W.exit = (args, io, t) => { setTimeout(() => { if (t.opts.onExit) t.opts.onExit(); }, 0); return 0; };
  W.chcp = (args, io) => { io.out('活动代码页: ' + (args[0] && /^\d+$/.test(args[0]) ? args[0] : '936') + '\n'); };
  W.whoami = (args, io, t) => {
    if (xp(io)) { io.err("'whoami' 不是内部或外部命令，也不是可运行的程序\n或批处理文件。\n"); return 1; }
    io.out(t.host.toLowerCase() + '\\' + t.user.toLowerCase() + '\n');
  };
  W.hostname = (a, io, t) => { io.out(t.host + '\n'); };
  W.ipconfig = function (args, io, t) {
    const all = /^\/all$/i.test(args[0] || '');
    if (/^\/(release|renew|flushdns)$/i.test(args[0] || '')) { io.out('\nWindows IP 配置\n\n' + (/flushdns/i.test(args[0]) ? '已成功刷新 DNS 解析缓存。\n' : '')); return; }
    let s = '\nWindows IP 配置\n\n';
    if (all) s += '   主机名  . . . . . . . . . . . . . : ' + t.host + '\n   主 DNS 后缀 . . . . . . . . . . . : \n   节点类型  . . . . . . . . . . . . : 混合\n   IP 路由已启用 . . . . . . . . . . : 否\n   WINS 代理已启用 . . . . . . . . . : 否\n\n';
    if (xp(io)) {
      s += '以太网适配器 本地连接:\n\n   连接特定的 DNS 后缀 . . . . . . . : \n' + (all ? '   描述. . . . . . . . . . . . . . . : Realtek RTL8139 Family PCI Fast Ethernet NIC\n   物理地址. . . . . . . . . . . . . : 00-0C-29-4E-91-7A\n   DHCP 已启用 . . . . . . . . . . . : 是\n' : '') +
        '   IP Address. . . . . . . . . . . . : 192.168.1.23\n   Subnet Mask . . . . . . . . . . . : 255.255.255.0\n   Default Gateway . . . . . . . . . : 192.168.1.1\n';
    } else {
      s += '无线局域网适配器 无线网络连接:\n\n   连接特定的 DNS 后缀 . . . . . . . : \n' + (all ? '   描述. . . . . . . . . . . . . . . : Intel(R) Centrino(R) Advanced-N 6205\n   物理地址. . . . . . . . . . . . . : 3C-58-C2-4E-91-7A\n   DHCP 已启用 . . . . . . . . . . . : 是\n   自动配置已启用. . . . . . . . . . : 是\n' : '') +
        '   本地链接 IPv6 地址. . . . . . . . : fe80::3e58:c2ff:fe4e:917a%11' + (all ? '(首选) ' : '') + '\n   IPv4 地址 . . . . . . . . . . . . : 192.168.1.23' + (all ? '(首选) ' : '') + '\n   子网掩码  . . . . . . . . . . . . : 255.255.255.0\n   默认网关. . . . . . . . . . . . . : 192.168.1.1\n' +
        (all ? '   DHCP 服务器 . . . . . . . . . . . : 192.168.1.1\n   DNS 服务器  . . . . . . . . . . . : 192.168.1.1\n   TCPIP 上的 NetBIOS  . . . . . . . : 已启用\n' : '') +
        '\n以太网适配器 本地连接:\n\n   媒体状态  . . . . . . . . . . . . : 媒体已断开\n   连接特定的 DNS 后缀 . . . . . . . : \n\n隧道适配器 isatap.{4E1C8F02-7B3A-4D61-9F2E-1A0B5C6D7E8F}:\n\n   媒体状态  . . . . . . . . . . . . : 媒体已断开\n   连接特定的 DNS 后缀 . . . . . . . : \n';
    }
    io.out(s);
  };
  W.systeminfo = async function (args, io, t) {
    io.out('\n正在加载处理器信息 ...');
    await io.sleep(500);
    io.out('\r');
    const mem = Math.round((io.sys.memory || (xp(io) ? 1024 : 4096) * 1048576) / 1048576);
    const up = io.sys.uptime ? io.sys.uptime() : 3600;
    const boot = new Date(Date.now() - up * 1000);
    const pad = s => padR(s, 27);
    const lines = xp(io) ? [
      ['主机名', t.host], ['OS 名称', 'Microsoft Windows XP Professional'], ['OS 版本', '5.1.2600 Service Pack 3 Build 2600'], ['OS 制造商', 'Microsoft Corporation'],
      ['OS 配置', '独立工作站'], ['OS 构件类型', 'Uniprocessor Free'], ['注册的所有人', t.user], ['注册的组织', ''], ['产品 ID', '76487-OEM-0011903-00102'],
      ['初始安装日期', '2008-4-14, 20:00:00'], ['系统启动时间', '0 天 ' + Math.floor(up / 3600) + ' 小时 ' + Math.floor(up % 3600 / 60) + ' 分 ' + Math.floor(up % 60) + ' 秒'], ['系统制造商', 'BiliBiliOS'], ['系统型号', 'Virtual Platform'],
      ['系统类型', 'X86-based PC'], ['处理器', '安装了 1 个处理器。\n' + ' '.repeat(27) + '[01]: x86 Family 6 Model 15 Stepping 13 GenuineIntel ~2194 Mhz'], ['BIOS 版本', 'BILIBILIOS - 1'],
      ['Windows 目录', 'C:\\WINDOWS'], ['系统目录', 'C:\\WINDOWS\\system32'], ['启动设备', '\\Device\\HarddiskVolume1'], ['系统区域设置', 'zh-cn;中文(中国)'], ['输入法区域设置', 'zh-cn;中文(中国)'],
      ['时区', '(GMT+08:00) 北京，重庆，香港特别行政区，乌鲁木齐'], ['物理内存总量', comma(mem) + ' MB'], ['可用的物理内存', comma(Math.round(mem * 0.58)) + ' MB'], ['页面文件: 最大值', comma(mem * 2.4) + ' MB'],
      ['页面文件: 可用', comma(mem * 1.9) + ' MB'], ['页面文件: 使用中', comma(mem * 0.5) + ' MB'], ['页面文件位置', 'C:\\pagefile.sys'], ['域', 'WORKGROUP'], ['登录服务器', '\\\\' + t.host],
      ['修补程序', '安装了 162 个修补程序。\n' + ' '.repeat(27) + '[01]: File 1\n' + ' '.repeat(27) + '[02]: KB942288-v3'], ['网卡', '安装了 1 个 NIC。\n' + ' '.repeat(27) + '[01]: Realtek RTL8139 Family PCI Fast Ethernet NIC']
    ] : [
      ['主机名', t.host], ['OS 名称', 'Microsoft Windows 7 旗舰版 '], ['OS 版本', '6.1.7601 Service Pack 1 Build 7601'], ['OS 制造商', 'Microsoft Corporation'], ['OS 配置', '独立工作站'],
      ['OS 构件类型', 'Multiprocessor Free'], ['注册的所有人', t.user], ['注册的组织', ''], ['产品 ID', '00426-OEM-8992662-00006'], ['初始安装日期', '2011/2/22, 16:23:08'],
      ['系统启动时间', OSSim.u.fmtDate(boot, 'YYYY/M/D, HH:mm:ss')], ['系统制造商', 'BiliBiliOS'], ['系统型号', 'Virtual Platform'], ['系统类型', 'x64-based PC'],
      ['处理器', '安装了 1 个处理器。\n' + ' '.repeat(27) + '[01]: Intel64 Family 6 Model 58 Stepping 9 GenuineIntel ~2501 Mhz'], ['BIOS 版本', 'BILIBILIOS 1.0, 2012/5/18'],
      ['Windows 目录', 'C:\\Windows'], ['系统目录', 'C:\\Windows\\system32'], ['启动设备', '\\Device\\HarddiskVolume1'], ['系统区域设置', 'zh-cn;中文(中国)'], ['输入法区域设置', 'zh-cn;中文(中国)'],
      ['时区', '(UTC+08:00)北京，重庆，香港特别行政区，乌鲁木齐'], ['物理内存总量', comma(mem) + ' MB'], ['可用的物理内存', comma(Math.round(mem * 0.58)) + ' MB'], ['虚拟内存: 最大值', comma(mem * 2) + ' MB'],
      ['虚拟内存: 可用', comma(mem * 1.4) + ' MB'], ['虚拟内存: 使用中', comma(mem * 0.6) + ' MB'], ['页面文件位置', 'C:\\pagefile.sys'], ['域', 'WORKGROUP'], ['登录服务器', '\\\\' + t.host],
      ['修补程序', '安装了 3 个修补程序。\n' + ' '.repeat(27) + '[01]: KB2534111\n' + ' '.repeat(27) + '[02]: KB976902\n' + ' '.repeat(27) + '[03]: KB976932'],
      ['网卡', '安装了 1 个 NIC。\n' + ' '.repeat(27) + '[01]: Intel(R) Centrino(R) Advanced-N 6205\n' + ' '.repeat(32) + '连接名:      无线网络连接\n' + ' '.repeat(32) + '启用 DHCP:   是\n' + ' '.repeat(32) + 'DHCP 服务器: 192.168.1.1\n' + ' '.repeat(32) + 'IP 地址\n' + ' '.repeat(32) + '[01]: 192.168.1.23']
    ];
    io.out(lines.map(([k, v]) => pad(k + ':') + v).join('\n') + '\n');
  };
  function winProcs(io, t) {
    const base = [['System Idle Process', 0, 'Services', 24], ['System', 4, 'Services', 236], ['smss.exe', 312, 'Services', 412], ['csrss.exe', 412, 'Services', 3112], ['winlogon.exe', 452, 'Console', 4224],
      ['services.exe', 496, 'Services', 4788], ['lsass.exe', 508, 'Services', 6840], ['svchost.exe', 680, 'Services', 4924], ['svchost.exe', 752, 'Services', 21012], ['spoolsv.exe', 1220, 'Services', 5240],
      ['explorer.exe', 1588, 'Console', 23440]];
    if (!xp(io)) base.splice(5, 0, ['wininit.exe', 460, 'Services', 3880]), base.push(['dwm.exe', 1560, 'Console', 18320], ['taskhost.exe', 1504, 'Console', 6204], ['SearchIndexer.exe', 2340, 'Services', 12848]);
    let extra = [];
    try { extra = (io.sys.processes && io.sys.processes()) || []; } catch (e) {}
    extra.forEach(p => base.push([p.name.replace(/(\.exe)?$/i, '.exe'), p.pid, 'Console', Math.round((p.mem || 0.6) * 1024 * 12)]));
    base.push(['cmd.exe', 3012, 'Console', 2348]);
    if (!xp(io)) base.push(['conhost.exe', 3020, 'Console', 4120]);
    return base;
  }
  W.tasklist = function (args, io, t) {
    const list = winProcs(io, t);
    let s = '\n映像名称                       PID 会话名              会话#       内存使用\n========================= ======== ================ =========== ============\n';
    list.forEach(([n, pid, ses, mem]) => { s += padR(n.slice(0, 25), 25) + padL(String(pid), 9) + ' ' + padR(ses, 16) + padL(ses === 'Services' ? '0' : '1', 12) + padL(comma(mem) + ' K', 13) + '\n'; });
    io.out(s);
  };
  W.taskkill = function (args, io, t) {
    const a = io.argv.slice(1);
    let name = null, pid = null;
    for (let i = 0; i < a.length; i++) { if (/^\/im$/i.test(a[i])) name = a[++i]; else if (/^\/pid$/i.test(a[i])) pid = a[++i]; }
    if (!name && !pid) { io.err('错误: 无效语法。需要 /PID 或 /IM。\n键入 "TASKKILL /?" 以了解用法。\n'); return 1; }
    const list = winProcs(io, t);
    const hit = list.find(p => (pid && String(p[1]) === pid) || (name && p[0].toLowerCase() === name.toLowerCase().replace(/(\.exe)?$/, '.exe')));
    if (!hit) { io.err('错误: 没有找到进程 "' + (name || pid) + '"。\n'); return 128; }
    if (hit[1] < 1000 && hit[0] !== 'explorer.exe') { io.err('错误: 无法终止 PID 为 ' + hit[1] + ' 的进程。\n原因: 拒绝访问。\n'); return 1; }
    if (hit[0] === 'cmd.exe') { W.exit([], io, t); return 0; }
    const ok = io.sys.kill && io.sys.kill(hit[1], { name: hit[0] });
    if (!ok) { io.err('错误: 无法终止 PID 为 ' + hit[1] + ' 的进程。\n原因: 此进程只能被强行终止(使用 /F 选项)。\n'); return 1; }
    io.out('成功: 已终止进程 "' + hit[0] + '"，其 PID 为 ' + hit[1] + '。\n');
    return 0;
  };
  W.ping = async function (args, io) {
    const a = io.argv.slice(1);
    let host = null, n = 4;
    for (let i = 0; i < a.length; i++) { if (/^[-/]n$/i.test(a[i])) n = +a[++i]; else if (/^[-/]t$/i.test(a[i])) n = Infinity; else if (/^[-/]/.test(a[i])) { if (/^[-/][lwi]$/i.test(a[i])) i++; } else host = a[i]; }
    if (!host) { io.out('\n用法: ping [-t] [-a] [-n count] [-l size] [-f] [-i TTL] [-v TOS]\n            [-r count] [-s count] [[-j host-list] | [-k host-list]]\n            [-w timeout] [-R] [-S srcaddr] [-4] [-6] target_name\n'); return 1; }
    const ip = Term.fakeIP(host);
    const local = ip === '127.0.0.1';
    io.out('\n正在 Ping ' + (/^\d/.test(host) ? ip : host + ' [' + ip + ']') + ' 具有 32 字节的数据:\n');
    const times = [];
    try {
      for (let i = 0; i < n; i++) {
        await io.sleep(i === 0 ? 300 : 1000);
        const tm = local ? 0 : Math.round(20 + (ip.charCodeAt(4) % 25) + Math.random() * 9);
        times.push(tm);
        io.out('来自 ' + ip + ' 的回复: 字节=32 时间' + (tm < 1 ? '<1ms' : '=' + tm + 'ms') + ' TTL=' + (local ? 128 : 52) + '\n');
      }
    } catch (e) { if (!e.__abort) throw e; io.handled(); io.out(''); }
    if (times.length) {
      io.out('\n' + ip + ' 的 Ping 统计信息:\n    数据包: 已发送 = ' + times.length + '，已接收 = ' + times.length + '，丢失 = 0 (0% 丢失)，\n往返行程的估计时间(以毫秒为单位):\n    最短 = ' + Math.min(...times) + 'ms，最长 = ' + Math.max(...times) + 'ms，平均 = ' + Math.round(times.reduce((x, y) => x + y, 0) / times.length) + 'ms\n');
    }
    if (io.aborted) io.out('Control-C\n^C');
    return 0;
  };
  W.netstat = function (args, io) {
    io.out('\n活动连接\n\n  协议  本地地址          外部地址        状态\n  TCP    127.0.0.1:5357         ' + padR('activate:49157', 22) + 'TIME_WAIT\n  TCP    192.168.1.23:49163     ' + padR('180.101.49.12:http', 22) + 'ESTABLISHED\n  TCP    192.168.1.23:49171     ' + padR('110.242.68.66:https', 22) + 'ESTABLISHED\n  TCP    192.168.1.23:49188     ' + padR('203.208.40.66:https', 22) + 'CLOSE_WAIT\n');
  };
  W.shutdown = function (args, io) {
    const f = sw(io.argv.slice(1)).flags;
    if (f.a) { io.out(''); return 0; }
    const act = f.r ? 'restart' : f.l ? 'logoff' : f.s ? 'shutdown' : null;
    if (!act) { io.out('用法: shutdown [/i | /l | /s | /r | /g | /a | /p | /h | /e] [/f]\n    [/m \\\\computer][/t xxx][/d [p|u:]xx:yy [/c "comment"]]\n\n    没有参数   显示帮助。这与键入 /? 是一样的。\n    /s         关闭计算机。\n    /r         关闭并重新启动计算机。\n    /l         注销。\n    /a         中止系统关闭。\n'); return 0; }
    if (io.sys.power) { setTimeout(() => io.sys.power(act), 600); return 0; }
    io.err('拒绝访问。(5)\n'); return 5;
  };
  W.more = async function (args, io, t) {
    let text = io.stdin;
    if (text == null && args[0]) { try { text = io.fs.read(args[0], t.cwd); } catch (e) { io.err('无法访问文件 ' + io.fs.norm(args[0], t.cwd) + '\n'); return 1; } }
    io.out(text || '');
  };
  W.find = function (args, io, t) {
    const a = io.argv.slice(1);
    const fl = a.filter(x => /^\/[a-z]$/i.test(x)).map(x => x[1].toLowerCase());
    const rest = a.filter(x => !/^\/[a-z]$/i.test(x));
    const m = /^"(.*)"$/.exec(rest[0] || '');
    if (!m && !rest[0]) { io.err('FIND: 参数格式不正确\n'); return 2; }
    const pat = m ? m[1] : rest[0];
    const files = rest.slice(1);
    const test = l => { const hit = fl.includes('i') ? l.toLowerCase().indexOf(pat.toLowerCase()) >= 0 : l.indexOf(pat) >= 0; return fl.includes('v') ? !hit : hit; };
    const doText = (txt, name) => {
      const lines = txt.replace(/\n$/, '').split('\n'); const hits = lines.map((l, i) => [l, i]).filter(([l]) => test(l));
      if (name) io.out('\n---------- ' + name.toUpperCase() + (fl.includes('c') ? ': ' + hits.length : '') + '\n');
      if (fl.includes('c') && !name) io.out(hits.length + '\n');
      if (!fl.includes('c')) hits.forEach(([l, i]) => io.out((fl.includes('n') ? '[' + (i + 1) + ']' : '') + l + '\n'));
      return hits.length;
    };
    let found = 0;
    if (!files.length) found = doText(io.stdin || '', null);
    else files.forEach(f => { try { found += doText(io.fs.read(f, t.cwd), f); } catch (e) { io.err('找不到文件 - ' + f.toUpperCase() + '\n'); } });
    return found ? 0 : 1;
  };
  W.findstr = function (args, io, t) {
    const a = io.argv.slice(1).filter(x => !/^\/[a-z]$/i.test(x));
    const ci = io.argv.some(x => /^\/i$/i.test(x));
    const pat = (a[0] || '').replace(/^"|"$/g, '');
    const words = pat.split(/\s+/).filter(Boolean);
    const test = l => words.some(w => ci ? l.toLowerCase().indexOf(w.toLowerCase()) >= 0 : l.indexOf(w) >= 0);
    let found = 0;
    const files = a.slice(1);
    if (!files.length) (io.stdin || '').replace(/\n$/, '').split('\n').forEach(l => { if (test(l)) { io.out(l + '\n'); found++; } });
    else files.forEach(f => { try { io.fs.read(f, t.cwd).replace(/\n$/, '').split('\n').forEach(l => { if (test(l)) { io.out((files.length > 1 ? f + ':' : '') + l + '\n'); found++; } }); } catch (e) { io.err('FINDSTR: 无法打开 ' + f + '\n'); } });
    return found ? 0 : 1;
  };
  W.sort = function (args, io) {
    const r = io.argv.some(x => /^\/r$/i.test(x));
    const lines = (io.stdin || '').replace(/\n$/, '').split('\n').sort((a, b) => a.toLowerCase().localeCompare(b.toLowerCase()));
    if (r) lines.reverse();
    io.out(lines.join('\n') + '\n');
  };
  W.attrib = function (args, io, t) {
    const p = sw(args).rest.filter(x => !/^[+-][rahs]$/i.test(x))[0];
    const list = p ? [io.fs.stat(p, t.cwd)].filter(Boolean) : io.fs.list(t.cwd, null, { hidden: true }).filter(s => !s.isDir);
    if (p && !list.length) { io.err('找不到文件 - ' + io.fs.norm(p, t.cwd) + '\n'); return 1; }
    list.forEach(s => io.out(padR('A' + (s.hidden ? '   H' : ''), 11) + io.fs.display(s.path) + '\n'));
  };
  W.cmd = async function (args, io, t) {
    const a = io.argv.slice(1);
    if (a[0] && /^\/[ck]$/i.test(a[0])) return io.run(a.slice(1).join(' '));
    io.out(xp(io) ? 'Microsoft Windows XP [版本 5.1.2600]\n(C) 版权所有 1985-2001 Microsoft Corp.\n' : 'Microsoft Windows [版本 6.1.7601]\n版权所有 (c) 2009 Microsoft Corporation。保留所有权利。\n');
  };
  W.start = function (args, io, t) {
    const a = io.argv.slice(1).filter(x => !/^\/(min|max|wait|b)$/i.test(x));
    if (a[0] && /^"/.test(a[0]) && a.length > 1) a.shift();
    const target = (a[0] || '').replace(/^"|"$/g, '');
    if (!target) return io.sys.open && io.sys.open(null, { app: 'cmd' }) ? 0 : 1;
    const isUrl = /^\w+:\/\//.test(target) || /^www\./i.test(target);
    const abs = isUrl ? null : io.fs.norm(target, t.cwd);
    const ok = io.sys.open && (isUrl ? io.sys.open(target, {}) : io.fs.exists(abs) ? io.sys.open(abs, {}) : io.sys.open(a[1] ? io.fs.norm(a[1], t.cwd) : null, { app: target.replace(/\.exe$/i, '') }));
    if (!ok) { io.err('Windows 找不到文件\'' + target + '\'。请确定文件名是否正确后，再试一次。\n'); return 1; }
    return 0;
  };
  /* 外部 GUI 程序：交给外壳 */
  ['notepad', 'calc', 'mspaint', 'explorer', 'write', 'wordpad', 'iexplore', 'winver', 'taskmgr', 'control', 'regedit', 'msconfig', 'osk', 'magnify', 'charmap',
    'snippingtool', 'stikynot', 'wmplayer', 'winmine', 'sol', 'freecell', 'mshearts', 'spider', 'mstsc', 'dxdiag', 'devmgmt.msc', 'services.msc', 'compmgmt.msc', 'eventvwr', 'cleanmgr', 'dfrgui', 'sndvol', 'msinfo32', 'powershell'].forEach(n => {
    W[n] = function (args, io, t) {
      const a = io.argv.slice(1).filter(x => !/^\//.test(x));
      const file = a[0] ? io.fs.norm(a.join(' ').replace(/^"|"$/g, ''), t.cwd) : null;
      if (n === 'powershell' && io.dialect === 'cmd' && io.term.opts.onPowerShell) { io.term.opts.onPowerShell(); return 0; }
      const ok = io.sys.open && io.sys.open(file, { app: n });
      if (!ok) { io.err("'" + n + "' 不是内部或外部命令，也不是可运行的程序\n或批处理文件。\n"); return 1; }
      return 0;
    };
    W[n].external = true;
  });
  ['ping', 'ipconfig', 'systeminfo', 'tasklist', 'taskkill', 'hostname', 'whoami', 'netstat', 'shutdown', 'chcp', 'tree', 'find', 'findstr', 'more', 'cmd', 'attrib'].forEach(n => { W[n].external = true; });
  W.help = function (args, io) {
    const list = [['ASSOC', '显示或修改文件扩展名关联。'], ['ATTRIB', '显示或更改文件属性。'], ['CD', '显示当前目录的名称或将其更改。'], ['CHCP', '显示或设置活动代码页数。'], ['CHDIR', '显示当前目录的名称或将其更改。'],
      ['CLS', '清除屏幕。'], ['CMD', '打开另一个 Windows 命令解释程序窗口。'], ['COLOR', '设置默认控制台前景和背景颜色。'], ['COPY', '将至少一个文件复制到另一个位置。'], ['DATE', '显示或设置日期。'], ['DEL', '删除至少一个文件。'],
      ['DIR', '显示一个目录中的文件和子目录。'], ['ECHO', '显示消息，或将命令回显打开或关上。'], ['ERASE', '删除一个或多个文件。'], ['EXIT', '退出 CMD.EXE 程序(命令解释程序)。'], ['FIND', '在一个或多个文件中搜索一个文本字符串。'],
      ['FINDSTR', '在多个文件中搜索字符串。'], ['HELP', '提供 Windows 命令的帮助信息。'], ['MD', '创建一个目录。'], ['MKDIR', '创建一个目录。'], ['MORE', '逐屏显示输出。'], ['MOVE', '将一个或多个文件从一个目录移动到另一个目录。'],
      ['PATH', '为可执行文件显示或设置搜索路径。'], ['PAUSE', '暂停批处理文件的处理并显示消息。'], ['PROMPT', '更改 Windows 命令提示。'], ['RD', '删除目录。'], ['REN', '重命名文件。'], ['RENAME', '重命名文件。'],
      ['RMDIR', '删除目录。'], ['SET', '显示、设置或删除 Windows 环境变量。'], ['SHUTDOWN', '允许通过本地或远程方式正确关闭计算机。'], ['SORT', '对输入排序。'], ['START', '启动单独的窗口以运行指定的程序或命令。'],
      ['SYSTEMINFO', '显示计算机的特定属性和配置。'], ['TASKLIST', '显示包括服务在内的所有当前运行的任务。'], ['TASKKILL', '中止或停止正在运行的进程或应用程序。'], ['TIME', '显示或设置系统时间。'], ['TITLE', '设置 CMD.EXE 会话的窗口标题。'],
      ['TREE', '以图形方式显示驱动程序或路径的目录结构。'], ['TYPE', '显示文本文件的内容。'], ['VER', '显示 Windows 的版本。'], ['VOL', '显示磁盘卷标和序列号。']];
    if (args[0]) { const k = list.find(x => x[0] === args[0].toUpperCase()); io.out(k ? k[1] + '\n' : '此命令不被该帮助工具支持。请尝试“' + args[0] + ' /?”。\n'); return; }
    io.out('有关某个命令的详细信息，请键入 HELP 命令名\n' + list.map(([k, v]) => padR(k, 15) + v).join('\n') + '\n');
  };

  /* ================= PowerShell ================= */
  function psErr(io, cmd, msg, cat, id) {
    io.err(C('31', cmd + ' : ' + msg + '\n所在位置 行:1 字符: ' + (cmd.length + 1) + '\n+ ' + io.argv.join(' ').slice(0, 60) + ' <<<< \n    + CategoryInfo          : ' + (cat || 'ObjectNotFound') + '\n    + FullyQualifiedErrorId : ' + (id || 'PathNotFound') + '\n') + '\n');
  }
  function psArgs(args) {
    const named = {}, pos = [];
    for (let i = 0; i < args.length; i++) {
      const a = args[i];
      if (/^-[A-Za-z]/.test(a)) {
        const k = a.slice(1).toLowerCase();
        const next = args[i + 1];
        if (next != null && !/^-[A-Za-z]/.test(next) && !/^(recurse|force|file|directory|confirm|whatif|passthru|noprofile|list|nonewline|append)$/.test(k)) { named[k] = next; i++; }
        else named[k] = true;
      } else pos.push(a);
    }
    return { named, pos };
  }
  function psList(io, t, dirPath, items) {
    let s = '\n\n    目录: ' + io.fs.display(dirPath) + '\n\n\nMode                LastWriteTime     Length Name\n----                -------------     ------ ----\n';
    items.forEach(it => {
      const d = new Date(it.mtime);
      s += padR(it.isDir ? 'd----' : '-a---', 13) + padL(OSSim.u.fmtDate(d, 'YYYY/M/D'), 10) + padL(OSSim.u.fmtDate(d, 'H:mm'), 9) + padL(it.isDir ? '' : String(it.size), 11) + ' ' + it.name + '\n';
    });
    return s + '\n\n';
  }
  PS['Get-ChildItem'] = function (args, io, t) {
    const { named, pos } = psArgs(args);
    if (typeof named.name === 'string') { pos.unshift(named.name); named.name = true; }
    const p = named.path || pos[0] || '.';
    const abs = io.fs.norm(p, t.cwd);
    const st = io.fs.stat(abs);
    if (!st && !/[*?]/.test(p)) { psErr(io, 'Get-ChildItem', '找不到路径“' + abs + '”，因为该路径不存在。', 'ObjectNotFound: (' + abs + ':String) [Get-ChildItem], ItemNotFoundException', 'PathNotFound,Microsoft.PowerShell.Commands.GetChildItemCommand'); return 1; }
    const doDir = (dp, filter) => {
      let items = io.fs.list(dp, null, { hidden: !!named.force });
      if (filter) items = items.filter(s => filter.test(s.name));
      if (named.name) { items.forEach(s => io.out(s.name + '\n')); return items; }
      if (items.length) io.out(psList(io, t, dp, items));
      return items;
    };
    if (/[*?]/.test(p)) { doDir(io.fs.dirname(abs), Term.globToRe(abs.split('\\').pop(), true)); return 0; }
    if (!st.isDir) { io.out(psList(io, t, io.fs.dirname(abs), [st])); return 0; }
    if (named.recurse) (function rec(dp) { const items = doDir(dp, named.filter ? Term.globToRe(named.filter, true) : null); items.filter(s => s.isDir).forEach(s => rec(s.path)); })(abs);
    else doDir(abs, named.filter ? Term.globToRe(named.filter, true) : null);
    return 0;
  };
  PS['Set-Location'] = function (args, io, t) {
    const { named, pos } = psArgs(args);
    const p = named.path || pos.join(' ') || t.home;
    const abs = io.fs.norm(p.replace(/^~/, t.home), t.cwd);
    if (!io.fs.isDir(abs)) { psErr(io, 'Set-Location', '找不到路径“' + abs + '”，因为该路径不存在。', 'ObjectNotFound: (' + abs + ':String) [Set-Location], ItemNotFoundException', 'PathNotFound,Microsoft.PowerShell.Commands.SetLocationCommand'); return 1; }
    io.setCwd(abs);
  };
  PS['Get-Location'] = (a, io, t) => { io.out('\nPath\n----\n' + io.fs.display(t.cwd) + '\n\n\n'); };
  PS['Get-Content'] = function (args, io, t) {
    const { named, pos } = psArgs(args);
    let code = 0;
    (named.path ? [named.path] : pos).forEach(p => {
      const abs = io.fs.norm(p, t.cwd);
      if (!io.fs.isFile(abs)) { psErr(io, 'Get-Content', '找不到路径“' + abs + '”，因为该路径不存在。', 'ObjectNotFound: (' + abs + ':String) [Get-Content], ItemNotFoundException', 'PathNotFound,Microsoft.PowerShell.Commands.GetContentCommand'); code = 1; return; }
      let txt = io.fs.read(abs).replace(/\n?$/, '\n');
      if (named.totalcount || named.head || named.first) txt = txt.split('\n').slice(0, +(named.totalcount || named.head || named.first)).join('\n') + '\n';
      if (named.tail) txt = txt.replace(/\n$/, '').split('\n').slice(-named.tail).join('\n') + '\n';
      io.out(txt);
    });
    return code;
  };
  function psWrite(append) {
    return function (args, io, t) {
      const { named, pos } = psArgs(args);
      const p = named.path || named.filepath || pos[0];
      const val = named.value != null ? named.value : (pos.length > 1 ? pos.slice(1).join(' ') : (io.stdin || ''));
      if (!p) { io.err(C('31', '缺少参数。\n')); return 1; }
      io.fs.write(p, String(val).replace(/\n?$/, '\n'), { cwd: t.cwd, append: append || !!named.append });
    };
  }
  PS['Set-Content'] = psWrite(false); PS['Add-Content'] = psWrite(true); PS['Out-File'] = psWrite(false);
  PS['New-Item'] = function (args, io, t) {
    const { named, pos } = psArgs(args);
    const name = named.name ? io.fs.norm(named.name, named.path ? io.fs.norm(named.path, t.cwd) : t.cwd) : io.fs.norm(named.path || pos[0] || '', t.cwd);
    if (io.fs.exists(name)) { psErr(io, 'New-Item', '具有指定名称 ' + name + ' 的项已存在。', 'ResourceExists: (' + name + ':String) [New-Item], IOException', 'DirectoryExist,Microsoft.PowerShell.Commands.NewItemCommand'); return 1; }
    const dir = /^d/i.test(String(named.itemtype || named.type || ''));
    if (dir) io.fs.mkdir(name, { parents: true }); else io.fs.write(name, named.value || '');
    io.out(psList(io, t, io.fs.dirname(name), [io.fs.stat(name)]));
  };
  PS.mkdir = (args, io, t) => PS['New-Item'](args.concat(['-ItemType', 'Directory']), io, t);
  PS['Remove-Item'] = function (args, io, t) {
    const { named, pos } = psArgs(args);
    let code = 0;
    (named.path ? [named.path] : pos).forEach(p => {
      const abs = io.fs.norm(p, t.cwd);
      const st = io.fs.stat(abs);
      if (!st) { psErr(io, 'Remove-Item', '找不到路径“' + abs + '”，因为该路径不存在。', 'ObjectNotFound: (' + abs + ':String) [Remove-Item], ItemNotFoundException', 'PathNotFound,Microsoft.PowerShell.Commands.RemoveItemCommand'); code = 1; return; }
      if (st.isDir && io.fs.list(abs, null, { hidden: true }).length && !named.recurse) { io.out('\n确认\n' + abs + ' 处的项具有子项，并且未指定 Recurse 参数。如果继续，所有子项均将随该项删除。是否确实要继续?\n[Y] 是(Y)  [A] 全是(A)  [N] 否(N)  [L] 全否(L)  [S] 挂起(S)  [?] 帮助 (默认值为“Y”): Y\n'); }
      io.fs.rm(abs, { recursive: true });
    });
    return code;
  };
  PS['Copy-Item'] = function (args, io, t) { const { named, pos } = psArgs(args); const s = named.path || pos[0], d = named.destination || pos[1]; try { io.fs.cp(s, d, { cwd: t.cwd, recursive: true, overwrite: true }); } catch (e) { psErr(io, 'Copy-Item', '找不到路径“' + io.fs.norm(s, t.cwd) + '”，因为该路径不存在。'); return 1; } };
  PS['Move-Item'] = function (args, io, t) { const { named, pos } = psArgs(args); const s = named.path || pos[0], d = named.destination || pos[1]; try { io.fs.mv(s, d, { cwd: t.cwd }); } catch (e) { psErr(io, 'Move-Item', '找不到路径“' + io.fs.norm(s, t.cwd) + '”，因为该路径不存在。'); return 1; } };
  PS['Rename-Item'] = function (args, io, t) { const { named, pos } = psArgs(args); const s = io.fs.norm(named.path || pos[0], t.cwd); const n = named.newname || pos[1]; try { io.fs.mv(s, io.fs.norm(n, io.fs.dirname(s))); } catch (e) { psErr(io, 'Rename-Item', '无法重命名，因为“' + s + '”处的项不存在。'); return 1; } };
  PS['Write-Host'] = (args, io) => { const { named, pos } = psArgs(args); const map = { red: 31, green: 32, yellow: 33, blue: 34, magenta: 35, cyan: 36, white: 37, gray: 37, darkgray: 90 }; const s = pos.join(' '); io.out((named.foregroundcolor && map[String(named.foregroundcolor).toLowerCase()] ? C(map[String(named.foregroundcolor).toLowerCase()], s) : s) + (named.nonewline ? '' : '\n')); };
  PS['Write-Output'] = (args, io) => { io.out(args.join('\n') + '\n'); };
  PS['Clear-Host'] = (a, io, t) => { t.clear(); };
  function psProcs(io, t) {
    const list = winProcs(io, t).filter(p => p[1] > 0);
    return list.map(([n, pid, , mem]) => ({ name: n.replace(/\.exe$/i, ''), pid, mem }));
  }
  PS['Get-Process'] = function (args, io, t) {
    const { pos, named } = psArgs(args);
    let list = psProcs(io, t);
    const nm = named.name || pos[0];
    if (nm) { const re = Term.globToRe(nm, true); list = list.filter(p => re.test(p.name)); if (!list.length) { psErr(io, 'Get-Process', '找不到名为“' + nm + '”的进程。请验证该进程名称，然后再次调用 cmdlet。', 'ObjectNotFound: (' + nm + ':String) [Get-Process], ProcessCommandException', 'NoProcessFoundForGivenName,Microsoft.PowerShell.Commands.GetProcessCommand'); return 1; } }
    let s = '\nHandles  NPM(K)    PM(K)      WS(K) VM(M)   CPU(s)     Id ProcessName\n-------  ------    -----      ----- -----   ------     -- -----------\n';
    list.sort((a, b) => a.name.localeCompare(b.name)).forEach(p => {
      s += padL(String(80 + (p.pid * 7) % 900), 7) + padL(String(4 + p.pid % 40), 8) + padL(String(Math.round(p.mem * 0.8)), 9) + padL(String(p.mem), 11) + padL(String(40 + p.pid % 160), 6) + padL((p.pid % 97 / 10).toFixed(2), 9) + padL(String(p.pid), 7) + ' ' + p.name + '\n';
    });
    io.out(s + '\n\n');
  };
  PS['Stop-Process'] = function (args, io, t) {
    const { named, pos } = psArgs(args);
    const list = psProcs(io, t);
    const p = named.id ? list.find(x => String(x.pid) === String(named.id)) : list.find(x => x.name.toLowerCase() === String(named.name || pos[0] || '').toLowerCase());
    if (!p) { psErr(io, 'Stop-Process', '找不到进程。', 'ObjectNotFound', 'NoProcessFoundForGivenName,Microsoft.PowerShell.Commands.StopProcessCommand'); return 1; }
    if (/^powershell$/i.test(p.name)) { PS.exit([], io, t); return 0; }
    if (!(io.sys.kill && io.sys.kill(p.pid, { name: p.name + '.exe' }))) { psErr(io, 'Stop-Process', '由于以下错误而无法停止进程“' + p.name + ' (' + p.pid + ')”: 拒绝访问。', 'CloseError: (System.Diagnostics.Process (' + p.name + '):Process) [Stop-Process], ProcessCommandException', 'CouldNotStopProcess,Microsoft.PowerShell.Commands.StopProcessCommand'); return 1; }
  };
  PS['Get-Date'] = (args, io) => { const { named } = psArgs(args); const d = new Date(); if (named.format) { io.out(named.format.replace(/yyyy/g, d.getFullYear()).replace(/MM/g, OSSim.u.pad(d.getMonth() + 1)).replace(/dd/g, OSSim.u.pad(d.getDate())).replace(/HH/g, OSSim.u.pad(d.getHours())).replace(/mm/g, OSSim.u.pad(d.getMinutes())).replace(/ss/g, OSSim.u.pad(d.getSeconds())) + '\n'); return; } io.out('\n' + OSSim.u.fmtDate(d, 'YYYY年M月D日 H:mm:ss') + '\n\n\n'); };
  PS['Get-Host'] = (a, io) => { io.out('\n\nName             : ConsoleHost\nVersion          : 2.0\nInstanceId       : 3f1c9b4e-2d7a-4c6e-9b1f-8e5d2a7c6b30\nUI               : System.Management.Automation.Internal.Host.InternalHostUserInterface\nCurrentCulture   : zh-CN\nCurrentUICulture : zh-CN\nPrivateData      : Microsoft.PowerShell.ConsoleHost+ConsoleColorProxy\nIsRunspacePushed : False\nRunspace         : System.Management.Automation.Runspaces.LocalRunspace\n\n\n\n'); };
  PS.$PSVersionTable = (a, io) => { io.out('\nName                           Value\n----                           -----\nCLRVersion                     2.0.50727.5420\nBuildVersion                   6.1.7601.17514\nPSVersion                      2.0\nWSManStackVersion              2.0\nPSCompatibleVersions           {1.0, 2.0}\nSerializationVersion           1.1.0.1\nPSRemotingProtocolVersion      2.1\n\n\n'); };
  PS['Get-Command'] = (args, io) => {
    const names = Object.keys(PS).filter(n => /^[A-Z][a-z]+-[A-Z]/.test(n)).sort();
    let s = '\nCommandType     Name                                                Definition\n-----------     ----                                                ----------\n';
    names.forEach(n => { s += padR('Cmdlet', 16) + padR(n, 52) + n + ' [[-Path] <String[]>] ...\n'; });
    io.out(s + '\n\n');
  };
  PS['Get-Help'] = (args, io) => {
    const n = args[0];
    if (!n) { io.out('\n主题\n    Get-Help\n\n简短说明\n    显示有关 Windows PowerShell 的 cmdlet 及概念的帮助信息。\n\n详细说明\n\n  语法\n    get-help {<CmdletName> | <TopicName>}\n    help {<CmdletName> | <TopicName>}\n    <CmdletName> -?\n\n  示例\n    get-help get-process   : 显示有关 Get-Process cmdlet 的帮助。\n    get-help about_signing : 显示有关签名概念的帮助。\n\n'); return; }
    io.out('\n名称\n    ' + n + '\n\n摘要\n    （BiliBiliOS 模拟的 Windows PowerShell 2.0 精简帮助）\n\n语法\n    ' + n + ' [[-Path] <string[]>] [<CommonParameters>]\n\n\n');
  };
  PS['Test-Connection'] = async (args, io, t) => { const { named, pos } = psArgs(args); const host = named.computername || pos[0] || 'localhost'; const ip = Term.fakeIP(host); io.out('\nSource        Destination     IPV4Address      IPV6Address                              Bytes    Time(ms)\n------        -----------     -----------      -----------                              -----    --------\n'); for (let i = 0; i < (+named.count || 4); i++) { await io.sleep(600); io.out(padR(t.host, 14) + padR(host, 16) + padR(ip, 17) + padR('', 41) + padR('32', 9) + Math.round(ip === '127.0.0.1' ? 0 : 22 + Math.random() * 8) + '\n'); } io.out('\n'); };
  PS['Get-Service'] = (a, io) => {
    const svcs = [['Running', 'AudioSrv', 'Windows Audio'], ['Running', 'BFE', 'Base Filtering Engine'], ['Running', 'Dhcp', 'DHCP Client'], ['Running', 'Dnscache', 'DNS Client'], ['Stopped', 'Fax', 'Fax'], ['Running', 'LanmanServer', 'Server'], ['Running', 'LanmanWorkstation', 'Workstation'], ['Running', 'MpsSvc', 'Windows Firewall'], ['Running', 'Spooler', 'Print Spooler'], ['Running', 'Themes', 'Themes'], ['Running', 'wuauserv', 'Windows Update'], ['Stopped', 'WSearch', 'Windows Search']];
    io.out('\nStatus   Name               DisplayName\n------   ----               -----------\n' + svcs.map(([s, n, d]) => padR(s, 9) + padR(n, 19) + d).join('\n') + '\n\n\n');
  };
  PS['Get-History'] = (a, io, t) => { io.out('\n  Id CommandLine\n  -- -----------\n' + t.history.map((h, i) => padL(String(i + 1), 4) + ' ' + h).join('\n') + '\n\n\n'); };
  PS['Select-String'] = (args, io) => { const { named, pos } = psArgs(args); const pat = named.pattern || pos[0] || ''; let re; try { re = new RegExp(pat, 'i'); } catch (e) { re = new RegExp(pat.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'); } const lines = (io.stdin || '').split('\n').filter(l => l.trim() && re.test(l)); io.out(lines.length ? '\n' + lines.join('\n') + '\n\n' : ''); };
  PS['Measure-Object'] = (args, io) => { const lines = (io.stdin || '').split('\n').filter(l => l.trim()); io.out('\n\nCount    : ' + lines.length + '\nAverage  : \nSum      : \nMaximum  : \nMinimum  : \nProperty : \n\n\n\n'); };
  PS['Sort-Object'] = (args, io) => { const d = args.some(a => /^-desc/i.test(a)); const lines = (io.stdin || '').replace(/\n+$/, '').split('\n'); lines.sort((a, b) => a.localeCompare(b)); if (d) lines.reverse(); io.out(lines.join('\n') + '\n'); };
  PS['Select-Object'] = (args, io) => { const { named } = psArgs(args); let lines = (io.stdin || '').replace(/\n+$/, '').split('\n'); if (named.first) lines = lines.slice(0, +named.first + 3); if (named.last) lines = lines.slice(-named.last); io.out(lines.join('\n') + '\n'); };
  PS['Format-Table'] = (a, io) => { io.out(io.stdin || ''); }; PS['Format-List'] = PS['Format-Table']; PS['Out-Host'] = PS['Format-Table']; PS['Out-String'] = PS['Format-Table'];
  PS['Start-Process'] = (args, io, t) => W.start(args, Object.assign(Object.create(io), { argv: ['start'].concat(args) }), t);
  PS['Invoke-Item'] = PS['Start-Process'];
  PS.exit = (a, io, t) => { setTimeout(() => { if (t.opts.onExit) t.opts.onExit(); }, 0); };
  PS.whoami = (a, io, t) => { io.out(t.host.toLowerCase() + '\\' + t.user.toLowerCase() + '\n'); };
  /* 别名 */
  const ALIAS = {
    ls: 'Get-ChildItem', dir: 'Get-ChildItem', gci: 'Get-ChildItem', cd: 'Set-Location', sl: 'Set-Location', chdir: 'Set-Location', pwd: 'Get-Location', gl: 'Get-Location',
    cat: 'Get-Content', type: 'Get-Content', gc: 'Get-Content', sc: 'Set-Content', ac: 'Add-Content', ni: 'New-Item', md: 'mkdir', rm: 'Remove-Item', del: 'Remove-Item',
    erase: 'Remove-Item', ri: 'Remove-Item', rd: 'Remove-Item', rmdir: 'Remove-Item', cp: 'Copy-Item', copy: 'Copy-Item', cpi: 'Copy-Item', mv: 'Move-Item', move: 'Move-Item', mi: 'Move-Item',
    ren: 'Rename-Item', rni: 'Rename-Item', echo: 'Write-Output', write: 'Write-Output', cls: 'Clear-Host', clear: 'Clear-Host', ps: 'Get-Process', gps: 'Get-Process', kill: 'Stop-Process',
    spps: 'Stop-Process', date: 'Get-Date', gcm: 'Get-Command', help: 'Get-Help', man: 'Get-Help', gsv: 'Get-Service', h: 'Get-History', history: 'Get-History', ghy: 'Get-History',
    sort: 'Sort-Object', select: 'Select-Object', measure: 'Measure-Object', ft: 'Format-Table', fl: 'Format-List', start: 'Start-Process', saps: 'Start-Process', ii: 'Invoke-Item'
  };
  Object.keys(ALIAS).forEach(a => { PS[a] = PS[ALIAS[a]]; });
  PS._aliases = ALIAS;
})();
