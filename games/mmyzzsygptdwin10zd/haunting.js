"use strict";

// Grow each fork from its parent. The glass keeps the finished strokes;
// only small highlights need repainting once the network has formed.
function growVeinNetwork(width, height) {
  const segments = [], arteries = [];
  let seed = 37447;
  function random() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  function vessel(x, y, angle, length, radius, depth, start, duration) {
    const points = [{ x, y, angle }];
    const steps = 14;
    const drift = (random() - .5) * .075;
    let bend = 0;
    for (let i = 0; i < steps; i++) {
      const a = points[i];
      bend = bend * .51 + (random() - .5) * .32;
      angle += bend + drift;
      x += Math.cos(angle) * length / steps;
      y += Math.sin(angle) * length / steps;
      const b = { x, y, angle };
      points.push(b);
      segments.push({ a, b, at: start + duration * i / steps,
        radius: radius * Math.pow(1 - (i + .5) / steps, .68), depth });
    }
    if (depth >= 2) arteries.push({ points, radius, start: start + duration + random() * 1.5, period: 2.8 + random() * 1.9 });
    if (depth === 0) return;
    let side = random() > .5 ? 1 : -1;
    for (const base of [2, 6, 10]) {
      const index = base + Math.floor(random() * 2);
      const fork = points[index];
      vessel(fork.x, fork.y, fork.angle + side * (.35 + random() * .72),
        length * (.33 + random() * .29), radius * (.41 + random() * .2), depth - 1,
        start + duration * index / steps, duration * (.52 + .22 * random()));
      side *= -1;
    }
  }
  const unit = Math.min(width, height);
  for (let edge = 0; edge < 4; edge++) {
    const span = edge % 2 === 0 ? width : height;
    const roots = Math.max(4, Math.round(span / Math.max(76, unit * .21)));
    for (let i = 0; i < roots; i++) {
      const along = (i + random()) * span / roots;
      const x = edge % 2 === 0 ? along : edge === 1 ? width + 2 : -2;
      const y = edge % 2 === 1 ? along : edge === 0 ? -2 : height + 2;
      const angle = [Math.PI / 2, Math.PI, -Math.PI / 2, 0][edge];
      vessel(x, y, angle + (random() - .5) * 1.4,
        unit * (.14 + .16 * random()), Math.max(1.3, unit * (.002 + random() * .0022)),
        3, random() * .48, 1.25 + random() * 1.05);
    }
  }
  return { segments: segments.sort((a, b) => a.at - b.at), arteries };
}

const renderHaunting = (() => {
  const desk = document.getElementById("desktop");
  const layer = document.getElementById("haunting");
  const veins = document.getElementById("capillaries");
  const flow = document.getElementById("circulation");
  const ink = veins.getContext("2d"), light = flow.getContext("2d");
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const eyes = [...layer.querySelectorAll(".watch-eye")];
  let level = 0, age = 0, next = 0, frame = 0, lastPaint = null;
  let network, geometry = "", pointer = null, gazeDirty = true;
  const dirtyRects = [];

  function rebuild() {
    const w = desk.clientWidth, h = desk.clientHeight;
    const scale = Math.min((devicePixelRatio || 1) * gameViewport.scale, 2, Math.sqrt(1800000 / (w * h)));
    const key = [w, h, scale].join("/");
    if (!w || !h || geometry === key) return;
    geometry = key;
    for (const [canvas, ctx, ratio] of [[veins, ink, scale], [flow, light, Math.min(1, scale)]]) {
      canvas.width = Math.max(1, Math.round(w * ratio));
      canvas.height = Math.max(1, Math.round(h * ratio));
      ctx?.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0);
      if (ctx) ctx.lineCap = "round";
    }
    dirtyRects.length = 0;
    network = growVeinNetwork(w, h);
    next = 0;
    gazeDirty = true;
  }
  function paintVeins(until) {
    if (!network || !ink) return;
    while (next < network.segments.length && network.segments[next].at <= until) {
      const { a, b, radius, depth } = network.segments[next++];
      ink.beginPath();
      ink.moveTo(a.x, a.y);
      ink.lineTo(b.x, b.y);
      ink.lineWidth = Math.max(.35, radius * 2);
      ink.strokeStyle = depth > 1 ? "#4b0613" : "#8d1b32b8";
      ink.stroke();
      if (radius < .65) continue;
      ink.lineWidth = Math.max(.35, radius * .48);
      ink.strokeStyle = "#cb3549ab";
      ink.stroke();
    }
  }
  function paintFlow() {
    if (!light || !network) return;
    for (const r of dirtyRects) light.clearRect(...r);
    dirtyRects.length = 0;
    for (const artery of network.arteries) {
      const t = age - artery.start;
      const progress = (t % artery.period) / 1.15;
      if (t < 0 || progress >= 1) continue;
      const p = progress * (artery.points.length - 1);
      const i = Math.floor(p), a = artery.points[i], b = artery.points[i + 1];
      const x = a.x + (b.x - a.x) * (p - i), y = a.y + (b.y - a.y) * (p - i);
      const tail = artery.points[Math.max(0, i - 1)];
      light.globalAlpha = .6 * Math.sin(Math.PI * progress);
      light.lineWidth = Math.max(.5, artery.radius * (1 - progress));
      light.strokeStyle = "#ff6371";
      light.beginPath();
      light.moveTo(tail.x, tail.y);
      light.lineTo(a.x, a.y);
      light.lineTo(x, y);
      light.stroke();
      const left = Math.min(tail.x, a.x, x), top = Math.min(tail.y, a.y, y);
      const pad = Math.ceil(light.lineWidth + 3);
      dirtyRects.push([left - pad, top - pad, Math.max(tail.x, a.x, x) - left + 2 * pad,
        Math.max(tail.y, a.y, y) - top + 2 * pad]);
    }
  }
  function aimEyes() {
    if (!pointer || level < 2 || !gazeDirty) return;
    const bounds = eyes.map((eye) => eye.getBoundingClientRect());
    for (const [i, eye] of eyes.entries()) {
      const b = bounds[i];
      const center = gameViewport.point(b.left + b.width / 2, b.top + b.height / 2);
      const dx = (pointer.x - center.x) / (desk.clientWidth * .45);
      const dy = (pointer.y - center.y) / (desk.clientHeight * .45);
      eye.style.setProperty("--look-x", (Math.tanh(dx) * eye.offsetWidth * .079).toFixed(2) + "px");
      eye.style.setProperty("--look-y", (Math.tanh(dy) * eye.offsetHeight * .095).toFixed(2) + "px");
    }
    gazeDirty = false;
  }
  function paint(now) {
    frame = requestAnimationFrame(paint);
    if (lastPaint !== null && now - lastPaint < 1000 / 26) return;
    if (lastPaint !== null) age += Math.min(.12, (now - lastPaint) / 1000);
    lastPaint = now;
    paintVeins(age);
    paintFlow();
    aimEyes();
  }
  function sync() {
    const paused = document.hidden || desk.inert || desk.classList.contains("desktop-paused");
    desk.toggleAttribute("data-effects-paused", paused);
    if (level) {
      rebuild();
      paintVeins(still.matches ? Infinity : age);
    }
    if (level && !paused && !still.matches) {
      if (!frame) frame = requestAnimationFrame(paint);
    } else {
      cancelAnimationFrame(frame);
      frame = 0;
      lastPaint = null;
    }
  }
  function track(event) {
    if (level < 2) return;
    pointer = gameViewport.point(event.clientX, event.clientY);
    gazeDirty = true;
  }
  window.addEventListener("pointermove", track, { passive: true });
  window.addEventListener("pointerdown", track, { passive: true });
  window.addEventListener("resize", sync);
  document.addEventListener("visibilitychange", sync);
  still.addEventListener("change", sync);
  new MutationObserver(sync).observe(desk, { attributes: true, attributeFilter: ["class", "inert"] });

  return (count) => {
    const target = Math.min(3, count);
    if (target === level && desk.hasAttribute("data-haunt")) return;
    if (!level || !target) {
      age = .22;
      geometry = "";
      network = null;
    }
    level = target;
    gazeDirty = true;
    desk.dataset.haunt = String(level);
    layer.hidden = !level;
    sync();
  };
})();
