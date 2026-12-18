/* ===========================================================
   iPadOS · lib/ui.js —— UIKit 风格组件（iPad 版）
   每个应用拿到 api.ui = NS.UI.create(api)（宽度都相对应用自己的窗口，分屏/侧拉/台前调度里自动适配）
     ui.nav(container, spec, opts)     导航栈：push/pop/popToRoot/replaceRoot，左边缘右滑返回
       spec = { title, large, bg:'grouped'|'plain'|css, left:[btn], right:[btn], search:{…}, render(content, page), onShow, onHide, cls }
       btn  = { text | icon(sf), onTap(e, el), bold, color, id, disabled }
     ui.columns(container, [{ id, width }], { compactAt })   多栏布局（侧边栏 + 内容 + 详情），窄了自动变成导航栈
       → { el, mode:'wide'|'compact', col(id), show(id), back(), sidebar(open?), on(fn(mode)), isCompact() }
     ui.tabs(container, [{ id, title, icon, render(el, tabs) }], { selected, onChange, persist })   iPadOS 18 顶部悬浮标签栏（窄时回到底部）
     ui.sheet({ title, left, right, render(el, sheet), onClose, width, height, grouped })   表单页（居中卡片；窄时从底部弹出）
     ui.alert({ title, message, buttons:[{ text, style:'cancel'|'destructive', onTap }], input:{ placeholder, value } })
     ui.menu(anchorEl, items, { side, align })   弹出菜单 items:[{ title, icon, onTap, danger, checked, disabled } | '-']
   以及 ui-controls.js 里的 group / list / toggle / segmented / slider / searchBar / empty
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ipados;
  const U = OSSim.u;
  const UI = NS.UI = NS.UI || {};

  function btnHTML(b, cls) {
    const inner = b.icon ? NS.sf(b.icon, { size: b.size || 23, weight: b.weight || 1.9 }) + (b.text ? '<span>' + U.esc(b.text) + '</span>' : '') : U.esc(b.text);
    return '<button class="pd-btn pd-bar-btn' + (b.icon ? ' is-icon' : '') + (b.bold ? ' is-bold' : '') + (b.on ? ' is-on' : '') + (cls ? ' ' + cls : '') + '"' +
      (b.color ? ' style="color:' + b.color + '"' : '') + (b.id ? ' data-id="' + b.id + '"' : '') + (b.title ? ' title="' + U.esc(b.title) + '"' : '') + (b.disabled ? ' disabled' : '') + '>' + inner + '</button>';
  }
  function bindBtns(holder, list) {
    list = (list || []).filter(Boolean);
    holder.innerHTML = list.map(b => btnHTML(b)).join('');
    Array.from(holder.children).forEach((el, i) => {
      const b = list[i];
      el.addEventListener('click', e => { e.stopPropagation(); b.onTap && b.onTap(e, el); });
    });
  }
  UI.btnHTML = btnHTML;
  UI.bindBtns = bindBtns;
  const relRect = (el, host) => {
    const sc = (OSSim.screen && OSSim.screen.scale) || 1, a = el.getBoundingClientRect(), b = host.getBoundingClientRect();
    return { x: (a.left - b.left) / sc, y: (a.top - b.top) / sc, w: a.width / sc, h: a.height / sc };
  };
  UI.relRect = relRect;

  UI.create = function (api) {
    const ui = Object.create(UI.controls ? UI.controls(api) : {});

    /* ===================== 导航栈 ===================== */
    ui.nav = function (container, rootSpec, opts) {
      opts = opts || {};
      const el = U.h('<div class="pd-nav"></div>');
      container.appendChild(el);
      const stack = [];
      let busy = false;
      const W = () => el.clientWidth || 400;

      function makePage(spec) {
        const large = !!spec.large;
        const bg = spec.bg === 'grouped' ? 'var(--ipados-gbg)' : spec.bg === 'plain' || !spec.bg ? 'var(--ipados-bg)' : spec.bg;
        const pg = U.h('<div class="pd-page' + (large ? ' has-large' : '') + (spec.cls ? ' ' + spec.cls : '') + (spec.bg === 'grouped' ? ' pg-grouped' : '') + '">' +
          '<div class="pd-navbar"><div class="nb-bg"></div><div class="nb-row"><div class="nb-left"></div><div class="nb-title"></div><div class="nb-right"></div></div></div>' +
          '<div class="pd-page-content pd-scroll"><div class="pd-page-inner">' + (large ? '<div class="pd-large-title"></div>' : '') +
          (spec.search ? '<div class="pd-page-search"></div>' : '') + '<div class="pd-page-body"></div></div></div><div class="pd-page-shade"></div></div>');
        pg.style.background = bg;
        const page = {
          el: pg, spec, nav,
          bar: U.q('.pd-navbar', pg), content: U.q('.pd-page-body', pg), scroll: U.q('.pd-page-content', pg),
          setTitle(t) {
            spec.title = t;
            U.q('.nb-title', pg).textContent = t || '';
            const lt = U.q('.pd-large-title', pg); if (lt) lt.textContent = t || '';
          },
          setRight(list) { spec.right = list; bindBtns(U.q('.nb-right', pg), list); },
          setLeft(list) { spec.left = list; renderLeft(page); },
          refresh() { const y = page.scroll.scrollTop; page.content.innerHTML = ''; spec.render && spec.render(page.content, page); page.scroll.scrollTop = y; },
          get index() { return stack.indexOf(page); }
        };
        page.setTitle(spec.title);
        bindBtns(U.q('.nb-right', pg), spec.right);
        if (spec.search) {
          const sb = ui.searchBar(Object.assign({ placeholder: '搜索' }, spec.search));
          U.q('.pd-page-search', pg).appendChild(sb.el);
          page.searchBar = sb;
        }
        if (spec.titleView) { const tv = U.q('.nb-title', pg); tv.innerHTML = ''; tv.appendChild(typeof spec.titleView === 'string' ? U.h(spec.titleView) : spec.titleView); }
        const sc = page.scroll;
        sc.addEventListener('scroll', () => {
          const y = sc.scrollTop;
          pg.classList.toggle('nb-scrolled', large ? y > 36 : y > 2);
          pg.classList.toggle('nb-edge', y > 2);
          spec.onScroll && spec.onScroll(y, page);
        }, { passive: true });
        return page;
      }
      function renderLeft(page) {
        const holder = U.q('.nb-left', page.el);
        const i = stack.indexOf(page);
        const spec = page.spec;
        const extra = spec.left ? spec.left.filter(Boolean) : [];
        let back = null;
        if (i > 0 && spec.back !== false) {
          const prev = stack[i - 1];
          let t = spec.backTitle || prev.spec.backLabel || prev.spec.title || '返回';
          if (t.length > 8) t = '返回';
          back = { title: t, onTap: () => nav.pop() };
        } else if (i === 0 && nav.rootBack) back = nav.rootBack;
        holder.innerHTML = '';
        if (back) {
          const b = U.h('<button class="pd-btn pd-back">' + NS.sf('chevron-left', { size: 23, weight: 2.6 }) + '<span>' + U.esc(back.title || '返回') + '</span></button>');
          b.addEventListener('click', e => { e.stopPropagation(); back.onTap(); });
          holder.appendChild(b);
        }
        if (extra.length) { const box = document.createElement('span'); box.className = 'nb-extra'; holder.appendChild(box); bindBtns(box, extra); }
      }
      function setPos(page, x, role) {
        const w = W();
        if (role === 'top') { page.el.style.transform = x ? 'translate3d(' + x + 'px,0,0)' : ''; page.el.classList.toggle('pg-moving', !!x); }
        else {
          const p = x / w;
          page.el.style.transform = p < 1 ? 'translate3d(' + (-(1 - p) * w * 0.3) + 'px,0,0)' : '';
          const sh = U.q('.pd-page-shade', page.el);
          sh.style.opacity = String(1 - p); sh.style.display = p < 1 ? 'block' : 'none';
        }
      }
      const animate = (from, to, fn, v0) => NS.spring({ from, to, velocity: v0 || 0, response: 0.42, damping: 1, onUpdate: fn }).promise;
      const nav = {
        el, stack, api, rootBack: null,
        get top() { return stack[stack.length - 1]; },
        get root() { return stack[0]; },
        push(spec, o) {
          if (busy) return null;
          o = o || {};
          const prev = nav.top;
          const page = makePage(spec);
          stack.push(page);
          el.appendChild(page.el);
          renderLeft(page);
          try { spec.render && spec.render(page.content, page); } catch (e) { console.error(e); }
          if (!prev || o.animated === false) {
            if (prev) { prev.el.classList.add('pg-hidden'); prev.spec.onHide && prev.spec.onHide(prev); }
            spec.onShow && spec.onShow(page); opts.onChange && opts.onChange(nav); return page;
          }
          busy = true;
          const w = W();
          setPos(page, w, 'top');
          prev.spec.onHide && prev.spec.onHide(prev);
          animate(0, 1, p => { setPos(page, w * (1 - p), 'top'); setPos(prev, w * (1 - p), 'under'); }).then(() => {
            busy = false; setPos(page, 0, 'top'); prev.el.classList.add('pg-hidden'); prev.el.style.transform = '';
            spec.onShow && spec.onShow(page); opts.onChange && opts.onChange(nav);
          });
          return page;
        },
        pop(o) {
          o = o || {};
          if (busy || stack.length < 2) return Promise.resolve(false);
          const page = stack[stack.length - 1], prev = stack[stack.length - 2];
          busy = true;
          prev.el.classList.remove('pg-hidden');
          const w = W();
          page.spec.onHide && page.spec.onHide(page);
          if (o.animated === false) { finishPop(page, prev); return Promise.resolve(true); }
          return animate((o.fromX || 0) / w, 1, p => { setPos(page, w * p, 'top'); setPos(prev, w * p, 'under'); }, o.velocity ? o.velocity / w : 0)
            .then(() => { finishPop(page, prev); return true; });
        },
        popToRoot(o) {
          while (stack.length > 2) { const p = stack.splice(stack.length - 2, 1)[0]; p.el.remove(); }
          return nav.pop(o);
        },
        replaceRoot(spec) { stack.splice(0).forEach(p => p.el.remove()); busy = false; return nav.push(spec, { animated: false }); },
        refreshLeft() { stack.forEach(renderLeft); }
      };
      function finishPop(page, prev) {
        stack.pop(); page.el.remove(); busy = false;
        setPos(prev, W(), 'under'); prev.el.style.transform = '';
        prev.spec.onShow && prev.spec.onShow(prev);
        opts.onPop && opts.onPop(prev);
        opts.onChange && opts.onChange(nav);
      }
      api.pan(el, {
        axis: 'x', dir: 'right',
        filter: (e, p) => stack.length > 1 && !busy && !opts.noSwipeBack && relRect(el, api.sys.device).x + 26 > p.sx,
        start() { stack[stack.length - 2].el.classList.remove('pg-hidden'); },
        move(p) { const x = Math.max(0, p.dx); setPos(nav.top, x, 'top'); setPos(stack[stack.length - 2], x, 'under'); },
        end(p) {
          const w = W(), x = Math.max(0, p.dx);
          if (x > w * 0.4 || p.vx > 500) nav.pop({ fromX: x, velocity: p.vx });
          else {
            const page = nav.top, prev = stack[stack.length - 2];
            busy = true;
            animate(x / w, 0, q => { setPos(page, w * q, 'top'); setPos(prev, w * q, 'under'); }, p.vx / w).then(() => { busy = false; prev.el.classList.add('pg-hidden'); setPos(page, 0, 'top'); });
          }
        }
      });
      if (rootSpec) nav.push(rootSpec);
      return nav;
    };

    /* ===================== 多栏布局 ===================== */
    ui.columns = function (container, cols, o) {
      o = o || {};
      const el = U.h('<div class="pd-cols"></div>');
      container.appendChild(el);
      const els = {}, subs = [];
      cols.forEach((c, i) => {
        const ce = U.h('<div class="pd-col" data-col="' + c.id + '"></div>');
        if (c.cls) ce.classList.add(...c.cls.split(' '));
        el.appendChild(ce); els[c.id] = ce;
      });
      let mode = null, focus = cols[cols.length - 1].id, sideOpen = o.sidebar !== false, overlay = false;
      const compactAt = o.compactAt || 620;
      function layout() {
        const w = el.clientWidth || container.clientWidth || 800;
        const nm = w < compactAt ? 'compact' : 'wide';
        const changed = nm !== mode;
        mode = nm;
        el.classList.toggle('cols-compact', mode === 'compact');
        if (mode === 'compact') {
          const fi = cols.findIndex(c => c.id === focus);
          cols.forEach((c, i) => {
            const ce = els[c.id];
            ce.style.left = '0px'; ce.style.width = '100%'; ce.classList.remove('col-hidden', 'col-overlay', 'col-last');
            ce.style.transform = i === fi ? '' : i < fi ? 'translate3d(-30%,0,0)' : 'translate3d(100%,0,0)';
            ce.style.visibility = i === fi ? '' : 'hidden';
            ce.style.zIndex = String(i + 1);
          });
        } else {
          /* 宽：固定宽度栏依次排开，最后一栏占满剩余；侧边栏可收起（太窄时变成浮层） */
          let x = 0;
          const fixed = cols.slice(0, -1);
          const need = fixed.reduce((s, c) => s + c.width, 0) + (o.minMain || 360);
          const dropFirst = fixed.length > 1 && need > w && !overlay;
          overlay = false;
          cols.forEach((c, i) => {
            const ce = els[c.id];
            ce.style.transform = ''; ce.style.visibility = ''; ce.style.zIndex = '';
            ce.classList.remove('col-overlay');
            const last = i === cols.length - 1;
            ce.classList.toggle('col-last', last);
            const isSide = i === 0 && cols.length > 1;
            const hidden = isSide && (!sideOpen || dropFirst);
            if (isSide && sideOpen && dropFirst) { ce.classList.add('col-overlay'); ce.style.left = '0px'; ce.style.width = c.width + 'px'; ce.classList.remove('col-hidden'); return; }
            ce.classList.toggle('col-hidden', hidden);
            if (hidden) { ce.style.left = (-c.width) + 'px'; ce.style.width = c.width + 'px'; return; }
            ce.style.left = x + 'px';
            ce.style.width = last ? 'calc(100% - ' + x + 'px)' : c.width + 'px';
            x += last ? 0 : c.width;
          });
        }
        if (changed) subs.forEach(f => { try { f(mode); } catch (e) { console.error(e); } });
      }
      const ctl = {
        el, get mode() { return mode; }, isCompact: () => mode === 'compact',
        col: id => els[id],
        on(fn) { subs.push(fn); return () => subs.splice(subs.indexOf(fn), 1); },
        get focus() { return focus; },
        /* 显示某一栏：窄屏时像导航栈一样推入 */
        show(id, anim) {
          const prevI = cols.findIndex(c => c.id === focus), ni = cols.findIndex(c => c.id === id);
          focus = id;
          if (mode !== 'compact' || prevI === ni || anim === false) { if (mode === 'wide' && els[cols[0].id].classList.contains('col-overlay') && ni > 0) { sideOpen = false; } layout(); return; }
          const a = els[cols[prevI].id], b = els[id], fwd = ni > prevI;
          b.style.visibility = ''; a.style.visibility = '';
          b.style.zIndex = String(fwd ? 50 : 1); a.style.zIndex = String(fwd ? 1 : 50);
          NS.spring({ from: 0, to: 1, response: 0.42, damping: 1, onUpdate: p => {
            if (fwd) { b.style.transform = 'translate3d(' + (100 - 100 * p) + '%,0,0)'; a.style.transform = 'translate3d(' + (-30 * p) + '%,0,0)'; }
            else { a.style.transform = 'translate3d(' + (100 * p) + '%,0,0)'; b.style.transform = 'translate3d(' + (-30 + 30 * p) + '%,0,0)'; }
          }, onDone: layout });
        },
        back() { const i = cols.findIndex(c => c.id === focus); if (i > 0) ctl.show(cols[i - 1].id); },
        sidebar(open) { sideOpen = open == null ? !sideOpen : !!open; layout(); subs.forEach(f => f(mode)); return sideOpen; },
        get sideOpen() { return sideOpen && mode === 'wide'; },
        backBtn(id, title) {
          if (mode !== 'compact') return null;
          const i = cols.findIndex(c => c.id === id);
          return i > 0 ? { title: title || o.backTitles && o.backTitles[cols[i - 1].id] || '返回', onTap: () => ctl.show(cols[i - 1].id) } : null;
        },
        layout
      };
      if (typeof ResizeObserver !== 'undefined') { const ro = new ResizeObserver(() => layout()); ro.observe(el); api.cleanup(() => ro.disconnect()); }
      U.on(el, 'click', '.col-overlay ~ .pd-col', () => { if (els[cols[0].id].classList.contains('col-overlay')) { sideOpen = false; layout(); subs.forEach(f => f(mode)); } });
      requestAnimationFrame(layout);
      layout();
      return ctl;
    };

    /* ===================== 标签栏（iPadOS 18 顶部悬浮；窄时在底部） ===================== */
    ui.tabs = function (container, tabs, o) {
      o = o || {};
      const el = U.h('<div class="pd-tabs"><div class="pd-tab-views"></div><div class="pd-tabbar"><div class="tb-items"></div></div></div>');
      container.appendChild(el);
      const views = U.q('.pd-tab-views', el), items = U.q('.tb-items', el);
      const made = {};
      let cur = null;
      items.innerHTML = tabs.map(t => '<button class="tb-item" data-tab="' + t.id + '"><span class="tb-ic">' + (t.icon ? NS.sf(t.icon, { size: 25, weight: 1.7 }) : '') + '</span><span class="tb-t">' + U.esc(t.title) + '</span><span class="tb-badge"></span></button>').join('');
      const ctl = {
        el,
        get selected() { return cur; },
        select(id) {
          const t = tabs.find(x => x.id === id); if (!t) return;
          if (cur === id) { o.onReselect && o.onReselect(id); const v = made[id]; if (v && v.nav && v.nav.stack.length > 1) v.nav.popToRoot(); return; }
          cur = id;
          if (!made[id]) {
            const v = U.h('<div class="pd-tab-view" data-tab="' + id + '"></div>');
            views.appendChild(v);
            made[id] = { el: v, nav: null };
            const r = t.render(v, ctl);
            if (r && r.push) made[id].nav = r;
          }
          Object.keys(made).forEach(k => made[k].el.classList.toggle('on', k === id));
          U.qa('.tb-item', items).forEach(b => b.classList.toggle('on', b.getAttribute('data-tab') === id));
          o.onChange && o.onChange(id);
          if (o.persist) api.store.set('tab', id);
        },
        badge(id, n) { const b = U.q('[data-tab="' + id + '"] .tb-badge', items); if (b) { b.textContent = n || ''; b.classList.toggle('on', !!n); } },
        view: id => made[id] && made[id].el,
        nav: id => made[id] && made[id].nav,
        setHidden(b) { el.classList.toggle('tb-hidden', !!b); }
      };
      U.on(items, 'click', '.tb-item', (e, b) => ctl.select(b.getAttribute('data-tab')));
      const fit = () => el.classList.toggle('tabs-bottom', (el.clientWidth || 800) < 560);
      if (typeof ResizeObserver !== 'undefined') { const ro = new ResizeObserver(fit); ro.observe(el); api.cleanup(() => ro.disconnect()); }
      fit();
      ctl.select((o.persist && api.store.get('tab', null)) || o.selected || tabs[0].id);
      return ctl;
    };

    /* ===================== 表单页（居中卡片） ===================== */
    ui.sheet = function (o) {
      o = o || {};
      const host = api.el;
      const wrap = U.h('<div class="pd-sheet-wrap"><div class="sh-dim"></div><div class="pd-sheet' + (o.grouped ? ' grouped' : '') + (o.cls ? ' ' + o.cls : '') + '">' +
        (o.title != null || o.left || o.right ? '<div class="sh-bar"><div class="nb-left"></div><div class="sh-title">' + U.esc(o.title || '') + '</div><div class="nb-right"></div></div>' : '') +
        '<div class="sh-content pd-scroll"><div class="sh-inner"></div></div></div></div>');
      host.appendChild(wrap);
      const sheet = U.q('.pd-sheet', wrap), dim = U.q('.sh-dim', wrap);
      const compact = host.clientWidth < 600;
      wrap.classList.toggle('sh-compact', compact);
      if (!compact) { sheet.style.width = Math.min(host.clientWidth - 40, o.width || 540) + 'px'; sheet.style.height = Math.min(host.clientHeight - 60, o.height || 620) + 'px'; }
      const ctl = { el: sheet, content: U.q('.sh-inner', wrap), close, wrap, setTitle(t) { const s = U.q('.sh-title', wrap); if (s) s.textContent = t; } };
      const wrapBtns = list => list.map(b => b && Object.assign({}, b, { onTap: (e, el) => b.onTap ? b.onTap(e, el, ctl) : close() }));
      if (o.left) bindBtns(U.q('.nb-left', wrap), wrapBtns(o.left));
      if (o.right) bindBtns(U.q('.nb-right', wrap), wrapBtns(o.right));
      ctl.setRight = list => bindBtns(U.q('.nb-right', wrap), wrapBtns(list));
      let closed = false;
      const setP = p => {
        dim.style.opacity = String(p);
        sheet.style.transform = compact ? 'translate3d(0,' + ((1 - p) * (sheet.offsetHeight || 600)) + 'px,0)' : 'translate3d(-50%,' + (-50 + (1 - p) * 80) + '%,0)';
        if (!compact) sheet.style.opacity = String(Math.min(1, p * 1.4));
      };
      setP(0);
      requestAnimationFrame(() => NS.spring({ from: 0, to: 1, response: 0.42, damping: 1, onUpdate: setP }));
      function close() {
        if (closed) return; closed = true;
        NS.spring({ from: 1, to: 0, response: 0.36, damping: 1, onUpdate: setP }).promise.then(() => { wrap.remove(); o.onClose && o.onClose(); });
      }
      dim.addEventListener('click', () => { if (!o.modal) close(); });
      try { o.render && o.render(ctl.content, ctl); } catch (e) { console.error(e); }
      return ctl;
    };

    ui.alert = o => UI.alert(api.el, o);
    ui.menu = (anchor, items, opts) => UI.menu(api.sys, anchor, items, opts);
    ui.toast = (t, opts) => api.sys.toast && api.sys.toast(t, opts);
    return ui;
  };

  /* ===================== 警告框（可挂在任意宿主元素上） ===================== */
  UI.alert = function (host, o) {
    o = o || {};
    const btns = (o.buttons && o.buttons.length ? o.buttons : [{ text: '好' }]);
    const wrap = U.h('<div class="pd-alert-wrap"><div class="pd-alert">' +
      '<div class="al-body">' + (o.title ? '<div class="al-title">' + U.esc(o.title) + '</div>' : '') + (o.message ? '<div class="al-msg">' + U.esc(o.message) + '</div>' : '') +
      (o.input ? '<input class="al-input" type="' + (o.input.type || 'text') + '" placeholder="' + U.esc(o.input.placeholder || '') + '" value="' + U.esc(o.input.value || '') + '">' : '') + '</div>' +
      '<div class="al-btns' + (btns.length === 2 ? ' two' : '') + '">' + btns.map((b, i) => '<button data-i="' + i + '" class="' + (b.style === 'cancel' ? 'is-cancel' : '') + (b.style === 'destructive' ? ' is-danger' : '') + (b.bold ? ' is-bold' : '') + '">' + U.esc(b.text) + '</button>').join('') + '</div></div></div>');
    host.appendChild(wrap);
    const input = U.q('.al-input', wrap);
    if (input) setTimeout(() => { input.focus(); input.select(); }, 60);
    let done = false;
    const close = () => { if (done) return; done = true; wrap.classList.add('al-out'); setTimeout(() => wrap.remove(), 200); };
    U.on(wrap, 'click', '.al-btns button', (e, b) => {
      const btn = btns[+b.getAttribute('data-i')];
      close();
      btn.onTap && btn.onTap(input ? input.value : undefined);
    });
    if (input) input.addEventListener('keydown', e => {
      if (e.key === 'Enter') { const b = btns.find(x => x.style !== 'cancel') || btns[0]; close(); b.onTap && b.onTap(input.value); }
      if (e.key === 'Escape') { const b = btns.find(x => x.style === 'cancel'); close(); b && b.onTap && b.onTap(); }
    });
    return { close, el: wrap };
  };

  /* ===================== 弹出菜单（上下文菜单 / 下拉菜单 / iPad 操作表） ===================== */
  UI.menu = function (sys, anchor, items, o) {
    o = o || {};
    if (sys._menuClose) sys._menuClose();
    const layer = sys.menuLayer;
    const list = items.filter(Boolean);
    const el = U.h('<div class="pd-menu' + (o.cls ? ' ' + o.cls : '') + '">' + (o.title ? '<div class="mn-title">' + U.esc(o.title) + '</div>' : '') + list.map((it, i) => {
      if (it === '-') return '<div class="mn-sep"></div>';
      if (it.row) return '<div class="mn-row">' + it.row.map((r, j) => '<button class="mn-chip' + (r.on ? ' on' : '') + '" data-i="' + i + '" data-j="' + j + '">' + NS.sf(r.icon, { size: 20 }) + '<span>' + U.esc(r.title) + '</span></button>').join('') + '</div>';
      return '<button class="mn-item' + (it.danger ? ' danger' : '') + (it.disabled ? ' disabled' : '') + '" data-i="' + i + '">' +
        '<span class="mn-check">' + (it.checked ? NS.sf('checkmark', { size: 15, weight: 2.6 }) : '') + '</span>' +
        '<span class="mn-t">' + U.esc(it.title) + (it.subtitle ? '<small>' + U.esc(it.subtitle) + '</small>' : '') + '</span>' +
        (it.icon ? '<span class="mn-ic">' + NS.sf(it.icon, { size: 19, weight: 1.8 }) + '</span>' : '') + '</button>';
    }).join('') + '</div>');
    const shade = U.h('<div class="pd-menu-shade"></div>');
    layer.appendChild(shade); layer.appendChild(el);
    layer.classList.add('on');
    const dev = sys.device;
    const W = dev.clientWidth, H = dev.clientHeight;
    const a = anchor && anchor.getBoundingClientRect ? relRect(anchor, dev) : (anchor || { x: W / 2, y: H / 2, w: 0, h: 0 });
    const mw = el.offsetWidth, mh = el.offsetHeight;
    let x, y;
    const side = o.side || 'bottom';
    if (side === 'right') { x = a.x + a.w + 8; y = a.y; }
    else if (side === 'left') { x = a.x - mw - 8; y = a.y; }
    else {
      x = o.align === 'end' ? a.x + a.w - mw : o.align === 'start' ? a.x : a.x + a.w / 2 - mw / 2;
      y = a.y + a.h + 8;
      if (y + mh > H - 10 || side === 'top') y = a.y - mh - 8;
    }
    x = U.clamp(x, 10, W - mw - 10); y = U.clamp(y, 30, Math.max(30, H - mh - 10));
    el.style.left = x + 'px'; el.style.top = y + 'px';
    el.style.transformOrigin = (a.x + a.w / 2 - x) + 'px ' + (a.y + a.h / 2 - y) + 'px';
    let closed = false;
    function close() {
      if (closed) return; closed = true;
      sys._menuClose = null;
      el.classList.add('mn-out'); shade.remove();
      setTimeout(() => { el.remove(); if (!layer.children.length) layer.classList.remove('on'); }, 180);
      o.onClose && o.onClose();
    }
    sys._menuClose = close;
    shade.addEventListener('pointerdown', e => { e.preventDefault(); close(); });
    U.on(el, 'click', '.mn-item, .mn-chip', (e, b) => {
      const it = list[+b.getAttribute('data-i')];
      if (!it || it.disabled) return;
      close();
      if (b.classList.contains('mn-chip')) { const r = it.row[+b.getAttribute('data-j')]; r.onTap && r.onTap(); }
      else it.onTap && it.onTap();
    });
    return { close, el };
  };
})();
