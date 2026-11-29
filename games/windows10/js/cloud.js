/* ===========================================================
   cloud.js —— 云存储层（Windows 10 专业版功能）
   优先使用 B站 Toy SDK 云存储；不可用时回退到 localStorage。
   门禁：云存档属于专业版功能，未支持作者时不上传、不下载，
        更改仅暂存在本机，支持后自动补传并恢复自动备份。
   对外提供：Cloud.load() / Cloud.touch() / Cloud.saveNow()
             Cloud.stats() / Cloud.clearAll() / Cloud.setAutoBackup()
             Cloud.backupNow() / Cloud.onStatus()
             Cloud.locked() / Cloud.licensed() / Cloud.unlock()
   =========================================================== */
const Cloud = (function () {
  const LS_PREFIX = 'win10_';
  const CHUNK = 900;             // 每个分片字节数（云存储单值上限 1024 字节）
  const MAX_KEYS = 128;          // Toy 云存储：单个 Toy 最多 128 个 key
  const MAX_VALUE = 1024;        // Toy 云存储：单个 value ≤ 1024 字节
  const QUOTA = MAX_KEYS * MAX_VALUE; // 131072 字节（128 KB）
  const AUTO_KEY = 'win10_autobackup';
  const LAST_KEY = 'win10_lastbackup';

  let useToy = false;          // SDK 是否可用（能力），实际是否走云还看授权
  let toyBroken = false;       // 云端读写异常后本次会话回退本机
  let prevN = 0;               // 上次写入的分片数量
  let dirty = false;
  let timer = null;
  let saving = false;
  let savedOnce = false;
  let autoTimer = null;
  let warnedFull = false;
  const listeners = [];

  /* ---------- 授权门禁：云存档需要已支持作者的专业版 ---------- */
  function licensed() {
    try { return !!(window.Activation && window.Activation.isActive && window.Activation.isActive()); }
    catch (e) { return false; }
  }
  function locked() { return !licensed(); }
  /* 真正可用的云端后端：SDK 可用 且 已支持作者 */
  function cloudOn() { return useToy && !toyBroken && licensed(); }

  /* 容量达到上限时提醒用户（每次进入最多提醒一次） */
  async function checkQuota() {
    if (locked()) return;          // 未支持作者只用本机暂存，不受云配额限制
    try {
      const st = await stats();
      if ((st.percent >= 95 || st.keys >= st.maxKeys - 8) && !warnedFull) {
        warnedFull = true;
        if (window.Shell) Shell.toast('云存储空间不足', 'Toy 云存储已使用 ' + Math.round(st.percent) + '%（' + st.keys + '/' + st.maxKeys + ' 个存储键），请打开 OneDrive 删除不需要的文件。', 'warning');
      } else if (st.percent < 90 && st.keys < st.maxKeys - 16) warnedFull = false;
    } catch (e) {}
  }

  function notify(st) { listeners.forEach(fn => { try { fn(st); } catch (e) {} }); }
  function onStatus(fn) { listeners.push(fn); }

  /* 等待 SDK 注入（最多约 2.4s），据此决定使用云存储还是本地回退 */
  const ready = new Promise(resolve => {
    if (window.toy) { useToy = true; return resolve(true); }
    let n = 0;
    const iv = setInterval(() => {
      if (window.toy) { clearInterval(iv); useToy = true; resolve(true); }
      else if (++n > 12) { clearInterval(iv); useToy = false; resolve(false); }
    }, 200);
  });

  /* ---------- 底层读写适配 ---------- */
  /* SDK 在非容器环境可能永不 resolve，统一加超时，避免界面一直停在“加载中” */
  function withTimeout(p, ms) {
    return new Promise((resolve, reject) => {
      let done = false;
      const t = setTimeout(() => { if (!done) { done = true; reject(new Error('timeout')); } }, ms || 5000);
      Promise.resolve(p).then(v => { if (!done) { done = true; clearTimeout(t); resolve(v); } },
        e => { if (!done) { done = true; clearTimeout(t); reject(e); } });
    });
  }
  function localGetAll() {
    const out = {};
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.indexOf(LS_PREFIX) === 0) out[k.slice(LS_PREFIX.length)] = localStorage.getItem(k);
    }
    return out;
  }
  const ARCHIVE_RE = /^fs(?:meta|\d+)$/;   // 只认存档分片，别把支持状态等其它键算进来
  function pickArchive(all) {
    const out = {};
    Object.keys(all || {}).forEach(k => { if (ARCHIVE_RE.test(k)) out[k] = all[k]; });
    return out;
  }
  async function rawGetAll() {
    if (cloudOn() && window.toy) return pickArchive(await withTimeout(toy.getCloudStorage(), 3500));
    return pickArchive(localGetAll());
  }
  async function rawSet(items) {
    if (cloudOn() && window.toy) return await withTimeout(toy.setCloudStorage(items), 8000);
    Object.keys(items).forEach(k => localStorage.setItem(LS_PREFIX + k, items[k]));
  }
  async function rawDel(keys) {
    if (!keys.length) return;
    if (cloudOn() && window.toy) return await withTimeout(toy.removeCloudStorage(keys), 5000);
    keys.forEach(k => localStorage.removeItem(LS_PREFIX + k));
  }

  /* ---------- UTF-8 分片（保证单个分片 ≤ CHUNK 字节） ---------- */
  function byteLen(ch) { const c = ch.codePointAt(0); return c < 0x80 ? 1 : c < 0x800 ? 2 : c < 0x10000 ? 3 : 4; }
  function utf8Len(str) {
    let n = 0;
    for (const ch of String(str == null ? '' : str)) n += byteLen(ch);
    return n;
  }
  function chunk(str, max) {
    const out = []; let buf = '', len = 0;
    for (const ch of str) {
      const b = byteLen(ch);
      if (len + b > max) { out.push(buf); buf = ''; len = 0; }
      buf += ch; len += b;
    }
    out.push(buf);
    return out;
  }

  /* ---------- 上传前压缩（gzip + Base64，不支持时回退原文） ---------- */
  const B64C = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  function b64enc(u8) {
    let s = '', i = 0;
    for (; i + 2 < u8.length; i += 3) {
      const n = (u8[i] << 16) | (u8[i + 1] << 8) | u8[i + 2];
      s += B64C[(n >> 18) & 63] + B64C[(n >> 12) & 63] + B64C[(n >> 6) & 63] + B64C[n & 63];
    }
    const r = u8.length - i;
    if (r === 1) { const n = u8[i] << 16; s += B64C[(n >> 18) & 63] + B64C[(n >> 12) & 63] + '=='; }
    else if (r === 2) { const n = (u8[i] << 16) | (u8[i + 1] << 8); s += B64C[(n >> 18) & 63] + B64C[(n >> 12) & 63] + B64C[(n >> 6) & 63] + '='; }
    return s;
  }
  function b64dec(str) {
    const clean = str.replace(/[^A-Za-z0-9+/]/g, '');
    const out = new Uint8Array(Math.floor(clean.length * 3 / 4));
    let o = 0;
    for (let i = 0; i < clean.length; i += 4) {
      const a = B64C.indexOf(clean[i]), b = B64C.indexOf(clean[i + 1]);
      const c = clean[i + 2] ? B64C.indexOf(clean[i + 2]) : -1;
      const d = clean[i + 3] ? B64C.indexOf(clean[i + 3]) : -1;
      out[o++] = (a << 2) | (b >> 4);
      if (c >= 0) out[o++] = ((b & 15) << 4) | (c >> 2);
      if (d >= 0) out[o++] = ((c & 3) << 6) | d;
    }
    return out.subarray(0, o);
  }
  async function pack(str) {
    if (typeof CompressionStream === 'undefined' || typeof Blob === 'undefined' || typeof Response === 'undefined') return 'J' + str;
    try {
      const stream = new Blob([new TextEncoder().encode(str)]).stream().pipeThrough(new CompressionStream('gzip'));
      const buf = await new Response(stream).arrayBuffer();
      return 'G' + b64enc(new Uint8Array(buf));
    } catch (e) { return 'J' + str; }
  }
  async function unpack(str) {
    if (!str) return '';
    if (str.charAt(0) === 'J') return str.slice(1);
    if (str.charAt(0) === 'G') {
      if (typeof DecompressionStream === 'undefined') return '';
      const stream = new Blob([b64dec(str.slice(1))]).stream().pipeThrough(new DecompressionStream('gzip'));
      const buf = await new Response(stream).arrayBuffer();
      return new TextDecoder().decode(buf);
    }
    return str;   // 旧版未压缩存档
  }

  /* ---------- 读取存档 ---------- */
  async function readArchive(forceLocal) {
    const all = forceLocal ? pickArchive(localGetAll()) : await rawGetAll();
    const meta = all.fsmeta ? JSON.parse(all.fsmeta) : null;
    if (!meta || !meta.n) return null;
    let s = '';
    for (let i = 0; i < meta.n; i++) s += (all['fs' + i] || '');
    prevN = meta.n;
    return JSON.parse(await unpack(s));
  }
  async function load() {
    await ready;
    try {
      let data = await readArchive(false);
      /* 云端还没有存档：可能是未支持期间只写了本机暂存，补读一次并回传云端 */
      if (data == null && licensed() && useToy && !toyBroken) {
        data = await readArchive(true);
        if (data) { dirty = true; setTimeout(function () { if (dirty) saveNow(); }, 0); }
      }
      return data;
    } catch (e) {
      if (cloudOn()) { toyBroken = true; notify('fallback'); return load(); }
      return null;
    }
  }

  /* ---------- 写入存档（整体分片覆盖） ---------- */
  async function saveNow() {
    if (saving) { dirty = true; return; }
    if (!window.VFS) return;
    saving = true; dirty = false;
    notify('saving');
    try {
      /* 只上传用户新建/修改的内容，压缩后再分片；
         单 Toy 最多 128 个 key：分片（含 fsmeta）控制在 120 以内。 */
      let parts = null;
      for (const cap of [6000, 3000, 1200, 0]) {
        const packed = await pack(VFS.delta(cap));
        parts = chunk(packed, CHUNK);
        if (parts.length + 1 <= 120) break;
      }
      const items = { fsmeta: JSON.stringify({ v: 1, n: parts.length, t: Date.now() }) };
      parts.forEach((p, i) => { items['fs' + i] = p; });
      await rawSet(items);
      statsCache = null;   // 写入后强制重新读取真实占用
      const extra = [];
      for (let i = parts.length; i < prevN; i++) extra.push('fs' + i);
      await rawDel(extra);
      prevN = parts.length;
      saving = false;
      markBackupTime();
      notify('saved');
      checkQuota();
      if (!savedOnce) {
        savedOnce = true;
        if (window.Shell) Shell.toast('OneDrive',
          cloudOn() ? '文件已保存到云端。'
            : (licensed() ? '云存储不可用，数据已保存到本机。' : '云存档需支持作者，更改已暂存到本机。'),
          'onedrive');
      }
      if (dirty) saveNow();
    } catch (e) {
      saving = false;
      if (cloudOn()) {
        const msg = String((e && (e.message || e.code)) || e || '');
        if (/quota|full|limit|exceed|space|容量|上限|超过/i.test(msg) && window.Shell) {
          Shell.toast('云存储空间已满', 'Toy 云存储写入失败，可能已达容量上限。请打开 OneDrive 删除不需要的文件。', 'warning');
        }
        toyBroken = true; notify('fallback'); return saveNow();
      }
      notify('error');
    }
  }

  /* ---------- 自动备份设置 ---------- */
  function autoSettings() {
    let s = null;
    try { s = JSON.parse(localStorage.getItem(AUTO_KEY) || 'null'); } catch (e) { s = null; }
    if (!s || typeof s !== 'object') s = { enabled: true, minutes: 10, last: 0 };
    if (typeof s.enabled !== 'boolean') s.enabled = true;
    if (!s.minutes) s.minutes = 10;
    return s;
  }
  function saveAutoSettings(s) {
    try { localStorage.setItem(AUTO_KEY, JSON.stringify(s)); } catch (e) {}
  }
  function markBackupTime() {
    try { localStorage.setItem(LAST_KEY, String(Date.now())); } catch (e) {}
    const s = autoSettings(); s.last = Date.now(); saveAutoSettings(s);
  }
  function lastBackupTime() { try { return +localStorage.getItem(LAST_KEY) || 0; } catch (e) { return 0; } }

  function startAutoTimer() {
    stopAutoTimer();
    const s = autoSettings();
    if (!s.enabled) return;
    if (!licensed()) return;   // 云存档未解锁：支持后由 unlock() 重新拉起定时器
    const ms = Math.max(1, Number(s.minutes) || 10) * 60 * 1000;
    autoTimer = setInterval(() => {
      if (dirty) saveNow();
    }, ms);
  }
  function stopAutoTimer() {
    if (autoTimer) { clearInterval(autoTimer); autoTimer = null; }
  }
  function setAutoBackup(enabled, minutes) {
    const s = autoSettings();
    s.enabled = !!enabled;
    if (minutes && +minutes > 0) s.minutes = +minutes;
    saveAutoSettings(s);
    if (s.enabled) startAutoTimer(); else stopAutoTimer();
    notify('settings');
    return s;
  }
  function backupNow() {
    dirty = true;
    return saveNow();
  }

  /* ---------- 容量统计（短暂缓存，避免一次备份重复读取云端） ---------- */
  let statsCache = null, statsCacheAt = 0;
  async function stats(force) {
    if (!force && statsCache && Date.now() - statsCacheAt < 1500) return statsCache;
    await ready;
    let all = {};
    let ok = true;
    try { all = await rawGetAll(); } catch (e) {
      ok = false;
      /* 云端读取超时/失败：回退本机数据，界面不要停在空白（不永久降级，下次仍可重试云端） */
      if (cloudOn()) { try { all = pickArchive(localGetAll()); } catch (e2) { all = {}; } }
    }
    let used = 0, keys = 0;
    try {
      Object.keys(all).forEach(k => { used += utf8Len(all[k]); keys++; });
    } catch (e) { ok = false; }
    statsCache = {
      ok: ok,
      backend: cloudOn() ? 'toy' : 'local',
      backendLabel: cloudOn() ? 'B站 Toy 云存储'
        : (licensed() ? '本机云盘（回退）' : '本机暂存（云存档未解锁）'),
      locked: locked(),
      used: used,
      quota: QUOTA,
      remaining: Math.max(0, QUOTA - used),
      keys: keys,
      maxKeys: MAX_KEYS,
      maxValue: MAX_VALUE,
      percent: Math.min(100, used / QUOTA * 100),
      auto: autoSettings(),
      last: lastBackupTime()
    };
    statsCacheAt = Date.now();
    return statsCache;
  }

  /* ---------- 清除云端数据 ---------- */
  async function clearAll() {
    await ready;
    let all = {};
    try { all = await rawGetAll(); } catch (e) { all = {}; }
    const keys = Object.keys(all);
    // Toy 保留 key（以 __ 开头）不会返回，这里也不需要处理
    await rawDel(keys);
    statsCache = null;
    prevN = 0;
    savedOnce = false;
    try { localStorage.removeItem(LAST_KEY); } catch (e) {}
    notify('cleared');
    return keys.length;
  }

  /* 变更后延迟自动上传，避免频繁写入触发限流 */
  function touch() {
    dirty = true;
    notify('dirty');
    const s = autoSettings();
    /* 已支持作者且关闭自动备份时，仅保留在内存，等待手动备份；
       未支持作者时始终写一份本机暂存，避免刷新后丢失改动 */
    if (!s.enabled && licensed()) return;
    clearTimeout(timer);
    timer = setTimeout(saveNow, 1200);
  }

  /* ---------- 支持后解锁云存档：补传本机暂存 + 恢复自动备份 ---------- */
  async function unlock() {
    if (!licensed()) return false;
    statsCache = null; warnedFull = false; savedOnce = false;
    dirty = true;
    startAutoTimer();
    notify('unlocked');
    /* 文件树尚未加载时先不写：等 VFS.boot 完成，避免用空存档覆盖云端旧数据 */
    try { if (window.VFS && VFS.isBooted && VFS.isBooted()) await saveNow(); } catch (e) {}
    return true;
  }
  /* 取消支持（重置系统等）：停止云同步，不删除已有云端数据 */
  function lock() {
    stopAutoTimer();
    statsCache = null;
    notify('locked');
  }

  /* 跟随支持状态变化自动上/解锁 */
  function watchLicense() {
    if (!window.Activation || typeof Activation.onChange !== 'function') { setTimeout(watchLicense, 250); return; }
    let last = licensed();
    if (last) startAutoTimer();   // 本次启动时已激活：恢复自动备份（脚本加载早于 Activation）
    Activation.onChange(function () {
      const now = licensed();
      if (now === last) return;
      last = now;
      if (now) unlock(); else lock();
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', watchLicense);
  else watchLicense();

  startAutoTimer();

  return {
    ready, onStatus, load, touch, saveNow,
    stats, clearAll, setAutoBackup, autoSettings, backupNow, lastBackupTime, checkQuota,
    licensed, locked, unlock,
    isCloud: () => cloudOn(),
    statusText: () => !licensed() ? '云存档需支持作者' : (cloudOn() ? '已同步到云端' : '已保存到本机'),
    LIMIT: { maxKeys: MAX_KEYS, maxValue: MAX_VALUE, quota: QUOTA }
  };
})();
window.Cloud = Cloud;
