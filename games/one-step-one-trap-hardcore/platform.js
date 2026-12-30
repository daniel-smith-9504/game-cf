(function (root) {
  'use strict';
  var report = function () {};
  function defaults() {
    return { summitTrainingComplete: false, summitRun: { flag: 0, deaths: 0, time: 0, sectionDeaths: [0, 0, 0], sectionRevives: [0, 0, 0] },
      summitResult: null, sound: true, music: true, shake: true, screenMode: 'auto' };
  }
  function readStats(raw) {
    var deaths = Number.isSafeInteger(raw.deaths) && raw.deaths >= 0 ? raw.deaths : 0;
    var time = typeof raw.time === 'number' && isFinite(raw.time) && raw.time >= 0 ? raw.time : 0;
    function counts(values, limits) {
      var remaining = deaths;
      return limits.map(function (limit, i) {
        var value = Array.isArray(values) ? values[i] : 0;
        value = Number.isSafeInteger(value) && value >= 0 ? Math.min(remaining, limit, value) : 0;
        remaining -= value;
        return value;
      });
    }
    var sections = counts(raw.sectionDeaths, [deaths, deaths, deaths]);
    return { deaths: deaths, time: time, sectionDeaths: sections, sectionRevives: counts(raw.sectionRevives, sections) };
  }
  async function init(callback) {
    report = callback;
    var save = defaults();
    try {
      var data = await root.RageToy.load();
      if (data) {
        save.summitTrainingComplete = data.summitTrainingComplete === true;
        var run = save.summitTrainingComplete && data.summitRun;
        if (run) {
          save.summitRun = readStats(run);
          save.summitRun.flag = run.flag === 1 || run.flag === 2 ? run.flag : 0;
          if (run.revive && typeof run.revive === 'object') save.summitRun.revive = run.revive;
        }
        if (save.summitTrainingComplete && data.summitResult && data.summitResult.completed === 120) {
          save.summitResult = readStats(data.summitResult);
          save.summitResult.completed = 120;
        }
        save.sound = data.sound !== false;
        save.music = data.music !== false;
        save.shake = data.shake !== false;
        if (data.screenMode === 'portrait' || data.screenMode === 'landscape') save.screenMode = data.screenMode;
      }
      report(true);
    } catch (error) { report(false); }
    return Promise.resolve(save);
  }
  function persist(save) {
    try {
      var ok = root.RageToy.save(save);
      report(ok);
      return Promise.resolve(ok);
    } catch (error) {
      report(false);
      return Promise.resolve(false);
    }
  }
  root.RageStorage = { init: init, save: persist, defaults: defaults };
}(window));
