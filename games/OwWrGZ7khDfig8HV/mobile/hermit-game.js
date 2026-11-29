(function (api) {
  "use strict";
  const W = 360, H = 418, duration = 45;
  const vampire = 6, hammer = 8;
  // Ellipse axes follow the silhouettes in the sprite strip, with a small touch allowance.
  const axes = [[26,27],[25,24],[24,26],[33,15],[32,9],[26,26],[24,29],[28,28],[19,31],[27,27]];
  const colors = ["#fa5445","#ffcd55","#98dd57","#ffc64e","#99c856","#ff7662","#ea5264","#cdd4d5","#ffe09c","#efb968"];
  const image = new Image();
  const atlasUrl = new URL("hermit-items.png", document.currentScript.src).href;
  image.src = atlasUrl;
  const random = (a, b) => a + Math.random() * (b - a);

  function contact(item, a, b) {
    const cos = Math.cos(item.angle), sin = Math.sin(item.angle);
    const [rx, ry] = axes[item.kind];
    function local(p) {
      const dx = p.x - item.x, dy = p.y - item.y;
      return {x: (cos * dx + sin * dy) / rx, y: (-sin * dx + cos * dy) / ry};
    }
    const p = local(a), q = local(b), dx = q.x - p.x, dy = q.y - p.y;
    const t = Math.max(0, Math.min(1, -(p.x * dx + p.y * dy) / (dx * dx + dy * dy || 1)));
    return {hit: Math.hypot(p.x + dx * t, p.y + dy * t) <= 1, outside: Math.hypot(q.x, q.y) > 1.12};
  }

  api.createHermitGame = function (el, host, show, menu) {
    const entry = el("button", "pixel-button", "我是隐者");
    const page = el("section", "screen hermit-game");
    page.setAttribute("aria-label", "我是隐者");
    const head = el("header", "hermit-head");
    const back = el("button", "pixel-button", "←");
    back.setAttribute("aria-label", "返回小游戏");
    head.append(back, el("h2", "", "我是隐者"));
    const hud = el("div", "hermit-hud");
    const scoreLabel = el("span"), timeLabel = el("span");
    hud.append(scoreLabel, timeLabel);
    const stage = el("div", "hermit-stage");
    const canvas = el("canvas");
    canvas.setAttribute("aria-label", "划过抛起的物件进行劈砍");
    const ctx = canvas.getContext("2d");
    const panel = el("div", "hermit-panel");
    const heading = el("h3"), story = el("p"), rules = el("p"), start = el("button", "pixel-button");
    const board = api.createToyScoreBoard(5);
    const openBoard = el("button", "pixel-button", "全站最高分榜");
    const rankings = el("section", "screen hermit-game");
    const rankHead = el("header", "hermit-head");
    const rankBack = el("button", "pixel-button", "←");
    rankBack.setAttribute("aria-label", "返回我是隐者");
    rankHead.append(rankBack, el("h2", "", "隐者全站最高分榜"));
    const rankContent = el("div", "hermit-rank-content");
    rankings.append(rankHead, rankContent);
    panel.append(heading, story, rules, start, openBoard);
    stage.append(canvas, panel);
    page.append(head, hud, stage);
    document.querySelector("main.app").append(page, rankings);
    let phase = "closed", score, time, chain, best, wave, nextWave, last, frame, bag;
    let objects, fragments, marks, trail, pointer, previous;

    function status() {
      scoreLabel.textContent = "得分 " + score;
      timeLabel.textContent = Math.ceil(time) + " 秒";
    }
    function resetInput() {
      pointer = null;
      previous = null;
      chain = 0;
      trail = [];
      for (const item of objects) item.inside = false;
    }
    function reset() {
      objects = []; fragments = []; marks = []; bag = [];
      score = best = wave = 0;
      time = duration;
      nextWave = 0.1;
      last = null;
      resetInput();
      status();
    }
    function close() {
      if (rankings.classList.contains("active")) {
        show(page);
        fit();
        openBoard.focus();
        return true;
      }
      phase = "closed";
      cancelAnimationFrame(frame);
      resetInput();
      menu();
      entry.focus();
      return true;
    }
    function fit() {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.round(rect.width * dpr));
      canvas.height = Math.max(1, Math.round(rect.height * dpr));
      draw();
    }
    function sprite(kind, size = 66) {
      if (image.complete && image.naturalWidth) {
        ctx.drawImage(image, kind * 128, 0, 128, 128, -size / 2, -size / 2, size, size);
      }
    }
    function draw() {
      if (phase === "closed") return;
      ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
      ctx.clearRect(0, 0, W, H);
      if (phase === "intro" || phase === "done") {
        [0, 3, 1, 2, 9].forEach((kind, i) => {
          ctx.save(); ctx.translate(44 + i * 68, 67 + 7 * Math.cos(i)); ctx.rotate((i - 2) * 0.14);
          sprite(kind, 72); ctx.restore();
        });
      }
      for (const item of objects) {
        ctx.save(); ctx.translate(item.x, item.y); ctx.rotate(item.angle);
        sprite(item.kind);
        ctx.restore();
        if (item.kind === vampire || item.kind === hammer) {
          ctx.font = "bold 13px sans-serif"; ctx.textAlign = "center";
          ctx.fillStyle = item.kind === vampire ? "#7e162c" : "#41321a";
          ctx.fillRect(item.x - 17, item.y + 29, 34, 17);
          ctx.fillStyle = "#fff4cf";
          ctx.fillText(item.kind === vampire ? "禁砍" : "×" + item.hits, item.x, item.y + 42);
        }
      }
      for (const part of fragments) {
        ctx.save(); ctx.translate(part.x, part.y); ctx.rotate(part.angle);
        ctx.globalAlpha = Math.min(1, part.life * 3);
        ctx.rotate(part.cut); ctx.beginPath(); ctx.rect(-46, part.side > 0 ? 0 : -46, 92, 46);
        ctx.clip(); ctx.rotate(-part.cut); sprite(part.kind); ctx.restore();
      }
      if (trail.length > 1) {
        ctx.save(); ctx.strokeStyle = "#fff6cf"; ctx.shadowColor = "#82e5cf"; ctx.shadowBlur = 7;
        ctx.lineCap = "round"; ctx.lineWidth = 3; ctx.beginPath();
        trail.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y));
        ctx.stroke(); ctx.restore();
      }
      for (const mark of marks) {
        ctx.save(); ctx.textAlign = "center"; ctx.font = "bold 18px sans-serif";
        ctx.globalAlpha = Math.min(1, mark.life * 4);
        ctx.strokeStyle = "#231911"; ctx.lineWidth = 3; ctx.strokeText(mark.text, mark.x, mark.y);
        ctx.fillStyle = mark.color; ctx.fillText(mark.text, mark.x, mark.y); ctx.restore();
      }
    }
    function launch() {
      const count = Math.min(4, 2 + Math.floor(wave / 7));
      for (let i = 0; i < count; i++) {
        if (!bag.length) {
          bag = [0,1,2,3,4,5,6,7,8,9,0,1,2,5];
          for (let j = bag.length - 1; j > 0; j--) {
            const n = Math.floor(Math.random() * (j + 1));
            [bag[j], bag[n]] = [bag[n], bag[j]];
          }
        }
        const kind = bag.pop();
        const x = 35 + (W - 70) * (i + random(0.15,0.85)) / count;
        objects.push({kind, x, y: H + 32 + i * 12, vx: (W/2 - x) * random(0.14,0.48),
          vy: random(-610,-515), angle: random(-0.7,0.7), spin: random(-2,2),
          hits: kind === hammer ? 5 : 1, inside: false});
      }
      wave++;
      nextWave = Math.max(0.95, 1.65 - wave * 0.021);
    }
    function finish() {
      phase = "done";
      board.submit(score);
      resetInput();
      objects = []; fragments = []; marks = [];
      heading.textContent = "收刀";
      story.textContent = "得分 " + score + "　·　最高连斩 " + best;
      rules.textContent = "";
      start.textContent = "再来一局";
      panel.hidden = false;
      start.focus();
    }
    function tick(now) {
      if (phase !== "play" || document.hidden) return;
      const elapsed = last === null ? 0 : (now - last) / 1000;
      last = now;
      const dt = Math.min(0.05, elapsed);
      time = Math.max(0, time - elapsed);
      if (time === 0) finish();
      else {
        nextWave -= dt;
        if (nextWave <= 0) launch();
        for (const o of objects.concat(fragments)) {
          o.vy += 550 * dt;
          o.x += o.vx * dt; o.y += o.vy * dt; o.angle += o.spin * dt;
        }
        objects = objects.filter(o => o.y < H + 75 || o.vy < 0);
        fragments = fragments.filter(o => (o.life -= dt) > 0);
        marks = marks.filter(m => { m.y -= 26 * dt; m.life -= dt; return m.life > 0; });
        trail = trail.filter(p => now - p.at < 120);
        frame = requestAnimationFrame(tick);
      }
      status(); draw();
    }
    function startRun() {
      if (phase !== "intro" && phase !== "done") return;
      if (!image.naturalWidth) {
        rules.textContent = "物件图像正在加载，请稍后再试。";
        if (image.complete) image.src = atlasUrl;
        return;
      }
      reset(); phase = "play"; panel.hidden = true;
      frame = requestAnimationFrame(tick);
    }
    function point(event) {
      const rect = canvas.getBoundingClientRect();
      return {x: (event.clientX - rect.left) * W / rect.width, y: (event.clientY - rect.top) * H / rect.height, at: performance.now()};
    }
    function swipe(event) {
      if (pointer !== event.pointerId || phase !== "play") return;
      const p = point(event), a = previous;
      if (Math.hypot(p.x - a.x, p.y - a.y) < 3) return;
      previous = p;
      trail.push(p);
      const angle = Math.atan2(p.y - a.y, p.x - a.x);
      for (const item of objects) {
        const touch = contact(item, a, p);
        if (touch.hit && !item.inside) {
          let label;
          if (item.kind === vampire) {
            score = Math.max(0, score - 5); chain = 0; label = "禁砍 −5"; item.hits = 0;
          } else {
            chain++; best = Math.max(best, chain);
            const gain = Math.min(chain, 5);
            score += gain; item.hits--;
            label = chain === 1 ? "+1" : chain + " 连斩 +" + gain;
            if (item.hits) item.vy = Math.min(item.vy, -180);
            else for (const side of [-1, 1]) {
              fragments.push({...item, side, cut: angle - item.angle,
                vx: item.vx - side * Math.sin(angle) * 90,
                vy: item.vy * 0.3 + side * Math.cos(angle) * 75 - 48,
                spin: side * 2, life: 0.52});
            }
          }
          marks.push({x: item.x, y: item.y - 28, text: label, color: colors[item.kind], life: 0.65});
        }
        item.inside = (item.inside || touch.hit) && !touch.outside;
      }
      objects = objects.filter(o => o.hits);
      status(); draw();
    }
    canvas.onpointerdown = e => {
      if (phase !== "play" || pointer !== null || e.button !== 0) return;
      e.preventDefault(); pointer = e.pointerId; previous = point(e); trail = [previous]; chain = 0;
      canvas.setPointerCapture(pointer);
    };
    canvas.onpointermove = swipe;
    canvas.onpointerup = e => { if (e.pointerId === pointer) { swipe(e); resetInput(); } };
    canvas.onpointercancel = canvas.onlostpointercapture = e => { if (e.pointerId === pointer) resetInput(); };
    start.onclick = startRun;
    openBoard.onclick = () => {
      show(rankings);
      rankContent.replaceChildren(board.render(el));
      rankBack.focus();
    };
    rankBack.onclick = close;
    back.onclick = close;
    entry.onclick = () => {
      reset(); phase = "intro";
      heading.textContent = "这一筐，归我了。";
      story.textContent = "隐者回到家，瞥见桌上堆成山的水果。手一痒，刀已经出鞘了。";
      rules.textContent = "划过物件得分，一刀切多个可连斩。避开吸血鬼，误砍扣 5 分；锤头可以来回砍 5 次。";
      start.textContent = "开始劈砍"; panel.hidden = false;
      host.setExternalBattleController({handleBack: close, handleExit: close});
      show(page); fit();
    };
    window.addEventListener("resize", () => { if (phase !== "closed") fit(); });
    image.addEventListener("load", draw);
    document.addEventListener("visibilitychange", () => {
      if (phase !== "play") return;
      cancelAnimationFrame(frame); resetInput(); last = null;
      if (!document.hidden) frame = requestAnimationFrame(tick);
    });
    return entry;
  };
})(globalThis.BallBattle);
