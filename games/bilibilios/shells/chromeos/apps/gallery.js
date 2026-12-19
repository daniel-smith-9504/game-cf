/* ===========================================================
   ChromeOS · apps/gallery.js —— 图库：网格浏览、查看器（上一张/下一张、缩放、旋转）、视频/音频播放、
   幻灯片、信息、删除、设为壁纸
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.chromeos;
  const { h, q, qa, esc } = OSSim.u;
  const ic = (n, c) => NS.ic(n, c);

  NS.defineApp({
    id: 'gallery', name: '图库', w: 900, h: 620, minW: 480, minH: 380, single: true, keywords: ['gallery', 'photos', 'tuku', '图片', '照片', '视频', '播放'],
    reuse(win, o) { if (o.path && win.api.view) win.api.view(o.path); },
    render(body, api) {
      const S = api.S; let list = [], idx = -1, rot = 0, zoom = 1, slide = null, panX = 0, panY = 0;
      body.classList.add('cr-gallery');
      body.innerHTML = '<div class="ga-grid"></div><div class="ga-view" style="display:none"><div class="gv-top"><button class="cr-ib" data-a="back" title="返回">' + ic('arrow_back') + '</button><span class="gv-n"></span><span class="sp"></span><button class="cr-ib" data-a="info" title="信息">' + ic('info') + '</button><button class="cr-ib" data-a="wall" title="设为壁纸">' + ic('wallpaper') + '</button><button class="cr-ib" data-a="slide" title="幻灯片">' + ic('slideshow') + '</button><button class="cr-ib" data-a="del" title="删除">' + ic('delete') + '</button></div><div class="gv-stage"></div><button class="gv-nav l" data-a="prev">' + ic('chevron_left') + '</button><button class="gv-nav r" data-a="next">' + ic('chevron_right') + '</button><div class="gv-tool"><button class="cr-ib" data-a="zo" title="缩小">' + ic('zoom_out') + '</button><button class="cr-ib" data-a="zi" title="放大">' + ic('zoom_in') + '</button><button class="cr-ib" data-a="rl" title="向左旋转">' + ic('rotate_left') + '</button><button class="cr-ib" data-a="rr" title="向右旋转">' + ic('rotate_right') + '</button></div><div class="gv-info" style="display:none"></div></div>';
      const grid = q('.ga-grid', body), view = q('.ga-view', body), stage = q('.gv-stage', body), info = q('.gv-info', body);
      const isMedia = s => !s.isDir && /^(image|video|audio)\//.test(s.mime || '');
      function scan() { list = []; [S.paths.cam, S.paths.pics, S.paths.dl].forEach(d => { try { S.fs.list(d).forEach(s => { if (isMedia(s)) list.push(s); }); } catch (e) {} }); list.sort((a, b) => b.mtime - a.mtime); }
      function drawGrid() {
        scan();
        grid.innerHTML = list.length ? list.map((s, i) => { let d = ''; try { d = String(S.fs.read(s.path)); } catch (e) {} const im = /^data:image/.test(d);
          return '<div class="ga-it" data-i="' + i + '" title="' + esc(s.name) + '">' + (im ? '<img src="' + d + '">' : '<div class="ga-ph">' + ic(/video/.test(s.mime) ? 'movie' : 'audio_file') + '</div>') + (/video/.test(s.mime) ? '<span class="ga-b">' + ic('play_arrow.f') + '</span>' : '') + '</div>'; }).join('') : '<div class="cr-empty-page">' + ic('image') + '<div class="t">没有照片或视频</div><div class="d">用相机拍一张，或把图片放进“图片”文件夹。</div></div>';
      }
      function show(i) {
        if (!list.length) return; idx = (i + list.length) % list.length; rot = 0; zoom = 1; panX = panY = 0; const s = list[idx];
        view.style.display = ''; q('.gv-n', body).textContent = s.name + '  (' + (idx + 1) + '/' + list.length + ')'; let d = ''; try { d = String(S.fs.read(s.path)); } catch (e) {}
        d = /^(data|blob):/i.test(d) ? esc(d) : '';   // 网络策略：文件内容只当本地数据用，写着网址的"图片"不去加载
        stage.innerHTML = /^video/.test(s.mime) ? '<video controls autoplay src="' + d + '"></video>' : /^audio/.test(s.mime) ? '<div class="gv-aud">' + ic('audio_file.f') + '<audio controls autoplay src="' + d + '"></audio></div>' : '<img src="' + d + '" draggable="false">';
        q('.gv-tool', body).style.display = /^image/.test(s.mime) ? '' : 'none'; info.style.display = 'none'; apply(); api.setTitle(s.name + ' - 图库');
      }
      function apply() { const im = q('img', stage); if (im) im.style.transform = 'translate(' + panX + 'px,' + panY + 'px) rotate(' + rot + 'deg) scale(' + zoom + ')'; }
      function close() { stopSlide(); view.style.display = 'none'; stage.innerHTML = ''; api.setTitle('图库'); idx = -1; drawGrid(); }
      function stopSlide() { if (slide) { clearInterval(slide); slide = null; } }
      api.view = p => { scan(); const i = list.findIndex(s => s.path === p); if (i >= 0) show(i); else { drawGrid(); const st = S.fs.stat(p); if (st && isMedia(st)) { list.unshift(st); show(0); } } };
      grid.addEventListener('click', e => { const it = e.target.closest('.ga-it'); if (it) show(+it.getAttribute('data-i')); });
      grid.addEventListener('contextmenu', e => { const it = e.target.closest('.ga-it'); if (!it) return; e.preventDefault(); const s = list[+it.getAttribute('data-i')]; NS.ui.menu([{ label: '打开', icon: 'open_in_new', action: () => show(+it.getAttribute('data-i')) }, { label: '在文件中显示', icon: 'folder_open', action: () => S.launch('files', { path: S.fs.dirname(s.path) }) }, { label: '删除', icon: 'delete', danger: true, action: () => del(s) }], NS.ui.point(e)); });
      function del(s) { NS.ui.confirm('要删除“' + s.name + '”吗？', '文件将被永久删除。', '删除', { danger: true }).then(ok => { if (!ok) return; S.fs.rm(s.path); scan(); if (view.style.display !== 'none') { if (!list.length) close(); else show(Math.min(idx, list.length - 1)); } else drawGrid(); }); }
      view.addEventListener('click', e => {
        const b = e.target.closest('[data-a]'); if (!b) return; const a = b.getAttribute('data-a'), s = list[idx];
        if (a === 'back') close(); else if (a === 'prev') show(idx - 1); else if (a === 'next') show(idx + 1);
        else if (a === 'zi') { zoom = Math.min(6, zoom * 1.25); apply(); } else if (a === 'zo') { zoom = Math.max(0.2, zoom / 1.25); if (zoom <= 1) panX = panY = 0; apply(); }
        else if (a === 'rl') { rot -= 90; apply(); } else if (a === 'rr') { rot += 90; apply(); }
        else if (a === 'del') del(s);
        else if (a === 'wall') { if (!/^image/.test(s.mime)) { S.toast('只能把图片设为壁纸'); return; } S.setWallpaper('file:' + s.path); S.toast('已设为壁纸', { icon: 'wallpaper' }); }
        else if (a === 'info') { info.style.display = info.style.display === 'none' ? '' : 'none'; info.innerHTML = '<b>' + esc(s.name) + '</b><div>大小：' + OSSim.u.fmtBytes(s.size) + '</div><div>类型：' + esc(s.mime) + '</div><div>位置：' + esc(S.fs.dirname(s.path)) + '</div><div>修改时间：' + esc(OSSim.u.fmtDate(new Date(s.mtime), 'YYYY年M月D日 HH:mm')) + '</div>'; }
        else if (a === 'slide') { if (slide) { stopSlide(); S.toast('幻灯片已停止'); } else { S.toast('幻灯片播放中，再次点击停止'); slide = setInterval(() => show(idx + 1), 2500); } }
      });
      stage.addEventListener('wheel', e => { if (!q('img', stage)) return; e.preventDefault(); zoom = Math.max(0.2, Math.min(6, zoom * (e.deltaY < 0 ? 1.1 : 1 / 1.1))); apply(); }, { passive: false });
      OSSim.u.drag(stage, { threshold: 3, filter: e => zoom > 1 && !!e.target.closest('img'), move: (e, p) => { panX = (stage._px || 0) + p.dx; panY = (stage._py || 0) + p.dy; apply(); }, start: () => { stage._px = panX; stage._py = panY; } });
      S.ctx.listen(window, 'keydown', e => { if (!api.win.isActive || view.style.display === 'none') return; if (e.key === 'ArrowLeft') show(idx - 1); else if (e.key === 'ArrowRight') show(idx + 1); else if (e.key === 'Escape') close(); else if (e.key === 'Delete') del(list[idx]); });
      const off = S.fs.on('change', () => { if (view.style.display === 'none' && body.isConnected) drawGrid(); });
      api.onClose(() => { stopSlide(); off && off(); });
      drawGrid();
      if (api.opts.path) api.view(api.opts.path);
    }
  });
})();
