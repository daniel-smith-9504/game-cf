/*:
 * @target MZ
 * @plugindesc スマホUI管理プラグイン
 * @author yumidora
 *
 * @help YMDR_SmartphoneUI.js
 *
 * 画面右下のスマホボタンと、スマホ専用シーン表示を管理する。
 * YMDR_ActionWindow の後に読み込むこと。
 */

(() => {
  'use strict';

  if (!window.LifeSim || !LifeSim.flags.coreReady) {
    throw new Error("LifeSim_Core is required for LifeSim_SmartphoneUI");
  }

  function normalizeTutorialAllowedSmartphoneCommands(value) {
    if (Array.isArray(value)) {
      const list = value
        .map(item => String(item || '').trim())
        .filter(item => item.length > 0);
      return list.length > 0 ? list : [];
    }
    return null;
  }

  function getTutorialAllowedSmartphoneCommandSet() {
    if (!$gameSystem) return null;
    const normalized = normalizeTutorialAllowedSmartphoneCommands($gameSystem._lifeSimTutorialAllowedSmartphoneCommands);
    if (normalized === null) return null;
    return new Set(normalized);
  }

  function isTutorialSmartphoneCommandAllowed(symbol) {
    const set = getTutorialAllowedSmartphoneCommandSet();
    if (!set) return true;
    return set.has(String(symbol || ''));
  }

  function isTutorialSmartphoneButtonEnabled() {
    if (!$gameSystem) return true;
    const value = $gameSystem._lifeSimTutorialSmartphoneButtonEnabled;
    if (value === undefined || value === null) return true;
    return !!value;
  }

  function getKaihenManagerSafe() {
    if (!window.LifeSim) return null;
    if (LifeSim.modules && LifeSim.modules.KaihenManager) {
      return LifeSim.modules.KaihenManager;
    }
    try {
      return LifeSim.require('KaihenManager');
    } catch (_error) {
      return null;
    }
  }

  function hasAvailableKaihenForNewLabel() {
    if (!isTutorialSmartphoneButtonEnabled()) return false;

    const manager = getKaihenManagerSafe();
    if (!manager) return false;

    if (typeof manager.listAvailable === 'function') {
      const list = manager.listAvailable();
      return Array.isArray(list) && list.length > 0;
    }

    if (typeof manager.getAll === 'function' && typeof manager.canUnlock === 'function') {
      return manager.getAll().some(kaihen => kaihen && manager.canUnlock(kaihen.id));
    }

    return false;
  }

  // --------------------------------------------------
  // Window_LifeSimSmartphone
  // --------------------------------------------------
  function Window_LifeSimSmartphone() {
    this.initialize(...arguments);
  }

  Window_LifeSimSmartphone.prototype = Object.create(Window_Command.prototype);
  Window_LifeSimSmartphone.prototype.constructor = Window_LifeSimSmartphone;

  Window_LifeSimSmartphone.prototype.initialize = function(rect) {
    Window_Command.prototype.initialize.call(this, rect);
    this.opacity = 0;
    this.backOpacity = 0;
    if (this._frameSprite) {
      this._frameSprite.visible = false;
    }
    this.openness = 0;
    this.deactivate();
    this.hide();
  };

  Window_LifeSimSmartphone.prototype.makeCommandList = function() {
    this.addCommand("常识改变", "kaihenSelect", isTutorialSmartphoneCommandAllowed("kaihenSelect"));
    this.addCommand("状态", "status", isTutorialSmartphoneCommandAllowed("status"));
  };

  Window_LifeSimSmartphone.prototype.itemHeight = function() {
    return 52;
  };

  Window_LifeSimSmartphone.prototype.itemRect = function(index) {
    const panelX = 18, panelY = 10;
    const panelW = this.innerWidth - 36;
    const screenMargin = 16;
    const screenTop = panelY + 36 + 12;
    return new Rectangle(
      panelX + screenMargin,
      screenTop + index * this.itemHeight(),
      panelW - screenMargin * 2,
      this.itemHeight()
    );
  };

  // カーソル矩形を非表示にする（カスタムハイライトで代替）
  Window_LifeSimSmartphone.prototype.refreshCursor = function() {
    this.setCursorRect(0, 0, 0, 0);
  };

  Window_LifeSimSmartphone.prototype.refresh = function() {
    this.clearCommandList();
    this.makeCommandList();
    this.createContents();
    this.paint();
  };

  // paint() をオーバーライドして背景パネル + アイテム描画
  Window_LifeSimSmartphone.prototype.paint = function() {
    if (!this.contents || !this._list) return;
    this.contents.clear();
    this.contentsBack.clear();
    this._drawPhonePanel();
    this.drawAllItems();
  };

  Window_LifeSimSmartphone.prototype._drawPhonePanel = function() {
    const panelX = 18, panelY = 10;
    const panelW = this.innerWidth - 36;
    const panelH = this.innerHeight - 20;
    const screenMargin = 16;

    this._fillRoundedRect(this.contentsBack, panelX, panelY, panelW, panelH, 26, "rgba(18,18,24,0.95)");
    this._fillRoundedRect(
      this.contentsBack,
      panelX + screenMargin,
      panelY + 36,
      panelW - screenMargin * 2,
      panelH - 96,
      18,
      "rgba(52,58,74,0.85)"
    );

    this.contents.fontSize = 16;
    this.contents.textColor = "#d7d7d7";
    // チュートリアル中はキャンセルで戻れない仕様なので、誤解を避けるため案内文を出さない
    if (!($gameSystem && $gameSystem._lifeSimTutorialModeActive)) {
      this.drawText("确定选择 / 取消关闭", 0, this.innerHeight - 38, this.innerWidth, 24, "center");
    }
  };

  // 選択ハイライトをカスタム描画（MZデフォルトのグラデーション背景は使わない）
  Window_LifeSimSmartphone.prototype.drawItemBackground = function(index) {
    if (index === this.index()) {
      const rect = this.itemRect(index);
      this._fillRoundedRect(
        this.contentsBack,
        rect.x, rect.y + 4, rect.width, rect.height - 8,
        10,
        "rgba(255,255,255,0.18)"
      );
    }
  };

  Window_LifeSimSmartphone.prototype.drawItem = function(index) {
    const rect = this.itemRect(index);
    const command = this.commandName(index);
    const symbol = this.commandSymbol(index);
    const isSelected = index === this.index();
    const showKaihenNew = symbol === 'kaihenSelect' && hasAvailableKaihenForNewLabel();
    this.contents.fontSize = 20;
    this.contents.textColor = isSelected ? "#ffffff" : "#c8ccf0";
    this.changePaintOpacity(this.isCommandEnabled(index));

    if (showKaihenNew) {
      const leftX = rect.x + 14;
      const baselineY = rect.y + Math.floor((rect.height - 20) / 2) - 2;
      const badgeWidth = 50;
      const gap = 2;
      const nameX = leftX + badgeWidth + gap;
      const nameWidth = Math.max(0, rect.width - 28 - badgeWidth - gap);

      const oldColor = this.contents.textColor;
      const oldSize = this.contents.fontSize;
      this.contents.fontSize = 20;
      this.contents.textColor = '#ff79c6';
      this.drawText('new', leftX, baselineY + 1, badgeWidth, 26, 'left');
      this.contents.fontSize = oldSize;
      this.contents.textColor = oldColor;

      this.drawText(command, nameX, baselineY, nameWidth, 28, 'left');
    } else {
      this.drawText(command, rect.x + 14, rect.y + Math.floor((rect.height - 20) / 2) - 2, rect.width - 28, 28, 'left');
    }

    this.changePaintOpacity(true);
  };

  // 選択変更時にハイライトを更新する
  Window_LifeSimSmartphone.prototype.select = function(index) {
    Window_Command.prototype.select.call(this, index);
    if (this._list) this.paint();
  };

  Window_LifeSimSmartphone.prototype._fillRoundedRect = function(bitmap, x, y, w, h, r, color) {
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
  // Scene_LifeSimSmartphone
  // --------------------------------------------------
  function Scene_LifeSimSmartphone() {
    this.initialize(...arguments);
  }

  Scene_LifeSimSmartphone.prototype = Object.create(Scene_MenuBase.prototype);
  Scene_LifeSimSmartphone.prototype.constructor = Scene_LifeSimSmartphone;

  Scene_LifeSimSmartphone.prototype.create = function() {
    Scene_MenuBase.prototype.create.call(this);
    this.createSmartphoneWindow();
  };

  // チュートリアル中はキャンセルで戻れないため、戻るボタンを出さず誤解させない
  Scene_LifeSimSmartphone.prototype.needsCancelButton = function() {
    if ($gameSystem && $gameSystem._lifeSimTutorialModeActive) return false;
    return Scene_MenuBase.prototype.needsCancelButton.call(this);
  };

  Scene_LifeSimSmartphone.prototype.createSmartphoneWindow = function() {
    const maxWidth  = Math.min(460, Graphics.boxWidth - 80);
    const maxHeight = Math.min(700, Graphics.boxHeight - 120);
    const wx = Math.floor((Graphics.boxWidth  - maxWidth)  / 2);
    const wy = Math.floor((Graphics.boxHeight - maxHeight) / 2);

    // ウィンドウはコンテナ内 (0,0) 基準で作成
    const rect = new Rectangle(0, 0, maxWidth, maxHeight);
    this._lifeSimSmartphoneWindow = new Window_LifeSimSmartphone(rect);
    this._lifeSimSmartphoneWindow.setHandler("cancel", this.onSmartphoneCancel.bind(this));
    this._lifeSimSmartphoneWindow.setHandler("status", this.onSmartphoneStatus.bind(this));
    this._lifeSimSmartphoneWindow.setHandler("kaihenSelect", this.onSmartphoneKaihenSelect.bind(this));

    // コンテナを「画面中央」に置き、ウィンドウをコンテナ内でセンタリング
    // → コンテナの原点が常に画面中央なので、回転・拡大が中央固定になる
    const cx = wx + Math.floor(maxWidth  / 2);
    const cy = wy + Math.floor(maxHeight / 2);
    this._smartphoneCenterX = cx;
    this._smartphoneCenterY = cy;

    this._smartphoneContainer = new PIXI.Container();
    this._smartphoneContainer.x = cx;

    this._lifeSimSmartphoneWindow.x = -Math.floor(maxWidth  / 2);
    this._lifeSimSmartphoneWindow.y = -Math.floor(maxHeight / 2);
    this._smartphoneContainer.addChild(this._lifeSimSmartphoneWindow);

    // Scene_Base.updateChildren() がコンテナ経由でウィンドウを更新できるよう委譲
    this._smartphoneContainer.update = () => this._lifeSimSmartphoneWindow.update();
    this.addChild(this._smartphoneContainer);

    // 矢印表示処理
    const arrowConfig = this._getTutorialArrowConfig();
    if (arrowConfig && arrowConfig.showSmartphoneScreen) {
      this._createTutorialArrow();
    }

    // 90度回転時に画面全体を覆うスケールを計算
    // (回転後: 幅 = maxHeight, 高さ = maxWidth になる)
    this._smartphoneFillScale = Math.max(
      Graphics.width  / maxHeight,
      Graphics.height / maxWidth
    ) * 1.02;

    this._smartphoneClosing  = false;
    this._smartphoneRotating = false;

    // スライドイン: コンテナを画面下からスタート
    this._smartphoneContainer.y = Graphics.boxHeight + Math.floor(maxHeight / 2);

    this._lifeSimSmartphoneWindow.show();
    this._lifeSimSmartphoneWindow.open();
    this._lifeSimSmartphoneWindow.activate();
  };

  Scene_LifeSimSmartphone.prototype.onSmartphoneCancel = function() {
    // チュートリアル中はキャンセルでの離脱経路自体を無効化し、連打によるクラッシュ経路を物理的に断つ
    if ($gameSystem && $gameSystem._lifeSimTutorialModeActive) {
      this._lifeSimSmartphoneWindow.activate();
      return;
    }

    this._smartphoneClosing = true;
    this._lifeSimSmartphoneWindow.deactivate();
  };

  Scene_LifeSimSmartphone.prototype.onSmartphoneStatus = function() {
    this._lifeSimSmartphoneWindow.deactivate();

    // ---- 回転演出（コメントアウト中） ----
    // ウィンドウの現在の見た目を RenderTexture に焼き付け、
    // 通常の Sprite として回転・拡大させることで WindowLayer の干渉を回避する
    // const win = this._lifeSimSmartphoneWindow;
    // const w = win.width;
    // const h = win.height;
    // const renderer = Graphics.app.renderer;
    // const rt = PIXI.RenderTexture.create({ width: w, height: h });
    // const savedX = win.x, savedY = win.y;
    // win.x = 0; win.y = 0;
    // renderer.render(win, rt, true);
    // win.x = savedX; win.y = savedY;
    // this._rotatingSprite = new PIXI.Sprite(rt);
    // this._rotatingSprite.anchor.set(0.5, 0.5);
    // this._rotatingSprite.x = this._smartphoneCenterX;
    // this._rotatingSprite.y = this._smartphoneCenterY;
    // this.addChild(this._rotatingSprite);
    // this._smartphoneContainer.visible = false;
    // this._smartphoneRotating = true;
    // ---- /回転演出 ----

    // 演出なしで直接ステータス画面へ
    SceneManager.push(Scene_Status);
  };

  Scene_LifeSimSmartphone.prototype.onSmartphoneKaihenSelect = function() {
    this._lifeSimSmartphoneWindow.deactivate();
    if ($gameTemp) {
      $gameTemp._lifeSimKaihenSkipExitConfirm = true;
    }
    SceneManager.push(Scene_KaihenSelect);
  };

  Scene_LifeSimSmartphone.prototype.update = function() {
    Scene_MenuBase.prototype.update.call(this);
    if (!this._smartphoneContainer) return;

    // 矢印位置更新
    if (this._tutorialArrow && this._lifeSimSmartphoneWindow) {
      this._updateTutorialArrowPosition();
    }

    const ease = 0.18;

    if (this._smartphoneRotating) {
      // ---- 回転演出 update（コメントアウト中） ----
      // const sprite      = this._rotatingSprite;
      // const rotTarget   = Math.PI / 2;
      // const scaleTarget = this._smartphoneFillScale;
      // sprite.rotation += (rotTarget   - sprite.rotation)   * 0.14;
      // sprite.scale.x  += (scaleTarget - sprite.scale.x)    * 0.12;
      // sprite.scale.y  += (scaleTarget - sprite.scale.y)    * 0.12;
      // if (rotTarget - sprite.rotation < 0.015) {
      //   this._smartphoneRotating = false;
      //   sprite.visible = false;
      //   SceneManager.push(Scene_Status);
      // }
      // ---- /回転演出 update ----
      return;
    }

    const cont = this._smartphoneContainer;

    if (this._smartphoneClosing) {
      const slideTarget = Graphics.boxHeight + Math.floor(this._lifeSimSmartphoneWindow.height / 2);
      cont.y += (slideTarget - cont.y) * ease;
      if (cont.y >= Graphics.boxHeight) {
        this.popScene();
      }
    } else {
      // スライドイン
      cont.y += (this._smartphoneCenterY - cont.y) * ease;
      if (Math.abs(cont.y - this._smartphoneCenterY) < 1) {
        cont.y = this._smartphoneCenterY;
      }
    }
  };

  Scene_LifeSimSmartphone.prototype.terminate = function() {
    if (this._tutorialArrow) {
      this.removeChild(this._tutorialArrow);
      this._tutorialArrow = null;
    }
    Scene_MenuBase.prototype.terminate.call(this);
  };

  Scene_LifeSimSmartphone.prototype._getTutorialArrowConfig = function() {
    if (!$gameSystem) return null;
    return $gameSystem._lifeSimTutorialArrowConfig || null;
  };

  Scene_LifeSimSmartphone.prototype._createTutorialArrow = function() {
    if (!window.TutorialArrowSprite) return;
    const arrow = new window.TutorialArrowSprite();
    arrow.setDirection('right');  // スマホ画面では右向き矢印
    this._tutorialArrow = arrow;
    this.addChild(arrow);
  };

  Scene_LifeSimSmartphone.prototype._updateTutorialArrowPosition = function() {
    if (!this._tutorialArrow) return;

    const window = this._lifeSimSmartphoneWindow;
    if (!window) return;

    // 常識改変ボタンをシンボルで探索（並び順変更に強くする）
    const commandList = Array.isArray(window._list) ? window._list : [];
    const kaihenIndex = commandList.findIndex(item => item && item.symbol === 'kaihenSelect');
    const targetIndex = kaihenIndex >= 0 ? kaihenIndex : Math.max(0, commandList.length - 1);
    const itemRect = window.itemRect(targetIndex);

    // スマートフォンコンテナのオフセットを考慮
    const containerX = this._smartphoneContainer.x;
    const containerY = this._smartphoneContainer.y;

    const offsetX = -Math.floor(window.width / 2);
    const offsetY = -Math.floor(window.height / 2);

    // ボタンの左側に矢印を表示（ボタンの左端より20ピクセル左、下に20px）
    const screenX = containerX + offsetX + itemRect.x - 30;
    const screenY = containerY + offsetY + itemRect.y + itemRect.height / 2 + 20;

    this._tutorialArrow.setTarget(screenX, screenY);
  };

  Scene_Map.prototype.createLifeSimSmartphoneButton = function() {
    const menuButton = this._lifeSimMenuButton;
    if (!menuButton) return;

    const phonePanelWidth = 206;
    const leftBadgeAreaWidth = 84;
    const buttonWidth = phonePanelWidth + leftBadgeAreaWidth;
    const buttonHeight = 80;
    const gap = 14;
    const bitmap = new Bitmap(buttonWidth, buttonHeight);
    const sprite = new Sprite(bitmap);
    sprite.x = menuButton.x - buttonWidth - gap;
    const menuHeight = menuButton.height || buttonHeight;
    sprite.y = menuButton.y + Math.floor((menuHeight - buttonHeight) / 2);
    sprite.visible = false;

    const cursorPattern = new Bitmap(buttonWidth, buttonHeight);
    const smartphoneIconBitmap = ImageManager.loadPicture("icon/icon_smartphone");
    const windowskin = ImageManager.loadSystem("Window");
    const drawCursorPattern = () => {
      cursorPattern.clear();
      cursorPattern.blt(windowskin, 96, 96, 48, 48, 0, 0, buttonWidth, buttonHeight);
      cursorPattern.baseTexture.update();
      sprite._lifeSimCursorPatternReady = true;
      if (sprite.refreshLifeSimSmartphoneButton) {
        sprite.refreshLifeSimSmartphoneButton(false, 0);
      }
    };

    sprite._lifeSimCursorPatternReady = false;
    if (windowskin.isReady()) {
      drawCursorPattern();
    } else {
      windowskin.addLoadListener(drawCursorPattern);
    }

    if (!smartphoneIconBitmap.isReady()) {
      smartphoneIconBitmap.addLoadListener(() => {
        if (sprite.refreshLifeSimSmartphoneButton) {
          sprite.refreshLifeSimSmartphoneButton(false, 0);
        }
      });
    }

    sprite.refreshLifeSimSmartphoneButton = function(selected, ringAlpha = 0) {
      const ctx = bitmap.context;
      bitmap.clear();
      const showKaihenNew = hasAvailableKaihenForNewLabel();

      const panelX = leftBadgeAreaWidth + 2;
      const panelY = 2;
      const panelW = phonePanelWidth - 4;
      const panelH = buttonHeight - 4;
      const radius = 20;

      ctx.save();
      _smRoundRect(ctx, panelX, panelY, panelW, panelH, radius);
      ctx.fillStyle = "rgba(0,0,0,0.42)";
      ctx.fill();
      ctx.restore();

      if (selected && sprite._lifeSimCursorPatternReady) {
        ctx.save();
        _smRoundRect(ctx, panelX, panelY, panelW, panelH, radius);
        ctx.clip();
        ctx.globalAlpha = ringAlpha;
        // 端のアンチエイリアスで欠けて見えないよう、1px外側まで塗る
        ctx.drawImage(cursorPattern.canvas, -1, -1, buttonWidth + 2, buttonHeight + 2);
        ctx.restore();
      }

      ctx.save();
      _smRoundRect(ctx, panelX, panelY, panelW, panelH, radius);
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = "rgba(255,255,255,0.85)";
      ctx.stroke();
      ctx.restore();

      const iconSize = 46;
      const iconX = panelX + 4;
      const iconY = Math.floor((buttonHeight - iconSize) / 2);

      bitmap.blt(
        smartphoneIconBitmap,
        0,
        0,
        smartphoneIconBitmap.width,
        smartphoneIconBitmap.height,
        iconX,
        iconY,
        iconSize,
        iconSize
      );

      bitmap.fontSize = 22;
      bitmap.textColor = "rgba(255,255,255,0.95)";
      bitmap.outlineColor = "rgba(0,0,0,0.68)";
      bitmap.outlineWidth = 3;
      const textX = iconX + iconSize + 4;
      const textWidth = panelX + panelW - 12 - textX;
      bitmap.drawText("常识改变手机", textX, Math.floor((buttonHeight - 30) / 2), textWidth, 30, "left");

      if (showKaihenNew) {
        const badgeW = 72;
        const badgeH = 40;
        const badgeX = 0;
        const badgeY = Math.floor((buttonHeight - badgeH) / 2);
        const arrowGap = 6;
        const arrowWidth = 14;
        const arrowHeight = 16;
        const arrowBaseX = badgeX + badgeW + arrowGap;
        const arrowCenterY = Math.floor(buttonHeight / 2);

        ctx.save();
        _smRoundRect(ctx, badgeX, badgeY, badgeW, badgeH, 12);
        ctx.fillStyle = 'rgba(255, 90, 150, 0.55)';
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(arrowBaseX, arrowCenterY - Math.floor(arrowHeight / 2));
        ctx.lineTo(arrowBaseX, arrowCenterY + Math.floor(arrowHeight / 2));
        ctx.lineTo(arrowBaseX + arrowWidth, arrowCenterY);
        ctx.closePath();
        ctx.fillStyle = 'rgba(255, 140, 190, 0.8)';
        ctx.fill();
        ctx.restore();

        bitmap.fontSize = 22;
        bitmap.textColor = 'rgba(255,255,255,0.98)';
        bitmap.outlineColor = 'rgba(0,0,0,0.42)';
        bitmap.outlineWidth = 3;
        bitmap.drawText('new', badgeX, badgeY + 1, badgeW, badgeH, 'center');
      }

      bitmap.baseTexture.update();
    };

    sprite.refreshLifeSimSmartphoneButton(false);
    this._lifeSimSmartphoneButton = sprite;
    this.addChild(sprite);
  };

  const _Scene_Map_createLifeSimActionWindow = Scene_Map.prototype.createLifeSimActionWindow;
  Scene_Map.prototype.createLifeSimActionWindow = function() {
    _Scene_Map_createLifeSimActionWindow.call(this);
    this.createLifeSimSmartphoneButton();

    const win = this._lifeSimActionWindow;
    if (win && win.setSmartphoneButtonSprite) {
      win.setSmartphoneButtonSprite(this._lifeSimSmartphoneButton);
      win.setHandler("smartphone", () => {
        SceneManager.push(Scene_LifeSimSmartphone);
      });
    }
  };

  const _Scene_Map_openLifeSimAction = Scene_Map.prototype.openLifeSimAction;
  Scene_Map.prototype.openLifeSimAction = function() {
    _Scene_Map_openLifeSimAction.call(this);
    if (this._lifeSimSmartphoneButton) {
      this._lifeSimSmartphoneButton.visible = true;
      if (this._lifeSimSmartphoneButton.refreshLifeSimSmartphoneButton) {
        this._lifeSimSmartphoneButton.refreshLifeSimSmartphoneButton(false, 0);
      }
    }
  };

  const _Scene_Map_closeLifeSimAction = Scene_Map.prototype.closeLifeSimAction;
  Scene_Map.prototype.closeLifeSimAction = function() {
    _Scene_Map_closeLifeSimAction.call(this);
    if (this._lifeSimSmartphoneButton) {
      this._lifeSimSmartphoneButton.visible = false;
      if (this._lifeSimSmartphoneButton.refreshLifeSimSmartphoneButton) {
        this._lifeSimSmartphoneButton.refreshLifeSimSmartphoneButton(false, 0);
      }
    }
  };

  // --------------------------------------------------
  // Scene_Status: スマホ横向きフレームオーバーレイ（無効化）
  // --------------------------------------------------
  Scene_Status.prototype._createSmartphoneLandscapeFrame = function() {
    // 外枠表示を無効化
  };

  // ユーティリティ: 角丸矩形パスを生成
  function _smRoundRect(ctx, x, y, w, h, r) {
    const rr = Math.min(r, Math.floor(Math.min(w, h) / 2));
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.lineTo(x + w - rr, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
    ctx.lineTo(x + w, y + h - rr);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
    ctx.lineTo(x + rr, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
    ctx.lineTo(x, y + rr);
    ctx.quadraticCurveTo(x, y, x + rr, y);
    ctx.closePath();
  }

})();
