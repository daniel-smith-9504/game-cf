(() => {
  'use strict';

  const byId = (id) => document.getElementById(id);
  const display = window.multiplierDisplay;
  const canvas = byId('world');
  const ctx = canvas.getContext('2d');
  const width = canvas.width;
  const height = canvas.height;
  const waterline = 586;
  const gravity = 365;
  const fixedStep = 1 / 120;
  const maxEnergy = 6;
  const shieldPoints = 18;
  const pullLimit = 112;
  const pullMinimum = 14;
  const MAX_FLIERS = 1200;
  const MAX_GATE_FLOCK = 950;
  const { birds: ammo, levels } = window.birdCampaign;
  const spriteByBird = new Map(Object.entries(ammo).map(([key, bird]) => [bird, key]));
  const { BlockField, materials, buildGarrison } = window.blockPhysics;
  const aim = { angle: 25, power: 78 };
  const gateStyles = {
    stone: { color:'#ffe098', rgb:'255,181,68', material:'石块' },
    ice: { color:'#a3edff', rgb:'60,184,226', material:'冰块' },
    wood: { color:'#e8fca0', rgb:'134,178,52', material:'木板' }
  };
  let levelIndex = 0;
  let level = levels[0];
  let gates, hills, field;
  let pigs = [];
  const skillBursts = new Map();
  let skillUsed, skillAvailable;
  let loadRequest = 0;
  const completedLevels = loadProgress();

  const archive = window.gameAssets;
  const sceneNames = [
    '浅蓝原野', '阳光草地', '橙色荒原', '云层山丘', '金色沙丘', '高树旷野', '夜色城市', '雪地',
    '砂岩峡谷', '岩洞', '糖果云海', '糖果夕照', '蔚蓝群岛', '暮色丛林', '紫色峭壁', '浅蓝工地'
  ];
  const mainBackground = [2, 2, 2, 2, 2, 1, 1, 2, 1, 2, 1, 1, 1, 1, 1, 2];
  const commonArt = {
    atlasOne: 'atlas-1.png', atlasTwo: 'atlas-2.png',
    wood: 'Blocks/Wood/BLOCK_WOOD_1_4.png', ice: 'Blocks/Glass/BLOCK_LIGHT_1_3.png',
    stone: 'Blocks/Stone/BLOCK_ROCK_1_2.png', roof: 'Blocks/Wood/BLOCK_WOOD_TRIANGLE_L_1.png',
    woodCracked: 'Blocks/Wood/BLOCK_WOOD_3_4.png', iceCracked: 'Blocks/Glass/BLOCK_LIGHT_3_3.png',
    stoneCracked: 'Blocks/Stone/BLOCK_ROCK_3_2.png', tnt: 'Blocks/Other/BLOCK_EXTRA_TNT.png',
    beam: 'Blocks/Wood/BLOCK_WOOD_1_5.png', flagBlue: 'Blocks/Other/BLOCK_EXTRA_FLAG_01.png',
    king: 'Pigs/King/PIGLETTE_KING_01.png', kingBlink: 'Pigs/King/PIGLETTE_KING_01_BLINK.png',
    kingHurt: 'Pigs/King/PIGLETTE_KING_02.png', guardPig: 'Pigs/Helmet/PIGLETTE_HELMET_01.png',
    pigShot: 'Pigs/Small/PIGLETTE_SMALL_01.png', mediumPig: 'Pigs/Medium/PIGLETTE_MEDIUM_01.png',
    stoneRoof: 'Blocks/Stone/BLOCK_ROCK_TRIANGLE_L_1.png', iceRoof: 'Blocks/Glass/BLOCK_LIGHT_TRIANGLE_L_1.png'
  };
  const sprites = {
    standard: [642,155,90,98], blue: [3,539,28,29], drill: [735,754,56,47], heavy: [721,446,57,82],
    white: [419,373,71,72], green: [845,547,86,54], orange: [652,448,65,79],
    giant: [822,257,90,94], egg: [667,819,47,58],
    slingLeft: [1,1,40,199], slingRight: [833,1,42,126], smoke: [840,443,89,85], flash: [670,352,95,93],
    pillar: [0,0,86,193], platform: [598,354,221,71], arch: [728,275,269,77]
  };
  const art = {};
  const craters = [];
  let scene, sceneRequest = 0;

  function layer() {
    const surface = document.createElement('canvas');
    surface.width = width;
    surface.height = height;
    return surface.getContext('2d', { willReadFrequently: true });
  }

  const sky = layer();
  const skyEdge = document.createElement('canvas');
  skyEdge.className = 'sky-edge';
  skyEdge.setAttribute('aria-hidden', 'true');
  skyEdge.width = width;
  skyEdge.height = 1;
  const skyEdgeContext = skyEdge.getContext('2d');
  canvas.before(skyEdge);
  const ground = layer();
  const mask = layer();
  const solid = new Uint8Array(width * height);
  const launchButton = byId('launch');
  const angleInput = byId('angle');
  const powerInput = byId('power');
  const phaseLabel = byId('phase');
  const hint = byId('hint');
  const multiplier = byId('multiplier');
  const result = byId('result');
  const sceneDialog = byId('sceneDialog');
  const sceneSelect = byId('sceneSelect');
  const sceneStatus = byId('sceneStatus');
  const options = [];
  const levelSelect = byId('levelSelect');
  const energyCells = [...byId('energyCells').children];
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let player, enemy, phase, round, balls, sparks, bursts, guide, gateGlow;
  let shotAge, phaseClock, noticeTime, drag, selected;
  let pendingLaunch;
  const sound = window.multiplierSound?.create();
  const scoring = window.multiplierScore?.create(levels);
  const birdAccess = window.multiplierBirdAccess?.create(updateBirdAccess);

  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const hexAlpha = (hex, opacity) => hex + Math.round(clamp(opacity, 0, 1) * 255).toString(16).padStart(2, '0');

  function circle(context, x, y, radius, color) {
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
    context.fillStyle = color;
    context.fill();
  }

  function assetUrl(path) {
    return 'assets/' + path.split('/').map(encodeURIComponent).join('/');
  }

  function loadImage(path) {
    return new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error(path));
      image.src = assetUrl(path);
    });
  }

  async function readScene(id) {
    const layers = archive.themes[id];
    const background = layers.Background;
    const preferred = mainBackground[id - 1];
    const base = background.find((entry) => entry.path.endsWith('_BG_' + preferred + '.png')) ?? background[0];
    const extra = background.find((entry) => entry !== base && entry.path.endsWith('_BG_2.png') && Number(id) !== 15);
    const foreground = layers.Foreground[0];
    const groundTexture = layers.Ground?.[0] ?? archive.themes[1].Ground[0];
    const midground = (layers.Midground ?? []).filter((entry) => {
      const [left, top, right, bottom] = entry.bounds;
      return right - left > 300 && bottom - top > 40;
    });
    const entries = [base, extra, groundTexture, foreground, ...midground];
    const [baseArt, extraArt, groundArt, foregroundArt, ...midArt] = await Promise.all(entries.map(async (entry) => {
      if (!entry) return null;
      return { image: await loadImage(entry.path), bounds: entry.bounds };
    }));
    return { baseArt, extraArt, groundArt, foregroundArt, midArt };
  }

  // 战场素材按场景缓存；素材缺失时退回默认战场，避免因为背景图 404 而卡住关卡切换。
  const sceneCache = new Map();
  const fallbackScene = 2;

  function sceneJob(id) {
    if (!sceneCache.has(id)) {
      sceneCache.set(id, readScene(id).then(
        (art) => ({ art, fallback: false }),
        async (error) => {
          if (id === fallbackScene) throw error;
          console.warn(`战场 ${id} 的素材缺失，改用默认战场。`, error);
          const spare = await sceneJob(fallbackScene);
          return { art: spare.art, fallback: true };
        }
      ));
    }
    return sceneCache.get(id);
  }

  function loadScene(id) {
    return sceneJob(Number(id) || fallbackScene);
  }

  function drawLayer(context, piece, x, y, w, h) {
    const [left, top, right, bottom] = piece.bounds;
    context.drawImage(piece.image, left, top, right - left, bottom - top, x, y, w, h);
  }

  function paintSky() {
    sky.clearRect(0, 0, width, height);
    sky.fillStyle = '#aad4dc';
    sky.fillRect(0, 0, width, height);
    drawLayer(sky, scene.baseArt, 0, 0, width, height);
    if (scene.extraArt) {
      const [left, top, right, bottom] = scene.extraArt.bounds;
      const h = Math.min(375, width * (bottom - top) / (right - left));
      drawLayer(sky, scene.extraArt, 0, 520 - h, width, h);
    }
    scene.midArt.forEach((piece, i) => {
      const [left, top, right, bottom] = piece.bounds;
      const heightOnScreen = Math.min(205, width * (bottom - top) / Math.max(1340, right - left));
      const baseline = 506 + i * 42;
      drawLayer(sky, piece, 0, baseline - heightOnScreen, width, heightOnScreen);
    });
    skyEdgeContext.drawImage(sky.canvas, 0, 0, width, 1, 0, 0, width, 1);
  }

  function layout() {
    gates = level.gates.map(([x, y, count, tile, wall, h, type], index) => ({
      ...gateStyles[tile], x, y, baseY: y, count, tile, wall, h, w: Math.max(52, 70 - index * 2),
      type, name: '×' + count + ' 门'
    }));
    field = new BlockField(gates, level.props);
    const [left,right] = level.ridges;
    hills = [
      'M -10 559 C 55 545 99 552 151 545 C 225 537 262 506 315 489 C 369 470 399 ' + (left - 5) + ' 449 ' + left + ' C 492 ' + (left + 2) + ' 505 487 519 640 L -10 640 Z',
      'M 601 640 C 615 482 634 ' + (right + 5) + ' 674 ' + right + ' C 726 ' + (right - 7) + ' 751 461 810 487 C 863 508 898 539 970 545 C 1025 553 1071 542 1130 559 L 1130 640 Z'
    ].map((path) => new Path2D(path));
  }

  function paintGround() {
    ground.clearRect(0, 0, width, height);
    const pattern = ground.createPattern(scene.groundArt.image, 'repeat');
    pattern.setTransform(new DOMMatrix().scale(.34));
    for (const hill of hills) {
      ground.fillStyle = '#455249';
      ground.fill(hill);
      ground.fillStyle = pattern;
      ground.fill(hill);
      ground.save();
      ground.clip(hill);
      ground.lineWidth = 8;
      ground.strokeStyle = '#ebedb98c';
      ground.stroke(hill);
      ground.restore();
    }
    for (const crater of craters) drawCrater(...crater);
  }

  function buildTerrain() {
    craters.length = 0;
    paintGround();
    // Keep the collision mask independent of the image files and their transparent pixels.
    mask.clearRect(0, 0, width, height);
    mask.fillStyle = '#fff';
    for (const hill of hills) mask.fill(hill);
    const pixels = mask.getImageData(0, 0, width, height).data;
    for (let i = 0; i < solid.length; i++) solid[i] = pixels[i * 4 + 3] > 170;
  }

  function isSolid(x, y) {
    return x >= 0 && x < width && y >= 0 && y < height && solid[Math.floor(y) * width + Math.floor(x)] !== 0;
  }

  function obstacleName(x, y) {
    const kind = field.hitAt(x, y)?.type;
    return kind === 'tnt' ? '炸药箱' : gateStyles[kind]?.material ?? '山体';
  }

  function drawCrater(x, y, radius) {
    ground.save();
    ground.globalCompositeOperation = 'source-atop';
    circle(ground, x, y, radius + 3, '#688c96');
    ground.globalCompositeOperation = 'destination-out';
    circle(ground, x, y, radius, '#000');
    ground.restore();
  }

  function carve(x, y, radius) {
    craters.push([x, y, radius]);
    drawCrater(x, y, radius);
    const minX = Math.max(0, Math.floor(x - radius));
    const maxX = Math.min(width - 1, Math.ceil(x + radius));
    const minY = Math.max(0, Math.floor(y - radius));
    const maxY = Math.min(height - 1, Math.ceil(y + radius));
    for (let py = minY; py <= maxY; py++) {
      const dy = py + .5 - y;
      for (let px = minX; px <= maxX; px++) {
        const dx = px + .5 - x;
        if (dx * dx + dy * dy < radius * radius) solid[py * width + px] = 0;
      }
    }
  }

  function fortress(x, direction, color, hp) {
    return { x, base: 500, direction, color, hp, maxHp: hp, energy: 3, shield: 0, volleyHits: 0, fall: 0, flash: 0, broken: false };
  }

  function setPhase(next) {
    phase = next;
    if (phase === 'aim' && !canUse(selected)) selected = 'standard';
    if (phase !== 'aim' && drag) {
      drag = null;
      canvas.style.cursor = '';
    }
    phaseLabel.textContent = { aim: '我方瞄准', player: '我方弹幕', enemyWait: '对方瞄准', enemy: '对方弹幕', ending: '结算中', over: '战斗结束' }[phase];
    byId('round').textContent = `${round}/${level.turns} 回合`;
    updateControls();
    if (phase === 'aim') updateGuide();
  }

  function overloadGate() {
    return gates[round % gates.length];
  }

  function gateCount(gate) {
    return gate === overloadGate() ? Math.floor(gate.count * 1.5) : gate.count;
  }

  function loadProgress() {
    try {
      const saved = JSON.parse(localStorage.getItem('multiplier-campaign-v1') ?? '[]');
      return new Set(Array.isArray(saved) ? saved.filter((number) => Number.isInteger(number) && number >= 0 && number < levels.length) : []);
    } catch {
      return new Set();
    }
  }

  function levelLabel(item, index) {
    return `${index + 1}. ${item.name}${completedLevels.has(index) ? ' · 已过' : ''}`;
  }

  function recordWin() {
    completedLevels.add(levelIndex);
    levelSelect.options[levelIndex].textContent = levelLabel(level, levelIndex);
    try { localStorage.setItem('multiplier-campaign-v1', JSON.stringify([...completedLevels])); } catch { /* Play still works when the browser blocks local storage. */ }
  }

  function canUse(key) {
    return !birdAccess || birdAccess.allowed(key);
  }

  function updateBirdAccess() {
    if (phase !== 'aim') return;
    if (!pendingLaunch && !canUse(selected)) {
      cancelPull();
      selected = 'standard';
      updateGuide();
    }
    updateControls();
  }

  function updateControls() {
    const ready = phase === 'aim';
    const guarding = selected === 'guard';
    const aiming = ready && !pendingLaunch;
    launchButton.disabled = !aiming;
    launchButton.classList.toggle('charge', guarding && ready);
    launchButton.classList.remove('skill');
    skillAvailable = false;
    launchButton.textContent = pendingLaunch ? '核验鸟种…' : ready ? (guarding ? '架盾蓄能' : '发射') : phase === 'over' ? '已结束' : '交战中';
    angleInput.disabled = powerInput.disabled = !aiming || guarding;
    for (const option of options) {
      const key = option.dataset.ammo;
      const locked = !canUse(key);
      option.toggleAttribute('data-locked', locked);
      option.lastElementChild.textContent = locked ? '解锁' : option.dataset.costLabel;
      option.disabled = !aiming || (!locked && ammo[key].cost > player.energy);
      option.setAttribute('aria-pressed', String(key === selected));
    }
    byId('ammoInfo').textContent = ammo[selected].description;
    byId('energyValue').value = `${player.energy} / ${maxEnergy}`;
    byId('enemyEnergy').textContent = `对方能量 ${enemy.energy}`;
    energyCells.forEach((cell, index) => cell.classList.toggle('lit', index < player.energy));
    const activeGate = overloadGate();
    byId('overload').textContent = `过载 ×${activeGate.count} → ×${gateCount(activeGate)}`;
  }

  function updateHealth() {
    for (const [key, castle] of [['player', player], ['enemy', enemy]]) {
      const hp = Math.ceil(castle.hp);
      const shield = Math.ceil(castle.shield);
      byId(`${key}Health`).textContent = shield > 0 ? `${hp} +${shield}` : hp;
      byId(`${key}Health`).setAttribute('aria-label', shield > 0 ? `生命 ${hp}，护盾 ${shield}` : `生命 ${hp}`);
      byId(`${key}Life`).classList.toggle('guard', shield > 0);
      byId(`${key}Bar`).style.width = `${castle.hp * 100 / castle.maxHp}%`;
    }
    byId('pigCount').textContent = `野猪 ${pigs.filter((pig) => pig.hp > 0).length}/${pigs.length}`;
  }

  function startGame() {
    if (!scene) return;
    pendingLaunch = null;
    scoring?.start(levelIndex);
    layout();
    buildTerrain();
    player = fortress(145, 1, '#66ebeb', 100);
    enemy = fortress(975, -1, '#ff947b', level.hp);
    pigs = buildGarrison(field, isSolid, levelIndex, level.hp);
    if (levelIndex >= 6) enemy.shield = 12 + levelIndex;
    while (player.base < waterline && !hasSupport(player)) player.base++;
    while (enemy.base < waterline && !hasSupport(enemy)) enemy.base++;
    balls = [];
    bursts = [];
    sparks = [];
    guide = [];
    gateGlow = gates.map(() => 0);
    shotAge = phaseClock = noticeTime = 0;
    skillBursts.clear();
    sound?.stop();
    drag = null;
    canvas.style.cursor = '';
    round = 1;
    skillUsed = false;
    selected = 'standard';
    [aim.angle, aim.power] = level.start;
    angleInput.value = aim.angle;
    powerInput.value = aim.power;
    result.hidden = true;
    byId('mission').textContent = level.wind ? `${level.wind > 0 ? '东向' : '西向'}风 ${Math.abs(level.wind)}` : '无风';
    byId('levelTip').textContent = level.tip;
    multiplier.classList.remove('visible');
    updateHealth();
    setPhase('aim');
  }

  function hasSupport(castle) {
    return [-41, -22, 0, 22, 41].filter((offset) => isSolid(castle.x + offset, castle.base + 4)).length >= 2;
  }

  function origin(castle) {
    const playerSide = castle === player;
    return { x: castle.x + castle.direction * (playerSide ? 94 : 115), y: castle.base - (playerSide ? 73 : 102) };
  }

  function velocity(angle, power, direction) {
    const radians = angle * Math.PI / 180;
    const speed = 270 + power * 4.05;
    return { x: Math.cos(radians) * speed * direction, y: -Math.sin(radians) * speed };
  }

  function insideGate(x, y, gate) {
    return Math.abs(x - gate.x) < gate.w / 2 && Math.abs(y - gate.y) < gate.h / 2;
  }

  function hitsFort(x, y, castle) {
    if (castle === enemy) return pigAt(x, y) !== undefined;
    const dx = Math.abs(x - castle.x);
    const dy = castle.base - y;
    return dx < 49 && dy > 0 && (dy < 72 || (dx > 24 && dy < 131));
  }

  function pigAt(x, y) {
    return pigs.find((pig) => pig.hp > 0 && (pig.x - x) ** 2 + (pig.y - y) ** 2 <= pig.r ** 2);
  }

  function traceShot(castle, target, angle, power, shot, withGuide = false) {
    let { x, y } = origin(castle);
    let { x: vx, y: vy } = velocity(angle, power, castle.direction);
    let gate, outcome = 'miss';
    for (let i = 1; i <= 540; i++) {
      vx += level.wind * fixedStep;
      x += vx * fixedStep;
      y += (vy + .5 * gravity * fixedStep) * fixedStep;
      vy += gravity * fixedStep;
      if (x < 0 || x >= width || y >= waterline) break;
      if (isSolid(x, y) || field.hitAt(x, y)) { outcome = 'rock'; break; }
      if (hitsFort(x, y, target)) {
        outcome = 'fort';
        break;
      }
      if (!gate) {
        gate = gates.find((candidate) => insideGate(x, y, candidate));
      }
      if (withGuide && i % 9 === 0 && y > 0) guide.push({ x, y, gate });
    }
    return { x, y, gate, outcome };
  }

  function updateGuide() {
    guide = [];
    byId('angleValue').value = `${aim.angle}°`;
    byId('powerValue').value = `${aim.power}%`;
    if (selected === 'guard') {
      hint.textContent = '按下架盾蓄能，随即轮到对方。';
      return;
    }
    const path = traceShot(player, enemy, aim.angle, aim.power, ammo[selected], true);
    if (path.outcome !== 'miss') guide.push({ x: path.x, y: path.y, mark: path.outcome });
    const landing = { fort: '猪', rock: obstacleName(path.x, path.y), miss: '战场外或谷底' }[path.outcome];
    const gateHint = path.gate ? `经过 ×${gateCount(path.gate)}，` : '';
    const material = path.outcome === 'rock' ? field.hitAt(path.x, path.y) : undefined;
    const affinity = material ? ammo[selected].matchup[materials[material.type].index] : 1;
    const note = affinity >= 1.5 ? '，当前鸟克制该材质' : affinity < .85 ? '，当前鸟对该材质较弱' : '';
    hint.textContent = `按住小鸟向左下拉，松手发射。预计${gateHint}落在${landing}${note}。`;
  }

  function playSound(id, x = width / 2, strength = .75, variant) {
    sound?.play(id, { pan: (x / width * 2 - 1) * .68, strength, variant });
  }

  function fire(castle, angle, power, shot) {
    const start = origin(castle);
    if (castle === player) scoring?.use(shot.count);
    castle.energy -= shot.cost;
    player.volleyHits = enemy.volleyHits = 0;
    for (let i = 0; i < shot.count; i++) {
      const spread = (i - (shot.count - 1) / 2) * shot.spread;
      const speed = velocity(angle + spread * .86, power + spread * 1.05, castle.direction);
      balls.push({ x: start.x, y: start.y, vx: speed.x, vy: speed.y, owner: castle, shot, passed: 0, replica: false, age: 0, lag: i * .043 });
    }
    shotAge = 0;
    skillBursts.clear();
    skillUsed = false;
    setPhase(castle === player ? 'player' : 'enemy');
    hint.textContent = `${castle === player ? '我方' : '对方'}发射了${shot.name}。${castle === player && shot.skill ? '飞行中可发动技能。' : ''}`;
    playSound(castle === player ? 'launch' : 'enemyLaunch', start.x, power / 100, spriteByBird.get(shot));
  }

  async function firePlayer() {
    if (display.portrait || phase !== 'aim' || pendingLaunch || ammo[selected].cost > player.energy) return;
    sound?.unlock();
    drag = null;
    canvas.style.cursor = '';
    if (!canUse(selected)) {
      birdAccess.open();
      return;
    }
    if (selected === 'guard') {
      scoring?.use(0);
      raiseShield(player);
      beginEnemyTurn('我方已架盾，轮到对方。');
      return;
    }
    const shot = ammo[selected];
    const { angle, power } = aim;
    if (birdAccess?.requires(selected)) {
      const launch = {};
      pendingLaunch = launch;
      const verified = await birdAccess.verify();
      if (pendingLaunch !== launch) return;
      pendingLaunch = null;
      if (display.portrait) {
        updateBirdAccess();
        return;
      }
      if (!verified || !canUse(selected)) {
        updateBirdAccess();
        if (!document.hidden) birdAccess.open();
        return;
      }
      if (document.hidden || document.querySelector('dialog[open]')) {
        updateControls();
        return;
      }
    }
    fire(player, angle, power, shot);
  }

  function refreshSkill() {
    const skill = ammo[selected]?.skill;
    const ready = phase === 'player' && !skillUsed && skill && balls.some((ball) => !ball.egg && !ball.spent && ball.lag <= 0 && ball.age > .11);
    if (Boolean(ready) === skillAvailable) return;
    skillAvailable = Boolean(ready);
    launchButton.disabled = !ready;
    launchButton.classList.toggle('skill', Boolean(ready));
    launchButton.textContent = ready ? skill : '交战中';
  }

  function activateSkill() {
    if (display.portrait || !skillAvailable || phase !== 'player') return;
    skillUsed = true;
    const parents = balls.filter((ball) => !ball.egg && !ball.spent);
    playSound(selected, parents.find((ball) => ball.lag <= 0)?.x);
    for (const ball of parents) {
      ball.lag = 0;
      const speed = Math.hypot(ball.vx, ball.vy);
      switch (selected) {
        case 'blue':
          for (const direction of [-1, 1]) {
            if (balls.length < MAX_FLIERS) balls.push({ ...ball, vy: ball.vy + direction * 110, vx: ball.vx * .97 });
          }
          break;
        case 'drill':
          ball.vx *= 1.58;
          ball.vy *= 1.58;
          ball.boost = true;
          break;
        case 'heavy':
          birdBlast(ball, 100, 72);
          ball.spent = true;
          break;
        case 'white':
          if (balls.length < MAX_FLIERS) balls.push({ ...ball, vx: 12, vy: 240, egg: true });
          ball.vx = Math.abs(ball.vx) * .78;
          ball.vy = -Math.max(270, speed * .66);
          break;
        case 'green':
          ball.vx = -Math.max(350, Math.abs(ball.vx) * 1.22);
          ball.vy = -Math.max(110, Math.abs(ball.vy) * .62);
          ball.boost = true;
          break;
        case 'orange':
          ball.inflated = true;
          ball.vx *= .52;
          ball.vy *= .58;
          pushAround(ball);
          break;
      }
    }
    refreshSkill();
    hint.textContent = `${ammo[selected].name}发动了${ammo[selected].skill}。`;
  }

  function raiseShield(castle) {
    castle.energy = Math.min(maxEnergy, castle.energy + 2);
    castle.shield = shieldPoints;
    updateHealth();
    playSound('shield', castle.x);
  }

  function enemyPlan() {
    let best;
    for (const shot of [ammo.standard, ammo.blue, ammo.drill, ammo.heavy]) {
      if (shot.cost > enemy.energy) continue;
      for (let angle = 9; angle <= 75; angle += 3) {
        for (let power = 24; power <= 100; power += 4) {
          const path = traceShot(enemy, player, angle, power, shot);
          const { gate, outcome, x, y } = path;
          const distance = Math.hypot(x - player.x, y - player.base + 62);
          const structural = outcome === 'rock' ? Math.max(0, 1 - distance / 155) * shot.radius * .35 : 0;
          const directDamage = gate ? shot.fragment * gateCount(gate) * shot.count * .48 : shot.damage * shot.count * .55;
          const chance = outcome === 'fort' ? 1 : gate ? Math.max(0, 1 - distance / 170) * .56 : 0;
          const value = Math.max(0, directDamage * chance - player.shield) + structural;
          const block = outcome === 'rock' ? field.hitAt(x, y) : undefined;
          const excavation = block ? shot.radius * shot.matchup[materials[block.type].index] * .18 : 0;
          const aggression = round === 1 ? .26 + levelIndex * .025 : .6 + levelIndex * .035;
          const score = value * aggression + excavation + (gate ? 5 : 0) - shot.cost * 4 + Math.random() * (round === 1 ? 4 : 12);
          if (!best || score > best.score) best = { angle, power, shot, score, value };
        }
      }
    }
    return best;
  }

  function fireEnemy() {
    const plan = enemyPlan();
    if (round > 1 && enemy.hp < 68 && enemy.energy <= 2 && plan.value < 22) {
      raiseShield(enemy);
      beginPlayerTurn('对方架起了护盾。');
    } else {
      fire(enemy, plan.angle, plan.power, plan.shot);
    }
  }

  function split(ball, index, target) {
    const gate = gates[index];
    const count = gateCount(gate);
    ball.passed |= 1 << index;
    if (gateGlow[index] < .42) {
      multiplier.textContent = `${ball.owner === player ? ball.shot.name : '对方猪群'} ×${count}`;
      multiplier.style.color = gate.color;
      multiplier.classList.add('visible');
      noticeTime = 1.4;
      playSound(gate === overloadGate() ? 'overload' : 'gate', gate.x, Math.min(1, count / 100));
    }
    gateGlow[index] = .68;
    for (let i = 0; i < count && target.length < MAX_GATE_FLOCK; i++) {
      const spread = (i / (count - 1) - .5) * 2;
      const nextVx = ball.vx * (1 + spread * .105 + (Math.random() - .5) * .035);
      const nextVy = ball.vy + spread * 41 + (Math.random() - .5) * 25;
      target.push({ ...ball, x: ball.x + (Math.random() - .5) * 10, y: ball.y + spread * 15, vx: nextVx, vy: nextVy,
        replica: true, bounces: 0, lag: i * .002 });
    }
  }

  function impact(x, y, color, size, debris = true) {
    if (bursts.length < 76) bursts.push({ x, y, size, age: 0 });
    const max = reducedMotion ? 100 : 410;
    const pieces = reducedMotion ? 3 : Math.round(clamp(size / 2, 4, 17));
    for (let i = 0; i < pieces && sparks.length < max; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 18 + Math.random() * size * 4;
      sparks.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 38, age: 0, life: .25 + Math.random() * .78, size: .6 + Math.random() * (debris ? 4 : 2), color: i % 3 === 0 && debris ? '#739ca8' : color });
    }
  }

  function damage(castle, amount, x, y, bypassShield = false, pig = null) {
    if (castle.hp <= 0) return;
    if (castle === enemy) {
      pig ??= pigAt(x, y);
      if (!pig || pig.hp <= 0) return;
    }
    if (!bypassShield && castle.shield > 0) {
      const blocked = Math.min(castle.shield, amount);
      castle.shield -= blocked;
      amount -= blocked;
      if (blocked > 0) playSound(castle.shield > 0 ? 'shieldHit' : 'shieldBreak', x, Math.min(1, blocked / 12));
    }
    if (castle === enemy) {
      pig.hp = Math.max(0, pig.hp - amount);
      pig.flash = .17;
      if (pig.hp === 0) {
        impact(pig.x, pig.y, '#a9db79', 25);
        playSound('pigDown', pig.x);
      } else if (amount > 0) {
        playSound('pigHit', pig.x, Math.min(1, amount / 17));
      }
      castle.hp = pigs.reduce((total, resident) => total + resident.hp, 0);
    } else {
      castle.hp = Math.max(0, castle.hp - amount);
      castle.flash = .17;
      if (amount > 0) playSound('fortHit', x, Math.min(1, amount / 21));
    }
    updateHealth();
    if (castle.hp > 0) return;
    castle.broken = true;
    castle.fall = 45;
    impact(x, y, '#ffbd73', 66);
    impact(castle.x, castle.base - 75, castle.color, 39);
    if (castle === player) playSound('collapse', castle.x, 1);
  }

  function breakBlock(block, amount, owner, playContact = true) {
    const destroyed = field.damage(block, amount);
    if (!destroyed) {
      if (playContact && amount > 0 && block.hp > 0) {
        playSound(`${block.type === 'tnt' ? 'wood' : block.type}Hit`, block.x, Math.min(1, amount / block.maximum));
      }
      return false;
    }
    if (block.type === 'tnt') {
      playSound('tnt', block.x, 1);
      explode(block.x, block.y, 78, 67, owner, null);
    } else {
      playSound(`${block.type}Break`, block.x, Math.min(1, amount / block.maximum));
      impact(block.x, block.y, materials[block.type].color, block.type === 'stone' ? 17 : 12);
    }
    return true;
  }

  function explode(x, y, radius, force, owner, shot) {
    impact(x, y, shot?.color ?? '#ffb359', radius * .62);
    for (const block of field.items) {
      if (block.hp <= 0) continue;
      const distance = Math.hypot(block.x - x, block.y - y);
      if (distance >= radius) continue;
      const affinity = shot?.matchup?.[materials[block.type].index] ?? 1;
      const effect = force * (1 - distance / radius) * affinity;
      if (!breakBlock(block, effect, owner, false) && effect > 15) {
        field.push(block, (block.x - x) * 2.3, -53);
      }
    }
    const distance = Math.hypot(player.x - x, player.base - 57 - y);
    if (distance < radius) damage(player, force * (1 - distance / radius) * (player === owner ? .27 : .64), x, y);
    for (const pig of pigs) {
      const gap = Math.hypot(pig.x - x, pig.y - y);
      if (pig.hp <= 0 || gap >= radius) continue;
      const pressure = force * (1 - gap / radius);
      damage(enemy, pressure * (enemy === owner ? .27 : .73), x, y, false, pig);
      if (pressure > 16 && pig.hp > 0) {
        pig.vy = Math.min(pig.vy, -pressure * 2.5);
        pig.vx = clamp(pig.vx + Math.sign(pig.x - x) * pressure * 2.4, -155, 155);
      }
    }
    if (isSolid(x, y) || isSolid(x, y + radius * .5)) carve(x, y, radius * .55);
  }

  function copiedPulse(ball, kind) {
    if (!ball.replica) return true;
    const cell = `${kind}/${Math.floor(ball.x / 23)}/${Math.floor(ball.y / 23)}`;
    if ((skillBursts.get(cell) ?? -1) > shotAge) return false;
    skillBursts.set(cell, shotAge + .065);
    return true;
  }

  function birdBlast(ball, radius, force) {
    if (!copiedPulse(ball, 'blast')) return;
    playSound('blast', ball.x, ball.replica ? .44 : .9);
    explode(ball.x, ball.y, ball.replica ? radius * .56 : radius, ball.replica ? force * .31 : force, ball.owner, ball.shot);
  }

  function pushAround(ball) {
    if (!copiedPulse(ball, 'push')) return;
    const radius = ball.replica ? 36 : 61;
    const scale = ball.replica ? .45 : 1;
    for (const block of field.items) {
      if (block.hp <= 0 || Math.hypot(block.x - ball.x, block.y - ball.y) > radius) continue;
      const direction = Math.sign(block.x - ball.x) || Math.sign(ball.vx) || 1;
      if (block.type === 'stone') {
        breakBlock(block, 8 * scale, ball.owner, false);
      } else if (!breakBlock(block, 12 * scale, ball.owner, false)) {
        field.push(block, direction * 185 * scale, -96 * scale);
      }
    }
    impact(ball.x, ball.y, '#ffc182', 27);
  }

  function moveBalls(dt) {
    const next = [];
    for (const ball of balls) {
      if (ball.spent) continue;
      if (ball.lag > 0) {
        ball.lag -= dt;
        next.push(ball);
        continue;
      }
      ball.age += dt;
      const previousX = ball.x;
      const previousY = ball.y;
      ball.vx += level.wind * dt * (ball.egg ? .15 : 1);
      ball.x += ball.vx * dt;
      ball.y += (ball.vy + .5 * gravity * dt) * dt;
      ball.vy += gravity * dt;
      if (ball.x < -100 || ball.x > width + 100 || ball.y > height || ball.age > 7) continue;
      const target = ball.owner === player ? enemy : player;
      const surface = isSolid(ball.x, ball.y);
      const block = field.hitAt(ball.x, ball.y) ?? (ball.inflated && field.hitAt(ball.x + Math.sign(ball.vx) * 14, ball.y));
      const hitsTarget = !target.broken && !surface && !block && hitsFort(ball.x, ball.y, target);
      const damageScale = ball.owner === enemy && round === 1 ? .68 + levelIndex * .02 : 1;
      if (ball.y >= waterline) {
        impact(ball.x, waterline, '#77e8ee', ball.replica ? 6 : 17, false);
        playSound('splash', ball.x, ball.replica ? .32 : .79);
        continue;
      }
      if ((ball.egg || ball.shot === ammo.heavy) && (hitsTarget || block || surface)) {
        birdBlast(ball, ball.egg ? 79 : 94, (ball.egg ? 63 : 60) * damageScale);
        if (hitsTarget) damage(target, (ball.replica ? ball.shot.fragment : ball.shot.damage) * damageScale, ball.x, ball.y);
        continue;
      }
      if (hitsTarget) {
        impact(ball.x, ball.y, ball.shot.color, ball.replica ? 9 : 23);
        const amount = ball.replica ? ball.shot.fragment * (.34 + .66 / (1 + target.volleyHits++ / 32)) : ball.shot.damage * (ball.boost ? 1.45 : 1);
        damage(target, amount * damageScale, ball.x, ball.y);
        continue;
      }
      if (block) {
        const material = materials[block.type];
        const speed = Math.hypot(ball.vx, ball.vy);
        const power = (ball.replica ? 7 : ball.shot.damage * 1.45 + 12) * clamp(speed / 500, .35, 2) * ball.shot.matchup[material.index] * (ball.boost ? 1.26 : 1);
        const destroyed = breakBlock(block, power, ball.owner);
        if (ball.inflated) pushAround(ball);
        const fitsThrough = destroyed && (ball.boost || !ball.replica && ball.shot === ammo.giant || ball.shot === ammo.blue && block.type === 'ice');
        if (fitsThrough) {
          ball.vx *= .79;
          ball.vy *= .79;
          next.push(ball);
        } else if (!destroyed && !ball.replica && material.bounce >= .25 && (ball.bounces ?? 0) < 2) {
          ball.bounces = (ball.bounces ?? 0) + 1;
          ball.x = previousX;
          ball.y = previousY;
          ball.vx *= -material.bounce;
          ball.vy = -Math.abs(ball.vy) * .24 - 38;
          next.push(ball);
          impact(ball.x, ball.y, material.color, 11);
        } else if (!destroyed) {
          impact(ball.x, ball.y, material.color, 8);
        }
        continue;
      }
      if (surface) {
        const atFortBase = Math.abs(ball.x - target.x) < 61 && ball.y > target.base - 13;
        const radius = ball.replica ? ball.shot.chip * (atFortBase ? .65 : 1) : ball.shot.radius;
        carve(ball.x, ball.y, radius);
        impact(ball.x, ball.y, ball.shot.color, radius);
        playSound('soil', ball.x, ball.replica ? .33 : .8);
        continue;
      }
      const portal = !ball.egg && next.length < MAX_GATE_FLOCK ? gates.findIndex((gate, index) => !(ball.passed & (1 << index)) && insideGate(ball.x, ball.y, gate)) : -1;
      if (portal >= 0) split(ball, portal, next);
      else if (next.length < MAX_FLIERS) next.push(ball);
    }
    balls = next;
    refreshSkill();
  }

  function moveBlocks(dt) {
    field.step(dt, isSolid, (block, speed, below) => {
      const force = (speed - 140) * .20 * materials[block.type].mass;
      if (speed > 174) playSound('collapse', block.x, Math.min(1, speed / 300));
      if (below) breakBlock(below, force, null);
      if (block.type === 'ice' || block.type === 'tnt' || speed > 245) breakBlock(block, force * 1.4, null);
    }, (beam) => playSound('collapse', beam.x, .69));
    for (const block of field.items) {
      if (block.hp <= 0 || !block.falling || block.vy < 85) continue;
      const bottom = block.y + block.h / 2;
      if (!player.broken && hitsFort(block.x, bottom, player)) {
        damage(player, block.vy * .075 * materials[block.type].mass, block.x, block.y);
        breakBlock(block, block.maximum, null);
      }
      for (const pig of pigs) {
        if (pig.hp <= 0 || Math.abs(pig.x - block.x) > pig.r * .75 + block.w / 2 || Math.abs(pig.y - bottom) > pig.r) continue;
        if (block.hitPigs?.has(pig)) continue;
        block.hitPigs ??= new Set();
        block.hitPigs.add(pig);
        const force = (block.vy - 35) * .32 * materials[block.type].mass;
        damage(enemy, force, pig.x, pig.y, true, pig);
        pig.vx = Math.sign(pig.x - block.x) * Math.min(force * 2, 135);
      }
    }
  }

  function pigLanding(pig, depth) {
    const foot = pig.y + pig.r;
    let surface = Infinity;
    for (const block of field.items) {
      if (block.hp <= 0 || block.falling || Math.abs(block.x - pig.x) > block.w / 2 + pig.r * .33) continue;
      const top = block.y - block.h / 2;
      if (top >= foot - 2 && top <= foot + depth) surface = Math.min(surface, top);
    }
    for (let y = foot; y <= foot + depth && y < surface; y++) {
      if (isSolid(pig.x, y) || isSolid(pig.x - pig.r * .4, y) || isSolid(pig.x + pig.r * .4, y)) return y;
    }
    return surface;
  }

  function movePigs(dt) {
    for (const pig of pigs) {
      if (pig.hp <= 0) continue;
      pig.flash = Math.max(0, pig.flash - dt);
      if (pig.vx) {
        pig.x += pig.vx * dt;
        pig.vx *= Math.max(0, 1 - 3.6 * dt);
        if (Math.abs(pig.vx) < 2) pig.vx = 0;
      }
      pig.vy += 470 * dt;
      const drop = pig.vy * dt;
      const surface = drop >= 0 ? pigLanding(pig, drop + 2) : Infinity;
      if (surface < Infinity) {
        pig.y = surface - pig.r;
        if (pig.vy > 134) damage(enemy, (pig.vy - 95) * .31, pig.x, pig.y, true, pig);
        pig.vy = 0;
      } else {
        pig.y += drop;
      }
      if (pig.y > waterline + 12 || pig.x < -22 || pig.x > width + 22) damage(enemy, pig.hp, pig.x, pig.y, true, pig);
    }
  }

  function moveFort(castle, dt) {
    castle.flash = Math.max(0, castle.flash - dt);
    if (castle.broken) {
      castle.base += castle.fall * dt;
      castle.fall += 165 * dt;
      return;
    }
    if (hasSupport(castle)) {
      castle.fall = 0;
      return;
    }
    castle.fall += 280 * dt;
    castle.base += castle.fall * dt;
    if (castle.base > waterline + 8) damage(castle, castle.hp, castle.x, waterline, true);
  }

  function finishGame(timeout = false) {
    setPhase('over');
    const draw = player.broken && enemy.broken;
    const won = enemy.broken && !player.broken;
    scoring?.finish(won, player.hp);
    playSound(draw ? 'draw' : won ? 'win' : 'lose');
    if (won) recordWin();
    byId('resultTitle').textContent = draw ? '平局' : won ? '通关' : '战败';
    byId('resultInfo').textContent = timeout ? '已用完本关的回合数。' : draw ? '双方目标同时被击倒。' : won ? `第 ${round} 回合击倒全部野猪。` : '你的堡垒失守了。';
    const next = byId('nextLevel');
    next.hidden = !won || levelIndex >= levels.length - 1;
    hint.textContent = '可以重新开局。';
    result.hidden = false;
    (next.hidden ? byId('again') : next).focus();
  }

  function beginEnemyTurn(message) {
    enemy.shield = 0;
    updateHealth();
    phaseClock = .8;
    setPhase('enemyWait');
    hint.textContent = message;
  }

  function beginPlayerTurn(message) {
    if (round >= level.turns) { finishGame(true); return; }
    player.shield = 0;
    for (const castle of [player, enemy]) castle.energy = Math.min(maxEnergy, castle.energy + 1);
    round++;
    if (levelIndex >= 6 && round % 3 === 1) {
      enemy.shield = Math.max(enemy.shield, 12 + levelIndex);
      playSound('shield', enemy.x);
    }
    for (const gate of gates) if (gate.type === 'slide') gate.y = gate.baseY + [-17, 0, 17][round % 3];
    if (selected === 'guard' || ammo[selected].cost > player.energy) selected = 'standard';
    updateHealth();
    setPhase('aim');
    if (message) hint.textContent = `${message} ${hint.textContent}`;
  }

  function step(dt) {
    if (phase !== 'over') {
      moveFort(player, dt);
      moveBlocks(dt);
      movePigs(dt);
    }
    if (phase === 'player' || phase === 'enemy' || phase === 'ending') {
      shotAge += dt;
      moveBalls(dt);
    }
    if (phase !== 'ending' && phase !== 'over' && (player.broken || enemy.broken)) {
      setPhase('ending');
      phaseClock = 1.1;
    }
    if (phase === 'ending') {
      phaseClock -= dt;
      if (phaseClock <= 0 && (!balls.length || phaseClock < -.8)) {
        balls = [];
        finishGame();
      }
    } else if (phase === 'enemyWait') {
      phaseClock -= dt;
      if (phaseClock <= 0) fireEnemy();
    } else if ((phase === 'player' || phase === 'enemy') && !balls.length && !field.active && !player.fall && !pigs.some((pig) => pig.hp > 0 && Math.abs(pig.vy) > 2)) {
      if (phase === 'player') beginEnemyTurn('轮到对方瞄准。');
      else beginPlayerTurn();
    }

    gateGlow = gateGlow.map((value) => Math.max(0, value - dt));
    if (noticeTime > 0) {
      noticeTime -= dt;
      if (noticeTime <= 0) multiplier.classList.remove('visible');
    }
    for (const particle of sparks) {
      particle.age += dt;
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.vy += 160 * dt;
    }
    sparks = sparks.filter((particle) => particle.age < particle.life);
    for (const burst of bursts) burst.age += dt;
    bursts = bursts.filter((burst) => burst.age < .48);
  }

  function drawGate(gate, glow, time) {
    const left = gate.x - gate.w / 2;
    const top = gate.y - gate.h / 2;
    const gradient = ctx.createLinearGradient(left, top, left + gate.w, top);
    gradient.addColorStop(0, `rgba(${gate.rgb},.48)`);
    gradient.addColorStop(.5, `rgba(${gate.rgb},.10)`);
    gradient.addColorStop(1, `rgba(${gate.rgb},.48)`);
    ctx.save();
    ctx.shadowColor = gate.color;
    const boosted = gate === overloadGate();
    ctx.shadowBlur = (boosted ? 23 : 11) + glow * 32;
    ctx.strokeStyle = gate.color;
    ctx.lineWidth = (boosted ? 3.5 : 1.8) + glow * 2;
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.roundRect(left, top, gate.w, gate.h, 9);
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = gate.color;
    ctx.fillRect(left + 14, top - 2, gate.w - 28, 5);
    ctx.fillRect(left + 14, top + gate.h - 3, gate.w - 28, 5);
    for (let i = 0; i < 7; i++) {
      const y = top + 7 + ((i * 13 + (reducedMotion ? 0 : time * 25)) % (gate.h - 14));
      const x = left + 6 + (i * 19) % (gate.w - 12);
      circle(ctx, x, y, i % 2 ? 1.1 : 1.7, hexAlpha(gate.color, .53 + glow * .5));
    }
    const label = `×${gateCount(gate)}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '900 33px system-ui, sans-serif';
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#0c2030';
    ctx.fillStyle = gate.color;
    ctx.strokeText(label, gate.x, gate.y + 1);
    ctx.fillText(label, gate.x, gate.y + 1);
    if (boosted) {
      ctx.font = '700 16px "Microsoft YaHei UI", sans-serif';
      const baseLabel = `×${gate.count} 过载`;
      ctx.strokeText(baseLabel, gate.x, top + gate.h + 12);
      ctx.fillText(baseLabel, gate.x, top + gate.h + 12);
    }
    if (gate.type === 'slide') {
      ctx.font = '700 13px "Microsoft YaHei UI", sans-serif';
      ctx.strokeText('移动门', gate.x, top - 11);
      ctx.fillText('移动门', gate.x, top - 11);
    }
    ctx.restore();
  }

  function drawSprite(atlas, key, x, y, w, h) {
    const [sx, sy, sw, sh] = sprites[key];
    ctx.drawImage(art[atlas], sx, sy, sw, sh, x, y, w, h ?? w * sh / sw);
  }

  function drawBird(x, y, size, key) {
    const [, , w, h] = sprites[key];
    const scale = size / Math.max(w, h);
    drawSprite('atlasOne', key, x - w * scale / 2, y - h * scale / 2, w * scale, h * scale);
  }

  function drawSling(point, opposing = false) {
    ctx.save();
    ctx.translate(point.x, point.y);
    if (opposing) ctx.scale(-1, 1);
    const loaded = !opposing && phase === 'aim' && selected !== 'guard';
    const { x, y } = loaded && drag?.pull ? drag.pull : { x: 0, y: 0 };
    drawSprite('atlasTwo', 'platform', -30, 55, 60, 17);
    ctx.save();
    ctx.scale(-1, 1);
    drawSprite('atlasOne', 'slingLeft', -5, -11, 18, 72);
    ctx.restore();
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-8, -4);
    ctx.lineTo(loaded ? x : 0, loaded ? y : -4);
    ctx.lineTo(11, -4);
    ctx.strokeStyle = '#57322b';
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.save();
    ctx.scale(-1, 1);
    drawSprite('atlasOne', 'slingRight', -16, -10, 19, 55);
    ctx.restore();
    if (loaded) {
      if (!drag) {
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#fff4c99e';
        ctx.beginPath();
        ctx.arc(0, 0, 22, 0, Math.PI * 2);
        ctx.stroke();
      }
      drawBird(x, y, 38 * Math.min(1.15, ammo[selected].size), selected);
    }
    ctx.restore();
  }

  function drawTower(x, flag) {
    drawSprite('atlasTwo', 'pillar', x - 15, -119, 30, 103);
    ctx.drawImage(art.roof, x - 16, -135, 32, 31);
    ctx.drawImage(art[flag], x - 5, -161, 12, 36);
  }

  function drawCastle(castle) {
    if (castle.base > height + 80) return;
    ctx.save();
    ctx.translate(castle.x, castle.base);
    if (castle.broken) ctx.rotate(castle.direction * (castle.base - 535) * .006);
    if (castle.shield > 0 && !castle.broken) {
      ctx.beginPath();
      ctx.ellipse(0, -80, 66, 100, 0, Math.PI, 2 * Math.PI);
      ctx.strokeStyle = hexAlpha('#c5ed9a', .35 + .45 * castle.shield / shieldPoints);
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.lineTo(-66, -13);
      ctx.closePath();
      ctx.fillStyle = '#c5ed9a19';
      ctx.fill();
    }

    drawSprite('atlasTwo', 'platform', -54, -27, 108, 30);
    if (!castle.broken) {
      drawTower(-35, 'flagBlue');
      drawTower(35, 'flagBlue');
      drawSprite('atlasTwo', 'arch', -45, -76, 90, 36);
      ctx.drawImage(art.beam, -47, -28, 94, 12);
    } else {
      ctx.drawImage(art.stone, -38, -32, 36, 17);
      ctx.drawImage(art.stone, 0, -40, 38, 19);
    }
    ctx.restore();
  }

  function drawWater() {
    drawLayer(ctx, scene.foregroundArt, 0, waterline, width, height - waterline + 3);
  }

  function drawBlocks() {
    for (const block of field.items) {
      if (block.hp <= 0) continue;
      const key = block.hp < block.maximum * .68 && block.type !== 'tnt' ? `${block.type}Cracked` : block.type;
      ctx.save();
      ctx.translate(block.x, block.y);
      if (block.angle) ctx.rotate(block.angle);
      ctx.save();
      if (block.roof) {
        const image = block.type === 'stone' ? art.stoneRoof : block.type === 'ice' ? art.iceRoof : art.roof;
        if (block.roof < 0) ctx.scale(-1, 1);
        ctx.drawImage(image, -block.w / 2, -block.h / 2, block.w, block.h);
      } else if (block.type !== 'tnt' && block.h > block.w * 1.7) {
        ctx.rotate(Math.PI / 2);
        ctx.drawImage(art[key], -block.h / 2, -block.w / 2, block.h, block.w);
      } else {
        ctx.drawImage(art[key], -block.w / 2, -block.h / 2, block.w, block.h);
      }
      ctx.restore();
      if (block.flash > 0) {
        ctx.strokeStyle = hexAlpha('#ffeab6', block.flash * 4);
        ctx.lineWidth = 2;
        ctx.strokeRect(-block.w / 2, -block.h / 2, block.w, block.h);
      }
      ctx.restore();
    }
  }

  function drawPigs(time) {
    for (const pig of pigs) {
      if (pig.hp <= 0) continue;
      let key = pig.armor ? 'guardPig' : 'mediumPig';
      if (pig.king) key = pig.flash > 0 ? 'kingHurt' : time % 3.8 > 3.6 ? 'kingBlink' : 'king';
      const image = art[key];
      const w = pig.r * 2.08;
      const h = w * image.height / image.width;
      if (enemy.shield > 0) circle(ctx, pig.x, pig.y, pig.r + 3, '#cdf9ab55');
      ctx.drawImage(image, pig.x - w / 2, pig.y + pig.r - h, w, h);
    }
  }

  function drawGuide() {
    for (let i = 0; i < guide.length; i++) {
      const point = guide[i];
      if (point.mark) {
        ctx.beginPath();
        ctx.arc(point.x, point.y, point.mark === 'drill' ? 11 : 7, 0, Math.PI * 2);
        ctx.lineWidth = 2;
        ctx.strokeStyle = point.mark === 'fort' ? '#ffa58e' : '#ffd08f';
        ctx.stroke();
        continue;
      }
      const fade = Math.max(.31, .92 - i * .012);
      const radius = i % 3 === 0 ? 3.2 : 2;
      circle(ctx, point.x, point.y, radius + 1, hexAlpha('#3d4862', fade * .78));
      circle(ctx, point.x, point.y, radius, hexAlpha(point.gate?.color ?? '#f9f0ce', fade));
    }
  }

  function drawBall(ball) {
    if (ball.lag > 0) return;
    const color = ball.shot.color ?? ball.owner.color;
    const speed = Math.hypot(ball.vx, ball.vy) || 1;
    const tail = ball.replica ? 20 : 42;
    const x = ball.x - ball.vx / speed * tail;
    const y = ball.y - ball.vy / speed * tail;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo((x + ball.x) / 2, (y + ball.y) / 2 + 2.6, ball.x, ball.y);
    ctx.lineWidth = ball.replica ? 2.3 : 5.5;
    ctx.strokeStyle = hexAlpha(color, ball.replica ? .32 : .55);
    ctx.lineCap = 'round';
    ctx.stroke();
    if (ball.owner === player) {
      const key = ball.egg ? 'egg' : spriteByBird.get(ball.shot);
      const size = (ball.inflated ? 68 : 24 * ball.shot.size) * (ball.replica ? .47 : 1);
      if (key === 'green' && ball.vx < 0) {
        ctx.save();
        ctx.translate(ball.x, 0);
        ctx.scale(-1, 1);
        drawBird(0, ball.y, size, key);
        ctx.restore();
      } else {
        drawBird(ball.x, ball.y, size, key);
      }
    } else {
      const size = (ball.replica ? 9 : 19) * ball.shot.size;
      ctx.drawImage(art.pigShot, ball.x - size / 2, ball.y - size / 2, size, size);
    }
  }

  function draw(time) {
    ctx.drawImage(sky.canvas, 0, 0);
    for (let i = 0; i < gates.length; i++) drawGate(gates[i], gateGlow[i], time);
    ctx.drawImage(ground.canvas, 0, 0);
    drawBlocks();
    drawCastle(player);
    drawPigs(time);
    if (phase === 'aim') drawGuide();
    if (!player.broken) drawSling(origin(player));
    if (!enemy.broken) drawSling(origin(enemy), true);
    drawWater();
    for (const ball of balls) drawBall(ball);
    for (const burst of bursts) {
      const age = burst.age / .48;
      const radius = Math.max(1, burst.size * (.25 + age * 1.12));
      ctx.globalAlpha = (1 - age) * .68;
      drawSprite('atlasOne', 'smoke', burst.x - radius, burst.y - radius, radius * 2);
      if (age < .53) {
        ctx.globalAlpha = (.53 - age) * 1.55;
        drawSprite('atlasOne', 'flash', burst.x - radius * .63, burst.y - radius * .63, radius * 1.26);
      }
      ctx.globalAlpha = 1;
    }
    for (const particle of sparks) circle(ctx, particle.x, particle.y, particle.size * (1 - .6 * particle.age / particle.life), hexAlpha(particle.color, 1 - particle.age / particle.life));
  }

  function changeAim(angle, power) {
    aim.angle = clamp(Math.round(angle), Number(angleInput.min), Number(angleInput.max));
    aim.power = clamp(Math.round(power), Number(powerInput.min), Number(powerInput.max));
    angleInput.value = aim.angle;
    powerInput.value = aim.power;
    updateGuide();
  }

  function selectAmmo(key) {
    if (display.portrait || phase !== 'aim' || pendingLaunch) return;
    if (!canUse(key)) {
      cancelPull();
      birdAccess.open();
      return;
    }
    if (ammo[key].cost > player.energy) return;
    cancelPull();
    sound?.unlock();
    if (key !== selected) playSound('select', origin(player).x, .63);
    selected = key;
    updateControls();
    updateGuide();
  }

  function pointOnField(event) {
    return display.fieldPoint(event, canvas, width, height);
  }

  function nearSling(point) {
    const start = origin(player);
    return Math.hypot((point.x - start.x) * point.scaleX, (point.y - start.y) * point.scaleY) < 24;
  }

  function updatePull(point) {
    const dx = drag.x - point.x;
    const dy = Math.max(0, point.y - drag.y);
    const length = Math.min(pullLimit, Math.hypot(dx, dy));
    if (dx < 7 || length < pullMinimum) {
      if (drag.pull) changeAim(drag.savedAngle, drag.savedPower);
      drag.pull = null;
      return false;
    }
    const fraction = (length - pullMinimum) / (pullLimit - pullMinimum);
    const bucket = Math.floor(fraction * 9);
    if (bucket !== drag.tension) {
      drag.tension = bucket;
      playSound('pull', origin(player).x, fraction);
    }
    changeAim(Math.atan2(dy, dx) * 180 / Math.PI, 24 + fraction * 76);
    const angle = aim.angle * Math.PI / 180;
    drag.pull = { x: -Math.cos(angle) * length, y: Math.sin(angle) * length };
    return true;
  }

  function cancelPull() {
    if (!drag) return;
    const { savedAngle, savedPower, tension } = drag;
    drag = null;
    canvas.style.cursor = '';
    changeAim(savedAngle, savedPower);
    if (tension >= 0) playSound('release', origin(player).x, .58);
  }

  window.addEventListener('gameorientationchange', () => {
    cancelPull();
    if (!pendingLaunch) return;
    pendingLaunch = null;
    updateBirdAccess();
  });

  async function changeScene() {
    const request = ++sceneRequest;
    sceneStatus.textContent = '正在载入战场…';
    try {
      const { art, fallback } = await loadScene(sceneSelect.value);
      if (request !== sceneRequest) return;
      scene = art;
      paintSky();
      paintGround();
      sceneStatus.textContent = fallback ? '该战场素材缺失，已改用默认战场。' : '';
    } catch (error) {
      if (request !== sceneRequest) return;
      sceneStatus.textContent = '战场素材载入失败。';
      console.error(error);
    }
  }

  async function changeLevel(index) {
    if (!levels[index]) return;
    if (pendingLaunch) {
      pendingLaunch = null;
      updateBirdAccess();
    }
    const request = ++loadRequest;
    const next = levels[index];
    byId('mission').textContent = '正在切换…';
    // 背景只是装饰，素材缺失或加载失败时沿用当前战场，不能因此阻断关卡切换。
    let nextScene = scene;
    try {
      nextScene = (await loadScene(next.scene)).art;
    } catch (error) {
      console.warn('战场素材载入失败，沿用当前战场。', error);
    }
    if (request !== loadRequest) return;
    sceneRequest++;
    sceneStatus.textContent = '';
    scene = nextScene;
    level = next;
    levelIndex = index;
    levelSelect.value = String(index);
    sceneSelect.value = String(next.scene);
    paintSky();
    startGame();
    playSound('level');
  }

  function buildLoadout() {
    for (const [key, bird] of Object.entries(ammo)) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'option';
      button.dataset.ammo = key;
      button.style.setProperty('--accent', bird.color ?? '#c5ed9a');
      const name = document.createElement('b');
      name.textContent = bird.name;
      const cost = document.createElement('span');
      cost.textContent = key === 'guard' ? '+2 能量' : `${bird.cost} 能量`;
      button.dataset.costLabel = cost.textContent;
      if (key !== 'guard') {
        const icon = document.createElement('canvas');
        icon.width = icon.height = 36;
        icon.className = 'bird-icon';
        icon.setAttribute('aria-hidden', 'true');
        const [sx, sy, w, h] = sprites[key];
        const scale = 32 / Math.max(w, h);
        icon.getContext('2d').drawImage(art.atlasOne, sx, sy, w, h, 18 - w * scale / 2, 18 - h * scale / 2, w * scale, h * scale);
        button.append(icon);
      }
      button.append(name, cost);
      button.addEventListener('click', () => selectAmmo(key));
      options.push(button);
    }
    byId('loadout').append(...options);
  }

  canvas.addEventListener('pointerdown', (event) => {
    if (phase === 'player' && event.button === 0) { activateSkill(); return; }
    if (phase !== 'aim' || selected === 'guard' || drag || pendingLaunch || event.button !== 0) return;
    const point = pointOnField(event);
    if (!nearSling(point)) return;
    sound?.unlock();
    playSound('grab', origin(player).x, .64);
    drag = { id: event.pointerId, x: point.x, y: point.y, pull: null, tension: -1, savedAngle: aim.angle, savedPower: aim.power };
    canvas.setPointerCapture(event.pointerId);
    canvas.style.cursor = 'grabbing';
  });
  canvas.addEventListener('pointermove', (event) => {
    const point = pointOnField(event);
    if (drag?.id === event.pointerId) updatePull(point);
    else if (!drag) canvas.style.cursor = phase === 'aim' && selected !== 'guard' && nearSling(point) ? 'grab' : '';
  });
  canvas.addEventListener('pointerup', (event) => {
    if (drag?.id !== event.pointerId) return;
    canvas.style.cursor = '';
    if (updatePull(pointOnField(event))) firePlayer();
    else cancelPull();
  });
  for (const eventName of ['pointercancel', 'lostpointercapture']) {
    canvas.addEventListener(eventName, (event) => {
      if (drag?.id === event.pointerId) {
        canvas.style.cursor = '';
        cancelPull();
      }
    });
  }

  angleInput.addEventListener('input', () => changeAim(Number(angleInput.value), aim.power));
  powerInput.addEventListener('input', () => changeAim(aim.angle, Number(powerInput.value)));
  launchButton.addEventListener('click', () => { if (phase === 'player') activateSkill(); else firePlayer(); });
  byId('sceneOpen').addEventListener('click', () => sceneDialog.showModal());
  byId('sceneClose').addEventListener('click', () => sceneDialog.close());
  sceneSelect.addEventListener('change', changeScene);
  levelSelect.addEventListener('change', () => { sound?.unlock(); changeLevel(Number(levelSelect.value)); });
  byId('nextLevel').addEventListener('click', () => { sound?.unlock(); changeLevel(levelIndex + 1); });
  byId('reset').addEventListener('click', startGame);
  byId('again').addEventListener('click', () => { startGame(); launchButton.focus(); });
  function setupSoundControls() {
    const toggle = byId('sound');
    const open = byId('soundOpen');
    if (!sound) { toggle.disabled = true; open.hidden = true; return; }
    const dialog = byId('soundDialog');
    const choices = byId('soundCue');
    const status = byId('soundStatus');
    const music = byId('musicToggle');
    const groups = new Map();
    for (const entry of window.multiplierSound.catalog) {
      if (!groups.has(entry.group)) {
        const group = document.createElement('optgroup');
        group.label = entry.group;
        choices.append(group);
        groups.set(entry.group, group);
      }
      groups.get(entry.group).append(new Option(entry.label, entry.id));
    }
    choices.value = 'launch';

    function updateButtons() {
      toggle.textContent = sound.enabled ? '音效开' : '音效关';
      toggle.setAttribute('aria-pressed', String(sound.enabled));
      music.textContent = sound.musicEnabled ? '音乐开' : '音乐关';
      music.setAttribute('aria-pressed', String(sound.musicEnabled));
    }

    for (const [id, value, setter] of [['soundVolume', sound.volume, sound.setVolume], ['musicVolume', sound.musicVolume, sound.setMusicVolume]]) {
      const slider = byId(id);
      const label = byId(`${id}Value`);
      slider.value = Math.round(value * 100);
      label.value = `${slider.value}%`;
      slider.addEventListener('input', () => {
        setter(Number(slider.value) / 100);
        label.value = `${slider.value}%`;
      });
      slider.addEventListener('change', () => { if (id === 'musicVolume' && sound.musicEnabled) sound.unlock(); });
    }

    updateButtons();
    toggle.addEventListener('click', () => {
      sound.setEnabled(!sound.enabled);
      updateButtons();
      if (sound.enabled) { sound.unlock(); playSound('select'); }
    });
    music.addEventListener('click', () => {
      sound.setMusicEnabled(!sound.musicEnabled);
      updateButtons();
      if (sound.musicEnabled) sound.unlock();
    });
    open.addEventListener('click', () => {
      status.textContent = '';
      dialog.showModal();
    });
    byId('soundClose').addEventListener('click', () => dialog.close());
    dialog.addEventListener('close', () => sound.stopPreview());
    byId('soundPlay').addEventListener('click', () => {
      if (!sound.enabled || sound.volume === 0) {
        status.textContent = sound.enabled ? '请先调高音效音量。' : '请先开启顶部的音效开关。';
        return;
      }
      sound.unlock();
      status.textContent = sound.play(choices.value, { preview: true, strength: .88 }) ? `试听 ${choices.selectedOptions[0].textContent}` : '当前浏览器暂时无法播放。';
    });
  }
  setupSoundControls();
  document.addEventListener('keydown', (event) => {
    if (display.portrait || event.target.closest('button, input, select') || document.querySelector('dialog[open]')) return;
    if (event.code === 'Space') {
      if (phase !== 'aim' && phase !== 'player') return;
      event.preventDefault();
      if (!event.repeat) {
        if (phase === 'player') activateSkill();
        else firePlayer();
      }
    } else if (phase === 'aim' && selected !== 'guard' && !pendingLaunch && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) {
      event.preventDefault();
      const angleDelta = Number(event.key === 'ArrowRight') - Number(event.key === 'ArrowLeft');
      const powerDelta = Number(event.key === 'ArrowUp') - Number(event.key === 'ArrowDown');
      changeAim(aim.angle + angleDelta, aim.power + powerDelta);
    }
  });

  let previous = performance.now();
  let accumulator = 0;
  function frame(now) {
    if (display.portrait) {
      accumulator = 0;
    } else {
      accumulator += Math.min(.06, (now - previous) / 1000);
      while (accumulator >= fixedStep) {
        step(fixedStep);
        accumulator -= fixedStep;
      }
      draw(reducedMotion ? 0 : now / 1000);
    }
    previous = now;
    requestAnimationFrame(frame);
  }
  async function initialize() {
    try {
      if (!archive) throw new Error('assets/catalog.js');
      const [initialScene, images] = await Promise.all([
        loadScene(2),
        Promise.all(Object.entries(commonArt).map(async ([key, path]) => [key, await loadImage(path)]))
      ]);
      Object.assign(art, Object.fromEntries(images));
      scene = initialScene.art;
      buildLoadout();
      levels.forEach((item, index) => levelSelect.add(new Option(levelLabel(item, index), index)));
      levelSelect.disabled = false;
      sceneNames.forEach((name, index) => sceneSelect.add(new Option(name, index + 1)));
      sceneSelect.value = '2';
      paintSky();
      startGame();
      previous = performance.now();
      requestAnimationFrame(frame);
    } catch (error) {
      launchButton.textContent = '载入失败';
      hint.textContent = '找不到游戏素材，请将 assets 文件夹和游戏 HTML 放在同一目录。';
      console.error(error);
    }
  }
  initialize();
})();
