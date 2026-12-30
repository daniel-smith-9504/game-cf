/* ============================================================================
 * 雷达暗影：1980→2026  |  js/main.js  (v2.0)
 * Dual-Device (PC + Mobile Bilibili WebView) Controller:
 * - Always-Visible 4-Unit Hardware Keycap Deck (Zero hidden "切换单位" hunting!)
 * - 1-Tap Direct Map Targeting + Optional Instant Launch ("一点即飞") + Generous Touch Snap
 * - Prominent Main-Screen AI Command & Cheat Bar:
 *     Free AI Map Beacon ("AI 引导") + 1 Free AI Trial Strike ("AI 一键出击")
 *     + Fan Perk Full Auto-Pilot ("AI 托管") + Sandbox Cheat Mode ("演习外挂")
 * - Spotlight Guided 3-Step Onboarding (Explains WHY + Restored Pulse Highlights)
 * - Difficulty Tiers: 科普轻松 (Default) vs 硬核对抗
 * - 60fps-Lean DOM Sync + Cached Route Eval + Legacy WebView Safe
 * ============================================================================ */
(function () {
  'use strict';

  var HexGrid = window.HexGrid;
  var ScenariosData = window.ScenariosData;
  var SoundFX = window.SoundFX;
  var RadarShadowEngine = window.RadarShadowEngine;
  var HexRenderer = window.HexRenderer;
  var SpectrumRenderer = window.SpectrumRenderer;
  var DossierExporter = window.DossierExporter;
  var TitleDioramaRenderer = window.TitleDioramaRenderer;
  var MiniRadarScopeRenderer = window.MiniRadarScopeRenderer;
  var AnalogDialRenderer = window.AnalogDialRenderer;
  var SevenSegClockRenderer = window.SevenSegClockRenderer;
  var ToyBridge = window.ToyBridge || null;

  if (ToyBridge && ToyBridge.isMobilePreview()) {
    document.documentElement.classList.add('toy-mobile-preview');
  }

  var CONCISE_MISSION = {
    eraTutorial: '3步教学：卫星破雾 → 贴山影拔雷达 → 关雷达躲导弹反杀基地！',
    era1980: '1980 单通道脉冲（无卫星）：直点东岸派侦察找基地，隐身机贴山影降维打击！',
    era2008: '2008 相控阵（限1次卫星）：卫星快扫东岸，贴山影渗透，反辐射来袭时拉闸关雷达！',
    era2026: '2026 数字米波天网（限2次卫星）：诱饵吸火力 + 拆掉 2 座雷达破联锁，再斩基地！'
  };

  var SLOW_MO_SCALE = 0.22;

  function $(id) {
    return document.getElementById(id);
  }

  var dom = {
    titleOverlay: $('title-overlay'),
    titleDioramaCanvas: $('title-diorama-canvas'),
    titleRadarScope: $('title-radar-scope'),
    btnStartTutorial: $('btn-start-tutorial'),
    titleCampaigns: $('title-campaign-list'),
    btnDiffCasual: $('btn-diff-casual'),
    btnDiffHardcore: $('btn-diff-hardcore'),
    btnPerkTitle: $('btn-perk-title'),
    titleAssistAction: $('title-assist-action'),

    battleUi: $('battle-ui'),
    battleMap: $('battle-map'),
    battleMenu: $('battle-menu'),
    battleDiagnostics: $('battle-diagnostics'),
    battleTape: $('battle-tape'),
    statusMain: $('battle-status-main'),
    statusDetail: $('battle-status-detail'),
    hdrEraYear: $('hdr-era-year'),
    hdrEraBadge: $('hdr-era-badge'),
    battleEraPicker: $('battle-era-picker'),
    hdrTimer: $('hdr-timer'),
    clock7SegCanvas: $('clock-7seg-canvas'),
    hdrPlayerHqBar: $('hdr-player-hq-bar'),
    hdrPlayerHqHp: $('hdr-player-hq-hp'),
    hdrEnemyHqBar: $('hdr-enemy-hq-bar'),
    hdrEnemyHqHp: $('hdr-enemy-hq-hp'),
    btnArchiveOpen: $('btn-archive-open'),
    btnDifficultyToggle: $('btn-difficulty-toggle'),
    difficultyLabel: $('difficulty-label'),
    btnRedeploy: $('btn-redeploy'),
    btnBgm: $('btn-bgm'),
    bgmLabel: $('bgm-label'),
    btnRestart: $('btn-restart'),
    btnMute: $('btn-mute'),
    muteLabel: $('mute-label'),
    btnHelpOpen: $('btn-help-open'),
    btnBackTitle: $('btn-back-title'),

    canvas: $('hex-canvas'),

    btnMenuAiHint: $('btn-menu-ai-hint'),
    menuAiHintLabel: $('menu-ai-hint-label'),
    instantLaunchLabel: $('instant-launch-label'),

    advisorBar: $('advisor-bar'),
    advisorBadge: $('advisor-badge'),
    advisorText: $('advisor-text'),
    btnAdvisorApply: $('btn-advisor-apply'),
    advisorApplyLabel: $('advisor-apply-label'),
    btnAutoEmcon: $('btn-auto-emcon'),
    autoEmconLabel: $('auto-emcon-label'),
    btnMenuAutopilot: $('btn-menu-autopilot'),
    menuAutopilotLabel: $('menu-autopilot-label'),
    btnMenuCheat: $('btn-menu-cheat'),
    menuCheatLabel: $('menu-cheat-label'),
    btnPause: $('btn-pause'),
    pauseLabel: $('pause-label'),

    missionBanner: $('mission-banner'),
    missionBannerText: $('mission-banner-text'),

    tutorialCard: $('tutorial-card'),
    tutStepBadge: $('tut-step-badge'),
    tutText: $('tut-text'),
    btnTutSkip: $('btn-tut-skip'),

    routeHud: $('route-hud'),
    routeUnitIcon: $('route-unit-icon'),
    routeHudCard: $('route-hud-card'),
    routeHudCost: $('route-hud-cost'),
    routeLaunchLabel: $('route-launch-label'),
    btnRouteLaunch: $('btn-route-launch'),
    btnRouteUndo: $('btn-route-undo'),
    btnRouteCancel: $('btn-route-cancel'),

    unitStandby: $('unit-standby'),
    unitPicker: $('unit-picker'),
    btnHeroAction: $('btn-hero-action'),
    heroActionLabel: $('hero-action-label'),
    btnHwAutopilot: $('btn-hw-autopilot'),
    hwAutopilotLabel: $('hw-autopilot-label'),
    btnHwCheat: $('btn-hw-cheat'),
    hwCheatLabel: $('hw-cheat-label'),
    btnInstantLaunch: $('btn-instant-launch'),

    replayBar: $('replay-bar'),
    btnReplayPlay: $('btn-replay-play'),
    replaySlider: $('replay-slider'),
    replayTimeLabel: $('replay-time-label'),
    btnShowDebrief: $('btn-show-debrief'),
    btnReplayHome: $('btn-replay-home'),

    dialAp: $('dial-ap-mobile'),
    apValue: $('ap-value-mobile'),
    btnEmconMobile: $('btn-emcon-mobile'),

    elintValueDesktop: $('elint-value-desktop'),
    satCost: $('sat-cost'),
    satRole: $('sat-role'),

    cards: {
      recon: $('card-recon'),
      stealth: $('card-stealth'),
      decoy: $('card-decoy'),
      satellite: $('card-satellite')
    },
    cds: {
      recon: $('cd-recon'),
      stealth: $('cd-stealth'),
      decoy: $('cd-decoy'),
      satellite: $('cd-satellite')
    },

    multistaticPill: $('multistatic-pill'),
    radarNetTech: $('radar-net-tech'),
    radarStationList: $('radar-station-list'),

    spectrumPill: $('spectrum-pill'),
    spectrumCanvas: $('spectrum-canvas'),

    hoverHexInfo: $('hover-hex-info'),
    combatLog: $('combat-log'),
    btnEndReview: $('btn-end-review'),

    eraBriefModal: $('era-brief-modal'),
    eraBriefYear: $('era-brief-year'),
    eraBriefTitle: $('era-brief-title'),
    eraBriefTag: $('era-brief-tag'),
    ebRegime: $('eb-regime'),
    ebWhy: $('eb-why'),
    ebTactic: $('eb-tactic'),
    ebOverview: $('eb-overview'),
    ebOverviewText: $('eb-overview-text'),
    btnEraBriefStart: $('btn-era-brief-start'),

    debriefModal: $('debrief-modal'),
    debriefNotes: $('debrief-notes'),
    debriefOutcomeBadge: $('debrief-outcome-badge'),
    debriefTitle: $('debrief-title'),
    debriefRank: $('debrief-rank'),
    debriefMedal: $('debrief-medal'),
    debriefDuration: $('debrief-duration'),
    debriefShadow: $('debrief-shadow'),
    debriefRadars: $('debrief-radars'),
    debriefSaturations: $('debrief-saturations'),
    debriefEmcon: $('debrief-emcon'),
    debriefHqHp: $('debrief-hqhp'),
    debriefQuote: $('debrief-quote'),
    debriefHistoryNote: $('debrief-history-note'),
    tutGradBar: $('tut-grad-bar'),
    btnPerkDebrief: $('btn-perk-debrief'),
    perkDebriefPill: $('perk-debrief-pill'),
    exportToast: $('export-toast'),
    btnExportPng: $('btn-export-png'),
    btnPeekMap: $('btn-peek-map'),
    btnNextEra: $('btn-next-era'),
    btnReplayAgain: $('btn-replay-again'),
    btnDebriefHome: $('btn-debrief-home'),

    helpModal: $('help-modal'),
    btnHelpClose: $('btn-help-close'),

    perkModal: $('perk-modal'),
    perkModalTitle: $('perk-modal-title'),
    perkModalStatusPill: $('perk-modal-status-pill'),
    btnPerkClose: $('btn-perk-close'),
    perkFollowRow: $('perk-follow-row'),
    perkFollowState: $('perk-follow-state'),
    perkFeedback: $('perk-feedback'),
    perkToyActions: $('perk-toy-actions'),
    btnPerkVideo: $('btn-perk-video'),
    btnPerkVerify: $('btn-perk-verify'),
    perkUnlockedBar: $('perk-unlocked-bar'),
    btnPerkContinue: $('btn-perk-continue')
  };

  var titleMusicScenario = 'era1980';
  var inTitleScreen = true;
  var lastLogFingerprint = '';
  var lastRadarListTime = 0;
  var battleNotice = null;
  var lastAdvisorEvalMs = 0;
  var currentAdvice = null;
  var pendingPerkIntent = null;
  var freeAiTrialLeft = 1;
  var hoverNetCacheKey = '';
  var hoverNetCache = null;

  var uiState = {
    selectedCardId: null,
    hoverControl: null,
    waypoints: [],
    satPreviewCol: null,
    hoverHex: null,
    previewPath: [],
    previewEval: null,
    routeRisk: '',
    instantLaunch: false,
    aiHintEnabled: true,
    currentAdvice: null,
    paused: false,
    eraBriefOpen: false,
    perkModalOpen: false,
    slowMoActive: false,
    simTimeScale: 1.0,
    replayFrameIndex: null,
    replayPlaying: false,
    replayAccum: 0
  };

  var pointerState = {
    pointerId: null,
    isTouch: false,
    originalWaypoints: null,
    startHex: null,
    lastDragHex: null
  };

  var engine = new RadarShadowEngine({
    scenarioId: 'eraTutorial',
    difficultyMode: 'casual',
    seed: Date.now(),
    onEvent: handleEngineEvent
  });

  var referenceSkin = new window.ReferenceConsoleSkin(dom.battleUi);
  var renderer = new HexRenderer(dom.canvas);
  var spectrumRenderer = new SpectrumRenderer(dom.spectrumCanvas);
  var titleDiorama = TitleDioramaRenderer ? new TitleDioramaRenderer(dom.titleDioramaCanvas) : null;
  var miniScope = MiniRadarScopeRenderer ? new MiniRadarScopeRenderer(dom.titleRadarScope) : null;
  var clock7Seg = SevenSegClockRenderer ? new SevenSegClockRenderer(dom.clock7SegCanvas) : null;
  var dialAp = AnalogDialRenderer ? new AnalogDialRenderer(dom.dialAp, {
    label: 'AP', min: 0, max: 10, initial: 9, defaultSize: 90, halfFace: true
  }) : null;

  function resizeAllRenderers() {
    referenceSkin.layout();
    renderer.resize();
    if (dom.battleMenu.open && dom.battleDiagnostics.open) spectrumRenderer.resize();
    if (titleDiorama) {
      titleDiorama.resize();
      titleDiorama.render(0);
    }
    if (inTitleScreen && miniScope) miniScope.resize();
    if (clock7Seg) clock7Seg.resize();
    if (dialAp) dialAp.resize();
  }

  function applyToySafeArea(insets) {
    var style = document.documentElement.style;
    var changed = false;
    ['top', 'right', 'bottom', 'left'].forEach(function (side) {
      var prop = '--toy-safe-' + side;
      var value = insets[side] + 'px';
      if (style.getPropertyValue(prop) === value) return;
      style.setProperty(prop, value);
      changed = true;
    });
    if (changed) resizeAllRenderers();
  }

  function sameText(element, value) {
    if (element && element.textContent !== value) element.textContent = value;
  }

  function showBattleNotice(message, durationSec) {
    battleNotice = { text: message, until: engine.time + (durationSec || 3.2) };
  }

  function syncBattleInert() {
    var shouldInert = inTitleScreen || uiState.eraBriefOpen || uiState.perkModalOpen ||
      isHelpOpen() || !dom.debriefModal.classList.contains('hidden');
    try { dom.battleUi.inert = shouldInert; } catch (e) {}
    dom.battleUi.setAttribute('aria-hidden', String(shouldInert));
  }

  function handleEngineEvent(name, payload) {
    if (name === 'unit_launched' && payload.faction === 'player') {
      SoundFX.playLaunch(payload.cardId);
    } else if (name === 'satellite_launched') {
      SoundFX.playLaunch('satellite');
    } else if (name === 'sam_launch') {
      SoundFX.playSamLaunch();
    } else if (name === 'explosion') {
      SoundFX.playExplosion(!!payload.heavy);
    } else if (name === 'emcon_toggled') {
      SoundFX.playEmcon(!!payload.silent);
    } else if (name === 'auto_emcon_triggered') {
      SoundFX.playDiscovery();
      showBattleNotice('自动躲导弹：雷达已关机诱偏！', 2.8);
      syncAdvisorUI(true);
    } else if (name === 'interlock_broken') {
      if (SoundFX.playInterlockBroken) SoundFX.playInterlockBroken();
      else SoundFX.playDiscovery();
      showBattleNotice('天网联锁瓦解！山影盲区恢复！', 4.2);
      syncAdvisorUI(true);
    } else if (name === 'discovery' || name === 'emcon_dodge') {
      SoundFX.playDiscovery();
      showBattleNotice(name === 'emcon_dodge' ? '诱偏成功！导弹已偏航' :
        (payload.type === 'hq' ? '发现敌方基地！直接点它突袭' : '发现敌雷达！绿色斜线是山影安全区'));
      syncAdvisorUI(true);
    } else if (name === 'lock_warning') {
      SoundFX.playLockWarning();
      syncAdvisorUI(true);
    } else if (name === 'channel_saturated') {
      SoundFX.playChannelSaturated();
    } else if (name === 'tutorial_step') {
      if (payload.step === 3 && !payload.seadDeflected) SoundFX.playLockWarning();
      else SoundFX.playDiscovery();
      syncTutorialUI();
      syncAdvisorUI(true);
      syncFullHUD(true);
    } else if (name === 'match_end') {
      dom.battleMenu.open = false;
      uiState.paused = false;
      uiState.eraBriefOpen = false;
      uiState.perkModalOpen = false;
      if (dom.perkModal) dom.perkModal.classList.add('hidden');
      clearRouteSelection();
      if (payload.outcome === 'victory') SoundFX.playVictory();
      else SoundFX.playDefeat();
      enterPostMatchReplay(payload.summary);
    }
  }

  // =========================================================================
  // DIFFICULTY MODE (科普轻松 vs 硬核对抗)
  // =========================================================================
  function syncDifficultyUI() {
    var hardcore = engine.difficultyMode === 'hardcore';
    if (dom.btnDiffCasual) {
      dom.btnDiffCasual.classList.toggle('active', !hardcore);
      dom.btnDiffCasual.setAttribute('aria-pressed', String(!hardcore));
    }
    if (dom.btnDiffHardcore) {
      dom.btnDiffHardcore.classList.toggle('active', hardcore);
      dom.btnDiffHardcore.setAttribute('aria-pressed', String(hardcore));
    }
    sameText(dom.difficultyLabel, hardcore ? '难度 · 硬核对抗' : '难度 · 科普轻松');
  }

  function setDifficultyMode(mode) {
    engine.setDifficultyMode(mode);
    syncDifficultyUI();
  }

  // =========================================================================
  // TACTICAL SLOW-MO (0.22x) & MANUAL PAUSE CONTROLLER
  // =========================================================================
  function getBattleTimeScale() {
    if (uiState.paused || !canControlBattle()) return 0;
    if (uiState.selectedCardId !== null) return SLOW_MO_SCALE;
    return engine.scenario.battleTimeScale || 1;
  }

  function syncSpeedAndPauseUI() {
    var playing = (engine.status === 'playing' && !inTitleScreen);
    uiState.slowMoActive = getBattleTimeScale() === SLOW_MO_SCALE;

    dom.btnPause.disabled = !playing;
    dom.btnPause.setAttribute('aria-pressed', String(uiState.paused));
    sameText(dom.pauseLabel, uiState.paused ? '继续' : '暂停');
  }

  function setPaused(val) {
    if (engine.status !== 'playing' || inTitleScreen) return false;
    uiState.paused = !!val;
    uiState.simTimeScale = getBattleTimeScale();
    syncSpeedAndPauseUI();
    return uiState.paused;
  }

  function isHelpOpen() {
    return !dom.helpModal.classList.contains('hidden');
  }

  function canControlBattle() {
    return engine.status === 'playing' && !inTitleScreen && !uiState.eraBriefOpen &&
      !uiState.perkModalOpen && !isHelpOpen();
  }

  function togglePause() {
    if (!canControlBattle()) return uiState.paused;
    SoundFX.init();
    SoundFX.playHexClick(uiState.paused ? 2 : 0);
    return setPaused(!uiState.paused);
  }

  // =========================================================================
  // 史图馆 · 年代技术档案 PRE-MISSION OVERLAY
  // =========================================================================
  function openEraBriefModal() {
    var sc = engine.scenario;
    if (!sc || !sc.eraArchive || !dom.eraBriefModal) return false;

    var arch = sc.eraArchive;
    var colorCls = sc.id === 'era1980' ? 'ice' : (sc.id === 'era2008' ? 'amber' : 'violet');
    if (dom.eraBriefYear) {
      dom.eraBriefYear.textContent = sc.year;
      dom.eraBriefYear.className = 'eb-year-pill ' + colorCls;
    }
    if (dom.eraBriefTitle) dom.eraBriefTitle.textContent = sc.chapter + ' · ' + sc.title;
    if (dom.eraBriefTag) dom.eraBriefTag.textContent = arch.tag || '';
    if (dom.ebRegime) dom.ebRegime.textContent = arch.regime || '';
    if (dom.ebWhy) dom.ebWhy.textContent = arch.why || '';
    if (dom.ebTactic) dom.ebTactic.textContent = arch.tactic || '';
    dom.ebOverviewText.textContent = sc.briefing;
    dom.ebOverview.open = false;

    uiState.eraBriefOpen = true;
    uiState.simTimeScale = 0;
    dom.eraBriefModal.classList.remove('hidden');
    syncBattleInert();
    dom.ebOverview.parentElement.scrollTop = 0;
    dom.eraBriefTitle.focus({ preventScroll: true });
    syncSpeedAndPauseUI();
    return true;
  }

  function closeEraBriefModal() {
    if (!dom.eraBriefModal) return;
    dom.eraBriefModal.classList.add('hidden');
    uiState.eraBriefOpen = false;
    syncBattleInert();
    uiState.simTimeScale = getBattleTimeScale();
    syncSpeedAndPauseUI();
    resizeAllRenderers();
  }

  // =========================================================================
  // BILIBILI TOY FAN PERK MODAL & MAIN-SCREEN AI / CHEAT BAR
  // =========================================================================
  function isAiCommanderUnlocked() {
    return !!(ToyBridge && ToyBridge.isUnlocked());
  }

  function syncAiCommandBarUI() {
    var unlocked = isAiCommanderUnlocked();
    if (!unlocked) {
      if (engine.autoEmconEnabled) engine.setAutoEmcon(false);
      if (engine.aiAutoPilot) engine.setAiAutoPilot(false);
      if (engine.cheatMode) engine.setCheatMode(false);
    }

    if (dom.menuAiHintLabel) {
      sameText(dom.menuAiHintLabel, uiState.aiHintEnabled ? 'AI 标靶 · 开' : 'AI 标靶 · 关');
    }
    if (dom.instantLaunchLabel) {
      sameText(dom.instantLaunchLabel, uiState.instantLaunch ? '一点即飞 · 开' : '一点即飞 · 关');
    }

    // Iconic Giant Ceramic Button (Standby mode)
    if (dom.btnHeroAction && dom.heroActionLabel) {
      var adv = currentAdvice;
      var urgent = !!(adv && adv.urgency === 'danger');
      var heroText = 'AI 一键出击';
      if (engine.isTutorial && engine.tutorial) {
        var tut = engine.tutorial;
        if (tut.step === 1) heroText = '卫星扫东岸';
        else if (tut.step === 2) heroText = '隐身拆雷达';
        else if (tut.step === 3 && !tut.seadDeflected) { heroText = '先关雷达！'; urgent = true; }
        else heroText = '斩首敌基地';
      } else if (urgent) {
        heroText = '急关雷达！';
      } else if (!unlocked && freeAiTrialLeft > 0) {
        heroText = 'AI 试 1 次';
      } else if (engine.aiAutoPilot) {
        heroText = 'AI 托管中';
      } else {
        heroText = 'AI 一键出击';
      }
      dom.btnHeroAction.classList.toggle('is-urgent', urgent);
      sameText(dom.heroActionLabel, heroText);
    }

    // Bottom-Left Machined Gunmetal Switch: AI 全托管
    var apOn = unlocked && !!engine.aiAutoPilot;
    if (dom.btnHwAutopilot) {
      dom.btnHwAutopilot.classList.toggle('active', apOn);
      dom.btnHwAutopilot.setAttribute('aria-pressed', String(apOn));
      sameText(dom.hwAutopilotLabel, apOn ? '托管中' : 'AI 托管');
    }

    // Bottom-Right Machined Gunmetal Switch: 演习外挂
    var chOn = unlocked && !!engine.cheatMode;
    if (dom.btnHwCheat) {
      dom.btnHwCheat.classList.toggle('active', chOn);
      dom.btnHwCheat.setAttribute('aria-pressed', String(chOn));
      sameText(dom.hwCheatLabel, chOn ? '外挂已开' : '演习外挂');
    }

    sameText(dom.menuAutopilotLabel, 'AI 全托管：' + (apOn ? '开' : '关'));
    sameText(dom.menuCheatLabel, '演习外挂：' + (chOn ? '开' : '关'));
  }

  function handleHeroActionClick() {
    if (!canControlBattle()) return false;
    SoundFX.init();
    if (engine.isTutorial && engine.tutorial) {
      var tut = engine.tutorial;
      if (tut.step === 1) {
        if (tut.satRevealedDone || engine.satellites.some(function (s) { return s.faction === 'player'; })) return false;
        if (selectCard('satellite')) plotTargetHex(12, 5);
        return true;
      }
      if (tut.step === 2) {
        var r = engine.enemy.radars.find(function (rad) { return rad.alive; });
        if (r && selectCard('stealth')) plotTargetHex(r.col, r.row);
        return true;
      }
      if (tut.step === 3 && !tut.seadDeflected) {
        handleEmconMasterTrigger(true);
        return true;
      }
      if (tut.step === 3 && engine.enemy.hq.alive) {
        if (selectCard('stealth')) plotTargetHex(engine.enemy.hq.col, engine.enemy.hq.row);
        return true;
      }
    }
    return triggerAiOneClickStrike();
  }

  function syncPerkUI() {
    var st = ToyBridge ? ToyBridge.getStatus() : {
      isToyContainer: false,
      followed: false,
      unlocked: false,
      busy: false,
      lastMessage: '',
      lastError: ''
    };
    var unlocked = !!st.unlocked;

    dom.titleAssistAction.textContent = unlocked ? '已解锁' : '查看解锁';

    if (dom.btnPerkDebrief) dom.btnPerkDebrief.classList.toggle('unlocked', unlocked);
    if (dom.perkDebriefPill) {
      dom.perkDebriefPill.textContent = unlocked ? '已解锁' : '未解锁 · 点击查看';
      dom.perkDebriefPill.className = 'perk-badge-pill ' + (unlocked ? 'unlocked' : 'locked');
    }
    if (dom.perkModalStatusPill) {
      dom.perkModalStatusPill.textContent = unlocked ? '已解锁' : '未解锁';
      dom.perkModalStatusPill.className = 'perk-badge-pill ' + (unlocked ? 'unlocked' : 'locked');
    }
    if (dom.perkFollowRow) dom.perkFollowRow.classList.toggle('done', !!st.followed);
    if (dom.perkFollowState) dom.perkFollowState.textContent = st.followed ? '已关注' : '未验证';

    if (dom.perkFeedback) {
      if (st.lastError) {
        dom.perkFeedback.textContent = st.lastError;
        dom.perkFeedback.className = 'perk-feedback error';
      } else if (st.lastMessage) {
        dom.perkFeedback.textContent = st.lastMessage;
        dom.perkFeedback.className = 'perk-feedback' + (unlocked ? ' success' : '');
      } else if (!st.isToyContainer && !unlocked) {
        dom.perkFeedback.textContent = '请在 B站 App 或 B站网页 Toy 页面中打开，以验证关注状态。';
        dom.perkFeedback.className = 'perk-feedback';
      } else {
        dom.perkFeedback.textContent = '';
        dom.perkFeedback.className = 'perk-feedback hidden';
      }
    }

    if (dom.perkToyActions) dom.perkToyActions.classList.toggle('hidden', !st.isToyContainer || unlocked);
    if (dom.btnPerkVideo) {
      dom.btnPerkVideo.disabled = !!st.busy || !(st.config && st.config.videoBvid);
    }
    if (dom.btnPerkVerify) {
      dom.btnPerkVerify.disabled = !!st.busy;
      dom.btnPerkVerify.textContent = st.busy ? '验证中...' : '验证关注';
    }

    if (dom.perkUnlockedBar) dom.perkUnlockedBar.classList.toggle('hidden', !unlocked);

    syncAutoEmconUI();
    syncAiCommandBarUI();
    syncAdvisorUI(true);
  }

  function openPerkModal(intent) {
    if (!dom.perkModal) return false;
    pendingPerkIntent = intent || null;
    uiState.perkModalOpen = true;
    if (!inTitleScreen && engine.status === 'playing') {
      uiState.simTimeScale = 0;
    }
    syncPerkUI();
    dom.perkModal.classList.remove('hidden');
    syncBattleInert();
    if (dom.perkModalTitle) dom.perkModalTitle.focus({ preventScroll: true });
    syncSpeedAndPauseUI();
    return true;
  }

  function closePerkModal() {
    if (!dom.perkModal) return;
    dom.perkModal.classList.add('hidden');
    uiState.perkModalOpen = false;
    pendingPerkIntent = null;
    syncBattleInert();
    if (!inTitleScreen && engine.status === 'playing') {
      uiState.simTimeScale = getBattleTimeScale();
    }
    syncSpeedAndPauseUI();
  }

  function completePendingPerkUnlock() {
    SoundFX.init();
    if (SoundFX.playPowerToggle) SoundFX.playPowerToggle(true);
    else SoundFX.playDiscovery();
    var intent = pendingPerkIntent;
    syncPerkUI();
    if (!inTitleScreen && engine.status === 'playing') {
      if (intent === 'autopilot') {
        closePerkModal();
        toggleAiAutoPilot(true);
        return;
      }
      if (intent === 'cheat') {
        closePerkModal();
        toggleCheatMode(true);
        return;
      }
      if (intent === 'auto_emcon') {
        engine.setAutoEmcon(true);
        showBattleNotice('自动躲导弹已开启！', 3);
        closePerkModal();
        syncFullHUD(true);
        return;
      }
      if (intent === 'ai_strike' || intent === 'apply') {
        closePerkModal();
        triggerAiOneClickStrike();
        return;
      }
    }
    syncFullHUD(true);
  }

  // =========================================================================
  // AI TACTICAL ADVISOR, 1-TAP STRIKE, AUTO-PILOT & CHEAT MODE
  // =========================================================================
  function syncAutoEmconUI() {
    if (!dom.btnAutoEmcon) return;
    var unlocked = isAiCommanderUnlocked();
    var on = unlocked && !!engine.autoEmconEnabled;
    dom.btnAutoEmcon.classList.toggle('active', on);
    dom.btnAutoEmcon.classList.toggle('perk-locked', !unlocked);
    sameText(dom.autoEmconLabel, '自动躲导弹：' + (on ? '开' : '关'));
  }

  function syncAdvisorUI(force) {
    var playing = engine.status === 'playing' && !inTitleScreen;
    dom.advisorBar.classList.toggle('hidden', !playing);
    if (!playing) {
      currentAdvice = null;
      uiState.currentAdvice = null;
      syncAiCommandBarUI();
      return;
    }
    var nowMs = performance.now();
    if (!force && currentAdvice && nowMs - lastAdvisorEvalMs < 260) return;
    lastAdvisorEvalMs = nowMs;
    currentAdvice = engine.getTacticalAdvice();
    uiState.currentAdvice = currentAdvice;
    sameText(dom.advisorText, currentAdvice.text);
    sameText(dom.advisorApplyLabel, currentAdvice.applyLabel || 'AI 一键出击');
    dom.btnAdvisorApply.disabled = isAiCommanderUnlocked() && !currentAdvice.affordable;
    syncAutoEmconUI();
    syncAiCommandBarUI();
  }

  function toggleAiHint() {
    SoundFX.init();
    uiState.aiHintEnabled = !uiState.aiHintEnabled;
    SoundFX.playHexClick(uiState.aiHintEnabled ? 2 : 0);
    showBattleNotice(uiState.aiHintEnabled ? 'AI 引导已开启：地图已标出推荐目标' : 'AI 引导已关闭', 2.2);
    syncAiCommandBarUI();
    updateCardSelectionStyles();
  }

  function triggerAiOneClickStrike() {
    if (!canControlBattle()) return false;
    SoundFX.init();
    var unlocked = isAiCommanderUnlocked();
    if (!unlocked && freeAiTrialLeft <= 0) {
      SoundFX.playHexClick(1);
      openPerkModal('ai_strike');
      return false;
    }

    if (uiState.paused) setPaused(false);
    clearRouteSelection();
    var res = engine.executeOneAiMove(false);
    if (!res.ok) {
      SoundFX.playCancel();
      showBattleNotice(res.reason || '能量恢复中，请稍候 1 秒', 2.2);
      return false;
    }
    if (!unlocked) {
      freeAiTrialLeft = Math.max(0, freeAiTrialLeft - 1);
      showBattleNotice('免费试用成功！关注后验证即可解锁无限AI托管与演习外挂', 4.0);
    } else {
      showBattleNotice(res.summaryText || 'AI 已自动出击！', 2.6);
    }
    syncAdvisorUI(true);
    syncTutorialUI();
    syncFullHUD(true);
    return true;
  }

  function toggleAiAutoPilot(forceVal) {
    if (!canControlBattle()) return false;
    SoundFX.init();
    if (!isAiCommanderUnlocked()) {
      SoundFX.playHexClick(1);
      openPerkModal('autopilot');
      return false;
    }
    var next = typeof forceVal === 'boolean' ? forceVal : !engine.aiAutoPilot;
    engine.setAiAutoPilot(next);
    if (next) {
      if (uiState.paused) setPaused(false);
      clearRouteSelection();
      showBattleNotice('AI 全托管已开启：自动侦察、躲导弹、绕山影通关！', 3.6);
      if (SoundFX.playPowerToggle) SoundFX.playPowerToggle(true);
    } else {
      showBattleNotice('AI 全托管已关闭，恢复手动指挥', 2.4);
      if (SoundFX.playPowerToggle) SoundFX.playPowerToggle(false);
    }
    syncAdvisorUI(true);
    syncFullHUD(true);
    return next;
  }

  function toggleCheatMode(forceVal) {
    if (!canControlBattle()) return false;
    SoundFX.init();
    if (!isAiCommanderUnlocked()) {
      SoundFX.playHexClick(1);
      openPerkModal('cheat');
      return false;
    }
    var next = typeof forceVal === 'boolean' ? forceVal : !engine.cheatMode;
    engine.setCheatMode(next);
    if (next) {
      showBattleNotice('演习外挂已开：无限能量 + 无限卫星 + 我方无敌！', 3.8);
      if (SoundFX.playPowerToggle) SoundFX.playPowerToggle(true);
    } else {
      showBattleNotice('演习外挂已关闭', 2.2);
      if (SoundFX.playPowerToggle) SoundFX.playPowerToggle(false);
    }
    syncAdvisorUI(true);
    syncFullHUD(true);
    return next;
  }

  function handleAutoEmconToggle() {
    if (engine.status !== 'playing' || inTitleScreen || uiState.eraBriefOpen || engine.isTutorial) return false;
    SoundFX.init();
    if (!isAiCommanderUnlocked()) {
      SoundFX.playHexClick(1);
      openPerkModal('auto_emcon');
      return false;
    }
    var next = engine.setAutoEmcon(!engine.autoEmconEnabled);
    SoundFX.playHexClick(next ? 2 : 0);
    showBattleNotice(next ? '自动躲导弹已开启' : '自动躲导弹已关闭', 2.4);
    syncAutoEmconUI();
    syncFullHUD(false);
    return next;
  }

  // =========================================================================
  // SCENARIO LIFECYCLE & ROUTE SELECTION
  // =========================================================================
  function startScenario(scenarioId, opts) {
    var options = opts || {};
    SoundFX.init();
    inTitleScreen = false;
    battleNotice = null;
    dom.battleMenu.open = false;
    dom.titleOverlay.classList.add('hidden');
    dom.debriefModal.classList.add('hidden');
    dom.replayBar.classList.add('hidden');
    dom.exportToast.classList.add('hidden');
    dom.helpModal.classList.add('hidden');
    if (dom.eraBriefModal) dom.eraBriefModal.classList.add('hidden');
    if (dom.perkModal) dom.perkModal.classList.add('hidden');

    uiState.replayFrameIndex = null;
    uiState.replayPlaying = false;
    uiState.paused = false;
    uiState.eraBriefOpen = false;
    uiState.perkModalOpen = false;
    pendingPerkIntent = null;
    clearRouteSelection();

    engine.initMatch(scenarioId, Date.now());
    uiState.simTimeScale = getBattleTimeScale();
    if (!engine.isTutorial && isAiCommanderUnlocked() && (scenarioId === 'era1980' || scenarioId === 'era2008')) {
      engine.setAutoEmcon(true);
    } else {
      engine.setAutoEmcon(false);
    }
    dom.battleEraPicker.querySelectorAll('[data-battle-era]').forEach(function (button) {
      button.setAttribute('aria-pressed', String(button.dataset.battleEra === scenarioId));
    });
    dom.hdrEraYear.textContent = engine.isTutorial ? '演习' : engine.scenario.year;
    dom.hdrEraBadge.textContent = engine.isTutorial ? '30秒教学' : engine.scenario.title;
    dom.missionBannerText.textContent = CONCISE_MISSION[scenarioId] || engine.scenario.briefing;
    if (dom.btnArchiveOpen) dom.btnArchiveOpen.disabled = !engine.scenario.eraArchive;

    SoundFX.setBgmState('tactical', scenarioId);
    if (!SoundFX.isBgmMuted()) SoundFX.startBgm();

    syncBattleInert();
    syncDifficultyUI();
    syncTutorialUI();
    syncAutoEmconUI();
    syncAdvisorUI(true);
    syncSpeedAndPauseUI();
    resizeAllRenderers();
    syncFullHUD(true);

    if (!engine.isTutorial && engine.scenario.eraArchive && !options.skipBrief) {
      openEraBriefModal();
    }
  }

  function clearRouteSelection() {
    endCanvasGesture();
    uiState.selectedCardId = null;
    uiState.waypoints = [];
    uiState.satPreviewCol = null;
    uiState.previewPath = [];
    uiState.previewEval = null;
    uiState.routeRisk = '';
    dom.routeHud.classList.add('hidden');
    syncDeckVisibility(false, engine.status !== 'playing');
    updateCardSelectionStyles();
    syncTutorialUI();
    syncSpeedAndPauseUI();
  }

  function syncDeckVisibility(routeActive, replayActive) {
    var showStandby = !routeActive && !replayActive;
    if (dom.unitStandby) dom.unitStandby.classList.toggle('hidden', !showStandby);
    dom.unitPicker.classList.toggle('hidden', !showStandby);
  }

  function selectCard(cardId) {
    if (!canControlBattle()) return false;
    SoundFX.init();
    if (uiState.selectedCardId === cardId) {
      clearRouteSelection();
      SoundFX.playCancel();
      return false;
    }
    var check = engine.canLaunchCard('player', cardId);
    if (!check.ok) {
      SoundFX.playCancel();
      showBattleNotice(ScenariosData.CARDS[cardId].name + '：' + check.reason, 2.5);
      engine.addLog('hint', '[提示] ' + ScenariosData.CARDS[cardId].name + '：' + check.reason, 'warn');
      syncFullHUD(false);
      return false;
    }
    endCanvasGesture();
    uiState.selectedCardId = cardId;
    uiState.waypoints = [];
    uiState.satPreviewCol = null;
    uiState.simTimeScale = getBattleTimeScale();
    rebuildPreviewPath();
    updateCardSelectionStyles();
    syncDeckVisibility(false, false);
    syncTutorialUI();
    syncSpeedAndPauseUI();
    SoundFX.playHexClick(0);
    return true;
  }

  function updateCardSelectionStyles() {
    var ids = ['recon', 'stealth', 'decoy', 'satellite'];
    var advCard = (uiState.aiHintEnabled && currentAdvice && currentAdvice.affordable && currentAdvice.cardId)
      ? currentAdvice.cardId : null;
    for (var i = 0; i < ids.length; i++) {
      var id = ids[i];
      var el = dom.cards[id];
      if (!el) continue;
      el.classList.toggle('selected', uiState.selectedCardId === id);
      el.classList.toggle('ai-recommended', !engine.isTutorial && advCard === id && !uiState.selectedCardId);
      el.setAttribute('aria-pressed', String(uiState.selectedCardId === id));
    }
  }

  function buildFullPathFromWaypoints(waypoints, extraHover, cardId) {
    var start = { col: engine.player.hq.col, row: engine.player.hq.row };
    var targets = waypoints.slice();
    if (extraHover) {
      var last = targets.length > 0 ? targets[targets.length - 1] : start;
      if (last.col !== extraHover.col || last.row !== extraHover.row) {
        targets.push(extraHover);
      }
    }
    if (targets.length === 0) return [start];

    var full = [start];
    var cur = start;
    for (var i = 0; i < targets.length; i++) {
      var seg = engine.computeAutoShadowPath(cur, targets[i], cardId);
      for (var j = 1; j < seg.length; j++) {
        full.push(seg[j]);
      }
      cur = targets[i];
    }
    return full;
  }

  function rebuildPreviewPath() {
    var cardId = uiState.selectedCardId;
    if (!cardId) {
      uiState.previewPath = [];
      uiState.previewEval = null;
      dom.routeHud.classList.add('hidden');
      syncDeckVisibility(false, engine.status !== 'playing');
      return;
    }

    var satellite = cardId === 'satellite';
    var confirmedTarget = satellite ? typeof uiState.satPreviewCol === 'number' : uiState.waypoints.length > 0;
    var hover = !pointerState.isTouch && !confirmedTarget ? uiState.hoverHex : null;
    uiState.previewPath = satellite ? [] : buildFullPathFromWaypoints(uiState.waypoints, hover, cardId);
    uiState.previewEval = (!satellite && uiState.previewPath.length >= 2)
      ? engine.evaluateRoutePreview(uiState.previewPath, cardId)
      : null;
    uiState.routeRisk = '';

    if (confirmedTarget) {
      var card = ScenariosData.CARDS[cardId];
      dom.routeUnitIcon.setAttribute('href', '#unit-icon-' + cardId);
      sameText(dom.routeHudCard, dom.cards[cardId].querySelector('.atlas-card-name').textContent);
      sameText(dom.routeLaunchLabel, satellite ? '确认扫描' : '确认出击');

      if (!satellite && uiState.previewEval) {
        var ev = uiState.previewEval;
        var costStr = engine.cheatMode ? ('突防 ' + ev.survivalProb + '%') : (card.cost + '能量 · 突防' + ev.survivalProb + '%');
        sameText(dom.routeHudCost, costStr);
        var risks = ev.segmentRisks || [];
        var finalRisk = risks[risks.length - 1];
        if (finalRisk === 'danger' || finalRisk === 'caution') {
          uiState.routeRisk = '末段暴露';
        } else if (risks.indexOf('danger') !== -1 || risks.indexOf('caution') !== -1) {
          uiState.routeRisk = '经过暴露区';
        }
      } else {
        sameText(dom.routeHudCost, engine.cheatMode ? '外挂免费' : ('消耗 ' + card.cost + ' 能量'));
      }
    }
    dom.routeHud.classList.toggle('hidden', !confirmedTarget);
    syncDeckVisibility(confirmedTarget, engine.status !== 'playing');
    syncTutorialUI();
  }

  function commitRouteLaunch() {
    if (!canControlBattle() || !uiState.selectedCardId) return false;

    if (uiState.selectedCardId === 'satellite') {
      if (typeof uiState.satPreviewCol !== 'number') return false;
      var satOk = engine.launchSatellite('player', uiState.satPreviewCol);
      if (satOk) {
        if (uiState.paused) setPaused(false);
        clearRouteSelection();
        syncAdvisorUI(true);
        syncFullHUD(true);
      } else {
        SoundFX.playCancel();
      }
      return satOk;
    }

    if (uiState.waypoints.length === 0) return false;
    var path = buildFullPathFromWaypoints(uiState.waypoints, null, uiState.selectedCardId);
    if (path.length < 2) return false;
    var ok = engine.launchAirUnit('player', uiState.selectedCardId, path);
    if (ok) {
      if (uiState.paused) setPaused(false);
      clearRouteSelection();
      syncAdvisorUI(true);
      syncFullHUD(true);
    } else {
      SoundFX.playCancel();
    }
    return ok;
  }

  function plotTargetHex(col, row) {
    if (!canControlBattle() || !uiState.selectedCardId) return false;
    var h = { col: col, row: row };
    if (uiState.selectedCardId === 'satellite') {
      var scanCol = engine.getSatelliteScanColumn('player', col);
      if (scanCol === null) {
        SoundFX.playCancel();
        showBattleNotice('请点击东岸闪烁扫描区！', 2.0);
        return false;
      }
      // Second tap on same scan column launches immediately!
      if (uiState.satPreviewCol === scanCol) {
        return commitRouteLaunch();
      }
      uiState.satPreviewCol = scanCol;
      rebuildPreviewPath();
      SoundFX.playHexClick(1);
      if (uiState.instantLaunch) {
        return commitRouteLaunch();
      }
      return true;
    }

    if (uiState.waypoints.length === 0 && h.col === engine.player.hq.col && h.row === engine.player.hq.row) {
      return false;
    }

    // Second tap on the exact same final target launches immediately!
    if (uiState.waypoints.length > 0) {
      var last = uiState.waypoints[uiState.waypoints.length - 1];
      if (last.col === h.col && last.row === h.row) {
        return commitRouteLaunch();
      }
    }

    var card = ScenariosData.CARDS[uiState.selectedCardId];
    var maxWp = card.maxWaypoints || 5;
    if (uiState.waypoints.length < maxWp) {
      uiState.waypoints.push(h);
      SoundFX.playHexClick(uiState.waypoints.length);
      rebuildPreviewPath();
      if (uiState.instantLaunch && uiState.waypoints.length === 1) {
        return commitRouteLaunch();
      }
      return true;
    }
    return false;
  }

  // =========================================================================
  // SPOTLIGHT 3-STEP ONBOARDING DIRECTIVE & TRUE PULSING HIGHLIGHTS
  // =========================================================================
  function clearTutorialPulses() {
    dom.cards.recon.classList.remove('tut-pulse', 'tut-pulse-emerald');
    dom.cards.stealth.classList.remove('tut-pulse', 'tut-pulse-emerald');
    dom.cards.decoy.classList.remove('tut-pulse', 'tut-pulse-emerald');
    dom.cards.satellite.classList.remove('tut-pulse', 'tut-pulse-emerald');
    dom.btnRouteLaunch.classList.remove('tut-pulse', 'tut-pulse-emerald');
    if (dom.btnHeroAction) dom.btnHeroAction.classList.remove('tut-pulse', 'tut-pulse-emerald');
  }

  function syncTutorialUI() {
    clearTutorialPulses();

    var showTut = !!(engine.isTutorial && engine.tutorial && engine.status === 'playing');
    var showReplayBanner = (engine.status !== 'playing');
    dom.tutorialCard.classList.toggle('hidden', !showTut);
    dom.missionBanner.classList.toggle('hidden', !showReplayBanner);
    if (!showTut) return;

    var tut = engine.tutorial;
    sameText(dom.tutStepBadge, tut.step + '/3');
    var selected = uiState.selectedCardId;

    if (tut.step === 1) {
      var scanning = tut.satRevealedDone || engine.satellites.some(function (sat) { return sat.faction === 'player'; });
      var guide = scanning ? '卫星正在扫描东岸...' : '点红框或大键扫迷雾';
      if (selected === 'satellite') guide = uiState.satPreviewCol === null ? '点东岸红框选扫描列' : '点下方【确认扫描】';
      sameText(dom.tutText, guide);

      if (selected === 'satellite' && uiState.satPreviewCol !== null) {
        dom.btnRouteLaunch.classList.add('tut-pulse-emerald');
      } else if (!scanning) {
        if (selected !== 'satellite') dom.cards.satellite.classList.add('tut-pulse-emerald');
        if (dom.btnHeroAction) dom.btnHeroAction.classList.add('tut-pulse-emerald');
      }
    } else if (tut.step === 3 && !tut.seadDeflected) {
      sameText(dom.tutText, '速点下方【关闭雷达】');
    } else {
      var isStep2 = tut.step === 2;
      if (selected === 'stealth' && uiState.waypoints.length > 0) {
        sameText(dom.tutText, '点下方【确认出击】！');
        dom.btnRouteLaunch.classList.add('tut-pulse-emerald');
      } else {
        sameText(dom.tutText, isStep2 ? '点敌雷达绕山炸掉它' : '点敌基地一击制胜！');
        if (selected !== 'stealth') dom.cards.stealth.classList.add('tut-pulse');
        if (dom.btnHeroAction) dom.btnHeroAction.classList.add('tut-pulse-emerald');
      }
    }
    syncAiCommandBarUI();
  }

  // =========================================================================
  // UNIFIED TOUCH + MOUSE CONTROLS (SMART DIRECT TAP & MOBILE TARGET SNAP!)
  // =========================================================================
  function getCanvasCoords(clientX, clientY) {
    var rect = dom.canvas.getBoundingClientRect();
    if (clientX < rect.left || clientX >= rect.right || clientY < rect.top || clientY >= rect.bottom) return null;
    return { x: clientX - rect.left, y: clientY - rect.top };
  }

  function findRevealedEnemyAt(col, row) {
    if (engine.enemy.hq.alive && (engine.enemy.hq.revealedToEnemy || engine.fogRevealed) &&
        engine.enemy.hq.col === col && engine.enemy.hq.row === row) {
      return { type: 'hq', col: engine.enemy.hq.col, row: engine.enemy.hq.row };
    }
    for (var i = 0; i < engine.enemy.radars.length; i++) {
      var r = engine.enemy.radars[i];
      if (r.alive && (r.revealedToEnemy || engine.fogRevealed) && r.col === col && r.row === row) {
        return { type: 'radar', col: r.col, row: r.row, radar: r };
      }
    }
    return null;
  }

  function findNearestEnemyTarget(cssX, cssY, maxDistPx) {
    var candidates = [];
    if (engine.enemy.hq.alive && (engine.enemy.hq.revealedToEnemy || engine.fogRevealed)) {
      candidates.push({ type: 'hq', col: engine.enemy.hq.col, row: engine.enemy.hq.row });
    }
    for (var i = 0; i < engine.enemy.radars.length; i++) {
      var r = engine.enemy.radars[i];
      if (r.alive && (r.revealedToEnemy || engine.fogRevealed)) {
        candidates.push({ type: 'radar', col: r.col, row: r.row, radar: r });
      }
    }
    var best = null;
    var bestD = maxDistPx;
    for (var c = 0; c < candidates.length; c++) {
      var pt = renderer.hexCenter(candidates[c].col, candidates[c].row);
      var d = Math.hypot(cssX - pt.x, cssY - pt.y);
      if (d < bestD) {
        bestD = d;
        best = candidates[c];
      }
    }
    return best;
  }

  function resolveSmartHex(cssX, cssY, isTouch) {
    var raw = renderer.pixelToHex(cssX, cssY);
    var enemySnapRadius = renderer.hexSize * (isTouch ? 1.65 : 1.08);
    var friendlySnapRadius = renderer.hexSize * (isTouch ? 1.35 : 0.90);

    // For satellite mode, return exact column hex (no structure snap needed)
    if (uiState.selectedCardId === 'satellite') return raw;

    // If tapping near a revealed enemy radar/HQ while using Stealth (or direct tap), snap generously!
    // This completely solves mobile fat-finger "missed by 1 hex -> stealth doesn't bomb"!
    var shouldSnapEnemy = !uiState.selectedCardId || uiState.selectedCardId === 'stealth' || uiState.selectedCardId === 'decoy';
    if (shouldSnapEnemy) {
      if (raw && findRevealedEnemyAt(raw.col, raw.row)) {
        return raw;
      }
      var nearEnemy = findNearestEnemyTarget(cssX, cssY, enemySnapRadius);
      if (nearEnemy) {
        return { col: nearEnemy.col, row: nearEnemy.row };
      }
    }

    if (!uiState.selectedCardId) {
      var bestRad = null;
      var bestRD = friendlySnapRadius;
      for (var j = 0; j < engine.player.radars.length; j++) {
        var pr = engine.player.radars[j];
        if (!pr.alive) continue;
        var rpt = renderer.hexCenter(pr.col, pr.row);
        var rd = Math.hypot(cssX - rpt.x, cssY - rpt.y);
        if (rd < bestRD) {
          bestRD = rd;
          bestRad = { col: pr.col, row: pr.row };
        }
      }
      if (bestRad) return bestRad;
    }

    return raw;
  }

  function handleDirectMapTap(h) {
    // 1. Tap own alive radar -> toggle single radar EMCON
    var clickedRadar = engine.player.radars.find(function (r) {
      return r.alive && r.col === h.col && r.row === h.row;
    });
    if (clickedRadar) {
      engine.toggleRadarEmcon(clickedRadar.id);
      syncTutorialUI();
      syncAdvisorUI(true);
      syncFullHUD(true);
      return true;
    }

    // 2. Tutorial direct tap shortcuts (zero friction!)
    if (engine.isTutorial && engine.tutorial) {
      var tut = engine.tutorial;
      if (tut.step === 1 && h.col >= 9) {
        if (selectCard('satellite')) {
          plotTargetHex(h.col, h.row);
        }
        return true;
      }
      if (tut.step === 2 || (tut.step === 3 && tut.seadDeflected)) {
        var tgt = tut.step === 2 ? tut.enemyRadarPos : tut.enemyHqPos;
        if (HexGrid.hexDistance(h, tgt) <= 2) {
          if (selectCard('stealth')) {
            plotTargetHex(tgt.col, tgt.row);
          }
          return true;
        }
      }
      return false;
    }

    // 3. Tap revealed enemy HQ or radar -> auto-select Stealth & plot shadow route!
    var enemyTarget = findRevealedEnemyAt(h.col, h.row);
    if (enemyTarget) {
      var canStealth = engine.canLaunchCard('player', 'stealth');
      if (canStealth.ok) {
        if (selectCard('stealth')) {
          plotTargetHex(enemyTarget.col, enemyTarget.row);
        }
        return true;
      }
      // If stealth is cooling/low AP, try decoy if enemy radar net is dense, else inform player cleanly
      showBattleNotice('隐身机' + canStealth.reason + '，稍候恢复或点下方 AI 辅助', 2.4);
      SoundFX.playCancel();
      return false;
    }

    // 4. Tap east-coast fog / unknown territory -> auto-pick Satellite (if ready) or Recon UAV!
    var fk = HexGrid.keyOf(h.col, h.row);
    var fog = engine.player.fog[fk];
    var isEastOrFog = h.col >= 8 || (!engine.fogRevealed && (!fog || fog.state === 'unknown'));
    if (isEastOrFog) {
      var canSat = engine.canLaunchCard('player', 'satellite');
      if (canSat.ok && h.col >= 10) {
        if (selectCard('satellite')) {
          plotTargetHex(h.col, h.row);
        }
        return true;
      }
      var canRecon = engine.canLaunchCard('player', 'recon');
      if (canRecon.ok) {
        if (selectCard('recon')) {
          plotTargetHex(h.col, h.row);
        }
        return true;
      }
      showBattleNotice('侦察单位' + canRecon.reason + '，稍候能量恢复', 2.2);
      SoundFX.playCancel();
      return false;
    }

    return false;
  }

  function endCanvasGesture() {
    var pointerId = pointerState.pointerId;
    if (pointerId === null) return;
    pointerState.pointerId = null;
    pointerState.originalWaypoints = null;
    pointerState.startHex = null;
    pointerState.lastDragHex = null;
    if (typeof pointerId === 'number' && dom.canvas.hasPointerCapture && dom.canvas.hasPointerCapture(pointerId)) {
      dom.canvas.releasePointerCapture(pointerId);
    }
  }

  function cancelCanvasGesture(pointerId) {
    if (pointerState.pointerId === null || (pointerId !== undefined && pointerId !== pointerState.pointerId)) return;
    var originalWaypoints = pointerState.originalWaypoints;
    endCanvasGesture();
    if (originalWaypoints) uiState.waypoints = originalWaypoints;
    uiState.hoverHex = null;
    if (uiState.selectedCardId) rebuildPreviewPath();
  }

  function handleCanvasDown(clientX, clientY, pointerId, isTouch) {
    if (!canControlBattle() || pointerState.pointerId !== null) return false;
    var pt = getCanvasCoords(clientX, clientY);
    var h = pt && resolveSmartHex(pt.x, pt.y, isTouch);
    if (!h) return false;
    SoundFX.init();

    pointerState.pointerId = pointerId;
    pointerState.isTouch = isTouch;
    pointerState.startHex = h;
    pointerState.lastDragHex = h;
    uiState.hoverHex = h;
    updateHoverTelemetry(h);
    return true;
  }

  function handleCanvasMove(clientX, clientY, pointerId, isTouch) {
    if (!canControlBattle()) return;
    var pt = getCanvasCoords(clientX, clientY);
    var h = pt && renderer.pixelToHex(pt.x, pt.y);

    if (!isTouch) {
      uiState.hoverHex = h;
      updateHoverTelemetry(h);
      if (uiState.selectedCardId && uiState.selectedCardId !== 'satellite' && uiState.waypoints.length === 0) {
        rebuildPreviewPath();
      }
    }

    if (pointerId === pointerState.pointerId &&
        uiState.selectedCardId && uiState.selectedCardId !== 'satellite' && h) {
      if (!pointerState.lastDragHex || pointerState.lastDragHex.col !== h.col || pointerState.lastDragHex.row !== h.row) {
        var distFromStart = pointerState.startHex ? HexGrid.hexDistance(pointerState.startHex, h) : 0;
        if (distFromStart >= 2 || pointerState.originalWaypoints) {
          if (!pointerState.originalWaypoints) {
            pointerState.originalWaypoints = uiState.waypoints;
            uiState.waypoints = [];
            if (pointerState.startHex &&
                (pointerState.startHex.col !== engine.player.hq.col || pointerState.startHex.row !== engine.player.hq.row)) {
              uiState.waypoints.push({ col: pointerState.startHex.col, row: pointerState.startHex.row });
            }
          }
          var lastWp = uiState.waypoints.length > 0 ? uiState.waypoints[uiState.waypoints.length - 1] : null;
          var card = ScenariosData.CARDS[uiState.selectedCardId];
          var maxWp = card.maxWaypoints || 5;
          if ((!lastWp || HexGrid.hexDistance(lastWp, h) >= 3) && uiState.waypoints.length < maxWp - 1) {
            uiState.waypoints.push({ col: h.col, row: h.row });
            SoundFX.playHexClick(uiState.waypoints.length);
            rebuildPreviewPath();
          }
        }
        pointerState.lastDragHex = h;
      }
    }
  }

  function handleCanvasUp(clientX, clientY, pointerId, isTouch) {
    if (pointerId !== pointerState.pointerId) return;

    var pt = getCanvasCoords(clientX, clientY);
    var h = pt && resolveSmartHex(pt.x, pt.y, isTouch);
    if (!canControlBattle() || !h) {
      cancelCanvasGesture(pointerId);
      return;
    }
    var wasDragging = !!pointerState.originalWaypoints;
    endCanvasGesture();

    if (wasDragging && uiState.selectedCardId && uiState.selectedCardId !== 'satellite') {
      var lastWp = uiState.waypoints.length > 0 ? uiState.waypoints[uiState.waypoints.length - 1] : null;
      if (!lastWp || lastWp.col !== h.col || lastWp.row !== h.row) {
        uiState.waypoints.push({ col: h.col, row: h.row });
      }
      SoundFX.playHexClick(uiState.waypoints.length);
      rebuildPreviewPath();
      return;
    }

    if (uiState.selectedCardId) {
      plotTargetHex(h.col, h.row);
      return;
    }

    // Direct 1-tap smart action when no unit card was pre-selected!
    handleDirectMapTap(h);
  }

  if (window.PointerEvent) {
    dom.canvas.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      var started = handleCanvasDown(e.clientX, e.clientY, e.pointerId, e.pointerType !== 'mouse');
      if (started && dom.canvas.setPointerCapture) dom.canvas.setPointerCapture(e.pointerId);
    });
    dom.canvas.addEventListener('pointermove', function (e) {
      if (e.pointerType === 'mouse' && !(e.buttons & 1)) cancelCanvasGesture(e.pointerId);
      handleCanvasMove(e.clientX, e.clientY, e.pointerId, e.pointerType !== 'mouse');
    });
    window.addEventListener('pointerup', function (e) {
      handleCanvasUp(e.clientX, e.clientY, e.pointerId, e.pointerType !== 'mouse');
    });
    dom.canvas.addEventListener('pointercancel', function (e) { cancelCanvasGesture(e.pointerId); });
    dom.canvas.addEventListener('lostpointercapture', function (e) { cancelCanvasGesture(e.pointerId); });
  } else {
    var legacyTouchMs = 0;
    dom.canvas.addEventListener('touchstart', function (e) {
      if (!e.changedTouches || !e.changedTouches.length) return;
      e.preventDefault();
      legacyTouchMs = Date.now();
      var t = e.changedTouches[0];
      handleCanvasDown(t.clientX, t.clientY, t.identifier, true);
    }, { passive: false });
    dom.canvas.addEventListener('touchmove', function (e) {
      var t = Array.prototype.find.call(e.changedTouches, function (touch) { return touch.identifier === pointerState.pointerId; });
      if (!t) return;
      e.preventDefault();
      handleCanvasMove(t.clientX, t.clientY, t.identifier, true);
    }, { passive: false });
    dom.canvas.addEventListener('touchend', function (e) {
      var t = Array.prototype.find.call(e.changedTouches, function (touch) { return touch.identifier === pointerState.pointerId; });
      if (!t) return;
      e.preventDefault();
      legacyTouchMs = Date.now();
      handleCanvasUp(t.clientX, t.clientY, t.identifier, true);
    }, { passive: false });
    dom.canvas.addEventListener('touchcancel', function (e) {
      Array.prototype.forEach.call(e.changedTouches, function (touch) { cancelCanvasGesture(touch.identifier); });
    });
    dom.canvas.addEventListener('mousedown', function (e) {
      if (Date.now() - legacyTouchMs < 600 || e.button !== 0) return;
      handleCanvasDown(e.clientX, e.clientY, 'mouse', false);
    });
    dom.canvas.addEventListener('mousemove', function (e) {
      if (Date.now() - legacyTouchMs < 600) return;
      if (typeof e.buttons === 'number' && !(e.buttons & 1)) cancelCanvasGesture('mouse');
      handleCanvasMove(e.clientX, e.clientY, 'mouse', false);
    });
    window.addEventListener('mouseup', function (e) {
      if (Date.now() - legacyTouchMs < 600) return;
      handleCanvasUp(e.clientX, e.clientY, 'mouse', false);
    });
  }

  window.addEventListener('blur', function () { cancelCanvasGesture(); });

  dom.canvas.addEventListener('mouseleave', function () {
    uiState.hoverHex = null;
    if (uiState.selectedCardId && uiState.selectedCardId !== 'satellite' && uiState.waypoints.length === 0) {
      rebuildPreviewPath();
    }
  });

  dom.canvas.addEventListener('contextmenu', function (e) {
    e.preventDefault();
    var isMouse = e.pointerType ? e.pointerType === 'mouse' : !pointerState.isTouch;
    if (isMouse && canControlBattle() && uiState.selectedCardId) {
      clearRouteSelection();
      SoundFX.playCancel();
    }
  });

  // =========================================================================
  // BUTTONS, AI BAR, DIFFICULTY, PAUSE & KEYBOARD SHORTCUTS
  // =========================================================================
  dom.btnStartTutorial.addEventListener('click', function () {
    startScenario('eraTutorial');
  });

  if (dom.btnDiffCasual) {
    dom.btnDiffCasual.addEventListener('click', function () {
      SoundFX.init(); SoundFX.playHexClick(1); setDifficultyMode('casual');
    });
  }
  if (dom.btnDiffHardcore) {
    dom.btnDiffHardcore.addEventListener('click', function () {
      SoundFX.init(); SoundFX.playHexClick(2); setDifficultyMode('hardcore');
    });
  }
  if (dom.btnDifficultyToggle) {
    dom.btnDifficultyToggle.addEventListener('click', function () {
      SoundFX.init(); SoundFX.playHexClick(1);
      var nextMode = engine.difficultyMode === 'hardcore' ? 'casual' : 'hardcore';
      setDifficultyMode(nextMode);
      startScenario(engine.scenarioId, { skipBrief: true });
      showBattleNotice(nextMode === 'hardcore' ? '已切换：硬核对抗模式' : '已切换：科普轻松模式', 2.6);
    });
  }

  dom.titleCampaigns.addEventListener('click', function (e) {
    var button = e.target.closest('button[data-scenario]');
    if (!button) return;
    SoundFX.init();
    SoundFX.playHexClick(1);
    titleMusicScenario = button.dataset.scenario;
    startScenario(titleMusicScenario);
  });

  dom.battleEraPicker.addEventListener('click', function (event) {
    var button = event.target.closest('[data-battle-era]');
    if (!button) return;
    if (button.dataset.battleEra !== engine.scenarioId) {
      startScenario(button.dataset.battleEra);
    } else {
      dom.battleMenu.open = false;
      dom.battleMenu.querySelector('summary').focus({ preventScroll: true });
    }
  });

  dom.btnTutSkip.addEventListener('click', function () { startScenario('era1980'); });

  // Hardware Console AI Ceramic Button & Dual Gunmetal Switches
  if (dom.btnHeroAction) dom.btnHeroAction.addEventListener('click', handleHeroActionClick);
  if (dom.btnHwAutopilot) dom.btnHwAutopilot.addEventListener('click', function () { toggleAiAutoPilot(); });
  if (dom.btnHwCheat) dom.btnHwCheat.addEventListener('click', function () { toggleCheatMode(); });
  if (dom.btnMenuAiHint) dom.btnMenuAiHint.addEventListener('click', toggleAiHint);
  if (dom.btnMenuAutopilot) dom.btnMenuAutopilot.addEventListener('click', function () { toggleAiAutoPilot(); });
  if (dom.btnMenuCheat) dom.btnMenuCheat.addEventListener('click', function () { toggleCheatMode(); });

  if (dom.btnArchiveOpen) {
    dom.btnArchiveOpen.addEventListener('click', function () {
      if (engine.scenario && engine.scenario.eraArchive) {
        SoundFX.init(); SoundFX.playHexClick(1); openEraBriefModal();
      }
    });
  }
  if (dom.btnEraBriefStart) {
    dom.btnEraBriefStart.addEventListener('click', function () {
      SoundFX.init(); SoundFX.playHexClick(2); closeEraBriefModal();
    });
  }
  if (dom.btnAdvisorApply) {
    dom.btnAdvisorApply.addEventListener('click', function () { triggerAiOneClickStrike(); });
  }
  if (dom.btnAutoEmcon) {
    dom.btnAutoEmcon.addEventListener('click', function () { handleAutoEmconToggle(); });
  }

  if (dom.btnPerkTitle) {
    dom.btnPerkTitle.addEventListener('click', function () {
      SoundFX.init(); SoundFX.playHexClick(1); openPerkModal('title');
    });
  }
  if (dom.btnPerkDebrief) {
    dom.btnPerkDebrief.addEventListener('click', function () {
      SoundFX.init(); SoundFX.playHexClick(1); openPerkModal('debrief');
    });
  }
  if (dom.btnPerkClose) {
    dom.btnPerkClose.addEventListener('click', function () {
      SoundFX.init(); SoundFX.playCancel(); closePerkModal();
    });
  }
  if (dom.perkModal) {
    dom.perkModal.addEventListener('click', function (e) {
      if (e.target === dom.perkModal) { SoundFX.init(); SoundFX.playCancel(); closePerkModal(); }
    });
  }
  if (dom.btnPerkVideo) {
    dom.btnPerkVideo.addEventListener('click', function () {
      if (!ToyBridge) return;
      SoundFX.init(); SoundFX.playHexClick(1);
      ToyBridge.openPerkVideo();
    });
  }
  if (dom.btnPerkVerify) {
    dom.btnPerkVerify.addEventListener('click', function () {
      if (!ToyBridge) return;
      SoundFX.init(); SoundFX.playHexClick(1);
      var wasUnlocked = isAiCommanderUnlocked();
      ToyBridge.verifyStatus().then(function () {
        syncPerkUI();
        if (!wasUnlocked && isAiCommanderUnlocked()) completePendingPerkUnlock();
      });
    });
  }
  if (dom.btnPerkContinue) {
    dom.btnPerkContinue.addEventListener('click', function () {
      SoundFX.init(); SoundFX.playHexClick(2); closePerkModal();
    });
  }
  if (ToyBridge && typeof ToyBridge.onChange === 'function') {
    ToyBridge.onChange(function () { syncPerkUI(); });
  }

  if (dom.btnPause) dom.btnPause.addEventListener('click', function () { togglePause(); });
  dom.btnRedeploy.addEventListener('click', function () {
    if (engine.randomizePlayerDeployment()) {
      clearRouteSelection();
      SoundFX.playHexClick(2);
      syncFullHUD(true);
    }
  });
  dom.btnRestart.addEventListener('click', function () { startScenario(engine.scenarioId, { skipBrief: true }); });

  function updateBgmButtonVisual(bgmMuted) { sameText(dom.bgmLabel, bgmMuted ? '音乐 · 关' : '音乐 · 开'); }
  if (dom.btnBgm) {
    dom.btnBgm.addEventListener('click', function () {
      SoundFX.init(); updateBgmButtonVisual(SoundFX.toggleBgm());
    });
  }
  function updateMuteButtonVisual(muted) { sameText(dom.muteLabel, muted ? '音效 · 关' : '音效 · 开'); }
  dom.btnMute.addEventListener('click', function () {
    SoundFX.init(); updateMuteButtonVisual(SoundFX.toggleMute());
  });

  dom.btnHelpOpen.addEventListener('click', function () {
    cancelCanvasGesture();
    dom.helpModal.classList.remove('hidden');
    syncBattleInert();
    uiState.simTimeScale = 0;
    syncSpeedAndPauseUI();
    dom.btnHelpClose.focus({ preventScroll: true });
  });
  function closeBattleHelp() {
    dom.helpModal.classList.add('hidden');
    syncBattleInert();
    syncSpeedAndPauseUI();
    dom.battleMenu.querySelector('summary').focus({ preventScroll: true });
  }
  dom.btnHelpClose.addEventListener('click', closeBattleHelp);

  function returnToTitleScreen() {
    SoundFX.init();
    SoundFX.playHexClick(0);
    inTitleScreen = true;
    uiState.eraBriefOpen = false;
    uiState.perkModalOpen = false;
    uiState.paused = false;
    uiState.replayPlaying = false;
    dom.battleMenu.open = false;
    engine.setAiAutoPilot(false);
    dom.titleOverlay.classList.remove('hidden');
    dom.debriefModal.classList.add('hidden');
    if (dom.eraBriefModal) dom.eraBriefModal.classList.add('hidden');
    if (dom.perkModal) dom.perkModal.classList.add('hidden');
    syncBattleInert();
    syncPerkUI();
    syncDifficultyUI();
    SoundFX.setBgmState('title', titleMusicScenario);
    if (miniScope) miniScope.resize();
  }

  dom.btnBackTitle.addEventListener('click', returnToTitleScreen);
  if (dom.btnDebriefHome) dom.btnDebriefHome.addEventListener('click', returnToTitleScreen);
  if (dom.btnReplayHome) dom.btnReplayHome.addEventListener('click', returnToTitleScreen);

  ['recon', 'stealth', 'decoy', 'satellite'].forEach(function (id) {
    if (dom.cards[id]) {
      dom.cards[id].addEventListener('click', function () { selectCard(id); });
      dom.cards[id].addEventListener('mouseenter', function () { uiState.hoverControl = id; });
      dom.cards[id].addEventListener('mouseleave', function () { if (uiState.hoverControl === id) uiState.hoverControl = null; });
    }
  });
  [
    [dom.btnHeroAction, 'hero'],
    [dom.btnHwAutopilot, 'autopilot'],
    [dom.btnHwCheat, 'cheat'],
    [dom.btnEmconMobile, 'emcon']
  ].forEach(function (pair) {
    var el = pair[0];
    var key = pair[1];
    if (!el) return;
    el.addEventListener('mouseenter', function () { uiState.hoverControl = key; });
    el.addEventListener('mouseleave', function () { if (uiState.hoverControl === key) uiState.hoverControl = null; });
  });

  if (dom.btnInstantLaunch) {
    dom.btnInstantLaunch.addEventListener('click', function () {
      SoundFX.init();
      uiState.instantLaunch = !uiState.instantLaunch;
      SoundFX.playHexClick(uiState.instantLaunch ? 2 : 0);
      syncAiCommandBarUI();
      showBattleNotice(uiState.instantLaunch ? '一点即飞已开启：点地图目标立刻起飞' : '一点即飞已关闭', 2.2);
    });
  }

  dom.btnRouteLaunch.addEventListener('click', function () { commitRouteLaunch(); });
  dom.btnRouteUndo.addEventListener('click', function () {
    if (uiState.selectedCardId === 'satellite') {
      uiState.satPreviewCol = null;
      SoundFX.playCancel();
      rebuildPreviewPath();
      return;
    }
    if (uiState.waypoints.length > 0) {
      uiState.waypoints.pop();
      SoundFX.playCancel();
      rebuildPreviewPath();
    }
  });
  dom.btnRouteCancel.addEventListener('click', function () {
    clearRouteSelection();
    SoundFX.playCancel();
  });

  function handleEmconMasterTrigger(forceSilent) {
    if (!canControlBattle() || dom.btnEmconMobile.disabled) return;
    if (typeof forceSilent === 'boolean' && forceSilent === engine.player.emconSilent) return;
    SoundFX.init();
    if (!engine.toggleMasterEmcon('player', forceSilent)) return;
    syncTutorialUI();
    syncAdvisorUI(true);
    syncFullHUD(true);
  }

  var emconGesture = null;
  var ignoreEmconClick = false;
  var rockerDragThreshold = 7;

  function finishEmconGesture(id, x, y) {
    if (!emconGesture || id !== emconGesture.id) return false;
    var dx = x - emconGesture.x;
    var dy = y - emconGesture.y;
    emconGesture = null;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < rockerDragThreshold) return false;
    if (Math.abs(dy) > Math.abs(dx)) handleEmconMasterTrigger(dy < 0);
    return true;
  }

  dom.btnEmconMobile.addEventListener('click', function (e) {
    if (ignoreEmconClick && e.detail !== 0) {
      ignoreEmconClick = false;
      return;
    }
    handleEmconMasterTrigger();
  });

  if (window.PointerEvent) {
    dom.btnEmconMobile.addEventListener('pointerdown', function (e) {
      if (!e.isPrimary || e.button !== 0) return;
      ignoreEmconClick = false;
      emconGesture = { id: e.pointerId, x: e.clientX, y: e.clientY };
      if (dom.btnEmconMobile.setPointerCapture) dom.btnEmconMobile.setPointerCapture(e.pointerId);
    });
    window.addEventListener('pointerup', function (e) {
      if (finishEmconGesture(e.pointerId, e.clientX, e.clientY)) ignoreEmconClick = true;
    });
    ['pointercancel', 'lostpointercapture'].forEach(function (type) {
      dom.btnEmconMobile.addEventListener(type, function (e) {
        if (emconGesture && emconGesture.id === e.pointerId) emconGesture = null;
      });
    });
  } else {
    dom.btnEmconMobile.addEventListener('touchstart', function (e) {
      if (emconGesture) return;
      var touch = e.changedTouches[0];
      emconGesture = { id: touch.identifier, x: touch.clientX, y: touch.clientY };
    });
    dom.btnEmconMobile.addEventListener('touchmove', function (e) {
      var touch = getEmconTouch(e.changedTouches);
      if (touch && Math.abs(touch.clientY - emconGesture.y) >= rockerDragThreshold) e.preventDefault();
    }, { passive: false });
    dom.btnEmconMobile.addEventListener('touchend', function (e) {
      var touch = getEmconTouch(e.changedTouches);
      if (touch && finishEmconGesture(touch.identifier, touch.clientX, touch.clientY)) e.preventDefault();
    }, { passive: false });
    dom.btnEmconMobile.addEventListener('touchcancel', function (e) {
      if (getEmconTouch(e.changedTouches)) emconGesture = null;
    });
  }

  function getEmconTouch(touches) {
    if (!emconGesture) return null;
    return Array.prototype.find.call(touches, function (touch) { return touch.identifier === emconGesture.id; });
  }

  dom.radarStationList.addEventListener('click', function (e) {
    var btn = e.target.closest('button[data-radar-id]');
    if (!btn) return;
    SoundFX.init();
    engine.toggleRadarEmcon(btn.getAttribute('data-radar-id'));
    syncTutorialUI();
    syncAdvisorUI(true);
    requestAnimationFrame(function () { syncFullHUD(true); });
  });

  dom.btnEndReview.addEventListener('click', function () {
    if (engine.status === 'playing') engine.forceEndMatch('defeat');
    else setDebriefOpen(true);
  });

  dom.btnReplayPlay.addEventListener('click', function () {
    if (engine.replayFrames.length <= 1) return;
    if (uiState.replayPlaying) {
      uiState.replayPlaying = false;
      dom.btnReplayPlay.textContent = '播放复盘';
    } else {
      if (uiState.replayFrameIndex === null || uiState.replayFrameIndex >= engine.replayFrames.length - 1) {
        uiState.replayFrameIndex = 0;
      }
      uiState.replayPlaying = true;
      uiState.replayAccum = 0;
      dom.btnReplayPlay.textContent = '暂停复盘';
    }
  });

  dom.replaySlider.addEventListener('input', function () {
    uiState.replayPlaying = false;
    dom.btnReplayPlay.textContent = '播放复盘';
    uiState.replayFrameIndex = parseInt(dom.replaySlider.value, 10) || 0;
    updateReplayTimeLabel();
  });

  dom.btnShowDebrief.addEventListener('click', function () { setDebriefOpen(true); });
  dom.btnPeekMap.addEventListener('click', function () { setDebriefOpen(false); });

  dom.btnExportPng.addEventListener('click', function () {
    try {
      DossierExporter.downloadDossierPNG(engine);
      dom.exportToast.textContent = '已生成 PNG 战报';
      dom.exportToast.classList.remove('hidden');
      SoundFX.playDiscovery();
    } catch (err) {
      dom.exportToast.textContent = '导出失败：' + (err && err.message ? err.message : '未知错误');
      dom.exportToast.classList.remove('hidden');
    }
  });

  dom.tutGradBar.addEventListener('click', function (e) {
    var btn = e.target.closest('button[data-grad-era]');
    if (!btn) return;
    var targetEra = btn.getAttribute('data-grad-era');
    if (targetEra) startScenario(targetEra);
  });

  function nextEraId(scenarioId) {
    var order = ['era1980', 'era2008', 'era2026'];
    return order[(order.indexOf(scenarioId) + 1) % order.length];
  }

  dom.btnNextEra.addEventListener('click', function () { startScenario(nextEraId(engine.scenarioId)); });
  dom.btnReplayAgain.addEventListener('click', function () { startScenario(engine.scenarioId, { skipBrief: true }); });

  document.addEventListener('touchstart', function () {
    document.documentElement.removeAttribute('data-keyboard-navigation');
  }, { capture: true, passive: true });
  document.addEventListener('mousedown', function (e) {
    document.documentElement.removeAttribute('data-keyboard-navigation');
    if (e.button !== 0 || !(e.target instanceof Element) || !e.target.closest('button, summary')) return;
    e.preventDefault();
    if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
  }, true);

  window.addEventListener('keydown', function (e) {
    if (e.key === 'Tab') document.documentElement.setAttribute('data-keyboard-navigation', '');
    if (e.key === ' ') {
      e.preventDefault();
      if (!e.repeat && canControlBattle()) togglePause();
      return;
    }
    if (isHelpOpen()) {
      if (e.key === 'Escape') { e.preventDefault(); closeBattleHelp(); }
      return;
    }
    if (e.target && e.target.tagName === 'INPUT') return;
    if (uiState.perkModalOpen) {
      if (e.key === 'Escape') { e.preventDefault(); closePerkModal(); }
      return;
    }
    var focusedControl = e.target instanceof Element && e.target.closest('button, summary');
    if (inTitleScreen) {
      if (!focusedControl && e.key === 'Enter') { e.preventDefault(); startScenario('eraTutorial'); }
      return;
    }
    if (uiState.eraBriefOpen) {
      if (e.key === 'Escape' || (!focusedControl && e.key === 'Enter')) { e.preventDefault(); closeEraBriefModal(); }
      return;
    }
    if (!dom.debriefModal.classList.contains('hidden')) {
      if (e.key === 'Escape') {
        e.preventDefault();
        var exportPreview = $('save-dossier-modal');
        if (exportPreview && !exportPreview.classList.contains('hidden')) {
          $('btn-close-save-dossier').click();
          dom.btnExportPng.focus({ preventScroll: true });
        } else {
          setDebriefOpen(false);
        }
      }
      return;
    }
    if (focusedControl && e.key === 'Enter') return;
    if (e.key === '1') selectCard('satellite');
    else if (e.key === '2') selectCard('stealth');
    else if (e.key === '3') selectCard('recon');
    else if (e.key === '4') selectCard('decoy');
    else if (e.key === 'e' || e.key === 'E') handleEmconMasterTrigger();
    else if (e.key === 'm' || e.key === 'M') updateMuteButtonVisual(SoundFX.toggleMute());
    else if (e.key === 'b' || e.key === 'B') { SoundFX.init(); updateBgmButtonVisual(SoundFX.toggleBgm()); }
    else if (e.key === 'Enter') {
      if (uiState.selectedCardId && (uiState.waypoints.length > 0 || typeof uiState.satPreviewCol === 'number')) {
        e.preventDefault();
        commitRouteLaunch();
      }
    } else if (e.key === 'Escape') {
      if (dom.battleMenu.open) dom.battleMenu.open = false;
      else clearRouteSelection();
    }
  });

  dom.battleMenu.addEventListener('click', function (event) {
    var control = event.target.closest('button');
    if (!control || (dom.battleDiagnostics.contains(control) && control !== dom.btnEndReview)) return;
    dom.battleMenu.open = false;
  });
  document.addEventListener('click', function (event) {
    if (dom.battleMenu.open && !dom.battleMenu.contains(event.target)) dom.battleMenu.open = false;
  });
  dom.battleDiagnostics.addEventListener('toggle', function () {
    if (dom.battleMenu.open && dom.battleDiagnostics.open) {
      spectrumRenderer.resize();
      renderRadarStationList();
    }
  });
  dom.battleMenu.addEventListener('toggle', function () {
    if (dom.battleMenu.open && dom.battleDiagnostics.open) {
      spectrumRenderer.resize();
      renderRadarStationList();
    }
  });

  if (window.ResizeObserver) {
    var mapSizeObserver = new ResizeObserver(function () { renderer.resize(); });
    mapSizeObserver.observe(dom.battleMap);
    if (clock7Seg) {
      var clockSizeObserver = new ResizeObserver(function () { clock7Seg.resize(); });
      clockSizeObserver.observe(dom.clock7SegCanvas);
    }
  }
  window.addEventListener('resize', resizeAllRenderers);
  window.addEventListener('orientationchange', function () { setTimeout(resizeAllRenderers, 120); });

  // =========================================================================
  // POST-MATCH FULL FOG REVEAL & REPLAY SETUP
  // =========================================================================
  function setDebriefOpen(open) {
    dom.debriefModal.classList.toggle('hidden', !open);
    syncBattleInert();
    var focusTarget = open ? dom.debriefTitle : dom.btnShowDebrief;
    focusTarget.focus({ preventScroll: true });
  }

  function enterPostMatchReplay(summary) {
    clearRouteSelection();
    syncAdvisorUI(true);

    var totalFrames = Math.max(1, engine.replayFrames.length);
    uiState.replayFrameIndex = totalFrames - 1;
    uiState.replayPlaying = false;

    dom.missionBanner.classList.remove('hidden');
    dom.missionBannerText.textContent = '复盘 · 拖动时间轴回看战局';
    dom.replaySlider.min = '0';
    dom.replaySlider.max = String(totalFrames - 1);
    dom.replaySlider.value = String(totalFrames - 1);
    dom.btnReplayPlay.textContent = '播放复盘';
    updateReplayTimeLabel();
    dom.replayBar.classList.remove('hidden');

    var isWin = summary.outcome === 'victory';
    dom.debriefOutcomeBadge.textContent = isWin ? (summary.isTutorial ? '教学完成' : '任务完成') : '任务失利';
    dom.debriefOutcomeBadge.classList.toggle('lose', !isWin);
    dom.debriefTitle.textContent = summary.isTutorial ? '30秒教学' : summary.year + ' · ' + summary.title;
    dom.debriefRank.textContent = summary.rank;
    dom.debriefMedal.textContent = summary.medalTitle;
    dom.debriefDuration.textContent = summary.durationStr;
    dom.debriefShadow.textContent = summary.shadowRatio + '%';
    dom.debriefRadars.textContent = summary.enemyRadarsDestroyed + ' 座';
    dom.debriefSaturations.textContent = summary.channelSaturations + ' 次';
    dom.debriefEmcon.textContent = summary.emconDodges + ' 次';
    dom.debriefHqHp.textContent = summary.playerHqHp + '%';
    dom.debriefQuote.textContent = (summary.debriefQuote || '').replace(/^【[^】]+】/, '').trim();
    dom.debriefHistoryNote.textContent = summary.historyNote || '';
    dom.debriefNotes.open = false;
    dom.tutGradBar.open = false;
    dom.debriefModal.querySelector('.debrief-content').scrollTop = 0;

    var showGrad = !!(summary.isTutorial && isWin);
    dom.tutGradBar.classList.toggle('hidden', !showGrad);
    var next = ScenariosData.getScenarioById(nextEraId(summary.scenarioId));
    dom.btnNextEra.textContent = (summary.scenarioId === 'era2026' ? '重回 ' : '进入 ') + next.year;
    dom.exportToast.classList.add('hidden');
    setDebriefOpen(true);
  }

  function updateReplayTimeLabel() {
    var frames = engine.replayFrames;
    if (!frames || frames.length === 0) return;
    var idx = Math.max(0, Math.min(frames.length - 1, uiState.replayFrameIndex || 0));
    sameText(dom.replayTimeLabel, formatSec(frames[idx].time));
  }

  function formatSec(sec) {
    var s = Math.max(0, Math.floor(sec));
    var m = Math.floor(s / 60);
    var r = s % 60;
    return (m < 10 ? '0' : '') + m + ':' + (r < 10 ? '0' : '') + r;
  }

  // =========================================================================
  // HUD TELEMETRY (LEAN 60fps — NO UNNECESSARY HIDDEN DOM REBUILDS!)
  // =========================================================================
  function updateHoverTelemetry(h) {
    if (!dom.hoverHexInfo || !dom.battleMenu.open || !dom.battleDiagnostics.open) return;
    if (!h) {
      sameText(dom.hoverHexInfo, '点选目标格自动规划绕山航线');
      return;
    }
    var elev = engine.getElev(h.col, h.row);
    var meta = ScenariosData.ELEV_META[elev] || ScenariosData.ELEV_META[0];
    var k = HexGrid.keyOf(h.col, h.row);
    var label = HexGrid.hexLabel(h.col, h.row);
    var tags = [];

    if (engine.player.radarField && engine.player.radarField.shadowed.has(k)) tags.push('己方盲区');
    else if (engine.player.radarField && engine.player.radarField.visible.has(k)) tags.push('己方覆盖');

    var knownEnemyRadars = engine.enemy.radars.filter(function (r) {
      return r.alive && r.active && (engine.fogRevealed || r.revealedToEnemy);
    });
    if (knownEnemyRadars.length > 0) {
      var netKey = engine.scenarioId + '|' + knownEnemyRadars.map(function (r) { return r.id + ':' + r.col + ',' + r.row; }).join(';');
      if (netKey !== hoverNetCacheKey) {
        hoverNetCacheKey = netKey;
        hoverNetCache = HexGrid.computeFactionRadarNetwork(engine.gridApi, knownEnemyRadars, engine.scenario.enemyConfig.multiStatic);
      }
      if (hoverNetCache.shadowed.has(k)) tags.push('敌山影安全道');
      else if (hoverNetCache.visible.has(k)) tags.push('敌雷达照射');
    }

    var fogState = engine.player.fog[k] ? engine.player.fog[k].state : 'unknown';
    if (!engine.fogRevealed && fogState === 'unknown') tags.push('迷雾');

    sameText(dom.hoverHexInfo, label + ' · ' + meta.name + (tags.length ? ' · ' + tags.join('/') : ''));
  }

  function syncBattleStatus(threat) {
    var status = '直接点地图侦察东岸';
    var detail = '';
    var hq = engine.player.hq;
    var baseThreat = engine.scenarioId === 'era1980' && engine.units.some(function (unit) {
      if (unit.faction !== 'enemy' || unit.cardId !== 'stealth' || !unit.alive || unit.returning || unit.hasStruck || unit.seadTargetRadarId) return false;
      var destination = unit.path[unit.path.length - 1];
      return destination.col === hq.col && destination.row === hq.row;
    });
    var hazard = threat || baseThreat;
    var guideCol = engine.player.cfg.recommendedSatCol;
    var scanGuide = typeof guideCol === 'number';
    var radarGuide = engine.scenarioId === 'era2026';

    if (uiState.paused) {
      status = '战场已暂停';
    } else if (threat) {
      status = '反辐射导弹锁定！';
      detail = '立刻关雷达';
    } else if (engine.interlockBannerTimer > 0) {
      status = '天网联锁瓦解！';
      detail = '山影已恢复';
    } else if (!dom.routeHud.classList.contains('hidden')) {
      status = uiState.selectedCardId === 'satellite' ? '扫描区已选定' : '山影航线已规划';
      detail = uiState.routeRisk;
      hazard = hazard || !!detail;
    } else if (uiState.selectedCardId) {
      status = uiState.selectedCardId === 'satellite' ? '点东岸选扫描列' : '点地图目标出击';
      if (scanGuide && uiState.selectedCardId === 'satellite') {
        detail = '推荐 ' + HexGrid.hexLabel(guideCol, 0)[0] + ' 列';
      }
    } else if (engine.aiAutoPilot) {
      status = engine.cheatMode ? 'AI托管 + 外挂生效中' : 'AI 全自动托管中';
      detail = '随时可接管';
    } else if (baseThreat) {
      status = '敌机逼近我方基地';
      if (engine.player.radars.some(function (radar) { return radar.alive; })) {
        detail = engine.player.emconSilent ? '快开雷达' : '雷达拦截中';
      }
    } else if (battleNotice && engine.time < battleNotice.until) {
      status = battleNotice.text;
    } else if ((scanGuide || radarGuide) && engine.satellites.some(function (sat) { return sat.faction === 'player'; })) {
      status = '卫星正在扫描东岸';
    } else if (scanGuide && !engine.enemy.hq.revealedToEnemy) {
      status = (engine.player.satChargesRemaining > 0 || engine.cheatMode) ? '点东岸用卫星扫雾' : '点东岸派侦察找基地';
    } else if (radarGuide) {
      var aliveRadars = engine.enemy.radars.filter(function (radar) { return radar.alive; });
      var radarsToDisable = aliveRadars.length - 1;
      if (radarsToDisable <= 0) {
        status = '联锁已解除';
        detail = engine.enemy.hq.revealedToEnemy ? '直点基地斩首' : '侦察找基地';
      } else if (aliveRadars.some(function (radar) { return radar.revealedToEnemy; })) {
        status = '诱饵掩护拆雷达';
        detail = '剩 ' + radarsToDisable + ' 座';
      } else {
        status = (engine.player.satChargesRemaining > 0 || engine.cheatMode) ? '点东岸扫雾找雷达' : '派侦察找敌雷达';
      }
    } else if (engine.enemy.hq.revealedToEnemy) {
      status = '直点敌方基地突袭';
    } else {
      status = '直点东岸探查敌阵';
    }

    sameText(dom.statusMain, status);
    sameText(dom.statusDetail, detail);
    dom.battleTape.classList.toggle('is-threat', threat || baseThreat);
    dom.battleTape.classList.toggle('has-hazard', hazard);
  }

  function syncFullHUD(forceRadarList) {
    var timeStr = formatSec(engine.time);
    sameText(dom.hdrTimer, timeStr);
    if (clock7Seg) {
      clock7Seg.render(timeStr, uiState.paused || Math.floor(engine.time * 2) % 2 === 0);
    }

    var pHpStr = engine.player.hq.hp + '%';
    sameText(dom.hdrPlayerHqHp, pHpStr);
    if (dom.hdrPlayerHqBar.style.width !== pHpStr) dom.hdrPlayerHqBar.style.width = Math.max(0, engine.player.hq.hp) + '%';

    var enemyKnown = engine.fogRevealed || engine.enemy.hq.revealedToEnemy;
    var eHpStr = enemyKnown ? (engine.enemy.hq.hp + '%') : '未知';
    sameText(dom.hdrEnemyHqHp, eHpStr);
    var eBarW = enemyKnown ? (Math.max(0, engine.enemy.hq.hp) + '%') : '100%';
    if (dom.hdrEnemyHqBar.style.width !== eBarW) dom.hdrEnemyHqBar.style.width = eBarW;
    dom.hdrEnemyHqBar.parentElement.parentElement.classList.toggle('is-unknown', !enemyKnown);

    dom.btnRedeploy.disabled = !engine.canRelocate || engine.status !== 'playing';

    var ap = engine.player.ap;
    var spec = engine.getSpectrumState();
    var elintPct = spec.silent ? 0 : Math.round(spec.maxElint * 100);
    var hasRadar = engine.player.radars.some(function (radar) { return radar.alive; });
    var radarOn = hasRadar && !spec.silent;
    var seadAlert = radarOn && spec.hasSeadThreat;

    if (dialAp && !dom.battleUi.classList.contains('reference-ready')) dialAp.setValue(ap, false);
    sameText(dom.apValue, engine.cheatMode ? '∞' : ap.toFixed(1));

    // Satellite Charge & Lock Indicator
    var satMax = engine.player.satChargesMax;
    var satRem = engine.player.satChargesRemaining;
    var satCardEl = dom.cards.satellite;
    if (satCardEl && dom.satCost && dom.satRole) {
      if (engine.cheatMode) {
        satCardEl.classList.remove('locked-era');
        sameText(dom.satCost, '外挂∞');
        sameText(dom.satRole, '全图透雾扫描');
      } else if (engine.isTutorial) {
        satCardEl.classList.remove('locked-era');
        sameText(dom.satCost, '3 能量');
        sameText(dom.satRole, '透雾扫盲区');
      } else if (satMax <= 0) {
        satCardEl.classList.add('locked-era');
        sameText(dom.satCost, '无卫星');
        sameText(dom.satRole, '1980无卫星链');
      } else if (satRem <= 0) {
        satCardEl.classList.add('locked-era');
        sameText(dom.satCost, '已用完');
        sameText(dom.satRole, '次数已用尽');
      } else {
        satCardEl.classList.remove('locked-era');
        sameText(dom.satCost, '3能·剩' + satRem);
        sameText(dom.satRole, '透雾·剩 ' + satRem + ' 次');
      }
    }

    var cardIds = ['recon', 'stealth', 'decoy', 'satellite'];
    for (var i = 0; i < cardIds.length; i++) {
      var id = cardIds[i];
      var check = engine.canLaunchCard('player', id);
      var cd = engine.player.cooldowns[id] || 0;
      dom.cards[id].classList.toggle('disabled', !check.ok);
      dom.cards[id].setAttribute('aria-disabled', String(!check.ok));
      var cooling = cd > 0.05 && !(id === 'satellite' && !engine.cheatMode && (satMax <= 0 || satRem <= 0));
      dom.cards[id].classList.toggle('is-cooling', cooling);
      if (cooling) {
        sameText(dom.cds[id], Math.ceil(cd) + '秒');
        dom.cds[id].classList.remove('hidden');
      } else {
        dom.cds[id].classList.add('hidden');
      }
    }

    var isSilent = engine.player.emconSilent;
    dom.btnEmconMobile.classList.toggle('silent', !radarOn);
    dom.btnEmconMobile.classList.toggle('sead-flash', seadAlert);
    dom.btnEmconMobile.setAttribute('aria-checked', String(radarOn));
    dom.btnEmconMobile.disabled = engine.status !== 'playing' || !hasRadar;
    var radarLabel = radarOn ? '雷达开机' : (hasRadar ? '雷达静默' : '雷达离线');
    sameText(dom.btnEmconMobile.querySelector('.hw-emcon-txt'), seadAlert ? '关闭雷达！' : radarLabel);

    syncBattleStatus(seadAlert);
    var route = !dom.routeHud.classList.contains('hidden');
    var replay = engine.status !== 'playing';
    syncDeckVisibility(route, replay);

    referenceSkin.paint({
      scenario: engine.scenarioId,
      playerHp: engine.player.hq.hp,
      enemyHp: enemyKnown ? engine.enemy.hq.hp : null,
      energy: ap.toFixed(1),
      route: route,
      replay: replay
    });

    // Only update heavy diagnostics panel DOM when the menu + diagnostics are actually open!
    if (forceRadarList || (dom.battleMenu.open && dom.battleDiagnostics.open)) {
      sameText(dom.elintValueDesktop, spec.silent ? '静默' : (seadAlert ? '来袭' : elintPct + '%'));
      var cfg = engine.scenario.playerConfig;
      sameText(dom.radarNetTech, cfg.radarType + ' · ' + cfg.trackChannels + '通道');

      if (dom.multistaticPill) {
        if (cfg.multiStatic) {
          var msOn = !!(engine.player.radarField && engine.player.radarField.multiStaticActive);
          sameText(dom.multistaticPill, msOn ? '多基地联锁' : '待联锁');
          dom.multistaticPill.classList.toggle('active', msOn);
        } else {
          sameText(dom.multistaticPill, '单站模式');
          dom.multistaticPill.classList.remove('active');
        }
      }

      if (dom.spectrumPill) {
        dom.spectrumPill.classList.toggle('silent', spec.silent);
        dom.spectrumPill.classList.toggle('alert', seadAlert);
        sameText(dom.spectrumPill, spec.silent ? '静默' : (seadAlert ? '雷达被锁定' : '扫描中'));
      }

      if (forceRadarList || engine.time - lastRadarListTime >= 0.45) {
        lastRadarListTime = engine.time;
        renderRadarStationList();
      }

      var fp = engine.logs.length > 0 ? (engine.logs[0].time + engine.logs[0].text + engine.logs.length) : '';
      if (fp !== lastLogFingerprint) {
        lastLogFingerprint = fp;
        renderCombatLog();
      }
    }

    syncAdvisorUI(false);
    updateCardSelectionStyles();
    syncSpeedAndPauseUI();

    // Adaptive Procedural BGM Mood
    if (inTitleScreen) {
      SoundFX.setBgmState('title', titleMusicScenario);
    } else if (engine.status === 'playing') {
      if (isSilent) {
        SoundFX.setBgmState('emcon', engine.scenarioId);
      } else {
        var hostileDetected = engine.units.some(function (u) {
          return u.alive && u.faction === 'enemy' && (u.detectedByEnemy || u.tutorialSead);
        });
        var is2026NetCombat = (engine.scenarioId === 'era2026' && spec.multiStatic && engine.units.length > 0);
        if (seadAlert || hostileDetected || is2026NetCombat) SoundFX.setBgmState('alert', engine.scenarioId);
        else SoundFX.setBgmState('tactical', engine.scenarioId);
      }
    }
  }

  function renderRadarStationList() {
    if (!dom.radarStationList) return;
    var html = '';
    for (var i = 0; i < engine.player.radars.length; i++) {
      var r = engine.player.radars[i];
      var expPct = Math.round((r.elintExposure || 0) * 100);
      var locked = r.active ? (r.lockedUnitIds ? r.lockedUnitIds.length : 0) : 0;
      var hotClass = expPct >= 65 ? ' hot' : '';

      var ledHtml = '<span class="rr-leds">';
      for (var c = 0; c < r.trackChannels; c++) {
        var cls = 'rr-led';
        if (r.alive && r.active) {
          if (c < locked) cls += r.saturatedTimer > 0 ? ' sat' : ' locked';
          else cls += ' idle';
        }
        ledHtml += '<span class="' + cls + '"></span>';
      }
      ledHtml += '</span>';

      html += '<div class="radar-row' + (r.alive ? '' : ' dead') + '">';
      html += '<div class="rr-left">';
      html += '<span class="rr-code">' + r.code + '</span>';
      html += ledHtml;
      html += !r.alive ? '<span class="rr-elint">已损毁</span>' : '<span class="rr-elint' + hotClass + '">暴露' + expPct + '%</span>';
      html += '</div>';
      if (r.alive) {
        html += '<button type="button" class="rr-btn' + (r.active ? '' : ' silent') + '" data-radar-id="' + r.id + '">' +
          (r.active ? '开机' : '静默') + '</button>';
      }
      html += '</div>';
    }
    dom.radarStationList.innerHTML = html;
  }

  function renderCombatLog() {
    if (!dom.combatLog) return;
    var html = '';
    var count = Math.min(engine.logs.length, 20);
    for (var i = 0; i < count; i++) {
      var item = engine.logs[i];
      html += '<div class="log-entry ' + item.tone + '"><span class="log-ts">' + item.time + '</span>' + escapeHtml(item.text) + '</div>';
    }
    dom.combatLog.innerHTML = html;
  }

  function escapeHtml(str) {
    return String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  // =========================================================================
  // MAIN ANIMATION LOOP
  // =========================================================================
  var lastTs = performance.now();

  function tick(now) {
    var dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
    lastTs = now;

    if (inTitleScreen) {
      if (titleDiorama) titleDiorama.render(dt);
      if (miniScope) miniScope.render(dt);
    } else {
      if (engine.status === 'playing') {
        var targetScale = getBattleTimeScale();
        if (targetScale <= uiState.simTimeScale) {
          uiState.simTimeScale = targetScale;
        } else {
          uiState.simTimeScale += (targetScale - uiState.simTimeScale) * Math.min(1, dt * 8.5);
          if (targetScale - uiState.simTimeScale < 0.015) uiState.simTimeScale = targetScale;
        }
        var simDt = dt * uiState.simTimeScale;
        if (simDt > 0.0001) {
          engine.step(simDt);
        }
      } else if (!isHelpOpen() && uiState.replayPlaying && engine.replayFrames.length > 1) {
        uiState.replayAccum += dt * 8;
        if (uiState.replayAccum >= 1) {
          var adv = Math.floor(uiState.replayAccum);
          uiState.replayAccum -= adv;
          uiState.replayFrameIndex = Math.min(engine.replayFrames.length - 1, (uiState.replayFrameIndex || 0) + adv);
          dom.replaySlider.value = String(uiState.replayFrameIndex);
          updateReplayTimeLabel();
          if (uiState.replayFrameIndex >= engine.replayFrames.length - 1) {
            uiState.replayPlaying = false;
            dom.btnReplayPlay.textContent = '重播复盘';
          }
        }
      }
      syncFullHUD(false);
      renderer.render(engine, uiState, referenceSkin.usesChart(engine.scenarioId));
      if (dom.battleMenu.open && dom.battleDiagnostics.open) {
        spectrumRenderer.render(engine.getSpectrumState(), uiState.paused ? 0 : dt * Math.max(0.22, uiState.simTimeScale));
      }
      if (dialAp && !dom.battleUi.classList.contains('reference-ready')) dialAp.render(dt);
    }

    requestAnimationFrame(tick);
  }

  window.__RADAR_SHADOW_APP__ = {
    engine: engine,
    renderer: renderer,
    spectrumRenderer: spectrumRenderer,
    audio: SoundFX,
    toyBridge: ToyBridge,
    startScenario: startScenario,
    selectCard: selectCard,
    plotTargetHex: plotTargetHex,
    commitRouteLaunch: commitRouteLaunch,
    toggleEmcon: handleEmconMasterTrigger,
    togglePause: togglePause,
    setPaused: setPaused,
    toggleAiHint: toggleAiHint,
    triggerAiStrike: triggerAiOneClickStrike,
    toggleAiAutoPilot: toggleAiAutoPilot,
    toggleCheatMode: toggleCheatMode,
    setDifficultyMode: setDifficultyMode,
    getAdvice: function () { return engine.getTacticalAdvice(); },
    toggleAutoEmcon: handleAutoEmconToggle,
    openEraBrief: openEraBriefModal,
    dismissEraBrief: closeEraBriefModal,
    openPerkModal: openPerkModal,
    closePerkModal: closePerkModal,
    toggleBgm: function () {
      SoundFX.init();
      var m = SoundFX.toggleBgm();
      updateBgmButtonVisual(m);
      return m;
    },
    getState: function () {
      return {
        inTitleScreen: inTitleScreen,
        scenarioId: engine.scenarioId,
        difficultyMode: engine.difficultyMode,
        isTutorial: engine.isTutorial,
        tutorialStep: engine.tutorial ? engine.tutorial.step : null,
        seadDeflected: engine.tutorial ? !!engine.tutorial.seadDeflected : false,
        status: engine.status,
        fogRevealed: engine.fogRevealed,
        time: engine.time,
        paused: uiState.paused,
        eraBriefOpen: uiState.eraBriefOpen,
        perkModalOpen: uiState.perkModalOpen,
        perkUnlocked: isAiCommanderUnlocked(),
        aiHintEnabled: uiState.aiHintEnabled,
        aiAutoPilot: engine.aiAutoPilot,
        cheatMode: engine.cheatMode,
        instantLaunch: uiState.instantLaunch,
        freeAiTrialLeft: freeAiTrialLeft,
        slowMoActive: uiState.slowMoActive,
        simTimeScale: uiState.simTimeScale,
        autoEmconEnabled: engine.autoEmconEnabled,
        satChargesMax: engine.player.satChargesMax,
        satChargesRemaining: engine.player.satChargesRemaining,
        playerAp: engine.player.ap,
        playerEmconSilent: engine.player.emconSilent,
        unitsCount: engine.units.length,
        selectedCardId: uiState.selectedCardId,
        waypointsCount: uiState.waypoints.length,
        satPreviewCol: uiState.satPreviewCol,
        advice: currentAdvice
      };
    }
  };

  (function detectFlexGap() {
    try {
      var flex = document.createElement('div');
      flex.style.display = 'flex';
      flex.style.flexDirection = 'column';
      flex.style.rowGap = '1px';
      flex.appendChild(document.createElement('div'));
      flex.appendChild(document.createElement('div'));
      document.body.appendChild(flex);
      var ok = flex.scrollHeight === 1;
      document.body.removeChild(flex);
      if (!ok) document.documentElement.classList.add('no-flex-gap');
    } catch (e) {}
  })();

  syncDifficultyUI();
  updateBgmButtonVisual(SoundFX.isBgmMuted());
  SoundFX.setBgmState('title', titleMusicScenario);
  syncPerkUI();
  syncFullHUD(true);
  if (ToyBridge && !ToyBridge.observeSafeArea(applyToySafeArea)) {
    document.getElementById('toy-sdk').addEventListener('load', function () {
      ToyBridge.observeSafeArea(applyToySafeArea);
      syncPerkUI();
    }, { once: true });
  }
  requestAnimationFrame(tick);
})();
