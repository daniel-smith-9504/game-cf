/* ===========================================================
   iOS · 计算器（iOS 18：表达式显示、⌫/AC 键、左下角模式键、科学计算、历史记录）
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ios;
  const U = OSSim.u;

  /* ---------- 表达式求值（调度场算法，不用 eval） ---------- */
  const PREC = { '+': 1, '−': 1, '×': 2, '÷': 2, '^': 3 };
  const FUNCS = {
    sin: x => Math.sin(x), cos: x => Math.cos(x), tan: x => Math.tan(x), ln: x => Math.log(x), log: x => Math.log10(x),
    '√': x => Math.sqrt(x), '∛': x => Math.cbrt(x), sinh: Math.sinh, cosh: Math.cosh, tanh: Math.tanh,
    'sin⁻¹': Math.asin, 'cos⁻¹': Math.acos, 'tan⁻¹': Math.atan
  };
  function tokenize(s) {
    const out = []; let i = 0;
    while (i < s.length) {
      const c = s[i];
      if (/[0-9.]/.test(c)) { let j = i; while (j < s.length && /[0-9.]/.test(s[j])) j++; out.push({ t: 'n', v: parseFloat(s.slice(i, j)) }); i = j; continue; }
      if (c === 'e' && s.slice(i, i + 1) === 'e' && !/[a-z]/.test(s[i + 1] || '')) { out.push({ t: 'n', v: Math.E }); i++; continue; }
      if (c === 'π') { out.push({ t: 'n', v: Math.PI }); i++; continue; }
      if ('+−×÷^'.includes(c)) { out.push({ t: 'o', v: c }); i++; continue; }
      if (c === '%') { out.push({ t: '%' }); i++; continue; }
      if (c === '!') { out.push({ t: '!' }); i++; continue; }
      if (c === '(' || c === ')') { out.push({ t: c }); i++; continue; }
      const f = Object.keys(FUNCS).sort((a, b) => b.length - a.length).find(k => s.startsWith(k, i));
      if (f) { out.push({ t: 'f', v: f }); i += f.length; continue; }
      i++;
    }
    return out;
  }
  function fact(n) { if (n < 0 || n > 170 || n % 1) return NaN; let r = 1; for (let i = 2; i <= n; i++) r *= i; return r; }
  function evaluate(expr) {
    const tk = tokenize(expr);
    // 一元负号：开头或运算符后的 − 视为 0−
    const fixed = [];
    tk.forEach((t, i) => {
      const prev = fixed[fixed.length - 1];
      if (t.t === 'o' && t.v === '−' && (!prev || prev.t === 'o' || prev.t === '(')) { fixed.push({ t: 'n', v: 0 }); }
      // 隐式乘法：数字/右括号 后接 函数/左括号/常数
      if (prev && (prev.t === 'n' || prev.t === ')' || prev.t === '%' || prev.t === '!') && (t.t === 'f' || t.t === '(' || t.t === 'n')) fixed.push({ t: 'o', v: '×' });
      fixed.push(t);
    });
    const out = [], ops = [];
    const apply = () => {
      const o = ops.pop();
      if (o.t === 'f') { const a = out.pop(); out.push(FUNCS[o.v](a)); return; }
      const b = out.pop(), a = out.pop();
      if (a === undefined || b === undefined) throw new Error('bad');
      let bv = b;
      if (b && b.pct) bv = (o.v === '+' || o.v === '−') ? a * b.v / 100 : b.v / 100;
      const av = a && a.pct ? a.v / 100 : a;
      out.push(o.v === '+' ? av + bv : o.v === '−' ? av - bv : o.v === '×' ? av * bv : o.v === '÷' ? av / bv : Math.pow(av, bv));
    };
    fixed.forEach(t => {
      if (t.t === 'n') out.push(t.v);
      else if (t.t === '%') { const a = out.pop(); out.push({ pct: true, v: a && a.pct ? a.v / 100 : a }); }
      else if (t.t === '!') out.push(fact(out.pop()));
      else if (t.t === 'f' || t.t === '(') ops.push(t);
      else if (t.t === ')') { while (ops.length && ops[ops.length - 1].t !== '(') apply(); ops.pop(); if (ops.length && ops[ops.length - 1].t === 'f') apply(); }
      else if (t.t === 'o') {
        while (ops.length) {
          const top = ops[ops.length - 1];
          if (top.t === 'f' || (top.t === 'o' && (PREC[top.v] > PREC[t.v] || (PREC[top.v] === PREC[t.v] && t.v !== '^')))) apply(); else break;
        }
        ops.push(t);
      }
    });
    while (ops.length) { if (ops[ops.length - 1].t === '(') ops.pop(); else apply(); }
    let r = out.pop();
    if (r && r.pct) r = r.v / 100;
    return r;
  }
  function fmt(n, maxDigits) {
    if (typeof n !== 'number' || !isFinite(n)) return '错误';
    maxDigits = maxDigits || 9;
    if (Math.abs(n) >= Math.pow(10, maxDigits) || (Math.abs(n) < 1e-8 && n !== 0)) {
      return n.toExponential(Math.max(1, maxDigits - 5)).replace(/\.?0+e/, 'e').replace('e+', 'e');
    }
    let s = parseFloat(n.toPrecision(maxDigits)).toString();
    const neg = s[0] === '-'; if (neg) s = s.slice(1);
    let [ip, fp] = s.split('.');
    ip = ip.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return (neg ? '-' : '') + ip + (fp ? '.' + fp : '');
  }
  function prettyExpr(s) { return s.replace(/(\d+)(\.\d*)?/g, (m, a, b) => a.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (b || '')); }

  const OPS = { '÷': 'divide', '×': 'multiply', '−': 'minus', '+': 'plus', '=': 'equal' };
  function opSVG(o) {
    const d = { '÷': '<circle cx="12" cy="6.2" r="1.7"/><circle cx="12" cy="17.8" r="1.7"/><path d="M4.5 12h15" stroke-width="2.4"/>',
      '×': '<path d="M6 6l12 12M18 6 6 18" stroke-width="2.4"/>', '−': '<path d="M4.5 12h15" stroke-width="2.4"/>',
      '+': '<path d="M12 4.5v15M4.5 12h15" stroke-width="2.4"/>', '=': '<path d="M4.5 8.5h15M4.5 15.5h15" stroke-width="2.4"/>',
      '±': '<path d="M7 3.5v8M3 7.5h8M13 20.5l8-17" stroke-width="2"/><path d="M14.5 17.5h7" stroke-width="2"/>',
      '%': '<circle cx="6.8" cy="6.8" r="2.6" fill="none" stroke-width="2"/><circle cx="17.2" cy="17.2" r="2.6" fill="none" stroke-width="2"/><path d="M18.5 4.5 5.5 19.5" stroke-width="2"/>',
      '⌫': '<path d="M8.5 5h11a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-11L2.5 12z" fill="none" stroke-width="1.9"/><path d="M11 9l6 6M17 9l-6 6" stroke-width="1.9"/>',
      'mode': '<rect x="5" y="2.5" width="14" height="19" rx="3" fill="none" stroke-width="1.9"/><rect x="7.6" y="5.2" width="8.8" height="3.6" rx="1" fill="currentColor" stroke="none"/><circle cx="8.6" cy="12.6" r="1.1" fill="currentColor" stroke="none"/><circle cx="12" cy="12.6" r="1.1" fill="currentColor" stroke="none"/><circle cx="15.4" cy="12.6" r="1.1" fill="currentColor" stroke="none"/><circle cx="8.6" cy="16.6" r="1.1" fill="currentColor" stroke="none"/><circle cx="12" cy="16.6" r="1.1" fill="currentColor" stroke="none"/><circle cx="15.4" cy="16.6" r="1.1" fill="currentColor" stroke="none"/>' }[o];
    return '<svg viewBox="0 0 24 24" width="30" height="30" fill="currentColor" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">' + d + '</svg>';
  }

  NS.defineApp({
    id: 'calculator', name: '计算器', icon: 'calculator', category: 'util', statusBar: 'light', bg: '#000',
    shortcuts: [{ title: '拷贝上一个结果', icon: 'square-on-square', action: 'copy' }],
    render(view, api) {
      let expr = '', result = null, justEval = false, sci = api.store.get('sci', false);
      let history = api.store.get('history', []);
      const root = U.h('<div class="calc' + (sci ? ' calc-sci' : '') + '">' +
        '<div class="calc-top"><button class="calc-hist ios-btn">' + NS.sf('list-bullet', { size: 24, weight: 2 }) + '</button></div>' +
        '<div class="calc-disp"><div class="calc-expr"></div><div class="calc-main"><span></span></div></div>' +
        '<div class="calc-sci-pad"></div><div class="calc-pad"></div><div class="calc-sheet"></div></div>');
      view.appendChild(root);
      const exprEl = U.q('.calc-expr', root), mainEl = U.q('.calc-main span', root), mainBox = U.q('.calc-main', root);
      const pad = U.q('.calc-pad', root), sciPad = U.q('.calc-sci-pad', root), sheet = U.q('.calc-sheet', root);
      const KEYS = [['bs', 'fn'], ['±', 'fn'], ['%', 'fn'], ['÷', 'op'], ['7'], ['8'], ['9'], ['×', 'op'], ['4'], ['5'], ['6'], ['−', 'op'],
        ['1'], ['2'], ['3'], ['+', 'op'], ['mode', 'fn2'], ['0'], ['.'], ['=', 'op']];
      pad.innerHTML = KEYS.map(k => '<button class="ck ck-' + (k[1] || 'num') + '" data-k="' + k[0] + '">' +
        (k[0] === 'bs' ? '<span class="ck-bs"></span>' : k[1] && k[0] !== '.' ? opSVG(k[0]) : k[0]) + '</button>').join('');
      const SCI = ['(', ')', 'x²', 'x³', 'xʸ', 'sin', 'cos', 'tan', 'π', 'e', 'ln', 'log', '√x', '∛x', 'x!', 'sinh', 'cosh', 'tanh', '1/x', 'Rand'];
      sciPad.innerHTML = SCI.map(k => '<button class="ck ck-sci" data-s="' + k + '">' + k.replace('x', '<i>x</i>').replace('ʸ', '<sup>y</sup>') + '</button>').join('');
      const bsKey = U.q('[data-k=bs] .ck-bs', pad);

      function paint() {
        const showing = result != null && justEval ? fmt(result, sci ? 12 : 9) : (expr ? prettyExpr(expr) : '0');
        mainEl.textContent = showing;
        exprEl.textContent = justEval ? prettyExpr(expr) : '';
        bsKey.innerHTML = expr && !justEval ? opSVG('⌫') : 'AC';
        // 字号随长度缩小，保证不溢出
        const avail = mainBox.clientWidth || (api.screen.w - 40);
        let size = sci ? 58 : 88;
        mainEl.style.fontSize = size + 'px';
        let guard = 0;
        while (mainEl.scrollWidth > avail && size > 24 && guard++ < 40) { size -= 3; mainEl.style.fontSize = size + 'px'; }
        U.qa('.ck-op', pad).forEach(b => b.classList.remove('ck-sel'));
        const last = expr.slice(-1);
        if (!justEval && '+−×÷'.includes(last) && last) { const b = U.q('[data-k="' + last + '"]', pad); b && b.classList.add('ck-sel'); }
      }
      const lastNum = () => { const m = /(\d*\.?\d*)$/.exec(expr); return m ? m[1] : ''; };
      function press(k) {
        NS.haptic(4);
        if (/^[0-9]$/.test(k)) {
          if (justEval) { expr = ''; justEval = false; result = null; }
          if (lastNum().replace('.', '').length >= 9 && !sci) return;
          if (lastNum() === '0' && !/\./.test(lastNum())) expr = expr.slice(0, -1);
          expr += k;
        } else if (k === '.') {
          if (justEval) { expr = ''; justEval = false; }
          if (lastNum().includes('.')) return;
          expr += lastNum() ? '.' : '0.';
        } else if ('+−×÷'.includes(k)) {
          if (justEval) { expr = fmt(result, 12).replace(/,/g, ''); justEval = false; if (expr === '错误') expr = '0'; }
          if (!expr) expr = '0';
          if ('+−×÷'.includes(expr.slice(-1))) expr = expr.slice(0, -1);
          expr += k;
        } else if (k === '%') { if (justEval) { expr = String(result); justEval = false; } if (expr && /[\d)]$/.test(expr)) expr += '%'; }
        else if (k === '±') {
          if (justEval) { expr = String(-result); justEval = false; result = null; }
          else { const m = /(−?)(\d*\.?\d+%?)$/.exec(expr); if (m) { const st = expr.length - m[0].length; const before = expr.slice(0, st); expr = before + (m[1] ? '' : (before && /[\d)]$/.test(before) ? '' : '−')) + m[2]; if (!m[1] && before && /[\d)]$/.test(before)) expr = before + m[2]; } }
        } else if (k === 'bs') {
          if (!expr || justEval) { expr = ''; result = null; justEval = false; } else expr = expr.slice(0, -1);
        } else if (k === '=') {
          if (!expr || justEval) return;
          let e = expr; while ('+−×÷'.includes(e.slice(-1))) e = e.slice(0, -1);
          const opens = (e.match(/\(/g) || []).length - (e.match(/\)/g) || []).length;
          e += ')'.repeat(Math.max(0, opens));
          let r; try { r = evaluate(e); } catch (err) { r = NaN; }
          expr = e; result = r; justEval = true;
          history.unshift({ e, r: fmt(r, 12), t: Date.now() }); history = history.slice(0, 60); api.store.set('history', history);
        } else if (k === 'mode') return modeMenu();
        paint();
      }
      function sciPress(s) {
        const val = () => { if (justEval) return result; try { return evaluate(expr || '0'); } catch (e) { return NaN; } };
        const setVal = v => { expr = String(+v.toPrecision(12)).replace('-', '−'); justEval = false; result = null; };
        if (s === '(' || s === ')') { if (justEval) { expr = ''; justEval = false; } expr += s; }
        else if (s === 'π' || s === 'e') { if (justEval) { expr = ''; justEval = false; } expr += s; }
        else if (['sin', 'cos', 'tan', 'ln', 'log', 'sinh', 'cosh', 'tanh'].includes(s)) { if (justEval) { expr = ''; justEval = false; } expr += s + '('; }
        else if (s === '√x') { if (justEval) { expr = ''; justEval = false; } expr += '√('; }
        else if (s === '∛x') { if (justEval) { expr = ''; justEval = false; } expr += '∛('; }
        else if (s === 'x²') setVal(Math.pow(val(), 2)); else if (s === 'x³') setVal(Math.pow(val(), 3));
        else if (s === 'xʸ') { if (justEval) { expr = String(result); justEval = false; } expr += '^'; }
        else if (s === 'x!') setVal(fact(Math.round(val()))); else if (s === '1/x') setVal(1 / val());
        else if (s === 'Rand') { if (justEval) { expr = ''; justEval = false; } expr += String(Math.random().toFixed(8)); }
        paint();
      }
      U.on(pad, 'click', '.ck', (e, b) => press(b.getAttribute('data-k')));
      U.on(sciPad, 'click', '.ck', (e, b) => sciPress(b.getAttribute('data-s')));
      // 显示区左右滑动删除最后一位（iOS 老技巧）
      api.pan(mainBox, { axis: 'x', end(p) { if (Math.abs(p.dx) > 30 && expr && !justEval) { expr = expr.slice(0, -1); paint(); } } });

      function modeMenu() {
        api.sheet({
          anchor: U.q('[data-k=mode]', pad), menu: true,
          items: [{ text: '基本', icon: 'calculator', checked: !sci, onTap: () => setSci(false) },
            { text: '科学', icon: 'function', checked: sci, onTap: () => setSci(true) }]
        });
      }
      function setSci(v) { sci = v; api.store.set('sci', v); root.classList.toggle('calc-sci', v); paint(); }

      function showHist() {
        sheet.innerHTML = '<div class="calc-sh-bg"></div><div class="calc-sh"><div class="calc-sh-head"><button class="ios-btn" data-h="clear">清除</button><b>历史记录</b><button class="ios-btn" data-h="done">完成</button></div>' +
          '<div class="calc-sh-list ios-scroll"><div>' + (history.length ? '<div class="calc-sh-sec">今天</div>' + history.map((h, i) =>
            '<div class="calc-sh-item" data-i="' + i + '"><div class="e">' + U.esc(prettyExpr(h.e)) + '</div><div class="r">' + U.esc(h.r) + '</div></div>').join('') : '<div class="calc-sh-empty">没有历史记录</div>') + '</div></div></div>';
        root.classList.add('calc-sh-on');
      }
      const hideHist = () => root.classList.remove('calc-sh-on');
      U.on(root, 'click', '.calc-hist', showHist);
      U.on(sheet, 'click', '[data-h]', (e, b) => {
        if (b.getAttribute('data-h') === 'clear') { history = []; api.store.set('history', history); showHist(); } else hideHist();
      });
      U.on(sheet, 'click', '.calc-sh-bg', hideHist);
      U.on(sheet, 'click', '.calc-sh-item', (e, it) => { const h = history[+it.getAttribute('data-i')]; if (h) { expr = h.r.replace(/,/g, '').replace('-', '−'); justEval = false; result = null; paint(); } hideHist(); });

      // 键盘输入（桌面浏览器里方便）
      api.listen(window, 'keydown', e => {
        if (!api.isActive() || e.target.closest && e.target.closest('input,textarea')) return;
        const map = { '*': '×', '/': '÷', '-': '−', '+': '+', Enter: '=', '=': '=', Backspace: 'bs', Escape: 'bs', '%': '%', '.': '.' };
        const k = /^[0-9]$/.test(e.key) ? e.key : map[e.key];
        if (k) { press(k); e.preventDefault(); }
      });
      paint();
      return {
        onShow() { requestAnimationFrame(paint); },
        onAction(a) { if (a === 'copy') api.toast('已拷贝 ' + (history[0] ? history[0].r : '0')); }
      };
    }
  });
  NS.calcEval = evaluate;
})();
