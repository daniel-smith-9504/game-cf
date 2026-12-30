(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var canvas = $('game'), ctx = canvas.getContext('2d'), stage = $('stage'), app = $('app');
  var core = window.RageCore, audio = window.RageAudio, images = {};
  var save = window.RageStorage.defaults(), state = window.RageSummitTraining.create(core, 0), started = false, ready = false, paused = true;
  var panelType = '', saveFailed = false, toastTime = 0, flash = 0, shake = 0, particles = [], lastDeath = null;
  var width = 900, height = 450, viewW = 1080, viewH = 540, scale = 1, camera = 0, cameraY = 0, dpr = 1;
  var lastTime = 0, accumulator = 0, raf = 0, uiTimer = 0, reduced = false, lastFocus = null, layout = null, nativeResizeTimer = 0;
  var CREATURE_SPRITE_SIZE = 56, PET_SPRITE_SIZE = CREATURE_SPRITE_SIZE / 2;
  var training = null, yard = null, summitTraining = window.RageSummitTraining, summitYard = window.RageSummitYard;
  var summitAreas = [summitYard, window.RageSummitMine, window.RageSummitBridge, window.RageSummitFactory,
    window.RageSummitTransfer, window.RageSummitFinale];
  var summitInstructions = [
    '穿过山脚货场 · 死亡回山门', '穿过水车矿井 · 出井点亮存档旗',
    '向左过桥 · 中段下到副梁', '看准快慢出手 · 死亡回第一面旗', '等吊板接近再跳 · 第 69–92 处',
    '登上屋顶再追门 · 死亡回第二面旗'
  ];
  var summitStartByFlag = [0, 2, 4];
  var summitRespawn = ['山门', '第一面存档旗', '第二面存档旗'];
  var revive = window.RageSummitRevive, reviveOffer = null, revivePending = false, safeLandings = [];
  var held = { left: {}, right: {}, jump: {}, up: {}, down: {} }, input = { left: false, right: false, jump: false, up: false, down: false, jumpPressed: false, jumpReleased: false };
  var assets = ['character_green_idle', 'character_green_front', 'character_green_walk_a', 'character_green_walk_b', 'character_green_jump', 'character_green_hit',
    'block_idle', 'block_fall', 'block_rest', 'spikes', 'saw', 'coin_gold', 'coin_gold_side', 'door_open', 'door_open_top',
    'flag_yellow_a', 'flag_yellow_b', 'sign_right', 'bush', 'grass', 'mushroom_red', 'block_empty_warning', 'rock',
    'key_yellow', 'lock_yellow', 'door_closed', 'door_closed_top', 'spring', 'spring_out',
    'mouse_rest', 'mouse_walk_a', 'mouse_walk_b', 'slime_normal_rest', 'slime_normal_flat', 'slime_normal_walk_a', 'slime_normal_walk_b',
    'frog_idle', 'frog_rest', 'frog_jump', 'snail_rest', 'snail_shell', 'snail_walk_a', 'snail_walk_b',
    'bee_a', 'bee_b', 'bee_rest', 'fly_a', 'fly_b', 'fly_rest',
    'ladybug_fly', 'ladybug_rest', 'ladybug_walk_a', 'ladybug_walk_b',
    'slime_spike_rest', 'slime_spike_walk_a', 'slime_spike_walk_b',
    'slime_fire_rest', 'slime_fire_walk_a', 'slime_fire_walk_b', 'fireball',
    'fish_blue_rest', 'fish_blue_swim_a', 'fish_blue_swim_b', 'fish_yellow_rest', 'fish_yellow_swim_a', 'fish_yellow_swim_b',
    'fish_purple_rest', 'fish_purple_up', 'fish_purple_down', 'barnacle_attack_rest', 'barnacle_attack_a', 'barnacle_attack_b',
    'worm_normal_rest', 'worm_normal_move_a', 'worm_normal_move_b', 'worm_ring_rest', 'worm_ring_move_a', 'worm_ring_move_b', 'water', 'water_top', 'lava', 'lava_top', 'gem_blue',
    'conveyor', 'ladder_top', 'ladder_middle', 'ladder_bottom', 'bridge_logs', 'bridge', 'character_green_climb_a', 'character_green_climb_b', 'switch_green', 'switch_green_pressed'];
  assets = assets.concat(['switch_blue', 'switch_blue_pressed', 'key_red', 'key_green', 'key_blue', 'lock_red', 'lock_green', 'lock_blue']);
  assets = assets.concat(['lever_left', 'lever_right', 'switch_red', 'switch_red_pressed', 'switch_yellow', 'switch_yellow_pressed', 'bricks_brown', 'bricks_grey', 'block_strong_empty', 'block_strong_coin']);
  assets = assets.concat(['bomb', 'bomb_active']);
  assets = assets.concat(['chain', 'weight']);
  assets = assets.concat(['terrain_snow_cloud_left', 'terrain_snow_cloud_middle', 'terrain_snow_cloud_right']);
  function colorName(color) { return { red: '红', blue: '蓝', green: '绿', yellow: '黄' }[color] || ''; }
  ['grass', 'sand', 'purple', 'snow'].forEach(function (theme) {
    ['top', 'top_left', 'top_right', 'center', 'left', 'right'].forEach(function (part) { assets.push('terrain_' + theme + '_block_' + part); });
  });
  if (window.matchMedia) reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  window.RageToy.prepareSharing();

  function loadImages() {
    return Promise.all(assets.map(function (name) {
      return new Promise(function (resolve, reject) {
        var img = new Image();
        img.onload = function () { images[name] = img; resolve(); };
        img.onerror = function () { reject(new Error('图片加载失败：' + name)); };
        img.src = './assets/' + name + '.png';
      });
    }));
  }
  function setTrainingHint() {
    var lesson = training && summitTraining.lessons[training.lesson];
    var teachingSmallJump = !!training && training.lesson === 0;
    var hiddenSpikes = teachingSmallJump && state.traps[0].phase === 'idle';
    var instruction = hiddenSpikes ? '先记住小跳：轻点跳跃，马上松手' :
      lesson ? lesson.instruction : training ? '走进山门' : '';
    var playing = !!training && !paused && state.mode === 'play';
    if ($('training-hint').textContent !== instruction) $('training-hint').textContent = instruction;
    $('training-hint').classList.toggle('hidden', !playing);
    $('jump').classList.toggle('training-tap-target', playing && teachingSmallJump && !hiddenSpikes);
  }

  function resetTrainingScene(newAttempt) {
    if (newAttempt) training = { lesson: 0, deaths: 0, time: 0 };
    state = summitTraining.create(core, training.lesson);
    started = true;
    paused = false;
    panelType = '';
    particles = [];
    lastDeath = null;
    accumulator = 0;
    lastTime = 0;
    flash = 0;
    shake = 0;
    clearInput();
    $('panel').classList.add('hidden');
    $('intro').classList.add('hidden');
    $('death-callout').classList.add('hidden');
    $('pause-button').disabled = false;
    camera = coreCamera();
    cameraY = coreCameraY();
    updateHUD();
  }

  function startTraining() {
    if (!ready) return;
    audio.configure(save.sound, save.music);
    audio.unlock();
    yard = null;
    resetTrainingScene(true);
    resize();
  }

  function leaveTraining() {
    if (yard) persistYard();
    offerRevive(null);
    training = null;
    yard = null;
    state = summitTraining.create(core, 0);
    started = false;
    paused = true;
    panelType = '';
    audio.pause();
    clearInput();
    $('panel').classList.add('hidden');
    $('intro').classList.remove('hidden');
    $('death-callout').classList.add('hidden');
    $('pause-button').disabled = true;
    camera = 0;
    refreshTrainingEntry();
    resize();
    updateHUD();
  }

  function refreshTrainingEntry() {
    $('start-button').textContent = save.summitResult ? '查看通关战绩 →' :
      save.summitRun.flag ? '从存档旗继续 →' : save.summitTrainingComplete ? '进入第二关 →' : '双关挑战 →';
    $('portrait-start').textContent = '竖屏游玩';
    $('continue-label').textContent = save.summitResult ? '第二关 · 已通关' : save.summitRun.flag === 2 ? '第二关 · 已到机械厂出口' :
      save.summitRun.flag ? '第二关 · 已到矿井出口' : save.summitTrainingComplete ? '第二关 · 山脚货场' : '第一关 · 山脚试走';
    $('replay-training').classList.toggle('hidden', !save.summitTrainingComplete);
  }

  function updateTrainingStep(dt) {
    if (state.mode === 'play') training.time += dt;
    if (state.mode !== 'play' || training.lesson >= summitTraining.lessons.length) return;
    var next = summitTraining.advance(state, training.lesson);
    if (next !== training.lesson) {
      training.lesson = next;
      updateHUD();
    }
  }

  function showTrainingResult() {
    save.summitTrainingComplete = true;
    persist();
    panel('result', '双关挑战 · 第一关', '山脚试走完成', '山门开了。货场的传送带和断桥已经在等你。');
    var stats = $('result-stats');
    stats.textContent = '';
    stats.classList.remove('hidden');
    [[training.time.toFixed(1) + ' 秒', '本次用时'], [training.deaths + ' 次', '本次失败']].forEach(function (item) {
      var cell = document.createElement('div'), value = document.createElement('strong'), label = document.createElement('span');
      value.textContent = item[0];
      label.textContent = item[1];
      cell.appendChild(value);
      cell.appendChild(label);
      stats.appendChild(cell);
    });
    button('进入第二关 →', startYard, true);
    button('再练一次', startTraining);
    button('返回首页', leaveTraining);
  }

  function trainingPause() {
    panel('pause', '山脚试走', '歇一下', '继续练习，或从第一项重新开始。');
    button('继续试走', closePanel, true);
    button('重新练习', startTraining);
    button('返回首页', leaveTraining);
  }

  function startYard() {
    if (!ready || !save.summitTrainingComplete) return;
    training = null;
    audio.configure(save.sound, save.music);
    audio.unlock();
    yard = Object.assign({}, save.summitRun);
    yard.sectionDeaths = save.summitRun.sectionDeaths.slice();
    yard.sectionRevives = save.summitRun.sectionRevives.slice();
    if (save.summitResult) {
      enterSummitArea(summitAreas.length - 1);
      yard.passed = yard.area.count;
      var exit = state.exit;
      exit.x = exit.target = exit.ram.finalTarget;
      exit.y = exit.targetY;
      exit.awake = true;
      exit.ramPhase = 'done';
      state.signals[exit.needsSwitch] = true;
      state.player.x = exit.x - 66;
      state.player.y = exit.y - state.player.h;
      state.mode = 'won';
      showYardResult(save.summitResult);
    } else if (!yard.revive || !restoreRevive(yard.revive)) {
      delete yard.revive;
      resetYardScene();
    }
    resize();
  }

  function resetYardScene() {
    delete yard.revive;
    offerRevive(null);
    enterSummitArea(summitStartByFlag[yard.flag]);
  }

  function enterSummitArea(index) {
    safeLandings = [];
    yard.areaIndex = index;
    yard.area = summitAreas[index];
    yard.passed = 0;
    state = core.create(1, yard.area.level);
    started = true; paused = false; panelType = '';
    particles = []; lastDeath = null; flash = 0; shake = 0;
    accumulator = 0; lastTime = 0;
    clearInput();
    $('panel').classList.add('hidden');
    $('intro').classList.add('hidden');
    $('death-callout').classList.add('hidden');
    $('pause-button').disabled = false;
    $('bottom-message').textContent = summitInstructions[index];
    camera = coreCamera();
    cameraY = coreCameraY();
    updateHUD();
  }

  function updateYardStep(dt) {
    yard.time += dt;
    yard.passed = yard.area.advance(state, yard.passed);
    if (yard.passed === yard.area.count) state.signals[state.exit.needsSwitch] = true;
    if (!yard.revive && revive.canPlay() && state.mode === 'play' && revive.safeStanding(core, state)) {
      var player = state.player, spawn = yard.area.level.spawn;
      var origin = spawn ? spawn.x : 72;
      var latest = safeLandings[0], previous = latest && latest.scene.player;
      if (!(yard.areaIndex === summitStartByFlag[yard.flag] && Math.abs(player.x - origin) < 52) &&
          (!previous || Math.abs(player.x - previous.x) > 24 || Math.abs(player.y - previous.y) > 20)) {
        safeLandings.unshift(revive.capture(state, yard.areaIndex, yard.passed));
        if (safeLandings.length > 8) safeLandings.pop();
      }
    }
  }

  function offerRevive(receipt) {
    reviveOffer = receipt;
    var control = $('summit-revive');
    control.classList.toggle('hidden', !receipt);
    control.disabled = false;
    control.textContent = '看广告回到刚才的位置';
  }

  function restoreRevive(receipt) {
    var flag = summitStartByFlag.indexOf(receipt.area);
    if (flag < 0) flag = summitStartByFlag.indexOf(receipt.area - 1);
    if (flag !== yard.flag) return false;
    var restored = revive.restore(core, summitAreas, receipt);
    if (!restored) return false;
    enterSummitArea(receipt.area);
    state = restored;
    yard.passed = receipt.passed;
    camera = coreCamera(); cameraY = coreCameraY();
    updateHUD();
    return true;
  }

  async function requestRevive() {
    if (!reviveOffer || revivePending || paused || !revive.canPlay()) return;
    var receipt = reviveOffer, control = $('summit-revive');
    revivePending = true;
    paused = true;
    clearInput();
    audio.pause();
    control.disabled = true;
    control.textContent = '正在播放激励视频…';
    var saved = await persistYard();
    var granted = saved && await revive.play();
    revivePending = false;
    if (granted && restoreRevive(receipt)) {
      offerRevive(null);
      yard.revive = receipt;
      yard.sectionRevives[yard.flag]++;
      var stored = await persistYard();
      toast(stored ? '已回到刚才的落脚点' : '已复活 · 存档可在暂停菜单重试', 2.4);
    } else {
      paused = false;
      lastTime = 0;
      accumulator = 0;
      offerRevive(receipt);
      toast(saved ? '这次没有完成激励视频，可继续闯关' : '存档暂未写入，可重试或继续闯关', 2.4);
    }
    if (!document.hidden) audio.unlock();
  }

  function persistYard() {
    if (yard) save.summitRun = { flag: yard.flag, deaths: yard.deaths, time: yard.time,
      sectionDeaths: yard.sectionDeaths.slice(), sectionRevives: yard.sectionRevives.slice(), revive: yard.revive };
    return persist();
  }

  function showYardResult(savedResult) {
    var result = savedResult || { completed: 120, deaths: yard.deaths, time: yard.time,
      sectionDeaths: yard.sectionDeaths.slice(), sectionRevives: yard.sectionRevives.slice() };
    var info = window.RageSummitResult.describe(result);
    save.summitResult = result;
    panel('result', '第二关 · 120/120', '雪顶通关', info.title);
    if (!savedResult) persistYard();
    var stats = $('result-stats');
    stats.textContent = '';
    stats.classList.remove('hidden');
    [[info.clock, '通关用时'], [result.deaths, '死亡次数'], [info.revives, '复活次数']].forEach(function (metric) {
      var item = document.createElement('div'), value = document.createElement('strong'), name = document.createElement('span');
      value.textContent = metric[0]; name.textContent = metric[1];
      item.appendChild(value); item.appendChild(name); stats.appendChild(item);
    });
    var breakdown = document.createElement('div');
    breakdown.id = 'panel-media';
    breakdown.className = 'summit-breakdown';
    info.rows.forEach(function (row) {
      var line = document.createElement('div'), name = document.createElement('span'), value = document.createElement('strong');
      name.textContent = row.name; value.textContent = row.deaths + ' 死亡 / ' + row.revives + ' 复活';
      line.appendChild(name); line.appendChild(value); breakdown.appendChild(line);
    });
    $('panel-actions').before(breakdown);
    var shareButton = button('保存战绩卡', function () {
      shareButton.disabled = true;
      Promise.resolve().then(function () { return window.RageSummitResult.share(result); }).then(function (message) {
        if (shareButton.isConnected) $('save-status').textContent = message;
      }, function () {
        if (shareButton.isConnected) $('save-status').textContent = '图片未能生成，请重试。';
      }).then(function () { shareButton.disabled = false; });
    }, true);
    if (window.RageToy.canShareGame()) button('分享游戏', function () {
      Promise.resolve().then(window.RageToy.shareGame).catch(function () { $('save-status').textContent = '分享未完成。'; });
    });
    if (saveFailed) button('重试保存', persistYard);
    button('从山门开新一局', function () {
      yard = { flag: 0, deaths: 0, time: 0, sectionDeaths: [0, 0, 0], sectionRevives: [0, 0, 0] };
      save.summitResult = null;
      persistYard();
      audio.unlock();
      resetYardScene();
    });
    button('返回首页', leaveTraining);
  }
  window.addEventListener('pagehide', function () { if (yard) persistYard(); });

  function persist() { return window.RageStorage.save(save); }
  function storageStatus(ok) {
    saveFailed = !ok;
    $('save-status').textContent = ok ? '' : '存档暂未写入，本次仍可继续游玩。可在暂停菜单重试保存。';
  }
  function resize() {
    var previous = layout;
    layout = window.RageViewport.apply(app, save.screenMode);
    width = Math.max(1, stage.clientWidth); height = Math.max(1, stage.clientHeight);
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
    scale = layout.scale; viewW = width / scale; viewH = height / scale; cameraY = coreCameraY();
    camera = coreCamera();
    $('screen-button').textContent = layout.wide ? '↕' : '↔';
    if (previous && (previous.wide !== layout.wide || previous.angle !== layout.angle) && started && !paused && state.mode !== 'won') {
      openPause(); $('panel-description').textContent = '方向已切换，进度保留。准备好后继续闯关。';
    }
  }
  function coreCamera() {
    var returning = state.level.direction === -1 || (state.level.key && state.hasKey);
    return Math.max(0, Math.min(state.level.width - viewW, state.player.x - viewW * (returning ? 0.65 : 0.30)));
  }
  function coreCameraY() {
    return Math.min(core.floorY - viewH + 92, state.player.y - viewH * (state.level.cameraHeadroom || .12));
  }
  function clearInput() {
    held = { left: {}, right: {}, jump: {}, up: {}, down: {} };
    input.left = false; input.right = false; input.jump = false; input.up = false; input.down = false; input.jumpPressed = false; input.jumpReleased = false;
    ['left', 'right', 'jump', 'up', 'down'].forEach(function (id) { $(id).classList.remove('held'); });
  }
  function action(name, source, down) {
    if (!started || paused || !ready || state.mode === 'won') return;
    if (state.mode === 'dead' && name === 'jump' && down && state.deadTime > 0.1) { restart(false); return; }
    if (reviveOffer && state.mode === 'play' && down) offerRevive(null);
    var before = input[name];
    if (down) held[name][source] = true; else delete held[name][source];
    input[name] = Object.keys(held[name]).length > 0;
    if (name === 'jump') { if (input.jump && !before) input.jumpPressed = true; if (!input.jump && before) input.jumpReleased = true; }
    $(name).classList.toggle('held', input[name]);
  }
  function releaseSource(source) { ['left', 'right', 'jump', 'up', 'down'].forEach(function (name) { action(name, source, false); }); }
  function bindControl(name) {
    var button = $(name);
    if (window.PointerEvent) {
      button.addEventListener('pointerdown', function (e) {
        if (e.button !== undefined && e.button !== 0) return;
        e.preventDefault();
        if (button.setPointerCapture) { try { button.setPointerCapture(e.pointerId); } catch (ignore) {} }
        action(name, 'p' + e.pointerId, true);
      });
      button.addEventListener('lostpointercapture', function (e) { releaseSource('p' + e.pointerId); });
    } else {
      button.addEventListener('touchstart', function (e) { e.preventDefault(); for (var i = 0; i < e.changedTouches.length; i++) action(name, 't' + e.changedTouches[i].identifier, true); }, { passive: false });
      button.addEventListener('mousedown', function (e) { e.preventDefault(); action(name, 'mouse', true); });
    }
    button.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  }
  ['left', 'right', 'jump', 'up', 'down'].forEach(bindControl);
  if (window.PointerEvent) {
    window.addEventListener('pointerup', function (e) { releaseSource('p' + e.pointerId); });
    window.addEventListener('pointercancel', function (e) { releaseSource('p' + e.pointerId); });
  } else {
    ['touchend', 'touchcancel'].forEach(function (event) { window.addEventListener(event, function (e) { for (var i = 0; i < e.changedTouches.length; i++) releaseSource('t' + e.changedTouches[i].identifier); }); });
    window.addEventListener('mouseup', function () { releaseSource('mouse'); });
  }
  var keyMap = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', Space: 'jump', KeyW: 'jump', ArrowUp: 'jump' };
  function keyAction(key) {
    if (state.level.ladders && state.level.ladders.length) { if (key === 'ArrowUp') return 'up'; if (key === 'ArrowDown') return 'down'; }
    return keyMap[key];
  }
  window.addEventListener('keydown', function (e) {
    var key = e.code || e.key, name = keyAction(key);
    if (name && started && !paused) { e.preventDefault(); if (!e.repeat) action(name, 'k' + key, true); }
    if (e.repeat || !ready) return;
    if (key === 'Escape' || key === 'KeyP') { e.preventDefault(); if (panelType && panelType !== 'result') closePanel(); else if (started && state.mode !== 'won') openPause(); }
    if (key === 'KeyR' && started && !paused) { e.preventDefault(); restart(true); }
    if (key === 'Enter' && !started && !panelType && e.target.tagName !== 'BUTTON') {
      if (save.summitTrainingComplete) startYard(); else startTraining();
    }
    if (key === 'Tab' && panelType) trapFocus(e);
  });
  window.addEventListener('keyup', function (e) { var key = e.code || e.key; releaseSource('k' + key); });
  window.addEventListener('blur', function () { clearInput(); if (started && !paused && state.mode !== 'won') openPause(); });
  document.addEventListener('visibilitychange', function () {
    clearInput(); lastTime = 0; accumulator = 0;
    if (document.hidden) { audio.pause(); if (started && !paused && state.mode !== 'won') openPause(); if (raf) cancelAnimationFrame(raf); raf = 0; }
    else { if (!raf) raf = requestAnimationFrame(frame);  }
  });
  function onViewportChange() {
    clearInput(); lastTime = 0; accumulator = 0; resize();
    clearTimeout(nativeResizeTimer);
    nativeResizeTimer = setTimeout(function () { window.RageViewport.refreshNative().then(function (changed) { if (changed) resize(); }); }, 160);
  }
  window.addEventListener('resize', onViewportChange);
  window.addEventListener('orientationchange', onViewportChange);

  function restart(manual) {
    if (!started || state.mode === 'won') return;
    if (yard) {
      var died = state.mode === 'dead';
      var lastPlayer = state.player;
      var landing = !manual && died && !yard.revive && revive.canPlay() && safeLandings.find(function (candidate) {
        var player = candidate.scene.player;
        return Math.abs(player.x - lastPlayer.x) < 420 && Math.abs(player.y - lastPlayer.y) < 480 &&
          revive.safeToRestore(core, summitAreas, candidate);
      });
      resetYardScene();
      if (landing) offerRevive(landing);
    }
    else resetTrainingScene(manual);
  }
  function toast(message, time) { $('toast').textContent = message; $('toast').classList.add('visible'); toastTime = time || 2; }
  function updateHUD() {
    $('level-badge').textContent = String(state.index + 1).padStart(2, '0');
    $('level-name').textContent = state.level.name; $('level-subtitle').textContent = state.level.subtitle;
    $('death-count').textContent = yard ? yard.deaths : 0;
    $('best-time').textContent = yard ? yard.area.level.name : '双关挑战';
    $('objective-label').textContent = yard ? '通过机关' : '前进';
    var passed = yard ? summitAreas.slice(0, yard.areaIndex).reduce(function (total, area) {
      return total + area.count;
    }, yard.passed) : 0;
    $('progress-value').textContent = yard ? passed + '/120' : '0%';
    $('progress-fill').style.width = (passed / 120 * 100) + '%';
    if (training) {
      $('death-count').textContent = training.deaths;
      $('best-time').textContent = '山脚试走';
      $('objective-label').textContent = '教学进度';
      $('progress-value').textContent = training.lesson + '/' + summitTraining.lessons.length;
      $('progress-fill').style.width = (training.lesson * 25) + '%';
      $('bottom-message').textContent = '依次完成四个动作';
    }
    setTrainingHint();
    $('pause-button').textContent = paused && started ? '▷' : 'Ⅱ';
    var hasLadder = started && !!(state.level.ladders && state.level.ladders.length);
    document.body.classList.toggle('has-ladder', hasLadder); $('climb-controls').classList.toggle('hidden', !hasLadder);
  }
  function button(text, onClick, primary) {
    var el = document.createElement('button'); el.className = primary ? 'primary-button' : 'secondary-button'; el.textContent = text;
    el.addEventListener('click', onClick); $('panel-actions').appendChild(el); return el;
  }
  function panel(type, kicker, title, description) {
    lastFocus = document.activeElement; paused = true; clearInput(); panelType = type;
    if (type !== 'result') audio.pause();
    $('panel-kicker').textContent = kicker; $('panel-title').textContent = title; $('panel-description').textContent = description;
    $('panel-actions').textContent = ''; $('result-stats').classList.add('hidden');
    $('panel').setAttribute('data-kind', type);
    var oldMedia = $('panel-media'); if (oldMedia) oldMedia.parentNode.removeChild(oldMedia);
    $('close-panel').classList.toggle('hidden', type === 'result'); $('panel').classList.remove('hidden');
    storageStatus(!saveFailed); updateHUD();
    setTimeout(function () { var first = $('panel').querySelector('button:not(.hidden):not(:disabled)'); if (first) first.focus(); }, 0);
  }
  function closePanel() {
    if (panelType === 'result') return;
    panelType = ''; $('panel').classList.add('hidden'); paused = !started; clearInput(); lastTime = 0; accumulator = 0;
    if (started) audio.unlock();
    updateHUD(); if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  function openPause() {
    if (!ready || !started) return;
    if (training) { trainingPause(); return; }
    persistYard();
    var restartLabel = '回' + summitRespawn[yard.flag] + '重试';
    panel('pause', '第二关 · ' + state.level.name, '歇一下', '继续闯关，或从最近的起点重新走。');
    button('继续闯关', closePanel, true);
    button(restartLabel, resetYardScene);
    if (saveFailed) button('重试保存', persistYard);
    button('返回首页', leaveTraining);
  }
  function openHint() {
    if (!started || state.mode === 'won') return;
    panel('hint', state.level.name, '前面的路', state.level.hint);
    button('继续', closePanel, true);
  }
  function chooseScreen(mode, begin) {
    if (!ready) return;
    window.RageToy.setMode(mode);
    save.screenMode = mode; clearInput(); lastTime = 0; accumulator = 0; persist(); resize();
    if (begin) {
      if (save.summitTrainingComplete) startYard(); else startTraining();
    }
    else if (started && state.mode !== 'won') { openPause(); $('panel-description').textContent = '画面方向已切换，当前位置和关卡进度保留。准备好后继续。'; }
    else closePanel();
    if (started && (!training || !begin || layout.angle)) toast(layout.angle === 90 ? '请将手机向左横过来 · 顶部↕可切回竖屏' : layout.angle === -90 ? '请将手机竖起来 · 顶部↔可切横屏' : layout.wide ? '横屏模式 · 左右视野已展开' : '竖屏模式 · 视野较少，也能完整闯关', 3);
  }
  function openScreenPanel() {
    if (!ready) return;
    panel('screen', 'PLAY YOUR WAY', '横着看远点，竖着也能玩。', '角色大小不变。横屏展开左右视野，竖屏看到的场景更少；切换保留当前进度。');
    button('横屏游玩 →', function () { chooseScreen('landscape', false); }, true);
    button('竖屏游玩', function () { chooseScreen('portrait', false); });
    button('跟随屏幕方向', function () { chooseScreen('auto', false); });
  }
  function trapFocus(e) {
    var all = Array.prototype.filter.call($('panel').querySelectorAll('button:not(:disabled)'), function (b) { return b.offsetWidth > 0; });
    if (!all.length) return;
    if (e.shiftKey && document.activeElement === all[0]) { e.preventDefault(); all[all.length - 1].focus(); }
    else if (!e.shiftKey && document.activeElement === all[all.length - 1]) { e.preventDefault(); all[0].focus(); }
  }
  $('start-button').addEventListener('click', function () { chooseScreen('landscape', true); });
  $('portrait-start').addEventListener('click', function () { chooseScreen('portrait', true); });
  $('replay-training').addEventListener('click', startTraining);
  $('summit-revive').addEventListener('click', requestRevive);
  ['click', 'keydown'].forEach(function (type) {
    window.addEventListener(type, function (event) {
      if (!revivePending) return;
      event.preventDefault(); event.stopImmediatePropagation();
    }, true);
  });
  $('screen-button').addEventListener('click', openScreenPanel);
  $('pause-button').addEventListener('click', function () {
    if (panelType && panelType !== 'result') closePanel();
    else if (state.mode !== 'won') openPause();
  });
  $('close-panel').addEventListener('click', closePanel);
  $('hint-button').addEventListener('click', openHint);
  $('restart-button').addEventListener('click', function () {
    if (!started || state.mode === 'won') return;
    if (panelType) closePanel();
    restart(true);
  });

  function emit(x, y, color, count) {
    if (reduced) return;
    for (var i = 0; i < count && particles.length < 75; i++) {
      var angle = i * 2.39996;
      particles.push({ x: x, y: y, vx: Math.cos(angle) * (80 + i * 8), vy: -70 - Math.abs(Math.sin(angle)) * 180, life: .6, color: color, size: 4 + i % 4 });
    }
  }
  function events() {
    while (state.events.length) {
      var event = state.events.shift();
      var gem = event.type === 'coin' && state.coins.some(function (coin) { return coin.x === event.x && coin.y === event.y && coin.sprite === 'gem_blue'; });
      if (event.type !== 'fireball' || Math.abs(event.x - state.player.x) < Math.max(320, viewW * .8)) audio.play(gem ? 'gem' : event.type === 'brick' || event.type === 'block-hit' || event.type === 'explosion' ? 'impact' : event.type === 'sequence-error' || event.type === 'fireball' ? 'trap' : event.type);
      if (training && event.type === 'death') {
        training.deaths++;
        clearInput();
        var lessonFailure = training.lesson === 0 && event.cause === '金币把你骗进了头顶机关'
          ? '跳太高了。轻点跳跃后马上松手'
          : training.lesson === 1 && event.cause === '脚下的路不见了'
            ? '掉下断桥了。到桥尾金币处按住跳跃'
            : event.cause;
        $('death-attempt').textContent = lessonFailure + ' · 重试';
        $('death-callout').classList.remove('hidden');
        updateHUD();
      } else if (training && event.type === 'win') {
        training.lesson = summitTraining.lessons.length;
        showTrainingResult();
      } else if (yard && event.type === 'death') {
        yard.deaths++;
        yard.sectionDeaths[yard.flag]++;
        if (yard.revive) {
          delete yard.revive;
          safeLandings = [];
        }
        persistYard();
        clearInput();
        $('death-attempt').textContent = event.cause + ' · 回到' + summitRespawn[yard.flag];
        $('death-callout').classList.remove('hidden');
        updateHUD();
      } else if (event.type === 'fake') { toast(state.exit.ram ? '假门跑到下层了 · 沿侧台跟过去' : '等等，终点怎么跑了？！', 2.6); emit(event.x + 24, event.y !== undefined ? event.y : core.floorY, '#f8d874', 12); }
      else if (event.type === 'door-windup') toast('门往后缩了，准备大跳！', 1.1);
      else if (event.type === 'door-charge') { audio.play('trap'); shake = .15; }
      else if (event.type === 'route-blocked') { toast(event.message, 4); $('bottom-message').textContent = event.message; }
      else if (event.type === 'crumble') emit(event.x + 24, event.y + 20, '#b88c65', 5);
      else if (event.type === 'brick') emit(event.x, event.y, '#b8875f', 10);
      else if (event.type === 'explosion') { emit(event.x, event.y, '#f4ac4a', 20); shake = .14; }
      else if (event.type === 'enemy-blast') emit(event.x, event.y, '#dfb58b', 10);
      else if (event.type === 'fireball') emit(event.x, event.y, '#f5bd65', 3);
      else if (event.type === 'box') toast('箱子吐了金币，也叫醒了别的东西。', 2.4);
      else if (event.type === 'sequence-error') { toast('顺序错了，四个按钮已复位。', 2.3); updateHUD(); }
      else if (event.type === 'signal-expired') { toast('时间到，临时桥和门回到原位。', 2.3); updateHUD(); }
      else if (event.type === 'jump') emit(state.player.x + 13, state.player.y + state.player.h, '#e6f2da', 3);
      else if (event.type === 'land') emit(event.x, event.y, '#ddd4b2', 4);
      else if (event.type === 'stomp') { emit(event.x, event.y, '#dbb1eb', 9); }
      else if (event.type === 'spring') { emit(event.x, event.y, '#b5e5f3', 10); }
      else if (event.type === 'switch') { emit(event.x, event.y, '#85d598', 12); toast(event.on === false ? '机关已复位 · 重新看桥和出口' : '机关已切换 · 看清前方桥和出口的状态', 2.5); updateHUD(); }
      else if (event.type === 'impact') { shake = .13; emit(event.x + 32, event.y, '#b2aa8d', 9); }
      else if (event.type === 'coin') { emit(event.x, event.y, '#f3c256', 7); }
      else if (event.type === 'key') {
        emit(event.x, event.y, '#ffc345', 14); toast(colorName(event.color || (state.key && state.key.color)) + '钥匙拿到了！' + (event.remaining ? '还差 ' + event.remaining + ' 把。' : state.exit.forward ? '继续往右找门 →' : '往左回到门口 ←'), 3);
        $('bottom-message').textContent = event.remaining ? '→ 还缺 ' + event.remaining + ' 把钥匙。看清对应颜色。' : state.exit.forward ? '→ 钥匙齐了，继续找对应颜色的门。' : '← 回到起点的门。小心，回程的路变了。'; updateHUD();
      }
      else if (event.type === 'locked') toast(state.keys.length ? '门需要全部颜色钥匙，一把不够。' : '还缺' + colorName(state.key && state.key.color) + '钥匙，先沿标记找。', 2.7);
      else if (event.type === 'switch-locked') toast(state.exit.switchLabel ? '门还没开，先操作' + state.exit.switchLabel + '。' : '还缺开关！先踩' + colorName(state.exit.switchColor || 'green') + '开关。', 2.7);
      else if (event.type === 'win' && yard) {
        var next = yard.areaIndex + 1;
        if (next === summitAreas.length) {
          showYardResult();
        } else {
          var flag = summitStartByFlag.indexOf(next);
          enterSummitArea(next);
          if (flag > 0) {
            yard.flag = flag;
            delete yard.revive;
            toast(summitRespawn[flag] + '已点亮 · ' + state.level.name, 2.4);
            (function (run) {
              persistYard().then(function (ok) {
                if (!ok && yard === run) toast('存档未写入 · 可在暂停菜单重试', 3);
              });
            }(yard));
          } else toast(state.level.name, 1.6);
        }
      }
    }
  }
  function rounded(x, y, w, h, radius) {
    var r = Math.min(radius, w / 2, h / 2);
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function sprite(name, x, y, w, h) { if (images[name]) ctx.drawImage(images[name], x, y, w, h === undefined ? w : h); }
  function drawBreakableBridge(trap) {
    var logsPerTile = 3;
    var logCount = Math.max(1, Math.round(trap.w / 16));
    var logWidth = trap.w / logCount;
    var tileSize = logWidth * logsPerTile;
    ctx.save();
    if (trap.phase === 'warning' && !reduced) ctx.translate(0, Math.sin(state.time * 65) * 2);
    ctx.beginPath();
    ctx.rect(trap.x, trap.y, trap.w, tileSize);
    ctx.clip();
    for (var log = 0; log < logCount; log += logsPerTile) {
      sprite('bridge_logs', trap.x + log * logWidth, trap.y, tileSize);
    }
    if (trap.phase === 'warning') {
      ctx.fillStyle = '#ed8b51';
      ctx.fillRect(trap.x + 3, trap.y + 21, (trap.w - 6) * Math.max(0, 1 - trap.timer / trap.delay), 3);
    }
    ctx.restore();
  }
  function drawWaterwheel(wheel) {
    var radius = wheel.radius;
    if (wheel.x + radius < camera || wheel.x - radius > camera + viewW) return;
    ctx.save();
    ctx.translate(wheel.x, wheel.y);
    if (!reduced) ctx.rotate(state.time * wheel.speed);
    ctx.strokeStyle = '#8b694a';
    ctx.fillStyle = '#9e8060';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(0, 0, radius - 8, 0, Math.PI * 2);
    ctx.stroke();
    for (var spoke = 0; spoke < 8; spoke++) {
      ctx.fillRect(-2.5, 0, 5, radius - 8);
      ctx.fillRect(-8, radius - 9, 16, 9);
      ctx.rotate(Math.PI / 4);
    }
    ctx.beginPath();
    ctx.arc(0, 0, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  function drawRedFlag(flag) {
    if (flag.x < camera - 40 || flag.x > camera + viewW + 40) return;
    var wave = reduced ? 0 : Math.sin(state.time * 6 + flag.x) * 3;
    ctx.strokeStyle = '#563c31';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(flag.x, flag.y); ctx.lineTo(flag.x, flag.y - 62); ctx.stroke();
    ctx.fillStyle = '#ca4943';
    ctx.beginPath();
    ctx.moveTo(flag.x, flag.y - 60);
    ctx.lineTo(flag.x - 31, flag.y - 57 + wave);
    ctx.lineTo(flag.x - 24, flag.y - 47 + wave);
    ctx.lineTo(flag.x - 31, flag.y - 39 + wave);
    ctx.lineTo(flag.x, flag.y - 42);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  var themes = {
    grass: { sky: '#cce9e2', far: '#bedbcc', hill: '#a1cbbb', front: '#89bba0', sun: '#fff6c9' },
    sand: { sky: '#f1e3c6', far: '#e6d1ae', hill: '#d6bd96', front: '#c7ac85', sun: '#fff6cf' },
    purple: { sky: '#e1e0ef', far: '#cdcee1', hill: '#babed6', front: '#a7aec9', sun: '#fcf1db' },
    snow: { sky: '#d5eaf1', far: '#c2dbe8', hill: '#aecddb', front: '#94b9cc', sun: '#fff6dc' }
  };
  function background() {
    var colors = themes[state.level.theme];
    ctx.fillStyle = colors.sky; ctx.fillRect(0, 0, viewW, viewH);
    ctx.fillStyle = colors.sun; ctx.beginPath(); ctx.arc(viewW * .79, Math.max(75, viewH * .20), 39, 0, Math.PI * 2); ctx.fill();
    for (var i = 0; i < 7; i++) {
      var x = ((i * 247 - camera * .17) % (viewW + 300) + viewW + 300) % (viewW + 300) - 100;
      var y = 65 + (i % 3) * 41;
      ctx.fillStyle = 'rgba(255,255,248,.64)'; ctx.beginPath(); ctx.ellipse(x, y, 54, 15, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(x - 18, y - 10, 22, 0, Math.PI * 2); ctx.arc(x + 8, y - 13, 30, 0, Math.PI * 2); ctx.fill();
    }
    [0, 1, 2].forEach(function (layer) {
      ctx.fillStyle = [colors.far, colors.hill, colors.front][layer]; ctx.beginPath(); ctx.moveTo(0, viewH);
      var base = core.floorY - cameraY - 25 + layer * 23;
      for (var x = 0; x <= viewW + 20; x += 20) {
        var y = base - (Math.sin((x + camera * (.14 + layer * .08)) / (180 - layer * 20) + layer * 2) + 1) * (33 - layer * 6);
        ctx.lineTo(x, y);
      }
      ctx.lineTo(viewW, viewH); ctx.closePath(); ctx.fill();
    });
  }
  function drawCloud(b, solid) {
    if (b.x + b.w < camera || b.x > camera + viewW) return;
    ctx.save(); ctx.globalAlpha = solid ? 1 : .52;
    for (var tile = 0; tile < b.w; tile += 48) sprite('terrain_snow_cloud_' + (tile === 0 ? 'left' : tile + 48 >= b.w ? 'right' : 'middle'), b.x + tile, b.y, Math.min(48, b.w - tile), 48);
    if (solid) {
      ctx.strokeStyle = '#3b5665'; ctx.lineWidth = 4; ctx.beginPath();
      ctx.moveTo(b.x + 4, b.y + 33); ctx.lineTo(b.x + 4, b.y + 43); ctx.lineTo(b.x + b.w - 4, b.y + 43); ctx.lineTo(b.x + b.w - 4, b.y + 33); ctx.stroke();
    }
    ctx.restore();
  }
  function drawFloor(b, theme, crumble, warning) {
    if (b.cloud) { drawCloud(b, true); return; }
    if (b.wooden) {
      if (b.x + b.w < camera || b.x > camera + viewW) return;
      ctx.fillStyle = '#a27a56'; ctx.fillRect(b.x + 5, b.y + 16, b.w - 10, b.h);
      ctx.fillStyle = '#7e6048';
      for (var grain = 12; grain < b.w; grain += 24) ctx.fillRect(b.x + grain, b.y + 25, 3, b.h - 25);
      for (var log = 0; log < b.w; log += 48) sprite('bridge_logs', b.x + log, b.y - 3, 48, 38);
      return;
    }
    var first = Math.max(0, Math.floor((camera - b.x) / 48));
    var last = Math.min(Math.ceil(b.w / 48), Math.ceil((camera + viewW - b.x) / 48));
    var rows = crumble ? 1 : Math.min(Math.ceil(b.h / 48), 5, Math.ceil((cameraY + viewH - b.y) / 48));
    for (var col = first; col < last; col++) {
      for (var row = 0; row < rows; row++) {
        var suffix = row === 0 ? 'top' : 'center';
        if (col === 0) suffix = row === 0 ? 'top_left' : 'left';
        if (col === Math.ceil(b.w / 48) - 1) suffix = row === 0 ? 'top_right' : 'right';
        var offset = warning && !reduced ? Math.sin(state.time * 75) * 1.6 : 0;
        sprite('terrain_' + theme + '_block_' + suffix, b.x + col * 48 + offset, b.y + row * 48, 48);
      }
    }
    if (crumble) {
      ctx.strokeStyle = warning ? '#f46d45' : '#81694d'; ctx.lineWidth = 2.1;
      ctx.beginPath(); ctx.moveTo(b.x + 23, b.y + 5); ctx.lineTo(b.x + 19, b.y + 16); ctx.lineTo(b.x + 30, b.y + 24); ctx.lineTo(b.x + 23, b.y + 42); ctx.stroke();
    }
  }
  function label(text, x, y) {
    ctx.font = 'bold ' + Math.max(15, 11 / scale) + 'px "Microsoft YaHei",sans-serif';
    var w = ctx.measureText(text).width + 22;
    ctx.fillStyle = '#fff9e9'; ctx.strokeStyle = '#3b5050'; ctx.lineWidth = 1.7;
    rounded(x - w / 2, y - 27, w, 32, 6); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#53645a'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, x, y - 10);
  }
  function drawTraps() {
    state.traps.forEach(function (t) {
      if (t.needsSignal && !state.signals[t.needsSignal]) return;
      if (t.type !== 'saw' && (t.x + (t.w || 50) < camera - 100 || t.x > camera + viewW + 100)) return;
      if (t.type === 'bomb') {
        if (t.phase === 'spent') { ctx.fillStyle = '#877b69'; ctx.beginPath(); ctx.ellipse(t.x, t.y + 15, 18, 4, 0, 0, Math.PI * 2); ctx.fill(); }
        else if (t.phase === 'blast') { ctx.fillStyle = 'rgba(247,156,59,.32)'; ctx.strokeStyle = '#ed8050'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(t.x, t.y, t.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
        else {
          sprite(t.phase === 'warning' ? 'bomb_active' : 'bomb', t.x - 24, t.y - 30, 48);
          if (t.phase === 'idle' && t.enemyGate && !core.enemyGateOpen(state, t)) label('等瓢虫飞开或踩倒', t.x, t.y - 48);
          if (t.phase === 'warning') { ctx.strokeStyle = '#d87d4d'; ctx.lineWidth = 2; ctx.setLineDash([7, 6]); ctx.beginPath(); ctx.arc(t.x, t.y, t.r, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]); label(Math.max(0, t.delay - t.timer).toFixed(1) + 's', t.x, t.y - 48); }
        }
      } else if (t.type === 'fireball') {
        ctx.fillStyle = '#697473'; rounded(t.startX - 12, t.startY - 12, 24, 30, 4); ctx.fill();
        ctx.fillStyle = '#f3bb64'; ctx.fillRect(t.startX + (t.direction < 0 ? -13 : 6), t.startY - 6, 7, 15);
        if (t.phase === 'warning') warningMark(t.startX, t.startY - 35);
        if (t.phase === 'active') { ctx.save(); ctx.translate(t.x, t.y); ctx.scale(t.direction < 0 ? -1 : 1, 1); sprite('fireball', -28, -28, 56); ctx.restore(); }
      } else if (t.type === 'crumble') { if (t.phase !== 'gone') drawFloor(t, state.level.theme, true, t.phase === 'warning'); }
      else if (t.type === 'bridge') {
        if (t.phase !== 'gone') drawBreakableBridge(t);
      }
      else if (t.type === 'vanish') {
        if (t.phase !== 'gone') {
          ctx.globalAlpha = t.phase === 'warning' ? (reduced ? 0.65 : 0.55 + Math.sin(state.time * 45) * .25) : 1;
          drawFloor(t, state.level.theme, false, false); ctx.globalAlpha = 1;
          ctx.fillStyle = '#4ba8b7'; ctx.fillRect(t.x + 4, t.y + 5, t.w - 8, 4);
          ctx.fillStyle = '#def4ef'; ctx.fillRect(t.x + 5, t.y + 36, (t.w - 10) * Math.max(0, 1 - t.timer / t.solid), 4);
        } else {
          ctx.strokeStyle = '#599cab'; ctx.lineWidth = 2; ctx.setLineDash([5, 5]);
          ctx.strokeRect(t.x + 3, t.y + 2, t.w - 6, t.h - 4); ctx.setLineDash([]);
        }
      }
      else if (t.type === 'spikes' || t.type === 'pop' || t.type === 'pulse') {
        if (t.element === 'fire') {
          for (var vent = 0; vent < t.w; vent += 48) {
            ctx.fillStyle = '#4e5b5a'; rounded(t.x + vent + 4, t.y - 11, 40, 15, 4); ctx.fill();
            ctx.fillStyle = '#a0a898'; ctx.fillRect(t.x + vent + 8, t.y - 12, 32, 3);
            if (t.phase === 'active') {
              ctx.fillStyle = 'rgba(255,136,55,.55)';
              ctx.beginPath(); ctx.moveTo(t.x + vent + 8, t.y - 8); ctx.lineTo(t.x + vent + 17, t.y - t.h); ctx.lineTo(t.x + vent + 25, t.y - t.h + 14); ctx.lineTo(t.x + vent + 34, t.y - t.h - 3); ctx.lineTo(t.x + vent + 42, t.y - 8); ctx.closePath(); ctx.fill();
              sprite('fireball', t.x + vent - 2, t.y - t.h - 9, 52, t.h + 9);
            } else if (t.phase === 'warning') sprite('fireball', t.x + vent + 12, t.y - 31, 24);
          }
          if (t.phase === 'warning') warningMark(t.x + t.w / 2, t.y - 45);
        }
        else if (t.type === 'spikes' || t.phase === 'active') {
          for (var x = 0; x < t.w; x += 48) sprite('spikes', t.x + x, t.y - 48, Math.min(48, t.w - x), 48);
        }
        else if (t.phase === 'warning') { ctx.fillStyle = '#ea7954'; for (var i = 0; i < t.w / 12; i++) ctx.fillRect(t.x + i * 12, t.y - 4, 6, 4); warningMark(t.x + t.w / 2, t.y - 38); }
        if (t.type === 'pulse') { ctx.fillStyle = '#7c8b82'; for (var k = 0; k < t.w / 24; k++) ctx.fillRect(t.x + k * 24 + 8, t.y - 2, 8, 3); }
      } else if (t.type === 'ceiling') {
        if (t.phase === 'active') {
          for (var c = 0; c < t.w; c += 48) {
            sprite('block_empty_warning', t.x + c, t.y - 43, 48);
            ctx.save(); ctx.translate(t.x + c + 24, t.y + 24); ctx.rotate(Math.PI); sprite('spikes', -24, -24, 48); ctx.restore();
          }
        } else if (t.phase === 'warning') { ctx.fillStyle = '#ea7954'; ctx.fillRect(t.x, t.y - 3, t.w, 3); warningMark(t.x + t.w / 2, t.y - 18); }
      } else if (t.type === 'drop') {
        var impactY = t.landY !== undefined ? t.landY : core.floorY;
        if (t.crushBlocks) state.blocks.forEach(function (block) { if (!block.broken && block.kind !== 'brick' && t.x + t.w > block.x && t.x < block.x + block.w && block.y >= t.startY + t.h && block.y < impactY) impactY = block.y; });
        if (t.crushFragile) state.traps.forEach(function (bridge) { if ((bridge.type === 'bridge' || bridge.type === 'crumble') && bridge.phase !== 'gone' && t.x + t.w > bridge.x && t.x < bridge.x + bridge.w && bridge.y < impactY) impactY = bridge.y; });
        if (t.phase !== 'landed') {
          ctx.fillStyle = t.phase === 'idle' ? 'rgba(55,68,61,.12)' : 'rgba(218,98,62,.35)'; ctx.beginPath(); ctx.ellipse(t.x + t.w / 2, impactY - 2, t.w / 2, 6, 0, 0, Math.PI * 2); ctx.fill();
        }
        if (t.chain) {
          var anchor = t.anchorY || 0, chainEnd = t.phase === 'idle' || t.phase === 'warning' ? t.y : anchor + 24;
          for (var link = Math.max(anchor, cameraY - 32); link < chainEnd; link += 24) sprite('chain', t.x + t.w / 2 - 8, link, 16, 24);
          if (t.phase === 'falling') sprite('chain', t.x + t.w / 2 - 8, t.y - 24, 16, 24);
        }
        if (t.style === 'weight') {
          ctx.save(); ctx.fillStyle = '#99a6b2'; ctx.strokeStyle = '#44505a'; ctx.lineWidth = 2; rounded(t.x, t.y, t.w, t.h, 6); ctx.fill(); ctx.stroke(); sprite('weight', t.x, t.y, t.w, t.h); ctx.fillStyle = '#e5e9d6'; ctx.fillRect(t.x + 4, t.y - 1, t.w - 8, 3); ctx.restore();
        } else {
          var name = t.phase === 'idle' ? 'block_rest' : t.phase === 'falling' ? 'block_fall' : 'block_idle';
          sprite(name, t.x + (t.phase === 'warning' && !reduced ? Math.sin(state.time * 60) * 3 : 0), t.y, t.w, t.h);
        }
        if (t.phase === 'warning') {
          if (t.lift) {
            ctx.fillStyle = t.delay > .6 ? '#8355b0' : '#db6040';
            ctx.fillRect(t.x, impactY - 6, t.w * Math.max(0, 1 - t.timer / t.delay), 4);
          }
          label(t.style === 'weight' ? '落锤 !' : '!', t.x + t.w / 2, impactY - 25);
        }
      } else if (t.type === 'swing') {
        ctx.save(); ctx.translate(t.startX, t.startY); ctx.rotate(-Math.atan2(t.x - t.startX, t.y - t.startY));
        for (var segment = 0; segment < t.length; segment += 24) sprite('chain', -8, segment, 16, Math.min(24, t.length - segment));
        ctx.restore(); ctx.fillStyle = '#657581'; ctx.strokeStyle = '#d58358'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(t.x, t.y, t.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); sprite('weight', t.x - t.r, t.y - t.r, t.r * 2); 
      } else if (t.type === 'saw' || t.type === 'chase') {
        if (t.type === 'chase' && t.phase === 'idle') return;
        if (t.type === 'saw') {
          ctx.strokeStyle = 'rgba(65,73,73,.25)'; ctx.lineWidth = 3; ctx.setLineDash([5, 7]);
          ctx.beginPath(); ctx.moveTo(t.startX - t.range, t.y); ctx.lineTo(t.startX + t.range, t.y); ctx.stroke(); ctx.setLineDash([]);
        }
        ctx.save(); ctx.translate(t.x, t.y); ctx.rotate(reduced ? 0 : state.time * 9); sprite('saw', -t.r - 2, -t.r - 2, t.r * 2 + 4); ctx.restore();
      }
    });
  }
  function warningMark(x, y) {
    ctx.fillStyle = '#ffd56d'; ctx.strokeStyle = '#4a5050'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(x, y - 15); ctx.lineTo(x + 14, y + 10); ctx.lineTo(x - 14, y + 10); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.font = 'bold 18px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#34494a'; ctx.fillText('!', x, y + 1);
  }
  function creatureSprite(enemy) {
    var walk = Math.floor(state.time * 7) % 2 ? 'a' : 'b';
    if (enemy.kind === 'fish_blue' || enemy.kind === 'fish_yellow') return enemy.kind + (reduced ? '_rest' : '_swim_' + walk);
    if (enemy.kind === 'fish_purple') return 'fish_purple_' + (enemy.phase !== 'attack' ? 'rest' : enemy.timer < (enemy.duration || 1.15) / 2 ? 'up' : 'down');
    if (enemy.kind === 'barnacle') return 'barnacle_attack_' + (enemy.phase === 'attack' ? walk : 'rest');
    if (enemy.kind === 'worm' || enemy.kind === 'worm_ring') return (enemy.kind === 'worm' ? 'worm_normal_' : 'worm_ring_') + (reduced ? 'rest' : 'move_' + walk);
    if (enemy.kind === 'bee' || enemy.kind === 'fly') return enemy.kind + (reduced ? '_rest' : '_' + walk);
    if (enemy.kind === 'ladybug') return enemy.phase === 'walk' ? (reduced ? 'ladybug_rest' : 'ladybug_walk_' + walk) : 'ladybug_fly';
    if (enemy.kind === 'slime' || enemy.kind === 'spike' || enemy.kind === 'fire') {
      var prefix = enemy.kind === 'slime' ? 'slime_normal' : 'slime_' + enemy.kind;
      return prefix + (!enemy.alive ? (enemy.kind === 'slime' ? '_flat' : '_rest') : reduced ? '_rest' : '_walk_' + walk);
    }
    if (enemy.kind === 'mouse') {
      var mouseWalk = Math.floor(state.time * (4 + enemy.speed / 14)) % 2 ? 'a' : 'b';
      return !enemy.alive || reduced ? 'mouse_rest' : 'mouse_walk_' + mouseWalk;
    }
    if (enemy.kind === 'snail') return enemy.phase === 'shell' ? 'snail_shell' : reduced ? 'snail_rest' : 'snail_walk_' + walk;
    return !enemy.alive || enemy.phase === 'crouch' ? 'frog_rest' : enemy.phase === 'jump' ? 'frog_jump' : 'frog_idle';
  }
  var mouseSpriteBounds = { mouse_rest: [0, 22, 64, 42], mouse_walk_a: [0, 17, 64, 47], mouse_walk_b: [2, 15, 61, 49] };
  function drawMouse(enemy, name) {
    var frame = mouseSpriteBounds[name], image = images[name];
    if (image) ctx.drawImage(image, frame[0], frame[1], frame[2], frame[3], -enemy.w / 2, -enemy.h, enemy.w, enemy.h);
  }
  function render(dt) {
    ctx.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0); background();
    ctx.save();
    var shakeX = save.shake && !reduced && shake > 0 ? Math.sin(shake * 100) * shake * 16 : 0;
    ctx.translate(-camera + shakeX, -cameraY);
    (state.level.waterwheels || []).forEach(drawWaterwheel);
    (state.level.waters || []).forEach(function (water) {
      var lava = water.element === 'lava';
      ctx.fillStyle = lava ? '#e77b43' : '#6bb9cf'; ctx.fillRect(water.x, water.y + 24, water.w, Math.max(0, cameraY + viewH - water.y));
      var first = Math.max(0, Math.floor((camera - water.x) / 48) * 48);
      for (var tile = first; tile < water.w && water.x + tile < camera + viewW + 48; tile += 48) {
        sprite(lava ? 'lava_top' : 'water_top', water.x + tile, water.y, Math.min(48, water.w - tile), 48);
        if (lava && tile % 96 === 0) { ctx.fillStyle = '#ffe7a0'; ctx.beginPath(); ctx.arc(water.x + tile + 24, water.y + 16 + (reduced ? 0 : Math.sin(state.time * 4 + tile) * 3), 4, 0, Math.PI * 2); ctx.fill(); }
      }
    });
    state.level.floors.forEach(function (b) {
      if (core.surfaceActive(state, b)) {
        drawFloor(b, state.level.theme, false, false);
        if (b.needsSignal && state.signalTimers[b.needsSignal]) { ctx.fillStyle = state.signalTimers[b.needsSignal] < 1.2 ? '#e97e50' : '#6cb898'; ctx.fillRect(b.x + 3, b.y + 3, b.w - 6, 4); }
      } else {
        ctx.strokeStyle = '#82a59b'; ctx.lineWidth = 2; ctx.setLineDash([6, 5]); ctx.strokeRect(b.x + 2, b.y + 2, b.w - 4, Math.min(40, b.h - 4)); ctx.setLineDash([]);
      }
    });
    state.level.floors.forEach(function (b, index) {
      if (!core.surfaceActive(state, b) || b.cloud) return;
      for (var i = 0; i < Math.floor(b.w / 330); i++) {
        var x = b.x + 125 + i * 330;
        if (x < camera - 70 || x > camera + viewW) continue;
        sprite((i + index) % 2 ? 'grass' : 'bush', x, b.y - 48, 48);
      }
    });
    drawTraps();
    state.blocks.forEach(function (block) {
      if (block.broken || block.x + block.w < camera || block.x > camera + viewW) return;
      var name = block.kind === 'brick' ? 'bricks_brown' : block.kind === 'strong' ? 'bricks_grey' : block.kind === 'question' && !block.used ? 'block_strong_coin' : 'block_strong_empty';
      var offset = block.bump && !reduced ? -Math.sin(block.bump / .15 * Math.PI) * 4 : 0;
      for (var row = 0; row < block.h; row += 48) for (var col = 0; col < block.w; col += 48) sprite(name, block.x + col, block.y + row + offset, Math.min(48, block.w - col), Math.min(48, block.h - row));
      if (block.kind === 'question' && !block.used) { ctx.fillStyle = '#fff8db'; ctx.font = 'bold 25px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('?', block.x + block.w / 2, block.y + offset + block.h / 2); }
      if (block.kind === 'strong') {
        ctx.fillStyle = '#455961'; ctx.font = 'bold 16px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('铁', block.x + block.w / 2, block.y + offset + block.h / 2);
        [[8, 8], [block.w - 8, 8], [8, block.h - 8], [block.w - 8, block.h - 8]].forEach(function (dot) { ctx.beginPath(); ctx.arc(block.x + dot[0], block.y + offset + dot[1], 2, 0, Math.PI * 2); ctx.fill(); });
      }
    });
    state.movers.forEach(function (mover) {
      if (mover.routeSignal) {
        ctx.save(); ctx.lineWidth = 3; ctx.setLineDash([7, 6]);
        [mover.homeX, mover.routeX].forEach(function (rail, index) {
          ctx.strokeStyle = !!state.signals[mover.routeSignal] === !!index ? '#d5a544' : '#91a6a0';
          ctx.beginPath(); ctx.moveTo(rail - mover.range, mover.y + 32); ctx.lineTo(rail + mover.range + mover.w, mover.y + 32); ctx.stroke();
        });
        ctx.restore();
      }
      if (mover.x + mover.w < camera || mover.x > camera + viewW) return;
      ctx.save(); ctx.lineWidth = 2; ctx.strokeStyle = '#584f43';
      if (core.surfaceActive(state, mover)) {
        ctx.fillStyle = '#ba8b60'; rounded(mover.x, mover.y, mover.w, mover.h, 4); ctx.fill(); ctx.stroke();
        for (var plank = 24; plank < mover.w; plank += 48) { ctx.beginPath(); ctx.moveTo(mover.x + plank, mover.y + 3); ctx.lineTo(mover.x + plank, mover.y + mover.h - 3); ctx.stroke(); }
        ctx.fillStyle = '#fff0c0'; ctx.fillRect(mover.x + 4, mover.y - 2, mover.w - 8, 3);
      } else { ctx.strokeStyle = '#789a91'; ctx.setLineDash([6, 5]); ctx.strokeRect(mover.x, mover.y, mover.w, mover.h); }
      ctx.restore();
      if (mover.routeSignal) label(Math.abs(mover.railX - mover.routeTarget) > 1 ? '改站中 →' : state.signals[mover.routeSignal] ? 'B线 · 向右岸' : 'A线 · 回中岛', mover.x + mover.w / 2, mover.y - 22);
    });
    (state.level.decorations || []).forEach(function (decoration) { if (decoration.cloud) drawCloud(decoration, false); else sprite(decoration.sprite, decoration.x, decoration.y - decoration.h, decoration.w, decoration.h); });
    (state.level.guideLines || []).forEach(function (line) { ctx.save(); ctx.strokeStyle = '#899b92'; ctx.lineWidth = 2; ctx.setLineDash([7, 6]); ctx.strokeRect(line.x, line.y, line.w, 32); ctx.restore(); });
    state.steps.forEach(function (step) {
      if (step.enabled) {
        drawFloor(step, state.level.theme, false, false);
        ctx.fillStyle = '#6ab88b'; ctx.fillRect(step.x + 4, step.y + 5, step.w - 8, 4);
      } else {
        ctx.strokeStyle = '#679d89'; ctx.lineWidth = 2; ctx.setLineDash([5, 5]);
        ctx.strokeRect(step.x + 2, step.targetY, step.w - 4, step.h); ctx.setLineDash([]);
      }
    });
    state.switches.forEach(function (button) {
      if (button.supportTrap !== undefined && (!state.traps[button.supportTrap] || state.traps[button.supportTrap].phase === 'gone')) return;
      sprite(button.mode === 'lever' ? (state.signals[button.group] ? 'lever_right' : 'lever_left') : 'switch_' + (button.color || 'green') + (button.pressed ? '_pressed' : ''), button.x, button.y - 48, 48);
      if (button.mode === 'lever') label(state.signalTimers[button.group] ? state.signalTimers[button.group].toFixed(1) + 's' : button.label ? button.label + (state.signals[button.group] ? ' 开' : ' 关') : '踩近扳动', button.x + 24, button.y - 54);
      if (button.mode === 'weight') label(button.pressed ? '重物 ✓' : '需重物', button.x + 24, button.y - 58);
      if (button.mode === 'shell') { var shell = state.enemies[button.enemyIndex]; label(button.pressed && shell ? '硬壳不可踩 · 余' + shell.timer.toFixed(1) + 's' : '蜗牛缩壳才承压', button.x + 24, button.y - 66); }
      if (button.sequence) label(colorName(button.color) + (button.pressed ? ' ✓' : ''), button.x + 24, button.y - 54);
    });
    (state.level.conveyors || []).forEach(function (belt) {
      for (var segment = 0; segment < belt.w; segment += 48) {
        if (belt.x + segment < camera - 50 || belt.x + segment > camera + viewW) continue;
        ctx.save(); ctx.translate(belt.x + segment + 24, belt.y); ctx.scale(belt.speed < 0 ? -1 : 1, 1);
        sprite('conveyor', -24, -2, 48, 20); ctx.restore();
      }
      var shift = reduced ? 0 : (state.time * belt.speed / 4) % 24;
      ctx.fillStyle = '#e8bd77';
      for (var mark = 0; mark < belt.w - 6; mark += 24) ctx.fillRect(belt.x + ((mark + shift + belt.w) % (belt.w - 6)), belt.y + 15, 5, 2);
    });
    (state.level.ladders || []).forEach(function (ladder) {
      for (var rung = ladder.y; rung < ladder.y + ladder.h; rung += 48) sprite('ladder_middle', ladder.x, rung, ladder.w, Math.min(48, ladder.y + ladder.h - rung));
      sprite('ladder_top', ladder.x, ladder.y - 21, ladder.w, 48);
    });
    state.springs.forEach(function (spring) {
      if (core.springVisible(state, spring)) sprite(spring.timer > 0 ? 'spring_out' : 'spring', spring.x, (spring.y !== undefined ? spring.y : core.floorY) - 48, 48);
    });
    state.enemies.forEach(function (enemy) {
      if ((!enemy.alive && enemy.defeatTimer <= 0) || enemy.x < camera - 80 || enemy.x > camera + viewW + 80) return;
      var aquatic = enemy.kind.indexOf('fish_') === 0, buried = enemy.kind === 'worm' || enemy.kind === 'worm_ring';
      if (aquatic || buried) {
        ctx.strokeStyle = enemy.phase === 'warning' ? '#dc794a' : aquatic ? '#e1f8f6' : '#907857'; ctx.lineWidth = enemy.phase === 'warning' ? 3 : 2;
        ctx.beginPath(); ctx.ellipse(enemy.home + enemy.w / 2, enemy.homeY + 2, enemy.phase === 'warning' ? 25 : 18, buried ? 6 : 3, 0, 0, Math.PI * 2); ctx.stroke();
        if (enemy.phase === 'warning') warningMark(enemy.home + enemy.w / 2, enemy.homeY - 34);
        if (enemy.phase !== 'attack') return;
      }
      var name = creatureSprite(enemy);
      if (enemy.kind === 'bee' && (enemy.phase === 'warning' || enemy.phase === 'dive')) {
        ctx.strokeStyle = '#d58156'; ctx.lineWidth = 2; ctx.setLineDash([4, 4]);
        var beeFloor = enemy.floorY === undefined ? core.floorY : enemy.floorY;
        ctx.beginPath(); ctx.moveTo(enemy.targetX + enemy.w / 2 - 12, beeFloor - 5); ctx.lineTo(enemy.targetX + enemy.w / 2 + 12, beeFloor - 5); ctx.stroke(); ctx.setLineDash([]);
      }
      ctx.save();
      if (aquatic || buried) { ctx.beginPath(); ctx.rect(camera - 100, -2000, viewW + 200, 2000 + enemy.homeY); ctx.clip(); }
      ctx.translate(enemy.x + enemy.w / 2, enemy.y + enemy.h); ctx.scale(-enemy.direction, 1);
      if (!enemy.alive) ctx.scale(1, 0.45);
      if (enemy.kind === 'mouse') drawMouse(enemy, name);
      else if (enemy.kind === 'barnacle') sprite(name, -26, -enemy.h - 10, 52, enemy.h + 10);
      else sprite(name, -CREATURE_SPRITE_SIZE / 2, -CREATURE_SPRITE_SIZE, CREATURE_SPRITE_SIZE); ctx.restore();
      if (enemy.phase === 'crouch' && enemy.windup) {
        var chargeWidth = enemy.w * Math.max(0, enemy.timer / enemy.windup);
        ctx.fillStyle = enemy.windup > .6 ? '#8355b0' : '#db6040';
        ctx.fillRect(enemy.x, enemy.y - 13, chargeWidth, 4);
      }
      if (enemy.phase === 'crouch' || enemy.phase === 'warning' || enemy.phase === 'wings') warningMark(enemy.x + enemy.w / 2, enemy.y - 25);
      if (enemy.kind === 'snail' && enemy.phase === 'shell' && !state.switches.some(function (button) { return button.mode === 'shell' && button.pressed && state.enemies[button.enemyIndex] === enemy; })) label('硬壳', enemy.x + enemy.w / 2, enemy.y - 26);
    });
    (state.level.redFlags || []).forEach(drawRedFlag);
    if (state.level.saveFlag) {
      var flag = state.level.saveFlag;
      sprite(Math.floor(state.time * 5) % 2 && !reduced ? 'flag_yellow_a' : 'flag_yellow_b', flag.x - 25, flag.y - 56, 56);
      label('存档旗已点亮', flag.x, flag.y - 71);
    }
    state.level.signs.forEach(function (sign) {
      if (sign.x < camera - 200 || sign.x > camera + viewW + 200) return;
      var signY = sign.y !== undefined ? sign.y : core.floorY;
      if (state.level.direction === -1) {
        ctx.save(); ctx.translate(sign.x, 0); ctx.scale(-1, 1);
        sprite('sign_right', 0, signY - 48, 48); ctx.restore();
        label(sign.text, sign.x - 24, signY - 82);
      } else {
        sprite('sign_right', sign.x, signY - 48, 48);
        label(sign.text, sign.x + 24, signY - 82);
      }
    });
    state.coins.forEach(function (coin) {
      if (coin.taken) return;
      var bob = reduced ? 0 : Math.sin(state.time * 3.5 + coin.x) * 4;
      sprite(coin.sprite || (Math.floor(state.time * 5) % 5 === 0 ? 'coin_gold_side' : 'coin_gold'), coin.x - 17, coin.y - 17 + bob, 34);
    });
    if (state.key && !state.hasKey) {
      var keyBob = reduced ? 0 : Math.sin(state.time * 4) * 4;
      sprite('key_' + (state.key.color || 'yellow'), state.key.x - 23, state.key.y - 23 + keyBob, 46);
      label(colorName(state.key.color) + '钥匙', state.key.x, state.key.y - 40);
    }
    state.keys.forEach(function (key) {
      if (key.taken) return;
      var bob = reduced ? 0 : Math.sin(state.time * 4 + key.x) * 4;
      sprite('key_' + key.color, key.x - 23, key.y - 23 + bob, 46); label(colorName(key.color) + '钥匙', key.x, key.y - 40);
    });
    var e = state.exit, switchLocked = (e.needsSwitch && !state.signals[e.needsSwitch]) || (e.forbiddenSignal && state.signals[e.forbiddenSignal]), locked = (e.needsKey && !core.hasExitKey(state, e)) || switchLocked, exitY = e.y !== undefined ? e.y : core.floorY;
    if (!state.endless) {
    if (state.exitPlatform) {
      var platform = state.exitPlatform;
      for (var board = 0; board < platform.w; board += 48) sprite('bridge', platform.x + board, platform.y, Math.min(48, platform.w - board), 48);
    }
    var hostileDoor = e.ram && e.ramPhase !== 'done';
    sprite(locked || hostileDoor ? 'door_closed' : 'door_open', e.x, exitY - 48, 48);
    sprite(locked || hostileDoor ? 'door_closed_top' : 'door_open_top', e.x, exitY - 96, 48);
    if (e.ram && (e.ramPhase === 'windup' || e.ramPhase === 'charge')) {
      ctx.strokeStyle = '#e05b42';
      ctx.lineWidth = 3;
      ctx.strokeRect(e.x + 4, exitY - e.ram.height, 40, e.ram.height);
    }
    if (locked && e.requiredKeys) e.requiredKeys.forEach(function (color, index) { ctx.globalAlpha = core.ownsKey(state, color) ? .38 : 1; sprite('lock_' + color, e.x + 3 + (index % 2) * 22, exitY - 52 - Math.floor(index / 2) * 22, 22); ctx.globalAlpha = 1; });
    else if (locked) sprite('lock_' + (e.color || 'yellow'), e.x + 11, exitY - 48, 28);
    sprite(Math.floor(state.time * 5) % 2 ? 'flag_yellow_a' : 'flag_yellow_b', e.x + 53, exitY - 60, 60);
    var doorTimer = e.needsSwitch && state.signalTimers[e.needsSwitch];
    label(e.ram ? (hostileDoor ? (e.ramPhase === 'windup' ? '要冲过来了！' : '终点？') : '真门') :
      switchLocked ? (e.switchLabel ? '先操作' + e.switchLabel : '先踩' + colorName(e.switchColor || 'green') + '开关') :
      locked ? (e.requiredKeys ? e.requiredKeys.map(colorName).join('+') : colorName(e.color)) + '钥匙' :
      doorTimer ? '关门倒数 ' + doorTimer.toFixed(1) + 's' : e.second && e.awake && !e.secondAwake ? '还没到最后一站' : e.awake ? '这次是真的' : '终点', e.x + 24, exitY - 115);
    }
    if (lastDeath && started) {
      ctx.strokeStyle = '#bd684f'; ctx.lineWidth = 2; ctx.globalAlpha = .5;
      ctx.beginPath(); ctx.moveTo(lastDeath.x - 5, lastDeath.y - 5); ctx.lineTo(lastDeath.x + 5, lastDeath.y + 5); ctx.moveTo(lastDeath.x + 5, lastDeath.y - 5); ctx.lineTo(lastDeath.x - 5, lastDeath.y + 5); ctx.stroke(); ctx.globalAlpha = 1;
    }
    var p = state.player, spriteName = 'character_green_idle';
    if (state.mode === 'dead') spriteName = 'character_green_hit';
    else if (p.climbing) spriteName = reduced || Math.floor(state.time * 7) % 2 ? 'character_green_climb_a' : 'character_green_climb_b';
    else if (!p.grounded) spriteName = 'character_green_jump';
    else if (Math.abs(p.vx) > 12) spriteName = Math.floor(state.time * 11) % 2 ? 'character_green_walk_a' : 'character_green_walk_b';
    ctx.save(); ctx.translate(p.x + p.w / 2, p.y + p.h);
    if (state.mode === 'dead') { ctx.globalAlpha = Math.max(.15, 1 - state.deadTime * 1.2); ctx.rotate(reduced ? 0 : -state.deadTime * 4); }
    ctx.scale(p.facing, 1); sprite(spriteName, -32, -60, 64); ctx.restore();
    particles.forEach(function (part) { ctx.globalAlpha = part.life / .6; ctx.fillStyle = part.color; ctx.fillRect(part.x, part.y, part.size, part.size); }); ctx.globalAlpha = 1;
    ctx.restore();
    $('death-flash').style.opacity = reduced ? '0' : String(Math.max(0, flash * 1.2));
  }
  function frame(now) {
    raf = 0; var dt = lastTime ? Math.min((now - lastTime) / 1000, .066) : 0; lastTime = now;
    if (!paused && started) {
      accumulator += dt;
      var steps = 0;
      while (accumulator >= core.physics.step && steps < 8) {
        core.update(state, input, core.physics.step); input.jumpPressed = false; input.jumpReleased = false;
        if (training) updateTrainingStep(core.physics.step);
        if (yard && state.mode !== 'dead') updateYardStep(core.physics.step);
        events(); accumulator = Math.max(0, accumulator - core.physics.step); steps++;
        if (paused) { accumulator = 0; break; }
        if (state.mode === 'dead' && state.deadTime >= .65) { restart(false); break; }
      }
      if (steps >= 8) accumulator = 0;
      camera += (coreCamera() - camera) * Math.min(1, dt * 10);
      cameraY += (coreCameraY() - cameraY) * Math.min(1, dt * 8);
      if (layout && layout.wide) {
        var artTop = state.player.y + state.player.h - 60, artBottom = state.player.y + state.player.h + 4;
        cameraY = Math.max(artBottom - viewH + 16, Math.min(artTop - 10, cameraY));
      }
      particles.forEach(function (part) { part.life -= dt; part.vy += 500 * dt; part.x += part.vx * dt; part.y += part.vy * dt; });
      particles = particles.filter(function (part) { return part.life > 0; });
      uiTimer += dt; if (uiTimer >= .12) { uiTimer = 0; updateHUD(); }
    }
    if (toastTime > 0 && !paused) { toastTime -= dt; if (toastTime <= 0) $('toast').classList.remove('visible'); }
    flash = Math.max(0, flash - dt); shake = Math.max(0, shake - dt);
    render(dt); if (!document.hidden) raf = requestAnimationFrame(frame);
  }
  async function boot() {
    $('start-button').disabled = true; $('portrait-start').disabled = true; $('screen-button').disabled = true; $('pause-button').disabled = true;
    try {
      var loaded = await Promise.all([loadImages(), window.RageStorage.init(storageStatus), window.RageViewport.refreshNative()]);
      save = loaded[1]; audio.configure(save.sound, save.music); ready = true;
      refreshTrainingEntry();
      $('start-button').disabled = false; $('portrait-start').disabled = false; $('screen-button').disabled = false;
      updateHUD(); resize();
    } catch (error) {
      $('start-button').textContent = '素材缺失，请检查 assets 文件夹'; $('continue-label').textContent = error.message;
    }
  }
  window.RageGame = { inspect: function () { return { ready: ready, started: started, training: training ? Object.assign({}, training) : null, paused: paused, mode: state.mode, panel: panelType, index: state.index, endless: state.endless ? { seed: state.endless.seed, distance: state.endless.distance, gap: state.player.x - state.traps[0].x - 40, segments: state.endless.segments.map(function (segment) { return Object.assign({}, segment); }), counts: { traps: state.traps.length, enemies: state.enemies.length, floors: state.level.floors.length, coins: state.coins.length } } : null, exit: { x: state.exit.x, y: state.exit.y === undefined ? core.floorY : state.exit.y, fake: !!state.exit.fake, awake: !!state.exit.awake, secondAwake: !!state.exit.secondAwake, target: state.exit.target, targetY: state.exit.targetY, timer: state.signalTimers[state.exit.needsSwitch] || 0 }, player: Object.assign({}, state.player), input: Object.assign({}, input), time: state.time, viewW: viewW, viewH: viewH, scale: scale, viewport: window.RageViewport.inspect(), switches: state.switches.map(function (button) { return { group: button.group, mode: button.mode, pressed: button.pressed }; }), signals: Object.assign({}, state.signals), signalTimers: Object.assign({}, state.signalTimers), sequenceIndex: state.sequenceIndex, keyring: Object.assign({}, state.keyring), keys: state.keys.map(function (key) { return { color: key.color, taken: !!key.taken }; }), blocks: state.blocks.map(function (block) { return { kind: block.kind, broken: block.broken, used: block.used }; }), movers: state.movers.map(function (mover) { return { x: mover.x, y: mover.y, w: mover.w, active: core.surfaceActive(state, mover), railX: mover.railX, routeTarget: mover.routeTarget }; }), heavy: state.traps.filter(function (trap) { return trap.type === 'drop' && trap.style === 'weight'; }).map(function (trap) { return { x: trap.x, y: trap.y, bottom: trap.y + trap.h, phase: trap.phase }; }), enemies: state.enemies.map(function (enemy) { return { kind: enemy.kind, phase: enemy.phase, alive: enemy.alive, x: enemy.x, y: enemy.y, ridingMover: enemy.ridingMover, timer: enemy.timer }; }), hazards: state.traps.filter(function (trap) { return (training && (trap.type === 'pop' || trap.type === 'ceiling' || trap.type === 'bridge')) || trap.type === 'bomb' || trap.type === 'fireball' || trap.type === 'swing' || trap.type === 'saw' || trap.type === 'chase'; }).map(function (trap) { return { type: trap.type, phase: trap.phase, x: trap.x, y: trap.y, timer: trap.timer, gateOpen: core.enemyGateOpen(state, trap) }; }), hasKey: state.hasKey, progress: state.progress, camera: camera, cameraY: cameraY }; } };
  resize(); raf = requestAnimationFrame(frame); boot();
}());
