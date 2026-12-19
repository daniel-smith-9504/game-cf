/* ===========================================================
   OSSim · Windows XP —— 计算器（标准型 + 科学型）
   显示格式还原 XP：整数后带小数点（"0."）
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.xp = OSSim.ns.xp || {};
  NS.apps = NS.apps || {};
  const { q, qa } = OSSim.u;

  const PREC = { '|': 1, '^': 2, '&': 3, '<<': 4, '+': 5, '-': 5, '*': 6, '/': 6, 'mod': 6, 'pow': 7 };
  const RED = new Set(['/', '*', '-', '+', '=', 'mc', 'mr', 'ms', 'm+', 'back', 'ce', 'c', 'mod', 'and', 'or', 'xor', 'lsh', 'not', 'int']);
  const LBL = { back: 'Backspace', ce: 'CE', c: 'C', mc: 'MC', mr: 'MR', ms: 'MS', 'm+': 'M+', sqrt: 'sqrt', pct: '%', inv: '1/x', neg: '+/-', dot: '.', mod: 'Mod', and: 'And', or: 'Or', xor: 'Xor', lsh: 'Lsh', not: 'Not', int: 'Int',
    sta: 'Sta', ave: 'Ave', sum: 'Sum', s: 's', dat: 'Dat', fe: 'F-E', lp: '(', rp: ')', dms: 'dms', exp: 'Exp', ln: 'ln', sin: 'sin', pow: 'x^y', log: 'log', cos: 'cos', cube: 'x^3', fact: 'n!', tan: 'tan', sq: 'x^2', inv2: '1/x', pi: 'pi' };

  NS.apps.calc = {
    id: 'calc', name: '计算器', icon: 'calc', exe: 'calc.exe', mem: 2, resizable: false, maximizable: false,
    size: (a, S) => (S.ctx.store.get('app:calc:sci', false) ? { w: 486, h: 346 } : { w: 262, h: 262 }),
    render(body, api) {
      let sci = api.store.get('sci', false), group = false;
      let disp = '0', fresh = true, mem = 0, err = false, base = 10, angle = 'deg', invF = false, hypF = false, fe = false;
      let vals = [], ops = [], parens = 0, lastOp = null, lastVal = null;
      const bar = api.menubar([
        { label: '编辑(&E)', items: [{ label: '复制(&C)', key: 'Ctrl+C', action: copy }, { label: '粘贴(&P)', key: 'Ctrl+V', action: paste }] },
        { label: '查看(&V)', items: () => [{ label: '标准型(&T)', radio: !sci, action: () => setMode(false) }, { label: '科学型(&S)', radio: sci, action: () => setMode(true) }, '-', { label: '数字分组(&I)', checked: group, action: () => { group = !group; show(); } }] },
        { label: '帮助(&H)', items: [{ label: '帮助主题(&H)', action: () => api.S.launch('help', { topic: 'calc' }) }, '-', { label: '关于计算器(&A)', action: () => api.about({ app: '计算器', icon: 'calc' }) }] }
      ]);
      const wrap = document.createElement('div'); wrap.className = 'calc'; body.appendChild(wrap);
      function btn(k, cls) { return '<button class="cb' + (RED.has(k) ? ' r' : /^[0-9a-f]$|^(dot|neg)$/.test(k) ? ' b' : (sci && /^(sta|ave|sum|s|dat)$/.test(k)) ? ' d' : sci ? ' m' : ' b') + (cls ? ' ' + cls : '') + '" data-k="' + k + '">' + (LBL[k] || k.toUpperCase()) + '</button>'; }
      function build() {
        wrap.className = 'calc ' + (sci ? 'sci' : 'std');
        if (!sci) {
          wrap.innerHTML = '<input class="cd" readonly><div class="row1"><div class="mi xp-sunken"></div>' + btn('back', 'w') + btn('ce', 'w') + btn('c', 'w') + '</div>' +
            '<div class="grid">' + ['mc', '7', '8', '9', '/', 'sqrt', 'mr', '4', '5', '6', '*', 'pct', 'ms', '1', '2', '3', '-', 'inv', 'm+', '0', 'neg', 'dot', '+', '='].map(k => btn(k)).join('') + '</div>';
        } else {
          wrap.innerHTML = '<input class="cd" readonly>' +
            '<div class="srow"><fieldset class="rb"><label><input type="radio" name="cbase" value="16">十六进制</label><label><input type="radio" name="cbase" value="10" checked>十进制</label><label><input type="radio" name="cbase" value="8">八进制</label><label><input type="radio" name="cbase" value="2">二进制</label></fieldset>' +
            '<fieldset class="rb"><label><input type="radio" name="cang" value="deg" checked>角度</label><label><input type="radio" name="cang" value="rad">弧度</label><label><input type="radio" name="cang" value="grad">梯度</label></fieldset></div>' +
            '<div class="srow"><fieldset class="rb ck"><label><input type="checkbox" class="cinv">Inv</label><label><input type="checkbox" class="chyp">Hyp</label></fieldset><div class="par xp-sunken"></div>' + btn('back', 'w') + btn('ce', 'w') + btn('c', 'w') + '</div>' +
            '<div class="sgrid"><div class="g1">' + ['sta', 'fe', 'lp', 'rp', 'ave', 'dms', 'exp', 'ln', 'sum', 'sin', 'pow', 'log', 's', 'cos', 'cube', 'fact', 'dat', 'tan', 'sq', 'inv2'].map(k => btn(k)).join('') + '</div>' +
            '<div class="g2"><div class="mi xp-sunken"></div>' + ['mc', 'mr', 'ms', 'm+', 'pi'].map(k => btn(k)).join('') + '</div>' +
            '<div class="g3">' + ['7', '8', '9', '/', 'mod', 'and', '4', '5', '6', '*', 'or', 'xor', '1', '2', '3', '-', 'lsh', 'not', '0', 'neg', 'dot', '+', '=', 'int', 'a', 'b', 'c2', 'd', 'e', 'f'].map(k => k === 'c2' ? '<button class="cb b" data-k="c_hex">C</button>' : btn(k)).join('') + '</div></div>';
          qa('[name=cbase]', wrap).forEach(r => r.addEventListener('change', () => setBase(+r.value)));
          qa('[name=cang]', wrap).forEach(r => r.addEventListener('change', () => { angle = r.value; }));
          q('.cinv', wrap).addEventListener('change', e => { invF = e.target.checked; });
          q('.chyp', wrap).addEventListener('change', e => { hypF = e.target.checked; });
        }
        show(); enableKeys();
      }
      function setMode(s) {
        sci = s; api.store.set('sci', s);
        const r = api.win.getRect();
        api.win.setRect(s ? { w: 486, h: 346 } : { w: 262, h: 262 }); void r;
        if (!s && base !== 10) setBase(10);
        build();
      }
      function enableKeys() {
        qa('.cb', wrap).forEach(b => {
          const k = b.getAttribute('data-k');
          let dis = false;
          if (/^[0-9]$/.test(k)) dis = +k >= base;
          else if (/^[abdef]$|^c_hex$/.test(k)) dis = base !== 16;
          else if (base !== 10 && /^(dot|sqrt|pct|sin|cos|tan|dms|exp|fe|ln|log|pi|ave|sum|s|sta|dat)$/.test(k)) dis = true;
          else if (/^(ave|sum|s|dat)$/.test(k)) dis = true;
          b.disabled = dis;
        });
      }
      /* ---------- 数值显示 ---------- */
      const cur = () => (base === 10 ? parseFloat(disp) : parseInt(disp, base) || 0);
      function fmt(v) {
        if (!isFinite(v)) { err = true; return '函数输入无效。'; }
        if (base !== 10) { let n = Math.trunc(v); if (n < 0) n = n >>> 0; return n.toString(base).toUpperCase(); }
        if (Object.is(v, -0)) v = 0;
        let s;
        const a = Math.abs(v);
        if (fe || (a !== 0 && (a >= 1e32 || a < 1e-15))) s = v.toExponential(15).replace(/\.?0+e/, '.e').replace('e+', 'e+');
        else { s = String(parseFloat(v.toPrecision(16))); if (/e/.test(s)) s = v.toFixed(20).replace(/0+$/, ''); }
        if (s.indexOf('.') < 0 && s.indexOf('e') < 0) s += '.';
        return s;
      }
      function groupStr(s) {
        if (!group || err) return s;
        if (base !== 10) return s.replace(/\B(?=([0-9A-F]{4})+$)/g, ' ');
        const m = /^(-?)(\d+)(.*)$/.exec(s); if (!m) return s;
        return m[1] + m[2].replace(/\B(?=(\d{3})+(?!\d))/g, ',') + m[3];
      }
      function show() {
        const d = q('.cd', wrap); if (!d) return;
        let s = disp;
        if (base === 10 && !err && s.indexOf('.') < 0 && s.indexOf('e') < 0) s += '.';
        d.value = groupStr(s);
        qa('.mi', wrap).forEach(m => { m.textContent = mem !== 0 ? 'M' : ''; });
        const par = q('.par', wrap); if (par) par.textContent = parens ? '(=' + parens : '';
      }
      function setVal(v) { disp = fmt(v); if (base === 10) disp = disp.replace(/\.$/, ''); fresh = true; show(); }
      function setBase(b) { const v = err ? 0 : cur(); base = b; err = false; disp = fmt(v); if (base === 10) disp = disp.replace(/\.$/, ''); fresh = true; enableKeys(); show(); }
      function error(msg) { err = true; disp = msg; vals = []; ops = []; parens = 0; show(); api.S.sound('error'); }
      /* ---------- 运算 ---------- */
      function apply(op, a, b) {
        switch (op) {
          case '+': return a + b; case '-': return a - b; case '*': return a * b;
          case '/': if (b === 0) throw new Error('除数不能为零。'); return base === 10 ? a / b : Math.trunc(a / b);
          case 'mod': if (b === 0) throw new Error('除数不能为零。'); return a % b;
          case 'pow': return invF ? Math.pow(a, 1 / b) : Math.pow(a, b);
          case '&': return Math.trunc(a) & Math.trunc(b); case '|': return Math.trunc(a) | Math.trunc(b); case '^': return Math.trunc(a) ^ Math.trunc(b);
          case '<<': return invF ? Math.trunc(a) >> Math.trunc(b) : Math.trunc(a) << Math.trunc(b);
        }
        return b;
      }
      function reduce(minPrec) {
        while (ops.length && ops[ops.length - 1] !== '(' && PREC[ops[ops.length - 1]] >= minPrec) {
          const op = ops.pop(), b = vals.pop(), a = vals.pop();
          vals.push(apply(op, a, b));
        }
      }
      function binary(op) {
        if (err) return;
        try {
          if (fresh && ops.length && vals.length > ops.filter(o => o !== '(').length) { ops[ops.length - 1] = op; return; }
          vals.push(cur());
          // 标准型：从左到右；科学型：按优先级
          reduce(sci ? PREC[op] : 0);
          ops.push(op);
          setVal(vals[vals.length - 1]);
          lastOp = null;
        } catch (e) { error(e.message); }
      }
      function equals() {
        if (err) { clearAll(); return; }
        try {
          if (!ops.length && lastOp) { setVal(apply(lastOp, cur(), lastVal)); return; }
          if (!ops.length) { setVal(cur()); return; }
          const b = cur(); vals.push(b);
          lastOp = ops[ops.length - 1]; lastVal = b;
          while (ops.length) { if (ops[ops.length - 1] === '(') { ops.pop(); continue; } reduce(0); if (ops[ops.length - 1] === '(') ops.pop(); }
          parens = 0;
          setVal(vals.pop()); vals = [];
        } catch (e) { error(e.message); }
      }
      function unary(k) {
        if (err) return;
        let v = cur();
        const toRad = x => angle === 'deg' ? x * Math.PI / 180 : angle === 'grad' ? x * Math.PI / 200 : x;
        const fromRad = x => angle === 'deg' ? x * 180 / Math.PI : angle === 'grad' ? x * 200 / Math.PI : x;
        try {
          switch (k) {
            case 'sqrt': if (v < 0) throw new Error('函数输入无效。'); v = Math.sqrt(v); break;
            case 'pct': v = (vals.length ? vals[vals.length - 1] : 0) * v / 100; break;
            case 'inv': case 'inv2': if (v === 0) throw new Error('除数不能为零。'); v = 1 / v; break;
            case 'neg': if (!fresh && base === 10) { disp = disp[0] === '-' ? disp.slice(1) : (disp === '0' ? '0' : '-' + disp); show(); return; } v = -v; break;
            case 'sq': v = invF ? Math.sqrt(v) : v * v; break;
            case 'cube': v = invF ? Math.cbrt(v) : v * v * v; break;
            case 'fact': if (v < 0 || v > 170) throw new Error('函数输入无效。'); { let r = 1; const n = Math.round(v); for (let i = 2; i <= n; i++) r *= i; v = Number.isInteger(v) ? r : gamma(v + 1); } break;
            case 'ln': if (invF) v = Math.exp(v); else { if (v <= 0) throw new Error('函数输入无效。'); v = Math.log(v); } break;
            case 'log': if (invF) v = Math.pow(10, v); else { if (v <= 0) throw new Error('函数输入无效。'); v = Math.log10(v); } break;
            case 'sin': v = hypF ? (invF ? Math.asinh(v) : Math.sinh(v)) : invF ? fromRad(Math.asin(v)) : Math.sin(toRad(v)); break;
            case 'cos': v = hypF ? (invF ? Math.acosh(v) : Math.cosh(v)) : invF ? fromRad(Math.acos(v)) : Math.cos(toRad(v)); break;
            case 'tan': v = hypF ? (invF ? Math.atanh(v) : Math.tanh(v)) : invF ? fromRad(Math.atan(v)) : Math.tan(toRad(v)); break;
            case 'pi': v = invF ? Math.PI * 2 : Math.PI; break;
            case 'dms': { if (invF) { const d = Math.trunc(v), m = Math.trunc((v - d) * 100), s = ((v - d) * 100 - m) * 100; v = d + m / 60 + s / 3600; } else { const d = Math.trunc(v), mm = (v - d) * 60, m = Math.trunc(mm), s = (mm - m) * 60; v = d + m / 100 + s / 10000; } } break;
            case 'not': v = ~Math.trunc(v); break;
            case 'int': v = invF ? v - Math.trunc(v) : Math.trunc(v); break;
          }
          if (Math.abs(v) < 1e-15 && /^(sin|cos|tan)$/.test(k)) v = 0;
          setVal(v);
          if (sci) { const ci = q('.cinv', wrap), ch = q('.chyp', wrap); if (ci) ci.checked = invF = false; if (ch) ch.checked = hypF = false; }
        } catch (e) { error(e.message); }
      }
      function gamma(z) { const g = 7, p = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7]; if (z < 0.5) return Math.PI / (Math.sin(Math.PI * z) * gamma(1 - z)); z -= 1; let x = p[0]; for (let i = 1; i < g + 2; i++) x += p[i] / (z + i); const t = z + g + 0.5; return Math.sqrt(2 * Math.PI) * Math.pow(t, z + 0.5) * Math.exp(-t) * x; }
      function digit(d) {
        if (err) clearAll();
        if (fresh) { disp = d === '.' ? '0.' : d; fresh = false; }
        else {
          if (d === '.' && disp.indexOf('.') >= 0) return;
          if (disp.replace(/[-.]/g, '').length >= 32) return;
          disp = disp === '0' && d !== '.' ? d : disp + d;
        }
        show();
      }
      function clearAll() { disp = '0'; fresh = true; err = false; vals = []; ops = []; parens = 0; lastOp = null; show(); }
      function press(k) {
        if (/^[0-9]$/.test(k)) return digit(k);
        if (/^[abdef]$/.test(k)) return base === 16 ? digit(k.toUpperCase()) : null;
        switch (k) {
          case 'c_hex': if (base === 16) digit('C'); return;
          case 'dot': return digit('.');
          case 'back': if (err) return clearAll(); if (fresh) return; disp = disp.length > 1 ? disp.slice(0, -1) : '0'; if (disp === '-') disp = '0'; show(); return;
          case 'ce': if (err) return clearAll(); disp = '0'; fresh = true; show(); return;
          case 'c': return clearAll();
          case '+': case '-': case '*': case '/': return binary(k);
          case 'mod': return binary('mod'); case 'and': return binary('&'); case 'or': return binary('|'); case 'xor': return binary('^'); case 'lsh': return binary('<<'); case 'pow': return binary('pow');
          case '=': return equals();
          case 'mc': mem = 0; show(); return;
          case 'mr': setVal(mem); return;
          case 'ms': if (!err) { mem = cur(); fresh = true; show(); } return;
          case 'm+': if (!err) { mem += cur(); fresh = true; show(); } return;
          case 'lp': ops.push('('); parens++; vals.length; fresh = true; disp = '0'; show(); return;
          case 'rp': if (!parens) return; try { vals.push(cur()); while (ops.length && ops[ops.length - 1] !== '(') reduce(0); ops.pop(); parens--; setVal(vals.pop()); } catch (e) { error(e.message); } return;
          case 'fe': fe = !fe; if (fresh) setVal(cur()); return;
          case 'exp': if (base === 10 && !fresh && disp.indexOf('e') < 0) { disp += 'e+'; show(); } return;
          case 'sta': api.msgbox({ title: '统计框', icon: 'info', text: '统计框在此复刻版本中不可用。' }); return;
          default: return unary(k);
        }
      }
      wrap.addEventListener('click', e => { const b = e.target.closest('.cb'); if (!b || b.disabled) return; press(b.getAttribute('data-k')); });
      function copy() { try { navigator.clipboard.writeText(q('.cd', wrap).value); } catch (e) {} }
      async function paste() { try { const t = (await navigator.clipboard.readText()).trim(); const v = parseFloat(t); if (!isNaN(v)) { disp = String(v); fresh = false; show(); } } catch (e) {} }
      api.listen(body, 'keydown', e => {
        if (e.target.closest('input[type=text]:not(.cd)')) return;
        const k = e.key;
        if (e.ctrlKey && (k === 'c' || k === 'C')) { copy(); return; }
        if (e.ctrlKey && (k === 'v' || k === 'V')) { paste(); return; }
        if (e.altKey && k.length === 1 && bar.openByKey(k.toLowerCase())) { e.preventDefault(); return; }
        const map = { Enter: '=', '=': '=', Backspace: 'back', Escape: 'c', Delete: 'ce', '.': 'dot', ',': 'dot', '%': 'pct', r: 'inv', R: 'inv', '@': 'sqrt', F9: 'neg', '+': '+', '-': '-', '*': '*', '/': '/', '(': 'lp', ')': 'rp', '^': 'pow' };
        let key = (/^[a-fA-F]$/.test(k) && base === 16) ? (k.toLowerCase() === 'c' ? 'c_hex' : k.toLowerCase()) : (map[k] || (/^[0-9]$/.test(k) ? k : null));
        if (!key) return;
        e.preventDefault();
        const b = q('.cb[data-k="' + key + '"]', wrap);
        if (b) { b.classList.add('down'); setTimeout(() => b.classList.remove('down'), 90); if (b.disabled) return; }
        press(key);
      });
      body.tabIndex = -1;
      api.win.on('focus', () => setTimeout(() => body.focus({ preventScroll: true }), 0));
      build();
      setTimeout(() => body.focus({ preventScroll: true }), 0);
    }
  };
})();
