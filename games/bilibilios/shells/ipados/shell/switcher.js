/* ===========================================================
   iPadOS · shell/switcher.js —— App 切换器（多任务界面）
   横排卡片（最近的在右边），分屏的两个 App 合成一张卡片，侧拉的 App 单独成卡；卡片是缩小的实时界面
   点按卡片打开，上划关闭，左右拖动/滚轮翻看，点空白处或从底部上滑回主屏幕
   sys.switcher = { open(o), close(), isOpen }
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.ipados;
  const U = OSSim.u;
  const lerp = (a, b, t) => a + (b - a) * t;

  NS.switcher = function (sys) {
    const S = sys.scenes;
    const bg = sys.layer('swbg', 'pd-swbg', '<div class="sw-wall"></div>');
    const el = sys.layer('switcher', 'pd-switcher', '<div class="sw-cards"></div><div class="sw-empty">没有最近使用的 App</div>');
    const cardsEl = U.q('.sw-cards', el);
    let open = false, cards = [], sx = 0, maxX = 0, anim = null;
    const W = () => sys.metrics.w, H = () => sys.metrics.h;

    function scale() { return sys.metrics.portrait ? 0.4 : 0.36; }
    function build() {
      cards = [];
      const list = S.spaces.slice().reverse(); // 旧 → 新（最近的在右边）
      list.forEach(sp => cards.push({ sp, apps: sp.apps.slice(), kind: 'space' }));
      S.slide.ids.slice().reverse().forEach(id => cards.push({ slideId: id, apps: [id], kind: 'slide' }));
      const s = scale(), gap = 44;
      let x = 0;
      cards.forEach(c => {
        if (c.kind === 'slide') { const r = S.slideRect(0); c.rects = { [c.slideId]: { x: 0, y: 0, w: r.w, h: r.h } }; c.nat = { w: r.w, h: r.h }; }
        else {
          const rs = S.rectsOf(c.sp);
          if (sys.settings.stage && !c.sp.full) { // 台前调度：按窗口外接矩形
            const a = S.stageArea(); c.nat = { w: W(), h: H() }; c.rects = rs; c.stage = a;
          } else { c.nat = { w: W(), h: H() }; c.rects = rs; }
        }
        c.s = s; c.w = c.nat.w * s; c.h = c.nat.h * s; c.x0 = x; x += c.w + gap;
      });
      const total = Math.max(0, x - gap);
      const pad = Math.max(40, (W() - total) / 2);
      cards.forEach(c => { c.x0 += pad; });
      maxX = Math.max(0, total + pad * 2 - W());
      cardsEl.innerHTML = cards.map((c, i) => '<div class="sw-card" data-i="' + i + '"><div class="sw-label">' +
        c.apps.map(id => { const d = NS.app(id); return '<span>' + NS.iconHTML(d.icon || d.id, 26) + '<b>' + U.esc(d.short || d.name) + '</b></span>'; }).join('') + '</div><div class="sw-hit"></div></div>').join('');
      U.q('.sw-empty', el).style.display = cards.length ? 'none' : '';
    }
    function cardY(c) { return (H() - c.h) / 2 + 14; }
    /* 把卡片里的实例按 st = { s, x, y, lift } 摆好 */
    function placeCard(c, st, alpha) {
      c.apps.forEach(id => {
        const inst = S.get(id); if (!inst) return;
        const r = c.rects[id];
        const ox = c.kind === 'slide' ? -S.slideRect(0).x : 0, oy = c.kind === 'slide' ? -S.slideRect(0).y : 0;
        const rx = r.x, ry = r.y;
        const tx = st.x + st.s * (rx + ox) - inst.rect.x + (c.kind === 'slide' ? 0 : 0), ty = st.y + st.s * (ry + oy) - inst.rect.y;
        inst.el.style.transformOrigin = '0 0';
        inst.el.style.transform = 'translate3d(' + tx + 'px,' + ty + 'px,0) scale(' + st.s + ')';
        inst.el.style.borderRadius = (14 / st.s) + 'px';
        inst.el.style.opacity = alpha == null ? '' : String(alpha);
      });
      const ce = U.q('.sw-card[data-i="' + cards.indexOf(c) + '"]', cardsEl);
      if (ce) { ce.style.left = st.x + 'px'; ce.style.top = (st.y) + 'px'; ce.style.width = c.w + 'px'; ce.style.height = c.h + 'px'; ce.style.opacity = alpha == null ? '' : String(alpha); }
    }
    function cardState(c, lift) { return { s: c.s, x: c.x0 - sx, y: cardY(c) + (lift || 0) }; }
    function paint() { cards.forEach(c => { if (!c.gone) placeCard(c, cardState(c, c.lift)); }); }

    function prepare() {
      cards.forEach(c => c.apps.forEach(id => {
        const inst = S.get(id); if (!inst) return;
        inst.inSwitcher = true;
        if (c.kind === 'slide') { S.setRect(inst, S.slideRect(0), 'slide'); }
        else S.setRect(inst, c.rects[id], sys.settings.stage && !c.sp.full ? 'stage' : c.apps.length === 2 ? 'split' : 'full');
        inst.el.style.clipPath = '';
        inst.el.classList.add('app-visible', 'in-switcher');
        inst.el.style.zIndex = '20';
      }));
    }
    function release(keep) {
      S.insts.forEach(inst => {
        if (!inst.inSwitcher) return;
        inst.inSwitcher = false;
        inst.el.classList.remove('in-switcher');
        inst.el.style.transform = ''; inst.el.style.borderRadius = ''; inst.el.style.opacity = ''; inst.el.style.transformOrigin = '';
        if (!keep || keep.indexOf(inst.def.id) < 0) S.hideInst(inst);
      });
    }

    function openSw(o) {
      o = o || {};
      if (open) return;
      if (anim) anim.stop();
      sys.closeOverlays && sys.closeOverlays();
      if (sys.homeEditing && sys.homeEditing()) sys.homeEdit.done();
      open = true;
      const fromApp = sys.state.mode === 'app' && S.active;
      const act = S.active;
      sys.state.mode = 'switcher';
      sys.emit('mode', 'switcher');
      sys.dock.peek(0); sys.dock.setInApp(true);
      S.divider.style.display = 'none';
      const w = sys.wallpaper('home');
      const swWall = U.q('.sw-wall', bg);
      swWall.style.backgroundImage = 'url("' + w.bg + '")'; U.rasterBg(swWall, w.bg, { reuse: true });   // 要再模糊 30px：直接用主屏转好的位图
      build();
      sx = maxX; // 最近的在右边
      prepare();
      bg.classList.add('on'); el.classList.add('on');
      S.homeProgress(1);
      const target = fromApp ? cards.find(c => c.sp === act) : null;
      // 起点：当前 App 全屏（或手势缩放中的状态）
      const starts = cards.map(c => {
        if (c === target) {
          const inst = S.get(c.apps[0]);
          const m = /scale\(([\d.]+)\)/.exec(inst.el.style.transform || '');
          const s0 = m ? +m[1] : 1;
          return { s: s0, x: (1 - s0) * W() / 2, y: (1 - s0) * H() / 2 + (o.fromGesture ? -40 : 0) };
        }
        return null;
      });
      const ends = cards.map(c => cardState(c));
      cards.forEach((c, i) => { if (!starts[i]) placeCard(c, ends[i], 0); });
      anim = NS.spring({ from: 0, to: 1, response: 0.42, damping: 1, onUpdate: p => {
        cards.forEach((c, i) => {
          if (starts[i]) placeCard(c, { s: lerp(starts[i].s, ends[i].s, p), x: lerp(starts[i].x, ends[i].x, p), y: lerp(starts[i].y, ends[i].y, p) });
          else placeCard(c, { s: ends[i].s, x: ends[i].x + (1 - p) * 120, y: ends[i].y }, p);
        });
        bg.style.opacity = String(p); el.style.opacity = String(p);
      }, onDone: () => { el.style.opacity = ''; bg.style.opacity = ''; paint(); } });
    }
    function finish(mode) {
      open = false;
      bg.classList.remove('on'); el.classList.remove('on');
      cardsEl.innerHTML = '';
    }
    function closeSw() { // 回主屏幕
      if (!open) return Promise.resolve();
      if (anim) anim.stop();
      return (anim = NS.spring({ from: 1, to: 0, response: 0.36, damping: 1, onUpdate: p => {
        cards.forEach(c => { if (!c.gone) { const st = cardState(c); placeCard(c, { s: st.s * (0.85 + 0.15 * p), x: st.x, y: st.y + (1 - p) * 60 }, p); } });
        bg.style.opacity = String(p); el.style.opacity = String(p);
        S.homeProgress(p);
      } })).promise.then(() => {
        release(); finish();
        S.active = null; sys.state.mode = 'home'; sys.dock.setInApp(false); sys.emit('mode', 'home');
        bg.style.opacity = ''; el.style.opacity = '';
        S.homeProgress(0); S.layout();
      });
    }
    function pick(c) {
      if (anim) anim.stop();
      const st = cardState(c);
      const keep = c.apps.slice();
      return (anim = NS.spring({ from: 0, to: 1, response: 0.4, damping: 1, onUpdate: p => {
        placeCard(c, { s: lerp(st.s, 1, p), x: lerp(st.x, 0, p), y: lerp(st.y, 0, p) });
        cards.forEach(o => { if (o !== c && !o.gone) placeCard(o, cardState(o), 1 - p); });
        bg.style.opacity = String(1 - p * 0.3);
      } })).promise.then(() => {
        release(keep); finish();
        bg.style.opacity = ''; el.style.opacity = '';
        if (c.kind === 'slide') {
          const ids = S.slide.ids; S.slide.ids = [c.slideId].concat(ids.filter(x => x !== c.slideId)); S.slide.shown = true;
          if (S.active) S.activate(S.active, { instant: true });
          else { sys.state.mode = 'home'; sys.dock.setInApp(false); sys.emit('mode', 'home'); S.homeProgress(0); S.layout(); }
        } else S.activate(c.sp, { instant: true });
      });
    }
    function kill(c) {
      c.gone = true;
      c.apps.forEach(id => S.terminate(id));
      // 重新排布剩下的
      const rest = cards.filter(x => !x.gone);
      if (!rest.length) { closeSw(); return; }
      const old = rest.map(x => ({ x: x.x0 }));
      const s = scale(), gap = 44;
      let x = 0; rest.forEach(cc => { cc.x0 = x; x += cc.w + gap; });
      const total = x - gap, pad = Math.max(40, (W() - total) / 2);
      rest.forEach(cc => { cc.x0 += pad; });
      maxX = Math.max(0, total + pad * 2 - W()); sx = U.clamp(sx, 0, maxX);
      const now = rest.map(cc => cc.x0);
      NS.spring({ from: 0, to: 1, response: 0.36, damping: 1, onUpdate: p => { rest.forEach((cc, i) => { cc.x0 = lerp(old[i].x, now[i], p); }); paint(); } });
      const ce = U.q('.sw-card[data-i="' + cards.indexOf(c) + '"]', cardsEl); if (ce) ce.remove();
    }

    /* ---------- 交互 ---------- */
    sys.G.pan(el, {
      axis: 'any', threshold: 6,
      filter: () => open,
      start(p, e) {
        if (anim) anim.stop();
        const ce = e.target.closest('.sw-card');
        this.card = ce ? cards[+ce.getAttribute('data-i')] : null;
        this.vertical = Math.abs(p.dy) > Math.abs(p.dx);
        if (this.vertical && !this.card) return false;
        this.sx0 = sx;
      },
      move(p) {
        if (this.vertical) { this.card.lift = Math.min(0, p.dy) + Math.max(0, p.dy) * 0.15; placeCard(this.card, cardState(this.card, this.card.lift)); return; }
        sx = NS.rubberBand(this.sx0 - p.dx, 0, maxX, W()); paint();
      },
      end(p) {
        if (this.vertical) {
          const c = this.card;
          if (c.lift < -H() * 0.22 || p.vy < -700) {
            const from = c.lift;
            NS.spring({ from, to: -H(), velocity: p.vy, response: 0.3, damping: 1, onUpdate: v => { c.lift = v; placeCard(c, cardState(c, v)); } }).promise.then(() => kill(c));
          } else NS.spring({ from: c.lift, to: 0, response: 0.3, damping: 0.8, onUpdate: v => { c.lift = v; placeCard(c, cardState(c, v)); } });
          return;
        }
        let target = sx - p.vx * 0.35;
        target = U.clamp(target, 0, maxX);
        anim = NS.spring({ from: sx, to: target, response: 0.5, damping: 1, onUpdate: v => { sx = v; paint(); } });
      },
      tap(p, e) {
        const ce = e.target.closest('.sw-card');
        if (ce) pick(cards[+ce.getAttribute('data-i')]);
        else closeSw();
      }
    });
    el.addEventListener('wheel', e => { if (!open) return; e.preventDefault(); sx = U.clamp(sx + (e.deltaX || e.deltaY), 0, maxX); paint(); }, { passive: false });
    const barDrag = { start() {}, move() {}, end(p) { if (p.dy < -30) closeSw(); } };
    sys.switcher = { open: openSw, close: closeSw, get isOpen() { return open; }, barDrag };
  };
})();
