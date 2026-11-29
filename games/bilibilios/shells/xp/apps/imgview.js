/* ===========================================================
   OSSim · Windows XP —— Windows 图片和传真查看器
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.xp = OSSim.ns.xp || {};
  NS.apps = NS.apps || {};
  const { q, qa, esc } = OSSim.u;
  const IMG_RE = /^(png|jpe?g|gif|bmp|svg|webp|ico)$/;

  /* 圆形工具按钮的小图形 */
  const G = {
    prev: '<path d="M11 4L5 9L11 14Z" fill="#fff"/>', next: '<path d="M7 4L13 9L7 14Z" fill="#fff"/>',
    fit: '<rect x="4" y="4" width="10" height="10" fill="none" stroke="#fff" stroke-width="1.6"/><path d="M6 9H12M9 6V12" stroke="#fff" stroke-width="1.2"/>',
    actual: '<rect x="4" y="4" width="10" height="10" fill="none" stroke="#fff" stroke-width="1.6"/><text x="9" y="12.5" font-size="7" font-family="Arial" font-weight="bold" fill="#fff" text-anchor="middle">1:1</text>',
    show: '<rect x="3" y="5" width="12" height="8" fill="none" stroke="#fff" stroke-width="1.5"/><path d="M8 7L11 9L8 11Z" fill="#fff"/>',
    zin: '<circle cx="8" cy="8" r="4.2" fill="none" stroke="#fff" stroke-width="1.6"/><path d="M11 11L14.5 14.5" stroke="#fff" stroke-width="2"/><path d="M6 8H10M8 6V10" stroke="#fff" stroke-width="1.3"/>',
    zout: '<circle cx="8" cy="8" r="4.2" fill="none" stroke="#fff" stroke-width="1.6"/><path d="M11 11L14.5 14.5" stroke="#fff" stroke-width="2"/><path d="M6 8H10" stroke="#fff" stroke-width="1.3"/>',
    rcw: '<path d="M5 12A5 5 0 1 1 13 9" fill="none" stroke="#fff" stroke-width="1.6"/><path d="M11 9H15L13 12Z" fill="#fff"/>',
    rccw: '<path d="M13 12A5 5 0 1 0 5 9" fill="none" stroke="#fff" stroke-width="1.6"/><path d="M7 9H3L5 12Z" fill="#fff"/>',
    del: '<path d="M5 5L13 13M13 5L5 13" stroke="#fff" stroke-width="2.2"/>',
    print: '<rect x="4" y="8" width="10" height="5" fill="#fff"/><rect x="6" y="4" width="6" height="4" fill="none" stroke="#fff"/>',
    copy: '<rect x="3.5" y="5.5" width="7" height="8" fill="none" stroke="#fff"/><rect x="7.5" y="3.5" width="7" height="8" fill="#fff"/>',
    edit: '<path d="M4 14L5 11L12 4L14 6L7 13Z" fill="#fff"/>',
    help: '<text x="9" y="13.5" font-size="12" font-family="Arial" font-weight="bold" fill="#fff" text-anchor="middle">?</text>'
  };
  const BTN = [['prev', '上一个图像 (左箭头)', 'g'], ['next', '下一个图像 (右箭头)', 'g'], '|', ['fit', '最适合 (Ctrl+B)', 'b'], ['actual', '实际大小 (Ctrl+A)', 'b'], ['show', '开始幻灯片 (F11)', 'b'], '|', ['zin', '放大 (+)', 'b'], ['zout', '缩小 (-)', 'b'], '|', ['rcw', '顺时针旋转 (Ctrl+K)', 'b'], ['rccw', '逆时针旋转 (Ctrl+L)', 'b'], '|', ['del', '删除 (Del)', 'r'], ['print', '打印 (Ctrl+P)', 'b'], ['copy', '复制到 (Ctrl+S)', 'b'], ['edit', '关闭并用画图编辑 (Ctrl+E)', 'b'], '|', ['help', '帮助 (F1)', 'b']];

  NS.apps.imgview = {
    id: 'imgview', name: 'Windows 图片和传真查看器', icon: 'imgviewer', exe: 'rundll32.exe', mem: 5, w: 700, h: 540, minW: 420, minH: 320,
    title: (a, S) => (a.path ? S.displayName(a.path) + ' - ' : '') + 'Windows 图片和传真查看器',
    render(body, api) {
      const S = api.S, fs = api.fs;
      let path = api.args.path || null, files = [], zoom = 0, rot = 0, show = null;
      body.innerHTML = '<div class="iv"><div class="iv-stage"><img class="iv-img" alt="" draggable="false"><div class="iv-empty">没有可预览的图像</div></div>' +
        '<div class="iv-bar">' + BTN.map(b => b === '|' ? '<i class="iv-sep"></i>' : '<button class="iv-b ' + b[2] + '" data-b="' + b[0] + '"><svg viewBox="0 0 18 18" width="18" height="18">' + G[b[0]] + '</svg></button>').join('') + '</div></div>';
      qa('.iv-b', body).forEach(b => api.tip(b, BTN.find(x => x[0] === b.getAttribute('data-b'))[1]));
      const img = q('.iv-img', body), stage = q('.iv-stage', body);
      function list() { if (!path) return []; try { return fs.list(fs.dirname(path)).filter(s => !s.isDir && IMG_RE.test(s.ext)).map(s => s.path); } catch (e) { return [path]; } }
      function load(p) {
        path = p; zoom = 0; rot = 0;
        const url = p ? S.imageUrl(p) : null;
        q('.iv-empty', body).style.display = url ? 'none' : '';
        img.style.display = url ? '' : 'none';
        if (url) { img.src = url; img.onload = layout; }
        api.setTitle((p ? S.displayName(p) + ' - ' : '') + 'Windows 图片和传真查看器');
        files = list();
      }
      function layout() {
        const W = stage.clientWidth - 20, H = stage.clientHeight - 20;
        const iw = img.naturalWidth || 300, ih = img.naturalHeight || 200;
        const swap = rot % 180 !== 0;
        const fit = Math.min(1, W / (swap ? ih : iw), H / (swap ? iw : ih));
        const z = zoom || fit;
        img.style.width = iw * z + 'px'; img.style.height = ih * z + 'px';
        img.style.transform = 'rotate(' + rot + 'deg)';
      }
      function step(d) { if (!files.length) return; const i = files.findIndex(f => f.toLowerCase() === (path || '').toLowerCase()); load(files[(i + d + files.length) % files.length]); }
      function slideshow() {
        if (show) return;
        show = document.createElement('div'); show.className = 'iv-show'; show.innerHTML = '<img>'; S.root.appendChild(show);
        let i = Math.max(0, files.findIndex(f => f === path));
        const paint = () => { q('img', show).src = S.imageUrl(files[i]) || ''; };
        paint();
        const t = setInterval(() => { i = (i + 1) % files.length; paint(); }, 4000);
        const end = () => { clearInterval(t); if (show) show.remove(); show = null; document.removeEventListener('keydown', key, true); };
        const key = e => { e.preventDefault(); e.stopPropagation(); if (e.key === 'ArrowRight') { i = (i + 1) % files.length; paint(); } else if (e.key === 'ArrowLeft') { i = (i - 1 + files.length) % files.length; paint(); } else end(); };
        show.addEventListener('pointerdown', end); document.addEventListener('keydown', key, true);
        api.cleanup(end);
      }
      async function act(k) {
        if (k === 'prev') step(-1); else if (k === 'next') step(1);
        else if (k === 'fit') { zoom = 0; layout(); } else if (k === 'actual') { zoom = 1; layout(); }
        else if (k === 'zin') { zoom = Math.min(16, (zoom || parseFloat(img.style.width) / (img.naturalWidth || 1)) * 1.25); layout(); }
        else if (k === 'zout') { zoom = Math.max(0.05, (zoom || parseFloat(img.style.width) / (img.naturalWidth || 1)) / 1.25); layout(); }
        else if (k === 'rcw') { rot = (rot + 90) % 360; layout(); } else if (k === 'rccw') { rot = (rot + 270) % 360; layout(); }
        else if (k === 'show') slideshow();
        else if (k === 'del') { if (path && await S.deleteFiles([path], { owner: api.win })) { const old = files; const i = old.indexOf(path); files = list(); load(files.length ? files[Math.min(i, files.length - 1)] : null); } }
        else if (k === 'print') api.msgbox({ icon: 'warning', text: '没有安装打印机。' });
        else if (k === 'copy') { if (!path) return; const p = await api.fileDialog({ mode: 'save', title: '复制到', dir: S.paths.pics, name: fs.basename(path), filters: [{ label: '所有图片', ext: ['*'] }] }); if (p) fs.cp(path, p, { overwrite: true }); }
        else if (k === 'edit') { if (path) { S.launch('paint', { path }); api.close(); } }
        else if (k === 'help') S.launch('help', { topic: 'media' });
      }
      q('.iv-bar', body).addEventListener('click', e => { const b = e.target.closest('.iv-b'); if (b) act(b.getAttribute('data-b')); });
      api.listen(body, 'keydown', e => {
        const m = { ArrowLeft: 'prev', ArrowRight: 'next', Delete: 'del', '+': 'zin', '=': 'zin', '-': 'zout', F11: 'show' }[e.key];
        if (m) { e.preventDefault(); act(m); }
        else if (e.ctrlKey && /^[kK]$/.test(e.key)) { e.preventDefault(); act('rcw'); } else if (e.ctrlKey && /^[lL]$/.test(e.key)) { e.preventDefault(); act('rccw'); }
        else if (e.ctrlKey && /^[bB]$/.test(e.key)) { e.preventDefault(); act('fit'); } else if (e.ctrlKey && /^[eE]$/.test(e.key)) { e.preventDefault(); act('edit'); }
      });
      body.tabIndex = -1;
      api.win.on('resize', () => setTimeout(layout, 0));
      api.win.data.reuse = a => { if (a.path) load(a.path); if (a.slideshow) slideshow(); };
      load(path);
      if (api.args.slideshow) setTimeout(slideshow, 50);
    }
  };
})();
