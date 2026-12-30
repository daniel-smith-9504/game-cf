(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var canvas = $('game'), ctx = canvas.getContext('2d'), stage = $('stage'), app = $('app');
  var core = window.RageCore, levels = window.RageLevels, audio = window.RageAudio, follow = window.RageFollow, images = {};
  var save = window.RageStorage.defaults(), state = core.create(0), started = false, ready = false, paused = true;
  var panelType = '', chapter = 0, saveFailed = false, toastTime = 0, flash = 0, shake = 0, particles = [], lastDeath = null;
  var width = 900, height = 450, viewW = 1080, viewH = 540, scale = 1, camera = 0, cameraY = 0, dpr = 1;
  var lastTime = 0, accumulator = 0, raf = 0, uiTimer = 0, reduced = false, lastFocus = null, layout = null, nativeResizeTimer = 0;
  var CREATURE_SPRITE_SIZE = 56, PET_SPRITE_SIZE = CREATURE_SPRITE_SIZE / 2;
  var petVisual = null, petSaving = false, petSaveFailed = false, lastOutcome = null, shareSequence = 0;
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
  function persist() { return window.RageStorage.save(save); }
  function storageStatus(ok) {
    saveFailed = !ok;
    $('save-status').textContent = ok ? window.RageStorage.inspect().notice : '存档暂未写入，本次仍可继续游玩。可在暂停菜单重试保存。';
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
    var returning = state.level.key && state.hasKey;
    return Math.max(0, Math.min(state.level.width - viewW, state.player.x - viewW * (returning ? 0.65 : 0.30)));
  }
  function coreCameraY() { return Math.min(core.floorY - viewH + 92, state.player.y - viewH * .12); }
  function clearInput() {
    held = { left: {}, right: {}, jump: {}, up: {}, down: {} };
    input.left = false; input.right = false; input.jump = false; input.up = false; input.down = false; input.jumpPressed = false; input.jumpReleased = false;
    ['left', 'right', 'jump', 'up', 'down'].forEach(function (id) { $(id).classList.remove('held'); });
  }
  function action(name, source, down) {
    if (!started || paused || !ready || state.mode === 'won') return;
    if (state.mode === 'dead' && name === 'jump' && down && state.deadTime > 0.1) { restart(false); return; }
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
    if (key === 'Enter' && !started && !panelType && e.target.tagName !== 'BUTTON') start(save.lastLevel);
    if (key === 'Tab' && panelType) trapFocus(e);
  });
  window.addEventListener('keyup', function (e) { var key = e.code || e.key; releaseSource('k' + key); });
  window.addEventListener('blur', function () { clearInput(); if (started && !paused && state.mode !== 'won') openPause(); });
  document.addEventListener('visibilitychange', function () {
    clearInput(); lastTime = 0; accumulator = 0;
    if (document.hidden) { window.RageStorage.flush(); audio.pause(); if (started && !paused && state.mode !== 'won') openPause(); if (raf) cancelAnimationFrame(raf); raf = 0; }
    else { if (!raf) raf = requestAnimationFrame(frame); if (ready) follow.refresh(); }
  });
  window.addEventListener('focus', function () { if (ready) follow.refresh(); });
  function onViewportChange() {
    clearInput(); lastTime = 0; accumulator = 0; resize();
    clearTimeout(nativeResizeTimer);
    nativeResizeTimer = setTimeout(function () { window.RageViewport.refreshNative().then(function (changed) { if (changed) resize(); }); }, 160);
  }
  window.addEventListener('resize', onViewportChange);
  window.addEventListener('orientationchange', onViewportChange);

  function start(index) {
    if (!ready) return;
    if (state.endless) save.endlessBest = Math.max(save.endlessBest, state.endless.distance);
    audio.configure(save.sound, save.music); audio.unlock();
    index = Math.max(0, Math.min(save.unlocked - 1, index));
    started = true; paused = false; panelType = ''; $('panel').classList.add('hidden'); $('intro').classList.add('hidden'); $('pause-button').disabled = false;
    state = core.create(index); particles = []; lastDeath = null; camera = 0; flash = 0; shake = 0; accumulator = 0; clearInput(); $('death-callout').classList.add('hidden');
    petVisual = null;
    save.lastLevel = index; persist(); updateHUD(); resize();
    $('bottom-message').textContent = state.keys.length ? '→ 收齐所有颜色钥匙，再回到左边的门。' : state.key ? (state.exit.forward ? '→ 先取钥匙，再向右找对应颜色的门。' : '→ 先去右边找钥匙，再回到起点的门。') : '你可以失败很多次，只需要成功一次。';
    toast(state.level.intro || (index >= 36 && index < 48 ? (index === 40 ? '藤壶会伸嘴 · 回缩后再短跳' : index === 41 ? '土包不是台阶 · 等地虫钻回去' : '鱼不能踩，水不能站 · 先看水纹和跳线') : index === 0 && save.deaths === 0 ? '按住跳跃跳得更高 · 松手短跳' : index === 12 ? '普通动物可踩背 · 横碰失败 · 硬壳不可踩' : index === 18 ? '飞虫不能踩 · 先看蓄势与落点' : index === 21 ? '头上带刺的完全不能踩 · 普通软体可以' : index === 22 ? '火史莱姆不可踩 · 喷口熄火再通过' : state.level.ladders ? '↑↓ 攀爬，松手停住 · 空格 / W 跳离' : index === 25 ? '传送带会推你 · 起跳也带惯性' : '第 ' + (index + 1) + ' 关 · ' + levels[index].name), 2.3);
  }
  function restart(manual) {
    if (!started || state.mode === 'won') return;
    if (state.endless) { save.endlessBest = Math.max(save.endlessBest, state.endless.distance); persist(); }
    state = state.endless ? window.RageEndless.create(state.endless.seed) : core.create(state.index); particles = []; clearInput(); accumulator = 0; camera = 0; cameraY = coreCameraY(); $('death-callout').classList.add('hidden');
    petVisual = null;
    $('bottom-message').textContent = state.key || state.keys.length ? '→ 钥匙重置了，先沿标记找齐钥匙。' : '你可以失败很多次，只需要成功一次。';
    if (manual) toast(state.endless ? '同种子重来 · 机关顺序保留' : '再来，这次有经验了。', 1.5);
    updateHUD();
  }
  function toast(message, time) { $('toast').textContent = message; $('toast').classList.add('visible'); toastTime = time || 2; }
  function updateHUD() {
    $('level-badge').textContent = String(state.index + 1).padStart(2, '0');
    $('level-name').textContent = state.level.name; $('level-subtitle').textContent = state.level.subtitle;
    $('death-count').textContent = state.endless ? save.endlessDeaths : save.levelDeaths[state.index];
    $('best-time').textContent = save.best[state.index] ? '最佳 ' + save.best[state.index].toFixed(2) + ' 秒' : '今天也要保持冷静';
    var value = Math.round(state.progress * 100);
    $('progress-fill').style.width = value + '%'; $('progress-value').textContent = value + '%';
    $('objective-label').textContent = state.key ? (state.hasKey ? (state.exit.forward ? '→ 去开门' : '← 返回门') : '→ 找' + colorName(state.key.color) + '钥匙') : '前进';
    if (state.keys.length) $('objective-label').textContent = state.hasKey ? (state.exit.forward ? '→ 去开门' : '← 返回门') : '钥匙 ' + state.keys.filter(function (key) { return key.taken; }).length + '/' + state.keys.length;
    if (state.exit.needsSwitch) $('objective-label').textContent = state.signals[state.exit.needsSwitch] ? (state.signalTimers[state.exit.needsSwitch] ? '门剩 ' + state.signalTimers[state.exit.needsSwitch].toFixed(1) + 's →' : '出口已开 →') : state.level.sequence ? '顺序 ' + state.sequenceIndex + '/' + state.level.sequence.order.length : state.exit.switchLabel ? '先操作' + state.exit.switchLabel + ' →' : '先踩' + colorName(state.exit.switchColor || 'green') + '开关 →';
    if (state.exit.forbiddenSignal && state.signals[state.exit.forbiddenSignal]) $('objective-label').textContent = '先关闭 B 拉杆 →';
    if (state.exit.fake && state.exit.awake && state.exit.target < state.level.exit.x) $('objective-label').textContent = state.exit.targetY > state.level.exit.y ? '← 回低层开门' : '← 返回开门';
    if (state.endless) {
      var gap = Math.max(0, Math.floor((state.player.x - state.traps[0].x - 40) / 48));
      $('level-badge').textContent = '∞'; $('best-time').textContent = '最高 ' + Math.max(save.endlessBest, state.endless.distance) + ' 米';
      $('objective-label').textContent = '追兵 ' + gap + 'm'; $('progress-value').textContent = state.endless.distance + 'm';
      $('progress-fill').style.width = Math.max(0, Math.min(100, gap / 18 * 100)) + '%';
    }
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
    $('panel-actions').textContent = ''; $('chapter-nav').classList.add('hidden'); $('level-grid').classList.add('hidden'); $('result-stats').classList.add('hidden');
    $('panel').setAttribute('data-kind', type);
    var oldMedia = $('panel-media'); if (oldMedia) oldMedia.parentNode.removeChild(oldMedia);
    $('follow-status-text').classList.add('hidden'); $('follow-reminder').classList.add('hidden'); $('save-status').classList.toggle('hidden', type === 'follow');
    $('close-panel').classList.toggle('hidden', type === 'result'); $('panel').classList.remove('hidden');
    storageStatus(!saveFailed); updateHUD();
    setTimeout(function () { var first = $('panel').querySelector('button:not(.hidden):not(:disabled)'); if (first) first.focus(); }, 0);
  }
  function closePanel() {
    if (panelType === 'result') return;
    if (started && state.mode === 'won') { audio.unlock(); showWin(); return; }
    panelType = ''; $('panel').classList.add('hidden'); paused = !started; clearInput(); lastTime = 0; accumulator = 0;
    if (started) audio.unlock();
    updateHUD(); if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  function openPause() {
    if (!ready) return;
    if (!started) { openLevels(); return; }
    panel('pause', 'TAKE A BREATH', '缓一缓，别摔手机。', '机关会等你。深呼吸，然后再来一次。');
    if (state.endless) { save.endlessBest = Math.max(save.endlessBest, state.endless.distance); persist(); $('panel-description').textContent = '本局 ' + state.endless.distance + '米 · 最高' + save.endlessBest + '米 · 种子' + state.endless.seed + '。重来保留种子，换种子才改路线。'; }
    button('继续闯关 →', closePanel, true);
    button(state.endless ? '同种子重来' : '本关重来', function () { closePanel(); restart(true); });
    if (state.endless) button('换种子新一局', function () { startEndless(true); });
    button('选择关卡', openLevels);
    if (state.endless && (!lastOutcome || lastOutcome.result.cause === '主动暂停')) captureOutcome(false, '主动暂停');
    if (lastOutcome) button('晒最近战绩', openShare).id = 'pause-share-entry';
    button('震屏：' + (save.shake ? '开' : '关'), function () { save.shake = !save.shake; persist(); openPause(); });
    button('音效：' + (save.sound ? '开' : '关'), function () { save.sound = !save.sound; audio.configure(save.sound, save.music); persist(); openPause(); }).id = 'sound-toggle';
    button('背景音乐：' + (save.music ? '开' : '关'), function () { save.music = !save.music; audio.configure(save.sound, save.music); persist(); openPause(); }).id = 'music-toggle';
    button('同步云存档', function () { window.RageStorage.flush().then(function () { storageStatus(!saveFailed); }); });
    window.RageStorage.flush().then(function () { storageStatus(!saveFailed); });
    if (saveFailed) button('重试保存', persist);
  }
  function openLevels(pageIndex) {
    if (!ready) return;
    chapter = typeof pageIndex === 'number' ? pageIndex : Math.floor((state.endless ? save.lastLevel : state.index) / 6);
    chapter = Math.max(0, Math.min(Math.ceil(levels.length / 6) - 1, chapter));
    panel('levels', 'PICK YOUR BATTLE', '今天，栽在哪一关？', (levels.length >= 100 ? '百关已就位 · 已开放 ' : '百关计划 · 已开放 ') + levels.length + ' 关，通关解锁。');
    $('chapter-nav').classList.remove('hidden');
    $('chapter-name').textContent = (window.RagePageNames || [])[chapter] || '第 ' + (chapter + 1) + ' 页';
    $('chapter-range').textContent = String(chapter * 6 + 1).padStart(2, '0') + ' — ' + String(Math.min(levels.length, chapter * 6 + 6)).padStart(2, '0');
    $('previous-chapter').disabled = chapter === 0;
    $('next-chapter').disabled = chapter >= Math.ceil(levels.length / 6) - 1;
    var grid = $('level-grid'); grid.textContent = ''; grid.classList.remove('hidden');
    levels.forEach(function (level, index) {
      if (Math.floor(index / 6) !== chapter) return;
      var el = document.createElement('button'), cleared = save.completed.indexOf(index) !== -1;
      el.className = 'level-choice' + (cleared ? ' cleared' : '') + (index === state.index ? ' current' : '');
      el.disabled = index >= save.unlocked;
      var number = document.createElement('strong'), name = document.createElement('span');
      number.textContent = String(index + 1).padStart(2, '0') + (el.disabled ? ' ▪' : cleared ? ' ✓' : '');
      name.textContent = level.name; el.appendChild(number); el.appendChild(name);
      el.addEventListener('click', function () { start(index); }); grid.appendChild(el);
    });
    button(started ? '返回游戏' : '返回首页', closePanel);
    button('无尽追逃 →', openEndless).id = 'endless-entry';
  }
  function openEndless() {
    panel('endless', 'KEEP RUNNING', '无尽追逃', '随机旧机关，后方追兵。停留会被追上。死亡快重试同种子；换种子才换路线。最高 ' + save.endlessBest + '米。');
    button('开始新一局 →', function () { startEndless(true); }, true).id = 'endless-new';
    button('重跑上个种子', function () { startEndless(false); }).id = 'endless-replay';
    button('返回百关选关', openLevels);
  }
  function startEndless(newSeed) {
    if (!ready) return;
    if (state.endless) save.endlessBest = Math.max(save.endlessBest, state.endless.distance);
    var seed = newSeed ? ((Date.now() ^ Math.floor(Math.random() * 4294967295)) >>> 0) || 1 : save.endlessSeed;
    if (newSeed && seed === save.endlessSeed) seed = seed === 4294967295 ? 1 : seed + 1;
    save.endlessSeed = seed; state = window.RageEndless.create(seed); started = true; paused = false; panelType = ''; lastOutcome = null;
    audio.configure(save.sound, save.music); audio.unlock(); $('panel').classList.add('hidden'); $('intro').classList.add('hidden'); $('pause-button').disabled = false;
    particles = []; lastDeath = null; petVisual = null; flash = 0; shake = 0; camera = 0; accumulator = 0; lastTime = 0; clearInput(); $('death-callout').classList.add('hidden');
    persist(); updateHUD(); resize(); $('bottom-message').textContent = '向右前进 · 追兵会追上停着的人'; toast('同局重试不换路线 · 暂停可换种子', 2.5);
  }
  function openHint() {
    if (!ready) return;
    panel('hint', 'A LITTLE HINT', '只提示这一次。', state.level.hint);
    button('懂了，继续 →', closePanel, true);
  }
  function followMessage(info) {
    if (info.notice) return info.notice;
    if (info.pending) return '请在平台关注确认中完成操作，也可以取消后继续闯关。';
    if (info.capability === 'loading') return '正在确认关注入口是否可用…';
    if (info.capability === 'browser') return '请在B站内打开本工具，才能使用这个关注入口。';
    if (info.capability === 'old-client') return '当前版本暂不支持这个关注入口，升级B站后再试。';
    if (info.capability === 'unknown-version' || info.capability === 'missing-api') return '当前暂无法使用关注入口，可刷新状态或稍后再试。';
    if (info.querying) return '正在刷新关注状态…';
    if (info.status === 1) return '已关注，谢谢支持。新关卡，等你再来挑战。';
    if (info.status === 2) return '你就是作者本人，无需关注自己。';
    return info.status === 0 ? '未关注 · 点击下方按钮，打开平台关注确认。' : '暂时无法确认关注状态，可以刷新或直接关注。';
  }
  function renderFollow(info) {
    var label = save.petOwned ? '我的蜜蜂' : info.pending ? '处理中' : info.status === 1 || info.status === 2 ? '领取蜜蜂' : '关注领宠';
    $('follow-entry-label').textContent = label;
    $('follow-entry-label').classList.toggle('two-line', label.length === 4);
    $('follow-entry').setAttribute('aria-label', save.petOwned ? '我的陪伴小蜜蜂' : '关注作者，领取陪伴小蜜蜂');
    $('follow-entry').title = save.petOwned ? '管理陪伴小蜜蜂' : '关注作者可以领宠物，已关注也能领';
    $('follow-entry').classList.toggle('followed', info.status === 1 || info.status === 2);
    $('result-follow-entry').textContent = label;
    $('result-follow-entry').disabled = info.pending;
    $('follow-reminder-title').textContent = save.petOwned ? '小蜜蜂陪你，下一关见。' : '领只小蜜蜂，陪你闯关';
    $('follow-reminder-copy').textContent = save.petOwned ? '再栽也不孤单，后续新关卡见' : '关注作者即可领，已关注也能领';
    if (panelType !== 'follow') return;
    $('panel-title').textContent = save.petOwned ? '小蜜蜂，陪你再来。' : '关注作者，领小蜜蜂';
    $('panel-description').textContent = petSaveFailed ? '小蜜蜂已在本次游戏中领取，存档未成功，请点下方重试。' : save.petOwned ? '纯陪伴吉祥物，不挡机关、不改难度。关注作者，蹲后续更新。' : '关卡蜜蜂一半大小，只陪伴不助战。已关注也能领，每个存档一次。';
    $('follow-status-text').textContent = followMessage(info);
    var action = $('follow-action'), refresh = $('follow-refresh');
    if (action) {
      action.disabled = petSaving || info.pending || (!save.petOwned && info.capability !== 'ready');
      action.textContent = petSaving || info.pending ? '正在处理…' : petSaveFailed ? '重试保存领取' : save.petOwned ? (save.petEquipped ? '收起小蜜蜂' : '带上小蜜蜂') : info.status === 1 || info.status === 2 ? '领取陪伴小蜜蜂' : info.capability === 'browser' ? 'B站内可领取' : info.capability === 'old-client' ? 'B站内确认关注后领取' : info.capability === 'ready' ? '去主页关注' : '暂时不可用';
    }
    if (refresh) { refresh.disabled = info.pending || info.querying || info.capability === 'loading'; refresh.textContent = info.querying ? '刷新中…' : '刷新状态'; }
  }
  function openFollow() {
    if (!ready) return;
    panel('follow', 'SEE YOU NEXT LEVEL', '关注作者，蹲后续新关卡', '百关持续开发中，后续还有新动物、新机关和玩法。关注作者，方便回来继续挑战。');
    $('follow-status-text').classList.remove('hidden');
    var petImage = document.createElement('img'); petImage.id = 'panel-media'; petImage.className = 'pet-preview'; petImage.src = './assets/bee_rest.png'; petImage.alt = '陪伴小蜜蜂，纯吉祥物'; $('panel-description').parentNode.insertBefore(petImage, $('panel-description'));
    button('去主页关注', claimPet, true).id = 'follow-action';
    button('刷新状态', function () { follow.retry(); }).id = 'follow-refresh';
    renderFollow(follow.inspect()); follow.refresh();
  }
  async function claimPet() {
    if (petSaving) return;
    petSaving = true; renderFollow(follow.inspect());
    try {
      if (save.petOwned) {
        if (!petSaveFailed) save.petEquipped = !save.petEquipped;
      } else {
        var info = follow.inspect();
        if (info.status === 1 || info.status === 2) await follow.retry();
        else await follow.follow();
        if (!window.RageSocial.claim(follow.inspect(), save)) return;
        petVisual = null;
      }
      petSaveFailed = !(await persist()); if (!petSaveFailed) window.RageStorage.flush();
    } finally { petSaving = false; renderFollow(follow.inspect()); }
  }
  function captureOutcome(won, cause) {
    var scene = document.createElement('canvas'); scene.width = Math.min(640, canvas.width); scene.height = Math.max(1, Math.round(canvas.height * scene.width / canvas.width));
    scene.getContext('2d').drawImage(canvas, 0, 0, scene.width, scene.height);
    lastOutcome = { result: { won: won, level: state.index + 1, name: state.level.name, time: state.time, deaths: state.endless ? save.endlessDeaths : save.levelDeaths[state.index], cause: cause || '', endless: !!state.endless, distance: state.endless ? state.endless.distance : 0, seed: state.endless ? state.endless.seed : 0 }, scene: scene, pet: save.petOwned && save.petEquipped };
  }
  function openShare() {
    if (!lastOutcome || !paused) return;
    var outcome = lastOutcome, image = window.RageSocial.card(outcome.result, outcome.scene, outcome.pet ? images.bee_rest : null);
    var ticket = ++shareSequence;
    panel('share', 'ONE MORE TRY', outcome.result.endless ? '晒无尽战绩。' : outcome.result.won ? '赢了，晒一下。' : '栽了，也能晒。', '可保存战绩图，或在B站App分享游戏链接。');
    var preview = document.createElement('img'); preview.id = 'panel-media'; preview.className = 'share-preview'; preview.src = image; preview.alt = (outcome.result.endless ? '无尽' + outcome.result.distance + '米' : '第' + outcome.result.level + '关') + (outcome.result.won ? '通关' : '失败') + '战绩图'; $('panel-description').parentNode.insertBefore(preview, $('panel-description'));
    var send = button(window.RageSocial.available() ? '分享游戏链接' : 'B站App内可分享', async function () {
      send.disabled = true; send.textContent = '正在打开…';
      var result = await window.RageSocial.post(outcome.result, image);
      if (panelType !== 'share' || ticket !== shareSequence) return;
      send.disabled = !window.RageSocial.available(); send.textContent = '分享游戏链接';
      $('panel-description').textContent = result.kind === 'returned' ? '已返回游戏；分享是否发送以B站分享面板为准。' : result.kind === 'cancelled' ? '已取消，战绩还在，随时可以再分享。' : result.kind === 'busy' ? '先完成刚才打开的发布页。' : '暂时没有打开发布页，请稍后重试。';
    }, true); send.id = 'share-action'; send.disabled = !window.RageSocial.available();
    button('保存战绩图', async function () { var result = await window.RageSocial.saveImage(image); if (panelType === 'share') $('panel-description').textContent = result.message; }).id = 'save-card-action';
    button(outcome.result.won ? '返回通关页' : '继续闯关', closePanel);
  }
  function chooseScreen(mode, begin) {
    if (!ready) return;
    window.RageViewport.requestMode(mode).then(function () { resize(); });
    save.screenMode = mode; clearInput(); lastTime = 0; accumulator = 0; persist(); resize();
    if (begin) start(save.lastLevel);
    else if (started && state.mode !== 'won') { openPause(); $('panel-description').textContent = '画面方向已切换，当前位置和关卡进度保留。准备好后继续。'; }
    else closePanel();
    if (started) toast(layout.angle === 90 ? '请将手机向左横过来 · 顶部↕可切回竖屏' : layout.angle === -90 ? '请将手机竖起来 · 顶部↔可切横屏' : layout.wide ? '横屏模式 · 左右视野已展开' : '竖屏模式 · 视野较少，也能完整闯关', 3);
  }
  function openScreenPanel() {
    if (!ready) return;
    panel('screen', 'PLAY YOUR WAY', '横着看远点，竖着也能玩。', '角色大小不变。横屏展开左右视野，竖屏看到的场景更少；切换保留当前进度。');
    button('横屏游玩 →', function () { chooseScreen('landscape', false); }, true);
    button('竖屏游玩', function () { chooseScreen('portrait', false); });
    button('跟随屏幕方向', function () { chooseScreen('auto', false); });
  }
  function showWin() {
    var index = state.index;
    if (save.completed.indexOf(index) === -1) save.completed.push(index);
    save.unlocked = Math.max(save.unlocked, Math.min(levels.length, index + 2));
    if (!save.best[index] || state.time < save.best[index]) save.best[index] = state.time;
    var final = index === levels.length - 1;
    save.lastLevel = final ? index : index + 1; persist(); window.RageStorage.flush();
    panel('result', final ? 'YOU ACTUALLY DID IT' : 'WELL PLAYED, AGAIN?', final ? (levels.length >= 100 ? '百关通关。这次算你赢！' : '本版通关，百关待续。') : index === 5 ? '入门结束。认真了。' : index === 11 ? '动物园，开门了。' : index === 17 ? '天空区，也不友善。' : index === 23 ? '下一站，物流园。' : index === 35 ? '水边，请勿散步。' : '这次，门是真的。', final ? levels.length + (levels.length >= 100 ? ' 关全过。没有庆祝陷阱了，恭喜真正到达终点！' : ' 关全过。百关蓝图已定，后续还有更多小动物和道具。') : index === 5 ? '接下来：更矮的天花板、限时地板，还有回头路。' : index === 11 ? '下一批的小动物都很可爱。至于友不友善，试了才知道。' : index === 17 ? '接下来是蜜蜂、苍蝇和会飞的瓢虫。记得先看它们的动作。' : index === 23 ? '弹簧、传送带、梯子和木桥。请保管好你的落点。' : index === 35 ? '蓝鱼、黄鱼、紫鱼，还有藤壶和地虫。记住，水面不是地板。' : '先高兴两秒，下一关已经准备了新的惊喜。');
    $('bottom-message').textContent = final ? '这一次，你真的赢了。' : '这一关你赢了。下一关见。';
    var stats = $('result-stats'); stats.textContent = ''; stats.classList.remove('hidden');
    [[state.time.toFixed(2) + 's', '本次用时'], [save.levelDeaths[index] + ' 次', '本关栽跟头'], [save.deaths + ' 次', '累计失败']].forEach(function (item) {
      var div = document.createElement('div'), strong = document.createElement('strong'), span = document.createElement('span');
      strong.textContent = item[0]; span.textContent = item[1]; div.appendChild(strong); div.appendChild(span); stats.appendChild(div);
    });
    $('follow-reminder').classList.remove('hidden'); renderFollow(follow.inspect());
    button(final ? '无尽追逃 →' : '下一关，我不信了 →', function () { if (final) openEndless(); else start(index + 1); }, true);
    button('选择关卡', openLevels); updateHUD();
    button('晒通关战绩', openShare).id = 'result-share-entry';
  }
  function trapFocus(e) {
    var all = Array.prototype.filter.call($('panel').querySelectorAll('button:not(:disabled)'), function (b) { return b.offsetWidth > 0; });
    if (!all.length) return;
    if (e.shiftKey && document.activeElement === all[0]) { e.preventDefault(); all[all.length - 1].focus(); }
    else if (!e.shiftKey && document.activeElement === all[all.length - 1]) { e.preventDefault(); all[0].focus(); }
  }
  $('start-button').addEventListener('click', function () { chooseScreen('landscape', true); });
  $('portrait-start').addEventListener('click', function () { chooseScreen('portrait', true); });
  $('screen-button').addEventListener('click', openScreenPanel);
  $('follow-entry').addEventListener('click', openFollow);
  $('result-follow-entry').addEventListener('click', openFollow);
  $('pause-button').addEventListener('click', function () { if (panelType && panelType !== 'result') closePanel(); else if (state.mode !== 'won') openPause(); });
  $('level-button').addEventListener('click', openLevels); $('close-panel').addEventListener('click', closePanel);
  $('previous-chapter').addEventListener('click', function () { openLevels(chapter - 1); });
  $('next-chapter').addEventListener('click', function () { openLevels(chapter + 1); });
  $('hint-button').addEventListener('click', openHint); $('restart-button').addEventListener('click', function () { if (started) { if (state.mode === 'won') start(state.index); else { if (panelType) closePanel(); restart(true); } } });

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
      if (event.type === 'death') {
        save.deaths++; if (state.endless) { save.endlessDeaths++; save.endlessBest = Math.max(save.endlessBest, state.endless.distance); } else save.levelDeaths[state.index]++; persist(); clearInput();
        captureOutcome(false, event.cause);
        lastDeath = { x: event.x + 13, y: Math.min(core.floorY - 7, event.y + 18) };
        emit(event.x + 13, event.y + 20, '#f57952', 16); flash = .18; shake = .22;
        $('death-attempt').textContent = '第 ' + (state.endless ? save.endlessDeaths : save.levelDeaths[state.index]) + ' 次，再来。'; $('death-callout').classList.remove('hidden');
        $('bottom-message').textContent = event.cause + '。再试一次。'; toast(event.cause + ' · 立即重试：跳跃 / 自动重来', 2.4); updateHUD();
      } else if (event.type === 'fake') { toast(state.exit.target < state.level.exit.x ? '终点跑回身后了！留好返跳落点。' : '等等，终点怎么跑了？！', 2.6); emit(event.x + 24, event.y !== undefined ? event.y : core.floorY, '#f8d874', 12); }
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
      else if (event.type === 'win') { captureOutcome(true); emit(state.player.x, state.player.y, '#ffbf50', 25); showWin(); }
    }
  }
  function rounded(x, y, w, h, radius) {
    var r = Math.min(radius, w / 2, h / 2);
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function sprite(name, x, y, w, h) { if (images[name]) ctx.drawImage(images[name], x, y, w, h === undefined ? w : h); }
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
        if (t.phase === 'gone') return;
        ctx.save();
        if (t.phase === 'warning' && !reduced) ctx.translate(0, Math.sin(state.time * 65) * 2);
        for (var plank = 0; plank < t.w; plank += 48) sprite('bridge_logs', t.x + plank, t.y, Math.min(48, t.w - plank), 48);
        if (t.phase === 'warning') { ctx.fillStyle = '#ed8b51'; ctx.fillRect(t.x + 3, t.y + 21, (t.w - 6) * Math.max(0, 1 - t.timer / t.delay), 3); }
        ctx.restore();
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
        else if (t.type === 'spikes' || t.phase === 'active') { for (var x = 0; x < t.w; x += 48) sprite('spikes', t.x + x, t.y - 48, 48); }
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
        if (t.phase === 'warning') label(t.style === 'weight' ? '落锤 !' : '!', t.x + t.w / 2, impactY - 25);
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
    if (enemy.kind === 'mouse') return !enemy.alive || reduced ? 'mouse_rest' : 'mouse_walk_' + walk;
    if (enemy.kind === 'snail') return enemy.phase === 'shell' ? 'snail_shell' : reduced ? 'snail_rest' : 'snail_walk_' + walk;
    return !enemy.alive || enemy.phase === 'crouch' ? 'frog_rest' : enemy.phase === 'jump' ? 'frog_jump' : 'frog_idle';
  }
  function render(dt) {
    ctx.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0); background();
    ctx.save();
    var shakeX = save.shake && !reduced && shake > 0 ? Math.sin(shake * 100) * shake * 16 : 0;
    ctx.translate(-camera + shakeX, -cameraY);
    if (state.endless) {
      var rear = state.traps[0].x + 40;
      ctx.fillStyle = 'rgba(155,72,62,.22)'; ctx.fillRect(camera, cameraY, Math.max(0, rear - camera), viewH);
      ctx.strokeStyle = '#c8563b'; ctx.lineWidth = 3; ctx.setLineDash([9, 6]); ctx.beginPath(); ctx.moveTo(rear, cameraY); ctx.lineTo(rear, cameraY + viewH); ctx.stroke(); ctx.setLineDash([]);
      if (rear > camera - 64) label('追兵 · 不能越过', Math.max(camera + 85, rear - 55), core.floorY - 150);
    }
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
        ctx.beginPath(); ctx.moveTo(enemy.targetX + enemy.w / 2 - 12, core.floorY - 5); ctx.lineTo(enemy.targetX + enemy.w / 2 + 12, core.floorY - 5); ctx.stroke(); ctx.setLineDash([]);
      }
      ctx.save();
      if (aquatic || buried) { ctx.beginPath(); ctx.rect(camera - 100, -2000, viewW + 200, 2000 + enemy.homeY); ctx.clip(); }
      ctx.translate(enemy.x + enemy.w / 2, enemy.y + enemy.h); ctx.scale(-enemy.direction, 1);
      if (!enemy.alive) ctx.scale(1, 0.45);
      if (enemy.kind === 'barnacle') sprite(name, -26, -enemy.h - 10, 52, enemy.h + 10);
      else sprite(name, -CREATURE_SPRITE_SIZE / 2, -CREATURE_SPRITE_SIZE, CREATURE_SPRITE_SIZE); ctx.restore();
      if (enemy.phase === 'crouch' || enemy.phase === 'warning' || enemy.phase === 'wings') warningMark(enemy.x + enemy.w / 2, enemy.y - 25);
      if (enemy.kind === 'snail' && enemy.phase === 'shell' && !state.switches.some(function (button) { return button.mode === 'shell' && button.pressed && state.enemies[button.enemyIndex] === enemy; })) label('硬壳', enemy.x + enemy.w / 2, enemy.y - 26);
    });
    state.level.signs.forEach(function (sign) {
      if (sign.x < camera - 200 || sign.x > camera + viewW + 200) return;
      var signY = sign.y !== undefined ? sign.y : core.floorY;
      sprite('sign_right', sign.x, signY - 48, 48); label(sign.text, sign.x + 24, signY - 82);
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
    sprite(locked ? 'door_closed' : 'door_open', e.x, exitY - 48, 48); sprite(locked ? 'door_closed_top' : 'door_open_top', e.x, exitY - 96, 48);
    if (locked && e.requiredKeys) e.requiredKeys.forEach(function (color, index) { ctx.globalAlpha = core.ownsKey(state, color) ? .38 : 1; sprite('lock_' + color, e.x + 3 + (index % 2) * 22, exitY - 52 - Math.floor(index / 2) * 22, 22); ctx.globalAlpha = 1; });
    else if (locked) sprite('lock_' + (e.color || 'yellow'), e.x + 11, exitY - 48, 28);
    sprite(Math.floor(state.time * 5) % 2 ? 'flag_yellow_a' : 'flag_yellow_b', e.x + 53, exitY - 60, 60);
    var doorTimer = e.needsSwitch && state.signalTimers[e.needsSwitch];
    label(switchLocked ? (e.switchLabel ? '先操作' + e.switchLabel : '先踩' + colorName(e.switchColor || 'green') + '开关') : locked ? (e.requiredKeys ? e.requiredKeys.map(colorName).join('+') : colorName(e.color)) + '钥匙' : doorTimer ? '关门倒数 ' + doorTimer.toFixed(1) + 's' : e.second && e.awake && !e.secondAwake ? '还没到最后一站' : e.awake ? '这次是真的' : '终点', e.x + 24, exitY - 115);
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
    if (save.petOwned && save.petEquipped) {
      var targetPetX = p.x + p.w / 2 - p.facing * 38, targetPetY = p.y + p.h - 24;
      if (!petVisual) petVisual = { x: targetPetX, y: targetPetY };
      if (!paused) { petVisual.x += (targetPetX - petVisual.x) * Math.min(1, dt * 11); petVisual.y += (targetPetY - petVisual.y) * Math.min(1, dt * 14); }
      ctx.save(); ctx.translate(petVisual.x, petVisual.y); ctx.scale(-p.facing, 1);
      sprite(reduced ? 'bee_rest' : Math.floor(state.time * 7) % 2 ? 'bee_a' : 'bee_b', -PET_SPRITE_SIZE / 2, -PET_SPRITE_SIZE + (reduced ? 0 : Math.sin(state.time * 7) * 3), PET_SPRITE_SIZE); ctx.restore();
    }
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
        if (state.endless) window.RageEndless.update(state, input, core.physics.step); else core.update(state, input, core.physics.step); input.jumpPressed = false; input.jumpReleased = false;
        events(); accumulator -= core.physics.step; steps++;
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
    $('start-button').disabled = true; $('portrait-start').disabled = true; $('screen-button').disabled = true; $('level-button').disabled = true; $('pause-button').disabled = true; $('follow-entry').disabled = true;
    try {
      var loaded = await Promise.all([loadImages(), window.RageStorage.init(storageStatus), window.RageViewport.refreshNative()]);
      save = loaded[1]; audio.configure(save.sound, save.music); state = core.create(save.lastLevel); ready = true;
      $('start-button').textContent = save.deaths || save.completed.length ? '横屏继续 →' : '横屏开始 →';
      $('continue-label').textContent = save.deaths || save.completed.length ? '已解锁 ' + save.unlocked + '/' + levels.length + (levels.length >= 100 ? ' 关 · 百关已就位' : ' 关 · 百关计划进行中') : '百关计划 · 本版 ' + levels.length + ' 关 · 无限重试';
      $('start-button').disabled = false; $('portrait-start').disabled = false; $('screen-button').disabled = false; $('level-button').disabled = false;
      $('follow-entry').disabled = false; updateHUD(); resize(); follow.init(renderFollow);
    } catch (error) {
      $('start-button').textContent = '素材缺失，请检查 assets 文件夹'; $('continue-label').textContent = error.message;
    }
  }
  window.RageGame = { inspect: function () { return { ready: ready, started: started, paused: paused, mode: state.mode, panel: panelType, index: state.index, endless: state.endless ? { seed: state.endless.seed, distance: state.endless.distance, gap: state.player.x - state.traps[0].x - 40, segments: state.endless.segments.map(function (segment) { return Object.assign({}, segment); }), counts: { traps: state.traps.length, enemies: state.enemies.length, floors: state.level.floors.length, coins: state.coins.length } } : null, exit: { x: state.exit.x, y: state.exit.y === undefined ? core.floorY : state.exit.y, fake: !!state.exit.fake, awake: !!state.exit.awake, secondAwake: !!state.exit.secondAwake, target: state.exit.target, targetY: state.exit.targetY, timer: state.signalTimers[state.exit.needsSwitch] || 0 }, player: Object.assign({}, state.player), input: Object.assign({}, input), time: state.time, viewW: viewW, viewH: viewH, scale: scale, viewport: window.RageViewport.inspect(), switches: state.switches.map(function (button) { return { group: button.group, mode: button.mode, pressed: button.pressed }; }), signals: Object.assign({}, state.signals), signalTimers: Object.assign({}, state.signalTimers), sequenceIndex: state.sequenceIndex, keyring: Object.assign({}, state.keyring), keys: state.keys.map(function (key) { return { color: key.color, taken: !!key.taken }; }), blocks: state.blocks.map(function (block) { return { kind: block.kind, broken: block.broken, used: block.used }; }), movers: state.movers.map(function (mover) { return { x: mover.x, y: mover.y, w: mover.w, active: core.surfaceActive(state, mover), railX: mover.railX, routeTarget: mover.routeTarget }; }), heavy: state.traps.filter(function (trap) { return trap.type === 'drop' && trap.style === 'weight'; }).map(function (trap) { return { x: trap.x, y: trap.y, bottom: trap.y + trap.h, phase: trap.phase }; }), enemies: state.enemies.map(function (enemy) { return { kind: enemy.kind, phase: enemy.phase, alive: enemy.alive, x: enemy.x, y: enemy.y, ridingMover: enemy.ridingMover, timer: enemy.timer }; }), hazards: state.traps.filter(function (trap) { return trap.type === 'bomb' || trap.type === 'fireball' || trap.type === 'swing' || trap.type === 'saw' || trap.type === 'chase'; }).map(function (trap) { return { type: trap.type, phase: trap.phase, x: trap.x, y: trap.y, timer: trap.timer, gateOpen: core.enemyGateOpen(state, trap) }; }), hasKey: state.hasKey, progress: state.progress, camera: camera, cameraY: cameraY }; } };
  resize(); raf = requestAnimationFrame(frame); boot();
}());
