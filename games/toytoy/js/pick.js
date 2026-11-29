/* 推荐：全在本机算，只用玩家自己的存档（抽卡挑了 / 没挑、玩过、收藏、不感兴趣）。
   抽卡（js/draw.js）、首页「为你推荐」、探索队列共用。目录数据在 app.js 里准备好后放在 TS.achCtx。
   算法完全公开、玩家可调（推荐设置页 js/recset.js）：
   推荐方案 TS.state.rps（见下面「推荐方案」）：每个方案 { v 改过的数值参数（没改的用出厂值 DEF）, m 手动口味 { tag, cat, au: id → 1 想多看 / −1 不想看,
   an: 作者 id → 名字, fg: 'tag:x' / 'cat:x' / 'au:x' → 忘掉的时间 }, rz 重新养号的时间 }。旧版的 TS.state.rp / rz 第一次读到时变成「默认」方案。
   「不想看」是硬屏蔽：首页、热门位、抽卡三条、探索队列都不会出现，关掉智能推荐也照样生效。 */
(function () {
  'use strict';
  const TS = (window.TS = window.TS || {});
  const DAY = 86400e3;
  const X = () => TS.achCtx || { toys: [], byId: {} };
  const BOOST = 3; // 手动「想多看」给的分（相当于玩过 3 个）

  // ---------- 参数：出厂值 + 说明（设置页照这张表画高级滑块） ----------
  const DEF = {
    on: 1,
    oPick: 1, oPlay: 1, oFav: 1, oPass: 1, oIgn: 1, // 每种记录要不要学
    sPick: 2, sPlay: 1, sDeep: 1, sFav: 1.5, sPass: -0.4, sIgn: -1,
    decay: 30,
    wTag: 1, wCat: 0.6, wAuth: 0.4,
    kHeat: 0.25, kNew: 0, kRand: 1.6,
    minPlays: 1000,
    maxWhy: 3, hotSlots: 2,
  };
  const META = [
    { g: '每种记录算多少分', k: 'sPick', n: '抽卡挑中', d: '抽卡时挑中的那个', min: 0, max: 5, step: 0.1 },
    { g: '每种记录算多少分', k: 'sPlay', n: '玩过', d: '打开玩过的', min: 0, max: 5, step: 0.1 },
    { g: '每种记录算多少分', k: 'sDeep', n: '玩得深再加', d: '同一个玩了 3 次以上，或窗口游玩满 10 分钟，再加这么多；两样都满足加 1.5 倍', min: 0, max: 4, step: 0.1 },
    { g: '每种记录算多少分', k: 'sFav', n: '收藏', d: '收藏夹里的', min: 0, max: 5, step: 0.1 },
    { g: '每种记录算多少分', k: 'sPass', n: '抽卡没挑', d: '挑了一个时另外两个：只是稍微少推同类，不会拉黑', min: -3, max: 0, step: 0.1 },
    { g: '每种记录算多少分', k: 'sIgn', n: '不感兴趣', d: '探索队列里点了「不感兴趣」的', min: -5, max: 0, step: 0.1 },
    { g: '记多久', k: 'decay', n: '记忆天数', d: '过了这么多天，一条记录只剩约三分之一的分量', min: 3, max: 365, step: 1, u: ' 天' },
    { g: '怎么算合口味', k: 'wTag', n: '标签比重', d: '和你喜欢的标签重合多少', min: 0, max: 3, step: 0.1 },
    { g: '怎么算合口味', k: 'wCat', n: '类别比重', d: '游戏 / 互动玩法 / 工具 / 测试…', min: 0, max: 3, step: 0.1 },
    { g: '怎么算合口味', k: 'wAuth', n: '作者比重', d: '你玩过的作者的其他作品', min: 0, max: 3, step: 0.1 },
    { g: '口味以外', k: 'kHeat', n: '热度', d: '正数：玩的人越多越靠前；负数：玩的人越少越靠前', min: -0.8, max: 1.5, step: 0.05 },
    { g: '口味以外', k: 'kNew', n: '新作加分', d: '近 30 天上线的再加这么多', min: 0, max: 3, step: 0.1 },
    { g: '口味以外', k: 'kRand', n: '随机', d: '每次随机加 0～这么多分，越大越杂', min: 0, max: 5, step: 0.1 },
    { g: '口味以外', k: 'minPlays', n: '游玩人次门槛', d: '「为你推荐」只推累计游玩人次不少于这个数的', min: 0, max: 20000, step: 100, opts: [100, 300, 1000, 5000, 20000], u: ' 人次' },
    { g: '别推得太窄', k: 'maxWhy', n: '同一理由最多', d: '「为你推荐」6 个里，同一个理由最多几个', min: 1, max: 6, step: 1, u: ' 个' },
    { g: '别推得太窄', k: 'hotSlots', n: '留给近期很火', d: '「为你推荐」里固定留给近 60 天上线、每天游玩最多的位置', min: 0, max: 4, step: 1, u: ' 个' },
  ];
  // 一键风格：只改数值参数，不动你手动设的口味
  const PRESETS = [
    { k: 'bal', n: '均衡', d: '出厂设置：口味为主，掺一点热门和随机', h: '口味为主', v: {} },
    { k: 'me', n: '懂我', d: '尽量推和你口味最像的', h: '很贴合 · 专注同类', v: { wTag: 1.4, wCat: 0.84, wAuth: 0.56, kRand: 0.4, maxWhy: 5, hotSlots: 0 } },
    { k: 'gem', n: '挖冷门', d: '玩的人越少越靠前', h: '冷门优先 · 门槛 100', v: { kHeat: -0.5, minPlays: 100 } },
    { k: 'new', n: '追新作', d: '近 30 天上线的优先', h: '越新越好 · 丰富混搭', v: { kNew: 1.6, maxWhy: 2, hotSlots: 3 } },
    { k: 'luck', n: '随缘', d: '口味只占一点，主要看运气', h: '随缘 · 丰富混搭', v: { wTag: 0.4, wCat: 0.24, wAuth: 0.16, kRand: 3.5, maxWhy: 2, hotSlots: 3 } },
  ];
  // 简单层的大旋钮：每档对应一组底层参数
  const KNOBS = [
    { k: 'taste', n: '口味贴合', l: '贴合', r: '探索', lv: ['很贴合', '偏贴合', '均衡', '偏探索', '随缘'],
      v: [{ wTag: 1.4, wCat: 0.84, wAuth: 0.56, kRand: 0.4 }, { wTag: 1.2, wCat: 0.72, wAuth: 0.48, kRand: 1 }, { wTag: 1, wCat: 0.6, wAuth: 0.4, kRand: 1.6 }, { wTag: 0.7, wCat: 0.42, wAuth: 0.28, kRand: 2.5 }, { wTag: 0.4, wCat: 0.24, wAuth: 0.16, kRand: 3.5 }] },
    { k: 'heat', n: '热门程度', l: '爆款', r: '冷门', lv: ['爆款', '偏热门', '均衡', '偏小众', '冷门'],
      v: [{ kHeat: 0.8, minPlays: 5000 }, { kHeat: 0.5, minPlays: 1000 }, { kHeat: 0.25, minPlays: 1000 }, { kHeat: 0, minPlays: 300 }, { kHeat: -0.5, minPlays: 100 }] },
    { k: 'fresh', n: '新作', lv: ['不特别', '偏好新作', '越新越好'], v: [{ kNew: 0 }, { kNew: 0.8 }, { kNew: 1.6 }] },
    { k: 'mem', n: '记性', lv: ['近 7 天', '近 30 天', '近 90 天', '记很久'], v: [{ decay: 7 }, { decay: 30 }, { decay: 90 }, { decay: 365 }] },
    { k: 'div', n: '花样', lv: ['专注同类', '均衡', '丰富混搭'], v: [{ maxWhy: 5, hotSlots: 0 }, { maxWhy: 3, hotSlots: 2 }, { maxWhy: 2, hotSlots: 3 }] },
  ];
  const SIGS = [['oPick', 'sPick', '抽卡挑中', 'pick'], ['oPlay', 'sPlay', '玩过', 'play'], ['oFav', 'sFav', '收藏', 'fav'], ['oPass', 'sPass', '抽卡没挑', 'pass'], ['oIgn', 'sIgn', '不感兴趣', 'ign']];

  // ---------- 推荐方案：最多 5 个，每个有自己的参数、口味、重新养号时间，并且只学「它在用的时候」发生的记录 ----------
  // TS.state.rps = { t 改的时间, cur 当前方案 id, list: [{ id, n 名字, v, m, rz, base: { id, t } 从哪个方案复制、复制时间 }], log: [[切换时间, 方案 id], …] }
  // 一条记录（玩过 / 收藏 / 抽卡挑中 / 没挑 / 不感兴趣）归属于它发生时正在用的方案；复制出来的方案还会继承原方案在复制之前的记录
  const MAX_SCHEMES = 5;
  function RPS() {
    const s = TS.state;
    let r = s.rps;
    if (!r || !Array.isArray(r.list) || !r.list.length) {
      // 第一次：把旧的单份设置（rp / rz）变成「默认」方案，之前所有记录都归它
      const old = s.rp || {};
      r = s.rps = { t: 0, cur: 's1', list: [{ id: 's1', n: '默认', v: old.v || {}, m: old.m || {}, rz: s.rz || 0 }], log: [[0, 's1']] };
    }
    if (!r.list.some((x) => x.id === r.cur)) r.cur = r.list[0].id;
    if (!Array.isArray(r.log) || !r.log.length) r.log = [[0, r.cur]];
    return r;
  }
  function RP() {
    const r = RPS(), sc = r.list.find((x) => x.id === r.cur);
    sc.v = sc.v || {}; sc.m = sc.m || {}; ['tag', 'cat', 'au', 'an', 'fg'].forEach((k) => (sc.m[k] = sc.m[k] || {}));
    return sc;
  }
  function P() { const v = RP().v; const o = {}; for (const k in DEF) o[k] = typeof v[k] === 'number' ? v[k] : DEF[k]; return o; }
  const M = () => RP().m;
  const touch = () => { RPS().t = Date.now(); cache = null; TS.save(); };
  function setParams(obj) { const v = RP().v; for (const k in obj) { if (obj[k] === DEF[k]) delete v[k]; else v[k] = obj[k]; } touch(); }
  const setParam = (k, val) => setParams({ [k]: val });
  // 手动口味：kind = tag / cat / au，val = 1 想多看 / −1 不想看 / 0 跟记录学
  function setTaste(kind, id, val, name) {
    const m = M();
    if (val) m[kind][id] = val; else delete m[kind][id];
    if (kind === 'au') { if (val && name) m.an[id] = name; else if (!val) delete m.an[id]; }
    touch();
  }
  // 忘掉：这一项之前学到的分清零（之后的记录照常学）
  function forget(kind, id) { M().fg[kind + ':' + id] = Date.now(); touch(); }
  function factory() { const r = RP(); r.v = {}; r.m = {}; touch(); }
  function isFactory() { const r = RP(); return !Object.keys(r.v).length && ['tag', 'cat', 'au', 'fg'].every((k) => !Object.keys(r.m[k]).length); }
  function snapshot() { return JSON.parse(JSON.stringify(RPS())); }
  function restore(snap) { TS.state.rps = JSON.parse(JSON.stringify(snap)); TS.state.rps.t = Date.now(); cache = null; TS.save(); }
  // 重新养号：这个方案之前的记录都不再算（游玩记录、收藏、成就本身不动，别的方案也不受影响）
  function restart() { RP().rz = Date.now(); touch(); }

  // 方案管理
  const schemes = () => RPS().list;
  const current = () => RP();
  function switchTo(id) {
    const r = RPS(); if (r.cur === id || !r.list.some((x) => x.id === id)) return;
    r.cur = id; r.log.push([Date.now(), id]);
    if (r.log.length > 300) r.log.splice(1, r.log.length - 300);
    touch();
  }
  function createScheme(name, copy) {
    const r = RPS(); if (r.list.length >= MAX_SCHEMES) return null;
    const id = 's' + Date.now().toString(36);
    const src = RP();
    const sc = copy ? { id, n: name, v: JSON.parse(JSON.stringify(src.v)), m: JSON.parse(JSON.stringify(src.m)), rz: src.rz || 0, base: { id: src.id, t: Date.now() } }
      : { id, n: name, v: {}, m: {}, rz: 0 };
    r.list.push(sc);
    switchTo(id);
    return sc;
  }
  function renameScheme(id, name) { const sc = RPS().list.find((x) => x.id === id); if (sc && name) { sc.n = name.slice(0, 12); touch(); } }
  function removeScheme(id) {
    const r = RPS(); if (r.list.length <= 1) return;
    r.list = r.list.filter((x) => x.id !== id);
    if (r.cur === id) { r.cur = r.list[0].id; r.log.push([Date.now(), r.cur]); }
    touch();
  }
  // 某个时间点正在用哪个方案
  function activeAt(at) {
    const log = RPS().log; let id = log[0][1];
    for (let i = 0; i < log.length; i++) { if (log[i][0] < at || i === 0) id = log[i][1]; else break; }
    return id;
  }
  // 这条记录算不算这个方案学到的（自己用的时候发生的，或者复制来源在复制之前学到的）
  function belongs(sc, at) {
    for (let d = 0; sc && d < 6; d++) {
      if (activeAt(at) === sc.id) return true;
      if (!sc.base || at > sc.base.t) return false;
      const b = sc.base.id; sc = RPS().list.find((x) => x.id === b) || { id: b, base: null };
    }
    return false;
  }
  // 方案学到了多少条（方案列表上显示）
  function schemeCount(sc) {
    const s = TS.state, rz = sc.rz || 0; let n = 0;
    const c = (at) => { if (at > rz && belongs(sc, at)) n++; };
    for (const id in s.dk || {}) c(s.dk[id].t);
    for (const id in s.recent) c(s.recent[id].t);
    for (const id in s.fav) if (s.fav[id].on) c(s.fav[id].t);
    return n;
  }
  function presetOf() {
    const p = P();
    for (const pr of PRESETS) { const want = Object.assign({}, DEF, pr.v); if (Object.keys(DEF).every((k) => k[0] === 'o' || k === 'on' || Math.abs(p[k] - want[k]) < 1e-6)) return pr.k; }
    return '';
  }
  function knobLevel(kb) { const p = P(); return kb.v.findIndex((o) => Object.keys(o).every((k) => Math.abs(p[k] - o[k]) < 1e-6)); }

  // ---------- 屏蔽 ----------
  function banned(t) {
    const m = M();
    if (m.cat[t.c] === -1 || m.au[t.m] === -1) return true;
    for (const g of t.tags) if (m.tag[g] === -1) return true;
    return false;
  }

  // 能进抽卡的：至少有人玩过一些（300 次），免得转出没做完的；不推 ToyToy 自己
  const SELF = { toytoy: 1, tester: 1 };
  const eligible = (t) => t.n >= 300 && !SELF[t.slug];

  // ---------- 偏好 ----------
  // 每条记录：分数 × e^(−过去的天数 / 记忆天数)，加到这个 Toy 的每个标签上，类别和作者各加一半；再加上手动「想多看」
  let cache = null;
  if (TS.save && !TS.save.__pick) { const sv = TS.save; TS.save = function () { cache = null; return sv.apply(this, arguments); }; TS.save.__pick = 1; }
  TS.on && TS.on('state', () => (cache = null));
  function pref() {
    if (cache) return cache;
    const s = TS.state, x = X(), p = P(), sc = RP(), m = sc.m, rz = sc.rz || 0;
    const now = Date.now(), w = {}, wc = {}, wa = {}, learned = { w: {}, wc: {}, wa: {} };
    const sig = { pick: { n: 0, w: 0 }, play: { n: 0, w: 0 }, fav: { n: 0, w: 0 }, pass: { n: 0, w: 0 }, ign: { n: 0, w: 0 } };
    let total = 0;
    const fg = (k, at) => (m.fg[k] || 0) >= at;
    const add = (kind, id, v, at) => {
      const t = x.byId[id]; if (!t || !v || (at || 0) <= rz || !belongs(sc, at || 0)) return;
      const k = v * Math.exp(-Math.max(0, now - (at || now)) / (p.decay * DAY));
      t.tags.forEach((g) => { if (!fg('tag:' + g, at)) learned.w[g] = (learned.w[g] || 0) + k; });
      if (!fg('cat:' + t.c, at)) learned.wc[t.c] = (learned.wc[t.c] || 0) + k * 0.5;
      if (!fg('au:' + t.m, at)) learned.wa[t.m] = (learned.wa[t.m] || 0) + k * 0.5;
      sig[kind].n++; sig[kind].w += k;
      if (v > 0) total += k;
    };
    if (p.on) {
      if (p.oPick) for (const id in s.dk || {}) add('pick', id, p.sPick, s.dk[id].t);
      if (p.oPlay) for (const id in s.recent) { const r = s.recent[id]; const deep = (r.n >= 3 ? 1 : 0) + ((r.s || 0) >= 600 ? 1 : 0); add('play', id, p.sPlay + (deep === 2 ? 1.5 : deep) * p.sDeep, r.t); }
      if (p.oFav) for (const id in s.fav) if (s.fav[id].on) add('fav', id, p.sFav, s.fav[id].t);
      if (p.oPass) for (const id in s.ps || {}) add('pass', id, p.sPass, s.ps[id]);
      if (p.oIgn) for (const id in s.ign) add('ign', id, p.sIgn, s.ign[id]);
      Object.assign(w, learned.w); Object.assign(wc, learned.wc); Object.assign(wa, learned.wa);
      // 手动「想多看」直接加分，也算进总分（新玩家点几个标签就能开始按口味推）
      for (const g in m.tag) if (m.tag[g] === 1) { w[g] = (w[g] || 0) + BOOST; total += BOOST; }
      for (const c in m.cat) if (m.cat[c] === 1) { wc[c] = (wc[c] || 0) + BOOST * 0.5; total += BOOST * 0.5; }
      for (const a in m.au) if (m.au[a] === 1) { wa[a] = (wa[a] || 0) + BOOST * 0.5; total += BOOST * 0.5; }
    }
    cache = { w, wc, wa, learned, sig, total, off: !p.on, cold: !p.on || total < 1.5, p };
    return cache;
  }
  // 「合口味」分数，拆成三部分（设置页逐项给玩家看）
  function fitParts(t, pr) {
    pr = pr || pref(); const p = pr.p;
    let s = 0; t.tags.forEach((g) => (s += pr.w[g] || 0));
    return { tag: p.wTag * Math.max(-3, Math.min(s, 8)), cat: p.wCat * Math.max(-1, Math.min(pr.wc[t.c] || 0, 3)), auth: p.wAuth * Math.min(pr.wa[t.m] || 0, 2) };
  }
  // 主要原因（给「为你推荐」的理由和设置页的「为什么」）
  function mainWhy(t, pr) {
    pr = pr || pref(); const m = M();
    let best = '', bw = 0; t.tags.forEach((g) => { const v = pr.w[g] || 0; if (v > bw) { bw = v; best = g; } });
    if (best && m.tag[best] === 1) return '你想多看「' + best + '」';
    if (best && bw > 0.6) return '和你玩过的「' + best + '」同类';
    if (m.au[t.m] === 1) return '你想多看 ' + t.a + ' 的作品';
    if ((pr.wa[t.m] || 0) > 0.8) return '你玩过 ' + t.a + ' 的作品';
    if (m.cat[t.c] === 1) return '你想多看这一类';
    return '';
  }
  function fit(t, pr) { pr = pr || pref(); const f = fitParts(t, pr); return [f.tag + f.cat + f.auth, mainWhy(t, pr)]; }
  // 「正在火」：上线以来平均每天的游玩人次
  function heatRate(t) { const age = Math.max(1, (Date.now() / 1000 - t.ct) / 86400); return t.n / age; }
  const isNew = (t) => Date.now() / 1000 - t.ct < 30 * 86400;

  // 已经见过 / 不该再出现的
  function seenSet() {
    const s = TS.state, out = {};
    const now = Date.now();
    for (const id in s.dk || {}) out[id] = 1;
    for (const id in s.recent) out[id] = 1;
    for (const id in s.fav) if (s.fav[id].on) out[id] = 1;
    for (const id in s.ign) out[id] = 1;
    for (const id in s.ps || {}) if (now - s.ps[id] < 7 * DAY) out[id] = 1; // 没选的 7 天内不再发
    return out;
  }

  // ---------- 抽卡「纯随机」：三张都从全部 Toy 里随机（只排除玩过的和「不想看」的） ----------
  function handRandom(skip) {
    const seen = seenSet(); skip = skip || {};
    let pool = X().toys.filter((t) => !seen[t.id] && !skip[t.id] && eligible(t) && !banned(t));
    if (pool.length < 50) pool = X().toys.filter((t) => !seen[t.id] && eligible(t) && !banned(t));
    const out = [], usedA = {};
    for (let k = 0; k < 200 && out.length < 3 && pool.length; k++) {
      const t = pool[(Math.random() * pool.length) | 0];
      if (usedA[t.m]) continue; usedA[t.m] = 1;
      out.push({ id: t.id, sl: 'rand', why: ['rand', ''] });
    }
    return out;
  }
  // ---------- 抽卡：三条从上到下固定是 合口味 / 最近上线 / 冷门 ----------
  function hand(skip) {
    const x = X(), pr = pref(), p = pr.p, seen = seenSet();
    skip = skip || {};
    const now = Date.now() / 1000;
    let pool = x.toys.filter((t) => !seen[t.id] && !skip[t.id] && eligible(t) && !banned(t));
    if (pool.length < 50) pool = x.toys.filter((t) => !seen[t.id] && eligible(t) && !banned(t)); // 转了太多次，池子见底就重新开放
    const used = {}, usedA = {};
    const score = {
      you: (t) => pr.cold ? Math.log10(t.n + 10) * 0.8 + Math.random() * 2 : fit(t, pr)[0] + Math.log10(t.n + 10) * p.kHeat + (isNew(t) ? p.kNew : 0) + Math.random() * p.kRand * 0.75,
      hot: (t) => Math.log10(heatRate(t) + 1) + (now - t.ct < 30 * 86400 ? 0.6 : 0) + Math.random() * 0.5,
      // 冷门：游玩少的更容易出来，更新过的稍微加一点
      luck: (t) => Math.random() * 1.5 - Math.log10(t.n) * 0.25 + (t.v >= 3 ? 0.2 : 0) + (pr.cold ? 0 : Math.max(0, fit(t, pr)[0]) * 0.05),
    };
    return ['you', 'hot', 'luck'].map((sl) => {
      let c = pool.filter((t) => !used[t.id] && !usedA[t.m]);
      if (sl === 'hot') { const fresh = c.filter((t) => now - t.ct < 90 * 86400); if (fresh.length) c = fresh; }
      if (sl === 'luck') { const quiet = c.filter((t) => t.n < 2e4); if (quiet.length) c = quiet; }
      if (!c.length) return null;
      // 大池子先随机抽 400 个再比分，免得每次都是同一批
      if (c.length > 400) { const s = []; for (let k = 0; k < 400; k++) s.push(c[(Math.random() * c.length) | 0]); c = s; }
      let best = null, bs = -1e9;
      c.forEach((t) => { const v = score[sl](t); if (v > bs) { bs = v; best = t; } });
      used[best.id] = 1; usedA[best.m] = 1;
      return { id: best.id, sl, why: whyOf(sl, best, pr) };
    }).filter(Boolean);
  }
  // 抽卡结果下的理由：只写客观事实，不评好坏。返回 [种类, 文字]，种类决定徽章颜色和图标
  function whyOf(sl, t, pr) {
    if (sl === 'you' && !pr.cold) {
      // 找玩家玩过 / 收藏 / 挑过的里面，和它标签重合最多的那个（重新养号之前的不算）
      const s = TS.state, b = X().byId, sc = RP(), rz = sc.rz || 0, p = pr.p, seen = {};
      const ok = (at) => at > rz && belongs(sc, at);
      if (p.oPick) for (const id in s.dk || {}) if (ok(s.dk[id].t)) seen[id] = s.dk[id].t;
      if (p.oPlay) for (const id in s.recent) if (ok(s.recent[id].t)) seen[id] = Math.max(seen[id] || 0, s.recent[id].t);
      if (p.oFav) for (const id in s.fav) if (s.fav[id].on && ok(s.fav[id].t)) seen[id] = Math.max(seen[id] || 0, s.fav[id].t);
      let best = null, bn = 0, bt = 0;
      for (const id in seen) {
        const o = b[id]; if (!o || o.id === t.id) continue;
        const n = o.tags.filter((g) => t.tags.indexOf(g) >= 0 && !((sc.m.fg['tag:' + g] || 0) >= seen[id])).length;
        if (n > bn || (n === bn && n && seen[id] > bt)) { bn = n; bt = seen[id]; best = o; }
      }
      if (best && bn) return ['like', '类似你玩过的《' + best.t + '》'];
      const w = mainWhy(t, pr); if (w) return ['like', w];
    }
    if (sl === 'hot') {
      const age = (Date.now() / 1000 - t.ct) / 86400;
      if (age <= 7) return ['new', '本周新作'];
      if (age <= 90) return ['new', '近期新上线'];
      return ['hot', '最近很多人玩'];
    }
    if (sl === 'luck') return ['gem', '小众发现'];
    return ['hot', '很多人玩过'];
  }

  // ---------- 首页「为你推荐」 ----------
  // 每项 [Toy, 总分, 理由, 分项]；opt.noRand：不加随机（设置页预览用，看得出参数的效果）
  function candidates() { const p = P(), seen = seenSet(); return X().toys.filter((t) => t.n >= p.minPlays && !seen[t.id] && !banned(t) && !SELF[t.slug]); }
  function forYou(n, skip, opt) {
    const pr = pref(), p = pr.p;
    skip = skip || {}; opt = opt || {};
    const R = opt.noRand ? () => 0 : Math.random;
    const nowS = Date.now() / 1000;
    const cand = candidates().filter((t) => !skip[t.id]);
    const sc = cand.map((t) => {
      if (pr.cold) {
        const parts = { heat: Math.log10(heatRate(t) + 1) * 0.8 + Math.log10(t.n + 10) * 0.4, rand: R() * 1.5 };
        return [t, parts.heat + parts.rand, isNew(t) ? '新上架，正在变热' : '很多人玩', parts];
      }
      const f = fitParts(t, pr), why = mainWhy(t, pr);
      const parts = { tag: f.tag, cat: f.cat, auth: f.auth, heat: Math.log10(t.n + 10) * p.kHeat, fresh: isNew(t) ? p.kNew : 0, rand: R() * p.kRand };
      return [t, parts.tag + parts.cat + parts.auth + parts.heat + parts.fresh + parts.rand, why || (t.tags.length ? '标签：' + t.tags.slice(0, 2).join(' · ') : '很多人玩'), parts];
    }).sort((a, b) => b[1] - a[1]);
    // 别越推越窄：同一个理由最多 maxWhy 个，留 hotSlots 个位置给最近很火的
    const out = [], per = {}, perWhy = {}, keepHot = pr.cold ? 0 : Math.min(p.hotSlots, n);
    for (const x2 of sc) {
      if (out.length >= n - keepHot) break;
      if (per[x2[0].m]) continue;
      if ((perWhy[x2[2]] || 0) >= p.maxWhy) continue;
      per[x2[0].m] = 1; perWhy[x2[2]] = (perWhy[x2[2]] || 0) + 1; out.push(x2);
    }
    const hot = cand.filter((t) => !per[t.m] && nowS - t.ct < 60 * 86400).sort((a, b) => heatRate(b) - heatRate(a));
    for (const t of hot) {
      if (out.length >= n) break;
      if (per[t.m] || (!opt.noRand && Math.random() < 0.35)) continue;
      per[t.m] = 1;
      const it = [t, 0, '近期很火', { hot: 1 }];
      if (opt.noRand) out.push(it); else out.splice(1 + ((Math.random() * out.length) | 0), 0, it);
    }
    // 热门位没填满：按分数接着往下补
    for (const x2 of sc) { if (out.length >= n) break; if (per[x2[0].m]) continue; per[x2[0].m] = 1; out.push(x2); }
    return out;
  }

  // ---------- 对玩家的描述（设置页「我的口味」） ----------
  function portrait() {
    const pr = pref(), x = X();
    if (pr.portrait) return pr.portrait;
    const top = (mp, n, pos) => Object.keys(mp).filter((k) => (pos ? mp[k] > 0.3 : mp[k] < -0.3)).sort((a, b) => (pos ? mp[b] - mp[a] : mp[a] - mp[b])).slice(0, n);
    const authorName = (mid) => M().an[mid] || ((x.toys.find((o) => String(o.m) === String(mid)) || {}).a) || String(mid);
    return (pr.portrait = {
      off: pr.off, cold: pr.cold, total: pr.total, sig: pr.sig, learned: pr.learned,
      likeTags: top(pr.w, 12, true).map((g) => [g, pr.w[g]]),
      hateTags: top(pr.w, 6, false).map((g) => [g, pr.w[g]]),
      cats: top(pr.wc, 6, true).map((c) => [c, pr.wc[c]]),
      authors: top(pr.learned.wa, 8, true).map((m) => [m, authorName(m), pr.learned.wa[m]]),
      authorName,
    });
  }

  TS.pick = { MAX_SCHEMES, schemes, current, switchTo, createScheme, renameScheme, removeScheme, schemeCount, handRandom, DEF, META, PRESETS, KNOBS, SIGS, BOOST, P, M, setParam, setParams, setTaste, forget, factory, isFactory, snapshot, restore, restart, presetOf, knobLevel, banned, eligible, pref, fit, fitParts, mainWhy, hand, forYou, candidates, heatRate, seenSet, portrait };
})();
