/* ===========================================================
   macOS · 窗口特效：最小化（神奇效果 genie / 缩放效果）、全屏、平铺（Sequoia）、关于面板
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  const NS = OSSim.ns.macos;
  const { h, esc, clamp, lerp } = OSSim.u;

  const easeIn = t => t * t * t;
  const easeOut = t => 1 - Math.pow(1 - t, 3);
  const easeInOut = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const smooth = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
  /* 矩形 [x0,y0,w,h] → 四边形 [[左上],[右上],[右下],[左下]] 的投影变换（matrix3d，transform-origin 0 0） */
  function rectToQuad(src, q) {
    const [x0, y0, w, hh] = src;
    const [[X0, Y0], [X1, Y1], [X2, Y2], [X3, Y3]] = q;
    const dx1 = X1 - X2, dx2 = X3 - X2, dx3 = X0 - X1 + X2 - X3, dy1 = Y1 - Y2, dy2 = Y3 - Y2, dy3 = Y0 - Y1 + Y2 - Y3;
    let a, b, c, d, e, f, g = 0, k = 0;
    if (Math.abs(dx3) < 1e-6 && Math.abs(dy3) < 1e-6) { a = X1 - X0; b = X2 - X1; d = Y1 - Y0; e = Y2 - Y1; }
    else {
      const det = dx1 * dy2 - dx2 * dy1 || 1e-9;
      g = (dx3 * dy2 - dx2 * dy3) / det; k = (dx1 * dy3 - dx3 * dy1) / det;
      a = X1 - X0 + g * X1; b = X3 - X0 + k * X3; d = Y1 - Y0 + g * Y1; e = Y3 - Y0 + k * Y3;
    }
    c = X0; f = Y0;
    // 复合：先把源矩形归一化到单位正方形
    const sx = 1 / w, sy = 1 / hh, tx = -x0 / w, ty = -y0 / hh;
    const M = [[a * sx, b * sy, a * tx + b * ty + c], [d * sx, e * sy, d * tx + e * ty + f], [g * sx, k * sy, g * tx + k * ty + 1]];
    const n = v => +v.toFixed(8);
    return 'matrix3d(' + [M[0][0], M[1][0], 0, M[2][0], M[0][1], M[1][1], 0, M[2][1], 0, 0, 1, 0, M[0][2], M[1][2], 0, M[2][2]].map(n).join(',') + ')';
  }

  NS.mod.winfx = function (S) {
    const wm = S.wm;

    function stageRect(domRect) {
      const sr = S.el.stage.getBoundingClientRect(), s = S.ctx.screen.scale || 1;
      return { x: (domRect.left - sr.left) / s, y: (domRect.top - sr.top) / s, w: domRect.width / s, h: domRect.height / s };
    }
    S.stageRect = stageRect;

    /* 克隆窗口（带 canvas 像素、输入框内容、滚动位置） */
    function cloneWin(win) {
      const c = win.el.cloneNode(true);
      c.classList.remove('wm-min', 'wm-opening', 'wm-closing', 'wm-anim', 'wm-anim-rect', 'mx-app-hidden');
      c.classList.add('mx-genie-strip');
      c.removeAttribute('data-wid');
      const oc = win.el.querySelectorAll('canvas'), cc = c.querySelectorAll('canvas');
      oc.forEach((o, i) => { try { cc[i].getContext('2d').drawImage(o, 0, 0); } catch (e) {} });
      const oi = win.el.querySelectorAll('input,textarea'), ci = c.querySelectorAll('input,textarea');
      oi.forEach((o, i) => { if (ci[i]) ci[i].value = o.value; });
      return c;
    }
    function syncScroll(src, dst) {
      const a = src.querySelectorAll('*'), b = dst.querySelectorAll('*');
      for (let i = 0; i < a.length; i++) if (a[i].scrollTop || a[i].scrollLeft) { if (b[i]) { b[i].scrollTop = a[i].scrollTop; b[i].scrollLeft = a[i].scrollLeft; } }
    }

    /* 神奇效果 / 缩放效果；reverse = 从程序坞恢复 */
    function playMin(win, T, reverse, done) {
      const R = Object.assign({}, win.rect);
      if (!T || R.w < 10) { done && done(); return; }
      const effect = S.settings.minimizeEffect;
      const pos = S.settings.dockPos;
      const host = h('<div class="mx-genie"></div>');
      S.el.stage.insertBefore(host, S.el.docklayer);
      const N = effect === 'genie' ? 22 : 1;
      const base = cloneWin(win);
      const strips = [];
      for (let i = 0; i < N; i++) {
        const c = i === N - 1 ? base : base.cloneNode(true);
        if (i !== N - 1) {
          const oc = base.querySelectorAll('canvas'), cc = c.querySelectorAll('canvas');
          oc.forEach((o, k) => { try { cc[k].getContext('2d').drawImage(win.el.querySelectorAll('canvas')[k], 0, 0); } catch (e) {} });
        }
        Object.assign(c.style, { left: '0px', top: '0px', width: R.w + 'px', height: R.h + 'px', zIndex: '' });
        host.appendChild(c);
        syncScroll(win.el, c);
        strips.push(c);
      }
      // 抽象坐标：主轴朝向程序坞递增
      const toA = (x, y, w, hh) => pos === 'right' ? { m: x, c: y, ml: w, cl: hh } : pos === 'left' ? { m: -(x + w), c: y, ml: w, cl: hh } : { m: y, c: x, ml: hh, cl: w };
      const r = toA(R.x, R.y, R.w, R.h), t = toA(T.x, T.y, T.w, T.h);
      const dur = effect === 'genie' ? 560 : 300;
      const t0 = performance.now();
      const B = new Array(N + 1);
      function frame(now) {
        let p = clamp((now - t0) / dur, 0, 1);
        const tt = reverse ? 1 - p : p;
        if (effect !== 'genie') {
          const e = easeInOut(tt);
          const x = lerp(R.x, T.x, e), y = lerp(R.y, T.y, e), w = lerp(R.w, T.w, e), hh = lerp(R.h, T.h, e);
          strips[0].style.transform = 'translate(' + x + 'px,' + y + 'px) scale(' + (w / R.w) + ',' + (hh / R.h) + ')';
          strips[0].style.opacity = String(1 - clamp((tt - .7) / .3, 0, 1));
        } else {
          const p1 = easeOut(clamp(tt / .42, 0, 1)), p2 = easeIn(clamp((tt - .26) / .74, 0, 1));
          const c0 = lerp(t.m, r.m, p1);
          for (let j = 0; j <= N; j++) { const u = j / N; B[j] = lerp(r.m + u * r.ml, t.m + u * t.ml, p2); }
          // 每条带用透视变换（矩形 → 梯形）贴合曲线，两侧边缘都连续
          const fAt = m => t.m - c0 <= 1 ? (m >= t.m ? 1 : 0) : smooth((m - c0) / (t.m - c0));
          for (let i = 0; i < N; i++) {
            const m0 = B[i], m1 = Math.max(B[i + 1], m0 + .01);
            const f0 = fAt(m0), f1 = fAt(m1);
            const cs0 = lerp(r.c, t.c, f0), cs1 = lerp(r.c, t.c, f1), cl0 = lerp(r.cl, t.cl, f0), cl1 = lerp(r.cl, t.cl, f1);
            const st = strips[i].style;
            let src, quad;
            if (pos === 'bottom' || !pos) {
              const sy0 = i * R.h / N, sh = R.h / N;
              src = [0, sy0, R.w, sh]; quad = [[cs0, m0], [cs0 + cl0, m0], [cs1 + cl1, m1], [cs1, m1]];
              st.clipPath = 'inset(' + (sy0 - .6) + 'px 0 ' + (R.h - sy0 - sh - .6) + 'px 0)';
            } else if (pos === 'right') {
              const sx0 = i * R.w / N, sw = R.w / N;
              src = [sx0, 0, sw, R.h]; quad = [[m0, cs0], [m1, cs1], [m1, cs1 + cl1], [m0, cs0 + cl0]];
              st.clipPath = 'inset(0 ' + (R.w - sx0 - sw - .6) + 'px 0 ' + (sx0 - .6) + 'px)';
            } else {
              const sx0 = R.w - (i + 1) * R.w / N, sw = R.w / N;
              src = [sx0, 0, sw, R.h]; quad = [[-m1, cs1], [-m0, cs0], [-m0, cs0 + cl0], [-m1, cs1 + cl1]];
              st.clipPath = 'inset(0 ' + (R.w - sx0 - sw - .6) + 'px 0 ' + (sx0 - .6) + 'px)';
            }
            st.transform = rectToQuad(src, quad);
          }
          host.style.opacity = String(1 - clamp((tt - .9) / .1, 0, 1));
        }
        if (p < 1) requestAnimationFrame(frame);
        else { host.remove(); done && done(); }
      }
      frame(t0);
      requestAnimationFrame(frame);
    }
    S.playMin = playMin;

    wm.on('state', win => {
      if (win.state === 'min') {
        win._wasMin = true;
        if (win.fullscreen) exitFs(win, true);
        const T = S.minimizeTarget ? S.minimizeTarget(win) : null;
        if (T) playMin(win, T, false);
      } else if (win._wasMin) {
        win._wasMin = false;
        const T = S.minimizeTarget ? S.minimizeTarget(win, true) : null;
        if (T) {
          win.el.classList.add('mx-fx-hide');
          playMin(win, T, true, () => win.el.classList.remove('mx-fx-hide'));
        }
      }
    });

    /* ---------- 全屏 ---------- */
    function enterFs(win) {
      if (S.fullscreenWin && S.fullscreenWin !== win) exitFs(S.fullscreenWin);
      win._fsPrev = { rect: Object.assign({}, win.rect), state: win.state };
      if (win.state === 'max') { win.state = 'normal'; win.el.classList.remove('wm-max'); }
      win.fullscreen = true;
      S.fullscreenWin = win;
      S.root.classList.add('mx-fs-mode');
      win.el.classList.add('mx-fullscreen', 'wm-anim-rect');
      win.setRect({ x: 0, y: 0, w: S.screenW(), h: S.screenH() });
      setTimeout(() => win.el.classList.remove('wm-anim-rect'), 300);
      S.emit('fullscreen', win);
      win.focus();
    }
    function exitFs(win, instant) {
      if (!win.fullscreen) return;
      win.fullscreen = false;
      if (S.fullscreenWin === win) S.fullscreenWin = null;
      S.root.classList.remove('mx-fs-mode');
      if (!instant) win.el.classList.add('wm-anim-rect');
      win.el.classList.remove('mx-fullscreen');
      const p = win._fsPrev;
      if (p) win.setRect(p.rect);
      setTimeout(() => win.el.classList.remove('wm-anim-rect'), 300);
      S.emit('fullscreen', null);
    }
    S.toggleFullscreen = win => { win = win || S.activeWindow(); if (!win) return; win.fullscreen ? exitFs(win) : enterFs(win); };
    S.exitFullscreen = () => S.fullscreenWin && exitFs(S.fullscreenWin);
    wm.on('close', win => { if (win.fullscreen) exitFs(win, true); });
    S.keyHandlers = S.keyHandlers || [];
    S.keyHandlers.push(e => {
      if (e.key === 'Escape' && S.fullscreenWin && S.fullscreenWin.isActive && !document.querySelector('.os-macos .mx-alert-wrap, .os-macos .mx-sheet-wrap')) { exitFs(S.fullscreenWin); return true; }
      if ((e.metaKey || e.ctrlKey) && e.ctrlKey && e.code === 'KeyF' && (e.metaKey || e.shiftKey)) { S.toggleFullscreen(); return true; }
      return false;
    });

    /* ---------- 平铺（Sequoia：移动与调整大小） ---------- */
    S.tile = function (kind, win) {
      win = win || S.activeWindow(); if (!win) return;
      if (win.fullscreen) exitFs(win, true);
      if (win.state === 'max') win.unmaximize();
      const b = S.workArea(), g = 4;
      const hw = Math.round((b.w - g * 3) / 2), hh = Math.round((b.h - g * 3) / 2);
      const L = b.x + g, Tp = b.y + g, Rx = b.x + g * 2 + hw, Bm = b.y + g * 2 + hh;
      const map = {
        left: { x: L, y: Tp, w: hw, h: b.h - g * 2 }, right: { x: Rx, y: Tp, w: hw, h: b.h - g * 2 },
        top: { x: L, y: Tp, w: b.w - g * 2, h: hh }, bottom: { x: L, y: Bm, w: b.w - g * 2, h: hh },
        tl: { x: L, y: Tp, w: hw, h: hh }, tr: { x: Rx, y: Tp, w: hw, h: hh }, bl: { x: L, y: Bm, w: hw, h: hh }, br: { x: Rx, y: Bm, w: hw, h: hh },
        fill: { x: L, y: Tp, w: b.w - g * 2, h: b.h - g * 2 },
        center: { x: b.x + (b.w - win.rect.w) / 2, y: b.y + (b.h - win.rect.h) / 2, w: win.rect.w, h: win.rect.h }
      };
      if (kind === 'restore') { if (win._tilePrev) { anim(win, win._tilePrev); win._tilePrev = null; } return; }
      if (!map[kind]) return;
      if (kind !== 'center') win._tilePrev = win._tilePrev || Object.assign({}, win.rect);
      anim(win, map[kind]);
    };
    function anim(win, r) {
      win.el.classList.add('wm-anim-rect');
      win.setRect(r);
      setTimeout(() => win.el.classList.remove('wm-anim-rect'), 260);
    }
    S.tileMenu = () => [
      { header: '移动与调整大小' },
      { label: '左', key: '', action: () => S.tile('left') }, { label: '右', action: () => S.tile('right') },
      { label: '上', action: () => S.tile('top') }, { label: '下', action: () => S.tile('bottom') }, '-',
      { label: '左上', action: () => S.tile('tl') }, { label: '右上', action: () => S.tile('tr') },
      { label: '左下', action: () => S.tile('bl') }, { label: '右下', action: () => S.tile('br') }, '-',
      { label: '返回', action: () => S.tile('restore') }
    ];

    /* ---------- 关于面板（每个应用的"关于 XX"） ---------- */
    S.showAbout = function (id) {
      const def = NS.apps[id]; if (!def) return;
      if (def.showAbout) { def.showAbout(S); return; }
      const ex = S.wm.list().find(w => w.data && w.data.aboutOf === id);
      if (ex) { ex.focus(); return; }
      const ab = def.about || {};
      const win = S.wm.open({
        app: id, title: '', w: 284, h: 236, resizable: false, maximizable: false, minimizable: false, center: true,
        cls: 'mx-win mx-tb-none mx-about-panel', mxDef: { titlebar: 'none', noFullscreen: true }, mxPanel: true, data: { aboutOf: id },
        render(body) {
          body.innerHTML = '<div class="mx-aboutp">' + S.icon(def.icon, 64) +
            '<div class="mx-aboutp-name">' + esc(def.name) + '</div>' +
            '<div class="mx-aboutp-ver">版本 ' + esc(ab.version || '15.1') + (ab.build ? ' (' + esc(ab.build) + ')' : '') + '</div>' +
            '<div class="mx-aboutp-copy">' + esc(ab.copyright || '界面复刻学习作品 · 与 Apple 无关') + '</div></div>';
        }
      });
      win.el.style.setProperty('--mx-tb-h', '28px');
    };

    /* ---------- 未提供的应用 ---------- */
    S.unknownApp = function (name) {
      const nm = (NS.apps[name] && NS.apps[name].name) || name;
      S.alert({ icon: S.icon(NS.apps[name] ? NS.apps[name].icon : 'app-generic', 64), title: '找不到应用程序"' + nm + '"', message: '这台 Mac 上没有安装这个应用程序。', buttons: ['好'] });
    };
  };
})();
