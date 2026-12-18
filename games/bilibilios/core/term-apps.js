/* ===========================================================
   OSSim 内核 · term-apps.js —— 终端里的全屏程序：nano（mac 上是 pico）、vim/vi、top、less/more
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  const Term = OSSim.Term;
  const A = Term.apps;
  const { esc } = OSSim.u;
  const { strW, padR, padL } = Term;
  const zhOf = io => io.lang === 'zh';

  function loadFile(io, t, p) {
    if (!p) return { abs: null, text: '', isNew: true };
    const abs = io.fs.norm(p, t.cwd);
    const st = io.fs.stat(abs);
    if (st && st.isDir) return { abs, err: 'dir' };
    if (!st) return { abs, text: '', isNew: true };
    let text = io.fs.read(abs);
    if (/^data:/.test(text)) text = '[二进制数据]';
    return { abs, text, isNew: false };
  }
  function lineBox() {
    const d = document.createElement('div');
    d.style.cssText = 'white-space:pre;overflow:hidden;min-height:1.35em;line-height:inherit';
    return d;
  }

  /* ================= nano / pico ================= */
  A.nano = function (args, io, t) {
    const files = args.filter(a => a[0] !== '-' && a[0] !== '+');
    const zh = zhOf(io);
    const pico = io.dialect === 'zsh';
    const f = loadFile(io, t, files[0]);
    if (f.err === 'dir') { io.err((zh ? '"' + files[0] + '" 是一个目录' : '"' + files[0] + '" is a directory') + '\n'); return 1; }
    if (!io.isTTY) { io.err(zh ? '标准输入不是终端\n' : 'Too many errors from stdin\n'); return 1; }
    return new Promise(resolve => {
      const scr = io.fullscreen();
      const root = scr.el;
      root.style.display = 'flex'; root.style.flexDirection = 'column'; root.style.padding = '0';
      let name = f.abs ? f.abs.split('/').pop() : '';
      let modified = false;
      const top = lineBox(); top.className = 'c-inverse-bar';
      const ta = document.createElement('textarea');
      ta.spellcheck = false; ta.setAttribute('autocapitalize', 'off'); ta.setAttribute('autocomplete', 'off');
      ta.style.cssText = 'flex:1;resize:none;border:0;outline:0;background:transparent;color:inherit;font:inherit;line-height:inherit;padding:0 0 0 0;margin:0;white-space:pre;overflow:auto;caret-color:currentColor;tab-size:8';
      ta.value = f.text;
      const status = lineBox(); status.style.textAlign = 'center';
      const help1 = lineBox(), help2 = lineBox();
      root.append(top, ta, status, help1, help2);
      const inv = s => '<span style="background:currentColor"><span style="filter:invert(1);mix-blend-mode:difference">' + esc(s) + '</span></span>';
      const invBar = (el, s) => { el.innerHTML = '<span style="display:block;background:var(--t-fg,var(--t-fg-auto,#ddd));color:var(--t-bg,var(--t-bg-auto,#111))">' + esc(s) + '</span>'; };
      function drawTop() {
        const cols = t.cols;
        let s;
        if (pico) s = '  UW PICO 5.09' + ' '.repeat(Math.max(1, Math.floor(cols / 2 - 14 - strW('File: ' + (name || '')) / 2))) + (name ? 'File: ' + name : 'New Buffer');
        else s = '  GNU nano 7.2' + ' '.repeat(Math.max(1, Math.floor(cols / 2 - 14 - strW(name || (zh ? '新缓冲区' : 'New Buffer')) / 2))) + (name || (zh ? '新缓冲区' : 'New Buffer'));
        const right = modified ? (pico ? 'Modified  ' : (zh ? '已修改  ' : 'Modified  ')) : '';
        s = s + ' '.repeat(Math.max(1, cols - strW(s) - strW(right))) + right;
        invBar(top, s);
      }
      const keys = pico
        ? [['^G', 'Get Help'], ['^O', 'WriteOut'], ['^R', 'Read File'], ['^Y', 'Prev Pg'], ['^K', 'Cut Text'], ['^C', 'Cur Pos'], ['^X', 'Exit'], ['^J', 'Justify'], ['^W', 'Where is'], ['^V', 'Next Pg'], ['^U', 'UnCut Text'], ['^T', 'To Spell']]
        : zh ? [['^G', '帮助'], ['^O', '写入'], ['^W', '搜索'], ['^K', '剪切'], ['^T', '执行命令'], ['^C', '位置'], ['^X', '离开'], ['^R', '读档'], ['^\\', '替换'], ['^U', '粘贴'], ['^J', '对齐'], ['^/', '跳行']]
          : [['^G', 'Help'], ['^O', 'Write Out'], ['^W', 'Where Is'], ['^K', 'Cut'], ['^T', 'Execute'], ['^C', 'Location'], ['^X', 'Exit'], ['^R', 'Read File'], ['^\\', 'Replace'], ['^U', 'Paste'], ['^J', 'Justify'], ['^/', 'Go To Line']];
      function drawHelp(items) {
        items = items || keys;
        const half = Math.ceil(items.length / 2);
        const w = Math.max(10, Math.floor(t.cols / half));
        [help1, help2].forEach((el, r) => {
          el.innerHTML = items.slice(r * half, r * half + half).map(([k, d]) => '<span style="background:var(--t-fg,var(--t-fg-auto,#ddd));color:var(--t-bg,var(--t-bg-auto,#111))">' + esc(k) + '</span>' + esc(padR(' ' + d, w - strW(k)))).join('');
        });
      }
      function msg(s) { status.innerHTML = s ? '<span style="background:var(--t-fg,var(--t-fg-auto,#ddd));color:var(--t-bg,var(--t-bg-auto,#111))">' + esc('[ ' + s + ' ]') + '</span>' : ''; }
      const lines = () => ta.value.replace(/\n$/, '').split('\n').length;
      drawTop(); drawHelp();
      if (f.abs && !f.isNew) msg(zh && !pico ? '已读取 ' + lines() + ' 行' : 'Read ' + lines() + ' line' + (lines() > 1 ? 's' : ''));
      else if (f.abs) msg(zh && !pico ? '新文件' : 'New File');
      scr.onResize = () => { drawTop(); drawHelp(); };
      scr.focus = () => ta.focus({ preventScroll: true });
      scr.onKey = () => false; scr.onText = null;
      setTimeout(() => { ta.focus(); ta.setSelectionRange(0, 0); ta.scrollTop = 0; }, 0);
      ta.addEventListener('input', () => { if (!modified) { modified = true; drawTop(); } msg(''); });
      let cutBuf = '';
      let prompt = null; // { label, value, onDone }
      function ask(label, value, onDone, items) {
        prompt = { label, value: value || '', onDone };
        status.style.textAlign = 'left';
        const draw = () => { status.innerHTML = '<span style="display:block;background:var(--t-fg,var(--t-fg-auto,#ddd));color:var(--t-bg,var(--t-bg-auto,#111))">' + esc(padR(prompt.label + prompt.value, t.cols)) + '</span>'; };
        prompt.draw = draw; draw();
        if (items) drawHelp(items);
      }
      function endAsk() { prompt = null; status.style.textAlign = 'center'; status.innerHTML = ''; drawHelp(); ta.focus(); }
      function save(path, then) {
        try {
          const abs = io.fs.norm(path, t.cwd);
          io.fs.write(abs, ta.value);
          f.abs = abs; name = abs.split('/').pop(); modified = false; drawTop();
          msg(zh && !pico ? '已写入 ' + lines() + ' 行' : 'Wrote ' + lines() + ' line' + (lines() > 1 ? 's' : ''));
          then && then();
        } catch (e) { msg((zh && !pico ? '写入 ' : 'Error writing ') + path + (zh && !pico ? ' 时出错：没有那个文件或目录' : ': No such file or directory')); }
      }
      function quit() { scr.exit(); resolve(0); }
      ta.addEventListener('keydown', e => {
        if (prompt) {
          e.preventDefault();
          if (e.key === 'Enter') { const p = prompt; endAsk(); p.onDone(p.value); }
          else if (e.key === 'Escape' || (e.ctrlKey && (e.key === 'c' || e.key === 'C'))) { endAsk(); msg(zh && !pico ? '已取消' : 'Cancelled'); }
          else if (e.key === 'Backspace') { prompt.value = prompt.value.slice(0, -1); prompt.draw(); }
          else if (prompt.yn && /^[yYnN]$/.test(e.key)) { const p = prompt; endAsk(); p.onDone(e.key.toLowerCase()); }
          else if (e.key.length === 1 && !e.ctrlKey && !prompt.yn) { prompt.value += e.key; prompt.draw(); }
          return;
        }
        if (!e.ctrlKey) { if (e.key === 'Tab') { e.preventDefault(); document.execCommand ? document.execCommand('insertText', false, '\t') : null; } return; }
        const k = e.key.toLowerCase();
        const pos = ta.selectionStart;
        const before = ta.value.slice(0, pos);
        const ls = before.lastIndexOf('\n') + 1;
        if (k === 'x') {
          e.preventDefault();
          if (!modified) return quit();
          ask(pico ? 'Save modified buffer (ANSWERING "No" WILL DESTROY CHANGES) ? ' : (zh ? '保存修改后的缓冲区？ ' : 'Save modified buffer? '), '', ans => {
            if (ans === 'n') return quit();
            ask(pico ? 'File Name to write : ' : (zh ? '要写入的文件名: ' : 'File Name to Write: '), f.abs ? f.abs.split('/').pop() : '', p => { if (p) save(p, quit); });
          }, [['Y', zh && !pico ? '是' : 'Yes'], ['N', zh && !pico ? '否' : 'No'], ['^C', zh && !pico ? '取消' : 'Cancel']]);
          prompt.yn = true;
        } else if (k === 'o') {
          e.preventDefault();
          ask(pico ? 'File Name to write : ' : (zh ? '要写入的文件名: ' : 'File Name to Write: '), f.abs ? (f.abs.indexOf(t.cwd + '/') === 0 ? f.abs.slice(t.cwd.length + 1) : f.abs) : '', p => { if (p) save(p); });
        } else if (k === 'k') {
          e.preventDefault();
          let le = ta.value.indexOf('\n', pos); le = le < 0 ? ta.value.length : le + 1;
          cutBuf = ta.value.slice(ls, le);
          ta.value = ta.value.slice(0, ls) + ta.value.slice(le);
          ta.setSelectionRange(ls, ls); modified = true; drawTop();
        } else if (k === 'u') {
          e.preventDefault();
          if (!cutBuf) return;
          ta.value = ta.value.slice(0, ls) + cutBuf + ta.value.slice(ls);
          ta.setSelectionRange(ls + cutBuf.length, ls + cutBuf.length); modified = true; drawTop();
        } else if (k === 'c') {
          e.preventDefault();
          const ln = before.split('\n').length, col = pos - ls + 1, n = lines();
          const lineLen = (ta.value.slice(ls).split('\n')[0] || '').length + 1;
          msg(zh && !pico ? '第 ' + ln + '/' + n + ' 行 (' + Math.round(ln / n * 100) + '%)，第 ' + col + '/' + lineLen + ' 列 (' + Math.round(col / lineLen * 100) + '%)，第 ' + (pos + 1) + '/' + (ta.value.length + 1) + ' 个字符 (' + Math.round((pos + 1) / (ta.value.length + 1) * 100) + '%)'
            : 'line ' + ln + '/' + n + ' (' + Math.round(ln / n * 100) + '%), col ' + col + '/' + lineLen + ' (' + Math.round(col / lineLen * 100) + '%), char ' + (pos + 1) + '/' + (ta.value.length + 1) + ' (' + Math.round((pos + 1) / (ta.value.length + 1) * 100) + '%)');
        } else if (k === 'w' || k === 'f') {
          e.preventDefault();
          ask(zh && !pico ? '搜索: ' : 'Search: ', '', q => {
            if (!q) return;
            let i = ta.value.indexOf(q, pos + 1); if (i < 0) i = ta.value.indexOf(q);
            if (i < 0) msg((zh && !pico ? '没有找到 "' : '"') + q + (zh && !pico ? '"' : '" not found'));
            else { ta.focus(); ta.setSelectionRange(i, i); }
          });
        } else if (k === 'g') {
          e.preventDefault();
          msg(zh && !pico ? 'nano 帮助：^O 保存，^X 退出，^K 剪切行，^U 粘贴，^W 搜索，^C 显示位置' : 'Help: ^O save, ^X exit, ^K cut line, ^U paste, ^W search, ^C position');
        } else if (k === 'a') { e.preventDefault(); ta.setSelectionRange(ls, ls); }
        else if (k === 'e') { e.preventDefault(); let le = ta.value.indexOf('\n', pos); le = le < 0 ? ta.value.length : le; ta.setSelectionRange(le, le); }
        else if (k === 's' || k === 'r' || k === 't' || k === 'j' || k === '\\' || k === '/') { e.preventDefault(); msg(zh && !pico ? '该功能在模拟器中不可用' : 'Not available in this simulator'); }
      });
    });
  };
  A.pico = A.nano;

  /* ================= vim / vi ================= */
  A.vim = function (args, io, t) {
    const files = args.filter(a => a[0] !== '-' && a[0] !== '+');
    const zh = zhOf(io);
    if (args.includes('--version')) { io.out('VIM - Vi IMproved 9.1 (2024 Jan 02, compiled ' + (io.dialect === 'zsh' ? 'Oct 25 2024 07:23:31)\nmacOS version - arm64\n' : 'Apr 01 2025 20:12:31)\nIncluded patches: 1-16, 647, 678, 697\n')); return 0; }
    const f = loadFile(io, t, files[0]);
    if (!io.isTTY) { io.err('Vim: Warning: Output is not to a terminal\n'); }
    return new Promise(resolve => {
      const scr = io.fullscreen();
      const root = scr.el;
      const pre = document.createElement('div');
      pre.style.cssText = 'position:absolute;inset:0;padding:4px 6px;white-space:pre;overflow:hidden;line-height:inherit';
      root.appendChild(pre);
      let buf = f.err === 'dir' ? [''] : (f.text.replace(/\n$/, '') === '' && f.isNew ? [''] : f.text.replace(/\n$/, '').split('\n'));
      let r = 0, c = 0, top = 0, mode = 'normal', cmdline = '', msgS = '', msgErr = false, modified = false, pending = '', reg = null, regLine = false, numbers = false;
      let filePath = f.abs;
      const undo = [];
      const snap = () => { undo.push({ buf: buf.slice(), r, c }); if (undo.length > 100) undo.shift(); };
      const fname = () => filePath ? (filePath.indexOf(t.cwd + '/') === 0 ? filePath.slice(t.cwd.length + 1) : filePath) : '';
      if (f.err === 'dir') { msgS = '"' + files[0] + '" ' + (zh ? '是一个目录' : 'is a directory'); }
      else if (filePath) msgS = '"' + fname() + '" ' + (f.isNew ? (zh ? '[新]' : '[New]') : buf.length + 'L, ' + new TextEncoder().encode(f.text).length + 'B');
      const rows = () => Math.max(3, t.rows - 1);
      function clampC(insert) { const len = Array.from(buf[r]).length; c = Math.max(0, Math.min(c, insert ? len : Math.max(0, len - 1))); }
      function scroll() { if (r < top) top = r; if (r >= top + rows()) top = r - rows() + 1; }
      function draw() {
        scroll();
        let html = '';
        const nw = String(buf.length).length + 1;
        for (let i = 0; i < rows(); i++) {
          const li = top + i;
          if (li >= buf.length) { html += '<div><span class="c-bright-blue c-bold">~</span></div>'; continue; }
          const chars = Array.from(buf[li]);
          let line = numbers ? '<span class="c-yellow">' + esc(padL(String(li + 1), nw)) + ' </span>' : '';
          if (li === r) {
            for (let k = 0; k <= chars.length; k++) {
              const ch = chars[k] == null ? ' ' : chars[k];
              if (k === c && !(k === chars.length && chars.length && mode === 'normal')) line += '<span style="background:var(--t-fg,var(--t-fg-auto,#ddd));color:var(--t-bg,var(--t-bg-auto,#111))">' + esc(ch === '\t' ? ' ' : ch) + '</span>';
              else if (k < chars.length) line += esc(ch);
            }
          } else line += esc(buf[li]);
          html += '<div>' + (line || ' ') + '</div>';
        }
        let st;
        if (mode === 'command' || mode === 'search') st = esc((mode === 'search' ? '/' : ':') + cmdline) + '<span style="background:var(--t-fg,var(--t-fg-auto,#ddd))"> </span>';
        else if (mode === 'insert') st = '<span class="c-bold">' + (zh ? '-- 插入 --' : '-- INSERT --') + '</span>';
        else st = msgErr ? '<span style="background:var(--t-red,#c00);color:#fff">' + esc(msgS) + '</span>' : esc(msgS);
        const pos = (r + 1) + ',' + (c + 1);
        const pct = buf.length <= rows() ? (zh ? '全部' : 'All') : top === 0 ? (zh ? '顶端' : 'Top') : top + rows() >= buf.length ? (zh ? '底端' : 'Bot') : Math.round(top / (buf.length - rows()) * 100) + '%';
        html += '<div style="display:flex"><span style="flex:1;overflow:hidden">' + st + '</span><span style="width:18ch">' + esc(padR(pending + '  ' + pos, 14) + pct) + '</span></div>';
        pre.innerHTML = html;
      }
      function setMsg(s, err) { msgS = s; msgErr = !!err; }
      function wordMove(dir) {
        const flat = buf[r];
        const isW = ch => /[\w一-鿿]/.test(ch);
        if (dir > 0) {
          let i = c; const s = Array.from(flat);
          if (i < s.length && isW(s[i])) while (i < s.length && isW(s[i])) i++; else if (i < s.length && !/\s/.test(s[i])) while (i < s.length && !isW(s[i]) && !/\s/.test(s[i])) i++;
          while (i < s.length && /\s/.test(s[i])) i++;
          if (i >= s.length && r < buf.length - 1) { r++; c = 0; const s2 = Array.from(buf[r]); let j = 0; while (j < s2.length && /\s/.test(s2[j])) j++; c = j; } else c = Math.min(i, Math.max(0, s.length - 1));
        } else {
          let i = c - 1; const s = Array.from(flat);
          if (i < 0) { if (r > 0) { r--; c = Math.max(0, Array.from(buf[r]).length - 1); } return; }
          while (i > 0 && /\s/.test(s[i])) i--;
          if (isW(s[i])) while (i > 0 && isW(s[i - 1])) i--; else while (i > 0 && !isW(s[i - 1]) && !/\s/.test(s[i - 1])) i--;
          c = i;
        }
      }
      function setChars(li, arr) { buf[li] = arr.join(''); }
      function exCmd(cmd) {
        cmd = cmd.trim();
        const write = (p) => {
          const path = p ? io.fs.norm(p, t.cwd) : filePath;
          if (!path) { setMsg(zh ? 'E32: 没有文件名' : 'E32: No file name', true); return false; }
          try { io.fs.write(path, buf.join('\n') + '\n'); } catch (e) { setMsg('"' + (p || fname()) + '" E212: ' + (zh ? '无法打开并写入文件' : "Can't open file for writing"), true); return false; }
          if (!filePath) filePath = path;
          modified = false;
          setMsg('"' + (p || fname()) + '" ' + (zh ? buf.length + 'L, ' + new TextEncoder().encode(buf.join('\n') + '\n').length + 'B 已写入' : buf.length + 'L, ' + new TextEncoder().encode(buf.join('\n') + '\n').length + 'B written'));
          return true;
        };
        let m;
        if (/^\d+$/.test(cmd)) { r = Math.min(buf.length - 1, Math.max(0, +cmd - 1)); c = 0; return; }
        if (cmd === '$') { r = buf.length - 1; return; }
        if ((m = /^w(?:rite)?(!?)(?:\s+(.+))?$/.exec(cmd))) { write(m[2]); return; }
        if ((m = /^(wq|x|xit|exit)(!?)(?:\s+(.+))?$/.exec(cmd))) { if (m[1] === 'x' && !modified) return exit(); if (write(m[3])) exit(); return; }
        if (/^q(uit)?$/.test(cmd)) { if (modified) { setMsg(zh ? 'E37: 已修改但尚未保存 (可用 ! 强制执行)' : 'E37: No write since last change (add ! to override)', true); return; } return exit(); }
        if (/^q(uit)?!$/.test(cmd) || /^qa(ll)?!?$/.test(cmd)) return exit();
        if ((m = /^set?\s+(no)?(nu|number)$/.exec(cmd))) { numbers = !m[1]; return; }
        if (/^(set|syntax|colo|colorscheme|filetype)\b/.test(cmd)) return;
        if ((m = /^(%)?s\/((?:[^\\/]|\\.)*)\/((?:[^\\/]|\\.)*)\/?([gi]*)$/.exec(cmd))) {
          snap();
          let re; try { re = new RegExp(m[2], (m[4].indexOf('g') >= 0 ? 'g' : '') + (m[4].indexOf('i') >= 0 ? 'i' : '')); } catch (e) { setMsg('E486: Pattern not found: ' + m[2], true); return; }
          let n = 0;
          const range = m[1] ? buf.map((_, i) => i) : [r];
          range.forEach(i => { const nl = buf[i].replace(re, () => { n++; return m[3]; }); if (nl !== buf[i]) { buf[i] = nl; modified = true; } });
          if (!n) setMsg((zh ? 'E486: 找不到模式: ' : 'E486: Pattern not found: ') + m[2], true);
          return;
        }
        if (cmd === 'help' || cmd === 'h') { setMsg(zh ? '这是 BiliBiliOS 模拟的 vim：i 插入，Esc 返回普通模式，:w 保存，:q 退出，:wq 保存并退出' : 'BiliBiliOS vim: i insert, Esc normal, :w save, :q quit, :wq save & quit'); return; }
        setMsg((zh ? 'E492: 不是编辑器的命令: ' : 'E492: Not an editor command: ') + cmd, true);
      }
      function exit() { scr.exit(); resolve(0); }
      let lastSearch = '';
      function search(q, dir) {
        if (!q) return;
        lastSearch = q;
        const n = buf.length;
        for (let k = 1; k <= n; k++) {
          const li = (r + dir * k + n * 2) % n;
          const i = buf[li].indexOf(q);
          if (k === n) { const j = dir > 0 ? buf[r].indexOf(q, c + 1) : buf[r].lastIndexOf(q, c - 1); if (j >= 0) { c = j; return; } }
          if (i >= 0) { r = li; c = i; return; }
        }
        setMsg((zh ? 'E486: 找不到模式: ' : 'E486: Pattern not found: ') + q, true);
      }
      function insertText(s) {
        const chars = Array.from(buf[r]);
        const parts = s.split('\n');
        if (parts.length === 1) { chars.splice(c, 0, ...Array.from(s)); setChars(r, chars); c += Array.from(s).length; }
        else {
          const head = chars.slice(0, c).join('') + parts[0], tail = chars.slice(c).join('');
          const mid = parts.slice(1, -1), last = parts[parts.length - 1];
          buf.splice(r, 1, head, ...mid, last + tail);
          r += parts.length - 1; c = Array.from(last).length;
        }
        modified = true;
      }
      scr.focus = null;
      scr.onResize = draw;
      scr.onText = (s) => {
        if (mode === 'insert') { insertText(s.replace(/\r/g, '')); draw(); }
        else if (mode === 'command' || mode === 'search') { cmdline += s; draw(); }
        else {
          for (const ch of s) {
            if (mode === 'command' || mode === 'search') cmdline += ch;
            else if (mode === 'insert') insertText(ch);
            else normalKey(ch);
          }
          draw();
        }
      };
      function normalKey(k, e) {
        const len = Array.from(buf[r]).length;
        msgErr = false;
        if (pending === 'd') { pending = ''; if (k === 'd') { snap(); reg = buf.splice(r, 1)[0]; regLine = true; if (!buf.length) buf = ['']; r = Math.min(r, buf.length - 1); c = 0; modified = true; } else if (k === 'w') { snap(); const s = Array.from(buf[r]); const st = c; wordMove(1); const en = (r === undefined) ? c : c; const cut = s.splice(st, Math.max(1, en - st)); reg = cut.join(''); regLine = false; setChars(r, s); c = st; modified = true; } else if (k === '$') { snap(); const s = Array.from(buf[r]); reg = s.splice(c).join(''); setChars(r, s); clampC(); modified = true; } draw(); return; }
        if (pending === 'y') { pending = ''; if (k === 'y') { reg = buf[r]; regLine = true; setMsg(''); } draw(); return; }
        if (pending === 'g') { pending = ''; if (k === 'g') { r = 0; c = 0; } draw(); return; }
        if (pending === 'r') { pending = ''; if (k.length === 1 && len) { snap(); const s = Array.from(buf[r]); s[c] = k; setChars(r, s); modified = true; } draw(); return; }
        if (pending === 'Z') { pending = ''; if (k === 'Z') { exCmd('x'); } else if (k === 'Q') exit(); if (scr.el.isConnected) draw(); return; }
        switch (k) {
          case 'h': case 'ArrowLeft': case 'Backspace': c = Math.max(0, c - 1); break;
          case 'l': case 'ArrowRight': case ' ': c = Math.min(Math.max(0, len - 1), c + 1); break;
          case 'j': case 'ArrowDown': case 'Enter': if (r < buf.length - 1) { r++; clampC(); } break;
          case 'k': case 'ArrowUp': if (r > 0) { r--; clampC(); } break;
          case '0': case 'Home': c = 0; break;
          case '$': case 'End': c = Math.max(0, len - 1); break;
          case '^': c = (/^\s*/.exec(buf[r])[0]).length; break;
          case 'w': case 'W': case 'e': wordMove(1); break;
          case 'b': case 'B': wordMove(-1); break;
          case 'G': r = buf.length - 1; c = 0; break;
          case 'g': case 'd': case 'y': case 'r': case 'Z': pending = k; break;
          case 'x': case 'Delete': if (len) { snap(); const s = Array.from(buf[r]); reg = s.splice(c, 1)[0]; regLine = false; setChars(r, s); clampC(); modified = true; } break;
          case 'X': if (c > 0) { snap(); const s = Array.from(buf[r]); s.splice(c - 1, 1); setChars(r, s); c--; modified = true; } break;
          case 'D': { snap(); const s = Array.from(buf[r]); reg = s.splice(c).join(''); setChars(r, s); clampC(); modified = true; break; }
          case 'p': if (reg != null) { snap(); if (regLine) { buf.splice(r + 1, 0, reg); r++; c = 0; } else { const s = Array.from(buf[r]); s.splice(c + (len ? 1 : 0), 0, ...Array.from(reg)); setChars(r, s); c += Array.from(reg).length; } modified = true; } break;
          case 'P': if (reg != null) { snap(); if (regLine) { buf.splice(r, 0, reg); c = 0; } else { const s = Array.from(buf[r]); s.splice(c, 0, ...Array.from(reg)); setChars(r, s); } modified = true; } break;
          case 'J': if (r < buf.length - 1) { snap(); c = Array.from(buf[r]).length; buf[r] = buf[r].replace(/\s+$/, '') + ' ' + buf[r + 1].replace(/^\s+/, ''); buf.splice(r + 1, 1); modified = true; } break;
          case 'u': if (undo.length) { const u = undo.pop(); buf = u.buf; r = u.r; c = u.c; clampC(); setMsg(zh ? '1 行发生改变; 之前' : '1 change; before #' + (undo.length + 1)); modified = true; } else setMsg(zh ? '已位于最旧的改变' : 'Already at oldest change'); break;
          case 'i': snap(); mode = 'insert'; break;
          case 'I': snap(); mode = 'insert'; c = (/^\s*/.exec(buf[r])[0]).length; break;
          case 'a': snap(); mode = 'insert'; c = Math.min(len, c + 1); break;
          case 'A': snap(); mode = 'insert'; c = len; break;
          case 'o': snap(); buf.splice(r + 1, 0, ''); r++; c = 0; mode = 'insert'; modified = true; break;
          case 'O': snap(); buf.splice(r, 0, ''); c = 0; mode = 'insert'; modified = true; break;
          case ':': mode = 'command'; cmdline = ''; break;
          case '/': mode = 'search'; cmdline = ''; break;
          case 'n': search(lastSearch, 1); break;
          case 'N': search(lastSearch, -1); break;
          case 'Escape': pending = ''; break;
          default: break;
        }
        draw();
      }
      scr.onKey = e => {
        if (e.isComposing) return false;
        const k = e.key;
        if (mode === 'insert') {
          if (k === 'Escape' || (e.ctrlKey && k === '[') || (e.ctrlKey && (k === 'c' || k === 'C'))) { mode = 'normal'; c = Math.max(0, c - 1); clampC(); draw(); return true; }
          if (k === 'Enter') { insertText('\n'); draw(); return true; }
          if (k === 'Backspace') { if (c > 0) { const s = Array.from(buf[r]); s.splice(c - 1, 1); setChars(r, s); c--; } else if (r > 0) { c = Array.from(buf[r - 1]).length; buf[r - 1] += buf[r]; buf.splice(r, 1); r--; } modified = true; draw(); return true; }
          if (k === 'Delete') { const s = Array.from(buf[r]); if (c < s.length) { s.splice(c, 1); setChars(r, s); } else if (r < buf.length - 1) { buf[r] += buf[r + 1]; buf.splice(r + 1, 1); } modified = true; draw(); return true; }
          if (k === 'Tab') { insertText('\t'); draw(); return true; }
          if (k === 'ArrowLeft') { c = Math.max(0, c - 1); draw(); return true; }
          if (k === 'ArrowRight') { c = Math.min(Array.from(buf[r]).length, c + 1); draw(); return true; }
          if (k === 'ArrowUp') { if (r > 0) r--; clampC(true); draw(); return true; }
          if (k === 'ArrowDown') { if (r < buf.length - 1) r++; clampC(true); draw(); return true; }
          return false; // 普通字符交给 input 事件
        }
        if (mode === 'command' || mode === 'search') {
          if (k === 'Escape' || (e.ctrlKey && (k === 'c' || k === 'C'))) { mode = 'normal'; draw(); return true; }
          if (k === 'Enter') { const cl = cmdline, m = mode; mode = 'normal'; if (m === 'search') search(cl, 1); else exCmd(cl); if (scr.el.isConnected) draw(); return true; }
          if (k === 'Backspace') { if (!cmdline) mode = 'normal'; else cmdline = cmdline.slice(0, -1); draw(); return true; }
          return false;
        }
        if (e.ctrlKey && (k === 'c' || k === 'C')) { setMsg(zh ? '输入  :qa!  然后按 <Enter> 放弃所有修改并退出 Vim' : 'Type  :qa!  and press <Enter> to abandon all changes and exit Vim'); draw(); return true; }
        if (e.ctrlKey && (k === 'r' || k === 'R')) { setMsg(zh ? '已位于最新的改变' : 'Already at newest change'); draw(); return true; }
        if (e.ctrlKey && (k === 'd' || k === 'f')) { r = Math.min(buf.length - 1, r + Math.floor(rows() / (k === 'd' ? 2 : 1))); clampC(); draw(); return true; }
        if (e.ctrlKey && (k === 'u' || k === 'b')) { r = Math.max(0, r - Math.floor(rows() / (k === 'u' ? 2 : 1))); clampC(); draw(); return true; }
        if (e.ctrlKey || e.metaKey || e.altKey) return false;
        if (k.length === 1 || ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Backspace', 'Enter', 'Escape', 'Home', 'End', 'Delete'].indexOf(k) >= 0) { normalKey(k, e); return true; }
        return true;
      };
      draw();
      setTimeout(draw, 30);
    });
  };
  A.vi = A.vim;
  A.view = A.vim;

  /* ================= less / more ================= */
  A.less = async function (args, io, t) {
    let text = io.stdin;
    const file = args.filter(a => a[0] !== '-')[0];
    const zh = zhOf(io);
    if (file) {
      const st = io.fs.stat(file, t.cwd);
      if (!st) { io.err(file + ': ' + (zh ? '没有那个文件或目录' : 'No such file or directory') + '\n'); return 1; }
      if (st.isDir) { io.err(file + (zh ? ' 是一个目录\n' : ' is a directory\n')); return 1; }
      text = io.fs.read(st.path);
    }
    if (text == null) { io.err(zh ? '缺少文件名 ("less --help" 可获得帮助)\n' : 'Missing filename ("less --help" for help)\n'); return 1; }
    const lines = text.replace(/\n$/, '').split('\n');
    if (!io.isTTY || lines.length < t.rows) { io.out(text.replace(/\n?$/, '\n')); return 0; }
    return new Promise(resolve => {
      const scr = io.fullscreen();
      const box = document.createElement('div');
      box.style.cssText = 'position:absolute;inset:0;padding:4px 6px;white-space:pre-wrap;word-break:break-all;overflow:hidden';
      scr.el.appendChild(box);
      let top = 0;
      const rows = () => Math.max(3, t.rows - 1);
      const draw = () => {
        top = Math.max(0, Math.min(top, lines.length - rows()));
        const end = top + rows() >= lines.length;
        const label = io.title ? ' ' + io.title + ' line ' + (top + 1) + (end ? ' (END)' : '') + ' (press h for help or q to quit)' : (end ? '(END)' : (top === 0 && file ? file : ':'));
        box.innerHTML = lines.slice(top, top + rows()).map(l => '<div>' + Term.ansiToHtml(l || ' ') + '</div>').join('') +
          '<div><span style="background:var(--t-fg,var(--t-fg-auto,#ddd));color:var(--t-bg,var(--t-bg-auto,#111))">' + esc(label) + '</span></div>';
      };
      scr.onResize = draw;
      scr.onText = () => {};
      scr.onKey = e => {
        const k = e.key;
        if (k === 'q' || k === 'Q' || (e.ctrlKey && k === 'c')) { scr.exit(); resolve(0); return true; }
        if (k === 'j' || k === 'ArrowDown' || k === 'Enter' || k === 'e') top++;
        else if (k === 'k' || k === 'ArrowUp' || k === 'y') top--;
        else if (k === ' ' || k === 'f' || k === 'PageDown') top += rows();
        else if (k === 'b' || k === 'PageUp') top -= rows();
        else if (k === 'd') top += Math.floor(rows() / 2);
        else if (k === 'u') top -= Math.floor(rows() / 2);
        else if (k === 'g' || k === 'Home') top = 0;
        else if (k === 'G' || k === 'End') top = lines.length;
        draw();
        return true;
      };
      scr.el.addEventListener('wheel', ev => { top += ev.deltaY > 0 ? 3 : -3; draw(); ev.preventDefault(); }, { passive: false });
      draw();
    });
  };
  A.more = A.less;

  /* ================= top ================= */
  A.top = function (args, io, t) {
    const mac = io.dialect === 'zsh';
    const zh = zhOf(io);
    if (!io.isTTY) { io.err(mac ? '' : 'top: failed tty get\n'); return 1; }
    return new Promise(resolve => {
      const scr = io.fullscreen();
      const box = document.createElement('div');
      box.style.cssText = 'position:absolute;inset:0;padding:4px 6px;white-space:pre;overflow:hidden';
      scr.el.appendChild(box);
      const startCpu = {};
      let tick = 0;
      const mem = io.sys.memory || 8 * 1024 ** 3;
      function frame() {
        tick++;
        const procs = Term.procList(io, t).map(p => {
          const jitter = Math.max(0, (p.cpu || 0) + (Math.random() - 0.5) * (p.cpu > 1 ? 3 : 0.6));
          startCpu[p.pid] = (startCpu[p.pid] || (p.cpu || 0) * 30) + jitter * 0.03;
          return Object.assign({}, p, { cpuNow: jitter });
        }).sort((a, b) => b.cpuNow - a.cpuNow);
        const now = OSSim.u.fmtDate(new Date(), 'HH:mm:ss');
        const up = Math.floor(io.sys.uptime()); const h = Math.floor(up / 3600), m = Math.floor(up % 3600 / 60);
        const la = [0.52, 0.58, 0.61].map(x => (x + Math.sin(tick / 3 + x * 9) * 0.1).toFixed(2));
        const us = (2 + Math.random() * 4), sy = (0.8 + Math.random() * 1.2);
        let s = '';
        if (mac) {
          s += 'Processes: ' + (480 + procs.length) + ' total, 3 running, ' + (477 + procs.length) + ' sleeping, 2441 threads ' + ' '.repeat(Math.max(1, t.cols - 79)) + now + '\n';
          s += 'Load Avg: ' + la.join(', ') + '  CPU usage: ' + us.toFixed(2) + '% user, ' + sy.toFixed(2) + '% sys, ' + (100 - us - sy).toFixed(2) + '% idle\n';
          s += 'SharedLibs: 512M resident, 98M data, 41M linkedit.\nMemRegions: 241012 total, 6012M resident, 312M private, 2011M shared.\n';
          s += 'PhysMem: ' + Math.round(mem / 1024 ** 3 * 0.92) + 'G used (2141M wired, 612M compressor), ' + Math.round(mem / 1048576 * 0.08) + 'M unused.\n';
          s += 'VM: 212T vsize, 4741M framework vsize, 0(0) swapins, 0(0) swapouts.\nNetworks: packets: 4210395/5112M in, 1980421/601M out.\nDisks: 2491214/41G read, 1520911/38G written.\n\n';
          s += '\x1b[7m' + padR('PID    COMMAND          %CPU TIME     #TH   #WQ  #PORT MEM    PURG   CMPRS  PGRP  PPID  STATE    BOOSTS', t.cols) + '\x1b[0m\n';
          procs.slice(0, Math.max(3, t.rows - 11)).forEach(p => {
            const tm = startCpu[p.pid]; const mm = Math.floor(tm / 60), ss = (tm % 60).toFixed(2);
            s += padR(String(p.pid), 7) + padR(p.name.slice(0, 16), 17) + padR(p.cpuNow.toFixed(1), 5) + padR(OSSim.u.pad(mm) + ':' + OSSim.u.pad(ss, 5), 9) + padR(String(4 + p.pid % 20), 6) + padR(String(p.pid % 5), 5) + padR(String(40 + p.pid % 600), 6) + padR(Math.round((p.mem || 0.3) * mem / 100 / 1048576) + 'M', 7) + padR('0B', 7) + padR('0B', 7) + padR(String(p.pid), 6) + padR('1', 6) + padR(p.cpuNow > 1 ? 'running' : 'sleeping', 9) + '*0[1]\n';
          });
        } else {
          const lbl = zh ? { tasks: '任务:', run: 'running,', sl: 'sleeping,', st: 'stopped,', zo: 'zombie' } : { tasks: 'Tasks:', run: 'running,', sl: 'sleeping,', st: 'stopped,', zo: 'zombie' };
          s += 'top - ' + now + ' up ' + (h ? padL(String(h), 2) + ':' + OSSim.u.pad(m) : m + ' min') + ',  1 user,  load average: ' + la.join(', ') + '\n';
          s += lbl.tasks + ' ' + (238 + procs.length) + ' total,   1 ' + lbl.run + ' ' + (237 + procs.length) + ' ' + lbl.sl + '   0 ' + lbl.st + '   0 ' + lbl.zo + '\n';
          s += '%Cpu(s):' + padL(us.toFixed(1), 5) + ' us,' + padL(sy.toFixed(1), 5) + ' sy,  0.0 ni,' + padL((100 - us - sy).toFixed(1), 5) + ' id,  0.1 wa,  0.0 hi,  0.1 si,  0.0 st\n';
          const tot = mem / 1048576;
          s += 'MiB Mem :' + padL(tot.toFixed(1), 9) + ' total,' + padL((tot * 0.38).toFixed(1), 9) + ' free,' + padL((tot * 0.31).toFixed(1), 9) + ' used,' + padL((tot * 0.31).toFixed(1), 9) + ' buff/cache\n';
          s += 'MiB Swap:   2048.0 total,   2048.0 free,      0.0 used.' + padL((tot * 0.62).toFixed(1), 9) + ' avail Mem\n\n';
          s += '\x1b[7m' + padR((zh ? ' 进程号' : '    PID') + ' USER      PR  NI    VIRT    RES    SHR S  %CPU  %MEM     TIME+ COMMAND', t.cols) + '\x1b[0m\n';
          procs.slice(0, Math.max(3, t.rows - 8)).forEach(p => {
            const tm = startCpu[p.pid]; const mm = Math.floor(tm / 60), ss = (tm % 60).toFixed(2);
            const res = Math.round((p.mem || 0.1) * mem / 100 / 1024);
            const line = padL(String(p.pid), 7) + ' ' + padR(p.user.slice(0, 8), 8) + '  20   0 ' + padL(String(res * 3 + 12000), 7) + padL(String(res), 7) + padL(String(Math.round(res * 0.4)), 7) + ' ' + (p.cpuNow > 1 ? 'R' : 'S') + padL(p.cpuNow.toFixed(1), 6) + padL((p.mem || 0.1).toFixed(1), 6) + padL(mm + ':' + OSSim.u.pad(ss, 5), 10) + ' ' + p.name;
            s += (p.cpuNow > 1 ? '\x1b[1m' + line + '\x1b[0m' : line) + '\n';
          });
        }
        box.innerHTML = Term.ansiToHtml(s);
      }
      frame();
      const iv = setInterval(frame, mac ? 1000 : 3000);
      scr.onResize = frame;
      scr.onText = () => {};
      scr.onKey = e => {
        if (e.key === 'q' || (e.ctrlKey && (e.key === 'c' || e.key === 'C'))) { clearInterval(iv); scr.exit(); resolve(0); }
        else if (e.key === ' ') frame();
        return true;
      };
    });
  };
  A.htop = function (args, io) {
    if (io.dialect === 'zsh') { io.err('zsh: command not found: htop\n'); return 127; }
    return A.top(args, io, io.term);
  };
})();
