/* ===========================================================
   iPadOS · shell/multitask.js —— 多任务交互
   · 应用顶部"…"菜单：全屏 / 分屏浏览 / 侧拉（台前调度时：进入/退出全屏、最小化、关闭）
   · 分屏分隔条拖动（吸附 1/3、1/2、2/3，拖到边缘关闭那一边）
   · 侧拉：拖"…"移到左/右、甩出屏幕隐藏、从屏幕边缘拉回；底部横条左右滑切换侧拉里的 App
   · 台前调度：拖动窗口、右下角缩放、点按置前、左侧最近使用的舞台（实时缩略图）
   · 底部上滑手势：跟手缩小 → 回主屏幕 / 停住 → 多任务 / 短滑 → 呼出程序坞
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ipados;
  const U = OSSim.u;

  NS.sfDefine('mt-full', 'r:2.5,4.5,19,15,3');
  NS.sfDefine('mt-split', 'r:2.5,4.5,19,15,3|s:M12 4.5v15');
  NS.sfDefine('mt-slide', 'r:2.5,4.5,19,15,3|R:13.5,7,5.5,10,1.6');
  NS.sfDefine('mt-stage', 'r:7,4.5,14.5,12,2.4|s:M3 7v9.5M3 18.5v.01|R:9.5,7,9.5,7,1.2');
  NS.sfDefine('mt-min', 's:M5 12h14');
  NS.sfDefine('mt-fullscreen', 's:M4 9V5.5A1.5 1.5 0 0 1 5.5 4H9M15 4h3.5A1.5 1.5 0 0 1 20 5.5V9M20 15v3.5a1.5 1.5 0 0 1-1.5 1.5H15M9 20H5.5A1.5 1.5 0 0 1 4 18.5V15');
  NS.sfDefine('mt-exitfull', 's:M9 4v3.5A1.5 1.5 0 0 1 7.5 9H4M20 9h-3.5A1.5 1.5 0 0 1 15 7.5V4M15 20v-3.5a1.5 1.5 0 0 1 1.5-1.5H20M4 15h3.5A1.5 1.5 0 0 1 9 16.5V20');

  NS.multitask = function (sys) {
    const { settings } = sys;
    const S = sys.scenes, layer = S.layer;
    const W = () => sys.metrics.w, H = () => sys.metrics.h;
    const instOf = el => S.get(el.closest('.pd-app').getAttribute('data-app'));

    /* ---------- "…" 菜单 ---------- */
    function openMenu(inst, anchor) {
      const id = inst.def.id, mode = inst.mode;
      if (settings.stage && mode === 'stage' || (settings.stage && S.active && S.active.full && S.active.apps.indexOf(id) >= 0)) {
        const sp = S.spaceOf(id), full = sp && sp.full;
        NS.UI.menu(sys, anchor, [
          { title: full ? '退出全屏' : '进入全屏', icon: full ? 'mt-exitfull' : 'mt-fullscreen', onTap: () => S.makeFull(id) },
          { title: '最小化', icon: 'mt-min', onTap: () => minimize(id) },
          '-',
          { title: '关闭', icon: 'xmark', onTap: () => S.closeApp(id) }
        ], { cls: 'mn-mt' });
        return;
      }
      NS.UI.menu(sys, anchor, [{ row: [
        { title: '全屏', icon: 'mt-full', on: mode === 'full', onTap: () => S.makeFull(id) },
        { title: '分屏浏览', icon: 'mt-split', on: mode === 'split', onTap: () => mode === 'split' ? null : S.makeSplit(id) },
        { title: '侧拉', icon: 'mt-slide', on: mode === 'slide', onTap: () => mode === 'slide' ? null : S.makeSlide(id) }
      ] }], { cls: 'mn-mt' });
    }
    U.on(layer, 'click', '.mt-dots', (e, b) => {
      e.stopPropagation();
      const inst = instOf(b);
      if (!inst || inst.parked) return;
      openMenu(inst, b);
    });
    function paintDots() {
      layer.classList.toggle('mt-off', !settings.multitask && !settings.stage);
    }
    paintDots();
    sys.on('settings', ch => { if ('multitask' in ch || 'stage' in ch) paintDots(); });

    /* 停在边缘的 App：点按取消选取 */
    U.on(layer, 'click', '.pd-parked', () => S.cancelPick());

    /* ---------- 分屏分隔条 ---------- */
    sys.G.pan(S.divider, {
      axis: 'x', threshold: 2,
      // 拖动中两边 App 只显示图标（像原版一样盖一层），内容不重排、不调 onResize；松手吸附后再真正改尺寸
      start() { this.r0 = S.active.ratio; sys.scenes.divider.classList.add('dragging'); sys.scenes.resizing = true; sys.scenes.layer.classList.add('pd-divdrag'); },
      move(p) {
        const sp = S.active; if (!sp) return;
        sp.ratio = U.clamp(this.r0 + p.dx / W(), 0.08, 0.92);
        S.layout();
      },
      end(p) {
        const sp = S.active; S.divider.classList.remove('dragging');
        const done = () => { sys.scenes.resizing = false; sys.scenes.layer.classList.remove('pd-divdrag'); S.layout(); };
        if (!sp) { done(); return; }
        let r = sp.ratio;
        if (r < 0.2) { done(); closeSide(sp, 0); return; }
        if (r > 0.8) { done(); closeSide(sp, 1); return; }
        const snaps = [1 / 3, 1 / 2, 2 / 3];
        const target = snaps.reduce((a, b) => Math.abs(b - r) < Math.abs(a - r) ? b : a);
        NS.spring({ from: r, to: target, response: 0.32, damping: 1, onUpdate: v => { sp.ratio = v; S.layout(); }, onDone: done });
      },
      cancel() { S.divider.classList.remove('dragging'); sys.scenes.resizing = false; sys.scenes.layer.classList.remove('pd-divdrag'); S.layout(); }
    });
    function closeSide(sp, side) {
      const gone = sp.apps[side], keep = sp.apps[1 - side];
      sp.apps = [keep];
      S.spaces.splice(1, 0, { id: 'sx' + Date.now(), apps: [gone], ratio: 0.5 });
      sp.ratio = 0.5;
      S.layout(); sys.emit('apps-changed');
    }

    /* ---------- 侧拉 ---------- */
    const slide = S.slide;
    const tab = U.h('<div class="pd-slide-tab"></div>');
    sys.layer('picker', 'pd-picker').appendChild(tab);
    function paintTab() {
      const show = slide.ids.length && !slide.shown && sys.state.mode !== 'switcher' && !settings.stage && (sys.state.mode === 'app' || sys.state.mode === 'home');
      tab.style.display = show ? '' : 'none';
      tab.classList.toggle('left', slide.side === 'left');
    }
    sys.on('layout', paintTab); sys.on('mode', paintTab);
    function animSlide(to, shown, v0) {
      NS.spring({ from: slide.dx, to, velocity: v0 || 0, response: 0.36, damping: 0.95, onUpdate: v => { slide.dx = v; S.layout(); }, onDone: () => { slide.dx = 0; slide.shown = shown; S.layout(); } });
    }
    function showSlide() { if (!slide.ids.length || slide.shown) return; const w = S.slideW() + 30; slide.shown = true; slide.dx = slide.side === 'right' ? w : -w; S.layout(); animSlide(0, true); }
    function hideSlide(v0) { const w = S.slideW() + 30; animSlide(slide.side === 'right' ? w : -w, false, v0); }
    sys.slideOver = { show: showSlide, hide: hideSlide, get has() { return slide.ids.length > 0; } };
    tab.addEventListener('click', showSlide);
    /* 拖"…"或顶部把手移动侧拉窗口 */
    sys.G.pan(layer, {
      axis: 'any', threshold: 5,
      filter: e => { const t = e.target.closest('.pd-app.m-slide .pd-app-mt, .pd-app.m-slide .pd-app-grab'); return !!t; },
      start() { this.x0 = slide.dx; },
      move(p) { slide.dx = this.x0 + p.dx; S.layout(); },
      end(p) {
        const r = S.slideRect(0), cx = r.x + r.w / 2 + slide.dx;
        if (slide.side === 'right' && (p.vx > 600 || cx > W() - 40)) return hideSlide(p.vx);
        if (slide.side === 'left' && (p.vx < -600 || cx < 40)) return hideSlide(p.vx);
        const want = cx < W() / 2 ? 'left' : 'right';
        if (want !== slide.side) {
          const before = S.slideRect(slide.dx).x;
          slide.side = want;
          slide.dx = before - S.slideRect(0).x;
        }
        animSlide(0, true, p.vx);
      }
    });
    /* 底部横条：左右滑切换侧拉里的 App；上滑打开多任务 */
    sys.G.pan(layer, {
      axis: 'any', threshold: 6,
      filter: e => !!e.target.closest('.pd-app.m-slide .pd-app-slidebar'),
      end(p) {
        if (p.dy < -60 && sys.switcher) { sys.switcher.open(); return; }
        if (slide.ids.length < 2 || Math.abs(p.dx) < 30) return;
        if (p.dx < 0) slide.ids.push(slide.ids.shift()); else slide.ids.unshift(slide.ids.pop());
        S.layout();
        const top = S.get(slide.ids[0]);
        top && top.el.animate([{ transform: 'translateX(' + (p.dx < 0 ? 60 : -60) + 'px)', opacity: 0.4 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: 'ease-out' });
      }
    });
    /* 从屏幕右（左）边缘向内拉：把隐藏的侧拉拉回来 */
    sys.edgeSlide = {
      start(side) { if (!slide.ids.length || slide.shown || settings.stage || side !== slide.side) return false; const w = S.slideW() + 30; slide.shown = true; slide.dx = side === 'right' ? w : -w; this.base = slide.dx; S.layout(); },
      move(p) { slide.dx = slide.side === 'right' ? Math.max(0, this.base + p.dx) : Math.min(0, this.base + p.dx); S.layout(); },
      end(p) { const w = S.slideW(); if (Math.abs(slide.dx) < w * 0.6 || Math.abs(p.vx) > 400) animSlide(0, true, p.vx); else hideSlide(); }
    };

    /* ---------- 台前调度 ---------- */
    const strip = sys.layer('picker', 'pd-strip');
    function minimize(id) {
      const sp = S.spaceOf(id);
      if (!sp) return;
      if (sp.apps.length > 1) { sp.apps = sp.apps.filter(x => x !== id); if (sp.wins) delete sp.wins[id]; S.newSpace([id]); S.spaces.push(S.spaces.shift()); S.touch(sp); S.layout(); return; }
      S.spaces = S.spaces.filter(x => x !== sp).concat([sp]);
      S.active = null;
      sys.state.mode = 'home'; sys.dock.setInApp(false); sys.emit('mode', 'home');
      S.homeProgress(0); S.layout(); sys.emit('apps-changed');
    }
    function paintStrip() {
      const on = settings.stage && settings.stageRecents && (sys.state.mode === 'app' || sys.state.mode === 'home') && !(S.active && S.active.full);
      strip.style.display = on ? '' : 'none';
      // 先把上次放进条里的实例还原
      S.insts.forEach(i => { if (i.inStrip) { i.inStrip = false; S.hideInst(i); i.el.style.transform = ''; i.el.style.transformOrigin = ''; i.el.style.borderRadius = ''; i.el.style.pointerEvents = ''; } });
      if (!on) { strip.innerHTML = ''; return; }
      const others = S.spaces.filter(sp => sp !== S.active).slice(0, 4);
      const area = S.stageArea(), slotH = Math.min(150, (area.h - 20) / Math.max(4, others.length));
      strip.innerHTML = others.map((sp, i) => '<div class="st-slot" data-s="' + sp.id + '" style="top:' + (area.y + 20 + i * slotH) + 'px;height:' + (slotH - 14) + 'px"><div class="st-icons">' +
        sp.apps.map(id => NS.iconHTML(NS.app(id).icon || id, 26)).join('') + '</div></div>').join('');
      others.forEach((sp, i) => {
        const slot = U.q('[data-s="' + sp.id + '"]', strip);
        const rs = S.rectsOf(sp);
        sp.apps.forEach((id, k) => {
          const inst = S.get(id); if (!inst) return;
          const r = rs[id];
          S.setRect(inst, r, 'stage');
          inst.inStrip = true;
          inst.el.classList.add('app-visible');
          const boxW = 86, boxH = slotH - 30, sc = Math.min(boxW / r.w, boxH / r.h);
          const tx = 12 + k * 8 - r.x, ty = area.y + 24 + i * slotH + k * 6 - r.y;
          inst.el.style.transformOrigin = '0 0';
          inst.el.style.transform = 'translate3d(' + (r.x + tx) + 'px,' + (r.y + ty) + 'px,0) translate(' + (-r.x) + 'px,' + (-r.y) + 'px) perspective(600px) rotateY(16deg) scale(' + sc + ')';
          inst.el.style.borderRadius = (10 / sc) + 'px';
          inst.el.style.pointerEvents = 'none';
          inst.el.style.zIndex = '5';
        });
      });
    }
    sys.on('layout', () => { if (settings.stage) paintStrip(); else if (strip.innerHTML) paintStrip(); });
    sys.on('mode', () => { if (settings.stage || strip.innerHTML) paintStrip(); });
    U.on(strip, 'click', '.st-slot', (e, s) => {
      const sp = S.spaces.find(x => x.id === s.getAttribute('data-s'));
      if (sp) S.activate(sp, {});
    });
    /* 窗口：按下置前、拖动顶部移动、右下角缩放 */
    layer.addEventListener('pointerdown', e => {
      if (!settings.stage) return;
      const a = e.target.closest('.pd-app.m-stage'); if (!a || !S.active) return;
      const id = a.getAttribute('data-app');
      const z = (S.active.z || S.active.apps.slice()).filter(x => x !== id).concat([id]);
      if (S.active.z && S.active.z[S.active.z.length - 1] === id) return;
      S.active.z = z; S.layout();
    }, true);
    sys.G.pan(layer, {
      axis: 'any', threshold: 4,
      filter: e => settings.stage && !!e.target.closest('.pd-app.m-stage .pd-app-grab, .pd-app.m-stage .pd-app-mt'),
      start(p, e) { this.id = e.target.closest('.pd-app').getAttribute('data-app'); this.r0 = Object.assign({}, S.active.wins[this.id]); },
      move(p) {
        const a = S.stageArea(), r = S.active.wins[this.id];
        r.x = U.clamp(this.r0.x + p.dx, a.x - r.w + 120, a.x + a.w - 120);
        r.y = U.clamp(this.r0.y + p.dy, 26, a.y + a.h - 60);
        S.layout();
      }
    });
    sys.G.pan(layer, {
      axis: 'any', threshold: 2,
      filter: e => settings.stage && !!e.target.closest('.pd-app.m-stage .pd-app-rs'),
      start(p, e) { this.id = e.target.closest('.pd-app').getAttribute('data-app'); this.r0 = Object.assign({}, S.active.wins[this.id]); },
      move(p) {
        const a = S.stageArea(), r = S.active.wins[this.id];
        r.w = U.clamp(this.r0.w + p.dx, 340, a.x + a.w - r.x);
        r.h = U.clamp(this.r0.h + p.dy, 320, H() - r.y - 8);
        S.layout();
      }
    });

    /* ---------- 底部上滑手势（App 里） ---------- */
    let g = null;
    sys.homeGesture = {
      start() {
        if (sys.state.mode !== 'app' || !S.active) return false;
        S.stopAnim();
        const els = S.active.apps.map(id => S.get(id)).filter(Boolean);
        g = { els, dock: false };
        S.divider.style.display = 'none';
        S.slide.ids.forEach(id => { const i = S.get(id); if (i) i.el.style.opacity = '0.0'; });
      },
      move(p) {
        if (!g) return;
        const q = U.clamp(-p.dy / (H() * 0.75), 0, 1);
        const s = 1 - 0.62 * Math.pow(q, 0.85);
        g.els.forEach(i => S.applySpaceT(i, s, p.dx * 0.6, Math.min(0, p.dy * 0.55), 24 * Math.min(1, q * 5)));
        S.homeProgress(1 - q * 0.9);
        sys.dock.peek(U.clamp((-p.dy - 10) / 70, 0, 1));
        g.q = q; g.s = s;
      },
      end(p) {
        if (!g) return;
        const gg = g; g = null;
        const q = gg.q || 0;
        const restore = () => {
          NS.spring({ from: gg.s || 1, to: 1, response: 0.35, damping: 1, onUpdate: v => { gg.els.forEach(i => S.applySpaceT(i, v, 0, 0, (1 - v) * 40)); S.homeProgress(1); }, onDone: () => { gg.els.forEach(i => { i.el.style.transform = ''; i.el.style.borderRadius = ''; i.el.style.transformOrigin = ''; }); S.layout(); S.slide.ids.forEach(id => { const i = S.get(id); if (i) i.el.style.opacity = ''; }); } });
        };
        // 短距离、慢：呼出程序坞
        if (-p.dy < 110 && p.vy > -700) { restore(); sys.dock.show(); return; }
        // 停住：进入多任务
        if (Math.abs(p.vy) < 260 && -p.dy > 140 && sys.switcher) { S.slide.ids.forEach(id => { const i = S.get(id); if (i) i.el.style.opacity = ''; }); gg.els.forEach(i => { i.el.style.borderRadius = ''; }); sys.switcher.open({ fromGesture: true }); return; }
        S.slide.ids.forEach(id => { const i = S.get(id); if (i) i.el.style.opacity = ''; });
        // 回主屏幕：单个 App 从当前缩放状态缩回图标
        if (gg.els.length === 1 && !(settings.stage && !S.active.full)) {
          const i = gg.els[0], r = i.rect;
          const s = gg.s || 1, cx = W() / 2, cy = H() / 2;
          const ccx = cx + s * (r.x + r.w / 2 - cx) + p.dx * 0.6, ccy = cy + s * (r.y + r.h / 2 - cy) + Math.min(0, p.dy * 0.55);
          i.el.style.transform = ''; i.el.style.borderRadius = ''; i.el.style.transformOrigin = '';
          const fromT = { cx: ccx, cy: ccy, W: r.w * s, H: r.h * s, R: 24, icon: 0 };
          S.setFrame(i, fromT);
          sys.goHome({ fromT, fromHome: 1 - q * 0.9, velocity: Math.min(4, -p.vy / 900) });
        } else sys.goHome({ fromScale: gg.s, fromTy: Math.min(0, p.dy * 0.55), fromHome: 1 - q * 0.9 });
        sys.dock.peek(0);
      },
      cancel() { if (g) this.end({ dx: 0, dy: 0, vx: 0, vy: 0 }); }
    };
    sys.on('mode', m => { if (m === 'app') sys.dock.setInApp(true); });
    // 点按 App 内容时收起呼出的程序坞
    layer.addEventListener('pointerdown', () => { if (sys.dock.shown) sys.dock.hide(); }, true);
  };
})();
