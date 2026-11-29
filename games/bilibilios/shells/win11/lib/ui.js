/* ===========================================================
   Win11 · 界面组件（一）：右键菜单（新式圆角 + "显示更多选项"经典菜单）/ 提示
   const ui = NS.createUI(sys)
   菜单项：{ label, icon(字形名或 svg), key, action, disabled, checked, radio, sub:[...] } 或 '-'
   menu(items, pos, { top:[{icon,label,action,disabled}], classic, onClose, keep, minW })
     · top：新式菜单顶部的图标按钮行（剪切/复制/重命名/共享/删除）
     · { label:'显示更多选项', more: items } → 原地换成经典菜单
   =========================================================== */
(function () {
  'use strict';
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.win11 = OSSim.ns.win11 || {};
  const { h, esc } = OSSim.u;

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
      const W = root.clientWidth, H = root.clientHeight - (o.avoidBar ? sys.barH() : 0), w = el.offsetWidth, hh = el.offsetHeight;
      if (x + w > W) x = o.flipX != null ? o.flipX - w : W - w;
      if (y + hh > H) y = o.flipY != null ? o.flipY - hh : H - hh;
      el.style.left = Math.round(Math.max(0, x)) + 'px'; el.style.top = Math.round(Math.max(0, y)) + 'px'; el.style.visibility = '';
    }
    const ico = i => !i ? '' : i[0] === '<' ? i : NS.gl(i, 16);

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
      const classic = !!opts.classic;
      const el = h('<div class="w11-menu w11-acrylic' + (classic ? ' classic' : '') + '" tabindex="-1"></div>');
      if (opts.minW) el.style.minWidth = opts.minW + 'px';
      if (level === 0 && opts.top && !classic) {
        const row = h('<div class="mtop"></div>');
        opts.top.forEach((t, i) => row.appendChild(h('<button class="mtb' + (t.disabled ? ' dis' : '') + '" data-t="' + i + '" data-tip="' + esc(t.label) + '">' + ico(t.icon) + '</button>')));
        el.appendChild(row);
      }
      const anyIcon = items.some(it => it !== '-' && (it.icon || it.checked != null));
      items.forEach((it, i) => {
        if (it === '-') { el.appendChild(h('<div class="ms"></div>')); return; }
        if (it.header) { el.appendChild(h('<div class="mh">' + esc(it.header) + '</div>')); return; }
        const cls = ['mi'];
        if (it.disabled) cls.push('dis'); if (it.sub) cls.push('sub'); if (it.bold) cls.push('bold');
        const mark = it.checked ? (it.radio ? '<i class="mrad"></i>' : NS.gl('check', 14)) : ico(it.icon);
        el.appendChild(h('<div class="' + cls.join(' ') + '" data-i="' + i + '">' + (anyIcon || !classic ? '<span class="mic">' + mark + '</span>' : '') +
          '<span class="ml">' + esc(it.label) + '</span>' + (it.key ? '<span class="mk">' + esc(it.key) + '</span>' : '') +
          (it.sub ? '<span class="msub">' + NS.gl('chev-r', 12) + '</span>' : '') + '</div>'));
      });
      const m = { el, items, hot: -1, level, timer: null, opts };
      el.addEventListener('pointerover', e => {
        const mi = e.target.closest('.mi'); if (!mi) return;
        const i = +mi.getAttribute('data-i'); setHot(m, i);
        clearTimeout(m.timer);
        m.timer = setTimeout(() => { const it = items[i]; if (it.sub && !it.disabled) openSub(m, i); else closeFrom(level + 1); }, 240);
      });
      el.addEventListener('pointerdown', e => e.preventDefault());
      el.addEventListener('click', e => {
        const tb = e.target.closest('.mtb');
        if (tb) { const t = opts.top[+tb.getAttribute('data-t')]; if (t && !t.disabled) { closeMenus(); setTimeout(() => t.action(), 0); } return; }
        const mi = e.target.closest('.mi'); if (!mi) return; activate(m, +mi.getAttribute('data-i'));
      });
      el.addEventListener('contextmenu', e => e.preventDefault());
      return m;
    }
    function setHot(m, i) { m.hot = i; m.el.querySelectorAll('.mi').forEach(x => x.classList.toggle('hot', +x.getAttribute('data-i') === i)); }
    function openSub(m, i) {
      const it = m.items[i]; if (!it.sub) return;
      if (stack[m.level + 1] && stack[m.level + 1].parentIdx === i) return stack[m.level + 1];
      closeFrom(m.level + 1);
      const sm = buildMenu(norm(it.sub), m.level + 1, m.opts); sm.parentIdx = i;
      const mi = m.el.querySelector('.mi[data-i="' + i + '"]');
      const r = rectOf(mi), pr = rectOf(m.el);
      place(sm.el, pr.x + pr.w - 2, r.y - 5, { flipX: pr.x + 2 });
      stack.push(sm);
      return sm;
    }
    function activate(m, i) {
      const it = m.items[i]; if (!it || it.disabled) return;
      if (it.more) { const r = rectOf(stack[0].el); const o = Object.assign({}, stack[0].opts, { classic: true, top: null }); const oc = o.onClose; stack[0].opts.onClose = null; closeMenus(); menu(it.more, { x: r.x, y: r.y }, Object.assign(o, { onClose: oc })); return; }
      if (it.sub) { const sm = openSub(m, i); if (sm) setHot(sm, firstEnabled(sm.items, 0, 1)); return; }
      closeMenus();
      if (it.action) setTimeout(() => it.action(), 0);
    }
    function firstEnabled(items, from, dir) {
      for (let k = 0, i = from; k < items.length; k++, i = (i + dir + items.length) % items.length) {
        const it = items[i]; if (it !== '-' && !it.header && !it.disabled) return i;
      }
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
        if (pos.side === 'right') place(m.el, r.x + r.w, r.y, { flipX: r.x });
        else if (pos.side === 'top') { place(m.el, pos.align === 'end' ? r.x + r.w - 10 : r.x, 0, {}); if (pos.align === 'end') m.el.style.left = Math.max(0, r.x + r.w - m.el.offsetWidth) + 'px'; m.el.style.top = Math.max(0, r.y - m.el.offsetHeight - 4) + 'px'; }
        else place(m.el, pos.align === 'end' ? r.x + r.w - 10 : r.x, r.y + r.h + 2, { flipY: r.y });
        if (pos.align === 'end' && pos.side !== 'top') m.el.style.left = Math.max(0, r.x + r.w - m.el.offsetWidth) + 'px';
      } else place(m.el, pos.x, pos.y, { flipX: pos.x, flipY: pos.y, avoidBar: opts.avoidBar });
      m.el.classList.add('w11-pop-in');
      stack.push(m);
      if (opts.keyboard) setHot(m, firstEnabled(items, 0, 1));
      const down = e => { if (!stack.some(s => s.el.contains(e.target)) && !(opts.keep && opts.keep.contains(e.target))) closeMenus(); };
      const key = e => {
        if (!stack.length) return;
        const top = stack[stack.length - 1], k = e.key;
        const stop = () => { e.preventDefault(); e.stopPropagation(); };
        if (k === 'Escape') { stop(); if (stack.length > 1) closeFrom(stack.length - 1); else closeMenus(); }
        else if (k === 'ArrowDown' || k === 'ArrowUp') { stop(); const d = k === 'ArrowDown' ? 1 : -1; setHot(top, firstEnabled(top.items, top.hot < 0 ? (d > 0 ? 0 : top.items.length - 1) : (top.hot + d + top.items.length) % top.items.length, d)); }
        else if (k === 'ArrowRight') { stop(); if (top.hot >= 0 && top.items[top.hot].sub) { const sm = openSub(top, top.hot); if (sm) setHot(sm, firstEnabled(sm.items, 0, 1)); } else if (opts.onRight) opts.onRight(); }
        else if (k === 'ArrowLeft') { stop(); if (stack.length > 1) closeFrom(stack.length - 1); else if (opts.onLeft) opts.onLeft(); }
        else if (k === 'Enter') { stop(); if (top.hot >= 0) activate(top, top.hot); }
        else if (k.length === 1) {
          const up = k.toUpperCase();
          const idx = top.items.findIndex(it => it !== '-' && it.label && it.label.indexOf('(' + up + ')') >= 0 && !it.disabled);
          if (idx >= 0) { stop(); activate(top, idx); }
        }
      };
      setTimeout(() => {
        document.addEventListener('pointerdown', down, true);
        document.addEventListener('keydown', key, true);
        window.addEventListener('blur', closeMenus);
      }, 0);
      gl = () => { document.removeEventListener('pointerdown', down, true); document.removeEventListener('keydown', key, true); window.removeEventListener('blur', closeMenus); };
      return closeMenus;
    }
    const menuOpen = () => stack.length > 0;

    /* ================= 菜单栏（记事本/画图等的"文件 编辑 查看"） ================= */
    function menubar(container, spec) {
      const bar = h('<div class="w11-menubar"></div>');
      let open = -1;
      spec.forEach((s, i) => bar.appendChild(h('<button class="mb" data-i="' + i + '">' + esc(s.label) + '</button>')));
      container.appendChild(bar);
      function show(i) {
        const b = bar.querySelector('.mb[data-i="' + i + '"]');
        bar.querySelectorAll('.mb').forEach(x => x.classList.remove('open'));
        menu(spec[i].items, { anchor: b, side: 'bottom' }, {
          keep: bar, minW: 200,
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
    function showTip(text, anchor, side) {
      hideTip();
      tipEl = h('<div class="w11-tip"></div>'); tipEl.textContent = text;
      place(tipEl, 0, 0);
      const r = rectOf(anchor), w = tipEl.offsetWidth, hh = tipEl.offsetHeight;
      let x = r.x + r.w / 2 - w / 2, y = side === 'top' ? r.y - hh - 8 : r.y + r.h + 8;
      if (y + hh > root.clientHeight) y = r.y - hh - 8;
      if (y < 0) y = r.y + r.h + 8;
      tipEl.style.left = Math.round(Math.max(4, Math.min(root.clientWidth - w - 4, x))) + 'px'; tipEl.style.top = Math.round(y) + 'px';
    }
    sys.ctx.listen(root, 'pointerover', e => {
      const t = e.target.closest && e.target.closest('[data-tip]');
      if (t === tipFor) return;
      hideTip();
      if (!t || !root.contains(t) || stack.some(s => s.el.contains(t) && !t.classList.contains('mtb'))) return;
      tipFor = t;
      tipT = setTimeout(() => { if (tipFor === t && document.contains(t)) { const txt = t.getAttribute('data-tip'); if (txt) showTip(txt, t, t.getAttribute('data-tip-side') || (t.closest('.w11-taskbar') ? 'top' : 'bottom')); tipFor = t; } }, 600);
    });
    sys.ctx.listen(root, 'pointerdown', hideTip, true);
    sys.ctx.listen(root, 'pointerleave', hideTip);

    return { menu, closeMenus, menuOpen, menubar, place, rectOf, local, hideTip, showTip };
  };
})();
