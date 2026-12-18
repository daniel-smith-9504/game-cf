(function (root) {
  "use strict";
  const api = root.BallBattle;
  const RECORDS = "ballbattle.mobile.woodTower.scores";
  const SIZE = 200;

  function readScores() {
    try {
      const rows = JSON.parse(root.localStorage.getItem(RECORDS));
      return Array.isArray(rows) ? rows.filter(r => r && Number.isFinite(r.score) && Number.isFinite(r.kills)).slice(0, 10) : [];
    } catch (_) { return []; }
  }

  // Rasterize the shared game's wood grain once per board, including nail heads.
  function sprite(width, height, paint) {
    const image = document.createElement("canvas");
    image.width = Math.ceil(width * 3);
    image.height = Math.ceil(height * 3);
    const brush = image.getContext("2d");
    brush.scale(3, 3);
    paint(brush);
    return image;
  }
  function createTowerPainter(canvas) {
    const ctx = canvas.getContext("2d");
    const radius = api.oldWoodMasterDefinition.stats.radius;
    const body = sprite(2 * radius + 4, 2 * radius + 4, brush =>
      api.drawOldWoodMasterBody(brush, {x: radius + 2, y: radius + 2, radius}));
    const boards = new WeakMap();
    function board(key, x, y, w, h, pale, alpha, nails = 3) {
      let cached = boards.get(key);
      if (!cached || cached.nails !== nails) {
        const image = sprite(w + 6, h + 6, brush => api.drawOldWoodMasterBoard(brush, {
          x: w / 2 + 3, y: h / 2 + 3, length: w, width: h, angle: 0,
          wallSide: 1, grainSeed: key.y, erodible: pale
        }, {nails}));
        cached = {image, nails};
        boards.set(key, cached);
      }
      ctx.globalAlpha = alpha;
      ctx.drawImage(cached.image, x - w / 2 - 3, y - h / 2 - 3, w + 6, h + 6);
      ctx.globalAlpha = 1;
    }
    function disc(x, y, r, color) {
      ctx.beginPath(); ctx.arc(x, y, r, 0, 2 * Math.PI);
      ctx.fillStyle = color; ctx.fill();
      ctx.lineWidth = 0.7; ctx.strokeStyle = "#ddcfaa"; ctx.stroke();
    }
    function heart(x, y, r) {
      ctx.save(); ctx.translate(x, y); ctx.scale(r, r);
      ctx.beginPath(); ctx.moveTo(0, 0.96);
      ctx.bezierCurveTo(-1.9, -0.45, -0.65, -1.6, 0, -0.55);
      ctx.bezierCurveTo(0.65, -1.6, 1.9, -0.45, 0, 0.96);
      ctx.fillStyle = "#fb7174"; ctx.fill(); ctx.restore();
    }
    function marker(obj, x, y, r) {
      if (obj.kind === "heart") { heart(x, y, r); return; }
      disc(x, y, r, obj.kind === "doom" ? "#0a0910" : obj.color);
      if (obj.kind === "doom") {
        ctx.strokeStyle = "#f2a0a6"; ctx.lineWidth = Math.max(0.7, r / 9);
        ctx.beginPath(); ctx.moveTo(x, y - r * 0.52); ctx.lineTo(x, y + r * 0.1); ctx.stroke();
        ctx.fillStyle = "#f2a0a6"; ctx.fillRect(x - r / 13, y + r * 0.27, r / 6, r / 6);
      }
    }
    function map(run) {
      // 50 x 50 in the 200 x 200 viewport. World x/y use the same scale.
      const x = SIZE - 50, y = 0, scale = 0.135;
      ctx.save(); ctx.beginPath(); ctx.rect(x, y, 50, 50); ctx.clip();
      ctx.fillStyle = "rgba(9,22,30,0.94)"; ctx.fillRect(x, y, 50, 50);
      for (const obj of run.objects) {
        const my = 43 - (obj.y - run.y) * scale;
        if (my > 46 || my < -4) continue;
        marker(obj, x + 25 + (obj.x - run.x) * scale, my, obj.kind === "heart" ? 2 : Math.max(1.4, obj.radius * scale));
      }
      disc(x + 25, 43, 2.1, api.oldWoodMasterDefinition.color);
      ctx.strokeStyle = "#bb965c"; ctx.strokeRect(x + 0.5, 0.5, 49, 49);
      ctx.restore();
    }
    const sky = ctx.createLinearGradient(0, 0, 0, SIZE);
    sky.addColorStop(0, "#142535"); sky.addColorStop(0.72, "#38505b"); sky.addColorStop(1, "#716755");
    return function paint(run, mapOpen) {
      const pixels = Math.min(1000, Math.max(200, Math.round(canvas.clientWidth * (root.devicePixelRatio || 1))));
      if (pixels !== canvas.width) canvas.width = canvas.height = pixels;
      ctx.setTransform(pixels / SIZE, 0, 0, pixels / SIZE, 0, 0);
      ctx.fillStyle = sky; ctx.fillRect(0, 0, SIZE, SIZE);
      const sy = altitude => SIZE - (altitude - run.floor);
      for (let level = Math.ceil(run.floor / 50) * 50; level <= run.floor + SIZE; level += 50) {
        const y = sy(level);
        ctx.fillStyle = "#83918b"; ctx.fillRect(0, y, 5, 0.6);
        ctx.font = '5px monospace'; ctx.fillText(String(level), 6, y + 2);
      }
      if (sy(-10) < SIZE) {
        ctx.fillStyle = "#433526"; ctx.fillRect(0, sy(-10), SIZE, SIZE - sy(-10));
      }
      for (const p of run.planks) {
        if (sy(p.y + p.height) <= SIZE + 3) board(p, p.x, sy(p.y + p.height / 2), p.width, p.height, false, 1);
      }
      for (const obj of run.objects) {
        const y = sy(obj.y);
        if (y + obj.radius + 5 < 0 || y - obj.radius > SIZE) continue;
        if (obj.kind === "resident") board(obj, obj.x, y + obj.radius + 1.5, obj.radius * 2 + 3, 3, true, 1);
        marker(obj, obj.x, y, obj.radius);
        if (obj.kind === "resident") api.drawMobileBallHp(ctx, "100", obj.x, y, pixels / SIZE);
      }
      const p = run.preview;
      const work = run.nailing;
      if (work) work.preview.draw({effect: work.preview}, ctx);
      else if (p) board(p, p.x, sy(p.y + p.height / 2), p.width, p.height, false, run.phase === "aim" ? 0.55 : 0.86, 0);
      ctx.drawImage(body, run.x - radius - 2, sy(run.y) - radius - 2, radius * 2 + 4, radius * 2 + 4);
      if (work) api.drawOldWoodMasterHammer(ctx, work.body, work);
      for (const effect of run.visuals.effects) {
        ctx.save(); ctx.translate(0, run.floor - effect.towerFloor);
        effect.draw({effect}, ctx); ctx.restore();
      }
      if (mapOpen) map(run);
    };
  }

  api.createWoodTowerGame = function (el, host, show, menu) {
    const screen = el("section", "screen wood-tower");
    screen.id = "woodTowerScreen";
    function button(text, click, className = "pixel-button") {
      const b = el("button", className, text); b.type = "button"; b.onclick = click; return b;
    }
    const back = button("←", handleBack, "pixel-button tournament-back-button");
    back.setAttribute("aria-label", "返回");
    const header = el("header", "wood-heading");
    header.append(back, el("h2", "title selection-title", "我是老木师"));
    const stats = el("div", "wood-stats");
    const hearts = el("strong", ""), score = el("span", ""), kills = el("span", "");
    stats.append(hearts, score, kills);
    const canvas = el("canvas", "wood-world");
    canvas.width = canvas.height = 400;
    canvas.setAttribute("aria-label", "木塔和上方的浮木住户");
    let paint;
    const note = el("p", "wood-note");
    note.setAttribute("role", "status");
    const build = button("搭建", act);
    const mapButton = button("查看地图", () => { mapOpen = !mapOpen; refresh(); paint(run, mapOpen); });
    const ranking = button("最高榜", showScores);
    const controls = el("div", "wood-controls");
    controls.append(build, mapButton, ranking);
    const sheet = el("section", "wood-sheet");
    sheet.hidden = true;
    sheet.setAttribute("role", "dialog");
    sheet.setAttribute("aria-modal", "true");
    const panel = el("div", "wood-panel");
    sheet.append(panel);
    screen.append(header, stats, canvas, note, controls, sheet);
    document.querySelector(".app").append(screen);
    const fade = el("div", "wood-fade");
    fade.setAttribute("aria-hidden", "true");
    document.body.append(fade);

    let run = null, frame = 0, previous = 0, mapOpen = false, started = false;
    let crossing = false, inBattle = false, recorded = false, scores = readScores();
    function text(node, value) { if (node.textContent !== value) node.textContent = value; }
    function refresh() {
      text(hearts, "♥ " + run.lives);
      text(score, run.score + " 分");
      text(kills, "击败 " + run.kills);
      text(mapButton, mapOpen ? "收起地图" : "查看地图");
      mapButton.setAttribute("aria-pressed", String(mapOpen));
      const over = run.phase === "over", resume = run.phase === "resume";
      text(build, !started ? "开始搭建" : over ? "再搭一局" : resume ? "继续攀登" : run.phase === "retry" ? "重试对决" : "搭建");
      build.disabled = started && !["aim", "resume", "over", "retry"].includes(run.phase);
      text(note, !started ? "浮木师的住户搬上了云端。看准木板，盖一座比他们更高的塔！"
        : run.message || "让新板底边搭住上一块木板，点「搭建」落板。");
    }
    function saveScore() {
      if (!started || recorded) return;
      recorded = true;
      api.toyWoodTowerLeaderboard.submit(run.score);
    }
    function closeSheet() { sheet.hidden = true; previous = 0; build.focus(); schedule(); }
    function openSheet(title) {
      sheet.hidden = false;
      panel.replaceChildren(el("h3", "", title));
    }
    function showScores() {
      openSheet("木塔排行榜");
      panel.append(api.toyWoodTowerLeaderboard.render(el));
      const close = button("返回木塔", closeSheet); panel.append(close); close.focus();
    }
    function leave() {
      saveScore();
      cancelAnimationFrame(frame); frame = 0;
      sheet.hidden = true; run = null;
      menu();
    }
    function handleBack() {
      if (crossing) return true;
      if (inBattle) {
        const status = host.getBattleStatus();
        if (status.state === "running" || status.state === "ended") returnFromDuel(status);
      } else if (!sheet.hidden) closeSheet();
      else if (!started || run.phase === "over") leave();
      else {
        openSheet("结束本局并记录成绩？");
        const stay = button("继续搭建", closeSheet);
        panel.append(stay, button("结算并返回", leave)); stay.focus();
      }
      return true;
    }
    function fresh() {
      run = new api.WoodTowerRun();
      recorded = false; previous = 0; mapOpen = false;
    }
    function act() {
      if (crossing || !sheet.hidden) return;
      if (run.phase === "retry") { run.phase = "duel"; startDuel(); return; }
      if (!started || run.phase === "over") {
        if (started) fresh();
        started = true;
      } else if (run.phase === "resume") {
        run.phase = "climb"; run.message = "";
      } else run.build();
      refresh(); paint(run, mapOpen); schedule();
    }
    // Both screen changes occur behind the opaque layer; only one can be in flight.
    function transition(change) {
      crossing = true;
      fade.classList.add("cover");
      const ms = root.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 190;
      root.setTimeout(() => {
        change();
        fade.classList.remove("cover");
        root.setTimeout(() => { crossing = false; previous = 0; schedule(); }, ms);
      }, ms);
    }
    function startDuel() {
      transition(() => {
        const config = api.createModeBattleConfig("1v1", [api.oldWoodMasterDefinition.id], [run.opponent.id]);
        if (host.startBattle(config)) {
          screen.classList.remove("active");
          document.body.classList.add("wood-duel");
          inBattle = true;
        } else {
          run.phase = "retry";
          run.message = "对决尚未开始。";
          refresh();
        }
      });
    }
    function returnFromDuel(status) {
      transition(() => {
        inBattle = false;
        document.body.classList.remove("wood-duel");
        const win = status.state === "ended" && status.winnerTeamId === "left";
        run.settleDuel(win);
        host.showMenu();
        show(screen);
        if (run.phase === "over") saveScore();
        refresh(); paint(run, mapOpen);
      });
    }
    function schedule() {
      if (run && !frame && !crossing && !document.hidden && sheet.hidden) frame = requestAnimationFrame(tick);
    }
    function tick(now) {
      frame = 0;
      if (crossing || !run || document.hidden || !sheet.hidden) return;
      if (inBattle) {
        const status = host.getBattleStatus();
        if (status.state === "ended" && status.fadesComplete) returnFromDuel(status);
        else schedule();
        return;
      }
      if (!started || ["resume", "over", "retry"].includes(run.phase)) { paint(run, mapOpen); return; }
      let dt = previous ? Math.min((now - previous) / 1000, 0.08) : 0;
      previous = now;
      const phase = run.phase, message = run.message, lives = run.lives;
      while (dt > 0 && run.phase !== "duel" && run.phase !== "over") {
        const step = Math.min(dt, 1 / 60);
        run.step(step); dt -= step;
      }
      if (phase !== run.phase || message !== run.message || lives !== run.lives) refresh();
      paint(run, mapOpen);
      if (run.phase === "duel") startDuel();
      else if (run.phase === "over") saveScore();
      else schedule();
    }
    document.addEventListener("visibilitychange", () => { previous = 0; schedule(); });
    root.addEventListener("resize", () => { if (run && !inBattle) paint(run, mapOpen); });
    return function open() {
      if (!paint) paint = createTowerPainter(canvas);
      fresh(); started = false;
      host.setExternalBattleController({handleBack, handleExit: handleBack});
      show(screen); refresh(); paint(run, mapOpen);
    };
  };
})(globalThis);
