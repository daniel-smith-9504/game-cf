/*:
 * @target MZ
 * @plugindesc 常識改変選択シーンプラグイン
 * @author yumidora
 *
 * @help YMDR_KaihenSelectScene.js
 *
 * このプラグインは常識改変選択専用のシーンを提供する。
 * 夜終了後に自動的に開かれ、常識改変の取得を行う。
 *
 * 構成:
 *  - ヘッダウィンドウ (改変PT・本日残り回数)
 *  - スキルツリーウィンドウ (メイン選択)
 *  - ヘルプウィンドウ (選択中の改変の説明)
 *  - 確認ウィンドウ (取得/終了の確認ダイアログ)
 *
 */

(() => {
  'use strict';

  // --------------------------------------------------
  // Dependency check
  // --------------------------------------------------
  if (!window.LifeSim || !LifeSim.flags.coreReady) {
    throw new Error("LifeSim_Core is required for LifeSim_KaihenSelectScene");
  }

  const KaihenManager = LifeSim.require("KaihenManager");
  const Stats = LifeSim.require("Stats");
  const ACTIONS_DATA_PATH = "dataEx/LifeSimActions.json";
  const EVENTS_DATA_PATH = "dataEx/LifeSimEvents.json";

  function toKaihenIdList(value) {
    if (!value) return [];
    if (typeof value === "string") return [value];
    if (Array.isArray(value)) {
      return value.filter(item => typeof item === "string" && item.length > 0);
    }
    return [];
  }

  function toNumberOrZero(value) {
    const n = Number(value);
    return Number.isFinite(n) ? n : 0;
  }

  function colorizeSignedNumberText(value) {
    const number = toNumberOrZero(value);
    const signedText = number > 0 ? `+${number}` : `${number}`;
    if (number > 0) {
      return `\\C[27]${signedText}\\C[0]`;
    }
    if (number < 0) {
      return `\\C[18]${signedText}\\C[0]`;
    }
    return signedText;
  }

  function colorizeSignedNumbersInText(text) {
    return String(text || "").replace(/([+-]\d+(?:\.\d+)?)/g, (match) => {
      const number = Number(match);
      if (!Number.isFinite(number)) return match;
      return colorizeSignedNumberText(number);
    });
  }

  function createRewardSummary() {
    return {
      kaihenPt: 0,
      favorability: 0,
      staminaCost: 0,
      conditionalKaihenPt: 0,
      conditionalFavorability: 0,
      conditionalStaminaCost: 0,
      notes: [],
      conditionLabels: [],
    };
  }

  function addConditionLabel(target, label) {
    if (!target || typeof label !== "string" || label.length === 0) return;
    if (!target.conditionLabels.includes(label)) {
      target.conditionLabels.push(label);
    }
  }

  function addSummary(target, source, conditional, label) {
    if (!target || !source) return;
    if (conditional) {
      target.conditionalKaihenPt += source.kaihenPt || 0;
      target.conditionalFavorability += source.favorability || 0;
      target.conditionalStaminaCost += source.staminaCost || 0;
    } else {
      target.kaihenPt += source.kaihenPt || 0;
      target.favorability += source.favorability || 0;
      target.staminaCost += source.staminaCost || 0;
    }
    if (Array.isArray(source.conditionLabels)) {
      source.conditionLabels.forEach(sourceLabel => addConditionLabel(target, sourceLabel));
    }
    addConditionLabel(target, label);
  }

  function timingLabelFromEventTiming(timing) {
    switch (timing) {
    case "onWakeUp":
    case "beforeMorning":
    case "betweenMorningNoon":
      return "每日早上";
    case "betweenNoonNight":
      return "每日中午";
    case "afterNight":
    case "beforeSleep":
    case "nowSleep":
      return "每日晚上";
    default:
      return "事件";
    }
  }

  function rewardFromActionLike(definition) {
    const summary = { kaihenPt: 0, favorability: 0, staminaCost: 0 };
    if (!definition || typeof definition !== "object") return summary;

    summary.kaihenPt += toNumberOrZero(definition.kaihenPt);
    summary.favorability += toNumberOrZero(definition.favorability);

    const hasDirectStamina = definition.stamina !== undefined;
    const hasCostStamina = !!(definition.cost
      && typeof definition.cost === "object"
      && definition.cost.stamina !== undefined);
    if (hasDirectStamina) {
      summary.staminaCost += Math.max(0, toNumberOrZero(definition.stamina));
    } else if (hasCostStamina) {
      summary.staminaCost += Math.max(0, toNumberOrZero(definition.cost.stamina));
    }

    if (definition.effects && typeof definition.effects === "object") {
      summary.kaihenPt += toNumberOrZero(definition.effects.kaihenPt);
      summary.favorability += toNumberOrZero(definition.effects.favorability);
    }

    return summary;
  }

  function collectKaihenIdsFromCondition(rule, output) {
    if (!rule || typeof rule !== "object") return;
    if (rule.type === "kaihenUnlocked" && typeof rule.kaihenId === "string") {
      output.add(rule.kaihenId);
      return;
    }
    if (rule.type === "allOf" && Array.isArray(rule.conditions)) {
      rule.conditions.forEach(child => collectKaihenIdsFromCondition(child, output));
    }
  }

  function buildKaihenRewardSummaryMap() {
    const map = {};

    const ensure = (kaihenId) => {
      if (!map[kaihenId]) {
        map[kaihenId] = createRewardSummary();
      }
      return map[kaihenId];
    };

    const actions = LifeSim.utils.loadJsonSync(ACTIONS_DATA_PATH, "LifeSim_KaihenSelectScene");
    Object.entries(actions || {}).forEach(([actionKey, action]) => {
      const actionUnlockKaihen = toKaihenIdList(action && action.unlockKaihen);
      actionUnlockKaihen.forEach(kaihenId => {
        addSummary(ensure(kaihenId), rewardFromActionLike(action), false, "1次行动");
      });

      const subActions = Array.isArray(action && action.subActions) ? action.subActions : [];
      subActions.forEach(subAction => {
        const subUnlockKaihen = toKaihenIdList(subAction && subAction.unlockKaihen);
        subUnlockKaihen.forEach(kaihenId => {
          addSummary(ensure(kaihenId), rewardFromActionLike(subAction), false, "1次行动");
        });

        const subEnhancements = Array.isArray(subAction && subAction.enhancements)
          ? subAction.enhancements
          : [];
        subEnhancements.forEach(enhancement => {
          const conditionKaihen = toKaihenIdList(enhancement && enhancement.conditionUnlockKaihen);
          conditionKaihen.forEach(kaihenId => {
            addSummary(ensure(kaihenId), rewardFromActionLike(enhancement), false, "1次行动");
          });
          const unlockKaihen = toKaihenIdList(enhancement && enhancement.unlockKaihen);
          unlockKaihen.forEach(kaihenId => {
            addSummary(ensure(kaihenId), rewardFromActionLike(enhancement), false, "1次行动");
          });
        });
      });

      const actionEnhancements = Array.isArray(action && action.enhancements)
        ? action.enhancements
        : [];
      actionEnhancements.forEach(enhancement => {
        const conditionKaihen = toKaihenIdList(enhancement && enhancement.conditionUnlockKaihen);
        conditionKaihen.forEach(kaihenId => {
          addSummary(ensure(kaihenId), rewardFromActionLike(enhancement), false, "1次行动");
        });
      });

      if (actionKey) {
        // action 自体に報酬定義があるケースを conditionUnlockKaihen 側でも拾えるようにしておく
      }
    });

    const events = LifeSim.utils.loadJsonSync(EVENTS_DATA_PATH, "LifeSim_KaihenSelectScene");
    Object.values(events || {}).forEach(eventDefinition => {
      const eventTimingLabel = timingLabelFromEventTiming(eventDefinition && eventDefinition.timing);
      const unlockKaihenSet = new Set();
      collectKaihenIdsFromCondition(eventDefinition && eventDefinition.condition, unlockKaihenSet);

      const baseReward = {
        kaihenPt: toNumberOrZero(eventDefinition && (eventDefinition.kaihenPtGain ?? eventDefinition.kaihenPt)),
        favorability: toNumberOrZero(eventDefinition && (eventDefinition.favorabilityGain ?? eventDefinition.favorability)),
      };

      unlockKaihenSet.forEach(kaihenId => {
        addSummary(ensure(kaihenId), baseReward, false, eventTimingLabel);
      });

      const dev = eventDefinition && eventDefinition.developmentEvent;
      if (!dev) return;

      const devReward = {
        kaihenPt: toNumberOrZero(dev.kaihenPtGain ?? dev.kaihenPt),
        favorability: toNumberOrZero(dev.favorabilityGain ?? dev.favorability),
      };

      const devUnlockKaihenSet = new Set();
      collectKaihenIdsFromCondition(dev.condition, devUnlockKaihenSet);
      if (devUnlockKaihenSet.size === 0) {
        unlockKaihenSet.forEach(kaihenId => {
          addSummary(ensure(kaihenId), devReward, false, eventTimingLabel);
        });
      } else {
        devUnlockKaihenSet.forEach(kaihenId => {
          addSummary(ensure(kaihenId), devReward, false, eventTimingLabel);
        });
      }
    });

    return map;
  }

  const KAIHEN_REWARD_SUMMARY_MAP = buildKaihenRewardSummaryMap();

  // ===========================================================
  // Window_KaihenHeader — PT と残り回数を表示
  // ===========================================================
  function Window_KaihenHeader() {
    this.initialize(...arguments);
  }

  Window_KaihenHeader.prototype = Object.create(Window_Base.prototype);
  Window_KaihenHeader.prototype.constructor = Window_KaihenHeader;

  Window_KaihenHeader.prototype.initialize = function(rect) {
    Window_Base.prototype.initialize.call(this, rect);
    this.opacity = 200;
    this.backOpacity = 240;
    this.refresh();
  };

  // 外側ウィンドウ枠を描画しない
  Window_KaihenHeader.prototype._refreshFrame = function() {
  };

  Window_KaihenHeader.prototype.refresh = function() {
    this.contents.clear();

    const pt = Stats.get("kaihenPt");
    const remaining = KaihenManager.getRemainingDailyUnlocks();
    const maxDaily  = KaihenManager.getMaxDailyUnlocks();

    const y = 0;
    const lh = this.lineHeight();

    // タイトル
    this.changeTextColor(ColorManager.textColor(27));
    this.drawText("常识改变选择", 0, y, 200);

    // 改変PT
    this.resetTextColor();
    const ptLabel = "改变PT：";
    const ptX = 220;
    this.changeTextColor(ColorManager.textColor(27));
    this.drawText(ptLabel, ptX, y, 100);
    this.resetTextColor();
    this.drawText(`${pt}`, ptX + 100, y, 100);

    // 本日残り
    const remainLabel = "今日剩余：";
    const remX = 440;
    this.changeTextColor(ColorManager.textColor(27));
    this.drawText(remainLabel, remX, y, 120);

    if (remaining === 0) {
      this.changeTextColor(ColorManager.textColor(18)); // 赤
    } else {
      this.resetTextColor();
    }
    this.drawText(`${remaining} / ${maxDaily}`, remX + 120, y, 80);

    this.resetTextColor();
  };

  // ===========================================================
  // Window_KaihenConfirm — 取得確認 / 終了確認
  // ===========================================================
  function Window_KaihenConfirm() {
    this.initialize(...arguments);
  }

  Window_KaihenConfirm.prototype = Object.create(Window_Selectable.prototype);
  Window_KaihenConfirm.prototype.constructor = Window_KaihenConfirm;

  Window_KaihenConfirm.prototype.initialize = function(rect) {
    this._kaihen = null;
    this._isExitConfirm = false;
    Window_Selectable.prototype.initialize.call(this, rect);
    this.opacity = 200;
    this.backOpacity = 240;
    this.openness = 0;
    this.deactivate();
  };

  Window_KaihenConfirm.prototype.setKaihen = function(kaihen) {
    this._kaihen = kaihen;
    this._isExitConfirm = false;
    this.refresh();
    this.select(1); // デフォルトで肯定側を選択
  };

  Window_KaihenConfirm.prototype.setExitConfirm = function() {
    this._kaihen = null;
    this._isExitConfirm = true;
    this.refresh();
    this.select(1); // デフォルトで「終了する」を選択
  };

  Window_KaihenConfirm.prototype.maxItems = function() {
    return 2;
  };

  Window_KaihenConfirm.prototype.maxCols = function() {
    return 2;
  };

  Window_KaihenConfirm.prototype.itemHeight = function() {
    return this.lineHeight();
  };

  // --- 描画 ---

  Window_KaihenConfirm.prototype.drawAllItems = function() {
    this.contents.clear();
    const lh = this.lineHeight();

    if (this._isExitConfirm) {
      this.drawText("要结束选择吗？", 0, 0, this.innerWidth, "center");
    } else if (this._kaihen) {
      this.drawText(
        `「${this._kaihen.name}」要获得吗？`,
        0, 0, this.innerWidth, "center"
      );
      this.changeTextColor(ColorManager.systemColor());
      this.drawText(`消耗：${this._kaihen.cost} Pt`, 0, lh, this.innerWidth, "center");
      this.resetTextColor();
    } else {
      return;
    }

    // 選択肢
    Window_Selectable.prototype.drawAllItems.call(this);
  };

  Window_KaihenConfirm.prototype.drawItem = function(index) {
    const rect = this.itemRect(index);
    let text;
    if (this._isExitConfirm) {
      text = index === 0 ? "取消" : "结束";
    } else {
      text = index === 0 ? "取消" : "获得";
    }
    this.drawText(text, rect.x, rect.y, rect.width, "center");
  };

  Window_KaihenConfirm.prototype.itemRect = function(index) {
    const rect = Window_Selectable.prototype.itemRect.call(this, index);
    const lh = this.lineHeight();
    // 情報テキスト分（2行）下にずらす
    rect.y += lh * 2;
    return rect;
  };

  Window_KaihenConfirm.prototype.isCurrentItemEnabled = function() {
    return true;
  };

  Window_KaihenConfirm.prototype.isOkEnabled = function() {
    return true;
  };

  Window_KaihenConfirm.prototype.isCancelEnabled = function() {
    return true;
  };

  // --- 入力 ---

  Window_KaihenConfirm.prototype.processHandling = function() {
    if (!this.isOpenAndActive()) return false;
    if (this.isOkEnabled() && this.isOkTriggered()) return this.processOk();
    if (this.isCancelEnabled() && this.isCancelTriggered()) return this.processCancel();
    return false;
  };

  Window_KaihenConfirm.prototype.cursorRight = function(wrap) {
    const idx = this.index();
    if (idx < this.maxItems() - 1) this.select(idx + 1);
    else if (wrap) this.select(0);
  };

  Window_KaihenConfirm.prototype.cursorLeft = function(wrap) {
    const idx = this.index();
    if (idx > 0) this.select(idx - 1);
    else if (wrap) this.select(this.maxItems() - 1);
  };

  Window_KaihenConfirm.prototype.processOk = function() {
    if (!this.isCurrentItemEnabled()) {
      this.playBuzzerSound();
      return;
    }
    this.playOkSound();
    this.updateInputData();
    this.deactivate();

    if (this._isExitConfirm) {
      this.callHandler(this.index() === 1 ? "exit" : "no");
    } else {
      this.callHandler(this.index() === 1 ? "yes" : "no");
    }
  };

  Window_KaihenConfirm.prototype.processCancel = function() {
    this.playOkSound();
    this.updateInputData();
    this.deactivate();
    this.callHandler("cancel");
  };

  // ===========================================================
  // Scene_KaihenSelect
  // ===========================================================
  function Scene_KaihenSelect() {
    this.initialize(...arguments);
  }

  Scene_KaihenSelect.prototype = Object.create(Scene_MenuBase.prototype);
  Scene_KaihenSelect.prototype.constructor = Scene_KaihenSelect;

  Scene_KaihenSelect.prototype.initialize = function() {
    Scene_MenuBase.prototype.initialize.call(this);
    this._selectedKaihenId = null;
    this._skipExitConfirm = !!($gameTemp && $gameTemp._lifeSimKaihenSkipExitConfirm);
    this._acquireParticles = [];
    this._acquireParticleLayer = null;
    this._acquireParticleBitmapPink = null;
    this._acquireParticleBitmapWhite = null;
    if ($gameTemp) {
      $gameTemp._lifeSimKaihenSkipExitConfirm = false;
    }
  };

  Scene_KaihenSelect.prototype.createBackground = function() {
    Scene_MenuBase.prototype.createBackground.call(this);
  };

  // MOG_MenuParticles の演出は常識改変画面では無効化する
  Scene_KaihenSelect.prototype.skip_particles = function() {
    return true;
  };

  // ---- create -------------------------------------------------

  Scene_KaihenSelect.prototype.create = function() {
    Scene_MenuBase.prototype.create.call(this);
    this._createHeaderWindow();
    this._createTreeWindow();
    this._createHelpWindow();
    this._createConfirmWindow();
    this._createAcquireParticleLayer();
  };

  Scene_KaihenSelect.prototype.start = function() {
    Scene_MenuBase.prototype.start.call(this);
    this._treeWindow.refresh();
    this._treeWindow.select(0);
    this._treeWindow.activate();

    // チュートリアル矢印表示処理
    const arrowConfig = this._getTutorialArrowConfig();
    if (arrowConfig && arrowConfig.showKaihenSelectScreen && arrowConfig.kaihenId) {
      this._createTutorialArrow();
      this._updateTutorialArrowPosition();
    }
  };

  // ---- Header ------------------------------------------------

  Scene_KaihenSelect.prototype._createHeaderWindow = function() {
    const rect = this._headerRect();
    this._headerWindow = new Window_KaihenHeader(rect);
    this.addWindow(this._headerWindow);
  };

  Scene_KaihenSelect.prototype._headerRect = function() {
    const h = this.calcWindowHeight(1, false);
    const y = this._topWindowOffset();
    return new Rectangle(0, y, Graphics.boxWidth, h);
  };

  // ---- Tree --------------------------------------------------

  Scene_KaihenSelect.prototype._createTreeWindow = function() {
    const rect = this._treeRect();
    this._treeWindow = new Window_LifeSimKaihenSelect(rect);
    this._treeWindow.opacity = 200;
    this._treeWindow.backOpacity = 240;
    this._treeWindow.setHandler("ok",     this._onTreeOk.bind(this));
    this._treeWindow.setHandler("cancel", this._onTreeCancel.bind(this));

    // 選択変更時にヘルプを更新
    const origSelect = this._treeWindow.select.bind(this._treeWindow);
    this._treeWindow.select = (index) => {
      origSelect(index);
      if (this._helpWindow) this._refreshHelp();
    };

    this.addWindow(this._treeWindow);
  };

  Scene_KaihenSelect.prototype._treeRect = function() {
    const headerH = this.calcWindowHeight(1, false);
    const helpH   = this.calcWindowHeight(3, false);
    const y = this._topWindowOffset() + headerH;
    const h = Graphics.boxHeight - y - helpH;
    return new Rectangle(0, y, Graphics.boxWidth, h);
  };

  Scene_KaihenSelect.prototype._topWindowOffset = function() {
    if (this._cancelButton) {
      return Math.floor(this._cancelButton.y + this._cancelButton.height + 8);
    }
    if (this.buttonAreaBottom) {
      return this.buttonAreaBottom();
    }
    return 0;
  };

  // ---- Help --------------------------------------------------

  Scene_KaihenSelect.prototype._createHelpWindow = function() {
    const rect = this._helpRect();
    this._helpWindow = new Window_Help(rect);
    this._helpWindow.opacity = 200;
    this._helpWindow.backOpacity = 240;
    this.addWindow(this._helpWindow);
    this._refreshHelp();
  };

  Scene_KaihenSelect.prototype._helpRect = function() {
    const h = this.calcWindowHeight(3, false);
    const y = Graphics.boxHeight - h;
    return new Rectangle(0, y, Graphics.boxWidth, h);
  };

  Scene_KaihenSelect.prototype._refreshHelp = function() {
    const kaihenId = this._treeWindow.currentKaihenId();
    if (!kaihenId) {
      this._helpWindow.setText(
        "请选择常识改变。\n按取消结束。"
      );
      return;
    }
    if (KaihenManager.isAlphaLocked(kaihenId)) {
      this._helpWindow.setText("α版无法获得。");
      return;
    }
    if (KaihenManager.isTrialLocked(kaihenId)) {
      this._helpWindow.setText("体验版无法获得。");
      return;
    }
    const k = KaihenManager.get(kaihenId);
    if (k) {
      this._helpWindow.setText(this._buildKaihenHelpText(k));
    } else {
      this._helpWindow.setText("无法读取该常识改变的详情。");
    }
  };

  Scene_KaihenSelect.prototype._buildKaihenHelpText = function(kaihen) {
    const description = String(kaihen.description || "");
    const rewardText = this._buildKaihenRewardSummaryText(kaihen);
    if (!rewardText) return description;
    return `${description}\n${rewardText}`;
  };

  Scene_KaihenSelect.prototype._buildKaihenRewardSummaryText = function(kaihen) {
    const reward = createRewardSummary();
    const aggregated = KAIHEN_REWARD_SUMMARY_MAP[kaihen.id];
    let hideEffectText = false;
    addSummary(reward, aggregated, false);
    addSummary(reward, {
      kaihenPt: aggregated ? aggregated.conditionalKaihenPt : 0,
      favorability: aggregated ? aggregated.conditionalFavorability : 0,
      staminaCost: aggregated ? aggregated.conditionalStaminaCost : 0,
    }, true);

    // 例外ケース向けの手動上書き
    const override = kaihen.uiRewardOverride;
    if (override && typeof override === "object" && !Array.isArray(override)) {
      if (override.kaihenPt !== undefined) reward.kaihenPt = toNumberOrZero(override.kaihenPt);
      if (override.favorability !== undefined) reward.favorability = toNumberOrZero(override.favorability);
      if (override.conditionalKaihenPt !== undefined) {
        reward.conditionalKaihenPt = toNumberOrZero(override.conditionalKaihenPt);
      }
      if (override.conditionalFavorability !== undefined) {
        reward.conditionalFavorability = toNumberOrZero(override.conditionalFavorability);
      }
      if (override.staminaCost !== undefined || override.stamina !== undefined) {
        reward.staminaCost = toNumberOrZero(
          override.staminaCost !== undefined ? override.staminaCost : override.stamina
        );
      }
      if (override.conditionalStaminaCost !== undefined || override.conditionalStamina !== undefined) {
        reward.conditionalStaminaCost = toNumberOrZero(
          override.conditionalStaminaCost !== undefined
            ? override.conditionalStaminaCost
            : override.conditionalStamina
        );
      }
      if (typeof override.note === "string" && override.note.length > 0) {
        reward.notes.push(override.note);
      }
      if (Array.isArray(override.notes)) {
        override.notes.forEach(note => {
          if (typeof note === "string" && note.length > 0) {
            reward.notes.push(note);
          }
        });
      }
      if (typeof override.conditionLabel === "string" && override.conditionLabel.length > 0) {
        reward.conditionLabels = [override.conditionLabel];
      } else if (Array.isArray(override.conditionLabels)) {
        reward.conditionLabels = [];
        override.conditionLabels.forEach(label => addConditionLabel(reward, label));
      }
      hideEffectText = !!override.hideEffectText;
    }

    const noteTextList = reward.notes.map(note => colorizeSignedNumbersInText(note));

    const parts = [];
    if (reward.kaihenPt !== 0) {
      parts.push(`改变Pt ${colorizeSignedNumberText(reward.kaihenPt)}`);
    }
    if (reward.favorability !== 0) {
      parts.push(`好感度 ${colorizeSignedNumberText(reward.favorability)}`);
    }
    if (reward.staminaCost !== 0) {
      parts.push(`体力 ${colorizeSignedNumberText(-reward.staminaCost)}`);
    }

    if (!hideEffectText
      && parts.length === 0
      && reward.conditionalKaihenPt === 0
      && reward.conditionalFavorability === 0
      && reward.conditionalStaminaCost === 0) {
      if (noteTextList.length > 0) {
        return noteTextList.join(" / ");
      }
      return "";
    }

    const conditionText = !hideEffectText && reward.conditionLabels.length > 0
      ? `[${reward.conditionLabels.join(" / ")}] `
      : "";
    let line = "";
    if (hideEffectText) {
      line = conditionText.trimEnd();
    } else {
      line = `${conditionText}${parts.length > 0 ? parts.join(" / ") : "有变化"}`;
    }
    const conditionalParts = [];
    if (reward.conditionalKaihenPt !== 0) {
      conditionalParts.push(`改变Pt ${colorizeSignedNumberText(reward.conditionalKaihenPt)}`);
    }
    if (reward.conditionalFavorability !== 0) {
      conditionalParts.push(`好感度 ${colorizeSignedNumberText(reward.conditionalFavorability)}`);
    }
    if (reward.conditionalStaminaCost !== 0) {
      conditionalParts.push(`体力 ${colorizeSignedNumberText(-reward.conditionalStaminaCost)}`);
    }
    if (!hideEffectText && conditionalParts.length > 0) {
      line += `（有条件：${conditionalParts.join(" / ")})`;
    }
    if (noteTextList.length > 0) {
      line += line.length > 0
        ? ` / ${noteTextList.join(" / ")}`
        : noteTextList.join(" / ");
    }
    return line;
  };

  // ---- Confirm -----------------------------------------------

  Scene_KaihenSelect.prototype._createConfirmWindow = function() {
    const rect = this._confirmRect();
    this._confirmWindow = new Window_KaihenConfirm(rect);
    this._confirmWindow.setHandler("yes",    this._onConfirmYes.bind(this));
    this._confirmWindow.setHandler("no",     this._onConfirmNo.bind(this));
    this._confirmWindow.setHandler("cancel", this._onConfirmNo.bind(this));
    this._confirmWindow.setHandler("exit",   this._onExitYes.bind(this));
    this.addWindow(this._confirmWindow);
  };

  Scene_KaihenSelect.prototype._confirmRect = function() {
    const ww = 420;
    const wh = this.calcWindowHeight(4, true);
    const wx = (Graphics.boxWidth - ww) / 2;
    const wy = (Graphics.boxHeight - wh) / 2;
    return new Rectangle(wx, wy, ww, wh);
  };

  // ===========================================================
  // Handlers
  // ===========================================================

  // --- Tree OK (選択確定) ---
  Scene_KaihenSelect.prototype._onTreeOk = function() {
    const kaihenId = this._treeWindow.currentKaihenId();
    if (!kaihenId) {
      SoundManager.playBuzzer();
      this._treeWindow.activate();
      return;
    }

    const kaihen = KaihenManager.get(kaihenId);
    if (!kaihen || !KaihenManager.canUnlock(kaihenId)) {
      SoundManager.playBuzzer();
      this._treeWindow.activate();
      return;
    }

    // 確認ダイアログを表示
    this._selectedKaihenId = kaihenId;
    this._confirmWindow.setKaihen(kaihen);
    this._confirmWindow.open();
    this._confirmWindow.activate();
    this._treeWindow.deactivate();
  };

  Scene_KaihenSelect.prototype._onTreeCancel = function() {
    if (this._skipExitConfirm) {
      SoundManager.playCancel();
      this.popScene();
      return;
    }

    this._confirmWindow.setExitConfirm();
    this._confirmWindow.open();
    this._confirmWindow.activate();
    this._treeWindow.deactivate();
  };

  // チュートリアル矢印表示機能
  Scene_KaihenSelect.prototype.update = function() {
    Scene_MenuBase.prototype.update.call(this);
    this._updateAcquireParticles();
    if (this._tutorialArrow && this._treeWindow) {
      this._updateTutorialArrowPosition();
    }
  };

  Scene_KaihenSelect.prototype.terminate = function() {
    this._disposeAcquireParticles();
    if (this._tutorialArrow) {
      this.removeChild(this._tutorialArrow);
      this._tutorialArrow = null;
    }
    Scene_MenuBase.prototype.terminate.call(this);
  };

  Scene_KaihenSelect.prototype._createAcquireParticleLayer = function() {
    this._acquireParticleLayer = new Sprite();
    this.addChild(this._acquireParticleLayer);
  };

  Scene_KaihenSelect.prototype._createAcquireParticleBitmap = function(size, color) {
    const bitmap = new Bitmap(size, size);
    const ctx = bitmap.context;
    const c = Math.floor(size / 2);
    const r = Math.max(2, Math.floor(size * 0.46));

    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(c, c, r, 0, Math.PI * 2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    bitmap.baseTexture.update();

    return bitmap;
  };

  Scene_KaihenSelect.prototype._ensureAcquireParticleBitmaps = function() {
    if (!this._acquireParticleBitmapPink) {
      this._acquireParticleBitmapPink = this._createAcquireParticleBitmap(14, "rgba(255, 68, 176, 1)");
    }
    if (!this._acquireParticleBitmapWhite) {
      this._acquireParticleBitmapWhite = this._createAcquireParticleBitmap(10, "rgba(255, 255, 255, 1)");
    }
  };

  Scene_KaihenSelect.prototype._acquireParticleOrigin = function() {
    if (!this._treeWindow) {
      return { x: Graphics.boxWidth / 2, y: Graphics.boxHeight / 2 };
    }

    const index = this._treeWindow.index();
    const rect = this._treeWindow.itemRect(index);
    if (!rect || rect.width <= 0 || rect.height <= 0) {
      return { x: Graphics.boxWidth / 2, y: Graphics.boxHeight / 2 };
    }

    const x = this._treeWindow.x + this._treeWindow.padding + rect.x + rect.width / 2;
    const y = this._treeWindow.y + this._treeWindow.padding + rect.y + rect.height / 2;
    return { x, y };
  };

  Scene_KaihenSelect.prototype._emitAcquireParticles = function() {
    if (!this._acquireParticleLayer) return;

    this._ensureAcquireParticleBitmaps();
    const origin = this._acquireParticleOrigin();
    const count = 28;

    for (let i = 0; i < count; i++) {
      const useWhite = i % 5 === 0;
      const sprite = new Sprite(useWhite ? this._acquireParticleBitmapWhite : this._acquireParticleBitmapPink);
      const angle = Math.random() * Math.PI * 2;
      const speed = 2.2 + Math.random() * 4.2;
      const life = 26 + Math.randomInt(16);
      const scale = 0.45 + Math.random() * 0.9;

      sprite.x = origin.x;
      sprite.y = origin.y;
      sprite.anchor.x = 0.5;
      sprite.anchor.y = 0.5;
      sprite.scale.x = scale;
      sprite.scale.y = scale;
      sprite.opacity = 255;
      sprite.rotation = Math.random() * Math.PI * 2;
      sprite.blendMode = 1;

      this._acquireParticles.push({
        sprite,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 0.8,
        ay: 0.13,
        drag: 0.97,
        rotationSpeed: (Math.random() - 0.5) * 0.24,
        life,
        maxLife: life,
      });
      this._acquireParticleLayer.addChild(sprite);
    }
  };

  Scene_KaihenSelect.prototype._updateAcquireParticles = function() {
    if (!this._acquireParticles || this._acquireParticles.length === 0) return;

    for (let i = this._acquireParticles.length - 1; i >= 0; i--) {
      const p = this._acquireParticles[i];
      p.vx *= p.drag;
      p.vy = p.vy * p.drag + p.ay;
      p.sprite.x += p.vx;
      p.sprite.y += p.vy;
      p.sprite.rotation += p.rotationSpeed;
      p.life -= 1;

      const ratio = Math.max(0, p.life / p.maxLife);
      p.sprite.opacity = Math.floor(255 * ratio);
      p.sprite.scale.x *= 0.992;
      p.sprite.scale.y *= 0.992;

      if (p.life <= 0) {
        if (p.sprite.parent) {
          p.sprite.parent.removeChild(p.sprite);
        }
        p.sprite.destroy();
        this._acquireParticles.splice(i, 1);
      }
    }
  };

  Scene_KaihenSelect.prototype._disposeAcquireParticles = function() {
    if (this._acquireParticles && this._acquireParticles.length > 0) {
      this._acquireParticles.forEach(p => {
        if (p.sprite && p.sprite.parent) {
          p.sprite.parent.removeChild(p.sprite);
        }
        if (p.sprite) {
          p.sprite.destroy();
        }
      });
    }
    this._acquireParticles = [];

    if (this._acquireParticleLayer && this._acquireParticleLayer.parent) {
      this._acquireParticleLayer.parent.removeChild(this._acquireParticleLayer);
    }
    this._acquireParticleLayer = null;

    if (this._acquireParticleBitmapPink) {
      this._acquireParticleBitmapPink.destroy();
      this._acquireParticleBitmapPink = null;
    }
    if (this._acquireParticleBitmapWhite) {
      this._acquireParticleBitmapWhite.destroy();
      this._acquireParticleBitmapWhite = null;
    }
  };

  Scene_KaihenSelect.prototype._getTutorialArrowConfig = function() {
    if (!$gameSystem) return null;
    return $gameSystem._lifeSimTutorialArrowConfig || null;
  };

  Scene_KaihenSelect.prototype._createTutorialArrow = function() {
    if (!window.TutorialArrowSprite) return;
    const arrow = new window.TutorialArrowSprite();
    arrow.setDirection('left');
    this._tutorialArrow = arrow;
    this.addChild(arrow);
  };

  Scene_KaihenSelect.prototype._findKaihenNode = function(kaihenId) {
    if (!this._treeWindow || !this._treeWindow._kaihenNodes) return null;
    for (let i = 0; i < this._treeWindow._kaihenNodes.length; i++) {
      const node = this._treeWindow._kaihenNodes[i];
      if (node.kaihen && node.kaihen.id === String(kaihenId)) {
        return { node, index: i };
      }
    }
    return null;
  };

  Scene_KaihenSelect.prototype._updateTutorialArrowPosition = function() {
    if (!this._tutorialArrow) return;

    const arrowConfig = this._getTutorialArrowConfig();
    if (!arrowConfig || !arrowConfig.kaihenId) return;

    const hit = this._findKaihenNode(arrowConfig.kaihenId);
    if (!hit) return;

    // itemRect はスクロール反映済みの「ウィンドウ内座標」を返す
    const rect = this._treeWindow.itemRect(hit.index);
    const viewW = this._treeWindow.innerWidth;
    const viewH = this._treeWindow.innerHeight;
    const isVisible =
      rect.x + rect.width > 0 &&
      rect.x < viewW &&
      rect.y + rect.height > 0 &&
      rect.y < viewH;

    if (!isVisible) {
      this._tutorialArrow.visible = false;
      return;
    }
    this._tutorialArrow.visible = true;

    // 画面座標（inner領域の原点 = window座標 + padding）
    const screenX = this._treeWindow.x + this._treeWindow.padding + rect.x + rect.width;
    const screenY = this._treeWindow.y + this._treeWindow.padding + rect.y + rect.height / 2;

    // 右側に配置し、左向き矢印で対象ノードを指す
    this._tutorialArrow.setTarget(screenX + 52, screenY);
  };

  // --- Confirm Yes (改変取得) ---
  Scene_KaihenSelect.prototype._onConfirmYes = function() {
    const success = KaihenManager.unlock(this._selectedKaihenId);
    if (!success) {
      SoundManager.playBuzzer();
      this._confirmWindow.close();
      this._treeWindow.activate();
      return;
    }

    AudioManager.playSe({
      name: "Item3",
      volume: 90,
      pitch: 100,
      pan: 0,
    });
    this._emitAcquireParticles();
    this._confirmWindow.close();

    // UI更新
    this._treeWindow.refresh();
    this._headerWindow.refresh();
    LifeSim.ui.emit("statsChanged");
    this._treeWindow.activate();
  };

  // --- Confirm No (ダイアログキャンセル) ---
  Scene_KaihenSelect.prototype._onConfirmNo = function() {
    SoundManager.playCancel();
    this._confirmWindow.close();
    this._treeWindow.activate();
  };

  // --- Exit Yes (終了確定) ---
  Scene_KaihenSelect.prototype._onExitYes = function() {
    SoundManager.playOk();
    this._confirmWindow.close();
    this.popScene();
  };

  // ===========================================================
  // Register
  // ===========================================================
  window.Scene_KaihenSelect = Scene_KaihenSelect;

})();
