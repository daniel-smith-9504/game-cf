/* ===========================================================
   OSSim 共享办公引擎 · 表格：图表（浮在网格上，拖动/缩放）、工作表标签、筛选下拉、查找替换、打印预览
   =========================================================== */
(function () {
  'use strict';
  const O = OSSim.office, U = OSSim.u, esc = U.esc;

  O.sheetMore = function (ed, app, C) {
    const sel = ed.sel, layer = ed.el.querySelector('.ofx-charts'), tabsBar = ed.el.querySelector('.ofx-tabsbar');
    const pal = O.chart.palette(app.opts.skin);
    let selChart = null;
    const rangeOf = s => { const [a, b] = s.split(':'); const p = O.parseRef(a), q = O.parseRef(b || a); return { c0: Math.min(p.c, q.c), r0: Math.min(p.r, q.r), c1: Math.max(p.c, q.c), r1: Math.max(p.r, q.r) }; };

    /* ---------- 图表 ---------- */
    ed.renderCharts = function (onlyData) {
      const list = ed.sh().charts || [];
      if (!onlyData) layer.innerHTML = '';
      list.forEach(ch => {
        let box = layer.querySelector('[data-ch="' + ch.id + '"]');
        if (!box) { box = U.h('<div class="ofx-chart" data-ch="' + ch.id + '"><div class="ofx-chart-svg"></div><i class="ofx-chart-rs"></i></div>'); layer.appendChild(box); }
        Object.assign(box.style, { left: ch.x + 'px', top: ch.y + 'px', width: ch.w + 'px', height: ch.h + 'px', transform: '' });
        box.classList.toggle('ofx-sel', selChart === ch.id);
        let spec; try { spec = Object.assign(O.chart.fromGrid(ed.gridValues(rangeOf(ch.range))), { type: ch.type, title: ch.title }); } catch (e) { spec = { type: ch.type, title: ch.title, cats: [], series: [] }; }
        box.firstChild.innerHTML = O.chart.svg(spec, ch.w, ch.h, { palette: pal, dark: false });
      });
    };
    function addChart(type) {
      let R = ed.region();
      if (R.c0 === R.c1 && R.r0 === R.r1 && !(ed.cell(R.c0, R.r0) || {}).v) { app.dlg.alert('请先选择包含数据的单元格区域，再插入图表。'); return; }
      const td = ed.tdAt(R.c1, R.r0);
      const id = 'c' + Date.now().toString(36);
      ed.commit(() => { ed.sh().charts.push({ id, type, range: O.refName(R.c0, R.r0) + ':' + O.refName(R.c1, R.r1), title: '图表标题', x: (td ? td.offsetLeft + td.offsetWidth : 300) + 24, y: td ? td.offsetTop : 40, w: 420, h: 260 }); });
      selChart = id; ed.renderCharts();
    }
    const chartById = id => (ed.sh().charts || []).find(c => c.id === id);
    async function editChart(id) {
      const ch = chartById(id); if (!ch) return;
      const v = await app.dlg.form('图表', [{ k: 'type', label: '图表类型', type: 'select', value: ch.type, options: O.CHART_TYPES }, { k: 'title', label: '标题', value: ch.title }, { k: 'range', label: '数据区域', value: ch.range }],
        { buttons: ['确定', '删除图表', '取消'], validate: v => /^\$?[A-Z]{1,3}\$?\d+(:\$?[A-Z]{1,3}\$?\d+)?$/i.test(v.range.trim()) ? null : '数据区域无效（例如 A1:C6）' });
      if (v) ed.commit(() => { Object.assign(ch, { type: v.type, title: v.title, range: v.range.trim().toUpperCase().replace(/\$/g, '') }); });
      ed.renderCharts();
    }
    /* 删除按钮：form 的第二个按钮返回 null，所以单独处理 */
    app.listen(ed.el, 'click', e => { const b = e.target.closest('.ofx-dlg-f [data-i="1"]'); if (b && b.textContent === '删除图表' && selChart) { ed.commit(() => { ed.sh().charts = ed.sh().charts.filter(c => c.id !== selChart); }); selChart = null; ed.renderCharts(); } }, true);
    app.listen(layer, 'pointerdown', e => {
      const box = e.target.closest('.ofx-chart'); if (!box) return;
      e.preventDefault(); e.stopPropagation();
      selChart = box.dataset.ch; layer.querySelectorAll('.ofx-chart').forEach(b => b.classList.toggle('ofx-sel', b === box));
      const ch = chartById(selChart), k = box.getBoundingClientRect().width / (box.offsetWidth || 1);
      const rs = e.target.closest('.ofx-chart-rs'), sx = e.clientX, sy = e.clientY;
      let dx = 0, dy = 0;
      const mv = ev => {
        dx = (ev.clientX - sx) / k; dy = (ev.clientY - sy) / k;
        if (rs) { box.style.width = Math.max(160, ch.w + dx) + 'px'; box.style.height = Math.max(120, ch.h + dy) + 'px'; }
        else box.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
      };
      const up = () => {
        window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up);
        if (Math.abs(dx) + Math.abs(dy) < 2) { box.style.transform = ''; return; }
        ed.commit(() => { if (rs) { ch.w = Math.round(Math.max(160, ch.w + dx)); ch.h = Math.round(Math.max(120, ch.h + dy)); } else { ch.x = Math.max(0, Math.round(ch.x + dx)); ch.y = Math.max(0, Math.round(ch.y + dy)); } });
        ed.renderCharts();
      };
      window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
    });
    app.listen(layer, 'dblclick', e => { const box = e.target.closest('.ofx-chart'); if (box) editChart(box.dataset.ch); });
    app.listen(ed.wrap, 'pointerdown', e => { if (!e.target.closest('.ofx-chart') && selChart) { selChart = null; layer.querySelectorAll('.ofx-sel').forEach(b => b.classList.remove('ofx-sel')); } }, true);
    app.listen(ed.ce, 'keydown', e => { if (selChart && (e.key === 'Delete' || e.key === 'Backspace') && !ed.isEditing()) { e.preventDefault(); e.stopImmediatePropagation(); ed.commit(() => { ed.sh().charts = ed.sh().charts.filter(c => c.id !== selChart); }); selChart = null; ed.renderCharts(); } }, true);
    C.chartbar = { label: '柱形图', icon: 'chartbar', big: true, run: () => addChart('bar') };
    C.chartline = { label: '折线图', icon: 'chartline', big: true, run: () => addChart('line') };
    C.chartpie = { label: '饼图', icon: 'chartpie', big: true, run: () => addChart('pie') };
    C.chartmore = { label: '更多图表', icon: 'chartbar', type: 'menu', items: () => O.CHART_TYPES.map(t => ({ label: t[1], run: () => addChart(t[0]) })).concat(['-', { label: '编辑所选图表…', disabled: !selChart, run: () => editChart(selChart) }]) };

    /* ---------- 工作表标签 ---------- */
    ed.renderTabs = function () {
      const b = ed.book();
      tabsBar.innerHTML = '<button class="ofx-tb-nav" data-nav="-1">◀</button><button class="ofx-tb-nav" data-nav="1">▶</button><div class="ofx-stabs">' +
        b.sheets.map((s, i) => '<button class="ofx-stab' + (i === b.active ? ' ofx-cur' : '') + '" data-si="' + i + '">' + esc(s.name) + '</button>').join('') +
        '</div><button class="ofx-stab-add" title="新工作表">' + O.glyph('sheetadd', 15) + '</button>';
    };
    const uniqName = () => { let n = ed.book().sheets.length + 1; const has = x => ed.book().sheets.some(s => s.name === x); const base = app.opts.skin === 'iwork' ? '工作表 ' : 'Sheet'; while (has(base + n)) n++; return base + n; };
    async function renameSheet(i) {
      const s = ed.book().sheets[i];
      const v = await app.dlg.prompt('工作表名称', s.name, '重命名工作表'); if (v == null) return;
      const n = v.trim();
      if (!n || /[\\/?*\[\]:']/.test(n)) { app.dlg.alert('名称不能为空，也不能包含 \\ / ? * [ ] : \''); return; }
      if (ed.book().sheets.some((x, j) => j !== i && x.name.toLowerCase() === n.toLowerCase())) { app.dlg.alert('已有同名工作表。'); return; }
      ed.commit(() => {
        const old = s.name; s.name = n;
        ed.book().sheets.forEach(sh => { for (const k in sh.cells) { const x = sh.cells[k]; if (typeof x.v === 'string' && x.v[0] === '=') x.v = x.v.replace(new RegExp("('?)" + old.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + "\\1!", 'g'), (/^[\w一-鿿]+$/.test(n) ? n : "'" + n + "'") + '!'); } });
      }, { full: true });
    }
    async function deleteSheet(i) {
      const b = ed.book(); if (b.sheets.length < 2) { app.dlg.alert('工作簿至少要有一个工作表。'); return; }
      if ((await app.dlg.ask('要永久删除工作表"' + b.sheets[i].name + '"吗？', ['删除', '取消'])) !== 0) return;
      ed.commit(() => { b.sheets.splice(i, 1); b.active = Math.min(b.active, b.sheets.length - 1); ed.recalcEngine(); }, { full: true });
    }
    C.sheetadd = { label: '新工作表', icon: 'sheetadd', key: 'Shift+F11', run: () => { ed.commit(() => { const b = ed.book(); b.sheets.push({ name: uniqName(), cells: {}, colW: {}, rowH: {}, freeze: { rows: 0, cols: 0 }, filter: null, charts: [] }); }); ed.switchSheet(ed.book().sheets.length - 1); } };
    C.sheetdel = { label: '删除工作表', icon: 'trash', run: () => deleteSheet(ed.book().active) };
    C.sheetren = { label: '重命名工作表', icon: 'textbox', run: () => renameSheet(ed.book().active) };
    app.listen(tabsBar, 'click', e => {
      if (e.target.closest('.ofx-stab-add')) { C.sheetadd.run(); return; }
      const nav = e.target.closest('[data-nav]'); if (nav) { const n = ed.book().sheets.length; ed.switchSheet((ed.book().active + +nav.dataset.nav + n) % n); return; }
      const t = e.target.closest('.ofx-stab'); if (!t) return;
      const i = +t.dataset.si;
      if (i !== ed.book().active) { ed.switchSheet(i); return; }
      const pop = app.dlg.popover(t, O.chrome.menuHtml(app, [{ label: '重命名', run: () => renameSheet(i) }, { label: '删除', run: () => deleteSheet(i) },
        { label: '左移', disabled: i === 0, run: () => moveSheet(i, -1) }, { label: '右移', disabled: i === ed.book().sheets.length - 1, run: () => moveSheet(i, 1) }]));
      pop.addEventListener('click', ev => O.chrome.menuClick(app, ev, pop, [{ label: '', run: () => renameSheet(i) }, { run: () => deleteSheet(i) }, { run: () => moveSheet(i, -1) }, { run: () => moveSheet(i, 1) }]));
    });
    app.listen(tabsBar, 'dblclick', e => { const t = e.target.closest('.ofx-stab'); if (t) renameSheet(+t.dataset.si); });
    function moveSheet(i, d) { ed.commit(() => { const b = ed.book(); const [s] = b.sheets.splice(i, 1); b.sheets.splice(i + d, 0, s); b.active = i + d; }, { full: true }); }

    /* ---------- 筛选下拉 ---------- */
    ed.openFilter = function (c, td) {
      const f = ed.sh().filter; if (!f) return;
      const vals = new Set(); const R = ed.region();
      for (let r = f.r + 1; r <= Math.max(R.r1, f.r + 1) + 200; r++) { const x = ed.cell(c, r); if (!x && r > R.r1) break; vals.add(O.formatValue(ed.value(c, r), (x || {}).s)); }
      const hide = f.hide[c] || [];
      const list = [...vals].sort((a, b) => a.localeCompare(b, 'zh-CN', { numeric: true }));
      const pop = app.dlg.popover(td, '<div class="ofx-filt"><button class="ofx-mi" data-s="a">' + O.glyph('sortasc', 15) + ' 升序</button><button class="ofx-mi" data-s="d">' + O.glyph('sortdesc', 15) + ' 降序</button><div class="ofx-msep"></div>' +
        '<label class="ofx-fl-c"><input type="checkbox" data-all' + (hide.length ? '' : ' checked') + '> (全选)</label><div class="ofx-filt-l">' +
        list.map(v => '<label class="ofx-fl-c"><input type="checkbox" data-v="' + esc(v) + '"' + (hide.indexOf(v) >= 0 ? '' : ' checked') + '> ' + (esc(v) || '(空白)') + '</label>').join('') +
        '</div><div class="ofx-dlg-f"><button class="ofx-btn ofx-primary" data-ok>确定</button><button class="ofx-btn" data-no>取消</button></div></div>');
      pop.addEventListener('change', e => { if (e.target.matches('[data-all]')) pop.querySelectorAll('[data-v]').forEach(x => { x.checked = e.target.checked; }); });
      pop.addEventListener('click', e => {
        const s = e.target.closest('[data-s]'); if (s) { pop.close(); ed.sortBy(c, s.dataset.s === 'd'); return; }
        if (e.target.closest('[data-no]')) pop.close();
        if (e.target.closest('[data-ok]')) { const h = [...pop.querySelectorAll('[data-v]')].filter(x => !x.checked).map(x => x.dataset.v); pop.close(); ed.commit(() => { if (h.length) f.hide[c] = h; else delete f.hide[c]; }, { full: true }); }
      });
    };

    /* ---------- 查找替换 ---------- */
    C.find = { label: '查找和替换', icon: 'find', key: 'Ctrl+F / Ctrl+H', run: async () => {
      const v = await app.dlg.form('查找和替换', [{ k: 'q', label: '查找内容' }, { k: 'r', label: '替换为（留空则只查找）' }, { k: 'all', label: '全部替换', type: 'check' }]);
      if (!v || !v.q) return;
      const sh = ed.sh(), keys = Object.keys(sh.cells).map(k => [k, O.parseRef(k)]).sort((a, b) => a[1].r - b[1].r || a[1].c - b[1].c);
      const match = k => { const x = sh.cells[k]; return String(x.v).toLowerCase().includes(v.q.toLowerCase()) || O.formatValue(ed.value(O.parseRef(k).c, O.parseRef(k).r), x.s).toLowerCase().includes(v.q.toLowerCase()); };
      if (v.all && v.r !== undefined) { let n = 0; ed.commit(() => keys.forEach(([k]) => { const x = sh.cells[k]; const nv = String(x.v).split(v.q).join(v.r); if (nv !== String(x.v)) { x.v = nv; n++; } })); app.dlg.toast('已替换 ' + n + ' 个单元格'); return; }
      const after = keys.filter(([k, p]) => (p.r > sel.r || (p.r === sel.r && p.c > sel.c)) && match(k)).concat(keys.filter(([k]) => match(k)));
      if (!after.length) { app.dlg.alert('找不到"' + v.q + '"。'); return; }
      const p = after[0][1]; ed.select(p.c, p.r);
      if (v.r) ed.commit(() => { const x = sh.cells[after[0][0]]; x.v = String(x.v).split(v.q).join(v.r); });
    } };

    /* ---------- 导出网页 / 打印预览 ---------- */
    ed.toHtml = function () {
      let mr = 0, mc = 0; for (const k in ed.sh().cells) { const p = O.parseRef(k); mr = Math.max(mr, p.r); mc = Math.max(mc, p.c); }
      let s = '<table>';
      for (let r = 0; r <= mr; r++) { s += '<tr>'; for (let c = 0; c <= mc; c++) { const x = ed.cell(c, r), st = (x && x.s) || {}, v = ed.value(c, r);
        s += '<td style="' + (st.b ? 'font-weight:700;' : '') + (st.i ? 'font-style:italic;' : '') + (st.bg ? 'background:' + st.bg + ';' : '') + (st.fg ? 'color:' + st.fg + ';' : '') + 'text-align:' + (st.al || (typeof v === 'number' ? 'right' : 'left')) + '">' + esc(O.formatValue(v, st)) + '</td>'; } s += '</tr>'; }
      return '<!DOCTYPE html><html lang="zh-CN"><head><meta charset="utf-8"><title>' + esc(ed.sh().name) + '</title><style>body{font:11pt "Microsoft YaHei",sans-serif}table{border-collapse:collapse}td{border:1px solid #bbb;padding:2px 6px;min-width:60px}</style></head><body>' + s + '</table></body></html>';
    };
    ed.printPreview = function () {
      const pp = U.h('<div class="ofx-pp"><div class="ofx-pp-bar"><button class="ofx-btn ofx-pp-back">' + O.glyph('backarrow', 14) + ' 返回</button><b>打印预览 - ' + esc(ed.sh().name) + '</b><span class="ofx-st-sp"></span><button class="ofx-btn ofx-primary ofx-pp-print">' + O.glyph('print', 14) + ' 打印…</button></div><div class="ofx-pp-body"><div class="ofx-pp-sheet"></div></div></div>');
      pp.querySelector('.ofx-pp-sheet').innerHTML = O.cleanHtml ? ed.toHtml().replace(/^[\s\S]*<body>|<\/body>[\s\S]*$/g, '') : '';
      app.el.appendChild(pp);
      pp.querySelector('.ofx-pp-back').onclick = () => pp.remove();
      pp.querySelector('.ofx-pp-print').onclick = () => O.printHtml(ed.toHtml());
    };
    ed.stats = () => [['工作表', ed.book().sheets.length], ['当前工作表单元格', Object.keys(ed.sh().cells).length]];
  };
  /* 打印（文档引擎没加载时也能用） */
  O.printHtml = O.printHtml || function (html) {
    const f = document.createElement('iframe'); f.style.cssText = 'position:fixed;width:0;height:0;border:0;left:-9999px';
    f.setAttribute('sandbox', 'allow-modals allow-same-origin'); f.srcdoc = html.replace(/<script[\s\S]*?<\/script>/gi, ''); document.body.appendChild(f);
    f.onload = () => { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) { /* 忽略 */ } setTimeout(() => f.remove(), 1000); };
  };
})();
