(() => {
  'use strict';
  // Only the official SDK response for this author-owned/coauthored video grants rewards.
  const SUPPORT_VIDEO_ID = 'BV1upWh6wEsP';
  const $ = id => document.getElementById(id);
  let selected = { coins:false, supplies:false }, used = { coins:false, supplies:false }, controller, job, lastCheck = 0, navigating = false, returningFromVideo = false;
  const timeout = fn => new Promise((resolve,reject) => { const timer=setTimeout(()=>reject(Error('请求超时')),10000); Promise.resolve().then(fn).then(value=>{clearTimeout(timer);resolve(value);},error=>{clearTimeout(timer);reject(error);}); });
  function updateButtons() {
    for (const [type,id] of [['coins','claimCoins'],['supplies','claimSupplies']]) {
      const done = used[type] || selected[type]; $(id).disabled=done;
      $(id).textContent = used[type] ? '本局已领取' : selected[type] ? '已验证，开局前复核' : '验证并领取';
    }
  }
  async function check() {
    if (job) return job;
    if (!/^BV[0-9A-Za-z]{10}$/.test(SUPPORT_VIDEO_ID)) { $('rewardStatus').textContent='奖励视频尚未设置，提供视频号后即可启用。'; return {coins:false,supplies:false}; }
    const toy=window.toy;
    if (typeof toy?.getVideoUserActions !== 'function') { $('rewardStatus').textContent='请在 B 站 Toy 内登录后验证互动状态。'; return {coins:false,supplies:false}; }
    $('rewardStatus').textContent='正在向 B 站核实互动状态…';
    job=(async()=>{
      try {
        const [actions,relation]=await Promise.allSettled([timeout(()=>toy.getVideoUserActions({videos:[{bvid:SUPPORT_VIDEO_ID}]})), typeof toy.getAuthorRelation === 'function' ? timeout(()=>toy.getAuthorRelation()) : Promise.reject(Error('关注状态不可用'))]);
        const response=actions.status==='fulfilled'?actions.value:null;
        const item=Array.isArray(response?.items)?response.items.find(x=>typeof x?.bvid==='string' && x.bvid.toUpperCase()===SUPPORT_VIDEO_ID.toUpperCase()):null;
        const valid=(response?.status==='ok'||response?.status==='partial') && item?.status==='ok';
        const coins=valid && Number.isInteger(item.coinCount) && item.coinCount>=2;
        const liked=valid && item.liked===true;
        const favorited=valid && item.favorited===true;
        const followed=relation.status==='fulfilled' && relation.value?.status==='ok' && relation.value?.data?.isFollowing===true;
        const verified={coins:!!coins,supplies:!!(liked&&favorited&&followed)};
        $('rewardStatus').textContent=valid ? `投币：${Number.isInteger(item.coinCount)?item.coinCount+' 枚':'无法核实'} · 点赞：${typeof item.liked==='boolean'?(liked?'已点赞':'未点赞'):'无法核实'} · 收藏：${typeof item.favorited==='boolean'?(favorited?'已收藏':'未收藏'):'无法核实'} · 关注：${relation.status==='fulfilled'&&relation.value?.status==='ok'&&typeof relation.value?.data?.isFollowing==='boolean'?(followed?'已关注':'未关注'):'无法核实'}` : '视频互动未能核实，请检查登录、视频归属和权限后重试。';
        return verified;
      } catch (_) { $('rewardStatus').textContent='验证失败或超时，请在 B 站 Toy 内重试。'; return {coins:false,supplies:false}; }
      finally { job=null; lastCheck=Date.now(); }
    })(); return job;
  }
  async function claim(type) {
    if (!controller || used[type] || selected[type]) return;
    const token=controller.epoch(), phase=controller.phase();
    const result=await check();
    if (token!==controller.epoch() || phase!==controller.phase()) { $('rewardStatus').textContent='游戏状态已变化，请重新验证领取。'; return; }
    if (used[type] || selected[type]) return;
    if (!result[type]) { $('rewardStatus').textContent += type==='coins' ? '；需向指定视频投 2 枚币。' : '；需关注作者、点赞并收藏指定视频。'; return; }
    if (phase==='setup') { selected[type]=true; $('rewardStatus').textContent='已验证，开始游戏时会再次核实并发放。'; }
    else if (phase==='playing' && controller.grant(type)) { used[type]=true; $('rewardStatus').textContent=type==='coins'?'已获得 ¥1,600。':'所有物资已各增加 10。'; }
    else $('rewardStatus').textContent='本局已经结束，请在新一局领取。';
    updateButtons();
  }
  async function takeForStart() {
    const wanted={...selected}; selected={coins:false,supplies:false}; used={coins:false,supplies:false};
    if (!wanted.coins && !wanted.supplies) { updateButtons(); return {granted:[],failed:[]}; }
    const verified=await check(); const granted=['coins','supplies'].filter(k=>wanted[k]&&verified[k]);
    for (const type of granted) used[type]=true;
    updateButtons(); return {granted,failed:['coins','supplies'].filter(k=>wanted[k]&&!verified[k])};
  }
  function reset() { selected={coins:false,supplies:false}; used={coins:false,supplies:false}; updateButtons(); }
  function attach(c) { controller=c; updateButtons(); }
  document.querySelectorAll('.reward-open').forEach(b=>b.addEventListener('click',()=>{ $('rewardOverlay').hidden=false; updateButtons(); check(); }));
  $('rewardClose').addEventListener('click',()=>{ $('rewardOverlay').hidden=true; });
  $('rewardCheck').addEventListener('click',check);
  $('claimCoins').addEventListener('click',()=>claim('coins')); $('claimSupplies').addEventListener('click',()=>claim('supplies'));
  function navigationError(error) {
    returningFromVideo=false;
    const type=error?.type || error?.code;
    $('rewardStatus').textContent = type==='user_activation_required' ? '请亲手点击“站内打开奖励视频”后重试。' : type==='unsupported' ? '当前 B 站客户端不支持视频站内跳转，请更新客户端后重试。' : '视频没有成功打开，请稍后重试。互动奖励仍需官方验证。';
  }
  function openVideo() {
    if (navigating) return;
    if (typeof window.toy?.navigate !== 'function') { $('rewardStatus').textContent='请在 B 站 Toy 内打开游戏后使用站内视频跳转。'; return; }
    navigating=true; returningFromVideo=true; $('rewardVideo').disabled=true;
    let request;
    try {
      // Keep this call in the original click stack: an await can lose user activation.
      request=window.toy.navigate({type:'video',id:SUPPORT_VIDEO_ID});
    } catch (error) { navigationError(error); navigating=false; $('rewardVideo').disabled=false; return; }
    timeout(()=>request).then(result=>{
      if (result?.status && result.status!=='ok') { navigationError(result); return; }
      $('rewardStatus').textContent='返回游戏后会重新核实互动；也可点击“重新检查”验证。';
    },navigationError).finally(()=>{ navigating=false; $('rewardVideo').disabled=false; });
  }
  if (/^BV[0-9A-Za-z]{10}$/.test(SUPPORT_VIDEO_ID)) $('rewardVideo').hidden=false;
  $('rewardVideo').addEventListener('click',openVideo);
  function onReturn() {
    if (!$('rewardOverlay').hidden && document.visibilityState==='visible' && (returningFromVideo || Date.now()-lastCheck>1500)) { returningFromVideo=false; check(); }
  }
  window.addEventListener('focus',onReturn); document.addEventListener('visibilitychange',onReturn);
  window.RewardGate={attach,reset,takeForStart,hasPending:()=>selected.coins||selected.supplies};
})();
