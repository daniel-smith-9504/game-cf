/* ===========================================================
   OSSim · Windows XP —— 画图（工具箱 16 种工具、颜料盒、画布缩放与调整大小、撤消、保存 BMP/PNG/JPEG）
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.xp = OSSim.ns.xp || {};
  NS.apps = NS.apps || {};
  const { h, q, qa, esc } = OSSim.u;

  NS.apps.paint = {
    id: 'paint', name: '画图', icon: 'paint', exe: 'mspaint.exe', mem: 6, w: 760, h: 560, minW: 360, minH: 300,
    title: (a, S) => (a.path ? S.fs.basename(a.path) : '未命名') + ' - 画图',
    render(body, api) {
      const S = api.S, fs = api.fs, K = NS.paintkit;
      const st = { tool: 'pencil', prevTool: 'pencil', fg: '#000000', bg: '#ffffff', lineW: 1, fillMode: 0, eraser: 8, brush: 4, air: 8, zoomPick: 4, transparent: 0, zoom: 1, font: '宋体', fsize: 16, bold: false, italic: false };
      let path = api.args.path || null, dirty = false, undo = [], redo = [], sel = null, phase = null, clip = null;
      body.innerHTML = '<div class="pt"><div class="pt-tools"><div class="pt-tgrid">' + K.TOOLS.map(t => '<button class="pt-t" data-t="' + t.id + '" title="' + t.name + '"><img src="' + t.icon + '" alt=""></button>').join('') + '</div><div class="pt-opts xp-sunken"></div></div>' +
        '<div class="pt-work"><div class="pt-wrap"><canvas class="pt-cv"></canvas><canvas class="pt-ov"></canvas><i class="pt-h e"></i><i class="pt-h s"></i><i class="pt-h se"></i></div></div></div>' +
        '<div class="pt-pal"><div class="pt-cur"><i class="bgc"></i><i class="fgc"></i></div><div class="pt-cols">' + K.PALETTE.map(c => '<i data-c="' + c + '" style="background:' + c + '"></i>').join('') + '</div></div>' +
        '<div class="xp-status"><div>要获得帮助，请在“帮助”菜单中，单击“帮助主题”。</div><div class="fx pt-xy" style="width:100px"></div><div class="fx pt-sz" style="width:100px"></div></div>' +
        '<div class="pt-textbar"><select class="tf"><option>宋体</option><option>黑体</option><option>楷体</option><option>Arial</option><option>Times New Roman</option><option>Courier New</option></select><select class="ts">' + [8, 9, 10, 11, 12, 14, 16, 18, 20, 24, 28, 36, 48, 72].map(n => '<option' + (n === 16 ? ' selected' : '') + '>' + n + '</option>').join('') + '</select><button class="xp-tbtn tb"><b>B</b></button><button class="xp-tbtn ti"><i>I</i></button></div>';
      const cv = q('.pt-cv', body), ov = q('.pt-ov', body), wrap = q('.pt-wrap', body), work = q('.pt-work', body);
      const g = cv.getContext('2d', { willReadFrequently: true }), og = ov.getContext('2d');
      function resizeCanvas(w, hh, keep) {
        const old = keep ? g.getImageData(0, 0, cv.width, cv.height) : null;
        cv.width = ov.width = w; cv.height = ov.height = hh;
        g.fillStyle = st.bg === '#ffffff' ? '#ffffff' : st.bg; g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, hh);
        if (old) g.putImageData(old, 0, 0);
        applyZoom();
      }
      function applyZoom() {
        const z = st.zoom;
        [cv, ov].forEach(c => { c.style.width = cv.width * z + 'px'; c.style.height = cv.height * z + 'px'; });
        wrap.style.width = cv.width * z + 'px'; wrap.style.height = cv.height * z + 'px';
        q('.pt-sz', body).textContent = cv.width + 'x' + cv.height;
      }
      function snap() { undo.push(g.getImageData(0, 0, cv.width, cv.height)); if (undo.length > 20) undo.shift(); redo = []; dirty = true; }
      function doUndo() { commitSel(); if (!undo.length) return; redo.push(g.getImageData(0, 0, cv.width, cv.height)); const d = undo.pop(); if (d.width !== cv.width || d.height !== cv.height) resizeCanvas(d.width, d.height); g.putImageData(d, 0, 0); }
      function doRedo() { if (!redo.length) return; undo.push(g.getImageData(0, 0, cv.width, cv.height)); const d = redo.pop(); if (d.width !== cv.width || d.height !== cv.height) resizeCanvas(d.width, d.height); g.putImageData(d, 0, 0); }
      function title() { api.setTitle((path ? fs.basename(path) : '未命名') + ' - 画图'); }

      /* ---------- 工具与颜色 ---------- */
      function setTool(t) {
        if (t !== st.tool) { commitSel(); finishText(); phase = null; og.clearRect(0, 0, ov.width, ov.height); }
        if (t !== 'pick' && t !== 'zoom') st.prevTool = t;
        st.tool = t;
        qa('.pt-t', body).forEach(b => b.classList.toggle('on', b.getAttribute('data-t') === t));
        q('.pt-opts', body).innerHTML = K.optionsFor(t, st);
        q('.pt-textbar', body).style.display = t === 'text' ? 'flex' : 'none';
        wrap.style.cursor = { pencil: 'crosshair', fill: 'crosshair', pick: 'crosshair', zoom: 'zoom-in', text: 'text', select: 'crosshair', free: 'crosshair' }[t] || 'crosshair';
      }
      q('.pt-tgrid', body).addEventListener('click', e => { const b = e.target.closest('.pt-t'); if (b) setTool(b.getAttribute('data-t')); });
      q('.pt-opts', body).addEventListener('click', e => {
        const o = e.target.closest('.po'); if (!o) return;
        const k = o.getAttribute('data-k'), v = +o.getAttribute('data-v');
        st[k] = v; if (k === 'zoomPick') { st.zoom = v; applyZoom(); setTool(st.prevTool); return; }
        q('.pt-opts', body).innerHTML = K.optionsFor(st.tool, st);
      });
      function paintCur() { q('.fgc', body).style.background = st.fg; q('.bgc', body).style.background = st.bg; }
      const cols = q('.pt-cols', body);
      cols.addEventListener('pointerdown', e => { const c = e.target.closest('[data-c]'); if (!c) return; if (e.button === 2) st.bg = c.getAttribute('data-c'); else st.fg = c.getAttribute('data-c'); paintCur(); });
      cols.addEventListener('contextmenu', e => e.preventDefault());
      cols.addEventListener('dblclick', e => { const c = e.target.closest('[data-c]'); if (c) editColor(c); });
      function editColor(cell) {
        const w = api.dialog({ title: '编辑颜色', w: 230, h: 260, html: '<div class="xp-dlg"><div>基本颜色(<u>B</u>):</div><div class="pt-ec">' + K.PALETTE.concat(['#ff8080', '#80ff80', '#8080c0', '#c08040']).map(c => '<i data-c="' + c + '" style="background:' + c + '"></i>').join('') + '</div><div class="dp-row">自定义: <input type="color" class="cc" value="' + st.fg + '"> <input type="text" class="ch" value="' + st.fg + '" style="width:70px"></div><div class="xp-dlg-btns"><button class="xp-btn def" data-ok>确定</button><button class="xp-btn" data-cancel>取消</button></div></div>' });
        const cc = q('.cc', w.body), ch = q('.ch', w.body);
        q('.pt-ec', w.body).addEventListener('click', e => { const c = e.target.closest('[data-c]'); if (c) { cc.value = ch.value = c.getAttribute('data-c'); } });
        cc.addEventListener('input', () => { ch.value = cc.value; });
        ch.addEventListener('input', () => { if (/^#[0-9a-f]{6}$/i.test(ch.value)) cc.value = ch.value; });
        q('[data-ok]', w.body).addEventListener('click', () => { st.fg = cc.value; if (cell) { cell.style.background = cc.value; cell.setAttribute('data-c', cc.value); } paintCur(); w.close(true); });
        q('[data-cancel]', w.body).addEventListener('click', () => w.close(true));
      }

      /* ---------- 坐标与绘制 ---------- */
      function pt(e) { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * cv.width, y: (e.clientY - r.top) / r.height * cv.height }; }
      function colorOf(e) { return e.button === 2 || (e.buttons & 2) ? st.bg : st.fg; }
      function dot(x, y, size, col, round) { g.fillStyle = col; if (round && size > 2) { g.beginPath(); g.arc(x + .5, y + .5, size / 2, 0, Math.PI * 2); g.fill(); } else g.fillRect(Math.floor(x - (size - 1) / 2), Math.floor(y - (size - 1) / 2), size, size); }
      function shapePath(c, t, a, b) {
        const x = Math.min(a.x, b.x), y = Math.min(a.y, b.y), w = Math.abs(b.x - a.x), hh = Math.abs(b.y - a.y);
        c.beginPath();
        if (t === 'rect') c.rect(x + .5, y + .5, w, hh);
        else if (t === 'ellipse') c.ellipse(x + w / 2 + .5, y + hh / 2 + .5, w / 2, hh / 2, 0, 0, Math.PI * 2);
        else if (t === 'rrect') { const r = Math.min(10, w / 2, hh / 2); c.roundRect ? c.roundRect(x + .5, y + .5, w, hh, r) : c.rect(x + .5, y + .5, w, hh); }
      }
      function strokeFill(c, col, alt) {
        c.lineWidth = st.lineW; c.lineJoin = 'round';
        if (st.fillMode === 1) { c.fillStyle = alt; c.fill(); }
        if (st.fillMode === 2) { c.fillStyle = col; c.fill(); }
        if (st.fillMode !== 2) { c.strokeStyle = col; c.stroke(); }
      }
      let drag = null, airT = null;
      wrap.addEventListener('contextmenu', e => e.preventDefault());
      wrap.addEventListener('pointerdown', e => {
        if (e.target.classList.contains('pt-h') || e.target.closest('.pt-txt')) return;
        e.preventDefault(); wrap.setPointerCapture(e.pointerId);
        const p = pt(e), col = colorOf(e), alt = col === st.fg ? st.bg : st.fg, t = st.tool;
        if (sel && t !== 'select' && t !== 'free') commitSel();
        if (t === 'text') { finishText(); drag = { t, a: p }; return; }
        if (t === 'pick') { const d = g.getImageData(Math.floor(p.x), Math.floor(p.y), 1, 1).data; const c = K.rgb2hex(d[0], d[1], d[2]); if (e.button === 2) st.bg = c; else st.fg = c; paintCur(); setTool(st.prevTool); return; }
        if (t === 'zoom') { st.zoom = st.zoom === 1 ? st.zoomPick || 4 : 1; applyZoom(); return; }
        if (t === 'fill') { snap(); K.flood(g, p.x, p.y, col); return; }
        if (t === 'select' || t === 'free') {
          if (sel && p.x >= sel.x && p.x <= sel.x + sel.w && p.y >= sel.y && p.y <= sel.y + sel.h) { lift(); drag = { t: 'move', a: p, ox: sel.x, oy: sel.y }; return; }
          commitSel(); drag = { t, a: p }; return;
        }
        if (t === 'curve' && phase) { drag = { t, phase: phase.n, a: p }; return; }
        if (t === 'poly' && phase) { drag = { t, a: phase.pts[phase.pts.length - 1], col: phase.col }; return; }
        snap();
        drag = { t, a: p, last: p, col, alt };
        if (t === 'pencil') dot(p.x, p.y, 1, col);
        else if (t === 'eraser') dot(p.x, p.y, st.eraser, st.bg);
        else if (t === 'brush') dot(p.x, p.y, st.brush, col, true);
        else if (t === 'air') { const spray = () => { for (let i = 0; i < st.air * 2; i++) { const a = Math.random() * Math.PI * 2, r = Math.random() * st.air; g.fillStyle = drag ? drag.col : col; g.fillRect(Math.floor(drag.last.x + Math.cos(a) * r), Math.floor(drag.last.y + Math.sin(a) * r), 1, 1); } }; spray(); airT = setInterval(() => drag && spray(), 40); }
      });
      wrap.addEventListener('pointermove', e => {
        const p = pt(e);
        q('.pt-xy', body).textContent = Math.floor(p.x) + ',' + Math.floor(p.y);
        if (!drag) {
          if (st.tool === 'poly' && phase) { og.clearRect(0, 0, ov.width, ov.height); og.strokeStyle = phase.col; og.lineWidth = st.lineW; og.beginPath(); phase.pts.forEach((q2, i) => i ? og.lineTo(q2.x + .5, q2.y + .5) : og.moveTo(q2.x + .5, q2.y + .5)); og.lineTo(p.x, p.y); og.stroke(); }
          return;
        }
        const t = drag.t;
        if (t === 'pencil') { K.stamp(drag.last.x, drag.last.y, p.x, p.y, (x, y) => dot(x, y, 1, drag.col)); drag.last = p; }
        else if (t === 'eraser') { K.stamp(drag.last.x, drag.last.y, p.x, p.y, (x, y) => dot(x, y, st.eraser, st.bg)); drag.last = p; }
        else if (t === 'brush') { g.strokeStyle = drag.col; g.lineWidth = st.brush; g.lineCap = 'round'; g.beginPath(); g.moveTo(drag.last.x, drag.last.y); g.lineTo(p.x, p.y); g.stroke(); drag.last = p; }
        else if (t === 'air') drag.last = p;
        else if (t === 'move') { sel.x = Math.round(drag.ox + p.x - drag.a.x); sel.y = Math.round(drag.oy + p.y - drag.a.y); drawSel(); }
        else {
          og.clearRect(0, 0, ov.width, ov.height);
          let b = p;
          if (e.shiftKey && (t === 'rect' || t === 'ellipse' || t === 'rrect')) { const d = Math.max(Math.abs(p.x - drag.a.x), Math.abs(p.y - drag.a.y)); b = { x: drag.a.x + Math.sign(p.x - drag.a.x) * d, y: drag.a.y + Math.sign(p.y - drag.a.y) * d }; }
          if (t === 'line' || t === 'poly' || (t === 'curve' && !drag.phase)) { og.strokeStyle = drag.col || (phase && phase.col) || st.fg; og.lineWidth = st.lineW; og.beginPath(); og.moveTo(drag.a.x + .5, drag.a.y + .5); og.lineTo(b.x + .5, b.y + .5); og.stroke(); }
          else if (t === 'curve') { phase['c' + drag.phase] = p; drawCurve(og); }
          else if (t === 'rect' || t === 'ellipse' || t === 'rrect') { shapePath(og, t, drag.a, b); strokeFill(og, drag.col, drag.alt); }
          else if (t === 'select' || t === 'free' || t === 'text') { og.setLineDash([3, 3]); og.strokeStyle = '#000'; og.lineWidth = 1; og.strokeRect(Math.floor(Math.min(drag.a.x, p.x)) + .5, Math.floor(Math.min(drag.a.y, p.y)) + .5, Math.abs(p.x - drag.a.x), Math.abs(p.y - drag.a.y)); og.setLineDash([]); }
          drag.b = b;
        }
      });
      wrap.addEventListener('pointerup', e => {
        clearInterval(airT);
        if (!drag) return;
        const d = drag; drag = null;
        const p = d.b || pt(e), t = d.t;
        og.clearRect(0, 0, ov.width, ov.height);
        if (t === 'line') { g.strokeStyle = d.col; g.lineWidth = st.lineW; g.lineCap = 'round'; g.beginPath(); g.moveTo(d.a.x + .5, d.a.y + .5); g.lineTo(p.x + .5, p.y + .5); g.stroke(); }
        else if (t === 'rect' || t === 'ellipse' || t === 'rrect') { shapePath(g, t, d.a, p); strokeFill(g, d.col, d.alt); }
        else if (t === 'curve') {
          if (!d.phase) { phase = { n: 1, a: d.a, b: p, col: d.col, c1: null, c2: null }; drawCurve(og); }
          else if (d.phase === 1) { phase.c1 = pt(e); phase.n = 2; drawCurve(og); }
          else { phase.c2 = pt(e); drawCurve(g); phase = null; og.clearRect(0, 0, ov.width, ov.height); }
        }
        else if (t === 'poly') {
          if (!phase) phase = { pts: [d.a], col: d.col, alt: d.alt };
          phase.pts.push(p);
          if (phase.pts.length > 2 && Math.hypot(p.x - phase.pts[0].x, p.y - phase.pts[0].y) < 4) closePoly();
        }
        else if (t === 'select' || t === 'free') {
          const x = Math.floor(Math.min(d.a.x, p.x)), y = Math.floor(Math.min(d.a.y, p.y)), w = Math.abs(Math.floor(p.x) - Math.floor(d.a.x)), hh = Math.abs(Math.floor(p.y) - Math.floor(d.a.y));
          if (w > 1 && hh > 1) { sel = { x, y, w, h: hh, img: null }; drawSel(); }
        }
        else if (t === 'move') { drawSel(); }
        else if (t === 'text') startText(d.a, p);
      });
      wrap.addEventListener('dblclick', () => { if (st.tool === 'poly' && phase) closePoly(); });
      function closePoly() { const ph = phase; phase = null; og.clearRect(0, 0, ov.width, ov.height); g.beginPath(); ph.pts.forEach((q2, i) => i ? g.lineTo(q2.x + .5, q2.y + .5) : g.moveTo(q2.x + .5, q2.y + .5)); g.closePath(); strokeFill(g, ph.col, ph.alt); }
      function drawCurve(c) {
        const ph = phase; c.strokeStyle = ph.col; c.lineWidth = st.lineW; c.lineCap = 'round'; c.beginPath(); c.moveTo(ph.a.x + .5, ph.a.y + .5);
        const c1 = ph.c1 || ph.a, c2 = ph.c2 || ph.c1 || ph.b;
        c.bezierCurveTo(c1.x, c1.y, c2.x, c2.y, ph.b.x + .5, ph.b.y + .5); c.stroke();
      }
      /* ---------- 选定区域 ---------- */
      function lift() {
        if (!sel || sel.img) return;
        snap();
        const c = document.createElement('canvas'); c.width = sel.w; c.height = sel.h;
        c.getContext('2d').drawImage(cv, sel.x, sel.y, sel.w, sel.h, 0, 0, sel.w, sel.h);
        if (st.transparent) transparentize(c);
        sel.img = c;
        g.fillStyle = st.bg; g.fillRect(sel.x, sel.y, sel.w, sel.h);
      }
      function transparentize(c) {
        const x = c.getContext('2d'), d = x.getImageData(0, 0, c.width, c.height), [r, gg, b] = K.hex2rgb(st.bg);
        for (let i = 0; i < d.data.length; i += 4) if (d.data[i] === r && d.data[i + 1] === gg && d.data[i + 2] === b) d.data[i + 3] = 0;
        x.putImageData(d, 0, 0);
      }
      function drawSel() {
        og.clearRect(0, 0, ov.width, ov.height);
        if (!sel) return;
        if (sel.img) og.drawImage(sel.img, sel.x, sel.y);
        og.setLineDash([3, 3]); og.strokeStyle = '#000'; og.lineWidth = 1; og.strokeRect(sel.x + .5, sel.y + .5, sel.w - 1, sel.h - 1);
        og.strokeStyle = '#fff'; og.lineDashOffset = 3; og.strokeRect(sel.x + .5, sel.y + .5, sel.w - 1, sel.h - 1); og.setLineDash([]); og.lineDashOffset = 0;
      }
      function commitSel() { if (!sel) return; if (sel.img) g.drawImage(sel.img, sel.x, sel.y); sel = null; og.clearRect(0, 0, ov.width, ov.height); }
      function selCanvas() {
        if (sel && sel.img) return sel.img;
        const s = sel || { x: 0, y: 0, w: cv.width, h: cv.height };
        const c = document.createElement('canvas'); c.width = s.w; c.height = s.h; c.getContext('2d').drawImage(cv, s.x, s.y, s.w, s.h, 0, 0, s.w, s.h); return c;
      }
      function copy() { if (!sel) return; clip = selCanvas(); }
      function cut() { if (!sel) return; copy(); clearSel(); }
      function clearSel() { if (!sel) return; if (!sel.img) { snap(); g.fillStyle = st.bg; g.fillRect(sel.x, sel.y, sel.w, sel.h); } sel = null; og.clearRect(0, 0, ov.width, ov.height); }
      function paste(c) { c = c || clip; if (!c) return; commitSel(); snap(); if (c.width > cv.width || c.height > cv.height) resizeCanvas(Math.max(c.width, cv.width), Math.max(c.height, cv.height), true); setTool('select'); const k = document.createElement('canvas'); k.width = c.width; k.height = c.height; k.getContext('2d').drawImage(c, 0, 0); sel = { x: 0, y: 0, w: c.width, h: c.height, img: k }; drawSel(); }
      /* ---------- 文字 ---------- */
      let txt = null;
      function startText(a, b) {
        const x = Math.floor(Math.min(a.x, b.x)), y = Math.floor(Math.min(a.y, b.y)), w = Math.max(60, Math.abs(b.x - a.x)), hh = Math.max(st.fsize + 8, Math.abs(b.y - a.y));
        const ta = h('<textarea class="pt-txt" spellcheck="false"></textarea>');
        Object.assign(ta.style, { left: x * st.zoom + 'px', top: y * st.zoom + 'px', width: w * st.zoom + 'px', height: hh * st.zoom + 'px', color: st.fg, background: st.transparent ? 'transparent' : st.bg, font: (st.italic ? 'italic ' : '') + (st.bold ? 'bold ' : '') + st.fsize * st.zoom + 'px ' + '"' + st.font + '"' });
        wrap.appendChild(ta); setTimeout(() => ta.focus(), 0);
        txt = { ta, x, y, w, h: hh };
      }
      function finishText() {
        if (!txt) return; const t = txt; txt = null;
        const v = t.ta.value; t.ta.remove(); if (!v) return;
        snap();
        if (!st.transparent) { g.fillStyle = st.bg; g.fillRect(t.x, t.y, t.w, t.h); }
        g.fillStyle = st.fg; g.font = (st.italic ? 'italic ' : '') + (st.bold ? 'bold ' : '') + st.fsize + 'px "' + st.font + '"'; g.textBaseline = 'top';
        v.split('\n').forEach((line, i) => g.fillText(line, t.x + 2, t.y + 2 + i * st.fsize * 1.2));
      }
      q('.tf', body).addEventListener('change', e => { st.font = e.target.value; });
      q('.ts', body).addEventListener('change', e => { st.fsize = +e.target.value; });
      q('.tb', body).addEventListener('click', e => { st.bold = !st.bold; e.currentTarget.classList.toggle('on', st.bold); });
      q('.ti', body).addEventListener('click', e => { st.italic = !st.italic; e.currentTarget.classList.toggle('on', st.italic); });
      /* ---------- 画布调整大小 ---------- */
      qa('.pt-h', body).forEach(hd => hd.addEventListener('pointerdown', e => {
        e.preventDefault(); e.stopPropagation(); commitSel();
        const dir = hd.classList.contains('se') ? 'se' : hd.classList.contains('e') ? 'e' : 's';
        const s0 = S.ui.toRoot(e.clientX, e.clientY), w0 = cv.width, h0 = cv.height;
        const mv = ev => { const p = S.ui.toRoot(ev.clientX, ev.clientY); const w = dir === 's' ? w0 : Math.max(1, Math.round(w0 + (p.x - s0.x) / st.zoom)), hh = dir === 'e' ? h0 : Math.max(1, Math.round(h0 + (p.y - s0.y) / st.zoom)); og.clearRect(0, 0, ov.width, ov.height); q('.pt-sz', body).textContent = w + 'x' + hh; hd._n = [w, hh]; wrap.style.outline = '1px dashed #000'; wrap.style.width = w * st.zoom + 'px'; wrap.style.height = hh * st.zoom + 'px'; };
        const up = () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); wrap.style.outline = ''; if (hd._n) { snap(); resizeCanvas(hd._n[0], hd._n[1], true); hd._n = null; } else applyZoom(); };
        window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
      }));
      /* ---------- 文件 ---------- */
      function loadImage(p) {
        const url = S.imageUrl(p);
        if (!url) { const d = (() => { try { return fs.read(p); } catch (e) { return ''; } })(); if (!d) { path = p; resizeCanvas(500, 360); title(); return; } api.msgbox({ icon: 'warning', text: '无法读取“' + fs.basename(p) + '”。这不是有效的位图文件，或者不支持该格式。' }); return; }
        const im = new Image();
        im.onload = () => { resizeCanvas(im.naturalWidth || 500, im.naturalHeight || 360); g.drawImage(im, 0, 0); path = fs.norm(p); dirty = false; undo = []; title(); S.addRecent(path); };
        im.onerror = () => api.msgbox({ icon: 'warning', text: '无法打开此图像。' });
        im.src = url;
      }
      const TYPES = [{ label: '24 位位图 (*.bmp;*.dib)', ext: ['bmp'] }, { label: 'JPEG (*.JPG;*.JPEG;*.JPE;*.JFIF)', ext: ['jpg'] }, { label: 'PNG (*.PNG)', ext: ['png'] }];
      function writeTo(p) {
        commitSel(); finishText();
        const ext = (p.split('.').pop() || '').toLowerCase();
        const data = ext === 'png' ? cv.toDataURL('image/png') : ext === 'jpg' || ext === 'jpeg' ? cv.toDataURL('image/jpeg', 0.92) : K.toBMP(cv);
        try { fs.write(p, data, { mime: ext === 'png' ? 'image/png' : ext === 'bmp' ? 'image/bmp' : 'image/jpeg' }); path = fs.norm(p); dirty = false; title(); return true; }
        catch (e) { api.msgbox({ icon: 'error', text: '无法保存: ' + e.message }); return false; }
      }
      async function saveAs() { const p = await api.fileDialog({ mode: 'save', title: '保存为', dir: path ? fs.dirname(path) : S.paths.pics, name: path ? fs.basename(path).replace(/\.[^.]+$/, '') : '未命名', filters: TYPES }); return p ? writeTo(p) : false; }
      async function save() { if (path && /\.(bmp|png|jpe?g)$/i.test(path)) return writeTo(path); return saveAs(); }
      async function confirm() { if (!dirty) return true; const r = await api.msgbox({ icon: 'warning', text: '将改动保存到 ' + (path ? fs.basename(path) : '未命名') + ' 吗?', buttons: ['是(&Y)', '否(&N)', '取消'] }); if (r === 0) return await save(); return r === 1; }
      api.onClose(() => { if (!dirty) return true; confirm().then(ok => { if (ok) api.close(true); }); return false; });
      async function setWall(pos) {
        if (!path || dirty) { const ok = await save(); if (!ok) return; }
        S.settings.wallpaper = path; S.settings.wpPos = pos; S.save(); S.applyWallpaper();
      }
      function transform(kind) {
        commitSel(); snap();
        const src = document.createElement('canvas'); src.width = cv.width; src.height = cv.height; src.getContext('2d').drawImage(cv, 0, 0);
        if (kind === 'invert') { const d = g.getImageData(0, 0, cv.width, cv.height); for (let i = 0; i < d.data.length; i += 4) { d.data[i] = 255 - d.data[i]; d.data[i + 1] = 255 - d.data[i + 1]; d.data[i + 2] = 255 - d.data[i + 2]; } g.putImageData(d, 0, 0); return; }
        const rot = kind === 'r90' || kind === 'r270';
        if (rot) resizeCanvas(src.height, src.width);
        g.save(); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height);
        if (kind === 'fh') { g.translate(cv.width, 0); g.scale(-1, 1); } else if (kind === 'fv') { g.translate(0, cv.height); g.scale(1, -1); }
        else if (kind === 'r90') { g.translate(cv.width, 0); g.rotate(Math.PI / 2); } else if (kind === 'r180') { g.translate(cv.width, cv.height); g.rotate(Math.PI); } else if (kind === 'r270') { g.translate(0, cv.height); g.rotate(-Math.PI / 2); }
        g.drawImage(src, 0, 0); g.restore();
      }
      function flipDlg() {
        const w = api.dialog({ title: '翻转和旋转', w: 300, h: 210, html: '<div class="xp-dlg"><fieldset><legend>翻转或旋转</legend><label><input type="radio" name="fr" value="fh" checked>水平翻转(<u>F</u>)</label><br><label><input type="radio" name="fr" value="fv">垂直翻转(<u>V</u>)</label><br><label><input type="radio" name="fr" value="rot">按一定角度旋转(<u>R</u>)</label>　<select class="ang"><option value="r90">90°</option><option value="r180">180°</option><option value="r270">270°</option></select></fieldset><div class="xp-dlg-btns"><button class="xp-btn def" data-ok>确定</button><button class="xp-btn" data-cancel>取消</button></div></div>' });
        q('[data-ok]', w.body).addEventListener('click', () => { const v = q('[name=fr]:checked', w.body).value; w.close(true); transform(v === 'rot' ? q('.ang', w.body).value : v); });
        q('[data-cancel]', w.body).addEventListener('click', () => w.close(true));
      }
      function attrDlg() {
        const w = api.dialog({ title: '属性', w: 300, h: 190, html: '<div class="xp-dlg"><div>文件属性: ' + (path ? esc(fs.basename(path)) : '未保存') + '</div><div class="dp-row">宽度(<u>W</u>): <input type="number" class="aw" value="' + cv.width + '" style="width:64px"> 高度(<u>H</u>): <input type="number" class="ah" value="' + cv.height + '" style="width:64px"> 像素</div><div class="xp-dlg-btns"><button class="xp-btn def" data-ok>确定</button><button class="xp-btn" data-cancel>取消</button><button class="xp-btn" data-def>默认值(<u>D</u>)</button></div></div>' });
        q('[data-ok]', w.body).addEventListener('click', () => { const nw = Math.max(1, Math.min(4000, +q('.aw', w.body).value || cv.width)), nh = Math.max(1, Math.min(4000, +q('.ah', w.body).value || cv.height)); w.close(true); commitSel(); snap(); resizeCanvas(nw, nh, true); });
        q('[data-def]', w.body).addEventListener('click', () => { q('.aw', w.body).value = 500; q('.ah', w.body).value = 360; });
        q('[data-cancel]', w.body).addEventListener('click', () => w.close(true));
      }
      const bar = api.menubar([
        { label: '文件(&F)', items: () => [
          { label: '新建(&N)', key: 'Ctrl+N', action: async () => { if (await confirm()) { path = null; dirty = false; undo = []; sel = null; resizeCanvas(500, 360); title(); } } },
          { label: '打开(&O)...', key: 'Ctrl+O', action: async () => { if (!(await confirm())) return; const p = await api.fileDialog({ title: '打开', dir: path ? fs.dirname(path) : S.paths.pics, filters: [{ label: '所有图片文件', ext: ['bmp', 'png', 'jpg', 'jpeg', 'gif', 'svg'] }].concat(TYPES, [{ label: '所有文件', ext: ['*'] }]) }); if (p) loadImage(p); } },
          { label: '保存(&S)', key: 'Ctrl+S', action: save }, { label: '另存为(&A)...', action: saveAs }, '-',
          { label: '从扫描仪或照相机(&M)...', disabled: true }, '-',
          { label: '打印预览(&V)', disabled: true }, { label: '页面设置(&U)...', disabled: true }, { label: '打印(&P)...', key: 'Ctrl+P', action: () => api.msgbox({ icon: 'warning', text: '没有安装打印机。' }) }, '-',
          { label: '发送(&E)...', disabled: true }, '-',
          { label: '设置为墙纸(平铺)(&B)', action: () => setWall('tile') }, { label: '设置为墙纸(居中)(&K)', action: () => setWall('center') }, '-',
          { label: '退出(&X)', key: 'Alt+F4', action: () => api.close() }] },
        { label: '编辑(&E)', items: () => [
          { label: '撤消(&U)', key: 'Ctrl+Z', disabled: !undo.length, action: doUndo }, { label: '重复(&R)', key: 'Ctrl+Y', disabled: !redo.length, action: doRedo }, '-',
          { label: '剪切(&T)', key: 'Ctrl+X', disabled: !sel, action: cut }, { label: '复制(&C)', key: 'Ctrl+C', disabled: !sel, action: copy }, { label: '粘贴(&P)', key: 'Ctrl+V', disabled: !clip, action: () => paste() },
          { label: '清除选定内容(&L)', key: 'Del', disabled: !sel, action: clearSel }, { label: '全选(&A)', key: 'Ctrl+A', action: () => { setTool('select'); sel = { x: 0, y: 0, w: cv.width, h: cv.height, img: null }; drawSel(); } }, '-',
          { label: '复制到(&O)...', disabled: !sel, action: async () => { const c = selCanvas(); const p = await api.fileDialog({ mode: 'save', title: '复制到', dir: S.paths.pics, name: '未命名', filters: TYPES }); if (p) { const ext = p.split('.').pop().toLowerCase(); fs.write(p, ext === 'png' ? c.toDataURL('image/png') : ext === 'bmp' ? K.toBMP(c) : c.toDataURL('image/jpeg'), { mime: 'image/' + (ext === 'jpg' ? 'jpeg' : ext) }); } } },
          { label: '粘贴来源(&F)...', action: async () => { const p = await api.fileDialog({ title: '粘贴来源', dir: S.paths.pics, filters: [{ label: '所有图片文件', ext: ['bmp', 'png', 'jpg', 'jpeg', 'gif', 'svg'] }] }); if (!p) return; const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; c.getContext('2d').drawImage(im, 0, 0); paste(c); }; im.src = S.imageUrl(p); } }] },
        { label: '查看(&V)', items: () => [
          { label: '工具箱(&T)', key: 'Ctrl+T', checked: !body.classList.contains('no-tools'), action: () => body.classList.toggle('no-tools') },
          { label: '颜料盒(&C)', key: 'Ctrl+L', checked: !body.classList.contains('no-pal'), action: () => body.classList.toggle('no-pal') },
          { label: '状态栏(&S)', checked: !body.classList.contains('no-st'), action: () => body.classList.toggle('no-st') },
          { label: '文字工具栏(&E)', disabled: st.tool !== 'text', checked: st.tool === 'text' }, '-',
          { label: '缩放(&Z)', sub: [{ label: '常规尺寸(&N)', key: 'Ctrl+PgUp', radio: st.zoom === 1, action: () => { st.zoom = 1; applyZoom(); } }, { label: '大尺寸(&L)', key: 'Ctrl+PgDn', radio: st.zoom === 4, action: () => { st.zoom = 4; applyZoom(); } }, { label: '自定义(&U)...', sub: [2, 6, 8].map(z => ({ label: z * 100 + '%', radio: st.zoom === z, action: () => { st.zoom = z; applyZoom(); } })) }] },
          { label: '查看位图(&V)', key: 'Ctrl+F', action: viewBitmap }] },
        { label: '图像(&I)', items: () => [
          { label: '翻转/旋转(&F)...', key: 'Ctrl+R', action: flipDlg }, { label: '拉伸/扭曲(&S)...', key: 'Ctrl+W', disabled: true }, { label: '反色(&I)', key: 'Ctrl+I', action: () => transform('invert') },
          { label: '属性(&A)...', key: 'Ctrl+E', action: attrDlg }, { label: '清除图像(&C)', key: 'Ctrl+Shft+N', action: () => { commitSel(); snap(); g.fillStyle = st.bg; g.fillRect(0, 0, cv.width, cv.height); } },
          { label: '不透明处理(&D)', checked: !st.transparent, action: () => { st.transparent = st.transparent ? 0 : 1; } }] },
        { label: '颜色(&C)', items: [{ label: '编辑颜色(&E)...', action: () => editColor(null) }] },
        { label: '帮助(&H)', items: [{ label: '帮助主题(&H)', action: () => S.launch('help', { topic: 'paint' }) }, '-', { label: '关于画图(&A)', action: () => api.about({ app: '画图', icon: 'paint' }) }] }
      ]);
      function viewBitmap() {
        commitSel();
        const v = h('<div class="pt-view"><img src="' + cv.toDataURL() + '"></div>'); S.root.appendChild(v);
        const close = () => { v.remove(); document.removeEventListener('keydown', close, true); };
        v.addEventListener('pointerdown', close); setTimeout(() => document.addEventListener('keydown', close, true), 0);
      }
      api.listen(body, 'keydown', e => {
        if (e.target.closest('.pt-txt,input,select')) return;
        const k = e.key.toLowerCase();
        if (e.ctrlKey && k === 'z') { e.preventDefault(); doUndo(); } else if (e.ctrlKey && k === 'y') { e.preventDefault(); doRedo(); }
        else if (e.ctrlKey && k === 'c') { copy(); } else if (e.ctrlKey && k === 'x') { cut(); } else if (e.ctrlKey && k === 'v') { paste(); }
        else if (e.ctrlKey && k === 's') { e.preventDefault(); save(); } else if (e.ctrlKey && k === 'i') { e.preventDefault(); transform('invert'); }
        else if (e.ctrlKey && k === 'a') { e.preventDefault(); setTool('select'); sel = { x: 0, y: 0, w: cv.width, h: cv.height, img: null }; drawSel(); }
        else if (e.key === 'Delete') clearSel();
        else if (e.key === 'Escape') { if (phase) { phase = null; og.clearRect(0, 0, ov.width, ov.height); } else if (sel) { commitSel(); } }
        else if (e.altKey && k.length === 1 && bar.openByKey(k)) e.preventDefault();
      });
      body.tabIndex = -1;
      paintCur(); resizeCanvas(500, 360); setTool('pencil');
      if (path) loadImage(path); else title();
      undo = []; dirty = false;
      void work;
    }
  };
})();
