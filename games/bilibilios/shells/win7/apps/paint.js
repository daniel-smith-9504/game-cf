/* ===========================================================
   Win7 · 画图（Scenic 功能区版）
   工具：选择/裁剪/铅笔/填充/文字/橡皮擦/取色/放大镜/刷子(4 种)/形状(16 种)/粗细/颜色；撤消重做；打开保存 PNG/JPEG
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.win7;
  const { esc, h } = OSSim.u;

  const S = (w, hh, body) => '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + hh + '" viewBox="0 0 ' + w + ' ' + hh + '">' + body + '</svg>';
  const IC = {
    paste: S(32, 32, '<rect x="5" y="5" width="20" height="25" rx="2" fill="#c89a5a" stroke="#7a5a2a"/><rect x="10" y="2" width="10" height="6" rx="1.5" fill="#d9dee5" stroke="#6b7480"/><rect x="12" y="11" width="17" height="19" fill="#fff" stroke="#7d8a99"/><path d="M15 16h11M15 19h11M15 22h8" stroke="#9aa4ae"/>'),
    cut: S(16, 16, '<path d="M5 2l6 9M11 2L5 11" stroke="#555" stroke-width="1.5"/><circle cx="4.5" cy="12.5" r="2.5" fill="none" stroke="#c42020" stroke-width="1.5"/><circle cx="11.5" cy="12.5" r="2.5" fill="none" stroke="#c42020" stroke-width="1.5"/>'),
    copy: S(16, 16, '<rect x="2" y="2" width="8" height="10" fill="#fff" stroke="#6b7a8a"/><rect x="6" y="5" width="8" height="10" fill="#fff" stroke="#6b7a8a"/><path d="M8 8h4M8 10h4M8 12h3" stroke="#9aa4ae"/>'),
    select: S(32, 32, '<rect x="4" y="6" width="24" height="20" fill="#eaf3fd" stroke="#2a5d9a" stroke-dasharray="3 2"/><path d="M20 18l7 7" stroke="#333" stroke-width="1.5"/>'),
    crop: S(16, 16, '<path d="M4 1v11h11M1 4h11v11" stroke="#555" stroke-width="2" fill="none"/>'),
    resize: S(16, 16, '<rect x="1.5" y="5.5" width="9" height="9" fill="#cfe2f7" stroke="#2a5d9a"/><path d="M8 8l6-6M10 2h4v4" stroke="#333" stroke-width="1.3" fill="none"/>'),
    rotate: S(16, 16, '<rect x="2.5" y="6.5" width="8" height="8" fill="#cfe2f7" stroke="#2a5d9a"/><path d="M8 2.5a6 6 0 0 1 6 6" stroke="#2a8a2a" stroke-width="1.5" fill="none"/><path d="M15.5 7l-1.5 3-2-2.6z" fill="#2a8a2a"/>'),
    pencil: S(16, 16, '<path d="M2 14l1-4 8-8 3 3-8 8z" fill="#f6c21c" stroke="#7a5a10"/><path d="M2 14l1-4 3 3z" fill="#f2d7b0"/><path d="M11 2l3 3" stroke="#d8261c" stroke-width="2"/>'),
    fill: S(16, 16, '<path d="M3 8l5-5 5 5-5 5z" fill="#e8eef6" stroke="#555"/><path d="M3 8h10l-5 5z" fill="#3a8be0"/><path d="M13.5 9q1.5 2.5 0 4" stroke="#3a8be0" stroke-width="1.8"/>'),
    text: S(16, 16, '<path d="M3 14L7 2h2l4 12M5 10h6" stroke="#1e3a6a" stroke-width="1.8" fill="none"/>'),
    eraser: S(16, 16, '<path d="M2 11l6-7 6 5-5 5H5z" fill="#f4b6c4" stroke="#8a3a50"/><path d="M5 8l5 4" stroke="#8a3a50"/>'),
    picker: S(16, 16, '<path d="M3 13l7-7 2 2-7 7H3z" fill="#e8eef6" stroke="#555"/><path d="M10 4l2-2 2 2-2 2z" fill="#555"/>'),
    zoom: S(16, 16, '<circle cx="6.5" cy="6.5" r="4.5" fill="#e4f2ff" stroke="#2f6fb5" stroke-width="1.6"/><path d="M10 10l4.5 4.5" stroke="#333" stroke-width="2.4"/>'),
    brush: S(32, 32, '<path d="M8 26q-4 2-5 4 6 0 9-3 2-2 0-4z" fill="#2a7fd6"/><path d="M11 22l14-17 3 2-13 18z" fill="#c89a5a" stroke="#7a5a2a"/><path d="M11 22l3 2" stroke="#999" stroke-width="3"/>'),
    outline: S(16, 16, '<rect x="2" y="3" width="12" height="10" fill="none" stroke="#333" stroke-width="1.5"/><path d="M5 1v2M11 1v2" stroke="#2a7fd6"/>'),
    fillsh: S(16, 16, '<rect x="2" y="3" width="12" height="10" fill="#3a8be0" stroke="#333"/>'),
    size: S(32, 32, '<path d="M4 8h24" stroke="#333"/><path d="M4 14h24" stroke="#333" stroke-width="2.5"/><path d="M4 22h24" stroke="#333" stroke-width="5"/>'),
    colors: S(32, 32, '<circle cx="16" cy="16" r="12" fill="url(#g)"/><defs><linearGradient id="g" x1="0" x2="1"><stop offset="0" stop-color="#f33"/><stop offset=".33" stop-color="#ff3"/><stop offset=".66" stop-color="#3c3"/><stop offset="1" stop-color="#33f"/></linearGradient></defs><circle cx="16" cy="16" r="5" fill="#fff" opacity=".7"/>'),
    save: S(16, 16, '<rect x="1.5" y="1.5" width="13" height="13" rx="1" fill="#3a6ea5" stroke="#1d3f6a"/><rect x="4" y="2" width="8" height="5" fill="#fff"/><rect x="4" y="9" width="8" height="5" fill="#cfd8e2"/>'),
    undo: S(16, 16, '<path d="M5 6h6a3.5 3.5 0 0 1 0 7H6" stroke="#2a5d9a" stroke-width="2" fill="none"/><path d="M1 6l5-4v8z" fill="#2a5d9a"/>'),
    redo: S(16, 16, '<path d="M11 6H5a3.5 3.5 0 0 0 0 7h5" stroke="#2a5d9a" stroke-width="2" fill="none"/><path d="M15 6l-5-4v8z" fill="#2a5d9a"/>'),
    zin: S(32, 32, '<circle cx="13" cy="13" r="9" fill="#e4f2ff" stroke="#2f6fb5" stroke-width="2.5"/><path d="M20 20l9 9" stroke="#333" stroke-width="4"/><path d="M9 13h8M13 9v8" stroke="#2f6fb5" stroke-width="2.4"/>'),
    zout: S(32, 32, '<circle cx="13" cy="13" r="9" fill="#e4f2ff" stroke="#2f6fb5" stroke-width="2.5"/><path d="M20 20l9 9" stroke="#333" stroke-width="4"/><path d="M9 13h8" stroke="#2f6fb5" stroke-width="2.4"/>'),
    z100: S(32, 32, '<rect x="4" y="6" width="24" height="20" fill="#fff" stroke="#2f6fb5" stroke-width="1.5"/><text x="16" y="21" font-size="10" text-anchor="middle" font-family="Segoe UI,Arial" fill="#1e3a6a">100%</text>')
  };
  const PALETTE = ['#000000', '#7f7f7f', '#880015', '#ed1c24', '#ff7f27', '#fff200', '#22b14c', '#00a2e8', '#3f48cc', '#a349a4',
    '#ffffff', '#c3c3c3', '#b97a57', '#ffaec9', '#ffc90e', '#efe4b0', '#b5e61d', '#99d9ea', '#7092be', '#c8bfe7'];
  /* 形状：返回 Path2D（单位坐标 0..1 → 画布矩形） */
  const SHAPES = {
    line: 1, rect: 1, rrect: 1, ellipse: 1, tri: 1, rtri: 1, diamond: 1, pent: 1, hex: 1, arrR: 1, arrL: 1, arrU: 1, arrD: 1, star4: 1, star5: 1, star6: 1, heart: 1, bolt: 1
  };
  const SHAPE_NAMES = { line: '直线', rect: '矩形', rrect: '圆角矩形', ellipse: '椭圆', tri: '三角形', rtri: '直角三角形', diamond: '菱形', pent: '五边形', hex: '六边形', arrR: '右箭头', arrL: '左箭头', arrU: '上箭头', arrD: '下箭头', star4: '四角星形', star5: '五角星形', star6: '六角星形', heart: '心形', bolt: '闪电形' };
  function shapePts(k) {
    const poly = n => Array.from({ length: n }, (_, i) => [0.5 + 0.5 * Math.cos(-Math.PI / 2 + i * 2 * Math.PI / n), 0.5 + 0.5 * Math.sin(-Math.PI / 2 + i * 2 * Math.PI / n)]);
    const star = (n, r) => Array.from({ length: n * 2 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / n, rr = i % 2 ? r : 0.5; return [0.5 + rr * Math.cos(a), 0.5 + rr * Math.sin(a)]; });
    return ({
      tri: [[0.5, 0], [1, 1], [0, 1]], rtri: [[0, 0], [1, 1], [0, 1]], diamond: [[0.5, 0], [1, 0.5], [0.5, 1], [0, 0.5]], pent: poly(5), hex: [[0.25, 0], [0.75, 0], [1, 0.5], [0.75, 1], [0.25, 1], [0, 0.5]],
      arrR: [[0, 0.3], [0.6, 0.3], [0.6, 0], [1, 0.5], [0.6, 1], [0.6, 0.7], [0, 0.7]], arrL: [[1, 0.3], [0.4, 0.3], [0.4, 0], [0, 0.5], [0.4, 1], [0.4, 0.7], [1, 0.7]],
      arrU: [[0.3, 1], [0.3, 0.4], [0, 0.4], [0.5, 0], [1, 0.4], [0.7, 0.4], [0.7, 1]], arrD: [[0.3, 0], [0.3, 0.6], [0, 0.6], [0.5, 1], [1, 0.6], [0.7, 0.6], [0.7, 0]],
      star4: star(4, 0.18), star5: star(5, 0.2), star6: star(6, 0.27), bolt: [[0.38, 0], [0.62, 0], [0.5, 0.38], [0.78, 0.38], [0.3, 1], [0.44, 0.52], [0.2, 0.52]]
    })[k];
  }
  function shapePath(k, x, y, w, hh) {
    const p = new Path2D();
    if (k === 'line') { p.moveTo(x, y); p.lineTo(x + w, y + hh); return p; }
    const X = Math.min(x, x + w), Y = Math.min(y, y + hh), W = Math.abs(w), H = Math.abs(hh);
    if (k === 'rect') { p.rect(X, Y, W, H); return p; }
    if (k === 'rrect') { const r = Math.min(W, H) * 0.2; p.moveTo(X + r, Y); p.arcTo(X + W, Y, X + W, Y + H, r); p.arcTo(X + W, Y + H, X, Y + H, r); p.arcTo(X, Y + H, X, Y, r); p.arcTo(X, Y, X + W, Y, r); p.closePath(); return p; }
    if (k === 'ellipse') { p.ellipse(X + W / 2, Y + H / 2, W / 2, H / 2, 0, 0, Math.PI * 2); return p; }
    if (k === 'heart') { p.moveTo(X + W / 2, Y + H); p.bezierCurveTo(X - W * 0.1, Y + H * 0.55, X + W * 0.05, Y - H * 0.1, X + W / 2, Y + H * 0.25); p.bezierCurveTo(X + W * 0.95, Y - H * 0.1, X + W * 1.1, Y + H * 0.55, X + W / 2, Y + H); return p; }
    shapePts(k).forEach((q, i) => i ? p.lineTo(X + q[0] * W, Y + q[1] * H) : p.moveTo(X + q[0] * W, Y + q[1] * H)); p.closePath();
    return p;
  }
  function shapeIcon(k) {
    const pts = shapePts(k);
    let d;
    if (k === 'line') d = 'M2 14L14 2';
    else if (k === 'rect') d = 'M2 3h12v10H2z'; else if (k === 'rrect') d = 'M5 3h6a3 3 0 0 1 3 3v4a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3z';
    else if (k === 'ellipse') d = 'M8 3a6 5 0 1 0 0.01 0z'; else if (k === 'heart') d = 'M8 14C1 8 3 1 8 5c5-4 7 3 0 9z';
    else d = 'M' + pts.map(q => (1.5 + q[0] * 13).toFixed(1) + ' ' + (1.5 + q[1] * 13).toFixed(1)).join('L') + 'Z';
    return S(16, 16, '<path d="' + d + '" fill="none" stroke="#1e3a6a" stroke-width="1.2" stroke-linejoin="round"/>');
  }

  function render(body, api) {
    const { sys, win, fs } = api;
    const F = sys.F;
    let W = 800, H = 560, zoom = 1, tool = 'pencil', brush = 'round', shape = null, size = 3, col1 = '#000000', col2 = '#ffffff', outline = 'solid', fillMode = 'none';
    let path = api.args.path || null, dirty = false, undo = [], redo = [], sel = null, custom = [], grid = false, rulers = false;
    body.innerHTML = '<div class="pt"><div class="pt-rib"><div class="pt-tabs"><span class="pt-app">' + '画图 ▾' + '</span><span class="pt-tab on" data-t="home">主页</span><span class="pt-tab" data-t="view">查看</span></div><div class="pt-body"></div></div>' +
      '<div class="pt-ws"><div class="pt-cw"><canvas class="pt-c"></canvas><canvas class="pt-o"></canvas><div class="pt-sel" hidden></div><i class="pt-h r"></i><i class="pt-h b"></i><i class="pt-h rb"></i></div></div>' +
      '<div class="pt-sb"><span class="sb-pos">' + IC.select.replace('width="32" height="32"', 'width="16" height="16"') + '<b></b></span><span class="sb-sel"></span><span class="sb-size"></span><span class="sb-z"><b>100%</b><button class="zm">−</button><input type="range" min="12" max="800" value="100"><button class="zp">+</button></span></div></div>';
    const q = s => body.querySelector(s);
    const cv = q('.pt-c'), ov = q('.pt-o'), g = cv.getContext('2d'), og = ov.getContext('2d'), ws = q('.pt-ws'), cw = q('.pt-cw');
    // 快速访问工具栏（放进标题栏）
    const tb = win.el.querySelector('.w7-tbar');
    const qat = h('<span class="pt-qat" data-wm-nodrag><i data-q="save" data-tip="保存 (Ctrl+S)">' + IC.save + '</i><i data-q="undo" data-tip="撤消 (Ctrl+Z)">' + IC.undo + '</i><i data-q="redo" data-tip="重做 (Ctrl+Y)">' + IC.redo + '</i><i class="qd">▾</i></span>');
    tb.insertBefore(qat, tb.querySelector('.w7-tglow'));
    win.el.classList.add('w7-ctitle');
    qat.addEventListener('click', e => { const k = e.target.closest('[data-q]'); if (!k) return; ({ save, undo: doUndo, redo: doRedo })[k.getAttribute('data-q')](); });

    /* ---------- 画布 ---------- */
    function setSize(w, hh, keep) {
      const img = keep ? g.getImageData(0, 0, Math.min(W, w), Math.min(H, hh)) : null;
      W = Math.max(1, Math.round(w)); H = Math.max(1, Math.round(hh));
      cv.width = ov.width = W; cv.height = ov.height = H;
      g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
      if (img) g.putImageData(img, 0, 0);
      applyZoom();
    }
    function applyZoom() {
      [cv, ov].forEach(c => { c.style.width = W * zoom + 'px'; c.style.height = H * zoom + 'px'; });
      cw.style.width = W * zoom + 'px'; cw.style.height = H * zoom + 'px';
      cv.style.imageRendering = zoom > 1 ? 'pixelated' : 'auto';
      q('.sb-z b').textContent = Math.round(zoom * 100) + '%'; q('.sb-z input').value = Math.round(zoom * 100);
      q('.sb-size').textContent = W + ' × ' + H + '像素';
      cw.classList.toggle('grid', grid && zoom >= 2); cw.style.setProperty('--gz', zoom + 'px');
      drawSel();
    }
    const title = () => win.setTitle((path ? fs.basename(path) : '无标题') + ' - 画图');
    function snapshot() { undo.push(g.getImageData(0, 0, W, H)); if (undo.length > 30) undo.shift(); redo = []; dirty = true; }
    function restore(img) { if (img.width !== W || img.height !== H) setSize(img.width, img.height); g.putImageData(img, 0, 0); }
    function doUndo() { commitSel(); if (!undo.length) return; redo.push(g.getImageData(0, 0, W, H)); restore(undo.pop()); }
    function doRedo() { if (!redo.length) return; undo.push(g.getImageData(0, 0, W, H)); restore(redo.pop()); }
    function pt(e) { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H }; }

    /* ---------- 绘图 ---------- */
    let drawing = null;
    function stroke(a, b, color) {
      if (tool === 'pencil') { g.strokeStyle = color; g.lineWidth = 1; g.lineCap = 'square'; g.beginPath(); g.moveTo(Math.floor(a.x) + .5, Math.floor(a.y) + .5); g.lineTo(Math.floor(b.x) + .5, Math.floor(b.y) + .5); g.stroke(); return; }
      if (tool === 'eraser') { const s = size * 3; const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y)) + 1; g.fillStyle = col2; for (let i = 0; i <= n; i++) { const x = a.x + (b.x - a.x) * i / n, y = a.y + (b.y - a.y) * i / n; g.fillRect(x - s / 2, y - s / 2, s, s); } return; }
      if (brush === 'spray') { g.fillStyle = color; for (let i = 0; i < size * 6; i++) { const r = size * 4 * Math.sqrt(Math.random()), t = Math.random() * 7; g.fillRect(b.x + r * Math.cos(t), b.y + r * Math.sin(t), 1, 1); } return; }
      if (brush === 'calli') { const s = size * 2; const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y)) + 1; g.strokeStyle = color; g.lineWidth = 1.5; for (let i = 0; i <= n; i++) { const x = a.x + (b.x - a.x) * i / n, y = a.y + (b.y - a.y) * i / n; g.beginPath(); g.moveTo(x - s, y + s); g.lineTo(x + s, y - s); g.stroke(); } return; }
      g.save(); if (brush === 'marker') g.globalAlpha = 0.35;
      g.strokeStyle = color; g.lineWidth = brush === 'marker' ? size * 3 : size * 2; g.lineCap = 'round'; g.lineJoin = 'round';
      g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke(); g.restore();
    }
    function flood(x, y, color) {
      x = Math.floor(x); y = Math.floor(y); if (x < 0 || y < 0 || x >= W || y >= H) return;
      const img = g.getImageData(0, 0, W, H), d = new Uint32Array(img.data.buffer);
      const target = d[y * W + x];
      g.fillStyle = color; g.fillRect(0, 0, 1, 1); const c = new Uint32Array(g.getImageData(0, 0, 1, 1).data.buffer)[0]; g.putImageData(img, 0, 0);
      if (target === c) return;
      const st = [y * W + x];
      while (st.length) { const i = st.pop(); if (d[i] !== target) continue; d[i] = c; const px = i % W; if (px > 0) st.push(i - 1); if (px < W - 1) st.push(i + 1); if (i >= W) st.push(i - W); if (i < W * (H - 1)) st.push(i + W); }
      g.putImageData(img, 0, 0);
    }
    function drawShape(ctx, a, b, color, color2) {
      const p = shapePath(shape, a.x, a.y, b.x - a.x, b.y - a.y);
      ctx.save(); ctx.lineWidth = size; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      if (fillMode === 'solid' && shape !== 'line') { ctx.fillStyle = color2; ctx.fill(p); }
      if (outline === 'solid' || shape === 'line') { ctx.strokeStyle = color; ctx.stroke(p); }
      ctx.restore();
    }
    ov.addEventListener('contextmenu', e => e.preventDefault());
    ov.addEventListener('pointerdown', e => {
      if (e.button > 2) return;
      const p = pt(e), right = e.button === 2, c1 = right ? col2 : col1, c2 = right ? col1 : col2;
      ov.setPointerCapture(e.pointerId);
      if (tool === 'select') { if (sel && inSel(p)) { startMoveSel(p); return; } commitSel(); drawing = { kind: 'sel', a: p }; return; }
      commitSel();
      if (tool === 'fill') { snapshot(); flood(p.x, p.y, c1); return; }
      if (tool === 'picker') { const d = g.getImageData(Math.floor(p.x), Math.floor(p.y), 1, 1).data; const hex = '#' + [d[0], d[1], d[2]].map(v => v.toString(16).padStart(2, '0')).join(''); if (right) col2 = hex; else col1 = hex; drawColors(); setTool(prevTool); return; }
      if (tool === 'zoom') { setZoom(right ? zoom / 2 : zoom * 2); return; }
      if (tool === 'text') { textBox(p, c1); return; }
      snapshot();
      if (shape) { drawing = { kind: 'shape', a: p, c1, c2 }; return; }
      drawing = { kind: 'free', last: p, c: tool === 'eraser' ? col2 : c1 };
      stroke(p, { x: p.x + 0.01, y: p.y }, drawing.c);
    });
    ov.addEventListener('pointermove', e => {
      const p = pt(e);
      q('.sb-pos b').textContent = Math.floor(p.x) + ', ' + Math.floor(p.y) + '像素';
      if (!drawing) return;
      if (drawing.kind === 'free') { stroke(drawing.last, p, drawing.c); drawing.last = p; }
      else if (drawing.kind === 'shape') { og.clearRect(0, 0, W, H); let b = p; if (e.shiftKey) { const d = Math.max(Math.abs(p.x - drawing.a.x), Math.abs(p.y - drawing.a.y)); b = { x: drawing.a.x + Math.sign(p.x - drawing.a.x) * d, y: drawing.a.y + Math.sign(p.y - drawing.a.y) * d }; } drawing.b = b; drawShape(og, drawing.a, b, drawing.c1, drawing.c2); }
      else if (drawing.kind === 'sel') { drawing.b = p; sel = { x: Math.min(drawing.a.x, p.x), y: Math.min(drawing.a.y, p.y), w: Math.abs(p.x - drawing.a.x), h: Math.abs(p.y - drawing.a.y) }; drawSel(); }
      else if (drawing.kind === 'move') { sel.x = drawing.ox + p.x - drawing.a.x; sel.y = drawing.oy + p.y - drawing.a.y; drawSel(); }
    });
    ov.addEventListener('pointerup', () => {
      if (!drawing) return;
      if (drawing.kind === 'shape' && drawing.b) { og.clearRect(0, 0, W, H); drawShape(g, drawing.a, drawing.b, drawing.c1, drawing.c2); }
      if (drawing.kind === 'sel') { if (!sel || sel.w < 2 || sel.h < 2) sel = null; else { sel = roundSel(sel); } drawSel(); }
      drawing = null;
    });
    /* 选择 */
    const roundSel = s => ({ x: Math.round(s.x), y: Math.round(s.y), w: Math.round(s.w), h: Math.round(s.h), img: s.img });
    const inSel = p => sel && p.x >= sel.x && p.y >= sel.y && p.x <= sel.x + sel.w && p.y <= sel.y + sel.h;
    function startMoveSel(p) {
      if (!sel.img) { snapshot(); sel.img = g.getImageData(sel.x, sel.y, sel.w, sel.h); g.fillStyle = col2; g.fillRect(sel.x, sel.y, sel.w, sel.h); }
      drawing = { kind: 'move', a: p, ox: sel.x, oy: sel.y };
    }
    function drawSel() {
      const box = q('.pt-sel');
      og.clearRect(0, 0, W, H);
      if (!sel) { box.hidden = true; q('.sb-sel').textContent = ''; return; }
      if (sel.img) { const t = document.createElement('canvas'); t.width = sel.w; t.height = sel.h; t.getContext('2d').putImageData(sel.img, 0, 0); og.drawImage(t, Math.round(sel.x), Math.round(sel.y)); }
      box.hidden = false; Object.assign(box.style, { left: sel.x * zoom + 'px', top: sel.y * zoom + 'px', width: sel.w * zoom + 'px', height: sel.h * zoom + 'px' });
      q('.sb-sel').textContent = Math.round(sel.w) + ' × ' + Math.round(sel.h) + '像素';
    }
    function commitSel() {
      if (sel && sel.img) { const t = document.createElement('canvas'); t.width = sel.w; t.height = sel.h; t.getContext('2d').putImageData(sel.img, 0, 0); g.drawImage(t, Math.round(sel.x), Math.round(sel.y)); }
      sel = null; drawSel();
    }
    let clip = null;
    function copySel(cut) { if (!sel) return; clip = sel.img || g.getImageData(sel.x, sel.y, sel.w, sel.h); if (cut) { if (!sel.img) { snapshot(); g.fillStyle = col2; g.fillRect(sel.x, sel.y, sel.w, sel.h); } sel = null; drawSel(); } }
    function pasteSel() { if (!clip) return; commitSel(); snapshot(); setTool('select'); sel = { x: 0, y: 0, w: clip.width, h: clip.height, img: clip }; drawSel(); }
    function cropSel() { if (!sel) return; const img = sel.img || g.getImageData(sel.x, sel.y, sel.w, sel.h); snapshot(); sel = null; setSize(img.width, img.height); g.putImageData(img, 0, 0); drawSel(); }
    function textBox(p, color) {
      const ta = h('<textarea class="pt-text" spellcheck="false"></textarea>');
      Object.assign(ta.style, { left: p.x * zoom + 'px', top: p.y * zoom + 'px', color, fontSize: (12 + size * 2) * zoom + 'px' });
      cw.appendChild(ta); setTimeout(() => ta.focus(), 0);
      const done = () => { const v = ta.value; ta.remove(); if (!v) return; snapshot(); g.fillStyle = color; g.font = (12 + size * 2) + 'px "Microsoft YaHei", sans-serif'; g.textBaseline = 'top'; v.split('\n').forEach((l, i) => g.fillText(l, p.x + 2, p.y + 2 + i * (14 + size * 2.4))); };
      ta.addEventListener('blur', done); ta.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') { ta.value = ''; ta.blur(); } });
    }
    /* 图像操作 */
    function transform(kind) {
      commitSel(); snapshot();
      const src = document.createElement('canvas'); src.width = W; src.height = H; src.getContext('2d').drawImage(cv, 0, 0);
      const ow = W, oh = H;
      if (kind === 'r90' || kind === 'l90') setSize(oh, ow); else setSize(ow, oh);
      g.save();
      if (kind === 'r90') { g.translate(W, 0); g.rotate(Math.PI / 2); } else if (kind === 'l90') { g.translate(0, H); g.rotate(-Math.PI / 2); }
      else if (kind === '180') { g.translate(W, H); g.rotate(Math.PI); } else if (kind === 'fh') { g.translate(W, 0); g.scale(-1, 1); } else if (kind === 'fv') { g.translate(0, H); g.scale(1, -1); }
      g.drawImage(src, 0, 0); g.restore();
    }
    function resizeDlg() {
      sys.ui.dialog({
        title: '调整大小和扭曲', owner: win, w: 330,
        render(b, w, done) {
          b.innerHTML = '<div class="w7-dlg w7ui"><div class="pt-rs"><fieldset><legend>重新调整大小</legend><div class="field-row">依据: <input type="radio" name="m' + w.id + '" id="pc' + w.id + '" checked><label for="pc' + w.id + '">百分比</label> <input type="radio" name="m' + w.id + '" id="px' + w.id + '"><label for="px' + w.id + '">像素</label></div>' +
            '<div class="field-row">水平(H): <input type="text" class="rh" value="100"></div><div class="field-row">垂直(V): <input type="text" class="rv" value="100"></div><div class="field-row"><input type="checkbox" id="kr' + w.id + '" checked><label for="kr' + w.id + '">保持纵横比(M)</label></div></fieldset></div>' +
            '<div class="w7-dlg-btns"><button class="default ok">确定</button><button class="no">取消</button></div></div>';
          const px = () => b.querySelector('#px' + w.id).checked, rh = b.querySelector('.rh'), rv = b.querySelector('.rv'), kr = b.querySelector('#kr' + w.id);
          b.querySelector('#px' + w.id).onchange = () => { rh.value = W; rv.value = H; };
          b.querySelector('#pc' + w.id).onchange = () => { rh.value = 100; rv.value = 100; };
          rh.oninput = () => { if (kr.checked) rv.value = px() ? Math.round(+rh.value * H / W) : rh.value; };
          b.querySelector('.ok').onclick = () => {
            const nw = px() ? +rh.value : W * +rh.value / 100, nh = px() ? +rv.value : H * +rv.value / 100;
            if (!(nw > 0 && nh > 0 && nw <= 4000 && nh <= 4000)) return;
            commitSel(); snapshot();
            const src = document.createElement('canvas'); src.width = W; src.height = H; src.getContext('2d').drawImage(cv, 0, 0);
            setSize(nw, nh); g.drawImage(src, 0, 0, W, H); done(true);
          };
          b.querySelector('.no').onclick = () => done(null);
        }
      });
    }

    /* ---------- 文件 ---------- */
    function load(p) {
      let d = ''; try { d = fs.read(p); } catch (e) {}
      path = fs.norm(p); title(); sys.addRecentFile('paint', path);
      if (!/^data:image/.test(d)) { setSize(800, 560); return; }
      const img = new Image(); img.onload = () => { setSize(img.naturalWidth, img.naturalHeight); g.drawImage(img, 0, 0); undo = []; dirty = false; fitZoom(); }; img.src = d;
    }
    function fitZoom() { const r = ws.getBoundingClientRect(), s = OSSim.screen.scale || 1; const z = Math.min(1, (r.width / s - 40) / W, (r.height / s - 40) / H); setZoom(z < 1 ? Math.max(0.12, Math.floor(z * 8) / 8) : 1); }
    function write(p) {
      commitSel();
      const ext = F.ext(p); const mime = ext === 'jpg' || ext === 'jpeg' ? 'image/jpeg' : 'image/png';
      fs.write(p, cv.toDataURL(mime, 0.92), { mime }); path = fs.norm(p); dirty = false; title(); sys.addRecentFile('paint', path); return true;
    }
    function save() { if (path) return Promise.resolve(write(path)); return saveAs(); }
    function saveAs() {
      return sys.ui.fileDialog({ mode: 'save', title: '保存为', owner: win, dir: path ? fs.dirname(path) : F.P.pics, name: path ? fs.basename(path) : '无标题.png', filters: [{ name: 'PNG (*.png)', ext: ['png'] }, { name: 'JPEG (*.jpg;*.jpeg)', ext: ['jpg'] }, { name: '24 位位图 (*.bmp)', ext: ['bmp'] }] }).then(p => p ? write(p) : false);
    }
    function confirmDiscard() {
      if (!dirty) return Promise.resolve(true);
      return api.msg({ title: '画图', text: '是否将更改保存到 ' + (path ? fs.basename(path) : '无标题') + '？', buttons: ['保存(S)', '不保存(N)', '取消'] }).then(r => r === '保存(S)' ? save() : r === '不保存(N)');
    }
    win.opts.onClose = () => { if (!dirty) return true; confirmDiscard().then(ok => { if (ok) win.close(true); }); return false; };
    function appMenu(anchor) {
      sys.ui.menu([
        { label: '新建(N)', key: 'Ctrl+N', action: () => confirmDiscard().then(ok => { if (ok) { path = null; undo = []; dirty = false; setSize(800, 560); title(); } }) },
        { label: '打开(O)', key: 'Ctrl+O', action: () => confirmDiscard().then(ok => { if (ok) sys.ui.fileDialog({ mode: 'open', title: '打开', owner: win, dir: F.P.pubPics + '\\示例图片', filters: [{ name: '所有图片文件', ext: ['png', 'jpg', 'jpeg', 'bmp', 'gif'] }] }).then(p => { if (p) load(p); }); }) },
        { label: '保存(S)', key: 'Ctrl+S', action: save }, { label: '另存为(A)', action: saveAs }, '-',
        { label: '打印(P)', action: () => api.msg({ icon: 'warn', title: '打印', text: '未安装打印机。' }) },
        { label: '设置为桌面背景(B)', disabled: !path, sub: [{ label: '填充(F)', action: () => { save().then(() => sys.applyTheme({ wall: path, pos: 'fill', custom: true })); } }, { label: '平铺(T)', action: () => { save().then(() => sys.applyTheme({ wall: path, pos: 'tile', custom: true })); } }, { label: '居中(C)', action: () => { save().then(() => sys.applyTheme({ wall: path, pos: 'center', custom: true })); } }] }, '-',
        { label: '属性(E)', key: 'Ctrl+E', action: () => api.msg({ title: '映像属性', icon: 'info', text: '宽度: ' + W + ' 像素\n高度: ' + H + ' 像素\n颜色: 彩色' }) },
        { label: '关于画图(T)', action: () => sys.launch('winver', { app: '画图', owner: win }) }, '-',
        { label: '退出(X)', action: () => win.close() }
      ], { anchor, side: 'bottom' });
    }

    /* ---------- 功能区 ---------- */
    const big = (k, icon, label, dd) => '<div class="pt-big' + (dd ? ' dd' : '') + '" data-a="' + k + '">' + icon + '<span>' + label + (dd ? ' ▾' : '') + '</span></div>';
    const sm = (k, icon, label) => '<div class="pt-sm" data-a="' + k + '" data-tip="' + label + '">' + icon + (label && label.length < 7 ? '<span>' + label + '</span>' : '') + '</div>';
    const ti = (k, icon, label) => '<div class="pt-ti" data-tool="' + k + '" data-tip="' + label + '">' + icon + '</div>';
    const grp = (label, html, cls) => '<div class="pt-g ' + (cls || '') + '"><div class="pt-gb">' + html + '</div><div class="pt-gl">' + label + '</div></div>';
    function drawRibbon(tab) {
      const b = q('.pt-body');
      if (tab === 'view') {
        b.innerHTML = grp('缩放', big('zin', IC.zin, '放大') + big('zout', IC.zout, '缩小') + big('z100', IC.z100, '100%')) +
          grp('显示或隐藏', '<div class="pt-col w7ui"><label><input type="checkbox" data-c="rulers"' + (rulers ? ' checked' : '') + '> 标尺</label><label><input type="checkbox" data-c="grid"' + (grid ? ' checked' : '') + '> 网格线</label><label><input type="checkbox" checked data-c="status"> 状态栏</label></div>') +
          grp('显示', big('full', IC.select, '全屏'));
        return;
      }
      b.innerHTML = grp('剪贴板', big('paste', IC.paste, '粘贴', true) + '<div class="pt-col">' + sm('cut', IC.cut, '剪切') + sm('copy', IC.copy, '复制') + '</div>') +
        grp('图像', big('select', IC.select, '选择', true) + '<div class="pt-col">' + sm('crop', IC.crop, '裁剪') + sm('resize', IC.resize, '重新调整大小') + sm('rotate', IC.rotate, '旋转 ▾') + '</div>') +
        grp('工具', '<div class="pt-tools">' + ti('pencil', IC.pencil, '铅笔') + ti('fill', IC.fill, '用颜色填充') + ti('text', IC.text, '文本') + ti('eraser', IC.eraser, '橡皮擦') + ti('picker', IC.picker, '颜色选取器') + ti('zoom', IC.zoom, '放大镜') + '</div>') +
        grp('', big('brush', IC.brush, '刷子', true), 'nolab') +
        grp('形状', '<div class="pt-shapes">' + Object.keys(SHAPES).map(k => '<i data-sh="' + k + '" data-tip="' + SHAPE_NAMES[k] + '">' + shapeIcon(k) + '</i>').join('') + '</div><div class="pt-col">' + sm('outline', IC.outline, '轮廓 ▾') + sm('fillm', IC.fillsh, '填充 ▾') + '</div>') +
        grp('', big('size', IC.size, '粗细', true), 'nolab') +
        grp('颜色', '<div class="pt-c1" data-a="c1"><i class="sw"></i><span>颜色<br>1</span></div><div class="pt-c2" data-a="c2"><i class="sw"></i><span>颜色<br>2</span></div><div class="pt-pal">' +
          PALETTE.concat(custom.concat(Array(10).fill(null)).slice(0, 10)).map((c, i) => '<i' + (c ? ' style="background:' + c + '" data-col="' + c + '"' : ' class="empty"') + '></i>').join('') + '</div>' + big('editc', IC.colors, '编辑颜色'));
      drawColors(); markTool();
    }
    function drawColors() {
      const c1 = q('.pt-c1 .sw'), c2 = q('.pt-c2 .sw'); if (!c1) return;
      c1.style.background = col1; c2.style.background = col2;
      q('.pt-c1').classList.toggle('on', !pick2); q('.pt-c2').classList.toggle('on', pick2);
    }
    let pick2 = false, prevTool = 'pencil';
    function markTool() {
      body.querySelectorAll('[data-tool]').forEach(t => t.classList.toggle('on', !shape && t.getAttribute('data-tool') === tool));
      body.querySelectorAll('[data-sh]').forEach(t => t.classList.toggle('on', shape === t.getAttribute('data-sh')));
      const bb = q('[data-a="brush"]'); if (bb) bb.classList.toggle('on', tool === 'brush' && !shape);
      const sb = q('[data-a="select"]'); if (sb) sb.classList.toggle('on', tool === 'select');
      ov.style.cursor = tool === 'text' ? 'text' : tool === 'select' ? 'crosshair' : tool === 'zoom' ? 'zoom-in' : 'crosshair';
    }
    function setTool(t) { if (t !== 'picker') prevTool = t; if (t !== 'select') commitSel(); tool = t; shape = null; markTool(); }
    function setZoom(z) { zoom = Math.max(0.125, Math.min(8, z)); applyZoom(); }
    q('.pt-tabs').addEventListener('click', e => {
      const t = e.target.closest('.pt-tab'); if (t) { body.querySelectorAll('.pt-tab').forEach(x => x.classList.toggle('on', x === t)); drawRibbon(t.getAttribute('data-t')); }
      if (e.target.closest('.pt-app')) appMenu(e.target.closest('.pt-app'));
    });
    q('.pt-body').addEventListener('click', e => {
      const T = e.target.closest('[data-tool]'); if (T) { setTool(T.getAttribute('data-tool')); return; }
      const sh = e.target.closest('[data-sh]'); if (sh) { commitSel(); shape = sh.getAttribute('data-sh'); tool = 'shape'; markTool(); return; }
      const c = e.target.closest('[data-col]'); if (c) { if (pick2) col2 = c.getAttribute('data-col'); else col1 = c.getAttribute('data-col'); drawColors(); return; }
      const cb = e.target.closest('[data-c]'); if (cb) { const k = cb.getAttribute('data-c'); if (k === 'grid') { grid = cb.checked; applyZoom(); } if (k === 'rulers') rulers = cb.checked; if (k === 'status') q('.pt-sb').style.display = cb.checked ? '' : 'none'; return; }
      const a = e.target.closest('[data-a]'); if (!a) return;
      const k = a.getAttribute('data-a');
      const M = (items) => sys.ui.menu(items, { anchor: a });
      switch (k) {
        case 'paste': M([{ label: '粘贴(P)', key: 'Ctrl+V', action: pasteSel }, { label: '粘贴来源(F)', action: () => sys.ui.fileDialog({ mode: 'open', title: '粘贴来源', owner: win, dir: F.P.pics, filters: [{ name: '图片', ext: ['png', 'jpg', 'jpeg', 'bmp'] }] }).then(p => { if (!p) return; const img = new Image(); img.onload = () => { const t = document.createElement('canvas'); t.width = img.width; t.height = img.height; const tg = t.getContext('2d'); tg.drawImage(img, 0, 0); clip = tg.getImageData(0, 0, t.width, t.height); pasteSel(); }; img.src = fs.read(p); }) }]); break;
        case 'cut': copySel(true); break; case 'copy': copySel(false); break;
        case 'select': M([{ label: '矩形选择(R)', action: () => setTool('select') }, { label: '自由图形选择(F)', disabled: true }, '-', { label: '全选(A)', key: 'Ctrl+A', action: () => { setTool('select'); sel = { x: 0, y: 0, w: W, h: H }; drawSel(); } }, { label: '删除(D)', key: 'Del', action: () => { if (sel) { snapshot(); g.fillStyle = col2; g.fillRect(sel.x, sel.y, sel.w, sel.h); sel = null; drawSel(); } } }]); break;
        case 'crop': cropSel(); break; case 'resize': resizeDlg(); break;
        case 'rotate': M([{ label: '向右旋转 90 度(R)', action: () => transform('r90') }, { label: '向左旋转 90 度(L)', action: () => transform('l90') }, { label: '旋转 180 度(T)', action: () => transform('180') }, '-', { label: '垂直翻转(V)', action: () => transform('fv') }, { label: '水平翻转(H)', action: () => transform('fh') }]); break;
        case 'brush': M([['round', '刷子'], ['calli', '书法笔刷'], ['spray', '喷枪'], ['marker', '记号笔']].map(x => ({ label: x[1], radio: true, checked: brush === x[0] && tool === 'brush', action: () => { brush = x[0]; setTool('brush'); } }))); break;
        case 'outline': M([['solid', '纯色'], ['none', '无轮廓']].map(x => ({ label: x[1], radio: true, checked: outline === x[0], action: () => { outline = x[0]; } }))); break;
        case 'fillm': M([['none', '无填充'], ['solid', '纯色']].map(x => ({ label: x[1], radio: true, checked: fillMode === x[0], action: () => { fillMode = x[0]; } }))); break;
        case 'size': M([1, 3, 5, 8].map(s => ({ label: s + 'px', radio: true, checked: size === s, action: () => { size = s; } }))); break;
        case 'c1': pick2 = false; drawColors(); break; case 'c2': pick2 = true; drawColors(); break;
        case 'editc': { const inp = document.createElement('input'); inp.type = 'color'; inp.value = pick2 ? col2 : col1; inp.oninput = () => { if (pick2) col2 = inp.value; else col1 = inp.value; custom = [inp.value].concat(custom.filter(c => c !== inp.value)).slice(0, 10); drawRibbon('home'); }; inp.click(); break; }
        case 'zin': setZoom(zoom * 2); break; case 'zout': setZoom(zoom / 2); break; case 'z100': setZoom(1); break;
        case 'full': win.toggleMax(); break;
      }
    });
    /* 画布大小手柄 */
    [['r', 1, 0], ['b', 0, 1], ['rb', 1, 1]].forEach(([c, dx, dy]) => {
      let st = null;
      OSSim.u.drag(q('.pt-h.' + c), { start: () => { st = { w: W, h: H }; }, move: (e, p) => { const nw = dx ? Math.max(1, st.w + p.dx / zoom) : st.w, nh = dy ? Math.max(1, st.h + p.dy / zoom) : st.h; cw.style.width = nw * zoom + 'px'; cw.style.height = nh * zoom + 'px'; q('.sb-size').textContent = Math.round(nw) + ' × ' + Math.round(nh) + '像素'; st.nw = nw; st.nh = nh; },
        end: () => { if (st.nw) { commitSel(); snapshot(); const img = g.getImageData(0, 0, W, H); setSize(st.nw, st.nh); g.putImageData(img, 0, 0); } } });
    });
    q('.sb-z input').oninput = e => setZoom(+e.target.value / 100);
    q('.sb-z .zm').onclick = () => setZoom(zoom / 1.25); q('.sb-z .zp').onclick = () => setZoom(zoom * 1.25);
    ws.addEventListener('wheel', e => { if (e.ctrlKey) { e.preventDefault(); setZoom(zoom * (e.deltaY < 0 ? 1.25 : 0.8)); } }, { passive: false });
    api.listen(document, 'keydown', e => {
      if (!win.el.classList.contains('wm-active') || /^(INPUT|TEXTAREA)$/.test(e.target.tagName) || sys.ui.menuOpen()) return;
      const k = e.key.toLowerCase();
      if (e.ctrlKey && k === 'z') { e.preventDefault(); doUndo(); } else if (e.ctrlKey && k === 'y') { e.preventDefault(); doRedo(); }
      else if (e.ctrlKey && k === 's') { e.preventDefault(); save(); } else if (e.ctrlKey && k === 'a') { e.preventDefault(); setTool('select'); sel = { x: 0, y: 0, w: W, h: H }; drawSel(); }
      else if (e.ctrlKey && k === 'c') copySel(false); else if (e.ctrlKey && k === 'x') copySel(true); else if (e.ctrlKey && k === 'v') pasteSel();
      else if (e.key === 'Delete' && sel) { snapshot(); if (!sel.img) { g.fillStyle = col2; g.fillRect(sel.x, sel.y, sel.w, sel.h); } sel = null; drawSel(); }
      else if (e.key === 'Escape') { sel = null; drawSel(); }
    });
    drawRibbon('home');
    setSize(800, 560);
    title();
    if (path) load(path);
  }

  NS.defineApp({ id: 'paint', name: '画图', icon: 'paint', exe: 'mspaint', menu: '附件', keywords: 'paint mspaint 画图 绘图', w: 1010, h: 660, minW: 500, minH: 360, render,
    title: a => (a.path ? String(a.path).split('\\').pop() : '无标题') + ' - 画图',
    jump(sys) { return [{ header: '最近', empty: '（无）', items: sys.recentFiles('paint').map(p => ({ label: p.split('\\').pop(), icon: 'file-img', tip: p, action: () => sys.launch('paint', { path: p }) })) }]; } });
})();
