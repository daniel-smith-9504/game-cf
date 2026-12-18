/* ===========================================================
   ChromeOS · windows.js —— 窗口：Material 标题栏、多任务菜单（拆分/部分/全屏/浮动）、
   贴靠与贴靠组（中间分隔条可拖动）、浮动窗口、虚拟桌面归属、Alt+` 窗口切换
   =========================================================== */
(function () {
  'use strict';
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.chromeos = OSSim.ns.chromeos || {};
  const { h, q, qa, esc, clamp } = OSSim.u;
  const ic = (n, c) => NS.ic(n, c);
  const SHELF = 48;

  NS.windows = { init(S) {
    const ctx = S.ctx;
    const layer = q('.cr-wm', S.root);
    let deskSeq = 0;
    S.resetDesks = () => { S.desks = [{ id: 'd' + (++deskSeq), name: '桌面 1' }]; S.curDesk = S.desks[0].id; S.emit('desks'); };
    S.resetDesks();
    S.deskIndex = () => S.desks.findIndex(d => d.id === S.curDesk);

    /* 工作区：去掉文件架（自动隐藏时铺满） */
    S.bounds = function () {
      const W = S.ctx.screen.w, H = S.ctx.screen.h, p = S.set.shelfPos, a = S.set.shelfAuto;
      if (a) return { x: 0, y: 0, w: W, h: H };
      if (p === 'left') return { x: SHELF, y: 0, w: W - SHELF, h: H };
      if (p === 'right') return { x: 0, y: 0, w: W - SHELF, h: H };
      return { x: 0, y: 0, w: W, h: H - SHELF };
    };

    function frame(win) {
      const o = win.opts;
      return '<div class="cr-frame"><div class="cr-cap" data-wm-drag>' +
        '<span class="cap-ic" data-wm-icon>' + (win.icon || '') + '</span><span class="cap-t" data-wm-title>' + esc(win.title) + '</span>' +
        '<div class="cap-slot"></div><div class="cap-btns" data-wm-nodrag>' +
        (o.minimizable !== false ? '<button class="cap-b" data-wm-min title="最小化">' + ic('minimize') + '</button>' : '') +
        (o.maximizable !== false ? '<button class="cap-b cap-max" data-a="max" title="最大化">' + ic('crop_square') + '</button>' : '') +
        '<button class="cap-b cap-x" data-wm-close title="关闭">' + ic('close') + '</button></div></div>' +
        '<div class="cr-wbody" data-wm-body></div></div>';
    }

    const wm = S.wm = OSSim.WM.create({
      layer, bounds: () => S.bounds(), frame, snap: true, dblclick: 'max',
      minimizeTarget: win => { const b = S.shelfIconEl && S.shelfIconEl(win.app); return b ? b.getBoundingClientRect() : null; }
    });
    S.windowsOf = app => wm.findAll(app);
    S.deskWins = (id) => wm.list().filter(w => w.data.desk === (id || S.curDesk));

    /* ---------- 打开窗口 ---------- */
    S.openWindow = function (def, opts) {
      if (def.single) {
        const ex = wm.list().find(w => w.app === def.id);
        if (ex) {
          if (ex.data.desk !== S.curDesk) S.switchDesk(S.desks.findIndex(d => d.id === ex.data.desk));
          if (ex.state === 'min') ex.restore(); ex.focus();
          if (def.reuse) def.reuse(ex, opts || {});
          return ex;
        }
      }
      const iconHtml = '<img src="' + S.iconUrl(def.id) + '" alt="">';
      const closers = [], guards = [];
      const b = S.bounds();
      const w = Math.min(def.w || 800, b.w - 40), hh = Math.min(def.h || 560, b.h - 40);
      const win = wm.open({
        app: def.id, title: def.title || def.name, icon: iconHtml, w, h: hh, minW: def.minW || 360, minH: def.minH || 260,
        resizable: def.resizable !== false, maximizable: def.resizable !== false, cls: 'cr-win' + (def.winCls ? ' ' + def.winCls : ''),
        state: opts && opts.max ? 'max' : def.state, center: true,
        data: { desk: S.curDesk, opts: opts || {} },
        onClose: () => { for (const c of guards) { try { if (c() === false) return false; } catch (e) { console.error(e); } } }
      });
      const api = {
        S, win, def, opts: opts || {}, body: win.body,
        cap: q('.cap-slot', win.el),
        setTitle: t => win.setTitle(t),
        close: () => win.close(true),
        onClose: fn => { closers.push(() => { fn(); }); },
        guard: fn => { guards.push(fn); },        // 返回 false 可阻止关闭
        menu: (items, pos, o) => NS.ui.menu(items, pos, o),
        point: e => NS.ui.point(e)
      };
      win.api = api;
      win.on('close', () => { closers.forEach(c => { try { c(); } catch (e) { console.error(e); } }); });
      try { def.render(win.body, api); } catch (e) { console.error('[chromeos ' + def.id + ']', e); win.body.innerHTML = '<div class="cr-empty-page"><div class="t">应用出错</div><div class="d">' + esc(e.message) + '</div></div>'; }
      if (def.capHeight) win.el.style.setProperty('--cap-h', def.capHeight + 'px');
      if (def.capClass) q('.cr-cap', win.el).classList.add(def.capClass);
      S.emit('windows');
      return win;
    };

    /* ---------- 多任务菜单（悬停/点击最大化按钮） ---------- */
    let mtClose = null, mtTimer = null;
    function multitask(win, btn) {
      if (mtClose) mtClose();
      const fl = win.data.float;
      const el = h('<div class="cr-mt"><div class="mt-row">' +
        '<div class="mt-o" data-m="split"><div class="mt-ic split"><span data-m="left"></span><span data-m="right"></span></div><span>拆分</span></div>' +
        '<div class="mt-o" data-m="partial"><div class="mt-ic partial"><span data-m="pl"></span><span data-m="pr"></span></div><span>部分</span></div>' +
        '<div class="mt-o" data-m="full"><div class="mt-ic full" data-m="full"><span></span></div><span>' + (win.state === 'max' ? '退出全屏' : '全屏') + '</span></div>' +
        '<div class="mt-o" data-m="float"><div class="mt-ic float" data-m="float"><span></span></div><span>' + (fl ? '取消浮动' : '浮动') + '</span></div></div></div>');
      el.addEventListener('click', e => {
        const t = e.target.closest('[data-m]'); if (!t) return;
        const m = t.getAttribute('data-m');
        mtClose && mtClose();
        if (m === 'left' || m === 'split') S.snap(win, 'left');
        else if (m === 'right') S.snap(win, 'right');
        else if (m === 'pl' || m === 'partial') S.snap(win, 'left', 2 / 3);
        else if (m === 'pr') S.snap(win, 'right', 2 / 3);
        else if (m === 'full') { if (win.data.float) S.toggleFloat(win); win.toggleMax(); }
        else if (m === 'float') S.toggleFloat(win);
      });
      el.addEventListener('pointerleave', () => { mtTimer = setTimeout(() => mtClose && mtClose(), 500); });
      el.addEventListener('pointerenter', () => clearTimeout(mtTimer));
      mtClose = OSSim.u.popup(el, { anchor: btn, side: 'bottom', align: 'end', gap: 6 }, { onClose: () => { mtClose = null; } });
    }
    ctx.listen(layer, 'click', e => {
      const b = e.target.closest('.cap-max'); if (!b) return;
      const win = wm.byId(b.closest('.wm-win').getAttribute('data-wid'));
      if (!win) return;
      e.stopPropagation(); clearTimeout(mtTimer); if (mtClose) mtClose();
      if (win.data.float) S.toggleFloat(win);
      win.toggleMax();
    });
    ctx.listen(layer, 'pointerover', e => {
      const b = e.target.closest('.cap-max'); if (!b || mtClose) return;
      clearTimeout(mtTimer);
      mtTimer = setTimeout(() => { const win = wm.byId(b.closest('.wm-win').getAttribute('data-wid')); if (win && b.matches(':hover')) multitask(win, b); }, 550);
    });
    ctx.listen(layer, 'pointerout', e => { if (e.target.closest && e.target.closest('.cap-max')) clearTimeout(mtTimer); });

    /* ---------- 贴靠 ---------- */
    S.groups = [];
    const groupOf = w => S.groups.find(g => g.a === w || g.b === w);
    function dissolve(w) { const g = groupOf(w); if (!g) return; S.groups.splice(S.groups.indexOf(g), 1); g.div.remove(); }
    function placeGroup(g) {
      const b = S.bounds(), x = Math.round(b.x + b.w * g.ratio);
      g.a.setRect({ x: b.x, y: b.y, w: x - b.x, h: b.h }); g.b.setRect({ x, y: b.y, w: b.x + b.w - x, h: b.h });
      g.a.snapped = g.a.snapped || g.a.rect; g.b.snapped = g.b.snapped || g.b.rect;
      Object.assign(g.div.style, { left: (x - 6) + 'px', top: b.y + 'px', height: b.h + 'px' });
      g.div.style.zIndex = Math.max(+g.a.el.style.zIndex || 0, +g.b.el.style.zIndex || 0) + 1;
      g.div.classList.toggle('hidden', g.a.state === 'min' || g.b.state === 'min' || g.a.data.desk !== S.curDesk);
    }
    function makeGroup(a, b2) {
      dissolve(a); dissolve(b2);
      const g = { a, b: b2, ratio: (a.rect.w) / S.bounds().w, div: h('<div class="cr-divider" title="拖动可调整两个窗口的大小"><span></span></div>') };
      layer.appendChild(g.div);
      OSSim.u.drag(g.div, {
        start: () => { layer.classList.add('wm-dragging'); g.div.classList.add('drag'); },
        move: (e, p) => { const bb = S.bounds(); g.ratio = clamp((NS.ui.point(e).x - bb.x) / bb.w, 0.25, 0.75); placeGroup(g); },
        end: () => { layer.classList.remove('wm-dragging'); g.div.classList.remove('drag'); }
      });
      S.groups.push(g); placeGroup(g);
      S.toast('已建立贴靠组：两个窗口会一起移动和调整大小', { icon: 'vertical_split', ms: 2600 });
    }
    S.snap = function (win, side, ratio) {
      ratio = ratio || 0.5;
      if (win.data.float) S.toggleFloat(win, true);
      if (win.state === 'max') win.unmaximize();
      if (win.state === 'min') win.restore();
      const b = S.bounds(), lw = Math.round(b.w * (side === 'left' ? ratio : 1 - ratio));
      const prev = win.snapped || Object.assign({}, win.rect);
      win.el.classList.add('wm-anim-rect'); setTimeout(() => win.el.classList.remove('wm-anim-rect'), 260);
      win.setRect(side === 'left' ? { x: b.x, y: b.y, w: lw, h: b.h } : { x: b.x + lw, y: b.y, w: b.w - lw, h: b.h });
      win.snapped = prev; win._crSnap = side;
      win.focus();
      afterSnap(win, side);
    };
    function afterSnap(win, side) {
      dissolve(win);
      const other = S.deskWins().find(w => w !== win && w._crSnap && w._crSnap !== side && w.state !== 'min' && !groupOf(w));
      if (other) { const a = side === 'left' ? win : other; makeGroup(a, a === win ? other : win); return; }
      const rest = S.deskWins().filter(w => w !== win && w.state !== 'min' || (w !== win && w.data.desk === S.curDesk));
      if (rest.filter(w => w !== win).length) S.splitPick && S.splitPick(win, side);
    }
    /* WM 自己的拖到边缘贴靠：在 move 事件里识别 */
    wm.on('move', win => {
      if (win.snapped && !win._crSnap && win.state === 'normal') {
        const b = S.bounds(); const side = Math.abs(win.rect.x - b.x) < 2 ? 'left' : 'right';
        win._crSnap = side; setTimeout(() => afterSnap(win, side), 280);
      } else if (!win.snapped && win._crSnap) { win._crSnap = null; dissolve(win); }
      const g = groupOf(win); if (g && !win.snapped) dissolve(win);
    });
    wm.on('resize', win => { const g = groupOf(win); if (g) { const b = S.bounds(); g.ratio = clamp((g.a.rect.w) / b.w, .2, .8); placeGroup(g); } });
    wm.on('state', win => { if (win.state === 'max') { win._crSnap = null; dissolve(win); } S.groups.forEach(placeGroup); S.emit('windows'); });
    wm.on('focus', win => {
      const g = win && groupOf(win);
      if (g && !g._raising) { g._raising = true; const o = g.a === win ? g.b : g.a; if (o.state !== 'min') { o.el.style.zIndex = +win.el.style.zIndex - 1; } g._raising = false; placeGroup(g); }
      S.emit('windows');
    });
    wm.on('close', win => { dissolve(win); S.emit('windows'); });
    wm.on('open', () => S.emit('windows'));
    wm.on('title', () => S.emit('windows'));
    S.groupOf = groupOf;
    S.relayoutGroups = () => S.groups.forEach(placeGroup);
    S.on('resize', () => S.groups.forEach(placeGroup));
    S.on('set:shelfPos', () => { wm.relayout(); S.groups.forEach(placeGroup); });
    S.on('set:shelfAuto', () => { wm.relayout(); S.groups.forEach(placeGroup); });

    /* ---------- 浮动 ---------- */
    S.toggleFloat = function (win, silent) {
      if (win.data.float) {
        win.data.float = false; win.el.classList.remove('cr-float');
        win.setRect(win.data.floatPrev || win.rect);
      } else {
        S.deskWins().forEach(w => { if (w !== win && w.data.float) S.toggleFloat(w, true); });
        if (win.state === 'max') win.unmaximize();
        dissolve(win); win._crSnap = null; win.snapped = null;
        win.data.floatPrev = Object.assign({}, win.rect);
        const b = S.bounds(), fw = Math.max(win.opts.minW, Math.min(420, b.w * .32)), fh = Math.max(win.opts.minH, Math.min(320, b.h * .45));
        win.el.classList.add('wm-anim-rect'); setTimeout(() => win.el.classList.remove('wm-anim-rect'), 260);
        win.setRect({ x: b.x + b.w - fw - 12, y: b.y + b.h - fh - 12, w: fw, h: fh });
        win.data.float = true; win.el.classList.add('cr-float');
        if (!silent) S.toast('窗口已浮动，会一直显示在其他窗口上方', { icon: 'picture_in_picture_alt', ms: 2400 });
      }
      win.focus();
    };

    /* ---------- 桌面归属 ---------- */
    S.paintDesks = function () {
      wm.list().forEach(w => w.el.classList.toggle('cr-off-desk', w.data.desk !== S.curDesk));
      S.groups.forEach(placeGroup);
      const top = wm.list().filter(w => w.data.desk === S.curDesk && w.state !== 'min').sort((a, b) => b.el.style.zIndex - a.el.style.zIndex)[0];
      if (top) top.focus(); else wm.blurAll();
      S.emit('windows');
    };
    S.moveToDesk = function (win, id) {
      if (!S.desks.find(d => d.id === id)) return;
      dissolve(win); win.data.desk = id; S.paintDesks(); S.emit('desks');
    };

    /* ---------- Alt+` 窗口切换 ---------- */
    let cyc = null;
    S.cycling = () => !!cyc;
    S.cycleWindows = function (dir) {
      const list = wm.list().filter(w => w.data.desk === S.curDesk).sort((a, b) => b.el.style.zIndex - a.el.style.zIndex);
      if (!list.length) return;
      if (!cyc) {
        const el = h('<div class="cr-cycle"><div class="cy-row"></div></div>');
        q('.cy-row', el).innerHTML = list.map((w, i) => '<div class="cy-it" data-i="' + i + '"><div class="cy-h"><img src="' + S.iconUrl(w.app) + '"><span>' + esc(w.title) + '</span></div><div class="cy-prev"></div></div>').join('');
        qa('.cy-prev', el).forEach((p, i) => {
          const w = list[i], r = w.rect, sc = Math.min(220 / r.w, 140 / r.h);
          const cl = w.el.cloneNode(true); cl.classList.remove('wm-min', 'cr-off-desk', 'wm-active');
          cl.querySelectorAll('iframe').forEach(f => f.remove());
          Object.assign(cl.style, { left: 0, top: 0, transform: 'scale(' + sc + ')', transformOrigin: '0 0', position: 'absolute', zIndex: 1, visibility: 'visible', pointerEvents: 'none' });
          p.style.width = Math.round(r.w * sc) + 'px'; p.style.height = Math.round(r.h * sc) + 'px';
          p.appendChild(cl);
        });
        el.addEventListener('click', e => { const it = e.target.closest('.cy-it'); if (it) { cyc.i = +it.getAttribute('data-i'); S.cycleCommit(); } });
        S.desktop.appendChild(el);
        cyc = { el, list, i: 0 };
      }
      cyc.i = (cyc.i + dir + cyc.list.length) % cyc.list.length;
      qa('.cy-it', cyc.el).forEach((x, i) => x.classList.toggle('on', i === cyc.i));
    };
    S.cycleCommit = function () { if (!cyc) return; const w = cyc.list[cyc.i]; cyc.el.remove(); cyc = null; if (w) { if (w.state === 'min') w.restore(); w.focus(); } };
    S.cycleCancel = function () { if (!cyc) return; cyc.el.remove(); cyc = null; };
  } };
})();
