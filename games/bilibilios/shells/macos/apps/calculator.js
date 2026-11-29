/* ===========================================================
   macOS 应用 · 计算器（Sequoia 新版：圆形按键、算式行、历史记录侧栏）
   三种模式：基本 ⌘1 / 科学 ⌘2 / 程序员 ⌘3（切换时窗口尺寸跟着变）
   表达式按 iOS 18 / Sequoia 方式显示：输入时大字显示整条算式，按 = 后算式移到上方灰色行
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  const NS = OSSim.ns.macos;
  const { esc } = OSSim.u;

  const HIST_W = 210;
  const SIZE = { basic: { w: 244, h: 412 }, sci: { w: 640, h: 382 }, prog: { w: 500, h: 470 } };
  const MODE_NAME = { basic: '基本', sci: '科学', prog: '程序员' };

  /* ---------- 按键图形（自绘） ---------- */
  const sv = (vb, d, w) => '<svg viewBox="' + vb + '" class="mx-calc-g"><path d="' + d + '" fill="none" stroke="currentColor" stroke-width="' + (w || 2) + '" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const G = {
    '+': sv('0 0 24 24', 'M12 5v14M5 12h14', 2.1),
    '-': sv('0 0 24 24', 'M5 12h14', 2.1),
    '*': sv('0 0 24 24', 'M6.8 6.8l10.4 10.4M17.2 6.8 6.8 17.2', 2.1),
    '/': '<svg viewBox="0 0 24 24" class="mx-calc-g"><path d="M5 12h14" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/><circle cx="12" cy="6.6" r="1.75" fill="currentColor"/><circle cx="12" cy="17.4" r="1.75" fill="currentColor"/></svg>',
    '=': sv('0 0 24 24', 'M5.5 9h13M5.5 15h13', 2.1),
    pct: '<svg viewBox="0 0 24 24" class="mx-calc-g"><circle cx="7.4" cy="7.4" r="2.6" fill="none" stroke="currentColor" stroke-width="1.9"/><circle cx="16.6" cy="16.6" r="2.6" fill="none" stroke="currentColor" stroke-width="1.9"/><path d="M17.6 5.2 6.4 18.8" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>',
    neg: sv('0 0 24 24', 'M7.5 3.8v7.4M3.8 7.5h7.4M18 4.6 6 19.4M13.2 16.6h7.2', 1.9),
    del: '<svg viewBox="0 0 26 20" class="mx-calc-g mx-calc-g-del"><path d="M9.2 2.5h12.3a2.5 2.5 0 0 1 2.5 2.5v10a2.5 2.5 0 0 1-2.5 2.5H9.2a2 2 0 0 1-1.5-.68L2.2 10.6a1 1 0 0 1 0-1.2l5.5-6.22a2 2 0 0 1 1.5-.68Z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M12.4 6.9l6.2 6.2M18.6 6.9l-6.2 6.2" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>',
    modes: '<svg viewBox="0 0 24 24" class="mx-calc-g mx-calc-g-modes"><rect x="5.2" y="2.8" width="13.6" height="18.4" rx="3" fill="none" stroke="currentColor" stroke-width="1.6"/><rect x="7.9" y="5.5" width="8.2" height="3.3" rx=".9" fill="currentColor"/>' +
      [11.6, 14.6, 17.6].map(y => [8.9, 12, 15.1].map(x => '<circle cx="' + x + '" cy="' + y + '" r="1.05" fill="currentColor"/>').join('')).join('') + '</svg>',
    hist: '<svg viewBox="0 0 16 16"><rect x="1.5" y="2.5" width="13" height="11" rx="2.4" fill="none" stroke="currentColor" stroke-width="1.25"/><path d="M6 2.8v10.4M3 5h1.5M3 7h1.5M3 9h1.5" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round"/></svg>'
  };
  const sup = (a, b) => a + '<sup>' + b + '</sup>';
  const sub = (a, b) => a + '<sub>' + b + '</sub>';

  /* ---------- 键盘布局 ---------- */
  const BASIC = [['del', 'neg', 'pct', '/'], ['7', '8', '9', '*'], ['4', '5', '6', '-'], ['1', '2', '3', '+'], ['modes', '0', '.', '=']];
  const SCI = [['(', ')', 'mc', 'm+', 'm-', 'mr'], ['2nd', 'x2', 'x3', 'xy', 'ex', '10x'], ['inv', 'sqrt', 'cbrt', 'yroot', 'ln', 'log10'],
    ['fact', 'sin', 'cos', 'tan', 'e', 'EE'], ['rad', 'sinh', 'cosh', 'tanh', 'pi', 'rand']];
  const PROG = [['AND', 'OR', 'D', 'E', 'F', 'pdel', 'AC'], ['NOR', 'XOR', 'A', 'B', 'C', 'RoL', 'RoR'], ['shl', 'shr', '7', '8', '9', 'twos', 'ones'],
    ['shly', 'shry', '4', '5', '6', '/', '-'], ['bflip', 'wflip', '1', '2', '3', '*', '+'], ['modes', 'FF', '00', '0:2', '=:2']];
  const LABEL = {
    '(': '(', ')': ')', mc: 'mc', 'm+': 'm+', 'm-': 'm−', mr: 'mr', '2nd': sup('2', 'nd'), x2: sup('x', '2'), x3: sup('x', '3'), xy: sup('x', 'y'),
    ex: sup('e', 'x'), '10x': sup('10', 'x'), inv: '1/x', sqrt: '<sup>2</sup>√x', cbrt: '<sup>3</sup>√x', yroot: '<sup>y</sup>√x', ln: 'ln', log10: sub('log', '10'),
    fact: 'x!', sin: 'sin', cos: 'cos', tan: 'tan', e: 'e', EE: 'EE', rad: 'Rad', sinh: 'sinh', cosh: 'cosh', tanh: 'tanh', pi: 'π', rand: 'Rand',
    AND: 'AND', OR: 'OR', NOR: 'NOR', XOR: 'XOR', RoL: 'RoL', RoR: 'RoR', shl: '&lt;&lt;', shr: '&gt;&gt;', twos: '2’s', ones: '1’s',
    shly: 'X&lt;&lt;Y', shry: 'X&gt;&gt;Y', bflip: 'byte<br>flip', wflip: 'word<br>flip', FF: 'FF', '00': '00', AC: 'AC', '.': '.'
  };
  const LABEL2 = { ex: sup('y', 'x'), '10x': sup('2', 'x'), ln: sub('log', 'y'), log10: sub('log', '2'), sin: sup('sin', '−1'), cos: sup('cos', '−1'), tan: sup('tan', '−1'),
    sinh: sup('sinh', '−1'), cosh: sup('cosh', '−1'), tanh: sup('tanh', '−1') };
  const OPS = { '+': 1, '-': 1, '*': 1, '/': 1, xy: 1, yroot: 1, logy: 1, AND: 1, OR: 1, NOR: 1, XOR: 1, shly: 1, shry: 1 };
  const OP_TXT = { '+': '+', '-': '−', '*': '×', '/': '÷', xy: '^', yroot: 'ʸ√', logy: ' log ', AND: ' AND ', OR: ' OR ', NOR: ' NOR ', XOR: ' XOR ', shly: '<<', shry: '>>' };

  /* ---------- 数学 ---------- */
  function gamma(z) {
    if (z < .5) return Math.PI / (Math.sin(Math.PI * z) * gamma(1 - z));
    const g = 7, c = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61503916999185, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
    z -= 1; let x = c[0];
    for (let i = 1; i < g + 2; i++) x += c[i] / (z + i);
    const t = z + g + .5;
    return Math.sqrt(2 * Math.PI) * Math.pow(t, z + .5) * Math.exp(-t) * x;
  }
  function fact(x) {
    if (x < 0 && Number.isInteger(x)) return NaN;
    if (Number.isInteger(x) && x <= 170) { let r = 1; for (let i = 2; i <= x; i++) r *= i; return r; }
    return gamma(x + 1);
  }
  const M64 = (1n << 64n) - 1n;
  const i64 = v => BigInt.asIntN(64, v);
  function rot(v, left) { const u = BigInt.asUintN(64, v); return i64(left ? ((u << 1n) | (u >> 63n)) & M64 : (u >> 1n) | ((u & 1n) << 63n)); }
  function flip(v, size) { // byte flip / word flip：逐 size 位倒序
    let u = BigInt.asUintN(64, v), r = 0n; const mask = (1n << BigInt(size)) - 1n;
    for (let i = 0; i < 64 / size; i++) { r = (r << BigInt(size)) | (u & mask); u >>= BigInt(size); }
    return i64(r);
  }

  /* ---------- 求值（递归下降；pct 遇到 +/− 时按"左边 × x%"算） ---------- */
  function evaluate(toks, P) {
    let i = 0;
    const peek = () => toks[i];
    const isOpnd = t => t && (t.k === 'num' || t.k === 'val');
    function operand() {
      const t = toks[i];
      if (!t) throw 0;
      if (t.k === '(') { i++; const v = expr(0); if (toks[i] && toks[i].k === ')') i++; return v; }
      if (isOpnd(t)) { i++; const v = P.val(t); return t.pct ? P.pct(v) : v; }
      throw 0;
    }
    const LV = P.levels;     // [['+','-'], ['*','/'], ...] 从低到高
    function expr(lv) {
      if (lv >= LV.length) return operand();
      const right = P.rightAssoc && P.rightAssoc[lv];
      let left = expr(lv + 1);
      while (peek() && peek().k === 'op' && LV[lv].includes(peek().o)) {
        const o = toks[i++].o;
        let rv;
        const nt = toks[i], after = toks[i + 1];
        if ((o === '+' || o === '-') && nt && nt.pct && isOpnd(nt) && !(after && after.k === 'op' && !LV[0].includes(after.o)) && P.pctOf) {
          i++; rv = P.pctOf(left, P.val(nt));
        } else rv = right ? expr(lv) : expr(lv + 1);
        left = P.bin(o, left, rv);
      }
      return left;
    }
    const v = expr(0);
    return v;
  }
  const PDEC = {
    levels: [['+', '-'], ['*', '/'], ['xy', 'yroot', 'logy']], rightAssoc: [false, false, true],
    val: t => t.k === 'val' ? t.v : (t.s === '-' || t.s === '' ? 0 : parseFloat(t.s.replace('E', 'e').replace(/e$|e-$/, ''))),
    pct: v => v / 100, pctOf: (l, x) => l * x / 100,
    bin(o, a, b) {
      switch (o) {
        case '+': return a + b; case '-': return a - b; case '*': return a * b; case '/': return a / b;
        case 'xy': return Math.pow(a, b);
        case 'yroot': return b === 0 ? NaN : (a < 0 && Math.abs(b % 2) === 1 ? -Math.pow(-a, 1 / b) : Math.pow(a, 1 / b));
        case 'logy': return Math.log(a) / Math.log(b);
      }
      return NaN;
    }
  };
  const PPROG = {
    levels: [['OR', 'NOR'], ['XOR'], ['AND'], ['shly', 'shry'], ['+', '-'], ['*', '/']],
    val: t => t.v, pct: v => v,
    bin(o, a, b) {
      switch (o) {
        case '+': return i64(a + b); case '-': return i64(a - b); case '*': return i64(a * b);
        case '/': if (b === 0n) throw new Error('div0'); return i64(a / b);
        case 'AND': return a & b; case 'OR': return a | b; case 'XOR': return a ^ b; case 'NOR': return i64(~(a | b));
        case 'shly': return b < 0n || b > 63n ? 0n : i64(a << b);
        case 'shry': return b < 0n || b > 63n ? (a < 0n ? -1n : 0n) : a >> b;
      }
      return 0n;
    }
  };
  OPS.yx = 1; OP_TXT.yx = ' yˣ ';
  PDEC.levels[2].push('yx');
  const pdecBin = PDEC.bin;
  PDEC.bin = (o, a, b) => o === 'yx' ? Math.pow(b, a) : pdecBin(o, a, b);
  const SECOND = { ex: 'op:yx', '10x': '2x', ln: 'op:logy', log10: 'log2', sin: 'asin', cos: 'acos', tan: 'atan', sinh: 'asinh', cosh: 'acosh', tanh: 'atanh' };

  /* ================= 菜单 ================= */
  function calcMenus(api, S) {
    const K = api.win && api.calc ? api.calc : null;
    const C = K ? K.C : {};
    const mi = (m, k) => ({ label: MODE_NAME[m], key: k, checked: K && C.mode === m, disabled: !K, action: () => K.setMode(m) });
    const dec = [-1, 0, 1, 2, 3, 4, 5, 6, 8, 10, 12, 15];
    return [
      { title: '文件', items: [
        { label: '关闭', key: '⌘W', disabled: !K, action: () => api.close() }, '-',
        { label: '存储纸带…', key: '⇧⌘S', disabled: true }, '-',
        { label: '页面设置…', key: '⇧⌘P', disabled: true }, { label: '打印纸带…', key: '⌘P', disabled: true }
      ] },
      { title: '编辑', items: [
        { label: '撤销', key: '⌘Z', disabled: true }, { label: '重做', key: '⇧⌘Z', disabled: true }, '-',
        { label: '剪切', key: '⌘X', disabled: true },
        { label: '拷贝', key: '⌘C', disabled: !K, action: () => K.copy() },
        { label: '粘贴', key: '⌘V', disabled: !K || !S.getTextClip(), action: () => K.paste() },
        { label: '全部清除', disabled: !K, action: () => K.clearAll() }, '-',
        { label: '开始听写…', disabled: true }, { label: '表情与符号', key: 'fn E', disabled: true }
      ] },
      { title: '显示', items: [
        mi('basic', '⌘1'), mi('sci', '⌘2'), mi('prog', '⌘3'), '-',
        { label: '显示千位分隔符', checked: K && C.sep, disabled: !K, action: () => K.set('sep', !C.sep) },
        { label: '小数位数', disabled: !K || C.mode === 'prog', sub: () => dec.map(n => ({ label: n < 0 ? '自动' : String(n), checked: C.dec === n, action: () => K.set('dec', n) })) },
        { label: 'RPN 模式', key: '⌘R', disabled: true }, '-',
        { label: K && C.showHist ? '隐藏历史记录' : '显示历史记录', key: '⌃⌘S', disabled: !K, action: () => K.toggleHist() },
        { label: '清除历史记录', disabled: !K || !C.hist.length, action: () => K.clearHist() }, '-',
        { label: '数学备忘录', action: () => S.openApp('notes') }
      ] },
      { title: '转换', items: [
        { label: '最近使用的换算', disabled: true }, '-',
        ...['面积', '货币', '能量或功', '温度', '长度', '重量和质量', '速度', '压力', '功率', '体积'].map(n => ({ label: n + '…', disabled: true }))
      ] }
    ];
  }

  /* ================= 窗口 ================= */
  function calcWindow(body, api) {
    const S = api.shell, store = api.store;
    const C = {
      mode: store.get('mode', 'basic'), toks: [], res: null, last: null, second: false, rad: !!store.get('rad', false), mem: null,
      base: store.get('base', 10), hist: store.get('hist', []) || [], showHist: !!store.get('showHist', false),
      sep: store.get('sep', true) !== false, dec: store.get('dec', -1)
    };
    if (!SIZE[C.mode]) C.mode = 'basic';
    const K = api.calc = { C };
    const prog = () => C.mode === 'prog';
    const P = () => prog() ? PPROG : PDEC;
    const last = () => C.toks[C.toks.length - 1];
    const isOpnd = t => t && (t.k === 'num' || t.k === 'val');

    body.innerHTML = '<div class="mx-calc"><div class="mx-calc-hist"><div class="mx-calc-hlist"></div>' +
      '<div class="mx-calc-hfoot"><button class="mx-calc-hclear" tabindex="-1">清除</button></div></div>' +
      '<div class="mx-calc-main"><div class="mx-calc-disp">' +
      '<div class="mx-calc-bits"></div><div class="mx-calc-pbar"></div>' +
      '<div class="mx-calc-line1"><span class="mx-calc-flag"></span><span class="mx-calc-expr"></span></div>' +
      '<div class="mx-calc-big"><span></span></div></div><div class="mx-calc-keys"></div></div></div>';
    const root = body.firstChild, keysEl = root.querySelector('.mx-calc-keys'), bigEl = root.querySelector('.mx-calc-big span');
    const exprEl = root.querySelector('.mx-calc-expr'), flagEl = root.querySelector('.mx-calc-flag');
    const bitsEl = root.querySelector('.mx-calc-bits'), pbarEl = root.querySelector('.mx-calc-pbar'), hlist = root.querySelector('.mx-calc-hlist');
    api.toolbar.innerHTML = '<button class="mx-tbtn mx-calc-hbtn" tabindex="-1" title="显示历史记录">' + G.hist + '</button>';
    const hbtn = api.toolbar.firstChild;

    /* ---------- 数字格式 ---------- */
    const group = s => C.sep ? s.replace(/\B(?=(\d{3})+(?!\d))/g, ',') : s;
    function fmtTyped(s) {
      const neg = s[0] === '-'; if (neg) s = s.slice(1);
      const ei = s.indexOf('E'); const mant = ei >= 0 ? s.slice(0, ei) : s, exp = ei >= 0 ? s.slice(ei + 1) : null;
      const dot = mant.indexOf('.');
      let ip = dot >= 0 ? mant.slice(0, dot) : mant;
      if (ip === '') ip = '0';
      let out = group(ip) + (dot >= 0 ? '.' + mant.slice(dot + 1) : '');
      if (exp != null) out += 'e' + exp.replace('-', '−');
      return (neg ? '−' : '') + out;
    }
    function plainNum(v) {
      if (!isFinite(v)) return '';
      if (Object.is(v, -0)) v = 0;
      const a = Math.abs(v);
      if (C.dec >= 0 && a < 1e15) return v.toFixed(C.dec);
      if (a !== 0 && (a >= 1e16 || a < 1e-9)) { const s = v.toExponential(9).split('e'); return s[0].replace(/\.?0+$/, '') + 'e' + (+s[1]); }
      let s = String(+v.toPrecision(15));
      if (/e/.test(s)) s = (+s).toFixed(20).replace(/\.?0+$/, '');
      return s;
    }
    function fmtNum(v) {
      if (typeof v !== 'number' || !isFinite(v)) return '错误';
      const s = plainNum(v), m = s.match(/^(-?)(\d+)(.*)$/);
      return m ? (m[1] ? '−' : '') + group(m[2]) + m[3].replace('-', '−') : s;
    }
    function fmtP(v) {
      if (typeof v !== 'bigint') return '0';
      if (C.base === 10) return (v < 0n ? '−' : '') + group((v < 0n ? -v : v).toString());
      return BigInt.asUintN(64, v).toString(C.base).toUpperCase();
    }
    const fmt = v => prog() ? fmtP(v) : fmtNum(v);
    const wrap = l => /[+−×÷^ ]|^−/.test(l) && !/^\(.*\)$/.test(l) ? '(' + l + ')' : l;
    function label(t) {
      if (t.k === 'num') return (prog() ? fmtP(t.v) : fmtTyped(t.s)) + (t.pct ? '%' : '');
      if (t.k === 'val') return (prog() || t.l == null ? fmt(t.v) : t.l) + (t.pct ? '%' : '');
      if (t.k === 'op') return OP_TXT[t.o];
      return t.k;
    }
    const disp = toks => toks.map(label).join('');

    /* ---------- 运算 ---------- */
    function fresh() { if (!C.toks.length && C.res) C.res = null; }
    function pushOperand(t) {
      fresh();
      const l = last();
      if (l && (isOpnd(l) || l.k === ')')) C.toks.push({ k: 'op', o: '*' });
      C.toks.push(t);
    }
    const pushVal = (v, l) => { pushOperand({ k: 'val', v, l }); paint(); };
    function takeOperand() {
      const t = last();
      if (!t) {
        const r = C.res; C.res = null;
        if (r && !r.err) return { v: r.v, l: fmt(r.v) };
        return { v: prog() ? 0n : 0, l: '0' };
      }
      if (isOpnd(t)) { C.toks.pop(); let v = P().val(t); if (t.pct) v = P().pct(v); return { v, l: label(t) }; }
      if (t.k === ')') {
        let d = 0, j = C.toks.length - 1;
        for (; j >= 0; j--) { const k = C.toks[j].k; if (k === ')') d++; else if (k === '(' && --d === 0) break; }
        const inner = C.toks.slice(j + 1, -1);
        C.toks.splice(j);
        let v; try { v = evaluate(inner, P()); } catch (e) { v = prog() ? 0n : NaN; }
        return { v, l: '(' + disp(inner) + ')' };
      }
      return { v: prog() ? 0n : 0, l: '0' };
    }
    const trig = (f, v) => { if (!C.rad && f === Math.tan && Math.abs(v % 180) === 90) return NaN; const r = f(C.rad ? v : v * Math.PI / 180); return Math.abs(r) < 1e-15 ? 0 : r; };
    const atrig = (f, v) => C.rad ? f(v) : f(v) * 180 / Math.PI;
    const UN = {
      x2: [v => v * v, l => wrap(l) + '²'], x3: [v => v * v * v, l => wrap(l) + '³'],
      ex: [Math.exp, l => 'e^' + wrap(l)], '10x': [v => Math.pow(10, v), l => '10^' + wrap(l)], '2x': [v => Math.pow(2, v), l => '2^' + wrap(l)],
      inv: [v => 1 / v, l => '1/' + wrap(l)], sqrt: [Math.sqrt, l => '√' + wrap(l)], cbrt: [Math.cbrt, l => '∛' + wrap(l)],
      ln: [Math.log, l => 'ln(' + l + ')'], log10: [Math.log10, l => 'log(' + l + ')'], log2: [Math.log2, l => 'log₂(' + l + ')'],
      fact: [fact, l => wrap(l) + '!'],
      sin: [v => trig(Math.sin, v), l => 'sin(' + l + ')'], cos: [v => trig(Math.cos, v), l => 'cos(' + l + ')'], tan: [v => trig(Math.tan, v), l => 'tan(' + l + ')'],
      asin: [v => atrig(Math.asin, v), l => 'sin⁻¹(' + l + ')'], acos: [v => atrig(Math.acos, v), l => 'cos⁻¹(' + l + ')'], atan: [v => atrig(Math.atan, v), l => 'tan⁻¹(' + l + ')'],
      sinh: [Math.sinh, l => 'sinh(' + l + ')'], cosh: [Math.cosh, l => 'cosh(' + l + ')'], tanh: [Math.tanh, l => 'tanh(' + l + ')'],
      asinh: [Math.asinh, l => 'sinh⁻¹(' + l + ')'], acosh: [Math.acosh, l => 'cosh⁻¹(' + l + ')'], atanh: [Math.atanh, l => 'tanh⁻¹(' + l + ')']
    };
    const PUN = { shl: v => i64(v << 1n), shr: v => v >> 1n, RoL: v => rot(v, true), RoR: v => rot(v, false), twos: v => i64(-v), ones: v => i64(~v), bflip: v => flip(v, 8), wflip: v => flip(v, 16) };
    function unary(id) {
      const o = takeOperand();
      if (prog()) { C.toks.push({ k: 'val', v: PUN[id](o.v) }); return paint(); }
      const f = UN[id]; if (!f) return;
      C.toks.push({ k: 'val', v: f[0](o.v), l: f[1](o.l) });
      paint();
    }
    function parseP(s) {
      if (!s) return 0n;
      try { return i64(C.base === 16 ? BigInt('0x' + s) : C.base === 8 ? BigInt('0o' + s) : BigInt(s)); } catch (e) { return 0n; }
    }
    function digit(d) {
      fresh();
      const t = last();
      if (t && t.k === 'num') {
        if (prog()) {
          const s = (t.s === '0' ? '' : t.s) + d;
          if (s.replace(/^0+/, '').length > { 16: 16, 10: 19, 8: 22 }[C.base]) return;
          t.s = s; t.v = parseP(s);
        } else {
          if (t.s.replace(/[^0-9]/g, '').length >= 16 && t.s.indexOf('E') < 0) return;
          if (t.s === '0') t.s = d; else if (t.s === '-0') t.s = '-' + d; else t.s += d;
        }
      } else {
        if (t && (isOpnd(t) || t.k === ')')) C.toks.push({ k: 'op', o: '*' });
        C.toks.push(prog() ? { k: 'num', s: d, v: parseP(d) } : { k: 'num', s: d });
      }
      paint();
    }
    function dot() {
      fresh();
      const t = last();
      if (t && t.k === 'num') { if (t.s.indexOf('.') < 0 && t.s.indexOf('E') < 0) t.s = (t.s === '' || t.s === '-' ? t.s + '0' : t.s) + '.'; }
      else pushOperand({ k: 'num', s: '0.' });
      paint();
    }
    function op(o) {
      if (!C.toks.length) {
        const r = C.res;
        C.toks = [r && !r.err ? { k: 'val', v: r.v, l: fmt(r.v) } : (prog() ? { k: 'val', v: 0n } : { k: 'num', s: '0' })];
        C.res = null;
      }
      const t = last();
      if (t.k === 'op') t.o = o;
      else if (t.k === '(') { if (o === '-' && !prog()) C.toks.push({ k: 'num', s: '-' }); }
      else { if (t.k === 'num' && t.s && /E-?$/.test(t.s)) t.s = t.s.replace(/E-?$/, ''); C.toks.push({ k: 'op', o }); }
      paint();
    }
    function lparen() { fresh(); const l = last(); if (l && (isOpnd(l) || l.k === ')')) C.toks.push({ k: 'op', o: '*' }); C.toks.push({ k: '(' }); paint(); }
    function rparen() {
      const open = C.toks.filter(t => t.k === '(').length - C.toks.filter(t => t.k === ')').length;
      const l = last();
      if (open > 0 && l && (isOpnd(l) || l.k === ')')) { C.toks.push({ k: ')' }); paint(); }
    }
    function cleaned() {
      const tk = C.toks.slice();
      while (tk.length && (tk[tk.length - 1].k === 'op' || tk[tk.length - 1].k === '(')) tk.pop();
      let open = tk.filter(t => t.k === '(').length - tk.filter(t => t.k === ')').length;
      while (open-- > 0) tk.push({ k: ')' });
      return tk;
    }
    function safeEval(tk) { try { return evaluate(tk, P()); } catch (e) { return prog() ? null : NaN; } }
    const bad = v => v == null || (typeof v === 'number' && !isFinite(v));
    function equals() {
      if (!C.toks.length) {
        if (C.res && !C.res.err && C.last) {
          let v; try { v = P().bin(C.last.o, C.res.v, C.last.v); } catch (e) { v = null; }
          finish(fmt(C.res.v) + OP_TXT[C.last.o] + fmt(C.last.v), v);
        }
        return;
      }
      const tk = cleaned();
      if (!tk.length) return;
      const n = tk.length;
      C.last = n >= 3 && tk[n - 2].k === 'op' && isOpnd(tk[n - 1]) && !tk[n - 1].pct ? { o: tk[n - 2].o, v: P().val(tk[n - 1]) } : null;
      finish(disp(tk), safeEval(tk));
    }
    function finish(e, v) {
      const err = bad(v);
      C.res = { e, v, err };
      C.toks = [];
      if (!err) {
        C.hist.push({ e, r: fmt(v), v: String(v), m: prog() ? 'prog' : 'dec' });
        if (C.hist.length > 60) C.hist.splice(0, C.hist.length - 60);
        store.set('hist', C.hist);
      }
      paint(); paintHist();
    }
    function backspace() {
      const t = last(); if (!t) { clearAll(); return; }
      if (t.pct) t.pct = false;
      else if (t.k === 'num' && t.s.length > 1) {
        t.s = t.s.slice(0, -1);
        if (t.s === '-') C.toks.pop(); else if (prog()) t.v = parseP(t.s);
      } else C.toks.pop();
      paint();
    }
    function clearAll() { C.toks = []; C.res = null; C.last = null; paint(); }
    function negate() {
      if (!C.toks.length) {
        const r = C.res;
        if (r && !r.err) { const v = prog() ? i64(-r.v) : -r.v; C.toks = [{ k: 'val', v, l: fmt(v) }]; C.res = null; }
        else C.toks = prog() ? [{ k: 'val', v: 0n }] : [{ k: 'num', s: '-0' }];
        return paint();
      }
      const t = last();
      if (t.k === 'num' && !prog()) {
        if (t.s.indexOf('E') >= 0) t.s = t.s.replace(/E(-?)/, (m, g) => g ? 'E' : 'E-');
        else t.s = t.s[0] === '-' ? t.s.slice(1) : '-' + (t.s || '0');
      } else if (isOpnd(t)) {
        C.toks.pop();
        const v = prog() ? i64(-P().val(t)) : -P().val(t);
        C.toks.push({ k: 'val', v, l: prog() || t.l == null ? null : (t.l[0] === '−' ? t.l.slice(1) : '−' + wrap(t.l)), pct: t.pct });
      } else if (t.k === ')') { const o = takeOperand(); C.toks.push({ k: 'val', v: prog() ? i64(-o.v) : -o.v, l: prog() ? null : '−' + o.l }); }
      else if (!prog()) C.toks.push({ k: 'num', s: '-0' });
      paint();
    }
    function percent() {
      if (!C.toks.length && C.res && !C.res.err) { C.toks = [{ k: 'val', v: C.res.v, l: fmt(C.res.v) }]; C.res = null; }
      const t = last();
      if (isOpnd(t)) t.pct = !t.pct;
      else if (t && t.k === ')') { const o = takeOperand(); C.toks.push({ k: 'val', v: o.v, l: o.l, pct: true }); }
      paint();
    }
    function ee() {
      const t = last();
      if (t && t.k === 'num' && t.s.indexOf('E') < 0) { t.s = (/^-?0?$/.test(t.s) ? t.s.replace(/0?$/, '1') : t.s.replace(/\.$/, '')) + 'E'; paint(); }
    }
    function currentValue() {
      if (C.toks.length) return safeEval(cleaned());
      return C.res && !C.res.err ? C.res.v : (prog() ? 0n : 0);
    }
    /* 程序员模式里"当前数"（位显示用） */
    function curP() {
      const t = last();
      if (!t) return C.res && !C.res.err && typeof C.res.v === 'bigint' ? C.res.v : 0n;
      if (isOpnd(t)) return P().val(t);
      const v = safeEval(cleaned());
      return typeof v === 'bigint' ? v : 0n;
    }
    function toggleBit(b) {
      const bit = 1n << BigInt(b);
      const t = last();
      if (!t) { const v = C.res && !C.res.err && typeof C.res.v === 'bigint' ? C.res.v : 0n; C.res = null; C.toks = [{ k: 'val', v: i64(v ^ bit) }]; }
      else if (isOpnd(t)) { C.toks.pop(); C.toks.push({ k: 'val', v: i64(P().val(t) ^ bit) }); }
      else pushOperand({ k: 'val', v: i64(bit) });
      paint();
    }

    /* ---------- 按键分派 ---------- */
    function press(id) {
      if (id === 'modes') return modesMenu();
      if (prog()) {
        if (/^[0-9A-F]$/.test(id)) { if (parseInt(id, 16) < C.base) digit(id); return; }
        if (id === 'FF' || id === '00') { if (C.base === 16) { digit(id[0]); digit(id[1]); } return; }
        if (PUN[id]) return unary(id);
        if (OPS[id]) return op(id);
        if (id === '=') return equals();
        if (id === 'pdel' || id === 'del') return backspace();
        if (id === 'AC') return clearAll();
        return;
      }
      if (/^[0-9]$/.test(id)) return digit(id);
      if (C.second && SECOND[id]) { const s = SECOND[id]; C.second = false; return s.indexOf('op:') === 0 ? op(s.slice(3)) : unary(s); }
      if (OPS[id]) return op(id);
      switch (id) {
        case '.': return dot();
        case '=': return equals();
        case 'del': return C.toks.length ? backspace() : clearAll();
        case 'AC': return clearAll();
        case 'neg': return negate();
        case 'pct': return percent();
        case '(': return lparen();
        case ')': return rparen();
        case '2nd': C.second = !C.second; return paint();
        case 'rad': C.rad = !C.rad; store.set('rad', C.rad); return paint();
        case 'mc': C.mem = null; return paint();
        case 'm+': case 'm-': { const v = currentValue(); if (!bad(v)) C.mem = (C.mem || 0) + (id === 'm+' ? v : -v); return paint(); }
        case 'mr': return C.mem != null ? pushVal(C.mem, fmtNum(C.mem)) : undefined;
        case 'pi': return pushVal(Math.PI, 'π');
        case 'e': return pushVal(Math.E, 'e');
        case 'rand': { const r = Math.random(); return pushVal(r, fmtNum(r)); }
        case 'EE': return ee();
      }
      if (UN[id]) unary(id);
    }

    /* ---------- 绘制 ---------- */
    function kcls(id) {
      if (id === '+' || id === '-' || id === '*' || id === '/' || id === '=') return 'op';
      if (['del', 'neg', 'pct', 'pdel', 'AC'].includes(id)) return 'fn';
      if (/^[0-9A-F.]$/.test(id) || id === 'FF' || id === '00' || id === 'modes') return 'num';
      return 'sci';
    }
    function klabel(id) {
      if (id === 'pdel') return G.del;
      if (G[id]) return G[id];
      if (C.second && LABEL2[id]) return LABEL2[id];
      if (id === 'rad') return C.rad ? 'Deg' : 'Rad';
      return LABEL[id] || esc(id);
    }
    function buildKeys() {
      let rows;
      if (C.mode === 'basic') rows = BASIC;
      else if (C.mode === 'sci') rows = SCI.map((r, i) => r.concat(BASIC[i]));
      else rows = PROG;
      keysEl.innerHTML = rows.map(r => r.map(k0 => {
        const [id, span] = k0.split(':');
        return '<button class="mx-calc-k mx-calc-' + kcls(id) + (id.length > 3 && kcls(id) === 'sci' ? ' mx-calc-small' : '') + '" tabindex="-1" data-k="' + esc(id) + '"' + (span ? ' style="grid-column:span ' + span + '"' : '') + '><span class="mx-calc-kl">' + klabel(id) + '</span></button>';
      }).join('')).join('');
      root.className = 'mx-calc mx-calc-m-' + C.mode + (C.showHist ? ' mx-calc-hon' : '');
      if (prog()) {
        const nibs = (top, fn) => Array.from({ length: 8 }, (_, g) => '<span class="mx-calc-nib">' + Array.from({ length: 4 }, (_, j) => fn(top - g * 4 - j)).join('') + '</span>').join('');
        bitsEl.innerHTML = [63, 31].map(top => '<div class="mx-calc-bitrow">' + nibs(top, b => '<i data-b="' + b + '">0</i>') + '</div>' +
          '<div class="mx-calc-bitrow mx-calc-bitlbl">' + nibs(top, b => '<i>' + ([top, top - 16, top - 31].includes(b) ? '<b>' + b + '</b>' : '') + '</i>') + '</div>').join('');
        pbarEl.innerHTML = '<div class="mx-calc-base">' + [[8, '8'], [10, '10'], [16, '16']].map(([b, l]) => '<button tabindex="-1" data-base="' + b + '">' + l + '</button>').join('') + '</div>' +
          '<span class="mx-calc-pinfo"></span>';
      } else { bitsEl.innerHTML = ''; pbarEl.innerHTML = ''; }
      paint();
    }
    function fitBig() {
      const box = bigEl.parentNode;
      const base = C.mode === 'basic' ? 50 : C.mode === 'sci' ? 46 : 38;
      bigEl.style.fontSize = base + 'px';
      const W = box.clientWidth, sw = bigEl.scrollWidth;
      if (W && sw > W) bigEl.style.fontSize = Math.max(18, Math.floor(base * W / sw * 0.98)) + 'px';
    }
    function paint() {
      const t = last();
      let big;
      if (C.toks.length) big = disp(C.toks);
      else if (C.res) big = C.res.err ? '错误' : fmt(C.res.v);
      else big = '0';
      if (t && t.k === 'num' && t.s === '-' && !prog()) big = big.replace(/−$/, '−0');
      bigEl.textContent = big;
      exprEl.textContent = !C.toks.length && C.res ? C.res.e : '';
      flagEl.textContent = C.mode === 'sci' && C.rad ? 'Rad' : '';
      fitBig();
      // 按键状态
      const del = keysEl.querySelector('[data-k="del"]');
      if (del) { const showDel = C.toks.length > 0; del.classList.toggle('mx-calc-ac', !showDel); del.firstChild.innerHTML = showDel ? G.del : 'AC'; }
      keysEl.querySelectorAll('.mx-calc-op').forEach(b => b.classList.toggle('mx-calc-sel', !!(t && t.k === 'op' && t.o === b.dataset.k)));
      const sec = keysEl.querySelector('[data-k="2nd"]'); if (sec) sec.classList.toggle('mx-on', C.second);
      keysEl.querySelectorAll('[data-k]').forEach(b => { const id = b.dataset.k; if (LABEL2[id] || id === 'rad') b.firstChild.innerHTML = klabel(id); });
      const mr = keysEl.querySelector('[data-k="mr"]'); if (mr) mr.classList.toggle('mx-calc-mem', C.mem != null);
      if (prog()) {
        const v = BigInt.asUintN(64, curP());
        bitsEl.querySelectorAll('[data-b]').forEach(i => { const on = (v >> BigInt(+i.dataset.b)) & 1n; i.textContent = on ? '1' : '0'; i.classList.toggle('mx-on', !!on); });
        pbarEl.querySelectorAll('[data-base]').forEach(b => b.classList.toggle('mx-on', +b.dataset.base === C.base));
        keysEl.querySelectorAll('[data-k]').forEach(b => {
          const id = b.dataset.k;
          b.disabled = (/^[0-9A-F]$/.test(id) && parseInt(id, 16) >= C.base) || ((id === 'FF' || id === '00') && C.base !== 16);
        });
        const info = pbarEl.querySelector('.mx-calc-pinfo');
        if (info) info.textContent = { 8: '八进制', 10: '十进制', 16: '十六进制' }[C.base];
      }
      S.emit('menus');
    }
    function paintHist() {
      hlist.innerHTML = C.hist.length ? C.hist.map((h, i) => '<div class="mx-calc-hi" data-i="' + i + '"><div class="mx-calc-he">' + esc(h.e) + ' =</div><div class="mx-calc-hr">' + esc(h.r) + '</div></div>').reverse().join('')
        : '<div class="mx-calc-hempty">无历史记录</div>';
      root.querySelector('.mx-calc-hclear').disabled = !C.hist.length;
    }

    /* ---------- 窗口尺寸 / 模式 ---------- */
    function fit(anim, dx) {
      const s = SIZE[C.mode], w = s.w + (C.showHist ? HIST_W : 0), hh = s.h;
      const r = api.win.rect, wa = S.workArea();
      let x = r.x + (dx || 0), y = r.y;
      x = Math.max(wa.x, Math.min(x, wa.x + wa.w - w)); y = Math.max(wa.y, Math.min(y, wa.y + wa.h - hh));
      if (anim) { api.win.el.classList.add('wm-anim-rect'); api.timeout(() => api.win.el.classList.remove('wm-anim-rect'), 260); }
      api.win.setRect({ x, y, w, h: hh });
      api.timeout(fitBig, anim ? 200 : 0);
    }
    K.setMode = function (m) {
      if (m === C.mode) return;
      const was = C.mode;
      let rv = C.res && !C.res.err ? C.res.v : (C.toks.length ? currentValue() : null);
      C.mode = m; store.set('mode', m);
      C.toks = []; C.last = null; C.second = false;
      if (rv != null && !bad(rv)) {
        if (m === 'prog' && typeof rv === 'number') rv = i64(BigInt(Math.trunc(rv)));
        if (m !== 'prog' && typeof rv === 'bigint') rv = Number(rv);
        C.res = { e: '', v: rv, err: false };
      } else C.res = null;
      if (was !== m) { buildKeys(); fit(true); }
    };
    K.toggleHist = function () {
      C.showHist = !C.showHist; store.set('showHist', C.showHist);
      root.classList.toggle('mx-calc-hon', C.showHist);
      hbtn.classList.toggle('mx-on', C.showHist);
      hbtn.title = C.showHist ? '隐藏历史记录' : '显示历史记录';
      fit(true, C.showHist ? -HIST_W : HIST_W);
    };
    K.clearHist = function () { C.hist = []; store.set('hist', C.hist); paintHist(); S.emit('menus'); };
    K.clearAll = clearAll;
    K.press = press;
    K.set = function (k, v) { C[k] = v; store.set(k, v); paint(); paintHist(); };
    K.copy = function () {
      const v = currentValue();
      if (bad(v)) return;
      const s = prog() ? (C.base === 10 ? v.toString() : BigInt.asUintN(64, v).toString(C.base).toUpperCase()) : plainNum(v);
      S.setTextClip(s);
      bigEl.parentNode.classList.remove('mx-calc-flash'); void bigEl.offsetWidth; bigEl.parentNode.classList.add('mx-calc-flash');
    };
    K.paste = function () {
      const s = String(S.getTextClip() || '').trim().replace(/[,\s]/g, '').replace(/−/g, '-');
      let tok = null;
      if (prog()) {
        const re = { 16: /^-?(0x)?[0-9a-f]+$/i, 10: /^-?\d+$/, 8: /^-?[0-7]+$/ }[C.base];
        if (!re.test(s)) return;
        const neg = s[0] === '-', body = s.replace(/^-/, '').replace(/^0x/i, '').toUpperCase();
        const v = parseP(body); tok = { k: 'val', v: neg ? i64(-v) : v };
      } else {
        if (!/^-?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i.test(s)) return;
        const v = parseFloat(s); tok = { k: 'val', v, l: fmtNum(v) };
      }
      const t = last();
      if (isOpnd(t)) C.toks.pop();
      pushOperand(tok);
      paint();
    };
    function useHist(i) {
      const hh = C.hist[i]; if (!hh) return;
      let v;
      if (prog()) { try { v = hh.m === 'prog' ? BigInt(hh.v) : i64(BigInt(Math.trunc(+hh.v))); } catch (e) { return; } }
      else v = Number(hh.v);
      const t = last();
      if (isOpnd(t)) C.toks.pop();
      pushOperand(prog() ? { k: 'val', v } : { k: 'val', v, l: fmtNum(v) });
      paint();
    }
    function modesMenu() {
      const b = keysEl.querySelector('[data-k="modes"]');
      api.menu([
        ...['basic', 'sci', 'prog'].map(m => ({ label: MODE_NAME[m], key: { basic: '⌘1', sci: '⌘2', prog: '⌘3' }[m], checked: C.mode === m, action: () => K.setMode(m) })), '-',
        { label: '数学备忘录', action: () => S.openApp('notes') }, '-',
        { label: '转换', disabled: true }
      ], { anchor: b, side: 'top', align: 'start', gap: 6 });
    }

    /* ---------- 事件 ---------- */
    root.addEventListener('pointerdown', e => { if (e.target.closest('button')) e.preventDefault(); });
    keysEl.addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (b && !b.disabled) press(b.dataset.k); });
    bitsEl.addEventListener('click', e => { const i = e.target.closest('[data-b]'); if (i) toggleBit(+i.dataset.b); });
    pbarEl.addEventListener('click', e => {
      const b = e.target.closest('[data-base]'); if (!b) return;
      C.base = +b.dataset.base; store.set('base', C.base);
      C.toks.forEach(t => { if (t.k === 'num') { if (t.v >= 0n) t.s = t.v.toString(C.base).toUpperCase(); else { t.k = 'val'; } } });
      paint();
    });
    hlist.addEventListener('click', e => { const it = e.target.closest('[data-i]'); if (it) useHist(+it.dataset.i); });
    hlist.addEventListener('contextmenu', e => {
      e.preventDefault();
      const it = e.target.closest('[data-i]');
      const sc = S.ctx.screen.scale || 1, sr = S.el.stage.getBoundingClientRect();
      api.menu([
        { label: '拷贝', disabled: !it, action: () => S.setTextClip(C.hist[+it.dataset.i].r.replace(/,/g, '').replace(/−/g, '-')) },
        { label: '删除', disabled: !it, action: () => { C.hist.splice(+it.dataset.i, 1); store.set('hist', C.hist); paintHist(); } }, '-',
        { label: '清除历史记录', disabled: !C.hist.length, action: K.clearHist }
      ], { x: (e.clientX - sr.left) / sc, y: (e.clientY - sr.top) / sc });
    });
    root.querySelector('.mx-calc-hclear').addEventListener('click', K.clearHist);
    hbtn.addEventListener('click', K.toggleHist);

    const KEYMAP = { Enter: '=', '=': '=', '+': '+', '-': '-', '*': '*', x: '*', X: '*', '/': '/', '.': '.', ',': '.', '%': 'pct', '(': '(', ')': ')', '^': 'xy', p: 'pi', Backspace: 'del', Delete: 'del', Escape: 'AC', c: 'AC', C: 'AC' };
    function flashKey(id) {
      const b = keysEl.querySelector('[data-k="' + id + '"]') || (id === 'AC' && keysEl.querySelector('[data-k="del"]'));
      if (!b) return;
      b.classList.add('mx-calc-hit');
      api.timeout(() => b.classList.remove('mx-calc-hit'), 110);
    }
    api.listen(document, 'keydown', e => {
      if (!api.win.el.classList.contains('wm-active') || e.metaKey || e.ctrlKey || e.altKey) return;
      if (NS.ui.menuOpen() || api.win.el.querySelector('.mx-alert-wrap, .mx-sheet-wrap')) return;
      const tg = e.target;
      if (tg && (tg.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(tg.tagName))) return;
      let id = null;
      const k = e.key;
      if (/^[0-9]$/.test(k)) id = k;
      else if (prog() && /^[a-fA-F]$/.test(k)) id = k.toUpperCase();
      else if (KEYMAP[k]) id = KEYMAP[k];
      if (!id) return;
      if (prog()) { if (id === 'del') id = 'pdel'; if (['pct', '(', ')', 'xy', 'pi', '.'].includes(id)) return; }
      else if (C.mode === 'basic' && ['(', ')', 'xy', 'pi'].includes(id)) return;
      e.preventDefault(); e.stopPropagation();
      flashKey(id === 'AC' && !prog() ? 'del' : id);
      press(id);
    });
    api.on('focus', () => S.emit('menus'));

    buildKeys();
    paintHist();
    hbtn.classList.toggle('mx-on', C.showHist);
    if (C.mode !== 'basic' || C.showHist) fit(false);
  }

  NS.defineApp({
    id: 'calculator', name: '计算器', icon: 'calculator', titlebar: 'none', cls: 'mx-calc-win', single: true, quitOnClose: true,
    resizable: false, maximizable: false, w: SIZE.basic.w, h: SIZE.basic.h, minW: 200, minH: 300, noFullscreen: true,
    keywords: 'calculator jisuanqi 计算器 jsq', category: 'utilities',
    about: { version: '11.0', build: '228', copyright: '界面复刻学习作品 · 与 Apple 无关' },
    menus: (api, S) => calcMenus(api, S),
    render(body, api) { calcWindow(body, api); }
  });
})();

