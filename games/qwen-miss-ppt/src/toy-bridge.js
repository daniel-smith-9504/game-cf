/**
 * B站 Toy SDK 轻量适配层（按需外部加载，离线 / 无 SDK 时无缝降级）
 */

export function getToyApi() {
  return window.toy || window.Toy?.toy || window.BiliToy || window.__TOY_SDK__ || null;
}

export function initToyBridge({ onResize, onPauseChange, onReady, onPageClose } = {}) {
  const isHttps = location.protocol === 'https:';
  const state = { sdkReady: false, host: 'standalone' };

  function bindSdk() {
    if (state.sdkReady) return true;
    const toy = getToyApi();
    if (!toy) return false;
    state.sdkReady = true;
    state.host = 'bilibili-toy';
    try {
      if (typeof toy.ready === 'function') toy.ready();
      if (typeof toy.onResize === 'function' && onResize) toy.onResize(onResize);
      if (typeof toy.onPause === 'function' && onPauseChange) toy.onPause(() => onPauseChange(true));
      if (typeof toy.onResume === 'function' && onPauseChange) toy.onResume(() => onPauseChange(false));
      if (typeof toy.onPageClose === 'function' && onPageClose) toy.onPageClose(onPageClose);
      if (typeof onReady === 'function') onReady(toy);
    } catch {}
    return true;
  }

  document.addEventListener('visibilitychange', () => {
    if (onPauseChange) onPauseChange(document.hidden);
  });

  if (!bindSdk() && isHttps) {
    const s = document.createElement('script');
    s.id = 'toySDK';
    s.async = true;
    s.src = '../_ext/s1.hdslb.com/bfs/seed/toy/app/sdk/toy-sdk.js';
    s.addEventListener('load', bindSdk, { once: true });
    document.head.appendChild(s);
  }

  return state;
}
