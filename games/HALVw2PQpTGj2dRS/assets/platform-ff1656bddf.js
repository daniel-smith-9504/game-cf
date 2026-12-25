// The publishing build contains no local override or simulated platform results.
const CityToy = (() => {
  const meta = name => (document.querySelector('meta[name="city-' + name + '"]')?.content || '').trim();
  const bv = /^BV1[1-9A-HJ-NP-Za-km-z]{9}$/.test(meta('video')) ? meta('video') : '';
  const uid = /^[1-9][0-9]{0,19}$/.test(meta('author')) ? meta('author') : '';
  const offline = false;
  const fail = type => Object.assign(new Error(type), {type});
  const cooldowns = new Map();
  const available = new Map();
  let checked = false, snapshot = null, inFlight, nextCheck = 0, page = null;
  let host, events, revision = 0;
  function reason(e) {
    if (+e?.code === 307044 || e?.type === 'cooldown') return '请求较多，稍后再试';
    if (+e?.code === -101) return '请先登录哔哩哔哩';
    switch (e?.type || e?.status) {
      case 'not_login': case 'not_logged_in': case 'login_required': case 'unauthorized': case 'anonymous': return '请先登录哔哩哔哩';
      case 'timeout': return '连接超时，请稍后重试';
      case 'video': case 'video_not_found': case 'author_mismatch': case 'video_invisible': case 'not_found': return '请确认关联视频已公开且属于本作品作者';
      case 'invalid': return '平台返回的信息不完整，请重试';
      case 'unsupported': case 'offline': return '请在哔哩哔哩正式作品中打开';
      case 'missing': return '预览包尚未指定视频，可以先试玩小镇';
      case 'denied': case 'user_denied': case 'cancel': case 'cancelled': return '已取消，可稍后重试';
      default: return '暂时无法连接哔哩哔哩';
    }
  }
  function timed(promise, ms = 8500) {
    let tid;
    return Promise.race([promise, new Promise((_, reject) => {
      tid = setTimeout(() => reject(fail('timeout')), ms);
    })]).finally(() => clearTimeout(tid));
  }
  async function can(name) {
    const api = window.toy;
    if (offline || !api || typeof api[name] !== 'function') return false;
    if (api !== host) { host = api; available.clear(); }
    if (!api.isSupport) return true;
    if (!available.has(name)) {
      const p = timed(Promise.resolve().then(() => api.isSupport(name)), 3500)
        .then(ok => ok === true, () => false);
      available.set(name, p);
      p.then(ok => { if (!ok && available.get(name) === p) available.delete(name); });
    }
    return available.get(name);
  }
  async function call(name, args) {
    const group = name.endsWith('CloudStorage') ? 'storage' : name;
    const prior = cooldowns.get(group);
    if (Date.now() < prior?.until) throw fail('cooldown');
    if (!await can(name)) throw fail('unsupported');
    try {
      const data = await timed(args === undefined ? window.toy[name]() : window.toy[name](args));
      if (+data?.code === 307044 || (data?.status && data.status !== 'ok' && name !== 'checkInputSafety')) throw data;
      if (prior === cooldowns.get(group)) cooldowns.delete(group);
      return data;
    } catch (e) {
      if (+e?.code === 307044) {
        const ms = Math.min(120000, (prior?.ms || 2500) * 2);
        cooldowns.set(group, {until:Date.now() + ms, ms});
      }
      throw e;
    }
  }
  function parseActions(data) {
    if (!bv || !Array.isArray(data?.items) || data.items.length !== 1) throw fail('video');
    const item = data.items[0];
    if (item?.bvid !== bv || item.status !== 'ok') throw fail(item?.status === 'ok' ? 'video' : item?.status || 'video');
    if ((data.status !== undefined && data.status !== 'ok') ||
        (item.ref?.bvid !== undefined && item.ref.bvid !== bv) ||
        typeof item.liked !== 'boolean' || typeof item.favorited !== 'boolean' ||
        !Number.isSafeInteger(item.coinCount) || item.coinCount < 0) throw fail('invalid');
    return [item.liked, item.coinCount >= 1, item.favorited];
  }
  function parseRelation(info) {
    if (info?.status !== 'ok' || !info.data) throw fail('invalid');
    const {isFollowing, isCharging, isAuthor} = info.data;
    if (typeof isFollowing !== 'boolean' ||
        (isAuthor !== undefined && typeof isAuthor !== 'boolean')) throw fail('invalid');
    return {
      follow: isFollowing && isAuthor !== true,
      self: isAuthor === true,
      charge: typeof isCharging === 'boolean' ? isCharging : null
    };
  }
  function publish(values, author, error) {
    // Commit exactly one verification round. Never combine data from two
    // requests made at different times or fall back to a previous approval.
    snapshot = {values, author, error};
    const full = !error && values.length === 4 && values.every(v => v === true);
    if (checked !== full) {
      checked = full;
      window.dispatchEvent?.(new Event('city-access-change'));
    }
    return checked;
  }
  function check() {
    if (inFlight) return inFlight;
    if (!bv) {
      const error = fail('missing');
      publish([null,null,null,null], null, error);
      return Promise.reject(error);
    }
    if (Date.now() < nextCheck) return Promise.reject(fail('cooldown'));
    nextCheck = Date.now() + 1800;
    inFlight = Promise.allSettled([
      call('getVideoUserActions', {videos:[{bvid:bv}]}).then(parseActions),
      call('getAuthorRelation').then(parseRelation)
    ]).then(([video, relation]) => {
      const author = relation.value;
      const values = [...(video.value || [null,null,null]), author?.follow ?? null];
      const error = video.status === 'rejected' || relation.status === 'rejected'
        ? video.reason || relation.reason || fail('invalid') : null;
      const full = publish(values, author, error);
      if (error) throw error;
      return full;
    }).finally(() => { inFlight = null; });
    return inFlight;
  }
  // Keep navigation in the click task. Never trigger an interaction or a payment.
  async function visit(type, id) {
    if (!id) throw fail('missing');
    if (offline || !window.toy?.navigate) throw fail('unsupported');
    await timed(window.toy.navigate({type, id}), 16000);
  }
  const actions = ['点赞','投币','收藏','关注'];
  const glyphs = [
    'M1 7h3v8H1zM5 7h1V6h1V4h1V1h3v4h-1v1h5v5h-1v3h-1v1H5z',
    'M5 1h6v1h2v1h1v2h1v6h-1v2h-1v1h-2v1H5v-1H3v-1H2v-2H1V5h1V3h1V2h2zM5 5v6h6V5zM7 7h2v2H7z',
    'M7 1h2v2h1v2h2v1h4v2h-2v2h-2v2h1v3h-2v-1H9v-1H7v1H5v1H3v-3h1v-2H2V8H0V6h4V5h2V3h1z',
    'M3 2h4v1h1v4H7v1H3V7H2V3h1zM2 9h6v1h1v1h1v3H0v-3h1v-1h1zM12 3h2v2h2v2h-2v2h-2V7h-2V5h2z'
  ];
  function panel(g, resume, sponsor = false) {
    const ui = g.ui;
    const body = ui.modal(sponsor ? '赞助' : '我的城市 · 完整版', 'citytoy', '490px');
    const state = page = {body, g, sponsor, step:0};
    const current = () => page === state && body.isConnected;
    ui.onShut = () => { if (page === state) page = null; };
    const box = el('section','city-pass');
    const hero = el('div','city-postcard');
    const banner = el('b','p');
    banner.textContent = sponsor ? '谢谢你支持这座城' : '解锁完整玩法';
    hero.append(banner);
    body.append(box);
    const main = el('div','city-interactions');
    const intro = el('div','city-check-head');
    const heading = el('b','','互动核验');
    const count = el('span','city-progress');
    intro.append(heading,count);
    const stamps = el('div','city-stamps');
    const badges = actions.map((name, i) => {
      const d = el('div'), label = el('b'), sub = el('span');
      d.innerHTML = '<svg aria-hidden="true" viewBox="0 0 16 16" fill="currentColor" fill-rule="evenodd" shape-rendering="crispEdges"><path d="' + glyphs[i] + '"/></svg>';
      label.textContent = name;
      d.append(label,sub); stamps.append(d);
      return (value, custom) => {
        d.classList.toggle('ok', value === true);
        sub.textContent = custom || (value == null ? '待核验' : i === 3 ? (value ? '已关注' : '未关注') : (value ? '已完成' : '待完成'));
      };
    });
    function draw(result) {
      const {values, author} = result || {};
      if (back) back.textContent = g.mode === 'title' ? '返回标题' : '返回游戏';
      badges.forEach((badge,i) => badge(values?.[i], i === 3 && author?.self ? '作者本人' : ''));
      count.textContent = '已完成 ' + (values?.filter(v => v === true).length || 0) + ' / 4';
    }
    const copy = el('p','city-copy');
    copy.textContent = '基础试玩仅开放普通道路、基础分区和拆除。给视频点赞、投至少 1 枚硬币、收藏，并关注作者，即可解锁全部玩法。';
    const hint = el('div','city-hint');
    hint.setAttribute('role','status');
    const row = el('div','city-actions');
    main.append(intro,stamps,copy,hint,row);
    if (bv) { const ref = el('small','city-bv'); ref.textContent = '关联视频  ' + bv; main.append(ref); }
    const author = el('div','city-author-box');
    const caption = el('b','',sponsor ? '自愿充电' : '关注作者');
    const detail = el('p','city-author-copy');
    const status = el('div','city-charge-status');
    status.setAttribute('role','status');
    detail.textContent = sponsor ? '关注作者是解锁条件。充电完全自愿，不影响玩法或存档。' : '前往作者主页关注，返回后重新核验。无需充电。';
    author.append(caption,detail);
    if (sponsor) author.append(status);
    box.append(hero,main,author);
    const button = (target,name,fn,color,id) => {
      const b = ui.btn(target,name,fn,color); b.id = id; return b;
    };
    const close = () => ui.shut();
    let back;
    if (sponsor) back = ui.btn(box, g.mode === 'title' ? '返回标题' : '返回游戏', close, 'w');
    else if (g.mode === 'title') ui.btn(box, '先试玩小镇', () => { close(); document.getElementById('city-demo')?.click(); }, 'w');
    else ui.btn(box, '返回游戏', close, 'w');
    function resumePlay() {
      close();
      ui.toast('四项已核验，全部玩法已开放');
      if (resume) resume();
    }



    function open(type,id) {
      state.returning = true;
      visit(type,id).catch(e => {
        state.returning = false;
        if (current()) hint.textContent = reason(e) + '。';
      });
    }
    const video = button(row,'前往视频',() => open('video',bv),'y','city-video');
    video.disabled = !bv;
    const authorButton = button(author,uid ? '去作者主页' : '从视频去主页',() => open(uid ? 'space' : 'video',uid || bv),'w','city-author');
    authorButton.disabled = !uid && !bv;
    if (!uid && bv) detail.textContent = '点视频里的作者头像，进入主页关注作者。充电自愿，不影响玩法。';
    if (!uid && !bv) detail.textContent = '预览包未配置主页，可从作品页点作者头像前往。充电自愿。';
    const retry = button(row,'重新核验',() => verify(true),'g','city-verify');
    const verify = state.verify = async (force = true) => {
      if (!current()) return;
      const step = ++state.step;
      const live = () => current() && state.step === step;
      retry.disabled = true;
      hint.textContent = '正在核验三连和关注…';
      status.textContent = '正在查询包月状态…';
      draw(null);
      if (force && !inFlight) {
        const delay = nextCheck - Date.now();
        if (delay > 0) await new Promise(resolve => setTimeout(resolve, delay + 20));
        if (!live()) return;
      }
      const cached = !force && !inFlight && snapshot && Date.now() < nextCheck;
      let error = null;
      if (!cached) try { await check(); } catch (e) { error = e; }
      if (!live()) return;
      retry.disabled = false;
      draw(snapshot);
      const charge = snapshot?.author?.charge;
      status.textContent = charge == null ? '包月状态暂不可用' : charge ? '正在包月充电，谢谢你的支持！' : '未检测到包月充电';
      if (error || snapshot?.error) {
        hint.textContent = reason(error || snapshot.error) + '。';
      } else if (snapshot?.author?.self) {
        hint.textContent = '作者本人无法关注自己，请使用其他账号核验。';
      } else if (!checked) {
        hint.textContent = '还差' + actions.filter((_,i) => !snapshot.values[i]).join('、') + '。完成后回来重新核验。';
      } else if (sponsor) {
        hint.textContent = '四项已核验，全部玩法已开放。';
      } else resumePlay();
    };
    verify(false);
  }
  let returnTimer;
  function returned(event) {
    if (document.hidden) return;
    const resumed = event.type === 'visibilitychange' || event.persisted;
    if (!page?.returning && !(resumed && (checked || page))) return;
    clearTimeout(returnTimer);
    returnTimer = setTimeout(async () => {
      if (document.hidden) return;
      if (page?.body.isConnected) {
        page.returning = false;
        return page.verify();
      }
      // A player may have unfollowed or removed a favorite while outside the game.
      if (!checked || inFlight || Date.now() < nextCheck) return;
      try { await check(); } catch {} // check() has already revoked a failed verification
      if (!checked && !page && G && !G.busy && !document.hidden) panel(G, null, true);
    }, Math.max(400, nextCheck - Date.now() + 50));
  }
  function safeArea(data) {
    const safe = data?.safeArea;
    if (!safe) return;
    revision++;
    for (const key of ['top','bottom','left','right']) {
      const n = Math.max(0, Math.min(Number(safe[key]) || 0, 180));
      document.documentElement.style.setProperty('--city-' + key, n + 'px');
    }
    relayout();
  }
  function leave() {
    if (G && !G.busy) G.autosave();
    SH.store.flush();
  }
  async function connect() {
    if (!window.toy || offline || events === window.toy) return;
    events = window.toy;
    const before = revision;
    call('getContainerState').then(data => { if (revision === before) safeArea(data); }).catch(() => {});
    for (const [key, callback] of [['onContainerChange',safeArea],['onPageClose',leave]]) {
      try { if (await can(key)) window.toy[key](callback); } catch {}
    }
  }
  function init() {
    if (offline) return;
    document.getElementById('toy-sdk')?.addEventListener('load', () => {connect(); SH.store.start();});
    window.addEventListener('focus', returned);
    window.addEventListener('pageshow', returned);
    window.addEventListener('pagehide', leave);
    document.addEventListener('visibilitychange', e => { if (document.hidden) leave(); else returned(e); });
    connect();
  }
  // Only validate text the player chooses to submit. Search queries stay local.
  async function textOK(ui, input, preset) {
    if (!input) return false;
    const value = input.value.trim();
    if (offline || !value || value === preset) return true;
    if (input.dataset.checking) return false;
    input.dataset.checking = '1';
    try {
      const result = await call('checkInputSafety', {text:value, scene:'city.' + input.id});
      if (!input.isConnected || input.value.trim() !== value) return false;
      if (result?.passed === true && result.status === 'ok') return true;
      ui.toast(result?.status === 'rejected' ? '请换一段文字再试' : '文字暂时无法核验，请稍后重试');
    } catch (e) { if (input.isConnected) ui.toast(reason(e) + '，暂不能提交自定义文字'); }
    finally { delete input.dataset.checking; }
    return false;
  }
  return {
    get full() {return checked;},
    get offline() {return offline;},
    require(g, resume) { if (this.full) return resume(); panel(g, resume); },
    support(g) { panel(g, null, true); },
    init, call, reason, textOK
  };
})();
