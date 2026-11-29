/* ===========================================================
   ChromeOS · overview.js —— 概览模式（窗口平铺 + 顶部"桌面"栏）、虚拟桌面、
   贴靠后另一半屏的窗口挑选（拆分视图）
   =========================================================== */
(function () {
  'use strict';
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.chromeos = OSSim.ns.chromeos || {};
  const { h, q, qa, esc, clamp } = OSSim.u;
  const ic = (n, c) => NS.ic(n, c);

  NS.overview = { init(S) {
    const ovl = q('.cr-ovl', S.root);
    let st = null; // { items:[{win, el, rect}], half }

    /* ---------- 网格布局 ---------- */
    function layout(wins, area) {
      const n = wins.length; if (!n) return [];
      const cols = Math.ceil(Math.sqrt(n * area.w / area.h / 1.4));
      const rows = Math.ceil(n / cols);
      const cw = area.w / cols, ch = area.h / rows, out = [];
      wins.forEach((w, i) => {
        const r = Math.floor(i / cols), c = i % cols, inRow = r === rows - 1 ? n - r * cols : cols;
        const off = (cols - inRow) * cw / 2;
        const sc = Math.min((cw - 36) / w.rect.w, (ch - 56) / w.rect.h, 0.8);
        const tw = w.rect.w * sc, th = w.rect.h * sc;
        out.push({ x: area.x + off + c * cw + (cw - tw) / 2, y: area.y + r * ch + (ch - th) / 2 + 12, w: tw, h: th, sc });
      });
      return out;
    }
    function deskThumb(d) {
      const wins = S.deskWins(d.id).filter(w => w.state !== 'min');
      const W = S.ctx.screen.w, H = S.ctx.screen.h, sc = 120 / W;
      return '<div class="dk-mini" style="background-image:url(&quot;' + S.wallUrl() + '&quot;)">' + wins.sort((a, b) => a.el.style.zIndex - b.el.style.zIndex).map(w =>
        '<div class="dk-w" style="left:' + (w.rect.x * sc) + 'px;top:' + (w.rect.y * sc) + 'px;width:' + (w.rect.w * sc) + 'px;height:' + (w.rect.h * sc) + 'px"><img src="' + S.iconUrl(w.app) + '"></div>').join('') + '</div>';
      void H;
    }
    function paintBar() {
      if (!st) return;
      const bar = q('.ov-desks', ovl);
      bar.innerHTML = S.desks.map((d, i) => '<div class="ov-dk' + (d.id === S.curDesk ? ' cur' : '') + '" data-d="' + d.id + '">' + deskThumb(d) +
        (S.desks.length > 1 ? '<button class="dk-x" title="关闭桌面">' + ic('close') + '</button>' : '') +
        '<input class="dk-n" value="' + esc(d.name) + '" spellcheck="false" maxlength="24"></div>').join('') +
        (S.desks.length < 8 ? '<div class="ov-dk new" data-new="1"><div class="dk-mini add">' + ic('add') + '</div><span class="dk-n">新建桌面</span></div>' : '');
    }
    function placeItems() {
      if (!st) return;
      const W = S.ctx.screen.w, b = S.bounds();
      const area = st.half ? { x: st.half === 'left' ? b.x + b.w / 2 : b.x, y: b.y + 24, w: b.w / 2, h: b.h - 48 } : { x: b.x + 24, y: 150, w: Math.min(W, b.w) - 48, h: b.h - 150 - 16 };
      const wins = S.deskWins().filter(w => !(st.half && w === st.keep));
      const pos = layout(wins, area);
      st.items = wins.map((w, i) => ({ win: w, p: pos[i] }));
      qa('.ov-item', ovl).forEach(e => e.remove());
      st.items.forEach(it => {
        const w = it.win, p = it.p;
        w.el.classList.add('cr-ov');
        w.el.style.transformOrigin = '0 0';
        w.el.style.transform = 'translate(' + (p.x - w.rect.x) + 'px,' + (p.y - w.rect.y) + 'px) scale(' + p.sc + ')';
        const lab = h('<div class="ov-item" data-wid="' + w.id + '" style="left:' + p.x + 'px;top:' + (p.y - 34) + 'px;width:' + p.w + 'px;height:' + (p.h + 34) + 'px">' +
          '<div class="ov-h"><img src="' + S.iconUrl(w.app) + '"><span>' + esc(w.title) + '</span><button class="ov-x" title="关闭">' + ic('close') + '</button></div><div class="ov-hit"></div></div>');
        ovl.appendChild(lab);
        bindItem(lab, w);
      });
      const empty = q('.ov-empty', ovl);
      empty.style.display = wins.length ? 'none' : '';
    }
    function bindItem(lab, w) {
      q('.ov-x', lab).addEventListener('click', e => { e.stopPropagation(); w.close(); setTimeout(() => { if (st) { if (!S.deskWins().length && !st.half) close(); else placeItems(); } }, 220); });
      let target = null, sideDrop = null;
      OSSim.u.drag(lab, {
        threshold: 6, filter: e => !e.target.closest('.ov-x'),
        tap: () => select(w),
        start: () => { lab.classList.add('drag'); w.el.classList.add('cr-ov-drag'); },
        move: (e, p) => {
          const it = st.items.find(x => x.win === w); if (!it) return;
          w.el.style.transform = 'translate(' + (it.p.x - w.rect.x + p.dx) + 'px,' + (it.p.y - w.rect.y + p.dy) + 'px) scale(' + it.p.sc + ')';
          lab.style.transform = 'translate(' + p.dx + 'px,' + p.dy + 'px)';
          const el = document.elementsFromPoint(e.clientX, e.clientY).find(x => x.classList && x.classList.contains('ov-dk'));
          qa('.ov-dk', ovl).forEach(x => x.classList.toggle('drop', x === el));
          target = el;
          const pt = NS.ui.point(e), W = S.ctx.screen.w;
          sideDrop = !st.half && pt.y > 150 ? (pt.x < 60 ? 'left' : pt.x > W - 60 ? 'right' : null) : null;
          q('.ov-snaphint', ovl).className = 'ov-snaphint' + (sideDrop ? ' ' + sideDrop : '');
        },
        end: () => {
          lab.classList.remove('drag'); w.el.classList.remove('cr-ov-drag');
          q('.ov-snaphint', ovl).className = 'ov-snaphint';
          if (target) {
            /* 拖到"新建桌面"：直接用新桌面的 id（原来去旧的桌面栏里找新桌面，找不到，窗口没移过去） */
            let id = target.getAttribute('data-d');
            if (target.hasAttribute('data-new')) { const nd = S.addDesk(); id = nd && nd.id; }
            qa('.ov-dk', ovl).forEach(x => x.classList.remove('drop'));
            if (id && id !== w.data.desk) { w.el.classList.remove('cr-ov'); w.el.style.transform = ''; S.moveToDesk(w, id); }
            target = null; paintBar(); placeItems(); return;
          }
          if (sideDrop) { const side = sideDrop; sideDrop = null; close(true); S.snap(w, side); return; }
          placeItems();
        }
      });
    }
    function select(w) {
      if (st && st.half) { const keep = st.keep, side = st.half === 'left' ? 'right' : 'left'; close(true); S.snap(w, side); keep.focus(); return; }
      close(); if (w.state === 'min') w.restore(); w.focus();
    }

    /* ---------- 打开 / 关闭 ---------- */
    function open(half, keep) {
      if (st) return;
      S.closeBubbles && S.closeBubbles();
      st = { half, keep, items: [] };
      ovl.innerHTML = (half ? '' : '<div class="ov-desks"></div>') + '<div class="ov-empty"' + (half ? ' style="display:none"' : '') + '>没有最近使用的项目</div><div class="ov-snaphint"></div>' +
        (half ? '<div class="ov-halfbg ' + half + '"></div>' : '');
      ovl.classList.add('on'); ovl.classList.toggle('half', !!half);
      S.desktop.classList.add('cr-in-ov');
      S.wm.list().forEach(w => { if (w.data.desk === S.curDesk && w.state === 'min') { w.el.classList.add('cr-ov-min'); } });
      if (!half) paintBar();
      placeItems();
      S.emit('overview', true);
    }
    function close(instant) {
      if (!st) return;
      S.wm.list().forEach(w => { w.el.classList.remove('cr-ov', 'cr-ov-min'); w.el.style.transform = ''; });
      ovl.classList.remove('on', 'half'); ovl.innerHTML = '';
      S.desktop.classList.remove('cr-in-ov');
      st = null;
      S.emit('overview', false);
      void instant;
    }
    S.overviewOpen = () => open();
    S.overviewClose = close;
    S.overviewToggle = () => (st ? close() : open());
    S.inOverview = () => !!st;
    S.splitPick = (win, side) => { const others = S.deskWins().filter(w => w !== win); if (!others.length) return; open(side, win); };

    ovl.addEventListener('click', e => {
      if (!st) return;
      const dk = e.target.closest('.ov-dk');
      if (e.target.closest('.dk-x')) { const id = dk.getAttribute('data-d'); deskCloseMenu(id, e.target.closest('.dk-x')); return; }
      if (dk && !e.target.closest('.dk-n')) {
        if (dk.hasAttribute('data-new')) { S.addDesk(); paintBar(); return; }
        const i = S.desks.findIndex(d => d.id === dk.getAttribute('data-d'));
        close(); S.switchDesk(i); return;
      }
      if (dk && dk.hasAttribute('data-new')) { S.addDesk(); paintBar(); return; }
      if (e.target === ovl || e.target.classList.contains('ov-empty') || e.target.classList.contains('ov-halfbg')) close();
    });
    ovl.addEventListener('change', e => {
      const inp = e.target.closest('.dk-n'); if (!inp || inp.tagName !== 'INPUT') return;
      const d = S.desks.find(x => x.id === inp.closest('.ov-dk').getAttribute('data-d'));
      if (d) { d.name = inp.value.trim() || d.name; S.emit('desks'); }
    });
    ovl.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.classList.contains('dk-n')) e.target.blur(); });
    S.ctx.listen(window, 'keydown', e => { if (st && e.key === 'Escape') { e.preventDefault(); close(); } });
    S.on('windows', () => { if (st && !S.cycling()) { /* 窗口变化时重排 */ } });

    function deskCloseMenu(id, anchor) {
      const n = S.deskWins(id).length;
      NS.ui.menu([
        { label: '合并桌面', icon: 'call_merge', action: () => { S.removeDesk(id, true); paintBar(); placeItems(); } },
        { label: n ? '关闭桌面和 ' + n + ' 个窗口' : '关闭桌面', icon: 'delete', action: () => { S.removeDesk(id, false); paintBar(); placeItems(); } }
      ], { anchor, side: 'bottom', align: 'start', gap: 4 });
    }

    /* ---------- 虚拟桌面 ---------- */
    S.addDesk = function () {
      if (S.desks.length >= 8) { S.toast('最多可以创建 8 个桌面'); return null; }
      let n = S.desks.length + 1; while (S.desks.some(d => d.name === '桌面 ' + n)) n++;
      const d = { id: 'd' + Date.now().toString(36) + S.desks.length, name: '桌面 ' + n };
      S.desks.push(d); S.emit('desks'); return d;
    };
    S.removeDesk = function (id, merge) {
      if (S.desks.length < 2) return;
      const i = S.desks.findIndex(d => d.id === id); if (i < 0) return;
      const to = S.desks[i === 0 ? 1 : i - 1];
      S.deskWins(id).forEach(w => { if (merge) w.data.desk = to.id; else w.close(true); });
      S.desks.splice(i, 1);
      if (S.curDesk === id) S.curDesk = to.id;
      S.paintDesks(); S.emit('desks');
    };
    S.switchDesk = function (i) {
      i = clamp(i, 0, S.desks.length - 1);
      const d = S.desks[i]; if (!d || d.id === S.curDesk) { if (d && st) { close(); } return; }
      const dir = i > S.deskIndex() ? 1 : -1;
      const wmEl = q('.cr-wm', S.root);
      wmEl.classList.remove('desk-in-l', 'desk-in-r'); void wmEl.offsetWidth;
      S.curDesk = d.id; S.paintDesks();
      wmEl.classList.add(dir > 0 ? 'desk-in-r' : 'desk-in-l');
      setTimeout(() => wmEl.classList.remove('desk-in-l', 'desk-in-r'), 400);
      if (st) { paintBar(); placeItems(); }
      S.toast(d.name, { icon: 'view_carousel', ms: 1200 });
      S.emit('desks');
    };
  } };
})();
