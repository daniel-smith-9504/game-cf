/* OSSim · Ubuntu —— 设置的运行时效果（会话级）
   · 空闲：变暗屏幕 → 熄屏（可唤醒，按锁屏延迟锁定）→ 自动挂起
   · 鼠标：自然滚动（反转滚轮方向，对页面滚动与应用内滚轮处理都生效）
   NS.effects(S) 在 startSession 中调用；监听都挂在会话上，注销时自动解除 */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  const NS = OSSim.ns.ubuntu;

  NS.effects = function (S) {
    /* ---------- 空闲计时 ---------- */
    let last = Date.now();
    S.inhibit = S.inhibit || new Set();     // 应用可加入标记（如视频播放中）阻止熄屏
    const poke = () => {
      last = Date.now();
      if (S._idleDim) { S._idleDim = false; S.applyFilters && S.applyFilters(); }
    };
    ['pointermove', 'pointerdown', 'keydown', 'wheel', 'touchstart'].forEach(t => S.slisten(document, t, poke, { capture: true, passive: true }));
    S.sessionOn.push(S.on('wake', poke));
    S.sessionOn.push(S.on('settings', poke));
    const iv = setInterval(() => {
      if (!S.el.session || S.locked || S._blank || document.hidden) { last = Math.max(last, Date.now() - 1000); return; }
      if (S.inhibit.size) { last = Date.now(); return; }
      const idle = (Date.now() - last) / 1000;
      if (S.set.autoSuspend && idle >= 900) { last = Date.now(); S._idleDim = false; S.applyFilters(); NS.screens.suspend(S); return; }
      const blank = +S.set.blankDelay || 0;
      if (!blank) return;
      const dimAt = Math.max(blank * .7, blank - 20);
      if (S.set.dimScreen && idle >= dimAt && !S._idleDim) { S._idleDim = true; S.applyFilters(); }
      if (idle >= blank) { S._idleDim = false; S.applyFilters(); NS.screens.blank(S); }
    }, 1000);
    S.sessionOn.push(() => { clearInterval(iv); if (S._idleDim) { S._idleDim = false; S.applyFilters(); } });

    /* ---------- 自然滚动 ---------- */
    const LINE = 16;
    function scrollable(el, axis) {
      for (let n = el; n && n !== S.root.parentNode; n = n.parentElement) {
        if (n.nodeType !== 1) continue;
        const cs = getComputedStyle(n), ov = axis === 'y' ? cs.overflowY : cs.overflowX;
        if ((ov === 'auto' || ov === 'scroll') && (axis === 'y' ? n.scrollHeight > n.clientHeight + 1 : n.scrollWidth > n.clientWidth + 1)) return n;
      }
      return null;
    }
    S.slisten(S.root, 'wheel', e => {
      if (!S.set.naturalScroll || !e.isTrusted || e.ctrlKey) return;
      const t = e.target;
      if (!t || !t.dispatchEvent) return;
      e.preventDefault(); e.stopImmediatePropagation();
      const k = e.deltaMode === 1 ? LINE : e.deltaMode === 2 ? S.root.clientHeight : 1;
      const dx = -e.deltaX * k, dy = -e.deltaY * k;
      const ne = new WheelEvent('wheel', { deltaX: dx, deltaY: dy, deltaZ: 0, deltaMode: 0, clientX: e.clientX, clientY: e.clientY, screenX: e.screenX, screenY: e.screenY, shiftKey: e.shiftKey, altKey: e.altKey, metaKey: e.metaKey, bubbles: true, cancelable: true, composed: true });
      const ok = t.dispatchEvent(ne);
      if (!ok) return;
      const sy = dy && scrollable(t, 'y'), sx = (dx || (e.shiftKey && dy)) && scrollable(t, 'x');
      if (sy && !e.shiftKey) sy.scrollTop += dy;
      if (sx) sx.scrollLeft += dx || dy;
    }, { capture: true, passive: false });
  };
})();
