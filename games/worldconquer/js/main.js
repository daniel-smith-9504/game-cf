'use strict';
/* ============ 主程序：界面 / HUD / 主循环 ============ */

const App = {
  game: null,
  levelIdx: 0,
  mode: 'story', // 'story' 剧情关卡 | 'endless' 无尽远征
  endlessDepth: 1,
  endlessWin: false,
  raf: 0,
  lastT: 0,
  canvas: null, ctx: null, dpr: 1,
  toastTimer: 0,
};

/* ---------------- 启动 ---------------- */
document.addEventListener('DOMContentLoaded', () => {
  Save.load();
  App.canvas = $('#game-canvas');
  App.ctx = App.canvas.getContext('2d');
  bindMenu();
  buildLevelSelect();
  showScreen('menu');
  startMenuBg();
  window.addEventListener('resize', resizeCanvas);
  document.addEventListener('pointerdown', () => Sfx.ensure(), { once: true });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && App.game && !App.game.over) setPaused(true);
  });
  resizeCanvas();
  bindUpgradePanel();
  bindRankBoard();
  bindConfirm();
  Toy.precacheAuthor(); // 提前拿UP主 mid，点「去关注」时可在手势内直接跳转
  Toy.initSaveSync(onCloudRestored); // 云存档拉取：比本地新时恢复进度并刷新 UI
  // 测试钩子
  window.__app = App;
});

// 云端档与本地合并后有变化：刷新启动时已按本地档渲染过的界面
function onCloudRestored() {
  buildLevelSelect();
  updateMuteBtn();
  updatePatternBtn();
  updateEndlessBtn();
  showToast('☁️ 已同步云端游戏进度');
}

function resizeCanvas() {
  const area = $('#game-area');
  if (!area || !App.canvas) return;
  const rect = area.getBoundingClientRect();
  App.dpr = Math.min(window.devicePixelRatio || 1, 2.5);
  App.canvas.width = Math.max(1, Math.round(rect.width * App.dpr));
  App.canvas.height = Math.max(1, Math.round(rect.height * App.dpr));
  App.canvas.style.width = rect.width + 'px';
  App.canvas.style.height = rect.height + 'px';
}

/* ---------------- 屏幕切换 ---------------- */
function showScreen(name) {
  $all('.screen').forEach((el) => el.classList.remove('active'));
  $('#screen-' + name).classList.add('active');
  if (name !== 'game') stopLoop();
  if (name === 'levels') buildLevelSelect();
  if (name === 'menu') updateEndlessBtn();
}

/* ---------------- 主菜单 ---------------- */
function bindMenu() {
  $('#btn-start').addEventListener('click', () => {
    Sfx.play('click');
    App.mode = 'story';
    startLevel(Math.min(Save.data.unlocked, LEVELS.length - 1));
  });
  $('#btn-endless').addEventListener('click', () => {
    Sfx.play('click');
    const start = () => startEndless(Save.data.endlessFloor || 1);
    if (!Save.data.seen.endless) {
      Save.data.seen.endless = true; Save.save();
      showStory(STORY.endless, start);
    } else start();
  });
  $('#btn-rank-endless').addEventListener('click', () => { Sfx.play('click'); openRankBoard('endless'); });
  $('#btn-levels').addEventListener('click', () => { Sfx.play('click'); showScreen('levels'); });
  $('#btn-levels-back').addEventListener('click', () => { Sfx.play('click'); showScreen('menu'); });
  $('#btn-upgrade').addEventListener('click', () => { Sfx.play('click'); openUpgrades(); });
  $('#btn-rank').addEventListener('click', () => { Sfx.play('click'); openRankBoard(); });
  $('#btn-mute').addEventListener('click', () => {
    Save.data.muted = !Save.data.muted; Save.save();
    updateMuteBtn();
    Sfx.play('click');
  });
  $('#btn-pattern').addEventListener('click', () => {
    togglePatterns();
    Sfx.play('click');
  });
  updateMuteBtn();
  updatePatternBtn();
  updateMenuHelp();
}

function togglePatterns() {
  Save.data.patterns = !Save.data.patterns; Save.save();
  updatePatternBtn();
  // 战斗中切换时刷新已存在的进度条分段花纹
  $all('#progress-bar .seg').forEach((el) => applySegPattern(el, el.dataset.pkey));
  showToast(Save.data.patterns
    ? '花纹模式已开启：各阵营用不同花纹与形状区分，不再依赖颜色'
    : '花纹模式已关闭，恢复颜色区分');
}

function updatePatternBtn() {
  const txt = Save.data.patterns ? '🦯 花纹模式：开' : '🦯 花纹模式：关';
  $('#btn-pattern').textContent = txt;
  const pm = $('#pm-pattern');
  if (pm) pm.textContent = txt;
  // 主菜单提示语随模式切换，避免依赖颜色描述
  const hint = $('.menu-story-hint');
  if (hint) {
    hint.innerHTML = Save.data.patterns
      ? '无聊大王抹平了世界的花纹，<br>指挥你的兵团夺回每一块地盘！'
      : '无聊大王吸走了世界的颜色，<br>指挥你的兵团夺回每一块地盘！';
  }
  updateMenuHelp();
}

// 主菜单操作说明：文案随花纹模式联动，不出现依赖颜色的描述
function updateMenuHelp() {
  const el = $('#menu-help');
  if (!el) return;
  const enemy = Save.data.patterns ? '带花纹的敌方地盘' : '敌方地盘';
  const neutral = Save.data.patterns ? '无花纹地盘' : '灰色地盘';
  el.innerHTML =
    `<span class="mh-title">📖 操作说明</span><br>` +
    `· 按住己方地盘拖到目标出兵，途中扫过的己方地盘一起出兵<br>` +
    `· 或点选己方地盘（可多选），再点${enemy}或${neutral}出兵<br>` +
    `· 双击${enemy}或${neutral}：全军聚合出击<br>` +
    `· 长按任意地盘：查看驻军详情`;
}

function updateMuteBtn() {
  $('#btn-mute').textContent = Save.data.muted ? '🔇 音效关' : '🔊 音效开';
}

// 菜单飘浮兵员背景
function startMenuBg() {
  const cv = $('#menu-bg');
  const ctx = cv.getContext('2d');
  const dots = [];
  const cols = [COLORS.player, COLORS.orange, COLORS.purple, COLORS.green, COLORS.red];
  function size() {
    cv.width = cv.offsetWidth * 1.5; cv.height = cv.offsetHeight * 1.5;
  }
  size();
  window.addEventListener('resize', size);
  for (let i = 0; i < 26; i++) {
    dots.push({
      x: Math.random(), y: Math.random(), r: 6 + Math.random() * 22,
      vy: 0.02 + Math.random() * 0.05, vx: (Math.random() - 0.5) * 0.02,
      c: Math.random() < 0.45 ? '#babfc7' : cols[i % cols.length],
      a: 0.25 + Math.random() * 0.4,
    });
  }
  (function frame() {
    if ($('#screen-menu').classList.contains('active')) {
      const w = cv.width, h = cv.height;
      ctx.clearRect(0, 0, w, h);
      for (const d of dots) {
        d.y -= d.vy / 60; d.x += d.vx / 60;
        if (d.y < -0.08) { d.y = 1.08; d.x = Math.random(); }
        ctx.globalAlpha = d.a;
        ctx.beginPath();
        ctx.arc(d.x * w, d.y * h, d.r * 1.5, 0, Math.PI * 2);
        ctx.fillStyle = d.c;
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    requestAnimationFrame(frame);
  })();
}

/* ---------------- 选关 ---------------- */
const CHAPTER_META = {
  1: { title: '第一章 · 灰色觉醒', sub: '收编暴躁橙军团' },
  2: { title: '第二章 · 腐化军团', sub: '紫教团与绿商会' },
  3: { title: '第三章 · 碧水黄沙', sub: '青碧水军与沙金镖局' },
  4: { title: '第四章 · 王都防线', sub: '突破大王亲卫队' },
  5: { title: '第五章 · 调色板决战', sub: '终局·无聊大王' },
};

function buildLevelSelect() {
  const box = $('#level-list');
  box.innerHTML = '';
  let curCh = 0;
  LEVELS.forEach((lv, idx) => {
    // 每章第一关默认解锁：玩家可直接进任何章节爽玩
    const chapterOpen = idx === 0 || LEVELS[idx - 1].chapter !== lv.chapter;
    if (lv.chapter !== curCh) {
      curCh = lv.chapter;
      const meta = CHAPTER_META[curCh];
      const h = document.createElement('div');
      h.className = 'chapter-head';
      h.innerHTML = `<div class="ch-title">${meta.title}</div><div class="ch-sub">${meta.sub}</div>`;
      box.appendChild(h);
      const grid = document.createElement('div');
      grid.className = 'level-grid';
      grid.id = 'grid-ch' + curCh;
      box.appendChild(grid);
    }
    const unlocked = idx <= Save.data.unlocked || chapterOpen;
    const stars = Save.data.stars[lv.id] || 0;
    const card = document.createElement('div');
    card.className = 'level-card' + (unlocked ? '' : ' locked') + (lv.boss ? ' boss' : '');
    const starStr = '★'.repeat(stars) + '☆'.repeat(3 - stars);
    card.innerHTML = `
      <div class="lc-id">${unlocked ? lv.id : '🔒'}</div>
      <div class="lc-name">${lv.name}</div>
      <div class="lc-stars">${unlocked ? starStr : ''}</div>`;
    if (unlocked) card.addEventListener('click', () => { Sfx.play('click'); startLevel(idx); });
    $('#grid-ch' + curCh).appendChild(card);
  });
}

/* ---------------- 剧情 ---------------- */
function showStory(data, onDone) {
  const ov = $('#story-overlay');
  let paraIdx = 0;
  let typing = null;
  ov.classList.add('show');
  $('#story-title').textContent = data.title;
  const body = $('#story-text');

  function typePara(text) {
    clearInterval(typing);
    body.textContent = '';
    let i = 0;
    typing = setInterval(() => {
      i += 1;
      body.textContent = text.slice(0, i);
      if (i >= text.length) clearInterval(typing);
    }, 28);
    body.dataset.full = text;
  }

  function showPara() {
    if (paraIdx >= data.paras.length) { close(); return; }
    typePara(data.paras[paraIdx]);
    $('#story-next').textContent = paraIdx === data.paras.length - 1 ? '开始战斗 ▶' : '继续 ▶';
  }

  function advance() {
    const full = body.dataset.full || '';
    if (body.textContent.length < full.length) {
      clearInterval(typing);
      body.textContent = full;
      return;
    }
    paraIdx++;
    showPara();
  }

  function close() {
    clearInterval(typing);
    ov.classList.remove('show');
    $('#story-next').removeEventListener('click', advance);
    $('#story-skip').removeEventListener('click', close);
    onDone && onDone();
  }

  $('#story-next').addEventListener('click', () => { Sfx.play('click'); advance(); });
  $('#story-skip').addEventListener('click', close);
  showPara();
}

function openStoryGallery() {
  const ov = $('#gallery-overlay');
  const box = $('#gallery-list');
  box.innerHTML = '';
  const parts = [];
  if (Save.data.unlocked >= 0) parts.push(['序章 · 灰色世界', STORY.intro.paras]);
  for (const ch of [1, 2, 3, 4, 5]) {
    const firstIdx = LEVELS.findIndex((l) => l.chapter === ch);
    if (Save.data.unlocked >= firstIdx) parts.push([CHAPTER_META[ch].title, STORY.chapters[ch].paras]);
  }
  if (Save.data.unlocked >= LEVELS.length - 1 && Save.data.stars[LEVELS[LEVELS.length - 1].id]) {
    parts.push([STORY.ending.title, STORY.ending.paras]);
  }
  if (Save.data.seen.endless) parts.push([STORY.endless.title, STORY.endless.paras]);
  for (const [title, paras] of parts) {
    const el = document.createElement('div');
    el.className = 'gallery-item';
    el.innerHTML = `<div class="gi-title">${title}</div>` + paras.map((p) => `<p>${p}</p>`).join('');
    box.appendChild(el);
  }
  ov.classList.add('show');
  $('#gallery-close').onclick = () => { Sfx.play('click'); ov.classList.remove('show'); };
}

function maybeChapterStory(idx, cb) {
  const lv = LEVELS[idx];
  const isFirstOfChapter = idx === 0 || LEVELS[idx - 1].chapter !== lv.chapter;
  if (idx === 0 && !Save.data.seen.intro) {
    Save.data.seen.intro = true; Save.save();
    showStory(STORY.intro, cb);
    return;
  }
  if (isFirstOfChapter && idx !== 0 && !Save.data.seen['ch' + lv.chapter]) {
    Save.data.seen['ch' + lv.chapter] = true; Save.save();
    showStory({ title: STORY.chapters[lv.chapter].title, paras: STORY.chapters[lv.chapter].paras }, cb);
    return;
  }
  cb();
}

/* ---------------- 开始关卡 ---------------- */
function startLevel(idx) {
  App.mode = 'story';
  App.levelIdx = idx;
  maybeChapterStory(idx, () => startLevelImpl(idx));
}

/* ---------------- 无尽远征 ---------------- */
// 主菜单按钮文案：有进度时显示「继续远征 · 第 N 层」
function updateEndlessBtn() {
  const floor = Save.data.endlessFloor || 1;
  $('#btn-endless').textContent = floor > 1 ? `无尽远征 · 第 ${floor} 层` : '无尽远征';
}

function startEndless(depth) {
  App.mode = 'endless';
  App.endlessDepth = depth;
  App.endlessWin = false;
  // 记录进度层：胜则由「下一层」推进，败/中途退出都从这一层继续
  Save.data.endlessFloor = depth;
  Save.save();
  const lv = endlessLevel(depth);
  showScreen('game');
  resizeCanvas();
  $('#hud-level').textContent = `${lv.id} · ${lv.name}`;
  $('#screen-game').style.background = CHAPTER_THEMES[6].sea;
  App.game = createGame(lv, -1, 1, {
    onEnd: onGameEnd,
    onToast: showToast,
    onInspect: showInspectCard,
    onInspectDismiss: hideInspectCard,
  }, endlessMods());
  buildProgressBar();
  bindGameInputOnce();
  $('#btn-speed').textContent = '1×';
  App.game.sendRatio = Save.data.ratio || 0.5;
  updateRatioBtn();
  renderRelicHud();
  showToast(`无尽远征 · 第 ${depth} 层`);
  if (depth === 1 && !Save.data.seen.endlessTip) {
    Save.data.seen.endlessTip = true; Save.save();
    setTimeout(() => showToast('🗼 塔楼见谁打谁，抢下来就是你的利器'), 2300);
    setTimeout(() => showToast('🧊 冰面会周期碎裂——化成水面时过桥就落水'), 4700);
    setTimeout(() => showToast('✈️ 机场可以直飞任何地盘'), 7100);
    setTimeout(() => showToast('🎁 攻克第 1、3、5…层可三选一远征遗物，仅本次远征生效'), 9500);
  }
  App.lastT = performance.now();
  cancelAnimationFrame(App.raf);
  loop(App.lastT);
}

function startLevelImpl(idx) {
  const lv = LEVELS[idx];
  showScreen('game');
  resizeCanvas();
  const area = $('#game-area');
  const aspect = clamp(area.clientWidth / Math.max(1, area.clientHeight), 0.42, 0.9);

  $('#hud-level').textContent = `${lv.id} · ${lv.name}`;
  const theme = CHAPTER_THEMES[lv.chapter] || CHAPTER_THEMES[1];
  $('#screen-game').style.background = theme.sea;
  App.game = createGame(lv, idx, aspect, {
    onEnd: onGameEnd,
    onToast: showToast,
    onInspect: showInspectCard,
    onInspectDismiss: hideInspectCard,
  }, playerMods());

  // HUD 重建
  buildProgressBar();
  bindGameInputOnce();
  $('#btn-speed').textContent = '1×';
  App.game.sendRatio = Save.data.ratio || 0.5;
  updateRatioBtn();

  // 开场提示
  showToast(lv.boss ? `⚠️ ${lv.name} 来袭！消灭所有敌人！`
    : (Save.data.patterns ? '消灭所有带花纹的敌方地盘即可获胜' : '消灭所有敌方颜色即可获胜'));
  if (idx === 1) {
    setTimeout(() => showToast('💡 带图标的特殊地盘有增益，抢先占领！'), 2300);
    setTimeout(() => showToast('💡 双击敌方或无主地盘，可全军聚合出击！'), 4700);
  }

  App.lastT = performance.now();
  cancelAnimationFrame(App.raf);
  loop(App.lastT);
}

function loop(t) {
  App.raf = requestAnimationFrame(loop);
  const dt = Math.min((t - App.lastT) / 1000, 0.05);
  App.lastT = t;
  const g = App.game;
  if (!g) return;
  g.update(dt);
  g.render(App.ctx, App.canvas.width / App.dpr, App.canvas.height / App.dpr, App.dpr);
  updateProgressHud();
}

function stopLoop() {
  cancelAnimationFrame(App.raf);
}

/* ---------------- 输入绑定 ---------------- */
function bindGameInput() {
  const cv = App.canvas;
  const toMap = (e) => {
    const rect = cv.getBoundingClientRect();
    const v = App.game && App.game.view;
    if (!v) return null;
    return { x: (e.clientX - rect.left - v.ox) / v.scale, y: (e.clientY - rect.top - v.oy) / v.scale };
  };
  cv.addEventListener('pointerdown', (e) => {
    if (!App.game) return;
    cv.setPointerCapture(e.pointerId);
    const p = toMap(e); if (p) App.game.onDown(p.x, p.y);
  });
  cv.addEventListener('pointermove', (e) => {
    if (!App.game) return;
    const p = toMap(e); if (p) App.game.onMove(p.x, p.y);
  });
  cv.addEventListener('pointerup', (e) => {
    if (!App.game) return;
    const p = toMap(e); if (p) App.game.onUp(p.x, p.y);
  });
  cv.addEventListener('contextmenu', (e) => e.preventDefault());
}

/* ---------------- HUD ---------------- */
function buildProgressBar() {
  const bar = $('#progress-bar');
  bar.innerHTML = '';
  const segs = [];
  const total = App.game.regions.length;
  segs.push({ key: 'player', pkey: 'player', color: COLORS.player, frac: 0 });
  App.game.factions.filter((f) => f.kind === 'ai').forEach((f) => segs.push({ key: 'f' + f.fid, pkey: f.key, color: f.color, frac: 0 }));
  segs.push({ key: 'neutral', pkey: null, color: '#b7bcc4', frac: 1 });
  for (const s of segs) {
    const el = document.createElement('div');
    el.className = 'seg';
    el.style.background = s.color;
    el.dataset.key = s.key;
    el.dataset.pkey = s.pkey || '';
    applySegPattern(el, s.pkey);
    el.style.flex = '0 0 0%';
    bar.appendChild(el);
  }
}

function applySegPattern(el, pkey) {
  el.style.backgroundImage = (Save.data.patterns && pkey && PROGRESS_PATTERN_CSS[pkey]) || '';
}

let lastProgressAt = 0;
function updateProgressHud() {
  const g = App.game;
  if (!g) return;
  const now = performance.now();
  if (now - lastProgressAt < 1000) return; // 每秒重算一次即可，避免每帧写 DOM 触发布局
  lastProgressAt = now;
  const total = g.regions.length;
  const counts = { player: 0, neutral: 0 };
  g.factions.filter((f) => f.kind === 'ai').forEach((f) => { counts['f' + f.fid] = 0; });
  for (const r of g.regions) {
    if (r.owner < 0) counts.neutral++;
    else if (r.owner === 0) counts.player++;
    else counts['f' + r.owner]++;
  }
  for (const el of $all('#progress-bar .seg')) {
    const c = counts[el.dataset.key] || 0;
    el.style.flex = c > 0 ? `${c} 1 0%` : '0 0 0%';
  }
}

function bindGameInputOnce() {
  if (bindGameInputOnce.done) return;
  bindGameInputOnce.done = true;
  bindGameInput();
  $('#btn-pause').addEventListener('click', () => { Sfx.play('click'); setPaused(true); });
  // 遗物胶囊：点击展开/收起（默认收起，防止遮挡地块）
  $('#hud-relics').addEventListener('click', () => {
    relicHudCollapsed = !relicHudCollapsed;
    renderRelicHud();
  });
  $('#btn-ratio').addEventListener('click', () => {
    Sfx.play('click');
    const order = [0.5, 0.75, 1];
    const cur = Save.data.ratio || 0.5;
    const next = order[(order.indexOf(cur) + 1) % order.length];
    Save.data.ratio = next; Save.save();
    if (App.game) App.game.sendRatio = next;
    updateRatioBtn();
    showToast(next === 1 ? '全军出击！不留守军' : `出兵比例 ${next * 100}%`);
  });
  $('#btn-speed').addEventListener('click', () => {
    Sfx.play('click');
    const g = App.game; if (!g) return;
    g.speed = g.speed === 1 ? 2 : 1;
    $('#btn-speed').textContent = g.speed === 1 ? '1×' : '2×';
    showToast(g.speed === 1 ? '速度 1×' : '速度 2× 奔驰模式！');
  });
  $('#btn-speed').textContent = '1×';
  $('#pm-resume').addEventListener('click', () => { Sfx.play('click'); setPaused(false); });
  $('#pm-restart').addEventListener('click', () => {
    Sfx.play('click'); setPaused(false);
    App.mode === 'endless' ? startEndless(App.endlessDepth) : startLevelImpl(App.levelIdx);
  });
  $('#pm-quit').addEventListener('click', () => {
    Sfx.play('click'); setPaused(false); App.game = null;
    showScreen(App.mode === 'endless' ? 'menu' : 'levels');
  });
  $('#pm-mute').addEventListener('click', () => {
    Save.data.muted = !Save.data.muted; Save.save(); updateMuteBtn();
    $('#pm-mute').textContent = Save.data.muted ? '🔇 音效关' : '🔊 音效开';
  });
  $('#pm-pattern').addEventListener('click', () => { togglePatterns(); Sfx.play('click'); });
  $('#result-next').addEventListener('click', () => {
    Sfx.play('click'); hideResult();
    if (App.mode === 'endless') {
      const d = App.endlessDepth;
      // 遗物节点（第 1、4、7…层结算后）：先选遗物再进下一层
      if (App.endlessWin && relicDue(d)) showRelicChoose(d, () => startEndless(d + 1));
      else startEndless(d + 1);
    } else startLevel(App.levelIdx + 1);
  });
  $('#result-retry').addEventListener('click', () => {
    Sfx.play('click'); hideResult();
    if (App.mode === 'endless') startEndless(App.endlessDepth);
    else startLevel(App.levelIdx);
  });
  $('#result-menu').addEventListener('click', () => {
    Sfx.play('click'); hideResult(); App.game = null;
    showScreen(App.mode === 'endless' ? 'menu' : 'levels');
  });
  $('#result-upgrade').addEventListener('click', () => { Sfx.play('click'); openUpgrades(); });
  $('#result-ending').addEventListener('click', () => {
    Sfx.play('click'); hideResult();
    showStory(STORY.ending, () => { App.game = null; showScreen('menu'); });
  });
  $('#result-rank').addEventListener('click', () => {
    Sfx.play('click'); hideResult();
    openRankBoard(App.mode === 'endless' ? 'endless' : 'final');
  });
  // 结束远征（仅无尽模式显示，见 setPaused / onEndlessEnd 的显隐控制）
  $('#pm-endexp').addEventListener('click', () => { Sfx.play('click'); askEndExpedition(); });
  $('#result-endexp').addEventListener('click', () => { Sfx.play('click'); askEndExpedition(); });
}

function setPaused(p) {
  const g = App.game; if (!g) return;
  g.paused = p;
  $('#overlay-pause').classList.toggle('show', p);
  $('#pm-endexp').style.display = App.mode === 'endless' ? '' : 'none'; // 结束远征：仅无尽显示
  $('#pm-mute').textContent = Save.data.muted ? '🔇 音效关' : '🔊 音效开';
}

/* ---------------- 结算 ---------------- */
function onGameEnd(result) {
  if (App.mode === 'endless') return onEndlessEnd(result);
  const lv = LEVELS[App.levelIdx];
  const isLast = App.levelIdx === LEVELS.length - 1;
  let gained = 0;
  if (result.win) {
    Save.data.unlocked = Math.max(Save.data.unlocked, Math.min(App.levelIdx + 1, LEVELS.length - 1));
    const prev = Save.data.stars[lv.id] || 0;
    if (!prev) gained += 5;                                    // 首通 +5
    if (result.stars > prev) gained += (result.stars - prev) * 2; // 提星每颗 +2
    Save.data.stars[lv.id] = Math.max(prev, result.stars);
    if (gained) Save.data.pts += gained;
    Save.save();
  }
  $('#result-gain').textContent = gained ? `获得 ${gained} 升级点 ⭐` : '';
  $('#result-gain').style.display = gained ? '' : 'none';
  const mm = String(Math.floor(result.time / 60)).padStart(2, '0');
  const ss = String(Math.floor(result.time % 60)).padStart(2, '0');
  $('#result-title').textContent = result.win
    ? (Save.data.patterns ? '🎉 胜利！大陆重新开满了花纹！' : '🎉 胜利！大陆恢复了颜色！')
    : (Save.data.patterns ? '😵 圆点兵团全军覆没…' : '😵 蓝色兵团全军覆没…');
  $('#result-time').textContent = `用时 ${mm}:${ss}`;
  const starBox = $('#result-stars');
  starBox.innerHTML = '';
  if (result.win) {
    for (let i = 0; i < 3; i++) {
      const sp = document.createElement('span');
      sp.className = 'rstar' + (i < result.stars ? ' on' : '');
      sp.textContent = '★';
      sp.style.animationDelay = (0.15 + i * 0.25) + 's';
      starBox.appendChild(sp);
    }
  }
  $('#result-upgrade').style.display = result.win ? '' : 'none';
  $('#result-next').style.display = result.win && !isLast ? '' : 'none';
  $('#result-ending').style.display = result.win && isLast ? '' : 'none';
  $('#result-rank').style.display = result.win && isLast ? '' : 'none';
  $('#result-retry').textContent = result.win ? '再玩一次' : '再试一次';
  $('#result-menu').textContent = '返回选关';
  $('#result-endexp').style.display = 'none'; // 结束远征：仅无尽模式显示
  if (result.win && isLast) {
    if (!Save.data.bestFinal || result.time < Save.data.bestFinal) Save.data.bestFinal = result.time;
    Save.save();
    submitFinalScore(result.time);
  }
  setTimeout(() => $('#overlay-result').classList.add('show'), result.win ? 650 : 450);
}

// 无尽远征结算：胜则推进下一层，败则同层重试；最深层数入存档 + Toy 排行榜（榜位 2）
function onEndlessEnd(result) {
  const depth = App.endlessDepth;
  const prevBest = Save.data.endlessBest || 0;
  if (result.win) {
    App.endlessWin = true;
    Save.data.endlessBest = Math.max(prevBest, depth);
    Save.save();
    submitEndlessScore(depth); // 平台榜只保留最高分，每次胜利都可以上报
  }
  $('#result-gain').style.display = 'none';
  const mm = String(Math.floor(result.time / 60)).padStart(2, '0');
  const ss = String(Math.floor(result.time % 60)).padStart(2, '0');
  $('#result-title').textContent = result.win
    ? `🎉 第 ${depth} 层攻克！`
    : `😵 第 ${depth} 层未能攻克…`;
  $('#result-time').textContent = `用时 ${mm}:${ss} · 最深纪录 第 ${Math.max(prevBest, result.win ? depth : 0)} 层`;
  $('#result-stars').innerHTML = '';
  $('#result-upgrade').style.display = result.win ? '' : 'none';
  $('#result-next').style.display = result.win ? '' : 'none';
  $('#result-next').textContent = result.win
    ? (relicDue(depth) ? '选战利品 ▶' : '下一层 ▶')
    : '下一层 ▶';
  $('#result-ending').style.display = 'none';
  $('#result-rank').textContent = '远征排行榜';
  $('#result-rank').style.display = result.win ? '' : 'none';
  $('#result-endexp').style.display = ''; // 结束远征：胜败都可重开（清遗物回第 1 层）
  $('#result-retry').textContent = '再试一次';
  $('#result-menu').textContent = '返回菜单';
  setTimeout(() => $('#overlay-result').classList.add('show'), result.win ? 650 : 450);
}

// 无尽最深层数上报 Toy 排行榜（榜位 2：层数越大排名越高）
async function submitEndlessScore(depth) {
  const st = await Toy.submitEndlessDepth(depth);
  if (st === 'ok') showToast(`🏆 第 ${depth} 层已登上远征排行榜！`);
  else if (st === 'not-login') showToast('登录B站后，远征成绩才能登上排行榜');
  else if (st === 'rate-limit') showToast('上报太频繁，稍后再试；最佳成绩不会被覆盖');
}

// 终局通关成绩上报 Toy 排行榜（榜位 1：用时越短分越高）
async function submitFinalScore(sec) {
  const st = await Toy.submitFinalTime(sec);
  if (st === 'ok') showToast('🏆 终局成绩已登上排行榜！');
  else if (st === 'not-login') showToast('登录B站后，通关成绩才能登上排行榜');
  else if (st === 'rate-limit') showToast('上报太频繁，稍后再试；最佳成绩不会被覆盖');
  // unsupported / error：本地或偶发失败，静默即可，不打断胜利结算
}

/* ---------------- 排行榜（final=终局通关用时 | endless=远征最深层数） ---------------- */
let rankCache = null;
let rankFetchedAt = 0;
let rankPeriod = 'week'; // 当前榜单周期：'week' 周榜（默认）| 'all' 总榜
let rankKind = 'final';

function rankPeriodLabel() { return rankPeriod === 'week' ? '周榜' : '总榜'; }

function bindRankBoard() {
  $('#rank-close').addEventListener('click', () => { Sfx.play('click'); $('#overlay-rank').classList.remove('show'); });
  // 周榜 / 总榜切换：点击换周期并重新拉取
  $('#rank-refresh').addEventListener('click', () => {
    Sfx.play('click');
    rankPeriod = rankPeriod === 'week' ? 'all' : 'week';
    rankCache = null;
    refreshRankBoard();
  });
}

function openRankBoard(kind) {
  rankKind = kind || 'final';
  $('#overlay-rank').classList.add('show');
  $('#rank-title').textContent = rankKind === 'endless' ? '无尽远征排行' : '🏆 终局通关排行';
  $('#rank-sub').textContent = rankKind === 'endless'
    ? rankPeriodLabel() + ' ·「无尽远征」最深层数，走得越深排名越高'
    : rankPeriodLabel() + ' ·「终局·无聊大王」通关用时，越快排名越高';
  $('#rank-refresh').textContent = rankPeriod === 'week' ? '🔄 看总榜' : '🔄 看周榜';
  if (rankCache && rankCache.period === rankPeriod && rankCache.kind === rankKind) renderRankList(rankCache);
  // 打开即展示本地缓存，超过 2 分钟才自动重拉；其余刷新交给切换按钮（省平台调用额度）
  if (!rankCache || rankCache.period !== rankPeriod || rankCache.kind !== rankKind || Date.now() - rankFetchedAt > 120000) {
    refreshRankBoard();
  }
}

async function refreshRankBoard() {
  rankFetchedAt = Date.now();
  const boardNo = rankKind === 'endless' ? Toy.RANK_BOARD_ENDLESS : Toy.RANK_BOARD;
  $('#rank-refresh').textContent = rankPeriod === 'week' ? '🔄 看总榜' : '🔄 看周榜';
  const listEl = $('#rank-list');
  const mineEl = $('#rank-mine');
  if (!Toy.available()) {
    listEl.innerHTML = '<div class="rank-empty">当前环境不支持排行榜<br>请在 B站 App / 网页中打开本 Toy 查看</div>';
    mineEl.textContent = rankKind === 'endless' && Save.data.endlessBest
      ? `本地最深 第 ${Save.data.endlessBest} 层` : localBestText();
    return;
  }
  $('#rank-sub').textContent = rankKind === 'endless'
    ? rankPeriodLabel() + ' ·「无尽远征」最深层数，走得越深排名越高'
    : rankPeriodLabel() + ' ·「终局·无聊大王」通关用时，越快排名越高';
  listEl.innerHTML = '<div class="rank-empty">加载中…</div>';
  const [board, mine] = [
    await Toy.fetchRanks(50, rankPeriod, boardNo),
    await Toy.fetchMyRank(rankPeriod, boardNo),
  ];
  if (board.ok) {
    board.period = rankPeriod;
    board.kind = rankKind;
    rankCache = board;
    renderRankList(board);
  } else {
    listEl.innerHTML = `<div class="rank-empty">${
      board.reason === 'rate-limit' ? '请求太频繁啦，稍后点下方按钮切换周榜/总榜再试' : '榜单加载失败，点下方按钮切换周榜/总榜重试'
    }</div>`;
  }
  if (rankKind === 'endless') {
    if (mine.ok && mine.ranked) mineEl.textContent = `我的排名：第 ${mine.rank} 名 · 最深 第 ${mine.depth} 层`;
    else if (mine.ok) mineEl.textContent = '还未上榜，去无尽远征开疆拓土！';
    else if (mine.reason === 'not-login') mineEl.textContent = '登录B站后可查看自己的排名';
    else mineEl.textContent = '';
    return;
  }
  if (mine.ok && mine.ranked) {
    mineEl.textContent = `我的排名：第 ${mine.rank} 名 · 最快 ${fmtRankTime(mine.timeCs)}`;
  } else if (mine.ok) {
    mineEl.textContent = '还未上榜' + localBestText(' · 本地最佳 ');
  } else if (mine.reason === 'not-login') {
    mineEl.textContent = '登录B站后可查看自己的排名';
  } else {
    mineEl.textContent = localBestText();
  }
}

function localBestText(prefix) {
  if (!Save.data.bestFinal) return '';
  return `${prefix || '本地最佳 '}${fmtRankTime(Math.round(Save.data.bestFinal * 100))}`;
}

function renderRankList(board) {
  const listEl = $('#rank-list');
  listEl.innerHTML = '';
  if (!board.list.length) {
    listEl.innerHTML = rankKind === 'endless'
      ? '<div class="rank-empty">还没有指挥官踏上远征之路<br>去抢占第一个席位吧！</div>'
      : '<div class="rank-empty">还没有指挥官通关终局关卡<br>去抢占第一个席位吧！</div>';
    return;
  }
  const medals = ['🥇', '🥈', '🥉'];
  for (const row of board.list) {
    const el = document.createElement('div');
    el.className = 'rank-row' + (row.rank <= 3 ? ' top' + row.rank : '');
    let av;
    if (row.avatar) {
      av = document.createElement('img');
      av.className = 'rank-av';
      av.src = row.avatar.startsWith('//') ? 'https:' + row.avatar : row.avatar;
      av.alt = '';
    } else {
      av = document.createElement('span');
      av.className = 'rank-av rank-av-ph';
      av.textContent = '👤';
    }
    const no = document.createElement('span');
    no.className = 'rank-no';
    no.textContent = row.rank <= 3 ? medals[row.rank - 1] : row.rank;
    const name = document.createElement('span');
    name.className = 'rank-name';
    name.textContent = row.nickname || '神秘指挥官'; // 服务端昵称，textContent 防注入
    const time = document.createElement('span');
    time.className = 'rank-time';
    time.textContent = rankKind === 'endless' ? `第 ${row.depth} 层` : fmtRankTime(row.timeCs);
    el.append(no, av, name, time);
    listEl.appendChild(el);
  }
}

function hideResult() {
  $('#overlay-result').classList.remove('show');
}

/* ---------------- Toast ---------------- */
// 新战报立即顶掉旧战报，始终展示最新一条（不排队）
let toastTimer = null;
function showToast(msg) {
  const el = $('#toast');
  if (toastTimer) clearTimeout(toastTimer);
  el.textContent = msg;
  el.classList.add('show');
  toastTimer = setTimeout(() => {
    toastTimer = null;
    el.classList.remove('show');
  }, 2100);
}


/* ---------------- 盘外升级 ---------------- */
function upgLevel(id) { return Save.data.upg[id] || 0; }

let followPending = false; // 已检测到未关注：按钮切换为「去关注」入口
function followBtnState(fb) {
  if (Save.data.followed) { fb.textContent = '✅ 已关注，感谢支持！'; fb.disabled = true; }
  else if (followPending) { fb.textContent = '➡️ 去关注UP主，回来点这里领取'; fb.disabled = false; }
  else { fb.textContent = `❤️ 关注UP主领 ${FOLLOW_REWARD} 升级点`; fb.disabled = false; }
}

function grantFollowReward() {
  if (Save.data.followed) return;
  Save.data.followed = true;
  Save.data.pts += FOLLOW_REWARD;
  Save.save();
  Sfx.play('win');
  showToast(`🎉 感谢关注！奖励 ${FOLLOW_REWARD} 升级点已到账`);
  renderUpgrades();
}

function playerMods() {
  return {
    prodMul: 1 + 0.1 * upgLevel('prod'),
    startBonus: 10 * upgLevel('start'),
    capBonus: 5 * upgLevel('cap'),
    speedBonus: 0.12 * upgLevel('march'),
    lootBonus: 6 * upgLevel('loot'),
  };
}

// 无尽远征加成：盘外升级 × 远征遗物（遗物只在无尽模式生效，剧情模式不受影响）
function endlessMods() {
  const base = playerMods();
  const rm = relicMods(Save.data.endlessRelics);
  return Object.assign({}, rm, {
    prodMul: base.prodMul * rm.prodMul,
    startBonus: base.startBonus + rm.startBonus,
    capBonus: base.capBonus + rm.capBonus,
    speedBonus: base.speedBonus + rm.speedBonus,
    lootBonus: base.lootBonus + rm.lootBonus,
  });
}

/* ---------------- 远征遗物（层间三选一） ---------------- */
// 第 clearedDepth 层的战利品：候选由该层种子决定（同层所有玩家一致），可选池排除已拿满的遗物
function showRelicChoose(clearedDepth, onDone) {
  const pool = RELICS.filter((r) => (Save.data.endlessRelics[r.id] || 0) < r.max);
  if (!pool.length) { showToast('🎁 遗物已集齐，继续深入！'); onDone(); return; }
  const rng = mulberry32(clearedDepth * 31 + 881);
  const shuffled = pool.slice();
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  const options = shuffled.slice(0, Math.min(3, shuffled.length));
  $('#relic-title').textContent = `🎁 第 ${clearedDepth} 层战利品 · 三选一`;
  const box = $('#relic-cards');
  box.innerHTML = '';
  for (const r of options) {
    const cur = Save.data.endlessRelics[r.id] || 0;
    const ownTxt = cur ? `已有 ×${cur}${r.max === Infinity ? '' : '/' + r.max}` : '';
    const el = document.createElement('button');
    el.className = 'relic-card';
    el.innerHTML = `
      <span class="relic-icon">${r.icon}</span>
      <span class="relic-info">
        <span class="relic-name">${r.name}${ownTxt ? ` <em class="relic-own">${ownTxt}</em>` : ''}</span>
        <span class="relic-desc">${r.desc}</span>
      </span>`;
    el.addEventListener('click', () => {
      Sfx.play('capture');
      Save.data.endlessRelics[r.id] = cur + 1;
      Save.save();
      $('#overlay-relic').classList.remove('show');
      showToast(`${r.icon} 获得「${r.name}」：${r.desc}`);
      onDone();
    });
    box.appendChild(el);
  }
  renderRelicHave();
  $('#overlay-relic').classList.add('show');
}

// 遗物弹窗底部的当前持有汇总
function renderRelicHave() {
  const el = $('#relic-have');
  const entries = Object.entries(Save.data.endlessRelics || {}).filter(([, n]) => n > 0);
  el.innerHTML = entries.length
    ? '<span class="relic-have-label">当前持有：</span>' + entries
      .map(([id, n]) => { const r = RELIC_BY_ID[id]; return r ? `${r.icon}${n > 1 ? '×' + n : ''}` : ''; })
      .filter(Boolean).join(' ')
    : '本次远征还没有遗物，这是第一件！';
}

// 战斗 HUD 左上角的遗物图标条：默认收起成一个小胶囊（🎁×件数），点击展开铺平、再点收起——
// 深层拿十几件遗物也不会盖住地块
let relicHudCollapsed = true;
function renderRelicHud() {
  const el = $('#hud-relics');
  if (!el) return;
  const entries = Object.entries(Save.data.endlessRelics || {}).filter(([, n]) => n > 0);
  if (App.mode !== 'endless' || !entries.length) { el.innerHTML = ''; return; }
  if (relicHudCollapsed) {
    const total = entries.reduce((a, [, n]) => a + n, 0);
    el.innerHTML = `<span class="relic-chip relic-toggle">🎁×${total}</span>`;
    return;
  }
  el.innerHTML = entries.map(([id, n]) => {
    const r = RELIC_BY_ID[id];
    return r ? `<span class="relic-chip" title="${r.name}：${r.desc}">${r.icon}${n > 1 ? '<i>×' + n + '</i>' : ''}</span>` : '';
  }).join('') + '<span class="relic-chip relic-toggle" title="收起遗物">▴</span>';
}

/* ---------------- 结束远征（二次确认） ---------------- */
function askEndExpedition() {
  confirmDialog(
    '🏁 结束远征？',
    `将放弃第 ${App.endlessDepth} 层进度与全部远征遗物，从第 1 层重新出发。最深纪录与排行榜不受影响。`,
    '结束远征，重回第 1 层',
    endExpedition,
  );
}

function endExpedition() {
  Save.data.endlessFloor = 1;
  Save.data.endlessRelics = {};
  Save.save();
  hideResult();
  setPaused(false);
  updateEndlessBtn();
  startEndless(1);
  showToast('🚩 远征重新开始：回到第 1 层，遗物加成已清零');
}

/* ---------------- 通用二次确认弹窗 ---------------- */
let confirmCb = null;
function confirmDialog(title, msg, okText, onOk) {
  $('#confirm-title').textContent = title;
  $('#confirm-msg').textContent = msg;
  $('#confirm-ok').textContent = okText || '确认';
  confirmCb = onOk;
  $('#overlay-confirm').classList.add('show');
}

function bindConfirm() {
  $('#confirm-cancel').addEventListener('click', () => {
    Sfx.play('click');
    $('#overlay-confirm').classList.remove('show');
    confirmCb = null;
  });
  $('#confirm-ok').addEventListener('click', () => {
    Sfx.play('click');
    $('#overlay-confirm').classList.remove('show');
    const cb = confirmCb;
    confirmCb = null;
    cb && cb();
  });
}

function openUpgrades() {
  $('#overlay-upgrade').classList.add('show');
  renderUpgrades();
}

function renderUpgrades() {
  $('#upg-pts').textContent = `⭐ 升级点：${Save.data.pts}`;
  const box = $('#upg-list');
  box.innerHTML = '';
  for (const u of UPGRADES) {
    const cur = upgLevel(u.id);
    const maxed = cur >= u.max;
    const cost = upgCost(cur);
    const row = document.createElement('div');
    row.className = 'upg-row';
    const pips = '●'.repeat(cur) + '○'.repeat(u.max - cur);
    row.innerHTML = `
      <span class="upg-icon">${u.icon}</span>
      <div class="upg-info">
        <div class="upg-name">${u.name} <span class="upg-pips">${pips}</span></div>
        <div class="upg-desc">${u.desc}</div>
      </div>`;
    const btn = document.createElement('button');
    btn.className = 'upg-buy';
    if (maxed) { btn.textContent = 'MAX'; btn.disabled = true; }
    else {
      btn.textContent = `${cost} ⭐`;
      btn.disabled = Save.data.pts < cost;
      btn.addEventListener('click', () => {
        if (Save.data.pts < cost) return;
        Save.data.pts -= cost;
        Save.data.upg[u.id] = cur + 1;
        Save.save();
        Sfx.play('capture');
        renderUpgrades();
      });
    }
    row.appendChild(btn);
    box.appendChild(row);
  }
  const fb = $('#upg-follow');
  followBtnState(fb);
}

function bindUpgradePanel() {
  $('#upg-close').addEventListener('click', () => { Sfx.play('click'); $('#overlay-upgrade').classList.remove('show'); });
  $('#upg-follow').addEventListener('click', async () => {
    if (Save.data.followed) return;
    const fb = $('#upg-follow');
    // 本地开发（不在 /toy/ 页面内）：保持直接发放便于测试；生产环境走真实校验
    if (!Toy.available()) { grantFollowReward(); return; }
    // 每次点击都重新校验：用户从UP主空间回来点这里即可领奖
    fb.disabled = true;
    fb.textContent = '🔎 正在校验关注状态…';
    const st = await Toy.checkFollow();
    if (st === 'followed') { grantFollowReward(); return; }
    followPending = followPending || st === 'not-followed';
    followBtnState(fb);
    if (st === 'not-followed') {
      showToast('先去关注UP主，关注后回来点这个按钮领奖 ❤️');
      Toy.goAuthorSpace();
    } else if (st === 'unsupported') {
      showToast('当前环境暂不支持关注校验');
    } else {
      showToast('校验失败，请稍后再试（未登录请先登录B站）');
    }
  });
}

function updateRatioBtn() {
  const r = (App.game && App.game.sendRatio) || Save.data.ratio || 0.5;
  $('#btn-ratio').textContent = `${Math.round(r * 100)}%`;
}


/* ---------------- 地盘属性浮层（长按） ---------------- */
let inspectTimer = 0;
function showInspectCard(info) {
  const card = $('#inspect-card');
  card.innerHTML = `
    <div class="ic-head" style="color:${info.ownerColor === '#9aa0a8' ? '#c3c9d4' : info.ownerColor}">
      <span class="ic-icon">${info.icon || '⬜'}</span>
      <span>${info.type} · ${info.faction}</span>
    </div>
    <div class="ic-row">驻军 <b>${info.troops}</b> / 上限 <b>${info.cap}</b></div>
    <div class="ic-row">产兵 <b>${info.rate}</b> / 秒</div>`;
  card.classList.add('show');
  clearTimeout(inspectTimer);
  inspectTimer = setTimeout(() => card.classList.remove('show'), 2400);
}

// 长按后继续拖拽：立即收起详情卡，手势转为出兵
function hideInspectCard() {
  clearTimeout(inspectTimer);
  $('#inspect-card').classList.remove('show');
}
