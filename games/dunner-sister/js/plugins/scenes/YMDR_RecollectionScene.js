/*:
 * @target MZ
 * @plugindesc 回想シーンプラグイン
 * @author yumidora
 *
 * @help YMDR_RecollectionScene.js
 *
 * このプラグインは回想シーン（回想一覧と再生）を提供する。
 * 
 * シーンの呼び出し:
 *   SceneManager.push(Scene_Recollection)
 *
 */

(() => {
  'use strict';

  const UNLOCK_ALL_BUTTON_WIDTH = 128;
  const UNLOCK_ALL_BUTTON_HEIGHT = 44;
  const RECOLLECTION_TYPE_H_EVENT = "hEvent";
  const RECOLLECTION_TYPE_SUB_H_EVENT = "subHEvent";

  // --------------------------------------------------
  // Dependency check
  // --------------------------------------------------
  if (!window.LifeSim || !LifeSim.flags.coreReady) {
    throw new Error("LifeSim_Core is required for YMDR_RecollectionScene");
  }

  class Sprite_RecollectionButton extends Sprite_Clickable {
    initialize(text, clickHandler) {
      super.initialize();
      this._buttonText = text;
      this._clickHandler = clickHandler;
      this._enabled = true;
      this._needsRedraw = true;
      this.bitmap = new Bitmap(UNLOCK_ALL_BUTTON_WIDTH, UNLOCK_ALL_BUTTON_HEIGHT);
      this.refresh();
    }

    setClickHandler(clickHandler) {
      this._clickHandler = clickHandler;
    }

    setEnabled(enabled) {
      const nextEnabled = !!enabled;
      if (this._enabled === nextEnabled) {
        return;
      }

      this._enabled = nextEnabled;
      this._needsRedraw = true;
    }

    isClickEnabled() {
      return super.isClickEnabled() && this._enabled;
    }

    refresh() {
      const bitmap = this.bitmap;
      if (!bitmap) return;

      const ctx = bitmap.context;
      const width = bitmap.width;
      const height = bitmap.height;
      const radius = Math.floor(height / 2);
      const isEnabled = this._enabled;
      const isPressed = this.isPressed();
      const isHovered = this._hovered;

      bitmap.clear();

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(radius, 0);
      ctx.lineTo(width - radius, 0);
      ctx.quadraticCurveTo(width, 0, width, radius);
      ctx.lineTo(width, height - radius);
      ctx.quadraticCurveTo(width, height, width - radius, height);
      ctx.lineTo(radius, height);
      ctx.quadraticCurveTo(0, height, 0, height - radius);
      ctx.lineTo(0, radius);
      ctx.quadraticCurveTo(0, 0, radius, 0);
      ctx.closePath();

      if (!isEnabled) {
        ctx.fillStyle = "rgba(0, 0, 0, 0.22)";
        ctx.strokeStyle = "rgba(255, 255, 255, 0.28)";
      } else if (isPressed) {
        ctx.fillStyle = "rgba(0, 0, 0, 0.55)";
        ctx.strokeStyle = "rgba(255, 255, 255, 0.90)";
      } else if (isHovered) {
        ctx.fillStyle = "rgba(0, 0, 0, 0.42)";
        ctx.strokeStyle = "rgba(255, 255, 255, 0.72)";
      } else {
        ctx.fillStyle = "rgba(0, 0, 0, 0.30)";
        ctx.strokeStyle = "rgba(255, 255, 255, 0.52)";
      }

      ctx.lineWidth = 2;
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      bitmap.textColor = "#ffffff";
      bitmap.outlineColor = "rgba(0, 0, 0, 0.65)";
      bitmap.outlineWidth = 4;
      bitmap.fontBold = true;
      bitmap.fontSize = 20;
      const buttonText = isEnabled ? this._buttonText : "已全解锁";
      bitmap.drawText(buttonText, 0, 0, width, height, "center");
      bitmap.baseTexture.update();
      this._needsRedraw = false;
    }

    update() {
      super.update();
      if (this._needsRedraw) {
        this.refresh();
      }
    }

    onMouseEnter() {
      this._needsRedraw = true;
    }

    onMouseExit() {
      this._needsRedraw = true;
    }

    onPress() {
      this._needsRedraw = true;
    }

    onClick() {
      if (!this._enabled) {
        return;
      }

      this._needsRedraw = true;
      SoundManager.playOk();
      if (this._clickHandler) {
        this._clickHandler();
      }
    }
  }

  // --------------------------------------------------
  // Scene_Recollection
  // --------------------------------------------------
  class Scene_Recollection extends Scene_MenuBase {
    constructor() {
      super();
      this._storyPlaybackInputGuardFrames = 0;
    }

    start() {
      super.start();
      this.restoreStoryPlaybackReturnStateIfNeeded();
    }

    create() {
      super.create();
      this.createHelpWindow();
      this.createTypeWindow();
      this.createRecollectionListWindow();
      this.createUnlockAllButton();
      this._displayedRecollectionType = null;
      this.syncSelectedTypeToList(true);
    }

    syncSelectedTypeToList(force = false) {
      const selectedType = this.currentTypeKey();
      if (!force && this._displayedRecollectionType === selectedType) {
        return;
      }

      this._displayedRecollectionType = selectedType;

      if (!this._recollectionListWindow) {
        return;
      }

      const currentIndex = this._recollectionListWindow.index();
      this._recollectionListWindow.setRecollectionType(selectedType);
      this._recollectionListWindow.refresh();

      const maxItems = this._recollectionListWindow.maxItems();
      if (maxItems > 0) {
        const nextIndex = Math.max(0, Math.min(currentIndex, maxItems - 1));
        this._recollectionListWindow.select(nextIndex);
      } else {
        this._recollectionListWindow.select(-1);
      }
    }

    createTypeWindow() {
      const rect = this.typeWindowRect();
      this._typeWindow = new Window_RecollectionTypeCommand(rect);
      this._typeWindow.setHandler("ok", this.onTypeOk.bind(this));
      this._typeWindow.setHandler("cancel", this.onTypeCancel.bind(this));
      this.addWindow(this._typeWindow);
      this._typeWindow.select(0);
      this._typeWindow.activate();
    }

    typeWindowRect() {
      const ww = 380;
      const wh = this.calcWindowHeight(1, true);
      const wx = Math.floor((Graphics.boxWidth - ww) / 2);
      const wy = 52;
      return new Rectangle(wx, wy, ww, wh);
    }

    currentTypeKey() {
      if (!this._typeWindow) {
        return RECOLLECTION_TYPE_H_EVENT;
      }
      return this._typeWindow.currentSymbol() || RECOLLECTION_TYPE_H_EVENT;
    }

    onTypeOk() {
      this._recollectionListWindow.setTypeSelectionMode(false);
      this.syncSelectedTypeToList(true);
      this._recollectionListWindow.activate();
      this._typeWindow.deactivate();
      this.refreshHelpWindowByFocus();
    }

    onTypeCancel() {
      this.popScene();
    }

    /**
     * 全開放ボタンの作成
     */
    createUnlockAllButton() {
      this._unlockAllButton = new Sprite_RecollectionButton("全部解锁", this.onUnlockAll.bind(this));
      this._unlockAllButton.x = Graphics.boxWidth - UNLOCK_ALL_BUTTON_WIDTH - 8;
      this._unlockAllButton.y = 8;
      this.addChild(this._unlockAllButton);
      this.refreshUnlockAllButtonState();
    }

    refreshUnlockAllButtonState() {
      if (!this._unlockAllButton) {
        return;
      }

      const RecollectionManager = LifeSim.require("RecollectionManager");
      const allRecollections = RecollectionManager ? RecollectionManager.getAllRecollections() : [];
      const allUnlocked = allRecollections.length > 0
        && RecollectionManager.getUnlockedRecollections().length >= allRecollections.length;

      this._unlockAllButton.setEnabled(!allUnlocked);
      this._unlockAllButton.opacity = allUnlocked ? 128 : 255;
      this._unlockAllButton.refresh();
    }

    /**
     * 全開放ボタンが押された時の処理
     */
    onUnlockAll() {
      if (this._typeWindow) {
        this._typeWindow.deactivate();
      }
      this._recollectionListWindow.deactivate();
      this._recollectionListWindow.setTypeSelectionMode(false);
      this.createUnlockAllConfirmWindow();
    }

    /**
     * 全開放確認ウィンドウの作成
     */
    createUnlockAllConfirmWindow() {
      const rect = this.unlockAllConfirmWindowRect();
      this._unlockAllConfirmWindow = new Window_RecollectionUnlockConfirm(rect);
      this._unlockAllConfirmWindow.setHandler("ok", this.onUnlockAllConfirmOk.bind(this));
      this._unlockAllConfirmWindow.setHandler("cancel", this.onUnlockAllConfirmCancel.bind(this));
      this.addWindow(this._unlockAllConfirmWindow);
      this._unlockAllConfirmWindow.activate();
      this._unlockAllConfirmWindow.select(0);
    }

    /**
     * 確認ウィンドウの矩形
     */
    unlockAllConfirmWindowRect() {
      const ww = 400;
      const wh = this.calcWindowHeight(4, false) + 8;
      const wx = (Graphics.boxWidth - ww) / 2;
      const wy = (Graphics.boxHeight - wh) / 2;
      return new Rectangle(wx, wy, ww, wh);
    }

    /**
     * 確認ウィンドウでOKが選択された時
     */
    onUnlockAllConfirmOk() {
      const RecollectionManager = LifeSim.require("RecollectionManager");
      if (RecollectionManager) {
        RecollectionManager.unlockAll();
        SoundManager.playOk();
        console.log("[Scene_Recollection] All recollections unlocked");
        
        // リストを更新
        this._recollectionListWindow.refresh();
        this.refreshUnlockAllButtonState();
      }
      this.closeUnlockAllConfirmWindow();
      
      // コモンイベント50を実行（演出用）
      const commonEventId = 50;
      if ($dataCommonEvents[commonEventId]) {
        const StoryScene = LifeSim.require("StoryScene");
        if (StoryScene) {
          StoryScene.start(commonEventId);
        }
      }
    }

    /**
     * 確認ウィンドウでキャンセルされた時
     */
    onUnlockAllConfirmCancel() {
      SoundManager.playCancel();
      this.closeUnlockAllConfirmWindow();
    }

    /**
     * 確認ウィンドウを閉じる
     */
    closeUnlockAllConfirmWindow() {
      if (this._unlockAllConfirmWindow) {
        this.removeChild(this._unlockAllConfirmWindow);
        this._unlockAllConfirmWindow.destroy();
        this._unlockAllConfirmWindow = null;
      }
      if (this._typeWindow) {
        this._typeWindow.deactivate();
      }
      this._recollectionListWindow.activate();
    }

    /**
     * ヘルプウィンドウの作成
     */
    createHelpWindow() {
      const rect = this.helpWindowRect();
      this._helpWindow = new Window_Help(rect);
      this._helpWindow.setText("请选择要查看的事件类型");
      this.addWindow(this._helpWindow);
    }

    /**
     * 回想リストウィンドウの作成
     */
    createRecollectionListWindow() {
      const rect = this.recollectionListWindowRect();
      this._recollectionListWindow = new Window_RecollectionList(rect);
      this._recollectionListWindow.setRecollectionType(this.currentTypeKey());
      this._recollectionListWindow.setTypeSelectionMode(true);
      this._recollectionListWindow.setHelpWindow(this._helpWindow);
      this._recollectionListWindow.setHandler("ok", this.onRecollectionOk.bind(this));
      this._recollectionListWindow.setHandler("cancel", this.onRecollectionCancel.bind(this));
      this._recollectionListWindow.select(0);
      this._recollectionListWindow.deactivate();
      this.addWindow(this._recollectionListWindow);
    }

    /**
     * ヘルプウィンドウの矩形
     */
    helpWindowRect() {
      const wx = 0;
      const ww = Graphics.boxWidth;
      const wh = this.calcWindowHeight(2, false);
      const wy = Graphics.boxHeight - wh;
      return new Rectangle(wx, wy, ww, wh);
    }

    /**
     * 回想リストウィンドウの矩形
     */
    recollectionListWindowRect() {
      const wx = 0;
      const cancelButtonHeight = 52; // キャンセルボタン（戻るボタン）の高さ分
      const typeWindowHeight = this.calcWindowHeight(1, true);
      const wy = cancelButtonHeight + typeWindowHeight + 8;
      const ww = Graphics.boxWidth;
      const wh = Graphics.boxHeight - this._helpWindow.height - wy;
      return new Rectangle(wx, wy, ww, wh);
    }

    /**
     * 回想選択時の処理
     */
    onRecollectionOk() {
      const recollection = this._recollectionListWindow.currentRecollection();
      if (recollection) {
        const RecollectionManager = LifeSim.require("RecollectionManager");
        
        // 未解放の回想は再生できない
        if (!RecollectionManager.isUnlocked(recollection.id)) {
          SoundManager.playBuzzer();
          this._recollectionListWindow.activate();
          return;
        }

        this.rememberStoryPlaybackReturnState();
        const started = !!RecollectionManager.play(recollection.id);
        if (started) {
          Scene_Recollection._pendingResumeListAfterStoryPlayback = true;
        } else {
          this._recollectionListWindow.activate();
        }
      }
    }

    rememberStoryPlaybackReturnState() {
      const selectedType = this.currentTypeKey();
      const listIndex = this._recollectionListWindow ? this._recollectionListWindow.index() : -1;
      Scene_Recollection._pendingStoryPlaybackReturnState = {
        selectedType,
        listIndex,
      };
    }

    restoreStoryPlaybackReturnStateIfNeeded() {
      if (!Scene_Recollection._pendingResumeListAfterStoryPlayback) {
        return;
      }

      Scene_Recollection._pendingResumeListAfterStoryPlayback = false;
      const returnState = Scene_Recollection._pendingStoryPlaybackReturnState || {};
      const selectedType = returnState.selectedType || RECOLLECTION_TYPE_H_EVENT;
      const listIndex = Number(returnState.listIndex ?? 0);
      Scene_Recollection._pendingStoryPlaybackReturnState = null;

      if (this._typeWindow) {
        const typeIndex = this._typeWindow.findSymbol(selectedType);
        if (typeIndex >= 0) {
          this._typeWindow.select(typeIndex);
        }
        this._typeWindow.deactivate();
      }

      this.syncSelectedTypeToList(true);

      if (this._recollectionListWindow) {
        this._recollectionListWindow.setTypeSelectionMode(false);
        const maxItems = this._recollectionListWindow.maxItems();
        if (maxItems > 0) {
          const nextIndex = Math.max(0, Math.min(listIndex, maxItems - 1));
          this._recollectionListWindow.select(nextIndex);
        } else {
          this._recollectionListWindow.select(-1);
        }
        this._recollectionListWindow.activate();
      }

      if (typeof Input !== "undefined" && Input.clear) {
        Input.clear();
      }
      if (typeof TouchInput !== "undefined" && TouchInput.clear) {
        TouchInput.clear();
      }
      this._storyPlaybackInputGuardFrames = 12;

      this.refreshHelpWindowByFocus();
    }

    /**
     * キャンセル時の処理（前のシーンに戻る）
     */
    onRecollectionCancel() {
      if (this._storyPlaybackInputGuardFrames > 0) {
        this._recollectionListWindow.activate();
        return;
      }

      this._recollectionListWindow.deactivate();
      this._recollectionListWindow.setTypeSelectionMode(true);
      this._typeWindow.activate();
      this.refreshHelpWindowByFocus();
    }

    refreshHelpWindowByFocus() {
      if (!this._helpWindow) {
        return;
      }

      if (this._typeWindow && this._typeWindow.active) {
        const typeGuideText = "请选择要查看的事件类型";
        if (this._helpWindow._text !== typeGuideText) {
          this._helpWindow.setText(typeGuideText);
        }
        return;
      }

      if (this._recollectionListWindow && this._recollectionListWindow.active) {
        this._recollectionListWindow.callUpdateHelp();
      }
    }

    update() {
      super.update();
      if (this._storyPlaybackInputGuardFrames > 0) {
        this._storyPlaybackInputGuardFrames -= 1;
      }
      this.syncSelectedTypeToList();
      this.refreshHelpWindowByFocus();
      this.refreshUnlockAllButtonState();
    }
  }

  Scene_Recollection._pendingResumeListAfterStoryPlayback = false;
  Scene_Recollection._pendingStoryPlaybackReturnState = null;

  class Window_RecollectionTypeCommand extends Window_HorzCommand {
    initialize(rect) {
      super.initialize(rect);
    }

    maxCols() {
      return 2;
    }

    makeCommandList() {
      this.addCommand("Hイベント", RECOLLECTION_TYPE_H_EVENT);
      this.addCommand("サブHイベント", RECOLLECTION_TYPE_SUB_H_EVENT);
    }
  }

  // --------------------------------------------------
  // Window_RecollectionList
  // --------------------------------------------------
  class Window_RecollectionList extends Window_Selectable {
    constructor(rect) {
      super(rect);
      this._recollectionType = RECOLLECTION_TYPE_H_EVENT;
      this._typeSelectionMode = false;
      this.refresh();
    }

    setTypeSelectionMode(enabled) {
      const nextEnabled = !!enabled;
      if (this._typeSelectionMode === nextEnabled) {
        return;
      }

      this._typeSelectionMode = nextEnabled;
      this.refresh();
    }

    setRecollectionType(recollectionType) {
      const normalized = recollectionType === RECOLLECTION_TYPE_SUB_H_EVENT
        ? RECOLLECTION_TYPE_SUB_H_EVENT
        : RECOLLECTION_TYPE_H_EVENT;
      if (this._recollectionType === normalized) {
        return;
      }

      this._recollectionType = normalized;
    }

    /**
     * 最大列数
     */
    maxCols() {
      return 3;
    }

    /**
     * アイテムの高さ
     */
    itemHeight() {
      return this.lineHeight() * 6;
    }

    /**
     * 最大アイテム数
     */
    maxItems() {
      return this._data ? this._data.length : 0;
    }

    /**
     * アイテムの取得
     */
    item() {
      return this._data && this.index() >= 0 ? this._data[this.index()] : null;
    }

    /**
     * 現在選択中の回想を取得
     */
    currentRecollection() {
      return this.item();
    }

    /**
     * リストの作成
     */
    makeItemList() {
      const RecollectionManager = LifeSim.require("RecollectionManager");
      const isTrialBuild = !!(window.LifeSim && LifeSim.flags && LifeSim.flags.isTrialBuild);
      this._data = RecollectionManager
        .getAllRecollections()
        .filter(rec => (rec.recollectionType || RECOLLECTION_TYPE_H_EVENT) === this._recollectionType)
        .filter(rec => !isTrialBuild || !!rec.showInTrialBuild);
    }

    /**
     * アイテムの描画
     */
    drawItem(index) {
      const recollection = this._data[index];
      if (recollection) {
        const rect = this.itemRect(index);
        const RecollectionManager = LifeSim.require("RecollectionManager");
        const isUnlocked = RecollectionManager.isUnlocked(recollection.id);
        
        this.changePaintOpacity(isUnlocked);
        
        if (isUnlocked) {
          // 解放済み：サムネイル画像を描画
          if (recollection.thumbnailImage) {
            this.drawThumbnail(recollection.thumbnailImage, rect.x, rect.y, rect.width, rect.height);
          }
        } else {
          // 未解放：ロック表示
          this.drawLockedRecollection(rect.x, rect.y, rect.width, rect.height);
        }
      }
    }

    drawAllItems() {
      super.drawAllItems();
      if (!this._typeSelectionMode) {
        return;
      }

      const width = this.contents.width;
      const height = this.contents.height;
      this.contents.fillRect(0, 0, width, height, "rgba(0, 0, 0, 0.58)");
      this.contents.fontSize = 28;
      this.contents.textColor = "#ffffff";
      this.contents.outlineColor = "rgba(0, 0, 0, 0.85)";
      this.contents.outlineWidth = 6;
      this.contents.drawText(
        "请在上方选择事件类型",
        0,
        Math.floor((height - this.lineHeight()) / 2),
        width,
        this.lineHeight(),
        "center"
      );
      this.resetTextColor();
    }

    /**
     * ロックされた回想の描画
     */
    drawLockedRecollection(x, y, width, height) {
      // 暗い背景を描画
      this.contents.fillRect(x + 4, y + 4, width - 8, height - 8, "rgba(0, 0, 0, 0.7)");
      
      // 「？」マークを中央に描画
      const fontSize = 72;
      this.contents.fontSize = fontSize;
      this.contents.textColor = "rgba(255, 255, 255, 0.5)";
      const text = "？";
      const textWidth = this.contents.measureTextWidth(text);
      const textX = x + (width - textWidth) / 2;
      const textY = y + (height - fontSize) / 2;
      this.contents.drawText(text, textX, textY, textWidth, fontSize);
      
      // フォントサイズをリセット
      this.contents.fontSize = $gameSystem.mainFontSize();
      this.resetTextColor();
    }

    /**
     * サムネイル画像の描画
     */
    drawThumbnail(imageName, x, y, width, height) {
      try {
        const bitmap = ImageManager.loadPicture(imageName);
        
        // 画像が読み込まれていない場合は、読み込み完了時に再描画
        if (bitmap && !bitmap.isReady()) {
          bitmap.addLoadListener(() => {
            this.refresh();
          });
          // ロード中は枠だけ描画
          this.contents.fillRect(x + 4, y + 4, width - 8, height - 8, "rgba(255, 255, 255, 0.1)");
          return;
        }
        
        if (bitmap && bitmap.isReady() && !bitmap.isError()) {
          // 画像が読み込まれたら描画
          const pw = bitmap.width;
          const ph = bitmap.height;
          const sw = width - 8;
          const sh = height - 8;
          
          // アスペクト比を保ちながらフィット
          const scale = Math.min(sw / pw, sh / ph);
          const dw = pw * scale;
          const dh = ph * scale;
          const dx = x + 4 + (sw - dw) / 2;
          const dy = y + 4 + (sh - dh) / 2;
          
          this.contents.blt(bitmap, 0, 0, pw, ph, dx, dy, dw, dh);
        } else {
          // 画像がない場合は枠だけ描画
          this.contents.fillRect(x + 4, y + 4, width - 8, height - 8, "rgba(255, 255, 255, 0.1)");
        }
      } catch (e) {
        console.error(`[RecollectionList] Failed to load thumbnail: ${imageName}`, e);
        // エラー時は枠だけ描画
        this.contents.fillRect(x + 4, y + 4, width - 8, height - 8, "rgba(255, 255, 255, 0.1)");
      }
    }

    /**
     * ヘルプテキストの更新
     */
    updateHelp() {
      const recollection = this.item();
      if (recollection && this._helpWindow) {
        const RecollectionManager = LifeSim.require("RecollectionManager");
        const isUnlocked = RecollectionManager.isUnlocked(recollection.id);
        if (isUnlocked) {
          this._helpWindow.setText(recollection.description || recollection.title);
        } else {
          this._helpWindow.setText(recollection.unlockHint || "该回想尚未解锁。");
        }
      } else if (this._helpWindow) {
        this._helpWindow.setText("没有对应的回想。");
      }
    }

    /**
     * リフレッシュ
     */
    refresh() {
      this.makeItemList();
      super.refresh();
    }
  }

  // --------------------------------------------------
  // Window_RecollectionUnlockConfirm: 確認ウィンドウ（回想シーン用）
  // --------------------------------------------------

  class Window_RecollectionUnlockConfirm extends Window_Command {
    initialize(rect) {
      super.initialize(rect);
    }

    makeCommandList() {
      this.addCommand("是", "ok");
      this.addCommand("否", "cancel");
    }

    drawAllItems() {
      // まずメッセージを描画
      const text1 = "要解锁全部回想吗？";
      const text2 = "此操作无法撤销。";
      this.drawText(text1, 0, 0, this.innerWidth, "center");
      this.drawText(text2, 0, this.lineHeight(), this.innerWidth, "center");
      
      // その後コマンドを描画
      super.drawAllItems();
    }

    itemRect(index) {
      const rect = super.itemRect(index);
      // コマンドを下に2行分ずらす
      rect.y += this.lineHeight() * 2;
      return rect;
    }
  }

  // --------------------------------------------------
  // Export
  // --------------------------------------------------
  window.Scene_Recollection = Scene_Recollection;
  window.Window_RecollectionTypeCommand = Window_RecollectionTypeCommand;
  window.Window_RecollectionList = Window_RecollectionList;
  window.Window_RecollectionUnlockConfirm = Window_RecollectionUnlockConfirm;

  // --------------------------------------------------
  // Register to LifeSim
  // --------------------------------------------------
  LifeSim.register("RecollectionScene", {
    open: () => {
      SceneManager.push(Scene_Recollection);
    }
  });

})();
