(function initLayoutModel(root) {
  'use strict';
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

  function computeLayout({ width, height, safeInsets = {} }) {
    const viewportWidth = Math.max(1, Number(width) || 1);
    const viewportHeight = Math.max(1, Number(height) || 1);
    const aspect = viewportWidth / viewportHeight;
    const safe = {
      top: Math.max(0, Number(safeInsets.top) || 0),
      right: Math.max(0, Number(safeInsets.right) || 0),
      bottom: Math.max(0, Number(safeInsets.bottom) || 0),
      left: Math.max(0, Number(safeInsets.left) || 0),
    };
    const availableWidth = Math.max(1, viewportWidth - safe.left - safe.right);
    const availableHeight = Math.max(1, viewportHeight - safe.top - safe.bottom);
    const layoutClass = aspect >= 2.3 ? 'super-ultrawide' : aspect >= 1.9 ? 'ultrawide' : aspect >= 1.62 ? 'wide' : 'compact';
    return Object.freeze({
      width: viewportWidth,
      height: viewportHeight,
      aspect,
      orientation: viewportWidth >= viewportHeight ? 'landscape' : 'portrait',
      portraitBlocked: viewportWidth < viewportHeight,
      layoutClass,
      safe,
      safeRect: { x: safe.left, y: safe.top, width: availableWidth, height: availableHeight },
      uiScale: clamp(Math.min(availableWidth / 1920, availableHeight / 1080), 0.58, 2),
      densityScale: clamp(Math.sqrt((availableWidth * availableHeight) / (1920 * 1080)), 0.7, 1.6),
    });
  }

  function readSafeInset(name) {
    const value = getComputedStyle(document.documentElement).getPropertyValue(name);
    return Number.parseFloat(value) || 0;
  }

  function applyToDocument(layout) {
    const element = document.documentElement;
    element.dataset.layout = layout.layoutClass;
    element.dataset.orientation = layout.orientation;
    element.style.setProperty('--qsd-vw', `${layout.width}px`);
    element.style.setProperty('--qsd-vh', `${layout.height}px`);
    element.style.setProperty('--qsd-ui-scale', String(layout.uiScale));
    element.style.setProperty('--qsd-density-scale', String(layout.densityScale));
    for (const edge of ['top', 'right', 'bottom', 'left']) element.style.setProperty(`--qsd-safe-${edge}`, `${layout.safe[edge]}px`);
    root.dispatchEvent(new CustomEvent('qsd:layoutchange', { detail: layout }));
    return layout;
  }

  let current = null;
  let pending = false;
  function refresh() {
    pending = false;
    const viewport = root.visualViewport;
    const virtualLandscape = document.documentElement.classList.contains('qsd-mobile-virtual-landscape');
    const physicalWidth = viewport?.width || root.innerWidth;
    const physicalHeight = viewport?.height || root.innerHeight;
    const width = virtualLandscape ? physicalHeight : physicalWidth;
    const height = virtualLandscape ? physicalWidth : physicalHeight;
    const physicalSafe = {
      top: readSafeInset('--safe-top'), right: readSafeInset('--safe-right'),
      bottom: readSafeInset('--safe-bottom'), left: readSafeInset('--safe-left'),
    };
    current = applyToDocument(computeLayout({
      width,
      height,
      // Clockwise 90 degrees maps physical top/right/bottom/left to the
      // virtual stage's left/top/right/bottom edges respectively.
      safeInsets: virtualLandscape ? {
        top: physicalSafe.right,
        right: physicalSafe.bottom,
        bottom: physicalSafe.left,
        left: physicalSafe.top,
      } : physicalSafe,
    }));
    return current;
  }
  function schedule() {
    if (pending) return;
    pending = true;
    root.requestAnimationFrame(refresh);
  }

  root.QSDLayout = { compute: computeLayout, refresh, get current() { return current; } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', refresh, { once: true });
  else refresh();
  root.addEventListener('resize', schedule, { passive: true });
  root.addEventListener('orientationchange', schedule, { passive: true });
  root.visualViewport?.addEventListener('resize', schedule, { passive: true });
})(window);
