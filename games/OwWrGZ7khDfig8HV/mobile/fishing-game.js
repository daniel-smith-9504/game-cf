(function (api) {
  "use strict";
  api.createFishingGame = function (el, host, show, menu) {
    const { pools, draw, pick } = api.riverFishing;
    const pool = pools();
    const get = id => api.ballRegistry.get(id);
    function page(title) {
      const section = el("section", "screen river-screen");
      section.append(el("h2", "title selection-title", title));
      document.querySelector(".app").append(section);
      return section;
    }
    function button(label, action) {
      const btn = el("button", "pixel-button", label);
      btn.onclick = action;
      return btn;
    }
    const setup = page("我是鱼钩");
    const scene = page("河中救援");
    const bank = page("岸上集结");
    let mode, left, enemy, catches, targets, angle, length, time, phase, caught, frame, previous, failed;
    const story = el("p", "river-story", "协同作战就要开场了，伙伴们却全掉进了河里。看准绳钩摆动的方向，把队友捞上岸！");
    const difficulty = el("select", "selection-control");
    for (const [id, name] of [["random","完全随机"],["easy","简单"],["hard","困难"]]) difficulty.add(new Option(name, id));
    const size = el("select", "selection-control");
    for (let i = 1; i <= 6; i++) size.add(new Option(i + " 人", i));
    const sizeRow = el("label", "river-row", "敌队人数");
    const difficultyRow = el("label", "river-row", "难度");
    difficultyRow.append(difficulty);
    sizeRow.append(size);
    const rule = el("p", "river-story");
    function explain() {
      mode = difficulty.value;
      sizeRow.hidden = mode === "random";
      rule.textContent = mode === "random" ? "固定 5 钩 · 全角色随机 · 敌队随机 1–6 人" :
        mode === "easy" ? "每名对手 3 钩 · 30% 杂鱼 · 无规格外和恶魔" :
        "每名对手 2 钩 · 50% 杂鱼 / 25% 小兵 / 15% 普通 / 10% 厄运";
    }
    difficulty.onchange = explain;
    explain();
    setup.append(story, difficultyRow, sizeRow, rule, button("出发捕捞", begin), button("返回", menu));
    const status = el("p", "river-status");
    const water = el("canvas", "river-water");
    water.width = 400;
    water.height = 380;
    water.setAttribute("aria-label", "河面，点击抛钩");
    const ctx = water.getContext("2d");
    const cast = button("抛钩", launch);
    const report = el("p", "river-story");
    report.setAttribute("aria-live", "polite");
    scene.append(status, water, cast, report, button("返回", open));
    water.onclick = launch;
    const result = el("p", "river-story");
    const list = el("div", "river-catches");
    const fight = button("开始协同作战", () => {
      const config = api.createModeBattleConfig("coop", ["fishHook", ...catches], enemy, { rescuedRoster: true });
      if (host.startBattle(config)) bank.classList.remove("active");
    });
    bank.append(result, list, fight, button("重新捕捞", open));
    const overlay = el("div", "river-overlay");
    overlay.hidden = true;
    const card = el("article", "river-card");
    card.setAttribute("role", "dialog");
    card.setAttribute("aria-modal", "true");
    card.setAttribute("aria-labelledby", "riverCatchName");
    const name = el("h3", "");
    name.id = "riverCatchName";
    const description = el("p", "");
    const stats = el("dl", "river-stats");
    const confirm = button("继续捕捞", dismiss);
    card.append(el("span", "river-kicker", "救援成功"), name, description, stats, confirm);
    overlay.append(card);
    scene.append(overlay);
    function inspect(d) {
      name.textContent = d.name;
      card.style.setProperty("--catch-color", d.color);
      description.textContent = d.description;
      stats.replaceChildren();
      const values = [["生命", d.stats.maxHp], ["速度", d.stats.speed], ["直径", 2 * d.stats.radius]];
      for (const [label, value] of values.concat(d.catchStats || [])) {
        stats.append(el("dt", "", label), el("dd", "", String(value)));
      }
      confirm.textContent = left ? "继续捕捞" : "查看队伍";
      overlay.hidden = false;
      confirm.focus();
    }
    function dismiss() {
      overlay.hidden = true;
      if (!left) { prepare(); return; }
      phase = "aim";
      previous = null;
      refresh();
      cast.focus();
      frame = requestAnimationFrame(tick);
    }
    function stop() { cancelAnimationFrame(frame); }
    function open() {
      stop();
      overlay.hidden = true;
      host.setExternalBattleController({
        handleBack() { if (!overlay.hidden) dismiss(); else if (setup.classList.contains("active")) menu(); else open(); return true; },
        handleExit() { open(); return true; }
      });
      show(setup);
    }
    function spawn(i) {
      return Object.assign(draw(mode, pool), { x: 34 + (i % 4) * 100 + Math.random() * 30,
        y: 106 + Math.floor(i / 4) * 78 + Math.random() * 25, vx: (10 + Math.random() * 5) * (Math.random() < 0.5 ? -1 : 1) });
    }
    function begin() {
      const count = mode === "random" ? 1 + Math.floor(Math.random() * 6) : Number(size.value);
      left = mode === "random" ? 5 : count * (mode === "easy" ? 3 : 2);
      enemy = Array.from({ length: count }, () => pick(Math.random() < 0.3 ? pool.elite : pool.normal, Math.random).id);
      catches = [];
      targets = Array.from({length: 16}, (_, i) => spawn(i));
      length = 23; angle = time = 0; phase = "aim"; caught = null; failed = false;
      previous = null;
      report.textContent = "点击河面或「抛钩」出手。水下数字是伪装，空钩也消耗次数。";
      show(scene);
      refresh();
      frame = requestAnimationFrame(tick);
    }
    function refresh() {
      status.textContent = "余钩 " + left + "　·　已救 " + catches.length + "　·　敌队 " + enemy.length;
      cast.disabled = phase !== "aim" && phase !== "done";
      cast.textContent = phase === "done" ? (failed ? "重新捕捞" : "查看队伍") : "抛钩";
    }
    function launch() {
      if (phase === "done") { if (failed) open(); else prepare(); return; }
      if (phase !== "aim") return;
      left--; phase = "out"; refresh();
    }
    function land() {
      let rescued = null;
      if (!caught) report.textContent = "空钩。";
      else {
        if (caught.doom) {
          if (catches.length) {
            const lost = catches.splice(Math.floor(Math.random() * catches.length), 1)[0];
            report.textContent = "厄运！" + get(lost).name + " 被抹杀。";
          } else { failed = true; report.textContent = "厄运抹杀了鱼钩，本次救援失败。"; }
        } else {
          catches.push(caught.id);
          const d = get(caught.id);
          rescued = d;
          report.textContent = "已上岸：" + d.name;
        }
        const i = targets.indexOf(caught);
        targets[i] = spawn(i);
        caught = null;
      }
      phase = rescued ? "reveal" : failed || !left ? "done" : "aim";
      if (rescued) inspect(rescued);
      refresh();
    }
    const linePath = [{x: 200, y: 38}];
    const tip = () => ({x: linePath[0].x + Math.sin(angle) * length, y: linePath[0].y + Math.cos(angle) * length});
    function tick(now) {
      if (!scene.classList.contains("active")) return;
      const dt = previous === null ? 0 : Math.min(0.035, (now - previous) / 1000);
      previous = now;
      for (const t of targets) {
        if (t === caught) continue;
        t.x += t.vx * dt;
        if (t.x < t.radius || t.x > 400 - t.radius) {
          t.x = Math.max(t.radius, Math.min(400 - t.radius, t.x)); t.vx *= -1;
        }
      }
      if (phase === "aim") { time += dt; angle = Math.sin(time * 1.5) * 1.22; }
      if (phase === "out") {
        length += 245 * dt;
        const p = tip();
        caught = targets.find(t => Math.hypot(t.x - p.x, t.y - p.y) <= t.radius + 3);
        if (caught || p.x <= 4 || p.x >= 396 || p.y >= 374) phase = "in";
      } else if (phase === "in") {
        length = Math.max(23, length - (caught ? 180 : 320) * dt);
        if (length === 23) land();
      }
      const p = tip();
      if (caught) { caught.x = p.x; caught.y = p.y; }
      ctx.clearRect(0, 0, 400, 380);
      ctx.fillStyle = "#87e4d7"; ctx.fillRect(0, 65, 400, 2);
      function ball(x, y, r, color) {
        ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fillStyle = color; ctx.fill(); ctx.strokeStyle = "#122431"; ctx.lineWidth = 2; ctx.stroke();
        api.drawMobileBallHp(ctx, "100", x, y);
      }
      const direction = phase === "in" && !caught ? -1 : 1;
      const hook = { x: p.x, y: p.y, path: linePath, vx: direction * Math.sin(angle), vy: direction * Math.cos(angle) };
      api.fishHookDrawLine(hook, ctx);
      targets.forEach(t => ball(t.x, t.y, t.radius, t.color));
      api.fishHookDrawTip(hook, ctx);
      ball(200, 30, 17, get("fishHook").color);
      if (phase !== "done" && phase !== "reveal") frame = requestAnimationFrame(tick);
    }
    function prepare() {
      stop();
      show(bank);
      result.textContent = "鱼钩首发 · 我方共 " + (1 + catches.length) + " 人　|　对手：" + enemy.map(id => get(id).name).join("、");
      list.replaceChildren();
      ["fishHook", ...catches].forEach(id => {
        const d = get(id);
        list.append(el("span", "river-member", d.name + " · HP " + d.stats.maxHp));
      });
    }
    return open;
  };
})(globalThis.BallBattle);
