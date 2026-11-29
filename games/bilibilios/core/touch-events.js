/* ===========================================================
   OSSim 内核 · touch-events.js —— 触屏模式：把手势合成为"鼠标"事件
   只在触屏模式启用时由 touch.js 调用 OSSim.touch.ev.install(根元素)；电脑上什么都不做。
   · 在 window 捕获阶段拦掉根元素里 pointerType==='touch' 的原生 pointer 事件、以及触摸引起的兼容鼠标事件
   · 合成 pointer 系列 / mouse 系列 / click/dblclick/contextmenu/wheel（pointerType 'mouse'，pointerId 1）
   · 补上合成事件没有的默认行为：焦点、光标位置、滑块、下拉框、滚动、HTML5 拖放
   · setPointerCapture/releasePointerCapture/hasPointerCapture 对合成指针做记录（不抛异常）
   坐标一律是真实视口坐标（clientX/clientY），应用自己用 getBoundingClientRect + OSSim.screen.scale 换算
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  const T = OSSim.touch = OSSim.touch || {};
  const E = T.ev = {};
  const PID = 1;
  const NOBUBBLE = { pointerenter: 1, pointerleave: 1, mouseenter: 1, mouseleave: 1 };
  const NOCANCEL = { pointercancel: 1, gotpointercapture: 1, lostpointercapture: 1, dragleave: 1, dragend: 1 };
  const TEXT_TYPES = { text: 1, search: 1, url: 1, tel: 1, email: 1, password: 1, number: 1 };
  const PICKER_TYPES = { date: 1, time: 1, 'datetime-local': 1, month: 1, week: 1, color: 1 };
  const FOCUSABLE = 'input:not([type=hidden]),textarea,select,button,a[href],area[href],iframe,summary,[tabindex],audio[controls],video[controls]';

  let root = null, installed = false;
  let hoverEl = null, downEl = null, capEl = null;
  let pressed = 0, pressBtn = 0, pressDetail = 1, pdPrevented = false, defOk = false;
  let lastX = 0, lastY = 0, downX = 0, downY = 0;
  let range = null, pickEl = null, dnd = null, wheelLatch = null, sb = null;

  const winOf = el => (el && el.ownerDocument && el.ownerDocument.defaultView) || window;
  /* 键盘模块（粘滞修饰键、悬浮球键盘）以最外层触屏控制器为准：虚拟机里的点击也要用外层悬浮球的状态 */
  const KK = () => { const t = T.top && T.top(); return (t && t.keys) || T.keys || null; };
  const mods = () => { const k = KK(); return (k && k.mods && k.mods()) || {}; };
  E.isEditable = function (el) {
    if (!el || el.nodeType !== 1) return false;
    if (el.isContentEditable) return true;
    if (el.tagName === 'TEXTAREA') return !el.readOnly && !el.disabled;
    if (el.tagName === 'INPUT') return !!TEXT_TYPES[(el.type || 'text').toLowerCase()] && !el.readOnly && !el.disabled;
    return false;
  };

  /* ---------- 派发 ---------- */
  function fire(el, type, x, y, o) {
    if (!el || !el.dispatchEvent) return true;
    o = o || {};
    const W = winOf(el), m = mods(), nb = !!NOBUBBLE[type];
    const init = {
      bubbles: !nb, cancelable: !nb && !NOCANCEL[type], composed: true, view: W,
      clientX: x, clientY: y, screenX: x, screenY: y,
      button: o.button == null ? 0 : o.button, buttons: o.buttons || 0, detail: o.detail || 0,
      relatedTarget: o.related || null, movementX: o.mx || 0, movementY: o.my || 0,
      ctrlKey: !!m.ctrlKey, altKey: !!m.altKey, shiftKey: !!m.shiftKey, metaKey: !!m.metaKey
    };
    let ev;
    if (type.indexOf('pointer') === 0 || /pointercapture$/.test(type)) {
      Object.assign(init, { pointerId: PID, pointerType: 'mouse', isPrimary: true, width: 1, height: 1, pressure: init.buttons ? 0.5 : 0 });
      ev = new W.PointerEvent(type, init);
    } else if (type === 'wheel') {
      Object.assign(init, { deltaX: o.dx || 0, deltaY: o.dy || 0, deltaZ: 0, deltaMode: 0 });
      ev = new W.WheelEvent(type, init);
    } else if (type.indexOf('drag') === 0 || type === 'drop') {
      init.dataTransfer = o.dt || null;
      ev = new W.DragEvent(type, init);
    } else ev = new W.MouseEvent(type, init);
    return el.dispatchEvent(ev);
  }
  E.fire = fire;

  function targetAt(x, y) {
    const el = document.elementFromPoint(x, y);
    return el && root && root.contains(el) ? el : null;
  }
  E.targetAt = targetAt;

  /* ---------- 悬停（over/out/enter/leave） ---------- */
  function chain(el) { const a = []; for (let n = el; n && n.nodeType === 1; n = n.parentElement) a.push(n); return a; }
  function setHover(t, x, y) {
    if (t === hoverEl) return;
    const old = hoverEl && hoverEl.isConnected ? hoverEl : null;
    hoverEl = t;
    const oc = chain(old), tc = chain(t);
    if (old) {
      fire(old, 'pointerout', x, y, { related: t, button: -1, buttons: pressed });
      oc.filter(n => tc.indexOf(n) < 0).forEach(n => fire(n, 'pointerleave', x, y, { related: t, button: -1, buttons: pressed }));
      fire(old, 'mouseout', x, y, { related: t, buttons: pressed });
      oc.filter(n => tc.indexOf(n) < 0).forEach(n => fire(n, 'mouseleave', x, y, { related: t, buttons: pressed }));
    }
    if (t) {
      const enter = tc.filter(n => oc.indexOf(n) < 0).reverse();
      fire(t, 'pointerover', x, y, { related: old, button: -1, buttons: pressed });
      enter.forEach(n => fire(n, 'pointerenter', x, y, { related: old, button: -1, buttons: pressed }));
      fire(t, 'mouseover', x, y, { related: old, buttons: pressed });
      enter.forEach(n => fire(n, 'mouseenter', x, y, { related: old, buttons: pressed }));
    }
  }

  /* ---------- 按下 / 移动 / 抬起 ---------- */
  E.hover = function (x, y) {
    const t = targetAt(x, y), mx = x - lastX, my = y - lastY;
    lastX = x; lastY = y;
    setHover(t, x, y);
    if (t) { fire(t, 'pointermove', x, y, { button: -1, mx, my }); fire(t, 'mousemove', x, y, { mx, my }); }
  };
  E.down = function (x, y, btn, detail) {
    if (pressed) E.up(x, y);
    // 悬浮球键盘已被系统收起：这次点按先结束键盘模式（不再把键盘弹回来），要用得从悬浮球重新打开
    const K0 = KK();
    if (K0 && K0.proxyOn && K0.proxyOn() && K0.keyboardHidden && K0.keyboardHidden()) K0.close();
    const t = targetAt(x, y);
    if (!t) return false;
    if (btn === 0 && (sb = sbHit(t, x, y))) { pressed = 1; pressBtn = 0; downX = x; downY = y; lastX = x; lastY = y; return true; }   // 按在原生滚动条上
    const bits = btn === 2 ? 2 : btn === 1 ? 4 : 1;
    pressed = bits; pressBtn = btn; pressDetail = detail || 1; downEl = t; capEl = null;
    downX = x; downY = y; lastX = x; lastY = y;
    range = null; pickEl = null; dnd = null;
    T.syn = true;
    const pOk = fire(t, 'pointerdown', x, y, { button: btn, buttons: bits });
    pdPrevented = !pOk;
    // pointerdown 被取消：不发兼容的 mousedown，也没有焦点等默认行为（与 Chrome 一致）
    const mOk = pOk ? fire(t, 'mousedown', x, y, { button: btn, buttons: bits, detail: pressDetail }) : false;
    defOk = pOk && mOk;
    if (defOk) defaultDown(t, x, y, btn, pressDetail);
    return true;
  };
  E.move = function (x, y) {
    if (!pressed) return E.hover(x, y);
    const mx = x - lastX, my = y - lastY;
    lastX = x; lastY = y;
    if (sb) return sbMove(x, y);
    if (dnd) return dndMove(x, y);
    if (pressBtn === 0 && !capEl && maybeDnd(x, y)) return;
    const under = targetAt(x, y);
    const t = capEl || under || document.documentElement;
    if (!capEl) setHover(under, x, y);
    fire(t, 'pointermove', x, y, { button: -1, buttons: pressed, mx, my });
    if (!pdPrevented) fire(t, 'mousemove', x, y, { buttons: pressed, mx, my });
    if (range) setRange(range, x, y, true);
  };
  E.up = function (x, y) {
    if (!pressed) return;
    if (sb) { const s = sb; sb = null; pressed = 0; if (!s.thumb && !s.moved) sbPage(s); return; }
    if (dnd) return dndEnd(x, y);
    const btn = pressBtn, detail = pressDetail;
    const under = targetAt(x, y);
    const cap = capEl, t = cap || under || document.documentElement;
    fire(t, 'pointerup', x, y, { button: btn, buttons: 0 });
    if (!pdPrevented) fire(t, 'mouseup', x, y, { button: btn, buttons: 0, detail });
    pressed = 0; T.syn = false;
    if (cap) { capEl = null; fire(cap, 'lostpointercapture', x, y, { button: -1 }); }
    if (!cap) setHover(under, x, y);
    const ct = cap && cap.isConnected ? cap : common(downEl, under);
    let clickOk = false;
    if (btn === 0 && ct) {
      clickOk = fire(ct, 'click', x, y, { button: 0, detail });
      if (detail === 2) fire(ct, 'dblclick', x, y, { button: 0, detail: 2 });
    }
    if (btn === 2) fire(under || downEl, 'contextmenu', x, y, { button: 2, buttons: 0 });
    if (btn !== 0 && ct) fire(ct, 'auxclick', x, y, { button: btn, detail });
    if (range) { const r = range; range = null; if (r.__ossimMoved) { r.__ossimMoved = false; r.dispatchEvent(new (winOf(r).Event)('change', { bubbles: true })); } }
    if (pickEl && clickOk && defOk) openPicker(pickEl);
    pickEl = null; downEl = null;
  };
  /* 一次完整的点击；count = 连击数（2 = 双击：第二次 detail=2 后再补 dblclick） */
  E.click = function (x, y, count) {
    E.hover(x, y);
    if (E.down(x, y, 0, count || 1)) E.up(x, y);
    const k = KK(); k && k.clearSticky && k.clearSticky();
  };
  E.rightClick = function (x, y) {
    E.hover(x, y);
    if (E.down(x, y, 2, 1)) E.up(x, y);
    const k = KK(); k && k.clearSticky && k.clearSticky();
  };
  E.pressed = () => !!pressed;
  E.cancel = function () { if (pressed) E.up(lastX, lastY); };

  function common(a, b) {
    if (!a || !b || !a.isConnected) return b || null;
    for (let n = a; n; n = n.parentElement) if (n.contains(b)) return n;
    return null;
  }

  /* ---------- 原生滚动条：合成事件拖不动它，这里自己做——按住滑块拖动 = 滚动；点轨道 = 翻一页 ---------- */
  function sbHit(t, x, y) {
    for (let n = t; n && n.nodeType === 1 && n !== document.documentElement; n = n.parentElement) {
      const cs = getComputedStyle(n), r = n.getBoundingClientRect();
      if (!n.offsetWidth || !n.offsetHeight) continue;
      const s = r.width / n.offsetWidth;   // 屏幕缩放（触屏模式下画面被 scale）
      const bR = parseFloat(cs.borderRightWidth) || 0, bB = parseFloat(cs.borderBottomWidth) || 0;
      const vx = r.left + (n.clientLeft + n.clientWidth) * s, hy = r.top + (n.clientTop + n.clientHeight) * s;
      const gw = n.offsetWidth - n.clientLeft - n.clientWidth - bR, gh = n.offsetHeight - n.clientTop - n.clientHeight - bB;   // 滚动条粗细
      if (gw > 0 && n.scrollHeight > n.clientHeight + 1 && /auto|scroll/.test(cs.overflowY) && x >= vx && x <= r.right - bR * s && y >= r.top && y <= hy)
        return sbInit(n, 'y', r.top + n.clientTop * s, n.clientHeight * s, y, gw >= 14 ? gw * s : 0);
      if (gh > 0 && n.scrollWidth > n.clientWidth + 1 && /auto|scroll/.test(cs.overflowX) && y >= hy && y <= r.bottom - bB * s && x >= r.left && x <= vx)
        return sbInit(n, 'x', r.left + n.clientLeft * s, n.clientWidth * s, x, gh >= 14 ? gh * s : 0);
    }
    return null;
  }
  /* 经典粗滚动条（XP/Win7 等，≥14px）两端有方形箭头按钮：点按钮滚三行 */
  function sbInit(el, ax, a0, len, p, btn) {
    const Y = ax === 'y', vis = Y ? el.clientHeight : el.clientWidth, full = Y ? el.scrollHeight : el.scrollWidth, cur = Y ? el.scrollTop : el.scrollLeft;
    if (btn && len > btn * 3) { if (p < a0 + btn) return { el, ax, dir: -1, vis: 56, thumb: false, moved: false }; if (p > a0 + len - btn) return { el, ax, dir: 1, vis: 56, thumb: false, moved: false }; a0 += btn; len -= btn * 2; }
    const tl = Math.max(16, len * vis / full), t0 = a0 + (len - tl) * cur / Math.max(1, full - vis);
    return { el, ax, p0: p, s0: cur, k: (full - vis) / Math.max(1, len - tl), thumb: p >= t0 && p <= t0 + tl, dir: p < t0 ? -1 : 1, vis, moved: false };
  }
  function sbMove(x, y) {
    if (!sb.thumb) return;
    const d = (sb.ax === 'y' ? y : x) - sb.p0;
    if (Math.abs(d) > 2) sb.moved = true;
    const v = sb.s0 + d * sb.k;
    if (sb.ax === 'y') sb.el.scrollTop = v; else sb.el.scrollLeft = v;
  }
  function sbPage(s) { const d = s.dir * Math.max(20, s.vis * 0.875); if (s.ax === 'y') s.el.scrollTop += d; else s.el.scrollLeft += d; }

  /* ---------- 默认行为：焦点 / 光标 / 滑块 / 下拉框 ---------- */
  function defaultDown(t, x, y, btn, detail) {
    const doc = t.ownerDocument;
    // 与 Chrome 相同：从命中元素往上找；祖先已是焦点则保持；找到可聚焦元素就聚焦；都没有就把焦点还给 body
    let f = null, keep = false;
    for (let n = t; n && n.nodeType === 1; n = n.parentElement) {
      if (n === doc.activeElement && n !== doc.body) { keep = true; f = n; break; }
      if (n.isContentEditable) { let hst = n; while (hst.parentElement && hst.parentElement.isContentEditable) hst = hst.parentElement; f = hst; break; }
      if (n.matches(FOCUSABLE) && !n.disabled) { f = n; break; }
    }
    const K = KK();
    if (K && K.proxyOn && K.proxyOn() && !(f && E.isEditable(f))) {
      K.setTarget(f);          // 悬浮球键盘开着：点到非输入框只换按键目标，不抢焦点（键盘不收起）
    } else if (f) {
      if (!keep) { try { f.focus({ preventScroll: true }); } catch (e) {} }
      if (btn === 0 && E.isEditable(f)) placeCaret(f, x, y, detail);
    } else {
      const a = doc.activeElement;
      if (a && a !== doc.body && a !== doc.documentElement && a.blur) a.blur();
    }
    if (btn !== 0 || !f) return;
    if (f.tagName === 'INPUT' && f.type === 'range' && !f.disabled) { range = f; setRange(f, x, y, false); }
    else if (!f.disabled && (f.tagName === 'SELECT' || (f.tagName === 'INPUT' && PICKER_TYPES[f.type]))) pickEl = f;
  }
  function placeCaret(f, x, y, detail) {
    const doc = f.ownerDocument;
    try {
      if (f.isContentEditable) {
        let r = null;
        if (doc.caretPositionFromPoint) { const p = doc.caretPositionFromPoint(x, y); if (p && p.offsetNode) { r = doc.createRange(); r.setStart(p.offsetNode, p.offset); } }
        else if (doc.caretRangeFromPoint) r = doc.caretRangeFromPoint(x, y);
        if (!r || !f.contains(r.startContainer)) return;
        r.collapse(true);
        const sel = doc.getSelection(); sel.removeAllRanges(); sel.addRange(r);
        if (detail === 2 && sel.modify) { sel.modify('move', 'backward', 'word'); sel.modify('extend', 'forward', 'word'); }
        else if (detail >= 3 && sel.modify) { sel.modify('move', 'backward', 'paragraphboundary'); sel.modify('extend', 'forward', 'paragraphboundary'); }
        return;
      }
      if (!doc.caretPositionFromPoint) return;
      const p = doc.caretPositionFromPoint(x, y);
      if (!p || p.offsetNode !== f) return;
      const v = f.value, pos = p.offset;
      if (detail === 2) {
        const w = /[0-9A-Za-z_À-ɏ㐀-鿿]/;
        let a = pos, b = pos;
        while (a > 0 && w.test(v[a - 1])) a--;
        while (b < v.length && w.test(v[b])) b++;
        f.setSelectionRange(a, b);
      } else if (detail >= 3) f.select();
      else f.setSelectionRange(pos, pos);
    } catch (e) {}
  }
  function setRange(inp, x, y, moved) {
    const r = inp.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const vert = r.height > r.width * 1.5;
    let k = vert ? (r.bottom - y) / r.height : (x - r.left) / r.width;
    if (!vert && getComputedStyle(inp).direction === 'rtl') k = 1 - k;
    k = Math.max(0, Math.min(1, k));
    const min = inp.min === '' ? 0 : parseFloat(inp.min) || 0;
    const max = inp.max === '' ? 100 : (isNaN(parseFloat(inp.max)) ? 100 : parseFloat(inp.max));
    const step = inp.step === 'any' ? 0 : (parseFloat(inp.step) || 1);
    let v = min + k * (max - min);
    if (step) v = min + Math.round((v - min) / step) * step;
    v = Math.max(min, Math.min(max, v));
    const s = String(+v.toFixed(6));
    if (s === inp.value) return;
    inp.value = s;
    inp.__ossimMoved = true;
    inp.dispatchEvent(new (winOf(inp).Event)('input', { bubbles: true }));
    // change 同原生：松手（E.up）时才发；按下就发会让"change 时重绘"的面板在拖动开始时把滑块换掉，手指之后拖不动
  }
  function openPicker(el) {
    if (el.tagName === 'SELECT') {
      if (el.showPicker) { try { el.showPicker(); return; } catch (e) {} }
      if (T.ui && T.ui.selectPicker) T.ui.selectPicker(el);
    } else if (el.showPicker) { try { el.showPicker(); } catch (e) {} }
  }

  /* ---------- 滚轮 ---------- */
  function canScroll(n, dx, dy) {
    const cs = getComputedStyle(n);
    const oy = /auto|scroll|overlay/.test(cs.overflowY) && n.scrollHeight > n.clientHeight + 1;
    const ox = /auto|scroll|overlay/.test(cs.overflowX) && n.scrollWidth > n.clientWidth + 1;
    const y = oy && ((dy > 0 && n.scrollTop < n.scrollHeight - n.clientHeight - 1) || (dy < 0 && n.scrollTop > 0));
    const x = ox && ((dx > 0 && n.scrollLeft < n.scrollWidth - n.clientWidth - 1) || (dx < 0 && n.scrollLeft > 0));
    return y || x;
  }
  /* 返回 'app'（应用自己处理了）/ 'scrolled'（滚动了某个容器）/ false（没有可滚动的东西） */
  E.wheel = function (x, y, dx, dy) {
    const t = targetAt(x, y);
    if (!t) return false;
    if (!fire(t, 'wheel', x, y, { dx, dy })) return 'app';
    let s = wheelLatch && wheelLatch.isConnected && root.contains(wheelLatch) ? wheelLatch : null;
    if (!s) for (let n = t; n && n !== root; n = n.parentElement) { if (canScroll(n, dx, dy)) { s = wheelLatch = n; break; } }
    if (!s) return false;
    try { s.scrollBy({ left: dx, top: dy, behavior: 'instant' }); } catch (e) { s.scrollLeft += dx; s.scrollTop += dy; }
    return 'scrolled';
  };
  E.wheelEnd = () => { wheelLatch = null; };

  /* ---------- HTML5 拖放（draggable="true" 的元素） ---------- */
  function maybeDnd(x, y) {
    if (!defOk || !downEl || !downEl.closest) return false;
    const src = downEl.closest('[draggable="true"]');
    if (!src || !root.contains(src)) return false;
    let dt;
    try { dt = new (winOf(src).DataTransfer)(); } catch (e) { return false; }
    if (!fire(src, 'dragstart', downX, downY, { dt, buttons: 1 })) return false;
    fire(downEl, 'pointercancel', x, y, { button: -1 });
    dnd = { src, dt, over: null, ok: false, ghost: ghost(src) };
    dndMove(x, y);
    return true;
  }
  function dndMove(x, y) {
    const t = targetAt(x, y), d = dnd;
    fire(d.src, 'drag', x, y, { dt: d.dt, buttons: 1 });
    if (t !== d.over) {
      if (t) fire(t, 'dragenter', x, y, { dt: d.dt, buttons: 1, related: d.over });
      if (d.over) fire(d.over, 'dragleave', x, y, { dt: d.dt, buttons: 1, related: t });
      d.over = t;
    }
    try { const ea = d.dt.effectAllowed; d.dt.dropEffect = mods().ctrlKey && /copy|all|uninit/i.test(ea) ? 'copy' : /move|all|uninit/i.test(ea) ? 'move' : /copy/i.test(ea) ? 'copy' : 'link'; } catch (e) {}
    d.ok = t ? !fire(t, 'dragover', x, y, { dt: d.dt, buttons: 1 }) : false;
    if (d.ghost) d.ghost.move(x, y);
  }
  function dndEnd(x, y) {
    const d = dnd;
    dnd = null; pressed = 0; T.syn = false; downEl = null;
    if (d.ghost) d.ghost.remove();
    if (d.over && d.ok) fire(d.over, 'drop', x, y, { dt: d.dt });
    else if (d.over) fire(d.over, 'dragleave', x, y, { dt: d.dt });
    if (!d.ok) { try { d.dt.dropEffect = 'none'; } catch (e) {} }
    fire(d.src, 'dragend', x, y, { dt: d.dt });
    hoverEl = null; setHover(targetAt(x, y), x, y);
  }
  function ghost(src) {
    const r = src.getBoundingClientRect(), s = (OSSim.screen && OSSim.screen.scale) || 1;
    const sr = src.closest('.ossim-shell-root');
    const g = document.createElement('div');
    g.className = (sr ? sr.className + ' ' : '') + 'ossim-touch-ghost';
    g.style.cssText = 'position:fixed;left:0;top:0;right:auto;bottom:auto;inset:auto;margin:0;width:' + (r.width / s) + 'px;height:' + (r.height / s) +
      'px;transform-origin:0 0;pointer-events:none;opacity:.7;z-index:2147483000;overflow:visible;background:none;';
    const c = src.cloneNode(true);
    c.style.margin = '0'; c.style.position = 'relative'; c.style.left = '0'; c.style.top = '0';
    g.appendChild(c);
    document.body.appendChild(g);
    const dx = r.left - downX, dy = r.top - downY;
    return {
      move(x, y) { g.style.transform = 'translate(' + (x + dx) + 'px,' + (y + dy) + 'px) scale(' + s + ')'; },
      remove() { g.remove(); }
    };
  }

  /* ---------- 拦截原生触摸指针事件 + setPointerCapture 包装 ---------- */
  const PTYPES = ['pointerover', 'pointerenter', 'pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'pointerout', 'pointerleave', 'gotpointercapture', 'lostpointercapture'];
  const MTYPES = ['mouseover', 'mouseenter', 'mousedown', 'mousemove', 'mouseup', 'mouseout', 'mouseleave', 'click', 'dblclick', 'contextmenu', 'auxclick'];
  const inRoot = t => !!(root && t && t.nodeType && root.contains(t));
  function blockP(e) { if (e.isTrusted && e.pointerType === 'touch' && inRoot(e.target)) { e.stopImmediatePropagation(); if (e.cancelable) e.preventDefault(); } }
  function fromTouch(e) {
    if (e.sourceCapabilities) return !!e.sourceCapabilities.firesTouchEvents;
    return performance.now() - (T.lastTouch || -1e9) < 800;
  }
  function blockM(e) { if (e.isTrusted && inRoot(e.target) && fromTouch(e)) { e.stopImmediatePropagation(); if (e.cancelable) e.preventDefault(); } }
  let orig = null;
  function wrapCapture() {
    const EP = Element.prototype;
    orig = { set: EP.setPointerCapture, rel: EP.releasePointerCapture, has: EP.hasPointerCapture };
    EP.setPointerCapture = function (id) {
      if (id === PID && pressed) {
        if (capEl !== this) { const old = capEl; capEl = this; if (old) fire(old, 'lostpointercapture', lastX, lastY, { button: -1 }); fire(this, 'gotpointercapture', lastX, lastY, { button: -1, buttons: pressed }); }
        return;
      }
      return orig.set.call(this, id);
    };
    EP.releasePointerCapture = function (id) {
      if (id === PID && (pressed || capEl === this)) { if (capEl === this) { capEl = null; fire(this, 'lostpointercapture', lastX, lastY, { button: -1 }); } return; }
      return orig.rel.call(this, id);
    };
    EP.hasPointerCapture = function (id) {
      if (id === PID && pressed) return capEl === this;
      return orig.has.call(this, id);
    };
  }
  E.install = function (rootEl) {
    root = rootEl;
    if (installed) return;
    installed = true;
    PTYPES.forEach(t => window.addEventListener(t, blockP, true));
    MTYPES.forEach(t => window.addEventListener(t, blockM, true));
    wrapCapture();
  };
  E.uninstall = function () {
    if (!installed) return;
    E.cancel();
    installed = false;
    PTYPES.forEach(t => window.removeEventListener(t, blockP, true));
    MTYPES.forEach(t => window.removeEventListener(t, blockM, true));
    if (orig) { const EP = Element.prototype; EP.setPointerCapture = orig.set; EP.releasePointerCapture = orig.rel; EP.hasPointerCapture = orig.has; orig = null; }
    root = null; hoverEl = null; downEl = null; capEl = null; dnd = null; range = null; pickEl = null; sb = null;
  };
})();
