/* ===========================================================
   OSSim 共享办公引擎 · 表格引擎（核心）：网格、选区、编辑（支持中文输入法）、重算、撤销
   单元格：sheet.cells.A1 = { v: '原始输入', s: { b,i,u,st, fg,bg, al,va, fmt,dec, bd:{t,r,b,l}, wrap, fs } }
   =========================================================== */
(function () {
  'use strict';
  const O = OSSim.office, U = OSSim.u, esc = U.esc;
  const DEF_W = 72, DEF_H = 22, HEAD_W = 40, HEAD_H = 22;
  const thousands = (x, d) => { const s = Math.abs(x).toFixed(d).split('.'); s[0] = s[0].replace(/\B(?=(\d{3})+(?!\d))/g, ','); return (x < 0 ? '-' : '') + s.join('.'); };
  O.formatValue = function (v, s) {
    s = s || {};
    if (v === null || v === undefined || v === '') return '';
    if (O.isErr(v)) return v.err;
    if (typeof v === 'boolean') return v ? 'TRUE' : 'FALSE';
    if (typeof v !== 'number') return String(v);
    const d = s.dec;
    switch (s.fmt) {
      case 'number': return thousands(v, d == null ? 2 : d);
      case 'percent': return (v * 100).toFixed(d == null ? 0 : d) + '%';
      case 'currency': return (v < 0 ? '-¥' : '¥') + thousands(Math.abs(v), d == null ? 2 : d);
      case 'date': { const t = new Date(Date.UTC(1899, 11, 30) + Math.round(v * 864e5)); return t.getUTCFullYear() + '/' + (t.getUTCMonth() + 1) + '/' + t.getUTCDate(); }
      case 'sci': return v.toExponential(d == null ? 2 : d).toUpperCase();
    }
    if (d != null) return v.toFixed(d);
    if (Number.isInteger(v)) return String(v);
    const a = Math.abs(v);
    if (a >= 1e11 || (a < 1e-9 && a > 0)) return v.toExponential(4).toUpperCase();
    return String(parseFloat(v.toPrecision(10)));
  };

  O.kinds.sheet = {
    blank: () => ({ active: 0, sheets: [{ name: 'Sheet1', cells: {}, colW: {}, rowH: {}, freeze: { rows: 0, cols: 0 }, filter: null, charts: [] }] }),
    create(app) {
      const skin = app.opts.skin;
      const el = U.h('<div class="ofx-sheet"><div class="ofx-fbar"><input class="ofx-namebox" spellcheck="false"><span class="ofx-fx">' + O.glyph('fx', 15) + '</span><input class="ofx-fin" spellcheck="false"></div>' +
        '<div class="ofx-gridwrap" tabindex="-1"><div class="ofx-gridin"><table class="ofx-grid"></table><div class="ofx-selbox"></div><div class="ofx-actbox"></div><textarea class="ofx-ce" spellcheck="false" autocomplete="off"></textarea><div class="ofx-charts"></div></div></div>' +
        '<div class="ofx-tabsbar"></div></div>');
      const wrap = el.querySelector('.ofx-gridwrap'), inner = el.querySelector('.ofx-gridin'), table = el.querySelector('.ofx-grid');
      const selbox = el.querySelector('.ofx-selbox'), actbox = el.querySelector('.ofx-actbox'), ce = el.querySelector('.ofx-ce');
      const nameBox = el.querySelector('.ofx-namebox'), fin = el.querySelector('.ofx-fin');
      const ed = { el, wrap, inner, table, ce, app };
      let book, calc, nR = 100, nC = 26;
      const sel = { c: 0, r: 0, c0: 0, r0: 0, c1: 0, r1: 0 };
      ed.sel = sel;
      ed.sh = () => book.sheets[book.active];
      ed.book = () => book;
      ed.cell = (c, r) => ed.sh().cells[O.refName(c, r)];
      ed.value = (c, r, si) => calc.value(si == null ? book.active : si, c, r);
      ed.colW = c => ed.sh().colW[c] || DEF_W;
      ed.rowH = r => ed.sh().rowH[r] || DEF_H;

      /* ---------- 渲染 ---------- */
      function used() { let mr = 0, mc = 0; for (const k in ed.sh().cells) { const p = O.parseRef(k); if (p) { mr = Math.max(mr, p.r); mc = Math.max(mc, p.c); } } return { mr, mc }; }
      function hiddenRows() {
        const f = ed.sh().filter, hid = new Set(); if (!f) return hid;
        for (let r = f.r + 1; r < nR; r++) for (const ci in f.hide) { const v = O.formatValue(ed.value(+ci, r), (ed.cell(+ci, r) || {}).s); if (f.hide[ci].indexOf(v) >= 0) { hid.add(r); break; } }
        return hid;
      }
      ed.render = function () {
        const u = used(); nR = Math.max(100, u.mr + 30, sel.r1 + 10); nC = Math.max(26, u.mc + 6, sel.c1 + 4);
        const sh = ed.sh(), fz = sh.freeze || {}, hid = hiddenRows(), f = sh.filter;
        let s = '<colgroup><col style="width:' + HEAD_W + 'px">';
        for (let c = 0; c < nC; c++) s += '<col style="width:' + ed.colW(c) + 'px">';
        s += '</colgroup><thead><tr style="height:' + HEAD_H + 'px"><th class="ofx-corner"></th>';
        for (let c = 0; c < nC; c++) s += '<th class="ofx-ch" data-col="' + c + '">' + O.colName(c) + '<i class="ofx-cw" data-cw="' + c + '"></i></th>';
        s += '</tr></thead><tbody>';
        for (let r = 0; r < nR; r++) {
          s += '<tr data-row="' + r + '" style="height:' + ed.rowH(r) + 'px' + (hid.has(r) ? ';display:none' : '') + '"' + (fz.rows && r === 0 ? ' class="ofx-frz"' : '') + '><th class="ofx-rh" data-row="' + r + '">' + (r + 1) + '<i class="ofx-rw" data-rw="' + r + '"></i></th>';
          for (let c = 0; c < nC; c++) s += '<td data-c="' + c + '" data-r="' + r + '"' + (fz.cols && c === 0 ? ' class="ofx-frzc"' : '') + '></td>';
          s += '</tr>';
        }
        table.innerHTML = s + '</tbody>';
        table.style.width = (HEAD_W + Array.from({ length: nC }, (_, c) => ed.colW(c)).reduce((a, b) => a + b, 0)) + 'px';
        el.classList.toggle('ofx-fz-r', !!fz.rows); el.classList.toggle('ofx-fz-c', !!fz.cols);
        ed.refreshCells(true);
        if (f) for (let c = f.c0; c <= f.c1; c++) { const td = tdAt(c, f.r); if (td) td.classList.add('ofx-fhead'), td.setAttribute('data-fc', c), td.classList.toggle('ofx-factive', !!(f.hide[c] && f.hide[c].length)); }
        ed.drawSel();
        ed.renderCharts && ed.renderCharts();
        ed.renderTabs && ed.renderTabs();
      };
      function tdAt(c, r) { const tr = table.tBodies[0] && table.tBodies[0].rows[r]; return tr ? tr.cells[c + 1] : null; }
      ed.tdAt = tdAt;
      function paint(td, c, r) {
        const cell = ed.cell(c, r), s = (cell && cell.s) || {};
        const v = cell ? ed.value(c, r) : null;
        td.textContent = O.formatValue(v, s);
        const st = td.style;
        st.fontWeight = s.b ? '700' : ''; st.fontStyle = s.i ? 'italic' : '';
        st.textDecoration = [s.u ? 'underline' : '', s.st ? 'line-through' : ''].join(' ').trim();
        st.color = s.fg || (O.isErr(v) ? '#c00' : ''); st.background = s.bg || '';
        st.textAlign = s.al || (typeof v === 'number' ? 'right' : (typeof v === 'boolean' || O.isErr(v)) ? 'center' : '');
        st.verticalAlign = s.va || ''; st.fontSize = s.fs ? s.fs + 'pt' : ''; st.fontFamily = s.font ? O.fontStack(s.font) : '';
        st.whiteSpace = s.wrap ? 'pre-wrap' : '';
        const bd = s.bd || {};
        st.borderTop = bd.t ? '1px solid #000' : ''; st.borderRight = bd.r ? '1px solid #000' : ''; st.borderBottom = bd.b ? '1px solid #000' : ''; st.borderLeft = bd.l ? '1px solid #000' : '';
        td.classList.toggle('ofx-has', !!(cell && cell.v !== ''));
      }
      ed.refreshCells = function (all) {
        calc.clear();
        if (all) { for (let r = 0; r < nR; r++) for (let c = 0; c < nC; c++) { const td = tdAt(c, r); if (ed.cell(c, r) || td.classList.contains('ofx-has') || td.getAttribute('style')) paint(td, c, r); } }
        else table.querySelectorAll('td.ofx-has, td[style]').forEach(td => paint(td, +td.dataset.c, +td.dataset.r));
        for (const k in ed.sh().cells) { const p = O.parseRef(k); const td = p && tdAt(p.c, p.r); if (td) paint(td, p.c, p.r); }
        ed.renderCharts && ed.renderCharts(true);
      };
      /* ---------- 选区 ---------- */
      function rectOf(c0, r0, c1, r1) {
        const a = tdAt(c0, r0), b = tdAt(c1, r1); if (!a || !b) return null;
        return { x: a.offsetLeft, y: a.offsetTop, w: b.offsetLeft + b.offsetWidth - a.offsetLeft, h: b.offsetTop + b.offsetHeight - a.offsetTop };
      }
      ed.rectOf = rectOf;
      ed.drawSel = function () {
        const R = rectOf(sel.c0, sel.r0, sel.c1, sel.r1), A = rectOf(sel.c, sel.r, sel.c, sel.r);
        if (R) Object.assign(selbox.style, { left: R.x + 'px', top: R.y + 'px', width: R.w + 'px', height: R.h + 'px', display: (sel.c0 !== sel.c1 || sel.r0 !== sel.r1) ? 'block' : 'none' });
        if (A) { Object.assign(actbox.style, { left: A.x - 1 + 'px', top: A.y - 1 + 'px', width: A.w + 1 + 'px', height: A.h + 1 + 'px' }); if (!editing) Object.assign(ce.style, { left: A.x + 'px', top: A.y + 'px', width: Math.max(A.w, 20) + 'px', height: A.h + 'px' }); }
        table.querySelectorAll('.ofx-hsel').forEach(x => x.classList.remove('ofx-hsel'));
        const hr = table.tHead.rows[0]; for (let c = sel.c0; c <= sel.c1; c++) hr.cells[c + 1] && hr.cells[c + 1].classList.add('ofx-hsel');
        for (let r = sel.r0; r <= sel.r1 && r < nR; r++) table.tBodies[0].rows[r].cells[0].classList.add('ofx-hsel');
        const multi = sel.c0 !== sel.c1 || sel.r0 !== sel.r1;
        nameBox.value = multi && document.activeElement !== nameBox ? O.refName(sel.c0, sel.r0) + ':' + O.refName(sel.c1, sel.r1) : O.refName(sel.c, sel.r);
        if (!editing && document.activeElement !== fin) { const cell = ed.cell(sel.c, sel.r); fin.value = cell ? cell.v : ''; }
        status();
      };
      ed.select = function (c, r, extend, c2, r2) {
        c = Math.max(0, c); r = Math.max(0, r);
        if (!extend) { sel.c = c; sel.r = r; }
        const ac = extend ? sel.c : c, ar = extend ? sel.r : r, bc = c2 != null ? c2 : c, br = r2 != null ? r2 : r;
        sel.c0 = Math.min(ac, bc); sel.c1 = Math.max(ac, bc); sel.r0 = Math.min(ar, br); sel.r1 = Math.max(ar, br);
        if (sel.r1 >= nR - 5 || sel.c1 >= nC - 2) ed.render(); else ed.drawSel();
        const td = tdAt(extend ? bc : c, extend ? br : r); if (td) scrollInto(td);
        app.emit('change');
      };
      function scrollInto(td) {
        const fzT = HEAD_H + ((ed.sh().freeze || {}).rows ? ed.rowH(0) : 0), fzL = HEAD_W + ((ed.sh().freeze || {}).cols ? ed.colW(0) : 0);
        const x = td.offsetLeft, y = td.offsetTop, w = td.offsetWidth, h = td.offsetHeight;
        if (y - fzT < wrap.scrollTop) wrap.scrollTop = Math.max(0, y - fzT); else if (y + h > wrap.scrollTop + wrap.clientHeight) wrap.scrollTop = y + h - wrap.clientHeight;
        if (x - fzL < wrap.scrollLeft) wrap.scrollLeft = Math.max(0, x - fzL); else if (x + w > wrap.scrollLeft + wrap.clientWidth) wrap.scrollLeft = x + w - wrap.clientWidth;
      }
      ed.forSel = fn => { for (let r = sel.r0; r <= sel.r1; r++) for (let c = sel.c0; c <= sel.c1; c++) fn(c, r); };
      ed.selValues = () => { const out = []; ed.forSel((c, r) => { const v = ed.value(c, r); if (typeof v === 'number') out.push(v); }); return out; };
      function status() {
        if (!app.setStatus) return;
        const n = ed.selValues(); let cnt = 0; ed.forSel((c, r) => { if (ed.cell(c, r) && ed.cell(c, r).v !== '') cnt++; });
        app.setStatus(editing ? '编辑' : '就绪', (n.length > 1 || cnt > 1) ? '平均值: ' + O.formatValue(n.length ? n.reduce((a, b) => a + b, 0) / n.length : 0, { dec: n.length ? undefined : 0 }) + '<span class="ofx-st-gap"></span>计数: ' + cnt + '<span class="ofx-st-gap"></span>求和: ' + O.formatValue(n.reduce((a, b) => a + b, 0)) : '');
      }

      /* ---------- 数据修改 + 撤销 ---------- */
      let hist = [], hi = -1;
      const snap = () => JSON.stringify(book);
      function record() { const s = snap(); if (hi >= 0 && hist[hi] === s) return; hist = hist.slice(0, hi + 1); hist.push(s); if (hist.length > 100) hist.shift(); hi = hist.length - 1; }
      ed.commit = function (fn, opts) {
        fn();
        for (const k in ed.sh().cells) { const x = ed.sh().cells[k]; if ((x.v === '' || x.v == null) && (!x.s || !Object.keys(x.s).length)) delete ed.sh().cells[k]; }
        record(); app.setDirty(true);
        if (opts && opts.full) ed.render(); else { ed.refreshCells(); ed.drawSel(); }
        app.emit('change');
      };
      ed.undo = () => { if (hi > 0) { hi--; book = JSON.parse(hist[hi]); calc = O.calc.create(book); ed.render(); app.setDirty(true); } };
      ed.redo = () => { if (hi < hist.length - 1) { hi++; book = JSON.parse(hist[hi]); calc = O.calc.create(book); ed.render(); app.setDirty(true); } };
      ed.canUndo = () => hi > 0; ed.canRedo = () => hi < hist.length - 1;
      ed.ensure = (c, r) => { const k = O.refName(c, r); return ed.sh().cells[k] || (ed.sh().cells[k] = { v: '' }); };
      ed.setRaw = (c, r, v) => { const x = ed.ensure(c, r); x.v = v; };
      ed.setStyle = (prop, val) => ed.commit(() => ed.forSel((c, r) => { const x = ed.ensure(c, r); x.s = x.s || {}; if (val === null || val === undefined || val === false || val === '') delete x.s[prop]; else x.s[prop] = val; }));
      ed.styleAt = () => ((ed.cell(sel.c, sel.r) || {}).s || {});

      /* ---------- 编辑 ---------- */
      let editing = false, editMode = 'enter', refAnchor = null;
      ed.isEditing = () => editing;
      ed.startEdit = function (text, mode) {
        editing = true; editMode = mode || 'enter';
        const A = rectOf(sel.c, sel.r, sel.c, sel.r);
        if (text != null) ce.value = text;
        el.classList.add('ofx-editing');
        Object.assign(ce.style, { left: A.x + 'px', top: A.y + 'px', minWidth: A.w + 'px', height: A.h + 'px', width: Math.max(A.w, Math.min(400, ce.value.length * 9 + 20)) + 'px' });
        const s = ed.styleAt(); ce.style.fontWeight = s.b ? '700' : ''; ce.style.fontStyle = s.i ? 'italic' : ''; ce.style.textAlign = s.al || '';
        fin.value = ce.value; ce.focus(); ce.setSelectionRange(ce.value.length, ce.value.length);
        status();
      };
      ed.commitEdit = function (dc, dr) {
        if (!editing) return;
        let v = ce.value; editing = false; refAnchor = null; el.classList.remove('ofx-editing');
        if (v[0] === '=' ) { const open = (v.match(/\(/g) || []).length - (v.match(/\)/g) || []).length; if (open > 0) v += ')'.repeat(open); v = '=' + v.slice(1).replace(/("[^"]*")|([a-z]+)(?=\()|(\$?[a-z]{1,3}\$?\d+)/g, (m, s, f, r) => s || m.toUpperCase()); }
        const old = (ed.cell(sel.c, sel.r) || {}).v || '';
        ce.value = '';
        if (v !== old) ed.commit(() => ed.setRaw(sel.c, sel.r, v)); else ed.drawSel();
        if (dc || dr) ed.select(sel.c + (dc || 0), sel.r + (dr || 0));
        ce.focus();
      };
      ed.cancelEdit = () => { editing = false; refAnchor = null; ce.value = ''; el.classList.remove('ofx-editing'); ed.drawSel(); ce.focus(); };
      ed.refMode = () => editing && /^=/.test(ce.value) && (refAnchor || /[=+\-*/(,:<>&^]$/.test(ce.value.slice(0, ce.selectionStart)));
      ed.insertRef = function (c0, r0, c1, r1) {
        const ref = O.refName(c0, r0) + (c1 !== c0 || r1 !== r0 ? ':' + O.refName(c1, r1) : '');
        if (!refAnchor) refAnchor = { pos: ce.selectionStart, len: 0 };
        ce.value = ce.value.slice(0, refAnchor.pos) + ref + ce.value.slice(refAnchor.pos + refAnchor.len);
        refAnchor.len = ref.length; fin.value = ce.value;
        ce.focus(); ce.setSelectionRange(refAnchor.pos + ref.length, refAnchor.pos + ref.length);
      };
      ed.clearRefAnchor = () => { refAnchor = null; };
      app.listen(ce, 'input', () => {
        if (!editing) { const t = ce.value; ed.startEdit(t, 'enter'); }
        refAnchor = null; fin.value = ce.value;
        ce.style.width = Math.max(parseFloat(ce.style.minWidth) || 0, Math.min(500, ce.value.length * 9 + 20)) + 'px';
      });
      app.listen(fin, 'focus', () => { if (!editing) { editing = true; editMode = 'edit'; el.classList.add('ofx-editing'); ce.value = fin.value; status(); } });
      app.listen(fin, 'input', () => { ce.value = fin.value; });
      app.listen(fin, 'keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ce.value = fin.value; ed.commitEdit(0, 1); } else if (e.key === 'Escape') { e.preventDefault(); ed.cancelEdit(); } else if (e.key === 'Tab') { e.preventDefault(); ce.value = fin.value; ed.commitEdit(1, 0); } });
      app.listen(nameBox, 'keydown', e => {
        if (e.key !== 'Enter') return; e.preventDefault();
        const [a, b] = nameBox.value.trim().toUpperCase().split(':'); const p = O.parseRef(a), q = b ? O.parseRef(b) : p;
        if (p && q) { ed.select(p.c, p.r); if (b) ed.select(q.c, q.r, true); ce.focus(); } else app.dlg.alert('引用无效：' + nameBox.value);
      });
      ed.editMode = () => editMode;

      /* ---------- 数据 ---------- */
      ed.getData = () => JSON.parse(JSON.stringify(book));
      ed.setData = function (d) {
        book = JSON.parse(JSON.stringify(d && d.sheets && d.sheets.length ? d : O.kinds.sheet.blank()));
        book.sheets.forEach(s => { s.cells = s.cells || {}; s.colW = s.colW || {}; s.rowH = s.rowH || {}; s.freeze = s.freeze || { rows: 0, cols: 0 }; s.charts = s.charts || []; });
        book.active = Math.min(book.active || 0, book.sheets.length - 1);
        calc = O.calc.create(book); hist = []; hi = -1; record();
        Object.assign(sel, { c: 0, r: 0, c0: 0, r0: 0, c1: 0, r1: 0 });
        ed.render(); wrap.scrollTop = 0; wrap.scrollLeft = 0;
      };
      ed.switchSheet = i => { if (editing) ed.commitEdit(); book.active = i; calc = O.calc.create(book); Object.assign(sel, { c: 0, r: 0, c0: 0, r0: 0, c1: 0, r1: 0 }); ed.render(); app.emit('change'); };
      ed.recalcEngine = () => { calc = O.calc.create(book); };
      ed.focus = () => { if (!editing) ce.focus({ preventScroll: true }); };
      ed.setData(app.data);
      O.sheetInput(ed, app);          // sheet2.js：鼠标/键盘/剪贴板
      O.sheetExtras(ed, app);         // sheet3.js：命令、图表、工作表标签、筛选、ui
      ed.render();
      return ed;
    }
  };
})();
