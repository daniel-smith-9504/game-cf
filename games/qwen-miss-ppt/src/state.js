/**
 * 游戏状态初始化、持久化（localStorage）与离线挂机结算
 */

import { HELPERS, SAVE_KEY, calcOfflineReward } from './rules.js';

export function freshState() {
  return {
    totalPages: 0, // 本周目累计改完页数（目标 1 亿）
    bank: 0, // 可花费的奶茶基金 / 页数币
    lifetimePages: 0, // 全周目总计
    weapon: 0,
    helpers: HELPERS.map(() => 0),
    defeatedBosses: [],
    rebirths: 0,
    empressSkin: false,
    useEmpressSkin: false,
    stress: 0, // 0..100 血压条
    burstEnergy: 35, // 0..100 暴走能量（开局给 35% 方便快速体验第一波大招）
    burstLeft: 0, // 剩余无双秒数
    combo: 0,
    maxCombo: 0,
    comboTimer: 0,
    totalSlices: 0,
    teasDrunk: 0,
    memesAnswered: 0,
    endingSeen: false,
    voiceMode: 'normal', // 'normal' | 'kichiku' | 'mute'
    sfxOn: true,
    now: 0,
    buffs: {
      doubleUntil: 0,
      critUntil: 0,
      gpuBoostUntil: 0,
    },
    lastSavedAt: Date.now(),
    cosmeticsUpdatedAt: 0,
    settingsUpdatedAt: 0,
  };
}

let saveListener = null;
export function setSaveListener(fn) {
  saveListener = typeof fn === 'function' ? fn : null;
}

export function applyStateSnapshot(target, source) {
  target.totalPages = source.totalPages;
  target.bank = source.bank;
  target.lifetimePages = source.lifetimePages;
  target.weapon = source.weapon;
  target.helpers = [...source.helpers];
  target.defeatedBosses = [...source.defeatedBosses];
  target.rebirths = source.rebirths;
  target.empressSkin = source.empressSkin;
  target.useEmpressSkin = source.useEmpressSkin;
  target.burstEnergy = source.burstEnergy;
  target.maxCombo = source.maxCombo;
  target.totalSlices = source.totalSlices;
  target.teasDrunk = source.teasDrunk;
  target.memesAnswered = source.memesAnswered;
  target.endingSeen = source.endingSeen;
  target.voiceMode = source.voiceMode;
  target.sfxOn = source.sfxOn;
  target.lastSavedAt = source.lastSavedAt;
  target.cosmeticsUpdatedAt = source.cosmeticsUpdatedAt || 0;
  target.settingsUpdatedAt = source.settingsUpdatedAt || 0;
}

export function loadState() {
  const base = freshState();
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return { state: base, offlinePages: 0, offlineSec: 0 };
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return { state: base, offlinePages: 0, offlineSec: 0 };
    const s = {
      ...base,
      totalPages: Number(parsed.totalPages) || 0,
      bank: Number(parsed.bank) || 0,
      lifetimePages: Number(parsed.lifetimePages) || 0,
      weapon: Math.max(0, Math.min(4, Number(parsed.weapon) || 0)),
      helpers: HELPERS.map((_, i) => Math.max(0, Number(parsed.helpers?.[i]) || 0)),
      defeatedBosses: Array.isArray(parsed.defeatedBosses) ? parsed.defeatedBosses.map(Number) : [],
      rebirths: Math.max(0, Number(parsed.rebirths) || 0),
      empressSkin: Boolean(parsed.empressSkin),
      useEmpressSkin: Boolean(parsed.useEmpressSkin),
      burstEnergy: Math.max(0, Math.min(100, Number(parsed.burstEnergy ?? 35))),
      maxCombo: Math.max(0, Number(parsed.maxCombo) || 0),
      totalSlices: Math.max(0, Number(parsed.totalSlices) || 0),
      teasDrunk: Math.max(0, Number(parsed.teasDrunk) || 0),
      memesAnswered: Math.max(0, Number(parsed.memesAnswered) || 0),
      endingSeen: Boolean(parsed.endingSeen),
      voiceMode: ['normal', 'kichiku', 'mute'].includes(parsed.voiceMode) ? parsed.voiceMode : 'normal',
      sfxOn: parsed.sfxOn !== false,
      lastSavedAt: Number(parsed.lastSavedAt) || Date.now(),
      cosmeticsUpdatedAt: Number(parsed.cosmeticsUpdatedAt) || 0,
      settingsUpdatedAt: Number(parsed.settingsUpdatedAt) || 0,
    };
    const elapsedSec = Math.max(0, (Date.now() - s.lastSavedAt) / 1000);
    const offlinePages = calcOfflineReward(s, elapsedSec);
    return { state: s, offlinePages, offlineSec: elapsedSec };
  } catch {
    return { state: base, offlinePages: 0, offlineSec: 0 };
  }
}

export function saveState(state, opts = {}) {
  const { kind = 'progress', urgent = false, skipCloud = false, preserveTimestamp = false } = opts;
  const now = Date.now();
  if (!preserveTimestamp) {
    if (kind === 'settings') {
      state.settingsUpdatedAt = now;
    } else if (kind === 'cosmetics') {
      state.cosmeticsUpdatedAt = now;
    } else {
      state.lastSavedAt = now;
      if (kind === 'all') {
        state.cosmeticsUpdatedAt = now;
        if (!state.settingsUpdatedAt) state.settingsUpdatedAt = now;
      }
    }
  }
  let ok = false;
  try {
    const payload = {
      totalPages: state.totalPages,
      bank: state.bank,
      lifetimePages: state.lifetimePages,
      weapon: state.weapon,
      helpers: state.helpers,
      defeatedBosses: state.defeatedBosses,
      rebirths: state.rebirths,
      empressSkin: state.empressSkin,
      useEmpressSkin: state.useEmpressSkin,
      burstEnergy: state.burstEnergy,
      maxCombo: state.maxCombo,
      totalSlices: state.totalSlices,
      teasDrunk: state.teasDrunk,
      memesAnswered: state.memesAnswered,
      endingSeen: state.endingSeen,
      voiceMode: state.voiceMode,
      sfxOn: state.sfxOn,
      lastSavedAt: state.lastSavedAt || now,
      cosmeticsUpdatedAt: state.cosmeticsUpdatedAt || 0,
      settingsUpdatedAt: state.settingsUpdatedAt || 0,
    };
    localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
    ok = true;
  } catch {
    ok = false;
  }
  if (!skipCloud && saveListener) {
    try { saveListener(state, { kind, urgent }); } catch {}
  }
  return ok;
}

export function applyRebirth(state) {
  state.rebirths = (state.rebirths || 0) + 1;
  state.empressSkin = true;
  state.useEmpressSkin = true;
  state.totalPages = 0;
  state.bank = 0;
  state.weapon = 0;
  state.helpers = HELPERS.map(() => 0);
  state.defeatedBosses = [];
  state.stress = 0;
  state.burstEnergy = 60;
  state.burstLeft = 0;
  state.combo = 0;
  state.endingSeen = false;
  saveState(state, { kind: 'all', urgent: true });
}
