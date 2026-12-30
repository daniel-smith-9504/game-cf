/* ============================================================================
 * 雷达暗影：1980→2026  |  js/ai.js
 * Fair Mutual-Fog-of-War AI Commander (Scouting, ELINT, Shadow Routing, EMCON)
 * Plays by the exact same AP, cooldown, finite Satellite, LOS, and Fog rules!
 * Calibrated opening breathing room in 1980/2008 so players can plan calmly.
 * ============================================================================ */
(function (root) {
  'use strict';

  var HexGrid = (typeof module !== 'undefined' && module.exports)
    ? require('./hex.js')
    : root.HexGrid;

  class TacticalAI {
    constructor(engine) {
      this.engine = engine;
      this.decisionTimer = 5.5;
      this.reconSweepIdx = 0;
      this.emconTimers = new Map();
      this.pendingDecoyFollowup = null;
    }

    reset() {
      var eraId = this.engine ? this.engine.scenarioId : 'era1980';
      var isCasual = !this.engine || this.engine.difficultyMode !== 'hardcore';
      // Give players comfortable opening breathing room, especially in casual科普 mode!
      var base = eraId === 'era1980' ? 7.2 : (eraId === 'era2008' ? 5.8 : 4.4);
      this.decisionTimer = isCasual ? base * 1.35 : base;
      this.reconSweepIdx = 0;
      this.emconTimers.clear();
      this.pendingDecoyFollowup = null;
    }

    update(dt) {
      var eng = this.engine;
      if (eng.status !== 'playing') return;

      // Update individual AI radar temporary EMCON silence timers
      var enemyRadars = eng.enemy.radars;
      for (var i = 0; i < enemyRadars.length; i++) {
        var r = enemyRadars[i];
        if (!r.alive) continue;
        var rem = this.emconTimers.get(r.id) || 0;
        if (rem > 0) {
          var next = rem - dt;
          if (next <= 0) {
            this.emconTimers.delete(r.id);
            if (!r.active) {
              r.active = true;
              eng.recomputeRadarFields();
            }
          } else {
            this.emconTimers.set(r.id, next);
          }
        }
      }

      // Check defensive EMCON reaction if a revealed enemy radar is threatened by a detected player striker
      this._checkDefensiveEmcon(dt);

      // Handle coordinated decoy -> strike follow-up
      if (this.pendingDecoyFollowup) {
        this.pendingDecoyFollowup.timer -= dt;
        if (this.pendingDecoyFollowup.timer <= 0) {
          var plan = this.pendingDecoyFollowup;
          if (eng.enemy.ap >= 4 && eng.enemy.cooldowns.stealth <= 0) {
            this._launchStrike(plan.target, plan.seadRadarId);
            this.pendingDecoyFollowup = null;
            this.decisionTimer = 3.6;
            return;
          } else if (this.pendingDecoyFollowup.timer < -5.0) {
            this.pendingDecoyFollowup = null;
          }
        }
      }

      this.decisionTimer -= dt;
      if (this.decisionTimer > 0) return;

      // Gentler cadence during the opening 25s (and in casual mode) so players can read shadows & plan
      var eraId = eng.scenarioId;
      var inOpeningGrace = eng.time < 25;
      var casualMul = eng.difficultyMode === 'hardcore' ? 1.0 : 1.35;
      if (eraId === 'era1980') {
        this.decisionTimer = (inOpeningGrace ? 4.8 : 3.2) * casualMul;
      } else if (eraId === 'era2008') {
        this.decisionTimer = (inOpeningGrace ? 4.0 : 2.6) * casualMul;
      } else {
        this.decisionTimer = (inOpeningGrace ? 3.0 : 2.2) * casualMul;
      }

      this._decideNextAction();
    }

    _checkDefensiveEmcon(dt) {
      var eng = this.engine;
      var smartness = eng.scenario.enemyConfig.emconSmartness || 0.2;
      if (eng.difficultyMode !== 'hardcore') smartness *= 0.65;
      if (smartness <= 0.05 || dt <= 0) return;

      // Frame-rate and slow-mo independent trigger probability
      var triggerProb = 1 - Math.exp(-smartness * 1.45 * dt);

      var enemyRadars = eng.enemy.radars;
      for (var i = 0; i < enemyRadars.length; i++) {
        var r = enemyRadars[i];
        if (!r.alive || !r.active) continue;
        if (!r.revealedToEnemy) continue;
        for (var j = 0; j < eng.units.length; j++) {
          var u = eng.units[j];
          if (!u.alive || u.faction !== 'player' || u.cardId !== 'stealth' || !u.detectedByEnemy) continue;
          var dist = HexGrid.hexDistance(r, u);
          if (dist <= 3.5 && eng.rand() < triggerProb) {
            r.active = false;
            this.emconTimers.set(r.id, 4.2);
            eng.recomputeRadarFields();
            eng.addLog('enemy_emcon', '敌方雷达切入短暂 EMCON 静默规避打击！', 'warn');
            break;
          }
        }
      }
    }

    _decideNextAction() {
      var eng = this.engine;
      var ef = eng.enemy;
      var pf = eng.player;
      var inOpeningGrace = eng.time < 25;

      var knownHq = pf.hq.alive && pf.hq.revealedToEnemy;
      var knownRadars = pf.radars.filter(function (r) {
        return r.alive && (r.revealedToEnemy || r.elintExposure >= 0.95);
      });

      var activeEnemyRecon = eng.units.filter(function (u) {
        return u.alive && u.faction === 'enemy' && u.cardId === 'recon';
      }).length;

      var activeEnemyStrikers = eng.units.filter(function (u) {
        return u.alive && u.faction === 'enemy' && u.cardId === 'stealth';
      }).length;

      // 1. Finite Orbital Satellite usage (strictly respects era satMaxCharges: 0 in 1980, 1 in 2008, 2 in 2026!)
      if (!knownHq && ef.satChargesRemaining > 0 && ef.cooldowns.satellite <= 0 && ef.ap >= 3.2 &&
          ((eng.scenarioId === 'era2026' && eng.time > 22) || (eng.scenarioId === 'era2008' && eng.time > 46))) {
        var targetCol = 1 + Math.floor(eng.rand() * 2);
        if (eng.launchSatellite('enemy', targetCol)) {
          return;
        }
      }

      // 2. If Player HQ is known and the opening delay has elapsed, launch a coordinated strike.
      var hqStrikeReady = eng.time >= (ef.cfg.hqStrikeEarliestTime || 0);
      var maxStrikers = (inOpeningGrace && eng.scenarioId !== 'era2026') ? 1 : 2;
      if (knownHq && hqStrikeReady && activeEnemyStrikers < maxStrikers) {
        var playerActiveRadars = pf.radars.filter(function (r) { return r.alive && r.active; }).length;
        if (playerActiveRadars >= 1 && ef.ap >= 6.2 && ef.cooldowns.decoy <= 0 && eng.rand() < 0.58) {
          if (this._launchDecoy({ col: pf.hq.col, row: pf.hq.row })) {
            this.pendingDecoyFollowup = {
              target: { col: pf.hq.col, row: pf.hq.row },
              timer: 1.6,
              seadRadarId: null
            };
            return;
          }
        }
        if (ef.ap >= 4.0 && ef.cooldowns.stealth <= 0) {
          this._launchStrike({ col: pf.hq.col, row: pf.hq.row }, null);
          return;
        }
      }

      // 3. If a Player Radar is exposed (spotted or broadcasting via ELINT) -> SEAD Strike!
      // In 1980/2008 opening 16s, let player scout first before launching SEAD
      var seadReadyByTime = eng.scenarioId === 'era2026' ? eng.time > 10 : eng.time > 18;
      if (seadReadyByTime && knownRadars.length > 0 && activeEnemyStrikers < 1 && ef.ap >= 4.2 && ef.cooldowns.stealth <= 0) {
        var chosenRadar = knownRadars[Math.floor(eng.rand() * knownRadars.length)];
        var activeOnes = knownRadars.filter(function (r) { return r.active; });
        var targetRadar = activeOnes.length > 0 ? activeOnes[0] : chosenRadar;

        if (eng.scenarioId !== 'era1980' && ef.ap >= 6.4 && ef.cooldowns.decoy <= 0 && eng.rand() < 0.45) {
          if (this._launchDecoy({ col: targetRadar.col, row: targetRadar.row })) {
            this.pendingDecoyFollowup = {
              target: { col: targetRadar.col, row: targetRadar.row },
              timer: 1.5,
              seadRadarId: targetRadar.id
            };
            return;
          }
        }
        if (this._launchStrike({ col: targetRadar.col, row: targetRadar.row }, targetRadar.id)) {
          return;
        }
      }

      // 4. Scout unexplored West coast corridors using Recon Drones!
      if (!knownHq && activeEnemyRecon < 1 && ef.ap >= 2.2 && ef.cooldowns.recon <= 0) {
        this._launchRecon();
        return;
      }

      // 5. Occasional decoy probe in 2008/2026 after opening grace
      if (!inOpeningGrace && ef.ap >= 7.8 && ef.cooldowns.decoy <= 0 && eng.scenarioId !== 'era1980') {
        var probeRow = 2 + Math.floor(eng.rand() * 7);
        this._launchDecoy({ col: 2, row: probeRow });
      }
    }

    _buildSmartPath(start, goal, avoidRadars) {
      var eng = this.engine;
      var cols = eng.cols;
      var rows = eng.rows;
      var knownPlayerRadars = eng.player.radars.filter(function (r) {
        return r.alive && r.active && (r.revealedToEnemy || r.elintExposure >= 0.85);
      });

      var dangerVisible = null;
      var safeShadow = null;
      if (avoidRadars && knownPlayerRadars.length > 0) {
        var net = HexGrid.computeFactionRadarNetwork(
          eng.gridApi,
          knownPlayerRadars,
          eng.scenario.playerConfig.multiStatic
        );
        dangerVisible = net.visible;
        safeShadow = net.shadowed;
      }

      return HexGrid.findPath(start, goal, cols, rows, function (c, r) {
        var k = HexGrid.keyOf(c, r);
        var cost = 1.0;
        if (dangerVisible && dangerVisible.has(k)) {
          cost += 3.2;
        }
        if (safeShadow && safeShadow.has(k)) {
          cost -= 0.25;
        }
        if (eng.getElev(c, r) === 3) {
          cost += 0.15;
        }
        return Math.max(0.5, cost);
      }, 0.5);
    }

    _launchRecon() {
      var eng = this.engine;
      var sweepTargets = [
        { col: 1, row: 2 },
        { col: 1, row: 5 },
        { col: 1, row: 8 },
        { col: 2, row: 3 },
        { col: 2, row: 7 },
        { col: 1, row: 1 },
        { col: 1, row: 9 }
      ];

      var chosen = sweepTargets[this.reconSweepIdx % sweepTargets.length];
      var foundUnexplored = false;
      for (var i = 0; i < sweepTargets.length; i++) {
        var idx = (this.reconSweepIdx + i) % sweepTargets.length;
        var cand = sweepTargets[idx];
        var fogCell = eng.enemy.fog[HexGrid.keyOf(cand.col, cand.row)];
        if (!fogCell || fogCell.state === 'unknown') {
          chosen = cand;
          this.reconSweepIdx = idx + 1;
          foundUnexplored = true;
          break;
        }
      }
      if (!foundUnexplored) {
        this.reconSweepIdx++;
      }

      var start = { col: eng.enemy.hq.col, row: eng.enemy.hq.row };
      var path = this._buildSmartPath(start, chosen, true);
      return eng.launchAirUnit('enemy', 'recon', path, null);
    }

    _launchStrike(target, seadRadarId) {
      var eng = this.engine;
      var start = { col: eng.enemy.hq.col, row: eng.enemy.hq.row };
      var path = this._buildSmartPath(start, target, true);
      return eng.launchAirUnit('enemy', 'stealth', path, { seadTargetRadarId: seadRadarId });
    }

    _launchDecoy(target) {
      var eng = this.engine;
      var start = { col: eng.enemy.hq.col, row: eng.enemy.hq.row };
      var path = this._buildSmartPath(start, target, false);
      return eng.launchAirUnit('enemy', 'decoy', path, null);
    }
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { TacticalAI: TacticalAI };
  } else {
    root.TacticalAI = TacticalAI;
  }
})(typeof window !== 'undefined' ? window : globalThis);
