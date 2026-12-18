(function initializeToyTournamentPredictions(root) {
  "use strict";

  const document = root.document;
  const api = root.BallBattle;
  const tour = api.toyTournament;
  const walletKey = "prediction_wallet_v1";
  const cutoffs = [16, 8, 4];
  const coins = value => value + " 金币";
  const payout = (stake, terms) => Math.floor(stake * terms.grossHundredths / 100);
  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function button(text, action, className = "") {
    const node = el("button", ("pixel-button " + className).trim(), text);
    node.type = "button";
    node.addEventListener("click", action);
    return node;
  }

  function choices(label, className, options, current, change) {
    const group = el("div", className);
    group.setAttribute("role", "group");
    group.setAttribute("aria-label", label);
    options.forEach(([value, text]) => {
      const option = button(text, () => change(value));
      option.setAttribute("aria-pressed", String(value === current));
      group.append(option);
    });
    return group;
  }


  const openButton = button("我的竞猜金币", open);
  openButton.id = "toyPredictionBtn";
  document.getElementById("tournamentChampion").before(openButton);
  const overlay = el("div", "toy-prediction-overlay");
  const dialog = el("section", "toy-prediction-dialog");
  dialog.setAttribute("role", "dialog");
  dialog.setAttribute("aria-modal", "true");
  dialog.setAttribute("aria-labelledby", "toyPredictionTitle");
  const title = el("h3", "", "锦标赛竞猜");
  title.id = "toyPredictionTitle";
  const header = el("header", "toy-prediction-head");
  const back = button("返回", close);
  header.append(title, back);
  const content = el("div", "toy-prediction-content");
  dialog.append(header, content);
  overlay.append(dialog);
  overlay.hidden = true;
  document.body.append(overlay);
  overlay.addEventListener("click", e => { if (e.target === overlay) close(); });
  dialog.addEventListener("keydown", e => {
    if (e.key === "Escape") close();
    if (e.key !== "Tab") return;
    const controls = Array.from(dialog.querySelectorAll("button:enabled, select:enabled, input:enabled"));
    if (controls.length && document.activeElement === controls[e.shiftKey ? 0 : controls.length - 1]) {
      e.preventDefault();
      controls[e.shiftKey ? controls.length - 1 : 0].focus();
    }
  });

  let state, draft, bracket, wallet, sdk;
  let version = 0, writing = false;
  let queue = Promise.resolve();
  function serialized(work) {
    const job = () => navigator.locks ? navigator.locks.request(walletKey, work) : work();
    queue = queue.catch(() => {}).then(job);
    return queue;
  }
  async function readWallet() {
    sdk = await api.getToySdk();
    if (!sdk || typeof sdk.getCloudStorage !== "function" || typeof sdk.setCloudStorage !== "function")
      throw new Error("请在 B 站 Toy 内登录后查看自己的金币。");
    const values = await sdk.getCloudStorage([walletKey]);
    if (values[walletKey] == null) return {balance: 100, pick: null};
    const data = JSON.parse(values[walletKey]);
    if (!data || !Number.isSafeInteger(data.balance) || data.balance < 0) throw new Error("金币存档无法读取。");
    return data;
  }
  function writeWallet(value) {
    return sdk.setCloudStorage({[walletKey]: JSON.stringify(value)});
  }
  function resultFor(b, pick) {
    if (!b || !pick || b.predictionId !== pick.eventId) return null;
    for (let r = 0; r < b.rounds.length; r++) {
      const match = b.rounds[r].find(m => m.leftId === pick.teamId || m.rightId === pick.teamId);
      if (!match || !match.winnerId) break;
      if (match.winnerId !== pick.teamId) return false;
      if ((b.size >> (r + 1)) <= pick.target) return true;
    }
    return null;
  }
  function outcomeKey(pick) {
    return "ballbattle.toy.prediction.result." + [pick.eventId, pick.teamId, pick.target].join(".");
  }
  async function reconcile(value, b) {
    const pick = value.pick;
    if (!pick || pick.status !== "pending") return value;
    let outcome = resultFor(b, pick);
    if (outcome === null) {
      try {
        const saved = localStorage.getItem(outcomeKey(pick));
        if (saved === "yes" || saved === "no") outcome = saved === "yes";
      } catch (_) {}
    }
    if (outcome === null) return value;
    const won = outcome === pick.advance;
    const next = {balance: value.balance + (won ? pick.returnCoins : 0),
      pick: {...pick, status: won ? "won" : "lost"}};
    await writeWallet(next);
    try { localStorage.removeItem(outcomeKey(pick)); } catch (_) {}
    return next;
  }
  api.toyPredictionResult = b => {
    const reached = resultFor(b, b.toyPick);
    if (reached === null) return;
    try { localStorage.setItem(outcomeKey(b.toyPick), reached ? "yes" : "no"); } catch (_) {}
    serialized(async () => {
      const value = await reconcile(await readWallet(), b);
      if (value.pick && value.pick.eventId === b.predictionId && value.pick.status !== "pending") {
        delete b.toyPick;
        if (tour.current() === b) tour.persist();
      }
    }).catch(() => {}); // Reopening the wallet retries an interrupted settlement.
  };
  function close() {
    if (overlay.hidden) return false;
    if (writing) return true;
    version++;
    overlay.hidden = true;
    openButton.focus();
    return true;
  }
  api.closeToyPrediction = close;
  function status(text) {
    const node = el("p", "toy-prediction-note", text);
    node.setAttribute("role", "status");
    return node;
  }
  function showError(err) {
    const message = err && err.type === "not_logged_in" ? "登录 B 站后即可查看竞猜金币。" :
      (err instanceof Error && !err.type ? err.message : "云存档暂时无法同步，请重试。");
    content.replaceChildren(status(message), button("重试", open));
  }
  async function open() {
    if (writing) return;
    overlay.hidden = false;
    back.focus();
    const generation = ++version;
    content.replaceChildren(status("正在读取金币…"));
    try {
      const value = await serialized(async () => reconcile(await readWallet(), tour.current()));
      if (generation !== version) return;
      wallet = value;
      bracket = tour.current();
      const teams = bracket ? bracket.entrants.map(id => ({id, label: api.tournamentEntrantBallIds(bracket, id)
        .map(ballId => api.ballRegistry.get(ballId).name).join("＋")})) : [];
      state = {teams, balance: wallet.balance, eventId: bracket && bracket.predictionId,
        odds: bracket ? api.buildPredictionOdds(teams).odds : {}};
      draft = {teamId:"", target:16, advance:true, stake:""};
      draw();
    } catch (err) { if (generation === version) showError(err); }
  }
  function describePick(pick) {
    return (pick.label || state.teams.find(team => team.id === pick.teamId).label) +
      (pick.advance ? " 能进 " : " 不能进 ") + pick.target + " 强";
  }
  function closed(b) {
    return !b || b.predictionStarted || tour.playing() || b.rounds[0].some(m => m.winnerId);
  }
  function draw() {
    content.replaceChildren(el("strong", "toy-prediction-wallet", "我的金币 · " + coins(wallet.balance)));
    const pick = wallet.pick;
    if (pick) {
      const result = {pending:"待结算", won:"猜中，返还 " + coins(pick.returnCoins), lost:"未猜中", abandoned:"已放弃"};
      content.append(status(describePick(pick) + " · 投入 " + coins(pick.stake) + " · " + result[pick.status]));
      if (pick.status === "pending" && (!bracket || pick.eventId !== bracket.predictionId)) {
        content.append(status("这笔预测属于另一张签表。可回原签表完成赛事，或放弃这笔投入。"),
          button("放弃旧预测", () => {
            content.replaceChildren(status("确认放弃？投入的 " + coins(pick.stake) + " 将不返还。"),
              button("确认放弃", () => change(async value => {
                if (value.pick && value.pick.eventId === pick.eventId && value.pick.status === "pending")
                  await writeWallet({...value, pick:{...value.pick, status:"abandoned"}});
              })), button("返回", draw));
          }));
        return;
      }
      if (bracket && pick.eventId === bracket.predictionId) return;
    }
    if (!bracket) content.append(status("首次拥有 100 金币。确认抽签后，在第一场开战前选择参赛队伍进行预测。"));
    else if (closed(bracket)) content.append(status("本届已开战，预测已截止。"));
    else renderPredictionForm();
  }
  function quote() {
    const teamOdds = state.odds[draft.teamId];
    const targetOdds = teamOdds && teamOdds[draft.target];
    return targetOdds && targetOdds[draft.advance ? "yes" : "no"];
  }

  function renderPredictionForm() {
    const form = el("div", "toy-prediction-fields");
    const teamLabel = el("label", "");
    const teamSelect = el("select");
    teamLabel.append(el("span", "", "参赛队伍"));
    const placeholder = el("option", "", "选择一支队伍");
    placeholder.value = "";
    teamSelect.append(placeholder);
    state.teams.forEach(team => {
      const option = el("option", "", team.label);
      option.value = team.id;
      teamSelect.append(option);
    });
    teamSelect.value = draft.teamId;
    teamSelect.addEventListener("change", () => { draft.teamId = teamSelect.value; updateQuote(); });
    teamLabel.append(teamSelect);

    const stages = choices("晋级阶段", "toy-prediction-milestones", cutoffs.map(value => [value, value + " 强"]), draft.target, value => {
      draft.target = value;
      markPressed(stages, cutoffs.indexOf(value));
      updateQuote();
    });
    const sides = choices("预测方向", "toy-prediction-sides", [[true, "能晋级"], [false, "不能晋级"]], draft.advance, value => {
      draft.advance = value;
      markPressed(sides, value ? 0 : 1);
      updateQuote();
    });

    const stakeLabel = el("label", "", "投入金币");
    const stakeInput = el("input");
    stakeInput.type = "number";
    stakeInput.inputMode = "numeric";
    stakeInput.min = "1";
    stakeInput.step = "1";
    stakeInput.placeholder = "填入整数";
    stakeInput.value = draft.stake;
    stakeInput.addEventListener("input", () => { draft.stake = stakeInput.value; updateQuote(); });
    stakeLabel.append(stakeInput);
    const payoff = el("p", "toy-prediction-quote");
    payoff.setAttribute("aria-live", "polite");
    const opponent = el("p", "toy-prediction-note");
    const next = button("核对预测", renderConfirmation, "toy-prediction-submit");
    const oddsNote = "倍率按本届队数和晋级目标计算。";
    form.append(teamLabel, opponent, stages, sides, stakeLabel, payoff,
      el("p", "toy-prediction-note", oddsNote + "预测正确的返还含本金，预测错误会扣除本次投入。"), next);
    content.append(form);
    updateQuote();

    function updateQuote() {
      const terms = quote();
      const amount = Number(draft.stake);
      const cap = terms ? Math.min(terms.maxStake, state.balance) : 0;
      const minimum = terms && terms.grossHundredths > 100 ? Math.ceil(100 / (terms.grossHundredths - 100)) : 1;
      const valid = Number.isInteger(amount) && amount >= minimum && amount <= cap;
      const index = state.teams.findIndex(team => team.id === draft.teamId);
      opponent.hidden = index < 0;
      opponent.textContent = index < 0 ? "" : "首轮对手 · " + state.teams[index ^ 1].label;
      stakeInput.min = String(minimum);
      stakeInput.max = String(cap);
      stakeInput.disabled = !terms || cap < minimum;
      next.disabled = !terms || !valid;
      if (!terms) payoff.textContent = "选择队伍后查看返还。";
      else if (terms.maxStake === 0) payoff.textContent = "该选项暂不可投入，请更换阶段或预测方向。";
      else if (cap < minimum) payoff.textContent = "当前可投入金币不足。";
      else payoff.replaceChildren("可投入 " + minimum + "–" + coins(cap) + " · 返还倍率 ×" + terms.multiplier.toFixed(2),
        ...(valid ? [el("br"), "猜中返还 ", el("strong", "", coins(payout(amount, terms)))] : []));
    }
  }

  function markPressed(group, activeIndex) {
    Array.from(group.children).forEach((child, index) => child.setAttribute("aria-pressed", String(index === activeIndex)));
  }

  function renderConfirmation() {
    const terms = quote();
    const pick = {...draft, eventId: state.eventId, stake: Number(draft.stake)};
    const review = el("p", "toy-prediction-quote");
    review.append(el("strong", "", describePick(pick)), el("br"), "投入 " + coins(pick.stake), el("br"),
      "猜中返还 " + coins(payout(pick.stake, terms)) + " · 猜错返还 0 金币");
    const confirm = button("确认预测", () => submit(pick), "toy-prediction-submit");
    content.replaceChildren(el("h4", "", "确认预测"), review,
      el("p", "toy-prediction-note", "确认后，本期这张签表上的预测将锁定。"), confirm, button("返回修改", () => {
        draw();
        content.querySelector("select").focus();
      }));
    dialog.scrollTop = 0;
    confirm.focus();
  }


  async function change(update) {
    if (writing) return;
    writing = true;
    content.replaceChildren(status("正在保存…"));
    try {
      await serialized(async () => update(await reconcile(await readWallet(), tour.current())));
    } catch (err) {
      showError(err);
      return;
    } finally { writing = false; }
    await open();
  }
  function submit(pick) {
    change(async value => {
      if (!bracket || tour.current() !== bracket || closed(bracket)) throw new Error("本届已开战或签表已变更。");
      if (!bracket.predictionId) {
        bracket.predictionId = Array.from(crypto.getRandomValues(new Uint32Array(4)), x => x.toString(16).padStart(8, "0")).join("");
        tour.persist();
      }
      pick.eventId = bracket.predictionId;
      if (value.pick && (value.pick.status === "pending" || value.pick.eventId === pick.eventId))
        throw new Error("已有预测，请刷新查看。");
      const terms = state.odds[pick.teamId][pick.target][pick.advance ? "yes" : "no"];
      const returnCoins = payout(pick.stake, terms);
      if (!Number.isSafeInteger(pick.stake) || pick.stake < 1 || pick.stake > Math.min(terms.maxStake, value.balance) ||
        returnCoins <= pick.stake) throw new Error("当前余额或投入金额已变更。");
      const ticket = {...pick, label: state.teams.find(team => team.id === pick.teamId).label, returnCoins, status:"pending"};
      bracket.toyPick = ticket;
      tour.persist();
      await writeWallet({balance:value.balance - pick.stake, pick:ticket});
    });
  }
})(globalThis);
