/* OSSim · Ubuntu —— 图像查看器（Loupe 46）：浏览同目录图片、缩放/平移、旋转、属性侧栏、设为背景、移到回收站 */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  const NS = OSSim.ns.ubuntu;
  const { q, esc } = OSSim.u;
  const ui = NS.ui;

  NS.defineApp({
    id: 'image-viewer', name: '图像查看器', icon: 'image-viewer', desc: '查看图像', keywords: ['image', 'photo', 'picture', 'viewer', 'loupe', 'eog', '图片', '照片', 'tuxiang'],
    w: 900, h: 640, minW: 400, minH: 300, winCls: 'ub-iv-win ub-hb-flat',
    render(body, api, opts) {
      const S = api.S, fs = api.fs;
      opts = opts || {};
      let list = [], idx = -1, zoom = 0, rot = 0, tx = 0, ty = 0, info = false;
      api.hb.end.innerHTML = '<button class="ub-btn flat ub-hb-btn" data-a="info" title="图像属性">' + ui.ic('help-about') + '</button><button class="ub-btn flat ub-hb-btn" data-a="menu" title="主菜单">' + ui.ic('open-menu') + '</button>';
      body.innerHTML = '<div class="ub-iv"><div class="ub-iv-stage"><img class="ub-iv-img" draggable="false"></div>' +
        '<button class="ub-iv-nav prev" data-a="prev">' + ui.ic('go-previous') + '</button><button class="ub-iv-nav next" data-a="next">' + ui.ic('go-next') + '</button>' +
        '<div class="ub-iv-osd"><button data-a="rotl" title="向左旋转">' + ui.ic('object-rotate-left') + '</button><span class="sep"></span><button data-a="zout" title="缩小">' + ui.ic('zoom-out') + '</button><button class="pct" data-a="fit" title="适应窗口"></button><button data-a="zin" title="放大">' + ui.ic('zoom-in') + '</button><span class="sep"></span><button data-a="full" title="全屏">' + ui.ic('view-fullscreen') + '</button></div>' +
        '<div class="ub-iv-info"></div>' +
        '<div class="ub-status-page ub-iv-empty"><img class="ub-sp-icon" src="' + ui.appIconUrl('image-viewer') + '"><div class="ub-sp-title">查看图像</div><div class="ub-sp-desc dim">拖放图像到这里</div><button class="ub-btn pill suggested" data-a="open" style="margin-top:14px">打开文件…</button></div></div>';
      const iv = q('.ub-iv', body), stage = q('.ub-iv-stage', body), img = q('.ub-iv-img', body), pct = q('.pct', body), infoEl = q('.ub-iv-info', body);
      let nat = { w: 1, h: 1 };
      function fitScale() {
        const r = stage.getBoundingClientRect(), sc = OSSim.screen.scale;
        const sw = r.width / sc - 40, sh = r.height / sc - 40;
        const iw = rot % 180 ? nat.h : nat.w, ih = rot % 180 ? nat.w : nat.h;
        return Math.min(1, sw / iw, sh / ih);
      }
      function apply() {
        const s = zoom || fitScale();
        img.style.width = nat.w + 'px'; img.style.height = nat.h + 'px';
        img.style.transform = 'translate(-50%,-50%) translate(' + tx + 'px,' + ty + 'px) rotate(' + rot + 'deg) scale(' + s + ')';
        pct.textContent = Math.round(s * 100) + '%';
        iv.classList.toggle('zoomed', !!zoom && zoom > fitScale());
      }
      function show(i) {
        if (!list.length) { iv.classList.add('empty'); api.setTitle('图像查看器'); return; }
        idx = (i + list.length) % list.length;
        const p = list[idx];
        let src = null, vb = null;
        try { const raw = fs.read(p); src = NS.imageSrc(raw); const m = /viewBox="\s*[-\d.]+[\s,]+[-\d.]+[\s,]+([\d.]+)[\s,]+([\d.]+)/.exec(String(raw).slice(0, 400)); if (m) vb = { w: +m[1], h: +m[2] }; if (/^@wallpaper:/.test(raw)) vb = { w: 1920, h: 1080 }; } catch (e) {}
        iv.classList.remove('empty');
        zoom = 0; rot = 0; tx = 0; ty = 0;
        img.onload = () => { nat = vb || { w: img.naturalWidth || 800, h: img.naturalHeight || 600 }; apply(); paintInfo(); };
        img.src = src || '';
        api.setTitle(fs.basename(p));
        iv.classList.toggle('single', list.length < 2);
        api.addRecent(p);
      }
      function loadPath(p) {
        const st = fs.stat(p);
        if (!st) return;
        const dir = fs.dirname(p);
        try { list = fs.list(dir).filter(s => /^image\//.test(s.mime)).map(s => s.path); } catch (e) { list = [p]; }
        if (!list.includes(p)) list.unshift(p);
        show(list.indexOf(p));
      }
      function paintInfo() {
        iv.classList.toggle('info', info);
        q('[data-a="info"]', api.hb.end).classList.toggle('checked', info);
        setTimeout(apply, 230);
        if (!info || idx < 0) return;
        const st = fs.stat(list[idx]); if (!st) return;
        const row = (t, v) => '<div class="ub-row property"><div class="ub-row-text"><div class="ub-row-title">' + t + '</div><div class="ub-row-sub">' + esc(v) + '</div></div></div>';
        infoEl.innerHTML = '<div class="ub-iv-info-h">图像属性</div><div class="ub-list">' + row('文件夹', fs.dirname(st.path).replace(NS.HOME, '~')) + row('文件名', st.name) + '</div><div class="ub-list">' + row('图像尺寸', nat.w + ' × ' + nat.h) + row('图像格式', st.ext.toUpperCase() || '图像') + row('文件大小', ui.fmtSize(st.size)) + '</div><div class="ub-list">' + row('修改时间', OSSim.u.fmtDate(new Date(st.mtime), 'YYYY年M月D日 HH:mm')) + '</div>';
      }
      function setZoom(z, cx, cy) {
        const old = zoom || fitScale();
        z = Math.max(.05, Math.min(16, z));
        if (cx != null) { tx = cx - (cx - tx) * z / old; ty = cy - (cy - ty) * z / old; }
        zoom = z;
        if (zoom <= fitScale()) { tx = 0; ty = 0; }
        apply();
      }
      function act(a) {
        if (a === 'prev') show(idx - 1);
        else if (a === 'next') show(idx + 1);
        else if (a === 'zin') setZoom((zoom || fitScale()) * 1.25);
        else if (a === 'zout') setZoom((zoom || fitScale()) / 1.25);
        else if (a === 'fit') { if (zoom) { zoom = 0; tx = ty = 0; apply(); } else setZoom(1); }
        else if (a === 'rotl') { rot = (rot + 270) % 360; apply(); }
        else if (a === 'rotr') { rot = (rot + 90) % 360; apply(); }
        else if (a === 'full') api.win.toggleMax();
        else if (a === 'info') { info = !info; paintInfo(); }
        else if (a === 'open') NS.fileChooser(api, { mode: 'open', title: '打开图像', dir: NS.HOME + '/图片', accept: s => /^image\//.test(s.mime) }).then(p => { if (p) loadPath(p); });
      }
      body.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) act(b.getAttribute('data-a')); });
      api.hb.el.addEventListener('click', e => {
        const b = e.target.closest('[data-a]'); if (!b) return;
        const a = b.getAttribute('data-a');
        if (a !== 'menu') return act(a);
        const cur = list[idx];
        api.menu([
          { label: '打开…', accel: 'Ctrl+O', action: () => act('open') },
          { label: '打开方式…', disabled: !cur, action: () => api.launch('firefox', { url: 'file://' + cur }) },
          { sep: true },
          { label: '编辑…', accel: 'Ctrl+E', disabled: !cur || !OSSim.imaging, action: () => editImg() },
          { label: '向右旋转', accel: 'Ctrl+R', disabled: !cur, action: () => act('rotr') },
          { label: '设为背景…', disabled: !cur, action: () => { S.setOpt('wallpaperFile', cur); api.toast('已设为背景'); } },
          { label: '复制', accel: 'Ctrl+C', disabled: !cur, action: () => { S.clip = { op: 'copy', paths: [cur] }; api.toast('已复制图像'); } },
          { label: '打印…', accel: 'Ctrl+P', disabled: !cur, action: () => api.toast('没有可用的打印机') },
          { label: '在文件中显示', disabled: !cur, action: () => api.launch('files', { path: fs.dirname(cur), select: cur }) },
          { label: '移到回收站', accel: 'Delete', disabled: !cur, action: trash },
          { sep: true },
          { label: '帮助', accel: 'F1', action: () => api.launch('help') },
          { label: '关于 图像查看器', action: () => api.alert({ title: '图像查看器', body: '46.2（BiliBiliOS 复刻）\n\n界面复刻学习作品，与 GNOME 项目及 Canonical 无关。' }) }
        ], { anchor: b, side: 'bottom', align: 'end', gap: 4 });
      });
      let edHost = null, ed = null;
      function closeEd() { if (ed) { ed.destroy(); ed = null; } if (edHost) { edHost.remove(); edHost = null; } }
      function editImg() {
        const cur = list[idx]; if (!cur || edHost) return;
        const raw = fs.read(cur), src = NS.imageSrc(raw);
        if (!src) return api.toast('此图像无法编辑');
        edHost = document.createElement('div');
        edHost.style.cssText = 'position:absolute;inset:0;z-index:20;background:#242424';
        body.style.position = 'relative'; body.appendChild(edHost);
        OSSim.imaging.mount(edHost, {
          src, name: fs.basename(cur), skin: 'gnome', dark: !!S.set.dark || true,
          onSave(data, o) {
            const png = /^data:image\/png/.test(data), ext = png ? 'png' : 'jpg';
            let p = cur;
            if (o && o.copy) {
              const base = fs.basename(cur).replace(/\.[^.]+$/, '');
              const n = fs.uniqueName(fs.dirname(cur), base + ' (编辑)', '.' + ext);
              p = fs.dirname(cur) + '/' + (/\.\w+$/.test(n) ? n : n + '.' + ext);
            }
            try { fs.write(p, data, { mime: png ? 'image/png' : 'image/jpeg' }); } catch (e) { return api.toast('保存失败'); }
            closeEd(); loadPath(p); api.toast(o && o.copy ? '已保存副本' : '已保存');
          },
          onCancel: closeEd
        }).then(e => { if (!edHost) e.destroy(); else ed = e; }).catch(e => { console.error(e); closeEd(); api.toast('编辑器加载失败'); });
      }
      api.cleanup(closeEd);
      function trash() {
        const cur = list[idx]; if (!cur) return;
        S.trash([cur]); S.emit('trash');
        list.splice(idx, 1);
        api.toast('图像已移到回收站', { action: '撤销', onAction: () => { const n = fs.list(S.trashDir, null, { hidden: true }).slice(-1)[0]; n && S.restoreTrash(n.name); loadPath(cur); } });
        if (list.length) show(Math.min(idx, list.length - 1)); else { idx = -1; img.src = ''; iv.classList.add('empty'); api.setTitle('图像查看器'); }
      }
      stage.addEventListener('wheel', e => {
        e.preventDefault();
        const r = stage.getBoundingClientRect(), sc = OSSim.screen.scale;
        const cx = (e.clientX - r.left) / sc - r.width / sc / 2, cy = (e.clientY - r.top) / sc - r.height / sc / 2;
        setZoom((zoom || fitScale()) * (e.deltaY < 0 ? 1.15 : 1 / 1.15), cx, cy);
      }, { passive: false });
      stage.addEventListener('dblclick', () => act('fit'));
      stage.addEventListener('pointerdown', e => {
        if (!iv.classList.contains('zoomed')) return;
        const sx = e.clientX, sy = e.clientY, x0 = tx, y0 = ty, sc = OSSim.screen.scale;
        stage.classList.add('grab');
        const mv = ev => { tx = x0 + (ev.clientX - sx) / sc; ty = y0 + (ev.clientY - sy) / sc; apply(); };
        const up = () => { stage.classList.remove('grab'); window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); };
        window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
      });
      body.addEventListener('keydown', e => {
        const k = e.key;
        if (k === 'ArrowRight' || k === 'PageDown') act('next');
        else if (k === 'ArrowLeft' || k === 'PageUp') act('prev');
        else if (k === '+' || k === '=') act('zin');
        else if (k === '-') act('zout');
        else if (k === '0' || k === '1') act(k === '1' ? 'fit' : 'fit');
        else if (k === 'Delete') trash();
        else if (k === 'F11' || k === 'f') act('full');
        else if (e.ctrlKey && k.toLowerCase() === 'o') { e.preventDefault(); act('open'); }
        else if (e.ctrlKey && k.toLowerCase() === 'e') { e.preventDefault(); editImg(); }
        else if (e.ctrlKey && k.toLowerCase() === 'r') { e.preventDefault(); act(e.shiftKey ? 'rotl' : 'rotr'); }
      });
      body.tabIndex = 0;
      api.win.on('resize', () => apply());
      api.win.reopen = o => { if (o && o.path) loadPath(o.path); };
      api.on('wallpaper', () => {});
      if (opts.path) loadPath(opts.path); else { iv.classList.add('empty'); }
      setTimeout(() => body.focus({ preventScroll: true }), 60);
    }
  });
  NS.apps['image-viewer'].tabbed = true;
})();
