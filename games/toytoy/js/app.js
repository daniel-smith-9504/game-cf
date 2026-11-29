/* ToyToy：Toy 商店主程序（hash 路由，纯原生） */
(function () {
  'use strict';
  const TS = window.TS, CAT = window.TS_CATALOG;
  const $ = (s, r) => (r || document).querySelector(s);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const page = $('#page');

  // ---------- 数据 ----------
  const CATS = {
    GAME: { n: '游戏', c: '#1a44c2' }, INTERACTIVE_PLAY: { n: '互动玩法', c: '#7b2fbf' }, TOOL: { n: '工具', c: '#0f7a6e' },
    GUIDE: { n: '攻略', c: '#a8571b' }, COLLECTION: { n: '合集', c: '#9b2c4f' }, OTHER: { n: '其他', c: '#4a5a6b' }, TEST: { n: '测试', c: '#7a4fb0' },
  };
  
  const TAGS = [
    ['增量', /增量|放置|挂机|点点|点击|idle/i], ['肉鸽', /肉鸽|rogue|幸存者|割草|地牢/i], ['钓鱼', /钓/], ['模拟经营', /模拟|经营|开店|餐厅|大亨|老板|摆摊/],
    ['解谜', /解谜|谜题|推理|密室|侦探|逻辑/], ['消除合成', /消除|三消|合成|2048|西瓜|消消/], ['卡牌', /卡牌|卡包|斗地主|麻将|扑克|牌/],
    ['射击', /射击|枪|吃鸡|三角洲|CS|FPS|狙/i], ['格斗', /格斗|大乱斗|打架|拳|擂台/], ['跑酷跳跃', /跑酷|跳跃|跳一跳|跳蛙|跳/],
    ['竞速', /赛车|竞速|飙车|漂移|赛跑/], ['音乐节奏', /音乐|节奏|音游|钢琴|唱|鼓|歌/], ['恐怖', /恐怖|惊悚|鬼|怪谈|规则/],
    ['换装捏脸', /换装|捏脸|装扮|穿搭|化妆/], ['测试', /测试|测一测|测评|人格|MBTI|你是|你的|性格|塔罗|占卜|运势/i], ['塔防', /塔防/],
    ['益智', /益智|脑|数独|拼图|华容道|迷宫/], ['物理', /物理|弹珠|弹球|台球|保龄|沙盒/], ['动作', /动作|砍|剑|战斗|打怪|BOSS|boss/],
    ['策略', /策略|战棋|自走棋|博弈|三国|战争|兵/], ['抽卡开箱', /抽卡|开箱|盲盒|扭蛋|开包|刮刮|转盘|老虎机/], ['恋爱', /恋爱|女友|男友|约会|告白|心动/],
    ['宠物', /猫|狗|宠物|喵|汪|养/], ['二次元', /原神|崩坏|明日方舟|鸣潮|二次元|绝区零|蔚蓝档案|初音/], ['整活', /牛来|奶龙|哈基米|鬼畜|整活|抽象|梗/],
    ['3D', /3D/i], ['像素', /像素/], ['多人', /联机|多人|对战|PK/i], ['AI', /\bAI\b|AI/], ['电脑系统', /windows|win10|电脑|系统|OS\b/i],
    ['股票', /股|炒|基金|韭菜/], ['美食', /美食|做饭|料理|吃|烹饪|奶茶|火锅/],
  ];
  // 标题认不出来的作者作品，手动补标签（只对作者本人的 Toy 生效）
  const MY_TAGS = {
    '开山海': ['增量'], '钓鱼之王': ['增量'], '大开门': ['增量'], '过大敏': ['增量'],
    '炒股钓鱼佬': ['增量'], '砸螃蟹': ['增量'], '中国牛能飞': ['增量'],
  };
  // 标题关键词 + 手动补录；ToyDB（js/db.js）也用这一份
  function tagsOf(t) {
    const g = TAGS.filter((x) => x[1].test(t.t || '')).map((x) => x[0]);
    if (String(t.m) === String(CAT.myMid) && MY_TAGS[t.t]) MY_TAGS[t.t].forEach((x) => { if (!g.includes(x)) g.push(x); });
    return g;
  }
  TS.tagsOf = tagsOf;
  TS.TAG_NAMES = TAGS.map((x) => x[0]);
  const toys = CAT.toys;
  const byId = {};
  const authors = {};
  toys.forEach((t) => {
    byId[t.id] = t;
    t.tags = tagsOf(t);
    t.s = (t.t + ' ' + t.a).toLowerCase();
    const a = authors[t.m] || (authors[t.m] = { mid: t.m, name: t.a, face: t.f, list: [], plays: 0 });
    a.list.push(t); a.plays += t.n;
  });
  const tagCount = {}; toys.forEach((t) => t.tags.forEach((g) => (tagCount[g] = (tagCount[g] || 0) + 1)));
  const MY = CAT.myMid;
  TS.achCtx = { byId, toys, authors, MY };
  const ach = (t, p) => TS.ach && TS.ach.ev(t, p);

  // ---------- 工具 ----------
  function img(url, w, h) {
    if (!url) return '';
    // 横条位（比 4:3 宽）不让图床从中间裁：要整张 4:3，再由 CSS 从顶部取，保住封面上方的标题
    if (w / h > 1.4) h = Math.round((w * 3) / 4);
    if (/hdslb\.com/.test(url) && url.indexOf('@') < 0) return url.replace(/^http:/, 'https:') + '@' + w + 'w_' + h + 'h_1c.webp';
    return url;
  }
  function num(n) {
    if (n >= 1e8) return (n / 1e8).toFixed(n >= 1e9 ? 0 : 1) + ' 亿';
    if (n >= 1e4) return (n / 1e4).toFixed(n >= 1e6 ? 0 : 1) + ' 万';
    return String(n);
  }
  function fmtTime(sec) { const m = Math.round(sec / 60); return m >= 60 ? (m / 60).toFixed(1) + ' 小时' : Math.max(1, m) + ' 分钟'; }
  function date(sec) { if (!sec) return '—'; const d = BJ(sec * 1000); return d.y + ' 年 ' + (d.m + 1) + ' 月 ' + d.d + ' 日'; }
  function ago(ms) {
    const s = (Date.now() - ms) / 1000;
    if (s < 3600) return Math.max(1, Math.round(s / 60)) + ' 分钟前';
    if (s < 86400) return Math.round(s / 3600) + ' 小时前';
    return Math.round(s / 86400) + ' 天前';
  }
  
  function heat(n) {
    if (n >= 1e6) return ['盛况空前', 'h1'];
    if (n >= 2e5) return ['火爆', 'h1'];
    if (n >= 5e4) return ['很受欢迎', 'h1'];
    if (n >= 1e4) return ['受欢迎', 'h1'];
    if (n >= 1e3) return ['小有人气', 'h0'];
    return ['新面孔', 'h0'];
  }
  // 抽卡按钮的图标：两张叠着的卡牌，前面那张上有颗星
  const CARDS = '<svg class="dice" viewBox="0 0 20 20" aria-hidden="true"><rect x="2.2" y="4.2" width="9.5" height="13" rx="1.8" transform="rotate(-12 7 10.7)" fill="none" stroke="currentColor" stroke-width="1.6" opacity=".7"/><rect x="7.6" y="2.6" width="10" height="14" rx="1.8" transform="rotate(8 12.6 9.6)" fill="currentColor" fill-opacity=".18" stroke="currentColor" stroke-width="1.7"/><path d="M12.6 6.4l.95 1.95 2.15.3-1.55 1.5.37 2.13-1.92-1-1.92 1 .37-2.13-1.55-1.5 2.15-.3z" fill="currentColor" transform="rotate(8 12.6 9.6)"/></svg>';
  const DICE = '<svg class="dice" viewBox="0 0 20 20" aria-hidden="true"><rect x="2" y="2" width="16" height="16" rx="3.5" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="6.5" cy="6.5" r="1.5" fill="currentColor"/><circle cx="10" cy="10" r="1.5" fill="currentColor"/><circle cx="13.5" cy="13.5" r="1.5" fill="currentColor"/></svg>';
  const catName = (c) => (CATS[c] || CATS.OTHER).n;
  // 震动：手机支持就轻震一下（iOS 不支持就什么都不发生）
  TS.buzz = (p) => { try { if (navigator.vibrate && !TS.local.noBuzz) navigator.vibrate(p); } catch (e) {} };
  // 数字滚动到目标值
  TS.countUp = (el, to, ms) => {
    const from = +(el.dataset.shown || 0) || 0; to = +to || 0;
    el.dataset.shown = to;
    if (from === to) { el.textContent = to; return; }
    const t0 = performance.now(), dur = ms || Math.min(900, 300 + Math.abs(to - from) * 12);
    const step = (now) => {
      const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      el.textContent = Math.round(from + (to - from) * e);
      if (k < 1 && document.body.contains(el)) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  function toast(msg) { const el = $('#toast'); el.textContent = msg; el.classList.add('show'); clearTimeout(toast._t); toast._t = setTimeout(() => el.classList.remove('show'), 2200); }
  const isFav = (id) => !!(TS.state.fav[id] && TS.state.fav[id].on);
  const favList = () => Object.keys(TS.state.fav).filter(isFav).map((id) => byId[id]).filter(Boolean).sort((a, b) => TS.state.fav[b.id].t - TS.state.fav[a.id].t);
  const recentList = () => Object.keys(TS.state.recent).map((id) => byId[id]).filter(Boolean).sort((a, b) => TS.state.recent[b.id].t - TS.state.recent[a.id].t);
  function toggleFav(id) {
    const on = !isFav(id);
    TS.state.fav[id] = { on, t: Date.now() }; TS.save(); updateChrome();
    if (!on) ach('unfav');
    TS.buzz(on ? [12, 40, 18] : 8);
    toast(on ? '已加入收藏夹' : '已移出收藏夹');
    return on;
  }
  // 给数据库区（js/db.js）用：同一份收藏夹 / 游玩记录
  TS.store = {
    isFav, toggleFav: (id) => toggleFav(id),
    favIds: () => favList().map((t) => t.id),
    recentIds: () => recentList().map((t) => t.id),
    play: (t) => { if (byId[t.id]) play(t.id); else TS.openToy(t); },
  };
  function play(id, inWindow) {
    const t = byId[id]; if (!t) return;
    if (!inWindow) TS.openToy(t); // 跳转必须在点击里同步发出，先跳再记账
    const r = TS.state.recent[id];
    const upd = libUpdated(t); // 记账之前看：它是不是标着「有更新」
    if (!r) TS.state.st.pc = (TS.state.st.pc || 0) + 1;
    TS.state.recent[id] = { t: Date.now(), n: ((r && r.n) || 0) + 1, s: (r && r.s) || 0 };
    TS.save(); updateChrome();
    ach('play', { id, win: !!inWindow, upd });
    if (inWindow) playInWindow(t);
  }

  // ---------- 窗口游玩：沉浸 + 横竖屏 + 计时 ----------
  const pl = $('#player');
  let plId = null, plLast = 0, plTick = 0, plSaved = 0, plSess = 0, plLong = false;
  function tickPlay() {
    if (!plId) return;
    const now = Date.now();
    if (document.visibilityState === 'visible') {
      const dt = Math.min(10, (now - plLast) / 1000);
      TS.state.st.sec = (TS.state.st.sec || 0) + dt;
      const r = TS.state.recent[plId]; if (r) r.s = (r.s || 0) + dt;
      plSess += dt; if (!plLong && plSess >= 1800) { plLong = true; ach('winsec', plSess); }
      if (now - plSaved > 15000) { // 先并入本机存档（窗口里的 ToyToy 可能写过）再落盘，两边只增不减
        plSaved = now;
        try { TS.cloud.absorb(JSON.parse(localStorage.getItem('zhenglong_save_v1'))); } catch (e) {}
        TS.saveQuiet();
      }
    }
    plLast = now;
  }
  function layoutPlayer() {
    // App 能真转屏就不旋转；转不了（网页 / 旧版 App）且屏幕是竖的，就把播放器整体转 90°
    const want = pl.dataset.o === 'landscape';
    pl.classList.toggle('rot', want && !pl.dataset.native && innerHeight > innerWidth);
  }
  async function setOrient(o) {
    pl.dataset.o = o;
    TS.local.orient = TS.local.orient || {}; TS.local.orient[plId] = o; TS.saveLocal();
    $('#plrot').textContent = o === 'landscape' ? '竖屏' : '横屏';
    delete pl.dataset.native;
    layoutPlayer();
    if (await TS.setMode(o, true)) { pl.dataset.native = '1'; layoutPlayer(); }
  }
  function playInWindow(t) {
    plId = t.id; plLast = plSaved = Date.now(); plSess = 0; plLong = false;
    $('#pltitle').textContent = t.t;
    $('#plframe').src = 'https://www.bilibili.com/toy/' + t.slug + '/index.html';
    pl.hidden = false; pl.dataset.id = t.id;
    document.body.classList.add('playing');
    clearInterval(plTick); plTick = setInterval(tickPlay, 1000);
    setOrient((TS.local.orient && TS.local.orient[t.id]) || 'portrait');
  }
  function closePlayer() {
    tickPlay(); plId = null; clearInterval(plTick);
    // 窗口里玩的可能就是 ToyToy 自己（同源、共用本机存档）：把里面那份新进度合并回来，别被外层覆盖
    try { TS.cloud.absorb(JSON.parse(localStorage.getItem('zhenglong_save_v1'))); } catch (e) {}
    pl.hidden = true; pl.classList.remove('rot'); $('#plframe').src = 'about:blank';
    document.body.classList.remove('playing');
    TS.setMode('portrait', false);
    TS.save(); updateChrome();
  }
  TS.playInWindow = playInWindow;
  addEventListener('resize', layoutPlayer);
  TS.on('container', layoutPlayer);
  $('#plclose').onclick = closePlayer;
  $('#plrot').onclick = () => ach('rot') || setOrient(pl.dataset.o === 'landscape' ? 'portrait' : 'landscape');
  $('#plfull').onclick = () => { const t = byId[pl.dataset.id]; if (t) TS.openToy(t); };

  // ---------- 搜索 ----------
  function score(t, q) {
    if (!q) return t.n;
    const tl = t.t.toLowerCase();
    let s = 0;
    if (tl === q) s = 1000; else if (tl.startsWith(q)) s = 600; else if (tl.indexOf(q) >= 0) s = 400;
    else if (t.a.toLowerCase().indexOf(q) >= 0) s = 250;
    else if (t.tags.some((g) => g.indexOf(q) >= 0 || q.indexOf(g) >= 0)) s = 150;
    else {
      // 分词粗匹配：每个字都出现
      const chars = q.replace(/\s+/g, '').split('');
      if (chars.length > 1 && chars.every((c) => t.s.indexOf(c) >= 0)) s = 60; else return 0;
    }
    return s + Math.log10(t.n + 10) * 30;
  }
  function search(opt) {
    const q = (opt.q || '').trim().toLowerCase();
    let list = toys.slice();
    if (opt.c && opt.c.length) list = list.filter((t) => opt.c.indexOf(t.c) >= 0);
    if (opt.tag && opt.tag.length) list = list.filter((t) => opt.tag.every((g) => t.tags.indexOf(g) >= 0));
    if (opt.min) list = list.filter((t) => t.n >= opt.min);
    if (opt.mine === 'fav') list = list.filter((t) => isFav(t.id));
    if (opt.mine === 'hide') list = list.filter((t) => !TS.state.recent[t.id]);
    let scored = list.map((t) => [t, score(t, q)]);
    if (q) scored = scored.filter((x) => x[1] > 0);
    const sort = opt.sort || (q ? 'rel' : 'hot');
    const cmp = {
      rel: (a, b) => b[1] - a[1], hot: (a, b) => b[0].n - a[0].n, new: (a, b) => b[0].ct - a[0].ct,
      upd: (a, b) => b[0].mt - a[0].mt, name: (a, b) => a[0].t.localeCompare(b[0].t, 'zh'),
    }[sort] || ((a, b) => b[1] - a[1]);
    scored.sort(cmp);
    return scored.map((x) => x[0]);
  }

  // 顶部搜索框 + 联想
  const box = $('#searchbox'), sug = $('#suggest');
  let sugSel = -1;
  box.addEventListener('input', () => {
    const q = box.value.trim();
    if (!q) { sug.classList.remove('show'); return; }
    const r = search({ q }).slice(0, 5);
    sugSel = -1;
    sug.innerHTML = r.map((t) => `<div class="sg-item" data-app="${t.id}"><img src="${esc(img(t.p, 240, 90))}" loading="lazy" alt=""><div style="min-width:0"><div class="sg-t">${esc(t.t)}</div><div class="sg-p">免费开玩 · ${num(t.n)} 次游玩</div></div></div>`).join('') || '<div class="sg-item">没有找到相关 Toy</div>';
    sug.classList.add('show');
  });
  box.addEventListener('keydown', (e) => {
    const items = sug.querySelectorAll('.sg-item[data-app]');
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault(); sugSel = (sugSel + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
      items.forEach((x, i) => x.classList.toggle('sel', i === sugSel));
    } else if (e.key === 'Enter' && sugSel >= 0 && items[sugSel]) { e.preventDefault(); go('#/app/' + items[sugSel].dataset.app); }
  });
  box.addEventListener('blur', () => setTimeout(() => sug.classList.remove('show'), 180));
  $('#searchform').addEventListener('submit', (e) => { e.preventDefault(); box.blur(); go('#/search?q=' + encodeURIComponent(box.value.trim())); });

  // ---------- 共享片段 ----------
  function capsule(t, opt) {
    opt = opt || {};
    const tall = opt.tall;
    return `<a class="cap${tall ? ' tall' : ''}" data-app="${t.id}" href="#/app/${t.id}">
      ${opt.rank ? `<span class="rank">#${opt.rank}</span>` : ''}
      <img class="img" src="${esc(tall ? img(t.p, 400, 300) : img(t.p, 460, 215))}" loading="lazy" alt="">
      <div class="cap-b"><span class="cap-t">${esc(t.t)}</span><span class="cap-n">${opt.badge || num(t.n) + ' 玩过'}</span></div></a>`;
  }
  function sec(title, inner, more, sub) {
    return `<div class="sec"><div class="sec-h"><h2>${title}${sub ? `<span class="sub">${sub}</span>` : ''}</h2>${more ? `<a class="btn-more" href="${more}">浏览更多</a>` : ''}</div>${inner}</div>`;
  }
  const tagsX = (t) => t.tags.filter((g) => g !== catName(t.c)); // 和类别同名的标签（「测试」类的「测试」）不重复显示
  function tagsHtml(t, cls) { return [catName(t.c)].concat(tagsX(t)).slice(0, 5).map((g, i) => `<span class="tag ${cls || ''}" ${i ? `data-tag="${esc(g)}"` : `data-cat="${t.c}"`}>${esc(g)}</span>`).join(''); }
  function srow(t) {
    const h = heat(t.n);
    return `<a class="srow" href="#/app/${t.id}"><img src="${esc(img(t.p, 240, 90))}" loading="lazy" alt="">
      <div class="sr-t"><b>${esc(t.t)}</b><small>${esc(t.a)} · ${catName(t.c)}${tagsX(t).length ? ' · ' + tagsX(t).slice(0, 3).join(' · ') : ''}</small></div>
      <div class="sr-d">${date(t.ct).replace(/ /g, '')}</div>
      <div class="sr-h"><span class="heat ${h[1]}">${h[0]}</span><br><small style="color:#4c6c8c">${num(t.n)} 次游玩</small></div>
      <div class="sr-p">免费开玩</div></a>`;
  }

  // 给抽卡（js/draw.js）用的共享片段
  TS.ui = { byId, toys, img, esc, num, catName, tagsX, sec, capsule, toast };

  const bgs4 = (l) => l.map((t) => `<div class="bgi"><img src="${esc(img(t.p, 240, 180))}" loading="lazy" alt=""></div>`).join('');
  // ---------- 页面：商店首页 ----------
  let featTimer = 0, featSeq = null, featGroup = 0;
  function pageHome() {
    const pick = (ids) => ids.map((id) => byId[id]).filter(Boolean);
    const rec = pick(CAT.rec), top = pick(CAT.top), weekly = pick(CAT.weekly);
    // 精选轮播：今日推荐 + 昨日热门 + 每周必玩全部进随机池（不设上限，目录不常更新也够多），
    // 全部打乱、没有固定位置；12 个一组，翻过一组的最后一张就进下一组
    if (!featSeq) {
      const pool = [];
      const add = (t) => { if (t && pool.indexOf(t) < 0) pool.push(t); };
      rec.concat(top, weekly).forEach(add);
      const rest = pool;
      for (let i = rest.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [rest[i], rest[j]] = [rest[j], rest[i]]; }
      featSeq = rest; featGroup = 0;
    }
    const GS = Math.min(12, featSeq.length);
    const groupItems = (g) => { const out = []; for (let k = 0; k < GS; k++) out.push(featSeq[(((g * GS + k) % featSeq.length) + featSeq.length) % featSeq.length]); return out; };
    let featured = groupItems(featGroup);
    const recent = recentList().slice(0, 4);
    const catKeys = ['GAME', 'INTERACTIVE_PLAY', 'TOOL', 'GUIDE', 'COLLECTION', 'OTHER'];
    let h = '';
    h += sec('精选和推荐', `<div class="feat" id="feat"><div class="feat-frame" id="featframe"></div>
      <button class="arrow l" data-feat="-1"><i></i></button><button class="arrow r" data-feat="1"><i></i></button>
      <div class="dots" id="featdots">${featured.map((_, i) => `<i data-dot="${i}"></i>`).join('')}</div></div>`);
    h += forYouSec();
    h += queueTeaser();
    if (recent.length) h += sec('最近玩过', `<div class="capsules">${recent.map((t) => capsule(t, { badge: ago(TS.state.recent[t.id].t) })).join('')}</div>`, '#/library');
    if (weekly.length) h += sec('每周必玩', `<div class="strip"><div class="strip-track">${weekly.map((t) => capsule(t, { tall: true, badge: '第 ' + CAT.weeklyNo + ' 期' })).join('')}</div></div>`, '#/weekly', '官方每周精选');
    if (top.length) h += sec('昨日热门', `<div class="capsules">${top.slice(0, 8).map((t, i) => capsule(t, { rank: i + 1 })).join('')}</div>`, '#/search?sort=hot');
    h += sec('按类别浏览', `<div class="cats">${catKeys.map((c) => {
      const s = toys.filter((t) => t.c === c).slice(0, 4);
      return `<a class="catbox" href="#/search?c=${c}" style="--cc:${CATS[c].c}"><div class="bgs">${s.map((t) => `<div class="bgi"><img src="${esc(img(t.p, 240, 180))}" loading="lazy" alt=""></div>`).join('')}</div><span>${CATS[c].n}</span></a>`;
    }).join('')}<a class="catbox" href="#/random" style="--cc:#5c7e10"><div class="bgs">${bgs4(toys.slice(20, 24))}</div><span>随便玩玩</span></a><a class="catbox" href="#/fav" style="--cc:#a8571b"><div class="bgs">${bgs4(favList().concat(toys.slice(30, 34)).slice(0, 4))}</div><span>收藏夹</span></a></div>`);
    h += sec('浏览新品与热门', `<div class="tabarea"><div class="tablist"><div class="tabs" id="htabs">
      <button data-ht="new" class="on">新品与热门</button><button data-ht="hot">最多游玩</button><button data-ht="upd">最近更新</button><button data-ht="rand">随机发现</button></div>
      <div class="tabrows" id="hrows"></div></div><div class="tabprev" id="hprev"></div></div>`);
    const tagTop = Object.keys(tagCount).sort((a, b) => tagCount[b] - tagCount[a]);
    h += sec('按标签浏览', `<div style="display:flex;flex-wrap:wrap;gap:6px">${tagTop.map((g) => `<a class="btn-blue" href="#/search?tag=${encodeURIComponent(g)}">${esc(g)} <small style="opacity:.6">${tagCount[g]}</small></a>`).join('')}</div>`);
    page.innerHTML = h;

    // 轮播
    let fi = 0;
    function showFeat(i) {
      if (i >= featured.length) { featGroup++; featured = groupItems(featGroup); i = 0; } // 翻过最后一张：下一组
      else if (i < 0) { featGroup--; featured = groupItems(featGroup); i = featured.length - 1; } // 往回翻：上一组
      fi = i;
      const t = featured[fi]; if (!t) return;
      const hh = heat(t.n);
      const isRec = CAT.rec.indexOf(t.id) >= 0, isTop = CAT.top.indexOf(t.id) >= 0, isWk = CAT.weekly.indexOf(t.id) >= 0;
      $('#featframe').dataset.app = t.id;
      $('#featframe').innerHTML = `<div class="feat-main"><img class="fm-blur" src="${esc(img(t.p, 320, 240))}" alt="" aria-hidden="true"><img class="fm-img" src="${esc(img(t.p, 1232, 924))}" alt=""></div>
        <div class="feat-side"><h3>${esc(t.t)}</h3>
          <div class="feat-shots"><div class="bgi contain" style="background:#0b1118"><img src="${esc(img(t.i, 300, 128))}" loading="lazy" alt=""></div><div class="bgi"><img src="${esc(img(t.p, 648, 486))}" loading="lazy" alt="" style="object-position:20% 40%"></div><div class="bgi"><img src="${esc(img(t.p, 648, 486))}" loading="lazy" alt="" style="object-position:80% 70%"></div><div class="bgi contain" style="background:#0b1118"><img src="${esc(img(t.f, 160, 160))}" loading="lazy" alt=""></div></div>
          <div class="feat-reason">${isTop && !isRec ? '昨日热门' : isWk && !isRec ? '每周必玩' : '今日推荐'}<small>${num(t.n)} 次游玩 · <span class="heat ${hh[1]}">${hh[0]}</span></small></div>
          <div class="feat-tags">${tagsHtml(t)}</div>
          <div class="feat-bottom"><span class="price">免费开玩</span><span class="plat">${esc(t.a)}</span></div></div>`;
      document.querySelectorAll('#featdots i').forEach((d, j) => d.classList.toggle('on', j === fi));
      clearTimeout(featTimer); featTimer = setTimeout(() => { if (document.body.contains($('#feat'))) showFeat(fi + 1); }, 6000);
    }
    showFeat(0);
    // 手机：左右滑动切换（滑动时不触发点击进详情）
    const ff = $('#featframe');
    let sx = 0, sy = 0, swiped = false, drag = false;
    ff.addEventListener('touchstart', (e) => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; swiped = false; drag = false; clearTimeout(featTimer); }, { passive: true });
    ff.addEventListener('touchmove', (e) => {
      const dx = e.touches[0].clientX - sx, dy = e.touches[0].clientY - sy;
      if (drag || (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy))) { drag = true; ff.style.transition = 'none'; ff.style.transform = 'translateX(' + dx * 0.5 + 'px)'; ff.style.opacity = 1 - Math.min(0.4, Math.abs(dx) / 600); }
    }, { passive: true });
    ff.addEventListener('touchend', (e) => {
      const dx = e.changedTouches[0].clientX - sx;
      ff.style.transition = ''; ff.style.transform = ''; ff.style.opacity = '';
      if (drag && Math.abs(dx) > 40) { swiped = true; ach('feat'); showFeat(fi + (dx < 0 ? 1 : -1)); ff.classList.remove('in-l', 'in-r'); void ff.offsetWidth; ff.classList.add(dx < 0 ? 'in-r' : 'in-l'); }
      else featTimer = setTimeout(() => { if (document.body.contains(ff)) showFeat(fi + 1); }, 6000);
    });
    ff.addEventListener('click', (e) => { if (swiped) { e.stopPropagation(); e.preventDefault(); swiped = false; } }, true);
    page.querySelectorAll('[data-feat]').forEach((b) => (b.onclick = (e) => { e.stopPropagation(); ach('feat'); showFeat(fi + +b.dataset.feat); }));
    page.querySelectorAll('[data-dot]').forEach((b) => (b.onclick = (e) => { e.stopPropagation(); showFeat(+b.dataset.dot); }));

    // 标签页
    const pool = toys;
    function tabList(k) {
      if (k === 'new') { const cut = Date.now() / 1000 - 30 * 86400; return pool.filter((t) => t.ct > cut).sort((a, b) => b.n - a.n).slice(0, 10); }
      if (k === 'hot') return pool.slice(0, 10);
      if (k === 'upd') return pool.slice().sort((a, b) => b.mt - a.mt).slice(0, 10);
      const ok = pool.filter((t) => t.n > 3000); const out = [];
      while (out.length < 10 && ok.length) out.push(ok.splice((Math.random() * ok.length) | 0, 1)[0]);
      return out;
    }
    function prev(t) {
      const hh = heat(t.n);
      $('#hprev').innerHTML = `<h4>${esc(t.t)}</h4><div class="tp-r">用户热度：<b>${hh[0]}</b>（${num(t.n)} 次游玩）</div>
        <div class="tp-tags">${tagsHtml(t)}</div><div class="tp-img bgi"><img src="${esc(img(t.p, 552, 414))}" loading="lazy" alt=""></div>
        <div style="display:flex;gap:10px;align-items:center"><div class="tp-icon bgi"><img src="${esc(img(t.i, 128, 128))}" loading="lazy" alt=""></div><div class="tp-r">${esc(t.a)}<br>更新于 ${date(t.mt)}</div></div>`;
    }
    function showTab(k) {
      const l = tabList(k);
      document.querySelectorAll('#htabs button').forEach((b) => b.classList.toggle('on', b.dataset.ht === k));
      $('#hrows').innerHTML = l.map((t, i) => `<a class="trow${i ? '' : ' on'}" href="#/app/${t.id}" data-prev="${t.id}"><img src="${esc(img(t.p, 368, 138))}" loading="lazy" alt="">
        <div class="tr-m"><div class="tr-t">${esc(t.t)}</div><div class="tr-s"><span class="tg">${[catName(t.c)].concat(tagsX(t)).slice(0, 4).join('，')}</span></div></div><div class="tr-r">${num(t.n)} 玩过</div></a>`).join('');
      if (l[0]) prev(l[0]);
      $('#hrows').querySelectorAll('[data-prev]').forEach((r) => (r.onmouseenter = () => {
        $('#hrows').querySelectorAll('.trow').forEach((x) => x.classList.toggle('on', x === r)); prev(byId[r.dataset.prev]);
      }));
    }
    showTab('new');
    document.querySelectorAll('#htabs button').forEach((b) => (b.onclick = () => { ach('htab', b.dataset.ht); showTab(b.dataset.ht); }));
    bindForYou();
    startQueueBanner();
  }

  // ---------- 为你推荐（js/pick.js 按你的口味算；换一批不重复刚看过的） ----------
  let fyShown = {}, fyLast = null;
  const FY_N = 6; // 首页「为你推荐」展示几个
  function forYouList() {
    if (restoring && fyLast) return fyLast;
    const l = TS.pick ? TS.pick.forYou(FY_N, fyShown) : [];
    l.forEach((x) => (fyShown[x[0].id] = 1));
    if (l.length < FY_N) fyShown = {}; // 换到底了就从头再来
    fyLast = l;
    return l;
  }
  function forYouCaps(l) { return l.map((x) => capsule(x[0], { badge: '<span class="fy-why">' + esc(x[2]) + '</span>' })).join(''); }
  function forYouSec() {
    const l = forYouList(); if (!l.length) return '';
    return `<div class="sec" id="fysec"><div class="sec-h"><h2>为你推荐</h2><a class="btn-more fy-set" href="#/rec" title="推荐是怎么算的、怎么调">推荐设置</a><button class="btn-more" id="fymore">换一批</button></div><div class="capsules fy" id="fycaps">${forYouCaps(l)}</div></div>`;
  }
  function bindForYou() {
    const b = $('#fymore'); if (!b) return;
    b.onclick = () => {
      const box = $('#fycaps'); TS.buzz(8);
      box.classList.add('swap');
      setTimeout(() => { box.innerHTML = forYouCaps(forYouList()); box.classList.remove('swap'); }, 160);
    };
  }

  // ---------- 页面：搜索 ----------
  function pageSearch(params, preset) {
    const st = {
      q: params.get('q') || '', sort: params.get('sort') || '',
      c: (params.get('c') || '').split(',').filter(Boolean), tag: (params.get('tag') || '').split(',').filter(Boolean),
      min: +params.get('min') || 0, mine: params.get('mine') || '',
    };
    if (preset) Object.assign(st, preset);
    let shown = (restoring && hist.ex[hist.i]) || 50, result = [], counted = '';
    const keepShown = shown;
    const title = preset && preset.title;
    page.innerHTML = `<div class="crumb"><a href="#/">所有 Toy</a> &gt; ${title ? esc(title) : '搜索结果'}</div>
      <div class="srch"><div class="srch-main">
        <div class="srch-bar"><input id="sq" value="${esc(st.q)}" placeholder="输入搜索词或标签"><button class="btn-blue" id="sgo">搜索</button>
          <span style="font-size:12px;color:#8f98a0">排序依据</span><select id="ssort">
          ${[['rel', '相关度'], ['hot', '游玩人次'], ['new', '发布日期'], ['upd', '最近更新'], ['name', '名称']].map((o) => `<option value="${o[0]}">${o[1]}</option>`).join('')}</select></div>
        <div class="srch-count" id="scount"></div><div id="srows"></div><div class="loadmore" id="smore"></div>
      </div><div class="srch-side" id="sside"></div></div>`;
    $('#ssort').value = st.sort || (st.q ? 'rel' : 'hot');
    function side() {
      const opt = (on, attr, val, label, cnt) => `<div class="fopt${on ? ' on' : ''}" data-${attr}="${esc(val)}"><i></i>${esc(label)}${cnt != null ? `<em>${cnt}</em>` : ''}</div>`;
      const catCnt = {}; toys.forEach((t) => (catCnt[t.c] = (catCnt[t.c] || 0) + 1));
      const tagTop = Object.keys(tagCount).sort((a, b) => tagCount[b] - tagCount[a]);
      $('#sside').innerHTML = `
        <div class="fbox"><h4>按类别缩小范围</h4><div class="fb-c">${Object.keys(CATS).map((c) => opt(st.c.indexOf(c) >= 0, 'fc', c, CATS[c].n, catCnt[c] || 0)).join('')}</div></div>
        <div class="fbox"><h4>按标签缩小范围</h4><div class="fb-c">${tagTop.map((g) => opt(st.tag.indexOf(g) >= 0, 'ft', g, g, tagCount[g])).join('')}</div></div>
        <div class="fbox"><h4>按热度缩小范围</h4><div class="fb-c">${[[0, '不限'], [1000, '1000 次游玩以上'], [10000, '1 万次以上'], [100000, '10 万次以上'], [1000000, '100 万次以上']].map((o) => opt(st.min === o[0], 'fm', o[0], o[1])).join('')}</div></div>
        <div class="fbox"><h4>按您的偏好</h4><div class="fb-c">${opt(st.mine === 'fav', 'fy', 'fav', '只看收藏夹')}${opt(st.mine === 'hide', 'fy', 'hide', '隐藏玩过的')}</div></div>`;
      $('#sside').querySelectorAll('[data-fc]').forEach((e) => (e.onclick = () => { const v = e.dataset.fc; st.c = st.c.indexOf(v) >= 0 ? st.c.filter((x) => x !== v) : st.c.concat(v); run(); }));
      $('#sside').querySelectorAll('[data-ft]').forEach((e) => (e.onclick = () => { const v = e.dataset.ft; st.tag = st.tag.indexOf(v) >= 0 ? st.tag.filter((x) => x !== v) : st.tag.concat(v); run(); }));
      $('#sside').querySelectorAll('[data-fm]').forEach((e) => (e.onclick = () => { st.min = +e.dataset.fm; run(); }));
      $('#sside').querySelectorAll('[data-fy]').forEach((e) => (e.onclick = () => { st.mine = st.mine === e.dataset.fy ? '' : e.dataset.fy; run(); }));
    }
    function draw(from) {
      const rows = $('#srows');
      if (from) rows.insertAdjacentHTML('beforeend', result.slice(from, shown).map(srow).join(''));
      else rows.innerHTML = result.slice(0, shown).map(srow).join('') || '<div class="empty">没有符合条件的 Toy。换个词，或者去掉几个筛选试试。</div>';
      hist.ex[hist.i] = shown;
      $('#smore').innerHTML = result.length > shown ? `<button class="btn-blue" id="smorebtn">显示更多（还有 ${result.length - shown} 个）</button>` : '';
      const more = () => { const f = shown; shown += 50; draw(f); };
      if ($('#smorebtn')) {
        $('#smorebtn').onclick = more;
        // 滑到底自动接着加载（按钮留着当兜底）
        if (window.IntersectionObserver) {
          const io = new IntersectionObserver((es) => { if (es[0].isIntersecting && document.body.contains(es[0].target)) { io.disconnect(); more(); } }, { rootMargin: '600px 0px' });
          io.observe($('#smorebtn'));
        }
      }
    }
    function run() {
      st.q = $('#sq').value.trim(); st.sort = $('#ssort').value;
      result = preset && preset.list ? preset.list : search(st);
      shown = run.n++ ? 50 : keepShown;
      const bits = [];
      if (st.q) bits.push('“' + st.q + '”');
      st.c.forEach((c) => bits.push(catName(c))); st.tag.forEach((g) => bits.push(g));
      $('#scount').textContent = (title ? title + '：' : '') + result.length + ' 个结果' + (bits.length ? '，符合 ' + bits.join(' + ') : '');
      side(); draw();
      if (!preset) {
        if (st.q && st.q !== counted) { counted = st.q; ach('search', { q: st.q, n: result.length }); }
        if (st.c.length || st.tag.length) ach('filter', { c: st.c, tag: st.tag });
        const p = new URLSearchParams();
        if (st.q) p.set('q', st.q); if (st.sort) p.set('sort', st.sort); if (st.c.length) p.set('c', st.c.join(','));
        if (st.tag.length) p.set('tag', st.tag.join(',')); if (st.min) p.set('min', st.min); if (st.mine) p.set('mine', st.mine);
        history.replaceState(null, '', '#/search?' + p.toString()); if (hist.i >= 0) hist.stack[hist.i] = location.hash;
      }
    }
    run.n = 0;
    $('#sgo').onclick = run; $('#ssort').onchange = run;
    $('#sq').addEventListener('keydown', (e) => { if (e.key === 'Enter') run(); });
    run();
    if (preset && preset.list) { $('#ssort').parentNode.style.display = 'none'; $('#sside').style.display = 'none'; }
  }

  // ---------- 页面：Toy 详情 ----------
  function pageApp(id) {
    const t = byId[id];
    if (!t) { page.innerHTML = '<div class="empty">这个 Toy 不在目录里（可能已下架或改为私密）。</div>'; return; }
    const hh = heat(t.n), a = authors[t.m];
    const more = a.list.filter((x) => x !== t).sort((p, q) => q.n - p.n).slice(0, 4);
    const similar = toys.filter((x) => x !== t && x.c === t.c && x.m !== t.m && (t.tags.length ? x.tags.some((g) => t.tags.indexOf(g) >= 0) : true)).slice(0, 8);
    const rk = toys.filter((x) => x.c === t.c).indexOf(t) + 1;
    const fav = isFav(t.id), rc = TS.state.recent[t.id];
    ach('view', t.id);
    page.innerHTML = `<div class="crumb"><a href="#/search">所有 Toy</a> &gt; <a href="#/search?c=${t.c}">${catName(t.c)}</a> &gt; ${esc(t.t)}</div>
      <div class="app-head"><h1>${esc(t.t)}</h1></div>
      <div class="app-top"><div class="app-media"><div class="big bgi contain"><img id="abig" src="${esc(img(t.p, 1200, 676))}" alt=""></div>
        <div class="thumbs" id="athumbs"><div class="on bgi" data-src="${esc(img(t.p, 1200, 676))}"><img src="${esc(img(t.p, 232, 130))}" loading="lazy" alt=""></div>
        <div class="bgi contain" data-src="${esc(t.i)}"><img src="${esc(img(t.i, 130, 130))}" loading="lazy" alt=""></div></div></div>
        <div class="app-info"><div class="hdr bgi"><img src="${esc(img(t.p, 460, 215))}" loading="lazy" alt=""></div>
          <div class="desc">${esc(t.a)} 在 B 站 Toy 发布的${catName(t.c)}，点开即玩，不用下载。目前是第 ${t.v} 版，已经被玩了 ${t.n.toLocaleString()} 次。</div>
          <div class="ai-grid"><div class="ai-rows">
          <div class="irow"><span>全部热度：</span><span><b class="heat ${hh[1]}">${hh[0]}</b> <small style="color:#8f98a0">（${t.n.toLocaleString()} 次游玩）</small></span></div>
          <div class="irow"><span>类别排名：</span><span>${catName(t.c)} 第 ${rk} 名</span></div>
          <div class="irow"><span>发行日期：</span><span>${date(t.ct)}</span></div>
          <div class="irow"><span>最近更新：</span><span>${date(t.mt)}</span></div>
          <div class="irow"><span>开发者：</span><span><a href="#/dev/${t.m}">${esc(t.a)}</a></span></div>
          <div class="irow"><span>发行商：</span><span><b>哔哩哔哩 Toy</b></span></div>
          </div>
          <a class="install qk-rand" href="#/random" title="随机打开一个 Toy">${DICE}<span>随机</span></a>
          <div class="app-tags"><div class="lbl">该 Toy 的热门标签：</div>${tagsHtml(t, 'tag-blue')}</div>
          <button class="btn-green qk-play" data-play="${t.id}">开始游玩</button></div>
        </div></div>
      <div class="queue">
        <button class="btn-blue${fav ? ' on' : ''}" data-fav="${t.id}">${fav ? '✔ 已在收藏夹中' : '添加至您的收藏夹'}</button>
        <button class="btn-gray" data-share="${t.id}">分享</button>
        <a class="btn-gray" href="#/dev/${t.m}">关注开发者的更多作品</a>
        ${rc ? `<span style="margin-left:auto;align-self:center;font-size:12px;color:#8f98a0">您已游玩 ${rc.n} 次 · 上次 ${ago(rc.t)}</span>` : ''}
      </div>
      <div class="app-body"><div class="app-left">
        <div class="buybox"><h3>游玩《${esc(t.t)}》</h3><div class="bb-note">在 B 站 App 或浏览器里直接打开${TS.env.inToyHost ? '' : '（会新开一个页面）'}</div>
          <div class="bb-act"><span class="pr">免费</span><button class="btn-green" data-play="${t.id}">开始游玩</button></div></div>
        <div class="buybox"><h3>在窗口中游玩</h3><div class="bb-note">不离开 ToyToy，在当前页面里玩；部分 Toy 的登录、存档功能需要到 B 站打开</div>
          <div class="bb-act"><span class="pr">免费</span><button class="btn-green" data-playwin="${t.id}">窗口游玩</button></div></div>
        <div class="app-sec"><h2>关于这款 Toy</h2><p>《${esc(t.t)}》由 ${esc(t.a)} 制作，收录在 B 站 Toy 广场「${catName(t.c)}」分类。${t.tags.length ? '从标题看，它和「' + t.tags.join('」「') + '」有关。' : ''}Toy 是 B 站的网页互动内容，手机和电脑都能玩。</p></div>
        ${more.length ? `<div class="app-sec"><h2>${esc(t.a)} 的更多 Toy</h2><div class="capsules">${more.map((x) => capsule(x)).join('')}</div></div>` : ''}
        ${similar.length ? `<div class="app-sec"><h2>更多类似内容</h2><div class="capsules">${similar.map((x) => capsule(x)).join('')}</div></div>` : ''}
      </div><div class="app-right">
        <div class="rbox"><h5>开发者</h5><div class="dev" data-dev="${t.m}"><img src="${esc(img(t.f, 92, 92))}" alt=""><div><b>${esc(t.a)}</b><br><small style="color:#8f98a0">${a.list.length} 个 Toy · ${num(a.plays)} 次游玩</small></div></div>
          <div style="margin-top:10px"><button class="btn-gray" data-space="${t.m}">打开 B 站空间</button></div></div>
        <div class="rbox"><h5>Toy 信息</h5>
          <div class="irow"><span>类别</span><span><a href="#/search?c=${t.c}">${catName(t.c)}</a></span></div>
          <div class="irow"><span>版本</span><span>第 ${t.v} 版</span></div>
          <div class="irow"><span>平台</span><span>手机 · 平板 · 电脑浏览器</span></div>
          <div class="irow"><span>价格</span><span>免费</span></div></div>
        <div class="rbox"><h5>${catName(t.c)} · 热门</h5>${toys.filter((x) => x.c === t.c && x !== t).slice(0, 6).map((x) => `<a class="mini" href="#/app/${x.id}"><img src="${esc(img(x.p, 184, 86))}" loading="lazy" alt=""><div style="min-width:0"><b>${esc(x.t)}</b><small>${num(x.n)} 次游玩</small></div></a>`).join('')}</div>
      </div></div>`;
    $('#athumbs').querySelectorAll('div').forEach((d) => (d.onclick = () => {
      $('#athumbs').querySelectorAll('div').forEach((x) => x.classList.toggle('on', x === d));
      $('#abig').src = d.dataset.src;
    }));
  }

  // ---------- 页面：开发者 ----------
  function pageDev(mid) {
    const a = authors[mid];
    if (!a) { page.innerHTML = '<div class="empty">没有找到这位开发者。</div>'; return; }
    const list = a.list.slice().sort((p, q) => q.n - p.n);
    ach('dev', mid);
    page.innerHTML = `<div class="crumb"><a href="#/">所有 Toy</a> &gt; 开发者 &gt; ${esc(a.name)}</div>
      <div class="devhead"><img src="${esc(img(a.face, 192, 192))}" alt=""><div><h1>${esc(a.name)}</h1>
        <div class="stats"><div><b>${list.length}</b>个 Toy</div><div><b>${num(a.plays)}</b>总游玩</div><div><b>${num(list[0].n)}</b>最高单作</div></div>
        <div style="margin-top:10px"><button class="btn-blue" data-space="${a.mid}">打开 B 站空间</button></div></div></div>
      ${sec('全部作品', `<div class="capsules">${list.map((t) => capsule(t)).join('')}</div>`)}`;
  }

  // ---------- 页面：收藏夹（愿望单的样子） ----------
  function pageFav() {
    const list = favList();
    page.innerHTML = `<div class="crumb"><a href="#/">所有 Toy</a> &gt; 收藏夹</div>
      <div class="app-head"><h1>我的收藏夹 <small style="font-size:14px;color:#8f98a0">${list.length} 个</small></h1></div>
      ${list.length ? `<div class="fv-list">${list.map((t) => `<div class="fv-row" data-app="${t.id}"><div class="fv-img"><img src="${esc(img(t.p, 400, 225))}" loading="lazy" alt=""></div>
        <div class="fv-t"><b>${esc(t.t)}</b><small>${esc(t.a)} · ${catName(t.c)} · 收藏于 ${ago(TS.state.fav[t.id].t)}</small><div class="fv-tags">${tagsHtml(t)}</div></div>
        <div class="fv-act"><button class="btn-green" data-play="${t.id}">开始游玩</button><button class="btn-gray" data-fav="${t.id}" data-refresh="1">移除</button></div></div>`).join('')}</div>`
        : `<div class="empty">收藏夹还是空的。在 Toy 页面点「添加至您的收藏夹」，就会出现在这里。<br><br><a class="btn-blue" href="#/">去商店逛逛</a></div>`}`;
  }

  // ---------- 页面：库（排序 / 筛选 / 置顶；和 Gemini 4 Neon 讨论后定稿） ----------
  // 库 = 收藏 ∪ 玩过 ∪ 置顶。置顶存 TS.state.pin = { t, ids }（按顺序，最多 12 个，跟云存档走）；排序和筛选只存本机 TS.local.lib
  const LIB_SORTS = [['play', '最近游玩'], ['count', '游玩次数'], ['time', '游戏时间'], ['fav', '收藏时间'], ['upd', '最近更新'], ['name', '名称']];
  const LIB_SCOPES = [['all', '全部'], ['fav', '收藏'], ['played', '玩过'], ['upd', '有更新']];
  const PIN_MAX = 12;
  const libOpt = () => (TS.local.lib = Object.assign({ sort: 'play', scope: 'all', cats: [], tags: [], view: 'grid', q: '', panel: 0, order: 0 }, TS.local.lib || {}));
  const pins = () => { const p = TS.state.pin; return (p && Array.isArray(p.ids) ? p.ids : []).filter((id) => byId[id]); };
  const isPinned = (id) => pins().indexOf(id) >= 0;
  function setPins(ids) { TS.state.pin = { t: Date.now(), ids }; TS.save(); }
  function togglePin(id) {
    const l = pins();
    if (l.indexOf(id) >= 0) { setPins(l.filter((x) => x !== id)); TS.buzz(8); toast('已取消置顶'); return false; }
    if (l.length >= PIN_MAX) { toast('最多置顶 ' + PIN_MAX + ' 个，先取消一个吧'); TS.buzz([10, 40, 10]); return false; }
    setPins([id].concat(l)); TS.buzz([10, 30, 16]); toast('已置顶'); return true;
  }
  function movePin(id, d) { const l = pins(), i = l.indexOf(id), j = i + d; if (i < 0 || j < 0 || j >= l.length) return; [l[i], l[j]] = [l[j], l[i]]; setPins(l); TS.buzz(6); }
  // 有更新：玩过之后作者又更新了；没玩过的收藏，收藏之后 7 天内有更新
  function libUpdated(t) {
    const r = TS.state.recent[t.id];
    if (r) return t.mt * 1000 > r.t;
    const f = TS.state.fav[t.id];
    return !!(f && f.on && t.mt * 1000 > f.t && Date.now() / 1000 - t.mt < 7 * 86400);
  }
  function libAll() {
    const ids = {};
    Object.keys(TS.state.fav).forEach((id) => { if (isFav(id)) ids[id] = 1; });
    Object.keys(TS.state.recent).forEach((id) => (ids[id] = 1));
    pins().forEach((id) => (ids[id] = 1));
    return Object.keys(ids).map((id) => byId[id]).filter(Boolean);
  }
  const zh = typeof Intl !== 'undefined' && Intl.Collator ? new Intl.Collator('zh-Hans-CN-u-co-pinyin') : null;
  function libSort(list, sort) {
    const R = (t) => TS.state.recent[t.id], F = (t) => (isFav(t.id) ? TS.state.fav[t.id].t : 0);
    const key = {
      play: (t) => (R(t) ? R(t).t : F(t) / 10), count: (t) => (R(t) ? R(t).n : 0), time: (t) => (R(t) ? R(t).s || 0 : 0),
      fav: (t) => F(t), upd: (t) => t.mt || 0,
    }[sort];
    return list.slice().sort((a, b) => (sort === 'name' ? (zh ? zh.compare(a.t, b.t) : a.t.localeCompare(b.t)) : key(b) - key(a) || a.t.localeCompare(b.t)));
  }
  function libFilter(list, o) {
    const q = (o.q || '').trim().toLowerCase();
    return list.filter((t) => {
      if (o.scope === 'fav' && !isFav(t.id)) return false;
      if (o.scope === 'played' && !TS.state.recent[t.id]) return false;
      if (o.scope === 'upd' && !libUpdated(t)) return false;
      if (o.cats.length && o.cats.indexOf(t.c) < 0) return false;
      if (o.tags.length && !o.tags.some((g) => t.tags.indexOf(g) >= 0)) return false;
      if (q && t.s.indexOf(q) < 0) return false;
      return true;
    });
  }
  const PIN_IC = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10.2 1.5l4.3 4.3-1.4.5-2.6 2.6.2 3.3-1.2 1.2-2.6-2.6-3.6 3.7-.9-.9 3.7-3.6-2.6-2.6 1.2-1.2 3.3.2 2.6-2.6z" fill="currentColor"/></svg>';
  function pageLibrary(id) {
    document.body.classList.add('lib');
    const o = libOpt(), all = libAll(), pinIds = pins();
    const sel = id ? byId[id] : null;
    const filtered = libSort(libFilter(all, o), o.sort);
    const nFilter = o.cats.length + o.tags.length;
    const dirty = o.scope !== 'all' || nFilter || (o.q || '').trim();
    const pinList = pinIds.map((x) => byId[x]);
    const rest = filtered.filter((t) => pinIds.indexOf(t.id) < 0);
    const pinShown = pinList.filter((t) => filtered.indexOf(t) >= 0);
    const cnt = { all: all.length, fav: all.filter((t) => isFav(t.id)).length, played: all.filter((t) => TS.state.recent[t.id]).length, upd: all.filter(libUpdated).length };
    const dot = (t) => (libUpdated(t) ? '<i class="lb-dot" title="有更新"></i>' : '');
    const item = (t, pinned) => `<div class="ls-item${sel === t ? ' on' : ''}${pinned ? ' pinned' : ''}" data-lib="${t.id}"><img src="${esc(img(t.i, 32, 32))}" loading="lazy" alt=""><span>${esc(t.t)}</span>${dot(t)}
      ${pinned && o.order ? `<button class="lb-mv" data-pmove="${t.id}" data-d="-1" aria-label="上移">↑</button><button class="lb-mv" data-pmove="${t.id}" data-d="1" aria-label="下移">↓</button>` : ''}
      <button class="lb-pin${pinned ? ' on' : ''}" data-pin="${t.id}" title="${pinned ? '取消置顶' : '置顶'}">${PIN_IC}</button></div>`;
    // 侧栏：工具栏（搜索 / 排序 / 筛选）+ 范围胶囊 + 筛选面板 + 列表
    const catsIn = {}, tagsIn = {};
    all.forEach((t) => { catsIn[t.c] = (catsIn[t.c] || 0) + 1; t.tags.forEach((g) => (tagsIn[g] = (tagsIn[g] || 0) + 1)); });
    const panel = o.panel ? `<div class="lb-panel"><h5>类别</h5><div class="lb-chips">${Object.keys(CATS).filter((c) => catsIn[c]).map((c) => `<button data-lcat="${c}" class="${o.cats.indexOf(c) >= 0 ? 'on' : ''}">${catName(c)} <small>${catsIn[c]}</small></button>`).join('')}</div>
      ${Object.keys(tagsIn).length ? `<h5>标签</h5><div class="lb-chips">${Object.keys(tagsIn).sort((a, b) => tagsIn[b] - tagsIn[a]).map((g) => `<button data-ltag="${esc(g)}" class="${o.tags.indexOf(g) >= 0 ? 'on' : ''}">${esc(g)} <small>${tagsIn[g]}</small></button>`).join('')}</div>` : ''}
      <div class="lb-pfoot"><button class="rs-link sm" data-lact="reset"${nFilter ? '' : ' disabled'}>重置筛选</button><button class="btn-blue" data-lact="panel">查看 ${filtered.length} 个</button></div></div>` : '';
    const side = `<div class="lib-side"><div class="ls-home${sel ? '' : ' on'}" data-lib="">⌂ 主页<small>${all.length}</small></div>
      <div class="lb-tools"><input id="lsf" placeholder="按名称搜索" value="${esc(o.q || '')}" autocomplete="off">
        <label class="lb-sort" title="排序">⇅<select id="lbsort">${LIB_SORTS.map((x) => `<option value="${x[0]}"${o.sort === x[0] ? ' selected' : ''}>${x[1]}</option>`).join('')}</select><span>${LIB_SORTS.find((x) => x[0] === o.sort)[1]}</span></label>
        <button class="lb-fbtn${nFilter || o.panel ? ' on' : ''}" data-lact="panel">筛选${nFilter ? '<b>' + nFilter + '</b>' : ''}</button></div>
      <div class="lb-scopes">${LIB_SCOPES.map((x) => `<button data-scope="${x[0]}" class="${o.scope === x[0] ? 'on' : ''}">${x[1]}<small>${cnt[x[0]]}</small></button>`).join('')}
        <button class="lb-view" data-lact="view" title="切换海报 / 列表">${o.view === 'list' ? '海报' : '列表'}</button></div>
      ${panel}
      <div class="ls-list" id="lslist">
        ${pinShown.length ? `<div class="ls-group">已置顶（${pinList.length}/${PIN_MAX}）${pinList.length > 1 ? `<button class="rs-link sm" data-lact="order">${o.order ? '完成' : '调整顺序'}</button>` : ''}</div>${pinShown.map((t) => item(t, true)).join('')}` : ''}
        <div class="ls-group">我的 Toy（${rest.length}）</div>${rest.map((t) => item(t, false)).join('')}
        ${!filtered.length ? `<div class="lb-empty">${all.length ? '没有符合条件的 Toy' : '库里还是空的'}</div>` : ''}</div>
      <div class="ls-cloud" data-gate="cloud">${ICON.cloud}<span id="cloudst">${TS.follow.ok() ? esc(TS.cloud.status) : '关注作者后开启云存档'}</span></div></div>`;
    let main;
    if (sel) {
      const t = sel, r = TS.state.recent[t.id], a = authors[t.m], pn = isPinned(t.id);
      main = `<div class="lib-back"><a data-lib="">‹ 返回库</a></div><div class="lib-hero bgi"><img src="${esc(img(t.p, 1600, 680))}" alt=""><div class="lh-logo">${esc(t.t)}</div></div>
        <div class="lib-bar"><button class="btn-play" data-play="${t.id}">开始游戏</button>
          <div class="lib-stat">上次运行<b>${r ? ago(r.t) : '从未'}</b></div><div class="lib-stat">游玩次数<b>${r ? r.n + ' 次' : '—'}</b></div><div class="lib-stat">游戏时间<b>${r && r.s ? fmtTime(r.s) : '—'}</b></div>
          <div class="lib-stat">全站热度<b>${num(t.n)} 次</b></div>
          <div class="ic"><button class="btn-gray lb-pinbtn${pn ? ' on' : ''}" data-pin="${t.id}">${PIN_IC}${pn ? '已置顶' : '置顶'}</button><button class="btn-gray" data-playwin="${t.id}">窗口游玩</button><a class="btn-gray" href="#/app/${t.id}">商店页面</a><button class="btn-gray" data-fav="${t.id}" data-refresh="1">${isFav(t.id) ? '取消收藏' : '收藏'}</button></div></div>
        ${libUpdated(t) ? `<div class="lb-updnote"><i class="lb-dot"></i>${r ? '你上次玩过之后，作者更新了（' + date(t.mt) + '）' : '收藏之后作者更新了（' + date(t.mt) + '）'}</div>` : ''}
        <div class="lib-content"><div class="lc-l"><div class="lib-card"><h5>信息</h5><div class="irow"><span>开发者</span><span><a href="#/dev/${t.m}">${esc(t.a)}</a></span></div>
          <div class="irow"><span>类别</span><span>${catName(t.c)}</span></div><div class="irow"><span>最近更新</span><span>${date(t.mt)}</span></div><div class="irow"><span>版本</span><span>第 ${t.v} 版</span></div>
          <div style="margin-top:8px">${tagsHtml(t, 'tag-blue')}</div></div></div>
          <div class="lc-l"><div class="lib-card"><h5>同一作者</h5>${a.list.filter((x) => x !== t).slice(0, 5).map((x) => `<a class="mini" href="#/app/${x.id}"><img src="${esc(img(x.p, 184, 86))}" loading="lazy" alt=""><div style="min-width:0"><b>${esc(x.t)}</b><small>${num(x.n)} 次游玩</small></div></a>`).join('') || '<small style="color:#8b929a">暂无</small>'}</div></div></div>`;
    } else {
      const poster = (t, pinned) => `<div class="lg" data-lib="${t.id}"><div class="bgi"><img src="${esc(img(t.p, 300, 400))}" loading="lazy" alt="">${dot(t)}<button class="lb-pin lg-pin${pinned ? ' on' : ''}" data-pin="${t.id}" title="${pinned ? '取消置顶' : '置顶'}">${PIN_IC}</button></div><span>${esc(t.t)}</span></div>`;
      const count = dirty ? `匹配 <b>${filtered.length}</b> / ${all.length} 个 <button class="rs-link sm" data-lact="clear">清空筛选</button>` : `共 ${all.length} 个 Toy · ${cnt.fav} 收藏 · ${cnt.played} 玩过${cnt.upd ? ' · <span class="lb-updc"><i class="lb-dot"></i>' + cnt.upd + ' 个有更新</span>' : ''}`;
      if (!all.length) main = `<div class="lib-shelf"><h3>库里还是空的</h3><p style="color:#8b929a;margin-bottom:16px">玩过或收藏的 Toy 会自动收进这里，云存档帮你记住进度。</p><a class="btn-blue" href="#/">去商店逛逛</a></div>`
        + `<div class="lib-shelf"><h3>全站热门</h3><div class="lib-grid">${toys.slice(0, 12).map((t) => poster(t, false)).join('')}</div></div>`;
      else if (!filtered.length) main = `<div class="lib-shelf"><div class="lb-count">${count}</div><h3>${o.scope === 'upd' && !nFilter ? '暂时没有新更新' : '没有符合条件的 Toy'}</h3><p style="color:#8b929a;margin-bottom:16px">${o.scope === 'upd' && !nFilter ? '你库里的 Toy 目前都是最新版。' : '换个关键词，或放宽筛选条件试试。'}</p><button class="btn-blue" data-lact="clear">${o.scope === 'upd' && !nFilter ? '查看全部' : '重置筛选'}</button></div>`;
      else main = `<div class="lib-shelf"><div class="lb-count">${count}</div>
          ${pinShown.length ? `<h3>${PIN_IC}已置顶</h3><div class="lib-grid">${pinShown.map((t) => poster(t, true)).join('')}</div>` : ''}
          <h3>${dirty ? '筛选结果' : '我的 Toy'}<small>按${LIB_SORTS.find((x) => x[0] === o.sort)[1]}</small></h3><div class="lib-grid">${rest.map((t) => poster(t, false)).join('')}</div></div>`;
    }
    page.innerHTML = `<div class="library${o.view === 'list' ? ' v-list' : ''}${sel ? ' v-sel' : ''}">${side}<div class="lib-main">${main}</div></div>`;
    bindLibrary(id);
  }
  function bindLibrary(id) {
    const root = page.querySelector('.library'), o = libOpt();
    const redraw = () => { const y = window.scrollY; pageLibrary(id); window.scrollTo(0, y); };
    const q = $('#lsf');
    let qt = 0;
    q.oninput = () => { clearTimeout(qt); qt = setTimeout(() => { o.q = q.value; TS.saveLocal(); const pos = q.selectionStart; redraw(); const n = $('#lsf'); n.focus(); n.setSelectionRange(pos, pos); }, 160); };
    $('#lbsort').onchange = (e) => { o.sort = e.target.value; TS.saveLocal(); TS.buzz(6); ach('lib', { sort: o.sort }); redraw(); };
    root.addEventListener('click', (e) => {
      const b = e.target.closest('[data-pin],[data-pmove],[data-scope],[data-lcat],[data-ltag],[data-lact]'); if (!b) return;
      e.preventDefault(); e.stopPropagation(); // 别让外层 data-lib 跳页
      const d = b.dataset;
      if (d.pin) togglePin(d.pin);
      else if (d.pmove) { movePin(d.pmove, +d.d); ach('lib', { order: 1 }); }
      else if (d.scope) { o.scope = d.scope; TS.buzz(6); }
      else if (d.lcat) { o.cats = o.cats.indexOf(d.lcat) >= 0 ? o.cats.filter((x) => x !== d.lcat) : o.cats.concat(d.lcat); TS.buzz(6); ach('lib', { filter: 1 }); }
      else if (d.ltag) { o.tags = o.tags.indexOf(d.ltag) >= 0 ? o.tags.filter((x) => x !== d.ltag) : o.tags.concat(d.ltag); TS.buzz(6); ach('lib', { filter: 1 }); }
      else if (d.lact === 'panel') o.panel = o.panel ? 0 : 1;
      else if (d.lact === 'reset') { o.cats = []; o.tags = []; }
      else if (d.lact === 'clear') { o.cats = []; o.tags = []; o.scope = 'all'; o.q = ''; }
      else if (d.lact === 'view') { o.view = o.view === 'list' ? 'grid' : 'list'; ach('lib', { view: o.view }); }
      else if (d.lact === 'order') o.order = o.order ? 0 : 1;
      TS.saveLocal(); redraw();
    });
  }

  // ---------- 页面：关于 ----------
  function pageAbout() {
    page.innerHTML = `<div class="about"><h1>关于 ToyToy</h1>
      <p>ToyToy 是给 B 站 Toy 做的「游戏商店」：把 Toy 广场里所有公开的 Toy 收进一个可以搜索、筛选、收藏的目录，玩过的会进「库」，云存档帮你在手机和电脑之间同步。</p>
      <p>目录收录 ${toys.length.toLocaleString()} 个 Toy、${Object.keys(authors).length.toLocaleString()} 位作者，数据更新于 ${esc(CAT.fetched)}。游玩人次、分类、封面都来自 Toy 广场；标签是从标题里认出来的关键词。</p>
      <p>每个 Toy 都归它的作者所有。点「开始游玩」会打开 B 站上的原 Toy。</p>
      <p style="color:#8f98a0">云存档：<span id="cloudst">${TS.follow.ok() ? esc(TS.cloud.status) : '关注作者后开启'}</span>　<a class="btn-more" data-gate="cloud">云存档</a>　<a class="btn-more" data-login>登录页</a></p>
</div>`;
  }

  // ---------- 关注门禁 ----------
  const ICON = {
    cloud: '<svg viewBox="0 0 24 24"><path d="M7 18h10a4 4 0 0 0 .6-7.96A6 6 0 0 0 6.1 9.2 4.5 4.5 0 0 0 7 18z" fill="currentColor"/></svg>',
    rank: '<svg viewBox="0 0 24 24"><path d="M4 20h4v-8H4zm6 0h4V4h-4zm6 0h4v-12h-4z" fill="currentColor"/></svg>',
    queue: '<svg viewBox="0 0 24 24"><path d="M3 6h12v12H3zM17 8h2v8h-2zm3 2h1v4h-1z" fill="currentColor"/></svg>',
  };
  const PERKS = [
    ['cloud', '云存档', '收藏夹、游玩记录、游戏时间在手机和电脑之间同步'],
    ['rank', '排行榜', '成就数、玩过的 Toy 等 5 个榜单，和全站玩家比一比'],
    ['queue', '探索队列', '每次挑 12 个你可能喜欢的 Toy，一个个翻着看'],
  ];
  const FEAT_NAME = { cloud: '云存档', rank: '排行榜', queue: '探索队列' };
  const perksHtml = (hi) => PERKS.map((p) => `<li class="${p[0] === hi ? 'hi' : ''}"><span class="pi">${ICON[p[0]]}</span><div><b>${p[1]}</b><small>${p[2]}</small></div></li>`).join('');
  function authorCard() {
    const a = authors[MY], fa = TS.follow.author;
    const face = (fa && (fa.avatar || fa.face)) || (a && a.face) || '';
    const name = (fa && (fa.nickname || fa.name)) || (a && a.name) || '作者';
    const n = a ? a.list.length : 0;
    return `<img src="${esc(img(face, 128, 128))}" alt=""><div><b>${esc(name)}</b><small>ToyToy 作者 · ${n} 个 Toy</small></div>`;
  }
  function followMsg(st) {
    return {
      yes: '✔ 已关注，全部功能已解锁', no: '还没检测到关注。关注后回到这里会自动解锁。',
      unsupported: '要在 B 站 App 或 B 站网页里打开 ToyToy，才能检测关注。', unauthorized: '需要先同意 B 站的数据授权，才能检测关注。',
      error: '暂时查不到关注状态，稍后再试。', unknown: '',
    }[st] || '';
  }
  let gateFor = null, gatePoll = 0;
  // 需要关注的功能：已关注返回 true；没关注弹提示并返回 false
  function need(k) {
    if (TS.follow.ok()) return true;
    openGate(k); return false;
  }
  function openGate(k) {
    gateFor = k;
    $('#gatetitle').textContent = '关注作者，解锁' + (FEAT_NAME[k] || '完整功能');
    $('#gateauthor').innerHTML = authorCard();
    $('#gateperks').innerHTML = perksHtml(k);
    $('#gatemsg').textContent = TS.follow.status === 'unsupported' ? followMsg('unsupported') : '';
    $('#gate').hidden = false;
    TS.follow.authorProfile().then(() => { if (!$('#gate').hidden) $('#gateauthor').innerHTML = authorCard(); });
    clearInterval(gatePoll); gatePoll = setInterval(() => { if (!document.hidden) TS.follow.check(false); }, 12000);
  }
  function closeGate() { $('#gate').hidden = true; clearInterval(gatePoll); }
  $('#gatex').onclick = closeGate; $('#gatelater').onclick = closeGate;
  $('#gate').onclick = (e) => { if (e.target.id === 'gate') closeGate(); };
  $('#gatefollow').onclick = () => { TS.openSpace(MY); $('#gatemsg').textContent = '关注完回到 ToyToy，会自动检测。'; };
  $('#gatecheck').onclick = async () => {
    $('#gatemsg').textContent = '正在检测…';
    const st = await TS.follow.check(true);
    $('#gatemsg').textContent = followMsg(st);
  };
  TS.on('follow', () => {
    updateChrome();
    if (TS.follow.ok() && !$('#gate').hidden) {
      $('#gatemsg').textContent = followMsg('yes');
      setTimeout(() => { closeGate(); toast('已解锁云存档、排行榜、探索队列'); if (/^#\/(queue|rank)/.test(location.hash)) route(); }, 900);
    }
    if (!$('#login').hidden) { drawLogin(); if (supportDone() && !$('#slStep2').hidden) setTimeout(() => { if (!$('#login').hidden) enterStore('谢谢支持，全部功能已解锁'); }, 1000); }
  });

  // 锁住的页面：照样给看个样子，按钮引导关注
  function lockedPage(k, title) {
    page.innerHTML = `<div class="locked"><div class="lk-icon">${ICON[k]}</div><h1>${title}</h1>
      <p>${esc(PERKS.find((p) => p[0] === k)[2])}。关注 ToyToy 的作者后即可使用。</p>
      <button class="btn-signin" data-gate="${k}">解锁${FEAT_NAME[k]}</button><p style="margin-top:14px"><a class="btn-more" href="#/">回到商店</a></p></div>`;
    openGate(k);
  }

  
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const UP_FALLBACK = () => (authors[MY] ? { nickname: authors[MY].name, avatar: authors[MY].face } : { nickname: '作者', avatar: '' });
  function drawLogin() {
    const u = TS.follow.user;
    $('#slAcct').innerHTML = u
      ? `<img src="${esc(u.avatar)}" alt=""><div><b>${esc(u.nickname)}</b><small>哔哩哔哩账号</small></div>`
      : `<span class="sl-ph"></span><div><b>哔哩哔哩账号</b><small>${TS.env.inToyHost ? '使用当前登录的 B 站账号' : '在 B 站里打开时会显示你的账号'}</small></div>`;
    drawSupport();
  }
  function drawSupport() {
    const fa = TS.follow.author, fb = UP_FALLBACK();
    const name = (fa && (fa.nickname || fa.name)) || fb.nickname, av = (fa && (fa.avatar || fa.face)) || fb.avatar;
    const n = authors[MY] ? authors[MY].list.length : 0;
    $('#slUp').innerHTML = `<img src="${esc(img(av, 128, 128))}" alt=""><b class="sl-up-name">${esc(name)}</b><span class="sl-tag">作者</span>`;
    const ok = TS.follow.ok(), vd = TS.ach.vid(), all = supportDone();
    const rows = [
      ['follow', '关注作者', '解锁云存档、排行榜、探索队列', ok, '去关注'],
      ['like', '给视频点赞', '解锁成就「点赞之交」', vd.liked, '去点赞'],
      ['coin', '给视频投币', '解锁成就「一枚硬币」', vd.coin, '去投币'],
      ['fav', '收藏视频', '解锁成就「珍藏」', vd.fav, '去收藏'],
    ];
    $('#slTasks').innerHTML = rows.map((r) => `<div class="st-row${r[3] ? ' done' : ''}"><span class="st-ck">${r[3] ? CK : ''}</span><div class="st-tx"><b>${r[1]}</b><small>${r[2]}</small></div>${r[3] ? '<em>已完成</em>' : `<button class="btn-blue" data-sup="${r[0]}">${r[4]}</button>`}</div>`).join('')
      + (all ? '' : '<div class="st-foot">三项都做完，还会额外解锁成就「一键三连」</div>');
    $('#slTasks').querySelectorAll('[data-sup]').forEach((b) => (b.onclick = () => {
      if (b.dataset.sup === 'follow') TS.openSpace(MY); else TS.openVideo(TS.VIDEO_BV);
      setStatus('做完回到 ToyToy，会自动检测', '');
    }));
    $('#lgperks').innerHTML = perksHtml();
    $('#lgperks').classList.toggle('unlocked', ok);
    const v = $('#slVerify');
    // 主按钮是蓝色「验证支持」（关注效率最高），旁边两个文字链接：打开作者主页、暂时不支持
    if (all) {
      setStatus('全部完成，谢谢你的支持！', 'ok');
      v.innerHTML = CK + '进入商店'; v.classList.add('done');
      $('#slOpen').hidden = true; $('#slSkip').hidden = true;
      $('#slNote').textContent = '支持已生效，全部功能已解锁。';
    } else {
      v.textContent = '验证支持'; v.classList.remove('done');
      $('#slOpen').hidden = ok; $('#slSkip').hidden = false;
      $('#slSkip').textContent = ok ? '进入商店' : '暂时不支持';
      if (ok) setStatus('已关注作者，全部功能已解锁', 'ok');
    }
  }
  const CK = '<svg class="ck" viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10.5l4 4 8-9" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const supportDone = () => { const vd = TS.ach.vid(); return TS.follow.ok() && !!(vd.liked && vd.coin && vd.fav); };
  function setStatus(t, cls) { const el = $('#slStatus'); el.textContent = t; el.className = 'sl-status' + (cls ? ' ' + cls : ''); }
  function showStep(n) {
    $('#slStep1').hidden = n !== 1; $('#slStep2').hidden = n !== 2; $('#slStep3').hidden = n !== 3;
    if (n === 2) { drawSupport(); startSupportWatch(); }
  }
  function showLogin() {
    $('#login').hidden = false; document.body.classList.add('noscroll');
    showStep(1); drawLogin();
    TS.follow.authorProfile().then(() => { if (!$('#login').hidden) drawLogin(); });
  }
  let supWatch = 0;
  function startSupportWatch() {
    clearInterval(supWatch);
    supWatch = setInterval(() => {
      if (document.hidden || $('#slStep2').hidden) return;
      if (!TS.follow.ok()) TS.follow.check(false);
      if (!supportDone()) TS.ach.vidCheck(false);
    }, 6000);
  }
  // 登录流程走完：第三步「你想去哪儿」——商店 / ToyDB
  let goMsg = '';
  function enterStore(msg) {
    clearInterval(supWatch);
    goMsg = msg || '';
    $('#login').hidden = false; document.body.classList.add('noscroll');
    showStep(3);
  }
  $('#goStore').onclick = () => { closeLogin(goMsg); go(/^#\/db/.test(location.hash) ? '#/' : location.hash || '#/'); };
  $('#goDB').onclick = () => { closeLogin(goMsg); go(/^#\/db/.test(location.hash) ? location.hash : '#/db'); };
  function closeLogin(msg) {
    clearInterval(supWatch);
    $('#login').classList.add('out');
    setTimeout(() => { $('#login').hidden = true; $('#login').classList.remove('out'); document.body.classList.remove('noscroll'); }, 300);
    if (msg) toast(msg);
    updateChrome();
  }
  $('#lgskip').onclick = () => { enterStore(); ach('guest'); };
  // 成就页等处再打开「支持作者」
  TS.showSupport = () => {
    $('#login').hidden = false; document.body.classList.add('noscroll');
    showStep(2); drawLogin();
    TS.follow.authorProfile().then(() => { if (!$('#login').hidden) drawLogin(); });
    TS.ach.vidCheck(false);
  };
  TS.on('vid', () => { if (!$('#login').hidden) drawLogin(); });
  // 第一步「登录」：拟真的登录过程（按钮转圈 + 几步状态），期间真的去查关注、开云存档
  $('#lgbtn').onclick = async () => {
    const btn = $('#lgbtn'); if (btn.disabled) return;
    btn.disabled = true; btn.classList.add('busy'); $('#lgmsg').textContent = '';
    $('#slProg').hidden = false;
    const steps = ['正在验证哔哩哔哩账号…', '正在连接 ToyToy 网络…', '正在同步你的库与收藏…', '登录成功'];
    const work = TS.env.inToyHost ? Promise.race([Promise.all([TS.follow.check(false), TS.ach.vidCheck(false)]), wait(5000)]) : wait(0);
    for (let i = 0; i < steps.length; i++) {
      $('#slProgTxt').textContent = steps[i];
      await (i === steps.length - 1 ? work.then(() => wait(250)) : wait(520));
    }
    TS.local.loggedIn = true; TS.saveLocal();
    btn.disabled = false; btn.classList.remove('busy'); $('#slProg').hidden = true;
    if (supportDone()) { enterStore('欢迎回来' + (TS.follow.user ? '，' + TS.follow.user.nickname : '') + '，全部功能已解锁'); return; }
    showStep(2);
  };
  // 第二步「支持作者」：关注 + 视频点赞 / 投币 / 收藏
  $('#slVerify').onclick = async () => {
    if (supportDone()) return enterStore('谢谢支持，全部功能已解锁');
    const v = $('#slVerify'); v.disabled = true; setStatus('正在验证…', 'busy');
    const st = await TS.follow.check(true);
    const vd = await TS.ach.vidCheck(true);
    v.disabled = false;
    drawSupport();
    if (supportDone()) { setTimeout(() => enterStore('谢谢支持，全部功能已解锁'), 800); return; }
    const miss = [['liked', '点赞'], ['coin', '投币'], ['fav', '收藏']].filter((x) => !vd[x[0]]).map((x) => x[1]);
    if (st !== 'yes') setStatus(st === 'no' ? '还没有检测到关注作者' : followMsg(st), 'bad');
    else if (vd.st && vd.st !== 'ok') setStatus('已关注作者。视频的点赞、投币、收藏要在 B 站 App 里才能检测', 'ok');
    else setStatus('已关注作者。视频还差：' + miss.join('、'), 'ok');
  };
  $('#slOpen').onclick = () => { TS.openSpace(MY); setStatus('关注完回到这里，会自动检测', ''); };
  $('#slSkip').onclick = () => enterStore();

  // 开机：黑底加载动画期间向 B 站要授权（和 Windows 10 复刻一样，玩家在看开机动画，不觉得被打断）
  async function bootLogin() {
    const minBoot = wait(800);
    if (TS.env.inToyHost) {
      await Promise.race([TS.follow.profile(), wait(90000)]); // 首次会弹 B 站授权框；已授权的静默返回
      await Promise.race([TS.follow.check(false), wait(5000)]);
    }
    await minBoot;
    
    if (TS.local.loggedIn && TS.follow.ok()) {
      enterStore('欢迎回来' + (TS.follow.user ? '，' + TS.follow.user.nickname : ''));
      $('#loading').classList.add('out');
      updateChrome();
      return;
    }
    showLogin();
    $('#loading').classList.add('out');
  }

  // ---------- 探索队列 ----------
  const Q_LEN = 12;
  function prefTags() {
    if (TS.pick) { const w = {}, p = TS.pick.pref().w; for (const g in p) if (p[g] > 0) w[g] = p[g]; return w; } // 抽卡时挑过的也算进去
    const w = {};
    recentList().slice(0, 40).concat(favList().slice(0, 40)).forEach((t) => t.tags.forEach((g) => (w[g] = (w[g] || 0) + 1)));
    return w;
  }
  function buildQueue() {
    const st = TS.state, w = prefTags(), hasPref = Object.keys(w).length > 0, nowS = Date.now() / 1000;
    const cand = toys.filter((t) => t.n >= 300 && !st.recent[t.id] && !isFav(t.id) && !st.ign[t.id] && !st.seen[t.id] && !(TS.pick && TS.pick.banned(t))); // 推荐设置里「不想看」的也不进队列
    const scored = cand.map((t) => {
      let best = '', bw = 0, tw = 0;
      t.tags.forEach((g) => { tw += w[g] || 0; if ((w[g] || 0) > bw) { bw = w[g]; best = g; } });
      const isNew = nowS - t.ct < 30 * 86400;
      const s = Math.log10(t.n + 10) * 1.1 + (hasPref ? Math.min(tw, 6) * 0.8 : 0) + (isNew ? 1.2 : 0) + Math.random() * 2.4;
      const why = best ? '与您玩过的「' + best + '」类 Toy 相似' : isNew ? '新上架，正在变热' : t.n >= 1e5 ? '全站热门' : '玩家们正在玩';
      return [t, s, why];
    }).sort((a, b) => b[1] - a[1]);
    const ids = [], why = {}, perAuthor = {};
    for (const x of scored) {
      if (ids.length >= Q_LEN) break;
      if ((perAuthor[x[0].m] = (perAuthor[x[0].m] || 0) + 1) > 2) continue; // 同一作者最多 2 个
      ids.push(x[0].id); why[x[0].id] = x[2];
    }
    TS.local.queue = { ids, why, i: 0 }; TS.saveLocal();
    return TS.local.queue;
  }
  
  // 最左边那张淡进渐变里，新的从右边滑进来（每 2.5 秒挪一格，悬停加速）
  function queueTeaser() {
    const q = TS.local.queue && TS.local.queue.i < TS.local.queue.ids.length ? TS.local.queue : null;
    let ids = q ? q.ids.slice(q.i) : [];
    if (ids.length < 8) ids = ids.concat(toys.filter((t) => t.n > 5e4 && !TS.state.recent[t.id] && ids.indexOf(t.id) < 0).slice(0, 40).sort(() => Math.random() - 0.5).map((t) => t.id)).slice(0, 8);
    const peek = ids.slice(0, 8).map((id) => byId[id]).filter(Boolean);
    const lock = TS.follow.ok() ? '' : '<span class="qt-lock">关注作者解锁</span>';
    return `<div class="sec qb-sec"><a class="qbanner" href="#/queue" id="qbanner">
      <div class="qb-stage">${peek.map((t, i) => `<div class="qb-c" data-k="${i}"><img src="${esc(img(t.p, 460, 260))}" loading="lazy" alt=""></div>`).join('')}</div>
      <div class="qb-txt"><b>${q ? '继续浏览您的探索队列' : '浏览您的探索队列'}</b><small>${q ? '还剩 ' + (q.ids.length - q.i) + ' 个，点击接着看' : '点击打开热门、新上架和为你挑选的 Toy 队列'}</small>${lock}</div></a></div>`;
  }
  // 传送带：每张卡按「槽位」摆放；槽位 0 最左（淡出），1、2、3 依次往右、越来越近，4 以后藏在右边外面
  function startQueueBanner() {
    const box = $('#qbanner'); if (!box) return;
    const cards = [...box.querySelectorAll('.qb-c')], n = cards.length; if (n < 2) return;
    let off = 0;
    const place = (instantK) => cards.forEach((c, i) => {
      const slot = (i - off + n * 10) % n;
      if (i === instantK) { c.style.transition = 'none'; c.dataset.s = slot; void c.offsetWidth; c.style.transition = ''; }
      else c.dataset.s = slot;
    });
    place(-1);
    if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
    let fast = false, last = performance.now(), acc = 0;
    box.addEventListener('pointerenter', () => (fast = true));
    box.addEventListener('pointerleave', () => (fast = false));
    const tick = (now) => {
      if (!box.isConnected) return; // 离开首页就停
      const dt = now - last; last = now;
      if (!document.hidden) acc += dt * (fast ? 2.2 : 1);
      if (acc >= 2500) {
        acc = 0; off = (off + 1) % n;
        const wrapped = cards.findIndex((c, i) => (i - off + n * 10) % n === n - 1); // 从最左绕回最右的那张：瞬移，不要从屏幕上飞过去
        place(wrapped);
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
  function pageQueue(fresh) {
    if (!TS.follow.ok()) return lockedPage('queue', '探索队列');
    let q = TS.local.queue;
    if (fresh || !q || !q.ids.length || q.i > q.ids.length) q = buildQueue();
    if (!q.ids.length) { page.innerHTML = '<div class="empty">你已经看遍了目录里的 Toy！等目录更新后再来。</div>'; return; }
    if (q.i >= q.ids.length) return queueEnd(q);
    const t = byId[q.ids[q.i]];
    if (!t) { q.i++; TS.saveLocal(); return pageQueue(); }
    if (!TS.state.seen[t.id]) { TS.state.seen[t.id] = Date.now(); TS.state.st.qv = (TS.state.st.qv || 0) + 1; TS.save(); }
    const hh = heat(t.n), fav = isFav(t.id);
    page.innerHTML = `<div class="crumb"><a href="#/">所有 Toy</a> &gt; 探索队列</div>
      <div class="q-head"><h1>您的探索队列</h1><div class="q-prog"><span>第 ${q.i + 1} / ${q.ids.length} 个</span><div class="q-bar"><i style="width:${((q.i + 1) / q.ids.length) * 100}%"></i></div></div></div>
      <div class="q-card">
        <a class="q-media bgi" href="#/app/${t.id}"><img src="${esc(img(t.p, 1200, 900))}" alt=""></a>
        <div class="q-info"><h2><a href="#/app/${t.id}">${esc(t.t)}</a></h2>
          <div class="q-why"><b>推荐原因</b>${esc(q.why[t.id] || '你可能会喜欢')}</div>
          <div class="irow"><span>全部热度：</span><span><b class="heat ${hh[1]}">${hh[0]}</b> <small style="color:#8f98a0">（${t.n.toLocaleString()} 次游玩）</small></span></div>
          <div class="irow"><span>发行日期：</span><span>${date(t.ct)}</span></div>
          <div class="irow"><span>开发者：</span><span><a href="#/dev/${t.m}">${esc(t.a)}</a></span></div>
          <div class="feat-tags" style="margin-top:10px">${tagsHtml(t, 'tag-blue')}</div>
          <div class="q-play"><span class="price">免费</span><button class="btn-green" data-play="${t.id}">开始游玩</button><button class="btn-gray" data-playwin="${t.id}">窗口游玩</button></div>
        </div>
      </div>
      <div class="q-actions">
        <button class="btn-blue${fav ? ' on' : ''}" data-fav="${t.id}">${fav ? '✔ 已在收藏夹中' : '添加至您的收藏夹'}</button>
        <button class="btn-gray" id="qign">不感兴趣</button>
        <button class="q-next" id="qnext"><span>下一个</span><small>${q.i + 1 < q.ids.length ? esc(byId[q.ids[q.i + 1]] ? byId[q.ids[q.i + 1]].t : '') : '完成队列'}</small><i></i></button>
      </div>`;
    // 换下一个不回顶部：保持滚动位置，再把刚点的按钮对回手指下（标题长短不同也不跳），连刷不断节奏
    const next = (sel) => {
      const b = $(sel), top = b ? b.getBoundingClientRect().top : null, y = window.scrollY;
      q.i++; TS.saveLocal(); pageQueue();
      if (q.i >= q.ids.length) { window.scrollTo(0, 0); return; } // 队列完了：结束页从头看
      window.scrollTo(0, y);
      const nb = $(sel);
      if (top != null && nb) window.scrollBy(0, nb.getBoundingClientRect().top - top);
    };
    $('#qnext').onclick = () => next('#qnext');
    $('#qign').onclick = () => { TS.state.ign[t.id] = Date.now(); q.ig = (q.ig || 0) + 1; TS.save(); toast('不会再推荐《' + t.t + '》'); next('#qign'); };
  }
  function queueEnd(q) {
    if (!q.done) {
      q.done = 1; TS.state.st.qd = (TS.state.st.qd || 0) + 1; TS.save(); TS.saveLocal();
      ach('qend', { n: q.ids.length, ign: q.ig || 0, fav: q.ids.filter(isFav).length });
    }
    const list = q.ids.map((id) => byId[id]).filter(Boolean);
    page.innerHTML = `<div class="crumb"><a href="#/">所有 Toy</a> &gt; 探索队列</div>
      <div class="q-end"><h1>您已经浏览完了您的队列！</h1><p>一共看过 ${TS.state.st.qv || 0} 个 Toy，完成 ${TS.state.st.qd || 0} 次队列。喜欢的可以在下面直接收藏或开玩。</p>
        <div class="q-end-btns"><button class="btn-signin" id="qagain">开始另一个队列</button><a class="btn-blue" href="#/">回到商店</a></div></div>
      ${sec('本次队列', `<div class="capsules">${list.map((t) => capsule(t, { badge: isFav(t.id) ? '★ 已收藏' : TS.state.ign[t.id] ? '不感兴趣' : num(t.n) + ' 玩过' })).join('')}</div>`)}`;
    $('#qagain').onclick = () => pageQueue(true);
  }

  // ---------- 排行榜 ----------
  let rankBoard = 1, rankPeriod = 'all';
  async function pageRank() {
    if (!TS.follow.ok()) return lockedPage('rank', '排行榜');
    const R = TS.rank, bd = R.boards.find((b) => b.b === rankBoard);
    const my = bd.val(TS.state);
    ach('rank', rankBoard);
    page.innerHTML = `<div class="crumb"><a href="#/">所有 Toy</a> &gt; 排行榜</div>
      <div class="app-head"><h1>排行榜</h1></div>
      <div class="rk-tabs">${R.boards.map((b) => `<button data-rb="${b.b}" class="${b.b === rankBoard ? 'on' : ''}">${b.name}</button>`).join('')}</div>
      <div class="rk-body"><div class="rk-list"><div class="rk-per">${[['all', '总榜'], ['month', '本月'], ['week', '本周'], ['day', '今日']].map((p) => `<button data-rp="${p[0]}" class="${p[0] === rankPeriod ? 'on' : ''}">${p[1]}</button>`).join('')}</div>
        <div id="rkrows"><div class="empty">正在读取排行榜…</div></div></div>
        <div class="rk-side"><div class="rbox"><h5>我的${bd.name}</h5><div class="rk-my"><b>${bd.fmt(my)}</b><span id="rkmine">${TS.env.inToyHost ? '名次读取中…' : ''}</span></div></div>
          <div class="rbox"><h5>我的统计</h5>${R.boards.map((b) => `<div class="irow"><span>${b.name}</span><span>${b.fmt(b.val(TS.state))}</span></div>`).join('')}
          <div class="irow"><span>完成队列</span><span>${TS.state.st.qd || 0} 次</span></div></div>
          <div class="rbox" style="color:#8f98a0">成就数 = 你在 ToyToy 解锁的成就个数，在顶栏「成就」里查看。成绩每隔一会儿自动提交。</div></div></div>`;
    page.querySelectorAll('[data-rb]').forEach((b) => (b.onclick = () => { rankBoard = +b.dataset.rb; pageRank(); }));
    page.querySelectorAll('[data-rp]').forEach((b) => (b.onclick = () => { rankPeriod = b.dataset.rp; pageRank(); }));
    if (TS.env.demoRank) return demoRank(bd);
    if (!TS.env.inToyHost) { $('#rkrows').innerHTML = '<div class="empty">排行榜要在 B 站里打开 ToyToy 才能读取。上面是你在本机的成绩。</div>'; return; }
    R.flush();
    const b0 = rankBoard, p0 = rankPeriod;
    const [list, mine] = await Promise.allSettled([R.list(b0, p0), R.mine(b0, p0)]);
    if (b0 !== rankBoard || p0 !== rankPeriod || !$('#rkrows')) return;
    const rows = list.status === 'fulfilled' && list.value ? list.value.filter((r) => !bd.legacyBelow || r.score >= bd.legacyBelow) : [];
    if (rows.length) {
      $('#rkrows').innerHTML = rows.map((r) => `<div class="rk-row r${r.rank <= 3 ? r.rank : ''}"><span class="rk-n">${r.rank}</span><img src="${esc(r.avatar)}" alt="" loading="lazy"><span class="rk-name">${esc(r.nickname)}</span><span class="rk-s">${bd.fmt(r.score)}</span></div>`).join('');
    } else $('#rkrows').innerHTML = `<div class="empty">${list.status === 'fulfilled' ? '还没有人上榜，快去当第一名！' : '排行榜暂时读不到，稍后再试。'}</div>`;
    if ($('#rkmine')) $('#rkmine').textContent = mine.status === 'fulfilled' && mine.value && mine.value.ranked && !(bd.legacyBelow && mine.value.score < bd.legacyBelow) ? '第 ' + mine.value.rank + ' 名' : '暂未上榜';
  }

  // 录演示视频用：编造的示例榜单（只在本地 ?demorank=1 时出现）
  function demoRank(bd) {
    const names = ['方块收藏家', '随机小王子', '一直点随机', '今天也在找好玩的', '摸鱼专业户', '玩具铺常客', '刷到停不下来', '周末通宵党', '探索队列狂人', '收藏夹爆满', '小跳蛙粉丝', '钓鱼佬本佬', '点开即玩', '在线摸鱼中', '新游雷达', '老玩家阿七', '晚安再玩一个', '三连侠', '宝藏猎人', '手速很快'];
    const base = { 1: 78000, 2: 420, 3: 360, 4: 120, 5: 60 }[bd.b], per = { all: 1, month: 0.55, week: 0.22, day: 0.06 }[rankPeriod];
    const cols = ['#b05cff', '#ff9a2e', '#5cd23c', '#2ad4ff', '#ff5c7a', '#ffd23c'];
    const rows = names.map((n, i) => ({ rank: i + 1, nickname: n, score: Math.max(1, Math.round(base * per * Math.pow(0.86, i) * (1 + ((i * 37) % 7) / 50))) }));
    $('#rkrows').innerHTML = rows.map((r, i) => `<div class="rk-row r${r.rank <= 3 ? r.rank : ''}"><span class="rk-n">${r.rank}</span><span class="rk-av" style="background:${cols[i % cols.length]}">${esc(r.nickname[0])}</span><span class="rk-name">${esc(r.nickname)}</span><span class="rk-s">${bd.fmt(r.score)}</span></div>`).join('');
    if ($('#rkmine')) $('#rkmine').textContent = '第 ' + (23 + bd.b * 3) + ' 名';
  }

  // ---------- ToyDB：第一次进来才加载数据（约几 MB）----------
  let dbLoading = null;
  function loadScript(src) { return new Promise((ok, bad) => { const el = document.createElement('script'); el.src = src; el.onload = ok; el.onerror = bad; document.body.appendChild(el); }); }
  function openDB(parts) {
    if (window.ToyDB) { window.ToyDB.show(parts); return; }
    if (!dbLoading) dbLoading = loadScript('data/db.js?v=' + window.TS_VERSION).then(() => loadScript('js/charts.js?v=' + window.TS_VERSION)).then(() => loadScript('js/db.js?v=' + window.TS_VERSION))
      .catch(() => { dbLoading = null; const el = $('#dbload'); if (el) el.textContent = '数据库载入失败，请检查网络后重试'; });
    dbLoading.then(() => { if (window.ToyDB && /^#\/db/.test(location.hash)) { const p = location.hash.replace(/^#\/db\/?/, '').split('?')[0].split('/').filter(Boolean); window.ToyDB.show(p); } });
  }

  // ---------- 路由 ----------
  function go(h) { if (location.hash === h) route(); else location.hash = h; }
  
  // pos / ex：每一格历史离开时的滚动位置和页面状态（搜索结果展开了几条），后退 / 前进时原样还原
  const hist = { stack: [], i: -1, pending: '', replace: false, dir: '', pos: {}, ex: {} };
  function trackHistory() {
    const h = location.hash || '#/';
    let dir = '';
    if (hist.pending === 'back') { hist.i = Math.max(0, hist.i - 1); dir = 'back'; }
    else if (hist.pending === 'fwd') { hist.i = Math.min(hist.stack.length - 1, hist.i + 1); dir = 'fwd'; }
    else if (hist.replace && hist.i >= 0) hist.stack[hist.i] = h;
    else if (hist.stack[hist.i] === h) { /* 同一页刷新 */ }
    else if (hist.i > 0 && hist.stack[hist.i - 1] === h) { hist.i--; dir = 'back'; } // 系统返回键 / 手势
    else if (hist.stack[hist.i + 1] === h) { hist.i++; dir = 'fwd'; }
    else {
      hist.stack = hist.stack.slice(0, hist.i + 1); hist.stack.push(h); hist.i++;
      for (const k in hist.pos) if (+k >= hist.i) { delete hist.pos[k]; delete hist.ex[k]; } // 新开的一页不继承旧记录
    }
    hist.dir = dir;
    hist.pending = ''; hist.replace = false;
    $('#navback').disabled = hist.i <= 0;
    $('#navfwd').disabled = hist.i >= hist.stack.length - 1;
  }
  $('#navback').onclick = () => { if (hist.i > 0) { hist.pending = 'back'; ach('back'); history.back(); } };
  $('#navfwd').onclick = () => { if (hist.i < hist.stack.length - 1) { hist.pending = 'fwd'; ach('fwd'); history.forward(); } };
  let restoring = false;
  function route() {
    trackHistory();
    restoring = !!hist.dir && hist.pos[hist.i] != null;
    clearTimeout(featTimer);
    document.body.classList.remove('lib');
    $('#gnav').classList.remove('open');
    const h = location.hash.replace(/^#/, '') || '/';
    const [path, qs] = h.split('?');
    const params = new URLSearchParams(qs || '');
    const parts = path.split('/').filter(Boolean);
    if (parts[0] !== 'random') ach('page', parts[0] || 'home');
    let nav = 'store';
    const inDB = parts[0] === 'db';
    document.body.classList.toggle('db', inDB);
    $('#dbapp').hidden = !inDB;
    if (inDB) { openDB(parts.slice(1)); nav = 'db'; }
    else if (!parts.length) pageHome();
    else if (parts[0] === 'search') { pageSearch(params); if (params.get('sort') === 'new' && !params.get('q')) nav = 'new'; }
    else if (parts[0] === 'app') pageApp(parts[1]);
    else if (parts[0] === 'dev') pageDev(parts[1]);
    else if (parts[0] === 'fav') pageFav();
    else if (parts[0] === 'library') { const lo = libOpt(); lo.panel = 0; lo.order = 0; pageLibrary(parts[1]); nav = 'library'; } // 每次进库，筛选面板和调整顺序都先收起
    else if (parts[0] === 'about') { pageAbout(); nav = 'settings'; } // 关于收进了设置页，导航里高亮「设置」
    else if (parts[0] === 'queue') { pageQueue(); nav = 'queue'; }
    else if (parts[0] === 'draw' && TS.draw) { TS.draw.page(page); nav = 'draw'; }
    else if (parts[0] === 'rec' && TS.recset) { TS.recset.page(page); nav = 'settings'; }
    else if (parts[0] === 'settings' && TS.settings) { TS.settings.page(page); nav = 'settings'; }
    else if (parts[0] === 'rank') { pageRank(); nav = 'rank'; }
    else if (parts[0] === 'ach') { TS.ach.page(page); nav = 'ach'; }
    else if (parts[0] === 'weekly') pageSearch(params, { title: '每周必玩 · 第 ' + CAT.weeklyNo + ' 期', list: CAT.weekly.map((id) => byId[id]).filter(Boolean) });
    else if (parts[0] === 'random') {
      // 在详情页里连续点随机：保留当前滚动位置，不打断「一直随机」的节奏
      if (lastPage === 'app') {
        randKeep = window.scrollY;
        const q = $('.qk-rand'); randAnchor = q && q.offsetParent ? q.getBoundingClientRect().top : null; // 手指下那个按钮的屏幕位置
      }
      const ok = toys.filter((t) => t.n > 2000);
      const pickT = ok[(Math.random() * ok.length) | 0];
      ach('random', pickT);
      hist.replace = true; location.replace('#/app/' + pickT.id); return;
    } else pageHome();
    document.querySelectorAll('#gnav a').forEach((a) => a.classList.toggle('on', a.dataset.k === nav));
    box.value = parts[0] === 'search' ? params.get('q') || '' : '';
    if (randKeep != null && parts[0] === 'app') {
      window.scrollTo(0, randKeep);
      const q = $('.qk-rand');
      if (randAnchor != null && q && q.offsetParent) window.scrollBy(0, q.getBoundingClientRect().top - randAnchor); // 新页面标题长短不同，把按钮对回原处
      if (randFromQuick) { const d = $('.qk-rand .dice'); if (d) d.classList.add('roll'); } // 页面重绘后接着转
    } else if (restoring && !inDB) {
      // 后退 / 前进：回到离开时的位置（图片还没撑开高度时再补两次）
      const y = hist.pos[hist.i];
      window.scrollTo(0, y); requestAnimationFrame(() => window.scrollTo(0, y)); setTimeout(() => { if (Math.abs(window.scrollY - y) > 4) window.scrollTo(0, y); }, 260);
    } else if (!(inDB && parts[1] === 'toy' && parts[2] && parts[2] === lastDbToy)) window.scrollTo(0, 0); // ToyDB 详情页切标签不回顶部
    if (!inDB) { page.classList.remove('pg-in'); void page.offsetWidth; page.classList.add('pg-in'); }
    restoring = false;
    lastDbToy = inDB && parts[1] === 'toy' ? parts[2] : '';
    randKeep = null; randAnchor = null; randFromQuick = false;
    lastPage = parts[0] || 'home';
  }
  let lastDbToy = '';
  let lastPage = '', randKeep = null, randAnchor = null, randFromQuick = false;
  window.addEventListener('hashchange', route);
  let posRaf = 0;
  addEventListener('scroll', () => { if (posRaf) return; posRaf = requestAnimationFrame(() => { posRaf = 0; if (hist.i >= 0) hist.pos[hist.i] = window.scrollY; }); }, { passive: true });

  
  const hc = document.createElement('div'); hc.id = 'hovercard'; hc.hidden = true; document.body.appendChild(hc);
  const canHover = window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches;
  let hcEl = null, hcTimer = 0;
  function hcId(el) {
    if (el.dataset.app) return el.dataset.app;
    if (el.dataset.lib) return el.dataset.lib;
    const m = (el.getAttribute('href') || '').match(/#\/app\/(\d+)/); return m && m[1];
  }
  function showHC(el) {
    const t = byId[hcId(el)]; if (!t) return;
    const hh = heat(t.n), r = TS.state.recent[t.id];
    hc.innerHTML = `<h4>${esc(t.t)}</h4><div class="hc-date">发行日期：${date(t.ct)}</div>
      <div class="hc-img"><img src="${esc(img(t.p, 552, 414))}" alt=""></div>
      <div class="hc-row">全部热度：<b class="${hh[1]}">${hh[0]}</b>（${t.n.toLocaleString()} 次游玩）</div>
      <div class="hc-row">最近更新：${date(t.mt)}</div>
      <div class="hc-row">开发者：${esc(t.a)}</div>
      ${r || isFav(t.id) ? `<div class="hc-mine">${isFav(t.id) ? '★ 已在收藏夹中' : ''}${r && isFav(t.id) ? ' · ' : ''}${r ? '你玩过 ' + r.n + ' 次' : ''}</div>` : ''}
      <div class="hc-tags"><div>用户标签：</div>${[catName(t.c)].concat(t.tags).slice(0, 5).map((g) => `<span>${esc(g)}</span>`).join('')}</div>`;
    hc.hidden = false;
    const b = el.getBoundingClientRect(), w = hc.offsetWidth, h = hc.offsetHeight, gap = 10;
    let x = b.right + gap;
    hc.classList.toggle('left', x + w > innerWidth - 8);
    if (x + w > innerWidth - 8) x = Math.max(8, b.left - gap - w);
    const y = Math.min(Math.max(8, b.top), innerHeight - h - 8);
    hc.style.left = x + 'px'; hc.style.top = y + 'px';
  }
  function hideHC() { clearTimeout(hcTimer); hcEl = null; hc.hidden = true; }
  if (canHover) {
    document.addEventListener('mouseover', (e) => {
      const el = e.target.closest('.cap, .srow, .mini, .lib-grid .lg');
      if (el === hcEl) return;
      hideHC();
      if (!el || !hcId(el)) return;
      hcEl = el; hcTimer = setTimeout(() => { if (hcEl === el && document.body.contains(el)) showHC(el); }, 280);
    });
    addEventListener('scroll', hideHC, { passive: true });
    addEventListener('hashchange', hideHC);
    document.addEventListener('mousedown', hideHC);
  }

  // ---------- 横滑 = 后退 / 前进（和左上角两个箭头一样） ----------
  // 手指往右滑 = ←（后退），往左滑 = →（前进）。离屏幕左右边缘 24px 以内起手的留给 App 自己的返回手势
  const sw = document.createElement('div'); sw.id = 'swipenav'; sw.hidden = true; document.body.appendChild(sw);
  const SW_NO = '#featframe, .strip-track, .sn-tabs, .rk-tabs, .tabs, .thumbs, #player, #login, #gate, input, textarea, select, .sn-menu, #snsheet';
  function scrollsX(el) {
    for (; el && el !== document.body; el = el.parentElement) {
      if (el.scrollWidth > el.clientWidth + 2) { const o = getComputedStyle(el).overflowX; if (o === 'auto' || o === 'scroll') return true; }
    }
    return false;
  }
  let swS = null;
  document.addEventListener('touchstart', (e) => {
    swS = null;
    if (e.touches.length !== 1) return;
    const t = e.touches[0];
    if (t.clientX < 24 || t.clientX > innerWidth - 24) return;
    if (e.target.closest(SW_NO) || scrollsX(e.target)) return;
    swS = { x: t.clientX, y: t.clientY, lock: '' };
  }, { passive: true });
  document.addEventListener('touchmove', (e) => {
    if (!swS) return;
    const t = e.touches[0], dx = t.clientX - swS.x, dy = t.clientY - swS.y;
    if (!swS.lock) {
      if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
      swS.lock = Math.abs(dx) > Math.abs(dy) * 1.5 ? 'x' : 'y';
      if (swS.lock === 'y') { swS = null; return; }
    }
    e.preventDefault();
    const back = dx > 0, btn = back ? $('#navback') : $('#navfwd'), ok = !btn.disabled;
    const p = Math.min(1, Math.abs(dx) / 110);
    swS.dx = dx;
    sw.hidden = false;
    sw.className = (back ? 'l' : 'r') + (ok ? '' : ' off') + (p >= 1 && ok ? ' go' : '');
    sw.style.setProperty('--p', p.toFixed(3));
  }, { passive: false });
  function swEnd() {
    if (swS && swS.lock === 'x' && Math.abs(swS.dx || 0) >= 110) {
      const btn = swS.dx > 0 ? $('#navback') : $('#navfwd');
      if (!btn.disabled) { ach('swipe'); btn.click(); }
    }
    swS = null; sw.hidden = true;
  }
  document.addEventListener('touchend', swEnd);
  document.addEventListener('touchcancel', () => { swS = null; sw.hidden = true; });

  // 点「随机」时骰子转一圈（每次都重新触发动画）
  document.addEventListener('click', (e) => {
    const b = e.target.closest('.install'); if (!b) return;
    randFromQuick = b.classList.contains('qk-rand');
    const d = b.querySelector('.dice'); if (!d) return;
    d.classList.remove('roll'); void d.getBoundingClientRect(); d.classList.add('roll');
  });
  // 全局点击委托
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-gate],[data-login],[data-play],[data-playwin],[data-fav],[data-tag],[data-cat],[data-dev],[data-space],[data-share],[data-lib],[data-app]');
    if (!el) return;
    const d = el.dataset;
    if (d.gate) { e.preventDefault(); if (need(d.gate) && d.gate === 'cloud') toast('云存档：' + TS.cloud.status); return; }
    if (d.login !== undefined) { e.preventDefault(); showLogin(); return; }
    if (d.play) { e.preventDefault(); e.stopPropagation(); play(d.play); return; }
    if (d.playwin) { e.preventDefault(); play(d.playwin, true); return; }
    if (d.fav) {
      e.preventDefault(); e.stopPropagation();
      const on = toggleFav(d.fav);
      if (d.refresh) route(); else { el.classList.toggle('on', on); el.textContent = d.favshort ? (on ? '已收藏' : '收藏') : on ? '✔ 已在收藏夹中' : '添加至您的收藏夹'; } // data-favshort：抽卡卡片上的短按钮
      if (d.favshort && on) ach('draw', { fav: 1 }); // 在抽卡结果里直接收藏
      if (d.favshort) { TS.buzz(on ? [10, 30, 16] : 8); el.classList.remove('pop'); void el.offsetWidth; if (on) el.classList.add('pop'); }
      return;
    }
    if (d.tag) { e.preventDefault(); e.stopPropagation(); go('#/search?tag=' + encodeURIComponent(d.tag)); return; }
    if (d.cat) { e.preventDefault(); e.stopPropagation(); go('#/search?c=' + d.cat); return; }
    if (d.dev) { go('#/dev/' + d.dev); return; }
    if (d.space) { TS.openSpace(d.space); ach('space'); return; }
    if (d.share) {
      const t = byId[d.share]; const url = 'https://www.bilibili.com/toy/' + t.slug + '/index.html';
      (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(() => toast('已复制《' + t.t + '》的链接'), () => toast(url));
      ach('share');
      return;
    }
    if (d.lib !== undefined) { e.preventDefault(); go('#/library' + (d.lib ? '/' + d.lib : '')); return; }
    if (d.app && el.tagName !== 'A') { go('#/app/' + d.app); }
  });

  // ---------- 图片淡入：加载完再出现，之前露出底色占位 ----------
  document.addEventListener('load', (e) => { const el = e.target; if (el && el.tagName === 'IMG') el.classList.add('ld'); }, true);
  document.addEventListener('error', (e) => { const el = e.target; if (el && el.tagName === 'IMG') el.classList.add('ld', 'bad'); }, true);

  // ---------- 首页下拉刷新：换一组精选和推荐 ----------
  const ptr = document.createElement('div'); ptr.id = 'ptr'; ptr.innerHTML = '<i></i><span>下拉换一批</span>'; document.body.appendChild(ptr);
  let pS = null;
  document.addEventListener('touchstart', (e) => {
    pS = null;
    if (lastPage !== 'home' || window.scrollY > 0 || e.touches.length !== 1 || !pl.hidden || !$('#login').hidden) return;
    if (e.target.closest('#featframe, .strip-track, input')) return;
    pS = { y: e.touches[0].clientY, x: e.touches[0].clientX, d: 0, on: false };
  }, { passive: true });
  document.addEventListener('touchmove', (e) => {
    if (!pS) return;
    const dy = e.touches[0].clientY - pS.y, dx = e.touches[0].clientX - pS.x;
    if (!pS.on) { if (dy < 10 || Math.abs(dx) > dy) { if (Math.abs(dx) > 10 || dy < -4) pS = null; return; } pS.on = true; }
    if (window.scrollY > 0) { pS = null; ptr.className = ''; return; }
    e.preventDefault();
    pS.d = Math.min(120, dy * 0.5);
    ptr.style.setProperty('--p', (pS.d / 70).toFixed(3));
    ptr.className = 'show' + (pS.d >= 70 ? ' go' : '');
    ptr.querySelector('span').textContent = pS.d >= 70 ? '松手换一批' : '下拉换一批';
    if (pS.d >= 70 && !pS.buzzed) { pS.buzzed = true; TS.buzz(10); }
  }, { passive: false });
  document.addEventListener('touchend', () => {
    if (!pS || !pS.on) { pS = null; return; }
    const go = pS.d >= 70; pS = null;
    if (!go) { ptr.className = ''; return; }
    ptr.className = 'show go spin'; ptr.querySelector('span').textContent = '换一批';
    setTimeout(() => { featSeq = null; pageHome(); page.classList.remove('pg-in'); void page.offsetWidth; page.classList.add('pg-in'); ptr.className = ''; ach('ptr'); }, 380);
  });

  // 顶部：菜单、类别下拉、用户区
  $('#burger').onclick = () => $('#gnav').classList.toggle('open');
  // 手机：「新鲜推荐」「类别」改成从底部弹出的面板（原来的下拉框挂在横滑的标签栏里，会顶出屏幕、跟着拖）
  const isPhone = () => matchMedia('(max-width:720px)').matches;
  const sheet = document.createElement('div');
  sheet.id = 'snsheet'; sheet.hidden = true;
  sheet.innerHTML = '<div class="ss-mask"></div><div class="ss-box" role="dialog"><div class="ss-h"><i class="ss-grip"></i><b></b><button class="ss-x" aria-label="关闭"></button></div><div class="ss-body"></div></div>';
  document.body.appendChild(sheet);
  const ssBox = sheet.querySelector('.ss-box');
  function closeSheet() {
    if (sheet.hidden || sheet.classList.contains('out')) return;
    sheet.classList.add('out'); document.body.classList.remove('ss-lock');
    setTimeout(() => { sheet.hidden = true; sheet.classList.remove('out'); ssBox.style.transform = ''; }, 200);
  }
  function openSheet(d) {
    sheet.querySelector('.ss-h b').textContent = d.firstChild.textContent.trim();
    const body = sheet.querySelector('.ss-body');
    body.innerHTML = d.querySelector('.sn-menu').innerHTML;
    body.scrollTop = 0;
    sheet.hidden = false; document.body.classList.add('ss-lock');
    TS.buzz && TS.buzz(8);
  }
  sheet.addEventListener('click', (e) => { if (e.target.closest('.ss-mask,.ss-x,a')) closeSheet(); });
  // 按住顶部往下拉可以关掉
  let ssY = null;
  sheet.querySelector('.ss-h').addEventListener('touchstart', (e) => { ssY = e.touches[0].clientY; ssBox.style.transition = 'none'; }, { passive: true });
  sheet.querySelector('.ss-h').addEventListener('touchmove', (e) => { if (ssY == null) return; const dy = Math.max(0, e.touches[0].clientY - ssY); ssBox.style.transform = 'translateY(' + dy + 'px)'; }, { passive: true });
  sheet.querySelector('.ss-h').addEventListener('touchend', (e) => {
    if (ssY == null) return; const dy = e.changedTouches[0].clientY - ssY; ssY = null; ssBox.style.transition = '';
    if (dy > 80) closeSheet(); else ssBox.style.transform = '';
  });
  window.addEventListener('hashchange', closeSheet);
  document.querySelectorAll('.sn-drop').forEach((d) => d.addEventListener('click', (e) => {
    if (e.target.closest('a')) { d.classList.remove('open'); return; }
    if (isPhone()) { openSheet(d); return; }
    const was = d.classList.contains('open');
    document.querySelectorAll('.sn-drop').forEach((x) => x.classList.remove('open'));
    if (!was) d.classList.add('open');
  }));
  document.addEventListener('click', (e) => { if (!e.target.closest('.sn-drop')) document.querySelectorAll('.sn-drop').forEach((x) => x.classList.remove('open')); });
  const tagTop = Object.keys(tagCount).sort((a, b) => tagCount[b] - tagCount[a]).slice(0, 18);
  $('#catmenu').innerHTML = '<h5>类别</h5>' + Object.keys(CATS).map((c) => `<a href="#/search?c=${c}">${CATS[c].n}</a>`).join('')
    + '<h5>热门标签</h5>' + tagTop.map((g) => `<a href="#/search?tag=${encodeURIComponent(g)}">${esc(g)}</a>`).join('');
  function updateChrome() {
    const nf = favList().length;
    $('#favcount').textContent = nf ? '(' + nf + ')' : '';
    const u = TS.follow.user;
    const na = TS.ach ? TS.ach.count() : 0;
    const prevNa = +($('#guser .g-ach b') ? $('#guser .g-ach b').dataset.shown || na : na);
    $('#guser').innerHTML = `<a class="g-ach" href="#/ach" title="成就：已解锁 ${na} 个"><span class="g-cup">🏆</span><b data-shown="${prevNa}">${prevNa}</b></a>`
      + `<a class="install g-slot" href="#/draw" title="抽卡：转出三个 Toy，挑一个玩">${CARDS}<span>抽卡</span></a><a class="install" href="#/random" title="随机打开一个 Toy">${DICE}<span>随机</span></a>`
      + (u ? `<a href="#/library" class="g-me"><span class="g-name">${esc(u.nickname)}${TS.follow.ok() ? '' : ' <em>未关注</em>'}</span><img class="avatar" src="${esc(u.avatar)}" alt=""></a>`
        : TS.local.loggedIn ? `<a href="#/library" class="g-me"><span class="avatar"></span></a>`
        : `<a data-login class="g-me"><span class="g-name">登录</span><span class="avatar"></span></a>`);
    if (prevNa !== na) { const b = $('#guser .g-ach b'); TS.countUp(b, na); $('#guser .g-ach').classList.add('bump'); }
  }
  TS.on('state', updateChrome);
  TS.on('ach', updateChrome);
  TS.on('cloud', () => { const el = $('#cloudst'); if (el) el.textContent = TS.cloud.status; });
  $('#fver').textContent = '版本 ' + window.TS_VERSION + ' · 收录 ' + toys.length.toLocaleString() + ' 个 Toy · 数据更新于 ' + CAT.fetched;

  updateChrome();
  route();
  bootLogin();
  TS.ach.boot(); // 一进来就解锁「降临」，等开机画面和登录页都过去了再从右下角弹出
})();
