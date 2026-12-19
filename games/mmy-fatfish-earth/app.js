(() => {
  const C = window.FishConfig;
  const $ = id => document.getElementById(id);
  const game = new window.FishGame();
  const renderer = new window.FishRenderer($('gameCanvas'));
  const audio = new window.FishAudio();
  const toy = new window.FishToy(C.bili);
  const save = new window.FishSave();
  let pendingSave = save.load();
  game.state.paused = true;
  const keys = new Set(), stick = { x: 0, y: 0 };
  let stickPointer = null, heldAttack = false, last = performance.now(), accumulator = 0, hudClock = 0;
  let lastLog = 0, toastUntil = 0, renderedVersion = -1, shownDraft = null;
  let runId = makeRunId(), scoreSubmitted = false, scoreAttempted = false, rankWasPaused = false, rankOpen = false, starting = false;
  let supportOpen = false, supportWasPaused = false;
  let saveClock = 0, saveFailureShown = false;
  function makeRunId() { return globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`; }
  const formatTime = value => { const n = Math.floor(Math.max(0, value)); return `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`; };

  function clearInput() { keys.clear(); heldAttack = false; stick.x = stick.y = 0; stickPointer = null; $('joystickKnob').style.transform = ''; }
  function showSavedRun() {
    const saved = $('savedRunStatus');
    saved.hidden = !pendingSave;
    $('resumeButton').hidden = !pendingSave;
    $('startButton').textContent = pendingSave ? '重新开局' : '开始游戏';
    if (pendingSave) {
      const s = pendingSave.snapshot.state;
      saved.textContent = `发现未完成战局：存活 ${formatTime(s.elapsed)} · BOSS ${s.bossRank} 阶 · ${Math.round(s.fish.hp)} 生命。可继续上局。`;
    }
  }
  function persistRun() {
    if (!$('startOverlay').hidden || game.state.ended) return;
    const wasPaused = supportOpen ? supportWasPaused : rankOpen ? rankWasPaused : game.state.paused;
    if (!save.write(game, runId, wasPaused) && !saveFailureShown) {
      saveFailureShown = true;
      game.log('自动存档不可用', '请检查浏览器存储权限，当前进度可能无法在退出后恢复。');
    }
  }
  function reset() {
    save.clear(); pendingSave = null; saveClock = 0; saveFailureShown = false;
    clearInput(); game.reset(); game.state.paused = true; renderer.camera = 0; renderer.deathClock = 0;
    accumulator = 0; last = performance.now(); lastLog = 0; renderedVersion = -1; shownDraft = null;
    runId = makeRunId(); scoreSubmitted = false; scoreAttempted = false; rankOpen = false; supportOpen = false;
    $('endingOverlay').hidden = true; $('reviveOverlay').hidden = true; $('rankOverlay').hidden = true; $('supportOverlay').hidden = true; $('startOverlay').hidden = false;
    $('scoreSubmitStatus').textContent = ''; showSavedRun(); syncHud(); refreshSupport();
  }
  function togglePause() { if (!game.state.running || game.state.draft || !$('startOverlay').hidden || rankOpen || supportOpen) return; game.state.paused = !game.state.paused; clearInput(); persistRun(); syncHud(); }
  $('pauseButton').addEventListener('click', togglePause);
  $('restartButton').addEventListener('click', reset);
  $('replayButton').addEventListener('click', reset);
  const bvid = C.bili.videoBvid;
  const videoReady = /^BV[0-9A-Za-z]{10}$/.test(bvid);
  if (videoReady) for (const id of ['videoLink', 'videoGameLink', 'reviveVideoLink']) $(id).href = `https://m.bilibili.com/video/${bvid}/`;
  function openSupport(check = true) {
    if (supportOpen || rankOpen || !$('startOverlay').hidden || game.state.revivePending || game.state.ended) return false;
    supportOpen = true; supportWasPaused = game.state.paused; game.state.paused = true;
    clearInput(); $('supportOverlay').hidden = false;
    if (check) { $('supportGameStatus').textContent = '正在核验互动状态…'; refreshSupport(); }
    syncHud(); return true;
  }
  // navigate 必须在按钮的点击手势内直接调用；失败时才显示已验证过的手机网页备用入口。
  function jumpToVideo(statusId, fallbackId) {
    const status = $(statusId), fallback = $(fallbackId);
    if (!videoReady) { status.textContent = '视频 BV 号无效，暂不能跳转。'; return; }
    persistRun();
    fallback.hidden = true;
    const api = toy.api();
    if (typeof api?.navigate !== 'function') {
      status.textContent = '当前环境不支持 Toy 站内跳转，请点备用网页版视频入口。'; fallback.hidden = false; return;
    }
    status.textContent = '正在站内打开视频…';
    try {
      Promise.resolve(api.navigate({ type: 'video', id: bvid })).catch(error => {
        status.textContent = `站内跳转失败：${error?.message || '请稍后重试'}。可点备用网页版视频入口。`;
        fallback.hidden = false;
      });
    } catch (error) {
      status.textContent = `站内跳转失败：${error?.message || '请稍后重试'}。可点备用网页版视频入口。`;
      fallback.hidden = false;
    }
  }
  $('startVideoButton').addEventListener('click', () => jumpToVideo('supportStatus', 'videoLink'));
  $('videoGameButton').addEventListener('click', () => jumpToVideo('supportGameStatus', 'videoGameLink'));
  $('reviveVideoButton').addEventListener('click', () => jumpToVideo('reviveStatus', 'reviveVideoLink'));
  $('videoJumpButton').addEventListener('click', () => {
    if (openSupport(false)) jumpToVideo('supportGameStatus', 'videoGameLink');
  });
  async function refreshSupport() {
    const result = await toy.check();
    const message = `${result.message}；关注${result.follow ? '已核验' : '未核验'}`;
    $('supportStatus').textContent = message;
    $('supportGameStatus').textContent = message;
    return result;
  }
  $('checkSupportButton').addEventListener('click', refreshSupport);
  $('supportButton').addEventListener('click', () => openSupport());
  $('supportGameCheck').addEventListener('click', refreshSupport);
  $('supportClose').addEventListener('click', () => {
    supportOpen = false; $('supportOverlay').hidden = true; game.state.paused = supportWasPaused; last = performance.now(); persistRun(); syncHud();
  });
  $('resumeButton').addEventListener('click', async () => {
    if (!pendingSave || starting) return;
    starting = true; $('resumeButton').disabled = true;
    const saved = pendingSave, wasPaused = saved.snapshot.state.paused;
    if (!game.restoreRun(saved.snapshot)) {
      save.clear(); pendingSave = null; game.reset(); game.state.paused = true;
      showSavedRun(); $('supportStatus').textContent = '存档内容无法恢复，请重新开局。';
      starting = false; $('resumeButton').disabled = false; syncHud(); return;
    }
    game.state.paused = true;
    runId = saved.runId; renderer.camera = Math.max(0, game.state.fish.x - 420); renderer.deathClock = 0;
    $('supportStatus').textContent = '正在核验上局的互动奖励…';
    try {
      const result = await refreshSupport();
      if (!result.triple) game.revokeStarterSkills();
      pendingSave = null; $('startOverlay').hidden = true;
      game.state.paused = game.state.revivePending ? true : wasPaused;
      last = performance.now(); accumulator = 0; persistRun(); syncHud();
    } finally { starting = false; $('resumeButton').disabled = false; }
  });
  $('startButton').addEventListener('click', async () => {
    if (starting) return;
    if (pendingSave) { save.clear(); pendingSave = null; showSavedRun(); }
    starting = true; $('startButton').disabled = true; $('supportStatus').textContent = '正在核验互动状态…';
    try {
      const result = await refreshSupport();
      if (result.triple) game.grantStarterSkills(2);
      game.state.paused = false; $('startOverlay').hidden = true;
      if (!result.triple) game.log('普通开局', result.message);
      persistRun();
    } finally { starting = false; $('startButton').disabled = false; syncHud(); }
  });
  $('reviveButton').addEventListener('click', async () => {
    $('reviveButton').disabled = true; $('reviveStatus').textContent = '正在核验关注…';
    const followed = await toy.checkFollow();
    if (followed && game.revive()) { $('reviveOverlay').hidden = true; $('reviveStatus').textContent = ''; persistRun(); }
    else $('reviveStatus').textContent = '未核验到关注。请在 B 站 Toy 登录并关注主播后重试；本地预览无法核验。';
    $('reviveButton').disabled = false; syncHud();
  });
  $('declineReviveButton').addEventListener('click', () => { game.declineRevive(); save.clear(); $('reviveOverlay').hidden = true; syncHud(); });
  async function submitScore() {
    if (!game.state.ended || scoreSubmitted) return;
    scoreAttempted = true;
    const submittedRunId = runId, submittedScore = Math.max(0, Math.floor(game.state.score));
    $('scoreSubmitStatus').textContent = '正在累计并上传本局分数…'; $('retryScoreButton').disabled = true;
    try { const total = await toy.submitRun(submittedRunId, submittedScore); if (runId !== submittedRunId) return; scoreSubmitted = true; $('scoreSubmitStatus').textContent = `B 站总分已更新：${total.toLocaleString()}`; }
    catch (error) { if (runId !== submittedRunId) return; $('scoreSubmitStatus').textContent = `上传失败：${error?.message || '请稍后重试'}。本局可点重试。`; }
    $('retryScoreButton').disabled = scoreSubmitted;
  }
  $('retryScoreButton').addEventListener('click', submitScore);
  async function loadRanks() {
    $('rankStatus').textContent = '正在读取 B 站 Toy 总榜…'; $('rankRefresh').disabled = true;
    try {
      const { list, mine } = await toy.loadRanks();
      const rows = list.filter(item => Number.isInteger(item?.rank) && item.rank > 0 && Number.isSafeInteger(item.score) && typeof item.nickname === 'string').map(item => {
        const row = document.createElement('div'); row.className = 'rank-row';
        const rank = document.createElement('strong'); rank.textContent = String(item.rank);
        const avatar = /^https:\/\//i.test(item.avatar || '') ? document.createElement('img') : document.createElement('i');
        if (avatar.tagName === 'IMG') { avatar.src = item.avatar; avatar.alt = ''; avatar.loading = 'lazy'; avatar.referrerPolicy = 'no-referrer'; }
        else avatar.className = 'rank-avatar';
        const name = document.createElement('span'); name.textContent = item.nickname;
        const score = document.createElement('b'); score.textContent = item.score.toLocaleString();
        row.append(rank, avatar, name, score); return row;
      });
      $('rankRows').replaceChildren(...rows);
      $('rankStatus').textContent = rows.length ? '全站总分榜 · 前 20 名' : '暂无上榜玩家';
      $('myRank').textContent = mine?.ranked === true ? `我的排名：第 ${mine.rank} 名 · ${mine.score.toLocaleString()} 分` : '我的排名：尚未上榜或未登录';
    } catch (error) { $('rankStatus').textContent = error?.message || '榜单读取失败'; $('rankRows').replaceChildren(); $('myRank').textContent = ''; }
    $('rankRefresh').disabled = false;
  }
  $('rankButton').addEventListener('click', () => { if (rankOpen) return; rankOpen = true; rankWasPaused = game.state.paused; game.state.paused = true; clearInput(); $('rankOverlay').hidden = false; loadRanks(); });
  $('rankRefresh').addEventListener('click', loadRanks);
  $('rankClose').addEventListener('click', () => { rankOpen = false; $('rankOverlay').hidden = true; game.state.paused = rankWasPaused; });
  const onReturn = () => { if (!document.hidden) { refreshSupport(); last = performance.now(); } };
  window.addEventListener('focus', onReturn);
  document.addEventListener('visibilitychange', onReturn);
  $('musicButton').addEventListener('click', () => {
    const enabled = audio.toggle();
    $('musicButton').textContent = enabled ? '♫ 开' : '♫ 关';
    $('musicButton').setAttribute('aria-pressed', String(enabled));
  });
  document.addEventListener('pointerdown', () => audio.unlock(), { passive: true });
  document.addEventListener('keydown', () => audio.unlock());

  function renderSlots() {
    const s = game.state;
    if (renderedVersion === s.cardsVersion) return;
    renderedVersion = s.cardsVersion;
    const slots = [];
    for (let i = 0; i < C.maxEquippedCards; i++) {
      const id = s.equippedCards[i], button = document.createElement('button');
      button.type = 'button'; button.className = 'skill-slot' + (!id ? ' empty' : '');
      button.dataset.slot = String(i);
      if (!id) { button.textContent = '+ 空槽'; button.disabled = true; }
      else {
        const name = document.createElement('b'), meta = document.createElement('small'), key = document.createElement('em');
        name.textContent = C.cards[id].name; meta.textContent = `${C.cards[id].element} · Lv.${s.skillLevels[id]}`;
        key.textContent = String(i + 1);
        button.append(name, meta, key);
        const fireSkill = () => { if (!button.disabled) { game.act(id); syncHud(); } };
        let lastTouch = -Infinity;
        button.addEventListener('pointerdown', event => {
          if (event.pointerType === 'mouse') return;
          event.preventDefault();
          lastTouch = performance.now();
          fireSkill();
        });
        button.addEventListener('click', () => {
          // 触屏 pointerdown 已放过技能；忽略浏览器随后补发的 click。
          if (performance.now() - lastTouch > 700) fireSkill();
        });
      }
      slots.push(button);
    }
    $('skillSlots').replaceChildren(...slots);
    const passive = Object.keys(s.skillLevels).filter(id => C.cards[id]?.kind === 'passive').map(id => `${C.cards[id].name} ${s.skillLevels[id]}`);
    const rare = Object.keys(s.rareLevels).filter(id => s.rareLevels[id]).map(id => `${C.rareUpgrades[id].name} ${s.rareLevels[id]}`);
    $('passiveList').textContent = [...passive, ...rare].length ? `被动 / 稀有：${[...passive, ...rare].join(' · ')}` : '被动 / 稀有：无';
  }
  function updateSlots() {
    const s = game.state, f = s.fish;
    for (const button of $('skillSlots').children) {
      const id = s.equippedCards[Number(button.dataset.slot)];
      if (!id) continue;
      const cooldown = id === 'dash' ? f.dashCooldown : id === 'flight' ? f.flightCooldown : id === 'shock' ? f.shockCooldown
        : id === 'bubble' ? f.bubbleCooldown : id === 'cannon' ? f.cannonCooldown : id === 'ember' ? f.emberCooldown : 0;
      const blocked = ((id === 'rice' || id === 'cannon') && s.rice <= 0) || cooldown > 0;
      button.disabled = !s.running || s.paused || !!s.draft || blocked;
      let label = button.querySelector('.cooldown');
      if (cooldown > 0) {
        if (!label) { label = document.createElement('span'); label.className = 'cooldown'; button.append(label); }
        label.textContent = cooldown.toFixed(1);
      } else if (label) label.remove();
    }
  }
  function pickDraft(id, replaceId) {
    if (!game.chooseDraft(id, replaceId)) return;
    shownDraft = null; $('replacePicker').hidden = true; persistRun(); syncHud();
  }
  function showReplacements(id) {
    const buttons = game.state.equippedCards.map(oldId => {
      const button = document.createElement('button'); button.type = 'button';
      button.textContent = `${C.cards[oldId].name} Lv.${game.skillLevel(oldId)}`;
      button.addEventListener('click', () => pickDraft(id, oldId)); return button;
    });
    $('replaceChoices').replaceChildren(...buttons);
    $('replacePicker').hidden = false;
  }
  $('cancelReplace').addEventListener('click', () => { $('replacePicker').hidden = true; });
  function renderDraft() {
    const s = game.state, draft = s.draft;
    $('draftOverlay').hidden = !draft;
    if (!draft) { shownDraft = null; return; }
    if (shownDraft !== draft) {
      shownDraft = draft; $('replacePicker').hidden = true;
      const isBoss = draft.kind === 'boss';
      $('draftLabel').textContent = isBoss ? 'BOSS RARE REWARD' : 'TOKEN POWER UP';
      $('draftTitle').textContent = isBoss ? 'BOSS 战利品！' : '大肥鱼进化！';
      $('draftCostText').textContent = isBoss ? '免费永久加强 · 三选一 · 战斗暂停' : `消耗 ${draft.cost} Token · 三选一 · 主动技能最多 ${C.maxEquippedCards} 个`;
      const choices = draft.options.map(id => {
        const card = isBoss ? C.rareUpgrades[id] : C.cards[id], level = isBoss ? game.rareLevel(id) : game.skillLevel(id), rarity = isBoss ? C.rarity.legendary : C.rarity[card.rarity];
        const button = document.createElement('button'); button.type = 'button'; button.className = 'draft-choice';
        button.style.setProperty('--rarity', rarity.color);
        const tag = document.createElement('small'), name = document.createElement('b'), description = document.createElement('p'), result = document.createElement('strong');
        tag.textContent = isBoss ? 'BOSS 稀有加强 · 永久' : `${rarity.name} · ${card.element}属性 · ${card.kind === 'active' ? '主动' : '被动不占槽'}`;
        name.textContent = card.name; description.textContent = card.description;
        result.textContent = level ? `强化 Lv.${level} → Lv.${level + 1}` : isBoss ? '免费获得' : '获得 Lv.1';
        button.append(tag, name, description, result);
        button.addEventListener('click', () => {
          if (!isBoss && !level && card.kind === 'active' && s.equippedCards.length >= C.maxEquippedCards) showReplacements(id);
          else pickDraft(id);
        });
        return button;
      });
      $('draftChoices').replaceChildren(...choices);
    }
    $('draftAiHint').textContent = draft.kind === 'boss' ? '每打败一阶 BOSS 都可选择一次；稀有加强不占技能槽。' : '由你选择。被动不占槽；主动四槽满时可替换旧技能。';
  }
  function syncHud() {
    const s = game.state, f = s.fish, now = performance.now(), target = game.draftCost();
    $('healthValue').textContent = `${Math.ceil(f.hp)}/${C.fish.maxHp}`;
    $('healthBar').style.width = `${Math.max(0, f.hp) / C.fish.maxHp * 100}%`;
    $('riceValue').textContent = s.rice; $('tokenValue').textContent = s.tokens; $('draftTarget').textContent = target;
    $('tokenBar').style.width = `${Math.min(100, s.tokens / target * 100)}%`;
    $('waveValue').textContent = s.wave; $('waveCountdown').textContent = Math.max(1, Math.ceil(C.difficultyEvery - s.elapsed % C.difficultyEvery));
    $('destroyedValue').textContent = s.destroyed; $('timeValue').textContent = formatTime(s.elapsed); $('scoreValue').textContent = s.score.toLocaleString();
    $('pauseButton').textContent = s.paused ? '继续' : '暂停';
    const rank = s.bossRank + 1, stageIndex = (rank - 1) % C.boss.stages.length;
    const stage = C.boss.stages[stageIndex], cycle = Math.floor((rank - 1) / C.boss.stages.length) + 1;
    $('bossHead').textContent = `第 ${cycle} 轮 · 阶段 ${stageIndex + 1}/5 · ${stage.name}`;
    const currentHp = s.bosses.reduce((sum, boss) => sum + Math.max(0, boss.hp), 0);
    const maxHp = s.bosses.reduce((sum, boss) => sum + boss.maxHp, 0);
    $('bossHealthBar').style.width = `${maxHp ? currentHp / maxHp * 100 : 0}%`;
    $('bossStatus').textContent = s.bosses.length ? `${stage.skill} · ${Math.ceil(currentHp)} / ${maxHp} HP` : `${Math.ceil(s.bossCountdown)} 秒后登场`;
    renderSlots(); updateSlots(); renderDraft();
    if (s.logs[0] && s.logs[0].id !== lastLog) {
      lastLog = s.logs[0].id;
      $('eventTicker').textContent = `${s.logs[0].title} · ${s.logs[0].text || ''}`;
      $('eventToast').textContent = s.logs[0].title; toastUntil = now + 2000;
    }
    $('eventToast').classList.toggle('show', now < toastUntil && !s.ended && !s.draft);
    $('reviveOverlay').hidden = !s.revivePending;
    if (s.ended && renderer.deathClock >= 3.2 && $('endingOverlay').hidden) {
      $('endingText').textContent = `打过 ${s.bossRank} 阶 BOSS，城市还在！下次注意地面预警和飞弹。`;
      $('endingStats').textContent = `存活 ${formatTime(s.elapsed)} · BOSS ${s.bossRank} 阶 · 拆楼 ${s.destroyed} 栋 · 积分 ${s.score.toLocaleString()}`;
      $('endingOverlay').hidden = false;
      if (!scoreAttempted) submitScore();
    }
  }

  const attackButton = $('touchAttack');
  attackButton.addEventListener('pointerdown', event => {
    if (game.state.draft) return;
    heldAttack = true; game.act('attack'); attackButton.setPointerCapture(event.pointerId);
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) attackButton.addEventListener(type, () => { heldAttack = false; });
  function moveStick(event) {
    const rect = $('joystick').getBoundingClientRect(), radius = rect.width * .32;
    let x = event.clientX - rect.left - rect.width / 2, y = event.clientY - rect.top - rect.height / 2;
    const len = Math.hypot(x, y); if (len > radius) { x *= radius / len; y *= radius / len; }
    stick.x = x / radius; stick.y = y / radius;
    $('joystickKnob').style.transform = `translate(${x}px,${y}px)`;
  }
  $('joystick').addEventListener('pointerdown', event => {
    if (game.state.draft) return;
    stickPointer = event.pointerId; $('joystick').setPointerCapture(event.pointerId); moveStick(event); syncHud();
  });
  $('joystick').addEventListener('pointermove', event => { if (event.pointerId === stickPointer) moveStick(event); });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) $('joystick').addEventListener(type, event => {
    if (event.pointerId !== stickPointer) return;
    stickPointer = null; stick.x = stick.y = 0; $('joystickKnob').style.transform = '';
  });
  document.addEventListener('keydown', event => {
    if (/INPUT|TEXTAREA/.test(document.activeElement?.tagName || '')) return;
    const key = event.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) event.preventDefault();
    keys.add(key); if (event.repeat) return;
    if (key === 'p' || key === 'escape') togglePause();
    if ('1234'.includes(key) && key.length === 1) {
      if (game.state.draft && Number(key) <= 3) $('draftChoices').children[Number(key) - 1]?.click();
      else { const id = game.state.equippedCards[Number(key) - 1]; if (id) game.act(id); }
    }
  });
  document.addEventListener('keyup', event => keys.delete(event.key.toLowerCase()));
  window.addEventListener('blur', clearInput);
  document.addEventListener('visibilitychange', () => { if (document.hidden) persistRun(); clearInput(); last = performance.now(); });
  window.addEventListener('pagehide', persistRun);
  function frame(now) {
    const dt = Math.min((now - last) / 1000, .1); last = now; accumulator += dt;
    while (accumulator >= 1 / 60) {
      const input = { x: stick.x + Number(keys.has('d') || keys.has('arrowright')) - Number(keys.has('a') || keys.has('arrowleft')),
        y: stick.y + Number(keys.has('s') || keys.has('arrowdown')) - Number(keys.has('w') || keys.has('arrowup')),
        attack: heldAttack || keys.has(' ') };
      game.update(1 / 60, input); accumulator -= 1 / 60;
    }
    if (game.state.ended) save.clear();
    else if ($('startOverlay').hidden && (saveClock += dt) >= 2) { saveClock = 0; persistRun(); }
    for (const kind of game.state.soundEvents.splice(0)) audio.play(kind);
    audio.update();
    renderer.draw(game.state, dt); hudClock += dt;
    if (hudClock > .1) { syncHud(); hudClock = 0; }
    requestAnimationFrame(frame);
  }
  showSavedRun(); syncHud(); refreshSupport(); requestAnimationFrame(frame);
})();
