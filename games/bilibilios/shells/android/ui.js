/* ===========================================================
   Android · ui.js —— Material 3 组件助手（无状态；状态都在调用方闭包里）
   ripple / switch / slider / dialog / menu / snackbar / sheet / page / stack / navbar
   =========================================================== */
(function () {
  'use strict';
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.android = OSSim.ns.android || {};
  const { h, q, qa, esc, clamp } = OSSim.u;
  const ic = (n, c) => NS.art.ic(n, c);

  function scaleOf(el) { const r = el.getBoundingClientRect(); return (r.width / (el.offsetWidth || 1)) || 1; }
  function relRect(el, host) {
    const s = scaleOf(host), a = el.getBoundingClientRect(), b = host.getBoundingClientRect();
    return { x: (a.left - b.left) / s, y: (a.top - b.top) / s, w: a.width / s, h: a.height / s };
  }

  /* ---------- 涟漪（事件委托） ---------- */
  function ripple(root, ctx) {
    ctx.listen(root, 'pointerdown', e => {
      const el = e.target.closest && e.target.closest('.rp');
      if (!el || !root.contains(el) || el.classList.contains('no-rp')) return;
      if (e.button != null && e.button > 0) return;
      const r = el.getBoundingClientRect(), sc = (r.width / (el.offsetWidth || 1)) || 1;
      const x = (e.clientX - r.left) / sc, y = (e.clientY - r.top) / sc, w = el.offsetWidth, hh = el.offsetHeight;
      const rad = Math.hypot(Math.max(x, w - x), Math.max(y, hh - y));
      const s = document.createElement('span');
      s.className = 'a-ripple';
      s.style.cssText = 'left:' + (x - rad) + 'px;top:' + (y - rad) + 'px;width:' + rad * 2 + 'px;height:' + rad * 2 + 'px';
      el.appendChild(s); el.classList.add('pressed');
      const t0 = performance.now();
      const up = () => {
        window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up);
        el.classList.remove('pressed');
        setTimeout(() => { s.classList.add('out'); setTimeout(() => s.remove(), 380); }, Math.max(0, 180 - (performance.now() - t0)));
      };
      window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
    });
  }

  /* ---------- 开关 ---------- */
  const CHECK = 'M382-354 721-693q12-12 28-12t28 12q12 12 12 28.5T777-636L410-268q-12 12-28 12t-28-12L182-440q-12-12-11.5-28.5T183-497q12-12 28.5-12t28.5 12l142 143Z';
  function sw(on, attrs) {
    return '<label class="m-switch" ' + (attrs || '') + '><input type="checkbox"' + (on ? ' checked' : '') + '><span class="tr"><span class="th"><svg viewBox="0 -960 960 960"><path d="' + CHECK + '"/></svg></span></span></label>';
  }
  function checkSvg() { return '<svg viewBox="0 -960 960 960"><path d="' + CHECK + '"/></svg>'; }

  /* ---------- 滑块 ---------- */
  function slider(el, o) {
    o = o || {};
    const min = o.min || 0, max = o.max == null ? 1 : o.max, step = o.step || 0;
    let v = o.value == null ? min : o.value;
    const thick = el.classList.contains('m-slider');
    function set(nv, fire) {
      nv = clamp(nv, min, max);
      if (step) nv = Math.round((nv - min) / step) * step + min;
      const ch = nv !== v; v = nv;
      const f = (v - min) / (max - min || 1);
      el.style.setProperty('--v', f);
      el.classList.toggle('low', f < .05);
      if (fire && ch && o.onInput) o.onInput(v);
    }
    set(v); v = clamp(v, min, max);
    // 按下时量一次滑块几何，拖动中只算数（不再读布局，避免每次 move 强制重排）
    let geo = null;
    const measure = () => { const r = el.getBoundingClientRect(), sc = (r.width / (el.offsetWidth || 1)) || 1; return { left: r.left, w: r.width, pad: thick ? 22 * sc : 0 }; };
    const pos = e => { const g = geo || measure(); return (e.clientX - g.left - g.pad) / Math.max(1, g.w - g.pad * 2); };
    el.addEventListener('pointerdown', e => {
      e.stopPropagation(); e.preventDefault();
      try { el.setPointerCapture(e.pointerId); } catch (er) {}
      geo = measure();
      set(min + pos(e) * (max - min), true);
      const mv = ev => set(min + pos(ev) * (max - min), true);
      const up = () => {
        geo = null;
        el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up);
        o.onChange && o.onChange(v);
      };
      el.addEventListener('pointermove', mv); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    });
    return { set: nv => set(nv, false), get: () => v };
  }
  function sliderHtml(icon, cls) {
    return '<div class="m-slider ' + (cls || '') + '"><div class="fill"></div>' + (icon ? ic(icon, 'ico') : '') + '</div>';
  }

  /* ---------- 对话框 ---------- */
  function dialog(host, o) {
    return new Promise(res => {
      const scrim = h('<div class="m-scrim"></div>');
      const d = h('<div class="m-dialog" role="dialog">' +
        (o.icon ? '<div class="d-ic">' + ic(o.icon) + '</div>' : '') +
        (o.title ? '<div class="d-hd">' + esc(o.title) + '</div>' : '') +
        '<div class="d-bd' + (o.options ? ' list' : '') + '"></div>' +
        ((o.actions && o.actions.length) ? '<div class="d-act"></div>' : '<div style="height:24px"></div>') + '</div>');
      const bd = q('.d-bd', d);
      if (o.options) {
        bd.innerHTML = o.options.map((op, i) => '<div class="d-opt rp" data-i="' + i + '"><span class="m-radio' + (op.value === o.selected ? ' on' : '') + '"></span><span>' + esc(op.label) + '</span></div>').join('');
      } else if (o.body instanceof Element) bd.appendChild(o.body);
      else if (o.html) bd.innerHTML = o.html;
      else bd.textContent = o.text || '';
      const act = q('.d-act', d);
      (o.actions || []).forEach(a => {
        const b = h('<button class="m-btn text rp">' + esc(a.label) + '</button>');
        if (a.danger) b.style.color = 'var(--android-error)';
        b.addEventListener('click', () => {
          if (a.onClick && a.onClick(d) === false) return;
          close(a.value !== undefined ? a.value : a.label);
        });
        act.appendChild(b);
      });
      let unreg = null, done = false;
      function close(val) {
        if (done) return; done = true;
        if (unreg) unreg();
        scrim.classList.add('out'); d.classList.add('out');
        setTimeout(() => { scrim.remove(); d.remove(); }, 180);
        o.onClose && o.onClose(val);
        res(val);
      }
      if (o.options) bd.addEventListener('click', e => {
        const it = e.target.closest('.d-opt'); if (!it) return;
        qa('.m-radio', bd).forEach(r => r.classList.remove('on')); q('.m-radio', it).classList.add('on');
        setTimeout(() => close(o.options[+it.dataset.i].value), 160);
      });
      scrim.addEventListener('click', () => { if (o.cancelable !== false) close(undefined); });
      host.appendChild(scrim); host.appendChild(d);
      if (o.reg) unreg = o.reg(() => close(undefined));
      o.onOpen && o.onOpen(d, close);
      const inp = q('input,textarea', d); if (inp && o.focus !== false) setTimeout(() => inp.focus(), 60);
    });
  }

  /* ---------- 菜单 ---------- */
  function menu(host, anchor, items, o) {
    o = o || {};
    return new Promise(res => {
      const catcher = h('<div style="position:absolute;inset:0;z-index:59"></div>');
      const m = h('<div class="m-menu">' + items.map((it, i) => it === '-' ? '<div class="sep"></div>' :
        '<div class="mi rp' + (it.icon ? '' : ' noic') + '" data-i="' + i + '">' + (it.icon ? ic(it.icon) : '') + '<span>' + esc(it.label) + '</span></div>').join('') + '</div>');
      host.appendChild(catcher); host.appendChild(m);
      const hw = host.offsetWidth, hh = host.offsetHeight, mw = m.offsetWidth, mh = m.offsetHeight;
      let x, y;
      if (anchor instanceof Element) {
        const r = relRect(anchor, host);
        x = o.align === 'left' ? r.x : r.x + r.w - mw; y = o.below ? r.y + r.h : r.y;
        if (o.align !== 'left') m.style.transformOrigin = 'top right'; else m.style.transformOrigin = 'top left';
      } else { x = anchor.x; y = anchor.y; m.style.transformOrigin = 'top left'; }
      x = clamp(x, 8, hw - mw - 8); y = clamp(y, 8, hh - mh - 8);
      m.style.left = x + 'px'; m.style.top = y + 'px';
      let unreg = null;
      const close = it => {
        if (unreg) unreg();
        catcher.remove(); m.classList.add('out'); setTimeout(() => m.remove(), 120); res(it || null);
      };
      catcher.addEventListener('pointerdown', e => { e.stopPropagation(); close(null); });
      m.addEventListener('click', e => {
        const el = e.target.closest('.mi'); if (!el) return;
        const it = items[+el.dataset.i];
        setTimeout(() => { close(it); it.onClick && it.onClick(); }, 90);
      });
      if (o.reg) unreg = o.reg(() => close(null));
    });
  }

  /* ---------- Snackbar ---------- */
  function snack(host, text, o) {
    o = o || {};
    qa(':scope > .m-snack', host).forEach(s => s.remove());
    const s = h('<div class="m-snack"><div class="tx">' + esc(text) + '</div>' + (o.action ? '<button class="m-btn text rp">' + esc(o.action) + '</button>' : '') + '</div>');
    host.appendChild(s);
    let t = setTimeout(close, o.duration || 4000);
    function close() { clearTimeout(t); s.classList.add('out'); setTimeout(() => s.remove(), 220); }
    if (o.action) q('button', s).addEventListener('click', () => { close(); o.onAction && o.onAction(); });
    return close;
  }

  /* ---------- 底部动作条 ---------- */
  function sheet(host, content, o) {
    o = o || {};
    const scrim = h('<div class="m-scrim"></div>');
    const sh = h('<div class="m-sheet"><div class="handle"></div><div class="sh-body"></div></div>');
    const body = q('.sh-body', sh);
    if (content instanceof Element) body.appendChild(content); else body.innerHTML = content;
    host.appendChild(scrim); host.appendChild(sh);
    sh.style.transform = 'translateY(100%)';
    requestAnimationFrame(() => requestAnimationFrame(() => { sh.style.transform = ''; }));
    let unreg = null, closed = false;
    function close() {
      if (closed) return; closed = true; if (unreg) unreg();
      sh.style.transform = 'translateY(105%)'; scrim.classList.add('out');
      setTimeout(() => { sh.remove(); scrim.remove(); }, 320);
      o.onClose && o.onClose();
    }
    scrim.addEventListener('click', close);
    OSSim.u.drag(q('.handle', sh), {
      threshold: 4,
      start() { sh.style.transition = 'none'; },
      move(e, p) { sh.style.transform = 'translateY(' + Math.max(0, p.dy) + 'px)'; },
      end(e, p) { sh.style.transition = ''; if (p.dy > sh.offsetHeight * .3) close(); else sh.style.transform = ''; }
    });
    if (o.reg) unreg = o.reg(close);
    return { el: sh, body, close };
  }

  /* ---------- 列表项 ---------- */
  function li(o) {
    let lead = '';
    if (o.color) lead = '<div class="lead"><div class="avatar" style="background:' + o.color + ';color:' + (o.fg || '#fff') + '">' + ic(o.icon) + '</div></div>';
    else if (o.avatar) lead = '<div class="lead">' + o.avatar + '</div>';
    else if (o.icon) lead = '<div class="lead ic">' + ic(o.icon) + '</div>';
    else if (o.indent) lead = '<div class="lead ic"></div>';
    let tr = o.trail || '';
    if (o.sw != null) tr = (o.sep ? '<span class="vsep"></span>' : '') + sw(o.sw);
    return '<div class="m-li rp' + (o.cls ? ' ' + o.cls : '') + '"' + (o.id ? ' data-id="' + esc(o.id) + '"' : '') + (o.attrs || '') + '>' + lead +
      '<div class="txt"><div class="hd">' + esc(o.title) + '</div>' + (o.sub ? '<div class="sp">' + esc(o.sub) + '</div>' : '') + '</div>' +
      (tr ? '<div class="tr">' + tr + '</div>' : '') + '</div>';
  }

  /* ---------- 页面 ---------- */
  function page(o) {
    o = o || {};
    const acts = (o.actions || []).map(a => '<button class="m-icbtn rp" data-act="' + esc(a.id) + '" title="' + esc(a.title || '') + '">' + ic(a.icon) + '</button>').join('');
    const p = h('<div class="m-page ' + (o.cls || '') + '">' +
      (o.bar === false ? '' : '<div class="m-topbar">' + (o.back !== false ? '<button class="m-icbtn rp" data-act="back" title="返回">' + ic('arrow_back') + '</button>' : '') +
      '<div class="m-title' + (o.large ? ' fade' : '') + '">' + esc(o.title || '') + '</div>' + acts + '</div>') +
      '<div class="m-body' + (o.scroll === false ? '' : ' scroll') + '">' + (o.large ? '<div class="m-large-title">' + esc(o.title || '') + '</div>' : '') + '<div class="m-content"></div></div></div>');
    p.body = q('.m-body', p); p.content = q('.m-content', p); p.bar = q('.m-topbar', p);
    if (o.html) p.content.innerHTML = o.html;
    if (p.bar && o.scroll !== false) {
      const lt = q('.m-large-title', p);
      p.body.addEventListener('scroll', () => {
        const st = p.body.scrollTop;
        p.bar.classList.toggle('scrolled', st > 2);
        if (lt) p.bar.classList.toggle('collapsed', st > lt.offsetHeight - 28);
      }, { passive: true });
    }
    if (o.onAction) p.addEventListener('click', e => {
      const b = e.target.closest('[data-act]'); if (!b || b.dataset.act === 'back' || !p.bar.contains(b)) return;
      o.onAction(b.dataset.act, b);
    });
    return p;
  }

  /* ---------- 页面栈（应用内导航 + 预测性返回） ---------- */
  function stack(host, api) {
    const pages = [];
    const top = () => pages[pages.length - 1];
    function push(p, opt) {
      opt = opt || {};
      const prev = top();
      host.appendChild(p); pages.push(p);
      const bb = q('.m-topbar [data-act="back"]', p);
      if (bb) bb.addEventListener('click', () => { if (pages.length > 1 && top() === p) pop(); else if (pages.length <= 1) api.back(); });
      if (prev) {
        if (opt.anim !== false) {
          p.classList.add('enter'); prev.classList.add('under-out');
          setTimeout(() => { p.classList.remove('enter'); prev.classList.remove('under-out'); if (top() !== prev) prev.style.display = 'none'; }, 460);
        } else prev.style.display = 'none';
        p._unback = api.onBack({
          preview(pr, edge) {
            prev.style.display = ''; prev.style.transition = p.style.transition = 'none';
            const k = 1 - pr * .1, dx = (edge === 'right' ? -1 : 1) * pr * 28;
            p.style.transform = 'translateX(' + dx + 'px) scale(' + k + ')'; p.style.borderRadius = (pr * 36) + 'px';
            prev.style.transform = 'scale(' + (.94 + pr * .04) + ')'; prev.style.opacity = .6 + pr * .4;
          },
          cancel() {
            p.style.transition = prev.style.transition = 'transform .3s var(--android-ease), border-radius .3s, opacity .3s';
            p.style.transform = ''; p.style.borderRadius = ''; prev.style.transform = ''; prev.style.opacity = '';
            setTimeout(() => { p.style.transition = prev.style.transition = ''; if (top() === p) prev.style.display = 'none'; }, 320);
          },
          commit(fromGesture) { pop(fromGesture ? 'gesture' : true); }
        });
      }
      opt.onShow && opt.onShow();
      return p;
    }
    function pop(anim) {
      if (pages.length < 2) return false;
      const p = pages.pop(), prev = top();
      if (p._unback) p._unback();
      prev.style.display = '';
      if (anim === 'gesture') {
        p.style.transition = 'transform .25s var(--android-ease), opacity .2s linear';
        p.style.transform += ' scale(.9)'; p.style.opacity = '0';
        prev.style.transition = 'transform .3s var(--android-ease), opacity .3s';
        prev.style.transform = ''; prev.style.opacity = '';
        setTimeout(() => { p.remove(); prev.style.transition = ''; }, 280);
      } else if (anim !== false) {
        p.classList.add('leave'); prev.classList.add('under-in');
        setTimeout(() => { p.remove(); prev.classList.remove('under-in'); }, 420);
      } else p.remove();
      p._onPop && p._onPop();
      prev._onResume && prev._onResume();
      return true;
    }
    function reset(p) { while (pages.length > 1) pop(false); }
    return { push, pop, top, reset, get depth() { return pages.length; }, pages };
  }

  /* ---------- 底部导航栏 ---------- */
  function navbar(items, active) {
    return '<div class="m-navbar">' + items.map(it => '<div class="m-nav-it' + (it.id === active ? ' on' : '') + '" data-nav="' + it.id + '"><div class="ind rp">' +
      ic(it.icon, 'o') + ic(it.iconF || it.icon, 'f') + '</div><div class="lb">' + esc(it.label) + '</div></div>').join('') + '</div>';
  }
  function bindNav(root, fn) {
    root.addEventListener('click', e => {
      const it = e.target.closest('.m-nav-it'); if (!it || !root.contains(it)) return;
      qa('.m-nav-it', it.parentNode).forEach(x => x.classList.toggle('on', x === it));
      fn(it.dataset.nav);
    });
  }

  /* ---------- 杂项 ---------- */
  const AV_COLORS = ['#e8a33d', '#4f8fe6', '#3fa776', '#d9608e', '#8e6fd8', '#e0703c', '#2fa0a8', '#7a8a3a', '#c75b5b', '#5a6fd6'];
  function avColor(name) { let s = 0; for (const ch of String(name)) s = (s * 31 + ch.charCodeAt(0)) >>> 0; return AV_COLORS[s % AV_COLORS.length]; }
  function avatar(name, size) {
    const n = String(name || '?');
    return '<div class="avatar" style="background:' + avColor(n) + (size ? ';width:' + size + 'px;height:' + size + 'px;font-size:' + Math.round(size * .45) + 'px' : '') + '">' + esc(n.replace(/^[^一-龥A-Za-z0-9]+/, '').slice(0, 1).toUpperCase()) + '</div>';
  }
  function ago(t) {
    const d = (Date.now() - t) / 1000;
    if (d < 60) return '刚刚';
    if (d < 3600) return Math.floor(d / 60) + '分钟前';
    const a = new Date(t), b = new Date();
    if (a.toDateString() === b.toDateString()) return OSSim.u.fmtDate(a, 'HH:mm');
    const y = new Date(Date.now() - 864e5);
    if (a.toDateString() === y.toDateString()) return '昨天';
    if (d < 6 * 864e5) return OSSim.u.WD_S[a.getDay()];
    return (a.getMonth() + 1) + '月' + a.getDate() + '日';
  }

  NS.ui = { ripple, sw, checkSvg, slider, sliderHtml, dialog, menu, snack, sheet, li, page, stack, navbar, bindNav, avatar, avColor, ago, relRect, scaleOf };
})();

/* ---------- 应用注册 ---------- */
(function () {
  'use strict';
  const NS = OSSim.ns.android;
  NS.APPS = NS.APPS || {};
  NS.defineApp = def => { NS.APPS[def.id] = def; return def; };
})();
