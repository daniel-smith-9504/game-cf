/*:
 * @target MZ
 * @plugindesc ステータスウィンドウプラグイン
 * @author yumidora
 *
 * @help YMDR_StatusWindow.js
 *
 * このプラグインはステータスウィンドウを表示する。
 * 
 *
 */

(() => {
  'use strict';

  if (!window.LifeSim || !LifeSim.flags.coreReady) {
    throw new Error("LifeSim_Core is required for LifeSim_StatusWindow");
  }

  const Stats = LifeSim.require("Stats");

  // --------------------------------------------------
  // Window
  // --------------------------------------------------
  function Window_LifeSimStatus() {
    this.initialize(...arguments);
  }

  Window_LifeSimStatus.prototype =
    Object.create(Window_Base.prototype);
  Window_LifeSimStatus.prototype.constructor =
    Window_LifeSimStatus;

  Window_LifeSimStatus.prototype.initialize = function(rect) {
    Window_Base.prototype.initialize.call(this, rect);
  };

  Window_LifeSimStatus.prototype.refresh = function() {
    this.contents.clear();

    let y = 0;
    this.drawStat("体力", "stamina", y);
    y += this.lineHeight();

    this.drawStat("改变Pt", "kaihenPt", y);
    y += this.lineHeight();

    this.drawStat("好感度", "favorability", y);
    y += this.lineHeight();

  };

  Window_LifeSimStatus.prototype.drawStat = function(label, key, y) {
    const value = Stats.get(key);
    const max = Stats.max(key);

    const text =
      max !== undefined
        ? `${label}: ${value}/${max}`
        : `${label}: ${value}`;

    this.drawText(text, 0, y, this.contents.width);
  };

  // --------------------------------------------------
  // Scene_Map hook
  // --------------------------------------------------
  Scene_Map.prototype.createLifeSimStatusWindow = function() {
    const width  = 240;
    const height = this.calcWindowHeight(4, true);

    const timeWin = this._lifeSimTimeWindow; // ← TimeWindow参照
    const margin = 8;

    const x = Graphics.boxWidth - width;
    const y = timeWin
      ? timeWin.y + timeWin.height + margin
      : 72;

    const rect = new Rectangle(x, y, width, height);
    this._lifeSimStatusWindow = new Window_LifeSimStatus(rect);
    this.addWindow(this._lifeSimStatusWindow);
  };

  // --------------------------------------------------
  // 公開API
  // --------------------------------------------------
  LifeSim.ui.on("statsChanged", () => {
    const scene = SceneManager._scene;
    if (scene?._lifeSimStatusWindow) {
      scene._lifeSimStatusWindow.refresh();
    }
  });

})();

