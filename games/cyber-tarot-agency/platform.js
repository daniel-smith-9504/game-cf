(function () {
  'use strict';

  const key = 'cyber-tarot:bilibili-toy:v1';
  const root = document.documentElement;
  let watching = false;
  let newestGeometry = 0;

  function inset(value) {
    return Number.isFinite(value) && value > 0 ? value : 0;
  }

  function applyGeometry(state) {
    const safe = state && state.safeArea;
    if (!safe) return;
    root.style.setProperty('--host-top', inset(safe.top) + 'px');
    root.style.setProperty('--host-bottom', inset(safe.bottom) + 'px');
    root.style.setProperty('--host-side', Math.max(15, inset(safe.left), inset(safe.right)) + 'px');
  }

  async function geometry() {
    const sdk = window.toy;
    if (!sdk || typeof sdk.getContainerState !== 'function') return;
    const request = ++newestGeometry;
    try {
      if (typeof sdk.isSupport === 'function' && !await sdk.isSupport('getContainerState')) return;
      if (!watching && typeof sdk.onContainerChange === 'function') {
        sdk.onContainerChange(function (state) {
          newestGeometry += 1;
          applyGeometry(state);
        });
        watching = true;
      }
      const state = await sdk.getContainerState();
      if (request === newestGeometry) applyGeometry(state);
    } catch (_) { /* Browser CSS safe areas are the fallback. */ }
  }

  async function load() {
    try {
      const text = localStorage.getItem(key);
      if (!text) return { mode: 'local', raw: null };
      const saved = JSON.parse(text);
      return window.TarotDaily.valid(saved) ? { mode: 'local', raw: saved } : { mode: 'read-failed', raw: null };
    } catch (_) { return { mode: 'read-failed', raw: null }; }
  }

  async function save(state) {
    try {
      localStorage.setItem(key, JSON.stringify(state));
      return true;
    } catch (_) { return false; }
  }

  function haptic(type) {
    if (!document.hidden && typeof navigator.vibrate === 'function' &&
      (!navigator.userActivation || navigator.userActivation.hasBeenActive)) {
      navigator.vibrate(type === 'heavy' ? 22 : type === 'medium' ? 14 : 8);
    }
  }

  const sdkScript = document.getElementById('toy-sdk');
  sdkScript.addEventListener('load', geometry, { once: true });
  window.TarotPlatform = {
    get isHost() { return Boolean(window.toy && window.parent !== window); },
    load, save, geometry, haptic
  };
})();
