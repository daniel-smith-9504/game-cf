/* Win10 · 画图：选择（移动/复制/剪切/粘贴/删除/裁剪，见 paintsel.js）/铅笔/刷子/橡皮/直线/矩形/椭圆/填充/取色/文字，颜色板，粗细，撤销重做，新建/打开/保存/另存为，画布大小 */
(function () {
  'use strict';
  const NS = OSSim.ns.win10;
  const PAL = ['#000000', '#7f7f7f', '#880015', '#ed1c24', '#ff7f27', '#fff200', '#22b14c', '#00a2e8', '#3f48cc', '#a349a4', '#ffffff', '#c3c3c3', '#b97a57', '#ffaec9', '#ffc90e', '#efe4b0', '#b5e61d', '#99d9ea', '#7092be', '#c8bfe7'];
  const TOOLS = [['select', '选择', 'selectall'], ['pen', '铅笔', 'edit'], ['brush', '刷子', 'pen'], ['eraser', '橡皮擦', 'eraser'], ['fill', '用颜色填充', 'highlighter'], ['pick', '颜色选取器', 'eye'], ['text', '文本', 'text'], ['line', '直线', 'ruler'], ['rect', '矩形', 'pagesetup'], ['ellipse', '椭圆', 'shapes']];
  NS.defineApp({
    id: 'paint', name: '画图', icon: 'paint', keywords: 'paint mspaint 画图 绘图', w: 960, h: 640, minW: 520, minH: 380, title: a => (a.path ? NS.files.dispName(a.path) : '无标题') + ' - 画图',
    reuse: null,
    render(body, api) {
      const { sys, fs, ui, win } = api;
      let tool = 'pen', fg = '#000000', bg = '#ffffff', size = 3, path = null, name = '无标题', dirty = false, undo = [], redo = [], drag = null;
      body.innerHTML = '<div class="pt"><div class="pt-mb"></div><div class="pt-rb"><div class="pt-img"><button data-a="paste" data-tip="粘贴 (Ctrl+V)">' + NS.g('paste', 16) + '</button><button data-a="cut" data-tip="剪切 (Ctrl+X)">' + NS.g('cut', 16) + '</button><button data-a="copy" data-tip="复制 (Ctrl+C)">' + NS.g('copy', 16) + '</button><button data-a="crop" data-tip="裁剪 (Ctrl+Shift+X)">' + NS.g('crop', 16) + '</button><button data-a="rotate" data-tip="向右旋转 90°">' + NS.g('rotate', 16) + '</button></div><div class="pt-tl">' + TOOLS.map(t => '<button data-t="' + t[0] + '" data-tip="' + t[1] + '">' + NS.g(t[2], 16) + '</button>').join('') + '</div><div class="pt-sz"><span>粗细</span><input type="range" min="1" max="30" value="3"><b>3</b></div><div class="pt-cur"><i class="fg" data-tip="颜色 1"></i><i class="bg" data-tip="颜色 2"></i></div><div class="pt-pal">' + PAL.map(c => '<i style="background:' + c + '" data-c="' + c + '"></i>').join('') + '</div><input type="color" class="pt-cp" value="#000000" data-tip="编辑颜色"></div><div class="pt-ar"><canvas class="pt-cv" width="800" height="500"></canvas></div><div class="pt-st"><span class="pt-pos"></span><span class="pt-dim">800 × 500 像素</span></div></div>';
      const q = s => body.querySelector(s), cv = q('.pt-cv'), g = cv.getContext('2d');
      const title = () => api.setTitle((dirty ? '*' : '') + name + ' - 画图');
      g.fillStyle = '#fff'; g.fillRect(0, 0, 800, 500);
      const snap = () => { undo.push(g.getImageData(0, 0, cv.width, cv.height)); if (undo.length > 40) undo.shift(); redo = []; };
      const mark = () => { if (!dirty) { dirty = true; title(); } };
      const dim = () => { q('.pt-dim').textContent = cv.width + ' × ' + cv.height + ' 像素'; };
      const sel = NS.paintSel({ cv, g, wrap: q('.pt-ar'), bg: () => bg, snap, mark, onResize: dim });
      function setTool(t) { if (t !== 'select') sel.commit(); tool = t; colors(); cv.style.cursor = t === 'select' ? 'default' : ''; }
      function colors() { q('.pt-cur .fg').style.background = fg; q('.pt-cur .bg').style.background = bg; q('.pt-cp').value = fg; body.querySelectorAll('.pt-tl button').forEach(b => b.classList.toggle('on', b.dataset.t === tool)); }
      const pt = e => { const r = cv.getBoundingClientRect(), s = (OSSim.screen && OSSim.screen.scale) || 1; return [(e.clientX - r.left) / s * (cv.width / (r.width / s)), (e.clientY - r.top) / s * (cv.height / (r.height / s))]; };
      function floodFill(x, y, col) {
        x = Math.floor(x); y = Math.floor(y); const W = cv.width, H = cv.height, im = g.getImageData(0, 0, W, H), d = im.data, i0 = (y * W + x) * 4, t = [d[i0], d[i0 + 1], d[i0 + 2], d[i0 + 3]];
        const c = document.createElement('canvas').getContext('2d'); c.fillStyle = col; c.fillRect(0, 0, 1, 1); const f = c.getImageData(0, 0, 1, 1).data;
        if (t[0] === f[0] && t[1] === f[1] && t[2] === f[2] && t[3] === 255) return;
        const st = [[x, y]], eq = i => d[i] === t[0] && d[i + 1] === t[1] && d[i + 2] === t[2] && d[i + 3] === t[3];
        while (st.length) { const [px, py] = st.pop(); if (px < 0 || py < 0 || px >= W || py >= H) continue; const i = (py * W + px) * 4; if (!eq(i)) continue; d[i] = f[0]; d[i + 1] = f[1]; d[i + 2] = f[2]; d[i + 3] = 255; st.push([px + 1, py], [px - 1, py], [px, py + 1], [px, py - 1]); }
        g.putImageData(im, 0, 0);
      }
      cv.addEventListener('pointerdown', e => {
        if (e.button > 2) return; const [x, y] = pt(e), col = e.button === 2 ? bg : fg;
        if (tool === 'select') { if (e.button === 0) { cv.setPointerCapture(e.pointerId); sel.down({ x: Math.floor(x), y: Math.floor(y) }); } return; }
        if (tool === 'pick') { const p = g.getImageData(x, y, 1, 1).data; fg = '#' + [p[0], p[1], p[2]].map(v => v.toString(16).padStart(2, '0')).join(''); colors(); return; }
        if (tool === 'fill') { snap(); floodFill(x, y, col); mark(); return; }
        if (tool === 'text') { const tx = prompt0(x, y, col); return; }
        snap(); mark(); cv.setPointerCapture(e.pointerId);
        drag = { x0: x, y0: y, x, y, col, base: ['line', 'rect', 'ellipse'].indexOf(tool) >= 0 ? g.getImageData(0, 0, cv.width, cv.height) : null };
        g.lineCap = g.lineJoin = 'round'; g.strokeStyle = tool === 'eraser' ? bg : col; g.fillStyle = g.strokeStyle; g.lineWidth = tool === 'eraser' ? size * 3 : tool === 'pen' ? 1 : size;
        if (tool === 'pen' || tool === 'brush' || tool === 'eraser') { g.beginPath(); g.arc(x, y, g.lineWidth / 2, 0, 7); g.fill(); }
      });
      function prompt0(x, y, col) { ui.prompt({ title: '文本', owner: win, text: '输入文字', value: '' }).then(v => { if (v) { snap(); g.fillStyle = col; g.font = (size * 4 + 12) + 'px "Microsoft YaHei", sans-serif'; g.textBaseline = 'top'; g.fillText(v, x, y); mark(); } }); }
      cv.addEventListener('pointermove', e => {
        const [x, y] = pt(e); q('.pt-pos').textContent = Math.round(x) + ', ' + Math.round(y) + ' 像素';
        if (tool === 'select') { const p = { x: Math.floor(x), y: Math.floor(y) }; sel.move(p); cv.style.cursor = sel.dragging() ? '' : sel.overSel(p) ? 'move' : 'default'; const r = sel.rect(); if (r) q('.pt-pos').textContent += '　' + r.w + ' × ' + r.h + ' 像素'; return; }
        if (!drag) return;
        if (tool === 'pen' || tool === 'brush' || tool === 'eraser') { g.beginPath(); g.moveTo(drag.x, drag.y); g.lineTo(x, y); g.stroke(); }
        else { g.putImageData(drag.base, 0, 0); g.beginPath(); if (tool === 'line') { g.moveTo(drag.x0, drag.y0); g.lineTo(x, y); } else if (tool === 'rect') g.rect(drag.x0, drag.y0, x - drag.x0, y - drag.y0); else g.ellipse((drag.x0 + x) / 2, (drag.y0 + y) / 2, Math.abs(x - drag.x0) / 2, Math.abs(y - drag.y0) / 2, 0, 0, 7); g.stroke(); }
        drag.x = x; drag.y = y;
      });
      cv.addEventListener('pointerup', () => { if (tool === 'select') sel.up(); drag = null; });
      // 在选区上按下 = 拖动选区（后续 move/up 由画布捕获）
      q('.pt-ar').addEventListener('pointerdown', e => {
        if (!win.el.contains(document.activeElement) || document.activeElement.tagName === 'INPUT') win.el.focus({ preventScroll: true });
        if (e.button === 0 && e.target.closest('.ptsel')) { e.preventDefault(); if (tool !== 'select') setTool('select'); try { cv.setPointerCapture(e.pointerId); } catch (er) {} const [x, y] = pt(e); sel.down({ x: Math.floor(x), y: Math.floor(y) }); }
      });
      function act(a) {
        if (a === 'crop') { if (!sel.crop()) api.msg({ icon: 'info', text: '请先用“选择”工具框选要保留的区域，再点“裁剪”。' }); }
        else if (a === 'copy') sel.copy();
        else if (a === 'cut') sel.cut();
        else if (a === 'paste') { if (sel.paste()) setTool('select'); }
        else if (a === 'all') { setTool('select'); sel.selectAll(); }
        else if (a === 'del') sel.del();
        else if (a === 'rotate') rotate();
      }
      function rotate() { sel.commit(); snap(); const t = document.createElement('canvas'); t.width = cv.width; t.height = cv.height; t.getContext('2d').drawImage(cv, 0, 0); cv.width = t.height; cv.height = t.width; g.save(); g.translate(cv.width, 0); g.rotate(Math.PI / 2); g.drawImage(t, 0, 0); g.restore(); dim(); mark(); } cv.addEventListener('contextmenu', e => e.preventDefault());
      body.addEventListener('click', e => {
        const t = e.target.closest('[data-t]'), c = e.target.closest('[data-c]'), a = e.target.closest('.pt-img [data-a]');
        if (t) setTool(t.dataset.t); else if (c) { fg = c.dataset.c; colors(); } else if (a) act(a.dataset.a);
      });
      body.addEventListener('contextmenu', e => { const c = e.target.closest('[data-c]'); if (c) { e.preventDefault(); bg = c.dataset.c; colors(); } });
      q('.pt-cp').oninput = e => { fg = e.target.value; colors(); };
      q('.pt-sz input').oninput = e => { size = +e.target.value; q('.pt-sz b').textContent = size; };
      const put = d => { if (cv.width !== d.width || cv.height !== d.height) { cv.width = d.width; cv.height = d.height; dim(); } g.putImageData(d, 0, 0); };
      const doUndo = () => { sel.cancel(); if (!undo.length) return; redo.push(g.getImageData(0, 0, cv.width, cv.height)); put(undo.pop()); };
      const doRedo = () => { sel.cancel(); if (!redo.length) return; undo.push(g.getImageData(0, 0, cv.width, cv.height)); put(redo.pop()); };
      function resize(w, h) { const im = g.getImageData(0, 0, cv.width, cv.height); cv.width = w; cv.height = h; g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.putImageData(im, 0, 0); q('.pt-dim').textContent = w + ' × ' + h + ' 像素'; }
      function loadImg(src) { sel.cancel(); const im = new Image(); im.onload = () => { cv.width = im.width; cv.height = im.height; g.drawImage(im, 0, 0); q('.pt-dim').textContent = im.width + ' × ' + im.height + ' 像素'; undo = []; }; im.src = src; }
      function load(p) { try { const d = fs.read(p); loadImg(/^data:/.test(d) ? d : 'data:image/svg+xml;utf8,' + encodeURIComponent(d)); path = fs.norm(p); name = fs.basename(path); dirty = false; title(); } catch (e) { api.msg({ icon: 'error', text: '无法打开该文件。' }); } }
      const FILT = [{ name: 'PNG 图片 (*.png)', ext: ['png'] }, { name: '所有图片', ext: ['png', 'jpg', 'jpeg', 'bmp', 'gif', 'svg'] }];
      function writeTo(p) { sel.commit(); try { fs.write(p, cv.toDataURL('image/png'), { mime: 'image/png' }); path = fs.norm(p); name = fs.basename(path); dirty = false; title(); return true; } catch (e) { api.msg({ icon: 'error', text: String(e.message || e) }); return false; } }
      async function saveAs() { const p = await ui.fileDialog({ mode: 'save', owner: win, title: '另存为', name: name === '无标题' ? '无标题.png' : name, dir: sys.F.P.pics, filters: FILT }); return p ? writeTo(p) : false; }
      const save = async () => path ? writeTo(path) : saveAs();
      async function guard() { if (!dirty) return true; const r = await ui.msgbox({ owner: win, title: '画图', text: '要将更改保存到 ' + name + ' 吗?', buttons: ['保存(S)', '不保存(N)', '取消'] }); return r === '保存(S)' ? save() : r === '不保存(N)'; }
      win.opts.onClose = w => { if (!dirty) return true; guard().then(ok => { if (ok) { dirty = false; w.close(true); } }); return false; };
      api.menubar([
        { label: '文件(F)', items: [{ label: '新建(N)', key: 'Ctrl+N', action: async () => { if (!await guard()) return; sel.cancel(); cv.width = 800; cv.height = 500; g.fillStyle = '#fff'; g.fillRect(0, 0, 800, 500); undo = []; path = null; name = '无标题'; dirty = false; title(); q('.pt-dim').textContent = '800 × 500 像素'; } }, { label: '打开(O)...', key: 'Ctrl+O', action: async () => { if (!await guard()) return; const p = await ui.fileDialog({ owner: win, dir: sys.F.P.pics, filters: FILT.slice(1) }); p && load(p); } }, { label: '保存(S)', key: 'Ctrl+S', action: save }, { label: '另存为(A)...', action: saveAs }, '-', { label: '退出(X)', action: () => win.close() }] },
        { label: '编辑(E)', items: [{ label: '撤消(U)', key: 'Ctrl+Z', action: doUndo }, { label: '重做(R)', key: 'Ctrl+Y', action: doRedo }, '-', { label: '剪切(T)', key: 'Ctrl+X', action: () => act('cut') }, { label: '复制(C)', key: 'Ctrl+C', action: () => act('copy') }, { label: '粘贴(P)', key: 'Ctrl+V', action: () => act('paste') }, { label: '全选(A)', key: 'Ctrl+A', action: () => act('all') }, { label: '删除所选内容', key: 'Del', action: () => act('del') }, '-', { label: '清除图像', action: () => { sel.cancel(); snap(); g.fillStyle = bg; g.fillRect(0, 0, cv.width, cv.height); mark(); } }] },
        { label: '图像(I)', items: [{ label: '裁剪(P)', key: 'Ctrl+Shift+X', action: () => act('crop') }, { label: '向右旋转 90°', action: rotate }, { label: '画布大小...', action: async () => { sel.commit(); const v = await ui.prompt({ title: '调整大小', owner: win, text: '宽 x 高（像素）', value: cv.width + 'x' + cv.height }); const m = v && /^(\d+)\s*[x×]\s*(\d+)$/i.exec(v); if (m && +m[1] > 0 && +m[2] > 0 && +m[1] <= 4000 && +m[2] <= 4000) { snap(); resize(+m[1], +m[2]); mark(); } } }, { label: '水平翻转', action: () => { sel.commit(); snap(); const t = document.createElement('canvas'); t.width = cv.width; t.height = cv.height; t.getContext('2d').drawImage(cv, 0, 0); g.save(); g.scale(-1, 1); g.drawImage(t, -cv.width, 0); g.restore(); mark(); } }, { label: '设为桌面背景', action: async () => { const p = fs.norm('桌面背景.png', sys.F.P.pics); fs.write(p, cv.toDataURL('image/png'), { mime: 'image/png' }); sys.set({ wallType: 'pic', wallPath: p }); } }] }
      ], q('.pt-mb'));
      api.listen(win.el, 'keydown', e => { if (e.target.tagName === 'INPUT') return; const r = sel.key(e); if (r) { e.preventDefault(); if (r === 'select') setTool('select'); return; } if (e.ctrlKey && e.key === 'z') doUndo(); else if (e.ctrlKey && e.key === 'y') doRedo(); else if (e.ctrlKey && e.key === 's') { e.preventDefault(); save(); } });
      win.on('close', () => sel.destroy());
      win.el.tabIndex = 0; colors(); if (api.args.path) load(api.args.path);
    }
  });
})();
