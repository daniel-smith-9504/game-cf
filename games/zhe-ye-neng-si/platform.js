(function (root) {
  'use strict';
  var KEY = 'fennuchuangguan.bilibili.save.v1';
  var COUNT = root.RageLevels.length;
  var sdk = null, change = function () {};
  var current = defaults();
  function defaults() {
    var deaths = [], best = [];
    for (var i = 0; i < COUNT; i++) { deaths.push(0); best.push(0); }
    return { schemaVersion: 1, unlocked: 1, deaths: 0, levelDeaths: deaths, best: best, completed: [], lastLevel: 0, shake: true, sound: true, music: true, screenMode: 'auto', petOwned: false, petEquipped: false, endlessBest: 0, endlessDeaths: 0, endlessSeed: 1 };
  }
  function number(n, min, max) { return typeof n === 'number' && isFinite(n) ? Math.max(min, Math.min(max, Math.floor(n))) : min; }
  function validate(raw) {
    var data;
    try { data = typeof raw === 'string' ? JSON.parse(raw) : raw; } catch (error) { return defaults(); }
    if (!data || data.schemaVersion !== 1) return defaults();
    var clean = defaults();
    clean.unlocked = number(data.unlocked, 1, COUNT); clean.deaths = number(data.deaths, 0, 1000000000);
    clean.endlessBest = number(data.endlessBest, 0, 1000000000); clean.endlessDeaths = number(data.endlessDeaths, 0, 1000000000); clean.endlessSeed = number(data.endlessSeed, 1, 4294967295);
    clean.shake = data.shake !== false;
    clean.sound = data.sound !== false;
    clean.music = data.music === undefined ? clean.sound : data.music !== false;
    clean.petOwned = data.petOwned === true;
    clean.petEquipped = clean.petOwned && data.petEquipped !== false;
    clean.screenMode = data.screenMode === 'landscape' || data.screenMode === 'portrait' ? data.screenMode : 'auto';
    for (var i = 0; i < COUNT; i++) {
      clean.levelDeaths[i] = number(data.levelDeaths && data.levelDeaths[i], 0, 1000000000);
      var best = data.best && data.best[i];
      clean.best[i] = typeof best === 'number' && isFinite(best) && best > 0 ? Math.min(best, 99999) : 0;
    }
    clean.completed = Array.isArray(data.completed) ? data.completed.filter(function (n, i, a) { return Number.isInteger(n) && n >= 0 && n < COUNT && a.indexOf(n) === i; }) : [];
    clean.completed.forEach(function (index) { clean.unlocked = Math.max(clean.unlocked, Math.min(COUNT, index + 2)); });
    clean.lastLevel = number(data.lastLevel, 0, clean.unlocked - 1);
    return clean;
  }
  var latest = defaults(), localDirty = false, localAt = 0, head = null, syncing = null, nextTry = 0, failures = 0, notice = '已保存在本机', lastCloudText = '';
  var HEAD = 'fc_v1_head';
  function bytes(text) { return encodeURIComponent(text).replace(/%[A-F\d]{2}/gi, 'x').length; }
  function hash(text) { var n = 2166136261; for (var i = 0; i < text.length; i++) n = Math.imul(n ^ text.charCodeAt(i), 16777619); return (n >>> 0).toString(16); }
  function encode(data, revision, slot) {
    var text = JSON.stringify(validate(data)), parts = [], part = '';
    Array.from(text).forEach(function (ch) {
      if (bytes(JSON.stringify({ r: revision, d: part + ch })) > 900) { parts.push(part); part = ''; }
      part += ch;
    });
    if (part) parts.push(part);
    if (parts.length > 16) throw Error('Save exceeds supported chunk count');
    var items = {};
    parts.forEach(function (p, index) { items['fc_v1_' + slot + '_' + index] = JSON.stringify({ r: revision, d: p }); });
    return { items: items, head: { v: 1, r: revision, s: slot, n: parts.length, h: hash(text), at: localAt || Date.now() } };
  }
  function parseHead(raw) {
    var h = JSON.parse(raw);
    if (!h || h.v !== 1 || !/^[ab]$/.test(h.s) || !Number.isInteger(h.n) || h.n < 1 || h.n > 16 || typeof h.r !== 'string' || h.r.length > 80 || typeof h.h !== 'string') throw Error('Invalid cloud header');
    return h;
  }
  function decode(h, items) {
    var text = '';
    for (var i = 0; i < h.n; i++) { var p = JSON.parse(items['fc_v1_' + h.s + '_' + i]); if (!p || p.r !== h.r || typeof p.d !== 'string') throw Error('Incomplete cloud revision'); text += p.d; }
    if (hash(text) !== h.h) throw Error('Cloud revision mismatch');
    var data = JSON.parse(text); if (data.schemaVersion !== 1) throw Error('Unknown cloud schema'); return validate(data);
  }
  function merge(local, cloud, localNewer) {
    var out = validate(localNewer ? local : cloud);
    out.completed = local.completed.concat(cloud.completed).filter(function (n, i, a) { return a.indexOf(n) === i; });
    out.unlocked = Math.max(local.unlocked, cloud.unlocked); out.deaths = Math.max(local.deaths, cloud.deaths);
    out.endlessBest = Math.max(local.endlessBest, cloud.endlessBest); out.endlessDeaths = Math.max(local.endlessDeaths, cloud.endlessDeaths);
    out.petOwned = local.petOwned || cloud.petOwned; if (!out.petOwned) out.petEquipped = false;
    for (var i = 0; i < COUNT; i++) { out.levelDeaths[i] = Math.max(local.levelDeaths[i], cloud.levelDeaths[i]); out.best[i] = local.best[i] && cloud.best[i] ? Math.min(local.best[i], cloud.best[i]) : local.best[i] || cloud.best[i]; }
    return validate(out);
  }
  function writeLocal() {
    try { root.localStorage.setItem(KEY, JSON.stringify({ v: 1, data: latest, dirty: localDirty, at: localAt })); return true; } catch (ignore) { return false; }
  }
  async function init(callback) {
    change = callback || change;
    try {
      var raw = JSON.parse(root.localStorage.getItem(KEY) || 'null');
      if (raw) { latest = validate(raw.data || raw); localDirty = raw.dirty === true; localAt = Number(raw.at) || 0; }
    } catch (ignore) { latest = defaults(); }
    sdk = await root.RageToy.ready();
    if (await root.RageToy.support('getCloudStorage') && await root.RageToy.support('setCloudStorage')) {
      try {
        var meta = await root.RageToy.limited(sdk.getCloudStorage([HEAD]));
        if (meta && meta[HEAD]) {
          head = parseHead(meta[HEAD]); var keys = [];
          for (var i = 0; i < head.n; i++) keys.push('fc_v1_' + head.s + '_' + i);
          var cloud = decode(head, await root.RageToy.limited(sdk.getCloudStorage(keys)));
          latest = localDirty ? merge(latest, cloud, localAt >= Number(head.at || 0)) : cloud; lastCloudText = JSON.stringify(cloud);
          localDirty = JSON.stringify(latest) !== lastCloudText;
          notice = localDirty ? '本机与云进度已合并，关键节点再同步' : '云存档已读取'; writeLocal();
        } else notice = '已保存在本机，关键节点同步到云端';
      } catch (error) { notice = '云存档暂不可用，保留本机进度'; }
    }
    current = latest; return latest;
  }
  function persist(data) {
    latest = validate(data); localDirty = JSON.stringify(latest) !== lastCloudText; localAt = Date.now();
    var ok = writeLocal(); change(ok); return Promise.resolve(ok);
  }
  async function flush() {
    if (syncing) return syncing;
    if (!localDirty) return { kind: 'unchanged' };
    if (Date.now() < nextTry) { notice = '已存本机，云同步稍后重试'; return { kind: 'deferred' }; }
    syncing = (async function () {
      sdk = await root.RageToy.ready();
      if (!(await root.RageToy.support('setCloudStorage'))) { notice = '已存本机，登录B站后可云同步'; return { kind: 'local' }; }
      try {
        var snapshot = JSON.stringify(latest), revision = Date.now().toString(36) + '-' + hash(snapshot), packet = encode(latest, revision, head && head.s === 'a' ? 'b' : 'a');
        await root.RageToy.limited(sdk.setCloudStorage(packet.items));
        var commit = {}; commit[HEAD] = JSON.stringify(packet.head); await root.RageToy.limited(sdk.setCloudStorage(commit));
        head = packet.head; lastCloudText = snapshot; localDirty = JSON.stringify(latest) !== snapshot; failures = 0; nextTry = Date.now() + 30000;
        notice = localDirty ? '已有更新保存在本机，下次再同步' : '云存档已同步'; writeLocal(); return { kind: 'synced' };
      } catch (error) {
        failures++; nextTry = Date.now() + Math.min(900000, 30000 * Math.pow(2, Math.min(5, failures - 1)));
        notice = Number(error && error.code) === 307044 ? '已存本机，云同步频繁，稍后再试' : '已存本机，云同步失败，可稍后重试'; return { kind: 'failed' };
      }
    }());
    try { return await syncing; } finally { syncing = null; }
  }
  root.RageStorage = { init: init, save: persist, flush: flush, defaults: defaults, validate: validate, inspect: function () { return { dirty: localDirty, notice: notice, nextTry: nextTry, cloud: !!sdk }; }, codec: { encode: encode, decode: decode, parseHead: parseHead, bytes: bytes, merge: merge } };
}(window));
