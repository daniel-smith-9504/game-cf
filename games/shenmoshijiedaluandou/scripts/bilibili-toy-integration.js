(() => {
  'use strict';

  const SDK_URL = '../_ext/s1.hdslb.com/bfs/seed/toy/app/sdk/toy-sdk.js';
  const MAX_TOY_SCORE = 16777215;
  const FASTEST_TIME_CEILING = MAX_TOY_SCORE;
  const CHARACTER_SCORE_RADIX = 32;
  const UNKNOWN_CHARACTER_CODE = 31;
  const LEADERBOARD_CHARACTERS = Object.freeze([
    Object.freeze({ id: 'dayun', name: '大运', selectionIndex: 30 }),
    Object.freeze({ id: 'little-tv', name: '小电视' }),
    Object.freeze({ id: 'yui', name: 'Yui' }),
    Object.freeze({ id: 'fat-rat', name: '胖鼠' }),
    Object.freeze({ id: 'mint', name: '薄荷' }),
    Object.freeze({ id: 'niangao', name: '年糕' }),
    Object.freeze({ id: 'small-rock', name: '小石头' }),
    Object.freeze({ id: 'fantasy-qianlv', name: '绿豹' }),
    Object.freeze({ id: 'catwitch-alliance', name: '猫巫' }),
    Object.freeze({ id: 'cookie', name: '饼干' }),
    Object.freeze({ id: 'qiongbao', name: '琼宝' }),
    Object.freeze({ id: 'teto', name: 'Teto' }),
    Object.freeze({ id: 'developer-cat', name: '开发猫猫' }),
    Object.freeze({ id: 'maodie', name: '耄耋' }),
    Object.freeze({ id: 'crazy-dave', name: '疯狂戴夫' }),
    Object.freeze({ id: 'vade', name: '维德' }),
    Object.freeze({ id: 'ashan', name: '阿衫' }),
    Object.freeze({ id: 'pashou', name: '帕兽' }),
    Object.freeze({ id: 'daliang', name: '大凉' }),
    Object.freeze({ id: 'yuni', name: '芋泥' }),
    Object.freeze({ id: 'fire-whirl', name: '火焰旋风' }),
    Object.freeze({ id: 'laida', name: '莱达' }),
    Object.freeze({ id: 'little-knight', name: '小骑士' }),
    Object.freeze({ id: 'yu-rong', name: '雨冗' }),
    Object.freeze({ id: 'hanrui', name: '寒瑞' }),
    Object.freeze({ id: 'bingtang', name: '冰糖' }),
    Object.freeze({ id: 'hong', name: '虹' }),
    Object.freeze({ id: 'heirong', name: '黑厄融质' }),
    Object.freeze({ id: 'liangcha', name: '凉茶' }),
    Object.freeze({ id: 'hanlan', name: '瀚蓝' }),
    Object.freeze({ id: 'zijinghua', name: '紫荆花' }),
  ]);
  const LEADERBOARD_CHARACTER_CODES = Object.freeze(Object.fromEntries(
    LEADERBOARD_CHARACTERS.map((character, code) => character ? [character.id, code] : null).filter(Boolean),
  ));
  const PENDING_KEY = 'qsdBilibiliToyPendingScoresV1';
  const LOCAL_BEST_KEY = 'qsdBilibiliToyLocalBestV1';
  const EDITOR_INTEGRITY_KEY = 'qsdEditorLeaderboardIntegrityV1';
  const CUSTOM_CONTENT_KEY = 'survivorCustomContentV1';
  const EDITOR_RANKING_WARNING = '使用编辑器改动任何内容都将导致排行榜功能不可用';
  const TASK_STATE_KEY = 'qsdBilibiliToyTasksV1';
  const SHARE_PATH = 'index.html';
  const LEGACY_INVITE_QUERY_KEY = 'invite';
  const TARGET_AUTHOR_MID = '508370718';
  const TARGET_AUTHOR_NAME = 'AI神魔东西';
  const TARGET_AUTHOR_URL = 'https://space.bilibili.com/508370718?spm_id_from=333.1007.0.0';
  const DAILY_COIN_DIRECT_BVID = 'BV1KhhG6bEWa';
  const DAILY_COIN_DIRECT_AID = 117155567767094;
  const DAILY_COIN_DIRECT_URL = `https://www.bilibili.com/video/${DAILY_COIN_DIRECT_BVID}/`;
  const GAME_AUTHOR_MID = '331588431';
  const GAME_AUTHOR_URL = 'https://space.bilibili.com/331588431?spm_id_from=333.337.search-card.all.click';
  const AUTHOR_VIDEO_SEARCH_URL = 'https://api.bilibili.com/x/web-interface/wbi/search/type';
  const AUTHOR_VIDEO_SEARCH_PAGES = 3;
  const AUTHOR_VIDEO_FALLBACK_AIDS = Object.freeze([
    117041851860868, 116934242862447, 116855121382290, 116815527150359, 116770262223871,
    116719796422816, 116656781133500, 116615811173309, 116486945377182, 116419182266987,
    116379420200159, 116340010582144, 116300919605323, 116261140890967, 116219466221181,
    116180157203912, 116141770936258, 115983964506795, 115947289444863, 115722273425706,
    114901632683395, 114866736072911, 114792614332979, 114792597554546, 114154996236333,
    114113137213545, 114075019313285, 114029452329456, 113990361481998, 113899932287706,
    113899932355097, 113597690677207, 113512781253175, 113447316491113, 113388378130846,
    113354421110850, 113315833449829, 113123952430774, 113078469526533, 1306522275,
    1656556009, 1206736098, 1952507724, 1902082035, 1101845773, 1451402226,
    1250972616, 1050822892, 1500501397, 1700711962, 1400297789, 998074396,
    230068898, 742030702, 569942256, 952003894, 441669736, 951221996, 310791664,
    822845700, 822545133, 394813345, 821273590, 817874040, 605119396, 987456702,
    304688526, 559379427, 774330375, 731652416, 473889712, 558854519, 943581883,
    303421847, 473255836, 218282386, 558135359, 943060908, 857933505, 387759996,
    687322379, 514743228, 602198986, 644693500, 899494531, 814483978, 259327090,
    599290606, 814207286, 686611050, 814003877, 643966919, 343947966, 983813956,
    728711583, 598735423, 386168849, 686074004, 855961991, 983415484, 600819429,
    428249125, 813066053, 343091416, 215457948, 812993048, 257828638, 940332856,
    385301177, 215352894, 385238091, 342656430, 342567048, 300051822, 812537606,
    427398854, 679397575, 936926872, 894275342, 296823971, 296768933, 254189585,
    551747808, 424118673, 296601323, 678941273, 381430462, 808925430, 893802113,
    508823955, 423766955, 978844269, 593675175, 253711646, 381127479, 681204052,
    423500774, 423460585, 508474067, 723273379, 635776519, 678353944, 253280301,
    678149401, 723158228, 593077649, 593109751, 635381861, 722772876, 592768898,
    677774530, 592718242, 635247468, 765114039, 892494114,
  ]);
  const TASKS = Object.freeze({
    follow: Object.freeze({ rewardId: 'toy-follow-author', reward: 20, action: '去关注' }),
    share: Object.freeze({ rewardId: 'toy-share-once', reward: 10, action: '分享' }),
    coin: Object.freeze({ rewardId: 'toy-coin-daily', reward: 15, action: '去投币', daily: true }),
    play: Object.freeze({ rewardId: 'toy-play-one-run', reward: 5, action: '去游玩' }),
  });
  const BOARD_INFO = Object.freeze({
    1: Object.freeze({ title: '单局最高伤害（有效伤害）', description: '只累计敌人实际扣除的生命值，不计算过量伤害。' }),
    2: Object.freeze({ title: '最快通关', description: '只记录完成通关的对局；界面统一显示为00:00:00。' }),
    3: Object.freeze({ title: '最高分数', description: '综合有效伤害、击杀、波次、精英、Boss、等级、通关与速度奖励。' }),
  });

  const elements = {
    gameAuthor: document.getElementById('toyFollowButton'),
    toast: document.getElementById('toyMenuToast'),
    open: document.getElementById('mainMenuLeaderboardButton'),
    overlay: document.getElementById('toyLeaderboardOverlay'),
    close: document.getElementById('toyLeaderboardCloseButton'),
    tabs: [...document.querySelectorAll('.toy-leaderboard-tab')],
    list: document.getElementById('toyLeaderboardList'),
    status: document.getElementById('toyLeaderboardStatus'),
    mine: document.getElementById('toyLeaderboardMyRank'),
    metricTitle: document.getElementById('toyLeaderboardMetricTitle'),
    metricDescription: document.getElementById('toyLeaderboardMetricDescription'),
    taskPanel: document.getElementById('toyTaskPanel'),
    taskRefresh: document.getElementById('toyTaskRefreshButton'),
    taskStatus: document.getElementById('toyTaskStatus'),
    followTaskTitle: document.getElementById('toyFollowTaskTitle'),
    shareTaskProgress: document.getElementById('toyShareTaskProgress'),
    coinTaskProgress: document.getElementById('toyCoinTaskProgress'),
    taskItems: [...document.querySelectorAll('.toy-task-item[data-task]')],
    taskActions: [...document.querySelectorAll('.toy-task-action[data-task-action]')],
    shareOverlay: document.getElementById('toyShareOverlay'),
    shareClose: document.getElementById('toyShareCloseButton'),
    shareTitle: document.getElementById('toyShareTitle'),
    shareDescription: document.getElementById('toyShareDescription'),
    shareQrWrap: document.getElementById('toyShareQrWrap'),
    shareQr: document.getElementById('toyShareQrImage'),
    shareLink: document.getElementById('toyShareLink'),
    shareCopy: document.getElementById('toyShareCopyButton'),
    home: document.querySelector('.main-menu-home'),
    start: document.getElementById('mainMenuStartButton'),
    editor: document.getElementById('mainMenuEditorButton'),
    editorLock: document.querySelector('#mainMenuEditorButton .main-menu-editor-lock'),
  };

  let activeBoard = 1;
  let sdkPromise = null;
  let toastTimer = 0;
  let requestGeneration = 0;
  let activeTaskAction = '';
  let activeShare = null;
  let taskState = loadTaskState();

  function clampScore(value) {
    return Math.min(MAX_TOY_SCORE, Math.max(-MAX_TOY_SCORE - 1, Math.floor(Number(value) || 0)));
  }

  function encodeScoreCharacter(score, characterId) {
    const numericScore = Math.max(0, clampScore(score));
    const code = LEADERBOARD_CHARACTER_CODES[String(characterId || '')] ?? UNKNOWN_CHARACTER_CODE;
    return Math.min(MAX_TOY_SCORE, numericScore - numericScore % CHARACTER_SCORE_RADIX + code);
  }

  function decodeScoreCharacter(score) {
    const packedScore = Math.max(0, clampScore(score));
    const code = packedScore % CHARACTER_SCORE_RADIX;
    const character = LEADERBOARD_CHARACTERS[code] || (code === UNKNOWN_CHARACTER_CODE ? { id: 'unknown', name: '角色未知' } : null);
    return { score: packedScore - code, character };
  }

  function getCharacterPortraitSource(character) {
    const code = LEADERBOARD_CHARACTER_CODES[character?.id];
    if (!Number.isInteger(code)) return '';
    const selectionIndex = Number.isInteger(character?.selectionIndex) ? character.selectionIndex : code - 1;
    if (selectionIndex < 0) return '';
    const preview = document.querySelector(`.character-card[data-character-index="${selectionIndex}"] img`);
    return String(preview?.currentSrc || preview?.src || '');
  }

  function showToast(message, tone = '') {
    if (!elements.toast) return;
    clearTimeout(toastTimer);
    elements.toast.textContent = String(message || '');
    elements.toast.dataset.tone = tone;
    elements.toast.classList.toggle('visible', !!message);
    if (message) toastTimer = setTimeout(() => elements.toast?.classList.remove('visible'), 2800);
  }

  function loadJson(key) {
    try {
      const value = JSON.parse(localStorage.getItem(key) || '{}');
      return value && typeof value === 'object' ? value : {};
    } catch (_) {
      return {};
    }
  }

  function saveJson(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (_) {}
  }

  function customContentHasSavedChanges() {
    let content = null;
    try { content = JSON.parse(localStorage.getItem(CUSTOM_CONTENT_KEY) || 'null'); } catch (_) {}
    if (!content || typeof content !== 'object') return false;
    const source = content.customContent && typeof content.customContent === 'object' ? content.customContent : content;
    const listKeys = ['characters', 'enemies', 'cards', 'equipment', 'weapons', 'scenes', 'sceneEnemies'];
    const overrideKeys = ['builtinCharacterOverrides', 'builtinEnemyOverrides', 'builtinSceneOverrides'];
    return listKeys.some(key => Array.isArray(source[key]) && source[key].length > 0)
      || overrideKeys.some(key => source[key] && typeof source[key] === 'object' && Object.keys(source[key]).length > 0);
  }

  function isLeaderboardSubmissionEligible() {
    try { if (localStorage.getItem(EDITOR_INTEGRITY_KEY) === 'modified') return false; } catch (_) {}
    return !customContentHasSavedChanges();
  }

  function removeStoredKey(key) {
    try { localStorage.removeItem?.(key); } catch (_) {}
  }

  function purgeUnknownCharacterScores() {
    for (const key of [LOCAL_BEST_KEY, PENDING_KEY]) {
      const stored = loadJson(key);
      let changed = false;
      for (const [board, score] of Object.entries(stored)) {
        if (decodeScoreCharacter(score).character?.id === 'unknown') { delete stored[board]; changed = true; }
      }
      if (changed) saveJson(key, stored);
    }
  }

  function filterKnownCharacterRows(rows) {
    return (Array.isArray(rows) ? rows : []).filter(item => decodeScoreCharacter(item?.score).character?.id !== 'unknown');
  }

  function getShanghaiDayKey(now = Date.now()) {
    try {
      const parts = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit',
      }).formatToParts(new Date(now));
      const values = Object.fromEntries(parts.map(part => [part.type, part.value]));
      return `${values.year}-${values.month}-${values.day}`;
    } catch (_) {
      const chinaTime = new Date(Number(now) + 8 * 60 * 60 * 1000);
      return chinaTime.toISOString().slice(0, 10);
    }
  }

  function makeDailyCoinState(date, completed = false, claimed = false) {
    return {
      date,
      completed: !!completed,
      claimed: !!claimed,
      baseline: {},
      baselineReady: false,
      progress: completed ? 2 : 0,
    };
  }

  function loadTaskState() {
    const stored = loadJson(TASK_STATE_KEY);
    const today = getShanghaiDayKey();
    const completed = {};
    const claimed = {};
    for (const id of Object.keys(TASKS)) {
      const legacyInviteCompleted = id === 'share' && stored.completed?.invite === true;
      const legacyInviteClaimed = id === 'share' && stored.claimed?.invite === true;
      completed[id] = stored.completed?.[id] === true || legacyInviteCompleted;
      claimed[id] = stored.claimed?.[id] === true || legacyInviteClaimed;
    }
    const storedDailyCoin = stored.daily?.coin;
    const hasCurrentDailyCoin = storedDailyCoin?.date === today;
    const legacyCoinState = !storedDailyCoin && (completed.coin || claimed.coin);
    const dailyCoin = hasCurrentDailyCoin
      ? {
          date: today,
          completed: storedDailyCoin.completed === true,
          claimed: storedDailyCoin.claimed === true,
          baseline: storedDailyCoin.baseline && typeof storedDailyCoin.baseline === 'object' ? storedDailyCoin.baseline : {},
          baselineReady: storedDailyCoin.baselineReady === true
            || Object.keys(storedDailyCoin.baseline && typeof storedDailyCoin.baseline === 'object' ? storedDailyCoin.baseline : {}).length > 0,
          progress: storedDailyCoin.completed === true ? 2 : Math.min(2, Math.max(0, Math.floor(Number(storedDailyCoin.progress) || 0))),
        }
      : makeDailyCoinState(today, legacyCoinState && completed.coin, legacyCoinState && claimed.coin);
    completed.coin = dailyCoin.completed;
    claimed.coin = dailyCoin.claimed;
    const allTasksCompleted = Object.keys(TASKS).every(id => completed[id] === true);
    const editorUnlocked = stored.editorUnlocked === true || allTasksCompleted;
    const migrated = stored.completed?.invite === true
      || stored.claimed?.invite === true
      || !hasCurrentDailyCoin
      || (editorUnlocked && stored.editorUnlocked !== true);
    const state = { completed, claimed, daily: { coin: dailyCoin }, editorUnlocked };
    if (migrated) saveJson(TASK_STATE_KEY, state);
    return state;
  }

  function ensureDailyTaskState() {
    const today = getShanghaiDayKey();
    if (taskState.daily?.coin?.date === today) return taskState.daily.coin;
    taskState.daily = { ...(taskState.daily || {}), coin: makeDailyCoinState(today) };
    taskState.completed.coin = false;
    taskState.claimed.coin = false;
    saveTaskState();
    return taskState.daily.coin;
  }

  function saveTaskState() {
    saveJson(TASK_STATE_KEY, taskState);
  }

  function setTaskStatus(message, tone = '') {
    if (!elements.taskStatus) return;
    elements.taskStatus.textContent = String(message || '');
    elements.taskStatus.dataset.tone = tone;
  }

  function completeTask(taskId, message = '') {
    const dailyCoin = ensureDailyTaskState();
    if (!TASKS[taskId] || taskState.completed[taskId]) return false;
    taskState.completed[taskId] = true;
    if (taskId === 'coin') {
      dailyCoin.completed = true;
      dailyCoin.progress = 2;
    }
    unlockEditorIfEligible();
    saveTaskState();
    renderTasks();
    if (message) setTaskStatus(message, 'success');
    return true;
  }

  function renderTasks() {
    const dailyCoin = ensureDailyTaskState();
    if (elements.shareTaskProgress) elements.shareTaskProgress.textContent = `(${taskState.completed.share ? 1 : 0}/1)`;
    if (elements.coinTaskProgress) elements.coinTaskProgress.textContent = `(${Math.min(2, dailyCoin.progress || 0)}/2)`;
    for (const item of elements.taskItems) {
      const taskId = item.dataset.task;
      const completed = taskState.completed[taskId] === true;
      const claimed = taskState.claimed[taskId] === true;
      item.classList.toggle('completed', completed);
      item.classList.toggle('claimed', claimed);
    }
    for (const button of elements.taskActions) {
      const taskId = button.dataset.taskAction;
      const definition = TASKS[taskId];
      if (!definition) continue;
      const completed = taskState.completed[taskId] === true;
      const claimed = taskState.claimed[taskId] === true;
      button.textContent = claimed ? '已领取' : completed ? '领取' : definition.action;
      button.classList.toggle('ready', completed && !claimed);
      button.classList.toggle('claimed', claimed);
      button.classList.toggle('busy', activeTaskAction === taskId);
      button.disabled = claimed || activeTaskAction === taskId;
    }
    syncEditorAccess();
    scheduleTaskPanelPosition();
  }

  function unlockEditorIfEligible() {
    if (taskState.editorUnlocked) return true;
    if (!Object.keys(TASKS).every(id => taskState.completed[id] === true)) return false;
    taskState.editorUnlocked = true;
    return true;
  }

  function syncEditorAccess() {
    const unlocked = taskState.editorUnlocked === true;
    if (!elements.editor) return unlocked;
    elements.editor.disabled = !unlocked;
    elements.editor.setAttribute('aria-disabled', String(!unlocked));
    elements.editor.toggleAttribute('data-task-locked', !unlocked);
    elements.editor.classList.toggle('task-locked', !unlocked);
    elements.editor.title = unlocked ? '' : '完成任务列表中的全部任务后解锁';
    elements.editorLock?.toggleAttribute('hidden', unlocked);
    return unlocked;
  }

  function syncTaskPanelPosition() {
    if (!elements.taskPanel?.style
      || typeof elements.taskPanel.style.setProperty !== 'function'
      || typeof elements.home?.getBoundingClientRect !== 'function'
      || typeof elements.start?.getBoundingClientRect !== 'function') return;
    const homeRect = elements.home.getBoundingClientRect();
    const startRect = elements.start.getBoundingClientRect();
    if (!Number.isFinite(homeRect.top) || !Number.isFinite(startRect.top)) return;
    if (homeRect.width <= 0 || homeRect.height <= 0 || startRect.width <= 0 || startRect.height <= 0) return;
    const layoutHeight = Number(elements.home.offsetHeight || elements.home.clientHeight) || homeRect.height || 1;
    const scaleY = homeRect.height > 0 ? homeRect.height / layoutHeight : 1;
    const localTop = Math.max(0, (startRect.top - homeRect.top) / Math.max(.001, scaleY));
    elements.taskPanel.style.setProperty('--toy-task-start-top', `${localTop.toFixed(2)}px`);
  }

  function scheduleTaskPanelPosition() {
    if (typeof requestAnimationFrame === 'function') requestAnimationFrame(syncTaskPanelPosition);
    else syncTaskPanelPosition();
  }

  function loadToySdk() {
    if (window.toy) return Promise.resolve(window.toy);
    if (sdkPromise) return sdkPromise;
    sdkPromise = new Promise((resolve, reject) => {
      const existing = document.querySelector('script[data-qsd-toy-sdk]');
      const script = existing || document.createElement('script');
      const timeout = setTimeout(() => reject(new Error('Toy SDK加载超时')), 10000);
      const finish = () => {
        clearTimeout(timeout);
        if (window.toy) resolve(window.toy);
        else reject(new Error('Toy SDK不可用'));
      };
      script.addEventListener('load', finish, { once: true });
      script.addEventListener('error', () => { clearTimeout(timeout); reject(new Error('Toy SDK加载失败')); }, { once: true });
      if (!existing) {
        script.dataset.qsdToySdk = 'true';
        script.src = SDK_URL;
        script.async = true;
        document.head.append(script);
      } else if (window.toy) finish();
    }).catch(error => {
      sdkPromise = null;
      throw error;
    });
    return sdkPromise;
  }

  async function requireAbility(ability) {
    const toy = await loadToySdk();
    const supported = typeof toy.isSupport === 'function' ? await toy.isSupport(ability) : typeof toy[ability] === 'function';
    if (!supported || typeof toy[ability] !== 'function') throw new Error(`当前环境不支持${ability}`);
    return toy;
  }

  function clearLegacyInviteQuery() {
    try {
      const url = new URL(location.href);
      if (!url.searchParams.has(LEGACY_INVITE_QUERY_KEY)) return;
      url.searchParams.delete(LEGACY_INVITE_QUERY_KEY);
      history.replaceState(history.state, '', url);
    } catch (_) {}
  }

  function openShareDialog() {
    if (!elements.shareOverlay) return;
    elements.shareOverlay.classList.add('visible');
    elements.shareOverlay.setAttribute('aria-hidden', 'false');
    document.body.classList.add('toy-invite-open');
    requestAnimationFrame(() => elements.shareCopy?.focus({ preventScroll: true }));
  }

  function closeShareDialog() {
    if (!elements.shareOverlay) return;
    elements.shareOverlay.classList.remove('visible');
    elements.shareOverlay.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('toy-invite-open');
  }

  async function prepareWebShare(toy) {
    const canCreateLink = typeof toy.getQrCode === 'function'
      && (!toy.isSupport || await toy.isSupport('getQrCode').catch(() => false));
    if (!canCreateLink) throw new Error('当前Web环境无法生成Toy分享链接');
    const qr = getResponseData(await toy.getQrCode({ path: SHARE_PATH, size: 320 }));
    const shareUrl = String(qr?.url || '').trim();
    if (!shareUrl) throw new Error('平台未返回有效的Toy分享链接');
    const qrBase64 = String(qr?.base64 || '').trim();
    activeShare = { url: shareUrl, qrBase64 };
    if (elements.shareTitle) elements.shareTitle.textContent = '分享游戏';
    if (elements.shareDescription) elements.shareDescription.textContent = '复制链接并发送给朋友，复制成功后即可完成任务。';
    if (elements.shareLink) elements.shareLink.value = shareUrl;
    if (elements.shareQr) {
      elements.shareQr.src = qrBase64;
      elements.shareQr.alt = qrBase64 ? '游戏分享二维码' : '';
      elements.shareQr.classList.toggle('unavailable', !qrBase64);
    }
    elements.shareQrWrap?.toggleAttribute('hidden', !qrBase64);
    openShareDialog();
  }

  async function shareGame() {
    const toy = await loadToySdk();
    const canUseOfficialShare = typeof toy.share === 'function'
      && (!toy.isSupport || await toy.isSupport('share').catch(() => false));
    if (canUseOfficialShare) {
      await toy.share({ path: SHARE_PATH });
      completeTask('share', '分享任务已完成，可以领取奖励');
      showToast('已打开B站分享面板', 'success');
      return { mode: 'app' };
    }
    await prepareWebShare(toy);
    return { mode: 'web' };
  }

  async function copyShareLink() {
    if (!activeShare?.url) throw new Error('分享链接尚未生成');
    try { await navigator.clipboard.writeText(activeShare.url); }
    catch (_) {
      elements.shareLink?.focus();
      elements.shareLink?.select();
      if (typeof document.execCommand !== 'function' || !document.execCommand('copy')) {
        throw new Error('复制失败，请手动复制分享链接');
      }
    }
    completeTask('share', '分享任务已完成，可以领取奖励');
    showToast('分享链接已复制', 'success');
    setTimeout(closeShareDialog, 900);
  }

  function formatDuration(totalSeconds) {
    const seconds = Math.max(0, Math.floor(Number(totalSeconds) || 0));
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const remain = seconds % 60;
    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(remain).padStart(2, '0')}`;
  }

  function encodeFastestTime(seconds) {
    return clampScore(FASTEST_TIME_CEILING - Math.min(FASTEST_TIME_CEILING - 1, Math.max(0, Math.floor(Number(seconds) || 0))));
  }

  function decodeFastestTime(score) {
    return Math.max(0, FASTEST_TIME_CEILING - clampScore(score));
  }

  function formatBoardValue(board, score) {
    const decodedScore = decodeScoreCharacter(score).score;
    if (Number(board) === 2) return formatDuration(decodeFastestTime(decodedScore));
    return decodedScore.toLocaleString('zh-CN');
  }

  function scoresForRun(run) {
    const scores = {
      1: clampScore(Math.max(0, Number(run?.effectiveDamage) || 0)),
      3: clampScore(Math.max(0, Number(run?.finalScore) || 0)),
    };
    if (run?.cleared === true) scores[2] = encodeFastestTime(run.durationSeconds);
    for (const board of Object.keys(scores)) scores[board] = encodeScoreCharacter(scores[board], run?.characterId);
    return scores;
  }

  function mergeBest(target, scores) {
    for (const [board, score] of Object.entries(scores)) target[board] = Math.max(Number(target[board]) || 0, score);
    return target;
  }

  function queueRunScores(run) {
    if (!run || !['death', 'victory'].includes(run.reason)) return;
    completeTask('play', '游玩任务已完成，可以领取奖励');
    if (!isLeaderboardSubmissionEligible()) {
      removeStoredKey(PENDING_KEY);
      showToast(`${EDITOR_RANKING_WARNING}，重置全部后可恢复`, 'error');
      return false;
    }
    const scores = scoresForRun(run);
    saveJson(LOCAL_BEST_KEY, mergeBest(loadJson(LOCAL_BEST_KEY), scores));
    saveJson(PENDING_KEY, mergeBest(loadJson(PENDING_KEY), scores));
    void flushPendingScores().catch(() => {});
    return true;
  }

  async function flushPendingScores() {
    if (!isLeaderboardSubmissionEligible()) { removeStoredKey(PENDING_KEY); return false; }
    const pending = loadJson(PENDING_KEY);
    const entries = Object.entries(pending).filter(([, score]) => Number.isFinite(Number(score)));
    if (!entries.length) return true;
    const toy = await requireAbility('submitScore');
    for (const [board, rawScore] of entries) {
      await toy.submitScore({ board: Number(board), score: clampScore(rawScore) });
      const latest = loadJson(PENDING_KEY);
      if (Number(latest[board]) === Number(rawScore)) {
        delete latest[board];
        saveJson(PENDING_KEY, latest);
      }
    }
    return true;
  }

  function setBusy(button, busy) {
    if (!button) return;
    button.disabled = !!busy;
    button.classList.toggle('busy', !!busy);
  }

  async function withButton(button, task) {
    if (!button || button.disabled) return;
    setBusy(button, true);
    try { await task(); } catch (error) {
      showToast(error?.message || '操作失败', 'error');
      if (button === elements.taskRefresh) setTaskStatus(error?.message || '刷新失败', 'error');
    }
    finally { setBusy(button, false); }
  }

  async function navigateToTarget(type, id, fallbackUrl) {
    try {
      const toy = await requireAbility('navigate');
      await toy.navigate({ type, id: String(id), extra: { from: 'shenmo-world-brawl-task' } });
      return;
    } catch (_) {}
    window.open(String(fallbackUrl || ''), '_blank', 'noopener,noreferrer');
  }

  async function followAuthor() {
    try {
      const toy = await loadToySdk();
      if (typeof toy.getAuthorRelation === 'function') {
        const relationResponse = await toy.getAuthorRelation();
        const relation = relationResponse?.data || relationResponse || {};
        if (relation.isFollowing) {
          completeTask('follow', '已识别关注状态，可以领取奖励');
          showToast('你已经关注作者了', 'success');
          return;
        }
      }
    } catch (_) {}
    await navigateToTarget('space', TARGET_AUTHOR_MID, TARGET_AUTHOR_URL);
  }

  async function openGameAuthor() {
    await navigateToTarget('space', GAME_AUTHOR_MID, GAME_AUTHOR_URL);
  }

  async function goToCoin() {
    const dailyCoin = ensureDailyTaskState();
    if (!dailyCoin.completed) {
      setTaskStatus('正在核验指定视频投币状态…');
      try {
        const toy = await loadToySdk();
        const result = applyDailyCoinCounts(dailyCoin, await readAuthorVideoCoinCounts(toy));
        if (result.completed) {
          completeTask('coin', '指定视频已投满2枚，可以领取奖励');
          showToast('今日投币任务已完成', 'success');
          return;
        }
        saveTaskState();
      } catch (error) {
        setTaskStatus(error?.message || '投币状态核验失败，请稍后重试', 'error');
        throw error;
      }
    }
    showToast('指定视频投满2枚可直接完成每日任务');
    await navigateToTarget('video', DAILY_COIN_DIRECT_BVID, DAILY_COIN_DIRECT_URL);
  }

  function getResponseData(response) {
    return response?.data || response || {};
  }

  function responseItems(response) {
    const data = getResponseData(response);
    return Array.isArray(data) ? data : Array.isArray(data.items) ? data.items : Array.isArray(response?.items) ? response.items : [];
  }

  function requestJsonp(url, timeoutMs = 2500) {
    return new Promise((resolve, reject) => {
      const callbackName = `__qsdToyJsonp${Date.now()}${Math.random().toString(36).slice(2)}`;
      const script = document.createElement('script');
      const separator = String(url).includes('?') ? '&' : '?';
      let settled = false;
      let timer = 0;
      const cleanup = () => {
        clearTimeout(timer);
        try { delete window[callbackName]; } catch (_) { window[callbackName] = undefined; }
        script.remove?.();
      };
      const finish = (error, value) => {
        if (settled) return;
        settled = true;
        cleanup();
        if (error) reject(error); else resolve(value);
      };
      window[callbackName] = value => finish(null, value);
      script.onerror = () => finish(new Error('作者视频列表加载失败'));
      script.async = true;
      script.src = `${url}${separator}jsonp=jsonp&callback=${encodeURIComponent(callbackName)}&_=${Date.now()}`;
      document.head.append(script);
      timer = setTimeout(() => finish(new Error('作者视频列表加载超时')), timeoutMs);
    });
  }

  async function discoverAuthorVideoAids() {
    const discovered = [];
    const seen = new Set();
    const addAid = value => {
      const aid = Math.floor(Number(value) || 0);
      if (aid > 0 && !seen.has(aid)) { seen.add(aid); discovered.push(aid); }
    };
    const pages = [];
    addAid(DAILY_COIN_DIRECT_AID);
    for (let page = 1; page <= AUTHOR_VIDEO_SEARCH_PAGES; page += 1) {
      const params = new URLSearchParams({
        search_type: 'video', keyword: TARGET_AUTHOR_NAME, order: 'pubdate', page: String(page),
      });
      pages.push(requestJsonp(`${AUTHOR_VIDEO_SEARCH_URL}?${params}`));
    }
    const results = await Promise.allSettled(pages);
    for (const result of results) {
      if (result.status !== 'fulfilled' || Number(result.value?.code) !== 0) continue;
      const items = Array.isArray(result.value?.data?.result) ? result.value.data.result : [];
      for (const item of items) if (String(item?.mid || '') === TARGET_AUTHOR_MID) addAid(item.aid);
    }
    for (const aid of AUTHOR_VIDEO_FALLBACK_AIDS) addAid(aid);
    return discovered;
  }

  async function readAuthorVideoCoinCounts(toy) {
    if (typeof toy.getVideoUserActions !== 'function') throw new Error('当前环境无法核验投币状态');
    const aids = await discoverAuthorVideoAids();
    if (!aids.length) throw new Error('暂时无法读取作者主页视频');
    const counts = {};
    const batches = [];
    for (let offset = 0; offset < aids.length; offset += 50) batches.push(aids.slice(offset, offset + 50));
    const responses = await Promise.all(batches.map(batch => toy.getVideoUserActions({ aids: batch })));
    for (const response of responses) {
      for (const action of responseItems(response)) {
        const aid = Math.floor(Number(action?.aid) || 0);
        if (aid > 0 && action?.status === 'ok') counts[aid] = Math.max(0, Math.floor(Number(action.coinCount) || 0));
      }
    }
    return counts;
  }

  function countNewDailyCoins(baseline, current) {
    const ids = new Set([...Object.keys(baseline || {}), ...Object.keys(current || {})]);
    let total = 0;
    for (const aid of ids) {
      if (Number(aid) === DAILY_COIN_DIRECT_AID) continue;
      total += Math.max(0, (Number(current?.[aid]) || 0) - (Number(baseline?.[aid]) || 0));
    }
    return Math.min(2, Math.floor(total));
  }

  function makeDailyCoinBaseline(current) {
    const baseline = { ...(current || {}) };
    delete baseline[DAILY_COIN_DIRECT_AID];
    delete baseline[String(DAILY_COIN_DIRECT_AID)];
    return baseline;
  }

  function applyDailyCoinCounts(dailyCoin, currentCounts) {
    if ((Number(currentCounts?.[DAILY_COIN_DIRECT_AID]) || 0) >= 2) {
      dailyCoin.progress = 2;
      return { completed: true, direct: true, baselineCreated: false };
    }
    if (dailyCoin.baselineReady !== true) {
      dailyCoin.baseline = makeDailyCoinBaseline(currentCounts);
      dailyCoin.baselineReady = true;
      dailyCoin.progress = 0;
      return { completed: false, direct: false, baselineCreated: true };
    }
    dailyCoin.progress = countNewDailyCoins(dailyCoin.baseline, currentCounts);
    return { completed: dailyCoin.progress >= 2, direct: false, baselineCreated: false };
  }

  async function refreshTaskState() {
    setTaskStatus('正在识别关注与投币状态…');
    const toy = await loadToySdk();
    let authorName = '';
    let authorMid = '';
    if (typeof toy.getAuthorProfile === 'function') {
      const profile = getResponseData(await toy.getAuthorProfile());
      authorName = String(profile.nickname || profile.name || '').trim();
      authorMid = String(profile.mid || profile.uid || profile.id || '').trim();
      if (authorName && elements.followTaskTitle) elements.followTaskTitle.textContent = `关注${authorName}UP`;
    }
    if (authorMid && authorMid !== TARGET_AUTHOR_MID) throw new Error('当前Toy作者与任务目标UP不一致');
    const messages = [];
    if (typeof toy.getAuthorRelation === 'function') {
      const relation = getResponseData(await toy.getAuthorRelation());
      if (relation.isFollowing === true) {
        completeTask('follow');
        messages.push('已关注UP');
      } else messages.push('尚未关注UP');
    } else messages.push('当前环境无法识别关注状态');
    const dailyCoin = ensureDailyTaskState();
    if (dailyCoin.completed) messages.push('今日投币任务已完成');
    else {
      const currentCounts = await readAuthorVideoCoinCounts(toy);
      const result = applyDailyCoinCounts(dailyCoin, currentCounts);
      if (result.completed) {
        completeTask('coin');
        messages.push(result.direct ? '指定视频已投币2枚' : '今日已新增投币2枚');
      } else if (result.baselineCreated) {
        saveTaskState();
        messages.push('今日投币基准已建立，请前往主页投币两枚');
      } else {
        saveTaskState();
        messages.push(`今日投币 ${dailyCoin.progress}/2`);
      }
    }
    messages.push(taskState.completed.share ? '分享任务已完成' : '分享任务未完成');
    renderTasks();
    setTaskStatus(messages.join(' · '), taskState.completed.follow || taskState.completed.share ? 'success' : '');
  }

  function claimTaskReward(taskId) {
    const dailyCoin = ensureDailyTaskState();
    const definition = TASKS[taskId];
    if (!definition || !taskState.completed[taskId] || taskState.claimed[taskId]) return;
    const rewardApi = window.QSDTaskRewards;
    if (!rewardApi?.grantDiamonds) throw new Error('游戏奖励模块尚未加载完成');
    const rewardId = definition.daily ? `${definition.rewardId}:${dailyCoin.date}` : definition.rewardId;
    const result = rewardApi.grantDiamonds(rewardId);
    if (!result || (result.granted !== true && result.reason !== 'claimed')) throw new Error('奖励领取失败');
    taskState.claimed[taskId] = true;
    if (taskId === 'coin') dailyCoin.claimed = true;
    saveTaskState();
    renderTasks();
    setTaskStatus(`已领取 ${definition.reward} 颗钻石`, 'success');
    showToast(`钻石 +${definition.reward}`, 'success');
  }

  async function handleTaskAction(taskId) {
    if (!TASKS[taskId] || activeTaskAction) return;
    ensureDailyTaskState();
    if (taskState.completed[taskId]) { claimTaskReward(taskId); return; }
    activeTaskAction = taskId;
    renderTasks();
    try {
      if (taskId === 'follow') await followAuthor();
      else if (taskId === 'share') await shareGame();
      else if (taskId === 'coin') await goToCoin();
      else if (taskId === 'play') document.getElementById('mainMenuStartButton')?.click();
    } catch (error) {
      showToast(error?.message || '操作失败', 'error');
      setTaskStatus(error?.message || '操作失败', 'error');
    } finally {
      activeTaskAction = '';
      renderTasks();
    }
  }

  function setBoard(board) {
    activeBoard = BOARD_INFO[board] ? Number(board) : 1;
    for (const tab of elements.tabs) {
      const selected = Number(tab.dataset.board) === activeBoard;
      tab.classList.toggle('selected', selected);
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
    }
    const info = BOARD_INFO[activeBoard];
    if (elements.metricTitle) elements.metricTitle.textContent = info.title;
    if (elements.metricDescription) elements.metricDescription.textContent = info.description;
    void loadBoard(activeBoard);
  }

  function renderRows(board, rows) {
    if (!elements.list) return;
    elements.list.replaceChildren();
    let visibleRank = 0;
    for (const raw of filterKnownCharacterRows(rows)) {
      const item = raw || {};
      const row = document.createElement('li');
      row.className = 'toy-leaderboard-row';
      const rank = document.createElement('span');
      rank.className = 'toy-leaderboard-rank';
      rank.textContent = `#${++visibleRank}`;
      const player = document.createElement('span');
      player.className = 'toy-leaderboard-player';
      if (item.avatar) {
        const avatar = document.createElement('img');
        avatar.src = String(item.avatar).startsWith('//') ? `https:${item.avatar}` : String(item.avatar);
        avatar.alt = '';
        avatar.referrerPolicy = 'no-referrer';
        player.append(avatar);
      }
      const nickname = document.createElement('span');
      nickname.textContent = String(item.nickname || '匿名玩家').slice(0, 32);
      player.append(nickname);
      const decodedCharacter = decodeScoreCharacter(item.score).character;
      const character = document.createElement('span');
      character.className = 'toy-leaderboard-character';
      const characterPortraitSource = getCharacterPortraitSource(decodedCharacter);
      if (characterPortraitSource) {
        const characterPortrait = document.createElement('img');
        characterPortrait.src = characterPortraitSource;
        characterPortrait.alt = '';
        characterPortrait.setAttribute('aria-hidden', 'true');
        character.append(characterPortrait);
      }
      const characterName = document.createElement('span');
      characterName.textContent = decodedCharacter?.name || '角色未知';
      character.append(characterName);
      const score = document.createElement('strong');
      score.className = 'toy-leaderboard-score';
      score.textContent = formatBoardValue(board, item.score);
      row.append(rank, player, character, score);
      elements.list.append(row);
    }
  }

  function renderLocalBoard(board) {
    const local = loadJson(LOCAL_BEST_KEY);
    const score = Number(local[board]);
    const rows = Number.isFinite(score) && score > 0 ? [{ rank: 1, score, nickname: '本机最佳', avatar: '' }] : [];
    renderRows(board, rows);
    if (elements.mine) elements.mine.textContent = rows.length ? `本机记录：${formatBoardValue(board, score)}` : '本机记录：暂无';
    if (elements.status) elements.status.textContent = rows.length ? 'Toy排行榜暂不可用，暂时显示本机最佳记录。' : 'Toy排行榜暂不可用，完成一局后会在这里显示本机记录。';
  }

  async function loadBoard(board) {
    const generation = ++requestGeneration;
    if (elements.status) elements.status.textContent = '正在连接排行榜…';
    if (elements.list) elements.list.replaceChildren();
    if (elements.mine) elements.mine.textContent = '我的排名：--';
    try {
      try { await flushPendingScores(); } catch (_) {}
      const toy = await loadToySdk();
      if (!(await toy.isSupport?.('getRankList'))) throw new Error('当前环境不支持排行榜');
      const [rankResponse, mineResponse] = await Promise.all([
        toy.getRankList({ board, period: 'all', limit: 100 }),
        typeof toy.getMyRank === 'function' ? toy.getMyRank({ board, period: 'all' }).catch(() => null) : null,
      ]);
      if (generation !== requestGeneration || board !== activeBoard) return;
      const rawRows = Array.isArray(rankResponse) ? rankResponse : Array.isArray(rankResponse?.items) ? rankResponse.items : [];
      const rows = filterKnownCharacterRows(rawRows).slice(0, 50);
      renderRows(board, rows);
      if (elements.mine) {
        const mine = mineResponse?.data || mineResponse;
        const myCharacter = decodeScoreCharacter(mine?.score).character;
        elements.mine.textContent = mine?.ranked && myCharacter?.id !== 'unknown' ? `我的排名：#${mine.rank} · ${formatBoardValue(board, mine.score)} · ${myCharacter.name}` : '我的排名：未上榜';
      }
      if (elements.status) elements.status.textContent = rows.length ? `已显示前${rows.length}名` : '榜单暂时没有记录';
    } catch (error) {
      if (generation !== requestGeneration) return;
      renderLocalBoard(board);
      if (elements.status) elements.status.textContent = `${error?.message || '排行榜加载失败'}；已显示本机记录。`;
    }
  }

  function openLeaderboard() {
    if (!elements.overlay) return;
    elements.overlay.classList.add('visible');
    elements.overlay.setAttribute('aria-hidden', 'false');
    document.body.classList.add('toy-leaderboard-open');
    setBoard(activeBoard);
    requestAnimationFrame(() => elements.tabs.find(tab => Number(tab.dataset.board) === activeBoard)?.focus({ preventScroll: true }));
  }

  function closeLeaderboard() {
    if (!elements.overlay) return;
    requestGeneration += 1;
    elements.overlay.classList.remove('visible');
    elements.overlay.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('toy-leaderboard-open');
    elements.open?.focus({ preventScroll: true });
  }

  elements.gameAuthor?.addEventListener('click', () => withButton(elements.gameAuthor, openGameAuthor));
  elements.taskRefresh?.addEventListener('click', () => withButton(elements.taskRefresh, refreshTaskState));
  elements.shareClose?.addEventListener('click', closeShareDialog);
  elements.shareCopy?.addEventListener('click', () => withButton(elements.shareCopy, copyShareLink));
  elements.shareOverlay?.addEventListener('click', event => { if (event.target === elements.shareOverlay) closeShareDialog(); });
  for (const button of elements.taskActions) button.addEventListener('click', () => void handleTaskAction(button.dataset.taskAction));
  elements.open?.addEventListener('click', openLeaderboard);
  elements.close?.addEventListener('click', closeLeaderboard);
  elements.overlay?.addEventListener('click', event => { if (event.target === elements.overlay) closeLeaderboard(); });
  for (const tab of elements.tabs) tab.addEventListener('click', () => setBoard(Number(tab.dataset.board)));
  window.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    if (elements.shareOverlay?.classList.contains('visible')) { event.preventDefault(); closeShareDialog(); return; }
    if (elements.overlay?.classList.contains('visible')) { event.preventDefault(); closeLeaderboard(); }
  }, true);
  window.addEventListener('qsd:run-finished', event => queueRunScores(event.detail));
  window.addEventListener('qsd:leaderboard-eligibility-changed', event => {
    if (event?.detail?.eligible === false) {
      removeStoredKey(PENDING_KEY);
      showToast(`${EDITOR_RANKING_WARNING}，重置全部后可恢复`, 'error');
    }
  });
  window.addEventListener('resize', scheduleTaskPanelPosition, { passive: true });
  window.visualViewport?.addEventListener('resize', scheduleTaskPanelPosition, { passive: true });
  if (typeof ResizeObserver === 'function' && elements.home && elements.start) {
    const taskPanelObserver = new ResizeObserver(scheduleTaskPanelPosition);
    taskPanelObserver.observe(elements.home);
    taskPanelObserver.observe(elements.start);
  }

  renderTasks();
  scheduleTaskPanelPosition();
  clearLegacyInviteQuery();
  purgeUnknownCharacterScores();
  if (!isLeaderboardSubmissionEligible()) removeStoredKey(PENDING_KEY);

  window.QSDBilibiliToy = Object.freeze({
    openLeaderboard,
    closeLeaderboard,
    submitRun: queueRunScores,
    flushPendingScores,
    formatDuration,
    calculateBoardScores: scoresForRun,
    isLeaderboardSubmissionEligible,
    shareGame,
    refreshTasks: refreshTaskState,
    getTaskState: () => { ensureDailyTaskState(); return JSON.parse(JSON.stringify(taskState)); },
  });
})();
