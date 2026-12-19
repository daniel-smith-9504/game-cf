/* ===========================================================
   iOS · 相机（iOS 18）
   取景：用户允许后用 getUserMedia 显示真实画面；否则显示程序化"模拟场景"（照片生成器的画面 + 手持晃动 + 噪点）
   模式：延时摄影 / 慢动作 / 视频 / 照片 / 人像 / 全景；缩放 .5× 1× 2× 3×；闪光灯、实况、比例、曝光、定时、滤镜
   拍照：黑闪 + 缩略图飞入，JPEG 写进 DCIM；视频：canvas 录制 WebM 写进 DCIM（附封面）
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ios;
  const U = OSSim.u;
  const C = NS.cameraParts = NS.cameraParts || {};

  NS.sfDefine('cam-bolt', 'f:M13.4 2.5 5 13.3h6l-1.4 8.2 8.4-10.8h-6z');
  NS.sfDefine('cam-bolt-slash', 'f:M13.4 2.5 5 13.3h6l-1.4 8.2 8.4-10.8h-6z|s:M4 3.5l16 17');
  NS.sfDefine('cam-bolt-a', 'f:M11.4 2.5 3.5 13.3h5.6L7.8 21.5l7.9-10.8H10z|t:19,20,8.5,800,A');
  NS.sfDefine('cam-live', 'c:12,12,3.1|c:12,12,6.2|c:12,12,9.4');
  NS.sfDefine('cam-live-off', 'c:12,12,3.1|c:12,12,6.2|c:12,12,9.4|s:M4 3.5l16 17');
  NS.sfDefine('cam-flip', 's:M20 12a8 8 0 0 1-13.7 5.6M4 12a8 8 0 0 1 13.7-5.6|f:M19.8 3.4v4.8H15zM4.2 20.6v-4.8H9z');
  NS.sfDefine('cam-ev', 'c:12,12,9.2|f:M12 2.8a9.2 9.2 0 0 1 0 18.4z|s:M5.5 12h3M7 10.5v3|k:M15.5 12h3');
  NS.sfDefine('cam-filter', 'c:9,9.5,5.6|c:15,9.5,5.6|c:12,14.8,5.6');
  NS.sfDefine('cam-ratio', 'r:4.5,3,15,18,2.5|t:12,14.6,7,700,4:3');
  NS.sfDefine('cam-chev', 's:M7 14.5l5-5 5 5');

  C.MODES = [
    { id: 'timelapse', t: '延时摄影', video: 1 }, { id: 'slomo', t: '慢动作', video: 1 }, { id: 'video', t: '视频', video: 1 },
    { id: 'photo', t: '照片' }, { id: 'portrait', t: '人像' }, { id: 'pano', t: '全景' }
  ];
  C.FILTERS = [['原始', ''], ['鲜明', 'saturate(1.38) contrast(1.08)'], ['鲜暖色', 'saturate(1.3) sepia(.22) contrast(1.05)'], ['鲜冷色', 'saturate(1.25) hue-rotate(-12deg) brightness(1.02)'],
    ['反差色', 'contrast(1.38) saturate(1.1)'], ['反差暖色', 'contrast(1.3) sepia(.28)'], ['单色', 'grayscale(1)'], ['银色调', 'grayscale(1) contrast(1.3) brightness(1.06)'], ['黑白', 'grayscale(1) contrast(1.65) brightness(.94)']];

  /* ---------- 模拟场景（只生成一次，后置 = 晨曦山湖，前置 = 城市夜色散景） ---------- */
  const scenes = {};
  C.scene = function (front) {
    const k = front ? 'f' : 'b';
    if (scenes[k]) return scenes[k];
    const svg = NS.photoGen.make(front ? { scene: 'bokeh', o: 'p', seed: 41, px: 2, vig: 0.2, grain: 0 } : { scene: 'peaks', v: { pal: 'dawn' }, o: 'p', seed: 77, px: 3, vig: 0.15, grain: 0 });
    const img = new Image(), s = scenes[k] = { img, ready: false };
    img.onload = () => { s.ready = true; };
    img.src = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
    return s;
  };
  let noise = null;
  function grain(ctx) {
    if (!noise) {
      noise = document.createElement('canvas'); noise.width = noise.height = 128;
      const g = noise.getContext('2d'), id = g.createImageData(128, 128);
      for (let i = 0; i < id.data.length; i += 4) { const v = 128 + (Math.random() - 0.5) * 255; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; }
      g.putImageData(id, 0, 0);
    }
    return ctx.createPattern(noise, 'repeat');
  }
  let tmp = null;
  const tmpCanvas = (w, h) => { if (!tmp) tmp = document.createElement('canvas'); if (tmp.width !== w || tmp.height !== h) { tmp.width = w; tmp.height = h; } return tmp; };

  /* 画一帧：src = { video } 或 { scene }；o = { zoom, t, ev, filter, front, portrait, still } */
  C.draw = function (ctx, cw, ch, src, o) {
    ctx.save();
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, cw, ch);
    const flt = 'brightness(' + (1 + (o.ev || 0) * 0.32).toFixed(2) + ')' + (o.filter ? ' ' + o.filter : '');
    ctx.filter = flt;
    const z = o.zoom || 1;
    if (src.video && src.video.videoWidth) {
      const v = src.video, vw = v.videoWidth, vh = v.videoHeight;
      let sw = vw, sh = vw * ch / cw;
      if (sh > vh) { sh = vh; sw = vh * cw / ch; }
      const zz = Math.max(1, z); sw /= zz; sh /= zz;
      if (o.front) { ctx.translate(cw, 0); ctx.scale(-1, 1); }
      ctx.drawImage(v, (vw - sw) / 2, (vh - sh) / 2, sw, sh, 0, 0, cw, ch);
    } else {
      const sc = src.scene;
      if (sc && sc.ready) {
        const img = sc.img, iw = img.naturalWidth, ih = img.naturalHeight, t = o.t || 0;
        let sw = iw * 0.5 / Math.max(0.5, z) * (o.front ? 1.6 : 1), sh = sw * ch / cw;
        if (sh > ih) { sh = ih; sw = sh * cw / ch; }
        if (sw > iw) { sw = iw; sh = sw * ch / cw; }
        const shake = o.still ? 0 : 1;
        const jx = (Math.sin(t * 0.63) * 0.55 + Math.sin(t * 1.71 + 1) * 0.22) * shake, jy = (Math.cos(t * 0.52) * 0.45 + Math.sin(t * 2.1) * 0.18) * shake;
        let sx = (iw - sw) / 2 * (1 + (o.panX || 0)) + jx * sw * 0.012, sy = (ih - sh) / 2 + jy * sh * 0.01 + (o.front ? 0 : ih * 0.04 * (1 - Math.min(1, z)));
        sx = U.clamp(sx, 0, iw - sw); sy = U.clamp(sy, 0, ih - sh);
        ctx.translate(cw / 2, ch / 2); ctx.rotate(Math.sin(t * 0.41) * 0.0035 * shake); ctx.scale(1.012, 1.012); ctx.translate(-cw / 2, -ch / 2);
        if (o.front) ctx.filter = flt + ' blur(' + (cw / 90).toFixed(1) + 'px)';
        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, cw, ch);
        if (o.front) selfie(ctx, cw, ch, t, flt);
      } else {
        const g = ctx.createLinearGradient(0, 0, 0, ch);
        g.addColorStop(0, '#2b3566'); g.addColorStop(0.6, '#c58aa0'); g.addColorStop(1, '#2a2a40');
        ctx.fillStyle = g; ctx.fillRect(0, 0, cw, ch);
      }
    }
    ctx.restore();
    if (o.portrait) portraitBlur(ctx, cw, ch);
    if (!src.video) {
      ctx.save(); ctx.globalAlpha = 0.07; ctx.globalCompositeOperation = 'overlay';
      const p = grain(ctx); ctx.translate((Math.random() * 128) | 0, (Math.random() * 128) | 0);
      ctx.fillStyle = p; ctx.fillRect(-128, -128, cw + 256, ch + 256);
      ctx.restore();
    }
  };
  /* 前置模拟：散景背景前的人像剪影（呼吸起伏 + 暖色轮廓光） */
  function selfie(ctx, cw, ch, t, flt) {
    ctx.save();
    ctx.filter = flt;
    const b = Math.sin(t * 1.1) * ch * 0.004, cx = cw * 0.5 + Math.sin(t * 0.5) * cw * 0.01, hy = ch * 0.43 + b, rx = cw * 0.2, ry = cw * 0.25;
    const body = new Path2D();
    body.moveTo(-cw * 0.05, ch);
    body.bezierCurveTo(cw * 0.02, ch * 0.78, cw * 0.2, ch * 0.7, cx - cw * 0.1, hy + ry * 1.05);
    body.lineTo(cx + cw * 0.1, hy + ry * 1.05);
    body.bezierCurveTo(cw * 0.8, ch * 0.7, cw * 0.98, ch * 0.78, cw * 1.05, ch);
    body.closePath();
    body.moveTo(cx + rx, hy);
    body.ellipse(cx, hy, rx, ry, 0, 0, Math.PI * 2);
    const g = ctx.createLinearGradient(0, hy - ry, 0, ch);
    g.addColorStop(0, '#2a2026'); g.addColorStop(1, '#0b080c');
    ctx.fillStyle = g; ctx.fill(body);
    ctx.lineWidth = cw * 0.006; ctx.strokeStyle = 'rgba(255,186,120,.55)'; ctx.filter = flt + ' blur(' + (cw / 160).toFixed(1) + 'px)'; ctx.stroke(body);
    ctx.restore();
  }
  /* 人像模式：中心清晰、四周景深虚化 */
  function portraitBlur(ctx, cw, ch) {
    const c = tmpCanvas(cw, ch), x = c.getContext('2d');
    x.save(); x.clearRect(0, 0, cw, ch); x.filter = 'blur(' + (cw / 70).toFixed(1) + 'px)'; x.drawImage(ctx.canvas, 0, 0, cw, ch); x.filter = 'none';
    x.globalCompositeOperation = 'destination-out';
    const g = x.createRadialGradient(cw * 0.5, ch * 0.55, cw * 0.12, cw * 0.5, ch * 0.55, cw * 0.55);
    g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g; x.fillRect(0, 0, cw, ch); x.restore();
    ctx.drawImage(c, 0, 0);
  }

  /* 取景框几何：返回 { top, h, ratio }（视频类模式 9:16，其余按比例设置） */
  C.layout = function (S) {
    const m = S.api.screen, W = m.w, H = m.h;
    const mode = C.MODES[S.mode];
    const ratio = mode.video ? 16 / 9 : mode.id === 'pano' ? 4 / 3 : S.ratio === '1:1' ? 1 : S.ratio === '16:9' ? 16 / 9 : 4 / 3;
    const bottomNeed = m.sab + 104 + 34;
    let h = W * ratio, top;
    if (ratio >= 16 / 9 - 0.01) { h = Math.min(h, H - m.sat - 40); top = Math.max(m.sat + 4, (H - h) / 2 - 10); }
    else {
      const base = W * 4 / 3, avail = H - bottomNeed;
      const t43 = U.clamp(avail - base, 0, m.sat + 46);
      top = t43 + (base - h) / 2;
    }
    return { W, top, h, ratio, bottom: top + h, overlay: top + h > H - bottomNeed + 2 };
  };
})();

/* ---------- 相机（二）：界面、模式条、选项条、缩放、取景循环、权限 ---------- */
(function () {
  'use strict';
  const NS = OSSim.ns.ios;
  const U = OSSim.u;
  const C = NS.cameraParts;
  const L = () => NS.photoLib;
  const ZOOMS = [0.5, 1, 2, 3];
  const zLabel = z => (z < 1 ? '.' + Math.round(z * 10) : (Math.round(z * 10) / 10)) + '';

  C.mount = function (view, api) {
    const S = { api, view, fs: null, mode: 3, zoom: 1, zoomCur: 1, front: false, flash: 'auto', live: true, ratio: '4:3', ev: 0, filter: 0, timer: 0,
      opts: false, optKey: null, stream: null, real: false, asked: false, visible: false, raf: 0, t: 0, rec: null, busy: false, pan: 0 };
    view.classList.add('cam-app');
    view.innerHTML = '<div class="cam">' +
      '<div class="cam-vf"><canvas class="cam-cv"></canvas><div class="cam-gridl"></div><div class="cam-ptag"><span>自然光</span></div><div class="cam-pano"><div class="cam-pano-band"><i></i></div><em></em><span>拍摄时，沿箭头方向连续移动 iPhone。</span></div>' +
      '<div class="cam-count"></div><div class="cam-focus"></div><div class="cam-blink"></div>' +
      '<div class="cam-zoom"></div></div>' +
      '<div class="cam-top"><button class="cam-tb cam-flash"></button><button class="cam-tb cam-chev">' + NS.sf('cam-chev', { size: 18, weight: 2.4 }) + '</button><div class="cam-rec"><span>00:00:00</span></div><button class="cam-tb cam-live"></button></div>' +
      '<div class="cam-pill"></div>' +
      '<div class="cam-bottom"><div class="cam-modes ios-noscrolldrag"><div class="cam-modes-in">' + C.MODES.map((m, i) => '<button data-m="' + i + '">' + m.t + '</button>').join('') + '</div></div>' +
      '<div class="cam-opts"></div>' +
      '<div class="cam-row"><button class="cam-thumb"><i></i></button><button class="cam-shutter"><i></i></button><button class="cam-flip">' + NS.sf('cam-flip', { size: 26, weight: 2, color: '#fff' }) + '</button></div></div>' +
      '<div class="cam-white"></div><video class="cam-video" playsinline muted></video></div>';
    const root = U.q('.cam', view), q = s => U.q(s, root);
    Object.assign(S, { root, q, vf: q('.cam-vf'), cv: q('.cam-cv'), video: q('.cam-video'), zoomEl: q('.cam-zoom'), modesIn: q('.cam-modes-in'), optsEl: q('.cam-opts'), thumb: q('.cam-thumb'), shutter: q('.cam-shutter') });

    /* ---------- 布局 ---------- */
    S.relayout = function () {
      const lay = C.layout(S);
      Object.assign(S.vf.style, { top: lay.top + 'px', height: lay.h + 'px' });
      root.classList.toggle('cam-overlay', lay.overlay);
      S.zoomEl.style.bottom = Math.max(14, lay.bottom - (api.screen.h - api.screen.sab - 138) + 12) + 'px';
      const dpr = Math.min(2, window.devicePixelRatio || 1) * ((OSSim.screen && OSSim.screen.scale) || 1);
      const w = Math.round(lay.W * dpr), h = Math.round(lay.h * dpr);
      if (S.cv.width !== w || S.cv.height !== h) { S.cv.width = w; S.cv.height = h; }
      S.lay = lay;
    };
    /* ---------- 模式 ---------- */
    S.setMode = function (i, quiet) {
      if (S.rec || S.busy) return;
      i = U.clamp(i, 0, C.MODES.length - 1);
      const m = C.MODES[i];
      S.mode = i;
      U.qa('button', S.modesIn).forEach((b, k) => b.classList.toggle('on', k === i));
      const b = S.modesIn.children[i];
      S.modesIn.style.transform = 'translateX(' + (-(b.offsetLeft + b.offsetWidth / 2)) + 'px)';
      root.setAttribute('data-mode', m.id);
      root.classList.toggle('cam-isvideo', !!m.video);
      if (m.id === 'pano' && S.zoom !== 1) S.setZoom(1);
      S.relayout(); S.paintTop(); S.paintOpts();
      if (!quiet) NS.haptic(6);
    };
    U.on(S.modesIn, 'click', 'button', (e, b) => S.setMode(+b.getAttribute('data-m')));
    api.pan(q('.cam-modes'), { axis: 'x', end(p) { if (p.dx < -24) S.setMode(S.mode + 1); else if (p.dx > 24) S.setMode(S.mode - 1); } });

    /* ---------- 缩放 ---------- */
    S.zooms = () => S.front ? [] : S.real ? [1, 2, 3] : ZOOMS;
    S.setZoom = function (z, instant) {
      const zs = S.zooms(), min = zs.length ? zs[0] : 1;
      S.zoom = U.clamp(z, min, 6);
      if (S.zAnim) S.zAnim.stop();
      if (instant) S.zoomCur = S.zoom;
      else S.zAnim = NS.spring({ from: S.zoomCur, to: S.zoom, response: 0.35, damping: 1, onUpdate: v => { S.zoomCur = v; } });
      S.paintZoom();
    };
    S.paintZoom = function () {
      const zs = S.zooms();
      S.zoomEl.style.display = zs.length && C.MODES[S.mode].id !== 'pano' ? '' : 'none';
      let near = zs[0];
      zs.forEach(z => { if (S.zoom >= z - 0.01) near = z; });
      const lab = z => z === near ? (Math.abs(S.zoom - z) < 0.05 ? zLabel(z) : zLabel(S.zoom)) + '×' : zLabel(z);
      const key = zs.join(',');
      if (S.zoomEl.__key !== key) {   // 档位组合变了才重建按钮；拖动变焦时只改文字和高亮
        S.zoomEl.__key = key;
        S.zoomEl.innerHTML = zs.map(z => '<button data-z="' + z + '"><span></span></button>').join('');
      }
      U.qa('button', S.zoomEl).forEach((b, i) => {
        const z = zs[i], t = lab(z), sp = b.firstChild;
        b.classList.toggle('on', z === near);
        if (sp.textContent !== t) sp.textContent = t;
      });
    };
    U.on(S.zoomEl, 'click', 'button', (e, b) => { S.setZoom(+b.getAttribute('data-z')); NS.haptic(5); });
    /* 在变焦按钮上左右拖：连续变焦（跟手，不带动画） */
    api.pan(S.zoomEl, { axis: 'x', threshold: 4,
      start() { if (!S.zooms().length) return false; this.z0 = S.zoom; },
      move(p) { S.setZoom(this.z0 * Math.exp(-p.dx / 140), true); } });
    /* 取景框双指捏合变焦 */
    const pts = new Map(); let pinch = null;
    const dist = () => { const v = [...pts.values()]; return Math.hypot(v[0][0] - v[1][0], v[0][1] - v[1][1]) || 1; };
    S.vf.addEventListener('pointerdown', e => {
      pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (pts.size === 2 && S.zooms().length) { pinch = { d0: dist(), z0: S.zoom }; S.pinched = true; }
    });
    api.listen(window, 'pointermove', e => {
      if (!pts.has(e.pointerId)) return;
      pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (pinch && pts.size >= 2) S.setZoom(pinch.z0 * dist() / pinch.d0, true);
    });
    const ptrUp = e => { pts.delete(e.pointerId); if (pts.size < 2) pinch = null; if (!pts.size) setTimeout(() => { S.pinched = false; }, 0); };
    api.listen(window, 'pointerup', ptrUp); api.listen(window, 'pointercancel', ptrUp);
    S.vf.addEventListener('wheel', e => { e.preventDefault(); if (!S.zooms().length) return; S.setZoom(S.zoom * Math.exp(-e.deltaY / 400), true); }, { passive: false });

    /* ---------- 顶栏、提示胶囊 ---------- */
    let pillT = null;
    S.pill = function (t, yellow) {
      const p = q('.cam-pill'); p.textContent = t; p.classList.toggle('yl', !!yellow); p.classList.add('on');
      clearTimeout(pillT); pillT = setTimeout(() => p.classList.remove('on'), 1400);
    };
    S.paintTop = function () {
      const f = q('.cam-flash'), lv = q('.cam-live');
      f.innerHTML = NS.sf(S.flash === 'on' ? 'cam-bolt' : S.flash === 'off' ? 'cam-bolt-slash' : 'cam-bolt-a', { size: 19, color: S.flash === 'on' ? '#000' : '#fff' });
      f.classList.toggle('yl', S.flash === 'on');
      lv.innerHTML = NS.sf(S.live ? 'cam-live' : 'cam-live-off', { size: 22, weight: 1.7, color: S.live ? '#ffd60a' : '#fff' });
      lv.style.visibility = C.MODES[S.mode].id === 'photo' ? '' : 'hidden';
      q('.cam-chev').classList.toggle('open', S.opts);
    };
    const FLASH = { auto: ['on', '闪光灯 打开'], on: ['off', '闪光灯 关闭'], off: ['auto', '闪光灯 自动'] };
    q('.cam-flash').addEventListener('click', () => { const n = FLASH[S.flash]; S.flash = n[0]; S.paintTop(); S.paintOpts(); S.pill(n[1], S.flash === 'on'); });
    q('.cam-live').addEventListener('click', () => { S.live = !S.live; S.paintTop(); S.paintOpts(); S.pill(S.live ? '实况 打开' : '实况 关闭', S.live); });
    q('.cam-chev').addEventListener('click', () => { S.opts = !S.opts; S.optKey = null; root.classList.toggle('cam-optson', S.opts); S.paintTop(); S.paintOpts(); });

    /* ---------- 选项条（闪光灯 / 实况 / 比例 / 曝光 / 定时 / 滤镜） ---------- */
    const OPTS = [
      { k: 'flash', label: '闪光灯', icon: () => S.flash === 'on' ? 'cam-bolt' : S.flash === 'off' ? 'cam-bolt-slash' : 'cam-bolt-a', on: () => S.flash === 'on', ch: [['auto', '自动'], ['on', '打开'], ['off', '关闭']] },
      { k: 'live', label: '实况', icon: () => S.live ? 'cam-live' : 'cam-live-off', on: () => S.live, ch: [[true, '打开'], [false, '关闭']], only: 'photo' },
      { k: 'ratio', label: '比例', text: () => S.ratio === '1:1' ? '1:1' : S.ratio, on: () => S.ratio !== '4:3', ch: [['1:1', '正方形'], ['4:3', '4:3'], ['16:9', '16:9']], only: 'photo portrait' },
      { k: 'ev', label: '曝光', icon: () => 'cam-ev', on: () => S.ev !== 0, ch: [[-1, '-1.0'], [-0.5, '-0.5'], [0, '0'], [0.5, '+0.5'], [1, '+1.0']] },
      { k: 'timer', label: '定时', icon: () => 'timer', on: () => S.timer > 0, ch: [[0, '关闭'], [3, '3 秒'], [10, '10 秒']], only: 'photo portrait' },
      { k: 'filter', label: '滤镜', icon: () => 'cam-filter', on: () => S.filter > 0, ch: C.FILTERS.map((f, i) => [i, f[0]]) }
    ];
    S.paintOpts = function () {
      const md = C.MODES[S.mode].id, list = OPTS.filter(o => !o.only || o.only.split(' ').indexOf(md) >= 0);
      if (S.optKey) {
        const o = OPTS.find(x => x.k === S.optKey);
        S.optsEl.innerHTML = '<div class="cam-ch ios-hscroll ios-noscrolldrag"><div class="cam-ch-in"><button class="cam-ch-back">' + (o.text ? '<b>' + o.text() + '</b>' : NS.sf(o.icon(), { size: 20, color: '#fff' })) + '</button>' +
          o.ch.map((c, i) => '<button data-i="' + i + '" class="' + (S[o.k] === c[0] ? 'on' : '') + '">' + c[1] + '</button>').join('') + '</div></div>';
        return;
      }
      S.optsEl.innerHTML = list.map(o => '<button class="cam-ob' + (o.on() ? ' yl' : '') + '" data-k="' + o.k + '">' + (o.text ? '<b>' + o.text() + '</b>' : NS.sf(o.icon(), { size: 21, color: 'currentColor', weight: 1.8 })) + '</button>').join('');
    };
    U.on(S.optsEl, 'click', '.cam-ob', (e, b) => { S.optKey = b.getAttribute('data-k'); S.paintOpts(); });
    U.on(S.optsEl, 'click', '.cam-ch-back', () => { S.optKey = null; S.paintOpts(); });
    U.on(S.optsEl, 'click', '.cam-ch-in button[data-i]', (e, b) => {
      const o = OPTS.find(x => x.k === S.optKey), v = o.ch[+b.getAttribute('data-i')][0];
      S[o.k] = v; S.optKey = null;
      if (o.k === 'ratio') S.relayout();
      S.paintTop(); S.paintOpts(); NS.haptic(5);
      S.pill(o.label + ' ' + o.ch.find(c => c[0] === v)[1], o.on());
    });

    /* ---------- 取景框手势：点按对焦、左右滑切换模式 ---------- */
    api.pan(S.vf, {
      axis: 'x',
      end(p) { if (S.pinched) return; if (p.dx < -40) S.setMode(S.mode + 1); else if (p.dx > 40) S.setMode(S.mode - 1); },
      tap(p) {
        if (S.pinched) return;
        const r = PHrect(S.vf), f = q('.cam-focus');
        f.style.left = (p.x - r.x) + 'px'; f.style.top = (p.y - r.y) + 'px';
        f.classList.remove('on'); void f.offsetWidth; f.classList.add('on');
      }
    });
    function PHrect(el) { const dr = api.sys.device.getBoundingClientRect(), r = el.getBoundingClientRect(), k = dr.width / api.screen.w || 1; return { x: (r.left - dr.left) / k, y: (r.top - dr.top) / k, w: r.width / k, h: r.height / k }; }
    S.rectOf = PHrect;

    /* ---------- 缩略图 ---------- */
    S.paintThumb = function () {
      if (!S.fs) return;
      const list = L().list(S.fs).filter(i => !i.hidden), it = list[list.length - 1];
      S.lastItem = it;
      U.q('i', S.thumb).style.backgroundImage = it ? 'url(' + L().url(S.fs, it) + ')' : '';
      S.thumb.classList.toggle('empty', !it);
    };
    S.thumb.addEventListener('click', () => { if (S.lastItem && !S.rec) api.open('photos', { photo: S.lastItem.name }); });

    /* ---------- 翻转镜头 ---------- */
    q('.cam-flip').addEventListener('click', () => {
      if (S.rec || S.busy) return;
      NS.haptic(8);
      S.vf.classList.remove('cam-flipping'); void S.vf.offsetWidth; S.vf.classList.add('cam-flipping');
      setTimeout(() => {
        S.front = !S.front;
        if (S.real) { stopStream(); startStream(); }
        S.setZoom(1, true);
      }, 220);
      setTimeout(() => S.vf.classList.remove('cam-flipping'), 560);
    });

    /* ---------- 取景循环 ---------- */
    const t0 = performance.now();
    function loop() {
      if (!S.visible) { S.raf = 0; return; }
      S.t = (performance.now() - t0) / 1000;
      const ctx = S.cv.getContext('2d'), m = C.MODES[S.mode];
      const src = S.real && S.video.readyState >= 2 ? { video: S.video } : { scene: C.scene(S.front) };
      C.draw(ctx, S.cv.width, S.cv.height, src, { zoom: S.zoomCur, t: S.t, panX: S.pan, ev: S.ev, filter: C.FILTERS[S.filter][1], front: S.front, portrait: m.id === 'portrait' && !S.front });
      S.raf = requestAnimationFrame(loop);
    }
    S.src = () => S.real && S.video.readyState >= 2 ? { video: S.video } : { scene: C.scene(S.front) };

    /* ---------- 真实摄像头 ---------- */
    function startStream() {
      const md = navigator.mediaDevices;
      if (!md || !md.getUserMedia) { S.real = false; S.pill('没有可用的摄像头，显示模拟画面'); return; }
      md.getUserMedia({ video: { facingMode: S.front ? 'user' : 'environment', width: { ideal: 1920 }, height: { ideal: 1440 } }, audio: false }).then(st => {
        if (!S.visible) { st.getTracks().forEach(t => t.stop()); return; }
        S.stream = st; S.video.srcObject = st; S.video.play().catch(() => {});
        S.real = true; S.setZoom(Math.max(1, S.zoom), true);
      }).catch(err => {
        S.real = false;
        const denied = err && (err.name === 'NotAllowedError' || err.name === 'SecurityError');
        if (!denied) api.store.set('cam', 'none');
        S.pill(denied ? '无法访问摄像头，显示模拟画面' : '没有检测到摄像头，显示模拟画面');
        S.paintZoom();
      });
    }
    function stopStream() {
      if (S.stream) S.stream.getTracks().forEach(t => t.stop());
      S.stream = null; S.video.srcObject = null;
    }
    function ask() {
      const pref = api.store.get('cam', null);
      if (pref === 'allow') { startStream(); return; }
      if (pref === 'none' || S.asked) return;
      S.asked = true;
      api.alert({ title: '"相机"想访问您的相机', message: '允许后取景框显示摄像头拍到的真实画面，拍下的照片存入"照片"。不允许时显示内置的示例场景。', buttons: [
        { text: '不允许', style: 'cancel' },
        { text: '允许', onTap: () => { api.store.set('cam', 'allow'); startStream(); } }
      ] });
    }

    S.show = function () {
      S.visible = true;
      S.relayout(); S.setMode(S.mode, true); S.paintZoom(); S.paintTop(); S.paintOpts(); S.paintThumb();
      if (!S.raf) S.raf = requestAnimationFrame(loop);
      ask();
    };
    S.hide = function () {
      S.visible = false;
      if (S.rec) C.stopRecording(S);
      stopStream(); S.real = false;
    };
    const ready = fs => { if (fs && !S.fs) { S.fs = fs; NS.fixSeedDates(fs); S.paintThumb(); S.offFs = fs.on('change', ev => { if (L().isPhotoPath(ev.path) || L().isPhotoPath(ev.path2)) S.paintThumb(); }); } };
    if (api.fs) ready(api.fs); else api.sys.fsReady.then(ready);
    api.on('resize', () => { if (S.visible) { S.relayout(); S.setMode(S.mode, true); } });
    S.shutter.addEventListener('click', () => C.shutter(S));
    return S;
  };
})();

/* ---------- 相机（三）：快门、定时、全景、录像、缩略图飞入、应用定义 ---------- */
(function () {
  'use strict';
  const NS = OSSim.ns.ios;
  const U = OSSim.u;
  const C = NS.cameraParts;
  const L = () => NS.photoLib;

  const lens = (S) => S.front ? '前置摄像头 — 23 mm ƒ1.9' : S.zoom < 0.95 ? '超广角镜头 — 13 mm ƒ2.2' : S.zoom < 1.9 ? '主摄 — 24 mm ƒ1.78' : S.zoom < 2.9 ? '主摄（2×）— 48 mm ƒ1.78' : '长焦镜头 — 77 mm ƒ2.8';
  function blink(S) { const b = S.q('.cam-blink'); b.classList.remove('on'); void b.offsetWidth; b.classList.add('on'); }

  /* 渲染当前画面到离屏画布 */
  function render(S, ow, oh, extra) {
    const c = document.createElement('canvas'); c.width = ow; c.height = oh;
    C.draw(c.getContext('2d'), ow, oh, S.src(), Object.assign({ zoom: S.zoomCur, t: S.t, ev: S.ev, filter: C.FILTERS[S.filter][1], front: S.front, portrait: C.MODES[S.mode].id === 'portrait' && !S.front, still: true }, extra || {}));
    return c;
  }
  /* 缩略图从取景框飞到左下角 */
  function fly(S, url) {
    const from = S.rectOf(S.vf), to = S.rectOf(S.thumb), host = S.view;
    const vr = S.rectOf(host);
    const el = U.h('<div class="cam-fly"></div>');
    el.style.backgroundImage = 'url(' + url + ')';
    Object.assign(el.style, { left: (from.x - vr.x) + 'px', top: (from.y - vr.y) + 'px', width: from.w + 'px', height: from.h + 'px' });
    host.appendChild(el);
    const kx = to.w / from.w, ky = to.h / from.h, dx = to.x + to.w / 2 - (from.x + from.w / 2), dy = to.y + to.h / 2 - (from.y + from.h / 2);
    NS.spring({ from: 0, to: 1, response: 0.42, damping: 0.88, onUpdate: p => {
      el.style.transform = 'translate(' + dx * p + 'px,' + dy * p + 'px) scale(' + (1 + (kx - 1) * p) + ',' + (1 + (ky - 1) * p) + ')';
      el.style.borderRadius = (8 / Math.max(0.05, 1 + (kx - 1) * p)) * p + 'px';
    }, onDone: () => { el.remove(); S.paintThumb(); } });
  }
  function countdown(S, n, done) {
    const el = S.q('.cam-count');
    S.busy = true; S.cancelCount = false;
    const tick = k => {
      if (S.cancelCount || !S.visible) { el.textContent = ''; el.classList.remove('on'); S.busy = false; return; }
      if (k === 0) { el.textContent = ''; el.classList.remove('on'); S.busy = false; done(); return; }
      el.textContent = k; el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
      NS.haptic(4);
      setTimeout(() => tick(k - 1), 1000);
    };
    tick(n);
  }

  /* ---------- 拍照 ---------- */
  function takePhoto(S) {
    const m = C.MODES[S.mode], ratio = S.lay.ratio, ow = 1200, oh = Math.round(1200 * ratio);
    const flash = S.flash === 'on' || (S.flash === 'auto' && S.ev <= -0.5 && !S.front);
    const go = () => {
      const c = render(S, ow, oh, flash ? { ev: S.ev + 0.3 } : null);
      const data = c.toDataURL('image/jpeg', 0.86);
      blink(S); NS.haptic(10);
      if (!S.fs) return;
      L().add(S.fs, data, { mime: 'image/jpeg', w: 3024, h: Math.round(3024 * ratio), live: S.live && m.id === 'photo' ? 1 : 0, portrait: m.id === 'portrait' ? 1 : 0, selfie: S.front ? 1 : 0, cam: lens(S), filter: S.filter ? C.FILTERS[S.filter][0] : '' });
      if (S.live && m.id === 'photo') S.pill('实况', true);
      fly(S, data);
    };
    if (flash) { const w = S.q('.cam-white'); w.classList.remove('on'); void w.offsetWidth; w.classList.add('on'); setTimeout(go, 140); }
    else go();
  }

  /* ---------- 全景：沿箭头扫过（取景平移），结束时合成一张宽幅照片 ---------- */
  function pano(S) {
    if (S.panoRun) { S.panoRun.finish(); return; }
    const band = S.q('.cam-pano'), DUR = 3200, t0 = performance.now();
    S.busy = true; S.root.classList.add('cam-panning'); S.pan = -1;
    let raf = 0, done = false;
    const step = () => {
      const p = Math.min(1, (performance.now() - t0) / DUR);
      S.pan = -1 + p * 2;
      band.style.setProperty('--cam-p', p);
      if (p >= 1) { finish(); return; }
      raf = requestAnimationFrame(step);
    };
    function finish() {
      if (done) return; done = true; cancelAnimationFrame(raf);
      const p = (S.pan + 1) / 2;
      S.pan = 0; S.busy = false; S.panoRun = null; S.root.classList.remove('cam-panning'); band.style.setProperty('--cam-p', 0);
      if (p < 0.15) return;
      const c = render(S, 2400, Math.round(2400 / (2.2 + p)), { zoom: 0.5, panX: 0 });
      const data = c.toDataURL('image/jpeg', 0.86);
      blink(S); NS.haptic(10);
      if (S.fs) { L().add(S.fs, data, { mime: 'image/jpeg', w: Math.round(3024 * (2.2 + p)), h: 3024, pano: 1, cam: '主摄 — 24 mm ƒ1.78' }); fly(S, data); }
    }
    S.panoRun = { finish };
    raf = requestAnimationFrame(step);
  }

  /* ---------- 录像：canvas.captureStream + MediaRecorder → WebM ---------- */
  C.startRecording = function (S) {
    if (!S.cv.captureStream || !window.MediaRecorder) { S.pill('此浏览器不支持录制视频'); return; }
    const types = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'], type = types.find(t => MediaRecorder.isTypeSupported(t)) || '';
    let rec;
    try { rec = new MediaRecorder(S.cv.captureStream(30), type ? { mimeType: type, videoBitsPerSecond: 1600000 } : { videoBitsPerSecond: 1600000 }); } catch (e) { S.pill('无法开始录制'); return; }
    const chunks = [], m = C.MODES[S.mode];
    rec.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
    const R = S.rec = { rec, chunks, t0: performance.now(), mode: m.id };
    rec.onstop = () => {
      const dur = (performance.now() - R.t0) / 1000;
      const pc = document.createElement('canvas'), pw = 240, ph = Math.round(240 * S.lay.ratio);
      pc.width = pw; pc.height = ph; pc.getContext('2d').drawImage(S.cv, 0, 0, pw, ph);
      const poster = pc.toDataURL('image/jpeg', 0.7);
      if (dur < 0.6 || !chunks.length || !S.fs) return;
      const fr = new FileReader();
      fr.onload = () => {
        L().add(S.fs, fr.result, { mime: 'video/webm', w: 1080, h: 1920, dur: Math.max(1, Math.round(R.mode === 'slomo' ? dur * 4 : R.mode === 'timelapse' ? dur / 4 : dur)), slomo: R.mode === 'slomo' ? 1 : 0, timelapse: R.mode === 'timelapse' ? 1 : 0, poster, cam: lens(S), selfie: S.front ? 1 : 0, tags: [] });
        if (S.visible) fly(S, poster);
      };
      fr.readAsDataURL(new Blob(chunks, { type: 'video/webm' }));
    };
    rec.start(500);
    S.root.classList.add('cam-recording');
    const lab = U.q('.cam-rec span', S.root);
    R.iv = setInterval(() => {
      const s = Math.floor((performance.now() - R.t0) / 1000);
      lab.textContent = U.pad(Math.floor(s / 3600)) + ':' + U.pad(Math.floor(s / 60) % 60) + ':' + U.pad(s % 60);
      if (s >= 60) C.stopRecording(S);
    }, 250);
    NS.haptic(12);
  };
  C.stopRecording = function (S) {
    const R = S.rec;
    if (!R) return;
    S.rec = null; clearInterval(R.iv);
    S.root.classList.remove('cam-recording');
    U.q('.cam-rec span', S.root).textContent = '00:00:00';
    try { R.rec.stop(); } catch (e) {}
    NS.haptic(8);
  };

  /* ---------- 快门 ---------- */
  C.shutter = function (S) {
    const m = C.MODES[S.mode];
    if (S.busy && !S.panoRun) { if (S.timer) S.cancelCount = true; return; }
    if (m.video) { if (S.rec) C.stopRecording(S); else C.startRecording(S); return; }
    if (m.id === 'pano') { pano(S); return; }
    if (S.timer) countdown(S, S.timer, () => takePhoto(S)); else takePhoto(S);
  };

  /* ---------- 应用定义 ---------- */
  NS.defineApp({
    id: 'camera', name: '相机', icon: 'camera', category: 'photo', statusBar: 'light', bg: '#000',
    shortcuts: [{ title: '自拍', icon: 'person-crop-circle-fill', action: 'selfie' }, { title: '录制视频', icon: 'video-fill', action: 'video' }, { title: '拍照', icon: 'camera-fill', action: 'photo' }, { title: '人像', icon: 'ph-cube', action: 'portrait' }],
    render(view, api) {
      const S = C.mount(view, api);
      const act = a => {
        const idx = { video: 2, photo: 3, portrait: 4, selfie: 3 }[a];
        if (idx == null) return;
        S.setMode(idx, true);
        if ((a === 'selfie') !== S.front) U.q('.cam-flip', S.root).click();
      };
      return {
        onShow(p) { S.show(); if (p && p.action) act(p.action); },
        onHide() { S.hide(); },
        onAction(a) { act(a); },
        onTerminate() { S.hide(); if (S.offFs) S.offFs(); }
      };
    }
  });
})();
