/* ===========================================================
   macOS 应用 · 预览（看图：缩略图边栏、缩放、旋转、标记（画笔/矩形/文字，存回文件为 PNG）、显示检查器）
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  const NS = OSSim.ns.macos;
  const { h, esc } = OSSim.u;
  const COLORS = ['#ff3b30', '#ff9500', '#ffcc00', '#34c759', '#007aff', '#af52de', '#000000', '#ffffff'];

  NS.defineApp({
    id: 'preview', name: '预览', icon: 'preview', bundle: '预览.app', procName: 'Preview', keywords: 'preview 预览 图片 pdf 看图',
    titlebar: 'toolbar', w: 820, h: 600, minW: 400, minH: 280,
    about: { version: '11.0', build: '1069.7.1' },
    menus(api, S) {
      const V = api.pv, has = !!(V && api.win && V.path);
      return [
        { title: '文件', items: [
          { label: '打开…', key: '⌘O', action: () => api.win ? V.chooser() : S.openApp('preview') },
          { label: '关闭', key: '⌘W', disabled: !api.win, action: () => api.close() },
          { label: '存储', key: '⌘S', disabled: !has || !V.dirty, action: () => V.save() },
          { label: '复制', key: '⇧⌘S', disabled: !has, action: () => V.save(true) },
          { label: '导出…', disabled: !has, action: () => V.save(true) }, '-',
          { label: '在访达中显示', disabled: !has, action: () => S.reveal(V.path) }, '-', { label: '打印…', key: '⌘P', disabled: true }
        ] },
        S.stdEditMenu(),
        { title: '显示', items: [
          { label: '实际大小', key: '⌘0', disabled: !has, action: () => V.setZoom('fit1') }, { label: '缩放至适合', key: '⌘9', disabled: !has, action: () => V.setZoom('fit') },
          { label: '放大', key: '⌘+', disabled: !has, action: () => V.zoomBy(1.25) }, { label: '缩小', key: '⌘-', disabled: !has, action: () => V.zoomBy(.8) }, '-',
          { label: '缩略图', key: '⌥⌘2', checked: has && V.sidebar, disabled: !has, action: () => V.toggleSidebar() }, '-',
          { label: '显示标记工具栏', key: '⇧⌘A', checked: has && V.markup, disabled: !has, action: () => V.toggleMarkup() }
        ] },
        { title: '工具', items: [
          { label: '显示检查器', key: '⌘I', disabled: !has, action: () => V.inspect() }, '-',
          { label: '向左旋转', key: '⌘L', disabled: !has, action: () => V.rotate(-1) }, { label: '向右旋转', key: '⌘R', disabled: !has, action: () => V.rotate(1) },
          { label: '水平翻转', disabled: !has, action: () => V.flip() }, '-',
          { label: '标记', disabled: !has, action: () => V.toggleMarkup() },
          { label: '编辑图像…', key: '⌘E', disabled: !has, action: () => V.editImage() },
          { label: '调整颜色…', key: '⌥⌘C', disabled: !has, action: () => V.editImage() }
        ] }
      ];
    },
    render(body, api) {
      const S = api.shell, fs = api.fs, a = api.args || {};
      const V = api.pv = { path: null, zoom: 'fit', z: 1, rot: 0, flipX: false, sidebar: false, markup: false, dirty: false, tool: 'pen', color: '#ff3b30', files: [] };
      api.toolbar.innerHTML = '<button class="mx-tbtn" data-a="sb" title="显示方式">' + NS.sym('sidebar-left') + NS.sym('chev-down', { cls: 'mx-caret' }) + '</button>' +
        '<div class="pv-title"><b></b><span></span></div><span class="mx-spacer"></span>' +
        '<button class="mx-tbtn" data-a="info" title="检查器">' + NS.sym('info') + '</button>' +
        '<div class="mx-tgroup"><button class="mx-tbtn" data-a="zout">' + NS.sym('zoom-out') + '</button><button class="mx-tbtn" data-a="zin">' + NS.sym('zoom-in') + '</button></div>' +
        '<button class="mx-tbtn" data-a="share">' + NS.sym('share') + '</button>' +
        '<button class="mx-tbtn" data-a="markup" title="标记">' + NS.sym('markup') + '</button>' +
        '<button class="mx-tbtn" data-a="edit" title="编辑图像（裁剪、调整颜色、滤镜、标记）">' + NS.sym('sparkle') + '</button>' +
        '<button class="mx-tbtn" data-a="rot" title="旋转">' + NS.sym('rotate-left') + '</button>' +
        '<div class="mx-search pv-search"><span class="mx-sym">' + NS.symSvg('search') + '</span><input placeholder="搜索"></div>';
      body.innerHTML = '<div class="pv"><div class="pv-mk">' +
        [['pen', 'pencil', '素描'], ['rect', 'crop', '形状'], ['text', 'textformat', '文本']].map(([k, s, t]) => '<button class="mx-tbtn' + (k === 'pen' ? ' mx-on' : '') + '" data-tool="' + k + '" title="' + t + '">' + NS.sym(s) + '</button>').join('') +
        '<span class="pv-mk-sep"></span>' + COLORS.map(c => '<button class="pv-col' + (c === V.color ? ' mx-on' : '') + '" data-col="' + c + '" style="background:' + c + '"></button>').join('') +
        '<span class="mx-spacer"></span><button class="mx-btn mx-small" data-mk="undo">撤销</button><button class="mx-btn mx-small mx-primary" data-mk="done">完成</button></div>' +
        '<div class="pv-body"><div class="pv-thumbs"></div><div class="pv-stage"><div class="pv-canvas"><img class="pv-img"><canvas class="pv-draw"></canvas></div><div class="pv-empty"></div></div></div></div>';
      const stage = body.querySelector('.pv-stage'), wrap = body.querySelector('.pv-canvas'), img = body.querySelector('.pv-img'), cvs = body.querySelector('.pv-draw'), thumbs = body.querySelector('.pv-thumbs');
      const strokes = [];

      const urlOf = p => { const d = fs.read(p); return /^data:/.test(d) ? d : /^\s*</.test(d) ? OSSim.u.svgUrl(d) : ''; };
      function open(p) {
        const st = fs.stat(p); if (!st) return;
        V.path = p; V.rot = 0; V.flipX = false; V.dirty = false; strokes.length = 0; V.zoom = 'fit';
        api.setDocument(p); api.setEdited(false);
        api.toolbar.querySelector('.pv-title b').textContent = st.name;
        const vb = /^\s*<svg[^>]*viewBox="0 0 ([\d.]+) ([\d.]+)"/.exec(fs.read(p));
        img.onload = () => { V.nw = vb ? +vb[1] : (img.naturalWidth || 1500); V.nh = vb ? +vb[2] : (img.naturalHeight || 1000); layout(); };
        img.src = urlOf(p);
        if (!img.src || img.src === location.href) { body.querySelector('.pv-empty').innerHTML = S.icon(NS.fileIcon(st, p), 128) + '<b>' + esc(st.name) + '</b><span>"预览"无法打开此类文件。</span>'; stage.classList.add('pv-noimg'); }
        else stage.classList.remove('pv-noimg');
        const dir = fs.dirname(p);
        V.files = fs.list(dir).filter(s => /^image\//.test(s.mime)).map(s => s.path);
        if (V.files.length > 1 && !V.sidebarSet) V.sidebar = true;
        renderThumbs(); S.addRecent(p);
      }
      function renderThumbs() {
        body.querySelector('.pv').classList.toggle('pv-sb-on', V.sidebar);
        thumbs.innerHTML = V.files.map(p => '<div class="pv-th' + (p === V.path ? ' mx-sel' : '') + '" data-p="' + esc(p) + '"><img src="' + urlOf(p) + '"><span>' + esc(fs.basename(p)) + '</span></div>').join('');
      }
      function layout() {
        if (!V.nw) return;
        const sw = stage.clientWidth - 24, sh = stage.clientHeight - 24;
        const rot = Math.abs(V.rot % 2) === 1;
        const w0 = rot ? V.nh : V.nw, h0 = rot ? V.nw : V.nh;
        if (V.zoom === 'fit') V.z = Math.min(sw / w0, sh / h0, 1);
        else if (V.zoom === 'fit1') V.z = Math.min(1, 1200 / Math.max(w0, h0));
        const W = V.nw * V.z, H = V.nh * V.z;
        Object.assign(wrap.style, { width: W + 'px', height: H + 'px', transform: 'rotate(' + (V.rot * 90) + 'deg) scaleX(' + (V.flipX ? -1 : 1) + ')' });
        const bw = rot ? H : W, bh = rot ? W : H;
        wrap.style.margin = Math.max(12, (stage.clientHeight - bh) / 2) + 'px ' + Math.max(12, (stage.clientWidth - bw) / 2) + 'px';
        cvs.width = W; cvs.height = H; redraw();
        api.toolbar.querySelector('.pv-title span').textContent = Math.round(V.z * 100) + '%' + (V.dirty ? ' — 已编辑' : '');
      }
      function redraw() {
        const c = cvs.getContext('2d'); c.clearRect(0, 0, cvs.width, cvs.height);
        strokes.forEach(s => {
          c.strokeStyle = c.fillStyle = s.color; c.lineWidth = 3 * V.z * (V.nw / 1500 * 1.5 || 1); c.lineCap = c.lineJoin = 'round';
          if (s.t === 'pen') { c.beginPath(); s.pts.forEach((p, i) => i ? c.lineTo(p[0] * V.z, p[1] * V.z) : c.moveTo(p[0] * V.z, p[1] * V.z)); c.stroke(); }
          else if (s.t === 'rect') { c.strokeRect(s.x * V.z, s.y * V.z, s.w * V.z, s.h * V.z); }
          else if (s.t === 'text') { c.font = '600 ' + Math.round(42 * V.z) + 'px -apple-system, "PingFang SC", sans-serif'; c.fillText(s.text, s.x * V.z, s.y * V.z); }
        });
      }
      V.setZoom = z => { V.zoom = z; layout(); };
      V.zoomBy = f => { V.zoom = 'manual'; V.z = Math.max(.05, Math.min(8, V.z * f)); layout(); };
      V.rotate = d => { V.rot = (V.rot + d + 4) % 4; V.dirty = true; api.setEdited(true); layout(); api.refreshMenus(); };
      V.flip = () => { V.flipX = !V.flipX; V.dirty = true; api.setEdited(true); layout(); };
      V.toggleSidebar = () => { V.sidebar = !V.sidebar; V.sidebarSet = true; renderThumbs(); setTimeout(layout, 220); };
      V.toggleMarkup = () => { V.markup = !V.markup; body.querySelector('.pv').classList.toggle('pv-mk-on', V.markup); api.toolbar.querySelector('[data-a="markup"]').classList.toggle('mx-on', V.markup); setTimeout(layout, 30); };
      V.inspect = () => {
        const st = fs.stat(V.path);
        api.alert({ icon: S.icon('preview', 64), title: st.name, message: '图像大小：' + V.nw + ' × ' + V.nh + ' 像素\n文件大小：' + NS.sizeText(st, fs) + '\n种类：' + NS.kindOf(st) + '\n修改日期：' + NS.dateText(st.mtime) });
      };
      V.save = function (asCopy) {
        if (!V.path) return;
        const c = document.createElement('canvas'), rot = V.rot % 2 !== 0;
        c.width = rot ? V.nh : V.nw; c.height = rot ? V.nw : V.nh;
        const g = c.getContext('2d');
        g.translate(c.width / 2, c.height / 2); g.rotate(V.rot * Math.PI / 2); g.scale(V.flipX ? -1 : 1, 1); g.translate(-V.nw / 2, -V.nh / 2);
        g.drawImage(img, 0, 0, V.nw, V.nh);
        const z = V.z; V.z = 1; const old = cvs.width; cvs.width = V.nw; cvs.height = V.nh; redraw(); g.drawImage(cvs, 0, 0); V.z = z; cvs.width = old;
        let url;
        try { url = c.toDataURL('image/png'); } catch (e) { api.alert({ title: '无法存储文稿', message: '此图像无法导出。' }); return; }
        const dir = fs.dirname(V.path), base = fs.basename(V.path).replace(/\.[^.]+$/, '');
        const target = asCopy ? dir + '/' + fs.uniqueName(dir, base + ' 副本', '.png') : V.path.replace(/\.[^.]+$/, '') + '.png';
        if (!asCopy && target !== V.path) { try { fs.rm(V.path); } catch (e) {} }
        fs.write(target, url, { mime: 'image/png' });
        strokes.length = 0;
        if (asCopy) S.openFile(target, 'preview'); else open(target);
        api.notify({ title: '预览', body: '已存储"' + fs.basename(target) + '"。' });
      };
      V.chooser = function () {
        const files = []; ['/Users/user/Pictures', '/Users/user/Desktop', '/Users/user/Downloads'].forEach(d => { try { fs.list(d).forEach(s => { if (/^image\//.test(s.mime)) files.push(s); }); } catch (e) {} });
        const sh = api.sheet('<div class="mx-sheet-pad"><b>打开</b><div class="pv-pick">' + files.map(s => '<div class="pv-pick-i" data-p="' + esc(s.path) + '"><img src="' + urlOf(s.path) + '"><span>' + esc(s.name) + '</span></div>').join('') + '</div></div><div class="mx-sheet-btns"><button class="mx-btn" data-x="0">取消</button></div>', { width: 560 });
        sh.el.addEventListener('click', e => { const it = e.target.closest('[data-p]'); if (it) { sh.close(); open(it.dataset.p); } else if (e.target.closest('[data-x]')) { sh.close(); if (!V.path) api.close(); } });
      };

      /* 画标记 */
      let cur = null;
      cvs.addEventListener('pointerdown', e => {
        if (!V.markup) return;
        const r = cvs.getBoundingClientRect(), sx = V.nw / r.width, sy = V.nh / r.height;
        const pt = ev => [(ev.clientX - r.left) * sx, (ev.clientY - r.top) * sy];
        const p0 = pt(e);
        if (V.tool === 'text') {
          api.alert({ title: '添加文本', input: { placeholder: '文本' }, buttons: ['添加', { label: '取消', cancel: true }] }).then(res => { if (res.index === 0 && res.value) { strokes.push({ t: 'text', text: res.value, x: p0[0], y: p0[1], color: V.color }); V.dirty = true; api.setEdited(true); redraw(); } });
          return;
        }
        cur = V.tool === 'pen' ? { t: 'pen', pts: [p0], color: V.color } : { t: 'rect', x: p0[0], y: p0[1], w: 0, h: 0, color: V.color };
        strokes.push(cur);
        const mv = ev => { const p = pt(ev); if (cur.t === 'pen') cur.pts.push(p); else { cur.w = p[0] - cur.x; cur.h = p[1] - cur.y; } redraw(); };
        const up = () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); cur = null; V.dirty = true; api.setEdited(true); api.refreshMenus(); };
        window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
        e.preventDefault();
      });
      body.querySelector('.pv-mk').addEventListener('click', e => {
        const t = e.target.closest('[data-tool]'); if (t) { V.tool = t.dataset.tool; body.querySelectorAll('[data-tool]').forEach(x => x.classList.toggle('mx-on', x === t)); return; }
        const c = e.target.closest('[data-col]'); if (c) { V.color = c.dataset.col; body.querySelectorAll('[data-col]').forEach(x => x.classList.toggle('mx-on', x === c)); return; }
        const m = e.target.closest('[data-mk]'); if (m) { if (m.dataset.mk === 'undo') { strokes.pop(); redraw(); } else V.toggleMarkup(); }
      });

      api.toolbar.addEventListener('click', e => {
        const b = e.target.closest('[data-a]'); if (!b) return;
        const k = b.dataset.a;
        if (k === 'zin') V.zoomBy(1.25); else if (k === 'zout') V.zoomBy(.8); else if (k === 'rot') V.rotate(-1); else if (k === 'markup') V.toggleMarkup(); else if (k === 'edit') V.editImage(); else if (k === 'info') V.inspect();
        else if (k === 'sb') api.menu([{ label: '仅内容', checked: !V.sidebar, action: () => { if (V.sidebar) V.toggleSidebar(); } }, { label: '缩略图', checked: V.sidebar, action: () => { if (!V.sidebar) V.toggleSidebar(); } }], { anchor: b, side: 'bottom', align: 'start', gap: 2 });
        else if (k === 'share') api.menu([{ label: '隔空投送', disabled: true }, { label: '备忘录', action: () => S.openApp('notes', { newNote: '图像：' + fs.basename(V.path || '') }) }, { label: '在访达中显示', action: () => V.path && S.reveal(V.path) }], { anchor: b, side: 'bottom', align: 'end', gap: 2 });
      });
      thumbs.addEventListener('click', e => { const t = e.target.closest('[data-p]'); if (t && t.dataset.p !== V.path) open(t.dataset.p); });
      stage.addEventListener('wheel', e => { if (e.ctrlKey || e.metaKey) { e.preventDefault(); V.zoomBy(e.deltaY < 0 ? 1.1 : .9); } }, { passive: false });
      api.on('resize', () => setTimeout(layout, 20));
      /* ---------- 编辑图像（共享图片编辑引擎 OSSim.imaging，皮肤 macos） ---------- */
      let ed = null, edHost = null;
      const endEdit = () => { if (ed) { try { ed.destroy(); } catch (e) { /* 忽略 */ } } ed = null; if (edHost) edHost.remove(); edHost = null; api.el.classList.remove('pv-editing'); };
      V.editImage = function () {
        if (!V.path || edHost || !OSSim.imaging) return;
        const src = urlOf(V.path);
        if (!src) { api.alert({ title: '无法编辑此文稿', message: '"预览"无法编辑此类文件。' }); return; }
        if (V.dirty) {
          api.alert({ title: '要先存储对"' + fs.basename(V.path) + '"所做的更改吗？', message: '编辑图像前需要先存储当前的标记与旋转。', buttons: [{ label: '存储', primary: true }, { label: '取消', cancel: true }] })
            .then(r => { if (r.index === 0) { V.save(); setTimeout(V.editImage, 60); } });
          return;
        }
        if (V.markup) V.toggleMarkup();
        const path = V.path, name = fs.basename(path);
        edHost = OSSim.u.h('<div class="pv-edit"></div>');
        body.appendChild(edHost);
        api.el.classList.add('pv-editing');
        OSSim.imaging.mount(edHost, {
          src, name, skin: 'macos', dark: S.isDark(),
          onSave(url, o) {
            const mime = /^data:image\/jpe?g/.test(url) ? 'image/jpeg' : 'image/png';
            if (o && o.copy) {   // 另存副本：同目录新文件名
              const dir = fs.dirname(path), base = name.replace(/\.[^.]+$/, '');
              const t = (dir === '/' ? '' : dir) + '/' + (fs.uniqueName(dir, base + ' 副本', mime === 'image/jpeg' ? '.jpg' : '.png'));
              fs.write(t, url, { mime });
              api.notify({ title: '预览', body: '已存储副本"' + fs.basename(t) + '"。' });
            } else fs.write(path, url, { mime });   // 覆盖原文件
          },
          onCancel() { endEdit(); if (fs.exists(path)) open(path); }
        }).then(x => { if (!edHost) x.destroy(); else ed = x; }).catch(e => { console.error('[macos] 图片编辑', e); endEdit(); api.alert({ title: '无法载入图像编辑器' }); });
      };
      api.cleanup(endEdit);
      api.onClose(() => {
        if (ed && ed.dirty() && !api._force) {
          api.alert({ title: '你想要存储对"' + fs.basename(V.path) + '"所做的编辑吗？', message: '如果不存储，你的更改将会丢失。', buttons: [{ label: '存储', primary: true }, { label: '取消', cancel: true }, '不存储'] }).then(async r => {
            if (r.index === 0) { await ed.save(false); api._force = true; api.closeNow(); } else if (r.index === 2) { api._force = true; api.closeNow(); }
          });
          return false;
        }
        if (!V.dirty || api._force) return;
        api.alert({ title: '你想要存储对文稿"' + fs.basename(V.path) + '"所做的更改吗？', message: '如果不存储，你的更改将会丢失。', buttons: [{ label: '存储', primary: true }, { label: '取消', cancel: true }, '不存储'] }).then(r => {
          if (r.index === 0) { V.save(); api._force = true; api.closeNow(); } else if (r.index === 2) { api._force = true; api.closeNow(); }
        });
        return false;
      });
      api.onArgs(x => { if (x.path) open(x.path); });
      if (a.path && fs.exists(a.path)) open(a.path); else setTimeout(V.chooser, 60);
    }
  });
})();
