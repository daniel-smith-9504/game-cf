
const LEVELS_PER_PAGE=8;
function levelPage(ids,recommended,page=null){
 const total=ids.length,pages=Math.max(1,Math.ceil(total/LEVELS_PER_PAGE));
 const requested=page===null?Math.floor(Math.max(0,ids.indexOf(recommended))/LEVELS_PER_PAGE):Number.isFinite(page)?Math.trunc(page):0;
 const index=Math.max(0,Math.min(pages-1,requested));
 return{index,pages,total,start:total?index*LEVELS_PER_PAGE+1:0,end:Math.min(total,(index+1)*LEVELS_PER_PAGE),ids:ids.slice(index*LEVELS_PER_PAGE,(index+1)*LEVELS_PER_PAGE)};
}
class GameShell{
 constructor({progress,getMap,getName,images,assets,options,callbacks}){
  Object.assign(this,{progress,getMap,getName,images,assets,options,callbacks});this.root=document.getElementById('menu-screen');this.phase='home';this.liveSession=false;this.resumePhase='playing';this.level=0;this.page=0;this.thumbnails=new Map;
  for(const[key,name]of Object.entries({'menu-sponge':'sponge','menu-gold':'gold_block','menu-steve':'steve','menu-iron':'iron_block'}))this.root.style.setProperty('--'+key,`url("${assets[name]}")`);
  this.root.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled)return;if(b.dataset.level!==undefined){this.start(Number(b.dataset.level));return;}const a=b.dataset.action;
   if(a==='start')this.modes();
   else if(a==='creative'){if(this.canCreate())this.callbacks.creative();else this.callbacks.creativeLocked?.();}
   else if(a==='levels')this.levels();else if(a==='home')this.home();else if(a==='resume')this.resume();else if(a==='retry')this.start(this.level);
   else if(['leaderboard','extras','more'].includes(a))this.callbacks.community(a);else if(a==='settings')this.settings();else if(a==='back-settings')this.settingsFrom==='paused'?this.pause():this.home();
   else if(a==='help')this.callbacks.help();else if(a==='sound'){this.callbacks.sound();this.renderSettings();}
   else if(a==='quality'){this.options.quality=b.dataset.value;this.callbacks.options(this.options);this.renderSettings();}
   else if(a==='hints'){this.options.hints=!this.options.hints;this.callbacks.options(this.options);this.renderSettings();}
   else if(TESTING_FEATURES_ENABLED&&(a==='test-unlock'||a==='test-items')){const key=a==='test-unlock'?'unlockAll':'unlimitedItems';this.options[key]=!this.options[key];this.callbacks.options(this.options);this.renderSettings();}
   else if(a==='previous-page')this.levels(this.page-1);else if(a==='next-page')this.levels(this.page+1);
  });
  this.root.addEventListener('input',e=>{const input=e.target.closest('input[data-volume]');if(!input)return;this.callbacks.volume?.(input.dataset.volume,Number(input.value)/100);this.updateVolumeLabel(input);});
 }
 updateVolumeLabel(input){const value=Math.round(Number(input.value));input.nextElementSibling.textContent=(input.dataset.volume==='music'?'音乐':'音效')+'：'+(value===0?'关闭':value+'%');input.setAttribute('aria-valuetext',value===0?'关闭':value+'%');}
 get running(){return this.phase==='playing'||this.phase==='observing'||this.phase==='creating';}
 canCreate(){return this.callbacks.canCreate?.()!==false;}
 unlocked(id){return this.progress.ids.includes(id)&&(this.options.unlockAll===true||this.progress.unlocked(id));}
 ordinal(id){return this.progress.ids.indexOf(id)+1;}
 name(id){return id<0?'关卡试运行':this.getName(id);}
 title(id){return id<0?'试运行':String(this.ordinal(id)).padStart(2,'0')+' · '+this.name(id);}
 setPhase(phase){this.phase=phase;document.body.dataset.screen=phase;this.root.hidden=this.running||phase==='result';document.getElementById('completion').hidden=phase!=='result';for(const el of document.querySelectorAll('.game-only'))el.inert=!this.running;this.syncProgress();this.callbacks.change(phase);}
 syncProgress(){document.body.dataset.unlockedLevels=JSON.stringify(this.progress.ids.filter(id=>this.unlocked(id)));document.body.dataset.completedLevels=JSON.stringify(this.progress.ids.filter(id=>this.progress.cleared.has(id)));}
 start(id){if(id>=0&&!this.unlocked(id)&&!((this.liveSession||this.phase==='result'&&this.resultTesting)&&id===this.level))return false;if(id>=0)this.progress.remember(id);this.resultTesting=false;this.level=id;this.liveSession=true;this.resumePhase='playing';this.callbacks.start(id);this.setPhase('playing');return true;}
 enterTrial(){this.level=-1;this.liveSession=true;this.resumePhase='playing';this.setPhase('playing');}
 menuScenery(className='home-scenery'){
  const duck='<i class="duck-tail"></i><i class="duck-body"></i><i class="duck-head"></i><i class="duck-beak"></i><i class="duck-eye"></i><i class="duck-wing"></i>';
  return `<div class="${className}" aria-hidden="true"><div class="menu-duck-flock"><div class="menu-duck duck-large">${duck}</div><div class="menu-duck duck-small">${duck}</div><div class="menu-duck duck-tiny">${duck}</div><i class="duck-pool"></i></div><div class="menu-bath"><i class="bath-back"></i><div class="bathing-steve"><i class="bathing-head"></i><i class="bathing-shirt"></i><i class="bathing-arm arm-left"></i><i class="bathing-arm arm-right"></i></div><i class="bath-water"></i><i class="bath-front"></i><i class="bath-rim"></i><i class="bath-bubble bubble-one"></i><i class="bath-bubble bubble-two"></i><i class="bath-bubble bubble-three"></i></div></div>`;
 }
 modes(){
  const canCreate=this.canCreate(),creativeUnlocked=this.callbacks.creativeUnlocked?.()===true;
  const state=canCreate?'open':creativeUnlocked?'off':'locked';
  const description=canCreate?'搭建地图，用图片分享。':creativeUnlocked?'创造模式已解锁，在额外内容中开启即可。':'关注当前 Toy 作者后，在额外内容中验证。';
  const action=canCreate?'进入创造 →':creativeUnlocked?'前往开启 →':'关注解锁 →';
  if(this.running)this.resumePhase=this.phase;
  this.setPhase('modes');
  this.root.setAttribute('aria-label','选择游戏模式');
  this.root.innerHTML=`<div class="world-panel mode-panel"><div class="screen-heading"><button class="mc-button" data-action="home">← 返回</button><h2>选择游戏模式</h2></div><div class="mode-options"><button class="mc-button mode-card survival-mode" data-action="levels"><strong>生存模式</strong></button><button class="mc-button mode-card creative-mode${state==='locked'?' is-locked':state==='off'?' is-off':''}" data-action="creative" data-access="${state}" aria-label="创造模式${canCreate?'，进入创造':creativeUnlocked?'，前往额外内容开启':'，关注后解锁'}"><strong>创造模式</strong></button></div></div>`;
  this.focusFirst();
 }
 home(){if(this.running)this.resumePhase=this.phase;this.setPhase('home');this.root.setAttribute('aria-label','主菜单');this.root.innerHTML=`${this.menuScenery()}<div class="home-content"><p class="game-kicker">我的世界 · 方块引水篇</p><h1>史蒂夫爱洗澡</h1><span class="title-splash">每一滴水，都有去处！</span><p class="home-tagline">挖出水路，把清泉送回浴池。</p><div class="home-buttons"><button class="mc-button shell-primary" data-action="start">开始游戏</button><button class="mc-button" data-action="settings">设置</button><button class="mc-button" data-action="leaderboard">排行榜</button><button class="mc-button" data-action="extras">额外内容</button><button class="mc-button" data-action="more">更多游戏</button></div><p class="home-resume"></p></div><div class="shell-bottom"><span class="save-label"></span><span>方块浴场 · 有限水流冒险</span></div>`;
  const p=this.progress,id=this.liveSession?this.level:p.recommended();this.root.querySelector('.home-resume').textContent=this.liveSession?'正在游玩：'+this.title(id):'下一站：'+this.title(id);this.root.querySelector('.save-label').textContent=p.persistent?'进度自动保存 · 可离线游玩':'本次进度暂存 · 可继续游玩';this.focusFirst();
 }
 thumbnail(id){if(this.thumbnails.has(id))return this.thumbnails.get(id);const map=this.getMap(id),c=document.createElement('canvas');c.width=288;c.height=176;const ctx=c.getContext('2d');ctx.imageSmoothingEnabled=false;ctx.fillStyle='#1b2832';ctx.fillRect(0,0,c.width,c.height);const size=Math.min(272/map.width,160/map.height),ox=(c.width-map.width*size)/2,oy=(c.height-map.height*size)/2,step=Math.max(1,Math.ceil(Math.max(map.width,map.height)/80));
  const names={1:'dirt',2:'planks_oak',3:'stone',4:'obsidian',5:'tnt_side',6:'bedrock',7:'grass_side_carried',8:'iron_block',9:'cobblestone',10:'rs_piston_side',11:'rs_piston_top_sticky',13:'rs_redstone_lamp',14:'frost_ice',15:'frost_ice',16:'rs_redstone_block',17:'anvil',18:'rs_piston_top'};
  const block=(x,y,w=1,h=1)=>[ox+x*size,oy+(map.height-y-h)*size,w*size+.3,h*size+.3];
  for(let y=0;y<map.height;y+=step)for(let x=0;x<map.width;x+=step){const t=map.blocks[y*map.width+x],img=this.images[names[t]];if(img){ctx.drawImage(img,0,0,img.width,img.width,...block(x,y,step,step));if(t===15){ctx.fillStyle='#a132c588';ctx.fillRect(...block(x,y,step,step));}}}
  for(const[field,color]of[['water','#3688e6'],['lava','#ff8a26'],['poison','#a346db']]){ctx.fillStyle=color;for(const[x,y]of map[field]||[])ctx.fillRect(...block(x,y));}
  ctx.strokeStyle='#e7f0bc';ctx.lineWidth=2;ctx.strokeRect(...block(map.bath.x,map.bath.y,8,4));ctx.fillStyle='#f4d843';for(const[x,y]of map.ducks)ctx.fillRect(ox+x*size-2,oy+(map.height-y)*size-2,4,4);
  for(const[x,y]of map.snowGolems||[]){ctx.fillStyle='#e7f6ff';ctx.fillRect(...block(x-.3,y,.6,1.3));ctx.fillStyle='#e69b35';ctx.fillRect(...block(x-.3,y+1.3,.6,.6));}
  const url=c.toDataURL('image/png');this.thumbnails.set(id,url);return url;
 }
 levels(page=null){
  const recommendedId=this.progress.recommended(),paging=this.phase==='levels'&&page!==null,previous=this.page,selection=levelPage(this.progress.ids,recommendedId,page);
  if(this.running)this.resumePhase=this.phase;this.setPhase('levels');this.page=selection.index;
  this.root.setAttribute('aria-label','关卡选择');
  this.root.innerHTML=`<div class="world-panel levels-panel"><div class="levels-header"><div class="screen-heading"><button class="mc-button" data-action="home">← 主菜单</button><h2>生存模式</h2></div><div class="levels-overview"><span class="world-total"></span>${this.liveSession?'<button class="mc-button shell-primary" data-action="resume">继续本局</button>':''}</div></div><div class="levels-content" role="region" tabindex="0" aria-label="关卡列表"><div class="level-grid"></div></div><nav class="level-pagination" aria-label="关卡分页"><button class="mc-button" data-action="previous-page" aria-label="上一页">← 上页</button><div class="level-page-status" role="status" aria-live="polite"><span></span></div><button class="mc-button" data-action="next-page" aria-label="下一页">下页 →</button></nav></div>`;
  this.root.querySelector('.world-total').textContent='★ '+this.progress.totalStars+' / '+selection.total*3;
  const grid=this.root.querySelector('.level-grid');
  for(const id of selection.ids){
   const unlocked=this.unlocked(id),n=this.progress.stars[id]||0,current=this.liveSession&&id===this.level,b=document.createElement('button');
   b.className='level-card '+(unlocked?'unlocked':'locked')+(current?' is-current':'');
   b.disabled=!unlocked;b.dataset.level=id;
   if(current)b.setAttribute('aria-current','step');
   b.setAttribute('aria-label','第'+this.ordinal(id)+'关 '+this.name(id)+(unlocked?'，'+n+' 星':'，未解锁'));
   b.innerHTML=`<div class="level-card-heading"><span class="level-number"></span>${unlocked?'':'<span class="level-state">未解锁</span>'}</div><div class="level-preview"><img alt="" draggable="false" loading="lazy"></div><div class="level-card-body"><h3></h3><div class="level-card-foot"><span class="level-rating"></span></div></div>`;
   b.querySelector('img').src=this.thumbnail(id);
   b.querySelector('.level-number').textContent=String(this.ordinal(id)).padStart(2,'0');
   b.querySelector('h3').textContent=this.name(id);b.querySelector('h3').title=this.name(id);
   const rating=b.querySelector('.level-rating');
   rating.textContent='★'.repeat(n)+'☆'.repeat(3-n);
   rating.setAttribute('aria-hidden','true');
   grid.append(b);
  }
  const pager=this.root.querySelector('.level-pagination'),next=pager.querySelector('[data-action=next-page]');
  pager.querySelector('.level-page-status span').textContent=(selection.index+1)+' / '+selection.pages;
  pager.querySelector('.level-page-status').setAttribute('aria-label','第'+(selection.index+1)+'页，共'+selection.pages+'页；第'+selection.start+'至'+selection.end+'关，共'+selection.total+'关');
  pager.querySelector('[data-action=previous-page]').disabled=selection.index===0;next.disabled=selection.index+1>=selection.pages;next.classList.toggle('shell-primary',!next.disabled);
  if(paging){const target=pager.querySelector('[data-action='+(this.page<previous?'previous-page':'next-page')+']');(target.disabled?pager.querySelector('button:not(:disabled)')||this.root.querySelector('[data-action=home]'):target).focus({preventScroll:true});}else{this.focusFirst();grid.querySelector('.is-current')?.scrollIntoView({block:'nearest'});}
 }
 pause(){if(!this.liveSession)return;if(this.running)this.resumePhase=this.phase;this.setPhase('paused');this.root.setAttribute('aria-label','暂停菜单');this.root.innerHTML=`<div class="pause-card world-panel"><p class="section-kicker">休息一下，水流会等你</p><h2>游戏暂停</h2><p class="pause-level"></p><div class="pause-buttons"><button class="mc-button shell-primary" data-action="resume">继续游戏</button><div class="shell-row"><button class="mc-button" data-action="retry">重来本关</button><button class="mc-button" data-action="levels">关卡选择</button></div><div class="shell-row"><button class="mc-button" data-action="settings">游戏设置</button><button class="mc-button" data-action="help">操作说明</button></div><button class="mc-button" data-action="home">返回主菜单</button></div></div>`;this.root.querySelector('.pause-level').textContent=this.title(this.level)+' · 本局 '+this.callbacks.runSteps()+' 步';this.focusFirst();}
 resume(){if(!this.liveSession)return;if(this.resumePhase==='creating'&&!this.canCreate()){this.callbacks.creativeLocked?.();return;}this.setPhase(this.resumePhase);}
 settings(){this.settingsFrom=this.phase==='paused'?'paused':'home';this.setPhase('settings');this.renderSettings();}
 renderSettings(){
  this.root.setAttribute('aria-label','游戏设置');this.root.innerHTML=`<div class="settings-card world-panel"><div class="screen-heading"><button class="mc-button" data-action="back-settings">← 返回</button><h2>游戏设置</h2></div><h3>画面表现</h3><div class="quality-options" role="radiogroup" aria-label="画面表现"><button class="mc-button" role="radio" data-action="quality" data-value="smooth">流畅</button><button class="mc-button" role="radio" data-action="quality" data-value="balanced">均衡</button><button class="mc-button" role="radio" data-action="quality" data-value="sharp">清晰</button></div><h3>音乐和声音</h3><button class="mc-button setting-toggle" role="switch" data-action="sound"><span>声音总开关</span><b></b></button><div class="volume-options"><label class="mc-volume"><input type="range" min="0" max="100" step="1" data-volume="music" aria-label="音乐音量"><span aria-hidden="true"></span></label><label class="mc-volume"><input type="range" min="0" max="100" step="1" data-volume="sound" aria-label="音效音量"><span aria-hidden="true"></span></label></div>${TESTING_FEATURES_ENABLED?'<h3>测试功能</h3><button class="mc-button setting-toggle" role="switch" data-action="test-unlock"><span>解锁全部关卡</span><b></b></button><button class="mc-button setting-toggle" role="switch" data-action="test-items"><span>全道具无限使用</span><b></b></button>':''}</div>`;
  const volumes=this.callbacks.volumes?.()||{music:1,sound:1};for(const input of this.root.querySelectorAll('[data-volume]')){input.value=Math.round(volumes[input.dataset.volume]*100);this.updateVolumeLabel(input);}
  for(const b of this.root.querySelectorAll('[data-action=quality]'))b.setAttribute('aria-checked',String(b.dataset.value===this.options.quality));
  for(const[key,value]of[['sound',this.callbacks.soundEnabled()],...(TESTING_FEATURES_ENABLED?[['test-unlock',!!this.options.unlockAll],['test-items',!!this.options.unlimitedItems]]:[])]){const b=this.root.querySelector('[data-action='+key+']');b.setAttribute('aria-checked',String(value));b.querySelector('b').textContent=value?'开启':'关闭';}
 }
 result({won,level,stars,seconds,outcome,reason,testing=false}){
  this.level=level;this.liveSession=false;this.resultWon=won;this.resultTesting=testing;this.resultSeconds=seconds;this.resultOutcome=outcome;this.setPhase('result');const $=id=>document.getElementById(id),next=level<0?null:this.progress.next(level),unlocked=outcome?.unlocked;
  $('completion').dataset.state=won?'won':'failed';$('completion-title').textContent=won?(stars===3?'三星通关！':'通关成功！'):reason==='zombie'?'史蒂夫遇袭！':reason==='poison'?'史蒂夫中毒身亡':'史蒂夫被岩浆烧死了';$('completion-message').textContent=won?(level<0?'试运行完成，正式进度保持不变。':'史蒂夫洗上澡了！这段清泉旅程已经记下。'):reason==='zombie'?'僵尸碰到史蒂夫，本局结束。用岩浆、TNT或高处坠落消灭它。':'危险液体碰到史蒂夫，他立即变红、躺倒并死亡。筑墙、改变水路或用清水冷却岩浆，再试一次。';this.updateRating(stars);if(testing){$('completion-title').textContent=won?'测试完成':'测试结束';$('completion-message').textContent='测试游玩，正式成绩保持不变。';}this.callbacks.resultStats();
  $('next-level').hidden=!won||next===null||!this.unlocked(next);$('win-continue').hidden=!won;$('unlock-panel').hidden=!won||level<0||testing;
  if(won&&level>=0){$('unlock-title').textContent=unlocked!==null&&unlocked!==undefined?'新关卡已解锁':next===null?'旅程完成':'下一站已开放';$('unlock-name').textContent=next===null?'所有关卡已开放，回去挑战更多三星吧！':this.title(next);$('unlock-preview').hidden=next===null;if(next!==null)$('unlock-preview').src=this.thumbnail(next);$('unlock-panel').classList.toggle('new-unlock',unlocked!==null&&unlocked!==undefined);}
  $('next-level').textContent='下一关 →';$('completion-time').textContent=(won?'通关用时 ':'本次用时 ')+formatRunTime(seconds);const target=!$('next-level').hidden?$('next-level'):$('win-retry');target.focus({preventScroll:true});
 }
 updateRating(stars){const n=Math.max(0,Math.min(3,stars));document.getElementById('completion-stars').replaceChildren(...Array.from({length:3},(_,i)=>{const s=document.createElement('span');s.textContent='★';s.className=i<n?'earned':'';return s;}));document.getElementById('completion-score').textContent=n+' / 3 星';if(this.phase==='result'&&this.resultWon)document.getElementById('completion-title').textContent=this.resultTesting?'测试完成':n===3?'三星通关！':'通关成功！';}
 observe(){if(!this.resultWon)return;this.liveSession=true;this.resumePhase='observing';this.setPhase('observing');}
 next(){const id=this.progress.next(this.level);if(id!==null)this.start(id);}
 escape(){if(this.running)this.pause();else if(this.phase==='paused')this.resume();else if(this.phase==='settings')this.settingsFrom==='paused'?this.pause():this.home();else if(['modes','levels','creations','result'].includes(this.phase))this.home();}
 focusFirst(){this.root.scrollTop=0;this.root.querySelector('button:not(:disabled)')?.focus({preventScroll:true});}
}
