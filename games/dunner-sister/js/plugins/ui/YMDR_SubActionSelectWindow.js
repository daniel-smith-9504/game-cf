/*:
 * @target MZ
 * @plugindesc サブアクション選択ウィンドウプラグイン
 * @author yumidora
 *
 * @help YMDR_SubActionSelectWindow.js
 *
 * このプラグインはサブアクション選択ウィンドウを提供する。
 * アルバイトやHないたずらなど、複数の選択肢があるアクションで使用される。
 * 
 *
 */

(() => {
  'use strict';

  // --------------------------------------------------
  // Dependency check
  // --------------------------------------------------
  if (!window.LifeSim || !LifeSim.flags.coreReady) {
    throw new Error("LifeSim_Core is required for LifeSim_SubActionSelectWindow");
  }

  const Actions = LifeSim.require("Actions");
  const Stats = LifeSim.require("Stats");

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

  function isSubActionUnlocked(subAction) {
    const requirements = subAction && subAction.unlockKaihen;
    if (!requirements || requirements.length === 0) return true;

    const manager = LifeSim.modules.KaihenManager;
    if (!manager || typeof manager.isUnlocked !== "function") {
      return false;
    }

    return requirements.every(kaihenId => manager.isUnlocked(kaihenId));
  }

  function extractSubActionPreviewEffects(subAction) {
    const baseFavorability = subAction && subAction.favorability !== undefined
      ? subAction.favorability
      : (subAction && subAction.好感度 !== undefined ? subAction.好感度 : (subAction ? subAction.affection : 0));
    const baseKaihenPt = subAction && subAction.kaihenPt !== undefined
      ? subAction.kaihenPt
      : (subAction && subAction.改変Pt !== undefined ? subAction.改変Pt : (subAction ? subAction.kaihen_pt : 0));
    const result = {
      kaihenPt: Number(baseKaihenPt || 0),
      favorability: Number(baseFavorability || 0),
    };

    if (subAction && subAction.effects && typeof subAction.effects === "object") {
      const effectKaihenPt = subAction.effects.kaihenPt !== undefined
        ? subAction.effects.kaihenPt
        : (subAction.effects.改変Pt !== undefined ? subAction.effects.改変Pt : subAction.effects.kaihen_pt);
      if (effectKaihenPt !== undefined) {
        result.kaihenPt += Number(effectKaihenPt || 0);
      }
      const effectFavorability = subAction.effects.favorability !== undefined
        ? subAction.effects.favorability
        : (subAction.effects.好感度 !== undefined ? subAction.effects.好感度 : (subAction.effects.affection !== undefined ? subAction.effects.affection : subAction.effects.favor));
      if (effectFavorability !== undefined) {
        result.favorability += Number(effectFavorability || 0);
      }
    }

    return result;
  }

  function startFirstSubActionCommonEvent(commonEventId, onReturn) {
    const StoryScene = LifeSim.require("StoryScene");
    if (!StoryScene || typeof StoryScene.start !== "function") {
      return false;
    }

    StoryScene.start(commonEventId, { onReturn });
    return true;
  }

  // --------------------------------------------------
  // Window_LifeSimSubActionSelect
  // --------------------------------------------------
  function Window_LifeSimSubActionSelect() {
    this.initialize(...arguments);
  }

  Window_LifeSimSubActionSelect.prototype = Object.create(Window_Command.prototype);
  Window_LifeSimSubActionSelect.prototype.constructor = Window_LifeSimSubActionSelect;

  Window_LifeSimSubActionSelect.prototype.initialize = function (rect) {
    this._actionKey = null;
    this._backButtonSelected = false;
    this._lastCommandIndex = 0;
    this._backButtonSprite = null;
    this._allowClearNewOnSelect = false;
    Window_Command.prototype.initialize.call(this, rect);
    this.setBackgroundType(2);
    this.openness = 0;
    this.deactivate();
  };

  Window_LifeSimSubActionSelect.prototype.update = function() {
    Window_Command.prototype.update.call(this);
    this.updateBackButtonBlink();
  };

  Window_LifeSimSubActionSelect.prototype.updateBackButtonBlink = function() {
    const sprite = this._backButtonSprite;
    if (!sprite || !sprite.visible || !sprite.refresh) return;

    if (this._backButtonSelected) {
      const blinkCount = this._animationCount % 40;
      const blink = blinkCount < 20
        ? 1 - blinkCount / 20
        : 1 - (40 - blinkCount) / 20;
      const alpha = 0.2 + blink * 0.5;
      sprite.refresh(true, alpha);
    } else {
      sprite.refresh(false, 0);
    }
  };

  Window_LifeSimSubActionSelect.prototype.setBackButtonSprite = function(sprite) {
    this._backButtonSprite = sprite;
    this._updateBackButtonVisual();
  };

  Window_LifeSimSubActionSelect.prototype._updateBackButtonVisual = function() {
    if (this._backButtonSprite && this._backButtonSprite.refresh) {
      this._backButtonSprite.refresh(this._backButtonSelected, this._backButtonSelected ? 0.55 : 0);
    }
  };

  Window_LifeSimSubActionSelect.prototype.select = function(index) {
    this._backButtonSelected = false;
    Window_Command.prototype.select.call(this, index);
    if (this.index() >= 0) {
      this._lastCommandIndex = this.index();
    }
    this._updateBackButtonVisual();
  };

  Window_LifeSimSubActionSelect.prototype.selectBackButton = function() {
    if (this.maxItems() > 0 && this.index() >= 0) {
      this._lastCommandIndex = this.index();
    }
    this._backButtonSelected = true;
    Window_Command.prototype.select.call(this, -1);
    this._updateBackButtonVisual();
  };

  Window_LifeSimSubActionSelect.prototype.isTouchOnBackButton = function() {
    const sprite = this._backButtonSprite;
    if (!sprite || !sprite.visible) return false;
    return TouchInput.x >= sprite.x
      && TouchInput.x < sprite.x + sprite.width
      && TouchInput.y >= sprite.y
      && TouchInput.y < sprite.y + sprite.height;
  };

  Window_LifeSimSubActionSelect.prototype.setActionKey = function(actionKey) {
    this._actionKey = actionKey;
    this.refresh();
  };

  Window_LifeSimSubActionSelect.prototype.makeCommandList = function () {
    if (!this._actionKey) return;

    const action = Actions.get(this._actionKey);
    if (!action || !action.hasSubActions) return;

    action.subActions.forEach(subAction => {
      const unlocked = isSubActionUnlocked(subAction);
      const canPay = Stats.get("stamina") >= subAction.stamina;
      const isNew = unlocked && Actions.isSubActionNew && Actions.isSubActionNew(this._actionKey, subAction.key);
      const displayName = isNew ? `NEW ${subAction.name}` : subAction.name;
      this.addCommand(displayName, subAction.key, unlocked && canPay, {
        unlocked,
        canPay,
        isNew,
        baseName: subAction.name,
      });
    });
  };

  Window_LifeSimSubActionSelect.prototype._consumeCurrentNewFlag = function() {
    if (!this._allowClearNewOnSelect) return;

    const index = this.index();
    if (index < 0) return;

    const data = this.currentData();
    const subActionKey = this.currentSymbol();
    if (!data || !subActionKey || !this._actionKey || !data.ext || !data.ext.isNew) return;

    const changed = Actions.markSubActionSeen
      && Actions.markSubActionSeen(this._actionKey, subActionKey);
    if (!changed) return;

    data.ext.isNew = false;
    data.name = data.ext.baseName || data.name;
    this.redrawItem(index);
  };

  Window_LifeSimSubActionSelect.prototype.getActionKey = function() {
    return this._actionKey;
  };

  Window_LifeSimSubActionSelect.prototype.onTouchSelect = function(trigger) {
    this._doubleTouch = false;
    if (this.isCursorMovable()) {
      const backWasSelected = this._backButtonSelected;
      const lastIndex = this.index();

      if (this.isTouchOnBackButton()) {
        this.selectBackButton();
        if (!backWasSelected) {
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
      const backIsSelected = this._backButtonSelected;
      const selectionChanged = (this.index() !== lastIndex)
        || (backWasSelected !== backIsSelected);
      if (selectionChanged) {
        this.playCursorSound();
      }
    }
  };

  Window_LifeSimSubActionSelect.prototype.onTouchOk = function() {
    if (this._backButtonSelected && this.isTouchOnBackButton()) {
      this.processOk();
      return;
    }
    Window_Command.prototype.onTouchOk.call(this);
  };

  Window_LifeSimSubActionSelect.prototype.cursorRight = function(wrap) {
    if (this._backButtonSelected) {
      if (this.maxItems() > 0) {
        this.select(Math.max(0, Math.min(this._lastCommandIndex, this.maxItems() - 1)));
      }
      return;
    }
    Window_Command.prototype.cursorRight.call(this, wrap);
  };

  Window_LifeSimSubActionSelect.prototype.cursorLeft = function(wrap) {
    if (this._backButtonSelected) return;
    this.selectBackButton();
  };

  Window_LifeSimSubActionSelect.prototype.cursorDown = function(wrap) {
    if (this._backButtonSelected) {
      if (this.maxItems() > 0) {
        this.select(0);
      }
      return;
    }

    const current = this.index();
    const last = this.maxItems() - 1;
    if (current >= 0 && current === last) {
      this.selectBackButton();
      return;
    }

    Window_Command.prototype.cursorDown.call(this, false);
  };

  Window_LifeSimSubActionSelect.prototype.cursorUp = function(wrap) {
    if (this._backButtonSelected) {
      if (this.maxItems() > 0) {
        this.select(this.maxItems() - 1);
      }
      return;
    }

    const current = this.index();
    if (current === 0) {
      this.selectBackButton();
      return;
    }

    Window_Command.prototype.cursorUp.call(this, false);
  };

  Window_LifeSimSubActionSelect.prototype.processOk = function() {
    if (this._backButtonSelected) {
      this.processCancel();
      return;
    }

    this._consumeCurrentNewFlag();
    Window_Command.prototype.processOk.call(this);
  };

  Window_LifeSimSubActionSelect.prototype.itemHeight = function() {
    return this.lineHeight() + 48;
  };

  Window_LifeSimSubActionSelect.prototype.rowSpacing = function() {
    return 28;
  };

  Window_LifeSimSubActionSelect.prototype.drawItem = function(index) {
    const rect = this.itemLineRect(index);
    const data = this._list[index];
    const nameWidth = rect.width;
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

    this.changePaintOpacity(true);
  };

  Window_LifeSimSubActionSelect.prototype.drawItemBackground = function(index) {
    const rect = this.itemRect(index);
    const x = rect.x + 4;
    const y = rect.y + 4;
    const w = rect.width - 8;
    const h = rect.height - 8;
    const radius = 16;
    const color = "rgba(0, 0, 0, 0.42)";

    this._fillRoundedRect(this.contentsBack, x, y, w, h, radius, color);
  };

  Window_LifeSimSubActionSelect.prototype._fillRoundedRect = function(bitmap, x, y, w, h, r, color) {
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
  // Window_LifeSimSubActionHelp
  // --------------------------------------------------
  function Window_LifeSimSubActionHelp() {
    this.initialize(...arguments);
  }

  Window_LifeSimSubActionHelp.prototype = Object.create(Window_Base.prototype);
  Window_LifeSimSubActionHelp.prototype.constructor = Window_LifeSimSubActionHelp;

  Window_LifeSimSubActionHelp.prototype.initialize = function(rect) {
    Window_Base.prototype.initialize.call(this, rect);
    this._text = "";
    this.opacity = 0;
    this.backOpacity = 0;
    if (this._frameSprite) {
      this._frameSprite.visible = false;
    }
    this.refresh();
  };

  Window_LifeSimSubActionHelp.prototype.setText = function(text) {
    const nextText = text || "";
    if (this._text === nextText) return;
    this._text = nextText;
    this.refresh();
  };

  Window_LifeSimSubActionHelp.prototype.refresh = function() {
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

  Window_LifeSimSubActionHelp.prototype._fillRoundedRect = function(bitmap, x, y, w, h, r, color) {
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
  // Sprite_LifeSimSubActionBackButton
  // --------------------------------------------------
  function Sprite_LifeSimSubActionBackButton() {
    this.initialize(...arguments);
  }

  Sprite_LifeSimSubActionBackButton.prototype = Object.create(Sprite_Clickable.prototype);
  Sprite_LifeSimSubActionBackButton.prototype.constructor = Sprite_LifeSimSubActionBackButton;

  Sprite_LifeSimSubActionBackButton.prototype.initialize = function() {
    Sprite_Clickable.prototype.initialize.call(this);
    this.bitmap = new Bitmap(92, 40);
    this._clickHandler = null;
    this._cursorPattern = new Bitmap(this.bitmap.width, this.bitmap.height);
    this._cursorPatternReady = false;

    const windowskin = ImageManager.loadSystem("Window");
    const drawCursorPattern = () => {
      this._cursorPattern.clear();
      this._cursorPattern.blt(
        windowskin,
        96,
        96,
        48,
        48,
        0,
        0,
        this.bitmap.width,
        this.bitmap.height
      );
      this._cursorPattern.baseTexture.update();
      this._cursorPatternReady = true;
      this.refresh(false, 0);
    };

    if (windowskin.isReady()) {
      drawCursorPattern();
    } else {
      windowskin.addLoadListener(drawCursorPattern);
    }
    this.refresh();
  };

  Sprite_LifeSimSubActionBackButton.prototype.setClickHandler = function(handler) {
    this._clickHandler = handler;
  };

  Sprite_LifeSimSubActionBackButton.prototype.onClick = function() {
    if (this._clickHandler) {
      this._clickHandler();
    }
  };

  Sprite_LifeSimSubActionBackButton.prototype.refresh = function(selected = false, glowAlpha = 0) {
    const bitmap = this.bitmap;
    const ctx = bitmap.context;
    const w = bitmap.width;
    const h = bitmap.height;

    bitmap.clear();

    const radius = 10;
    ctx.save();
    ctx.fillStyle = "rgba(0, 0, 0, 0.52)";
    ctx.beginPath();
    ctx.moveTo(radius, 0);
    ctx.lineTo(w - radius, 0);
    ctx.quadraticCurveTo(w, 0, w, radius);
    ctx.lineTo(w, h - radius);
    ctx.quadraticCurveTo(w, h, w - radius, h);
    ctx.lineTo(radius, h);
    ctx.quadraticCurveTo(0, h, 0, h - radius);
    ctx.lineTo(0, radius);
    ctx.quadraticCurveTo(0, 0, radius, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    if (selected && this._cursorPatternReady) {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(radius, 0);
      ctx.lineTo(w - radius, 0);
      ctx.quadraticCurveTo(w, 0, w, radius);
      ctx.lineTo(w, h - radius);
      ctx.quadraticCurveTo(w, h, w - radius, h);
      ctx.lineTo(radius, h);
      ctx.quadraticCurveTo(0, h, 0, h - radius);
      ctx.lineTo(0, radius);
      ctx.quadraticCurveTo(0, 0, radius, 0);
      ctx.closePath();
      ctx.clip();
      ctx.globalAlpha = Math.max(0.2, Math.min(0.9, glowAlpha));
      ctx.drawImage(this._cursorPattern.canvas, 0, 0, w, h);
      ctx.restore();
    }

    if (selected) {
      ctx.save();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = `rgba(255, 255, 255, ${Math.max(0.2, Math.min(0.9, glowAlpha))})`;
      ctx.beginPath();
      ctx.moveTo(radius, 1);
      ctx.lineTo(w - radius, 1);
      ctx.quadraticCurveTo(w - 1, 1, w - 1, radius);
      ctx.lineTo(w - 1, h - radius);
      ctx.quadraticCurveTo(w - 1, h - 1, w - radius, h - 1);
      ctx.lineTo(radius, h - 1);
      ctx.quadraticCurveTo(1, h - 1, 1, h - radius);
      ctx.lineTo(1, radius);
      ctx.quadraticCurveTo(1, 1, radius, 1);
      ctx.closePath();
      ctx.stroke();
      ctx.restore();
    }

    bitmap.fontSize = 18;
    bitmap.textColor = "#ffffff";
    bitmap.outlineColor = "rgba(0, 0, 0, 0.65)";
    bitmap.outlineWidth = 3;
    bitmap.drawText("返回", 0, 6, w, 28, "center");
    bitmap.baseTexture.update();
  };

  // --------------------------------------------------
  // Scene_Map hook
  // --------------------------------------------------
  Scene_Map.prototype.createLifeSimSubActionSelectWindow = function() {
    const topOffset = this.lifeSimTopBarHeight ? this.lifeSimTopBarHeight() : 0;
    const extraItemHeight = 48;
    const windowHeight = this.calcWindowHeight(6, true) + extraItemHeight * 6;
    const rect = new Rectangle(0, topOffset + 100, 300, windowHeight);
    this._lifeSimSubActionSelectWindow = new Window_LifeSimSubActionSelect(rect);

    this._lifeSimSubActionSelectWindow.setHandler("cancel", this.closeLifeSimSubActionSelect.bind(this));
    this._lifeSimSubActionSelectWindow.setHandler("ok", this.onLifeSimSubActionSelectOk.bind(this));

    // 選択変更時のコールバックを設定
    const originalSelect = this._lifeSimSubActionSelectWindow.select.bind(this._lifeSimSubActionSelectWindow);
    this._lifeSimSubActionSelectWindow.select = (index) => {
      originalSelect(index);
      this.updateSubActionHelpWindow();
    };

    this.addWindow(this._lifeSimSubActionSelectWindow);
    this.createLifeSimSubActionSelectHelpWindow();
    this.createLifeSimSubActionBackButton();
    this._updateLifeSimSubActionHelpWindowPosition();
    this._updateLifeSimSubActionBackButtonPosition();
  };

  Scene_Map.prototype.createLifeSimSubActionSelectHelpWindow = function() {
    const actionWindow = this._lifeSimSubActionSelectWindow;
    const wx = actionWindow.x + actionWindow.width + 12;
    const wh = this.calcWindowHeight(3, false);
    const wy = Math.floor((Graphics.boxHeight - wh) / 2);
    const menuButtonReserveWidth = 120;
    const ww = Math.max(220, Graphics.boxWidth - wx - menuButtonReserveWidth);
    const rect = new Rectangle(wx, wy, ww, wh);
    this._lifeSimSubActionSelectHelpWindow = new Window_LifeSimSubActionHelp(rect);
    this._lifeSimSubActionSelectHelpWindow.openness = 0;
    this._lifeSimSubActionSelectHelpWindow.hide();
    this.addWindow(this._lifeSimSubActionSelectHelpWindow);
  };

  Scene_Map.prototype.createLifeSimSubActionBackButton = function() {
    const button = new Sprite_LifeSimSubActionBackButton();
    button.visible = false;
    button.setClickHandler(this.onLifeSimSubActionBackButtonClick.bind(this));
    this._lifeSimSubActionBackButton = button;
    this.addChild(button);

    if (this._lifeSimSubActionSelectWindow) {
      this._lifeSimSubActionSelectWindow.setBackButtonSprite(button);
    }
  };

  Scene_Map.prototype.onLifeSimSubActionBackButtonClick = function() {
    const win = this._lifeSimSubActionSelectWindow;
    if (win && win.active && win.isCancelEnabled()) {
      win.processCancel();
      return;
    }

    SoundManager.playCancel();
    this.closeLifeSimSubActionSelect();
  };

  Scene_Map.prototype._formatSubActionInfo = function(action, subAction) {
    if (!subAction) return "";

    const staminaCost = Number(subAction.stamina || 0);

    const statLabelMap = {
      stamina: "体力",
      kaihenPt: "改変Pt",
      favorability: "好感度",
      skill: "技能",
    };

    const effectEntries = [];
    const appendEffect = (key, value) => {
      if (value === undefined || value === null) return;
      const num = Number(value);
      if (!Number.isFinite(num) || num === 0) return;
      const label = statLabelMap[key] || key;
      const sign = num > 0 ? "+" : "";
      effectEntries.push(`${label} ${sign}${num}`);
    };

    appendEffect("kaihenPt", subAction.kaihenPt);
    appendEffect("favorability", subAction.favorability);
    appendEffect("skill", subAction.skill);

    if (subAction.effects && typeof subAction.effects === "object") {
      Object.entries(subAction.effects).forEach(([key, value]) => {
        appendEffect(key, value);
      });
    }

    const effectText = effectEntries.length > 0 ? effectEntries.join(" / ") : "无";
    return `消耗体力：${staminaCost}  効果：${effectText}`;
  };

  Scene_Map.prototype._updateLifeSimSubActionHelpWindowPosition = function() {
    const win = this._lifeSimSubActionSelectWindow;
    const help = this._lifeSimSubActionSelectHelpWindow;
    if (!win || !help) return;

    help.x = win.x + win.width + 12;
    help.y = Math.floor((Graphics.boxHeight - help.height) / 2);
  };

  Scene_Map.prototype._updateLifeSimSubActionBackButtonPosition = function() {
    const win = this._lifeSimSubActionSelectWindow;
    const button = this._lifeSimSubActionBackButton;
    if (!win || !button) return;

    button.x = win.x + 8;
    button.y = win.y - 12;
  };

  Scene_Map.prototype._startLifeSimSubActionSlideIn = function() {
    const win = this._lifeSimSubActionSelectWindow;
    if (!win) return;

    const targetX = 0;
    const startX = Graphics.boxWidth + 24;
    win.x = startX;

    this._lifeSimSubActionSlide = {
      active: true,
      frame: 0,
      duration: 18,
      startX,
      targetX,
    };

    this._updateLifeSimSubActionBackButtonPosition();
  };

  Scene_Map.prototype.updateLifeSimSubActionSlideIn = function() {
    const state = this._lifeSimSubActionSlide;
    const win = this._lifeSimSubActionSelectWindow;
    if (!state || !state.active || !win) return;

    state.frame += 1;
    const t = Math.min(1, state.frame / state.duration);
    const eased = 1 - Math.pow(1 - t, 3);
    win.x = Math.round(state.startX + (state.targetX - state.startX) * eased);

    this._updateLifeSimSubActionBackButtonPosition();
    this._updateLifeSimSubActionHelpWindowPosition();

    if (t >= 1) {
      win.x = state.targetX;
      state.active = false;
      win.activate();
      this._updateLifeSimSubActionBackButtonPosition();
      this._updateLifeSimSubActionHelpWindowPosition();
    }
  };

  Scene_Map.prototype._startLifeSimActionReturnSlideIn = function() {
    const win = this._lifeSimActionWindow;
    if (!win) return;

    const targetX = 0;
    const startX = -win.width - 24;
    win.x = startX;
    win.deactivate();

    this._lifeSimActionReturnSlide = {
      active: true,
      frame: 0,
      duration: 18,
      startX,
      targetX,
    };

    if (this._updateLifeSimActionHelpWindowPosition) {
      this._updateLifeSimActionHelpWindowPosition();
    }
  };

  Scene_Map.prototype.updateLifeSimActionReturnSlideIn = function() {
    const state = this._lifeSimActionReturnSlide;
    const win = this._lifeSimActionWindow;
    if (!state || !state.active || !win) return;

    state.frame += 1;
    const t = Math.min(1, state.frame / state.duration);
    const eased = 1 - Math.pow(1 - t, 3);
    win.x = Math.round(state.startX + (state.targetX - state.startX) * eased);

    if (this._updateLifeSimActionHelpWindowPosition) {
      this._updateLifeSimActionHelpWindowPosition();
    }

    if (t >= 1) {
      win.x = state.targetX;
      state.active = false;
      if (win.isOpen()) {
        win.activate();
      }
      if (this._updateLifeSimActionHelpWindowPosition) {
        this._updateLifeSimActionHelpWindowPosition();
      }
    }
  };

  Scene_Map.prototype.updateSubActionHelpWindow = function() {
    const win = this._lifeSimSubActionSelectWindow;
    const actionKey = win.getActionKey();
    const subActionKey = win.currentSymbol();

    this._updateLifeSimSubActionHelpWindowPosition();
    this._updateLifeSimSubActionBackButtonPosition();
    
    if (!actionKey || !subActionKey) {
      if (this.clearLifeSimStaminaPreviewCost) {
        this.clearLifeSimStaminaPreviewCost();
      }
      if (this.clearLifeSimTopBarEffectPreview) {
        this.clearLifeSimTopBarEffectPreview();
      }
      this._lifeSimSubActionSelectHelpWindow.setText("请选择子行动");
      return;
    }

    const action = Actions.get(actionKey);
    if (!action || !action.hasSubActions) {
      if (this.clearLifeSimStaminaPreviewCost) {
        this.clearLifeSimStaminaPreviewCost();
      }
      if (this.clearLifeSimTopBarEffectPreview) {
        this.clearLifeSimTopBarEffectPreview();
      }
      this._lifeSimSubActionSelectHelpWindow.setText("请选择子行动");
      return;
    }

    const subAction = action.subActions.find(sa => sa.key === subActionKey);
    if (subAction) {
      const staminaCost = Number(subAction.stamina || 0);
      const staminaRecover = subAction.effects && typeof subAction.effects === "object"
        ? Math.max(0, Number(subAction.effects.stamina || 0))
        : 0;
      if (this.setLifeSimStaminaPreview) {
        this.setLifeSimStaminaPreview(staminaCost, staminaRecover);
      } else if (this.setLifeSimStaminaPreviewCost) {
        this.setLifeSimStaminaPreviewCost(staminaCost);
      }
      if (this.setLifeSimTopBarEffectPreview) {
        this.setLifeSimTopBarEffectPreview(extractSubActionPreviewEffects(subAction));
      }
      const currentData = win.currentData ? win.currentData() : null;
      if (currentData && currentData.ext && currentData.ext.unlocked === false) {
        if (this.clearLifeSimTopBarEffectPreview) {
          this.clearLifeSimTopBarEffectPreview();
        }
        const reqText = makeRequiredKaihenText(subAction.unlockKaihen);
        this._lifeSimSubActionSelectHelpWindow.setText(`现在还无法选择\n${reqText}`);
        return;
      }
      const infoText = this._formatSubActionInfo(action, subAction);
      this._lifeSimSubActionSelectHelpWindow.setText(`${subAction.description}\n${infoText}`);
    } else {
      if (this.clearLifeSimStaminaPreviewCost) {
        this.clearLifeSimStaminaPreviewCost();
      }
      if (this.clearLifeSimTopBarEffectPreview) {
        this.clearLifeSimTopBarEffectPreview();
      }
      this._lifeSimSubActionSelectHelpWindow.setText("请选择子行动");
    }
  };

  // --------------------------------------------------
  // Open / Close
  // --------------------------------------------------
  Scene_Map.prototype.openLifeSimSubActionSelect = function(actionKey) {
    const win = this._lifeSimSubActionSelectWindow;
    win.setActionKey(actionKey);
    win._allowClearNewOnSelect = false;
    win.select(0);
    win._allowClearNewOnSelect = true;
    win.open();
    win.deactivate();

    this._startLifeSimSubActionSlideIn();
    
    this._lifeSimSubActionSelectHelpWindow.show();
    this._lifeSimSubActionSelectHelpWindow.open();
    if (this._lifeSimSubActionBackButton) {
      this._lifeSimSubActionBackButton.show();
      this._lifeSimSubActionBackButton.visible = true;
      this._updateLifeSimSubActionBackButtonPosition();
    }
    this.updateSubActionHelpWindow();
  };

  Scene_Map.prototype.closeLifeSimSubActionSelect = function() {
    const win = this._lifeSimSubActionSelectWindow;
    if (this._lifeSimSubActionSlide) {
      this._lifeSimSubActionSlide.active = false;
    }
    win.close();
    win.deactivate();
    
    this._lifeSimSubActionSelectHelpWindow.hide();
    this._lifeSimSubActionSelectHelpWindow.close();
    if (this.clearLifeSimStaminaPreviewCost) {
      this.clearLifeSimStaminaPreviewCost();
    }
    if (this.clearLifeSimTopBarEffectPreview) {
      this.clearLifeSimTopBarEffectPreview();
    }
    if (this._lifeSimSubActionBackButton) {
      this._lifeSimSubActionBackButton.hide();
      this._lifeSimSubActionBackButton.visible = false;
    }
    
    // ActionWindowに戻る
    this.openLifeSimAction();
    this._startLifeSimActionReturnSlideIn();
  };

  // --------------------------------------------------
  // OK handler
  // --------------------------------------------------
  Scene_Map.prototype.onLifeSimSubActionSelectOk = function () {
    const win = this._lifeSimSubActionSelectWindow;
    const actionKey = win.getActionKey();
    const subActionKey = win.currentSymbol();

    const action = Actions.get(actionKey);
    const subAction = action && Array.isArray(action.subActions)
      ? action.subActions.find(item => item.key === subActionKey)
      : null;

    const DayFlow = LifeSim.require("DayFlow");
    const Time = LifeSim.require("Time");

    const wasNight = Time.getSlot() === 2;
    const firstCommonEventId = Actions.getSubActionFirstCommonEventId
      ? Actions.getSubActionFirstCommonEventId(actionKey, subActionKey)
      : 0;

    const runSubAction = (scene = this) => {
      const currentWin = scene._lifeSimSubActionSelectWindow;

      // サブアクション実行
      const success = Actions.executeSubAction(actionKey, subActionKey);
      if (!success) {
        if (currentWin) {
          currentWin.activate();
        }
        return;
      }

      // 時間進行
      DayFlow._afterAction();

      // 各種ウィンドウ更新
      LifeSim.ui.emit("timeChanged");
      LifeSim.ui.emit("statsChanged");

      // ウィンドウを閉じる
      if (currentWin) {
        currentWin.close();
        currentWin.deactivate();
      }
      if (scene._lifeSimSubActionSlide) {
        scene._lifeSimSubActionSlide.active = false;
      }
      if (scene._lifeSimSubActionSelectHelpWindow) {
        scene._lifeSimSubActionSelectHelpWindow.hide();
        scene._lifeSimSubActionSelectHelpWindow.close();
      }
      if (scene.clearLifeSimStaminaPreviewCost) {
        scene.clearLifeSimStaminaPreviewCost();
      }
      if (scene.clearLifeSimTopBarEffectPreview) {
        scene.clearLifeSimTopBarEffectPreview();
      }
      if (scene._lifeSimSubActionBackButton) {
        scene._lifeSimSubActionBackButton.hide();
        scene._lifeSimSubActionBackButton.visible = false;
      }

      if (!wasNight && DayFlow.shouldOpenActionWindow()) {
        scene.openLifeSimAction();
      }
    };

    if (firstCommonEventId > 0 && startFirstSubActionCommonEvent(firstCommonEventId, runSubAction)) {
      win.deactivate();
      return;
    }

    win.deactivate();
    if (this.startLifeSimActionDecisionEffect) {
      this.startLifeSimActionDecisionEffect(runSubAction, {
        titleText: subAction && subAction.name
          ? subAction.name
          : (action && action.name ? action.name : "行動中"),
        pictureNames: (subAction && subAction.pictureNames)
          || (action && action.pictureNames)
          || [],
        pictureName: (subAction && subAction.pictureName) || (action && action.pictureName) || "",
      });
    } else {
      runSubAction();
    }
  };

  window.Window_LifeSimSubActionSelect = Window_LifeSimSubActionSelect;

  const _Scene_Map_update = Scene_Map.prototype.update;
  Scene_Map.prototype.update = function() {
    _Scene_Map_update.call(this);
    this.updateLifeSimSubActionSlideIn();
    this.updateLifeSimActionReturnSlideIn();
  };

})();
