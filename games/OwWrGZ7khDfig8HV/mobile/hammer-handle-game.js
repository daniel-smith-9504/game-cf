(function (root) {
  "use strict";
  const api = root.BallBattle;
  const width = 360, height = 190, spacing = 76, speed = 225;

  api.createHammerHandleGame = function (el, host, show, menu) {
    const screen = el("section", "screen river-screen hammer-workshop");
    screen.id = "hammerHandleScreen";
    const header = el("header", "wood-heading");
    const back = el("button", "pixel-button tournament-back-button", "←");
    back.setAttribute("aria-label", "返回小游戏");
    header.append(back, el("h2", "title selection-title", "我是锤柄V2"));
    const story = el("p", "river-story", "对决就要开始，锤子V2却把锤头扔了。看准中央夹具，给它装一颗新锤头！");
    const canvas = el("canvas", "hammer-belt");
    canvas.setAttribute("aria-label", "高速传送带和中央夹具");
    canvas.width = width * 2; canvas.height = height * 2;
    const ctx = canvas.getContext("2d");
    const note = el("p", "hammer-note");
    note.setAttribute("role", "status");
    const grab = el("button", "pixel-button", "抓取锤头");
    screen.append(header, story, canvas, note, grab);
    root.document.querySelector(".app").append(screen);

    let items, paintPortrait, offset, lastTime, frame, phase = "closed", centered;
    function stop() {
      root.cancelAnimationFrame(frame);
      frame = 0;
      lastTime = null;
    }
    function paint() {
      ctx.setTransform(2, 0, 0, 2, 0, 0);
      ctx.fillStyle = "#161b20"; ctx.fillRect(0, 0, width, height);
      ctx.fillStyle = "#232a30"; ctx.fillRect(0, 25, width, 4);
      // Fixed picker and the original empty shaft hang above the moving belt.
      ctx.fillStyle = "#5e6570"; ctx.fillRect(width / 2 - 3, 0, 6, 31);
      const handle = api.hammerHandleV2Definition;
      const body = {x: width / 2, y: 37, radius: handle.stats.radius};
      api.drawHammer(ctx, body, Math.PI / 2, "normal", 1, {shaftOnly: true});
      ctx.fillStyle = handle.color;
      ctx.beginPath(); ctx.arc(body.x, body.y, body.radius, 0, Math.PI * 2); ctx.fill();
      api.drawMobileBallHp(ctx, "100", body.x, body.y, 2);
      ctx.fillStyle = "#58616a"; ctx.fillRect(0, 144, width, 19);
      ctx.fillStyle = "#242b32"; ctx.fillRect(0, 147, width, 13);
      ctx.fillStyle = "#a1a9b0";
      for (let x = offset % 20 - 20; x < width; x += 20) ctx.fillRect(x, 149, 4, 9);
      ctx.fillStyle = "#394049"; ctx.fillRect(15, 163, 9, 27); ctx.fillRect(width - 24, 163, 9, 27);
      const middle = Math.round(-offset / spacing);
      const at = i => items[(i % items.length + items.length) % items.length];
      centered = at(middle);
      for (let i = middle - 3; i <= middle + 3; i++) {
        const item = at(i), x = width / 2 + offset + i * spacing, y = 115;
        ctx.save(); ctx.translate(x, y);
        if (item.kind === "metal") {
          ctx.rotate(Math.PI / 2);
          api.drawHammerV2Head(ctx, "normal", 1);
        } else if (item.kind === "doom") {
          ctx.beginPath(); ctx.arc(0, 0, 25, 0, Math.PI * 2);
          ctx.fillStyle = "#111111"; ctx.fill(); ctx.strokeStyle = "#050505"; ctx.lineWidth = 1; ctx.stroke();
          api.drawMobileBallHp(ctx, "100", 0, 0, 2);
        } else ctx.drawImage(item.sprite, -36, -36, 72, 72);
        ctx.restore();
      }
      ctx.strokeStyle = phase === "lost" ? "#ff7369" : "#ffd074"; ctx.lineWidth = 2;
      for (const side of [-1, 1]) {
        const x = width / 2 + side * 34;
        ctx.beginPath(); ctx.moveTo(x - side * 8, 85); ctx.lineTo(x, 85); ctx.lineTo(x, 93);
        ctx.moveTo(x, 132); ctx.lineTo(x, 140); ctx.lineTo(x - side * 8, 140); ctx.stroke();
      }
    }
    function tick(now) {
      frame = 0;
      if (phase !== "moving" || root.document.hidden) return;
      if (lastTime !== null) offset = (offset + speed * Math.min((now - lastTime) / 1000, 0.08)) % (items.length * spacing);
      lastTime = now;
      paint();
      frame = root.requestAnimationFrame(tick);
    }
    function open() {
      stop();
      if (!paintPortrait) paintPortrait = api.createMobileBallPortraitPainter();
      items = api.hammerHandleGame.belt();
      for (const item of items) if (item.kind === "role") item.sprite = paintPortrait(item.id);
      offset = 0; phase = "moving";
      grab.textContent = "抓取锤头";
      note.textContent = "角色和原装锤头都能上场。避开黑色的厄运球。";
      host.setExternalBattleController({
        handleBack() { if (phase === "battle") open(); else leave(); return true; },
        handleExit() { open(); return true; }
      });
      show(screen); paint();
      frame = root.requestAnimationFrame(tick);
    }
    function leave() { stop(); phase = "closed"; items = null; menu(); }
    function capture() {
      if (phase === "lost") { open(); return; }
      if (phase !== "moving") return;
      const config = api.hammerHandleGame.battle(centered);
      if (!config) {
        stop(); phase = "lost"; paint();
        note.textContent = "抓到了厄运球，本局失败。";
        grab.textContent = "再试一次";
      } else if (host.startBattle(config)) {
        stop(); phase = "battle"; screen.classList.remove("active");
      }
    }
    grab.onclick = capture;
    back.onclick = leave;
    root.document.addEventListener("visibilitychange", () => {
      stop();
      if (phase === "moving" && !root.document.hidden) frame = root.requestAnimationFrame(tick);
    });
    return open;
  };
})(globalThis);
