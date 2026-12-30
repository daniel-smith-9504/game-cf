/* ============================================================================
 * 雷达暗影：1980→2026  |  js/engine.js
 * Pure Headless-Capable Tactical Hex-Grid Radar Shadow Wargame Engine
 * Handles 3-Step 25s Playable Onboarding, Auto-Optimal Mountain-Shadow Routing,
 * 3-Tier Route Risk & Survival Estimator, Live AI Tactical Advisor,
 * Optional Auto-EMCON Co-Pilot, Authentic Era Finite Satellite Charges,
 * Real LOS Shadows, Mutual Fog, EMCON SEAD Deflection, Saturation & Replay
 * ============================================================================ */
(function (root) {
  'use strict';

  var HexGrid = (typeof module !== 'undefined' && module.exports)
    ? require('./hex.js')
    : root.HexGrid;
  var ScenariosData = (typeof module !== 'undefined' && module.exports)
    ? require('./scenarios.js')
    : root.ScenariosData;
  var TacticalAI = (typeof module !== 'undefined' && module.exports)
    ? require('./ai.js').TacticalAI
    : root.TacticalAI;

  function createRng(seed) {
    var a = (seed >>> 0) || 1337;
    return function () {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  class RadarShadowEngine {
    constructor(options) {
      var opts = options || {};
      this.onEvent = typeof opts.onEvent === 'function' ? opts.onEvent : function () {};
      this.cols = ScenariosData.COLS;
      this.rows = ScenariosData.ROWS;
      this.difficultyMode = opts.difficultyMode === 'hardcore' ? 'hardcore' : 'casual';
      this.ai = new TacticalAI(this);

      var self = this;
      this.gridApi = {
        cols: this.cols,
        rows: this.rows,
        getElev: function (c, r) { return self.getElev(c, r); }
      };

      this.initMatch(opts.scenarioId || 'eraTutorial', opts.seed || Date.now());
    }

    initMatch(scenarioId, seed) {
      this.scenario = ScenariosData.getScenarioById(scenarioId);
      this.scenarioId = this.scenario.id;
      this.isTutorial = !!this.scenario.isTutorial;
      this.seed = (typeof seed === 'number' ? seed : Date.now()) >>> 0;
      this.rand = createRng(this.seed);

      this.time = 0;
      this.status = 'playing'; // 'playing' | 'victory' | 'defeat'
      this.fogRevealed = false;
      this.canRelocate = !this.isTutorial;
      this.nextId = 1;
      this.screenShake = 0;
      this.hitstopTimer = 0;
      this.interlockBannerTimer = 0;

      // Auto-Dodge-Missile Shield, AI Full Auto-Pilot & Sandbox Cheat Mode (synced by main.js)
      this.autoEmconEnabled = false;
      this.autoEmconRestoreTimer = 0;
      this.autoEmconSilencedByAi = false;
      this.aiAutoPilot = false;
      this.aiAutoPilotTimer = 0.6;
      this.cheatMode = false;
      this._enemyMultiStaticWasActive = false;

      this.terrain = [];
      for (var r = 0; r < this.rows; r++) {
        this.terrain.push(this.scenario.terrain[r].slice());
      }

      this.player = this._createFaction('player', this.scenario.playerConfig);
      this.enemy = this._createFaction('enemy', this.scenario.enemyConfig);

      this._sanitizeTerrainAndRidges();

      this.units = [];
      this.missiles = [];
      this.satellites = [];
      this.effects = [];
      this.logs = [];

      this.recordedTrails = [];
      this.replayFrames = [];
      this.replayFrameTimer = 0;

      this.stats = {
        playerSorties: 0,
        enemySorties: 0,
        playerReconLaunched: 0,
        playerStealthLaunched: 0,
        playerDecoysLaunched: 0,
        playerSatellitesUsed: 0,
        enemyRadarsDestroyed: 0,
        playerRadarsDestroyed: 0,
        enemyUnitsShotDown: 0,
        playerUnitsLost: 0,
        channelSaturations: 0,
        emconDodges: 0,
        autoEmconTriggers: 0,
        shadowTicks: 0,
        totalFlightTicks: 0,
        shadowTimeInRange: 0,
        totalTimeInRange: 0,
        shadowTimeTotal: 0,
        flightTimeTotal: 0,
        playerHqDamageTaken: 0,
        enemyHqDamageDealt: 0
      };

      // Streamlined 3-Step 25-Second Playable Onboarding (impossible to fail!)
      if (this.isTutorial) {
        var tc = this.scenario.tutorialConfig;
        this.tutorial = {
          active: true,
          step: 1,
          completed: false,
          advanceDelay: 0,
          pendingNextStep: null,
          satRevealedDone: false,
          enemyRadarDestroyed: false,
          seadSpawned: false,
          seadUnitId: null,
          seadDeflected: false,
          satTarget: { col: tc.satTargetCol, row: tc.satTargetRow },
          enemyRadarPos: { col: tc.enemyRadarPos.col, row: tc.enemyRadarPos.row },
          enemyHqPos: { col: tc.enemyHqPos.col, row: tc.enemyHqPos.row }
        };
      } else {
        this.tutorial = null;
      }

      this.recomputeRadarFields();
      this.initialEnemyRadarField = this.enemy.radarField;
      this._enemyMultiStaticWasActive = !!(this.enemy.radarField && this.enemy.radarField.multiStaticActive);
      this._initFogOfWar();
      this.ai.reset();
      this._captureReplayFrame();

      if (this.isTutorial) {
        this.addLog('tutorial', '[教学 1/3] 选用卫星，点东岸扫描区，再确认扫描。', 'sat');
      } else {
        this.addLog('start', '[开战] ' + this.scenario.year + '《' + this.scenario.title + '》迷雾展开！', 'info');
      }
      this._emit('match_init', { scenarioId: this.scenarioId, isTutorial: this.isTutorial });
    }

    _createFaction(factionName, cfg) {
      var hqList = cfg.hqPresets;
      var radarList = cfg.radarPresets;
      var hqChoice = hqList[Math.floor(this.rand() * hqList.length)];
      var radarChoice = radarList[Math.floor(this.rand() * radarList.length)];

      var hq = {
        id: factionName + '_hq',
        faction: factionName,
        type: 'hq',
        col: hqChoice.col,
        row: hqChoice.row,
        hp: 100,
        maxHp: 100,
        alive: true,
        revealedToEnemy: false,
        hitFlash: 0
      };

      var radars = [];
      for (var i = 0; i < radarChoice.length; i++) {
        var pos = radarChoice[i];
        radars.push({
          id: factionName + '_radar_' + (i + 1),
          code: (factionName === 'player' ? 'W-' : 'E-') + (i + 1),
          faction: factionName,
          type: 'radar',
          col: pos.col,
          row: pos.row,
          hp: 50,
          maxHp: 50,
          alive: true,
          active: true,
          radarType: cfg.radarType,
          range: cfg.radarRange,
          trackChannels: cfg.trackChannels,
          stealthDetectFactor: cfg.stealthDetectFactor,
          multiStatic: !!cfg.multiStatic,
          meterWave: !!cfg.meterWave,
          samReload: cfg.samReload,
          samCooldown: 0.5,
          samRange: cfg.samRange,
          sweepAngle: this.rand() * Math.PI * 2,
          lockedUnitIds: [],
          detectedUnitIds: [],
          elintExposure: 0,
          revealedToEnemy: false,
          saturatedTimer: 0,
          hitFlash: 0
        });
      }

      var satMax = typeof cfg.satMaxCharges === 'number' ? cfg.satMaxCharges : 0;

      var isCasual = !this.isTutorial && this.difficultyMode !== 'hardcore';
      var regenScale = isCasual ? (factionName === 'player' ? 1.24 : 0.65) : 1.0;

      return {
        name: factionName,
        cfg: cfg,
        ap: Math.min(10, cfg.startAp + (isCasual && factionName === 'player' ? 1.0 : 0)),
        maxAp: 10,
        apRegen: cfg.apRegen * regenScale,
        emconSilent: false,
        satChargesMax: satMax,
        satChargesRemaining: satMax,
        cooldowns: {
          recon: 0,
          stealth: 0,
          decoy: 0,
          satellite: 0
        },
        hq: hq,
        radars: radars,
        radarField: null,
        fog: {},
        elintPings: []
      };
    }

    _sanitizeTerrainAndRidges() {
      var structures = [this.player.hq, this.enemy.hq]
        .concat(this.player.radars)
        .concat(this.enemy.radars);
      for (var i = 0; i < structures.length; i++) {
        var s = structures[i];
        if (this.terrain[s.row][s.col] === 0 || this.terrain[s.row][s.col] === 3) {
          this.terrain[s.row][s.col] = 1;
        }
      }

      if (this.scenarioId === 'era1980') {
        this.terrain[2][9] = 3;
        this.terrain[8][9] = 3;
        this.terrain[5][6] = 3;
      }
    }

    getElev(col, row) {
      if (row < 0 || row >= this.rows || col < 0 || col >= this.cols) return 0;
      return this.terrain[row][col];
    }

    _initFogOfWar() {
      for (var r = 0; r < this.rows; r++) {
        for (var c = 0; c < this.cols; c++) {
          var k = HexGrid.keyOf(c, r);
          this.player.fog[k] = {
            state: c <= 4 ? 'explored' : 'unknown',
            lastSeen: c <= 4 ? 0 : -999
          };
          this.enemy.fog[k] = {
            state: c >= 11 ? 'explored' : 'unknown',
            lastSeen: c >= 11 ? 0 : -999
          };
        }
      }
      this._refreshActiveVision();
    }

    recomputeRadarFields() {
      var pActive = this.player.radars.filter(function (r) { return r.alive && r.active; });
      var eActive = this.enemy.radars.filter(function (r) { return r.alive && r.active; });

      this.player.radarField = HexGrid.computeFactionRadarNetwork(
        this.gridApi,
        pActive,
        this.scenario.playerConfig.multiStatic
      );
      var prevEnemyMs = this._enemyMultiStaticWasActive;
      this.enemy.radarField = HexGrid.computeFactionRadarNetwork(
        this.gridApi,
        eActive,
        this.scenario.enemyConfig.multiStatic
      );
      var curEnemyMs = !!(this.enemy.radarField && this.enemy.radarField.multiStaticActive);
      if (this.scenario.enemyConfig.multiStatic && prevEnemyMs && !curEnemyMs && this.status === 'playing' && this.time > 0.2) {
        var aliveEnemyRadars = this.enemy.radars.filter(function (r) { return r.alive; }).length;
        if (aliveEnemyRadars <= 1) {
          this._enemyMultiStaticWasActive = false;
          this.interlockBannerTimer = 4.2;
          this.hitstopTimer = 0.26;
          this.screenShake = Math.max(this.screenShake, 0.85);
          this.addLog('interlock', '[破网] 敌多基地天网联锁瓦解！山脉盲区大片恢复！', 'good');
          this._emit('interlock_broken', {});
        }
      } else if (curEnemyMs) {
        this._enemyMultiStaticWasActive = true;
      }

      var pAlive = this.player.radars.filter(function (r) { return r.alive; });
      this.player.emconSilent = pAlive.length > 0 && pActive.length === 0;
      var eAlive = this.enemy.radars.filter(function (r) { return r.alive; });
      this.enemy.emconSilent = eAlive.length > 0 && eActive.length === 0;
    }

    setDifficultyMode(mode) {
      this.difficultyMode = mode === 'hardcore' ? 'hardcore' : 'casual';
      this._emit('difficulty_changed', { mode: this.difficultyMode });
      return this.difficultyMode;
    }

    setAutoEmcon(enabled) {
      this.autoEmconEnabled = !!enabled;
      if (!this.autoEmconEnabled) {
        this.autoEmconRestoreTimer = 0;
        this.autoEmconSilencedByAi = false;
      }
      this._emit('auto_emcon_changed', { enabled: this.autoEmconEnabled });
      return this.autoEmconEnabled;
    }

    setAiAutoPilot(enabled) {
      this.aiAutoPilot = !!enabled;
      if (this.aiAutoPilot) {
        this.aiAutoPilotTimer = 0.25;
        if (!this.isTutorial) this.setAutoEmcon(true);
      }
      this._emit('ai_autopilot_changed', { enabled: this.aiAutoPilot });
      return this.aiAutoPilot;
    }

    setCheatMode(enabled) {
      this.cheatMode = !!enabled;
      if (this.cheatMode && this.player) {
        this.player.ap = this.player.maxAp;
        this.player.cooldowns.recon = 0;
        this.player.cooldowns.stealth = 0;
        this.player.cooldowns.decoy = 0;
        this.player.cooldowns.satellite = 0;
        this.player.hq.hp = 100;
        if (this.player.satChargesRemaining < 9) {
          this.player.satChargesRemaining = 99;
        }
      }
      this._emit('cheat_mode_changed', { enabled: this.cheatMode });
      return this.cheatMode;
    }

    executeOneAiMove(fromAutoPilot) {
      if (this.status !== 'playing') return { ok: false, reason: '战局已结束' };
      var adv = this.getTacticalAdvice();
      if (!adv || adv.actionType === 'none') return { ok: false, reason: '暂无可执行指令' };
      if (!adv.affordable) return { ok: false, reason: '能量恢复中，稍候片刻', advice: adv };

      var prefix = fromAutoPilot ? 'AI 托管' : 'AI 一键出击';
      if (adv.actionType === 'emcon') {
        var okE = this.toggleMasterEmcon('player', true);
        if (okE) this._spawnCallout(this.player.hq.col + 1.5, this.player.hq.row - 0.6, prefix + ' · 雷达静默', '#35e0a1');
        return { ok: okE, actionType: 'emcon', summaryText: prefix + '：已关闭雷达诱偏导弹！', advice: adv };
      }
      if (adv.actionType === 'emcon_resume') {
        var okR = this.toggleMasterEmcon('player', false);
        return { ok: okR, actionType: 'emcon_resume', summaryText: prefix + '：威胁解除，雷达恢复开机！', advice: adv };
      }
      if (adv.actionType === 'satellite' && adv.target) {
        var okS = this.launchSatellite('player', adv.target.col);
        if (okS) this._spawnCallout(adv.target.col, 2.2, prefix + ' · 卫星扫雾', '#35e0a1');
        return { ok: okS, actionType: 'satellite', summaryText: prefix + '：已发射卫星扫描东岸！', advice: adv };
      }
      if (adv.actionType === 'route' && adv.cardId && adv.target) {
        var start = { col: this.player.hq.col, row: this.player.hq.row };
        var path = this.computeAutoShadowPath(start, adv.target, adv.cardId);
        var okU = this.launchAirUnit('player', adv.cardId, path);
        if (okU) {
          var cardName = ScenariosData.CARDS[adv.cardId] ? ScenariosData.CARDS[adv.cardId].name : '战机';
          this._spawnCallout(this.player.hq.col + 1.2, this.player.hq.row - 0.5, prefix + ' · ' + cardName, '#f5b335');
        }
        return { ok: okU, actionType: 'route', cardId: adv.cardId, summaryText: prefix + '：' + adv.text, advice: adv };
      }
      return { ok: false, reason: '暂不可执行', advice: adv };
    }

    _updateAiAutoPilot(dt) {
      if (!this.aiAutoPilot || this.status !== 'playing') return;
      this.aiAutoPilotTimer -= dt;
      if (this.aiAutoPilotTimer > 0) return;

      var res = this.executeOneAiMove(true);
      if (res.ok) {
        this.aiAutoPilotTimer = this.cheatMode ? 0.85 : 1.55;
      } else {
        this.aiAutoPilotTimer = 0.55;
      }
    }

    // =========================================================================
    // AUTO-OPTIMAL MOUNTAIN-SHADOW ROUTE PLANNER (1-Tap Friendly!)
    // =========================================================================
    computeAutoShadowPath(start, goal, cardId) {
      var knownEnemyRadars = this.enemy.radars.filter(function (r) {
        return r.alive && r.active && (this.fogRevealed || r.revealedToEnemy);
      }, this);

      if (knownEnemyRadars.length === 0 || cardId === 'decoy') {
        return HexGrid.findPath(start, goal, this.cols, this.rows);
      }

      var knownNet = HexGrid.computeFactionRadarNetwork(
        this.gridApi,
        knownEnemyRadars,
        this.scenario.enemyConfig.multiStatic
      );
      var goalKey = HexGrid.keyOf(goal.col, goal.row);
      var self = this;

      return HexGrid.findPath(start, goal, this.cols, this.rows, function (c, r) {
        var k = HexGrid.keyOf(c, r);
        var cost = 1.0;
        if (knownNet.shadowed.has(k)) {
          cost = 0.22; // Strongly hug emerald mountain-shadow corridor!
        } else if (knownNet.visible.has(k) && k !== goalKey) {
          var cov = knownNet.coverCount.get(k) || 1;
          cost = 7.5 + cov * 2.5; // Strongly detour around known enemy radar cones!
        }
        if (self.getElev(c, r) === 3 && k !== goalKey) {
          cost += 0.14;
        }
        return cost;
      }, 0.22);
    }

    // =========================================================================
    // 3-TIER ROUTE RISK PREVIEW & EXPECTED SURVIVAL PROBABILITY ESTIMATOR
    // =========================================================================
    _getRadarMaxDetectDist(radar, unitRcs, multiStaticActive) {
      if (unitRcs < 0.3) {
        if (radar.meterWave) {
          return radar.range * (multiStaticActive ? 1.0 : 0.85);
        }
        return radar.range * radar.stealthDetectFactor;
      }
      return radar.range * Math.min(1.0, 0.52 + unitRcs * 0.55);
    }

    evaluateRoutePreview(path, cardId) {
      if (!path || path.length === 0) {
        return {
          length: 0,
          shadowRatio: 0,
          exposedHexes: 0,
          shadowedHexes: 0,
          cautionHexes: 0,
          dangerHexes: 0,
          survivalProb: 98,
          segmentRisks: [],
          unknown: true
        };
      }

      var card = ScenariosData.CARDS[cardId] || ScenariosData.CARDS.stealth;
      var unitRcs = card.rcs || 0.5;
      var knownEnemyRadars = this.enemy.radars.filter(function (r) {
        return r.alive && r.active && (this.fogRevealed || r.revealedToEnemy);
      }, this);

      var segmentRisks = [];
      if (knownEnemyRadars.length === 0) {
        // Fog unknown estimation
        var unkSurv = cardId === 'stealth' ? 92 : (cardId === 'decoy' ? 88 : 84);
        var unknownEast = 0;
        for (var u = 1; u < path.length; u++) {
          var uk = HexGrid.keyOf(path[u].col, path[u].row);
          var fog = this.player.fog[uk];
          var isUnk = !this.fogRevealed && (!fog || fog.state === 'unknown') && path[u].col >= 9;
          if (isUnk) {
            unknownEast++;
            segmentRisks.push('caution');
          } else {
            segmentRisks.push('safe');
          }
        }
        unkSurv = Math.max(55, Math.min(96, Math.round(unkSurv - unknownEast * 2.2)));
        return {
          length: Math.max(0, path.length - 1),
          shadowRatio: 100,
          exposedHexes: 0,
          shadowedHexes: 0,
          cautionHexes: unknownEast,
          dangerHexes: 0,
          survivalProb: unkSurv,
          segmentRisks: segmentRisks,
          unknown: true
        };
      }

      var knownNet = HexGrid.computeFactionRadarNetwork(
        this.gridApi,
        knownEnemyRadars,
        this.scenario.enemyConfig.multiStatic
      );
      var multiStatic = !!knownNet.multiStaticActive;

      // Active player decoys airborne soften enemy SAM danger slightly
      var hasActiveDecoy = this.units.some(function (u) {
        return u.alive && u.faction === 'player' && u.isDecoy;
      });
      var decoyBonus = hasActiveDecoy ? 0.55 : 1.0;

      var inRangeCount = 0;
      var shadowedCount = 0;
      var exposedCount = 0;
      var cautionCount = 0;
      var dangerCount = 0;
      var surv = 0.985;

      for (var i = 1; i < path.length; i++) {
        var hex = path[i];
        var k = HexGrid.keyOf(hex.col, hex.row);

        if (knownNet.shadowed.has(k)) {
          inRangeCount++;
          shadowedCount++;
          segmentRisks.push('shadow');
          surv *= 0.996;
          continue;
        }

        if (knownNet.visible.has(k)) {
          inRangeCount++;
          exposedCount++;

          var detectingRadars = 0;
          var samThreatRadars = 0;
          for (var rIdx = 0; rIdx < knownEnemyRadars.length; rIdx++) {
            var rad = knownEnemyRadars[rIdx];
            var dist = HexGrid.hexDistance(rad, hex);
            if (dist > rad.range) continue;

            var hasLos = false;
            if (multiStatic && knownNet.visible.has(k)) {
              hasLos = true;
            } else {
              var per = knownNet.perRadar[rIdx];
              hasLos = !!(per && per.field.visible.has(k));
            }
            if (!hasLos) continue;

            var maxDet = this._getRadarMaxDetectDist(rad, unitRcs, multiStatic);
            if (dist <= maxDet) {
              detectingRadars++;
              if (dist <= rad.samRange + 0.35) {
                samThreatRadars++;
              }
            }
          }

          if (samThreatRadars >= 2 || (samThreatRadars >= 1 && (cardId !== 'stealth' || multiStatic || this.scenario.enemyConfig.meterWave))) {
            dangerCount++;
            segmentRisks.push('danger');
            var lethalStep = cardId === 'stealth' ? 0.16 : (cardId === 'recon' ? 0.22 : 0.18);
            var radarScale = Math.min(2.3, samThreatRadars * (4.2 / Math.max(2.5, this.scenario.enemyConfig.samReload)));
            surv *= Math.max(0.45, 1 - lethalStep * radarScale * decoyBonus);
          } else {
            cautionCount++;
            segmentRisks.push('caution');
            var cautionStep = detectingRadars > 0 ? (0.095 * decoyBonus) : 0.025;
            surv *= (1 - cautionStep);
          }
        } else {
          segmentRisks.push('safe');
        }
      }

      var shadowRatio = inRangeCount === 0
        ? 100
        : Math.round((shadowedCount / inRangeCount) * 100);

      // Decoy swarm mission is channel saturation; cap floor gently
      var survivalProb = Math.max(12, Math.min(99, Math.round(surv * 100)));

      return {
        length: Math.max(0, path.length - 1),
        shadowRatio: shadowRatio,
        exposedHexes: exposedCount,
        shadowedHexes: shadowedCount,
        cautionHexes: cautionCount,
        dangerHexes: dangerCount,
        survivalProb: survivalProb,
        segmentRisks: segmentRisks,
        unknown: false
      };
    }

    // =========================================================================
    // LIVE AI TACTICAL ADVISOR ("AI 参谋长" — 100% Fair Mutual-Fog Evaluation!)
    // =========================================================================
    getTacticalAdvice() {
      if (this.status !== 'playing') {
        return {
          actionType: 'none',
          cardId: null,
          target: null,
          urgency: 'info',
          text: '战局已结束，可拖动复盘滑块回看双方航迹。',
          applyLabel: '战局结束',
          affordable: false
        };
      }

      var pf = this.player;
      var ef = this.enemy;
      var start = { col: pf.hq.col, row: pf.hq.row };

      if (this.isTutorial && this.tutorial) {
        var tut = this.tutorial;
        if (tut.step === 1) {
          var scanningTut = tut.satRevealedDone || this.satellites.some(function (s) { return s.faction === 'player'; });
          return {
            actionType: scanningTut ? 'none' : 'satellite',
            cardId: 'satellite',
            target: { col: tut.satTarget.col, row: tut.satTarget.row },
            urgency: 'good',
            shortHint: '建议卫星扫东岸',
            text: scanningTut ? '卫星正在透雾扫描东岸，稍等迷雾散开' : '点卫星扫描东岸，显露敌雷达与绿色山影盲区',
            applyLabel: '卫星扫描',
            affordable: !scanningTut && this.canLaunchCard('player', 'satellite').ok
          };
        }
        if (tut.step === 2) {
          var inAir2 = this.units.some(function (u) { return u.alive && u.faction === 'player' && u.cardId === 'stealth' && !u.hasStruck; });
          return {
            actionType: inAir2 ? 'none' : 'route',
            cardId: 'stealth',
            target: { col: tut.enemyRadarPos.col, row: tut.enemyRadarPos.row },
            urgency: 'good',
            shortHint: '建议隐身拔雷达',
            text: inAir2 ? '隐身机正沿绿色山影贴地突袭敌雷达' : '派隐身机贴绿色山影拔除敌雷达 E-1',
            applyLabel: '隐身突袭',
            affordable: !inAir2 && this.canLaunchCard('player', 'stealth').ok
          };
        }
        if (tut.step === 3 && !tut.seadDeflected) {
          return {
            actionType: 'emcon',
            cardId: null,
            target: null,
            urgency: 'danger',
            shortHint: '立刻关闭雷达！',
            text: '反辐射导弹来袭！立即关闭雷达让导弹失去引导偏航',
            applyLabel: '关闭雷达',
            affordable: true
          };
        }
        var inAir3 = this.units.some(function (u) { return u.alive && u.faction === 'player' && u.cardId === 'stealth' && !u.hasStruck; });
        return {
          actionType: inAir3 ? 'none' : 'route',
          cardId: 'stealth',
          target: { col: tut.enemyHqPos.col, row: tut.enemyHqPos.row },
          urgency: 'good',
          shortHint: '建议斩首敌基地',
          text: inAir3 ? '隐身机正在飞向敌方基地，准备收官！' : '敌方失去防空保护，派隐身机直取敌方基地！',
          applyLabel: '攻击基地',
          affordable: !inAir3 && this.canLaunchCard('player', 'stealth').ok
        };
      }

      // 1. URGENT: Enemy SEAD missile inbound while our radars are emitting!
      var activeSead = this.units.find(function (u) {
        return u.alive && u.faction === 'enemy' && !!u.seadTargetRadarId && !u.returning;
      });
      if (activeSead && !pf.emconSilent) {
        return {
          actionType: 'emcon',
          cardId: null,
          target: null,
          urgency: 'danger',
          text: '反辐射导弹来袭！立即点击「雷达静默」关机诱偏',
          applyLabel: '立即静默',
          affordable: true
        };
      }

      // 2. If EMCON silent, no SEAD left, and radars are alive -> recommend resuming scan!
      var alivePlayerRadars = pf.radars.filter(function (r) { return r.alive; });
      if (pf.emconSilent && !activeSead && alivePlayerRadars.length > 0 && !this.autoEmconSilencedByAi) {
        var hostileClose = this.units.some(function (u) {
          return u.alive && u.faction === 'enemy' && !u.returning && u.col <= 8;
        });
        var maxExp = 0;
        for (var pr = 0; pr < alivePlayerRadars.length; pr++) {
          maxExp = Math.max(maxExp, alivePlayerRadars[pr].elintExposure || 0);
        }
        if (hostileClose || maxExp < 0.35) {
          return {
            actionType: 'emcon_resume',
            cardId: null,
            target: null,
            urgency: 'good',
            text: '反辐射威胁解除 → 建议恢复雷达开机重建防空',
            applyLabel: '恢复开机',
            affordable: true
          };
        }
      }

      var revealedActiveEnemyRadars = ef.radars.filter(function (r) {
        return r.alive && (this.fogRevealed || r.revealedToEnemy);
      }, this);
      var enemyHqRevealed = ef.hq.alive && (this.fogRevealed || ef.hq.revealedToEnemy);

      var activePlayerDecoys = this.units.some(function (u) {
        return u.alive && u.faction === 'player' && u.isDecoy;
      });
      var activePlayerRecon = this.units.some(function (u) {
        return u.alive && u.faction === 'player' && u.cardId === 'recon' && !u.returning;
      });
      var activePlayerStealthTargets = this.units
        .filter(function (u) {
          return u.alive && u.faction === 'player' && u.cardId === 'stealth' && !u.hasStruck && u.path && u.path.length > 0;
        })
        .map(function (u) { return u.path[u.path.length - 1]; });

      var self = this;
      function isAlreadyTargeted(col, row) {
        for (var t = 0; t < activePlayerStealthTargets.length; t++) {
          if (HexGrid.hexDistance(activePlayerStealthTargets[t], { col: col, row: row }) <= 1) {
            return true;
          }
        }
        return false;
      }

      // Helper to rank revealed radars by stealth route survival rate
      function pickBestRadarTarget(radList) {
        var best = null;
        var bestScore = -999;
        for (var i = 0; i < radList.length; i++) {
          var rad = radList[i];
          var path = self.computeAutoShadowPath(start, { col: rad.col, row: rad.row }, 'stealth');
          var ev = self.evaluateRoutePreview(path, 'stealth');
          var score = ev.survivalProb - (isAlreadyTargeted(rad.col, rad.row) ? 40 : 0) + (rad.active ? 8 : 0);
          if (score > bestScore) {
            bestScore = score;
            best = { radar: rad, eval: ev };
          }
        }
        return best;
      }

      var canStealth = this.canLaunchCard('player', 'stealth');
      var canDecoy = this.canLaunchCard('player', 'decoy');
      var canRecon = this.canLaunchCard('player', 'recon');
      var canSat = this.canLaunchCard('player', 'satellite');

      // 3. Enemy HQ revealed!
      if (enemyHqRevealed) {
        var hqTarget = { col: ef.hq.col, row: ef.hq.row };
        var hqPath = this.computeAutoShadowPath(start, hqTarget, 'stealth');
        var hqEval = this.evaluateRoutePreview(hqPath, 'stealth');
        var enemyNetDense = (revealedActiveEnemyRadars.length >= 2 && hqEval.survivalProb < 64) ||
          (this.scenario.enemyConfig.multiStatic && revealedActiveEnemyRadars.length >= 2);

        if (enemyNetDense) {
          var bestRadObj = pickBestRadarTarget(revealedActiveEnemyRadars);
          if (!activePlayerDecoys && canDecoy.ok && bestRadObj) {
            return {
              actionType: 'route',
              cardId: 'decoy',
              target: { col: bestRadObj.radar.col, row: bestRadObj.radar.row },
              urgency: 'amber',
              text: '敌防空密集 → 先放诱饵占满通道再隐身突袭',
              applyLabel: '采纳建议',
              affordable: true
            };
          }
          if (bestRadObj && !isAlreadyTargeted(bestRadObj.radar.col, bestRadObj.radar.row)) {
            return {
              actionType: 'route',
              cardId: 'stealth',
              target: { col: bestRadObj.radar.col, row: bestRadObj.radar.row },
              urgency: 'amber',
              text: canStealth.ok
                ? ('先拔除敌雷达 ' + bestRadObj.radar.code + ' 拆断联锁，再斩首 HQ！')
                : ('蓄能中 → 就绪后派隐身机拔除 ' + bestRadObj.radar.code),
              applyLabel: '采纳建议',
              affordable: canStealth.ok
            };
          }
        }

        return {
          actionType: 'route',
          cardId: 'stealth',
          target: hqTarget,
          urgency: 'good',
          text: canStealth.ok
            ? '敌方司令部暴露！隐身机贴山影一举斩首！'
            : '敌司令部已暴露！蓄足 4AP 立即隐身斩首！',
          applyLabel: '采纳建议',
          affordable: canStealth.ok
        };
      }

      // 4. Enemy radar(s) revealed, HQ still hidden!
      if (revealedActiveEnemyRadars.length > 0) {
        var pick = pickBestRadarTarget(revealedActiveEnemyRadars);
        var untargetedRadar = pick && !isAlreadyTargeted(pick.radar.col, pick.radar.row) ? pick : null;

        if (untargetedRadar) {
          if (revealedActiveEnemyRadars.length >= 2 && untargetedRadar.eval.survivalProb < 62 && !activePlayerDecoys && canDecoy.ok) {
            return {
              actionType: 'route',
              cardId: 'decoy',
              target: { col: untargetedRadar.radar.col, row: untargetedRadar.radar.row },
              urgency: 'amber',
              text: '敌防空密集 → 先放诱饵占满通道再隐身突袭',
              applyLabel: '采纳建议',
              affordable: true
            };
          }
          if (canStealth.ok || pf.ap >= 3.2) {
            return {
              actionType: 'route',
              cardId: 'stealth',
              target: { col: untargetedRadar.radar.col, row: untargetedRadar.radar.row },
              urgency: 'good',
              text: '已锁定敌雷达 ' + untargetedRadar.radar.code + ' → 隐身机沿山影绕后拔钉',
              applyLabel: '采纳建议',
              affordable: canStealth.ok
            };
          }
        }
      }

      // 5. East coast fog still hidden -> Satellite (if unlocked & remaining in 2008/2026) or Recon UAV!
      var bestSatCol = 13;
      var maxUnknownInCol = -1;
      for (var c = 12; c <= 14; c++) {
        var unkCnt = 0;
        for (var r = 0; r < this.rows; r++) {
          var fc = pf.fog[HexGrid.keyOf(c, r)];
          if (!fc || fc.state === 'unknown') unkCnt++;
        }
        if (unkCnt > maxUnknownInCol) {
          maxUnknownInCol = unkCnt;
          bestSatCol = c;
        }
      }

      if ((pf.satChargesRemaining > 0 || this.cheatMode) && canSat.ok && maxUnknownInCol >= 4) {
        var satCol = typeof pf.cfg.recommendedSatCol === 'number' && pf.satChargesRemaining === pf.satChargesMax
          ? pf.cfg.recommendedSatCol
          : bestSatCol;
        return {
          actionType: 'satellite',
          cardId: 'satellite',
          target: { col: satCol, row: 5 },
          urgency: 'info',
          shortHint: '建议卫星扫东岸',
          text: this.cheatMode
            ? '演习外挂生效 → 卫星无限扫描，直接透视东岸'
            : ('东岸迷雾未开 → 动用卫星(剩' + pf.satChargesRemaining + '次)快扫东岸'),
          applyLabel: '采纳建议',
          affordable: true
        };
      }

      // Pick best unexplored East-coast hex for Recon UAV
      var scoutCandidates = [
        { col: 13, row: 5 },
        { col: 13, row: 2 },
        { col: 13, row: 8 },
        { col: 12, row: 4 },
        { col: 12, row: 7 },
        { col: 14, row: 5 },
        { col: 14, row: 2 },
        { col: 14, row: 8 }
      ];
      var bestScout = scoutCandidates[0];
      var bestScoutScore = -999;
      for (var s = 0; s < scoutCandidates.length; s++) {
        var cand = scoutCandidates[s];
        var unkAround = 0;
        var area = HexGrid.getHexesInRange(cand, 2, this.cols, this.rows);
        for (var a = 0; a < area.length; a++) {
          var cell = pf.fog[HexGrid.keyOf(area[a].col, area[a].row)];
          if (!cell || cell.state === 'unknown') unkAround++;
        }
        if (unkAround > bestScoutScore) {
          bestScoutScore = unkAround;
          bestScout = cand;
        }
      }

      if (!activePlayerRecon && canRecon.ok) {
        var reconText = this.scenarioId === 'era1980'
          ? '1980无卫星链 → 派侦察机借山影摸排东岸'
          : '东岸迷雾未开 → 派侦察机沿山影扫描东岸';
        return {
          actionType: 'route',
          cardId: 'recon',
          target: bestScout,
          urgency: 'info',
          text: reconText,
          applyLabel: '采纳建议',
          affordable: true
        };
      }

      // Fallback while recon is airborne or AP regenerating
      return {
        actionType: 'route',
        cardId: 'recon',
        target: bestScout,
        urgency: 'info',
        text: activePlayerRecon
          ? '侦察机正在破雾摸排，留意新暴露的山影走廊'
          : '蓄能中 → 稍候派侦察机或隐身机沿山影渗透',
        applyLabel: '采纳建议',
        affordable: canRecon.ok
      };
    }

    // =========================================================================
    // 3-STEP 25-SECOND PLAYABLE ONBOARDING ENGINE
    // =========================================================================
    confirmTutorialStep1() {
      return !!(this.isTutorial && this.tutorial);
    }

    _enterTutorialStep(nextStep) {
      if (!this.tutorial) return;
      this.tutorial.step = nextStep;
      this.tutorial.advanceDelay = 0;
      this.tutorial.pendingNextStep = null;
      this.effects = this.effects.filter(function (fx) { return fx.type !== 'callout'; });

      if (nextStep === 2) {
        this.player.ap = Math.max(this.player.ap, 9.0);
        this.player.cooldowns.stealth = 0;
        if (this.enemy.radars[0]) {
          this.enemy.radars[0].revealedToEnemy = true;
          this.enemy.radars[0].active = true;
        }
        this.enemy.hq.revealedToEnemy = true;
        this.recomputeRadarFields();
        this.addLog('tutorial', '[教学 2/3] 敌雷达已暴露！点[隐身机]直接点 E-1 自动绕山影炸毁它！', 'good');
      } else if (nextStep === 3) {
        for (var i = 0; i < this.player.radars.length; i++) {
          if (this.player.radars[i].alive) {
            this.player.radars[i].active = true;
            this.player.radars[i].elintExposure = 0.88;
          }
        }
        this.recomputeRadarFields();
        this._spawnTutorialSeadThreat();
        this.addLog('tutorial', '[教学 3/3] 敌反辐射来袭！速点闪烁红键[雷达静默]诱偏导弹！', 'danger');
      }

      this._emit('tutorial_step', { step: nextStep });
    }

    _spawnTutorialSeadThreat() {
      if (!this.tutorial || this.tutorial.seadSpawned) return;
      var targetRadar = this.player.radars[0];
      if (!targetRadar || !targetRadar.alive) return;

      this.tutorial.seadSpawned = true;
      var start = { col: this.enemy.hq.col, row: this.enemy.hq.row };
      var target = { col: targetRadar.col, row: targetRadar.row };
      var path = HexGrid.findPath(start, target, this.cols, this.rows);

      var unitId = 'u_tut_sead_' + (this.nextId++);
      var seadUnit = {
        id: unitId,
        faction: 'enemy',
        cardId: 'stealth',
        name: '敌反辐射导弹机',
        col: start.col,
        row: start.row,
        xHex: start.col,
        yHex: start.row,
        path: path,
        pathIndex: 0,
        progress: 0,
        speed: 2.0,
        hp: 100,
        maxHp: 100,
        baseRcs: 0.9,
        currentRcs: 0.9,
        exposeTimer: 0,
        visionRadius: 1.2,
        elintRadius: 2.0,
        strikeDmg: 0,
        radarKillDmg: 0,
        hasStruck: false,
        loiterTimer: 99,
        returning: false,
        alive: true,
        inEnemyShadow: false,
        detectedByEnemy: true,
        satRevealedTimer: 999,
        lockedByRadarId: null,
        seadTargetRadarId: targetRadar.id,
        tutorialSead: true,
        tutorialHold: false,
        seadDeflected: false,
        isDecoy: false,
        swarmGroupId: null,
        trail: [{ col: start.col, row: start.row, t: this.time, inShadow: false, detected: true }]
      };

      this.tutorial.seadUnitId = unitId;
      this.units.push(seadUnit);
      this.recordedTrails.push({
        unitId: seadUnit.id,
        faction: 'enemy',
        cardId: 'stealth',
        points: seadUnit.trail
      });

      this._spawnCallout(start.col, start.row - 0.35, '反辐射锁定 W-1!', '#ef4550');
      this._emit('lock_warning', { targetRadarId: targetRadar.id });
    }

    _updateTutorialProgress(dt) {
      if (!this.isTutorial || !this.tutorial || this.status !== 'playing') return;
      var tut = this.tutorial;

      if (tut.pendingNextStep !== null) {
        tut.advanceDelay -= dt;
        if (tut.advanceDelay <= 0) {
          var nxt = tut.pendingNextStep;
          tut.pendingNextStep = null;
          this._enterTutorialStep(nxt);
        }
        return;
      }

      if (tut.step === 1) {
        if (this.satellites.length === 0) {
          this.player.ap = Math.max(this.player.ap, 7.0);
          this.player.cooldowns.satellite = 0;
        }
        var eRad1 = this.enemy.radars[0];
        if (!tut.satRevealedDone && this.enemy.hq.revealedToEnemy && (!eRad1 || eRad1.revealedToEnemy)) {
          tut.satRevealedDone = true;
          tut.pendingNextStep = 2;
          tut.advanceDelay = 0.85;
        }
      } else if (tut.step === 2) {
        var hasPlayerStealth2 = this.units.some(function (u) {
          return u.alive && u.faction === 'player' && u.cardId === 'stealth' && !u.hasStruck;
        });
        if (!hasPlayerStealth2) {
          this.player.ap = Math.max(this.player.ap, 8.0);
          this.player.cooldowns.stealth = 0;
        }
        var eRad2 = this.enemy.radars[0];
        if (eRad2 && !eRad2.alive && !tut.enemyRadarDestroyed) {
          tut.enemyRadarDestroyed = true;
          tut.pendingNextStep = 3;
          tut.advanceDelay = 0.95;
        }
      } else if (tut.step === 3) {
        if (!tut.seadDeflected) {
          if (!tut.seadSpawned) {
            this._spawnTutorialSeadThreat();
          }
        } else {
          var hasPlayerStealth3 = this.units.some(function (u) {
            return u.alive && u.faction === 'player' && u.cardId === 'stealth' && !u.hasStruck;
          });
          if (!hasPlayerStealth3) {
            this.player.ap = Math.max(this.player.ap, 9.0);
            this.player.cooldowns.stealth = 0;
          }
        }
      }
    }

    randomizePlayerDeployment() {
      if (!this.canRelocate || this.status !== 'playing' || this.isTutorial) return false;
      var cfg = this.scenario.playerConfig;
      var hqChoice = cfg.hqPresets[Math.floor(this.rand() * cfg.hqPresets.length)];
      var radarChoice = cfg.radarPresets[Math.floor(this.rand() * cfg.radarPresets.length)];
      this.player.hq.col = hqChoice.col;
      this.player.hq.row = hqChoice.row;
      for (var i = 0; i < this.player.radars.length && i < radarChoice.length; i++) {
        this.player.radars[i].col = radarChoice[i].col;
        this.player.radars[i].row = radarChoice[i].row;
      }
      this._sanitizeTerrainAndRidges();
      this.recomputeRadarFields();
      this._refreshActiveVision();
      this.addLog('deploy', '[部署] 西岸阵地已重新随机布防。', 'info');
      this._emit('deploy_changed', {});
      return true;
    }

    toggleMasterEmcon(factionName, forceSilent, byAutoAi) {
      if (this.status !== 'playing') return false;
      var f = factionName === 'enemy' ? this.enemy : this.player;
      var aliveRadars = f.radars.filter(function (r) { return r.alive; });
      if (aliveRadars.length === 0) return false;

      var targetSilent = typeof forceSilent === 'boolean' ? forceSilent : !f.emconSilent;
      for (var i = 0; i < aliveRadars.length; i++) {
        aliveRadars[i].active = !targetSilent;
        if (targetSilent) {
          aliveRadars[i].lockedUnitIds = [];
          aliveRadars[i].elintExposure = Math.max(0, aliveRadars[i].elintExposure - 0.65);
        }
      }
      this.recomputeRadarFields();

      if (factionName === 'player') {
        if (!byAutoAi) {
          this.autoEmconSilencedByAi = false;
          this.autoEmconRestoreTimer = 0;
        }
        if (targetSilent) {
          this._checkEmconBreakEnemySead(null, !!byAutoAi);
          if (!byAutoAi) {
            this.addLog('emcon', '[静默] 雷达全网静默，辐射已隐藏！', 'emcon');
          }
        } else {
          if (!byAutoAi) {
            this.addLog('emcon', '[开机] 防空雷达恢复主动扫描。', 'info');
          }
        }
        this._emit('emcon_toggled', { faction: 'player', silent: targetSilent, byAutoAi: !!byAutoAi });
      }
      return true;
    }

    toggleRadarEmcon(radarId) {
      if (this.status !== 'playing') return false;
      var r = this.player.radars.find(function (item) { return item.id === radarId && item.alive; });
      if (!r) return false;
      r.active = !r.active;
      this.autoEmconSilencedByAi = false;
      this.autoEmconRestoreTimer = 0;
      if (!r.active) {
        r.lockedUnitIds = [];
        r.elintExposure = Math.max(0, r.elintExposure - 0.65);
        this._checkEmconBreakEnemySead(r.id, false);
        this.addLog('emcon', '[静默] 雷达 ' + r.code + ' 已静默。', 'emcon');
      } else {
        this.addLog('emcon', '[开机] 雷达 ' + r.code + ' 恢复扫描。', 'info');
      }
      this.recomputeRadarFields();
      this._emit('emcon_toggled', { faction: 'player', radarId: r.id, silent: !r.active, byAutoAi: false });
      return true;
    }

    _updateAutoEmcon(dt) {
      if (this.isTutorial || !this.autoEmconEnabled || this.status !== 'playing') return;

      var hasActiveSead = false;
      var criticalSeadRadar = null;

      for (var i = 0; i < this.units.length; i++) {
        var u = this.units[i];
        if (!u.alive || u.faction !== 'enemy' || !u.seadTargetRadarId || u.hasStruck || u.returning) continue;
        var targetRadar = this.player.radars.find(function (r) { return r.id === u.seadTargetRadarId && r.alive; });
        if (!targetRadar) continue;
        hasActiveSead = true;
        if (targetRadar.active) {
          var dist = HexGrid.hexDistance(u, targetRadar);
          if (dist <= 3.8) {
            criticalSeadRadar = targetRadar;
            break;
          }
        }
      }

      if (criticalSeadRadar && !this.player.emconSilent) {
        this.stats.autoEmconTriggers++;
        this.autoEmconSilencedByAi = true;
        this.autoEmconRestoreTimer = 3.2;
        this.toggleMasterEmcon('player', true, true);
        this._spawnCallout(criticalSeadRadar.col, criticalSeadRadar.row - 0.45, '自动躲导弹诱偏!', '#35e0a1');
        this.addLog('emcon_dodge', '[自动躲导弹] 敌反辐射逼近，已自动关机诱偏！', 'good');
        this._emit('auto_emcon_triggered', { radarId: criticalSeadRadar.id });
        return;
      }

      // Smoothly restore radars back online once AI-triggered silence is no longer needed
      if (this.autoEmconSilencedByAi && this.player.emconSilent) {
        if (hasActiveSead) {
          this.autoEmconRestoreTimer = 2.0;
        } else {
          this.autoEmconRestoreTimer -= dt;
          if (this.autoEmconRestoreTimer <= 0) {
            this.autoEmconSilencedByAi = false;
            this.toggleMasterEmcon('player', false, true);
            this.addLog('emcon', '[自动躲导弹] 导弹坠海威胁解除，已自动恢复雷达开机。', 'info');
          }
        }
      }
    }

    _checkEmconBreakEnemySead(specificRadarId, byAutoAi) {
      for (var i = 0; i < this.units.length; i++) {
        var u = this.units[i];
        if (!u.alive || u.faction !== 'enemy' || !u.seadTargetRadarId || u.hasStruck) continue;
        if (specificRadarId && u.seadTargetRadarId !== specificRadarId) continue;

        var targetRadar = this.player.radars.find(function (r) { return r.id === u.seadTargetRadarId; });
        if (!targetRadar || !targetRadar.alive || targetRadar.active) continue;

        var dist = HexGrid.hexDistance(u, targetRadar);
        if (dist > 1.4 || u.tutorialSead) {
          u.seadTargetRadarId = null;
          u.tutorialHold = false;
          u.seadDeflected = true;
          u.hasStruck = true;
          u.returning = true;
          var veerMid = { col: Math.min(this.cols - 2, Math.max(u.col + 2, 7)), row: Math.max(1, u.row - 3) };
          var seg1 = HexGrid.findPath({ col: u.col, row: u.row }, veerMid, this.cols, this.rows);
          var seg2 = HexGrid.findPath(veerMid, { col: this.enemy.hq.col, row: this.enemy.hq.row }, this.cols, this.rows);
          u.path = seg1.concat(seg2.slice(1));
          u.pathIndex = 0;
          u.progress = 0;
          u.speed = Math.max(u.speed, 2.6);
          this.stats.emconDodges++;

          if (this.isTutorial && this.tutorial && u.tutorialSead) {
            this.tutorial.seadDeflected = true;
            this.player.ap = Math.max(this.player.ap, 9.0);
            this.player.cooldowns.stealth = 0;
            this._emit('tutorial_step', { step: 3, seadDeflected: true });
          }

          if (!byAutoAi) {
            this._spawnCallout(u.xHex, u.yHex - 0.3, '诱偏成功！敌机偏航', '#35e0a1');
            this.addLog('emcon_dodge', '[诱偏] 敌机丢失信标偏航！速斩敌司令部 HQ！', 'good');
          }
          this._emit('emcon_dodge', { radarId: targetRadar.id, byAutoAi: !!byAutoAi });
        }
      }
    }

    getCardCooldownDuration(factionName, cardId) {
      var f = factionName === 'enemy' ? this.enemy : this.player;
      if (cardId === 'satellite') {
        return f.cfg.satCooldown || ScenariosData.CARDS.satellite.cooldown;
      }
      return ScenariosData.CARDS[cardId].cooldown;
    }

    canLaunchCard(factionName, cardId) {
      if (this.status !== 'playing') return { ok: false, reason: '战局已结束' };
      var card = ScenariosData.CARDS[cardId];
      if (!card) return { ok: false, reason: '未知单位' };
      var f = factionName === 'enemy' ? this.enemy : this.player;

      if (cardId === 'satellite') {
        if (factionName === 'player' && this.cheatMode) {
          if ((f.cooldowns[cardId] || 0) > 0.01) return { ok: false, reason: '冷却中' };
          return { ok: true };
        }
        if (f.satChargesMax <= 0) {
          return { ok: false, reason: '1980 尚无战术侦察卫星实时链', lockedEra: true };
        }
        if (f.satChargesRemaining <= 0) {
          return { ok: false, reason: '本局卫星过顶次数已用尽', depleted: true };
        }
      }

      if (!(factionName === 'player' && this.cheatMode) && f.ap < card.cost - 0.001) return { ok: false, reason: 'AP 不足' };
      if ((f.cooldowns[cardId] || 0) > 0.01) return { ok: false, reason: '冷却中' };
      return { ok: true };
    }

    launchAirUnit(factionName, cardId, hexPath, extraOpts) {
      var check = this.canLaunchCard(factionName, cardId);
      if (!check.ok) return false;
      if (!hexPath || hexPath.length < 2) return false;

      var card = ScenariosData.CARDS[cardId];
      var f = factionName === 'enemy' ? this.enemy : this.player;
      var opts = extraOpts || {};

      var isCheatPlayer = factionName === 'player' && this.cheatMode;
      if (!isCheatPlayer) {
        f.ap = Math.max(0, f.ap - card.cost);
        f.cooldowns[cardId] = this.getCardCooldownDuration(factionName, cardId);
      } else {
        f.ap = f.maxAp;
        f.cooldowns[cardId] = 0.35;
      }
      if (factionName === 'player') {
        this.canRelocate = false;
        this.stats.playerSorties++;
        if (cardId === 'recon') this.stats.playerReconLaunched++;
        if (cardId === 'stealth') this.stats.playerStealthLaunched++;
        if (cardId === 'decoy') this.stats.playerDecoysLaunched++;
      } else {
        this.stats.enemySorties++;
      }

      var count = cardId === 'decoy' ? (card.swarmCount || 3) : 1;
      var swarmGroupId = count > 1 ? ('swarm_' + (this.nextId++)) : null;

      for (var i = 0; i < count; i++) {
        var unitPath = this._offsetSwarmPath(hexPath, i);
        var start = unitPath[0];
        var baseRcs = (factionName === 'enemy' && cardId === 'stealth')
          ? (f.cfg.strikeUnitRcs || card.rcs)
          : card.rcs;
        var displayName = (factionName === 'enemy' && cardId === 'stealth')
          ? (f.cfg.strikeUnitName || card.name)
          : (count > 1 ? card.name + '#' + (i + 1) : card.name);

        var tutorialStriker = this.isTutorial && factionName === 'player' && cardId === 'stealth';
        var hp = tutorialStriker ? 140 : (isCheatPlayer ? card.hp * 4 : card.hp);
        var strikeDmg = card.strikeDmg;
        if (tutorialStriker || (isCheatPlayer && cardId === 'stealth')) strikeDmg = 100;
        if (factionName === 'enemy' && cardId === 'stealth') {
          var baseEnemyDmg = f.cfg.strikeHqDamage || strikeDmg;
          strikeDmg = this.difficultyMode === 'hardcore' ? baseEnemyDmg : Math.round(baseEnemyDmg * 0.7);
        }

        var unitId = 'u_' + (this.nextId++);
        var unit = {
          id: unitId,
          faction: factionName,
          cardId: cardId,
          name: displayName,
          col: start.col,
          row: start.row,
          xHex: start.col,
          yHex: start.row,
          path: unitPath,
          pathIndex: 0,
          progress: 0,
          speed: card.speed * (count > 1 ? (0.95 + i * 0.05) : 1.0),
          hp: hp,
          maxHp: hp,
          baseRcs: baseRcs,
          currentRcs: baseRcs,
          exposeTimer: 0,
          visionRadius: card.visionRadius,
          elintRadius: card.elintRadius,
          strikeDmg: strikeDmg,
          radarKillDmg: card.radarKillDmg || 0,
          hasStruck: false,
          loiterTimer: card.loiterTime || 0,
          returning: false,
          alive: true,
          inEnemyShadow: false,
          detectedByEnemy: false,
          satRevealedTimer: 0,
          lockedByRadarId: null,
          seadTargetRadarId: opts.seadTargetRadarId || null,
          tutorialSead: false,
          tutorialHold: false,
          seadDeflected: false,
          isDecoy: cardId === 'decoy',
          swarmGroupId: swarmGroupId,
          trail: [{ col: start.col, row: start.row, t: this.time, inShadow: false, detected: false }]
        };
        this.units.push(unit);
        this.recordedTrails.push({
          unitId: unit.id,
          faction: factionName,
          cardId: cardId,
          points: unit.trail
        });
      }

      if (factionName === 'player') {
        var dest = hexPath[hexPath.length - 1];
        this.addLog('launch', '[出击] ' + card.name + ' → ' + HexGrid.hexLabel(dest.col, dest.row), 'info');
      }
      this._emit('unit_launched', { faction: factionName, cardId: cardId });
      return true;
    }

    _offsetSwarmPath(basePath, idx) {
      if (idx === 0) {
        return basePath.map(function (p) { return { col: p.col, row: p.row }; });
      }
      var rowDelta = idx === 1 ? -1 : +1;
      var out = [];
      for (var i = 0; i < basePath.length; i++) {
        var p = basePath[i];
        var applyDelta = (i > 0) ? rowDelta : 0;
        var nr = Math.max(0, Math.min(this.rows - 1, p.row + applyDelta));
        out.push({ col: p.col, row: nr });
      }
      return out;
    }

    getSatelliteScanColumn(factionName, centerCol) {
      if (!Number.isFinite(centerCol)) return null;
      var col = Math.max(0, Math.min(this.cols - 1, Math.round(centerCol)));
      if (this.isTutorial && this.tutorial.step === 1 && factionName === 'player') {
        return col < 9 ? null : this.tutorial.satTarget.col;
      }
      return col;
    }

    getSatelliteScanBounds(centerCol, halfWidth) {
      return {
        minCol: Math.max(0, Math.floor(centerCol - halfWidth)),
        maxCol: Math.min(this.cols - 1, Math.ceil(centerCol + halfWidth))
      };
    }

    launchSatellite(factionName, centerCol) {
      var check = this.canLaunchCard(factionName, 'satellite');
      if (!check.ok) return false;
      var colClamped = this.getSatelliteScanColumn(factionName, centerCol);
      if (colClamped === null) return false;
      var card = ScenariosData.CARDS.satellite;
      var f = factionName === 'enemy' ? this.enemy : this.player;
      var halfWidth = (factionName === 'player' && this.cheatMode)
        ? Math.max(2, f.cfg.satHalfWidth || 1.5)
        : (f.cfg.satHalfWidth || 1);

      if (factionName === 'player' && this.cheatMode) {
        f.ap = f.maxAp;
        f.cooldowns.satellite = 1.4;
      } else {
        f.ap = Math.max(0, f.ap - card.cost);
        f.cooldowns.satellite = this.getCardCooldownDuration(factionName, 'satellite');
        if (!this.isTutorial) {
          f.satChargesRemaining = Math.max(0, f.satChargesRemaining - 1);
        }
      }

      if (factionName === 'player') {
        this.canRelocate = false;
        this.stats.playerSatellitesUsed++;
        var remTxt = this.isTutorial ? '' : (this.cheatMode ? '（演习外挂·无限）' : ('（剩余 ' + f.satChargesRemaining + '/' + f.satChargesMax + ' 次）'));
        this.addLog('satellite', '[卫星] 过顶扫描 ' + HexGrid.hexLabel(colClamped, 0)[0] + ' 列' + remTxt, 'sat');
      } else {
        this.addLog('enemy_sat', '[告警] 敌方卫星过顶西岸！', 'warn');
      }

      this.satellites.push({
        id: 'sat_' + (this.nextId++),
        faction: factionName,
        centerCol: colClamped,
        halfWidth: halfWidth,
        progress: 0,
        duration: this.isTutorial ? 1.85 : card.scanDuration,
        active: true,
        discoveredIds: new Set()
      });

      this._emit('satellite_launched', { faction: factionName, centerCol: colClamped });
      return true;
    }

    step(dtRaw) {
      if (this.status !== 'playing') return;
      var dt = Math.min(0.1, Math.max(0.001, dtRaw));
      if (this.interlockBannerTimer > 0) {
        this.interlockBannerTimer = Math.max(0, this.interlockBannerTimer - dt);
      }
      if (this.hitstopTimer > 0) {
        this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
        dt *= 0.22;
      }
      this.time += dt;

      if (this.screenShake > 0) {
        this.screenShake = Math.max(0, this.screenShake - dt * 2.5);
      }

      this._updateFactionResources(this.player, dt);
      if (this.cheatMode) {
        this.player.ap = this.player.maxAp;
        this.player.hq.hp = 100;
      }
      if (!this.isTutorial) {
        this._updateFactionResources(this.enemy, dt);
        this.ai.update(dt);
      } else {
        for (var i = 0; i < this.enemy.radars.length; i++) {
          var r = this.enemy.radars[i];
          if (r.hitFlash > 0) r.hitFlash = Math.max(0, r.hitFlash - dt * 2.2);
          if (r.alive && r.active) {
            r.sweepAngle = (r.sweepAngle + 1.8 * dt) % (Math.PI * 2);
          }
        }
        if (this.enemy.hq.hitFlash > 0) {
          this.enemy.hq.hitFlash = Math.max(0, this.enemy.hq.hitFlash - dt * 2.2);
        }
      }

      this._updateSatellites(dt);
      this._updateUnits(dt);
      this._updateAutoEmcon(dt);
      this._updateAiAutoPilot(dt);
      this._updateRadarsAndDetection(dt);
      this._updateMissiles(dt);
      this._refreshActiveVision();
      this._updateEffects(dt);

      if (this.isTutorial) {
        this._updateTutorialProgress(dt);
      }

      this.replayFrameTimer += dt;
      if (this.replayFrameTimer >= 0.5) {
        this.replayFrameTimer = 0;
        this._captureReplayFrame();
      }

      this._checkWinCondition();
    }

    _updateFactionResources(f, dt) {
      f.ap = Math.min(f.maxAp, f.ap + f.apRegen * dt);
      var keys = Object.keys(f.cooldowns);
      for (var i = 0; i < keys.length; i++) {
        var k = keys[i];
        if (f.cooldowns[k] > 0) {
          f.cooldowns[k] = Math.max(0, f.cooldowns[k] - dt);
        }
      }
      if (f.hq.hitFlash > 0) f.hq.hitFlash = Math.max(0, f.hq.hitFlash - dt * 2.2);
      for (var j = 0; j < f.radars.length; j++) {
        var r = f.radars[j];
        if (r.hitFlash > 0) r.hitFlash = Math.max(0, r.hitFlash - dt * 2.2);
        if (r.saturatedTimer > 0) r.saturatedTimer = Math.max(0, r.saturatedTimer - dt);
        if (r.samCooldown > 0) r.samCooldown = Math.max(0, r.samCooldown - dt);
        if (r.alive && r.active) {
          var spinSpeed = r.meterWave ? 2.4 : (r.trackChannels >= 2 ? 3.2 : 1.5);
          r.sweepAngle = (r.sweepAngle + spinSpeed * dt) % (Math.PI * 2);
        } else {
          r.elintExposure = Math.max(0, r.elintExposure - dt * 0.22);
        }
      }
    }

    _updateSatellites(dt) {
      for (var i = this.satellites.length - 1; i >= 0; i--) {
        var sat = this.satellites[i];
        sat.progress += dt / sat.duration;
        var scanRow = sat.progress * (this.rows - 1);
        var owner = sat.faction === 'player' ? this.player : this.enemy;
        var foe = sat.faction === 'player' ? this.enemy : this.player;

        var bounds = this.getSatelliteScanBounds(sat.centerCol, sat.halfWidth);
        var minCol = bounds.minCol;
        var maxCol = bounds.maxCol;

        for (var c = minCol; c <= maxCol; c++) {
          for (var r = Math.max(0, Math.floor(scanRow - 1)); r <= Math.min(this.rows - 1, Math.ceil(scanRow + 1)); r++) {
            var k = HexGrid.keyOf(c, r);
            owner.fog[k] = { state: 'visible', lastSeen: this.time };
          }
        }

        if (foe.hq.alive && foe.hq.col >= minCol && foe.hq.col <= maxCol && Math.abs(foe.hq.row - scanRow) <= 1.3) {
          if (!foe.hq.revealedToEnemy) {
            foe.hq.revealedToEnemy = true;
            if (sat.faction === 'player') {
              this._spawnCallout(foe.hq.col, foe.hq.row, '锁定敌司令部 HQ!', '#35e0a1');
              this.addLog('discover', '[卫星] 发现敌司令部 HQ (' + HexGrid.hexLabel(foe.hq.col, foe.hq.row) + ')', 'good');
              this._emit('discovery', { type: 'hq' });
            } else {
              this.addLog('warn', '[告警] 我方 HQ 被敌卫星暴露！', 'danger');
            }
          }
        }

        for (var j = 0; j < foe.radars.length; j++) {
          var rad = foe.radars[j];
          if (!rad.alive) continue;
          if (rad.col >= minCol && rad.col <= maxCol && Math.abs(rad.row - scanRow) <= 1.3) {
            if (!rad.revealedToEnemy) {
              rad.revealedToEnemy = true;
              if (sat.faction === 'player') {
                this._spawnCallout(rad.col, rad.row, '锁定敌雷达 ' + rad.code + '!', '#35e0a1');
                this.addLog('discover', '[卫星] 锁定敌雷达 ' + rad.code + '，已显露山影走廊！', 'good');
                this._emit('discovery', { type: 'radar' });
              }
            }
          }
        }

        for (var uIdx = 0; uIdx < this.units.length; uIdx++) {
          var u = this.units[uIdx];
          if (!u.alive || u.faction === sat.faction) continue;
          if (u.col >= minCol && u.col <= maxCol && Math.abs(u.row - scanRow) <= 1.5) {
            u.satRevealedTimer = 5.5;
          }
        }

        if (sat.progress >= 1.05) {
          sat.active = false;
          this.satellites.splice(i, 1);
        }
      }
    }

    _updateUnits(dt) {
      for (var i = this.units.length - 1; i >= 0; i--) {
        var u = this.units[i];
        if (!u.alive) continue;

        if (u.exposeTimer > 0) {
          u.exposeTimer = Math.max(0, u.exposeTimer - dt);
        }
        if (u.satRevealedTimer > 0 && !u.tutorialSead) {
          u.satRevealedTimer = Math.max(0, u.satRevealedTimer - dt);
        }
        u.currentRcs = u.exposeTimer > 0 ? Math.max(u.baseRcs, 0.92) : u.baseRcs;

        if (u.tutorialSead && !u.returning && u.seadTargetRadarId) {
          var tRad = this.player.radars.find(function (r) { return r.id === u.seadTargetRadarId; });
          if (tRad) {
            var dToRad = Math.hypot(u.xHex - tRad.col, u.yHex - tRad.row);
            if (dToRad <= 2.65) {
              u.tutorialHold = true;
              continue;
            }
          }
        }

        if (u.pathIndex < u.path.length - 1) {
          u.progress += u.speed * dt;
          while (u.progress >= 1.0 && u.pathIndex < u.path.length - 1) {
            u.progress -= 1.0;
            u.pathIndex++;
            var landed = u.path[u.pathIndex];
            u.col = landed.col;
            u.row = landed.row;
            u.trail.push({
              col: u.col,
              row: u.row,
              t: this.time,
              inShadow: u.inEnemyShadow,
              detected: u.detectedByEnemy
            });
          }
          if (u.pathIndex < u.path.length - 1) {
            var a = u.path[u.pathIndex];
            var b = u.path[u.pathIndex + 1];
            u.xHex = a.col + (b.col - a.col) * u.progress;
            u.yHex = a.row + (b.row - a.row) * u.progress;
          } else {
            var last = u.path[u.path.length - 1];
            u.col = last.col;
            u.row = last.row;
            u.xHex = last.col;
            u.yHex = last.row;
          }
        } else {
          if (!u.returning) {
            if (u.loiterTimer > 0) {
              u.loiterTimer -= dt;
            } else {
              u.returning = true;
              var home = u.faction === 'player' ? this.player.hq : this.enemy.hq;
              u.path = HexGrid.findPath(
                { col: u.col, row: u.row },
                { col: home.col, row: home.row },
                this.cols,
                this.rows
              );
              u.pathIndex = 0;
              u.progress = 0;
            }
          } else {
            u.alive = false;
            continue;
          }
        }

        if (u.cardId === 'stealth' && !u.hasStruck && !u.returning && !u.tutorialSead) {
          this._checkUnitStrike(u);
        }

        if (!u.tutorialSead) {
          this._checkUnitIntelDiscovery(u, dt);
        }
      }

      this.units = this.units.filter(function (u) { return u.alive; });
    }

    _checkUnitStrike(u) {
      var foe = u.faction === 'player' ? this.enemy : this.player;

      var blockHqInTut = this.isTutorial && this.tutorial &&
        (this.tutorial.step < 3 || !this.tutorial.seadDeflected) && u.faction === 'player';

      if (foe.hq.alive && !blockHqInTut) {
        var dHq = Math.hypot(u.xHex - foe.hq.col, u.yHex - foe.hq.row);
        if (dHq <= 0.9) {
          this._executeStrike(u, foe.hq);
          return;
        }
      }

      var dest = u.path[u.path.length - 1];
      var headingForHq = foe.hq.alive && !blockHqInTut && dest.col === foe.hq.col && dest.row === foe.hq.row;

      for (var i = 0; i < foe.radars.length; i++) {
        var rad = foe.radars[i];
        if (!rad.alive) continue;
        if (u.seadTargetRadarId && rad.id !== u.seadTargetRadarId) continue;
        var dRad = Math.hypot(u.xHex - rad.col, u.yHex - rad.row);
        var radIsDest = (dest.col === rad.col && dest.row === rad.row);
        if (dRad <= 0.9 && (!headingForHq || radIsDest)) {
          this._executeStrike(u, rad);
          return;
        }
      }
    }

    _executeStrike(u, target) {
      u.hasStruck = true;
      u.exposeTimer = ScenariosData.CARDS.stealth.strikeExposeDuration || 2.8;
      u.currentRcs = ScenariosData.CARDS.stealth.strikeExposeRcs || 0.92;
      target.revealedToEnemy = true;
      target.hitFlash = 1.0;

      var dmg = target.type === 'radar' ? (u.radarKillDmg || 100) : (u.strikeDmg || 50);
      if (target.faction === 'player' && this.cheatMode) {
        dmg = 0;
      }
      target.hp = Math.max(0, target.hp - dmg);
      this.screenShake = target.type === 'hq' ? 1.0 : 0.65;

      this._spawnExplosion(target.col, target.row, target.type === 'hq' ? 1.55 : 1.15);
      this._spawnCallout(u.xHex, u.yHex - 0.35, '投弹暴露!', '#f0a830');

      if (target.type === 'hq') {
        if (u.faction === 'player') {
          this.stats.enemyHqDamageDealt += dmg;
          this.addLog('strike', '[命中] 重创敌司令部！剩 ' + target.hp + '%', 'good');
        } else {
          this.stats.playerHqDamageTaken += dmg;
          this.addLog('enemy_strike', '[受击] 我方 HQ 受损！剩 ' + target.hp + '%', 'danger');
        }
        if (target.hp <= 0) {
          target.alive = false;
        }
        this._emit('explosion', { heavy: true, targetType: 'hq', faction: target.faction });
      } else if (target.type === 'radar') {
        if (target.hp <= 0) {
          target.alive = false;
          target.active = false;
          target.lockedUnitIds = [];
          this.recomputeRadarFields();
          if (u.faction === 'player') {
            this.stats.enemyRadarsDestroyed++;
            this._spawnCallout(target.col, target.row, '敌雷达摧毁!', '#ef4550');
            this.addLog('radar_kill', '[摧毁] 敌雷达 ' + target.code + ' 已摧毁！', 'good');
          } else {
            this.stats.playerRadarsDestroyed++;
            this._spawnCallout(target.col, target.row, '我方雷达损毁!', '#ef4550');
            this.addLog('radar_lost', '[损毁] 我方雷达 ' + target.code + ' 失联！', 'danger');
          }
        }
        this._emit('explosion', { heavy: false, targetType: 'radar', faction: target.faction });
      }

      u.returning = true;
      var home = u.faction === 'player' ? this.player.hq : this.enemy.hq;
      u.path = HexGrid.findPath(
        { col: u.col, row: u.row },
        { col: home.col, row: home.row },
        this.cols,
        this.rows
      );
      u.pathIndex = 0;
      u.progress = 0;
    }

    _checkUnitIntelDiscovery(u, dt) {
      var owner = u.faction === 'player' ? this.player : this.enemy;
      var foe = u.faction === 'player' ? this.enemy : this.player;

      if (foe.hq.alive && !foe.hq.revealedToEnemy) {
        var dHq = HexGrid.hexDistance(u, foe.hq);
        if (dHq <= Math.ceil(u.visionRadius)) {
          foe.hq.revealedToEnemy = true;
          if (u.faction === 'player') {
            this._spawnCallout(foe.hq.col, foe.hq.row, '发现敌 HQ!', '#f0a830');
            this.addLog('discover', '[侦察] 发现敌司令部 HQ (' + HexGrid.hexLabel(foe.hq.col, foe.hq.row) + ')', 'good');
            this._emit('discovery', { type: 'hq' });
          } else {
            this.addLog('warn', '[告警] 敌机发现了我方 HQ！', 'danger');
          }
        }
      }

      for (var i = 0; i < foe.radars.length; i++) {
        var rad = foe.radars[i];
        if (!rad.alive) continue;
        var dist = HexGrid.hexDistance(u, rad);

        if (dist <= Math.ceil(u.visionRadius) && !rad.revealedToEnemy) {
          rad.revealedToEnemy = true;
          if (u.faction === 'player') {
            this._spawnCallout(rad.col, rad.row, '发现敌雷达', '#5bc6ff');
            this.addLog('discover', '[侦察] 发现敌雷达 ' + rad.code + '，已显露山影！', 'good');
            this._emit('discovery', { type: 'radar' });
          } else {
            this.addLog('warn', '[告警] 敌机发现我方雷达 ' + rad.code, 'warn');
          }
        }

        if (rad.active && dist <= u.elintRadius) {
          rad.elintExposure = Math.min(1.0, rad.elintExposure + dt * 0.52);
          if (owner.elintPings.length < 10 && this.rand() < dt * 1.4) {
            owner.elintPings.push({
              col: rad.col,
              row: rad.row,
              age: 0,
              maxAge: 2.2,
              radarId: rad.id
            });
          }
          if (rad.elintExposure >= 0.90 && !rad.revealedToEnemy) {
            rad.revealedToEnemy = true;
            if (u.faction === 'player') {
              this._spawnCallout(rad.col, rad.row, '截获敌雷达辐射', '#f0a830');
              this.addLog('elint', '[情报] 截获敌雷达 ' + rad.code + ' 坐标！', 'good');
              this._emit('discovery', { type: 'elint' });
            } else {
              this.addLog('warn', '[告警] 我方 ' + rad.code + ' 辐射暴露，速切静默！', 'warn');
            }
          }
        }
      }
    }

    _updateRadarsAndDetection(dt) {
      for (var i = 0; i < this.units.length; i++) {
        var u = this.units[i];
        u.detectedByEnemy = u.satRevealedTimer > 0 || !!u.tutorialSead;
        u.lockedByRadarId = null;
        var foe = u.faction === 'player' ? this.enemy : this.player;
        var uk = HexGrid.keyOf(u.col, u.row);
        u.inEnemyShadow = !!(foe.radarField && foe.radarField.shadowed.has(uk));

        if (u.faction === 'player') {
          this.stats.totalFlightTicks++;
          if (u.inEnemyShadow) this.stats.shadowTicks++;
          if (!u.isDecoy && !u.returning) {
            this.stats.flightTimeTotal += dt;
            if (u.inEnemyShadow) this.stats.shadowTimeTotal += dt;
            if (foe.radarField && foe.radarField.inRange && foe.radarField.inRange.has(uk)) {
              this.stats.totalTimeInRange += dt;
              if (u.inEnemyShadow) this.stats.shadowTimeInRange += dt;
            }
          }
        }
      }

      this._evaluateFactionRadars(this.player, this.enemy, dt);
      this._evaluateFactionRadars(this.enemy, this.player, dt);
    }

    _evaluateFactionRadars(owner, foe, dt) {
      var multiStatic = !!(owner.radarField && owner.radarField.multiStaticActive);
      var hostileUnits = this.units.filter(function (u) {
        return u.alive && u.faction === foe.name;
      });

      for (var i = 0; i < owner.radars.length; i++) {
        var r = owner.radars[i];
        if (!r.alive || !r.active) {
          r.lockedUnitIds = [];
          r.detectedUnitIds = [];
          continue;
        }
        if (!this.isTutorial) {
          r.elintExposure = Math.min(1.0, r.elintExposure + dt * 0.022);
        }

        var detected = [];
        for (var j = 0; j < hostileUnits.length; j++) {
          var u = hostileUnits[j];
          if (u.tutorialSead) continue;

          var dist = HexGrid.hexDistance(r, u);
          if (dist > r.range) continue;

          var uk = HexGrid.keyOf(u.col, u.row);
          var inNetworkVis = owner.radarField.visible.has(uk);
          var hasLos = false;
          if (multiStatic && inNetworkVis) {
            hasLos = true;
          } else {
            var per = owner.radarField.perRadar.find(function (p) { return p.radar.id === r.id; });
            hasLos = !!(per && per.field.visible.has(uk));
          }
          if (!hasLos) continue;

          var maxDetectDist = this._getRadarMaxDetectDist(r, u.currentRcs, multiStatic);
          if (dist <= maxDetectDist) {
            u.detectedByEnemy = true;
            detected.push({ unit: u, dist: dist, priority: u.currentRcs * 10 - dist * 0.4 });
          }
        }

        detected.sort(function (a, b) { return b.priority - a.priority; });
        r.detectedUnitIds = detected.map(function (d) { return d.unit.id; });

        if (detected.length > r.trackChannels) {
          if (r.saturatedTimer <= 0.1) {
            this.stats.channelSaturations++;
            this._spawnCallout(r.col, r.row - 0.35, '火控通道饱和!', '#a985ff');
            if (owner.name === 'enemy') {
              this.addLog('saturate', '[过载] 敌雷达 ' + r.code + ' 通道已占满！', 'good');
            } else {
              this.addLog('warn', '[告警] 我方雷达 ' + r.code + ' 被诱饵过载！', 'warn');
            }
            this._emit('channel_saturated', { radarId: r.id, faction: owner.name });
          }
          r.saturatedTimer = 1.4;
        }

        var locked = detected.slice(0, r.trackChannels);
        r.lockedUnitIds = locked.map(function (d) { return d.unit.id; });

        for (var k = 0; k < locked.length; k++) {
          var targetUnit = locked[k].unit;
          targetUnit.lockedByRadarId = r.id;
          if (r.samCooldown <= 0 && locked[k].dist <= r.samRange) {
            this._fireSam(r, targetUnit);
            break;
          }
        }
      }
    }

    _fireSam(radar, targetUnit) {
      radar.samCooldown = radar.samReload;
      this.missiles.push({
        id: 'sam_' + (this.nextId++),
        faction: radar.faction,
        sourceRadarId: radar.id,
        targetUnitId: targetUnit.id,
        xHex: radar.col,
        yHex: radar.row,
        speed: 4.9,
        damage: 45,
        alive: true,
        lostLock: false,
        life: 4.5,
        trail: [{ x: radar.col, y: radar.row }]
      });
      this._emit('sam_launch', { faction: radar.faction });
    }

    _updateMissiles(dt) {
      for (var i = this.missiles.length - 1; i >= 0; i--) {
        var m = this.missiles[i];
        m.life -= dt;
        if (m.life <= 0) {
          m.alive = false;
          continue;
        }

        var owner = m.faction === 'player' ? this.player : this.enemy;
        var srcRadar = owner.radars.find(function (r) { return r.id === m.sourceRadarId; });
        var target = this.units.find(function (u) { return u.id === m.targetUnitId && u.alive; });

        if (!target || !srcRadar || !srcRadar.alive || !srcRadar.active || target.inEnemyShadow || !target.detectedByEnemy) {
          m.alive = false;
          if (target && target.inEnemyShadow) {
            this._spawnCallout(m.xHex, m.yHex, '山影脱锁', '#35e0a1');
          }
          continue;
        }

        var dx = target.xHex - m.xHex;
        var dy = target.yHex - m.yHex;
        var dist = Math.hypot(dx, dy);

        if (dist <= 0.42) {
          m.alive = false;
          var actualDmg = (target.faction === 'player' && this.cheatMode) ? 0 : m.damage;
          target.hp -= actualDmg;
          this._spawnExplosion(target.xHex, target.yHex, target.isDecoy ? 0.65 : 0.9);
          if (target.hp <= 0) {
            target.alive = false;
            if (target.faction === 'enemy') {
              this.stats.enemyUnitsShotDown++;
              this.addLog('kill', '[拦截] 击落敌机 ' + target.name, 'good');
            } else {
              this.stats.playerUnitsLost++;
              if (!target.isDecoy) {
                this.addLog('loss', '[战损] ' + target.name + ' 被击落！', 'danger');
              }
            }
          }
          this._emit('explosion', { heavy: false, targetType: 'unit', faction: target.faction });
          continue;
        }

        var stepDist = Math.min(dist, m.speed * dt);
        m.xHex += (dx / dist) * stepDist;
        m.yHex += (dy / dist) * stepDist;
        m.trail.push({ x: m.xHex, y: m.yHex });
        if (m.trail.length > 10) m.trail.shift();
      }

      this.missiles = this.missiles.filter(function (m) { return m.alive; });
    }

    _refreshActiveVision() {
      this._refreshFactionVision(this.player);
      this._refreshFactionVision(this.enemy);
    }

    _refreshFactionVision(f) {
      var keys = Object.keys(f.fog);
      for (var i = 0; i < keys.length; i++) {
        var cell = f.fog[keys[i]];
        if (cell.state === 'visible' && (this.time - cell.lastSeen) > 4.5) {
          cell.state = 'explored';
        }
      }

      if (f.radarField) {
        var self = this;
        f.radarField.visible.forEach(function (k) {
          f.fog[k] = { state: 'visible', lastSeen: self.time };
        });
      }

      for (var uIdx = 0; uIdx < this.units.length; uIdx++) {
        var u = this.units[uIdx];
        if (!u.alive || u.faction !== f.name) continue;
        var hexes = HexGrid.getHexesInRange({ col: u.col, row: u.row }, Math.ceil(u.visionRadius), this.cols, this.rows);
        for (var j = 0; j < hexes.length; j++) {
          var k = HexGrid.keyOf(hexes[j].col, hexes[j].row);
          f.fog[k] = { state: 'visible', lastSeen: this.time };
        }
      }
    }

    _updateEffects(dt) {
      for (var i = this.effects.length - 1; i >= 0; i--) {
        var fx = this.effects[i];
        fx.age += dt;
        if (fx.age >= fx.maxAge) {
          this.effects.splice(i, 1);
        }
      }
      var factions = [this.player, this.enemy];
      for (var fIdx = 0; fIdx < factions.length; fIdx++) {
        var pings = factions[fIdx].elintPings;
        for (var pIdx = pings.length - 1; pIdx >= 0; pIdx--) {
          pings[pIdx].age += dt;
          if (pings[pIdx].age >= pings[pIdx].maxAge) pings.splice(pIdx, 1);
        }
      }
    }

    _spawnExplosion(xHex, yHex, scale) {
      this.effects.push({
        type: 'explosion',
        xHex: xHex,
        yHex: yHex,
        scale: scale || 1.0,
        age: 0,
        maxAge: 0.85
      });
    }

    _spawnCallout(xHex, yHex, text, color) {
      this.effects.push({
        type: 'callout',
        xHex: xHex,
        yHex: yHex,
        text: text,
        color: color || '#e6eef5',
        age: 0,
        maxAge: 2.0
      });
    }

    addLog(type, text, tone) {
      var mins = Math.floor(this.time / 60);
      var secs = Math.floor(this.time % 60);
      var stamp = (mins < 10 ? '0' : '') + mins + ':' + (secs < 10 ? '0' : '') + secs;
      this.logs.unshift({ time: stamp, type: type, text: text, tone: tone || 'info' });
      if (this.logs.length > 36) this.logs.pop();
    }

    getSpectrumState() {
      var maxElint = 0;
      var anySaturated = false;
      var lockedCount = 0;
      for (var i = 0; i < this.player.radars.length; i++) {
        var r = this.player.radars[i];
        if (!r.alive) continue;
        if (r.active) {
          maxElint = Math.max(maxElint, r.elintExposure || 0);
          lockedCount += r.lockedUnitIds ? r.lockedUnitIds.length : 0;
          if (r.saturatedTimer > 0) anySaturated = true;
        }
      }
      var hasSeadThreat = this.units.some(function (u) {
        return u.alive && u.faction === 'enemy' && !!u.seadTargetRadarId && !u.returning;
      });
      var hasSat = this.satellites.length > 0;
      var msOn = !!(this.player.radarField && this.player.radarField.multiStaticActive);
      return {
        silent: this.player.emconSilent,
        meterWave: !!this.scenario.playerConfig.meterWave,
        multiStatic: msOn,
        trackChannels: this.scenario.playerConfig.trackChannels,
        maxElint: maxElint,
        lockedCount: lockedCount,
        anySaturated: anySaturated,
        hasSeadThreat: hasSeadThreat,
        hasSat: hasSat,
        time: this.time
      };
    }

    _captureReplayFrame() {
      this.replayFrames.push({
        time: this.time,
        playerHqHp: this.player.hq.hp,
        enemyHqHp: this.enemy.hq.hp,
        playerRadars: this.player.radars.map(function (r) {
          return { id: r.id, col: r.col, row: r.row, alive: r.alive, active: r.active };
        }),
        enemyRadars: this.enemy.radars.map(function (r) {
          return { id: r.id, col: r.col, row: r.row, alive: r.alive, active: r.active };
        }),
        units: this.units.map(function (u) {
          return {
            id: u.id,
            faction: u.faction,
            cardId: u.cardId,
            xHex: u.xHex,
            yHex: u.yHex,
            inEnemyShadow: u.inEnemyShadow,
            detectedByEnemy: u.detectedByEnemy,
            exposeTimer: u.exposeTimer
          };
        }),
        satellites: this.satellites.map(function (s) {
          return { faction: s.faction, centerCol: s.centerCol, halfWidth: s.halfWidth, progress: s.progress };
        })
      });
    }

    _checkWinCondition() {
      if (!this.enemy.hq.alive) {
        this._finishMatch('victory');
      } else if (!this.player.hq.alive) {
        this._finishMatch('defeat');
      }
    }

    forceEndMatch(outcome) {
      if (this.status !== 'playing') return;
      this._finishMatch(outcome === 'victory' ? 'victory' : 'defeat');
    }

    _finishMatch(outcome) {
      this.status = outcome;
      this.fogRevealed = true;
      if (this.tutorial) {
        this.tutorial.completed = (outcome === 'victory');
      }
      this.enemy.hq.revealedToEnemy = true;
      this.player.hq.revealedToEnemy = true;
      for (var i = 0; i < this.enemy.radars.length; i++) this.enemy.radars[i].revealedToEnemy = true;
      for (var j = 0; j < this.player.radars.length; j++) this.player.radars[j].revealedToEnemy = true;
      this._captureReplayFrame();

      if (outcome === 'victory') {
        this.addLog(
          'end',
          this.isTutorial
            ? '[通关] 教学结业！全图迷雾解除，立即开打正式战役！'
            : '[胜利] 敌司令部已摧毁！全图迷雾解除。',
          'good'
        );
      } else {
        this.addLog('end', '[失守] 我方司令部阵亡，全图迷雾解除。', 'danger');
      }
      this._emit('match_end', { outcome: outcome, summary: this.getDebriefSummary() });
    }

    getDebriefSummary() {
      var shadowRatio = 0;
      if (this.stats.totalTimeInRange > 0.15) {
        shadowRatio = Math.round((this.stats.shadowTimeInRange / this.stats.totalTimeInRange) * 100);
      } else if (this.stats.flightTimeTotal > 0.1) {
        shadowRatio = Math.round((this.stats.shadowTimeTotal / this.stats.flightTimeTotal) * 100);
      } else if (this.stats.totalFlightTicks > 0) {
        shadowRatio = Math.round((this.stats.shadowTicks / this.stats.totalFlightTicks) * 100);
      }
      shadowRatio = Math.max(0, Math.min(100, shadowRatio));
      var durSec = Math.max(1, Math.round(this.time));
      var mins = Math.floor(durSec / 60);
      var secs = durSec % 60;
      var durationStr = (mins < 10 ? '0' : '') + mins + ':' + (secs < 10 ? '0' : '') + secs;

      var score = 0;
      if (this.status === 'victory') score += 60;
      score += Math.min(20, Math.round(shadowRatio * 0.4));
      score += this.stats.enemyRadarsDestroyed * 6;
      score += this.stats.emconDodges * 8;
      score += this.stats.channelSaturations * 5;
      if (this.player.hq.hp >= 100) score += 10;
      if (durSec <= 150 && this.status === 'victory') score += 8;

      var rank = 'C';
      var medalTitle = '电磁观察员';
      if (this.isTutorial && this.status === 'victory') {
        rank = 'S';
        medalTitle = '极速结业指挥官';
      } else if (this.status === 'victory' && score >= 88) {
        rank = 'S';
        medalTitle = this.scenarioId === 'era2026' ? '天网破局总师' : '幽灵暗影大师';
      } else if (this.status === 'victory' && score >= 74) {
        rank = 'A';
        medalTitle = '制电磁权王牌';
      } else if (this.status === 'victory') {
        rank = 'B';
        medalTitle = '隐身突防指挥官';
      } else {
        rank = 'C';
        medalTitle = '阵地坚守者';
      }

      var outcomeLabel = this.isTutorial && this.status === 'victory'
        ? '教学结业 · 全部通过'
        : (this.status === 'victory' ? '电磁制胜 · 摧毁敌 HQ' : '防线失守 · 战局复盘');

      return {
        isTutorial: this.isTutorial,
        outcome: this.status,
        outcomeLabel: outcomeLabel,
        scenarioId: this.scenarioId,
        chapter: this.scenario.chapter,
        year: this.scenario.year,
        title: this.scenario.title,
        subtitle: this.scenario.subtitle,
        durationSec: durSec,
        durationStr: durationStr,
        shadowRatio: shadowRatio,
        rank: rank,
        medalTitle: medalTitle,
        score: score,
        playerHqHp: this.player.hq.hp,
        enemyHqHp: this.enemy.hq.hp,
        enemyRadarsDestroyed: this.stats.enemyRadarsDestroyed,
        playerRadarsDestroyed: this.stats.playerRadarsDestroyed,
        channelSaturations: this.stats.channelSaturations,
        emconDodges: this.stats.emconDodges,
        autoEmconTriggers: this.stats.autoEmconTriggers,
        playerSorties: this.stats.playerSorties,
        playerSatellitesUsed: this.stats.playerSatellitesUsed,
        satChargesMax: this.player.satChargesMax,
        satChargesRemaining: this.player.satChargesRemaining,
        enemyUnitsShotDown: this.stats.enemyUnitsShotDown,
        difficultyMode: this.difficultyMode,
        cheatMode: !!this.cheatMode,
        aiAutoPilot: !!this.aiAutoPilot,
        debriefQuote: this.scenario.debriefQuote,
        historyNote: this.scenario.historyNote || ''
      };
    }

    _emit(eventName, payload) {
      try {
        this.onEvent(eventName, payload);
      } catch (e) {
        // Never break simulation on UI callback error
      }
    }
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { RadarShadowEngine: RadarShadowEngine };
  } else {
    root.RadarShadowEngine = RadarShadowEngine;
  }
})(typeof window !== 'undefined' ? window : globalThis);
