'use strict';
// The offline build has no SDK requests. The Toy target always enforces the pass.
const hosted=document.documentElement.dataset.target==='toy';
const api=()=>window.toy||window.Toy?.toy;
const byId=id=>document.getElementById(id);
const CLOUD_KEY='moshou_2027_v3',BACKUP_KEY='moshou_2027_backup';
const hasVideo=/^BV1[0-9a-zA-Z]{9}$/.test(toyConfig.bv);
let granted=false,waitingGate=0,viewId=0,activePanel='',account='',syncedAt=0;
let syncing=false,dirty=false,syncJob,backoff=0,syncLabel=hosted?'连接云端…':'本机存档';
let lastRank=0,rankState='',posting=false,confirmedOwner=false;
const bestKey='wallbreak.ten.final.v2';
function localRead(k){try{return JSON.parse(localStorage.getItem(k)||'null')}catch{return null}}
function localWrite(k,obj){try{localStorage.setItem(k,JSON.stringify(obj));return true}catch{return false}}
function call(name,...args){
 const sdk=api();if(typeof sdk?.[name]!=='function')return Promise.reject(Error('SDK 不可用'));
 return new Promise((resolve,reject)=>{
  const timeout=setTimeout(()=>reject(Error('连接超时')),8500);
  Promise.resolve().then(()=>sdk[name](...args)).then(resolve,reject).finally(()=>clearTimeout(timeout))
 })
}
function fixedTime(t){
 if(!Number.isSafeInteger(t)||t<=0)return '—';
 const cs=Math.floor(t*100/120);
 return Math.floor(cs/6000)+':'+String(Math.floor(cs/100)%60).padStart(2,'0')+'.'+String(cs%100).padStart(2,'0')
}
function totalTicks(){
 const values=Array.from({length:10},(_,i)=>book.times?.[i+1]);
 return values.every(n=>Number.isSafeInteger(n)&&n>0)?values.reduce((a,b)=>a+b,0):0
}
function packBook(b){
 return {v:3,owner:account,seeds:Array.from({length:9},(_,i)=>b.pages?.[i+2]?.layoutSeed||0),
  t:Array.from({length:10},(_,i)=>b.times?.[i+1]||0),clear:!!b.clear,
  best:b.best||{},prefs:b.prefs||null}
}
function decodeSave(raw){
 const data=JSON.parse(raw);
 const valid=(a,n)=>Array.isArray(a)&&a.length===n&&a.every(v=>Number.isSafeInteger(v)&&v>=0);
 if(data?.v!==3||!valid(data.seeds,9)||!valid(data.t,10)||!/^[a-z0-9-]{5,60}$/.test(data.owner))throw Error('云档格式异常');
 return data
}
function merge(data){
 book.times??={};book.best??={};
 data.seeds.forEach((s,i)=>{if(s)book.pages[i+2]={layoutSeed:s}});
 data.t.forEach((t,i)=>{if(t)book.times[i+1]=Math.min(t,book.times[i+1]||Infinity)});
 book.clear=book.clear||data.clear;
 const a=book.best,b=data.best||{};
 if(b.time)a.time=Math.min(a.time||Infinity,b.time);
 a.streak=Math.max(a.streak||0,b.streak||0);a.clean=!!(a.clean||b.clean);a.paths=(a.paths||0)|(b.paths||0);
 if(data.prefs?.at>(book.prefs?.at||0))book.prefs=data.prefs
}
function applyPrefs(){
 const p=book.prefs;if(!p)return;
 if([0,1,2].includes(p.fx))level=p.fx;
 manual=!!p.manual;mute=!!p.mute;
 for(const id of Object.keys(mix))if(Number.isFinite(p.mix?.[id]))mix[id]=clamp(p.mix[id],0,100);
 resetVolumes();syncMixer();
 if(mute)stopSpeech();
 byId('auto').textContent=manual?'手动 · 按住发球':'自动 · 连续发球';
 byId('sound').textContent=mute?'×':'♫';byId('fx').textContent=['无墨','淡墨','浓墨'][level]
}
function cacheBook(){
 if(hosted){
  if(!localWrite(account?CLOUD_KEY+'.'+account:CLOUD_KEY+'.guest',packBook(book)))book.volatile=true
 }else{
  if(!localWrite(slotKey,book))book.volatile=true;
  if(book.best)localWrite(bestKey,book.best)
 }
}
function savePrefs(){book.prefs={at:Date.now(),fx:level,manual,mute,mix:{...mix}};saveBook()}
function cloudStatus(label){
 syncLabel=label;
 byId('sync').textContent=label;byId('cloudNote').textContent=label;
 if(mode==='ready')refreshHome();if(mode==='map')showMap()
}
function scheduleSync(){
 cacheBook();
 if(!hosted){cloudStatus(book.volatile?'仅本次有效':'本机存档');return}
 dirty=true;cloudStatus('待同步');clearTimeout(syncJob);syncJob=setTimeout(syncCloud,450)
}
async function syncCloud(){
 if(!hosted||syncing)return;
 syncing=true;dirty=false;clearTimeout(syncJob);cloudStatus('同步中…');
 try{
  const result=await call('getCloudStorage',[CLOUD_KEY,BACKUP_KEY]);
  if(!result||Array.isArray(result)||typeof result!=='object'||result.status&&result.status!=='ok')throw Error('读取失败');
  let remote,backup;
  if(result[BACKUP_KEY])try{backup=decodeSave(result[BACKUP_KEY])}catch{}
  if(result[CLOUD_KEY]){try{remote=decodeSave(result[CLOUD_KEY])}catch{if(!backup)throw Error('云档异常')}}
  if(!remote&&result[BACKUP_KEY]&&!backup)throw Error('云档异常');
  let owner=remote?.owner||backup?.owner;
  if(account&&account!==owner&&(confirmedOwner||owner))throw Error('账号已变化');
  if(!account){
   account=owner||localRead(CLOUD_KEY+'.pending')||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
   if(!owner)localWrite(CLOUD_KEY+'.pending',account);
   const cached=localRead(CLOUD_KEY+'.'+account);
   if(cached?.owner===account)merge(decodeSave(JSON.stringify(cached)));
   const guest=localRead(CLOUD_KEY+'.guest');
   if(guest?.v===3&&!guest.owner&&(!guest.claimed||guest.claimed===account)){
    merge(decodeSave(JSON.stringify({...guest,owner:account})));
    cacheBook();if(!book.volatile)localWrite(CLOUD_KEY+'.guest',{claimed:account})
   }
  }
  if(backup?.owner===account)merge(backup);
  if(remote)merge(remote);
  applyPrefs();cacheBook();
  const saved=JSON.stringify(packBook(book));
  if(new TextEncoder().encode(saved).length>1024)throw Error('存档过大');
  if(result[CLOUD_KEY]!==saved||!backup){
   await call('setCloudStorage',{[BACKUP_KEY]:remote?JSON.stringify(remote):saved,[CLOUD_KEY]:saved});
   const check=await call('getCloudStorage',[CLOUD_KEY]);
   if(check?.[CLOUD_KEY]!==saved)throw Error('未确认写入')
  }
  confirmedOwner=true;localWrite(CLOUD_KEY+'.pending',null);
  syncedAt=Date.now();backoff=0;cloudStatus(dirty?'待同步':book.volatile?'云端已存 · 本机不可用':'云端已同步');
  if(totalTicks()&&book.clear)sendScore()
 }catch(e){
  const changed=e?.message==='账号已变化';
  if(changed){granted=false;syncedAt=0}
  cloudStatus(changed?'账号变化，请重新打开':book.volatile?'未保存 · 请重试':'本机已存 · 待同步');
  if(!changed&&backoff<3)syncJob=setTimeout(syncCloud,[6000,24000,90000][backoff++])
 }finally{
  syncing=false;if(dirty){clearTimeout(syncJob);syncJob=setTimeout(syncCloud,1200)}
 }
}
async function sendScore(){
 const total=totalTicks();
 if(!hosted||!book.clear||!total||total>16777216||posting||lastRank===total)return;
 posting=true;rankState='成绩提交中';
 try{
  const res=await call('submitScore',{board:toyConfig.board,score:-total});
  if(!Number.isInteger(res?.score)||res.score < -total)throw Error();
  lastRank=total;rankState='成绩已提交'
 }catch{rankState='成绩待提交，请登录并重试'}
 finally{posting=false}
}
async function leaderboard(token){
 const board=toyConfig.board,opts={board,period:'all'};
 const list=byId('rows'),my=byId('mine');list.replaceChildren();
 my.textContent=totalTicks()?'十关合计  '+fixedTime(totalTicks()):'已完成 '+Object.keys(book.times||{}).length+' / 10 关';
 const row=(a,b,c)=>{
  const item=document.createElement('div');
  for(const v of [a,b,c]){const el=document.createElement('span');el.textContent=v;item.append(el)}
  list.append(item)
 };
 if(hosted){
  byId('rankNote').textContent='正在读取全站排名…';
  if(syncedAt&&syncLabel==='云端已同步')await sendScore();
  const [top,own]=await Promise.allSettled([call('getRankList',{...opts,limit:50}),call('getMyRank',opts)]);
  if(viewId!==token)return;
  if(own.value?.ranked)my.textContent='我的名次  '+own.value.rank+'   ·   '+fixedTime(-own.value.score);
  if(Array.isArray(top.value)){
   for(const r of top.value)row(r.rank,r.nickname,fixedTime(-r.score));
   byId('rankNote').textContent=top.value.length?(rankState||'全站前 50 名'):'暂无上榜成绩';
   return
  }
 }
 byId('rankNote').textContent=hosted?'榜单暂不可用 · 下面为本机成绩':'离线试玩 · 个人最佳';
 gates.forEach(([name],i)=>row(String(i+1).padStart(2,'0'),name,fixedTime(book.times?.[i+1])))
}
function showPanel(id){
 const token=++viewId;activePanel=id;
 byId('sheet').hidden=false;
 for(const section of byId('sheet').querySelectorAll('section'))section.hidden=section.id!==id;
 if(id==='archive'){
  byId('cloudNote').textContent=syncLabel;
  byId('saveInfo').textContent='已解锁 '+highestGate()+' 关 · 已通关 '+Object.keys(book.times||{}).length+' 关'
 }
 if(id==='speed')leaderboard(token);
 if(id==='patron')checkPass(token)
}
function closePanel(){
 activePanel='';viewId++;byId('sheet').hidden=true;waitingGate=0;
 byId('check').disabled=false
}
function openSupport(n){waitingGate=n;showPanel('patron')}
async function checkPass(token){
 const tip=byId('passHint');
 byId('check').disabled=true;
 tip.textContent='正在核验…';
 const [a,v]=await Promise.allSettled([call('getAuthorRelation'),hasVideo?call('getVideoUserActions',{videos:[{bvid:toyConfig.bv}]}):Promise.resolve(null)]);
 if(token!==viewId)return;
 byId('check').disabled=false;
 const follow=a.value?.status==='ok'&&a.value.data?.isFollowing===true;
 const item=v.value?.items?.find?.(r=>r.status==='ok'&&r.bvid===toyConfig.bv);
 const three=hasVideo&&item?.liked===true&&item?.favorited===true&&Number.isInteger(item.coinCount)&&item.coinCount>0;
 byId('follow').textContent=follow?'已关注 ✓':'去关注';
 byId('triple').textContent=three?'已三连 ✓':'去三连';
 byId('triple').disabled=!hasVideo;
 const missing=[];
 if(!item?.liked)missing.push('点赞');if(!(item?.coinCount>0))missing.push('投币');if(!item?.favorited)missing.push('收藏');
 if(!hosted){tip.textContent='离线版不校验互动，全部关卡可正常试玩。';return}
 if(!hasVideo){tip.textContent='本作视频尚未绑定，第三关暂未开放。';return}
 if(follow&&three){
  granted=true;if(mode==='pass')byId('again').textContent='进入第三关 ›';const target=waitingGate;
  if(target){closePanel();enterGate(target,book.pages[target])}else tip.textContent='核验通过，后续关卡已开放。'
 }else{
  granted=false;
  tip.textContent=a.value?.status!=='ok'||!item?'请登录 B 站后重试，核验未完成。':'还需'+[...(!follow?['关注作者']:[]),...missing].join('、')+'。完成后返回验证。'
 }
}
function visit(video){
 const id=video?toyConfig.bv:toyConfig.author,type=video?'video':'space';
 if(video&&!hasVideo)return;
 const fallback=()=>byId('passHint').textContent='请在 B 站搜索 '+id+'，完成后返回验证。';
 if(!hosted){window.open(video?'https://www.bilibili.com/video/'+id:'https://space.bilibili.com/'+id,'_blank','noopener');return}
 try{Promise.resolve(api().navigate({type,id})).then(r=>{if(r?.status&&r.status!=='ok')fallback()},fallback)}catch{fallback()}
}
