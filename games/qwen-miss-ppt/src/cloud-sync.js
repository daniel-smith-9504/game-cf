/**
 * B 站 Toy 平台云存储同步（按数据类型分键存储 + 差量提交 + 无损合并）
 * - 键名均符合 SDK 规则 /^[a-zA-Z0-9_-]{1,128}$/ 且不以 __ 开头
 * - 仅写入发生变化的分类键，避免频繁请求触发 307044 限流
 * - 未成功读取云端前绝不覆盖云端，云端不完整/损坏时保持只读保护
 */

import { HELPERS } from './rules.js';

export const CLOUD_KEYS = [
  'ppt_progress',
  'ppt_upgrades',
  'ppt_records',
  'ppt_cosmetics',
  'ppt_settings',
];

const CORE_KEYS = ['ppt_progress', 'ppt_upgrades', 'ppt_records'];
const AUTO_DELAY = 12000;
const REQUEST_TIMEOUT = 6500;
const BACKOFF_NORMAL = 30000;
const BACKOFF_LIMIT = 60000;
const VALID_VOICES = ['normal', 'kichiku', 'mute'];

const r1 = (n) => Math.round((Number.isFinite(Number(n)) ? Number(n) : 0) * 10) / 10;
const uInt = (n) => (Number.isFinite(Number(n)) ? Math.max(0, Math.floor(Number(n))) : 0);
const uNum = (n) => (Number.isFinite(Number(n)) ? Math.max(0, Number(n)) : 0);
const normBosses = (arr) => (Array.isArray(arr)
  ? [...new Set(arr.map(Number).filter((n) => Number.isInteger(n) && n >= 0))].sort((a, b) => a - b)
  : []);
const normHelpers = (arr) => HELPERS.map((_, i) => uInt(arr?.[i]));
const sumHelpers = (arr) => arr.reduce((acc, n) => acc + uInt(n), 0);

export function hasMeaningfulData(state) {
  if (!state || typeof state !== 'object') return false;
  return uNum(state.totalPages) > 0
    || uNum(state.lifetimePages) > 0
    || uNum(state.bank) > 0
    || uInt(state.rebirths) > 0
    || uInt(state.weapon) > 0
    || (Array.isArray(state.helpers) && state.helpers.some((n) => uInt(n) > 0))
    || (Array.isArray(state.defeatedBosses) && state.defeatedBosses.length > 0)
    || uInt(state.totalSlices) > 0
    || uInt(state.maxCombo) > 0
    || uInt(state.teasDrunk) > 0
    || uInt(state.memesAnswered) > 0
    || Boolean(state.empressSkin)
    || Boolean(state.endingSeen)
    || (state.voiceMode && state.voiceMode !== 'normal')
    || state.sfxOn === false;
}

export function encodeCloudCategories(state) {
  const savedAt = uInt(state.lastSavedAt) || Date.now();
  const totalPages = r1(uNum(state.totalPages));
  const empressSkin = Boolean(state.empressSkin);
  return {
    ppt_progress: JSON.stringify({
      v: 1,
      totalPages,
      bank: r1(uNum(state.bank)),
      burstEnergy: r1(Math.max(0, Math.min(100, uNum(state.burstEnergy ?? 35)))),
      defeatedBosses: normBosses(state.defeatedBosses),
      endingSeen: Boolean(state.endingSeen),
      lastSavedAt: savedAt,
    }),
    ppt_upgrades: JSON.stringify({
      weapon: Math.max(0, Math.min(4, uInt(state.weapon))),
      helpers: normHelpers(state.helpers),
    }),
    ppt_records: JSON.stringify({
      lifetimePages: r1(Math.max(uNum(state.lifetimePages), totalPages)),
      rebirths: uInt(state.rebirths),
      maxCombo: uInt(state.maxCombo),
      totalSlices: uInt(state.totalSlices),
      teasDrunk: uInt(state.teasDrunk),
      memesAnswered: uInt(state.memesAnswered),
    }),
    ppt_cosmetics: JSON.stringify({
      empressSkin,
      useEmpressSkin: empressSkin && Boolean(state.useEmpressSkin),
      updatedAt: uInt(state.cosmeticsUpdatedAt) || (empressSkin ? savedAt : 0),
    }),
    ppt_settings: JSON.stringify({
      voiceMode: VALID_VOICES.includes(state.voiceMode) ? state.voiceMode : 'normal',
      sfxOn: state.sfxOn !== false,
      updatedAt: uInt(state.settingsUpdatedAt),
    }),
  };
}

function parseJsonObject(raw) {
  if (typeof raw !== 'string' || !raw) return null;
  try {
    const obj = JSON.parse(raw);
    return obj && typeof obj === 'object' && !Array.isArray(obj) ? obj : null;
  } catch {
    return null;
  }
}

export function decodeCloudCategories(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return { status: 'invalid' };
  const present = CLOUD_KEYS.filter((k) => raw[k] !== undefined && raw[k] !== null && raw[k] !== '');
  if (!present.length) return { status: 'empty' };

  const parsed = {};
  for (const k of present) {
    const obj = parseJsonObject(raw[k]);
    if (!obj) return { status: 'incomplete' };
    parsed[k] = obj;
  }
  if (!CORE_KEYS.every((k) => parsed[k])) return { status: 'incomplete' };

  const p = parsed.ppt_progress;
  const u = parsed.ppt_upgrades;
  const r = parsed.ppt_records;
  const c = parsed.ppt_cosmetics || {};
  const s = parsed.ppt_settings || {};

  if (!Number.isFinite(Number(p.totalPages)) || !Number.isFinite(Number(p.bank)) || !Array.isArray(u.helpers)) {
    return { status: 'incomplete' };
  }

  const savedAt = uInt(p.lastSavedAt);
  const empressSkin = Boolean(c.empressSkin);
  return {
    status: 'ok',
    data: {
      totalPages: uNum(p.totalPages),
      bank: uNum(p.bank),
      burstEnergy: Math.max(0, Math.min(100, uNum(p.burstEnergy ?? 35))),
      defeatedBosses: normBosses(p.defeatedBosses),
      endingSeen: Boolean(p.endingSeen),
      lastSavedAt: savedAt,
      weapon: Math.max(0, Math.min(4, uInt(u.weapon))),
      helpers: normHelpers(u.helpers),
      lifetimePages: Math.max(uNum(r.lifetimePages), uNum(p.totalPages)),
      rebirths: uInt(r.rebirths),
      maxCombo: uInt(r.maxCombo),
      totalSlices: uInt(r.totalSlices),
      teasDrunk: uInt(r.teasDrunk),
      memesAnswered: uInt(r.memesAnswered),
      empressSkin,
      useEmpressSkin: empressSkin && Boolean(c.useEmpressSkin),
      cosmeticsUpdatedAt: uInt(c.updatedAt) || (empressSkin ? savedAt : 0),
      voiceMode: VALID_VOICES.includes(s.voiceMode) ? s.voiceMode : 'normal',
      sfxOn: s.sfxOn !== false,
      settingsUpdatedAt: uInt(s.updatedAt),
    },
  };
}

function compareRun(local, cloud) {
  const diffs = [
    uInt(cloud.rebirths) - uInt(local.rebirths),
    Math.round(uNum(cloud.totalPages) * 10) - Math.round(uNum(local.totalPages) * 10),
    uInt(cloud.weapon) - uInt(local.weapon),
    sumHelpers(normHelpers(cloud.helpers)) - sumHelpers(normHelpers(local.helpers)),
    normBosses(cloud.defeatedBosses).length - normBosses(local.defeatedBosses).length,
    uInt(cloud.lastSavedAt) - uInt(local.lastSavedAt),
  ];
  for (const d of diffs) {
    if (d !== 0) return d > 0 ? 'cloud' : 'local';
  }
  return 'local';
}

export function mergeStates(local, cloud) {
  const winnerKey = compareRun(local, cloud);
  const run = winnerKey === 'cloud' ? cloud : local;
  const sameRebirth = uInt(local.rebirths) === uInt(cloud.rebirths);
  const rebirths = Math.max(uInt(local.rebirths), uInt(cloud.rebirths));
  const defeatedBosses = sameRebirth
    ? normBosses([...normBosses(local.defeatedBosses), ...normBosses(cloud.defeatedBosses)])
    : normBosses(run.defeatedBosses);
  const endingSeen = Boolean(run.endingSeen) || (sameRebirth && Boolean(local.endingSeen || cloud.endingSeen));
  const empressSkin = Boolean(local.empressSkin || cloud.empressSkin || rebirths > 0 || endingSeen);

  const localCosTs = uInt(local.cosmeticsUpdatedAt) || (local.empressSkin ? uInt(local.lastSavedAt) : 0);
  const cloudCosTs = uInt(cloud.cosmeticsUpdatedAt) || (cloud.empressSkin ? uInt(cloud.lastSavedAt) : 0);
  const useEmpressSkin = empressSkin && (
    cloudCosTs > localCosTs ? Boolean(cloud.useEmpressSkin) : Boolean(local.useEmpressSkin)
  );

  const localSetTs = uInt(local.settingsUpdatedAt);
  const cloudSetTs = uInt(cloud.settingsUpdatedAt);
  const localChangedSet = local.voiceMode !== 'normal' || local.sfxOn === false;
  const cloudChangedSet = cloud.voiceMode !== 'normal' || cloud.sfxOn === false;
  const pickCloudSet = cloudSetTs > localSetTs
    || (cloudSetTs === localSetTs && !localChangedSet && cloudChangedSet && !hasMeaningfulData(local));

  const totalPages = uNum(run.totalPages);
  const merged = {
    totalPages,
    bank: uNum(run.bank),
    burstEnergy: Math.max(0, Math.min(100, uNum(run.burstEnergy ?? 35))),
    defeatedBosses,
    endingSeen,
    weapon: Math.max(0, Math.min(4, uInt(run.weapon))),
    helpers: normHelpers(run.helpers),
    lifetimePages: Math.max(uNum(local.lifetimePages), uNum(cloud.lifetimePages), totalPages),
    rebirths,
    maxCombo: Math.max(uInt(local.maxCombo), uInt(cloud.maxCombo)),
    totalSlices: Math.max(uInt(local.totalSlices), uInt(cloud.totalSlices)),
    teasDrunk: Math.max(uInt(local.teasDrunk), uInt(cloud.teasDrunk)),
    memesAnswered: Math.max(uInt(local.memesAnswered), uInt(cloud.memesAnswered)),
    empressSkin,
    useEmpressSkin,
    cosmeticsUpdatedAt: Math.max(localCosTs, cloudCosTs),
    voiceMode: pickCloudSet
      ? (VALID_VOICES.includes(cloud.voiceMode) ? cloud.voiceMode : 'normal')
      : (VALID_VOICES.includes(local.voiceMode) ? local.voiceMode : 'normal'),
    sfxOn: pickCloudSet ? cloud.sfxOn !== false : local.sfxOn !== false,
    settingsUpdatedAt: Math.max(localSetTs, cloudSetTs),
    lastSavedAt: uInt(run.lastSavedAt) || Date.now(),
  };

  const before = encodeCloudCategories(local);
  const after = encodeCloudCategories(merged);
  const changedFromLocal = CLOUD_KEYS.some((k) => before[k] !== after[k]);
  return {
    state: merged,
    changedFromLocal,
    cloudWonRun: winnerKey === 'cloud',
    offlineAnchorAt: winnerKey === 'cloud' ? uInt(cloud.lastSavedAt) : uInt(local.lastSavedAt),
  };
}

async function callWithTimeout(api, method, arg) {
  let timer;
  try {
    return await Promise.race([
      arg === undefined ? api[method]() : api[method](arg),
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error('cloud_timeout')), REQUEST_TIMEOUT);
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}

export function createCloudSync({ getApi, getState, onHydrate }) {
  let ready = false;
  let blocked = false;
  let connecting = false;
  let busy = false;
  let timer = null;
  let backoffUntil = 0;
  let lastUploaded = {};
  let pending = null;

  function scheduleFlush(urgent) {
    if (!ready || blocked || !pending || busy) return;
    const now = Date.now();
    if (urgent) {
      clearTimeout(timer);
      timer = null;
      const wait = backoffUntil - now;
      if (wait <= 0) void flush();
      else timer = setTimeout(() => void flush(), wait + 100);
      return;
    }
    if (!timer) {
      const wait = Math.max(AUTO_DELAY, backoffUntil - now);
      timer = setTimeout(() => void flush(), wait);
    }
  }

  function queue(state, urgent = false) {
    if (!ready || blocked) return;
    pending = encodeCloudCategories(state);
    scheduleFlush(urgent);
  }

  async function flush() {
    clearTimeout(timer);
    timer = null;
    if (!pending || busy || !ready || blocked) return false;
    const now = Date.now();
    if (now < backoffUntil) {
      timer = setTimeout(() => void flush(), backoffUntil - now + 100);
      return false;
    }
    const api = getApi();
    if (typeof api?.setCloudStorage !== 'function') return false;

    const snapshot = pending;
    pending = null;
    const delta = {};
    for (const k of CLOUD_KEYS) {
      if (lastUploaded[k] !== snapshot[k]) delta[k] = snapshot[k];
    }
    if (!Object.keys(delta).length) return true;

    busy = true;
    try {
      await callWithTimeout(api, 'setCloudStorage', delta);
      lastUploaded = { ...lastUploaded, ...delta };
      return true;
    } catch (err) {
      pending = pending || snapshot;
      backoffUntil = Date.now() + (Number(err?.code) === 307044 ? BACKOFF_LIMIT : BACKOFF_NORMAL);
      return false;
    } finally {
      busy = false;
      if (pending) scheduleFlush(false);
    }
  }

  async function connect() {
    if (ready || blocked || connecting || Date.now() < backoffUntil) return ready;
    const api = getApi();
    if (typeof api?.getCloudStorage !== 'function' || typeof api?.setCloudStorage !== 'function') {
      return false;
    }
    connecting = true;
    try {
      if (typeof api.isSupport === 'function') {
        const [canGet, canSet] = await Promise.all([
          callWithTimeout(api, 'isSupport', 'getCloudStorage'),
          callWithTimeout(api, 'isSupport', 'setCloudStorage'),
        ]);
        if (canGet === false || canSet === false) return false;
      }
      const raw = await callWithTimeout(api, 'getCloudStorage', [...CLOUD_KEYS]);
      const decoded = decodeCloudCategories(raw);
      if (decoded.status === 'invalid' || decoded.status === 'incomplete') {
        blocked = true;
        return false;
      }
      if (decoded.status === 'empty') {
        lastUploaded = {};
        ready = true;
        const local = getState();
        if (hasMeaningfulData(local)) queue(local, true);
        return true;
      }
      lastUploaded = Object.fromEntries(CLOUD_KEYS.filter((k) => raw[k] != null).map((k) => [k, raw[k]]));
      const result = mergeStates(getState(), decoded.data);
      ready = true;
      if (result.changedFromLocal && typeof onHydrate === 'function') {
        onHydrate(result);
      }
      const encoded = encodeCloudCategories(result.state);
      if (CLOUD_KEYS.some((k) => lastUploaded[k] !== encoded[k])) {
        pending = encoded;
        scheduleFlush(true);
      }
      return true;
    } catch (err) {
      backoffUntil = Date.now() + (Number(err?.code) === 307044 ? BACKOFF_LIMIT : BACKOFF_NORMAL);
      return false;
    } finally {
      connecting = false;
    }
  }

  return {
    connect,
    queue,
    flush,
    get ready() { return ready; },
    get blocked() { return blocked; },
  };
}
