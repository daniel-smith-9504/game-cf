/* ===========================================================
   iOS · 指南针 —— 罗盘页（刻度、度数、北/东/南/西、红色北指示、中心十字 + 水平气泡、点按锁定方位红弧）
   + 水平仪页（左右滑）。优先用设备方向传感器（iOS 需授权，点一下屏幕触发），没有就允许拖动旋转并缓慢漂移
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ios;
  const U = OSSim.u;
  const RAD = Math.PI / 180;
  const norm = a => ((a % 360) + 360) % 360;
  const diff = (a, b) => ((b - a + 540) % 360) - 180;   // a → b 的最短角差
  const DIRS = ['北', '东北', '东', '东南', '南', '西南', '西', '西北'];
  const dirName = h => DIRS[Math.round(norm(h) / 45) % 8];
  const dms = (v, pos, neg) => { const a = Math.abs(v) + 1 / 120, d = Math.floor(a), m = Math.floor((a - d) * 60); return d + '°' + U.pad(m) + '′ ' + (v >= 0 ? pos : neg); };

  /* 罗盘表盘（会整体旋转的部分），viewBox -180..180 */
  function dialSVG() {
    let t = '';
    for (let a = 0; a < 360; a += 2) {
      const big = a % 30 === 0, mid = a % 10 === 0;
      const r1 = big ? 122 : mid ? 125 : 127, r2 = 141, s = Math.sin(a * RAD), c = -Math.cos(a * RAD);
      t += '<line x1="' + (s * r1).toFixed(2) + '" y1="' + (c * r1).toFixed(2) + '" x2="' + (s * r2).toFixed(2) + '" y2="' + (c * r2).toFixed(2) + '" class="' + (big ? 'tb' : mid ? 'tm' : 'ts') + '"/>';
    }
    let n = '';
    for (let a = 0; a < 360; a += 30) n += '<text x="' + (Math.sin(a * RAD) * 160).toFixed(2) + '" y="' + (-Math.cos(a * RAD) * 160 + 5.5).toFixed(2) + '" transform="rotate(' + a + ' ' + (Math.sin(a * RAD) * 160).toFixed(2) + ' ' + (-Math.cos(a * RAD) * 160).toFixed(2) + ')">' + a + '</text>';
    const L = ['北', '东', '南', '西'].map((s, i) => { const a = i * 90, x = Math.sin(a * RAD) * 98, y = -Math.cos(a * RAD) * 98; return '<text x="' + x.toFixed(2) + '" y="' + (y + 9).toFixed(2) + '" transform="rotate(' + a + ' ' + x.toFixed(2) + ' ' + y.toFixed(2) + ')"' + (i === 0 ? ' class="n"' : '') + '>' + s + '</text>'; }).join('');
    return '<g class="cmp-ticks">' + t + '</g><g class="cmp-nums">' + n + '</g><g class="cmp-card">' + L + '</g><path class="cmp-north" d="M0 -116l-6.5 -11h13z"/>';
  }

  NS.defineApp({
    id: 'compass', name: '指南针', icon: 'compass', category: 'util', statusBar: 'light', bg: '#000',
    render(view, api) {
      const root = U.h('<div class="cmp"><div class="cmp-strip">' +
        '<div class="cmp-pg cmp-p1"><div class="cmp-dialbox"><svg class="cmp-svg" viewBox="-180 -180 360 360">' +
        '<path class="cmp-lockarc" d=""/><g class="cmp-rot">' + dialSVG() + '</g>' +
        '<line class="cmp-cross" x1="-62" y1="0" x2="62" y2="0"/><line class="cmp-cross" x1="0" y1="-62" x2="0" y2="62"/>' +
        '<g class="cmp-bubble"><line x1="-11" y1="0" x2="11" y2="0"/><line x1="0" y1="-11" x2="0" y2="11"/></g>' +
        '<line class="cmp-mark" x1="0" y1="-149" x2="0" y2="-117"/></svg></div>' +
        '<div class="cmp-read"><div class="cmp-deg"><b>0°</b> <span>北</span></div><div class="cmp-coord"></div><div class="cmp-place"></div><div class="cmp-alt"></div></div></div>' +
        '<div class="cmp-pg cmp-p2"><div class="lv-a"></div><div class="lv-b"></div><div class="lv-deg">0°</div><div class="lv-tip">拖动以模拟倾斜</div></div>' +
        '</div><div class="cmp-dots"><i class="on"></i><i></i></div></div>');
      view.appendChild(root);
      const strip = U.q('.cmp-strip', root), rot = U.q('.cmp-rot', root), arc = U.q('.cmp-lockarc', root), bubble = U.q('.cmp-bubble', root);
      const degB = U.q('.cmp-deg b', root), degS = U.q('.cmp-deg span', root), dots = U.qa('.cmp-dots i', root);
      const lvA = U.q('.lv-a', root), lvB = U.q('.lv-b', root), lvDeg = U.q('.lv-deg', root), p2 = U.q('.cmp-p2', root);
      // 位置：沿用天气里"我的位置"（上海）
      const here = { lat: 31.2304, lon: 121.4737, name: '上海市', alt: 4 };
      U.q('.cmp-coord', root).textContent = dms(here.lat, '北纬', '南纬') + '  ' + dms(here.lon, '东经', '西经');
      U.q('.cmp-place', root).textContent = here.name;
      U.q('.cmp-alt', root).textContent = '海拔 ' + here.alt + ' 米';

      let heading = api.store.get('heading', 32), shown = heading, vel = 0, dragging = false, sensor = false, lock = null;
      let tilt = { x: 4, y: -3 }, tiltShown = { x: 4, y: -3 }, page = 0, raf = 0, lastT = 0, lastTick = Math.round(heading / 30);
      const t0 = performance.now() / 1000;

      function paint() {
        rot.setAttribute('transform', 'rotate(' + (-shown).toFixed(2) + ')');
        const h = Math.round(norm(shown)) % 360;
        if (degB.textContent !== h + '°') { degB.textContent = h + '°'; degS.textContent = dirName(h); }
        if (lock != null) {
          const d = diff(norm(shown), lock), r = 133;
          const a0 = 0, a1 = d;   // 表盘随航向转：锁定的方位在屏幕上的角度 = lock - shown
          const p = a => [Math.sin(a * RAD) * r, -Math.cos(a * RAD) * r];
          const s = p(a0), e = p(a1);
          arc.setAttribute('d', Math.abs(d) < 0.5 ? '' : 'M' + s[0].toFixed(2) + ' ' + s[1].toFixed(2) + 'A' + r + ' ' + r + ' 0 0 ' + (d > 0 ? 1 : 0) + ' ' + e[0].toFixed(2) + ' ' + e[1].toFixed(2));
        } else arc.setAttribute('d', '');
        bubble.setAttribute('transform', 'translate(' + (tiltShown.x * 2.2).toFixed(2) + ' ' + (tiltShown.y * 2.2).toFixed(2) + ')');
        const tk = Math.round(norm(shown) / 30);
        if (tk !== lastTick) { lastTick = tk; NS.haptic(4); }
      }
      function paintLevel() {
        const mag = Math.hypot(tiltShown.x, tiltShown.y);
        lvA.style.transform = 'translate(' + (-tiltShown.x * 3).toFixed(1) + 'px,' + (-tiltShown.y * 3).toFixed(1) + 'px)';
        lvB.style.transform = 'translate(' + (tiltShown.x * 3).toFixed(1) + 'px,' + (tiltShown.y * 3).toFixed(1) + 'px)';
        lvDeg.textContent = Math.round(mag) + '°';
        p2.classList.toggle('level', Math.round(mag) === 0);
      }
      function frame(now) {
        raf = 0;
        const t = now / 1000, dt = Math.min(0.05, lastT ? t - lastT : 0.016); lastT = t;
        if (!dragging && !sensor) {
          // 无传感器：惯性 + 缓慢漂移（模拟手持的细微晃动）
          vel *= Math.pow(0.08, dt);
          heading = norm(heading + vel * dt + Math.sin((t - t0) * 0.35) * 0.9 * dt + Math.sin((t - t0) * 0.13 + 1) * 0.6 * dt);
        }
        shown = norm(shown + diff(shown, heading) * Math.min(1, dt * (sensor ? 10 : 18)));
        tiltShown.x += (tilt.x - tiltShown.x) * Math.min(1, dt * 8);
        tiltShown.y += (tilt.y - tiltShown.y) * Math.min(1, dt * 8);
        if (page === 0) paint(); else paintLevel();
        if (api.isActive()) raf = requestAnimationFrame(frame);
      }
      const run = () => { if (!raf && api.isActive()) { lastT = 0; raf = requestAnimationFrame(frame); } };

      /* ---------- 方向传感器 ---------- */
      let asked = false;
      function onOri(e) {
        let h = null;
        if (typeof e.webkitCompassHeading === 'number' && !isNaN(e.webkitCompassHeading)) h = e.webkitCompassHeading;
        else if (e.absolute && typeof e.alpha === 'number') h = 360 - e.alpha;
        if (typeof e.beta === 'number' && typeof e.gamma === 'number') { tilt.x = U.clamp(e.gamma, -45, 45); tilt.y = U.clamp(e.beta, -45, 45); }
        if (h != null && !isNaN(h)) {
          const orient = (screen.orientation && screen.orientation.angle) || 0;
          heading = norm(h + orient); sensor = true; root.classList.add('sensor');
        }
      }
      try {
        api.listen(window, 'deviceorientationabsolute', onOri);
        api.listen(window, 'deviceorientation', onOri);
      } catch (e) {}
      function askPermission() {
        if (asked) return; asked = true;
        try {
          const D = window.DeviceOrientationEvent;
          if (D && typeof D.requestPermission === 'function') D.requestPermission().catch(() => {});
        } catch (e) {}
      }

      /* ---------- 罗盘：拖动旋转（围绕圆心的角度）、点按锁定 ---------- */
      const box = U.q('.cmp-dialbox', root);
      const center = () => { const r = NS.clockParts && NS.clockParts.devRect ? NS.clockParts.devRect(api, box) : (() => { const dr = api.sys.device.getBoundingClientRect(), b = box.getBoundingClientRect(), sc = (OSSim.screen && OSSim.screen.scale) || 1; return { x: (b.left - dr.left) / sc, y: (b.top - dr.top) / sc, w: b.width / sc, h: b.height / sc }; })(); return [r.x + r.w / 2, r.y + r.h / 2]; };
      const ang = (p, c) => Math.atan2(p.x - c[0], -(p.y - c[1])) / RAD;
      api.pan(box, {
        axis: 'any', threshold: 4,
        filter: () => !sensor,
        start(p) { askPermission(); dragging = true; vel = 0; this.c = center(); this.a = ang({ x: p.sx, y: p.sy }, this.c); this.h0 = heading; this.lt = performance.now(); this.la = this.a; },
        move(p) {
          const a = ang(p, this.c), now = performance.now();
          const da = diff(this.la, a);
          heading = norm(heading - da);
          const dt = Math.max(1, now - this.lt) / 1000;
          vel = -da / dt * 0.6 + vel * 0.4;
          this.la = a; this.lt = now;
          run();
        },
        end() { dragging = false; if (performance.now() - this.lt > 90) vel = 0; vel = U.clamp(vel, -540, 540); run(); },
        tap() {
          askPermission();
          lock = lock == null ? Math.round(norm(shown)) : null;
          NS.haptic(8); paint();
        }
      });

      /* ---------- 水平仪：拖动模拟倾斜 ---------- */
      let tiltDrag = false;
      api.pan(p2, {
        axis: 'any', threshold: 3, filter: () => !sensor,
        start() { tiltDrag = true; this.t0 = { x: tilt.x, y: tilt.y }; },
        move(p) { tilt.x = U.clamp(this.t0.x + p.dx / 6, -40, 40); tilt.y = U.clamp(this.t0.y + p.dy / 6, -40, 40); run(); },
        end() { tiltDrag = false; run(); }
      });

      /* ---------- 左右翻页 ---------- */
      let px = 0, anim = null;
      const setX = x => { px = x; strip.style.transform = 'translate3d(' + x.toFixed(1) + 'px,0,0)'; };
      function go(i, v) {
        page = U.clamp(i, 0, 1);
        dots.forEach((d, k) => d.classList.toggle('on', k === page));
        if (anim) anim.stop();
        anim = NS.spring({ from: px, to: -page * api.screen.w, velocity: v || 0, response: 0.42, damping: 1, onUpdate: setX });
        run();
      }
      api.pan(root, {
        axis: 'x', threshold: 10,
        filter: e => !e.target.closest('.cmp-dialbox') && !(page === 1 && !sensor && e.target.closest('.lv-a, .lv-b, .lv-deg')),
        start() { if (anim) anim.stop(); this.x0 = px; },
        move(p) { setX(NS.rubberBand(this.x0 + p.dx, -api.screen.w, 0, api.screen.w * 0.5)); },
        end(p) { const cur = -px / api.screen.w; let t = Math.round(cur); if (p.vx < -350) t = 1; else if (p.vx > 350) t = 0; go(t, p.vx); }
      });
      U.on(U.q('.cmp-dots', root), 'click', 'i', (e, d) => go(dots.indexOf(d)));
      root.addEventListener('click', askPermission);

      paint();
      api.interval(() => api.store.set('heading', Math.round(heading)), 5000);
      return {
        onShow() { setX(-page * api.screen.w); run(); },
        onHide() { if (raf) cancelAnimationFrame(raf); raf = 0; api.store.set('heading', Math.round(heading)); }
      };
    }
  });
})();
