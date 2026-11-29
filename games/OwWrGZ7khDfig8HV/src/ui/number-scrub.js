(function initializeNumberScrub(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.BallBattle = Object.assign(root.BallBattle || {}, api);
})(globalThis, function createNumberScrubApi() {
  "use strict";

  function attachNumberScrubber(input, { step = 1 } = {}) {
    if (!Number.isFinite(step) || step <= 0) throw new RangeError("Scrub step must be finite and positive");
    const document = input.ownerDocument;
    const Event = document.defaultView.Event;
    let gesture = null;
    let suppressClick = false;
    input.classList.add("number-scrubber");
    input.title = "左右拖动调整数值，单击输入";

    function finish(commit) {
      if (!gesture) return;
      const current = gesture;
      gesture = null;
      document.removeEventListener("keydown", onKeyDown, true);
      input.classList.remove("is-scrubbing");
      if (input.hasPointerCapture(current.pointerId)) input.releasePointerCapture(current.pointerId);
      if (!current.dragging) return;
      suppressClick = true;
      if (!commit) {
        input.value = current.original;
        input.dispatchEvent(new Event("input", { bubbles: true }));
      } else if (input.value !== current.original) {
        input.dispatchEvent(new Event("change", { bubbles: true }));
      }
    }

    function onKeyDown(event) {
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopPropagation();
      finish(false);
    }

    function onPointerDown(event) {
      suppressClick = false;
      if (gesture || event.button !== 0 || event.pointerType !== "mouse" ||
          input.disabled || input.readOnly || document.activeElement === input) return;
      const start = Number(input.value);
      if (input.value.trim() === "" || !Number.isFinite(start)) return;
      event.preventDefault();
      gesture = { pointerId: event.pointerId, x: event.clientX, start, original: input.value, dragging: false };
      input.setPointerCapture(event.pointerId);
      document.addEventListener("keydown", onKeyDown, true);
    }

    function onPointerMove(event) {
      if (!gesture || gesture.pointerId !== event.pointerId) return;
      if (input.disabled || input.readOnly) { finish(false); return; }
      const delta = event.clientX - gesture.x;
      if (!gesture.dragging && Math.abs(delta) < 4) return;
      gesture.dragging = true;
      input.classList.add("is-scrubbing");
      event.preventDefault();
      const min = input.min !== "" && Number.isFinite(Number(input.min)) ? Number(input.min) : -Infinity;
      const max = input.max !== "" && Number.isFinite(Number(input.max)) ? Number(input.max) : Infinity;
      const candidate = gesture.start + Math.trunc(delta / 4) * step;
      const value = Math.min(max, Math.max(min, Number(candidate.toFixed(10))));
      if (!Number.isFinite(value) || String(value) === input.value) return;
      input.value = String(value);
      input.dispatchEvent(new Event("input", { bubbles: true }));
    }

    function onPointerUp(event) {
      if (!gesture || gesture.pointerId !== event.pointerId) return;
      const dragging = gesture.dragging;
      finish(!input.disabled && !input.readOnly);
      if (!dragging && !input.disabled && !input.readOnly) {
        input.focus();
        input.select();
      }
    }

    function onCancel(event) {
      if (gesture && gesture.pointerId === event.pointerId) finish(false);
    }

    function onClick(event) {
      if (!suppressClick) return;
      suppressClick = false;
      event.preventDefault();
      event.stopPropagation();
    }

    const listeners = { pointerdown: onPointerDown, pointermove: onPointerMove,
      pointerup: onPointerUp, pointercancel: onCancel, lostpointercapture: onCancel, click: onClick };
    for (const [type, listener] of Object.entries(listeners)) input.addEventListener(type, listener);
    return function detachNumberScrubber() {
      finish(false);
      for (const [type, listener] of Object.entries(listeners)) input.removeEventListener(type, listener);
      input.classList.remove("number-scrubber");
    };
  }

  return { attachNumberScrubber };
});
