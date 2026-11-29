/* ===========================================================
   wm.js —— 窗口管理器（Windows 10 行为）
   拖动 / 八向缩放 / 最大化 / 最小化 / 关闭 / 贴边吸附 / 焦点
   =========================================================== */
const WM = (function () {
  let zTop = 100;
  const list = [];              // 所有窗口 { el, appId, title, icon, min, max, rect }
  const listeners = {};
  const layer = () => document.getElementById('windows');
  const preview = () => document.getElementById('snap-preview');
  const TB_H = 40;
  /* 窄屏 / 竖屏：窗口直接铺满工作区（触屏下自由窗口不可用），仍可从标题栏拖出还原 */
  function isCompact() { return window.innerWidth <= 720 || window.innerHeight <= 480; }

  /* 应用图标解析：APPICON 键名 → 矢量标记；否则回退 MDL2 字形 */
  function appIcon(key) {
    if (!key) return '';
    if (window.APPICON && APPICON[key]) return APPICON[key];
    return mdl2(key, 16);
  }

  function emit(evt, data) {
    (listeners[evt] || []).forEach(fn => { try { fn(data); } catch (e) { console.error(e); } });
  }
  function on(evt, fn) { (listeners[evt] = listeners[evt] || []).push(fn); }

  function icons() {
    return {
      min: mdl2('chrome-minimize', 10, 'currentColor', 'stroke:none'),
      max: uiIcon('maximize', 10, 'currentColor'),
      restore: mdl2('chrome-restore', 10, 'currentColor'),
      close: mdl2('chrome-close', 10, 'currentColor')
    };
  }

  /* ---------- 创建窗口 ---------- */
  function open(appId, opts) {
    opts = opts || {};
    const app = (window.APPS && APPS[appId]) || {};
    // 单实例：已存在则聚焦
    if (opts.single !== false && app.single !== false) {
      const ex = list.filter(w => w.appId === appId && !w.closing);
      if (ex.length && !opts.forceNew) { focus(ex[ex.length - 1].el); return ex[ex.length - 1].el; }
    }
    const vw = window.innerWidth, vh = window.innerHeight - TB_H;
    const compact = isCompact();
    // 窗口尺寸不超过工作区，避免窗口高于可视区导致底边被任务栏裁切
    const W = compact ? vw : Math.min(opts.w || app.w || 900, vw - 8);
    const H = compact ? vh : Math.min(opts.h || app.h || 600, vh - 8);
    let X = compact ? 0 : (opts.x != null ? opts.x : Math.max(0, Math.round((vw - W) / 2)) + (list.length % 5) * 26);
    let Y = compact ? 0 : (opts.y != null ? opts.y : Math.max(0, Math.round((vh - H) / 2)) + (list.length % 5) * 24);
    X = Math.max(-4, Math.min(X, Math.max(0, vw - W - 10)));
    Y = Math.max(-4, Math.min(Y, Math.max(0, vh - H - 10)));

    const el = document.createElement('div');
    el.className = 'window ' + (opts.cls || app.cls || '');
    el.dataset.app = appId;
    el.style.width = W + 'px';
    el.style.height = H + 'px';
    el.style.left = X + 'px';
    el.style.top = Y + 'px';
    el.style.zIndex = ++zTop;
    el.style.setProperty('--wbar-bg', opts.barBg || app.barBg || '#ffffff');
    el.style.setProperty('--wbar-fg', opts.barFg || app.barFg || '#1a1a1a');

    const ic = opts.icon || appIcon(app.ic || app.icon);
    el.innerHTML =
      '<div class="win-bar">' +
        '<div class="win-title"><span class="win-ico">' + ic + '</span>' +
        '<span class="win-name">' + (opts.title || app.title || '') + '</span></div>' +
        '<div class="win-caption">' +
          (opts.minimizable === false ? '' : '<button class="wc wc-min" title="最小化">' + icons().min + '</button>') +
          (opts.maximizable === false ? '' : '<button class="wc wc-max" title="最大化">' + icons().max + '</button>') +
          '<button class="wc wc-close" title="关闭">' + icons().close + '</button>' +
        '</div>' +
      '</div>' +
      '<div class="win-body"></div>' +
      '<i class="rz rz-n"></i><i class="rz rz-s"></i><i class="rz rz-w"></i><i class="rz rz-e"></i>' +
      '<i class="rz rz-nw"></i><i class="rz rz-ne"></i><i class="rz rz-sw"></i><i class="rz rz-se"></i>';

    layer().appendChild(el);
    const rec = { el, appId, title: opts.title || app.title || '', icon: ic, min: false, max: false,
                  rect: { x: X, y: Y, w: W, h: H }, closing: false, opts };
    list.push(rec);
    if (compact) {
      el.classList.add('maximized');
      rec.max = true;
      rec.rect = { x: 0, y: 0, w: Math.round(vw * .94), h: Math.round(vh * .8) };
      setMaxBtn(rec, true);
    }

    // 打开动画
    el.classList.add('opening');
    setTimeout(() => el.classList.remove('opening'), 190);

    bindEvents(rec);

    // 内容渲染
    const body = el.querySelector('.win-body');
    if (opts.content) {
      if (typeof opts.content === 'string') body.innerHTML = opts.content;
      else body.appendChild(opts.content);
    }
    const api = makeApi(rec, body);
    if (opts.onMount) opts.onMount(body, api);
    else if (app.render && !opts.content) app.render(body, api, opts.args);

    focus(el);
    emit('change', { type: 'open', win: rec });
    return el;
  }

  function makeApi(rec, body) {
    return {
      el: rec.el, body,
      setTitle(t) {
        rec.title = t;
        rec.el.querySelector('.win-name').textContent = t;
        emit('change', { type: 'title', win: rec });
      },
      close() { close(rec.el); },
      minimize() { minimize(rec.el); },
      maximize() { toggleMax(rec.el); },
      snap(s) { snap(rec.el, s); },
      focus() { focus(rec.el); }
    };
  }

  /* ---------- 事件绑定（鼠标 / 触摸统一走 Pointer Events） ---------- */
  function bindEvents(rec) {
    const el = rec.el;
    el.addEventListener('pointerdown', () => focus(el), true);

    const bar = el.querySelector('.win-bar');
    let lastTap = 0;
    bar.addEventListener('pointerdown', e => {
      if (e.target.closest('.wc')) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      focus(el);
      /* 触摸双击标题栏：260ms 内两次轻点 → 最大化 / 还原 */
      if (e.pointerType !== 'mouse') {
        const now = Date.now();
        if (now - lastTap < 260) { lastTap = 0; toggleMax(el); return; }
        lastTap = now;
      }
      startDrag(rec, e);
    });
    bar.addEventListener('dblclick', e => {
      if (e.target.closest('.wc')) return;
      toggleMax(el);
    });

    el.querySelector('.wc-min').addEventListener('click', e => { e.stopPropagation(); minimize(el); });
    el.querySelector('.wc-max').addEventListener('click', e => { e.stopPropagation(); toggleMax(el); });
    el.querySelector('.wc-close').addEventListener('click', e => { e.stopPropagation(); close(el); });

    el.querySelectorAll('.rz').forEach(h => {
      h.addEventListener('pointerdown', e => {
        e.stopPropagation();
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        startResize(rec, e, h.className.split('rz-')[1]);
      });
    });

    bar.addEventListener('contextmenu', e => {
      e.preventDefault();
      const rect = el.getBoundingClientRect();
      window.Shell && Shell.windowMenu(rec, e.clientX, e.clientY);
    });
  }

  /* ---------- 拖动 + 吸附（鼠标吸附，触摸不吸附以免误触） ---------- */
  function startDrag(rec, e) {
    const el = rec.el;
    const touch = e.pointerType !== 'mouse';
    if (e.cancelable) e.preventDefault();
    if (el.classList.contains('maximized')) {
      // 从最大化状态拖动：先还原并让指针停在标题栏的相对位置
      const bw = el.getBoundingClientRect();
      const ratio = bw.width ? Math.min(1, Math.max(0, (e.clientX - bw.left) / bw.width)) : .5;
      unmaximize(rec);
      if (isCompact()) {
        const w = Math.round(window.innerWidth * .94), h = Math.round((window.innerHeight - TB_H) * .8);
        rec.rect = { x: Math.round((window.innerWidth - w) / 2), y: 56, w, h };
        Object.assign(el.style, { width: w + 'px', height: h + 'px' });
      }
      el.style.left = Math.round(e.clientX - ratio * el.offsetWidth) + 'px';
      el.style.top = Math.max(0, Math.round(e.clientY - 18)) + 'px';
      rec.rect.x = parseFloat(el.style.left); rec.rect.y = parseFloat(el.style.top);
      rec.rect.w = el.offsetWidth; rec.rect.h = el.offsetHeight;
    }
    const sx = e.clientX, sy = e.clientY;
    const ox = parseFloat(el.style.left), oy = parseFloat(el.style.top);
    let side = null, moved = false;
    const pv = preview();
    const pid = e.pointerId;

    const move = ev => {
      if (ev.pointerId !== pid) return;
      const dx = ev.clientX - sx, dy = ev.clientY - sy;
      if (!moved && Math.abs(dx) + Math.abs(dy) < 4) return;   // 触摸点按抖动不触发拖动
      moved = true;
      if (ev.cancelable) ev.preventDefault();
      el.style.left = (ox + dx) + 'px';
      el.style.top = (oy + dy) + 'px';
      if (touch) return;
      // 吸附判定（鼠标）：屏幕边缘
      const M = 8;
      const vw = window.innerWidth, vh = window.innerHeight - TB_H;
      side = null;
      if (ev.clientY <= M) side = 'top';
      else if (ev.clientX <= M) side = 'left';
      else if (ev.clientX >= vw - M) side = 'right';
      else if (ev.clientY >= vh - M + TB_H - 4) side = 'bottom';
      if (side) {
        const r = snapRect(side);
        Object.assign(pv.style, { display: 'block', left: r.x + 'px', top: r.y + 'px', width: r.w + 'px', height: r.h + 'px' });
      } else pv.style.display = 'none';
    };
    const up = ev => {
      if (ev && ev.pointerId !== pid) return;
      document.removeEventListener('pointermove', move);
      document.removeEventListener('pointerup', up);
      document.removeEventListener('pointercancel', up);
      pv.style.display = 'none';
      if (!moved) return;
      rec.rect.x = parseFloat(el.style.left);
      rec.rect.y = parseFloat(el.style.top);
      if (side) snap(el, side);
    };
    document.addEventListener('pointermove', move, { passive: false });
    document.addEventListener('pointerup', up);
    document.addEventListener('pointercancel', up);
  }

  function snapRect(side) {
    const vw = window.innerWidth, vh = window.innerHeight - TB_H;
    if (side === 'left') return { x: 0, y: 0, w: Math.round(vw / 2), h: vh };
    if (side === 'right') return { x: Math.round(vw / 2), y: 0, w: Math.round(vw / 2), h: vh };
    if (side === 'top') return { x: 0, y: 0, w: vw, h: vh };
    if (side === 'bottom') return { x: 82, y: 188, w: vw - 164, h: vh - 300 };
    return { x: 0, y: 0, w: vw, h: vh };
  }

  function snap(el, side) {
    const rec = byEl(el); if (!rec) return;
    if (side === 'top') { maximize(el); return; }
    const r = snapRect(side);
    el.classList.remove('maximized');
    Object.assign(el.style, { left: r.x + 'px', top: r.y + 'px', width: r.w + 'px', height: r.h + 'px' });
    rec.snapped = side;
    emit('change', { type: 'snap', win: rec });
  }

  /* ---------- 八向缩放（Pointer Events，触摸同样可用） ---------- */
  function startResize(rec, e, dir) {
    const el = rec.el;
    if (e.cancelable) e.preventDefault();
    const sx = e.clientX, sy = e.clientY;
    const pid = e.pointerId;
    const r0 = { x: parseFloat(el.style.left), y: parseFloat(el.style.top), w: el.offsetWidth, h: el.offsetHeight };
    const move = ev => {
      if (ev.pointerId !== pid) return;
      const dx = ev.clientX - sx, dy = ev.clientY - sy;
      let { x, y, w, h } = r0;
      const minW = isCompact() ? 240 : 340, minH = 200;
      if (dir.indexOf('e') >= 0) w = Math.max(minW, r0.w + dx);
      if (dir.indexOf('s') >= 0) h = Math.max(minH, r0.h + dy);
      if (dir.indexOf('w') >= 0) { w = Math.max(minW, r0.w - dx); x = r0.x + (r0.w - w); }
      if (dir.indexOf('n') >= 0) { h = Math.max(minH, r0.h - dy); y = r0.y + (r0.h - h); }
      if (ev.cancelable) ev.preventDefault();
      Object.assign(el.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px' });
    };
    const up = ev => {
      if (ev && ev.pointerId !== pid) return;
      document.removeEventListener('pointermove', move);
      document.removeEventListener('pointerup', up);
      document.removeEventListener('pointercancel', up);
      rec.rect = { x: parseFloat(el.style.left), y: parseFloat(el.style.top), w: el.offsetWidth, h: el.offsetHeight };
    };
    document.addEventListener('pointermove', move, { passive: false });
    document.addEventListener('pointerup', up);
    document.addEventListener('pointercancel', up);
  }

  /* ---------- 状态切换 ---------- */
  function maximize(el) {
    const rec = byEl(el); if (!rec || rec.max) return;
    rec.rect = { x: parseFloat(el.style.left), y: parseFloat(el.style.top), w: el.offsetWidth, h: el.offsetHeight };
    el.style.transition = 'left .16s cubic-bezier(.2,.9,.3,1), top .16s cubic-bezier(.2,.9,.3,1), width .16s cubic-bezier(.2,.9,.3,1), height .16s cubic-bezier(.2,.9,.3,1)';
    el.classList.add('maximized');
    Object.assign(el.style, { left: '0px', top: '0px', width: '100%', height: (window.innerHeight - TB_H) + 'px' });
    setTimeout(() => el.style.transition = '', 180);
    rec.max = true; rec.snapped = null;
    setMaxBtn(rec, true);
    emit('change', { type: 'max', win: rec });
  }
  function unmaximize(rec) {
    const el = rec.el;
    el.classList.remove('maximized');
    el.style.transition = 'left .16s cubic-bezier(.2,.9,.3,1), top .16s cubic-bezier(.2,.9,.3,1), width .16s cubic-bezier(.2,.9,.3,1), height .16s cubic-bezier(.2,.9,.3,1)';
    Object.assign(el.style, { left: rec.rect.x + 'px', top: rec.rect.y + 'px', width: rec.rect.w + 'px', height: rec.rect.h + 'px' });
    setTimeout(() => el.style.transition = '', 180);
    rec.max = false;
    setMaxBtn(rec, false);
    emit('change', { type: 'max', win: rec });
  }
  function toggleMax(el) { const rec = byEl(el); if (!rec) return; rec.max ? unmaximize(rec) : maximize(el); }
  function setMaxBtn(rec, isMax) {
    const b = rec.el.querySelector('.wc-max');
    if (!b) return;
    b.innerHTML = isMax ? icons().restore : icons().max;
    b.title = isMax ? '向下还原' : '最大化';
  }

  function minimize(el) {
    const rec = byEl(el); if (!rec || rec.min) return;
    rec.min = true;
    const r = el.getBoundingClientRect();
    const tbx = window.Shell && Shell.taskbarButtonCenter ? Shell.taskbarButtonCenter(rec.appId) : { x: r.left + 40, y: window.innerHeight - 20 };
    el.style.transformOrigin = (tbx.x - r.left) + 'px ' + (r.top + r.height - r.top) + 'px';
    el.classList.add('minimizing');
    setTimeout(() => { el.style.display = 'none'; el.classList.remove('minimizing'); if (focusedEl === el) { focusedEl = null; focusNext(); } }, 200);
    emit('change', { type: 'min', win: rec });
  }
  function restore(el) {
    const rec = byEl(el); if (!rec) return;
    rec.min = false;
    el.style.display = '';
    el.classList.add('restoring');
    setTimeout(() => el.classList.remove('restoring'), 200);
    focus(el);
    emit('change', { type: 'restore', win: rec });
  }
  function close(el) {
    const rec = byEl(el); if (!rec) return;
    rec.closing = true;
    el.classList.add('closing');
    setTimeout(() => {
      el.remove();
      const i = list.indexOf(rec); if (i >= 0) list.splice(i, 1);
      if (focusedEl === el) { focusedEl = null; focusNext(); }
      emit('change', { type: 'close', win: rec });
    }, 140);
  }

  /* ---------- 焦点 ---------- */
  let focusedEl = null;
  function focus(el) {
    const rec = byEl(el); if (!rec || rec.min) { if (rec) restore(el); }
    list.forEach(w => w.el.classList.remove('active'));
    el.classList.add('active');
    el.style.zIndex = ++zTop;
    focusedEl = el;
    emit('change', { type: 'focus', win: rec });
  }
  function focusNext() {
    const vis = list.filter(w => !w.min && !w.closing);
    if (!vis.length) return;
    // 聚焦剩余可见窗口中 z 序最高的一个
    vis.sort((a, b) => (+b.el.style.zIndex) - (+a.el.style.zIndex));
    focus(vis[0].el);
  }

  function byEl(el) { return list.find(w => w.el === el); }
  function byId(appId) { return list.filter(w => w.appId === appId && !w.closing); }

  /* 当前是否有窗口处于最大化 */
  function anyMaximized() { return list.some(w => w.max && !w.min); }

  /* 最小化 / 恢复 / 切换某应用的所有窗口 */
  function toggleApp(appId) {
    const ws = byId(appId); if (!ws.length) return;
    const anyVisible = ws.some(w => !w.min);
    if (anyVisible) {
      const top = ws.filter(w => !w.min).sort((a, b) => (+b.el.style.zIndex) - (+a.el.style.zIndex))[0];
      if (focusedEl === top.el) { ws.forEach(w => { if (!w.min) minimize(w.el); }); }
      else focus(top.el);
    } else ws.forEach(w => restore(w.el));
  }

  /* ---------- 视口变化：进入窄屏时窗口全部铺满工作区 ---------- */
  window.addEventListener('resize', () => {
    if (!isCompact()) return;
    list.forEach(w => {
      if (w.min || w.closing) return;
      if (!w.max) maximize(w.el);
      else { w.el.style.width = '100%'; w.el.style.height = (window.innerHeight - TB_H) + 'px'; }
    });
  });
  window.addEventListener('orientationchange', () => setTimeout(() => window.dispatchEvent(new Event('resize')), 260));

  return { open, close, minimize, restore, focus, snap, maximize, unmaximize, toggleMax,
           toggleApp, byId, byEl, all: () => list, on, emit, anyMaximized,
           isOpen: appId => byId(appId).length > 0, focused: () => focusedEl };
})();
window.WM = WM;
