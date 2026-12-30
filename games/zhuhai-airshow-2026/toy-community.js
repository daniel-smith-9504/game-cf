(() => {
  // 作者主页使用该 Toy 发布账号的 MID，三连奖励按下方 BV 号核验。
  const authorMid = '508370718';
  const videoBvid = 'BV1yUUazzE6j';
  const hasVideo = /^BV[0-9A-Za-z]{10}$/.test(videoBvid);
  const aircraft = window.AirshowCatalog.aircraft;
  const rewards = {
    follow: { label: '关注', planes: aircraft.filter(item => item.name.startsWith('歼-') && item.id !== 'j10c').map(item => item.id) },
    like: { label: '点赞', mode: 'escort' },
    coin: { label: '投币', mode: 'survival' },
    favorite: { label: '收藏', mode: 'duel' }
  };
  const videoKeys = ['like', 'coin', 'favorite'];
  const rewardKeys = hasVideo ? Object.keys(rewards) : ['follow'];
  const storageKey = key => 'airshow_' + (key === 'follow' ? authorMid : videoBvid) + '_' + key;
  const $ = id => document.getElementById(id);
  const dialog = $('rewards-dialog');
  const intro = $('rewards-intro');
  const defaultIntro = intro.textContent;
  const progress = $('reward-progress');
  const sdkScript = $('toy-sdk');
  progress.max = rewardKeys.length;
  const granted = new Set();
  const available = new Set();
  const backoff = new Map();
  let claiming = '';
  let refreshing;
  let returnFromHost = false;
  let restoring;
  let restored = false;
  let welcomed = false;
  let feedback = '';
  let feedbackTone = '';
  let ready = false;

  for (const [key, { label, planes, mode }] of Object.entries(rewards)) {
    const row = document.createElement('li');
    const title = document.createElement('strong');
    title.textContent = key === 'follow' ? '关注作者' : '视频' + label;
    const description = document.createElement('span');
    const names = (planes || []).map(id => aircraft.find(item => item.id === id).name);
    description.textContent = mode ? '解锁「' + window.AirshowFreeFlight.names[mode] + '」'
      : '靶机对抗等六项挑战、预设航线、航展挑战、航展排行榜，以及' + names.join('、');
    const status = document.createElement('button');
    status.id = 'reward-state-' + key;
    status.className = 'reward-state';
    status.type = 'button';
    status.addEventListener('click', () => {
      if (available.has(key)) claim(key);
      else if (key === 'follow') visit('space', authorMid);
      else if (hasVideo) visit('video', videoBvid);
    });
    row.append(title, description, status);
    $('reward-list').append(row);
  }

  const pending = () => rewardKeys.some(key => !granted.has(key));

  function paint() {
    for (const key of Object.keys(rewards)) {
      const earned = granted.has(key);
      const unavailable = key !== 'follow' && !hasVideo;
      const canClaim = !earned && available.has(key);
      const status = $('reward-state-' + key);
      status.textContent = earned ? '已领取' : claiming === key ? '领取中…' : canClaim ? '领取奖励'
        : unavailable ? '视频待配置' : '未' + rewards[key].label;
      status.disabled = earned || unavailable || (canClaim && Boolean(claiming));
      status.classList.toggle('reward-claim', canClaim);
      status.classList.toggle('reward-pending', canClaim && !claiming);
      if (status.disabled) status.removeAttribute('aria-label');
      else if (canClaim) status.setAttribute('aria-label', '领取' + rewards[key].label + '奖励');
      else status.setAttribute('aria-label', status.textContent + '，' + (key === 'follow' ? '去关注作者' : '打开航展视频'));
      status.parentElement.classList.toggle('earned', earned);
    }
    progress.value = granted.size;
    $('reward-count').textContent = '已领取 ' + granted.size + '/' + rewardKeys.length;
    $('menu-rewards').classList.toggle('reward-pending', pending());
    const status = $('reward-status');
    status.dataset.tone = feedbackTone;
    if (status.textContent !== feedback) {
      status.textContent = feedback;
      // 手机清单独立滚动，新反馈在顶部显示，按钮保持原位。
      if (feedback && dialog.open) status.parentElement.scrollTop = 0;
    }
  }

  function open(reason = '') {
    intro.textContent = reason || defaultIntro;
    welcomed = true;
    paint();
    if (!dialog.open) {
      dialog.showModal();
      refresh();
    }
  }

  function maybeWelcome() {
    if (ready && !restoring && !welcomed && !document.hidden && pending() &&
        !document.querySelector('dialog[open]') && !$('home-screen').hidden) open();
  }

  function failure(code) {
    if (Number(code) === 307044) return 'B站服务繁忙，请稍后重试。';
    if (['not_logged_in', 'unauthorized'].includes(code)) return '请在哔哩哔哩登录后重新领取。';
    if (['denied', 'permission_denied'].includes(code)) return '互动读取权限未开启，可授权后重新领取。';
    return '暂时无法核验，可稍后在哔哩哔哩 Toy 中重试。';
  }

  async function request(method, ...args) {
    // 平台限流后按接口延长可重试间隔。
    const last = backoff.get(method);
    if (last?.until > Date.now()) throw last.error;
    try {
      const value = await window.toy[method](...args);
      backoff.delete(method);
      return value;
    } catch (error) {
      if (Number(error?.code) === 307044) {
        const delay = Math.min((last?.delay || 1000) * 2, 30000);
        backoff.set(method, { delay, until: Date.now() + delay, error });
      }
      throw error;
    }
  }

  function unlock(keys) {
    const count = granted.size;
    keys.forEach(key => granted.add(key));
    if (count !== granted.size) window.dispatchEvent(new Event('airshow-rewards-change'));
  }

  const followsAuthor = relation => relation?.status === 'ok' &&
    (relation.data?.isFollowing === true || relation.data?.isAuthor === true);

  function restore(sdk, manual = false) {
    if (restoring || restored || !sdk?.getCloudStorage) return restoring;
    // 进场只恢复已有领取记录，网页端不支持云存档时不主动唤起 App。
    restoring = Promise.resolve().then(async () => {
      if (!manual && sdk.isSupport && !await sdk.isSupport('getCloudStorage')) return;
      // 原三连机型已免费，玩法奖励只恢复当前视频的领取记录。
      const saved = await request('getCloudStorage', rewardKeys.map(storageKey));
      unlock(videoKeys.filter(key => hasVideo && saved?.[storageKey(key)] === '1'));
      if (saved?.[storageKey('follow')] === '1' && followsAuthor(await request('getAuthorRelation'))) unlock(['follow']);
      restored = true;
    }).catch(() => { /* 点击领取时仍可重试。 */ }).finally(() => { restoring = null; paint(); });
    return restoring;
  }

  async function readActions(group, passive = false) {
    const method = group === 'follow' ? 'getAuthorRelation' : 'getVideoUserActions';
    const sdk = window.toy;
    if (passive && (!sdk?.[method] || (sdk.isSupport && !await sdk.isSupport(method)))) return null;
    if (group === 'follow') {
      const result = await request(method);
      if (result?.status !== 'ok') throw Object.assign(new Error(), { type: result?.status });
      return { follow: followsAuthor(result) };
    }
    const result = await request(method, { videos: [{ bvid: videoBvid }] });
    const item = ['ok', 'partial'].includes(result?.status) && result.items?.find(entry => entry.bvid === videoBvid);
    if (item?.status !== 'ok') throw Object.assign(new Error(), { type: item?.status || result?.status });
    return { like: item.liked === true, coin: Number.isInteger(item.coinCount) && item.coinCount > 0,
      favorite: item.favorited === true };
  }

  function refresh() {
    if (refreshing || claiming || !pending() || !dialog.open || document.hidden) return;
    // 返回游戏后只读互动状态，发放奖励仍需要点击对应按钮。
    returnFromHost = false;
    refreshing = Promise.allSettled([
      granted.has('follow') ? null : readActions('follow', true),
      hasVideo && videoKeys.some(key => !granted.has(key)) ? readActions('video', true) : null
    ]).then(results => {
      for (const result of results) {
        for (const [key, earned] of Object.entries(result.value || {})) {
          if (earned && !granted.has(key)) available.add(key);
          else available.delete(key);
        }
      }
    }).finally(() => { refreshing = null; paint(); });
  }

  async function claim(key) {
    if (claiming || granted.has(key) || !available.has(key)) return;
    claiming = key;
    feedback = '';
    feedbackTone = '';
    paint();
    try {
      await refreshing;
      await restore(window.toy, true);
      if (!granted.has(key)) {
        const verified = await readActions(key === 'follow' ? 'follow' : 'video');
        if (!verified[key]) {
          available.delete(key);
          feedback = '请先完成' + rewards[key].label + '，再回来领取。';
          return;
        }
        await request('setCloudStorage', { [storageKey(key)]: '1' });
        unlock([key]);
      }
      available.delete(key);
      feedback = '已领取' + rewards[key].label + '奖励。';
      feedbackTone = 'success';
    } catch (error) {
      feedback = '暂未领取。' + failure(error?.code || error?.type);
      feedbackTone = 'error';
    } finally {
      claiming = '';
      paint();
    }
  }

  function visit(type, id) {
    // 从点击事件直接调用宿主导航，保留用户手势。
    if (!window.toy?.navigate) {
      feedback = '请在哔哩哔哩 Toy 中打开作者主页或视频。';
      feedbackTone = 'error';
      paint();
      return;
    }
    returnFromHost = true;
    try {
      Promise.resolve(window.toy.navigate({ type, id })).catch(navigationFailed);
    } catch { navigationFailed(); }
  }

  function navigationFailed() {
    returnFromHost = false;
    feedback = '当前环境无法打开，请在哔哩哔哩 Toy 中重试。';
    feedbackTone = 'error';
    paint();
  }

  window.addEventListener('airshow-devicechange', maybeWelcome);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) return;
    if (dialog.open) refresh();
    else maybeWelcome();
  });
  window.addEventListener('focus', () => { if (returnFromHost) refresh(); });
  async function showMobileAppGuide() {
    const root = document.documentElement;
    const path = location.pathname;
    // 正式作品在发布页内使用独立的 Toy 内容域名，SDK 把引导交给外层页面。
    const publishedPage = (location.hostname === 'www.bilibili.com' && window.top === window) ||
      (location.hostname === 'www.bilibilitoy.com' && window.top !== window);
    if (location.protocol !== 'https:' || !publishedPage ||
        !path.startsWith('/toy/') || path.startsWith('/toy/preview/') ||
        root.dataset.toyApp === 'true' || /BiliApp/i.test(navigator.userAgent) ||
        !/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent)) return;

    const key = 'airshow-mobile-app-guide-seen';
    try { if (sessionStorage.getItem(key) === '1') return; } catch { /* 存储不可用时仍可显示。 */ }
    if (!window.toy) {
      await new Promise(resolve => {
        const timer = setTimeout(finish, 1800);
        function finish() {
          clearTimeout(timer);
          sdkScript.removeEventListener('load', finish);
          sdkScript.removeEventListener('error', finish);
          resolve();
        }
        sdkScript.addEventListener('load', finish);
        sdkScript.addEventListener('error', finish);
      });
    }
    if (!window.toy?.getAuthorRelation || root.dataset.toyApp === 'true' ||
        $('flight-deck').dataset.phase !== 'idle' || document.querySelector('dialog[open]')) return;
    try { sessionStorage.setItem(key, '1'); } catch { /* 本次载入仍只调用一次。 */ }
    // 手机站外浏览器会由 Toy SDK 显示原生打开 App 的提示。
    try { await window.toy.getAuthorRelation(); } catch { /* 引导不可用时继续进入游戏。 */ }
  }

  async function start() {
    ready = true;
    await restore(window.toy);
    paint();
    if (dialog.open) refresh();
    else maybeWelcome();
  }
  sdkScript.addEventListener('load', () => { if (ready) start(); }, { once: true });
  window.AirshowCommunity = {
    start, showMobileAppGuide,
    follows: () => granted.has('follow'),
    videoLock(mode) {
      const key = videoKeys.find(key => rewards[key].mode === mode);
      return key && !granted.has(key) ? rewards[key].label : '';
    },
    lockFor(id) {
      return rewards.follow.planes.includes(id) && !granted.has('follow') ? '关注解锁' : '';
    },
    open, request
  };
})();
