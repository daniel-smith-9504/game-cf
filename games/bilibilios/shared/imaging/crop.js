/* ===========================================================
   OSSim 图片编辑引擎 · crop.js —— 裁剪与旋转
   裁剪模式下预览显示整幅画框，覆盖层画裁剪框（8 个手柄 + 整框拖动 + 三分线）。
   拖动中只改内存里的 st.crop 和覆盖层位置，松手才提交历史。
   =========================================================== */
(function () {
  'use strict';
  const I = window.OSSim.imaging._;
  const RATIOS = [['free', '自由', 0], ['orig', '原始', -1], ['1:1', '1:1', 1], ['4:3', '4:3', 4 / 3], ['3:2', '3:2', 3 / 2], ['16:9', '16:9', 16 / 9]];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const HANDLES = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'];

  function ratioVal(st, f) {
    const R = RATIOS.find(r => r[0] === st.ratio) || RATIOS[0];
    if (!R[2]) return 0;
    let r = R[2] < 0 ? f.w / f.h : R[2];
    if (st.rport && R[2] !== 1) r = 1 / r;
    return r;
  }

  /* 按手柄方向计算新裁剪框（画框像素） */
  function resize(h, r0, dx, dy, f, ratio, min) {
    if (h === 'move') return { x: clamp(r0.x + dx, 0, f.w - r0.w), y: clamp(r0.y + dy, 0, f.h - r0.h), w: r0.w, h: r0.h };
    let x1 = r0.x, y1 = r0.y, x2 = r0.x + r0.w, y2 = r0.y + r0.h;
    const L = h.indexOf('w') >= 0, R = h.indexOf('e') >= 0, T = h.indexOf('n') >= 0, B = h.indexOf('s') >= 0;
    if (L) x1 = clamp(x1 + dx, 0, x2 - min);
    if (R) x2 = clamp(x2 + dx, x1 + min, f.w);
    if (T) y1 = clamp(y1 + dy, 0, y2 - min);
    if (B) y2 = clamp(y2 + dy, y1 + min, f.h);
    if (!ratio) return { x: x1, y: y1, w: x2 - x1, h: y2 - y1 };
    let w = x2 - x1, hh = y2 - y1, maxW, maxH, ax, ay;
    if ((L || R) && (T || B)) {
      if (w / hh > ratio) hh = w / ratio; else w = hh * ratio;
      ax = L ? r0.x + r0.w : r0.x; ay = T ? r0.y + r0.h : r0.y;
      maxW = L ? ax : f.w - ax; maxH = T ? ay : f.h - ay;
    } else if (L || R) {
      hh = w / ratio; ax = L ? r0.x + r0.w : r0.x; ay = r0.y + r0.h / 2;
      maxW = L ? ax : f.w - ax; maxH = 2 * Math.min(ay, f.h - ay);
    } else {
      w = hh * ratio; ay = T ? r0.y + r0.h : r0.y; ax = r0.x + r0.w / 2;
      maxH = T ? ay : f.h - ay; maxW = 2 * Math.min(ax, f.w - ax);
    }
    if (w < min) { w = min; hh = w / ratio; }
    if (hh < min) { hh = min; w = hh * ratio; }
    if (w > maxW) { w = maxW; hh = w / ratio; }
    if (hh > maxH) { hh = maxH; w = hh * ratio; }
    if ((L || R) && (T || B)) { x1 = L ? ax - w : ax; y1 = T ? ay - hh : ay; }
    else if (L || R) { x1 = L ? ax - w : ax; y1 = ay - hh / 2; }
    else { y1 = T ? ay - hh : ay; x1 = ax - w / 2; }
    return { x: x1, y: y1, w, h: hh };
  }

  I.tools.crop = function (E) {
    const el = I.h('<div class="oi-crop">' +
      '<div class="oi-sec">纵横比</div>' +
      '<div class="oi-chips oi-ratios">' + RATIOS.map(r => '<button class="oi-chip" data-r="' + r[0] + '">' + r[1] + '</button>').join('') +
      '<button class="oi-chip oi-orient" data-c="orient" title="横向/纵向">' + I.icon('landscape', 16) + '<span>横向</span></button></div>' +
      '<div class="oi-sec">旋转与翻转</div>' +
      '<div class="oi-acts4">' +
        '<button class="oi-tb" data-c="ccw" title="向左旋转 90°">' + I.icon('rotl') + '<span>向左旋转</span></button>' +
        '<button class="oi-tb" data-c="cw" title="向右旋转 90°">' + I.icon('rotr') + '<span>向右旋转</span></button>' +
        '<button class="oi-tb" data-c="h" title="水平翻转">' + I.icon('fliph') + '<span>水平翻转</span></button>' +
        '<button class="oi-tb" data-c="v" title="垂直翻转">' + I.icon('flipv') + '<span>垂直翻转</span></button></div>' +
      '<div class="oi-straight"></div>' +
      '<div class="oi-foot"><span class="oi-size"></span><button class="oi-btn oi-sm" data-c="reset">' + I.icon('reset', 14) + '<span>重置</span></button></div></div>');
    const ov = E.overlay('oi-crop-ov');
    ov.innerHTML = '<div class="oi-cropbox"><i class="oi-g oi-g1"></i><i class="oi-g oi-g2"></i><i class="oi-g oi-g3"></i><i class="oi-g oi-g4"></i>' +
      HANDLES.map(h => '<b class="oi-h oi-h-' + h + '" data-h="' + h + '"></b>').join('') + '<span class="oi-cropsz"></span></div>';
    const cbox = ov.querySelector('.oi-cropbox'), szTip = ov.querySelector('.oi-cropsz'), sizeEl = el.querySelector('.oi-size');

    const straight = I.slider({
      label: '拉直', icon: 'straight', min: -45, max: 45, step: 0.5, def: 0, fmt: v => (v > 0 ? '+' : '') + v + '°',
      onInput(v) { E.st.ang = v; ov.classList.add('oi-fine'); E.render(E.R.ALL); },
      onChange(v) { E.st.ang = v; ov.classList.remove('oi-fine'); E.commit(); }
    });
    el.querySelector('.oi-straight').appendChild(straight.el);

    function outSize() {
      const f = E.frame(), c = E.st.crop;
      return Math.max(1, Math.round(c.w * f.w)) + ' × ' + Math.max(1, Math.round(c.h * f.h));
    }
    function place() {
      const c = E.st.crop;
      cbox.style.left = c.x * 100 + '%'; cbox.style.top = c.y * 100 + '%';
      cbox.style.width = c.w * 100 + '%'; cbox.style.height = c.h * 100 + '%';
      sizeEl.textContent = '输出 ' + outSize() + ' 像素';
    }
    function sync() {
      el.querySelectorAll('[data-r]').forEach(b => b.classList.toggle('oi-on', b.dataset.r === E.st.ratio));
      const ob = el.querySelector('.oi-orient');
      ob.disabled = E.st.ratio === 'free' || E.st.ratio === '1:1';
      ob.innerHTML = I.icon(E.st.rport ? 'portrait' : 'landscape', 16) + '<span>' + (E.st.rport ? '纵向' : '横向') + '</span>';
      straight.set(E.st.ang);
      place();
    }

    /* 按比例把裁剪框调成该比例下尽量大的框，中心尽量不动 */
    function applyRatio() {
      const f = E.frame(), r = ratioVal(E.st, f);
      if (!r) return;
      const c = E.st.crop, cx = (c.x + c.w / 2) * f.w, cy = (c.y + c.h / 2) * f.h;
      let w = f.w, h = w / r;
      if (h > f.h) { h = f.h; w = h * r; }
      const x = clamp(cx - w / 2, 0, f.w - w), y = clamp(cy - h / 2, 0, f.h - h);
      E.st.crop = { x: x / f.w, y: y / f.h, w: w / f.w, h: h / f.h };
    }
    function geo(op) {
      const st = E.st, f = E.frame();
      if (op === 'cw' || op === 'ccw') {
        I.render.transformState(st, op, f.w, f.h);
        st.rot = (st.rot + (op === 'cw' ? 1 : 3)) % 4;
        if (st.ratio !== 'free' && st.ratio !== '1:1') st.rport = !st.rport;
      } else {
        /* 视觉上的水平/垂直翻转：转了奇数个 90° 时对应原图的另一轴 */
        const horiz = op === 'h';
        if ((st.rot % 2 === 1) === horiz) st.fv = !st.fv; else st.fh = !st.fh;
        I.render.transformState(st, op, f.w, f.h);
      }
    }
    function resetGeo() {
      const st = E.st;
      while (st.rot) { const f = E.frame(); I.render.transformState(st, 'ccw', f.w, f.h); st.rot--; }
      if (st.fh) { const f = E.frame(); I.render.transformState(st, 'h', f.w, f.h); st.fh = false; }
      if (st.fv) { const f = E.frame(); I.render.transformState(st, 'v', f.w, f.h); st.fv = false; }
      st.ang = 0; st.crop = { x: 0, y: 0, w: 1, h: 1 }; st.ratio = 'free'; st.rport = false;
    }

    el.addEventListener('click', e => {
      const rb = e.target.closest('[data-r]'), cb = e.target.closest('[data-c]');
      if (rb) { E.st.ratio = rb.dataset.r; applyRatio(); }
      else if (cb && !cb.disabled) {
        const c = cb.dataset.c;
        if (c === 'orient') { E.st.rport = !E.st.rport; applyRatio(); }
        else if (c === 'reset') resetGeo();
        else geo(c);
      } else return;
      E.commit(); sync(); E.render(E.R.ALL);
    });

    /* 拖动手柄/整框 */
    let drag = null;
    cbox.addEventListener('pointerdown', e => {
      if (e.button) return;
      e.preventDefault(); e.stopPropagation();
      const f = E.frame(), c = E.st.crop, sc = E.clientScale();
      drag = { h: e.target.dataset.h || 'move', id: e.pointerId, x: e.clientX, y: e.clientY, sc, f,
        r0: { x: c.x * f.w, y: c.y * f.h, w: c.w * f.w, h: c.h * f.h }, ratio: ratioVal(E.st, f),
        min: Math.max(2, 36 * sc * E.zoomOf(E.box)) };
      try { cbox.setPointerCapture(e.pointerId); } catch (err) { /* 忽略 */ }
      ov.classList.add('oi-dragging');
    });
    cbox.addEventListener('pointermove', e => {
      if (!drag || e.pointerId !== drag.id) return;
      const f = drag.f, r = resize(drag.h, drag.r0, (e.clientX - drag.x) * drag.sc, (e.clientY - drag.y) * drag.sc, f, drag.ratio, Math.min(drag.min, f.w / 2, f.h / 2));
      E.st.crop = { x: r.x / f.w, y: r.y / f.h, w: r.w / f.w, h: r.h / f.h };
      place();
      szTip.textContent = outSize();
    });
    const end = e => {
      if (!drag || e.pointerId !== drag.id) return;
      drag = null; ov.classList.remove('oi-dragging');
      E.commit();
    };
    cbox.addEventListener('pointerup', end);
    cbox.addEventListener('pointercancel', end);

    return {
      el, sync,
      enter() { ov.hidden = false; sync(); },
      leave() { ov.hidden = true; },
      onRender: place,
      onKey(e) {
        if ((e.key === 'r' || e.key === 'R') && !e.ctrlKey && !e.metaKey) { e.preventDefault(); geo(e.shiftKey ? 'ccw' : 'cw'); E.commit(); sync(); E.render(E.R.ALL); }
      }
    };
  };
  I.cropResize = resize;
})();
