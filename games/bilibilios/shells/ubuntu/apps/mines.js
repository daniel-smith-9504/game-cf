/* OSSim · Ubuntu —— 扫雷（GNOME Mines 40 风格）：难度选择、首击安全、插旗/问号、双击展开、计时、最佳成绩 */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  const NS = OSSim.ns.ubuntu;
  const { q, qa, esc } = OSSim.u;
  const ui = NS.ui;
  const LEVELS = [{ w: 8, h: 8, m: 10 }, { w: 16, h: 16, m: 40 }, { w: 30, h: 16, m: 99 }];
  const MINE_SVG = '<svg viewBox="0 0 24 24"><g fill="currentColor"><circle cx="12" cy="12" r="6.2"/><rect x="11" y="2.5" width="2" height="19" rx="1"/><rect x="2.5" y="11" width="19" height="2" rx="1"/><rect x="11" y="2.5" width="2" height="19" rx="1" transform="rotate(45 12 12)"/><rect x="11" y="2.5" width="2" height="19" rx="1" transform="rotate(-45 12 12)"/></g><circle cx="10" cy="10" r="1.7" fill="#fff" opacity=".85"/></svg>';
  const FLAG_SVG = '<svg viewBox="0 0 24 24"><rect x="6" y="3" width="2" height="18" rx="1" fill="#3d3846"/><path d="M8 3.5l11 4.5-11 4.5z" fill="#e01b24"/><rect x="4" y="19" width="10" height="2.5" rx="1.2" fill="#3d3846"/></svg>';

  function preview(w, h, m, seed) {
    const r = OSSim.u.rng(seed);
    let s = '<svg viewBox="0 0 ' + (w * 10) + ' ' + (h * 10) + '" preserveAspectRatio="xMidYMid meet">';
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const rev = r() < .45;
      s += '<rect x="' + (x * 10 + .8) + '" y="' + (y * 10 + .8) + '" width="8.4" height="8.4" rx="1.6" fill="' + (rev ? 'var(--mn-open)' : 'var(--mn-tile)') + '"/>';
      if (!rev && r() < m / (w * h)) s += '<path d="M' + (x * 10 + 3.5) + ' ' + (y * 10 + 2.5) + 'v5M' + (x * 10 + 3.5) + ' ' + (y * 10 + 2.5) + 'l3.5 1.4-3.5 1.4" stroke="#e01b24" stroke-width="1.1" fill="#e01b24"/>';
    }
    return s + '</svg>';
  }

  NS.defineApp({
    id: 'mines', name: '扫雷', icon: 'mines', desc: '清除隐藏的地雷', keywords: ['minesweeper', 'mines', 'game', '扫雷', '游戏', 'saolei'],
    w: 760, h: 560, minW: 480, minH: 400, single: true, winCls: 'ub-mines-win',
    render(body, api) {
      const S = api.S;
      let G = null, timer = null;
      const best = () => S.ctx.store.get('minesBest', {});
      api.hb.start.innerHTML = '<button class="ub-btn flat ub-hb-btn" data-a="back" title="更换难度">' + ui.ic('go-previous') + '</button>';
      api.hb.end.innerHTML = '<button class="ub-btn flat ub-hb-btn" data-a="pause" title="暂停">' + ui.ic('media-playback-pause') + '</button><button class="ub-btn flat ub-hb-btn" data-a="menu">' + ui.ic('open-menu') + '</button>';
      function newScreen() {
        stop(); G = null;
        api.win.el.classList.add('ub-mines-new');
        body.innerHTML = '<div class="ub-mn-new"><div class="ub-mn-levels">' +
          LEVELS.map((l, i) => '<button class="ub-mn-level" data-lv="' + i + '"><div class="pv">' + preview(Math.min(l.w, 16), Math.min(l.h, 8), l.m, 7 + i) + '</div><div class="t">' + l.w + ' × ' + l.h + '</div><div class="d">' + l.m + ' 个地雷</div></button>').join('') +
          '<button class="ub-mn-level" data-lv="custom"><div class="pv custom">' + ui.ic('emblem-system') + '</div><div class="t">自定义</div><div class="d">选择大小与地雷数</div></button></div></div>';
      }
      function start(l) {
        api.win.el.classList.remove('ub-mines-new');
        G = { w: l.w, h: l.h, m: l.m, cells: [], started: false, over: false, flags: 0, opened: 0, t: 0, paused: false, key: l.w + 'x' + l.h + 'x' + l.m };
        for (let i = 0; i < l.w * l.h; i++) G.cells.push({ mine: false, n: 0, open: false, flag: 0 });
        body.innerHTML = '<div class="ub-mn-game"><div class="ub-mn-boardwrap"><div class="ub-mn-board" style="grid-template-columns:repeat(' + l.w + ',1fr);grid-template-rows:repeat(' + l.h + ',1fr)"></div><div class="ub-mn-pause">已暂停</div></div>' +
          '<div class="ub-mn-side"><div class="ub-mn-stat"><span class="ic">' + MINE_SVG + '</span><span class="v" data-v="m"></span></div><div class="ub-mn-stat"><span class="ic">' + ui.ic('alarm') + '</span><span class="v" data-v="t">00:00</span></div>' +
          '<span class="flex"></span><button class="ub-btn" data-a="restart">重新开始</button><button class="ub-btn" data-a="back">更换难度</button></div></div>';
        q('.ub-mn-board', body).innerHTML = G.cells.map((c, i) => '<button class="t" data-i="' + i + '"></button>').join('');
        sizeBoard(); paintStat();
      }
      function sizeBoard() {
        const b = q('.ub-mn-board', body), w = q('.ub-mn-boardwrap', body);
        if (!b || !G) return;
        const r = w.getBoundingClientRect(), sc = OSSim.screen.scale;
        const cell = Math.max(14, Math.min((r.width / sc - 16) / G.w, (r.height / sc - 16) / G.h, 46));
        b.style.width = cell * G.w + 'px'; b.style.height = cell * G.h + 'px';
        b.style.setProperty('--cell', cell + 'px');
      }
      function place(safe) {
        const sx = safe % G.w, sy = Math.floor(safe / G.w);
        const banned = new Set(); for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const x = sx + dx, y = sy + dy; if (x >= 0 && y >= 0 && x < G.w && y < G.h) banned.add(y * G.w + x); }
        let k = 0;
        const total = G.w * G.h, need = Math.min(G.m, total - banned.size);
        while (k < need) { const i = Math.floor(Math.random() * total); if (!G.cells[i].mine && !banned.has(i)) { G.cells[i].mine = true; k++; } }
        G.cells.forEach((c, i) => { c.n = nb(i).filter(j => G.cells[j].mine).length; });
        G.started = true;
        timer = api.interval(() => { if (!G || G.paused || G.over) return; G.t++; paintStat(); }, 1000);
      }
      function nb(i) { const x = i % G.w, y = Math.floor(i / G.w), out = []; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dy) continue; const nx = x + dx, ny = y + dy; if (nx >= 0 && ny >= 0 && nx < G.w && ny < G.h) out.push(ny * G.w + nx); } return out; }
      function stop() { if (timer) { clearInterval(timer); timer = null; } }
      function paintStat() {
        if (!G) return;
        q('[data-v="m"]', body).textContent = G.flags + '/' + G.m;
        q('[data-v="t"]', body).textContent = OSSim.u.pad(Math.floor(G.t / 60)) + ':' + OSSim.u.pad(G.t % 60);
      }
      function paintCell(i) {
        const c = G.cells[i], el = q('[data-i="' + i + '"]', body);
        el.className = 't' + (c.open ? ' o' : '') + (c.open && c.n && !c.mine ? ' n' + c.n : '') + (c.flag === 1 ? ' f' : '') + (c.flag === 2 ? ' q' : '') + (c.boom ? ' boom' : '') + (c.wrong ? ' wrong' : '') + (c.open && c.mine ? ' mine' : '');
        el.innerHTML = c.open ? (c.mine ? MINE_SVG : c.n ? c.n : '') : c.flag === 1 ? FLAG_SVG : c.flag === 2 ? '?' : '';
      }
      function open(i) {
        const c = G.cells[i];
        if (c.open || c.flag === 1) return;
        if (!G.started) place(i);
        c.open = true; c.flag = 0; G.opened++;
        if (c.mine) { c.boom = true; paintCell(i); lose(); return; }
        paintCell(i);
        if (!c.n) nb(i).forEach(j => { if (!G.cells[j].open && !G.cells[j].mine) open(j); });
      }
      function chord(i) {
        const c = G.cells[i];
        if (!c.open || !c.n) return;
        const ns = nb(i), f = ns.filter(j => G.cells[j].flag === 1).length;
        if (f === c.n) ns.forEach(j => { if (!G.over) open(j); });
      }
      function check() {
        if (G.over) return;
        if (G.opened === G.w * G.h - G.m) win();
      }
      function lose() {
        G.over = true; stop();
        G.cells.forEach((c, i) => { if (c.mine && c.flag !== 1) { c.open = true; } if (!c.mine && c.flag === 1) c.wrong = true; paintCell(i); });
        q('.ub-mn-board', body).classList.add('lost');
        setTimeout(() => api.alert({ title: '踩到地雷了！', body: '用时 ' + q('[data-v="t"]', body).textContent + '。要再试一次吗？', buttons: [{ id: 'change', label: '更换难度' }, { id: 'again', label: '再玩一次', style: 'suggested' }] }).then(r => { if (r === 'again') start(G); else if (r === 'change') newScreen(); }), 600);
      }
      function win() {
        G.over = true; stop();
        G.cells.forEach((c, i) => { if (c.mine) { c.flag = 1; paintCell(i); } });
        G.flags = G.m; paintStat();
        const b = best(); const prev = b[G.key];
        const rec = !prev || G.t < prev;
        if (rec) { b[G.key] = G.t; S.ctx.store.set('minesBest', b); }
        q('.ub-mn-board', body).classList.add('won');
        setTimeout(() => api.alert({ title: '恭喜，你赢了！', body: '用时 ' + q('[data-v="t"]', body).textContent + (rec ? '，创造了新纪录！' : '。最佳成绩：' + OSSim.u.pad(Math.floor(prev / 60)) + ':' + OSSim.u.pad(prev % 60)), buttons: [{ id: 'change', label: '更换难度' }, { id: 'again', label: '再玩一次', style: 'suggested' }] }).then(r => { if (r === 'again') start(G); else if (r === 'change') newScreen(); }), 500);
      }
      body.addEventListener('click', e => {
        const lv = e.target.closest('[data-lv]');
        if (lv) {
          const v = lv.getAttribute('data-lv');
          if (v === 'custom') {
            api.alert({ title: '自定义', html: '<div class="ub-mn-custom"><label>宽度<input class="ub-entry" type="number" min="4" max="40" value="20" data-c="w"></label><label>高度<input class="ub-entry" type="number" min="4" max="24" value="12" data-c="h"></label><label>地雷数<input class="ub-entry" type="number" min="1" max="300" value="35" data-c="m"></label></div>', buttons: [{ id: 'c', label: '取消' }, { id: 'ok', label: '开始游戏', style: 'suggested' }],
              extra: d => { api._cust = d; } }).then(r => {
              if (r !== 'ok') return;
              const g = k => +q('[data-c="' + k + '"]', api._cust).value;
              const w = Math.max(4, Math.min(40, g('w') || 20)), hh = Math.max(4, Math.min(24, g('h') || 12));
              start({ w, h: hh, m: Math.max(1, Math.min(w * hh - 9, g('m') || 35)) });
            });
          } else start(LEVELS[+v]);
          return;
        }
        const t = e.target.closest('.t');
        if (t && G && !G.over && !G.paused) {
          const i = +t.getAttribute('data-i');
          if (G.cells[i].open) chord(i); else open(i);
          check();
        }
        const b = e.target.closest('[data-a]');
        if (b) act(b.getAttribute('data-a'));
      });
      body.addEventListener('contextmenu', e => {
        const t = e.target.closest('.t'); e.preventDefault();
        if (!t || !G || G.over || G.paused) return;
        const i = +t.getAttribute('data-i'), c = G.cells[i];
        if (c.open) return;
        const useQ = S.set.minesQ !== false;
        c.flag = c.flag === 0 ? 1 : c.flag === 1 ? (useQ ? 2 : 0) : 0;
        G.flags = G.cells.filter(x => x.flag === 1).length;
        paintCell(i); paintStat();
      });
      body.addEventListener('auxclick', e => { const t = e.target.closest('.t'); if (t && e.button === 1 && G && !G.over) { chord(+t.getAttribute('data-i')); check(); } });
      function act(a) {
        if (a === 'back') newScreen();
        else if (a === 'restart' && G) start(G);
        else if (a === 'pause' && G && !G.over && G.started) { G.paused = !G.paused; body.classList.toggle('paused', G.paused); q('[data-a="pause"]', api.hb.end).innerHTML = ui.ic(G.paused ? 'media-playback-start' : 'media-playback-pause'); }
      }
      api.hb.el.addEventListener('click', e => {
        const b = e.target.closest('[data-a]'); if (!b) return;
        const a = b.getAttribute('data-a');
        if (a !== 'menu') return act(a);
        const bs = best();
        api.menu([
          { label: '新游戏', accel: 'Ctrl+N', action: newScreen },
          { label: '最佳成绩', action: () => api.alert({ title: '最佳成绩', body: Object.keys(bs).length ? Object.keys(bs).map(k => k.replace(/x(\d+)$/, '，$1 个地雷').replace('x', ' × ') + '　' + OSSim.u.pad(Math.floor(bs[k] / 60)) + ':' + OSSim.u.pad(bs[k] % 60)).join('\n') : '还没有成绩。' }) },
          { sep: true },
          { label: '使用问号标记', checked: S.set.minesQ !== false, action: () => S.setOpt('minesQ', S.set.minesQ === false) },
          { label: '键盘快捷键', action: () => api.alert({ title: '键盘快捷键', body: '左键  翻开\n右键  插旗 / 问号\n在数字上单击  自动展开周围\nCtrl+N  新游戏\nPause  暂停' }) },
          { label: '帮助', action: () => api.launch('help') },
          { label: '关于 扫雷', action: () => api.alert({ title: '扫雷', body: '40.1（BiliBiliOS 复刻）\n清除隐藏的地雷。\n\n界面复刻学习作品，与 GNOME 项目及 Canonical 无关。' }) }
        ], { anchor: b, side: 'bottom', align: 'end', gap: 4 });
      });
      body.addEventListener('keydown', e => { if (e.ctrlKey && e.key.toLowerCase() === 'n') { e.preventDefault(); newScreen(); } if (e.key === 'Pause' || e.key === 'p') act('pause'); });
      body.tabIndex = 0;
      api.win.on('resize', () => requestAnimationFrame(sizeBoard));
      api.win.on('state', () => setTimeout(sizeBoard, 220));
      api.win.on('blur', () => { if (G && G.started && !G.over && !G.paused) act('pause'); });
      newScreen();
    }
  });
})();
