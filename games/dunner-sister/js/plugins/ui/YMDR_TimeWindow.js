/*:
 * @target MZ
 * @plugindesc 時間表示ウィンドウプラグイン
 * @author yumidora
 *
 * @help YMDR_TimeWindow.js
 *
 * このプラグインは時間表示ウィンドウを提供する。
 * 
 *
 */

(() => {
  'use strict';

  if (!window.LifeSim || !LifeSim.flags.coreReady) {
    throw new Error("LifeSim_Core is required for LifeSim_TimeWindow");
  }

  // --------------------------------------------------
  // Window
  // --------------------------------------------------
  function Window_LifeSimTime() {
    this.initialize(...arguments);
  }

  Window_LifeSimTime.prototype = Object.create(Window_Base.prototype);
  Window_LifeSimTime.prototype.constructor = Window_LifeSimTime;

  Window_LifeSimTime.prototype.initialize = function(rect) {
    Window_Base.prototype.initialize.call(this, rect);
    this.refresh();
  };

  Window_LifeSimTime.prototype.refresh = function() {
    this.contents.clear();

    const Time = LifeSim.require("Time");
    const DayFlow = LifeSim.require("DayFlow");

    const day = Time.getDay();
    const weekday = Time.getWeekdayName();
    const phase = DayFlow.phaseName();

    this.drawText(`Day ${day} (${weekday})`, 0, 0, this.contents.width);
    this.drawText(phase, 0, this.lineHeight(), this.contents.width);
  };

  // --------------------------------------------------
  // Scene_Map hook
  // --------------------------------------------------
  Scene_Map.prototype.createLifeSimTimeWindow = function() {
    const width = 200;
    const height = this.calcWindowHeight(2, true);
    const x = Graphics.boxWidth - width;
    const y = this.lifeSimTopBarHeight ? this.lifeSimTopBarHeight() : 0;

    const rect = new Rectangle(x, y, width, height);
    this._lifeSimTimeWindow = new Window_LifeSimTime(rect);
    this.addWindow(this._lifeSimTimeWindow);
  };

  // --------------------------------------------------
  // API
  // --------------------------------------------------
  LifeSim.ui.on("timeChanged", () => {
    const scene = SceneManager._scene;
    if (scene?._lifeSimTimeWindow) {
      scene._lifeSimTimeWindow.refresh();
    }
  });

})();

