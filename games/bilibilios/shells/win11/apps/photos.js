/* Win11 · 照片：图库网格 + 查看器（缩放/旋转/上一张下一张/幻灯片/设为背景/删除/用画图编辑） */
(function () {
  'use strict';
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.win11 = OSSim.ns.win11 || {};
  const { esc } = OSSim.u;
  const IMG = /\.(png|jpe?g|gif|svg|webp|bmp|ico)$/i;

  NS.defineApp({
    id: 'photos', name: '照片', icon: 'photos', w: 960, h: 640, minW: 480, minH: 360, ctb: true, py: 'Z', keywords: 'photos 照片 图片 图库',
    render(body, api) {
      const sys = api.sys, fs = sys.fs;
      let list = [], idx = -1, zoom = 1, rot = 0, px = 0, py = 0, slide = null;
      const scan = () => { list = []; fs.walk(sys.F.P.pics, st => { if (!st.isDir && IMG.test(st.name)) list.push(st.path); }); };
      body.innerHTML = '<div class="ph"><div class="ph-top" data-wm-drag><b>照片</b><span class="ph-t"></span></div><div class="ph-grid"></div><div class="ph-view" style="display:none"><div class="ph-bar"><button class="w11-ib" data-a="back" data-tip="返回图库">' + NS.gl('back', 16) + '</button><span class="ph-n"></span><i></i>' +
        ['zin:zoom:放大', 'zout:zoom-out:缩小', 'rot:rotate:向右旋转', 'slide:play:幻灯片', 'wall:picture:设为桌面背景', 'iedit:edit:编辑图像 (Ctrl+E)', 'crop:crop:裁剪', 'edit:paint:用画图编辑', 'del:delete:删除'].map(s => { const a = s.split(':'); return '<button class="w11-ib" data-a="' + a[0] + '" data-tip="' + a[2] + '">' + NS.gl(a[1], 16) + '</button>'; }).join('') +
        '</div><div class="ph-stage"><button class="ph-nav l" data-a="prev">' + NS.gl('chev-l', 18) + '</button><img draggable="false"><button class="ph-nav r" data-a="next">' + NS.gl('chev-r', 18) + '</button></div></div></div>';
      const q = s => body.querySelector(s), img = q('.ph-stage img'), view = q('.ph-view'), grid = q('.ph-grid');
      function drawGrid() {
        scan(); q('.ph-t').textContent = list.length + ' 张照片';
        grid.innerHTML = list.length ? list.map((p, i) => { let d = ''; try { d = fs.read(p); } catch (e) {} return '<div class="pc" data-i="' + i + '" style="background-image:url(\'' + (/^data:/.test(d) ? d : '') + '\')" data-tip="' + esc(fs.basename(p)) + '"></div>'; }).join('') : '<div class="ph-empty">图片文件夹中还没有照片。<br>可用“画图”创建，或把图片文件放入“图片”文件夹。</div>';
      }
      function tf() { img.style.transform = 'translate(' + px + 'px,' + py + 'px) scale(' + zoom + ') rotate(' + rot + 'deg)'; }
      function show(i) {
        if (i < 0 || i >= list.length) return; idx = i; zoom = 1; rot = 0; px = py = 0;
        let d = ''; try { d = fs.read(list[i]); } catch (e) {} img.src = /^data:/.test(d) ? d : ''; tf();
        q('.ph-n').textContent = fs.basename(list[i]) + '  (' + (i + 1) + '/' + list.length + ')'; view.style.display = ''; grid.style.display = 'none'; api.setTitle(fs.basename(list[i]) + ' - 照片');
      }
      function back() { stopSlide(); view.style.display = 'none'; grid.style.display = ''; api.setTitle('照片'); drawGrid(); }
      function stopSlide() { if (slide) { clearInterval(slide); slide = null; } }
      grid.onclick = e => { const c = e.target.closest('.pc'); if (c) show(+c.dataset.i); };
      body.addEventListener('click', async e => {
        if (ed) return;
        const a = e.target.closest('[data-a]'); if (!a) return; const k = a.dataset.a;
        if (k === 'back') back(); else if (k === 'prev') show((idx - 1 + list.length) % list.length); else if (k === 'next') show((idx + 1) % list.length);
        else if (k === 'zin') { zoom = Math.min(8, zoom * 1.25); tf(); } else if (k === 'zout') { zoom = Math.max(.2, zoom / 1.25); tf(); } else if (k === 'rot') { rot += 90; tf(); }
        else if (k === 'slide') { if (slide) return stopSlide(); slide = setInterval(() => show((idx + 1) % list.length), 2500); }
        else if (k === 'wall') { sys.setPref({ wall: list[idx] }); sys.notify({ title: '已设为桌面背景', body: fs.basename(list[idx]), app: 'photos' }); }
        else if (k === 'edit') sys.launch('paint', { path: list[idx] });
        else if (k === 'iedit' || k === 'crop') edit(list[idx]);
        else if (k === 'del') { const r = await api.msgbox({ title: '删除文件', icon: 'warn', inst: '要将此文件移到回收站吗？', buttons: ['删除', '取消'] }); if (r === '删除') { sys.bin.recycle([list[idx]]); scan(); list.length ? show(Math.min(idx, list.length - 1)) : back(); } }
      });
      img.addEventListener('wheel', e => { e.preventDefault(); zoom = Math.max(.2, Math.min(8, zoom * (e.deltaY < 0 ? 1.1 : .9))); tf(); }, { passive: false });
      img.addEventListener('pointerdown', e => { const sx = e.clientX - px, sy = e.clientY - py; const mv = ev => { px = ev.clientX - sx; py = ev.clientY - sy; tf(); }; const up = () => { document.removeEventListener('pointermove', mv); document.removeEventListener('pointerup', up); }; document.addEventListener('pointermove', mv); document.addEventListener('pointerup', up); });
      api.win.el.addEventListener('keydown', e => { if (view.style.display === 'none' || ed) return; if (e.ctrlKey && /^e$/i.test(e.key)) { e.preventDefault(); return edit(list[idx]); } if (e.key === 'ArrowLeft') show((idx - 1 + list.length) % list.length); else if (e.key === 'ArrowRight') show((idx + 1) % list.length); else if (e.key === 'Escape') back(); });
      body.tabIndex = 0; api.onClose(stopSlide);
      api.sub('prefs', () => {});
      /* ---------- 编辑（共享图片编辑引擎 OSSim.imaging，skin 'win11'，深色跟随应用模式） ---------- */
      let ed = null, edBox = null;
      const KEEP = /\.(png|jpe?g|bmp|webp)$/i, X = NS.files;
      function copyName(dir, base, ext) { let i = 1, n; do { n = base + ' (' + (i++) + ').' + ext; } while (fs.exists(fs.norm(n, dir))); return fs.norm(n, dir); }
      function reopen(p) { stopSlide(); drawGrid(); let i = list.indexOf(p); if (i < 0) { list.unshift(p); i = 0; } view.style.display = ''; grid.style.display = 'none'; show(i); }
      async function edit(p) {
        if (!p || ed) return; stopSlide();
        const name = fs.basename(p), ext = X.ext(name), dir = fs.dirname(p), keep = KEEP.test(name);
        edBox = document.createElement('div'); edBox.className = 'ph-ed'; edBox.style.top = q('.ph-top').offsetHeight + 'px'; q('.ph').appendChild(edBox);
        const done = t => { if (ed) { try { ed.destroy(); } catch (e) {} } ed = null; if (edBox) edBox.remove(); edBox = null; reopen(t || p); };
        let d = ''; try { d = fs.read(p); } catch (e) {}
        try {
          ed = await OSSim.imaging.mount(edBox, {
            src: /^data:/.test(d) ? d : 'data:image/svg+xml;utf8,' + encodeURIComponent(d), name: keep ? name : X.stripExt(name) + '.png', skin: 'win11', dark: (sys.prefs().appMode === 'dark'),
            onSave(url, o) {
              const mime = (/^data:([^;,]+)/.exec(url) || [])[1] || 'image/png', jpg = /jpe?g/.test(mime);
              const outExt = jpg ? (ext === 'jpeg' ? 'jpeg' : 'jpg') : (keep && !/jpe?g/.test(ext) ? ext : 'png');
              const t = !o.copy && keep ? p : copyName(dir, X.stripExt(name), outExt);
              fs.write(t, url, { mime }); setTimeout(() => done(t), 700);
            },
            onCancel: () => done(p)
          });
        } catch (e) { done(p); api.msgbox({ icon: 'error', text: '无法打开编辑器：' + (e && e.message || e) }); }
      }
      api.win.opts.onClose = w => { if (!ed || !ed.dirty()) return true; api.msgbox({ title: '照片', icon: 'warn', inst: '要放弃所做的编辑吗？', buttons: ['放弃', '取消'] }).then(r => { if (r === '放弃') { try { ed.destroy(); } catch (e) {} ed = null; w.close(true); } }); return false; };
      api.onClose(() => { if (ed) try { ed.destroy(); } catch (e) {} ed = null; });
      body.addEventListener('contextmenu', e => {
        if (ed) return; const c = e.target.closest('.pc'), onImg = e.target === img; if (!c && !onImg) return;
        e.preventDefault(); const p = c ? list[+c.dataset.i] : list[idx]; if (!p) return;
        sys.ui.menu([
          { label: '编辑图像', icon: 'edit', action: () => edit(p) }, { label: '用画图编辑', icon: 'paint', action: () => sys.launch('paint', { path: p }) }, '-',
          ...(c ? [{ label: '打开', icon: 'open', action: () => show(+c.dataset.i) }] : [{ label: '向右旋转', icon: 'rotate', action: () => { rot += 90; tf(); } }]),
          { label: '设为桌面背景', icon: 'picture', action: () => { sys.setPref({ wall: p }); sys.notify({ title: '已设为桌面背景', body: fs.basename(p), app: 'photos' }); } },
          { label: '在文件资源管理器中显示', icon: 'folder', action: () => sys.launch('explorer', { path: dir0(p) }) }, '-',
          { label: '删除', icon: 'delete', action: async () => { const r = await api.msgbox({ title: '删除文件', icon: 'warn', inst: '要将此文件移到回收站吗？', buttons: ['删除', '取消'] }); if (r === '删除') { sys.bin.recycle([p]); if (view.style.display === 'none') drawGrid(); else { scan(); list.length ? show(Math.min(idx, list.length - 1)) : back(); } } } }
        ], sys.ui.local(e.clientX, e.clientY));
      });
      const dir0 = p => fs.dirname(p);
      drawGrid();
      if (api.args.path) { const i = list.indexOf(fs.norm(api.args.path)); if (i >= 0) show(i); else { list.unshift(fs.norm(api.args.path)); show(0); } }
    }
  });
})();
