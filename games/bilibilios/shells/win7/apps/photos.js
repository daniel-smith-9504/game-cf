/* ===========================================================
   Win7 · Windows 照片查看器（缩放、实际大小、上/下一张、幻灯片、旋转、删除）
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.win7;
  const S = (w, hh, b) => '<svg width="' + w + '" height="' + hh + '" viewBox="0 0 ' + w + ' ' + hh + '">' + b + '</svg>';
  const G = {
    zoom: S(18, 18, '<circle cx="7.5" cy="7.5" r="5" fill="#e8f3ff" stroke="#2f5d94" stroke-width="1.8"/><path d="M11 11l5 5" stroke="#2b3540" stroke-width="2.6" stroke-linecap="round"/>'),
    fit: S(18, 18, '<rect x="2" y="3" width="14" height="12" fill="#fff" stroke="#2f5d94" stroke-width="1.4"/><text x="9" y="12.5" font-size="7" text-anchor="middle" font-family="Arial" fill="#2f5d94">1:1</text>'),
    prev: S(16, 16, '<path d="M10 3L5 8l5 5" stroke="#fff" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'),
    rotl: S(18, 18, '<path d="M5 6a6 6 0 1 1-1 6" stroke="#2f5d94" stroke-width="1.8" fill="none"/><path d="M1.5 3.5L5 7l1-5z" fill="#2f5d94"/>'),
    del: S(18, 18, '<path d="M4 4l10 10M14 4L4 14" stroke="#d0301c" stroke-width="2.8" stroke-linecap="round"/>')
  };
  function render(body, api) {
    const { sys, win, fs } = api;
    let path = api.args.path, list = [], idx = 0, zoom = 0, rot = 0, show = null;
    body.innerHTML = '<div class="pv"><div class="pv-tb"><span class="ex-cb" data-m="file">文件(F) <i class="dd"></i></span><span class="ex-cb" data-m="print">打印(P) <i class="dd"></i></span><span class="ex-cb" data-m="mail">电子邮件(E)</span><span class="ex-cb" data-m="burn">刻录(U) <i class="dd"></i></span><span class="ex-cb" data-m="open">打开(O) <i class="dd"></i></span><span class="pv-sp"></span><span class="ex-cb" data-m="help">' + NS.HELP_SVG + '</span></div>' +
      '<div class="pv-view"><img class="pv-img" alt=""><div class="pv-none">没有可显示的图片。</div></div>' +
      '<div class="pv-bar"><div class="pv-ctr"><button class="pb" data-a="zoom" data-tip="更改显示大小">' + G.zoom + '</button><button class="pb" data-a="fit" data-tip="实际大小">' + G.fit + '</button><span class="psep"></span>' +
      '<button class="pnav" data-a="prev" data-tip="上一个 (向左键)">' + G.prev + '</button><button class="pshow" data-a="show" data-tip="播放幻灯片 (F11)"></button><button class="pnav nx" data-a="next" data-tip="下一个 (向右键)">' + G.prev + '</button><span class="psep"></span>' +
      '<button class="pb" data-a="rotl" data-tip="逆时针旋转 (Ctrl+.)">' + G.rotl + '</button><button class="pb flip" data-a="rotr" data-tip="顺时针旋转 (Ctrl+,)">' + G.rotl + '</button><span class="psep"></span><button class="pb" data-a="del" data-tip="删除 (Del)">' + G.del + '</button></div></div></div>';
    const q = s => body.querySelector(s);
    const img = q('.pv-img'), view = q('.pv-view');
    function scan() {
      list = []; if (!path) return;
      try { list = fs.list(fs.dirname(path)).filter(s => /^(png|jpg|jpeg|gif|bmp|svg|webp)$/.test(s.ext)).map(s => s.path); } catch (e) {}
      idx = Math.max(0, list.findIndex(p => p.toLowerCase() === path.toLowerCase()));
    }
    function draw() {
      const p = list[idx];
      q('.pv-none').style.display = p ? 'none' : '';
      img.style.display = p ? '' : 'none';
      if (!p) { win.setTitle('Windows 照片查看器'); return; }
      let d = ''; try { d = fs.read(p); } catch (e) {}
      if (img.dataset.p !== p) { img.src = /^data:/.test(d) ? d : 'data:,'; img.dataset.p = p; }
      win.setTitle(fs.basename(p) + ' - Windows 照片查看器');
      layout();
    }
    function layout() {
      if (!img.naturalWidth) return;
      const vw = view.clientWidth - 20, vh = view.clientHeight - 20;
      const sw = rot % 180 ? img.naturalHeight : img.naturalWidth, sh = rot % 180 ? img.naturalWidth : img.naturalHeight;
      const fit = Math.min(1, vw / sw, vh / sh);
      const z = zoom || fit;
      img.style.width = img.naturalWidth * z + 'px'; img.style.height = img.naturalHeight * z + 'px';
      img.style.transform = 'translate(-50%,-50%) rotate(' + rot + 'deg)';
    }
    img.onload = layout;
    api.cleanup((() => { const ro = new ResizeObserver(layout); ro.observe(view); return () => ro.disconnect(); })());
    function go(d) { if (!list.length) return; idx = (idx + d + list.length) % list.length; rot = 0; zoom = 0; draw(); }
    function act(a, el) {
      if (a === 'prev') go(-1); else if (a === 'next') go(1);
      else if (a === 'rotl') { rot -= 90; layout(); } else if (a === 'rotr') { rot += 90; layout(); }
      else if (a === 'fit') { zoom = zoom ? 0 : 1; layout(); }
      else if (a === 'zoom') sys.ui.menu([['适应窗口', 0], ['25%', .25], ['50%', .5], ['100%', 1], ['200%', 2], ['400%', 4]].map(x => ({ label: x[0], radio: true, checked: zoom === x[1], action: () => { zoom = x[1]; layout(); } })), { anchor: el, side: 'top' });
      else if (a === 'show') slideshow();
      else if (a === 'del') { const p = list[idx]; if (!p) return; sys.deleteFiles([p], win).then(ok => { if (ok) { list.splice(idx, 1); if (idx >= list.length) idx = 0; draw(); } }); }
    }
    function rename() {
      const p = list[idx]; const st = p && fs.stat(p); if (!st) return;
      sys.ui.prompt({ title: '重命名', text: '键入新的文件名:', value: st.name, owner: win }).then(v => {
        v = (v || '').trim(); if (!v || v === st.name) return;
        if (/[\\/:*?"<>|]/.test(v)) { sys.ui.msgbox({ title: '重命名', icon: 'error', text: '文件名不能包含下列任何字符:\n\\ / : * ? " < > |', owner: win }); return; }
        const np = fs.norm(v, fs.dirname(p));
        if (fs.exists(np)) { sys.ui.msgbox({ title: '重命名', icon: 'warn', text: '此位置已经存在名称为“' + v + '”的文件。', owner: win }); return; }
        try { fs.mv(p, np); list[idx] = np; path = np; draw(); } catch (e) { sys.ui.msgbox({ title: '重命名', icon: 'error', text: String(e.message || e), owner: win }); }
      });
    }
    body.addEventListener('click', e => {
      const b = e.target.closest('[data-a]'); if (b) { act(b.getAttribute('data-a'), b); return; }
      const m = e.target.closest('[data-m]'); if (!m) return;
      const k = m.getAttribute('data-m');
      if (k === 'file') sys.ui.menu([{ label: '复制(C)', key: 'Ctrl+C', action: () => sys.setClip('copy', [list[idx]]) }, { label: '删除(D)', key: 'Del', action: () => act('del') }, { label: '重命名(R)', action: rename }, '-', { label: '属性(P)', action: () => sys.properties(list[idx]) }, '-', { label: '退出(X)', action: () => win.close() }], { anchor: m });
      else if (k === 'open') sys.ui.menu([{ label: '画图', icon: NS.icon('paint', 16), action: () => sys.launch('paint', { path: list[idx] }) }, { label: 'Windows Media Player', icon: NS.icon('wmp', 16), action: () => sys.launch('wmp') }, '-', { label: '设置为桌面背景', action: () => sys.applyTheme({ wall: list[idx], pos: 'fill', custom: true }) }], { anchor: m });
      else if (k === 'help') sys.launch('help');
      else api.msg({ icon: k === 'print' ? 'warn' : 'info', text: k === 'print' ? '未安装打印机。' : k === 'mail' ? '未配置电子邮件程序。' : '请将空白光盘插入驱动器 D:。' });
    });
    view.addEventListener('wheel', e => { e.preventDefault(); if (e.ctrlKey) { zoom = Math.max(0.1, Math.min(8, (zoom || parseFloat(img.style.width) / img.naturalWidth) * (e.deltaY < 0 ? 1.2 : 0.83))); layout(); } else go(e.deltaY > 0 ? 1 : -1); }, { passive: false });
    view.addEventListener('dblclick', () => win.toggleMax());
    function slideshow() {
      if (!list.length) return;
      show = OSSim.u.h('<div class="pv-show"><img><div class="pv-sbar"><button data-s="prev">◀</button><button data-s="pause">❚❚</button><button data-s="next">▶</button><button data-s="exit">退出</button></div></div>');
      sys.root.appendChild(show);
      const im = show.querySelector('img');
      let i = idx, paused = false;
      const paint = () => { im.style.opacity = 0; setTimeout(() => { try { im.src = fs.read(list[i]); } catch (e) {} im.style.opacity = 1; }, 300); };
      paint();
      const t = setInterval(() => { if (!paused) { i = (i + 1) % list.length; paint(); } }, 3500);
      const exit = () => { clearInterval(t); show.remove(); show = null; document.removeEventListener('keydown', key, true); };
      const key = e => { e.preventDefault(); e.stopPropagation(); if (e.key === 'Escape') exit(); if (e.key === 'ArrowRight') { i = (i + 1) % list.length; paint(); } if (e.key === 'ArrowLeft') { i = (i - 1 + list.length) % list.length; paint(); } if (e.key === ' ') paused = !paused; };
      document.addEventListener('keydown', key, true);
      show.addEventListener('click', e => { const b = e.target.closest('[data-s]'); if (!b) { exit(); return; } const s = b.getAttribute('data-s'); if (s === 'exit') exit(); else if (s === 'pause') paused = !paused; else { i = (i + (s === 'next' ? 1 : -1) + list.length) % list.length; paint(); } });
      win.on('close', () => { if (show) exit(); });
    }
    body.tabIndex = 0;
    body.addEventListener('keydown', e => {
      if (e.key === 'ArrowRight') go(1); else if (e.key === 'ArrowLeft') go(-1); else if (e.key === 'Delete') act('del'); else if (e.key === 'F11') { e.preventDefault(); slideshow(); }
      else if (e.ctrlKey && e.key === '.') act('rotr'); else if (e.ctrlKey && e.key === ',') act('rotl');
    });
    api.fsOn(() => { if (path && !list.some(p => fs.exists(p))) { scan(); draw(); } });
    scan(); draw();
    if (api.args.slideshow) setTimeout(slideshow, 100);
    setTimeout(() => body.focus(), 50);
  }
  NS.defineApp({ id: 'photos', name: 'Windows 照片查看器', icon: 'photos', keywords: '照片 图片 查看器 photo viewer', w: 820, h: 600, minW: 400, minH: 300, render, title: a => (a.path ? String(a.path).split('\\').pop() + ' - ' : '') + 'Windows 照片查看器' });
})();
