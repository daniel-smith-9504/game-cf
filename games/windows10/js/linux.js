/* ===========================================================
   Lingux —— 浏览器内的真实交互式 Linux 环境
   独立自研实现：树形虚拟文件系统 + 命令解析引擎 + 管道/重定向
   参考主流开源 shell 的架构思路（VFS 树、命令分发表、流式管道），
   但本文件代码为原创，未复制任何第三方项目源码。
   =========================================================== */
(function () {
  'use strict';

  var USER = 'user', HOST = 'lingux', HOME = '/home/' + USER;
  var LSKEY = 'lingux_fs_v2';

  /* ---------------- 工具 ---------------- */
  function pad(s, n) { s = String(s); while (s.length < n) s += ' '; return s; }
  function padL(s, n) { s = String(s); while (s.length < n) s = ' ' + s; return s; }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function now() { var d = new Date(); return d; }
  function fmtDate(d) {
    var wk = ['日', '一', '二', '三', '四', '五', '六'];
    return d.getFullYear() + '-' + padL(d.getMonth() + 1, 2) + '-' + padL(d.getDate(), 2) +
      ' 星期' + wk[d.getDay()] + ' ' + padL(d.getHours(), 2) + ':' + padL(d.getMinutes(), 2) + ':' + padL(d.getSeconds(), 2);
  }
  function globMatch(pat, str) {
    var re = '^';
    for (var i = 0; i < pat.length; i++) {
      var c = pat[i];
      if (c === '*') re += '.*';
      else if (c === '?') re += '.';
      else re += c.replace(/[.+^${}()|[\]\\]/g, '\\$&');
    }
    re += '$';
    try { return new RegExp(re).test(str); } catch (e) { return false; }
  }

  /* ---------------- 虚拟文件系统 ---------------- */
  function dir(children, mtime) { return { t: 'd', c: children || {}, m: mtime || Date.now() }; }
  function file(content, mtime) { return { t: 'f', d: content == null ? '' : String(content), m: mtime || Date.now() }; }

  function defaultFS() {
    var t = Date.now();
    var bin = {};
    ['ls', 'cat', 'cd', 'pwd', 'echo', 'mkdir', 'rm', 'cp', 'mv', 'touch', 'grep', 'tree', 'uname', 'whoami', 'date', 'env', 'ps', 'help', 'nano', 'neofetch', 'apt', 'clear', 'find', 'head', 'tail', 'sort', 'wc', 'host', 'sudo', 'bash'].forEach(function (n) { bin[n] = file('#!/bin/sh\n# builtin: ' + n + '\n', t); });
    return dir({
      bin: dir(bin, t),
      boot: dir({ 'vmlinuz': file('Linux kernel image (simulated)', t), 'initramfs.img': file('initramfs (simulated)', t) }, t),
      dev: dir({ null: file('', t), zero: file('', t) }, t),
      etc: dir({
        hostname: file(HOST + '\n', t),
        hosts: file('127.0.0.1\tlocalhost\n127.0.1.1\t' + HOST + '\n', t),
        'os-release': file('NAME="Lingux"\nVERSION="2.0 (toy)"\nID=lingux\nPRETTY_NAME="Lingux 2.0"\n', t),
        passwd: file('root:x:0:0:root:/root:/bin/bash\n' + USER + ':x:1000:1000:' + USER + ':/home/' + USER + ':/bin/bash\n', t),
        motd: file('\n  欢迎来到 Lingux —— 一个运行在浏览器里的交互式 Linux 环境。\n  输入 help 查看可用命令，输入 neofetch 装一下。\n', t),
        'issue': file('Lingux 2.0 (toy)\n', t)
      }, t),
      home: dir({
        user: dir({
          '.bashrc': file('# ~/.bashrc\nexport PS1="\\u@\\h:\\w\\$ "\nalias ll="ls -la"\n', t),
          'README.txt': file('Lingux 使用说明\n================\n\n这是一个真实可交互的 shell：\n  · 命令会真正操作一个虚拟文件系统（可读写、会保存）\n  · 支持管道 | 、重定向 > >> 、通配符 * ? 、变量 $VAR\n  · 支持 Tab 补全、上下方向键历史、Ctrl+L 清屏\n\n试试这些：\n  ls -la /\n  echo "hello linux" > note.txt\n  cat note.txt\n  neofetch\n  apt list\n  tree /home\n', t),
          'todo.txt': file('· 探索 Lingux\n· 用 nano 写点东西\n· 运行 neofetch 看看\n', t),
          projects: dir({
            'hello.c': file('#include <stdio.h>\nint main(){ printf("Hello, Lingux!\\n"); return 0; }\n', t),
            notes: dir({ 'first.md': file('# 我的笔记\n\n浏览器里的 Linux，真有意思。\n', t) }, t)
          }, t)
        }, t)
      }, t),
      root: dir({ '.profile': file('# root profile\n', t) }, t),
      tmp: dir({}, t),
      usr: dir({
        bin: dir({}, t),
        share: dir({ doc: dir({ 'LINGUX.md': file('Lingux documentation (simulated)\n', t) }, t) }, t)
      }, t),
      var: dir({ log: dir({ 'syslog': file('Sep 1 00:00:00 ' + HOST + ' kernel: [0.000000] Linux version 2.0-lingux\n', t), 'dmesg.txt': file('[    0.000000] Booting Lingux...\n[    0.120000] VFS mounted\n[    0.340000] Shell ready\n', t) }, t) }, t)
    }, t);
  }

  /* FS 状态 */
  var S = { fs: null, cwd: HOME, env: {}, hist: [], histIdx: 0, alias: {} };
  function defaultEnv() {
    return {
      HOME: HOME, USER: USER, HOSTNAME: HOST, PWD: HOME, SHELL: '/bin/bash',
      PATH: '/usr/local/bin:/usr/bin:/bin', TERM: 'xterm-256color', LANG: 'zh_CN.UTF-8',
      PS1: '\\u@\\h:\\w\\$ '
    };
  }
  function save() {
    try { localStorage.setItem(LSKEY, JSON.stringify({ fs: S.fs, cwd: S.cwd, env: S.env, hist: S.hist.slice(-100), alias: S.alias })); }
    catch (e) {}
  }
  function load() {
    try {
      var d = JSON.parse(localStorage.getItem(LSKEY) || 'null');
      if (d && d.fs && d.fs.t === 'd') {
        S.fs = d.fs; S.cwd = d.cwd || HOME; S.env = Object.assign(defaultEnv(), d.env || {});
        S.hist = Array.isArray(d.hist) ? d.hist : []; S.alias = d.alias || {}; return;
      }
    } catch (e) {}
    S.fs = defaultFS(); S.cwd = HOME; S.env = defaultEnv(); S.hist = []; S.alias = {};
  }

  /* 路径解析 */
  function splitPath(p) { return p.split('/').filter(function (x) { return x && x !== '.'; }); }
  function normalize(cwd, p) {
    if (!p) p = '';
    p = p.replace(/\/+/g, '/');
    var parts;
    if (p.charAt(0) === '/') parts = [];
    else parts = splitPath(cwd);
    p.split('/').forEach(function (seg) {
      if (!seg || seg === '.') return;
      if (seg === '..') { parts.pop(); return; }
      if (seg === '~') { parts = splitPath(HOME); return; }
      parts.push(seg);
    });
    return '/' + parts.join('/');
  }
  function nodeAt(abs) {
    var parts = splitPath(abs), n = S.fs;
    for (var i = 0; i < parts.length; i++) {
      if (!n || n.t !== 'd' || !Object.prototype.hasOwnProperty.call(n.c, parts[i])) return null;
      n = n.c[parts[i]];
    }
    return n;
  }
  function parentOf(abs) {
    var parts = splitPath(abs), name = parts.pop(), par = '/' + parts.join('/');
    return { parent: nodeAt(par), name: name, parentPath: par || '/' };
  }
  function isDir(n) { return !!n && n.t === 'd'; }
  function promptStr() {
    var p = S.cwd.replace(HOME, '~');
    return S.env.PS1.replace('\\u', USER).replace('\\h', HOST).replace('\\w', p).replace('\\$', USER === 'root' ? '#' : '$');
  }

  /* ---------------- 命令引擎 ---------------- */
  /* 词法：处理单/双引号与转义 */
  function tokenize(line) {
    var out = [], cur = '', q = null, escn = false;
    for (var i = 0; i < line.length; i++) {
      var c = line[i];
      if (escn) { cur += c; escn = false; continue; }
      if (c === '\\') { escn = true; continue; }
      if (q) { if (c === q) q = null; else cur += c; continue; }
      if (c === '"' || c === "'") { q = c; continue; }
      if (/\s/.test(c)) { if (cur.length) { out.push(cur); cur = ''; } continue; }
      cur += c;
    }
    if (cur.length) out.push(cur);
    return out;
  }
  /* 变量展开 */
  function expandVars(s) {
    return s.replace(/\$(\{[^}]+\}|[A-Za-z_][A-Za-z0-9_]*)/g, function (m, k) {
      var key = k.charAt(0) === '{' ? k.slice(1, -1) : k;
      return Object.prototype.hasOwnProperty.call(S.env, key) ? S.env[key] : '';
    });
  }
  /* 通配符展开（针对当前目录文件名） */
  function expandGlob(tok) {
    if (!/[*?]/.test(tok)) return [tok];
    var abs = normalize(S.cwd, tok), po = parentOf(abs);
    if (!isDir(po.parent)) return [tok];
    var base = tok.indexOf('/') >= 0 ? abs.slice(0, abs.lastIndexOf('/') + 1) : '';
    var pat = po.name;
    var names = Object.keys(po.parent.c).filter(function (n) { return globMatch(pat, n); });
    return names.length ? names.map(function (n) { return base + n; }) : [tok];
  }

  /* 命令分发表。handler(args, ctx) -> string(stdout) */
  var CMD = {};
  function reg(name, fn) { CMD[name] = fn; }

  function resolvePathString(args, joinStr) {
    return args.map(expandVars).join(joinStr == null ? ' ' : joinStr);
  }

  /* ---- 文件与目录命令 ---- */
  reg('pwd', function () { return S.cwd + '\n'; });
  reg('echo', function (a, ctx) {
    var noNl = false;
    if (a[0] === '-n') { noNl = true; a = a.slice(1); }
    return a.map(expandVars).join(' ') + (noNl ? '' : '\n');
  });
  reg('printf', function (a) {
    var f = (a[0] || '').replace(/\\n/g, '\n').replace(/\\t/g, '\t');
    return f.replace(/%s/g, function () { return a.shift() || ''; });
  });
  reg('ls', function (a) {
    var all = false, long = false, paths = [];
    a.forEach(function (x) { if (x.charAt(0) === '-') { if (x.indexOf('a') >= 0) all = true; if (x.indexOf('l') >= 0) long = true; } else paths.push(x); });
    if (!paths.length) paths = ['.'];
    var out = [], many = paths.length > 1;
    paths.forEach(function (p) {
      var abs = normalize(S.cwd, p), n = nodeAt(abs);
      if (!n) { out.push('ls: 无法访问 ' + p + ': 没有那个文件或目录'); return; }
      var tag = many ? paths[paths.indexOf(p)] + ':\n' : '';
      if (n.t === 'f') { out.push(tag + (long ? fileLine(n, p.split('/').pop()) : p.split('/').pop())); return; }
      var names = Object.keys(n.c).filter(function (x) { return all || x.charAt(0) !== '.'; }).sort();
      if (long) {
        var lines = [];
        if (paths.length === 1) lines.push('总用量 ' + names.length * 4);
        names.forEach(function (x) { lines.push(fileLine(n.c[x], x)); });
        out.push(tag + lines.join('\n'));
      } else out.push(tag + names.join('  '));
    });
    return out.join('\n') + '\n';
  });
  function fileLine(n, name) {
    var kind = n.t === 'd' ? 'd' : '-';
    var perm = n.t === 'd' ? 'rwxr-xr-x' : 'rw-r--r--';
    var sz = n.t === 'f' ? n.d.length : 4096;
    var dt = new Date(n.m);
    var mon = ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'][dt.getMonth()];
    return kind + perm + ' 1 ' + USER + ' ' + USER + ' ' + padL(String(sz), 5) + ' ' + mon + ' ' + padL(String(dt.getDate()), 2) + ' ' + padL(String(dt.getHours()), 2) + ':' + padL(String(dt.getMinutes()), 2) + ' ' + name;
  }
  reg('cd', function (a) {
    var p = a[0] || HOME, abs = normalize(S.cwd, expandVars(p)), n = nodeAt(abs);
    if (!n) return 'cd: ' + p + ': 没有那个目录\n';
    if (n.t !== 'd') return 'cd: ' + p + ': 不是目录\n';
    S.cwd = abs; S.env.PWD = abs; return '';
  });
  reg('cat', function (a, ctx) {
    if (!a.length && ctx.stdin) return ctx.stdin;
    var out = [];
    a.forEach(function (p) {
      var n = nodeAt(normalize(S.cwd, expandVars(p)));
      if (!n) out.push('cat: ' + p + ': 没有那个文件或目录');
      else if (n.t === 'd') out.push('cat: ' + p + ': 是一个目录');
      else out.push(n.d);
    });
    return out.join('\n') + (out.length ? '\n' : '');
  });
  reg('touch', function (a) {
    a.forEach(function (p) {
      var abs = normalize(S.cwd, p), n = nodeAt(abs);
      if (n) { n.m = Date.now(); return; }
      var po = parentOf(abs);
      if (isDir(po.parent)) po.parent.c[po.name] = file('', Date.now());
      else return 'touch: 无法创建 ' + p + ': 没有那个目录\n';
    });
    return '';
  });
  reg('mkdir', function (a) {
    var pflag = false; a = a.filter(function (x) { if (x === '-p') { pflag = true; return false; } return true; });
    a.forEach(function (p) {
      var abs = normalize(S.cwd, p), parts = splitPath(abs), cur = S.fs;
      for (var i = 0; i < parts.length; i++) {
        var nm = parts[i];
        if (!cur.c[nm]) { cur.c[nm] = dir({}, Date.now()); }
        else if (cur.c[nm].t !== 'd') return 'mkdir: 无法创建目录 ' + p + ': 文件已存在\n';
        else if (!pflag && i === parts.length - 1) return 'mkdir: 无法创建目录 ' + p + ': 文件已存在\n';
        cur = cur.c[nm];
      }
    });
    return '';
  });
  reg('rmdir', function (a) {
    var out = '';
    a.forEach(function (p) {
      var abs = normalize(S.cwd, p), n = nodeAt(abs), po = parentOf(abs);
      if (!n) { out += 'rmdir: 无法删除 ' + p + ': 没有那个文件或目录\n'; return; }
      if (n.t !== 'd') { out += 'rmdir: 无法删除 ' + p + ': 不是目录\n'; return; }
      if (Object.keys(n.c).length) { out += 'rmdir: 无法删除 ' + p + ': 目录非空\n'; return; }
      delete po.parent.c[po.name];
    });
    return out;
  });
  reg('rm', function (a) {
    var rf = false; a = a.filter(function (x) { if (/^-[rf]+$/.test(x)) { rf = true; return false; } return true; });
    var out = '';
    a.forEach(function (p) {
      var abs = normalize(S.cwd, p), n = nodeAt(abs), po = parentOf(abs);
      if (!n) { out += 'rm: 无法删除 ' + p + ': 没有那个文件或目录\n'; return; }
      if (n.t === 'd' && !rf) { out += 'rm: 无法删除 ' + p + ': 是一个目录（使用 -r）\n'; return; }
      delete po.parent.c[po.name];
    });
    return out;
  });
  reg('cp', function (a) {
    var rf = false; a = a.filter(function (x) { if (/^-[rRf]+$/.test(x)) { rf = true; return false; } return true; });
    if (a.length < 2) return 'cp: 缺少目标文件操作数\n';
    var dst = a.pop(), dn = nodeAt(normalize(S.cwd, dst));
    var out = '';
    a.forEach(function (p) {
      var n = nodeAt(normalize(S.cwd, p));
      if (!n) { out += 'cp: 无法获取 ' + p + ' 的文件状态\n'; return; }
      var targetAbs = (isDir(dn) ? normalize(dst, p.split('/').pop()) : normalize(S.cwd, dst));
      var po = parentOf(targetAbs);
      if (!isDir(po.parent)) { out += 'cp: 无法创建 ' + targetAbs + '\n'; return; }
      po.parent.c[po.name] = n.t === 'd' && rf ? clone(n) : clone(n);
    });
    return out;
  });
  reg('mv', function (a) {
    if (a.length < 2) return 'mv: 缺少目标文件操作数\n';
    var dst = a.pop(), dn = nodeAt(normalize(S.cwd, dst));
    var out = '';
    a.forEach(function (p) {
      var abs = normalize(S.cwd, p), n = nodeAt(abs);
      if (!n) { out += 'mv: 无法获取 ' + p + ' 的文件状态\n'; return; }
      var po0 = parentOf(abs);
      var targetAbs = isDir(dn) ? normalize(dst, p.split('/').pop()) : normalize(S.cwd, dst);
      var po = parentOf(targetAbs);
      if (!isDir(po.parent)) { out += 'mv: 无法移动 ' + p + '\n'; return; }
      po.parent.c[po.name] = n; delete po0.parent.c[po0.name];
    });
    return out;
  });
  reg('tree', function (a) {
    var p = a.filter(function (x) { return x.charAt(0) !== '-'; })[0] || '.';
    var abs = normalize(S.cwd, p), n = nodeAt(abs), lines = [abs];
    function walk(node, prefix) {
      if (node.t !== 'd') return;
      var keys = Object.keys(node.c).sort();
      keys.forEach(function (k, i) {
        var last = i === keys.length - 1, ch = node.c[k];
        lines.push(prefix + (last ? '└── ' : '├── ') + k + (ch.t === 'd' ? '/' : ''));
        if (ch.t === 'd') walk(ch, prefix + (last ? '    ' : '│   '));
      });
    }
    if (!n) return 'tree: ' + p + ': 没有那个目录\n';
    walk(n, '');
    var dirs = lines.filter(function (l) { return l.indexOf('/') >= 0 || l.charAt(0) === '/'; }).length;
    return lines.join('\n') + '\n\n' + dirs + ' 个目录\n';
  });
  reg('find', function (a) {
    var p = '.', namePat = null;
    for (var i = 0; i < a.length; i++) { if (a[i] === '-name' && a[i + 1]) { namePat = a[++i]; } else if (a[i].charAt(0) !== '-') p = a[i]; }
    var abs = normalize(S.cwd, p), n = nodeAt(abs), out = [];
    if (!n) return 'find: ' + p + ': 没有那个文件或目录\n';
    function walk(node, path) {
      if (namePat && !globMatch(namePat, path.split('/').pop())) return;
      out.push(path);
      if (node.t === 'd') Object.keys(node.c).sort().forEach(function (k) { walk(node.c[k], path === '/' ? '/' + k : path + '/' + k); });
    }
    walk(n, abs);
    return out.join('\n') + '\n';
  });
  reg('stat', function (a) {
    var p = a[0]; if (!p) return 'stat: 缺少操作数\n';
    var n = nodeAt(normalize(S.cwd, p));
    if (!n) return 'stat: 无法获取 ' + p + ': 没有那个文件或目录\n';
    var d = new Date(n.m);
    return '  文件: ' + p + '\n  大小: ' + (n.t === 'f' ? n.d.length : 4096) + '\t类型: ' + (n.t === 'd' ? '目录' : '普通文件') +
      '\n  修改: ' + d.toLocaleString('zh-CN') + '\n  权限: ' + (n.t === 'd' ? 'drwxr-xr-x' : '-rw-r--r--') + '\n';
  });
  reg('du', function (a) {
    var p = a.filter(function (x) { return x.charAt(0) !== '-'; })[0] || '.';
    var n = nodeAt(normalize(S.cwd, p));
    function size(node) { if (node.t === 'f') return node.d.length; var s = 0; Object.keys(node.c).forEach(function (k) { s += size(node.c[k]); }); return s; }
    return n ? Math.round(size(n) / 1024 * 10) / 10 + 'K\t' + p + '\n' : 'du: 无法访问 ' + p + '\n';
  });
  reg('basename', function (a) { return (a[0] || '').split('/').filter(Boolean).pop() + '\n'; });
  reg('dirname', function (a) { var p = a[0] || ''; var i = p.lastIndexOf('/'); return (i <= 0 ? '/' : p.slice(0, i)) + '\n'; });

  /* ---- 文本处理 ---- */
  function stdinOrFile(a, ctx) {
    if (!a.length) return ctx.stdin || '';
    var out = [];
    a.forEach(function (p) { var n = nodeAt(normalize(S.cwd, p)); out.push(n && n.t === 'f' ? n.d : 'grep: ' + p + ': 没有那个文件'); });
    return out.join('\n');
  }
  reg('grep', function (a, ctx) {
    var inv = false, icase = false, lineno = false, pat = null, files = [];
    a.forEach(function (x) {
      if (x === '-v') inv = true; else if (x === '-i') icase = true; else if (x === '-n') lineno = true;
      else if (x.charAt(0) === '-') {} else if (pat === null) pat = x; else files.push(x);
    });
    if (pat === null) return 'grep: 缺少搜索模式\n';
    var text = stdinOrFile(files, ctx), lines = text.split('\n'), out = [];
    lines.forEach(function (l, i) {
      var hit = icase ? l.toLowerCase().indexOf(pat.toLowerCase()) >= 0 : l.indexOf(pat) >= 0;
      if (inv ? !hit : hit) out.push((files.length > 1 ? files[0] + ':' : '') + (lineno ? (i + 1) + ':' : '') + l);
    });
    return out.length ? out.join('\n') + '\n' : '';
  });
  reg('wc', function (a, ctx) {
    var text = stdinOrFile(a, ctx), lines = text.replace(/\n$/, '').split('\n').length, words = (text.trim().match(/\S+/g) || []).length, chars = text.length;
    return padL(lines, 6) + ' ' + padL(words, 6) + ' ' + padL(chars, 6) + (a.length ? ' ' + a.join(' ') : '') + '\n';
  });
  reg('head', function (a, ctx) {
    var n = 10; if (a[0] && /^-\d+$/.test(a[0])) n = parseInt(a[0].slice(1), 10);
    var text = stdinOrFile(a.filter(function (x) { return !/^-\d+$/.test(x); }), ctx);
    return text.split('\n').slice(0, n).join('\n') + '\n';
  });
  reg('tail', function (a, ctx) {
    var n = 10; if (a[0] && /^-\d+$/.test(a[0])) n = parseInt(a[0].slice(1), 10);
    var text = stdinOrFile(a.filter(function (x) { return !/^-\d+$/.test(x); }), ctx);
    var ls = text.replace(/\n$/, '').split('\n');
    return ls.slice(Math.max(0, ls.length - n)).join('\n') + '\n';
  });
  reg('sort', function (a, ctx) {
    var r = false; a = a.filter(function (x) { if (x === '-r') { r = true; return false; } return true; });
    var ls = stdinOrFile(a, ctx).replace(/\n$/, '').split('\n').sort();
    if (r) ls.reverse();
    return ls.join('\n') + '\n';
  });
  reg('uniq', function (a, ctx) {
    var ls = stdinOrFile(a, ctx).replace(/\n$/, '').split('\n'), out = [];
    ls.forEach(function (l) { if (!out.length || out[out.length - 1] !== l) out.push(l); });
    return out.join('\n') + '\n';
  });
  reg('cut', function (a, ctx) {
    var d = '\t', f = 1;
    a.forEach(function (x) { if (x.indexOf('-d') === 0) d = x.slice(2) || '\t'; else if (x.indexOf('-f') === 0) f = parseInt(x.slice(2), 10) || 1; });
    return stdinOrFile(a.filter(function (x) { return x.indexOf('-') !== 0; }), ctx).split('\n').map(function (l) { return l.split(d)[f - 1] || ''; }).join('\n') + '\n';
  });
  reg('tr', function (a, ctx) {
    var from = a[0] || '', to = a[1] || '';
    var text = ctx.stdin || '';
    if (from.indexOf('a-z') >= 0 && to.indexOf('A-Z') >= 0) return text.replace(/[a-z]/g, function (c) { return c.toUpperCase(); });
    return text.split('').map(function (c) { var i = from.indexOf(c); return i >= 0 ? (to[i] || '') : c; }).join('');
  });
  reg('tee', function (a, ctx) {
    var p = a[0], text = ctx.stdin || '';
    if (p) { var abs = normalize(S.cwd, p), po = parentOf(abs); if (isDir(po.parent)) po.parent.c[po.name] = file(text, Date.now()); }
    return text;
  });
  reg('seq', function (a) {
    var s = parseInt(a[0], 10) || 1, e = parseInt(a[1], 10) || (parseInt(a[0], 10) ? parseInt(a[0], 10) : 1), out = [];
    for (var i = s; i <= e; i++) out.push(i);
    return out.join('\n') + '\n';
  });

  /* ---- 系统信息 ---- */
  reg('uname', function (a) {
    var all = a.indexOf('-a') >= 0;
    if (all) return 'Linux ' + HOST + ' 2.0-lingux #1 SMP ' + fmtDate(now()) + ' x86_64 GNU/Linux\n';
    if (a.indexOf('-r') >= 0) return '2.0-lingux\n';
    if (a.indexOf('-m') >= 0) return 'x86_64\n';
    return 'Linux\n';
  });
  reg('whoami', function () { return USER + '\n'; });
  reg('hostname', function () { return HOST + '\n'; });
  reg('id', function () { return 'uid=1000(' + USER + ') gid=1000(' + USER + ') 组=1000(' + USER + ')\n'; });
  reg('date', function () { return fmtDate(now()) + '\n'; });
  reg('uptime', function () { var d = new Date(); return ' ' + padL(String(d.getHours()), 2) + ':' + padL(String(d.getMinutes()), 2) + ' up  1:23,  1 用户,  平均负载: 0.15, 0.08, 0.03\n'; });
  reg('free', function () { return '              总计        已用        空闲      共享    缓存\n内存:       16384MB     3210MB    13174MB       0MB    2048MB\n交换:        2048MB        0MB     2048MB\n'; });
  reg('df', function () { return '文件系统        1K-块     已用     可用 已用% 挂载点\n/dev/sda1    52428800 12345678 40083122  24% /\ntmpfs         8388608        0  8388608   0% /dev/shm\n'; });
  reg('ps', function () {
    return '  PID TTY          TIME CMD\n    1 ?        00:00:01 systemd\n  108 pts/0    00:00:00 bash\n  142 pts/0    00:00:00 ps\n';
  });
  reg('top', function () {
    return 'top - ' + padL(String(new Date().getHours()), 2) + ':' + padL(String(new Date().getMinutes()), 2) + ':00 up  1:23,  1 user,  load average: 0.15, 0.08, 0.03\n' +
      '任务: 128 total,   1 running, 127 sleeping\n' +
      '%CPU: 3.2 us,  1.1 sy,  0.0 ni, 95.5 id\n' +
      '  PID USER      PR  NI    VIRT    RES  %CPU %MEM    时间+ 命令\n' +
      '  108 ' + pad(USER, 8) + '  20   0  182344  24312  2.3  1.5   0:01 bash\n' +
      '    1 root      20   0  168900   9876  0.5  0.6   0:01 systemd\n';
  });
  reg('env', function () { return Object.keys(S.env).map(function (k) { return k + '=' + S.env[k]; }).join('\n') + '\n'; });
  reg('printenv', CMD.env);
  reg('export', function (a) {
    a.forEach(function (x) { var i = x.indexOf('='); if (i > 0) S.env[x.slice(0, i)] = x.slice(i + 1); });
    return '';
  });
  reg('unset', function (a) { a.forEach(function (k) { delete S.env[k]; }); return ''; });
  reg('which', function (a) { return a.map(function (x) { return (CMD[x] || S.alias[x]) ? (/^(cd|pwd|echo|export|unset|alias|history|clear|exit)$/.test(x) ? x : '/bin/' + x) : x + ' 未找到'; }).join('\n') + '\n'; });
  reg('alias', function (a) {
    if (!a.length) return Object.keys(S.alias).map(function (k) { return "alias " + k + "='" + S.alias[k] + "'"; }).join('\n') + (Object.keys(S.alias).length ? '\n' : '');
    a.forEach(function (x) { var i = x.indexOf('='); if (i > 0) S.alias[x.slice(0, i)] = x.slice(i + 1); });
    return '';
  });
  reg('history', function () { return S.hist.map(function (h, i) { return padL(i + 1, 4) + '  ' + h; }).join('\n') + '\n'; });
  reg('clear', function () { return '\u0000CLEAR\u0000'; });
  reg('sleep', function () { return ''; });
  reg('host', function (a) { return 'host: 模拟环境中无法解析 ' + (a[a.length - 1] || '') + '\n'; });
  reg('sudo', function (a, ctx) {
    if (!a.length) return '用法: sudo 命令\n';
    var cmd = a[0], fn = CMD[cmd] || BUILTIN[cmd];
    if (!fn) return 'sudo: ' + cmd + ': 未找到命令\n';
    var prev = USER; USER = 'root';
    try { return fn(a.slice(1), ctx); } finally { USER = prev; }
  });

  /* ---- 特色命令 ---- */
  reg('neofetch', function () {
    var art = [
      '        .--------.',
      '       /  .----.  \\',
      '      |  /  o  \\  |',
      '      | |  o  o  | |',
      '      |  \\  __  /  |',
      '       \\  \'----\'  /',
      '        \'--------\'',
      '      L I N G U X'
    ];
    var info = [
      USER + '@' + HOST,
      '----------',
      'OS: Lingux 2.0 (toy) x86_64',
      'Host: Browser Virtual Machine',
      'Kernel: 2.0-lingux',
      'Shell: bash 5.1.0',
      'Terminal: Lingux Terminal',
      'CPU: Virtual CPU @ 2.90GHz (4)',
      'Memory: 2048MiB / 16384MiB',
      '磁盘: 12G / 50G (24%)',
      'WM: Lingux Shell',
      'Theme: Terminus',
      '',
      '\u001b[31m\u001b[32m\u001b[33m\u001b[34m\u001b[35m\u001b[36m███████\u001b[0m'
    ];
    var out = [], n = Math.max(art.length, info.length);
    for (var i = 0; i < n; i++) out.push(pad(art[i] || '', 24) + (info[i] || ''));
    return out.join('\n') + '\n';
  });
  reg('cowsay', function (a) {
    var msg = a.join(' ') || '哞～', line = '-'.repeat(msg.length);
    return ' ' + line + '\n< ' + msg + ' >\n ' + line + '\n' +
      '        \\   ^__^\n         \\  (oo)\\_______\n            (__)\\       )\\/\\\n                ||----w |\n                ||     ||\n';
  });
  reg('fortune', function () {
    var fs = ['今日宜：写代码，忌：不看文档就提交。', 'BUG 是不会自己消失的，除非你把它写进注释里。', '重启解决 90% 的问题，剩下 10% 需要多重启几次。', '最好的缓存策略，是假装它永远有效。', '在 Linux 里，一切皆文件；除了你找不到的那个。'];
    return fs[Math.floor(Math.random() * fs.length)] + '\n';
  });
  reg('cal', function () {
    var d = new Date(), y = d.getFullYear(), m = d.getMonth() + 1;
    var first = new Date(y, m - 1, 1).getDay(), days = new Date(y, m, 0).getDate();
    var out = ['      ' + y + '年 ' + m + '月', '日 一 二 三 四 五 六'];
    var line = '';
    for (var i = 0; i < first; i++) line += '   ';
    for (var day = 1; day <= days; day++) { line += padL(day, 2) + ' '; if ((first + day) % 7 === 0) { out.push(line); line = ''; } }
    if (line) out.push(line);
    return out.join('\n') + '\n';
  });
  reg('banner', function (a) {
    var s = (a.join(' ') || 'HI').toUpperCase();
    var rows = ['', '', '', '', '', ''];
    var glyphs = {
      A: ['  #  ', ' # # ', '#####', '#   #', '#   #', '#   #'],
      H: ['#   #', '#   #', '#####', '#   #', '#   #', '#   #'],
      I: ['#####', '  #  ', '  #  ', '  #  ', '  #  ', '#####'],
      L: ['#    ', '#    ', '#    ', '#    ', '#    ', '#####'],
      U: ['#   #', '#   #', '#   #', '#   #', '#   #', '#####'],
      N: ['#   #', '##  #', '# # #', '#  ##', '#   #', '#   #'],
      X: ['#   #', ' # # ', '  #  ', '  #  ', ' # # ', '#   #'],
      O: [' ### ', '#   #', '#   #', '#   #', '#   #', ' ### '],
      ' ': ['     ', '     ', '     ', '     ', '     ', '     ']
    };
    s.split('').forEach(function (c) {
      var g = glyphs[c] || glyphs['?'] || glyphs[' '];
      for (var r = 0; r < 6; r++) rows[r] += g[r] + ' ';
    });
    return rows.join('\n') + '\n';
  });
  reg('apt', function (a) {
    if (a[0] === 'list' || a[0] === '--list') return '已安装的软件包（模拟）：\n  bash 5.1.0\n  coreutils 8.32\n  grep 3.7\n  nano 6.2\n  neofetch 7.1\n';
    if (a[0] === 'update') return '命中: http://archive.lingux.org stable InRelease\n正在读取软件包列表... 完成\n';
    if (a[0] === 'install') return a.slice(1).map(function (p) { return '正在安装 ' + p + ' ... 已完成（模拟）'; }).join('\n') + '\n';
    return '用法: apt [list | update | install 软件名]\n';
  });
  reg('help', function () {
    var names = Object.keys(CMD).concat(Object.keys(BUILTIN)).filter(function (v, i, arr) { return arr.indexOf(v) === i; }).sort();
    var cols = [], per = 5;
    for (var i = 0; i < names.length; i += per) cols.push(names.slice(i, i + per).map(function (n) { return pad(n, 11); }).join(''));
    return 'Lingux 可用命令：\n' + cols.join('\n') + '\n\n提示: 管道 | 、重定向 > >>、通配符 * ?、变量 $VAR、Tab 补全、上下键历史\n';
  });
  reg('man', function (a) {
    var c = a[0]; if (!c) return 'man: 缺少命令名\n';
    var desc = {
      ls: '列出目录内容。用法: ls [-la] [路径]', cd: '切换当前目录。用法: cd [路径]',
      cat: '显示文件内容。用法: cat 文件...', grep: '按模式过滤文本。用法: grep [-i -v -n] 模式 [文件]',
      echo: '输出文本。用法: echo [-n] 文本', mkdir: '创建目录。用法: mkdir [-p] 目录',
      rm: '删除文件。用法: rm [-rf] 文件', tree: '以树形显示目录。用法: tree [路径]',
      neofetch: '显示系统信息。用法: neofetch', apt: '软件包管理（模拟）。用法: apt [list|update|install]'
    };
    return (desc[c] || c + ' —— Lingux 内置命令。输入 help 查看列表。') + '\n';
  });
  reg('reboot', function () { return '\u0000REBOOT\u0000'; });
  reg('shutdown', function () { return 'shutdown: 模拟环境中无法真正关机。\n'; });

  /* 内建命令（需要修改 shell 状态，在管道中于子上下文执行时受限） */
  var BUILTIN = {
    cd: CMD.cd, export: CMD.export, unset: CMD.unset, alias: CMD.alias,
    history: CMD.history, exit: function () { return '\u0000EXIT\u0000'; }
  };

  /* ---------------- 命令执行 ---------------- */
  function runSegment(src, stdin) {
    src = src.trim();
    if (!src) return { out: '', code: 0 };
    /* 重定向解析： > >> < （简单扫描，忽略引号内的）——这里 token 级别的由 tokenize 已拆，直接正则处理尾部 */
    var inFile = null, outFile = null, append = false;
    // 从右往左提取重定向
    var m;
    var reOut = /(.+?)\s*>>\s*(\S+)\s*$/;
    if ((m = src.match(reOut))) { outFile = m[2]; append = true; src = m[1]; }
    else if ((m = src.match(/(.+?)\s*>\s*(\S+)\s*$/))) { outFile = m[2]; src = m[1]; }
    if ((m = src.match(/(.+?)\s*<\s*(\S+)\s*$/))) { inFile = m[2]; src = m[1]; }
    var localIn = stdin;
    if (inFile) { var inf = nodeAt(normalize(S.cwd, inFile)); localIn = inf && inf.t === 'f' ? inf.d : ''; }

    var toks = tokenize(src).map(expandVars);
    // alias 展开（仅首词）
    if (toks.length && S.alias[toks[0]]) {
      var rep = tokenize(S.alias[toks[0]]); toks = rep.concat(toks.slice(1));
    }
    if (!toks.length) return { out: '', code: 0 };
    var cmd = toks[0], args = toks.slice(1);
    // 通配符展开
    args = args.reduce(function (acc, t) { return acc.concat(expandGlob(t)); }, []);
    var fn = CMD[cmd] || BUILTIN[cmd];
    var out;
    if (!fn) out = cmd + ': 未找到命令\n';
    else {
      try { out = fn(args, { stdin: localIn || '' }); }
      catch (e) { out = cmd + ': 执行出错: ' + e.message + '\n'; }
    }
    out = out == null ? '' : String(out);
    if (outFile) {
      var abs = normalize(S.cwd, outFile), po = parentOf(abs);
      if (isDir(po.parent)) {
        var existing = po.parent.c[po.name];
        po.parent.c[po.name] = file((append && existing && existing.t === 'f' ? existing.d : '') + out, Date.now());
        out = '';
      } else out = outFile + ': 无法创建输出文件\n';
    }
    return { out: out, code: 0, control: /^\u0000[A-Z]+\u0000$/.test(out.trim()) ? out.trim() : null };
  }

  /* 执行一行（支持管道、; && ||） */
  function runLine(line) {
    var results = [];
    // 按 ; && || 拆分（简单实现：按 ; 拆，&&/|| 依前一结果决策）
    var chain = line.split(';');
    chain.forEach(function (part) {
      part = part.trim(); if (!part) return;
      var ors = part.split('||');
      ors.forEach(function (orPart) {
        orPart = orPart.trim(); if (!orPart) return;
        var ands = orPart.split('&&');
        var lastOk = true;
        ands.forEach(function (andPart) {
          andPart = andPart.trim(); if (!andPart) return;
          var r = runPipe(andPart);
          results.push(r);
          lastOk = r.code === 0 && !r.control;
        });
      });
    });
    return results;
  }
  function runPipe(part) {
    var segs = part.split('|'), stdin = '', last = { out: '', code: 0 };
    segs.forEach(function (s) { last = runSegment(s, stdin); stdin = last.out; });
    return last;
  }

  /* ---------------- 终端 UI ---------------- */
  var THEMES = {
    terminus: { bg: '#0c0c0c', fg: '#d8d8d8', accent: '#4ec9b0', name: 'Terminus' },
    ubuntu: { bg: '#300a24', fg: '#e8e0c0', accent: '#e95420', name: 'Ubuntu' },
    solarized: { bg: '#002b36', fg: '#93a1a1', accent: '#b58900', name: 'Solarized' },
    classic: { bg: '#000000', fg: '#33ff33', accent: '#33ff33', name: '经典绿' }
  };

  function mount(body, api) {
    load();
    var theme = 'terminus';
    try { theme = localStorage.getItem('lingux_theme') || 'terminus'; } catch (e) {}
    if (!THEMES[theme]) theme = 'terminus';

    body.innerHTML =
      '<div class="lx-app">' +
        '<div class="lx-bar">' +
          '<span class="lx-dots"><i></i><i></i><i></i></span>' +
          '<span class="lx-bartitle">' + mdl2('code', 14) + '  user@lingux — bash</span>' +
          '<span class="lx-spacer"></span>' +
          '<div class="lx-theme">' + Object.keys(THEMES).map(function (k) { return '<button data-theme="' + k + '" title="' + THEMES[k].name + '">' + THEMES[k].name + '</button>'; }).join('') + '</div>' +
          '<button class="lx-tb" data-act="clear" title="清屏 (Ctrl+L)">' + mdl2('delete', 14) + '</button>' +
          '<button class="lx-tb" data-act="help" title="帮助">' + mdl2('help', 14) + '</button>' +
        '</div>' +
        '<div class="lx-screen">' +
          '<div class="lx-out"></div>' +
          '<div class="lx-line"><span class="lx-prompt"></span><input class="lx-input" spellcheck="false" autocomplete="off" autocapitalize="off"></div>' +
        '</div>' +
      '</div>';
    var root = q('.lx-app', body), screen = q('.lx-screen', body), out = q('.lx-out', body);
    var promptEl = q('.lx-prompt', body), input = q('.lx-input', body);

    function applyTheme() {
      var t = THEMES[theme];
      root.style.background = t.bg; root.style.color = t.fg;
      root.style.setProperty('--lx-accent', t.accent);
      qa('[data-theme]', body).forEach(function (b) { b.classList.toggle('on', b.dataset.theme === theme); });
      try { localStorage.setItem('lingux_theme', theme); } catch (e) {}
    }
    function colorize(text) {
      // 极简 ANSI 色块渲染（neofetch 用的色条）
      return esc(text).replace(/\u001b\[(\d+)m/g, function (m, code) {
        var map = { 31: '#e06c75', 32: '#98c379', 33: '#e5c07b', 34: '#61afef', 35: '#c678dd', 36: '#56b6c2' };
        return map[code] ? '<span style="color:' + map[code] + '">' : '';
      }).replace(/\u001b\[0m/g, '</span>');
    }
    function append(text, isPrompt) {
      var d = document.createElement('div');
      d.className = 'lx-row' + (isPrompt ? ' cmd' : '');
      d.innerHTML = colorize(text == null ? '' : text).replace(/\n/g, '<br>');
      out.appendChild(d);
      screen.scrollTop = screen.scrollHeight;
      while (out.childNodes.length > 400) out.removeChild(out.firstChild);
    }
    function refreshPrompt() { promptEl.textContent = esc(promptStr()); }

    function execute(line) {
      append(promptStr() + ' ' + line, true);
      if (line.trim()) { S.hist.push(line); if (S.hist.length > 200) S.hist.shift(); S.histIdx = S.hist.length; save(); }
      var rs = runLine(line);
      rs.forEach(function (r) {
        var c = r.control;
        if (c === '\u0000CLEAR\u0000') { out.innerHTML = ''; return; }
        if (c === '\u0000EXIT\u0000') { Shell.toast('Lingux', '输入 exit 仅结束当前会话；关闭窗口即可退出。', 'code'); return; }
        if (c === '\u0000REBOOT\u0000') { api.close(); setTimeout(function () { WM.open('linux'); }, 200); return; }
        if (r.out) append(r.out.replace(/\n$/, ''));
      });
      refreshPrompt();
    }

    /* 开机引导日志 */
    var bootLines = [
      '[    0.000000] Linux version 2.0-lingux (builder@lingux) (gcc 11.2.0) #1 SMP',
      '[    0.000124] CPU: Virtual CPU @ 2.90GHz',
      '[    0.000980] Memory: 16384M available',
      '[    0.104321] VFS: mounted rootfs on / (readonly -> rw)',
      '[    0.230017] devtmpfs: mounted',
      '[    0.410288] systemd[1]: Welcome to Lingux 2.0 (toy)!',
      ''
    ];
    var bi = 0;
    function bootStep() {
      if (bi < bootLines.length) { append(bootLines[bi++]); setTimeout(bootStep, 90); }
      else {
        var motd = nodeAt('/etc/motd'); if (motd && motd.t === 'f') append(motd.d.replace(/\n$/, ''));
        refreshPrompt(); input.focus();
      }
    }
    applyTheme();
    append('Lingux 2.0 (toy) · 浏览器内的交互式 Linux 环境');
    append('输入 help 查看命令，neofetch 显示系统信息，clear 清屏。');
    append('');
    bootStep();

    /* 事件 */
    on(body, 'click', '[data-theme]', function (e, el) { theme = el.dataset.theme; applyTheme(); Shell.toast('Lingux', '主题已切换为 ' + THEMES[theme].name, 'code'); });
    on(body, 'click', '[data-act]', function (e, el) {
      var a = el.dataset.act;
      if (a === 'clear') out.innerHTML = '';
      else if (a === 'help') { append(promptStr() + ' help', true); var h = CMD.help([], {}); append(h.replace(/\n$/, '')); }
    });
    on(screen, 'mousedown', function (e) { if (window.getSelection && String(window.getSelection())) return; setTimeout(function () { input.focus(); }, 0); });
    input.addEventListener('keydown', function (e) {
      e.stopPropagation();
      if (e.key === 'Enter') { var v = input.value; input.value = ''; execute(v); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); if (S.histIdx > 0) { S.histIdx--; input.value = S.hist[S.histIdx] || ''; } }
      else if (e.key === 'ArrowDown') { e.preventDefault(); if (S.histIdx < S.hist.length - 1) { S.histIdx++; input.value = S.hist[S.histIdx] || ''; } else { S.histIdx = S.hist.length; input.value = ''; } }
      else if (e.key === 'Tab') {
        e.preventDefault();
        var val = input.value, toks = tokenize(val), last = toks[toks.length - 1] || '';
        if (toks.length <= 1) {
          var cmds = Object.keys(CMD).concat(Object.keys(BUILTIN)).filter(function (v, i, a) { return a.indexOf(v) === i; });
          var hit = cmds.filter(function (c) { return c.indexOf(last) === 0; });
          if (hit.length === 1) input.value = hit[0] + ' ';
          else if (hit.length > 1) append(hit.join('  '));
        } else {
          var abs = normalize(S.cwd, last), po = parentOf(abs);
          if (isDir(po.parent)) {
            var names = Object.keys(po.parent.c).filter(function (n) { return n.indexOf(po.name) === 0; });
            if (names.length === 1) input.value = val.slice(0, val.lastIndexOf(last)) + (last.indexOf('/') >= 0 ? last.slice(0, last.lastIndexOf('/') + 1) : '') + names[0] + (po.parent.c[names[0]].t === 'd' ? '/' : ' ');
            else if (names.length > 1) append(names.join('  '));
          }
        }
      }
      else if (e.ctrlKey && e.key.toLowerCase() === 'l') { e.preventDefault(); out.innerHTML = ''; }
      else if (e.ctrlKey && e.key.toLowerCase() === 'c') { e.preventDefault(); append(promptStr() + ' ' + input.value + '^C'); input.value = ''; }
    });
    onBodyClose(body, function () { save(); });
    api.setTitle('Lingux Terminal');
  }

  window.Lingux = { mount: mount, THEMES: THEMES, reset: function () { try { localStorage.removeItem(LSKEY); } catch (e) {} load(); } };

  if (window.APPS) {
    APPS.linux = {
      title: 'Lingux 终端', ic: 'code', w: 860, h: 560, cls: 'app-linux', single: true,
      render: function (body, api) { window.Lingux.mount(body, api); }
    };
  }
})();
