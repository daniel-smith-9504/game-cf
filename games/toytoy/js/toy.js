/* 项目里的时间一律按北京时间（UTC+8）算和显示，不跟设备时区走。BJ(毫秒) → {y, m(0 起), d, h, mi, w(0=周日)} */
window.BJ = function (ms) {
  const x = new Date((ms == null ? Date.now() : ms) + 8 * 3600e3);
  return { y: x.getUTCFullYear(), m: x.getUTCMonth(), d: x.getUTCDate(), h: x.getUTCHours(), mi: x.getUTCMinutes(), w: x.getUTCDay() };
};
/* B 站 Toy SDK 桥：跳转、容器、登录、关注检测、云存档、排行榜 */
(function () {
  'use strict';
  const SDK_URL = '../_ext/s1.hdslb.com/bfs/seed/toy/app/sdk/toy-sdk.js';
  let framed; try { framed = window.self !== window.top; } catch (e) { framed = true; }
  const qs = new URLSearchParams(location.search);
  const env = {
    inApp: /BiliApp/i.test(navigator.userAgent),
    inToyHost: true,
    devFollow: true, // 本地测试：模拟已关注
    demoRank: qs.get('demorank') === '1' && !(framed && /(^|\.)(bilibilitoy\.com|bebox\.net)$/i.test(location.hostname)), // 录演示视频用的示例榜单（线上永远不生效）
  };
  const TS = (window.TS = window.TS || {});
  TS.env = env;
  TS.AUTHOR_MID = 327509642;
  const listeners = {};
  TS.on = (ev, fn) => (listeners[ev] = listeners[ev] || []).push(fn);
  TS.emit = (ev, a) => (listeners[ev] || []).forEach((fn) => { try { fn(a); } catch (e) { console.error(e); } });

  let loading = null;
  function sdk() {
    if (window.toy) return Promise.resolve(window.toy);
    if (!env.inToyHost) return Promise.reject({ type: 'unsupported' });
    if (!loading) loading = new Promise((ok, bad) => {
      const s = document.createElement('script'); s.async = true; s.src = SDK_URL;
      s.onload = () => (window.toy ? ok(window.toy) : bad({ type: 'unsupported' }));
      s.onerror = () => { loading = null; bad({ type: 'network_error' }); };
      document.head.appendChild(s);
    });
    return loading;
  }
  if (env.inToyHost) sdk().catch(() => {});
  function withTimeout(p, ms) { return Promise.race([p, new Promise((_, bad) => setTimeout(() => bad({ type: 'timeout' }), ms))]); }
  TS.toyCall = function (method, args, ms) {
    return withTimeout(sdk().then((t) => {
      if (typeof t[method] !== 'function') throw { type: 'unsupported', message: method };
      return t[method].apply(t, args || []);
    }), ms || 10000);
  };
  TS.supports = async (name) => { try { const t = await sdk(); return !!(await t.isSupport(name)); } catch (e) { return false; } };

  // ---------- 跳转 ----------
  // navigate 的 toy 类型拼的是 bilibili.com/toy/<id>/index.html，id 必须传 slug（传数字 id 会打开不存在的页面）
  // 必须在点击回调里同步调用（SDK 检查 userActivation）
  function nav(req, fallbackUrl) {
    if (env.inToyHost && window.toy && typeof window.toy.navigate === 'function') {
      window.toy.navigate(req).catch(() => { if (fallbackUrl) window.open(fallbackUrl, '_blank'); });
      return;
    }
    if (fallbackUrl) window.open(fallbackUrl, '_blank');
  }
  TS.openToy = (toy) => nav({ type: 'toy', id: String(toy.slug) }, 'https://www.bilibili.com/toy/' + toy.slug + '/index.html');
  TS.openSpace = (mid) => nav({ type: 'space', id: String(mid) }, 'https://space.bilibili.com/' + mid);
  TS.openVideo = (bv) => nav({ type: 'video', id: String(bv) }, 'https://www.bilibili.com/video/' + bv);

  // ---------- 容器：安全区 + 横竖屏 ----------
  TS.container = { immersive: false, orientation: 'portrait', canSet: false };
  if (env.inToyHost) sdk().then(async (t) => {
    TS.container.canSet = !!(await t.isSupport('setContainerMode'));
    if (!(await t.isSupport('onContainerChange'))) return;
    const apply = (s) => {
      if (!s) return;
      let top = (s.safeArea && s.safeArea.top) || 0;
      if (s.immersive) top = Math.max(top, 44); // 右上角让给 App 胶囊
      document.documentElement.style.setProperty('--safe-top', top + 'px');
      document.documentElement.style.setProperty('--safe-right', ((s.safeArea && s.safeArea.right) || 0) + 'px');
      document.documentElement.style.setProperty('--safe-bottom', ((s.safeArea && s.safeArea.bottom) || 0) + 'px');
      TS.container.immersive = !!s.immersive; TS.container.orientation = s.orientation;
      TS.emit('container', s);
    };
    try { t.onContainerChange(apply); } catch (e) {}
    try { apply(await t.getContainerState()); } catch (e) {}
  }).catch(() => {});
  // 返回 true = 由 App 真的转了屏；false = 不支持，要用 CSS 旋转兜底
  TS.setMode = async (orientation, immersive) => {
    if (!TS.container.canSet) return false;
    try { await TS.toyCall('setContainerMode', [{ orientation, immersive }], 4000); return true; } catch (e) { return false; }
  };

  // ---------- 存档 ----------
  const SAVE_KEY = 'zhenglong_save_v1'; // 上线后不许改
  const LOCAL_KEY = 'zhenglong_local_v1'; // 设备偏好（不上云）
  // ach：成就 id → 解锁时间；ac：成就用的计数（数字取大）和集合（数组取并集）
  // dk：抽卡时挑过的（id → { t 时间 }，最多留最近 600 个，一共挑过几个记在 dw.tot）；ps：抽卡挑了一个时另外两个（id → 时间）；dw：抽卡进度（见 js/draw.js）
  // pin：库里置顶的 Toy（{ t 改的时间, ids 按顺序 }，最多 12 个）
  // rps：推荐方案（见 js/pick.js）；rp / rz 是旧版单份推荐设置，读到时会变成「默认」方案；rz：重新养号的时间（之前的记录不算进推荐）
  function blank() { return { v: 1, fav: {}, recent: {}, ign: {}, seen: {}, ach: {}, ac: {}, dk: {}, ps: {}, dw: {}, rp: { t: 0, v: {} }, rz: 0, pin: { t: 0, ids: [] }, st: { sec: 0, pc: 0, qv: 0, qd: 0, days: 0, last: '' } }; }
  function norm(s) {
    const b = blank();
    if (!s || typeof s !== 'object') return b;
    for (const k of ['fav', 'recent', 'ign', 'seen', 'ach', 'ac', 'dk', 'ps', 'dw']) b[k] = s[k] && typeof s[k] === 'object' && !Array.isArray(s[k]) ? s[k] : {};
    Object.assign(b.st, s.st || {});
    if (s.rp && typeof s.rp === 'object' && s.rp.v && typeof s.rp.v === 'object') b.rp = { t: +s.rp.t || 0, v: s.rp.v, m: s.rp.m && typeof s.rp.m === 'object' ? s.rp.m : {} };
    b.rz = +s.rz || 0;
    if (s.pin && Array.isArray(s.pin.ids)) b.pin = { t: +s.pin.t || 0, ids: s.pin.ids.slice(0, 12) };
    if (s.rps && typeof s.rps === 'object' && Array.isArray(s.rps.list)) b.rps = s.rps;
    return b;
  }
  // 抽卡进度：日期新的那份为准；同一天取用得多的（换设备不会白送次数）；连抽天数、总抽数、保底计数取大
  function mergeDraw(a, b) {
    const x = a || {}, y = b || {};
    const da = x.d || '', db = y.d || '';
    const base = da > db ? x : db > da ? y : (y.u || 0) + (y.rr || 0) > (x.u || 0) + (x.rr || 0) ? y : x;
    const o = JSON.parse(JSON.stringify(base));
    if (da === db) { o.u = Math.max(x.u || 0, y.u || 0); o.rr = Math.max(x.rr || 0, y.rr || 0); }
    const la = x.ld || '', lb = y.ld || '';
    o.ld = la > lb ? la : lb;
    o.sk = la === lb ? Math.max(x.sk || 0, y.sk || 0) : la > lb ? x.sk || 0 : y.sk || 0; // 连抽天数跟着最后一次抽卡日期新的那份
    o.n = Math.max(x.n || 0, y.n || 0);
    o.tot = Math.max(x.tot || 0, y.tot || 0);
    return o;
  }
  function load() { try { return norm(JSON.parse(localStorage.getItem(SAVE_KEY))); } catch (e) { return blank(); } }
  TS.state = load();
  TS.local = (() => { try { return JSON.parse(localStorage.getItem(LOCAL_KEY)) || {}; } catch (e) { return {}; } })();
  TS.saveLocal = () => { try { localStorage.setItem(LOCAL_KEY, JSON.stringify(TS.local)); } catch (e) {} };

  function capMap(m, n) {
    const ids = Object.keys(m);
    if (ids.length <= n) return m;
    ids.sort((a, b) => (m[b].t || m[b]) - (m[a].t || m[a])).slice(n).forEach((id) => delete m[id]);
    return m;
  }
  // 只增不减：收藏按时间取新（取消收藏是墓碑），计数取大
  function merge(a, b) {
    a = norm(a); b = norm(b);
    const out = blank();
    for (const src of [a, b]) {
      for (const id in src.fav) { const x = src.fav[id], y = out.fav[id]; if (!y || x.t > y.t) out.fav[id] = x; }
      for (const id in src.recent) {
        const x = src.recent[id], y = out.recent[id];
        out.recent[id] = y ? { t: Math.max(x.t, y.t), n: Math.max(x.n || 1, y.n || 1), s: Math.max(x.s || 0, y.s || 0) } : { t: x.t, n: x.n || 1, s: x.s || 0 };
      }
      for (const k of ['ign', 'seen']) for (const id in src[k]) out[k][id] = Math.max(out[k][id] || 0, src[k][id]);
      for (const id in src.ach) out.ach[id] = out.ach[id] ? Math.min(out.ach[id], src.ach[id]) : src.ach[id]; // 成就只增不减，取最早解锁时间
      for (const k in src.ac) {
        const x = src.ac[k], y = out.ac[k];
        if (Array.isArray(x)) { const u = (Array.isArray(y) ? y : []).slice(); x.forEach((v) => { if (u.indexOf(v) < 0) u.push(v); }); out.ac[k] = u.slice(-80); }
        else if (typeof x === 'number') out.ac[k] = Math.max(typeof y === 'number' ? y : 0, x);
      }
      for (const id in src.dk) { const x = src.dk[id], y = out.dk[id]; if (x && (!y || x.t < y.t)) out.dk[id] = x; } // 图鉴只增不减，取最早收进来的
      for (const id in src.ps) out.ps[id] = Math.max(out.ps[id] || 0, src.ps[id]);
      out.dw = mergeDraw(out.dw, src.dw);
      if (src.rp.t > out.rp.t) out.rp = src.rp; // 推荐参数：最后改的那份为准
      out.rz = Math.max(out.rz, src.rz);
      if (src.pin.t > out.pin.t) out.pin = src.pin; // 库的置顶：最后改的那份为准
      if (src.rps && (!out.rps || (src.rps.t || 0) > (out.rps.t || 0))) out.rps = src.rps; // 推荐方案：最后改的那份为准
      for (const k of ['sec', 'pc', 'qv', 'qd', 'days']) out.st[k] = Math.max(out.st[k] || 0, src.st[k] || 0);
      if ((src.st.last || '') > out.st.last) out.st.last = src.st.last;
    }
    out.st.pc = Math.max(out.st.pc, Object.keys(out.recent).length);
    capMap(out.recent, 300); capMap(out.ign, 600); capMap(out.seen, 500); capMap(out.ps, 600); capMap(out.dk, 600); // 挑过的只留最近 600 个，总数在 dw.tot
    return out;
  }
  TS.save = function () {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(TS.state)); } catch (e) {}
    cloud.schedulePush();
    rank.schedule();
  };
  TS.saveQuiet = function () { try { localStorage.setItem(SAVE_KEY, JSON.stringify(TS.state)); } catch (e) {} }; // 只落本机，不触发上云
  // 每天第一次打开 +1 天
  (function touchDay() {
    const d = BJ(); const today = d.y + '-' + (d.m + 1) + '-' + d.d;
    if (TS.state.st.last !== today) { TS.state.st.last = today; TS.state.st.days = (TS.state.st.days || 0) + 1; try { localStorage.setItem(SAVE_KEY, JSON.stringify(TS.state)); } catch (e) {} }
  })();

  // ---------- 登录 + 关注 ----------
  // status: unknown | yes | no | unsupported | unauthorized | error
  const follow = (TS.follow = {
    status: env.devFollow || TS.local.followed ? 'yes' : 'unknown',
    user: TS.local.user || null, // { nickname, avatar }
    author: null,
    checking: false,
    ok() { return follow.status === 'yes'; },
    async profile(force) { // 会弹授权框，只在玩家点击后调用
      if (!env.inToyHost) return null;
      try {
        const u = await TS.toyCall('getUserProfile', [], 90000);
        follow.user = { nickname: u.nickname || '', avatar: u.avatar || '' };
        TS.local.user = follow.user; TS.saveLocal(); TS.emit('follow');
        return follow.user;
      } catch (e) { return null; }
    },
    async authorProfile() {
      if (follow.author || !env.inToyHost) return follow.author;
      try { const r = await TS.toyCall('getAuthorProfile', [], 6000); if (r && r.status === 'ok' && r.data) follow.author = r.data; } catch (e) {}
      return follow.author;
    },
    // manual=true：玩家主动点的，未授权时弹一次授权框再查
    async check(manual) {
      if (env.devFollow) { follow.set('yes'); return 'yes'; }
      if (!env.inToyHost) { if (!follow.ok()) follow.set('unsupported'); return follow.status; }
      if (follow.checking) return follow.status;
      follow.checking = true;
      try {
        let r = await TS.toyCall('getAuthorRelation', [], 8000);
        if (r && r.status === 'unauthorized' && manual) {
          if (await follow.profile()) r = await TS.toyCall('getAuthorRelation', [], 8000);
        }
        if (r && r.status === 'ok') {
          const d = r.data || {};
          follow.set(d.isFollowing || d.isAuthor ? 'yes' : 'no');
        } else if (!follow.ok()) follow.set(r && r.status === 'unauthorized' ? 'unauthorized' : r && r.status === 'unsupported' ? 'unsupported' : 'error');
      } catch (e) {
        if (!follow.ok()) follow.set('error'); // 读取失败不当成没关注：已解锁的保持
      } finally { follow.checking = false; }
      return follow.status;
    },
    set(s) {
      const was = follow.status;
      follow.status = s;
      if (s === 'yes' && !env.devFollow) { TS.local.followed = true; TS.saveLocal(); } // 本地 ?follow=1 测试不落盘
      if (s === 'no' && TS.local.followed) { TS.local.followed = false; TS.saveLocal(); }
      if (was !== s) { TS.emit('follow'); if (s === 'yes') { cloud.boot(); rank.schedule(true); } }
    },
  });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && !follow.ok() && env.inToyHost) follow.check(false); // 从作者主页回来自动再查
  });

  // ---------- 云存档（关注后才开） ----------
  const PREFIX = 'zls', COUNT_KEY = 'zln', SEG = 900, MAX_SEG = 100;
  function toAscii(s) { return s.replace(/[\u0080-￿]/g, (c) => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0')); }
  const cloud = (TS.cloud = {
    ready: false, booted: false, status: '关注作者后开启云存档', _timer: null, _pushing: false, _backoff: 2000,
    async pull() {
      const head = await TS.toyCall('getCloudStorage', [[COUNT_KEY]], 12000);
      const n = parseInt(head[COUNT_KEY] || '0', 10);
      cloud.ready = true;
      if (!n) return null;
      const keys = []; for (let i = 0; i < n; i++) keys.push(PREFIX + i);
      const parts = await TS.toyCall('getCloudStorage', [keys], 15000);
      let json = ''; for (const k of keys) { if (parts[k] == null) return null; json += parts[k]; }
      try { const d = JSON.parse(json); return d && d.fav ? d : null; } catch (e) { return null; }
    },
    absorb(remote) {
      if (!remote) return;
      const before = JSON.stringify(TS.state);
      TS.state = merge(TS.state, remote);
      try { localStorage.setItem(SAVE_KEY, JSON.stringify(TS.state)); } catch (e) {}
      if (JSON.stringify(TS.state) !== before) TS.emit('state');
    },
    async boot() {
      if (!env.inToyHost || !follow.ok() || cloud.booted) return;
      cloud.booted = true; cloud.status = '正在连接云存档…'; TS.emit('cloud');
      for (let i = 0; i < 5; i++) {
        try { cloud.absorb(await cloud.pull()); cloud.status = '云存档已同步'; TS.emit('cloud'); cloud.schedulePush(true); return; }
        catch (e) {
          if (e && e.type === 'not_logged_in') { cloud.status = '登录 B 站后可云同步'; TS.emit('cloud'); cloud.booted = false; return; }
          cloud.status = '云存档暂时连不上'; TS.emit('cloud');
          await new Promise((r) => setTimeout(r, 1500 * Math.pow(2, i)));
        }
      }
      cloud.booted = false;
    },
    schedulePush(soon) {
      if (!cloud.ready || !follow.ok()) return; // 拉到之前绝不推
      clearTimeout(cloud._timer); cloud._timer = setTimeout(cloud.push, soon ? 1500 : 5000);
    },
    async push() {
      if (!cloud.ready || cloud._pushing || !follow.ok()) return;
      cloud._pushing = true;
      try {
        cloud.absorb(await cloud.pull()); // 推前再拉
        const ascii = toAscii(JSON.stringify(TS.state));
        const segs = Math.ceil(ascii.length / SEG);
        if (segs > MAX_SEG) return;
        const keys = []; for (let i = 0; i < segs; i++) keys.push(PREFIX + i);
        for (let i = 0; i < keys.length; i += 20) {
          const batch = {};
          keys.slice(i, i + 20).forEach((k, j) => { const idx = i + j; batch[k] = ascii.slice(idx * SEG, (idx + 1) * SEG); });
          await TS.toyCall('setCloudStorage', [batch], 12000);
        }
        await TS.toyCall('setCloudStorage', [{ [COUNT_KEY]: String(segs) }], 12000);
        cloud.status = '云存档已同步'; cloud._backoff = 2000; TS.emit('cloud');
      } catch (e) {
        if (!(e && e.type === 'not_logged_in')) {
          cloud._backoff = Math.min(cloud._backoff * 2, 60000);
          clearTimeout(cloud._timer); cloud._timer = setTimeout(cloud.push, cloud._backoff);
        }
      } finally { cloud._pushing = false; }
    },
  });

  // ---------- 排行榜（5 个榜，关注后才提交） ----------
  const BOARDS = [
    // 1 号榜原来交的是游玩分钟数（线上最高几十），改成成就后按「个数 × 1000」交，旧分数自然沉底、显示时滤掉
    { b: 1, k: 'ach', name: '成就数', unit: '个', val: (s) => (TS.ach ? TS.ach.countIn(s) : Object.keys(s.ach || {}).length) * 1000, fmt: (v) => Math.floor(v / 1000) + ' 个', legacyBelow: 1000 },
    { b: 2, k: 'count', name: '玩过的 Toy', unit: '个', val: (s) => Math.max(s.st.pc || 0, Object.keys(s.recent).length), fmt: (v) => v + ' 个' },
    { b: 3, k: 'explore', name: '探索过的 Toy', unit: '个', val: (s) => s.st.qv || 0, fmt: (v) => v + ' 个' },
    { b: 4, k: 'fav', name: '收藏数', unit: '个', val: (s) => Object.keys(s.fav).filter((id) => s.fav[id].on).length, fmt: (v) => v + ' 个' },
    { b: 5, k: 'days', name: '到访天数', unit: '天', val: (s) => s.st.days || 0, fmt: (v) => v + ' 天' },
  ];
  const rank = (TS.rank = {
    boards: BOARDS,
    sent: TS.local.sent || {}, _timer: null, _busy: false, _cool: 0,
    schedule(soon) {
      if (!env.inToyHost || !follow.ok()) return;
      clearTimeout(rank._timer); rank._timer = setTimeout(rank.flush, soon ? 2000 : 8000);
    },
    async flush() {
      if (rank._busy || Date.now() < rank._cool || !follow.ok()) return;
      rank._busy = true;
      try {
        for (const bd of BOARDS) {
          const v = Math.min(16777215, bd.val(TS.state));
          if (v <= 0 || v <= (rank.sent[bd.b] || 0)) continue;
          await TS.toyCall('submitScore', [{ board: bd.b, score: v }], 90000);
          rank.sent[bd.b] = v; TS.local.sent = rank.sent; TS.saveLocal();
        }
      } catch (e) {
        if (e && e.code === 307044) { rank._cool = Date.now() + 60000; rank.schedule(); } // 限流：冷却后再交
      } finally { rank._busy = false; }
    },
    async list(b, period) { return TS.toyCall('getRankList', [{ board: b, period: period || 'all', limit: 100 }], 10000); },
    async mine(b, period) { return TS.toyCall('getMyRank', [{ board: b, period: period || 'all' }], 10000); },
  });

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      try { localStorage.setItem(SAVE_KEY, JSON.stringify(TS.state)); } catch (e) {}
      if (cloud.ready) cloud.push();
    }
  });
  // 启动：已经关注过的直接开云存档，并在后台复查一次
  setTimeout(() => { if (follow.ok()) cloud.boot(); follow.check(false); }, 300);
})();
