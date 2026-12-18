/* ===========================================================
   ChromeOS · apps/camera.js —— 相机：照片 / 视频、倒计时、网格线、镜像、缩略图跳转图库
   有摄像头就用真实画面；没有摄像头（或被拒绝/关闭权限）时用自绘的动态画面，拍照/录像照样可用。
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.chromeos;
  const { h, q, qa, esc } = OSSim.u;
  const ic = (n, c) => NS.ic(n, c);

  NS.defineApp({
    id: 'camera', name: '相机', w: 880, h: 640, minW: 480, minH: 400, single: true, winCls: 'cr-dark-win', keywords: ['camera', 'xiangji', '拍照', '录像', '摄像头'],
    render(body, api) {
      const S = api.S; let mode = 'photo', stream = null, real = false, timer = 0, grid = false, mirror = true, rec = null, recT = 0, recI = null, dead = false, raf = 0, t0 = performance.now();
      body.classList.add('cr-camera');
      body.innerHTML = '<div class="cm-stage"><video class="cm-v" autoplay playsinline muted></video><canvas class="cm-c" width="1280" height="720"></canvas><div class="cm-grid" style="display:none"></div><div class="cm-cd"></div><div class="cm-rec" style="display:none"><i></i><span>00:00</span></div><div class="cm-msg"></div></div>' +
        '<div class="cm-bar"><div class="cm-l"><button class="cm-th" title="在图库中查看"></button></div><div class="cm-m"><button class="cm-md on" data-m="photo">' + ic('photo_camera') + '照片</button><button class="cm-md" data-m="video">' + ic('videocam') + '视频</button></div>' +
        '<button class="cm-shut" title="拍照"><i></i></button><div class="cm-r"><button class="cr-ib" data-a="timer" title="倒计时">' + ic('timer') + '</button><button class="cr-ib" data-a="grid" title="网格线">' + ic('grid_on') + '</button><button class="cr-ib on" data-a="mirror" title="镜像">' + ic('flip') + '</button></div></div>';
      const v = q('.cm-v', body), c = q('.cm-c', body), g = c.getContext('2d'), msg = q('.cm-msg', body), shut = q('.cm-shut', body), cd = q('.cm-cd', body);
      const camDir = () => (S.fs.isDir(S.paths.cam) ? S.paths.cam : S.paths.my);

      /* 自绘画面：缓慢移动的渐变 + 光斑 + 时间，像是相机的占位取景 */
      function draw(t) {
        if (dead) return; raf = requestAnimationFrame(draw);
        if (real && v.videoWidth) { if (c.width !== v.videoWidth) { c.width = v.videoWidth; c.height = v.videoHeight; } g.drawImage(v, 0, 0, c.width, c.height); return; }
        const W = c.width, H = c.height, k = (t - t0) / 1000;
        const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, 'hsl(' + (210 + Math.sin(k / 3) * 30) + ',55%,38%)'); gr.addColorStop(1, 'hsl(' + (280 + Math.cos(k / 4) * 30) + ',50%,28%)');
        g.fillStyle = gr; g.fillRect(0, 0, W, H);
        for (let i = 0; i < 6; i++) { const x = W * (0.5 + 0.38 * Math.sin(k * (0.3 + i * 0.11) + i)), y = H * (0.5 + 0.34 * Math.cos(k * (0.25 + i * 0.09) + i * 2)), r = 90 + i * 28; const rg = g.createRadialGradient(x, y, 0, x, y, r); rg.addColorStop(0, 'rgba(255,255,255,.28)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = rg; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
        g.fillStyle = 'rgba(255,255,255,.85)'; g.font = '300 ' + Math.round(H / 9) + 'px sans-serif'; g.textAlign = 'center'; g.fillText(OSSim.u.fmtDate(new Date(), 'HH:mm:ss'), W / 2, H / 2 + H / 28);
        g.font = Math.round(H / 32) + 'px sans-serif'; g.fillStyle = 'rgba(255,255,255,.6)'; g.fillText('模拟取景画面', W / 2, H / 2 + H / 7);
      }
      async function start() {
        if (!S.set.perm.camera) { msg.textContent = '摄像头权限已关闭（设置 → 隐私和安全）。当前显示模拟画面。'; msg.style.display = ''; return; }
        try { stream = await navigator.mediaDevices.getUserMedia({ video: { width: 1280, height: 720 }, audio: false }); } catch (e) { stream = null; }
        if (dead) { stream && stream.getTracks().forEach(t => t.stop()); return; }
        if (stream) { v.srcObject = stream; real = true; msg.style.display = 'none'; } else { msg.textContent = '未检测到摄像头，已切换为模拟画面。'; msg.style.display = ''; setTimeout(() => { msg.style.display = 'none'; }, 3500); }
        S.camActive = true; S.paintTray && S.paintTray();
      }
      function thumb() {
        const l = lastShot(); const b = q('.cm-th', body);
        b.style.backgroundImage = l && /^data:image/.test(l.d) ? 'url("' + l.d + '")' : ''; b.innerHTML = l && !/^data:image/.test(l.d) ? ic('movie') : '';
        b.style.visibility = l ? '' : 'hidden'; b._p = l && l.p;
      }
      function lastShot() { try { const a = S.fs.list(camDir()).filter(s => !s.isDir && /^(image|video)\//.test(s.mime || '')).sort((x, y) => y.mtime - x.mtime)[0]; return a ? { p: a.path, d: String(S.fs.read(a.path)) } : null; } catch (e) { return null; } }
      function flash() { const f = q('.cr-fx-flash', S.root); f.classList.remove('go'); void f.offsetWidth; f.classList.add('go'); }
      function snap() {
        const out = document.createElement('canvas'); out.width = c.width; out.height = c.height; const o = out.getContext('2d');
        if (mirror) { o.translate(c.width, 0); o.scale(-1, 1); } o.drawImage(c, 0, 0);
        const name = '照片 ' + OSSim.u.fmtDate(new Date(), 'YYYY-MM-DD HH.mm.ss') + '.jpg';
        S.fs.write(S.fs.join(S.fs.split(camDir()).concat(name)), out.toDataURL('image/jpeg', 0.9), { mime: 'image/jpeg' });
        flash(); S.sound('shutter'); thumb();
      }
      function countdown(done) { let n = timer; cd.style.display = ''; const tick = () => { if (dead) return; if (n <= 0) { cd.style.display = 'none'; done(); return; } cd.textContent = n--; setTimeout(tick, 1000); }; tick(); }
      function recStart() {
        const st = c.captureStream ? c.captureStream(30) : null; if (!st || typeof MediaRecorder === 'undefined') { NS.ui.alert('无法录像', '当前环境不支持录制视频。'); return; }
        const chunks = []; try { rec = new MediaRecorder(st, { mimeType: MediaRecorder.isTypeSupported('video/webm') ? 'video/webm' : '' }); } catch (e) { NS.ui.alert('无法录像', '录制器初始化失败。'); return; }
        rec.ondataavailable = e => e.data.size && chunks.push(e.data);
        rec.onstop = () => { const b = new Blob(chunks, { type: 'video/webm' }), r = new FileReader(); r.onload = () => { const name = '视频 ' + OSSim.u.fmtDate(new Date(), 'YYYY-MM-DD HH.mm.ss') + '.webm'; try { S.fs.write(S.fs.join(S.fs.split(camDir()).concat(name)), r.result, { mime: 'video/webm' }); S.toast('视频已保存', { icon: 'movie' }); } catch (e) { NS.ui.alert('保存失败', '视频太大，无法保存。'); } thumb(); }; r.readAsDataURL(b); };
        rec.start(500); recT = Date.now(); q('.cm-rec', body).style.display = ''; shut.classList.add('rec');
        recI = setInterval(() => { const s = Math.floor((Date.now() - recT) / 1000); q('.cm-rec span', body).textContent = '0' + Math.floor(s / 60) + ':' + (s % 60 < 10 ? '0' : '') + s % 60; if (s >= 30) recStop(); }, 300);
      }
      function recStop() { if (!rec) return; try { rec.stop(); } catch (e) {} rec = null; clearInterval(recI); q('.cm-rec', body).style.display = 'none'; shut.classList.remove('rec'); }
      shut.addEventListener('click', () => { if (mode === 'photo') { if (timer) countdown(snap); else snap(); } else if (rec) recStop(); else if (timer) countdown(recStart); else recStart(); });
      body.addEventListener('click', e => {
        const m = e.target.closest('.cm-md'); if (m) { if (rec) recStop(); mode = m.getAttribute('data-m'); qa('.cm-md', body).forEach(x => x.classList.toggle('on', x === m)); shut.classList.toggle('vid', mode === 'video'); return; }
        const b = e.target.closest('[data-a]'); if (b) { const a = b.getAttribute('data-a');
          if (a === 'timer') { timer = timer ? 0 : 3; b.classList.toggle('on', !!timer); S.toast(timer ? '倒计时 3 秒' : '倒计时已关闭'); }
          else if (a === 'grid') { grid = !grid; b.classList.toggle('on', grid); q('.cm-grid', body).style.display = grid ? '' : 'none'; }
          else if (a === 'mirror') { mirror = !mirror; b.classList.toggle('on', mirror); c.style.transform = mirror ? 'scaleX(-1)' : ''; } return; }
        if (e.target.closest('.cm-th')) { const p = q('.cm-th', body)._p; if (p) S.launch('gallery', { path: p }); }
      });
      c.style.transform = 'scaleX(-1)';
      api.onClose(() => { dead = true; cancelAnimationFrame(raf); recStop(); stream && stream.getTracks().forEach(t => t.stop()); S.camActive = false; S.paintTray && S.paintTray(); });
      thumb(); raf = requestAnimationFrame(draw); start();
    }
  });
})();
