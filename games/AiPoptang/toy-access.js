// Toy checks relations with the publishing account. Publish with this UID.
const GARDEN_TOY = Object.freeze({
  author: '508370718',
  bvid: 'BV1ZnUazZEyP',
});

window.createGardenAccess = function (getSdk, notify) {
  'use strict';
  const {author, bvid} = GARDEN_TOY;
  const hasVideo = /^BV[0-9A-Za-z]{10}$/.test(bvid);
  const by = id => document.getElementById(id);
  const dialog = by('unlock'), retry = by('unlock-refresh'), go = by('unlock-go');
  const message = by('unlock-message');
  let target = '', pending = null, nav = null;
  const matching = () => target === 'quick' || target === 'queue';
  const needsFollow = () => matching() || target === 'room' || target === 'create' || target === 'follow';
  const inMenu = () => ['menu','wardrobe'].includes(by('stage').dataset.screen) && !document.hidden;

  async function read(sdk, name, params) {
    let timer;
    try {
      const task = async () => {
        if (typeof sdk?.[name] !== 'function' || !await sdk.isSupport(name)) return null;
        return params ? sdk[name](params) : sdk[name]();
      };
      return await Promise.race([task(),new Promise(resolve => {
        timer = setTimeout(() => resolve(null), 4000);
      })]);
    } catch { return null; }
    finally { clearTimeout(timer); }
  }

  async function verify() {
    const sdk = await getSdk();
    nav = typeof sdk?.navigate === 'function' ? sdk : null;
    const [relation, actions] = await Promise.all([
      read(sdk, 'getAuthorRelation'),
      hasVideo ? read(sdk, 'getVideoUserActions', {videos:[{bvid}]}) : null
    ]);
    const data = relation?.status === 'ok' ? relation.data : null;
    const wrongAuthor = data?.authorMid != null && String(data.authorMid) !== author;
    const own = !wrongAuthor && data?.isAuthor === true;
    const item = Array.isArray(actions?.items) ? actions.items.find(x => x?.bvid === bvid) : null;
    const following = !wrongAuthor && data?.isFollowing === true;
    const triple = !wrongAuthor && hasVideo && item?.status === 'ok' &&
      item.liked === true && Number.isInteger(item.coinCount) && item.coinCount > 0 && item.favorited === true;
    if (!inMenu()) return;
    // Home badges report actual actions. Only gated game actions resume navigation.
    const social = target === 'follow' || target === 'triple';
    const granted = dialog.open && ((needsFollow() ? following : triple) || (!social && own));
    const resume = granted && !social ? target : '';
    if (granted) dialog.close();
    notify(following, triple, resume, own);
    if (!dialog.open) return;
    const status = needsFollow() ? relation?.status : (item?.status ?? actions?.status);
    const unavailable = (target === 'follow' && own) || (!needsFollow() && !hasVideo);
    go.hidden = wrongAuthor || unavailable;
    retry.hidden = unavailable;
    if (wrongAuthor) message.textContent = '发布账号与配置不一致，请联系作者。';
    else if (own && unavailable) message.textContent = '作者账号已开放快速匹配、自建房和全部角色。';
    else if (!needsFollow() && !hasVideo) message.textContent = '视频发布后可三连解锁全部角色。目前可以使用 GPT 白龙少女出战。';
    else if (status === 'unauthorized') message.textContent = '请先登录哔哩哔哩，再返回游戏重新检测。';
    else if (status !== 'ok' || !(needsFollow() ? data : item)) message.textContent = '暂时无法核实，请在哔哩哔哩内打开游戏后重试。';
    else if (matching()) message.textContent = '关注 UP 主后，返回游戏即可快速匹配。';
    else if (needsFollow()) message.textContent = target === 'follow' ? '前往 UP 主主页（UID ' + author + '）关注后，返回即可解锁快速匹配和玩家自建房。' : '关注 UP 主后，返回游戏即可开房。';
    else {
      const missing = [];
      if (!item.liked) missing.push('点赞');
      if (!(item.coinCount > 0)) missing.push('投币');
      if (!item.favorited) missing.push('收藏');
      message.textContent = missing.length ? '还差' + missing.join('、') + '，完成后返回游戏即可解锁。' : '暂时无法核实，请重新检测。';
    }
  }

  function refresh() {
    if (!inMenu()) return;
    if (!pending) {
      retry.disabled = true;
      pending = verify().catch(() => {
        if (dialog.open) message.textContent = '检测失败，请稍后重试。';
      }).finally(() => { pending = null; retry.disabled = false; });
    }
    return pending;
  }
  function show(request) {
    if (dialog.open || !inMenu()) return;
    target = request;
    by('unlock-title').textContent = matching() ? '关注解锁匹配' : target === 'follow' ? '关注 UP 主' : (target === 'triple' ? '一键三连' : (needsFollow() ? '关注解锁开房' : '三连解锁角色'));
    message.textContent = '正在检测…';
    go.textContent = needsFollow() ? '去关注' : '去三连';
    go.hidden = true;
    retry.hidden = !needsFollow() && !hasVideo;
    dialog.showModal();
    by('unlock-title').focus({preventScroll:true});
    refresh();
  }
  go.onclick = async () => {
    const type = needsFollow() ? 'space' : 'video';
    const id = needsFollow() ? author : bvid;
    if (go.hidden || go.disabled) return;
    go.disabled = true;
    try {
      if (nav) await nav.navigate({type,id});
      else window.open((type === 'space' ? 'https://space.bilibili.com/' : 'https://www.bilibili.com/video/') + id,
        '_blank','noopener,noreferrer');
    } catch {
      message.textContent = '请在哔哩哔哩打开' + (type === 'space' ? ' UP 主主页 UID ' : '视频 ') + id + '，完成后返回检测。';
    } finally { go.disabled = false; }
  };
  by('unlock-close').onclick = () => dialog.close();
  dialog.addEventListener('close', () => { target = ''; by('canvas').focus({preventScroll:true}); });
  dialog.addEventListener('keydown', event => event.stopPropagation());
  retry.onclick = () => { message.textContent = '正在检测…'; refresh(); };
  window.addEventListener('focus',refresh);
  window.addEventListener('pageshow',refresh);
  window.addEventListener('toy-sdk-ready',refresh);
  document.addEventListener('visibilitychange',refresh);
  return {show, refresh};
};
