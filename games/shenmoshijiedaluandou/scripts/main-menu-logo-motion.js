(() => {
  'use strict';

  const logo = document.getElementById('mainMenuTitle');
  if (!logo) return;

  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)');
  const periodMs = 5600;
  const amplitudeDeg = 2.8;

  function updateLogoAngle(timeMs) {
    const angle = reducedMotion?.matches
      ? 0
      : Math.sin((timeMs / periodMs) * Math.PI * 2) * amplitudeDeg;
    logo.style.setProperty('--main-menu-logo-angle', `${angle.toFixed(4)}deg`);
    requestAnimationFrame(updateLogoAngle);
  }

  requestAnimationFrame(updateLogoAngle);
})();
