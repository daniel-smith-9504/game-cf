/*:
 * @target MZ
 * @plugindesc エンディングボタンとエンディング再生を管理するプラグイン
 * @author yumidora
 *
 * @help YMDR_EndingUI.js
 *
 * dataEx/LifeSimEndings.json の requiredEventId に指定したイベント実行後、
 * メイン画面にエンディングボタンを表示する。
 * 前提イベントは LifeSimEvents.json 側で once: true にすること。
 */

(() => {
  'use strict';

  if (!window.LifeSim || !LifeSim.flags.coreReady) {
    throw new Error("LifeSim_Core is required for LifeSim_EndingUI");
  }

  const EventsManager = LifeSim.require("EventsManager");
  const Stats = LifeSim.require("Stats");
  const ENDING_DATA_PATH = "dataEx/LifeSimEndings.json";
  const FAVORABILITY_REQUIRED = 100;

  function validateConfig(config) {
    if (!config || typeof config !== "object" || Array.isArray(config)) {
      throw new Error("[LifeSim_EndingUI] invalid schema: root must be object");
    }
    if (typeof config.requiredEventId !== "string" || config.requiredEventId.length === 0) {
      throw new Error("[LifeSim_EndingUI] invalid schema: requiredEventId must be string");
    }
    if (!Number.isInteger(config.commonEventId) || config.commonEventId <= 0) {
      throw new Error("[LifeSim_EndingUI] invalid schema: commonEventId must be positive integer");
    }
    if (config.buttonText !== undefined && typeof config.buttonText !== "string") {
      throw new Error("[LifeSim_EndingUI] invalid schema: buttonText must be string");
    }
    if (config.confirmText !== undefined && typeof config.confirmText !== "string") {
      throw new Error("[LifeSim_EndingUI] invalid schema: confirmText must be string");
    }
    if (config.lockedText !== undefined && typeof config.lockedText !== "string") {
      throw new Error("[LifeSim_EndingUI] invalid schema: lockedText must be string");
    }

    const requiredEvent = EventsManager.getEventById(config.requiredEventId);
    if (!requiredEvent) {
      throw new Error(`[LifeSim_EndingUI] required event not found: ${config.requiredEventId}`);
    }
    if (!requiredEvent.once) {
      throw new Error(`[LifeSim_EndingUI] required event must have once:true: ${config.requiredEventId}`);
    }
  }

  const endingConfig = LifeSim.utils.loadJsonSync(ENDING_DATA_PATH, "LifeSim_EndingUI");
  validateConfig(endingConfig);

  const EndingManager = {
    config() {
      return endingConfig;
    },

    isUnlocked() {
      return EventsManager.hasExecutedOnce(endingConfig.requiredEventId);
    },

    canView() {
      return Stats.get("favorability") >= FAVORABILITY_REQUIRED;
    },

    lockedText() {
      return endingConfig.lockedText || `查看结局需要好感度${FAVORABILITY_REQUIRED}。`;
    },
  };

  LifeSim.register("EndingManager", EndingManager);

  function drawRoundedRect(context, x, y, width, height, radius, color) {
    const r = Math.min(radius, Math.floor(Math.min(width, height) / 2));
    context.save();
    context.fillStyle = color;
    context.beginPath();
    context.moveTo(x + r, y);
    context.lineTo(x + width - r, y);
    context.quadraticCurveTo(x + width, y, x + width, y + r);
    context.lineTo(x + width, y + height - r);
    context.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
    context.lineTo(x + r, y + height);
    context.quadraticCurveTo(x, y + height, x, y + height - r);
    context.lineTo(x, y + r);
    context.quadraticCurveTo(x, y, x + r, y);
    context.closePath();
    context.fill();
    context.restore();
  }

  function createEndingButton(scene) {
    const smartphoneButton = scene._lifeSimSmartphoneButton;
    const menuButton = scene._lifeSimMenuButton;
    if (!smartphoneButton) return null;

    const width = smartphoneButton.width || 290;
    const height = smartphoneButton.height || 80;
    const gap = 14;
    const bitmap = new Bitmap(width, height);
    const sprite = new Sprite(bitmap);
    const buttonGroupWidth = smartphoneButton.width + gap + (menuButton ? menuButton.width : 0);
    sprite.x = smartphoneButton.x + Math.floor((buttonGroupWidth - width) / 2);
    sprite.y = smartphoneButton.y - height - gap;
    sprite.visible = false;
    sprite._endingSelected = false;

    const cursorPattern = new Bitmap(width, height);
    const windowskin = ImageManager.loadSystem("Window");
    const drawCursorPattern = () => {
      cursorPattern.clear();
      cursorPattern.blt(windowskin, 96, 96, 48, 48, 0, 0, width, height);
      cursorPattern.baseTexture.update();
      sprite._lifeSimCursorPatternReady = true;
      if (sprite.refreshLifeSimEndingButton) {
        sprite.refreshLifeSimEndingButton(false, 0);
      }
    };

    sprite._lifeSimCursorPatternReady = false;
    if (windowskin.isReady()) {
      drawCursorPattern();
    } else {
      windowskin.addLoadListener(drawCursorPattern);
    }

    sprite.refreshLifeSimEndingButton = function(selected, ringAlpha = 0) {
      bitmap.clear();
      const context = bitmap.context;
      drawRoundedRect(context, 2, 2, width - 4, height - 4, 20, "rgba(0,0,0,0.42)");

      if (selected && sprite._lifeSimCursorPatternReady) {
        context.save();
        context.beginPath();
        const radius = 20;
        context.moveTo(radius, 2);
        context.lineTo(width - radius, 2);
        context.quadraticCurveTo(width - 2, 2, width - 2, radius);
        context.lineTo(width - 2, height - radius);
        context.quadraticCurveTo(width - 2, height - 2, width - radius, height - 2);
        context.lineTo(radius, height - 2);
        context.quadraticCurveTo(2, height - 2, 2, height - radius);
        context.lineTo(2, radius);
        context.quadraticCurveTo(2, 2, radius, 2);
        context.closePath();
        context.clip();
        context.globalAlpha = ringAlpha;
        context.drawImage(cursorPattern.canvas, -1, -1, width + 2, height + 2);
        context.restore();
      }

      context.save();
      context.beginPath();
      const borderRadius = 20;
      context.moveTo(borderRadius, 2);
      context.lineTo(width - borderRadius, 2);
      context.quadraticCurveTo(width - 2, 2, width - 2, borderRadius);
      context.lineTo(width - 2, height - borderRadius);
      context.quadraticCurveTo(width - 2, height - 2, width - borderRadius, height - 2);
      context.lineTo(borderRadius, height - 2);
      context.quadraticCurveTo(2, height - 2, 2, height - borderRadius);
      context.lineTo(2, borderRadius);
      context.quadraticCurveTo(2, 2, borderRadius, 2);
      context.closePath();
      context.lineWidth = 2.5;
      context.strokeStyle = "rgba(255,255,255,0.85)";
      context.stroke();
      context.restore();

      bitmap.fontSize = 22;
      bitmap.textColor = "rgba(255,255,255,0.95)";
      bitmap.outlineColor = "rgba(0,0,0,0.68)";
      bitmap.outlineWidth = 3;
      bitmap.drawText(endingConfig.buttonText || "结局", 12, 25, width - 24, 30, "center");
      bitmap.baseTexture.update();
    };

    sprite.refreshLifeSimEndingButton(false, 0);
    scene._lifeSimEndingButton = sprite;
    scene.addChild(sprite);
    return sprite;
  }

  function isTouchOnEndingButton(window) {
    const sprite = window._endingButtonSprite;
    if (!sprite || !sprite.visible) return false;
    return TouchInput.x >= sprite.x
      && TouchInput.x <= sprite.x + sprite.width
      && TouchInput.y >= sprite.y
      && TouchInput.y <= sprite.y + sprite.height;
  }

  function showEndingLockedMessage(scene) {
    if (scene._lifeSimEndingLockedWindow) return;

    const width = Math.min(520, Graphics.boxWidth - 40);
    const height = 150;
    const rect = new Rectangle(
      Math.floor((Graphics.boxWidth - width) / 2),
      Math.floor((Graphics.boxHeight - height) / 2),
      width,
      height
    );
    const window = new Window_Command(rect);
    const closeWindow = () => {
      window.close();
      window.deactivate();
      if (window.parent) {
        window.parent.removeChild(window);
      }
      scene._lifeSimEndingLockedWindow = null;
      scene._lifeSimActionWindow.activate();
    };
    const originalMakeCommandList = window.makeCommandList;
    window.makeCommandList = function() {
      originalMakeCommandList.call(this);
      this.addCommand("关闭", "close");
    };
    window._endingMessage = EndingManager.lockedText();
    window.maxCols = function() {
      return 1;
    };
    window.itemRect = function(index) {
      const itemRect = Window_Command.prototype.itemRect.call(this, index);
      itemRect.y += 42;
      return itemRect;
    };
    const originalDrawAllItems = window.drawAllItems;
    window.drawAllItems = function() {
      this.contents.clear();
      this.drawText(this._endingMessage, 0, 4, this.innerWidth, 32, "center");
      originalDrawAllItems.call(this);
    };
    window.setHandler("close", closeWindow);
    window.setHandler("cancel", closeWindow);
    window.clearCommandList();
    window.makeCommandList();
    window.refresh();
    scene._lifeSimEndingLockedWindow = window;
    scene.addWindow(window);
    window.open();
    window.select(0);
    window.activate();
  }

  function createEndingConfirmWindow(scene) {
    const width = Math.min(520, Graphics.boxWidth - 40);
    const height = 150;
    const rect = new Rectangle(
      Math.floor((Graphics.boxWidth - width) / 2),
      Math.floor((Graphics.boxHeight - height) / 2),
      width,
      height
    );
    const window = new Window_Command(rect);
    const message = endingConfig.confirmText || "要查看结局吗？";
    const originalMakeCommandList = window.makeCommandList;
    window.makeCommandList = function() {
      originalMakeCommandList.call(this);
      this.addCommand("是", "yes");
      this.addCommand("否", "no");
    };
    window._endingMessage = message;
    window.maxCols = function() {
      return 2;
    };
    window.itemRect = function(index) {
      const itemRect = Window_Command.prototype.itemRect.call(this, index);
      itemRect.y += 42;
      return itemRect;
    };
    const originalDrawAllItems = window.drawAllItems;
    window.drawAllItems = function() {
      this.contents.clear();
      this.drawText(this._endingMessage, 0, 4, this.innerWidth, 32, "center");
      originalDrawAllItems.call(this);
    };
    window.setHandler("yes", () => {
      scene.closeLifeSimEndingConfirm();
      scene.startLifeSimEnding();
    });
    window.setHandler("no", () => {
      scene.closeLifeSimEndingConfirm();
      scene._lifeSimActionWindow.activate();
    });
    window.setHandler("cancel", () => {
      scene.closeLifeSimEndingConfirm();
      scene._lifeSimActionWindow.activate();
    });
    window.clearCommandList();
    window.makeCommandList();
    window.refresh();
    scene._lifeSimEndingConfirmWindow = window;
    scene.addWindow(window);
    window.open();
    window.select(0);
    window.activate();
  }

  const _Scene_Map_createLifeSimActionWindow = Scene_Map.prototype.createLifeSimActionWindow;
  Scene_Map.prototype.createLifeSimActionWindow = function() {
    _Scene_Map_createLifeSimActionWindow.call(this);

    const actionWindow = this._lifeSimActionWindow;
    const endingButton = createEndingButton(this);
    if (!actionWindow || !endingButton) return;

    actionWindow._endingButtonSprite = endingButton;
    actionWindow._endingButtonSelected = false;
    actionWindow.setEndingButtonSprite = function(sprite) {
      this._endingButtonSprite = sprite;
      this._updateEndingButtonVisual();
    };
    actionWindow._updateEndingButtonVisual = function() {
      if (this._endingButtonSprite && this._endingButtonSprite.refreshLifeSimEndingButton) {
        const ringAlpha = this._makeMenuRingAlpha ? this._makeMenuRingAlpha() : 0.8;
        this._endingButtonSprite.refreshLifeSimEndingButton(this._endingButtonSelected, ringAlpha);
      }
    };

    const clearEndingSelection = function() {
      this._endingButtonSelected = false;
      this._updateEndingButtonVisual();
    };

    const originalSelectMenuButton = actionWindow.selectMenuButton;
    actionWindow.selectMenuButton = function() {
      clearEndingSelection.call(this);
      originalSelectMenuButton.call(this);
    };

    const originalSelectStatusButton = actionWindow.selectStatusButton;
    actionWindow.selectStatusButton = function() {
      clearEndingSelection.call(this);
      originalSelectStatusButton.call(this);
    };

    const originalSelectSmartphoneButton = actionWindow.selectSmartphoneButton;
    actionWindow.selectSmartphoneButton = function() {
      clearEndingSelection.call(this);
      originalSelectSmartphoneButton.call(this);
    };

    actionWindow.selectEndingButton = function() {
      if (this.maxItems() > 0 && this.index() >= 0) {
        this._lastCommandIndex = this.index();
      }
      this._endingButtonSelected = true;
      this._menuButtonSelected = false;
      this._statusButtonSelected = false;
      this._smartphoneButtonSelected = false;
      Window_Command.prototype.select.call(this, -1);
      this._updateMenuButtonVisual();
      this._updateStatusButtonVisual();
      this._updateSmartphoneButtonVisual();
      this._updateEndingButtonVisual();
    };

    const originalSelect = actionWindow.select;
    actionWindow.select = function(index) {
      this._endingButtonSelected = false;
      originalSelect.call(this, index);
      this._updateEndingButtonVisual();
    };

    const originalUpdate = actionWindow.update;
    actionWindow.update = function() {
      originalUpdate.call(this);
      this._updateEndingButtonVisual();
    };

    const originalRefreshCommands = actionWindow.refreshCommands;
    actionWindow.refreshCommands = function() {
      originalRefreshCommands.call(this);
      this.updateLifeSimEndingButtonVisibility();
    };

    actionWindow.isTouchOnEndingButton = function() {
      return isTouchOnEndingButton(this);
    };

    const originalOnTouchSelect = actionWindow.onTouchSelect;
    actionWindow.onTouchSelect = function(trigger) {
      if (this.isTouchOnEndingButton()) {
        const wasSelected = this._endingButtonSelected;
        this.selectEndingButton();
        if (!wasSelected) this.playCursorSound();
        return;
      }
      originalOnTouchSelect.call(this, trigger);
    };

    const originalOnTouchOk = actionWindow.onTouchOk;
    actionWindow.onTouchOk = function() {
      if (this._endingButtonSelected && this.isTouchOnEndingButton()) {
        this.processOk();
        return;
      }
      originalOnTouchOk.call(this);
    };

    const originalProcessOk = actionWindow.processOk;
    actionWindow.processOk = function() {
      if (this._endingButtonSelected) {
        this.playOkSound();
        this.updateInputData();
        this.deactivate();
        this.callHandler("ending");
        return;
      }
      originalProcessOk.call(this);
    };

    const originalCursorRight = actionWindow.cursorRight;
    actionWindow.cursorRight = function(wrap) {
      if (this._endingButtonSelected) {
        return;
      }
      originalCursorRight.call(this, wrap);
    };

    const originalCursorLeft = actionWindow.cursorLeft;
    actionWindow.cursorLeft = function(wrap) {
      if (this._endingButtonSelected) {
        if (this.maxItems() > 0) {
          this.select(this.maxItems() - 1);
          this.playCursorSound();
        }
        return;
      }
      originalCursorLeft.call(this, wrap);
    };

    const originalCursorDown = actionWindow.cursorDown;
    actionWindow.cursorDown = function(wrap) {
      if (this._endingButtonSelected) {
        this.selectSmartphoneButton();
        this.playCursorSound();
        return;
      }
      if (!this._menuButtonSelected
        && !this._smartphoneButtonSelected
        && this.index() === this.maxItems() - 1
        && this.maxItems() > 0) {
        this.select(0);
        this.playCursorSound();
        return;
      }
      originalCursorDown.call(this, wrap);
    };

    const originalCursorUp = actionWindow.cursorUp;
    actionWindow.cursorUp = function(wrap) {
      if (this._endingButtonSprite.visible && (this._menuButtonSelected || this._smartphoneButtonSelected)) {
        this.selectEndingButton();
        this.playCursorSound();
        return;
      }
      if (this._endingButtonSprite.visible
        && !this._endingButtonSelected
        && !this._menuButtonSelected
        && !this._smartphoneButtonSelected
        && this.index() === 0) {
        if (this.maxItems() > 0) {
          this.select(this.maxItems() - 1);
          this.playCursorSound();
        }
        return;
      }
      if (!this._endingButtonSelected
        && !this._menuButtonSelected
        && !this._smartphoneButtonSelected
        && this.index() === 0
        && this.maxItems() > 0) {
        this.select(this.maxItems() - 1);
        this.playCursorSound();
        return;
      }
      originalCursorUp.call(this, wrap);
    };

    actionWindow.setHandler("ending", () => {
      if (!EndingManager.canView()) {
        showEndingLockedMessage(SceneManager._scene);
        actionWindow.activate();
        return;
      }
      actionWindow.deactivate();
      createEndingConfirmWindow(SceneManager._scene);
    });

    actionWindow.updateLifeSimEndingButtonVisibility = () => {
      const visible = EndingManager.isUnlocked();
      endingButton.visible = visible;
      if (!visible && actionWindow._endingButtonSelected) {
        actionWindow.select(0);
      }
      actionWindow._updateEndingButtonVisual();
    };
    actionWindow.updateLifeSimEndingButtonVisibility();
  };

  const _Scene_Map_openLifeSimAction = Scene_Map.prototype.openLifeSimAction;
  Scene_Map.prototype.openLifeSimAction = function() {
    _Scene_Map_openLifeSimAction.call(this);
    if (this._lifeSimActionWindow && this._lifeSimActionWindow.updateLifeSimEndingButtonVisibility) {
      this._lifeSimActionWindow.updateLifeSimEndingButtonVisibility();
    }
  };

  const _Scene_Map_closeLifeSimAction = Scene_Map.prototype.closeLifeSimAction;
  Scene_Map.prototype.closeLifeSimAction = function() {
    _Scene_Map_closeLifeSimAction.call(this);
    if (this._lifeSimEndingButton) {
      this._lifeSimEndingButton.visible = false;
    }
  };

  Scene_Map.prototype.closeLifeSimEndingConfirm = function() {
    const window = this._lifeSimEndingConfirmWindow;
    if (!window) return;
    window.close();
    window.deactivate();
    if (window.parent) {
      window.parent.removeChild(window);
    }
    this._lifeSimEndingConfirmWindow = null;
  };

  Scene_Map.prototype.startLifeSimEnding = function() {
    const StoryScene = LifeSim.require("StoryScene");
    if (!StoryScene || typeof StoryScene.start !== "function") {
      $gameMessage.add("无法播放结局。");
      this._lifeSimActionWindow.activate();
      return;
    }

    this.closeLifeSimAction();
    StoryScene.start(endingConfig.commonEventId, {
      onReturn: () => {
        if (this.openLifeSimAction) {
          this.openLifeSimAction();
        }
      },
    });
  };

  LifeSim.ui.on("statsChanged", () => {
    const scene = SceneManager._scene;
    if (scene && scene._lifeSimActionWindow && scene._lifeSimActionWindow.updateLifeSimEndingButtonVisibility) {
      scene._lifeSimActionWindow.updateLifeSimEndingButtonVisibility();
    }
  });
})();
