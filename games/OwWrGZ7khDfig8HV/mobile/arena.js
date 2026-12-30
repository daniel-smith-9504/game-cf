(function initializeToyArena(root) {
  "use strict";
  const api = root.BallBattle;
  const host = api.battleHost;
  const cards = api.toyArenaCards;
  const anchor = document.getElementById("tournamentMenuBtn");
  const app = document.querySelector("main.app");
  if (!anchor || !app || !host) return;
  const pool = api.ballRegistry.list().filter(ball => cards.tiers[ball.rosterType] && !ball.healthless);
  const points = api.toyArenaPoints;
  let phase, round, wins, lead, allies, enemies, enemyGroups, legal, target, selected, opponent, field;
  let report, frame, confirmingExit, account, match, period = "month";

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }
  function button(text, action) {
    const node = el("button", "pixel-button", text);
    node.type = "button";
    node.addEventListener("click", action);
    return node;
  }
  const menu = button("竞技场", enter);
  menu.id = "toyArenaMenuBtn";
  anchor.after(menu);
  const screen = el("section", "screen toy-arena");
  screen.id = "toyArenaScreen";
  screen.setAttribute("aria-label", "竞技场");
  const header = el("header", "toy-arena-heading");
  const back = button("←", handleBack);
  back.setAttribute("aria-label", "返回");
  header.append(back, el("h2", "", "竞技场"));
  const status = el("p", "toy-arena-report");
  status.setAttribute("role", "status");
  const preview = el("div", "toy-arena-field");
  preview.setAttribute("aria-label", "本轮战场");
  const squads = el("div", "toy-arena-squads");
  const action = el("div", "toy-arena-actions");
  const board = el("details", "toy-arena-panel");
  board.id = "toyArenaLeaderboard";
  const tabs = el("div", "toy-arena-actions");
  const boardContent = el("div");
  board.append(el("summary", "", "竞技场积分榜"), tabs, boardContent);
  function drawBoard() {
    if (!board.open) return;
    tabs.replaceChildren();
    for (const [key, name] of [["month", "本月"], ["all", "总榜"]]) {
      const tab = button(name, () => { period = key; drawBoard(); });
      tab.disabled = key === period;
      tabs.append(tab);
    }
    const content = el("div", "", "正在加载积分榜…");
    boardContent.replaceChildren(content);
    points.render(el, period, content).catch(() => { content.textContent = "积分榜暂时无法加载。"; });
  }
  board.addEventListener("toggle", drawBoard);
  const rules = el("details", "toy-arena-panel");
  rules.append(el("summary", "", "出牌与计分规则"),
    el("p", "", "每局开场双方各抽 11 张牌。杂鱼每种两张，先发不同角色再发第二张；其他角色各一张。先抽类型再抽角色，杂鱼、普通、精英、超规格的基础权重为 40、40、16、4。某类抽尽后由其他类型分配概率。"),
    el("p", "", "杂鱼 1 点、普通 2 点、精英 4 点、超规格 8 点。轮流领出，首轮随机；领出 1～8 点，对方必须等点跟牌。每轮打出的牌弃掉，余牌留到下一轮。若双方余牌凑不出相同点数，按已赢轮数结算。"),
    el("p", "", "五轮三胜，五轮打满比较胜轮数。单轮超过 90 个战斗秒按队伍剩余血量比例裁定，相同即平。整场胜 +3、平 +1，落败或退出 +0。月榜按北京时间自然月累计。"));
  screen.append(header, status, preview, squads, action, board, rules);
  app.append(screen);

  const cost = group => group.reduce((sum, card) => sum + cards.tiers[card.rosterType].cost, 0);
  const names = group => group.map(card => card.name).join("、");
  function startRound() {
    enemyGroups = cards.combinations(enemies);
    const ours = cards.combinations(allies);
    legal = [1,2,3,4,5,6,7,8].filter(n => ours[n].length && enemyGroups[n].length);
    if (!legal.length) return false;
    round++;
    field = cards.field();
    target = lead ? 0 : cards.pick(legal);
    opponent = lead ? [] : cards.pick(enemyGroups[target]);
    selected = [];
    phase = "pick";
    return true;
  }
  function fresh() {
    match = {};
    account = points.connect();
    round = 0;
    wins = [0, 0];
    report = "";
    confirmingExit = false;
    lead = Math.random() < 0.5;
    allies = cards.deal(pool);
    enemies = cards.deal(pool);
    startRound();
    board.open = false;
  }
  function showArena() {
    host.showMenu();
    app.querySelector("#menuScreen").classList.remove("active");
    screen.classList.add("active");
    document.body.classList.remove("toy-arena-duel");
    root.scrollTo(0, 0);
    render();
  }
  function enter() {
    fresh();
    rules.open = false;
    host.setExternalBattleController({handleBack, handleExit: handleBack});
    showArena();
    back.focus();
  }
  function leave() {
    root.cancelAnimationFrame(frame);
    phase = "closed";
    screen.classList.remove("active");
    document.body.classList.remove("toy-arena-duel");
    host.setExternalBattleController(null);
    host.showMenu();
    menu.focus();
  }
  function handleBack() {
    if (phase === "result") return true;
    if (phase === "battle") {
      root.cancelAnimationFrame(frame);
      phase = "break";
      showArena();
    } else if (confirmingExit) {
      confirmingExit = false;
      render();
    } else if (phase === "done" || (round === 1 && phase === "pick")) leave();
    else { confirmingExit = true; render(); }
    return true;
  }
  function render() {
    action.replaceChildren();
    squads.hidden = preview.hidden = confirmingExit || phase === "done";
    if (confirmingExit) {
      status.textContent = "离开会结束本局，本局不计分。";
      action.append(button("继续本局", handleBack), button("结束并离开", leave));
      return;
    }
    if (phase === "done") {
      status.textContent = report;
      action.append(button("再来一局", () => { fresh(); render(); }));
      return;
    }
    const {shape, width, height} = field.arena;
    preview.replaceChildren(...[cards.shapes[shape], "↔ " + width + " × " + height,
      cards.motions[field.motion]].map(label => el("span", "", label)));
    const own = el("section", "toy-arena-panel");
    own.append(el("h3", "", "我的手牌 · " + allies.length + " 张 · " + cost(selected) + " 点已选"));
    const grid = el("div", "toy-arena-team");
    for (const member of allies) {
      const tier = cards.tiers[member.rosterType];
      const active = selected.includes(member);
      const card = button("", () => {
        selected = active ? selected.filter(ball => ball !== member) : selected.concat(member);
        render();
      });
      card.classList.add("toy-arena-card");
      card.style.setProperty("--ball-color", member.color);
      card.setAttribute("aria-pressed", String(active));
      card.append(el("strong", "", member.name), el("small", "", tier.name + " · " + tier.cost + " 点"));
      card.disabled = phase !== "pick" || (!active && cost(selected) + tier.cost > (target || legal[legal.length - 1]));
      grid.append(card);
    }
    own.append(grid);
    const enemy = el("section", "toy-arena-panel");
    enemy.append(el("h3", "", "对手手牌 · " + enemies.length + " 张"));
    for (const [key, tier] of Object.entries(cards.tiers)) {
      enemy.append(el("span", "toy-arena-count", tier.name + " × " + enemies.filter(c => c.rosterType === key).length));
    }
    if (opponent.length) enemy.append(el("p", "", "对手出牌 · " + names(opponent) + "（" + cost(opponent) + " 点）"));
    squads.replaceChildren(enemy, own);
    const heading = "第 " + round + "/5 轮 · 胜轮 " + wins.join(" ∶ ");
    if (phase === "pick") {
      status.textContent = (report ? report + "\n" : "") + heading + "\n" +
        (lead ? "我方领出 · 可出 " + legal.join("、") + " 点" : "对手领出 · 请跟 " + target + " 点");
      const lock = button("确认出牌", reveal);
      lock.disabled = !legal.includes(cost(selected)) || (!lead && cost(selected) !== target);
      action.append(lock);
    } else {
      status.textContent = heading + "\n我方出牌 · " + names(selected);
      action.append(button(phase === "break" ? "继续对决" : "开始对决", startDuel));
    }
  }
  function reveal() {
    if (phase !== "pick") return;
    if (lead) opponent = cards.pick(enemyGroups[cost(selected)]);
    phase = "revealed";
    render();
    action.firstChild.focus();
  }
  function startDuel() {
    if (phase !== "revealed" && phase !== "break") return;
    const config = api.createModeBattleConfig("nvn", selected.map(c => c.id), opponent.map(c => c.id),
      {arena: field.arena, spawnLayout: "split", bounce: field.motion === "bounce", gyro: field.motion === "gyro"});
    if (!(phase === "break" ? host.showBattle() : host.startBattle(config))) {
      status.textContent = "对决未能开始，点按钮重试。";
      return;
    }
    phase = "battle";
    screen.classList.remove("active");
    document.body.classList.add("toy-arena-duel");
    root.scrollTo(0, 0);
    frame = root.requestAnimationFrame(observe);
  }
  function observe() {
    if (phase !== "battle") return;
    const duel = host.getArenaDuelStatus();
    const timedOut = duel.state === "running" && duel.time >= 90;
    if (timedOut || duel.state === "ended") {
      phase = "result";
      host.setControlsDisabled(true);
      if (timedOut) {
        const difference = duel.ratios[0] - duel.ratios[1];
        duel.winner = difference > 0 ? "left" : difference < 0 ? "right" : null;
        host.finishArenaDuel(duel.winner);
      }
      function waitForFade() {
        if (!host.getBattleStatus().fadesComplete) {
          frame = root.requestAnimationFrame(waitForFade);
          return;
        }
        root.setTimeout(() => {
          host.setControlsDisabled(false);
          settle(duel.winner, timedOut);
        }, api.toyTournament.resultHoldMs);
      }
      waitForFade();
    } else frame = root.requestAnimationFrame(observe);
  }
  function settle(winner, timedOut) {
    if (winner === "left") wins[0]++;
    if (winner === "right") wins[1]++;
    report = "第 " + round + " 轮" + (timedOut ? "到时" : "结束") + " · " +
      (winner === "left" ? "我方胜" : winner === "right" ? "对手胜" : "平局");
    allies = allies.filter(card => !selected.includes(card));
    enemies = enemies.filter(card => !opponent.includes(card));
    if (round < 5 && !wins.includes(3)) {
      lead = !lead;
      if (startRound()) {
        showArena();
        return;
      }
      report += "\n双方余牌已无法等点对战。";
    }
    phase = "done";
    const award = wins[0] > wins[1] ? 3 : wins[0] === wins[1] ? 1 : 0;
    report += "\n全场 " + wins.join(" ∶ ") + (award === 3 ? " 胜利" : award ? " 平局" : " 落败") + " · +" + award + " 积分";
    const current = match, completed = Date.now();
    account.then(owner => points.save(award, owner, completed)).then(message => {
      if (match !== current || phase !== "done" || !message) return;
      report += "\n" + message;
      render();
      drawBoard();
    });
    showArena();
  }
})(globalThis);
