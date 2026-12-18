/* ===========================================================
   Win7 · 计算器（标准型 / 科学型 / 程序员）
   标准型按输入顺序立即计算；科学型遵循运算优先级与括号；程序员型为整数（BigInt）按字长截断
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.win7;
  const { esc } = OSSim.u;

  const STD = [
    ['MC', 'mc'], ['MR', 'mr'], ['MS', 'ms'], ['M+', 'm+'], ['M-', 'm-'],
    ['←', 'bs'], ['CE', 'ce'], ['C', 'c'], ['±', 'neg'], ['√', 'sqrt'],
    ['7', '7'], ['8', '8'], ['9', '9'], ['/', '/'], ['%', 'pct'],
    ['4', '4'], ['5', '5'], ['6', '6'], ['*', '*'], ['1/x', 'inv'],
    ['1', '1'], ['2', '2'], ['3', '3'], ['-', '-'], ['=', '=', 'tall'],
    ['0', '0', 'wide'], ['.', '.'], ['+', '+']
  ];
  const SCI = [
    ['', '', 'blank'], ['Inv', 'invmode', 'tog'], ['ln', 'ln'], ['(', '('], [')', ')'],
    ['Int', 'int'], ['sinh', 'sinh'], ['sin', 'sin'], ['x²', 'sq'], ['n!', 'fact'],
    ['dms', 'dms'], ['cosh', 'cosh'], ['cos', 'cos'], ['xʸ', 'pow'], ['ʸ√x', 'root'],
    ['π', 'pi'], ['tanh', 'tanh'], ['tan', 'tan'], ['x³', 'cube'], ['³√x', 'cbrt'],
    ['F-E', 'fe'], ['Exp', 'exp'], ['Mod', 'mod'], ['log', 'log'], ['10ˣ', 'p10']
  ];
  const PRG = [
    ['', '', 'blank'], ['Mod', 'mod'], ['A', 'A'],
    ['(', '('], [')', ')'], ['B', 'B'],
    ['RoL', 'rol'], ['RoR', 'ror'], ['C', 'Chex'],
    ['Or', 'or'], ['Xor', 'xor'], ['D', 'D'],
    ['Lsh', 'lsh'], ['Rsh', 'rsh'], ['E', 'E'],
    ['Not', 'not'], ['And', 'and'], ['F', 'F']
  ];
  const PREC = { '+': 1, '-': 1, '*': 2, '/': 2, mod: 2, and: 0.5, or: 0.3, xor: 0.4, lsh: 0.8, rsh: 0.8, pow: 3, root: 3 };
  const OPSYM = { '+': '+', '-': '-', '*': '*', '/': '/', mod: 'Mod', and: 'And', or: 'Or', xor: 'Xor', lsh: 'Lsh', rsh: 'Rsh', pow: '^', root: 'yroot' };

  function render(body, api) {
    const { sys, win } = api;
    const st = sys.store;
    let mode = st.get('calc.mode', 'std'), group = st.get('calc.group', false);
    let angle = 'deg', inv = false, base = 10, word = 64;
    let entry = '0', fresh = true, tokens = [], mem = null, lastOp = null, err = false, exprShown = '';

    body.innerHTML = '<div class="cl"><div class="cl-mb"></div><div class="cl-body"><div class="cl-disp"><div class="cl-m"></div><div class="cl-ex"></div><div class="cl-v">0</div></div><div class="cl-bits"></div><div class="cl-pad"></div></div></div>';
    const q = s => body.querySelector(s);
    const pad = q('.cl-pad');

    /* ---------- 数值 ---------- */
    const mask = () => (1n << BigInt(word)) - 1n;
    function toBig(v) { try { return BigInt.asIntN(word, BigInt(Math.trunc(Number(v)))); } catch (e) { return 0n; } }
    function curVal() {
      if (mode === 'prg') { try { return BigInt.asIntN(word, BigInt(parseInt(entry, base) || 0) * (entry[0] === '-' ? 1n : 1n)); } catch (e) { return 0n; } }
      return parseFloat(entry);
    }
    function parseEntry(s) { if (mode === 'prg') { const neg = s[0] === '-'; let v = 0n; for (const ch of s.replace('-', '')) v = v * BigInt(base) + BigInt(parseInt(ch, 16)); return BigInt.asIntN(word, neg ? -v : v); } return parseFloat(s); }
    function fmt(v) {
      if (mode === 'prg') {
        const b = BigInt.asIntN(word, BigInt(v));
        if (base === 10) return b.toString();
        return BigInt.asUintN(word, b).toString(base).toUpperCase();
      }
      if (!isFinite(v)) return null;
      let s;
      const a = Math.abs(v);
      if (a !== 0 && (a >= 1e16 || a < 1e-15)) s = v.toExponential(15).replace(/\.?0+e/, 'e').replace('e+', 'e+');
      else s = String(parseFloat(v.toPrecision(16)));
      return s;
    }
    function grouped(s) {
      if (!group) return s;
      if (mode === 'prg' && base !== 10) return s.replace(/\B(?=([0-9A-F]{4})+(?![0-9A-F]))/g, ' ');
      const m = /^(-?)(\d+)(.*)$/.exec(s); if (!m) return s;
      return m[1] + m[2].replace(/\B(?=(\d{3})+(?!\d))/g, ',') + m[3];
    }
    function show() {
      const v = q('.cl-v');
      const t = err ? err : grouped(entry);
      v.textContent = t;
      v.style.fontSize = t.length > 16 ? '15px' : t.length > 12 ? '18px' : '';
      q('.cl-ex').textContent = exprShown;
      q('.cl-m').textContent = mem != null && (mode !== 'prg' || mem !== 0n) ? 'M' : '';
      if (mode === 'prg') renderBits();
      body.querySelectorAll('.cl-b[data-k]').forEach(b => {
        const k = b.getAttribute('data-k');
        if (mode === 'prg' && /^[0-9A-F]$|^Chex$/.test(k)) { const d = k === 'Chex' ? 12 : parseInt(k, 16); b.disabled = d >= base; }
        if (mode === 'prg' && k === '.') b.disabled = true;
      });
      body.querySelector('.cl-b[data-k="invmode"]') && body.querySelector('.cl-b[data-k="invmode"]').classList.toggle('on', inv);
      if (mode === 'sci') {
        const lab = { sin: ['sin', 'sin⁻¹'], cos: ['cos', 'cos⁻¹'], tan: ['tan', 'tan⁻¹'], sinh: ['sinh', 'sinh⁻¹'], cosh: ['cosh', 'cosh⁻¹'], tanh: ['tanh', 'tanh⁻¹'], ln: ['ln', 'eˣ'], sq: ['x²', '√'], dms: ['dms', 'deg'], int: ['Int', 'Frac'] };
        Object.keys(lab).forEach(k => { const b = body.querySelector('.cl-b[data-k="' + k + '"]'); if (b) b.textContent = lab[k][inv ? 1 : 0]; });
      }
    }
    function renderBits() {
      const u = BigInt.asUintN(64, BigInt.asIntN(word, mode === 'prg' ? parseEntry(entry) : 0n));
      let rows = '';
      for (let r = 0; r < 2; r++) {
        let line = '', idx = '';
        for (let g = 0; g < 8; g++) {
          const hi = 63 - r * 32 - g * 4;
          let grp = '';
          for (let b = hi; b > hi - 4; b--) grp += b >= word ? '<i class="off">0</i>' : ((u >> BigInt(b)) & 1n ? '1' : '0');
          line += '<span>' + grp + '</span>';
        }
        idx = '<div class="ix"><span>' + (63 - r * 32) + '</span><span>' + (47 - r * 32) + '</span><span>' + (32 - r * 32) + '</span></div>';
        rows += '<div class="bl">' + line + '</div>' + idx;
      }
      q('.cl-bits').innerHTML = rows;
    }

    /* ---------- 计算 ---------- */
    function applyBin(a, op, b) {
      if (mode === 'prg') {
        a = BigInt(a); b = BigInt(b);
        let r;
        switch (op) {
          case '+': r = a + b; break; case '-': r = a - b; break; case '*': r = a * b; break;
          case '/': if (b === 0n) throw '除数不能为零'; r = a / b; break;
          case 'mod': if (b === 0n) throw '除数不能为零'; r = a % b; break;
          case 'and': r = a & b; break; case 'or': r = a | b; break; case 'xor': r = a ^ b; break;
          case 'lsh': r = a << (b & 63n); break; case 'rsh': r = a >> (b & 63n); break;
          default: r = b;
        }
        return BigInt.asIntN(word, r);
      }
      switch (op) {
        case '+': return a + b; case '-': return a - b; case '*': return a * b;
        case '/': if (b === 0) throw '除数不能为零'; return a / b;
        case 'mod': return a - b * Math.floor(a / b);
        case 'pow': return Math.pow(a, b);
        case 'root': return Math.pow(a, 1 / b);
      }
      return b;
    }
    /* tokens: [num, op, num, op, '(' ...]，按优先级求值 */
    function evalTokens(tk) {
      const out = [], ops = [];
      const reduce = () => { const op = ops.pop(); const b = out.pop(), a = out.pop(); out.push(applyBin(a, op, b)); };
      for (const t of tk) {
        if (t === '(') ops.push(t);
        else if (t === ')') { while (ops.length && ops[ops.length - 1] !== '(') reduce(); ops.pop(); }
        else if (typeof t === 'string' && PREC[t] != null) {
          while (ops.length && ops[ops.length - 1] !== '(' && (mode === 'std' || PREC[ops[ops.length - 1]] >= PREC[t])) reduce();
          ops.push(t);
        } else out.push(t);
      }
      while (ops.length) { if (ops[ops.length - 1] === '(') ops.pop(); else reduce(); }
      return out.length ? out[out.length - 1] : 0;
    }
    function exprText(tk) { return tk.map(t => typeof t === 'string' ? (OPSYM[t] || t) : (typeof t === 'bigint' ? fmt(t) : grouped(fmt(t)))).join(' '); }
    function setEntryVal(v) { const s = fmt(v); if (s == null) { fail('无效输入'); return; } entry = s; }
    function fail(msg) { err = msg; tokens = []; exprShown = ''; }
    function clearAll() { entry = '0'; fresh = true; tokens = []; err = false; exprShown = ''; lastOp = null; }

    function unary(k) {
      let v = mode === 'prg' ? parseEntry(entry) : curVal(), r, label = '';
      const rad = x => angle === 'deg' ? x * Math.PI / 180 : angle === 'grad' ? x * Math.PI / 200 : x;
      const unrad = x => angle === 'deg' ? x * 180 / Math.PI : angle === 'grad' ? x * 200 / Math.PI : x;
      const fact = n => { if (n < 0 || n !== Math.floor(n)) return gammaF(n + 1); let r2 = 1; for (let i = 2; i <= n; i++) r2 *= i; return r2; };
      function gammaF(z) { const g = 7, c = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7]; if (z < 0.5) return Math.PI / (Math.sin(Math.PI * z) * gammaF(1 - z)); z -= 1; let x = c[0]; for (let i = 1; i < g + 2; i++) x += c[i] / (z + i); const t = z + g + 0.5; return Math.sqrt(2 * Math.PI) * Math.pow(t, z + 0.5) * Math.exp(-t) * x; }
      switch (k) {
        case 'sqrt': if (v < 0) return fail('无效输入'); r = Math.sqrt(v); label = 'sqrt(' + fmt(v) + ')'; break;
        case 'inv': if (v === 0) return fail('除数不能为零'); r = 1 / v; label = 'reciproc(' + fmt(v) + ')'; break;
        case 'pct': { const base0 = tokens.length ? evalTokens(tokens.slice(0, -1)) : 0; r = base0 * v / 100; label = fmt(r); break; }
        case 'sq': r = inv ? Math.sqrt(v) : v * v; label = (inv ? 'sqrt(' : 'sqr(') + fmt(v) + ')'; break;
        case 'cube': r = v * v * v; label = 'cube(' + fmt(v) + ')'; break;
        case 'cbrt': r = Math.cbrt(v); label = 'cuberoot(' + fmt(v) + ')'; break;
        case 'fact': if (v > 170) return fail('溢出'); r = fact(v); label = 'fact(' + fmt(v) + ')'; break;
        case 'sin': r = inv ? unrad(Math.asin(v)) : Math.sin(rad(v)); label = (inv ? 'asind(' : 'sind(') + fmt(v) + ')'; break;
        case 'cos': r = inv ? unrad(Math.acos(v)) : Math.cos(rad(v)); label = (inv ? 'acosd(' : 'cosd(') + fmt(v) + ')'; break;
        case 'tan': r = inv ? unrad(Math.atan(v)) : Math.tan(rad(v)); label = (inv ? 'atand(' : 'tand(') + fmt(v) + ')'; break;
        case 'sinh': r = inv ? Math.asinh(v) : Math.sinh(v); label = 'sinh(' + fmt(v) + ')'; break;
        case 'cosh': r = inv ? Math.acosh(v) : Math.cosh(v); label = 'cosh(' + fmt(v) + ')'; break;
        case 'tanh': r = inv ? Math.atanh(v) : Math.tanh(v); label = 'tanh(' + fmt(v) + ')'; break;
        case 'ln': r = inv ? Math.exp(v) : Math.log(v); label = (inv ? 'powe(' : 'ln(') + fmt(v) + ')'; break;
        case 'log': r = Math.log10(v); label = 'log(' + fmt(v) + ')'; break;
        case 'p10': r = Math.pow(10, v); label = 'powten(' + fmt(v) + ')'; break;
        case 'int': r = inv ? v - Math.trunc(v) : Math.trunc(v); label = (inv ? 'frac(' : 'Int(') + fmt(v) + ')'; break;
        case 'dms': { if (inv) { const d = Math.trunc(v), m = Math.trunc((v - d) * 100), s = ((v - d) * 100 - m) * 100; r = d + m / 60 + s / 3600; } else { const d = Math.trunc(v), mf = (v - d) * 60, m = Math.trunc(mf), s = (mf - m) * 60; r = d + m / 100 + s / 10000; } label = (inv ? 'degrees(' : 'dms(') + fmt(v) + ')'; break; }
        case 'pi': r = Math.PI; label = ''; break;
        case 'neg':
          if (mode === 'prg') { entry = fmt(-parseEntry(entry)); return; }
          if (!fresh || tokens.length === 0) { entry = entry[0] === '-' ? entry.slice(1) : (entry === '0' ? '0' : '-' + entry); return; }
          r = -v; label = 'negate(' + fmt(v) + ')'; break;
        case 'not': entry = fmt(~parseEntry(entry)); fresh = true; return;
        case 'rol': { const u = BigInt.asUintN(word, parseEntry(entry)); entry = fmt(BigInt.asIntN(word, ((u << 1n) | (u >> BigInt(word - 1))) & mask())); fresh = true; return; }
        case 'ror': { const u = BigInt.asUintN(word, parseEntry(entry)); entry = fmt(BigInt.asIntN(word, ((u >> 1n) | ((u & 1n) << BigInt(word - 1))) & mask())); fresh = true; return; }
      }
      if (inv && k !== 'invmode') inv = false;
      if (r == null || !isFinite(r) || isNaN(r)) return fail('无效输入');
      setEntryVal(r); fresh = true;
      if (label) exprShown = exprText(tokens) + (tokens.length ? ' ' : '') + label;
    }
    function press(k) {
      if (err && k !== 'c' && k !== 'ce') return;
      if (err) { clearAll(); show(); return; }
      if (/^[0-9A-F]$/.test(k) || k === 'Chex') {
        const d = k === 'Chex' ? 'C' : k;
        if (mode === 'prg' && parseInt(d, 16) >= base) return;
        if (fresh) { entry = d; fresh = false; } else if (entry.replace('-', '').length < (mode === 'prg' ? (base === 2 ? word : 22) : 32)) entry = entry === '0' ? d : entry + d;
        if (mode !== 'prg' && !/^[0-9]$/.test(d)) return;
      } else if (k === '.') { if (mode === 'prg') return; if (fresh) { entry = '0.'; fresh = false; } else if (entry.indexOf('.') < 0) entry += '.'; }
      else if (k === 'bs') { if (!fresh) { entry = entry.length > 1 && !(entry.length === 2 && entry[0] === '-') ? entry.slice(0, -1) : '0'; } }
      else if (k === 'ce') { entry = '0'; fresh = true; }
      else if (k === 'c') clearAll();
      else if (PREC[k] != null) {
        const v = mode === 'prg' ? parseEntry(entry) : curVal();
        if (fresh && tokens.length && PREC[tokens[tokens.length - 1]] != null) tokens[tokens.length - 1] = k;
        else {
          tokens.push(v);
          if (mode === 'std') { try { const r = evalTokens(tokens); setEntryVal(r); } catch (e) { fail(String(e)); show(); return; } }
          tokens.push(k);
        }
        exprShown = exprText(tokens); fresh = true; lastOp = null;
      } else if (k === '(') { if (mode !== 'std') { tokens.push('('); exprShown = exprText(tokens); fresh = true; } }
      else if (k === ')') {
        if (mode !== 'std' && tokens.indexOf('(') >= 0) {
          tokens.push(mode === 'prg' ? parseEntry(entry) : curVal());
          let i = tokens.lastIndexOf('(');
          try { const r = evalTokens(tokens.slice(i + 1)); tokens.splice(i); setEntryVal(r); } catch (e) { fail(String(e)); }
          exprShown = exprText(tokens) + (tokens.length ? ' ' : '') + '(' + entry + ')'; fresh = true;
        }
      } else if (k === '=') {
        const v = mode === 'prg' ? parseEntry(entry) : curVal();
        try {
          if (tokens.length) {
            const opIdx = tokens.length - 1;
            lastOp = [tokens[opIdx], v];
            tokens.push(v);
            setEntryVal(evalTokens(tokens));
          } else if (lastOp) setEntryVal(applyBin(v, lastOp[0], lastOp[1]));
        } catch (e) { fail(String(e)); }
        tokens = []; exprShown = ''; fresh = true;
      } else if (k === 'mc') mem = null;
      else if (k === 'mr') { if (mem != null) { entry = fmt(mem); fresh = true; } }
      else if (k === 'ms') mem = mode === 'prg' ? parseEntry(entry) : curVal();
      else if (k === 'm+') mem = mode === 'prg' ? (mem || 0n) + parseEntry(entry) : (mem || 0) + curVal();
      else if (k === 'm-') mem = mode === 'prg' ? (mem || 0n) - parseEntry(entry) : (mem || 0) - curVal();
      else if (k === 'invmode') inv = !inv;
      else if (k === 'fe') { const v = curVal(); entry = v.toExponential(); fresh = true; }
      else if (k === 'exp') { if (entry.indexOf('e') < 0) { entry += 'e+'; fresh = false; } }
      else unary(k);
      show();
    }

    /* ---------- 布局 ---------- */
    function btns(list, cls) {
      return '<div class="cl-grid ' + cls + '">' + list.map(b => {
        const c = 'cl-b' + (b[2] ? ' ' + b[2] : '') + (/^[0-9.]$/.test(b[1]) || /^[A-F]$/.test(b[1]) || b[1] === 'Chex' ? ' num' : '');
        return b[2] === 'blank' ? '<span class="cl-blank"></span>' : '<button class="' + c + '" data-k="' + esc(b[1]) + '">' + esc(b[0]) + '</button>';
      }).join('') + '</div>';
    }
    function radios(name, opts, cur) {
      return '<fieldset class="cl-rg">' + opts.map(o => '<label><input type="radio" name="' + name + win.id + '" value="' + o[0] + '"' + (String(cur) === String(o[0]) ? ' checked' : '') + '>' + o[1] + '</label>').join('') + '</fieldset>';
    }
    function build() {
      body.querySelector('.cl').className = 'cl m-' + mode;
      let html = '';
      if (mode === 'sci') html = '<div class="cl-row">' + radios('ang', [['deg', '度'], ['rad', '弧度'], ['grad', '梯度']], angle) + '</div><div class="cl-cols">' + btns(SCI, 'g-sci') + btns(STD, 'g-std') + '</div>';
      else if (mode === 'prg') html = '<div class="cl-cols"><div class="cl-side">' + radios('base', [[16, '十六进制'], [10, '十进制'], [8, '八进制'], [2, '二进制']], base) + radios('word', [[64, '四字'], [32, '双字'], [16, '字'], [8, '字节']], word) + '</div>' + btns(PRG, 'g-prg') + btns(STD, 'g-std') + '</div>';
      else html = btns(STD, 'g-std');
      pad.innerHTML = html;
      q('.cl-bits').style.display = mode === 'prg' ? '' : 'none';
      pad.querySelectorAll('input[type=radio]').forEach(r => r.addEventListener('change', () => {
        const n = r.name.replace(win.id, '');
        if (n === 'ang') angle = r.value;
        if (n === 'base') { const v = parseEntry(entry); base = +r.value; entry = fmt(v); fresh = true; }
        if (n === 'word') { const v = parseEntry(entry); word = +r.value; entry = fmt(BigInt.asIntN(word, v)); }
        show();
      }));
      show();
      requestAnimationFrame(fitWin);
    }
    function fitWin() {
      const c = body.querySelector('.cl');
      const w = c.scrollWidth + 18 + 2, hh = c.scrollHeight + 30 + 9 + 2;
      const r = win.getRect();
      win.setRect({ w, h: hh, x: r.x, y: r.y });
      win.opts.minW = w; win.opts.minH = hh;
    }
    function setMode(m) {
      if (m === mode) return;
      const v = mode === 'prg' ? Number(parseEntry(entry)) : curVal();
      mode = m; st.set('calc.mode', m);
      if (m === 'prg') { base = 10; entry = fmt(toBig(v)); } else entry = fmt(v) || '0';
      tokens = []; exprShown = ''; fresh = true; inv = false;
      build();
    }
    pad.addEventListener('click', e => { const b = e.target.closest('.cl-b'); if (b && !b.disabled) press(b.getAttribute('data-k')); });

    api.menubar([
      { label: '查看(V)', items: () => [
        { label: '标准型(T)', key: 'Alt+1', radio: true, checked: mode === 'std', action: () => setMode('std') },
        { label: '科学型(S)', key: 'Alt+2', radio: true, checked: mode === 'sci', action: () => setMode('sci') },
        { label: '程序员(P)', key: 'Alt+3', radio: true, checked: mode === 'prg', action: () => setMode('prg') },
        { label: '统计信息(A)', key: 'Alt+4', disabled: true },
        '-',
        { label: '历史记录(Y)', key: 'Ctrl+H', disabled: true },
        { label: '数字分组(I)', checked: group, action: () => { group = !group; st.set('calc.group', group); show(); } },
        '-',
        { label: '基本(B)', key: 'Ctrl+F4', radio: true, checked: true },
        { label: '单位转换(U)', key: 'Ctrl+U', disabled: true },
        { label: '日期计算(D)', key: 'Ctrl+E', disabled: true }
      ] },
      { label: '编辑(E)', items: () => [
        { label: '复制(C)', key: 'Ctrl+C', action: () => { sys.textClip = entry; try { navigator.clipboard.writeText(entry); } catch (e) {} } },
        { label: '粘贴(P)', key: 'Ctrl+V', action: async () => { let t = sys.textClip || ''; try { t = (await navigator.clipboard.readText()) || t; } catch (e) {} const n = parseFloat(t); if (!isNaN(n)) { entry = fmt(n); fresh = true; show(); } } }
      ] },
      { label: '帮助(H)', items: () => [{ label: '查看帮助(V)', key: 'F1', action: () => sys.launch('help', { topic: 'calc' }) }, '-', { label: '关于计算器(A)', action: () => sys.launch('winver', { app: '计算器', owner: win }) }] }
    ], q('.cl-mb'));

    const keyMap = { Enter: '=', '=': '=', Escape: 'c', Delete: 'ce', Backspace: 'bs', '+': '+', '-': '-', '*': '*', '/': '/', '.': '.', ',': '.', '%': 'pct', '@': 'sqrt', F9: 'neg', r: 'inv', '(': '(', ')': ')', p: 'pi', n: 'fact', s: 'sin', o: 'cos', t: 'tan', l: 'log', q: 'sq' };
    api.listen(document, 'keydown', e => {
      if (!win.isActive || !win.el.classList.contains('wm-active') || sys.ui.menuOpen()) return;
      if (e.altKey && /^[123]$/.test(e.key)) { e.preventDefault(); setMode(['std', 'sci', 'prg'][+e.key - 1]); return; }
      if (e.ctrlKey) {
        const m = { m: 'ms', r: 'mr', l: 'mc', p: 'm+', q: 'm-' }[e.key.toLowerCase()];
        if (m) { e.preventDefault(); press(m); }
        return;
      }
      let k = keyMap[e.key];
      if (/^[0-9]$/.test(e.key)) k = e.key;
      if (mode === 'prg' && /^[a-fA-F]$/.test(e.key)) k = e.key.toUpperCase() === 'C' ? 'Chex' : e.key.toUpperCase();
      if (!k) return;
      e.preventDefault();
      const b = body.querySelector('.cl-b[data-k="' + CSS.escape(k) + '"]');
      if (b) { b.classList.add('act'); setTimeout(() => b.classList.remove('act'), 110); }
      press(k);
    });
    build();
  }

  NS.defineApp({ id: 'calc', name: '计算器', icon: 'calc', exe: 'calc', menu: '附件', keywords: 'calc calculator 计算器', w: 230, h: 320, resizable: false, minimizable: true, render });
})();
