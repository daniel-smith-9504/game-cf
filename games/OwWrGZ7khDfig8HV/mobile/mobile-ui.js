(function initializeMobileUi(root) {
  "use strict";

  function normalizeSearchText(value) {
    return String(value || "").trim().toLocaleLowerCase();
  }

  function matchesMobileBallSearch(definition, query) {
    const normalizedQuery = normalizeSearchText(query);
    if (!normalizedQuery) return true;
    return [
      definition && definition.name,
      definition && definition.englishName,
      definition && definition.id,
      definition && definition.description
    ].some((value) => normalizeSearchText(value).includes(normalizedQuery));
  }

  root.BallBattle = Object.assign(root.BallBattle || {}, {
    matchesMobileBallSearch
  });

  const document = root.document;
  if (!document) return;

  const selectScreen = document.getElementById("selectScreen");
  const ballGrid = document.getElementById("ballGrid");
  const selectStartBtn = document.getElementById("selectStartBtn");
  const battleActions = document.getElementById("battleActions");
  const registry = root.BallBattle.ballRegistry;
  if (!selectScreen || !ballGrid || !selectStartBtn || !battleActions || !registry) {
    throw new Error("Mobile UI requires the selection screen and ball registry");
  }

  const definitions = registry.list();
  const definitionsById = new Map(definitions.map((definition) => [definition.id, definition]));
  let detailDefinitionId = definitions.length > 0 ? definitions[0].id : null;

  function createElement(tagName, className, text) {
    const element = document.createElement(tagName);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
  }

  const selectBack = createElement("button", "pixel-button mobile-select-back selection-control", "←");
  selectBack.type = "button";
  selectBack.setAttribute("aria-label", "返回主菜单");
  selectBack.addEventListener("click", () => root.BallBattle.handleMobileBack());
  selectScreen.prepend(selectBack);

  const teamGlowToggle = createElement("label", "mode-toggle mobile-team-glow-toggle");
  teamGlowToggle.htmlFor = "mobileTeamGlow";
  const teamGlowCopy = createElement("span", "mode-toggle-copy");
  teamGlowCopy.append(
    createElement("span", "mode-toggle-title", "队伍泛光"),
    createElement("span", "mode-toggle-hint", "不同队伍不同光色 · 1v1 不显示")
  );
  const teamGlowInput = createElement("input", "mode-toggle-input");
  teamGlowInput.id = "mobileTeamGlow";
  teamGlowInput.type = "checkbox";
  teamGlowInput.setAttribute("role", "switch");
  teamGlowInput.checked = root.BallBattle.getMobileTeamGlowEnabled();
  const teamGlowTrack = createElement("span", "mode-toggle-track");
  teamGlowTrack.setAttribute("aria-hidden", "true");
  teamGlowTrack.append(createElement("span", "mode-toggle-thumb"));
  teamGlowToggle.append(teamGlowCopy, teamGlowInput, teamGlowTrack);
  document.getElementById("menuScreen").append(teamGlowToggle);
  teamGlowInput.addEventListener("change", () => {
    root.BallBattle.setMobileTeamGlowEnabled(teamGlowInput.checked);
  });

  const physics = document.getElementById("arenaPhysicsControl");
  const settings = createElement("details", "mobile-battle-settings");
  settings.id = "mobileBattleSettings";
  const sizeControl = document.getElementById("mobileArenaSizeControl");
  physics.before(settings);
  const settingsSummary = createElement("summary", "", "对战设置");
  settingsSummary.append(createElement("span", "", "场地 · 运动 · 做局"));
  settings.append(settingsSummary);
  if (sizeControl) settings.append(sizeControl);
  settings.append(physics, document.getElementById("rigPanel"));

  const panel = createElement("section", "mobile-selection-panel");
  panel.setAttribute("aria-label", "搜索与开始对战");

  const searchRow = createElement("div", "mobile-ball-search-row");
  const searchInput = createElement("input", "mobile-ball-search selection-control");
  searchInput.id = "mobileBallSearch";
  searchInput.type = "search";
  searchInput.placeholder = "搜索小球";
  searchInput.autocomplete = "off";
  searchInput.spellcheck = false;
  searchInput.setAttribute("aria-label", "搜索小球");
  searchRow.append(searchInput);

  const detail = createElement("details", "mobile-ball-detail");
  detail.id = "mobileBallDetail";
  const detailHeader = createElement("summary", "mobile-ball-detail-header");
  const detailSwatch = createElement("span", "mobile-ball-detail-swatch");
  detailSwatch.setAttribute("aria-hidden", "true");
  const detailIdentity = createElement("div", "mobile-ball-detail-identity");
  const detailName = createElement("strong", "mobile-ball-detail-name");
  const detailEnglishName = createElement("span", "mobile-ball-detail-english");
  detailIdentity.append(detailName, detailEnglishName);
  const currentSlot = createElement("span", "mobile-current-slot");
  currentSlot.id = "mobileCurrentSlot";
  detailHeader.append(detailSwatch, detailIdentity, currentSlot);

  const detailStats = createElement("div", "mobile-ball-detail-stats");
  const detailHp = createElement("span");
  const detailSpeed = createElement("span");
  detailStats.append(detailHp, detailSpeed);
  const detailDescription = createElement("p", "mobile-ball-detail-description");
  detail.append(detailHeader, detailStats, detailDescription);
  panel.append(searchRow, selectStartBtn);

  const emptyResults = createElement("p", "mobile-empty-results", "没有匹配的小球");
  emptyResults.hidden = true;
  ballGrid.after(emptyResults);
  ballGrid.before(detail, panel);
  const refreshNavigation = root.BallBattle.installMobileRosterNavigation(
    ballGrid, panel, definitions, searchInput
  );

  function updateDetail(definition) {
    if (!definition) return;
    detailDefinitionId = definition.id;
    detail.style.setProperty("--detail-ball-color", definition.color);
    detailName.textContent = definition.name;
    detailEnglishName.textContent = definition.englishName;
    detailHp.textContent = `HP ${definition.stats.maxHp}`;
    detailSpeed.textContent = `SPD ${definition.stats.speed}`;
    detailDescription.textContent = definition.description;
  }

  function updateCurrentSlot() {
    const activeSlot = selectScreen.querySelector(".team-slot.active");
    if (!activeSlot) {
      currentSlot.textContent = "当前槽位";
      return;
    }
    const index = Number(activeSlot.dataset.slotIndex);
    const teamLabel = activeSlot.closest(".team-column").querySelector("h3");
    currentSlot.textContent = `当前 ${teamLabel ? teamLabel.textContent : "队伍"} · 槽位 ${index + 1}`;
  }

  function applySearch() {
    refreshNavigation();
    let visibleCount = 0;
    for (const card of ballGrid.querySelectorAll(".ball-card")) {
      const definition = definitionsById.get(card.dataset.id);
      const visible = Boolean(definition) && !card.hidden && !card.classList.contains("hidden");
      if (visible) visibleCount += 1;
    }
    emptyResults.hidden = visibleCount !== 0;
  }

  function syncCardsAndDetail() {
    for (const card of ballGrid.querySelectorAll(".ball-card")) {
      const definition = definitionsById.get(card.dataset.id);
      if (!definition) continue;
      card.setAttribute("aria-label", `${definition.name} ${definition.englishName}`);
    }
    const selectedCard = ballGrid.querySelector(".ball-card.selected");
    if (selectedCard) detailDefinitionId = selectedCard.dataset.id;
    updateDetail(definitionsById.get(detailDefinitionId));
    updateCurrentSlot();
    applySearch();
  }

  searchInput.addEventListener("input", applySearch);
  searchInput.addEventListener("search", applySearch);
  ballGrid.addEventListener("click", (event) => {
    const card = event.target.closest(".ball-card");
    if (!card || !ballGrid.contains(card)) return;
    updateDetail(definitionsById.get(card.dataset.id));
    updateCurrentSlot();
  });

  const observer = new root.MutationObserver((mutations) => {
    const selectionChanged = mutations.some((mutation) => {
      const target = mutation.target.nodeType === 1
        ? mutation.target
        : mutation.target.parentElement;
      return target && (
        target === ballGrid ||
        target.closest("#ballGrid, .team-slots")
      );
    });
    if (selectionChanged) syncCardsAndDetail();
  });
  observer.observe(selectScreen, {
    attributes: true,
    attributeFilter: ["class"],
    childList: true,
    subtree: true
  });

  const battleControls = [
    { id: "mobilePauseBtn", icon: "Ⅱ", label: "暂停", pressed: "false" },
    { id: "mobileSpeedBtn", icon: "»", label: "1×", ariaLabel: "播放速度：1倍，点击切换" },
    { id: "mobileRestartBtn", icon: "↻", label: "重开" },
    { id: "mobileExitBtn", icon: "←", label: "退出" },
    // 直接判定：双方迟迟分不出胜负时按剩余血量百分比判输赢，标签保持两字与
    // 其余控制对齐，完整名称放在 aria-label 里。
    { id: "mobileJudgeBtn", icon: "⚖", label: "判定", ariaLabel: "直接判定" }
  ];
  for (const control of battleControls) {
    const button = createElement("button", "pixel-button mobile-battle-control");
    button.id = control.id;
    button.type = "button";
    button.setAttribute("aria-label", control.ariaLabel || control.label);
    if (control.pressed !== undefined) button.setAttribute("aria-pressed", control.pressed);
    const icon = createElement("span", "mobile-battle-control-icon", control.icon);
    icon.setAttribute("aria-hidden", "true");
    const label = createElement("span", "mobile-battle-control-label", control.label);
    label.dataset.mobileControlLabel = "";
    button.append(icon, label);
    battleActions.append(button);
  }

  const rosterSummary = createElement("button", "mobile-roster-summary");
  rosterSummary.type = "button";
  rosterSummary.id = "mobileCoopRosterSummary";
  rosterSummary.setAttribute("aria-controls", "modeStatusTeams");
  rosterSummary.setAttribute("aria-expanded", "false");
  rosterSummary.addEventListener("click", () => {
    const open = rosterSummary.getAttribute("aria-expanded") === "true";
    rosterSummary.setAttribute("aria-expanded", String(!open));
  });
  document.getElementById("modeStatusTeams").before(rosterSummary);

  // The shared battle UI exposes its result actions on wins and draws. Keep
  // the mobile buttons so manual and tournament exits retain their controllers.
  const resultAction = document.getElementById("restartBtn");
  const battleScreen = document.getElementById("battleScreen");
  const exitButton = document.getElementById("mobileExitBtn");
  function syncResultActions() {
    const ended = !resultAction.classList.contains("hidden");
    battleScreen.classList.toggle("mobile-battle-ended", ended);
    const label = ended ? "返回选择" : "退出";
    exitButton.querySelector("[data-mobile-control-label]").textContent = label;
    exitButton.setAttribute("aria-label", label);
  }
  new root.MutationObserver(syncResultActions).observe(resultAction, {
    attributes: true, attributeFilter: ["class"]
  });
  syncResultActions();

  document.getElementById("mobileSpeedBtn").addEventListener("click", () => {
    const host = root.BallBattle.battleHost;
    if (!host) return;
    const rates = [1, 2, 4];
    const rate = rates[(rates.indexOf(host.getPlaybackRate()) + 1) % rates.length];
    if (!host.setPlaybackRate(rate)) return;
    const button = document.getElementById("mobileSpeedBtn");
    button.querySelector("[data-mobile-control-label]").textContent = `${rate}×`;
    button.setAttribute("aria-label", `播放速度：${rate}倍，点击切换`);
  });

  updateDetail(definitionsById.get(detailDefinitionId));
  document.addEventListener("DOMContentLoaded", syncCardsAndDetail, { once: true });
})(globalThis);
