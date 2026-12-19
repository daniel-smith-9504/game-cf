/* ===========================================================
   Win10 · 界面组件：右键菜单 / 菜单栏 / 提示 / 对话框 / 消息框 / 输入框
   const ui = NS.createUI(sys)   —— 每次 mount 创建，状态在闭包里
   菜单项：{ label, icon(字形名或 SVG), key, action, disabled, checked, radio, bold, sub:[...] } 或 '-'
   菜单深浅色：opts.dark（默认跟随"Windows 模式"）
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.win10;
  const { h, esc } = OSSim.u;

  const DLG_ICONS = {
    info: '<svg viewBox="0 0 32 32" width="32" height="32"><circle cx="16" cy="16" r="15" fill="#0063b1"/><circle cx="16" cy="9.5" r="2" fill="#fff"/><rect x="14.4" y="13" width="3.2" height="11" fill="#fff"/></svg>',
    question: '<svg viewBox="0 0 32 32" width="32" height="32"><circle cx="16" cy="16" r="15" fill="#0063b1"/><path d="M11.5 12.2a4.6 4.6 0 1 1 6.6 4.1c-1.3.6-2.1 1.5-2.1 2.9v1" stroke="#fff" stroke-width="2.8" fill="none" stroke-linecap="round"/><circle cx="16" cy="24.4" r="1.9" fill="#fff"/></svg>',
    warn: '<svg viewBox="0 0 32 32" width="32" height="32"><path d="M16 2.5L31 29H1z" fill="#fcd116" stroke="#c19c00" stroke-linejoin="round"/><rect x="14.5" y="11" width="3" height="10" fill="#1f1f1f"/><circle cx="16" cy="24.6" r="1.8" fill="#1f1f1f"/></svg>',
    error: '<svg viewBox="0 0 32 32" width="32" height="32"><circle cx="16" cy="16" r="15" fill="#e81123"/><path d="M10.5 10.5l11 11M21.5 10.5l-11 11" stroke="#fff" stroke-width="2.8" stroke-linecap="round"/></svg>',
    shield: '<svg viewBox="0 0 32 32" width="32" height="32"><path d="M16 2l12 4v9c0 8-5.5 13-12 15C9.5 28 4 23 4 15V6z" fill="#0063b1"/><path d="M16 2v28C9.5 28 4 23 4 15V6z" fill="#3a96dd"/></svg>'
  };
  NS.DLG_ICONS = DLG_ICONS;
  const icoHtml = ic => !ic ? '' : (ic[0] === '<' ? ic : NS.g(ic, 16));

  NS.createUI = function (sys) {
    const root = sys.root;
    const layer = sys.overlay;
    const scale = () => (OSSim.screen && OSSim.screen.scale) || 1;
    function local(cx, cy) { const r = root.getBoundingClientRect(), s = scale(); return { x: (cx - r.left) / s, y: (cy - r.top) / s }; }
    function rectOf(el) { const r = el.getBoundingClientRect(), rr = root.getBoundingClientRect(), s = scale(); return { x: (r.left - rr.left) / s, y: (r.top - rr.top) / s, w: r.width / s, h: r.height / s }; }
    function place(el, x, y, o) {
      o = o || {};
      el.style.left = '0px'; el.style.top = '0px'; el.style.visibility = 'hidden';
      (o.container || layer).appendChild(el);
      const W = root.clientWidth, H = o.maxY || root.clientHeight, w = el.offsetWidth, hh = el.offsetHeight;
      if (x + w > W) x = o.flipX != null ? o.flipX - w : W - w;
      if (y + hh > H) y = o.flipY != null ? o.flipY - hh : H - hh;
      el.style.left = Math.round(Math.max(0, x)) + 'px'; el.style.top = Math.round(Math.max(0, y)) + 'px'; el.style.visibility = '';
    }

    /* ================= 菜单 ================= */
    let stack = [], gl = null;
    function closeMenus() {
      const top = stack[0];
      stack.splice(0).forEach(m => { clearTimeout(m.timer); m.el.remove(); });
      if (gl) { gl(); gl = null; }
      if (top && top.opts.onClose) top.opts.onClose();
    }
    function closeFrom(level) { stack.splice(level).forEach(m => { clearTimeout(m.timer); m.el.remove(); }); }
    function norm(items) { return (typeof items === 'function' ? items() : items || []).filter(x => x != null && x !== false); }
    function buildMenu(items, level, opts) {
      const dark = opts.dark != null ? opts.dark : sys.shellDark();
      const el = h('<div class="w10-menu' + (dark ? ' dark' : '') + (opts.cls ? ' ' + opts.cls : '') + '" tabindex="-1"></div>');
      items.forEach((it, i) => {
        if (it === '-') { el.appendChild(h('<div class="ms"></div>')); return; }
        if (it.header) { el.appendChild(h('<div class="mh">' + esc(it.header) + '</div>')); return; }
        const cls = ['mi'];
        if (it.disabled) cls.push('dis'); if (it.sub) cls.push('sub'); if (it.bold) cls.push('bold');
        const mark = it.checked ? (it.radio ? '<span class="mck">●</span>' : '<span class="mck">' + NS.g('check', 12) + '</span>') : '';
        el.appendChild(h('<div class="' + cls.join(' ') + '" data-i="' + i + '"><span class="mic">' + (mark || icoHtml(it.icon)) + '</span><span class="ml">' + esc(it.label) + '</span>' +
          (it.key ? '<span class="mk">' + esc(it.key) + '</span>' : '') + (it.sub ? '<span class="ma">' + NS.g('chevright', 10) + '</span>' : '') + '</div>'));
      });
      const m = { el, items, hot: -1, level, timer: null, opts };
      el.addEventListener('pointerover', e => {
        const mi = e.target.closest('.mi'); if (!mi) return;
        const i = +mi.getAttribute('data-i'); setHot(m, i);
        clearTimeout(m.timer);
        m.timer = setTimeout(() => { const it = items[i]; if (it.sub && !it.disabled) openSub(m, i); else closeFrom(level + 1); }, 250);
      });
      el.addEventListener('pointerdown', e => e.preventDefault());
      el.addEventListener('click', e => { const mi = e.target.closest('.mi'); if (mi) activate(m, +mi.getAttribute('data-i')); });
      el.addEventListener('contextmenu', e => e.preventDefault());
      return m;
    }
    function setHot(m, i) { m.hot = i; m.el.querySelectorAll('.mi').forEach(x => x.classList.toggle('hot', +x.getAttribute('data-i') === i)); }
    function openSub(m, i) {
      const it = m.items[i]; if (!it.sub) return;
      if (stack[m.level + 1] && stack[m.level + 1].parentIdx === i) return stack[m.level + 1];
      closeFrom(m.level + 1);
      const sm = buildMenu(norm(it.sub), m.level + 1, m.opts); sm.parentIdx = i;
      const r = rectOf(m.el.querySelector('.mi[data-i="' + i + '"]')), pr = rectOf(m.el);
      place(sm.el, pr.x + pr.w - 2, r.y - 4, { flipX: pr.x + 2 });
      stack.push(sm);
      return sm;
    }
    function activate(m, i) {
      const it = m.items[i]; if (!it || it.disabled) return;
      if (it.sub) { const sm = openSub(m, i); if (sm) setHot(sm, firstEnabled(sm.items, 0, 1)); return; }
      closeMenus();
      if (it.action) setTimeout(() => it.action(), 0);
    }
    function firstEnabled(items, from, dir) {
      for (let k = 0, i = from; k < items.length; k++, i = (i + dir + items.length) % items.length) { const it = items[i]; if (it !== '-' && !it.header && !it.disabled) return i; }
      return -1;
    }
    function menu(items, pos, opts) {
      closeMenus();
      opts = opts || {};
      items = norm(items);
      if (!items.length) return closeMenus;
      const m = buildMenu(items, 0, opts);
      if (pos.anchor) {
        const r = rectOf(pos.anchor);
        if (pos.side === 'right') { place(m.el, r.x + r.w, r.y, { flipX: r.x, maxY: root.clientHeight - (sys.tbH ? sys.tbH() : 0) }); if (pos.align === 'end') m.el.style.top = Math.max(0, r.y + r.h - m.el.offsetHeight) + 'px'; }   // align end = 菜单底边对齐按钮（开始菜单电源按钮）
        else if (pos.side === 'top') { place(m.el, r.x, 0); m.el.style.top = Math.max(0, r.y - m.el.offsetHeight) + 'px'; if (pos.align === 'end') m.el.style.left = Math.max(0, r.x + r.w - m.el.offsetWidth) + 'px'; }
        else place(m.el, pos.align === 'end' ? r.x + r.w - 10 : r.x, r.y + r.h, { flipY: r.y, flipX: r.x + r.w });
      } else place(m.el, pos.x, pos.y, { flipX: pos.x, flipY: pos.y });
      m.el.classList.add('open');
      stack.push(m);
      if (opts.keyboard) setHot(m, firstEnabled(items, 0, 1));
      const down = e => { if (!stack.some(s => s.el.contains(e.target)) && !(opts.keep && opts.keep.contains(e.target))) closeMenus(); };
      const key = e => {
        if (!stack.length) return;
        const top = stack[stack.length - 1], k = e.key;
        if (k === 'Escape') { e.preventDefault(); e.stopPropagation(); if (stack.length > 1) closeFrom(stack.length - 1); else closeMenus(); }
        else if (k === 'ArrowDown' || k === 'ArrowUp') { e.preventDefault(); e.stopPropagation(); const d = k === 'ArrowDown' ? 1 : -1; setHot(top, firstEnabled(top.items, top.hot < 0 ? (d > 0 ? 0 : top.items.length - 1) : (top.hot + d + top.items.length) % top.items.length, d)); }
        else if (k === 'ArrowRight') { e.preventDefault(); e.stopPropagation(); if (top.hot >= 0 && top.items[top.hot].sub) { const sm = openSub(top, top.hot); if (sm) setHot(sm, firstEnabled(sm.items, 0, 1)); } else if (opts.onRight) opts.onRight(); }
        else if (k === 'ArrowLeft') { e.preventDefault(); e.stopPropagation(); if (stack.length > 1) closeFrom(stack.length - 1); else if (opts.onLeft) opts.onLeft(); }
        else if (k === 'Enter') { e.preventDefault(); e.stopPropagation(); if (top.hot >= 0) activate(top, top.hot); }
        else if (k.length === 1) {
          const up = k.toUpperCase();
          const idx = top.items.findIndex(it => it !== '-' && it.label && it.label.indexOf('(' + up + ')') >= 0 && !it.disabled);
          if (idx >= 0) { e.preventDefault(); e.stopPropagation(); activate(top, idx); }
        }
      };
      setTimeout(() => { document.addEventListener('pointerdown', down, true); document.addEventListener('keydown', key, true); window.addEventListener('blur', closeMenus); }, 0);
      gl = () => { document.removeEventListener('pointerdown', down, true); document.removeEventListener('keydown', key, true); window.removeEventListener('blur', closeMenus); };
      return closeMenus;
    }
    const menuOpen = () => stack.length > 0;

    /* ================= 菜单栏（Win32 应用：记事本、画图……） ================= */
    function menubar(container, spec, opts) {
      opts = opts || {};
      const bar = h('<div class="w10-menubar"></div>');
      let open = -1;
      spec.forEach((s, i) => bar.appendChild(h('<div class="mb" data-i="' + i + '">' + esc(s.label) + '</div>')));
      container.appendChild(bar);
      function show(i) {
        const b = bar.querySelector('.mb[data-i="' + i + '"]');
        bar.querySelectorAll('.mb').forEach(x => x.classList.remove('open'));
        menu(spec[i].items, { anchor: b, side: 'bottom' }, {
          keep: bar, dark: opts.dark ? opts.dark() : false,
          onClose: () => { if (open === i) { open = -1; b.classList.remove('open'); } },
          onRight: () => show((i + 1) % spec.length), onLeft: () => show((i - 1 + spec.length) % spec.length)
        });
        open = i; b.classList.add('open');
      }
      bar.addEventListener('pointerdown', e => {
        const b = e.target.closest('.mb'); if (!b) return; e.preventDefault();
        const i = +b.getAttribute('data-i');
        if (open === i) { closeMenus(); open = -1; return; }
        show(i);
      });
      bar.addEventListener('pointerover', e => { const b = e.target.closest('.mb'); if (!b || open < 0) return; const i = +b.getAttribute('data-i'); if (i !== open) show(i); });
      return { el: bar, show, setSpec(s) { spec = s; } };
    }

    /* ================= 提示（data-tip） ================= */
    let tipEl = null, tipT = null, tipFor = null;
    function hideTip() { clearTimeout(tipT); tipT = null; if (tipEl) { tipEl.remove(); tipEl = null; } tipFor = null; }
    function showTipAt(text, x, y, dark) {
      hideTip();
      tipEl = h('<div class="w10-tip' + (dark ? ' dark' : '') + '"></div>'); tipEl.textContent = text;
      place(tipEl, x, y, { flipY: y - 44 });
    }
    sys.ctx.listen(root, 'pointerover', e => {
      const t = e.target.closest && e.target.closest('[data-tip]');
      if (t === tipFor) return;
      hideTip();
      if (!t || !root.contains(t)) return;
      tipFor = t;
      const p = local(e.clientX, e.clientY);
      tipT = setTimeout(() => {
        if (tipFor !== t || !document.contains(t)) return;
        const txt = t.getAttribute('data-tip'); if (!txt) return;
        const inBar = !!t.closest('.w10-taskbar');
        if (inBar) { const r = rectOf(t); showTipAt(txt, r.x + r.w / 2 - 20, r.y - 36, sys.shellDark()); tipEl.style.left = Math.max(0, Math.min(root.clientWidth - tipEl.offsetWidth, r.x + r.w / 2 - tipEl.offsetWidth / 2)) + 'px'; tipEl.style.top = (r.y - tipEl.offsetHeight - 8) + 'px'; }
        else showTipAt(txt, p.x + 2, p.y + 22, !!t.closest('.dark,.w10-dark'));
        tipFor = t;
      }, 700);
    });
    sys.ctx.listen(root, 'pointerdown', hideTip, true);
    sys.ctx.listen(root, 'pointerleave', hideTip);

    const api = { menu, closeMenus, menuOpen, menubar, place, rectOf, local, hideTip, showTipAt, icons: DLG_ICONS };
    NS.uiDialogs(sys, api);
    return api;
  };
})();
