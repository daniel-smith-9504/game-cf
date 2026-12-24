'use strict';
// Same official browser bridge and response shapes as the other local Toy projects.
const coilBridge=(()=>{
 // Board 1 used raw points. Keep those results separate from whole 10,000-point units.
 const bvid=document.body.dataset.toyBvid, board=2;
 const formatScore=units=>units.toLocaleString('zh-CN')+' 万分';
 const empty={ok:false,follow:false,liked:false,favorited:false,coins:0};
 let state=empty,revision=0,pending=null,away=false,lastReturn=0,seen=false,listener=()=>{};
 let rankCache,rankQuery,rankVersion=0;
 const issue={
  unauthorized:'请登录 B 站并允许查询互动后重试。',denied:'需要允许查询关注和视频互动。',unsupported:'请在 B 站 Toy 内打开并核验。',
  author_mismatch:'视频与游戏作者不匹配，暂时无法核验。',video_not_found:'暂时找不到指定视频。',timeout:'核验超时，请点「重新检查」。'
 };
 async function timed(p){
  let timer;
  try{return await Promise.race([p,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('timeout')),5000)})])}
  finally{clearTimeout(timer)}
 }
 function inspect(f,v){
  const item=(v?.status==='ok'||v?.status==='partial')&&Array.isArray(v.items)&&v.items.find(i=>i?.bvid===bvid);
  const valid=item?.status==='ok',follow=f?.status==='ok'&&f.data?.isFollowing===true;
  const liked=valid&&item.liked===true,favorited=valid&&item.favorited===true;
  const count=valid&&Number.isInteger(item.coinCount)&&item.coinCount>=0;
  const coins=count?item.coinCount:0,ok=follow&&liked&&favorited&&coins>=2;
  const complete=count&&f?.status==='ok'&&typeof f.data?.isFollowing==='boolean'&&typeof item.liked==='boolean'&&typeof item.favorited==='boolean';
  const detail=[f?.status,v?.status,item?.status].find(x=>Object.hasOwn(issue,x));
  const message=ok?'三项奖励已解锁':issue[detail]||(!complete?'核验信息不完整，请稍后重试。':follow&&liked&&favorited?'再投 '+(2-coins)+' 枚币即可解锁。':'完成以上互动，返回游戏自动核验。');
  return {follow,liked,favorited,coins,ok,message}
 }
 function publish(data,initial=false){
  state={...empty,...data};listener(state,initial);return state
 }
 function clearRanks(){rankVersion++;rankCache=rankQuery=null}
 function invalidate(){
  ++revision;pending=null;clearRanks();publish({message:'返回游戏后自动核验。',waiting:true})
 }
 function check(){
  if(pending)return pending;
  const api=window.toy,token=++revision;
  pending=Promise.resolve().then(async()=>{
   if(token!==revision)return state;
   let result;
   if(!api?.getAuthorRelation||!api?.getVideoUserActions)result={message:'请在 B 站 Toy 内核验，可先体验基础玩法。'};
   else try{
    const [follow,video]=await timed(Promise.all([api.getAuthorRelation(),api.getVideoUserActions({videos:[{bvid}]})]));
    result=inspect(follow,video)
   }catch(e){result={message:e?.message==='timeout'?issue.timeout:'核验失败，请稍后再试。'}}
   if(token!==revision)return state;
   pending=null;const first=!seen;seen=true;
   return publish(result,first)
  });
  publish({waiting:true,message:'正在核验关注和视频互动…'});
  return pending
 }
 function openVideo(){
  invalidate();const token=revision;
  function fail(){if(token===revision)publish({message:'视频未打开，请在 B 站 Toy 内重试。'})}
  try{
   const api=window.toy;
   if(typeof api?.navigate!=='function')return fail();
   const result=api.navigate({type:'video',id:bvid});
   if(token===revision)publish({message:'返回游戏后自动核验，也可重新检查。'});
   timed(Promise.resolve(result)).then(r=>{
    if(r===false||r?.success===false||r?.status&&r.status!=='ok')fail()
   },fail)
  }catch{fail()}
 }
 function leave(){if(!away){away=true;invalidate()}}
 function back(e){
  if(document.hidden||!away&&e?.type!=='pageshow'&&Date.now()-lastReturn<450)return;
  if(!away&&pending)return;
  away=false;lastReturn=Date.now();clearRanks();check()
 }
 function init(cb){
  listener=cb;
  window.addEventListener('blur',leave);window.addEventListener('focus',back);
  document.addEventListener('visibilitychange',e=>document.hidden?leave():back(e));
  window.addEventListener('pageshow',e=>{if(e.persisted)back(e)});
  const ready=()=>{lastReturn=Date.now();if(!seen&&!pending&&!document.hidden)check()};
  if(document.readyState==='complete')ready();else window.addEventListener('load',ready,{once:true});
 }
 function rankings(force=false){
  if(rankQuery)return rankQuery;
  if(!force&&rankCache&&Date.now()-rankCache.at<12000)return Promise.resolve(rankCache);
  const token=++rankVersion;
  rankQuery=Promise.resolve().then(async()=>{
   const api=window.toy;
   try{
    if(!api?.getRankList||!api?.getMyRank)return {error:'请在 B 站 Toy 内查看总分榜。'};
    const [list,me]=await timed(Promise.all([api.getRankList({board,period:'all',limit:20}),api.getMyRank({board,period:'all'})]));
    const items=Array.isArray(list)?list:list?.items;
    if(!Array.isArray(items)||(list.status&&list.status!=='ok')||!me||typeof me.ranked!=='boolean'||(me.status&&me.status!=='ok')||
       (me.ranked&&(!Number.isInteger(me.rank)||!Number.isInteger(me.score)))||
       items.some(i=>!Number.isInteger(i?.score)))throw Error();
    const data={items:items.slice(0,20),me,at:Date.now()};
    if(token===rankVersion)rankCache=data;
    return token===rankVersion?data:{error:'状态已变化，请刷新。'}
   }catch(e){return {error:e?.code==307044?'榜单繁忙，请稍后刷新。':'加载失败，请点刷新重试。'}}
   finally{if(token===rankVersion)rankQuery=null}
  });
  return rankQuery
 }
 async function submit(runPoints){
  if(!Number.isSafeInteger(runPoints)||runPoints<0)return {text:'分数异常，本局成绩已保留'};
  const score=Math.floor(runPoints/10000);
  if(score>16777215)return {text:'榜单上限 '+formatScore(16777215)+' · 仅存本机'};
  if(typeof window.toy?.submitScore!=='function')return {text:'需在 B 站内提交',retry:true};
  try{
   const ret=await timed(window.toy.submitScore({board,score}));
   if(!Number.isInteger(ret?.score)||ret.status&&ret.status!=='ok'||ret.success===false)throw Error();
   clearRanks();return {text:(runPoints>0&&score===0?'不足 1 万分 · ':'')+'已提交 '+formatScore(score),ok:true}
  }catch(e){return {text:e?.code==307044?'榜单繁忙':'提交未确认',retry:true}}
 }
 return {init,check,openVideo,rankings,submit,formatScore,get state(){return state},get pending(){return pending}}
})();
