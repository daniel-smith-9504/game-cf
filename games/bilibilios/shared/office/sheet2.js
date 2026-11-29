/* ===========================================================
   OSSim 共享办公引擎 · 表格输入：鼠标/触摸选区、列宽行高拖动、点单元格插引用、键盘、剪贴板
   =========================================================== */
(function () {
  'use strict';
  const O = OSSim.office, U = OSSim.u;

  O.sheetInput = function (ed, app) {
    const { wrap, inner, table, ce } = ed, sel = ed.sel;
    const cellFrom = (x, y) => { const t = document.elementFromPoint(x, y); const td = t && t.closest && t.closest('td[data-c]'); return td && table.contains(td) ? { c: +td.dataset.c, r: +td.dataset.r, td } : null; };
    const handle = U.h('<div class="ofx-selh"></div>');
    inner.appendChild(handle);
    const drawSel0 = ed.drawSel;
    ed.drawSel = function () { drawSel0(); const R = ed.rectOf(sel.c0, sel.r0, sel.c1, sel.r1); if (R) { handle.style.left = R.x + R.w - 5 + 'px'; handle.style.top = R.y + R.h - 5 + 'px'; } };

    /* ---------- 指针 ---------- */
    let drag = null;
    app.listen(wrap, 'pointerdown', e => {
      if (e.button > 0) return;
      const t = e.target;
      if (t.closest('.ofx-chart')) return;
      const k = wrap.getBoundingClientRect().width / (wrap.offsetWidth || 1);
      /* 列宽 / 行高 */
      const cw = t.closest('.ofx-cw'), rw = t.closest('.ofx-rw');
      if (cw || rw) {
        e.preventDefault();
        const idx = +(cw ? cw.dataset.cw : rw.dataset.rw), start = cw ? e.clientX : e.clientY, base = cw ? ed.colW(idx) : ed.rowH(idx);
        const col = cw ? table.querySelectorAll('col')[idx + 1] : table.tBodies[0].rows[idx];
        let val = base;
        drag = { move: ev => { val = Math.max(cw ? 16 : 12, Math.round(base + ((cw ? ev.clientX : ev.clientY) - start) / k)); if (cw) { col.style.width = val + 'px'; } else col.style.height = val + 'px'; },
          up: () => { if (val !== base) ed.commit(() => { (cw ? ed.sh().colW : ed.sh().rowH)[idx] = val; }, { full: true }); } };
        wrap.setPointerCapture && wrap.setPointerCapture(e.pointerId);
        return;
      }
      if (t.closest('.ofx-selh')) { e.preventDefault(); drag = { sel: true, extend: true }; wrap.setPointerCapture && wrap.setPointerCapture(e.pointerId); return; }
      const ch = t.closest('th.ofx-ch'), rh = t.closest('th.ofx-rh'), corner = t.closest('.ofx-corner');
      if (ed.isEditing() && !ed.refMode()) ed.commitEdit();
      if (corner) { ed.select(0, 0); ed.select(table.tHead.rows[0].cells.length - 2, table.tBodies[0].rows.length - 1, true); ce.focus(); return; }
      if (ch) { const c = +ch.dataset.col; if (e.shiftKey) ed.select(c, 0, true, c, 9999); else { ed.select(c, 0); ed.select(c, 0, true, c, table.tBodies[0].rows.length - 1); } drag = { col: true }; ce.focus(); e.preventDefault(); return; }
      if (rh) { const r = +rh.dataset.row; if (!e.shiftKey) ed.select(0, r); ed.select(0, r, true, table.tHead.rows[0].cells.length - 2, r); drag = { row: true }; ce.focus(); e.preventDefault(); return; }
      const td = t.closest('td[data-c]'); if (!td) return;
      const c = +td.dataset.c, r = +td.dataset.r;
      /* 筛选下拉箭头 */
      if (td.classList.contains('ofx-fhead')) { const rr = td.getBoundingClientRect(); if (e.clientX > rr.right - 18 * k) { e.preventDefault(); ed.openFilter && ed.openFilter(c, td); return; } }
      if (ed.refMode()) { e.preventDefault(); ed.insertRef(c, r, c, r); drag = { ref: { c, r } }; wrap.setPointerCapture && wrap.setPointerCapture(e.pointerId); return; }
      if (e.pointerType === 'touch') { drag = { touch: { c, r, x: e.clientX, y: e.clientY } }; return; }
      e.preventDefault();
      if (e.shiftKey) ed.select(c, r, true); else ed.select(c, r);
      drag = { sel: true };
      wrap.setPointerCapture && wrap.setPointerCapture(e.pointerId);
      ce.focus({ preventScroll: true });
    });
    app.listen(wrap, 'pointermove', e => {
      if (!drag) return;
      if (drag.move) { drag.move(e); return; }
      if (drag.touch) { if (Math.hypot(e.clientX - drag.touch.x, e.clientY - drag.touch.y) > 8) drag = null; return; }
      const hit = cellFrom(e.clientX, e.clientY); if (!hit) return;
      if (drag.ref) { ed.insertRef(Math.min(drag.ref.c, hit.c), Math.min(drag.ref.r, hit.r), Math.max(drag.ref.c, hit.c), Math.max(drag.ref.r, hit.r)); return; }
      if (drag.col) { ed.select(hit.c, 0, true, hit.c, table.tBodies[0].rows.length - 1); return; }
      if (drag.row) { ed.select(0, hit.r, true, table.tHead.rows[0].cells.length - 2, hit.r); return; }
      if (drag.sel) ed.select(hit.c, hit.r, true);
    });
    const end = () => {
      if (!drag) return;
      const d = drag; drag = null;
      if (d.up) d.up();
      if (d.touch) { if (ed.isEditing()) ed.commitEdit(); ed.select(d.touch.c, d.touch.r); ce.focus({ preventScroll: true }); }
      if (d.ref) ce.focus();
    };
    app.listen(wrap, 'pointerup', end); app.listen(wrap, 'pointercancel', () => { drag = null; });
    app.listen(wrap, 'dblclick', e => {
      const td = e.target.closest('td[data-c]'); if (!td) return;
      const cw = e.target.closest('.ofx-cw');
      if (cw) return;
      ed.select(+td.dataset.c, +td.dataset.r);
      const cell = ed.cell(sel.c, sel.r); ed.startEdit(cell ? cell.v : '', 'edit');
    });
    app.listen(wrap, 'scroll', () => { ed.positionFilterPop && ed.positionFilterPop(); }, { passive: true });

    /* ---------- 键盘 ---------- */
    function lastData(c, r, dc, dr) {
      const filled = (x, y) => { const cl = ed.cell(x, y); return cl && cl.v !== ''; };
      let x = c, y = r;
      if (filled(x + dc, y + dr) && filled(x, y)) { while (x + dc >= 0 && y + dr >= 0 && filled(x + dc, y + dr)) { x += dc; y += dr; } return [x, y]; }
      for (let i = 0; i < 2000; i++) { x += dc; y += dr; if (x < 0 || y < 0) return [Math.max(0, x), Math.max(0, y)]; if (filled(x, y)) return [x, y]; if (x > 200 || y > 2000) return [dc ? Math.min(x, 25) : c, dr ? r : r]; }
      return [c, r];
    }
    let tabStart = null;
    app.listen(wrap, 'pointerdown', () => { tabStart = null; }, true);
    app.listen(ce, 'keydown', e => {
      const ctrl = e.ctrlKey || e.metaKey;
      if (e.isComposing || e.keyCode === 229) return;
      const moves = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
      if (ed.isEditing()) {
        if (e.key === 'Enter' && e.altKey) { e.preventDefault(); const p = ce.selectionStart; ce.value = ce.value.slice(0, p) + '\n' + ce.value.slice(ce.selectionEnd); ce.setSelectionRange(p + 1, p + 1); return; }
        if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); const back = tabStart != null && !e.shiftKey ? tabStart - sel.c : 0; tabStart = null; ed.commitEdit(back, e.shiftKey ? -1 : 1); return; }
        if (e.key === 'Tab') { e.preventDefault(); e.stopPropagation(); if (tabStart == null) tabStart = sel.c; ed.commitEdit(e.shiftKey ? -1 : 1, 0); return; }
        if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); ed.cancelEdit(); return; }
        if (moves[e.key] && ed.editMode() === 'enter' && !ed.refMode()) { e.preventDefault(); ed.commitEdit(...moves[e.key]); return; }
        if (!ctrl) ed.clearRefAnchor();
        return;
      }
      if (moves[e.key]) {
        e.preventDefault(); tabStart = null;
        const [dc, dr] = moves[e.key];
        const cur = e.shiftKey ? { c: sel.c0 === sel.c ? sel.c1 : sel.c0, r: sel.r0 === sel.r ? sel.r1 : sel.r0 } : sel;
        const [nc, nr] = ctrl ? lastData(cur.c, cur.r, dc, dr) : [cur.c + dc, cur.r + dr];
        ed.select(Math.max(0, nc), Math.max(0, nr), e.shiftKey);
        return;
      }
      if (e.key === 'Enter' || e.key === 'Tab') {
        e.preventDefault();
        const multi = sel.c0 !== sel.c1 || sel.r0 !== sel.r1;
        let c = sel.c, r = sel.r;
        if (e.key === 'Enter') { r += e.shiftKey ? -1 : 1; if (tabStart != null && !multi) c = tabStart; tabStart = null; } else { if (tabStart == null) tabStart = c; c += e.shiftKey ? -1 : 1; }
        if (multi) { if (c > sel.c1) { c = sel.c0; r++; } if (r > sel.r1) { r = sel.r0; if (e.key === 'Enter') c++; } if (c > sel.c1) c = sel.c0; if (r < sel.r0) r = sel.r1; if (c < sel.c0) c = sel.c1; sel.c = c; sel.r = r; ed.drawSel(); }
        else ed.select(Math.max(0, c), Math.max(0, r));
        return;
      }
      if (e.key === 'Delete') { e.preventDefault(); ed.commit(() => ed.forSel((c, r) => { const x = ed.cell(c, r); if (x) x.v = ''; })); return; }
      if (e.key === 'Backspace') { e.preventDefault(); ed.startEdit('', 'enter'); return; }
      if (e.key === 'F2') { e.preventDefault(); const x = ed.cell(sel.c, sel.r); ed.startEdit(x ? x.v : '', 'edit'); return; }
      if (e.key === 'Home') { e.preventDefault(); ed.select(0, ctrl ? 0 : sel.r, e.shiftKey); return; }
      if (e.key === 'PageDown' || e.key === 'PageUp') { e.preventDefault(); const n = Math.floor(wrap.clientHeight / 22); ed.select(sel.c, Math.max(0, sel.r + (e.key === 'PageDown' ? n : -n)), e.shiftKey); return; }
      if (ctrl && e.key.toLowerCase() === 'a') { e.preventDefault(); ed.select(0, 0); ed.select(table.tHead.rows[0].cells.length - 2, table.tBodies[0].rows.length - 1, true); return; }
    });

    /* ---------- 剪贴板（内部保留公式与格式，系统剪贴板放制表符文本） ---------- */
    function grabSel() {
      const rows = [], cells = [];
      for (let r = sel.r0; r <= sel.r1; r++) { const tr = [], cr = []; for (let c = sel.c0; c <= sel.c1; c++) { tr.push(O.formatValue(ed.value(c, r), (ed.cell(c, r) || {}).s)); const x = ed.cell(c, r); cr.push(x ? JSON.parse(JSON.stringify(x)) : null); } rows.push(tr.join('\t')); cells.push(cr); }
      return { text: rows.join('\n'), cells, c0: sel.c0, r0: sel.r0, c1: sel.c1, r1: sel.r1, si: ed.book().active };
    }
    ed.copy = cut => { const g = grabSel(); g.cut = !!cut; O._sheetClip = g; return g; };
    ed.paste = function (text) {
      const clip = O._sheetClip;
      const useInternal = clip && (text == null || text.replace(/\r/g, '') === clip.text);
      ed.commit(() => {
        if (useInternal) {
          const sh = ed.sh();
          if (clip.cut && clip.si === ed.book().active) for (let r = clip.r0; r <= clip.r1; r++) for (let c = clip.c0; c <= clip.c1; c++) delete sh.cells[O.refName(c, r)];
          const h = clip.cells.length, w = clip.cells[0].length;
          const tileR = (sel.r1 - sel.r0 + 1) % h === 0 ? (sel.r1 - sel.r0 + 1) / h : 1, tileC = (sel.c1 - sel.c0 + 1) % w === 0 ? (sel.c1 - sel.c0 + 1) / w : 1;
          for (let tr = 0; tr < tileR; tr++) for (let tc = 0; tc < tileC; tc++) clip.cells.forEach((row, i) => row.forEach((x, j) => {
            const c = sel.c0 + tc * w + j, r = sel.r0 + tr * h + i, k = O.refName(c, r);
            if (!x) { delete sh.cells[k]; return; }
            const dc = c - (clip.c0 + j), dr = r - (clip.r0 + i);
            const v = clip.cut ? x.v : O.shiftFormula(x.v, (cc, rr, ac, ar) => { const nc = ac ? cc : cc + dc, nr = ar ? rr : rr + dr; return nc < 0 || nr < 0 ? null : [nc, nr]; });
            sh.cells[k] = { v, s: x.s ? JSON.parse(JSON.stringify(x.s)) : undefined };
          }));
          if (clip.cut) O._sheetClip = null;
          ed.select(sel.c0, sel.r0); ed.select(sel.c0 + w * tileC - 1, sel.r0 + h * tileR - 1, true);
        } else {
          const rows = String(text || '').replace(/\r/g, '').replace(/\n$/, '').split('\n').map(l => l.split('\t'));
          rows.forEach((row, i) => row.forEach((v, j) => ed.setRaw(sel.c0 + j, sel.r0 + i, v)));
          ed.select(sel.c0, sel.r0); ed.select(sel.c0 + Math.max(...rows.map(r => r.length)) - 1, sel.r0 + rows.length - 1, true);
        }
      }, { full: true });
    };
    app.listen(ce, 'copy', e => { if (ed.isEditing()) return; e.preventDefault(); const g = ed.copy(false); e.clipboardData.setData('text/plain', g.text); });
    app.listen(ce, 'cut', e => { if (ed.isEditing()) return; e.preventDefault(); const g = ed.copy(true); e.clipboardData.setData('text/plain', g.text); });
    app.listen(ce, 'paste', e => { if (ed.isEditing()) return; e.preventDefault(); ed.paste(e.clipboardData.getData('text/plain')); });
  };
})();
