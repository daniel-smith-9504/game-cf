/* ===========================================================
   OSSim 共享办公引擎 · 公式计算（表格引擎和演示里的图表共用）
   O.calc.create(book) → { value(sheetIdx, ref), display(sheetIdx, ref), clear() }
   支持：四则运算 + - * / ^ % &、比较、单元格引用 A1 / $A$1 / A1:B5 / 工作表2!A1、
   SUM AVERAGE MIN MAX COUNT COUNTA IF ROUND ROUNDUP ROUNDDOWN ABS SQRT POWER INT MOD PRODUCT MEDIAN
   AND OR NOT IFERROR SUMIF COUNTIF AVERAGEIF CONCAT CONCATENATE LEN LEFT RIGHT MID UPPER LOWER TRIM TODAY NOW VLOOKUP PI RAND
   =========================================================== */
(function () {
  'use strict';
  const O = OSSim.office;
  const E = code => ({ err: code });
  const isErr = v => v && typeof v === 'object' && v.err;
  O.isErr = isErr;
  const REF = /^\$?([A-Z]{1,3})\$?(\d{1,6})$/;
  O.parseRef = function (ref) { const m = REF.exec(String(ref).toUpperCase()); return m ? { c: O.colIndex(m[1]), r: +m[2] - 1 } : null; };
  O.refName = (c, r) => O.colName(c) + (r + 1);

  /* ---------- 词法 ---------- */
  function lex(s) {
    const t = []; let i = 0;
    while (i < s.length) {
      const c = s[i];
      if (/\s/.test(c)) { i++; continue; }
      if (c === '"') { let j = i + 1, v = ''; while (j < s.length) { if (s[j] === '"') { if (s[j + 1] === '"') { v += '"'; j += 2; continue; } break; } v += s[j++]; } t.push({ t: 'str', v }); i = j + 1; continue; }
      let m = /^(\d+\.?\d*(e[+-]?\d+)?|\.\d+)/i.exec(s.slice(i));
      if (m) { t.push({ t: 'num', v: parseFloat(m[0]) }); i += m[0].length; continue; }
      m = /^((?:'[^']+'|[A-Za-z_一-鿿][\w一-鿿]*)!)?(\$?[A-Za-z]{1,3}\$?\d{1,6})(:\$?[A-Za-z]{1,3}\$?\d{1,6})?(?![\w(])/.exec(s.slice(i));
      if (m) { t.push({ t: 'ref', sheet: m[1] ? m[1].slice(0, -1).replace(/^'|'$/g, '') : null, a: m[2].toUpperCase(), b: m[3] ? m[3].slice(1).toUpperCase() : null }); i += m[0].length; continue; }
      m = /^[A-Za-z_][A-Za-z0-9_.]*/.exec(s.slice(i));
      if (m) { const w = m[0].toUpperCase(); i += m[0].length; if (s[i] === '(') { t.push({ t: 'fn', v: w }); i++; } else if (w === 'TRUE' || w === 'FALSE') t.push({ t: 'bool', v: w === 'TRUE' }); else t.push({ t: 'name', v: w }); continue; }
      m = /^(<>|<=|>=|[-+*/^&=<>%(),:;])/.exec(s.slice(i));
      if (m) { t.push({ t: 'op', v: m[0] === ';' ? ',' : m[0] }); i += m[0].length; continue; }
      throw E('#NAME?');
    }
    return t;
  }
  /* ---------- 语法（递归下降） ---------- */
  function parse(src) {
    const tk = lex(src); let p = 0;
    const peek = () => tk[p], eat = v => { const x = tk[p]; if (!x || (v && x.v !== v)) throw E('#VALUE!'); p++; return x; };
    function cmp() { let a = cat(); while (peek() && ['=', '<>', '<', '>', '<=', '>='].includes(peek().v) && peek().t === 'op') { const o = eat().v; a = { o, a, b: cat() }; } return a; }
    function cat() { let a = add(); while (peek() && peek().v === '&' && peek().t === 'op') { eat(); a = { o: '&', a, b: add() }; } return a; }
    function add() { let a = mul(); while (peek() && peek().t === 'op' && (peek().v === '+' || peek().v === '-')) { const o = eat().v; a = { o, a, b: mul() }; } return a; }
    function mul() { let a = pow(); while (peek() && peek().t === 'op' && (peek().v === '*' || peek().v === '/')) { const o = eat().v; a = { o, a, b: pow() }; } return a; }
    function pow() { let a = unary(); while (peek() && peek().t === 'op' && peek().v === '^') { eat(); a = { o: '^', a, b: unary() }; } return a; }
    function unary() { if (peek() && peek().t === 'op' && (peek().v === '-' || peek().v === '+')) { const o = eat().v; const x = unary(); return o === '-' ? { o: 'neg', a: x } : x; } return pct(); }
    function pct() { let a = prim(); while (peek() && peek().t === 'op' && peek().v === '%') { eat(); a = { o: '%', a }; } return a; }
    function prim() {
      const x = peek(); if (!x) throw E('#VALUE!');
      if (x.t === 'num' || x.t === 'str' || x.t === 'bool') { p++; return { k: x.v }; }
      if (x.t === 'ref') { p++; return { ref: x }; }
      if (x.t === 'name') { p++; if (x.v === 'PI') return { k: Math.PI }; throw E('#NAME?'); }
      if (x.t === 'fn') { p++; const args = []; if (!(peek() && peek().v === ')')) { do { if (peek() && (peek().v === ',' || peek().v === ')')) args.push({ k: null }); else args.push(cmp()); } while (peek() && peek().v === ',' && eat()); } eat(')'); return { fn: x.v, args }; }
      if (x.v === '(') { p++; const e = cmp(); eat(')'); return e; }
      throw E('#VALUE!');
    }
    const ast = cmp(); if (p < tk.length) throw E('#VALUE!');
    return ast;
  }

  /* ---------- 求值 ---------- */
  const num = v => { if (isErr(v)) throw v; if (v === null || v === '' || v === undefined) return 0; if (typeof v === 'boolean') return v ? 1 : 0; if (typeof v === 'number') return v; const n = Number(String(v).replace(/,/g, '')); if (isNaN(n)) throw E('#VALUE!'); return n; };
  const str = v => { if (isErr(v)) throw v; if (v === null || v === undefined) return ''; if (typeof v === 'boolean') return v ? 'TRUE' : 'FALSE'; return String(v); };
  const flat = args => { const out = []; args.forEach(a => { if (a && a.range) a.range.forEach(row => row.forEach(v => out.push({ v, fromRange: true }))); else out.push({ v: a, fromRange: false }); }); return out; };
  const nums = args => flat(args).filter(x => { if (isErr(x.v)) throw x.v; return x.fromRange ? typeof x.v === 'number' : x.v !== null; }).map(x => num(x.v));
  const crit = (c) => {
    const m = /^(<=|>=|<>|<|>|=)?(.*)$/.exec(String(c)); const op = m[1] || '=', rhs = m[2]; const rn = Number(rhs);
    return v => { const isN = rhs !== '' && !isNaN(rn) && typeof v === 'number'; const a = isN ? v : String(v == null ? '' : v).toLowerCase(), b = isN ? rn : rhs.toLowerCase();
      return op === '=' ? (rhs.includes('*') ? new RegExp('^' + rhs.toLowerCase().replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*') + '$').test(String(a)) : a === b) : op === '<>' ? a !== b : op === '<' ? a < b : op === '>' ? a > b : op === '<=' ? a <= b : a >= b; };
  };
  const rnd = (x, d, f) => { const k = Math.pow(10, d); return f(x * k * (1 + Math.sign(x) * 1e-15)) / k; };
  const FN = {
    SUM: a => nums(a).reduce((s, x) => s + x, 0),
    AVERAGE: a => { const n = nums(a); if (!n.length) throw E('#DIV/0!'); return n.reduce((s, x) => s + x, 0) / n.length; },
    MIN: a => { const n = nums(a); return n.length ? Math.min(...n) : 0; },
    MAX: a => { const n = nums(a); return n.length ? Math.max(...n) : 0; },
    COUNT: a => flat(a).filter(x => typeof x.v === 'number' || (!x.fromRange && x.v !== null && !isNaN(Number(x.v)) && x.v !== '')).length,
    COUNTA: a => flat(a).filter(x => x.v !== null && x.v !== '').length,
    PRODUCT: a => nums(a).reduce((s, x) => s * x, 1),
    MEDIAN: a => { const n = nums(a).sort((x, y) => x - y); if (!n.length) throw E('#NUM!'); const h = n.length >> 1; return n.length % 2 ? n[h] : (n[h - 1] + n[h]) / 2; },
    ROUND: a => rnd(num(a[0]), num(a[1] || 0), Math.round), ROUNDUP: a => rnd(num(a[0]), num(a[1] || 0), x => x < 0 ? Math.floor(x) : Math.ceil(x)), ROUNDDOWN: a => rnd(num(a[0]), num(a[1] || 0), Math.trunc),
    ABS: a => Math.abs(num(a[0])), INT: a => Math.floor(num(a[0])), SQRT: a => { const x = num(a[0]); if (x < 0) throw E('#NUM!'); return Math.sqrt(x); },
    POWER: a => Math.pow(num(a[0]), num(a[1])), MOD: a => { const d = num(a[1]); if (!d) throw E('#DIV/0!'); const x = num(a[0]); return x - d * Math.floor(x / d); },
    PI: () => Math.PI, RAND: () => Math.random(),
    AND: a => flat(a).every(x => !!num(x.v)), OR: a => flat(a).some(x => !!num(x.v)), NOT: a => !num(a[0]),
    CONCAT: a => flat(a).map(x => str(x.v)).join(''), CONCATENATE: a => flat(a).map(x => str(x.v)).join(''),
    LEN: a => str(a[0]).length, UPPER: a => str(a[0]).toUpperCase(), LOWER: a => str(a[0]).toLowerCase(), TRIM: a => str(a[0]).trim().replace(/\s+/g, ' '),
    LEFT: a => str(a[0]).slice(0, a.length > 1 ? num(a[1]) : 1), RIGHT: a => { const s = str(a[0]), n = a.length > 1 ? num(a[1]) : 1; return n ? s.slice(-n) : ''; },
    MID: a => str(a[0]).substr(num(a[1]) - 1, num(a[2])),
    TODAY: () => { const d = new Date(); return Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(1899, 11, 30)) / 864e5); },
    NOW: () => { const d = new Date(); return (d.getTime() - d.getTimezoneOffset() * 6e4 - Date.UTC(1899, 11, 30)) / 864e5; },
    SUMIF: a => { const r = a[0].range, s = (a[2] || a[0]).range, f = crit(a[1]); let t = 0; r.forEach((row, i) => row.forEach((v, j) => { if (f(v) && s[i] && typeof s[i][j] === 'number') t += s[i][j]; })); return t; },
    COUNTIF: a => { const f = crit(a[1]); let n = 0; a[0].range.forEach(row => row.forEach(v => { if (f(v)) n++; })); return n; },
    AVERAGEIF: a => { const r = a[0].range, s = (a[2] || a[0]).range, f = crit(a[1]); let t = 0, n = 0; r.forEach((row, i) => row.forEach((v, j) => { if (f(v) && s[i] && typeof s[i][j] === 'number') { t += s[i][j]; n++; } })); if (!n) throw E('#DIV/0!'); return t / n; },
    VLOOKUP: a => { const key = a[0], tb = a[1].range, col = num(a[2]) - 1, exact = a.length > 3 ? !num(a[3]) : false;
      if (!tb || col < 0 || col >= (tb[0] || []).length) throw E('#REF!');
      let hit = -1; for (let i = 0; i < tb.length; i++) { const v = tb[i][0]; if (v === key || String(v).toLowerCase() === String(key).toLowerCase()) { hit = i; break; } if (!exact && typeof v === 'number' && typeof key === 'number' && v <= key) hit = i; }
      if (hit < 0) throw E('#N/A'); return tb[hit][col]; }
  };
  const LAZY = {
    IF: (a, ev) => { const c = ev(a[0]); return num(c) ? (a.length > 1 ? ev(a[1]) : true) : (a.length > 2 ? ev(a[2]) : false); },
    IFERROR: (a, ev) => { try { const v = ev(a[0]); if (isErr(v)) return ev(a[1]); return v; } catch (e) { if (isErr(e)) return ev(a[1]); throw e; } }
  };
  O.FUNCTIONS = Object.keys(FN).concat(Object.keys(LAZY)).sort();

  O.calc = {
    parse,
    create(book) {
      const cache = new Map(), busy = new Set(), astCache = new Map();
      function sheetIdx(name, cur) { if (!name) return cur; const i = book.sheets.findIndex(s => s.name.toLowerCase() === name.toLowerCase()); if (i < 0) throw E('#REF!'); return i; }
      function raw(si, c, r) { const cell = book.sheets[si].cells[O.refName(c, r)]; return cell ? cell.v : ''; }
      function literal(v) {
        if (v === '' || v == null) return null;
        if (typeof v === 'number') return v;
        const s = String(v);
        if (/^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(s.trim())) return parseFloat(s);
        if (/^[-+]?\d+(\.\d+)?%$/.test(s.trim())) return parseFloat(s) / 100;
        if (/^TRUE$|^FALSE$/i.test(s)) return /^TRUE$/i.test(s);
        if (s[0] === "'") return s.slice(1);
        return s;
      }
      function value(si, c, r) {
        const key = si + ':' + c + ':' + r;
        if (cache.has(key)) return cache.get(key);
        const v = raw(si, c, r);
        let out;
        if (typeof v === 'string' && v[0] === '=' && v.length > 1) {
          if (busy.has(key)) throw E('#CIRC!');
          busy.add(key);
          try {
            let ast = astCache.get(v); if (!ast) { ast = parse(v.slice(1)); astCache.set(v, ast); }
            out = ev(ast, si);
            if (out && out.range) out = out.range[0][0];
            if (out === null || out === undefined) out = 0;
            if (typeof out === 'number' && !isFinite(out)) out = E('#NUM!');
          } catch (e) { if (isErr(e)) out = e; else out = E('#VALUE!'); }
          busy.delete(key);
        } else out = literal(v);
        cache.set(key, out);
        return out;
      }
      function ev(n, si) {
        if ('k' in n) return n.k;
        if (n.ref) {
          const s = sheetIdx(n.ref.sheet, si), a = O.parseRef(n.ref.a);
          if (!n.ref.b) { const v = value(s, a.c, a.r); if (isErr(v) && v.err === '#CIRC!') throw v; return v; }
          const b = O.parseRef(n.ref.b), rows = [];
          for (let r = Math.min(a.r, b.r); r <= Math.max(a.r, b.r); r++) { const row = []; for (let c = Math.min(a.c, b.c); c <= Math.max(a.c, b.c); c++) row.push(value(s, c, r)); rows.push(row); }
          return { range: rows };
        }
        if (n.fn) {
          const e = x => { const v = ev(x, si); return v && v.range ? v.range[0][0] : v; };
          if (LAZY[n.fn]) return LAZY[n.fn](n.args, e);
          if (!FN[n.fn]) throw E('#NAME?');
          const args = n.args.map(x => ev(x, si));
          if (!/^(SUMIF|COUNTIF|AVERAGEIF|VLOOKUP)$/.test(n.fn)) args.forEach(x => { if (isErr(x)) throw x; });
          return FN[n.fn](args);
        }
        const one = x => { const v = ev(x, si); return v && v.range ? v.range[0][0] : v; };
        if (n.o === 'neg') return -num(one(n.a));
        if (n.o === '%') return num(one(n.a)) / 100;
        const a = one(n.a), b = one(n.b);
        if (isErr(a)) throw a; if (isErr(b)) throw b;
        switch (n.o) {
          case '+': return num(a) + num(b); case '-': return num(a) - num(b); case '*': return num(a) * num(b);
          case '/': { const d = num(b); if (!d) throw E('#DIV/0!'); return num(a) / d; }
          case '^': return Math.pow(num(a), num(b)); case '&': return str(a) + str(b);
        }
        const cmpv = (x, y) => (typeof x === 'number' && typeof y === 'number') ? x - y : str(x).toLowerCase() < str(y).toLowerCase() ? -1 : str(x).toLowerCase() > str(y).toLowerCase() ? 1 : 0;
        const d = cmpv(a == null ? (typeof b === 'number' ? 0 : '') : a, b == null ? (typeof a === 'number' ? 0 : '') : b);
        return { '=': d === 0, '<>': d !== 0, '<': d < 0, '>': d > 0, '<=': d <= 0, '>=': d >= 0 }[n.o];
      }
      return { value, clear: () => cache.clear(), literal };
    }
  };

  /* 公式里的引用平移（插入/删除行列、复制粘贴） fn(c, r, absC, absR) → [c, r] 或 null（#REF!） */
  O.shiftFormula = function (f, fn) {
    if (typeof f !== 'string' || f[0] !== '=') return f;
    return '=' + f.slice(1).replace(/("[^"]*")|((?:'[^']+'|[A-Za-z_一-鿿][\w一-鿿]*)!)?(\$?)([A-Za-z]{1,3})(\$?)(\d{1,6})(?![\w(])/g, (m, s, sh, d1, col, d2, row) => {
      if (s) return s;
      const r = fn(O.colIndex(col), +row - 1, !!d1, !!d2, sh ? sh.slice(0, -1).replace(/^'|'$/g, '') : null);
      if (!r) return '#REF!';
      return (sh || '') + d1 + O.colName(r[0]) + d2 + (r[1] + 1);
    });
  };
})();
