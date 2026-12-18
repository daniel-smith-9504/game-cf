/* ===========================================================
   OSSim 共享办公引擎 · 演示引擎（核心）：缩略图列表、画布、文本框/图片/形状的选中拖动缩放、文字编辑、撤销
   坐标：16:9 画布 960×540，4:3 画布 720×540
   =========================================================== */
(function () {
  'use strict';
  const O = OSSim.office, U = OSSim.u, esc = U.esc;
  const SW = r => r === '4:3' ? 720 : 960, SH = 540;
  const PH = { title: '单击此处添加标题', sub: '单击此处添加副标题', body: '单击此处添加文本', text: '' };
  O.SLIDE_LAYOUTS = [['title', '标题幻灯片'], ['content', '标题和内容'], ['two', '两栏内容'], ['titleonly', '仅标题'], ['blank', '空白']];
  let uid = Date.now() % 1e6;
  const nid = () => 'i' + (uid++).toString(36);
  O.slideLayout = function (layout, ratio) {
    const W = SW(ratio), m = 60, cw = W - 2 * m;
    const T = (role, x, y, w, h, fs, al) => ({ id: nid(), t: 'text', role, x, y, w, h, fs, al, html: '' });
    switch (layout) {
      case 'title': return [T('title', m + 20, 160, cw - 40, 130, 44, 'center'), T('sub', m + 80, 300, cw - 160, 70, 24, 'center')];
      case 'content': return [T('title', m, 28, cw, 90, 36), T('body', m, 130, cw, 370, 22)];
      case 'two': return [T('title', m, 28, cw, 90, 36), T('body', m, 130, cw / 2 - 15, 370, 20), T('body', m + cw / 2 + 15, 130, cw / 2 - 15, 370, 20)];
      case 'titleonly': return [T('title', m, 28, cw, 90, 36)];
      default: return [];
    }
  };
  O.newSlide = (layout, ratio) => ({ layout, trans: 'none', notes: '', items: O.slideLayout(layout, ratio) });

  /* 把一张幻灯片画成 DOM（编辑、缩略图、放映共用） */
  O.renderSlide = function (slide, theme, ratio, opts) {
    opts = opts || {};
    const el = U.h('<div class="ofx-slide ofx-th-' + (theme || 'office') + '" style="width:' + SW(ratio) + 'px;height:' + SH + 'px"><div class="ofx-sl-deco"></div></div>');
    if (slide.bg) el.style.background = slide.bg;
    slide.items.forEach(it => {
      if (opts.show && it.t === 'text' && !String(it.html || '').replace(/<[^>]*>|&nbsp;|\s/g, '')) return;
      const d = U.h('<div class="ofx-it ofx-it-' + it.t + (it.role ? ' ofx-r-' + it.role : '') + '" data-id="' + it.id + '"></div>');
      Object.assign(d.style, { left: it.x + 'px', top: it.y + 'px', width: it.w + 'px', height: it.h + 'px' });
      if (it.t === 'text' || it.t === 'shape') {
        const tx = U.h('<div class="ofx-tx"></div>');
        tx.innerHTML = it.html || '';
        if (it.t === 'text' && PH[it.role] && !opts.show) tx.setAttribute('data-ph', PH[it.role]);
        if (it.fs) tx.style.fontSize = it.fs + 'px';
        if (it.al) tx.style.textAlign = it.al;
        if (it.color) tx.style.color = it.color;
        if (it.t === 'shape') { d.classList.add('ofx-sh-' + (it.shape || 'rect')); d.style.background = it.fill || 'var(--ofx-th-accent)'; tx.style.color = it.color || '#fff'; }
        d.appendChild(tx);
      } else if (it.t === 'image') d.innerHTML = '<img src="' + esc(it.src) + '" alt="" draggable="false">';
      el.appendChild(d);
    });
    return el;
  };

  O.kinds.slides = {
    blank: () => ({ theme: 'office', ratio: '16:9', slides: [O.newSlide('title', '16:9')] }),
    create(app) {
      const el = U.h('<div class="ofx-slides"><div class="ofx-sl-list" tabindex="-1"></div><div class="ofx-sl-main"><div class="ofx-sl-stage" tabindex="-1"><div class="ofx-sl-fit"></div></div>' +
        '<div class="ofx-sl-notes"><textarea placeholder="单击此处添加备注" spellcheck="false"></textarea></div></div></div>');
      const list = el.querySelector('.ofx-sl-list'), stage = el.querySelector('.ofx-sl-stage'), fit = el.querySelector('.ofx-sl-fit'), notes = el.querySelector('.ofx-sl-notes textarea');
      const ed = { el, app };
      let deck, cur = 0, selId = null, editingId = null, scale = 1;
      ed.deck = () => deck; ed.cur = () => cur; ed.slide = () => deck.slides[cur];
      ed.selItem = () => selId ? ed.slide().items.find(i => i.id === selId) : null;
      ed.editing = () => !!editingId;

      /* ---------- 历史 ---------- */
      let hist = [], hi = -1;
      function record() { const s = JSON.stringify(deck); if (hi >= 0 && hist[hi] === s) return; hist = hist.slice(0, hi + 1); hist.push(s); if (hist.length > 80) hist.shift(); hi = hist.length - 1; }
      const restore = () => { deck = JSON.parse(hist[hi]); cur = Math.min(cur, deck.slides.length - 1); selId = null; editingId = null; ed.render(); app.setDirty(true); };
      ed.undo = () => { syncText(); record(); if (hi > 0) { hi--; restore(); } };
      ed.redo = () => { if (hi < hist.length - 1) { hi++; restore(); } };
      ed.canUndo = () => hi > 0 || !!editingId; ed.canRedo = () => hi < hist.length - 1;
      ed.commit = (fn, keepSel) => { syncText(); fn && fn(); record(); app.setDirty(true); ed.render(keepSel); app.emit('change'); };

      /* ---------- 渲染 ---------- */
      function fitStage() {
        const W = SW(deck.ratio), pad = app.opts.mobile ? 12 : 36;
        scale = Math.max(0.1, Math.min((stage.clientWidth - pad) / W, (stage.clientHeight - pad) / SH));
        fit.style.width = W * scale + 'px'; fit.style.height = SH * scale + 'px';
        const s = fit.firstChild; if (s) s.style.transform = 'scale(' + scale + ')';
      }
      ed.renderList = function () {
        const W = SW(deck.ratio), k = (app.opts.mobile ? 96 : 160) / W;
        list.innerHTML = '';
        deck.slides.forEach((s, i) => {
          const th = U.h('<div class="ofx-thumb' + (i === cur ? ' ofx-cur' : '') + '" data-i="' + i + '"><span class="ofx-tn">' + (i + 1) + (s.trans && s.trans !== 'none' ? '<i>★</i>' : '') + '</span><div class="ofx-tbox" style="width:' + W * k + 'px;height:' + SH * k + 'px"></div></div>');
          const sl = O.renderSlide(s, deck.theme, deck.ratio, { show: false }); sl.style.transform = 'scale(' + k + ')';
          th.querySelector('.ofx-tbox').appendChild(sl); list.appendChild(th);
        });
      };
      ed.render = function (keepSel) {
        if (!keepSel) { if (!ed.slide().items.some(i => i.id === selId)) selId = null; editingId = null; }
        fit.innerHTML = '';
        const s = O.renderSlide(ed.slide(), deck.theme, deck.ratio);
        s.classList.add('ofx-edit'); fit.appendChild(s);
        fitStage(); ed.renderList(); markSel();
        notes.value = ed.slide().notes || '';
        status();
      };
      function status() { app.setStatus && app.setStatus('幻灯片 第 ' + (cur + 1) + ' 张，共 ' + deck.slides.length + ' 张<span class="ofx-st-gap"></span>' + esc((O.SLIDE_THEMES.find(t => t[0] === deck.theme) || [, ''])[1]), ''); }
      ed.status = status;
      function itemEl(id) { return fit.querySelector('.ofx-it[data-id="' + id + '"]'); }
      function markSel() {
        fit.querySelectorAll('.ofx-it').forEach(d => { d.classList.toggle('ofx-sel', d.dataset.id === selId); d.querySelectorAll('.ofx-hd').forEach(h => h.remove()); });
        const d = selId && itemEl(selId);
        if (d && !editingId) ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'].forEach(p => d.appendChild(U.h('<i class="ofx-hd ofx-hd-' + p + '" data-hd="' + p + '"></i>')));
      }
      ed.go = i => { syncText(); cur = Math.max(0, Math.min(deck.slides.length - 1, i)); selId = null; ed.render(); const t = list.children[cur]; t && t.scrollIntoView({ block: 'nearest' }); app.emit('change'); };
      ed.select = id => { if (editingId && editingId !== id) stopEdit(); selId = id; markSel(); app.emit('change'); };

      /* ---------- 文字编辑 ---------- */
      function syncText() {
        if (!editingId) return;
        const d = itemEl(editingId), it = ed.slide().items.find(i => i.id === editingId);
        if (d && it) it.html = O.cleanHtml(d.querySelector('.ofx-tx').innerHTML.replace(/​/g, ''));
      }
      ed.syncText = syncText;
      function startEdit(id, atEnd) {
        const d = itemEl(id), it = ed.slide().items.find(i => i.id === id); if (!d || !it || it.t === 'image') return;
        editingId = id; selId = id; markSel();
        d.classList.add('ofx-editing');
        const tx = d.querySelector('.ofx-tx'); tx.contentEditable = 'true'; tx.focus();
        if (atEnd !== false) { const r = document.createRange(); r.selectNodeContents(tx); r.collapse(false); const s = window.getSelection(); s.removeAllRanges(); s.addRange(r); }
        app.emit('change');
      }
      function stopEdit() {
        if (!editingId) return;
        syncText(); const id = editingId; editingId = null;
        record(); app.setDirty(true);
        const d = itemEl(id);
        // 文字框里有焦点时，关掉 contentEditable 会把焦点丢到 body，之后 Delete/Ctrl+M/F5/Ctrl+S 都收不到；把焦点交还给编辑区
        const hadFocus = !!(d && d.contains(document.activeElement));
        if (d) { d.classList.remove('ofx-editing'); d.querySelector('.ofx-tx').contentEditable = 'false'; }
        if (hadFocus) stage.focus({ preventScroll: true });
        ed.renderList(); markSel();
      }
      ed.startEdit = startEdit; ed.stopEdit = stopEdit;
      /* 对文本框执行格式命令：没在编辑就先全选它的文字 */
      ed.textExec = function (cmd, val) {
        const it = ed.selItem(); if (!it || it.t === 'image') return;
        const wasEditing = !!editingId;
        if (!wasEditing) { startEdit(it.id); const tx = itemEl(it.id).querySelector('.ofx-tx'); const r = document.createRange(); r.selectNodeContents(tx); const s = window.getSelection(); s.removeAllRanges(); s.addRange(r); }
        try { document.execCommand('styleWithCSS', false, true); document.execCommand(cmd, false, val == null ? null : val); } catch (e) { /* 忽略 */ }
        syncText(); app.setDirty(true);
        if (!wasEditing) stopEdit();
      };
      app.listen(fit, 'input', () => { app.setDirty(true); });

      /* ---------- 指针：选中、拖动、缩放（拖动中只改 transform/尺寸，松手才写数据） ---------- */
      app.listen(stage, 'pointerdown', e => {
        if (e.button > 0) return;
        const d = e.target.closest('.ofx-it');
        if (!d) { if (editingId) stopEdit(); ed.select(null); stage.focus({ preventScroll: true }); return; }
        const id = d.dataset.id, it = ed.slide().items.find(i => i.id === id);
        if (editingId === id) return;              // 编辑中：交给文字光标
        const hd = e.target.closest('[data-hd]');
        if (!hd && selId === id && it.t !== 'image' && e.detail >= 1 && d.classList.contains('ofx-sel') && e.pointerType !== 'touch' && e.target.closest('.ofx-tx') && d.dataset.clickOnce) { e.preventDefault(); startEdit(id); return; }
        e.preventDefault();
        if (editingId) stopEdit();
        ed.select(id); stage.focus({ preventScroll: true });
        const sx = e.clientX, sy = e.clientY, k = scale * (fit.getBoundingClientRect().width / (fit.offsetWidth || 1));
        const o = { x: it.x, y: it.y, w: it.w, h: it.h }, n = Object.assign({}, o);
        let moved = false;
        const mv = ev => {
          const dx = (ev.clientX - sx) / k, dy = (ev.clientY - sy) / k;
          if (!moved && Math.hypot(dx, dy) * scale < 3) return; moved = true;
          if (!hd) { n.x = Math.round(o.x + dx); n.y = Math.round(o.y + dy); d.style.transform = 'translate(' + (n.x - o.x) + 'px,' + (n.y - o.y) + 'px)'; return; }
          const p = hd.dataset.hd;
          if (p.includes('e')) n.w = Math.max(20, Math.round(o.w + dx));
          if (p.includes('s')) n.h = Math.max(16, Math.round(o.h + dy));
          if (p.includes('w')) { n.w = Math.max(20, Math.round(o.w - dx)); n.x = o.x + o.w - n.w; }
          if (p.includes('n')) { n.h = Math.max(16, Math.round(o.h - dy)); n.y = o.y + o.h - n.h; }
          if (it.t === 'image' && p.length === 2) { const ar = o.h / o.w; n.h = Math.round(n.w * ar); if (p.includes('n')) n.y = o.y + o.h - n.h; }
          Object.assign(d.style, { left: n.x + 'px', top: n.y + 'px', width: n.w + 'px', height: n.h + 'px' });
        };
        const up = () => {
          window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up);
          if (moved) { d.style.transform = ''; ed.commit(() => Object.assign(it, n), true); }
          else { d.dataset.clickOnce = 1; setTimeout(() => { if (d) delete d.dataset.clickOnce; }, 900); }
        };
        window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
      });
      app.listen(stage, 'dblclick', e => { const d = e.target.closest('.ofx-it'); if (d && editingId !== d.dataset.id) startEdit(d.dataset.id); });
      app.listen(stage, 'keydown', e => {
        if (editingId) { if (e.key === 'Escape') { e.preventDefault(); stopEdit(); } return; }
        const it = ed.selItem();
        if (it && (e.key === 'Delete' || e.key === 'Backspace')) { e.preventDefault(); ed.commit(() => { ed.slide().items = ed.slide().items.filter(i => i !== it); }); return; }
        const mvk = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
        if (it && mvk) { e.preventDefault(); const s = e.shiftKey ? 10 : 2; ed.commit(() => { it.x += mvk[0] * s; it.y += mvk[1] * s; }, true); return; }
        if (it && (e.key === 'Enter' || e.key === 'F2')) { e.preventDefault(); startEdit(it.id); return; }
        if (!it && (e.key === 'PageDown' || e.key === 'ArrowDown')) { e.preventDefault(); ed.go(cur + 1); }
        if (!it && (e.key === 'PageUp' || e.key === 'ArrowUp')) { e.preventDefault(); ed.go(cur - 1); }
      });
      app.listen(notes, 'input', () => { ed.slide().notes = notes.value; app.setDirty(true); });
      app.listen(notes, 'change', () => record());

      /* ---------- 缩略图：点击切换，拖动排序 ---------- */
      app.listen(list, 'pointerdown', e => {
        const th = e.target.closest('.ofx-thumb'); if (!th || e.button > 0) return;
        const i = +th.dataset.i, sy = e.clientY;
        if (e.pointerType === 'touch') { const up0 = () => { list.removeEventListener('pointerup', up0); ed.go(i); }; list.addEventListener('pointerup', up0); return; }
        e.preventDefault(); ed.go(i); list.focus({ preventScroll: true });
        const k = list.getBoundingClientRect().height / (list.offsetHeight || 1), node = list.children[i];
        let dy = 0;
        const mv = ev => { dy = (ev.clientY - sy) / k; if (Math.abs(dy) > 4 && node) { node.style.transform = 'translateY(' + dy + 'px)'; node.classList.add('ofx-dragging'); } };
        const up = () => {
          window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up);
          if (!node || Math.abs(dy) <= 4) return;
          const hgt = node.offsetHeight || 100, to = Math.max(0, Math.min(deck.slides.length - 1, i + Math.round(dy / hgt)));
          node.style.transform = '';
          if (to !== i) { ed.commit(() => { const [s] = deck.slides.splice(i, 1); deck.slides.splice(to, 0, s); cur = to; }); } else node.classList.remove('ofx-dragging');
        };
        window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
      });
      app.listen(list, 'keydown', e => {
        if (e.key === 'ArrowDown' || e.key === 'PageDown') { e.preventDefault(); ed.go(cur + 1); }
        if (e.key === 'ArrowUp' || e.key === 'PageUp') { e.preventDefault(); ed.go(cur - 1); }
        if (e.key === 'Delete') { e.preventDefault(); ed.commands.delslide.run(); }
      });

      ed.getData = () => { syncText(); return JSON.parse(JSON.stringify(deck)); };
      ed.setData = d => {
        deck = JSON.parse(JSON.stringify(d && d.slides && d.slides.length ? d : O.kinds.slides.blank()));
        deck.slides.forEach(s => { if (!s.items && s.layout && s.layout !== 'blank') s.items = O.slideLayout(s.layout, deck.ratio); s.items = s.items || []; s.items.forEach(i => { i.id = i.id || nid(); }); });
        cur = 0; selId = null; editingId = null; hist = []; hi = -1; record(); ed.render();
      };
      ed.focus = () => { if (!editingId) stage.focus({ preventScroll: true }); };
      ed.nid = nid; ed.SW = () => SW(deck.ratio); ed.SH = SH;
      if (window.ResizeObserver) { const ro = new ResizeObserver(() => fitStage()); ro.observe(stage); app.disposers.push(() => ro.disconnect()); }
      O.slidesExtras(ed, app);     // slides2.js：命令、主题、切换效果、放映、ui
      ed.setData(app.data);
      return ed;
    }
  };
})();
