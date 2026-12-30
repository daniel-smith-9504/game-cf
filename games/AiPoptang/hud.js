(() => {
  'use strict';
  // Use Godot's coordinates for the match readouts and the pause/result text.
  // The text surface is separate from the interactive WebGL canvas.
  const root = document.getElementById('game-hud');
  const stage = document.getElementById('stage');
  const assets = document.currentScript.dataset;
  const icons = new Image();
  const layers = new Map();
  let width = stage.clientWidth, height = stage.clientHeight, density = devicePixelRatio || 1;

  function path(c, coords) {
    c.beginPath();
    c.moveTo(coords[0], coords[1]);
    for (let n = 2; n < coords.length; n += 2) c.lineTo(coords[n], coords[n+1]);
  }
  function stroke(c, colour, size) {
    c.strokeStyle = '#' + colour;
    c.lineWidth = size;
    c.stroke();
  }
  function panel(c, w, h, radius, fill, edge, lip, shade, blur, dy) {
    const r = Math.min(radius, w / 2, h / 2);
    c.beginPath();
    c.moveTo(r, 0);
    c.arcTo(w, 0, w, h, r);
    c.arcTo(w, h, 0, h, r);
    c.arcTo(0, h, 0, 0, r);
    c.arcTo(0, 0, w, 0, r);
    c.closePath();
    c.save();
    c.shadowColor = '#' + shade;
    c.shadowBlur = blur * c.getTransform().a;
    c.shadowOffsetY = dy * c.getTransform().d;
    c.fillStyle = '#' + fill;
    c.fill();
    c.restore();
    c.save();
    c.clip();
    stroke(c, edge, 2);
    if (lip > 1) {
      c.fillStyle = '#' + edge;
      c.fillRect(0, h - lip, w, lip);
    }
    c.restore();
  }

  function font(c, size, align) {
    c.font = size + 'px ArenaHUD, system-ui, sans-serif';
    c.textAlign = ['left', 'center', 'right'][align] || 'left';
    c.textBaseline = 'alphabetic';
    c.lineWidth = 0.52;
  }
  function ink(c, text, x, y, color, limit) {
    c.strokeStyle = c.fillStyle = '#' + color;
    c.strokeText(text, x, y, limit);
    c.fillText(text, x, y, limit);
  }
  function text(c, value, x, y, align, w, size, color) {
    font(c, size, align);
    ink(c, value, x + (w > 0 ? w * align / 2 : 0), y, color, w > 0 ? w : 1000);
  }
  function label(c, value, x, y, w, h, size, color, align, wrap, shadow, dy) {
    if (!w || !h) return;
    font(c, size, align);
    const lines = [''];
    if (wrap) {
      for (const char of value) {
        const index = lines.length - 1;
        if (lines[index] && c.measureText(lines[index] + char).width > w + 0.5) lines.push(char.trimStart());
        else lines[index] += char;
      }
    } else lines[0] = value;
    const m = c.measureText(value);
    const base = (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2 || size * 0.35;
    const step = Math.min(size * 1.32, h / lines.length);
    for (let i = 0; i < lines.length; i++) {
      const px = x + w * align / 2;
      const py = y + h / 2 + base + (i - (lines.length - 1) / 2) * step;
      if (!shadow.endsWith('00')) ink(c, lines[i], px, py + dy, shadow, w);
      ink(c, lines[i], px, py, color, w);
    }
  }

  function render(layer) {
    const {canvas, ctx: c, x, y, w, h, vw, vh, pad, commands} = layer;
    const sx = width * density / vw, sy = height * density / vh;
    // Align the transparent canvas bounds to whole CSS pixels. Keep the actual
    // artwork at Godot's coordinates inside it so compositing never moves it.
    const left = Math.floor((x - pad) * width / vw), top = Math.floor((y - pad) * height / vh);
    const cssW = Math.ceil((x + w + pad) * width / vw) - left;
    const cssH = Math.ceil((y + h + pad) * height / vh) - top;
    const pixelsX = Math.round(cssW * density), pixelsY = Math.round(cssH * density);
    if (pixelsX <= 0 || pixelsY <= 0) return;
    if (canvas.width !== pixelsX || canvas.height !== pixelsY) {
      canvas.width = pixelsX;
      canvas.height = pixelsY;
    }
    if (layer.left !== left || layer.top !== top || layer.sx !== sx || layer.sy !== sy ||
        layer.pixelsX !== pixelsX || layer.pixelsY !== pixelsY || layer.density !== density) {
      Object.assign(canvas.style, {left: left + 'px', top: top + 'px',
        width: cssW + 'px', height: cssH + 'px'});
      Object.assign(layer, {left, top, sx, sy, pixelsX, pixelsY, density});
    }
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, pixelsX, pixelsY);
    const tx = x * sx - left * density, ty = y * sy - top * density;
    c.setTransform(sx, 0, 0, sy, tx, ty);
    c.lineJoin = 'round';
    // Keep exactly the same physical-pixel snapping for batched map tiles.
    function pixelRect(x, y, w, h) {
      const ax = Math.round(x * sx + tx), ay = Math.round(y * sy + ty);
      const bx = Math.round((x + w) * sx + tx), by = Math.round((y + h) * sy + ty);
      c.fillRect((ax-tx)/sx, (ay-ty)/sy, (bx-ax)/sx, (by-ay)/sy);
    }
    for (const op of commands) {
      switch (op[0]) {
        case 'panel': panel(c, ...op.slice(1)); break;
        case 'label': label(c, ...op.slice(1)); break;
        case 'text': text(c, ...op.slice(1)); break;
        case 'icon': c.drawImage(icons, ...op.slice(1)); break;
        case 'offset': c.translate(op[1], op[2]); break;
        case 'line':
          c.beginPath(); c.moveTo(op[1], op[2]); c.lineTo(op[3], op[4]);
          stroke(c, op[5], op[6]); break;
        case 'arc':
          c.beginPath(); c.arc(op[1], op[2], op[3], op[4], op[5]);
          stroke(c, op[6], op[7]); break;
        case 'disc':
          c.beginPath(); c.arc(op[1], op[2], op[3], 0, Math.PI * 2);
          c.fillStyle = '#' + op[4]; c.fill(); break;
        case 'rect':
          c.fillStyle = '#' + op[5];
          pixelRect(op[1], op[2], op[3], op[4]);
          break;
        case 'tiles': {
          const [, x, y, step, span, columns, color, ids] = op;
          c.fillStyle = '#' + color;
          for (const id of ids) {
            pixelRect(x + (id % columns) * step, y + Math.floor(id / columns) * step, span, span);
          }
          break;
        }
        case 'fill':
          path(c, op[1]); c.fillStyle = '#' + op[2]; c.fill(); break;
        case 'stroke':
          path(c, op[1]); stroke(c, op[2], op[3]); break;
        case 'ticket': {
          const gradient = c.createLinearGradient(0, 0, 0, op[4]);
          gradient.addColorStop(0, '#' + op[2]); gradient.addColorStop(1, '#' + op[3]);
          path(c, op[1]); c.fillStyle = gradient; c.fill(); break;
        }
      }
    }
  }

  const hud = {
    resize(w, h) {
      const dpr = window.devicePixelRatio || 1;
      if (w === width && h === height && dpr === density) return;
      width = w; height = h; density = dpr;
      for (const layer of layers.values()) if (!layer.canvas.hidden) render(layer);
    },
    paint(name, x, y, w, h, vw, vh, pad, data) {
      const layer = layers.get(name);
      Object.assign(layer, {x, y, w, h, vw, vh, pad, commands: JSON.parse(data)});
      if (layer.canvas.hidden) layer.canvas.hidden = false;
      if (name === 'pickup') layer.canvas.style.opacity = '1';
      render(layer);
    },
    fade(alpha) { layers.get('pickup').canvas.style.opacity = alpha; },
    hide(name) {
      layers.get(name).canvas.hidden = true;
      if (name === 'map') layers.get('markers').canvas.hidden = true;
    },
    clear() {
      for (const layer of layers.values()) layer.canvas.hidden = true;
      // Release the high-density text surface when play resumes.
      const round = layers.get('round');
      if (round.canvas.width > 1) {
        round.canvas.width = round.canvas.height = 1;
        round.commands = [];
      }
    }
  };

  // Leave the normal Godot HUD enabled until both local assets are usable.
  async function prepare() {
    const face = new FontFace('ArenaHUD', 'url("' + assets.font + '")');
    const loaded = new Promise((resolve, reject) => { icons.onload = resolve; icons.onerror = reject; });
    icons.src = assets.icons;
    await Promise.all([face.load(), loaded]);
    document.fonts.add(face);
    for (const name of ['map', 'markers', 'life', 'timer', 'pickup', 'round']) {
      const canvas = document.createElement('canvas');
      canvas.id = 'hud-' + name;
      canvas.hidden = true;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      if (name === 'round') {
        canvas.setAttribute('aria-hidden', 'true');
        stage.appendChild(canvas);
      } else root.appendChild(canvas);
      layers.set(name, {canvas, ctx});
    }
    width = stage.clientWidth; height = stage.clientHeight;
    window.GardenWebHud = hud;
    window.TokenGardenHost?.hudReady?.();
  }
  prepare().catch(() => { /* Keep the original Godot text and readouts. */ });
})();
