/* ===========================================================
   iOS · shell/modals.js —— 系统级警告框、操作表、下拉菜单、提示 HUD
   sys.alert({ title, message, input:{ placeholder, value }, buttons:[{ text, style:'cancel'|'destructive'|'default', onTap(value) }] })
   sys.actionSheet({ title, message, items:[{ text, style, icon, onTap }], cancel:'取消' })
   sys.actionSheet({ menu:true, anchor: Element, items:[{ text, icon, checked, style, onTap, sep }] })   iOS 14+ 下拉菜单
   sys.toast(text, { icon, ms })
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ios;
  const U = OSSim.u;

  NS.modals = function (sys) {
    const layer = sys.layer('modal', 'ios-modal-layer');
    let openCount = 0;
    const sync = () => layer.classList.toggle('on', openCount > 0);

    function devRect(el) {
      const dr = sys.device.getBoundingClientRect(), r = el.getBoundingClientRect(), sc = sys.ctx.screen.scale || 1;
      return { x: (r.left - dr.left) / sc, y: (r.top - dr.top) / sc, w: r.width / sc, h: r.height / sc };
    }

    /* ---------- 警告框 ---------- */
    sys.alert = function (o) {
      o = o || {};
      const btns = o.buttons && o.buttons.length ? o.buttons : [{ text: '好' }];
      const row = btns.length === 2;
      const wrap = U.h('<div class="ios-alert-wrap"><div class="al-dim"></div><div class="ios-alert">' +
        '<div class="al-body">' + (o.title ? '<div class="al-title">' + U.esc(o.title) + '</div>' : '') + (o.message ? '<div class="al-msg">' + U.esc(o.message) + '</div>' : '') +
        (o.input ? '<input class="al-input" type="' + (o.input.type || 'text') + '" placeholder="' + U.esc(o.input.placeholder || '') + '" value="' + U.esc(o.input.value || '') + '">' : '') + '</div>' +
        '<div class="al-btns' + (row ? ' row' : '') + '">' + btns.map((b, i) => '<button class="al-btn' + (b.style === 'destructive' ? ' destructive' : '') + (b.style === 'cancel' || b.bold ? ' bold' : '') + '" data-i="' + i + '">' + U.esc(b.text) + '</button>').join('') + '</div></div></div>');
      layer.appendChild(wrap); openCount++; sync();
      const input = U.q('.al-input', wrap);
      requestAnimationFrame(() => { wrap.classList.add('on'); if (input) setTimeout(() => input.focus(), 250); });
      const close = () => { wrap.classList.remove('on'); wrap.classList.add('off'); setTimeout(() => { wrap.remove(); openCount--; sync(); }, 220); };
      U.on(wrap, 'click', '.al-btn', (e, b) => { const bt = btns[+b.getAttribute('data-i')]; close(); bt.onTap && bt.onTap(input ? input.value : undefined); });
      if (input) input.addEventListener('keydown', e => { if (e.key === 'Enter') { const d = btns.find(b => b.style !== 'cancel') || btns[0]; close(); d.onTap && d.onTap(input.value); } });
      wrap.__close = close;
      return { close, el: wrap };
    };

    /* ---------- 操作表 / 下拉菜单 ---------- */
    sys.actionSheet = function (o) {
      o = o || {};
      if (o.menu) return menu(o);
      const items = o.items || [];
      const wrap = U.h('<div class="ios-as-wrap"><div class="as-dim"></div><div class="ios-as"><div class="as-group">' +
        (o.title || o.message ? '<div class="as-head">' + (o.title ? '<b>' + U.esc(o.title) + '</b>' : '') + (o.message ? '<span>' + U.esc(o.message) + '</span>' : '') + '</div>' : '') +
        items.map((it, i) => '<button class="as-btn' + (it.style === 'destructive' ? ' destructive' : '') + '" data-i="' + i + '">' + U.esc(it.text) + '</button>').join('') +
        '</div><div class="as-group"><button class="as-btn bold" data-i="-1">' + U.esc(o.cancel || '取消') + '</button></div></div></div>');
      if (o.dark) wrap.classList.add('force-dark');
      layer.appendChild(wrap); openCount++; sync();
      requestAnimationFrame(() => wrap.classList.add('on'));
      const close = () => { wrap.classList.remove('on'); setTimeout(() => { wrap.remove(); openCount--; sync(); }, 320); };
      U.on(wrap, 'click', '.as-btn', (e, b) => { const i = +b.getAttribute('data-i'); close(); if (i >= 0 && items[i].onTap) items[i].onTap(); else if (i < 0 && o.onCancel) o.onCancel(); });
      U.q('.as-dim', wrap).addEventListener('click', () => { close(); o.onCancel && o.onCancel(); });
      wrap.__close = close;
      return { close, el: wrap };
    };
    function menu(o) {
      const items = o.items || [];
      const wrap = U.h('<div class="ios-menu-wrap"><div class="mn-dim"></div><div class="ios-menu">' + items.map((it, i) =>
        (it.sep ? '<div class="mn-sep"></div>' : '') +
        '<button class="mn-item' + (it.style === 'destructive' ? ' destructive' : '') + (it.disabled ? ' disabled' : '') + '" data-i="' + i + '">' +
        '<span class="mn-check">' + (it.checked ? NS.sf('checkmark', { size: 15, weight: 2.6 }) : '') + '</span><span class="mn-t">' + U.esc(it.text) + (it.sub ? '<small>' + U.esc(it.sub) + '</small>' : '') + '</span>' +
        (it.icon ? '<span class="mn-ic">' + NS.sf(it.icon, { size: 19 }) + '</span>' : '') + '</button>').join('') + '</div></div>');
      if (o.dark) wrap.classList.add('force-dark');
      layer.appendChild(wrap); openCount++; sync();
      const m = U.q('.ios-menu', wrap);
      const W = sys.metrics.w, H = sys.metrics.h;
      const mw = Math.min(250, W - 32);
      m.style.width = mw + 'px';
      if (!items.some(it => it.checked)) m.classList.add('no-check');
      const mh = m.offsetHeight;
      let x = W / 2 - mw / 2, y = H / 2 - mh / 2, ox = '50%', oy = '50%';
      if (o.anchor) {
        const r = devRect(o.anchor);
        x = U.clamp(r.x + r.w / 2 - mw / 2, 12, W - mw - 12);
        if (r.x + r.w > W * 0.66) x = Math.max(12, Math.min(W - mw - 12, r.x + r.w - mw + 8));
        else if (r.x < W * 0.33) x = Math.max(12, r.x - 8);
        const below = r.y + r.h + 8;
        if (below + mh < H - 30) { y = below; oy = '0'; } else { y = Math.max(sys.metrics.sat, r.y - mh - 8); oy = '100%'; }
        ox = U.clamp(r.x + r.w / 2 - x, 0, mw) + 'px';
      }
      Object.assign(m.style, { left: x + 'px', top: y + 'px', transformOrigin: ox + ' ' + oy });
      requestAnimationFrame(() => wrap.classList.add('on'));
      const close = () => { wrap.classList.remove('on'); setTimeout(() => { wrap.remove(); openCount--; sync(); }, 250); };
      U.on(wrap, 'click', '.mn-item', (e, b) => { const it = items[+b.getAttribute('data-i')]; if (it.disabled) return; close(); it.onTap && it.onTap(); });
      U.q('.mn-dim', wrap).addEventListener('pointerdown', e => { e.preventDefault(); close(); });
      wrap.__close = close;
      return { close, el: wrap };
    }

    /* ---------- 提示 ---------- */
    let toastEl = null, toastT = null;
    sys.toast = function (text, o) {
      o = o || {};
      if (toastEl) toastEl.remove();
      toastEl = U.h('<div class="ios-toast">' + (o.icon ? NS.sf(o.icon, { size: 18 }) : '') + '<span>' + U.esc(text) + '</span></div>');
      layer.appendChild(toastEl);
      clearTimeout(toastT);
      const el = toastEl;
      toastT = setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 300); }, o.ms || 1800);
    };
    /* 应用弹出的警告框/操作表属于该应用：离开应用（主屏、多任务、切到别的应用）时藏起来，回来再显示；应用被划掉时一起关掉 */
    sys.ownModal = function (hd, appId) {
      if (hd && hd.el) { hd.el.setAttribute('data-owner', appId); scope(); }
      return hd;
    };
    function scope() {
      const cur = sys.state.mode === 'app' && sys.apps && sys.apps.current ? sys.apps.current.def.id : null;
      U.qa('[data-owner]', layer).forEach(w => {
        const id = w.getAttribute('data-owner');
        if (sys.apps && !sys.apps.running.has(id)) { w.removeAttribute('data-owner'); w.classList.remove('owner-hidden'); w.__close && w.__close(); return; }
        w.classList.toggle('owner-hidden', id !== cur);
      });
    }
    ['app-open', 'app-close', 'mode', 'apps-changed'].forEach(t => sys.on(t, scope));
    sys.closeModals = function () { U.qa('.ios-menu-wrap, .ios-as-wrap', layer).forEach(w => { w.remove(); openCount = Math.max(0, openCount - 1); }); sync(); };
  };
})();
