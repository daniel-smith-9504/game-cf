(() => {
  'use strict';

  const viewport = document.getElementById('gameFrame');
  const root = document.documentElement;
  const toolbar = viewport.querySelector('.top');
  const game = toolbar.closest('.game');
  const button = document.getElementById('fullscreen');
  const toyPage = /(^|\.)bilibili\.com$/i.test(location.hostname) && (/^\/toy(?:\/|$)/.test(location.pathname) || /^toy\./i.test(location.hostname));
  const biliApp = /bili[-_]?app|bilibiliclient|bilidroid|bili-universal|biliandroid|biliios/i.test(navigator.userAgent);
  const wantsToyLayout = new URLSearchParams(location.search).get('toy') === '1' || toyPage || biliApp;
  if (wantsToyLayout) root.dataset.toyOverlay = '';

  const portrait = matchMedia('(orientation: portrait)');

  function updateOrientation() {
    viewport.inert = portrait.matches;
    if (portrait.matches) {
      for (const dialog of document.querySelectorAll('.panel-dialog[open]')) dialog.close();
    }
    window.dispatchEvent(new Event('gameorientationchange'));
  }

  function resize() {
    const width = viewport.clientWidth;
    const height = viewport.clientHeight;
    if (!width || !height) return;
    root.style.setProperty('--game-width', `${width}px`);
    root.style.setProperty('--game-height', `${height}px`);
    root.toggleAttribute('data-compact', width < 840 || height < 460);
    game.style.setProperty('--toolbar-height', `${toolbar.offsetHeight}px`);
  }

  function fieldPoint(event, canvas, worldWidth, worldHeight) {
    const box = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - box.left) * worldWidth / box.width,
      y: (event.clientY - box.top) * worldHeight / box.height,
      scaleX: box.width / worldWidth,
      scaleY: box.height / worldHeight
    };
  }

  const request = root.requestFullscreen ?? root.webkitRequestFullscreen;
  const exit = document.exitFullscreen ?? document.webkitExitFullscreen;
  const fullscreenEnabled = document.fullscreenEnabled ?? document.webkitFullscreenEnabled;
  const isFullscreen = () => Boolean(document.fullscreenElement ?? document.webkitFullscreenElement);

  function updateFullscreen() {
    const active = isFullscreen();
    button.textContent = active ? '退出全屏' : '全屏';
    button.setAttribute('aria-pressed', String(active));
    resize();
  }

  if (request && fullscreenEnabled !== false) {
    button.hidden = false;
    button.addEventListener('click', async () => {
      try {
        if (isFullscreen()) {
          await exit?.call(document);
          return;
        }
        await request.call(root);
        try { await screen.orientation?.lock?.('landscape'); } catch { /* Manual landscape rotation is available. */ }
      } catch {
        button.title = '当前浏览器使用满窗模式。';
      }
    });
  }

  if (window.ResizeObserver) {
    const layout = new ResizeObserver(resize);
    layout.observe(viewport);
    layout.observe(toolbar);
  }
  window.addEventListener('resize', resize);
  window.addEventListener('orientationchange', resize);
  document.addEventListener('fullscreenchange', updateFullscreen);
  document.addEventListener('webkitfullscreenchange', updateFullscreen);
  portrait.addEventListener('change', updateOrientation);
  updateOrientation();
  resize();
  window.multiplierDisplay = { fieldPoint, get portrait() { return portrait.matches; } };
})();
