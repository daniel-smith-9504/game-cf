/* ===========================================================
   OSSim 共享办公引擎 · 幻灯片放映：全屏（不行就铺满应用）、键盘/点击/触屏滑动翻页、切换动画、结束页
   =========================================================== */
(function () {
  'use strict';
  const O = OSSim.office, U = OSSim.u;

  O.slideShow = function (ed, app, start, previewOnly) {
    ed.syncText && ed.syncText();
    const d = ed.getData(), W = ed.SW(), H = ed.SH;
    const ov = U.h('<div class="ofx-show" tabindex="0"><div class="ofx-show-stage"></div><div class="ofx-show-bar"><button data-a="prev" title="上一张">‹</button><span class="ofx-show-n"></span><button data-a="next" title="下一张">›</button><button data-a="exit" title="结束放映">✕</button></div></div>');
    const st = ov.querySelector('.ofx-show-stage'), num = ov.querySelector('.ofx-show-n');
    app.el.appendChild(ov);
    let i = start, end = false, k = 1, closed = false;
    function fitK() { k = Math.min(ov.clientWidth / W, ov.clientHeight / H); st.style.width = W * k + 'px'; st.style.height = H * k + 'px'; st.querySelectorAll('.ofx-slide').forEach(s => { s.style.transform = 'scale(' + k + ')'; }); }
    function show(n, dir) {
      if (n < 0) return;
      if (n >= d.slides.length) {
        if (previewOnly) { close(); return; }
        if (end) { close(); return; }
        end = true; st.innerHTML = '<div class="ofx-show-end">放映结束，单击鼠标退出。</div>'; num.textContent = ''; return;
      }
      end = false;
      const old = st.querySelector('.ofx-slide');
      const s = O.renderSlide(d.slides[n], d.theme, d.ratio, { show: true });
      s.style.transform = 'scale(' + k + ')';
      const tr = dir > 0 ? (d.slides[n].trans || 'none') : 'none';
      if (old && tr !== 'none') {
        s.classList.add('ofx-tr-' + tr); st.appendChild(s);
        setTimeout(() => { if (old.parentNode) old.remove(); s.classList.remove('ofx-tr-' + tr); }, 720);
      } else { st.innerHTML = ''; st.appendChild(s); }
      i = n; num.textContent = (n + 1) + ' / ' + d.slides.length;
      if (previewOnly) setTimeout(() => close(), 1300);
    }
    const next = () => show(end ? d.slides.length : i + 1, 1), prev = () => { if (end) { end = false; show(d.slides.length - 1, -1); } else show(i - 1, -1); };
    function close() {
      if (closed) return; closed = true;
      document.removeEventListener('fullscreenchange', onFs);
      if (document.fullscreenElement === ov) { try { document.exitFullscreen(); } catch (e) { /* 忽略 */ } }
      ov.remove(); ro && ro.disconnect();
      if (!previewOnly) ed.go(Math.min(i, d.slides.length - 1));
      app.focus();
    }
    function onFs() { if (!document.fullscreenElement && wasFull) close(); }
    let wasFull = false;
    document.addEventListener('fullscreenchange', onFs);
    if (!previewOnly && ov.requestFullscreen) ov.requestFullscreen().then(() => { wasFull = true; }).catch(() => {});
    ov.addEventListener('keydown', e => {
      e.stopPropagation();
      const kk = e.key;
      if (['ArrowRight', 'ArrowDown', 'PageDown', ' ', 'Enter', 'n', 'N'].includes(kk)) { e.preventDefault(); next(); }
      else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace', 'p', 'P'].includes(kk)) { e.preventDefault(); prev(); }
      else if (kk === 'Home') show(0, -1); else if (kk === 'End') show(d.slides.length - 1, -1);
      else if (kk === 'Escape') { e.preventDefault(); close(); }
    });
    /* 点击下一张；触屏左右滑动翻页，点左边三分之一上一张 */
    let sx = null, sy = 0, moved = false;
    ov.addEventListener('pointerdown', e => { if (e.target.closest('.ofx-show-bar')) return; sx = e.clientX; sy = e.clientY; moved = false; });
    ov.addEventListener('pointermove', e => { if (sx != null && Math.hypot(e.clientX - sx, e.clientY - sy) > 30) moved = true; });
    ov.addEventListener('pointerup', e => {
      if (sx == null) return;
      const dx = e.clientX - sx; sx = null;
      if (moved) { if (dx < -40) next(); else if (dx > 40) prev(); return; }
      if (e.button === 2) return;
      const r = ov.getBoundingClientRect();
      if (e.pointerType === 'touch' && e.clientX - r.left < r.width / 3) prev(); else next();
    });
    ov.addEventListener('contextmenu', e => { e.preventDefault(); prev(); });
    ov.querySelector('.ofx-show-bar').addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b) return; e.stopPropagation(); ({ prev, next, exit: close })[b.dataset.a](); });
    const ro = window.ResizeObserver ? new ResizeObserver(fitK) : null; ro && ro.observe(ov);
    fitK();
    if (previewOnly) { const b = O.renderSlide({ items: [], bg: '#000' }, d.theme, d.ratio, { show: true }); b.style.transform = 'scale(' + k + ')'; st.appendChild(b); setTimeout(() => show(start, 1), 60); } else show(start, 0);
    ov.focus();
    return { close };
  };
})();
