/* Win11 · 计算器：标准 / 科学 / 程序员（进制）+ 历史记录 + 内存 + 键盘 */
(function () {
  'use strict';
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.win11 = OSSim.ns.win11 || {};
  const fmt = n => { if (!isFinite(n)) return n !== n ? '结果未定义' : '无法除以零'; let s = String(+n.toPrecision(15)); if (/e/.test(s)) return s; const [a, b] = s.split('.'); return a.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (b ? '.' + b : ''); };
  const num = s => parseFloat(String(s).replace(/,/g, ''));

  NS.defineApp({
    id: 'calc', name: '计算器', icon: 'calc', w: 340, h: 540, minW: 320, minH: 500, py: 'J', keywords: 'calculator 计算器 calc',
    render(body, api) {
      const st = api.store; let mode = st.get('mode', 'std'), hist = st.get('hist', []), mem = st.get('mem', 0), showHist = false;
      let cur = '0', expr = '', acc = null, op = null, fresh = true, base = 10, deg = true, inv = false;
      const SC = [['2nd', 'inv'], ['π', 'pi'], ['e', 'e'], ['C', 'C'], ['⌫', 'bs'], ['x²', 'sq'], ['1/x', 'rec'], ['tan', 'tan'], ['exp', 'exp'], ['mod', '%op'], ['√x', 'sqrt'], ['sin', 'sin'], ['cos', 'cos'], ['n!', 'fact'], ['÷', '/'], ['xʸ', '^'], ['7', '7'], ['8', '8'], ['9', '9'], ['×', '*'], ['10ˣ', 'p10'], ['4', '4'], ['5', '5'], ['6', '6'], ['−', '-'], ['log', 'log'], ['1', '1'], ['2', '2'], ['3', '3'], ['+', '+'], ['ln', 'ln'], ['±', 'neg'], ['0', '0'], ['.', '.'], ['=', '=']];
      const STD = [['%', 'pct'], ['CE', 'CE'], ['C', 'C'], ['⌫', 'bs'], ['1/x', 'rec'], ['x²', 'sq'], ['√x', 'sqrt'], ['÷', '/'], ['7', '7'], ['8', '8'], ['9', '9'], ['×', '*'], ['4', '4'], ['5', '5'], ['6', '6'], ['−', '-'], ['1', '1'], ['2', '2'], ['3', '3'], ['+', '+'], ['±', 'neg'], ['0', '0'], ['.', '.'], ['=', '=']];
      body.innerHTML = '<div class="cl"><div class="cl-top" data-wm-drag><button class="w11-ib" data-a="mode" data-tip="模式">' + NS.gl('menu', 18) + '</button><b class="cl-t"></b><button class="w11-ib" data-a="hist" data-tip="历史记录">' + NS.gl('history', 18) + '</button></div>' +
        '<div class="cl-disp"><div class="cl-ex"></div><div class="cl-v"></div></div><div class="cl-mem"></div><div class="cl-main"><div class="cl-keys"></div></div><div class="cl-hist" style="display:none"></div></div>';
      const q = s => body.querySelector(s), keys = q('.cl-keys');
      const isOp = k => ['+', '-', '*', '/', '^', '%op'].indexOf(k) >= 0;
      const sym = { '+': '+', '-': '−', '*': '×', '/': '÷', '^': '^', '%op': 'mod' };
      function calc(a, o, b) { switch (o) { case '+': return a + b; case '-': return a - b; case '*': return a * b; case '/': return b === 0 ? Infinity : a / b; case '^': return Math.pow(a, b); case '%op': return a % b; } return b; }
      function show() {
        q('.cl-t').textContent = { std: '标准', sci: '科学', prog: '程序员' }[mode];
        q('.cl-ex').textContent = expr; const v = q('.cl-v'); const t = mode === 'prog' ? Math.trunc(num(cur) || 0).toString(base).toUpperCase() : cur;
        v.textContent = t; v.style.fontSize = t.length > 14 ? '28px' : t.length > 10 ? '36px' : '46px';
        q('.cl-mem').innerHTML = ['MC', 'MR', 'M+', 'M−', 'MS'].map(m => '<button data-k="' + m + '"' + ((m === 'MC' || m === 'MR') && !mem ? ' disabled' : '') + '>' + m + '</button>').join('') + (mode === 'prog' ? '<select class="w11-select" data-b>' + [[16, 'HEX'], [10, 'DEC'], [8, 'OCT'], [2, 'BIN']].map(b => '<option value="' + b[0] + '"' + (base === b[0] ? ' selected' : '') + '>' + b[1] + '</option>').join('') + '</select>' : '') + (mode === 'sci' ? '<button data-k="deg">' + (deg ? 'DEG' : 'RAD') + '</button>' : '');
      }
      function layout() {
        const L = mode === 'sci' ? SC : STD;
        keys.className = 'cl-keys ' + mode; keys.innerHTML = L.map(k => '<button class="k' + (/^[0-9.]$/.test(k[1]) ? ' n' : k[1] === '=' ? ' eq' : '') + (k[1] === 'inv' && inv ? ' on' : '') + '" data-k="' + k[1] + '">' + k[0] + '</button>').join('');
        if (mode === 'prog') keys.innerHTML = ['A', 'B', 'C', 'D', 'E', 'F'].map(d => '<button class="k" data-k="' + d + '">' + d + '</button>').join('') + keys.innerHTML;
        show();
      }
      function press(k) {
        if (/^[0-9A-F]$/.test(k)) { if (mode === 'prog' ? parseInt(k, 16) >= base : /[A-F]/.test(k)) return; if (fresh) { cur = k; fresh = false; } else cur = (cur === '0' ? '' : cur) + k; if (mode === 'prog') cur = String(parseInt(cur, base) || 0); }
        else if (k === '.') { if (fresh) { cur = '0.'; fresh = false; } else if (cur.indexOf('.') < 0) cur += '.'; }
        else if (k === 'C') { cur = '0'; expr = ''; acc = null; op = null; fresh = true; } else if (k === 'CE') { cur = '0'; fresh = true; }
        else if (k === 'bs') { if (!fresh) cur = cur.length > 1 && cur !== '-0' ? cur.slice(0, -1) : '0'; if (cur === '-') cur = '0'; }
        else if (k === 'neg') cur = fmtRaw(-num(cur));
        else if (isOp(k)) { if (op && !fresh) { acc = calc(acc, op, num(cur)); cur = fmt(acc); } else acc = num(cur); op = k; expr = fmt(acc) + ' ' + sym[k]; fresh = true; }
        else if (k === '=') { if (op) { const b = num(cur), r = calc(acc, op, b); addHist(fmt(acc) + ' ' + sym[op] + ' ' + fmt(b) + ' =', fmt(r)); expr = fmt(acc) + ' ' + sym[op] + ' ' + fmt(b) + ' ='; cur = fmt(r); op = null; acc = null; fresh = true; } }
        else if (k === 'pct') { cur = acc != null ? fmtRaw(acc * num(cur) / 100) : '0'; fresh = true; }
        else if (k === 'inv') { inv = !inv; return layout(); } else if (k === 'deg') deg = !deg;
        else if (k === 'pi') { cur = fmt(Math.PI); fresh = true; } else if (k === 'e') { cur = fmt(Math.E); fresh = true; }
        else if (/^(sq|rec|sqrt|abs|fact|log|ln|p10|exp|sin|cos|tan)$/.test(k)) { const x = num(cur); let r; if (k === 'sq') r = x * x; else if (k === 'rec') r = 1 / x; else if (k === 'sqrt') r = Math.sqrt(x); else if (k === 'abs') r = Math.abs(x); else if (k === 'log') r = Math.log10(x); else if (k === 'ln') r = Math.log(x); else if (k === 'p10') r = Math.pow(10, x); else if (k === 'exp') r = Math.exp(x); else if (/^(sin|cos|tan)$/.test(k)) { const rad = deg ? x * Math.PI / 180 : x; r = +Math[k](rad).toFixed(12); } else { r = 1; for (let i = 2; i <= Math.min(170, x); i++) r *= i; if (x < 0 || x % 1) r = NaN; } expr = k + '(' + fmt(x) + ')'; cur = fmt(r); fresh = true; }
        else if (k === 'MC') { mem = 0; st.set('mem', 0); } else if (k === 'MR') { cur = fmt(mem); fresh = true; } else if (k === 'MS') { mem = num(cur); st.set('mem', mem); } else if (k === 'M+') { mem += num(cur); st.set('mem', mem); } else if (k === 'M−') { mem -= num(cur); st.set('mem', mem); }
        show();
      }
      const fmtRaw = n => String(+n.toPrecision(15));
      function addHist(e, r) { hist.unshift({ e, r }); hist = hist.slice(0, 30); st.set('hist', hist); drawHist(); }
      function drawHist() { const h = q('.cl-hist'); h.innerHTML = '<div class="hh"><b>历史记录</b><button class="w11-ib" data-a="clear" data-tip="清除历史记录">' + NS.gl('delete', 14) + '</button></div>' + (hist.length ? hist.map((x, i) => '<div class="hi" data-i="' + i + '"><span>' + x.e + '</span><b>' + x.r + '</b></div>').join('') : '<div class="hn">尚无历史记录</div>'); }
      body.addEventListener('click', e => {
        const k = e.target.closest('[data-k]'), a = e.target.closest('[data-a]'), hi = e.target.closest('.hi');
        if (k && !k.disabled) press(k.dataset.k);
        else if (hi) { cur = hist[+hi.dataset.i].r; fresh = true; show(); }
        else if (a) {
          if (a.dataset.a === 'hist') { showHist = !showHist; q('.cl-hist').style.display = showHist ? '' : 'none'; drawHist(); }
          else if (a.dataset.a === 'clear') { hist = []; st.set('hist', []); drawHist(); }
          else if (a.dataset.a === 'mode') api.ui.menu([['std', '标准'], ['sci', '科学'], ['prog', '程序员']].map(m => ({ label: m[1], radio: true, checked: mode === m[0], action: () => { mode = m[0]; st.set('mode', mode); api.win.setRect({ w: mode === 'sci' ? 460 : 340, h: mode === 'std' ? 540 : 600 }); layout(); } })), { anchor: a });
        }
      });
      body.addEventListener('change', e => { if (e.target.dataset.b) { base = +e.target.value; show(); } });
      api.win.el.addEventListener('keydown', e => {
        if (e.target.closest('select')) return;
        const m = { '*': '*', '/': '/', '+': '+', '-': '-', Enter: '=', '=': '=', Backspace: 'bs', Escape: 'C', Delete: 'CE', '%': 'pct', '.': '.' }[e.key];
        if (m) { e.preventDefault(); press(m); } else if (/^[0-9]$/.test(e.key)) press(e.key); else if (mode === 'prog' && /^[a-fA-F]$/.test(e.key)) press(e.key.toUpperCase());
      });
      body.tabIndex = 0; body.style.outline = '0'; body.focus(); drawHist(); layout();
      if (mode !== 'std') api.win.setRect({ w: mode === 'sci' ? 460 : 340, h: 600 });
    }
  });
})();
