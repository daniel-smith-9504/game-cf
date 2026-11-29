/* iPadOS · 计算器：标准 + 横向/宽屏科学模式，真实运算（浮点修正）、历史、长按复制 */
(function () {
  'use strict';
  const NS = OSSim.ns.ipados;
  const U = OSSim.u;
  NS.defineApp({
    id: 'calculator', name: '计算器', category: '实用工具', statusBar: 'light', bg: '#000',
    render(view, api) {
      let cur = '0', acc = null, op = null, fresh = true, hist = [], rad = true, sec2 = false, mem = 0, lastOp = null, lastArg = null;
      const BTN = [
        ['AC', 'fn'], ['±', 'fn'], ['%', 'fn'], ['÷', 'op'],
        ['7', 'n'], ['8', 'n'], ['9', 'n'], ['×', 'op'],
        ['4', 'n'], ['5', 'n'], ['6', 'n'], ['−', 'op'],
        ['1', 'n'], ['2', 'n'], ['3', 'n'], ['+', 'op'],
        ['0', 'n zero'], ['.', 'n'], ['=', 'op eq']
      ];
      const SCI = [['(', 'sc'], [')', 'sc'], ['mc', 'sc'], ['m+', 'sc'], ['m−', 'sc'], ['mr', 'sc'],
        ['2nd', 'sc'], ['x²', 'sc'], ['x³', 'sc'], ['xʸ', 'sc'], ['eˣ', 'sc'], ['10ˣ', 'sc'],
        ['¹⁄ₓ', 'sc'], ['²√x', 'sc'], ['³√x', 'sc'], ['ʸ√x', 'sc'], ['ln', 'sc'], ['log₁₀', 'sc'],
        ['x!', 'sc'], ['sin', 'sc'], ['cos', 'sc'], ['tan', 'sc'], ['e', 'sc'], ['EE', 'sc'],
        ['Rad', 'sc'], ['sinh', 'sc'], ['cosh', 'sc'], ['tanh', 'sc'], ['π', 'sc'], ['Rand', 'sc']];
      view.innerHTML = '<div class="calc"><div class="calc-hist"></div><div class="calc-disp"><div class="calc-num"></div></div><div class="calc-body"><div class="calc-sci"></div><div class="calc-pad"></div></div></div>';
      const root = U.q('.calc', view), num = U.q('.calc-num', view), padEl = U.q('.calc-pad', view), sciEl = U.q('.calc-sci', view), histEl = U.q('.calc-hist', view);
      padEl.innerHTML = BTN.map(b => '<button class="cb ' + b[1] + '" data-k="' + b[0] + '">' + b[0] + '</button>').join('');
      function paintSci() { sciEl.innerHTML = SCI.map(b => { let t = b[0]; if (t === 'Rad') t = rad ? 'Rad' : 'Deg'; if (sec2) t = ({ 'x²': '', 'sin': 'sin⁻¹', 'cos': 'cos⁻¹', 'tan': 'tan⁻¹', 'ln': 'ln', 'eˣ': 'eˣ' })[t] || t; return '<button class="cb sc' + (b[0] === '2nd' && sec2 ? ' on' : '') + '" data-k="' + b[0] + '">' + t + '</button>'; }).join(''); }
      paintSci();
      function fmt(s) {
        if (s === 'Error') return s;
        let n = Number(s);
        if (!isFinite(n)) return '错误';
        if (/e/.test(s) || Math.abs(n) >= 1e9 && !/\.$/.test(s)) { if (Math.abs(n) >= 1e15 || (Math.abs(n) < 1e-6 && n !== 0)) return n.toExponential(5).replace(/\.?0+e/, 'e'); }
        const neg = s[0] === '-'; let [i, d] = s.replace('-', '').split('.');
        i = i.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
        return (neg ? '-' : '') + i + (d != null ? '.' + d : '');
      }
      function show() {
        const t = fmt(cur); num.textContent = t;
        const w = root.clientWidth || 400, lim = Math.max(40, Math.min(92, (w - 40) / Math.max(4, t.length) * 1.8));
        num.style.fontSize = Math.min(92, lim) + 'px';
        U.qa('.cb.op', padEl).forEach(b => b.classList.toggle('on', !!op && fresh && b.getAttribute('data-k') === op));
        U.q('[data-k="AC"]', padEl).textContent = (cur !== '0' || !fresh) && acc === null && cur !== '0' ? 'C' : (cur !== '0' ? 'C' : 'AC');
      }
      const clean = n => { if (!isFinite(n)) return 'Error'; return String(+n.toPrecision(12)); };
      function calc(a, o, b) {
        a = +a; b = +b;
        switch (o) { case '+': return a + b; case '−': return a - b; case '×': return a * b; case '÷': return b === 0 ? NaN : a / b; case 'xʸ': return Math.pow(a, b); case 'ʸ√x': return Math.pow(a, 1 / b); case 'EE': return a * Math.pow(10, b); }
        return b;
      }
      function equals() {
        if (op) { const a = acc, b = cur; const r = clean(calc(a, op, b)); hist.unshift(fmt(String(a)) + ' ' + op + ' ' + fmt(b) + ' = ' + fmt(r)); lastOp = op; lastArg = b; cur = r; acc = null; op = null; fresh = true; }
        else if (lastOp && !fresh) { cur = clean(calc(cur, lastOp, lastArg)); }
        else if (lastOp) { const r = clean(calc(cur, lastOp, lastArg)); hist.unshift(fmt(cur) + ' ' + lastOp + ' ' + fmt(lastArg) + ' = ' + fmt(r)); cur = r; }
        hist.length = Math.min(hist.length, 30); paintHist();
      }
      function paintHist() { histEl.innerHTML = hist.slice(0, 4).map(h => '<div>' + h + '</div>').join(''); }
      const fact = n => { if (n < 0 || n !== Math.floor(n) || n > 170) return NaN; let r = 1; for (let i = 2; i <= n; i++) r *= i; return r; };
      function unary(k) {
        const x = +cur, tr = v => rad ? v : v * Math.PI / 180, inv = v => rad ? v : v * 180 / Math.PI;
        const f = {
          'x²': x * x, 'x³': x * x * x, 'eˣ': Math.exp(x), '10ˣ': Math.pow(10, x), '¹⁄ₓ': 1 / x, '²√x': Math.sqrt(x), '³√x': Math.cbrt(x), 'ln': Math.log(x), 'log₁₀': Math.log10(x), 'x!': fact(x),
          'sin': sec2 ? inv(Math.asin(x)) : Math.sin(tr(x)), 'cos': sec2 ? inv(Math.acos(x)) : Math.cos(tr(x)), 'tan': sec2 ? inv(Math.atan(x)) : Math.tan(tr(x)),
          'sinh': Math.sinh(x), 'cosh': Math.cosh(x), 'tanh': Math.tanh(x)
        }[k];
        cur = clean(Math.abs(f) < 1e-14 ? 0 : f); fresh = true;
      }
      function press(k) {
        if (cur === 'Error' && k !== 'AC') { cur = '0'; }
        if (/^\d$/.test(k)) { if (fresh) { cur = k; fresh = false; } else if (cur.replace(/[-.]/g, '').length < 9) cur = cur === '0' ? k : cur + k; }
        else if (k === '.') { if (fresh) { cur = '0.'; fresh = false; } else if (cur.indexOf('.') < 0) cur += '.'; }
        else if (k === 'AC' || k === 'C') { if (k === 'C' || cur !== '0') { cur = '0'; fresh = true; if (!op) { acc = null; } } else { acc = null; op = null; lastOp = null; } }
        else if (k === '±') { cur = cur[0] === '-' ? cur.slice(1) : cur === '0' ? '-0' : '-' + cur; fresh = false; }
        else if (k === '%') { cur = clean(+cur / 100); fresh = true; }
        else if (['+', '−', '×', '÷', 'xʸ', 'ʸ√x', 'EE'].indexOf(k) >= 0) { if (op && !fresh) equals(); acc = cur; op = k; fresh = true; }
        else if (k === '=') equals();
        else if (k === 'π') { cur = String(Math.PI); fresh = true; } else if (k === 'e') { cur = String(Math.E); fresh = true; } else if (k === 'Rand') { cur = clean(Math.random()); fresh = true; }
        else if (k === '2nd') { sec2 = !sec2; paintSci(); } else if (k === 'Rad') { rad = !rad; paintSci(); }
        else if (k === 'mc') mem = 0; else if (k === 'm+') mem += +cur; else if (k === 'm−') mem -= +cur; else if (k === 'mr') { cur = clean(mem); fresh = true; }
        else if (k === '(' || k === ')') { api.toast('括号表达式请直接按顺序运算'); }
        else unary(k);
        show();
      }
      U.on(root, 'click', '.cb', (e, b) => { NS.haptic(6); api.sys.beep && api.sys.beep('click'); press(b.getAttribute('data-k')); });
      api.listen(window, 'keydown', e => {
        if (!api.isActive() || e.metaKey || e.ctrlKey) return;
        const m = { '*': '×', '/': '÷', '-': '−', Enter: '=', '=': '=', Escape: 'AC', c: 'AC', Backspace: 'bk', '%': '%' };
        const k = m[e.key] || e.key;
        if (k === 'bk') { if (!fresh && cur.length > 1) cur = cur.slice(0, -1); else cur = '0', fresh = true; show(); e.preventDefault(); }
        else if (/^[\d.+×÷−=%]$/.test(k) || k === 'AC') { press(k); e.preventDefault(); }
      });
      num.addEventListener('contextmenu', e => { e.preventDefault(); try { navigator.clipboard.writeText(cur); api.toast('已拷贝'); } catch (x) {} });
      num.addEventListener('dblclick', () => { try { navigator.clipboard.writeText(cur); api.toast('已拷贝'); } catch (x) {} });
      const ro = new ResizeObserver(() => { root.classList.toggle('wide', root.clientWidth > 700); show(); });
      ro.observe(root); api.cleanup(() => ro.disconnect());
      show();
      return { onShow() { show(); } };
    }
  });
})();
