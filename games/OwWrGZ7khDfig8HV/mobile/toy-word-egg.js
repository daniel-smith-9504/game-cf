(function (api) {
  "use strict";

  api.createToyWordEgg = function (el, host, show, menu) {
    const entry = el("button", "pixel-button", "我是屎");
    entry.type = "button";
    const page = el("section", "screen toy-word-egg");
    page.setAttribute("aria-label", "别这么说");
    const canvas = el("canvas", "");
    canvas.setAttribute("aria-hidden", "true");
    const back = el("button", "pixel-button", "←");
    back.type = "button";
    back.setAttribute("aria-label", "返回小游戏");
    page.append(canvas, back);
    document.querySelector("main.app").append(page);

    const phrase = "别这么说";
    const palettes = [
      ["#151123", "#e8d9ff", "#9affcf"], ["#ffdf57", "#2a1911", "#a82a24"],
      ["#142e55", "#f7f0c4", "#ffac87"], ["#fff1e3", "#742035", "#18574d"],
      ["#172a28", "#eff8bd", "#ffc7bc"]
    ];
    const fonts = ['"Fusion Pixel 12 SC", sans-serif', 'serif', '"Microsoft YaHei", sans-serif'];
    const pick = list => list[Math.floor(Math.random() * list.length)];
    const range = (low, high) => low + Math.random() * (high - low);
    let layout = -1, palette, font, density, angle, phase, emphasis;

    function draw() {
      const w = canvas.clientWidth, h = canvas.clientHeight;
      if (!w || !h) return;
      const scale = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * scale);
      canvas.height = Math.round(h * scale);
      const ctx = canvas.getContext("2d");
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      ctx.fillStyle = palette[0];
      ctx.fillRect(0, 0, w, h);
      ctx.translate(w / 2, h / 2);
      ctx.rotate(angle);
      ctx.textBaseline = "middle";
      ctx.textAlign = "center";
      const unit = Math.max(15, Math.min(w, h) * density);

      function stamp(x, y, size, rotation, accent) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rotation);
        ctx.fillStyle = palette[accent ? 2 : 1];
        ctx.font = (accent ? "900 " : "600 ") + size + "px " + font;
        ctx.fillText(phrase, 0, 0);
        ctx.restore();
      }
      const radius = Math.hypot(w, h) / 2;
      if (layout === 2) {
        // Fit complete phrases along each ring, leaving the centre for one large phrase.
        for (let r = unit * 4, ring = 0; r < radius + unit * 2; r += unit * 1.65, ring++) {
          const count = Math.max(3, Math.floor(2 * Math.PI * r / (4.7 * unit)));
          for (let i = 0; i < count; i++) {
            const a = phase + ring * 0.19 + i * 2 * Math.PI / count;
            stamp(r * Math.cos(a), r * Math.sin(a), unit, a + Math.PI / 2, ring % 3 === 0);
          }
        }
        stamp(0, 0, unit * 1.65, -angle, true);
      } else {
        // Work in the rotated coordinate system, including its corners on tall screens.
        const vertical = layout === 1;
        if (vertical) ctx.rotate(Math.PI / 2);
        const rotation = angle + (vertical ? Math.PI / 2 : 0);
        const xSpan = (Math.abs(w * Math.cos(rotation)) + Math.abs(h * Math.sin(rotation))) / 2;
        const ySpan = (Math.abs(w * Math.sin(rotation)) + Math.abs(h * Math.cos(rotation))) / 2;
        const rows = Math.ceil(ySpan / (unit * 1.65)) + 1;
        for (let row = -rows; row <= rows; row++) {
          const accent = (row + emphasis) % 3 === 0;
          const size = unit * (accent ? 1.45 : 0.88);
          const gap = size * 4.55;
          for (let x = -xSpan - gap + ((row & 1) * 0.5 + phase / 8) * gap; x < xSpan + gap; x += gap) {
            const wave = layout === 3 ? Math.sin(x / (unit * 4) + phase + row) : 0;
            stamp(x, row * unit * 1.65 + wave * unit * 0.48, size, wave * 0.18, accent);
          }
        }
      }
    }

    function close() {
      window.removeEventListener("resize", draw);
      document.removeEventListener("keydown", onKey);
      menu();
      entry.focus();
      return true;
    }
    function onKey(event) {
      if (event.key === "Escape") { event.preventDefault(); close(); }
    }
    back.onclick = close;
    entry.onclick = () => {
      layout = pick([0, 1, 2, 3].filter(value => value !== layout));
      palette = pick(palettes);
      font = pick(fonts);
      density = range(0.046, 0.088);
      angle = range(-0.30, 0.30);
      phase = range(0, Math.PI * 2);
      emphasis = Math.floor(range(0, 3));
      host.setExternalBattleController({handleBack: close, handleExit: close});
      show(page);
      draw();
      window.addEventListener("resize", draw);
      document.addEventListener("keydown", onKey);
      back.focus();
    };
    return entry;
  };
})(globalThis.BallBattle);
