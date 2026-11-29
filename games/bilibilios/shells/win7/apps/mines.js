/* ===========================================================
   Win7 · 扫雷（蓝色玻璃方块风格；初级/中级/高级/自定义；首击安全；双击/中键快速翻开）
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.win7;
  const LEVELS = { b: [9, 9, 10, '初级'], i: [16, 16, 40, '中级'], e: [30, 16, 99, '高级'] };
  const MINE = '<svg viewBox="0 0 20 20" width="15" height="15"><defs><radialGradient id="m" cx=".35" cy=".3" r=".7"><stop offset="0" stop-color="#9aa"/><stop offset=".45" stop-color="#222"/><stop offset="1" stop-color="#000"/></radialGradient></defs><g stroke="#111" stroke-width="2.2" stroke-linecap="round"><path d="M10 1v18M1 10h18M3.6 3.6l12.8 12.8M16.4 3.6L3.6 16.4"/></g><circle cx="10" cy="10" r="6" fill="url(#m)"/><circle cx="8" cy="8" r="1.6" fill="#fff" opacity=".8"/></svg>';
  const FLAG = '<svg viewBox="0 0 20 20" width="15" height="15"><path d="M6 2v16" stroke="#333" stroke-width="1.6"/><path d="M6.8 2.5L16 6.5 6.8 10.5Z" fill="#e8321c" stroke="#8a1406" stroke-width=".6"/><rect x="3" y="16.5" width="8" height="2" rx=".6" fill="#333"/></svg>';
  const CLOCK = '<svg viewBox="0 0 24 24" width="22" height="22"><circle cx="12" cy="13" r="9" fill="#fff" stroke="#6b7a8a" stroke-width="1.6"/><path d="M12 13V7.5M12 13l4 2" stroke="#2b3540" stroke-width="1.8" stroke-linecap="round"/><rect x="10" y="1.5" width="4" height="2.5" rx=".8" fill="#6b7a8a"/></svg>';

  function render(body, api) {
    const { sys, win } = api;
    const st = sys.store;
    let lv = st.get('mines.level', 'b'), custom = st.get('mines.custom', [20, 12, 30]);
    let W, H, N, grid, state, timer = 0, t0 = 0, elapsed = 0, flags = 0, opened = 0;
    body.innerHTML = '<div class="ms"><div class="ms-mb"></div><div class="ms-wrap"><div class="ms-board"></div><div class="ms-foot"><div class="ms-ct">' + CLOCK + '<span class="ms-time">0</span></div><div class="ms-ct"><span class="ms-left">10</span>' + MINE.replace('width="15" height="15"', 'width="22" height="22"') + '</div></div></div></div>';
    const board = body.querySelector('.ms-board');
    function dims() { if (lv === 'c') return custom; return LEVELS[lv]; }
    function newGame() {
      const d = dims(); W = d[0]; H = d[1]; N = Math.min(d[2], W * H - 9);
      grid = []; for (let i = 0; i < W * H; i++) grid.push({ m: false, n: 0, o: false, f: 0 });
      state = 'ready'; flags = 0; opened = 0; elapsed = 0; clearInterval(timer);
      board.style.gridTemplateColumns = 'repeat(' + W + ', 24px)';
      board.innerHTML = grid.map((c, i) => '<div class="ms-c" data-i="' + i + '"></div>').join('');
      upd(); fit();
    }
    function fit() {
      requestAnimationFrame(() => {
        const c = body.querySelector('.ms');
        const w = c.scrollWidth + 18 + 2, hh = c.scrollHeight + 30 + 9 + 2;
        const r = win.getRect(); win.setRect({ w, h: hh, x: r.x, y: r.y });
      });
    }
    function plant(safe) {
      const sx = safe % W, sy = Math.floor(safe / W);
      const cand = [];
      for (let i = 0; i < W * H; i++) { const x = i % W, y = Math.floor(i / W); if (Math.abs(x - sx) > 1 || Math.abs(y - sy) > 1) cand.push(i); }
      for (let k = 0; k < N; k++) { const j = k + Math.floor(Math.random() * (cand.length - k)); [cand[k], cand[j]] = [cand[j], cand[k]]; grid[cand[k]].m = true; }
      grid.forEach((c, i) => { c.n = nb(i).filter(j => grid[j].m).length; });
    }
    function nb(i) { const x = i % W, y = Math.floor(i / W), out = []; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dy) continue; const nx = x + dx, ny = y + dy; if (nx >= 0 && ny >= 0 && nx < W && ny < H) out.push(ny * W + nx); } return out; }
    function cellEl(i) { return board.children[i]; }
    function paint(i) {
      const c = grid[i], e = cellEl(i);
      e.className = 'ms-c' + (c.o ? ' o n' + c.n : '') + (c.f === 1 ? ' f' : c.f === 2 ? ' q' : '') + (c.boom ? ' boom' : '') + (c.showM ? ' mine' : '') + (c.wrong ? ' wrong' : '');
      e.innerHTML = c.o ? (c.m ? MINE : c.n ? c.n : '') : c.f === 1 ? FLAG : c.f === 2 ? '?' : c.showM ? MINE : '';
    }
    function open(i) {
      const stack = [i];
      while (stack.length) {
        const k = stack.pop(), c = grid[k];
        if (c.o || c.f === 1) continue;
        c.o = true; opened++; paint(k);
        if (c.m) return lose(k);
        if (c.n === 0) nb(k).forEach(j => { if (!grid[j].o) stack.push(j); });
      }
      if (opened === W * H - N) win_();
    }
    function start(i) { plant(i); state = 'play'; t0 = Date.now(); timer = setInterval(() => { elapsed = Math.floor((Date.now() - t0) / 1000); upd(); }, 250); }
    function click(i) {
      if (state === 'over') return;
      if (state === 'ready') start(i);
      const c = grid[i];
      if (c.f === 1) return;
      if (c.o) chord(i); else open(i);
      upd();
    }
    function chord(i) {
      const c = grid[i]; if (!c.o || !c.n) return;
      const ns = nb(i);
      if (ns.filter(j => grid[j].f === 1).length === c.n) ns.forEach(j => { if (!grid[j].o && grid[j].f !== 1 && state === 'play') open(j); });
      else ns.forEach(j => { if (!grid[j].o && !grid[j].f) { const e = cellEl(j); e.classList.add('press'); setTimeout(() => e.classList.remove('press'), 160); } });
    }
    function flag(i) {
      if (state === 'over') return;
      const c = grid[i]; if (c.o) return;
      c.f = (c.f + 1) % (st.get('mines.q', true) ? 3 : 2);
      paint(i); upd();
    }
    function upd() {
      flags = grid.filter(c => c.f === 1).length;
      body.querySelector('.ms-time').textContent = elapsed;
      body.querySelector('.ms-left').textContent = N - flags;
    }
    function stats(won) {
      const key = 'mines.stats.' + lv; const s = st.get(key, { played: 0, won: 0, best: null, streak: 0 });
      s.played++; if (won) { s.won++; s.streak = Math.max(0, s.streak) + 1; if (s.best == null || elapsed < s.best) s.best = elapsed; } else s.streak = Math.min(0, s.streak) - 1;
      st.set(key, s); return s;
    }
    function lose(k) {
      state = 'over'; clearInterval(timer);
      grid[k].boom = true;
      grid.forEach((c, i) => { if (c.m && !c.f) c.showM = true; if (!c.m && c.f === 1) c.wrong = true; paint(i); });
      const s = stats(false);
      setTimeout(() => api.msg({ title: '游戏失败', icon: 'none', inst: '很抱歉，您输了这局游戏。祝您下次好运！', text: '时间: ' + elapsed + ' 秒\n最佳时间: ' + (s.best == null ? '无' : s.best + ' 秒') + '\n已玩游戏: ' + s.played + '\n已胜游戏: ' + s.won + '\n百分比: ' + Math.round(s.won / s.played * 100) + '%', buttons: ['退出', '重新开始这个游戏', '再玩一局'], def: 2 })
        .then(r => { if (r === '退出') win.close(); else if (r === '重新开始这个游戏') restartSame(); else newGame(); }), 500);
    }
    let lastLayout = null;
    function restartSame() {
      const ms = grid.map(c => c.m);
      newGame(); state = 'play'; grid.forEach((c, i) => { c.m = ms[i]; }); grid.forEach((c, i) => { c.n = nb(i).filter(j => grid[j].m).length; });
      t0 = Date.now(); timer = setInterval(() => { elapsed = Math.floor((Date.now() - t0) / 1000); upd(); }, 250);
    }
    void lastLayout;
    function win_() {
      state = 'over'; clearInterval(timer);
      grid.forEach((c, i) => { if (c.m && c.f !== 1) { c.f = 1; paint(i); } }); upd();
      const s = stats(true);
      setTimeout(() => api.msg({ title: '游戏胜利', icon: 'none', inst: '恭喜，您赢了！', text: '时间: ' + elapsed + ' 秒\n最佳时间: ' + s.best + ' 秒\n已玩游戏: ' + s.played + '\n已胜游戏: ' + s.won + '\n百分比: ' + Math.round(s.won / s.played * 100) + '%', buttons: ['退出', '再玩一局'], def: 1 })
        .then(r => { if (r === '退出') win.close(); else newGame(); }), 300);
    }
    let down = null;
    board.addEventListener('contextmenu', e => e.preventDefault());
    board.addEventListener('pointerdown', e => {
      const c = e.target.closest('.ms-c'); if (!c) return;
      const i = +c.getAttribute('data-i');
      if (e.button === 2) { if (down === 0) { down = 'both'; return; } down = 2; flag(i); return; }
      if (e.button === 1) { e.preventDefault(); chord(i); upd(); return; }
      down = down === 2 ? 'both' : 0;
    });
    board.addEventListener('pointerup', e => {
      const c = e.target.closest('.ms-c'); const d = down; down = null; if (!c) return;
      const i = +c.getAttribute('data-i');
      if (d === 'both') { if (state === 'play') { chord(i); upd(); } return; }
      if (d === 0 && e.button === 0) click(i);
    });
    board.addEventListener('dblclick', e => { const c = e.target.closest('.ms-c'); if (c && state === 'play') { chord(+c.getAttribute('data-i')); upd(); } });
    function options() {
      sys.ui.dialog({
        title: '选项', owner: win, w: 400,
        render(b, w, done) {
          const id = w.id;
          b.innerHTML = '<div class="w7-dlg w7ui"><div class="ms-opt"><fieldset><legend>难度</legend>' +
            [['b', '初级', '10 个雷<br>9 x 9 平铺网格'], ['i', '中级', '40 个雷<br>16 x 16 平铺网格'], ['e', '高级', '99 个雷<br>16 x 30 平铺网格'], ['c', '自定义', '']].map(x => '<div class="field-row"><input type="radio" name="lv' + id + '" id="lv' + x[0] + id + '" value="' + x[0] + '"' + (lv === x[0] ? ' checked' : '') + '><label for="lv' + x[0] + id + '"><b>' + x[1] + '</b><br>' + x[2] + '</label></div>').join('') +
            '<div class="ms-cust"><label>高度(9-24):</label><input type="text" class="ch" value="' + custom[1] + '"><label>宽度(9-30):</label><input type="text" class="cw" value="' + custom[0] + '"><label>雷数(10-668):</label><input type="text" class="cm" value="' + custom[2] + '"></div></fieldset>' +
            '<div class="field-row"><input type="checkbox" id="q' + id + '"' + (st.get('mines.q', true) ? ' checked' : '') + '><label for="q' + id + '">允许问号(双击右键)</label></div></div>' +
            '<div class="w7-dlg-btns"><button class="default ok">确定</button><button class="no">取消</button></div></div>';
          b.querySelector('.ok').onclick = () => {
            const v = b.querySelector('input[name="lv' + id + '"]:checked').value;
            if (v === 'c') { const cw = Math.max(9, Math.min(30, +b.querySelector('.cw').value || 9)), ch = Math.max(9, Math.min(24, +b.querySelector('.ch').value || 9)); custom = [cw, ch, Math.max(10, Math.min(cw * ch - 10, +b.querySelector('.cm').value || 10))]; st.set('mines.custom', custom); }
            lv = v; st.set('mines.level', lv); st.set('mines.q', b.querySelector('#q' + id).checked);
            done(true); newGame();
          };
          b.querySelector('.no').onclick = () => done(null);
        }
      });
    }
    function statsDlg() {
      const s = st.get('mines.stats.' + lv, { played: 0, won: 0, best: null, streak: 0 });
      api.msg({ title: '扫雷统计信息', icon: 'none', inst: (lv === 'c' ? '自定义' : LEVELS[lv][3]), text: '已玩游戏: ' + s.played + '\n已胜游戏: ' + s.won + '\n获胜率: ' + (s.played ? Math.round(s.won / s.played * 100) : 0) + '%\n最佳时间: ' + (s.best == null ? '无' : s.best + ' 秒') + '\n当前连局: ' + s.streak });
    }
    api.menubar([
      { label: '游戏(G)', items: () => [{ label: '新游戏(N)', key: 'F2', action: newGame }, '-', { label: '统计信息(S)', key: 'F4', action: statsDlg }, { label: '选项(O)', key: 'F5', action: options },
        '-', { label: '退出(X)', action: () => win.close() }] },
      { label: '帮助(H)', items: () => [{ label: '查看帮助(V)', key: 'F1', action: () => sys.launch('help', { topic: 'mines' }) }, '-', { label: '关于扫雷(A)', action: () => sys.launch('winver', { app: '扫雷', owner: win }) }] }
    ], body.querySelector('.ms-mb'));
    api.listen(document, 'keydown', e => {
      if (!win.el.classList.contains('wm-active')) return;
      if (e.key === 'F2') { e.preventDefault(); newGame(); } else if (e.key === 'F4') { e.preventDefault(); statsDlg(); } else if (e.key === 'F5') { e.preventDefault(); options(); }
    });
    win.on('close', () => clearInterval(timer));
    newGame();
  }

  NS.defineApp({ id: 'mines', name: '扫雷', icon: 'mines', exe: 'winmine', menu: '游戏', keywords: 'minesweeper 扫雷 游戏', resizable: false, w: 280, h: 360, render,
    jump: sys => [{ header: '任务', items: [{ label: '新游戏', icon: 'mines', action: () => sys.launch('mines') }] }] });
})();
