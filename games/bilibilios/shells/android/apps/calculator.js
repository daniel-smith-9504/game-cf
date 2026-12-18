/* ===========================================================
   Android · 计算器（Pixel 风格：圆形按键、实时结果预览、展开科学计算）
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.android;
  const { h, q, esc } = OSSim.u;

  /* ---------- 表达式求值（递归下降，支持隐式乘法） ---------- */
  function evaluate(src, deg) {
    let s = src.replace(/\s+/g, '');
    let open = 0; for (const c of s) { if (c === '(') open++; else if (c === ')') open--; }
    while (open-- > 0) s += ')';
    let i = 0;
    const toRad = x => deg ? x * Math.PI / 180 : x, fromRad = x => deg ? x * 180 / Math.PI : x;
    const FN = {
      sin: x => Math.sin(toRad(x)), cos: x => Math.cos(toRad(x)), tan: x => Math.tan(toRad(x)),
      asin: x => fromRad(Math.asin(x)), acos: x => fromRad(Math.acos(x)), atan: x => fromRad(Math.atan(x)),
      ln: Math.log, log: Math.log10, exp: Math.exp, pow10: x => Math.pow(10, x)
    };
    const peek = () => s[i];
    function gamma(z) { const c = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61503916999185, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7]; if (z < .5) return Math.PI / (Math.sin(Math.PI * z) * gamma(1 - z)); z -= 1; let x = c[0]; for (let k = 1; k < 9; k++) x += c[k] / (z + k); const t = z + 7.5; return Math.sqrt(2 * Math.PI) * Math.pow(t, z + .5) * Math.exp(-t) * x; }
    function fact(n) { if (n < 0 || n !== Math.floor(n)) return gamma(n + 1); if (n > 170) return Infinity; let r = 1; for (let k = 2; k <= n; k++) r *= k; return r; }
    const startsPrimary = () => { const c = peek(); return c != null && (/[\d.(πe√]/.test(c) || /^[a-z]/.test(s.slice(i))); };
    function expr() { let v = term(); while (peek() === '+' || peek() === '−') { const op = s[i++]; const r = term(); v = op === '+' ? v + r : v - r; } return v; }
    function term() {
      let v = power();
      for (;;) {
        if (peek() === '×' || peek() === '÷') { const op = s[i++]; const r = power(); if (op === '÷' && r === 0) throw new Error('div0'); v = op === '×' ? v * r : v / r; }
        else if (startsPrimary()) v *= power();
        else break;
      }
      return v;
    }
    function power() { const b = unary(); if (peek() === '^') { i++; return Math.pow(b, power()); } return b; }
    function unary() { if (peek() === '−') { i++; return -unary(); } return postfix(); }
    function postfix() {
      let v = primary();
      for (;;) { if (peek() === '!') { i++; v = fact(v); } else if (peek() === '%') { i++; v /= 100; } else if (peek() === '²') { i++; v *= v; } else break; }
      return v;
    }
    function primary() {
      const c = peek();
      if (c === '(') { i++; const v = expr(); if (peek() === ')') i++; return v; }
      if (c === 'π') { i++; return Math.PI; }
      if (c === 'e' && s.slice(i, i + 3) !== 'exp') { i++; return Math.E; }
      if (c === '√') { i++; return Math.sqrt(unary()); }
      const fm = /^(asin|acos|atan|sin|cos|tan|ln|log|exp|pow10)\(/.exec(s.slice(i));
      if (fm) { i += fm[1].length + 1; const v = expr(); if (peek() === ')') i++; return FN[fm[1]](v); }
      const nm = /^(\d+\.?\d*|\.\d+)(E−?\d+)?/.exec(s.slice(i));
      if (nm) { i += nm[0].length; return parseFloat(nm[0].replace('−', '-')); }
      throw new Error('syntax');
    }
    const v = expr();
    if (i < s.length) throw new Error('syntax');
    return v;
  }
  function fmt(v) {
    if (v !== v) return '错误';
    if (!isFinite(v)) return v > 0 ? '∞' : '−∞';
    if (Math.abs(v) < 1e-12) return '0';
    const a = Math.abs(v);
    if (a >= 1e15 || a < 1e-9) return (v < 0 ? '−' : '') + a.toExponential(9).replace(/\.?0+e/, 'E').replace('+', '').replace('-', '−');
    const t = parseFloat(a.toPrecision(14)).toString();
    const [ip, dp] = t.split('.');
    return (v < 0 ? '−' : '') + ip.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (dp ? '.' + dp : '');
  }
  NS.calc = { evaluate, fmt };

  NS.defineApp({
    id: 'calculator', name: '计算器', py: 'jisuanqi', icon: 'calculator', small: 'calculate',
    render(view, api) {
      const { ic } = api;
      let expr = '', done = false, deg = api.store.get('deg', true), inv = false, adv = false;
      const hist = api.store.get('hist', []);
      view.innerHTML = '<div class="m-page calc"><div class="cl-top"><button class="m-icbtn rp" data-x="hist" title="历史记录">' + ic('history') + '</button><span class="cl-mode"></span><button class="m-icbtn rp" data-x="more">' + ic('more_vert') + '</button></div>' +
        '<div class="cl-disp"><div class="cl-ex"></div><div class="cl-res"></div></div>' +
        '<div class="cl-pad"><div class="cl-adv"><div class="cl-row1"></div><button class="cl-tog rp" data-x="adv" title="更多运算">' + ic('keyboard_arrow_down') + '</button></div><div class="cl-advx"></div><div class="cl-keys"></div></div></div>';
      const ex = q('.cl-ex', view), res = q('.cl-res', view), keys = q('.cl-keys', view), row1 = q('.cl-row1', view), advx = q('.cl-advx', view);
      const K = [['AC', 'ac'], ['(', 'p'], [')', 'p'], ['÷', 'op'], ['7'], ['8'], ['9'], ['×', 'op'], ['4'], ['5'], ['6'], ['−', 'op'], ['1'], ['2'], ['3'], ['+', 'op'], ['0'], ['.'], ['⌫', 'fn'], ['=', 'eq']];
      keys.innerHTML = K.map(k => '<button class="ck2 rp ' + (k[1] || 'num') + '" data-k="' + k[0] + '">' + (k[0] === '⌫' ? ic('backspace') : k[0]) + '</button>').join('');
      function drawAdv() {
        row1.innerHTML = ['√', 'π', '^', '!'].map(k => '<button class="ca rp" data-k="' + k + '">' + k + '</button>').join('');
        advx.innerHTML = [['INV', 'inv'], [deg ? 'DEG' : 'RAD', 'deg'], [inv ? 'sin⁻¹' : 'sin', inv ? 'asin(' : 'sin('], [inv ? 'cos⁻¹' : 'cos', inv ? 'acos(' : 'cos('], [inv ? 'tan⁻¹' : 'tan', inv ? 'atan(' : 'tan('],
          [inv ? 'eˣ' : 'ln', inv ? 'exp(' : 'ln('], [inv ? '10ˣ' : 'log', inv ? 'pow10(' : 'log('], [inv ? 'x²' : 'e', inv ? '²' : 'e'], ['%', '%'], ['1/x', '1/x']]
          .map(a => '<button class="ca rp' + (a[1] === 'inv' && inv ? ' on' : '') + '" data-k="' + a[1] + '">' + a[0] + '</button>').join('');
        q('.cl-mode', view).textContent = deg ? 'DEG' : 'RAD';
        q('.calc', view).classList.toggle('adv', adv);
      }
      drawAdv();
      function preview() {
        if (!expr || !/[+−×÷^!%√a-zπe(²]/.test(expr.replace(/^−/, '')) || /[+−×÷^(]$/.test(expr)) return '';
        try { return fmt(evaluate(expr, deg)); } catch (e) { return ''; }
      }
      function draw() {
        const shown = expr || '0';
        ex.textContent = shown;
        const n = shown.length, small = view.offsetHeight < 700;
        ex.style.fontSize = Math.round((n > 18 ? 32 : n > 13 ? 42 : n > 9 ? 54 : 68) * (small ? .85 : 1)) + 'px';
        res.textContent = done ? '' : preview();
        ex.scrollLeft = ex.scrollWidth;
      }
      function press(k) {
        if (k === 'inv') { inv = !inv; drawAdv(); return; }
        if (k === 'deg') { deg = !deg; api.store.set('deg', deg); drawAdv(); draw(); return; }
        if (k === 'ac') { expr = ''; done = false; draw(); return; }
        if (k === '1/x') { expr = expr ? '1÷(' + expr + ')' : '1÷'; done = false; draw(); return; }
        if (k === '⌫') {
          if (done) { expr = ''; done = false; }
          else { const m = /(asin\(|acos\(|atan\(|sin\(|cos\(|tan\(|ln\(|log\(|exp\(|pow10\(|.)$/.exec(expr); expr = expr.slice(0, expr.length - (m ? m[0].length : 1)); }
          draw(); return;
        }
        if (k === '=') {
          if (!expr) return;
          try {
            const r = fmt(evaluate(expr, deg));
            hist.unshift({ e: expr, r }); api.store.set('hist', hist.slice(0, 30));
            res.textContent = '';
            ex.animate([{ transform: 'translateY(30px)', opacity: .3 }, { transform: 'none', opacity: 1 }], { duration: 320, easing: 'cubic-bezier(.05,.7,.1,1)' });
            expr = r.replace(/,/g, ''); done = true;
          } catch (e) { res.textContent = e.message === 'div0' ? '不能除以 0' : '格式错误'; res.classList.add('err'); setTimeout(() => res.classList.remove('err'), 1200); return; }
          draw(); return;
        }
        const isOp = /^[+−×÷^]$/.test(k);
        if (done) { if (!isOp && !/^[!%²]$/.test(k)) expr = ''; done = false; }
        if (isOp) {
          if (!expr && k !== '−') return;
          if (/[+−×÷^]$/.test(expr) && !(k === '−' && /[×÷^]$/.test(expr))) expr = expr.slice(0, -1);
        }
        if (k === '.') { const m = /[\d.]*$/.exec(expr)[0]; if (m.includes('.')) return; if (!m) expr += '0'; }
        if (k === ')') { let o = 0; for (const c of expr) { if (c === '(') o++; else if (c === ')') o--; } if (o <= 0) return; }
        if (expr.length > 80) return;
        expr += k;
        draw();
      }
      view.addEventListener('click', e => {
        const b = e.target.closest('[data-k]'); if (b) { press(b.dataset.k === 'AC' ? 'ac' : b.dataset.k); return; }
        const x = e.target.closest('[data-x]'); if (!x) return;
        if (x.dataset.x === 'adv') { adv = !adv; drawAdv(); }
        else if (x.dataset.x === 'hist') showHist();
        else if (x.dataset.x === 'more') api.menu(x, [{ label: '历史记录' }, { label: '选择主题' }, { label: '隐私权政策' }]).then(it => { if (!it) return; if (it.label === '历史记录') showHist(); else api.toast('计算器跟随系统深色主题和动态配色'); });
      });
      function showHist() {
        const box = h('<div class="cl-hist"><div class="ch-h">历史记录</div>' + (hist.length ? hist.map((x, i) => '<div class="ch-it rp" data-i="' + i + '"><div class="ch-e">' + esc(x.e) + '</div><div class="ch-r">= ' + esc(x.r) + '</div></div>').join('') + '<div class="ch-clr"><button class="m-btn text rp">清除历史记录</button></div>' : '<div class="ch-none">没有历史记录</div>') + '</div>');
        const sh = api.sheet(box);
        box.addEventListener('click', e => {
          const it = e.target.closest('.ch-it');
          if (it) { expr = hist[+it.dataset.i].e; done = false; draw(); sh.close(); }
          if (e.target.closest('.ch-clr')) { hist.length = 0; api.store.set('hist', []); sh.close(); }
        });
      }
      api.listen(window, 'keydown', e => {
        if (!api.active || /INPUT|TEXTAREA/.test((document.activeElement || {}).tagName || '')) return;
        const map = { '*': '×', 'x': '×', '/': '÷', '-': '−', '+': '+', 'Enter': '=', '=': '=', 'Backspace': '⌫', 'Delete': 'ac', '(': '(', ')': ')', '.': '.', '^': '^', '%': '%', '!': '!' };
        if (/^\d$/.test(e.key)) press(e.key);
        else if (map[e.key]) press(map[e.key]);
      });
      draw();
    }
  });
})();
