/* OSSim · Ubuntu —— 计算器（GNOME Calculator 46）：基本 / 高级 模式，历史记录，键盘输入 */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  const NS = OSSim.ns.ubuntu;
  const { q, qa, esc } = OSSim.u;
  const ui = NS.ui;

  /* 安全表达式求值：+ − × ÷ ^ % ! √ 括号 函数 */
  function evaluate(src, deg) {
    const s = src.replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-').replace(/π/g, '(pi)').replace(/\s+/g, '');
    let i = 0;
    const peek = () => s[i];
    const fns = { sin: x => Math.sin(deg ? x * Math.PI / 180 : x), cos: x => Math.cos(deg ? x * Math.PI / 180 : x), tan: x => Math.tan(deg ? x * Math.PI / 180 : x), ln: Math.log, log: Math.log10, sqrt: Math.sqrt, abs: Math.abs, asin: x => deg ? Math.asin(x) * 180 / Math.PI : Math.asin(x), acos: x => deg ? Math.acos(x) * 180 / Math.PI : Math.acos(x), atan: x => deg ? Math.atan(x) * 180 / Math.PI : Math.atan(x) };
    function num() {
      const m = /^(\d+(\.\d*)?|\.\d+)(e[+-]?\d+)?/i.exec(s.slice(i));
      if (m) { i += m[0].length; return parseFloat(m[0]); }
      const w = /^[a-z]+/.exec(s.slice(i));
      if (w) {
        i += w[0].length;
        if (w[0] === 'pi') return Math.PI;
        if (w[0] === 'e') return Math.E;
        if (fns[w[0]]) { const v = postfix(primary()); return fns[w[0]](v); }
        throw new Error('未知函数');
      }
      throw new Error('格式错误');
    }
    function primary() {
      const c = peek();
      if (c === '(') { i++; const v = expr(); if (peek() === ')') i++; return v; }
      if (c === '√') { i++; return Math.sqrt(postfix(primary())); }
      if (c === '-') { i++; return -factor(); }
      if (c === '+') { i++; return factor(); }
      return num();
    }
    function postfix(v) {
      for (;;) {
        if (peek() === '!') { i++; if (v < 0 || v > 170 || v !== Math.floor(v)) throw new Error('阶乘仅适用于非负整数'); let r = 1; for (let k = 2; k <= v; k++) r *= k; v = r; }
        else if (peek() === '%') { i++; v = v / 100; }
        else if (peek() === '²') { i++; v = v * v; }
        else return v;
      }
    }
    function factor() {
      let b = postfix(primary());
      if (peek() === '^') { i++; return Math.pow(b, factor()); }
      return b;
    }
    function term() {
      let v = factor();
      for (;;) {
        const c = peek();
        if (c === '*') { i++; v *= factor(); }
        else if (c === '/') { i++; const d = factor(); if (d === 0) throw new Error('除数不能为零'); v /= d; }
        else if (c === '(' || c === '√' || (c && /[a-zπ\d]/.test(c) && /[\d)²!%]/.test(s[i - 1] || ''))) { v *= factor(); }
        else return v;
      }
    }
    function expr() {
      let v = term();
      for (;;) { const c = peek(); if (c === '+') { i++; v += term(); } else if (c === '-') { i++; v -= term(); } else return v; }
    }
    const v = expr();
    if (i < s.length) throw new Error('格式错误');
    if (!isFinite(v)) throw new Error('结果超出范围');
    return v;
  }
  function fmt(v) {
    if (Math.abs(v) >= 1e15 || (Math.abs(v) < 1e-9 && v !== 0)) return v.toExponential(9).replace(/\.?0+e/, 'e');
    let s = (+v.toPrecision(14)).toString();
    const parts = s.split('.');
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return parts.join('.');
  }
  NS.calcEval = evaluate;

  const BASIC = [
    ['7', '8', '9', '÷', '⌫', 'C'],
    ['4', '5', '6', '×', '(', ')'],
    ['1', '2', '3', '−', 'x²', '√'],
    ['0', '.', '%', '+', '=', '=']
  ];
  const ADV = [
    ['x²', 'xʸ', '√', 'sin', 'cos', 'tan', '7', '8', '9', '÷', '⌫', 'C'],
    ['π', 'e', 'n!', 'ln', 'log', '|x|', '4', '5', '6', '×', '(', ')'],
    ['1/x', 'eˣ', '10ˣ', 'sin⁻¹', 'cos⁻¹', 'tan⁻¹', '1', '2', '3', '−', '%', 'Ans'],
    ['', '', '', '', '', '', '0', '.', '×10ʸ', '+', '=', '=']
  ];

  NS.defineApp({
    id: 'calculator', name: '计算器', icon: 'calculator', desc: '执行算术、科学或财务计算', keywords: ['calculator', 'calc', 'math', '计算', 'jisuanqi'],
    w: 380, h: 600, minW: 340, minH: 480, single: true, winCls: 'ub-calc-win',
    render(body, api) {
      const S = api.S;
      let mode = S.set.calcMode || 'basic', expr = '', hist = [], ans = 0, justDone = false, err = '', deg = true;
      api.hb.center.innerHTML = '<button class="ub-btn flat ub-calc-mode" data-a="mode"><span></span>' + ui.ic('pan-down') + '</button>';
      api.hb.start.innerHTML = '<button class="ub-btn flat ub-hb-btn" data-a="undo" title="撤销">' + ui.ic('edit-undo') + '</button>';
      api.hb.end.innerHTML = '<button class="ub-btn flat ub-hb-btn" data-a="menu" title="主菜单">' + ui.ic('open-menu') + '</button>';
      body.innerHTML = '<div class="ub-calc"><div class="ub-calc-disp"><div class="ub-calc-hist"></div><div class="ub-calc-cur"><input class="ub-calc-in" spellcheck="false" autocomplete="off"><div class="ub-calc-err"></div></div></div><div class="ub-calc-keys"></div></div>';
      const histEl = q('.ub-calc-hist', body), inp = q('.ub-calc-in', body), keys = q('.ub-calc-keys', body), errEl = q('.ub-calc-err', body);
      function paintKeys() {
        const lay = mode === 'advanced' ? ADV : BASIC;
        api.win.el.classList.toggle('ub-calc-adv', mode === 'advanced');
        q('.ub-calc-mode span', api.hb.center).textContent = mode === 'advanced' ? '高级模式' : '基本模式';
        let html = '';
        lay.forEach((row, r) => row.forEach((k, c) => {
          if (k === '=' && row[c - 1] === '=') return;
          const span = k === '=' && row[c + 1] === '=' ? ' style="grid-column: span 2"' : '';
          if (!k) { html += '<span></span>'; return; }
          const cls = /^\d$|^\.$/.test(k) ? 'num' : k === '=' ? 'eq' : k === 'C' ? 'clr' : /^[÷×−+]$/.test(k) ? 'op' : 'fn';
          html += '<button class="ub-ck ' + cls + '" data-k="' + esc(k) + '"' + span + '>' + (k === '⌫' ? ui.ic('edit-clear') : esc(k)) + '</button>';
        }));
        keys.innerHTML = html;
        keys.style.gridTemplateColumns = 'repeat(' + lay[0].length + ', 1fr)';
      }
      function paint() {
        inp.value = expr;
        errEl.textContent = err;
        histEl.innerHTML = hist.map(h => '<div class="row"><button class="ex" data-ins="' + esc(h.e) + '">' + esc(h.e) + '</button><span class="eq">=</span><button class="res" data-ins="' + esc(h.r) + '">' + esc(h.r) + '</button></div>').join('');
        histEl.scrollTop = histEl.scrollHeight;
      }
      function insert(t) {
        if (justDone && /^[\d.(√πe]|^sin|^cos|^tan|^ln|^log/.test(t)) expr = '';
        justDone = false; err = '';
        const st = inp.selectionStart != null && document.activeElement === inp ? inp.selectionStart : expr.length;
        const en = inp.selectionEnd != null && document.activeElement === inp ? inp.selectionEnd : expr.length;
        expr = expr.slice(0, st) + t + expr.slice(en);
        paint();
        const p = st + t.length;
        inp.focus(); inp.setSelectionRange(p, p);
      }
      function calc() {
        if (!expr.trim()) return;
        try {
          const v = evaluate(expr.replace(/Ans/g, '(' + ans + ')').replace(/,/g, ''), deg);
          const r = fmt(v);
          hist.push({ e: expr, r });
          if (hist.length > 50) hist.shift();
          ans = v; expr = r.replace(/,/g, ''); justDone = true; err = '';
        } catch (e) { err = e.message || '格式错误'; }
        paint();
        inp.focus(); inp.setSelectionRange(expr.length, expr.length);
      }
      function key(k) {
        const map = { 'x²': '²', 'xʸ': '^', '√': '√', 'sin': 'sin(', 'cos': 'cos(', 'tan': 'tan(', 'ln': 'ln(', 'log': 'log(', 'n!': '!', '|x|': 'abs(', '1/x': '1÷', 'eˣ': 'e^', '10ˣ': '10^', 'sin⁻¹': 'asin(', 'cos⁻¹': 'acos(', 'tan⁻¹': 'atan(', '×10ʸ': '×10^', 'π': 'π', 'e': 'e', 'Ans': 'Ans' };
        if (k === '=') return calc();
        if (k === 'C') { expr = ''; err = ''; paint(); inp.focus(); return; }
        if (k === '⌫') { expr = expr.slice(0, -1); err = ''; paint(); inp.focus(); return; }
        if (/^[÷×−+%²!^]$/.test(map[k] || k) && justDone) { justDone = false; }
        insert(map[k] || k);
      }
      keys.addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (b) key(b.getAttribute('data-k')); });
      histEl.addEventListener('click', e => { const b = e.target.closest('[data-ins]'); if (b) insert(b.getAttribute('data-ins').replace(/,/g, '')); });
      inp.addEventListener('input', () => { expr = inp.value; err = ''; justDone = false; errEl.textContent = ''; });
      inp.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === '=') { e.preventDefault(); calc(); }
        else if (e.key === 'Escape') { e.preventDefault(); expr = ''; err = ''; paint(); }
        else if (e.key === '*') { e.preventDefault(); insert('×'); }
        else if (e.key === '/') { e.preventDefault(); insert('÷'); }
        else if (e.key === '-') { e.preventDefault(); insert('−'); }
        else if (justDone && /^[0-9.(]$/.test(e.key)) { expr = ''; justDone = false; inp.value = ''; }
        else if (justDone) justDone = false;
      });
      api.hb.el.addEventListener('click', e => {
        const b = e.target.closest('[data-a]'); if (!b) return;
        const a = b.getAttribute('data-a');
        if (a === 'mode') api.menu([
          { label: '基本', radio: mode === 'basic', action: () => setMode('basic') },
          { label: '高级', radio: mode === 'advanced', action: () => setMode('advanced') },
          { label: '财务', disabled: true }, { label: '编程', disabled: true }, { label: '键盘', disabled: true }
        ], { anchor: b, side: 'bottom', align: 'center', gap: 4 });
        else if (a === 'undo') { const h = hist.pop(); if (h) { expr = h.e; paint(); } }
        else if (a === 'menu') api.menu([
          { label: '角度单位：' + (deg ? '度' : '弧度'), action: () => { deg = !deg; } },
          { label: '清除历史记录', action: () => { hist = []; paint(); } },
          { sep: true },
          { label: '首选项', action: () => api.alert({ title: '首选项', body: '小数位数：9\n千位分隔符：显示\n角度单位：' + (deg ? '度' : '弧度') }) },
          { label: '键盘快捷键', action: () => api.alert({ title: '键盘快捷键', body: 'Enter / =  计算\nEsc  清除\n*  乘　/  除\n^  幂　!  阶乘' }) },
          { label: '帮助', action: () => api.launch('help') },
          { label: '关于 计算器', action: () => api.alert({ title: '计算器', body: '46.1（BiliBiliOS 复刻）\n\n界面复刻学习作品，与 GNOME 项目及 Canonical 无关。' }) }
        ], { anchor: b, side: 'bottom', align: 'end', gap: 4 });
      });
      function setMode(m) {
        mode = m; S.setOpt('calcMode', m);
        paintKeys();
        const r = api.win.getRect();
        api.win.setRect({ w: m === 'advanced' ? Math.max(r.w, 720) : Math.min(r.w, 400) });
      }
      api.win.on('focus', () => setTimeout(() => inp.focus({ preventScroll: true }), 0));
      paintKeys(); paint();
      if (mode === 'advanced') setTimeout(() => api.win.setRect({ w: 720 }), 0);
      setTimeout(() => inp.focus(), 50);
    }
  });
})();
