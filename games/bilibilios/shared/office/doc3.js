/* ===========================================================
   OSSim 共享办公引擎 · 文档工具：查找替换、图片（插入/缩放）、表格、缩进、字数、打印预览、导出
   O.docTools(ed, app) → { … }
   =========================================================== */
(function () {
  'use strict';
  const O = OSSim.office, U = OSSim.u, esc = U.esc;
  const IMG_EXT = ['png', 'jpg', 'jpeg', 'gif', 'bmp', 'svg', 'webp'];

  /* 读 VFS 里的图片 → data URL（SVG 文本也能转） */
  O.readImage = function (fs, p) {
    const d = String(fs.read(p) || '');
    if (/^data:image\//.test(d)) return d;
    if (/^\s*<svg[\s>]/i.test(d) || /\.svg$/i.test(p)) return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(d);
    return null;
  };
  O.uploadImage = function () {
    return new Promise(res => {
      const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*';
      inp.onchange = () => { const f = inp.files[0]; if (!f) return res(null); const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => res(null); r.readAsDataURL(f); };
      inp.click();
    });
  };
  O.pickImage = async function (app) {
    const p = await app.dlg.openFile({ title: '插入图片', exts: IMG_EXT, dir: O.picturesDir(app.fs) });
    if (!p) return null;
    const src = O.readImage(app.fs, p);
    if (!src) app.dlg.alert('无法读取这张图片。');
    return src;
  };
  O.picturesDir = function (fs) {
    const cands = ['Pictures', '图片', 'My Documents\\My Pictures', '我的文档\\图片收藏', 'Documents\\Pictures', 'Photos', '照片'];
    for (const c of cands) { try { const p = fs.norm(c, fs.home); if (fs.isDir(p)) return p; } catch (e) { /* 下一个 */ } }
    return fs.home;
  };

  O.docTools = function (ed, app) {
    const flow = ed.flow, T = {};

    T.paste = async () => {
      ed.restoreSel();
      try {
        if (navigator.clipboard && navigator.clipboard.readText) { const t = await navigator.clipboard.readText(); if (t) { ed.exec('insertText', t); return; } }
      } catch (e) { /* 没有权限就用内部剪贴板 */ }
      if (O._clip) ed.exec('insertHTML', O.cleanHtml(O._clip.html));
      else app.dlg.toast('剪贴板为空（也可以直接按 Ctrl+V）');
    };
    T.caseSel = fn => { ed.restoreSel(); const s = window.getSelection().toString(); if (s) ed.exec('insertText', fn(s)); };
    T.indent = dir => {
      if (ed.q('insertUnorderedList') || ed.q('insertOrderedList')) { ed.exec(dir > 0 ? 'indent' : 'outdent'); return; }
      ed.change(() => ed.blocks().forEach(b => { const v = Math.max(0, (parseFloat(b.style.marginLeft) || 0) + dir * 28); b.style.marginLeft = v ? v + 'px' : ''; }));
    };
    T.firstLine = () => ed.change(() => { const bs = ed.blocks(); const on = bs.length && parseFloat(getComputedStyle(bs[0]).textIndent) > 0; bs.forEach(b => { b.style.textIndent = on ? '' : '2em'; }); });

    /* ---------- 图片 ---------- */
    ed.insertImage = src => {
      const g = ed.geo(), maxW = Math.round(g.W - g.ml - g.mr);
      const im = new Image();
      im.onload = () => { const w = Math.min(maxW, im.naturalWidth || maxW); ed.exec('insertHTML', '<img src="' + src + '" style="width:' + w + 'px" alt="">'); };
      im.onerror = () => app.dlg.alert('无法读取这张图片。');
      im.src = src;
    };
    T.imageFromFs = async () => { ed.saveSel(); const s = await O.pickImage(app); if (s) ed.insertImage(s); };
    T.imageUpload = async () => { ed.saveSel(); const s = await O.uploadImage(); if (s) ed.insertImage(s); };
    /* 选中图片 + 右下角拖动缩放（拖动中只改样式，松手记历史） */
    const handle = U.h('<div class="ofx-img-h" hidden><i></i></div>');
    ed.el.querySelector('.ofx-doc-zoom').appendChild(handle);
    let selImg = null;
    function placeHandle() {
      if (!selImg || !flow.contains(selImg)) { handle.hidden = true; selImg = null; return; }
      handle.hidden = false;
      handle.style.left = selImg.offsetLeft + 'px'; handle.style.top = selImg.offsetTop + 'px';
      handle.style.width = selImg.offsetWidth + 'px'; handle.style.height = selImg.offsetHeight + 'px';
    }
    app.listen(flow, 'click', e => {
      flow.querySelectorAll('.ofx-img-sel').forEach(i => i.classList.remove('ofx-img-sel'));
      selImg = e.target.tagName === 'IMG' ? e.target : null;
      if (selImg) { selImg.classList.add('ofx-img-sel'); const r = document.createRange(); r.selectNode(selImg); const s = window.getSelection(); s.removeAllRanges(); s.addRange(r); }
      placeHandle();
    });
    app.listen(flow, 'input', () => requestAnimationFrame(placeHandle));
    handle.querySelector('i').addEventListener('pointerdown', e => {
      if (!selImg) return;
      e.preventDefault(); e.stopPropagation();
      const k = handle.getBoundingClientRect().width / (handle.offsetWidth || 1);
      const sx = e.clientX, w0 = selImg.offsetWidth, img = selImg;
      ed.record();
      const mv = ev => { img.style.width = Math.max(24, Math.round(w0 + (ev.clientX - sx) / k)) + 'px'; img.style.height = 'auto'; placeHandle(); };
      const up = () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); ed.record(); app.setDirty(true); ed.layout(); setTimeout(placeHandle, 50); };
      window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
    });

    /* ---------- 表格 ---------- */
    T.insertTable = async () => {
      ed.saveSel();
      const v = await app.dlg.form('插入表格', [{ k: 'r', label: '行数', type: 'number', value: 3, min: 1, max: 60 }, { k: 'c', label: '列数', type: 'number', value: 3, min: 1, max: 20 }, { k: 'h', label: '首行作为标题行', type: 'check', value: true }]);
      if (!v) return;
      const r = Math.max(1, Math.min(60, v.r | 0)), c = Math.max(1, Math.min(20, v.c | 0));
      let s = '<table class="ofx-tbl"><tbody>';
      for (let i = 0; i < r; i++) s += '<tr>' + ('<' + (i === 0 && v.h ? 'th' : 'td') + '><br></' + (i === 0 && v.h ? 'th' : 'td') + '>').repeat(c) + '</tr>';
      ed.exec('insertHTML', s + '</tbody></table><p><br></p>');
    };
    function cellAt() { let n = ed.anchorEl(); while (n && n !== flow && !/^T[DH]$/.test(n.tagName)) n = n.parentNode; return n && n !== flow ? n : null; }
    T.tableMenu = () => {
      const td = cellAt(), dis = !td;
      const op = fn => () => ed.change(() => { const c = cellAt(); if (c) fn(c, c.parentNode, c.closest('table')); });
      const newCell = ref => { const n = document.createElement(ref.tagName === 'TH' ? 'th' : 'td'); n.innerHTML = '<br>'; return n; };
      return [
        { label: '在上方插入行', disabled: dis, run: op((c, tr) => { const n = tr.cloneNode(false); [...tr.cells].forEach(x => n.appendChild(newCell(x))); tr.before(n); }) },
        { label: '在下方插入行', disabled: dis, run: op((c, tr) => { const n = tr.cloneNode(false); [...tr.cells].forEach(() => { const d = document.createElement('td'); d.innerHTML = '<br>'; n.appendChild(d); }); tr.after(n); }) },
        { label: '在左侧插入列', disabled: dis, run: op((c, tr, t) => { const i = c.cellIndex; [...t.rows].forEach(r => r.cells[i] && r.cells[i].before(newCell(r.cells[i]))); }) },
        { label: '在右侧插入列', disabled: dis, run: op((c, tr, t) => { const i = c.cellIndex; [...t.rows].forEach(r => r.cells[i] && r.cells[i].after(newCell(r.cells[i]))); }) },
        '-',
        { label: '删除行', disabled: dis, run: op((c, tr, t) => { if (t.rows.length > 1) tr.remove(); else t.remove(); }) },
        { label: '删除列', disabled: dis, run: op((c, tr, t) => { const i = c.cellIndex; if (tr.cells.length > 1) [...t.rows].forEach(r => r.cells[i] && r.cells[i].remove()); else t.remove(); }) },
        { label: '删除表格', disabled: dis, run: op((c, tr, t) => t.remove()) },
        '-',
        { label: '单元格底纹…', disabled: dis, run: async () => { const v = await app.dlg.form('单元格底纹', [{ k: 'c', label: '颜色', type: 'color', value: '#dbe5f1' }]); if (v) ed.change(() => { const c = cellAt(); if (c) c.style.background = v.c; }); } }
      ];
    };
    T.marginMenu = () => {
      const P = [['普通', [25.4, 31.8, 25.4, 31.8]], ['窄', [12.7, 12.7, 12.7, 12.7]], ['适中', [25.4, 19.1, 25.4, 19.1]], ['宽', [25.4, 50.8, 25.4, 50.8]]];
      const cur = ed.page().margin.join(',');
      return P.map(p => ({ label: p[0] + '（上下 ' + p[1][0] + '，左右 ' + p[1][1] + ' 毫米）', on: p[1].join(',') === cur, run: () => ed.setPage({ margin: p[1] }) })).concat(['-', { label: '自定义页边距…', run: async () => {
        const m = ed.page().margin;
        const v = await app.dlg.form('页面设置', ['上', '右', '下', '左'].map((n, i) => ({ k: 'm' + i, label: n + '（毫米）', type: 'number', value: m[i], min: 0, max: 80, step: 0.1 })), { cols: true });
        if (v) ed.setPage({ margin: [0, 1, 2, 3].map(i => Math.max(0, Math.min(80, +v['m' + i] || 0))) });
      } }]);
    };
    T.wordCount = () => {
      const c = ed.counts();
      app.dlg.alert('页数：' + c.pages + '\n字数：' + c.words + '\n字符数（不计空格）：' + c.chars + '\n字符数（计空格）：' + c.charsSp + '\n段落数：' + c.paras, '字数统计');
    };

    /* ---------- 查找替换（不挡编辑的浮动面板） ---------- */
    let findBox = null;
    T.find = withReplace => {
      if (findBox) { findBox.classList.toggle('ofx-find-r', !!withReplace || findBox.classList.contains('ofx-find-r')); findBox.querySelector('.ofx-f-q').focus(); return; }
      const sel = window.getSelection().toString();
      findBox = U.h('<div class="ofx-find' + (withReplace ? ' ofx-find-r' : '') + '"><div class="ofx-find-row"><input class="ofx-in ofx-f-q" placeholder="查找内容"><span class="ofx-f-n"></span>' +
        '<button class="ofx-btn ofx-f-prev" title="上一个">↑</button><button class="ofx-btn ofx-f-next" title="下一个">↓</button><button class="ofx-btn ofx-f-tog" title="替换">⇄</button><button class="ofx-btn ofx-f-x" title="关闭">✕</button></div>' +
        '<div class="ofx-find-row ofx-find-rep"><input class="ofx-in ofx-f-r" placeholder="替换为"><button class="ofx-btn ofx-f-one">替换</button><button class="ofx-btn ofx-f-all">全部替换</button></div>' +
        '<label class="ofx-f-case"><input type="checkbox"> 区分大小写</label></div>');
      ed.el.appendChild(findBox);
      const q = findBox.querySelector('.ofx-f-q'), rep = findBox.querySelector('.ofx-f-r'), cnt = findBox.querySelector('.ofx-f-n'), cs = findBox.querySelector('.ofx-f-case input');
      q.value = sel.length < 60 ? sel : '';
      let hits = [], cur = -1;
      function search() {
        hits = []; const needle = q.value; if (!needle) { cnt.textContent = ''; return; }
        const nodes = [], w = document.createTreeWalker(flow, NodeFilter.SHOW_TEXT); let n, text = '';
        while ((n = w.nextNode())) { nodes.push([n, text.length]); text += n.data; }
        const hay = cs.checked ? text : text.toLowerCase(), nd = cs.checked ? needle : needle.toLowerCase();
        let i = hay.indexOf(nd);
        const loc = pos => { let lo = 0; for (let k = 0; k < nodes.length; k++) if (nodes[k][1] <= pos) lo = k; else break; return [nodes[lo][0], pos - nodes[lo][1]]; };
        while (i >= 0 && hits.length < 5000) { const a = loc(i), b = loc(i + nd.length); if (b[1] === 0 && b[0] !== a[0]) { const k = nodes.findIndex(x => x[0] === b[0]); b[0] = nodes[k - 1][0]; b[1] = nodes[k - 1][0].data.length; } hits.push([a, b]); i = hay.indexOf(nd, i + Math.max(1, nd.length)); }
        cnt.textContent = hits.length ? (cur + 1 > 0 ? cur + 1 : 0) + '/' + hits.length : '无结果';
      }
      function go(d) {
        search(); if (!hits.length) return;
        const sel = window.getSelection(); let from = 0;
        if (sel.rangeCount && flow.contains(sel.anchorNode)) { const off = O.textOffsets(flow); from = off ? off[d > 0 ? 1 : 0] : 0; }
        const offs = hits.map(h => { const r = document.createRange(); r.setStart(flow, 0); r.setEnd(h[0][0], h[0][1]); return r.toString().length; });
        cur = d > 0 ? offs.findIndex(o => o >= from) : offs.map((o, i) => [o, i]).filter(x => x[0] < from - 0).map(x => x[1]).pop();
        if (cur == null || cur < 0) cur = d > 0 ? 0 : hits.length - 1;
        selectHit(hits[cur]); cnt.textContent = (cur + 1) + '/' + hits.length;
      }
      function selectHit(h) {
        const r = document.createRange(); r.setStart(h[0][0], h[0][1]); r.setEnd(h[1][0], h[1][1]);
        const s = window.getSelection(); s.removeAllRanges(); s.addRange(r);
        const el = h[0][0].parentElement; el && el.scrollIntoView({ block: 'center' });
      }
      q.addEventListener('input', () => { cur = -1; search(); });
      q.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); go(e.shiftKey ? -1 : 1); } if (e.key === 'Escape') close(); });
      cs.addEventListener('change', () => search());
      const close = () => { findBox.remove(); findBox = null; ed.focus(); };
      findBox.addEventListener('click', e => {
        if (e.target.closest('.ofx-f-next')) go(1);
        else if (e.target.closest('.ofx-f-prev')) go(-1);
        else if (e.target.closest('.ofx-f-x')) close();
        else if (e.target.closest('.ofx-f-tog')) findBox.classList.toggle('ofx-find-r');
        else if (e.target.closest('.ofx-f-one')) {
          const s = window.getSelection();
          const matches = s.rangeCount && flow.contains(s.anchorNode) && (cs.checked ? s.toString() === q.value : s.toString().toLowerCase() === q.value.toLowerCase());
          if (matches && q.value) ed.change(() => document.execCommand('insertText', false, rep.value));
          go(1);
        } else if (e.target.closest('.ofx-f-all')) {
          search(); const n = hits.length; if (!n) return;
          ed.change(() => { for (let i = hits.length - 1; i >= 0; i--) { const h = hits[i]; const r = document.createRange(); r.setStart(h[0][0], h[0][1]); r.setEnd(h[1][0], h[1][1]); r.deleteContents(); r.insertNode(document.createTextNode(rep.value)); } flow.normalize(); });
          search(); app.dlg.toast('已完成 ' + n + ' 处替换');
        }
      });
      setTimeout(() => { q.focus(); q.select(); search(); }, 0);
    };

    /* ---------- 导出 / 打印预览 ---------- */
    T.toHtml = () => {
      const d = ed.getData(), g = ed.geo(), m = d.page.margin;
      return '<!DOCTYPE html>\n<html lang="zh-CN"><head><meta charset="utf-8"><title>' + esc(app.fileName().replace(/\.[^.]+$/, '')) + '</title><style>' +
        '@page{size:' + d.page.size + ' ' + d.page.orient + ';margin:' + m.map(x => x + 'mm').join(' ') + '}body{font-family:"Microsoft YaHei","PingFang SC",sans-serif;font-size:11pt;line-height:1.5;max-width:' + (g.W - g.ml - g.mr) + 'px;margin:24px auto}' +
        'table{border-collapse:collapse}td,th{border:1px solid #999;padding:4px 8px;min-width:40px}img{max-width:100%}hr.ofx-pb{border:0;page-break-after:always;break-after:page}blockquote{border-left:3px solid #ccc;margin-left:0;padding-left:12px;color:#555}</style></head><body>\n' + d.html + '\n</body></html>';
    };
    T.printPreview = () => {
      const pp = U.h('<div class="ofx-pp"><div class="ofx-pp-bar"><button class="ofx-btn ofx-pp-back">' + O.glyph('backarrow', 14) + ' 返回</button><b>打印预览</b><span>共 ' + ed.pageCount() + ' 页</span><span class="ofx-st-sp"></span><button class="ofx-btn ofx-primary ofx-pp-print">' + O.glyph('print', 14) + ' 打印…</button></div><div class="ofx-pp-body"></div></div>');
      const body = pp.querySelector('.ofx-pp-body');
      const clone = ed.el.querySelector('.ofx-doc-zoom').cloneNode(true);
      clone.style.zoom = ''; clone.querySelectorAll('[contenteditable]').forEach(x => x.removeAttribute('contenteditable'));
      clone.querySelectorAll('.ofx-img-h,.ofx-img-sel').forEach(x => x.classList.contains('ofx-img-h') ? x.remove() : x.classList.remove('ofx-img-sel'));
      body.appendChild(clone);
      app.el.appendChild(pp);
      requestAnimationFrame(() => { clone.style.zoom = Math.min(1, (body.clientWidth - 40) / clone.offsetWidth); });
      pp.querySelector('.ofx-pp-back').onclick = () => pp.remove();
      pp.querySelector('.ofx-pp-print').onclick = () => O.printHtml(T.toHtml());
    };
    return T;
  };
  /* 用隐藏 iframe 调起浏览器自己的打印（脚本已去掉，只有静态内容） */
  O.printHtml = function (html) {
    const f = document.createElement('iframe');
    f.style.cssText = 'position:fixed;width:0;height:0;border:0;left:-9999px';
    f.setAttribute('sandbox', 'allow-modals allow-same-origin');
    f.srcdoc = html.replace(/<script[\s\S]*?<\/script>/gi, '');
    document.body.appendChild(f);
    f.onload = () => { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) { /* 忽略 */ } setTimeout(() => f.remove(), 1000); };
  };
})();
