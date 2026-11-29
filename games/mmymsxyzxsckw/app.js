/* 粉丝小宇宙 · 无依赖离线抽卡游戏 */
'use strict';
const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];
const esc = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const STORE_KEY = 'fanverse-save-v1';
const RANK = {R:1, SR:2, SSR:3};
const IMAGE_EXT = /\.(png|jpe?g|webp|gif|avif|bmp)$/i;
const DEMO_NAMES = ['薄荷小猫','桃桃乌龙','银河来信','奶油蘑菇','元气小橘','晚安月亮','抹茶团子','小熊软糖','海盐汽水','草莓布丁','像素小狗','云朵泡芙','困困小兔','松果同学','樱桃可乐','星星邮差','晴天娃娃','芝麻饭团'];
let pool = [], source = 'demo', currentView = 'draw', collectionFilter = 'all';
let importBusy = false, drawBusy = false, lastDrawCount = 1, lastResults = [], toastTimer, sourceSignature = '';
let dbPromise, storageWarning = false;
function readVideoTaskClaims(raw){
  const claims = {};
  if (!raw || typeof raw !== 'object') return claims;
  for (const [bvid, entry] of Object.entries(raw)) {
    if (!/^BV[0-9A-Za-z]{10}$/.test(bvid) || !entry || typeof entry !== 'object') continue;
    claims[bvid] = {
      liked: entry.liked === true,
      favorited: entry.favorited === true,
      coinCount: Number.isSafeInteger(entry.coinCount) && entry.coinCount >= 0 ? entry.coinCount : 0,
      special: entry.special === true
    };
  }
  return claims;
}
const readSave = () => {
  try {
    const raw = JSON.parse(localStorage.getItem(STORE_KEY));
    if (!raw || typeof raw !== 'object') return freshSave();
    const owned = {};
    for (const [id, variants] of Object.entries(raw.owned || {})) {
      if (!variants || typeof variants !== 'object') continue;
      owned[id] = {};
      for (const tier of ['R','SR','SSR']) if (Number.isSafeInteger(variants[tier]) && variants[tier] > 0) owned[id][tier] = variants[tier];
    }
    return {version:2, total:Number.isSafeInteger(raw.total) && raw.total >= 0 ? raw.total : 0,
      pity:Number.isInteger(raw.pity) && raw.pity >= 0 && raw.pity < 50 ? raw.pity : 0, owned,
      history:Array.isArray(raw.history) ? raw.history.filter(x => x && typeof x.id === 'string' && RANK[x.tier] && typeof x.name === 'string' && Number.isFinite(x.time)).slice(0,200) : [],
      coins:Number.isSafeInteger(raw.coins) && raw.coins >= 0 ? raw.coins : 0,
      lastLoginDate:typeof raw.lastLoginDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.lastLoginDate) ? raw.lastLoginDate : '',
      videoRewardClaimed:raw.videoRewardClaimed === true,
      videoTaskClaims:readVideoTaskClaims(raw.videoTaskClaims)};
  } catch { return freshSave(); }
};
function freshSave(){ return {version:2,total:0,pity:0,owned:{},history:[],coins:0,lastLoginDate:'',videoRewardClaimed:false,videoTaskClaims:{}}; }
let state = readSave();
function persist(){
  try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); return true; }
  catch { if (!storageWarning) { storageWarning = true; toast('浏览器存储不可用，本次收藏只能保留到页面关闭。'); } return false; }
}
function toast(message){ $('#toast').textContent = message; $('#toast').classList.add('visible'); clearTimeout(toastTimer); toastTimer = setTimeout(() => $('#toast').classList.remove('visible'), 4200); }
function hash(text){ let h = 2166136261; for (let i=0;i<text.length;i++) { h ^= text.charCodeAt(i); h = Math.imul(h,16777619); } return (h >>> 0).toString(36); }
function random(){ const n = new Uint32Array(1); crypto.getRandomValues(n); return n[0] / 4294967296; }
function bestTier(id){ const v = state.owned[id] || {}; return v.SSR ? 'SSR' : v.SR ? 'SR' : v.R ? 'R' : null; }
function totalOwned(id){ return Object.values(state.owned[id] || {}).reduce((a,b)=>a+b,0); }
function getDB(){
  if (!dbPromise) dbPromise = new Promise((resolve,reject) => {
    const req = indexedDB.open('fanverse-images-v1',1);
    req.onupgradeneeded = () => req.result.createObjectStore('settings');
    req.onsuccess = () => resolve(req.result); req.onerror = () => reject(req.error);
  });
  return dbPromise;
}
async function dbGet(key){ const db = await getDB(); return new Promise((resolve,reject) => { const req=db.transaction('settings').objectStore('settings').get(key); req.onsuccess=()=>resolve(req.result); req.onerror=()=>reject(req.error); }); }
async function dbPut(key,value){ const db = await getDB(); return new Promise((resolve,reject) => { const tx=db.transaction('settings','readwrite'); tx.objectStore('settings').put(value,key); tx.oncomplete=()=>resolve(); tx.onerror=()=>reject(tx.error); tx.onabort=()=>reject(tx.error || new Error('存储已取消')); }); }

function pixelAvatar(index){
  const c = document.createElement('canvas'); c.width=c.height=64; const g=c.getContext('2d');
  const palettes=[['#c3dfc8','#e7e9d0','#8aaa86'],['#ebc2ca','#f6e3d3','#bc8f9f'],['#d0c7eb','#eee8ef','#9989b8'],['#e8d5b9','#f8ead0','#b8a384'],['#f0d49f','#f6e7ca','#c6a069'],['#b9cdda','#e8e7d9','#789aab']];
  const [bg,skin,dark]=palettes[index%palettes.length]; const r=(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(x,y,w,h);};
  r(0,0,64,64,bg); r(0,49,64,15,dark+'44');
  for(let i=0;i<11;i++){const x=(i*19+index*7)%62,y=(i*13+index*3)%56;r(x,y,2,2,'#ffffff4d');}
  // Original code-drawn pixel mascots: cats, rabbits, bears and little visitors.
  const kind=index%6;
  if(kind===0 || kind===4){ r(16,15,9,17,dark);r(39,15,9,17,dark);r(18,18,5,11,skin);r(41,18,5,11,skin); }
  if(kind===1){ r(18,5,8,28,dark);r(38,8,8,25,dark);r(20,8,4,19,'#e8a9ba');r(40,11,4,19,'#e8a9ba'); }
  if(kind===2 || kind===5){r(13,17,13,13,dark);r(38,17,13,13,dark);r(16,20,7,7,skin);r(41,20,7,7,skin);}
  if(kind===3){r(18,12,28,7,dark);r(12,19,40,13,dark);r(14,20,36,10,'#bd8a8d');r(19,21,7,5,'#faf0d8');r(36,24,6,4,'#faf0d8');}
  r(18,25,28,26,dark);r(12,30,40,15,dark);r(16,26,32,20,skin);r(20,23,24,26,skin);r(16,43,32,6,skin);
  r(21,32,4,5,'#53515b');r(39,32,4,5,'#53515b');r(22,32,1,1,'#fff');r(40,32,1,1,'#fff');
  r(17,39,7,3,'#de9eaa');r(40,39,7,3,'#de9eaa');r(30,39,4,3,'#a48183');r(27,43,4,2,'#b39793');r(34,43,4,2,'#b39793');
  const shirts=['#7ca8a0','#b6819e','#9384b9','#aab879','#dca172','#7d9fbc'];
  r(22,50,20,14,shirts[index%6]);r(17,53,5,11,shirts[index%6]);r(42,53,5,11,shirts[index%6]);r(29,51,6,7,'#fff3cc');
  if(index%3===0){r(40,12,3,11,'#fff1bd');r(36,16,11,3,'#fff1bd');}
  if(index%4===1){r(12,13,7,4,'#8fae82');r(15,9,4,7,'#8fae82');}
  return c.toDataURL();
}
const demoPool = DEMO_NAMES.map((name,i)=>({id:'demo-'+i,name,src:pixelAvatar(i),demo:true}));
const placeholder = pixelAvatar(17);
function filePool(){ return (Array.isArray(window.FAN_CARD_POOL) ? window.FAN_CARD_POOL : []).filter(c=>c && typeof c.id==='string' && typeof c.name==='string' && typeof c.src==='string'); }
function setPool(cards, mode){ if(aiRun)stopAI('卡池更新，已停止');pool = cards.length ? cards : demoPool; source = cards.length ? mode : 'demo'; renderAll(); }
function sourceName(){ return source==='demo'?'示例卡池':source==='import'?'浏览器导入卡池':'粉丝头像文件夹'; }
function cardPortrait(c,lazy=false){
  if(!bestTier(c.id))return '<span class="mystery-face" role="img" aria-label="未解锁的粉丝卡牌"><span class="mystery-question" aria-hidden="true">?</span></span>';
  return `<img src="${esc(c.src)}" alt="${esc(c.name)}"${lazy?' loading="lazy"':''}>`;
}
function renderAll(){
  const collected=pool.filter(c=>bestTier(c.id)).length;
  $('#coin-count').textContent=state.coins.toLocaleString('zh-CN');
  $('#collected-count').textContent=String(collected).padStart(2,'0'); $('#pool-total').textContent=pool.length;
  $('#nav-count').textContent=collected; $('#total-draws').textContent=state.total;
  $('#collection-fill').style.width=`${collected/pool.length*100}%`;
  $('#pity-count').textContent=`${state.pity} / 50`; $('#pity-remaining').textContent=50-state.pity; $('#pity-fill').style.width=`${state.pity*2}%`;
  $('#pool-mode').textContent=source==='demo'?'DEMO POOL':'YOUR FAN POOL';
  $('#source-caption').textContent=source==='demo'?'当前为示例卡池 · 导入后自动替换':`${sourceName()} · ${pool.length} 位朋友已入池`;
  $('#pool-source-label').textContent=sourceName(); $('#pool-size-label').textContent=pool.length;
  const candidates=[...pool.filter(c=>bestTier(c.id)),...pool.filter(c=>!bestTier(c.id))];
  const preview=[0,1,2].map(i=>candidates[Math.min(i,candidates.length-1)]);
  $('#spotlight').innerHTML=preview.map(c=>{const tier=bestTier(c.id);return `<button class="spot-card ${tier?'':'mystery-card'}" data-detail="${esc(c.id)}" aria-label="${tier?'查看'+esc(c.name):'未解锁的粉丝卡牌'}">${cardPortrait(c)}<b>${tier?esc(c.name):'神秘粉丝'}</b><small>${tier?tier+' ✦':'等待揭晓'}</small></button>`;}).join('');
  for(const [selector,c] of [['#scene-card-left',preview[0]],['#scene-card-right',preview[1]]]){const tier=bestTier(c.id);$(selector).innerHTML=`<span class="float-star">${tier||'?'} ✦</span>${cardPortrait(c)}<b>${tier?esc(c.name):'神秘粉丝'}</b>`;}
  renderRecent(); renderCollection(); renderPool(); updateRewardUI();
}
function cardMarkup(c,i,isPool=false){
  const tier=bestTier(c.id),count=totalOwned(c.id),label=tier?c.name:'未解锁的粉丝卡牌';
  return `<button class="fan-card ${tier?'rarity-'+tier:'locked'}" data-detail="${esc(c.id)}" aria-label="${esc(label)}"><div class="card-topline"><span>NO. ${String(i+1).padStart(3,'0')}</span><span>✦</span></div>${cardPortrait(c,true)}<h3>${tier?esc(c.name):'神秘粉丝'}</h3><div class="card-bottom"><span class="rarity ${tier||''}">${tier||'?'}</span><span>${count?'已收藏 × '+count:isPool?'等待相遇':'未解锁'}</span></div></button>`;
}
function renderCollection(){
  const query=$('#collection-search').value.trim().toLocaleLowerCase();
  const cards=pool.map((c,i)=>({c,i})).filter(({c})=>(!query||(bestTier(c.id)&&c.name.toLocaleLowerCase().includes(query)))&&(collectionFilter==='all'||collectionFilter==='owned'&&bestTier(c.id)||Boolean(state.owned[c.id]?.[collectionFilter])));
  $('#collection-grid').innerHTML=cards.length?cards.map(({c,i})=>cardMarkup(c,i)).join(''):'<p class="empty-grid">还没有这样的相遇，去许个愿吧 ✧</p>';
}
function renderPool(){ $('#pool-grid').innerHTML=pool.map((c,i)=>cardMarkup(c,i,true)).join(''); }
function historyCard(record){ return pool.find(c=>c.id===record.id)||demoPool.find(c=>c.id===record.id)||{id:record.id,name:record.name,src:placeholder}; }
function renderRecent(){ const recent=state.history.slice(0,6); $('#recent-list').innerHTML=recent.length?recent.map(r=>{const c=historyCard(r);return `<button class="recent-item" data-detail="${esc(c.id)}"><img src="${esc(c.src)}" alt="${esc(r.name)}"><span><b>${esc(r.name)}</b><span class="rarity ${r.tier}">${r.tier} ${r.tier==='SSR'?'✦':'✧'}</span></span></button>`;}).join(''):'<div class="recent-empty"><span>✧</span>你的小宇宙还很安静，许下第一个愿望，让第一位朋友登场吧。</div>'; }
function navigate(view){ if(!['draw','collection','pool'].includes(view))return; currentView=view; $$('.view').forEach(el=>el.classList.toggle('hidden',el.id!==view+'-view')); $$('.nav-btn').forEach(b=>b.classList.toggle('active',b.dataset.view===view)); window.scrollTo({top:0,behavior:'smooth'}); }
function showDialog(id){ const d=$('#'+id); if(!d.open)d.showModal(); }
function showDetail(id){
  const c=pool.find(c=>c.id===id)||demoPool.find(c=>c.id===id);
  if(!c){toast('这位朋友来自之前的卡池，重新导入原图片即可查看。');return;}
  if(!bestTier(c.id)){toast('这张粉丝卡还没解锁，抽到后才能揭晓头像和名字。');return;}
  $('#detail-content').innerHTML=`<div class="eyebrow">A LITTLE STAR IN YOUR UNIVERSE</div><div class="detail-art"><img src="${esc(c.src)}" alt="${esc(c.name)}"></div><h2>${esc(c.name)}</h2><p class="detail-description">${bestTier(c.id)?'已经相遇 '+totalOwned(c.id)+' 次，每一次都值得珍藏。':'TA 正在卡池里，等待与你相遇。'}</p><div class="variant-list">${['R','SR','SSR'].map(t=>`<div class="variant ${state.owned[c.id]?.[t]?'':'missing'}"><b class="rarity ${t}">${t}</b><small>${state.owned[c.id]?.[t]?'× '+state.owned[c.id][t]:'未收集'}</small></div>`).join('')}</div>`;
  showDialog('detail-dialog');
}

function rollResults(count){
  const results=[]; let hasSR=false;
  for(let i=0;i<count;i++){
    let tier; const n=random();
    if(state.pity>=49) tier='SSR';
    else if(n<.05) tier='SSR'; else if(n<.30) tier='SR'; else tier='R';
    if(count===10 && i===9 && !hasSR && tier==='R') tier='SR';
    if(tier!=='R')hasSR=true;
    state.pity=tier==='SSR'?0:state.pity+1;
    const c=pool[Math.floor(random()*pool.length)], isNew=!state.owned[c.id]?.[tier];
    if(!state.owned[c.id])state.owned[c.id]={};
    state.owned[c.id][tier]=(state.owned[c.id][tier]||0)+1; state.total++;
    const record={id:c.id,name:c.name,tier,time:Date.now()};state.history.unshift(record);
    results.push({...c,tier,isNew});
  }
  state.history=state.history.slice(0,200);persist();return results;
}
async function draw(count,session=null){
  if(drawBusy||importBusy||(aiRun&&!session)||(session&&!isAIRunning(session)))return null;
  const cost=count*PULL_COST;
  if(!chargeForDraw(count))return null;
  drawBusy=true;lastDrawCount=count;
  if(!session){aiReportVisible=false;$('#draw-dialog').close();}
  updateAssistantUI();
  try {
    lastResults=rollResults(count);if(session)recordAIRound(session,lastResults);renderAll();playSound('draw');
    $('.scene-wrap').classList.add('shaking','scene-pulse');
    await new Promise(r=>setTimeout(r,matchMedia('(prefers-reduced-motion: reduce)').matches?50:650));
    $('.scene-wrap').classList.remove('shaking','scene-pulse');
    if(session&&!isAIRunning(session))return null;
    $('#result-title').textContent='有新的朋友来报到！'; $('#result-subtitle').textContent='点击卡牌，揭晓这一次的相遇';
    $('#result-grid').classList.toggle('single',count===1);
    $('#result-grid').innerHTML=lastResults.map((c,i)=>`<button class="result-card" data-reveal="${i}" aria-label="揭晓第${i+1}张卡牌"><span class="card-flipper"><span class="card-face card-back"><span class="back-star">✦</span><span class="back-brand">FANVERSE</span><span class="back-hint">点击揭晓</span></span><span class="card-face card-front ${c.tier}"><span class="front-top"><span class="rarity ${c.tier}">${c.tier} ✦</span>${c.isNew?'<span class="new-tag">NEW</span>':''}</span><img src="${esc(c.src)}" alt="${esc(c.name)}"><b>${esc(c.name)}</b><small>YOUR LITTLE STAR</small></span></span></button>`).join('');
    $('#reveal-all').disabled=false;showDialog('draw-dialog');return lastResults;
  } catch(e){state.coins+=cost;persist();updateRewardUI();toast('抽卡遇到了问题，金币已退回，请重试。');console.error(e);return null;}
  finally{drawBusy=false;$('.scene-wrap').classList.remove('shaking','scene-pulse');updateAssistantUI();}
}
function reveal(index){ const button=$(`[data-reveal="${index}"]`); if(!button||button.classList.contains('revealed'))return;button.classList.add('revealed');const c=lastResults[index];button.setAttribute('aria-label',`${c.tier} ${c.name}${c.isNew?'，新卡':''}`);playSound('flip');playSound(c.tier);if(c.tier==='SSR')confetti();updateResultHeading(); }
function updateResultHeading(){ const all=$$('.result-card').every(c=>c.classList.contains('revealed')); if(all){$('#reveal-all').disabled=true;const n=lastResults.filter(c=>c.isNew).length;$('#result-title').textContent=lastResults.some(c=>c.tier==='SSR')?'金色星光，是你的小幸运！':'把这次相遇，收入珍藏。';$('#result-subtitle').textContent=`${lastResults.length} 次相遇 · ${n} 张新版本卡牌 · 收藏已自动保存`;} }
function revealAll(){ const batch=lastResults; $$('.result-card').forEach((b,i)=>setTimeout(()=>{if($('#draw-dialog').open&&batch===lastResults)reveal(i);},i*60)); }
function confetti(){
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const canvas=$('#confetti'),d=$('#draw-dialog');canvas.width=d.clientWidth;canvas.height=Math.min(d.scrollHeight,1300);const ctx=canvas.getContext('2d');
  const particles=Array.from({length:65},()=>({x:random()*canvas.width,y:-random()*300,v:2+random()*3,size:3+random()*4,color:['#ddbf74','#baa0d7','#e5b3c1','#a8c9b1'][Math.floor(random()*4)]}));
  let frame=0;function step(){ctx.clearRect(0,0,canvas.width,canvas.height);for(const p of particles){p.y+=p.v;p.x+=Math.sin(frame/20+p.v);ctx.fillStyle=p.color;ctx.fillRect(p.x,p.y,p.size,p.size);}if(frame++<180&&d.open)requestAnimationFrame(step);else ctx.clearRect(0,0,canvas.width,canvas.height);}requestAnimationFrame(step);
}

async function importImages(fileList){
  if(importBusy||drawBusy)return;
  const files=[...fileList].filter(f=>IMAGE_EXT.test(f.name)).sort((a,b)=>(a.webkitRelativePath||a.name).localeCompare(b.webkitRelativePath||b.name,'zh-CN'));
  if(!files.length){toast('没有找到支持的图片，请选择 PNG、JPG、WEBP 等头像。');return;}
  if(files.length>1000){toast('一次最多导入 1000 张图片，请精简后再试。');return;}
  importBusy=true;$('#import-status').textContent='正在读取和保存头像，请稍候…';
  const cards=[], seen=new Set();let skipped=0;
  try {
    for(const file of files){
      if(file.size>12*1024*1024){skipped++;continue;}
      const relative=file.webkitRelativePath?file.webkitRelativePath.split('/').slice(1).join('/'):file.name;
      const id='fan-'+hash(relative.normalize('NFC').toLowerCase());
      if(seen.has(id)){skipped++;continue;}
      try {
        const src=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=()=>reject(r.error);r.readAsDataURL(file);});
        const test=new Image();test.src=src;await test.decode();
        cards.push({id,name:file.name.replace(IMAGE_EXT,''),src});seen.add(id);
      } catch{skipped++;}
    }
    if(!cards.length){toast('这些文件无法读取为图片，请检查文件是否损坏或超过 12MB。');return;}
    await dbPut('imported',cards);setPool(cards,'import');
    $('#import-status').textContent=`已保存 ${cards.length} 张头像${skipped?'，跳过 '+skipped+' 个重复、过大或损坏文件':''}。再次导入会替换当前卡池，已抽收藏仍保留。`;
    toast(`${cards.length} 位朋友已加入卡池，文件名已自动设为卡牌名！`);
  } catch(e){$('#import-status').textContent='浏览器无法保存这些图片，卡池未替换。请使用「粉丝头像」文件夹和启动游戏.bat。';toast('图片保存失败，原卡池已保留。可以使用文件夹模式。');console.error(e);}
  finally{importBusy=false;$('#file-input').value='';$('#folder-input').value='';}
}
async function restoreSource(){if(importBusy)return;try{await dbPut('imported',null);}catch{if(source==='import'){toast('浏览器暂时无法保存切换，请稍后重试。');return;}}setPool(filePool(),'folder');toast(source==='demo'?'本地文件夹还没有头像，已切回示例卡池。':'已切回粉丝头像文件夹卡池。');}
function reloadFolderManifest(){
  if(source==='import'||drawBusy||importBusy||aiRun||document.hidden)return;
  const script=document.createElement('script');script.src='card-pool.js?t='+Date.now();
  script.onload=()=>{script.remove();const cards=filePool(),signature=cards.map(c=>c.id+c.src).join('|');if(signature!==sourceSignature){sourceSignature=signature;setPool(cards,'folder');toast(cards.length?`本地卡池已更新：${cards.length} 位朋友。`:'头像文件夹已清空，切换为示例卡池。');}};script.onerror=()=>script.remove();document.head.append(script);
}

function paintScene(){
  const canvas=$('#scene'),g=canvas.getContext('2d');g.imageSmoothingEnabled=false;
  const r=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  r(0,0,768,360,'#d9d4ed');r(0,116,768,110,'#dfdaee');r(0,226,768,134,'#c0d2b7');
  const cloud=(x,y,s)=>{r(x,y+5*s,34*s,7*s,'#f2edf5');r(x+7*s,y,19*s,17*s,'#f2edf5');r(x+3*s,y+12*s,36*s,4*s,'#f2edf5');};
  cloud(50,62,2);cloud(536,45,2);cloud(692,105,1.4);cloud(244,24,1);
  r(0,216,80,19,'#becbb7');r(30,196,76,42,'#becbb7');r(62,182,68,58,'#becbb7');r(95,205,88,39,'#becbb7');r(0,236,235,50,'#a7bfa5');
  r(620,193,48,61,'#becbb7');r(657,174,66,80,'#becbb7');r(704,203,64,51,'#becbb7');r(570,238,198,50,'#a8bfa8');
  for(const [x,y] of [[19,47],[182,32],[281,91],[489,68],[653,39],[730,78]]){r(x,y,4,12,'#fff6d5');r(x-4,y+4,12,4,'#fff6d5');}
  r(0,283,768,77,'#a8bda0');r(0,283,768,6,'#819e85');r(0,289,768,6,'#cad5b1');
  for(let i=0;i<65;i++){let x=(i*107)%768,y=300+(i*17)%50;r(x,y,3,3,i%3===0?'#dbe3b8':'#8faa90');}
  // Little pixel shrubs and flowers.
  const bush=(x,y)=>{r(x,y+10,48,20,'#799983');r(x+8,y,31,35,'#87a58c');r(x+4,y+15,40,5,'#90af91');};
  bush(36,252);bush(106,263);bush(636,250);bush(692,264);
  for(const [x,y,c] of [[90,278,'#f0d29c'],[171,296,'#efd7e6'],[569,292,'#f4d49d'],[706,311,'#efc4d0'],[235,311,'#e0d1ee'],[526,317,'#f4e4a9']]){r(x+3,y,3,15,'#739276');r(x,y,9,5,c);r(x+3,y-3,3,11,c);r(x+3,y+1,3,3,'#f8f0c1');}
  // The original pixel gacha cabinet.
  r(281,302,218,13,'#77917d66');r(290,59,190,239,'#80788f');r(282,73,206,211,'#80788f');
  r(288,77,194,201,'#f4e7d4');r(297,64,176,27,'#f4e7d4');r(295,85,180,12,'#fff2db');
  r(310,43,151,28,'#82728c');r(315,39,141,31,'#82728c');r(315,44,141,21,'#f3d9bc');
  g.fillStyle='#8f7794';g.font='bold 12px monospace';g.textAlign='center';g.fillText('F A N V E R S E',385,59);
  r(305,98,159,124,'#8e839c');r(311,104,147,112,'#a6b9ca');r(316,109,137,102,'#c5d8db');r(316,109,137,9,'#d5e4e1');
  r(318,111,6,67,'#eff2df88');r(327,111,3,36,'#eff2df88');
  const capsule=(x,y,top,bottom)=>{r(x+4,y,20,4,'#7f8192');r(x,y+4,28,20,'#7f8192');r(x+4,y+24,20,4,'#7f8192');r(x+4,y+4,20,10,top);r(x+4,y+14,20,10,bottom);r(x+7,y+6,5,4,'#ffffff80');r(x,y+13,28,3,'#7f8192');};
  capsule(323,176,'#d4b5db','#f0e3d7');capsule(351,180,'#b8d2b0','#e1ead2');capsule(380,174,'#eed5a0','#f4ead2');capsule(412,181,'#e8b2bc','#f6dcda');capsule(337,149,'#a5c5db','#d6e7e9');capsule(369,147,'#e5bccb','#f8e0db');capsule(405,151,'#c4b6df','#e4d9f0');
  r(307,225,155,7,'#e2ccb8');r(309,235,78,35,'#dac6b3');r(314,239,68,24,'#8d8194');r(318,242,60,17,'#6a637d');r(318,259,60,5,'#ead7bd');
  r(414,233,31,31,'#7b718a');r(410,238,39,21,'#7b718a');r(418,237,23,23,'#cf96a8');r(414,242,31,13,'#cf96a8');r(424,242,11,11,'#f6d7c3');r(427,237,5,23,'#f3c2b7');
  r(302,278,166,17,'#ac94b3');r(300,295,27,10,'#7f758c');r(444,295,27,10,'#7f758c');r(307,279,156,6,'#c2a9c6');
  r(475,149,18,7,'#94849c');r(485,140,7,26,'#94849c');r(490,143,9,20,'#d6b5c4');
  // A small wooden wayfinding sign.
  r(573,231,6,57,'#9c917a');r(550,224,53,26,'#9c917a');r(554,228,45,18,'#e5d8b8');g.fillStyle='#9b8b79';g.font='9px monospace';g.fillText('LUCKY!',577,241);
}

document.addEventListener('click',e=>{
  const view=e.target.closest('[data-view]');if(view){e.preventDefault();navigate(view.dataset.view);}
  const close=e.target.closest('[data-close]');if(close)$('#'+close.dataset.close).close();
  const detail=e.target.closest('[data-detail]');if(detail)showDetail(detail.dataset.detail);
  const flip=e.target.closest('[data-reveal]');if(flip)reveal(Number(flip.dataset.reveal));
  const filter=e.target.closest('[data-filter]');if(filter){collectionFilter=filter.dataset.filter;$$('#collection-filters button').forEach(b=>b.classList.toggle('active',b===filter));renderCollection();}
});
$('#draw-one').addEventListener('click',()=>draw(1));$('#draw-ten').addEventListener('click',()=>draw(10));
$('#again-btn').addEventListener('click',()=>draw(lastDrawCount));$('#reveal-all').addEventListener('click',revealAll);
$('#result-close').addEventListener('click',()=>$('#draw-dialog').close());$('#draw-close').addEventListener('click',()=>$('#draw-dialog').close());
$('#manage-btn').addEventListener('click',()=>showDialog('manage-dialog'));$('#pool-manage-btn').addEventListener('click',()=>showDialog('manage-dialog'));
$('#help-btn').addEventListener('click',()=>showDialog('help-dialog'));
$('#collection-search').addEventListener('input',renderCollection);
$('#file-input').addEventListener('change',e=>importImages(e.target.files));$('#folder-input').addEventListener('change',e=>importImages(e.target.files));
$('#restore-source').addEventListener('click',restoreSource);
$('#drop-zone').addEventListener('dragover',e=>{e.preventDefault();$('#drop-zone').classList.add('dragging');});
$('#drop-zone').addEventListener('dragleave',()=>$('#drop-zone').classList.remove('dragging'));
$('#drop-zone').addEventListener('drop',e=>{e.preventDefault();$('#drop-zone').classList.remove('dragging');importImages(e.dataTransfer.files);});
$('#reset-btn').addEventListener('click',()=>{if(confirm('确定清空全部抽卡记录、收藏和保底进度吗？头像卡池、金币和每日/互动奖励领取状态会保留，此操作无法撤销。')){const economy={coins:state.coins,lastLoginDate:state.lastLoginDate,videoRewardClaimed:state.videoRewardClaimed,videoTaskClaims:state.videoTaskClaims};state={...freshSave(),...economy};persist();renderAll();toast('抽卡记录已清空，金币与奖励领取状态已保留。');}});
$('#history-btn').addEventListener('click',()=>{$('#history-list').innerHTML=state.history.length?state.history.map(r=>{const c=historyCard(r);return `<div class="history-row"><img src="${esc(c.src)}" alt="${esc(r.name)}"><b>${esc(r.name)}</b><span class="rarity ${r.tier}">${r.tier}</span><time>${esc(new Date(r.time).toLocaleString('zh-CN',{month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'}))}</time></div>`;}).join(''):'<p class="empty-grid">还没有相遇记录，去许下第一个愿望吧。</p>';showDialog('history-dialog');});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)reloadFolderManifest();});
window.addEventListener('focus',reloadFolderManifest);
document.addEventListener('error',e=>{if(e.target instanceof HTMLImageElement && e.target.src!==placeholder)e.target.src=placeholder;},true);
// Keep ordinary space/enter keyboard activation and the browser's native dialog focus behavior.
paintScene();setPool(filePool(),'folder');sourceSignature=filePool().map(c=>c.id+c.src).join('|');setupSound();setupAssistant();setupRewards();
(async()=>{try{const cards=await dbGet('imported');if(Array.isArray(cards)&&cards.length)setPool(cards,'import');}catch{/* Folder and demo mode work even when IndexedDB is unavailable. */}})();
