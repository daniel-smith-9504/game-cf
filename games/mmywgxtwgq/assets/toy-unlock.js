(() => {
  'use strict';
  const VIDEO = 'BV1zyy6z6EwX';
  const REQUIRED_COINS = 2;
  const SDK_URL = '../_ext/s1.hdslb.com/bfs/seed/toy/app/sdk/toy-sdk.js';
  const localPreview = location.protocol === 'file:' ||
    ['localhost', '127.0.0.1', '[::1]', '0.0.0.0'].includes(location.hostname);

  const statusMessages = {
    unauthorized: '请先登录 B 站账号，再检查解锁。',
    denied: '当前账号未授权读取互动状态，请从 B 站 Toy 重新打开。',
    unsupported: '请在支持互动验证的 B 站 Toy 中打开。前三个琴键可直接玩。',
    toy_context_unavailable: '请从 B 站 Toy 页面打开游戏，再检查互动状态。',
    author_mismatch: '指定视频需要由这个 Toy 的作者投稿或共创，才能验证三连。',
    video_not_found: '找不到指定视频，请检查视频是否已发布。',
    video_invisible: '当前账号无法查看指定视频。',
    unavailable: 'B 站暂时无法查询互动状态，请稍后重试。',
    timeout: 'B 站验证超时，请重试。',
    invalid_response: 'B 站返回的互动状态不完整，请重新检查。'
  };

  function withTimeout(call, milliseconds) {
    let timer;
    const deadline = new Promise((_, reject) => {
      timer = setTimeout(() => reject({type: 'timeout'}), milliseconds);
    });
    return Promise.race([Promise.resolve().then(call), deadline]).finally(() => clearTimeout(timer));
  }

  let sdkLoading;
  async function getSDK() {
    if (localPreview) throw {type: 'unsupported'};
    if (window.toy) return window.toy;
    if (!sdkLoading) {
      const script = document.createElement('script');
      script.src = SDK_URL;
      script.async = true;
      sdkLoading = withTimeout(() => new Promise((resolve, reject) => {
        script.onload = resolve;
        script.onerror = () => reject({type: 'unavailable'});
        document.head.append(script);
      }), 4500).catch(error => {
        script.remove();
        throw error;
      }).finally(() => { sdkLoading = null; });
    }
    await sdkLoading;
    return window.toy;
  }

  function blankState() {
    return {allowed: false, checking: false, follow: null, liked: null, coins: null, favorite: null,
      checkedAt: -Infinity, message: ''};
  }

  function statusOf(result, response) {
    if (result.status === 'rejected') return result.reason?.type ?? result.reason?.code;
    return response?.status && response.status !== 'ok' && response.status !== 'partial'
      ? response.status : 'invalid_response';
  }

  window.createFrogToyGate = onChange => {
    let state = blankState();
    let epoch = 0;
    let job;
    function publish(next) {
      state = next;
      onChange(next);
    }
    function invalidate() {
      epoch++;
      job = null;
      publish(blankState());
    }
    function check() {
      if (job) return job;
      const revision = epoch;
      const run = async () => {
        const next = blankState();
        try {
          const sdk = await getSDK();
          if (revision !== epoch) return false;
          if (typeof sdk?.getAuthorRelation !== 'function' || typeof sdk?.getVideoUserActions !== 'function') {
            throw {type: 'unsupported'};
          }
          const [followResult, videoResult] = await Promise.allSettled([
            withTimeout(() => sdk.getAuthorRelation(), 10000),
            withTimeout(() => sdk.getVideoUserActions({videos: [{bvid: VIDEO}]}), 10000)
          ]);
          const relation = followResult.value;
          const video = videoResult.value;
          const item = Array.isArray(video?.items) ? video.items.find(row => row?.bvid === VIDEO) : null;
          if (relation?.status === 'ok' && typeof relation.data?.isFollowing === 'boolean') {
            next.follow = relation.data.isFollowing;
          }
          const validVideo = video?.status === 'ok' || video?.status === 'partial';
          if (validVideo && item?.status === 'ok') {
            next.liked = typeof item.liked === 'boolean' ? item.liked : null;
            next.favorite = typeof item.favorited === 'boolean' ? item.favorited : null;
            next.coins = Number.isInteger(item.coinCount) && item.coinCount >= 0 ? item.coinCount : null;
          }
          const issues = [];
          if (next.follow === null) issues.push(statusOf(followResult, relation));
          if (next.liked === null || next.favorite === null || next.coins === null) {
            issues.push(statusOf(videoResult, validVideo ? item : video));
          }
          next.message = [...new Set(issues.map(messageFor))].join(' ');
          next.allowed = next.follow === true && next.liked === true &&
            next.favorite === true && next.coins !== null && next.coins >= REQUIRED_COINS;
          if (next.allowed) next.checkedAt = performance.now();
        } catch (error) {
          next.message = messageFor(error?.type ?? error?.code);
        }
        if (revision !== epoch) return false;
        publish(next);
        return next.allowed;
      };
      job = Promise.resolve().then(run).finally(() => {
        if (revision === epoch) job = null;
      });
      publish({...blankState(), checking: true});
      return job;
    }
    function navigate() {
      const sdk = window.toy;
      if (localPreview || typeof sdk?.navigate !== 'function') throw {type: 'unsupported'};
      // Keep this call synchronous with the video button's actual click.
      return sdk.navigate({type: 'video', id: VIDEO});
    }
    return {get state() { return state; }, check, invalidate, navigate};
  };

  function messageFor(status) {
    return Object.prototype.hasOwnProperty.call(statusMessages, status)
      ? statusMessages[status] : '互动状态查询失败，请稍后重试。';
  }

  window.frogToy = {localPreview, getSDK};
  if (!localPreview) void getSDK().catch(() => {});
})();
