/* ===========================================================
   OSSim 内核 · term-posix.js —— bash / zsh 命令（GNU 风格用于 Ubuntu，BSD 风格用于 macOS）
   命令签名：fn(args, io, term) → 退出码；fn.only = 'bash' | 'zsh' 表示只在该方言可用
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  const Term = OSSim.Term;
  const P = Term.posix;
  const { strW, padR, padL } = Term;
  const C = (code, s) => '\x1b[' + code + 'm' + s + '\x1b[0m';
  const L = (io, zh, en) => io.lang === 'zh' ? zh : en;
  const isMac = io => io.dialect === 'zsh';

  /* ---------- 参数解析：parseOpts(args, 'alh', { n: true }) → { flags:Set, vals:{}, rest:[] } ---------- */
  function parseOpts(args, flagChars, valued, longMap) {
    valued = valued || {}; longMap = longMap || {};
    const flags = new Set(), vals = {}, rest = [];
    let stop = false;
    for (let i = 0; i < args.length; i++) {
      const a = args[i];
      if (stop || a === '-' || a[0] !== '-' || /^-\d+$/.test(a) && !valued['#']) {
        if (/^-\d+$/.test(a) && valued.n && !stop) { vals.n = a.slice(1); continue; }
        rest.push(a); continue;
      }
      if (a === '--') { stop = true; continue; }
      if (a.indexOf('--') === 0) {
        const [k, v] = a.slice(2).split('=');
        if (longMap[k] !== undefined) { const m = longMap[k]; if (valued[m]) vals[m] = v != null ? v : args[++i]; else flags.add(m); }
        else flags.add('--' + k + (v != null ? '=' + v : ''));
        continue;
      }
      for (let j = 1; j < a.length; j++) {
        const c = a[j];
        if (valued[c]) { vals[c] = a.slice(j + 1) || args[++i]; break; }
        flags.add(c);
      }
    }
    return { flags, vals, rest };
  }
  Term.parseOpts = parseOpts;

  /* ---------- 安全算术求值（bc / expr / python / set /a 共用） ---------- */
  function calc(expr, o) {
    o = o || {};
    const src = String(expr).replace(/\*\*/g, '^').replace(/×/g, '*').replace(/÷/g, '/');
    let i = 0;
    const peek = () => { while (src[i] === ' ') i++; return src[i]; };
    const vars = Object.assign({ pi: Math.PI, e: Math.E }, o.vars || {});
    const fns = { sqrt: Math.sqrt, sin: Math.sin, cos: Math.cos, tan: Math.tan, abs: Math.abs, ln: Math.log, log: o.log10 ? Math.log10 : Math.log, log10: Math.log10, exp: Math.exp, floor: Math.floor, ceil: Math.ceil, round: Math.round, int: Math.trunc, s: Math.sin, c: Math.cos, l: Math.log, a: Math.atan, atan: Math.atan, asin: Math.asin, acos: Math.acos };
    function num() {
      const m = /^(\d+\.?\d*(e[+-]?\d+)?|\.\d+)/i.exec(src.slice(i));
      if (!m) throw new Error('语法错误');
      i += m[0].length; return parseFloat(m[0]);
    }
    function atom() {
      const c = peek();
      if (c === '(') { i++; const v = expr0(); if (peek() !== ')') throw new Error('缺少 )'); i++; return v; }
      if (c === '-') { i++; return -factor(); }
      if (c === '+') { i++; return factor(); }
      if (/[a-z_]/i.test(c)) {
        const m = /^[a-z_][a-z0-9_]*/i.exec(src.slice(i)); i += m[0].length;
        const name = m[0].toLowerCase();
        if (fns[name] && peek() === '(') { i++; const v = expr0(); if (peek() !== ')') throw new Error('缺少 )'); i++; return fns[name](v); }
        if (name in vars) return vars[name];
        throw new Error('未定义：' + m[0]);
      }
      return num();
    }
    function factor() {
      let b = atom();
      if (peek() === '^') { i++; return Math.pow(b, factor()); }
      if (peek() === '!') { i++; let r = 1; for (let k = 2; k <= b; k++) r *= k; return r; }
      return b;
    }
    function term() {
      let v = factor();
      for (;;) {
        const c = peek();
        if (c === '*') { i++; v *= factor(); }
        else if (c === '/') { i++; if (src[i] === '/') { i++; v = Math.floor(v / factor()); } else { const d = factor(); if (d === 0 && o.intDiv !== false && o.strictZero) throw new Error('除数为零'); v /= d; } }
        else if (c === '%') { i++; v %= factor(); }
        else return v;
      }
    }
    function expr0() {
      let v = term();
      for (;;) { const c = peek(); if (c === '+') { i++; v += term(); } else if (c === '-') { i++; v -= term(); } else return v; }
    }
    const v = expr0();
    if (peek() !== undefined) throw new Error('语法错误');
    return v;
  }
  Term.calc = calc;
  function fmtNum(v) {
    if (!isFinite(v)) return String(v);
    if (Number.isInteger(v)) return String(v);
    return String(+v.toPrecision(12));
  }
  Term.fmtNum = fmtNum;

  /* ---------- 共用：系统信息 ---------- */
  function kernelParts(io) {
    const k = io.sys.kernel || (isMac(io) ? 'Darwin 24.1.0' : 'Linux 6.8.0-49-generic');
    const [name, release] = k.split(' ');
    return { name: name || 'Linux', release: release || '' };
  }
  function procList(io, t) {
    const mac = isMac(io);
    const base = mac ? [
      { pid: 0, name: 'kernel_task', user: 'root', cpu: 2.1, mem: 0.3 }, { pid: 1, name: 'launchd', user: 'root', cpu: 0.1, mem: 0.1 },
      { pid: 103, name: 'WindowServer', user: '_windowserver', cpu: 4.2, mem: 1.2 }, { pid: 389, name: 'loginwindow', user: t.user, cpu: 0, mem: 0.3 },
      { pid: 412, name: 'Dock', user: t.user, cpu: 0.3, mem: 0.6 }, { pid: 415, name: 'SystemUIServer', user: t.user, cpu: 0.1, mem: 0.3 },
      { pid: 418, name: 'Finder', user: t.user, cpu: 0.2, mem: 0.9 }, { pid: 520, name: 'Spotlight', user: t.user, cpu: 0, mem: 0.4 },
      { pid: 611, name: 'Terminal', user: t.user, cpu: 0.6, mem: 0.7 }
    ] : [
      { pid: 1, name: 'systemd', user: 'root', cpu: 0, mem: 0.1, cmd: '/sbin/init splash' }, { pid: 2, name: 'kthreadd', user: 'root', cpu: 0, mem: 0, cmd: '[kthreadd]' },
      { pid: 412, name: 'systemd-journald', user: 'root', cpu: 0, mem: 0.2 }, { pid: 618, name: 'NetworkManager', user: 'root', cpu: 0, mem: 0.3, cmd: '/usr/sbin/NetworkManager --no-daemon' },
      { pid: 702, name: 'snapd', user: 'root', cpu: 0.1, mem: 0.5, cmd: '/usr/lib/snapd/snapd' }, { pid: 1050, name: 'gdm3', user: 'root', cpu: 0, mem: 0.1, cmd: '/usr/sbin/gdm3' },
      { pid: 1622, name: 'gnome-shell', user: t.user, cpu: 3.1, mem: 4.2, cmd: '/usr/bin/gnome-shell' }, { pid: 1701, name: 'Xwayland', user: t.user, cpu: 0.2, mem: 0.8 },
      { pid: 2210, name: 'gnome-terminal-server', user: t.user, cpu: 0.4, mem: 0.9, cmd: '/usr/libexec/gnome-terminal-server' }
    ];
    let extra = [];
    try { extra = (io.sys.processes && io.sys.processes()) || []; } catch (e) {}
    const seen = new Set(base.map(p => p.name.toLowerCase()));
    extra.forEach(p => { if (!seen.has(String(p.name).toLowerCase())) { base.push(Object.assign({ user: t.user, cpu: 0.3, mem: 0.6 }, p)); seen.add(String(p.name).toLowerCase()); } });
    base.push({ pid: 4242, name: mac ? '-zsh' : 'bash', user: t.root ? 'root' : t.user, cpu: 0, mem: 0.1, tty: mac ? 'ttys000' : 'pts/0' });
    return base;
  }
  Term.procList = procList;
  function fakeIP(host) {
    if (/^(localhost|127\.0\.0\.1)$/i.test(host)) return '127.0.0.1';
    if (/^\d+\.\d+\.\d+\.\d+$/.test(host)) return host;
    let h = 0; for (const c of host) h = (h * 131 + c.charCodeAt(0)) >>> 0;
    return [((h >> 24) & 127) + 36, (h >> 16) & 255, (h >> 8) & 255, (h & 253) + 1].join('.');
  }
  Term.fakeIP = fakeIP;

  /* ---------- ls ---------- */
  const EXEC_EXT = /\.(sh|run|bin|AppImage|command|py)$/i;
  const ARCH_EXT = /\.(zip|tar|gz|tgz|bz2|xz|7z|rar|deb|rpm|dmg|pkg|apk|iso)$/i;
  const IMG_EXT = /\.(png|jpe?g|gif|bmp|svg|webp|heic|tiff?|ico)$/i;
  const AUD_EXT = /\.(mp3|wav|flac|ogg|m4a|aac|wma)$/i;
  const VID_EXT = /\.(mp4|mkv|mov|avi|webm|wmv)$/i;
  function isExec(s) { return !s.isDir && (EXEC_EXT.test(s.name) || /\/s?bin\//.test(s.path)); }
  function lsColor(s, name) {
    if (s.isDir) return C('01;34', name);
    if (isExec(s)) return C('01;32', name);
    if (ARCH_EXT.test(s.name)) return C('01;31', name);
    if (IMG_EXT.test(s.name) || VID_EXT.test(s.name)) return C('01;35', name);
    if (AUD_EXT.test(s.name)) return C('00;36', name);
    return name;
  }
  function perms(s) {
    if (s.isDir) return 'drwxr-xr-x';
    return isExec(s) || /\.app$/.test(s.name) ? '-rwxr-xr-x' : '-rw-r--r--';
  }
  function owner(io, t, s) {
    const home = t.home;
    const mine = s.path === home || s.path.indexOf(home + '/') === 0 || s.path.indexOf('/tmp') === 0;
    if (isMac(io)) return mine ? [t.user, 'staff'] : (/^\/Applications/.test(s.path) ? ['root', 'admin'] : ['root', 'wheel']);
    return mine ? [t.user, t.user] : ['root', 'root'];
  }
  function lsDate(io, ms) {
    const d = new Date(ms), now = new Date();
    const old = Math.abs(now - d) > 182 * 86400000;
    const tail = old ? ' ' + d.getFullYear() : OSSim.u.pad(d.getHours()) + ':' + OSSim.u.pad(d.getMinutes());
    if (io.lang === 'zh') return padL((d.getMonth() + 1) + '月', 3) + ' ' + padL(String(d.getDate()), 2) + ' ' + padL(tail, 5);
    return OSSim.u.MON_E[d.getMonth()] + ' ' + padL(String(d.getDate()), 2) + ' ' + padL(tail, 5);
  }
  function human(n, mac) {
    if (n < 1024) return String(n) + (mac ? 'B' : '');
    const u = ['K', 'M', 'G', 'T']; let i = -1;
    do { n /= 1024; i++; } while (n >= 1024 && i < 3);
    return (n < 10 ? n.toFixed(1) : Math.round(n)) + u[i];
  }
  function dirSize(io, s) { if (!s.isDir) return s.size; if (isMac(io)) { let n = 0; try { n = io.fs.list(s.path, null, { hidden: true }).length; } catch (e) {} return 64 + 32 * n; } return 4096; }

  function nameCmp(a, b, io) {
    if (a === '.' || a === '..' || b === '.' || b === '..') return a === b ? 0 : (a === '.' ? -1 : b === '.' ? 1 : a === '..' ? -1 : 1);
    const x = a.replace(/^\./, ''), y = b.replace(/^\./, '');
    const ax = /^[\x00-\x7f]/.test(x), ay = /^[\x00-\x7f]/.test(y);
    if (ax !== ay) return ax ? -1 : 1;
    if (ax) return isMac(io) ? (x < y ? -1 : x > y ? 1 : 0) : x.localeCompare(y, 'en', { sensitivity: 'base' });
    return x.localeCompare(y, 'zh-CN');
  }
  Term.nameCmp = nameCmp;
  P.ls = function (args, io, t) {
    const o = parseOpts(args, '', {}, { all: 'a', 'almost-all': 'A', 'human-readable': 'h', recursive: 'R', reverse: 'r', directory: 'd', color: 'color' });
    const f = o.flags;
    const color = !isMac(io) ? (io.isTTY && !f.has('--color=never')) || f.has('--color=always') : f.has('G') && io.isTTY;
    const long = f.has('l') || f.has('g') || f.has('o') || f.has('n');
    const showAll = f.has('a'), almost = f.has('A');
    const paths = o.rest.length ? o.rest : ['.'];
    let code = 0;
    const files = [], dirs = [];
    paths.forEach(p => {
      const st = io.fs.stat(p, t.cwd);
      if (!st) { io.err(isMac(io) ? 'ls: ' + p + ': No such file or directory\n' : 'ls: 无法访问 \'' + p + '\': 没有那个文件或目录\n'); code = 2; return; }
      if (st.isDir && !f.has('d')) dirs.push({ arg: p, st }); else files.push(Object.assign({}, st, { shownName: p }));
    });
    const sortFn = (a, b) => {
      let r;
      if (f.has('t')) r = b.mtime - a.mtime;
      else if (f.has('S')) r = b.size - a.size;
      else r = nameCmp(a.name, b.name, io);
      return f.has('r') ? -r : r;
    };
    const decorate = (s, name) => {
      let n = color ? lsColor(s, name) : name;
      if (f.has('F')) n += s.isDir ? '/' : isExec(s) ? '*' : '';
      else if (isMac(io) && f.has('p') && s.isDir) n += '/';
      if (!isMac(io) && /\s/.test(name) && io.isTTY) n = "'" + n + "'";
      return n;
    };
    const renderList = (list, header) => {
      let s = header || '';
      if (long) {
        let total = 0; list.forEach(x => total += Math.ceil(dirSize(io, x) / 1024) * (isMac(io) ? 2 : 1));
        if (header !== null) s += (isMac(io) ? 'total ' : L(io, '总计 ', 'total ')) + (f.has('h') && !isMac(io) ? human(total * 1024) : total) + '\n';
        const rows = list.map(x => {
          const [u, g] = owner(io, t, x);
          const links = x.isDir ? (isMac(io) ? String(2 + (x.name.length % 4)) : String(2)) : '1';
          const sz = f.has('h') ? human(dirSize(io, x), isMac(io)) : String(dirSize(io, x));
          return [perms(x) + (isMac(io) && x.hidden ? '@' : ''), links, u, g, sz, lsDate(io, x.mtime), decorate(x, x.shownName || x.name)];
        });
        const w = [0, 1, 2, 3, 4].map(i => Math.max(...rows.map(r => strW(r[i])), 0));
        rows.forEach(r => {
          if (isMac(io)) s += padR(r[0], w[0]) + ' ' + padL(r[1], w[1] + 1) + ' ' + padR(r[2], w[2]) + '  ' + padR(r[3], w[3]) + '  ' + padL(r[4], w[4]) + ' ' + r[5] + ' ' + r[6] + '\n';
          else s += r[0] + ' ' + padL(r[1], w[1]) + ' ' + padR(r[2], w[2]) + ' ' + (f.has('g') ? '' : padR(r[3], w[3]) + ' ') + padL(r[4], w[4]) + ' ' + r[5] + ' ' + r[6] + '\n';
        });
        return s;
      }
      if (f.has('1') || !io.isTTY) { list.forEach(x => { s += decorate(x, x.shownName || x.name) + '\n'; }); return s; }
      const names = list.map(x => (x.shownName || x.name) + (f.has('F') ? (x.isDir ? '/' : isExec(x) ? '*' : '') : '') + (!isMac(io) && /\s/.test(x.name) ? "''" : ''));
      if (!names.length) return s;
      return s + io.columns(names, (n, i) => decorate(list[i], list[i].shownName || list[i].name));
    };
    let outS = '';
    if (files.length) outS += renderList(files.sort(sortFn), null);
    const showHeader = dirs.length + files.length > 1 || f.has('R');
    const doDir = (arg, st, first) => {
      let items = io.fs.list(st.path, null, { hidden: showAll || almost });
      items = items.sort(sortFn);
      if (showAll) {
        const self = Object.assign({}, st, { name: '.', shownName: '.' });
        const par = io.fs.stat(io.fs.dirname(st.path)) || st;
        items = [self, Object.assign({}, par, { name: '..', shownName: '..' })].concat(items);
      }
      outS += (first && !files.length ? '' : '\n').replace(/^\n$/, outS ? '\n' : '') + renderList(items, showHeader ? arg + ':\n' : '');
      if (f.has('R')) items.filter(x => x.isDir && x.name !== '.' && x.name !== '..').forEach(x => doDir(arg.replace(/\/$/, '') + '/' + x.name, x, false));
    };
    dirs.forEach((d, i) => doDir(d.arg, d.st, i === 0));
    io.out(outS);
    return code;
  };
  P.dir = (a, io, t) => P.ls(a, io, t); P.dir.only = 'bash';
  P.vdir = (a, io, t) => P.ls(['-l'].concat(a), io, t); P.vdir.only = 'bash';

  /* ---------- 目录 ---------- */
  P.cd = function (args, io, t) {
    let p = args[0];
    if (!p || p === '~') p = t.root ? '/root' : t.home;
    if (p === '-') { p = io.env.OLDPWD || t.cwd; io.out(p + '\n'); }
    const abs = io.fs.norm(p, t.cwd);
    const st = io.fs.stat(abs);
    if (!st) { io.err(isMac(io) ? 'cd: no such file or directory: ' + args[0] + '\n' : 'bash: cd: ' + args[0] + ': 没有那个文件或目录\n'); return 1; }
    if (!st.isDir) { io.err(isMac(io) ? 'cd: not a directory: ' + args[0] + '\n' : 'bash: cd: ' + args[0] + ': 不是目录\n'); return 1; }
    io.env.OLDPWD = t.cwd;
    io.setCwd(abs);
    return 0;
  };
  P.pwd = (a, io, t) => { io.out(t.cwd + '\n'); };
  P.mkdir = function (args, io, t) {
    const o = parseOpts(args, 'pv', {}, { parents: 'p', verbose: 'v' });
    if (!o.rest.length) { io.err(isMac(io) ? 'usage: mkdir [-pv] [-m mode] directory_name ...\n' : 'mkdir: 缺少操作数\n请尝试执行 "mkdir --help" 来获取更多信息。\n'); return 1; }
    let code = 0;
    o.rest.forEach(p => {
      try { io.fs.mkdir(p, { cwd: t.cwd, parents: o.flags.has('p') }); if (o.flags.has('v')) io.out(L(io, "mkdir: 已创建目录 '" + p + "'\n", 'mkdir: created directory \'' + p + '\'\n')); }
      catch (e) {
        code = 1;
        if (e.code === 'EEXIST') io.err(isMac(io) ? 'mkdir: ' + p + ': File exists\n' : "mkdir: 无法创建目录 \"" + p + "\": 文件已存在\n");
        else io.err(isMac(io) ? 'mkdir: ' + p + ': No such file or directory\n' : "mkdir: 无法创建目录 \"" + p + "\": 没有那个文件或目录\n");
      }
    });
    return code;
  };
  P.rmdir = function (args, io, t) {
    let code = 0;
    args.filter(a => a[0] !== '-').forEach(p => {
      const st = io.fs.stat(p, t.cwd);
      if (!st) { io.err(L(io, "rmdir: 删除 '" + p + "' 失败: 没有那个文件或目录\n", 'rmdir: ' + p + ': No such file or directory\n')); code = 1; return; }
      if (!st.isDir) { io.err(L(io, "rmdir: 删除 '" + p + "' 失败: 不是目录\n", 'rmdir: ' + p + ': Not a directory\n')); code = 1; return; }
      try { io.fs.rm(p, { cwd: t.cwd }); } catch (e) { io.err(L(io, "rmdir: 删除 '" + p + "' 失败: 目录非空\n", 'rmdir: ' + p + ': Directory not empty\n')); code = 1; }
    });
    return code;
  };
  P.rm = function (args, io, t) {
    const o = parseOpts(args, 'rRfiv', {}, { recursive: 'r', force: 'f', verbose: 'v' });
    const rec = o.flags.has('r') || o.flags.has('R'), force = o.flags.has('f');
    if (!o.rest.length) { if (!force) { io.err(L(io, 'rm: 缺少操作数\n请尝试执行 "rm --help" 来获取更多信息。\n', 'usage: rm [-f | -i] [-dIPRrvWx] file ...\n')); return 1; } return 0; }
    let code = 0;
    o.rest.forEach(p => {
      const st = io.fs.stat(p, t.cwd);
      if (!st) { if (!force) { io.err(L(io, "rm: 无法删除 '" + p + "': 没有那个文件或目录\n", 'rm: ' + p + ': No such file or directory\n')); code = 1; } return; }
      if (st.path === '/' || st.path === t.home && rec) {
        if (st.path === '/') { io.err(L(io, "rm: 在 '/' 进行递归操作十分危险\nrm: 使用 --no-preserve-root 选项跳过安全模式\n", 'rm: "/" may not be removed\n')); code = 1; return; }
      }
      if (st.isDir && !rec) { io.err(L(io, "rm: 无法删除 '" + p + "': 是一个目录\n", 'rm: ' + p + ': is a directory\n')); code = 1; return; }
      if (!t.root && !st.path.startsWith(t.home) && !st.path.startsWith('/tmp')) { io.err(L(io, "rm: 无法删除 '" + p + "': 权限不够\n", 'rm: ' + p + ': Permission denied\n')); code = 1; return; }
      io.fs.rm(st.path, { recursive: true });
      if (o.flags.has('v')) io.out(L(io, "已删除 '" + p + "'\n", p + '\n'));
    });
    return code;
  };
  function cpmv(kind) {
    return function (args, io, t) {
      const o = parseOpts(args, 'rRfivnap', {}, { recursive: 'r', force: 'f', verbose: 'v' });
      const rest = o.rest;
      const name = kind;
      if (rest.length < 2) { io.err(rest.length ? L(io, name + ": 在 '" + rest[0] + "' 后缺少了要操作的目标文件\n", 'usage: ' + name + ' source target\n') : L(io, name + ': 缺少了文件操作数\n', 'usage: ' + name + ' source target\n')); return 1; }
      const dst = rest.pop();
      const dstSt = io.fs.stat(dst, t.cwd);
      if (rest.length > 1 && !(dstSt && dstSt.isDir)) { io.err(L(io, name + ": 目标 '" + dst + "' 不是目录\n", name + ': ' + dst + ' is not a directory\n')); return 1; }
      let code = 0;
      rest.forEach(src => {
        const st = io.fs.stat(src, t.cwd);
        if (!st) { io.err(L(io, name + ": 无法获取 '" + src + "' 的文件状态(stat): 没有那个文件或目录\n", name + ': ' + src + ': No such file or directory\n')); code = 1; return; }
        if (kind === 'cp' && st.isDir && !(o.flags.has('r') || o.flags.has('R') || o.flags.has('a'))) { io.err(L(io, "cp: 未指定 -r；略过目录 '" + src + "'\n", 'cp: ' + src + ' is a directory (not copied).\n')); code = 1; return; }
        try {
          if (kind === 'cp') io.fs.cp(st.path, io.fs.norm(dst, t.cwd), { recursive: true, overwrite: true });
          else io.fs.mv(st.path, io.fs.norm(dst, t.cwd), { overwrite: true });
          if (o.flags.has('v')) io.out("'" + src + "' -> '" + dst + "'\n");
        } catch (e) { io.err(name + ': ' + e.message + '\n'); code = 1; }
      });
      return code;
    };
  }
  P.cp = cpmv('cp'); P.mv = cpmv('mv');
  P.touch = function (args, io, t) {
    let code = 0;
    args.filter(a => a[0] !== '-').forEach(p => {
      try { if (io.fs.exists(p, t.cwd)) io.fs.append(p, '', { cwd: t.cwd }); else io.fs.write(p, '', { cwd: t.cwd }); }
      catch (e) { io.err(L(io, "touch: 无法创建 '" + p + "': 没有那个文件或目录\n", 'touch: ' + p + ': No such file or directory\n')); code = 1; }
    });
    return code;
  };
  P.ln = function (args, io, t) {
    const rest = args.filter(a => a[0] !== '-');
    if (rest.length < 2) { io.err(L(io, 'ln: 缺少了文件操作数\n', 'usage: ln [-s] source target\n')); return 1; }
    try { io.fs.cp(rest[0], rest[1], { cwd: t.cwd, recursive: true }); } catch (e) { io.err('ln: ' + e.message + '\n'); return 1; }
    return 0;
  };
  ['chmod', 'chown', 'chgrp', 'chflags', 'xattr'].forEach(n => {
    P[n] = function (args, io, t) {
      const files = args.filter(a => a[0] !== '-').slice(n === 'xattr' ? 0 : 1);
      let code = 0;
      files.forEach(p => { if (!io.fs.exists(p, t.cwd)) { io.err(L(io, n + ": 无法访问 '" + p + "': 没有那个文件或目录\n", n + ': ' + p + ': No such file or directory\n')); code = 1; } });
      if ((n === 'chown' || n === 'chgrp') && !t.root && !t._sudo && !code) { io.err(L(io, n + ": 正在更改 '" + files[0] + "' 的所有者: 不允许的操作\n", n + ': ' + files[0] + ': Operation not permitted\n')); return 1; }
      return code;
    };
  });

  /* ---------- 文件内容 ---------- */
  function readInputs(io, t, files, cmd) {
    if (!files.length || (files.length === 1 && files[0] === '-')) return [{ name: '-', text: io.stdin || '' }];
    const out = [];
    files.forEach(p => {
      if (p === '-') { out.push({ name: '-', text: io.stdin || '' }); return; }
      const st = io.fs.stat(p, t.cwd);
      if (!st) { io.err(isMac(io) ? cmd + ': ' + p + ': No such file or directory\n' : cmd + ': ' + p + ': 没有那个文件或目录\n'); out.push(null); return; }
      if (st.isDir) { io.err(isMac(io) ? cmd + ': ' + p + ': Is a directory\n' : cmd + ': ' + p + ': 是一个目录\n'); out.push(null); return; }
      let d = io.fs.read(st.path);
      if (/^data:/.test(d)) d = binaryish(d);
      out.push({ name: p, text: d });
    });
    return out;
  }
  function binaryish(d) {
    let s = ''; const r = OSSim.u.rng(d.length);
    for (let i = 0; i < 240; i++) { const c = Math.floor(r() * 94) + 33; s += String.fromCharCode(c); if (i % 60 === 59) s += '\n'; }
    return '\u0089PNG\n' + s + '\n';
  }
  P.cat = function (args, io, t) {
    const o = parseOpts(args, 'nbsAEvT', {});
    const ins = o.rest.length ? [] : readInputs(io, t, [], 'cat');
    let n = 0;
    const each = x => {
      if (!x) return;
      let s = x.text;
      if (o.flags.has('n') || o.flags.has('b')) s = s.split('\n').map((l, i, a) => (i === a.length - 1 && l === '') ? '' : (o.flags.has('b') && !l ? '' : padL(String(++n), 6) + '\t') + l).join('\n');
      io.out(s);
    };
    let bad = false;
    if (o.rest.length) o.rest.forEach(p => { const x = readInputs(io, t, [p], 'cat')[0]; if (!x) bad = true; each(x); });
    else ins.forEach(each);
    return bad ? 1 : 0;
  };
  P.tac = function (args, io, t) { readInputs(io, t, args, 'tac').forEach(x => { if (x) io.out(x.text.replace(/\n$/, '').split('\n').reverse().join('\n') + '\n'); }); };
  function headTail(kind) {
    return function (args, io, t) {
      const o = parseOpts(args, 'qv', { n: true, c: true }, { lines: 'n', bytes: 'c' });
      let n = parseInt(o.vals.n || '10', 10); if (isNaN(n)) n = 10;
      const ins = readInputs(io, t, o.rest, kind);
      ins.forEach((x, i) => {
        if (!x) return;
        if (ins.length > 1) io.out((i ? '\n' : '') + '==> ' + x.name + ' <==\n');
        if (o.vals.c) { const c = parseInt(o.vals.c, 10); io.out(kind === 'head' ? x.text.slice(0, c) : x.text.slice(-c)); return; }
        const lines = x.text.replace(/\n$/, '').split('\n');
        const sel = kind === 'head' ? lines.slice(0, n) : (String(o.vals.n || '').startsWith('+') ? lines.slice(n - 1) : lines.slice(-n));
        if (x.text) io.out(sel.join('\n') + '\n');
      });
    };
  }
  P.head = headTail('head'); P.tail = headTail('tail');
  P.wc = function (args, io, t) {
    const o = parseOpts(args, 'lwcm', {});
    const f = o.flags.size ? o.flags : new Set(['l', 'w', 'c']);
    const ins = readInputs(io, t, o.rest, 'wc');
    const tot = [0, 0, 0];
    const fmt = (l, w, c, name) => {
      const cols = []; if (f.has('l')) cols.push(l); if (f.has('w')) cols.push(w); if (f.has('c') || f.has('m')) cols.push(c);
      const width = isMac(io) ? 8 : (ins.length > 1 || o.rest.length ? Math.max(...cols.map(x => String(x).length), String(tot[2]).length) : 0);
      return cols.map(x => isMac(io) ? padL(String(x), width) : padL(String(x), width)).join(isMac(io) ? '' : ' ') + (name && name !== '-' ? ' ' + name : '') + '\n';
    };
    ins.forEach(x => {
      if (!x) return;
      const s = x.text;
      const l = (s.match(/\n/g) || []).length, w = (s.match(/\S+/g) || []).length;
      const c = f.has('m') ? Array.from(s).length : new TextEncoder().encode(s).length;
      tot[0] += l; tot[1] += w; tot[2] += c;
      io.out(fmt(l, w, c, x.name));
    });
    if (ins.length > 1) io.out(fmt(tot[0], tot[1], tot[2], L(io, '总计', 'total')));
  };
  P.grep = function (args, io, t) {
    const o = parseOpts(args, 'ivnclrRwoEFHhsq', { e: true, A: true, B: true, C: true, m: true }, { 'ignore-case': 'i', 'invert-match': 'v', 'line-number': 'n', count: 'c', recursive: 'r', color: 'color' });
    const f = o.flags;
    let pat = o.vals.e != null ? o.vals.e : o.rest.shift();
    if (pat == null) { io.err(L(io, '用法: grep [选项]... 模式 [文件]...\n请尝试执行 "grep --help" 来获取更多信息。\n', 'usage: grep [-abcdDEFGHhIiJLlMmnOopqRSsUVvwXxZz] [-A num] [-B num] [-C[num]]\n\t[-e pattern] [-f file] [--binary-files=value] [--color=when]\n\t[--context[=num]] [--directories=action] [--label] [--line-buffered]\n\t[--null] [pattern] [file ...]\n')); return 2; }
    let src = f.has('F') ? pat.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') : (f.has('E') ? pat : pat.replace(/\\\|/g, '|').replace(/\\\(/g, '(').replace(/\\\)/g, ')'));
    if (f.has('w')) src = '\\b(?:' + src + ')\\b';
    let re;
    try { re = new RegExp(src, 'g' + (f.has('i') ? 'i' : '')); } catch (e) { io.err('grep: ' + L(io, '无效的正则表达式', 'invalid regular expression') + '\n'); return 2; }
    const color = io.isTTY && !isMac(io) || f.has('--color=always');
    let targets = [];
    if (f.has('r') || f.has('R')) {
      const roots = o.rest.length ? o.rest : ['.'];
      roots.forEach(r => io.fs.walk(r, s => { if (!s.isDir) targets.push({ name: (r === '.' ? '' : r.replace(/\/$/, '') + '/') + s.path.slice(io.fs.norm(r, t.cwd).length).replace(/^\//, ''), path: s.path }); }, t.cwd));
      targets = targets.map(x => ({ name: x.name, text: io.fs.read(x.path) })).filter(x => !/^data:/.test(x.text));
    } else targets = readInputs(io, t, o.rest, 'grep').filter(Boolean);
    const showName = (targets.length > 1 || f.has('r') || f.has('R') || f.has('H')) && !f.has('h');
    let found = 0;
    const maxN = o.vals.m ? +o.vals.m : Infinity;
    targets.forEach(x => {
      const lines = x.text.replace(/\n$/, '').split('\n');
      let cnt = 0;
      for (let i = 0; i < lines.length && cnt < maxN; i++) {
        re.lastIndex = 0;
        const hit = re.test(lines[i]);
        if (hit === f.has('v')) continue;
        cnt++; found++;
        if (f.has('q')) return;
        if (f.has('c') || f.has('l')) continue;
        let line = lines[i];
        if (f.has('o') && !f.has('v')) { re.lastIndex = 0; const ms = lines[i].match(re) || []; ms.forEach(m => io.out((showName ? (color ? C('35', x.name) + C('36', ':') : x.name + ':') : '') + (color ? C('01;31', m) : m) + '\n')); continue; }
        if (color && !f.has('v')) { re.lastIndex = 0; line = line.replace(re, m => C('01;31', m)); }
        const pre = (showName ? (color ? C('35', x.name) + C('36', ':') : x.name + ':') : '') + (f.has('n') ? (color ? C('32', String(i + 1)) + C('36', ':') : (i + 1) + ':') : '');
        io.out(pre + line + '\n');
      }
      if (f.has('c')) io.out((showName ? x.name + ':' : '') + cnt + '\n');
      if (f.has('l') && cnt) io.out((color ? C('35', x.name) : x.name) + '\n');
    });
    return found ? 0 : 1;
  };
  P.egrep = (a, io, t) => P.grep(['-E'].concat(a), io, t);
  P.fgrep = (a, io, t) => P.grep(['-F'].concat(a), io, t);
  P.sort = function (args, io, t) {
    const o = parseOpts(args, 'rnufbhM', { k: true, t: true });
    let lines = [];
    readInputs(io, t, o.rest, 'sort').forEach(x => { if (x) lines = lines.concat(x.text.replace(/\n$/, '').split('\n')); });
    if (lines.length === 1 && lines[0] === '') return;
    const key = l => { if (!o.vals.k) return l; const k = parseInt(o.vals.k, 10) - 1; const parts = o.vals.t ? l.split(o.vals.t) : l.trim().split(/\s+/); return parts.slice(k).join(o.vals.t || ' '); };
    const cmp = o.flags.has('n') || o.flags.has('h') ? (a, b) => (parseFloat(key(a)) || 0) - (parseFloat(key(b)) || 0)
      : o.flags.has('f') ? (a, b) => key(a).toLowerCase().localeCompare(key(b).toLowerCase())
      : (a, b) => key(a) < key(b) ? -1 : key(a) > key(b) ? 1 : 0;
    lines.sort(cmp);
    if (o.flags.has('r')) lines.reverse();
    if (o.flags.has('u')) lines = lines.filter((l, i) => i === 0 || l !== lines[i - 1]);
    io.out(lines.join('\n') + '\n');
  };
  P.uniq = function (args, io, t) {
    const o = parseOpts(args, 'cdui', {});
    const x = readInputs(io, t, o.rest.slice(0, 1), 'uniq')[0]; if (!x) return 1;
    const lines = x.text.replace(/\n$/, '').split('\n');
    const groups = [];
    lines.forEach(l => { const g = groups[groups.length - 1]; if (g && (o.flags.has('i') ? g.l.toLowerCase() === l.toLowerCase() : g.l === l)) g.n++; else groups.push({ l, n: 1 }); });
    let s = '';
    groups.forEach(g => {
      if (o.flags.has('d') && g.n < 2) return; if (o.flags.has('u') && g.n > 1) return;
      s += (o.flags.has('c') ? padL(String(g.n), 7) + ' ' : '') + g.l + '\n';
    });
    io.out(s);
  };
  P.cut = function (args, io, t) {
    const o = parseOpts(args, 's', { d: true, f: true, c: true, b: true });
    const x = readInputs(io, t, o.rest, 'cut')[0]; if (!x) return 1;
    const ranges = String(o.vals.f || o.vals.c || o.vals.b || '1').split(',').map(r => { const m = /^(\d*)-?(\d*)$/.exec(r); const a = m[1] ? +m[1] : 1; const b = r.indexOf('-') >= 0 ? (m[2] ? +m[2] : Infinity) : a; return [a, b]; });
    const inR = i => ranges.some(([a, b]) => i >= a && i <= b);
    const d = o.vals.d != null ? o.vals.d : '\t';
    io.out(x.text.replace(/\n$/, '').split('\n').map(l => {
      if (o.vals.f) { if (l.indexOf(d) < 0) return o.flags.has('s') ? null : l; return l.split(d).filter((_, i) => inR(i + 1)).join(d); }
      return Array.from(l).filter((_, i) => inR(i + 1)).join('');
    }).filter(l => l !== null).join('\n') + '\n');
  };
  P.tr = function (args, io) {
    const o = parseOpts(args, 'dsc', {});
    const expand = s => s.replace(/\[:upper:\]/g, 'A-Z').replace(/\[:lower:\]/g, 'a-z').replace(/\[:digit:\]/g, '0-9').replace(/\[:space:\]/g, ' \t\n').replace(/\\n/g, '\n').replace(/\\t/g, '\t')
      .replace(/(.)-(.)/g, (m, a, b) => { let r = ''; for (let c = a.charCodeAt(0); c <= b.charCodeAt(0); c++) r += String.fromCharCode(c); return r; });
    const s1 = expand(o.rest[0] || ''), s2 = expand(o.rest[1] || '');
    let s = io.stdin || '';
    if (o.flags.has('d')) s = Array.from(s).filter(c => s1.indexOf(c) < 0).join('');
    else s = Array.from(s).map(c => { const i = s1.indexOf(c); return i < 0 ? c : (s2[Math.min(i, s2.length - 1)] || ''); }).join('');
    if (o.flags.has('s')) { const set = s2 || s1; s = s.replace(/(.)\1+/g, (m, c) => set.indexOf(c) >= 0 ? c : m); }
    io.out(s);
  };
  P.sed = function (args, io, t) {
    const o = parseOpts(args, 'nEri', { e: true });
    const script = o.vals.e || o.rest.shift();
    if (!script) { io.err(L(io, 'sed: 没有提供命令\n', 'usage: sed script [file ...]\n')); return 1; }
    const ins = readInputs(io, t, o.rest, 'sed');
    const cmds = script.split(/;\s*/).map(c => {
      let m = /^s(.)(.*?)\1(.*?)\1([gip0-9]*)$/.exec(c);
      if (m) return { t: 's', re: new RegExp(m[2].replace(/\\\(/g, '(').replace(/\\\)/g, ')'), (m[4].indexOf('g') >= 0 ? 'g' : '') + (m[4].indexOf('i') >= 0 ? 'i' : '')), rep: m[3].replace(/\\(\d)/g, '$$$1').replace(/&/g, '$$&'), p: m[4].indexOf('p') >= 0 };
      m = /^(\d+|\$)?(?:,(\d+|\$))?([dp])$/.exec(c); if (m) return { t: m[3], a: m[1], b: m[2] };
      m = /^\/(.*)\/([dp])$/.exec(c); if (m) return { t: m[2], re: new RegExp(m[1]) };
      return null;
    });
    if (cmds.some(c => !c)) { io.err('sed: -e ' + L(io, '表达式 #1，字符 1：未知的命令', 'expression #1, char 1: unknown command') + '\n'); return 1; }
    ins.forEach(x => {
      if (!x) return;
      const lines = x.text.replace(/\n$/, '').split('\n');
      let s = '';
      lines.forEach((l, i) => {
        let del = false, extra = '';
        const n = i + 1, last = i === lines.length - 1;
        cmds.forEach(c => {
          if (del) return;
          const inAddr = c.re ? c.re.test(l) : (c.a == null || (c.b == null ? (c.a === '$' ? last : +c.a === n) : (n >= +c.a && (c.b === '$' || n <= +c.b))));
          if (c.t === 's') { const nl = l.replace(c.re, c.rep); if (nl !== l && c.p) extra += nl + '\n'; l = nl; }
          else if (c.t === 'd' && inAddr) del = true;
          else if (c.t === 'p' && inAddr) extra += l + '\n';
        });
        if (!del && !o.flags.has('n')) s += l + '\n';
        s += extra;
      });
      if (o.flags.has('i') && x.name !== '-') io.fs.write(x.name, s, { cwd: t.cwd }); else io.out(s);
    });
  };
  P.awk = function (args, io, t) {
    const o = parseOpts(args, '', { F: true, v: true });
    const prog = o.rest.shift() || '';
    const ins = readInputs(io, t, o.rest, 'awk');
    const m = /^\s*(?:\/(.*)\/|(NR\s*[=<>!]=?\s*\d+))?\s*(?:\{\s*(.*?)\s*\})?\s*$/.exec(prog);
    if (!m) { io.err('awk: ' + L(io, '语法错误', 'syntax error') + '\n'); return 2; }
    const re = m[1] ? new RegExp(m[1]) : null;
    const nrCond = m[2] ? m[2].replace(/^NR\s*/, '') : null;
    const action = m[3] != null ? m[3] : 'print $0';
    let NR = 0;
    ins.forEach(x => {
      if (!x) return;
      x.text.replace(/\n$/, '').split('\n').forEach(l => {
        NR++;
        if (re && !re.test(l)) return;
        if (nrCond) { const mm = /^([=<>!]=?)\s*(\d+)$/.exec(nrCond); const v = +mm[2]; const ok = { '==': NR === v, '=': NR === v, '<': NR < v, '>': NR > v, '<=': NR <= v, '>=': NR >= v, '!=': NR !== v }[mm[1]]; if (!ok) return; }
        const fields = o.vals.F ? l.split(o.vals.F) : l.trim().split(/\s+/);
        const val = tok => {
          tok = tok.trim();
          if (tok === '$0') return l;
          if (/^\$\d+$/.test(tok)) return fields[+tok.slice(1) - 1] || '';
          if (tok === 'NR') return String(NR); if (tok === 'NF') return String(fields.length);
          if (tok === '$NF') return fields[fields.length - 1] || '';
          if (/^".*"$/.test(tok)) return tok.slice(1, -1).replace(/\\t/g, '\t').replace(/\\n/g, '\n');
          return tok;
        };
        action.split(/;\s*/).forEach(st => {
          const pm = /^print\s*(.*)$/.exec(st.trim());
          if (!pm) return;
          const parts = pm[1] ? pm[1].split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/) : ['$0'];
          io.out(parts.map(p => p.trim().split(/\s+(?=(?:[^"]*"[^"]*")*[^"]*$)/).map(val).join('')).join(' ') + '\n');
        });
      });
    });
  };
  P.tee = function (args, io, t) {
    const o = parseOpts(args, 'a', {});
    const s = io.stdin || '';
    o.rest.forEach(p => io.fs.write(p, s, { cwd: t.cwd, append: o.flags.has('a') }));
    io.out(s);
  };
  P.xargs = async function (args, io, t) {
    const words = (io.stdin || '').split(/\s+/).filter(Boolean);
    const cmd = (args.length ? args : ['echo']).map(a => /\s/.test(a) ? "'" + a + "'" : a).join(' ');
    return io.run(cmd + ' ' + words.map(w => "'" + w.replace(/'/g, "'\\''") + "'").join(' '));
  };
  P.rev = (args, io, t) => { readInputs(io, t, args, 'rev').forEach(x => { if (x) io.out(x.text.replace(/\n$/, '').split('\n').map(l => Array.from(l).reverse().join('')).join('\n') + '\n'); }); };
  P.nl = (args, io, t) => { readInputs(io, t, args, 'nl').forEach(x => { if (x) { let n = 0; io.out(x.text.replace(/\n$/, '').split('\n').map(l => l.trim() ? padL(String(++n), 6) + '\t' + l : '').join('\n') + '\n'); } }); };
  P.shuf = (args, io, t) => { const x = readInputs(io, t, args.filter(a => a[0] !== '-'), 'shuf')[0]; if (!x) return 1; const l = x.text.replace(/\n$/, '').split('\n'); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } io.out(l.join('\n') + '\n'); };
  P.base64 = (args, io, t) => {
    const o = parseOpts(args, 'dD', {});
    const x = readInputs(io, t, o.rest, 'base64')[0]; if (!x) return 1;
    try {
      if (o.flags.has('d') || o.flags.has('D')) io.out(new TextDecoder().decode(Uint8Array.from(atob(x.text.replace(/\s/g, '')), c => c.charCodeAt(0))));
      else { const b = new TextEncoder().encode(x.text); let s = ''; b.forEach(c => s += String.fromCharCode(c)); io.out(btoa(s).replace(/(.{76})/g, '$1\n') + '\n'); }
    } catch (e) { io.err('base64: ' + L(io, '输入无效', 'invalid input') + '\n'); return 1; }
  };
  async function digest(algo, text) {
    if (!(window.crypto && crypto.subtle)) return '0'.repeat(64);
    const h = await crypto.subtle.digest(algo, new TextEncoder().encode(text));
    return Array.from(new Uint8Array(h)).map(b => b.toString(16).padStart(2, '0')).join('');
  }
  P.sha256sum = async (args, io, t) => { for (const x of readInputs(io, t, args, 'sha256sum')) if (x) io.out(await digest('SHA-256', x.text) + '  ' + x.name + '\n'); };
  P.sha1sum = async (args, io, t) => { for (const x of readInputs(io, t, args, 'sha1sum')) if (x) io.out(await digest('SHA-1', x.text) + '  ' + x.name + '\n'); };
  P.shasum = async (args, io, t) => { const o = parseOpts(args, '', { a: true }); const algo = o.vals.a === '256' ? 'SHA-256' : 'SHA-1'; for (const x of readInputs(io, t, o.rest, 'shasum')) if (x) io.out(await digest(algo, x.text) + '  ' + x.name + '\n'); };
  P.sha256sum.only = 'bash'; P.sha1sum.only = 'bash'; P.shasum.only = 'zsh';

  /* ---------- 查找 / 树 ---------- */
  P.find = function (args, io, t) {
    const roots = []; let i = 0;
    while (i < args.length && args[i][0] !== '-') roots.push(args[i++]);
    if (!roots.length) roots.push('.');
    const tests = [];
    let maxDepth = Infinity, minDepth = 0;
    for (; i < args.length; i++) {
      const a = args[i];
      if (a === '-name' || a === '-iname') { const re = Term.globToRe(args[++i] || '*', a === '-iname'); tests.push(s => re.test(s.name)); }
      else if (a === '-type') { const ty = args[++i]; tests.push(s => ty === 'd' ? s.isDir : !s.isDir); }
      else if (a === '-maxdepth') maxDepth = +args[++i];
      else if (a === '-mindepth') minDepth = +args[++i];
      else if (a === '-size') { const m = /^([+-]?)(\d+)([ckMG]?)$/.exec(args[++i] || ''); if (m) { const mul = { c: 1, k: 1024, M: 1048576, G: 1073741824, '': 512 }[m[3]]; const v = +m[2] * mul; tests.push(s => m[1] === '+' ? s.size > v : m[1] === '-' ? s.size < v : Math.ceil(s.size / mul) === +m[2]); } }
      else if (a === '-empty') tests.push(s => s.isDir ? io.fs.list(s.path, null, { hidden: true }).length === 0 : s.size === 0);
      else if (a === '-print') {}
      else { io.err(L(io, "find: 未知的断言 '" + a + "'\n", 'find: ' + a + ': unknown primary or operator\n')); return 1; }
    }
    let code = 0;
    roots.forEach(r => {
      const abs = io.fs.norm(r, t.cwd);
      if (!io.fs.exists(abs)) { io.err(L(io, "find: '" + r + "': 没有那个文件或目录\n", 'find: ' + r + ': No such file or directory\n')); code = 1; return; }
      io.fs.walk(abs, (s, depth) => {
        if (depth > maxDepth) return false;
        if (depth < minDepth) return;
        if (tests.every(f => f(s))) {
          const rel = s.path === abs ? r : (r.replace(/\/$/, '') + s.path.slice(abs.length));
          io.out(rel + '\n');
        }
      });
    });
    return code;
  };
  P.tree = function (args, io, t) {
    const o = parseOpts(args, 'adfC', { L: true });
    const root = o.rest[0] || '.';
    const abs = io.fs.norm(root, t.cwd);
    if (!io.fs.isDir(abs)) { io.out(root + ' [error opening dir]\n\n0 directories, 0 files\n'); return 2; }
    const max = o.vals.L ? +o.vals.L : Infinity;
    const color = io.isTTY;
    let nd = 0, nf = 0, s = (color ? C('01;34', root) : root) + '\n';
    (function rec(p, prefix, depth) {
      if (depth > max) return;
      let items = io.fs.list(p, null, { hidden: o.flags.has('a') });
      if (o.flags.has('d')) items = items.filter(x => x.isDir);
      items.sort((a, b) => a.name.localeCompare(b.name, 'zh-CN'));
      items.forEach((x, i) => {
        const last = i === items.length - 1;
        s += prefix + (last ? '└── ' : '├── ') + (color ? lsColor(x, x.name) : x.name) + '\n';
        if (x.isDir) { nd++; rec(x.path, prefix + (last ? '    ' : '│   '), depth + 1); } else nf++;
      });
    })(abs, '', 1);
    s += '\n' + nd + (nd === 1 ? ' directory' : ' directories') + (o.flags.has('d') ? '' : ', ' + nf + (nf === 1 ? ' file' : ' files')) + '\n';
    io.out(s);
  };
  P.stat = function (args, io, t) {
    let code = 0;
    args.filter(a => a[0] !== '-').forEach(p => {
      const s = io.fs.stat(p, t.cwd);
      if (!s) { io.err(L(io, "stat: 无法获取 '" + p + "' 的文件状态: 没有那个文件或目录\n", 'stat: ' + p + ': stat: No such file or directory\n')); code = 1; return; }
      const d = new Date(s.mtime).toISOString().replace('T', ' ').replace('Z', '000000 +0800');
      if (isMac(io)) { io.out('16777232 ' + (1000 + s.name.length) + ' ' + perms(s) + ' 1 ' + owner(io, t, s).join(' ') + ' 0 ' + dirSize(io, s) + ' "' + new Date(s.mtime).toString().slice(4, 24) + '" ' + p + '\n'); return; }
      io.out('  文件：' + p + '\n  大小：' + padR(String(dirSize(io, s)), 10) + '\t块：' + padR(String(Math.ceil(s.size / 512) * 8), 10) + ' IO 块大小：4096   ' + (s.isDir ? '目录' : '普通文件') + '\n设备：8,2\tInode：' + (100000 + s.name.length * 37) + '     硬链接：1\n权限：(' + (s.isDir || isExec(s) ? '0755' : '0644') + '/' + perms(s) + ')  Uid：( 1000/' + owner(io, t, s)[0] + ')   Gid：( 1000/' + owner(io, t, s)[1] + ')\n访问时间：' + d + '\n修改时间：' + d + '\n变更时间：' + d + '\n创建时间：' + new Date(s.ctime).toISOString().replace('T', ' ').replace('Z', '000000 +0800') + '\n');
    });
    return code;
  };
  P.file = function (args, io, t) {
    args.filter(a => a[0] !== '-').forEach(p => {
      const s = io.fs.stat(p, t.cwd);
      if (!s) { io.out(p + ': cannot open `' + p + "' (No such file or directory)\n"); return; }
      let ty = 'ASCII text';
      if (s.isDir) ty = 'directory';
      else if (/^image\/png/.test(s.mime)) ty = 'PNG image data, 1920 x 1080, 8-bit/color RGBA, non-interlaced';
      else if (/^image\/jpeg/.test(s.mime)) ty = 'JPEG image data, JFIF standard 1.01';
      else if (/svg/.test(s.mime)) ty = 'SVG Scalable Vector Graphics image';
      else if (/pdf/.test(s.mime)) ty = 'PDF document, version 1.7';
      else if (/zip/.test(s.mime)) ty = 'Zip archive data, at least v2.0 to extract';
      else if (/audio/.test(s.mime)) ty = 'Audio file with ID3 version 2.4.0';
      else if (/video/.test(s.mime)) ty = 'ISO Media, MP4 v2 [ISO 14496-14]';
      else if (s.ext === 'sh') ty = 'Bourne-Again shell script, ASCII text executable';
      else if (s.ext === 'py') ty = 'Python script, ASCII text executable';
      else if (s.size === 0) ty = 'empty';
      else { const d = io.fs.read(s.path); if (/[^\x00-\x7f]/.test(d)) ty = 'Unicode text, UTF-8 text'; }
      io.out(p + ': ' + ty + '\n');
    });
  };
  P.du = function (args, io, t) {
    const o = parseOpts(args, 'shac', { d: true });
    const roots = o.rest.length ? o.rest : ['.'];
    const fmt = n => o.flags.has('h') ? human(n) : String(Math.ceil(n / 1024));
    roots.forEach(r => {
      const abs = io.fs.norm(r, t.cwd);
      if (!io.fs.exists(abs)) { io.err(L(io, "du: 无法访问 '" + r + "': 没有那个文件或目录\n", 'du: ' + r + ': No such file or directory\n')); return; }
      const sizes = new Map();
      const total = (function rec(p) { const s = io.fs.stat(p); if (!s.isDir) return Math.max(4096, s.size); let sum = 4096; io.fs.list(p, null, { hidden: true }).forEach(c => sum += rec(c.path)); sizes.set(p, sum); return sum; })(abs);
      if (!o.flags.has('s')) Array.from(sizes.entries()).filter(([p]) => p !== abs).reverse().forEach(([p, n]) => io.out(fmt(n) + '\t' + r.replace(/\/$/, '') + p.slice(abs.length) + '\n'));
      io.out(fmt(total) + '\t' + r + '\n');
    });
  };
  P.df = function (args, io, t) {
    const h = args.some(a => /h/.test(a));
    const used = 11.8 * 1024 ** 3 + io.fs.usage('/');
    if (isMac(io)) {
      const tot = 460.4 * 1024 ** 3;
      const f = n => h ? human(n).replace(/([KMGT])$/, '$1i') : String(Math.round(n / 512));
      io.out('Filesystem        ' + (h ? 'Size' : '512-blocks') + '    Used   Avail Capacity iused ifree %iused  Mounted on\n' +
        '/dev/disk3s1s1   ' + padL(f(tot), 6) + '  ' + padL(f(used), 6) + '  ' + padL(f(tot - used - 40 * 1024 ** 3), 6) + '     ' + Math.round(used / tot * 100) + '%  412k  3.7G    0%   /\n' +
        'devfs            ' + padL(h ? '200Ki' : '400', 6) + '  ' + padL(h ? '200Ki' : '400', 6) + '  ' + padL(h ? '0Bi' : '0', 6) + '   100%   692     0  100%   /dev\n' +
        '/dev/disk3s5     ' + padL(f(tot), 6) + '  ' + padL(f(40 * 1024 ** 3), 6) + '  ' + padL(f(tot - used - 40 * 1024 ** 3), 6) + '    11%  1.2M  3.7G    0%   /System/Volumes/Data\n');
      return;
    }
    const tot = 97.9 * 1024 ** 3;
    const f = n => h ? human(n) : String(Math.round(n / 1024));
    io.out(L(io, '文件系统        ', 'Filesystem      ') + padL(h ? L(io, '大小', 'Size') : '1K-块', 6) + padL(L(io, '已用', 'Used'), 6) + padL(L(io, '可用', 'Avail'), 6) + L(io, ' 已用% 挂载点\n', ' Use% Mounted on\n') +
      'tmpfs           ' + padL(f(796 * 1048576), 6) + padL(f(2.1 * 1048576), 6) + padL(f(794 * 1048576), 6) + '    1% /run\n' +
      '/dev/sda2       ' + padL(f(tot), 6) + padL(f(used), 6) + padL(f(tot - used - 5 * 1024 ** 3), 6) + '   ' + padL(Math.round(used / tot * 100) + '%', 3) + ' /\n' +
      'tmpfs           ' + padL(f(3.9 * 1024 ** 3), 6) + padL(f(0), 6) + padL(f(3.9 * 1024 ** 3), 6) + '    0% /dev/shm\n' +
      '/dev/sda1       ' + padL(f(1.1 * 1024 ** 3), 6) + padL(f(6.1 * 1048576), 6) + padL(f(1.1 * 1024 ** 3), 6) + '    1% /boot/efi\n');
  };
  P.basename = (a, io) => { if (!a[0]) return 1; let b = a[0].replace(/\/+$/, '').split('/').pop(); if (a[1] && b.endsWith(a[1])) b = b.slice(0, -a[1].length); io.out(b + '\n'); };
  P.dirname = (a, io) => { if (!a[0]) return 1; const p = a[0].replace(/\/+$/, ''); const i = p.lastIndexOf('/'); io.out((i < 0 ? '.' : i === 0 ? '/' : p.slice(0, i)) + '\n'); };
  P.realpath = (a, io, t) => { const p = a.filter(x => x[0] !== '-')[0] || '.'; if (!io.fs.exists(p, t.cwd)) { io.err('realpath: ' + p + ': ' + L(io, '没有那个文件或目录', 'No such file or directory') + '\n'); return 1; } io.out(io.fs.norm(p, t.cwd) + '\n'); };
  P.readlink = (a, io, t) => { if (a.indexOf('-f') >= 0) return P.realpath(a, io, t); return 1; };

  /* ---------- 输出 ---------- */
  function unescapeE(s) {
    return s.replace(/\\(n|t|\\|e|a|r|033|x1b|0?33|c)/g, (m, c) => ({ n: '\n', t: '\t', '\\': '\\', e: '\x1b', a: '', r: '', '033': '\x1b', x1b: '\x1b', '33': '\x1b', c: '\u0003' })[c] != null ? ({ n: '\n', t: '\t', '\\': '\\', e: '\x1b', a: '', r: '', '033': '\x1b', x1b: '\x1b', '33': '\x1b', c: '\u0003' })[c] : m);
  }
  P.echo = function (args, io) {
    let nl = true, e = isMac(io);
    while (args.length && /^-[neE]+$/.test(args[0])) { const f = args.shift(); if (f.indexOf('n') >= 0) nl = false; if (f.indexOf('e') >= 0) e = true; if (f.indexOf('E') >= 0) e = false; }
    let s = args.join(' ');
    if (e) { s = unescapeE(s); const c = s.indexOf('\u0003'); if (c >= 0) { s = s.slice(0, c); nl = false; } }
    io.out(s + (nl ? '\n' : ''));
  };
  P.printf = function (args, io) {
    let fmt = args.shift(); if (fmt == null) { io.err('printf: ' + L(io, '用法：printf [-v var] 格式 [参数]', 'usage: printf format [arguments ...]') + '\n'); return 1; }
    fmt = unescapeE(fmt);
    let out = '';
    do {
      out += fmt.replace(/%(-?)(\d*)(?:\.(\d+))?([sdifxXoc%])/g, (m, left, w, prec, c) => {
        if (c === '%') return '%';
        const a = args.length ? args.shift() : '';
        let v;
        if (c === 's') v = prec ? String(a).slice(0, +prec) : String(a);
        else if (c === 'd' || c === 'i') v = String(Math.trunc(parseFloat(a) || 0));
        else if (c === 'f') v = (parseFloat(a) || 0).toFixed(prec != null ? +prec : 6);
        else if (c === 'x') v = (parseInt(a, 10) || 0).toString(16); else if (c === 'X') v = (parseInt(a, 10) || 0).toString(16).toUpperCase();
        else if (c === 'o') v = (parseInt(a, 10) || 0).toString(8); else if (c === 'c') v = String(a)[0] || '';
        w = +w || 0;
        return left ? padR(v, w) : padL(v, w);
      });
    } while (args.length && /%[^%]/.test(fmt));
    io.out(out);
  };
  P.seq = function (args, io) {
    const n = args.filter(a => !/^-[sw]$/.test(a)).map(Number);
    let [a, step, b] = n.length === 1 ? [1, 1, n[0]] : n.length === 2 ? [n[0], 1, n[1]] : n;
    const out = []; let guard = 0;
    for (let x = a; step > 0 ? x <= b : x >= b; x += step) { out.push(fmtNum(x)); if (++guard > 100000) break; }
    io.out(out.join('\n') + (out.length ? '\n' : ''));
  };
  P.yes = async function (args, io) {
    const s = (args.join(' ') || 'y') + '\n';
    if (!io.isTTY) { io.out(s.repeat(2000)); return 0; }
    for (let i = 0; i < 400 && !io.aborted; i++) { io.out(s.repeat(40)); await io.sleep(30); }
  };
  P.true = () => 0; P.false = () => 1; P[':'] = () => 0;
  P.expr = function (args, io) {
    try { const v = calc(args.join(' ').replace(/\\\*/g, '*')); io.out(fmtNum(Math.trunc(v)) + '\n'); return v === 0 ? 1 : 0; }
    catch (e) { io.err('expr: ' + L(io, '语法错误', 'syntax error') + '\n'); return 2; }
  };
  P.bc = async function (args, io) {
    const run = line => { try { if (!line.trim()) return ''; if (/^quit$/.test(line.trim())) return null; const v = calc(line, { log10: false }); return (args.includes('-l') ? (+v.toFixed(20)).toString() : fmtNum(Math.trunc(v))) + '\n'; } catch (e) { return '(standard_in) 1: syntax error\n'; } };
    if (io.stdin != null) { io.stdin.split('\n').forEach(l => { const r = run(l); if (r) io.out(r); }); return 0; }
    io.out('bc 1.07.1\nCopyright 1991-1994, 1997, 1998, 2000, 2004, 2006, 2008, 2012-2017 Free Software Foundation, Inc.\nThis is free software with ABSOLUTELY NO WARRANTY.\nFor details type `warranty\'. \n');
    for (;;) { const l = await io.readLine(''); if (l == null) return 0; const r = run(l); if (r === null) return 0; io.out(r); }
  };
  P.factor = (args, io) => { args.forEach(a => { let n = Math.floor(+a), f = []; const o = n; for (let d = 2; d * d <= n; d++) while (n % d === 0) { f.push(d); n /= d; } if (n > 1) f.push(n); io.out(o + ': ' + f.join(' ') + '\n'); }); };

  /* ---------- 环境 ---------- */
  P.export = function (args, io, t) {
    if (!args.length || args[0] === '-p') { Object.keys(t.env).sort().forEach(k => io.out('declare -x ' + k + '="' + t.env[k] + '"\n')); return; }
    args.forEach(a => { const i = a.indexOf('='); if (i > 0) t.env[a.slice(0, i)] = a.slice(i + 1); });
  };
  P.unset = (args, io, t) => { args.forEach(a => delete t.env[a]); };
  P.env = async function (args, io, t) {
    if (args.length && !/=/.test(args[0])) return io.run(args.map(a => "'" + a + "'").join(' '));
    Object.keys(t.env).forEach(k => io.out(k + '=' + t.env[k] + '\n'));
  };
  P.printenv = (args, io, t) => { if (args[0]) { if (t.env[args[0]] == null) return 1; io.out(t.env[args[0]] + '\n'); return; } Object.keys(t.env).forEach(k => io.out(k + '=' + t.env[k] + '\n')); };
  P.set = (args, io, t) => { if (!args.length) Object.keys(t.env).sort().forEach(k => io.out(k + '=' + t.env[k] + '\n')); };
  P.alias = function (args, io, t) {
    if (!args.length) { Object.keys(t.aliases).sort().forEach(k => io.out((isMac(io) ? '' : 'alias ') + k + "='" + t.aliases[k] + "'\n")); return; }
    let code = 0;
    args.forEach(a => { const i = a.indexOf('='); if (i > 0) t.aliases[a.slice(0, i)] = a.slice(i + 1); else if (t.aliases[a]) io.out((isMac(io) ? '' : 'alias ') + a + "='" + t.aliases[a] + "'\n"); else { io.err((isMac(io) ? '' : 'bash: ') + 'alias: ' + a + L(io, '：未找到\n', ': not found\n')); code = 1; } });
    return code;
  };
  P.unalias = (args, io, t) => { args.forEach(a => { if (a === '-a') t.aliases = {}; else delete t.aliases[a]; }); };
  P.history = function (args, io, t) {
    if (args[0] === '-c') { t.history.length = 0; return; }
    const n = args[0] ? +args[0] : t.history.length;
    t.history.slice(-n).forEach((h, i, arr) => io.out(padL(String(t.history.length - arr.length + i + 1), 5) + '  ' + h + '\n'));
  };
  P.clear = (a, io, t) => { if (io.isTTY) t.clear(); else io.out('\x1b[H\x1b[2J'); };
  P.reset = P.clear;
  P.exit = (a, io, t) => { t._exitReq = true; if (t.root) { t.root = false; return 0; } setTimeout(() => { if (t.opts.onExit) t.opts.onExit(); else t.writeln(L(io, '\n[进程已完成]', '\n[Process completed]')); }, 0); return +a[0] || 0; };
  P.logout = P.exit;
  P.sleep = async (args, io) => { const n = parseFloat(args[0]); if (isNaN(n)) { io.err(L(io, 'sleep: 缺少操作数\n', 'usage: sleep seconds\n')); return 1; } await io.sleep(n * 1000); };
  P.which = function (args, io, t) {
    let code = 0;
    args.filter(a => a[0] !== '-').forEach(n => {
      if (t.aliases[n] && isMac(io)) { io.out(n + ': aliased to ' + t.aliases[n] + '\n'); return; }
      const builtin = ['cd', 'echo', 'export', 'alias', 'history', 'pwd', 'set', 'unset', 'exit', 'source', 'type', 'read', 'test'].indexOf(n) >= 0;
      if (builtin && isMac(io)) { io.out(n + ': shell built-in command\n'); return; }
      const has = (t.opts.commands && t.opts.commands[n]) || (P[n] && (!P[n].only || P[n].only === io.dialect)) || Term.apps[n];
      if (!has) { if (isMac(io)) io.out(n + ' not found\n'); code = 1; return; }
      const dir = isMac(io) ? (['brew', 'node', 'python3'].indexOf(n) >= 0 ? '/opt/homebrew/bin/' : '/usr/bin/') : (n === 'snap' ? '/usr/bin/' : ['apt', 'apt-get', 'dpkg', 'sudo', 'systemctl'].indexOf(n) >= 0 ? '/usr/bin/' : '/usr/bin/');
      io.out(dir + n + '\n');
    });
    return code;
  };
  P.whereis = (args, io) => { args.forEach(n => io.out(n + ': /usr/bin/' + n + ' /usr/share/man/man1/' + n + '.1.gz\n')); };
  P.type = function (args, io, t) {
    args.forEach(n => {
      if (t.aliases[n]) io.out(L(io, n + ' 是 "' + t.aliases[n] + '" 的别名\n', n + ' is an alias for ' + t.aliases[n] + '\n'));
      else if (['cd', 'echo', 'export', 'alias', 'history', 'pwd', 'type', 'exit', 'source'].indexOf(n) >= 0) io.out(L(io, n + ' 是 shell 内建\n', n + ' is a shell builtin\n'));
      else if (P[n] || (t.opts.commands && t.opts.commands[n]) || Term.apps[n]) io.out(L(io, n + ' 是 /usr/bin/' + n + '\n', n + ' is /usr/bin/' + n + '\n'));
      else io.err(L(io, 'bash: type: ' + n + '：未找到\n', n + ' not found\n'));
    });
  };
  P.command = (args, io, t) => { if (args[0] === '-v') return P.which(args.slice(1), io, t); return io.run(args.join(' ')); };
  P.read = async function (args, io, t) {
    const o = parseOpts(args, 'rs', { p: true });
    if (o.vals.p) io.out(o.vals.p);
    const line = await io.readLine(o.vals.p ? '' : '', { hidden: o.flags.has('s') });
    if (line == null) return 1;
    const names = o.rest.length ? o.rest : ['REPLY'];
    const words = line.trim().split(/\s+/);
    names.forEach((n, i) => { t.env[n] = i === names.length - 1 ? words.slice(i).join(' ') : (words[i] || ''); });
  };
  P.test = function (args) {
    if (args[args.length - 1] === ']') args = args.slice(0, -1);
    const ev = a => {
      if (!a.length) return false;
      if (a[0] === '!') return !ev(a.slice(1));
      if (a.length === 1) return a[0] !== '';
      if (a.length === 2) {
        const [op, v] = a; const fs = ev.fs, cwd = ev.cwd;
        if (op === '-z') return v === ''; if (op === '-n') return v !== '';
        if (op === '-e') return fs.exists(v, cwd); if (op === '-f') return fs.isFile(v, cwd); if (op === '-d') return fs.isDir(v, cwd);
        if (op === '-s') { const s = fs.stat(v, cwd); return !!s && s.size > 0; }
        if (op === '-r' || op === '-w' || op === '-x') return fs.exists(v, cwd);
        return false;
      }
      const [x, op, y] = a;
      if (op === '=' || op === '==') return x === y; if (op === '!=') return x !== y;
      const nx = parseFloat(x), ny = parseFloat(y);
      return { '-eq': nx === ny, '-ne': nx !== ny, '-lt': nx < ny, '-le': nx <= ny, '-gt': nx > ny, '-ge': nx >= ny }[op] || false;
    };
    return function (io, t) { ev.fs = io.fs; ev.cwd = t.cwd; return ev(args) ? 0 : 1; };
  };
  { const tst = P.test; P.test = (args, io, t) => tst(args)(io, t); P['['] = P.test; }
  P.source = async function (args, io, t) {
    const p = args[0];
    if (!p) { io.err(L(io, 'bash: source: 需要文件名参数\n', 'source: not enough arguments\n')); return 2; }
    let text; try { text = io.fs.read(p, t.cwd); } catch (e) { io.err((isMac(io) ? 'source: no such file or directory: ' + p : 'bash: ' + p + ': 没有那个文件或目录') + '\n'); return 1; }
    let code = 0;
    for (const line of text.split('\n')) { if (!line.trim() || /^\s*#/.test(line)) continue; code = await io.run(line); if (io.aborted) break; }
    return code;
  };
  P['.'] = P.source;
  P._script = async function (args, io, t) { return P.source([io.argv[0]].concat(args), io, t); };
  P.bash = async function (args, io, t) {
    if (args[0] === '--version') { io.out('GNU bash，版本 5.2.21(1)-release (x86_64-pc-linux-gnu)\nCopyright (C) 2022 Free Software Foundation, Inc.\n许可证 GPLv3+：GNU GPL 许可证第三版或者更新版本 <http://gnu.org/licenses/gpl.html>\n\n本软件是自由软件，您可以自由地更改和重新发布。\n在法律许可的情况下特此明示，本软件不提供任何担保。\n'); return 0; }
    if (args[0] === '-c') return io.run(args.slice(1).join(' '));
    if (args[0]) return P.source(args, io, t);
    return 0;
  };
  P.sh = P.bash;
  P.zsh = async function (args, io, t) { if (args[0] === '--version') { io.out('zsh 5.9 (arm64-apple-darwin24.0)\n'); return 0; } return P.bash(args, io, t); };

  /* ---------- 用户 / 权限 ---------- */
  P.whoami = (a, io, t) => { io.out((t.root || t._sudo ? 'root' : t.user) + '\n'); };
  P.id = (a, io, t) => {
    const u = t.root || t._sudo ? 'root' : t.user;
    if (isMac(io)) io.out(u === 'root' ? 'uid=0(root) gid=0(wheel) groups=0(wheel),1(daemon),2(kmem),3(sys),4(tty),5(operator),8(procview),9(procmod),12(everyone),20(staff),29(certusers),61(localaccounts),80(admin)\n' : 'uid=501(' + u + ') gid=20(staff) groups=20(staff),12(everyone),61(localaccounts),79(_appserverusr),80(admin),81(_appserveradm),98(_lpadmin),701(com.apple.sharepoint.group.1),33(_appstore),100(_lpoperator),204(_developer),250(_analyticsusers),395(com.apple.access_ftp),398(com.apple.access_screensharing),399(com.apple.access_ssh)\n');
    else io.out(u === 'root' ? 'uid=0(root) gid=0(root) 组=0(root)\n' : '用户id=1000(' + u + ') 组id=1000(' + u + ') 组=1000(' + u + '),4(adm),24(cdrom),27(sudo),30(dip),46(plugdev),100(users),114(lpadmin)\n');
  };
  P.groups = (a, io, t) => { io.out(isMac(io) ? 'staff everyone localaccounts _appserverusr admin _appserveradm _lpadmin _appstore _lpoperator _developer _analyticsusers\n' : t.user + ' adm cdrom sudo dip plugdev users lpadmin\n'); };
  P.who = (a, io, t) => { io.out(padR(t.user, 9) + (isMac(io) ? 'console  ' : 'tty2         ') + OSSim.u.fmtDate(new Date(t.startedAt - 3600e3), isMac(io) ? 'MMM D HH:mm' : 'YYYY-MM-DD HH:mm') + (isMac(io) ? '' : ' (tty2)') + '\n'); };
  P.w = P.who;
  P.sudo = async function (args, io, t) {
    if (!args.length) { io.err(L(io, '用法：sudo -h | -K | -k | -V\n用法：sudo -v [-ABkNnS] [-g 组] [-h 主机] [-p 提示] [-u 用户]\n', 'usage: sudo -h | -K | -k | -V\n')); return 1; }
    if (args[0] === '-k' || args[0] === '-K') { t._sudoUntil = 0; return 0; }
    if (args[0] === '-v' && args.length === 1) args = ['true'];
    if (!t.root && !(t._sudoUntil > Date.now())) {
      for (let tries = 0; tries < 3; tries++) {
        const pw = await io.readLine(isMac(io) ? 'Password:' : '[sudo] ' + t.user + ' 的密码： ', { hidden: true });
        if (pw == null) return 130;
        if (pw.length) { t._sudoUntil = Date.now() + 15 * 60e3; break; }
        io.err(L(io, '对不起，请重试。\n', 'Sorry, try again.\n'));
        if (tries === 2) { io.err(L(io, 'sudo: 3 次错误密码尝试\n', 'sudo: 3 incorrect password attempts\n')); return 1; }
      }
    }
    if (args[0] === '-i' || args[0] === '-s' || args[0] === 'su' || (args[0] === 'su' && args[1] === '-') || args[0] === 'bash' || args[0] === 'zsh') {
      t.root = true; io.setCwd(args[0] === '-s' ? t.cwd : (io.fs.isDir('/root') ? '/root' : io.fs.isDir('/var/root') ? '/var/root' : t.cwd)); return 0;
    }
    while (args[0] && args[0][0] === '-') { if (args[0] === '-u') args.shift(); args.shift(); }
    const prev = t._sudo; t._sudo = true;
    try { return await io.run(args.map(a => /[\s'"|;&<>$]/.test(a) ? "'" + a.replace(/'/g, "'\\''") + "'" : a).join(' ')); }
    finally { t._sudo = prev; }
  };
  P.su = async function (args, io, t) {
    const pw = await io.readLine(isMac(io) ? 'Password:' : '密码： ', { hidden: true });
    if (pw == null) return 130;
    await io.sleep(1200).catch(() => {});
    io.err(isMac(io) ? 'su: Sorry\n' : 'su: 认证失败\n');
    return 1;
  };
  P.passwd = async function (args, io, t) {
    io.out(isMac(io) ? 'Changing password for ' + t.user + '.\n' : '为 ' + t.user + ' 更改 STRESS 密码。\n'.replace('STRESS ', ''));
    const a = await io.readLine(isMac(io) ? 'Old Password:' : '当前的密码： ', { hidden: true }); if (a == null) return 130;
    const b = await io.readLine(isMac(io) ? 'New Password:' : '新的密码： ', { hidden: true }); if (b == null) return 130;
    const c = await io.readLine(isMac(io) ? 'Retype New Password:' : '重新输入新的密码： ', { hidden: true }); if (c == null) return 130;
    if (b !== c) { io.err(isMac(io) ? 'Mismatch; try again, EOF to quit.\n' : '抱歉，密码不匹配。\npasswd：认证令牌操作错误\npasswd：密码未更改\n'); return 10; }
    io.out(isMac(io) ? '' : 'passwd：已成功更新密码\n');
  };

  /* ---------- 系统信息 ---------- */
  P.hostname = (a, io, t) => { io.out((isMac(io) ? t.host.replace(/\.local$/, '') + '.local' : t.host) + '\n'); };
  P.uname = function (args, io, t) {
    const k = kernelParts(io);
    const mac = isMac(io);
    const f = parseOpts(args, 'asnrvmpoi', {}).flags;
    const arch = io.sys.arch || (mac ? 'arm64' : 'x86_64');
    const ver = mac ? 'Darwin Kernel Version ' + k.release + ': Thu Oct 10 21:05:14 PDT 2024; root:xnu-11215.41.3~2/RELEASE_ARM64_T8122' : '#49-Ubuntu SMP PREEMPT_DYNAMIC Mon Nov  4 02:06:24 UTC 2024';
    if (f.has('a')) { io.out(mac ? [k.name, t.host + '.local', k.release, ver, arch].join(' ') + '\n' : [k.name, t.host, k.release, ver, arch, arch, arch, 'GNU/Linux'].join(' ') + '\n'); return; }
    const parts = [];
    if (f.has('s') || !f.size) parts.push(k.name);
    if (f.has('n')) parts.push(t.host + (mac ? '.local' : ''));
    if (f.has('r')) parts.push(k.release);
    if (f.has('v')) parts.push(ver);
    if (f.has('m')) parts.push(arch);
    if (f.has('p')) parts.push(mac ? 'arm' : arch);
    if (f.has('o') && !mac) parts.push('GNU/Linux');
    io.out(parts.join(' ') + '\n');
  };
  P.arch = (a, io) => { io.out((io.sys.arch || (isMac(io) ? 'arm64' : 'x86_64')) + '\n'); };
  P.nproc = (a, io) => { io.out((io.sys.cores || (isMac(io) ? 8 : 4)) + '\n'); }; P.nproc.only = 'bash';
  P.uptime = function (args, io, t) {
    const up = Math.floor(io.sys.uptime());
    const d = Math.floor(up / 86400), h = Math.floor(up % 86400 / 3600), m = Math.floor(up % 3600 / 60);
    const upS = (d ? d + ' day' + (d > 1 ? 's' : '') + ', ' : '') + (h ? padL(String(h), 2) + ':' + OSSim.u.pad(m) : m + ' min');
    const la = [0.52, 0.58, 0.61].map(x => (x + Math.random() * 0.2).toFixed(2));
    if (args[0] === '-p') { io.out('up ' + (h ? h + ' hours, ' : '') + m + ' minutes\n'); return; }
    io.out(' ' + OSSim.u.fmtDate(new Date(), 'HH:mm:ss') + ' up ' + upS + ',  1 user,  load average' + (isMac(io) ? 's' : '') + ': ' + la.join(isMac(io) ? ' ' : ', ') + '\n');
  };
  P.date = function (args, io) {
    const d = new Date();
    const fmt = args.find(a => a[0] === '+');
    if (fmt) {
      const wd = io.lang === 'zh' ? OSSim.u.WD_L : ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
      const mon = io.lang === 'zh' ? Array.from({ length: 12 }, (_, i) => (i + 1) + '月') : ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
      const p = OSSim.u.pad;
      const start = new Date(d.getFullYear(), 0, 0);
      const map = {
        Y: d.getFullYear(), y: String(d.getFullYear()).slice(2), m: p(d.getMonth() + 1), d: p(d.getDate()), e: padL(String(d.getDate()), 2), H: p(d.getHours()), I: p(d.getHours() % 12 || 12),
        M: p(d.getMinutes()), S: p(d.getSeconds()), A: wd[d.getDay()], a: io.lang === 'zh' ? OSSim.u.WD_S[d.getDay()].replace('周', '') : wd[d.getDay()].slice(0, 3),
        B: mon[d.getMonth()], b: io.lang === 'zh' ? mon[d.getMonth()] : mon[d.getMonth()].slice(0, 3), j: String(Math.floor((d - start) / 864e5)).padStart(3, '0'),
        s: Math.floor(d / 1000), p: d.getHours() < 12 ? (io.lang === 'zh' ? '上午' : 'AM') : (io.lang === 'zh' ? '下午' : 'PM'), Z: 'CST', z: '+0800', n: '\n', t: '\t', '%': '%',
        F: d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()), T: p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds()),
        D: p(d.getMonth() + 1) + '/' + p(d.getDate()) + '/' + String(d.getFullYear()).slice(2), u: d.getDay() || 7, w: d.getDay()
      };
      io.out(fmt.slice(1).replace(/%([a-zA-Z%])/g, (m, c) => map[c] != null ? String(map[c]) : m) + '\n');
      return;
    }
    if (io.lang === 'zh') io.out(OSSim.u.fmtDate(d, 'YYYY年 MM月 DD日 dddd HH:mm:ss') + ' CST\n');
    else io.out(OSSim.u.fmtDate(d, 'EEE MMM ') + padL(String(d.getDate()), 2) + OSSim.u.fmtDate(d, ' HH:mm:ss') + ' CST ' + d.getFullYear() + '\n');
  };
  P.cal = function (args, io) {
    const now = new Date();
    const y = args[1] ? +args[1] : (args[0] && args[0].length === 4 ? +args[0] : now.getFullYear());
    const m = args[1] ? +args[0] - 1 : now.getMonth();
    const zh = io.lang === 'zh';
    const title = zh ? (m + 1) + '月 ' + y : ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][m] + ' ' + y;
    const head = zh ? '日 一 二 三 四 五 六' : 'Su Mo Tu We Th Fr Sa';
    let s = ' '.repeat(Math.max(0, Math.floor((20 - strW(title)) / 2))) + title + '\n' + head + '\n';
    const first = new Date(y, m, 1).getDay(), days = new Date(y, m + 1, 0).getDate();
    let line = '   '.repeat(first);
    for (let d = 1; d <= days; d++) {
      const today = y === now.getFullYear() && m === now.getMonth() && d === now.getDate() && io.isTTY;
      const txt = padL(String(d), 2);
      line += (today ? '\x1b[7m' + txt + '\x1b[0m' : txt) + ((first + d) % 7 === 0 ? '' : ' ');
      if ((first + d) % 7 === 0) { s += line.replace(/\s+$/, '') + '\n'; line = ''; }
    }
    if (line) s += line.replace(/\s+$/, '') + '\n';
    io.out(s + '\n');
  };
  P.ncal = P.cal;
  P.free = function (args, io) {
    const h = args.some(a => /h/.test(a));
    const tot = io.sys.memory || 8 * 1024 ** 3;
    const used = tot * 0.31, free = tot * 0.38, shared = tot * 0.04, cache = tot - used - free, avail = tot * 0.62;
    const f = n => h ? human(n).replace(/([KMGT])$/, '$1i') : String(Math.round(n / 1024));
    const zh = io.lang === 'zh';
    io.out(padL(zh ? '总计' : 'total', 19) + padL(zh ? '已用' : 'used', 12) + padL(zh ? '空闲' : 'free', 12) + padL(zh ? '共享' : 'shared', 12) + padL(zh ? '缓冲/缓存' : 'buff/cache', 12) + padL(zh ? '可用' : 'available', 12) + '\n' +
      padR(zh ? '内存：' : 'Mem:', 9) + padL(f(tot), 10) + padL(f(used), 12) + padL(f(free), 12) + padL(f(shared), 12) + padL(f(cache), 12) + padL(f(avail), 12) + '\n' +
      padR(zh ? '交换：' : 'Swap:', 9) + padL(f(2 * 1024 ** 3), 10) + padL(f(0), 12) + padL(f(2 * 1024 ** 3), 12) + '\n');
  };
  P.free.only = 'bash';
  P.lscpu = function (args, io) {
    const cpu = io.sys.cpu || 'Intel(R) Core(TM) i7-8550U CPU @ 1.80GHz';
    io.out('架构：                   x86_64\n  CPU 运行模式：         32-bit, 64-bit\n  Address sizes:         39 bits physical, 48 bits virtual\n  字节序：               Little Endian\nCPU:                     ' + (io.sys.cores || 4) + '\n  在线 CPU 列表：        0-' + ((io.sys.cores || 4) - 1) + '\n厂商 ID：                GenuineIntel\n  型号名称：             ' + cpu + '\n    CPU 系列：           6\n    每个核的线程数：     1\n    每个座的核数：       ' + (io.sys.cores || 4) + '\n    座：                 1\n    CPU 最大 MHz：       4000.0000\n    CPU 最小 MHz：       400.0000\n虚拟化特性：\n  虚拟化：               VT-x\n');
  };
  P.lscpu.only = 'bash';
  P.ps = function (args, io, t) {
    const list = procList(io, t);
    const mac = isMac(io);
    const full = args.some(a => /a|e|x|-ef|aux/.test(a));
    if (!full) {
      if (mac) io.out('  PID TTY           TIME CMD\n 4242 ttys000    0:00.04 -zsh\n');
      else io.out('    PID TTY          TIME CMD\n   4242 pts/0    00:00:00 bash\n' + padL(String(4300 + Math.floor(Math.random() * 90)), 7) + ' pts/0    00:00:00 ps\n');
      return;
    }
    if (args.some(a => a === '-ef')) {
      io.out('UID          PID    PPID  C STIME TTY          TIME CMD\n');
      list.forEach(p => io.out(padR(p.user.slice(0, 8), 8) + padL(String(p.pid), 8) + padL(String(p.pid < 3 ? 0 : 1), 8) + '  0 ' + OSSim.u.fmtDate(new Date(t.startedAt), 'HH:mm') + ' ' + padR(p.tty || '?', 8) + ' 00:00:0' + Math.floor(p.cpu) + ' ' + (p.cmd || p.name) + '\n'));
      return;
    }
    io.out((mac ? 'USER               PID  %CPU %MEM      VSZ    RSS   TT  STAT STARTED      TIME COMMAND\n' : 'USER         PID %CPU %MEM    VSZ   RSS TTY      STAT START   TIME COMMAND\n'));
    list.forEach(p => {
      const mem = p.mem || 0.1, rss = Math.round(mem / 100 * (io.sys.memory || 8 * 1024 ** 3) / 1024);
      if (mac) io.out(padR(p.user, 16) + padL(String(p.pid), 6) + padL(p.cpu.toFixed(1), 6) + padL(mem.toFixed(1), 5) + padL(String(rss * 4 + 400000), 9) + padL(String(rss), 7) + '   ' + padR(p.tty ? 's000' : '??', 4) + (p.cpu > 1 ? 'R' : 'S') + '    ' + OSSim.u.fmtDate(new Date(t.startedAt), 'h:mmA').replace('上午', 'AM').replace('下午', 'PM') + '   0:0' + Math.floor(p.cpu) + '.' + OSSim.u.pad(Math.floor(Math.random() * 99)) + ' ' + (p.cmd || '/System/Applications/' + p.name) + '\n');
      else io.out(padR(p.user.slice(0, 8), 8) + padL(String(p.pid), 7) + padL(p.cpu.toFixed(1), 5) + padL(mem.toFixed(1), 5) + padL(String(rss * 3 + 20000), 7) + padL(String(rss), 6) + ' ' + padR(p.tty || '?', 8) + ' ' + padR(p.cpu > 1 ? 'Rl' : 'Ssl', 4) + ' ' + OSSim.u.fmtDate(new Date(t.startedAt), 'HH:mm') + '   0:0' + Math.floor(p.cpu) + ' ' + (p.cmd || p.name) + '\n');
    });
  };
  P.kill = function (args, io, t) {
    const pids = args.filter(a => /^\d+$/.test(a));
    if (args[0] === '-l') { io.out(' 1) SIGHUP\t 2) SIGINT\t 3) SIGQUIT\t 4) SIGILL\t 5) SIGTRAP\n 6) SIGABRT\t 7) SIGBUS\t 8) SIGFPE\t 9) SIGKILL\t10) SIGUSR1\n11) SIGSEGV\t12) SIGUSR2\t13) SIGPIPE\t14) SIGALRM\t15) SIGTERM\n'); return; }
    if (!pids.length) { io.err(L(io, 'kill: 用法：kill [-s 信号声明 | -n 信号编号 | -信号声明] 进程号 | 任务声明 ... 或 kill -l [信号声明]\n', 'kill: not enough arguments\n')); return 2; }
    let code = 0;
    pids.forEach(pid => {
      const p = procList(io, t).find(x => String(x.pid) === pid);
      if (!p) { io.err(isMac(io) ? 'kill: kill ' + pid + ' failed: no such process\n' : 'bash: kill: (' + pid + ') - 没有那个进程\n'); code = 1; return; }
      if (p.user !== t.user && !t.root && !t._sudo) { io.err(isMac(io) ? 'kill: kill ' + pid + ' failed: operation not permitted\n' : 'bash: kill: (' + pid + ') - 不允许的操作\n'); code = 1; return; }
      if (p.pid === 4242) { setTimeout(() => P.exit([], io, t), 0); return; }
      if (!(io.sys.kill && io.sys.kill(p.pid, p))) { io.err((isMac(io) ? 'kill: kill ' + pid + ' failed: operation not permitted' : 'bash: kill: (' + pid + ') - 不允许的操作') + '\n'); code = 1; }
    });
    return code;
  };
  P.killall = function (args, io, t) {
    const names = args.filter(a => a[0] !== '-');
    let code = 0;
    names.forEach(n => {
      const p = procList(io, t).find(x => x.name.toLowerCase() === n.toLowerCase());
      if (!p || !(io.sys.kill && io.sys.kill(p.pid, p))) { io.err(isMac(io) ? 'No matching processes belonging to you were found\n' : n + ': 未找到进程\n'); code = 1; }
    });
    return code;
  };
  P.pkill = P.killall;
  P.pgrep = (args, io, t) => { const n = args.filter(a => a[0] !== '-')[0] || ''; const m = procList(io, t).filter(p => p.name.toLowerCase().indexOf(n.toLowerCase()) >= 0); m.forEach(p => io.out(p.pid + (args.includes('-l') ? ' ' + p.name : '') + '\n')); return m.length ? 0 : 1; };
  P.lsb_release = function (args, io) {
    const os = io.sys.os || 'Ubuntu 24.04.1 LTS';
    const ver = (/(\d+\.\d+(?:\.\d+)?)/.exec(os) || [, '24.04'])[1];
    const f = args.join(' ');
    const all = /-a/.test(f);
    if (all) io.err('No LSB modules are available.\n');
    if (all || /-i/.test(f)) io.out('Distributor ID:\tUbuntu\n');
    if (all || /-d/.test(f)) io.out('Description:\t' + os + '\n');
    if (all || /-r/.test(f)) io.out('Release:\t' + ver.split('.').slice(0, 2).join('.') + '\n');
    if (all || /-c/.test(f)) io.out('Codename:\tnoble\n');
  };
  P.lsb_release.only = 'bash';
  P.ip = function (args, io) {
    if (!/^a|addr|address/.test(args[0] || '')) { if (args[0] === 'route' || args[0] === 'r') { io.out('default via 192.168.1.1 dev wlp2s0 proto dhcp src 192.168.1.23 metric 600\n192.168.1.0/24 dev wlp2s0 proto kernel scope link src 192.168.1.23 metric 600\n'); return; } io.err('Usage: ip [ OPTIONS ] OBJECT { COMMAND | help }\n'); return 1; }
    io.out('1: lo: <LOOPBACK,UP,LOWER_UP> mtu 65536 qdisc noqueue state UNKNOWN group default qlen 1000\n    link/loopback 00:00:00:00:00:00 brd 00:00:00:00:00:00\n    inet 127.0.0.1/8 scope host lo\n       valid_lft forever preferred_lft forever\n    inet6 ::1/128 scope host noprefixroute \n       valid_lft forever preferred_lft forever\n2: wlp2s0: <BROADCAST,MULTICAST,UP,LOWER_UP> mtu 1500 qdisc noqueue state UP group default qlen 1000\n    link/ether 3c:58:c2:4e:91:7a brd ff:ff:ff:ff:ff:ff\n    inet 192.168.1.23/24 brd 192.168.1.255 scope global dynamic noprefixroute wlp2s0\n       valid_lft 85972sec preferred_lft 85972sec\n    inet6 fe80::3e58:c2ff:fe4e:917a/64 scope link noprefixroute \n       valid_lft forever preferred_lft forever\n');
  };
  P.ip.only = 'bash';
  P.ifconfig = function (args, io) {
    io.out('lo0: flags=8049<UP,LOOPBACK,RUNNING,MULTICAST> mtu 16384\n\toptions=1203<RXCSUM,TXCSUM,TXSTATUS,SW_TIMESTAMP>\n\tinet 127.0.0.1 netmask 0xff000000\n\tinet6 ::1 prefixlen 128 \n\tnd6 options=201<PERFORMNUD,DAD>\nen0: flags=8863<UP,BROADCAST,SMART,RUNNING,SIMPLEX,MULTICAST> mtu 1500\n\toptions=6460<TSO4,TSO6,CHANNEL_IO,PARTIAL_CSUM,ZEROINVERT_CSUM>\n\tether a4:83:e7:1c:52:9e\n\tinet6 fe80::1c2b:9e4f:7d61:3a10%en0 prefixlen 64 secured scopeid 0xb \n\tinet 192.168.1.36 netmask 0xffffff00 broadcast 192.168.1.255\n\tnd6 options=201<PERFORMNUD,DAD>\n\tmedia: autoselect\n\tstatus: active\n');
  };
  P.ifconfig.only = 'zsh';
  P.ping = async function (args, io, t) {
    const o = parseOpts(args, 'q', { c: true, i: true, W: true, s: true });
    const host = o.rest[0];
    if (!host) { io.err(isMac(io) ? 'usage: ping [-AaDdfnoQqRrv] [-c count] [-G sweepmaxsize]\n            [-g sweepminsize] [-h sweepincrsize] [-i wait]\n            [-l preload] [-M mask | time] [-m ttl] [-p pattern]\n            [-S src_addr] [-s packetsize] [-t timeout][-W waittime]\n            [-z tos] host\n' : 'ping: usage error: 需要目标地址\n'); return isMac(io) ? 64 : 2; }
    const ip = fakeIP(host);
    const local = ip === '127.0.0.1';
    const n = o.vals.c ? +o.vals.c : Infinity;
    const mac = isMac(io), zh = io.lang === 'zh';
    io.out(mac ? 'PING ' + host + ' (' + ip + '): 56 data bytes\n' : 'PING ' + host + ' (' + ip + ') 56(84) ' + (zh ? '字节的数据。' : 'bytes of data.') + '\n');
    const times = [];
    let sent = 0;
    const base = local ? 0.04 : 18 + (ip.charCodeAt(4) % 30);
    const start = Date.now();
    try {
      while (sent < n) {
        const tm = local ? base + Math.random() * 0.05 : base + Math.random() * 8;
        if (sent > 0) await io.sleep(1000 * (o.vals.i ? +o.vals.i : 1));
        times.push(tm);
        const seq = mac ? sent : sent + 1;
        if (!o.flags.has('q')) io.out(mac ? '64 bytes from ' + ip + ': icmp_seq=' + seq + ' ttl=' + (local ? 64 : 52) + ' time=' + tm.toFixed(3) + ' ms\n'
          : (zh ? '64 字节，来自 ' : '64 bytes from ') + (local ? 'localhost (127.0.0.1)' : ip) + ': icmp_seq=' + seq + ' ttl=' + (local ? 64 : 52) + (zh ? ' 时间=' : ' time=') + (tm < 1 ? tm.toFixed(3) : tm.toFixed(1)) + (zh ? ' 毫秒' : ' ms') + '\n');
        sent++;
      }
    } catch (e) { if (!e.__abort) throw e; io.out('^C'); io.handled(); }
    const mn = Math.min(...times), mx = Math.max(...times), av = times.reduce((a, b) => a + b, 0) / (times.length || 1);
    const md = Math.sqrt(times.reduce((a, b) => a + (b - av) ** 2, 0) / (times.length || 1));
    if (mac) io.out('\n--- ' + host + ' ping statistics ---\n' + times.length + ' packets transmitted, ' + times.length + ' packets received, 0.0% packet loss\nround-trip min/avg/max/stddev = ' + [mn, av, mx, md].map(x => x.toFixed(3)).join('/') + ' ms\n');
    else io.out('\n--- ' + host + (zh ? ' ping 统计 ---\n已发送 ' + times.length + ' 个包， 已接收 ' + times.length + ' 个包, 0% packet loss, time ' : ' ping statistics ---\n' + times.length + ' packets transmitted, ' + times.length + ' received, 0% packet loss, time ') + (Date.now() - start) + 'ms\nrtt min/avg/max/mdev = ' + [mn, av, mx, md].map(x => x.toFixed(3)).join('/') + ' ms\n');
    return 0;
  };
  P.curl = async function (args, io) {
    const o = parseOpts(args, 'sSLIfkviO', { o: true, X: true, H: true, d: true, A: true });
    const url = o.rest[0];
    if (!url) { io.err('curl: try \'curl --help\' or \'curl --manual\' for more information\n'); return 2; }
    const host = url.replace(/^\w+:\/\//, '').split(/[/:?]/)[0];
    await io.sleep(300 + Math.random() * 500);
    if (/^(localhost|127\.0\.0\.1)$/.test(host)) { io.err('curl: (7) Failed to connect to ' + host + ' port 80 after 0 ms: Couldn\'t connect to server\n'); return 7; }
    if (/^(example\.com|www\.example\.com)$/.test(host)) {
      const html = '<!doctype html>\n<html>\n<head>\n    <title>Example Domain</title>\n</head>\n<body>\n<div>\n    <h1>Example Domain</h1>\n    <p>This domain is for use in illustrative examples in documents.</p>\n</div>\n</body>\n</html>\n';
      if (o.flags.has('I')) { io.out('HTTP/2 200 \ncontent-type: text/html\ncontent-length: ' + html.length + '\n\n'); return 0; }
      if (o.vals.o) { io.fs.write(o.vals.o, html, { cwd: io.cwd }); return 0; }
      io.out(html); return 0;
    }
    io.err('curl: (6) Could not resolve host: ' + host + '\n');
    return 6;
  };
  P.wget = async function (args, io) {
    const url = args.filter(a => a[0] !== '-')[0];
    if (!url) { io.err(L(io, 'wget: 未指定 URL\n用法： wget [选项]... [URL]...\n', 'wget: missing URL\n')); return 1; }
    const host = url.replace(/^\w+:\/\//, '').split(/[/:?]/)[0];
    io.out('--' + OSSim.u.fmtDate(new Date(), 'YYYY-MM-DD HH:mm:ss') + '--  ' + url + '\n' + L(io, '正在解析主机 ', 'Resolving ') + host + ' (' + host + ')... ');
    await io.sleep(900);
    io.out(L(io, '失败：未知的名称或服务。\nwget: 无法解析主机地址 “' + host + '”\n', 'failed: Name or service not known.\nwget: unable to resolve host address \'' + host + '\'\n'));
    return 4;
  };
  P.wget.only = 'bash';
  P.ssh = async function (args, io) {
    const target = args.filter(a => a[0] !== '-').pop();
    if (!target) { io.err('usage: ssh [-46AaCfGgKkMNnqsTtVvXxYy] [-B bind_interface] [-b bind_address]\n           destination [command [argument ...]]\n'); return 255; }
    await io.sleep(4000);
    io.err('ssh: connect to host ' + target.split('@').pop() + ' port 22: Connection timed out\n');
    return 255;
  };
  P.git = function (args, io, t) {
    const sub = args[0];
    if (!sub || sub === '--help') { io.out('usage: git [-v | --version] [-h | --help] [-C <path>] [-c <name>=<value>]\n           <command> [<args>]\n'); return 1; }
    if (sub === '--version' || sub === 'version') { io.out(isMac(io) ? 'git version 2.39.5 (Apple Git-154)\n' : 'git version 2.43.0\n'); return 0; }
    if (sub === 'init') { io.fs.mkdir(io.fs.norm('.git', t.cwd), { parents: true }); io.out(L(io, '已初始化空的 Git 仓库于 ', 'Initialized empty Git repository in ') + io.fs.norm('.git', t.cwd) + '/\n'); return 0; }
    let p = t.cwd, repo = false;
    for (let i = 0; i < 30; i++) { if (io.fs.isDir(io.fs.norm('.git', p))) { repo = true; break; } const up = io.fs.dirname(p); if (up === p) break; p = up; }
    if (!repo) { io.err(L(io, 'fatal: 不是 git 仓库（或者任何父目录）：.git\n', 'fatal: not a git repository (or any of the parent directories): .git\n')); return 128; }
    if (sub === 'status') { io.out(L(io, '位于分支 master\n\n尚无提交\n\n无文件要提交（创建/拷贝文件并使用 "git add" 建立跟踪）\n', 'On branch main\n\nNo commits yet\n\nnothing to commit (create/copy files and use "git add" to track)\n')); return 0; }
    if (sub === 'log') { io.err(L(io, 'fatal: 您的当前分支 \'master\' 尚无任何提交\n', 'fatal: your current branch \'main\' does not have any commits yet\n')); return 128; }
    io.out(''); return 0;
  };

  /* ---------- 手册 / 帮助 ---------- */
  const MAN = {
    ls: ['列出目录内容', 'list directory contents'], cd: ['切换工作目录', 'change the working directory'], pwd: ['显示当前工作目录', 'return working directory name'],
    cat: ['连接文件并在标准输出上显示', 'concatenate and print files'], cp: ['复制文件和目录', 'copy files'], mv: ['移动（重命名）文件', 'move files'],
    rm: ['删除文件或目录', 'remove directory entries'], mkdir: ['创建目录', 'make directories'], grep: ['按模式打印匹配行', 'file pattern searcher'],
    find: ['在目录层次中搜索文件', 'walk a file hierarchy'], echo: ['显示一行文本', 'write arguments to the standard output'], touch: ['更改文件时间戳/创建空文件', 'change file access and modification times'],
    head: ['输出文件开头部分', 'display first lines of a file'], tail: ['输出文件末尾部分', 'display the last part of a file'], wc: ['统计行数、单词数、字节数', 'word, line, character, and byte count'],
    sort: ['对文本行排序', 'sort or merge records (lines) of text and binary files'], uniq: ['报告或忽略重复的行', 'report or filter out repeated lines in a file'],
    ps: ['报告当前进程快照', 'process status'], top: ['显示进程动态', 'display and update sorted information about processes'], kill: ['终止进程', 'terminate or signal a process'],
    sudo: ['以其他用户身份执行命令', 'execute a command as another user'], nano: ['小巧友好的文本编辑器', 'Nano\'s ANOther editor, inspired by Pico'], vim: ['Vi IMproved，程序员的文本编辑器', 'Vi IMproved, a programmer\'s text editor'],
    tree: ['以树状格式列出目录内容', 'list contents of directories in a tree-like format'], date: ['显示或设置系统日期和时间', 'display or set date and time'], cal: ['显示日历', 'displays a calendar'],
    ping: ['向网络主机发送 ICMP ECHO_REQUEST', 'send ICMP ECHO_REQUEST packets to network hosts'], neofetch: ['显示系统信息的命令行工具', 'A fast, highly customizable system info script'],
    man: ['系统参考手册的接口', 'display manual pages'], history: ['显示命令历史', 'GNU History Library'], uname: ['输出系统信息', 'display information about the system'],
    df: ['报告文件系统磁盘空间使用情况', 'display free disk space'], du: ['估算文件空间使用量', 'display disk usage statistics'], free: ['显示系统中空闲和已用内存的数量', 'Display amount of free and used memory in the system'],
    chmod: ['更改文件模式位', 'change file modes or Access Control Lists'], sed: ['用于过滤和转换文本的流编辑器', 'stream editor'], awk: ['模式扫描和处理语言', 'pattern-directed scanning and processing language'],
    whoami: ['打印当前有效的用户名', 'display effective user id'], clear: ['清除终端屏幕', 'clear the terminal screen'], less: ['与 more 相对的分页查看器', 'opposite of more']
  };
  P.man = async function (args, io) {
    const n = args.filter(a => a[0] !== '-')[0];
    if (!n) { io.err(L(io, '您需要什么手册页？\n例如，尝试 "man man"。\n', 'What manual page do you want?\nFor example, try \'man man\'.\n')); return 1; }
    const m = MAN[n];
    if (!m) { io.err(L(io, '没有 ' + n + ' 的手册页条目\n', 'No manual entry for ' + n + '\n')); return 16; }
    const zh = io.lang === 'zh';
    const page = (n.toUpperCase() + '(1)').padEnd(34) + (zh ? '用户命令' : 'General Commands Manual').padEnd(30) + n.toUpperCase() + '(1)\n\n' +
      '\x1b[1m' + (zh ? '名称' : 'NAME') + '\x1b[0m\n       ' + n + ' - ' + m[zh ? 0 : 1] + '\n\n\x1b[1m' + (zh ? '概述' : 'SYNOPSIS') + '\x1b[0m\n       \x1b[1m' + n + '\x1b[0m [\x1b[4m' + (zh ? '选项' : 'OPTION') + '\x1b[0m]... [\x1b[4m' + (zh ? '文件' : 'FILE') + '\x1b[0m]...\n\n\x1b[1m' + (zh ? '描述' : 'DESCRIPTION') + '\x1b[0m\n       ' + m[zh ? 0 : 1] + (zh ? '。\n\n       （这是 BiliBiliOS 模拟终端里的简化手册。）\n' : '.\n\n       (Simplified manual page in the BiliBiliOS simulated terminal.)\n');
    if (Term.apps.less && io.isTTY) return Term.apps.less([], Object.assign(Object.create(io), { stdin: page, title: 'Manual page ' + n + '(1)' }), io.term);
    io.out(page);
  };
  P.help = function (args, io, t) {
    if (isMac(io)) { io.out('zsh: 内建命令请参阅 man zshbuiltins\n常用命令：' + Object.keys(MAN).sort().join(' ') + '\n'); return; }
    io.out('GNU bash，版本 5.2.21(1)-release (x86_64-pc-linux-gnu)\n这些 shell 命令是内部定义的。请输入 `help\' 以获取本列表。\n输入 `help 名称\' 以得到有关函数`名称\'的更多信息。\n使用 `info bash\' 来获得关于 shell 的更多一般性信息。\n使用 `man -k\' 或 `info\' 来获取不在列表中的命令的更多信息。\n\n' +
      io.columns(['alias [-p] [名称[=值] ... ]', 'cd [-L|[-P [-e]] [-@]] [目录]', 'echo [-neE] [参数 ...]', 'exit [n]', 'export [-fn] [名称[=值] ...]', 'history [-c] [n]', 'pwd [-LP]', 'read [-ers] [-p 提示符] [名称 ...]', 'source 文件名 [参数]', 'test [表达式]', 'type [-afptP] 名称 [名称 ...]', 'unalias [-a] 名称 [名称 ...]', 'unset [-f] [-v] [-n] [名称 ...]']));
  };
  P.whatis = (args, io) => { args.forEach(n => io.out(MAN[n] ? padR(n + ' (1)', 16) + ' - ' + MAN[n][io.lang === 'zh' ? 0 : 1] + '\n' : n + L(io, '：没有合适的。\n', ': nothing appropriate.\n'))); };

  /* ---------- 打开 / 编辑 ---------- */
  P.open = async function (args, io, t) {
    const o = parseOpts(args, 'eRWnFgjht', { a: true, b: true });
    if (!o.rest.length && !o.vals.a) { io.err('Usage: open [-e] [-t] [-f] [-W] [-R] [-n] [-g] [-h] [-s <partial SDK name>][-b <bundle identifier>] [-a <application>] [-u URL] [filenames] [--args arguments]\n'); return 1; }
    if (o.flags.has('e') || o.flags.has('t')) { const p = io.fs.norm(o.rest[0], t.cwd); if (io.sys.edit && io.sys.edit(p, { app: 'textedit' })) return 0; }
    for (const r of (o.rest.length ? o.rest : [null])) {
      const target = r == null ? null : (/^\w+:\/\//.test(r) ? r : io.fs.norm(r, t.cwd));
      if (target && !/^\w+:\/\//.test(r) && !io.fs.exists(target)) { io.err('The file ' + target + ' does not exist.\n'); return 1; }
      const ok = io.sys.open && io.sys.open(target, { app: o.vals.a, reveal: o.flags.has('R') });
      if (!ok) { io.err(o.vals.a ? 'Unable to find application named \'' + o.vals.a + '\'\n' : 'No application knows how to open ' + target + '.\n'); return 1; }
    }
    return 0;
  };
  P.open.only = 'zsh';
  P['xdg-open'] = function (args, io, t) {
    const r = args[0];
    if (!r) { io.err('xdg-open: 参数不足\n请尝试 \'xdg-open --help\' 以获取更多信息。\n'); return 1; }
    const target = /^\w+:\/\//.test(r) ? r : io.fs.norm(r, t.cwd);
    if (!/^\w+:\/\//.test(r) && !io.fs.exists(target)) { io.err('xdg-open: 文件 \'' + r + '\' 不存在\n'); return 2; }
    return io.sys.open && io.sys.open(target, {}) ? 0 : 3;
  };
  P['xdg-open'].only = 'bash';
  P.gio = (args, io, t) => args[0] === 'open' ? P['xdg-open'](args.slice(1), io, t) : 1;
  P.gio.only = 'bash';
  ['gedit', 'gnome-text-editor', 'code', 'subl', 'kate', 'mousepad'].forEach(n => {
    P[n] = function (args, io, t) {
      const p = args.filter(a => a[0] !== '-')[0];
      const abs = p ? io.fs.norm(p, t.cwd) : null;
      if (io.sys.edit && io.sys.edit(abs, { app: n })) return 0;
      if (n === 'code' || n === 'subl') { io.err(L(io, n + '：未找到命令\n', 'zsh: command not found: ' + n + '\n')); return 127; }
      return Term.apps.nano ? Term.apps.nano(args, io, t) : 1;
    };
    if (n !== 'code' && n !== 'subl') P[n].only = 'bash';
  });

  /* ---------- 趣味 ---------- */
  P.neofetch = function (args, io, t) {
    const nf = io.sys.neofetch || {};
    const mac = isMac(io);
    const col = nf.color || (mac ? '32' : '31');
    const logo = nf.logo || (mac ? [
      '                    c.\'', '                 ,xNMM.', '               .OMMMMo', '               lMM"', '     .;loddo:.  .olloddol;.', '   cKMMMMMMMMMMNWMMMMMMMMMM0:', ' .KMMMMMMMMMMMMMMMMMMMMMMMWd.',
      ' XMMMMMMMMMMMMMMMMMMMMMMMX.', ';MMMMMMMMMMMMMMMMMMMMMMMM:', ':MMMMMMMMMMMMMMMMMMMMMMMM:', '.MMMMMMMMMMMMMMMMMMMMMMMMX.', ' kMMMMMMMMMMMMMMMMMMMMMMMMWd.', ' .XMMMMMMMMMMMMMMMMMMMMMMMMMMk',
      '  .XMMMMMMMMMMMMMMMMMMMMMMMMK.', '    kMMMMMMMMMMMMMMMMMMMMMMd', '     ;KMMMMMMMWXXWMMMMMMMk.', '       "cooc*"    "*coo\'"'
    ] : [
      '            .-/+oossssoo+/-.', '        `:+ssssssssssssssssss+:`', '      -+ssssssssssssssssssyyssss+-', '    .ossssssssssssssssssdMMMNysssso.', '   /ssssssssssshdmmNNmmyNMMMMhssssss/',
      '  +ssssssssshmydMMMMMMMNddddyssssssss+', ' /sssssssshNMMMyhhyyyyhmNMMMNhssssssss/', '.ssssssssdMMMNhsssssssssshNMMMdssssssss.', '+sssshhhyNMMNyssssssssssssyNMMMysssssss+',
      'ossyNMMMNyMMhsssssssssssssshmmmhssssssso', 'ossyNMMMNyMMhsssssssssssssshmmmhssssssso', '+sssshhhyNMMNyssssssssssssyNMMMysssssss+', '.ssssssssdMMMNhsssssssssshNMMMdssssssss.',
      ' /sssssssshNMMMyhhyyyyhdNMMMNhssssssss/', '  +sssssssssdmydMMMMMMMMddddyssssssss+', '   /ssssssssssshdmNNNNmyNMMMMhssssss/', '    .ossssssssssssssssssdMMMNysssso.', '      -+sssssssssssssssssyyyssss+-',
      '        `:+ssssssssssssssssss+:`', '            .-/+oossssoo+/-.'
    ]);
    const k = kernelParts(io);
    const up = Math.floor(io.sys.uptime()); const h = Math.floor(up / 3600), m = Math.floor(up % 3600 / 60);
    const sc = OSSim.screen ? Math.round(OSSim.screen.w) + 'x' + Math.round(OSSim.screen.h) : '1920x1080';
    const mem = io.sys.memory || 8 * 1024 ** 3;
    const info = Object.assign(mac ? {
      OS: (io.sys.os || 'macOS 15.1 Sequoia') + ' ' + (io.sys.arch || 'arm64'), Host: io.sys.model || 'MacBook Air (M3, 2024)', Kernel: k.name + ' ' + k.release, Uptime: (h ? h + ' hours, ' : '') + m + ' mins',
      Packages: '42 (brew)', Shell: 'zsh 5.9', Resolution: sc, DE: 'Aqua', WM: 'Quartz Compositor', 'WM Theme': 'Blue (Light)', Terminal: 'Apple_Terminal', CPU: io.sys.cpu || 'Apple M3', GPU: 'Apple M3', Memory: Math.round(mem * 0.38 / 1048576) + 'MiB / ' + Math.round(mem / 1048576) + 'MiB'
    } : {
      OS: (io.sys.os || 'Ubuntu 24.04.1 LTS') + ' ' + (io.sys.arch || 'x86_64'), Host: io.sys.model || 'BiliBiliOS Virtual Platform', Kernel: k.release, Uptime: (h ? h + ' hours, ' : '') + m + ' mins',
      Packages: '1842 (dpkg), 11 (snap)', Shell: 'bash 5.2.21', Resolution: sc, DE: 'GNOME 46.0', WM: 'Mutter', 'WM Theme': 'Adwaita', Theme: 'Yaru [GTK2/3]', Icons: 'Yaru [GTK2/3]', Terminal: 'gnome-terminal',
      CPU: io.sys.cpu || 'Intel i7-8550U (4) @ 4.000GHz', GPU: io.sys.gpu || 'Intel UHD Graphics 620', Memory: Math.round(mem * 0.31 / 1048576) + 'MiB / ' + Math.round(mem / 1048576) + 'MiB'
    }, nf.info || {});
    const u = t.root ? 'root' : t.user, hostS = t.host;
    const lines = [C('1;' + col, u) + '@' + C('1;' + col, hostS), '-'.repeat(strW(u + '@' + hostS))]
      .concat(Object.keys(info).map(key => C('1;' + col, key) + ': ' + info[key]))
      .concat(['', [40, 41, 42, 43, 44, 45, 46, 47].map(c => '\x1b[' + c + 'm   \x1b[0m').join(''), [100, 101, 102, 103, 104, 105, 106, 107].map(c => '\x1b[' + c + 'm   \x1b[0m').join('')]);
    const lw = Math.max(...logo.map(l => strW(l))) + 3;
    const rows = Math.max(logo.length, lines.length);
    let s = '\n';
    const colorLogo = (l, i) => {
      if (mac) { const cs = ['32', '32', '32', '32', '33', '33', '31', '31', '31', '35', '35', '35', '34', '34', '34', '34', '34']; return C(cs[i] || '34', l); }
      return C('1;' + col, l);
    };
    for (let i = 0; i < rows; i++) s += (logo[i] ? colorLogo(logo[i], i) + ' '.repeat(lw - strW(logo[i])) : ' '.repeat(lw)) + (lines[i] || '') + '\n';
    io.out(s + '\n');
  };
  P.fastfetch = P.neofetch;
  P.cowsay = function (args, io) {
    const text = (args.join(' ') || io.stdin || '').replace(/\n$/, '') || L(io, '哞～', 'Moo!');
    const lines = []; let cur = '';
    for (const ch of text) { if (strW(cur + ch) > 38 || ch === '\n') { lines.push(cur); cur = ch === '\n' ? '' : ch; } else cur += ch; }
    if (cur) lines.push(cur);
    const w = Math.max(...lines.map(strW));
    let s = ' ' + '_'.repeat(w + 2) + '\n';
    if (lines.length === 1) s += '< ' + lines[0] + ' >\n';
    else lines.forEach((l, i) => { const [a, b] = i === 0 ? ['/', '\\'] : i === lines.length - 1 ? ['\\', '/'] : ['|', '|']; s += a + ' ' + padR(l, w) + ' ' + b + '\n'; });
    s += ' ' + '-'.repeat(w + 2) + '\n        \\   ^__^\n         \\  (oo)\\_______\n            (__)\\       )\\/\\\n                ||----w |\n                ||     ||\n';
    io.out(s);
  };
  const FORTUNES = ['路漫漫其修远兮，吾将上下而求索。', '纸上得来终觉浅，绝知此事要躬行。', '千里之行，始于足下。', '学而不思则罔，思而不学则殆。', '工欲善其事，必先利其器。', '不积跬步，无以至千里。', '知之者不如好之者，好之者不如乐之者。', '代码写给人看，顺便给机器执行。', '先让它能跑，再让它正确，最后让它快。', '过早优化是万恶之源。'];
  const FORTUNES_EN = ['Simplicity is prerequisite for reliability.', 'Talk is cheap. Show me the code.', 'Programs must be written for people to read.', 'Premature optimization is the root of all evil.', 'Make it work, make it right, make it fast.'];
  P.fortune = (a, io) => { const arr = io.lang === 'zh' ? FORTUNES : FORTUNES_EN; io.out(arr[Math.floor(Math.random() * arr.length)] + '\n'); };
  P.sl = async function (args, io, t) {
    const train = [
      '      ====        ________                ___________ ',
      '  _D _|  |_______/        \\__I_I_____===__|_________| ',
      '   |(_)---  |   H\\________/ |   |        =|___ ___|   ',
      '   /     |  |   H  |  |     |   |         ||_| |_||   ',
      '  |      |  |   H  |__--------------------| [___] |   ',
      '  | ________|___H__/__|_____/[][]~\\_______|       |   ',
      '  |/ |   |-----------I_____I [][] []  D   |=======|__ ',
      '__/ =| o |=-~~\\  /~~\\  /~~\\  /~~\\ ____Y___________|__ ',
      ' |/-=|___|=    ||    ||    ||    |_____/~\\___/        ',
      '  \\_/      \\O=====O=====O=====O_/      \\_/            '
    ];
    if (!io.isTTY) { io.out(train.join('\n') + '\n'); return; }
    const scr = io.fullscreen();
    const pre = document.createElement('pre');
    pre.style.cssText = 'margin:0;position:absolute;left:0;font:inherit;white-space:pre;top:30%;';
    pre.textContent = train.join('\n');
    scr.el.appendChild(pre);
    scr.onKey = () => true; // 跟原版一样，Ctrl+C 停不下来
    const cw = (io.term.el.clientWidth || 600);
    const w = pre.offsetWidth || 400;
    for (let x = cw; x > -w - 20; x -= 12) {
      pre.style.transform = 'translateX(' + x + 'px)';
      await new Promise(r => setTimeout(r, 30));
    }
    scr.exit();
  };
  P.cmatrix = async function (args, io, t) {
    if (!io.isTTY) return 0;
    const scr = io.fullscreen();
    const cv = document.createElement('canvas');
    cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;background:#000';
    scr.el.appendChild(cv);
    const w = cv.width = t.el.clientWidth, h = cv.height = t.el.clientHeight;
    const g = cv.getContext('2d'); const fz = 14; const cols = Math.ceil(w / fz); const drops = Array(cols).fill(0).map(() => Math.random() * -40);
    let done = false;
    scr.onKey = e => { if (e.key === 'q' || (e.ctrlKey && e.key === 'c') || e.key === 'Escape') done = true; return true; };
    while (!done) {
      g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(0, 0, w, h);
      g.font = fz + 'px monospace';
      for (let i = 0; i < cols; i++) {
        g.fillStyle = Math.random() < 0.05 ? '#cfffcf' : '#22c55e';
        g.fillText(String.fromCharCode(0x30a0 + Math.floor(Math.random() * 96)), i * fz, drops[i] * fz);
        if (drops[i] * fz > h && Math.random() > 0.975) drops[i] = 0; drops[i]++;
      }
      await new Promise(r => setTimeout(r, 50));
    }
    scr.exit();
  };
  P.python3 = async function (args, io, t) {
    if (args[0] === '--version' || args[0] === '-V') { io.out('Python 3.12.3\n'); return 0; }
    if (args[0] === '-c') { pyRun(args.slice(1).join(' '), io); return 0; }
    if (args[0] && io.fs.exists(args[0], t.cwd)) { io.fs.read(args[0], t.cwd).split('\n').forEach(l => pyRun(l, io)); return 0; }
    io.out((isMac(io) ? 'Python 3.12.7 (main, Oct  1 2024, 02:05:46) [Clang 16.0.0 (clang-1600.0.26.3)] on darwin' : 'Python 3.12.3 (main, Sep 11 2024, 14:17:37) [GCC 13.2.0] on linux') + '\nType "help", "copyright", "credits" or "license" for more information.\n');
    const vars = {};
    for (;;) {
      const l = await io.readLine('>>> ');
      if (l == null || /^\s*(exit|quit)\s*\(\s*\)\s*$/.test(l)) return 0;
      pyRun(l, io, vars, true);
    }
  };
  function pyRun(line, io, vars, repl) {
    vars = vars || {};
    line = line.trim();
    if (!line || line[0] === '#') return;
    try {
      let m = /^print\s*\((.*)\)\s*$/.exec(line);
      if (m) { io.out(m[1].split(/,(?=(?:[^"']*["'][^"']*["'])*[^"']*$)/).map(x => pyVal(x.trim(), vars)).join(' ') + '\n'); return; }
      m = /^([A-Za-z_]\w*)\s*=\s*(.+)$/.exec(line);
      if (m) { vars[m[1]] = pyVal(m[2], vars, true); return; }
      const v = pyVal(line, vars, true);
      if (repl) io.out((typeof v === 'string' ? "'" + v + "'" : String(v)) + '\n');
    } catch (e) {
      io.out('Traceback (most recent call last):\n  File "<stdin>", line 1, in <module>\n' + (e.py || 'SyntaxError: invalid syntax') + '\n');
    }
  }
  function pyVal(s, vars, raw) {
    s = s.trim();
    let m = /^(['"])(.*)\1$/.exec(s);
    if (m) return m[2];
    m = /^(['"])(.*)\1\s*\*\s*(\d+)$/.exec(s); if (m) return m[2].repeat(+m[3]);
    if (/^[A-Za-z_]\w*$/.test(s) && !(s in vars) && !/^(pi|e)$/.test(s)) { const e = new Error(); e.py = "NameError: name '" + s + "' is not defined"; throw e; }
    if (/^(True|False|None)$/.test(s)) return s;
    try { const v = calc(s.replace(/\*\*/g, '^'), { vars: Object.fromEntries(Object.entries(vars).filter(([, x]) => typeof x === 'number')), strictZero: true }); return raw ? v : fmtNum(v); }
    catch (e) { if (/除数为零/.test(e.message)) { const er = new Error(); er.py = 'ZeroDivisionError: division by zero'; throw er; } throw e; }
  }
  P.python = function (args, io, t) {
    if (isMac(io)) { io.err('zsh: command not found: python\n'); return 127; }
    io.err('找不到命令 “python”，您的意思是：\n  “python3” 命令来自 Debian 软件包 python3\n  “python” 命令来自 Debian 软件包 python-is-python3\n'); return 127;
  };
  P.node = function (args, io) { if (args[0] === '-v' || args[0] === '--version') { io.out('v20.18.0\n'); return 0; } io.err(isMac(io) ? 'zsh: command not found: node\n' : '找不到命令 “node”，但可以通过以下软件包安装它：\nsudo apt install nodejs\n'); return 127; };
})();
