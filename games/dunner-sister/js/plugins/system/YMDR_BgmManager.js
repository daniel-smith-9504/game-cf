/*:
 * @target MZ
 * @plugindesc BGM管理プラグイン
 * @author yumidora
 *
 * @help YMDR_BgmManager.js
 *
 * このプラグインはシーンごとのBGM定義と再生を管理する。
 *
 */

(() => {
  'use strict';

  if (!window.LifeSim || !LifeSim.flags.coreReady) {
    throw new Error("LifeSim_Core is required for LifeSim_BgmManager");
  }

  const BgmManager = {
    _bgmByScene: {
      dailySim: {
        name: "Town1",
        volume: 60,
        pitch: 100,
        pan: 0,
      },
    },

    setSceneBgm(sceneKey, bgm) {
      if (!sceneKey || !bgm || !bgm.name) return;
      this._bgmByScene[sceneKey] = {
        name: bgm.name,
        volume: bgm.volume ?? 90,
        pitch: bgm.pitch ?? 100,
        pan: bgm.pan ?? 0,
      };
    },

    getSceneBgm(sceneKey) {
      return this._bgmByScene[sceneKey] || null;
    },

    playScene(sceneKey) {
      const bgm = this.getSceneBgm(sceneKey);
      if (!bgm) return false;

      const current = AudioManager._currentBgm;
      if (
        current &&
        current.name === bgm.name &&
        current.volume === bgm.volume &&
        current.pitch === bgm.pitch &&
        current.pan === bgm.pan
      ) {
        return true;
      }

      AudioManager.playBgm(bgm);
      return true;
    },

    playDailySim() {
      return this.playScene("dailySim");
    },
  };

  LifeSim.register("BgmManager", BgmManager);
})();
