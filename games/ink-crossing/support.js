'use strict';
// Bind only the BV of 墨渡江湖 here. An empty or invalid BV keeps the pass closed.
const supportBvid='BV1B5UTzdEr3';
const patron=(()=>{
 const author='3706971379206933',configured=/^BV1[0-9A-Za-z]{9}$/.test(supportBvid);
 const sdk=()=>window.toy||window.Toy?.toy;
 const dialog=document.createElement('dialog');
 dialog.id='support';dialog.setAttribute('aria-labelledby','supportTitle');
 dialog.innerHTML=`<div class="passHead"><div class="passSeal">墨<br>渡</div><div>
  <small>墨渡江湖　·　江湖行帖</small><h2 id="supportTitle"></h2></div>
  <button data-pass="back" aria-label="关闭">${icon('close')}</button></div>
  <div class="passBody">
  <div class="passItem"><i>${icon('follow')}</i><div><b>关注作者</b><small>AI编程大狮子</small></div>
   <button data-pass="follow">去关注</button></div>
  <div class="passItem"><i>${icon('triple')}</i><div><b>一键三连</b><small id="videoHint"></small></div>
   <button data-pass="video">去三连</button></div>
  <div id="passNote" role="status" aria-live="polite"></div>
  <div class="passFoot"><button data-pass="leave">返回</button><button data-pass="check">重新验证</button></div></div>`;
 document.body.appendChild(dialog);
 const button=k=>dialog.querySelector('[data-pass="'+k+'"]');
 const note=t=>$('passNote').textContent=t;
 const waiting=supportBvid?'视频编号有误，待作者修正':'游戏视频待发布';
 if(!configured)$('volumeNote').textContent='首关开放　·　三连视频待发布　·　后续暂锁';
 const approved=new WeakSet();
 let session=null,returnTimer;
 const active=s=>session===s&&dialog.open&&s.page===mode&&g===s.hero;
 function close(){
  clearTimeout(returnTimer);session=null;dialog.close()
 }
 function failure(error){
  if(error?.code===-101||error?.type==='not_logged_in')return '请先登录 B 站，再重新验证';
  if(error?.code===307044)return '请求频繁，请稍后再试';
  if(error?.message==='timeout')return '验证超时，请重试';
  if(error?.status==='unsupported'||error?.message==='unsupported')return '请从 B 站 Toy 打开游戏进行验证';
  return '暂时无法核验，请检查网络并重试'
 }
 function call(method,...args){
  let timer;
  const request=Promise.resolve().then(()=>{
   const api=sdk();
   if(typeof api?.[method]!=='function')throw Error('unsupported');
   return api[method](...args)
  });
  return Promise.race([request,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('timeout')),6000)})]).finally(()=>clearTimeout(timer))
 }
 async function verify(){
  const s=session;
  if(!s||!active(s)||s.busy)return;
  s.busy=true;button('check').disabled=true;
  note('正在向 B 站核验…');
  const [rel,video]=await Promise.allSettled([
   call('getAuthorRelation'),
   configured?call('getVideoUserActions',{videos:[{bvid:supportBvid}]}):null
  ]);
  if(!active(s))return;
  s.busy=false;button('check').disabled=false;
  const following=rel.value?.status==='ok'?rel.value.data?.isFollowing:null;
  const items=video.value?.items;
  const item=Array.isArray(items)?items.find(v=>v?.bvid===supportBvid&&v.status==='ok'):null;
  const valid=typeof item?.liked==='boolean'&&typeof item?.favorited==='boolean'&&Number.isInteger(item.coinCount)&&item.coinCount>=0;
  const missing=[];
  if(valid){
   if(!item.liked)missing.push('点赞');
   if(!item.coinCount)missing.push('投币');
   if(!item.favorited)missing.push('收藏')
  }
  const triple=configured&&valid&&!missing.length;
  button('follow').textContent=following===true?'已关注 ✓':'去关注';
  button('video').textContent=!configured?'待开放':triple?'已三连 ✓':'去三连';
  if(following===true&&triple){
   if(!s.done){note('已关注并完成三连，感谢支持！');return}
   if(document.hidden)return;
   close();s.done(o=>approved.add(o));return
  }
  if(s.page==='loot'&&!s.saved){
   note('本机存档失败，请勿关闭页面。');
  }else if(!configured){
   note((following===true?'已关注。':following===false?'尚未关注。':'')+waiting+'，暂未开放第二关。'+(s.saved?'进度已保存。':''));
  }else if(typeof following!=='boolean')note(failure(rel.reason||rel.value));
  else if(!valid)note(failure(video.reason||video.value));
  else note([following?'':'请先关注作者',missing.length?'还需'+missing.join('、'):''].filter(Boolean).join('，')+'。完成后返回验证。');
  if(s.refresh){s.refresh=false;queueMicrotask(verify)}
 }
 function open(done){
  if(dialog.open)return;
  const checkpoint=mode==='loot'&&!!done;
  // Save before navigating away. Never persist the verification result.
  if(checkpoint)prefs.rest=packRest(g);
  const saved=checkpoint?save():mode==='home'&&!!done&&persist&&validRest(prefs.rest);
  session={done,hero:g,page:mode,saved,busy:false};
  $('supportTitle').textContent=done?'解锁后续行程':'关注作者 · 一键三连';
  $('videoHint').textContent=configured?'在视频页长按点赞，完成点赞、投币和收藏':waiting+'，绑定后可三连';
  button('video').disabled=!configured;
  button('leave').textContent=checkpoint?'存档暂离':done?'返回':'回到游戏';
  button('check').textContent=done&&configured?'验证并继续':'重新验证';
  dialog.showModal();verify()
 }
 function visit(video){
  const s=session;
  if(!s||video&&!configured)return;
  const type=video?'video':'space',id=video?supportBvid:author;
  if(s.page==='loot'&&!s.saved){note('进度未保存，请先确认本机存储可用。');return}
  const api=sdk();
  const fallback=()=>{if(active(s))note(video?'请在 B 站搜索 '+supportBvid+'，长按点赞完成三连。':'请在 B 站搜索「AI编程大狮子」并关注。')};
  if(typeof api?.navigate!=='function'){fallback();return}
  try{
   Promise.resolve(api.navigate({type,id})).then(res=>{if(res?.status&&res.status!=='ok')fallback()},fallback)
  }catch{fallback()}
 }
 dialog.addEventListener('cancel',e=>{e.preventDefault();close()});
 dialog.addEventListener('click',e=>{
  const k=e.target.closest('[data-pass]')?.dataset.pass;
  if(k==='back')close();
  if(k==='leave'){const saveTrip=session?.page==='loot'&&session.done;close();if(saveTrip)restNow()}
  if(k==='check')verify();
  if(k==='follow'||k==='video')visit(k==='video')
 });
 function returned(){
  if(!dialog.open||document.hidden)return;
  clearTimeout(returnTimer);returnTimer=setTimeout(()=>{
   if(session?.busy)session.refresh=true;else verify()
  },300)
 }
 document.addEventListener('visibilitychange',returned);
 window.addEventListener('focus',returned);
 window.addEventListener('pageshow',returned);
 return {
  open:()=>open(null),visible:()=>dialog.open,
  link:()=>btn('support','关注作者 · 一键三连'),
  require:done=>open(done),
  // One approval belongs to this live journey only. Reloads always re-check.
  passed:o=>approved.has(o),
  requirement:configured?'关注作者并完成一键三连，解锁后续关卡':'关注作者 · 三连视频待发布，可先存档'
 }
})();
