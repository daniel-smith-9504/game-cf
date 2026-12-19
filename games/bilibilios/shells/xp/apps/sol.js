/* ===========================================================
   OSSim · Windows XP —— 纸牌（Klondike）：自绘牌面与牌背、拖放、双击回收、撤消、计分计时、胜利弹跳动画
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.xp = OSSim.ns.xp || {};
  NS.apps = NS.apps || {};
  const { h, q, qa } = OSSim.u;

  const SUITS = ['♠', '♥', '♣', '♦'], RANKS = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
  const CW = 71, CH = 96, GAP = 9, X0 = 11, Y0 = 9, TY = 118;
  const PIPS = {
    2: [[50, 18], [50, 82, 1]], 3: [[50, 18], [50, 50], [50, 82, 1]], 4: [[28, 18], [72, 18], [28, 82, 1], [72, 82, 1]],
    5: [[28, 18], [72, 18], [50, 50], [28, 82, 1], [72, 82, 1]], 6: [[28, 18], [72, 18], [28, 50], [72, 50], [28, 82, 1], [72, 82, 1]],
    7: [[28, 18], [72, 18], [50, 34], [28, 50], [72, 50], [28, 82, 1], [72, 82, 1]], 8: [[28, 18], [72, 18], [50, 34], [28, 50], [72, 50], [50, 66, 1], [28, 82, 1], [72, 82, 1]],
    9: [[28, 18], [72, 18], [28, 39], [72, 39], [50, 50], [28, 61, 1], [72, 61, 1], [28, 82, 1], [72, 82, 1]],
    10: [[28, 18], [72, 18], [50, 29], [28, 39], [72, 39], [28, 61, 1], [72, 61, 1], [50, 71, 1], [28, 82, 1], [72, 82, 1]]
  };
  const red = c => c.s === 1 || c.s === 3;
  function faceHtml(c) {
    const R = RANKS[c.r], S = SUITS[c.s];
    let mid = '';
    if (c.r === 1) mid = '<i class="ace">' + S + '</i>';
    else if (c.r <= 10) mid = PIPS[c.r].map(p => '<i class="pip' + (p[2] ? ' rv' : '') + '" style="left:' + p[0] + '%;top:' + p[1] + '%">' + S + '</i>').join('');
    else mid = '<div class="court"><b>' + R + '</b><i>' + S + '</i><em>' + ['', '', '', '', '', '', '', '', '', '', '', '♞', '♛', '♚'][c.r] + '</em></div>';
    return '<span class="cn tl">' + R + '<br>' + S + '</span><span class="cn br">' + R + '<br>' + S + '</span>' + mid;
  }

  NS.apps.sol = {
    id: 'sol', name: '纸牌', icon: 'solitaire', exe: 'sol.exe', mem: 3, w: 600, h: 480, minW: 600, minH: 420,
    render(body, api) {
      const S = api.S;
      let draw3 = api.store.get('draw3', true), back = api.store.get('back', 0);
      let stock, waste, found, tab, score, time, timer = null, started, history = [], won = false, anim = null;
      body.innerHTML = '<div class="sol"><div class="sol-tbl"></div></div><div class="xp-status sol-st"><div></div><div class="fx sol-sc" style="width:90px"></div><div class="fx sol-tm" style="width:90px"></div></div>';
      const tbl = q('.sol-tbl', body);
      const bar = api.menubar([
        { label: '游戏(&G)', items: () => [
          { label: '发牌(&D)', key: 'F2', action: deal }, '-', { label: '撤消(&U)', disabled: !history.length, action: undo },
          { label: '背面图案(&C)...', action: backDlg }, { label: '选项(&O)...', action: optDlg }, '-', { label: '退出(&X)', action: () => api.close() }] },
        { label: '帮助(&H)', items: [{ label: '目录(&C)', key: 'F1', action: () => S.launch('help', { topic: 'games' }) }, { label: '查找帮助主题(&S)...', action: () => S.launch('help', { topic: 'games' }) }, '-', { label: '关于纸牌(&A)...', action: () => api.about({ app: '纸牌', icon: 'solitaire' }) }] }
      ]);
      /* ---------- 牌局 ---------- */
      function deal() {
        stopAnim(); clearInterval(timer); timer = null;
        const deck = []; for (let s = 0; s < 4; s++) for (let r = 1; r <= 13; r++) deck.push({ s, r, up: false });
        for (let i = deck.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [deck[i], deck[j]] = [deck[j], deck[i]]; }
        tab = Array.from({ length: 7 }, (_, i) => { const col = deck.splice(0, i + 1); col[col.length - 1].up = true; return col; });
        stock = deck; waste = []; found = [[], [], [], []]; score = 0; time = 0; started = false; history = []; won = false;
        tbl.innerHTML = '';
        stock.concat(waste, ...tab).forEach(c => { c.el = h('<div class="solc"></div>'); tbl.appendChild(c.el); });
        layout(); status();
      }
      function snap() { history.push(JSON.stringify({ stock: stock.map(k), waste: waste.map(k), found: found.map(p => p.map(k)), tab: tab.map(p => p.map(k)), score })); if (history.length > 50) history.shift(); }
      function k(c) { return [c.s, c.r, c.up]; }
      function undo() {
        if (!history.length) return;
        const st = JSON.parse(history.pop()), all = stock.concat(waste, ...found, ...tab);
        const find = a => { const c = all.find(x => x.s === a[0] && x.r === a[1]); c.up = a[2]; return c; };
        stock = st.stock.map(find); waste = st.waste.map(find); found = st.found.map(p => p.map(find)); tab = st.tab.map(p => p.map(find)); score = st.score;
        layout(); status();
      }
      function startClock() { if (started) return; started = true; timer = setInterval(() => { time++; if (time % 10 === 0) score = Math.max(0, score - 2); status(); }, 1000); }
      api.cleanup(() => { clearInterval(timer); stopAnim(); });
      function status() { q('.sol-sc', body).textContent = '分数: ' + score; q('.sol-tm', body).textContent = '时间: ' + time; }
      /* ---------- 布局 ---------- */
      const colX = i => X0 + i * (CW + GAP);
      function paintCard(c) {
        const e = c.el;
        if (c.up) { if (e.dataset.f !== c.s + '-' + c.r) { e.innerHTML = faceHtml(c); e.dataset.f = c.s + '-' + c.r; } e.className = 'solc up' + (red(c) ? ' red' : ''); }
        else { e.innerHTML = ''; e.dataset.f = ''; e.className = 'solc dn b' + back; }
      }
      function place(c, x, y, z) { paintCard(c); c.el.style.transform = 'translate(' + x + 'px,' + y + 'px)'; c.el.style.zIndex = z; c.x = x; c.y = y; }
      function layout() {
        tbl.querySelectorAll('.slot').forEach(s => s.remove());
        const slot = (x, y, cls) => { const s = h('<div class="slot ' + (cls || '') + '"></div>'); s.style.transform = 'translate(' + x + 'px,' + y + 'px)'; tbl.appendChild(s); return s; };
        slot(colX(0), Y0, stock.length ? '' : (stock.length + waste.length ? 'recycle' : 'empty'));
        for (let i = 0; i < 4; i++) slot(colX(3 + i), Y0, 'f');
        for (let i = 0; i < 7; i++) slot(colX(i), TY, 't');
        stock.forEach((c, i) => place(c, colX(0) + Math.floor(i / 10) * 2, Y0 + Math.floor(i / 10) * 1, 10 + i));
        const show = draw3 ? 3 : 1;
        waste.forEach((c, i) => { const vis = i >= waste.length - show ? i - (waste.length - Math.min(show, waste.length)) : 0; place(c, colX(1) + vis * 14, Y0, 100 + i); });
        found.forEach((p, f) => p.forEach((c, i) => place(c, colX(3 + f), Y0, 200 + i)));
        const availH = tbl.clientHeight || 360;
        tab.forEach((p, ci) => {
          let y = TY;
          const downs = p.filter(c => !c.up).length, ups = p.length - downs;
          let upStep = 16; const need = TY + downs * 3 + Math.max(0, ups - 1) * 16 + CH;
          if (need > availH && ups > 1) upStep = Math.max(7, Math.floor((availH - TY - downs * 3 - CH) / (ups - 1)));
          p.forEach((c, i) => { place(c, colX(ci), y, 300 + i); y += c.up ? upStep : 3; });
        });
      }
      /* ---------- 规则 ---------- */
      const canFound = (c, f) => { const p = found[f]; return p.length ? (p[p.length - 1].s === c.s && p[p.length - 1].r === c.r - 1) : c.r === 1; };
      const canTab = (c, ci) => { const p = tab[ci]; if (!p.length) return c.r === 13; const t = p[p.length - 1]; return t.up && red(t) !== red(c) && t.r === c.r + 1; };
      function where(c) {
        if (waste.includes(c)) return { from: 'waste' };
        for (let i = 0; i < 4; i++) if (found[i].includes(c)) return { from: 'found', i };
        for (let i = 0; i < 7; i++) { const j = tab[i].indexOf(c); if (j >= 0) return { from: 'tab', i, j }; }
        return { from: 'stock' };
      }
      function take(w) {
        if (w.from === 'waste') return [waste.pop()];
        if (w.from === 'found') return [found[w.i].pop()];
        return tab[w.i].splice(w.j);
      }
      function afterMove(w) {
        if (w.from === 'tab') { const p = tab[w.i]; if (p.length && !p[p.length - 1].up) { p[p.length - 1].up = true; score += 5; } }
        layout(); status(); checkWin();
      }
      function autoFound(c) {
        const w = where(c);
        if (w.from === 'tab' && w.j !== tab[w.i].length - 1) return false;
        if (w.from === 'waste' && waste[waste.length - 1] !== c) return false;
        if (w.from === 'found') return false;
        for (let f = 0; f < 4; f++) if (canFound(c, f)) { snap(); take(w); found[f].push(c); score += 10; startClock(); afterMove(w); return true; }
        return false;
      }
      function autoAll() { let moved = true; while (moved) { moved = false; const cands = [waste[waste.length - 1]].concat(tab.map(p => p[p.length - 1])).filter(c => c && c.up); for (const c of cands) if (autoFound(c)) { moved = true; break; } } }
      function clickStock() {
        startClock(); snap();
        if (!stock.length) { if (!waste.length) return; stock = waste.reverse().map(c => (c.up = false, c)); waste = []; score = Math.max(0, score - (draw3 ? 20 : 100)); layout(); status(); return; }
        const n = Math.min(draw3 ? 3 : 1, stock.length);
        for (let i = 0; i < n; i++) { const c = stock.pop(); c.up = true; waste.push(c); }
        layout();
      }
      function checkWin() {
        if (won || found.some(p => p.length < 13)) return;
        won = true; clearInterval(timer);
        const bonus = time > 30 ? Math.round(700000 / time) : 0; score += bonus; status();
        winAnim();
      }
      /* ---------- 鼠标 ---------- */
      let drag = null;
      tbl.addEventListener('contextmenu', e => { e.preventDefault(); if (!won) autoAll(); });
      tbl.addEventListener('pointerdown', e => {
        if (won || e.button !== 0) return;
        const el = e.target.closest('.solc'), sl = e.target.closest('.slot');
        if (!el) { if (sl && sl === tbl.querySelector('.slot')) clickStock(); return; }
        const c = [...stock, ...waste, ...found.flat(), ...tab.flat()].find(x => x.el === el);
        if (!c) return;
        const w = where(c);
        if (w.from === 'stock') { clickStock(); return; }
        if (!c.up) { if (w.from === 'tab' && w.j === tab[w.i].length - 1) { snap(); c.up = true; score += 5; startClock(); layout(); status(); } return; }
        if (w.from === 'waste' && waste[waste.length - 1] !== c) return;
        const cards = w.from === 'tab' ? tab[w.i].slice(w.j) : [c];
        const p0 = S.ui.toRoot(e.clientX, e.clientY);
        drag = { cards, w, p0, moved: false, origin: cards.map(x => ({ x: x.x, y: x.y })) };
        cards.forEach((x, i) => { x.el.style.zIndex = 1000 + i; });
        tbl.setPointerCapture(e.pointerId);
      });
      tbl.addEventListener('pointermove', e => {
        if (!drag) return;
        const p = S.ui.toRoot(e.clientX, e.clientY), dx = p.x - drag.p0.x, dy = p.y - drag.p0.y;
        if (!drag.moved && Math.abs(dx) + Math.abs(dy) < 3) return;
        drag.moved = true;
        drag.cards.forEach((c, i) => { c.el.style.transform = 'translate(' + (drag.origin[i].x + dx) + 'px,' + (drag.origin[i].y + dy) + 'px)'; });
        drag.dx = dx; drag.dy = dy;
      });
      tbl.addEventListener('pointerup', () => {
        if (!drag) return;
        const d = drag; drag = null;
        if (!d.moved) { layout(); return; }
        const c = d.cards[0], cx = d.origin[0].x + d.dx + CW / 2, cy = d.origin[0].y + d.dy + CH / 2;
        let best = null, bd = 1e9;
        const consider = (kind, i, x, y) => { const dist = Math.hypot(cx - (x + CW / 2), cy - (y + CH / 2)); if (Math.abs(cx - (x + CW / 2)) < CW && Math.abs(cy - (y + CH / 2)) < CH * 0.9 && dist < bd) { bd = dist; best = { kind, i }; } };
        if (d.cards.length === 1) for (let f = 0; f < 4; f++) consider('found', f, colX(3 + f), Y0);
        for (let i = 0; i < 7; i++) { const p = tab[i]; const last = p[p.length - 1]; consider('tab', i, colX(i), last && !d.cards.includes(last) ? last.y : TY); }
        if (best && !(best.kind === 'tab' && d.w.from === 'tab' && d.w.i === best.i) && !(best.kind === 'found' && d.w.from === 'found' && d.w.i === best.i)) {
          const ok = best.kind === 'found' ? canFound(c, best.i) : canTab(c, best.i);
          if (ok) {
            snap(); startClock();
            const moved = take(d.w);
            if (best.kind === 'found') { found[best.i].push(...moved); score += d.w.from === 'found' ? 0 : 10; }
            else { tab[best.i].push(...moved); if (d.w.from === 'waste') score += 5; if (d.w.from === 'found') score = Math.max(0, score - 15); }
            afterMove(d.w); return;
          }
        }
        layout();
      });
      tbl.addEventListener('dblclick', e => { const el = e.target.closest('.solc.up'); if (!el || won) return; const c = [...waste, ...tab.flat()].find(x => x.el === el); if (c) autoFound(c); });
      api.listen(body, 'keydown', e => { if (e.key === 'F2') { e.preventDefault(); deal(); } else if (e.ctrlKey && (e.key === 'z' || e.key === 'Z')) undo(); else if (e.altKey && e.key.length === 1 && bar.openByKey(e.key.toLowerCase())) e.preventDefault(); });
      body.tabIndex = -1;
      api.win.on('resize', () => setTimeout(layout, 0));
      /* ---------- 胜利动画（经典弹跳） ---------- */
      function drawCard(g, c, x, y) {
        g.fillStyle = '#fff'; g.strokeStyle = '#000'; g.lineWidth = 1;
        g.beginPath(); g.roundRect ? g.roundRect(x + .5, y + .5, CW - 1, CH - 1, 4) : g.rect(x + .5, y + .5, CW - 1, CH - 1); g.fill(); g.stroke();
        g.fillStyle = red(c) ? '#d00' : '#000'; g.font = 'bold 13px Arial'; g.textAlign = 'center';
        g.fillText(RANKS[c.r], x + 9, y + 15); g.fillText(SUITS[c.s], x + 9, y + 28);
        g.font = '34px Arial'; g.fillText(SUITS[c.s], x + CW / 2, y + CH / 2 + 12);
      }
      function winAnim() {
        const cv = h('<canvas class="sol-win"></canvas>'); q('.sol', body).appendChild(cv);
        const W = cv.width = tbl.clientWidth, H = cv.height = tbl.clientHeight, g = cv.getContext('2d');
        g.drawImage && 0;
        let f = 3, rank = 13, cur = null, n = 0;
        const next = () => { while (rank > 0) { const p = found[f]; const c = p.find(x => x.r === rank); f--; if (f < 0) { f = 3; rank--; } if (c) { c.el.style.visibility = 'hidden'; return { c, x: c.x, y: c.y, vx: (Math.random() < 0.5 ? -1 : 1) * (2 + Math.random() * 4), vy: -Math.random() * 6 }; } } return null; };
        cur = next();
        const step = () => {
          if (!cur) { anim = null; api.msgbox({ title: '纸牌', icon: 'question', text: '要再玩一局吗?', buttons: ['是(&Y)', '否(&N)'] }).then(r => { cv.remove(); if (r === 0) deal(); }); return; }
          for (let k = 0; k < 2 && cur; k++) {
            cur.vy += 0.5; cur.x += cur.vx; cur.y += cur.vy;
            if (cur.y + CH > H) { cur.y = H - CH; cur.vy = -cur.vy * 0.75; }
            drawCard(g, cur.c, cur.x, cur.y);
            if (cur.x < -CW || cur.x > W) { cur = next(); n++; }
          }
          anim = requestAnimationFrame(step);
        };
        anim = requestAnimationFrame(step);
        cv.addEventListener('pointerdown', () => { stopAnim(); cv.remove(); deal(); });
      }
      function stopAnim() { if (anim) cancelAnimationFrame(anim); anim = null; const c = q('.sol-win', body); if (c) c.remove(); }
      /* ---------- 对话框 ---------- */
      function backDlg() {
        const w = api.dialog({ title: '选择背面图案', w: 420, h: 260, html: '<div class="xp-dlg"><div class="sol-backs">' + [0, 1, 2, 3, 4, 5].map(i => '<div class="solc dn b' + i + (i === back ? ' sel' : '') + '" data-b="' + i + '"></div>').join('') + '</div><div class="xp-dlg-btns"><button class="xp-btn def" data-ok>确定</button><button class="xp-btn" data-cancel>取消</button></div></div>' });
        let pick = back;
        q('.sol-backs', w.body).addEventListener('click', e => { const b = e.target.closest('[data-b]'); if (!b) return; pick = +b.getAttribute('data-b'); qa('.sol-backs .solc', w.body).forEach(x => x.classList.toggle('sel', x === b)); });
        q('.sol-backs', w.body).addEventListener('dblclick', () => q('[data-ok]', w.body).click());
        q('[data-ok]', w.body).addEventListener('click', () => { back = pick; api.store.set('back', back); w.close(true); layout(); });
        q('[data-cancel]', w.body).addEventListener('click', () => w.close(true));
      }
      function optDlg() {
        const w = api.dialog({ title: '选项', w: 300, h: 220, html: '<div class="xp-dlg"><fieldset><legend>发牌</legend><label><input type="radio" name="sd" value="1"' + (draw3 ? '' : ' checked') + '>翻一张(<u>O</u>)</label><br><label><input type="radio" name="sd" value="3"' + (draw3 ? ' checked' : '') + '>翻三张(<u>T</u>)</label></fieldset><label><input type="checkbox" checked>计时游戏(<u>M</u>)</label><label><input type="checkbox" checked>状态栏(<u>B</u>)</label><div class="xp-dlg-btns"><button class="xp-btn def" data-ok>确定</button><button class="xp-btn" data-cancel>取消</button></div></div>' });
        q('[data-ok]', w.body).addEventListener('click', () => { const v = q('[name=sd]:checked', w.body).value === '3'; w.close(true); if (v !== draw3) { draw3 = v; api.store.set('draw3', v); deal(); } });
        q('[data-cancel]', w.body).addEventListener('click', () => w.close(true));
      }
      setTimeout(deal, 0);
    }
  };
})();
