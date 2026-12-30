(function (root) {
  'use strict';

  function canPlay() { return false; }
  function play() { return Promise.resolve(false); }

  function stillPlayer(state) {
    var player = state.player;
    player.vx = 0; player.vy = 0; player.carry = 0;
    player.buffer = 0;
    state.events = [];
    return state;
  }

  function safeStanding(core, state) {
    var p = state.player, feet = p.y + p.h;
    if (!p.grounded || p.climbing) return false;
    var supported = state.level.floors.some(function (floor) {
      return !floor.needsSignal && !floor.offSignal && Math.abs(feet - floor.y) < 1 &&
        p.x >= floor.x + 6 && p.x + p.w <= floor.x + floor.w - 6;
    });
    if (!supported) return false;
    var belt = (state.level.conveyors || []).some(function (surface) {
      return Math.abs(feet - surface.y) < 2 && p.x + p.w > surface.x && p.x < surface.x + surface.w;
    });
    return !belt && !state.springs.some(function (spring) {
      return Math.abs(feet - (spring.y === undefined ? core.floorY : spring.y)) < 18 &&
        p.x + p.w > spring.x - 8 && p.x < spring.x + 48;
    });
  }

  function capture(state, index, passed) {
    var copy = Object.assign({}, state);
    delete copy.level;
    copy.events = [];
    return { area: index, passed: passed, scene: JSON.parse(JSON.stringify(copy)) };
  }

  function restore(core, areas, receipt) {
    if (!receipt || !Number.isSafeInteger(receipt.area) || !areas[receipt.area] || !receipt.scene) return null;
    var area = areas[receipt.area], scene = receipt.scene, p = scene.player;
    if (!p || !isFinite(p.x) || !isFinite(p.y) || p.x < 0 || p.x + p.w > area.level.width ||
        p.w !== 26 || p.h !== 38 || scene.mode !== 'play' || !Number.isSafeInteger(receipt.passed) ||
        receipt.passed < 0 || receipt.passed > area.count) return null;
    var baseline = core.create(1, area.level);
    var arrays = ['traps', 'enemies', 'springs', 'switches', 'steps', 'blocks', 'movers', 'coins', 'keys'];
    if (arrays.some(function (key) { return !Array.isArray(scene[key]) || scene[key].length !== baseline[key].length ||
        scene[key].some(function (item) { return !item || typeof item !== 'object'; }); }) ||
        !scene.exit || !scene.signals || !scene.signalTimers || !scene.keyring || !isFinite(scene.time)) return null;
    var state = Object.assign(baseline, JSON.parse(JSON.stringify(scene)), { level: area.level });
    return safeStanding(core, state) ? stillPlayer(state) : null;
  }

  function safeToRestore(core, areas, receipt) {
    var probe = restore(core, areas, receipt);
    if (!probe) return false;
    for (var i = 0; i < 30; i++) {
      core.update(probe, {}, core.physics.step);
      if (probe.mode !== 'play' || !probe.player.grounded) return false;
    }
    return true;
  }

  root.RageSummitRevive = { canPlay: canPlay, play: play, capture: capture, restore: restore,
    safeStanding: safeStanding, safeToRestore: safeToRestore };
}(window));
