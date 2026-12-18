/* ===========================================================
   Win7 · Alt+Tab 切换器、Flip 3D、全局快捷键（Win+D/E/R/L/M/方向键、Ctrl+Esc 等）
   浏览器会拦截真正的 Alt+Tab 和 Win 键，所以同时支持 Alt+` 与 Ctrl+Alt+Tab
   =========================================================== */
(function () {
  'use strict';
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.win7 = OSSim.ns.win7 || {};
  const { h, esc } = OSSim.u;

  NS.mkSwitcher = function (sys) {
    const { ctx, root, wm, ui } = sys;
    const visible = () => wm.list().filter(w => !w.opts.noTask && w.app && w.app[0] !== '_').sort((a, b) => (+b.el.style.zIndex) - (+a.el.style.zIndex) + (a.state === 'min') - (b.state === 'min'));

    /* ---------- Alt+Tab ---------- */
    let at = null; // { el, list, i, sticky, peekT }
    function atOpen(dir, sticky) {
      const list = visible().concat([{ desktop: true, title: '桌面' }]);
      const el = h('<div class="w7-alttab"><div class="at-t"><span></span></div><div class="at-list"></div></div>');
      root.appendChild(el);
      const L = el.querySelector('.at-list');
      list.forEach((w, i) => {
        const it = h('<div class="at-i" data-i="' + i + '"></div>');
        if (w.desktop) {
          const d = document.createElement('div');
          d.style.cssText = 'position:absolute;inset:6px;border-radius:2px;box-shadow:0 0 0 1px rgba(0,0,0,.4);background-size:cover;background-position:center';
          d.style.backgroundColor = sys.wallEl.style.backgroundColor || '#1d5aa8';
          if (sys.wallEl.style.backgroundImage) d.style.backgroundImage = sys.wallEl.style.backgroundImage;
          it.appendChild(d);
        } else {
          it.appendChild(NS.cloneWin(w, 108, 84));
          it.querySelector('.th-clone').style.marginLeft = '6px';
          it.insertAdjacentHTML('beforeend', '<span class="at-ico">' + NS.icon((NS.apps[w.app] || {}).icon || 'file', 24) + '</span>');
        }
        L.appendChild(it);
      });
      at = { el, list, i: list.length > 1 ? (dir < 0 ? list.length - 1 : 1) : 0, sticky };
      if (list.length === 2 && list[0].state === 'min') at.i = 0;
      el.addEventListener('pointerdown', e => { const it = e.target.closest('.at-i'); if (it) { at.i = +it.getAttribute('data-i'); atCommit(); } });
      el.addEventListener('pointerover', e => { const it = e.target.closest('.at-i'); if (it) { at.i = +it.getAttribute('data-i'); atPaint(); } });
      atPaint();
    }
    function atPaint() {
      at.el.querySelectorAll('.at-i').forEach((x, i) => x.classList.toggle('sel', i === at.i));
      const w = at.list[at.i];
      at.el.querySelector('.at-t span').textContent = w.desktop ? '桌面' : w.title;
      clearTimeout(at.peekT);
      sys.unpeek && sys.unpeek();
      at.peekT = setTimeout(() => {
        if (!at) return;
        if (w.desktop) { sys.layer.classList.add('w7-peeking'); } else sys.peek(w);
      }, 700);
    }
    function atStep(d) { at.i = (at.i + d + at.list.length) % at.list.length; atPaint(); }
    function atCommit() {
      if (!at) return;
      const w = at.list[at.i];
      atClose();
      if (w.desktop) { wm.minimizeAll(); return; }
      if (w.state === 'min') w.restore(); w.focus();
    }
    function atClose() { if (!at) return; clearTimeout(at.peekT); at.el.remove(); at = null; sys.layer.classList.remove('w7-peeking'); sys.unpeek && sys.unpeek(); }

    /* ---------- Flip 3D ---------- */
    let flip = null;
    function flipOpen() {
      if (flip) { flipStep(1); return; }
      sys.start.close(); ui.closeMenus();
      const list = visible().concat([{ desktop: true, title: '桌面' }]);
      const el = h('<div class="w7-flip"></div>');
      root.appendChild(el);
      const W = root.clientWidth, H = root.clientHeight;
      const items = list.map(w => {
        let node;
        if (w.desktop) {
          node = h('<div class="fl-i" style="width:' + W * 0.62 + 'px;height:' + H * 0.62 + 'px;border-radius:4px;box-shadow:0 0 0 1px rgba(255,255,255,.5),0 0 30px rgba(0,0,0,.6);background-size:cover;background-position:center"></div>');
          node.style.backgroundColor = sys.wallEl.style.backgroundColor || '#1d5aa8';
          if (sys.wallEl.style.backgroundImage) node.style.backgroundImage = sys.wallEl.style.backgroundImage;
        } else {
          const k = Math.min(W * 0.62 / w.rect.w, H * 0.62 / w.rect.h, 1);
          node = h('<div class="fl-i"></div>');
          const c = NS.cloneWin(w, w.rect.w * k, w.rect.h * k);
          c.style.left = '0'; c.style.top = '0';
          node.style.width = w.rect.w * k + 'px'; node.style.height = w.rect.h * k + 'px';
          node.appendChild(c);
        }
        el.appendChild(node);
        return { w, node };
      });
      flip = { el, items, off: 0 };
      flipLayout();
      el.addEventListener('click', () => flipCommit());
      el.addEventListener('wheel', e => { e.preventDefault(); flipStep(e.deltaY > 0 ? 1 : -1); }, { passive: false });
    }
    function flipLayout() {
      const W = root.clientWidth, H = root.clientHeight, n = flip.items.length;
      flip.items.forEach((it, i) => {
        const k = (i - flip.off + n) % n;
        const nw = parseFloat(it.node.style.width), nh = parseFloat(it.node.style.height);
        const x = W * 0.36 - nw / 2 + k * 44, y = H * 0.44 - nh / 2 - k * 26;
        it.node.style.transform = 'translate3d(' + x + 'px,' + y + 'px,' + (-k * 260) + 'px) rotateY(-28deg)';
        it.node.style.zIndex = String(100 - k);
        it.node.style.opacity = k > 7 ? '0' : '1';
      });
    }
    function flipStep(d) { const n = flip.items.length; flip.off = (flip.off + d + n) % n; flipLayout(); }
    function flipCommit() {
      if (!flip) return;
      const it = flip.items[flip.off];
      flip.el.remove(); flip = null;
      if (it.w.desktop) wm.minimizeAll(); else { if (it.w.state === 'min') it.w.restore(); it.w.focus(); }
    }
    function flipClose() { if (flip) { flip.el.remove(); flip = null; } }

    /* ---------- 快捷键 ---------- */
    let metaAlone = false;
    function snapActive(dir) {
      const w = wm.active(); if (!w || w.opts.resizable === false) return;
      const b = sys.bounds();
      if (dir === 'up') { if (w.state !== 'max') w.maximize(); return; }
      if (dir === 'down') { if (w.state === 'max') w.unmaximize(); else if (w.snapped) { w.setRect(w.snapped); w.snapped = null; } else w.minimize(); return; }
      if (w.state === 'max') w.unmaximize();
      const half = Math.round(b.w / 2);
      if (!w.snapped) w.snapped = Object.assign({}, w.rect);
      w.el.classList.add('wm-anim-rect');
      w.setRect(dir === 'left' ? { x: b.x, y: b.y, w: half, h: b.h } : { x: b.x + half, y: b.y, w: b.w - half, h: b.h });
      setTimeout(() => w.el.classList.remove('wm-anim-rect'), 260);
    }
    ctx.listen(document, 'keydown', e => {
      if (sys.session.locked) return;
      const k = e.key;
      if (k === 'Meta' || k === 'OS') { metaAlone = true; return; }
      if (e.metaKey) metaAlone = false;
      // Ctrl+Alt+Del → Windows 安全屏
      if (e.ctrlKey && e.altKey && (k === 'Delete' || k === 'Del')) { e.preventDefault(); if (at) atClose(); if (flip) flipClose(); sys.session.security(); return; }
      // Alt+Tab / Alt+` / Ctrl+Alt+Tab
      if (e.altKey && (k === 'Tab' || k === '`' || e.code === 'Backquote')) {
        e.preventDefault();
        if (flip) { flipStep(e.shiftKey ? -1 : 1); return; }
        if (!at) atOpen(e.shiftKey ? -1 : 1, e.ctrlKey); else atStep(e.shiftKey ? -1 : 1);
        return;
      }
      if (at) {
        if (k === 'Escape') { e.preventDefault(); atClose(); }
        else if (k === 'ArrowRight') { e.preventDefault(); atStep(1); }
        else if (k === 'ArrowLeft') { e.preventDefault(); atStep(-1); }
        else if (k === 'Enter') { e.preventDefault(); atCommit(); }
        return;
      }
      if (flip) {
        e.preventDefault();
        if (k === 'Escape') flipClose();
        else if (k === 'Enter') flipCommit();
        else if (k === 'Tab' || k === 'ArrowDown' || k === 'ArrowRight') flipStep(e.shiftKey ? -1 : 1);
        else if (k === 'ArrowUp' || k === 'ArrowLeft') flipStep(-1);
        return;
      }
      if (e.metaKey && k === 'Tab') { e.preventDefault(); flipOpen(); return; }
      if (e.metaKey) {
        const kl = k.toLowerCase();
        const map = {
          d: () => wm.toggleDesktop(), m: () => wm.minimizeAll(), e: () => sys.launch('explorer', { path: '::computer' }), r: () => sys.launch('run'),
          l: () => sys.session.shutdown('lock'), f: () => sys.start.open(), pause: () => sys.launch('control', { page: 'system' }),
          arrowup: () => snapActive('up'), arrowdown: () => snapActive('down'), arrowleft: () => snapActive('left'), arrowright: () => snapActive('right'),
          home: () => { const a = wm.active(); wm.list().forEach(w => w !== a && w.minimize()); }
        };
        if (map[kl]) { e.preventDefault(); map[kl](); }
        return;
      }
      if (e.ctrlKey && e.shiftKey && k === 'Escape') { e.preventDefault(); sys.launch('taskmgr'); return; }
      if (e.ctrlKey && k === 'Escape') { e.preventDefault(); sys.start.toggle(); return; }
      if (e.altKey && k === 'F4') {
        e.preventDefault();
        const w = wm.active();
        if (w && w.el.classList.contains('wm-active')) w.close();
        else sys.launch('shutdown');
        return;
      }
      if (k === 'Escape' && sys.start.isOpen) { sys.start.close(); }
    });
    ctx.listen(document, 'keyup', e => {
      if ((e.key === 'Alt') && at && !at.sticky) atCommit();
      if ((e.key === 'Meta' || e.key === 'OS') && metaAlone) { metaAlone = false; if (!sys.session.locked) sys.start.toggle(); }
    });
    ctx.listen(window, 'blur', () => { metaAlone = false; });

    return { altTab: atOpen, flip: flipOpen, close() { atClose(); flipClose(); } };
  };
})();
