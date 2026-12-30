import { CONFIG } from './config.js?v=1.6.0';
import { BiliGateManager } from './bili-gate.js?v=1.6.3';
import { AudioManager, BGM_TRACKS } from './audio.js?v=1.6.2';
import { StackyDashGame } from './game.js?v=1.6.0';

const $ = (id) => document.getElementById(id);

const audio = new AudioManager();
let currentMode = 'normal';
let activeRankBoard = CONFIG.LEADERBOARD_LEVEL;
let activeSkinTab = 'frog'; // 'frog' | 'coin'
let toastTimer = null;
let keyBannerTimer = null;
let coinTapCount = 0;
let coinTapTimer = null;

function showToast(text, duration = 2200) {
  const el = $('toast-bar');
  if (!el) return;
  el.textContent = text;
  el.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add('hidden'), duration);
}

function showKeyBanner(text) {
  const el = $('key-banner');
  $('key-banner-text').textContent = text;
  el.classList.remove('hidden');
  clearTimeout(keyBannerTimer);
  keyBannerTimer = setTimeout(() => el.classList.add('hidden'), 2200);
}

const gate = new BiliGateManager((save, justUnlocked) => {
  refreshGlobalUi();
  game.applySkinPolicy(
    gate.isUnlocked(),
    save.lockedSkinStage,
    save.lockedCoinStage,
    save.autoEvolveCoins,
    save.ownedSkins,
    save.ownedCoins
  );
  if (justUnlocked) {
    closeModal('modal-gate');
    showToast('🎉 完整版特权已开启！赠 +2500 金币（立享3发十连抽）与防坠崖护盾', 3400);
  }
});

const game = new StackyDashGame($('game-canvas'), audio, {
  onHudUpdate: (snap) => {
    $('hud-level-title').textContent = snap.title;
    const sc = $('hud-stack-count');
    if (sc.textContent !== String(snap.stackCount)) {
      sc.textContent = String(snap.stackCount);
      sc.classList.remove('pop');
      void sc.offsetWidth;
      sc.classList.add('pop');
    }
    const keyPill = $('pill-keys');
    if (snap.totalKeys > 0) {
      keyPill.classList.remove('hidden');
      $('hud-keys').textContent = `${snap.keysCollected}/${snap.totalKeys}`;
    } else {
      keyPill.classList.add('hidden');
    }

    const modeBadge = $('hud-mode-badge');
    if (snap.mode === 'speed') {
      modeBadge.classList.remove('hidden');
      modeBadge.textContent = `⏱️ ${Number(snap.speedTimeLeft || 0).toFixed(1)}s`;
      modeBadge.classList.toggle('urgent', snap.speedTimeLeft <= 10);
    } else if (snap.mode === 'steps') {
      modeBadge.classList.remove('hidden');
      modeBadge.textContent = `👣 剩余步数 ${snap.stepsLeft}/${snap.islandStepLimit}`;
      modeBadge.classList.toggle('urgent', snap.stepsLeft <= 2);
    } else {
      modeBadge.classList.add('hidden');
      modeBadge.classList.remove('urgent');
    }

    // 无尽 / 竞速 / 步数模式破个人最高岛数纪录时即刻上报对应榜单（board 3/4/5），防止中途切模式丢成绩！
    if (snap.endlessCleared > 0) {
      if (snap.mode === 'endless' && snap.endlessCleared > (gate.save.bestEndlessIslands || 0)) {
        gate.save.bestEndlessIslands = snap.endlessCleared;
        gate.persistSave(false);
        gate.submitScore(CONFIG.LEADERBOARD_ENDLESS, snap.endlessCleared);
      } else if (snap.mode === 'speed' && snap.endlessCleared > (gate.save.bestSpeedIslands || 0)) {
        gate.save.bestSpeedIslands = snap.endlessCleared;
        gate.persistSave(false);
        gate.submitScore(CONFIG.LEADERBOARD_SPEED, snap.endlessCleared);
      } else if (snap.mode === 'steps' && snap.endlessCleared > (gate.save.bestStepsIslands || 0)) {
        gate.save.bestStepsIslands = snap.endlessCleared;
        gate.persistSave(false);
        gate.submitScore(CONFIG.LEADERBOARD_STEPS, snap.endlessCleared);
      }
    }
  },
  onStartRun: () => {
    $('lobby-dock').classList.add('hidden');
    $('swipe-hint').classList.add('hidden');
  },
  onReturnReady: () => {
    $('lobby-dock').classList.remove('hidden');
    $('swipe-hint').classList.remove('hidden');
    refreshGlobalUi();
  },
  onKeyCollected: (collected, total) => {
    gate.save.keysTotal = (gate.save.keysTotal || 0) + 1;
    gate.persistSave(false);
    if (total > 0 && collected >= total) {
      showKeyBanner(`Pick up ${total} Keys`);
    } else {
      showToast(`🔑 获得金钥匙 (${collected}/${total || collected})`, 1600);
    }
  },
  onEvolve: (skin) => {
    showToast(`✨ 形态进化：${skin.name} · ${skin.quote}`, 2200);
  },
  onToast: (msg) => showToast(msg, 2400),
  onCelebrateStart: ({ multiplier, reachedChest }) => {
    $('celebrate-title').textContent = reachedChest ? '🏆 终极宝箱大爆发！' : '🎉 闯关成功！';
    $('celebrate-sub').textContent = `${multiplier}x 超级倍率`;
    $('celebrate-banner').classList.remove('hidden');
  },
  onVictory: (info) => {
    $('celebrate-banner').classList.add('hidden');
    handleVictory(info);
  },
  onGameOver: (info) => {
    $('celebrate-banner').classList.add('hidden');
    handleGameOver(info);
  }
});

function refreshGlobalUi() {
  const unlocked = gate.isUnlocked();
  $('hud-coins').textContent = String(gate.save.coins || 0);

  // 防限流红线：一旦解锁完整版，右上角完整版胶囊直接彻底隐藏！
  const fullBtn = $('btn-full-entry');
  if (unlocked) {
    fullBtn.classList.add('hidden');
  } else {
    fullBtn.classList.remove('hidden');
  }

  // 更新模式浮窗选中态
  document.querySelectorAll('.dock-btn[data-mode]').forEach((btn) => {
    const m = btn.dataset.mode;
    btn.classList.toggle('active', m === currentMode);
  });

  // 录制期模拟解锁按钮
  const simBtn = $('btn-gate-sim');
  if (CONFIG.ALLOW_LOCAL_DEV_SIMULATE && !unlocked) {
    simBtn.classList.remove('hidden');
  } else {
    simBtn.classList.add('hidden');
  }

  refreshAudioIcons();
}

function refreshAudioIcons() {
  const bgmBtn = $('btn-bgm');
  if (bgmBtn) bgmBtn.textContent = (audio.isBgmAudible() || audio.isSfxAudible()) ? '🎵' : '🔇';
}

function renderAudioModal() {
  const list = $('bgm-track-list');
  list.innerHTML = '';

  const options = [
    ...BGM_TRACKS,
    { id: 'off', name: '🔇 关闭背景音乐', sub: '仅保留游戏音效' }
  ];

  options.forEach((tr) => {
    const isActive = tr.id === 'off'
      ? !audio.isBgmAudible()
      : (audio.isBgmAudible() && audio.bgmTrackId === tr.id);
    const btn = document.createElement('button');
    btn.className = `bgm-track-btn${isActive ? ' active' : ''}`;
    btn.innerHTML = `
      <div>
        <div class="bgm-track-name">${tr.name}</div>
        <div class="bgm-track-sub">${tr.sub}</div>
      </div>
      <span class="bgm-track-badge">${isActive ? '播放中' : '切换'}</span>
    `;
    btn.onclick = () => {
      audio.unlock();
      audio.playClick();
      audio.selectBgmTrack(tr.id);
      renderAudioModal();
      refreshAudioIcons();
    };
    list.appendChild(btn);
  });

  const bgmPct = Math.round(audio.bgmVolume * 100);
  const sfxPct = Math.round(audio.sfxVolume * 100);
  $('range-bgm-vol').value = String(bgmPct);
  $('val-bgm-vol').textContent = `${bgmPct}%`;
  $('range-sfx-vol').value = String(sfxPct);
  $('val-sfx-vol').textContent = `${sfxPct}%`;
}

function prepareLobby(mode = currentMode) {
  currentMode = mode;

  // 双轨防卡死兜底保护：未解锁完整版且解锁币不足时，确保停在第 1 关可免费畅玩
  if (currentMode === 'normal' && !gate.isUnlocked() && gate.save.currentLevel > 1 && gate.getUnlockTokens() < CONFIG.UNLOCK_TOKEN_COST) {
    gate.save.currentLevel = 1;
    gate.persistSave(false);
  }

  const levelToLoad = currentMode === 'normal' ? gate.save.currentLevel : 1;
  game.loadLevel(levelToLoad, currentMode, gate.save);

  $('lobby-dock').classList.remove('hidden');
  $('swipe-hint').classList.remove('hidden');
  $('celebrate-banner').classList.add('hidden');
  closeAllModals();
  refreshGlobalUi();
}

function handleVictory(info) {
  gate.save.coins = (gate.save.coins || 0) + info.coinsEarned;
  if (info.maxStack > (gate.save.bestStack || 0)) {
    gate.save.bestStack = info.maxStack;
  }

  const unlocked = gate.isUnlocked();
  if (info.mode === 'normal') {
    if (unlocked) {
      gate.save.currentLevel = Math.max(gate.save.currentLevel, info.levelNum + 1);
    } else {
      // 未解锁玩家：通关第 1 关 +1 枚解锁币，不强行推到第 2 关防死胡同
      gate.addUnlockToken(1);
    }
  }

  gate.persistSave(true);
  refreshGlobalUi();

  // 按事件提交官方排行榜（严格 <= 16777215）
  gate.submitScore(CONFIG.LEADERBOARD_LEVEL, gate.save.currentLevel);
  gate.submitScore(CONFIG.LEADERBOARD_STACK, gate.save.bestStack);

  $('result-badge').textContent = info.reachedChest ? '🏆 冲破最高倍率大宝箱' : '🎉 闯关成功';
  $('result-title').textContent = info.reachedChest ? '收集达标 95%+，横扫终极宝箱！' : `抵达 ${info.multiplier}x 倍率区`;
  const pctStr = typeof info.collectPct === 'number' ? `收集率 ${info.collectPct}%` : '';
  const keyStr = info.totalKeys > 0 ? ` · 钥匙 ${info.keysCollected}/${info.totalKeys}` : '';
  const gapStr = (!info.reachedChest && info.missingForChest > 0)
    ? ` · 距最高倍率宝箱还差 ${info.missingForChest} 块砖`
    : '';
  $('result-subtitle').textContent = `${pctStr}${keyStr}${gapStr}`;
  $('res-max-stack').textContent = String(info.maxStack);
  $('res-mid-label').textContent = '终点倍率';
  $('res-mid-val').textContent = `${info.multiplier}x`;
  $('res-coins').textContent = `+${info.coinsEarned}`;

  const primaryBtn = $('btn-res-primary');
  const secondaryBtn = $('btn-res-secondary');

  if (info.mode === 'normal' && !unlocked) {
    const tokens = gate.getUnlockTokens();
    if (tokens >= CONFIG.UNLOCK_TOKEN_COST) {
      primaryBtn.textContent = `💰 消耗 ${CONFIG.UNLOCK_TOKEN_COST} 币进下一关 ▶`;
      primaryBtn.onclick = () => {
        if (gate.spendUnlockTokens(CONFIG.UNLOCK_TOKEN_COST)) {
          gate.save.currentLevel += 1;
          gate.persistSave(true);
          prepareLobby('normal');
        }
      };
      secondaryBtn.textContent = '🔄 重玩第 1 关';
      secondaryBtn.onclick = () => prepareLobby('normal');
    } else {
      primaryBtn.textContent = '🔓 开启完整版（进下一关）';
      primaryBtn.onclick = () => openGateModal(() => {
        gate.save.currentLevel = Math.max(2, gate.save.currentLevel + 1);
        gate.persistSave(true);
        prepareLobby('normal');
      });
      secondaryBtn.textContent = `🔄 重玩第 1 关（解锁币 ${tokens}/${CONFIG.UNLOCK_TOKEN_COST}）`;
      secondaryBtn.onclick = () => prepareLobby('normal');
    }
  } else {
    primaryBtn.textContent = info.mode === 'normal' ? `继续第 ${gate.save.currentLevel} 关 ▶` : '再来一局 ▶';
    primaryBtn.onclick = () => prepareLobby(info.mode);
    secondaryBtn.textContent = '🔄 重玩当前局';
    secondaryBtn.onclick = () => {
      if (info.mode === 'normal' && unlocked && gate.save.currentLevel > 1) {
        game.loadLevel(info.levelNum, 'normal', gate.save);
        $('lobby-dock').classList.remove('hidden');
        $('swipe-hint').classList.remove('hidden');
        closeAllModals();
      } else {
        prepareLobby(info.mode);
      }
    };
  }

  openModal('modal-result');
}

function handleGameOver(info) {
  let reward = Math.max(15, Math.round(info.maxStack * 0.6));
  if (info.mode === 'endless') {
    reward = Math.round(info.endlessCleared * 60 + info.maxStack);
    if (info.endlessCleared > (gate.save.bestEndlessIslands || 0)) {
      gate.save.bestEndlessIslands = info.endlessCleared;
    }
    gate.submitScore(CONFIG.LEADERBOARD_ENDLESS, gate.save.bestEndlessIslands);
  } else if (info.mode === 'speed') {
    reward = Math.round(info.endlessCleared * 80 + info.maxStack);
    if (info.endlessCleared > (gate.save.bestSpeedIslands || 0)) {
      gate.save.bestSpeedIslands = info.endlessCleared;
    }
    gate.submitScore(CONFIG.LEADERBOARD_SPEED, gate.save.bestSpeedIslands);
  } else if (info.mode === 'steps') {
    reward = Math.round(info.endlessCleared * 90 + info.maxStack);
    if (info.endlessCleared > (gate.save.bestStepsIslands || 0)) {
      gate.save.bestStepsIslands = info.endlessCleared;
    }
    gate.submitScore(CONFIG.LEADERBOARD_STEPS, gate.save.bestStepsIslands);
  }

  if (info.maxStack > (gate.save.bestStack || 0)) {
    gate.save.bestStack = info.maxStack;
    gate.submitScore(CONFIG.LEADERBOARD_STACK, gate.save.bestStack);
  }

  gate.save.coins = (gate.save.coins || 0) + reward;
  gate.persistSave(true);
  refreshGlobalUi();

  const isEndlessLike = info.mode === 'endless' || info.mode === 'speed' || info.mode === 'steps';
  if (info.mode === 'speed' && info.isTimeUp) {
    $('result-badge').textContent = '⚡ 60秒竞速结算';
    $('result-title').textContent = `1分钟征服 ${info.endlessCleared} 座岛！`;
  } else if (info.mode === 'steps') {
    $('result-badge').textContent = '👣 步数挑战结算';
    $('result-title').textContent = `极限步数征服 ${info.endlessCleared} 座岛！`;
  } else if (info.mode === 'endless') {
    $('result-badge').textContent = '♾️ 无尽跳岛结算';
    $('result-title').textContent = `无尽跳岛征服 ${info.endlessCleared} 座岛！`;
  } else {
    $('result-badge').textContent = '💥 坠崖翻车';
    $('result-title').textContent = '差一点就过桥了！';
  }

  $('result-subtitle').textContent = info.reason || '金砖耗尽，请多绕一圈收集后再出岛！';
  $('res-max-stack').textContent = String(info.maxStack);
  $('res-mid-label').textContent = isEndlessLike ? '征服岛数' : '当前关卡';
  $('res-mid-val').textContent = isEndlessLike ? `${info.endlessCleared} 岛` : `Lv.${info.levelNum}`;
  $('res-coins').textContent = `+${reward}`;

  const primaryBtn = $('btn-res-primary');
  const secondaryBtn = $('btn-res-secondary');
  primaryBtn.textContent = '🔄 立即重来';
  primaryBtn.onclick = () => prepareLobby(info.mode);
  secondaryBtn.textContent = '🏁 返回闯关模式';
  secondaryBtn.onclick = () => prepareLobby('normal');

  openModal('modal-result');
}

// 弹窗管理
function openModal(id) {
  closeAllModals();
  $(id).classList.remove('hidden');
  if (id === 'modal-gate') gate.isGateModalOpen = true;
}

function closeModal(id) {
  $(id).classList.add('hidden');
  if (id === 'modal-gate') gate.isGateModalOpen = false;
}

function closeAllModals() {
  document.querySelectorAll('.modal-mask').forEach((el) => el.classList.add('hidden'));
  gate.isGateModalOpen = false;
}

function openGateModal(afterUnlockAction = null) {
  gate.pendingActionAfterUnlock = afterUnlockAction;
  renderGateChecklist();
  $('gate-msg').textContent = '';
  openModal('modal-gate');
}

function renderGateChecklist() {
  const s = gate.status;
  const setRow = (id, ok) => {
    const li = $(id);
    li.classList.toggle('done', ok);
    li.querySelector('.chk-icon').textContent = ok ? '✅' : '⬜';
  };
  setRow('chk-like', s.liked);
  setRow('chk-coin', s.coinCount >= 2);
  $('chk-coin-num').textContent = `${Math.min(2, s.coinCount)}/2`;
  setRow('chk-fav', s.favorited);
  setRow('chk-follow', s.followed);
  refreshGlobalUi();
}

function syncSkinPolicyToGame() {
  game.applySkinPolicy(
    gate.isUnlocked(),
    gate.save.lockedSkinStage,
    gate.save.lockedCoinStage,
    gate.save.autoEvolveCoins,
    gate.save.ownedSkins,
    gate.save.ownedCoins
  );
}

// 执行盲盒抽奖（100 单抽 / 800 十连；重复自动转化为对应万能碎片 +1）
function performGacha(poolType, count) {
  const unlocked = gate.isUnlocked();
  if (!unlocked) {
    openGateModal(() => {
      openModal('modal-skins');
      renderSkinModal();
    });
    return;
  }

  const cost = count === 10 ? CONFIG.GACHA_TEN_COST : CONFIG.GACHA_SINGLE_COST;
  if ((gate.save.coins || 0) < cost) {
    showToast(`💰 金币不足！需要 ${cost} 金币，再去冲几把大宝箱吧！`);
    return;
  }

  gate.save.coins -= cost;

  const isCoinPool = poolType === 'coin';
  const candidates = isCoinPool
    ? CONFIG.COIN_SKINS.filter((c) => !c.free)
    : CONFIG.SKINS.filter((s) => !s.free);
  const ownedArr = isCoinPool ? gate.save.ownedCoins : gate.save.ownedSkins;
  const ownedSet = new Set(ownedArr);

  const results = [];
  let newCount = 0;
  let shardGain = 0;

  for (let i = 0; i < count; i++) {
    const pick = candidates[Math.floor(Math.random() * candidates.length)];
    const id = isCoinPool ? pick.id : pick.stage;
    const isNew = !ownedSet.has(id);
    if (isNew) {
      ownedSet.add(id);
      ownedArr.push(id);
      newCount++;
    } else {
      shardGain++;
    }
    results.push({ item: pick, isNew });
  }

  if (isCoinPool) {
    gate.save.coinShards = (gate.save.coinShards || 0) + shardGain;
  } else {
    gate.save.frogShards = (gate.save.frogShards || 0) + shardGain;
  }

  gate.persistSave(true);
  refreshGlobalUi();
  syncSkinPolicyToGame();
  audio.playVictory(newCount > 0);

  // 展示开箱结果弹窗
  const poolLabel = isCoinPool ? '硬币盲盒' : '小跳蛙盲盒';
  const shardLabel = isCoinPool ? '硬币万能碎片' : '小跳蛙万能碎片';
  $('gacha-res-title').textContent = `🎁 ${poolLabel} ${count === 10 ? '十连开箱' : '单抽结果'}`;
  $('gacha-res-summary').textContent = `新解锁 ${newCount} 款 · 重复转化 +${shardGain} 枚${shardLabel}`;

  const resGrid = $('gacha-res-grid');
  resGrid.className = `gacha-res-grid${count === 1 ? ' single' : ''}`;
  resGrid.innerHTML = '';
  results.forEach(({ item, isNew }) => {
    const card = document.createElement('div');
    card.className = `gacha-res-item${isNew ? ' is-new' : ''}`;
    card.innerHTML = `
      <img src="${item.imageUrl}?v=1.2.2" alt="${item.name}" />
      <div class="gacha-res-name">${item.name}</div>
      <span class="gacha-res-badge ${isNew ? 'new' : 'dup'}">${isNew ? '✨ NEW' : '🧩 碎片+1'}</span>
    `;
    resGrid.appendChild(card);
  });

  const againBtn = $('btn-gacha-again');
  againBtn.textContent = count === 10 ? `再来十连 (💰${CONFIG.GACHA_TEN_COST})` : `再抽一次 (💰${CONFIG.GACHA_SINGLE_COST})`;
  againBtn.onclick = () => {
    audio.playClick();
    performGacha(poolType, count);
  };
  $('btn-gacha-back').onclick = () => {
    audio.playClick();
    openModal('modal-skins');
    renderSkinModal();
  };

  openModal('modal-gacha-result');
}

function renderSkinModal() {
  const unlocked = gate.isUnlocked();
  const autoEvolveCoins = gate.save.autoEvolveCoins !== undefined ? Boolean(gate.save.autoEvolveCoins) : true;
  const ownedSkins = new Set(gate.save.ownedSkins || [0]);
  const ownedCoins = new Set(gate.save.ownedCoins || [0]);
  const frogShards = gate.save.frogShards || 0;
  const coinShards = gate.save.coinShards || 0;

  $('owned-frog-cnt').textContent = String(ownedSkins.size);
  $('owned-coin-cnt').textContent = String(ownedCoins.size);
  $('gacha-coins-val').textContent = String(gate.save.coins || 0);

  const isCoinTab = activeSkinTab === 'coin';
  $('gacha-shard-text').textContent = isCoinTab
    ? `🧩 硬币万能碎片：${coinShards}/${CONFIG.SHARD_UNLOCK_COST}`
    : `🧩 小跳蛙万能碎片：${frogShards}/${CONFIG.SHARD_UNLOCK_COST}`;

  $('btn-gacha-1').onclick = () => {
    audio.playClick();
    performGacha(activeSkinTab, 1);
  };
  $('btn-gacha-10').onclick = () => {
    audio.playClick();
    performGacha(activeSkinTab, 10);
  };

  document.querySelectorAll('.skin-tab').forEach((tab) => {
    tab.classList.toggle('active', tab.dataset.skintab === activeSkinTab);
    tab.onclick = () => {
      audio.playClick();
      activeSkinTab = tab.dataset.skintab;
      renderSkinModal();
    };
  });

  const autoBtn = $('btn-skin-auto');
  autoBtn.classList.toggle('active', gate.save.lockedSkinStage === -1);
  autoBtn.onclick = () => {
    audio.playClick();
    if (!unlocked) {
      openGateModal(() => renderSkinModal());
      return;
    }
    gate.save.lockedSkinStage = -1;
    gate.persistSave(true);
    syncSkinPolicyToGame();
    renderSkinModal();
    showToast('✨ 已开启：仅从已拥有图鉴中随层数自动进化');
  };

  const coinEvolveBtn = $('btn-coin-evolve-toggle');
  coinEvolveBtn.classList.toggle('active', autoEvolveCoins);
  coinEvolveBtn.textContent = `🔄 自动进化换硬币：${autoEvolveCoins ? '开' : '关'}`;
  coinEvolveBtn.onclick = () => {
    audio.playClick();
    if (!unlocked) {
      openGateModal(() => renderSkinModal());
      return;
    }
    gate.save.autoEvolveCoins = !autoEvolveCoins;
    gate.persistSave(true);
    syncSkinPolicyToGame();
    renderSkinModal();
    showToast(gate.save.autoEvolveCoins ? '🔄 自动进化时将同步切换已拥有硬币' : '🔒 自动进化时保持当前选中的硬币不变');
  };

  const grid = $('skin-grid');
  grid.innerHTML = '';

  if (isCoinTab) {
    const curCoin = unlocked ? (gate.save.lockedCoinStage || 0) : 0;
    CONFIG.COIN_SKINS.forEach((coin) => {
      const isOwned = coin.free || (unlocked && ownedCoins.has(coin.id));
      const canCraft = unlocked && !isOwned && coinShards >= CONFIG.SHARD_UNLOCK_COST;
      const isSelected = isOwned && curCoin === coin.id;

      const item = document.createElement('button');
      item.className = `skin-item${isSelected ? ' selected' : ''}${!isOwned ? ' locked' : ''}${canCraft ? ' can-craft' : ''}`;
      const thumbHtml = coin.imageUrl
        ? `<img class="skin-thumb" src="${coin.imageUrl}?v=1.2.2" alt="${coin.name}" loading="lazy" />`
        : `<div class="skin-thumb" style="border-radius:50%;background:radial-gradient(circle at 35% 35%, #fef08a, #f59e0b 65%, #b45309);border:4px solid #d97706;"></div>`;
      const tagText = isOwned ? (isSelected ? '使用中' : '已拥有') : (canCraft ? '🧩 10片解锁' : '🔒 未获得');
      item.innerHTML = `
        <span class="skin-tag">${tagText}</span>
        ${thumbHtml}
        <div class="skin-name">${coin.name}</div>
        <div class="skin-meta">${isOwned ? '点击出战' : (canCraft ? '点此消耗10碎片' : '盲盒抽奖获取')}</div>
      `;
      item.onclick = () => {
        audio.playClick();
        if (!unlocked && !coin.free) {
          openGateModal(() => { openModal('modal-skins'); renderSkinModal(); });
          return;
        }
        if (!isOwned) {
          if (coinShards >= CONFIG.SHARD_UNLOCK_COST) {
            gate.save.coinShards -= CONFIG.SHARD_UNLOCK_COST;
            gate.save.ownedCoins.push(coin.id);
            gate.save.lockedCoinStage = coin.id;
            if (gate.save.lockedSkinStage === -1 && gate.save.autoEvolveCoins) {
              gate.save.autoEvolveCoins = false;
            }
            gate.persistSave(true);
            syncSkinPolicyToGame();
            audio.playEvolve();
            renderSkinModal();
            showToast(`🧩 消耗 10 硬币万能碎片，成功解锁【${coin.name}】！`);
          } else {
            showToast(`🎲 请用上方盲盒抽奖，或集满 10 枚硬币万能碎片解锁（当前 ${coinShards}/10）`);
          }
          return;
        }
        gate.save.lockedCoinStage = coin.id;
        if (gate.save.lockedSkinStage === -1 && gate.save.autoEvolveCoins) {
          gate.save.autoEvolveCoins = false;
        }
        gate.persistSave(true);
        syncSkinPolicyToGame();
        renderSkinModal();
        showToast(`💰 已切换硬币外观：${coin.name}`);
      };
      grid.appendChild(item);
    });
    return;
  }

  CONFIG.SKINS.forEach((skin) => {
    const isOwned = skin.free || (unlocked && ownedSkins.has(skin.stage));
    const canCraft = unlocked && !isOwned && frogShards >= CONFIG.SHARD_UNLOCK_COST;
    const isSelected = isOwned && (gate.save.lockedSkinStage === skin.stage || (!unlocked && skin.stage === 0));

    const item = document.createElement('button');
    item.className = `skin-item${isSelected ? ' selected' : ''}${!isOwned ? ' locked' : ''}${canCraft ? ' can-craft' : ''}`;
    const tagText = isOwned ? (isSelected ? '使用中' : '已拥有') : (canCraft ? '🧩 10片解锁' : '🔒 未获得');
    item.innerHTML = `
      <span class="skin-tag">${tagText}</span>
      <img class="skin-thumb" src="${skin.imageUrl}?v=1.1.0" alt="${skin.name}" loading="lazy" />
      <div class="skin-name">${skin.name}</div>
      <div class="skin-meta">${isOwned ? '点击出战' : (canCraft ? '点此消耗10碎片' : '盲盒抽奖获取')}</div>
    `;
    item.onclick = () => {
      audio.playClick();
      if (!unlocked && !skin.free) {
        openGateModal(() => { openModal('modal-skins'); renderSkinModal(); });
        return;
      }
      if (!isOwned) {
        if (frogShards >= CONFIG.SHARD_UNLOCK_COST) {
          gate.save.frogShards -= CONFIG.SHARD_UNLOCK_COST;
          gate.save.ownedSkins.push(skin.stage);
          gate.save.lockedSkinStage = skin.stage;
          gate.persistSave(true);
          syncSkinPolicyToGame();
          audio.playEvolve();
          renderSkinModal();
          showToast(`🧩 消耗 10 小跳蛙万能碎片，成功解锁【${skin.name}】！`);
        } else {
          showToast(`🎲 请用上方盲盒抽奖，或集满 10 枚小跳蛙万能碎片解锁（当前 ${frogShards}/10）`);
        }
        return;
      }
      gate.save.lockedSkinStage = skin.stage;
      gate.persistSave(true);
      syncSkinPolicyToGame();
      renderSkinModal();
      showToast(`👑 已切换：${skin.name}`);
    };
    grid.appendChild(item);
  });
}

function renderWorkshopModal() {
  const unlocked = gate.isUnlocked();
  const list = $('workshop-list');
  list.innerHTML = '';
  const mapKey = {
    startTiles: 'startTilesLv',
    doubleRate: 'doubleRateLv',
    coinBonus: 'coinBonusLv'
  };

  Object.values(CONFIG.UPGRADES).forEach((u) => {
    const saveKey = mapKey[u.id];
    const lv = gate.save[saveKey] || 0;
    const isMax = lv >= u.maxLv;
    const cost = u.baseCost + lv * u.costStep;

    const row = document.createElement('div');
    row.className = 'ws-item';
    row.innerHTML = `
      <div>
        <div class="ws-title">${u.name} <span style="color:#d97706">Lv.${lv}/${u.maxLv}</span></div>
        <div class="ws-desc">${u.desc}</div>
      </div>
      <button class="ws-btn" ${isMax ? 'disabled' : ''}>${isMax ? '已满级' : (!unlocked ? '🔒 待开启' : `💰 ${cost}`)}</button>
    `;
    row.querySelector('.ws-btn').onclick = () => {
      audio.playClick();
      if (!unlocked) {
        openGateModal(() => {
          openModal('modal-workshop');
          renderWorkshopModal();
        });
        return;
      }
      if (isMax) return;
      if ((gate.save.coins || 0) < cost) {
        showToast('🪙 金币不足，多冲几把大宝箱吧！');
        return;
      }
      gate.save.coins -= cost;
      gate.save[saveKey] = lv + 1;
      gate.persistSave(true);
      refreshGlobalUi();
      renderWorkshopModal();
      if (game.state === 'ready') prepareLobby(currentMode);
      showToast(`⚒️ ${u.name} 升至 Lv.${lv + 1}！`);
    };
    list.appendChild(row);
  });
}

async function renderRankModal(board = activeRankBoard, forceRefresh = false) {
  activeRankBoard = board;
  document.querySelectorAll('.rank-tab').forEach((t) => {
    t.classList.toggle('active', Number(t.dataset.board) === board);
  });
  const list = $('rank-list');
  list.innerHTML = '<div style="text-align:center;color:#64748b;padding:20px;">加载榜单中...</div>';
  const res = await gate.getLeaderboard(board, forceRefresh);
  list.innerHTML = '';

  if (res.rateLimited) {
    list.innerHTML = '<div style="text-align:center;color:#d97706;padding:20px;">请求太频繁啦，请稍等几秒再点刷新~</div>';
    return;
  }

  if (!res.items || res.items.length === 0) {
    list.innerHTML = '<div style="text-align:center;color:#64748b;padding:20px;">暂无上榜数据，快去冲一局抢占榜首吧！</div>';
    return;
  }

  const unit = board === 1 ? '关' : board === 2 ? '层' : '岛';
  res.items.forEach((it) => {
    const row = document.createElement('div');
    row.className = `rank-row${it.isMe ? ' me' : ''}`;
    row.innerHTML = `
      <span>#${it.rank} ${it.name}</span>
      <span>${it.score} ${unit}</span>
    `;
    list.appendChild(row);
  });
}

// =========================================================================
// 绑定交互事件：触屏滑动 + 鼠标滑动 + 键盘方向键/WASD + 按钮事件
// =========================================================================
function bindEvents() {
  const canvasEl = $('game-canvas');
  let startX = 0;
  let startY = 0;
  let tracking = false;

  const onPointerDown = (e) => {
    if (e.target !== canvasEl && !canvasEl.contains(e.target)) return;
    audio.unlock();
    tracking = true;
    startX = e.clientX;
    startY = e.clientY;
  };

  const onPointerMove = (e) => {
    if (!tracking) return;
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;
    const threshold = 22;
    if (Math.abs(dx) < threshold && Math.abs(dy) < threshold) return;

    if (Math.abs(dx) > Math.abs(dy)) {
      game.handleDirectionInput(dx > 0 ? 'right' : 'left');
    } else {
      game.handleDirectionInput(dy > 0 ? 'down' : 'up');
    }
    // 连续滑动不松手即可连续拐弯！
    startX = e.clientX;
    startY = e.clientY;
  };

  const onPointerUp = () => {
    tracking = false;
  };

  canvasEl.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('pointercancel', onPointerUp);

  window.addEventListener('keydown', (e) => {
    const tag = (e.target && e.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    audio.unlock();
    if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
      e.preventDefault();
      game.handleDirectionInput('up');
    } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
      e.preventDefault();
      game.handleDirectionInput('down');
    } else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
      e.preventDefault();
      game.handleDirectionInput('left');
    } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
      e.preventDefault();
      game.handleDirectionInput('right');
    } else if (e.key === 'r' || e.key === 'R') {
      game.restartCurrentIsland();
    }
  });

  // 顶栏按钮
  $('btn-undo').onclick = () => {
    audio.unlock();
    game.restartCurrentIsland();
  };

  $('btn-full-entry').onclick = () => {
    audio.unlock();
    audio.playClick();
    openGateModal();
  };

  $('btn-rank').onclick = () => {
    audio.unlock();
    audio.playClick();
    openModal('modal-rank');
    renderRankModal(activeRankBoard, false);
  };

  const openAudioSettings = () => {
    audio.unlock();
    audio.playClick();
    openModal('modal-audio');
    renderAudioModal();
  };

  $('btn-bgm').onclick = openAudioSettings;

  $('range-bgm-vol').oninput = (e) => {
    const pct = Number(e.target.value);
    $('val-bgm-vol').textContent = `${pct}%`;
    audio.setBgmVolume(pct / 100);
    renderAudioModal();
    refreshAudioIcons();
  };

  $('range-sfx-vol').oninput = (e) => {
    const pct = Number(e.target.value);
    $('val-sfx-vol').textContent = `${pct}%`;
    audio.setSfxVolume(pct / 100);
    refreshAudioIcons();
  };

  $('range-sfx-vol').onchange = () => {
    audio.playCollectTile();
  };

  // 录制期隐蔽重置手势：连点左上角金币胶囊 3 次重置模拟解锁状态
  $('pill-coins').onclick = () => {
    if (!CONFIG.ALLOW_LOCAL_DEV_SIMULATE) return;
    coinTapCount++;
    clearTimeout(coinTapTimer);
    coinTapTimer = setTimeout(() => { coinTapCount = 0; }, 900);
    if (coinTapCount >= 3) {
      coinTapCount = 0;
      if (gate.isUnlocked()) {
        gate.resetUnlockForDev();
        prepareLobby('normal');
        showToast('🔧 已重置为未解锁试玩态（录制辅助）');
      }
    }
  };

  // 第 2 行功能浮窗条
  document.querySelectorAll('.dock-btn[data-mode]').forEach((btn) => {
    btn.onclick = () => {
      audio.unlock();
      audio.playClick();
      const targetMode = btn.dataset.mode;
      if (targetMode === 'normal') {
        prepareLobby('normal');
        return;
      }
      gate.requireFullUnlock(
        () => prepareLobby(targetMode),
        () => openGateModal(() => prepareLobby(targetMode))
      );
    };
  });

  $('dock-skins').onclick = () => {
    audio.unlock();
    audio.playClick();
    openModal('modal-skins');
    renderSkinModal();
  };

  $('dock-workshop').onclick = () => {
    audio.unlock();
    audio.playClick();
    openModal('modal-workshop');
    renderWorkshopModal();
  };

  // 弹窗关闭
  document.querySelectorAll('[data-close]').forEach((btn) => {
    btn.onclick = () => {
      audio.playClick();
      closeModal(btn.dataset.close);
    };
  });

  // 完整版核验按钮
  $('btn-gate-goto').onclick = async () => {
    audio.playClick();
    const res = await gate.navigateToVideo();
    if (!res.ok && res.msg) {
      $('gate-msg').textContent = res.msg;
    }
  };

  $('btn-gate-verify').onclick = async () => {
    audio.playClick();
    $('gate-msg').textContent = '正在核验互动状态...';
    const res = await gate.verifyFromBili(false);
    renderGateChecklist();
    $('gate-msg').textContent = res.msg || '';
  };

  $('btn-gate-sim').onclick = () => {
    audio.playClick();
    gate.simulateUnlockForDev();
  };

  // 排行榜切换与刷新
  document.querySelectorAll('.rank-tab').forEach((tab) => {
    tab.onclick = () => {
      audio.playClick();
      renderRankModal(Number(tab.dataset.board), false);
    };
  });
  $('btn-rank-refresh').onclick = () => {
    audio.playClick();
    renderRankModal(activeRankBoard, true);
  };
}

bindEvents();
prepareLobby('normal');
