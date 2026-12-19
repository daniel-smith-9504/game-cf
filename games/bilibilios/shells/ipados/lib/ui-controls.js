/* ===========================================================
   iPadOS · lib/ui-controls.js —— UIKit 风格组件（二）：分组列表、开关、分段控件、滑块、搜索栏、卡片式模态页
     ui.group({ header, footer, rows:[row], plain }) → Element
       row = { title, subtitle, value, icon:'sf名'|{ sf, bg, color }|{ img }|{ html }, chevron, check, toggle:{ on, onChange },
               onTap(e, rowEl), danger, tint, id, html(自定义右侧), info(ⓘ 按钮回调), cls }
     ui.list(container, groups)          连续渲染多个分组
     ui.toggle(on, onChange) → { el, set(v), get() }
     ui.segmented(items, index, onChange) → { el, set(i), get() }
     ui.slider({ value 0..1, onInput, onChange, left, right }) → { el, set(v) }
     ui.searchBar({ placeholder, onInput, onFocus, onCancel }) → { el, input, clear() }
     ui.empty(icon, title, text) → html
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ipados;
  const U = OSSim.u;
  const UI = NS.UI = NS.UI || {};

  UI.iconBox = function (ic, size) {
    size = size || 29;
    if (!ic) return '';
    if (typeof ic === 'string') ic = { sf: ic };
    if (ic.app) return NS.iconHTML(ic.app, size, 'row-appicon');
    if (ic.html) return '<span class="row-ic" style="width:' + size + 'px;height:' + size + 'px">' + ic.html + '</span>';
    if (ic.img) return '<span class="row-ic" style="width:' + size + 'px;height:' + size + 'px;background:center/cover url(' + ic.img + ')"></span>';
    const color = ic.color || (ic.bg ? '#fff' : 'var(--ipados-tint)');
    return '<span class="row-ic' + (ic.bg ? ' row-ic-bg' : '') + '" style="width:' + size + 'px;height:' + size + 'px;' + (ic.bg ? 'background:' + ic.bg : '') + '">' +
      NS.sf(ic.sf, { size: ic.bg ? Math.round(size * (ic.scale || 0.66)) : size * 0.8, color, weight: ic.weight || (ic.bg ? 2 : 1.8) }) + '</span>';
  };

  UI.controls = function (api) {
    const ui = {};

    ui.toggle = function (on, onChange, o) {
      o = o || {};
      const el = U.h('<button class="pd-switch' + (on ? ' on' : '') + '" role="switch"><i></i></button>');
      let v = !!on;
      const set = (nv, fire) => { if (nv === v) return; v = !!nv; el.classList.toggle('on', v); if (fire && onChange) onChange(v); };
      el.addEventListener('click', e => { e.stopPropagation(); if (el.disabled) return; set(!v, true); NS.haptic(6); });
      api.pan(el, {
        axis: 'x', threshold: 4,
        move(p) { const want = p.dx > 6 ? true : p.dx < -6 ? false : v; el.classList.toggle('on', want); el.classList.add('sw-press'); this.want = want; },
        end() { el.classList.remove('sw-press'); if (this.want != null && this.want !== v) set(this.want, true); else el.classList.toggle('on', v); }
      });
      if (o.color) el.style.setProperty('--ipados-sw-on', o.color);
      return { el, set: x => set(x, false), get: () => v };
    };

    ui.segmented = function (items, index, onChange, o) {
      o = o || {};
      const el = U.h('<div class="pd-seg' + (o.cls ? ' ' + o.cls : '') + '"><span class="seg-thumb"></span>' + items.map((t, i) => '<button data-i="' + i + '">' + U.esc(t) + '</button>').join('') + '</div>');
      let cur = index || 0;
      const thumb = U.q('.seg-thumb', el);
      function paint() {
        const n = items.length;
        thumb.style.width = 'calc((100% - 4px) / ' + n + ')';
        thumb.style.transform = 'translateX(' + (cur * 100) + '%)';
        U.qa('button', el).forEach((b, i) => b.classList.toggle('on', i === cur));
      }
      U.on(el, 'click', 'button', (e, b) => { const i = +b.getAttribute('data-i'); if (i === cur) return; cur = i; paint(); onChange && onChange(i); NS.haptic(4); });
      paint();
      return { el, set(i) { cur = i; paint(); }, get: () => cur };
    };

    ui.slider = function (o) {
      o = o || {};
      const el = U.h('<div class="pd-slider">' + (o.left ? '<span class="sl-l">' + NS.sf(o.left, { size: 18 }) + '</span>' : '') +
        '<div class="sl-track"><div class="sl-fill"></div><div class="sl-knob"></div></div>' + (o.right ? '<span class="sl-r">' + NS.sf(o.right, { size: 22 }) + '</span>' : '') + '</div>');
      const track = U.q('.sl-track', el), fill = U.q('.sl-fill', el), knob = U.q('.sl-knob', el);
      let v = o.value == null ? 0.5 : o.value;
      // 填充条用 transform，旋钮用相对轨道的 left；拖动开始缓存轨道几何，移动中不再读布局
      const paint = () => { fill.style.transform = 'scaleX(' + v + ')'; knob.style.left = 'calc((100% - 28px) * ' + v + ')'; };
      let geo = null;
      const measure = () => {
        const r = track.getBoundingClientRect(), sc = (OSSim.screen && OSSim.screen.scale) || 1;
        return { rx: r.left / sc - api.sys.device.getBoundingClientRect().left / sc, w: r.width / sc };
      };
      const fromX = x => { const g = geo || measure(); return U.clamp((x * 1 - g.rx - 14) / (g.w - 28), 0, 1); };
      api.pan(track, {
        axis: 'x', threshold: 0,
        start(p) { geo = measure(); v = fromX(p.x); paint(); o.onInput && o.onInput(v); },
        move(p) { v = fromX(p.x); paint(); o.onInput && o.onInput(v); },
        end() { geo = null; o.onChange && o.onChange(v); },
        cancel() { geo = null; o.onChange && o.onChange(v); },
        tap(p) { v = fromX(p.x); paint(); o.onInput && o.onInput(v); o.onChange && o.onChange(v); }
      });
      paint();
      return { el, set(x) { v = U.clamp(x, 0, 1); paint(); }, get: () => v };
    };

    ui.searchBar = function (o) {
      o = o || {};
      const el = U.h('<div class="pd-search"><label class="srch-field">' + NS.sf('magnifyingglass', { size: 17, weight: 2.1 }) +
        '<input type="search" enterkeyhint="search" placeholder="' + U.esc(o.placeholder || '搜索') + '"><button class="srch-clear">' + NS.sf('xmark-circle-fill', { size: 17, knock: 'var(--ipados-bg)' }) + '</button>' +
        (o.mic !== false ? '<span class="srch-mic">' + NS.sf('mic-fill', { size: 17 }) + '</span>' : '') + '</label><button class="pd-btn srch-cancel">取消</button></div>');
      const input = U.q('input', el);
      const upd = () => { el.classList.toggle('has-text', !!input.value); o.onInput && o.onInput(input.value.trim()); };
      input.addEventListener('input', upd);
      input.addEventListener('focus', () => { el.classList.add('focused'); o.onFocus && o.onFocus(); });
      input.addEventListener('blur', () => { if (!input.value) el.classList.remove('focused'); });
      input.addEventListener('keydown', e => { if (e.key === 'Enter') { o.onSubmit && o.onSubmit(input.value.trim()); input.blur(); } });
      U.q('.srch-clear', el).addEventListener('click', e => { e.preventDefault(); input.value = ''; upd(); input.focus(); });
      U.q('.srch-cancel', el).addEventListener('click', () => { input.value = ''; el.classList.remove('focused'); input.blur(); upd(); o.onCancel && o.onCancel(); });
      return { el, input, clear() { input.value = ''; upd(); }, set(t) { input.value = t || ''; el.classList.toggle('focused', !!t); upd(); }, get value() { return input.value.trim(); } };
    };

    function rowHTML(r, i) {
      const icon = UI.iconBox(r.icon, r.iconSize);
      const right = (r.value != null ? '<span class="row-value">' + U.esc(r.value) + '</span>' : '') + (r.html || '') +
        (r.toggle ? '<span class="row-toggle"></span>' : '') + (r.info ? '<button class="row-info pd-btn">' + NS.sf('info-circle', { size: 22, weight: 1.6 }) + '</button>' : '') +
        (r.check ? '<span class="row-check">' + NS.sf('checkmark', { size: 18, weight: 2.6 }) + '</span>' : '') +
        (r.chevron ? '<span class="row-chev">' + NS.sf('chevron-right', { size: 14, weight: 3 }) + '</span>' : '');
      const tap = r.onTap || r.chevron;
      return '<div class="pd-row' + (tap ? ' pd-pressable' : '') + (r.danger ? ' row-danger' : '') + (r.tint ? ' row-tint' : '') + (r.center ? ' row-center' : '') + (r.subtitle ? ' row-sub' : '') + (r.cls ? ' ' + r.cls : '') + '" data-i="' + i + '"' + (r.id ? ' data-id="' + U.esc(r.id) + '"' : '') + '>' +
        icon + '<div class="row-main"><div class="row-text"><div class="row-title">' + (r.titleHTML || U.esc(r.title)) + '</div>' + (r.subtitle ? '<div class="row-subtitle">' + U.esc(r.subtitle) + '</div>' : '') + '</div>' +
        '<div class="row-right">' + right + '</div></div></div>';
    }
    ui.group = function (g) {
      const rows = (g.rows || []).filter(Boolean);
      const el = U.h('<div class="pd-group' + (g.plain ? ' plain' : '') + (g.cls ? ' ' + g.cls : '') + '">' + (g.header ? '<div class="grp-head">' + (g.headerHTML ? g.header : U.esc(g.header)) + '</div>' : '') +
        '<div class="grp-body">' + rows.map(rowHTML).join('') + '</div>' + (g.footer ? '<div class="grp-foot">' + (g.footerHTML ? g.footer : U.esc(g.footer)) + '</div>' : '') + '</div>');
      U.qa('.pd-row', el).forEach(rowEl => {
        const r = rows[+rowEl.getAttribute('data-i')];
        if (r.toggle) { const t = ui.toggle(r.toggle.on, r.toggle.onChange); U.q('.row-toggle', rowEl).appendChild(t.el); r._toggle = t; }
        if (r.onTap || r.chevron) rowEl.addEventListener('click', e => { if (r.onTap) r.onTap(e, rowEl, r); });
        if (r.info) U.q('.row-info', rowEl).addEventListener('click', e => { e.stopPropagation(); r.info(e, rowEl, r); });
        if (r.mount) r.mount(rowEl, r);
      });
      el.rows = rows;
      return el;
    };
    ui.list = function (container, groups) { groups.filter(Boolean).forEach(g => container.appendChild(g.nodeType ? g : ui.group(g))); return container; };
    ui.empty = (icon, title, text) => '<div class="pd-empty">' + (icon ? NS.sf(icon, { size: 56, weight: 1.4 }) : '') + '<b>' + U.esc(title || '') + '</b>' + (text ? '<p>' + U.esc(text) + '</p>' : '') + '</div>';

    return ui;
  };
  function bindBtns(holder, list) {
    holder.innerHTML = (list || []).map(b => UI.btnHTML(b)).join('');
    Array.from(holder.children).forEach((el, i) => el.addEventListener('click', e => { e.stopPropagation(); list[i].onTap && list[i].onTap(e, el); }));
  }
})();
