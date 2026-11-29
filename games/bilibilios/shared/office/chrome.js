/* ===========================================================
   OSSim 共享办公引擎 · 外框（工具栏/功能区/菜单）——控件与刷新
   命令：app.cmds[id] = { label, icon, key, big, type:'btn'|'toggle'|'select'|'color'|'menu', options, width,
                          run(arg), state() → { on, disabled, value, label } , items(app) → [{label, run, on, icon} | '-'] }
   布局（editor.ui）：{ tabs:[{ name, groups:[{ name, items:[id | [id,id…]] }] }], menus:[{ name, items:[id|'-'|{sub,items}] }],
                     toolbars:[[id|'|']], insert:[id], mobile:[id], file:[id], inspector:[同 tabs] }
   布局实现见 chrome2.js
   =========================================================== */
(function () {
  'use strict';
  const O = OSSim.office, U = OSSim.u, esc = U.esc;
  const PALETTE = ['#000000', '#434343', '#666666', '#999999', '#cccccc', '#efefef', '#ffffff',
    '#c00000', '#ff0000', '#ffc000', '#ffff00', '#92d050', '#00b050', '#00b0f0', '#0070c0', '#002060', '#7030a0',
    '#f4cccc', '#fce5cd', '#fff2cc', '#d9ead3', '#d0e0e3', '#cfe2f3', '#d9d2e9', '#ead1dc',
    '#e06666', '#f6b26b', '#ffd966', '#93c47d', '#76a5af', '#6fa8dc', '#8e7cc3', '#c27ba0',
    '#990000', '#b45f06', '#bf9000', '#38761d', '#134f5c', '#0b5394', '#351c75', '#741b47'];
  O.PALETTE = PALETTE;

  const C = O.chrome = {
    layouts: {},
    build(app) {
      const ui = app.editor.ui || {};
      const kind = app.opts.mobile ? 'mobile' : ({ office2003: 'menubar', libre: 'menubar', gdocs: 'menubar', iwork: 'iwork' }[app.opts.skin] || 'ribbon');
      app.layout = kind;
      app.el.classList.add('ofx-l-' + kind);
      const top = U.h('<div class="ofx-top"></div>');
      const main = U.h('<div class="ofx-main"></div>');
      const status = U.h('<div class="ofx-status"><span class="ofx-st-l"></span><span class="ofx-st-sp"></span><span class="ofx-st-r"></span></div>');
      app.el.append(top, main, status);
      main.appendChild(app.editor.el);
      app.topEl = top; app.mainEl = main; app.statusEl = status;
      app.setStatus = (l, r) => { if (l != null) status.querySelector('.ofx-st-l').innerHTML = l; if (r != null) status.querySelector('.ofx-st-r').innerHTML = r; };
      C.layouts[kind](app, ui, top, main);
      /* 控件事件（委托） */
      app.listen(app.el, 'click', e => {
        const b = e.target.closest('[data-c]');
        if (!b || !app.el.contains(b) || b.tagName === 'SELECT' || b.disabled) return;
        const c = app.cmds[b.dataset.c]; if (!c) return;
        if (b.classList.contains('ofx-dd') || c.type === 'menu' || (c.type === 'color' && e.target.closest('.ofx-dd-arrow'))) { C.dropdown(app, b, c); return; }
        if (c.type === 'color') { c.run(b.dataset.last || c.def || '#c00000'); app.refresh(); return; }
        if (c.type === 'select') return;
        app.closeMenus && app.closeMenus();
        Promise.resolve(c.run()).then(() => app.refresh());
      });
      app.listen(app.el, 'mousedown', e => {   // 点工具栏按钮不让编辑区失去选区
        const b = e.target.closest('.ofx-top [data-c], .ofx-insp [data-c], .ofx-mbar [data-c], .ofx-pop [data-c], .ofx-pop .ofx-mi, .ofx-pop .ofx-sw');
        if (b && b.tagName !== 'SELECT' && b.tagName !== 'INPUT') e.preventDefault();
      });
      app.listen(app.el, 'change', e => {
        const s = e.target.closest('select[data-c], input[data-c]'); if (!s) return;
        const c = app.cmds[s.dataset.c]; if (!c) return;
        Promise.resolve(c.run(s.value)).then(() => { app.refresh(); app.focus(); });
      });
    },

    /* ---------- 控件 HTML ---------- */
    w(app, id, mode) {
      if (id === '|') return '<span class="ofx-sep"></span>';
      if (Array.isArray(id)) return '<div class="ofx-stack">' + id.map(i => C.w(app, i, 'small')).join('') + '</div>';
      const c = app.cmds[id]; if (!c) return '';
      const tip = esc(c.label + (c.key ? ' (' + c.key + ')' : ''));
      if (c.type === 'select') {
        const opts = typeof c.options === 'function' ? c.options(app) : c.options;
        return '<select class="ofx-selc" data-c="' + id + '" title="' + tip + '" style="width:' + (c.width || 90) + 'px">' +
          opts.map(o => { const v = Array.isArray(o) ? o[0] : o, l = Array.isArray(o) ? o[1] : o; return '<option value="' + esc(v) + '">' + esc(l) + '</option>'; }).join('') + '</select>';
      }
      const big = mode === 'big' || (mode !== 'small' && mode !== 'tb' && c.big);
      const showLabel = big || mode === 'small' || mode === 'label' || mode === 'insert';
      const isDD = c.type === 'menu';
      const cls = 'ofx-b' + (big ? ' ofx-big' : '') + (mode === 'small' ? ' ofx-sm' : '') + (mode === 'insert' ? ' ofx-ins' : '') + (isDD ? ' ofx-dd' : '') + (c.type === 'color' ? ' ofx-color' : '');
      const lbl = c.short || c.label.replace(/…$/, '');
      return '<button class="' + cls + '" data-c="' + id + '" title="' + tip + '"' + (c.type === 'color' ? ' style="--ofx-fc:' + (c.def || '#c00000') + ';--ofx-hc:' + (c.def || '#ffff00') + ';--ofx-bc:' + (c.def || '#ffff00') + '"' : '') + '>' +
        O.glyph(c.icon || 'more', big ? 30 : 16) + (showLabel ? '<span class="ofx-bl">' + esc(lbl) + '</span>' : '') +
        (isDD || c.type === 'color' ? '<span class="ofx-dd-arrow">' + O.glyph('chevron', 9) + '</span>' : '') + '</button>';
    },

    /* ---------- 下拉：菜单 / 颜色 ---------- */
    dropdown(app, anchor, c) {
      const id = anchor.dataset.c;
      if (anchor._pop && anchor._pop.isConnected) { anchor._pop.close(); return; }
      let html;
      if (c.type === 'color') {
        html = '<div class="ofx-pal">' + (c.none ? '<button class="ofx-mi ofx-pal-none" data-v="">' + esc(c.none) + '</button>' : '') +
          '<div class="ofx-sws">' + PALETTE.map(p => '<button class="ofx-sw" data-v="' + p + '" style="background:' + p + '" title="' + p + '"></button>').join('') + '</div>' +
          '<label class="ofx-mi ofx-pal-more">其他颜色…<input type="color" value="' + (anchor.dataset.last || '#c00000') + '"></label></div>';
      } else {
        const items = typeof c.items === 'function' ? c.items(app) : c.items;
        html = C.menuHtml(app, items);
      }
      const pop = app.dlg.popover(anchor, html);
      anchor._pop = pop;
      const pick = v => {
        pop.close();
        if (c.type === 'color') { anchor.dataset.last = v; anchor.style.setProperty('--ofx-fc', v || '#fff'); anchor.style.setProperty('--ofx-hc', v || '#fff'); anchor.style.setProperty('--ofx-bc', v || '#fff'); }
        Promise.resolve(c.run(v)).then(() => { app.refresh(); });
      };
      pop.addEventListener('click', e => {
        if (c.type === 'color') { const s = e.target.closest('[data-v]'); if (s) pick(s.dataset.v); return; }
        C.menuClick(app, e, pop, typeof c.items === 'function' ? c.items(app) : c.items);
      });
      const inp = pop.querySelector('input[type=color]');
      if (inp) inp.addEventListener('change', () => pick(inp.value));
    },
    /* 菜单项：id 字符串（命令）| '-' | { label, run, on, icon, disabled, sub:[…] } */
    menuHtml(app, items) {
      return '<div class="ofx-menu">' + items.map((it, i) => {
        if (it === '-' || it === '|') return '<div class="ofx-msep"></div>';
        let label, key = '', on = false, dis = false, icon = null, sub = false;
        if (typeof it === 'string') {
          const c = app.cmds[it]; if (!c) return '';
          const st = (c.state && c.state()) || {};
          label = st.label || c.label; key = c.key || ''; on = !!st.on; dis = !!st.disabled; icon = c.icon; sub = c.type === 'menu' || c.type === 'select' || c.type === 'color';
        } else { label = it.label; on = !!it.on; dis = !!it.disabled; icon = it.icon; key = it.key || ''; sub = !!it.sub; }
        return '<button class="ofx-mi' + (on ? ' ofx-on' : '') + '" data-mi="' + i + '"' + (dis ? ' disabled' : '') + '>' +
          '<span class="ofx-mi-ic">' + (on ? '✓' : icon ? O.glyph(icon, 15) : '') + '</span><span class="ofx-mi-l">' + esc(label) + '</span>' +
          '<span class="ofx-mi-k">' + esc(key) + (sub ? ' ▸' : '') + '</span></button>';
      }).join('') + '</div>';
    },
    menuClick(app, e, pop, items) {
      const b = e.target.closest('[data-mi]'); if (!b || b.disabled) return;
      const it = items[+b.dataset.mi];
      if (typeof it === 'string') {
        const c = app.cmds[it];
        if (c.type === 'menu' || c.type === 'color') { const p2 = app.el.querySelector('.ofx-hidden-anchor') || C.hiddenAnchor(app); C.placeAnchor(app, p2, b); pop.close(); C.dropdown(app, p2, c); p2.dataset.c = it; return; }
        if (c.type === 'select') {
          pop.close();
          const opts = typeof c.options === 'function' ? c.options(app) : c.options;
          const st = (c.state && c.state()) || {};
          const sub = opts.map(o => { const v = Array.isArray(o) ? o[0] : o, l = Array.isArray(o) ? o[1] : o; return { label: l, on: String(st.value) === String(v), run: () => c.run(v) }; });
          const a = C.hiddenAnchor(app); C.placeAnchor(app, a, b);
          C.dropdown(app, a, { type: 'menu', items: sub }); return;
        }
        pop.close(); Promise.resolve(c.run()).then(() => app.refresh()); return;
      }
      if (it.sub) { const a = C.hiddenAnchor(app); C.placeAnchor(app, a, b); pop.close(); C.dropdown(app, a, { type: 'menu', items: it.sub }); return; }
      pop.close(); Promise.resolve(it.run && it.run()).then(() => app.refresh());
    },
    hiddenAnchor(app) {
      let a = app.el.querySelector('.ofx-hidden-anchor');
      if (!a) { a = U.h('<span class="ofx-hidden-anchor"></span>'); app.el.appendChild(a); }
      return a;
    },
    placeAnchor(app, a, b) {
      const rr = app.el.getBoundingClientRect(), br = b.getBoundingClientRect(), k = rr.width / (app.el.offsetWidth || 1);
      const mobile = app.opts.mobile;
      a.style.left = (mobile ? (br.left - rr.left) / k + 20 : (br.right - rr.left) / k) + 'px';
      a.style.top = ((mobile ? br.top : br.top - br.height) - rr.top) / k + 'px';
      a.style.width = '1px'; a.style.height = (br.height / k) + 'px';
    },

    /* ---------- 刷新状态 ---------- */
    refresh(app) {
      app.el.querySelectorAll('.ofx-top [data-c], .ofx-insp [data-c], .ofx-mbar [data-c]').forEach(el => {
        const c = app.cmds[el.dataset.c]; if (!c || !c.state) return;
        let st; try { st = c.state() || {}; } catch (e) { st = {}; }
        el.classList.toggle('ofx-on', !!st.on);
        el.disabled = !!st.disabled;
        if (el.tagName === 'SELECT' && st.value != null && document.activeElement !== el) {
          const v = String(st.value);
          if (![...el.options].some(o => o.value === v)) { const o = document.createElement('option'); o.value = v; o.textContent = v; o.dataset.tmp = 1; el.appendChild(o); }
          el.value = v;
        }
      });
      app.editor.refresh && app.editor.refresh();
    },

    /* ---------- 快捷键 ---------- */
    key(app, e) {
      if (e.defaultPrevented) return;
      const parts = [];
      if (e.ctrlKey || e.metaKey) parts.push('Ctrl');
      if (e.altKey) parts.push('Alt');
      if (e.shiftKey) parts.push('Shift');
      let k = e.key.length === 1 ? e.key.toUpperCase() : e.key;
      if (k === ' ') k = 'Space';
      const combo = parts.concat(k).join('+');
      for (const id in app.cmds) {
        const c = app.cmds[id];
        if (!c.key) continue;
        const keys = c.key.split(' / ');
        if (keys.indexOf(combo) >= 0) {
          if (c.type === 'menu' || c.type === 'select' || c.type === 'color') continue;
          if (c.state && (c.state() || {}).disabled) continue;
          e.preventDefault(); e.stopPropagation();
          Promise.resolve(c.run()).then(() => app.refresh());
          return;
        }
      }
    }
  };
})();
