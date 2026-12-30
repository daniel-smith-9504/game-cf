(function initPlatformAdapter(root) {
  'use strict';
  const desktop = root.qsdDesktop || null;
  const android = root.QSDAndroid || null;
  const kind = desktop ? 'steam' : android ? 'android' : root.wx ? 'wechat' : root.bl ? 'bilibili' : 'web';
  let currentEnvelope = null;
  let flushTimer = 0;
  let flushInFlight = null;
  let flushRequested = false;
  let applyingCloud = false;

  const bridge = desktop || {
    platform: { info: async () => ({ kind: 'web', steamAvailable: false }) },
    save: { load: async () => null, write: async envelope => ({ ok: true, envelope }) },
    achievements: { unlock: async () => true, progress: async () => true },
    app: {
      exit: () => android?.exit?.() || root.close(),
      toggleFullscreen: async () => false,
      getDisplaySettings: async () => ({
        mode: document.fullscreenElement ? 'borderless' : 'windowed',
        resolution: { width: root.innerWidth, height: root.innerHeight },
        availableResolutions: [{ width: root.innerWidth, height: root.innerHeight }],
        desktopResolution: { width: root.screen?.width || root.innerWidth, height: root.screen?.height || root.innerHeight },
        canResize: false,
      }),
      applyDisplaySettings: async value => {
        if (value?.mode === 'borderless' && !document.fullscreenElement) await document.documentElement.requestFullscreen?.({ navigationUI: 'hide' });
        if (value?.mode === 'windowed' && document.fullscreenElement) await document.exitFullscreen?.();
        return bridge.app.getDisplaySettings();
      },
      onDisplaySettingsChanged: callback => {
        const listener = () => { void bridge.app.getDisplaySettings().then(callback); };
        document.addEventListener('fullscreenchange', listener);
        return () => document.removeEventListener('fullscreenchange', listener);
      },
    },
  };

  const adapter = {
    kind,
    storage: {
      async load() { return bridge.save.load(); },
      async save(envelope) { return bridge.save.write(envelope); },
    },
    assets: {
      resolve(path) { return path; },
      async preload(paths = []) {
        return Promise.all(paths.map(path => new Promise(resolve => {
          const image = new Image(); image.onload = () => resolve({ path, ok: true }); image.onerror = () => resolve({ path, ok: false }); image.src = path;
        })));
      },
    },
    audio: { create: source => Object.assign(new Audio(), { src: source }) },
    input: { supportsPointer: 'PointerEvent' in root, touch: navigator.maxTouchPoints > 0 },
    lifecycle: {
      onPause(listener) { document.addEventListener('visibilitychange', () => { if (document.hidden) listener(); }); },
      onResume(listener) { document.addEventListener('visibilitychange', () => { if (!document.hidden) listener(); }); },
    },
    identity: { async get() { return bridge.platform.info(); } },
    achievements: {
      unlock: id => bridge.achievements.unlock(id),
      progress: (id, current, maximum) => bridge.achievements.progress(id, current, maximum),
    },
    app: {
      exit: () => bridge.app.exit(),
      toggleFullscreen: () => bridge.app.toggleFullscreen(),
      getDisplaySettings: () => bridge.app.getDisplaySettings(),
      applyDisplaySettings: value => bridge.app.applyDisplaySettings(value),
      onDisplaySettingsChanged: callback => bridge.app.onDisplaySettingsChanged?.(callback) || (() => {}),
    },
  };

  async function performFlush() {
    do {
      flushRequested = false;
      const envelope = root.QSDSave.next(localStorage, currentEnvelope);
      const result = await adapter.storage.save(envelope);
      if (result?.ok === false) throw new Error(result.error || 'save-failed');
      currentEnvelope = result?.envelope || envelope;
    } while (flushRequested);
    return { ok: true, envelope: currentEnvelope };
  }
  function flush() {
    clearTimeout(flushTimer); flushTimer = 0;
    if (applyingCloud || !root.QSDSave) return Promise.resolve({ ok: true, skipped: true });
    if (flushInFlight) {
      flushRequested = true;
      return flushInFlight;
    }
    flushInFlight = performFlush()
      .catch(error => {
        flushRequested = true;
        console.error('[QSD save] flush failed', error);
        return { ok: false, error: error?.message || String(error) };
      })
      .finally(() => {
        flushInFlight = null;
        if (flushRequested) scheduleFlush(1000);
      });
    return flushInFlight;
  }
  function scheduleFlush(delay = 250) {
    if (flushInFlight) {
      flushRequested = true;
      return;
    }
    clearTimeout(flushTimer);
    flushTimer = setTimeout(() => { void flush(); }, delay);
  }

  const ready = (async () => {
    try {
      const loaded = await adapter.storage.load();
      if (root.QSDSave?.validate(loaded)) {
        applyingCloud = true;
        root.QSDSave.applyToLegacy(loaded, localStorage);
        currentEnvelope = loaded;
      } else {
        currentEnvelope = root.QSDSave?.fromLegacy(localStorage) || null;
      }
    } finally {
      applyingCloud = false;
    }
    const nativeSetItem = Storage.prototype.setItem;
    if (!Storage.prototype.__qsdTracked) {
      Object.defineProperty(Storage.prototype, '__qsdTracked', { value: true });
      Storage.prototype.setItem = function trackedSetItem(key, value) {
        nativeSetItem.call(this, key, value);
        if (this === localStorage && root.QSDSave?.TRACKED_KEYS.has(String(key))) scheduleFlush();
      };
    }
    root.QSDAchievements?.setAdapter(adapter);
    root.addEventListener('beforeunload', () => { void flush(); });
    return adapter;
  })();

  root.QSDPlatform = { adapter, ready, flush, get envelope() { return currentEnvelope; } };
})(window);
