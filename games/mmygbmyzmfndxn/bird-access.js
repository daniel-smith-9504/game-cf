(() => {
  'use strict';

  const target = 'BV1aR1czWEqk';
  const baseLoadout = new Set(['standard', 'guard']);
  const coinMinimum = 2;
  const { get, ready, call } = window.multiplierToy;
  const byId = (id) => document.getElementById(id);

  function create(onChange) {
    const dialog = byId('birdGateDialog');
    const entry = byId('birdGateOpen');
    const videoButton = byId('birdGateVideo');
    const checkButton = byId('birdGateCheck');
    const status = byId('birdGateStatus');
    const conditions = [...dialog.querySelectorAll('[data-condition]')];
    const requires = (key) => !baseLoadout.has(key);
    let verified = false;
    let progress = {};
    let message = '等待核验。';
    let epoch = 0;
    let job = null;
    let checkOnReturn = document.hidden;

    function paint() {
      for (const condition of conditions) {
        const value = progress[condition.dataset.condition];
        const met = value === true || (Number.isInteger(value) && value >= coinMinimum);
        condition.toggleAttribute('data-met', met);
        condition.querySelector('output').value = Number.isInteger(value)
          ? `${value} / ${coinMinimum} 币`
          : value === true ? '已完成' : value === false ? '未完成' : '待核验';
      }
      entry.textContent = verified ? '鸟种已解锁' : '解锁鸟种';
      checkButton.disabled = Boolean(job);
      status.textContent = message;
      onChange();
    }

    function invalidate(nextMessage) {
      epoch++;
      job = null;
      verified = false;
      progress = {};
      message = nextMessage;
      paint();
    }

    function verify() {
      if (document.hidden) return Promise.resolve(false);
      if (job) return job;
      const revision = epoch;
      checkOnReturn = false;
      message = '正在核验三连和关注…';
      job = ready().then(async (api) => {
        if (revision !== epoch) return false;
        if (typeof api?.getAuthorRelation !== 'function' || typeof api?.getVideoUserActions !== 'function') {
          verified = false;
          progress = {};
          message = '请在 B 站 Toy 内登录后核验。';
          return false;
        }
        const [relation, actions] = await Promise.allSettled([
          call(() => api.getAuthorRelation()),
          call(() => api.getVideoUserActions({ videos: [{ bvid: target }] }))
        ]);
        if (revision !== epoch) return false;
        if (api !== get()) {
          verified = false;
          progress = {};
          message = 'Toy 会话已变更，请重新检查。';
          return false;
        }
        const follow = relation.value;
        const video = actions.value;
        const item = ['ok', 'partial'].includes(video?.status) && Array.isArray(video.items)
          ? video.items.find((entry) => entry?.bvid === target)
          : null;
        const following = follow?.status === 'ok' ? follow.data?.isFollowing : undefined;
        const interaction = item?.status === 'ok' ? item : {};
        progress = {
          following: typeof following === 'boolean' ? following : undefined,
          liked: typeof interaction.liked === 'boolean' ? interaction.liked : undefined,
          coins: Number.isInteger(interaction.coinCount) && interaction.coinCount >= 0 ? interaction.coinCount : undefined,
          favorited: typeof interaction.favorited === 'boolean' ? interaction.favorited : undefined
        };
        verified = progress.following === true && progress.liked === true && progress.coins >= coinMinimum && progress.favorited === true;
        const states = [follow?.status, video?.status, item?.status];
        if (verified) message = '已解锁全部 8 种小鸟。';
        else if (states.includes('author_mismatch')) message = 'Toy 无法核验这条视频，请检查视频与 Toy 作者的归属。';
        else if (states.includes('unauthorized') || states.includes('unsupported')) message = '请在 B 站 Toy 内登录后核验。';
        else if (Object.values(progress).includes(undefined)) message = '暂时无法核验全部条件，请稍后重试。';
        else message = '完成上方未满足的条件，再回来检查。';
        return verified;
      }).finally(() => {
        if (revision !== epoch) return;
        job = null;
        paint();
      });
      paint();
      return job;
    }

    function open() {
      if (!document.querySelector('dialog[open]')) dialog.showModal();
    }

    async function goToVideo() {
      const api = get();
      if (typeof api?.navigate !== 'function') {
        message = '请在 B 站 Toy 内打开视频。';
        paint();
        return;
      }
      checkOnReturn = true;
      invalidate('请在视频页完成三连，关注作者后返回游戏。');
      const revision = epoch;
      try {
        const navigation = api.navigate({ type: 'video', id: target });
        await call(() => navigation);
      } catch {
        if (revision !== epoch || !checkOnReturn) return;
        checkOnReturn = false;
        message = '暂时无法打开视频，请稍后重试。';
        paint();
      }
    }

    function leave() {
      checkOnReturn = true;
      invalidate('返回游戏后会重新核验。');
    }

    function resume() {
      if (checkOnReturn && !document.hidden) verify();
    }

    entry.addEventListener('click', open);
    byId('birdGateClose').addEventListener('click', () => dialog.close());
    checkButton.addEventListener('click', verify);
    videoButton.addEventListener('click', goToVideo);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) leave();
      else resume();
    });
    window.addEventListener('pagehide', leave);
    window.addEventListener('pageshow', resume);
    window.addEventListener('focus', resume);
    verify();

    return { open, verify, requires, allowed: (key) => !requires(key) || verified };
  }

  window.multiplierBirdAccess = { create };
})();
