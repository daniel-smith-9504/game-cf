'use strict';
function lordArt(id){return '<i class="lord '+(id>=4?'summit ':'')+'lord'+id%4+'"></i>'}
function relicArt(id){return '<i class="relicIcon" style="background-position:'+(id%3)*50+'% '+floor(id/3)*50+'%"></i>'}
function rewardText(id,n){
 const r=relicStats;
 return ['总伤害 +'+r.赤羽增伤百分比*n+'%','气血上限 +'+r.长生璧气血*n,
  '踏浪调息 −'+Number((r.流云履减冷却秒*n).toFixed(3))+' 秒',
  '每斩 '+r.回春葫所需斩敌+' 敌回 '+r.回春葫回血*n+' 气血',
  '踏浪连劈 '+(3+n)+' 人 · 威力 '+r.紫电珠雷击威力*n,'每 '+Number(wardSeconds(n).toFixed(3))+' 秒挡一击',
  '杂兵减速 '+r.凝霜晶减速百分比*n+'%','对首领伤害 +'+r.破军印首领增伤百分比*n+'%','每秒额外蓄能 '+r.引魂灯每秒回能*n][id]
}
function upcoming(j){return chapters[(j.id+1)%8]}
function topRoad(o){
 const j=o.route,box=$('quest'),banner=$('edict'),bar=$('boss');
 if(!j){box.hidden=banner.hidden=true;return}
 const duel=j.phase==='duel';
 const head=(j.training?'试炼 · ':j.hard?'修罗 · ':'')+(j.id<4?'上':'下')+'卷 '+levels[j.id%4+1]+' · '+j.def.title;
 if($('land').textContent!==head)put('land',head);
 box.hidden=duel||j.phase==='clear'||j.phase==='loot';
 if(!box.hidden){
  let progress=j.progress/j.total,msg=j.def.task+'　'+floor(j.progress)+' / '+j.total;
  if(j.id===1)msg='靠近灯台停留 '+stages.丹枫古道.每盏灯停留秒+' 秒　'+j.progress+' / 3';
  if(j.id===2)msg=(dist(o,j.marks[0])<4.5?'守住关火':'返回金圈')+'　'+floor(j.progress)+' / '+j.total+' 秒';
  if(j.id===3&&j.progress===j.summoned){
   const stepKills=stages.长明城.每名守将所需斩敌,n=clamp(o.kills-j.base-j.summoned*stepKills,0,stepKills);
   msg='斩敌引出守将　'+n+' / '+stepKills;progress=n/stepKills
  }
  if(j.id>=4)msg=trialHint(o,j);
  const limit=missionLimit(j),done=j.progress>=j.total;
  if(!done&&j.id!==0&&j.id!==7&&j.progress>=limit){
   const wait=max(0,Math.ceil((.08+limit/j.total)*j.span-j.field));
   const label=['','燃灯','守火','守将','护筏','金身','镜心'][j.id];
   msg='清剿墨潮 · '+label+'将至 '+format(wait);
   progress=j.progress/j.total
  }
  if(done){msg='迎战 · '+j.def.boss;progress=1}
  if(j.field>=j.span&&!done)msg='破关 · '+msg;
  put('tide','第'+levels[j.chapterBeat+1]+'阵 · '+waveTitles[j.chapterBeat]+'　达标迎战');
  if(j.ward)msg='◆ '+msg;
  put('taskText',msg);$('taskBar').style.width=(100*progress).toFixed(1)+'%'
 }
 if(duel){
  const m=j.boss,shield=j.id===1&&o.mobs.some(e=>e.minion&&e.hp>0);
  let state=j.shield>0?'变招 · 护体':j.open>0?'破绽 +'+duelStats.破绽增伤百分比+'%':j.extra&&!j.used?'折返回扑':j.used?j.def.attacks[j.move]:shield?'鹿灵护体':j.enraged?'狂暴':'镇关';
  let fraction=0;
  if(j.used&&!j.rush){
   let next=null;
   for(let i=0;i<j.used;i++){
    const h=j.hazards[i];
    if(!h.done&&(!next||h.end<next.end))next=h
   }
   if(next){
    fraction=clamp((j.elapsed-next.begin)/(next.end-next.begin),0,1);
    const left=max(.1,Math.ceil((next.end-j.elapsed)*10)/10);
    state+=' '+left.toFixed(1)+'秒'
   }
  }else if(j.rush)fraction=j.rush/j.duration;
  if(j.used&&j.release&&j.id===0&&!j.enraged)state='踏浪越过震波';
  if(j.recovery>0&&!j.open&&!j.extra)state='收势';
  if(j.erosion>0)state+=' · 墨蚀'+j.erosion;
  put('boss',j.def.boss+'　'+state+'　'+Math.ceil(m.hp)+' / '+Math.ceil(m.max));
  bar.style.background='linear-gradient(90deg,'+(j.open>0?'#066866':j.enraged?'#9b2143':'#b7321c')+' '+(100*m.hp/m.max)+'%,#1c202c 0)';
  bar.hidden=false;
  bar.style.setProperty('--cast',j.open>0?min(1,j.open/recoveryTime[j.id]):fraction);
  bar.classList.toggle('opening',j.open>0)
 }
 let text='';
 if(j.phase==='clear')text='破阵  ·  '+j.def.boss;
 else if(j.alert&&o.t<j.until)text=j.alert;
 else if(j.phase==='field'&&o.t-j.start<2.18)text=head;
 banner.classList.toggle('quickNotice',duel);banner.hidden=!text;if(text)put('edict',text)
}
function markLordReached(){
 if((prefs.reached||0)<g.route.id){prefs.reached=g.route.id;save()}
}
function faceLord(){
 markLordReached();
 const j=g.route,d=j.def;
 switchTo('intro');panel.className='cinema';
 panel.innerHTML='<div class="splash">'+lordArt(j.id)+'<div class="curtain"></div><div class="lordCopy">'+
 '<div class="minor">'+chapterTitle(j.stage)+'　/　'+d.title+'　·　镇关首领</div><h1>'+d.boss+'</h1><p>'+d.story+'</p>'+
 '<div class="moveLine">'+d.attacks.map((name,i)=>'<b>'+['壹','贰','叁'][i]+'</b> '+name).join('　')+'</div><p class="hintLord">'+d.counter+'</p><p class="duel-tip">'+(j.id>=4?'受击叠墨蚀 · 每层受伤 +'+BALANCE.长卷.墨蚀每层增伤百分比+'% · 无伤一招消一层':'无伤回血 '+BALANCE.长卷.无伤收招回血百分比+'% · 回能 '+duelStats.无伤回能+' · 破绽期增伤 '+duelStats.破绽增伤百分比+'%')+'</p>'+
 '<button data-do="fight" class="brush">迎 战</button></div></div>'
}
function engage(){
 if(mode!=='intro'||!fightLord(g))return;
 switchTo('play');render(g,false);hud()
}
function spoils(){
 if(g.route.training){trainingResult();return}
 recordLord(g);
 if(g.route.id===7&&!g.route.storySeen){storyVictory();return}
 const j=g.route,d=upcoming(j),complete=j.id===7;
 const priorClear=prefs.cleared||0,priorHard=prefs.hardWins||0;
 if(!j.logged){
  j.logged=true;
  prefs.cleared=max(priorClear,j.stage+1);
  if(j.hard)prefs.hardWins=priorHard+1;
  j.unlock='';
  save()
 }
 switchTo('loot');panel.className='spoils';
 panel.innerHTML='<div class="panel"><div class="minor">斩破 '+j.def.boss+'　'+stars(sealGrade(j))+'　'+('破绽 '+j.breaks+' 次　·　重悟 +1')+'</div><h1>'+
 (complete?'山河已定 · 第 '+(j.cycle+1)+' 轮':j.id===3?'上卷已破 · '+format(g.upperTime):j.def.title+' · 过关')+'</h1><p class="sub">'+(j.hard?'修罗双宝 · 点按排除一件':'择一秘宝随身')+'　·　进关回复上限的 '+playerStats.过关回血百分比+'%　最多 '+ ceilHeal(g)+' 气血</p>'+
 '<div class="prizes">'+j.options.map((id,i)=>'<button class="prize" data-do="prize'+i+'">'+relicArt(id)+'<b>'+treasures[id]+'</b><small>'+rewardText(id,j.bag[id]+1)+'</small></button>').join('')+
 '</div><div class="upNext">'+lordArt(d.floor)+'<div><b>'+chapterTitle(j.stage+1)+'　'+d.title+(complete?'　·　轮回增难':'')+'</b><p>'+(j.stage===0?patron.requirement:d.brief)+'</p></div>'+btn('roadRisk','')+'</div><p id="riskInfo"></p>'+ 
 actions(btn('retire','收功结算'),btn('rest','存档暂离'),btn('travel',j.stage===0?'<i class="passLock">'+icon('lock')+'</i>解锁下一关':(j.id===3?'下卷 · ':'前往')+d.title,true))+'</div>';
 selectPrize(j.hard?3-j.selected-j.bonus:j.selected);riskLabel()
}
function selectPrize(n){
 if(mode!=='loot'||!Number.isInteger(n)||n<0||n>2)return;
 const j=g.route;
 if(j.hard){j.selected=(n+1)%3;j.bonus=(n+2)%3}else j.selected=n;
 panel.querySelectorAll('.prize').forEach((p,i)=>{let yes=j.hard?i!==n:i===n;p.classList.toggle('taken',yes);p.setAttribute('aria-pressed',String(yes))})
}
function riskLabel(){
 const b=panel.querySelector('[data-do="roadRisk"]'),hard=!!g.route.nextHard;
 b.textContent=hard?'修罗道 ✓':'常道 ⇄';b.classList.toggle('danger',hard);
 put('riskInfo',hard?'下一关首领气血 +'+hardStats.首领气血加成百分比+'% · 受伤 +'+hardStats.受伤加成百分比+'% · 胜后取两宝':'点「常道」可挑战修罗道，胜后秘宝三选二')
}
function collectRelics(o){
 prefs.relics=prefs.relics||[];
 o.route.bag.forEach((v,i)=>{if(v>0)prefs.relics[i]=true});save()
}
function packRest(o){
 const j=o.route;
 const checkpoint={stage:j.stage,hard:j.hard,nextHard:j.nextHard,bonus:j.bonus,bag:j.bag.slice(),options:j.options.slice(),selected:j.selected,hero:{},learn:Object.assign({},o.learn)};
 for(let k of ['hp','maxHp','xp','need','weapon','rank','skin','lv','t','played','upperTime','kills','sites','bosses','rerolls','record','charge'])checkpoint.hero[k]=o[k];
 checkpoint.arts={hands:o.arts.hands.slice(),seals:o.arts.seals.slice(),known:o.arts.known.slice(),studied:o.arts.studied};
 return checkpoint
}
function validArts(a){
 const ids=(l,n)=>Array.isArray(l)&&l.length===2&&l.every(k=>Number.isInteger(k)&&k>=n&&k<(n<0?seals.length:techniques.length));
 return !!a&&ids(a.hands,0)&&ids(a.seals,-1)&&a.hands[0]!==a.hands[1]&&(a.seals[0]===-1||a.seals[0]!==a.seals[1])&&
  Number.isInteger(a.studied)&&a.studied>=0&&Array.isArray(a.known)&&a.known.length<=techniques.length+seals.length&&
  a.known.every((k,i)=>Number.isInteger(k)&&k>=0&&k<techniques.length+seals.length&&a.known.indexOf(k)===i)&&
  a.hands.every(k=>a.known.includes(k))&&a.seals.every(k=>k===-1||a.known.includes(k+techniques.length))
}
function validRest(r){
 return !!(r&&Number.isSafeInteger(r.stage)&&r.stage>=0&&r.hero&&r.learn&&Array.isArray(r.options)&&r.options.length===3&&
 r.options.every(n=>Number.isInteger(n)&&n>=0&&n<9)&&Array.isArray(r.bag)&&r.bag.length===9&&r.bag.every(n=>Number.isSafeInteger(n)&&n>=0)&&
 Number.isInteger(r.selected)&&r.selected>=0&&r.selected<3&&forms[r.hero.weapon]&&skins[r.hero.skin]&&
 keysOf(r.learn).every(k=>Object.prototype.hasOwnProperty.call(skills,k)&&Number.isInteger(r.learn[k])&&r.learn[k]>0&&r.learn[k]<=4)&&
 ['hp','maxHp','xp','need','weapon','rank','skin','lv','t','kills','sites','bosses','rerolls','record','charge'].every(k=>Number.isFinite(r.hero[k])&&r.hero[k]>=0))
}
function restNow(){
 if(mode!=='loot')return;
 prefs.rest=packRest(g);
 if(!save()){delete prefs.rest;toast('存档失败，可继续游历');return}
 home();toast('已记下行程，回到此处可继续')
}
function restoreJourney(){
 if(mode!=='home'||!validRest(prefs.rest))return;
 const r=prefs.rest;
 patron.require(allow=>{
  if(mode!=='home'||r!==prefs.rest)return;
  resumeChecked(r,allow)
 })
}
function resumeChecked(r,allow){
 if(!glDraw&&!lost)initGL();
 let next=fresh(r.hero.weapon,r.hero.skin);
 for(let k of keysOf(next))if(typeof next[k]==='number'&&typeof r.hero[k]==='number')next[k]=r.hero[k];
 if(!Number.isFinite(r.hero.played))next.played=next.t;
 if(validArts(r.arts)){
  const a=r.arts;
  Object.assign(next.arts,{hands:a.hands.slice(),seals:a.seals.slice(),known:a.known.slice(),studied:a.studied})
 }
 next.learn=Object.assign({},r.learn);next.rackVersion++;
 // Preserve the saved health fraction if base HP or Iron Body changed.
 const cap=heroMaxHp(next)+relicStats.长生璧气血*r.bag[1];
 if(cap!==next.maxHp){next.hp=min(cap,Math.ceil(next.hp*cap/max(1,next.maxHp)));next.maxHp=cap}
 next.route={phase:'loot',stage:r.stage,hard:!!r.hard,nextHard:!!r.nextHard,bonus:r.bonus,options:r.options,selected:r.selected,bag:r.bag.slice()};
 allow(next);
 if(!nextChapter(next,r.selected))return;
 delete prefs.rest;
 if(!save()){prefs.rest=r;toast('存档暂不可用，请重试');return}
 g=next;collectRelics(g);travelIn()
}
function travelIn(){
 switchTo('play');render(g,false);hud();beat=note=0;
 const veil=$('arrival');veil.classList.remove('sail');void veil.offsetWidth;veil.classList.add('sail')
}
function goNext(){
 if(mode!=='loot'||patron.visible())return;
 const run=g,checkpoint=g.route;
 function advance(){
  if(mode!=='loot'||g!==run||g.route!==checkpoint)return;
  if(nextChapter(g,g.route.selected)){
   delete prefs.rest;collectRelics(g);travelIn()
  }
 }
 if(patron.passed(g))advance();
 else patron.require(allow=>{allow(run);advance()})
}
let bookPart=0;
function openRoad(part){
 if(mode!=='road'&&mode!=='collection')prior=mode;
 bookPart=typeof part==='number'?part:(g&&g.route&&g.route.id>=4?1:0);
 const j=g&&g.route,now=j?j.id:-1;
 let cards=chapters.slice(bookPart*4,bookPart*4+4).map((d,index)=>{
  let i=index+bookPart*4;
  let done=j?i<now||j.cycle>0:(prefs.cleared||0)>i;
  let marks=prefs.records[i]||{};
  return '<button data-do="codex'+i+'" class="way '+(now===i?'here':'')+'">'+lordArt(i)+'<em>'+(i===now?'行至此处':done?'已破':chapterTitle(i))+'</em>'+
  '<h2>'+d.title+'</h2><b>'+d.boss+'</b><p>'+d.brief+'</p><strong>'+stars(marks.stars||0)+'　›</strong></button>'
 }).join('');
 let bag=j?j.bag.map((n,i)=>n?'<span>'+relicArt(i)+treasures[i]+' × '+n+'</span>':'').join(''):'';
 menu('road',bookPart?'下卷 · 问天':'上卷 · 渡江','<div class="wayList">'+cards+'</div>'+(bag?'<div class="treasureList">'+bag+'</div>':'<p class="sub">首关开放 · '+patron.requirement+'</p>')+
 actions(btn('turnPage',bookPart?'‹ 翻至上卷':'翻至下卷 ›'),btn('relicBook','秘宝录'),j?'':btn('homeRisk',prefs.hard?'开局 · 修罗道':'开局 · 常道'),btn('roadBack',j?'返回暂停':'返回山门',true)),j?'第 '+(j.cycle+1)+' 轮 · 已破 '+g.bosses+' 关':'最远破关 · '+(prefs.cleared||0),'roadBack');
 panel.className='road'
}
function journeyClick(a,i){
 if(a==='fight')engage();
 if(a==='turnPage'&&mode==='road')openRoad(1-bookPart);
 if(a==='roadRisk'&&mode==='loot'){g.route.nextHard=!g.route.nextHard;riskLabel()}
 if(a==='homeRisk'&&mode==='road'){
  prefs.hard=!prefs.hard;save();let source=prior;openRoad(bookPart);prior=source;
  toast(prefs.hard?'修罗道 · 受伤增加 '+hardStats.受伤加成百分比+'%，首领气血增加 '+hardStats.首领气血加成百分比+'%，通关取两宝':'常道 · 通关取一宝')
 }
 if(a==='relicBook'&&mode==='road')relicBook();
 if(a==='toRoad'){let source=prior;openRoad(bookPart);prior=source}
 if(a==='route')openRoad();
 if(a==='roadBack')back();
 if(a==='travel')goNext();
 if(a==='rest')restNow();
 if(a==='resumeTrip')restoreJourney();
 if(a==='retire'&&mode==='loot'){
  delete prefs.rest;
  prefs.relics=prefs.relics||[];const j=g.route;
  prefs.relics[j.options[j.selected]]=true;
  if(j.hard)prefs.relics[j.options[j.bonus]]=true;
  finish()
 }
 if(a.startsWith('prize'))selectPrize(i);
 if(a==='restartAnyway'){delete prefs.rest;save();start()}
}
function restButton(){
 $('resumeTrip').hidden=!validRest(prefs.rest);
 if(!$('resumeTrip').hidden)put('resumeTrip','续行 · '+chapters[(prefs.rest.stage+1)%8].title)
}
restButton()

function relicBook(){
 const owned=prefs.relics||[],j=g&&g.route;
 menu('collection','秘宝录','<div class="grid relicList">'+treasures.map((r,i)=>{
  const n=j?j.bag[i]:0;
  return '<div class="'+(owned[i]?'':'dim')+'">'+relicArt(i)+'<span><b>'+r+'</b>　'+(n?'×'+n:owned[i]?'已见':'未见')+'<small>'+rewardText(i,n||1)+'</small></span></div>'
 }).join('')+'</div>'+actions(btn('toRoad','返回行卷',true)),'已收录 '+owned.filter(Boolean).length+' / 9 · 效果仅限本局','toRoad')
}
