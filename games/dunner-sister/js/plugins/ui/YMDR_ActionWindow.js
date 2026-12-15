/*:
 * @target MZ
 * @plugindesc 行動選択ウィンドウプラグイン
 * @author yumidora
 *
 * @command SetTutorialAllowedActions
 * @text チュートリアル許可行動を設定
 * @desc 指定した行動キーのみ選択可能にする（空で制限解除）
 *
 * @arg actionKeys
 * @text 許可する行動キー
 * @type string
 * @desc カンマ区切り（例: study,rest）またはJSON配列（例: ["study","rest"]）
 *
 * @command ClearTutorialAllowedActions
 * @text チュートリアル許可行動を解除
 * @desc 行動選択の制限を解除する
 *
 * @command SetTutorialSmartphoneButtonEnabled
 * @text チュートリアル中スマホ選択可否
 * @desc チュートリアル中のスマホボタン選択可否を設定する
 *
 * @arg enabled
 * @text スマホボタンを選択可能にする
 * @type boolean
 * @on 選択可能
 * @off 選択不可
 * @default true
 *
 * @command SetTutorialMenuButtonEnabled
 * @text チュートリアル中メニュー選択可否
 * @desc チュートリアル中のメニューボタン選択可否を設定する
 *
 * @arg enabled
 * @text メニューボタンを選択可能にする
 * @type boolean
 * @on 選択可能
 * @off 選択不可
 * @default true
 *
 * @help YMDR_ActionWindow.js
 *
 * このプラグインは行動選択ウィンドウを提供する。
 * 
 *
 */

(() => {
  'use strict';

  // --------------------------------------------------
  // Dependency check
  // --------------------------------------------------
  if (!window.LifeSim || !LifeSim.flags.coreReady) {
    throw new Error("LifeSim_Core is required for LifeSim_ActionWindow");
  }

  const Actions = LifeSim.require("Actions");
  const DayFlow = LifeSim.require("DayFlow");
  const pluginName = "YMDR_ActionWindow";

  function normalizeTutorialAllowedActions(value) {
    if (value instanceof Set) {
      return Array.from(value)
        .map(item => String(item || "").trim())
        .filter(item => item.length > 0);
    }

    if (Array.isArray(value)) {
      return value
        .map(item => String(item || "").trim())
        .filter(item => item.length > 0);
    }

    return null;
  }

  function ensureTutorialSettingsSchema(system) {
    if (!system) return;

    const normalizedActions = normalizeTutorialAllowedActions(system._lifeSimTutorialAllowedActions);
    system._lifeSimTutorialAllowedActions = normalizedActions && normalizedActions.length > 0
      ? normalizedActions
      : null;

    if (system._lifeSimTutorialSmartphoneButtonEnabled !== undefined && system._lifeSimTutorialSmartphoneButtonEnabled !== null) {
      system._lifeSimTutorialSmartphoneButtonEnabled = !!system._lifeSimTutorialSmartphoneButtonEnabled;
    }

    if (system._lifeSimTutorialMenuButtonEnabled !== undefined && system._lifeSimTutorialMenuButtonEnabled !== null) {
      system._lifeSimTutorialMenuButtonEnabled = !!system._lifeSimTutorialMenuButtonEnabled;
    }
  }

  function getTutorialAllowedActionSet() {
    const system = $gameSystem;
    if (!system) return null;
    const normalized = normalizeTutorialAllowedActions(system._lifeSimTutorialAllowedActions);
    if (!normalized || normalized.length === 0) {
      system._lifeSimTutorialAllowedActions = null;
      return null;
    }

    system._lifeSimTutorialAllowedActions = normalized;
    return new Set(normalized);
  }

  function isActionAllowedByTutorial(actionKey) {
    const set = getTutorialAllowedActionSet();
    if (!set) return true;
    return set.has(String(actionKey || ""));
  }

  function parseActionKeyList(rawValue) {
    if (rawValue === undefined || rawValue === null) return [];
    const text = String(rawValue).trim();
    if (!text) return [];

    if (text.startsWith("[")) {
      try {
        const parsed = JSON.parse(text);
        if (Array.isArray(parsed)) {
          return parsed
            .map(value => String(value || "").trim())
            .filter(value => value.length > 0);
        }
      } catch (_error) {
        // JSONとして解釈できない場合は通常の区切り文字解析へフォールバック
      }
    }

    return text
      .split(/[\s,]+/)
      .map(value => value.trim())
      .filter(value => value.length > 0);
  }

  function setTutorialAllowedActions(actionKeys) {
    if (!$gameSystem) return;
    const list = Array.isArray(actionKeys) ? actionKeys : [];
    if (list.length === 0) {
      $gameSystem._lifeSimTutorialAllowedActions = null;
      return;
    }

    const normalized = list
      .map(value => String(value || "").trim())
      .filter(value => value.length > 0);

    $gameSystem._lifeSimTutorialAllowedActions = normalized.length > 0
      ? normalized
      : null;
  }

  function clearTutorialAllowedActions() {
    if (!$gameSystem) return;
    $gameSystem._lifeSimTutorialAllowedActions = null;
  }

  function isTutorialSmartphoneButtonEnabled() {
    if (!$gameSystem) return true;
    const value = $gameSystem._lifeSimTutorialSmartphoneButtonEnabled;
    if (value === undefined || value === null) return true;
    return !!value;
  }

  function setTutorialSmartphoneButtonEnabled(enabled) {
    if (!$gameSystem) return;
    $gameSystem._lifeSimTutorialSmartphoneButtonEnabled = !!enabled;
  }

  function isTutorialMenuButtonEnabled() {
    if (!$gameSystem) return true;
    const value = $gameSystem._lifeSimTutorialMenuButtonEnabled;
    if (value === undefined || value === null) return true;
    return !!value;
  }

  function setTutorialMenuButtonEnabled(enabled) {
    if (!$gameSystem) return;
    $gameSystem._lifeSimTutorialMenuButtonEnabled = !!enabled;
  }

  function parseBooleanArg(rawValue, defaultValue = false) {
    if (rawValue === undefined || rawValue === null || rawValue === "") {
      return defaultValue;
    }
    const text = String(rawValue).trim().toLowerCase();
    return text === "true" || text === "1" || text === "on";
  }

  function refreshCurrentActionWindowIfNeeded() {
    const scene = SceneManager._scene;
    if (!scene || !(scene instanceof Scene_Map) || !scene._lifeSimActionWindow) return;

    scene._lifeSimActionWindow.refreshCommands();
    scene._lifeSimActionWindow._updateMenuButtonVisual();
    scene._lifeSimActionWindow._updateSmartphoneButtonVisual();
    if (scene.updateLifeSimActionHelpWindow) {
      scene.updateLifeSimActionHelpWindow();
    }
  }

  PluginManager.registerCommand(pluginName, "SetTutorialAllowedActions", args => {
    const keys = parseActionKeyList(args && args.actionKeys);
    setTutorialAllowedActions(keys);
    refreshCurrentActionWindowIfNeeded();
  });

  PluginManager.registerCommand(pluginName, "ClearTutorialAllowedActions", () => {
    clearTutorialAllowedActions();
    refreshCurrentActionWindowIfNeeded();
  });

  PluginManager.registerCommand(pluginName, "SetTutorialSmartphoneButtonEnabled", args => {
    const enabled = parseBooleanArg(args && args.enabled, true);
    setTutorialSmartphoneButtonEnabled(enabled);
    refreshCurrentActionWindowIfNeeded();
  });

  PluginManager.registerCommand(pluginName, "SetTutorialMenuButtonEnabled", args => {
    const enabled = parseBooleanArg(args && args.enabled, true);
    setTutorialMenuButtonEnabled(enabled);
    refreshCurrentActionWindowIfNeeded();
  });

  const _Game_System_initialize = Game_System.prototype.initialize;
  Game_System.prototype.initialize = function() {
    _Game_System_initialize.call(this);
    ensureTutorialSettingsSchema(this);
  };

  const _Game_System_onAfterLoad = Game_System.prototype.onAfterLoad;
  Game_System.prototype.onAfterLoad = function() {
    _Game_System_onAfterLoad.call(this);
    ensureTutorialSettingsSchema(this);
  };

  function makeRequiredKaihenText(requirements) {
    if (!requirements || requirements.length === 0) {
      return "所需改变：无";
    }

    const manager = LifeSim.modules.KaihenManager;
    const names = requirements.map(kaihenId => {
      if (manager && typeof manager.get === "function") {
        const kaihen = manager.get(kaihenId);
        if (kaihen && kaihen.name) return kaihen.name;
      }
      return kaihenId;
    });

    return `所需改变：${names.join(" / ")}`;
  }

  function extractActionPreviewEffects(action) {
    const effects = action && action.effectsInfo && typeof action.effectsInfo === "object"
      ? action.effectsInfo
      : {};
    const favorability = effects.favorability !== undefined
      ? effects.favorability
      : (effects.好感度 !== undefined ? effects.好感度 : (effects.affection !== undefined ? effects.affection : effects.favor));
    const kaihenPt = effects.kaihenPt !== undefined
      ? effects.kaihenPt
      : (effects.改変Pt !== undefined ? effects.改変Pt : effects.kaihen_pt);
    return {
      kaihenPt: Number(kaihenPt || 0),
      favorability: Number(favorability || 0),
    };
  }

  function toPictureNameList(value) {
    if (typeof value === "string") {
      return value.length > 0 ? [value] : [];
    }
    if (Array.isArray(value)) {
      return value.filter(item => typeof item === "string" && item.length > 0);
    }
    return [];
  }

  function extractActionDecisionPictureNames(action) {
    if (!action || typeof action !== "object") {
      return [];
    }

    if (Array.isArray(action.pictureNames)) {
      return toPictureNameList(action.pictureNames);
    }

    return toPictureNameList(action.pictureName);
  }

  function startFirstActionCommonEvent(commonEventId, onReturn) {
    const StoryScene = LifeSim.require("StoryScene");
    if (!StoryScene || typeof StoryScene.start !== "function") {
      return false;
    }

    StoryScene.start(commonEventId, { onReturn });
    return true;
  }

  // --------------------------------------------------
  // Window_Action
  // --------------------------------------------------
  function Window_LifeSimAction() {
    this.initialize(...arguments);
  }

  Window_LifeSimAction.prototype = Object.create(Window_Command.prototype);
  Window_LifeSimAction.prototype.constructor = Window_LifeSimAction;

  Window_LifeSimAction.prototype.initialize = function (rect) {
    this._lifeSimInitialized = false;
    this._menuButtonSelected = false;
    this._statusButtonSelected = false;
    this._smartphoneButtonSelected = false;
    this._lastCommandIndex = 0;
    this._menuButtonSprite = null;
    this._statusButtonSprite = null;
    this._smartphoneButtonSprite = null;
    this._allowClearNewOnSelect = false;
    Window_Command.prototype.initialize.call(this, rect);
    this.setBackgroundType(2);
    this.openness = 0;
    this.deactivate();
  };

  Window_LifeSimAction.prototype.update = function() {
    Window_Command.prototype.update.call(this);
    this.updateMenuButtonBlink();
    this.updateSmartphoneButtonBlink();
  };

  Window_LifeSimAction.prototype.updateMenuButtonBlink = function() {
    const sprite = this._menuButtonSprite;
    if (!sprite || !sprite.visible) return;

    if (this._menuButtonSelected) {
      const ringAlpha = this._makeMenuRingAlpha();
      if (sprite.refreshLifeSimMenuButton) {
        sprite.refreshLifeSimMenuButton(true, ringAlpha);
      }
    } else {
      if (sprite.refreshLifeSimMenuButton) {
        sprite.refreshLifeSimMenuButton(false, 0);
      }
    }
  };

  Window_LifeSimAction.prototype.updateStatusButtonBlink = function() {
    const sprite = this._statusButtonSprite;
    if (!sprite || !sprite.visible) return;

    if (this._statusButtonSelected) {
      const ringAlpha = this._makeMenuRingAlpha();
      if (sprite.refreshLifeSimStatusButton) {
        sprite.refreshLifeSimStatusButton(true, ringAlpha);
      }
    } else {
      if (sprite.refreshLifeSimStatusButton) {
        sprite.refreshLifeSimStatusButton(false, 0);
      }
    }
  };

  Window_LifeSimAction.prototype.updateSmartphoneButtonBlink = function() {
    const sprite = this._smartphoneButtonSprite;
    if (!sprite || !sprite.visible) return;

    if (this._smartphoneButtonSelected) {
      const ringAlpha = this._makeMenuRingAlpha();
      if (sprite.refreshLifeSimSmartphoneButton) {
        sprite.refreshLifeSimSmartphoneButton(true, ringAlpha);
      }
    } else {
      if (sprite.refreshLifeSimSmartphoneButton) {
        sprite.refreshLifeSimSmartphoneButton(false, 0);
      }
    }
    sprite.opacity = isTutorialSmartphoneButtonEnabled() ? 255 : 128;
  };

  Window_LifeSimAction.prototype._makeMenuRingAlpha = function() {
    const blinkCount = this._animationCount % 40;
    let blink;
    if (this.active) {
      if (blinkCount < 20) {
        blink = 1 - blinkCount / 20;
      } else {
        blink = 1 - (40 - blinkCount) / 20;
      }
    } else {
      blink = 0.5;
    }

    return 0.25 + blink * 0.55;
  };

  Window_LifeSimAction.prototype.makeCommandList = function () {
    if (!LifeSim.require("DayFlow").isActive()) {
      return;
    }

    this._lifeSimInitialized = true;

    const list = Actions.listAvailable();
    list.forEach(item => {
      const tutorialAllowed = isActionAllowedByTutorial(item.key);
      const canSelect = item.canSelect && tutorialAllowed;
      const displayName = item.isNew ? `NEW ${item.action.name}` : item.action.name;
      this.addCommand(
        displayName,
        item.key,
        canSelect,
        {
          unlocked: item.unlocked,
          canPay: item.canPay,
          isNew: item.isNew,
          baseName: item.action.name,
          tutorialRestricted: !tutorialAllowed,
        }
      );
    });
  };

  Window_LifeSimAction.prototype.refreshCommands = function() {
    const currentIndex = this.index();
    if (currentIndex >= 0) {
      this._lastCommandIndex = currentIndex;
    }

    this.clearCommandList();
    this.makeCommandList();
    this.refresh();

    this._allowClearNewOnSelect = false;
    if (this.maxItems() > 0) {
      const targetIndex = Math.max(
        0,
        Math.min(this._lastCommandIndex, this.maxItems() - 1)
      );
      this.select(targetIndex);
    }
    this._allowClearNewOnSelect = true;
  };

  Window_LifeSimAction.prototype._consumeCurrentNewFlag = function() {
    if (!this._allowClearNewOnSelect) return;
    const index = this.index();
    if (index < 0) return;

    const data = this.currentData();
    const key = this.currentSymbol();
    if (!data || !key || !data.ext || !data.ext.isNew) return;

    const changed = Actions.markActionSeen && Actions.markActionSeen(key);
    if (!changed) return;

    data.ext.isNew = false;
    data.name = data.ext.baseName || data.name;
    this.redrawItem(index);
  };

  Window_LifeSimAction.prototype.setMenuButtonSprite = function(sprite) {
    this._menuButtonSprite = sprite;
    this._updateMenuButtonVisual();
  };

  Window_LifeSimAction.prototype.setStatusButtonSprite = function(sprite) {
    this._statusButtonSprite = sprite;
    this._updateStatusButtonVisual();
  };

  Window_LifeSimAction.prototype.setSmartphoneButtonSprite = function(sprite) {
    this._smartphoneButtonSprite = sprite;
    this._updateSmartphoneButtonVisual();
  };

  Window_LifeSimAction.prototype._updateMenuButtonVisual = function() {
    if (this._menuButtonSprite && this._menuButtonSprite.refreshLifeSimMenuButton) {
      this._menuButtonSprite.refreshLifeSimMenuButton(this._menuButtonSelected);
    }
    if (this._menuButtonSprite) {
      this._menuButtonSprite.opacity = isTutorialMenuButtonEnabled() ? 255 : 128;
    }
  };

  Window_LifeSimAction.prototype._updateStatusButtonVisual = function() {
    if (this._statusButtonSprite && this._statusButtonSprite.refreshLifeSimStatusButton) {
      this._statusButtonSprite.refreshLifeSimStatusButton(this._statusButtonSelected);
    }
  };

  Window_LifeSimAction.prototype._updateSmartphoneButtonVisual = function() {
    if (this._smartphoneButtonSprite && this._smartphoneButtonSprite.refreshLifeSimSmartphoneButton) {
      this._smartphoneButtonSprite.refreshLifeSimSmartphoneButton(this._smartphoneButtonSelected);
    }
    if (this._smartphoneButtonSprite) {
      this._smartphoneButtonSprite.opacity = isTutorialSmartphoneButtonEnabled() ? 255 : 128;
    }
  };

  Window_LifeSimAction.prototype.select = function(index) {
    this._menuButtonSelected = false;
    this._statusButtonSelected = false;
    this._smartphoneButtonSelected = false;
    Window_Command.prototype.select.call(this, index);
    if (this.index() >= 0) {
      this._lastCommandIndex = this.index();
    }
    this._updateMenuButtonVisual();
    this._updateStatusButtonVisual();
    this._updateSmartphoneButtonVisual();
  };

  Window_LifeSimAction.prototype.selectMenuButton = function() {
    if (this.maxItems() > 0 && this.index() >= 0) {
      this._lastCommandIndex = this.index();
    }
    this._menuButtonSelected = true;
    this._statusButtonSelected = false;
    this._smartphoneButtonSelected = false;
    Window_Command.prototype.select.call(this, -1);
    this._updateMenuButtonVisual();
    this._updateStatusButtonVisual();
    this._updateSmartphoneButtonVisual();
  };

  Window_LifeSimAction.prototype.selectStatusButton = function() {
    if (this.maxItems() > 0 && this.index() >= 0) {
      this._lastCommandIndex = this.index();
    }
    this._statusButtonSelected = true;
    this._menuButtonSelected = false;
    this._smartphoneButtonSelected = false;
    Window_Command.prototype.select.call(this, -1);
    this._updateMenuButtonVisual();
    this._updateStatusButtonVisual();
    this._updateSmartphoneButtonVisual();
  };

  Window_LifeSimAction.prototype.selectSmartphoneButton = function() {
    if (this.maxItems() > 0 && this.index() >= 0) {
      this._lastCommandIndex = this.index();
    }
    this._smartphoneButtonSelected = true;
    this._menuButtonSelected = false;
    this._statusButtonSelected = false;
    Window_Command.prototype.select.call(this, -1);
    this._updateMenuButtonVisual();
    this._updateStatusButtonVisual();
    this._updateSmartphoneButtonVisual();
  };

  Window_LifeSimAction.prototype.returnFromMenuButton = function() {
    const target = this.maxItems() > 0
      ? Math.max(0, Math.min(this._lastCommandIndex, this.maxItems() - 1))
      : -1;
    this.select(target);
  };

  Window_LifeSimAction.prototype.isTouchOnMenuButton = function() {
    const sprite = this._menuButtonSprite;
    if (!sprite || !sprite.visible) return false;

    const cx = sprite.x + sprite.width / 2;
    const cy = sprite.y + sprite.height / 2;
    const radius = Math.min(sprite.width, sprite.height) / 2;
    const dx = TouchInput.x - cx;
    const dy = TouchInput.y - cy;
    return dx * dx + dy * dy <= radius * radius;
  };

  Window_LifeSimAction.prototype.isTouchOnStatusButton = function() {
    const sprite = this._statusButtonSprite;
    if (!sprite || !sprite.visible) return false;

    const cx = sprite.x + sprite.width / 2;
    const cy = sprite.y + sprite.height / 2;
    const radius = Math.min(sprite.width, sprite.height) / 2;
    const dx = TouchInput.x - cx;
    const dy = TouchInput.y - cy;
    return dx * dx + dy * dy <= radius * radius;
  };

  Window_LifeSimAction.prototype.isTouchOnSmartphoneButton = function() {
    const sprite = this._smartphoneButtonSprite;
    if (!sprite || !sprite.visible) return false;

    const left = sprite.x;
    const top = sprite.y;
    const right = left + sprite.width;
    const bottom = top + sprite.height;
    return TouchInput.x >= left
      && TouchInput.x <= right
      && TouchInput.y >= top
      && TouchInput.y <= bottom;
  };

  Window_LifeSimAction.prototype.onTouchSelect = function(trigger) {
    this._doubleTouch = false;
    if (this.isCursorMovable()) {
      const menuWasSelected = this._menuButtonSelected;
      const smartphoneWasSelected = this._smartphoneButtonSelected;
      const lastIndex = this.index();

      if (this.isTouchOnSmartphoneButton()) {
        this.selectSmartphoneButton();
        if (!smartphoneWasSelected) {
          this.playCursorSound();
        }
        return;
      }

      if (this.isTouchOnMenuButton()) {
        this.selectMenuButton();
        if (!menuWasSelected) {
          this.playCursorSound();
        }
        return;
      }

      const hitIndex = this.hitIndex();
      if (hitIndex >= 0) {
        if (hitIndex === this.index()) {
          this._doubleTouch = true;
        }
        this.select(hitIndex);
      }
      const menuIsSelected = this._menuButtonSelected;
      const smartphoneIsSelected = this._smartphoneButtonSelected;
      const selectionChanged = (this.index() !== lastIndex)
        || (menuWasSelected !== menuIsSelected)
        || (smartphoneWasSelected !== smartphoneIsSelected);
      if (selectionChanged) {
        this.playCursorSound();
      }
    }
  };

  Window_LifeSimAction.prototype.onTouchOk = function() {
    if (this._smartphoneButtonSelected && this.isTouchOnSmartphoneButton()) {
      this.processOk();
      return;
    }
    if (this._menuButtonSelected && this.isTouchOnMenuButton()) {
      this.processOk();
      return;
    }
    Window_Command.prototype.onTouchOk.call(this);
  };

  Window_LifeSimAction.prototype.cursorRight = function(wrap) {
    if (this._menuButtonSelected) {
      if (!isTutorialMenuButtonEnabled()) {
        this.selectSmartphoneButton();
      }
      return;
    }
    if (this._smartphoneButtonSelected) {
      this.selectMenuButton();
      this.playCursorSound();
      return;
    }
    this.selectSmartphoneButton();
    this.playCursorSound();
  };

  Window_LifeSimAction.prototype.cursorLeft = function(wrap) {
    if (this._menuButtonSelected) {
      this.selectSmartphoneButton();
      this.playCursorSound();
      return;
    }
    if (this._smartphoneButtonSelected) {
      if (this.maxItems() > 0) {
        this.select(this.maxItems() - 1);
        this.playCursorSound();
      }
      return;
    }
    Window_Command.prototype.cursorLeft.call(this, wrap);
  };

  Window_LifeSimAction.prototype.cursorDown = function(wrap) {
    if (this._menuButtonSelected || this._smartphoneButtonSelected) {
      if (this.maxItems() > 0) {
        this.select(0);
        this.playCursorSound();
      }
      return;
    }

    const current = this.index();
    const last = this.maxItems() - 1;
    if (current >= 0 && current === last) {
      if (!isTutorialMenuButtonEnabled()) {
        this.selectSmartphoneButton();
        this.playCursorSound();
        return;
      }
      this.selectSmartphoneButton();
      this.playCursorSound();
      return;
    }

    Window_Command.prototype.cursorDown.call(this, false);
  };

  Window_LifeSimAction.prototype.cursorUp = function(wrap) {
    if (this._menuButtonSelected || this._smartphoneButtonSelected) {
      if (this.maxItems() > 0) {
        this.select(this.maxItems() - 1);
        this.playCursorSound();
      }
      return;
    }

    const current = this.index();
    if (current === 0) {
      this.selectSmartphoneButton();
      this.playCursorSound();
      return;
    }

    Window_Command.prototype.cursorUp.call(this, false);
  };

  Window_LifeSimAction.prototype.processOk = function() {
    if (this._smartphoneButtonSelected) {
      if (!isTutorialSmartphoneButtonEnabled()) {
        SoundManager.playBuzzer();
        this.updateInputData();
        return;
      }
      this.playOkSound();
      this.updateInputData();
      this.deactivate();
      this.callHandler("smartphone");
      return;
    }

    if (this._menuButtonSelected) {
      if (!isTutorialMenuButtonEnabled()) {
        SoundManager.playBuzzer();
        this.updateInputData();
        return;
      }
      this.playOkSound();
      this.updateInputData();
      this.deactivate();
      this.callHandler("menu");
      return;
    }

    this._consumeCurrentNewFlag();
    Window_Command.prototype.processOk.call(this);
  };

  Window_LifeSimAction.prototype.processCancel = function() {
    if (!isTutorialMenuButtonEnabled()) {
      this.playBuzzerSound();
      this.updateInputData();
      return;
    }
    Window_Command.prototype.processCancel.call(this);
  };

  Window_LifeSimAction.prototype.itemHeight = function() {
    return this.lineHeight() + 48;
  };

  Window_LifeSimAction.prototype.rowSpacing = function() {
    return 28;
  };

  Window_LifeSimAction.prototype.drawItemBackground = function(index) {
    const rect = this.itemRect(index);
    const x = rect.x + 4;
    const y = rect.y + 4;
    const w = rect.width - 8;
    const h = rect.height - 8;
    const radius = 16;
    const color = "rgba(0, 0, 0, 0.42)";

    this._fillRoundedRect(this.contentsBack, x, y, w, h, radius, color);
  };

  Window_LifeSimAction.prototype.drawItem = function(index) {
    const rect = this.itemLineRect(index);
    const symbol = this.commandSymbol(index);
    const action = Actions.get(symbol);
    const data = this._list[index];
    const hasSubActions = !!(action && action.hasSubActions);
    const arrowWidth = hasSubActions ? 22 : 0;
    const nameWidth = Math.max(0, rect.width - arrowWidth - 6);
    const isNew = !!(data && data.ext && data.ext.isNew);

    this.resetTextColor();
    this.changePaintOpacity(this.isCommandEnabled(index));

    if (isNew) {
      const baseName = data.ext.baseName || this.commandName(index);
      const baseFontSize = this.contents.fontSize;
      const newFontSize = Math.max(12, baseFontSize - 8);

      this.contents.fontSize = newFontSize;
      this.changeTextColor("#ff79c6");
      const newWidth = Math.ceil(this.textWidth("NEW")) + 8;
      this.drawText("NEW", rect.x, rect.y + 2, newWidth, "left");

      this.contents.fontSize = baseFontSize;
      this.resetTextColor();
      const nameX = rect.x + newWidth + 4;
      const remainWidth = Math.max(0, nameWidth - newWidth - 4);
      this.drawText(baseName, nameX, rect.y, remainWidth, "left");
    } else {
      this.drawText(this.commandName(index), rect.x, rect.y, nameWidth, "left");
    }

    if (hasSubActions) {
      this.changeTextColor("#ffffff");
      this.drawText("▶", rect.x + rect.width - 22, rect.y, 20, "center");
    }

    this.changePaintOpacity(true);
  };

  Window_LifeSimAction.prototype._fillRoundedRect = function(bitmap, x, y, w, h, r, color) {
    const context = bitmap.context;
    const radius = Math.max(0, Math.min(r, Math.floor(Math.min(w, h) / 2)));

    context.save();
    context.fillStyle = color;
    context.beginPath();
    context.moveTo(x + radius, y);
    context.lineTo(x + w - radius, y);
    context.quadraticCurveTo(x + w, y, x + w, y + radius);
    context.lineTo(x + w, y + h - radius);
    context.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
    context.lineTo(x + radius, y + h);
    context.quadraticCurveTo(x, y + h, x, y + h - radius);
    context.lineTo(x, y + radius);
    context.quadraticCurveTo(x, y, x + radius, y);
    context.closePath();
    context.fill();
    context.restore();

    bitmap.baseTexture.update();
  };

  // --------------------------------------------------
  // Window_LifeSimActionHelp
  // --------------------------------------------------
  function Window_LifeSimActionHelp() {
    this.initialize(...arguments);
  }

  Window_LifeSimActionHelp.prototype = Object.create(Window_Base.prototype);
  Window_LifeSimActionHelp.prototype.constructor = Window_LifeSimActionHelp;

  Window_LifeSimActionHelp.prototype.initialize = function(rect) {
    Window_Base.prototype.initialize.call(this, rect);
    this._text = "";
    this.opacity = 0;
    this.backOpacity = 0;
    if (this._frameSprite) {
      this._frameSprite.visible = false;
    }
    this.refresh();
  };

  Window_LifeSimActionHelp.prototype.setText = function(text) {
    const nextText = text || "";
    if (this._text === nextText) return;
    this._text = nextText;
    this.refresh();
  };

  Window_LifeSimActionHelp.prototype.refresh = function() {
    this.contents.clear();
    this.contentsBack.clear();

    const pad = 8;
    const x = pad;
    const y = pad;
    const w = this.innerWidth - pad * 20;
    const h = this.innerHeight - pad * 2;
    const r = 12;
    const color = "rgba(0, 0, 0, 0.48)";
    this._fillRoundedRect(this.contentsBack, x, y, w, h, r, color);

    this.resetTextColor();
    this.contents.outlineColor = "rgba(0, 0, 0, 0.6)";
    this.contents.outlineWidth = 2;

    const lines = String(this._text || "").split("\n");
    const textX = 20;
    const textW = this.innerWidth - 40;
    const lineGap = 4;

    this.contents.fontSize = 18;
    this.drawText(lines[0] || "", textX, 10, textW, 28, "left");

    this.contents.fontSize = 14;
    this.changeTextColor("#e7e7e7");
    this.drawText(lines[1] || "", textX, 10 + 28 + lineGap, textW, 24, "left");
  };

  Window_LifeSimActionHelp.prototype._fillRoundedRect = function(bitmap, x, y, w, h, r, color) {
    const context = bitmap.context;
    const radius = Math.max(0, Math.min(r, Math.floor(Math.min(w, h) / 2)));

    context.save();
    context.fillStyle = color;
    context.beginPath();
    context.moveTo(x + radius, y);
    context.lineTo(x + w - radius, y);
    context.quadraticCurveTo(x + w, y, x + w, y + radius);
    context.lineTo(x + w, y + h - radius);
    context.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
    context.lineTo(x + radius, y + h);
    context.quadraticCurveTo(x, y + h, x, y + h - radius);
    context.lineTo(x, y + radius);
    context.quadraticCurveTo(x, y, x + radius, y);
    context.closePath();
    context.fill();
    context.restore();

    bitmap.baseTexture.update();
  };

  // --------------------------------------------------
  // Scene_Map hook
  // --------------------------------------------------
  Scene_Map.prototype.createLifeSimMenuButton = function() {
    const size = 72;
    const margin = 20;
    const bitmap = new Bitmap(size, size);
    const sprite = new Sprite(bitmap);
    sprite.x = Graphics.boxWidth - size - margin;
    sprite.y = Graphics.boxHeight - size - margin;
    sprite.visible = false;

    const cursorPattern = new Bitmap(size, size);
    const windowskin = ImageManager.loadSystem("Window");
    const drawCursorPattern = () => {
      cursorPattern.clear();
      cursorPattern.blt(windowskin, 96, 96, 48, 48, 0, 0, size, size);
      cursorPattern.baseTexture.update();
      sprite._lifeSimCursorPatternReady = true;
      if (sprite.refreshLifeSimMenuButton) {
        sprite.refreshLifeSimMenuButton(false, 0);
      }
    };
    sprite._lifeSimCursorPatternReady = false;
    if (windowskin.isReady()) {
      drawCursorPattern();
    } else {
      windowskin.addLoadListener(drawCursorPattern);
    }

    sprite.refreshLifeSimMenuButton = function(selected, ringAlpha = 0) {
      const ctx = bitmap.context;
      bitmap.clear();

      const cx = size / 2;
      const cy = size / 2;
      const radius = size / 2 - 4;

      // ベースの丸ボタン
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.closePath();
      ctx.fillStyle = "rgba(0,0,0,0.42)";
      ctx.fill();
      ctx.restore();

      // window.pngカーソル素材を円形にクリップして点滅表示
      if (selected && sprite._lifeSimCursorPatternReady) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, radius - 1, 0, Math.PI * 2);
        ctx.closePath();
        ctx.clip();
        ctx.globalAlpha = ringAlpha;
        ctx.drawImage(cursorPattern.canvas, 0, 0, size, size);
        ctx.restore();
      }

      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.closePath();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = "rgba(255,255,255,0.85)";
      ctx.stroke();
      ctx.restore();

      const iconColor = "rgba(255,255,255,0.95)";
      const iconX = Math.floor(size * 0.28);
      const iconW = Math.floor(size * 0.44);
      bitmap.fillRect(iconX, Math.floor(size * 0.32), iconW, 4, iconColor);
      bitmap.fillRect(iconX, Math.floor(size * 0.46), iconW, 4, iconColor);
      bitmap.fillRect(iconX, Math.floor(size * 0.60), iconW, 4, iconColor);

      bitmap.baseTexture.update();
    };

    sprite.refreshLifeSimMenuButton(false);
    this._lifeSimMenuButton = sprite;
    this.addChild(sprite);
  };

  Scene_Map.prototype.createLifeSimStatusButton = function() {
    const menuButton = this._lifeSimMenuButton;
    if (!menuButton) return;

    const size = 72;
    const gap = 12;
    const bitmap = new Bitmap(size, size);
    const sprite = new Sprite(bitmap);
    sprite.x = menuButton.x - size - gap;
    sprite.y = menuButton.y;
    sprite.visible = false;

    const cursorPattern = new Bitmap(size, size);
    const windowskin = ImageManager.loadSystem("Window");
    const drawCursorPattern = () => {
      cursorPattern.clear();
      cursorPattern.blt(windowskin, 96, 96, 48, 48, 0, 0, size, size);
      cursorPattern.baseTexture.update();
      sprite._lifeSimCursorPatternReady = true;
      if (sprite.refreshLifeSimStatusButton) {
        sprite.refreshLifeSimStatusButton(false, 0);
      }
    };

    sprite._lifeSimCursorPatternReady = false;
    if (windowskin.isReady()) {
      drawCursorPattern();
    } else {
      windowskin.addLoadListener(drawCursorPattern);
    }

    sprite.refreshLifeSimStatusButton = function(selected, ringAlpha = 0) {
      const ctx = bitmap.context;
      bitmap.clear();

      const cx = size / 2;
      const cy = size / 2;
      const radius = size / 2 - 4;

      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.closePath();
      ctx.fillStyle = "rgba(0,0,0,0.42)";
      ctx.fill();
      ctx.restore();

      if (selected && sprite._lifeSimCursorPatternReady) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, radius - 1, 0, Math.PI * 2);
        ctx.closePath();
        ctx.clip();
        ctx.globalAlpha = ringAlpha;
        ctx.drawImage(cursorPattern.canvas, 0, 0, size, size);
        ctx.restore();
      }

      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.closePath();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = "rgba(255,255,255,0.85)";
      ctx.stroke();
      ctx.restore();

      bitmap.fontSize = 18;
      bitmap.textColor = "rgba(255,255,255,0.95)";
      bitmap.outlineColor = "rgba(0,0,0,0.65)";
      bitmap.outlineWidth = 3;
      bitmap.drawText("ST", 0, Math.floor(size * 0.3), size, 24, "center");

      bitmap.baseTexture.update();
    };

    sprite.refreshLifeSimStatusButton(false);
    this._lifeSimStatusButton = sprite;
    this.addChild(sprite);
  };

  Scene_Map.prototype.createLifeSimActionWindow = function() {
    this.createLifeSimMenuButton();

    const topOffset = this.lifeSimTopBarHeight ? this.lifeSimTopBarHeight() : 0;
    const yOffset = 100;
    const rect = new Rectangle(0, topOffset + yOffset, 300, this.calcWindowHeight(12, true));
    this._lifeSimActionWindow = new Window_LifeSimAction(rect);
    this._lifeSimActionWindow.setMenuButtonSprite(this._lifeSimMenuButton);

    this._lifeSimActionWindow.setHandler("cancel", this.callMenu.bind(this));
    this._lifeSimActionWindow.setHandler("ok", this.onLifeSimActionOk.bind(this));
    this._lifeSimActionWindow.setHandler("menu", this.onLifeSimMenuOk.bind(this));

    const originalSelect = this._lifeSimActionWindow.select.bind(this._lifeSimActionWindow);
    this._lifeSimActionWindow.select = (index) => {
      originalSelect(index);
      this.updateLifeSimActionHelpWindow();
    };

    this.addWindow(this._lifeSimActionWindow);
    this.createLifeSimActionHelpWindow();
  };

  Scene_Map.prototype.createLifeSimActionHelpWindow = function() {
    const actionWindow = this._lifeSimActionWindow;
    const wx = actionWindow.x + actionWindow.width + 12;
    const wh = this.calcWindowHeight(3, false);
    const wy = actionWindow.y;
    const menuButtonReserveWidth = 210;
    const ww = Math.max(220, Graphics.boxWidth - wx - menuButtonReserveWidth);
    const rect = new Rectangle(wx, wy, ww, wh);
    this._lifeSimActionHelpWindow = new Window_LifeSimActionHelp(rect);
    this._lifeSimActionHelpWindow.openness = 0;
    this._lifeSimActionHelpWindow.hide();
    this.addWindow(this._lifeSimActionHelpWindow);
  };

  Scene_Map.prototype._formatActionInfo = function(action) {
    if (!action) return "";

    const statLabelMap = {
      stamina: "体力",
      kaihenPt: "改变Pt",
      favorability: "好感度",
      skill: "技能",
    };

    const toLabel = (key) => statLabelMap[key] || key;

    const buildCostText = (source) => {
      if (!source || Object.keys(source).length === 0) return "无消耗";
      return Object.entries(source)
        .map(([key, value]) => `消費${toLabel(key)}：${value}`)
        .join(" / ");
    };

    const buildEffectText = (effects, maxEffects) => {
      const effectParts = [];

      if (effects && Object.keys(effects).length > 0) {
        Object.entries(effects).forEach(([key, value]) => {
          const sign = value > 0 ? "+" : "";
          effectParts.push(`${toLabel(key)}${sign}${value}`);
        });
      }

      if (maxEffects && Object.keys(maxEffects).length > 0) {
        Object.entries(maxEffects).forEach(([key, value]) => {
          const sign = value > 0 ? "+" : "";
          effectParts.push(`最大${toLabel(key)}${sign}${value}`);
        });
      }

      if (effectParts.length === 0) return "无效果";
      return `效果：${effectParts.join(" / ")}`;
    };

    const costText = buildCostText(action.costInfo);
    const effectText = buildEffectText(action.effectsInfo, action.maxEffectsInfo);
    return `${costText}  ${effectText}`;
  };

  Scene_Map.prototype._updateLifeSimActionHelpWindowPosition = function() {
    const win = this._lifeSimActionWindow;
    const help = this._lifeSimActionHelpWindow;
    if (!win || !help) return;

    const nextX = win.x + win.width + 12;
    const nextY = Math.floor((Graphics.boxHeight - help.height) / 2);

    help.x = nextX;
    help.y = nextY;
  };

  Scene_Map.prototype.updateLifeSimActionHelpWindow = function() {
    const win = this._lifeSimActionWindow;
    if (!win || !this._lifeSimActionHelpWindow) return;

    this._updateLifeSimActionHelpWindowPosition();

    const actionKey = win.currentSymbol();
    if (!actionKey) {
      if (this.clearLifeSimStaminaPreviewCost) {
        this.clearLifeSimStaminaPreviewCost();
      }
      if (this.clearLifeSimTopBarEffectPreview) {
        this.clearLifeSimTopBarEffectPreview();
      }
      this._lifeSimActionHelpWindow.setText("请选择行动");
      return;
    }

    const currentData = win.currentData ? win.currentData() : null;
    if (currentData && currentData.ext && currentData.ext.tutorialRestricted) {
      if (this.clearLifeSimStaminaPreviewCost) {
        this.clearLifeSimStaminaPreviewCost();
      }
      if (this.clearLifeSimTopBarEffectPreview) {
        this.clearLifeSimTopBarEffectPreview();
      }
      this._lifeSimActionHelpWindow.setText("现在还无法选择");
      return;
    }

    if (currentData && currentData.ext && currentData.ext.unlocked === false) {
      const action = Actions.get(actionKey);
      if (this.clearLifeSimStaminaPreviewCost) {
        this.clearLifeSimStaminaPreviewCost();
      }
      if (this.clearLifeSimTopBarEffectPreview) {
        this.clearLifeSimTopBarEffectPreview();
      }
      const reqText = makeRequiredKaihenText(action ? action.unlockKaihen : []);
      this._lifeSimActionHelpWindow.setText(`现在还无法选择\n${reqText}`);
      return;
    }

    const action = Actions.get(actionKey);
    const staminaCost = action && action.costInfo ? Number(action.costInfo.stamina || 0) : 0;
    const staminaRecover = action && action.effectsInfo ? Math.max(0, Number(action.effectsInfo.stamina || 0)) : 0;
    if (this.setLifeSimStaminaPreview) {
      this.setLifeSimStaminaPreview(staminaCost, staminaRecover);
    } else if (this.setLifeSimStaminaPreviewCost) {
      this.setLifeSimStaminaPreviewCost(staminaCost);
    }
    if (this.setLifeSimTopBarEffectPreview) {
      this.setLifeSimTopBarEffectPreview(extractActionPreviewEffects(action));
    }
    const description = action && action.description
      ? action.description
      : "请选择行动";
    const infoText = this._formatActionInfo(action);
    const helpText = `${description}\n${infoText}`;
    this._lifeSimActionHelpWindow.setText(helpText);
  };

  Scene_Map.prototype.onLifeSimMenuOk = function() {
    if (!isTutorialMenuButtonEnabled()) {
      SoundManager.playBuzzer();
      if (this._lifeSimActionWindow) {
        this._lifeSimActionWindow.activate();
      }
      return;
    }
    this.callMenu();
  };

  Scene_Map.prototype.onLifeSimStatusOk = function() {
    if ($gameParty && $gameParty.members && $gameParty.members().length > 0) {
      const currentMenuActor = $gameParty.menuActor ? $gameParty.menuActor() : null;
      $gameParty.setMenuActor(currentMenuActor || $gameParty.members()[0]);
    }
    SceneManager.push(Scene_Status);
  };

  Scene_Map.prototype.startLifeSimActionDecisionEffect = function(onComplete, options = {}) {
    if (this._lifeSimActionDecisionEffectPlaying) {
      return;
    }

    const titleText = typeof options.titleText === "string" && options.titleText.length > 0
      ? options.titleText
      : "行动中...";
    const pictureNames = (() => {
      if (Array.isArray(options.pictureNames)) {
        return toPictureNameList(options.pictureNames);
      }
      if (Array.isArray(options.pictureName)) {
        return toPictureNameList(options.pictureName);
      }
      return toPictureNameList(options.pictureName);
    })();

    this._lifeSimActionDecisionEffectPlaying = true;
    this._lifeSimActionDecisionEffectCallback = onComplete;
    this._lifeSimActionDecisionEffectCount = 90; // 約1.5秒

    const hasPictures = pictureNames.length > 0;
    const width = hasPictures ? Math.min(960, Graphics.boxWidth - 80) : Math.min(380, Graphics.boxWidth - 120);
    const height = hasPictures ? Math.min(620, Graphics.boxHeight - 80) : 110;
    const titleHeight = hasPictures ? 32 : 36;
    const titleY = hasPictures ? 20 : 18;
    const bottomTextY = hasPictures ? height - 48 : 58;
    const imageCenterY = hasPictures
      ? Math.floor((titleY + titleHeight + bottomTextY) / 2)
      : 0;
    const bitmap = new Bitmap(width, height);
    const ctx = bitmap.context;

    // 背景パネル
    ctx.save();
    ctx.fillStyle = "rgba(20, 20, 30, 0.78)";
    const r = 16;
    ctx.beginPath();
    ctx.moveTo(r, 0);
    ctx.lineTo(width - r, 0);
    ctx.quadraticCurveTo(width, 0, width, r);
    ctx.lineTo(width, height - r);
    ctx.quadraticCurveTo(width, height, width - r, height);
    ctx.lineTo(r, height);
    ctx.quadraticCurveTo(0, height, 0, height - r);
    ctx.lineTo(0, r);
    ctx.quadraticCurveTo(0, 0, r, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    bitmap.fontSize = hasPictures ? 26 : 28;
    bitmap.textColor = "#ffffff";
    bitmap.outlineColor = "rgba(0,0,0,0.65)";
    bitmap.outlineWidth = 4;
    bitmap.drawText(titleText, 0, titleY, width, titleHeight, "center");
    bitmap.fontSize = 22;
    bitmap.drawText(hasPictures ? "行动中..." : "执行中", 0, bottomTextY, width, 28, "center");
    bitmap.baseTexture.update();

    const sprite = new Sprite(bitmap);
    const verticalOffset = hasPictures ? 0 : -108;
    sprite.x = Math.floor((Graphics.boxWidth - width) / 2);
    sprite.y = Math.floor((Graphics.boxHeight - height) / 2) + verticalOffset;
    sprite.opacity = 0;
    if (pictureNames.length > 0) {
      const imageBitmaps = pictureNames.map(name => ImageManager.loadPicture(name));
      const frameWidth = Math.max(160, width - 120);
      const frameHeight = Math.max(100, bottomTextY - (titleY + titleHeight) - 36);

      const frameContainer = new PIXI.Container();
      frameContainer.x = Math.floor(width / 2);
      frameContainer.y = imageCenterY;

      const frameMask = new PIXI.Graphics();
      frameMask.beginFill(0xffffff);
      frameMask.drawRect(
        -Math.floor(frameWidth / 2),
        -Math.floor(frameHeight / 2),
        frameWidth,
        frameHeight
      );
      frameMask.endFill();
      frameContainer.addChild(frameMask);
      frameContainer.mask = frameMask;

      const imageSprite = new Sprite();
      imageSprite.anchor.x = 0.5;
      imageSprite.anchor.y = 0.5;
      imageSprite.x = 0;
      imageSprite.y = 0;

      const imageOffsets = imageBitmaps.map((_, index) => {
        const amount = 2 + (index % 4); // 2..5px
        return index % 2 === 0 ? -amount : amount;
      });
      const maxOffsetY = imageOffsets.reduce((max, value) => {
        return Math.max(max, Math.abs(Number(value) || 0));
      }, 0);

      const fitImageToCurrentBitmap = () => {
        const currentBitmap = imageSprite.bitmap;
        if (!currentBitmap || !currentBitmap.width || !currentBitmap.height) {
          return;
        }
        // 上下オフセットで見切れない最小限のみ余白を確保する。
        const requiredHeight = frameHeight + maxOffsetY * 2 + 2;
        const scaleX = frameWidth / currentBitmap.width;
        const scaleY = requiredHeight / currentBitmap.height;
        const scale = Math.max(scaleX, scaleY);
        imageSprite.scale.x = scale;
        imageSprite.scale.y = scale;
      };

      const applyBitmap = (targetBitmap, targetIndex = 0) => {
        if (!targetBitmap) return;
        imageSprite.bitmap = targetBitmap;
        imageSprite.scale.x = 1;
        imageSprite.scale.y = 1;
        const offsetY = Number(imageOffsets[targetIndex] || 0);
        imageSprite.y = offsetY;
        if (targetBitmap.isReady()) {
          fitImageToCurrentBitmap();
        } else {
          targetBitmap.addLoadListener(() => {
            if (imageSprite.bitmap === targetBitmap) {
              fitImageToCurrentBitmap();
            }
          });
        }
      };

      applyBitmap(imageBitmaps[0], 0);

      sprite._lifeSimDecisionImageSprite = imageSprite;
      sprite._lifeSimDecisionImageBitmaps = imageBitmaps;
      sprite._lifeSimDecisionImageIndex = 0;
      sprite._lifeSimDecisionImageSwitchInterval = 30;
      sprite._lifeSimDecisionApplyBitmap = applyBitmap;

      frameContainer.addChild(imageSprite);
      sprite.addChild(frameContainer);
    }

    this._lifeSimActionDecisionEffectSprite = sprite;
    this.addChild(sprite);

    AudioManager.playSe({
      name: "Heal6",
      volume: 90,
      pitch: 100,
      pan: 0,
    });
  };

  Scene_Map.prototype.updateLifeSimActionDecisionEffect = function() {
    if (!this._lifeSimActionDecisionEffectPlaying) return;

    const sprite = this._lifeSimActionDecisionEffectSprite;
    if (!sprite) {
      this._lifeSimActionDecisionEffectPlaying = false;
      return;
    }

    const total = 90; // this._lifeSimActionDecisionEffectCountの初期値と同じ
    const elapsed = total - this._lifeSimActionDecisionEffectCount;

    if (elapsed < 10) {
      sprite.opacity = Math.floor(255 * (elapsed / 10));
    } else if (elapsed > 50) {
      sprite.opacity = Math.floor(255 * ((total - elapsed) / 10));
    } else {
      sprite.opacity = 255;
    }

    const imageBitmaps = sprite._lifeSimDecisionImageBitmaps;
    const applyBitmap = sprite._lifeSimDecisionApplyBitmap;
    if (imageBitmaps && imageBitmaps.length > 1 && typeof applyBitmap === "function") {
      const interval = Math.max(1, Number(sprite._lifeSimDecisionImageSwitchInterval || 12));
      if (elapsed > 0 && elapsed % interval === 0) {
        const nextIndex = ((Number(sprite._lifeSimDecisionImageIndex) || 0) + 1) % imageBitmaps.length;
        sprite._lifeSimDecisionImageIndex = nextIndex;
        applyBitmap(imageBitmaps[nextIndex], nextIndex);
      }
    }

    this._lifeSimActionDecisionEffectCount -= 1;
    if (this._lifeSimActionDecisionEffectCount <= 0) {
      if (sprite.parent) {
        sprite.parent.removeChild(sprite);
      }
      this._lifeSimActionDecisionEffectSprite = null;
      this._lifeSimActionDecisionEffectPlaying = false;

      const callback = this._lifeSimActionDecisionEffectCallback;
      this._lifeSimActionDecisionEffectCallback = null;
      if (callback) {
        callback();
      }
    }
  };

  const _Scene_Map_update = Scene_Map.prototype.update;
  Scene_Map.prototype.update = function() {
    _Scene_Map_update.call(this);
    this.updateLifeSimActionDecisionEffect();
  };

  // --------------------------------------------------
  // Open / Close
  // --------------------------------------------------
  Scene_Map.prototype.openLifeSimAction = function() {
    const win = this._lifeSimActionWindow;
    if (this._lifeSimMenuButton) {
      this._lifeSimMenuButton.visible = true;
      if (this._lifeSimMenuButton.refreshLifeSimMenuButton) {
        this._lifeSimMenuButton.refreshLifeSimMenuButton(false, 0);
      }
    }
    if (this._lifeSimStatusButton) {
      this._lifeSimStatusButton.visible = true;
      if (this._lifeSimStatusButton.refreshLifeSimStatusButton) {
        this._lifeSimStatusButton.refreshLifeSimStatusButton(false, 0);
      }
    }
    if (this._lifeSimSmartphoneButton) {
      this._lifeSimSmartphoneButton.visible = true;
      if (this._lifeSimSmartphoneButton.refreshLifeSimSmartphoneButton) {
        this._lifeSimSmartphoneButton.refreshLifeSimSmartphoneButton(false, 0);
      }
    }
    win.refreshCommands();
    win.open();
    win.activate();
    if (this._lifeSimActionHelpWindow) {
      this._lifeSimActionHelpWindow.show();
      this._lifeSimActionHelpWindow.open();
      this.updateLifeSimActionHelpWindow();
    }
  };

  Scene_Map.prototype.closeLifeSimAction = function() {
    const win = this._lifeSimActionWindow;
    win.close();
    win.deactivate();
    if (this.clearLifeSimStaminaPreviewCost) {
      this.clearLifeSimStaminaPreviewCost();
    }
    if (this.clearLifeSimTopBarEffectPreview) {
      this.clearLifeSimTopBarEffectPreview();
    }
    if (this._lifeSimActionHelpWindow) {
      this._lifeSimActionHelpWindow.hide();
      this._lifeSimActionHelpWindow.close();
    }
    if (this._lifeSimMenuButton) {
      this._lifeSimMenuButton.visible = false;
      if (this._lifeSimMenuButton.refreshLifeSimMenuButton) {
        this._lifeSimMenuButton.refreshLifeSimMenuButton(false, 0);
      }
    }
    if (this._lifeSimStatusButton) {
      this._lifeSimStatusButton.visible = false;
      if (this._lifeSimStatusButton.refreshLifeSimStatusButton) {
        this._lifeSimStatusButton.refreshLifeSimStatusButton(false, 0);
      }
    }
    if (this._lifeSimSmartphoneButton) {
      this._lifeSimSmartphoneButton.visible = false;
      if (this._lifeSimSmartphoneButton.refreshLifeSimSmartphoneButton) {
        this._lifeSimSmartphoneButton.refreshLifeSimSmartphoneButton(false, 0);
      }
    }
  };

  // --------------------------------------------------
  // OK handler
  // --------------------------------------------------
  Scene_Map.prototype.onLifeSimActionOk = function () {
    const win = this._lifeSimActionWindow;
    const actionKey = win.currentSymbol();

    if (!isActionAllowedByTutorial(actionKey)) {
      SoundManager.playBuzzer();
      win.activate();
      return;
    }

    const Actions = LifeSim.require("Actions");
    const action = Actions.get(actionKey);

    // サブアクションがある場合は選択ウィンドウを開く
    if (action && action.hasSubActions) {
      win.close();
      win.deactivate();
      if (this.clearLifeSimStaminaPreviewCost) {
        this.clearLifeSimStaminaPreviewCost();
      }
      if (this.clearLifeSimTopBarEffectPreview) {
        this.clearLifeSimTopBarEffectPreview();
      }
      if (this._lifeSimActionHelpWindow) {
        this._lifeSimActionHelpWindow.hide();
        this._lifeSimActionHelpWindow.close();
      }
      this.openLifeSimSubActionSelect(actionKey);
      return;
    }

    const DayFlow = LifeSim.require("DayFlow");
    const Time = LifeSim.require("Time");

    const wasNight = Time.getSlot() === 2;
    const firstCommonEventId = Actions.getActionFirstCommonEventId
      ? Actions.getActionFirstCommonEventId(actionKey)
      : 0;

    const continueActionExecution = (scene = this) => {
      const currentWin = scene._lifeSimActionWindow;

      DayFlow.doAction(actionKey);

      // 各種ウィンドウ更新
      LifeSim.ui.emit("statsChanged");

      if (wasNight) {
        if (currentWin) {
          currentWin.close();
          currentWin.deactivate();
        }
        if (scene.clearLifeSimStaminaPreviewCost) {
          scene.clearLifeSimStaminaPreviewCost();
        }
        if (scene.clearLifeSimTopBarEffectPreview) {
          scene.clearLifeSimTopBarEffectPreview();
        }
        if (scene._lifeSimActionHelpWindow) {
          scene._lifeSimActionHelpWindow.hide();
          scene._lifeSimActionHelpWindow.close();
        }
      } else if (DayFlow.shouldOpenActionWindow()) {
        if (scene.openLifeSimAction) {
          scene.openLifeSimAction();
        } else {
          if (currentWin) {
            currentWin.refreshCommands();
            currentWin.open();
            currentWin.activate();
          }
          if (scene.updateLifeSimActionHelpWindow) {
            scene.updateLifeSimActionHelpWindow();
          }
        }
      } else if (currentWin) {
        currentWin.close();
        currentWin.deactivate();
      }
    };

    if (firstCommonEventId > 0 && startFirstActionCommonEvent(firstCommonEventId, continueActionExecution)) {
      win.deactivate();
      return;
    }

    win.deactivate();
    this.startLifeSimActionDecisionEffect(continueActionExecution, {
      titleText: action && action.name ? action.name : "行动中",
      pictureNames: extractActionDecisionPictureNames(action),
    });
  };

})();

