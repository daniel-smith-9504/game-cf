/* ===========================================================
   Win7 · 屏幕保护程序：气泡 / 彩带 / 三维文字 / 空白；空闲超时自动启动，鼠标移动或按键退出
   同时处理电源选项里的“关闭显示器”（空闲后黑屏）
   NS.saverKinds           可选的屏保列表
   NS.runSaver(sys, kind)  全屏运行（预览按钮用）
   NS.initIdle(sys)        在 main.js 里调用，监听用户输入计算空闲时间
   NS.paintSaver(canvas, kind)  在 canvas 上画动画，返回 stop()
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.win7;
  NS.saverKinds = [['none', '(无)'], ['bubbles', '气泡'], ['ribbons', '彩带'], ['text3d', '三维文字'], ['blank', '空白']];

  NS.paintSaver = function (cv, kind) {
    const g = cv.getContext('2d');
    let raf = 0, t0 = performance.now(), dead = false;
    const W = () => cv.width, H = () => cv.height;
    const bubbles = []; for (let i = 0; i < 26; i++) bubbles.push({ x: Math.random(), y: Math.random(), r: .02 + Math.random() * .06, vx: (Math.random() - .5) * .04, vy: (Math.random() - .5) * .04, h: Math.random() * 360 });
    const ribs = []; for (let i = 0; i < 5; i++) ribs.push({ ph: Math.random() * 6, sp: .4 + Math.random() * .6, h: i * 60 + 190, a: .15 + Math.random() * .2 });
    function frame(now) {
      if (dead) return;
      const t = (now - t0) / 1000, w = W(), h = H(), m = Math.min(w, h);
      if (kind === 'bubbles') {
        g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
        bubbles.forEach(b => {
          b.x += b.vx / 60; b.y += b.vy / 60; if (b.x < 0 || b.x > 1) b.vx *= -1; if (b.y < 0 || b.y > 1) b.vy *= -1;
          const x = b.x * w, y = b.y * h, r = b.r * m;
          const gr = g.createRadialGradient(x - r * .3, y - r * .3, r * .1, x, y, r);
          gr.addColorStop(0, 'hsla(' + b.h + ',90%,92%,.9)'); gr.addColorStop(.6, 'hsla(' + b.h + ',80%,60%,.25)'); gr.addColorStop(1, 'hsla(' + b.h + ',90%,70%,.7)');
          g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
        });
      } else if (kind === 'ribbons') {
        g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(0, 0, w, h);
        g.globalCompositeOperation = 'lighter';
        ribs.forEach(r => {
          g.strokeStyle = 'hsla(' + ((r.h + t * 20) % 360) + ',90%,60%,' + r.a + ')'; g.lineWidth = m * .035;
          g.beginPath();
          for (let i = 0; i <= 60; i++) { const u = i / 60, x = u * w, y = h / 2 + Math.sin(u * 5 + t * r.sp + r.ph) * h * .28 * Math.sin(t * .3 + r.ph) + Math.cos(u * 9 - t * r.sp) * h * .08; i ? g.lineTo(x, y) : g.moveTo(x, y); }
          g.stroke();
        });
        g.globalCompositeOperation = 'source-over';
      } else if (kind === 'text3d') {
        g.fillStyle = '#04122b'; g.fillRect(0, 0, w, h);
        const a = t * 1.1, sx = Math.cos(a), fs = m * .18;
        g.save(); g.translate(w / 2 + Math.sin(t * .5) * w * .15, h / 2 + Math.cos(t * .7) * h * .1);
        g.font = 'bold ' + fs + 'px "Segoe UI","Microsoft YaHei",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
        for (let d = 14; d >= 0; d--) { g.save(); g.scale(sx, 1); g.fillStyle = 'hsl(210,70%,' + (18 + (14 - d)) + '%)'; g.fillText('Windows 7', d * Math.sin(a) * 1.4, d * .5); g.restore(); }
        g.save(); g.scale(sx, 1); g.fillStyle = '#7fc4ff'; g.fillText('Windows 7', 0, 0); g.restore();
        g.restore();
      } else { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); }
      raf = requestAnimationFrame(frame);
    }
    g.fillStyle = '#000'; g.fillRect(0, 0, W(), H());
    raf = requestAnimationFrame(frame);
    return () => { dead = true; cancelAnimationFrame(raf); };
  };

  let running = null;
  NS.runSaver = function (sys, kind, o) {
    if (running) return;
    kind = kind || 'blank'; if (kind === 'none') return;
    const el = document.createElement('div');
    el.className = 'w7-saver'; el.style.cssText = 'position:absolute;inset:0;z-index:99999;background:#000;cursor:none';
    const cv = document.createElement('canvas'); cv.style.cssText = 'width:100%;height:100%;display:block'; el.appendChild(cv);
    sys.root.appendChild(el);
    cv.width = el.clientWidth || 1280; cv.height = el.clientHeight || 720;
    const stop = NS.paintSaver(cv, kind);
    let mx = null, my = null;
    const t0 = Date.now();
    const end = () => {
      document.removeEventListener('mousemove', mm, true); document.removeEventListener('keydown', kd, true); document.removeEventListener('mousedown', kd, true); document.removeEventListener('touchstart', kd, true);
      stop(); el.remove(); running = null; if (o && o.onEnd) o.onEnd();
    };
    const mm = e => { if (Date.now() - t0 < 400) return; if (mx == null) { mx = e.clientX; my = e.clientY; return; } if (Math.abs(e.clientX - mx) + Math.abs(e.clientY - my) > 4) { e.stopPropagation(); end(); } };
    const kd = e => { e.stopPropagation(); e.preventDefault(); end(); };
    document.addEventListener('mousemove', mm, true); document.addEventListener('keydown', kd, true); document.addEventListener('mousedown', kd, true); document.addEventListener('touchstart', kd, true);
    running = { end };
  };
  NS.saverRunning = () => !!running;

  NS.initIdle = function (sys) {
    let last = Date.now(), off = null;
    const poke = () => { last = Date.now(); if (off) { off.remove(); off = null; } };
    ['mousemove', 'mousedown', 'keydown', 'wheel', 'touchstart'].forEach(n => document.addEventListener(n, poke, true));
    const tick = () => {
      if (!sys.root.isConnected) { clearInterval(iv); return; }
      const sc = sys.store.get('saver', 'none'), wait = sys.store.get('saverWait', 10);
      const pw = sys.store.get('power', { display: 10 });
      const idle = (Date.now() - last) / 60000 * (sys.ctx && sys.ctx.fast ? 1 : 1);
      const lim = sys.store.get('saverTest', 0);   // 测试用：以秒为单位覆盖
      const sIdle = lim ? (Date.now() - last) / 1000 : idle;
      if (sc !== 'none' && !running && !off && sIdle >= (lim || wait)) {
        NS.runSaver(sys, sc, { onEnd() { last = Date.now(); } });
      }
      if (pw.display && !off && !lim && idle >= pw.display) {
        if (running) running.end();
        off = document.createElement('div'); off.style.cssText = 'position:absolute;inset:0;z-index:100000;background:#000;cursor:none';
        sys.root.appendChild(off);
      }
    };
    const iv = setInterval(tick, 1000);
  };
})();
