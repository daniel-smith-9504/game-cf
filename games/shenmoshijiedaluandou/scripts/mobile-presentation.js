(() => {
  'use strict';

  const root = document.documentElement;
  const viewportScreen = window.screen || {};
  const touchCapable = (navigator.maxTouchPoints || 0) > 0
    || window.matchMedia?.('(pointer: coarse)')?.matches === true;
  const shortEdge = Math.min(
    Number(viewportScreen.width) || window.innerWidth || 0,
    Number(viewportScreen.height) || window.innerHeight || 0,
  );
  const mobileUserAgent = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '');
  // Local-only preview lets automated responsive checks reproduce Toy's
  // portrait WebView without changing production behavior.
  const localVirtualPreview = /^(?:127\.0\.0\.1|localhost|\[::1\])$/.test(location.hostname)
    && new URLSearchParams(location.search).get('qsd-mobile-preview') === '1';
  if (!localVirtualPreview && (!touchCapable || (!mobileUserAgent && shortEdge >= 900))) return;

  let lastGestureAttempt = -Infinity;
  let lastState = false;
  let lastLockFailure = '';

  function isLandscape() {
    const type = String(viewportScreen.orientation?.type || '');
    return type.startsWith('landscape') || window.innerWidth >= window.innerHeight;
  }

  function publishState(ready, reason = '') {
    lastState = !!ready;
    root.classList.toggle('qsd-mobile-landscape-ready', lastState);
    root.classList.toggle('qsd-mobile-landscape-pending', !lastState);
    // Bilibili's in-app WebView currently exposes no Toy SDK orientation
    // ability and may reject the browser Screen Orientation API. In that
    // locked portrait container rotate the whole stage into a virtual
    // landscape viewport. The class is removed as soon as native landscape
    // really becomes available.
    root.classList.toggle('qsd-mobile-virtual-landscape', !lastState);
    root.classList.remove('qsd-mobile-portrait-fallback');
    root.dataset.qsdMobileOrientation = lastState ? 'landscape' : 'virtual-landscape';
    root.dataset.qsdOrientationLock = lastState
      ? 'landscape'
      : (lastLockFailure || 'pending');
    try {
      window.dispatchEvent(new CustomEvent('qsd:mobile-presentation', {
        detail: {
          landscape: lastState,
          virtualLandscape: !lastState,
          reason: String(reason || ''),
        },
      }));
    } catch (_) {}
    requestAnimationFrame(() => window.QSDLayout?.refresh?.());
    return lastState;
  }

  function requestFullscreenFromGesture() {
    if (document.fullscreenElement || document.webkitFullscreenElement) return null;
    const target = document.documentElement;
    const request = target.requestFullscreen
      || target.webkitRequestFullscreen
      || target.webkitRequestFullScreen;
    if (typeof request !== 'function') return null;
    try {
      return request.call(target, { navigationUI: 'hide' });
    } catch (_) {
      try { return request.call(target); } catch (_) { return null; }
    }
  }

  async function requestLandscape(options = {}) {
    if (isLandscape()) {
      lastLockFailure = '';
      return publishState(true, options.reason);
    }

    // Fullscreen must be requested synchronously inside the input event.  Keep
    // the returned promise, then lock orientation after the container enters it.
    const fullscreenResult = options.allowFullscreen ? requestFullscreenFromGesture() : null;
    if (fullscreenResult && typeof fullscreenResult.then === 'function') {
      try { await fullscreenResult; } catch (_) {}
    }

    const orientation = viewportScreen.orientation;
    if (typeof orientation?.lock === 'function') {
      try {
        await orientation.lock('landscape');
        lastLockFailure = '';
      } catch (error) {
        lastLockFailure = String(error?.name || 'denied').toLowerCase();
      }
    } else {
      lastLockFailure = 'unsupported';
    }
    return publishState(isLandscape(), options.reason);
  }

  function retryFromGesture(event) {
    if (event?.pointerType === 'mouse' || isLandscape()) return;
    const now = performance.now();
    if (now - lastGestureAttempt < 250) return;
    lastGestureAttempt = now;
    void requestLandscape({ allowFullscreen: true, reason: 'gesture' });
  }

  function retryFromLifecycle() {
    if (document.visibilityState === 'hidden') return;
    if (!isLandscape()) void requestLandscape({ allowFullscreen: false, reason: 'lifecycle' });
    else publishState(true, 'lifecycle');
  }

  window.QSDMobilePresentation = Object.freeze({
    requestLandscape,
    isLandscape,
    get ready() { return lastState || isLandscape(); },
  });

  root.classList.add('qsd-mobile-landscape-pending');
  root.classList.add('qsd-mobile-virtual-landscape');
  root.classList.remove('qsd-mobile-portrait-fallback');
  root.dataset.qsdMobileOrientation = 'virtual-landscape';
  root.dataset.qsdOrientationLock = 'pending';
  window.addEventListener('pointerdown', retryFromGesture, { capture: true, passive: true });
  window.addEventListener('touchstart', retryFromGesture, { capture: true, passive: true });
  window.addEventListener('pageshow', retryFromLifecycle, { passive: true });
  window.addEventListener('orientationchange', retryFromLifecycle, { passive: true });
  document.addEventListener('visibilitychange', retryFromLifecycle, { passive: true });
  viewportScreen.orientation?.addEventListener?.('change', retryFromLifecycle, { passive: true });

  // Some installed shells and Android WebViews allow orientation lock without
  // a gesture. Ordinary browsers will reject it and retry on the first touch.
  queueMicrotask(() => { void requestLandscape({ allowFullscreen: false, reason: 'startup' }); });
})();
