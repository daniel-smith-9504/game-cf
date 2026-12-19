(function initializeTournamentUi(root) {
  "use strict";

  const {
    ballRegistry: registry,
    battleHost,
    createModeBattleConfig,
    createTournamentBracket,
    createTeamTournament,
    tournamentTeamCapacity,
    tournamentPlayerTeamSlots,
    tournamentEntrantBallIds,
    findTournamentMatch,
    nextPendingMatch,
    recordMatchResult,
    isTournamentComplete,
    tournamentChampionId,
    tournamentProgress,
    roundNameForRoundIndex,
    serializeTournament,
    deserializeTournament,
    DEFAULT_TOURNAMENT_SIZE,
    DEFAULT_TOURNAMENT_MODE,
    TOURNAMENT_BRACKET_SIZES,
    TOURNAMENT_BATTLE_MODES,
    isTournamentBattleMode
  } = root.BallBattle || {};

  // 参赛球个数选项来自对阵模块；缺失时退回默认规模，保证界面仍然可用。
  const TOURNAMENT_SIZES = Array.isArray(TOURNAMENT_BRACKET_SIZES) &&
    TOURNAMENT_BRACKET_SIZES.length > 0
    ? TOURNAMENT_BRACKET_SIZES
    : [DEFAULT_TOURNAMENT_SIZE];

  const STORAGE_KEY = "ballbattle.tournament.bilitoy.v1";
  const RESULT_HOLD_MILLISECONDS = 1500;
  const RESET_ARM_MILLISECONDS = 3000;

  // Special balls that must never be drawn into a tournament bracket; they
  // stay selectable in every other mode.
  const TOURNAMENT_BANNED_BALL_IDS = new Set([
    "hina",     // 日奈
    "sixKing",  // 六王球
    "daYun",    // 大运
    "daYunV2", // 大运V2
    "sixZoneUltra", // 六区球Ultra
    "yiWanRen"  // 亿万人（每 0.02 秒从场外钻进血肉，场次时长不可控）
  ]);

  // 默认普通球与精英球都可抽中；赛前可选择只从普通池抽签。
  function buildTournamentEntrantPool(registryApi, filterElite = false) {
    return registryApi.listByRosterType("normal")
      .concat(filterElite ? [] : registryApi.listByRosterType("elite"))
      .map((definition) => definition.id)
      .filter((id, index, ids) =>
        ids.indexOf(id) === index && !TOURNAMENT_BANNED_BALL_IDS.has(id));
  }

  function getTournamentAction(bracket, hasActiveMatch) {
    if (!bracket) return { type: "draw" };
    if (isTournamentComplete(bracket)) {
      return { type: "champion", championId: tournamentChampionId(bracket) };
    }
    if (hasActiveMatch) return { type: "resume" };
    const match = nextPendingMatch(bracket);
    if (match) return { type: "start", match };
    return { type: "champion", championId: tournamentChampionId(bracket) };
  }

  root.BallBattle = Object.assign(root.BallBattle || {}, {
    getTournamentAction,
    buildTournamentEntrantPool,
    TOURNAMENT_BANNED_BALL_IDS
  });

  const document = root.document;
  if (!document || !registry || !battleHost || !createTournamentBracket) return;

  const appContainer = document.querySelector("main.app");
  const menuStartBtn = document.getElementById("menuStartBtn");
  const battleScreen = document.getElementById("battleScreen");
  if (!appContainer || !menuStartBtn || !battleScreen) {
    throw new Error("Tournament UI requires the standard screens");
  }

  const tournamentState = {
    bracket: null,
    activeMatchId: null,
    matchEndHandled: false,
    matchObservedRunning: false,
    selectedMode: "1v1",
    selectedSize: null,
    teamSize: 1,
    filterElite: false,
    customTeam: false,
    playerBallIds: [],
    polling: false,
    pollFrameId: 0,
    resetArmed: false,
    resetArmTimer: 0
  };

  function createElement(tagName, className, text) {
    const element = document.createElement(tagName);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
  }

  const tournamentMenuBtn = createElement("button", "pixel-button");
  tournamentMenuBtn.id = "tournamentMenuBtn";
  tournamentMenuBtn.type = "button";
  tournamentMenuBtn.textContent = "锦标赛";
  menuStartBtn.after(tournamentMenuBtn);

  const screen = createElement("section", "screen tournament-screen");
  screen.id = "tournamentScreen";
  screen.setAttribute("aria-label", "锦标赛");

  const header = createElement("header", "tournament-header");
  const backBtn = createElement("button", "pixel-button tournament-back-button");
  backBtn.id = "tournamentBackBtn";
  backBtn.type = "button";
  backBtn.textContent = "←";
  backBtn.setAttribute("aria-label", "返回主菜单");
  const titleWrap = createElement("div", "tournament-title-wrap");
  const title = createElement("h2", "tournament-title", "锦标赛");
  const roundStatus = createElement("p", "tournament-round-status");
  roundStatus.id = "tournamentRoundStatus";
  titleWrap.append(title, roundStatus);
  header.append(backBtn, titleWrap);

  const modePicker = createElement("section", "tournament-mode-picker");
  modePicker.id = "tournamentModePicker";
  const modePickerTitle = createElement("h3", "tournament-mode-picker-title", "开赛前设置");
  const modePickerHint = createElement(
    "p",
    "tournament-mode-picker-hint",
    "未开赛"
  );
  const modeOptions = createElement("div", "tournament-mode-options");
  const modeOptionButtons = new Map();
  const modeDetails = {
    "1v1": {
      label: "默认模式",
      description: "200×200",
      icon: "move-right"
    },
    bounce: {
      label: "弹跳模式",
      description: "240×240",
      icon: "arrow-down-to-line"
    },
    gyro: {
      label: "陀螺模式",
      description: "240×240",
      icon: "orbit"
    }
  };
  function tournamentModeLabel(mode) {
    return modeDetails[mode] ? modeDetails[mode].label : "默认模式";
  }
  for (const mode of TOURNAMENT_BATTLE_MODES) {
    const details = modeDetails[mode];
    const button = createElement("button", "pixel-button tournament-mode-option");
    button.type = "button";
    button.dataset.mode = mode;
    button.setAttribute("aria-pressed", "false");
    const icon = createElement("img", "control-icon");
    icon.src = "src/assets/icons/" + details.icon + ".svg";
    icon.alt = "";
    const label = createElement("strong", "tournament-mode-option-label", details.label);
    const description = createElement("span", "tournament-mode-option-description", details.description);
    button.append(icon, label, description);
    modeOptions.append(button);
    modeOptionButtons.set(mode, button);
  }
  const modeGroup = createElement("div", "tournament-setup-group");
  modeGroup.append(
    createElement("h4", "tournament-setup-group-title", "对战模式"),
    modeOptions
  );

  const teamGroup = createElement("div", "tournament-setup-group");
  const teamOptions = createElement("div", "tournament-mode-options");
  const teamOptionButtons = new Map();
  for (const teamSize of [1, 2, 3]) {
    const button = createElement("button", "pixel-button tournament-mode-option tournament-team-option", `${teamSize}v${teamSize}`);
    button.type = "button";
    button.dataset.teamSize = String(teamSize);
    button.addEventListener("click", () => {
      if (tournamentState.bracket) return;
      if (tournamentState.teamSize === teamSize) return;
      tournamentState.teamSize = teamSize;
      tournamentState.playerBallIds = [];
      renderBracketView();
    });
    teamOptionButtons.set(teamSize, button);
    teamOptions.append(button);
  }
  teamGroup.append(
    createElement("h4", "tournament-setup-group-title", "队伍规格"),
    teamOptions,
    createElement("p", "tournament-mode-picker-hint", "组队模式：精英占 2 人名额，普通球占 1 人；所有成员同时出战")
  );

  const eliteFilter = createElement("label", "mode-toggle tournament-elite-filter");
  eliteFilter.htmlFor = "tournamentFilterElite";
  const eliteFilterCopy = createElement("span", "mode-toggle-copy");
  eliteFilterCopy.append(
    createElement("span", "mode-toggle-title", "过滤精英球"),
    createElement("span", "mode-toggle-hint", "开启后只从普通球中抽签")
  );
  const eliteFilterInput = createElement("input", "mode-toggle-input");
  eliteFilterInput.id = "tournamentFilterElite";
  eliteFilterInput.type = "checkbox";
  eliteFilterInput.setAttribute("role", "switch");
  const eliteFilterTrack = createElement("span", "mode-toggle-track");
  eliteFilterTrack.setAttribute("aria-hidden", "true");
  eliteFilterTrack.append(createElement("span", "mode-toggle-thumb"));
  eliteFilter.append(eliteFilterCopy, eliteFilterInput, eliteFilterTrack);

  const playerGroup = createElement("section", "tournament-setup-group");
  const playerToggle = createElement("label", "mode-toggle tournament-player-toggle");
  playerToggle.htmlFor = "tournamentCustomTeam";
  const playerToggleCopy = createElement("span", "mode-toggle-copy");
  playerToggleCopy.append(
    createElement("span", "mode-toggle-title", "自选参赛队伍"),
    createElement("span", "mode-toggle-hint", "我的队伍保证入围，其余队伍随机抽签")
  );
  const playerToggleInput = createElement("input", "mode-toggle-input");
  playerToggleInput.id = "tournamentCustomTeam";
  playerToggleInput.type = "checkbox";
  playerToggleInput.setAttribute("role", "switch");
  const playerToggleTrack = createElement("span", "mode-toggle-track");
  playerToggleTrack.setAttribute("aria-hidden", "true");
  playerToggleTrack.append(createElement("span", "mode-toggle-thumb"));
  playerToggle.append(playerToggleCopy, playerToggleInput, playerToggleTrack);
  const playerPicker = createElement("div", "tournament-player-picker");
  playerPicker.id = "tournamentPlayerPicker";
  const playerHint = createElement("p", "tournament-mode-picker-hint");
  playerHint.id = "tournamentPlayerHint";
  playerHint.setAttribute("aria-live", "polite");
  const playerMembers = createElement("div", "tournament-player-members");
  playerMembers.id = "tournamentPlayerMembers";
  const playerSearch = createElement("input", "tournament-player-search");
  playerSearch.id = "tournamentPlayerSearch";
  playerSearch.type = "search";
  playerSearch.placeholder = "搜索球名 / 英文名";
  playerSearch.setAttribute("aria-label", "搜索锦标赛队员");
  const playerRoster = createElement("div", "tournament-player-roster");
  playerRoster.id = "tournamentPlayerRoster";
  playerRoster.setAttribute("aria-label", "可选队员");
  playerPicker.append(playerHint, playerMembers, playerSearch, playerRoster);
  playerGroup.append(playerToggle, playerPicker);

  function playerPoolDefinitions() {
    return buildTournamentEntrantPool(registry, tournamentState.filterElite).map(definitionFor);
  }

  function playerTeamReady() {
    return !tournamentState.customTeam || tournamentPlayerTeamSlots(
      playerPoolDefinitions(), tournamentState.teamSize, tournamentState.playerBallIds
    ) === tournamentState.teamSize;
  }

  function renderPlayerRoster() {
    const definitions = playerPoolDefinitions();
    const selectedIds = tournamentState.playerBallIds;
    const usedSlots = tournamentPlayerTeamSlots(definitions, tournamentState.teamSize, selectedIds);
    const query = playerSearch.value.trim().toLowerCase();
    playerRoster.replaceChildren();
    for (const definition of definitions) {
      if (![definition.name, definition.englishName, definition.id].join(" ").toLowerCase().includes(query)) continue;
      const selected = selectedIds.includes(definition.id);
      const cost = tournamentState.teamSize > 1 && definition.rosterType === "elite" ? 2 : 1;
      const button = createElement("button", "pixel-button tournament-player-option");
      button.type = "button";
      button.dataset.ballId = definition.id;
      button.setAttribute("aria-pressed", String(selected));
      button.disabled = !selected && usedSlots + cost > tournamentState.teamSize;
      button.append(buildBallChip(definition.id), createElement("span", "tournament-mode-picker-hint",
        (selected ? "已选 · " : "") + (definition.rosterType === "elite" ? "精英 · " : "") + cost + " 名额"));
      button.addEventListener("click", () => {
        tournamentState.playerBallIds = selected
          ? selectedIds.filter((id) => id !== definition.id) : selectedIds.concat(definition.id);
        renderBracketView();
      });
      playerRoster.append(button);
    }
    if (!playerRoster.childElementCount) {
      playerRoster.append(createElement("p", "tournament-mode-picker-hint", "没有匹配的可参赛小球"));
    }
  }

  function renderPlayerPicker() {
    playerToggleInput.checked = tournamentState.customTeam;
    playerPicker.hidden = !tournamentState.customTeam;
    if (!tournamentState.customTeam) return;
    const usedSlots = tournamentPlayerTeamSlots(playerPoolDefinitions(), tournamentState.teamSize, tournamentState.playerBallIds);
    playerHint.textContent = "我的队伍 · " + usedSlots + "/" + tournamentState.teamSize +
      " 名额 · " + (usedSlots === tournamentState.teamSize ? "已就绪" : "请选满名额") + "（点击已选成员可移除）";
    playerMembers.replaceChildren();
    for (const id of tournamentState.playerBallIds) {
      const remove = createElement("button", "pixel-button tournament-player-remove", definitionFor(id).name + " ×");
      remove.type = "button";
      remove.setAttribute("aria-label", "移除" + definitionFor(id).name);
      remove.addEventListener("click", () => {
        tournamentState.playerBallIds = tournamentState.playerBallIds.filter((member) => member !== id);
        renderBracketView();
      });
      playerMembers.append(remove);
    }
    renderPlayerRoster();
  }

  function tournamentSizeRoundCount(size) {
    return Math.round(Math.log2(size));
  }
  function tournamentSizeDescription(size) {
    return "共 " + (size - 1) + " 场 · " + tournamentSizeRoundCount(size) + " 轮";
  }
  function tournamentSizeLabel(size) {
    return size + (tournamentState.teamSize === 1 ? " 球" : " 队");
  }
  const sizeOptions = createElement("div", "tournament-size-options");
  const sizeOptionButtons = new Map();
  for (const size of TOURNAMENT_SIZES) {
    const button = createElement("button", "pixel-button tournament-size-option");
    button.type = "button";
    button.dataset.size = String(size);
    button.setAttribute("aria-pressed", "false");
    const label = createElement("strong", "tournament-size-option-label", tournamentSizeLabel(size));
    const description = createElement(
      "span",
      "tournament-size-option-description",
      tournamentSizeDescription(size)
    );
    button.append(label, description);
    sizeOptions.append(button);
    sizeOptionButtons.set(size, button);
  }
  const sizeGroup = createElement("div", "tournament-setup-group");
  sizeGroup.append(
    createElement("h4", "tournament-setup-group-title", "锦标赛规模"),
    sizeOptions
  );

  const modeConfirmBtn = createElement("button", "pixel-button tournament-mode-confirm", "确认并抽签");
  modeConfirmBtn.id = "tournamentModeConfirmBtn";
  modeConfirmBtn.type = "button";
  modeConfirmBtn.disabled = true;
  modePicker.append(modePickerTitle, modePickerHint, teamGroup, eliteFilter, playerGroup, sizeGroup, modeConfirmBtn);

  const championBanner = createElement("div", "tournament-champion hidden");
  championBanner.id = "tournamentChampion";
  championBanner.setAttribute("aria-live", "polite");

  const roundsList = createElement("div", "tournament-rounds");
  roundsList.id = "tournamentRounds";

  const footer = createElement("footer", "tournament-footer");
  const nextMatchPreview = createElement("p", "tournament-next-match");
  nextMatchPreview.id = "tournamentNextMatch";
  const primaryBtn = createElement("button", "pixel-button tournament-primary-button");
  primaryBtn.id = "tournamentPrimaryBtn";
  primaryBtn.type = "button";
  const resetBtn = createElement("button", "pixel-button tournament-reset-button");
  resetBtn.id = "tournamentResetBtn";
  resetBtn.type = "button";
  resetBtn.hidden = true;
  footer.append(nextMatchPreview, primaryBtn);

  screen.append(header, modePicker, championBanner, footer, roundsList, resetBtn);
  appContainer.append(screen);

  function isBattleScreenActive() {
    return battleScreen.classList.contains("active");
  }

  function isTournamentScreenActive() {
    return screen.classList.contains("active");
  }

  function showTournamentScreen() {
    for (const element of document.querySelectorAll("main.app > .screen")) {
      element.classList.remove("active");
    }
    screen.classList.add("active");
  }

  function hideTournamentScreen() {
    screen.classList.remove("active");
  }

  function definitionFor(id) {
    try {
      return registry.get(id);
    } catch (_error) {
      return null;
    }
  }

  function displayBallName(id) {
    if (tournamentState.bracket && tournamentState.bracket.teamSize > 1 && id) {
      return tournamentEntrantBallIds(tournamentState.bracket, id)
        .map((ballId) => definitionFor(ballId).name).join(" + ");
    }
    const definition = definitionFor(id);
    if (definition) return definition.name;
    return typeof id === "string" && id.length > 0 ? id : "待定";
  }

  function ballColorFor(id) {
    const definition = definitionFor(id);
    return definition ? definition.color : "#555555";
  }

  root.BallBattle.toyTournament = {
    resultHoldMs: RESULT_HOLD_MILLISECONDS,
    current: () => tournamentState.bracket,
    playing: () => Boolean(tournamentState.activeMatchId),
    persist: persistTournament
  };
  function persistTournament() {
    if (!tournamentState.bracket) return;
    try {
      root.localStorage.setItem(STORAGE_KEY, serializeTournament(tournamentState.bracket));
    } catch (_error) {
      // Storage can be unavailable (private mode, quota); the session
      // simply stops being resumable.
    }
  }

  function clearPersistedTournament() {
    try {
      root.localStorage.removeItem(STORAGE_KEY);
    } catch (_error) {
      // Nothing to clean up when storage is unavailable.
    }
  }

  function restorePersistedTournament() {
    let serialized = null;
    try {
      serialized = root.localStorage.getItem(STORAGE_KEY);
    } catch (_error) {
      return null;
    }
    if (!serialized) return null;
    const bracket = deserializeTournament(serialized);
    if (!bracket) return null;
    for (const entrantId of bracket.entrants) {
      let slots = 0;
      for (const id of tournamentEntrantBallIds(bracket, entrantId)) {
        // A persisted bracket predating the ban list may still hold a banned
        // ball; treat it like an unknown entrant and redraw from scratch.
        if (!definitionFor(id) || TOURNAMENT_BANNED_BALL_IDS.has(id)) return null;
        const elite = definitionFor(id).rosterType === "elite";
        if (bracket.filterElite && elite) return null;
        slots += bracket.teamSize > 1 && elite ? 2 : 1;
      }
      if (slots !== bracket.teamSize) return null;
    }
    return bracket;
  }

  function buildBallChip(id, className) {
    const isPlayer = id && tournamentState.bracket && tournamentState.bracket.playerEntrantId === id;
    if (tournamentState.bracket && tournamentState.bracket.teamSize > 1 && id) {
      const team = createElement("span", "tournament-team-chip " + (className || ""));
      if (isPlayer) team.append(createElement("span", "tournament-player-badge", "我的队伍"));
      for (const ballId of tournamentEntrantBallIds(tournamentState.bracket, id)) {
        const member = createElement("span", "tournament-chip " + (className || ""));
        member.style.setProperty("--chip-ball-color", ballColorFor(ballId));
        const dot = createElement("span", "tournament-chip-dot");
        dot.setAttribute("aria-hidden", "true");
        member.append(dot, createElement("span", "tournament-chip-name", definitionFor(ballId).name));
        team.append(member);
      }
      return team;
    }
    const chip = createElement("span", "tournament-chip " + (className || ""));
    chip.style.setProperty("--chip-ball-color", ballColorFor(id));
    const dot = createElement("span", "tournament-chip-dot");
    dot.setAttribute("aria-hidden", "true");
    const label = createElement("span", "tournament-chip-name", displayBallName(id));
    chip.append(dot, label);
    if (isPlayer) chip.append(createElement("span", "tournament-player-badge", "我的队伍"));
    return chip;
  }

  function chipOutcomeClass(match, sideId) {
    if (!match.winnerId) return "";
    return match.winnerId === sideId ? "winner" : "defeated";
  }

  function renderRound(bracket, roundIndex, pendingMatchId) {
    const round = bracket.rounds[roundIndex];
    const section = createElement("section", "tournament-round");
    const played = round.filter((match) => match.winnerId).length;
    const heading = createElement("h3", "tournament-round-heading");
    heading.textContent = roundNameForRoundIndex(bracket, roundIndex) +
      " · " + played + "/" + round.length + " 场";
    if (roundIndex === bracket.rounds.length - 1) {
      heading.classList.add("final-round");
    }
    section.append(heading);
    if (round.every((match) => match.leftId == null && match.rightId == null)) {
      section.classList.add("tournament-round-empty");
    }

    round.forEach((match) => {
      const row = createElement("div", "tournament-match");
      if (match.leftId == null && match.rightId == null) row.classList.add("tournament-match-empty");
      if (match.id === pendingMatchId) row.classList.add("next");
      const leftChip = buildBallChip(match.leftId, chipOutcomeClass(match, match.leftId));
      const versus = createElement("span", "tournament-match-versus",
        match.winnerId ? "胜" : "VS");
      const rightChip = buildBallChip(match.rightId, chipOutcomeClass(match, match.rightId));
      row.append(leftChip, versus, rightChip);
      if (match.id === pendingMatchId) {
        row.append(createElement("span", "tournament-match-badge", "下一场"));
      }
      section.append(row);
    });
    return section;
  }

  function renderBracketView() {
    const bracket = tournamentState.bracket;
    const isSetup = !bracket;
    modePicker.hidden = !isSetup;
    footer.classList.toggle("hidden", isSetup);
    eliteFilterInput.checked = tournamentState.filterElite;
    if (isSetup) renderPlayerPicker();
    for (const [teamSize, button] of teamOptionButtons) {
      button.classList.toggle("selected", teamSize === tournamentState.teamSize);
      button.setAttribute("aria-pressed", String(teamSize === tournamentState.teamSize));
    }
    for (const [mode, button] of modeOptionButtons) {
      const selected = mode === tournamentState.selectedMode;
      button.classList.toggle("selected", selected);
      button.setAttribute("aria-pressed", selected ? "true" : "false");
    }
    // 参赛池装不下的大规模直接置灰，避免抽签时被静默缩水。开赛后选择器整块
    // 隐藏，不再改写按钮状态，免得留下"全部置灰"的假象。
    const entrantPoolSize = isSetup
      ? tournamentTeamCapacity(playerPoolDefinitions(), tournamentState.teamSize,
        tournamentState.customTeam && playerTeamReady() ? tournamentState.playerBallIds : [])
      : 0;
    if (isSetup) {
      if (tournamentState.selectedSize > entrantPoolSize) tournamentState.selectedSize = null;
      for (const [size, button] of sizeOptionButtons) {
        button.querySelector(".tournament-size-option-label").textContent = tournamentSizeLabel(size);
        button.querySelector(".tournament-size-option-description").textContent = size > entrantPoolSize
          ? "数量不足 · 当前可组 " + entrantPoolSize + (tournamentState.teamSize === 1 ? " 球" : " 队")
          : tournamentSizeDescription(size);
        const selected = size === tournamentState.selectedSize;
        button.classList.toggle("selected", selected);
        button.setAttribute("aria-pressed", selected ? "true" : "false");
        button.disabled = size > entrantPoolSize;
      }
    }
    const modeSelected = isTournamentBattleMode(tournamentState.selectedMode);
    const sizeSelected = sizeOptionButtons.has(tournamentState.selectedSize) &&
      (!isSetup || tournamentState.selectedSize <= entrantPoolSize);
    modePickerHint.textContent = modeSelected && sizeSelected
      ? tournamentModeLabel(tournamentState.selectedMode) + " · " +
        tournamentSizeLabel(tournamentState.selectedSize) +
        (tournamentState.filterElite ? " · 已过滤精英球" : "") +
        " · 未开赛"
      : "未开赛";
    modeConfirmBtn.disabled = !modeSelected || !sizeSelected || (isSetup && !playerTeamReady());
    if (isSetup) {
      roundStatus.textContent = "请选择队伍规格与锦标赛规模";
      championBanner.classList.add("hidden");
      roundsList.replaceChildren();
      nextMatchPreview.textContent = sizeSelected
        ? "确认后将生成 " + tournamentState.selectedSize + " 强对阵"
        : "确认后将按所选规模生成对阵";
      primaryBtn.textContent = "请先完成开赛设置";
      primaryBtn.disabled = true;
      resetBtn.hidden = true;
      return;
    }

    primaryBtn.disabled = false;

    const progress = tournamentProgress(bracket);
    const action = getTournamentAction(bracket, Boolean(tournamentState.activeMatchId));
    const pendingMatch = action.type === "start" ? action.match : null;
    const pendingMatchId = pendingMatch ? pendingMatch.id : null;
    const modeLabel = `${bracket.teamSize}v${bracket.teamSize} · ` + tournamentModeLabel(bracket.mode || DEFAULT_TOURNAMENT_MODE) +
      (bracket.filterElite ? " · 已过滤精英球" : "");

    if (isTournamentComplete(bracket)) {
      roundStatus.textContent = modeLabel + " · " + tournamentSizeLabel(bracket.size) + " · 已完赛 · 共 " +
        progress.totalMatches + " 场";
    } else if (tournamentState.activeMatchId) {
      roundStatus.textContent = modeLabel + " · " + tournamentSizeLabel(bracket.size) + " · " + progress.roundName +
        " · 比赛进行中，可随时回到赛场";
    } else {
      roundStatus.textContent = modeLabel + " · " + tournamentSizeLabel(bracket.size) + " · " + progress.roundName +
        " · 第 " + progress.matchNumberInRound + "/" + progress.matchesInRound + " 场" +
        " · 总进度 " + progress.playedCount + "/" + progress.totalMatches;
    }

    championBanner.classList.toggle("hidden", action.type !== "champion");
    championBanner.replaceChildren();
    if (action.type === "champion" && action.championId) {
      championBanner.append(
        createElement("span", "tournament-champion-caption", "冠军"),
        buildBallChip(action.championId, "champion")
      );
    }

    roundsList.replaceChildren();
    for (let roundIndex = 0; roundIndex < bracket.rounds.length; roundIndex += 1) {
      roundsList.append(renderRound(bracket, roundIndex, pendingMatchId));
    }

    nextMatchPreview.replaceChildren();
    if (action.type === "start" && pendingMatch) {
      nextMatchPreview.textContent = displayBallName(pendingMatch.leftId) +
        " VS " + displayBallName(pendingMatch.rightId);
    } else if (action.type === "resume") {
      nextMatchPreview.textContent = "当前比赛进行中";
    } else if (action.type === "champion") {
      nextMatchPreview.textContent = "锦标赛已结束";
    }

    if (action.type === "start") {
      primaryBtn.textContent = "开始第 " + (progress.playedCount + 1) + " 场";
    } else if (action.type === "resume") {
      primaryBtn.textContent = "回到比赛";
    } else if (action.type === "champion") {
      primaryBtn.textContent = "新的锦标赛";
    } else {
      primaryBtn.textContent = "开始锦标赛";
    }

    resetBtn.hidden = action.type === "champion";
    resetBtn.textContent = tournamentState.resetArmed
      ? "确认放弃当前锦标赛？"
      : "重新抽签";
  }

  function disarmReset() {
    tournamentState.resetArmed = false;
    if (tournamentState.resetArmTimer) {
      root.clearTimeout(tournamentState.resetArmTimer);
      tournamentState.resetArmTimer = 0;
    }
  }

  function resetTournamentSession() {
    disarmReset();
    stopMatchPolling();
    tournamentState.activeMatchId = null;
    tournamentState.matchEndHandled = false;
    tournamentState.matchObservedRunning = false;
    tournamentState.bracket = null;
    tournamentState.selectedMode = "1v1";
    tournamentState.selectedSize = null;
    tournamentState.teamSize = 1;
    tournamentState.filterElite = false;
    tournamentState.customTeam = false;
    tournamentState.playerBallIds = [];
    playerSearch.value = "";
    clearPersistedTournament();
    renderBracketView();
  }

  function beginTournament() {
    if (!isTournamentBattleMode(tournamentState.selectedMode)) return;
    if (!sizeOptionButtons.has(tournamentState.selectedSize)) return;
    if (!playerTeamReady()) return;
    const entrantPool = buildTournamentEntrantPool(registry, tournamentState.filterElite);
    const definitions = entrantPool.map(definitionFor);
    const playerBallIds = tournamentState.customTeam ? tournamentState.playerBallIds : [];
    if (tournamentTeamCapacity(definitions, tournamentState.teamSize, playerBallIds) < tournamentState.selectedSize) return;
    tournamentState.bracket = createTeamTournament(definitions, {
      teamSize: tournamentState.teamSize,
      size: tournamentState.selectedSize,
      mode: tournamentState.selectedMode,
      filterElite: tournamentState.filterElite,
      playerBallIds
    });
    persistTournament();
    renderBracketView();
  }

  function startNextMatch(match) {
    if (!match || !match.leftId || !match.rightId) return;
    const bracket = tournamentState.bracket;
    const config = createModeBattleConfig(bracket.teamSize === 1 ? "1v1" : "nvn",
      tournamentEntrantBallIds(bracket, match.leftId), tournamentEntrantBallIds(bracket, match.rightId),
      { bounce: bracket.mode === "bounce", gyro: bracket.mode === "gyro" });
    // startBattle activates the battle screen itself; drop this screen only
    // once the new battle is really running so a failure keeps a visible UI.
    if (!battleHost.startBattle(config)) return;
    hideTournamentScreen();
    tournamentState.activeMatchId = match.id;
    tournamentState.bracket.predictionStarted = true;
    persistTournament();
    tournamentState.matchEndHandled = false;
    // ORB 场次会先抽卡（最多 4s）再建局，这期间宿主还停在上一局。
    // 必须等本场真的跑起来过，才承认它的结算结果。
    tournamentState.matchObservedRunning = false;
    startMatchPolling();
  }

  function resumeBattleView() {
    if (battleHost.showBattle()) hideTournamentScreen();
  }

  function stopMatchPolling() {
    if (tournamentState.pollFrameId) {
      root.cancelAnimationFrame(tournamentState.pollFrameId);
      tournamentState.pollFrameId = 0;
    }
    tournamentState.polling = false;
  }

  function handleMatchEnd(status) {
    const bracket = tournamentState.bracket;
    const match = bracket
      ? findTournamentMatch(bracket, tournamentState.activeMatchId)
      : null;
    if (!match) return;
    const winnerId = status.winnerTeamId === "left" ? match.leftId
      : status.winnerTeamId === "right" ? match.rightId : null;
    if (!winnerId) return;
    recordMatchResult(bracket, match.id, winnerId);
    if (root.BallBattle.toyPredictionResult) root.BallBattle.toyPredictionResult(bracket);
    tournamentState.matchEndHandled = true;
    persistTournament();
    // Lock the battle controls so a late restart cannot race the
    // transition back to the bracket view.
    battleHost.setControlsDisabled(true);
    root.setTimeout(() => {
      stopMatchPolling();
      tournamentState.activeMatchId = null;
      showTournamentScreen();
      battleHost.setControlsDisabled(false);
      renderBracketView();
    }, RESULT_HOLD_MILLISECONDS);
  }

  function startMatchPolling() {
    if (tournamentState.polling) return;
    tournamentState.polling = true;
    const poll = () => {
      if (!tournamentState.polling) return;
      tournamentState.pollFrameId = root.requestAnimationFrame(poll);
      if (!tournamentState.activeMatchId || tournamentState.matchEndHandled) return;
      const status = battleHost.getBattleStatus();
      if (status.state === "running") tournamentState.matchObservedRunning = true;
      // 只有本场确实跑起来过，才承认 ended 是"本场结果"。否则 ORB 抽卡期间
      // 残留的上一场 ended 状态会被当成结果，直接跳掉正式对决。
      if (status.state === "ended" && status.fadesComplete &&
          tournamentState.matchObservedRunning) {
        handleMatchEnd(status);
      }
    };
    tournamentState.pollFrameId = root.requestAnimationFrame(poll);
  }

  function enterTournament() {
    battleHost.setExternalBattleController(externalController);
    if (!tournamentState.bracket) {
      tournamentState.bracket = restorePersistedTournament();
      tournamentState.selectedMode = tournamentState.bracket
        ? (tournamentState.bracket.mode || DEFAULT_TOURNAMENT_MODE)
        : null;
      tournamentState.selectedSize = tournamentState.bracket
        ? tournamentState.bracket.size
        : null;
      tournamentState.filterElite = tournamentState.bracket
        ? tournamentState.bracket.filterElite === true
        : false;
      tournamentState.teamSize = tournamentState.bracket ? tournamentState.bracket.teamSize : 1;
    }
    if (!tournamentState.bracket) {
      resetTournamentSession();
    }
    renderBracketView();
    showTournamentScreen();
  }

  function exitTournament() {
    battleHost.setExternalBattleController(null);
    disarmReset();
    hideTournamentScreen();
    battleHost.showMenu();
  }

  const externalController = {
    handleBack() {
      if (root.BallBattle.closeToyPrediction && root.BallBattle.closeToyPrediction()) return true;
      if (isTournamentScreenActive()) {
        exitTournament();
        return true;
      }
      if (isBattleScreenActive()) {
        // Mid-match back: treat it as a halftime break on the bracket view;
        // the frozen match stays resumable through the primary button.
        showTournamentScreen();
        renderBracketView();
        return true;
      }
      return false;
    },
    handleExit() {
      if (!isBattleScreenActive()) return false;
      showTournamentScreen();
      renderBracketView();
      return true;
    }
  };

  tournamentMenuBtn.addEventListener("click", enterTournament);
  backBtn.addEventListener("click", exitTournament);

  for (const [mode, button] of modeOptionButtons) {
    button.addEventListener("click", () => {
      if (tournamentState.bracket) return;
      tournamentState.selectedMode = mode;
      renderBracketView();
    });
  }

  for (const [size, button] of sizeOptionButtons) {
    button.addEventListener("click", () => {
      if (tournamentState.bracket) return;
      tournamentState.selectedSize = size;
      renderBracketView();
    });
  }

  eliteFilterInput.addEventListener("change", () => {
    if (tournamentState.bracket) return;
    tournamentState.filterElite = eliteFilterInput.checked;
    const eligibleIds = buildTournamentEntrantPool(registry, tournamentState.filterElite);
    tournamentState.playerBallIds = tournamentState.playerBallIds.filter((id) => eligibleIds.includes(id));
    renderBracketView();
  });

  playerToggleInput.addEventListener("change", () => {
    if (tournamentState.bracket) return;
    tournamentState.customTeam = playerToggleInput.checked;
    renderBracketView();
  });
  playerSearch.addEventListener("input", renderPlayerRoster);

  modeConfirmBtn.addEventListener("click", beginTournament);

  primaryBtn.addEventListener("click", () => {
    const bracket = tournamentState.bracket;
    if (!bracket) {
      return;
    }
    const action = getTournamentAction(bracket, Boolean(tournamentState.activeMatchId));
    if (action.type === "start") {
      startNextMatch(action.match);
    } else if (action.type === "resume") {
      resumeBattleView();
    } else if (action.type === "champion") {
      resetTournamentSession();
    }
  });

  resetBtn.addEventListener("click", () => {
    if (!tournamentState.bracket) return;
    const progress = tournamentProgress(tournamentState.bracket);
    if (progress.playedCount === 0 || tournamentState.resetArmed) {
      resetTournamentSession();
      return;
    }
    tournamentState.resetArmed = true;
    renderBracketView();
    tournamentState.resetArmTimer = root.setTimeout(() => {
      tournamentState.resetArmed = false;
      tournamentState.resetArmTimer = 0;
      if (isTournamentScreenActive()) renderBracketView();
    }, RESET_ARM_MILLISECONDS);
  });
})(globalThis);
