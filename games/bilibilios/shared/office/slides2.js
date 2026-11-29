/* ===========================================================
   OSSim 共享办公引擎 · 演示命令：新建/复制/删除幻灯片、版式、文字格式、插入文本框/图片/形状、主题、切换效果、放映、导出
   =========================================================== */
(function () {
  'use strict';
  const O = OSSim.office, U = OSSim.u, esc = U.esc;
  O.SLIDE_THEMES = [['office', 'Office 主题'], ['facet', '面片'], ['ion', '离子'], ['slate', '石板'], ['retro', '复古'], ['gradient', '渐变'], ['paper', '纸张'], ['night', '夜空']];
  O.SLIDE_TRANS = [['none', '无'], ['fade', '淡入'], ['push', '推进'], ['wipe', '擦除'], ['zoom', '缩放'], ['cover', '覆盖'], ['flip', '翻转']];
  const SIZES = [12, 14, 16, 18, 20, 24, 28, 32, 36, 40, 44, 54, 60, 72, 96];

  O.slidesExtras = function (ed, app) {
    const it = () => ed.selItem();
    const txt = () => { const i = it(); return i && i.t !== 'image'; };
    const qs = c => { try { return ed.editing() && document.queryCommandState(c); } catch (e) { return false; } };
    const tcmd = (cmd, label, icon, key) => ({ label, icon, key, run: () => ed.textExec(cmd), state: () => ({ disabled: !txt(), on: qs(cmd) }) });
    const itemProp = (k, v) => { const i = it(); if (!i) return; ed.commit(() => { i[k] = v; }, true); };
    async function insertImage(src) {
      if (!src) return;
      const im = await U.loadImage(src).catch(() => null); if (!im) { app.dlg.alert('无法读取这张图片。'); return; }
      const W = ed.SW(), H = ed.SH, k = Math.min(1, (W * 0.6) / im.naturalWidth, (H * 0.6) / im.naturalHeight);
      const w = Math.round(im.naturalWidth * k), h = Math.round(im.naturalHeight * k), id = ed.nid();
      ed.commit(() => ed.slide().items.push({ id, t: 'image', src, x: Math.round((W - w) / 2), y: Math.round((H - h) / 2), w, h }));
      ed.select(id);
    }
    function addItem(o) { const id = ed.nid(); ed.commit(() => ed.slide().items.push(Object.assign({ id }, o))); ed.select(id); return id; }
    function newSlide(layout) { ed.commit(() => { const s = O.newSlide(layout || (ed.cur() === 0 && ed.deck().slides.length === 1 ? 'content' : (ed.slide().layout === 'title' ? 'content' : ed.slide().layout)), ed.deck().ratio); ed.deck().slides.splice(ed.cur() + 1, 0, s); }); ed.go(ed.cur() + 1); }
    function order(front) { const i = it(); if (!i) return; ed.commit(() => { const a = ed.slide().items; a.splice(a.indexOf(i), 1); if (front) a.push(i); else a.unshift(i); }, true); }

    const C = {
      undo: { label: '撤销', icon: 'undo', key: 'Ctrl+Z', run: () => { if (ed.editing()) { document.execCommand('undo'); return; } ed.undo(); }, state: () => ({ disabled: !ed.canUndo() }) },
      redo: { label: '恢复', icon: 'redo', key: 'Ctrl+Y', run: ed.redo, state: () => ({ disabled: !ed.canRedo() }) },
      cut: { label: '剪切', icon: 'cut', run: () => { if (ed.editing()) { document.execCommand('cut'); return; } const i = it(); if (i) { O._slideClip = JSON.parse(JSON.stringify(i)); ed.commit(() => { ed.slide().items = ed.slide().items.filter(x => x !== i); }); } } },
      copy: { label: '复制', icon: 'copy', run: () => { if (ed.editing()) { document.execCommand('copy'); return; } const i = it(); if (i) { O._slideClip = JSON.parse(JSON.stringify(i)); app.dlg.toast('已复制'); } } },
      paste: { label: '粘贴', icon: 'paste', big: true, run: () => { const c = O._slideClip; if (!c) { app.dlg.toast('剪贴板为空'); return; } addItem(Object.assign({}, JSON.parse(JSON.stringify(c)), { id: undefined, x: c.x + 20, y: c.y + 20, role: c.role === 'title' ? 'body' : c.role })); } },
      newslide: { label: '新建幻灯片', icon: 'slideadd', big: true, key: 'Ctrl+M', run: () => newSlide() },
      newslidemenu: { label: '新建幻灯片', icon: 'slideadd', big: true, type: 'menu', items: () => O.SLIDE_LAYOUTS.map(l => ({ label: l[1], run: () => newSlide(l[0]) })) },
      dupslide: { label: '复制幻灯片', icon: 'dup', key: 'Ctrl+D', run: () => { ed.commit(() => { const s = JSON.parse(JSON.stringify(ed.slide())); s.items.forEach(i => { i.id = ed.nid(); }); ed.deck().slides.splice(ed.cur() + 1, 0, s); }); ed.go(ed.cur() + 1); } },
      delslide: { label: '删除幻灯片', icon: 'slidedel', run: () => { if (ed.deck().slides.length < 2) { app.dlg.toast('至少要保留一张幻灯片'); return; } ed.commit(() => { ed.deck().slides.splice(ed.cur(), 1); }); ed.go(Math.min(ed.cur(), ed.deck().slides.length - 1)); } },
      layout: { label: '版式', icon: 'layout', type: 'menu', items: () => O.SLIDE_LAYOUTS.map(l => ({ label: l[1], on: ed.slide().layout === l[0], run: () => ed.commit(() => {
        const s = ed.slide(), old = s.items.filter(i => i.t === 'text' && i.role), fresh = O.slideLayout(l[0], ed.deck().ratio);
        fresh.forEach(f => { const m = old.find(o => o.role === f.role && !o.used); if (m) { m.used = 1; f.html = m.html; } });
        s.items = s.items.filter(i => !(i.t === 'text' && i.role && i.role !== 'text')).concat(fresh); s.items.forEach(i => delete i.used); s.layout = l[0];
      }) })) },
      font: { label: '字体', type: 'select', width: 110, options: O.FONTS || ['微软雅黑', '宋体', '黑体', 'Arial'], run: v => ed.textExec('fontName', O.fontStack ? O.fontStack(v) : v), state: () => ({ disabled: !txt(), value: '' }) },
      size: { label: '字号', type: 'select', width: 52, options: SIZES.map(String), run: v => itemProp('fs', +v), state: () => ({ disabled: !txt(), value: String((it() || {}).fs || 24) }) },
      grow: { label: '增大字号', icon: 'grow', key: 'Ctrl+]', run: () => { const i = it(); if (i) itemProp('fs', SIZES.find(s => s > (i.fs || 24)) || (i.fs || 24) + 8); }, state: () => ({ disabled: !txt() }) },
      shrink: { label: '减小字号', icon: 'shrink', key: 'Ctrl+[', run: () => { const i = it(); if (i) itemProp('fs', [...SIZES].reverse().find(s => s < (i.fs || 24)) || 10); }, state: () => ({ disabled: !txt() }) },
      bold: tcmd('bold', '加粗', 'bold', 'Ctrl+B'), italic: tcmd('italic', '倾斜', 'italic', 'Ctrl+I'), underline: tcmd('underline', '下划线', 'underline', 'Ctrl+U'), strike: tcmd('strikeThrough', '删除线', 'strike'),
      bullets: tcmd('insertUnorderedList', '项目符号', 'bullets'), numbers: tcmd('insertOrderedList', '编号', 'numbers'),
      fontcolor: { label: '字体颜色', icon: 'fontcolor', type: 'color', def: '#c00000', run: v => ed.textExec('foreColor', v || '#000000'), state: () => ({ disabled: !txt() }) },
      clearfmt: { label: '清除格式', icon: 'clear', run: () => ed.textExec('removeFormat'), state: () => ({ disabled: !txt() }) },
      alignL: { label: '左对齐', icon: 'alignL', run: () => itemProp('al', 'left'), state: () => ({ disabled: !txt(), on: txt() && (it().al || 'left') === 'left' }) },
      alignC: { label: '居中', icon: 'alignC', key: 'Ctrl+E', run: () => itemProp('al', 'center'), state: () => ({ disabled: !txt(), on: txt() && it().al === 'center' }) },
      alignR: { label: '右对齐', icon: 'alignR', run: () => itemProp('al', 'right'), state: () => ({ disabled: !txt(), on: txt() && it().al === 'right' }) },
      textbox: { label: '文本框', icon: 'textbox', big: true, run: () => { const id = addItem({ t: 'text', role: 'text', x: ed.SW() / 2 - 150, y: ed.SH / 2 - 30, w: 300, h: 60, fs: 24, html: '' }); ed.startEdit(id); } },
      image: { label: '图片', icon: 'image', big: true, type: 'menu', items: () => [{ label: '此设备上的图片…', run: async () => insertImage(await O.pickImage(app)) }, { label: '从本机上传…', run: async () => insertImage(await O.uploadImage()) }] },
      shape: { label: '形状', icon: 'shape', big: true, type: 'menu', items: () => [['rect', '矩形'], ['round', '圆角矩形'], ['ellipse', '椭圆'], ['tri', '三角形'], ['arrow', '右箭头'], ['star', '五角星']].map(s => ({ label: s[1], run: () => addItem({ t: 'shape', shape: s[0], x: ed.SW() / 2 - 100, y: ed.SH / 2 - 70, w: 200, h: 140, fs: 20, html: '' }) })) },
      fill: { label: '形状填充', icon: 'fill', type: 'color', def: '#4472c4', run: v => { const i = it(); if (i && i.t === 'shape') itemProp('fill', v || 'transparent'); else if (!i) ed.commit(() => { ed.slide().bg = v || ''; }); }, state: () => ({ disabled: !!it() && it().t !== 'shape' }) },
      front: { label: '置于顶层', icon: 'front', run: () => order(true), state: () => ({ disabled: !it() }) },
      back: { label: '置于底层', icon: 'back', run: () => order(false), state: () => ({ disabled: !it() }) },
      delitem: { label: '删除对象', icon: 'trash', run: () => { const i = it(); if (i) ed.commit(() => { ed.slide().items = ed.slide().items.filter(x => x !== i); }); }, state: () => ({ disabled: !it() }) },
      theme: { label: '主题', icon: 'theme', big: true, type: 'menu', items: () => O.SLIDE_THEMES.map(t => ({ label: t[1], on: ed.deck().theme === t[0], run: () => ed.commit(() => { ed.deck().theme = t[0]; }) })) },
      ratio: { label: '幻灯片大小', icon: 'orient', type: 'menu', items: () => [['16:9', '宽屏 (16:9)'], ['4:3', '标准 (4:3)']].map(r => ({ label: r[1], on: ed.deck().ratio === r[0], run: () => ed.commit(() => {
        const d = ed.deck(); if (d.ratio === r[0]) return; const k = r[0] === '4:3' ? 720 / 960 : 960 / 720; d.ratio = r[0];
        d.slides.forEach(s => s.items.forEach(i => { i.x = Math.round(i.x * k); i.w = Math.round(i.w * k); }));
      }) })) },
      bgcolor: { label: '背景颜色', icon: 'fill', type: 'color', def: '#ffffff', none: '跟随主题', run: v => ed.commit(() => { ed.slide().bg = v || ''; }) },
      trans: { label: '切换效果', icon: 'trans', big: true, type: 'menu', items: () => O.SLIDE_TRANS.map(t => ({ label: t[1], on: (ed.slide().trans || 'none') === t[0], run: () => ed.commit(() => { ed.slide().trans = t[0]; }) })) },
      transall: { label: '应用到全部', icon: 'selectall', run: () => { const t = ed.slide().trans || 'none'; ed.commit(() => ed.deck().slides.forEach(s => { s.trans = t; })); app.dlg.toast('已应用到全部幻灯片'); } },
      preview: { label: '预览切换', icon: 'playcur', run: () => O.slideShow(ed, app, ed.cur(), true) },
      play: { label: '从头开始', icon: 'play', big: true, key: 'F5', run: () => O.slideShow(ed, app, 0) },
      playcur: { label: '从当前幻灯片开始', icon: 'playcur', big: true, key: 'Shift+F5', run: () => O.slideShow(ed, app, ed.cur()) },
      notestog: { label: '备注', icon: 'notes', run: () => ed.el.classList.toggle('ofx-nonotes'), state: () => ({ on: !ed.el.classList.contains('ofx-nonotes') }) },
      exportHtml: { label: '导出为网页 (.html)…', icon: 'html', run: () => app.exportAs('html', 'text/html', toHtml) }
    };
    function toHtml() {
      const d = ed.getData(), W = ed.SW();
      const host = document.createElement('div');
      const slides = d.slides.map((s, i) => { const el = O.renderSlide(s, d.theme, d.ratio, { show: true }); host.appendChild(el); const cs = getComputedStyle(el); const bg = cs.background; host.removeChild(el); return '<section style="position:relative;width:' + W + 'px;height:540px;margin:20px auto;overflow:hidden;box-shadow:0 2px 8px #0003;background:' + bg + '">' + el.innerHTML + '</section><p style="text-align:center;color:#888">' + (i + 1) + '</p>'; });
      return '<!DOCTYPE html><html lang="zh-CN"><head><meta charset="utf-8"><title>' + esc(app.fileName()) + '</title><style>body{background:#eee;font-family:"Microsoft YaHei",sans-serif}.ofx-it{position:absolute}.ofx-tx{width:100%;height:100%}.ofx-it img{width:100%;height:100%}</style></head><body>' + slides.join('') + '</body></html>';
    }
    ed.printPreview = () => {
      const d = ed.getData();
      const pp = U.h('<div class="ofx-pp"><div class="ofx-pp-bar"><button class="ofx-btn ofx-pp-back">' + O.glyph('backarrow', 14) + ' 返回</button><b>打印预览（讲义）</b><span>共 ' + d.slides.length + ' 张</span><span class="ofx-st-sp"></span><button class="ofx-btn ofx-primary ofx-pp-print">' + O.glyph('print', 14) + ' 打印…</button></div><div class="ofx-pp-body ofx-pp-slides"></div></div>');
      const body = pp.querySelector('.ofx-pp-body');
      d.slides.forEach(s => { const box = U.h('<div class="ofx-pp-sl" style="width:' + ed.SW() / 2 + 'px;height:270px"></div>'); const el = O.renderSlide(s, d.theme, d.ratio, { show: true }); el.style.transform = 'scale(.5)'; box.appendChild(el); body.appendChild(box); });
      app.el.appendChild(pp);
      pp.querySelector('.ofx-pp-back').onclick = () => pp.remove();
      pp.querySelector('.ofx-pp-print').onclick = () => O.printHtml(toHtml());
    };
    ed.stats = () => [['幻灯片', ed.deck().slides.length]];
    ed.refresh = () => ed.status && ed.status();
    ed.commands = C;
    const g = (name, items, extra) => Object.assign({ name, items }, extra);
    const iw = app.opts.skin === 'iwork';
    ed.ui = {
      file: ['exportHtml'],
      tabs: [
        { name: '开始', groups: [g('剪贴板', ['paste', ['cut', 'copy']]), g('幻灯片', ['newslidemenu', ['layout', 'dupslide', 'delslide']]),
          g('字体', [['font', 'size', 'grow', 'shrink', 'clearfmt'], ['bold', 'italic', 'underline', 'strike', '|', 'fontcolor']], { icons: true }),
          g('段落', [['bullets', 'numbers'], ['alignL', 'alignC', 'alignR']], { icons: true }), g('绘图', ['shape', ['front', 'back', 'delitem']])] },
        { name: '插入', groups: [g('幻灯片', ['newslidemenu']), g('图像', ['image']), g('插图', ['shape']), g('文本', ['textbox'])] },
        { name: '设计', groups: [g('主题', ['theme']), g('自定义', [['ratio', 'bgcolor']])] },
        { name: '切换', groups: [g('预览', ['preview']), g('切换到此幻灯片', ['trans', ['transall']])] },
        { name: '幻灯片放映', groups: [g('开始放映幻灯片', ['play', 'playcur'])] },
        { name: '视图', groups: [g('显示', [['notestog']])] }
      ],
      menus: [
        { name: '编辑', items: ['undo', 'redo', '-', 'cut', 'copy', 'paste', '-', 'delitem'] },
        { name: '视图', items: ['notestog', '-', 'play', 'playcur'] },
        { name: '插入', items: ['newslide', 'dupslide', '-', 'textbox', 'image', 'shape'] },
        { name: '格式', items: ['bold', 'italic', 'underline', 'strike', 'fontcolor', 'clearfmt', '-', 'alignL', 'alignC', 'alignR', 'bullets', 'numbers', '-', 'fill', 'front', 'back'] },
        { name: '幻灯片', items: ['newslide', 'dupslide', 'delslide', 'layout', '-', 'theme', 'ratio', 'bgcolor', '-', 'trans', 'transall'] },
        { name: '放映', items: ['play', 'playcur', 'preview'] }
      ],
      toolbars: [['new', 'open', 'save', '|', 'print', '|', 'cut', 'copy', 'paste', '|', 'undo', 'redo', '|', 'newslide', 'layout', 'theme', 'trans', '|', 'textbox', 'image', 'shape', '|', 'play'],
        ['font', 'size', '|', 'bold', 'italic', 'underline', 'strike', '|', 'alignL', 'alignC', 'alignR', '|', 'bullets', 'numbers', '|', 'fontcolor', 'fill', '|', 'front', 'back', 'delitem']],
      gdocsBar: ['newslidemenu', 'undo', 'redo', 'print', '|', 'textbox', 'image', 'shape', '|', 'layout', 'theme', 'trans', '|', 'font', 'size', 'bold', 'italic', 'underline', 'fontcolor', 'fill', '|', 'alignL', 'alignC', 'alignR', 'bullets', 'numbers', '|', 'play'],
      insert: ['newslidemenu', 'textbox', 'shape', 'image', 'play'],
      iworkLeft: ['playcur'],
      inspector: [
        { name: iw ? '文本' : '格式', groups: [g('字体', ['font', 'size']), g('字形', ['bold', 'italic', 'underline', 'strike', 'fontcolor'], { icons: true }), g('对齐', ['alignL', 'alignC', 'alignR', 'bullets', 'numbers'], { icons: true }), g('排列', ['front', 'back', 'fill', 'delitem'], { icons: true })] },
        { name: '幻灯片', groups: [g('版式', ['layout', 'dupslide', 'delslide']), g('外观', ['bgcolor', 'ratio'])] },
        { name: '动画', groups: [g('过渡效果', ['trans', 'transall', 'preview'])] },
        { name: '文稿', groups: [g('主题', ['theme']), g('放映', ['play'])] }
      ],
      mobile: ['newslide', 'textbox', 'image', 'shape', 'bold', 'italic', 'underline', 'fontcolor', 'size', 'alignL', 'alignC', 'alignR', 'bullets', 'theme', 'layout', 'trans', 'delitem', 'delslide', 'play']
    };
  };
})();
