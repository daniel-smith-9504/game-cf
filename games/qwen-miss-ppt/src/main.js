/**
 * 《千问大小姐今天又被逼改 1 亿页 PPT！》主控入口
 * 完整串联：2.5D 切纸物理 + 18 条洗脑语音 + 5 阶法宝 + 6 类自动化军团 + 6 大职场 Boss + 1 亿页终局彩漫 + B站 Toy SDK
 */

import {
  GOAL_PAGES, WEAPONS, HELPERS, BOSSES,
  helperCost, milestoneMult, helperPps, totalPps, slicePower, critChance, stageTier, formatPages, calcOfflineReward,
} from './rules.js';
import { MEME_REQUESTS } from './memes-data.js';
import { loadState, saveState, applyRebirth, setSaveListener, applyStateSnapshot } from './state.js';
import { buildEndingComicHtml } from './miss-art.js';
import { SoundEngine } from './audio.js';
import { SliceField } from './physics.js';
import { initToyBridge, getToyApi } from './toy-bridge.js';
import { createCloudSync } from './cloud-sync.js';
import { createSupport } from './support.js';

const $ = (id) => document.getElementById(id);

const sound = new SoundEngine();
const field = new SliceField();
const initialLoad = loadState();
const state = initialLoad.state;
let offlinePages = initialLoad.offlinePages;
let offlineSec = initialLoad.offlineSec;
let offlineShown = false;
sound.setMode(state.voiceMode, state.sfxOn);

let started = false;
let paused = false;
let lastTs = 0;
let saveAccum = 0;
let uiAccum = 0;
let currentMemeIdx = 0;
let memeRotateAccum = 0;
let activeBoss = null;
let pendingBossIdx = -1;
let pointerDown = false;
let lastPt = null;
let initialized = false;
const support = createSupport({
  pause() {
    endPointer();
    return !started || saveState(state, { urgent: true });
  },
  backHome() {
    started = false;
    $('app').inert = true;
    $('splash').hidden = false;
    $('btn-start').firstChild.textContent = '继续挑战';
    $('btn-start').focus();
  },
  resume() {
    lastTs = 0;
    if (started) beginPlay();
  },
});
$('app').inert = true;

function checkpoint() {
  if (!support.needsCheck(state)) return false;
  $('shop-panel').classList.remove('open');
  syncTopHud();
  support.open(true);
  return true;
}
const cloud = createCloudSync({
  getApi: getToyApi,
  getState: () => state,
  onHydrate(result) {
    applyStateSnapshot(state, result.state);
    sound.setMode(state.voiceMode, state.sfxOn);
    saveState(state, { skipCloud: true, preserveTimestamp: true });
    if (activeBoss && state.defeatedBosses.includes(activeBoss.idx)) {
      activeBoss = null;
      $('boss-overlay').hidden = true;
    }
    if (pendingBossIdx >= 0 && state.defeatedBosses.includes(pendingBossIdx)) {
      pendingBossIdx = -1;
      $('btn-boss-retry').hidden = true;
    }
    if (result.cloudWonRun && !offlineShown && result.offlineAnchorAt > 0) {
      const sec = Math.max(0, (Date.now() - result.offlineAnchorAt) / 1000);
      const pages = calcOfflineReward(state, sec);
      if (pages > offlinePages) {
        offlinePages = pages;
        offlineSec = sec;
      }
    }
    updateVoiceBtn();
    updateMissMood();
    renderShop();
    syncTopHud();
    if (started && !support.visible) {
      const locked = checkpoint();
      if (!locked && offlinePages > 0 && !offlineShown && $('modal').hidden) {
        offlineShown = true;
        showOfflineModal(offlinePages, offlineSec);
      }
    }
  },
});
setSaveListener((s, { urgent }) => cloud.queue(s, urgent));
function flushOnExit() {
  if (started) saveState(state, { urgent: true });
  else void cloud.flush();
}
window.addEventListener('pagehide', flushOnExit);

const canvas = $('field-canvas');
const ctx = canvas.getContext('2d');

function resizeCanvas() {
  const rect = $('arena-panel').getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.max(1, Math.round(rect.width * dpr));
  canvas.height = Math.max(1, Math.round(rect.height * dpr));
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  field.resize(rect.width, rect.height);
}

window.addEventListener('resize', resizeCanvas);
initToyBridge({
  onResize: resizeCanvas,
  onPauseChange: (isPaused) => {
    paused = isPaused;
    if (isPaused) flushOnExit();
    else if (!cloud.ready && !cloud.blocked) void cloud.connect();
  },
  onReady: () => { void cloud.connect(); },
  onPageClose: flushOnExit,
});

function setSpeech(text) {
  $('speech-bubble').textContent = text;
}

function kickMissAnim() {
  const el = $('miss-stage');
  el.classList.remove('slice-kick');
  void el.offsetWidth;
  el.classList.add('slice-kick');
}

function gainPages(amount) {
  if (amount <= 0) return;
  state.totalPages += amount;
  state.bank += amount;
  state.lifetimePages += amount;
}

function updateMissMood() {
  let mood = 'mood-idle';
  if (state.burstLeft > 0) mood = 'mood-burst';
  else if (state.useEmpressSkin && state.empressSkin) mood = 'mood-empress';
  else if (state.stress >= 45) mood = 'mood-vein';

  for (const el of [$('miss-stage'), $('mobile-miss-mini')]) {
    if (el.classList.contains(mood)) continue;
    el.classList.remove('mood-idle', 'mood-vein', 'mood-burst', 'mood-empress');
    el.classList.add(mood);
  }
}

function activateBurst(sec = null, playIntro = true) {
  const baseDur = state.defeatedBosses.includes(4) ? 15 : 10;
  const dur = sec || baseDur;
  state.burstLeft = Math.max(state.burstLeft, dur);
  state.stress = 0;
  if (sec === null) state.burstEnergy = 0;
  $('burst-banner').hidden = false;
  setSpeech('「大小姐驾到！万扇齐发，今天全网 PPT 一稿全过！」');
  if (playIntro) {
    sound.playChime(true);
    sound.playVoice('v_burst_1', { priority: 'high' });
  }
  updateMissMood();
}

function handleSliceEvent(ev, isAuto = false) {
  if (!ev) return;
  if (ev.missedThreat) {
    state.stress = Math.min(100, state.stress + 16);
    setSpeech('「居然漏掉甲方红单！呼……我是优雅大小姐，不生气不生气……」');
    sound.playVoice('v_vein_2', { cooldownMs: 5500 });
    return;
  }

  const f = ev.file;
  if (!ev.broken) {
    sound.playSlice(state.combo, false);
    return;
  }

  // 击碎文件！
  state.totalSlices++;
  if (!isAuto) {
    state.combo++;
    state.comboTimer = 1.6;
    if (state.combo > state.maxCombo) state.maxCombo = state.combo;
    kickMissAnim();
  }

  const isCrit = Math.random() < critChance(state);
  const pages = slicePower(state, f.def.mult, isCrit);
  gainPages(pages);

  const color = f.def.isTea ? '#ffe57f' : (isCrit ? '#ff72b6' : '#fff3b8');
  const showCrit = isCrit && !isAuto;
  field.addFloat(f.x, f.y - 18, `+${formatPages(pages)}${showCrit ? ' 暴击!' : ''}`, color, showCrit || f.def.isTea);

  if (!isAuto) {
    sound.playSlice(state.combo, isCrit);
  }

  if (f.def.isTea) {
    state.teasDrunk++;
    state.stress = Math.max(0, state.stress - 45);
    state.burstEnergy = Math.min(100, state.burstEnergy + 34);
    setSpeech('「吨吨吨～珍珠奶茶续命成功！精力又满满啦～」');
    sound.playChime(true);
    sound.playVoice('v_tea_1', { priority: 'high' });
    if (state.burstEnergy >= 100 && state.burstLeft <= 0) {
      activateBurst(null, true);
    }
    return;
  }

  state.burstEnergy = Math.min(100, state.burstEnergy + (isAuto ? 0.6 : 2.6));
  if (f.def.isThreat) {
    state.stress = Math.max(0, state.stress - 14);
    sound.playVoice('v_ok_4', { cooldownMs: 3600 });
  } else if (f.kind === 'code') {
    sound.playVoice('v_ok_5', { cooldownMs: 3800 });
  } else if (!isAuto) {
    if (state.combo > 0 && state.combo % 15 === 0) {
      sound.playVoice('v_ok_2', { cooldownMs: 3000 });
    } else if (Math.random() < 0.32) {
      sound.playVoice('v_ok_1', { cooldownMs: 2600 });
    }
  }
}

/** 职场噩梦 Boss 单系统 */
function checkBossTrigger() {
  if (activeBoss || state.endingSeen) return;
  for (let i = 0; i < BOSSES.length; i++) {
    if (state.defeatedBosses.includes(i)) continue;
    const b = BOSSES[i];
    if (state.totalPages >= b.threshold) {
      if (pendingBossIdx !== i) {
        startBoss(i);
      }
      return;
    }
    break;
  }
}

function startBoss(idx) {
  const def = BOSSES[idx];
  if (!def) return;
  pendingBossIdx = -1;
  activeBoss = {
    idx,
    def,
    hp: def.maxHp,
    maxHp: def.maxHp,
    timeLeft: def.timeLimit,
    revivedOnce: false,
    tauntTick: 0,
  };
  $('boss-name').textContent = def.name;
  $('boss-sub').textContent = def.sub;
  $('boss-taunt').textContent = `「${def.taunts[0]}」`;
  $('boss-overlay').hidden = false;
  $('btn-boss-retry').hidden = true;
  sound.playBossHorn();
  sound.playVoice(def.voiceIntro, { priority: 'high' });
  setSpeech(`「警报！${def.name} 砸过来了，快帮本小姐狂点切碎它！」`);
  syncBossHud();
}

function hitBoss(dmg = 1) {
  if (!activeBoss) return;
  const effDmg = dmg * (state.burstLeft > 0 ? 2 : 1);
  activeBoss.hp = Math.max(0, activeBoss.hp - effDmg);
  sound.playSlice(state.combo + 6, true);
  kickMissAnim();
  field.shake = Math.min(12, field.shake + 4);

  if (activeBoss.hp <= 0) {
    if (activeBoss.def.fakeRevive && !activeBoss.revivedOnce) {
      activeBoss.revivedOnce = true;
      activeBoss.hp = Math.ceil(activeBoss.maxHp * 0.35);
      activeBoss.timeLeft += 8;
      $('boss-taunt').textContent = '「等等！还是用回第一版吧！（残血复活！）」';
      sound.playVoice('v_help_5', { priority: 'high' });
      setSpeech('「居然敢退回第一版？！本小姐今天必把你扇飞！」');
      syncBossHud();
      return;
    }

    // Boss 击破！
    const { idx, def } = activeBoss;
    activeBoss = null;
    $('boss-overlay').hidden = true;
    if (!state.defeatedBosses.includes(idx)) state.defeatedBosses.push(idx);
    gainPages(def.rewardPages);
    state.stress = 0;
    sound.playChime(true);
    field.addFloat(field.w * 0.5, field.h * 0.42, `🎉 击破大单 +${formatPages(def.rewardPages)}页!`, '#ffd966', true);
    setSpeech(`「轻松拿下 ${def.name}！${def.perkDesc}」`);

    if (def.isFinal) {
      showEndingModal();
    } else {
      sound.playVoice('v_boss_win', { priority: 'high' });
    }
    saveState(state, { kind: def.isFinal ? 'all' : 'progress', urgent: true });
    renderShop();
    return;
  }
  syncBossHud();
}

function syncBossHud() {
  if (!activeBoss) return;
  $('boss-hp-text').textContent = `${Math.ceil(activeBoss.hp)} / ${activeBoss.maxHp}`;
  $('boss-hp-fill').style.width = `${Math.max(0, (activeBoss.hp / activeBoss.maxHp) * 100)}%`;
  $('boss-timer').textContent = `${Math.max(0, activeBoss.timeLeft).toFixed(1)}s`;
}

/** 终局 1 亿页掀桌 4 格彩漫弹窗 */
function showEndingModal() {
  state.endingSeen = true;
  state.empressSkin = true;
  state.useEmpressSkin = true;
  updateMissMood();
  sound.playVoice('v_ending', { priority: 'high' });

  const card = $('modal-card');
  card.innerHTML = `
    <div class="splash-badge">👑 1 亿页终极达标 · 大小姐掀桌啦！</div>
    <h2 style="margin:0 0 6px;color:#ffd966;">不装了！贵公司本小姐买下了！</h2>
    <p style="margin:0 0 8px;font-size:13px;color:#dcd4f5;">已解锁【无限黑卡女皇】限定皮肤！</p>
    ${buildEndingComicHtml(state)}
    <div class="modal-actions">
      <button id="btn-end-stay" class="chip" style="min-height:44px;padding:8px 18px;">🪭 留在当前继续爽切</button>
      <button id="btn-end-rebirth" class="start-btn" style="width:auto;padding:0 22px;">🧋 开启第 ${state.rebirths + 2} 周目奶茶帝国 (产出永久 ×${Math.pow(3, state.rebirths + 1)})</button>
    </div>
  `;
  $('modal').hidden = false;
  $('btn-end-stay').onclick = () => { $('modal').hidden = true; renderShop(); };
  $('btn-end-rebirth').onclick = () => {
    applyRebirth(state);
    $('modal').hidden = true;
    setSpeech(`「第 ${state.rebirths + 1} 周目奶茶帝国开启！全产出永久 ×${Math.pow(3, state.rebirths)}！」`);
    sound.playChime(true);
    renderShop();
  };
}

/** 离线挂机收益弹窗 */
function showOfflineModal(pages, sec) {
  const mins = Math.max(1, Math.round(sec / 60));
  const card = $('modal-card');
  card.innerHTML = `
    <div class="splash-badge">☁️ 万卡算力离线加班报告</div>
    <h2 style="margin:0 0 10px;color:#ffd966;">你离开的 ${mins} 分钟里…</h2>
    <p style="font-size:14px;color:#e6dcff;line-height:1.6;">
      千问大小姐一边喝奶茶一边指挥自动化军团，默默帮你改完了
      <br/><strong style="font-size:26px;color:#ffd966;">+${formatPages(pages)} 页 PPT！</strong>
    </p>
    <div class="modal-actions">
      <button id="btn-claim-offline" class="start-btn" style="width:240px;">🧋 开心收下！</button>
    </div>
  `;
  $('modal').hidden = false;
  $('btn-claim-offline').onclick = () => {
    gainPages(pages);
    saveState(state, { urgent: true });
    $('modal').hidden = true;
    sound.playChime(true);
    sound.playVoice('v_ok_2', { priority: 'high' });
    renderShop();
  };
}

/** 「千问帮我！」实时点单互动 */
function pickNextMeme() {
  currentMemeIdx = (currentMemeIdx + 1 + Math.floor(Math.random() * 3)) % MEME_REQUESTS.length;
  const m = MEME_REQUESTS[currentMemeIdx];
  $('meme-ask').textContent = m.ask;
  $('meme-reward').textContent = m.tag;
}

function triggerMemeRequest() {
  sound.unlock();
  const m = MEME_REQUESTS[currentMemeIdx];
  state.memesAnswered++;
  setSpeech(`「${m.reply}」`);
  sound.playChime(false);
  sound.playVoice(m.voice || 'v_ok_1', { priority: 'high' });
  kickMissAnim();

  const pps = Math.max(25, totalPps(state) + WEAPONS[state.weapon].power * 8);
  if (m.effect === 'cash') {
    const bonus = Math.round(pps * (m.mult || 6));
    gainPages(bonus);
    field.addFloat(field.w * 0.5, field.h * 0.72, `💬 神回复 +${formatPages(bonus)}页!`, '#ffd966', true);
  } else if (m.effect === 'double') {
    state.buffs.doubleUntil = Math.max(state.buffs.doubleUntil, state.now + (m.sec || 10));
    field.addFloat(field.w * 0.5, field.h * 0.72, `⚡ ${m.sec}秒双倍产出!`, '#8cf0ff', true);
  } else if (m.effect === 'crit') {
    state.buffs.critUntil = Math.max(state.buffs.critUntil, state.now + (m.sec || 8));
    field.addFloat(field.w * 0.5, field.h * 0.72, `💥 ${m.sec}秒疯狂暴击!`, '#ff72b6', true);
  } else if (m.effect === 'gpu_boost') {
    state.buffs.gpuBoostUntil = Math.max(state.buffs.gpuBoostUntil, state.now + (m.sec || 15));
    field.addFloat(field.w * 0.5, field.h * 0.72, `☁️ 算力机房超频 ×2!`, '#9b7bff', true);
  } else if (m.effect === 'tea') {
    field.dropMilkTea();
    field.dropMilkTea();
  } else if (m.effect === 'clear_code') {
    const evs = field.clearMatching(f => f.kind === 'code' || f.kind === 'red', state, state.now);
    for (const ev of evs) handleSliceEvent(ev, true);
    gainPages(Math.round(pps * 4));
  } else if (m.effect === 'energy') {
    state.burstEnergy = Math.min(100, state.burstEnergy + (m.amount || 45));
    field.addFloat(field.w * 0.5, field.h * 0.72, `✨ 暴走充能 +${m.amount}%!`, '#ffd966', true);
  } else if (m.effect === 'calm') {
    state.stress = 0;
    gainPages(Math.round(pps * 4));
    field.addFloat(field.w * 0.5, field.h * 0.72, '🌸 血压清空 · 优雅回满!', '#80ffb8', true);
  } else if (m.effect === 'mini_burst') {
    activateBurst(m.sec || 6, false);
  }

  pickNextMeme();
  memeRotateAccum = 0;
  renderShop();
}

/** 渲染右侧升级商店 */
function renderShop() {
  const curW = WEAPONS[state.weapon];
  const nextW = WEAPONS[state.weapon + 1];
  $('weapon-stage').textContent = `${state.weapon + 1}/${WEAPONS.length} 阶`;
  $('rebirth-tag').textContent = state.rebirths > 0 ? `第${state.rebirths + 1}周目 ×${Math.pow(3, state.rebirths)}` : '';

  if (nextW) {
    const canBuy = state.bank >= nextW.cost;
    $('weapon-card').innerHTML = `
      <h3>${curW.name}　→　${nextW.name}</h3>
      <p>${nextW.desc}</p>
      <button id="btn-buy-weapon" class="buy-btn" ${canBuy ? '' : 'disabled'}>
        升阶　·　${formatPages(nextW.cost)} 基金
      </button>
    `;
    $('btn-buy-weapon').onclick = () => {
      if (state.bank < nextW.cost) return;
      state.bank -= nextW.cost;
      state.weapon++;
      sound.playChime(true);
      sound.playVoice('v_ok_3', { priority: 'high' });
      setSpeech(`「换上【${nextW.name}】！看本小姐一扇定乾坤！」`);
      saveState(state, { urgent: true });
      renderShop();
    };
  } else {
    $('weapon-card').innerHTML = `
      <h3>👑 终极法宝：${curW.name}（已满阶）</h3>
      <p>${curW.desc}</p>
    `;
  }

  const list = $('helper-list');
  list.innerHTML = HELPERS.map((h, i) => {
    const cnt = state.helpers[i] || 0;
    const unlocked = state.totalPages >= h.unlockPages || cnt > 0;
    const cost = helperCost(i, cnt);
    const canBuy = unlocked && state.bank >= cost;
    const pps = helperPps(i, Math.max(1, cnt), state);
    const ms = milestoneMult(cnt);
    return `
      <div class="helper-item ${unlocked ? '' : 'locked'}">
        <div class="helper-ico">${h.icon}</div>
        <div class="helper-meta">
          <b>${h.name} <span style="color:#ffd966">Lv.${cnt}</span>${ms > 1 ? ` <span style="color:#ff84b8">×${ms}</span>` : ''}</b>
          <small>${unlocked ? h.desc : `累计 ${formatPages(h.unlockPages)} 页解锁`}</small>
          ${cnt > 0 ? `<small class="pps-mini">+${formatPages(pps)} 页/秒</small>` : `<small class="pps-mini">+${formatPages(h.basePps)} 页/秒/级</small>`}
        </div>
        <button class="helper-buy" data-helper="${i}" ${canBuy ? '' : 'disabled'}>
          ${unlocked ? formatPages(cost) : '未解锁'}
        </button>
      </div>
    `;
  }).join('');

  list.querySelectorAll('.helper-buy').forEach((btn) => {
    btn.onclick = () => {
      const idx = Number(btn.dataset.helper);
      const cnt = state.helpers[idx] || 0;
      const cost = helperCost(idx, cnt);
      if (state.bank < cost) return;
      state.bank -= cost;
      state.helpers[idx] = cnt + 1;
      sound.playChime(false);
      if (idx === 0 && cnt === 0) sound.playVoice('v_tea_2', { priority: 'high' });
      saveState(state, { urgent: true });
      renderShop();
    };
  });

  // 下一 Boss 提示
  const nextBoss = BOSSES.find((b, i) => !state.defeatedBosses.includes(i));
  if (nextBoss) {
    $('boss-next-info').textContent = `下一大单（${formatPages(nextBoss.threshold)}页）：${nextBoss.name}`;
  } else {
    $('boss-next-info').textContent = '👑 全部 6 大职场噩梦已被本小姐收购！';
  }
  $('btn-skin').hidden = !state.empressSkin;
  $('btn-skin').setAttribute('aria-pressed', String(state.useEmpressSkin));
}

function syncTopHud() {
  const pct = Math.min(100, (state.totalPages / GOAL_PAGES) * 100);
  $('pages-text').textContent = `${formatPages(state.totalPages)} / 1亿页 (${pct.toFixed(pct < 1 ? 2 : 1)}%)`;
  $('pps-text').textContent = `${formatPages(totalPps(state))} 页/秒`;
  $('goal-fill').style.width = `${pct}%`;
  $('bank-text').textContent = formatPages(state.bank);

  $('stress-fill').style.width = `${state.stress}%`;
  $('stress-label').textContent = state.burstLeft > 0
    ? '大小姐驾到无双中!'
    : (state.stress >= 70 ? '额头青筋暴起💢' : state.stress >= 40 ? '微笑强忍中…' : '优雅喝奶茶中');

  const ready = state.burstEnergy >= 100 && state.burstLeft <= 0;
  $('btn-burst').disabled = !ready;
  $('btn-burst-mobile').disabled = !ready;
  $('burst-bar').style.width = `${state.burstLeft > 0 ? 100 : state.burstEnergy}%`;
  $('burst-sub').textContent = state.burstLeft > 0
    ? `无双剩余 ${state.burstLeft.toFixed(1)} 秒！`
    : (ready ? '能量满格！点击 / 按空格释放！' : `充能 ${Math.floor(state.burstEnergy)}% (空格释放)`);
  $('btn-burst-mobile').textContent = state.burstLeft > 0
    ? `✨ ${state.burstLeft.toFixed(0)}s`
    : (ready ? '✨ 驾到!' : `✨ ${Math.floor(state.burstEnergy)}%`);

  if (state.combo >= 2) {
    $('combo-badge').hidden = false;
    $('combo-num').textContent = String(state.combo);
    const mult = 1 + Math.min(4, Math.floor(state.combo / 10) * 0.5);
    $('combo-mult').textContent = `×${mult.toFixed(1)}`;
  } else {
    $('combo-badge').hidden = true;
  }

  // Buff 提示条
  const buffs = [];
  if (state.buffs.doubleUntil > state.now) buffs.push(`⚡ 双倍产出 ${Math.ceil(state.buffs.doubleUntil - state.now)}s`);
  if (state.buffs.critUntil > state.now) buffs.push(`💥 狂暴暴击 ${Math.ceil(state.buffs.critUntil - state.now)}s`);
  if (state.buffs.gpuBoostUntil > state.now) buffs.push(`☁️ 算力超频 ${Math.ceil(state.buffs.gpuBoostUntil - state.now)}s`);
  $('buff-strip').innerHTML = buffs.map(b => `<span class="buff-pill">${b}</span>`).join('');
}

function updateVoiceBtn() {
  const btn = $('btn-voice');
  btn.classList.toggle('is-kichiku', state.voiceMode === 'kichiku');
  btn.textContent = state.voiceMode === 'kichiku'
    ? '🔥 鬼畜连播'
    : (state.voiceMode === 'mute' ? '🔇 静音' : '🔊 正常');
}

/** 指针与多点触控划屏切纸 */
function canvasPoint(e) {
  const r = canvas.getBoundingClientRect();
  return { x: e.clientX - r.left, y: e.clientY - r.top };
}

canvas.addEventListener('pointerdown', (e) => {
  if (!started || support.visible) return;
  sound.unlock();
  pointerDown = true;
  const pt = canvasPoint(e);
  lastPt = pt;
  field.addTrailPoint(pt.x, pt.y);
  // 点击当场也触发一次小范围折扇斩击
  const evs = field.slash(pt.x - 24, pt.y - 24, pt.x + 24, pt.y + 24, state, state.now);
  for (const ev of evs) handleSliceEvent(ev, false);
  if (evs.length === 0) sound.playSlice(0, false);
  try { canvas.setPointerCapture(e.pointerId); } catch {}
});

canvas.addEventListener('pointermove', (e) => {
  if (!pointerDown || !started || support.visible) return;
  const pt = canvasPoint(e);
  field.addTrailPoint(pt.x, pt.y);
  if (lastPt) {
    const evs = field.slash(lastPt.x, lastPt.y, pt.x, pt.y, state, state.now);
    for (const ev of evs) handleSliceEvent(ev, false);
  }
  lastPt = pt;
});

function endPointer() { pointerDown = false; lastPt = null; }
canvas.addEventListener('pointerup', endPointer);
canvas.addEventListener('pointercancel', endPointer);

/** 按钮交互绑定 */
$('btn-start').onclick = () => {
  sound.unlock();
  started = true;
  if (!checkpoint()) beginPlay();
};

function beginPlay() {
  $('splash').hidden = true;
  $('app').inert = false;
  resizeCanvas();
  if (initialized) return;
  initialized = true;
  // 开场三份文件错落入场，窄屏中间一份晚一点到，避免互相挡住文件名。
  ['ppt', 'doc', 'ppt'].forEach((kind, i) => {
    const file = field.spawnFile(kind, {
      fromTop: true, x: field.w * [.2, .5, .8][i],
      y: i === 1 ? (field.w < 460 ? -148 : -104) : -44,
    });
    if (file) file.vx = (1 - i) * 8;
  });
  sound.playVoice('v_help_1', { priority: 'high' });
  setTimeout(() => sound.playVoice('v_ok_1', { priority: 'high' }), 1050);
  if (offlinePages > 0 && !offlineShown) {
    offlineShown = true;
    const pages = offlinePages;
    const sec = offlineSec;
    setTimeout(() => showOfflineModal(pages, sec), 450);
  }
}

$('btn-burst').onclick = () => { if (state.burstEnergy >= 100) activateBurst(); };
$('btn-burst-mobile').onclick = () => { if (state.burstEnergy >= 100) activateBurst(); };
$('btn-meme').onclick = triggerMemeRequest;
$('boss-card').onclick = () => hitBoss(1);
$('btn-boss-retry').onclick = () => { if (pendingBossIdx >= 0) startBoss(pendingBossIdx); };

$('btn-voice').onclick = () => {
  sound.unlock();
  const order = ['normal', 'kichiku', 'mute'];
  state.voiceMode = order[(order.indexOf(state.voiceMode) + 1) % order.length];
  sound.setMode(state.voiceMode, state.sfxOn);
  updateVoiceBtn();
  if (state.voiceMode === 'kichiku') {
    setSpeech('「鬼畜洗脑模式开启！千问帮我——好呀好呀好呀好呀！」');
    sound.playVoice('v_ok_1', { priority: 'high' });
  }
  saveState(state, { kind: 'settings', urgent: true });
};

$('btn-skin').onclick = () => {
  if (!state.empressSkin) return;
  state.useEmpressSkin = !state.useEmpressSkin;
  updateMissMood();
  $('btn-skin').setAttribute('aria-pressed', String(state.useEmpressSkin));
  saveState(state, { kind: 'cosmetics', urgent: true });
};

$('btn-shop-mobile').onclick = () => $('shop-panel').classList.toggle('open');
$('btn-shop-close').onclick = () => $('shop-panel').classList.remove('open');

window.addEventListener('keydown', (e) => {
  if (!started || support.visible) return;
  if (e.code === 'Space') {
    e.preventDefault();
    if (activeBoss) hitBoss(1);
    else if (state.burstEnergy >= 100) activateBurst();
  }
});

/** 主循环 */
function loop(ts) {
  requestAnimationFrame(loop);
  if (!lastTs) lastTs = ts;
  const dt = Math.min(0.05, Math.max(0, (ts - lastTs) / 1000));
  lastTs = ts;

  if (!paused && !support.visible && !document.hidden) {
    state.now += dt;
    if (started) {
      if (checkpoint()) return;
      // 1. 自动化军团产出
      const pps = totalPps(state);
      if (pps > 0) gainPages(pps * dt);

      // 2. 奶茶配送队被动稳血压与充能
      if ((state.helpers[0] || 0) > 0) {
        state.stress = Math.max(0, state.stress - dt * (1.2 + state.helpers[0] * 0.2));
        state.burstEnergy = Math.min(100, state.burstEnergy + dt * (1.0 + Math.min(3, state.helpers[0] * 0.25)));
      }

      // 3. 暴走无双倒计时
      if (state.burstLeft > 0) {
        state.burstLeft = Math.max(0, state.burstLeft - dt);
        if (state.burstLeft <= 0) {
          $('burst-banner').hidden = true;
          updateMissMood();
        }
      }

      // 4. 连击自然衰减
      if (state.comboTimer > 0) {
        state.comboTimer -= dt;
        if (state.comboTimer <= 0) state.combo = 0;
      }

      // 5. Boss 倒计时与军团自动集火
      if (checkpoint()) return;
      if (activeBoss) {
        activeBoss.timeLeft -= dt;
        activeBoss.tauntTick += dt;
        if (activeBoss.tauntTick >= 2.2) {
          activeBoss.tauntTick = 0;
          const tsList = activeBoss.def.taunts;
          $('boss-taunt').textContent = `「${tsList[Math.floor(Math.random() * tsList.length)]}」`;
        }
        // 自动化军团也帮忙打 Boss
        const ownedHelpers = state.helpers.reduce((a, b) => a + b, 0);
        if (ownedHelpers > 0) {
          activeBoss.hp = Math.max(0.5, activeBoss.hp - dt * Math.min(5.5, ownedHelpers * 0.28));
        }
        if (activeBoss.timeLeft <= 0) {
          pendingBossIdx = activeBoss.idx;
          activeBoss = null;
          $('boss-overlay').hidden = true;
          $('btn-boss-retry').hidden = false;
          setSpeech('「差一点就切碎啦！升级一下法宝再点右侧重新挑战～」');
        } else {
          syncBossHud();
        }
      } else {
        checkBossTrigger();
      }

      // 6. 物理切纸场更新
      field.update(dt, state, state.now, handleSliceEvent);

      // 7. 定时刷新点单梗 & 自动存档
      memeRotateAccum += dt;
      if (memeRotateAccum >= 14) {
        memeRotateAccum = 0;
        pickNextMeme();
      }
      saveAccum += dt;
      if (saveAccum >= 5) {
        saveAccum = 0;
        saveState(state);
      }
    }

    // 渲染 2.5D 战场
    if (started) field.draw(ctx, state, stageTier(state), state.now);

    uiAccum += dt;
    if (uiAccum >= 0.12) {
      uiAccum = 0;
      syncTopHud();
      updateMissMood();
      if (started) renderShop();
    }
  }
}

// 初始化 UI
resizeCanvas();
updateVoiceBtn();
pickNextMeme();
renderShop();
syncTopHud();
requestAnimationFrame(loop);

// 测试与录屏工具只在本机开发服务器启用。
if (['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)) window.__QWEN_PPT__ = {
  getState: () => ({ ...state, activeBoss: activeBoss ? activeBoss.def.name : null, filesOnScreen: field.files.length }),
  start: () => $('btn-start').click(),
  grantPages: (n) => { gainPages(n); renderShop(); syncTopHud(); },
  triggerBurst: () => { state.burstEnergy = 100; activateBurst(); syncTopHud(); },
  spawnBoss: (idx = 0) => startBoss(idx),
  hitBoss: (dmg = 10) => hitBoss(dmg),
  triggerEnding: () => showEndingModal(),
  triggerMeme: () => triggerMemeRequest(),
  dropTea: () => field.dropMilkTea(),
  setVoiceMode: (m) => { state.voiceMode = m; sound.setMode(m, state.sfxOn); updateVoiceBtn(); },
};
