(function (root) {
  'use strict';
  var sdkPromise, supported = Object.create(null);
  function limited(promise, ms) {
    return new Promise(function (resolve, reject) {
      var timer = setTimeout(function () { reject(new Error('Toy SDK timeout')); }, ms || 2200);
      Promise.resolve(promise).then(function (value) { clearTimeout(timer); resolve(value); },
        function (error) { clearTimeout(timer); reject(error); });
    });
  }
  function ready() {
    if (root.toy) return Promise.resolve(root.toy);
    if (!sdkPromise) sdkPromise = new Promise(function (resolve) {
      var script = document.getElementById('toy-sdk');
      var timer = setTimeout(done, 1400);
      function done() { clearTimeout(timer); resolve(root.toy || null); }
      if (script) {
        script.addEventListener('load', done, { once: true });
        script.addEventListener('error', done, { once: true });
      } else done();
    });
    return sdkPromise;
  }
  async function support(name) {
    var api = await ready();
    if (!api || typeof api[name] !== 'function' || typeof api.isSupport !== 'function') return false;
    if (supported[name]) return supported[name];
    supported[name] = Promise.resolve().then(function () { return limited(api.isSupport(name), 1200); })
      .then(function (value) { return value === true; }, function () { return false; });
    return supported[name];
  }

  var localKey = 'one-step-one-trap-hardcore:bilibili-toy:save:v1', key = 'hardcore_run_v1';
  var latest, cloudText = '', cloud = false, timer, busy = false, lastWrite = 0, delay = 5000;
  function readLocal() {
    try { return JSON.parse(root.localStorage.getItem(localKey)); } catch (error) { return null; }
  }
  function writeLocal(value) {
    try { root.localStorage.setItem(localKey, JSON.stringify(value)); return true; } catch (error) { return false; }
  }
  function same(value, text) { return JSON.stringify(value) === text; }
  function draft(data) {
    return {
      summitTrainingComplete: data.summitTrainingComplete,
      summitRun: { flag: data.summitRun.flag, deaths: data.summitRun.deaths, time: data.summitRun.time,
        sectionDeaths: data.summitRun.sectionDeaths, sectionRevives: data.summitRun.sectionRevives },
      summitResult: data.summitResult,
      sound: data.sound, music: data.music, shake: data.shake, screenMode: data.screenMode
    };
  }
  function valid(record) {
    return record && record.v === 1 && Number.isFinite(record.at) && record.at >= 0 &&
      record.data && typeof record.data === 'object' && record.data.summitRun;
  }
  async function load() {
    var local = readLocal();
    latest = valid(local) ? local : null;
    var capabilities = await Promise.all([support('getCloudStorage'), support('setCloudStorage')]);
    cloud = capabilities.every(Boolean);
    if (cloud) {
      try {
        var api = root.toy;
        var items = await limited(api.getCloudStorage([key]));
        var remote = items && items[key] && JSON.parse(items[key]);
        if (valid(remote)) {
          cloudText = JSON.stringify(remote.data);
          if (!latest || remote.at > latest.at) { latest = remote; writeLocal(latest); }
        }
        schedule();
      } catch (error) { cloud = false; }
    }
    return latest && latest.data;
  }
  function schedule() {
    if (!cloud || timer || busy || !latest || same(latest.data, cloudText)) return;
    timer = setTimeout(function () { timer = null; flush(); }, Math.max(0, delay - (Date.now() - lastWrite)));
  }
  async function flush() {
    if (!cloud || busy || !latest || same(latest.data, cloudText)) return;
    var snapshot = latest, packet = {};
    packet[key] = JSON.stringify(snapshot);
    // The schema contains numeric counters, booleans and ASCII settings only.
    if (packet[key].length > 1024) return;
    busy = true;
    lastWrite = Date.now();
    try {
      await limited(root.toy.setCloudStorage(packet));
      cloudText = JSON.stringify(snapshot.data);
      delay = 5000;
    } catch (error) { delay = Math.min(300000, Math.max(30000, delay * 2)); }
    finally { busy = false; schedule(); }
  }
  function save(data) {
    var current = draft(data);
    if (!latest || !same(current, JSON.stringify(latest.data))) {
      latest = { v: 1, at: Math.max(Date.now(), latest ? latest.at + 1 : 0), data: current };
    }
    var ok = writeLocal(latest);
    schedule();
    return ok;
  }

  var listening = false;
  async function refreshViewport(accept) {
    var caps = await Promise.all([support('onContainerChange'), support('getContainerState'), support('setContainerMode')]);
    if (caps[2]) canSetMode = true;
    if (caps[0] && !listening) {
      try {
        root.toy.onContainerChange(function (state) {
          if (accept(state)) root.dispatchEvent(new Event('resize'));
        });
        listening = true;
      } catch (error) {}
    }
    if (!caps[1]) return false;
    try { return accept(await limited(root.toy.getContainerState(), 1200)); } catch (error) { return false; }
  }
  var canSetMode = false;
  function setMode(mode) {
    if (!canSetMode) return;
    try { Promise.resolve(root.toy.setContainerMode({ orientation: mode, immersive: mode === 'landscape' })).catch(function () {}); }
    catch (error) {}
  }

  var album = false, shareLink = false;
  function prepareSharing() {
    support('saveImageToAlbum').then(function (value) { album = value; });
    support('share').then(function (value) { shareLink = value; });
  }
  async function saveCard(canvas) {
    var url = canvas.toDataURL('image/png');
    if (album) {
      try {
        await root.toy.saveImageToAlbum({ base64Data: url, hintMsg: '保存雪顶通关战绩' });
        return '战绩卡已存到相册。';
      } catch (error) { return '保存未完成，可检查相册权限后重试。'; }
    }
    var download = document.createElement('a');
    download.href = url; download.download = '一步一坑-雪顶通关.png';
    document.body.appendChild(download); download.click(); download.remove();
    return '已发起战绩卡图片下载。';
  }
  function shareGame() { return root.toy.share({ path: 'index.html' }); }

  root.RageToy = { load: load, save: save, refreshViewport: refreshViewport, setMode: setMode,
    prepareSharing: prepareSharing, saveCard: saveCard, shareGame: shareGame,
    canShareGame: function () { return shareLink; } };
}(window));
