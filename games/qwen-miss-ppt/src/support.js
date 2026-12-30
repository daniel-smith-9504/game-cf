// 仅填写本作的 BV。跳转和核验共用同一个目标。
const VIDEO = 'BV1vfm9zEEd3';
const AUTHOR = '3706971379206933';
const configured = /^BV1[0-9A-Za-z]{9}$/.test(VIDEO);
const $ = id => document.getElementById(id);
const sdk = () => window.toy || window.Toy?.toy;

async function query(method, options) {
  let timer;
  const api = sdk();
  if (typeof api?.[method] !== 'function') throw new Error('请从 B 站 Toy 打开，稍后重试');
  try {
    return await Promise.race([
      options ? api[method](options) : api[method](),
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error('验证超时')), 6500);
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}

export function createSupport({ pause, backHome, resume }) {
  const dialog = $('support');
  const follow = $('visit-author');
  const video = $('visit-video');
  const check = $('support-check');
  const note = message => { $('support-status').textContent = message; };
  let required = false;
  let request = 0;
  let refreshTimer;
  let unlocked = false;
  const needsCheck = state => !unlocked && state.totalPages >= 10000;

  if (configured) {
    $('video-note').textContent = '长按点赞三连；没币点赞+收藏（二连）即可';
    video.disabled = false;
    video.textContent = '去三连';
  }

  function close() {
    ++request;
    clearTimeout(refreshTimer);
    dialog.close();
    if (required && !unlocked) backHome();
    else resume();
  }

  async function verify() {
    const token = ++request;
    check.disabled = true;
    note('正在核对 B 站互动状态…');
    const [rel, actions] = await Promise.allSettled([
      query('getAuthorRelation'),
      configured ? query('getVideoUserActions', { videos: [{ bvid: VIDEO }] }) : null,
    ]);
    if (!dialog.open || request !== token) return;
    check.disabled = false;
    const data = rel.value?.status === 'ok' ? rel.value.data : null;
    const author = data?.isAuthor === true;
    const following = data?.isFollowing === true;
    const items = actions.value?.items;
    const item = Array.isArray(items) && items.find(v => v?.bvid === VIDEO && v.status === 'ok');
    const known = typeof item?.liked === 'boolean' && typeof item.favorited === 'boolean' &&
      Number.isInteger(item.coinCount) && item.coinCount >= 0;
    const liked = known && item.liked;
    const coined = known && item.coinCount >= 1;
    const favorited = known && item.favorited;
    const actionsDone = (liked ? 1 : 0) + (coined ? 1 : 0) + (favorited ? 1 : 0);
    const triple = configured && actionsDone >= 3;
    const videoOk = configured && actionsDone >= 2;
    follow.textContent = author ? '作者本人' : following ? '已关注 ✓' : '去关注';
    if (configured) video.textContent = triple ? '已三连 ✓' : videoOk ? '已二连 ✓' : '去三连';
    if (author || (following && videoOk)) {
      unlocked = true;
      note(author ? '已确认作者身份' : triple ? '三连验证通过，感谢支持！' : '二连验证通过，感谢支持！');
      if (required) close();
      return;
    }
    const videoHint = !known || videoOk ? ''
      : actionsDone === 0 ? '还需给视频三连或点赞+收藏（二连）'
      : coined ? '还需再点赞或收藏（凑齐二连）'
      : liked ? '还需收藏（有币也可投币）'
      : '还需点赞（有币也可投币）';
    const error = rel.reason || actions.reason;
    if (error?.code === -101 || error?.type === 'not_logged_in') note('请先登录 B 站，再重新验证。');
    else if (error?.code === 307044) note('验证次数过多，请稍后重试。');
    else if (typeof data?.isFollowing !== 'boolean') note('暂时无法确认关注状态，请在 B 站登录后重试。');
    else if (!configured) note((following ? '已关注。' : '') + '视频上线后再回来完成点赞支持吧。');
    else if (!known) note('暂时查不到视频互动状态，请稍后重试。');
    else note([following ? '' : '请关注作者', videoHint].filter(Boolean).join('，') + '。');
  }

  function open(lock = false) {
    if (dialog.open) return;
    required = lock;
    const saved = pause();
    $('support-title').textContent = lock ? '解锁完整体验' : '支持大小姐';
    $('support-desc').textContent = lock
      ? ((saved ? '进度已自动保存！' : '本机保存失败，请勿关闭页面。') + '关注作者并给视频三连（没币点赞+收藏二连即可），即可继续狂切！')
      : '喜欢这款游戏的话，欢迎关注作者并给视频三连或点赞+收藏支持一下～';
    $('support-back').textContent = lock ? '返回首页' : '返回';
    dialog.showModal();
    verify();
  }

  function visit(type, id) {
    const fallback = () => note(type === 'space' ? '请在 B 站搜索「AI编程大狮子」并关注。' : '请在 B 站搜索 ' + id + '，长按点赞三连（没币点赞+收藏即可）。');
    try {
      Promise.resolve(sdk().navigate({ type, id })).then(result => {
        if (result?.status && result.status !== 'ok') fallback();
      }, fallback);
    } catch { fallback(); }
  }

  follow.onclick = () => visit('space', AUTHOR);
  video.onclick = () => { if (configured) visit('video', VIDEO); };
  $('support-close').onclick = $('support-back').onclick = close;
  dialog.oncancel = event => { event.preventDefault(); close(); };
  check.onclick = verify;
  document.querySelectorAll('[data-support]').forEach(btn => { btn.onclick = () => open(); });
  function onReturn() {
    if (!dialog.open || document.hidden) return;
    clearTimeout(refreshTimer);
    refreshTimer = setTimeout(() => { if (dialog.open) verify(); }, 350);
  }
  document.addEventListener('visibilitychange', onReturn);
  window.addEventListener('focus', onReturn);
  return { needsCheck, open, get visible() { return dialog.open; } };
}
