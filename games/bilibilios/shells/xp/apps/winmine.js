/* ===========================================================
   OSSim · Windows XP —— 扫雷（三档难度 + 自定义、笑脸、计时、旗子/问号、双键揭开、英雄榜）
   方块数字、地雷、旗子为原创像素画（SVG 位图），LED 数字为自绘七段管
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.xp = OSSim.ns.xp || {};
  NS.apps = NS.apps || {};
  const { h, q, qa, esc } = OSSim.u;

  const LEVELS = { b: { w: 9, h: 9, m: 10, n: '初级' }, i: { w: 16, h: 16, m: 40, n: '中级' }, e: { w: 30, h: 16, m: 99, n: '高级' } };
  const COLORS = ['', '#0000ff', '#008000', '#ff0000', '#000080', '#800000', '#008080', '#000000', '#808080'];
  const DIG = {
    1: ['....##....', '...###....', '..####....', '.#####....', '...###....', '...###....', '...###....', '...###....', '...###....', '...###....', '.#######..', '.#######..'],
    2: ['.#######..', '#########.', '###...###.', '......###.', '.....####.', '...#####..', '..####....', '.####.....', '####......', '###.......', '#########.', '#########.'],
    3: ['########..', '#########.', '......###.', '......###.', '......###.', '..######..', '..######..', '......###.', '......###.', '......###.', '#########.', '########..'],
    4: ['....####..', '...#####..', '..###.##..', '.###..##..', '###...##..', '#########.', '#########.', '......##..', '......##..', '......##..', '......##..', '......##..'],
    5: ['#########.', '#########.', '###.......', '###.......', '########..', '#########.', '......###.', '......###.', '......###.', '###...###.', '#########.', '.#######..'],
    6: ['.#######..', '#########.', '###.......', '###.......', '########..', '#########.', '###...###.', '###...###.', '###...###.', '###...###.', '#########.', '.#######..'],
    7: ['#########.', '#########.', '......###.', '......###.', '.....###..', '....###...', '....###...', '...###....', '...###....', '..###.....', '..###.....', '..###.....'],
    8: ['.#######..', '#########.', '###...###.', '###...###.', '###...###.', '.#######..', '.#######..', '###...###.', '###...###.', '###...###.', '#########.', '.#######..']
  };
  const MINE = ['................', '.......k........', '.......k........', '...k.kkkkk.k....', '....kkkkkkk.....', '...kkwwkkkkk....', '...kkwwkkkkk....', '.kkkkkkkkkkkkk..', '...kkkkkkkkk....', '...kkkkkkkkk....', '....kkkkkkk.....', '...k.kkkkk.k....', '.......k........', '.......k........', '................', '................'];
  const FLAG = ['................', '................', '.......rr.......', '.....rrrr.......', '....rrrrr.......', '.....rrrr.......', '.......rr.......', '........k.......', '........k.......', '......kkkk......', '....kkkkkkkk....', '....kkkkkkkk....', '................', '................', '................', '................'];
  const QM = ['................', '................', '.....kkkkk......', '....kk...kk.....', '....kk...kk.....', '.........kk.....', '........kk......', '.......kk.......', '.......kk.......', '................', '.......kk.......', '.......kk.......', '................', '................', '................', '................'];
  function bmp(rows, colors, ox, oy) {
    let r = '';
    rows.forEach((row, y) => { for (let x = 0; x < row.length; x++) { const c = row[x]; if (c !== '.') r += '<rect x="' + (x + ox) + '" y="' + (y + oy) + '" width="1" height="1" fill="' + (colors[c] || colors['#']) + '"/>'; } });
    return OSSim.u.svgUrl('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" width="16" height="16" shape-rendering="crispEdges">' + r + '</svg>');
  }
  let IMG = null;
  function images() {
    if (IMG) return IMG;
    IMG = { n: [] };
    for (let i = 1; i <= 8; i++) IMG.n[i] = bmp(DIG[i], { '#': COLORS[i] }, 3, 2);
    IMG.mine = bmp(MINE, { k: '#000', w: '#fff' }, 0, 0);
    IMG.flag = bmp(FLAG, { r: '#f00', k: '#000' }, 0, 0);
    IMG.q = bmp(QM, { k: '#000' }, 0, 0);
    IMG.wrong = OSSim.u.svgUrl('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" width="16" height="16" shape-rendering="crispEdges"><image href="' + IMG.mine + '" width="16" height="16"/><path d="M2 2L14 14M14 2L2 14" stroke="#f00" stroke-width="1.6"/></svg>');
    return IMG;
  }
  /* 七段 LED */
  const SEG = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg', '-': 'g' };
  function led(n) {
    let s = n < 0 ? '-' + String(Math.min(99, -n)).padStart(2, '0') : String(Math.min(999, n)).padStart(3, '0');
    return s.split('').map(ch => {
      const on = SEG[ch] || '';
      const P = { a: 'M2 1H11L9 3H4Z', b: 'M11 2V11L9.5 10V4Z', c: 'M11 13V22L9.5 20V14Z', d: 'M2 23H11L9 21H4Z', e: 'M1 13V22L2.5 20V14Z', f: 'M1 2V11L2.5 10V4Z', g: 'M2 12L3.5 11H9.5L11 12L9.5 13H3.5Z' };
      return '<svg viewBox="0 0 12 24" width="13" height="23">' + Object.keys(P).map(k => '<path d="' + P[k] + '" fill="' + (on.indexOf(k) >= 0 ? '#ff0000' : '#3a0000') + '"/>').join('') + '</svg>';
    }).join('');
  }
  function face(kind) {
    const eyes = kind === 'dead' ? '<path d="M5 6L7 8M7 6L5 8M10 6L12 8M12 6L10 8" stroke="#000" stroke-width="1"/>'
      : kind === 'win' ? '<path d="M3 6.5H14M4 6H8V8.5H4ZM9 6H13V8.5H9Z" fill="#000" stroke="#000" stroke-width=".6"/>'
      : '<rect x="5.5" y="5.5" width="2" height="2" fill="#000"/><rect x="9.5" y="5.5" width="2" height="2" fill="#000"/>';
    const mouth = kind === 'dead' ? '<path d="M5.5 13Q8.5 10 11.5 13" fill="none" stroke="#000" stroke-width="1"/>' : kind === 'oh' ? '<circle cx="8.5" cy="11.8" r="1.6" fill="none" stroke="#000" stroke-width="1"/>' : '<path d="M5 10.5Q8.5 14 12 10.5" fill="none" stroke="#000" stroke-width="1"/>';
    return '<svg viewBox="0 0 17 17" width="17" height="17" shape-rendering="crispEdges"><circle cx="8.5" cy="8.5" r="7.8" fill="#ffff00" stroke="#000" stroke-width="1"/>' + eyes + mouth + '</svg>';
  }
  const sizeFor = lv => ({ w: lv.w * 16 + 30, h: lv.h * 16 + 121 });
  function levelOf(store) { const k = store.get('app:winmine:level', 'b'); return k === 'c' ? Object.assign({ n: '自定义' }, store.get('app:winmine:custom', { w: 20, h: 12, m: 40 })) : LEVELS[k] || LEVELS.b; }

  NS.apps.winmine = {
    id: 'winmine', name: '扫雷', icon: 'mine', exe: 'winmine.exe', mem: 2, resizable: false, maximizable: false,
    size: (a, S) => sizeFor(levelOf(S.ctx.store)),
    render(body, api) {
      const S = api.S, I = images();
      let lvKey = api.store.get('level', 'b'), marks = api.store.get('marks', true);
      let L, cells, state, timer = 0, tick = null, flags = 0, opened = 0, pressed = [], btnDown = 0;
      body.classList.add('wm-game');
      body.innerHTML = '<div class="mn-board"><div class="mn-top"><div class="mn-led mn-cnt"></div><button class="mn-face"></button><div class="mn-led mn-time"></div></div><div class="mn-field"></div></div>';
      const field = q('.mn-field', body), faceEl = q('.mn-face', body);
      const bar = api.menubar([
        { label: '游戏(&G)', items: () => [
          { label: '开局(&N)', key: 'F2', action: newGame }, '-',
          { label: '初级(&B)', checked: lvKey === 'b', action: () => setLevel('b') }, { label: '中级(&I)', checked: lvKey === 'i', action: () => setLevel('i') },
          { label: '高级(&E)', checked: lvKey === 'e', action: () => setLevel('e') }, { label: '自定义(&C)...', checked: lvKey === 'c', action: customDlg }, '-',
          { label: '标记(?)(&M)', checked: marks, action: () => { marks = !marks; api.store.set('marks', marks); } }, { label: '颜色(&L)', checked: true }, { label: '声音(&S)', checked: false }, '-',
          { label: '扫雷英雄榜(&T)...', action: heroes }, '-', { label: '退出(&X)', action: () => api.close() }] },
        { label: '帮助(&H)', items: [{ label: '目录(&C)', key: 'F1', action: () => S.launch('help', { topic: 'winmine' }) }, { label: '查找帮助主题(&S)...', action: () => S.launch('help', { topic: 'winmine' }) }, { label: '使用帮助(&H)', action: () => S.launch('help') }, '-', { label: '关于扫雷(&A)...', action: () => api.about({ app: '扫雷', icon: 'mine' }) }] }
      ]);
      function setLevel(k) { lvKey = k; api.store.set('level', k); newGame(true); }
      function newGame(resize) {
        L = levelOf(S.ctx.store);
        clearInterval(tick); tick = null; timer = 0; flags = 0; opened = 0; state = 'ready';
        cells = Array.from({ length: L.w * L.h }, () => ({ mine: false, n: 0, open: false, mark: 0 }));
        field.style.gridTemplateColumns = 'repeat(' + L.w + ', 16px)';
        field.innerHTML = cells.map((_, i) => '<i class="c" data-i="' + i + '"></i>').join('');
        setFace('smile'); paintLed();
        if (resize) { const s = sizeFor(L); api.win.setRect({ w: s.w, h: s.h }); }
      }
      function setFace(k) { faceEl.innerHTML = face(k); faceEl.dataset.f = k; }
      function paintLed() { q('.mn-cnt', body).innerHTML = led(L.m - flags); q('.mn-time', body).innerHTML = led(timer); }
      const el = i => field.children[i];
      function nb(i) { const x = i % L.w, y = Math.floor(i / L.w), r = []; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dy) continue; const nx = x + dx, ny = y + dy; if (nx >= 0 && ny >= 0 && nx < L.w && ny < L.h) r.push(ny * L.w + nx); } return r; }
      function place(safe) {
        let n = 0; const tot = cells.length;
        while (n < L.m) { const i = Math.floor(Math.random() * tot); if (i === safe || cells[i].mine) continue; cells[i].mine = true; n++; }
        cells.forEach((c, i) => { c.n = nb(i).filter(j => cells[j].mine).length; });
      }
      function paint(i) {
        const c = cells[i], e = el(i);
        if (c.open) { e.className = 'c o' + (c.boom ? ' boom' : ''); e.style.backgroundImage = c.mine ? 'url("' + I.mine + '")' : c.n ? 'url("' + I.n[c.n] + '")' : ''; }
        else { e.className = 'c'; e.style.backgroundImage = c.mark === 1 ? 'url("' + I.flag + '")' : c.mark === 2 ? 'url("' + I.q + '")' : ''; }
      }
      function startTimer() { if (tick) return; timer = 1; paintLed(); tick = setInterval(() => { if (timer < 999) { timer++; paintLed(); } }, 1000); }
      api.cleanup(() => clearInterval(tick));
      function reveal(i) {
        const c = cells[i]; if (c.open || c.mark === 1) return;
        if (state === 'ready') { place(i); state = 'play'; startTimer(); }
        if (c.mine) { c.boom = true; c.open = true; paint(i); lose(); return; }
        const stack = [i];
        while (stack.length) {
          const j = stack.pop(), cj = cells[j];
          if (cj.open || cj.mark === 1) continue;
          cj.open = true; cj.mark = 0; opened++; paint(j);
          if (cj.n === 0) nb(j).forEach(k => { if (!cells[k].open) stack.push(k); });
        }
        if (opened === cells.length - L.m) win();
      }
      function chord(i) {
        const c = cells[i]; if (!c.open || !c.n) return;
        const ns = nb(i); if (ns.filter(j => cells[j].mark === 1).length !== c.n) return;
        ns.forEach(j => { if (state === 'play' && !cells[j].open && cells[j].mark !== 1) reveal(j); });
      }
      function lose() {
        state = 'dead'; clearInterval(tick); setFace('dead');
        cells.forEach((c, i) => { if (c.mine && c.mark !== 1 && !c.open) { c.open = true; paint(i); } else if (!c.mine && c.mark === 1) { el(i).className = 'c o'; el(i).style.backgroundImage = 'url("' + I.wrong + '")'; } });
      }
      async function win() {
        state = 'won'; clearInterval(tick); setFace('win');
        cells.forEach((c, i) => { if (c.mine) { c.mark = 1; paint(i); } }); flags = L.m; paintLed();
        if (lvKey === 'c') return;
        const best = api.store.get('best', {});
        if (!best[lvKey] || timer < best[lvKey].t) {
          const name = await api.prompt({ title: '扫雷', label: '已破' + L.n + '记录。\n请留尊姓大名。', value: best[lvKey] ? best[lvKey].n : '匿名' });
          best[lvKey] = { t: timer, n: name || '匿名' }; api.store.set('best', best); heroes();
        }
      }
      function heroes() {
        const best = api.store.get('best', {});
        const row = k => '<div class="mn-hr"><span>' + LEVELS[k].n + ':</span><span>' + (best[k] ? best[k].t : 999) + ' 秒</span><span>' + esc(best[k] ? best[k].n : '匿名') + '</span></div>';
        const w = api.dialog({ title: '扫雷英雄榜', w: 300, h: 170, html: '<div class="xp-dlg"><div>' + row('b') + row('i') + row('e') + '</div><div class="xp-dlg-btns" style="justify-content:space-between"><button class="xp-btn" data-r>重新计分(<u>R</u>)</button><button class="xp-btn def" data-cancel>确定</button></div></div>' });
        q('[data-r]', w.body).addEventListener('click', () => { api.store.set('best', {}); w.close(true); heroes(); });
        q('[data-cancel]', w.body).addEventListener('click', () => w.close(true));
      }
      function customDlg() {
        const c = S.ctx.store.get('app:winmine:custom', { w: 20, h: 12, m: 40 });
        const w = api.dialog({ title: '自定义雷区', w: 250, h: 170, html: '<div class="xp-dlg mn-cust"><div class="f"><label>高度(<u>H</u>):</label><input type="number" class="ch" value="' + c.h + '"><label>宽度(<u>W</u>):</label><input type="number" class="cw" value="' + c.w + '"><label>雷数(<u>M</u>):</label><input type="number" class="cm" value="' + c.m + '"></div><div class="b"><button class="xp-btn def" data-ok>确定</button><button class="xp-btn" data-cancel>取消</button></div></div>' });
        q('[data-ok]', w.body).addEventListener('click', () => {
          const hh = Math.max(9, Math.min(24, +q('.ch', w.body).value || 9)), ww = Math.max(9, Math.min(30, +q('.cw', w.body).value || 9));
          const mm = Math.max(10, Math.min((hh - 1) * (ww - 1), +q('.cm', w.body).value || 10));
          S.ctx.store.set('app:winmine:custom', { w: ww, h: hh, m: mm }); w.close(true); setLevel('c');
        });
        q('[data-cancel]', w.body).addEventListener('click', () => w.close(true));
      }
      /* ---------- 鼠标 ---------- */
      function cellAt(e) { const t = document.elementFromPoint(e.clientX, e.clientY); return t && t.classList && t.classList.contains('c') && field.contains(t) ? +t.getAttribute('data-i') : -1; }
      function press(i, both) {
        pressed.forEach(j => { if (!cells[j].open) paint(j); }); pressed = [];
        if (i < 0) return;
        const list = both ? [i].concat(nb(i)) : [i];
        list.forEach(j => { const c = cells[j]; if (!c.open && c.mark !== 1) { el(j).className = 'c p'; el(j).style.backgroundImage = c.mark === 2 ? 'url("' + I.q + '")' : ''; pressed.push(j); } });
      }
      field.addEventListener('contextmenu', e => e.preventDefault());
      field.addEventListener('pointerdown', e => {
        if (state === 'dead' || state === 'won') return;
        e.preventDefault();
        btnDown = e.buttons;
        const i = cellAt(e); if (i < 0) return;
        if (e.button === 2 && !(e.buttons & 1)) {
          const c = cells[i]; if (c.open) return;
          c.mark = c.mark === 0 ? 1 : c.mark === 1 ? (marks ? 2 : 0) : 0;
          flags += c.mark === 1 ? 1 : (c.mark === 2 || c.mark === 0) && el(i).style.backgroundImage.indexOf(I.flag.slice(0, 40)) >= 0 ? -1 : 0;
          flags = cells.filter(x => x.mark === 1).length;
          paint(i); paintLed(); return;
        }
        setFace('oh');
        press(i, (e.buttons & 3) === 3 || e.button === 1);
        field.setPointerCapture(e.pointerId);
      });
      field.addEventListener('pointermove', e => { if (!btnDown || state === 'dead' || state === 'won' || !(e.buttons & 1 || e.buttons & 4)) return; press(cellAt(e), (e.buttons & 3) === 3 || (e.buttons & 4)); });
      field.addEventListener('pointerup', e => {
        if (!btnDown) return;
        const both = (btnDown & 3) === 3 || (btnDown & 4);
        btnDown = 0;
        const i = cellAt(e);
        press(-1);
        if (state === 'dead' || state === 'won') return;
        setFace('smile');
        if (i < 0) return;
        if (both || cells[i].open) chord(i); else if (e.button === 0) reveal(i);
      });
      faceEl.addEventListener('pointerdown', () => faceEl.classList.add('dn'));
      faceEl.addEventListener('pointerup', () => faceEl.classList.remove('dn'));
      faceEl.addEventListener('pointerleave', () => faceEl.classList.remove('dn'));
      faceEl.addEventListener('click', () => newGame());
      api.listen(body, 'keydown', e => { if (e.key === 'F2') { e.preventDefault(); newGame(); } else if (e.altKey && e.key.length === 1 && bar.openByKey(e.key.toLowerCase())) e.preventDefault(); });
      body.tabIndex = -1;
      newGame();
    }
  };
})();
