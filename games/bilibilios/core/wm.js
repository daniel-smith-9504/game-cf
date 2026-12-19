/* ===========================================================
   OSSim 内核 · wm.js —— 桌面窗口管理器（与外观无关）
   外观（标题栏/边框/按钮）由各系统 shell 通过 frame(win) 提供，WM 只管行为：
   拖动 / 八向缩放 / 最大化 / 最小化 / 关闭 / 焦点 / 层级 / 贴边吸附 / 动画钩子

   const wm = OSSim.WM.create({
     layer,                        // 窗口容器元素（position:absolute 铺满桌面）
     bounds: () => ({x,y,w,h}),    // 工作区（layer 坐标；去掉任务栏/菜单栏/Dock）
     frame: win => html,           // 窗口外框 HTML，必须含 [data-wm-body]
                                   // 可选钩子：[data-wm-drag] [data-wm-title] [data-wm-icon]
                                   //          [data-wm-min] [data-wm-max] [data-wm-close]
     snap: false,                  // Win7 式贴边（顶部最大化 / 左右半屏）
     dblclick: 'max',              // 双击标题栏：'max' | 'min' | 'none'
     minimizeTarget: win => DOMRect|null,   // 最小化动画终点（任务栏按钮/Dock 图标，client 坐标）
     anim: { open:true, close:true, min:true },
     zBase: 100, cascade: 26
   });
   const win = wm.open({ app, title, icon, w, h, x?, y?, minW, minH, resizable, maximizable, minimizable,
                         cls, single, owner, state:'max', data, render(body, win), onClose(win) → false 取消 });
   事件：wm.on('open'|'close'|'focus'|'state'|'title'|'icon'|'move'|'resize', fn(win))
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  const { h, clamp } = OSSim.u;
  const DIRS = ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'];

  function create(cfg) {
    const em = new OSSim.Emitter();
    const layer = cfg.layer;
    const list = [];
    let zTop = cfg.zBase || 100;
    let active = null;
    let seq = 0;
    const anim = Object.assign({ open: true, close: true, min: true }, cfg.anim || {});
    const cascadeStep = cfg.cascade == null ? 26 : cfg.cascade;
    let cascadeN = 0;
    layer.classList.add('wm-layer');

    const scale = () => (cfg.scale ? cfg.scale() : (OSSim.screen && OSSim.screen.scale) || 1);
    const bounds = () => {
      if (cfg.bounds) return cfg.bounds();
      return { x: 0, y: 0, w: layer.clientWidth, h: layer.clientHeight };
    };
    function toLayer(clientX, clientY) {
      const r = layer.getBoundingClientRect(), s = scale();
      return { x: (clientX - r.left) / s, y: (clientY - r.top) / s };
    }

    let snapEl = null;
    function snapPreview(rect) {
      if (!rect) { if (snapEl) { snapEl.classList.remove('show'); } return; }
      if (!snapEl) { snapEl = h('<div class="wm-snap-preview"></div>'); layer.appendChild(snapEl); }
      Object.assign(snapEl.style, { left: rect.x + 'px', top: rect.y + 'px', width: rect.w + 'px', height: rect.h + 'px' });
      snapEl.style.zIndex = zTop + 5;
      requestAnimationFrame(() => snapEl.classList.add('show'));
    }

    /* ---------------- 窗口对象 ---------------- */
    function open(o) {
      o = Object.assign({ w: 640, h: 440, minW: 160, minH: 90, resizable: true, maximizable: true, minimizable: true, closable: true }, o);
      if (o.single && o.app) {
        const ex = list.find(w => w.app === o.app);
        if (ex) { if (ex.state === 'min') ex.restore(); ex.focus(); if (o.onReuse) o.onReuse(ex); return ex; }
      }
      const wem = new OSSim.Emitter();
      const win = {
        id: 'w' + (++seq), app: o.app || '', title: o.title || '', icon: o.icon || '', opts: o,
        data: o.data || {}, state: 'normal', rect: null, prev: null, snapped: null, owner: o.owner || null, children: [],
        el: null, body: null,
        on: (t, f) => wem.on(t, f), emit: (t, ...a) => wem.emit(t, ...a),
        setTitle(t) { win.title = t; const el = win.el.querySelector('[data-wm-title]'); if (el) el.textContent = t; em.emit('title', win); },
        setIcon(ic) { win.icon = ic; const el = win.el.querySelector('[data-wm-icon]'); if (el) el.innerHTML = ic; em.emit('icon', win); },
        focus: () => focus(win),
        minimize: () => minimize(win),
        restore: () => restore(win),
        maximize: () => maximize(win),
        unmaximize: () => unmaximize(win),
        toggleMax: () => (win.state === 'max' ? unmaximize(win) : maximize(win)),
        close: (force) => close(win, force),
        center: () => { const b = bounds(); setRect(win, { x: b.x + (b.w - win.rect.w) / 2, y: b.y + Math.max(0, (b.h - win.rect.h) / 2.4) }); },
        setRect: r => setRect(win, r),
        getRect: () => Object.assign({}, win.rect),
        get isActive() { return active === win; }
      };
      const frameFn = o.frame || cfg.frame;
      const el = win.el = h('<div class="wm-win' + (o.cls ? ' ' + o.cls : '') + '" data-app="' + (o.app || '') + '" data-wid="' + win.id + '">' + frameFn(win) + '</div>');
      win.body = el.querySelector('[data-wm-body]') || el;
      if (!o.resizable) el.classList.add('wm-noresize');
      if (o.resizable) DIRS.forEach(d => el.appendChild(h('<div class="wm-rs wm-rs-' + d + '" data-rs="' + d + '"></div>')));

      /* 初始位置：给定 / 居中于 owner / 层叠 */
      const b = bounds();
      const w = Math.min(o.w, b.w), hh = Math.min(o.h, b.h);
      let x = o.x, y = o.y;
      if (x == null || y == null) {
        if (o.owner && o.owner.rect) {
          x = o.owner.rect.x + (o.owner.rect.w - w) / 2; y = o.owner.rect.y + (o.owner.rect.h - hh) / 3;
        } else if (o.center) {
          x = b.x + (b.w - w) / 2; y = b.y + (b.h - hh) / 2.6;
        } else {
          const step = cascadeStep * (cascadeN++ % 8);
          x = b.x + Math.max(8, Math.min((b.w - w) / 2 - 90, 120)) + step;
          y = b.y + Math.max(8, Math.min((b.h - hh) / 2 - 70, 70)) + step;
        }
      }
      win.rect = { x, y, w, h: hh };
      applyRect(win);
      layer.appendChild(el);
      list.push(win);
      if (o.owner) o.owner.children.push(win);

      bindChrome(win);
      if (o.render) {
        try { o.render(win.body, win); } catch (e) { console.error('[WM render ' + win.app + ']', e); win.body.textContent = '应用出错：' + e.message; }
      }
      if (o.state === 'max' && o.maximizable) maximize(win, true);
      focus(win);
      if (anim.open) {
        el.classList.add('wm-opening');
        requestAnimationFrame(() => requestAnimationFrame(() => el.classList.remove('wm-opening')));
      }
      em.emit('open', win);
      return win;
    }

    function applyRect(win) {
      const r = win.rect, s = win.el.style;
      s.left = Math.round(r.x) + 'px'; s.top = Math.round(r.y) + 'px';
      s.width = Math.round(r.w) + 'px'; s.height = Math.round(r.h) + 'px';
    }
    function setRect(win, r) {
      Object.assign(win.rect, r);
      win.rect.w = Math.max(win.opts.minW, win.rect.w); win.rect.h = Math.max(win.opts.minH, win.rect.h);
      applyRect(win);
      em.emit('move', win); win.emit('resize', win.rect);
    }

    function focus(win) {
      if (!win || win.state === 'min') return;
      // 有模态子窗口时把焦点交给子窗口
      const modal = win.children.find(c => c.opts.modal && list.includes(c));
      if (modal && modal !== win) { win.el.style.zIndex = ++zTop; focus(modal); flash(modal); return; }
      if (active === win && +win.el.style.zIndex === zTop && win.el.classList.contains('wm-active')) return;
      win.el.style.zIndex = ++zTop;
      win.children.forEach(c => { if (list.includes(c)) c.el.style.zIndex = ++zTop; });
      if (active && active !== win) { active.el.classList.remove('wm-active'); active.emit('blur'); }
      active = win;
      win.el.classList.add('wm-active');
      win.emit('focus');
      em.emit('focus', win);
    }
    function flash(win) {
      win.el.classList.remove('wm-flash'); void win.el.offsetWidth; win.el.classList.add('wm-flash');
      setTimeout(() => win.el.classList.remove('wm-flash'), 600);
    }
    function focusNext(except) {
      const vis = list.filter(w => w !== except && w.state !== 'min').sort((a, b) => (+b.el.style.zIndex) - (+a.el.style.zIndex));
      if (vis[0]) focus(vis[0]);
      else { if (active) { active.el.classList.remove('wm-active'); active.emit('blur'); } active = null; em.emit('focus', null); }
    }

    function animateTo(win, target, cb) {
      const el = win.el;
      if (!anim.min || !target) { cb(); return; }
      const lr = layer.getBoundingClientRect(), s = scale();
      const tx = (target.left - lr.left) / s + target.width / s / 2;
      const ty = (target.top - lr.top) / s + target.height / s / 2;
      const r = win.rect;
      const sx = Math.max(0.05, (target.width / s) / r.w), sy = Math.max(0.05, (target.height / s) / r.h);
      el.classList.add('wm-anim');
      el.style.transformOrigin = '0 0';
      el.style.transform = 'translate(' + (tx - r.x - r.w * sx / 2) + 'px,' + (ty - r.y - r.h * sy / 2) + 'px) scale(' + sx + ',' + sy + ')';
      el.style.opacity = '0';
      let done = false;
      const fin = () => { if (done) return; done = true; el.removeEventListener('transitionend', fin); cb(); };
      el.addEventListener('transitionend', fin);
      setTimeout(fin, 420);
    }
    function minimize(win) {
      if (!win.opts.minimizable || win.state === 'min') return;
      win.prevState = win.state;
      const target = cfg.minimizeTarget ? cfg.minimizeTarget(win) : null;
      win.state = 'min';
      win.el.classList.add('wm-minimizing');
      animateTo(win, target, () => {
        win.el.classList.remove('wm-minimizing', 'wm-anim');
        win.el.classList.add('wm-min');
        win.el.style.transform = ''; win.el.style.opacity = '';
      });
      win.children.forEach(c => { if (list.includes(c)) c.el.classList.add('wm-min'); });
      if (active === win) { win.el.classList.remove('wm-active'); win.emit('blur'); active = null; focusNext(win); }
      em.emit('state', win); win.emit('state', 'min');
    }
    function restore(win) {
      if (win.state !== 'min') { focus(win); return; }
      win.state = win.prevState || 'normal';
      win.el.classList.remove('wm-min');
      win.children.forEach(c => c.el.classList.remove('wm-min'));
      const target = cfg.minimizeTarget ? cfg.minimizeTarget(win) : null;
      if (anim.min && target) {
        const el = win.el;
        const lr = layer.getBoundingClientRect(), s = scale();
        const r = win.rect;
        const sx = Math.max(0.05, (target.width / s) / r.w), sy = Math.max(0.05, (target.height / s) / r.h);
        const tx = (target.left - lr.left) / s + target.width / s / 2, ty = (target.top - lr.top) / s + target.height / s / 2;
        el.style.transformOrigin = '0 0';
        el.style.transform = 'translate(' + (tx - r.x - r.w * sx / 2) + 'px,' + (ty - r.y - r.h * sy / 2) + 'px) scale(' + sx + ',' + sy + ')';
        el.style.opacity = '0';
        void el.offsetWidth;
        el.classList.add('wm-anim');
        el.style.transform = ''; el.style.opacity = '';
        setTimeout(() => el.classList.remove('wm-anim'), 420);
      }
      focus(win);
      em.emit('state', win); win.emit('state', win.state);
    }
    function maximize(win, instant) {
      if (!win.opts.maximizable || win.state === 'max') return;
      if (win.state !== 'min') win.prev = Object.assign({}, win.snapped ? win.snapped : win.rect);
      win.snapped = null;
      win.state = 'max';
      const b = bounds();
      if (!instant) win.el.classList.add('wm-anim-rect');
      win.rect = { x: b.x, y: b.y, w: b.w, h: b.h };
      applyRect(win);
      win.el.classList.add('wm-max');
      if (!instant) setTimeout(() => win.el.classList.remove('wm-anim-rect'), 260);
      em.emit('state', win); win.emit('state', 'max'); win.emit('resize', win.rect);
    }
    function unmaximize(win) {
      if (win.state !== 'max') return;
      win.state = 'normal';
      win.el.classList.remove('wm-max');
      win.el.classList.add('wm-anim-rect');
      win.rect = Object.assign({}, win.prev || win.rect);
      applyRect(win);
      setTimeout(() => win.el.classList.remove('wm-anim-rect'), 260);
      em.emit('state', win); win.emit('state', 'normal'); win.emit('resize', win.rect);
    }
    function close(win, force) {
      if (!list.includes(win)) return;
      if (!force && win.opts.onClose && win.opts.onClose(win) === false) return;
      win.children.slice().forEach(c => close(c, true));
      const i = list.indexOf(win); if (i >= 0) list.splice(i, 1);
      if (win.owner) { const j = win.owner.children.indexOf(win); if (j >= 0) win.owner.children.splice(j, 1); }
      win.emit('close');
      const rm = () => win.el.remove();
      if (anim.close && win.state !== 'min') { win.el.classList.add('wm-closing'); setTimeout(rm, 200); } else rm();
      if (active === win) { active = null; focusNext(win); }
      em.emit('close', win);
      if (!list.length) cascadeN = 0;
    }

    /* ---------------- 交互绑定 ---------------- */
    function bindChrome(win) {
      const el = win.el;
      el.addEventListener('pointerdown', () => focus(win), true);
      el.addEventListener('click', e => {
        const b = e.target.closest('[data-wm-min],[data-wm-max],[data-wm-close]');
        if (!b || !el.contains(b) || b.closest('.wm-win') !== el) return;
        e.stopPropagation();
        if (b.hasAttribute('data-wm-min')) minimize(win);
        else if (b.hasAttribute('data-wm-max')) win.toggleMax();
        else if (b.hasAttribute('data-wm-close')) close(win);
      });
      /* 拖拽区用事件委托：应用渲染后自己加的 [data-wm-drag]（如统一工具栏）同样生效 */
      const NODRAG = '[data-wm-min],[data-wm-max],[data-wm-close],[data-wm-nodrag],button,input,select,textarea,a,[contenteditable="true"]';
      const inDrag = target => {
        const d = target && target.closest ? target.closest('[data-wm-drag]') : null;
        return d && d.closest('.wm-win') === el && !target.closest(NODRAG) ? d : null;
      };
      {
        el.addEventListener('dblclick', e => {
          if (!inDrag(e.target)) return;
          const mode = win.opts.dblclick || cfg.dblclick || 'max';
          if (mode === 'max' && win.opts.maximizable) win.toggleMax();
          else if (mode === 'min') minimize(win);
        });
        let start = null, moved = false, snapTo = null;
        OSSim.u.drag(el, {
          threshold: 3,
          prevent: false,
          filter: e => !!inDrag(e.target),
          start: (e) => {
            const p = toLayer(e.clientX, e.clientY);
            if (win.state === 'max' || win.snapped) {
              // 从最大化/吸附状态拖出：恢复原尺寸，鼠标保持在标题栏同比例位置
              const prev = win.state === 'max' ? (win.prev || win.rect) : win.snapped;
              const ratio = (p.x - win.rect.x) / win.rect.w;
              if (win.state === 'max') { win.state = 'normal'; win.el.classList.remove('wm-max'); em.emit('state', win); win.emit('state', 'normal'); }
              win.snapped = null;
              win.rect = { x: p.x - prev.w * ratio, y: win.rect.y, w: prev.w, h: prev.h };
              applyRect(win);
            }
            start = { px: p.x, py: p.y, x: win.rect.x, y: win.rect.y };
            moved = false;
            layer.classList.add('wm-dragging');
            el.classList.add('wm-moving');
          },
          move: (e) => {
            if (!start) return;
            const p = toLayer(e.clientX, e.clientY);
            const b = bounds();
            let nx = start.x + (p.x - start.px), ny = start.y + (p.y - start.py);
            ny = clamp(ny, b.y - (cfg.allowAbove ? 9999 : 0), b.y + b.h - 24);
            nx = clamp(nx, b.x - win.rect.w + 60, b.x + b.w - 60);
            win.rect.x = nx; win.rect.y = ny;
            applyRect(win);
            moved = true;
            if (cfg.snap && win.opts.resizable) {
              let s = null;
              // 贴边判定：鼠标 2px；触屏模式手指到不了最边上那 1 像素，放宽到约 12 个真实像素
              const tm = OSSim.touch && OSSim.touch.mode && OSSim.touch.mode !== 'off', ep = tm ? Math.max(2, 12 / ((OSSim.screen && OSSim.screen.scale) || 1)) : 2;
              if (p.y <= b.y + ep && win.opts.maximizable) s = { kind: 'max', x: b.x, y: b.y, w: b.w, h: b.h };
              else if (p.x <= b.x + ep) s = { kind: 'left', x: b.x, y: b.y, w: Math.round(b.w / 2), h: b.h };
              else if (p.x >= b.x + b.w - ep - 1) s = { kind: 'right', x: b.x + Math.round(b.w / 2), y: b.y, w: b.w - Math.round(b.w / 2), h: b.h };
              if ((s && s.kind) !== (snapTo && snapTo.kind)) { snapTo = s; snapPreview(s); }
            }
          },
          end: () => {
            layer.classList.remove('wm-dragging');
            el.classList.remove('wm-moving');
            if (snapTo) {
              const s = snapTo; snapTo = null; snapPreview(null);
              if (s.kind === 'max') { win.prev = { x: start.x, y: start.y, w: win.rect.w, h: win.rect.h }; maximize(win); }
              else {
                win.snapped = { x: start.x, y: start.y, w: win.rect.w, h: win.rect.h };
                win.el.classList.add('wm-anim-rect');
                win.rect = { x: s.x, y: s.y, w: s.w, h: s.h }; applyRect(win);
                setTimeout(() => win.el.classList.remove('wm-anim-rect'), 260);
                win.emit('resize', win.rect);
              }
            }
            start = null;
            if (moved) em.emit('move', win);
          }
        });
      }
      el.querySelectorAll('.wm-rs').forEach(hd => {
        const d = hd.getAttribute('data-rs');
        let st = null;
        OSSim.u.drag(hd, {
          start: (e) => {
            if (win.state === 'max') return false;
            const p = toLayer(e.clientX, e.clientY);
            st = { px: p.x, py: p.y, r: Object.assign({}, win.rect) };
            win.snapped = null;
            layer.classList.add('wm-dragging');
            el.classList.add('wm-resizing');
          },
          move: (e) => {
            if (!st) return;
            const p = toLayer(e.clientX, e.clientY);
            const dx = p.x - st.px, dy = p.y - st.py, r = st.r, o = win.opts;
            const maxW = o.maxW || 99999, maxH = o.maxH || 99999;
            let { x, y, w, h: hh } = r;
            if (d.indexOf('e') >= 0) w = clamp(r.w + dx, o.minW, maxW);
            if (d.indexOf('s') >= 0) hh = clamp(r.h + dy, o.minH, maxH);
            if (d.indexOf('w') >= 0) { w = clamp(r.w - dx, o.minW, maxW); x = r.x + r.w - w; }
            if (d.indexOf('n') >= 0) { hh = clamp(r.h - dy, o.minH, maxH); y = r.y + r.h - hh; }
            const b = bounds();
            if (y < b.y) { hh -= b.y - y; y = b.y; }
            win.rect = { x, y, w, h: hh };
            applyRect(win);
            win.emit('resize', win.rect);
          },
          end: () => { st = null; layer.classList.remove('wm-dragging'); el.classList.remove('wm-resizing'); em.emit('resize', win); }
        });
      });
    }

    /* 屏幕尺寸变化：最大化窗口贴合新工作区，普通窗口保证标题栏可见 */
    function relayout() {
      const b = bounds();
      list.forEach(win => {
        if (win.state === 'max') { win.rect = { x: b.x, y: b.y, w: b.w, h: b.h }; applyRect(win); win.emit('resize', win.rect); return; }
        const r = win.rect;
        r.w = Math.min(r.w, b.w); r.h = Math.min(r.h, b.h);
        r.x = clamp(r.x, b.x - r.w + 60, b.x + b.w - 60);
        r.y = clamp(r.y, b.y, b.y + b.h - 30);
        applyRect(win);
      });
    }

    /* 点桌面时：没有任何活动窗口 */
    function blurAll() {
      if (active) { active.el.classList.remove('wm-active'); active.emit('blur'); }
      active = null;
      em.emit('focus', null);
    }

    const wm = {
      layer,
      open, relayout, blurAll,
      bounds: () => bounds(),
      on: (t, f) => em.on(t, f),
      list: () => list.slice(),
      active: () => active,
      find: app => list.find(w => w.app === app) || null,
      findAll: app => list.filter(w => w.app === app),
      byId: id => list.find(w => w.id === id) || null,
      focus, minimize, restore, close,
      minimizeAll() { list.forEach(w => w.state !== 'min' && w.opts.minimizable && minimize(w)); },
      closeAll(force) { list.slice().forEach(w => close(w, force)); },
      /* Win 的"显示桌面"：再次调用恢复 */
      toggleDesktop() {
        if (wm._shown) { const ws = wm._shown; wm._shown = null; ws.forEach(w => list.includes(w) && restore(w)); return false; }
        const vis = list.filter(w => w.state !== 'min');
        vis.forEach(w => minimize(w)); wm._shown = vis; return true;
      },
      top() { return list.filter(w => w.state !== 'min').sort((a, b) => (+b.el.style.zIndex) - (+a.el.style.zIndex))[0] || null; }
    };
    return wm;
  }

  OSSim.WM = { create };
})();
