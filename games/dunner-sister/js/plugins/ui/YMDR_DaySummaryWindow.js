/*:
 * @target MZ
 * @plugindesc 一日のまとめ用ウィンドウプラグイン
 * @author yumidora
 *
 * @help YMDR_DaySummaryWindow.js
 *
 * このプラグインは一日のまとめ用ウィンドウを提供する。
 * 
 *
 */

(() => {
  'use strict';

  if (!window.LifeSim || !LifeSim.flags.coreReady) {
    throw new Error("LifeSim_Core is required for LifeSim_DaySummaryWindow");
  }

  function isTutorialLifeSimScene(scene) {
    return !!(
      window.Scene_LifeSimTutorial
      && scene instanceof window.Scene_LifeSimTutorial
    );
  }

  // --------------------------------------------------
  // Window
  // --------------------------------------------------
  function Window_LifeSimDaySummary() {
    this.initialize(...arguments);
  }

  Window_LifeSimDaySummary.prototype =
    Object.create(Window_Selectable.prototype);
  Window_LifeSimDaySummary.prototype.constructor =
    Window_LifeSimDaySummary;

  Window_LifeSimDaySummary.prototype.initialize = function(rect) {
    this._okButtonHovered = false;
    Window_Selectable.prototype.initialize.call(this, rect);
    this.setBackgroundType(2);
    this.openness = 0;
  };

  Window_LifeSimDaySummary.prototype._drawBackground = function() {
    const ctx = this.contentsBack.context;
    const w = this.innerWidth;
    const h = this.innerHeight;
    const r = 16;

    ctx.save();
    ctx.fillStyle = "rgba(14, 18, 30, 0.82)";
    ctx.beginPath();
    ctx.moveTo(r, 0);
    ctx.lineTo(w - r, 0);
    ctx.quadraticCurveTo(w, 0, w, r);
    ctx.lineTo(w, h - r);
    ctx.quadraticCurveTo(w, h, w - r, h);
    ctx.lineTo(r, h);
    ctx.quadraticCurveTo(0, h, 0, h - r);
    ctx.lineTo(0, r);
    ctx.quadraticCurveTo(0, 0, r, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    this.contentsBack.baseTexture.update();
  };

  Window_LifeSimDaySummary.prototype.refresh = function () {
    this.contents.clear();
    this.contentsBack.clear();
    this._drawBackground();

    const Stats = LifeSim.require("Stats");
    const Time = LifeSim.require("Time");

    let y = 0;
    this.drawText(`第 ${Time.getDay()} 天 结束`, 10, y, this.contents.width);
    y += this.lineHeight() * 2;

    this.drawText(`体力：${Stats.get("stamina")}`, 10, y, this.contents.width);
    y += this.lineHeight();

    this.drawText(`改变Pt：${Stats.get("kaihenPt")}`, 10, y, this.contents.width);
    y += this.lineHeight();

    this.drawText(`好感度：${Stats.get("favorability")}`, 10, y, this.contents.width);

    // ---- OKボタン ----
    const rect = this.okButtonRect();
    const btnColor = this._okButtonHovered
      ? "rgba(255, 160, 190, 0.52)"
      : "rgba(255, 255, 255, 0.18)";
    this._fillRoundedRect(
      this.contentsBack,
      rect.x + 4, rect.y + 2, rect.width - 8, rect.height - 4,
      10, btnColor
    );
    this.contentsBack.baseTexture.update();
    this.contents.outlineColor = "rgba(0, 0, 0, 0.6)";
    this.contents.outlineWidth = 3;
    this.changeTextColor(this._okButtonHovered ? "#ffffff" : "#a1537f");
    this.drawText("OK", rect.x, rect.y, rect.width, "center");
    this.resetTextColor();
  };

  Window_LifeSimDaySummary.prototype._fillRoundedRect = function(bitmap, x, y, w, h, r, color) {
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

  Window_LifeSimDaySummary.prototype.refreshCursor = function() {
    this.setCursorRect(0, 0, 0, 0);
  };

  Window_LifeSimDaySummary.prototype.drawItemBackground = function(index) {
    // ボタン背景は refresh() で一括描画するため何もしない
  };

  Window_LifeSimDaySummary.prototype.update = function() {
    Window_Selectable.prototype.update.call(this);
    if (!this.visible || !this.active) return;
    const rect = this.okButtonRect();
    const mx = TouchInput.x - this.x - this.padding;
    const my = TouchInput.y - this.y - this.padding;
    const hovered = mx >= rect.x && mx <= rect.x + rect.width
      && my >= rect.y && my <= rect.y + rect.height;
    if (hovered !== this._okButtonHovered) {
      this._okButtonHovered = hovered;
      this.refresh();
    }
  };

  Window_LifeSimDaySummary.prototype.maxItems = function () {
    return 1;
  };

  Window_LifeSimDaySummary.prototype.itemRect = function () {
    return this.okButtonRect();
  };

  Window_LifeSimDaySummary.prototype.okButtonRect = function() {
    const buttonWidth = 120;
    const buttonHeight = this.lineHeight() + 8;
    const innerW = this.width - this.padding * 2;

    return new Rectangle(
      Math.floor((innerW - buttonWidth) / 2),
      this.height - this.padding * 2 - buttonHeight - 8,
      buttonWidth,
      buttonHeight
    );
  };

  Window_LifeSimDaySummary.prototype.select = function(index) {
    Window_Selectable.prototype.select.call(this, index);
    this.setCursorRect(this.okButtonRect());
  };

  Window_LifeSimDaySummary.prototype.open = function() {
    Window_Selectable.prototype.open.call(this);
    this.select(0);
  };

  // --------------------------------------------------
  // Scene_Map hook
  // --------------------------------------------------
  Scene_Map.prototype.createLifeSimDaySummaryWindow = function() {
    const width = 360;
    const height = this.calcWindowHeight(6, true);
    const topOffset = this.lifeSimTopBarHeight ? this.lifeSimTopBarHeight() : 0;
    const x = (Graphics.boxWidth - width) / 2;
    const y = (Graphics.boxHeight - height) / 2 + topOffset;

    const rect = new Rectangle(x, y, width, height);
    this._lifeSimDaySummaryWindow =
      new Window_LifeSimDaySummary(rect);

    this._lifeSimDaySummaryWindow.setHandler(
      "ok",
      this.closeLifeSimDaySummary.bind(this)
    );

    this.addWindow(this._lifeSimDaySummaryWindow);
  };

  Scene_Map.prototype.openLifeSimDaySummary = function() {
    if (isTutorialLifeSimScene(this)) {
      if ($gameTemp) {
        $gameTemp._lifeSimPendingDaySummaryAutoProceed = true;
      }

      const win = this._lifeSimDaySummaryWindow;
      if (win) {
        win.close();
        win.deactivate();
      }
      return;
    }

    this._proceedLifeSimDaySummary();
  };

  Scene_Map.prototype.closeLifeSimDaySummary = function() {
    this._proceedLifeSimDaySummary();
  };

  Scene_Map.prototype._proceedLifeSimDaySummary = function() {
    if ($gameTemp) {
      $gameTemp._lifeSimPendingDaySummaryAutoProceed = false;
    }

    const win = this._lifeSimDaySummaryWindow;
    if (win) {
      win.close();
      win.deactivate();
    }

    // 日付を更新して翌日へ
    const DayFlow = LifeSim.require("DayFlow");
    if (DayFlow && DayFlow.onDaySummaryClose) {
      DayFlow.onDaySummaryClose();
    }

    if (DayFlow && typeof DayFlow.consumeMorningTransitionPending === "function") {
      DayFlow.consumeMorningTransitionPending();
    }

    if (this.startLifeSimMorningTransitionEffect) {
      this.startLifeSimMorningTransitionEffect(() => {
        const DayFlowAfterTransition = LifeSim.require("DayFlow");
        const resumed = DayFlowAfterTransition
          && typeof DayFlowAfterTransition.openMorningActionUiIfNeeded === "function"
          ? DayFlowAfterTransition.openMorningActionUiIfNeeded()
          : false;
        if (!resumed) {
          this.openLifeSimAction();
        }
      });
      return;
    }

    // 翌朝の行動選択へ
    this.openLifeSimAction();
  };

  const _Scene_Map_update = Scene_Map.prototype.update;
  Scene_Map.prototype.update = function() {
    _Scene_Map_update.call(this);

    if (!$gameTemp || !$gameTemp._lifeSimPendingDaySummaryAutoProceed) return;
    if (isTutorialLifeSimScene(this)) return;
    if (typeof this._lifeSimPendingStoryReturnHandler === "function") return;

    const DayFlow = LifeSim.require("DayFlow");
    const Time = LifeSim.require("Time");
    const shouldProceed = !!(
      DayFlow
      && DayFlow._inNightSequence
      && !DayFlow._beforeSleepPending
      && !DayFlow._nowSleepPending
      && Time.getSlot() === 2
      && Time.getPhase() === 2
    );
    if (!shouldProceed) {
      $gameTemp._lifeSimPendingDaySummaryAutoProceed = false;
      return;
    }

    this._proceedLifeSimDaySummary();
  };

})();

