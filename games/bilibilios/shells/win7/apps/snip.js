/* ===========================================================
   Win7 · 截图工具（任意格式/矩形/窗口/全屏截图 → 标注编辑 → 保存 PNG）
   NS.snapshot(sys) → Promise<canvas>：把整个外壳 DOM 序列化进 SVG foreignObject 再画到 canvas
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.win7;
  const { h, esc } = OSSim.u;

  let cssCache = null;
  function cssText() {
    if (cssCache) return cssCache;
    let s = '';
    Array.from(document.styleSheets).forEach(sh => { try { Array.from(sh.cssRules).forEach(r => { s += r.cssText + '\n'; }); } catch (e) {} });
    return (cssCache = s);
  }
  NS.snapshot = function (sys) {
    const root = sys.root, W = root.clientWidth, H = root.clientHeight;
    const clone = root.cloneNode(true);
    clone.querySelectorAll('.w7-snipov').forEach(n => n.remove());
    const oc = root.querySelectorAll('canvas'), cc = clone.querySelectorAll('canvas');
    oc.forEach((c, i) => { try { const im = document.createElement('img'); im.src = c.toDataURL(); im.style.cssText = c.style.cssText; im.className = c.className; im.width = c.width; im.height = c.height; cc[i].replaceWith(im); } catch (e) {} });
    const oi = root.querySelectorAll('textarea,input'), ci = clone.querySelectorAll('textarea,input');
    oi.forEach((o, i) => { if (o.tagName === 'TEXTAREA') ci[i].textContent = o.value; else ci[i].setAttribute('value', o.value); });
    clone.style.width = W + 'px'; clone.style.height = H + 'px'; clone.style.position = 'relative';
    const xhtml = new XMLSerializer().serializeToString(clone);
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '"><foreignObject x="0" y="0" width="100%" height="100%">' +
      '<div xmlns="http://www.w3.org/1999/xhtml" style="width:' + W + 'px;height:' + H + 'px;position:relative;overflow:hidden"><style>' + cssText().replace(/<\/style/gi, '') + '</style>' + xhtml + '</div></foreignObject></svg>';
    return new Promise(res => {
      const img = new Image();
      const fallback = () => {
        const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
        g.fillStyle = '#1d5aa8'; g.fillRect(0, 0, W, H);
        const wi = new Image(); const bg = (sys.wallEl.style.backgroundImage || '').replace(/^url\("?|"?\)$/g, '');
        wi.onload = () => { g.drawImage(wi, 0, 0, W, H); drawWins(g); res(c); }; wi.onerror = () => { drawWins(g); res(c); };
        if (bg && bg !== 'none') wi.src = bg; else { drawWins(g); res(c); }
      };
      function drawWins(g) {
        sys.wm.list().filter(w => w.state !== 'min').sort((a, b) => (+a.el.style.zIndex) - (+b.el.style.zIndex)).forEach(w => {
          const r = w.rect; g.fillStyle = 'rgba(160,200,240,.85)'; g.fillRect(r.x, r.y, r.w, r.h); g.fillStyle = '#fff'; g.fillRect(r.x + 8, r.y + 30, r.w - 16, r.h - 38);
          g.fillStyle = '#000'; g.font = '12px "Microsoft YaHei"'; g.fillText(w.title, r.x + 12, r.y + 19);
        });
        g.fillStyle = 'rgba(20,35,55,.85)'; g.fillRect(0, H - 40, W, 40);
      }
      img.onload = () => {
        const c = document.createElement('canvas'); c.width = W; c.height = H;
        try { c.getContext('2d').drawImage(img, 0, 0); c.toDataURL(); res(c); } catch (e) { fallback(); }
      };
      img.onerror = fallback;
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    });
  };

  const SCISSORS = '<svg width="16" height="16" viewBox="0 0 16 16"><path d="M5 2l6 9M11 2L5 11" stroke="#666" stroke-width="1.5"/><circle cx="4.5" cy="12.5" r="2.5" fill="none" stroke="#d0201a" stroke-width="1.6"/><circle cx="11.5" cy="12.5" r="2.5" fill="none" stroke="#d0201a" stroke-width="1.6"/></svg>';
  const MODES = [['free', '任意格式截图(F)'], ['rect', '矩形截图(R)'], ['win', '窗口截图(W)'], ['full', '全屏幕截图(S)']];

  function render(body, api) {
    const { sys, win } = api;
    let mode = sys.store.get('snip.mode', 'rect');
    body.innerHTML = '<div class="sn w7ui"><div class="sn-tb"><span class="ex-cb sn-new">' + SCISSORS + '新建(N) <i class="dd"></i></span><span class="ex-cb sn-cancel" style="opacity:.45;pointer-events:none" aria-disabled="true">取消(C)</span></div>' +
      '<div class="sn-msg">' + NS.icon('snip', 32) + '<span>拖动光标围绕您要捕获的区域。<br>单击「新建」按钮旁边的箭头可以选择截图类型。</span></div></div>';
    const q = s => body.querySelector(s);
    q('.sn-new').onclick = e => { if (e.target.closest('.dd')) sys.ui.menu(MODES.map(m => ({ label: m[1], radio: true, checked: mode === m[0], action: () => { mode = m[0]; sys.store.set('snip.mode', mode); start(); } })), { anchor: q('.sn-new') }); else start(); };
    q('.sn-cancel').onclick = () => {};
    function start() {
      win.el.style.visibility = 'hidden';
      setTimeout(() => NS.snapshot(sys).then(shot => { win.el.style.visibility = ''; capture(shot); }), 60);
    }
    function capture(shot) {
      if (mode === 'full') { finish(shot, { x: 0, y: 0, w: shot.width, h: shot.height }); return; }
      const W = shot.width, H = shot.height;
      const ov = h('<div class="w7-snipov"><canvas></canvas><div class="sn-hint">' + (mode === 'win' ? '单击要捕获的窗口' : '拖动以选择截图区域，按 Esc 取消') + '</div></div>');
      sys.root.appendChild(ov);
      const c = ov.querySelector('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
      const base = () => { g.drawImage(shot, 0, 0); g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(0, 0, W, H); };
      base();
      const pt = e => sys.ui.local(e.clientX, e.clientY);
      let a = null, pts = [], hover = null;
      const end = () => { ov.remove(); document.removeEventListener('keydown', key, true); };
      const key = e => { if (e.key === 'Escape') { e.stopPropagation(); end(); } };
      document.addEventListener('keydown', key, true);
      ov.addEventListener('pointermove', e => {
        const p = pt(e);
        if (mode === 'win') {
          hover = sys.wm.list().filter(w => w !== win && w.state !== 'min').sort((x, y) => (+y.el.style.zIndex) - (+x.el.style.zIndex)).find(w => p.x >= w.rect.x && p.y >= w.rect.y && p.x <= w.rect.x + w.rect.w && p.y <= w.rect.y + w.rect.h);
          base(); if (hover) { const r = hover.rect; g.drawImage(shot, r.x, r.y, r.w, r.h, r.x, r.y, r.w, r.h); g.strokeStyle = '#e00'; g.lineWidth = 3; g.strokeRect(r.x, r.y, r.w, r.h); }
          return;
        }
        if (!a) return;
        base();
        if (mode === 'rect') { const r = { x: Math.min(a.x, p.x), y: Math.min(a.y, p.y), w: Math.abs(p.x - a.x), h: Math.abs(p.y - a.y) }; g.drawImage(shot, r.x, r.y, Math.max(1, r.w), Math.max(1, r.h), r.x, r.y, Math.max(1, r.w), Math.max(1, r.h)); g.strokeStyle = '#e00'; g.lineWidth = 1; g.strokeRect(r.x + .5, r.y + .5, r.w, r.h); }
        else { pts.push(p); g.strokeStyle = '#e00'; g.lineWidth = 2; g.beginPath(); pts.forEach((q2, i) => i ? g.lineTo(q2.x, q2.y) : g.moveTo(q2.x, q2.y)); g.stroke(); }
      });
      ov.addEventListener('pointerdown', e => {
        const p = pt(e);
        if (mode === 'win') { if (hover) { end(); finish(shot, hover.rect); } return; }
        a = p; pts = [p]; ov.setPointerCapture(e.pointerId);
      });
      ov.addEventListener('pointerup', e => {
        if (!a || mode === 'win') return;
        const p = pt(e); end();
        if (mode === 'rect') { const r = { x: Math.min(a.x, p.x), y: Math.min(a.y, p.y), w: Math.abs(p.x - a.x), h: Math.abs(p.y - a.y) }; if (r.w > 3 && r.h > 3) finish(shot, r); }
        else if (pts.length > 4) {
          const xs = pts.map(q2 => q2.x), ys = pts.map(q2 => q2.y);
          const r = { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) };
          finish(shot, r, pts);
        }
      });
    }
    function finish(shot, r, poly) {
      const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(r.w)); c.height = Math.max(1, Math.round(r.h));
      const g = c.getContext('2d');
      if (poly) { g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.beginPath(); poly.forEach((p, i) => i ? g.lineTo(p.x - r.x, p.y - r.y) : g.moveTo(p.x - r.x, p.y - r.y)); g.closePath(); g.clip(); }
      g.drawImage(shot, r.x, r.y, r.w, r.h, 0, 0, c.width, c.height);
      editor(c);
    }
    function editor(c) {
      win.setRect({ w: Math.max(420, Math.min(sys.bounds().w - 40, c.width + 40)), h: Math.max(260, Math.min(sys.bounds().h - 40, c.height + 130)) });
      win.setTitle('截图工具');
      let pen = '#e00000', tool = 'pen';
      body.innerHTML = '<div class="sn sn-ed w7ui"><div class="sn-mb"></div><div class="sn-tb"><span class="ex-cb sn-new">' + SCISSORS + '新建截图(N)</span><span class="ex-cb" data-a="save">' + NS.icon('file-img', 16) + '</span><span class="ex-cb" data-a="copy">' + NS.icon('docs', 16) + '</span><span class="sn-sep"></span>' +
        '<span class="ex-cb on" data-t="pen" data-tip="笔">✒ 笔 <i class="dd"></i></span><span class="ex-cb" data-t="hl" data-tip="荧光笔"><b style="background:#ff0;padding:0 4px">荧光笔</b></span><span class="ex-cb" data-t="er" data-tip="橡皮擦">⌫ 橡皮擦</span></div><div class="sn-area"><canvas></canvas></div></div>';
      const area = body.querySelector('.sn-area canvas');
      area.width = c.width; area.height = c.height; const g = area.getContext('2d'); g.drawImage(c, 0, 0);
      const orig = g.getImageData(0, 0, c.width, c.height);
      let last = null;
      const p = e => { const rr = area.getBoundingClientRect(); return { x: (e.clientX - rr.left) / rr.width * area.width, y: (e.clientY - rr.top) / rr.height * area.height }; };
      area.addEventListener('pointerdown', e => { last = p(e); area.setPointerCapture(e.pointerId); });
      area.addEventListener('pointermove', e => {
        if (!last) return; const q2 = p(e);
        if (tool === 'er') { const s = 14; const im = orig; g.putImageData(im, 0, 0, q2.x - s, q2.y - s, s * 2, s * 2); }
        else { g.save(); g.globalCompositeOperation = tool === 'hl' ? 'multiply' : 'source-over'; g.strokeStyle = tool === 'hl' ? 'rgba(255,255,0,.6)' : pen; g.lineWidth = tool === 'hl' ? 14 : 2; g.lineCap = 'round'; g.beginPath(); g.moveTo(last.x, last.y); g.lineTo(q2.x, q2.y); g.stroke(); g.restore(); }
        last = q2;
      });
      area.addEventListener('pointerup', () => { last = null; });
      const save = () => sys.ui.fileDialog({ mode: 'save', title: '另存为', owner: win, dir: sys.F.P.pics, name: '截图.png', filters: [{ name: '可移植网络图形文件 (PNG) (*.png)', ext: ['png'] }, { name: 'JPEG 文件 (*.jpg)', ext: ['jpg'] }] })
        .then(path => { if (path) sys.fs.write(path, area.toDataURL(/\.jpe?g$/i.test(path) ? 'image/jpeg' : 'image/png'), { mime: 'image/png' }); });
      body.querySelector('.sn-tb').addEventListener('click', e => {
        const t = e.target.closest('[data-t]');
        if (t) { tool = t.getAttribute('data-t'); body.querySelectorAll('[data-t]').forEach(x => x.classList.toggle('on', x === t)); if (tool === 'pen' && e.target.closest('.dd')) sys.ui.menu([['#e00000', '红笔'], ['#1e5aa8', '蓝笔'], ['#000000', '黑笔']].map(x => ({ label: x[1], radio: true, checked: pen === x[0], action: () => { pen = x[0]; } })), { anchor: t }); return; }
        const a = e.target.closest('[data-a]'); if (a && a.getAttribute('data-a') === 'save') save();
        if (a && a.getAttribute('data-a') === 'copy') { try { area.toBlob(b => navigator.clipboard.write([new ClipboardItem({ 'image/png': b })])); } catch (er) {} sys.balloon('截图工具', '截图已复制到剪贴板。', 'snip'); }
        if (e.target.closest('.sn-new')) start();
      });
      api.menubar([
        { label: '文件(F)', items: () => [{ label: '新建截图(N)', key: 'Ctrl+N', action: start }, { label: '另存为(A)...', key: 'Ctrl+S', action: save }, '-', { label: '退出(X)', action: () => win.close() }] },
        { label: '编辑(E)', items: () => [{ label: '复制(C)', key: 'Ctrl+C' }] },
        { label: '工具(T)', items: () => [{ label: '笔(P)', action: () => { tool = 'pen'; } }, { label: '荧光笔(H)', action: () => { tool = 'hl'; } }, { label: '橡皮擦(E)', action: () => { tool = 'er'; } }] },
        { label: '帮助(H)', items: () => [{ label: '关于截图工具(A)', action: () => sys.launch('winver', { app: '截图工具', owner: win }) }] }
      ], body.querySelector('.sn-mb'));
      win.opts.onClose = () => { api.msg({ title: '截图工具', text: '是否要将更改保存到截图？', buttons: ['是(Y)', '否(N)', '取消'] }).then(r => { if (r === '是(Y)') save().then(() => win.close(true)); else if (r === '否(N)') win.close(true); }); return false; };
    }
    if (api.args.auto) setTimeout(start, 300);
  }

  NS.defineApp({ id: 'snip', name: '截图工具', icon: 'snip', exe: 'snippingtool', menu: '附件', keywords: 'snipping tool 截图 截屏', w: 440, h: 180, minW: 360, minH: 160, maximizable: true, render });
})();
