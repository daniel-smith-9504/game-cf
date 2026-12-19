/* Win10 · 计算器：标准 / 科学 / 程序员（简版）/ 历史记录；键盘输入；内存键 */
(function () {
  'use strict';
  const NS = OSSim.ns.win10;
  NS.defineApp({
    id: 'calc', name: '计算器', icon: 'calc', keywords: 'calc calculator 计算器', chrome: 'uwp', dark: true, w: 322, h: 500, minW: 322, minH: 480, title: '计算器',
    render(body, api) {
      let mode = 'std', cur = '0', expr = '', acc = null, op = null, fresh = true, mem = null, hist = [], deg = true, showHist = false;
      const fmt = n => { if (!isFinite(n)) return '无法除以零'; let s = String(+n.toPrecision(15)); if (/e/.test(s)) return s; const [i, d] = s.split('.'); return i.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (d != null ? '.' + d : ''); };
      const num = () => parseFloat(cur.replace(/,/g, ''));
      const SCI = [['2nd', 'sq'], ['π', 'pi'], ['e', 'e'], ['CE', 'ce'], ['⌫', 'bs'], ['x²', 'sq'], ['1/x', 'inv'], ['|x|', 'abs'], ['exp', 'exp'], ['mod', '%']];
      const STD = [['%', 'pct'], ['CE', 'ce'], ['C', 'c'], ['⌫', 'bs'], ['1/x', 'inv'], ['x²', 'sq'], ['²√x', 'sqrt'], ['÷', '/'], ['7'], ['8'], ['9'], ['×', '*'], ['4'], ['5'], ['6'], ['−', '-'], ['1'], ['2'], ['3'], ['+', '+'], ['±', 'neg'], ['0'], ['.'], ['=', '=']];
      function draw() {
        body.innerHTML = '<div class="cl"><div class="cl-h"><span class="cl-m">' + (mode === 'sci' ? '科学' : '标准') + '</span><i class="cl-mode" data-tip="切换模式">' + NS.g('menu', 16) + '</i><i class="cl-hist" data-tip="历史记录">' + NS.g('history', 16) + '</i></div>' +
          '<div class="cl-e">' + expr + '</div><div class="cl-d" style="font-size:' + (cur.length > 14 ? 26 : cur.length > 10 ? 34 : 46) + 'px">' + cur + '</div>' +
          '<div class="cl-mem">' + ['MC', 'MR', 'M+', 'M−', 'MS'].map(m => '<span data-m="' + m + '" class="' + ((m === 'MC' || m === 'MR') && mem == null ? 'off' : '') + '">' + m + '</span>').join('') + '</div>' +
          (mode === 'sci' ? '<div class="cl-sci">' + ['sin', 'cos', 'tan', 'log', 'ln', '√', 'x³', 'n!', '10ˣ', deg ? 'DEG' : 'RAD'].map(k => '<button data-f="' + k + '">' + k + '</button>').join('') + '</div>' : '') +
          '<div class="cl-k">' + STD.map(k => '<button data-k="' + (k[1] || k[0]) + '" class="' + (/^[0-9.]$/.test(k[0]) ? 'n' : k[0] === '=' ? 'eq' : '') + '">' + k[0] + '</button>').join('') + '</div>' +
          (showHist ? '<div class="cl-hp"><div class="cl-hh">历史记录 <a data-clr>清除</a></div>' + (hist.length ? hist.slice().reverse().map(h => '<div class="cl-hi" data-r="' + h[1] + '"><small>' + h[0] + '</small><b>' + fmt(h[1]) + '</b></div>').join('') : '<div class="cl-hn">尚无历史记录</div>') + '</div>' : '') + '</div>';
      }
      function setCur(v) { cur = typeof v === 'number' ? fmt(v) : v; }
      function calc(a, o, b) { return o === '+' ? a + b : o === '-' ? a - b : o === '*' ? a * b : o === '/' ? (b === 0 ? NaN : a / b) : b; }
      const sym = { '+': '+', '-': '−', '*': '×', '/': '÷' };
      function press(k) {
        if (cur === '无法除以零' && k !== 'c' && k !== 'ce') { cur = '0'; expr = ''; acc = null; op = null; }
        if (/^[0-9]$/.test(k)) { if (fresh) { cur = k; fresh = false; } else if (cur.replace(/[,.-]/g, '').length < 16) { cur = cur === '0' ? k : cur === '-0' ? '-' + k : cur.indexOf('.') >= 0 ? cur + k : fmt(parseFloat(cur.replace(/,/g, '') + k)); } }
        else if (k === '.') { if (fresh) { cur = '0.'; fresh = false; } else if (cur.indexOf('.') < 0) cur += '.'; }
        else if ('+-*/'.indexOf(k) >= 0 && k.length === 1) { const n = num(); if (op && !fresh) { acc = calc(acc, op, n); setCur(acc); } else acc = n; op = k; expr = fmt(acc) + ' ' + sym[k] + ' '; fresh = true; }
        else if (k === '=') { if (op) { const n = num(), r = calc(acc, op, n); hist.push([fmt(acc) + ' ' + sym[op] + ' ' + fmt(n) + ' =', r]); expr = ''; setCur(r); acc = null; op = null; fresh = true; } }
        else if (k === 'c') { cur = '0'; expr = ''; acc = null; op = null; fresh = true; } else if (k === 'ce') { cur = '0'; fresh = true; }
        else if (k === 'bs') { if (!fresh) { cur = cur.slice(0, -1); if (cur === '' || cur === '-') cur = '0'; else if (cur.indexOf('.') < 0) cur = fmt(parseFloat(cur.replace(/,/g, ''))); } }
        else if (k === 'neg') { if (cur !== '0') cur = cur[0] === '-' ? cur.slice(1) : '-' + cur; }
        else if (k === 'pct') { const n = op ? acc * num() / 100 : 0; setCur(n); fresh = true; }
        else if (k === 'inv') { expr = '1/(' + cur + ')'; setCur(1 / num()); fresh = true; } else if (k === 'sq') { expr = 'sqr(' + cur + ')'; setCur(num() * num()); fresh = true; }
        else if (k === 'sqrt') { expr = '√(' + cur + ')'; setCur(Math.sqrt(num())); fresh = true; } else if (k === 'abs') { setCur(Math.abs(num())); }
        draw();
      }
      function sci(f) {
        const n = num(), r = deg ? Math.PI / 180 : 1; let v;
        if (f === 'DEG' || f === 'RAD') { deg = !deg; draw(); return; }
        v = { sin: Math.sin(n * r), cos: Math.cos(n * r), tan: Math.tan(n * r), log: Math.log10(n), ln: Math.log(n), '√': Math.sqrt(n), 'x³': n * n * n, '10ˣ': Math.pow(10, n), 'n!': (() => { let p = 1; for (let i = 2; i <= Math.min(170, Math.round(n)); i++) p *= i; return n < 0 ? NaN : p; })() }[f];
        expr = f + '(' + cur + ')'; setCur(Math.abs(v) < 1e-14 ? 0 : v); fresh = true; draw();
      }
      body.addEventListener('click', e => {
        const k = e.target.closest('[data-k]'), f = e.target.closest('[data-f]'), m = e.target.closest('[data-m]');
        if (k) press(k.dataset.k); else if (f) sci(f.dataset.f);
        else if (m) { const t = m.dataset.m, n = num(); if (t === 'MC') mem = null; else if (t === 'MR' && mem != null) { setCur(mem); fresh = true; } else if (t === 'M+') mem = (mem || 0) + n; else if (t === 'M−') mem = (mem || 0) - n; else if (t === 'MS') mem = n; draw(); }
        else if (e.target.closest('.cl-mode')) { mode = mode === 'std' ? 'sci' : 'std'; api.win.setRect({ h: mode === 'sci' ? 560 : 500 }); draw(); }
        else if (e.target.closest('.cl-hist')) { showHist = !showHist; draw(); }
        else if (e.target.closest('[data-clr]')) { hist = []; draw(); }
        else if (e.target.closest('.cl-hi')) { setCur(+e.target.closest('.cl-hi').dataset.r); fresh = true; showHist = false; draw(); }
      });
      api.listen(api.win.el, 'keydown', e => {
        const k = e.key; if (/^[0-9.]$/.test(k)) press(k); else if ('+-*/'.indexOf(k) >= 0) press(k); else if (k === 'Enter' || k === '=') press('='); else if (k === 'Backspace') press('bs'); else if (k === 'Escape') press('c'); else if (k === 'Delete') press('ce'); else return;
        e.preventDefault();
      });
      body.parentElement.tabIndex = 0; draw(); setTimeout(() => body.parentElement.focus(), 40);
    }
  });
})();
