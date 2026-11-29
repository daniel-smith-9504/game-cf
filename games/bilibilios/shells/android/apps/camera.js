/* ===========================================================
   Android · 相机（模拟取景 / getUserMedia / 拍照存入 DCIM / 录像 / 模式切换 / 二维码）
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.android;
  const { h, q, qa, esc, clamp, fmtDate, pad } = OSSim.u;
  const MODES = [['night', '夜视'], ['portrait', '人像'], ['photo', '拍照'], ['video', '视频'], ['pano', '全景']];

  NS.defineApp({
    id: 'camera', name: '相机', py: 'xiangji', icon: 'camera', small: 'photo_camera.f',
    shortcuts: [{ label: '自拍', icon: 'cameraswitch', args: { front: 1 } }, { label: '录像', icon: 'videocam', args: { mode: 'video' } }],
    render(view, api, args) {
      const { sys, ic } = api;
      api.statusBar('light');
      let mode = 'photo', front = false, flash = 'auto', zoom = 1, grid = false, timer = 0, stream = null, rec = null, special = null;
      view.innerHTML = '<div class="cam"><div class="cm-top"><button class="cm-ib rp" data-x="set">' + ic('settings') + '</button><button class="cm-ib rp" data-x="flash"></button></div>' +
        '<div class="cm-vf"><canvas></canvas><video playsinline muted></video><div class="cm-grid"></div><div class="cm-sim">模拟取景</div><div class="cm-rec"></div><div class="cm-focus"></div><div class="cm-qr"><i></i><span>将二维码置于取景框内</span></div>' +
        '<div class="cm-zoom">' + [.5, 1, 2, 5].map(z => '<button class="cz rp" data-z="' + z + '">' + (z === 1 ? '1x' : z) + '</button>').join('') + '</div><div class="cm-flashfx"></div><div class="cm-count"></div></div>' +
        '<div class="cm-modes"><div class="cmm-in">' + MODES.map(m => '<button class="cmm rp" data-m="' + m[0] + '">' + m[1] + '</button>').join('') + '</div></div>' +
        '<div class="cm-bot"><button class="cm-thumb rp" data-x="gallery"></button><button class="cm-shutter" data-x="shoot"><i></i></button><button class="cm-sw rp" data-x="switch">' + ic('cameraswitch') + '</button></div></div>';
      const vf = q('.cm-vf', view), cv = q('canvas', vf), vid = q('video', vf), g = cv.getContext('2d');
      const W = 600, H = 800; cv.width = W; cv.height = H;

      /* 模拟场景：用照片生成器渲染后做缓慢平移 + 手持抖动 */
      const scenes = {};
      function scene(i) {
        if (scenes[i]) return scenes[i];
        const c = document.createElement('canvas'); c.width = 900; c.height = 1200;
        api.art.SCENES[i % api.art.SCENES.length].draw(c.getContext('2d'), 900, 1200);
        return (scenes[i] = c);
      }
      let t0 = performance.now(), raf = 0, live = true;
      function frame(now) {
        if (!live) return;
        const t = (now - t0) / 1000;
        const src = stream && vid.readyState >= 2 ? vid : null;
        if (src) {
          const vw = vid.videoWidth, vh = vid.videoHeight, r = Math.max(W / vw, H / vh) * zoom;
          g.save(); if (front) { g.translate(W, 0); g.scale(-1, 1); }
          g.drawImage(vid, (W - vw * r) / 2, (H - vh * r) / 2, vw * r, vh * r); g.restore();
        } else {
          const s = scene(front ? 4 : mode === 'night' ? 6 : 1);
          const z = zoom * 1.12, sw = 900 / z, sh = 1200 / z;
          const sx = (900 - sw) / 2 + Math.sin(t * .7) * 6 + Math.sin(t * 2.3) * 2, sy = (1200 - sh) / 2 + Math.cos(t * .9) * 5 + Math.sin(t * 3.1) * 1.5;
          g.drawImage(s, clamp(sx, 0, 900 - sw), clamp(sy, 0, 1200 - sh), sw, sh, 0, 0, W, H);
          if (mode === 'night') { g.fillStyle = 'rgba(10,15,40,.25)'; g.fillRect(0, 0, W, H); }
          if (mode === 'portrait') { const gr = g.createRadialGradient(W / 2, H * .45, 120, W / 2, H * .45, 420); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.35)'); g.fillStyle = gr; g.fillRect(0, 0, W, H); }
          // 噪点
          g.fillStyle = 'rgba(255,255,255,.035)'; for (let k = 0; k < 120; k++) g.fillRect(Math.random() * W, Math.random() * H, 2, 2);
        }
        raf = requestAnimationFrame(frame);
      }
      raf = requestAnimationFrame(frame);
      async function startStream() {
        stopStream();
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || /HeadlessChrome/.test(navigator.userAgent)) { q('.cm-sim', vf).classList.add('on'); return; }
        try {
          stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: front ? 'user' : 'environment', width: { ideal: 1280 } }, audio: false });
          vid.srcObject = stream; await vid.play().catch(() => {});
          q('.cm-sim', vf).classList.remove('on');
        } catch (e) { stream = null; q('.cm-sim', vf).classList.add('on'); }
      }
      function stopStream() { if (stream) { stream.getTracks().forEach(t => t.stop()); stream = null; } }
      startStream();
      api.on('pause', () => { live = false; cancelAnimationFrame(raf); stopStream(); stopRec(); });
      api.on('resume', () => { if (!live) { live = true; raf = requestAnimationFrame(frame); startStream(); } api.statusBar('light'); });
      api.on('destroy', () => { live = false; cancelAnimationFrame(raf); stopStream(); });

      function drawUi() {
        qa('.cmm', view).forEach(b => b.classList.toggle('on', b.dataset.m === mode));
        const on = q('.cmm.on', view), inn = q('.cmm-in', view);
        if (on) inn.style.transform = 'translateX(' + (view.offsetWidth / 2 - on.offsetLeft - on.offsetWidth / 2) + 'px)';
        qa('.cz', view).forEach(b => b.classList.toggle('on', +b.dataset.z === zoom));
        q('[data-x="flash"]', view).innerHTML = ic(flash === 'auto' ? 'flash_auto' : flash === 'on' ? 'flash_on' : 'flash_off');
        q('.cam', view).classList.toggle('video', mode === 'video');
        q('.cm-grid', view).classList.toggle('on', grid);
        q('.cm-qr', view).classList.toggle('on', special === 'qr' || special === 'lens');
        q('.cm-qr span', view).textContent = special === 'lens' ? '点按快门即可搜索画面中的内容' : '将二维码置于取景框内';
      }
      function thumb() {
        let last = null;
        try { sys.fs.list('/storage/emulated/0/DCIM/Camera').forEach(f => { if (!last || f.mtime > last.mtime) last = f; }); } catch (e) {}
        const tb = q('.cm-thumb', view);
        if (last) { const d = sys.fs.read(last.path); tb.style.backgroundImage = /^data:image/.test(d) ? 'url("' + d + '")' : ''; tb.dataset.path = last.path; }
        return last;
      }
      thumb(); drawUi();
      requestAnimationFrame(drawUi);

      function capture() {
        const c = document.createElement('canvas'); c.width = 720; c.height = 960;
        c.getContext('2d').drawImage(cv, 0, 0, 720, 960);
        return c.toDataURL('image/jpeg', .86);
      }
      function shoot() {
        if (special === 'lens') { api.toast('正在识别画面…'); setTimeout(() => sys.openApp('browser', { args: { q: '识图结果：风景' }, from: null }), 900); return; }
        if (mode === 'video') return rec ? stopRec() : startRec();
        if (mode === 'pano') { api.toast('请缓慢移动手机来拍摄全景（模拟）'); }
        const go = () => {
          const fx = q('.cm-flashfx', vf); fx.classList.remove('on'); void fx.offsetWidth; fx.classList.add('on');
          const url = capture();
          const name = 'PXL_' + fmtDate(new Date(), 'YYYYMMDD_HHmmss') + pad(new Date().getMilliseconds(), 3) + (mode === 'night' ? '.NIGHT' : mode === 'portrait' ? '.PORTRAIT' : '') + '.jpg';
          try { sys.fs.write('/storage/emulated/0/DCIM/Camera/' + name, url, { parents: true, mime: 'image/jpeg' }); } catch (e) {}
          const tb = q('.cm-thumb', view); tb.style.backgroundImage = 'url("' + url + '")'; tb.dataset.path = '/storage/emulated/0/DCIM/Camera/' + name;
          tb.animate([{ transform: 'scale(.6)' }, { transform: 'scale(1.12)' }, { transform: 'none' }], { duration: 380 });
          if (mode === 'night') api.toast('夜视：请保持手机稳定');
        };
        if (timer) {
          let n = timer; const ce = q('.cm-count', vf); ce.textContent = n; ce.classList.add('on');
          const it = setInterval(() => { n--; if (n <= 0) { clearInterval(it); ce.classList.remove('on'); go(); } else ce.textContent = n; }, 1000);
        } else go();
      }
      function startRec() {
        const t = Date.now(); const re = q('.cm-rec', vf);
        re.classList.add('on'); q('.cam', view).classList.add('recording');
        rec = { t, poster: capture(), it: setInterval(() => { const s = Math.floor((Date.now() - t) / 1000); re.textContent = pad(Math.floor(s / 60)) + ':' + pad(s % 60); }, 250) };
        re.textContent = '00:00';
      }
      function stopRec() {
        if (!rec) return;
        clearInterval(rec.it); const dur = Math.round((Date.now() - rec.t) / 1000);
        q('.cm-rec', vf).classList.remove('on'); q('.cam', view).classList.remove('recording');
        const name = 'PXL_' + fmtDate(new Date(), 'YYYYMMDD_HHmmss') + '.mp4';
        try { sys.fs.write('/storage/emulated/0/DCIM/Camera/' + name, rec.poster, { parents: true, mime: 'video/mp4' }); } catch (e) {}
        api.toast('视频已保存（' + dur + ' 秒，模拟）');
        rec = null; thumb();
      }

      view.addEventListener('click', e => {
        const m = e.target.closest('.cmm'); if (m) { mode = m.dataset.m; special = null; stopRec(); drawUi(); return; }
        const z = e.target.closest('.cz'); if (z) { zoom = +z.dataset.z; drawUi(); return; }
        const x = e.target.closest('[data-x]');
        if (x) {
          const k = x.dataset.x;
          if (k === 'shoot') { x.animate([{ transform: 'scale(1)' }, { transform: 'scale(.88)' }, { transform: 'scale(1)' }], { duration: 220 }); shoot(); }
          else if (k === 'switch') { front = !front; x.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(180deg)' }], { duration: 350 }); vf.animate([{ filter: 'blur(0)' }, { filter: 'blur(12px)' }, { filter: 'blur(0)' }], { duration: 450 }); startStream(); }
          else if (k === 'flash') { flash = flash === 'auto' ? 'on' : flash === 'on' ? 'off' : 'auto'; drawUi(); api.toast('闪光灯：' + ({ auto: '自动', on: '开启', off: '关闭' })[flash]); }
          else if (k === 'gallery') { const p = x.dataset.path; if (p) sys.openApp('photos', { args: { open: p }, from: null }); }
          else if (k === 'set') settings();
          return;
        }
        if (e.target === cv || e.target.closest('.cm-vf')) {
          const r = vf.getBoundingClientRect(), sc = r.width / vf.offsetWidth;
          const f = q('.cm-focus', vf); f.style.left = (e.clientX - r.left) / sc + 'px'; f.style.top = (e.clientY - r.top) / sc + 'px';
          f.classList.remove('on'); void f.offsetWidth; f.classList.add('on');
        }
      });
      // 左右滑动切换模式
      let sx = null;
      q('.cm-modes', view).addEventListener('pointerdown', e => { sx = e.clientX; });
      q('.cm-modes', view).addEventListener('pointerup', e => {
        if (sx == null) return; const dx = e.clientX - sx; sx = null;
        if (Math.abs(dx) < 30) return;
        const i = MODES.findIndex(m => m[0] === mode); const n = clamp(i + (dx < 0 ? 1 : -1), 0, MODES.length - 1);
        mode = MODES[n][0]; drawUi();
      });
      function settings() {
        const box = h('<div class="cm-set"><div class="cs-r"><span>' + ic('timer', 's20') + '计时器</span><div class="cs-o" data-k="timer">' + [[0, '关闭'], [3, '3 秒'], [10, '10 秒']].map(o => '<button class="m-chip rp' + (timer === o[0] ? ' sel' : '') + '" data-v="' + o[0] + '">' + o[1] + '</button>').join('') + '</div></div>' +
          '<div class="cs-r"><span>' + ic('grid_on', 's20') + '网格线</span><div class="cs-o" data-k="grid">' + [[0, '无'], [1, '3x3']].map(o => '<button class="m-chip rp' + (+grid === o[0] ? ' sel' : '') + '" data-v="' + o[0] + '">' + o[1] + '</button>').join('') + '</div></div>' +
          '<div class="cs-r"><span>' + ic('hdr_auto', 's20') + 'HDR+</span><div class="cs-o"><button class="m-chip sel">自动</button></div></div></div>');
        const sh = api.sheet(box);
        box.addEventListener('click', e => {
          const b = e.target.closest('[data-v]'); if (!b) return;
          const k = b.parentNode.dataset.k, v = +b.dataset.v;
          if (k === 'timer') timer = v; else if (k === 'grid') grid = !!v;
          qa('.m-chip', b.parentNode).forEach(c => c.classList.toggle('sel', c === b)); drawUi();
        });
      }
      function handle(a) {
        if (!a) return;
        if (a.front) { front = true; startStream(); }
        if (a.mode === 'video') { mode = 'video'; special = null; }
        if (a.mode === 'qr' || a.mode === 'lens') { special = a.mode; mode = 'photo'; const un = api.onBack(() => { un(); special = null; drawUi(); }); if (a.mode === 'qr') setTimeout(() => { if (special === 'qr') api.snack('未检测到二维码，请对准后再试'); }, 3500); }
        drawUi();
      }
      handle(args);
      api.on('args', handle);
    }
  });
})();
