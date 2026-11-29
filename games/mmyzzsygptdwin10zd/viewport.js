"use strict";

const gameViewport = (() => {
  const stage = document.getElementById("game-screen");
  const coarse = matchMedia("(pointer: coarse)");
  const mobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const isTouchDevice = () => mobile || coarse.matches;
  let turned = false;
  let scale = 1;
  function fitDesktop() {
    const width = document.body.clientWidth, height = document.body.clientHeight;
    if (!width || !height) return;
    const touchDevice = isTouchDevice();
    turned = touchDevice && height > width;
    const availableWidth = turned ? height : width;
    const availableHeight = turned ? width : height;
    scale = Math.min(availableWidth / stage.offsetWidth, availableHeight / stage.offsetHeight);
    stage.classList.toggle("touch-desktop", touchDevice);
    stage.style.setProperty("--game-turn", turned ? "90deg" : "0deg");
    stage.style.setProperty("--game-scale", String(scale));
  }
  fitDesktop();
  new ResizeObserver(fitDesktop).observe(document.body);
  coarse.addEventListener("change", fitDesktop);
  window.addEventListener("resize", fitDesktop);

  // Some standalone players allow a lock at launch. Other mobile browsers
  // need a fullscreen request made during a user gesture.
  if (isTouchDevice() && typeof screen.orientation?.lock === "function") {
    let locked = false;
    async function lockLandscape() {
      try {
        await screen.orientation.lock("landscape");
        locked = true;
      } catch {
        // The rotated game surface already covers the available viewport.
      }
    }
    lockLandscape();
    document.addEventListener("click", async function enterLandscape(event) {
      if (!event.isTrusted || !event.target.closest("#game-screen")) return;
      document.removeEventListener("click", enterLandscape, true);
      if (locked || !isTouchDevice()) return;
      try {
        if (!document.fullscreenElement && document.fullscreenEnabled)
          await document.documentElement.requestFullscreen();
      } catch {
        // An embedded host can disallow fullscreen while still allowing a lock.
      }
      await lockLandscape();
    }, true);
  }

  function point(clientX, clientY) {
    const rect = stage.getBoundingClientRect();
    const x = turned ? clientY - rect.top : clientX - rect.left;
    const y = turned ? rect.right - clientX : clientY - rect.top;
    return { x: x / scale, y: y / scale };
  }
  function bottomLeft(element) {
    const rect = element.getBoundingClientRect();
    return turned ? point(rect.left, rect.top) : point(rect.left, rect.bottom);
  }
  return { isTouchDevice, point, bottomLeft, get scale() { return scale; } };
})();
