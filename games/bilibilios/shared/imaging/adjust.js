/* ===========================================================
   OSSim 图片编辑引擎 · adjust.js —— "调整"与"滤镜"两个工具页
   桌面：调整项全部列出；手机：横向一排调整项，选中哪个就显示哪个的滑块
   =========================================================== */
(function () {
  'use strict';
  const I = window.OSSim.imaging._;

  I.tools.adjust = function (E) {
    const C = I.color;
    const el = I.h('<div class="oi-adjust"><div class="oi-sec oi-sec-row"><span>调整</span>' +
      '<button class="oi-btn oi-sm" data-c="resetall">' + I.icon('reset', 14) + '<span>全部重置</span></button></div>' +
      '<div class="oi-chips oi-adj-chips">' + C.ADJ.map(a => '<button class="oi-chip oi-adj-chip" data-k="' + a.id + '">' + I.icon(a.icon, 18) + '<span>' + a.name + '</span><i></i></button>').join('') + '</div>' +
      '<div class="oi-sliders"></div></div>');
    const wrap = el.querySelector('.oi-sliders');
    let sel = 'bright';
    const S = {};
    C.ADJ.forEach(a => {
      S[a.id] = I.slider({
        label: a.name, icon: a.icon, min: a.min == null ? -100 : a.min, max: 100, def: 0, hint: a.hint,
        onInput(v) { E.st.adj[a.id] = v; E.render(E.R.COLOR); mark(); },
        onChange(v) { E.st.adj[a.id] = v; E.commit(); mark(); }
      });
      S[a.id].el.dataset.k = a.id;
      wrap.appendChild(S[a.id].el);
    });
    function mark() {
      el.querySelectorAll('.oi-adj-chip').forEach(b => {
        b.classList.toggle('oi-on', b.dataset.k === sel);
        b.classList.toggle('oi-set', !!E.st.adj[b.dataset.k]);
      });
      wrap.querySelectorAll('.oi-sl').forEach(s => s.classList.toggle('oi-cur', s.dataset.k === sel));
      el.querySelector('[data-c="resetall"]').disabled = C.ADJ.every(a => !E.st.adj[a.id]);
    }
    function sync() { C.ADJ.forEach(a => S[a.id].set(E.st.adj[a.id] || 0)); mark(); }
    el.addEventListener('click', e => {
      const chip = e.target.closest('.oi-adj-chip');
      if (chip) {
        sel = chip.dataset.k; mark();
        const row = chip.parentNode;
        if (row.scrollTo && row.scrollWidth > row.clientWidth) row.scrollTo({ left: chip.offsetLeft - (row.clientWidth - chip.offsetWidth) / 2, behavior: 'smooth' });
        return;
      }
      if (e.target.closest('[data-c="resetall"]')) {
        C.ADJ.forEach(a => { E.st.adj[a.id] = 0; });
        E.commit(); sync(); E.render(E.R.COLOR);
      }
    });
    sync();
    return { el, sync, enter: sync };
  };

  I.tools.filter = function (E) {
    const C = I.color;
    const el = I.h('<div class="oi-filter"><div class="oi-sec">滤镜</div><div class="oi-fgrid">' +
      C.FILTERS.map(f => '<button class="oi-fitem" data-f="' + f.id + '"><canvas></canvas><span>' + f.name + '</span></button>').join('') +
      '</div><div class="oi-famt"></div></div>');
    const amt = I.slider({
      label: '强度', min: 0, max: 100, def: 100, fmt: v => v + '%',
      onInput(v) { E.st.fAmt = v; E.render(E.R.COLOR); },
      onChange(v) { E.st.fAmt = v; E.commit(); }
    });
    el.querySelector('.oi-famt').appendChild(amt.el);
    let thumbKey = '';
    /* 缩略图：当前几何 + 裁剪 + 调整后的小图，再分别套滤镜 */
    function thumbs() {
      const st = E.st, key = JSON.stringify([st.rot, st.fh, st.fv, st.ang, st.crop, st.adj]);
      if (key === thumbKey) return;
      thumbKey = key;
      const f = E.frame(), c = st.crop;
      const region = { x: c.x * f.w, y: c.y * f.h, w: c.w * f.w, h: c.h * f.h };
      const T = E.mobile ? 128 : 144, k = T / Math.min(region.w, region.h);
      const base = document.createElement('canvas');
      base.width = base.height = T;
      const bctx = base.getContext('2d', { willReadFrequently: true });
      /* 取中心正方形 */
      const sq = Math.min(region.w, region.h);
      const r2 = { x: region.x + (region.w - sq) / 2, y: region.y + (region.h - sq) / 2, w: sq, h: sq };
      I.render.drawGeom(bctx, E.prev, E.W, E.H, st, r2, k);
      const src = bctx.getImageData(0, 0, T, T);
      el.querySelectorAll('.oi-fitem').forEach(b => {
        const cv = b.querySelector('canvas'); cv.width = cv.height = T;
        const g = cv.getContext('2d');
        const p = C.plan({ adj: st.adj, filter: b.dataset.f, fAmt: 100 });
        const out = new ImageData(new Uint8ClampedArray(src.data), T, T);
        C.applyPixels(out, p); g.putImageData(out, 0, 0);
        C.vignette(g, T, T, p.vig);
      });
    }
    function sync() {
      el.querySelectorAll('.oi-fitem').forEach(b => b.classList.toggle('oi-on', b.dataset.f === E.st.filter));
      amt.set(E.st.fAmt == null ? 100 : E.st.fAmt);
      amt.el.classList.toggle('oi-dis', E.st.filter === 'none');
      amt.input.disabled = E.st.filter === 'none';
      if (!el.hidden) thumbs();
    }
    el.addEventListener('click', e => {
      const b = e.target.closest('.oi-fitem');
      if (!b) return;
      if (E.st.filter === b.dataset.f) return;
      E.st.filter = b.dataset.f; E.st.fAmt = 100;
      E.commit(); sync(); E.render(E.R.COLOR);
      const gr = b.parentNode; /* 只滚动自己的列表，不用 scrollIntoView 以免带动外层页面 */
      if (E.mobile && gr.scrollTo) gr.scrollTo({ left: b.offsetLeft - (gr.clientWidth - b.offsetWidth) / 2, behavior: 'smooth' });
    });
    return { el, sync, enter() { el.hidden = false; sync(); } };
  };
})();
