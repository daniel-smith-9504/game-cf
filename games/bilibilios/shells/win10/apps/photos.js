/* Win10 · 照片：图片文件夹集合 + 查看器（上一张/下一张、缩放、旋转、幻灯片、胶片条、右键菜单、删除、设为背景）
   编辑：共享图片编辑引擎 OSSim.imaging（skin 'win10'）；保存 = 覆盖原文件，保存副本 = 同目录"原名 (1).png"；也可用画图编辑 */
(function () {
  'use strict';
  const NS = OSSim.ns.win10;
  const { esc } = OSSim.u;
  const EXT = ['png', 'jpg', 'jpeg', 'gif', 'bmp', 'svg', 'webp'];
  const KEEP = ['png', 'jpg', 'jpeg', 'bmp', 'webp'];   // 能原样覆盖的格式；svg/gif 保存时另存为 .png
  NS.defineApp({
    id: 'photos', name: '照片', icon: 'photos', chrome: 'uwp', dark: true, keywords: 'photos 照片 图片 相册 编辑', w: 980, h: 640, minW: 480, minH: 360, title: '照片',
    reuse: (w, a) => w.api && w.api.view && a.path && w.api.view(a.path),
    render(body, api) {
      const { sys, fs, win } = api, F = sys.F;
      let files = [], cur = null, zoom = 1, rot = 0, slide = null, ed = null, edBox = null;
      body.innerHTML = '<div class="ph"><div class="ph-tb"></div><div class="ph-b"></div></div>';
      const root = body.querySelector('.ph'), tb = body.querySelector('.ph-tb'), bd = body.querySelector('.ph-b');
      const src = p => { const d = fs.read(p); return /^data:/.test(d) ? d : 'data:image/svg+xml;utf8,' + encodeURIComponent(d); };
      const B = (a, g, t, tip) => '<button data-a="' + a + '"' + (tip ? ' title="' + tip + '"' : '') + '>' + NS.g(g, 14) + (t ? ' ' + t : '') + '</button>';
      function scan() { files = []; fs.walk(F.P.pics, s => { if (!s.isDir && EXT.indexOf(s.ext) >= 0) files.push(s); }); files.sort((a, b) => b.mtime - a.mtime); }
      const idx = () => cur ? files.findIndex(f => f.path.toLowerCase() === cur.toLowerCase()) : -1;
      function grid() {
        cur = null; stopSlide(); scan(); win.setTitle('照片');
        tb.innerHTML = '<span class="ph-t">集合</span><span class="sp"></span>' + B('add', 'import', '导入');
        bd.innerHTML = files.length ? '<div class="ph-g">' + files.map(f => '<div class="ph-c" data-p="' + esc(f.path) + '" title="' + esc(f.name) + '"><img src="' + src(f.path) + '"></div>').join('') + '</div>' : '<div class="ph-e">“图片”文件夹中没有照片。</div>';
      }
      function view(p) {
        scan(); cur = fs.norm(p); zoom = 1; rot = 0;
        const i = idx();
        tb.innerHTML = B('back', 'back', '', '查看所有照片') + '<span class="ph-t">' + esc(fs.basename(cur)) + '</span><span class="sp"></span>' +
          B('zin', 'zoomin', '', '放大') + B('zout', 'zoomout', '', '缩小') + B('del', 'trash', '', '删除') + B('rot', 'rotate', '', '旋转 (Ctrl+R)') +
          B('crop', 'crop', '', '裁剪') + B('iedit', 'edit', '编辑和创建', '编辑 (Ctrl+E)') + B('slide', 'play', '幻灯片') + B('more', 'more', '', '查看更多');
        bd.innerHTML = '<div class="ph-v"><button class="ph-n l" data-a="prev"' + (i <= 0 ? ' disabled' : '') + '>' + NS.g('back', 18) + '</button><img class="ph-i" src="' + src(cur) + '"><button class="ph-n r" data-a="next"' + (i < 0 || i >= files.length - 1 ? ' disabled' : '') + '>' + NS.g('arrowr', 18) + '</button></div>' +
          '<div class="ph-fs">' + files.map((f, k) => '<div class="ph-ft' + (k === i ? ' on' : '') + '" data-p="' + esc(f.path) + '"><img src="' + src(f.path) + '"></div>').join('') + '</div>';
        const on = bd.querySelector('.ph-ft.on'); if (on) on.scrollIntoView({ block: 'nearest', inline: 'center' });
        win.setTitle(fs.basename(cur) + ' - 照片'); apply();
      }
      const apply = () => { const im = bd.querySelector('.ph-i'); if (im) im.style.transform = 'rotate(' + rot + 'deg) scale(' + zoom + ')'; };
      const step = d => { const i = idx(), n = files[(i + d + files.length) % files.length]; if (n) view(n.path); };
      const stopSlide = () => { clearInterval(slide); slide = null; };

      /* ---------- 编辑（共享图片编辑引擎） ---------- */
      function copyName(dir, base, ext) { let i = 1, n; do { n = base + ' (' + (i++) + ').' + ext; } while (fs.exists(fs.norm(n, dir))); return fs.norm(n, dir); }
      async function edit(p) {
        p = fs.norm(p || cur); if (!p || ed) return;
        stopSlide();
        const name = fs.basename(p), ext = F.ext(name), dir = fs.dirname(p);
        edBox = document.createElement('div'); edBox.className = 'ph-ed'; root.appendChild(edBox);
        win.setTitle(name + ' - 照片');
        const done = target => { if (ed) { try { ed.destroy(); } catch (e) {} } ed = null; if (edBox) edBox.remove(); edBox = null; view(target || p); };
        try {
          ed = await OSSim.imaging.mount(edBox, {
            src: src(p), name: KEEP.indexOf(ext) >= 0 ? name : F.stripExt(name) + '.png', skin: 'win10', dark: true,
            onSave(url, o) {
              const mime = (/^data:([^;,]+)/.exec(url) || [])[1] || 'image/png';
              const outExt = /jpe?g/.test(mime) ? (ext === 'jpeg' ? 'jpeg' : 'jpg') : (KEEP.indexOf(ext) >= 0 && !/jpe?g/.test(ext) ? ext : 'png');
              const target = !o.copy && KEEP.indexOf(ext) >= 0 ? p : copyName(dir, F.stripExt(name), outExt);
              fs.write(target, url, { mime });
              setTimeout(() => done(target), 700);
            },
            onCancel: () => done(p)
          });
        } catch (e) { done(p); api.msg({ icon: 'error', text: '无法打开编辑器：' + (e && e.message || e) }); }
      }
      const discard = async () => !ed || !ed.dirty() || (await sys.ui.msgbox({ owner: win, title: '照片', icon: 'warn', text: '是否放弃所做的编辑?', buttons: ['放弃', '取消'] })) === '放弃';
      win.opts.onClose = w => { if (!ed || !ed.dirty()) return true; discard().then(ok => { if (ok) { ed && ed.destroy(); ed = null; w.close(true); } }); return false; };
      api.cleanup(() => { stopSlide(); if (ed) try { ed.destroy(); } catch (e) {} ed = null; });

      async function del(p) {
        const r = await sys.ui.msgbox({ owner: win, title: '删除此文件?', icon: 'warn', text: '此文件将被移到回收站。', buttons: ['删除', '取消'] });
        if (r !== '删除') return;
        const wasCur = cur && p.toLowerCase() === cur.toLowerCase(); sys.bin.recycle([p]); scan();
        if (!cur) grid(); else if (wasCur) { files.length ? view(files[Math.min(files.length - 1, Math.max(0, idx()))].path) : grid(); } else view(cur);
      }
      const setWall = p => { sys.set({ wallType: 'pic', wallPath: p }); sys.notify({ title: '已设为桌面背景', body: fs.basename(p), app: 'photos' }); };
      function ctxItems(p) {
        return [
          { label: '编辑', key: 'Ctrl+E', action: () => edit(p) }, { label: '用画图编辑', action: () => sys.launch('paint', { path: p }) }, '-',
          ...(cur ? [{ label: '旋转', key: 'Ctrl+R', action: () => { rot = (rot + 90) % 360; apply(); } }, { label: '幻灯片放映', action: toggleSlide }, '-'] : [{ label: '打开', action: () => view(p) }, '-']),
          { label: '复制', action: () => sys.setClip('copy', [p]) },
          { label: '设置为桌面背景', action: () => setWall(p) },
          { label: '在资源管理器中显示', action: () => sys.launch('explorer', { path: fs.dirname(p) }) }, '-',
          { label: '删除', action: () => del(p) },
          { label: '文件信息', action: () => sys.properties ? sys.properties(p) : null }
        ];
      }
      function toggleSlide() {
        const a = tb.querySelector('[data-a="slide"]');
        if (slide) { stopSlide(); if (a) a.innerHTML = NS.g('play', 14) + ' 幻灯片'; }
        else { slide = setInterval(() => step(1), 2500); const b = tb.querySelector('[data-a="slide"]'); if (b) b.innerHTML = NS.g('play', 14) + ' 停止'; }
      }
      body.addEventListener('click', async e => {
        if (ed) return;
        const a = e.target.closest('[data-a]'), c = e.target.closest('.ph-c, .ph-ft'); if (c) return view(c.dataset.p); if (!a) return;
        const k = a.dataset.a;
        if (k === 'back') grid(); else if (k === 'prev') step(-1); else if (k === 'next') step(1); else if (k === 'zin') { zoom = Math.min(6, zoom * 1.25); apply(); } else if (k === 'zout') { zoom = Math.max(.2, zoom / 1.25); apply(); } else if (k === 'rot') { rot = (rot + 90) % 360; apply(); }
        else if (k === 'iedit') sys.ui.menu([{ label: '编辑', key: 'Ctrl+E', action: () => edit(cur) }, { label: '添加 3D 效果 / 绘图（用画图编辑）', action: () => sys.launch('paint', { path: cur }) }], { anchor: a, align: 'end' });
        else if (k === 'crop') edit(cur);
        else if (k === 'more') sys.ui.menu([{ label: '设置为桌面背景', action: () => setWall(cur) }, { label: '在资源管理器中显示', action: () => sys.launch('explorer', { path: fs.dirname(cur) }) }, { label: '文件信息', action: () => sys.properties && sys.properties(cur) }], { anchor: a, align: 'end' });
        else if (k === 'del') del(cur);
        else if (k === 'slide') toggleSlide();
        else if (k === 'add') { const p = await sys.ui.fileDialog({ owner: win, title: '导入', dir: F.P.desktop, filters: [{ name: '图片', ext: EXT }] }); if (p) { fs.cp(p, fs.norm(fs.basename(p), F.P.pics)); grid(); } }
      });
      body.addEventListener('contextmenu', e => {
        if (ed) return;
        const c = e.target.closest('.ph-c, .ph-ft'), im = e.target.closest('.ph-v');
        const p = c ? c.dataset.p : (im && cur); if (!p) return;
        e.preventDefault(); sys.ui.menu(ctxItems(p), sys.ui.local(e.clientX, e.clientY));
      });
      body.addEventListener('wheel', e => { if (cur && !ed && e.target.closest('.ph-v')) { zoom = Math.max(.2, Math.min(6, zoom * (e.deltaY < 0 ? 1.1 : .9))); apply(); } });
      win.el.tabIndex = 0;
      api.listen(win.el, 'keydown', e => {
        if (!cur || ed) return;
        if (e.key === 'ArrowLeft') step(-1); else if (e.key === 'ArrowRight') step(1); else if (e.key === 'Escape') grid();
        else if (e.ctrlKey && (e.key === 'e' || e.key === 'E')) { e.preventDefault(); edit(cur); }
        else if (e.ctrlKey && (e.key === 'r' || e.key === 'R')) { e.preventDefault(); rot = (rot + 90) % 360; apply(); }
        else if (e.key === 'Delete') del(cur);
      });
      api.view = p => { if (!ed) view(p); };
      api.fsOn(() => { if (!cur && !ed) grid(); });
      if (api.args.path) view(api.args.path); else grid();
    }
  });
})();
