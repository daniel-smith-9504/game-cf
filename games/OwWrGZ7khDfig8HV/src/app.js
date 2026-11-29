(function initializeApplication() {
  "use strict";

  if (new URLSearchParams(globalThis.location.search).get("automation") === "recording") {
    return;
  }

  const {
    ballRegistry,
    advanceSimulation,
    BattleEngine,
    BattleAudio,
    BattleRecorder,
    CanvasRenderer,
    summarizeTeamTypes,
    TeamSelectionModel,
    attachNumberScrubber,
    isArenaPhysicsEligibleMode,
    createDeterministicSession,
    createSeedSearch,
    createSeedSearchGpuRanker,
    seedSearchConcurrency
  } = globalThis.BallBattle;

  const screens = {
    menu: document.getElementById("menuScreen"),
    select: document.getElementById("selectScreen"),
    battle: document.getElementById("battleScreen")
  };
  const ballGrid = document.getElementById("ballGrid");
  const ballSearch = document.getElementById("ballSearch");
  const ballSearchStatus = document.getElementById("ballSearchStatus");
  const modeSelector = document.getElementById("modeSelector");
  const modeButtons = Array.from(modeSelector.querySelectorAll("[data-mode]"));
  // 战场物理三档滑块：关闭 / 弹跳 / 陀螺（同一时刻只可能挂一档）。
  const arenaPhysicsControl = document.getElementById("arenaPhysicsControl");
  const arenaPhysicsSlider = document.getElementById("arenaPhysicsSlider");
  const arenaPhysicsHint = document.getElementById("arenaPhysicsHint");
  const mobileArenaSize = document.getElementById("mobileArenaSize");
  const arenaPhysicsButtons = Array.from(
    arenaPhysicsSlider.querySelectorAll("[data-physics]")
  );
  const leftTeamLabel = document.getElementById("leftTeamLabel");
  const rightTeamLabel = document.getElementById("rightTeamLabel");
  const leftTeamSlots = document.getElementById("leftTeamSlots");
  const rightTeamSlots = document.getElementById("rightTeamSlots");
  const randomLeftTeamBtn = document.getElementById("randomLeftTeamBtn");
  const randomRightTeamBtn = document.getElementById("randomRightTeamBtn");
  const bossCountControls = document.getElementById("bossCountControls");
  const removeChallengerBtn = document.getElementById("removeChallengerBtn");
  const addChallengerBtn = document.getElementById("addChallengerBtn");
  const challengerCount = document.getElementById("challengerCount");
  const teamCountControls = document.getElementById("teamCountControls");
  const removeLeftTeamBtn = document.getElementById("removeLeftTeamBtn");
  const addLeftTeamBtn = document.getElementById("addLeftTeamBtn");
  const leftTeamCount = document.getElementById("leftTeamCount");
  const removeRightTeamBtn = document.getElementById("removeRightTeamBtn");
  const addRightTeamBtn = document.getElementById("addRightTeamBtn");
  const rightTeamCount = document.getElementById("rightTeamCount");
  const coopOptions = document.getElementById("coopOptions");
  const coopRosterMode = document.getElementById("coopRosterMode");
  const coopEnemyCountControls = document.getElementById("coopEnemyCountControls");
  const removeEnemyCountBtn = document.getElementById("removeEnemyCountBtn");
  const addEnemyCountBtn = document.getElementById("addEnemyCountBtn");
  const enemyCount = document.getElementById("enemyCount");
  const selectStartBtn = document.getElementById("selectStartBtn");
  const offlineRenderBtn = document.getElementById("offlineRenderBtn");
  const offlineRenderOptions = document.getElementById("offlineRenderOptions");
  const offlineRenderFps = document.getElementById("offlineRenderFps");
  const offlineRenderAcceleration = document.getElementById("offlineRenderAcceleration");
  const offlineRenderMaxSeconds = document.getElementById("offlineRenderMaxSeconds");
  const offlineRenderStatus = document.getElementById("offlineRenderStatus");
  const watermarkControl = document.getElementById("watermarkControl");
  const watermarkSlider = document.getElementById("watermarkSlider");
  const watermarkButtons = watermarkSlider
    ? Array.from(watermarkSlider.querySelectorAll("[data-watermark]"))
    : [];
  const cameraControl = document.getElementById("cameraControl");
  const cameraIntensityInput = document.getElementById("cameraIntensity");
  const cameraIntensityValue = document.getElementById("cameraIntensityValue");
  const rigToggle = document.getElementById("rigToggle");
  const rigControls = document.getElementById("rigControls");
  const rigHpMin = document.getElementById("rigHpMin");
  const rigHpMax = document.getElementById("rigHpMax");
  const rigHpRange = document.getElementById("rigHpRange");
  const rigWinnerPicker = document.getElementById("rigWinnerPicker");
  const rigFarmBtn = document.getElementById("rigFarmBtn");
  const rigStatus = document.getElementById("rigStatus");
  const rigProgress = document.getElementById("rigProgress");
  const rigSelectionStatus = document.getElementById("rigSelectionStatus");
  const rigCandidateList = document.getElementById("rigCandidates");
  // Distribution metadata controls feature availability, not viewport or recording support.
  const audienceMeta = document.querySelector('meta[name="ball-battle-audience"]');
  const playerAudience = (audienceMeta == null ? undefined : audienceMeta.content) === "player";
  const creatorRig = typeof globalThis.BallBattle.matchesMobileBallSearch !== "function" &&
    (audienceMeta == null ? undefined : audienceMeta.content) !== "player";
  document.getElementById("rigPanel").classList.toggle("creator-rig", creatorRig);
  if (creatorRig) {
    // Group existing nodes only on the creator host. Mobile inserts its own
    // controls directly into selectScreen before this application initializes.
    const workspace = document.createElement("div");
    workspace.className = "selection-workspace";
    const roster = document.createElement("div");
    roster.className = "selection-main";
    for (const node of Array.from(screens.select.children)) {
      if (!node.matches(".selection-title, #rigPanel")) roster.appendChild(node);
    }
    workspace.append(roster, document.getElementById("rigPanel"));
    screens.select.appendChild(workspace);
    screens.select.classList.add("creator-selection");
    document.querySelector(".app").classList.add("creator-app");
  }
  const rigTimeMin = document.getElementById("rigTimeMin");
  const rigTimeMax = document.getElementById("rigTimeMax");
  const rigTimeRange = document.getElementById("rigTimeRange");
  const rigDramaMin = document.getElementById("rigDramaMin");
  const rigDramaRange = document.getElementById("rigDramaRange");
  const rigFilters = document.getElementById("rigFilters");
  const rigGpuAcceleration = document.getElementById("rigGpuAcceleration");
  const rigDurationPruning = document.getElementById("rigDurationPruning");
  const rigGpuStatus = document.getElementById("rigGpuStatus");
  if (creatorRig) rigFilters.open = false;
  const vsTitle = document.getElementById("vsTitle");
  const battleState = document.getElementById("battleState");
  const fightStartBtn = document.getElementById("fightStartBtn");
  const restartBtn = document.getElementById("restartBtn");
  const backBtn = document.getElementById("backBtn");
  const mobilePauseBtn = document.getElementById("mobilePauseBtn");
  const mobileRestartBtn = document.getElementById("mobileRestartBtn");
  const mobileExitBtn = document.getElementById("mobileExitBtn");
  const mobileJudgeBtn = document.getElementById("mobileJudgeBtn");
  const modeStatus = document.getElementById("modeStatus");
  const mobileRosterSummary = document.getElementById("mobileCoopRosterSummary");
  const modeStatusTeams = document.getElementById("modeStatusTeams");
  const coopSwitchControls = document.getElementById("coopSwitchControls");
  const canvasShell = document.getElementById("canvasShell");
  const canvas = document.getElementById("arena");

  const ordinarySelection = new TeamSelectionModel({
    customTeams: creatorRig,
    left: ["daYun"],
    right: ["electric"],
    getRosterType: (typeId) => ballRegistry.get(typeId).rosterType,
    listBallIds: () => ballRegistry.list().map((definition) => definition.id)
  });
  if (mobileArenaSize) ordinarySelection.setArenaSizePreset(Number(mobileArenaSize.value));
  let selection = ordinarySelection;
  let rosterSelection = null;
  let matchSelection = null;
  let tournamentController = null;
  let tournamentView = null;
  let tournamentActive = false;
  let tournamentProjectionKey = "";
  let tournamentSettingsKey = "";
  let rigSearchGeneration = 0;
  const tournamentRosterKeys = new Map();
  const tournamentPanel = document.getElementById("tournamentPanel");
  const battleSelection = () => tournamentActive ? matchSelection : selection;

  function cancelTournamentSearch() {
    rigSearchGeneration += 1;
    seedSearch.cancel();
    if (rigFarming) {
      rigFarming = false;
      updateRigFarmButton(false);
      setOrbFarmBusy(false);
    }
  }

  function syncTournamentSelection() {
    if (!tournamentActive) return false;
    const settingsKey = JSON.stringify([selection.arena, selection.physics, selection.getSpawnLayout()]);
    if (tournamentSettingsKey && tournamentSettingsKey !== settingsKey) {
      ["semi-1", "semi-2", "final"].forEach(id => tournamentController.release(id));
    }
    tournamentSettingsKey = settingsKey;
    selection.getTeamIds().forEach((id, index) => {
      const entries = selection.getEntries(id);
      const key = JSON.stringify(entries);
      if (tournamentRosterKeys.get(id) === key) return;
      const slot = tournamentController.view().bracket.slots.indexOf(id);
      const names = entries.map(entry => ballRegistry.get(entry.typeId).name + (entry.count > 1 ? " ×" + entry.count : ""));
      tournamentController.setRoster(slot, entries, {
        name: (names.join(" + ") || "队伍 " + (index + 1)).slice(0, 24),
        color: entries.length === 1 ? ballRegistry.get(entries[0].typeId).color
          : ["#ff7070", "#68b7ff", "#63d6a2", "#f0cf67"][index]
      });
      tournamentRosterKeys.set(id, key);
    });
    const selectedId = tournamentController.view().selectedId;
    const projection = tournamentController.projection(selectedId);
    const key = JSON.stringify([selectedId, projection, settingsKey]);
    if (key === tournamentProjectionKey) return false;
    cancelTournamentSearch();
    matchSelection = globalThis.BallBattle.createTournamentMatchSelection({
      TeamSelectionModel, projection, rosterSelection,
      previousRevision: matchSelection ? matchSelection.revision : 0,
      getRosterType: id => ballRegistry.get(id).rosterType,
      listBallIds: () => ballRegistry.list().map(item => item.id)
    });
    clearRigOutcome({ releaseMatch: false });
    tournamentProjectionKey = key;
    return true;
  }

  function restoreTournamentCandidate() {
    const view = tournamentController.view();
    const candidate = view.candidates[view.selectedId];
    if (!candidate) return;
    renderRigCandidates([candidate]);
    rigSeed = candidate.seed;
    rigFarmRevision = matchSelection.revision;
    const row = rigCandidateList.firstElementChild;
    if (row) { row.classList.add("selected"); row.setAttribute("aria-pressed", "true"); }
    rigSelectionStatus.textContent = "#" + candidate.seed;
  }

  function selectTournamentMatch(matchId) {
    if (offlineRenderBusy || transitionInProgress || (selectionTransitionInProgress && !rigFarming)) return;
    cancelTournamentSearch();
    tournamentController.bracket.select(matchId);
    tournamentProjectionKey = "";
    updateSelectionUi();
  }

  async function applyTournamentSeed(value) {
    if (!tournamentActive || rigFarming || offlineRenderBusy || selectionTransitionInProgress) return;
    let seed;
    try { seed = globalThis.BallBattle.parseTournamentSeed(value); }
    catch (error) {
      const input = document.getElementById("tournamentSeedInput");
      input.setCustomValidity(error.message);
      input.reportValidity();
      return;
    }
    syncTournamentSelection();
    const matchId = tournamentController.view().selectedId;
    if (!tournamentController.projection(matchId) || !matchSelection.isComplete()) return;
    cancelTournamentSearch();
    const generation = ++rigSearchGeneration;
    const revision = tournamentController.revision;
    const selectionRevision = matchSelection.revision;
    rigFarming = true;
    updateRigFarmButton(true);
    setOrbFarmBusy(true);
    setSelectionError("");
    setRigStatus(`正在推演指定种子 #${seed}…`);
    let result;
    try {
      // Explicit selection is not another filtered lottery. Reuse the same
      // deterministic Worker/fallback engine, but issue exactly one uint32 seed.
      result = await seedSearch.search({
        config: matchSelection.snapshot(), winnerTeamIndex: null,
        seedSource: () => seed, candidateLimit: 1, maxDraws: 1,
        maxSeconds: 600, budgetMs: Infinity, preloadCached: false,
        collectEntertainment: creatorRig
      });
    } catch (error) {
      if (generation === rigSearchGeneration) {
        setSelectionError(error.message || "种子推演失败");
        setRigStatus("未更改已锁定的种子，请重试");
      }
      return;
    } finally {
      if (generation === rigSearchGeneration) {
        rigFarming = false;
        updateRigFarmButton(false);
        setOrbFarmBusy(false);
      }
    }
    if (generation !== rigSearchGeneration || !tournamentActive ||
        tournamentController.revision !== revision || matchSelection.revision !== selectionRevision) return;
    const candidate = result && result.candidates.find(item => item.seed === seed);
    if (!candidate) {
      setRigStatus(result && result.stopped ? "已取消推演，原锁定保持不变"
        : "此种子平局或在 600 秒内未分胜负，无法晋级；原锁定保持不变");
      return;
    }
    tournamentController.lockSeed(matchId, seed, candidate);
    restoreTournamentCandidate();
    tournamentView.render();
    setSelectionActionsDisabled(false);
    setRigStatus(`已锁定指定种子 #${seed} · 晋级结果已更新`);
  }

  function enterTournament() {
    if (!rosterSelection) {
      rosterSelection = new TeamSelectionModel({ customTeams: true,
        left: ordinarySelection.getSlots("left").filter(Boolean),
        right: ordinarySelection.getSlots("right").filter(Boolean),
        getRosterType: id => ballRegistry.get(id).rosterType,
        listBallIds: () => ballRegistry.list().map(item => item.id)
      });
      rosterSelection.addTeam(); rosterSelection.addTeam();
      rosterSelection.activateTeam("left");
      rosterSelection.setArena(ordinarySelection.arena);
      rosterSelection.setPhysics(ordinarySelection.physics);
      tournamentController = globalThis.BallBattle.createTournamentController();
      rosterSelection.getTeamIds().forEach((id, slot) => tournamentController.bracket.setEntrant(slot, id));
    }
    tournamentActive = true;
    selection = rosterSelection;
    rigToggle.checked = true;
    rigControls.classList.remove("hidden");
    tournamentProjectionKey = "";
    syncTournamentSelection();
    if (!tournamentView) tournamentView = globalThis.BallBattle.createTournamentView({
      controller: tournamentController, tree: document.getElementById("tournamentTree"),
      status: document.getElementById("tournamentStatus"), randomButton: document.getElementById("tournamentRandomBtn"),
      seedForm: document.getElementById("tournamentSeedForm"), seedInput: document.getElementById("tournamentSeedInput"),
      seedButton: document.getElementById("tournamentSeedApply"), seedMatch: document.getElementById("tournamentSeedMatch"),
      onSeedSubmit: applyTournamentSeed,
      onSelect: selectTournamentMatch,
      onShuffle: () => {
        if (selectionTransitionInProgress || offlineRenderBusy) return;
        cancelTournamentSearch(); tournamentController.shuffle(); tournamentProjectionKey = ""; updateSelectionUi();
      }
    });
    updateSelectionUi();
    restoreTournamentCandidate();
  }

  const battleAudio = new BattleAudio();
  const seedSearch = createSeedSearch({
    registry: ballRegistry,
    gpuRankerFactory: creatorRig ? () => createSeedSearchGpuRanker() : null,
    workerFactory: typeof Worker === "function"
      ? () => new Worker("src/core/seed-search-worker.js") : null,
    scripts: Array.from(document.scripts)
      .filter((script) => script.hasAttribute("data-seed-search") ||
        /\/(?:src\/(?:core|balls)\/|mobile\/mobile-compat\.js)/.test(script.src))
      .map((script) => script.src),
    concurrency: seedSearchConcurrency({
      cores: navigator.hardwareConcurrency,
      memory: navigator.deviceMemory,
      mobile: typeof globalThis.BallBattle.matchesMobileBallSearch === "function"
    })
  });
  globalThis.addEventListener("pagehide", () => seedSearch.dispose());
  const engine = new BattleEngine({
    onBounce(ball, intensity) {
      battleAudio.impact(ball, intensity);
    },
    onSound(event) {
      battleAudio.playEvent(event);
    }
  });
  // Recording may raise source resolution to match its arena-proportioned frame.
  const renderer = new CanvasRenderer(canvas, engine, { targetPixelSize: 900 });
  const recordingBridge = globalThis.recordingBridge || null;
  const battleRecorder = new BattleRecorder({
    arenaCanvas: canvas,
    getCameraTransform: () => renderer.cameraTransform,
    prepareArenaFrame(layout) {
      renderer.targetPixelSize = Math.max(900, layout.sourcePixelSize);
      renderer.configureCanvas();
      renderer.draw();
    },
    getAudioStream: () => battleAudio.getCaptureStream(),
    saveRecording: recordingBridge
      ? (fileName, bytes) => recordingBridge.saveRecording(fileName, bytes)
      : null
  });
  if (playerAudience && typeof battleRecorder.setWatermarkFormat === "function") {
    battleRecorder.setWatermarkFormat("tile");
  }
  const recordOnStart = creatorRig && recordingBridge && typeof recordingBridge.saveRecording === "function"
    ? document.getElementById("recordOnStart") : null;
  if (recordOnStart) recordOnStart.parentElement.classList.remove("hidden");
  let recordCurrentBattle = false;
  if (!playerAudience && recordingBridge && watermarkControl && watermarkSlider) {
    watermarkControl.classList.remove("hidden");
    const applyWatermarkFormat = (format) => {
      const applied = battleRecorder.setWatermarkFormat(format);
      watermarkSlider.dataset.watermark = applied;
      for (const button of watermarkButtons) {
        button.setAttribute(
          "aria-checked",
          String(button.dataset.watermark === applied)
        );
      }
    };
    applyWatermarkFormat(battleRecorder.watermarkFormat);
    for (const button of watermarkButtons) {
      button.addEventListener("click", () => {
        applyWatermarkFormat(button.dataset.watermark);
      });
    }
  }
  if (!playerAudience && recordingBridge && cameraControl && cameraIntensityInput) {
    cameraControl.classList.remove("hidden");
    const applyCameraIntensity = () => {
      const value = Number(cameraIntensityInput.value) / 100;
      renderer.setCameraIntensity(value);
      if (cameraIntensityValue) {
        cameraIntensityValue.textContent = `${Math.round(value * 100)}%`;
      }
    };
    cameraIntensityInput.addEventListener("input", applyCameraIntensity);
    applyCameraIntensity();
  }
  let lastFrame = performance.now();
  let animationFrameId = 0;
  let backgroundFrameTimer = 0;

  function scheduleFrame() {
    // Electron can suspend RAF when minimized even with backgroundThrottling off.
    // Race one timer against RAF; the winner cancels the other, so only one loop runs.
    const runFrame = (now) => {
      cancelAnimationFrame(animationFrameId);
      clearTimeout(backgroundFrameTimer);
      backgroundFrameTimer = 0;
      frame(now);
    };
    animationFrameId = requestAnimationFrame(runFrame);
    if (globalThis.recordingBridge) {
      backgroundFrameTimer = setTimeout(() => runFrame(performance.now()), 1000 / 60);
    }
  }
  let transitionInProgress = false;
  let selectionTransitionInProgress = false;
  let offlineRenderBusy = false;
  let fatalError = false;
  let battlePaused = false;
  let playbackRate = 1;
  let hostPaused = false;
  let hostAutoPausedBattle = false;
  let lastBattleUiGame = null;
  let lastBattleUiState = null;
  let lastBattleUiWinnerTeam = null;
  let lastBattleUiPaused = null;
  let lastModeStatusKey = "";
  let lastModeStatusHpKey = "";
  let modeStatusNodes = new Map();
  const battleActionButtons = [
    fightStartBtn,
    restartBtn,
    backBtn,
    mobilePauseBtn,
    mobileRestartBtn,
    mobileExitBtn,
    mobileJudgeBtn,
    document.getElementById("mobileSpeedBtn")
  ].filter(Boolean);

  [
    removeLeftTeamBtn,
    addLeftTeamBtn,
    removeRightTeamBtn,
    addRightTeamBtn,
    removeEnemyCountBtn,
    addEnemyCountBtn,
    ...Array.from(coopRosterMode.querySelectorAll("button"))
  ].filter(Boolean).forEach((control) => control.classList.add("selection-control"));

  // 直接判定要等开战满 90 秒才可按下：否则一开局就能一键结算，把整场对局
  // 变成点数比拼。计时用 game.time（战斗内时间），暂停/切后台都不会白送时间。
  const JUDGMENT_UNLOCK_SECONDS = 90;

  function battleElapsedSeconds() {
    const game = engine.game;
    return game && Number.isFinite(game.time) ? game.time : 0;
  }

  function judgmentLockSeconds() {
    return Math.max(0, JUDGMENT_UNLOCK_SECONDS - battleElapsedSeconds());
  }

  function updateMobileJudgeControl() {
    const lockSeconds = judgmentLockSeconds();
    const locked = lockSeconds > 0;
    const judgeDisabled = locked || transitionInProgress || fatalError ||
      !engine.game || engine.game.state !== "running";
    if (mobileJudgeBtn.disabled !== judgeDisabled) {
      mobileJudgeBtn.disabled = judgeDisabled;
    }
    const lockedFlag = String(locked);
    if (mobileJudgeBtn.dataset.locked !== lockedFlag) {
      mobileJudgeBtn.dataset.locked = lockedFlag;
    }
    // 锁定期把倒计时写在按钮上，手机上才看得出来它为什么是灰的。
    const labelText = locked ? Math.ceil(lockSeconds) + "s" : "判定";
    const labelNode = mobileJudgeBtn.querySelector("[data-mobile-control-label]");
    if (labelNode) {
      if (labelNode.textContent !== labelText) labelNode.textContent = labelText;
    } else if (mobileJudgeBtn.textContent !== labelText) {
      mobileJudgeBtn.textContent = labelText;
    }
    const ariaLabel = locked
      ? "直接判定（开战满 90 秒后可用，还剩 " + Math.ceil(lockSeconds) + " 秒）"
      : "直接判定";
    if (mobileJudgeBtn.getAttribute("aria-label") !== ariaLabel) {
      mobileJudgeBtn.setAttribute("aria-label", ariaLabel);
    }
  }

  function updateMobileBattleControls() {
    if (mobileJudgeBtn) updateMobileJudgeControl();
    if (!mobilePauseBtn) return;
    const pausedLabel = battlePaused ? "继续" : "暂停";
    const label = mobilePauseBtn.querySelector("[data-mobile-control-label]");
    if (label) {
      if (label.textContent !== pausedLabel) label.textContent = pausedLabel;
    } else if (mobilePauseBtn.textContent !== pausedLabel) {
      mobilePauseBtn.textContent = pausedLabel;
    }
    const pausedFlag = String(battlePaused);
    if (mobilePauseBtn.dataset.paused !== pausedFlag) {
      mobilePauseBtn.dataset.paused = pausedFlag;
    }
    if (mobilePauseBtn.getAttribute("aria-label") !== pausedLabel) {
      mobilePauseBtn.setAttribute("aria-label", pausedLabel);
    }
    if (mobilePauseBtn.getAttribute("aria-pressed") !== pausedFlag) {
      mobilePauseBtn.setAttribute("aria-pressed", pausedFlag);
    }
    const pauseDisabled = transitionInProgress || fatalError || !engine.game ||
      engine.game.state !== "running";
    if (mobilePauseBtn.disabled !== pauseDisabled) {
      mobilePauseBtn.disabled = pauseDisabled;
    }
  }

  function setBattlePaused(paused) {
    const nextPaused = Boolean(paused) && Boolean(engine.game) &&
      engine.game.state === "running";
    if (battlePaused === nextPaused) {
      updateMobileBattleControls();
      return;
    }
    battlePaused = nextPaused;
    lastFrame = performance.now();
    updateBattleUi();
  }

  function handleMobileHostPause(paused) {
    const nextPaused = Boolean(paused);
    if (hostPaused === nextPaused) {
      lastFrame = performance.now();
      return true;
    }

    hostPaused = nextPaused;
    if (nextPaused) {
      hostAutoPausedBattle = Boolean(
        screens.battle.classList.contains("active") &&
        engine.game &&
        engine.game.state === "running" &&
        !battlePaused
      );
      if (hostAutoPausedBattle) {
        setBattlePaused(true);
      } else {
        lastFrame = performance.now();
        updateBattleUi();
      }
      return true;
    }

    lastFrame = performance.now();
    const shouldResumeBattle = hostAutoPausedBattle;
    hostAutoPausedBattle = false;
    if (shouldResumeBattle && !fatalError && !transitionInProgress) {
      setBattlePaused(false);
    } else {
      updateBattleUi();
    }
    return true;
  }

  function setBattleActionsDisabled(disabled) {
    for (const button of battleActionButtons) {
      button.disabled = disabled;
    }
    if (!disabled) updateMobileBattleControls();
  }

  function setSelectionActionsDisabled(disabled) {
    const locked = disabled || (tournamentActive && offlineRenderBusy);
    selectStartBtn.disabled = locked || !battleSelection().isComplete();
    if (offlineRenderBtn) offlineRenderBtn.disabled = disabled || (!offlineRenderBusy && (tournamentActive ? !tournamentController.ready() : !battleSelection().isComplete()));
    document.querySelectorAll(".selection-control").forEach((control) => {
      control.disabled = disabled || (tournamentActive && offlineRenderBusy);
    });
    if (tournamentActive && tournamentView) tournamentView.setBusy(locked);
    ballGrid.querySelectorAll(".ball-card").forEach((card) => {
      card.disabled = locked || card.classList.contains("hidden");
    });
    rigToggle.disabled = locked || tournamentActive;
    const preset = document.getElementById("customBattlePreset");
    if (preset) preset.disabled = locked || tournamentActive;
    if (!locked) {
      removeChallengerBtn.disabled = selection.getSlots("right").length <= 1;
      addChallengerBtn.disabled = selection.getSlots("right").length >= 6;
      const leftSize = selection.getSlots("left").length;
      const rightSize = selection.getSlots("right").length;
      // 队伍人数区间由 TeamSelectionModel 提供（唯一权威是 battle-config 的
      // MODE_RULES），这里不再重复写任何模式的上下限。
      const leftLimit = selection.getTeamLimit("left");
      const rightLimit = selection.getTeamLimit("right");
      if (removeLeftTeamBtn) removeLeftTeamBtn.disabled = leftSize <= leftLimit.min;
      if (addLeftTeamBtn) addLeftTeamBtn.disabled = leftSize >= leftLimit.max;
      if (removeRightTeamBtn) removeRightTeamBtn.disabled = rightSize <= rightLimit.min;
      if (addRightTeamBtn) addRightTeamBtn.disabled = rightSize >= rightLimit.max;
      if (removeEnemyCountBtn) removeEnemyCountBtn.disabled = rightSize <= 1;
      if (addEnemyCountBtn) addEnemyCountBtn.disabled = rightSize >= 6;
    }
  }

  async function prepareRecordingWithRetry() {
    let prepared = await battleRecorder.prepare();
    if (!prepared) prepared = await battleRecorder.prepare();
    return prepared;
  }

  async function runAfterRecordingAbort(action) {
    if (transitionInProgress || fatalError) return;
    transitionInProgress = true;
    setBattleActionsDisabled(true);
    try {
      await battleRecorder.abort();
      battleAudio.stopSamples();
      if (!fatalError) action();
    } finally {
      transitionInProgress = false;
      if (!fatalError) setBattleActionsDisabled(false);
    }
  }

  function showScreen(name) {
    if (name !== "battle") battleAudio.stopSamples();
    Object.values(screens).forEach((screen) => screen.classList.remove("active"));
    screens[name].classList.add("active");
    document.body.classList.toggle("creator-battle", creatorRig && name === "battle");
  }

  // ── ORB：赛前抽卡 + 确定性对局 ──────────────────────────────────────────
  // ORB 参与的每一场都会先花最多 4 秒用同一条种子流无头推演，抽到"自己赢"
  // 的种子就拿来开打；抽不到就用随机种子。抽卡期间选择页按钮保持置灰。
  // 每一场都必须真抽：种子搜索会把"验证过的结果"按阵容缓存，命中缓存时
  // candidateLimit=1 会立刻满足条件直接返回，等于省掉整段抽卡（做局面板那
  // 种"复用已验结果"是刻意的，ORB 的赛前抽卡不能走这条路）。
  const ORB_FARM_BUDGET_MS = 4000;
  const orbFarmStatus = document.getElementById("orbFarmStatus");
  let orbSession = null;

  function teamIncludesOrb(team) {
    const rollsOrbSeed = id => id && (id === "orb" || ballRegistry.get(id).usesOrbSeed === true);
    return (Array.isArray(team.ballTypeIds) && team.ballTypeIds.some(rollsOrbSeed)) ||
      (Array.isArray(team.entries) && team.entries.some(entry => rollsOrbSeed(entry.typeId)));
  }

  function battleIncludesOrb(config) {
    if (!config || !Array.isArray(config.teams)) return false;
    return config.teams.some(teamIncludesOrb);
  }

  function disposeOrbSession() {
    if (!orbSession) return;
    try {
      orbSession.dispose();
    } catch (error) {
      console.error(error);
    }
    orbSession = null;
  }

  function setOrbFarmStatus(text) {
    if (!orbFarmStatus) return;
    if (!text) {
      orbFarmStatus.classList.add("hidden");
      orbFarmStatus.replaceChildren();
      return;
    }
    orbFarmStatus.classList.remove("hidden");
    orbFarmStatus.textContent = text;
  }

  async function farmOrbSeed(battleConfig, report = setOrbFarmStatus) {
    const startedAt = performance.now();
    report("ORB 抽卡中…");
    let farmed = null;
    try {
      farmed = await seedSearch.search({
        config: battleConfig,
        winnerTeamIndex: battleConfig.teams.findIndex(teamIncludesOrb),
        candidateLimit: 1,
        budgetMs: ORB_FARM_BUDGET_MS,
        maxDraws: 400,
        maxSeconds: 180,
        // 不复用上一次的推演结果：否则同一套阵容再开一局会"零秒"拿到上次
        // 那颗能赢的种子。
        useCache: false,
        onProgress({ draws, elapsedMs }) {
          const remaining = Math.max(0, (ORB_FARM_BUDGET_MS - elapsedMs) / 1000);
          report(`ORB 抽卡中… 剩余 ${remaining.toFixed(1)}s（已推演 ${draws} 局）`);
        }
      });
      if (farmed.found) farmed.seed = farmed.candidates[0].seed;
    } catch (error) {
      console.error(error);
      farmed = null;
    }
    const elapsed = ((performance.now() - startedAt) / 1000).toFixed(1);
    if (farmed && farmed.found) {
      report(`ORB 已锁定种子 ${farmed.seed}（${farmed.draws} 局推演 / ${elapsed}s）`);
    } else {
      report(`ORB 抽卡失败，使用随机种子（${elapsed}s）`);
    }
    return farmed;
  }

  let orbPreparation = null;
  let lastBattleConfig = null;
  // 上一场若按做局种子开打，重开/重赛沿用同一颗种子（不做局时为 null）。
  let lastRigSeed = null;

  function randomOrbSeed() {
    return Math.floor(Math.random() * 0x100000000) >>> 0;
  }

  // 战斗界面上的抽卡提示（锦标赛 / 重开用，选择页那条走 #orbFarmStatus）。
  function reportBattleFarmStatus(text) {
    if (!text) return;
    battleState.textContent = text;
    battleState.style.color = "#8fd0ff";
  }

  // 种子会话期间的 beginFight 必须也吃种子流（出场/初始随机在这一步发生），
  // 且只能通过 runSeeded 短暂挂流，不能把流整场留在全局（会脱轨，见会话实现）。
  function beginFightSeeded() {
    return orbSession ? orbSession.runSeeded(() => engine.beginFight()) : engine.beginFight();
  }

  // 建局：ORB 在场时把种子流在 createBattle 之前装上，实战才能兑现抽卡结果。
  function createBattleWithSeed(config, seed) {
    disposeOrbSession();
    lastBattleConfig = config;
    if (Number.isFinite(seed)) {
      orbSession = createDeterministicSession({
        engine,
        seed,
        setup: (battleEngine) => {
          battleEngine.createBattle(config);
        }
      });
    } else {
      engine.createBattle(config);
    }
  }

  // 重开一局：同样先抽卡，再在种子流里 restartFight。
  function restartFightWithSeed(seed, begin) {
    disposeOrbSession();
    if (Number.isFinite(seed)) {
      orbSession = createDeterministicSession({
        engine,
        seed,
        setup: (battleEngine) => {
          battleEngine.restartFight();
        }
      });
    } else {
      engine.restartFight();
    }
    updateArenaPresentation();
    renderer.configureCanvas();
    let began = true;
    if (begin) {
      began = beginFightSeeded();
      if (began && recordCurrentBattle) battleRecorder.start(engine.game);
    }
    updateBattleUi();
    renderer.draw();
    return began;
  }

  // 对局内抽卡：先抽（界面上显示倒计时），抽完再建局/重开。
  function prepareOrbBattle(config, onReady) {
    const token = { active: true };
    orbPreparation = token;
    showScreen("battle");
    farmOrbSeed(config, reportBattleFarmStatus)
      .then((farmed) => {
        if (orbPreparation !== token) return;
        orbPreparation = null;
        onReady(farmed && farmed.found ? farmed.seed : randomOrbSeed());
      })
      .catch((error) => {
        console.error(error);
        if (orbPreparation !== token) return;
        orbPreparation = null;
        onReady(randomOrbSeed());
      });
    return true;
  }

  function cancelOrbPreparation() {
    if (orbPreparation) seedSearch.cancel();
    orbPreparation = null;
  }

  // 抽卡期间把选择页整块锁住（按钮置灰），结束再恢复。
  function setOrbFarmBusy(busy) {
    setSelectionActionsDisabled(busy);
    selectionTransitionInProgress = busy;
    if (!busy) updateSelectionUi();
  }

  // 做局与 ORB 共用推演器；创作者可不指定胜方，并持续择优。
  // 锁定后开始对战 / 重开都复用该种子，优先于 ORB 自动抽卡。
  const RIG_CANDIDATE_LIMIT = 5;
  const RIG_TEAM_LABELS = ["左队", "右队"];
  function selectionTeamLabel(teamId) {
    const ids = selection.getTeamIds();
    return ids.length > 2 ? `队伍 ${ids.indexOf(teamId) + 1}` : (teamId === "left" ? "左队" : "右队");
  }
  let rigWinnerIndex = creatorRig ? null : 0;
  let rigSearchMode = "first";
  let rigCandidates = [];
  let rigSeed = null;
  let rigFarming = false;
  let rigFarmRevision = null;

  function rigHpFilter() {
    return {
      winnerHpMin: Number(rigHpMin.value),
      winnerHpMax: rigHpMax.value === rigHpMax.max ? Infinity : Number(rigHpMax.value)
    };
  }

  function rigCreatorFilter() {
    return creatorRig ? {
      durationSecondsMin: Number(rigTimeMin.value),
      durationSecondsMax: Number(rigTimeMax.value),
      entertainmentMin: battleSelection().getTeamIds().length === 2 ? Number(rigDramaMin.value) : 0,
      collectEntertainment: battleSelection().getTeamIds().length === 2,
      selectionMode: rigSearchMode,
      pruneOverDuration: rigSearchMode === "best" && rigDurationPruning.checked,
      gpuAcceleration: rigGpuAcceleration.checked
    } : {};
  }

  function updateRigFilterSummary() {
    if (!creatorRig) return;
    const hp = rigHpFilter();
    const health = hp.winnerHpMin === 0 && hp.winnerHpMax === Infinity ? "血量不限" :
      `血量 ${hp.winnerHpMin}–${hp.winnerHpMax === Infinity ? "不限" : hp.winnerHpMax}`;
    const drama = Number(rigDramaMin.value) ? `评分 ≥${rigDramaMin.value}` : "评分不限";
    document.getElementById("rigFilterSummary").textContent = `${health} · ${rigTimeMin.value}–${rigTimeMax.value} 秒 · ${drama}${rigSearchMode === "best" ? " · 择优前五" : ""}`;
  }

  function updateRigStatistics(statistics = null, prunedDraws = 0) {
    if (!creatorRig) return;
    const total = statistics ? statistics.total : 0;
    const pruningSummary = prunedDraws > 0 ? ` · 提前排除 ${prunedDraws} 局` : "";
    document.getElementById("rigSampleCount").textContent = `${total ? `${total} 局已完成` : "等待完整推演"}${pruningSummary}`;
    if (battleSelection().getTeamIds().length > 2) {
      document.getElementById("rigLeftRate").textContent = statistics ? statistics.teams.map((team, index) =>
        `队${index + 1} ${total ? (team.wins / total * 100).toFixed(1) : 0}%`).join(" · ") : "多队样本胜率";
      document.getElementById("rigRightRate").textContent = "";
      for (const id of ["rigLeftBar", "rigOtherBar", "rigRightBar"]) document.getElementById(id).style.width = "0%";
      document.getElementById("rigWinNote").textContent = total ? `平局 ${statistics.ties} · 超时 ${statistics.timeouts} · 包含所有完成的种子。` : "等待推演各队胜率。";
      return;
    }
    const rates = [0, 1].map((index) => total ? statistics.teams[index].wins / total : 0);
    ["rigLeftRate", "rigRightRate"].forEach((id, index) => {
      document.getElementById(id).textContent = `${RIG_TEAM_LABELS[index]} ${total ?
        `${(rates[index] * 100).toFixed(1)}% · ${statistics.teams[index].wins} 胜` : "—"}`;
    });
    document.getElementById("rigLeftBar").style.width = `${rates[0] * 100}%`;
    document.getElementById("rigRightBar").style.width = `${rates[1] * 100}%`;
    document.getElementById("rigOtherBar").style.width = `${Math.max(0, 1 - rates[0] - rates[1]) * 100}%`;
    document.getElementById("rigWinNote").textContent = (total ?
      `平局 ${statistics.ties} · 超时未决 ${statistics.timeouts} · 包含未命中筛选的对局，仅代表本轮样本。` :
      "统计本轮所有已完成的不同种子，包含未命中筛选的对局。") +
      (prunedDraws > 0 ? "提前排除的对局不计胜率；样本偏向时长范围。" : "");
  }

  function updateRigAcceleration(acceleration) {
    if (!creatorRig || !acceleration) return;
    const labels = {
      cpu: acceleration.requested ? "CPU 推演完成 · 本轮未使用 GPU 排序" : "CPU 推演 · GPU 加速未启用",
      initializing: "GPU 初始化中 · CPU 完整复核",
      gpu: "GPU 辅助排序 · CPU 完整复核",
      fallback: "GPU 不可用，已回退 CPU"
    };
    const adapter = acceleration.adapter;
    const device = adapter && [adapter.vendor, adapter.architecture, adapter.device, adapter.description]
      .filter(Boolean).join(" · ");
    rigGpuStatus.textContent = [labels[acceleration.mode], device, acceleration.reason]
      .filter(Boolean).join(" · ");
  }

  if (creatorRig) {
    rigDurationPruning.addEventListener("change", () => {
      if (rigFarming) return;
      clearRigOutcome();
    });
    rigGpuAcceleration.addEventListener("change", () => {
      rigGpuStatus.textContent = rigGpuAcceleration.checked
        ? "下次推演请求 GPU 加速 · CPU 完整复核"
        : "CPU 推演 · GPU 加速未启用";
    });
  }

  if (creatorRig) {
    // Keep the existing, labelled native sliders for keyboard/accessibility and
    // player layouts. Creator hosts put each pair on one shared track.
    for (const [lower, upper] of [[rigHpMin, rigHpMax], [rigTimeMin, rigTimeMax]]) {
      const track = document.createElement("div");
      track.className = "rig-dual-range";
      lower.before(track);
      track.append(lower, upper);
      track.parentElement.classList.add("rig-dual-filter");
      const sync = () => {
        const lowerPercent = (Number(lower.value) - Number(lower.min)) / (Number(lower.max) - Number(lower.min)) * 100;
        const upperPercent = (Number(upper.value) - Number(upper.min)) / (Number(upper.max) - Number(upper.min)) * 100;
        track.style.setProperty("--range-start", `${lowerPercent}%`);
        track.style.setProperty("--range-end", `${upperPercent}%`);
        lower.style.zIndex = Number(lower.value) >= Number(upper.value) ? "3" : "2";
      };
      // Run after the range constraints have normalized the values.
      track.addEventListener("input", sync);
      track.syncRange = sync;
      sync();
    }
    document.querySelectorAll("[data-rig-search]").forEach((button) => {
      button.addEventListener("click", () => {
        if (rigFarming || button.disabled) return;
        rigSearchMode = button.dataset.rigSearch;
        document.querySelectorAll("[data-rig-search]").forEach((node) => {
          const selected = node.dataset.rigSearch === rigSearchMode;
          node.classList.toggle("active", selected);
          node.setAttribute("aria-pressed", String(selected));
        });
        document.getElementById("rigSearchModeHint").textContent = rigSearchMode === "best"
          ? "持续抽卡，保留符合条件的最高分前五名；点击停止后锁定种子。同分按种子编号排序。"
          : "达标筛选：找到五颗符合条件的种子后停止。";
        updateRigFilterSummary();
        clearRigOutcome();
      });
    });
    [rigTimeMin, rigTimeMax, rigDramaMin].forEach((slider) => {
      slider.addEventListener("input", () => {
        if (rigFarming) return;
        if (Number(rigTimeMin.value) > Number(rigTimeMax.value)) {
          if (slider === rigTimeMin) rigTimeMax.value = rigTimeMin.value;
          else rigTimeMin.value = rigTimeMax.value;
        }
        rigTimeRange.textContent = `${rigTimeMin.value} — ${rigTimeMax.value} 秒`;
        rigTimeMin.setAttribute("aria-valuetext", `${rigTimeMin.value} 秒`);
        rigTimeMax.setAttribute("aria-valuetext", `${rigTimeMax.value} 秒`);
        rigDramaRange.textContent = Number(rigDramaMin.value) ? `≥ ${rigDramaMin.value} / 100` : "不限";
        rigDramaMin.setAttribute("aria-valuetext", Number(rigDramaMin.value) ? `最低 ${rigDramaMin.value} 分` : "不限");
        updateRigFilterSummary();
        clearRigOutcome();
      });
    });
  }

  function updateRigHpRange() {
    const range = rigHpFilter();
    rigHpRange.textContent = `${range.winnerHpMin} — ${range.winnerHpMax === Infinity ? "不限" : range.winnerHpMax}`;
    rigHpMin.setAttribute("aria-valuetext", `${range.winnerHpMin} 点血量`);
    rigHpMax.setAttribute("aria-valuetext", range.winnerHpMax === Infinity ? "不限" : `${range.winnerHpMax} 点血量`);
    updateRigFilterSummary();
    if (creatorRig) rigHpMin.parentElement.syncRange();
  }

  function updateRigHpLimits() {
    const range = rigHpFilter();
    const sides = rigWinnerIndex === null ? battleSelection().getTeamIds() : [battleSelection().getTeamIds()[rigWinnerIndex]];
    const initialHp = Math.max(...sides.map((side) => {
      if (battleSelection().isCustomTeamMode()) return battleSelection().getEntries(side).reduce((sum, entry) =>
        sum + ballRegistry.get(entry.typeId).stats.maxHp * entry.count * entry.hpMultiplier, 0);
      const scale = battleSelection().mode === "boss" && side === "left" ? 10 : 1;
      return battleSelection().getSlots(side).reduce((sum, id) =>
        sum + (id ? ballRegistry.get(id).stats.maxHp * scale : 0), 0);
    }));
    // Keep existing numeric selections while adapting to larger teams/Boss HP.
    const limit = Math.min(Number.MAX_SAFE_INTEGER - 1, Math.ceil(Math.max(100, initialHp, range.winnerHpMin,
      Number.isFinite(range.winnerHpMax) ? range.winnerHpMax : 0)));
    rigHpMin.max = String(creatorRig ? limit + 1 : limit);
    rigHpMax.max = String(limit + 1);
    rigHpMin.value = String(range.winnerHpMin);
    rigHpMax.value = String(range.winnerHpMax === Infinity ? limit + 1 : range.winnerHpMax);
    updateRigHpRange();
  }

  [rigHpMin, rigHpMax].forEach((slider) => {
    slider.addEventListener("input", () => {
      if (rigFarming) return;
      if (Number(rigHpMin.value) > Number(rigHpMax.value)) {
        if (slider === rigHpMin) rigHpMax.value = rigHpMin.value;
        else rigHpMin.value = rigHpMax.value;
      }
      updateRigHpRange();
      clearRigOutcome();
    });
  });

  function setRigStatus(text) {
    if (!rigStatus) return;
    if (!text) {
      rigStatus.classList.add("hidden");
      rigStatus.replaceChildren();
      return;
    }
    rigStatus.classList.remove("hidden");
    rigStatus.textContent = text;
  }

  function clearRigCandidates() {
    rigCandidates = [];
    rigSeed = null;
    rigCandidateList.replaceChildren();
    rigProgress.value = 0;
    rigProgress.classList.add("hidden");
    rigSelectionStatus.textContent = "未锁定";
    updateRigStatistics();
  }

  function clearRigOutcome({ releaseMatch = true } = {}) {
    rigFarmRevision = null;
    clearRigCandidates();
    setRigStatus("");
    if (releaseMatch && tournamentActive && matchSelection) {
      tournamentController.release(tournamentController.view().selectedId);
      if (tournamentView) tournamentView.render();
      setSelectionActionsDisabled(selectionTransitionInProgress);
    }
  }

  // 开始对战用：做局已锁定、且锁定时与当前的阵容一致，才拿这颗种子开打。
  function lockedRigSeed() {
    if (!rigToggle.checked || !Number.isFinite(rigSeed)) return null;
    return battleSelection().revision === rigFarmRevision ? rigSeed : null;
  }

  // 重开 / 重赛用：沿用上一场锁定的做局种子。
  function repliableRigSeed() {
    if (!lastBattleConfig || !rigToggle.checked || !Number.isFinite(lastRigSeed)) return null;
    return lastRigSeed;
  }

  function renderRigCandidates(candidates) {
    rigCandidates = candidates;
    rigSeed = null;
    rigCandidateList.replaceChildren();
    candidates.forEach((candidate, index) => {
      const row = document.createElement("button");
      row.type = "button";
      row.className = "rig-candidate";
      row.dataset.seed = String(candidate.seed);
      row.setAttribute("aria-pressed", "false");
      row.disabled = rigFarming;
      const heading = document.createElement("span");
      heading.className = "rig-candidate-heading";
      const identity = document.createElement("span");
      identity.textContent = `${String(index + 1).padStart(2, "0")} / ${candidate.seed}`;
      const duration = document.createElement("span");
      duration.className = "rig-candidate-duration";
      duration.textContent = `${(creatorRig ? candidate.durationSeconds : candidate.battleSeconds).toFixed(1)}s`;
      if (creatorRig) duration.textContent += ` · HP ${Number(candidate.winnerHp.toFixed(1))}`;
      const mark = document.createElement("img");
      mark.className = "control-icon rig-candidate-check";
      mark.src = "src/assets/icons/check.svg";
      mark.alt = "";
      heading.append(identity, duration, mark);
      row.appendChild(heading);
      if (creatorRig && candidate.entertainment) {
        row.setAttribute("aria-expanded", "false");
        row.title = "点击锁定种子并展开血量曲线";
        const analysis = candidate.entertainment;
        const caption = document.createElement("span");
        caption.className = "rig-candidate-analysis";
        const score = document.createElement("strong");
        score.textContent = `节目效果 ${analysis.score.toFixed(1)}`;
        score.title = `评分 V${analysis.version} · 领先面积均值 ${analysis.leadAreaMean.toFixed(2)}（血量比例·秒） · 面积方差 ${analysis.leadAreaVariance.toFixed(3)} · 短局折扣 ${(analysis.components.shortPenalty * 100).toFixed(0)}%`;
        const detail = document.createElement("span");
        const opening = analysis.openingImpactSeconds === null
          ? ">8s" : `${analysis.openingImpactSeconds.toFixed(1)}s`;
        const winnerHp = analysis.winnerHpRatio === null
          ? "—" : `${(analysis.winnerHpRatio * 100).toFixed(0)}%`;
        detail.textContent = `开局 ${opening} · 活跃 ${(analysis.activeRatio * 100).toFixed(0)}% · 领先反转 ${analysis.effectiveLeadChanges} / 趋势反转 ${analysis.trendReversals || 0} · 余血 ${winnerHp}`;
        if (analysis.breakdown) {
          const breakdown = analysis.breakdown;
          const contributions = [
            ["opening", "开场进展"], ["activity", "有效交战"], ["swing", "优势拉扯"],
            ["burst", "陡峭爆发"], ["reversals", "有效反转"], ["lateExchange", "后段拉锯"],
            ["comeback", "胜方逆转"],
            ["tension", "胶着悬念"], ["clutchFinish", "低血险胜"], ["rhythm", "面积节奏"]
          ].filter(([key]) => Number.isFinite(breakdown[key]))
            .map(([key, label]) => ({ label, points: breakdown[key] }));
          const highlights = contributions.filter(({ points }) => points > 0)
            .sort((left, right) => right.points - left.points).slice(0, 2)
            .map(({ label, points }) => `${label} +${points.toFixed(1)}`).join(" / ");
          const deductions = `空转 −${breakdown.idleDeduction.toFixed(1)} · 短局 −${breakdown.shortDeduction.toFixed(1)}`;
          const diagnostics = detail.textContent;
          detail.textContent = `${highlights || "暂无正向贡献"} · ${deductions} · 领先反转 ${analysis.effectiveLeadChanges} / 趋势反转 ${analysis.trendReversals || 0}`;
          score.title += `\n${contributions.map(({ label, points }) => `${label} +${points.toFixed(1)}`).join(" · ")}`
            + `\n基础分 ${breakdown.baseScore.toFixed(1)} · ${deductions}（实际扣分）`
            + `\n交互减免 ${breakdown.interactionRelief.toFixed(1)} 分（仅少扣空转，不是额外加分）`
            + ` · 合格交互窗口 ${analysis.interactionWindows} 个 · 减免时长 ${analysis.interactionReliefSeconds.toFixed(1)}s`
            + ` · 原始空转折扣 ${(analysis.rawIdlePenalty * 100).toFixed(0)}%\n${diagnostics}`;
          if (Number.isFinite(analysis.ratioReversalPoints)) {
            score.title += '\n有效反转中含比例反转 +' + analysis.ratioReversalPoints.toFixed(2) + ' 分';
          }
          detail.title = score.title;
          row.title += `\n${score.title}`;
        }
        caption.append(score, detail);
        row.appendChild(caption);
        const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        svg.setAttribute("viewBox", "0 0 360 64");
        svg.setAttribute("class", "rig-health-curve");
        svg.setAttribute("role", "img");
        svg.setAttribute("aria-label", "双方剩余血量比例随观看时间变化：蓝色左队，红色右队");
        const durationSeconds = Math.max(candidate.durationSeconds, 0.001);
        [1, 2].forEach((side) => {
          const line = document.createElementNS(svg.namespaceURI, "polyline");
          line.setAttribute("points", analysis.curve.map(([time, left, right]) =>
            `${(2 + time / durationSeconds * 356).toFixed(2)},${(60 - (side === 1 ? left : right) * 56).toFixed(2)}`).join(" "));
          line.setAttribute("class", side === 1 ? "rig-curve-left" : "rig-curve-right");
          svg.appendChild(line);
        });
        row.appendChild(svg);
      }
      candidate.teams.forEach((team, teamIndex) => {
        const side = document.createElement("span");
        side.className = "rig-candidate-team";
        side.classList.toggle("winner", team.teamId === candidate.winnerTeamId);
        const label = document.createElement("span");
        label.className = "rig-candidate-side";
        label.textContent = candidate.teams.length > 2 ? `队伍 ${teamIndex + 1}` : RIG_TEAM_LABELS[teamIndex];
        const details = document.createElement("span");
        details.className = "rig-candidate-balls";
        team.balls.forEach((ball) => {
          const entry = document.createElement("span");
          entry.textContent = `${ball.name} ${ball.hp}/${ball.maxHp}`;
          details.appendChild(entry);
        });
        side.append(label, details);
        row.appendChild(side);
      });
      row.addEventListener("click", () => {
        if (rigFarming) return;
        const reselect = Number.isFinite(rigSeed) && rigSeed === candidate.seed;
        if (tournamentActive) {
          try {
            const id = tournamentController.view().selectedId;
            if (reselect) tournamentController.release(id);
            else tournamentController.lockSeed(id, candidate.seed, candidate);
          } catch (error) { setSelectionError(error.message); return; }
        }
        rigSeed = reselect ? null : candidate.seed;
        rigCandidateList.querySelectorAll(".rig-candidate").forEach((node) => {
          const selected = !reselect && node === row;
          node.classList.toggle("selected", selected);
          node.setAttribute("aria-pressed", String(selected));
          if (node.hasAttribute("aria-expanded")) node.setAttribute("aria-expanded", String(selected));
        });
        rigSelectionStatus.textContent = reselect ? "未锁定" : `#${candidate.seed}`;
        setRigStatus(reselect ? "未锁定种子" : `已锁定种子 ${candidate.seed}`);
        if (tournamentActive) { tournamentView.render(); setSelectionActionsDisabled(false); }
      });
      rigCandidateList.appendChild(row);
    });
  }

  function updateRigFarmButton(busy) {
    rigFarmBtn.querySelector("img").src = `src/assets/icons/${busy ? "square" : "shuffle"}.svg`;
    rigFarmBtn.querySelector("span").textContent = busy ? "停止抽卡" : "抽种子";
    rigFarmBtn.classList.toggle("is-searching", busy);
    rigCandidateList.setAttribute("aria-busy", String(busy));
  }

  async function farmRigCandidates() {
    if (rigFarming || !battleSelection().isComplete()) return;
    const searchGeneration = ++rigSearchGeneration;
    rigFarming = true;
    // 达标模式满五颗停止；择优模式持续替换榜单，均可手动停止。
    rigFarmBtn.disabled = false;
    updateRigFarmButton(true);
    clearRigOutcome();
    rigProgress.classList.remove("hidden");
    rigFarmRevision = battleSelection().revision;
    const farmRevision = rigFarmRevision;
    setRigStatus("做局抽卡中…");
    updateRigAcceleration({ mode: creatorRig && rigGpuAcceleration.checked ? "initializing" : "cpu" });
    if (creatorRig) rigFilters.open = false;
    // 抽卡整段锁住选择页：没有确认按钮，中途改阵容会让候选对不上号。
    setOrbFarmBusy(true);
    let farmed = null;
    let farmFailed = false;
    let lastRigProgressMs = -Infinity;
    try {
      farmed = await seedSearch.search({
        config: battleSelection().snapshot(),
        winnerTeamIndex: rigWinnerIndex,
        ...rigHpFilter(),
        ...rigCreatorFilter(),
        candidateLimit: RIG_CANDIDATE_LIMIT,
        budgetMs: Infinity,
        maxDraws: Infinity,
        maxSeconds: 600,
        // 每次点"抽种子"都要重新抽：不预填缓存里上一批候选，否则第二次点击
        // 会零秒拿回一模一样的 5 颗种子，看起来像按钮失灵。
        preloadCached: false,
        onProgress({ draws, found, elapsedMs, candidates, statistics, acceleration, prunedDraws = 0 }) {
          if (searchGeneration !== rigSearchGeneration) return;
          if (rigSearchMode === "best" && elapsedMs - lastRigProgressMs < 100) return;
          lastRigProgressMs = elapsedMs;
          updateRigAcceleration(acceleration);
          updateRigStatistics(statistics, prunedDraws);
          rigProgress.value = found;
          if (candidates.length !== rigCandidates.length || candidates.some((candidate, index) =>
            candidate.seed !== rigCandidates[index].seed)) renderRigCandidates(candidates);
          const seconds = Math.max(0.001, elapsedMs / 1000);
          setRigStatus(
            `已完整推演 ${draws} 局${prunedDraws > 0 ? ` · 提前排除 ${prunedDraws} 局` : ""} · ${seconds.toFixed(1)}s · ${(draws / seconds).toFixed(1)} 局/s · ${rigSearchMode === "best" ? "择优" : "候选"} ${found}/${RIG_CANDIDATE_LIMIT}${rigSearchMode === "best" ? " · 持续抽卡" : ""}`
          );
        }
      });
    } catch (error) {
      if (searchGeneration !== rigSearchGeneration) return;
      console.error(error);
      setSelectionError(error.message || "无法推演，请调整场地或阵容");
      farmFailed = true;
    } finally {
      if (searchGeneration === rigSearchGeneration) {
        rigFarming = false;
        updateRigFarmButton(false);
        setOrbFarmBusy(false);
      }
    }
    if (searchGeneration !== rigSearchGeneration) return;
    // 推演期间阵容被改过：候选对应的已经不是当前阵容，整批丢弃。
    if (battleSelection().revision !== farmRevision) return;
    if (farmFailed) {
      setRigStatus("做局抽卡失败，请重试");
      return;
    }
    if (farmed) {
      updateRigStatistics(farmed.statistics, farmed.prunedDraws);
      updateRigAcceleration(farmed.acceleration);
    }
    if (!farmed || !farmed.found || !farmed.candidates.length) {
      setRigStatus((farmed && farmed.stopped
        ? "已停止，尚未命中任何种子，可再抽"
        : "未抽到目标结果，请换阵容或重试") +
        (farmed && farmed.prunedDraws > 0 ? ` · 提前排除 ${farmed.prunedDraws} 局` : ""));
      return;
    }
    renderRigCandidates(farmed.candidates);
    setRigStatus((farmed.stopped
      ? `已停止 · ${farmed.candidates.length} 颗候选 · ${(farmed.elapsedMs / 1000).toFixed(1)}s`
      : `已抽到 ${farmed.candidates.length} 颗候选 · ${(farmed.elapsedMs / 1000).toFixed(1)}s${farmed.cacheHits ? " · 已复用验证结果" : ""}`) +
      (farmed.prunedDraws > 0 ? ` · 提前排除 ${farmed.prunedDraws} 局` : ""));
  }

  let rigWinnerButtons = Array.from(rigWinnerPicker.querySelectorAll("[data-rig-winner]"));
  const winnerIndexForButton = (button) => button.dataset.rigWinner === "any" ? null : Number(button.dataset.rigWinner);
  rigWinnerButtons.forEach((button) => {
    button.classList.add("selection-control");
    button.classList.toggle("active", winnerIndexForButton(button) === rigWinnerIndex);
    button.setAttribute("aria-pressed", String(winnerIndexForButton(button) === rigWinnerIndex));
  });
  rigWinnerPicker.addEventListener("click", (event) => {
      const button = event.target.closest("[data-rig-winner]");
      if (!button || button.disabled) return;
      const index = winnerIndexForButton(button);
      if (!creatorRig && index === null) return;
      if (rigFarming || index === rigWinnerIndex) return;
      rigWinnerIndex = index;
      updateRigHpLimits();
      rigWinnerButtons.forEach((node) => {
        const active = winnerIndexForButton(node) === rigWinnerIndex;
        node.classList.toggle("active", active);
        node.setAttribute("aria-pressed", String(active));
      });
      // 换胜方等于换目标，之前那批候选和锁定的种子都不作数了。
      clearRigOutcome();
  });

  rigToggle.addEventListener("change", () => {
    const enabled = rigToggle.checked;
    if (enabled) seedSearch.warmup();
    rigControls.classList.toggle("hidden", !enabled);
    clearRigOutcome();
  });

  rigFarmBtn.addEventListener("click", () => {
    // 抽卡中再点一次 = 手动停止（带已抽到的候选收尾）。
    if (rigFarming) {
      seedSearch.cancel();
      return;
    }
    void farmRigCandidates();
  });

  function handleMobileBack() {
    if (fatalError) return false;
    if (externalBattleController && externalBattleController.handleBack &&
        externalBattleController.handleBack()) {
      return true;
    }
    if (screens.battle.classList.contains("active")) {
      if (transitionInProgress || !engine.game) return true;
      if (mobileExitBtn) {
        mobileExitBtn.click();
        return true;
      }
      return false;
    }
    if (screens.select.classList.contains("active")) {
      if (selectionTransitionInProgress) return true;
      showScreen("menu");
      return true;
    }
    return false;
  }

  function updateArenaPresentation() {
    if (creatorRig && engine.arena) {
      const { width, height, size } = engine.arena;
      canvasShell.style.setProperty("--arena-ratio", String(width / height));
      canvasShell.style.setProperty("--canvas-width", `${size / width * 100}%`);
      canvasShell.style.setProperty("--canvas-height", `${size / height * 100}%`);
    }
    const isBoss = Boolean(engine.game && engine.game.config.bossTeamId);
    const isZombie = Boolean(engine.game && engine.game.config.mode === "zombie");
    const isHell = Boolean(engine.game && engine.game.config.mode === "zombiehell");
    canvasShell.classList.toggle("boss-arena", isBoss);
    canvasShell.classList.toggle("zombie-arena", isZombie);
    canvasShell.classList.toggle("hell-arena", isHell);
    canvasShell.classList.toggle("custom-arena", Boolean(engine.arena && engine.arena.shape !== "square"));
  }

  function appendTitlePart(text, color) {
    const part = document.createElement("span");
    part.setAttribute("aria-label", text);
    if (color) part.style.color = color;
    part.textContent = text;
    vsTitle.appendChild(part);
  }

  // 竞技面板的名单来源。team.balls 是配置名单，运行时索引里还有召唤物，
  // 所以必须走 controller.rosterFor 拿配置名单。
  function modeStatusRoster(engine, controller, teamId) {
    if (controller && typeof controller.rosterFor === "function") {
      return controller.rosterFor(teamId).map((entry) => entry.ball).filter(Boolean);
    }
    const team = engine.game.teams.find((item) => item.id === teamId);
    return (team && team.balls) || [];
  }

  // 结构键：只有它变化才重建 DOM。刻意不含血量数字，只含「还活着没有」，
  // 因为存活数、淘汰标记与 X/● 图标都只取决于生死，不取决于具体血量。
  function modeStatusStructureKey(engine, controller) {
    const teams = engine.game.teams.map((team) => ({
      id: team.id,
      role: team.role || "team",
      active: typeof controller.getActiveInstanceId === "function"
        ? controller.getActiveInstanceId(team.id)
        : null,
      roster: modeStatusRoster(engine, controller, team.id).map((ball) => (
        `${ball.instanceId}:${ball.id}:${ball.name}:${ball.color || ""}:${ball.hp > 0 ? 1 : 0}`
      ))
    }));
    return JSON.stringify({ state: engine.game.state, teams });
  }

  function modeStatusHpKey(engine, controller) {
    const parts = [];
    for (let teamIndex = 0; teamIndex < engine.game.teams.length; teamIndex += 1) {
      const roster = modeStatusRoster(engine, controller, engine.game.teams[teamIndex].id);
      for (let index = 0; index < roster.length; index += 1) {
        parts.push(roster[index].instanceId, Math.max(0, Math.ceil(roster[index].hp)));
      }
    }
    return parts.join("|");
  }

  // 血量变化时走这里：只改文本、进度条宽度与 aria-label，不碰 DOM 结构，
  // 也不重新挂事件监听。老 WebView 上整块 replaceChildren 加重新布局
  // 是车轮战卡顿的主要来源。
  function applyModeStatusHp(engine, controller) {
    for (let teamIndex = 0; teamIndex < engine.game.teams.length; teamIndex += 1) {
      const roster = modeStatusRoster(engine, controller, engine.game.teams[teamIndex].id);
      for (let index = 0; index < roster.length; index += 1) {
        const ball = roster[index];
        const nodes = modeStatusNodes.get(ball.instanceId);
        if (!nodes) continue;
        const current = Math.max(0, Math.ceil(ball.hp));
        const text = current + "/" + ball.maxHp;
        if (nodes.hp.textContent !== text) nodes.hp.textContent = text;
        const width = Math.max(0, Math.min(100, 100 * ball.hp / Math.max(1, ball.maxHp))) + "%";
        if (nodes.fill.style.width !== width) nodes.fill.style.width = width;
        const label = (index + 1) + ". " + ball.name + "，HP " + text;
        if (nodes.slot.getAttribute("aria-label") !== label) {
          nodes.slot.setAttribute("aria-label", label);
        }
        if (nodes.coopHp) {
          const coopText = "HP " + text;
          if (nodes.coopHp.textContent !== coopText) nodes.coopHp.textContent = coopText;
        }
        if (nodes.coopButton) {
          const coopLabel = "切换到" + ball.name + "，HP " + text;
          if (nodes.coopButton.getAttribute("aria-label") !== coopLabel) {
            nodes.coopButton.setAttribute("aria-label", coopLabel);
          }
        }
      }
    }
  }

  function updateModeStatus() {
    if (!modeStatus || !modeStatusTeams || !engine.game) return;
    const mode = engine.game.config.mode;
    const controller = engine.game.modeController;
    const compactCoop = mode === "coop" && Boolean(mobileRosterSummary);
    if (mobileRosterSummary && screens.battle.classList.contains("mobile-coop") !== compactCoop) {
      screens.battle.classList.toggle("mobile-coop", compactCoop);
    }
    const isCompetitive = mode === "wheel" || mode === "coop" || mode === "brawl";
    modeStatus.classList.toggle("hidden", !isCompetitive || !controller);
    if (!isCompetitive || !controller) return;

    const rosterForTeam = (teamId) => modeStatusRoster(engine, controller, teamId);
    const structureKey = modeStatusStructureKey(engine, controller);
    const hpKey = modeStatusHpKey(engine, controller);
    // 掉血是最频繁的变化：只就地更新，不走重建。
    if (structureKey === lastModeStatusKey && engine.game === lastBattleUiGame) {
      if (hpKey !== lastModeStatusHpKey) {
        lastModeStatusHpKey = hpKey;
        applyModeStatusHp(engine, controller);
      }
      return;
    }
    lastModeStatusKey = structureKey;
    lastModeStatusHpKey = hpKey;
    // 只有真的要重建时才付出深冻结快照的代价。
    const snapshot = controller.statusSnapshot();
    if (compactCoop) {
      const [player, enemy] = snapshot.teams;
      const left = controller.activeFor(player.id);
      const right = controller.activeFor(enemy.id);
      vsTitle.replaceChildren();
      appendTitlePart(left ? left.name : "已退场", "#86b2ff");
      appendTitlePart("VS", "#aaa");
      appendTitlePart(right ? right.name : "已退场", "#ff929a");
      mobileRosterSummary.textContent = "我方 " + player.livingCount + " / " + rosterForTeam(player.id).length +
        "　敌方 " + enemy.livingCount + " / " + rosterForTeam(enemy.id).length + "　存活";
      if (engine.game !== lastBattleUiGame) mobileRosterSummary.setAttribute("aria-expanded", "false");
    }
    modeStatusTeams.replaceChildren();
    modeStatusNodes = new Map();
    for (const team of snapshot.teams) {
      if (mode === "brawl" && team.livingCount === 0 &&
          (engine.game.ballsByTeamId.get(team.id) || []).length === 0) continue;
      const teamNode = document.createElement("div");
      teamNode.className = "mode-status-team";
      teamNode.dataset.teamId = team.id;
      teamNode.dataset.teamRole = team.role || "team";
      const title = document.createElement("span");
      title.className = "mode-status-team-title";
      const roster = rosterForTeam(team.id);
      const teamLabel = mode === "brawl"
        ? "混战球池"
        : team.role === "player" ? "我方队伍"
          : team.role === "enemy" ? "敌方队伍"
            : team.id === "left" ? "左队" : "右队";
      title.textContent = `${teamLabel} · ${team.livingCount}/${roster.length} 存活`;
      const slots = document.createElement("div");
      slots.className = "mode-status-slots";
      roster.forEach((ball, index) => {
        const slot = document.createElement("div");
        slot.className = "mode-status-slot";
        if (ball.instanceId === team.activeInstanceId) slot.classList.add("active");
        if (team.eliminatedInstanceIds.includes(ball.instanceId)) slot.classList.add("defeated");
        slot.style.setProperty("--slot-color", ball.color || "#777");
        slot.setAttribute("aria-label", `${index + 1}. ${ball.name}，HP ${Math.max(0, Math.ceil(ball.hp))}/${ball.maxHp}`);
        const number = document.createElement("span");
        number.className = "mode-status-slot-index";
        number.textContent = String(index + 1);
        const copy = document.createElement("span");
        copy.className = "mode-status-slot-copy";
        const name = document.createElement("strong");
        name.className = "mode-status-slot-name";
        name.textContent = ball.name;
        const hp = document.createElement("span");
        hp.className = "mode-status-slot-hp";
        hp.textContent = `${Math.max(0, Math.ceil(ball.hp))}/${ball.maxHp}`;
        copy.append(name, hp);
        const mark = document.createElement("span");
        mark.className = "mode-status-slot-mark";
        mark.textContent = team.eliminatedInstanceIds.includes(ball.instanceId) ? "X" : "●";
        mark.setAttribute("aria-hidden", "true");
        const bar = document.createElement("span");
        bar.className = "mode-status-slot-bar";
        const fill = document.createElement("span");
        fill.className = "mode-status-slot-fill";
        fill.style.width = `${Math.max(0, Math.min(100, 100 * ball.hp / Math.max(1, ball.maxHp)))}%`;
        bar.appendChild(fill);
        slot.append(number, copy, mark, bar);
        slots.appendChild(slot);
        const existing = modeStatusNodes.get(ball.instanceId) || {};
        existing.slot = slot;
        existing.hp = hp;
        existing.fill = fill;
        modeStatusNodes.set(ball.instanceId, existing);
      });
      teamNode.append(title, slots);
      modeStatusTeams.appendChild(teamNode);
    }

    const showSwitch = mode === "coop" && engine.game.state === "running";
    coopSwitchControls.classList.toggle("hidden", !showSwitch);
    const oldStrip = compactCoop && coopSwitchControls.querySelector(".mobile-coop-strip");
    const scrollLeft = oldStrip && engine.game === lastBattleUiGame ? oldStrip.scrollLeft : 0;
    coopSwitchControls.replaceChildren();
    if (showSwitch) {
      const playerTeam = engine.game.teams.find((team) => team.role === "player") || engine.game.teams[0];
      const activeId = snapshot.playerInstanceId;
      const playerBalls = playerTeam ? rosterForTeam(playerTeam.id) : [];
      const heading = document.createElement("span");
      heading.className = "coop-switch-heading";
      heading.textContent = compactCoop ? "换人 · 左右滑动，点击上场" : "我方切换 · 点击球名立即上场";
      coopSwitchControls.appendChild(heading);
      const buttons = compactCoop ? document.createElement("div") : coopSwitchControls;
      if (compactCoop) {
        buttons.className = "mobile-coop-strip";
        coopSwitchControls.appendChild(buttons);
      }
      playerBalls.forEach((ball, index) => {
        if (ball.hp <= 0) return;
        const button = document.createElement("button");
        button.type = "button";
        button.className = "coop-switch-button";
        button.classList.toggle("active", ball.instanceId === activeId);
        button.style.setProperty("--slot-color", ball.color || "#777");
        button.setAttribute("aria-label", `切换到${ball.name}，HP ${Math.ceil(ball.hp)}/${ball.maxHp}`);
        button.disabled = ball.instanceId === activeId;
        const number = document.createElement("span");
        number.className = "coop-switch-index";
        number.textContent = String(index + 1);
        const copy = document.createElement("span");
        copy.className = "coop-switch-copy";
        const name = document.createElement("strong");
        name.className = "coop-switch-name";
        name.textContent = ball.name;
        const hp = document.createElement("span");
        hp.className = "coop-switch-hp";
        hp.textContent = `HP ${Math.ceil(ball.hp)}/${ball.maxHp}`;
        copy.append(name, hp);
        button.append(number, copy);
        const coopNodes = modeStatusNodes.get(ball.instanceId) || {};
        coopNodes.coopButton = button;
        coopNodes.coopHp = hp;
        modeStatusNodes.set(ball.instanceId, coopNodes);
        button.addEventListener("click", () => {
          if (engine.game.state !== "running") return;
          engine.switchCoopPlayer(ball.instanceId);
          lastModeStatusKey = "";
          lastModeStatusHpKey = "";
          updateModeStatus();
        });
        buttons.appendChild(button);
      });
      if (scrollLeft) buttons.scrollLeft = scrollLeft;
    }
  }

  function updateBattleUi() {
    updateMobileBattleControls();
    if (!engine.game) return;
    updateModeStatus();
    if (
      engine.game === lastBattleUiGame &&
      engine.game.state === lastBattleUiState &&
      engine.game.winnerTeam === lastBattleUiWinnerTeam &&
      battlePaused === lastBattleUiPaused
    ) {
      return;
    }
    lastBattleUiGame = engine.game;
    if (engine.game.state === "ended" && lastBattleUiState === "running" &&
        engine.game.winnerTeam) {
      battleAudio.playEvent({ type: "win" });
    }
    lastBattleUiState = engine.game.state;
    lastBattleUiWinnerTeam = engine.game.winnerTeam;
    lastBattleUiPaused = battlePaused;
    const [leftTeam, rightTeam] = engine.game.teams;
    const isBoss = Boolean(engine.game.config.bossTeamId);
    const isZombie = engine.game.config.mode === "zombie";
    const isHell = engine.game.config.mode === "zombiehell";
    const isBrawl = engine.game.config.mode === "brawl";
    const multiTeam = engine.game.teams.length > 2;
    const compactCoop = engine.game.config.mode === "coop" && Boolean(mobileRosterSummary);
    if (!compactCoop) {
      const leftTitle = multiTeam ? engine.game.teams.map(team => summarizeTeamTypes(team.balls)).join(" VS ") : isBoss
        ? summarizeTeamTypes(leftTeam.balls) + " [BOSS]"
        : isBrawl
        ? "大混战 x" + leftTeam.balls.length
        : summarizeTeamTypes(leftTeam.balls);
      const rightTitle = isZombie
        ? "尸潮"
        : isHell
        ? "恶魔潮"
        : isBoss
        ? "挑战队 x" + rightTeam.balls.length
        : engine.game.config.mode === "coop"
        ? "敌方车轮战"
        : summarizeTeamTypes(rightTeam.balls);
      vsTitle.replaceChildren();
      appendTitlePart(leftTitle, leftTeam.balls[0] ? leftTeam.balls[0].color : "#fff");
      if (!isBrawl && !multiTeam) {
        appendTitlePart("VS", "#ffffff");
        appendTitlePart(
          rightTitle,
          isZombie ? "#43a047" : (isHell ? "#ff2a1f" : (rightTeam.balls[0] ? rightTeam.balls[0].color : "#fff"))
        );
      }
    }

    fightStartBtn.classList.toggle("hidden", engine.game.state !== "ready");
    restartBtn.classList.toggle("hidden", engine.game.state !== "ended");
    backBtn.classList.toggle("hidden", engine.game.state !== "ended");
    battleState.style.color = "";

    if (engine.game.state === "ready") {
      battleState.textContent = "READY";
    } else if (engine.game.state === "running") {
      battleState.textContent = battlePaused ? "PAUSED" : "WATCHING";
    } else if (engine.game.winnerTeam) {
      if (isZombie) {
        battleState.textContent = "尸潮 WIN";
      } else if (isHell) {
        battleState.textContent = "恶魔潮 WIN";
      } else if (isBoss) {
        battleState.textContent = engine.game.winnerTeam.role === "boss"
          ? "BOSS WIN"
          : "挑战队 WIN";
      } else if (isBrawl) {
        battleState.textContent = engine.game.winner
          ? engine.game.winner.name + " WIN"
          : "DRAW";
      } else if (compactCoop) {
        battleState.textContent = engine.game.winnerTeam.id === leftTeam.id ? "我方胜利" : "敌方胜利";
      } else {
        battleState.textContent = summarizeTeamTypes(engine.game.winnerTeam.balls) + " WIN";
      }
    } else if (engine.game.state === "ended") {
      battleState.textContent = "DRAW";
    }
  }

  function buildSlot(teamId, index, typeId) {
    const row = document.createElement("div");
    row.className = "team-slot-row";
    const slot = document.createElement("button");
    slot.type = "button";
    slot.className = "team-slot selection-control";
    slot.dataset.teamId = teamId;
    slot.dataset.slotIndex = String(index);
    const active = selection.active;
    const definition = typeId ? ballRegistry.get(typeId) : null;
    slot.classList.toggle("active", active.teamId === teamId && active.index === index);
    slot.classList.toggle("filled", Boolean(definition));
    slot.setAttribute("aria-pressed", String(active.teamId === teamId && active.index === index));
    slot.style.setProperty("--slot-color", definition ? definition.color : "#333333");
    const preview = document.createElement("span");
    preview.className = "slot-ball";
    if (definition && definition.hideSelectionPreview) preview.style.visibility = "hidden";
    preview.setAttribute("aria-hidden", "true");
    const copy = document.createElement("span");
    copy.className = "slot-copy";
    copy.textContent = definition ? `${index + 1}. ${definition.name}` : `${index + 1}. 未选择`;
    slot.append(preview, copy);
    slot.addEventListener("click", () => {
      if (selectionTransitionInProgress) return;
      selection.activate(teamId, index);
      updateSelectionUi();
    });

    const clear = document.createElement("button");
    clear.type = "button";
    clear.className = "slot-clear selection-control";
    clear.textContent = "×";
    clear.disabled = !definition;
    clear.setAttribute("aria-label", `清空${selectionTeamLabel(teamId)}第${index + 1}个槽位`);
    clear.addEventListener("click", () => {
      if (selectionTransitionInProgress) return;
      selection.clear(teamId, index);
      updateSelectionUi();
    });
    row.append(slot, clear);
    return row;
  }

  function renderTeamSlots(teamId, container) {
    if (selection.isCustomTeamMode()) {
      container.replaceChildren();
      const choose = document.createElement("button");
      choose.type = "button";
      choose.className = "custom-team-target selection-control";
      choose.textContent = `+ 点击球卡添加到${selectionTeamLabel(teamId)}`;
      choose.classList.toggle("active", selection.active.teamId === teamId);
      choose.setAttribute("aria-pressed", String(selection.active.teamId === teamId));
      choose.addEventListener("click", () => { selection.activateTeam(teamId); updateSelectionUi(); });
      container.appendChild(choose);
      selection.getEntries(teamId).forEach((entry, index) => {
        const row = document.createElement("div");
        row.className = "custom-team-entry";
        row.classList.toggle("long-count", String(entry.count).length > 7);
        const name = document.createElement("span");
        name.className = "custom-entry-name";
        name.textContent = ballRegistry.get(entry.typeId).name;
        name.title = name.textContent;
        row.appendChild(name);
        for (const [key, label, min, step] of [["count", "数量", 1, 1], ["hpMultiplier", "HP ×", 0.01, "any"], ["attackMultiplier", "ATK ×", 0, "any"]]) {
          const field = document.createElement("label");
          field.textContent = label;
          const input = document.createElement("input");
          input.type = "number";
          input.className = "selection-control";
          input.min = String(min);
          input.step = String(step);
          input.value = String(entry[key]);
          attachNumberScrubber(input, { step: key === "count" ? 1 : 0.05 });
          input.setAttribute("aria-label", `${selectionTeamLabel(teamId)} ${name.textContent} ${label}`);
          input.addEventListener("change", () => {
            try {
              selection.updateEntry(teamId, index, { [key]: Number(input.value) });
              setSelectionError("");
              updateSelectionUi();
            } catch (error) {
              input.value = String(entry[key]);
              setSelectionError(error.message);
            }
          });
          field.appendChild(input);
          row.appendChild(field);
        }
        const remove = document.createElement("button");
        remove.type = "button";
        remove.className = "slot-clear selection-control";
        remove.textContent = "×";
        remove.setAttribute("aria-label", `移除${name.textContent}`);
        remove.addEventListener("click", () => { selection.clear(teamId, index); updateSelectionUi(); });
        row.appendChild(remove);
        container.appendChild(row);
      });
      return;
    }
    container.replaceChildren(...selection.getSlots(teamId).map((typeId, index) => (
      buildSlot(teamId, index, typeId)
    )));
  }

  function renderAdditionalTeams() {
    const builder = document.querySelector(".team-builder");
    const ids = selection.getTeamIds();
    const multiple = selection.mode === "nvn" && ids.length > 2;
    builder.classList.toggle("multi-team-builder", multiple);
    builder.querySelectorAll("[data-extra-team]").forEach(node => node.remove());
    document.getElementById("nvnTeamControls").classList.toggle("hidden", tournamentActive || selection.mode !== "nvn");
    if (multiple) for (const id of ids.slice(2)) {
      const column = document.createElement("section");
      column.className = "team-column";
      column.dataset.extraTeam = id;
      const head = document.createElement("div"); head.className = "team-column-head";
      const title = document.createElement("h3"); title.textContent = selectionTeamLabel(id);
      const random = document.createElement("button"); random.type = "button";
      random.className = "team-random-button selection-control"; random.textContent = "随机";
      random.addEventListener("click", () => { selection.randomizeTeam(id); updateSelectionUi(); });
      const remove = document.createElement("button"); remove.type = "button";
      remove.className = "slot-clear selection-control"; remove.textContent = "×";
      remove.setAttribute("aria-label", `移除${selectionTeamLabel(id)}`);
      remove.addEventListener("click", () => { selection.removeTeam(id); updateSelectionUi(); });
      head.append(title, random);
      if (!tournamentActive) head.appendChild(remove);
      const slots = document.createElement("div"); slots.className = "team-slots";
      renderTeamSlots(id, slots);
      column.append(head, slots);
      if (!selection.isCustomTeamMode()) {
        const add = document.createElement("button"); add.type = "button";
        add.className = "team-random-button selection-control"; add.textContent = "+ 槽位";
        add.addEventListener("click", () => { selection.addTeamSlot(id); updateSelectionUi(); });
        const subtract = document.createElement("button"); subtract.type = "button";
        subtract.className = "team-random-button selection-control"; subtract.textContent = "− 槽位";
        subtract.disabled = selection.getSlots(id).length <= 1;
        subtract.addEventListener("click", () => { selection.removeTeamSlot(id); updateSelectionUi(); });
        column.append(add, subtract);
      }
      builder.appendChild(column);
    }
    rigWinnerPicker.querySelectorAll("[data-extra-winner]").forEach(node => node.remove());
    if (multiple && !tournamentActive) ids.slice(2).forEach((id, index) => {
      const button = document.createElement("button"); button.type = "button";
      button.className = "selection-control"; button.dataset.extraWinner = id;
      button.dataset.rigWinner = String(index + 2); button.textContent = `${selectionTeamLabel(id)}赢`;
      rigWinnerPicker.appendChild(button);
    });
    if (rigWinnerIndex !== null && rigWinnerIndex >= (tournamentActive ? 2 : ids.length)) rigWinnerIndex = creatorRig ? null : 0;
    rigWinnerButtons = Array.from(rigWinnerPicker.querySelectorAll("[data-rig-winner]"));
    rigWinnerButtons.forEach(button => {
      const index = winnerIndexForButton(button);
      if (index === 0 || index === 1) {
        const pair = tournamentActive ? tournamentController.projection(tournamentController.view().selectedId) : null;
        button.textContent = pair ? pair[index === 0 ? "left" : "right"].meta.name + "赢"
          : multiple ? `队伍 ${index + 1}赢` : `${RIG_TEAM_LABELS[index]}赢`;
      }
      button.classList.toggle("active", index === rigWinnerIndex);
      button.setAttribute("aria-pressed", String(index === rigWinnerIndex));
    });
  }

  function arenaPhysicsHintText(eligible) {
    if (!eligible) return "当前赛制不可用";
    if (selection.isCustomTeamMode()) return `${selection.arena.width}×${selection.arena.height} · 三种运动均可用`;
    if (selection.arenaSizePreset !== undefined) return `${selection.arenaSizePreset}×${selection.arenaSizePreset}`;
    return selection.physics === "none" ? "200×200" : "240×240";
  }

  function updateArenaPhysicsControl(battleEligible) {
    const eligible = battleEligible && selection.canUsePhysics();
    const disabled = selectionTransitionInProgress || !eligible;
    arenaPhysicsSlider.dataset.physics = selection.physics;
    arenaPhysicsControl.classList.toggle("is-disabled", !eligible);
    arenaPhysicsButtons.forEach((button) => {
      const active = button.dataset.physics === selection.physics;
      button.setAttribute("aria-checked", String(active));
      button.classList.toggle("active", active);
      button.tabIndex = active ? 0 : -1;
      button.disabled = disabled;
    });
    arenaPhysicsHint.textContent = arenaPhysicsHintText(eligible);
  }

  function updateSelectionUi() {
    const projectionChanged = syncTournamentSelection();
    tournamentPanel.classList.toggle("hidden", !tournamentActive);
    document.getElementById("selectScreen").classList.toggle("tournament-active", tournamentActive);
    const isBoss = selection.mode === "boss" || selection.mode === "totalwar";
    const isZombie = selection.mode === "zombie";
    const isHell = selection.mode === "zombiehell";
    const isNvn = selection.mode === "nvn";
    const custom = selection.isCustomTeamMode();
    const customControls = document.getElementById("customBattleControls");
    if (customControls) customControls.classList.toggle("hidden", !custom);
    if (custom) {
      document.getElementById("customArenaShape").value = selection.arena.shape;
      document.getElementById("customArenaWidth").value = String(selection.arena.width);
      document.getElementById("customArenaHeight").value = String(selection.arena.height);
      document.getElementById("customArenaHeight").disabled = selection.arena.shape !== "rectangle";
      document.getElementById("customSpawnLayout").value = selection.getSpawnLayout();
      document.querySelector('#customSpawnLayout option[value="split"]').textContent = selection.getTeamIds().length > 2 ? "多队智能分布" : "左右分队";
      document.querySelector('#customSpawnLayout option[value="surround"]').disabled = !selection.canUseSurroundLayout();
    }
    const isWheel = selection.mode === "wheel";
    const isBrawl = selection.mode === "brawl";
    const isCoop = selection.mode === "coop";
    const isRandomCoop = isCoop && selection.enemyRosterMode === "random";
    const isSurvivalMode = isZombie || isHell;
    const physicsEligible = isArenaPhysicsEligibleMode(selection.mode);
    modeButtons.forEach((button) => {
      button.classList.toggle("active", button.dataset.mode === (tournamentActive ? "tournament" : selection.mode));
      button.setAttribute("aria-pressed", String(button.dataset.mode === (tournamentActive ? "tournament" : selection.mode)));
      const incompatible = selection.physics !== "none" &&
        button.dataset.mode !== "tournament" && !isArenaPhysicsEligibleMode(button.dataset.mode);
      button.classList.toggle("mode-incompatible", incompatible);
      button.setAttribute("aria-disabled", String(incompatible));
    });
    leftTeamLabel.textContent = isBoss
      ? "BOSS"
      : isBrawl ? "混战球池" : (isSurvivalMode ? "幸存者" : isCoop ? "我方队伍" : "左队");
    rightTeamLabel.textContent = isBoss
      ? "挑战队"
      : (isHell ? "恶魔潮" : (isZombie ? "尸潮" : isCoop ? "敌方队伍" : "右队"));
    renderTeamSlots("left", leftTeamSlots);
    renderTeamSlots("right", rightTeamSlots);
    renderAdditionalTeams();
    if (isNvn && selection.getTeamIds().length > 2) {
      leftTeamLabel.textContent = "队伍 1";
      rightTeamLabel.textContent = "队伍 2";
    }
    rightTeamSlots.closest(".team-column").classList.toggle("hidden", isSurvivalMode || isBrawl || isRandomCoop);
    document.querySelector(".builder-vs").classList.toggle("hidden", isSurvivalMode || isBrawl || isRandomCoop || selection.getTeamIds().length > 2);
    bossCountControls.classList.toggle("hidden", !isBoss);
    teamCountControls.classList.toggle("hidden", custom || !(isNvn || isWheel || isBrawl || isCoop));
    teamCountControls.querySelector('[data-count-team="right"]').classList.toggle("hidden", isBrawl || isRandomCoop);
    teamCountControls.querySelector('[data-count-team="left"]').classList.toggle("hidden", false);
    coopOptions.classList.toggle("hidden", !isCoop);
    coopEnemyCountControls.classList.toggle("hidden", !isRandomCoop);
    coopRosterMode.querySelectorAll("[data-enemy-roster]").forEach((button) => {
      button.classList.toggle("active", button.dataset.enemyRoster === selection.enemyRosterMode);
      button.setAttribute("aria-pressed", String(button.dataset.enemyRoster === selection.enemyRosterMode));
    });
    challengerCount.value = `${selection.getSlots("right").length} / 6`;
    challengerCount.textContent = challengerCount.value;
    leftTeamCount.value = `${selection.getSlots("left").length}${Number.isFinite(selection.getTeamLimit("left").max) ? ` / ${selection.getTeamLimit("left").max}` : ""}`;
    leftTeamCount.textContent = leftTeamCount.value;
    rightTeamCount.value = `${selection.getSlots("right").length}${Number.isFinite(selection.getTeamLimit("right").max) ? ` / ${selection.getTeamLimit("right").max}` : ""}`;
    rightTeamCount.textContent = rightTeamCount.value;
    enemyCount.value = rightTeamCount.value;
    enemyCount.textContent = rightTeamCount.value;
    const active = selection.active;
    const activeId = selection.getSlots(active.teamId)[active.index];
    const query = ballSearch.value.trim().toLocaleLowerCase();
    let visibleCount = 0;
    ballGrid.querySelectorAll(".ball-card").forEach((card) => {
      const available = selection.canAssign(card.dataset.id, active.teamId);
      const matches = card.dataset.searchText.includes(query);
      card.classList.toggle("hidden", !available || !matches);
      if (available && matches) visibleCount += 1;
      card.classList.toggle("selected", available && card.dataset.id === activeId);
    });
    ballSearchStatus.textContent = query
      ? (visibleCount ? `找到 ${visibleCount} 个小球` : "没有匹配的小球，试试其他关键词")
      : "";
    setSelectionActionsDisabled(selectionTransitionInProgress);
    modeButtons.forEach((button) => {
      const incompatible = selection.physics !== "none" &&
        button.dataset.mode !== "tournament" && !isArenaPhysicsEligibleMode(button.dataset.mode);
      button.disabled = selectionTransitionInProgress || incompatible;
    });
    // 放在 setSelectionActionsDisabled 之后：那一轮会把 .selection-control 全部解锁，
    // 物理滑块要按"当前模式是否 200×200"重新落一次禁用状态。
    updateArenaPhysicsControl(physicsEligible);
    if (custom) document.getElementById("customArenaHeight").disabled = selectionTransitionInProgress || selection.arena.shape !== "rectangle";
    updateRigHpLimits();
    if (creatorRig) {
      const comparableTeams = battleSelection().getTeamIds().length === 2 && battleSelection().getSlots("left").length > 0 && battleSelection().getSlots("right").length > 0;
      rigDramaMin.disabled = selectionTransitionInProgress || !comparableTeams;
      document.querySelector('[data-rig-search="best"]').disabled = selectionTransitionInProgress || !comparableTeams;
      if (!comparableTeams) {
        rigSearchMode = "first";
        document.querySelectorAll("[data-rig-search]").forEach((node) => {
          const selected = node.dataset.rigSearch === "first";
          node.classList.toggle("active", selected);
          node.setAttribute("aria-pressed", String(selected));
        });
        document.getElementById("rigSearchModeHint").textContent = "此模式不使用双方曲线评分；血量、时长与胜方筛选仍可用。";
        rigDramaMin.value = "0";
        rigDramaRange.textContent = "此模式不适用";
      } else {
        rigDramaRange.textContent = Number(rigDramaMin.value) ? `≥ ${rigDramaMin.value} / 100` : "不限";
        document.getElementById("rigSearchModeHint").textContent = rigSearchMode === "best"
          ? "持续抽卡，保留符合条件的最高分前五名；点击停止后锁定种子。同分按种子编号排序。"
          : "达标筛选：找到五颗符合条件的种子后停止。";
      }
      updateRigFilterSummary();
    }
    // 做局：阵容一变，锁定时抽到的候选就对不上号了，整批作废并提示重抽。
    if (rigFarmRevision !== null && battleSelection().revision !== rigFarmRevision) {
      rigFarmRevision = null;
      clearRigCandidates();
      if (rigToggle.checked) setRigStatus("阵容已变化，请重新抽种子");
    }
    if (tournamentActive) {
      if (tournamentView) tournamentView.render();
      if (projectionChanged) restoreTournamentCandidate();
    }
    const preset = document.getElementById("customBattlePreset");
    if (preset) preset.disabled = tournamentActive || selectionTransitionInProgress;
    rigToggle.disabled = tournamentActive || selectionTransitionInProgress;
    if (tournamentActive && offlineRenderBusy) {
      screens.select.querySelectorAll("button, input, select").forEach(control => {
        if (control !== offlineRenderBtn) control.disabled = true;
      });
    }
  }

  function assignBall(id) {
    if (selectionTransitionInProgress) return;
    try { selection.assign(id); setSelectionError(""); }
    catch (error) { setSelectionError(error.message); }
    updateSelectionUi();
  }

  function setSelectionError(message) {
    const output = document.getElementById("selectionError");
    if (!output) return;
    output.textContent = message;
    output.classList.toggle("hidden", !message);
  }

  const nvnTeamControls = document.createElement("div");
  nvnTeamControls.id = "nvnTeamControls";
  nvnTeamControls.className = "nvn-team-controls";
  const addNvnTeam = document.createElement("button"); addNvnTeam.type = "button";
  addNvnTeam.className = "team-random-button selection-control"; addNvnTeam.textContent = "+ 添加队伍";
  addNvnTeam.addEventListener("click", () => { selection.addTeam(); updateSelectionUi(); });
  const teamHint = document.createElement("span"); teamHint.textContent = "同队协作，最后存活的队伍获胜";
  nvnTeamControls.append(addNvnTeam, teamHint);
  document.querySelector(".team-builder").before(nvnTeamControls);

  if (creatorRig) {
    const bossModeButton = modeButtons.find((button) => button.dataset.mode === "boss");
    if (bossModeButton) bossModeButton.classList.add("hidden");
    const controls = document.createElement("div");
    controls.id = "customBattleControls";
    controls.className = "custom-battle-controls";
    controls.innerHTML = '<label>预设<select id="customBattlePreset" class="selection-control"><option value="">自定义</option><option value="split">标准对战</option><option value="brawl">大混战 · 每球独立成队</option><option value="old-boss">旧 BOSS · HP×10</option></select></label>' +
      '<label>场地<select id="customArenaShape" class="selection-control"><option value="square">正方形</option><option value="rectangle">长方形</option><option value="circle">圆形</option></select></label>' +
      '<label>尺寸预设<select id="customArenaSizePreset" class="selection-control"><option value="">自定义尺寸</option><option value="200">200</option><option value="240">240</option><option value="300">300</option><option value="400">400</option><option value="600">600</option></select></label>' +
      '<label>宽 / 直径<input id="customArenaWidth" class="selection-control" type="number" min="1" step="any" value="200"></label>' +
      '<label>高<input id="customArenaHeight" class="selection-control" type="number" min="1" step="any" value="200"></label>' +
      '<label>出生<select id="customSpawnLayout" class="selection-control"><option value="split">左右分队</option><option value="surround">左队居中 / 右队包围</option></select></label>';
    document.querySelector(".team-builder").before(controls);
    controls.after(tournamentPanel);
    for (const id of ["customArenaWidth", "customArenaHeight"]) {
      attachNumberScrubber(document.getElementById(id), { step: 1 });
    }
    const error = document.createElement("p");
    error.id = "selectionError";
    error.className = "selection-error hidden";
    error.setAttribute("role", "alert");
    document.querySelector(".start-row").before(error);
    controls.addEventListener("change", (event) => {
      if (selectionTransitionInProgress) return;
      try {
        if (event.target.id === "customBattlePreset") {
          if (event.target.value) selection.applyPreset(event.target.value);
        } else if (event.target.id === "customSpawnLayout") {
          selection.setSpawnLayout(event.target.value);
        } else if (event.target.id === "customArenaSizePreset") {
          if (event.target.value) {
            const width = Number(event.target.value);
            selection.setArena({ width, height: selection.arena.shape === "rectangle" ? width * 0.625 : width });
          }
        } else if (event.target.id === "customArenaShape") {
          selection.setArena({ shape: event.target.value,
            width: event.target.value === "rectangle" ? 320 : 200, height: 200 });
        } else {
          selection.setArena({ shape: document.getElementById("customArenaShape").value,
            width: Number(document.getElementById("customArenaWidth").value),
            height: Number(document.getElementById("customArenaHeight").value) });
        }
        if (event.target.id !== "customBattlePreset") document.getElementById("customBattlePreset").value = "";
        if (event.target.id !== "customArenaSizePreset") document.getElementById("customArenaSizePreset").value = "";
        setSelectionError("");
      } catch (error) { setSelectionError(error.message); }
      updateSelectionUi();
    });
  }

  ballSearch.addEventListener("input", updateSelectionUi);
  ballSearch.addEventListener("search", updateSelectionUi);

  function buildBallCards() {
    ballRegistry.list().forEach((definition) => {
      const card = document.createElement("button");
      card.type = "button";
      card.className = "ball-card";
      card.classList.toggle("blank-selection-card", definition.blankSelectionCard === true);
      card.setAttribute("aria-label", definition.name);
      card.dataset.id = definition.id;
      card.dataset.searchText = [definition.name, definition.englishName, definition.id, definition.description]
        .join(" ").toLocaleLowerCase();
      card.dataset.rosterType = definition.rosterType;
      card.style.setProperty("--ball-color", definition.color);
      card.innerHTML = '<span class="ball-preview" aria-hidden="true"></span><span class="name"></span><span class="meta"></span>';
      card.querySelector(".name").textContent = definition.name;
      card.querySelector(".meta").append("HP " + definition.stats.maxHp, document.createElement("br"),
        "SPD " + definition.stats.speed, document.createElement("br"), definition.description);
      if (definition.hideSelectionPreview) card.querySelector(".ball-preview").style.visibility = "hidden";
      card.addEventListener("click", () => assignBall(definition.id));
      ballGrid.appendChild(card);
    });
    updateSelectionUi();
  }

  function showFatalError(label, error) {
    if (fatalError) return;
    fatalError = true;
    cancelAnimationFrame(animationFrameId);
    clearTimeout(backgroundFrameTimer);
    void battleRecorder.abort();
    setBattleActionsDisabled(true);
    for (const button of battleActionButtons) {
      button.classList.add("hidden");
    }
    battleState.textContent = label;
    battleState.style.color = "#ff3030";
    showScreen("battle");
    console.error(error);
  }

  function frame(now) {
    try {
      const elapsedSeconds = Math.max(0, (now - lastFrame) / 1000);
      lastFrame = now;
      if (screens.battle.classList.contains("active") && engine.game) {
        const finishComplete = engine.allLoserFadesComplete();
        const shouldAnimate = engine.game.state === "running" || (
          engine.game.state === "ended" && !finishComplete
        );
        if (shouldAnimate && !battlePaused && !hostPaused) {
          // Repeat bounded simulation slices, never enlarge physics steps or bypass time control.
          for (let pass = 0; pass < playbackRate; pass += 1) {
            if (orbSession) {
              orbSession.advance(elapsedSeconds);
            } else {
              advanceSimulation(engine, elapsedSeconds);
            }
          }
          updateBattleUi();
          renderer.draw();
        }
        // Keep supplying video frames while holding the finished battlefield.
        // Stopping the simulation must not also truncate the captured tail.
        let capturedFrame = false;
        if (battleRecorder.session && (shouldAnimate || engine.game.state === "ended") && !battlePaused && !hostPaused) {
          capturedFrame = battleRecorder.captureFrame(now);
        }
        if (engine.game.state === "ended" && !battlePaused && !hostPaused && capturedFrame) {
          battleRecorder.update(
            engine.game.state,
            performance.now(),
            finishComplete
          );
        }
      }
      scheduleFrame();
    } catch (error) {
      showFatalError("对战运行失败", error);
    }
  }

  document.getElementById("menuStartBtn").addEventListener("click", () => {
    showScreen("select");
  });

  modeButtons.forEach((button) => {
    button.classList.add("selection-control");
    button.addEventListener("click", () => {
      if (selectionTransitionInProgress) return;
      if (selection.physics !== "none" &&
          button.dataset.mode !== "tournament" && !isArenaPhysicsEligibleMode(button.dataset.mode)) return;
      if (button.dataset.mode === "tournament") { enterTournament(); return; }
      if (tournamentActive) {
        cancelTournamentSearch();
        tournamentActive = false;
        selection = ordinarySelection;
        clearRigOutcome();
      }
      selection.setMode(button.dataset.mode);
      updateSelectionUi();
    });
  });

  if (mobileArenaSize) mobileArenaSize.addEventListener("change", () => {
    if (mobileArenaSize.disabled || selectionTransitionInProgress) return;
    ordinarySelection.setArenaSizePreset(Number(mobileArenaSize.value));
    updateSelectionUi();
  });

  arenaPhysicsButtons.forEach((button) => {
    button.classList.add("selection-control");
    button.addEventListener("click", () => {
      if (selectionTransitionInProgress) return;
      try {
        selection.setPhysics(button.dataset.physics);
      } catch (_error) {
        // 当前场地不支持这一档：保持原档，刷新一下让 UI 回到真实状态。
      }
      updateSelectionUi();
    });
  });
  arenaPhysicsSlider.addEventListener("keydown", (event) => {
    const direction = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
    if (!direction && event.key !== "Home" && event.key !== "End") return;
    const available = arenaPhysicsButtons.filter((button) => !button.disabled);
    if (!available.length) return;
    event.preventDefault();
    const current = available.indexOf(document.activeElement);
    const index = event.key === "Home" ? 0 : event.key === "End" ? available.length - 1
      : (current + direction + available.length) % available.length;
    available[index].click();
    available[index].focus();
  });

  removeChallengerBtn.classList.add("selection-control");
  addChallengerBtn.classList.add("selection-control");
  removeChallengerBtn.addEventListener("click", () => {
    if (selectionTransitionInProgress) return;
    selection.removeChallenger();
    updateSelectionUi();
  });
  addChallengerBtn.addEventListener("click", () => {
    if (selectionTransitionInProgress) return;
    selection.addChallenger();
    updateSelectionUi();
  });

  function changeTeamSize(teamId, delta) {
    if (selectionTransitionInProgress) return;
    const size = selection.getSlots(teamId).length;
    try {
      selection.setTeamSize(teamId, size + delta);
      updateSelectionUi();
    } catch (_error) {
      // The model owns the mode-specific limits; a disabled control should be
      // the normal path, while this keeps touch races harmless.
    }
  }

  removeLeftTeamBtn.addEventListener("click", () => changeTeamSize("left", -1));
  addLeftTeamBtn.addEventListener("click", () => changeTeamSize("left", 1));
  removeRightTeamBtn.addEventListener("click", () => changeTeamSize("right", -1));
  addRightTeamBtn.addEventListener("click", () => changeTeamSize("right", 1));
  removeEnemyCountBtn.addEventListener("click", () => changeTeamSize("right", -1));
  addEnemyCountBtn.addEventListener("click", () => changeTeamSize("right", 1));

  // 随机键：整队重抽。不改动队伍人数，只把该队现有槽位全部换成随机球，
  // 所以连点就是不断换一批；想上更多人先用 +/- 调整槽位数。
  function randomizeTeam(teamId) {
    if (selectionTransitionInProgress) return;
    try {
      selection.randomizeTeam(teamId);
      updateSelectionUi();
    } catch (_error) {
      // 该队在当前模式下没有可抽的池（例如纯 BOSS 槽位配普通球）时静默保持原样。
    }
  }

  if (randomLeftTeamBtn) {
    randomLeftTeamBtn.addEventListener("click", () => randomizeTeam("left"));
  }
  if (randomRightTeamBtn) {
    randomRightTeamBtn.addEventListener("click", () => randomizeTeam("right"));
  }
  coopRosterMode.querySelectorAll("[data-enemy-roster]").forEach((button) => {
    button.addEventListener("click", () => {
      if (selectionTransitionInProgress) return;
      selection.setEnemyRosterMode(button.dataset.enemyRoster);
      updateSelectionUi();
    });
  });

  if (creatorRig && recordingBridge && typeof recordingBridge.renderBattle === "function" && offlineRenderBtn) {
    offlineRenderBtn.classList.remove("hidden");
    offlineRenderOptions.classList.remove("hidden");
    attachNumberScrubber(offlineRenderMaxSeconds, { step: 1 });
    const unsubscribe = recordingBridge.onRenderProgress((progress) => {
      if (!offlineRenderBusy) return;
      if (progress.tournament) {
        offlineRenderStatus.textContent = `锦标赛 · ${progress.matchIndex == null ? "" : `第 ${progress.matchIndex + 1} / 3 场 · `}${Math.round((progress.overallProgress || 0) * 100)}% · ${progress.stage || "渲染中"}`;
        return;
      }
      const stage = { preparing: "准备渲染", rendering: "渲染中", audio: "合成音频", muxing: "封装视频" }[progress.stage];
      const encoder = progress.encoder === "h264_nvenc" ? "NVIDIA NVENC" : progress.encoder ? "CPU x264" : "检测编码器";
      offlineRenderStatus.textContent = `${stage} · ${progress.seconds.toFixed(1)} 秒 · ${progress.frames} 帧 · ${encoder}` +
        (progress.renderFps > 0 ? ` · 制作 ${progress.renderFps.toFixed(1)} 帧/秒` : "") +
        (progress.fallbackReason ? " · 硬件编码不可用，已回退 CPU" : "") +
        (progress.gpuRenderer ? ` · 绘制：${progress.gpuRenderer}` : "");
      offlineRenderStatus.title = progress.fallbackReason || "";
    });
    globalThis.addEventListener("pagehide", unsubscribe, { once: true });
    offlineRenderBtn.addEventListener("click", async () => {
      if (offlineRenderBusy) {
        offlineRenderBtn.disabled = true;
        try { await recordingBridge.cancelRender(); }
        catch (error) { offlineRenderStatus.textContent = error.message; offlineRenderBtn.disabled = false; }
        return;
      }
      if (fatalError || transitionInProgress || selectionTransitionInProgress || !battleSelection().isComplete()) return;
      if (tournamentActive && !tournamentController.ready()) return;
      if (!offlineRenderMaxSeconds.reportValidity()) return;
      const tournamentControls = tournamentActive
        ? Array.from(screens.select.querySelectorAll("button, input, select"), control => [control, control.disabled]) : [];
      selectionTransitionInProgress = true;
      setSelectionActionsDisabled(true);
      const revision = battleSelection().revision;
      let releasedSelection = false;
      offlineRenderStatus.classList.remove("hidden");
      offlineRenderStatus.textContent = "准备渲染";
      try {
        const battleConfig = battleSelection().snapshot();
        let seed = lockedRigSeed();
        if (!tournamentActive && !Number.isFinite(seed) && battleIncludesOrb(battleConfig)) {
          setOrbFarmBusy(true);
          const farmed = await farmOrbSeed(battleConfig);
          seed = farmed && farmed.found ? farmed.seed : randomOrbSeed();
        }
        if (battleSelection().revision !== revision || fatalError || transitionInProgress) return;
        const options = {
          battleConfig, seed: Number.isFinite(seed) ? seed : null,
          watermarkFormat: battleRecorder.watermarkFormat,
          cameraIntensity: renderer.cameraIntensity,
          fps: Number(offlineRenderFps.value), maxSeconds: Number(offlineRenderMaxSeconds.value),
          acceleration: offlineRenderAcceleration.value
        };
        offlineRenderBusy = true;
        offlineRenderBtn.textContent = "取消渲染";
        offlineRenderFps.disabled = true;
        offlineRenderAcceleration.disabled = true;
        offlineRenderMaxSeconds.disabled = true;
        if (cameraIntensityInput) cameraIntensityInput.disabled = true;
        selectionTransitionInProgress = false;
        setOrbFarmBusy(false);
        updateSelectionUi();
        releasedSelection = true;
        const result = tournamentActive
          ? await recordingBridge.renderTournament({
              players: tournamentController.players(), matches: tournamentController.renderPlan(),
              fps: options.fps, maxSeconds: options.maxSeconds, watermarkFormat: options.watermarkFormat,
              cameraIntensity: options.cameraIntensity,
              acceleration: options.acceleration,
              battleOptions: { arena: selection.arena, spawnLayout: selection.getSpawnLayout(),
                bounce: selection.physics === "bounce", gyro: selection.physics === "gyro" }
            })
          : await recordingBridge.renderBattle(options);
        offlineRenderStatus.textContent = result.status === "CANCELLED" ? "已取消渲染"
          : result.tournament ? `锦标赛渲染完成 · ${result.frameCount} 帧 · ${result.savedPath}`
          : `${result.timedOut ? "已达时长上限" : "渲染完成"} · ${result.recordingPerformance.frameCount} 帧 · ${options.fps} FPS · ${result.recordingPerformance.encoder === "h264_nvenc" ? "NVIDIA NVENC" : "CPU x264"} · ${result.savedPath}`;
      } catch (error) {
        offlineRenderStatus.textContent = `渲染失败：${error.message || error}`;
      } finally {
        offlineRenderBusy = false;
        tournamentControls.forEach(([control, disabled]) => { control.disabled = disabled; });
        if (!releasedSelection) {
          selectionTransitionInProgress = false;
          setOrbFarmBusy(false);
        }
        offlineRenderBtn.textContent = "渲染";
        offlineRenderFps.disabled = false;
        offlineRenderAcceleration.disabled = false;
        offlineRenderMaxSeconds.disabled = false;
        if (cameraIntensityInput) cameraIntensityInput.disabled = false;
        if (!fatalError) updateSelectionUi();
      }
    });
  }

  selectStartBtn.addEventListener("click", async () => {
    if (
      fatalError || transitionInProgress || selectionTransitionInProgress ||
      (tournamentActive && offlineRenderBusy) || !battleSelection().isComplete()
    ) return;
    selectionTransitionInProgress = true;
    const selectionRevision = battleSelection().revision;
    try {
      const battleConfig = battleSelection().snapshot();
      setSelectionActionsDisabled(true);
      const recordRequested = recordOnStart && recordOnStart.checked;
      // Toy does not record battles. Audio decoding may fail or stall in older WebKit.
    void battleAudio.preloadSamples().catch(() => {});
      const recordingPrepared = recordRequested && await prepareRecordingWithRetry();
      if (
        battleSelection().revision !== selectionRevision || transitionInProgress || fatalError
      ) return;
      battlePaused = false;
      disposeOrbSession();
      // 做局优先于 ORB 抽卡：做局种子已锁定时直接按它建局，不再抽卡。
      const riggedSeed = lockedRigSeed();
      const orbBattle = !Number.isFinite(riggedSeed) && battleIncludesOrb(battleConfig);
      let orbSeed = null;
      if (orbBattle) {
        setOrbFarmBusy(true);
        const farmed = await farmOrbSeed(battleConfig);
        if (
          battleSelection().revision !== selectionRevision || transitionInProgress || fatalError
        ) return;
        orbSeed = farmed && farmed.found ? farmed.seed : randomOrbSeed();
      }
      lastRigSeed = Number.isFinite(riggedSeed) ? riggedSeed : null;
      // ORB 在场：同一条种子流 + 定步长，保证抽到的种子在实战里兑现。
      createBattleWithSeed(battleConfig, Number.isFinite(riggedSeed)
        ? riggedSeed
        : (orbBattle ? orbSeed : null));
      recordCurrentBattle = recordingPrepared;
      renderer.targetPixelSize = 900;
      renderer.configureCanvas();
      updateArenaPresentation();
      updateBattleUi();
      renderer.draw();
      showScreen("battle");
    } catch (error) {
      await battleRecorder.abort();
      setSelectionError(error.message || "无法创建对战，请调整场地或阵容");
      showScreen("select");
    } finally {
      selectionTransitionInProgress = false;
      if (!fatalError) updateSelectionUi();
    }
  });

  function playBattleStartCue() {
    battleAudio.playEvent({ type: "start" });
  }

  fightStartBtn.addEventListener("click", () => {
    if (transitionInProgress || fatalError) return;
    battlePaused = false;
    if (beginFightSeeded()) {
      if (recordCurrentBattle) battleRecorder.start(engine.game);
      playBattleStartCue();
    }
    updateBattleUi();
  });

  restartBtn.addEventListener("click", () => {
    void runAfterRecordingAbort(() => {
      battlePaused = false;
      // 做局：锁定的种子重开时原样复用，不再抽卡。
      if (repliableRigSeed() !== null) {
        restartFightWithSeed(lastRigSeed, false);
        return;
      }
      // ORB 在场：重开也要重新抽卡（每局换一颗新种子）。
      if (lastBattleConfig && battleIncludesOrb(lastBattleConfig)) {
        prepareOrbBattle(lastBattleConfig, (seed) => restartFightWithSeed(seed, false));
        return;
      }
      restartFightWithSeed(null, false);
    });
  });

  backBtn.addEventListener("click", () => {
    void runAfterRecordingAbort(() => {
      battlePaused = false;
      cancelOrbPreparation();
      disposeOrbSession();
      setOrbFarmStatus("");
      updateSelectionUi();
      showScreen("select");
    });
  });

  if (mobilePauseBtn) {
    mobilePauseBtn.addEventListener("click", () => {
      if (
        transitionInProgress || fatalError ||
        !screens.battle.classList.contains("active") ||
        !engine.game || engine.game.state !== "running"
      ) return;
      setBattlePaused(!battlePaused);
    });
  }

  if (mobileRestartBtn) {
    mobileRestartBtn.addEventListener("click", () => {
      if (transitionInProgress || fatalError || !engine.game) return;
      setBattlePaused(true);
      void runAfterRecordingAbort(() => {
        battlePaused = false;
        // 做局：锁定的种子重开时原样复用（手机端重开同样直接开跑）。
        if (repliableRigSeed() !== null) {
          restartFightWithSeed(lastRigSeed, true);
          return;
        }
        if (lastBattleConfig && battleIncludesOrb(lastBattleConfig)) {
          prepareOrbBattle(lastBattleConfig, (seed) => restartFightWithSeed(seed, true));
          return;
        }
        disposeOrbSession();
        engine.restartFight();
        updateArenaPresentation();
        renderer.configureCanvas();
        const started = engine.beginFight();
        updateBattleUi();
        renderer.draw();
        if (started) {
          if (recordCurrentBattle) battleRecorder.start(engine.game);
          playBattleStartCue();
        }
      });
    });
  }

  if (mobileExitBtn) {
    mobileExitBtn.addEventListener("click", () => {
      if (fatalError) return;
      if (externalBattleController && externalBattleController.handleExit &&
          externalBattleController.handleExit()) {
        return;
      }
      if (transitionInProgress || !engine.game) return;
      setBattlePaused(true);
      void runAfterRecordingAbort(() => {
        battlePaused = false;
        hostAutoPausedBattle = false;
        updateSelectionUi();
        showScreen("select");
      });
    });
  }

  if (mobileJudgeBtn) {
    mobileJudgeBtn.addEventListener("click", () => {
      if (
        transitionInProgress || fatalError ||
        !screens.battle.classList.contains("active") ||
        !engine.game || engine.game.state !== "running" ||
        judgmentLockSeconds() > 0
      ) return;
      // 直接判定不走 recordingAbort：结算本身就是这场对局的正常结束，
      // 录制应像自然分出胜负一样收尾。
      const winnerTeamId = engine.resolveByHp();
      if (!winnerTeamId) return;
      updateBattleUi();
      renderer.draw();
    });
  }

  // A battle host facade lets out-of-app mode shells (the mobile tournament)
  // drive complete battles through the same engine/renderer/recorder wiring
  // this file owns, without reaching into its internals.
  let externalBattleController = null;

  function setExternalBattleController(controller) {
    if (controller !== null && (typeof controller !== "object" ||
        typeof controller.handleBack !== "function" ||
        typeof controller.handleExit !== "function")) {
      throw new TypeError("External battle controller requires handleBack and handleExit");
    }
    externalBattleController = controller;
  }

  function runHostBattle(config) {
    renderer.configureCanvas();
    updateArenaPresentation();
    updateBattleUi();
    renderer.draw();
    showScreen("battle");
    const began = beginFightSeeded();
    if (began) playBattleStartCue();
    updateBattleUi();
    return began;
  }

  function startBattleOnHost(config) {
    recordCurrentBattle = false;
    battlePaused = false;
    hostAutoPausedBattle = false;
    // 做局优先于 ORB 抽卡：做局种子已锁定时直接按它建局（种子同样必须在
    // createBattle 之前装上），跳过抽卡。这里用外部壳给的 config——它才是
    // 这一场要打的对阵，做局只负责换掉种子。
    const hostRigSeed = repliableRigSeed();
    if (hostRigSeed !== null) {
      createBattleWithSeed(config, hostRigSeed);
      return runHostBattle(config);
    }
    // 锦标赛 / 移动端：ORB 在场时先抽卡（种子必须在 createBattle 之前装上），
    // 抽完再建局开打；对外仍然同步返回 true，由 battleHost 的轮询等它开跑。
    if (battleIncludesOrb(config)) {
      prepareOrbBattle(config, (seed) => {
        createBattleWithSeed(config, seed);
        runHostBattle(config);
      });
      return true;
    }
    createBattleWithSeed(config, null);
    return runHostBattle(config);
  }

  const battleHost = Object.freeze({
    applyToySettings(simple, sound) {
      const mode = simple ? "1v1" : "nvn";
      if (ordinarySelection.mode !== mode) {
        ordinarySelection.setMode(mode);
        updateSelectionUi();
      }
      battleAudio.toyMuted = !sound;
      if (battleAudio.master) battleAudio.master.gain.value = sound ? 1 : 0;
    },
    getPlaybackRate() { return playbackRate; },
    setPlaybackRate(rate) {
      if (![1, 2, 4].includes(rate)) throw new RangeError("Playback rate must be 1, 2 or 4");
      if (fatalError || transitionInProgress) return false;
      playbackRate = rate;
      lastFrame = performance.now();
      return true;
    },
    finishArenaDuel(winnerId) {
      const game = engine.game;
      if (game.state !== "running") return;
      const winner = game.teams.find(team => team.id === winnerId) || null;
      engine.endBattle(winner, winner && game.teams.find(team => team !== winner));
      for (const ball of game.balls) {
        if ((!winner || ball.teamId !== winner.id) && ball.diedAt === null) {
          ball.deathNotified = true;
          ball.diedAt = game.time;
        }
      }
      updateBattleUi();
      renderer.draw();
    },
    getArenaDuelStatus() {
      const game = engine.game;
      return {state: game.state, time: game.time, winner: game.winnerTeam && game.winnerTeam.id,
        ratios: game.teams.map(team => engine.teamHpScore(team).ratio)};
    },
    startBattle(config) {
      if (fatalError || transitionInProgress || !config) return false;
      return startBattleOnHost(config);
    },
    restartBattle() {
      if (fatalError || transitionInProgress || !engine.game) return false;
      battlePaused = false;
      // 做局：锁定的种子重赛时原样复用。
      if (repliableRigSeed() !== null) {
        return restartFightWithSeed(lastRigSeed, true);
      }
      // 锦标赛重赛：ORB 同样要重新抽卡，抽完再定步长重开。
      if (lastBattleConfig && battleIncludesOrb(lastBattleConfig)) {
        prepareOrbBattle(lastBattleConfig, (seed) => restartFightWithSeed(seed, true));
        return true;
      }
      return restartFightWithSeed(null, true);
    },
    showBattle() {
      if (fatalError || !engine.game) return false;
      showScreen("battle");
      updateBattleUi();
      renderer.draw();
      return true;
    },
    showMenu() {
      if (fatalError) return false;
      showScreen("menu");
      return true;
    },
    showSelect() {
      if (fatalError) return false;
      updateSelectionUi();
      showScreen("select");
      return true;
    },
    getBattleStatus() {
      // ORB 抽卡期间还没建这一局：此时 engine.game 仍是上一场（多半是已结束
      // 的对局），必须按"尚未开赛"上报，否则外部壳（锦标赛）会把上一场的
      // 胜负当成本场结果、直接跳过正式对决。
      if (!engine.game || orbPreparation) {
        return { state: null, winnerTeamId: null, winnerBallId: null, winnerBallName: null, fadesComplete: false };
      }
      const winnerTeam = engine.game.winnerTeam;
      const winnerBall = winnerTeam && winnerTeam.balls.length === 1
        ? winnerTeam.balls[0]
        : null;
      return {
        state: engine.game.state,
        winnerTeamId: winnerTeam ? winnerTeam.id : null,
        winnerBallId: winnerBall ? winnerBall.id : null,
        winnerBallName: winnerBall ? winnerBall.name : null,
        fadesComplete: engine.allLoserFadesComplete()
      };
    },
    // 直接判定：双方迟迟分不出胜负时按剩余血量百分比判输赢。返回被判定为胜者的
    // 队伍 id，没有可判的对局时返回 null。
    resolveByHp() {
      if (fatalError || !engine.game || engine.game.state !== "running") return null;
      const result = engine.resolveByHp();
      if (!result) return null;
      // updateBattleUi 会在 running → ended 的跳变里补上胜利音效。
      updateBattleUi();
      renderer.draw();
      return result.winnerTeamId;
    },
    setControlsDisabled(disabled) {
      setBattleActionsDisabled(Boolean(disabled));
    },
    setExternalBattleController
  });
  globalThis.BallBattle.battleHost = battleHost;

  globalThis.BallBattle.handleMobileBack = handleMobileBack;
  globalThis.BallBattle.handleMobileHostPause = handleMobileHostPause;
  document.addEventListener("visibilitychange", () => {
    // Electron keeps rendering in the background; only web/mobile hosts auto-pause.
    if (globalThis.recordingBridge) return;
    handleMobileHostPause(document.visibilityState === "hidden");
  });

  try {
    buildBallCards();
    engine.createBattle(battleSelection().snapshot());
    renderer.configureCanvas();
    updateArenaPresentation();
    updateBattleUi();
    renderer.draw();
    scheduleFrame();
  } catch (error) {
    showFatalError("游戏加载失败", error);
  }
})();
