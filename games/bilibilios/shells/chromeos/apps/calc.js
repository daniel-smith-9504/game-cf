/* ===========================================================
   ChromeOS · apps/calc.js —— 计算器（标准 / 科学，键盘输入，历史记录）
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.chromeos;
  const { h, q, qa, esc } = OSSim.u;

  NS.defineApp({
    id: 'calculator', name: '计算器', w: 360, h: 580, minW: 300, minH: 460, keywords: ['calculator', 'jisuanqi', '计算'],
    render(body, api) {
      let expr = '', res = '0', hist = [], sci = false, justEval = false, deg = true;
      body.classList.add('cr-calc');
      body.innerHTML = '<div class="ca-disp"><div class="ca-hist"></div><div class="ca-expr"></div><div class="ca-res">0</div></div><div class="ca-pad"></div>';
      const dE = q('.ca-expr', body), dR = q('.ca-res', body), dH = q('.ca-hist', body), pad = q('.ca-pad', body);
      const std = [['C', 'AC', 'fn'], ['(', '(', 'fn'], [')', ')', 'fn'], ['÷', '÷', 'op'],
        ['7'], ['8'], ['9'], ['×', '×', 'op'], ['4'], ['5'], ['6'], ['−', '−', 'op'], ['1'], ['2'], ['3'], ['+', '+', 'op'], ['±', '±', 'fn'], ['0'], ['.'], ['=', '=', 'eq']];
      const sciKeys = [['sin', 'sin', 'sf'], ['cos', 'cos', 'sf'], ['tan', 'tan', 'sf'], ['π', 'π', 'sf'], ['ln', 'ln', 'sf'], ['log', 'log', 'sf'], ['√', '√', 'sf'], ['^', 'xʸ', 'sf'], ['e', 'e', 'sf'], ['!', 'n!', 'sf'], ['%', '%', 'sf'], ['DEG', 'DEG', 'sf']];
      function drawPad() {
        pad.className = 'ca-pad' + (sci ? ' sci' : '');
        pad.innerHTML = (sci ? '<div class="ca-sci">' + sciKeys.map(k => '<button class="ca-k ' + k[2] + '" data-k="' + k[0] + '">' + (k[0] === 'DEG' ? (deg ? 'DEG' : 'RAD') : k[1]) + '</button>').join('') + '</div>' : '') +
          '<div class="ca-std">' + std.map(k => '<button class="ca-k ' + (k[2] || 'num') + '" data-k="' + k[0] + '">' + (k[1] || k[0]) + '</button>').join('') + '</div>';
      }
      const bt = '<button class="cr-ib ca-tg" title="科学计算器">' + NS.ic('functions') + '</button>';
      q('.cr-cap', api.win.el).querySelector('.cap-slot').innerHTML = bt;
      q('.ca-tg', api.win.el).addEventListener('click', () => { sci = !sci; q('.ca-tg', api.win.el).classList.toggle('on', sci); drawPad(); api.win.setRect({ w: sci ? 520 : 360 }); });

      function fact(n) { if (n < 0 || n !== Math.floor(n) || n > 170) return NaN; let r = 1; for (let i = 2; i <= n; i++) r *= i; return r; }
      function evaluate(s) {
        let t = s.replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-').replace(/π/g, '(' + Math.PI + ')').replace(/\be\b/g, '(' + Math.E + ')').replace(/\^/g, '**').replace(/√/g, 'sqrt');
        t = t.replace(/(\d+(?:\.\d+)?)!/g, 'fact($1)').replace(/(\d+(?:\.\d+)?)%/g, '($1/100)');
        if (!/^[0-9+\-*/().,\sa-z]*$/.test(t)) throw 0;
        const open = (t.match(/\(/g) || []).length, close = (t.match(/\)/g) || []).length; t += ')'.repeat(Math.max(0, open - close));
        const r = (deg ? Math.PI / 180 : 1);
        const f = new Function('sin', 'cos', 'tan', 'ln', 'log', 'sqrt', 'fact', '"use strict";return (' + t + ')');
        const v = f(x => Math.sin(x * r), x => Math.cos(x * r), x => Math.tan(x * r), Math.log, Math.log10, Math.sqrt, fact);
        if (typeof v !== 'number') throw 0; return v;
      }
      const fmt = v => { if (!isFinite(v)) return '错误'; let s = String(+v.toPrecision(12)); if (/e/.test(s)) return s; const [a, b] = s.split('.'); return a.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (b ? '.' + b : ''); };
      function paint() { dE.textContent = expr; dR.textContent = res; dH.innerHTML = hist.slice(-3).map(x => '<div>' + esc(x) + '</div>').join(''); dR.style.fontSize = res.length > 12 ? '32px' : res.length > 9 ? '40px' : '52px'; }
      function live() { try { if (expr && /[0-9)πe!%]$/.test(expr)) { const v = evaluate(expr); res = fmt(v); } } catch (e) {} }
      function press(k) {
        if (k === 'C') { expr = ''; res = '0'; justEval = false; }
        else if (k === '=') { if (!expr) return; try { const v = evaluate(expr); const r = fmt(v); hist.push(expr + ' = ' + r); expr = String(+v.toPrecision(12)); res = r; justEval = true; if (!isFinite(v)) { expr = ''; } } catch (e) { res = '错误'; justEval = true; expr = ''; } }
        else if (k === 'DEG') { deg = !deg; drawPad(); live(); }
        else if (k === '±') { if (/^-?\d+(\.\d+)?$/.test(expr)) expr = expr[0] === '-' ? expr.slice(1) : '-' + expr; else if (!expr) expr = '-'; live(); }
        else {
          const isOp = /[+×÷−^]/.test(k);
          if (justEval && !isOp) { expr = ''; }
          justEval = false;
          if (['sin', 'cos', 'tan', 'ln', 'log', '√'].indexOf(k) >= 0) expr += k + '(';
          else if (isOp && /[+×÷−^]$/.test(expr)) expr = expr.slice(0, -1) + k;
          else if (isOp && !expr) { if (k === '−') expr = '−'; }
          else if (k === '.') { const last = expr.split(/[+×÷−^()]/).pop(); if (last.indexOf('.') < 0) expr += last ? '.' : '0.'; }
          else expr += k;
          live();
        }
        paint();
      }
      pad.addEventListener('click', e => { const b = e.target.closest('.ca-k'); if (b) press(b.getAttribute('data-k')); });
      const keyMap = { '*': '×', '/': '÷', '-': '−' };
      body.tabIndex = 0;
      const kd = e => {
        if (!api.win.isActive) return;
        const k = e.key;
        if (/^[0-9.+()^!%]$/.test(k)) press(k); else if (keyMap[k]) press(keyMap[k]);
        else if (k === 'Enter' || k === '=') press('='); else if (k === 'Escape') press('C');
        else if (k === 'Backspace') { expr = expr.slice(0, -1); justEval = false; res = expr ? res : '0'; live(); if (!expr) res = '0'; paint(); }
        else return; e.preventDefault();
      };
      api.S.ctx.listen(window, 'keydown', kd);
      drawPad(); paint();
    }
  });
})();
