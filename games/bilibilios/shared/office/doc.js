/* ===========================================================
   OSSim 共享办公引擎 · 文档引擎（核心）：页面视图（A4 分页）、历史、格式命令
   分页做法：正文是一个连续的 contenteditable；每次改动后测量顶层块，跨页的块加 margin-top 推到下一页
   （标记 data-ofx-pm，保存时去掉）；背后画一叠白纸。超过一页高的块照常跨页。
   =========================================================== */
(function () {
  'use strict';
  const O = OSSim.office, U = OSSim.u;
  const MM = 96 / 25.4;
  const SIZES = { A4: [210, 297], Letter: [215.9, 279.4], A5: [148, 210], B5: [176, 250], Legal: [215.9, 355.6] };
  const GAP = 18;
  O.DOC_SIZES = SIZES;

  /* 选区 ↔ 字符偏移（撤销后恢复光标） */
  function textOffsets(root) {
    const sel = window.getSelection(); if (!sel.rangeCount) return null;
    const r = sel.getRangeAt(0); if (!root.contains(r.startContainer)) return null;
    const pre = document.createRange(); pre.selectNodeContents(root);
    pre.setEnd(r.startContainer, r.startOffset); const s = pre.toString().length;
    pre.setEnd(r.endContainer, r.endOffset); const e = pre.toString().length;
    return [s, e];
  }
  function setOffsets(root, off) {
    if (!off) return;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n, pos = 0, sN = null, sO = 0, eN = null, eO = 0;
    while ((n = w.nextNode())) {
      const L = n.data.length;
      if (!sN && off[0] <= pos + L) { sN = n; sO = off[0] - pos; }
      if (!eN && off[1] <= pos + L) { eN = n; eO = off[1] - pos; break; }
      pos += L;
    }
    if (!sN) return;
    const r = document.createRange(); r.setStart(sN, sO); r.setEnd(eN || sN, eN ? eO : sO);
    const sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(r);
  }
  O.textOffsets = textOffsets; O.setOffsets = setOffsets;

  /* 清理外来 HTML（粘贴、打开）：去脚本/框架/外部资源/事件属性 */
  O.cleanHtml = function (html) {
    const t = document.createElement('template'); t.innerHTML = html;
    t.content.querySelectorAll('script,iframe,object,embed,link,meta,style,base,frame,frameset,form,input,button,select,textarea').forEach(n => n.remove());
    t.content.querySelectorAll('*').forEach(el => {
      [...el.attributes].forEach(a => {
        const n = a.name.toLowerCase(), v = a.value.trim();
        if (n.startsWith('on') || n === 'contenteditable' || n === 'srcset') el.removeAttribute(a.name);
        else if ((n === 'src' || n === 'href' || n === 'background' || n === 'poster') && !/^(data:|#)/i.test(v)) el.removeAttribute(a.name);
        else if (n === 'style' && /url\s*\(/i.test(v)) el.style.removeProperty('background-image'), el.style.removeProperty('background');
      });
    });
    return t.innerHTML;
  };

  O.kinds.doc = {
    blank: () => ({ html: '<p><br></p>', page: { size: 'A4', orient: 'portrait', margin: [25.4, 31.8, 25.4, 31.8] } }),
    create(app) {
      const el = U.h('<div class="ofx-doc"><div class="ofx-doc-zoom"><div class="ofx-doc-pages"></div><div class="ofx-doc-flow" contenteditable="true" spellcheck="false"></div></div></div>');
      const zoomEl = el.querySelector('.ofx-doc-zoom'), pagesEl = el.querySelector('.ofx-doc-pages'), flow = el.querySelector('.ofx-doc-flow');
      const ed = { el, flow, app };
      let page, zoom = 1, pageCount = 1;

      /* ---------- 页面几何 ---------- */
      function geo() {
        let [w, h] = SIZES[page.size] || SIZES.A4;
        if (page.orient === 'landscape') [w, h] = [h, w];
        const m = page.margin.map(x => x * MM);
        return { W: Math.round(w * MM), H: Math.round(h * MM), mt: m[0], mr: m[1], mb: m[2], ml: m[3] };
      }
      ed.geo = geo;
      function applyPage() {
        const g = geo();
        zoomEl.style.width = g.W + 'px';
        flow.style.padding = g.mt + 'px ' + g.mr + 'px ' + g.mb + 'px ' + g.ml + 'px';
        layout();
      }
      /* ---------- 分页 ---------- */
      let layoutQueued = false;
      function layout() {
        layoutQueued = false;
        const g = geo(), usable = g.H - g.mt - g.mb;
        flow.querySelectorAll(':scope > [data-ofx-pm]').forEach(b => { b.style.marginTop = ''; b.removeAttribute('data-ofx-pm'); if (!b.getAttribute('style')) b.removeAttribute('style'); });
        let forceNext = false;
        for (const b of flow.children) {
          const top = b.offsetTop, hgt = b.offsetHeight;
          const pi = Math.floor(top / (g.H + GAP));
          const pageStart = pi * (g.H + GAP), limit = pageStart + g.H - g.mb;
          let push = 0;
          if (forceNext) push = (pi + 1) * (g.H + GAP) + g.mt - top;
          else if (top + hgt > limit + 1 && hgt <= usable) push = (pi + 1) * (g.H + GAP) + g.mt - top;
          else if (top < pageStart + g.mt && pi > 0 && top > pageStart - GAP) push = pageStart + g.mt - top;  // 落在页间缝里
          forceNext = b.classList.contains('ofx-pb');
          if (push > 0) { const cur = parseFloat(getComputedStyle(b).marginTop) || 0; b.style.marginTop = (cur + push) + 'px'; b.setAttribute('data-ofx-pm', push); }
        }
        const last = flow.lastElementChild, total = last ? last.offsetTop + last.offsetHeight : 0;
        const n = Math.max(1, Math.ceil((total + 1) / (g.H + GAP)));
        flow.style.minHeight = (n * (g.H + GAP) - GAP) + 'px';
        if (n !== pageCount || pagesEl.children.length !== n || pagesEl.dataset.k !== g.W + 'x' + g.H) {
          pageCount = n; pagesEl.dataset.k = g.W + 'x' + g.H;
          let s = '';
          for (let i = 0; i < n; i++) s += '<div class="ofx-paper" style="top:' + i * (g.H + GAP) + 'px;height:' + g.H + 'px"><span class="ofx-pnum" style="bottom:' + Math.max(12, g.mb / 2 - 8) + 'px">' + (i + 1) + '</span></div>';
          pagesEl.innerHTML = s;
        }
        status();
      }
      ed.layout = () => { if (!layoutQueued) { layoutQueued = true; requestAnimationFrame(layout); } };
      ed.pageCount = () => pageCount;
      function curPage() {
        const sel = window.getSelection(); if (!sel.rangeCount || !flow.contains(sel.anchorNode)) return 1;
        const r = sel.getRangeAt(0).getBoundingClientRect(), fr = flow.getBoundingClientRect();
        const k = fr.height / (flow.offsetHeight || 1);
        if (!r.height && !r.top) return 1;
        return Math.min(pageCount, Math.floor(((r.top - fr.top) / k) / (geo().H + GAP)) + 1);
      }
      function status() {
        if (!app.setStatus) return;
        const st = ed.counts();
        app.setStatus('第 ' + curPage() + ' 页，共 ' + pageCount + ' 页<span class="ofx-st-gap"></span>' + st.words + ' 个字' + (app.opts.mobile ? '' : '<span class="ofx-st-gap"></span>中文(中国)'),
          app.el.querySelector('.ofx-zr') ? null : '<button class="ofx-zb" data-z="-1">−</button><input type="range" class="ofx-zr" min="30" max="300" step="10" value="100"><button class="ofx-zb" data-z="1">+</button><span class="ofx-zp">100%</span>');
        const zr = app.el.querySelector('.ofx-zr'), zp = app.el.querySelector('.ofx-zp');
        if (zr && document.activeElement !== zr) zr.value = Math.round(zoom * 100);
        if (zp) zp.textContent = Math.round(zoom * 100) + '%';
      }
      ed.status = status;
      ed.counts = function () {
        const txt = flow.innerText || '';
        const cjk = (txt.match(/[㐀-鿿豈-﫿　-〿＀-￯]/g) || []).length;
        const latin = (txt.replace(/[㐀-鿿豈-﫿　-〿＀-￯]/g, ' ').match(/[A-Za-z0-9_'’\-]+/g) || []).length;
        return { words: cjk + latin, chars: txt.replace(/\s/g, '').length, charsSp: txt.replace(/\n/g, '').length, paras: [...flow.children].filter(b => (b.innerText || '').trim()).length, pages: pageCount };
      };
      ed.setZoom = z => { zoom = Math.max(0.3, Math.min(3, z)); zoomEl.style.zoom = zoom; status(); };
      ed.getZoom = () => zoom;
      ed.fitWidth = () => { const g = geo(); ed.setZoom(Math.max(0.3, Math.min(1, (el.clientWidth - (app.opts.mobile ? 16 : 48)) / g.W))); };

      /* ---------- 历史（自己维护，execCommand 和 DOM 改动统一撤销） ---------- */
      let hist = [], hi = -1, pend = null;
      function snap() { return { html: flow.innerHTML, sel: textOffsets(flow) }; }
      function record() {
        clearTimeout(pend); pend = null;
        const s = snap();
        if (hi >= 0 && hist[hi].html === s.html) { hist[hi].sel = s.sel; return; }
        hist = hist.slice(0, hi + 1); hist.push(s); if (hist.length > 200) hist.shift(); hi = hist.length - 1;
      }
      ed.record = record;
      function restore(s) { flow.innerHTML = s.html; flow.focus(); setOffsets(flow, s.sel); ed.layout(); app.setDirty(true); }
      ed.undo = () => { if (pend) record(); if (hi > 0) { hi--; restore(hist[hi]); } };
      ed.redo = () => { if (hi < hist.length - 1) { hi++; restore(hist[hi]); } };
      ed.canUndo = () => hi > 0 || !!pend;
      ed.canRedo = () => hi < hist.length - 1;
      /* 改动包装：先记一步，执行，再记一步 */
      ed.change = function (fn) {
        if (pend) record();
        ed.restoreSel();
        fn();
        record(); app.setDirty(true); ed.layout();
      };
      app.listen(flow, 'input', () => { clearTimeout(pend); pend = setTimeout(record, 450); app.setDirty(true); ed.layout(); });

      /* ---------- 选区记忆（点工具栏/对话框后还能作用到原选区） ---------- */
      let lastRange = null;
      ed.saveSel = () => { const s = window.getSelection(); if (s.rangeCount && flow.contains(s.getRangeAt(0).commonAncestorContainer)) lastRange = s.getRangeAt(0).cloneRange(); };
      ed.restoreSel = () => {
        const s = window.getSelection();
        if (s.rangeCount && flow.contains(s.getRangeAt(0).commonAncestorContainer)) return;
        flow.focus({ preventScroll: true });
        if (lastRange && flow.contains(lastRange.commonAncestorContainer)) { s.removeAllRanges(); s.addRange(lastRange); }
      };
      app.listen(document, 'selectionchange', () => { ed.saveSel(); if (flow.contains(document.activeElement) || document.activeElement === flow) app.emit('change'); });
      app.listen(flow, 'keyup', status); app.listen(flow, 'mouseup', status);

      ed.exec = (cmd, val) => ed.change(() => { try { document.execCommand('styleWithCSS', false, true); document.execCommand(cmd, false, val == null ? null : val); } catch (e) { /* 忽略 */ } });
      ed.q = cmd => { try { return document.queryCommandState(cmd); } catch (e) { return false; } };
      /* 对选区套 inline 样式（字号等 execCommand 做不到的） */
      ed.styleSel = function (prop, value) {
        ed.change(() => {
          const sel = window.getSelection(); if (!sel.rangeCount) return;
          if (sel.isCollapsed) {   // 光标：插入一个带样式的零宽空间，接着输入就用新样式
            const sp = document.createElement('span'); sp.style[prop] = value; sp.textContent = '​';
            const r = sel.getRangeAt(0); r.insertNode(sp); r.setStart(sp.firstChild, 1); r.collapse(true); sel.removeAllRanges(); sel.addRange(r); return;
          }
          document.execCommand('styleWithCSS', false, false);
          document.execCommand('fontSize', false, '7');
          flow.querySelectorAll('font[size="7"]').forEach(f => {
            const sp = document.createElement('span'); sp.style[prop] = value;
            if (f.color) sp.style.color = f.color; if (f.face) sp.style.fontFamily = f.face;
            while (f.firstChild) sp.appendChild(f.firstChild);
            sp.querySelectorAll('span').forEach(x => { if (x.style[prop]) x.style[prop] = ''; });
            f.replaceWith(sp);
          });
          document.execCommand('styleWithCSS', false, true);
        });
      };
      /* 选区涉及的段落级块 */
      ed.blocks = function () {
        const sel = window.getSelection(); ed.restoreSel();
        if (!sel.rangeCount) return [];
        const r = sel.getRangeAt(0), out = [];
        flow.querySelectorAll('p,h1,h2,h3,h4,h5,h6,li,blockquote,pre,div:not(.ofx-doc-flow)').forEach(b => { if (r.intersectsNode(b) && !b.querySelector('p,h1,h2,h3,h4,li,div')) out.push(b); });
        if (!out.length) {
          let n = r.startContainer; while (n && n !== flow && !(n.nodeType === 1 && /^(P|H\d|LI|BLOCKQUOTE|PRE|DIV)$/.test(n.tagName))) n = n.parentNode;
          if (n && n !== flow) out.push(n);
          else { ed.exec('formatBlock', 'p'); return ed.blocks(); }
        }
        return out;
      };
      ed.anchorEl = function () {
        const sel = window.getSelection(); let n = sel.rangeCount ? sel.getRangeAt(0).startContainer : null;
        if (!n || !flow.contains(n)) n = lastRange ? lastRange.startContainer : flow;
        return n.nodeType === 1 ? n : n.parentNode;
      };

      /* ---------- 粘贴：清理外来 HTML ---------- */
      app.listen(flow, 'paste', e => {
        const dt = e.clipboardData; if (!dt) return;
        e.preventDefault();
        const img = [...(dt.items || [])].find(i => i.type.startsWith('image/'));
        if (img) { const f = img.getAsFile(); const rd = new FileReader(); rd.onload = () => ed.insertImage(rd.result); rd.readAsDataURL(f); return; }
        const html = dt.getData('text/html');
        if (html) ed.exec('insertHTML', O.cleanHtml(html.replace(/<!--[\s\S]*?-->/g, '')));
        else ed.exec('insertText', dt.getData('text/plain'));
      });
      app.listen(flow, 'copy', () => { const s = window.getSelection(); if (s.rangeCount) { const d = document.createElement('div'); d.appendChild(s.getRangeAt(0).cloneContents()); O._clip = { html: d.innerHTML, text: s.toString() }; } });
      app.listen(flow, 'cut', () => { const s = window.getSelection(); if (s.rangeCount) { const d = document.createElement('div'); d.appendChild(s.getRangeAt(0).cloneContents()); O._clip = { html: d.innerHTML, text: s.toString() }; } app.setDirty(true); ed.layout(); });

      /* ---------- 数据 ---------- */
      ed.getData = function () {
        const c = flow.cloneNode(true);
        c.querySelectorAll('[data-ofx-pm]').forEach(b => { b.style.marginTop = ''; b.removeAttribute('data-ofx-pm'); if (!b.getAttribute('style')) b.removeAttribute('style'); });
        c.querySelectorAll('.ofx-img-sel').forEach(b => b.classList.remove('ofx-img-sel'));
        return { html: c.innerHTML.replace(/​/g, ''), page: Object.assign({}, page) };
      };
      ed.setData = function (d) {
        page = Object.assign(O.kinds.doc.blank().page, d.page || {});
        flow.innerHTML = O.cleanHtml(d.html || '<p><br></p>') || '<p><br></p>';
        hist = []; hi = -1; record();
        applyPage();
      };
      ed.page = () => page;
      ed.setPage = p => { ed.change(() => {}); page = Object.assign({}, page, p); applyPage(); app.setDirty(true); };
      ed.focus = () => { flow.focus({ preventScroll: true }); };
      ed.destroy = () => { clearTimeout(pend); };
      app.listen(el, 'click', e => { const z = e.target.closest('.ofx-zb'); if (z) ed.setZoom(Math.round((zoom + 0.1 * +z.dataset.z) * 10) / 10); });
      app.listen(app.el, 'input', e => { if (e.target.classList && e.target.classList.contains('ofx-zr')) { zoom = +e.target.value / 100; zoomEl.style.zoom = zoom; const p = app.el.querySelector('.ofx-zp'); if (p) p.textContent = e.target.value + '%'; } });
      app.listen(app.el, 'change', e => { if (e.target.classList && e.target.classList.contains('ofx-zr')) ed.setZoom(+e.target.value / 100); });

      ed.setData(app.data);
      O.docExtras(ed, app);           // doc2.js：命令表、查找替换、图片表格、打印预览、导出、ui
      if (app.opts.mobile) setTimeout(ed.fitWidth, 30);
      if (window.ResizeObserver) { const ro = new ResizeObserver(() => { if (app.opts.mobile) ed.fitWidth(); }); ro.observe(el); app.disposers.push(() => ro.disconnect()); }
      return ed;
    }
  };
})();
