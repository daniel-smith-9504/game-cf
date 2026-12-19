/* ===========================================================
   OSSim · shared/toy/toy.js —— B 站 Toy 平台 SDK 封装（OSSim.toy）
   搬自用户另一个已上线项目的 toy.js（含三连检测、内容安全检查），去掉了统计等用不到的部分。
   Toy 页面里本项目跑在 www.bilibilitoy.com 的 iframe 里，和宿主页（toy-host.js）用 postMessage 通信（ns 'toy-sdk-rpc'）：
     {ns, type:'ready'} → 'hello'；{type:'request', id, payload:{kind, ...}} → {type:'response', id, payload:{ok, data} | {ok:false, error, errorType, code}}；
     事件 {type:'event', payload:{event:'containerChange'|'pageClose', state}}。
   只在最外层 OSSim 窗口里加载（由 core/gate.js 按需加载）：内层虚拟机的 window.parent 是外层 OSSim，不是 Toy 宿主。
   不在 Toy 里（本地开发、普通网页）时所有调用都以 type 'unsupported' 失败，ready() → false。
   ?toymock（或 localStorage 'ossim-toymock'）= 模拟 Toy 环境，右上角面板切换 环境/登录/拒绝授权/关注/三连/内容检查（只在本机和 Toy 预览页可用）；?toymock=0 关掉。
     内容检查：按词拦（含"违规""测试违禁"即不通过，同 MC 项目）/ 全部拦 / 不可用（宿主回 unavailable）/ 很慢（5 秒才回）。

   OSSim.toy:
     ready() / inToy()     → Promise<boolean> 是否在 Toy 里（宿主一两秒内回 hello，普通页面永远不回，4 秒后算 false）
     checkText(text, scene) → Promise<{passed, status, error?}>  B 站官方内容安全检查（宿主 RPC inputSafety，文字截 500 字，同 MC 项目）；
                           status 'unavailable'（不在 Toy 里、宿主出错、频率超限……）时 passed 为 true，调用方自己兜底（core/safety.js 用本地词表）
     following()           → Promise<true|false|null> 当前用户是否关注了 Toy 作者（null = 拿不到，例如手机外部浏览器）
     triple(videos)        → Promise<{like,coin,fav,all,video,per}|null> 是否给视频（BV 号数组，任意一个算）点赞+投币+收藏；null = 拿不到
     profile()             → Promise<{nickname, avatar, toyOpenId}>
     navigate(type, id)    → 宿主打开 B 站页面（'space' 空间、'video' 视频……）
     openNative(url, type, id) / openAuthor() / openVideo(bv)   在 B 站 App 里优先用 App 自己的页面打开（作者空间页 / 视频页；
                           入口页的「三连+去关注」按钮和 gate.js 的"去关注"都用它）
     backHint(kind)        → "关注后……回来会自动检查"之类的提示（kind 'triple' = 三连）
     explain(err)          → 错误的一句中文解释
     phoneWeb              手机外部浏览器（不是 B 站 App）：那里问用户信息会让宿主弹"去 App 打开"窗口，所以不问
     mock / panel()        模拟模式的状态 / 重画面板
     AUTHOR_MID            作者（UP 主「土豆味小哲」）的 mid
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim = window.OSSim || {};
  if (OSSim.toy) return;

  class ToyError extends Error {
    constructor(type, message, code) { super(message || type); this.type = type; this.code = code; }
  }
  const NS = 'toy-sdk-rpc';
  const AUTHOR_MID = 1987439458;   // UP 主「土豆味小哲」（Toy 作者）
  const MOCK_KEY = 'ossim-toymock', GATE_KEY = 'ossim-gate:vm';
  let inIframe = false;
  try { inIframe = window.parent && window.parent !== window; } catch (e) { inIframe = true; }
  let nextId = 1, hello = null, meta = null;
  const wait = new Map(), listeners = { containerChange: [], pageClose: [] };
  const last = {};   // 宿主的原始回答（排查用）
  const isApp = () => /BiliApp|BiliHarmony/i.test(navigator.userAgent);

  /* ---------- 模拟模式 ---------- */
  let mock = null;
  const newMockId = () => 'mock-' + Math.random().toString(36).slice(2, 12);
  // 只在本机和 Toy 预览页可用：正式发布的页面不提供这个开关
  const mockable = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) || location.pathname.indexOf('/toy/preview/') >= 0;
  try {
    if (!mockable) { if (localStorage.getItem(MOCK_KEY) !== null) localStorage.removeItem(MOCK_KEY); throw 0; }
    const q = new URLSearchParams(location.search).get('toymock');
    if (q !== null) localStorage.setItem(MOCK_KEY, q === '0' ? '' : (localStorage.getItem(MOCK_KEY) || '{}'));
    const s = localStorage.getItem(MOCK_KEY);
    if (s) mock = Object.assign({ env: 'app', login: true, follow: false, triple: false, deny: false, nickname: '测试用户' }, JSON.parse(s));
    if (mock && !mock.openId) { mock.openId = newMockId(); localStorage.setItem(MOCK_KEY, JSON.stringify(mock)); }
  } catch (e) { mock = null; }
  const saveMock = () => { try { localStorage.setItem(MOCK_KEY, JSON.stringify(mock)); } catch (e) {} };

  function onMessage(e) {
    const d = e.data;
    if (!d || typeof d !== 'object' || d.ns !== NS || e.source !== window.parent) return;
    if (d.type === 'hello') { meta = d.meta || {}; if (hello) hello.res(true); return; }
    if (d.type === 'response') {
      const w = wait.get(d.id); if (!w) return;
      wait.delete(d.id); clearTimeout(w.t);
      const p = d.payload || {};
      if (p.ok) w.res(p.data); else w.rej(new ToyError(p.errorType || 'unknown', p.error, p.code));
      return;
    }
    if (d.type === 'event' && d.payload) for (const f of listeners[d.payload.event] || []) { try { f(d.payload.state); } catch (err) { console.warn('[toy] 事件处理出错', err); } }
  }
  if (inIframe && !mock) window.addEventListener('message', onMessage);

  function ready() {
    if (mock) return Promise.resolve(mock.env !== 'none');
    if (!inIframe) return Promise.resolve(false);
    if (!hello) {
      let res;
      const p = new Promise(r => { res = r; });
      hello = { p, res };
      const send = () => { try { window.parent.postMessage({ ns: NS, type: 'ready' }, '*'); } catch (e) {} };
      send(); setTimeout(send, 500); setTimeout(send, 1500);
      setTimeout(() => res(false), 4000);
    }
    return hello.p;
  }
  async function call(kind, payload, timeout) {
    payload = payload || {};
    if (mock) return mockCall(kind, payload);
    if (!(await ready())) throw new ToyError('unsupported', '不在 B站 Toy 页面里');
    const id = 'o' + nextId++;
    return new Promise((res, rej) => {
      const t = setTimeout(() => { wait.delete(id); rej(new ToyError('timeout', '宿主没有回应')); }, timeout || 15000);
      wait.set(id, { res, rej, t });
      window.parent.postMessage({ ns: NS, type: 'request', id, payload: Object.assign({ kind }, payload) }, '*');
    });
  }
  const jsb = (method, params) => call('jsb', { method, params: params || {} });
  // 307044 = 平台共用的频率限制：等一会儿再试（加倍），最多几次
  async function withBackoff(f) {
    let d = 1000;
    for (let i = 0; ; i++) {
      try { return await f(); } catch (e) {
        if (!(e && e.code === 307044) || i >= 3) throw e;
        await new Promise(r => setTimeout(r, d + Math.random() * 500)); d *= 2;
      }
    }
  }

  /* ---------- 读关注关系（宿主代码里没写字段名，几种拼法都认） ---------- */
  const yes = v => v === true || v === 1 || v === '1' || v === 'true' || (typeof v === 'number' && v > 0);
  function pick(o, keys) {
    if (!o || typeof o !== 'object') return undefined;
    for (const k of keys) if (o[k] !== undefined && o[k] !== null) return o[k];
    for (const k of ['data', 'relation', 'result', 'actions', 'action', 'user_action', 'userAction', 'status_info']) if (o[k] && typeof o[k] === 'object') { const v = pick(o[k], keys); if (v !== undefined) return v; }
    return undefined;
  }
  function followingOf(d) {
    if (!d || d.status === 'unsupported') return null;
    const v = pick(d, ['following', 'is_following', 'isFollowing', 'followed', 'is_followed', 'is_follow', 'isFollow', 'follow', 'subscribed', 'attention']);
    if (v !== undefined) return yes(v) || v === 'following' || v === 'followed';
    const a = pick(d, ['attribute', 'relation_type', 'relationType']);   // B 站关系码：2 = 已关注，6 = 互相关注
    if (a !== undefined) return a === 2 || a === 6 || a === '2' || a === '6';
    if (typeof d.status === 'string' && /^(following|followed|mutual)$/.test(d.status)) return true;
    if (typeof d.relation === 'string') return /follow|mutual/.test(d.relation);
    return false;
  }

  /* ---------- 读三连（搬自用户另一个已上线项目：宿主没写字段名，几种拼法都认） ---------- */
  // BV → av（B 站公开的算法：固定字母表的 58 进制，两对位置互换，再异或）
  const BV_T = 'FcwAPNKTMug3GV5Lj7EJnHpWsx4tb8haYeviqBz6rkCy12mUSDQX9RdoZf';
  function bvToAv(bv) {
    try {
      const s = [...String(bv)]; if (s.length !== 12) return null;
      [s[3], s[9]] = [s[9], s[3]]; [s[4], s[7]] = [s[7], s[4]];
      let r = 0n; for (const c of s.slice(3)) { const i = BV_T.indexOf(c); if (i < 0) return null; r = r * 58n + BigInt(i); }
      return Number((r & 2251799813685247n) ^ 23442827791579n);
    } catch (e) { return null; }
  }
  const LIKE = ['like', 'liked', 'is_like', 'isLike', 'is_liked', 'isLiked', 'has_like', 'hasLike', 'thumb_up', 'thumbUp'];
  const COIN = ['coinCount', 'coin_count', 'coin', 'coined', 'coins', 'is_coin', 'isCoin', 'is_coined', 'isCoined', 'has_coin', 'hasCoin', 'coin_number', 'coinNumber', 'multiply'];   // B 站 2026-10-31 的回答：{liked, coinCount, favorited}
  const FAV = ['favorite', 'favorited', 'favourite', 'fav', 'favored', 'favoured', 'is_fav', 'isFav', 'is_favorite', 'isFavorite', 'has_fav', 'hasFav', 'collect', 'collected', 'is_collect'];
  // 做了没有：先认已知字段名，再认名字里带这个意思的字段（视频自己的统计 stat / *count* 不算）；值是对象就往里看
  const yesVal = v => (v && typeof v === 'object' ? ['status', 'value', 'count', 'number', 'num', 'done', 'state', 'is', 'has'].some(k => v[k] !== undefined && yes(v[k])) : yes(v));
  function yesOf(it, keys, re, depth) {
    depth = depth || 0;
    const v = pick(it, keys);
    if (v !== undefined && yesVal(v)) return true;
    if (!it || typeof it !== 'object' || depth > 2) return false;
    for (const [k, x] of Object.entries(it)) {
      if (/^(stat|stats)$/i.test(k) || /count|total/i.test(k)) continue;
      if (re.test(k) && yesVal(x)) return true;
      if (x && typeof x === 'object' && yesOf(x, keys, re, depth + 1)) return true;
    }
    return false;
  }
  // 回答里每个视频的记录：数组（顶层或下一两层），或按视频（BV / av 号）为键的对象
  function itemsOf(d, depth) {
    depth = depth || 0;
    if (Array.isArray(d)) return d.filter(x => x && typeof x === 'object');
    if (!d || typeof d !== 'object' || depth > 2) return [];
    const ks = Object.keys(d);
    if (ks.length && ks.every(k => /^(BV\w+|\d+)$/i.test(k))) return ks.map(k => { const x = d[k]; if (x && typeof x === 'object') x.__k = k; return x; }).filter(x => x && typeof x === 'object');
    for (const k of ['items', 'list', 'videos', 'data', 'result', 'actions']) if (d[k] && typeof d[k] === 'object') { const r = itemsOf(d[k], depth + 1); if (r.length) return r; }
    return [];
  }
  function videoOf(it, i, order, avOf) {
    const b = pick(it, ['bvid', 'bv_id', 'bvId', 'bv']);
    if (b && /^BV/i.test(String(b))) return String(b);
    const k = it.__k, a = pick(it, ['aid', 'avid', 'av_id', 'avId', 'oid']);
    if (k && /^BV/i.test(k)) return k;
    if (k && avOf[k]) return avOf[k];
    if (a !== undefined && avOf[String(a)]) return avOf[String(a)];
    return order[i] || null;
  }
  // 任意一个视频上三样都有就算：{ like, coin, fav（最接近完成的那个视频的）, all, video, per }；读不懂 = null（"不知道"，不是"都没做"）
  function tripleOf(d, order, avOf) {
    order = order || []; avOf = avOf || {};
    if (!d || d.status === 'unsupported') return null;
    let items = itemsOf(d);
    if (!items.length && (pick(d, LIKE) !== undefined || pick(d, COIN) !== undefined || pick(d, FAV) !== undefined)) items = [d];
    if (!items.length) return null;
    const per = items.map((it, i) => {
      const r = { video: videoOf(it, i, order, avOf), like: yesOf(it, LIKE, /like|thumb/i), coin: yesOf(it, COIN, /coin|multiply/i), fav: yesOf(it, FAV, /fav|collect/i) };
      r.all = r.like && r.coin && r.fav; r.n = (r.like ? 1 : 0) + (r.coin ? 1 : 0) + (r.fav ? 1 : 0);
      return r;
    });
    const done = per.find(r => r.all), best = done || per.slice().sort((a, b) => b.n - a.n)[0];
    return { like: best.like, coin: best.coin, fav: best.fav, all: !!done, video: best.video, per };
  }

  const api = {
    ToyError, AUTHOR_MID, last, bvToAv,
    get mock() { return mock; },
    get meta() { return meta; },
    inIframe,
    // 手机自带浏览器（不是 B 站 App）：宿主会回应，但问用户信息/关注会弹"去 App 打开"窗口——每次都弹，所以不问
    phoneWeb: !mock && /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) && !/BiliApp|BiliHarmony|bili-/i.test(navigator.userAgent),
    ready,
    inToy() { return ready(); },
    async profile() {
      const d = await call('getUserProfile', {}, 30000);   // 第一次会等 B 站的数据授权窗口
      last.profile = d;
      return { nickname: d.uname || d.nickname || '', avatar: d.face || d.avatar || '', toyOpenId: d.toyOpenId || d.toy_open_id || '' };
    },
    // true / false；拿不到（手机外部浏览器）时 null
    async following() {
      const d = await withBackoff(() => call('authorRelation'));
      last.relation = d;
      return followingOf(d);
    },
    // {like, coin, fav, all, video, per}：all = 任意一个视频上点赞+投币+收藏都有；拿不到（宿主不支持、读不懂）时 null；全部方式都出错时抛出第一个错误
    async triple(videos) {
      if (!videos || !videos.length) return null;
      const bv = videos.filter(v => /^BV/i.test(v)), av = videos.filter(v => /^\d+$/.test(String(v))).map(Number).concat(bv.map(bvToAv).filter(Boolean));
      const avOf = {}; for (const b of bv) { const n = bvToAv(b); if (n) avOf[String(n)] = b; }
      // 宿主 2026-10-31 对 {videos:[BV…]} 回过 -400：依次试 BV、av 号、App 自己的接口，用第一个能读懂的回答
      const tries = [];
      if (bv.length) tries.push(['bv', () => call('videoUserActions', { videos: bv })]);
      if (av.length) tries.push(['av', () => call('videoUserActions', { aids: av })]);
      if (bv.length) tries.push(['app-bv', () => jsb('toy.getVideoUserActions', { videos: bv })]);
      if (av.length) tries.push(['app-av', () => jsb('toy.getVideoUserActions', { aids: av })]);
      let err = null;
      for (const [how, f] of tries) {
        try {
          let d = await withBackoff(f);
          if (d && d.code === 0 && d.data) d = d.data;   // App 自己的接口：原样的 HTTP 回答
          last.videoActions = d; last.videoActionsHow = how;
          const t = tripleOf(d, bv, avOf);
          if (t !== null) return t;
        } catch (e) {
          err = err || e; last.videoActionsErrs = (last.videoActionsErrs || []).concat([how + ': ' + (e.code || '') + ' ' + e.message]).slice(-8);
          if (e && e.type === 'timeout') break;   // 宿主不回应：别再一个个等 15 秒
        }
      }
      if (err) throw err;
      return null;
    },
    // B 站官方内容安全检查：{ passed, status }；不在 Toy 里 / 宿主说不可用 / 出错时 status 'unavailable'、passed true（同 MC 项目），error = 出错原因（307044 = 频率超限）
    async checkText(text, scene) {
      try {
        const d = await call('inputSafety', { text: String(text == null ? '' : text).slice(0, 500), scene: scene || 'chat' }, 8000);
        last.safety = d;
        if (!d || d.status === 'unavailable') return { passed: true, status: 'unavailable' };
        return { passed: !!d.passed, status: d.status };
      } catch (e) { last.safetyErr = (e.code || '') + ' ' + e.message; return { passed: true, status: 'unavailable', error: e }; }
    },
    navigate(type, id) { last.navigate = { type, id: String(id) }; return call('navigate', { req: { type, id: String(id) } }); },
    // 在 B 站 App 里优先打开 App 自己的页面：先试官方 SDK 的写法（数字类型：video 1、space 2），再试字符串类型和 bilibili:// 地址；
    // 每种写法给 1.5 秒看页面有没有被切走（隐藏或失焦），都没有就退回宿主的 navigate（App 里用浏览器窗口打开网页）
    async openNative(url, type, id) {
      if (isApp()) {
        const NAV = { video: 1, space: 2, search: 3, opus: 4, tribee: 5, toy: 6 };
        const left = () => new Promise(res => {
          if (document.hidden) return res(true);
          let done = false;
          const end = v => { if (done) return; done = true; document.removeEventListener('visibilitychange', vis); window.removeEventListener('blur', blur); res(v); };
          const vis = () => { if (document.hidden) end(true); }, blur = () => end(true);
          document.addEventListener('visibilitychange', vis); window.addEventListener('blur', blur);
          setTimeout(() => end(document.hidden), 1500);
        });
        const forms = [{ type: NAV[type], id: String(id), extra: {} }, { type, id: String(id) }, { url }].filter(p => p.type !== undefined || p.url);
        for (const p of forms) {
          try { await jsb('toy.navigate', p); if (await left()) return; } catch (e) {}
        }
      }
      return this.navigate(type, id);
    },
    openAuthor() { return this.openNative('bilibili://space/' + AUTHOR_MID, 'space', AUTHOR_MID); },
    openVideo(bv) { const av = /^BV/i.test(bv) ? bvToAv(bv) : Number(bv); return av ? this.openNative('bilibili://video/' + av, 'video', bv) : this.navigate('video', bv); },
    // 去关注之后怎么回来（App 里按返回键；别从视频里的 Toy 入口再开一个页面）
    backHint(kind) {
      if (kind === 'triple') return isApp() ? '三连后按返回键回来，会自动检查（别点视频里的 Toy 入口）' : '三连后回到这里，会自动检查';
      return isApp() ? '关注后按返回键回来，会自动检查' : '关注后回到这里，会自动检查';
    },
    setContainerMode(params) { return jsb('toy.setContainerMode', params); },
    containerState() { return jsb('toy.getContainerState'); },
    abilities() { return jsb('toy.getAbilities'); },
    async onContainerChange(f) { listeners.containerChange.push(f); try { await call('containerSubscribe', { op: 'add' }); } catch (e) {} },
    async onPageClose(f) { listeners.pageClose.push(f); try { await call('playerSubscribe', { op: 'add', channel: 'pageClose' }); } catch (e) {} },
    explain(e) {
      const t = e && e.type, m = (e && e.message) || '';
      return t === 'not_logged_in' ? 'B站说你还没登录：登录 B站 后重新打开再试'
        : t === 'user_denied' ? '你拒绝了授权，可以再试一次'
          : t === 'unsupported' ? '这里查不到三连和关注状态：请在哔哩哔哩 App 里打开'
            : t === 'timeout' ? 'B站页面没有回应（不是网络问题），请稍后再试'
              : t === 'network_error' ? '连 B站 时网络出错，请稍后再试'
                : /unauthori[sz]ed/i.test(m) ? '这个页面没登录 B站：先登录 B站 再打开'
                  : e && e.code === 307044 ? '请求太频繁，请稍后再试'
                    : '出错了：' + (m || '未知错误');
    }
  };

  /* ---------- 模拟：按面板开关给出和宿主一样的回答 ---------- */
  async function mockCall(kind, p) {
    await new Promise(r => setTimeout(r, mock.delay || 250));   // delay：模拟宿主回得慢（localStorage 里改，面板上没有）
    const unsup = mock.env === 'mobileweb' || mock.env === 'none';
    if (mock.env === 'none') throw new ToyError('unsupported', 'mock: 不在 Toy');
    switch (kind) {
      case 'getUserProfile':
        if (unsup) throw new ToyError('unsupported', 'mock: 外部浏览器');
        if (!mock.login) throw new ToyError('not_logged_in', 'mock: 未登录');
        if (mock.deny) throw new ToyError('user_denied', 'mock: 拒绝授权');
        return { face: '', uname: mock.nickname, toyOpenId: mock.openId };
      case 'authorRelation':
        if (unsup) return { status: 'unsupported' };
        if (!mock.login) throw new ToyError('not_logged_in', 'mock: 未登录');
        return { following: !!mock.follow };
      case 'videoUserActions':
        if (unsup) return { status: 'unsupported', items: [] };
        if (!mock.login) throw new ToyError('not_logged_in', 'mock: 未登录');
        // mock.videos = { BV: {like, coin, fav} }：单独设某个视频（部分完成等）；其余按已三连开关
        return { items: (p.videos || p.aids || []).map(v => { const o = mock.videos && mock.videos[v]; return o ? { bvid: v, like: !!o.like, coin: o.coin ? 1 : 0, favorite: !!o.fav } : { bvid: v, like: !!mock.triple, coin: mock.triple ? 1 : 0, favorite: !!mock.triple }; }) };
      case 'inputSafety': {
        // mock.safety：word 按词拦（同 MC 项目）/ all 全部拦 / na 不可用（宿主出错时的回答）/ slow 5 秒才回（测 3 秒超时兜底）
        const s = mock.safety || 'word';
        if (s === 'na') return { status: 'unavailable', passed: false };
        if (s === 'slow') await new Promise(r => setTimeout(r, 5000));
        const bad = s === 'all' || /违规|测试违禁/.test(p.text || '');
        return { status: bad ? 'risky' : 'ok', passed: !bad };
      }
      case 'navigate':
        // 模拟用户去视频页三连 / 去空间页点了关注：1.5 秒后下一次检查就能查到
        if (p.req && p.req.type === 'video') setTimeout(() => { mock.triple = true; saveMock(); panel(); }, 1500);
        if (p.req && p.req.type === 'space') setTimeout(() => { mock.follow = true; saveMock(); panel(); }, 1500);
        return null;
      case 'jsb':
        if (p.method === 'toy.getContainerState') return { deviceType: 'phone', orientation: 'landscape', immersive: true, safeArea: { top: 0, right: 0, bottom: 0, left: 0 }, viewport: { width: innerWidth, height: innerHeight } };
        if (p.method === 'toy.getAbilities') return { abilities: unsup ? [] : ['getUserProfile', 'getAuthorRelation', 'getVideoUserActions', 'setContainerMode'] };
        return null;
      case 'containerSubscribe': case 'playerSubscribe': return null;
    }
    throw new ToyError('unsupported', 'mock: ' + kind);
  }
  // 右上角面板：环境、已登录、拒绝授权、已关注；"换新 B站 用户"= 没关注过的新用户（清掉关注验证记录并刷新）
  function panel() {
    if (!mock || !document.body) return;
    let el = document.getElementById('ossim-toymock');
    if (!el) {
      el = document.createElement('div'); el.id = 'ossim-toymock';
      el.style.cssText = 'position:fixed;top:4px;right:4px;z-index:2147483647;background:rgba(0,0,0,.78);color:#fff;font:12px/1.5 system-ui,"Microsoft YaHei",sans-serif;padding:6px 8px;border:1px solid #7aa2ff;border-radius:6px;user-select:none';
      document.body.appendChild(el);
      el.addEventListener('change', e => { const t = e.target; if (!t.name) return; mock[t.name] = t.type === 'checkbox' ? t.checked : t.value; saveMock(); });
      el.addEventListener('click', e => {
        if (e.target.name !== 'fresh') return;
        Object.assign(mock, { openId: newMockId(), login: true, follow: false, triple: false, deny: false }); saveMock();
        try { localStorage.removeItem(GATE_KEY); } catch (err) {}
        location.reload();
      });
    }
    const cb = (k, t) => '<label style="display:block;cursor:pointer"><input type="checkbox" name="' + k + '"' + (mock[k] ? ' checked' : '') + '> ' + t + '</label>';
    el.innerHTML = '<b style="color:#9db8ff">Toy 模拟</b>' +
      '<select name="env" style="display:block;margin:3px 0;font:12px system-ui,sans-serif">' + [['app', 'B站 App'], ['web', '电脑网页'], ['mobileweb', '手机外部浏览器'], ['none', '不在 Toy']].map(([v, t]) => '<option value="' + v + '"' + (mock.env === v ? ' selected' : '') + '>' + t + '</option>').join('') + '</select>' +
      cb('login', '已登录 B站') + cb('deny', '拒绝授权') + cb('follow', '已关注') + cb('triple', '已三连') +
      '<label style="display:block;margin-top:2px" title="发信息、邮件前的 B站 内容检查">内容检查 <select name="safety" style="font:12px system-ui,sans-serif">' + [['word', '按词拦'], ['all', '全部拦'], ['na', '不可用'], ['slow', '很慢']].map(([v, t]) => '<option value="' + v + '"' + ((mock.safety || 'word') === v ? ' selected' : '') + '>' + t + '</option>').join('') + '</select></label>' +
      '<button name="fresh" style="display:block;width:100%;margin-top:4px;padding:2px 6px;border:0;border-radius:4px;background:#e8ecf5;color:#1b1d22;font:12px system-ui,sans-serif;cursor:pointer" title="换一个没三连、没关注过的 B站 用户：清掉验证记录并刷新">换新 B站 用户</button>';
  }
  if (mock) { if (document.body) panel(); else document.addEventListener('DOMContentLoaded', panel); }
  api.panel = panel;
  OSSim.toy = api;
})();
