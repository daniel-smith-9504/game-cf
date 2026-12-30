(function (root) {
  'use strict';
  var sdk = null, changed = function () {}, ticket = 0, preparing = null, canNavigate = false;
  var state = { capability: 'loading', status: -1, pending: false, querying: false, notice: '' };
  function inspect() { return Object.assign({}, state); }
  function publish() { changed(inspect()); }
  async function refresh() {
    if (state.capability !== 'ready' || state.pending || state.querying) return inspect();
    var current = ++ticket; state.querying = true; publish();
    try {
      var result = await root.RageToy.limited(sdk.getAuthorRelation());
      if (current !== ticket) return inspect();
      state.status = result && result.status === 'ok' && result.data && typeof result.data.isFollowing === 'boolean' ? (result.data.isFollowing ? 1 : 0) : -1;
      state.notice = state.status === 1 ? '已关注，可以领取陪伴小蜜蜂。' : state.status === 0 ? '去作者主页关注，返回后点刷新状态，再领取。' : '当前无法确认关注关系，请登录B站后刷新。';
    } catch (error) { if (current === ticket) { state.status = -1; state.notice = '关注关系读取失败，请稍后刷新；不会凭跳转发宠物。'; } }
    finally { if (current === ticket) { state.querying = false; publish(); } }
    return inspect();
  }
  async function prepare() {
    state.capability = 'loading'; publish(); sdk = await root.RageToy.ready();
    canNavigate = await root.RageToy.support('navigate');
    state.capability = await root.RageToy.support('getAuthorRelation') ? 'ready' : 'browser';
    state.notice = state.capability === 'ready' ? '' : '当前环境无法读取B站关注关系，游戏仍可正常游玩。';
    publish(); if (state.capability === 'ready') await refresh(); return inspect();
  }
  function init(listener) { if (listener) changed = listener; if (!preparing) preparing = prepare().then(function (v) { preparing = null; return v; }); return preparing; }
  async function follow() {
    if (state.pending) return { kind: 'busy' };
    if (state.status === 1) return { kind: 'already' };
    var mid = root.RageToyConfig && root.RageToyConfig.authorMid;
    if (!sdk || !canNavigate || !/^[1-9][0-9]*$/.test(mid || '')) { state.notice = '作者主页暂不可用，可稍后刷新关注状态。'; publish(); return { kind: 'unavailable' }; }
    ++ticket; state.querying = false; state.pending = true; publish();
    try {
      // Do not await capability/network work before this gesture-bound call.
      await sdk.navigate({ type: 'space', id: mid });
      state.notice = '已打开作者主页；返回后刷新真实关注状态，再领取。'; return { kind: 'returned' };
    } catch (error) { state.notice = '未打开作者主页，可重试或稍后刷新状态。'; return { kind: 'failed' }; }
    finally { state.pending = false; publish(); }
  }
  root.RageFollow = { init: init, refresh: refresh, retry: function () { return state.capability === 'ready' ? refresh() : init(); }, follow: follow, inspect: inspect };
}(window));
