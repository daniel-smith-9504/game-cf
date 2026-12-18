/* ===========================================================
   OSSim 图片编辑引擎 · markup.js —— 标注：画笔、荧光笔、文字、箭头、矩形、橡皮擦
   标注存为画框像素坐标；绘制中的一笔放在 E.live，只重画标注层，松手才进历史。
   =========================================================== */
(function () {
  'use strict';
  const I = window.OSSim.imaging._;
  const KINDS = [['pen', '画笔'], ['hl', '荧光笔'], ['text', '文字'], ['arrow', '箭头'], ['rect', '矩形'], ['eraser', '橡皮擦']];
  const COLORS = ['#000000', '#ffffff', '#e5312b', '#ff8a00', '#ffd400', '#2fbf4a', '#1a73e8', '#8e44ef'];

  I.tools.markup = function (E) {
    const el = I.h('<div class="oi-markup"><div class="oi-sec">标注</div>' +
      '<div class="oi-kinds">' + KINDS.map(k => '<button class="oi-tb" data-mk="' + k[0] + '" title="' + k[1] + '">' + I.icon(k[0]) + '<span>' + k[1] + '</span></button>').join('') + '</div>' +
      '<div class="oi-sec oi-col-sec">颜色</div><div class="oi-colors">' + COLORS.map(c => '<button class="oi-sw" data-col="' + c + '" title="' + c + '" style="--oi-sw:' + c + '"></button>').join('') +
      '<label class="oi-sw oi-sw-any" title="自定义颜色"><input type="color" value="#e5312b"></label></div>' +
      '<div class="oi-msize"></div>' +
      '<div class="oi-foot"><button class="oi-btn oi-sm" data-c="last">' + I.icon('undo', 14) + '<span>撤销上一笔</span></button>' +
      '<button class="oi-btn oi-sm" data-c="clear">' + I.icon('clear', 14) + '<span>清除标注</span></button></div>' +
      '<div class="oi-hint"></div></div>');
    const ov = E.overlay('oi-mk-ov');
    const hint = el.querySelector('.oi-hint'), picker = el.querySelector('input[type=color]');
    const T = { kind: 'pen', size: { pen: 4, hl: 22, text: 28, arrow: 4, rect: 4, eraser: 16 },
      color: { pen: '#e5312b', hl: '#ffd400', text: '#e5312b', arrow: '#e5312b', rect: '#1a73e8', eraser: '' } };
    const HINTS = { pen: '在图片上拖动来画线', hl: '拖动涂抹以突出显示', text: '点击图片放置文字，回车完成（Shift+回车换行）', arrow: '拖动画出箭头', rect: '拖动画出矩形框', eraser: '点击或划过标注将其擦除' };

    const size = I.slider({
      label: '粗细', min: 1, max: 60, def: 4, fmt: v => v + ' px',
      onInput(v) { T.size[T.kind] = v; if (textEl) styleText(); },
      onChange(v) { T.size[T.kind] = v; if (textEl) textEl.focus({ preventScroll: true }); }
    });
    el.querySelector('.oi-msize').appendChild(size.el);

    function sync() {
      el.querySelectorAll('[data-mk]').forEach(b => b.classList.toggle('oi-on', b.dataset.mk === T.kind));
      const col = T.color[T.kind];
      el.querySelectorAll('[data-col]').forEach(b => b.classList.toggle('oi-on', b.dataset.col === col));
      el.querySelector('.oi-sw-any').classList.toggle('oi-on', !!col && COLORS.indexOf(col) < 0);
      if (col) picker.value = col;
      el.classList.toggle('oi-erasing', T.kind === 'eraser');
      size.el.querySelector('.oi-sl-l span').textContent = T.kind === 'text' ? '字号' : T.kind === 'eraser' ? '橡皮大小' : '粗细';
      size.input.min = T.kind === 'text' ? 10 : 1; size.input.max = T.kind === 'text' ? 120 : 60;
      size.set(T.size[T.kind]);
      hint.textContent = HINTS[T.kind];
      ov.dataset.kind = T.kind;
      const n = E.st.marks.length;
      el.querySelector('[data-c="last"]').disabled = el.querySelector('[data-c="clear"]').disabled = !n;
    }
    function setColor(c) {
      if (T.kind === 'eraser') T.kind = 'pen';
      T.color[T.kind] = c;
      if (textEl) { styleText(); textEl.focus({ preventScroll: true }); }
      sync();
    }

    el.addEventListener('click', e => {
      const k = e.target.closest('[data-mk]'), sw = e.target.closest('[data-col]'), c = e.target.closest('[data-c]');
      if (k) { flush(); T.kind = k.dataset.mk; sync(); }
      else if (sw) setColor(sw.dataset.col);
      else if (c && !c.disabled) {
        flush();
        if (c.dataset.c === 'last') E.st.marks.pop(); else E.st.marks = [];
        E.commit(); E.render(E.R.MARKS); sync();
      }
    });
    picker.addEventListener('input', () => setColor(picker.value));

    /* ---------- 文字输入框 ---------- */
    let textEl = null, textAt = null;
    function styleText() {
      const fs = T.size.text;
      textEl.style.fontSize = fs + 'px'; textEl.style.color = T.color.text;
      textEl.style.width = '4px'; textEl.style.height = 'auto';
      textEl.style.width = Math.max(fs, textEl.scrollWidth + 4) + 'px';
      textEl.style.height = textEl.scrollHeight + 'px';
    }
    function openText(p) {
      flush();
      const g = E.view.region, css = E.view.css;
      textAt = { p, css };
      textEl = I.h('<textarea class="oi-textin" rows="1" spellcheck="false" placeholder="输入文字"></textarea>');
      textEl.style.left = (p[0] - g.x) * css + 'px'; textEl.style.top = (p[1] - g.y) * css + 'px';
      textEl.style.fontFamily = I.render.FONT;
      ov.appendChild(textEl);
      styleText();
      textEl.addEventListener('input', styleText);
      textEl.addEventListener('keydown', e => {
        e.stopPropagation();
        if (e.isComposing || e.keyCode === 229) return;
        if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); flush(); E.root.focus({ preventScroll: true }); }
        else if (e.key === 'Escape') { e.preventDefault(); closeText(); E.root.focus({ preventScroll: true }); }
      });
      textEl.addEventListener('blur', e => { if (e.relatedTarget && el.contains(e.relatedTarget)) return; setTimeout(() => { if (textEl && document.activeElement !== textEl) flush(); }, 0); });
      textEl.addEventListener('pointerdown', e => e.stopPropagation());
      setTimeout(() => textEl && textEl.focus({ preventScroll: true }), 0);
    }
    function closeText() { if (textEl) { textEl.remove(); textEl = null; textAt = null; } }
    function flush() {
      if (!textEl) return;
      const txt = textEl.value.replace(/\s+$/, ''), at = textAt;
      closeText();
      if (!txt.trim()) return;
      E.st.marks.push({ t: 'text', c: T.color.text, w: 0, size: T.size.text / at.css, a: at.p, text: txt });
      E.commit(); E.render(E.R.MARKS); sync();
    }

    /* ---------- 绘制 ---------- */
    let d = null;
    function erase(p) {
      const i = I.render.hitMark(E.st.marks, p, T.size.eraser / 2 / E.view.css);
      if (i >= 0) { E.st.marks.splice(i, 1); d.erased = true; E.render(E.R.MARKS); }
    }
    ov.addEventListener('pointerdown', e => {
      if (e.button || d) return;
      e.preventDefault();
      const p = E.toFrame(e), k = T.kind, w = T.size[k] / E.view.css;
      if (k === 'text') { d = { k, id: e.pointerId, p, x: e.clientX, y: e.clientY }; }
      else {
        if (textEl) flush();
        d = { k, id: e.pointerId };
        if (k === 'pen' || k === 'hl') E.live = { t: k, c: T.color[k], w, pts: [p] };
        else if (k === 'arrow' || k === 'rect') E.live = { t: k, c: T.color[k], w, a: p, b: p };
        else erase(p);
        E.render(E.R.MARKS);
      }
      try { ov.setPointerCapture(e.pointerId); } catch (err) { /* 忽略 */ }
    });
    ov.addEventListener('pointermove', e => {
      if (!d || e.pointerId !== d.id) return;
      const p = E.toFrame(e), L = E.live;
      if (d.k === 'eraser') { erase(p); return; }
      if (!L) return;
      if (L.pts) {
        const q = L.pts[L.pts.length - 1];
        if (Math.hypot(p[0] - q[0], p[1] - q[1]) * E.view.css < 1.5) return;
        L.pts.push(p);
      } else {
        if (e.shiftKey && L.t === 'rect') { const s = Math.max(Math.abs(p[0] - L.a[0]), Math.abs(p[1] - L.a[1])); L.b = [L.a[0] + Math.sign(p[0] - L.a[0]) * s, L.a[1] + Math.sign(p[1] - L.a[1]) * s]; }
        else L.b = p;
      }
      E.render(E.R.MARKS);
    });
    function end(e) {
      if (!d || e.pointerId !== d.id) return;
      const dd = d, L = E.live;
      d = null; E.live = null;
      if (dd.k === 'text') {
        if (e.type === 'pointerup' && Math.hypot(e.clientX - dd.x, e.clientY - dd.y) < 12) openText(dd.p);
        return;
      }
      if (dd.k === 'eraser') { if (dd.erased) { E.commit(); sync(); } return; }
      if (L && e.type === 'pointerup') {
        const ok = L.pts ? true : Math.hypot(L.b[0] - L.a[0], L.b[1] - L.a[1]) * E.view.css >= 4;
        if (ok) { E.st.marks.push(L); E.commit(); }
      }
      E.render(E.R.MARKS); sync();
    }
    ov.addEventListener('pointerup', end);
    ov.addEventListener('pointercancel', end);

    sync();
    return {
      el, sync, flush,
      enter() { ov.hidden = false; sync(); },
      leave() { flush(); ov.hidden = true; if (d) { d = null; E.live = null; } },
      onRender() {
        /* 视图尺寸变化时让正在输入的文字框跟着走 */
        if (textEl && textAt) {
          const g = E.view.region, css = E.view.css;
          textEl.style.left = (textAt.p[0] - g.x) * css + 'px'; textEl.style.top = (textAt.p[1] - g.y) * css + 'px';
          textAt.css = css;
        }
      },
      destroy: closeText
    };
  };
})();
