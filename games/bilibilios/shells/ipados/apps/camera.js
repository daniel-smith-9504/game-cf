/* iPadOS · 相机：canvas 自绘取景（场景漂移）/ 可选真实摄像头；照片、人像（景深）、方形、视频（MediaRecorder）；闪光灯/定时器/网格/HDR/滤镜/缩放 */
(function () {
  'use strict';
  const NS = OSSim.ns.ipados;
  const U = OSSim.u;
  const esc = U.esc;
  const sf = (n, s, c, w) => NS.sf(n, { size: s || 22, color: c, weight: w });
  const REAR = ['city', 'peaks', 'sea', 'dunes', 'clouds', 'flower', 'forest', 'autumn', 'coffee', 'lavender', 'blossom', 'lighthouse'];
  const FRONT = ['bokeh', 'abstract', 'catWindow'];
  const FILTERS = [['原图', ''], ['鲜明', 'saturate(1.3) contrast(1.1)'], ['暖色', 'sepia(.25) saturate(1.2) brightness(1.03)'], ['冷色', 'hue-rotate(-16deg) saturate(1.15)'], ['黑白', 'grayscale(1) contrast(1.15)'], ['复古', 'sepia(.55) contrast(.95) saturate(1.15)'], ['戏剧', 'contrast(1.35) saturate(.85) brightness(.95)']];
  const MODES = [['video', '视频'], ['photo', '照片'], ['portrait', '人像'], ['square', '方形']];
  const sceneCache = {};

  function loadScene(name, seed, cb) {
    const key = name + seed;
    if (sceneCache[key]) return cb(sceneCache[key]);
    try {
      const svg = NS.photoGen.make({ scene: name, seed: seed, o: 'l', px: 1 });
      const im = new Image();
      im.onload = () => { const c = document.createElement('canvas'); c.width = 1600; c.height = 1200; c.getContext('2d').drawImage(im, 0, 0, 1600, 1200); sceneCache[key] = c; cb(c); };
      im.onerror = () => cb(null);
      im.src = U.svgUrl(svg);
    } catch (e) { cb(null); }
  }

  NS.defineApp({
    id: 'camera', name: '相机', category: '实用工具', statusBar: 'light', bg: '#000',
    render(view, api) {
      const sys = api.sys, store = api.store;
      const S = { mode: store.get('mode', 'photo'), front: false, zoom: 1, flash: store.get('flash', 'off'), timer: store.get('timer', 0), grid: store.get('grid', false), hdr: store.get('hdr', false),
        flt: store.get('flt', 0), fnum: store.get('fnum', 4.5), sceneI: 0, focus: { x: .5, y: .5 }, real: false, rec: null, count: 0, ev: 0 };
      let bm = null, raf = 0, running = false, lastT = 0, stream = null, vidEl = null, cdTimer = null, flashT = 0;
      const canRec = typeof MediaRecorder !== 'undefined' && !!HTMLCanvasElement.prototype.captureStream;
      if (S.mode === 'video' && !canRec) S.mode = 'photo';

      view.innerHTML = '<div class="cam"><div class="cam-vf"><div class="cam-frame"><canvas></canvas><div class="cam-grid"><i></i><i></i><i></i><i></i></div><div class="cam-focus"></div><div class="cam-flash"></div><div class="cam-cd"></div><div class="cam-rec"><b></b><span>00:00</span></div><div class="cam-badge"></div></div>' +
        '<div class="cam-top"></div><div class="cam-zoom"></div></div>' +
        '<div class="cam-ctl"><div class="cam-modes"></div><div class="cam-row"><button class="cam-thumb" title="最近的照片"></button><button class="cam-shut" title="快门"><i></i></button><button class="cam-flip" title="切换摄像头">' + sf('camera-rotate', 26, '#fff', 1.7) + '</button></div></div></div>';
      const root = U.q('.cam', view), vf = U.q('.cam-vf', view), frame = U.q('.cam-frame', view), cv = U.q('canvas', view), g = cv.getContext('2d');
      const top = U.q('.cam-top', view), zoomEl = U.q('.cam-zoom', view), modesEl = U.q('.cam-modes', view), thumb = U.q('.cam-thumb', view), shut = U.q('.cam-shut', view);
      const focusEl = U.q('.cam-focus', view), flashEl = U.q('.cam-flash', view), cdEl = U.q('.cam-cd', view), recEl = U.q('.cam-rec', view), badge = U.q('.cam-badge', view), gridEl = U.q('.cam-grid', view);
      const tmp = document.createElement('canvas'), tg = tmp.getContext('2d');

      /* ---------- 版面 ---------- */
      let land = true;
      function layout() {
        const W = view.clientWidth || 1000, H = view.clientHeight || 800;
        land = W > H;
        root.classList.toggle('land', land);
        root.classList.toggle('narrow', Math.min(W, H) < 520);
        const portraitFrame = !land, sq = S.mode === 'square';
        const ar = sq ? 1 : portraitFrame ? 3 / 4 : 4 / 3;
        const cw = sq ? 960 : portraitFrame ? 960 : 1280, ch = sq ? 960 : portraitFrame ? 1280 : 960;
        if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; tmp.width = cw; tmp.height = ch; }
        const vw = vf.clientWidth, vh = vf.clientHeight;
        let fw = vw, fh = vw / ar;
        if (fh > vh) { fh = vh; fw = vh * ar; }
        frame.style.width = Math.round(fw) + 'px'; frame.style.height = Math.round(fh) + 'px';
      }
      /* ---------- 画面 ---------- */
      function pickScene() {
        const list = S.front ? FRONT : REAR, name = list[S.sceneI % list.length];
        bm = null; loadScene(name, S.sceneI * 13 + 5, c => { bm = c; });
      }
      function filt() {
        let f = FILTERS[S.flt][1];
        if (S.hdr) f += ' contrast(1.08) saturate(1.12) brightness(1.03)';
        if (S.flash === 'on') f += ' brightness(1.04)';
        return f.trim() || 'none';
      }
      function paintScene(c, t, extra) {
        const w = c.canvas.width, h = c.canvas.height;
        c.save(); c.filter = ((extra ? extra + ' ' : '') + filt()).trim() || 'none';
        if (S.real && vidEl && vidEl.readyState >= 2) {
          const vw = vidEl.videoWidth || 640, vh = vidEl.videoHeight || 480, s = Math.max(w / vw, h / vh) * S.zoom;
          if (S.front) { c.translate(w, 0); c.scale(-1, 1); }
          c.drawImage(vidEl, (w - vw * s) / 2, (h - vh * s) / 2, vw * s, vh * s);
        } else if (bm) {
          const s = Math.max(w / bm.width, h / bm.height) * S.zoom * 1.14, dx = Math.sin(t / 3100) * bm.width * 0.018 * S.zoom + Math.sin(t / 770) * 1.2, dy = Math.cos(t / 2300) * bm.height * 0.014 * S.zoom + Math.cos(t / 610) * 1.2;
          if (S.front) { c.translate(w, 0); c.scale(-1, 1); }
          c.drawImage(bm, (w - bm.width * s) / 2 + dx * s, (h - bm.height * s) / 2 + dy * s, bm.width * s, bm.height * s);
        } else { c.fillStyle = '#222'; c.fillRect(0, 0, w, h); }
        c.restore();
        if (S.front && !S.real) { /* 自拍剪影 */
          const sw = Math.sin(t / 1400) * 6, cx = w / 2 + sw, by = h * 1.02, hr = Math.min(w, h) * 0.13;
          c.save(); c.filter = 'blur(0.6px)';
          const gr = c.createLinearGradient(0, h * 0.4, 0, h); gr.addColorStop(0, '#3b3a45'); gr.addColorStop(1, '#17161d');
          c.fillStyle = gr; c.beginPath(); c.ellipse(cx, by, Math.min(w, h) * 0.34, Math.min(w, h) * 0.3, 0, Math.PI, 0); c.fill();
          c.fillStyle = '#d8a98a'; c.beginPath(); c.ellipse(cx, h * 0.5, hr * 0.92, hr * 1.12, 0, 0, 7); c.fill();
          c.fillStyle = '#2a1d17'; c.beginPath(); c.ellipse(cx, h * 0.5 - hr * 0.35, hr * 0.98, hr * 0.85, 0, Math.PI, 0); c.fill();
          c.fillStyle = '#d8a98a'; c.fillRect(cx - hr * 0.3, h * 0.5 + hr * 0.8, hr * 0.6, hr * 0.5);
          c.restore();
        }
      }
      function draw(t) {
        const w = cv.width, h = cv.height;
        if (S.mode === 'portrait') {
          const r = Math.max(3, 18 - S.fnum * 1.6);
          paintScene(g, t, 'blur(' + r + 'px)');
          tg.save(); tg.setTransform(1, 0, 0, 1, 0, 0); tg.globalCompositeOperation = 'source-over'; tg.clearRect(0, 0, w, h); tg.restore();
          paintScene(tg, t);
          const fx = S.focus.x * w, fy = S.focus.y * h, m = Math.min(w, h);
          tg.save(); tg.globalCompositeOperation = 'destination-in';
          const rg = tg.createRadialGradient(fx, fy, m * 0.16, fx, fy, m * 0.36); rg.addColorStop(0, 'rgba(0,0,0,1)'); rg.addColorStop(1, 'rgba(0,0,0,0)');
          tg.fillStyle = rg; tg.fillRect(0, 0, w, h); tg.restore();
          g.drawImage(tmp, 0, 0);
        } else paintScene(g, t);
        g.save(); const k = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.4, w / 2, h / 2, Math.max(w, h) * 0.75); k.addColorStop(0, 'rgba(0,0,0,0)'); k.addColorStop(1, 'rgba(0,0,0,.28)'); g.fillStyle = k; g.fillRect(0, 0, w, h); g.restore();
      }
      function loop(ts) {
        if (!running) return;
        raf = requestAnimationFrame(loop);
        if (ts - lastT < 33) return;
        lastT = ts; draw(ts);
      }
      function start() { if (running) return; running = true; layout(); raf = requestAnimationFrame(loop); }
      function stop() { if (S.rec) return; running = false; cancelAnimationFrame(raf); }

      /* ---------- 控件 ---------- */
      const FL = { off: ['关', 'bolt-slash'], on: ['开', 'bolt'], auto: ['自动', 'bolt'] };
      function paintTop() {
        const b = (a, ic, label, on) => '<button class="ct' + (on ? ' on' : '') + '" data-a="' + a + '">' + sf(ic, 22, null, 1.8) + (label ? '<span>' + label + '</span>' : '') + '</button>';
        top.innerHTML = b('flash', FL[S.flash][1], S.flash === 'auto' ? 'A' : S.flash === 'on' ? '开' : '', S.flash !== 'off') + b('timer', 'timer', S.timer ? S.timer + 's' : '', !!S.timer) +
          b('grid', 'square-grid-2x2', '', S.grid) + b('hdr', 'sun-max-fill', 'HDR', S.hdr) + b('filter', 'sparkles', S.flt ? FILTERS[S.flt][0] : '', !!S.flt) + b('more', 'ellipsis-circle', '', S.real);
        gridEl.style.display = S.grid ? '' : 'none';
        badge.innerHTML = S.mode === 'portrait' ? '<span>人像</span> <b>ƒ' + S.fnum + '</b>' : S.real ? '<span>真实摄像头</span>' : '';
        badge.style.display = badge.innerHTML ? '' : 'none';
      }
      U.on(top, 'click', '.ct', (e, el) => {
        const a = el.getAttribute('data-a');
        if (S.rec && a !== 'more') return;
        if (a === 'flash') api.ui.menu(el, ['auto', 'on', 'off'].map(k => ({ title: '闪光灯：' + FL[k][0], checked: S.flash === k, onTap() { S.flash = k; store.set('flash', k); paintTop(); } })), {});
        else if (a === 'timer') api.ui.menu(el, [[0, '定时器：关'], [3, '3 秒'], [10, '10 秒']].map(x => ({ title: x[1], checked: S.timer === x[0], onTap() { S.timer = x[0]; store.set('timer', x[0]); paintTop(); } })), {});
        else if (a === 'grid') { S.grid = !S.grid; store.set('grid', S.grid); paintTop(); }
        else if (a === 'hdr') { S.hdr = !S.hdr; store.set('hdr', S.hdr); paintTop(); api.toast('HDR ' + (S.hdr ? '开' : '关')); }
        else if (a === 'filter') api.ui.menu(el, FILTERS.map((f, i) => ({ title: f[0], checked: S.flt === i, onTap() { S.flt = i; store.set('flt', i); paintTop(); } })), {});
        else if (a === 'more') {
          const m = [{ title: S.real ? '改用模拟取景器' : '使用真实摄像头', icon: 'camera-fill', onTap() { S.real ? stopReal(true) : startReal(); } }];
          if (S.mode === 'portrait') [1.4, 2.8, 4.5, 8, 16].forEach(f => m.push({ title: '景深 ƒ' + f, checked: S.fnum === f, onTap() { S.fnum = f; store.set('fnum', f); paintTop(); } }));
          m.push({ title: '切换场景', icon: 'arrow-triangle-2', disabled: S.real, onTap() { S.sceneI++; pickScene(); } });
          api.ui.menu(el, m, { align: 'right' });
        }
      });
      function paintZoom() {
        zoomEl.innerHTML = [1, 2].map(z => '<button data-z="' + z + '" class="' + (S.zoom === z ? 'on' : '') + '">' + (S.zoom === z ? z + '×' : z) + '</button>').join('');
      }
      U.on(zoomEl, 'click', '[data-z]', (e, b) => { S.zoom = +b.getAttribute('data-z'); paintZoom(); });
      frame.addEventListener('wheel', e => { e.preventDefault(); S.zoom = Math.max(1, Math.min(4, +(S.zoom * (e.deltaY < 0 ? 1.1 : 0.91)).toFixed(2))); paintZoom(); }, { passive: false });
      function paintModes() {
        modesEl.innerHTML = MODES.filter(m => m[0] !== 'video' || canRec).map(m => '<button data-m="' + m[0] + '" class="' + (S.mode === m[0] ? 'on' : '') + '">' + m[1] + '</button>').join('');
        root.classList.toggle('is-video', S.mode === 'video');
      }
      U.on(modesEl, 'click', '[data-m]', (e, b) => { if (S.rec) return; setMode(b.getAttribute('data-m')); });
      function setMode(m) { S.mode = m; store.set('mode', m); paintModes(); paintTop(); layout(); }
      frame.addEventListener('pointerdown', e => {
        const r = frame.getBoundingClientRect();
        S.focus.x = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)); S.focus.y = Math.max(0, Math.min(1, (e.clientY - r.top) / r.height));
        focusEl.style.left = S.focus.x * 100 + '%'; focusEl.style.top = S.focus.y * 100 + '%';
        focusEl.classList.remove('go'); void focusEl.offsetWidth; focusEl.classList.add('go');
      });
      U.q('.cam-flip', view).addEventListener('click', () => {
        if (S.rec) return;
        S.front = !S.front; S.sceneI++; pickScene();
        frame.animate([{ filter: 'blur(14px)', opacity: .5 }, { filter: 'none', opacity: 1 }], { duration: 380 });
        if (S.real) { stopReal(false); startReal(); }
      });

      /* ---------- 最近一张 ---------- */
      function refreshThumb() {
        const fs = api.fs; if (!fs) return;
        let list = []; try { list = NS.photoLib.list(fs); } catch (e) {}
        const last = list[list.length - 1];
        thumb.style.backgroundImage = last ? 'url(' + NS.photoLib.url(fs, last) + ')' : '';
        thumb.classList.toggle('empty', !last);
      }
      thumb.addEventListener('click', () => api.open('photos', { last: 1 }));

      /* ---------- 拍照 ---------- */
      function doFlash(long) {
        flashEl.style.transition = 'none'; flashEl.style.opacity = long ? '1' : '.85'; void flashEl.offsetWidth;
        flashEl.style.transition = 'opacity ' + (long ? '.7' : '.25') + 's'; flashEl.style.opacity = '0';
      }
      function savePhoto() {
        const fs = api.fs; if (!fs) { api.toast('存储尚未就绪'); return; }
        draw(performance.now());
        const useFlash = S.flash === 'on' || (S.flash === 'auto' && S.sceneI % 2 === 1);
        sys.beep('shutter'); doFlash(useFlash);
        let data = '';
        try { data = cv.toDataURL('image/jpeg', 0.92); } catch (e) { api.toast('无法保存照片'); return; }
        const tags = []; if (S.hdr) tags.push('HDR'); if (S.mode === 'portrait') tags.push('人像'); if (S.front) tags.push('自拍');
        const name = NS.photoLib.add(fs, data, { mime: 'image/jpeg', w: cv.width, h: cv.height, kind: S.mode, portrait: S.mode === 'portrait', selfie: S.front, tags,
          cam: (S.front ? '前置摄像头 — 12 mm ƒ2.4' : S.zoom >= 2 ? '长焦 — 48 mm ƒ2.8' : '主摄 — 24 mm ƒ1.78') + (S.mode === 'portrait' ? ' · 景深 ƒ' + S.fnum : '') });
        refreshThumb();
        thumb.animate([{ transform: 'scale(1.35)' }, { transform: 'scale(1)' }], { duration: 320, easing: 'cubic-bezier(.2,.8,.2,1)' });
        return name;
      }
      function cancelCount() { if (cdTimer) { clearInterval(cdTimer); cdTimer = null; } S.count = 0; cdEl.textContent = ''; cdEl.classList.remove('on'); root.classList.remove('counting'); }
      function shoot() {
        if (S.mode === 'video') return toggleRec();
        if (S.count) { cancelCount(); return; }
        if (!S.timer) { savePhoto(); return; }
        S.count = S.timer; root.classList.add('counting');
        const tick = () => { cdEl.textContent = S.count; cdEl.classList.add('on'); cdEl.classList.remove('pop'); void cdEl.offsetWidth; cdEl.classList.add('pop'); sys.beep('click'); };
        tick();
        cdTimer = setInterval(() => { S.count--; if (S.count <= 0) { cancelCount(); savePhoto(); } else tick(); }, 1000);
      }
      shut.addEventListener('click', shoot);
      api.cleanup(() => cancelCount());

      /* ---------- 视频 ---------- */
      function toggleRec() {
        const fs = api.fs; if (!fs) return;
        if (S.rec) { S.rec.stopRequested = true; try { S.rec.mr.stop(); } catch (e) {} return; }
        let mr;
        try {
          const types = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
          const mime = types.find(t => MediaRecorder.isTypeSupported(t));
          mr = new MediaRecorder(cv.captureStream(30), mime ? { mimeType: mime, videoBitsPerSecond: 2500000 } : undefined);
        } catch (e) { api.toast('此环境不支持录制视频'); return; }
        const rec = S.rec = { mr, chunks: [], t0: Date.now(), timer: null };
        mr.ondataavailable = e => { if (e.data && e.data.size) rec.chunks.push(e.data); };
        mr.onstop = () => {
          clearInterval(rec.timer); S.rec = null; root.classList.remove('recording'); recEl.classList.remove('on');
          const dur = (Date.now() - rec.t0) / 1000, blob = new Blob(rec.chunks, { type: 'video/webm' });
          sys.beep('click');
          if (!blob.size) { api.toast('录制失败'); return; }
          const fr = new FileReader();
          fr.onload = () => {
            try { NS.photoLib.add(fs, fr.result, { mime: 'video/webm', w: cv.width, h: cv.height, kind: 'video', dur, cam: '主摄 — 视频 30 fps' }); api.toast('视频已存入照片（' + Math.round(dur) + ' 秒）', { icon: 'checkmark-circle-fill' }); refreshThumb(); } catch (e) { api.toast('视频保存失败'); }
          };
          fr.readAsDataURL(blob);
          if (!api.isActive()) stop();
        };
        mr.start(500); sys.beep('click');
        root.classList.add('recording'); recEl.classList.add('on');
        const lab = U.q('span', recEl);
        rec.timer = setInterval(() => { const s = Math.floor((Date.now() - rec.t0) / 1000); lab.textContent = pad2(Math.floor(s / 60)) + ':' + pad2(s % 60); }, 250);
        lab.textContent = '00:00';
      }
      const pad2 = n => String(n).padStart(2, '0');

      /* ---------- 真实摄像头 ---------- */
      function startReal() {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { api.toast('此浏览器不支持摄像头', { icon: 'exclamation-circle-fill' }); return; }
        navigator.mediaDevices.getUserMedia({ video: { facingMode: S.front ? 'user' : 'environment', width: { ideal: 1280 } }, audio: false }).then(s => {
          stream = s;
          vidEl = vidEl || document.createElement('video'); vidEl.muted = true; vidEl.playsInline = true; vidEl.srcObject = s; vidEl.play().catch(() => {});
          S.real = true; paintTop(); api.toast('已切换为真实摄像头');
        }).catch(err => { S.real = false; stream = null; paintTop(); api.toast('无法使用摄像头：' + (err && err.name === 'NotAllowedError' ? '未授权' : '未找到设备') + '，已使用模拟取景器', { icon: 'exclamation-circle-fill' }); });
      }
      function stopReal(msg) {
        if (stream) { stream.getTracks().forEach(t => t.stop()); stream = null; }
        if (vidEl) vidEl.srcObject = null;
        S.real = false; paintTop(); if (msg) api.toast('已改用模拟取景器');
      }

      /* ---------- 启动 ---------- */
      pickScene(); paintTop(); paintZoom(); paintModes(); layout(); refreshThumb();
      if (typeof ResizeObserver === 'function') { const ro = new ResizeObserver(() => layout()); ro.observe(view); api.cleanup(() => ro.disconnect()); }
      api.cleanup(() => { running = false; cancelAnimationFrame(raf); if (S.rec) try { S.rec.mr.stop(); } catch (e) {} stopReal(false); });
      return {
        onShow(p) {
          if (p && p.front != null) { S.front = !!p.front; S.sceneI++; pickScene(); }
          if (p && p.mode && MODES.some(m => m[0] === p.mode)) setMode(p.mode);
          if (!api.fs) api.timeout(refreshThumb, 500);
          refreshThumb(); layout(); start();
        },
        onHide() { cancelCount(); if (!S.rec) { stop(); if (S.real) stopReal(false); } },
        onResize() { layout(); },
        onTerminate() {}
      };
    }
  });
})();
