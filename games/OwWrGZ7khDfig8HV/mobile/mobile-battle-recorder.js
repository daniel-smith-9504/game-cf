(function initializeMobileBattleRecorder(root, factory) {
  const api = factory();

  if (typeof module === "object" && module.exports) module.exports = api;
  root.BallBattle = Object.assign(root.BallBattle || {}, api);
})(globalThis, function createMobileBattleRecorderApi() {
  "use strict";

  class BattleRecorder {
    prepare() {
      return Promise.resolve(false);
    }

    abort() {
      return Promise.resolve(null);
    }

    start() {
      return false;
    }

    captureFrame() {}

    update() {}
  }

  return Object.freeze({ BattleRecorder });
});
