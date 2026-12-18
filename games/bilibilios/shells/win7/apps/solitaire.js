/* ===========================================================
   Win7 · 纸牌（Klondike，翻 1 张；拖放、双击收牌、撤消、计分计时；牌面自绘）
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.win7;
  const SUITS = ['♠', '♥', '♦', '♣'], RANKS = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
  const red = s => s === 1 || s === 2;

  function render(body, api) {
    const { sys, win } = api;
    let st, undo = [], timer = 0, t0 = 0, cw = 80, chh = 112, gap = 12;
    body.innerHTML = '<div class="so"><div class="so-mb"></div><div class="so-board"></div><div class="so-sb"><span class="so-score">分数: 0</span><span class="so-time">时间: 0:00</span></div></div>';
    const board = body.querySelector('.so-board');
    function deal() {
      const deck = []; for (let s = 0; s < 4; s++) for (let r = 1; r <= 13; r++) deck.push({ s, r, up: false });
      for (let i = deck.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [deck[i], deck[j]] = [deck[j], deck[i]]; }
      st = { stock: [], waste: [], found: [[], [], [], []], tab: [[], [], [], [], [], [], []], score: 0, moves: 0 };
      for (let c = 0; c < 7; c++) for (let k = 0; k <= c; k++) { const card = deck.pop(); card.up = k === c; st.tab[c].push(card); }
      st.stock = deck; undo = [];
      clearInterval(timer); t0 = 0; draw();
    }
    const snap = () => { undo.push(JSON.stringify(st)); if (undo.length > 100) undo.shift(); };
    function startClock() { if (!t0) { t0 = Date.now(); timer = setInterval(stat, 1000); } }
    function stat() { const s = t0 ? Math.floor((Date.now() - t0) / 1000) : 0; body.querySelector('.so-time').textContent = '时间: ' + Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); body.querySelector('.so-score').textContent = '分数: ' + st.score; }
    function layout() {
      const W = board.clientWidth || 700;
      cw = Math.max(48, Math.min(96, Math.floor((W - gap * 8) / 7))); chh = Math.round(cw * 1.4);
    }
    const X = c => gap + c * (cw + gap);
    function cardHtml(card, x, y, z, pile, idx) {
      if (!card.up) return '<div class="so-c back" style="left:' + x + 'px;top:' + y + 'px;z-index:' + z + ';width:' + cw + 'px;height:' + chh + 'px" data-p="' + pile + '" data-i="' + idx + '"></div>';
      const r = RANKS[card.r], s = SUITS[card.s];
      const face = card.r > 10 ? '<div class="fc">' + r + '<span>' + s + '</span></div>' : '<div class="pip">' + s + '</div>';
      return '<div class="so-c' + (red(card.s) ? ' red' : '') + '" style="left:' + x + 'px;top:' + y + 'px;z-index:' + z + ';width:' + cw + 'px;height:' + chh + 'px;font-size:' + Math.round(cw / 5.5) + 'px" data-p="' + pile + '" data-i="' + idx + '">' +
        '<div class="ix">' + r + '<br>' + s + '</div>' + face + '<div class="ix b">' + r + '<br>' + s + '</div></div>';
    }
    function draw() {
      layout();
      let html = '';
      const slot = (x, y, cls, p) => '<div class="so-slot ' + cls + '" data-p="' + p + '" style="left:' + x + 'px;top:' + y + 'px;width:' + cw + 'px;height:' + chh + 'px"></div>';
      html += slot(X(0), gap, 'stock' + (st.stock.length ? '' : ' empty'), 'stock');
      st.stock.forEach((c, i) => { if (i >= st.stock.length - 3) html += cardHtml({ up: false }, X(0) + (i - st.stock.length + 3) * 0, gap, i + 1, 'stock', i); });
      html += slot(X(1), gap, '', 'waste');
      const w = st.waste;
      w.forEach((c, i) => { if (i >= w.length - 3) html += cardHtml(c, X(1) + Math.max(0, i - w.length + 3) * Math.round(cw * 0.22), gap, i + 1, 'waste', i); });
      for (let f = 0; f < 4; f++) { html += slot(X(3 + f), gap, 'found', 'f' + f); st.found[f].forEach((c, i) => { html += cardHtml(c, X(3 + f), gap, i + 1, 'f' + f, i); }); }
      const ty = gap * 2 + chh;
      for (let t = 0; t < 7; t++) {
        html += slot(X(t), ty, '', 't' + t);
        let y = ty;
        st.tab[t].forEach((c, i) => { html += cardHtml(c, X(t), y, i + 1, 't' + t, i); y += c.up ? Math.round(chh * 0.26) : Math.round(chh * 0.1); });
      }
      board.innerHTML = html; stat();
    }
    const pileOf = p => p === 'waste' ? st.waste : p === 'stock' ? st.stock : p[0] === 'f' ? st.found[+p[1]] : st.tab[+p[1]];
    function canFound(card, f) { const pile = st.found[f]; if (!pile.length) return card.r === 1; const top = pile[pile.length - 1]; return top.s === card.s && card.r === top.r + 1; }
    function canTab(card, t) { const pile = st.tab[t]; if (!pile.length) return card.r === 13; const top = pile[pile.length - 1]; return top.up && red(top.s) !== red(card.s) && card.r === top.r - 1; }
    function flipTops() { st.tab.forEach(p => { if (p.length && !p[p.length - 1].up) { p[p.length - 1].up = true; st.score += 5; } }); }
    function move(from, idx, to) {
      const src = pileOf(from), cards = src.slice(idx), dst = pileOf(to);
      snap(); startClock();
      src.splice(idx); cards.forEach(c => dst.push(c));
      if (to[0] === 'f') st.score += 10; if (from === 'waste' && to[0] === 't') st.score += 5; if (from[0] === 'f') st.score = Math.max(0, st.score - 15);
      st.moves++; flipTops(); draw(); checkWin();
    }
    function autoFound(from, idx) {
      const src = pileOf(from); if (idx !== src.length - 1) return false;
      const card = src[idx];
      for (let f = 0; f < 4; f++) if (canFound(card, f)) { move(from, idx, 'f' + f); return true; }
      return false;
    }
    function checkWin() {
      if (st.found.every(p => p.length === 13)) {
        clearInterval(timer);
        const s = Math.floor((Date.now() - t0) / 1000), stats = sys.store.get('sol.stats', { played: 0, won: 0 }); stats.played++; stats.won++; sys.store.set('sol.stats', stats);
        board.classList.add('won');
        setTimeout(() => api.msg({ title: '游戏胜利', icon: 'none', inst: '恭喜，您赢了！', text: '时间: ' + s + ' 秒\n分数: ' + st.score + '\n已胜游戏: ' + stats.won, buttons: ['退出', '再玩一局'], def: 1 }).then(r => { board.classList.remove('won'); if (r === '退出') win.close(); else deal(); }), 600);
      }
    }
    board.addEventListener('click', e => {
      const el = e.target.closest('[data-p]'); if (!el) return;
      if (el.getAttribute('data-p') === 'stock') {
        snap(); startClock();
        if (st.stock.length) { const c = st.stock.pop(); c.up = true; st.waste.push(c); }
        else { st.stock = st.waste.reverse().map(c => (c.up = false, c)); st.waste = []; st.score = Math.max(0, st.score - 100); }
        draw();
      }
    });
    board.addEventListener('dblclick', e => { const el = e.target.closest('.so-c:not(.back)'); if (el) autoFound(el.getAttribute('data-p'), +el.getAttribute('data-i')); });
    board.addEventListener('pointerdown', e => {
      const el = e.target.closest('.so-c:not(.back)'); if (!el || e.button !== 0) return;
      const from = el.getAttribute('data-p'), idx = +el.getAttribute('data-i');
      if (from === 'stock') return;
      if (from === 'waste' && idx !== st.waste.length - 1) return;
      if (from[0] === 'f' && idx !== pileOf(from).length - 1) return;
      const group = Array.from(board.querySelectorAll('.so-c[data-p="' + from + '"]')).filter(c => +c.getAttribute('data-i') >= idx);
      const s = OSSim.screen.scale || 1;
      const sx = e.clientX, sy = e.clientY, orig = group.map(c => [c, parseFloat(c.style.left), parseFloat(c.style.top), c.style.zIndex]);
      let moved = false;
      const mv = ev => {
        const dx = (ev.clientX - sx) / s, dy = (ev.clientY - sy) / s;
        if (!moved && Math.abs(dx) + Math.abs(dy) < 4) return;
        moved = true;
        orig.forEach(([c, x, y], i) => { c.style.left = x + dx + 'px'; c.style.top = y + dy + 'px'; c.style.zIndex = 500 + i; c.classList.add('drag'); });
      };
      const up = ev => {
        window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up);
        if (!moved) return;
        const card = pileOf(from)[idx];
        const cx = parseFloat(group[0].style.left) + cw / 2, cy = parseFloat(group[0].style.top) + chh / 2;
        let target = null;
        for (let f = 0; f < 4 && group.length === 1; f++) if (Math.abs(cx - (X(3 + f) + cw / 2)) < cw * 0.7 && Math.abs(cy - (gap + chh / 2)) < chh * 0.7 && canFound(card, f)) target = 'f' + f;
        if (!target) {
          let best = null, bd = 1e9;
          for (let t = 0; t < 7; t++) { if ('t' + t === from) continue; const d = Math.abs(cx - (X(t) + cw / 2)); if (d < cw * 0.8 && d < bd && canTab(card, t)) { bd = d; best = 't' + t; } }
          target = best;
        }
        if (target) move(from, idx, target);
        else orig.forEach(([c, x, y, z]) => { c.classList.remove('drag'); c.classList.add('back-anim'); c.style.left = x + 'px'; c.style.top = y + 'px'; c.style.zIndex = z; });
      };
      window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
    });
    function hint() {
      const tryMoves = [];
      if (st.waste.length) tryMoves.push(['waste', st.waste.length - 1]);
      st.tab.forEach((p, t) => p.forEach((c, i) => { if (c.up) tryMoves.push(['t' + t, i]); }));
      for (const [p, i] of tryMoves) {
        const card = pileOf(p)[i];
        const ok = (i === pileOf(p).length - 1 && [0, 1, 2, 3].some(f => canFound(card, f))) || [0, 1, 2, 3, 4, 5, 6].some(t => 't' + t !== p && canTab(card, t) && !(card.r === 13 && i === 0));
        if (ok) { const el = board.querySelector('.so-c[data-p="' + p + '"][data-i="' + i + '"]'); if (el) { el.classList.add('hint'); setTimeout(() => el.classList.remove('hint'), 900); } return; }
      }
      api.msg({ title: '纸牌', icon: 'info', text: st.stock.length ? '请从牌叠中翻牌。' : '没有可用的移动。' });
    }
    api.menubar([
      { label: '游戏(G)', items: () => [{ label: '新游戏(N)', key: 'F2', action: deal }, '-', { label: '撤消(U)', key: 'Ctrl+Z', disabled: !undo.length, action: () => { if (undo.length) { st = JSON.parse(undo.pop()); draw(); } } }, { label: '提示(H)', key: 'H', action: hint }, '-',
        { label: '统计信息(S)', key: 'F4', action: () => { const s = sys.store.get('sol.stats', { played: 0, won: 0 }); api.msg({ title: '纸牌统计信息', icon: 'none', text: '已玩游戏: ' + s.played + '\n已胜游戏: ' + s.won }); } }, { label: '选项(O)', key: 'F5', action: () => api.msg({ icon: 'info', title: '选项', text: '翻 1 张牌 · 标准计分' }) }, '-', { label: '退出(X)', action: () => win.close() }] },
      { label: '帮助(H)', items: () => [{ label: '关于纸牌(A)', action: () => sys.launch('winver', { app: '纸牌', owner: win }) }] }
    ], body.querySelector('.so-mb'));
    api.listen(document, 'keydown', e => { if (!win.el.classList.contains('wm-active')) return; if (e.key === 'F2') { e.preventDefault(); deal(); } if (e.ctrlKey && e.key.toLowerCase() === 'z' && undo.length) { st = JSON.parse(undo.pop()); draw(); } if (e.key.toLowerCase() === 'h' && !e.ctrlKey) hint(); });
    win.on('resize', () => requestAnimationFrame(draw));
    win.on('close', () => clearInterval(timer));
    deal();
    requestAnimationFrame(draw);
  }
  NS.defineApp({ id: 'solitaire', name: '纸牌', icon: 'solitaire', exe: 'sol', menu: '游戏', keywords: 'solitaire 纸牌 接龙 游戏', w: 760, h: 580, minW: 480, minH: 400, render });
})();
