/* ===========================================================
   OSSim 内核 · term.js —— 终端（界面 + 解析 + 执行）
   命令表在 term-posix.js（bash/zsh）、term-win.js（cmd/powershell）、term-apps.js（nano/vim/top/less）

   const t = OSSim.Term.create(container, {
     fs, dialect: 'bash'|'zsh'|'cmd'|'powershell', lang: 'zh'|'en'（默认 zsh=en，其余 zh）,
     user, host, cwd, banner, env: {}, aliases: {},
     sys: { os, kernel, arch, hostname, cpu, memory, uptime(), processes(), kill(x), open(target, opts),
            edit(path), power(action), neofetch: { logo:[行], color, info:{键:值} } },
     commands: { name(args, io, term) { ... return 退出码 } },   // 额外/覆盖命令（大小写按方言）
     prompt: term => string,                                    // 可选，自定义提示符（可含 ANSI）
     onExit(), onTitle(title), onCwd(cwd)
   });
   t.el  t.focus()  t.blur()  t.write(ansi)  t.writeln(s)  t.exec(line) → Promise<退出码>  t.clear()  t.dispose()
   t.cwd  t.env  t.cols  t.rows  t.history  t.setTheme({ fg, bg })

   命令函数的 io：
     io.out(s) io.err(s) io.stdin(字符串或 null) io.args io.cwd(读) io.setCwd(p) io.env io.fs io.sys io.term
     io.aborted io.sleep(ms) io.readLine(提示, { hidden }) io.fullscreen() io.run(子命令行, { capture }) io.cols io.lang io.dialect
     io.resolve(p) io.color(名字, 文本) io.fmtErr(code, path, cmd)
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  const { esc } = OSSim.u;
  const Term = OSSim.Term = OSSim.Term || {};
  Term.posix = Term.posix || {};
  Term.win = Term.win || {};
  Term.ps = Term.ps || {};
  Term.apps = Term.apps || {};
  delete Term.stub;

  /* ================= 字符宽度 ================= */
  function charW(c) {
    const cp = c.codePointAt(0);
    if (cp < 0x1100) return 1;
    if ((cp >= 0x1100 && cp <= 0x115f) || (cp >= 0x2e80 && cp <= 0xa4cf) || (cp >= 0xac00 && cp <= 0xd7a3) ||
      (cp >= 0xf900 && cp <= 0xfaff) || (cp >= 0xfe30 && cp <= 0xfe4f) || (cp >= 0xff00 && cp <= 0xff60) ||
      (cp >= 0xffe0 && cp <= 0xffe6) || (cp >= 0x1f300 && cp <= 0x1faff) || (cp >= 0x20000 && cp <= 0x3fffd)) return 2;
    return 1;
  }
  function strW(s) { s = String(s).replace(/\x1b\[[0-9;]*m/g, ''); let w = 0; for (const c of s) w += charW(c); return w; }
  function padR(s, n) { return s + ' '.repeat(Math.max(0, n - strW(s))); }
  function padL(s, n) { return ' '.repeat(Math.max(0, n - strW(s))) + s; }
  Term.strW = strW; Term.padR = padR; Term.padL = padL;

  /* ================= ANSI → HTML ================= */
  const NAMES = ['black', 'red', 'green', 'yellow', 'blue', 'magenta', 'cyan', 'white'];
  const BG_DEF = { black: '#000', red: '#c50f1f', green: '#13a10e', yellow: '#c19c00', blue: '#0037da', magenta: '#881798', cyan: '#3a96dd', white: '#ccc',
    bblack: '#767676', bred: '#e74856', bgreen: '#16c60c', byellow: '#f9f1a5', bblue: '#3b78ff', bmagenta: '#b4009e', bcyan: '#61d6d6', bwhite: '#f2f2f2' };
  function ansiToHtml(s, st) {
    let html = '';
    const parts = String(s).split(/(\x1b\[[0-9;]*m)/);
    for (const part of parts) {
      const m = /^\x1b\[([0-9;]*)m$/.exec(part);
      if (m) {
        const codes = (m[1] || '0').split(';').map(Number);
        for (let i = 0; i < codes.length; i++) {
          const c = codes[i];
          if (c === 0) { st.fg = st.bg = null; st.b = st.d = st.u = st.i = false; }
          else if (c === 1) st.b = true; else if (c === 2) st.d = true; else if (c === 4) st.u = true; else if (c === 7) st.i = true;
          else if (c === 22) st.b = st.d = false; else if (c === 24) st.u = false; else if (c === 27) st.i = false;
          else if (c >= 30 && c <= 37) st.fg = NAMES[c - 30]; else if (c === 39) st.fg = null;
          else if (c >= 90 && c <= 97) st.fg = 'bright-' + NAMES[c - 90];
          else if (c >= 40 && c <= 47) st.bg = NAMES[c - 40]; else if (c === 49) st.bg = null;
          else if (c >= 100 && c <= 107) st.bg = 'bright-' + NAMES[c - 100];
          else if (c === 38 && codes[i + 1] === 2) { st.fg = 'rgb(' + codes.slice(i + 2, i + 5).join(',') + ')'; i += 4; }
          else if (c === 48 && codes[i + 1] === 2) { st.bg = 'rgb(' + codes.slice(i + 2, i + 5).join(',') + ')'; i += 4; }
        }
        continue;
      }
      if (!part) continue;
      const cls = [], style = [];
      let fg = st.fg, bg = st.bg;
      if (st.i) { const t = fg; fg = bg || '__bg'; bg = t || '__fg'; }
      if (fg) { if (fg === '__bg') style.push('color:var(--t-bg,var(--t-bg-auto,#000))'); else if (fg.indexOf('rgb') === 0) style.push('color:' + fg); else cls.push('c-' + fg); }
      if (bg) {
        if (bg === '__fg') style.push('background:var(--t-fg,var(--t-fg-auto,#ccc))');
        else if (bg.indexOf('rgb') === 0) style.push('background:' + bg);
        else { const key = bg.indexOf('bright-') === 0 ? 'b' + bg.slice(7) : bg; style.push('background:var(--t-' + key + ',' + BG_DEF[key] + ')'); }
      }
      if (st.b) cls.push('c-bold'); if (st.d) cls.push('c-dim'); if (st.u) cls.push('c-underline');
      const t = esc(part);
      html += (cls.length || style.length) ? '<span' + (cls.length ? ' class="' + cls.join(' ') + '"' : '') + (style.length ? ' style="' + style.join(';') + '"' : '') + '>' + t + '</span>' : t;
    }
    return html;
  }
  Term.ansiToHtml = (s) => ansiToHtml(s, {});
  const C = (code, s) => '\x1b[' + code + 'm' + s + '\x1b[0m';
  const COLOR = { black: 30, red: 31, green: 32, yellow: 33, blue: 34, magenta: 35, cyan: 36, white: 37, bold: 1, dim: 2,
    'bright-black': 90, 'bright-red': 91, 'bright-green': 92, 'bright-yellow': 93, 'bright-blue': 94, 'bright-magenta': 95, 'bright-cyan': 96, 'bright-white': 97 };
  Term.color = (name, s) => C(String(name).split(' ').map(n => COLOR[n] || 0).join(';'), s);

  /* ================= 词法分析 =================
     返回 tokens：{ t:'w', parts:[{s, q:''|'s'|'d'}] } 或 { t:'op', v } */
  function tokenize(line, o) {
    const esc = o.escape; // '\\' | '`' | null
    const out = [];
    let cur = null;
    const word = () => { if (!cur) { cur = { t: 'w', parts: [] }; } return cur; };
    const push = (s, q) => { const w = word(); const last = w.parts[w.parts.length - 1]; if (last && last.q === q) last.s += s; else w.parts.push({ s, q }); };
    const end = () => { if (cur) { out.push(cur); cur = null; } };
    const OPS = o.ops;
    let i = 0;
    while (i < line.length) {
      const c = line[i];
      if (c === ' ' || c === '\t') { end(); i++; continue; }
      if (esc && c === esc && i + 1 < line.length) { push(line[i + 1], 'e'); i += 2; continue; }
      if (c === "'" && o.single) {
        const j = line.indexOf("'", i + 1);
        if (j < 0) { push(line.slice(i + 1), 's'); i = line.length; } else { push(line.slice(i + 1, j), 's'); word(); i = j + 1; }
        continue;
      }
      if (c === '"') {
        let j = i + 1, s = '';
        while (j < line.length && line[j] !== '"') {
          if (esc && line[j] === esc && j + 1 < line.length && (esc === '`' || '"\\$`'.indexOf(line[j + 1]) >= 0)) { s += (esc === '\\' ? '' : '') + line[j + 1]; if (esc === '\\' && line[j + 1] === '$') s = s.slice(0, -1) + '\u0000$'; j += 2; continue; }
          s += line[j]; j++;
        }
        push(s, 'd'); word(); i = j + 1; continue;
      }
      if (o.posix && c === '$' && line[i + 1] === '(') {
        // $( ... ) 命令替换，按括号配对
        let d = 0, j = i + 1;
        for (; j < line.length; j++) { if (line[j] === '(') d++; else if (line[j] === ')') { d--; if (d === 0) break; } }
        push(line.slice(i, j + 1), 'c'); i = j + 1; continue;
      }
      if (o.posix && c === '`') {
        const j = line.indexOf('`', i + 1);
        const inner = j < 0 ? line.slice(i + 1) : line.slice(i + 1, j);
        push('$(' + inner + ')', 'c'); i = j < 0 ? line.length : j + 1; continue;
      }
      let op = null;
      for (const p of OPS) if (line.startsWith(p, i)) { op = p; break; }
      if (op && !(op[0] === '2' && cur) && !(op === '&' && cur && /=$/.test(cur.parts.map(x => x.s).join('')))) {
        end(); out.push({ t: 'op', v: op }); i += op.length; continue;
      }
      push(c, ''); i++;
    }
    end();
    return out;
  }
  const POSIX_OPS = ['2>&1', '&>>', '&>', '2>>', '2>', '>>', '||', '&&', '>', '<', '|', ';', '&'];
  const WIN_OPS = ['2>&1', '2>>', '2>', '>>', '||', '&&', '>', '<', '|', '&'];
  const PS_OPS = ['2>&1', '2>>', '2>', '>>', '||', '&&', '>', '|', ';'];

  /* 语法：list = pipeline (('&&'|'||'|';'|'&') pipeline)*；pipeline = cmd ('|' cmd)* */
  function parse(tokens) {
    const list = [];
    let pl = { cmds: [], conn: null }, cmd = { words: [], redirs: [] };
    const flushCmd = () => { if (cmd.words.length || cmd.redirs.length) pl.cmds.push(cmd); cmd = { words: [], redirs: [] }; };
    const flushPl = (conn) => { flushCmd(); if (pl.cmds.length) { pl.conn = conn; list.push(pl); } pl = { cmds: [], conn: null }; };
    for (let i = 0; i < tokens.length; i++) {
      const tk = tokens[i];
      if (tk.t === 'w') { cmd.words.push(tk); continue; }
      const v = tk.v;
      if (v === '|') { flushCmd(); continue; }
      if (v === '&&' || v === '||' || v === ';' || v === '&') { flushPl(v === '&' ? ';' : v); continue; }
      if (v === '2>&1') { cmd.redirs.push({ op: '2>&1' }); continue; }
      const target = tokens[i + 1];
      if (!target || target.t !== 'w') throw new SyntaxError(v);
      cmd.redirs.push({ op: v, target }); i++;
    }
    flushPl(null);
    return list;
  }

  /* ================= 通配符 ================= */
  function globToRe(g, ci) {
    let re = '^';
    for (let i = 0; i < g.length; i++) {
      const c = g[i];
      if (c === '*') re += '.*';
      else if (c === '?') re += '.';
      else if (c === '[') { const j = g.indexOf(']', i); if (j > i) { re += '[' + g.slice(i + 1, j).replace(/^!/, '^').replace(/\\/g, '\\\\') + ']'; i = j; } else re += '\\['; }
      else re += c.replace(/[.+^${}()|\\]/g, '\\$&');
    }
    return new RegExp(re + '$', ci ? 'i' : '');
  }
  Term.globToRe = globToRe;
  function expandGlob(fs, cwd, pat, win) {
    if (!fs || !/[*?[]/.test(pat)) return null;
    const sep = win ? /[\\/]/ : /\//;
    const abs = win ? /^[a-z]:/i.test(pat) || /^[\\/]/.test(pat) : pat[0] === '/';
    const segs = pat.split(sep);
    let bases = [abs ? (win ? '' : '/') : ''];
    let curDirs = [abs ? (win ? null : '/') : cwd];
    if (win && abs) { curDirs = [fs.norm(segs[0] + '\\')]; bases = [segs[0] + '\\']; segs.shift(); }
    else if (!win && abs) segs.shift();
    let results = curDirs.map((d, k) => ({ dir: d, shown: bases[k] }));
    for (let si = 0; si < segs.length; si++) {
      const sg = segs[si];
      const last = si === segs.length - 1;
      const next = [];
      for (const r of results) {
        if (!/[*?[]/.test(sg)) {
          const p = fs.norm(sg, r.dir);
          if (fs.exists(p)) next.push({ dir: p, shown: r.shown + sg + (last ? '' : (win ? '\\' : '/')) });
          continue;
        }
        let items; try { items = fs.list(r.dir, null, { hidden: sg[0] === '.' }); } catch (e) { continue; }
        const re = globToRe(sg, win);
        items.filter(s => re.test(s.name) && (last || s.isDir)).forEach(s => next.push({ dir: s.path, shown: r.shown + s.name + (last ? '' : (win ? '\\' : '/')) }));
      }
      results = next;
    }
    const out = results.map(r => r.shown).sort();
    return out.length ? out : null;
  }

  /* ================= 终端主体 ================= */
  function create(container, o) {
    o = Object.assign({}, o || {});
    const dialect = o.dialect || 'bash';
    const isWin = dialect === 'cmd' || dialect === 'powershell';
    const isPS = dialect === 'powershell';
    const lang = o.lang || (dialect === 'zsh' ? 'en' : 'zh');
    const fs = o.fs || null;
    const sys = Object.assign({
      os: isWin ? 'Microsoft Windows' : 'Linux', kernel: isWin ? '' : 'Linux 6.8.0-49-generic', arch: 'x86_64',
      hostname: o.host || 'localhost', cpu: 'Intel(R) Core(TM) i7-8550U CPU @ 1.80GHz', memory: 8 * 1024 ** 3,
      uptime: () => Math.floor(performance.now() / 1000) + 3600 * 2 + 17 * 60,
      processes: () => [], kill: () => false, open: () => false, edit: null, power: null
    }, o.sys || {});
    const startedAt = Date.now();

    const el = document.createElement('div');
    el.className = 'ossim-term t-' + dialect;
    container.appendChild(el);
    const out = document.createElement('div'); out.className = 't-out';
    const inLine = document.createElement('div'); inLine.className = 't-input-line';
    const hidden = document.createElement('textarea');
    hidden.className = 't-hidden-input';
    ['autocapitalize', 'autocomplete', 'autocorrect'].forEach(a => hidden.setAttribute(a, 'off'));
    hidden.spellcheck = false;
    el.appendChild(out); el.appendChild(inLine); el.appendChild(hidden);
    const measure = document.createElement('span');
    measure.style.cssText = 'position:absolute;visibility:hidden;white-space:pre;left:-9999px;top:0';
    measure.textContent = 'MMMMMMMMMM';
    el.appendChild(measure);

    const home = fs ? fs.home : (isWin ? 'C:\\' : '/');
    const env = Object.assign(isWin ? {
      USERNAME: o.user || 'user', USERPROFILE: home, HOMEDRIVE: home.slice(0, 2), HOMEPATH: home.slice(2), COMPUTERNAME: (sys.hostname || '').toUpperCase(),
      OS: 'Windows_NT', PATH: 'C:\\WINDOWS\\system32;C:\\WINDOWS;C:\\WINDOWS\\System32\\Wbem', PATHEXT: '.COM;.EXE;.BAT;.CMD;.VBS;.JS',
      PROMPT: '$P$G', SystemRoot: 'C:\\WINDOWS', windir: 'C:\\WINDOWS', TEMP: home + '\\Local Settings\\Temp', TMP: home + '\\Local Settings\\Temp',
      PROCESSOR_ARCHITECTURE: sys.arch === 'x86' ? 'x86' : 'AMD64', NUMBER_OF_PROCESSORS: '4', ComSpec: 'C:\\WINDOWS\\system32\\cmd.exe'
    } : {
      USER: o.user || 'user', LOGNAME: o.user || 'user', HOME: home, SHELL: dialect === 'zsh' ? '/bin/zsh' : '/bin/bash',
      PATH: dialect === 'zsh' ? '/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin' : '/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin:/usr/games:/usr/local/games:/snap/bin',
      PWD: o.cwd || home, LANG: lang === 'zh' ? 'zh_CN.UTF-8' : 'en_US.UTF-8', TERM: dialect === 'zsh' ? 'xterm-256color' : 'xterm-256color',
      HOSTNAME: sys.hostname, EDITOR: dialect === 'zsh' ? 'vim' : 'nano'
    }, o.env || {});
    const aliases = Object.assign({}, dialect === 'bash' ? { ll: 'ls -alF', la: 'ls -A', l: 'ls -CF' } : {}, o.aliases || {});

    const t = {
      el, dialect, lang, isWin, fs, sys, env, aliases,
      cwd: o.cwd || home, home, user: o.user || (isWin ? '用户' : 'user'), host: sys.hostname, root: false,
      history: [], lastCode: 0, cols: 80, rows: 24, startedAt,
      opts: o,
      focus() { if (fullscreen && fullscreen.focus) fullscreen.focus(); else hidden.focus({ preventScroll: true }); el.classList.remove('t-unfocused'); },
      blur() { hidden.blur(); },
      write(s) { writeOut(String(s)); },
      writeln(s) { writeOut(String(s == null ? '' : s) + '\n'); },
      clear() { out.innerHTML = ''; ansiState = {}; },
      exec: (line) => runInteractive(line),
      setCwd(p) { t.cwd = p; if (!isWin) env.PWD = p; o.onCwd && o.onCwd(p); },
      setTitle(s) { o.onTitle && o.onTitle(s); },
      setTheme(th) { if (th.fg) el.style.color = th.fg; if (th.bg) el.style.background = th.bg; },
      dispose() { disposed = true; ro && ro.disconnect(); el.remove(); },
      prompt: promptStr
    };
    let disposed = false;
    let ansiState = {};
    const MAX_NODES = 3000;

    function writeOut(s) {
      if (!s) return;
      const span = document.createElement('span');
      span.innerHTML = ansiToHtml(s, ansiState);
      out.appendChild(span);
      while (out.childNodes.length > MAX_NODES) out.removeChild(out.firstChild);
      scrollEnd();
    }
    function scrollEnd() { el.scrollTop = el.scrollHeight; }

    /* ---------- 尺寸 ---------- */
    let ro = null;
    function measureCols() {
      const cw = measure.getBoundingClientRect().width / 10 || 7.8;
      const s = (OSSim.screen && OSSim.screen.scale) || 1;
      const lh = parseFloat(getComputedStyle(el).lineHeight) || 17;
      const w = el.clientWidth - 12, hh = el.clientHeight - 8;
      t.cols = Math.max(20, Math.floor(w / (cw / s)));
      t.rows = Math.max(5, Math.floor(hh / lh));
      syncColors();
      if (fullscreen) { fullscreen.place && fullscreen.place(); fullscreen.onResize && fullscreen.onResize(); }
    }
    /* 反色 / 全屏程序的状态栏需要知道终端的前景和背景色 */
    function syncColors() {
      const cs = getComputedStyle(el);
      let bg = cs.backgroundColor;
      if (!bg || bg === 'transparent' || /rgba\(.*,\s*0\)$/.test(bg)) { let p = el.parentElement; while (p) { const b = getComputedStyle(p).backgroundColor; if (b && b !== 'transparent' && !/rgba\(.*,\s*0\)$/.test(b)) { bg = b; break; } p = p.parentElement; } }
      el.style.setProperty('--t-fg-auto', cs.color);
      el.style.setProperty('--t-bg-auto', bg || '#000');
    }
    t.syncColors = syncColors;
    if (window.ResizeObserver) { ro = new ResizeObserver(() => measureCols()); ro.observe(el); }
    setTimeout(measureCols, 0);

    /* ---------- 提示符 ---------- */
    function shortPath(p) {
      if (isWin) return p;
      const hm = t.root ? '/root' : home;
      if (p === hm) return '~';
      if (hm !== '/' && p.indexOf(hm + '/') === 0) return '~' + p.slice(hm.length);
      return p;
    }
    function promptStr() {
      if (o.prompt) return o.prompt(t);
      if (dialect === 'cmd') return expandPromptVar(env.PROMPT || '$P$G');
      if (isPS) return 'PS ' + fs.display(t.cwd) + '> ';
      if (dialect === 'zsh') {
        const sp = shortPath(t.cwd); const base = sp === '~' || sp === '/' ? sp : sp.split('/').pop();
        return (t.root ? 'root' : t.user) + '@' + t.host + ' ' + base + (t.root ? ' # ' : ' % ');
      }
      const u = t.root ? 'root' : t.user;
      return '\x1b[1;32m' + u + '@' + t.host + '\x1b[0m:\x1b[1;34m' + shortPath(t.cwd) + '\x1b[0m' + (t.root ? '# ' : '$ ');
    }
    function expandPromptVar(p) {
      return p.replace(/\$([PGNDTV_$])/gi, (m, c) => ({ P: fs ? fs.display(t.cwd) : t.cwd, G: '>', N: t.cwd[0], D: OSSim.u.fmtDate(new Date(), 'YYYY/MM/DD ddd'), T: OSSim.u.fmtDate(new Date(), 'HH:mm:ss.00'), V: 'Microsoft Windows', _: '\n', $: '$' })[c.toUpperCase()]);
    }

    /* ---------- 输入行 ---------- */
    let buf = '', cur = 0, hi = 0, mode = 'idle'; // idle | busy | read
    let readCb = null, readHidden = false, readPrompt = '';
    let fullscreen = null;
    let job = null;
    let tabCount = 0;

    function renderInput() {
      if (disposed) return;
      if (mode === 'busy' || fullscreen) { inLine.innerHTML = ''; return; }
      const p = mode === 'read' ? readPrompt : promptStr();
      const shown = mode === 'read' && readHidden ? '' : buf;
      const c = mode === 'read' && readHidden ? 0 : cur;
      const before = shown.slice(0, c), at = shown.slice(c, c + 1), after = shown.slice(c + 1);
      inLine.innerHTML = '<span class="t-prompt">' + ansiToHtml(p, {}) + '</span><span class="t-input">' + esc(before) +
        '<span class="t-caret">' + (at ? esc(at) : ' ') + '</span>' + esc(after) + '</span>';
      scrollEnd();
    }
    function insert(s) { buf = buf.slice(0, cur) + s + buf.slice(cur); cur += s.length; renderInput(); }

    hidden.addEventListener('compositionend', e => {
      const d = e.data; hidden.value = '';
      if (!d) return;
      if (fullscreen && fullscreen.onText) { fullscreen.onText(d); return; }
      if (mode !== 'busy') insert(d.replace(/\r?\n/g, ' '));
    });
    hidden.addEventListener('input', e => {
      if (e.isComposing) return;
      const v = hidden.value; hidden.value = '';
      if (!v) return;
      if (fullscreen && fullscreen.onText) { fullscreen.onText(v); return; }
      if (mode === 'busy') return;
      const lines = v.split(/\r?\n/);
      if (lines.length > 1 && mode === 'idle') {
        // 粘贴多行：逐行执行
        insert(lines[0]);
        const rest = lines.slice(1);
        submit().then(async () => { for (const l of rest) { if (!l.trim()) continue; buf = l; cur = l.length; await submit(); } });
        return;
      }
      insert(lines[0]);
    });
    hidden.addEventListener('keydown', e => {
      if (e.isComposing || e.keyCode === 229) return;
      if (fullscreen && fullscreen.onKey) { if (fullscreen.onKey(e) !== false) { e.preventDefault(); } return; }
      const k = e.key, ctrl = e.ctrlKey || e.metaKey;
      if (e.ctrlKey && (k === 'c' || k === 'C') && !String(window.getSelection())) {
        e.preventDefault();
        if (mode === 'busy' && job) { job.abort(); return; }
        if (mode === 'read' && readCb) { const cb = readCb; readCb = null; writeOut(readPrompt + (readHidden ? '' : buf) + '^C\n'); buf = ''; cur = 0; mode = 'busy'; cb(null); return; }
        writeOut(promptStr() + buf + '^C\n'); buf = ''; cur = 0; t.lastCode = 130; renderInput(); return;
      }
      if (mode === 'busy') { if (k.length === 1 || k === 'Enter') e.preventDefault(); return; }
      tabCount = k === 'Tab' ? tabCount + 1 : 0;
      if (k === 'Enter') { e.preventDefault(); submit(); return; }
      if (k === 'Backspace') { e.preventDefault(); if (cur > 0) { buf = buf.slice(0, cur - 1) + buf.slice(cur); cur--; renderInput(); } return; }
      if (k === 'Delete') { e.preventDefault(); if (cur < buf.length) { buf = buf.slice(0, cur) + buf.slice(cur + 1); renderInput(); } else if (ctrl) {} return; }
      if (k === 'ArrowLeft') { e.preventDefault(); if (cur > 0) cur--; renderInput(); return; }
      if (k === 'ArrowRight') { e.preventDefault(); if (cur < buf.length) cur++; renderInput(); return; }
      if (k === 'Home' || (ctrl && k === 'a')) { e.preventDefault(); cur = 0; renderInput(); return; }
      if (k === 'End' || (ctrl && k === 'e')) { e.preventDefault(); cur = buf.length; renderInput(); return; }
      if (ctrl && k === 'u') { e.preventDefault(); buf = buf.slice(cur); cur = 0; renderInput(); return; }
      if (ctrl && k === 'k') { e.preventDefault(); buf = buf.slice(0, cur); renderInput(); return; }
      if (ctrl && k === 'w') { e.preventDefault(); const m = /\S*\s*$/.exec(buf.slice(0, cur)); const n = m ? m[0].length : 0; buf = buf.slice(0, cur - n) + buf.slice(cur); cur -= n; renderInput(); return; }
      if (ctrl && k === 'l') { e.preventDefault(); t.clear(); renderInput(); return; }
      if (ctrl && k === 'd') { e.preventDefault(); if (!buf && mode === 'idle' && !isWin) { writeOut(promptStr() + '\n'); doExit(); } return; }
      if (mode === 'read') return;
      if (k === 'ArrowUp') { e.preventDefault(); if (hi > 0) { hi--; buf = t.history[hi]; cur = buf.length; renderInput(); } return; }
      if (k === 'ArrowDown') { e.preventDefault(); if (hi < t.history.length) { hi++; buf = t.history[hi] || ''; cur = buf.length; renderInput(); } return; }
      if (k === 'Tab') { e.preventDefault(); complete(); return; }
      if (k === 'Escape' && isWin) { e.preventDefault(); buf = ''; cur = 0; renderInput(); return; }
    });
    hidden.addEventListener('blur', () => el.classList.add('t-unfocused'));
    hidden.addEventListener('focus', () => el.classList.remove('t-unfocused'));
    el.addEventListener('pointerup', () => { if (!String(window.getSelection())) t.focus(); });
    el.addEventListener('paste', e => {
      if (document.activeElement === hidden) return;
      const s = (e.clipboardData || window.clipboardData).getData('text');
      if (s) { e.preventDefault(); t.focus(); if (mode !== 'busy') insert(s.split(/\r?\n/)[0]); }
    });

    async function submit() {
      if (mode === 'read') {
        const v = buf; buf = ''; cur = 0;
        writeOut(readPrompt + (readHidden ? '' : v) + '\n');
        const cb = readCb; readCb = null; mode = 'busy'; renderInput();
        cb && cb(v);
        return;
      }
      const line = buf; buf = ''; cur = 0;
      writeOut(promptStr() + line + '\n');
      if (line.trim()) {
        if (!/^\s/.test(line) && t.history[t.history.length - 1] !== line) t.history.push(line);
        if (t.history.length > 500) t.history.shift();
      }
      hi = t.history.length;
      await runInteractive(line);
    }

    async function runInteractive(line) {
      if (!line.trim()) { renderInput(); return 0; }
      mode = 'busy'; renderInput();
      let code = 0;
      try { code = await runLine(line, { interactive: true }); }
      catch (e) { writeOut(String(e && e.message || e) + '\n'); code = 1; }
      t.lastCode = code;
      if (disposed) return code;
      mode = 'idle';
      // 输出没有以换行结尾时补一行（zsh 会显示反色 %）
      const txt = out.lastChild ? out.lastChild.textContent : '';
      if (txt && !/\n$/.test(txt)) writeOut(dialect === 'zsh' ? '\x1b[7m%\x1b[0m\n' : '\n');
      if (dialect === 'cmd' && !t._echoOff) writeOut('\n');
      renderInput();
      return code;
    }

    function doExit() {
      if (t.root) { t.root = false; env.USER = t.user; return; }
      writeOut(isWin ? '' : 'exit\n');
      if (o.onExit) o.onExit(); else writeOut(lang === 'zh' ? '\n[进程已完成]\n' : '\n[Process completed]\n');
    }

    /* ---------- Tab 补全 ---------- */
    function commandNames() {
      const tbl = isPS ? Term.ps : isWin ? Term.win : Term.posix;
      const names = new Set(Object.keys(tbl).filter(n => !/^_/.test(n)).concat(Object.keys(o.commands || {}), Object.keys(aliases)));
      if (!isWin) Object.keys(Term.apps).forEach(n => names.add(n));
      return Array.from(names).sort();
    }
    function complete() {
      const before = buf.slice(0, cur);
      const m = /(?:^|[\s|;&<>])([^\s|;&<>]*)$/.exec(before);
      const word = m ? m[1] : '';
      const isCmd = !/\S\s/.test(before.replace(/^.*[|;&]\s*/, '')) && !/[\\/]/.test(word);
      let cands = [], base = '', prefix = word;
      if (isCmd && word) {
        cands = commandNames().filter(n => n.toLowerCase().indexOf(word.toLowerCase()) === 0).map(n => n + ' ');
      } else if (fs) {
        const unq = word.replace(/^["']/, '');
        const sepIdx = Math.max(unq.lastIndexOf('/'), isWin ? unq.lastIndexOf('\\') : -1);
        const dirPart = sepIdx >= 0 ? unq.slice(0, sepIdx + 1) : '';
        prefix = unq.slice(sepIdx + 1);
        base = word.slice(0, word.length - prefix.length);
        let dirAbs;
        try { dirAbs = fs.norm(dirPart || '.', t.cwd); } catch (e) { return; }
        let items = [];
        try { items = fs.list(dirAbs, null, { hidden: prefix[0] === '.' }); } catch (e) { return; }
        cands = items.filter(s => (isWin ? s.name.toLowerCase().indexOf(prefix.toLowerCase()) === 0 : s.name.indexOf(prefix) === 0))
          .map(s => (/\s/.test(s.name) && !isWin ? s.name.replace(/ /g, '\\ ') : s.name) + (s.isDir ? (isWin ? '\\' : '/') : ' '));
        if (isWin && cands.length && /\s/.test(cands[0])) cands = cands.map(c => c);
      }
      if (!cands.length) return;
      if (cands.length === 1) { const add = cands[0].slice(prefix.length); insert(add); return; }
      let common = cands[0];
      cands.forEach(c => { let i = 0; while (i < common.length && i < c.length && (isWin ? common[i].toLowerCase() === c[i].toLowerCase() : common[i] === c[i])) i++; common = common.slice(0, i); });
      if (common.length > prefix.length) { insert(common.slice(prefix.length)); return; }
      if (isWin) { // cmd 循环补全
        const c = cands[(tabCount - 1) % cands.length];
        buf = buf.slice(0, cur - prefix.length) + c.trim() + buf.slice(cur); cur = cur - prefix.length + c.trim().length; renderInput(); return;
      }
      if (tabCount >= 2 || dialect === 'zsh') {
        writeOut(promptStr() + buf + '\n' + columns(cands.map(c => c.trim())) );
        renderInput();
      }
    }
    function columns(items, colorFn) {
      if (!items.length) return '';
      const w = Math.max(...items.map(strW)) + 2;
      const ncol = Math.max(1, Math.floor(t.cols / w));
      const nrow = Math.ceil(items.length / ncol);
      let s = '';
      for (let r = 0; r < nrow; r++) {
        let line = '';
        for (let c = 0; c < ncol; c++) {
          const i = c * nrow + r; if (i >= items.length) break;
          const it = items[i];
          const shown = colorFn ? colorFn(it, i) : it;
          line += (c === ncol - 1 || (c + 1) * nrow + r >= items.length) ? shown : shown + ' '.repeat(w - strW(it));
        }
        s += line + '\n';
      }
      return s;
    }
    t.columns = columns;

    /* ---------- 读一行（sudo 密码、read 命令） ---------- */
    function readLine(prompt, ro) {
      return new Promise(res => {
        readPrompt = prompt || ''; readHidden = !!(ro && ro.hidden);
        // 已输出的提示要从输出区挪到输入行：去掉 out 尾部相同文本不做，直接用 prompt
        mode = 'read'; buf = ''; cur = 0; readCb = res; renderInput();
      });
    }

    /* ---------- 全屏程序（nano/vim/top/less） ---------- */
    function openFullscreen() {
      const layer = document.createElement('div');
      layer.className = 't-full';
      layer.style.cssText = 'position:absolute;left:0;right:0;z-index:3;background:inherit;overflow:hidden;';
      el.appendChild(layer);
      el.classList.add('t-has-full');
      const savedScroll = el.scrollTop;
      const prevOverflow = el.style.overflowY;
      el.style.overflowY = 'hidden';
      const place = () => { layer.style.top = el.scrollTop + 'px'; layer.style.height = el.clientHeight + 'px'; };
      place();
      const fsObj = {
        el: layer, onKey: null, onText: null, focus: null, onResize: null, place,
        exit() {
          layer.remove(); el.classList.remove('t-has-full'); fullscreen = null; el.style.overflowY = prevOverflow; el.scrollTop = savedScroll;
          setTimeout(() => t.focus(), 0);
        }
      };
      fullscreen = fsObj;
      return fsObj;
    }

    /* ---------- 解析 + 执行 ---------- */
    const tokOpts = isPS ? { escape: '`', single: true, ops: PS_OPS, posix: false }
      : isWin ? { escape: '^', single: false, ops: WIN_OPS, posix: false }
      : { escape: '\\', single: true, ops: POSIX_OPS, posix: true };

    function newJob() {
      const j = { aborted: false, timers: new Set(), waiters: new Set() };
      j.abort = () => { j.aborted = true; j.timers.forEach(clearTimeout); j.waiters.forEach(fn => fn()); };
      return j;
    }

    async function runLine(line, ctx) {
      ctx = ctx || {};
      if (dialect === 'cmd') line = preprocessCmd(line);
      let tokens;
      try { tokens = tokenize(line, tokOpts); }
      catch (e) { writeOut(syntaxErr()); return 2; }
      let list;
      try { list = parse(tokens); }
      catch (e) { writeOut(syntaxErr(e.message)); return 2; }
      const myJob = ctx.job || newJob();
      if (!ctx.job) job = myJob;
      let code = t.lastCode;
      for (let i = 0; i < list.length; i++) {
        const pl = list[i];
        const prevConn = i > 0 ? list[i - 1].conn : null;
        if (prevConn === '&&' && code !== 0) continue;
        if (prevConn === '||' && code === 0) continue;
        if (myJob.aborted) break;
        code = await runPipeline(pl, myJob, ctx);
        t.lastCode = code;
        if (myJob.aborted) { if (ctx.interactive && !myJob.handled) writeOut('^C\n'); code = 130; break; }
      }
      if (!ctx.job) job = null;
      return code;
    }
    function syntaxErr(tok) {
      if (dialect === 'cmd') return '此时不应有 ' + (tok || '') + '。\n';
      if (isPS) return lang === 'zh' ? '表达式或语句中包含意外的标记“' + (tok || '') + '”。\n' : 'Unexpected token \'' + (tok || '') + '\'.\n';
      if (dialect === 'zsh') return 'zsh: parse error near `' + (tok || '\\n') + "'\n";
      return 'bash: 未预期的记号 “' + (tok || 'newline') + '” 附近有语法错误\n';
    }
    function preprocessCmd(line) {
      // cd.. / cd\ / dir/w / echo. 之类的写法
      return line.replace(/^(\s*)(cd|chdir|md|rd|dir|type)(?=[.\\/])/i, '$1$2 ').replace(/^(\s*)echo([.:])/i, '$1echo $2');
    }

    /* 单词展开：变量 / 命令替换 / ~ / 通配符 */
    async function expandWord(w, job, opts) {
      let s = '', globbable = true, hasGlobChar = false, quotedAny = false;
      for (let pi = 0; pi < w.parts.length; pi++) {
        const p = w.parts[pi];
        if (p.q === 's' || p.q === 'e') { s += p.s; quotedAny = true; if (/[*?[]/.test(p.s)) globbable = false; continue; }
        if (p.q === 'c') { s += (await captureSub(p.s.slice(2, -1), job)).replace(/\n+$/, ''); continue; }
        let v = p.s;
        if (!isWin && !isPS) {
          if (pi === 0 && p.q === '' && (v === '~' || v.indexOf('~/') === 0)) v = (t.root ? '/root' : home) + v.slice(1);
          v = v.replace(/\u0000\$/g, '\u0001').replace(/\$(\?|\$|#|[A-Za-z_][A-Za-z0-9_]*|\{[^}]*\})/g, (m, n) => {
            if (n === '?') return String(t.lastCode);
            if (n === '$') return '4242';
            if (n === '#') return '0';
            n = n.replace(/^\{|\}$/g, '');
            const dm = /^([A-Za-z_][A-Za-z0-9_]*):-(.*)$/.exec(n);
            if (dm) return env[dm[1]] != null && env[dm[1]] !== '' ? env[dm[1]] : dm[2];
            return env[n] != null ? env[n] : '';
          }).replace(/\u0001/g, '$');
        } else if (dialect === 'cmd') {
          v = v.replace(/%([^%\s]+)%/g, (m, n) => {
            const key = Object.keys(env).find(k => k.toLowerCase() === n.toLowerCase());
            if (key) return env[key];
            if (/^cd$/i.test(n)) return fs ? fs.display(t.cwd) : t.cwd;
            if (/^date$/i.test(n)) return OSSim.u.fmtDate(new Date(), 'YYYY/MM/DD ddd');
            if (/^time$/i.test(n)) return OSSim.u.fmtDate(new Date(), 'H:mm:ss.00');
            if (/^random$/i.test(n)) return String(Math.floor(Math.random() * 32768));
            if (/^errorlevel$/i.test(n)) return String(t.lastCode);
            return m;
          });
        } else if (isPS) {
          v = v.replace(/\$env:([A-Za-z_][A-Za-z0-9_]*)/gi, (m, n) => { const key = Object.keys(env).find(k => k.toLowerCase() === n.toLowerCase()); return key ? env[key] : ''; })
            .replace(/\$(HOME|PWD|true|false|null|PSVersionTable)\b/gi, (m, n) => ({ home: home, pwd: fs.display(t.cwd), true: 'True', false: 'False', null: '' })[n.toLowerCase()] != null ? ({ home: home, pwd: fs.display(t.cwd), true: 'True', false: 'False', null: '' })[n.toLowerCase()] : m);
        }
        if (p.q === 'd') { quotedAny = true; if (/[*?[]/.test(v)) globbable = false; }
        else if (/[*?[]/.test(v)) hasGlobChar = true;
        s += v;
      }
      if (opts && opts.noGlob) return [s];
      if (hasGlobChar && globbable && fs && !isPS) {
        const g = expandGlob(fs, t.cwd, s, isWin);
        if (g) return g;
      }
      if (!quotedAny && s === '' && !opts) return [];
      return [s];
    }
    async function captureSub(line, job) {
      const cap = { out: '', err: '' };
      await runLine(line, { job, capture: cap });
      return cap.out;
    }

    async function runPipeline(pl, myJob, ctx) {
      let stdin = null, code = 0;
      for (let ci = 0; ci < pl.cmds.length; ci++) {
        const last = ci === pl.cmds.length - 1;
        const cmd = pl.cmds[ci];
        const res = await runCommand(cmd, stdin, !last, myJob, ctx);
        code = res.code; stdin = res.out;
        if (myJob.aborted) break;
      }
      return code;
    }

    function resolve(p) { return fs ? fs.norm(p, t.cwd) : p; }

    async function runCommand(cmd, stdin, captureOut, myJob, ctx) {
      // 展开
      let argv = [];
      for (const w of cmd.words) argv.push(...await expandWord(w, myJob));
      // 变量赋值 FOO=bar
      const assigns = [];
      if (!isWin) while (argv.length && /^[A-Za-z_][A-Za-z0-9_]*=/.test(argv[0])) assigns.push(argv.shift());
      if (!argv.length) {
        assigns.forEach(a => { const i = a.indexOf('='); env[a.slice(0, i)] = a.slice(i + 1); });
        return { code: 0, out: captureOut ? '' : null };
      }
      // 别名
      if (aliases[argv[0]] && !cmd._aliased) {
        const toks = tokenize(aliases[argv[0]], tokOpts).filter(x => x.t === 'w');
        const ex = []; for (const w of toks) ex.push(...await expandWord(w, myJob));
        argv = ex.concat(argv.slice(1));
      }
      // 重定向
      let outFile = null, outAppend = false, errFile = null, errAppend = false, errToOut = false, allFile = null;
      for (const r of cmd.redirs) {
        if (r.op === '2>&1') { errToOut = true; continue; }
        const target = (await expandWord(r.target, myJob, { noGlob: true }))[0];
        if (r.op === '<') {
          try { stdin = fs.read(target, t.cwd); }
          catch (e) { writeOut(fmtErr(e.code || 'ENOENT', target, '')); return { code: 1, out: captureOut ? '' : null }; }
        } else if (r.op === '>' || r.op === '>>') { outFile = target; outAppend = r.op === '>>'; }
        else if (r.op === '2>' || r.op === '2>>') { errFile = target; errAppend = r.op === '2>>'; }
        else if (r.op === '&>' || r.op === '&>>') { outFile = target; outAppend = r.op === '&>>'; errToOut = true; allFile = true; }
      }
      const nullDev = p => p === '/dev/null' || (isWin && /^nul$/i.test(p)) || (isPS && /^\$null$/i.test(p));
      let outBuf = '', errBuf = '';
      const cap = ctx.capture;
      const toOut = s => {
        if (outFile || captureOut) { outBuf += s; return; }
        if (cap) { cap.out += s; return; }
        writeOut(s);
      };
      const toErr = s => {
        if (errToOut) return toOut(s);
        if (errFile) { errBuf += s; return; }
        if (cap) { cap.err += s; return; }
        writeOut(s);
      };
      const io = {
        args: argv.slice(1), argv, stdin, env, fs, sys, term: t, dialect, lang, isWin,
        get cwd() { return t.cwd; }, setCwd: p => t.setCwd(p),
        get cols() { return t.cols; }, get rows() { return t.rows; },
        get aborted() { return myJob.aborted; },
        out: s => toOut(String(s)), err: s => toErr(String(s)),
        outln: s => toOut(String(s == null ? '' : s) + '\n'),
        sleep: ms => new Promise((res, rej) => {
          if (myJob.aborted) return rej(abortErr());
          const tm = setTimeout(() => { myJob.timers.delete(tm); myJob.waiters.delete(w); res(); }, ms);
          const w = () => { clearTimeout(tm); rej(abortErr()); };
          myJob.timers.add(tm); myJob.waiters.add(w);
        }),
        readLine: (p, ro) => {
          if (stdin != null) { const lines = stdin.split('\n'); const l = lines.shift(); io.stdin = stdin = lines.join('\n'); return Promise.resolve(l); }
          return readLine(p, ro);
        },
        fullscreen: () => openFullscreen(),
        run: async (line, ro) => { if (ro && ro.capture) { const c = { out: '', err: '' }; const code = await runLine(line, { job: myJob, capture: c }); return { code, out: c.out, err: c.err }; } return runLine(line, { job: myJob, capture: cap || (captureOut || outFile ? { get out() { return outBuf; }, set out(v) { outBuf = v; }, err: '' } : null) }); },
        resolve, color: Term.color, columns, fmtErr: (code, p, c) => fmtErr(code, p, c), C,
        isTTY: !captureOut && !outFile && !cap,
        lastCode: t.lastCode,
        handled: () => { myJob.handled = true; }
      };
      // 查找命令
      let code = 0;
      const name = argv[0];
      const fn = lookup(name);
      if (assigns.length) assigns.forEach(a => { const i = a.indexOf('='); io.env = Object.assign({}, env, { [a.slice(0, i)]: a.slice(i + 1) }); });
      if (!fn) {
        toErr(notFound(name));
        code = 127;
      } else {
        try {
          const r = await fn(argv.slice(1), io, t);
          code = typeof r === 'number' ? r : 0;
        } catch (e) {
          if (e && e.__abort) code = 130;
          else if (e && e.code && fs && e instanceof OSSim.VFS.Error) { toErr(fmtErr(e.code, e.path, name)); code = 1; }
          else { console.error(e); toErr(name + ': ' + (e && e.message || e) + '\n'); code = 1; }
        }
      }
      // 写重定向文件
      try {
        if (outFile) { if (!nullDev(outFile)) fs.write(outFile, outBuf, { cwd: t.cwd, append: outAppend }); outBuf = ''; }
        if (errFile && !nullDev(errFile)) fs.write(errFile, errBuf, { cwd: t.cwd, append: errAppend });
      } catch (e) { writeOut(fmtErr(e.code || 'ENOENT', outFile || errFile, '')); code = 1; }
      return { code, out: captureOut ? outBuf : null };
    }
    function abortErr() { const e = new Error('aborted'); e.__abort = true; return e; }

    function lookup(name) {
      if (!name) return null;
      const extra = o.commands || {};
      if (isWin) {
        const low = name.toLowerCase().replace(/\.(exe|com|bat|cmd)$/, '');
        const k = Object.keys(extra).find(n => n.toLowerCase() === low);
        if (k) return extra[k];
        if (/^[a-z]:$/i.test(name) && fs && dialect === 'cmd') return Term.win._drive;
        const tbl = isPS ? Term.ps : Term.win;
        const k2 = Object.keys(tbl).find(n => n.toLowerCase() === low);
        if (k2) return tbl[k2];
        if (isPS) { const k3 = Object.keys(Term.win).find(n => n.toLowerCase() === low && Term.win[n].external); if (k3) return Term.win[k3]; }
        return null;
      }
      if (extra[name]) return extra[name];
      const pf = Term.posix[name];
      if (pf && name[0] !== '_' && (!pf.only || pf.only === dialect)) return pf;
      if (Term.apps[name]) return Term.apps[name];
      // ./script.sh 或 /bin/ls 之类
      if (fs && /\//.test(name)) {
        const base = name.split('/').pop();
        if (/^(\/usr)?\/s?bin\//.test(name) && Term.posix[base]) return Term.posix[base];
        const p = resolve(name);
        if (fs.isFile(p)) return Term.posix._script;
      }
      return null;
    }
    function notFound(name) {
      if (dialect === 'cmd') return "'" + name + "' 不是内部或外部命令，也不是可运行的程序\n或批处理文件。\n";
      if (isPS) return '\x1b[31m' + (lang === 'zh' ? '无法将“' + name + '”项识别为 cmdlet、函数、脚本文件或可运行程序的名称。请检查名称的拼写，如果包括路径，请确保路径正确，然后重试。' : 'The term \'' + name + '\' is not recognized as the name of a cmdlet, function, script file, or operable program.') + '\n所在位置 行:1 字符: ' + (name.length + 1) + '\n+ ' + name + ' <<<< \n    + CategoryInfo          : ObjectNotFound: (' + name + ':String) [], CommandNotFoundException\n    + FullyQualifiedErrorId : CommandNotFoundException\n\x1b[0m\n';
      if (dialect === 'zsh') return 'zsh: command not found: ' + name + '\n';
      if (fs && /\//.test(name)) return 'bash: ' + name + ': 没有那个文件或目录\n';
      return name + '：未找到命令\n';
    }
    /* 按方言格式化文件错误 */
    function fmtErr(code, p, cmd) {
      if (isWin) {
        if (isPS) return (lang === 'zh' ? '找不到路径“' + p + '”，因为该路径不存在。' : 'Cannot find path \'' + p + '\' because it does not exist.') + '\n';
        return ({ ENOENT: '系统找不到指定的文件。', ENOTDIR: '目录名称无效。', EISDIR: '拒绝访问。', EEXIST: '子目录或文件 ' + p + ' 已经存在。', ENOTEMPTY: '目录不是空的。', EINVAL: '参数错误。' }[code] || '系统找不到指定的路径。') + '\n';
      }
      const zh = lang === 'zh';
      const msg = ({
        ENOENT: zh ? '没有那个文件或目录' : 'No such file or directory',
        ENOTDIR: zh ? '不是目录' : 'Not a directory',
        EISDIR: zh ? '是一个目录' : 'Is a directory',
        EEXIST: zh ? '文件已存在' : 'File exists',
        ENOTEMPTY: zh ? '目录非空' : 'Directory not empty',
        EINVAL: zh ? '无效的参数' : 'Invalid argument',
        EACCES: zh ? '权限不够' : 'Permission denied'
      })[code] || code;
      return (cmd ? cmd + ': ' : '') + (zh && cmd ? '\'' + p + '\'' : p) + ': ' + msg + '\n';
    }
    t.fmtErr = fmtErr;
    t.runLine = (line, ctx) => runLine(line, ctx || {});

    /* ---------- 启动 ---------- */
    if (o.banner) writeOut(String(o.banner).replace(/\n?$/, '\n'));
    renderInput();
    return t;
  }

  Term.create = create;
  Term.tokenize = tokenize;
  Term.parse = parse;
})();
