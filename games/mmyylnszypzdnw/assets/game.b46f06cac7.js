(() => {
  'use strict';
  const $=id=>document.getElementById(id),{EndlessRun}=NaiwaEndless,{Leaderboard,message}=NaiwaRanks;
  const board=new Leaderboard();let world,run=null,mode='home',last=0,clock=0,ready=false,keys={},pointer=null,toastTime=0,impactFlash=0,runId='',counter=0,epoch=-1,best=0,period='all',rankRequest=0,sound=true,audio=null;
  try{best=Number(localStorage.getItem('naiwa-endless-best-v1'))||0;sound=localStorage.getItem('naiwa-endless-sound-v1')!=='off';}catch{}
  const show=(id,value)=>$(id).hidden=!value;
  function setMode(value){mode=value;document.body.dataset.mode=value;}
  function toast(value,bad=false){$('toast').textContent=value;$('toast').className='toast show'+(bad?' bad':'');toastTime=2;}
  function combo(value){$('combo').textContent=value;$('combo').classList.remove('show');void $('combo').offsetWidth;$('combo').classList.add('show');}
  function soundIcon(){$('soundBtn').textContent=sound?'♪':'♩';$('soundBtn').setAttribute('aria-label',sound?'关闭声音':'开启声音');}soundIcon();
  function unlockAudio(){if(!sound)return;try{audio??=new(window.AudioContext||window.webkitAudioContext)();audio.resume().catch(()=>{});}catch{}}
  function tone(frequency,duration=.12,end=frequency){if(!sound||!audio||audio.state!=='running')return;const o=audio.createOscillator(),g=audio.createGain(),now=audio.currentTime;o.type='triangle';o.frequency.setValueAtTime(frequency,now);o.frequency.exponentialRampToValueAtTime(end,now+duration);g.gain.setValueAtTime(.045,now);g.gain.exponentialRampToValueAtTime(.0001,now+duration);o.connect(g);g.connect(audio.destination);o.start();o.stop(now+duration);}
  function hud(){$('scoreLabel').textContent=(run?.score||0).toLocaleString('zh-CN');$('powerLabel').textContent=Math.floor(run?.strength||18).toLocaleString('zh-CN');$('distanceLabel').textContent=Math.floor(run?.distance||0).toLocaleString('zh-CN');$('bestLabel').textContent=String(best).padStart(5,'0');}
  function seed(){const value=new Uint32Array(1);if(window.crypto?.getRandomValues){window.crypto.getRandomValues(value);return value[0];}return Date.now()>>>0;}
  function start(){if(!ready)return;run=new EndlessRun(seed());runId=Date.now().toString(36)+'-'+(++counter)+'-'+run.seed;world.setCourse(run);epoch=run.epoch;keys={};pointer=null;impactFlash=0;for(const id of ['home','help','pause','result','ranks'])show(id,false);show('pauseBtn',true);show('runHint',true);setMode('running');unlockAudio();hud();toast('屁股无限长，紫色黑洞千万别踩！');}
  function home(){run=null;runId='';keys={};pointer=null;world.clearEffects();for(const id of ['help','pause','result','ranks','pauseBtn','runHint'])show(id,false);show('home',true);setMode('home');hud();}
  function pause(){if(mode!=='running')return;keys={};pointer=null;setMode('paused');show('pause',true);show('runHint',false);}
  function resume(){if(mode!=='paused'||!$('ranks').hidden)return;show('pause',false);setMode('running');show('runHint',run.distance<90);unlockAudio();}
  function submitText(record){if(record?.id!==runId||mode!=='result')return;show('submitRetryBtn',record.state==='failed');$('submitRetryBtn').disabled=false;$('submitStatus').textContent=record.state==='submitted'?'已提交 B站无尽榜 · 云端最高 '+record.response.score.toLocaleString('zh-CN')+' 分':record.state==='pending'?'正在提交本局成绩到 B站…':message(record.error);}
  function ended(){if(mode==='result')return;setMode('result');show('pause',false);show('runHint',false);show('pauseBtn',false);show('result',true);keys={};pointer=null;hud();if(run.score>best){best=run.score;try{localStorage.setItem('naiwa-endless-best-v1',String(best));}catch{}hud();}
    $('resultTitle').textContent=run.reason==='blackhole'?'被黑洞收走啦！':'这次已经够大了！';$('resultTag').textContent=run.reason==='blackhole'?'黑洞命中 · 无尽挑战结束':'本局主动结算';$('resultMessage').textContent='跑了 '+Math.floor(run.distance)+' m · 收集 '+run.collected+' 个 · 最高 '+run.maxCombo+' 连吃';$('resultScore').textContent=run.score.toLocaleString('zh-CN');$('resultPeak').textContent=Math.floor(run.peak).toLocaleString('zh-CN');show('submitRetryBtn',false);$('submitStatus').textContent='正在提交本局成绩到 B站…';tone(190,.7,30);
    const id=runId;board.finish(id,run.score).then(submitText);
  }
  const unguardedStart=start,unguardedResume=resume;let gateActionPending=false;
  async function guardAction(action){if(!ready||gateActionPending)return;gateActionPending=true;unlockAudio();try{if(await window.NaiwaGate?.requireVerified(action))action();}catch(error){console.error(error);}finally{gateActionPending=false;}}
  start=()=>guardAction(unguardedStart);resume=()=>guardAction(unguardedResume);
  $('startBtn').onclick=start;$('retryBtn').onclick=start;$('homeBtn').onclick=home;$('quitBtn').onclick=home;$('pauseBtn').onclick=()=>mode==='paused'?resume():pause();$('resumeBtn').onclick=resume;$('endBtn').onclick=()=>{if(run?.state==='running'){run.finish('manual');ended();}};$('helpBtn').onclick=()=>show('help',true);$('closeHelpBtn').onclick=()=>show('help',false);
  $('submitRetryBtn').onclick=()=>{if(mode!=='result')return;$('submitRetryBtn').disabled=true;$('submitStatus').textContent='正在重新提交本局成绩…';board.submit(runId,{retry:true}).then(submitText);};
  $('soundBtn').onclick=()=>{sound=!sound;soundIcon();unlockAudio();try{localStorage.setItem('naiwa-endless-sound-v1',sound?'on':'off');}catch{}tone(660);};
  function clearList(){$('rankList').replaceChildren();$('myRank').textContent='';}
  function displayRanks(data){clearList();$('rankStatus').textContent=data.rows.length?'B站官方成绩 · 前 20 名':'暂无上榜成绩，来成为第一只大屁股奶蛙！';
    for(const row of data.rows){const li=document.createElement('li'),number=document.createElement('span'),name=document.createElement('span'),score=document.createElement('span');number.className='rank-number';number.textContent=row.rank;name.className='rank-nickname';name.textContent=row.nickname;score.className='rank-points';score.textContent=row.score.toLocaleString('zh-CN');li.append(number);try{const url=new URL(row.avatar);if(url.protocol==='https:'){const img=document.createElement('img');img.className='rank-avatar';img.alt='';img.referrerPolicy='no-referrer';img.src=url.href;img.onerror=()=>img.remove();li.append(img);}}catch{}li.append(name,score);$('rankList').append(li);}
    $('myRank').textContent=data.mine?(data.mine.ranked?'我的名次 #'+data.mine.rank+' · '+data.mine.score.toLocaleString('zh-CN')+' 分':'本周期尚未上榜，完成一局即可提交。'):message(data.mineError);
  }
  async function loadRanks(force=false){const request=++rankRequest;for(const id of ['allRankBtn','dayRankBtn','refreshRankBtn'])$(id).disabled=true;$('rankStatus').textContent='正在读取 B站排行榜…';clearList();try{const data=await board.list(period,force);if(request===rankRequest&&!$('ranks').hidden)displayRanks(data);}catch(error){if(request===rankRequest&&!$('ranks').hidden)$('rankStatus').textContent=message(error);}finally{if(request===rankRequest)for(const id of ['allRankBtn','dayRankBtn','refreshRankBtn'])$(id).disabled=false;}}
  function openRanks(){pause();show('ranks',true);loadRanks();}
  for(const id of ['rankBtn','sideRankBtn','resultRankBtn'])$(id).onclick=openRanks;
  $('closeRankBtn').onclick=()=>{show('ranks',false);rankRequest++;for(const id of ['allRankBtn','dayRankBtn','refreshRankBtn'])$(id).disabled=false;};
  function tab(value){period=value;for(const [id,p]of [['allRankBtn','all'],['dayRankBtn','day']]){$(id).classList.toggle('active',p===period);$(id).setAttribute('aria-pressed',String(p===period));}loadRanks();}
  $('allRankBtn').onclick=()=>tab('all');$('dayRankBtn').onclick=()=>tab('day');$('refreshRankBtn').onclick=()=>loadRanks(true);
  document.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight','Space'].includes(e.code))e.preventDefault();if(e.repeat&&['Space','KeyP','Escape'].includes(e.code))return;if(['ArrowLeft','ArrowRight','KeyA','KeyD'].includes(e.code))keys[e.code]=true;if(e.code==='Escape'&&!$('ranks').hidden){$('closeRankBtn').onclick();return;}if(e.code==='Space'&&$('ranks').hidden&&$('help').hidden){if(mode==='home'||mode==='result')start();else if(mode==='paused')resume();}if(e.code==='KeyP'||e.code==='Escape'){if(!$('help').hidden)show('help',false);else if(mode==='running')pause();else if(mode==='paused')resume();}});document.addEventListener('keyup',e=>delete keys[e.code]);
  const canvas=$('scene');canvas.addEventListener('pointerdown',e=>{if(mode!=='running')return;pointer={id:e.pointerId,x:e.clientX,start:run.targetX};canvas.setPointerCapture(e.pointerId);unlockAudio();});canvas.addEventListener('pointermove',e=>{if(pointer?.id===e.pointerId&&mode==='running')run.move(pointer.start+(e.clientX-pointer.x)/canvas.getBoundingClientRect().width*3.5);});const release=e=>{if(pointer?.id===e.pointerId)pointer=null;};canvas.addEventListener('pointerup',release);canvas.addEventListener('pointercancel',release);
  window.addEventListener('blur',pause);window.addEventListener('focus',()=>board.invalidate());document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();else board.invalidate();});
  function loop(ms){const dt=Math.min((ms-last)/1000||0,.04);last=ms;if(mode!=='paused'&&$('ranks').hidden){clock+=dt;impactFlash=Math.max(0,impactFlash-dt*2);if(toastTime>0&&(toastTime-=dt)<=0)$('toast').classList.remove('show');}
    if(mode==='running'){const dx=(keys.ArrowRight||keys.KeyD?1:0)-(keys.ArrowLeft||keys.KeyA?1:0);if(dx)run.move(run.targetX+dx*dt*2.5);run.tick(dt);
      for(const e of run.events.splice(0)){if(e.type==='collect'){world.effect('collect',run.x*2.3);tone(650,.09,1100);if(e.combo%5===0)combo(e.combo+' 连吃！');}else if(e.type==='hurt'){impactFlash=.4;world.effect('hurt',run.x*2.3);toast('红刺球：屁股缩水 −14',true);tone(130,.2,55);}else if(e.type==='ended')ended();}
      if(run.epoch!==epoch){world.syncItems(run);epoch=run.epoch;}hud();show('runHint',mode==='running'&&run.distance<90);
    }
    world.update({mode,run,duel:null,time:clock,dt,impactFlash,pausedArena:false});requestAnimationFrame(loop);
  }
  try{world=new Naiwa3D.World3D(canvas);ready=true;show('loading',false);hud();requestAnimationFrame(loop);}catch(error){console.error(error);$('loading').innerHTML='<p>3D 启动失败，请使用支持 WebGL 2 的现代浏览器。</p><button onclick="location.reload()" class="secondary">重新加载</button>';}
})();
