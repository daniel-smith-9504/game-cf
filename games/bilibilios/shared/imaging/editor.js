/* ===========================================================
   OSSim 图片编辑引擎 · editor.js —— 编辑器骨架：DOM、状态、预览渲染、历史
   工具面板由 crop.js / adjust.js / markup.js 注册到 I.tools[id] = (E) => ({ el, enter, leave, sync, onRender, flush, destroy })
   顶栏按钮、保存、取消、键盘、对比原图在 ui.js
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim, I = OSSim.imaging._;
  const TOOLS = ['crop', 'adjust', 'filter', 'markup'];
  const META = { crop: ['裁剪', 'crop'], adjust: ['调整', 'adjust'], filter: ['滤镜', 'filter'], markup: ['标注', 'markup'] };
  const SKINS = ['win10', 'win11', 'macos', 'gnome', 'android'];
  const GEOM = 1, COLOR = 2, MARKS = 4, ALL = 7;
  I.tools = I.tools || {};
  I.R = { GEOM, COLOR, MARKS, ALL };

  function defaults() {
    return { rot: 0, fh: false, fv: false, ang: 0, crop: { x: 0, y: 0, w: 1, h: 1 }, ratio: 'free', rport: false,
      adj: { expo: 0, bright: 0, contrast: 0, hl: 0, sh: 0, sat: 0, temp: 0, vig: 0 }, filter: 'none', fAmt: 100, marks: [] };
  }
  I.defaults = defaults;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  I.esc = esc;
  function h(html) { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; }
  I.h = h;

  function loadImage(src) {
    return new Promise((res, rej) => {
      const im = new Image();
      im.onload = () => (im.decode ? im.decode().catch(() => {}) : Promise.resolve()).then(() => res(im));
      im.onerror = () => rej(new Error('图片无法打开'));
      im.src = src;
    });
  }

  I.createEditor = function (container, opts) {
    return loadImage(opts.src).then(img => build(container, opts, img));
  };

  function build(container, opts, img) {
    let W = img.naturalWidth || img.width, H = img.naturalHeight || img.height;
    if (!W || !H) throw new Error('图片尺寸无效');
    /* SVG 没写 width/height 时浏览器只给出 300×150 这类默认尺寸（如 412×915 的 viewBox 得到 68×150），
       保存后照片只剩几十像素：矢量图按长边 1600 先栅格化一次 */
    const SVG_SIDE = 1600;
    if (/^data:image\/svg|\.svg([?#]|$)/i.test(String(opts.src || '')) && Math.max(W, H) < SVG_SIDE) {
      const k = SVG_SIDE / Math.max(W, H), c = document.createElement('canvas');
      c.width = Math.round(W * k); c.height = Math.round(H * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      img = c; W = c.width; H = c.height;
    }
    /* 预览用缩小副本，导出用原图 */
    let prev = img;
    const PMAX = 2048;
    if (Math.max(W, H) > PMAX) {
      const k = PMAX / Math.max(W, H), c = document.createElement('canvas');
      c.width = Math.round(W * k); c.height = Math.round(H * k);
      const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(img, 0, 0, c.width, c.height);
      prev = c;
    }
    const skin = SKINS.indexOf(opts.skin) >= 0 ? opts.skin : 'win11';
    const mobile = !!opts.mobile;
    const tools = (opts.tools && opts.tools.length ? opts.tools : TOOLS).filter(t => TOOLS.indexOf(t) >= 0 && I.tools[t]);
    const tabsHtml = tools.map(t => '<button class="oi-tab" data-tab="' + t + '" role="tab">' + I.icon(META[t][1], mobile ? 22 : 18) + '<span>' + META[t][0] + '</span></button>').join('');

    const root = h('<div class="ossim-imaging oi-skin-' + skin + (opts.dark ? ' oi-dark' : '') + (mobile ? ' oi-mobile' : '') + '" tabindex="0">' +
      '<div class="oi-top">' +
        '<div class="oi-l"><button class="oi-btn oi-ghost" data-a="cancel" title="取消编辑">' + (mobile ? '' : I.icon('close', 16)) + '<span>取消</span></button>' +
        '<div class="oi-name" title="' + esc(opts.name) + '">' + esc(opts.name || '未命名') + '</div></div>' +
        (mobile ? '' : '<div class="oi-tabs" role="tablist">' + tabsHtml + '</div>') +
        '<div class="oi-r">' +
          '<button class="oi-ib" data-a="undo" title="撤销 (Ctrl+Z)">' + I.icon('undo') + '</button>' +
          '<button class="oi-ib" data-a="redo" title="重做 (Ctrl+Y)">' + I.icon('redo') + '</button>' +
          '<button class="oi-ib" data-a="compare" title="按住对比原图">' + I.icon('compare') + '</button>' +
          '<button class="oi-ib" data-a="revert" title="全部还原">' + I.icon('reset') + '</button>' +
          '<div class="oi-save"><button class="oi-btn oi-primary" data-a="save">保存</button>' +
          '<button class="oi-btn oi-primary oi-more" data-a="menu" title="更多保存选项">' + I.icon('down', 16) + '</button>' +
          '<div class="oi-menu" hidden><button data-a="save">' + I.icon('save', 16) + '<span>保存（覆盖原图）</span></button>' +
          '<button data-a="copy">' + I.icon('copy', 16) + '<span>另存为副本</span></button></div></div>' +
        '</div>' +
      '</div>' +
      '<div class="oi-main"><div class="oi-stage"><div class="oi-box"><canvas class="oi-cv"></canvas><canvas class="oi-mk"></canvas></div>' +
        '<img class="oi-orig" alt="" draggable="false" hidden><div class="oi-badge" hidden>原图</div></div>' +
        '<div class="oi-panel"></div></div>' +
      (mobile ? '<div class="oi-tabbar" role="tablist">' + tabsHtml + '</div>' : '') +
      '<div class="oi-toast"></div></div>');
    const q = s => root.querySelector(s);
    const stage = q('.oi-stage'), box = q('.oi-box'), cv = q('.oi-cv'), mk = q('.oi-mk'), panel = q('.oi-panel');
    const ctx = cv.getContext('2d', { willReadFrequently: true }), mctx = mk.getContext('2d');

    const E = {
      opts, root, img, prev, W, H, skin, mobile, dark: !!opts.dark, tools,
      st: defaults(), mode: null, cur: null, live: null,
      stage, box, cv, mk, panel, q, R: I.R,
      view: { region: { x: 0, y: 0, w: W, h: H }, k: 1, css: 1 },
      frame() { return I.render.frameSize(E.st, W, H); },
      /* 屏幕坐标 → 画框像素（用外接矩形与布局尺寸之比，兼容外层 transform 缩放） */
      toFrame(e) {
        const r = box.getBoundingClientRect(), g = E.view.region;
        return [g.x + (e.clientX - r.left) / r.width * g.w, g.y + (e.clientY - r.top) / r.height * g.h];
      },
      /* 屏幕像素 → 画框像素的比例（拖动增量用） */
      clientScale() { return E.view.region.w / box.getBoundingClientRect().width; },
      /* 元素的视觉缩放（外层 transform） */
      zoomOf(el) { const r = el.getBoundingClientRect(); return el.offsetWidth ? r.width / el.offsetWidth : 1; },
      overlay(cls) { const d = h('<div class="oi-ov ' + cls + '" hidden></div>'); box.appendChild(d); return d; },
      render, commit, undo, redo, revert, restore, canUndo: () => hi > 0, canRedo: () => hi < hist.length - 1,
      dirty: () => JSON.stringify(E.st) !== base, markSaved() { base = JSON.stringify(E.st); },
      setTab, flushTool() { if (E.cur && E.cur.flush) E.cur.flush(); },
      timers: [], cleanups: []
    };

    /* ---------- 历史 ---------- */
    let hist = [JSON.stringify(E.st)], hi = 0, base = hist[0];
    function commit() {
      const s = JSON.stringify(E.st);
      if (s === hist[hi]) return;
      hist.splice(hi + 1); hist.push(s);
      if (hist.length > 120) hist.shift();
      hi = hist.length - 1;
      E.ui && E.ui.update();
    }
    function restore() {
      E.st = JSON.parse(hist[hi]);
      render(ALL);
      Object.keys(inst).forEach(k => inst[k].sync && inst[k].sync());
      E.ui && E.ui.update();
    }
    function undo() { E.flushTool(); if (hi > 0) { hi--; restore(); } }
    function redo() { E.flushTool(); if (hi < hist.length - 1) { hi++; restore(); } }
    function revert() {
      E.flushTool();
      E.st = defaults(); commit(); restore();
    }

    /* ---------- 预览渲染 ---------- */
    let need = 0, raf = 0, geomData = null;
    function render(what) { need |= (what || ALL); if (!raf) raf = requestAnimationFrame(flush); }
    function layout() {
      const f = E.frame(), c = E.st.crop;
      const region = E.mode === 'crop' ? { x: 0, y: 0, w: f.w, h: f.h } : { x: c.x * f.w, y: c.y * f.h, w: c.w * f.w, h: c.h * f.h };
      const pad = E.mode === 'crop' ? (mobile ? 22 : 36) : (mobile ? 10 : 24);
      const sw = stage.clientWidth - pad * 2, sh = stage.clientHeight - pad * 2;
      if (sw <= 4 || sh <= 4) return false;
      const css = Math.min(sw / region.w, sh / region.h, 8);
      const bw = Math.max(1, Math.round(region.w * css)), bh = Math.max(1, Math.round(region.h * css));
      box.style.width = bw + 'px'; box.style.height = bh + 'px';
      box.style.left = Math.round((stage.clientWidth - bw) / 2) + 'px'; box.style.top = Math.round((stage.clientHeight - bh) / 2) + 'px';
      const sc = (OSSim.screen && OSSim.screen.scale) || 1;
      const dpr = Math.min(2, (window.devicePixelRatio || 1) * Math.max(1, sc));
      let px = bw * dpr, py = bh * dpr;
      const area = px * py, MAXA = 3.2e6;
      if (area > MAXA) { const r = Math.sqrt(MAXA / area); px *= r; py *= r; }
      px = Math.max(1, Math.round(px)); py = Math.max(1, Math.round(py));
      if (cv.width !== px || cv.height !== py) { cv.width = mk.width = px; cv.height = mk.height = py; }
      E.view = { region, k: px / region.w, ky: py / region.h, css: bw / region.w };
      return true;
    }
    function flush() {
      raf = 0;
      let n = need; need = 0;
      if (n & GEOM) {
        if (!layout()) { geomData = null; return; }
        ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height);
        I.render.drawGeom(ctx, prev, W, H, E.st, E.view.region, E.view.k, E.view.ky);
        geomData = ctx.getImageData(0, 0, cv.width, cv.height);
        n |= COLOR;
      }
      if (!geomData) return;
      if (n & COLOR) {
        const p = I.color.plan(E.st);
        const out = new ImageData(new Uint8ClampedArray(geomData.data), geomData.width, geomData.height);
        I.color.applyPixels(out, p);
        ctx.putImageData(out, 0, 0);
        I.color.vignette(ctx, cv.width, cv.height, p.vig);
      }
      mctx.setTransform(1, 0, 0, 1, 0, 0); mctx.clearRect(0, 0, mk.width, mk.height);
      I.render.drawMarks(mctx, E.st.marks, E.view.region, E.view.k, E.live, E.view.ky);
      if (E.cur && E.cur.onRender) E.cur.onRender();
      if (E.onRender) E.onRender();
    }

    /* ---------- 工具页 ---------- */
    const inst = {};
    tools.forEach(t => {
      const o = inst[t] = I.tools[t](E);
      o.el.classList.add('oi-pane'); o.el.dataset.pane = t; o.el.hidden = true;
      panel.appendChild(o.el);
    });
    E.inst = inst;
    function setTab(id) {
      if (!inst[id] || E.mode === id) return;
      if (E.cur) { E.cur.flush && E.cur.flush(); E.cur.leave && E.cur.leave(); E.cur.el.hidden = true; }
      E.mode = id; E.cur = inst[id]; E.cur.el.hidden = false;
      root.dataset.tool = id;
      root.querySelectorAll('.oi-tab').forEach(b => { b.classList.toggle('oi-on', b.dataset.tab === id); b.setAttribute('aria-selected', b.dataset.tab === id); });
      E.cur.enter && E.cur.enter();
      render(ALL);
    }
    root.querySelectorAll('.oi-tab').forEach(b => b.addEventListener('click', () => setTab(b.dataset.tab)));

    container.appendChild(root);
    I.ui.attach(E);
    setTab(tools[0]);
    const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(() => render(ALL)) : null;
    if (ro) ro.observe(stage); else { const fn = () => render(ALL); window.addEventListener('resize', fn); E.cleanups.push(() => window.removeEventListener('resize', fn)); }
    try { root.focus({ preventScroll: true }); } catch (e) { /* 忽略 */ }

    let dead = false;
    return {
      el: root,
      destroy() {
        if (dead) return; dead = true;
        if (raf) cancelAnimationFrame(raf);
        if (ro) ro.disconnect();
        E.timers.forEach(t => clearTimeout(t));
        E.cleanups.forEach(fn => { try { fn(); } catch (e) { /* 忽略 */ } });
        Object.keys(inst).forEach(k => inst[k].destroy && inst[k].destroy());
        root.remove();
      },
      dirty: () => E.dirty(),
      save: copy => E.ui.save(!!copy),
      undo, redo,
      state: () => JSON.parse(JSON.stringify(E.st))
    };
  }
})();
