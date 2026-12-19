/* ===========================================================
   activation.js —— Windows 10 专业版支持作者
   规则：验证作者关系 → 通过 → 完成支持（版本即为专业版）
        未支持 → 锁定个性化 + 云存档（桌面水印已隐藏）
   校验走 B站 Toy SDK：toy.getAuthorRelation()（只读 isFollowing，不涉及 UID）
   =========================================================== */
const Activation = (function () {
  const UP_NAME = 'LING不道';
  const EDITION = 'Windows 10 专业版';
  const KEY = 'win10_activation';

  const listeners = [];
  let authorCache = null;
  let watching = false, checking = false, watchTimer = null, fastUntil = 0;
  let st = read();

  function read() {
    try {
      const raw = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (raw && raw.status === 'active') {
        return { status: 'active', at: raw.at || 0, edition: EDITION, via: raw.via || 'follow' };
      }
    } catch (e) {}
    return { status: 'inactive', at: 0, edition: EDITION, via: '' };
  }
  function write() { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} }

  function isActive() { return st.status === 'active'; }
  function info() { return Object.assign({}, st, { up: UP_NAME }); }
  function onChange(fn) {
    listeners.push(fn);
    return function () { const i = listeners.indexOf(fn); if (i >= 0) listeners.splice(i, 1); };
  }
  function emit() {
    applyUI();
    listeners.slice().forEach(fn => { try { fn(info()); } catch (e) {} });
  }

  /* ---------- SDK 校验 ---------- */
  function hasSDK() { return !!(window.toy && typeof toy.getAuthorRelation === 'function'); }

  /* SDK 在非容器环境可能永远不 resolve，统一加超时，避免卡在“校验中” */
  function withTimeout(p, ms) {
    return new Promise((resolve, reject) => {
      let done = false;
      const t = setTimeout(() => { if (!done) { done = true; reject(new Error('timeout')); } }, ms || 6000);
      Promise.resolve(p).then(v => { if (!done) { done = true; clearTimeout(t); resolve(v); } },
        e => { if (!done) { done = true; clearTimeout(t); reject(e); } });
    });
  }

  function reasonText(s) {
    const map = {
      unsupported: '当前环境无法校验关注状态，请在哔哩哔哩 App 中打开本作品后再支持作者',
      timeout: '关注状态校验超时，请确认已在哔哩哔哩 App 内打开本作品，然后重试',
      unauthorized: '未检测到哔哩哔哩登录，请先登录后再支持作者',
      denied: '你取消了互动关系授权，无法校验关注状态',
      error: '网络异常，关注状态校验失败，请稍后再试'
    };
    return map[s] || '关注状态校验失败，请稍后再试';
  }

  /* 关注状态：{ status:'ok'|'unsupported'|'timeout'|'unauthorized'|'denied'|'error', following, text } */
  async function relation() {
    if (!hasSDK()) return { status: 'unsupported', following: false, text: reasonText('unsupported') };
    try {
      const r = await withTimeout(toy.getAuthorRelation(), 6000);
      const s = (r && r.status) || 'error';
      if (s === 'ok') {
        return { status: 'ok', following: !!(r.data && r.data.isFollowing), data: (r && r.data) || {}, text: '' };
      }
      return { status: s, following: false, text: reasonText(s) };
    } catch (e) {
      const to = e && e.message === 'timeout';
      return { status: to ? 'timeout' : 'error', following: false, text: reasonText(to ? 'timeout' : 'error') };
    }
  }

  /* 作者公开资料（昵称 / 头像 / mid），仅用于展示与本人身份比对 */
  async function author() {
    if (authorCache) return authorCache;
    if (!window.toy || typeof toy.getAuthorProfile !== 'function') return null;
    try {
      const r = await withTimeout(toy.getAuthorProfile(), 5000);
      if (r && r.status === 'ok' && r.data) {
        const d = r.data;
        authorCache = {
          nickname: d.nickname || UP_NAME,
          avatar: d.avatar || d.face || '',
          follower: (d.follower != null ? d.follower : d.fans),
          mid: d.mid || d.uid || d.userId || ''
        };
        return authorCache;
      }
    } catch (e) {}
    return null;
  }

  /* ---------- 作者本人免关注直达 ----------
     规则：若当前登录用户的 mid 与作品作者 mid 一致，视为作者本人，
     所有闸门直接放行，无需关注、无需点“验证支持”。
     只读取 SDK 返回的 mid 做等值比对，不涉及任何写操作或令牌。 */
  let selfChecked = false;
  function midOf(profile) {
    if (!profile) return '';
    const d = (profile && profile.data) ? profile.data : profile;
    const m = d.mid || d.uid || d.userId || d.userID || d.id || '';
    return m === '' || m == null ? '' : String(m);
  }
  /* 从 SDK 用户资料里解析昵称，兼容 data 包裹 / 顶层、多种字段名 */
  function nameOf(profile) {
    if (!profile) return '';
    const d = (profile && profile.data) ? profile.data : profile;
    const n = d.nickname || d.nickName || d.name || d.uname || d.userName || '';
    return n == null ? '' : String(n);
  }
  /* 昵称规范化：去首尾空白、全角空格、忽略大小写，便于宽松比对 */
  function normName(s) {
    return String(s || '').replace(/[\u3000\s]/g, '').trim().toLowerCase();
  }
  async function currentUser() {
    if (!window.toy || typeof toy.getUserProfile !== 'function') return { mid: '', name: '' };
    try {
      const r = await withTimeout(toy.getUserProfile(), 5000);
      return { mid: midOf(r), name: nameOf(r) };
    } catch (e) { return { mid: '', name: '' }; }
  }
  async function currentUserMid() { return (await currentUser()).mid; }
  async function checkAuthorSelf(force) {
    if (isActive() || (selfChecked && !force)) return false;
    if (!window.toy || typeof toy.getUserProfile !== 'function') return false;
    selfChecked = true;                       // 无论结果如何只查一次，避免反复请求 SDK
    const me = await currentUser();
    const a = await author();
    /* 两条通道：mid 等值，或昵称等于作者名（LING不道 / 作者公开昵称），命中其一即放行 */
    const authorMid = a && a.mid ? String(a.mid) : '';
    const byMid = !!me.mid && !!authorMid && me.mid === authorMid;
    const authorNames = [UP_NAME, (a && a.nickname) || ''].filter(Boolean).map(normName);
    const byName = !!me.name && authorNames.indexOf(normName(me.name)) >= 0;
    if (!byMid && !byName) return false;
    /* 命中作者本人：静默激活，绕过关注校验，所有专业版闸门放行 */
    st = { status: 'active', at: Date.now(), edition: EDITION, via: 'author-self' };
    write();
    emit();
    if (window.Shell) Shell.toast('作者本人',
      (byName ? '检测到作者昵称' : '已识别作者身份') + '，所有功能已直接解锁，无需关注。', 'unlock', { duration: 6000 });
    return true;
  }
  function isAuthorSelf() { return isActive() && st.via === 'author-self'; }

  /* 执行支持：先校验关注，通过才写入已支持状态
     verified=true 表示调用方刚刚已经查证过关注关系，跳过重复查询以加快自动支持 */
  async function activate(verified) {
    if (!verified) {
      const r = await relation();
      if (r.status !== 'ok' || !r.following) {
        if (r.status === 'ok') return { ok: false, reason: 'not-following', text: '验证未通过：尚未关注本作品作者' };
        return { ok: false, reason: r.status, text: r.text };
      }
    }
    st = { status: 'active', at: Date.now(), edition: EDITION, via: 'follow' };
    write();
    emit();
    return { ok: true, info: info() };
  }

  /* 在 OOBE 里点了“暂时不支持” */
  function skip() {
    st = { status: 'inactive', at: 0, edition: EDITION, via: '' };
    write();
    emit();
    return info();
  }
  function reset() { st = { status: 'inactive', at: 0, edition: EDITION, via: '' }; write(); emit(); }

  /* 打开作者主页（必须在用户手势里同步调用 navigate） */
  function openUp() {
    /* 用户准备去关注：进入密集检测模式，关注后返回即刻解锁 */
    fastUntil = Date.now() + 5 * 60 * 1000;
    startWatch();
    if (!window.toy || typeof toy.navigate !== 'function') {
      if (window.Shell) Shell.toast('打开失败', '当前环境不支持跳转，请在哔哩哔哩 App 内搜索「' + UP_NAME + '」。', 'info');
      return;
    }
    const mid = authorCache && authorCache.mid;
    try {
      const r = mid ? toy.navigate({ type: 'space', id: String(mid) }) : toy.navigate({ type: 'search', id: UP_NAME });
      if (r && r.catch) r.catch(() => {});
    } catch (e) {
      if (window.Shell) Shell.toast('打开失败', '请在哔哩哔哩中搜索「' + UP_NAME + '」并关注。', 'info');
    }
  }

  /* ---------- 个性化拦截 ---------- */
  const LABEL = { wallpaper: '桌面背景', accent: '强调色', theme: '主题' };
  function blocked(k) { return !!LABEL[k] && !isActive(); }
  function require(feature) {
    if (isActive()) return true;
    if (window.Shell) {
      Shell.toast('支持作者',
        (feature || '个性化设置') + '需要先支持作者解锁 ' + EDITION + '。',
        'unlock', { duration: 7600, onClick: () => openSettings('支持作者') });
    }
    return false;
  }

  /* ---------- 专业版功能门禁（云存档 / 自动备份 / 模拟器） ---------- */
  /* 本作品只提供专业版：支持作者即视为获得专业版授权，未支持则专业版功能一律不可用 */
  function isPro() { return isActive(); }
  const PRO = {
    cloud: '云存档',
    backup: 'OneDrive 自动备份',
    restore: '云端恢复',
    wineasm: 'Wine 模拟器'
  };
  function requirePro(feature) {
    if (isPro()) return true;
    if (window.Shell) {
      Shell.toast('需要支持作者',
        (feature || PRO.cloud) + '是 ' + EDITION + ' 功能，需要先支持作者才能使用。',
        'unlock', { duration: 8600, onClick: () => openSettings('支持作者') });
    }
    return false;
  }
  function featureText(k) { return PRO[k] || PRO.cloud; }

  /* ---------- 检测关注后自动支持 ----------
     检测到已关注即支持作者，无需手动点“验证”。
     Toy SDK 无关注变化事件，只能主动查 getAuthorRelation()，因此：
       · 页面可见时 4 秒一次高频轮询；
       · 点了“打开作者主页”后 2 秒一次密集检测（持续数分钟）；
       · 切回前台 / 获得焦点 / 页面显示时立即检测。
     一旦支持成功，停止检测并弹出明确的“已支持作者”提示。 */
  const WATCH_MS = 4000;       // 常规轮询间隔
  const FAST_MS = 2000;        // 刚打开作者主页后的密集检测间隔
  function activatedToast() {
    if (!window.Shell) return;
    Shell.toast('已支持作者',
      '检测到你已关注 ' + UP_NAME + '，云存档、模拟器与个性化设置即刻解锁。',
      'unlock', { duration: 9000 });
  }
  async function checkFollowOnce() {
    if (checking || isActive() || !hasSDK()) return;
    checking = true;
    try {
      /* 每轮先做一次作者本人检测（mid / 昵称命中即解锁），兼容 SDK 延迟就绪的情况 */
      const selfHit = await checkAuthorSelf(true);
      if (selfHit) { checking = false; return; }
      const r = await relation();
      if (r.status === 'ok' && r.following && !isActive()) {
        const res = await activate(true);   // 刚查证过关注，直接激活，免去第二次网络往返
        if (res.ok) activatedToast();
      }
    } catch (e) {}
    checking = false;
  }
  function schedule() {
    if (watchTimer) clearTimeout(watchTimer);
    if (!watching) return;
    const ms = Date.now() < fastUntil ? FAST_MS : WATCH_MS;
    watchTimer = setTimeout(async () => {
      if (!watching) return;
      if (isActive()) { stopWatch(); return; }
      if (!document.hidden) await checkFollowOnce();
      schedule();
    }, ms);
  }
  function onVisible() { if (!document.hidden && !isActive()) checkFollowOnce(); }
  function startWatch() {
    if (watching || !hasSDK()) return;
    watching = true;
    checkFollowOnce();                       // 启动即查一次
    schedule();
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', onVisible);
    window.addEventListener('pageshow', onVisible);
  }
  function stopWatch() {
    watching = false;
    if (watchTimer) { clearTimeout(watchTimer); watchTimer = null; }
  }

  /* 打开“设置 → 支持作者” */
  function openSettings(page) {
    page = page || '支持作者';
    const win = document.querySelector('.window[data-app="settings"]');
    if (win && typeof window.openSettingsPage === 'function') { window.openSettingsPage(page); return; }
    if (window.WM) WM.open('settings', { args: { page: page } });
  }

  /* ---------- 全局标记 ---------- */
  function applyUI() {
    const on = isActive();
    document.body.classList.toggle('act-inactive', !on);
    const wm = document.getElementById('act-wm');
    if (wm) wm.classList.toggle('hide', on);
  }

  function boot() {
    applyUI();
    /* 等待 SDK 就绪：先做作者本人检测（命中则直接放行、无需关注），否则再启动关注检测 */
    let tries = 0;
    const waitSDK = setInterval(() => {
      if (hasSDK() || ++tries > 40) {
        clearInterval(waitSDK);
        checkAuthorSelf().then(hit => { if (!hit) startWatch(); });
      }
    }, 500);
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else { boot(); }

  return {
    UP: UP_NAME, EDITION: EDITION, PRO: PRO,
    info, isActive, isPro, isAuthorSelf, relation, author, activate, skip, reset,
    require, requirePro, featureText, blocked, openUp, openSettings, onChange, applyUI, hasSDK, reasonText,
    startWatch, checkFollowOnce, checkAuthorSelf
  };
})();
window.Activation = Activation;
