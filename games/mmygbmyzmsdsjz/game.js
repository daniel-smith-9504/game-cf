'use strict';

const WIDTH = 440;
const PLAYER_Z = 0.85;
const LEFT_X = -108;
const RIGHT_X = 108;
const CARGO_Z = 0.57;
const CARGO_VALUE_PER_POINT = 10000;
const MAX_X = 137;
const WALL_Z = 0.545;
const CRATE_LEAD = 0.067;
const NEXT_CACHE_DELAY = .65;
const BOSS_MELEE_Z = PLAYER_Z - 0.092;
const BOSS_SWING_TIME = 0.22;
const BEST_SCORE_KEY = 'grayline.endless.bestScore';
const SHOTS = [
  { name: 'G18', skin: '石灰', power: 1, interval: 0.24, color: '#e2e9ca' },
  { name: 'SMG-45', skin: '苔纹', power: 1.76, interval: 0.22, color: '#a7dfb2' },
  { name: 'M4A1', skin: '碎岩', power: 2.38, interval: 0.20, color: '#b3e2ef' },
  { name: 'M249', skin: '风蚀', power: 3.06, interval: 0.18, color: '#f9d091' },
  { name: 'PKM', skin: '赤铁', power: 3.8, interval: 0.16, color: '#ffa87e' },
];
const LOOT = [
  { name: '精炼金锭', value: 980000 },
  { name: '相控阵核心', value: 1360000 },
  { name: '雪脊蓝钻', value: 2250000 },
  { name: '鎏金鹰像', value: 3400000 },
  { name: '星图数据盒', value: 5600000 },
  { name: '星炉原型芯', value: 9200000 },
  { name: '压印金币箱', value: 1520000 },
  { name: '显微阵列', value: 2980000 },
  { name: '赤环机芯', value: 4150000 },
  { name: '冻光棱镜', value: 6680000 },
  { name: '灰塔密令盒', value: 7800000 },
  { name: '铂星罗盘', value: 10600000 },
  { name: '铱合金陀螺', value: 5340000 },
  { name: '烬火样本匣', value: 12800000 },
  { name: '黑曜存储阵列', value: 16600000 },
];
const SECTOR_CARGO = [[0,6,8], [1,7,9], [2,8,10], [3,12,11], [4,9,13], [5,13,14]];
const WALL_COLORS = ['#b0d79b', '#d7b577', '#94c9bb', '#b9acc9', '#e9a284'];
// Walls list their durability and number of bonus panels. Waves list crate HP,
// troop count, troop HP, speed, and time before the formation starts advancing.
const LEVELS = [
  {
    name: '雾港栈桥', walls: [[9, 14], [57, 9], [145, 7]],
    waves: [[22, 14, 8, 0.101, 3.4], [58, 22, 15, 0.109, 1.65]],
    cargoHealth: 190, boss: { hp: 1480, recovery: 1.74, reach: 29 },
  },
  {
    name: '红砂货场', walls: [[14, 16], [72, 9], [175, 8]],
    waves: [[31, 16, 10, 0.109, 3.1], [77, 26, 19, 0.119, 1.50]],
    cargoHealth: 255, boss: { hp: 2300, recovery: 1.61, reach: 31 },
  },
  {
    name: '冷峰中继站', walls: [[15, 18], [80, 10], [200, 8], [340, 7]],
    waves: [[35, 18, 12, 0.114, 2.95], [89, 25, 21, 0.121, 1.60], [155, 31, 31, 0.127, 1.35]],
    cargoHealth: 320, boss: { hp: 3750, recovery: 1.44, reach: 33 },
  },
  {
    name: '沉渠闸站', walls: [[19, 19], [88, 10], [225, 9], [400, 7]],
    waves: [[42, 18, 12, 0.118, 3.8], [103, 26, 23, 0.130, 1.85], [188, 34, 35, 0.139, 1.40]],
    cargoHealth: 395, boss: { hp: 5100, recovery: 1.30, reach: 35 },
  },
  {
    name: '针叶封锁区', walls: [[20, 21], [98, 11], [255, 9], [440, 8], [635, 6]],
    waves: [[47, 19, 12, 0.121, 3.8], [120, 28, 25, 0.134, 1.8], [211, 37, 39, 0.143, 1.25], [300, 42, 48, 0.149, 1.10]],
    cargoHealth: 500, boss: { hp: 7400, recovery: 1.18, reach: 36 },
  },
  {
    name: '深井掩体', walls: [[25, 22], [114, 11], [285, 9], [495, 8], [730, 7]],
    waves: [[53, 20, 13, 0.125, 3.8], [132, 30, 27, 0.138, 1.8], [240, 39, 43, 0.147, 1.25], [360, 46, 55, 0.156, 0.97]],
    cargoHealth: 650, boss: { hp: 9800, recovery: 1.07, reach: 37 },
  },
];

const ui = Object.fromEntries([
  'field', 'wave', 'squad', 'weapon', 'shield', 'shield-value', 'notice', 'hint',
  'sound', 'pause', 'overlay', 'panel-title', 'panel-description', 'guide',
  'results', 'result-sector', 'result-kills', 'result-bosses', 'result-haul',
  'hud-score', 'scorecard', 'result-score', 'result-best', 'result-combat-score', 'result-boss-score', 'result-cargo-score',
  'primary', 'restart', 'controls', 'hud-sector', 'hud-haul', 'hud-pending', 'hud-pending-value',
  'hud-skin', 'gun-image', 'loadout',
].map(id => [id, document.getElementById(id)]));
const hud = document.querySelector('.hud');
const screen = ui.field.getContext('2d');
const scene = document.createElement('canvas');
const ctx = scene.getContext('2d');
const terrain = document.createElement('canvas');
const textLayer = [];
const gunImages = gunSprites.map(sprite => sprite.toDataURL());
const battleAudio = createBattleAudio();
const toyFeatures = createToyFeatures();
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const keys = new Set();
const moveKeys = new Set(['ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD']);
let state;
let viewportHeight = 760;
let pointer = null;
let lastFrame = 0;
let terrainKey = '';
let bestScore = readBestScore();

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const formationRadius = count => clamp(5 + Math.sqrt(count) * 4.95, 10, 53);
const numberFormat = new Intl.NumberFormat('zh-CN');
const estimate = value => numberFormat.format(value / 10000) + '万';
const scoreTotal = ({ combat, boss, cargo }) => combat + boss + cargo;

function readBestScore() {
  try {
    const value = Number(localStorage.getItem(BEST_SCORE_KEY));
    if (Number.isSafeInteger(value) && value >= 0) return value;
  } catch {
    // A local file can run in a browser with storage disabled.
  }
  return 0;
}

function recordBestScore() {
  const score = scoreTotal(state.score);
  if (score <= bestScore) return;
  bestScore = score;
  try {
    localStorage.setItem(BEST_SCORE_KEY, String(score));
  } catch {
    // The best score still remains available until the page is closed.
  }
}

function reset() {
  state = {
    mode: 'ready',
    clock: 0,
    player: { x: LEFT_X, target: LEFT_X, count: 1, weapon: 0, tuning: 0, shield: 0, flash: 0 },
    clearedValue: 0,
    score: { combat: 0, boss: 0, cargo: 0 },
    kills: 0,
    bosses: 0,
    wavesStarted: 0,
    bullets: [],
    pickups: [],
    particles: [],
    labels: [],
    shotsIn: 0,
    volley: 0,
    noticeUntil: 0,
    haveMoved: false,
  };
  enterSector(0);
}

function enterSector(sector) {
  const level = sector % LEVELS.length;
  const config = LEVELS[Math.min(sector, LEVELS.length - 1)];
  const wallScale = 1 + sector * .19;
  const gates = config.walls.map(([hp, count], index) => ({
    hp: Math.round(hp * wallScale), count, gain: index + 1 + Math.floor(sector / 4), color: WALL_COLORS[index],
  }));
  state.sector = sector;
  state.level = level;
  state.config = config;
  state.difficulty = 1 + sector * .30 + Math.max(0, sector - 4) ** 1.32 * .15;
  state.left = { gates, tier: 0, hp: gates[0].hp, remaining: gates[0].count, next: 0, flash: 0 };
  state.cargo = { pendingValue: 0, opened: 0, openedAt: -Infinity, lastItem: null, crate: makeCargoCrate(0) };
  state.boss = null;
  state.nextStage = null;
  state.bullets.length = 0;
  state.pickups.length = 0;
  state.labels.length = 0;
  state.particles.length = 0;
  beginWave(0);
  if (sector) {
    const threat = sector === 1 ? ' · 冲锋兵来袭' : sector === 2 ? ' · 敌人开始绕侧' : '';
    announce('区域 ' + (sector + 1) + ' · ' + LEVELS[level].name + threat, 2.1);
  }
}

function makeCargoCrate(opened) {
  const { sector, level, config } = state;
  const choices = SECTOR_CARGO[level];
  const rotation = Math.floor(sector / LEVELS.length);
  const itemIndex = choices[(rotation + opened) % choices.length];
  const item = LOOT[itemIndex];
  const tier = Math.min(opened, 2);
  const armor = 1.5 + tier * 1.34 + Math.max(0, opened - 2) * .22;
  const hp = Math.round(config.cargoHealth * (1 + sector * .19) *
    (armor + .18 * Math.sqrt(item.value / LOOT[0].value)));
  return {
    hp, maxHp: hp, item, itemIndex, flash: 0,
    troops: Math.round((8 + sector * 2) * [.67, .40, .29][tier]),
    shield: Math.round((10 + sector * 2) * [.64, .44, .35][tier]),
  };
}

function activeCargoCrate() {
  const { boss, cargo } = state;
  if (boss?.hp !== 0 && (cargo.opened === 0 || toyFeatures.unlimited)) return cargo.crate;
  return null;
}

function beginWave(index) {
  const { sector, difficulty } = state;
  const [supply, baseCount, hp, speed, delay] = state.config.waves[index];
  const count = Math.min(88, baseCount + Math.max(0, sector - 3) * 3);
  const columns = sector >= 6 ? 7 : index >= 2 || sector >= 3 ? 6 : index === 0 ? 4 : 5;
  const rowDepth = Math.min(.045, .35 / Math.ceil(count / columns));
  const armorEvery = Math.max(3, 9 - sector - index);
  const front = 0.31;
  state.wavesStarted++;
  state.round = index;
  state.wave = {
    start: state.clock,
    delay: Math.max(.45, delay / (1 + Math.max(0, sector - 3) * .10)),
    speed: Math.min(.265, speed * (1 + sector * .026)),
    front,
    sway: Math.min(54, sector * 5 + index * 3),
    supply: {
      hp: Math.round(supply * (1 + sector * .18)), x: 0, z: front + CRATE_LEAD, flash: 0,
      tier: Math.min(SHOTS.length - 1, state.wavesStarted),
    },
    enemies: Array.from({ length: count }, (_, i) => {
      const row = Math.floor(i / columns);
      const column = i % columns;
      const armor = sector + index >= 2 && (i + index) % armorEvery === 2;
      const runner = !armor && sector >= 1 && (i % Math.max(4, 11 - sector) === 0);
      const raider = !armor && !runner && sector >= 2 && (i + index) % Math.max(4, 11 - sector) === 1;
      const x = (column - (columns - 1) / 2) * 17 + (row % 2) * 4 - 2;
      return {
        x,
        z: front - row * rowDepth,
        slot: x,
        hp: Math.round(hp * difficulty * (armor ? 1.75 + Math.min(.65, sector * .047) : runner ? .78 : 1 + (i % 3) * .08)),
        hit: 0,
        armor, runner, raider,
        pace: runner ? Math.min(1.78, 1.24 + sector * .047) : armor ? .94 : 1,
        loss: (armor ? 2 : 1) + Math.floor((sector + index) / 2.4),
        flank: raider ? (column < columns / 2 ? -1.65 : 1.65) : i % 7 === 0 ? 1 : i % 7 === 2 ? -1 : 0,
      };
    }),
  };
  if (index > 0) announce('第 ' + (index + 1) + ' 波来袭');
  updateHud();
}

function startBoss() {
  const hp = Math.round(state.config.boss.hp * state.difficulty);
  state.boss = { hp, maxHp: hp, x: 0, z: .20, flash: 0, next: state.clock, swungAt: -Infinity, gait: 0 };
  announce('重装指挥官 · 靠近即攻击', 2.1);
  updateHud();
  battleAudio.play('boss');
}

function announce(message, duration = 2) {
  ui.notice.textContent = message;
  ui.notice.hidden = false;
  state.noticeUntil = state.clock + duration;
}

function updateHud() {
  const { player, sector, level, config, round, boss } = state;
  const phase = boss ? '重装指挥官' : '波次 ' + (round + 1) + '/' + config.waves.length;
  ui.wave.textContent = '区域 ' + (sector + 1) + ' · ' + phase;
  ui['hud-sector'].textContent = LEVELS[level].name;
  ui.squad.textContent = player.count;
  ui.weapon.textContent = SHOTS[player.weapon].name;
  ui['hud-skin'].textContent = SHOTS[player.weapon].skin + (player.tuning ? ' +' + player.tuning : '');
  if (ui['gun-image'].src !== gunImages[player.weapon]) ui['gun-image'].src = gunImages[player.weapon];
  ui['hud-haul'].textContent = estimate(state.clearedValue);
  ui['hud-pending'].hidden = state.cargo.pendingValue === 0;
  ui['hud-pending-value'].textContent = estimate(state.cargo.pendingValue);
  ui.shield.hidden = player.shield <= 0;
  ui['shield-value'].textContent = player.shield;
  updateScoreHud();
}

function updateScoreHud() {
  ui['hud-score'].textContent = numberFormat.format(scoreTotal(state.score));
}

function setMode(mode, focus = true) {
  state.mode = mode;
  battleAudio.setPaused(mode === 'paused');
  const playing = mode === 'playing';
  ui.overlay.hidden = playing;
  hud.hidden = !playing;
  ui.loadout.hidden = !playing;
  ui.hint.hidden = !playing || state.haveMoved;
  ui.notice.hidden = !playing || state.clock >= state.noticeUntil;
  const ready = mode === 'ready';
  const paused = mode === 'paused';
  ui.guide.hidden = !ready;
  ui.controls.hidden = !ready;
  ui.restart.hidden = !paused;
  ui.results.hidden = ready || paused || playing;
  ui.scorecard.hidden = mode !== 'lost';
  ui.overlay.dataset.mode = mode;
  if (playing) {
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    return;
  }
  keys.clear();
  clearPointer();
  ui['panel-title'].textContent = ready ? '三角洲灰线行动' : paused ? '已暂停' : '小队全灭';
  const location = '区域 ' + (state.sector + 1) + ' · ' + LEVELS[state.level].name;
  ui['panel-description'].textContent = ready ? '无尽行动 · 携带装备深入封锁区。' : location;
  ui.primary.textContent = ready ? '部署小队' : paused ? '继续游戏' : '重新部署';
  if (mode === 'lost') {
    ui['result-sector'].textContent = state.sector + 1;
    ui['result-kills'].textContent = numberFormat.format(state.kills);
    ui['result-bosses'].textContent = numberFormat.format(state.bosses);
    ui['result-haul'].textContent = estimate(state.clearedValue);
    ui['result-score'].textContent = numberFormat.format(scoreTotal(state.score));
    ui['result-best'].textContent = numberFormat.format(bestScore);
    for (const kind of ['combat', 'boss', 'cargo']) {
      ui['result-' + kind + '-score'].textContent = numberFormat.format(state.score[kind]);
    }
  }
  if (focus) ui.primary.focus();
}

function startRun() {
  reset();
  setMode('playing');
  announce('区域 1 · 雾港栈桥｜撞墙收增援', 2.6);
  const run = state;
  void battleAudio.unlock().then(() => {
    if (state === run && state.mode === 'playing') battleAudio.play('deploy');
  });
  void toyFeatures.verifySupport();
}

function addUnits(amount) {
  state.player.count += amount;
  updateHud();
}

function damagePlayer(amount) {
  const player = state.player;
  const absorbed = Math.min(player.shield, amount);
  player.shield -= absorbed;
  const losses = Math.min(player.count, amount - absorbed);
  player.count -= losses;
  player.flash = 0.34;
  floating(player.x, PLAYER_Z, losses ? '−' + losses : '格挡', losses ? '#ffabaf' : '#98ffd8');
  sparks(player.x, PLAYER_Z, losses ? '#fb787b' : '#93ffcd', 15);
  battleAudio.play(losses ? 'hurt' : 'shield', { pan: player.x / MAX_X * .48 });
  updateHud();
  if (player.count <= 0) {
    battleAudio.play('defeat');
    state.score.cargo = Math.floor(state.clearedValue / CARGO_VALUE_PER_POINT);
    recordBestScore();
    setMode('lost');
    toyFeatures.submitFinishedRun(state, scoreTotal(state.score));
  }
}

function updatePlayer(dt) {
  const { player } = state;
  const direction = Number(keys.has('KeyD') || keys.has('ArrowRight')) -
    Number(keys.has('KeyA') || keys.has('ArrowLeft'));
  if (direction) {
    player.target = clamp(player.target + direction * 228 * dt, -MAX_X, MAX_X);
    markMoved();
  }
  player.x += (player.target - player.x) * Math.min(1, 15 * dt);
  player.flash = Math.max(0, player.flash - dt);
  state.shotsIn -= dt;
  if (state.shotsIn <= 0) fire();
}

function updateReinforcements(dt) {
  const { left } = state;
  left.flash = Math.max(0, left.flash - dt);
  const gate = left.gates[left.tier];
  if (!gate || left.hp > 0 || state.clock < left.next) return;
  if (left.remaining > 0) {
    state.pickups.push({
      kind: 'wall', x: LEFT_X, z: WALL_Z, width: 40, speed: 0.48, gain: gate.gain, color: gate.color,
    });
    left.remaining--;
    left.next = state.clock + 0.115;
  } else {
    const next = left.gates[++left.tier];
    left.hp = next?.hp ?? 0;
    left.remaining = next?.count ?? 0;
  }
}

function updatePickups(dt) {
  const { pickups, player } = state;
  let active = 0;
  for (const pickup of pickups) {
    pickup.z += pickup.speed * dt;
    if (!pickup.passed && pickup.z >= PLAYER_Z) {
      pickup.passed = true;
      const reach = pickup.width + formationRadius(player.count) * 0.55;
      if (Math.abs(player.x - pickup.x) <= reach) {
        collectPickup(pickup);
        continue;
      }
      if (pickup.kind === 'weapon') announce('武器滑出了战场', 1.35);
    }
    if (pickup.z <= 1.09) pickups[active++] = pickup;
  }
  pickups.length = active;
}

function collectPickup(pickup) {
  const { player } = state;
  if (pickup.kind === 'wall') {
    addUnits(pickup.gain);
    floating(pickup.x, PLAYER_Z, '+' + pickup.gain, pickup.color, true);
    sparks(pickup.x, PLAYER_Z, pickup.color, 6);
    battleAudio.play('pickup', { pan: -.36 });
    return;
  }
  const tuning = player.weapon === SHOTS.length - 1 && pickup.tier === player.weapon;
  if (tuning) player.tuning++;
  else player.weapon = Math.max(player.weapon, pickup.tier);
  const weapon = SHOTS[player.weapon];
  floating(pickup.x, PLAYER_Z, tuning ? '火力 +' + player.tuning : weapon.name, weapon.color);
  sparks(pickup.x, PLAYER_Z, weapon.color, 16);
  announce(tuning ? '火力强化 · ' + weapon.name + ' +' + player.tuning :
    '已拾取 · ' + weapon.name + '「' + weapon.skin + '」');
  updateHud();
  battleAudio.play('upgrade');
}

function fire() {
  const { player } = state;
  const weapon = SHOTS[player.weapon];
  battleAudio.play('shot', {
    weapon: player.weapon,
    pan: player.x / MAX_X * .43,
    volume: Math.min(.82, .56 + Math.sqrt(player.count) * .022),
  });
  const count = clamp(Math.ceil(Math.sqrt(player.count) * 1.38), 1, 15);
  const damage = (1.45 + Math.pow(player.count, 0.83)) * weapon.power * (1 + player.tuning * .047) / count;
  const radius = formationRadius(player.count) * 0.88;
  for (let i = 0; i < count; i++) {
    const offset = count === 1 ? 0 : (i / (count - 1) * 2 - 1) * radius;
    const launchZ = PLAYER_Z - 0.057 - 0.027 * (1 - Math.abs(offset) / radius);
    state.bullets.push({
      x: player.x + offset + (count > 3 ? Math.sin(state.volley * 2 + i) * 3 : 0),
      z: launchZ + (i % 3) * 0.012,
      damage,
      color: weapon.color,
      speed: 1.09 + (i % 3) * 0.07,
    });
  }
  state.volley++;
  state.shotsIn += weapon.interval;
}

function collision(bullet, end) {
  let result = null;
  let nearest = 2;
  const tryTarget = (type, item, x, z, width) => {
    const previousZ = item.previousZ ?? z;
    const gap = bullet.z - previousZ;
    if (gap < 0 || end > z || Math.abs(bullet.x - x) > width) return;
    const time = gap / (gap + z - end || 1);
    if (time >= nearest) return;
    nearest = time;
    result = { type, item, z: bullet.z + (end - bullet.z) * time };
  };
  const { left, cargo, wave, boss } = state;
  if (left.hp > 0) tryTarget('left', left, LEFT_X, WALL_Z, 48);
  const crate = activeCargoCrate();
  if (crate && state.clock - cargo.openedAt >= NEXT_CACHE_DELAY) {
    tryTarget('cargo', crate, RIGHT_X, CARGO_Z, 37);
  }
  if (wave) {
    for (const enemy of wave.enemies) {
      if (enemy.hp > 0) tryTarget('enemy', enemy, enemy.x, enemy.z, enemy.armor ? 13 : 10);
    }
    if (wave.supply.hp > 0) tryTarget('supply', wave.supply, wave.supply.x, wave.supply.z, 42);
  }
  if (boss?.hp > 0) tryTarget('boss', boss, boss.x, boss.z, 49);
  return result;
}

function updateBullets(dt) {
  let active = 0;
  for (const bullet of state.bullets) {
    const end = bullet.z - dt * bullet.speed;
    const hit = collision(bullet, end);
    if (hit) {
      hitTarget(hit, bullet);
      if (state.mode !== 'playing') return;
    } else if (end > -0.045) {
      bullet.z = end;
      state.bullets[active++] = bullet;
    }
  }
  state.bullets.length = active;
}

function hitTarget({ type, item, z }, bullet) {
  if (item.hp <= 0 || (type === 'cargo' && item !== activeCargoCrate())) return;
  item.hp = Math.max(0, item.hp - bullet.damage);
  if (type === 'enemy') item.hit = 0.09;
  else item.flash = 0.13;
  if (state.particles.length < 170) sparks(bullet.x, z, bullet.color, 1);
  if (item.hp > 0) {
    if (type !== 'enemy' || item.armor) {
      battleAudio.play('metal', { pan: bullet.x / MAX_X * .42, volume: .51 });
    }
    return;
  }
  sparks(bullet.x, z, bullet.color, 15);
  switch (type) {
    case 'left':
      item.next = state.clock + 0.06;
      battleAudio.play('barrier', { pan: -.42 });
      break;
    case 'cargo': {
      state.cargo.opened++;
      state.cargo.openedAt = state.clock;
      state.cargo.lastItem = item.itemIndex;
      state.cargo.crate = makeCargoCrate(state.cargo.opened);
      state.cargo.pendingValue += item.item.value;
      const { troops, shield } = item;
      state.player.shield += shield;
      addUnits(troops);
      floating(state.player.x, PLAYER_Z, '+' + estimate(item.item.value), '#ffc384');
      announce(item.item.name + '入包 · ' + estimate(item.item.value) + '待撤', 2.4);
      battleAudio.play('loot', { pan: .36 });
      break;
    }
    case 'enemy':
      state.kills++;
      state.score.combat += item.armor ? 35 : item.raider ? 25 : item.runner ? 20 : 10;
      updateScoreHud();
      break;
    case 'supply':
      state.pickups.push({
        kind: 'weapon', x: item.x, z: item.z, speed: 0.59, width: 20,
        tier: item.tier, color: SHOTS[item.tier].color,
      });
      announce('补给箱破裂 · 接住武器', 1.6);
      battleAudio.play('crate', { pan: item.x / MAX_X * .4 });
      break;
    case 'boss': {
      state.bosses++;
      const bossPoints = 320 + 80 * state.sector;
      const evacuated = state.cargo.pendingValue;
      state.score.boss += bossPoints;
      state.clearedValue += evacuated;
      state.cargo.pendingValue = 0;
      updateHud();
      state.nextStage = state.clock + 1.35;
      const cargoNote = evacuated ? ' · 已撤 ' + estimate(evacuated) : '';
      announce('区域突破 +' + numberFormat.format(bossPoints) + cargoNote, 1.35);
      battleAudio.play(evacuated ? 'extract' : 'clear');
      break;
    }
  }
}

function updateWave(dt) {
  const { wave, player } = state;
  const age = state.clock - wave.start;
  const moving = Math.max(0, age - wave.delay);
  const lineX = Math.sin(moving * 1.7 + state.round) * wave.sway * Math.min(1, moving * 2);
  const advance = Math.min(dt, moving) * wave.speed;
  wave.front += advance;
  const { supply } = wave;
  supply.previousZ = supply.z;
  supply.z = wave.front + CRATE_LEAD;
  supply.x = lineX;
  supply.flash = Math.max(0, supply.flash - dt);
  const spread = clamp((wave.front - .46) * (70 + state.sector * 21), 0, Math.min(72, 35 + state.sector * 8));

  let active = 0;
  for (const enemy of wave.enemies) {
    if (enemy.hp <= 0) continue;
    enemy.previousZ = enemy.z;
    enemy.z += advance * enemy.pace;
    const sweep = enemy.raider && moving > 0 ? Math.sin(moving * 4.2 + enemy.slot) * Math.min(12, moving * 5) : 0;
    enemy.x = clamp(lineX + enemy.slot + enemy.flank * spread + sweep, -MAX_X, MAX_X);
    enemy.hit = Math.max(0, enemy.hit - dt);
    if (enemy.z >= PLAYER_Z - 0.018 && enemy.z <= PLAYER_Z + 0.062 &&
        Math.abs(enemy.x - player.x) < formationRadius(player.count) + 7) {
      damagePlayer(enemy.loss);
      if (state.mode !== 'playing') return;
      continue;
    }
    if (enemy.z > 1.04) {
      if (!wave.leaked) announce('敌人突破防线 · 小队减员', 1.8);
      wave.leaked = true;
      damagePlayer(1 + Number(enemy.armor) + Math.floor(state.sector / 5));
      if (state.mode !== 'playing') return;
      continue;
    }
    wave.enemies[active++] = enemy;
  }
  wave.enemies.length = active;
  if (active === 0 && (supply.hp <= 0 || supply.z > 1.04) &&
      !state.pickups.some(pickup => pickup.kind === 'weapon' && !pickup.passed)) {
    state.wave = null;
    state.nextStage = state.clock + Math.max(.54, 1.45 - state.sector * .08);
  }
}

function updateBoss(dt) {
  const { boss, player, sector } = state;
  if (boss.hp <= 0) return;
  const { reach, recovery } = state.config.boss;
  const enraged = sector >= 3 && boss.hp <= boss.maxHp * .42;
  boss.previousZ = boss.z;
  boss.flash = Math.max(0, boss.flash - dt);
  if (state.clock - boss.swungAt < .1) return;

  const speed = Math.min(166, (57 + sector * 9) * (enraged ? 1.2 : 1));
  const sideStep = clamp(player.x - boss.x, -speed * dt, speed * dt);
  boss.x += sideStep;
  boss.z = Math.min(BOSS_MELEE_Z, boss.z + Math.min(.35, .17 + sector * .014) * dt);
  if (Math.abs(sideStep) > .01 || boss.z > boss.previousZ) {
    const previousStep = Math.floor(boss.gait / Math.PI);
    boss.gait += (12 + Math.min(sector, 9)) * dt;
    if (Math.floor(boss.gait / Math.PI) > previousStep) {
      battleAudio.play('step', { pan: boss.x / MAX_X * .39, volume: .34 + boss.z * .49 });
    }
  }
  const meleeReach = Math.min(48, reach + Math.max(0, sector - 5));
  if (boss.z >= BOSS_MELEE_Z && state.clock >= boss.next && Math.abs(player.x - boss.x) <= meleeReach) {
    boss.swungAt = state.clock;
    boss.next = state.clock + Math.max(.48, recovery / (1 + sector * .055) * (enraged ? .68 : 1));
    const damage = Math.max(7 + sector * 2, Math.ceil(player.count * Math.min(.56, .21 + sector * .021)));
    battleAudio.play('melee', { pan: boss.x / MAX_X * .48 });
    sparks(player.x, PLAYER_Z, '#ff996c', 23);
    damagePlayer(damage);
  }
}

function update(dt) {
  state.clock += dt;
  if (state.clock >= state.noticeUntil) ui.notice.hidden = true;
  if (state.clock > 9) ui.hint.hidden = true;
  updatePlayer(dt);
  updateReinforcements(dt);
  updatePickups(dt);
  const crate = activeCargoCrate();
  if (crate) crate.flash = Math.max(0, crate.flash - dt);
  if (state.wave) updateWave(dt);
  if (state.boss) updateBoss(dt);
  if (state.mode !== 'playing') return;
  updateBullets(dt);
  if (state.mode !== 'playing') return;
  if (state.nextStage !== null && state.clock >= state.nextStage) {
    state.nextStage = null;
    if (state.boss?.hp === 0) enterSector(state.sector + 1);
    else if (state.round + 1 < state.config.waves.length) beginWave(state.round + 1);
    else startBoss();
  }

  for (const p of state.particles) {
    p.life -= dt;
    p.x += p.dx * dt;
    p.y += p.dy * dt;
    p.dy += 88 * dt;
  }
  for (const label of state.labels) label.life -= dt;
  state.particles = state.particles.filter(p => p.life > 0);
  state.labels = state.labels.filter(label => label.life > 0);
}

// All game art is drawn here. The simulation above only uses world coordinates.
function project(x, z) {
  const scale = 0.32 + 0.92 * z;
  return {
    x: WIDTH / 2 + x * scale,
    y: viewportHeight * (0.125 + 0.92 * z * (0.58 + 0.42 * z) - 0.10 * Math.pow(clamp(z, 0, 1), 3)),
    scale,
  };
}

function polygon(points, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (const point of points.slice(1)) ctx.lineTo(point.x, point.y);
  ctx.closePath();
  ctx.fill();
}

function ground(x1, z1, x2, z2, color) {
  polygon([project(x1, z1), project(x2, z1), project(x2, z2), project(x1, z2)], color);
}

function box(x, y, w, h, radius, color, outline) {
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') ctx.roundRect(x, y, w, h, radius);
  else ctx.rect(x, y, w, h);
  ctx.fillStyle = color;
  ctx.fill();
  if (outline) {
    ctx.lineWidth = 1;
    ctx.strokeStyle = outline;
    ctx.stroke();
  }
}

function oval(x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
  ctx.fill();
}

function caption(text, x, y, color = '#f5fbff', size = 16, outlined = false) {
  textLayer.push({ text, x, y, color, size, outlined, alpha: ctx.globalAlpha });
}

function present() {
  screen.drawImage(scene, 0, 0, WIDTH, viewportHeight);
  screen.textAlign = 'center';
  screen.textBaseline = 'middle';
  screen.lineJoin = 'round';
  screen.lineWidth = 3;
  screen.strokeStyle = '#15201b';
  for (const label of textLayer) {
    screen.globalAlpha = label.alpha;
    screen.font = '800 ' + label.size + 'px "Microsoft YaHei", "PingFang SC", system-ui, sans-serif';
    screen.fillStyle = label.color;
    if (label.outlined) screen.strokeText(label.text, label.x, label.y);
    screen.fillText(label.text, label.x, label.y);
  }
  screen.globalAlpha = 1;
}

function drawScenery() {
  const key = state.level + '/' + scene.height;
  if (terrainKey !== key) {
    paintTerrain(terrainThemes[state.level]);
    terrain.width = scene.width;
    terrain.height = scene.height;
    terrain.getContext('2d').drawImage(scene, 0, 0);
    terrainKey = key;
  } else {
    ctx.drawImage(terrain, 0, 0, WIDTH, viewportHeight);
  }
  for (const [x, label] of [[LEFT_X, '增援'], [0, '军械'], [RIGHT_X, '物资']]) {
    const { x: px, y } = project(x, 0.99);
    box(px - 31, y - 12, 62, 24, 1, '#27342ed7', '#a5b497');
    caption(label, px, y + 1, '#ecedda', 15);
  }
}

function drawQueue() {
  const { left } = state;
  const front = 0.53;
  const first = left.gates[left.tier];
  ground(LEFT_X - 45, 0.02, LEFT_X + 45, 1.11, '#192c214c');
  ground(LEFT_X - 45, 0.02, LEFT_X - 43, 1.11, '#a4b39272');
  ground(LEFT_X + 43, 0.02, LEFT_X + 45, 1.11, '#a4b39272');
  if (!first) {
    const p = project(LEFT_X, front);
    caption('增援到齐', p.x, p.y - 4, '#a4f7d6', 15, true);
    return;
  }
  const displayed = [];
  for (let tier = left.tier; tier < Math.min(left.tier + 3, left.gates.length); tier++) {
    const group = left.gates[tier];
    const visible = tier === left.tier ? Math.min(left.remaining, 12) : Math.min(group.count, 8);
    for (let i = 0; i < visible && displayed.length < 19; i++) displayed.push(group);
  }
  for (let i = displayed.length - 1; i >= 0; i--) {
    panelBlock(LEFT_X, front - i * 0.026, 40, 0.022, 16, displayed[i].color);
  }
  for (let i = 2; i < displayed.length; i += 3) {
    const z = front - i * 0.026;
    const near = project(LEFT_X, z);
    const far = project(LEFT_X, z - 0.022);
    caption('+' + displayed[i].gain, near.x, (near.y + far.y) * 0.5 - 16 * near.scale,
      '#293028', clamp((near.y - far.y) * 1.15, 9, 14));
  }
  if (left.hp > 0) {
    const p = project(LEFT_X, WALL_Z);
    const w = 96 * p.scale;
    const h = 31 * p.scale;
    box(p.x - w / 2, p.y - h, w, h, 1, left.flash ? '#77594b' : '#343b2c', first.color);
    caption(Math.ceil(left.hp), p.x, p.y - h / 2, '#fff4d7', 20);
  }
}

function panelBlock(x, z, width, depth, height, color) {
  const a = project(x - width, z - depth);
  const b = project(x + width, z - depth);
  const c = project(x + width, z);
  const d = project(x - width, z);
  const lift = height * d.scale;
  polygon([{ x: a.x, y: a.y - lift }, { x: b.x, y: b.y - lift },
    { x: c.x, y: c.y - lift }, { x: d.x, y: d.y - lift }], color);
  polygon([{ x: d.x, y: d.y - lift }, { x: c.x, y: c.y - lift }, c, d], color);
  polygon([{ x: d.x, y: d.y - lift }, { x: c.x, y: c.y - lift }, c, d], '#1a281fa5');
  const mid = project(x,z);
  ctx.fillStyle = '#33413686';
  for (const offset of [-.42,.35]) ctx.fillRect(mid.x + offset * (c.x - d.x),mid.y - lift,4 * mid.scale,lift);
}

function drawPickups() {
  const ordered = [...state.pickups].sort((a, b) => a.z - b.z);
  for (const pickup of ordered) {
    const { x, z, color } = pickup;
    const p = project(x, z);
    if (pickup.kind === 'wall') {
      panelBlock(x, z, pickup.width, 0.026, 21, color);
      caption('+' + pickup.gain, p.x, p.y - 10 * p.scale, color, 18 * p.scale, true);
    } else {
      const w = 67 * p.scale;
      const h = 37 * p.scale;
      oval(p.x, p.y, w * 0.58, 7 * p.scale, '#c1f1cc52');
      box(p.x - w / 2, p.y - h, w, h, 1, '#223633', color);
      worldSprite(gunSprites[pickup.tier], p.x, p.y - h * 0.38, 1.5 * p.scale);
      caption(SHOTS[pickup.tier].name, p.x, p.y - h * 0.12, '#f5f1d9', Math.max(12, 14 * p.scale));
    }
  }
}

function drawSupply(supply) {
  const p = project(supply.x, supply.z);
  const w = 86 * p.scale;
  const h = 36 * p.scale;
  oval(p.x, p.y + 1, w * 0.59, h * 0.29, '#15241f8f');
  terrainBlock(supply.x,supply.z,86,.036,32,supply.flash ?
    ['#718e8d','#445b5b','#b8d3cc'] : ['#37524f','#283937','#658980'],true);
  ctx.fillStyle = '#a8cab7';
  for (const side of [-1,1]) ctx.fillRect(p.x + side * w * 0.34 - 2,p.y - h * .57,5 * p.scale,7 * p.scale);
  worldSprite(gunSprites[supply.tier], p.x, p.y - h * .60, p.scale);
  caption(Math.ceil(supply.hp), p.x, p.y - h * 0.30, '#ebf2d8', 17, true);
}

function drawCargo() {
  const { opened, openedAt, lastItem } = state.cargo;
  const crate = activeCargoCrate();
  const progress = clamp((state.clock - openedAt) / NEXT_CACHE_DELAY, 0, 1);
  const z = CARGO_Z - (1 - progress) * .105;
  const p = project(RIGHT_X, z);
  const w = 82 * p.scale;
  const h = 57 * p.scale;
  const tier = Math.min(opened, 2);
  const color = ['#fba88a', '#ffbb79', '#ff8b7a'][tier];
  terrainBlock(RIGHT_X,CARGO_Z + .009,96,.068,9,['#45493f','#292d27','#7d8070']);
  if (!crate) {
    terrainBlock(RIGHT_X,CARGO_Z,79,.049,21,['#4d5146','#30352e','#777e6f'],true);
    const pad = project(RIGHT_X, CARGO_Z);
    const status = state.boss?.hp === 0 ? '等待下一区域' : '本区物资已领取';
    caption(status, pad.x, pad.y - 27, '#c7f0a7', 15, true);
  } else {
    const { item } = crate;
    oval(p.x, p.y + 5, w * .63, h * .21, '#162824ae');
    terrainBlock(RIGHT_X,z,82,.055,55,crate.flash ?
      ['#aa7262','#784f46','#d49a77'] : ['#65443d','#462e2b','#8a5243'],true);
    for (let band = 0; band <= tier; band++) {
      ctx.fillStyle = color;
      ctx.fillRect(p.x - w * (.43 - band * .073),p.y - h * .66,3,h * .29);
      ctx.fillRect(p.x + w * (.39 - band * .073),p.y - h * .66,3,h * .29);
    }
    worldSprite(lootSprites[crate.itemIndex],p.x,p.y - h * .42,2.55 * p.scale);
    const cardX = p.x + 24;
    const cardY = p.y - h - 93;
    box(cardX - 67,cardY,134,78,1,'#252721','#a66d57');
    box(cardX - 67,cardY,3,78,0,color);
    const label = toyFeatures.unlimited ? '无限补给 · 第 ' + (opened + 1) + ' 箱' : '本区物资 · 1 箱';
    caption(label,cardX,cardY + 11,'#c2c9aa',13);
    caption(item.name,cardX,cardY + 29,'#f1ecdc',16);
    caption('红品 · ' + estimate(item.value),cardX,cardY + 48,color,16);
    caption('兵 +' + crate.troops + ' · 盾 +' + crate.shield,cardX,cardY + 65,'#c2c9aa',13);
    const barX = p.x - w * .31;
    box(barX,p.y - 5,w * .62,3,0,'#342923');
    box(barX,p.y - 5,w * .62 * crate.hp / crate.maxHp,3,0,color);
    caption(Math.ceil(crate.hp),p.x,p.y - 16,'#fff1ce',16,true);
  }
  const fade = clamp((state.clock - openedAt) / .72,0,1);
  if (lastItem !== null && fade < 1) {
    const pad = project(RIGHT_X, CARGO_Z);
    ctx.globalAlpha = Math.min(1, (1 - fade) * 3);
    worldSprite(lootSprites[lastItem],pad.x,pad.y - 26 - fade * 44,2.8 * pad.scale);
    ctx.globalAlpha = 1;
  }
}

function drawUnit(x, y, size, team, step, weapon) {
  oval(x, y + 1, 8 * size, 3 * size, '#141e19a6');
  worldSprite(unitSprites[team], x, y - Math.abs(step) * size, 1.22 * size, step > .22);
  if (weapon != null) {
    worldSprite(gunSprites[weapon], x + 4 * size, y - 8 * size, .49 * size, step > .22);
  }
}

function drawEnemies(enemies) {
  const ordered = [...enemies].sort((a, b) => a.z - b.z);
  for (const enemy of ordered) {
    const p = project(enemy.x, enemy.z);
    const scale = p.scale * (enemy.armor ? 1.32 : 1);
    const team = enemy.hit ? 3 : enemy.armor ? 2 : enemy.runner ? 4 : enemy.raider ? 5 : 1;
    drawUnit(p.x, p.y, scale, team,
      Math.sin(state.clock * 18 * enemy.pace + enemy.slot) * 1.36);
    if (enemy.runner && p.scale >= .65) {
      ctx.fillStyle = '#ffc179';
      ctx.fillRect(p.x - 5 * p.scale, p.y - 23 * scale, 10 * p.scale, 2);
    }
  }
}

function drawPlayer() {
  const { player, clock } = state;
  const p = project(player.x, PLAYER_Z);
  const radius = formationRadius(player.count) * p.scale;
  if (player.shield > 0) {
    oval(p.x, p.y, radius * 1.22, radius * 0.68, '#8fffc92c');
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, radius * 1.22, radius * 0.68, 0, 0, Math.PI * 2);
    ctx.strokeStyle = '#9dfbd5aa';
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }
  const size = player.count < 5 ? p.scale * 1.06 : p.scale * 0.95;
  const count = Math.min(player.count, 59);
  const soldiers = Array.from({ length: count }, (_, i) => {
    const angle = i * 2.399963;
    const distance = Math.sqrt(i / count) * radius;
    return { x: p.x + Math.cos(angle) * distance, y: p.y + Math.sin(angle) * distance * 0.57 };
  }).sort((a, b) => a.y - b.y);
  const team = player.flash > 0 ? 3 : 0;
  oval(p.x, p.y + 3, radius * 1.08, radius * 0.62, '#13221a83');
  for (const [i, soldier] of soldiers.entries()) {
    drawUnit(soldier.x, soldier.y, size, team,
      Math.sin(clock * 15 + i * .7) * 1.25, player.weapon);
  }
}

function drawBoss(boss) {
  const sinceSwing = state.clock - boss.swungAt;
  const swing = boss.hp > 0 && sinceSwing < BOSS_SWING_TIME ? 1 - sinceSwing / BOSS_SWING_TIME : 0;
  const p = project(boss.x, boss.z + swing * 0.05);
  const w = 96 * p.scale;
  const h = 95 * p.scale;
  const stride = swing > 0 || boss.hp <= 0 ? 0 : Math.sin(boss.gait) * h * 0.035;
  oval(p.x,p.y + 1,w * .51,h * .13,'#18211cbd');
  const sprite = heavySprites[boss.hp <= 0 ? 2 : boss.flash || swing > .45 ? 1 : 0];
  worldSprite(sprite,p.x,p.y - Math.abs(stride),3.8 * p.scale,stride > .2);
  if (swing > .15) {
    const arm = p.x + w * .34;
    const lift = .58 - swing * .35;
    box(arm,p.y - h * lift,w * .16,h * .23,1,'#c18b5e','#342e28');
    box(arm + 2,p.y - h * lift + 2,w * .12,5,0,'#efb382');
  }
  const barWidth = Math.max(63, w * 1.21);
  const barY = p.y - h - 8;
  box(p.x - barWidth / 2, barY, barWidth, 7, 3, '#25253c', '#f0a29f');
  if (boss.hp > 0) box(p.x - barWidth / 2 + 1, barY + 1, (barWidth - 2) * boss.hp / boss.maxHp, 5, 2, '#ff8e7e');
  caption(Math.ceil(boss.hp), p.x, barY - 11, '#ffdf9f', 16, true);
}

function drawBullets() {
  ctx.lineCap = 'butt';
  for (const bullet of state.bullets) {
    const p = project(bullet.x, bullet.z);
    const tail = project(bullet.x, bullet.z + 0.024);
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - 9);
    ctx.lineTo(tail.x, tail.y - 8);
    ctx.strokeStyle = bullet.color;
    ctx.lineWidth = 2 + state.player.weapon * 0.28;
    ctx.stroke();
  }
}

function sparks(x, z, color, count) {
  if (motion.matches) count = Math.min(3, count);
  const p = project(x, z);
  for (let i = 0; i < count && state.particles.length < 240; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 15 + Math.random() * 93;
    const life = 0.12 + Math.random() * 0.29;
    state.particles.push({
      x: p.x, y: p.y - 10, dx: Math.cos(angle) * speed, dy: Math.sin(angle) * speed - 25,
      life, duration: life, color, size: 1.1 + Math.random() * 2.4,
    });
  }
}

function floating(x, z, text, color, quick = false) {
  const life = quick ? 0.47 : 1.0;
  state.labels.push({ x, z, text, color, life, duration: life });
}

function draw() {
  textLayer.length = 0;
  drawScenery();
  drawQueue();
  drawCargo();
  if (state.wave) {
    const { enemies, supply } = state.wave;
    drawEnemies(enemies.filter(enemy => enemy.z < PLAYER_Z && enemy.z <= supply.z));
    if (supply.hp > 0) drawSupply(supply);
    drawEnemies(enemies.filter(enemy => enemy.z > supply.z && enemy.z < PLAYER_Z));
  }
  if (state.boss) drawBoss(state.boss);
  drawBullets();
  drawPickups();
  drawPlayer();
  if (state.wave) drawEnemies(state.wave.enemies.filter(enemy => enemy.z >= PLAYER_Z));
  for (const p of state.particles) {
    ctx.globalAlpha = p.life / p.duration;
    ctx.fillStyle = p.color;
    ctx.fillRect(Math.round(p.x / 2) * 2, Math.round(p.y / 2) * 2, p.size * 1.6, p.size * 1.6);
  }
  for (const label of state.labels) {
    const p = project(label.x, label.z);
    ctx.globalAlpha = Math.min(1, label.life * 6);
    caption(label.text, p.x, p.y - 30 - (1 - label.life / label.duration) * 37, label.color, 17, true);
  }
  ctx.globalAlpha = 1;
  present();
}

ui.sound.setAttribute('aria-pressed', String(battleAudio.enabled));
ui.sound.addEventListener('click', async () => {
  battleAudio.setEnabled(!battleAudio.enabled);
  ui.sound.setAttribute('aria-pressed', String(battleAudio.enabled));
  if (battleAudio.enabled && await battleAudio.unlock()) battleAudio.play('toggle');
});

function togglePause() {
  if (state.mode === 'playing') setMode('paused');
  else if (state.mode === 'paused') {
    setMode('playing');
    void battleAudio.unlock();
    void toyFeatures.verifySupport();
  }
}

ui.pause.addEventListener('click', togglePause);
ui.primary.addEventListener('click', () => {
  if (state.mode === 'paused') togglePause();
  else startRun();
});
ui.restart.addEventListener('click', () => startRun());

window.addEventListener('keydown', event => {
  if (toyFeatures.modalOpen) return;
  const code = event.code;
  if (moveKeys.has(code) && state.mode === 'playing') {
    event.preventDefault();
    keys.add(code);
    return;
  }
  if (event.repeat || (code !== 'Escape' && code !== 'Space')) return;
  if (code === 'Space' && event.target instanceof HTMLButtonElement) return;
  if (state.mode === 'playing' || state.mode === 'paused') {
    event.preventDefault();
    togglePause();
  }
});
window.addEventListener('keyup', event => keys.delete(event.code));
window.addEventListener('blur', () => {
  keys.clear();
  clearPointer();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && state.mode === 'playing') setMode('paused', false);
});

function markMoved() {
  state.haveMoved = true;
  ui.hint.hidden = true;
}

ui.field.addEventListener('pointerdown', event => {
  if (state.mode !== 'playing' || pointer || event.button !== 0) return;
  event.preventDefault();
  const rect = ui.field.getBoundingClientRect();
  pointer = { id: event.pointerId, from: event.clientX, target: state.player.target, rect, dragged: false };
  ui.field.setPointerCapture(event.pointerId);
});

ui.field.addEventListener('pointermove', event => {
  if (pointer?.id !== event.pointerId) return;
  const dx = event.clientX - pointer.from;
  if (Math.abs(dx) > 6) pointer.dragged = true;
  if (!pointer.dragged) return;
  state.player.target = clamp(pointer.target + dx * WIDTH / pointer.rect.width / project(0, PLAYER_Z).scale,
    -MAX_X, MAX_X);
  markMoved();
});

ui.field.addEventListener('pointerup', event => {
  if (pointer?.id !== event.pointerId) return;
  if (!pointer.dragged && state.mode === 'playing') {
    const x = (event.clientX - pointer.rect.left) * WIDTH / pointer.rect.width - WIDTH / 2;
    state.player.target = clamp(x / project(0, PLAYER_Z).scale, -MAX_X, MAX_X);
    markMoved();
  }
  clearPointer();
});

ui.field.addEventListener('pointercancel', event => {
  if (pointer?.id === event.pointerId) clearPointer();
});
ui.field.addEventListener('lostpointercapture', event => {
  if (pointer?.id === event.pointerId) pointer = null;
});

function clearPointer() {
  if (!pointer) return;
  const id = pointer.id;
  pointer = null;
  if (ui.field.hasPointerCapture(id)) ui.field.releasePointerCapture(id);
}

function frame(time) {
  const dt = lastFrame ? Math.min(0.037, (time - lastFrame) / 1000) : 0;
  lastFrame = time;
  if (state.mode === 'playing') {
    update(dt);
    draw();
  }
  requestAnimationFrame(frame);
}

function resize() {
  const { width, height } = ui.field.getBoundingClientRect();
  if (!width || !height) return;
  const density = Math.min(2, window.devicePixelRatio || 1);
  viewportHeight = height * WIDTH / width;
  ui.field.width = Math.round(width * density);
  ui.field.height = Math.round(height * density);
  scene.width = WIDTH / 2;
  scene.height = Math.round(viewportHeight / 2);
  ctx.setTransform(scene.width / WIDTH, 0, 0, scene.height / viewportHeight, 0, 0);
  ctx.imageSmoothingEnabled = false;
  screen.setTransform(ui.field.width / WIDTH, 0, 0, ui.field.height / viewportHeight, 0, 0);
  screen.imageSmoothingEnabled = false;
  terrainKey = '';
  state.particles.length = 0;
  clearPointer();
  draw();
}

reset();
setMode('ready', false);
toyFeatures.init(() => {
  if (state.mode === 'playing') setMode('paused', false);
});
if (typeof ResizeObserver === 'function') new ResizeObserver(resize).observe(ui.field);
else window.addEventListener('resize', resize);
resize();
requestAnimationFrame(frame);
