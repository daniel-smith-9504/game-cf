/* Win11 · 画图：选择（移动/复制/剪切/粘贴/删除/裁剪，见 paintsel.js）/铅笔/画笔/橡皮/填充/取色/直线/矩形/椭圆/文字，撤销重做，打开/保存 PNG */
(function () {
  'use strict';
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.win11 = OSSim.ns.win11 || {};
  const COLORS = ['#000000', '#7f7f7f', '#880015', '#ed1c24', '#ff7f27', '#fff200', '#22b14c', '#00a2e8', '#3f48cc', '#a349a4', '#ffffff', '#c3c3c3', '#b97a57', '#ffaec9', '#ffc90e', '#efe4b0', '#b5e61d', '#99d9ea', '#7092be', '#c8bfe7'];
  const TOOLS = [['select', 'select', '选择 (矩形)'], ['pencil', 'pencil', '铅笔'], ['brush', 'brush', '画笔'], ['eraser', 'eraser', '橡皮擦'], ['fill', 'fill', '颜色填充'], ['picker', 'picker', '颜色选取器'], ['text', 'text', '文本'], ['line', 'line', '直线'], ['rect', 'rect', '矩形'], ['ellipse', 'ellipse', '椭圆']];

  NS.defineApp({
    id: 'paint', name: '画图', icon: 'paint', w: 960, h: 640, minW: 520, minH: 380, py: 'H', keywords: 'paint mspaint 画图 绘图',
    title: a => (a.path ? a.path.split('\\').pop() : '无标题') + ' - 画图',
    render(body, api) {
      const sys = api.sys, fs = sys.fs;
      let tool = 'pencil', color = '#000000', fillC = null, size = 3, path = null, dirty = false, undo = [], redo = [], drawing = null, W = 800, H = 500;
      body.innerHTML = '<div class="pt"><div class="pt-mb" data-wm-drag><button data-m="file">文件</button><button data-m="edit">编辑</button><button data-m="img">图像</button></div><div class="pt-rb"><div class="pt-imgg"><button class="w11-ib" data-a="paste" data-tip="粘贴 (Ctrl+V)">' + NS.gl('paste', 18) + '</button><button class="w11-ib" data-a="cut" data-tip="剪切 (Ctrl+X)">' + NS.gl('cut', 18) + '</button><button class="w11-ib" data-a="copy" data-tip="复制 (Ctrl+C)">' + NS.gl('copy', 18) + '</button><button class="w11-ib" data-a="crop" data-tip="裁剪 (Ctrl+Shift+X)">' + NS.gl('crop', 18) + '</button><button class="w11-ib" data-a="cw" data-tip="向右旋转 90°">' + NS.gl('rotate', 18) + '</button></div><div class="pt-tools"></div><div class="pt-sz">大小<input type="range" class="w11-range" min="1" max="40" value="3"><b>3</b></div><div class="pt-fill"><label><input type="checkbox"> 填充形状</label></div><div class="pt-cols"></div><input type="color" class="pt-cc" value="#000000" data-tip="编辑颜色"></div>' +
        '<div class="pt-wrap"><canvas class="pt-cv"></canvas></div><div class="pt-st"><span class="xy"></span><span class="sz"></span><span class="zm">100%</span></div></div>';
      const q = s => body.querySelector(s), cv = q('.pt-cv'), g = cv.getContext('2d', { willReadFrequently: true });
      const title = () => api.setTitle((dirty ? '*' : '') + (path ? path.split('\\').pop() : '无标题') + ' - 画图');
      function init(w, h, img) { if (sel) sel.cancel(); W = w; H = h; cv.width = w; cv.height = h; g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); if (img) g.drawImage(img, 0, 0); q('.sz').textContent = w + ' × ' + h + ' 像素'; undo = []; redo = []; }
      // undo = 每次修改之前的画面（栈顶 = 上一步）；redo = 撤消掉的画面
      const cur = () => g.getImageData(0, 0, cv.width, cv.height);
      const snap = () => { undo.push(cur()); if (undo.length > 40) undo.shift(); redo = []; dirty = true; title(); };
      const mark = () => { if (!dirty) { dirty = true; title(); } };
      const restore = d => { cv.width = d.width; cv.height = d.height; W = d.width; H = d.height; g.putImageData(d, 0, 0); q('.sz').textContent = W + ' × ' + H + ' 像素'; };
      function doUndo() { sel.cancel(); if (undo.length) { redo.push(cur()); restore(undo.pop()); } }
      function doRedo() { sel.cancel(); if (redo.length) { undo.push(cur()); restore(redo.pop()); } }
      const sel = NS.paintSel({ cv, g, wrap: q('.pt-wrap'), bg: () => '#ffffff', snap, mark, onResize: (w, h) => { W = w; H = h; q('.sz').textContent = w + ' × ' + h + ' 像素'; } });
      function setTool(t) { if (t !== 'select') sel.commit(); tool = t; q('.pt-tools').querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.tool === t)); cv.style.cursor = t === 'select' ? 'default' : ''; }
      q('.pt-tools').innerHTML = TOOLS.map(t => '<button class="w11-ib' + (t[0] === tool ? ' on' : '') + '" data-tool="' + t[0] + '" data-tip="' + t[2] + '">' + NS.gl(t[1], 18) + '</button>').join('');
      q('.pt-cols').innerHTML = COLORS.map(c => '<button class="sw" data-c="' + c + '" style="background:' + c + '"></button>').join('');
      const pos = e => { const r = cv.getBoundingClientRect(), s = (OSSim.screen && OSSim.screen.scale) || 1; return { x: Math.floor((e.clientX - r.left) / s), y: Math.floor((e.clientY - r.top) / s) }; };
      function floodFill(x, y, hex) {
        const d = g.getImageData(0, 0, W, H), px = d.data, i0 = (y * W + x) * 4, t = [px[i0], px[i0 + 1], px[i0 + 2], px[i0 + 3]];
        const n = parseInt(hex.slice(1), 16), nr = n >> 16, ng = n >> 8 & 255, nb = n & 255;
        if (t[0] === nr && t[1] === ng && t[2] === nb) return;
        const st = [[x, y]], m = (i) => px[i] === t[0] && px[i + 1] === t[1] && px[i + 2] === t[2] && px[i + 3] === t[3];
        while (st.length) { const [cx, cy] = st.pop(); let xx = cx; while (xx >= 0 && m((cy * W + xx) * 4)) xx--; xx++; let up = false, dn = false; while (xx < W && m((cy * W + xx) * 4)) { const i = (cy * W + xx) * 4; px[i] = nr; px[i + 1] = ng; px[i + 2] = nb; px[i + 3] = 255; if (cy > 0) { const mu = m(((cy - 1) * W + xx) * 4); if (mu && !up) { st.push([xx, cy - 1]); up = true; } else if (!mu) up = false; } if (cy < H - 1) { const md = m(((cy + 1) * W + xx) * 4); if (md && !dn) { st.push([xx, cy + 1]); dn = true; } else if (!md) dn = false; } xx++; } }
        g.putImageData(d, 0, 0);
      }
      function shape(a, b, preview) {
        if (preview) g.putImageData(drawing.base, 0, 0);
        g.lineWidth = size; g.strokeStyle = color; g.fillStyle = color; g.lineCap = 'round'; g.beginPath();
        if (tool === 'line') { g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); } else if (tool === 'rect') g.rect(a.x, a.y, b.x - a.x, b.y - a.y); else g.ellipse((a.x + b.x) / 2, (a.y + b.y) / 2, Math.abs(b.x - a.x) / 2, Math.abs(b.y - a.y) / 2, 0, 0, Math.PI * 2);
        if (q('.pt-fill input').checked && tool !== 'line') { g.globalAlpha = 1; g.fill(); } g.stroke();
      }
      cv.addEventListener('pointerdown', async e => {
        if (e.button !== 0) return; const p = pos(e);
        if (tool === 'select') { cv.setPointerCapture(e.pointerId); sel.down(p); return; }
        if (tool === 'picker') { const d = g.getImageData(p.x, p.y, 1, 1).data; color = '#' + [d[0], d[1], d[2]].map(v => v.toString(16).padStart(2, '0')).join(''); q('.pt-cc').value = color; return; }
        if (tool === 'fill') { snap(); floodFill(p.x, p.y, color); return; }
        if (tool === 'text') { const t = await api.prompt({ title: '文本', text: '输入要添加的文字：' }); if (t) { snap(); g.fillStyle = color; g.font = (size * 4 + 10) + 'px "Microsoft YaHei UI", sans-serif'; g.textBaseline = 'top'; g.fillText(t, p.x, p.y); } return; }
        cv.setPointerCapture(e.pointerId); snap(); drawing = { s: p, last: p, base: undo[undo.length - 1] };
        if (tool === 'pencil' || tool === 'brush' || tool === 'eraser') { g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = tool === 'eraser' ? '#fff' : color; g.lineWidth = tool === 'pencil' ? Math.max(1, size / 3) : tool === 'eraser' ? size * 3 : size; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x + .01, p.y); g.stroke(); }
      });
      cv.addEventListener('pointermove', e => {
        const p = pos(e); q('.xy').textContent = p.x + ', ' + p.y + ' 像素';
        if (tool === 'select') { sel.move(p); cv.style.cursor = sel.dragging() ? '' : sel.overSel(p) ? 'move' : 'default'; const r = sel.rect(); if (r) q('.xy').textContent += '　选择 ' + r.w + ' × ' + r.h + ' 像素'; return; }
        if (!drawing) return;
        if (tool === 'pencil' || tool === 'brush' || tool === 'eraser') { g.beginPath(); g.moveTo(drawing.last.x, drawing.last.y); g.lineTo(p.x, p.y); g.stroke(); drawing.last = p; } else shape(drawing.s, p, true);
      });
      cv.addEventListener('pointerup', () => { if (tool === 'select') sel.up(); drawing = null; });
      // 在浮起的选区上按下 = 拖动它（事件交给画布，后续 move/up 由画布捕获）
      q('.pt-wrap').addEventListener('pointerdown', e => { if (e.button === 0 && e.target.closest('.ptsel')) { e.preventDefault(); if (tool !== 'select') setTool('select'); try { cv.setPointerCapture(e.pointerId); } catch (er) {} sel.down(pos(e)); } });
      q('.pt-rb').addEventListener('click', e => {
        const t = e.target.closest('[data-tool]'), c = e.target.closest('[data-c]'), a = e.target.closest('[data-a]');
        if (t) setTool(t.dataset.tool); else if (c) { color = c.dataset.c; q('.pt-cc').value = color; }
        else if (a) act(a.dataset.a);
      });
      q('.pt-cc').oninput = e => { color = e.target.value; };
      q('.pt-sz input').oninput = e => { size = +e.target.value; q('.pt-sz b').textContent = size; };
      function act(a) {
        if (a === 'crop') { if (!sel.crop()) api.msgbox({ title: '画图', icon: 'info', text: '请先用“选择”工具框选要保留的区域，再点“裁剪”。' }); }
        else if (a === 'cw') transform('cw');
        else if (a === 'copy') sel.copy();
        else if (a === 'cut') sel.cut();
        else if (a === 'paste') { if (sel.paste()) setTool('select'); }
        else if (a === 'all') { setTool('select'); sel.selectAll(); }
        else if (a === 'del') sel.del();
      }
      async function save(as) {
        sel.commit();
        let p = path; if (!p || as) { p = await api.fileDialog({ mode: 'save', title: '另存为', name: path ? path.split('\\').pop() : '无标题.png', dir: sys.F.P.pics, filters: [{ name: 'PNG 图片 (*.png)', ext: ['png'] }] }); if (!p) return; if (!/\.png$/i.test(p)) p += '.png'; }
        fs.write(p, cv.toDataURL('image/png'), { mime: 'image/png' }); path = p; dirty = false; title();
      }
      async function open() { const p = await api.fileDialog({ mode: 'open', title: '打开', dir: sys.F.P.pics, filters: [{ name: '图片文件', ext: ['png', 'jpg', 'jpeg', 'gif', 'bmp', 'svg', 'webp'] }] }); if (p) load(p); }
      function load(p) { const d = fs.read(p); const im = new Image(); im.onload = () => { init(im.width, im.height, im); path = p; dirty = false; title(); }; im.src = d; }
      async function resize() { const v = await api.prompt({ title: '调整大小', text: '输入新尺寸（宽×高，像素）：', value: W + 'x' + H }); const m = /^(\d+)\s*[x×]\s*(\d+)$/i.exec(v || ''); if (!m) return; sel.commit(); snap(); const old = g.getImageData(0, 0, W, H), w = Math.min(4000, +m[1]), h = Math.min(4000, +m[2]); const tmp = document.createElement('canvas'); tmp.width = W; tmp.height = H; tmp.getContext('2d').putImageData(old, 0, 0); cv.width = w; cv.height = h; W = w; H = h; g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.drawImage(tmp, 0, 0); q('.sz').textContent = w + ' × ' + h + ' 像素'; }
      function transform(kind) { sel.commit(); snap(); const tmp = document.createElement('canvas'); tmp.width = W; tmp.height = H; tmp.getContext('2d').drawImage(cv, 0, 0); const rot = kind === 'cw' || kind === 'ccw'; const nw = rot ? H : W, nh = rot ? W : H; cv.width = nw; cv.height = nh; W = nw; H = nh; g.save(); if (kind === 'cw') { g.translate(nw, 0); g.rotate(Math.PI / 2); } else if (kind === 'ccw') { g.translate(0, nh); g.rotate(-Math.PI / 2); } else if (kind === 'fh') { g.translate(nw, 0); g.scale(-1, 1); } else if (kind === 'fv') { g.translate(0, nh); g.scale(1, -1); } g.drawImage(tmp, 0, 0); g.restore(); q('.sz').textContent = W + ' × ' + H + ' 像素'; }
      const guard = async () => { if (!dirty) return true; const r = await api.msgbox({ title: '画图', icon: 'warn', inst: '要保存更改吗？', buttons: ['保存', '不保存', '取消'] }); if (r === '保存') { await save(); return !dirty; } return r === '不保存'; };
      const menus = {
        file: () => [{ label: '新建', key: 'Ctrl+N', action: async () => { if (await guard()) { init(800, 500); path = null; dirty = false; title(); } } }, { label: '打开...', key: 'Ctrl+O', action: async () => { if (await guard()) open(); } }, { label: '保存', key: 'Ctrl+S', action: () => save() }, { label: '另存为...', action: () => save(true) },
          { label: '设置为桌面背景', action: async () => { await save(); if (path) sys.setPref({ wall: path }); } }, '-', { label: '退出', action: () => api.win.close() }],
        edit: () => [{ label: '撤消', key: 'Ctrl+Z', disabled: !undo.length, action: doUndo }, { label: '重做', key: 'Ctrl+Y', disabled: !redo.length, action: doRedo }, '-',
          { label: '剪切', key: 'Ctrl+X', disabled: !sel.has(), action: () => act('cut') }, { label: '复制', key: 'Ctrl+C', disabled: !sel.has(), action: () => act('copy') }, { label: '粘贴', key: 'Ctrl+V', disabled: !NS.paintClip, action: () => act('paste') },
          { label: '全选', key: 'Ctrl+A', action: () => act('all') }, { label: '删除选定内容', key: 'Delete', disabled: !sel.has(), action: () => act('del') }, '-', { label: '清除图像', action: () => { sel.cancel(); snap(); g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); } }],
        img: () => [{ label: '裁剪', key: 'Ctrl+Shift+X', disabled: !sel.has(), action: () => act('crop') }, { label: '调整大小...', action: resize }, { label: '向右旋转 90°', action: () => transform('cw') }, { label: '向左旋转 90°', action: () => transform('ccw') }, { label: '水平翻转', action: () => transform('fh') }, { label: '垂直翻转', action: () => transform('fv') }]
      };
      q('.pt-mb').onclick = e => { const b = e.target.closest('[data-m]'); if (b) api.ui.menu(menus[b.dataset.m](), { anchor: b }, { classic: true }); };
      api.win.el.tabIndex = -1;
      q('.pt-wrap').addEventListener('pointerdown', () => { const a = document.activeElement; if (!a || !api.win.el.contains(a) || a.tagName === 'INPUT') api.win.el.focus({ preventScroll: true }); });
      api.win.el.addEventListener('keydown', e => {
        if (e.target.closest('input,textarea')) return;
        const r = sel.key(e); if (r) { e.preventDefault(); if (r === 'select') setTool('select'); return; }
        if (!e.ctrlKey) return; const k = e.key.toLowerCase(); if (k === 'z') { e.preventDefault(); doUndo(); } else if (k === 'y') { e.preventDefault(); doRedo(); } else if (k === 's') { e.preventDefault(); save(e.shiftKey); } else if (k === 'o') { e.preventDefault(); open(); } });
      api.win.opts.onClose = () => { if (!dirty) return true; guard().then(ok => { if (ok) { dirty = false; api.win.close(true); } }); return false; };
      api.onClose(() => sel.destroy());
      init(800, 500); title(); if (api.args.path) load(api.args.path);
    }
  });
})();
