/* ===========================================================
   iOS · lib/ui.js —— UIKit 风格组件（一）：导航栈（大标题、返回、左边缘右滑返回）、标签栏
   每个应用拿到 api.ui = NS.UI.create(api, inst)：
     const nav = ui.nav(container, pageSpec)           导航控制器
       pageSpec = { title, large:true, bg:'grouped'|'plain'|css, left:[btn], right:[btn], backTitle,
                    search:{ placeholder, onInput }, render(content, page), onShow(page), onHide(page) }
       btn = { text | icon(sf 名), onTap(e, el), bold, color, id }
       nav.push(spec) / nav.pop() / nav.popToRoot() / nav.top
       page = { el, content, spec, nav, setTitle(t), setRight([btn]), setLeft([btn]), refresh() }
     const tabs = ui.tabs(container, [{ id, title, icon, iconSel, render(el, tabs) }], { selected, onChange })
       tabs.select(id) / tabs.badge(id, n) / tabs.el
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ios;
  const U = OSSim.u;
  const UI = NS.UI = NS.UI || {};

  function btnHTML(b, cls) {
    const inner = b.icon ? NS.sf(b.icon, { size: b.size || 24, weight: b.weight || 1.9 }) : U.esc(b.text);
    return '<button class="ios-btn ios-bar-btn' + (b.icon ? ' is-icon' : '') + (b.bold ? ' is-bold' : '') + (cls ? ' ' + cls : '') + '"' +
      (b.color ? ' style="color:' + b.color + '"' : '') + (b.id ? ' data-id="' + b.id + '"' : '') + (b.disabled ? ' disabled' : '') + '>' + inner + '</button>';
  }
  function bindBtns(holder, list) {
    holder.innerHTML = (list || []).map(b => btnHTML(b)).join('');
    Array.from(holder.children).forEach((el, i) => {
      const b = list[i];
      el.addEventListener('click', e => { e.stopPropagation(); b.onTap && b.onTap(e, el); });
    });
  }
  UI.btnHTML = btnHTML;

  UI.create = function (api, inst) {
    const ui = Object.create(UI.controls ? UI.controls(api) : {});

    /* ===================== 导航栈 ===================== */
    ui.nav = function (container, rootSpec, opts) {
      opts = opts || {};
      const el = U.h('<div class="ios-nav"></div>');
      container.appendChild(el);
      const stack = [];
      let busy = false;

      function makePage(spec) {
        const large = spec.large !== false && !!spec.large;
        const bg = spec.bg === 'grouped' ? 'var(--ios-gbg)' : spec.bg === 'plain' || !spec.bg ? 'var(--ios-bg)' : spec.bg;
        const pg = U.h('<div class="ios-page' + (large ? ' has-large' : '') + (spec.cls ? ' ' + spec.cls : '') + '">' +
          '<div class="ios-navbar"><div class="nb-bg"></div><div class="nb-row"><div class="nb-left"></div><div class="nb-title"></div><div class="nb-right"></div></div></div>' +
          '<div class="ios-page-content ios-scroll"><div class="ios-page-inner">' + (large ? '<div class="ios-large-title"></div>' : '') +
          (spec.search ? '<div class="ios-page-search"></div>' : '') + '<div class="ios-page-body"></div></div></div><div class="ios-page-shade"></div></div>');
        pg.style.background = bg;
        const page = {
          el: pg, spec, nav,
          bar: U.q('.ios-navbar', pg), content: U.q('.ios-page-body', pg), scroll: U.q('.ios-page-content', pg),
          setTitle(t) {
            spec.title = t;
            U.q('.nb-title', pg).textContent = t || '';
            const lt = U.q('.ios-large-title', pg); if (lt) lt.textContent = t || '';
          },
          setRight(list) { spec.right = list; bindBtns(U.q('.nb-right', pg), list); },
          setLeft(list) { spec.left = list; renderLeft(page); },
          refresh() { page.content.innerHTML = ''; spec.render && spec.render(page.content, page); },
          get index() { return stack.indexOf(page); }
        };
        page.setTitle(spec.title);
        bindBtns(U.q('.nb-right', pg), spec.right);
        if (spec.search) {
          const sb = ui.searchBar(Object.assign({ placeholder: '搜索' }, spec.search));
          U.q('.ios-page-search', pg).appendChild(sb.el);
          page.searchBar = sb;
        }
        if (spec.titleView) { const tv = U.q('.nb-title', pg); tv.innerHTML = ''; tv.appendChild(typeof spec.titleView === 'string' ? U.h(spec.titleView) : spec.titleView); }
        // 大标题收起：滚动超过阈值显示小标题和材质背景
        const sc = page.scroll;
        const onScroll = () => {
          const y = sc.scrollTop;
          pg.classList.toggle('nb-scrolled', large ? y > 40 : y > 2);
          pg.classList.toggle('nb-edge', y > 2);
          if (large) {
            const lt = U.q('.ios-large-title', pg);
            if (y < 0) lt.style.transform = 'scale(' + Math.min(1.12, 1 - y / 400) + ')'; else lt.style.transform = '';
          }
          spec.onScroll && spec.onScroll(y, page);
        };
        sc.addEventListener('scroll', onScroll, { passive: true });
        return page;
      }
      function renderLeft(page) {
        const holder = U.q('.nb-left', page.el);
        const i = stack.indexOf(page);
        const spec = page.spec;
        if (spec.left) { bindBtns(holder, spec.left); return; }
        if (i > 0 && spec.back !== false) {
          const prev = stack[i - 1];
          let t = spec.backTitle || prev.spec.backLabel || prev.spec.title || '返回';
          if (t.length > 8) t = '返回';
          holder.innerHTML = '<button class="ios-btn ios-back">' + NS.sf('chevron-left', { size: 23, weight: 2.7 }) + '<span>' + U.esc(t) + '</span></button>';
          holder.firstChild.addEventListener('click', () => nav.pop());
        } else holder.innerHTML = '';
      }
      function setPos(page, x, role) {
        // role: 'top'（入场/离场的页）或 'under'（下面那页，视差 30%）
        const w = api.screen.w;
        if (role === 'top') { page.el.style.transform = x ? 'translate3d(' + x + 'px,0,0)' : ''; page.el.classList.toggle('pg-moving', !!x); }
        else {
          const p = x / w; // 0 → 完全覆盖；1 → 不覆盖
          page.el.style.transform = p < 1 ? 'translate3d(' + (-(1 - p) * w * 0.3) + 'px,0,0)' : '';
          U.q('.ios-page-shade', page.el).style.opacity = String((1 - p) * 0.1 / 0.1 * 1);
          U.q('.ios-page-shade', page.el).style.display = p < 1 ? 'block' : 'none';
        }
      }
      function animate(from, to, fn, v0) {
        return NS.spring({ from, to, velocity: v0 || 0, response: 0.44, damping: 1, onUpdate: fn }).promise;
      }
      const nav = {
        el, stack, api,
        get top() { return stack[stack.length - 1]; },
        push(spec, o) {
          if (busy) return null;
          o = o || {};
          const prev = nav.top;
          const page = makePage(spec);
          stack.push(page);
          el.appendChild(page.el);
          renderLeft(page);
          try { spec.render && spec.render(page.content, page); } catch (e) { console.error(e); }
          if (!prev || o.animated === false) { if (prev) { prev.el.classList.add('pg-hidden'); prev.spec.onHide && prev.spec.onHide(prev); } spec.onShow && spec.onShow(page); return page; }
          busy = true;
          const w = api.screen.w;
          setPos(page, w, 'top');
          prev.spec.onHide && prev.spec.onHide(prev);
          animate(0, 1, p => { setPos(page, w * (1 - p), 'top'); setPos(prev, w * (1 - p), 'under'); }).then(() => {
            busy = false; setPos(page, 0, 'top'); prev.el.classList.add('pg-hidden');
            spec.onShow && spec.onShow(page);
          });
          return page;
        },
        pop(o) {
          o = o || {};
          if (busy || stack.length < 2) return Promise.resolve(false);
          const page = stack[stack.length - 1], prev = stack[stack.length - 2];
          busy = true;
          prev.el.classList.remove('pg-hidden');
          const w = api.screen.w;
          const startX = o.fromX || 0;
          page.spec.onHide && page.spec.onHide(page);
          if (o.animated === false) { finishPop(page, prev); return Promise.resolve(true); }
          return animate(startX / w, 1, p => { setPos(page, w * p, 'top'); setPos(prev, w * p, 'under'); }, o.velocity ? o.velocity / w : 0).then(() => { finishPop(page, prev); return true; });
        },
        popToRoot() {
          while (stack.length > 2) { const p = stack.splice(stack.length - 2, 1)[0]; p.el.remove(); }
          return nav.pop();
        },
        replaceRoot(spec) { stack.splice(0).forEach(p => p.el.remove()); return nav.push(spec, { animated: false }); }
      };
      function finishPop(page, prev) {
        stack.pop(); page.el.remove(); busy = false;
        setPos(prev, w0(), 'under'); prev.el.style.transform = '';
        prev.spec.onShow && prev.spec.onShow(prev);
        opts.onPop && opts.onPop(prev);
      }
      const w0 = () => api.screen.w;

      /* 左边缘右滑返回（跟手） */
      api.pan(el, {
        axis: 'x', dir: 'right',
        filter: (e, p) => stack.length > 1 && !busy && p.sx < 28 && !opts.noSwipeBack,
        start() { const prev = stack[stack.length - 2]; prev.el.classList.remove('pg-hidden'); },
        move(p) {
          const w = api.screen.w, x = Math.max(0, p.dx);
          setPos(nav.top, x, 'top'); setPos(stack[stack.length - 2], x, 'under');
        },
        end(p) {
          const w = api.screen.w, x = Math.max(0, p.dx);
          if (x > w * 0.45 || p.vx > 500) nav.pop({ fromX: x, velocity: p.vx });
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

    /* ===================== 标签栏 ===================== */
    ui.tabs = function (container, tabs, o) {
      o = o || {};
      const el = U.h('<div class="ios-tabs"><div class="ios-tab-views"></div><div class="ios-tabbar"><div class="tb-bg"></div><div class="tb-items"></div></div></div>');
      container.appendChild(el);
      const views = U.q('.ios-tab-views', el), items = U.q('.tb-items', el);
      const made = {};
      let cur = null;
      items.innerHTML = tabs.map(t => '<button class="tb-item" data-tab="' + t.id + '"><span class="tb-ic"></span><span class="tb-t">' + U.esc(t.title) + '</span><span class="tb-badge"></span></button>').join('');
      function paintIcons() {
        tabs.forEach(t => {
          const b = U.q('[data-tab="' + t.id + '"] .tb-ic', items);
          b.innerHTML = NS.sf(cur === t.id ? (t.iconSel || t.icon) : t.icon, { size: t.iconSize || 27, weight: 1.7 });
        });
      }
      const ctl = {
        el,
        get selected() { return cur; },
        select(id) {
          const t = tabs.find(x => x.id === id); if (!t) return;
          if (cur === id) { o.onReselect && o.onReselect(id); const v = made[id]; if (v && v.nav && v.nav.stack.length > 1) v.nav.popToRoot(); return; }
          cur = id;
          if (!made[id]) {
            const v = U.h('<div class="ios-tab-view" data-tab="' + id + '"></div>');
            views.appendChild(v);
            made[id] = { el: v, nav: null };
            const r = t.render(v, ctl);
            if (r && r.push) made[id].nav = r;
          }
          Object.keys(made).forEach(k => made[k].el.classList.toggle('on', k === id));
          U.qa('.tb-item', items).forEach(b => b.classList.toggle('on', b.getAttribute('data-tab') === id));
          paintIcons();
          o.onChange && o.onChange(id);
          if (o.persist) api.store.set('tab', id);
        },
        badge(id, n) { const b = U.q('[data-tab="' + id + '"] .tb-badge', items); if (b) { b.textContent = n || ''; b.classList.toggle('on', !!n); } },
        view: id => made[id] && made[id].el,
        nav: id => made[id] && made[id].nav,
        setHidden(b) { el.classList.toggle('tb-hidden', !!b); }
      };
      U.on(items, 'click', '.tb-item', (e, b) => ctl.select(b.getAttribute('data-tab')));
      ctl.select((o.persist && api.store.get('tab', null)) || o.selected || tabs[0].id);
      return ctl;
    };
    return ui;
  };
})();
