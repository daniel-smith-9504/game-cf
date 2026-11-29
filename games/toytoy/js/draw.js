/* 抽卡（#/draw）：一次转出三个 Toy，挑一个玩。不限次数、没有奖励、没有稀有度。
   转动是专业老虎机的观感，但没有老虎机的外观（没有拉杆、彩灯、机身）：
   - 三张独立卡片竖着排，每张左边一个 16:9 封面窗，封面从上往下滚；只有图转，文字不转
   - canvas 画滚动：先上抬蓄势 → 加速 → 匀速（竖向运动模糊）→ 减速 → 冲过头 → 弹回落定
   - 三条依次停（约 0.8s / 1.0s / 1.3s），最后一条稍慢、落定时扫一道高光；再抽时上一轮的封面往下转走，不突变
   - 文字在这一条冲到最高点时从右边滑进来；理由是彩色眉标（合口味 / 新作 / 很多人玩 / 小众发现）+ 具体依据
   - 触发：底部绿色大按钮（和库里「开始游戏」同款）点一下就抽（电脑按空格），转动中置灰到转完；字体字号都用全站规范；转动中按钮变「抽卡中」不能点，玩家只能等结果
   入口只在顶栏「随机」左边的「抽卡」按钮，默认还是进商店。推荐逻辑见 js/pick.js。
   存档：TS.state.dw 当前这一轮和连续天数，TS.state.dk 挑过的，TS.state.ps 挑了一个时另外两个（光转不挑的不记）。 */
(function () {
  'use strict';
  const TS = (window.TS = window.TS || {});
  const U = () => TS.ui;
  const $ = (s, r) => (r || document).querySelector(s);
  const pad = (n) => (n < 10 ? '0' : '') + n;
  const dayOf = (ms) => { const d = BJ(ms); return d.y + '-' + pad(d.m + 1) + '-' + pad(d.d); };
  const today = () => dayOf();
  const yesterday = () => dayOf(Date.now() - 86400e3);
  const D = () => (TS.state.dw = TS.state.dw || {});
  const reduced = () => matchMedia('(prefers-reduced-motion:reduce)').matches;

  // 理由的眉标：种类 → [名字, 颜色类, 图标路径]
  const KIND = {
    like: ['合口味', 'k-like', 'M8 1.5a6.5 6.5 0 100 13 6.5 6.5 0 000-13zm0 2.2a4.3 4.3 0 110 8.6 4.3 4.3 0 010-8.6zm0 2.2a2.1 2.1 0 100 4.2 2.1 2.1 0 000-4.2z'],
    new: ['新作', 'k-new', 'M8 1l1.6 4.4L14 7l-4.4 1.6L8 13l-1.6-4.4L2 7l4.4-1.6z'],
    hot: ['很多人玩', 'k-hot', 'M8.6 1c.4 2.4 2.9 3.7 2.9 6.6A3.5 3.5 0 018 11.2a3 3 0 01-3-3c0-1.2.6-2 1.2-2.6-.1 1 .4 1.8 1.2 2 0-2.6.5-4.6 1.2-6.6zM4 9.5c0 2.8 1.9 5 4 5s4-2.2 4-5c0 2.3-1.8 3.7-4 3.7S4 11.8 4 9.5z'],
    rand: ['随机', 'k-rand', 'M3 2h10a1 1 0 011 1v10a1 1 0 01-1 1H3a1 1 0 01-1-1V3a1 1 0 011-1zm2 2a1.2 1.2 0 100 2.4A1.2 1.2 0 005 4zm6 0a1.2 1.2 0 100 2.4A1.2 1.2 0 0011 4zM8 6.8a1.2 1.2 0 100 2.4 1.2 1.2 0 000-2.4zM5 9.6A1.2 1.2 0 105 12a1.2 1.2 0 000-2.4zm6 0a1.2 1.2 0 100 2.4 1.2 1.2 0 000-2.4z'],
    gem: ['小众发现', 'k-gem', 'M6.8 1.5a5.3 5.3 0 014.3 8.4l3.4 3.4-1.2 1.2-3.4-3.4A5.3 5.3 0 116.8 1.5zm0 1.8a3.5 3.5 0 100 7 3.5 3.5 0 000-7z'],
  };
  const icon = (k) => `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="${KIND[k][2]}" fill="currentColor"/></svg>`;
  // 理由 → [种类, 具体依据]（也兼容旧存档里的纯文字理由）
  function whyOf(c, t) {
    let k = 'hot', txt = '';
    if (Array.isArray(c.why)) { k = c.why[0]; txt = c.why[1]; }
    else { txt = c.why || ''; k = c.sl === 'you' ? 'like' : c.sl === 'hot' ? 'new' : 'gem'; }
    if (!KIND[k]) k = 'hot';
    const u = U();
    const age = Math.max(1, Math.round((Date.now() / 1000 - t.ct) / 86400));
    let detail = txt;
    if (k === 'new') detail = '上线 ' + age + ' 天 · 每天约 ' + u.num(Math.round(TS.pick.heatRate(t))) + ' 人次';
    else if (k === 'gem') detail = '只有 ' + u.num(t.n) + ' 人次玩过';
    else if (k === 'hot' || k === 'rand') detail = '累计 ' + u.num(t.n) + ' 人次 · ' + (t.tags.slice(0, 2).join(' · ') || u.catName(t.c));
    return [k, detail, k === 'new' && txt === '本周新作' ? '本周新作' : KIND[k][0]];
  }

  let spin = null; // 正在转的这一轮
  const shown = {}; // 这次打开后转出来过的：只在内存里避开重复，不算「不喜欢」

  function newRound() {
    const d = D();
    if (d.cur) { d.cur.c.forEach((c) => (shown[c.id] = 1)); if (!d.cur.pick) TS.ach && TS.ach.ev('draw', 'reroll'); }
    d.sk = d.ld === today() ? d.sk || 1 : d.ld === yesterday() ? (d.sk || 0) + 1 : 1;
    d.ld = today();
    d.u = (d.u || 0) + 1;
    d.cur = { c: d.mode === 'rand' ? TS.pick.handRandom(shown) : TS.pick.hand(shown), pick: '' };
    if (d.mode === 'rand') TS.ach && TS.ach.ev('draw', { rand: 1 });
    TS.save();
    TS.ach && TS.ach.ev('draw', 'deal');
    return d.cur;
  }
  function pick(id) {
    const d = D(), cur = d.cur, s = TS.state; if (!cur || cur.pick === id) return;
    const now = Date.now();
    if (!cur.pick) { d.n = (d.n || 0) + 1; cur.c.forEach((c) => { if (c.id !== id) s.ps[c.id] = now; }); }
    cur.pick = id;
    if (!s.dk[id]) {
      s.dk[id] = { t: now };
      d.tot = Math.max(d.tot || 0, Object.keys(s.dk).length - 1) + 1; // 一共挑过几个（成就用；dk 只留最近 600 个）
      const ids = Object.keys(s.dk);
      if (ids.length > 600) ids.sort((a, b) => s.dk[a].t - s.dk[b].t).slice(0, ids.length - 600).forEach((x) => delete s.dk[x]);
    }
    delete s.ps[id];
    TS.save();
    TS.ach && TS.ach.ev('draw', { pick: id });
  }

  // ---------- 卡片 ----------
  function infoHtml(c) {
    const u = U(), t = u.byId[c.id]; if (!t) return '';
    const w = whyOf(c, t);
    const fav = TS.state.fav[t.id] && TS.state.fav[t.id].on;
    return [`<div class="dw-why ${KIND[w[0]][1]}"><span class="dw-k">${icon(w[0])}${w[2]}</span><span class="dw-d">${u.esc(w[1])}</span></div>`,
      `<a class="dw-t" href="#/app/${t.id}" data-pk="${t.id}">${u.esc(t.t)}</a>
      <div class="dw-m"><span>${u.esc(t.a)}</span><i></i><span>${u.catName(t.c)}</span><i></i><span>${u.num(t.n)} 次游玩</span></div>
      <div class="dw-act"><button class="btn-green" data-play="${t.id}" data-pk="${t.id}">开始游玩</button><button class="btn-gray" data-playwin="${t.id}" data-pk="${t.id}">窗口游玩</button><button class="dw-fav${fav ? ' on' : ''}" data-fav="${t.id}" data-favshort="1" title="先收藏起来，接着抽">${fav ? '已收藏' : '收藏'}</button></div>`];
  }
  // 理由放在 .dw-top（电脑在文字上方，手机是卡片顶上一整行），其余放 .dw-info
  function putInfo(card, c, anim) {
    const h = c ? infoHtml(c) : ['', ''];
    const top = card.querySelector('.dw-top'), info = card.querySelector('.dw-info');
    top.innerHTML = h[0] || ''; info.innerHTML = h[1] || '';
    [top, info].forEach((e) => { e.classList.remove('out', 'in'); if (anim) void e.offsetWidth; e.classList.add('in'); });
  }
  const cardHtml = (i) => `<div class="dw-card" data-i="${i}"><div class="dw-top"></div><div class="dw-win"><canvas></canvas><a class="dw-img" data-pk=""></a><i class="dw-sheen"></i></div><div class="dw-info"></div></div>`;

  // ---------- 页面 ----------
  function page(el) {
    stopAll();
    const d = D(), cur = d.cur;
    el.innerHTML = `<div class="dwp">
      <div class="dw-head"><h1 class="dw-title">抽卡</h1></div>
      <div class="dw-bar"><div class="dw-mode" id="dwMode"><i></i><button data-mode="ai">智能推荐</button><button data-mode="rand">纯随机</button></div>
        <div class="dw-schw"><button class="dw-sch" id="dwSch"></button><div class="dw-schm" id="dwSchM" hidden></div></div></div>
      <div class="dw-cards" id="dwCards">${[0, 1, 2].map(cardHtml).join('')}</div>
      <div class="dw-dock"><button class="dw-play" id="dwGo"><i class="dw-spin"></i><b>抽卡</b></button></div>
    </div>`;
    const cards = el.querySelectorAll('.dw-card');
    el.querySelector('#dwCards').addEventListener('click', (e) => {
      const a = e.target.closest('[data-pk]'); if (a && a.dataset.pk) { pick(a.dataset.pk); return; }
    }, true);
    bindGo($('#dwGo'));
    renderMode();
    el.querySelector('#dwMode').addEventListener('click', (e) => { const b = e.target.closest('[data-mode]'); if (!b || spin) return; D().mode = b.dataset.mode === 'rand' ? 'rand' : 'ai'; TS.save(); TS.buzz(8); renderMode(); });
    el.querySelector('#dwSch').addEventListener('click', (e) => { e.stopPropagation(); const m = $('#dwSchM'); m.hidden = !m.hidden; if (!m.hidden) renderSchMenu(); });
    el.querySelector('#dwSchM').addEventListener('click', (e) => { const b = e.target.closest('[data-sch]'); if (!b) return; TS.pick.switchTo(b.dataset.sch); $('#dwSchM').hidden = true; TS.buzz(8); renderMode(); });
    document.addEventListener('click', closeSchMenu);
    if (cur && cur.c.length) cards.forEach((card, i) => { card.hidden = !cur.c[i]; setStatic(card, cur.c[i]); });
    else { cards.forEach((card) => card.classList.add('idle')); idleCovers(cards); }
    setBtn(cur && cur.c.length ? 'again' : 'go');
  }
  function closeSchMenu(e) { const m = $('#dwSchM'); if (!m) { document.removeEventListener('click', closeSchMenu); return; } if (!e.target.closest('.dw-schw')) m.hidden = true; }
  // 顶上的二选开关 + 当前推荐方案（点开能切换方案，或去推荐设置细调）
  function renderMode() {
    const rand = D().mode === 'rand', box = $('#dwMode'); if (!box) return;
    box.classList.toggle('r', rand);
    box.querySelectorAll('button').forEach((b) => b.classList.toggle('on', (b.dataset.mode === 'rand') === rand));
    const sc = TS.pick.current(), off = !TS.pick.P().on;
    $('#dwSch').innerHTML = rand ? '<span>三张都随机，不看口味</span>' : `<span>方案</span><b>${U().esc(sc.n)}</b>${off ? '<em>智能推荐已关</em>' : ''}<i></i>`;
    $('#dwSch').disabled = rand;
  }
  function renderSchMenu() {
    const u = U(), cur = TS.pick.current();
    $('#dwSchM').innerHTML = TS.pick.schemes().map((sc) => `<button data-sch="${sc.id}" class="${sc.id === cur.id ? 'on' : ''}">${u.esc(sc.n)}</button>`).join('') + '<a href="#/rec">调整推荐方案…</a>';
  }
  function idleCovers(cards) {
    const u = U(), pool = u.toys.filter((t) => t.n >= 1e4);
    cards.forEach((card) => { const t = pool[(Math.random() * pool.length) | 0]; card.querySelector('.dw-img').innerHTML = `<img class="ld" src="${u.esc(u.img(t.p, 480, 270))}" alt="">`; });
  }
  function setStatic(card, c) {
    const u = U(), t = c && u.byId[c.id];
    card.classList.remove('idle', 'spinning', 'landed');
    if (!t) return;
    const a = card.querySelector('.dw-img'); a.href = '#/app/' + t.id; a.dataset.pk = t.id;
    a.innerHTML = `<img class="ld" src="${u.esc(u.img(t.p, 480, 270))}" alt="">`;
    putInfo(card, c, false);
  }
  function setBtn(mode) {
    const b = $('#dwGo'); if (!b) return;
    b.dataset.mode = mode;
    // 和库里「开始游戏」同款的绿色大按钮；转动中置灰、前面转个小圈
    b.querySelector('b').textContent = mode === 'spin' ? '抽取中…' : mode === 'again' ? '再抽一次' : '抽卡';
    b.disabled = mode === 'spin';
    if (mode === 'again' && b._was === 'spin') { b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); TS.buzz(10); }
    b._was = mode;
  }

  // ---------- 触发：点一下就抽；转动中点一下停一张 ----------
  let lockUntil = 0;
  function bindGo(b) {
    // 按下态用 class 控制（手机上 :active 不一定触发），松手弹回
    const up = () => b.classList.remove('down');
    b.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || b.disabled) return;
      b.classList.add('down'); TS.buzz(14);
    });
    b.addEventListener('pointerup', up); b.addEventListener('pointerleave', up); b.addEventListener('pointercancel', up);
    b.addEventListener('contextmenu', (e) => e.preventDefault());
    b.addEventListener('click', () => {
      if (b.dataset.mode === 'spin') return; // 转动中只能等结果
      start(0);
    });
  }
  // 电脑：空格 = 抽卡 / 停（按钮跟着按下一下）
  document.addEventListener('keydown', (e) => {
    if (e.code !== 'Space' || !$('#dwGo') || /INPUT|TEXTAREA|SELECT|BUTTON/.test(e.target.tagName || '')) return;
    e.preventDefault();
    if (e.repeat) return;
    const b = $('#dwGo'); if (b.disabled) return;
    b.classList.add('down'); setTimeout(() => b.classList.remove('down'), 120);
    if (!spin) start(0);
  });

  // ---------- 转动 ----------
  // 每条：① 上抬蓄势 ANT ② 加速 ACC ③ 匀速 ④ 减速并冲过头 ⑤ 回弹（先回到 −2% 再归零）；三条错开 30ms 起转
  // 落定约 0.8 / 1.0 / 1.3 秒，三张之间隔 0.2～0.3 秒
  const ANT = 70, ACC = 120;
  const PLAN = [
    { delay: 0, cruise: 200, dec: 280, over: 0.1, back: 160 },
    { delay: 30, cruise: 330, dec: 300, over: 0.1, back: 160 },
    { delay: 60, cruise: 470, dec: 400, over: 0.12, back: 190, crawl: true },
  ];
  const V = 24; // 匀速时每秒滚过几张
  let fillPool = null, fillUses = 0;
  function start(power) {
    if (spin || !$('#dwGo') || Date.now() < lockUntil) return;
    // 记下每格现在显示的封面：开转时让它往下转走，而不是一下子换掉
    const prevImgs = [...document.querySelectorAll('#dwCards .dw-card')].map((card) => { const im = card.querySelector('.dw-img img'); return im && im.src ? loadImg(im.src) : null; });
    const u = U(), cur = newRound();
    TS.buzz(14);
    const cards = document.querySelectorAll('#dwCards .dw-card');
    // 填充用的封面：随机 8 张，转的时候循环用（canvas 画，不会出现没加载好的空框）
    if (!fillPool || fillUses++ > 6) { // 填充封面复用几轮再换，省流量
      const pool = u.toys.filter((t) => t.n >= 3000);
      fillPool = []; fillUses = 0;
      for (let k = 0; k < 8; k++) fillPool.push(loadImg(u.img(pool[(Math.random() * pool.length) | 0].p, 240, 135)));
    }
    const fill = fillPool;
    const boost = 1 + power * 0.15; // 蓄力满了初速快 15%
    spin = { t0: performance.now(), reels: [], raf: 0, done: 0, boost };
    cards.forEach((card, i) => { card.hidden = !cur.c[i]; });
    cards.forEach((card, i) => {
      const c = cur.c[i], t = c && u.byId[c.id];
      if (!c) return;
      const cv = card.querySelector('canvas'), win = card.querySelector('.dw-win');
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      cv.width = Math.round(win.clientWidth * dpr); cv.height = Math.round(win.clientHeight * dpr);
      const P = Object.assign({}, PLAN[i], { over: PLAN[i].over + power * 0.05 }), v = (V * boost) / 1000; // 张 / 毫秒
      const accD = (v * ACC) / 2, decD = (v * P.dec) / (P.crawl ? 4 : 3);
      // 落点取整：按计划算出总路程，取整后反推匀速时长，保证停在整张上
      const N = Math.max(4, Math.round(accD + v * P.cruise + decD - P.over));
      const cruise = Math.max(0, (N + P.over - accD - decD) / v);
      const r = { i, card, cv, ctx: cv.getContext('2d'), W: cv.width, H: cv.height, P, v, N, c, t,
        target: t ? loadImg(u.img(t.p, 480, 270)) : null, prev: prevImgs[i], fill, seed: (Math.random() * 1000) | 0, phase: 'run', s: 0, speed: 0, textShown: false };
      r.t1 = P.delay + ANT; r.t2 = r.t1 + ACC; r.t3 = r.t2 + cruise; r.t4 = r.t3 + P.dec; r.t5 = r.t4 + P.back;
      r.s3 = accD + v * cruise; // 开始减速时的位置
      spin.reels.push(r);
      card.classList.remove('idle', 'landed'); card.classList.add('spinning');
      card.querySelectorAll('.dw-top,.dw-info').forEach((e) => { e.classList.remove('in'); e.classList.add('out'); });
      draw(r); // 先在 canvas 上画出上一轮的封面，再藏掉 <img>，换手时不闪
      const a = card.querySelector('.dw-img'); a.innerHTML = ''; a.dataset.pk = ''; a.removeAttribute('href');
    });
    if (!cur.c.length) { stopAll(); setBtn('again'); TS.ui.toast('没有可以抽的了，试试在推荐设置里少屏蔽几项'); return; }
    setBtn('spin');
    if (reduced()) { spin.reels.forEach((r) => land(r, true)); return; }
    const loop = (now) => { if (!spin) return; if (!$('#dwGo')) { stopAll(); return; } frame(now - spin.t0); if (spin) spin.raf = requestAnimationFrame(loop); };
    spin.raf = requestAnimationFrame(loop);
  }
  function loadImg(src) { const im = new Image(); im.referrerPolicy = 'no-referrer'; im.decoding = 'async'; im.src = src; return im; }
  const easeOut3 = (x) => 1 - Math.pow(1 - x, 3), easeOut4 = (x) => 1 - Math.pow(1 - x, 4);
  // 第 r 条在 t 毫秒时的位置 s（单位：张，越大越往下）和速度（张 / 毫秒）
  function posAt(r, t) {
    const P = r.P;
    if (t < P.delay) return [0, 0];
    if (t < r.t1) { const x = (t - P.delay) / ANT; return [-0.08 * Math.sin((x * Math.PI) / 2), 0]; } // 上抬蓄势
    if (t < r.t2) { const x = (t - r.t1) / ACC; return [-0.08 + ((r.v * ACC) / 2 + 0.08) * x * x, r.v * x]; } // 加速
    if (t < r.t3) return [(r.v * ACC) / 2 + r.v * (t - r.t2), r.v]; // 匀速
    const end = r.N + P.over;
    if (t < r.t4) { // 减速，冲过头
      const x = (t - r.t3) / (r.t4 - r.t3), e = P.crawl ? easeOut4 : easeOut3;
      return [r.s3 + (end - r.s3) * e(x), r.v * Math.pow(1 - x, P.crawl ? 3 : 2)];
    }
    if (t < r.t5) { // 回弹
      const x = (t - r.t4) / (r.t5 - r.t4);
      if (x < 0.58) return [end - (P.over + 0.02) * Math.sin(((x / 0.58) * Math.PI) / 2), 0];
      return [r.N - 0.02 + 0.02 * Math.sin((((x - 0.58) / 0.42) * Math.PI) / 2), 0];
    }
    return [r.N, 0];
  }
  function frame(t) {
    spin.reels.forEach((r) => {
      if (r.phase === 'done') return;
      const ps = posAt(r, t);
      r.s = ps[0]; r.speed = ps[1];
      draw(r);
      if (!r.textShown && t >= r.t4) { r.textShown = true; showText(r); } // 冲到最高点时文字就进来
      if (r.P.crawl && t >= r.t3 && !r.glow) { r.glow = 1; r.card.classList.add('suspense'); }
      if (t >= r.t5) land(r);
    });
  }
  // 画一条：当前位置附近的几张封面；转得快时同一帧错位叠 5 层，做出竖向运动模糊
  function draw(r) {
    const { ctx, W, H } = r;
    ctx.clearRect(0, 0, W, H);
    const blur = Math.min(1, (r.speed * 1000) / (V * 1.25));
    const samples = blur > 0.08 ? 5 : 1;
    const spread = blur * H * 0.14;
    const base = Math.floor(r.s);
    // 第 j 层用 1/(j+1) 的透明度叠上去 = 各层等权平均，不透底、不偏心；从中间往两边排
    const order = [0, -1, 1, -2, 2];
    for (let j = 0; j < samples; j++) {
      const off = samples === 1 ? 0 : (order[j] / 4) * spread;
      ctx.globalAlpha = 1 / (j + 1);
      for (let k = base - 1; k <= base + 1; k++) {
        const y = (r.s - k) * H + off; // 第 k 张：s 增大时往下走，新的一张从上面下来
        if (y <= -H || y >= H) continue;
        const im = k === r.N ? r.target : k === 0 && r.prev ? r.prev : r.fill[((k * 7 + r.seed) % r.fill.length + r.fill.length) % r.fill.length];
        if (im && im.complete && im.naturalWidth) drawCover(ctx, im, y, W, H);
        else { ctx.fillStyle = '#22384d'; ctx.fillRect(0, y, W, H); }
      }
    }
    ctx.globalAlpha = 1;
  }
  // 按 object-fit:cover 的方式裁切，落定换成 <img> 时比例不跳
  function drawCover(ctx, im, y, W, H) {
    const iw = im.naturalWidth, ih = im.naturalHeight, k = Math.max(W / iw, H / ih);
    const sw = W / k, sh = H / k;
    ctx.drawImage(im, (iw - sw) / 2, (ih - sh) / 2, sw, sh, 0, y, W, H);
  }
  function showText(r) {
    putInfo(r.card, r.c, true);
  }
  function land(r, instant) {
    if (r.phase === 'done') return;
    r.phase = 'done';
    if (instant) { r.s = r.N; r.speed = 0; draw(r); if (!r.textShown) { r.textShown = true; showText(r); } }
    r.card.classList.remove('spinning', 'suspense'); r.card.classList.add('landed');
    r.card.querySelector('.dw-sheen').classList.toggle('big', !!r.P.crawl);
    const a = r.card.querySelector('.dw-img');
    if (r.t) {
      a.href = '#/app/' + r.t.id; a.dataset.pk = r.t.id;
      const html = `<img class="ld" src="${U().esc(U().img(r.t.p, 480, 270))}" alt="">`;
      if (r.target && r.target.complete && r.target.naturalWidth) a.innerHTML = html;
      else if (r.target) r.target.onload = () => { if (a.isConnected && a.dataset.pk === r.t.id) { a.innerHTML = html; r.s = r.N; r.speed = 0; draw(r); } };
    }
    if (r.card.isConnected) TS.buzz(r.i === 2 ? [16, 36, 28] : 18);
    spin.done++;
    if (spin.done === spin.reels.filter((x) => x.c).length) finish();
  }
  function finish() {
    cancelAnimationFrame(spin.raf);
    spin = null;
    lockUntil = Date.now() + 250; // 防连点把刚转出来的刷掉
    setBtn('again');
  }
  function stopAll() { if (spin) { cancelAnimationFrame(spin.raf); spin = null; } }

  TS.draw = { page };
})();
