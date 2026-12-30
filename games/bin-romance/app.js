(function () {
  'use strict';
  const D=window.BinRomanceData,M=window.BinRomanceModel,H=window.BinRomanceHearts;
  const KEY='bin-romance:save:v1', app=document.querySelector('#app'),overlay=document.querySelector('#overlay-root');
  const AUTHOR_MID='3706971379206933';
  const AUTHOR_URL='https://space.bilibili.com/'+AUTHOR_MID;
  let authorNavigation=false,authorPending=false;
  async function prepareAuthorNavigation(){
    const sdk=window.toy;
    if(typeof sdk?.navigate!=='function'||typeof sdk.isSupport!=='function')return;
    try{authorNavigation=await sdk.isSupport('navigate')===true;}catch{authorNavigation=false;}
  }
  const icons={home:'<path d="M3 10l9-7 9 7v10H6V10M9 20v-7h6v7"/>',menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',close:'<path d="M6 6l12 12M18 6L6 18"/>',people:'<circle cx="12" cy="8" r="3.5"/><path d="M5 21v-2a7 7 0 0114 0v2"/>',back:'<path d="M14 5l-7 7 7 7"/>',settings:'<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2"/>'};
  icons.cards='<rect x="7" y="3" width="13" height="17" rx="2"/><path d="M4 7H3v14h13v-1M10 9c0-3 4-3 4 0 0-3 4-3 4 0 0 2-4 5-4 5s-4-3-4-5z"/>';
  icons.heart='<path d="M20.8 4.6a5.5 5.5 0 00-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 00-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 000-7.8z"/>';
  icons.lock='<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 018 0v3M12 14v3"/>';
  const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const svg=name=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+icons[name]+'</svg>';
  let state,view='home',modal=null,autoTimer=null,toastTimer=null,profilePerson='zeus',storageWarning=false;
  const ORIENTATION_KEY='bin-romance:landscape-advice:session:v1';
  let orientationAcknowledged=false;
  try{orientationAcknowledged=sessionStorage.getItem(ORIENTATION_KEY)==='ack';}catch{}
  const isPortrait=()=>window.innerHeight>window.innerWidth&&window.innerWidth<=760;
  const failed=new Set(),backgroundChecks=new Set();
  try{const raw=localStorage.getItem(KEY);if(raw)state=M.restore(JSON.parse(raw));}catch{}
  if(!state)state=M.create();else if(state.started&&!state.finished)view='play';
  const audio=window.BinRomanceAudio?.create();
  audio?.apply(state.settings);
  let soundBeat=null;
  function syncSound(){
    if(!audio)return;
    const current=view==='play'?shot():null;
    audio.apply(state.settings);
    audio.sync({view,scene:current?.scene,node:state.node,ending:state.finished?state.ending:null,sequence:M.current(state).beats[state.index]?.sequence});
    const key=view==='play'&&!state.finished?M.beatKey(state):null;
    if(key&&key!==soundBeat){
      const beat=M.beat(state),sequence=M.current(state).beats[state.index]?.sequence||'';
      if(beat?.type==='phone')audio.sound('message');
      if(beat?.type==='comic'&&/photo|camera/.test(sequence)&&(!beat.comicStep||beat.comicStep===1))audio.sound('camera');
    }
    soundBeat=key;
  }
  function save(){try{localStorage.setItem(KEY,JSON.stringify(state));}catch{if(!storageWarning){storageWarning=true;toast('当前设备无法保存进度，请先保持页面打开。');}}}
  function toast(text){const t=document.querySelector('#toast');t.textContent=text;t.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove('show'),3200);}
  function personImage(id,classes='',extra='',expression){
    let src=D.people[id].image;
    if(classes.includes('avatar'))src=expression?.avatar||D.people[id].avatar||'assets/avatars/'+id.toLowerCase()+'.webp';
    else if(expression)src=expression.portrait;
    else if(id==='zeus'&&(view==='home'||['reply-invite','seat-zeus','after-photo','invitations'].includes(state.node)))src='assets/portraits/zeus-smile.webp';
    return `<img class="${classes}" src="${src}" alt="${escape(D.people[id].name)}" ${extra}>`;
  }
  function buttonIcon(cmd,name,label){return `<button class="icon-btn" data-cmd="${cmd}" aria-label="${label}" title="${label}">${svg(name)}</button>`;}
  function background(scene){
    const asset=D.backgrounds[scene],theme=D.sceneThemes?.[scene]||'';
    return `<div class="background ${theme?'scene-theme theme-'+theme:''}" data-scene="${scene}" ${asset?`style="background-image:url('${asset}')"`:''}></div><div class="vignette"></div>`;
  }
  function shot(){
    const n=M.current(state),b=M.beat(state);
    const alternate=b?.shots?.find(shot=>M.visible(shot,state.flags));
    const scene=alternate?.scene||b?.scene||n.scene;
    const speaker=b?.type==='say'&&b.who&&D.people[b.who]?b.who:null;
    let cast=b?.cast||n.cast||[];
    if(speaker)cast=[speaker];
    else if(b?.type==='phone'||b?.type==='comic'||(b?.type==='say'&&b.who))cast=[];
    return {scene,time:alternate?.time||b?.time||n.time,location:alternate?.location||b?.location||n.location||'冠军庆功夜',camera:b?.camera||n.camera||'conversation',foreground:b?.foreground===false?null:b?.foreground||n.foreground,speaker,cast,variants:{...(n.variants||{}),...(b?.variants||{})},milestone:b?.milestone};
  }
  function expressionFor(beat,id){const variant=D.expressions?.[id];if(!variant)return null;const cues={bin:/我的问题|我嘴快|说轻了|还没想好/,zeus:/勉强|不许|别想多|烦不烦|谁要|不算|嘴硬|鼓/,showmaker:/我没录|没了。走吧|认真|先不答|没观众/,keria:/错过|累。|都行|下次看|导航|我不查|不开心/,chovy:/好。|嗯。|笑|考虑过|慢一点/};return variant.portrait===beat?.expression||cues[id]?.test(beat?.text||'')?variant:null;}
  function topbar(play){
    const n=M.current(state),chapter=D.chapters.find(c=>c.id===n.chapter);
    const collected=state.meta.endings?.length||0;
    const collection=`<button class="icon-btn ending-entry" data-cmd="endings" aria-label="结局图鉴" title="结局图鉴 · 已收集 ${collected}/${Object.keys(D.endings).length}">${svg('cards')}<span class="collection-count" aria-hidden="true">${collected}</span></button>`;
    const hearts=`<button class="icon-btn heart-entry" data-cmd="hearts" aria-label="心动剧情" title="心动剧情 · 已收藏 ${state.meta.hearts?.length||0}/${Object.keys(D.heartEvents||{}).length}">${svg('heart')}<span class="collection-count" aria-hidden="true">${state.meta.hearts?.length||0}</span></button>`;
    return `<header class="topbar"><div class="brand"><i>B</i><span>${play?'冠军庆功夜':'一场冠军之后的心动'}</span></div>${play?`<div class="chapter-caption">${escape(chapter?.subtitle||'序章')}<strong>${escape(n.title)}</strong></div>`:''}<div class="header-actions">${hearts}${collection}${play?buttonIcon('home','home','返回首页'):buttonIcon('settings','settings','设置')}${buttonIcon('profiles','people','人物')}${buttonIcon('chapters','menu','章节与选择')}</div></header>`;
  }
  function renderHome(){
    const canContinue=state.started&&!state.finished;
    return `<section class="shell home-screen">${background('banquet')}${topbar(false)}<div class="home-cast" aria-hidden="true">${['zeus','showmaker','keria','chovy'].map(id=>personImage(id,'hero-person')).join('')}</div><div class="home-copy"><div class="edition">三天两夜 · 互动剧情</div><h1>完蛋！<span class="title-small">夺冠后被</span><span class="title-accent">LCK大小姐包围了</span></h1><p class="tagline">最后一场 BO5 赢了，<br>最后一道选择题才刚开始。</p><div class="hero-actions"><button class="primary" data-cmd="${canContinue?'continue':'start'}">${canContinue?'继续这场心动':'开启庆功夜'}<span>→</span></button>${canContinue?'<button class="secondary" data-cmd="new">重新开始</button>':'<button class="secondary" data-cmd="profiles">认识她们</button>'}</div></div><footer class="home-footer"><nav class="home-links"><button data-cmd="chapters">章节树</button><button data-cmd="gallery">漫画回忆</button><button data-cmd="about">关于故事</button><button data-cmd="settings">设置</button></nav><div class="disclaimer">平行世界电竞喜剧 · 含 AI 生成内容<br>人物关系、对白与行程均为虚构</div></footer></section>`;
  }
  function renderStage(){
    const n=M.current(state),b=M.beat(state),choice=M.atChoice(state),s=shot();
    let result=`<div class="scene-stage camera-${s.camera}" data-scene="${s.scene}" data-active-speaker="${s.speaker||''}"><div class="scene-stamp">${escape(s.time)} / ${escape(s.location)}</div>`;
    if(s.milestone)result+='<div class="honor-plaque"><span>S16 · 冠军之夜</span><strong>BLG <b>3 : 1</b> GEN</strong><p>让一追三 · 一穿四 · 新王加冕</p><i>召唤师杯，终于来到我们手中。</i></div>';
    if(s.scene==='photo')result+='<div class="photo-banner" aria-hidden="true"><span>S16 WORLD CHAMPIONS</span><strong>BLG</strong></div>';
    result+=`<div class="scene-characters" data-count="${s.cast.length}">${s.cast.filter(id=>D.people[id]).map(id=>s.variants[id]==='camera'?`<img class="scene-person active" data-person="${id}" src="assets/portraits/keria-camera.webp" alt="小K拿着相机">`:personImage(id,'scene-person active',`data-person="${id}"`,expressionFor(b,id))).join('')}</div>`;
    if(s.foreground&&D.foregrounds[s.foreground])result+=`<img class="scene-foreground" src="${D.foregrounds[s.foreground]}" alt="宴会餐桌前景" aria-hidden="true">`;
    if(b?.type==='phone'){
      const p=D.people[b.who];
      result+=`<div class="choice-dimmer"></div><div class="phone-card"><div class="phone-status"><span>${n.time}</span><span>新的消息 · 01</span></div><div class="phone-person">${personImage(b.who,'avatar')}<div>${p.name}<small>${p.label}</small></div></div><div class="message-bubble">${escape(b.text)}</div><div class="phone-notice">有些邀请，需要认真回答</div></div>`;
    }
    if(b?.type==='comic')result+=`<div class="comic-view"><img src="${D.comics[b.panel]}" alt="${escape(b.text)}"><div class="comic-counter">${escape(D.comicTitles?.[b.panel]||'漫画片段')}${b.comicLength?` · ${b.comicStep} / ${b.comicLength}`:''}</div></div>`;
    if(b?.heartId&&b.type!=='comic'){
      const heart=D.heartEvents[b.heartId];
      result+=`<div class="comic-view heart-held-cg"><img src="${D.comics[heart.cover]}" alt="${escape(heart.title)}专属画面"></div>`;
    }
    if(b?.heartId)result+=H.cue(D,state,b);
    if(choice){const options=n.choices.filter(o=>M.visible(o,state.flags));result+=`<div class="choice-dimmer"></div><div class="choice-panel ${options.length>=6?'choice-panel-dense':''}"><div class="choice-label">这一次，你想怎么回答</div>${options.map((o,i)=>`<button class="choice-button" data-cmd="choose" data-node="${n.id}" data-choice="${o.id}"><span class="choice-letter">${String.fromCharCode(65+i)}</span>${o.person?personImage(o.person,'avatar'):''}<span class="choice-copy">${escape(o.label)}${o.detail?`<small>${escape(o.detail)}</small>`:''}</span><span class="choice-arrow">›</span></button>`).join('')}</div>`;}
    return result+'</div>';
  }
  function renderDialogue(){
    const n=M.current(state),b=M.beat(state),choice=M.atChoice(state),person=b?.type==='say'&&b.who&&D.people[b.who];
    const speaker=choice?'你的选择':b?.type==='phone'?'手机消息':b?.type==='comic'?'此刻':person?.name||b?.who||'此刻';
    const sub=choice?'YOUR CHOICE':(b?.type==='comic'||b?.presentation==='illustrated')?'漫画分镜':b?.type==='phone'?'NEW MESSAGE':person?.label||(b?.who==='Knight'?'队友':'CHAMPIONSHIP NIGHT');
    const text=choice?(n.id==='seat'?'四道视线，落到同一张空椅子上。':n.title):b?.type==='phone'?'你低头看向手机。屏幕上的话，等着你的回应。':b?.text||'';
    return `<section class="dialogue-wrap"><div class="dialogue-box ${person?'has-speaker':''}" data-speaker="${person?b.who:''}" style="--speaker:${person?.color||'#f3d2a0'}"><div class="speaker-line">${person?`<div class="speaker-headshot">${personImage(b.who,'avatar',`data-speaker-portrait="${b.who}"`,expressionFor(b,b.who))}</div>`:''}<div class="speaker">${escape(speaker)}<small>${escape(sub)}</small></div>${H.pill(D,state)}</div><p class="dialogue-text ${!b?.who||b?.type==='comic'?'narration':''}">${escape(text)}</p>${!choice?'<button class="next-button" data-cmd="next">点击继续 <b>›</b></button>':''}</div><nav class="story-controls"><div class="control-group"><button data-cmd="history">回看</button><button data-cmd="auto" class="${state.settings.auto?'active':''}" aria-pressed="${Boolean(state.settings.auto)}">${state.settings.auto?'自动中':'自动'}</button><button data-cmd="skip">跳过已读</button><button data-cmd="gallery">回忆</button></div><span class="saved">${storageWarning?'暂未保存':'进度已保存'}</span></nav></section>`;
  }
  function renderFinish(){
    const ending=D.endings?.[state.ending];
    const perfectName=D.people[ending?.perfectRoute]?.name;
    const unlocked=state.meta.endings||[];
    const pending=Object.values(D.endings).filter(entry=>entry.perfectRoute&&!unlocked.includes(entry.id)).length;
    const replayMessage=pending?`还有 ${pending} 条路线的高甜完美结局等你解锁！`:'高甜完美结局已全部解锁，开启二周目重温喜欢的路线吧。';
    const message=perfectName?`已解锁${perfectName}线的完美结局`:replayMessage;
    const canReplay=state.checkpoints.some(checkpoint=>checkpoint.node==='Q_C30');
    const restart=canReplay?'<button class="primary" data-cmd="replay-route">二周目 · 从早餐重选</button>':perfectName?'':'<button class="primary" data-cmd="start">开启二周目</button>';
    const replay=sequenceAvailable(ending?.comicSequence)?sequenceButton(ending.comicSequence,'secondary','重看结局漫画'):'';
    const card=ending?.card?`<button class="ending-award" data-cmd="ending-card" data-ending="${ending.id}" aria-label="查看${escape(ending.title)}结局卡"><img src="${ending.card}" alt="${escape(ending.title)}结局卡"></button>`:'';
    return `<div class="chapter-finish ${card?'finish-with-card':''}"><div class="finish-overview">${card}<div class="finish-story"><h2>${escape(ending?.title||M.current(state).title)}</h2><p>${escape(ending?.description||'庆功夜的故事到这里告一段落。')}</p><p class="finish-message">${escape(message)}</p></div></div><div class="finish-count"><span><strong>${unlocked.length}</strong> / ${Object.keys(D.endings).length} 张结局卡已收集</span></div><div class="finish-actions">${restart}<button class="${perfectName?'primary':'secondary'}" data-cmd="chapters">查看章节与结局</button>${replay}<button class="secondary" data-cmd="home">返回首页</button></div><div class="finish-follow"><p>感谢游玩！喜欢的话，欢迎关注作者。</p><a class="secondary author-link" href="${AUTHOR_URL}" target="_blank" rel="noopener noreferrer" data-author-link>前往作者主页关注</a></div></div>`;
  }
  function render(){
    clearTimeout(autoTimer);document.body.classList.toggle('reduced',state.settings.reduced);
    if(view==='home')app.innerHTML=renderHome();
    else app.innerHTML=`<section class="shell play-screen ${M.atChoice(state)?'is-choice':''} ${M.beat(state)?.type==='comic'||M.beat(state)?.heartId?'has-comic':''}">${background(shot().scene)}${topbar(true)}${state.finished?renderFinish():renderStage()+renderDialogue()}</section>`;
    syncDialogueSpace();attachImageErrors();watchBackground(view==='home'?'banquet':shot().scene);renderAssetAlert();scheduleAuto();syncSound();
  }
  let dialogueObserver=null;
  function syncDialogueSpace(){
    dialogueObserver?.disconnect();const wrap=app.querySelector('.dialogue-wrap'),shell=app.querySelector('.play-screen');if(!wrap||!shell)return;
    const stage=shell.querySelector('.scene-stage');
    const table=stage?.querySelector('.scene-foreground');
    const people=stage?.querySelectorAll('.scene-person')||[];
    const update=()=>{
      shell.style.setProperty('--dialogue-space',Math.ceil(wrap.getBoundingClientRect().height)+'px');
      if(!table||!stage.classList.contains('camera-seated'))return;
      const bounds=stage.getBoundingClientRect();
      const ratio=table.naturalWidth?table.naturalHeight/table.naturalWidth:941/1672;
      // Keep the table's far edge near the lower quarter of the scene.
      const offset=Math.min(0,bounds.height*.24-bounds.width*ratio*.34);
      stage.style.setProperty('--table-offset',offset+'px');
      const tableEdge=bounds.height-offset-bounds.width*ratio*.34;
      for(const image of people){
        const box=image.getBoundingClientRect();
        const naturalWidth=image.naturalWidth||900,naturalHeight=image.naturalHeight||1200;
        const scale=Math.min(box.width/naturalWidth,box.height/naturalHeight);
        const height=naturalHeight*scale;
        const top=Math.max(bounds.height*.03,tableEdge-height*.70);
        image.style.setProperty('--seated-bottom',(bounds.height-top-height)+'px');
      }
    };
    update();table?.addEventListener('load',update,{once:true});
    for(const image of people)image.addEventListener('load',update,{once:true});
    if(window.ResizeObserver){
      dialogueObserver=new ResizeObserver(update);dialogueObserver.observe(wrap);
      if(stage)dialogueObserver.observe(stage);
    }
  }
  function watchBackground(scene){const src=D.backgrounds[scene];if(!src||backgroundChecks.has(src))return;backgroundChecks.add(src);const img=new Image();img.onload=()=>{failed.delete(src);renderAssetAlert();};img.onerror=()=>{failed.add(src);renderAssetAlert();};img.src=src;}
  function attachImageErrors(){for(const img of document.querySelectorAll('#app img,#overlay-root img'))img.addEventListener('error',()=>{failed.add(img.getAttribute('src'));renderAssetAlert();},{once:true});}
  function renderAssetAlert(){document.querySelector('.asset-alert')?.remove();if(failed.size)app.querySelector('.shell')?.insertAdjacentHTML('beforeend','<div class="asset-alert">有画面暂未载入<button data-cmd="retry">重新加载</button></div>');}
  function next(automatic=false){if(view!=='play'||modal||state.finished||M.atChoice(state))return;const heartsBefore=state.meta.hearts?.length||0;if(M.advance(state)){if(state.finished){const cue=/_HE$/.test(state.ending||'')?'perfect':'unlock';audio?.sound(cue);audio?.haptic(cue);}else if((state.meta.hearts?.length||0)>heartsBefore){audio?.sound('unlock');audio?.haptic('unlock');}save();render();if(!state.finished&&!automatic)audio?.sound('next');}}
  function startFresh(){state=M.create(state);audio?.apply(state.settings);M.start(state);view='play';save();closeModal(false);render();}
  function openAuthor(event,link){
    save();
    if(!authorNavigation)return;
    event.preventDefault();
    if(authorPending)return;
    authorPending=true;link.setAttribute('aria-busy','true');
    let navigation;
    try{navigation=window.toy.navigate({type:'space',id:AUTHOR_MID});}
    catch(error){navigation=Promise.reject(error);}
    Promise.resolve(navigation).catch(()=>{
      authorNavigation=false;
      toast('主页暂时未打开，请再点一次重试。');
    }).finally(()=>{authorPending=false;link.removeAttribute('aria-busy');});
  }
  function scheduleAuto(){if(view!=='play'||modal||!state.settings.auto||state.finished||M.atChoice(state)||document.hidden)return;const b=M.beat(state);autoTimer=setTimeout(()=>next(true),Math.max(2600,(b?.text.length||20)*140));}
  function openModal(type,data){clearTimeout(autoTimer);modal={type,data};renderModal();}
  function closeModal(redraw=true){if(modal?.type==='orientation'){orientationAcknowledged=true;try{sessionStorage.setItem(ORIENTATION_KEY,'ack');}catch{}}modal=null;overlay.innerHTML='';if(redraw)render();}
  function sequenceAvailable(id){return Boolean(D.comicSequences?.[id]?.frames.every(frame=>state.meta.comics.includes(frame.panel)));}
  function sequenceButton(id,style,text){return `<button class="${style}" data-cmd="comic-sequence" data-sequence="${id}">${text}</button>`;}
  function gallery(){
    const sequences=Object.values(D.comicSequences||{});
    const groupedPanels=new Set(sequences.flatMap(sequence=>sequence.frames.map(frame=>frame.panel)));
    const locked='<div class="gallery-card locked"><b>◇</b><span>尚未遇见</span></div>';
    const singles=D.comics.map((src,i)=>groupedPanels.has(i)?'':state.meta.comics.includes(i)?`<button class="gallery-card" data-cmd="gallery-image" data-panel="${i}"><img src="${src}" alt="漫画回忆 ${i+1}"><span>${escape(D.comicTitles?.[i]||'漫画片段')}</span></button>`:locked);
    const groups=sequences.map(sequence=>sequenceAvailable(sequence.id)?sequenceButton(sequence.id,'gallery-card',`<img src="${D.comics[sequence.frames[0].panel]}" alt=""><span>${escape(sequence.title)} · ${sequence.frames.length} 格</span>`):locked);
    return {title:'漫画回忆',body:`<div class="gallery-grid">${singles.join('')}${groups.join('')}</div>`};
  }
  function audioSettingsMarkup(){
    const prefs=window.BinRomanceAudio?.settings(state.settings)||{};
    const toggle=(key,label,description)=>`<div class="setting-row"><div>${label}<small>${description}</small></div><button class="toggle ${prefs[key]?'on':''}" data-cmd="audio-toggle" data-setting="${key}" aria-label="${label}" aria-pressed="${Boolean(prefs[key])}"></button></div>`;
    const slider=(key,label)=>`<div class="audio-volume-row"><label for="${key}">${label}</label><input id="${key}" type="range" min="0" max="100" value="${prefs[key]}" data-audio-volume="${key}" aria-label="${label}"><output data-volume-for="${key}">${prefs[key]}%</output></div>`;
    return toggle('music','背景音乐','随场景和结局切换，轻触后开始播放。')+slider('musicVolume','音乐音量')+toggle('sound','交互音效','按钮、翻页、消息和结局解锁的轻声提示。')+slider('soundVolume','音效音量')+toggle('haptics','轻微震动','仅在选择确认和结局解锁时触发；设备支持时生效。');
  }
  function audioCreditsMarkup(){
    const list=[['冠军庆功','Cipher','USUAN1100844'],['轻松同行','Carefree','USUAN1400037'],['甜蜜时刻','Heartwarming','USUAN1100207'],['安静谈心','At Rest','USUAN1100748']];
    return `<div class="about-copy"><p>背景音乐：Kevin MacLeod (incompetech.com)</p><p>${list.map(([label,title,isrc])=>`${label}：<a href="https://incompetech.com/music/royalty-free/index.html?Search=Search&amp;isrc=${isrc}" target="_blank" rel="noopener noreferrer">${title}</a>`).join('<br>')}</p><p>Licensed under Creative Commons: By Attribution 4.0 License<br><a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0 · 许可条款</a></p><p>已转码，Cipher 使用 00:16—01:20 片段；游戏中调整了音量、淡入淡出与循环。</p><p>界面音效由游戏实时合成。</p></div><div class="confirm-actions"><button class="secondary" data-cmd="settings">返回设置</button></div>`;
  }
  function modalContent(type,data){
    if(type==='hearts')return H.collection(D,state,data);
    if(type==='heart-replay')return H.replay(D,state,data);
    if(type==='orientation')return {title:'建议横屏游玩',body:'<div class="orientation-advice"><div class="rotate-device" aria-hidden="true"><span></span></div><p>横屏时，场景、人物同框和漫画分镜看得更完整。</p><button class="primary" data-cmd="orientation-continue">继续竖屏游玩</button></div>'};
    if(type==='endings'){
      const unlocked=state.meta.endings||[];
      const routes={z:'宙妹线',s:'秀妹线',k:'小K线',c:'超威线'};
      const kinds={perfect:'完美结局',friend:'友情结局',missed:'遗憾结局',special:'特别结局'};
      const cards=Object.values(D.endings).map(ending=>{
        const route=routes[ending.route]||'公共结局';
        if(!unlocked.includes(ending.id))return `<div class="ending-card-locked" aria-label="${route}未收集结局卡"><div class="ending-card-back">${svg('lock')}<span>未收集</span></div><span class="ending-card-label">${route}</span></div>`;
        return `<button class="ending-card-tile" data-cmd="ending-card" data-ending="${ending.id}" aria-label="查看${escape(ending.title)}结局卡"><img src="${ending.card}" alt="${escape(ending.title)}结局卡" loading="lazy"><span class="ending-card-label">${route} · ${kinds[ending.cardKind]}</span></button>`;
      }).join('');
      return {title:'结局图鉴',body:`<p class="modal-lead">已解锁 ${unlocked.length} / ${Object.keys(D.endings).length} 张结局卡</p><div class="ending-card-grid">${cards}</div>`};
    }
    if(type==='ending-card'){
      const ending=D.endings[data];
      const replay=sequenceAvailable(ending.comicSequence)?sequenceButton(ending.comicSequence,'secondary','重看结局漫画'):'';
      return {title:ending.title,body:`<div class="ending-card-detail"><img class="ending-card-full" src="${ending.card}" alt="${escape(ending.title)}结局卡"><p>${escape(ending.description)}</p></div><div class="confirm-actions">${replay}<button class="secondary" data-cmd="endings">返回结局图鉴</button></div>`};
    }
    if(type==='profiles'){
      const id=profilePerson,p=D.people[id],mem=M.summary(state).filter(x=>x.person===id);
      return {title:'人物 · 冠军庆功夜',body:`<nav class="person-tabs">${Object.entries(D.people).map(([key,x])=>`<button class="person-tab ${key===id?'active':''}" data-cmd="person" data-person="${key}">${x.name}</button>`).join('')}</nav><div class="profile">${personImage(id,'profile-portrait')}<div><h3>${p.name}</h3><div class="subname">${p.label}</div><p class="profile-tag">${p.tag}</p><p class="profile-desc">${p.description}</p></div></div><div class="memory-lines">${mem.length?mem.map(x=>'· '+escape(x.text)).join('<br>'):id==='bin'?'你已经作出 '+state.decisions.length+' 次选择。这一场故事，由你回应。':id==='Knight'?'你们并肩拿下了这座世界冠军奖杯。':'还没有留下属于你们的选择记录。'}</div>`};
    }
    if(type==='chapters')return {title:'章节与选择',body:`<p class="modal-lead">回看只读对白；重选会回到这个决定之前，之后的选择将重新展开。已看过的漫画回忆仍会保留。</p><div class="chapter-grid">${D.chapters.map(c=>`<div class="chapter-tile"><small>${c.subtitle}</small><strong>${c.title}</strong><span>${(c.routeNodes||[c.node]).some(node=>state.meta.nodes.includes(node))?'已走进这一章':'继续故事解锁'}</span></div>`).join('')}</div><div class="rewind-list">${state.checkpoints.length?state.checkpoints.map(c=>{const d=state.decisions.find(x=>x.node===c.node);return `<button class="rewind-row" data-cmd="rewind" data-node="${c.node}"><div>${D.nodes[c.node].title}${d?'<small style="display:block;color:#8ca8bb;margin-top:5px">'+escape(d.label)+'</small>':''}</div><span>从这里重选 ›</span></button>`;}).join(''):'<p class="modal-lead">遇到第一个选择后，这里会记住你的分岔点。</p>'}</div><div class="confirm-actions"><button class="secondary" data-cmd="endings">结局图鉴 ${state.meta.endings?.length||0} / ${Object.keys(D.endings).length}</button></div>`};
    if(type==='history')return {title:'已经说过的话',body:state.log.length?state.log.map(x=>`<div class="history-item"><strong>${escape(D.people[x.who]?.name||x.who||'此刻')}</strong><p>${escape(x.text)}</p></div>`).join(''):'<p class="modal-lead">故事开始后，这里会留住你听过的对白。</p>'};
    if(type==='gallery')return gallery();
    if(type==='comic-sequence'){
      const sequence=D.comicSequences[data];
      return {title:sequence.title,body:`<div class="comic-replay">${sequence.frames.map((frame,index)=>`<figure><button data-cmd="comic-zoom" data-sequence="${sequence.id}" data-panel="${frame.panel}" aria-label="放大第${index+1}格"><img src="${D.comics[frame.panel]}" alt=""></button><figcaption>${escape(frame.text)}</figcaption></figure>`).join('')}</div>`};
    }
    if(type==='comic-zoom'){
      const sequence=D.comicSequences[data.id];
      const frame=sequence.frames.find(frame=>frame.panel===data.panel);
      return {title:sequence.title,body:`<img class="gallery-full" src="${D.comics[frame.panel]}" alt="${escape(frame.text)}"><div class="confirm-actions">${sequenceButton(sequence.id,'secondary','返回整段漫画')}</div>`};
    }
    if(type==='gallery-image')return {title:'那个瞬间',body:`<img class="gallery-full" src="${D.comics[data]}" alt="已解锁的漫画回忆"><div class="confirm-actions"><button class="secondary" data-cmd="gallery">回到回忆</button></div>`};
    if(type==='settings')return {title:'按你的节奏',body:`${audioSettingsMarkup()}<div class="setting-row"><div>减少动态<small>关闭转场与轻微动效，保留所有剧情。</small></div><button class="toggle ${state.settings.reduced?'on':''}" data-cmd="reduce" aria-label="减少动态" aria-pressed="${state.settings.reduced}"></button></div><div class="setting-row"><div>本机自动存档<small>每次推进和选择都会保存。关闭页面后可继续。</small></div><span style="color:var(--gold);font-size:12px">已开启</span></div><p class="modal-lead" style="margin-top:20px">声音和震动设置会随存档保留。切到后台时声音与自动阅读都会暂停。空格或方向右键继续；Esc 关闭面板。</p><button class="secondary" data-cmd="music-credits">音乐署名</button>`};
    if(type==='music-credits')return {title:'音乐与音效',body:audioCreditsMarkup()};
    if(type==='new')return {title:'开始新的庆功夜',body:'<p class="about-copy">将从序章重新开始当前故事。已经解锁的漫画回忆会保留。</p><div class="confirm-actions"><button class="secondary" data-cmd="close">继续当前故事</button><button class="primary" data-cmd="confirm-new">重新开始</button></div>'};
    return {title:'关于这场心动',body:'<div class="about-copy"><p>你扮演男性 Bin，在夺冠后的庆功夜，回应四份认真的邀请。选择一位同行对象，度过三天两夜。</p><p>这是平行世界电竞喜剧，含 AI 生成内容。人物关系、对白、性格与行程均属虚构。</p></div>'};
  }
  function renderModal(){if(!modal)return;const c=modalContent(modal.type,modal.data);overlay.innerHTML=`<div class="modal-backdrop"><section class="modal ${modal.type==='hearts'?'heart-modal':''}" role="dialog" aria-modal="true" aria-label="${c.title}"><header class="modal-header"><h2>${c.title}</h2>${buttonIcon('close','close','关闭')}</header><div class="modal-body">${c.body}</div></section></div>`;if(modal.type==='profiles')overlay.querySelector('.memory-lines')?.insertAdjacentHTML('beforebegin',H.profile(D,state,profilePerson));attachImageErrors();overlay.querySelector('.modal-header button')?.focus({preventScroll:true});if(modal.type==='history')requestAnimationFrame(()=>{const e=overlay.querySelector('.modal-body');if(e)e.scrollTop=e.scrollHeight;});}
  function skipRead(){
    if(M.atChoice(state)||state.finished){toast('选择要由你亲自回答。');return;}
    let count=0;
    while(count<300&&!M.atChoice(state)&&!state.finished){
      const before=M.copy(state);if(!M.advance(state))break;
      if(!M.atChoice(state)&&!state.finished&&!before.meta.seen.includes(M.beatKey(state))){state=before;break;}
      count++;
    }
    save();render();toast(count?'已来到下一处未读剧情或选择。':'这里还没有读过，慢慢看吧。');
  }
  function handleCommand(target){
    const cmd=target.dataset.cmd;
    if(!['next','choose'].includes(cmd))audio?.sound(cmd==='close'?'close':'click');
    if(cmd==='hearts'){openModal('hearts',target.dataset.route);return;}
    if(cmd==='heart-replay'){if(state.meta.hearts?.includes(target.dataset.heart))openModal('heart-replay',target.dataset.heart);return;}
    if(cmd==='next')return next();
    if(cmd==='start')return startFresh();
    if(cmd==='confirm-new')return startFresh();
    if(cmd==='new')return openModal('new');
    if(cmd==='continue'){view='play';render();return;}
    if(cmd==='home'){view='home';state.settings.auto=false;save();closeModal(false);render();return;}
    if(cmd==='choose'){
      const before={...state.flags};
      if(M.choose(state,target.dataset.node,target.dataset.choice)){
        audio?.sound('choose');audio?.haptic('choose');state.settings.auto=false;save();render();
        if(!state.settings.reduced)app.querySelector('.shell')?.classList.add('choice-accepted');
        const people={z:'宙妹',s:'秀妹',k:'小K',c:'超妹'};
        const feedback=Object.entries(people).flatMap(([key,name])=>{const increase=(state.flags[key+'_affection']||0)-(before[key+'_affection']||0);return increase>0?[name+'好感 +'+increase]:[];});
        if(feedback.length)toast(feedback.join(' · '));
      }return;
    }
    if(cmd==='replay-route'){
      if(M.rewind(state,'Q_C30')){view='play';state.settings.auto=false;closeModal(false);save();render();toast('已回到早餐邀约。结局卡和漫画收藏都保留。');}
      return;
    }
    if(cmd==='close'){closeModal();return;}
    if(cmd==='orientation-continue'){closeModal();return;}
    if(cmd==='rewind'){if(M.rewind(state,target.dataset.node)){view='play';state.settings.auto=false;save();closeModal(false);render();toast('已回到这次选择之前。');}return;}
    if(cmd==='person'){profilePerson=target.dataset.person;renderModal();return;}
    if(cmd==='audio-toggle'){
      const key=target.dataset.setting;if(!['music','sound','haptics'].includes(key))return;
      state.settings[key]=!state.settings[key];audio?.apply(state.settings);audio?.wake();
      if(key==='sound'&&state.settings.sound)audio?.sound('choose');
      if(key==='haptics'&&state.settings.haptics)audio?.haptic('choose');
      save();renderModal();return;
    }
    if(cmd==='reduce'){state.settings.reduced=!state.settings.reduced;save();document.body.classList.toggle('reduced',state.settings.reduced);renderModal();return;}
    if(cmd==='auto'){state.settings.auto=!state.settings.auto;save();render();return;}
    if(cmd==='skip')return skipRead();
    if(cmd==='retry'){const paths=[...failed];failed.clear();for(const src of paths){const img=new Image();img.onload=()=>render();img.onerror=()=>{failed.add(src);renderAssetAlert();};img.src=src+'?retry='+Date.now();}render();return;}
    if(cmd==='gallery-image'){const i=Number(target.dataset.panel);if(state.meta.comics.includes(i))openModal('gallery-image',i);return;}
    if(cmd==='ending-card'){
      const id=target.dataset.ending;
      if(D.endings[id]?.card&&state.meta.endings?.includes(id))openModal('ending-card',id);
      return;
    }
    if(cmd==='comic-sequence'){const id=target.dataset.sequence;if(sequenceAvailable(id))openModal('comic-sequence',id);return;}
    if(cmd==='comic-zoom'){
      const id=target.dataset.sequence,panel=Number(target.dataset.panel);
      if(sequenceAvailable(id)&&D.comicSequences[id].frames.some(frame=>frame.panel===panel))openModal('comic-zoom',{id,panel});
      return;
    }
    if(['profiles','chapters','history','gallery','settings','about','endings','music-credits'].includes(cmd))openModal(cmd);
  }
  document.addEventListener('click',()=>audio?.wake(),{capture:true});
  document.addEventListener('keydown',event=>{if(!event.repeat)audio?.wake();},{capture:true});
  document.addEventListener('input',event=>{
    const key=event.target.dataset.audioVolume;if(!['musicVolume','soundVolume'].includes(key))return;
    state.settings[key]=Number(event.target.value);audio?.apply(state.settings);save();
    const output=overlay.querySelector(`[data-volume-for="${key}"]`);if(output)output.textContent=state.settings[key]+'%';
  });
  document.addEventListener('change',event=>{if(event.target.dataset.audioVolume==='soundVolume')audio?.sound('choose');});
  document.addEventListener('click',event=>{const authorLink=event.target.closest('[data-author-link]');if(authorLink){openAuthor(event,authorLink);return;}const target=event.target.closest('[data-cmd]');if(target){event.preventDefault();handleCommand(target);return;}if(event.target.classList.contains('modal-backdrop'))return closeModal();if(!modal&&view==='play'&&event.target.closest('.scene-stage'))next();});
  document.addEventListener('keydown',event=>{
    if(event.key==='Escape'&&modal){event.preventDefault();closeModal();return;}
    if(modal&&event.key==='Tab'){const f=[...overlay.querySelectorAll('button:not(:disabled),[tabindex="0"]')];if(f.length){const first=f[0],last=f.at(-1);if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus();}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}}return;}
    if(!modal&&[' ','ArrowRight','Enter'].includes(event.key)&&!event.target.closest('button,a')){event.preventDefault();next();}
  });
  document.addEventListener('visibilitychange',()=>{clearTimeout(autoTimer);audio?.visibility(document.hidden);if(!document.hidden)scheduleAuto();});
  window.addEventListener('pagehide',()=>audio?.visibility(true));
  window.addEventListener('pageshow',()=>audio?.visibility(document.hidden));
  window.addEventListener('resize',()=>{if(modal?.type==='orientation'&&!isPortrait())closeModal();});
  window.BinRomanceApp={getState:()=>M.copy(state),getView:()=>view,storageKey:KEY,audioStatus:()=>audio?.status()};
  document.querySelector('#toy-sdk')?.addEventListener('load',prepareAuthorNavigation,{once:true});
  prepareAuthorNavigation();
  render();
  if(isPortrait()&&!orientationAcknowledged)openModal('orientation');
})();
