/* ==========================================================================
   battle.js · 上半屏自由移动战场引擎（闯关守城墙 + 联机双城墙对推）
   特色：
   - 取消一列一列轨道限制，我方与敌方单位在开阔海滩战场上 2D 自由寻敌、斜向支援、自然散开混战
   - 棋盘正前方设置厚实卡通石砖【防线城墙】，消除后我方角色越过城垛跃入战场
   - 完整支持 3/4/5 消三阶全身进化、Boss 棋盘干扰、五消大招、六大网梗技能卡与 PvP 互丢障碍
   ========================================================================== */
(function (global) {
  const G = (global.MemeGame = global.MemeGame || {});

  class BattleEngine {
    constructor(canvas, callbacks) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.cb = callbacks || {};
      this.width = 380;
      this.height = 240;
      this.time = 0;
      this.speedMult = 1;
      this.paused = false;
      this.finished = false;

      this.mode = 'pve'; // 'pve' | 'pvp'
      this.stage = null;
      this.pvpOpponent = null;
      this.match3 = null;

      this.allies = [];
      this.enemies = [];
      this.projectiles = [];
      this.vfx = [];
      this.floatNums = [];
      this.wallHitFlash = 0;
      this.oppWallHitFlash = 0;
      this.screenShake = 0;

      // 装饰小物件（海星、小鹅卵石，增强开阔沙滩自由战场氛围）
      this.beachProps = [
        { rx: 0.14, ry: 0.34, kind: 'star' },
        { rx: 0.83, ry: 0.42, kind: 'pebble' },
        { rx: 0.28, ry: 0.62, kind: 'pebble' },
        { rx: 0.72, ry: 0.25, kind: 'star' },
        { rx: 0.52, ry: 0.50, kind: 'pebble' }
      ];

      // 我方与敌方/Boss 状态
      this.mainHero = G.HEROES[0];
      this.unlockedHeroIds = new Set(['naiwa']);
      this.playerHp = 150;
      this.playerMaxHp = 150;
      this.oppHp = 2000;
      this.oppMaxHp = 2000;
      this.pvpTimeLeft = 120;

      // 五消大招 & 累计消除召唤最强进度 & 技能卡冷却
      this.ultCharge = 0;
      this.apexTarget = 46;    // 每累计蓄力满 46 点（消除+击杀）点亮【SSR觉醒卡】，蓄满后可随时点击释放全屏终极觉醒大招！
      this.apexProgress = 0;
      this.ssrReady = false;
      this.difficulty = G.DIFFICULTIES ? G.DIFFICULTIES.normal : { id: 'normal', hpMult: 0.52, atkMult: 0.52, spdMult: 0.82, countMult: 0.72, initObsMult: 0.30, coinMult: 1.0, raidInterval: 0, raidMinStage: 999, bossSkillCdMult: 1.35 };
      this.raidTimer = 20;
      this.obstacleOverload = false;
      this.obstacleCount = 0;
      this.skillStates = [];
      this.buffTimers = { jingshen: 0, jiafang: 0 };
      this.alliesSlowTimer = 0;
      this.meteorTimer = 0;
      this.mamboTimer = 0;
      this.caoTimer = 0;
      this.runStats = this._defaultRunStats();

      // 波次控制 (PvE)
      this.waveIdx = 0;
      this.waveSpawned = 0;
      this.waveTimer = 0;
      this.bossSpawned = false;
      this.activeBoss = null;

      // PvP 录制与统计
      this.elapsedBattle = 0;
      this.recordedEvents = [];
      this.pvpNextSpawn = 1.6;
      this.pvpGhostCursor = 0;
      this.pvpGarbageSent = 0;
      this.kills = 0;
      this.totalMatches = 0;
      this.maxCombo = 0;
    }

    _defaultRunStats() {
      return {
        atkMult: 1,
        hpMult: 1,
        spdMult: 1,
        critRate: 0.08,
        globalSlow: 0,
        ultGainMult: 1,
        cdMult: 1,
        bonus4: 0,
        autoMeteor: 0,
        comboSpawn: 0,
        mamboHeal: 0,
        reflectRate: 0,
        bonusKnock: 0,
        caoBurst: 0,
        coinBonus: 0
      };
    }

    resize() {
      if (!this.canvas || !this.canvas.parentElement) return;
      const rect = this.canvas.parentElement.getBoundingClientRect();
      if (rect.width < 20 || rect.height < 20) return;
      const w = Math.max(260, Math.floor(rect.width));
      const h = Math.max(150, Math.floor(rect.height));
      const isMobile = (global.innerWidth || 400) <= 520;
      const dpr = Math.min(global.devicePixelRatio || 1, isMobile ? 1.65 : 2);
      this.width = w;
      this.height = h;
      this.canvas.width = Math.round(w * dpr);
      this.canvas.height = Math.round(h * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this._bgGrad = null;
      this._bgGradMode = null;
      this._wallGradNormal = null;
      this._wallGradHit = null;
    }

    // 城墙顶沿 Y 坐标（棋盘正前方厚实城墙，紧凑比例给战场留出更大交锋空间）
    getWallY() {
      return this.height - 34;
    }

    getTopWallY() {
      return this.mode === 'pvp' ? 32 : 20;
    }

    spawnXFromCol(col) {
      const ratio = (col + 0.5) / G.GRID_COLS;
      const raw = ratio * (this.width - 44) + 22 + (Math.random() - 0.5) * 26;
      return Math.max(24, Math.min(this.width - 24, raw));
    }

    start(options) {
      const save = G.Storage.data;
      this.mode = options.mode || 'pve';
      this.stage = options.stage || G.STAGES[0];
      this.pvpOpponent = options.opponent || null;
      this.match3 = options.match3;

      this.mainHero = G.HEROES.find(h => h.id === save.selectedHero) || G.HEROES[0];
      this.unlockedHeroIds = new Set(save.unlockedHeroes);
      const diffId = (save.settings && save.settings.difficulty) || 'normal';
      this.difficulty = (G.DIFFICULTIES && G.DIFFICULTIES[diffId]) || (G.DIFFICULTIES && G.DIFFICULTIES.normal) || { id: 'normal', hpMult: 0.52, atkMult: 0.52, spdMult: 0.82, countMult: 0.72, initObsMult: 0.30, coinMult: 1.0, raidInterval: 0, raidMinStage: 999, bossSkillCdMult: 1.35 };
      this.raidTimer = (this.difficulty.raidInterval > 0 && this.stage.id >= (this.difficulty.raidMinStage || 26)) ? this.difficulty.raidInterval : 0;
      this.obstacleOverload = false;
      this.obstacleCount = 0;

      this.runStats = this._defaultRunStats();
      this.stageTheme = (this.mode === 'pve' && this.stage && this.stage.theme) ? this.stage.theme : null;
      this.runStats.atkMult += (save.permUpgrades.atk || 0) * 0.12;
      this.runStats.ultGainMult += (save.permUpgrades.charge || 0) * 0.12;
      if (this.stageTheme && this.stageTheme.ultChargeMult) {
        this.runStats.ultGainMult *= this.stageTheme.ultChargeMult;
      }
      if (this.mainHero.id === 'doro') this.runStats.critRate += 0.15;
      if (this.mainHero.id === 'guga') this.runStats.hpMult += 0.22;
      if (this.mainHero.id === 'fatfish') this.runStats.globalSlow = Math.max(this.runStats.globalSlow, 0.25);
      if (this.mainHero.id === 'naiwa') this.runStats.spdMult += 0.15;
      if (this.mainHero.id === 'doroguga') {
        this.runStats.critRate += 0.15;
        this.runStats.hpMult += 0.18;
      }

      const baseWall = this.mode === 'pvp' ? 2000 : (140 + (save.permUpgrades.wall || 0) * 30);
      this.playerMaxHp = baseWall;
      this.playerHp = baseWall;
      this.oppMaxHp = 2000;
      this.oppHp = 2000;
      this.pvpTimeLeft = 120;

      this.allies = [];
      this.enemies = [];
      this.projectiles = [];
      this.vfx = [];
      this.floatNums = [];
      this.wallHitFlash = 0;
      this.oppWallHitFlash = 0;
      this.screenShake = 0;

      this.ultCharge = 15;
      this.apexProgress = 0;
      this.ssrReady = false;
      this.buffTimers = { jingshen: 0, jiafang: 0 };
      this.alliesSlowTimer = 0;
      this.meteorTimer = 4;
      this.mamboTimer = 5;
      this.caoTimer = 5;

      this.skillStates = (save.equippedSkills || ['sanlian']).map(id => {
        const card = G.SKILL_CARDS.find(s => s.id === id);
        if (!card) return null;
        const lockedSanlian = id === 'sanlian' && !(G.ToySDK && G.ToySDK.sanlianState && G.ToySDK.sanlianState.unlocked);
        return { card, cdLeft: lockedSanlian ? 0 : 2.5 };
      }).filter(Boolean);

      this.waveIdx = 0;
      this.waveSpawned = 0;
      this.waveTimer = 1.0;
      this.bossSpawned = false;
      this.activeBoss = null;
      if (this.stageTheme && this.stageTheme.banner) {
        this._addBannerVfx(this.stageTheme.banner, this.stageTheme.color || '#FFE46B');
      }

      this.elapsedBattle = 0;
      this.recordedEvents = [];
      this.pvpNextSpawn = 1.5;
      this.pvpGhostCursor = 0;
      this.pvpGarbageSent = 0;
      this.kills = 0;
      this.totalMatches = 0;
      this.maxCombo = 0;
      this.paused = false;
      this.finished = false;

      this.resize();
      requestAnimationFrame(() => this.resize());
      this._syncHUD();
    }

    // ============== 接收来自 Match3 的消除事件 ==============
    onMatchResolved(payload) {
      if (this.finished) return;
      const { events, totalCleared, combo, obstaclesBroken } = payload;
      this.totalMatches += events.length;
      if (combo > this.maxCombo) this.maxCombo = combo;

      if (combo >= 2 && this.cb.onCombo) this.cb.onCombo(combo);

      // 统一按本轮最高连消档位发送 B站 弹幕 + 专属弹幕音效（三消/四消/五消/高连击均有清脆反馈且不刷屏！）
      const hasMatch5 = events.some(e => e.kind === 'five' || e.kind === 'rainbow' || e.kind === 'rainbowBurst' || e.kind === 'super_combo');
      const hasMatch4 = events.some(e => e.kind === 'four' || e.kind === 'lt' || e.kind === 'lineBurst' || e.kind === 'bombBurst');
      const hasMatch3 = events.some(e => e.kind === 'three' || (e.tier || 1) === 1);
      if (this.cb.onDanmaku) {
        if (hasMatch5) {
          this.cb.onDanmaku('match5', combo);
        } else if (hasMatch4) {
          this.cb.onDanmaku('match4', combo);
        } else if (combo >= 3) {
          this.cb.onDanmaku('combo', combo);
        } else if (hasMatch3) {
          this.cb.onDanmaku('match3', combo);
        }
      }

      // 充能机制偏向奖励 4消/5消/清障（单纯无脑 3 消充能变慢，倒逼玩家找高阶组合！）
      const highBonus = events.reduce((acc, e) => acc + (e.tier >= 3 ? 14 : (e.tier >= 2 ? 6 : 0)), 0);
      let gain = (totalCleared * 1.45 + highBonus + obstaclesBroken * (this.mainHero.id === 'fatfish' ? 7.5 : 3.5)) * this.runStats.ultGainMult;
      this.ultCharge = Math.min(100, this.ultCharge + gain);

      // 多消/连消触发【角色专属网梗动态特效】+ 侧边立绘联动气泡！
      const hasMulti = combo >= 2 || events.some(e => e.tier >= 2 || e.kind === 'rainbow' || e.kind === 'super_combo');
      if (hasMulti) {
        this._spawnMemeComboVfx(combo, events);
        if (this.cb.onSideReact) {
          this.cb.onSideReact(this.mainHero, combo >= 3 ? 'big' : 'combo', combo);
        }
      }

      // 累计蓄力为【SSR 觉醒卡】充能（消除方块 + 高阶多消 + 清障均会加速充能，蓄满后保留由玩家自主点击释放全屏大招！）
      const ssrBonus = events.reduce((acc, e) => acc + (e.tier >= 3 ? 6 : (e.tier >= 2 ? 3 : 0)), 0) + (obstaclesBroken || 0) * 2;
      this.addApexCharge(totalCleared + ssrBonus);

      for (const ev of events) {
        let effectiveTier = ev.tier;
        if (this.buffTimers.jingshen > 0 && effectiveTier < 2) {
          effectiveTier = 2;
        }
        const spawnTier = effectiveTier >= 3 ? 3 : (effectiveTier >= 2 ? 2 : 1);
        const tileIdx = ev.type;
        const comboBonus = 1 + Math.max(0, combo - 1) * 0.15;

        if (ev.kind === 'rainbow' || ev.kind === 'rainbowBurst' || ev.kind === 'super_combo') {
          const cols = (ev.colsHit && ev.colsHit.length) ? ev.colsHit : [1, 3, 5];
          cols.slice(0, 5).forEach((col, i) => {
            this.spawnAlly(tileIdx, i % 2 === 0 ? 3 : 2, col, comboBonus);
          });
        } else {
          this.spawnAlly(tileIdx, spawnTier, ev.col, comboBonus);
          if (ev.kind === 'lt' || ev.kind === 'bombBurst') {
            const sideCol = Math.max(0, Math.min(G.GRID_COLS - 1, ev.col + (Math.random() < 0.5 ? -1 : 1)));
            this.spawnAlly(tileIdx, 2, sideCol, comboBonus);
          }
          if ((ev.kind === 'four' || ev.kind === 'lineBurst') && this.runStats.bonus4 > 0) {
            for (let b = 0; b < this.runStats.bonus4; b++) {
              this.spawnAlly(tileIdx, 2, ev.col, comboBonus);
            }
          }
        }

        const sendsGarbage = this.mode === 'pvp' && (spawnTier >= 2 || combo >= 3);
        if (this.mode === 'pvp') {
          this.recordedEvents.push({
            t: this.elapsedBattle,
            col: ev.col,
            heroIdx: tileIdx,
            tier: spawnTier,
            garbage: sendsGarbage
          });
          if (sendsGarbage) {
            this.pvpGarbageSent++;
            this._spawnGarbageMissile(ev.col);
            if (this.cb.onDanmaku && Math.random() < 0.65) this.cb.onDanmaku('pvp');
          }
          if (this.isLivePvp()) {
            G.Net.sendBattleAction({
              kind: 'spawn',
              tileIdx,
              tier: spawnTier,
              col: ev.col,
              garbage: sendsGarbage,
              garbageCount: spawnTier >= 3 ? 2 : (sendsGarbage ? 1 : 0),
              heroId: this.mainHero.id
            });
          }
        }

        if (ev.triggerUlt) {
          this.triggerHeroUltimate(true);
        }
      }

      if (combo >= 2 && this.runStats.comboSpawn > 0) {
        const randCol = Math.floor(Math.random() * G.GRID_COLS);
        this.spawnAlly(0, 2, randCol, 1.15);
      }

      this._syncHUD();
    }

    // ============== 多消角色专属梗动态特效（辅助压血与控场，不再无脑秒清全屏） ==============
    _spawnMemeComboVfx(combo, events) {
      const hero = this.mainHero;
      const maxTier = Math.max(1, ...events.map(e => e.tier || 1));
      const intensity = maxTier >= 3 ? 2 : (combo >= 3 ? 2 : 1);
      const dmg = Math.round((14 + intensity * 11) * this.runStats.atkMult);
      // 3/4消与连击阶段由棋盘文字旁白语音独立播报，不叠加角色大招人声，避免双人声冲突！

      if (hero.id === 'naiwa') {
        this.vfx.push({ kind: 'memeLaughWave', x: this.width * 0.5, y: this.height * 0.48, r: 165, life: 0.72, maxLife: 0.72, text: intensity >= 2 ? '哈哈哈哈哈!!' : '拍肚震荡!' });
        this.enemies.slice(0, 3).forEach(e => {
          this._damageUnit(e, dmg, intensity >= 2);
          if (!e.isBoss && !e.knockResist) e.y = Math.max(24, e.y - 10);
        });
      } else if (hero.id === 'doro') {
        const count = 2 + intensity;
        for (let i = 0; i < count; i++) {
          this.vfx.push({
            kind: 'memeOrangeComet',
            sx: 20 + Math.random() * (this.width - 40),
            sy: this.getWallY() - 10,
            tx: 30 + Math.random() * (this.width - 60),
            ty: 28 + Math.random() * (this.height * 0.45),
            life: 0.52,
            maxLife: 0.52
          });
        }
        this.enemies.slice(0, 3).forEach(e => this._damageUnit(e, dmg, intensity >= 2));
      } else if (hero.id === 'guga') {
        this.vfx.push({ kind: 'memeBoxingSmash', x: this.width * 0.5, y: this.height * 0.44, life: 0.58, maxLife: 0.58 });
        this.enemies.slice(0, 3).forEach(e => {
          this._damageUnit(e, dmg, intensity >= 2);
          if (!e.isBoss && !e.knockResist) e.y = Math.max(24, e.y - 14);
        });
      } else if (hero.id === 'fatfish') {
        this.vfx.push({ kind: 'memeRiceTsunami', x: this.width * 0.5, y: this.height * 0.45, life: 0.68, maxLife: 0.68 });
        this.enemies.slice(0, 4).forEach(e => {
          this._damageUnit(e, dmg, intensity >= 2);
          e.slowTimer = Math.max(e.slowTimer, 1.8);
          e.slowFactor = Math.max(e.slowFactor, 0.42);
        });
      } else if (hero.id === 'doroguga') {
        // 咕嘎×Doro 合体多消特效：同步爆发欧润吉流星雨 + 大红拳套震荡重击！
        const count = 2 + intensity;
        for (let i = 0; i < count; i++) {
          this.vfx.push({
            kind: 'memeOrangeComet',
            sx: 20 + Math.random() * (this.width - 40),
            sy: this.getWallY() - 10,
            tx: 30 + Math.random() * (this.width - 60),
            ty: 28 + Math.random() * (this.height * 0.45),
            life: 0.52,
            maxLife: 0.52
          });
        }
        this.vfx.push({ kind: 'memeBoxingSmash', x: this.width * 0.5, y: this.height * 0.44, life: 0.58, maxLife: 0.58 });
        this.enemies.slice(0, 4).forEach(e => {
          this._damageUnit(e, Math.round(dmg * 1.15), true);
          if (!e.isBoss && !e.knockResist) e.y = Math.max(24, e.y - 16);
        });
      }
      this.screenShake = Math.max(this.screenShake, 0.14);
    }

    // ============== SSR 觉醒卡蓄力系统：满蓄后立即自动释放，无需手动点按！ ==============
    addApexCharge(amount) {
      if (this.finished || amount <= 0) return;
      const wasReady = this.ssrReady;
      this.apexProgress = Math.min(this.apexTarget, this.apexProgress + amount);
      if (this.apexProgress >= this.apexTarget && !wasReady) {
        this.ssrReady = true;
        if (!this.paused) {
          this.triggerSsrFullscreenUlt();
        }
      }
    }

    // 玩家手动点击蓄满的 SSR 觉醒卡（或按空格键）→ 触发角色专属全屏毁灭大招 + SSR 无底框特写 + 限时22s最强觉醒形态！
    triggerSsrFullscreenUlt() {
      if (this.finished || this.paused) return false;
      if (!this.ssrReady) return false;
      this.apexProgress = 0;
      this.ssrReady = false;
      G.Audio && G.Audio.ssrUnleash && G.Audio.ssrUnleash(this.mainHero.id);
      this.summonApexHero(true);
      this._syncHUD();
      return true;
    }

    // ============== SSR 觉醒召唤 + 五主角全屏终极毁灭大招 ==============
    summonApexHero(fromSsrCard = false) {
      const hero = this.mainHero;
      const spec3 = hero.tiers[3];
      const cs = hero.combatSprites || { apex: 3, 3: 3 };
      const apexImgIdx = cs.apex != null ? cs.apex : (cs[3] != null ? cs[3] : 0);

      if (G.Audio && G.Audio.playHeroUltVoice) G.Audio.playHeroUltVoice(hero.id);
      else G.Audio && G.Audio.ult();
      this.screenShake = 0.62;

      // 场上最多同时存在 1 位最强觉醒；若已有则回满状态＆续时并二次爆发！
      const existingApex = this.allies.find(u => u.isApex);
      if (existingApex) {
        existingApex.hp = existingApex.maxHp;
        existingApex.apexLife = 22;
        existingApex.apexMaxLife = 22;
        this._addFloatNum(existingApex.x, existingApex.y - 34, '👑 SSR全屏续能爆发!', '#FFE46B');
      } else {
        const apexUnit = {
          side: 'ally',
          isApex: true,
          apexLife: 22,
          apexMaxLife: 22,
          heroIdx: hero.index,
          heroId: hero.id,
          spriteHero: hero.id,
          attackStyle: hero.id === 'doroguga' ? 'duo' : hero.id,
          tileIdx: 0,
          prop: 'apex',
          combatImgIdx: apexImgIdx,
          tier: 4,
          x: this.width * 0.5,
          y: this.getWallY() - 8,
          facing: 1,
          hopTimer: 0.34,
          patrolX: this.width * 0.5,
          patrolY: this.height * 0.44,
          radius: 28,
          hp: Math.round(spec3.hp * 2.2 * this.runStats.hpMult),
          maxHp: Math.round(spec3.hp * 2.2 * this.runStats.hpMult),
          atk: Math.round(spec3.atk * 2.1 * this.runStats.atkMult),
          speed: spec3.speed * 1.12 * this.runStats.spdMult,
          range: Math.max(55, spec3.range + 22),
          fireCd: Math.max(0.40, spec3.fireCd * 0.82),
          cdLeft: 0.1,
          aoe: 78,
          slow: Math.max(0.32, spec3.slow || 0),
          knock: 26,
          healWall: 14,
          color: hero.apexColor || '#FFE46B',
          hitFlash: 0,
          animPhase: 0,
          attackAnim: 0,
          attackDur: 0.42,
          attackAngle: -Math.PI / 2,
          attackSeq: 0
        };
        this.allies.push(apexUnit);
      }

      // ===== 释放各角色专属【全屏 SSR 终极毁灭大招】与巨幅画布特效 =====
      if (this.isLivePvp()) {
        G.Net.sendBattleAction({ kind: 'apex', heroId: hero.id, garbage: true, garbageCount: 2 });
      }
      const stIdx = this.stage ? this.stage.id : 1;
      const stageMult = 1 + Math.min(25, stIdx) * 0.085 + Math.max(0, stIdx - 25) * 0.058;
      const ssrDmg = Math.round(135 * this.runStats.atkMult * stageMult);

      if (hero.id === 'naiwa') {
        this._addBannerVfx('🤣 SSR全屏·奶娃声波核爆！！', '#FFD43B');
        this.vfx.push({
          kind: 'ssrFullscreen',
          heroId: 'naiwa',
          life: 1.85,
          maxLife: 1.85,
          words: Array.from({ length: 22 }, (_, i) => ({
            text: i % 4 === 0 ? '哈哈哈哈!' : (i % 4 === 1 ? '一体成型!' : (i % 4 === 2 ? '全网呼叫!' : '奶家人!')),
            rx: 0.1 + ((i * 23) % 82) / 100,
            ry: 0.1 + ((i * 31) % 72) / 100,
            delay: (i % 6) * 0.07,
            rot: ((i % 5) - 2) * 0.18
          }))
        });
        this.enemies.forEach(e => {
          this._damageUnit(e, Math.round(ssrDmg * 2.1), true);
          this._applyEnemyStun(e, e.isBoss ? 2.6 : 4.6, true);
          if (!e.isBoss) e.y = Math.max(22, e.y - 54);
        });
        this.healPlayerWall(Math.round(this.playerMaxHp * 0.25));
        if (this.mode === 'pvp') this._damageOppWall(115);

      } else if (hero.id === 'doro') {
        this._addBannerVfx('🍊 SSR全屏·天降欧润吉审判！！', '#FF85B3');
        this.vfx.push({
          kind: 'ssrFullscreen',
          heroId: 'doro',
          life: 1.9,
          maxLife: 1.9,
          meteors: Array.from({ length: 16 }, (_, i) => ({
            rx: 0.06 + ((i * 19) % 88) / 100,
            ry: 0.14 + ((i * 29) % 66) / 100,
            r: 20 + (i % 4) * 6,
            delay: (i % 8) * 0.075
          }))
        });
        this.enemies.forEach(e => {
          this._damageUnit(e, Math.round(ssrDmg * 2.4), true);
          e.y = Math.max(22, e.y - (e.isBoss ? 28 : 88));
          e.slowTimer = Math.max(e.slowTimer, 5.5);
          e.slowFactor = Math.max(e.slowFactor, 0.55);
          this._applyEnemyStun(e, e.isBoss ? 2.0 : 3.2, false);
        });
        this.healPlayerWall(Math.round(this.playerMaxHp * 0.15));
        if (this.mode === 'pvp') {
          this._damageOppWall(130);
          this._spawnGarbageMissile(1);
          this._spawnGarbageMissile(3);
          this._spawnGarbageMissile(5);
        }

      } else if (hero.id === 'guga') {
        this._addBannerVfx('🥊 SSR全屏·百裂烈焰薯条终结技！！', '#FF4D6D');
        this.vfx.push({
          kind: 'ssrFullscreen',
          heroId: 'guga',
          life: 1.9,
          maxLife: 1.9,
          fists: Array.from({ length: 20 }, (_, i) => ({
            side: i % 2 === 0 ? -1 : 1,
            ry: 0.12 + ((i * 21) % 72) / 100,
            delay: i * 0.045,
            size: 20 + (i % 3) * 5
          })),
          fries: Array.from({ length: 26 }, (_, i) => ({
            rx: (i + 0.4) / 26,
            phase: i * 1.15
          }))
        });
        this.enemies.forEach(e => {
          this._damageUnit(e, Math.round(ssrDmg * 2.25), true);
          const kb = e.isBoss ? 18 : Math.round(66 * (1 - (e.knockResist || 0)));
          e.y = Math.max(22, e.y - kb);
          this._applyEnemyStun(e, e.isBoss ? 2.5 : 4.2, false);
          e.vulnTimer = Math.max(e.vulnTimer, 6.5);
        });
        this.allies.forEach(u => {
          u.hp = Math.min(u.maxHp, u.hp + Math.round(u.maxHp * 0.45));
        });
        this.healPlayerWall(Math.round(this.playerMaxHp * 0.15));
        this.buffTimers.jiafang = Math.max(this.buffTimers.jiafang, 5.0);
        if (this.mode === 'pvp') this._damageOppWall(122);

      } else if (hero.id === 'fatfish') {
        const cleared = this.match3 ? this.match3.clearObstacles(10) : 0;
        this._addBannerVfx(`⏳ SSR全屏·R1深度停机海啸（清障×${cleared}）！！`, '#38BDF8');
        this.vfx.push({
          kind: 'ssrFullscreen',
          heroId: 'fatfish',
          cleared,
          life: 1.95,
          maxLife: 1.95,
          tokens: Array.from({ length: 28 }, (_, i) => ({
            rx: 0.05 + ((i * 17) % 90) / 100,
            ry: 0.08 + ((i * 23) % 76) / 100,
            txt: i % 3 === 0 ? '🍚' : (i % 3 === 1 ? 'Token' : 'R1')
          }))
        });
        const mult = 1.90 + cleared * 0.20;
        this.enemies.forEach(e => {
          this._damageUnit(e, Math.round(ssrDmg * mult), true);
          this._applyEnemyStun(e, e.isBoss ? 2.6 : 4.8, false);
          e.slowTimer = Math.max(e.slowTimer, 6.5);
          e.slowFactor = Math.max(e.slowFactor, e.isBoss ? 0.48 : 0.70);
          if (e.skillLeft != null) e.skillLeft = Math.max(e.skillLeft, 6.5);
        });
        this.healPlayerWall(Math.round(this.playerMaxHp * 0.22));
        if (this.mode === 'pvp') this._damageOppWall(115 + cleared * 14);

      } else if (hero.id === 'doroguga') {
        this._addBannerVfx('💞 SSR全屏·天下第一好双子超新星！！', '#FF5C8D');
        this.vfx.push({
          kind: 'ssrFullscreen',
          heroId: 'doroguga',
          life: 2.0,
          maxLife: 2.0,
          meteors: Array.from({ length: 12 }, (_, i) => ({
            rx: 0.08 + ((i * 23) % 84) / 100,
            ry: 0.14 + ((i * 31) % 62) / 100,
            r: 20 + (i % 3) * 5,
            delay: (i % 6) * 0.08
          })),
          fists: Array.from({ length: 14 }, (_, i) => ({
            side: i % 2 === 0 ? -1 : 1,
            ry: 0.14 + ((i * 25) % 68) / 100,
            delay: i * 0.055,
            size: 19 + (i % 3) * 4
          }))
        });
        this.enemies.forEach(e => {
          this._damageUnit(e, Math.round(ssrDmg * 2.45), true);
          e.y = Math.max(22, e.y - (e.isBoss ? 26 : 78));
          e.slowTimer = Math.max(e.slowTimer, 5.0);
          e.slowFactor = Math.max(e.slowFactor, 0.52);
          this._applyEnemyStun(e, e.isBoss ? 2.5 : 4.2, false);
          e.vulnTimer = Math.max(e.vulnTimer, 6.5);
        });
        this.spawnAlly(0, 2, 1, 1.25);
        this.spawnAlly(1, 2, 5, 1.25);
        this.allies.forEach(u => {
          u.hp = Math.min(u.maxHp, u.hp + Math.round(u.maxHp * 0.40));
        });
        this.healPlayerWall(Math.round(this.playerMaxHp * 0.20));
        this.buffTimers.jiafang = Math.max(this.buffTimers.jiafang, 5.0);
        if (this.mode === 'pvp') {
          this._damageOppWall(136);
          this._spawnGarbageMissile(2);
          this._spawnGarbageMissile(4);
        }
      }

      if (this.cb.onApexSummon) {
        this.cb.onApexSummon(hero, apexImgIdx);
      }
      if (this.cb.onDanmaku) {
        this.cb.onDanmaku('ult_' + hero.id);
        this.cb.onDanmaku('ult');
      }
    }

    spawnAlly(tileIdx, tier, col, comboMult = 1) {
      // 精锐编队上限 10 只：不能靠 3 消人海无限铺满屏幕，必须追求 4/5 消高质量精锐！
      if (this.allies.length >= 10) {
        const weakIdx = this.allies.findIndex(u => !u.isApex && u.tier === 1);
        if (weakIdx >= 0) this.allies.splice(weakIdx, 1);
        else {
          const nonApex = this.allies.findIndex(u => !u.isApex && u.tier <= tier);
          if (nonApex >= 0) this.allies.splice(nonApex, 1);
          else return;
        }
      }

      const hero = this.mainHero;
      const spec = hero.tiers[tier] || hero.tiers[1];
      const style = G.TILE_COLORS[tileIdx] || G.TILE_COLORS[0];
      const tileMeta = (hero.boardTiles && hero.boardTiles[tileIdx]) || { prop: 'smug' };
      // 拉开 3/4/5 消战力差距：1 阶偏脆适合填线，4消/5消才是破盾主力！
      const tierBalance = tier === 1 ? 0.72 : (tier === 2 ? 1.04 : 1.32);
      const powerMult = tierBalance * comboMult;

      const cs = hero.combatSprites || { 1: 0, 2: 1, 3: 3 };
      let combatImgIdx = cs[tier] != null ? cs[tier] : cs[1];
      if (tier === 2 && (tileIdx === 2 || tileIdx === 3) && cs['2alt'] != null) {
        combatImgIdx = cs['2alt'];
      }
      // 5号合体主将 咕嘎×Doro：3消按棋盘消除对象派出 Doro(丢橘子) 或 咕嘎(红拳套)，4消/5消直接合体双子骑乘出击！
      let spriteHero = hero.id;
      let attackStyle = hero.id;
      let rangeOverride = null;
      if (hero.id === 'doroguga') {
        if (tier === 1) {
          const isDoroTile = (tileMeta.spriteHero === 'doro') || tileIdx === 0 || tileIdx === 2;
          spriteHero = isDoroTile ? 'doro' : 'guga';
          attackStyle = spriteHero;
          combatImgIdx = tileMeta.sprite != null ? tileMeta.sprite : 0;
          rangeOverride = isDoroTile ? 116 : 54;
        } else {
          spriteHero = 'doroguga';
          attackStyle = 'duo';
          combatImgIdx = tier >= 3 ? 1 : 0;
        }
      }

      const x = this.spawnXFromCol(col);
      const wallY = this.getWallY();

      const unit = {
        side: 'ally',
        heroIdx: hero.index,
        heroId: hero.id,
        spriteHero,
        attackStyle,
        tileIdx,
        prop: tileMeta.prop,
        combatImgIdx,
        tier,
        x,
        y: wallY - 4,
        facing: 1,
        hopTimer: 0.28, // 越过城墙跃入战场的 Q 弹跳跃动效
        patrolX: 30 + Math.random() * Math.max(40, this.width - 60),
        patrolY: this.height * (0.42 + Math.random() * 0.22),
        radius: tier === 3 ? 21 : (tier === 2 ? 16 : 13),
        hp: Math.round(spec.hp * style.hpMult * this.runStats.hpMult * powerMult),
        maxHp: Math.round(spec.hp * style.hpMult * this.runStats.hpMult * powerMult),
        atk: Math.round(spec.atk * style.atkMult * this.runStats.atkMult * powerMult),
        speed: spec.speed * style.spdMult * this.runStats.spdMult * 1.08,
        range: rangeOverride != null ? rangeOverride : Math.max(26, spec.range + style.rangeAdd),
        fireCd: spec.fireCd / (style.spdMult * this.runStats.spdMult),
        cdLeft: 0.15,
        aoe: spec.aoe || (tileIdx === 1 && tier >= 2 ? 28 : 0),
        slow: Math.max(spec.slow || 0, style.slow, this.runStats.globalSlow),
        knock: (spec.knock || 4) + style.knockAdd,
        healWall: spec.healWall || 0,
        color: style.color,
        hitFlash: 0,
        animPhase: Math.random() * 6,
        attackAnim: 0,
        attackDur: tier >= 3 ? 0.40 : 0.24,
        attackAngle: -Math.PI / 2,
        attackSeq: 0
      };

      this.allies.push(unit);
      G.Audio && G.Audio.spawn();

      // 城墙垛口跃出烟尘
      this.vfx.push({ kind: 'puff', x, y: wallY, r: 12, color: '#FFF8E3', life: 0.26, maxLife: 0.26 });

      // 分裂迷你小弟（在附近自由落点展开）
      const splitCount = (spec.splits || 0) + (tier >= 2 && style.extraSplit ? 1 : 0);
      if (splitCount > 0) {
        for (let s = 0; s < Math.min(2, splitCount); s++) {
          const sx = Math.max(22, Math.min(this.width - 22, x + (s === 0 ? -28 : 28)));
          const mini = {
            ...unit,
            tier: 1,
            combatImgIdx: cs[1] != null ? cs[1] : 0,
            x: sx,
            y: wallY - 6,
            hopTimer: 0.32,
            patrolX: Math.max(26, Math.min(this.width - 26, sx + (Math.random() - 0.5) * 40)),
            radius: 10,
            hp: Math.round(unit.maxHp * 0.45),
            maxHp: Math.round(unit.maxHp * 0.45),
            atk: Math.round(unit.atk * 0.55)
          };
          this.allies.push(mini);
        }
      }
      if (unit.healWall > 0) {
        this.healPlayerWall(unit.healWall);
      }
    }

    spawnEnemy(typeKey, col, hpScale = 1) {
      const def = G.ENEMY_TYPES[typeKey];
      if (!def) return null;
      const diff = this.difficulty || { hpMult: 1, atkMult: 1, spdMult: 1 };
      const x = def.isBoss
        ? this.width * (0.35 + Math.random() * 0.3)
        : 24 + Math.random() * Math.max(40, this.width - 48);
      const y = def.isBoss ? 46 : 24;
      const maxHp = Math.round(def.hp * hpScale * diff.hpMult);

      const stageId = this.stage ? this.stage.id : 1;
      // 1~25 关攻击/爆炸涨幅极平缓，25 关后再循序渐进慢慢增长！
      const atkScale = stageId <= 25
        ? 1 + (stageId - 1) * 0.016
        : 1.38 + (stageId - 25) * 0.036;
      const wallBlastScale = stageId <= 25
        ? 1 + (stageId - 1) * 0.010
        : 1.24 + (stageId - 25) * 0.020;
      const skillCdMult = (diff.bossSkillCdMult || 1) * (stageId <= 25 ? 1.25 : Math.max(0.95, 1.22 - (stageId - 25) * 0.0036));
      const effSkillCd = def.skillCd ? Number((def.skillCd * skillCdMult).toFixed(2)) : 0;
      const effBossShotCd = def.bossShotCd ? Number((def.bossShotCd * skillCdMult).toFixed(2)) : 0;
      const enemy = {
        side: 'enemy',
        typeKey,
        name: def.name,
        spriteKey: def.spriteKey || null,
        isFlying: Boolean(def.isFlying),
        weakTo: def.weakTo || null,
        weakTag: def.weakTag || '',
        onDeathBuff: def.onDeathBuff || null,
        onDeathDrop: def.onDeathDrop || null,
        isBoss: Boolean(def.isBoss),
        heroKey: def.heroKey || null,
        x, y,
        swaySeed: Math.random() * Math.PI * 2,
        swayAmp: def.isBoss ? 14 : (10 + Math.random() * 14),
        radius: def.radius,
        hp: maxHp,
        maxHp,
        atk: Math.round(def.atk * atkScale * diff.atkMult),
        speed: def.speed * diff.spdMult,
        range: def.range || 24,
        fireCd: def.fireCd || 1.0,
        cdLeft: 0.35,
        isRanged: Boolean(def.isRanged),
        isBomber: Boolean(def.isBomber),
        blastRadius: def.blastRadius || 66,
        blastDmg: Math.round((def.blastDmg || 75) * atkScale * diff.atkMult),
        wallBlastDmg: Math.round((def.wallBlastDmg || 34) * wallBlastScale * diff.atkMult),
        armor: def.armor || 0,
        knockResist: def.knockResist || 0,
        bossShotCd: effBossShotCd,
        bossShotLeft: effBossShotCd ? effBossShotCd * 0.8 : 0,
        bossShotDmg: Math.round((def.bossShotDmg || 42) * atkScale * diff.atkMult),
        bossSkillName: def.bossSkillName || 'Boss 专属技能',
        bossEnrageName: def.bossEnrageName || 'Boss 狂暴爆发',
        castTimer: 0,
        castDur: 1.35,
        castLabel: '',
        omegaCycle: 0,
        enraged: false,
        ccImmuneTimer: 0,
        color: def.color,
        reward: def.reward || 4,
        obstacleType: def.obstacleType || null,
        skillCd: effSkillCd,
        skillLeft: (effSkillCd || 6) * 0.78,
        summon: def.summon || null,
        slowTimer: 0,
        slowFactor: 0,
        stunTimer: 0,
        vulnTimer: 0,
        toyTimer: 0,
        hitFlash: 0,
        animPhase: Math.random() * 6
      };

      this.enemies.push(enemy);
      if (enemy.isBoss) {
        this.activeBoss = enemy;
        G.Audio && G.Audio.bossWarn();
        G.Audio && G.Audio.playBgm && G.Audio.playBgm('boss');
        this.screenShake = 0.35;
        if (this.cb.onDanmaku) this.cb.onDanmaku('boss');
        if (this.cb.onBossState) this.cb.onBossState(enemy);
      }
      return enemy;
    }

    // 给敌军施加控制（Boss 拥有免控霸体冷却，防止被无限控到死！）
    _applyEnemyStun(e, dur, asToy = false) {
      if (e.isBoss && e.ccImmuneTimer > 0) {
        this._addFloatNum(e.x, e.y - e.radius - 10, '🛡️霸体免控', '#FFE46B');
        return;
      }
      const effDur = e.isBoss ? Math.min(2.2, dur) : dur;
      e.stunTimer = Math.max(e.stunTimer, effDur);
      if (asToy && !e.isBoss) e.toyTimer = Math.max(e.toyTimer, effDur);
      if (e.isBoss) {
        if (e.castTimer > 0) {
          e.castTimer = 0;
          e.skillLeft = e.skillCd || 5.0;
          this._addFloatNum(e.x, e.y - e.radius - 16, '⚡ 打断Boss施法!', '#8CE99A');
        }
        e.ccImmuneTimer = effDur + 4.2;
      }
    }

    // ============== 五大 Boss 专属技能（蓄力结束施放：各自独特的锁盘/召唤/砸阵机制！） ==============
    _executeBossSignatureSkill(e) {
      const key = e.heroKey;
      const stageScale = this.stage ? this.stage.hpScale : 1;
      G.Audio && G.Audio.playBossSkillVoice && G.Audio.playBossSkillVoice(key);
      this.screenShake = Math.max(this.screenShake, 0.30);
      this._addBannerVfx(`👑 ${e.name} · ${e.bossSkillName}!`, e.color || '#FF5C6C');
      if (this.cb.onBossSkill) this.cb.onBossSkill(e, e.bossSkillName);

      const fireKey = key === 'omega' ? ['doro', 'guga', 'fatfish', 'ddl'][(e.omegaCycle++) % 4] : key;

      if (fireKey === 'doro') {
        // 暴走粉狗Doro：十字问号盲盒 + 2只黑化小粉狗 + 3连扇形黑化欧润吉弹！
        if (this.match3) this.match3.injectObstaclePattern('cross', 'mystery', '🍊 Doro 十字盲盒!');
        if (this.enemies.length < 16) {
          this.spawnEnemy('dark_doro', null, stageScale);
          this.spawnEnemy('dark_doro', null, stageScale);
        }
        [-0.36, 0, 0.36].forEach(offset => {
          const ang = Math.PI / 2 + offset;
          this.projectiles.push({
            side: 'enemy', isBossOrb: true, x: e.x, y: e.y + 12,
            tx: e.x + Math.cos(ang) * 160, ty: e.y + Math.sin(ang) * 160,
            target: this.allies[Math.floor(Math.random() * this.allies.length)] || null,
            angle: ang, speed: 220, dmg: Math.round((e.bossShotDmg || 36) * 0.9), aoe: 34, color: '#EC4899'
          });
        });
      } else if (fireKey === 'guga') {
        // 拳王企鹅咕嘎：震地重拳击晕周围我方单位 1.6s + 3个捣乱泡泡 + 2只黑化小企鹅！
        this.vfx.push({ kind: 'bossQuake', x: e.x, y: e.y, r: 125, color: '#F59E0B', life: 0.48, maxLife: 0.48 });
        this.allies.forEach(u => {
          if (Math.hypot(u.x - e.x, u.y - e.y) <= 125 + u.radius) {
            u.hp -= Math.round((e.atk || 52) * 0.72);
            u.stunTimer = Math.max(u.stunTimer || 0, 1.6);
            u.y = Math.min(this.getWallY() - 8, u.y + 24);
            u.hitFlash = 0.2;
            this._addFloatNum(u.x, u.y - 14, '💫震晕!', '#FFE46B');
          }
        });
        if (this.match3) this.match3.injectObstacle('bubble', 3);
        if (this.enemies.length < 16) {
          this.spawnEnemy('dark_guga', null, stageScale);
          this.spawnEnemy('dark_guga', null, stageScale);
        }
      } else if (fireKey === 'fatfish') {
        // 白饭鲸娘大肥鱼：4把「服务器繁忙锁」死锁棋盘 + 全体我方攻速/移速卡顿减速 3.2s + 2只黑肥鱼！
        if (this.match3) this.match3.injectObstacle('lock', 4);
        this.alliesSlowTimer = Math.max(this.alliesSlowTimer, 3.2);
        this.vfx.push({ kind: 'shockwave', x: this.width * 0.5, y: this.height * 0.5, r: 210, color: '#38BDF8', life: 0.5, maxLife: 0.5 });
        this._addFloatNum(this.width * 0.5, this.height * 0.55, '⏳ 服务器卡顿 · 我方减速!', '#74C0FC');
        if (this.enemies.length < 16) {
          this.spawnEnemy('dark_fish', null, stageScale);
          this.spawnEnemy('dark_fish', null, stageScale);
        }
      } else {
        // DDL催命巨兽：4张404贴纸 + 空投2只自爆闹钟 + 催命红雷！
        if (this.match3) this.match3.injectObstacle('sticker', 4);
        if (this.enemies.length < 16) {
          this.spawnEnemy('bomber', null, stageScale);
          this.spawnEnemy('bomber', null, stageScale);
        }
        this.allies.slice(0, 3).forEach(u => {
          const d = Math.round((e.bossShotDmg || 54) * 0.75);
          u.hp -= d;
          u.hitFlash = 0.2;
          this._addFloatNum(u.x, u.y - 12, `⚡-${d}`, '#FF6B6B');
        });
      }
    }

    // ============== 五大 Boss 专属半血狂暴爆发（HP <= 50% 触发！） ==============
    _triggerBossEnrage(e) {
      e.enraged = true;
      e.speed *= 1.35;
      e.skillCd = Math.max(3.2, (e.skillCd || 5.0) * 0.74);
      e.bossShotCd = Math.max(1.9, (e.bossShotCd || 3.0) * 0.74);
      e.ccImmuneTimer = 5.2;
      this.screenShake = 0.52;
      G.Audio && G.Audio.playBossSkillVoice && G.Audio.playBossSkillVoice(e.heroKey);
      this.vfx.push({ kind: 'bossQuake', x: e.x, y: e.y, r: 195, color: '#FF3B5C', life: 0.62, maxLife: 0.62 });
      this._addBannerVfx(`🔥 狂暴！${e.bossEnrageName}`, '#FF3B5C');
      if (this.cb.onBossSkill) this.cb.onBossSkill(e, `🔥 狂暴：${e.bossEnrageName}`);

      const stageScale = this.stage ? this.stage.hpScale : 1;
      if (e.heroKey === 'doro') {
        if (this.match3) this.match3.injectObstaclePattern('row', 'mystery', '📜 律师函·整排封锁!');
        for (let k = 0; k < 3; k++) this.spawnEnemy('dark_doro', null, stageScale);
      } else if (e.heroKey === 'guga') {
        if (this.match3) this.match3.injectObstaclePattern('box3x3', 'bubble', '🍟 护食暴走·泡泡围城!');
        this.spawnEnemy('dark_guga', null, stageScale);
        this.spawnEnemy('dark_guga', null, stageScale);
        this.spawnEnemy('bomber', null, stageScale);
      } else if (e.heroKey === 'fatfish') {
        const eaten = this.match3 && this.match3.devourSpecials ? this.match3.devourSpecials(2) : 0;
        if (this.match3) this.match3.injectObstacle('lock', 3 + (eaten === 0 ? 2 : 0));
        const heal = Math.round(e.maxHp * 0.10);
        e.hp = Math.min(e.maxHp, e.hp + heal);
        this._addFloatNum(e.x, e.y - 34, `🍚 偷吃回血 +${heal}`, '#74C0FC');
        this.spawnEnemy('dark_fish', null, stageScale);
        this.spawnEnemy('shielder', null, stageScale);
      } else if (e.heroKey === 'ddl') {
        if (this.match3) this.match3.injectObstaclePattern('edges', 'sticker', '💥 今晚八点要终稿!');
        this.spawnEnemy('bomber', null, stageScale);
        this.spawnEnemy('bomber', null, stageScale);
        this.spawnEnemy('shielder', null, stageScale);
      } else {
        if (this.match3) {
          this.match3.injectObstaclePattern('cross', 'random', '🌀 404异次元崩坏!');
          this.match3.injectObstacle('lock', 2);
        }
        this.spawnEnemy('shielder', null, stageScale);
        this.spawnEnemy('bomber', null, stageScale);
        this.spawnEnemy('sniper', null, stageScale);
      }
    }

    spawnPvpEnemyHero(tileIdx, tier, col) {
      const oppHeroId = (this.pvpOpponent && this.pvpOpponent.heroId) || 'guga';
      const hero = G.HEROES.find(h => h.id === oppHeroId) || G.HEROES[1];
      const spec = hero.tiers[tier] || hero.tiers[1];
      const style = G.TILE_COLORS[tileIdx % 4] || G.TILE_COLORS[0];
      const tileMeta = (hero.boardTiles && hero.boardTiles[tileIdx % 4]) || { prop: 'smug' };
      const cs = hero.combatSprites || { 1: 0, 2: 1, 3: 3 };
      const combatImgIdx = cs[tier] != null ? cs[tier] : cs[1];

      const x = this.spawnXFromCol(col);
      const topY = this.getTopWallY();
      const enemy = {
        side: 'enemy',
        isPvpHero: true,
        heroIdx: hero.index,
        heroId: hero.id,
        prop: tileMeta.prop,
        combatImgIdx,
        tier,
        name: hero.name,
        x, y: topY + 6,
        swaySeed: Math.random() * Math.PI * 2,
        swayAmp: 8,
        radius: tier === 3 ? 21 : (tier === 2 ? 16 : 13),
        hp: Math.round(spec.hp * style.hpMult * 1.1),
        maxHp: Math.round(spec.hp * style.hpMult * 1.1),
        atk: Math.round(spec.atk * style.atkMult * 1.02),
        speed: spec.speed * style.spdMult * 0.88,
        range: Math.min(95, Math.max(24, (spec.range + style.rangeAdd) * 0.72)),
        fireCd: spec.fireCd * 1.1,
        cdLeft: 0.25,
        color: hero.color,
        slowTimer: 0,
        slowFactor: 0,
        stunTimer: 0,
        vulnTimer: 0,
        toyTimer: 0,
        hitFlash: 0,
        animPhase: Math.random() * 6
      };
      this.enemies.push(enemy);
      this.vfx.push({ kind: 'puff', x, y: topY, r: 10, color: '#FFD8D8', life: 0.22, maxLife: 0.22 });
    }

    // ============== 五消主将大招（四角色专属热梗大招 + 侧边立绘特写 + 专属战场动画） ==============
    triggerHeroUltimate(fromFiveMatch = false) {
      if (this.finished || this.paused) return false;
      if (!fromFiveMatch && this.ultCharge < 100) return false;
      if (!fromFiveMatch) this.ultCharge = 0;

      const hero = this.mainHero;
      if (G.Audio && G.Audio.playHeroUltVoice) G.Audio.playHeroUltVoice(hero.id);
      else if (G.Audio && G.Audio.ultByHero) G.Audio.ultByHero(hero.id);
      else G.Audio && G.Audio.ult();
      this.screenShake = 0.44;

      if (this.cb.onDanmaku) {
        this.cb.onDanmaku('ult_' + hero.id);
        this.cb.onDanmaku('ult');
      }
      if (this.cb.onUltimateCutin) {
        this.cb.onUltimateCutin(hero);
      }

      const stIdx = this.stage ? this.stage.id : 1;
      const ultStageMult = 1 + Math.min(25, stIdx) * 0.08 + Math.max(0, stIdx - 25) * 0.055;
      const baseDmg = Math.round(98 * this.runStats.atkMult * ultStageMult);
      this._addBannerVfx(`${hero.ultIcon} ${hero.ultName}`, hero.color);
      if (this.isLivePvp()) {
        G.Net.sendBattleAction({ kind: 'ult', heroId: hero.id, garbage: true, garbageCount: 2 });
      }

      if (hero.id === 'naiwa') {
        // 1. 奶娃专属热梗大招：《全网呼叫·大笑奶娃党》
        this.vfx.push({
          kind: 'ultNaiwaParty',
          x: this.width * 0.5,
          y: this.height * 0.45,
          life: 1.35,
          maxLife: 1.35,
          words: Array.from({ length: 10 }, (_, idx) => ({
            text: idx % 3 === 0 ? '哈哈哈哈!' : (idx % 3 === 1 ? '一体成型!' : '奶家人!'),
            angle: (idx / 10) * Math.PI * 2 + 0.2,
            dist: 42 + (idx % 3) * 34
          }))
        });
        const sorted = [...this.enemies].sort((a, b) => b.y - a.y);
        this.enemies.forEach(e => this._damageUnit(e, baseDmg * 1.05, true));
        sorted.slice(0, 6).forEach(e => {
          this._applyEnemyStun(e, e.isBoss ? 2.1 : 4.0, true);
        });
        // 召唤 3 只奶娃党分身冲锋助阵
        [1, 3, 5].forEach(c => this.spawnAlly(0, 2, c, 1.08));
        this.healPlayerWall(Math.round(this.playerMaxHp * 0.25));
        if (this.mode === 'pvp') this._damageOppWall(62);

      } else if (hero.id === 'doro') {
        // 2. Doro 专属热梗大招：《人！买欧润吉去吧！》
        for (let i = 0; i < 8; i++) {
          this.vfx.push({
            kind: 'orangeDrop',
            x: 24 + (i / 7) * (this.width - 48),
            y: 36 + (i % 3) * 44,
            r: 23 + (i % 2) * 5,
            color: '#FF922B',
            life: 0.72 + (i % 3) * 0.14,
            maxLife: 0.72 + (i % 3) * 0.14
          });
        }
        this.vfx.push({
          kind: 'ultDoroLaw',
          x: this.width * 0.5,
          y: this.height * 0.44,
          life: 1.30,
          maxLife: 1.30
        });
        this.enemies.forEach(e => {
          this._damageUnit(e, baseDmg * 1.48, true);
          e.y = Math.max(26, e.y - (e.isBoss ? 22 : 68));
          e.slowTimer = Math.max(e.slowTimer, 3.2);
          e.slowFactor = Math.max(e.slowFactor, 0.50);
        });
        // 官方收编：空降 1 架 UFO 飞船 Doro 火力支援
        this.spawnAlly(2, 2, 3, 1.25);
        if (this.mode === 'pvp') {
          this._damageOppWall(82);
          this._spawnGarbageMissile(2);
          this._spawnGarbageMissile(4);
        }

      } else if (hero.id === 'guga') {
        // 3. 咕嘎专属热梗大招：《咕咕嘎嘎·薯条乱拳》
        this.vfx.push({
          kind: 'ultGugaOra',
          x: this.width * 0.5,
          y: this.height * 0.44,
          life: 1.35,
          maxLife: 1.35,
          fists: Array.from({ length: 10 }, (_, idx) => ({
            side: idx % 2 === 0 ? -1 : 1,
            ty: 42 + ((idx * 37) % Math.max(60, this.height - 105)),
            delay: idx * 0.06
          })),
          fries: Array.from({ length: 18 }, (_, idx) => ({
            rx: (idx + 0.5) / 18,
            phase: idx * 1.3,
            rot: (idx % 5) * 0.5
          }))
        });
        this.enemies.forEach(e => {
          this._damageUnit(e, baseDmg * 1.15, true);
          const kb = e.isBoss ? 10 : Math.round(42 * (1 - (e.knockResist || 0)));
          e.y = Math.max(26, e.y - kb);
          this._applyEnemyStun(e, e.isBoss ? 2.0 : 3.4, false);
          e.vulnTimer = Math.max(e.vulnTimer, 6.0);
        });
        // 炫薯条回血 + 全队 4 秒狂暴攻速
        this.allies.forEach(u => {
          u.hp = Math.min(u.maxHp, u.hp + Math.round(u.maxHp * 0.40));
        });
        this.buffTimers.jiafang = Math.max(this.buffTimers.jiafang, 4.0);
        if (this.mode === 'pvp') this._damageOppWall(68);

      } else if (hero.id === 'fatfish') {
        // 4. 大肥鱼专属热梗大招：《服务器繁忙·狂炫白饭》
        const cleared = this.match3 ? this.match3.clearObstacles(5) : 0;
        const dmgMult = 0.96 + cleared * 0.22;
        this.vfx.push({
          kind: 'ultFatfishBusy',
          x: this.width * 0.5,
          y: this.height * 0.44,
          cleared,
          life: 1.55,
          maxLife: 1.55,
          tokens: Array.from({ length: 16 }, (_, idx) => ({
            rx: 0.08 + ((idx * 19) % 84) / 100,
            ry: 0.14 + ((idx * 29) % 62) / 100,
            txt: idx % 3 === 0 ? 'Token' : (idx % 3 === 1 ? '🍚' : 'R1')
          }))
        });
        this.enemies.forEach(e => {
          this._damageUnit(e, baseDmg * dmgMult, cleared > 0);
          this._applyEnemyStun(e, e.isBoss ? 2.2 : 4.2, false);
          e.slowTimer = Math.max(e.slowTimer, 6.0);
          e.slowFactor = Math.max(e.slowFactor, e.isBoss ? 0.42 : 0.65);
          if (e.skillLeft != null) e.skillLeft = Math.max(e.skillLeft, 5.5);
        });
        if (cleared > 0) {
          const refund = Math.min(36, cleared * 12);
          this.ultCharge = Math.min(100, this.ultCharge + refund);
          this._addFloatNum(this.width * 0.5, this.height * 0.34, `吃掉${cleared}障碍! 充能+${refund}%`, '#74C0FC');
        }
        this.healPlayerWall(Math.round(this.playerMaxHp * 0.15));
        if (this.mode === 'pvp') this._damageOppWall(64 + cleared * 12);

      } else if (hero.id === 'doroguga') {
        // 5. 咕嘎×Doro 合体专属大招：《天下第一好·欧润吉乱拳》—— 欧润吉雨 + 烈焰薯条红拳双合击！
        for (let i = 0; i < 6; i++) {
          this.vfx.push({
            kind: 'orangeDrop',
            x: 24 + (i / 5) * (this.width - 48),
            y: 34 + (i % 3) * 44,
            r: 23 + (i % 2) * 5,
            color: '#FF922B',
            life: 0.72 + (i % 3) * 0.14,
            maxLife: 0.72 + (i % 3) * 0.14
          });
        }
        this.vfx.push({
          kind: 'ultGugaOra',
          x: this.width * 0.5,
          y: this.height * 0.44,
          life: 1.38,
          maxLife: 1.38,
          fists: Array.from({ length: 8 }, (_, idx) => ({
            side: idx % 2 === 0 ? -1 : 1,
            ty: 40 + ((idx * 39) % Math.max(60, this.height - 105)),
            delay: idx * 0.065
          })),
          fries: Array.from({ length: 16 }, (_, idx) => ({
            rx: (idx + 0.5) / 16,
            phase: idx * 1.3,
            rot: (idx % 5) * 0.5
          }))
        });
        this.vfx.push({
          kind: 'ultDoroLaw',
          x: this.width * 0.5,
          y: this.height * 0.44,
          life: 1.15,
          maxLife: 1.15
        });
        this.enemies.forEach(e => {
          this._damageUnit(e, baseDmg * 1.42, true);
          const kb = e.isBoss ? 18 : Math.round(56 * (1 - (e.knockResist || 0)));
          e.y = Math.max(26, e.y - kb);
          e.slowTimer = Math.max(e.slowTimer, 3.6);
          e.slowFactor = Math.max(e.slowFactor, 0.50);
          this._applyEnemyStun(e, e.isBoss ? 2.1 : 3.5, false);
          e.vulnTimer = Math.max(e.vulnTimer, 6.0);
        });
        // 空降 Doro 与 咕嘎 精锐双子并肩作战 + 全队回血 35% + 回墙 15% + 攻速狂飙 4.5s！
        this.spawnAlly(0, 2, 2, 1.18);
        this.spawnAlly(1, 2, 4, 1.18);
        this.allies.forEach(u => {
          u.hp = Math.min(u.maxHp, u.hp + Math.round(u.maxHp * 0.35));
        });
        this.healPlayerWall(Math.round(this.playerMaxHp * 0.15));
        this.buffTimers.jiafang = Math.max(this.buffTimers.jiafang, 4.5);
        if (this.mode === 'pvp') {
          this._damageOppWall(86);
          this._spawnGarbageMissile(2);
          this._spawnGarbageMissile(4);
        }
      }
      this._syncHUD();
      return true;
    }

    castSkillCard(slotIdx) {
      if (this.finished || this.paused) return false;
      const slot = this.skillStates[slotIdx];
      if (!slot) return false;

      const id = slot.card.id;
      const slState = G.ToySDK && G.ToySDK.sanlianState;
      if (id === 'sanlian' && !(slState && slState.unlocked)) {
        return 'locked_sanlian';
      }
      if (slot.cdLeft > 0) return false;

      const isFullTriple = id === 'sanlian' && Boolean(slState && slState.fullTriple);
      const baseCd = isFullTriple ? (slot.card.maxCd || 13) : slot.card.cd;
      slot.cdLeft = baseCd * this.runStats.cdMult;
      G.Audio && G.Audio.ult();
      G.Audio && G.Audio.playSkillCardVoice && G.Audio.playSkillCardVoice(id);
      this._addBannerVfx(
        isFullTriple ? '✨ 真·一键三连 MAX!' : `${slot.card.icon} ${slot.card.name}!`,
        '#FFE46B'
      );

      if (id === 'sanlian') {
        if (this.match3) {
          this.match3.spawnRandomSpecials(isFullTriple ? ['lineH', 'bomb', 'rainbow'] : ['lineH', 'bomb'], true);
        }
        this.ultCharge = Math.min(100, this.ultCharge + (isFullTriple ? 40 : 25));
      } else if (id === 'yidu') {
        this.vfx.push({ kind: 'shockwave', x: this.width / 2, y: this.height * 0.45, r: 200, color: '#ADB5BD', life: 0.45, maxLife: 0.45 });
        this.enemies.forEach(e => {
          this._applyEnemyStun(e, e.isBoss ? 2.0 : 3.2, false);
          e.skillLeft = Math.max(e.skillLeft, 4.5);
        });
      } else if (id === 'jingshen') {
        this.buffTimers.jingshen = 9.0;
      } else if (id === 'tunbing') {
        const cleared = this.match3 ? this.match3.clearObstacles(99) : 0;
        const hits = Math.max(3, cleared * 2 + 2);
        const dmg = Math.round(65 * this.runStats.atkMult);
        this.vfx.push({ kind: 'shockwave', x: this.width / 2, y: this.height * 0.4, r: 210, color: '#339AF0', life: 0.5, maxLife: 0.5 });
        this.enemies.forEach(e => this._damageUnit(e, dmg * (1 + hits * 0.12), true));
        if (this.mode === 'pvp') this._damageOppWall(45 + cleared * 15);
      } else if (id === 'juzi') {
        if (this.match3) this.match3.convertLeastColorTo('most');
      } else if (id === 'jiafang') {
        this.buffTimers.jiafang = 8.0;
        const dmg = Math.round(85 * this.runStats.atkMult);
        this.vfx.push({ kind: 'shockwave', x: this.width / 2, y: this.height * 0.4, r: 220, color: '#FFD43B', life: 0.5, maxLife: 0.5 });
        this.enemies.forEach(e => this._damageUnit(e, dmg, true));
        if (this.mode === 'pvp') this._damageOppWall(65);
      }
      if (this.isLivePvp()) {
        G.Net.sendBattleAction({ kind: 'skill', skillId: id, heroId: this.mainHero.id });
      }
      this._syncHUD();
      return true;
    }

    applyRogueUpgrade(upg) {
      if (!upg) return;
      upg.apply(this.runStats);
      if (this.runStats.maxWallAdd) {
        this.playerMaxHp += this.runStats.maxWallAdd;
        this.runStats.maxWallAdd = 0;
      }
      if (this.runStats.healNow) {
        this.healPlayerWall(this.runStats.healNow);
        this.runStats.healNow = 0;
      }
      if (this.runStats.cdCutNow) {
        this.runStats.cdCutNow = false;
        for (const slot of this.skillStates) {
          slot.cdLeft = slot.cdLeft * 0.5;
        }
      }
      if (this.runStats.fullHealAllies) {
        this.runStats.fullHealAllies = false;
        for (const u of this.allies) {
          if (u.hp > 0) {
            u.hp = u.maxHp;
            this._addFloatNum(u.x, u.y - 16, '🫡满血致敬!', '#8CE99A');
          }
        }
      }
      if (this.runStats.yanpaiNow) {
        this.runStats.yanpaiNow = false;
        if (this.match3) {
          this.match3.clearObstacles && this.match3.clearObstacles(4);
          this.match3.spawnRandomSpecials && this.match3.spawnRandomSpecials(['lineH', 'bomb', 'lineV'], true);
        }
        this._addBannerVfx('🎰 我要验牌！清障 + 3特效格！', '#FFE46B');
      }
      this._syncHUD();
    }

    isLivePvp() {
      return this.mode === 'pvp' && Boolean(this.pvpOpponent && this.pvpOpponent.isLiveOnline && G.Net && G.Net.state === 'in_match');
    }

    healPlayerWall(amount) {
      this.playerHp = Math.min(this.playerMaxHp, this.playerHp + amount);
      this._addFloatNum(this.width * 0.5, this.getWallY() - 10, `+${amount} 城墙`, '#51CF66');
      if (this.isLivePvp()) {
        G.Net.sendBattleHeal(amount);
      }
    }

    _damageOppWall(amount) {
      if (this.mode !== 'pvp') return;
      this.oppHp = Math.max(0, this.oppHp - amount);
      this.oppWallHitFlash = 0.22;
      this._addFloatNum(this.width * 0.5, 36, `-${amount}`, '#FFE066');
      if (this.isLivePvp()) {
        G.Net.sendBattleDamage(amount);
        return; // 真人联机由服务器权威结算胜负与积分
      }
      if (this.oppHp <= 0 && !this.finished) {
        this._endBattle(true);
      }
    }

    // ============== 接收真实在线对手的实时操作、伤害与同步 ==============
    applyRemoteAction(action) {
      if (this.finished || !action || this.mode !== 'pvp') return;
      const col = Math.max(0, Math.min(G.GRID_COLS - 1, (G.GRID_COLS - 1) - (Number(action.col) || 3)));
      const kind = action.kind || 'spawn';
      if (kind === 'spawn') {
        const tier = Math.max(1, Math.min(3, Number(action.tier) || 1));
        this.spawnPvpEnemyHero(Number(action.tileIdx) || 0, tier, col);
        if (action.garbage && this.match3) {
          const cnt = Math.max(1, Math.min(2, Number(action.garbageCount) || 1));
          this.match3.injectObstacle(tier >= 3 ? 'lock' : 'sticker', cnt);
          this.screenShake = Math.max(this.screenShake, 0.22);
          this._addFloatNum(this.width * 0.5, this.getWallY() - 34, '⚠️ 对手空投干扰!', '#FF6B6B');
        }
      } else if (kind === 'ult') {
        this.spawnPvpEnemyHero(2, 3, Math.floor(G.GRID_COLS / 2));
        if (this.match3) this.match3.injectObstacle('sticker', 2);
        this.screenShake = Math.max(this.screenShake, 0.36);
        this._addBannerVfx('⚡ 对手释放五消大招！', '#FF6B6B');
      } else if (kind === 'apex') {
        this.spawnPvpEnemyHero(1, 3, 2);
        this.spawnPvpEnemyHero(2, 3, 4);
        if (this.match3) this.match3.injectObstacle('lock', 2);
        this.screenShake = Math.max(this.screenShake, 0.44);
        this._addBannerVfx('👑 对手触发 SSR 全屏大招！', '#FF5C77');
      } else if (kind === 'skill') {
        if (this.match3) this.match3.injectObstacle('random', 1);
        this._addBannerVfx('🃏 对手发动网梗技能卡！', '#FFA94D');
      }
      this._syncHUD();
    }

    applyRemoteDamage(msg) {
      if (this.finished || this.mode !== 'pvp') return;
      if (typeof msg.yourHp === 'number') this.playerHp = Math.max(0, msg.yourHp);
      if (typeof msg.oppHp === 'number') this.oppHp = Math.max(0, msg.oppHp);
      this.wallHitFlash = 0.24;
      this.screenShake = Math.max(this.screenShake, 0.22);
      if (msg.amount > 0) {
        this._addFloatNum(this.width * 0.5, this.getWallY() - 12, `-${msg.amount}`, '#FF6B6B');
      }
      this._syncHUD();
    }

    applyRemoteSync(msg) {
      if (this.finished || this.mode !== 'pvp') return;
      if (typeof msg.yourHp === 'number') this.playerHp = Math.max(0, msg.yourHp);
      if (typeof msg.oppHp === 'number') this.oppHp = Math.max(0, msg.oppHp);
      if (typeof msg.timeLeft === 'number') this.pvpTimeLeft = Math.max(0, msg.timeLeft);
      this._syncHUD();
    }

    finishFromServer(msg) {
      if (this.finished) return;
      if (typeof msg.yourHp === 'number') this.playerHp = Math.max(0, msg.yourHp);
      if (typeof msg.oppHp === 'number') this.oppHp = Math.max(0, msg.oppHp);
      this.finished = true;
      this.paused = true;
      G.Audio && G.Audio.setBgmPaused && G.Audio.setBgmPaused(true);
      if (msg.win) G.Audio && G.Audio.victory();
      else G.Audio && G.Audio.defeat();

      if (this.cb.onBattleEnd) {
        this.cb.onBattleEnd({
          victory: Boolean(msg.win),
          mode: 'pvp',
          stage: this.stage,
          kills: this.kills,
          totalMatches: this.totalMatches,
          maxCombo: this.maxCombo,
          playerHp: this.playerHp,
          oppHp: this.oppHp,
          pvpGarbageSent: this.pvpGarbageSent,
          recordedEvents: this.recordedEvents,
          serverSettlement: msg
        });
      }
    }

    _spawnGarbageMissile(col) {
      this.vfx.push({
        kind: 'garbageUp',
        x: this.spawnXFromCol(col),
        y: this.getWallY() - 8,
        targetY: 22,
        life: 0.55,
        maxLife: 0.55
      });
    }

    _addBannerVfx(text, color) {
      // 只保留最新一条横幅，避免两条文字重叠
      this.vfx = this.vfx.filter(v => v.kind !== 'banner');
      this.vfx.push({ kind: 'banner', text, color, life: 1.25, maxLife: 1.25 });
    }

    _addFloatNum(x, y, text, color = '#FFF') {
      this.floatNums.push({ x, y, text, color, life: 0.65, maxLife: 0.65 });
    }

    // ============== 主循环更新 ==============
    update(rawDt) {
      if (this.paused || this.finished) return;
      const dt = Math.min(0.05, rawDt) * this.speedMult;
      this.time += dt;
      this.elapsedBattle += dt;

      // 蓄力满自动释放（SSR 觉醒与主将五消大招，满蓄直接自动出招，不用再手动点一下！）
      if (this.ssrReady) {
        this.triggerSsrFullscreenUlt();
      } else if (this.ultCharge >= 100) {
        this.triggerHeroUltimate(false);
      }

      if (this.screenShake > 0) this.screenShake = Math.max(0, this.screenShake - dt);
      if (this.wallHitFlash > 0) this.wallHitFlash = Math.max(0, this.wallHitFlash - dt);
      if (this.oppWallHitFlash > 0) this.oppWallHitFlash = Math.max(0, this.oppWallHitFlash - dt);

      for (const slot of this.skillStates) {
        if (slot.cdLeft > 0) slot.cdLeft = Math.max(0, slot.cdLeft - dt);
      }
      if (this.buffTimers.jingshen > 0) this.buffTimers.jingshen = Math.max(0, this.buffTimers.jingshen - dt);
      if (this.buffTimers.jiafang > 0) this.buffTimers.jiafang = Math.max(0, this.buffTimers.jiafang - dt);
      if (this.alliesSlowTimer > 0) this.alliesSlowTimer = Math.max(0, this.alliesSlowTimer - dt);

      if (this.runStats.autoMeteor > 0) {
        this.meteorTimer -= dt;
        if (this.meteorTimer <= 0 && this.enemies.length > 0) {
          this.meteorTimer = Math.max(3.5, 6.5 - this.runStats.autoMeteor * 0.8);
          for (let m = 0; m < 2 + this.runStats.autoMeteor; m++) {
            const target = this.enemies[Math.floor(Math.random() * this.enemies.length)];
            if (target) {
              this.vfx.push({ kind: 'orangeDrop', x: target.x, y: target.y, r: 22, color: '#FF922B', life: 0.45, maxLife: 0.45 });
              this._addFloatNum(target.x, target.y - 20, '🍡烤面筋!', '#FFD43B');
              this._damageUnit(target, Math.round(52 * this.runStats.atkMult), true);
            }
          }
        }
      }

      // 🧘 曼波·如何呢又能怎：周期全员回血 + 城墙恢复
      if (this.runStats.mamboHeal > 0) {
        this.mamboTimer -= dt;
        if (this.mamboTimer <= 0) {
          this.mamboTimer = Math.max(4.5, 8.0 - (this.runStats.mamboHeal - 1) * 1.0);
          const wallHeal = 8 * this.runStats.mamboHeal;
          this.healPlayerWall(wallHeal);
          for (const u of this.allies) {
            if (u.hp > 0 && u.hp < u.maxHp) {
              u.hp = Math.min(u.maxHp, u.hp + Math.round(u.maxHp * 0.12 * this.runStats.mamboHeal));
              this._addFloatNum(u.x, u.y - 14, '🧘曼波+血', '#8CE99A');
            }
          }
        }
      }

      // 🌿 草(中日双语)·名场面：每 9 秒全屏名场面弹幕核爆震晕敌军
      if (this.runStats.caoBurst > 0) {
        this.caoTimer -= dt;
        if (this.caoTimer <= 0 && this.enemies.length > 0) {
          this.caoTimer = Math.max(5.5, 9.0 - (this.runStats.caoBurst - 1) * 0.9);
          this.screenShake = Math.max(this.screenShake, 0.24);
          this._addBannerVfx('🌿 草(中日双语)！！名场面全屏震晕！', '#69DB7C');
          const dmg = Math.round((46 + this.runStats.caoBurst * 16) * this.runStats.atkMult);
          for (const e of this.enemies) {
            if (e.hp <= 0) continue;
            this.vfx.push({ kind: 'ring', x: e.x, y: e.y, r: 10, maxR: 34, color: '#69DB7C', life: 0.38, maxLife: 0.38 });
            this._damageUnit(e, dmg, true);
            this._applyEnemyStun(e, 1.5, false);
          }
          G.Audio && G.Audio.specialBurst && G.Audio.specialBurst();
        }
      }

      if (this.mode === 'pve') {
        // 检测棋盘障碍堵塞状态（前25关放宽至 >=13 格，26~60关 >=11 格，61关后 >=10 格！）
        this.obstacleCount = this.match3 && this.match3.countObstacles ? this.match3.countObstacles() : 0;
        const overloadLimit = (this.stage && this.stage.id <= 25) ? 13 : ((this.stage && this.stage.id <= 60) ? 11 : 10);
        this.obstacleOverload = this.obstacleCount >= overloadLimit;
        this._updatePveWaves(dt);
      } else {
        this._updatePvpLoop(dt);
      }

      this._updateAllies(dt);
      this._updateEnemies(dt);
      this._applySeparation(this.allies, dt);
      this._applySeparation(this.enemies, dt);
      this._updateProjectiles(dt);
      this._updateVfx(dt);

      for (let i = this.allies.length - 1; i >= 0; i--) {
        if (this.allies[i].hp <= 0) this.allies.splice(i, 1);
      }
      for (let i = this.enemies.length - 1; i >= 0; i--) {
        if (this.enemies[i].hp <= 0) {
          const dead = this.enemies[i];
          this.kills++;
          this.addApexCharge(dead.isBoss ? 12 : 1.2);
          this.vfx.push({ kind: 'puff', x: dead.x, y: dead.y, r: dead.radius + 6, color: '#FFE066', life: 0.28, maxLife: 0.28 });
          if (dead.isBoss) {
            this.activeBoss = null;
            if (this.cb.onBossState) this.cb.onBossState(null);
          }
          // ✨ Toy 联动新怪专属击杀彩蛋效果
          if (dead.onDeathBuff === 'hajimi_haste') {
            this.buffTimers.jiafang = Math.max(this.buffTimers.jiafang, 2.6);
            this.vfx.push({ kind: 'ring', x: dead.x, y: dead.y, r: 8, maxR: 38, color: '#20C997', life: 0.42, maxLife: 0.42 });
            this._addFloatNum(dead.x, dead.y - 14, '🫛 绿豆加速!', '#63E6BE');
          } else if (dead.onDeathDrop === 'special_tile') {
            if (this.match3 && this.match3.spawnRandomSpecials) {
              this.match3.spawnRandomSpecials([Math.random() < 0.5 ? 'lineH' : 'lineV'], false);
            }
            this.vfx.push({ kind: 'ring', x: dead.x, y: dead.y, r: 10, maxR: 42, color: '#FFA94D', life: 0.44, maxLife: 0.44 });
            this._addFloatNum(dead.x, dead.y - 16, '🍊 橘子爆特效!', '#FFE066');
          } else if (dead.onDeathDrop === 'fries_heal') {
            this.healPlayerWall(18);
            this._addFloatNum(dead.x, dead.y - 14, '🍟 夺回薯条!', '#FFD43B');
          } else if (dead.onDeathDrop === 'ult_charge') {
            this.ultCharge = Math.min(100, this.ultCharge + 14);
            this.vfx.push({ kind: 'ring', x: dead.x, y: dead.y, r: 10, maxR: 40, color: '#4DABF7', life: 0.40, maxLife: 0.40 });
            this._addFloatNum(dead.x, dead.y - 16, '⚡ 算力修复+14%大招!', '#74C0FC');
          }
          this.enemies.splice(i, 1);
        }
      }

      // 限制同屏特效与飘字数量上限，避免 SSR/5消大爆破时手机掉帧
      if (this.vfx.length > 85) this.vfx.splice(0, this.vfx.length - 85);
      if (this.floatNums.length > 24) this.floatNums.splice(0, this.floatNums.length - 24);

      // 节流 HUD 同步至 ~12Hz（关键事件仍立即同步），避免每帧 60 次 DOM 重绘拖慢 Canvas！
      this._hudSyncAcc = (this._hudSyncAcc || 0) + dt;
      if (this._hudSyncAcc >= 0.085) {
        this._hudSyncAcc = 0;
        this._syncHUD();
      }
    }

    _updatePveWaves(dt) {
      const wave = this.stage.waves[this.waveIdx];
      if (!wave) return;
      const diff = this.difficulty || { countMult: 1, raidInterval: 0 };
      const targetCount = Math.max(5, Math.round(wave.count * (diff.countMult || 1)));

      // 挑战 / 地狱难度：25关后开启周期性「空降突袭小队」，前25关无压力爽消！
      const raidActive = diff.raidInterval > 0 && this.stage.id >= (diff.raidMinStage || 26);
      if (raidActive && (this.waveSpawned < targetCount || this.enemies.length > 0)) {
        this.raidTimer -= dt;
        if (this.raidTimer <= 0) {
          this.raidTimer = diff.raidInterval;
          const raidPool = this.stage.id >= 3 ? ['scooter', 'bomber', 'sniper'] : ['scooter', 'sniper'];
          const raidCnt = diff.id === 'hell' ? 3 : 2;
          for (let r = 0; r < raidCnt; r++) {
            const pick = raidPool[Math.floor(Math.random() * raidPool.length)];
            this.spawnEnemy(pick, null, this.stage.hpScale);
          }
          this._addBannerVfx('⚠️ 敌军突袭空降！快拦截！', '#FF5C6C');
          G.Audio && G.Audio.bossWarn();
        }
      }

      if (this.waveSpawned < targetCount) {
        this.waveTimer -= dt;
        if (this.waveTimer <= 0) {
          const pool = wave.pool;
          const burst = wave.burst || 1;
          for (let b = 0; b < burst && this.waveSpawned < targetCount; b++) {
            const pick = pool[Math.floor(Math.random() * pool.length)];
            this.spawnEnemy(pick, null, this.stage.hpScale);
            this.waveSpawned++;
          }
          this.waveTimer = wave.interval;
        }
      } else if (wave.boss && !this.bossSpawned) {
        this.bossSpawned = true;
        const bossHpScale = this.stage.id <= 25
          ? 0.78 + Math.max(0, this.stage.id - 5) * 0.020
          : 1.18 + (this.stage.id - 25) * 0.055;
        this.spawnEnemy(wave.boss, 3, bossHpScale);
      } else if (this.enemies.length === 0) {
        if (this.waveIdx + 1 < this.stage.waves.length) {
          this.waveIdx++;
          this.waveSpawned = 0;
          this.waveTimer = 1.0;
          this.bossSpawned = false;
          // 波次整备：保留最多 5 名最强精锐（防止旧波次 1 阶人海堵门秒杀下一波与 Boss！）
          if (this.allies.length > 5) {
            this.allies.sort((a, b) => (b.tier - a.tier) || (b.hp - a.hp));
            this.allies = this.allies.slice(0, 5);
          }
          if (this.stageTheme && this.stageTheme.waveBonusBomb && this.match3 && this.match3.spawnRandomSpecials) {
            this.match3.spawnRandomSpecials(['bomb'], true);
            this._addBannerVfx('💣 主题援助：空投破锁炸弹！', '#4DABF7');
          }
          if (this.cb.onWaveClear) {
            this.paused = true;
            this.cb.onWaveClear(this.waveIdx, this.stage.waves.length);
          }
        } else {
          this._endBattle(true);
        }
      }
    }

    _updatePvpLoop(dt) {
      const opp = this.pvpOpponent;
      if (opp && opp.isLiveOnline) {
        // 真人实时联机：由服务器同步 120s 倒计时，对手兵种＆干扰由 WebSocket 实时下发！
        this.pvpTimeLeft = Math.max(0, this.pvpTimeLeft - dt);
        return;
      }

      this.pvpTimeLeft = Math.max(0, this.pvpTimeLeft - dt);
      if (this.pvpTimeLeft <= 0 && !this.finished) {
        this._endBattle(this.playerHp >= this.oppHp);
        return;
      }
      if (opp && opp.isGhostReplay && opp.events && opp.events.length > 0) {
        while (this.pvpGhostCursor < opp.events.length && this.elapsedBattle >= opp.events[this.pvpGhostCursor].t) {
          const ev = opp.events[this.pvpGhostCursor++];
          this.spawnPvpEnemyHero(ev.heroIdx, ev.tier, ev.col);
          if (ev.garbage && this.match3) {
            this.match3.injectObstacle('random', ev.tier >= 3 ? 2 : 1);
          }
        }
        if (this.pvpGhostCursor >= opp.events.length) {
          this.pvpNextSpawn -= dt;
          if (this.pvpNextSpawn <= 0) {
            this.pvpNextSpawn = 1.9;
            this.spawnPvpEnemyHero(Math.floor(Math.random() * 4), Math.random() < 0.35 ? 2 : 1, Math.floor(Math.random() * G.GRID_COLS));
          }
        }
      } else {
        this.pvpNextSpawn -= dt;
        if (this.pvpNextSpawn <= 0) {
          const pace = (opp && opp.pace) ? opp.pace : 2.0;
          this.pvpNextSpawn = pace * (0.78 + Math.random() * 0.45);
          const col = Math.floor(Math.random() * G.GRID_COLS);
          const roll = Math.random();
          const tier = roll < 0.14 ? 3 : (roll < 0.45 ? 2 : 1);
          const tileIdx = Math.floor(Math.random() * 4);
          this.spawnPvpEnemyHero(tileIdx, tier, col);

          const gRate = (opp && opp.garbageRate) ? opp.garbageRate : 0.3;
          if (tier >= 2 && Math.random() < gRate && this.match3) {
            this.match3.injectObstacle(tier === 3 ? 'lock' : 'sticker', 1);
          }
        }
      }
    }

    // ============== 2D 自由移动与全图智能寻敌（不再局限于单列！） ==============
    _updateAllies(dt) {
      const haste = (this.buffTimers.jiafang > 0 ? 1.5 : 1.0) * (this.alliesSlowTimer > 0 ? 0.55 : 1.0);
      const topY = this.getTopWallY();
      const botY = this.getWallY() - 8;

      for (const u of this.allies) {
        u.animPhase += dt * 7;
        if (u.hitFlash > 0) u.hitFlash = Math.max(0, u.hitFlash - dt);
        if (u.attackAnim > 0) u.attackAnim = Math.max(0, u.attackAnim - dt);
        if (u.stunTimer > 0) {
          u.stunTimer = Math.max(0, u.stunTimer - dt);
          continue;
        }
        if (u.cdLeft > 0) u.cdLeft -= dt * haste;
        // 限时最强觉醒计时：22 秒霸体收割结束后化作光环消散并返还 35% 大招充能
        if (u.isApex && u.apexLife != null) {
          u.apexLife -= dt;
          if (u.apexLife <= 0) {
            u.hp = 0;
            this.ultCharge = Math.min(100, this.ultCharge + 35);
            this.vfx.push({ kind: 'shockwave', x: u.x, y: u.y, r: 90, color: '#FFE46B', life: 0.4, maxLife: 0.4 });
            this._addFloatNum(u.x, u.y - 20, '✨ 觉醒退场 · 充能+35%', '#FFE46B');
            continue;
          }
        }

        // 跃出城墙的短暂抛物线登场
        if (u.hopTimer > 0) {
          u.hopTimer = Math.max(0, u.hopTimer - dt);
          u.y -= 55 * dt;
          continue;
        }

        // 全战场自由寻敌：综合距离与敌方逼近城墙的威胁度，主动跨区拦截！
        let target = null;
        let bestScore = Infinity;
        let targetDist = Infinity;
        for (const e of this.enemies) {
          if (e.hp <= 0) continue;
          const d = Math.hypot(e.x - u.x, e.y - u.y);
          // 优先拦截离我方城墙更近的威胁敌军
          const threatBonus = Math.max(0, e.y - this.height * 0.4) * 0.45;
          const score = d - threatBonus;
          if (score < bestScore) {
            bestScore = score;
            target = e;
            targetDist = d;
          }
        }

        if (target) {
          if (targetDist <= u.range + target.radius) {
            // 已进入攻击距离 → 站稳输出！
            if (u.cdLeft <= 0) {
              u.cdLeft = u.fireCd;
              this._allyAttack(u, target);
            }
          } else {
            // 2D 自由奔跑冲向目标（横竖斜向自由移动！）
            const dx = target.x - u.x;
            const dy = target.y - u.y;
            const len = Math.max(1, targetDist);
            u.x += (dx / len) * u.speed * haste * dt;
            u.y += (dy / len) * u.speed * haste * dt;
            u.facing = dx >= 0 ? 1 : -1;
          }
        } else if (this.mode === 'pvp') {
          // 联机模式场上无敌军时，全军自由冲锋撞击对方城墙！
          const goalX = this.width * 0.5 + Math.sin(u.animPhase * 0.3) * 40;
          const dx = goalX - u.x;
          const dy = topY - u.y;
          const dist = Math.max(1, Math.hypot(dx, dy));
          u.x += (dx / dist) * u.speed * haste * dt;
          u.y += (dy / dist) * u.speed * haste * dt;
          if (u.y <= topY + 6) {
            const wallDmg = u.tier === 3 ? 92 : (u.tier === 2 ? 46 : 22);
            this._damageOppWall(wallDmg);
            this.vfx.push({ kind: 'puff', x: u.x, y: topY, r: 18, color: u.color, life: 0.3, maxLife: 0.3 });
            u.hp = 0;
          }
        } else {
          // 闯关模式空档期：在城墙前的海滩自由巡逻驻守，绝不白白走消失！
          const dx = u.patrolX - u.x;
          const dy = u.patrolY - u.y;
          const dist = Math.hypot(dx, dy);
          if (dist > 8) {
            u.x += (dx / dist) * u.speed * 0.55 * dt;
            u.y += (dy / dist) * u.speed * 0.55 * dt;
          }
        }

        // 限制在开阔战场范围内
        u.x = Math.max(20, Math.min(this.width - 20, u.x));
        u.y = Math.max(topY + 4, Math.min(botY, u.y));
      }
    }

    _allyAttack(u, target) {
      const isCrit = Math.random() < this.runStats.critRate;
      const dmg = Math.round(u.atk * (isCrit ? 1.8 : 1.0));
      const dx = target.x - u.x;
      const dy = target.y - u.y;
      const ang = Math.atan2(dy, dx);
      const isFinal = Boolean(u.isApex || u.tier >= 3);

      // 触发单位攻击动作（1/2阶干脆前扑，3阶/最强觉醒最终形态专属高燃动作+伴生光环！）
      u.attackDur = isFinal ? 0.42 : 0.24;
      u.attackAnim = u.attackDur;
      u.attackAngle = ang;
      u.attackSeq = (u.attackSeq || 0) + 1;
      u.facing = dx >= 0 ? 1 : -1;

      // 最终形态每次出手在自身脚底/周身爆发专属梗蓄力光效！
      if (isFinal) {
        this.vfx.push({
          kind: 'finalAttackAura',
          heroId: u.heroId,
          isApex: Boolean(u.isApex),
          x: u.x,
          y: u.y,
          angle: ang,
          r: u.isApex ? 44 : 34,
          life: 0.36,
          maxLife: 0.36
        });
      }

      const styleId = u.attackStyle || u.heroId;
      if (styleId === 'duo' || (u.heroId === 'doroguga' && (u.isApex || u.tier >= 2))) {
        // 咕嘎×Doro 合体双系攻击：同步轰出 Doro 旋转发光欧润吉 + 咕嘎 烈焰大红拳套冲击！
        G.Audio && G.Audio.hit();
        this.projectiles.push({
          side: 'ally',
          heroId: 'doro',
          tier: u.tier,
          isApex: Boolean(u.isApex),
          x: u.x + Math.cos(ang) * 10,
          y: u.y + Math.sin(ang) * 10 - 6,
          sx: u.x,
          sy: u.y,
          tx: target.x,
          ty: target.y,
          angle: ang,
          spin: Math.random() * Math.PI * 2,
          age: 0,
          target,
          speed: 335,
          dmg: Math.round(dmg * 0.65),
          isCrit,
          aoe: u.aoe,
          slow: u.slow,
          knock: Math.round(u.knock * 0.55),
          color: '#FF922B'
        });
        // 同步打出咕嘎烈焰拳影追加直伤！
        this._applyHitToEnemy(target, Math.round(dmg * 0.45), isCrit, Math.round(u.aoe * 0.6), 0, Math.round(u.knock * 0.55), u.x, u.y);
        const punchCount = u.isApex ? 2 : 1;
        for (let p = 0; p < punchCount; p++) {
          const spread = punchCount === 1 ? 0 : (p === 0 ? -9 : 9);
          this.vfx.push({
            kind: 'gugaPunch',
            sx: u.x - Math.sin(ang) * spread * 0.4,
            sy: u.y + Math.cos(ang) * spread * 0.4,
            tx: target.x - Math.sin(ang) * spread,
            ty: target.y + Math.cos(ang) * spread,
            angle: ang,
            tier: u.tier,
            isApex: Boolean(u.isApex),
            alt: (u.attackSeq + p) % 2 === 0 ? 1 : -1,
            life: isFinal ? 0.30 : 0.22,
            maxLife: isFinal ? 0.30 : 0.22
          });
        }
        this._spawnHeroHitVfx('guga', target.x, target.y, u.tier, Boolean(u.isApex), ang);
        if (isFinal) {
          this.vfx.push({
            kind: 'finalCastBurst',
            heroId: 'doro',
            x: u.x + Math.cos(ang) * 14,
            y: u.y + Math.sin(ang) * 14 - 4,
            angle: ang,
            isApex: Boolean(u.isApex),
            life: 0.28,
            maxLife: 0.28
          });
        }
      } else if (styleId === 'guga' || u.range < 65) {
        // 咕嘎近战：专属大红拳套重拳出击（最终形态连轰烈焰三连百裂拳！）
        G.Audio && G.Audio.hit();
        this._applyHitToEnemy(target, dmg, isCrit, u.aoe, u.slow, u.knock, u.x, u.y);
        const punchCount = u.isApex ? 3 : (u.tier >= 3 ? 2 : 1);
        for (let p = 0; p < punchCount; p++) {
          const spread = punchCount === 1 ? 0 : (p - (punchCount - 1) / 2) * 14;
          const perpX = -Math.sin(ang) * spread;
          const perpY = Math.cos(ang) * spread;
          this.vfx.push({
            kind: 'gugaPunch',
            sx: u.x + perpX * 0.45,
            sy: u.y + perpY * 0.45,
            tx: target.x + perpX,
            ty: target.y + perpY,
            angle: ang,
            tier: u.tier,
            isApex: Boolean(u.isApex),
            alt: (u.attackSeq + p) % 2 === 0 ? 1 : -1,
            life: isFinal ? 0.30 : 0.22,
            maxLife: isFinal ? 0.30 : 0.22
          });
        }
        this._spawnHeroHitVfx('guga', target.x, target.y, u.tier, Boolean(u.isApex), ang);
      } else {
        // 远程主将：发射专属梗弹幕（奶娃金色笑声波 / Doro 旋转欧润吉 / 大肥鱼热腾腾米饭团&大碗白饭）
        const projHeroId = styleId === 'doro' ? 'doro' : u.heroId;
        const spd = projHeroId === 'naiwa' ? 275 : (projHeroId === 'doro' ? 325 : 268);
        this.projectiles.push({
          side: 'ally',
          heroId: projHeroId,
          tier: u.tier,
          isApex: Boolean(u.isApex),
          x: u.x + Math.cos(ang) * 10,
          y: u.y + Math.sin(ang) * 10 - 4,
          sx: u.x,
          sy: u.y,
          tx: target.x,
          ty: target.y,
          angle: ang,
          spin: Math.random() * Math.PI * 2,
          age: 0,
          target,
          speed: spd,
          dmg,
          isCrit,
          aoe: u.aoe,
          slow: u.slow,
          knock: u.knock,
          color: u.color
        });
        // 最终形态额外放出伴随视觉光波/侧翼弹影，增强终极压迫感！
        if (isFinal) {
          this.vfx.push({
            kind: 'finalCastBurst',
            heroId: u.heroId,
            x: u.x + Math.cos(ang) * 14,
            y: u.y + Math.sin(ang) * 14 - 4,
            angle: ang,
            isApex: Boolean(u.isApex),
            life: 0.28,
            maxLife: 0.28
          });
        }
      }
    }

    // ============== 四角色专属命中爆开特效（笑声波 / 橘汁飞溅 / 拳击星爆 / 饭粒水花） ==============
    _spawnHeroHitVfx(heroId, x, y, tier, isApex, angle = -Math.PI / 2) {
      const life = isApex ? 0.42 : (tier >= 3 ? 0.35 : 0.26);
      this.vfx.push({
        kind: 'heroHit',
        heroId: heroId || 'naiwa',
        x,
        y,
        tier: tier || 1,
        isApex: Boolean(isApex),
        angle,
        seed: Math.random() * 6.28,
        life,
        maxLife: life
      });
    }

    _applyHitToEnemy(target, dmg, isCrit, aoe, slow, knock, srcX, srcY) {
      const hitList = aoe > 0
        ? this.enemies.filter(e => e.hp > 0 && Math.hypot(e.x - target.x, e.y - target.y) <= aoe + e.radius)
        : [target];

      for (const e of hitList) {
        this._damageUnit(e, dmg, isCrit);
        if (slow > 0) {
          e.slowTimer = Math.max(e.slowTimer, 2.2);
          e.slowFactor = Math.max(e.slowFactor, slow);
        }
        const totalKnock = (knock || 0) + (this.runStats.bonusKnock || 0);
        if (totalKnock > 0) {
          const resist = e.isBoss ? (e.knockResist || 0.88) : (e.knockResist || 0);
          const push = totalKnock * (1 - resist);
          if (push > 1) {
            const dx = srcX != null ? (e.x - srcX) : 0;
            const dy = srcY != null ? (e.y - srcY) : -1;
            const len = Math.max(1, Math.hypot(dx, dy));
            e.x = Math.max(20, Math.min(this.width - 20, e.x + (dx / len) * push * 0.35));
            e.y = Math.max(this.getTopWallY() + 4, e.y - Math.abs(dy / len) * push);
          }
        }
      }
    }

    _damageUnit(unit, amount, isCrit) {
      const mult = unit.vulnTimer > 0 ? 1.5 : 1.0;
      const isCounter = Boolean(unit.weakTo && this.mainHero && unit.weakTo.includes(this.mainHero.id));
      const counterMult = isCounter ? 1.45 : 1.0;
      // 防弹咖啡盾/松弛卡皮巴拉减伤机制：非暴击且无克制无易伤时触发减伤
      const armorCut = (unit.armor && !isCrit && !isCounter && !(unit.vulnTimer > 0)) ? (1 - unit.armor) : 1.0;
      const finalDmg = Math.max(1, Math.round(amount * mult * counterMult * armorCut));
      unit.hp -= finalDmg;
      unit.hitFlash = 0.14;
      const blocked = armorCut < 0.99;
      let label = isCrit ? `💥${finalDmg}` : (blocked ? `🛡️${finalDmg}` : `${finalDmg}`);
      let color = isCrit ? '#FFE46B' : (blocked ? '#CBD5E1' : '#FFFFFF');
      if (isCounter) {
        const nowT = this.time || 0;
        if (!unit._lastWeakTagAt || nowT - unit._lastWeakTagAt > 1.4) {
          unit._lastWeakTagAt = nowT;
          label = `${unit.weakTag || '✨克制!'} ${finalDmg}`;
        } else {
          label = `✨${finalDmg}`;
        }
        color = '#FFE066';
      }
      this._addFloatNum(
        unit.x + (Math.random() - 0.5) * 14,
        unit.y - unit.radius - 2,
        label,
        color
      );
    }

    _detonateBomber(e, hitWall) {
      e.hp = 0;
      G.Audio && G.Audio.specialBurst();
      this.screenShake = Math.max(this.screenShake, 0.30);
      this.vfx.push({ kind: 'bomberBlast', x: e.x, y: e.y, r: e.blastRadius || 66, life: 0.42, maxLife: 0.42 });
      if (hitWall) {
        this._damagePlayerWall(e.wallBlastDmg || 34);
      }
      // 炸伤爆炸半径内我方全部单位！
      for (const u of this.allies) {
        if (u.hp <= 0) continue;
        if (Math.hypot(u.x - e.x, u.y - e.y) <= (e.blastRadius || 66) + u.radius) {
          u.hp -= (e.blastDmg || 75);
          u.hitFlash = 0.2;
          this._addFloatNum(u.x, u.y - 12, `💣-${e.blastDmg || 75}`, '#FF6B6B');
        }
      }
    }

    _updateEnemies(dt) {
      const wallY = this.getWallY();
      const overloadBoost = this.obstacleOverload ? 1.25 : 1.0;

      for (const e of this.enemies) {
        e.animPhase += dt * 6;
        if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);
        if (e.slowTimer > 0) e.slowTimer = Math.max(0, e.slowTimer - dt);
        if (e.vulnTimer > 0) e.vulnTimer = Math.max(0, e.vulnTimer - dt);
        if (e.toyTimer > 0) e.toyTimer = Math.max(0, e.toyTimer - dt);
        if (e.ccImmuneTimer > 0) e.ccImmuneTimer = Math.max(0, e.ccImmuneTimer - dt);

        // Boss 半血狂暴机制（HP <= 50% 触发各自专属狂暴爆发！）
        if (e.isBoss && !e.enraged && e.hp > 0 && e.hp <= e.maxHp * 0.5) {
          this._triggerBossEnrage(e);
        }

        if (e.stunTimer > 0) {
          e.stunTimer = Math.max(0, e.stunTimer - dt);
          continue;
        }
        if (e.cdLeft > 0) e.cdLeft -= dt * overloadBoost;

        // Boss 1.35 秒蓄力施法预警（期间原地聚能，玩家可用眩晕技能打断！）
        if (e.isBoss && e.castTimer > 0) {
          e.castTimer -= dt;
          if (e.castTimer <= 0) {
            this._executeBossSignatureSkill(e);
          }
          continue;
        }

        // 键盘侠 / 黑肥鱼定期干扰；Boss 冷却到点则开启专属技能蓄力预警！
        if (e.obstacleType && e.skillCd > 0) {
          e.skillLeft -= dt * overloadBoost;
          if (e.skillLeft <= 0) {
            e.skillLeft = e.skillCd;
            if (e.isBoss) {
              e.castDur = e.enraged ? 1.05 : 1.35;
              e.castTimer = e.castDur;
              e.castLabel = e.bossSkillName || 'Boss 专属技能';
              this._addFloatNum(e.x, e.y - e.radius - 16, `⚡ 蓄力: ${e.castLabel}`, '#FFE46B');
              continue;
            } else if (this.match3) {
              this.match3.injectObstacle(e.obstacleType, 1);
            }
          }
        }

        // Boss 定期发射远程红黑震荡弹轰炸我方前排单位群（防止脆皮人海无伤站桩！）
        if (e.isBoss && e.bossShotCd > 0) {
          e.bossShotLeft -= dt * overloadBoost;
          if (e.bossShotLeft <= 0 && this.allies.length > 0) {
            e.bossShotLeft = e.bossShotCd;
            const victim = this.allies[Math.floor(Math.random() * this.allies.length)];
            if (victim && victim.hp > 0) {
              this.projectiles.push({
                side: 'enemy',
                isBossOrb: true,
                x: e.x,
                y: e.y + 10,
                tx: victim.x,
                ty: victim.y,
                target: victim,
                angle: Math.atan2(victim.y - e.y, victim.x - e.x),
                speed: 215,
                dmg: e.bossShotDmg || 42,
                aoe: 46,
                color: '#FF3B5C'
              });
            }
          }
        }

        // 2D 自由搜索附近拦截的我方单位（远程喷子索敌视野 155px，近战 95px）
        const vision = e.isRanged ? Math.max(155, e.range + 24) : 95;
        let blocker = null;
        let bestD = Infinity;
        for (const u of this.allies) {
          if (u.hp <= 0 || u.hopTimer > 0) continue;
          const d = Math.hypot(u.x - e.x, u.y - e.y);
          if (d < vision && d < bestD) {
            bestD = d;
            blocker = u;
          }
        }

        const slowMult = (e.slowTimer > 0 ? (1 - e.slowFactor) : 1) * overloadBoost;

        if (e.isBomber && blocker && bestD <= e.range + blocker.radius + e.radius * 0.4) {
          // 自爆闹钟贴脸我方单位 → 直接炸阵！
          this._detonateBomber(e, false);
          continue;
        } else if (e.isRanged && blocker && bestD <= e.range + blocker.radius) {
          // 远程敌军（差评弹幕喷子 / 黑化小粉狗）：停步远程发射红色“差评”弹幕点杀我方单位！
          if (e.cdLeft <= 0) {
            e.cdLeft = e.fireCd;
            this.projectiles.push({
              side: 'enemy',
              isBossOrb: false,
              x: e.x,
              y: e.y + 4,
              tx: blocker.x,
              ty: blocker.y,
              target: blocker,
              angle: Math.atan2(blocker.y - e.y, blocker.x - e.x),
              speed: 235,
              dmg: e.atk,
              aoe: 0,
              color: '#EF4444'
            });
          }
        } else if (blocker && bestD <= e.range + blocker.radius + e.radius * 0.45) {
          if (e.cdLeft <= 0) {
            e.cdLeft = e.fireCd;
            blocker.hp -= e.atk;
            blocker.hitFlash = 0.14;
            if (this.runStats.reflectRate > 0) {
              const refDmg = Math.max(4, Math.round(e.atk * Math.min(0.65, this.runStats.reflectRate)));
              this._damageUnit(e, refDmg, false);
              this._addFloatNum(e.x, e.y - 16, `☯️接化发-${refDmg}`, '#A5D8FF');
            }
            G.Audio && G.Audio.hit();
          }
        } else if (e.y >= wallY - e.radius * 0.55) {
          // 抵达我方城墙！砸城墙（或自爆怪贴墙引爆）！
          if (e.isBomber) {
            this._detonateBomber(e, true);
            continue;
          } else if (this.mode === 'pvp' && e.isPvpHero) {
            const wallDmg = e.tier === 3 ? 92 : (e.tier === 2 ? 46 : 22);
            this._damagePlayerWall(wallDmg);
            this.vfx.push({ kind: 'puff', x: e.x, y: wallY, r: 16, color: '#FF6B6B', life: 0.28, maxLife: 0.28 });
            e.hp = 0;
          } else if (e.cdLeft <= 0) {
            e.cdLeft = e.fireCd;
            this._damagePlayerWall(e.atk);
            if (this.runStats.reflectRate > 0) {
              const refDmg = Math.max(5, Math.round(e.atk * Math.min(0.65, this.runStats.reflectRate)));
              this._damageUnit(e, refDmg, false);
              this._addFloatNum(e.x, e.y - 16, `☯️接化发-${refDmg}`, '#A5D8FF');
            }
          }
        } else if (blocker && !e.isRanged) {
          const dx = blocker.x - e.x;
          const dy = blocker.y - e.y;
          const len = Math.max(1, bestD);
          e.x += (dx / len) * e.speed * slowMult * dt;
          e.y += (dy / len) * e.speed * slowMult * dt;
        } else {
          const vx = Math.sin(this.time * 1.4 + e.swaySeed) * e.swayAmp;
          e.x += vx * slowMult * dt;
          e.y += e.speed * slowMult * dt;
        }

        e.x = Math.max(20, Math.min(this.width - 20, e.x));
      }
    }

    // 柔和防重叠散开力：让自由混战的角色自然铺开、每个表情包都能看清
    _applySeparation(list, dt) {
      for (let i = 0; i < list.length; i++) {
        const a = list[i];
        for (let j = i + 1; j < list.length; j++) {
          const b = list[j];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const minDist = (a.radius + b.radius) * 0.78;
          const dist = Math.hypot(dx, dy);
          if (dist > 0.1 && dist < minDist) {
            const push = ((minDist - dist) / minDist) * 42 * dt;
            const nx = dx / dist;
            const ny = dy / dist;
            a.x -= nx * push;
            a.y -= ny * push * 0.5;
            b.x += nx * push;
            b.y += ny * push * 0.5;
          }
        }
      }
    }

    _damagePlayerWall(dmg) {
      if (this.isLivePvp()) {
        // 真人实时联机：由对手客户端通过服务器权威扣血（opp_damage / match_over），避免双端重复扣血不同步
        this.wallHitFlash = 0.20;
        this.screenShake = Math.max(this.screenShake, 0.16);
        G.Audio && G.Audio.hit();
        return;
      }
      this.playerHp = Math.max(0, this.playerHp - dmg);
      this.wallHitFlash = 0.22;
      this.screenShake = 0.22;
      G.Audio && G.Audio.hit();
      this._addFloatNum(this.width * 0.5, this.getWallY() - 6, `-${dmg}`, '#FF6B6B');
      if (this.playerHp <= 0 && !this.finished) {
        this._endBattle(false);
      }
    }

    _updateProjectiles(dt) {
      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        const p = this.projectiles[i];
        p.age = (p.age || 0) + dt;
        p.spin = (p.spin || 0) + dt * (p.heroId === 'doro' ? 12 : 8);
        if (p.target && p.target.hp > 0) {
          p.tx = p.target.x;
          p.ty = p.target.y;
        }
        const dx = p.tx - p.x;
        const dy = p.ty - p.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 0.1) p.angle = Math.atan2(dy, dx);
        const step = p.speed * dt;
        if (dist <= step + 8) {
          if (p.side === 'enemy') {
            // 敌方远程差评弹 / Boss 红黑震荡球命中我方单位！
            const hitAllies = p.aoe > 0
              ? this.allies.filter(u => u.hp > 0 && Math.hypot(u.x - p.tx, u.y - p.ty) <= p.aoe + u.radius)
              : (p.target && p.target.hp > 0 ? [p.target] : []);
            hitAllies.forEach(u => {
              u.hp -= p.dmg;
              u.hitFlash = 0.16;
              this._addFloatNum(u.x, u.y - u.radius, `-${p.dmg}`, '#FF6B6B');
            });
            G.Audio && G.Audio.hit();
            this.vfx.push({ kind: 'puff', x: p.tx, y: p.ty, r: p.isBossOrb ? 26 : 11, color: '#FF5C6C', life: 0.26, maxLife: 0.26 });
          } else {
            if (p.target && p.target.hp > 0) {
              this._applyHitToEnemy(p.target, p.dmg, p.isCrit, p.aoe, p.slow, p.knock, p.x, p.y);
            }
            this._spawnHeroHitVfx(p.heroId, p.tx, p.ty, p.tier, p.isApex, p.angle);
          }
          this.projectiles.splice(i, 1);
        } else {
          p.x += (dx / dist) * step;
          p.y += (dy / dist) * step;
        }
      }
    }

    _updateVfx(dt) {
      for (let i = this.vfx.length - 1; i >= 0; i--) {
        const v = this.vfx[i];
        v.life -= dt;
        if (v.kind === 'garbageUp') {
          const p = 1 - v.life / v.maxLife;
          v.y = (this.getWallY() - 8) * (1 - p) + v.targetY * p;
        }
        if (v.life <= 0) this.vfx.splice(i, 1);
      }
      for (let i = this.floatNums.length - 1; i >= 0; i--) {
        const f = this.floatNums[i];
        f.life -= dt;
        f.y -= 34 * dt;
        if (f.life <= 0) this.floatNums.splice(i, 1);
      }
    }

    _endBattle(victory) {
      if (this.finished) return;
      this.finished = true;
      this.paused = true;
      G.Audio && G.Audio.setBgmPaused && G.Audio.setBgmPaused(true);
      if (victory) G.Audio && G.Audio.victory();
      else G.Audio && G.Audio.defeat();

      if (this.cb.onBattleEnd) {
        this.cb.onBattleEnd({
          victory,
          mode: this.mode,
          stage: this.stage,
          kills: this.kills,
          totalMatches: this.totalMatches,
          maxCombo: this.maxCombo,
          playerHp: this.playerHp,
          oppHp: this.oppHp,
          pvpGarbageSent: this.pvpGarbageSent,
          recordedEvents: this.recordedEvents
        });
      }
    }

    _syncHUD() {
      if (this.cb.onHudUpdate) {
        this.cb.onHudUpdate({
          mode: this.mode,
          playerHp: this.playerHp,
          playerMaxHp: this.playerMaxHp,
          oppHp: this.oppHp,
          oppMaxHp: this.oppMaxHp,
          pvpTimeLeft: this.pvpTimeLeft,
          waveIdx: this.waveIdx,
          waveTotal: this.stage ? this.stage.waves.length : 1,
          activeBoss: this.activeBoss,
          ultCharge: this.ultCharge,
          apexProgress: this.apexProgress,
          apexTarget: this.apexTarget,
          ssrReady: this.ssrReady,
          obstacleOverload: this.obstacleOverload,
          obstacleCount: this.obstacleCount,
          dangerWall: this.playerMaxHp > 0 && (this.playerHp / this.playerMaxHp) < 0.40,
          diffLabel: this.difficulty ? this.difficulty.label : '🔥 挑战',
          skillStates: this.skillStates,
          buffs: this.buffTimers
        });
      }
    }

    // ============== 渲染卡通城墙（棋盘正前方厚实石砖城垛 + 城门 + 飘动战旗） ==============
    _drawCastleWall(ctx, w, h) {
      const wallY = this.getWallY();
      const wallH = h - wallY;
      const INK = '#422615';
      const hpRatio = Math.max(0, this.playerHp / this.playerMaxHp);

      ctx.save();
      // 城墙脚底投影到沙滩
      ctx.fillStyle = 'rgba(71, 45, 28, 0.22)';
      ctx.fillRect(0, wallY - 5, w, 7);

      // 城墙主体石砖底色（缓存线性渐变对象，避免每帧分配）
      if (!this._wallGradNormal) {
        const gN = ctx.createLinearGradient(0, wallY, 0, h);
        gN.addColorStop(0, '#C5CFD8');
        gN.addColorStop(0.45, '#9AA7B4');
        gN.addColorStop(1, '#758290');
        this._wallGradNormal = gN;
        const gH = ctx.createLinearGradient(0, wallY, 0, h);
        gH.addColorStop(0, '#FFA8A8');
        gH.addColorStop(0.45, '#FF8787');
        gH.addColorStop(1, '#758290');
        this._wallGradHit = gH;
      }
      ctx.fillStyle = this.wallHitFlash > 0 ? this._wallGradHit : this._wallGradNormal;
      ctx.fillRect(0, wallY + 4, w, wallH);

      // 错落石砖纹理线
      ctx.strokeStyle = 'rgba(66, 38, 21, 0.28)';
      ctx.lineWidth = 1.5;
      const rowY1 = wallY + 15;
      const rowY2 = wallY + 25;
      ctx.beginPath();
      ctx.moveTo(0, rowY1); ctx.lineTo(w, rowY1);
      ctx.moveTo(0, rowY2); ctx.lineTo(w, rowY2);
      for (let bx = 24; bx < w; bx += 36) {
        ctx.moveTo(bx, wallY + 6); ctx.lineTo(bx, rowY1);
        ctx.moveTo(bx - 18, rowY1); ctx.lineTo(bx - 18, rowY2);
        ctx.moveTo(bx, rowY2); ctx.lineTo(bx, h);
      }
      ctx.stroke();

      // 顶部一排立体卡通城垛（凹凸垛口，取代原先的 7 座炮台！）
      const merlonW = 24;
      const gapW = 14;
      const step = merlonW + gapW;
      ctx.lineWidth = 2.6;
      ctx.strokeStyle = INK;
      for (let x = 6; x < w; x += step) {
        // 城垛石块
        ctx.fillStyle = this.wallHitFlash > 0 ? '#FFC9C9' : '#DFE7EE';
        ctx.fillRect(x, wallY - 6, merlonW, 13);
        ctx.strokeRect(x, wallY - 6, merlonW, 13);
        // 顶部浅色高光
        ctx.fillStyle = 'rgba(255,255,255,0.5)';
        ctx.fillRect(x + 2, wallY - 4, merlonW - 4, 3);
      }
      // 城墙上沿粗描边（连接垛口空隙）
      ctx.beginPath();
      ctx.moveTo(0, wallY + 7);
      ctx.lineTo(w, wallY + 7);
      ctx.stroke();

      // 中央拱形木质城门（我方萌宠大本营入口）
      const gateW = 46;
      const gateH = 22;
      const gx = w * 0.5;
      ctx.fillStyle = '#8B5A2B';
      ctx.beginPath();
      ctx.moveTo(gx - gateW / 2, h);
      ctx.lineTo(gx - gateW / 2, h - gateH + 11);
      ctx.arc(gx, h - gateH + 11, gateW / 2, Math.PI, 0);
      ctx.lineTo(gx + gateW / 2, h);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // 城门木纹与铁钉
      ctx.strokeStyle = '#5C3A1B';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(gx, h - gateH - 9); ctx.lineTo(gx, h);
      ctx.moveTo(gx - 11, h - gateH - 4); ctx.lineTo(gx - 11, h);
      ctx.moveTo(gx + 11, h - gateH - 4); ctx.lineTo(gx + 11, h);
      ctx.stroke();

      // 左右两侧飘动主将主题色战旗！
      const flagColor = this.mainHero ? this.mainHero.color : '#F6C33E';
      [w * 0.15, w * 0.85].forEach((fx, i) => {
        const wave = Math.sin(this.time * 6 + i * 2) * 3;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(fx, wallY - 5);
        ctx.lineTo(fx, wallY - 26);
        ctx.stroke();
        ctx.fillStyle = flagColor;
        ctx.beginPath();
        ctx.moveTo(fx, wallY - 25);
        ctx.quadraticCurveTo(fx + 10, wallY - 23 + wave, fx + 20, wallY - 19 + wave * 0.5);
        ctx.lineTo(fx, wallY - 12);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      });

      // 城墙受损裂纹（血量低于 65% 显现，增强防守紧迫感）
      if (hpRatio < 0.65) {
        ctx.strokeStyle = '#3B2314';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(w * 0.28, wallY + 8);
        ctx.lineTo(w * 0.26, wallY + 18);
        ctx.lineTo(w * 0.30, wallY + 26);
        if (hpRatio < 0.35) {
          ctx.moveTo(w * 0.72, wallY + 8);
          ctx.lineTo(w * 0.75, wallY + 20);
          ctx.lineTo(w * 0.71, wallY + 32);
        }
        ctx.stroke();
      }

      ctx.restore();
    }

    _drawOpponentCastleWall(ctx, w) {
      const topY = this.getTopWallY();
      const INK = '#422615';
      ctx.save();
      ctx.fillStyle = this.oppWallHitFlash > 0 ? '#FFE3E3' : '#C94A58';
      ctx.fillRect(0, 0, w, topY - 4);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(0, topY - 4); ctx.lineTo(w, topY - 4);
      ctx.stroke();
      // 敌方顶部城垛（朝下突出）
      for (let x = 8; x < w; x += 38) {
        ctx.fillStyle = '#E86A78';
        ctx.fillRect(x, topY - 8, 22, 11);
        ctx.strokeRect(x, topY - 8, 22, 11);
      }
      ctx.restore();
    }

    // ============== 开阔自由沙滩战场渲染（彻底移除列轨道虚线！） ==============
    render() {
      const ctx = this.ctx;
      const w = this.width;
      const h = this.height;
      ctx.save();

      if (this.screenShake > 0) {
        ctx.translate((Math.random() - 0.5) * 6, (Math.random() - 0.5) * 6);
      }

      // 1. 开阔暖沙滩背景（缓存渐变对象，无列分割线，视觉通透零分配！）
      if (!this._bgGrad || this._bgGradMode !== this.mode) {
        const grad = ctx.createLinearGradient(0, 0, 0, h);
        grad.addColorStop(0, this.mode === 'pvp' ? '#F3BE7C' : '#58D6F7');
        grad.addColorStop(0.16, '#FDE9B0');
        grad.addColorStop(0.82, '#F3CF7E');
        grad.addColorStop(1, '#E5BC68');
        this._bgGrad = grad;
        this._bgGradMode = this.mode;
      }
      ctx.fillStyle = this._bgGrad;
      ctx.fillRect(0, 0, w, h);

      // 顶部海浪或 PvP 对手红色城墙
      if (this.mode === 'pvp') {
        this._drawOpponentCastleWall(ctx, w);
        // 战场中线柔光
        ctx.strokeStyle = 'rgba(255, 92, 108, 0.25)';
        ctx.lineWidth = 2;
        ctx.setLineDash([8, 8]);
        ctx.beginPath();
        ctx.moveTo(16, h * 0.48);
        ctx.lineTo(w - 16, h * 0.48);
        ctx.stroke();
        ctx.setLineDash([]);
      } else {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.58)';
        ctx.beginPath();
        ctx.moveTo(0, 26);
        for (let x = 0; x <= w; x += 30) {
          ctx.quadraticCurveTo(x + 15, 17 + Math.sin(this.time * 2.8 + x * 0.05) * 3.5, x + 30, 26);
        }
        ctx.lineTo(w, 0);
        ctx.lineTo(0, 0);
        ctx.fill();
      }

      // 开阔沙滩点缀（小海星、细卵石，烘托自由行走草坪/海滩质感）
      for (const prop of this.beachProps) {
        const px = prop.rx * w;
        const py = prop.ry * (this.getWallY() - 28) + 28;
        ctx.save();
        ctx.globalAlpha = 0.45;
        if (prop.kind === 'star') {
          ctx.fillStyle = '#FF8787';
          ctx.beginPath();
          ctx.arc(px, py, 4.5, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = '#C9A15C';
          ctx.beginPath();
          ctx.ellipse(px, py, 6, 3.5, 0.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // 2. 按 Y 轴深度混排绘制全部敌我单位（2D 自由混战更有纵深立体感！）
      const allActors = [
        ...this.enemies.map(e => ({ kind: 'enemy', y: e.y, obj: e })),
        ...this.allies.map(u => ({ kind: 'ally', y: u.y, obj: u }))
      ].sort((a, b) => a.y - b.y);

      for (const item of allActors) {
        if (item.kind === 'enemy') {
          G.Sprites.drawEnemy(ctx, item.obj, this.time);
        } else {
          // 跃出城墙时加一个向上弧形高度偏置
          const u = item.obj;
          if (u.hopTimer > 0) {
            ctx.save();
            const hopOffset = Math.sin((u.hopTimer / 0.28) * Math.PI) * 18;
            ctx.translate(0, -hopOffset);
            G.Sprites.drawAllyUnit(ctx, u, this.time);
            ctx.restore();
          } else {
            G.Sprites.drawAllyUnit(ctx, u, this.time);
          }
        }
      }

      // 3. 绘制弹幕投射物（奶娃笑声波 / Doro 旋转欧润吉 / 大肥鱼热腾腾米饭）
      for (const p of this.projectiles) {
        G.Sprites.drawProjectile(ctx, p, this.time);
      }

      // 4. 绘制棋盘正前方的厚实卡通石砖【防线城墙】！
      this._drawCastleWall(ctx, w, h);

      // 5. 绘制技能/大招/受击特效
      for (const v of this.vfx) {
        const r = Math.max(0, v.life / v.maxLife);
        ctx.save();
        ctx.globalAlpha = Math.min(1, r * 1.4);
        if (v.kind === 'puff') {
          ctx.fillStyle = v.color;
          ctx.beginPath();
          ctx.arc(v.x, v.y, v.r * (1.4 - r * 0.6), 0, Math.PI * 2);
          ctx.fill();
        } else if (v.kind === 'bossQuake') {
          // Boss 震地重拳 / 狂暴冲击巨环
          const p = 1 - r;
          ctx.fillStyle = `rgba(255, 59, 92, ${0.28 * r})`;
          ctx.beginPath();
          ctx.arc(v.x, v.y, v.r * (0.35 + p * 0.75), 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = v.color || '#FF3B5C';
          ctx.lineWidth = 6 * r;
          ctx.beginPath();
          ctx.arc(v.x, v.y, v.r * (0.3 + p * 0.8), 0, Math.PI * 2);
          ctx.stroke();
        } else if (v.kind === 'bomberBlast') {
          // DDL 自爆闹钟炸阵红金爆破！
          const p = 1 - r;
          ctx.fillStyle = `rgba(239, 68, 68, ${0.42 * r})`;
          ctx.beginPath();
          ctx.arc(v.x, v.y, v.r * (0.4 + p * 0.75), 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#FFE46B';
          ctx.lineWidth = 4 * r;
          ctx.beginPath();
          ctx.arc(v.x, v.y, v.r * (0.5 + p * 0.6), 0, Math.PI * 2);
          ctx.stroke();
          ctx.font = '900 15px "PingFang SC", sans-serif';
          ctx.textAlign = 'center';
          ctx.strokeStyle = '#3B2010'; ctx.lineWidth = 3;
          ctx.strokeText('💣 DDL炸了!', v.x, v.y - p * 22);
          ctx.fillStyle = '#FFE46B';
          ctx.fillText('💣 DDL炸了!', v.x, v.y - p * 22);
        } else if (v.kind === 'gugaPunch') {
          // 咕嘎专属：高速轰出的大红拳击手套 + 拳风拖尾（最终形态缠绕熊熊烈焰！）
          const p = 1 - r;
          const punchT = Math.min(1, p * 1.65);
          const px = v.sx + (v.tx - v.sx) * punchT;
          const py = v.sy + (v.ty - v.sy) * punchT;
          const fistR = v.isApex ? 17 : (v.tier >= 3 ? 14 : (v.tier >= 2 ? 11.5 : 9));
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(v.angle);
          // 拳风拖尾气流
          const trailLen = (v.isApex ? 36 : 24) * (1 - p * 0.4);
          const tGrad = ctx.createLinearGradient(-trailLen, 0, 0, 0);
          tGrad.addColorStop(0, 'rgba(255, 146, 43, 0)');
          tGrad.addColorStop(1, v.tier >= 3 ? 'rgba(255, 92, 54, 0.85)' : 'rgba(255, 255, 255, 0.75)');
          ctx.fillStyle = tGrad;
          ctx.beginPath();
          ctx.moveTo(-trailLen, -fistR * 0.72);
          ctx.lineTo(0, -fistR * 0.9);
          ctx.lineTo(0, fistR * 0.9);
          ctx.lineTo(-trailLen, fistR * 0.72);
          ctx.closePath();
          ctx.fill();
          // 3阶/最强形态烈焰外焰
          if (v.tier >= 3 || v.isApex) {
            ctx.fillStyle = 'rgba(255, 180, 40, 0.78)';
            ctx.beginPath();
            ctx.arc(-2, 0, fistR * 1.32, 0, Math.PI * 2);
            ctx.fill();
          }
          // 标志性大红拳击手套
          ctx.fillStyle = '#E53935';
          ctx.strokeStyle = '#3B2010';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.arc(0, 0, fistR, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          // 拇指凸起 + 白色袖口绑带 + 高光
          ctx.beginPath();
          ctx.arc(fistR * 0.15, v.alt * fistR * 0.72, fistR * 0.44, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#FFF3BF';
          ctx.fillRect(-fistR * 1.15, -fistR * 0.56, fistR * 0.45, fistR * 1.12);
          ctx.strokeRect(-fistR * 1.15, -fistR * 0.56, fistR * 0.45, fistR * 1.12);
          ctx.fillStyle = 'rgba(255,255,255,0.52)';
          ctx.beginPath();
          ctx.arc(fistR * 0.22, -fistR * 0.28, fistR * 0.28, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (v.kind === 'heroHit') {
          // 四角色专属命中爆开特效！
          const p = 1 - r;
          const scale = v.isApex ? 1.45 : (v.tier >= 3 ? 1.22 : (v.tier >= 2 ? 1.04 : 0.85));
          ctx.save();
          ctx.translate(v.x, v.y);
          if (v.heroId === 'naiwa') {
            // 奶娃笑声波命中：金色同心音波环 + 弹飞的“哈!”字！
            ctx.strokeStyle = '#FFD43B';
            ctx.lineWidth = 3.5 * r;
            ctx.beginPath();
            ctx.arc(0, 0, (10 + p * 26) * scale, 0, Math.PI * 2);
            ctx.stroke();
            if (v.tier >= 2) {
              ctx.strokeStyle = '#FFF9DB';
              ctx.lineWidth = 2.2 * r;
              ctx.beginPath();
              ctx.arc(0, 0, (6 + p * 18) * scale, 0, Math.PI * 2);
              ctx.stroke();
            }
            ctx.font = `900 ${Math.round(12 * scale)}px "PingFang SC", sans-serif`;
            ctx.textAlign = 'center';
            ctx.lineWidth = 2.8;
            ctx.strokeStyle = '#3B2010';
            const txt = v.tier >= 3 ? '哈哈!' : '哈!';
            ctx.strokeText(txt, Math.cos(v.seed) * 10 * p, -8 - p * 18);
            ctx.fillStyle = '#FFE46B';
            ctx.fillText(txt, Math.cos(v.seed) * 10 * p, -8 - p * 18);
          } else if (v.heroId === 'doro') {
            // Doro 橘子命中：橙金橘汁飞溅 + 小绿叶 + 粉星爆！
            const drops = v.tier >= 3 ? 7 : 5;
            for (let d = 0; d < drops; d++) {
              const a = v.seed + (d / drops) * Math.PI * 2;
              const dist = (6 + p * 24) * scale;
              ctx.fillStyle = d % 3 === 0 ? '#51CF66' : (d % 2 === 0 ? '#FF922B' : '#FFD43B');
              ctx.beginPath();
              ctx.arc(Math.cos(a) * dist, Math.sin(a) * dist, (3.4 - p * 1.4) * scale, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.strokeStyle = '#FF7EB6';
            ctx.lineWidth = 2.6 * r;
            ctx.beginPath();
            ctx.arc(0, 0, (7 + p * 20) * scale, 0, Math.PI * 2);
            ctx.stroke();
          } else if (v.heroId === 'guga') {
            // 咕嘎拳击命中：漫画锯齿红金星爆冲击波 + 火星！
            const spikes = v.tier >= 3 ? 10 : 7;
            ctx.fillStyle = v.tier >= 3 ? '#FFE46B' : '#FF8787';
            ctx.strokeStyle = '#C92A2A';
            ctx.lineWidth = 2;
            ctx.beginPath();
            for (let s = 0; s < spikes * 2; s++) {
              const a = v.seed + (s * Math.PI) / spikes;
              const rr = (s % 2 === 0 ? (11 + p * 18) : (5 + p * 8)) * scale;
              if (s === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
              else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
            }
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            if (v.tier >= 3) {
              // 最终形态拳击爆出飞溅小薯条！
              for (let f = 0; f < 3; f++) {
                const a = v.seed + f * 2.1;
                ctx.save();
                ctx.translate(Math.cos(a) * p * 24, Math.sin(a) * p * 20 - 4);
                ctx.rotate(a + p * 4);
                ctx.fillStyle = '#FFD43B';
                ctx.fillRect(-2, -6, 4, 12);
                ctx.restore();
              }
            }
          } else {
            // 大肥鱼米饭命中：漫天雪白饭粒飞溅 + 冰蓝深海水花圈！
            ctx.strokeStyle = '#38BDF8';
            ctx.lineWidth = 3 * r;
            ctx.beginPath();
            ctx.arc(0, 0, (8 + p * 24) * scale, 0, Math.PI * 2);
            ctx.stroke();
            const grains = v.tier >= 3 ? 9 : 6;
            for (let g = 0; g < grains; g++) {
              const a = v.seed + (g / grains) * Math.PI * 2;
              const dist = (5 + p * 24) * scale;
              ctx.save();
              ctx.translate(Math.cos(a) * dist, Math.sin(a) * dist - p * 6);
              ctx.rotate(a + p * 3);
              ctx.fillStyle = '#FFFFFF';
              ctx.strokeStyle = '#60A5FA';
              ctx.lineWidth = 1.2;
              ctx.beginPath();
              ctx.ellipse(0, 0, 4 * scale, 2.2 * scale, 0, 0, Math.PI * 2);
              ctx.fill();
              ctx.stroke();
              ctx.restore();
            }
          }
          ctx.restore();
        } else if (v.kind === 'finalAttackAura') {
          // 最终形态（3阶终极 / 4阶最强觉醒）出手瞬间周身爆发专属梗光阵！
          const p = 1 - r;
          ctx.save();
          ctx.translate(v.x, v.y);
          if (v.heroId === 'naiwa') {
            // 奶娃最终形态：双层金色狂笑冲击圈 + 四射闪电芒
            ctx.strokeStyle = '#FFE46B';
            ctx.lineWidth = 4 * r;
            ctx.beginPath();
            ctx.arc(0, 0, v.r * (0.45 + p * 0.95), 0, Math.PI * 2);
            ctx.stroke();
            ctx.strokeStyle = '#FFF';
            ctx.lineWidth = 2 * r;
            for (let k = 0; k < 6; k++) {
              const a = (k / 6) * Math.PI * 2 + p * 1.2;
              ctx.beginPath();
              ctx.moveTo(Math.cos(a) * 14, Math.sin(a) * 14);
              ctx.lineTo(Math.cos(a) * v.r * (0.7 + p * 0.5), Math.sin(a) * v.r * (0.7 + p * 0.5));
              ctx.stroke();
            }
          } else if (v.heroId === 'doro') {
            // Doro 最终形态：攻击瞬间展开发光粉白天使羽翼光影 + 圣光环！
            ctx.fillStyle = `rgba(255, 190, 224, ${0.62 * r})`;
            ctx.strokeStyle = '#FFE46B';
            ctx.lineWidth = 2.4;
            const span = v.r * (0.75 + p * 0.55);
            [-1, 1].forEach(dir => {
              ctx.beginPath();
              ctx.moveTo(0, 2);
              ctx.quadraticCurveTo(dir * span * 0.65, -span * 0.58, dir * span * 1.15, -span * 0.16);
              ctx.quadraticCurveTo(dir * span * 0.72, span * 0.22, 0, span * 0.24);
              ctx.closePath();
              ctx.fill();
              ctx.stroke();
            });
          } else if (v.heroId === 'guga') {
            // 咕嘎最终形态：烈焰红金冲击气浪 + 向前爆裂的火焰弧！
            ctx.rotate(v.angle);
            ctx.strokeStyle = '#FF5C6C';
            ctx.lineWidth = 5 * r;
            ctx.beginPath();
            ctx.arc(4, 0, v.r * (0.55 + p * 0.65), -0.95, 0.95);
            ctx.stroke();
            ctx.strokeStyle = '#FFE46B';
            ctx.lineWidth = 3 * r;
            ctx.beginPath();
            ctx.arc(8, 0, v.r * (0.45 + p * 0.75), -0.75, 0.75);
            ctx.stroke();
          } else {
            // 大肥鱼最终形态：旋转赛博青蓝全息加载阵 + 深海浪环！
            ctx.rotate(p * Math.PI * 2.5);
            ctx.strokeStyle = '#38BDF8';
            ctx.lineWidth = 3.5 * r;
            ctx.beginPath();
            ctx.arc(0, 0, v.r * (0.6 + p * 0.55), 0, Math.PI * 1.45);
            ctx.stroke();
            ctx.setLineDash([5, 5]);
            ctx.strokeStyle = '#E0F2FE';
            ctx.lineWidth = 2 * r;
            ctx.beginPath();
            ctx.arc(0, 0, v.r * (0.42 + p * 0.45), 0, Math.PI * 2);
            ctx.stroke();
            ctx.setLineDash([]);
          }
          ctx.restore();
        } else if (v.kind === 'finalCastBurst') {
          // 最终形态远程出手前方的爆发星芒/水浪/音波口光效
          const p = 1 - r;
          ctx.save();
          ctx.translate(v.x, v.y);
          ctx.rotate(v.angle);
          if (v.heroId === 'naiwa') {
            ctx.strokeStyle = '#FFE46B';
            ctx.lineWidth = 3 * r;
            ctx.beginPath();
            ctx.arc(0, 0, 10 + p * 22, -0.8, 0.8);
            ctx.stroke();
          } else if (v.heroId === 'doro') {
            ctx.strokeStyle = '#FF9EC0';
            ctx.lineWidth = 2.6 * r;
            ctx.beginPath();
            ctx.arc(0, 0, 8 + p * 18, 0, Math.PI * 2);
            ctx.stroke();
          } else {
            ctx.strokeStyle = '#7DD3FC';
            ctx.lineWidth = 3 * r;
            ctx.beginPath();
            ctx.arc(0, 0, 9 + p * 20, -1.0, 1.0);
            ctx.stroke();
          }
          ctx.restore();
        } else if (v.kind === 'shockwave') {
          ctx.strokeStyle = v.color;
          ctx.lineWidth = 6 * r;
          ctx.beginPath();
          ctx.arc(v.x, v.y, v.r * (1 - r * 0.7), 0, Math.PI * 2);
          ctx.stroke();
        } else if (v.kind === 'orangeDrop') {
          const dropY = v.y - r * 70;
          ctx.fillStyle = '#FF922B';
          ctx.strokeStyle = '#472D1C';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(v.x, dropY, v.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#51CF66';
          ctx.beginPath();
          ctx.ellipse(v.x + 5, dropY - v.r + 2, 8, 4, -0.4, 0, Math.PI * 2);
          ctx.fill();
        } else if (v.kind === 'garbageUp') {
          ctx.fillStyle = '#FF5C6C';
          ctx.strokeStyle = '#472D1C';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(v.x, v.y, 11, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#FFF';
          ctx.font = '900 10px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('404', v.x, v.y + 4);
        } else if (v.kind === 'memeLaughWave') {
          // 奶娃多消梗特效：金色狂笑冲击圈 + 满屏“哈哈哈哈哈”弹跳字！
          ctx.strokeStyle = '#FFD43B';
          ctx.lineWidth = 8 * r;
          ctx.beginPath();
          ctx.arc(v.x, v.y, v.r * (1.15 - r * 0.85), 0, Math.PI * 2);
          ctx.stroke();
          ctx.font = '900 20px "PingFang SC", sans-serif';
          ctx.textAlign = 'center';
          ctx.lineWidth = 4;
          ctx.strokeStyle = '#3B2010';
          ctx.strokeText(v.text, v.x, v.y - (1 - r) * 28);
          ctx.fillStyle = '#FFE46B';
          ctx.fillText(v.text, v.x, v.y - (1 - r) * 28);
        } else if (v.kind === 'memeOrangeComet') {
          // Doro 多消梗特效：燃烧拖尾哦润吉流星！
          const p = 1 - r;
          const cx = v.sx + (v.tx - v.sx) * p;
          const cy = v.sy + (v.ty - v.sy) * p;
          ctx.strokeStyle = '#FF6B9D';
          ctx.lineWidth = 6 * r;
          ctx.beginPath();
          ctx.moveTo(cx - (v.tx - v.sx) * 0.18, cy - (v.ty - v.sy) * 0.18);
          ctx.lineTo(cx, cy);
          ctx.stroke();
          ctx.fillStyle = '#FF922B'; ctx.strokeStyle = '#472D1C'; ctx.lineWidth = 2.5;
          ctx.beginPath(); ctx.arc(cx, cy, 15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#51CF66';
          ctx.beginPath(); ctx.ellipse(cx + 4, cy - 13, 6, 3, -0.4, 0, Math.PI * 2); ctx.fill();
        } else if (v.kind === 'memeBoxingSmash') {
          // 咕嘎多消梗特效：左右双大红拳套猛砸中心爆火花！
          const p = Math.min(1, (1 - r) * 1.8);
          const off = (1 - p) * 90 + 18;
          ctx.fillStyle = '#E53935'; ctx.strokeStyle = '#3B2010'; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.arc(v.x - off, v.y, 22, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.beginPath(); ctx.arc(v.x + off, v.y, 22, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.font = '900 18px "PingFang SC", sans-serif'; ctx.textAlign = 'center';
          ctx.strokeText('🥊 咕咕嘎嘎重拳!!', v.x, v.y - 28);
          ctx.fillStyle = '#FFE46B'; ctx.fillText('🥊 咕咕嘎嘎重拳!!', v.x, v.y - 28);
        } else if (v.kind === 'memeRiceTsunami') {
          // 大肥鱼多消梗特效：蓝色巨浪席卷 + 发光大碗白米饭！
          const p = 1 - r;
          ctx.fillStyle = 'rgba(59, 130, 246, 0.35)';
          ctx.fillRect(0, v.y - 36 * (1 - p * 0.4), w, 72);
          ctx.strokeStyle = '#93C5FD'; ctx.lineWidth = 5 * r;
          ctx.beginPath(); ctx.arc(v.x, v.y, 30 + p * 120, 0, Math.PI * 2); ctx.stroke();
          ctx.font = '900 18px "PingFang SC", sans-serif'; ctx.textAlign = 'center';
          ctx.lineWidth = 4; ctx.strokeStyle = '#1E3A8A';
          ctx.strokeText('🍚 理直气壮·巨浪白饭!!', v.x, v.y - 16 * p);
          ctx.fillStyle = '#E0F2FE'; ctx.fillText('🍚 理直气壮·巨浪白饭!!', v.x, v.y - 16 * p);
        } else if (v.kind === 'ultNaiwaParty') {
          // 奶娃专属大招动画：三层金黄洗脑声波 + 满屏弹跳“哈哈哈哈 / 一体成型 / 奶家人!”
          const p = 1 - r;
          ctx.fillStyle = `rgba(255, 224, 102, ${0.24 * r})`;
          ctx.fillRect(0, 0, w, h);
          for (let ring = 0; ring < 3; ring++) {
            const prog = Math.max(0, Math.min(1, p * 1.4 - ring * 0.22));
            if (prog <= 0) continue;
            ctx.strokeStyle = ring === 1 ? '#FFF' : '#FFD43B';
            ctx.lineWidth = (9 - ring * 2) * (1 - prog * 0.6);
            ctx.beginPath();
            ctx.arc(v.x, v.y, 18 + prog * 210, 0, Math.PI * 2);
            ctx.stroke();
          }
          ctx.font = '900 15px "PingFang SC", sans-serif';
          ctx.textAlign = 'center';
          ctx.lineWidth = 3.5;
          ctx.strokeStyle = '#3B2010';
          (v.words || []).forEach(wd => {
            const dist = wd.dist + p * 85;
            const wx = v.x + Math.cos(wd.angle + p * 0.8) * dist;
            const wy = v.y + Math.sin(wd.angle + p * 0.8) * dist * 0.62;
            ctx.strokeText(wd.text, wx, wy);
            ctx.fillStyle = '#FFE46B';
            ctx.fillText(wd.text, wx, wy);
          });
        } else if (v.kind === 'ultDoroLaw') {
          // Doro 专属大招动画：粉金天使翼光 + 逆进化菱形霓虹 + 律师函/欧润吉光弹
          const p = 1 - r;
          ctx.fillStyle = `rgba(255, 126, 182, ${0.22 * r})`;
          ctx.fillRect(0, 0, w, h);
          // 粉金圣光双翼
          ctx.save();
          ctx.translate(v.x, v.y);
          ctx.strokeStyle = '#FFE066';
          ctx.fillStyle = `rgba(255, 198, 226, ${0.58 * r})`;
          ctx.lineWidth = 3;
          [-1, 1].forEach(dir => {
            ctx.beginPath();
            ctx.moveTo(0, 8);
            ctx.quadraticCurveTo(dir * (70 + p * 60), -52, dir * (120 + p * 75), -18);
            ctx.quadraticCurveTo(dir * (78 + p * 45), 22, 0, 26);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          });
          ctx.restore();
          // 飞舞的“律师函”与“欧润吉”霓虹贴片
          ctx.font = '900 13px "PingFang SC", sans-serif';
          ctx.textAlign = 'center';
          ['🍊 欧润吉!!', '📜 律师函警告', '✨ 万物Doro化', '🍊 买橘子去吧'].forEach((label, idx) => {
            const lx = w * (0.18 + idx * 0.21);
            const ly = h * (0.28 + (idx % 2) * 0.26) - p * 30;
            ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
            ctx.strokeStyle = '#FF6B9D';
            ctx.lineWidth = 2;
            ctx.fillRect(lx - 42, ly - 13, 84, 20);
            ctx.strokeRect(lx - 42, ly - 13, 84, 20);
            ctx.fillStyle = '#B81D52';
            ctx.fillText(label, lx, ly + 2);
          });
        } else if (v.kind === 'ultGugaOra') {
          // 咕嘎专属大招动画：10 连发大红拳套百裂欧拉 + 漫天金黄脆薯条雨
          const p = 1 - r;
          ctx.fillStyle = `rgba(255, 92, 108, ${0.20 * r})`;
          ctx.fillRect(0, 0, w, h);
          (v.fists || []).forEach(f => {
            const fp = Math.max(0, Math.min(1, (p - f.delay) * 2.4));
            if (fp <= 0 || fp >= 1) return;
            const fx = f.side < 0 ? (-20 + fp * (w * 0.56)) : (w + 20 - fp * (w * 0.56));
            ctx.save();
            ctx.translate(fx, f.ty);
            ctx.fillStyle = '#E53935';
            ctx.strokeStyle = '#3B2010';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(0, 0, 21, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#FFE46B';
            ctx.fillRect(-10, 12, 20, 7);
            ctx.strokeRect(-10, 12, 20, 7);
            ctx.restore();
          });
          // 漫天金黄炸薯条雨
          (v.fries || []).forEach(fr => {
            const x = fr.rx * w + Math.sin(p * 8 + fr.phase) * 14;
            const y = ((p * 1.4 + fr.phase * 0.12) % 1) * (h - 38);
            ctx.save();
            ctx.translate(x, y);
            ctx.rotate(fr.rot + p * 5);
            ctx.fillStyle = '#FFD43B';
            ctx.strokeStyle = '#9C5E14';
            ctx.lineWidth = 1.6;
            ctx.fillRect(-3, -11, 6, 22);
            ctx.strokeRect(-3, -11, 6, 22);
            ctx.restore();
          });
        } else if (v.kind === 'ultFatfishBusy') {
          // 大肥鱼专属大招动画：赛博冰蓝冻结滤镜 + DeepSeek 风格「服务器繁忙」旋转弹窗 + Token 洪流
          const p = 1 - r;
          ctx.fillStyle = `rgba(37, 99, 235, ${0.26 * r})`;
          ctx.fillRect(0, 0, w, h);
          // 漂浮 Token / 白饭蓝光粒子
          ctx.font = '900 12px monospace';
          ctx.textAlign = 'center';
          (v.tokens || []).forEach(tk => {
            const tx = tk.rx * w;
            const ty = (tk.ry * h + p * 48) % (h - 34);
            ctx.fillStyle = '#BAE6FD';
            ctx.fillText(tk.txt, tx, ty);
          });
          // 中央全息「服务器繁忙，请稍后再试」弹窗 + 旋转加载圈
          const bx = w * 0.5;
          const by = h * 0.40;
          ctx.fillStyle = 'rgba(15, 28, 62, 0.88)';
          ctx.strokeStyle = '#60A5FA';
          ctx.lineWidth = 2.6;
          ctx.fillRect(bx - 122, by - 36, 244, 72);
          ctx.strokeRect(bx - 122, by - 36, 244, 72);
          // 旋转 loading 弧线
          ctx.save();
          ctx.translate(bx - 88, by);
          ctx.rotate(p * Math.PI * 6);
          ctx.strokeStyle = '#38BDF8';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(0, 0, 14, 0, Math.PI * 1.45);
          ctx.stroke();
          ctx.restore();
          ctx.textAlign = 'left';
          ctx.fillStyle = '#E0F2FE';
          ctx.font = '900 14px "PingFang SC", sans-serif';
          ctx.fillText('服务器繁忙，请稍后再试', bx - 64, by - 4);
          ctx.fillStyle = '#93C5FD';
          ctx.font = '800 11px "PingFang SC", sans-serif';
          ctx.fillText(`🍚 狂炫白饭 · 敌军冻结 & 清障×${v.cleared}`, bx - 64, by + 18);
        } else if (v.kind === 'ssrChargeReady') {
          // SSR 蓄满瞬间：城墙全宽爆发专属唤醒光波！
          const p = 1 - r;
          const wallY = this.getWallY();
          ctx.fillStyle = `rgba(255, 228, 107, ${0.30 * r})`;
          ctx.fillRect(0, wallY - 12 - p * 45, w, 24 + p * 60);
          ctx.strokeStyle = v.color || '#FFE46B';
          ctx.lineWidth = 5 * r;
          ctx.beginPath();
          ctx.arc(w * 0.5, wallY, 20 + p * Math.max(w, h) * 0.72, Math.PI, 0);
          ctx.stroke();

        } else if (v.kind === 'ssrFullscreen') {
          // ===== 五主角 SSR 全屏终极毁灭大招画布特效！ =====
          const p = 1 - r;
          if (v.heroId === 'naiwa') {
            const g = ctx.createRadialGradient(w * 0.5, h * 0.45, 10, w * 0.5, h * 0.45, Math.max(w, h) * 0.85);
            g.addColorStop(0, `rgba(255, 243, 161, ${0.58 * r})`);
            g.addColorStop(0.55, `rgba(255, 196, 36, ${0.30 * r})`);
            g.addColorStop(1, 'rgba(255, 146, 43, 0)');
            ctx.fillStyle = g;
            ctx.fillRect(0, 0, w, h);
            for (let k = 0; k < 5; k++) {
              const rp = Math.max(0, p * 1.4 - k * 0.16);
              if (rp <= 0 || rp > 1) continue;
              ctx.strokeStyle = k % 2 === 0 ? '#FFE46B' : '#FFF9DB';
              ctx.lineWidth = (7 - k) * (1 - rp * 0.65);
              ctx.beginPath();
              ctx.arc(w * 0.5, h * 0.46, 18 + rp * Math.max(w, h) * 0.72, 0, Math.PI * 2);
              ctx.stroke();
            }
            (v.words || []).forEach(wd => {
              const wp = Math.max(0, (p - wd.delay) * 1.45);
              if (wp <= 0 || wp > 1) return;
              ctx.save();
              ctx.translate(wd.rx * w, wd.ry * h - wp * 22);
              ctx.rotate(wd.rot + Math.sin(wp * 14) * 0.12);
              const sc = wp < 0.25 ? (0.4 + wp * 3.4) : (1.25 - wp * 0.2);
              ctx.scale(sc, sc);
              ctx.font = '900 16px "PingFang SC", sans-serif';
              ctx.textAlign = 'center';
              ctx.lineWidth = 4;
              ctx.strokeStyle = '#3B2010';
              ctx.strokeText(wd.text, 0, 0);
              ctx.fillStyle = '#FFE46B';
              ctx.fillText(wd.text, 0, 0);
              ctx.restore();
            });

          } else if (v.heroId === 'doro') {
            const g = ctx.createLinearGradient(0, 0, 0, h);
            g.addColorStop(0, `rgba(255, 133, 179, ${0.46 * r})`);
            g.addColorStop(0.5, `rgba(255, 224, 102, ${0.26 * r})`);
            g.addColorStop(1, 'rgba(255, 146, 43, 0)');
            ctx.fillStyle = g;
            ctx.fillRect(0, 0, w, h);
            for (let b = 0; b < 5; b++) {
              const bx = (b + 0.5) * (w / 5);
              ctx.fillStyle = `rgba(255, 245, 210, ${0.22 * r})`;
              ctx.fillRect(bx - 16, 0, 32, h);
            }
            (v.meteors || []).forEach(mt => {
              const mp = Math.max(0, (p - mt.delay) * 1.65);
              if (mp <= 0) return;
              const drop = Math.min(1, mp * 1.35);
              const mx = mt.rx * w - (1 - drop) * 44;
              const my = mt.ry * h - (1 - drop) * 140;
              ctx.save();
              ctx.translate(mx, my);
              ctx.rotate(mp * 9);
              ctx.fillStyle = '#FF922B';
              ctx.strokeStyle = '#3B2010';
              ctx.lineWidth = 2.6;
              ctx.beginPath();
              ctx.arc(0, 0, mt.r * (0.7 + drop * 0.35), 0, Math.PI * 2);
              ctx.fill(); ctx.stroke();
              ctx.fillStyle = '#51CF66';
              ctx.beginPath();
              ctx.ellipse(mt.r * 0.32, -mt.r * 0.85, mt.r * 0.42, mt.r * 0.2, -0.4, 0, Math.PI * 2);
              ctx.fill();
              ctx.restore();
              if (drop >= 0.95 && mp < 1.35) {
                ctx.strokeStyle = `rgba(255, 228, 107, ${(1.35 - mp) * 2.2})`;
                ctx.lineWidth = 3;
                ctx.beginPath();
                ctx.arc(mt.rx * w, mt.ry * h, mt.r * (1.2 + (mp - 0.7) * 1.8), 0, Math.PI * 2);
                ctx.stroke();
              }
            });
            ctx.save();
            ctx.translate(w * 0.5, h * 0.42);
            ctx.rotate(-0.12);
            ctx.strokeStyle = `rgba(255, 64, 129, ${0.9 * r})`;
            ctx.fillStyle = `rgba(255, 245, 248, ${0.86 * r})`;
            ctx.lineWidth = 4;
            ctx.fillRect(-94, -22, 188, 44);
            ctx.strokeRect(-94, -22, 188, 44);
            ctx.font = '900 18px "PingFang SC", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillStyle = '#D6336C';
            ctx.fillText('📜 全屏欧润吉律师函', 0, 7);
            ctx.restore();

          } else if (v.heroId === 'guga') {
            ctx.fillStyle = `rgba(229, 57, 53, ${0.28 * r})`;
            ctx.fillRect(0, 0, w, h);
            (v.fries || []).forEach(fr => {
              const fx = fr.rx * w + Math.sin(p * 12 + fr.phase) * 16;
              const fy = ((fr.phase * 48 + p * h * 1.45) % (h + 24)) - 12;
              ctx.save();
              ctx.translate(fx, fy);
              ctx.rotate(p * 8 + fr.phase);
              ctx.fillStyle = '#FFD43B';
              ctx.strokeStyle = '#7C2D12';
              ctx.lineWidth = 1.4;
              ctx.fillRect(-3, -10, 6, 20);
              ctx.strokeRect(-3, -10, 6, 20);
              ctx.restore();
            });
            (v.fists || []).forEach(ft => {
              const fp = Math.max(0, (p - ft.delay) * 2.4);
              if (fp <= 0 || fp > 1.2) return;
              const reach = Math.sin(Math.min(1, fp) * Math.PI);
              const fx = ft.side < 0 ? (-18 + reach * (w * 0.56)) : (w + 18 - reach * (w * 0.56));
              const fy = ft.ry * h;
              ctx.save();
              ctx.translate(fx, fy);
              ctx.fillStyle = 'rgba(255, 196, 40, 0.72)';
              ctx.beginPath();
              ctx.arc(0, 0, ft.size * 1.25, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillStyle = '#E53935';
              ctx.strokeStyle = '#3B2010';
              ctx.lineWidth = 2.6;
              ctx.beginPath();
              ctx.arc(0, 0, ft.size, 0, Math.PI * 2);
              ctx.fill(); ctx.stroke();
              ctx.restore();
            });

          } else if (v.heroId === 'fatfish') {
            ctx.fillStyle = `rgba(14, 42, 92, ${0.46 * r})`;
            ctx.fillRect(0, 0, w, h);
            const waveX = -w * 0.2 + p * w * 1.45;
            const wg = ctx.createLinearGradient(waveX - 95, 0, waveX + 45, 0);
            wg.addColorStop(0, 'rgba(56, 189, 248, 0)');
            wg.addColorStop(0.55, `rgba(56, 189, 248, ${0.65 * r})`);
            wg.addColorStop(0.85, `rgba(224, 242, 254, ${0.85 * r})`);
            wg.addColorStop(1, 'rgba(255, 255, 255, 0)');
            ctx.fillStyle = wg;
            ctx.fillRect(waveX - 95, 0, 140, h);
            ctx.font = '900 14px "PingFang SC", sans-serif';
            ctx.textAlign = 'center';
            (v.tokens || []).forEach(tk => {
              ctx.fillStyle = tk.txt === '🍚' ? '#FFFFFF' : '#7DD3FC';
              ctx.fillText(tk.txt, tk.rx * w, ((tk.ry * h + p * 75) % h));
            });
            ctx.save();
            ctx.translate(w * 0.5, h * 0.42);
            ctx.rotate(p * Math.PI * 8);
            ctx.strokeStyle = '#38BDF8';
            ctx.lineWidth = 6;
            ctx.beginPath();
            ctx.arc(0, 0, 42, 0, Math.PI * 1.45);
            ctx.stroke();
            ctx.restore();
            ctx.fillStyle = '#E0F2FE';
            ctx.font = '900 17px "PingFang SC", sans-serif';
            ctx.textAlign = 'center';
            ctx.lineWidth = 3.5;
            ctx.strokeStyle = '#0F172A';
            ctx.strokeText(`⏳ 服务器繁忙 · 深度停机 (清障×${v.cleared || 0})`, w * 0.5, h * 0.42 + 64);
            ctx.fillText(`⏳ 服务器繁忙 · 深度停机 (清障×${v.cleared || 0})`, w * 0.5, h * 0.42 + 64);

          } else if (v.heroId === 'doroguga') {
            const g = ctx.createRadialGradient(w * 0.5, h * 0.44, 12, w * 0.5, h * 0.44, Math.max(w, h) * 0.85);
            g.addColorStop(0, `rgba(255, 228, 107, ${0.52 * r})`);
            g.addColorStop(0.45, `rgba(255, 92, 141, ${0.34 * r})`);
            g.addColorStop(1, 'rgba(255, 146, 43, 0)');
            ctx.fillStyle = g;
            ctx.fillRect(0, 0, w, h);
            for (let k = 0; k < 3; k++) {
              const rp = Math.max(0, p * 1.35 - k * 0.22);
              if (rp <= 0 || rp > 1) continue;
              ctx.strokeStyle = k % 2 === 0 ? '#FF5C8D' : '#FFE46B';
              ctx.lineWidth = 6 * (1 - rp * 0.6);
              ctx.beginPath();
              ctx.arc(w * 0.5, h * 0.44, 16 + rp * Math.max(w, h) * 0.72, 0, Math.PI * 2);
              ctx.stroke();
            }
            (v.meteors || []).forEach(mt => {
              const mp = Math.max(0, (p - mt.delay) * 1.65);
              if (mp <= 0) return;
              const drop = Math.min(1, mp * 1.35);
              const mx = mt.rx * w - (1 - drop) * 36;
              const my = mt.ry * h - (1 - drop) * 120;
              ctx.save();
              ctx.translate(mx, my);
              ctx.rotate(mp * 9);
              ctx.fillStyle = '#FF922B';
              ctx.strokeStyle = '#3B2010';
              ctx.lineWidth = 2.4;
              ctx.beginPath();
              ctx.arc(0, 0, mt.r * 0.9, 0, Math.PI * 2);
              ctx.fill(); ctx.stroke();
              ctx.restore();
            });
            (v.fists || []).forEach(ft => {
              const fp = Math.max(0, (p - ft.delay) * 2.2);
              if (fp <= 0 || fp > 1.2) return;
              const reach = Math.sin(Math.min(1, fp) * Math.PI);
              const fx = ft.side < 0 ? (-16 + reach * (w * 0.54)) : (w + 16 - reach * (w * 0.54));
              ctx.save();
              ctx.translate(fx, ft.ry * h);
              ctx.fillStyle = '#E53935';
              ctx.strokeStyle = '#3B2010';
              ctx.lineWidth = 2.4;
              ctx.beginPath();
              ctx.arc(0, 0, ft.size, 0, Math.PI * 2);
              ctx.fill(); ctx.stroke();
              ctx.restore();
            });
            ctx.font = '900 18px "PingFang SC", sans-serif';
            ctx.textAlign = 'center';
            ctx.lineWidth = 4;
            ctx.strokeStyle = '#3B2010';
            ctx.strokeText('💞 咕嘎×Doro · 天下第一好超新星！', w * 0.5, h * 0.44 + 8);
            ctx.fillStyle = '#FFE46B';
            ctx.fillText('💞 咕嘎×Doro · 天下第一好超新星！', w * 0.5, h * 0.44 + 8);
          }

        } else if (v.kind === 'banner') {
          ctx.fillStyle = 'rgba(52, 31, 18, 0.88)';
          ctx.fillRect(0, h * 0.36 - 20, w, 40);
          ctx.strokeStyle = v.color;
          ctx.lineWidth = 2.5;
          ctx.strokeRect(2, h * 0.36 - 18, w - 4, 36);
          ctx.font = '900 17px "PingFang SC", "Microsoft YaHei", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillStyle = '#FFF';
          ctx.fillText(v.text, w / 2, h * 0.36 + 6);
        }
        ctx.restore();
      }

      // 6. 伤害飘字
      for (const f of this.floatNums) {
        const a = Math.min(1, (f.life / f.maxLife) * 1.6);
        ctx.save();
        ctx.globalAlpha = a;
        ctx.font = '900 13px "PingFang SC", sans-serif';
        ctx.textAlign = 'center';
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#3B2010';
        ctx.strokeText(f.text, f.x, f.y);
        ctx.fillStyle = f.color;
        ctx.fillText(f.text, f.x, f.y);
        ctx.restore();
      }

      // SSR 卡蓄满 100% 时：城墙顶端绽放该主角专属满蓄能量光带与漂浮梗粒子！
      if (this.ssrReady && this.mainHero) {
        const wallY = this.getWallY();
        const hid = this.mainHero.id;
        const glowMap = {
          naiwa:    ['rgba(255, 224, 102, 0.72)', '⚡', '🤣'],
          doro:     ['rgba(255, 133, 179, 0.72)', '🍊', '🌸'],
          guga:     ['rgba(255, 77, 109, 0.76)',  '🥊', '🔥'],
          fatfish:  ['rgba(56, 189, 248, 0.74)',  '⏳', '🫧'],
          doroguga: ['rgba(255, 92, 141, 0.76)',  '💞', '🍊']
        };
        const [col, ic1, ic2] = glowMap[hid] || glowMap.naiwa;
        const pulse = 0.55 + 0.45 * Math.sin(this.time * 7);
        ctx.save();
        const auraG = ctx.createLinearGradient(0, wallY - 26, 0, wallY + 4);
        auraG.addColorStop(0, 'rgba(255,255,255,0)');
        auraG.addColorStop(1, col);
        ctx.globalAlpha = 0.65 * pulse;
        ctx.fillStyle = auraG;
        ctx.fillRect(0, wallY - 26, w, 30);
        ctx.globalAlpha = 0.92;
        ctx.font = '14px sans-serif';
        ctx.textAlign = 'center';
        for (let k = 0; k < 5; k++) {
          const sx = ((k + 0.5) / 5) * w + Math.sin(this.time * 3 + k * 1.4) * 12;
          const sy = wallY - 4 - ((this.time * 24 + k * 11) % 24);
          ctx.fillText(k % 2 === 0 ? ic1 : ic2, sx, sy);
        }
        ctx.restore();
      }

      if (this.buffTimers.jingshen > 0) {
        ctx.strokeStyle = `rgba(255, 107, 157, ${0.5 + 0.4 * Math.sin(this.time * 12)})`;
        ctx.lineWidth = 5;
        ctx.strokeRect(2, 2, w - 4, h - 4);
      }

      ctx.restore();
    }
  }

  G.BattleEngine = BattleEngine;
})(window);
