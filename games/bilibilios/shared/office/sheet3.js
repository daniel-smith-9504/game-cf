/* ===========================================================
   OSSim 共享办公引擎 · 表格命令：格式、插入删除行列（公式引用跟着移）、排序、自动求和、函数、导出 CSV、布局
   图表 / 工作表标签 / 筛选下拉 / 查找在 sheet4.js
   =========================================================== */
(function () {
  'use strict';
  const O = OSSim.office, U = OSSim.u;
  const FMTS = [['general', '常规'], ['number', '数值'], ['currency', '货币'], ['percent', '百分比'], ['date', '日期'], ['sci', '科学记数'], ['text', '文本']];

  O.sheetExtras = function (ed, app) {
    const sel = ed.sel, S = () => ed.styleAt();
    const tog = (k, label, icon, key) => ({ label, icon, key, state: () => ({ on: !!S()[k] }), run: () => ed.setStyle(k, !S()[k]) });
    const alg = (k, v, label, icon) => ({ label, icon, state: () => ({ on: S()[k] === v }), run: () => ed.setStyle(k, S()[k] === v ? null : v) });

    /* 当前区域（被空行空列围住的连续数据） */
    ed.region = function () {
      if (sel.c0 !== sel.c1 || sel.r0 !== sel.r1) return { c0: sel.c0, r0: sel.r0, c1: sel.c1, r1: sel.r1 };
      const has = (c, r) => { const x = ed.cell(c, r); return x && x.v !== ''; };
      let R = { c0: sel.c, r0: sel.r, c1: sel.c, r1: sel.r }, grew = true;
      while (grew) {
        grew = false;
        const chk = (c, r) => c >= 0 && r >= 0 && has(c, r);
        for (let r = R.r0 - 1; r <= R.r1 + 1; r++) { if (chk(R.c0 - 1, r)) { R.c0--; grew = true; break; } if (chk(R.c1 + 1, r)) { R.c1++; grew = true; break; } }
        for (let c = R.c0 - 1; c <= R.c1 + 1; c++) { if (chk(c, R.r0 - 1)) { R.r0--; grew = true; break; } if (chk(c, R.r1 + 1)) { R.r1++; grew = true; break; } }
      }
      return R;
    };
    ed.gridValues = R => { const rows = []; for (let r = R.r0; r <= R.r1; r++) { const row = []; for (let c = R.c0; c <= R.c1; c++) { const v = ed.value(c, r); row.push(O.isErr(v) ? null : v); } rows.push(row); } return rows; };

    /* ---------- 插入/删除行列：搬单元格 + 改公式 ---------- */
    function shift(axis, at, n) {   // axis 'r'|'c'；n>0 插入，n<0 删除 |n| 个（从 at 起）
      const book = ed.book(), act = book.active, actName = ed.sh().name;
      const mv = (c, r) => { const p = axis === 'r' ? r : c; if (n < 0 && p >= at && p < at - n) return null; const q = p >= at ? p + n : p; return axis === 'r' ? [c, q] : [q, r]; };
      book.sheets.forEach((sh, si) => {
        const out = {};
        for (const k in sh.cells) {
          const x = sh.cells[k], p = O.parseRef(k);
          x.v = O.shiftFormula(x.v, (c, r, ac, ar, nm) => ((nm == null && si === act) || (nm && nm.toLowerCase() === actName.toLowerCase())) ? mv(c, r) : [c, r]);
          if (si !== act) { out[k] = x; continue; }
          const q = mv(p.c, p.r); if (q) out[O.refName(q[0], q[1])] = x;
        }
        sh.cells = out;
      });
      const dim = axis === 'r' ? 'rowH' : 'colW', old = ed.sh()[dim], nd = {};
      for (const k in old) { const p = +k; if (n < 0 && p >= at && p < at - n) continue; nd[p >= at ? p + n : p] = old[k]; }
      ed.sh()[dim] = nd;
      ed.sh().filter = null;
    }
    const rowsN = () => sel.r1 - sel.r0 + 1, colsN = () => sel.c1 - sel.c0 + 1;
    const insRows = () => ed.commit(() => shift('r', sel.r0, rowsN()), { full: true });
    const insCols = () => ed.commit(() => shift('c', sel.c0, colsN()), { full: true });
    const delRows = () => ed.commit(() => shift('r', sel.r0, -rowsN()), { full: true });
    const delCols = () => ed.commit(() => shift('c', sel.c0, -colsN()), { full: true });

    /* ---------- 排序 ---------- */
    ed.sortBy = function (col, desc, R) {
      R = R || (ed.sh().filter ? { c0: ed.sh().filter.c0, c1: ed.sh().filter.c1, r0: ed.sh().filter.r + 1, r1: ed.region().r1 } : ed.region());
      if (!ed.sh().filter && R.r1 > R.r0) {
        const first = ed.gridValues({ c0: R.c0, c1: R.c1, r0: R.r0, r1: R.r0 })[0], second = ed.gridValues({ c0: R.c0, c1: R.c1, r0: R.r0 + 1, r1: R.r0 + 1 })[0];
        if (first.every(v => typeof v === 'string' || v === null) && second.some(v => typeof v === 'number')) R = Object.assign({}, R, { r0: R.r0 + 1 });
      }
      col = col == null ? sel.c : col;
      ed.commit(() => {
        const rows = [];
        for (let r = R.r0; r <= R.r1; r++) { const cells = []; for (let c = R.c0; c <= R.c1; c++) cells.push(ed.cell(c, r) || null); rows.push({ r, cells, key: ed.value(col, r) }); }
        rows.sort((a, b) => {
          const x = a.key, y = b.key, ex = x === null || x === '', ey = y === null || y === '';
          if (ex || ey) return ex - ey;
          let d = (typeof x === 'number' && typeof y === 'number') ? x - y : (typeof x === 'number' ? -1 : typeof y === 'number' ? 1 : String(x).localeCompare(String(y), 'zh-CN', { numeric: true }));
          return desc ? -d : d;
        });
        const sh = ed.sh();
        rows.forEach((row, i) => row.cells.forEach((x, j) => {
          const k = O.refName(R.c0 + j, R.r0 + i);
          if (!x) { delete sh.cells[k]; return; }
          const dr = R.r0 + i - row.r;
          sh.cells[k] = { v: O.shiftFormula(x.v, (c, r, ac, ar) => [c, ar ? r : r + dr]), s: x.s };
        }));
      });
    };
    /* ---------- 自动求和 ---------- */
    function autoSum(fn) {
      fn = fn || 'SUM';
      const num = (c, r) => typeof ed.value(c, r) === 'number';
      if (sel.r0 !== sel.r1 || sel.c0 !== sel.c1) {
        ed.commit(() => { for (let c = sel.c0; c <= sel.c1; c++) ed.setRaw(c, sel.r1 + 1, '=' + fn + '(' + O.refName(c, sel.r0) + ':' + O.refName(c, sel.r1) + ')'); });
        ed.select(sel.c0, sel.r1 + 1); return;
      }
      let r = sel.r - 1; while (r >= 0 && num(sel.c, r)) r--;
      if (r < sel.r - 1) { ed.commit(() => ed.setRaw(sel.c, sel.r, '=' + fn + '(' + O.refName(sel.c, r + 1) + ':' + O.refName(sel.c, sel.r - 1) + ')')); return; }
      let c = sel.c - 1; while (c >= 0 && num(c, sel.r)) c--;
      if (c < sel.c - 1) { ed.commit(() => ed.setRaw(sel.c, sel.r, '=' + fn + '(' + O.refName(c + 1, sel.r) + ':' + O.refName(sel.c - 1, sel.r) + ')')); return; }
      ed.startEdit('=' + fn + '(', 'enter');
    }
    async function insertFn() {
      const v = await app.dlg.form('插入函数', [{ k: 'f', label: '选择函数', type: 'select', value: 'SUM', options: O.FUNCTIONS.map(f => [f, f]) },
        { k: 'a', label: '参数（例如 A1:A10）', value: (sel.r0 !== sel.r1 || sel.c0 !== sel.c1) ? O.refName(sel.c0, sel.r0) + ':' + O.refName(sel.c1, sel.r1) : '' }]);
      if (v) ed.commit(() => ed.setRaw(sel.c, sel.r, '=' + v.f + '(' + v.a + ')'));
    }
    function fill(dir) {   // 向下/向右填充
      ed.commit(() => ed.forSel((c, r) => {
        const sc = dir === 'r' ? sel.c0 : c, sr = dir === 'd' ? sel.r0 : r;
        if (sc === c && sr === r) return;
        const x = ed.cell(sc, sr); if (!x) { delete ed.sh().cells[O.refName(c, r)]; return; }
        ed.sh().cells[O.refName(c, r)] = { v: O.shiftFormula(x.v, (cc, rr, ac, ar) => [ac ? cc : cc + c - sc, ar ? rr : rr + r - sr]), s: x.s ? JSON.parse(JSON.stringify(x.s)) : undefined };
      }));
    }
    function borders(kind) {
      ed.commit(() => ed.forSel((c, r) => {
        const x = ed.ensure(c, r); x.s = x.s || {};
        const b = kind === 'none' ? null : kind === 'all' ? { t: 1, r: 1, b: 1, l: 1 } : Object.assign({}, x.s.bd || {});
        if (kind === 'outside') { if (r === sel.r0) b.t = 1; if (r === sel.r1) b.b = 1; if (c === sel.c0) b.l = 1; if (c === sel.c1) b.r = 1; }
        if (kind === 'bottom' && r === sel.r1) b.b = 1;
        if (kind === 'thick') { if (r === sel.r1) b.b = 1; if (r === sel.r0) b.t = 1; }
        if (b && Object.keys(b).length) x.s.bd = b; else delete x.s.bd;
      }));
    }
    const toCSV = () => { const R = { c0: 0, r0: 0, c1: 0, r1: 0 }; for (const k in ed.sh().cells) { const p = O.parseRef(k); R.c1 = Math.max(R.c1, p.c); R.r1 = Math.max(R.r1, p.r); }
      const rows = []; for (let r = 0; r <= R.r1; r++) { const row = []; for (let c = 0; c <= R.c1; c++) { const t = O.formatValue(ed.value(c, r), Object.assign({}, (ed.cell(c, r) || {}).s, { fmt: ((ed.cell(c, r) || {}).s || {}).fmt === 'date' ? 'date' : undefined })); row.push(/[",\n]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t); } rows.push(row.join(',')); }
      return '﻿' + rows.join('\r\n'); };
    let zoom = 1;
    const setZoom = z => { zoom = Math.max(0.5, Math.min(2, z)); ed.inner.style.zoom = zoom; };
    const curFmt = () => S().fmt || 'general';
    const decs = () => { const s = S(); if (s.dec != null) return s.dec; const v = ed.value(sel.c, sel.r); if (typeof v !== 'number') return 0; const m = /\.(\d+)/.exec(String(v)); return ['number', 'currency'].includes(s.fmt) ? 2 : m ? Math.min(m[1].length, 9) : 0; };

    const C = {
      undo: { label: '撤销', icon: 'undo', key: 'Ctrl+Z', run: ed.undo, state: () => ({ disabled: ed.isEditing() || !ed.canUndo() }) },
      redo: { label: '恢复', icon: 'redo', key: 'Ctrl+Y', run: ed.redo, state: () => ({ disabled: ed.isEditing() || !ed.canRedo() }) },
      cut: { label: '剪切', icon: 'cut', run: () => { ed.copy(true); app.dlg.toast('已剪切，选择目标后粘贴'); } },
      copy: { label: '复制', icon: 'copy', run: () => { const g = ed.copy(false); try { navigator.clipboard && navigator.clipboard.writeText(g.text); } catch (e) { /* 忽略 */ } } },
      paste: { label: '粘贴', icon: 'paste', big: true, run: () => { if (O._sheetClip) ed.paste(null); else app.dlg.toast('剪贴板为空（也可以直接按 Ctrl+V）'); } },
      font: { label: '字体', type: 'select', width: 108, options: O.FONTS || ['宋体', '微软雅黑'], run: v => ed.setStyle('font', v), state: () => ({ value: S().font || (app.opts.skin === 'office2003' ? '宋体' : app.opts.skin === 'libre' ? 'Liberation Sans' : '等线') }) },
      size: { label: '字号', type: 'select', width: 50, options: ['8', '9', '10', '11', '12', '14', '16', '18', '20', '24', '28', '36'], run: v => ed.setStyle('fs', +v === 11 ? null : +v), state: () => ({ value: String(S().fs || 11) }) },
      bold: tog('b', '加粗', 'bold', 'Ctrl+B'), italic: tog('i', '倾斜', 'italic', 'Ctrl+I'), underline: tog('u', '下划线', 'underline', 'Ctrl+U'), strike: tog('st', '删除线', 'strike', 'Ctrl+5'),
      fontcolor: { label: '字体颜色', icon: 'fontcolor', type: 'color', def: '#c00000', run: v => ed.setStyle('fg', v || null) },
      fill: { label: '填充颜色', icon: 'fill', type: 'color', def: '#ffff00', none: '无填充', run: v => ed.setStyle('bg', v || null) },
      border: { label: '边框', icon: 'border', type: 'menu', items: () => [['bottom', '下框线'], ['all', '所有框线'], ['outside', '外侧框线'], ['thick', '上下框线'], ['none', '无框线']].map(b => ({ label: b[1], run: () => borders(b[0]) })) },
      alignL: alg('al', 'left', '左对齐', 'alignL'), alignC: alg('al', 'center', '居中', 'alignC'), alignR: alg('al', 'right', '右对齐', 'alignR'),
      vtop: alg('va', 'top', '顶端对齐', 'vtop'), vmid: alg('va', 'middle', '垂直居中', 'vmid'), vbot: alg('va', 'bottom', '底端对齐', 'vbot'),
      wrap: tog('wrap', '自动换行', 'wrap'),
      fmt: { label: '数字格式', type: 'select', width: 84, options: FMTS, run: v => ed.setStyle('fmt', v === 'general' ? null : v), state: () => ({ value: curFmt() }) },
      currency: { label: '货币格式', icon: 'currency', run: () => ed.setStyle('fmt', curFmt() === 'currency' ? null : 'currency'), state: () => ({ on: curFmt() === 'currency' }) },
      percent: { label: '百分比样式', icon: 'percent', key: 'Ctrl+Shift+%', run: () => ed.setStyle('fmt', curFmt() === 'percent' ? null : 'percent'), state: () => ({ on: curFmt() === 'percent' }) },
      decplus: { label: '增加小数位数', icon: 'decplus', run: () => ed.setStyle('dec', Math.min(10, decs() + 1)) },
      decminus: { label: '减少小数位数', icon: 'decminus', run: () => ed.setStyle('dec', Math.max(0, decs() - 1)) },
      rowins: { label: '插入工作表行', icon: 'rowins', run: insRows }, colins: { label: '插入工作表列', icon: 'colins', run: insCols },
      rowdel: { label: '删除工作表行', icon: 'rowdel', run: delRows }, coldel: { label: '删除工作表列', icon: 'coldel', run: delCols },
      insmenu: { label: '插入', icon: 'rowins', big: true, type: 'menu', items: () => ['rowins', 'colins', 'sheetadd'] },
      delmenu: { label: '删除', icon: 'rowdel', big: true, type: 'menu', items: () => ['rowdel', 'coldel', 'sheetdel'] },
      sum: { label: '自动求和', icon: 'sum', big: true, key: 'Alt+=', run: () => autoSum('SUM') },
      summenu: { label: '其他函数', icon: 'fx', type: 'menu', items: () => [['SUM', '求和'], ['AVERAGE', '平均值'], ['COUNT', '计数'], ['MAX', '最大值'], ['MIN', '最小值']].map(f => ({ label: f[1] + '（' + f[0] + '）', run: () => autoSum(f[0]) })).concat(['-', 'fx']) },
      fx: { label: '插入函数…', icon: 'fx', big: true, key: 'Shift+F3', run: insertFn },
      filldown: { label: '向下填充', icon: 'vbot', key: 'Ctrl+D', run: () => fill('d') }, fillright: { label: '向右填充', icon: 'alignR', key: 'Ctrl+R', run: () => fill('r') },
      clear: { label: '清除', icon: 'clear', type: 'menu', items: () => [
        { label: '全部清除', run: () => ed.commit(() => ed.forSel((c, r) => { delete ed.sh().cells[O.refName(c, r)]; })) },
        { label: '清除格式', run: () => ed.commit(() => ed.forSel((c, r) => { const x = ed.cell(c, r); if (x) delete x.s; })) },
        { label: '清除内容', run: () => ed.commit(() => ed.forSel((c, r) => { const x = ed.cell(c, r); if (x) x.v = ''; })) }] },
      sortasc: { label: '升序', icon: 'sortasc', run: () => ed.sortBy(sel.c, false) },
      sortdesc: { label: '降序', icon: 'sortdesc', run: () => ed.sortBy(sel.c, true) },
      filter: { label: '筛选', icon: 'filter', big: true, key: 'Ctrl+Shift+L', state: () => ({ on: !!ed.sh().filter }), run: () => ed.commit(() => {
        if (ed.sh().filter) { ed.sh().filter = null; return; }
        const R = ed.region(); ed.sh().filter = { r: R.r0, c0: R.c0, c1: R.c1, hide: {} };
      }, { full: true }) },
      freeze: { label: '冻结窗格', icon: 'freeze', big: true, type: 'menu', items: () => { const f = ed.sh().freeze; return [
        { label: '冻结首行', on: !!f.rows, run: () => ed.commit(() => { f.rows = f.rows ? 0 : 1; }, { full: true }) },
        { label: '冻结首列', on: !!f.cols, run: () => ed.commit(() => { f.cols = f.cols ? 0 : 1; }, { full: true }) },
        { label: '取消冻结窗格', disabled: !f.rows && !f.cols, run: () => ed.commit(() => { f.rows = 0; f.cols = 0; }, { full: true }) }]; } },
      gridlines: { label: '网格线', icon: 'grid', state: () => ({ on: !ed.el.classList.contains('ofx-nogrid') }), run: () => ed.el.classList.toggle('ofx-nogrid') },
      zoom: { label: '缩放', type: 'select', width: 66, options: [['0.5', '50%'], ['0.75', '75%'], ['1', '100%'], ['1.25', '125%'], ['1.5', '150%'], ['2', '200%']], run: v => setZoom(+v), state: () => ({ value: String(zoom) }) },
      zoomin: { label: '放大', icon: 'zoomin', run: () => setZoom(zoom + 0.1) }, zoomout: { label: '缩小', icon: 'zoomout', run: () => setZoom(zoom - 0.1) },
      exportCsv: { label: '导出为 CSV (.csv)…', icon: 'export', run: () => app.exportAs('csv', 'text/csv', toCSV) },
      exportHtml: { label: '导出为网页 (.html)…', icon: 'html', run: () => app.exportAs('html', 'text/html', () => ed.toHtml()) }
    };
    ed.commands = C;
    O.sheetMore(ed, app, C);          // sheet4.js：图表、工作表标签、筛选下拉、查找、打印预览
    const g = (name, items, extra) => Object.assign({ name, items }, extra);
    ed.ui = {
      file: ['exportCsv', 'exportHtml'],
      tabs: [
        { name: '开始', groups: [g('剪贴板', ['paste', ['cut', 'copy']]), g('字体', [['font', 'size'], ['bold', 'italic', 'underline', 'strike', '|', 'border', 'fill', 'fontcolor']], { icons: true }),
          g('对齐方式', [['vtop', 'vmid', 'vbot', '|', 'wrap'], ['alignL', 'alignC', 'alignR']], { icons: true }), g('数字', [['fmt'], ['currency', 'percent', 'decplus', 'decminus']], { icons: true }),
          g('单元格', ['insmenu', 'delmenu']), g('编辑', ['sum', ['clear', 'sortasc', 'find']])] },
        { name: '插入', groups: [g('图表', ['chartbar', 'chartline', 'chartpie', 'chartmore']), g('表格', ['sheetadd'])] },
        { name: '公式', groups: [g('函数库', ['fx', 'sum', 'summenu']), g('填充', [['filldown', 'fillright']])] },
        { name: '数据', groups: [g('排序和筛选', [['sortasc', 'sortdesc'], 'filter']), g('数据工具', ['find'])] },
        { name: '视图', groups: [g('窗口', ['freeze']), g('显示', [['gridlines']]), g('缩放', ['zoomin', 'zoomout', 'zoom'])] }
      ],
      menus: [
        { name: '编辑', items: ['undo', 'redo', '-', 'cut', 'copy', 'paste', 'clear', '-', 'filldown', 'fillright', '-', 'find'] },
        { name: '视图', items: ['zoomin', 'zoomout', 'gridlines', 'freeze', '-', 'print'] },
        { name: '插入', items: ['rowins', 'colins', 'sheetadd', '-', 'chartbar', 'chartline', 'chartpie', '-', 'fx'] },
        { name: '格式', items: ['bold', 'italic', 'underline', 'strike', '-', 'fontcolor', 'fill', 'border', '-', 'fmt', 'currency', 'percent', 'decplus', 'decminus', '-', 'alignL', 'alignC', 'alignR', 'wrap'] },
        { name: '数据', items: ['sortasc', 'sortdesc', 'filter', '-', 'sum', 'summenu'] },
        { name: '工作表', items: ['sheetadd', 'sheetdel', 'sheetren', '-', 'rowdel', 'coldel'] }
      ],
      toolbars: [['new', 'open', 'save', '|', 'print', '|', 'cut', 'copy', 'paste', '|', 'undo', 'redo', '|', 'sum', 'fx', 'sortasc', 'sortdesc', 'filter', '|', 'chartbar', 'find', 'zoom'],
        ['font', 'size', '|', 'bold', 'italic', 'underline', '|', 'alignL', 'alignC', 'alignR', 'wrap', '|', 'currency', 'percent', 'decplus', 'decminus', '|', 'border', 'fill', 'fontcolor']],
      gdocsBar: ['undo', 'redo', 'print', 'zoom', '|', 'currency', 'percent', 'decminus', 'decplus', 'fmt', '|', 'font', '|', 'size', '|', 'bold', 'italic', 'strike', 'fontcolor', '|', 'fill', 'border', '|', 'alignL', 'alignC', 'alignR', 'vmid', 'wrap', '|', 'chartbar', 'filter', 'sum'],
      insert: ['chartbar', 'chartline', 'chartpie', 'sum', 'fx', 'sheetadd', 'filter'],
      inspector: [
        { name: '单元格', groups: [g('数据格式', ['fmt']), g('小数', ['decminus', 'decplus', 'currency', 'percent'], { icons: true }), g('填充与边框', ['fill', 'border'], { icons: true })] },
        { name: '文本', groups: [g('字体', ['font', 'size']), g('字形', ['bold', 'italic', 'underline', 'strike', 'fontcolor'], { icons: true }), g('对齐', ['alignL', 'alignC', 'alignR', 'vtop', 'vmid', 'vbot', 'wrap'], { icons: true })] },
        { name: '表格', groups: [g('排序和过滤', ['sortasc', 'sortdesc', 'filter']), g('行与列', ['rowins', 'colins', 'rowdel', 'coldel']), g('冻结', ['freeze'])] }
      ],
      mobile: ['fmt', 'bold', 'italic', 'underline', 'fontcolor', 'fill', 'alignL', 'alignC', 'alignR', 'currency', 'percent', 'sum', 'fx', 'sortasc', 'sortdesc', 'filter', 'rowins', 'colins', 'rowdel', 'chartbar', 'find']
    };
    ed.refresh = () => ed.drawSel();
  };
})();
