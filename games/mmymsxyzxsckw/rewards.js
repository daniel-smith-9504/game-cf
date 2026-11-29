'use strict';

const PULL_COST = 10;
const DAILY_LOGIN_COINS = 100;
const VIDEO_REWARD_COINS = 5000;
const REQUIRED_VIDEO_COINS = 2;
const REWARD_VIDEO_BVID = 'BV1G8Wz6bEXV';
const ADDITIONAL_REWARD_VIDEO_BVID = 'BV1U9ypz6EHf';
const SPECIAL_VIDEOS = [
  { bvid: ADDITIONAL_REWARD_VIDEO_BVID, panelId: 'new-video-reward' },
  { bvid: REWARD_VIDEO_BVID, panelId: 'original-video-reward' }
].filter(video => isVideoBvid(video.bvid));
const SPECIAL_REWARDS = new Map(SPECIAL_VIDEOS.map(({ bvid }) => [bvid, {
  version: 0,
  eligible: false,
  status: '完成互动后返回游戏核验。',
  pending: null,
  claiming: false,
  controls: null
}]));
const VIDEO_TASK_REWARDS = { liked: 100, coin: 300, favorited: 200 };
const VIDEO_TASK_BATCH_SIZE = 50;
const ORDINARY_VIDEOS = [
  // Maintained from publicly visible submissions. Toy verifies authorship and all interactions.
  { bvid: 'BV1QpsD6dEF7', title: '短视频模拟器' },
  { bvid: 'BV1jWs16DEJG', title: '咒术跳一跳' },
  { bvid: 'BV1eCsk6gECq', title: '奶蛙降智小游戏' },
  { bvid: 'BV1ujsc6mEtY', title: 'S16 闯关游戏' },
  { bvid: 'BV1EEsp6dEw4', title: '我让 B 站滚走了' },
  { bvid: 'BV1jns36REyC', title: '词条拼装大战 · 自由构筑' },
  { bvid: 'BV1upWh6wEsP', title: '极寒末世囤货模拟器' },
  { bvid: 'BV1ZeWo6UEPp', title: '测测你是哪种人类' },
  { bvid: 'BV1ARWX6SEm7', title: '棋子卡牌对战' },
  { bvid: 'BV1HQWt6yED3', title: '自己制作游戏技能' },
  { bvid: 'BV1s1Wt6UE9a', title: '这个游戏是扎啤做的吧' },
  { bvid: 'BV12g4E6aEmw', title: '万梗球 · 大运更新' },
  { bvid: 'BV1mUWn6YEGk', title: '万梗球 · BOSS 与团队模式' },
  { bvid: 'BV1J2WH69EnC', title: '画地为牢' },
  { bvid: 'BV1XC4n6mEM7', title: '手搓同款小游戏' },
  { bvid: 'BV1ZV4Y6dEQe', title: '半夜 2:40 · 心理问卷' },
  { bvid: 'BV1BS4h6WEQE', title: '小球斗蛐蛐' },
  { bvid: 'BV14Px968EoP', title: '蔡徐坤柠檬茶' },
  { bvid: 'BV12z4c6UEoo', title: '大肥鱼冒险' },
  { bvid: 'BV1MpxC6qEUd', title: '一个简单的木鱼' },
  { bvid: 'BV1Rixv6REKC', title: '大肥鱼吃小米饭' },
  { bvid: 'BV1Aosf6iEwA', title: '没有限制的游戏开发' },
  { bvid: 'BV1mpxr6fEcM', title: '人人都是第一' },
  { bvid: 'BV1PFHF6fEju', title: '经典 2048' }
];
const TOY_SDK_URL = '_ext/s1.hdslb.com/bfs/seed/toy/app/sdk/toy-sdk.js';
const TOY_CHECK_TIMEOUT = 9000;

let rewardReturnTimer = null;
let toySdkPromise = null;
let videoTaskVersion = 0;
let videoTaskCheck = null;
let videoTaskLastAttempt = null;
let videoTaskStatus = '';

function shanghaiDateKey(date=new Date()){
  const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(date);
  const part=Object.fromEntries(parts.map(p=>[p.type,p.value]));
  return part.year+'-'+part.month+'-'+part.day;
}
function isVideoBvid(value){
  return typeof value === 'string' && /^BV[0-9A-Za-z]{10}$/.test(value);
}
function isSpecialVideo(bvid){
  return SPECIAL_REWARDS.has(bvid);
}
function videoTaskBvids(){
  const bvids = new Set(ORDINARY_VIDEOS.map(video => video.bvid));
  for (const [bvid, receipt] of Object.entries(state.videoTaskClaims || {})) {
    if (receipt.liked || receipt.favorited || receipt.coinCount > 0) bvids.add(bvid);
  }
  return [...bvids].filter(bvid => isVideoBvid(bvid) && !isSpecialVideo(bvid));
}
function rewardReceipt(bvid){
  return state.videoTaskClaims?.[bvid] || { liked: false, favorited: false, coinCount: 0, special: false };
}
function hasClaimedSpecialReward(bvid){
  return rewardReceipt(bvid).special || (bvid === REWARD_VIDEO_BVID && state.videoRewardClaimed);
}
function creditVideoRewards(receipts, amount){
  const coins = state.coins + amount;
  if (!Number.isSafeInteger(coins)) return false;

  const previousCoins = state.coins;
  const previousClaims = state.videoTaskClaims;
  const previousLegacyClaim = state.videoRewardClaimed;
  state.coins = coins;
  state.videoTaskClaims = { ...previousClaims, ...receipts };
  if (receipts[REWARD_VIDEO_BVID]?.special) state.videoRewardClaimed = true;
  if (persist()) return true;

  state.coins = previousCoins;
  state.videoTaskClaims = previousClaims;
  state.videoRewardClaimed = previousLegacyClaim;
  return false;
}
function ensureDailyLoginReward(){
  const today=shanghaiDateKey();
  if(state.lastLoginDate===today)return false;
  state.coins+=DAILY_LOGIN_COINS;
  state.lastLoginDate=today;
  persist();
  updateRewardUI();
  toast('每日登录奖励到账：+'+DAILY_LOGIN_COINS+' 金币。');
  return true;
}
function chargeForDraw(count){
  if(![1,10].includes(count))return false;
  const cost=count*PULL_COST;
  if(state.coins<cost){
    toast('金币不足：'+(count===1?'单抽需要 10':'十连需要 100')+' 金币。');
    return false;
  }
  state.coins-=cost;
  persist();
  updateRewardUI();
  return true;
}
function updateRewardUI(){
  const coinCount=$('#coin-count');
  if(!coinCount)return;
  coinCount.textContent=state.coins.toLocaleString('zh-CN');
  const dailyStatus=$('#daily-reward-status');
  if(dailyStatus){
    dailyStatus.textContent=state.lastLoginDate===shanghaiDateKey()?'今日已到账 +100 金币':'今日尚未领取';
  }
  for (const [bvid, reward] of SPECIAL_REWARDS) {
    if (!reward.controls) continue;
    const { status, check, claim } = reward.controls;
    const claimed = hasClaimedSpecialReward(bvid);
    const busy = Boolean(reward.pending || reward.claiming);
    status.textContent = claimed ? '本视频的奖励已领取。' : reward.status;
    check.disabled = claimed || busy;
    check.textContent = reward.pending ? '正在检查…' : '检查互动';
    claim.disabled = claimed || busy || !reward.eligible;
    claim.textContent = claimed ? '奖励已领取' : '领取 5000 金币';
  }
  updateVideoTaskUI();
  if(typeof updateAssistantUI==='function')updateAssistantUI();
}
function toyStatusMessage(status){
  const messages={
    unauthorized:'B站登录状态未通过验证，请在 Bilibili Toy 中登录后重试。',
    unsupported:'当前环境不支持互动查询，请从 Bilibili Toy 页面打开。',
    denied:'尚未授权读取互动状态，请在 B站 Toy 内授权后重新检查。',
    unavailable:'互动状态暂时无法读取，请稍后点击「检查互动」。',
    sdk_load_failed:'官方互动服务加载失败，请联网后点击「检查互动」重试。',
    author_mismatch:'这个视频不是魔魔园发布或参与共创的视频。',
    video_not_found:'找不到该视频，或当前账号无法查看。',
    video_reply_mismatch:'查询结果没有匹配这个 BV 号。请核对视频后重试。',
    video_fields_missing:'视频互动数据不完整，请返回游戏后重试。',
    timeout:'互动查询超时，奖励保持锁定；稍后可手动重试。'
  };
  return messages[status]||('互动查询未成功（'+String(status||'未知状态')+'），奖励保持锁定。');
}
function withToyTimeout(factory){
  let timer;
  return Promise.race([
    Promise.resolve().then(factory),
    new Promise((_,reject)=>{timer=setTimeout(()=>reject(Object.assign(new Error('Toy SDK 查询超时'),{fanverseStatus:'timeout'})),TOY_CHECK_TIMEOUT);})
  ]).finally(()=>clearTimeout(timer));
}
function loadToySdk(){
  if(window.toy)return Promise.resolve(window.toy);
  if(toySdkPromise)return toySdkPromise;
  toySdkPromise=new Promise((resolve,reject)=>{
    const script=document.createElement('script');
    let finished=false;
    const finish=error=>{
      if(finished)return;
      finished=true;
      clearTimeout(loadTimer);
      if(error){script.remove();reject(error);}
      else resolve(window.toy);
    };
    const loadTimer=setTimeout(()=>finish(Object.assign(new Error('Toy SDK 加载超时'),{fanverseStatus:'timeout'})),TOY_CHECK_TIMEOUT);
    script.src=TOY_SDK_URL;
    script.async=true;
    script.dataset.fanverseToySdk='true';
    script.onload=()=>finish(window.toy?null:Object.assign(new Error('Toy SDK 未提供 window.toy'),{fanverseStatus:'sdk_load_failed'}));
    script.onerror=()=>finish(Object.assign(new Error('Toy SDK 加载失败'),{fanverseStatus:'sdk_load_failed'}));
    try{document.head.append(script);}
    catch(error){finish(Object.assign(new Error('Toy SDK 加载失败'),{fanverseStatus:'sdk_load_failed'}));}
  }).catch(error=>{toySdkPromise=null;throw error;});
  return toySdkPromise;
}
function invalidateBiliReward(reward, status){
  reward.version++;
  reward.pending = null;
  reward.eligible = false;
  reward.status = status;
}
function navigateToyVideo(bvid, reportFailure){
  const api = window.toy;
  if (typeof api?.navigate !== 'function') {
    reportFailure('暂时无法站内打开视频，请在 B站 App 的 Toy 中稍后重试。');
    if (!api) void loadToySdk().catch(() => {});
    return;
  }
  const onFailure = () => reportFailure('站内打开视频失败，请稍后重试。');
  try {
    // Keep the native bridge call in the user's click.
    Promise.resolve(api.navigate({ type: 'video', id: bvid })).catch(onFailure);
  } catch {
    onFailure();
  }
}
function openRewardVideo(bvid){
  const reward = SPECIAL_REWARDS.get(bvid);
  invalidateBiliReward(reward, '返回游戏后会重新检查关注和三连。');
  updateRewardUI();
  const version = reward.version;
  navigateToyVideo(bvid, message => {
    if (version !== reward.version) return;
    invalidateBiliReward(reward, message);
    updateRewardUI();
  });
}
function getVideoActionsError(status){
  return Object.assign(new Error(status), { fanverseStatus: status });
}
async function fetchVideoActionBatch(api, bvids){
  if (typeof api?.getVideoUserActions !== 'function') throw getVideoActionsError('unsupported');
  const response = await withToyTimeout(() => api.getVideoUserActions({ videos: bvids.map(bvid => ({ bvid })) }));
  if (!['ok', 'partial'].includes(response?.status)) throw getVideoActionsError(response?.status || 'unavailable');
  if (!Array.isArray(response.items)) throw getVideoActionsError('video_reply_mismatch');
  return response.items;
}
function checkedVideoAction(items, bvid){
  const matches = items.filter(item => item?.bvid === bvid);
  if (matches.length !== 1) throw getVideoActionsError('video_reply_mismatch');

  const item = matches[0];
  if (item.status !== 'ok') throw getVideoActionsError(item.status || 'unavailable');
  if (typeof item.liked !== 'boolean' || typeof item.favorited !== 'boolean' ||
      !Number.isSafeInteger(item.coinCount) || item.coinCount < 0) {
    throw getVideoActionsError('video_fields_missing');
  }
  return item;
}
function startSpecialRewardChecks(bvids){
  if (document.hidden) return;
  const requests = [];
  for (const bvid of bvids) {
    const reward = SPECIAL_REWARDS.get(bvid);
    if (!reward || reward.pending || hasClaimedSpecialReward(bvid)) continue;
    reward.eligible = false;
    reward.status = '正在检查关注与视频三连…';
    requests.push({ bvid, reward, version: reward.version });
  }
  if (!requests.length) return;

  const results = (async () => {
    const api = await loadToySdk();
    const current = requests.filter(({ reward, version }) => reward.version === version && !document.hidden);
    if (!current.length) return null;
    if (typeof api?.getAuthorRelation !== 'function') throw getVideoActionsError('unsupported');
    return Promise.all([
      withToyTimeout(() => api.getAuthorRelation()),
      fetchVideoActionBatch(api, current.map(({ bvid }) => bvid))
    ]);
  })();

  for (const { bvid, reward, version } of requests) {
    const isCurrent = () => reward.version === version && !document.hidden;
    const pending = (async () => {
      try {
        const result = await results;
        if (!result || !isCurrent()) return false;
        const [follow, items] = result;
        if (follow?.status !== 'ok') throw getVideoActionsError(follow?.status || 'unavailable');
        if (typeof follow.data?.isFollowing !== 'boolean') throw getVideoActionsError('关注状态缺失');
        const video = checkedVideoAction(items, bvid);
        const issues = [];
        if (!follow.data.isFollowing) issues.push('尚未关注魔魔园。');
        if (!video.liked) issues.push('尚未点赞本条视频。');
        if (video.coinCount < REQUIRED_VIDEO_COINS) issues.push('已投 ' + video.coinCount + '/2 枚币。');
        if (!video.favorited) issues.push('尚未收藏本条视频。');
        reward.eligible = issues.length === 0;
        reward.status = reward.eligible ? '互动已通过验证，可以领取 5000 金币。' : issues.join(' ');
        return reward.eligible;
      } catch (error) {
        if (isCurrent()) reward.status = toyStatusMessage(error?.fanverseStatus || error?.status || 'unavailable');
        return false;
      } finally {
        if (reward.pending === pending) reward.pending = null;
        updateRewardUI();
      }
    })();
    reward.pending = pending;
  }
  updateRewardUI();
}
function checkBiliReward(bvid){
  if (document.hidden) return Promise.resolve(false);
  startSpecialRewardChecks([bvid]);
  return SPECIAL_REWARDS.get(bvid)?.pending || Promise.resolve(false);
}
async function claimBiliReward(bvid){
  const reward = SPECIAL_REWARDS.get(bvid);
  if (!reward || reward.claiming || hasClaimedSpecialReward(bvid)) return;
  const version = reward.version;
  reward.claiming = true;
  updateRewardUI();
  try {
    const eligible = await checkBiliReward(bvid);
    if (version !== reward.version || document.hidden || hasClaimedSpecialReward(bvid)) return;
    if (!eligible) {
      toast('互动奖励未通过验证，金币未发放。');
      return;
    }
    if (!creditVideoRewards({ [bvid]: { ...rewardReceipt(bvid), special: true } }, VIDEO_REWARD_COINS)) {
      reward.status = '暂时无法保存领奖记录，请稍后再试。';
      return;
    }
    renderAll();
    toast('粉丝特别补给到账：+'+VIDEO_REWARD_COINS+' 金币！');
  } finally {
    reward.claiming = false;
    updateRewardUI();
  }
}
function updateVideoTaskUI(){
  const status = $('#video-task-status');
  if (!status) return;
  const bvid = $('#video-task-select').value;
  const checking = videoTaskCheck?.version === videoTaskVersion;
  $('#video-task-open').disabled = !ORDINARY_VIDEOS.some(video => video.bvid === bvid);
  const retry = $('#video-task-retry');
  retry.disabled = checking;
  retry.textContent = checking ? '正在核验…' : '重新核验';
  status.textContent = videoTaskStatus || '选一条视频完成互动，回来后自动核验并发放金币。';
}
function invalidateVideoTask(message = ''){
  videoTaskVersion++;
  videoTaskStatus = message;
  updateVideoTaskUI();
}
function videoTaskProgress(bvid, actions){
  const previous = rewardReceipt(bvid);
  const receipt = {
    ...previous,
    liked: previous.liked || actions.liked,
    favorited: previous.favorited || actions.favorited,
    coinCount: Math.max(previous.coinCount, actions.coinCount)
  };
  const earnedCoins = receipt.coinCount - previous.coinCount;
  const amount = earnedCoins * VIDEO_TASK_REWARDS.coin +
    (receipt.liked && !previous.liked ? VIDEO_TASK_REWARDS.liked : 0) +
    (receipt.favorited && !previous.favorited ? VIDEO_TASK_REWARDS.favorited : 0);
  return { receipt, amount };
}
function checkOrdinaryVideoRewards(force = false){
  if (document.hidden || !$('#video-task-status')) return;
  const bvids = videoTaskBvids();
  if (!bvids.length) return;
  const version = videoTaskVersion;
  if (videoTaskCheck?.version === version) return videoTaskCheck.promise;
  if (!force && videoTaskLastAttempt?.version === version && Date.now() - videoTaskLastAttempt.time < 1500) return;
  const check = { version, promise: null };
  videoTaskCheck = check;
  videoTaskLastAttempt = { version, time: Date.now() };
  videoTaskStatus = '正在核验任务视频的互动…';
  updateVideoTaskUI();
  check.promise = (async () => {
    const isCurrent = () => version === videoTaskVersion && !document.hidden;
    try {
      const api = await loadToySdk();
      if (!isCurrent()) return;
      const receipts = {};
      const problems = new Set();
      let amount = 0;
      let checked = 0;
      for (let offset = 0; offset < bvids.length; offset += VIDEO_TASK_BATCH_SIZE) {
        const batch = bvids.slice(offset, offset + VIDEO_TASK_BATCH_SIZE);
        const items = await fetchVideoActionBatch(api, batch);
        if (!isCurrent()) return;
        for (const bvid of batch) {
          try {
            const progress = videoTaskProgress(bvid, checkedVideoAction(items, bvid));
            checked++;
            if (progress.amount) {
              receipts[bvid] = progress.receipt;
              amount += progress.amount;
            }
          } catch (error) {
            problems.add(error.fanverseStatus);
          }
        }
      }
      if (!checked) {
        videoTaskStatus = toyStatusMessage(problems.values().next().value || 'unavailable');
        return;
      }
      if (amount && !creditVideoRewards(receipts, amount)) {
        videoTaskStatus = '暂时无法保存领奖记录，请稍后再试。';
        return;
      }
      videoTaskStatus = amount
        ? Object.keys(receipts).length + ' 条视频的互动奖励已到账 +' + amount + ' 金币。'
        : '已核验任务视频，暂无新的互动奖励。';
      if (problems.size) videoTaskStatus += '部分视频暂未通过核验。';
      if (amount) toast(videoTaskStatus);
    } catch (error) {
      if (isCurrent()) videoTaskStatus = toyStatusMessage(error?.fanverseStatus || error?.status || 'unavailable');
    } finally {
      if (videoTaskCheck === check) videoTaskCheck = null;
      updateRewardUI();
    }
  })();
  return check.promise;
}
function setupVideoTasks(){
  const select = $('#video-task-select');
  if (!select) return;
  for (const { bvid, title } of ORDINARY_VIDEOS) {
    if (!isVideoBvid(bvid) || isSpecialVideo(bvid)) continue;
    const option = document.createElement('option');
    option.value = bvid;
    option.textContent = title;
    select.append(option);
  }
  select.addEventListener('change', updateVideoTaskUI);
  $('#video-task-retry').addEventListener('click', () => void checkOrdinaryVideoRewards(true));
  $('#video-task-open').addEventListener('click', () => {
    const bvid = select.value;
    if (isSpecialVideo(bvid) || !ORDINARY_VIDEOS.some(video => video.bvid === bvid)) return;
    invalidateVideoTask('完成互动后返回游戏，金币会自动核验到账。');
    const version = videoTaskVersion;
    navigateToyVideo(bvid, message => {
      if (version === videoTaskVersion) invalidateVideoTask(message);
    });
  });
}
function setupSpecialVideoRewards(){
  for (const { bvid, panelId } of SPECIAL_VIDEOS) {
    const panel = $('#' + panelId);
    if (!panel) continue;
    const videoButton = $('.bili-video-button', panel);
    const status = $('.bili-reward-status', panel);
    const check = $('.bili-check', panel);
    const claim = $('.bili-claim', panel);
    $('.bili-video-id', panel).textContent = bvid;
    SPECIAL_REWARDS.get(bvid).controls = { status, check, claim };
    videoButton.addEventListener('click', () => openRewardVideo(bvid));
    check.addEventListener('click', () => void checkBiliReward(bvid));
    claim.addEventListener('click', () => void claimBiliReward(bvid));
  }
}
function checkRewardsOnPageEnter(){
  startSpecialRewardChecks(SPECIAL_REWARDS.keys());
  void checkOrdinaryVideoRewards();
}
function scheduleToyReturnCheck(){
  if(document.hidden)return;
  clearTimeout(rewardReturnTimer);
  rewardReturnTimer=setTimeout(checkRewardsOnPageEnter,250);
}
function handleReturnToGame(){
  if(document.hidden){
    clearTimeout(rewardReturnTimer);
    for (const reward of SPECIAL_REWARDS.values()) {
      invalidateBiliReward(reward, '返回游戏后会重新检查关注和视频三连。');
    }
    invalidateVideoTask('返回游戏后会自动核验任务视频。');
    updateRewardUI();
    return;
  }
  ensureDailyLoginReward();
  scheduleToyReturnCheck();
}
function setupRewards(){
  setupSpecialVideoRewards();
  ensureDailyLoginReward();
  setupVideoTasks();
  document.addEventListener('visibilitychange',handleReturnToGame);
  window.addEventListener('focus',handleReturnToGame);
  // Load the official bridge on any Toy asset URL, including CDN iframes.
  void loadToySdk().catch(() => {});
  if (document.readyState === 'complete') checkRewardsOnPageEnter();
  else window.addEventListener('load', checkRewardsOnPageEnter, { once: true });
  updateRewardUI();
}
