(async function bootGame() {
  'use strict';

  function initializeCustomMouseCursor() {
    const root = document.documentElement;
    const isMousePointer = event => event.pointerType !== 'touch';
    let visual = document.getElementById('qsdMouseCursor');
    if (!visual) {
      visual = document.createElement('div');
      visual.id = 'qsdMouseCursor';
      visual.setAttribute('aria-hidden', 'true');
      document.body.append(visual);
    }
    const moveCursor = event => {
      if (!isMousePointer(event)) {
        root.classList.remove('qsd-cursor-visible', 'qsd-cursor-pressed');
        return;
      }
      visual.style.setProperty('--qsd-cursor-x', `${event.clientX}px`);
      visual.style.setProperty('--qsd-cursor-y', `${event.clientY}px`);
      root.classList.add('qsd-cursor-visible');
    };
    const releaseCursor = event => {
      if (event && isMousePointer(event) && event.buttons) return;
      root.classList.remove('qsd-cursor-pressed');
      if (event && Number.isFinite(event.clientX)) moveCursor(event);
    };

    root.id = 'qsdCursorRoot';
    root.classList.add('qsd-custom-cursor');
    const pressCursor = event => {
      if (isMousePointer(event) && event.buttons) {
        moveCursor(event);
        root.classList.add('qsd-cursor-pressed');
      }
    };
    window.addEventListener('pointermove', moveCursor, true);
    window.addEventListener('pointerover', moveCursor, true);
    window.addEventListener('pointerdown', pressCursor, true);
    window.addEventListener('pointerup', releaseCursor, true);
    window.addEventListener('pointercancel', releaseCursor, true);
    window.addEventListener('mousedown', pressCursor, true);
    window.addEventListener('mouseup', releaseCursor, true);
    document.addEventListener('mouseout', event => {
      if (!event.relatedTarget) root.classList.remove('qsd-cursor-visible', 'qsd-cursor-pressed');
    }, true);
    window.addEventListener('blur', () => {
      root.classList.remove('qsd-cursor-visible');
      releaseCursor();
    }, true);
  }

  initializeCustomMouseCursor();
  try {
    await window.QSDPlatform?.ready;
  } catch (error) {
    console.error('[QSD] Platform initialization failed; continuing with local storage.', error);
  }
  function loadScript(source) {
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = source;
      script.async = false;
      script.onload = resolve;
      script.onerror = reject;
      document.body.append(script);
    });
  }
  try {
    await loadScript('./scripts/display-settings.js');
    await window.QSDDisplaySettings?.ready;
    await loadScript('./content/content.bundle.js');
    await loadScript('./scripts/legacy-game.js?v=0.99-mobile-canvas');
  } catch (error) {
    const note = document.getElementById('mainMenuExitNote');
    if (note) note.textContent = '游戏核心加载失败，请校验安装文件。';
    console.error('[QSD] Game content failed to load.', error);
  }
})();
