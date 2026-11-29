(function(){'use strict';
const $=id=>document.getElementById(id),L=ReactorLive,canvas=$('scene'),query=new URLSearchParams(location.search);
const reducedMotion=!!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
// Beat shake is a small accent; viewers who ask the OS for reduced motion get a steady camera.
const mobile=!!window.ReactorDevice?.mobile,storageKey=mobile?'reactor-mobile-v3':'reactor-live-v1';
if(mobile){document.body.classList.add('mobile');$('local').querySelector('span').textContent='打开音乐';$('local').title='选择手机里的音频、MIDI 或视频文件（MP3 / M4A / WAV / MID / MP4）';}
const fixed={density:2121,blue:.62,warm:.45,fog:1,shake:reducedMotion?0:.55};
const defaults={mode:'spectrum',response:1.08,stroke:5.2,damping:.84,chaos:0,autoGain:true,orbit:0,environment:'industrial',quality:'high',fps:60,snow:false,autoQuality:true,snowStrength:.40,interaction:'orbit',cameraTools:true,cameraLocked:false};
if(mobile){defaults.quality='medium';defaults.fps=30;defaults.orbit=0;}
const modeNotes={spectrum:'低音在内，高音在外；错落度越高，同圈起伏越参差。',bounce:'130 BPM 持续整盘 Q 弹旋转，不受错落度影响。'};
let settings={...defaults,...fixed},engine,audioInput,renderer,controls,ready=false,paused=false,last=0,lastDraw=0,lastUpdate=0,lastHUD=0,lastActivity=0,wallTime=0,peakImpulse=0,energySlow=0,currentLOD='low',lastLODChange=0,hostFPS=60,noticeTimer=0,pendingView=null,currentView='overview',seeking=false;
const guardKey=storageKey+':guard';
let lastPointer=0,dragDepth=0,userQuality=defaults.quality,previewFFT,uiHovered=false,highVerified=false,benchDone=false,lastSafeQuality=defaults.quality;
const levelEl=document.querySelector('.level');
const wallpaper=typeof window.wallpaperRegisterAudioListener==='function';if(wallpaper)document.body.classList.add('host-wallpaper');
if(query.has('clean'))document.body.classList.add('clean');
// Silent attract loop: until a viewer picks a sound source, the web page plays
// the built-in demo's measured spectrum without audio, so the first view is the
// piece in motion rather than a flat floor. Three loops, then the covers settle.
const attract={on:query.get('attract')==='1'&&!wallpaper&&!reducedMotion,time:5.5,loops:0};
let layoutDirty=false,snowHeight=0,contextLost=false,contextAudio=null,pageAudio=null;
const emit=(name,detail)=>window.dispatchEvent(new CustomEvent('reactor:'+name,{detail}));
const cachedScenes=new Map(),errors=[];window.addEventListener('error',e=>{errors.push(String(e.message));while(errors.length>20)errors.shift();});
function fmtTime(s){if(!Number.isFinite(s)||s<0)s=0;const m=Math.floor(s/60),sec=Math.floor(s%60);return m+':'+(sec<10?'0':'')+sec;}
function sceneFor(count,quality){const key=settings.environment+count+quality;if(!cachedScenes.has(key)){const s=ReactorScene.createScene(count,quality,settings.environment);s.shadowPrototypeVertices=ReactorScene.createScene(count,'shadow',settings.environment).prototypeVertices;cachedScenes.set(key,s);while(cachedScenes.size>3)cachedScenes.delete(cachedScenes.keys().next().value);}return cachedScenes.get(key);}
function chooseLOD(){if(settings.quality==='low')return'low';if(!renderer)return settings.quality==='high'?'medium':'low';const cam=renderer.cameraRig.current,pitch=ReactorConfig.getConfig(settings.density).pitch,px=pitch*renderer.height/(2*cam.distance*Math.tan(cam.fov*Math.PI/360));if(settings.quality==='high'&&px>(currentLOD==='high'?23:29))return'high';if(settings.quality==='high'||px>(currentLOD==='low'?17:13))return'medium';return'low';}
function uiVisible(){return !document.body.classList.contains('clean')&&(!wallpaper||document.body.classList.contains('show-ui'));}
function panelInset(){if((mobile&&(innerWidth<640||innerWidth<=innerHeight))||$('panel').hidden||innerWidth<640||!uiVisible())return 0;return Math.max(0,Math.round(innerWidth-$('panel').getBoundingClientRect().left));}
function layoutCanvas(){if(paused||document.hidden||!usableViewport()||contextLost){layoutDirty=true;return;}const inset=panelInset();canvas.style.left=inset?-inset+'px':'';canvas.style.width=inset?'calc(100% + '+inset+'px)':'';const portraitPanel=mobile&&innerWidth<700&&innerHeight>innerWidth&&!$('panel').hidden&&uiVisible();canvas.style.height=portraitPanel?Math.max(180,Math.round($('panel').getBoundingClientRect().top))+'px':'';if(renderer){try{renderer.resize();layoutDirty=false;lastActivity=performance.now();}catch(error){if(!ready)throw error;graphicsFailed(error);}}}
function view(name='overview'){if(renderer?.cameraRig.locked)return;if(paused||document.hidden||!usableViewport()||contextLost){pendingView=name;return;}if(!renderer){pendingView=name;return;}const aspect=Math.max(.3,(innerWidth-panelInset())/Math.max(1,canvas.getBoundingClientRect().height||innerHeight)),az3=settings.environment==='az3';const states={overview:{target:[0,az3?1.1:.65,0],distance:Math.max(az3?35.0:30.8,(az3?30:27.5)/aspect),azimuth:.20,elevation:az3?.66:.79,fov:40},close:{target:[0,1.7,az3?3.5:1.7],distance:az3?14.5:11.0,azimuth:.36,elevation:.38,fov:41},top:{target:[0,.1,0],distance:Math.max(32,30/aspect),azimuth:0,elevation:1.49,fov:40}};if(!states[name])name='overview';currentView=name;renderer.cameraRig.setState(states[name],{immediate:false});for(const key of ['overview','close','top'])$(key).classList.toggle('selected',key===name);lastActivity=performance.now();}
function panel(open,remember=false){$('panel').hidden=!open;$('toggle').setAttribute('aria-expanded',String(open));if(remember&&!mobile&&!wallpaper)try{localStorage.setItem('reactor-live-panel',open?'1':'0');}catch(_){}layoutCanvas();const preset=document.querySelector('.view-tools .selected');if(preset&&renderer)view(preset.id);}
function syncUI(){const bounce=settings.mode==='bounce';
 for(const [k,v]of Object.entries(settings)){const el=$(k);if(el){if(el.type==='checkbox')el.checked=!!v;else el.value=v;}const out=$(k+'Out');if(out)out.value=k==='stroke'?Number(v).toFixed(2)+' m':(k==='chaos'||k==='snowStrength')?Math.round(v*100)+'%':Number(v).toFixed(2);}
 for(const k of ['response','stroke'])$(k).closest('label').hidden=bounce;
 for(const b of document.querySelectorAll('button[data-mode]')){const on=b.dataset.mode===settings.mode;b.classList.toggle('selected',on);b.setAttribute('aria-pressed',String(on));}
 for(const b of document.querySelectorAll('[data-env]')){const on=b.dataset.env===settings.environment;b.classList.toggle('selected',on);b.setAttribute('aria-pressed',String(on));}
 $('cameraDock').hidden=!(wallpaper||query.has('controls'))||!settings.cameraTools;for(const b of document.querySelectorAll('[data-drag-mode]')){const on=b.dataset.dragMode===settings.interaction;b.classList.toggle('selected',on);b.setAttribute('aria-pressed',String(on));}
 for(const button of document.querySelectorAll('#cameraDock button, .view-tools button'))button.disabled=settings.cameraLocked;
 $('chaosRow').hidden=settings.mode!=='spectrum';$('dampingRow').hidden=settings.mode!=='spectrum';$('modeNote').textContent=modeNotes[settings.mode];emit('settings',{...settings});}
function save(){
 if(wallpaper)return;
 const persistQuality=(mobile&&userQuality==='high'&&!highVerified)?lastSafeQuality:userQuality;
 try{localStorage.setItem(storageKey,JSON.stringify({...settings,quality:persistQuality,highOk:!!highVerified,benchDone:!!benchDone}));}catch(_){}
}
function saveLockedCamera(){
 if(!wallpaper || !settings.cameraLocked || !renderer || !usableViewport())return;
 try{
  localStorage.setItem('reactor-wallpaper-camera-v1', JSON.stringify({
   environment:settings.environment,
   state:renderer.cameraRig.serialize()
  }));
 }catch(_){}
}
function updateCameraLock(restore=false){
 if(!renderer || !usableViewport())return;
 controls?.cancel();
 let state;
 if(restore && wallpaper && settings.cameraLocked){
  try{
   const saved=JSON.parse(localStorage.getItem('reactor-wallpaper-camera-v1') || 'null');
   const pose=saved?.state;
   if(saved?.environment===settings.environment && Array.isArray(pose?.target) &&
      pose.target.length===3 && pose.target.every(Number.isFinite) &&
      ['distance','azimuth','elevation','fov'].every(key=>Number.isFinite(pose[key])))state=pose;
  }catch(_){}
 }
 renderer.cameraRig.setLocked(settings.cameraLocked, state);
 saveLockedCamera();
}
function motionOptions(){return{...settings,liveCapture:audioInput?.kind==='capture'};}
function setOptions(p={},auto=false,restoreCamera=false){
 const oldQuality=settings.quality,oldEnvironment=settings.environment,oldCameraLocked=settings.cameraLocked;
 for(const k of Object.keys(defaults))if(p[k]!==undefined)settings[k]=p[k];
 Object.assign(settings,fixed);settings.fps=L.clamp(+settings.fps,15,60);settings.orbit=L.clamp(+settings.orbit,0,.3);
 settings.autoGain=true;settings.snow=settings.snow===true||settings.snow==='true';settings.autoQuality=settings.autoQuality!==false&&settings.autoQuality!=='false';settings.orbit=0;settings.cameraTools=settings.cameraTools===true||settings.cameraTools==='true';
 settings.cameraLocked=settings.cameraLocked===true || settings.cameraLocked==='true';
 settings.chaos=L.clamp(+settings.chaos,0,1);if(!['orbit','pan','zoom'].includes(settings.interaction))settings.interaction='orbit';
 if(!['low','medium','high'].includes(settings.quality))settings.quality='medium';
 if(!['industrial','az3'].includes(settings.environment))settings.environment='industrial';
 if(!auto&&(!ready||p.quality!==undefined)){userQuality=settings.quality;if(p.quality!==undefined)resetResolution=true;}
 if(!auto&&p.quality!==undefined&&settings.quality!=='high')lastSafeQuality=settings.quality;
 if(mobile&&ready&&!auto&&p.quality==='high'&&!highVerified&&typeof armHighTrial==='function')armHighTrial();
 if(p.autoQuality===false){resetPerf();if(ready&&!contextLost)renderer?.setResolutionScale?.(1);}
 if(!['spectrum','bounce'].includes(settings.mode))settings.mode='spectrum';
 if(engine)engine.setParams(motionOptions());
  if(oldQuality!==settings.quality || oldEnvironment!==settings.environment)renderSettingsDirty=true;
  if(restoreCamera)restoreCameraPending=true;
  if(oldCameraLocked!==settings.cameraLocked)lockDirty=true;
  if(oldEnvironment!==settings.environment){pendingView=currentView;saveLockedCamera();}
  if(ready)applyPendingSettings();
 syncUI();save();lastActivity=performance.now();return{...settings};
}
function attracting(){return attract.on&&!!audioInput&&audioInput.kind==='idle'&&!audioInput.pending;}
function sourceState(){
 if(!audioInput)return'正在准备…';const s=audioInput.state,mic=s.captureMode==='mic'||s.name==='麦克风监听';
 if(s.pending)return s.name?'正在打开 '+s.name:(mic?'等待麦克风授权…':'等待选择共享声音');
 if(s.kind==='file')return s.name+(s.paused?' · 已暂停':'');
 if(settings.mode==='bounce')return'硼铀的酒 · 持续 Q 弹';
 if(s.kind==='capture'||s.kind==='wallpaper')return s.name==='麦克风监听'?(audioInput.captureBlocked?'麦克风已就绪 · 轻点画面开始收音':audioInput.captureHinted&&!audioInput.captureHeard?'麦克风未收音 · 请断开蓝牙耳机改外放或点'+(mobile?'打开音乐':'本地音频'):'麦克风监听'+(engine.dynamics.rawLevel<.002?' · 请外放音乐或发声':'')):'系统声音'+(engine.dynamics.rawLevel<.002?' · 等待播放':'');
 if(attracting())return mobile?(s.canCapture?'静音预览 · 点下方「打开音乐」或「麦克风」':'静音预览 · 点下方「打开音乐」选歌'):(mic?'静音预览 · 选择本地音频或麦克风':'静音预览 · 选择本地音频或监听声音');
 if(mobile)return s.canCapture?'未播放 · 点「打开音乐」或「麦克风」':'未播放 · 点「打开音乐」选歌';
 return s.canCapture?(mic?'打开本地音频或开启麦克风':'打开本地音频或监听系统声音'):'打开本地音频文件';
}
function notice(text){clearTimeout(noticeTimer);$('audioNotice').textContent=text;$('audioNotice').hidden=false;noticeTimer=setTimeout(()=>$('audioNotice').hidden=true,8000);}
function updateTrackBar(){
 if(!audioInput||audioInput.kind!=='file'||seeking)return;
 const prog=audioInput.progress,ratio=prog.duration>0?L.clamp(prog.currentTime/prog.duration,0,1):0;
 $('seek').value=String(Math.round(ratio*1000));$('seek').style.setProperty('--seek',(ratio*100).toFixed(1)+'%');
 $('timeOut').textContent=fmtTime(prog.currentTime)+' / '+fmtTime(prog.duration);
}
let lastNoticeSource='';
function syncAudio(){
 if(!audioInput)return;engine?.setParams(motionOptions());const s=audioInput.state,live=s.kind==='capture'||s.kind==='wallpaper',isFile=s.kind==='file',mic=s.captureMode==='mic';
 $('listen').hidden=!s.canCapture;document.body.classList.toggle('has-file',isFile);document.body.classList.toggle('is-live',live);$('listen').classList.toggle('active',live);$('listen').setAttribute('aria-pressed',String(live));$('listen').disabled=s.pending;
 const listenLabel=$('listen').querySelector('span');if(listenLabel)listenLabel.textContent=mic?'麦克风':'监听声音';
 $('listen').title=wallpaper?'跟随系统正在播放的声音':(mic?'使用麦克风跟随外放音乐或环境声音':'选择屏幕或标签页，并勾选“共享音频”。');
 $('local').classList.toggle('active',isFile);if(mobile)$('local').querySelector('span').textContent=isFile?'换歌':'打开音乐';
 $('playPause').hidden=!isFile;$('playPause').textContent=s.paused?'继续':'暂停';$('playPause').setAttribute('aria-label',s.paused?'继续播放':'暂停播放');
 $('trackBar').hidden=!isFile;$('loop').classList.toggle('active',!!s.loop);$('loop').setAttribute('aria-pressed',String(!!s.loop));
 if(isFile)updateTrackBar();
 $('stop').disabled=s.kind==='idle'&&!s.pending&&!attracting();$('status').textContent=sourceState();$('status').title=$('status').textContent;
 const sourceKey=(isFile||live)&&!s.pending?s.kind+':'+s.name:'';
 if(sourceKey&&sourceKey!==lastNoticeSource){clearTimeout(noticeTimer);$('audioNotice').hidden=true;}
 if(!s.pending)lastNoticeSource=sourceKey;
 lastActivity=performance.now();emit('audio',s);
}
function uniforms(){const activity=L.smooth(.05,.35,energySlow),impact=L.clamp(peakImpulse*2.4);
 const snowDrive=L.clamp(snowHeight);
 const snowLevel=settings.snow?(.04+(reducedMotion?.12:.42)*snowDrive):0;
 return{uTwist:reducedMotion?0:engine.dynamics.twist,uCorePower:fixed.blue*(.38+activity*1.35),uWarmPower:fixed.warm*(activity*.88+impact*.26),uHallPower:settings.environment==='az3'?.68:.66,uSceneStyle:settings.environment==='az3'?1:0,uAlarmPower:0,uSnow:snowLevel,uSnowPulse:0,uLdr:renderer.floatColor?0:1};
}
function draw(){
 const rig=renderer.cameraRig,original=rig.current,amp=settings.cameraLocked?0:fixed.shake,imp=L.clamp(peakImpulse*2.2),kick=imp*.16*amp;
 rig.current={...original,distance:original.distance*(1-imp*.007*amp),target:[original.target[0]+Math.sin(wallTime*68)*kick*.10,original.target[1]+Math.cos(wallTime*79)*kick*.075,original.target[2]]};
 try{renderer.extraUniforms=uniforms();renderer.render(engine.states,wallTime);}finally{rig.current=original;}
}
function orbitCamera(step){
 const rig=renderer.cameraRig;if(settings.cameraLocked||!(settings.orbit>0)||rig.interacting||rig.follow)return;
 const d=settings.orbit*step,c=Math.cos(d),s=Math.sin(d);
 for(const st of [rig.goal,rig.current]){const [x,y,z]=st.target;st.target=[x*c+z*s,y,-x*s+z*c];st.azimuth+=d;}
}
let perfFrames=0,perfStart=0,slowWindows=0,resolutionSlow=0,resolutionFast=0;
function watchPerformance(now,idle,cadence){
 if(settings.autoQuality===false){resetPerf();return;}
 const budget=1000/Math.min(settings.fps,hostFPS);
 if(idle||(!mobile&&!wallpaper&&!document.hasFocus())){resetPerf();return;}
 if(mobile&&cadence>320&&cadence<4000){
  watchPerformance.freeze=(watchPerformance.freeze||0)+1;
  if(watchPerformance.freeze>=3){
   if(settings.quality!=='low'){setOptions({quality:settings.quality==='high'?'medium':'low'},true);resetPerf();return;}
   if(renderer.resolutionScale>.701){renderer.setResolutionScale(.7);resetPerf();return;}
  }
  return;
 }
 watchPerformance.freeze=0;
 if(cadence>500){resetPerf();return;}
 if(!perfStart){perfStart=now;return;}
 perfFrames++;
 const elapsed=now-perfStart;
 if(elapsed<1200)return;
 const mean=elapsed/perfFrames;
 perfStart=now;perfFrames=0;
 const slow=mean>budget*1.10||renderer.gpuMS>budget;
 slowWindows=slow?slowWindows+1:0;
 if(mobile){
  resolutionSlow=slow?resolutionSlow+1:0;
  resolutionFast=!slow&&renderer.gpuMS>0&&renderer.gpuMS<budget*.65?resolutionFast+1:0;
  if(resolutionSlow>=2&&renderer.resolutionScale>.701){renderer.setResolutionScale(Math.max(.7,renderer.resolutionScale-.15));resetPerf();return;}
  if(resolutionFast>=6&&renderer.resolutionScale<1){renderer.setResolutionScale(renderer.resolutionScale+.08);resetPerf();return;}
 }
 if(slowWindows>=2&&settings.quality!=='low'){
  setOptions({quality:settings.quality==='high'?'medium':'low'},true);resetPerf();
 }
}
function resetPerf(){perfStart=perfFrames=slowWindows=resolutionSlow=resolutionFast=watchPerformance.freeze=0;}
function frame(now){
 frameRequest=0;scheduleFrame();try{if(!last)last=now;last=now;
 if(!ready||paused||contextLost||document.hidden){lastUpdate=now;return;}
 const period=1000/Math.min(settings.fps,hostFPS),elapsed=now-lastDraw;if(elapsed<period-.25)return;
 const cadence=now-lastUpdate,step=L.clamp(cadence/1000,0,.10);lastUpdate=now;lastDraw+=Math.max(1,Math.floor((elapsed+.25)/period))*period;
 audioInput.sample();
 if(engine.dynamics.rawLevel>.001||engine.dynamics.level>.002||settings.mode==='bounce')lastActivity=now;
 const demoLoop=attracting();
 const d=engine.dynamics;
 const idle=settings.mode!=='bounce'&&!demoLoop&&['idle','external'].includes(engine.mode)&&d.level<.002&&d.maxHeight<.006&&Math.abs(d.twist)<.0001&&now-lastActivity>2500;
 watchPerformance(now,idle&&!settings.snow,cadence);
 if(!ready||!renderer)return;
 autoHideUI(now);
 if(idle&&!settings.snow&&now-lastHUD<500)return;
 wallTime+=step;
 if(demoLoop){attract.time+=step;if(attract.time>=10.5){attract.time=5.5+(attract.time-10.5);if(++attract.loops>=(mobile?3:4)){attract.on=false;engine.stop();syncAudio();}}if(attract.on)engine.setSpectrum(previewFFT.analyzePCM(engine.demoData.mono,attract.time));engine.update(step);}
 else if(!idle)engine.update(step);
 if(d.level>.002)orbitCamera(step);
 renderer.cameraRig.update(step,renderer.scene,engine.states);
 if(now-lastLODChange>700){const nextLOD=chooseLOD();if(nextLOD!==currentLOD){currentLOD=nextLOD;renderer.replaceScene(sceneFor(2121,currentLOD));lastLODChange=now;}}
 // Sum the exposed plunger lengths; the 0.20 m head-to-deck offset is excluded.
 const total=Math.pow(L.clamp((d.totalExposedLength||0)/(2121*5.0)),.58);snowHeight+=(total-snowHeight)*(1-Math.exp(-step/(total>snowHeight?.14:.45)));
 const activeEnergy=settings.mode==='bounce'?Math.max(d.level,.22):d.level;
 energySlow+=(activeEnergy-energySlow)*(1-Math.exp(-step*2.5));peakImpulse=Math.max(d.impulse,peakImpulse*Math.exp(-step*15));
 draw();if(!renderer?.gl?.isContextLost())noteRenderSuccess(now);
 if(now-lastHUD>250){lastHUD=now;const level=Math.round(L.clamp(d.level*1.6)*100);
  $('meter').textContent=d.maxHeight.toFixed(2)+' m';$('status').textContent=sourceState();
  if(audioInput.kind==='file')updateTrackBar();
  document.body.classList.toggle('playing',(!audioInput.pending&&audioInput.kind!=='idle')||settings.mode==='bounce');
  document.documentElement.style.setProperty('--level',level+'%');
  if(levelEl)levelEl.setAttribute('aria-valuenow',String(level));
 }
}catch(error){graphicsFailed(error);}
}

function autoHideUI(now){
 if(mobile){document.body.classList.toggle('stage-idle',((audioInput.kind==='file'&&!audioInput.paused)||audioInput.kind==='capture'||settings.mode==='bounce')&&$('panel').hidden&&!seeking&&now-lastPointer>4500);return;}
 if(wallpaper)return;const s=audioInput.state,active=(s.kind!=='idle'&&!s.pending)||settings.mode==='bounce';
 const hold=!active||!$('panel').hidden||seeking||uiHovered||!$('audioNotice').hidden;
 document.body.classList.toggle('ui-idle',!hold&&now-lastPointer>3500);
}
function wake(e){if(contextLost)return;document.body.classList.remove('stage-idle');lastPointer=performance.now();if(document.body.classList.contains('ui-idle'))document.body.classList.remove('ui-idle');if(e?.type!=='pointermove')audioInput?.resumeCapture?.();}
function stop(){attract.on=false;audioInput?.stop();lastActivity=performance.now();}
function toggleFullscreen(){if(document.fullscreenElement)document.exitFullscreen?.();else document.documentElement.requestFullscreen?.().catch(()=>notice('浏览器拒绝了全屏请求。'));}
window.wallpaperAudioListener=function(arr){if(!ready||!wallpaper||paused||contextLost)return;audioInput.feedHost(arr);if(engine.dynamics.level>.003)lastActivity=performance.now();};
const hostProps={};
// Inlined by the public builder before host callbacks are registered.
const MAX_RECOVERIES=3,STABLE_RESET_MS=5000;
let bootPromise=null,bootTimer=0,recoveryAttempts=0,bootGeneration=0,stableRenderMs=0,lastStableTick=0,contextLossTimer=0;
let frameRequest=0,disposed=false,configurationLoaded=false,controlsBound=false,restorePending=false;
let renderSettingsDirty=false,resetResolution=false,restoreCameraPending=false,lockDirty=false;
let panelObserver=null,canvasResizeObserver=null,texMap=null,savedRig=null,savedScale=1,cameraInitialized=false;
let loaded=0,bootFailed=false,bootTerminal=false,detailsStarted=false,hadContextLoss=false;
let highMobilePromise=null,highMobileLoaded=false,mobileBaseTex=null;
const HIGH_TRIAL_MS=2500;
const LOW_MOBILE_GPU=/Adreno.*?(?:[2345]\d\d|61[0-9]|62\d)|Mali-(?:T\d+|G3\d|G5[127])|PowerVR|IMG/i;
const QUALITY_LABELS={low:'节能',medium:'均衡',high:'精细'};
let highTrialActive=false,highTrialMs=0,highTrialTick=0,crashRecovered='',unbrickedLegacyHigh=false,hasSavedConfig=false,benchmarking=false;
const imageCache=new Map(),pendingLoads=new Set(),pendingTextures=new Set();

function tagError(error,stage,noAutoRetry=false){
 const err=error instanceof Error?error:new Error(String(error||'未知错误'));
 if(stage&&!err.stage)err.stage=stage;
 if(noAutoRetry)err.noAutoRetry=true;
 return err;
}
function formatError(error){
 const raw=String(error?.message||error||'未知错误').trim().replace(/[。.]+$/,'');
 const stage=error?.stage;
 return stage&&!raw.startsWith(stage)?stage+'失败：'+raw:raw;
}
function readGuard(){
 if(wallpaper)return null;
 try{const raw=localStorage.getItem(guardKey);return raw?JSON.parse(raw):null;}catch(_){return null;}
}
function setGuard(stage){
 if(wallpaper)return;
 try{localStorage.setItem(guardKey,JSON.stringify({stage,ts:Date.now()}));}catch(_){}
}
function clearGuard(expectedStage){
 if(wallpaper)return;
 try{
  if(expectedStage){const cur=readGuard();if(!cur||cur.stage!==expectedStage)return;}
  localStorage.removeItem(guardKey);
 }catch(_){}
}
function armHighTrial(){
 if(!mobile||wallpaper||hadContextLoss||highVerified)return;
 highTrialActive=true;highTrialMs=0;highTrialTick=0;
 setGuard('high');
}
function updateBenchInfo(text){
 const el=$('benchInfo');if(el&&text)el.textContent=text;
}
function noteRenderSuccess(now){
 if(highTrialActive){
  if(!mobile||settings.quality!=='high'){highTrialActive=false;highTrialMs=0;highTrialTick=0;clearGuard('high');}
  else if(highMobileLoaded&&renderer&&renderer.useDesktopPBR){
   const dtH=highTrialTick?now-highTrialTick:0;
   highTrialTick=now;
   if(dtH>0&&dtH<2000)highTrialMs+=dtH;
   if(highTrialMs>=HIGH_TRIAL_MS){
    highTrialActive=false;highTrialMs=0;highTrialTick=0;highVerified=true;
    clearGuard('high');save();
   }
  }
 }
 if(!recoveryAttempts){lastStableTick=now;return;}
 const dt=lastStableTick?now-lastStableTick:0;
 lastStableTick=now;
 if(dt>0&&dt<2000){
  stableRenderMs+=dt;
  if(stableRenderMs>=STABLE_RESET_MS){recoveryAttempts=0;stableRenderMs=0;}
 }
}
function stopViewportWatch(){
 canvasResizeObserver?.disconnect();
 canvasResizeObserver=null;
}
function watchCanvasViewport(){
 if(disposed||canvasResizeObserver||typeof ResizeObserver!=='function')return;
 canvasResizeObserver=new ResizeObserver(()=>{
  if(disposed){stopViewportWatch();return;}
  if(usableViewport()){stopViewportWatch();resumeRendering();}
 });
 canvasResizeObserver.observe(canvas);
}
function usableViewport(){
 const bounds=canvas.getBoundingClientRect();
 return innerWidth>0&&innerHeight>0&&bounds.width>0&&bounds.height>0;
}
function canRender(){
 return !disposed&&!paused&&!document.hidden&&!contextLost&&usableViewport();
}
function cancelFrame(){
 if(frameRequest)cancelAnimationFrame(frameRequest);
 frameRequest=0;
}
function scheduleFrame(){
 if(ready&&!disposed&&!paused&&!document.hidden&&!contextLost&&innerWidth>0&&innerHeight>0&&!frameRequest)frameRequest=requestAnimationFrame(frame);
}
function showLoading(message,failed=false,reloadFallback=false){
 $('loading').hidden=false;
 document.body.classList.toggle('error',failed);
 $('loadMessage').textContent=message;
 const button=$('startupRetry');
 if(button)button.hidden=!failed||reloadFallback;
 let reloadBtn=$('startupReload');
 if(reloadBtn)reloadBtn.hidden=!reloadFallback;
 if(reloadFallback&&!reloadBtn){
  reloadBtn=document.createElement('button');
  reloadBtn.id='startupReload';reloadBtn.type='button';reloadBtn.textContent='重新加载';
  reloadBtn.onclick=()=>location.reload();
  $('loading').appendChild(reloadBtn);
 }
 if(failed&&!reloadFallback&&!button){
  const retry=document.createElement('button');
  retry.id='startupRetry';retry.type='button';retry.textContent='重试';
  retry.onclick=()=>{recoveryAttempts=0;stableRenderMs=0;lastStableTick=0;bootFailed=false;bootTerminal=false;restorePending=false;clearTimeout(bootTimer);bootTimer=0;boot();};
  $('loading').appendChild(retry);
 }
}
function rememberError(error){
 errors.push(String(error.stack||error));
 while(errors.length>20)errors.shift();
 console.error(error);
}
function releaseRenderer(lost=false){
 controls?.dispose?.();controls=null;
 if(renderer){
  if(cameraInitialized){savedRig=renderer.cameraRig;savedScale=renderer.resolutionScale||1;}
  if(!lost&&!renderer.gl?.isContextLost())try{renderer.destroy();}catch(error){rememberError(error);}
 }
 renderer=null;
}
function queueBoot(){
 if(disposed||bootTimer||contextLost||bootTerminal||recoveryAttempts>=MAX_RECOVERIES)return;
 bootTimer=setTimeout(()=>{bootTimer=0;boot();},1000*Math.pow(2,Math.max(0,recoveryAttempts-1)));
}
function failStartup(error,transientMessage){
 ready=false;delete document.body.dataset.ready;stableRenderMs=0;lastStableTick=0;
 cancelFrame();bootFailed=true;rememberError(error);releaseRenderer(contextLost);
 const cap=Number.isInteger(error?.maxAutoRetries)?Math.min(MAX_RECOVERIES,error.maxAutoRetries+1):MAX_RECOVERIES;
 const terminal=!!error?.noAutoRetry||++recoveryAttempts>=cap;
 if(terminal){
  bootTerminal=true;clearTimeout(bootTimer);bootTimer=0;
  const formatted=formatError(error);
  const suffix=/(?:重试|重新加载|系统浏览器)/.test(formatted)?'。':'。请重试。';
  showLoading(formatted+suffix,true);
 }else{
  showLoading(transientMessage||'图形设备准备失败，正在重试…',false);
  queueBoot();
 }
}
function graphicsFailed(error){
 failStartup(error,'图形设备准备失败，正在重试…');
}
function applyPendingSettings(){
 if(!renderer||!canRender())return;
 try{
  syncMobileHighQuality();
  renderer.setFrameRate(Math.min(settings.fps,hostFPS));
  if(resetResolution){renderer.setResolutionScale?.(1);resetResolution=false;}
  if(renderSettingsDirty){
   renderer.setQuality(settings.quality);
   currentLOD=chooseLOD();renderer.replaceScene(sceneFor(2121,currentLOD));
   renderSettingsDirty=false;
  }
  if(layoutDirty)layoutCanvas();
  if(!renderer)return;
  if(pendingView){const name=pendingView;pendingView=null;view(name);}
  if(lockDirty||restoreCameraPending){
   updateCameraLock(restoreCameraPending);lockDirty=false;restoreCameraPending=false;
  }
  for(const key of pendingTextures){renderer.imageTexture(texMap[key],renderer[key]);}
  if(pendingTextures.size){pendingTextures.clear();lastActivity=performance.now();}
 }catch(error){graphicsFailed(error);}
}
function resumeRendering(){
 resetPerf();
 if(!canRender()){cancelFrame();if(!disposed&&!usableViewport())watchCanvasViewport();return;}
 if(!ready){if(!bootPromise&&!bootTimer&&!bootTerminal&&(recoveryAttempts<MAX_RECOVERIES||restorePending))boot();return;}
 applyPendingSettings();
 if(!ready||!renderer)return;
 const now=performance.now();last=now;lastUpdate=now-1000/Math.min(settings.fps,hostFPS);lastDraw=0;lastActivity=now;lastStableTick=now;
 try{draw();scheduleFrame();}catch(error){graphicsFailed(error);}
}
function readImage(name){
 return new Promise((resolve,reject)=>{
  const image=new Image();
  image.crossOrigin='anonymous';
  let script=null;
  const finish=(error)=>{
   clearTimeout(timer);pendingLoads.delete(cancel);image.onload=image.onerror=null;
   if(script){script.onload=script.onerror=null;script.remove();delete window.ReactorTextureSources?.[name];}
   if(error){image.src='';reject(error);}else resolve(image);
  };
  const cancel=()=>finish(new Error('页面已关闭'));
  const timer=setTimeout(()=>finish(tagError(new Error('首屏材质载入超时：'+name),'首屏材质',true)),25000);
  pendingLoads.add(cancel);
  image.onload=()=>finish();image.onerror=()=>finish(tagError(new Error('首屏材质载入失败：'+name),'首屏材质',true));
  if(false){
   script=document.createElement('script');
   script.onload=()=>{
    const source=window.ReactorTextureSources?.[name];
    if(typeof source!=='string'||!source.startsWith('data:image/'))finish(tagError(new Error('首屏材质数据载入失败：'+name),'首屏材质',true));
    else image.src=source;
   };
   script.onerror=()=>finish(tagError(new Error('首屏材质数据载入失败：'+name),'首屏材质',true));
   script.src='assets/'+name+'.js';document.head.appendChild(script);
  }else image.src='assets/'+name;
 });
}
function fetchImage(name){
 if(imageCache.has(name))return imageCache.get(name);
 const request=(async()=>{
  for(let attempt=0;attempt<2;attempt++){
   if(disposed)throw new Error('页面已关闭');
   try{return await readImage(name);}catch(error){
    if(attempt===1||disposed)throw error;
    await new Promise(resolve=>setTimeout(resolve,800));
   }
  }
 })();
 imageCache.set(name,request);
 request.catch(()=>{if(imageCache.get(name)===request)imageCache.delete(name);});
 return request;
}
async function loadEssentialImage(name,total,generation){
 const image=await fetchImage(name);
 if(!disposed&&generation===bootGeneration&&!bootFailed){
  loaded++;$('loadBar').style.width=Math.round(loaded/total*100)+'%';
  $('loadMessage').textContent='载入材质与机械结构 '+loaded+' / '+total;
 }
 return image;
}
async function loadTextures(generation){
 if(texMap)return;
 const keys=['albedo','normal','labels','sceneDetail'];
 const names=mobile?['mobile-albedo-1024.jpg','labels-sdf.png','az3-signs.png']
  :['albedo.png','normal-roughness.png','labels-sdf.png','az3-signs.png'];
 const images=await Promise.all(names.map(name=>loadEssentialImage(name,names.length,generation)));
 if(mobile)images.splice(1,0,{width:1,height:1,data:new Uint8Array([128,128,128,255])});
 if(mobile)mobileBaseTex={albedo:images[0],normal:images[1]};
 texMap=Object.assign({paintDetail:{width:1,height:1,data:new Uint8Array([139,137,126,0])},
  bareDetail:{width:1,height:1,data:new Uint8Array([143,142,141,0])},
  microDetail:{width:1,height:1,data:new Uint8Array([128,128,128,255])}},
  Object.fromEntries(keys.map((key,i)=>[key,images[i]])));
}
function ensureMobileHighAssets(){
 if(mobile&&settings.quality==='high'&&!disposed&&!highMobileLoaded&&!hadContextLoss&&!renderer?.safeMobile){
  if(!highMobilePromise){
   highMobilePromise=Promise.all([fetchImage('albedo.png'),fetchImage('normal-roughness.png')]).then(([albedo,normal])=>{
    if(disposed||!texMap)return;
    texMap.albedo=albedo;texMap.normal=normal;highMobileLoaded=true;
    pendingTextures.add('albedo');pendingTextures.add('normal');
    if(!ready||!renderer||bootFailed)return;
    renderer.highTexturesReady=true;
    renderSettingsDirty=true;applyPendingSettings();loadDetails();resumeRendering();
   }).catch(()=>{highMobilePromise=null;});
  }
 }
}
function syncMobileHighQuality(){
 if(!mobile)return;
 if(settings.quality==='high')ensureMobileHighAssets();
 if(renderer){
  renderer.highTexturesReady=highMobileLoaded;
  if(renderer.enableDesktopPBR?.(settings.quality==='high'&&highMobileLoaded))renderSettingsDirty=true;
 }
}
function loadDetails(){
 if(detailsStarted||(mobile&&(!highMobileLoaded||settings.quality!=='high')))return;
 detailsStarted=true;
 for(const [key,name] of [['paintDetail','paint-detail.png'],['bareDetail','bare-detail.png'],['microDetail','micro-detail.png']]){
  fetchImage(name).then(image=>{
   if(disposed||!texMap)return;
   texMap[key]=image;pendingTextures.add(key);
   if(ready&&renderer&&!bootFailed)applyPendingSettings();
  }).catch(()=>{});
 }
}
function attachCamera(){
 controls=ReactorCamera.attachControls(canvas,renderer.cameraRig,{getScene:()=>renderer.scene,
  getStates:()=>engine.states,getDragMode:()=>settings.interaction,
  onChange:()=>{lastActivity=performance.now();for(const key of ['overview','close','top'])$(key).classList.remove('selected');},
  onSelect:()=>{lastActivity=performance.now();}});
}
function medianNum(vals){
 const s=vals.slice().sort((a,b)=>a-b),m=s.length>>1;
 return s.length%2?s[m]:(s[m-1]+s[m])/2;
}
function pickBenchPreset(ms,testedQuality){
 const gpu=String(renderer?.info?.renderer||'');
 const devMem=typeof navigator!=='undefined'?Number(navigator.deviceMemory):0;
 if(mobile){
  if(hadContextLoss||renderer?.safeMobile)return{quality:'low',fps:30,note:'安全档'};
  const weakGpu=LOW_MOBILE_GPU.test(gpu);
  if(weakGpu||ms>24)return{quality:'low',fps:30,note:''};
  if(ms<=12.5&&!(devMem>0&&devMem<=4))return{quality:'medium',fps:60,note:'可试精细'};
  return{quality:'medium',fps:30,note:''};
 }
 if(testedQuality==='high'){
  if(ms<=15.5)return{quality:'high',fps:60,note:''};
  if(ms<=28)return{quality:'medium',fps:60,note:''};
  return{quality:'low',fps:30,note:''};
 }
 if(testedQuality==='medium'){
  if(ms<=10)return{quality:'high',fps:60,note:''};
  if(ms<=22)return{quality:'medium',fps:60,note:''};
  return{quality:'low',fps:30,note:''};
 }
 if(ms<=8)return{quality:'high',fps:60,note:''};
 if(ms<=16)return{quality:'medium',fps:60,note:''};
 return{quality:'low',fps:30,note:''};
}
async function runAutoBenchmark(manual=false){
 if(benchmarking||disposed||wallpaper||!ready||!renderer||contextLost||!canRender())return null;
 const gl=renderer.gl;
 if(!gl||typeof gl.readPixels!=='function'||gl.isContextLost?.())return null;
 if(mobile&&(hadContextLoss||renderer.safeMobile)){
  const preset={quality:'low',fps:30};
  benchDone=true;setOptions(preset);
  updateBenchInfo('安全档：节能 · 30 FPS');
  if(manual)notice('当前处于安全模式，已锁定节能 · 30 FPS。');
  return preset;
 }
 benchmarking=true;
 const btn=$('benchRun');if(btn)btn.disabled=true;
 updateBenchInfo('正在实测本机图形性能…');
 try{
  let testQuality=settings.quality;
  if(mobile&&testQuality!=='medium'){
   setOptions({quality:'medium'},true);
   applyPendingSettings();
   testQuality='medium';
  }
  const px=new Uint8Array(4),times=[],deadline=performance.now()+420;
  for(let i=0;i<7;i++){
   if(disposed||contextLost||!renderer||renderer.gl?.isContextLost?.()||!canRender())break;
   const t0=performance.now();
   draw();
   try{renderer.gl.readPixels(0,0,1,1,renderer.gl.RGBA,renderer.gl.UNSIGNED_BYTE,px);}catch(_){}
   const dt=performance.now()-t0;
   if(i>0)times.push(dt);
   if(performance.now()>=deadline)break;
   await new Promise(r=>setTimeout(r,0));
  }
  if(!times.length||disposed||contextLost||!renderer)return null;
  const ms=medianNum(times);
  const rec=pickBenchPreset(ms,testQuality);
  benchDone=true;
  if(mobile&&rec.quality!=='high'){lastSafeQuality=rec.quality;highTrialActive=false;highTrialMs=0;highTrialTick=0;clearGuard('high');}
  setOptions({quality:rec.quality,fps:rec.fps});
  if(renderer)renderer.setResolutionScale?.(1);
  const qName=QUALITY_LABELS[rec.quality]||rec.quality;
  const extra=rec.note?' · '+rec.note:'';
  const summary=(manual?'已匹配：':'自动匹配：')+qName+' · '+rec.fps+' FPS（'+ms.toFixed(1)+' ms'+extra+'）';
  updateBenchInfo(summary);
  if(manual)notice('性能实测完成（'+ms.toFixed(1)+' ms/帧），已切换为「'+qName+' · '+rec.fps+' FPS」。');
  return{...rec,ms};
 }catch(_){
  updateBenchInfo('当前：'+(QUALITY_LABELS[settings.quality]||settings.quality)+' · '+settings.fps+' FPS');
  return null;
 }finally{
  benchmarking=false;
  if(btn)btn.disabled=false;
 }
}
function initializeGraphics(){
 if(mobile&&hadContextLoss){
  if(settings.quality!=='low')settings.quality='low';
  currentLOD='low';
  if(mobileBaseTex&&texMap){texMap.albedo=mobileBaseTex.albedo;texMap.normal=mobileBaseTex.normal;}
  highMobileLoaded=false;highMobilePromise=null;
 }
 const scene=sceneFor(settings.density,currentLOD);
 if(!engine){
  const nextEngine=ReactorAudio.createEngine({channels:scene.channels});
  nextEngine.dynamics=new L.Dynamics(scene.channels,motionOptions());
  nextEngine.states=nextEngine.dynamics.states;
  const nextFFT=attract.on?new ReactorAudio.FFTAnalyzer(nextEngine.demoData.sampleRate):null;
  const nextAudioInput=new ReactorInput.AudioInput(nextEngine,{wallpaper,onChange:syncAudio,onNotice:notice});
  engine=nextEngine;previewFFT=nextFFT;audioInput=nextAudioInput;
  
 }
 engine.setParams(motionOptions());
 renderer=new ReactorRenderer(canvas,scene,REACTOR_TWIST_SHADERS,texMap,settings.quality,hadContextLoss?{safe:true}:undefined);
 if(savedRig)renderer.cameraRig=savedRig;
 renderer.setFrameRate(Math.min(settings.fps,hostFPS));renderer.setQuality(settings.quality);
 renderer.setResolutionScale?.(savedScale);
 attachCamera();layoutCanvas();
 if(!savedRig){view(pendingView||'overview');pendingView=null;renderer.cameraRig.setState(renderer.cameraRig.goal,{immediate:true});}
 else if(pendingView){const name=pendingView;pendingView=null;view(name);}
 cameraInitialized=true;
 updateCameraLock(!savedRig||restoreCameraPending);
 lockDirty=restoreCameraPending=renderSettingsDirty=resetResolution=false;
 const nextLOD=chooseLOD();
 if(nextLOD!==currentLOD){currentLOD=nextLOD;renderer.replaceScene(sceneFor(2121,currentLOD));}
 draw();
 if(renderer.gl?.isContextLost())throw new Error('图形设备暂不可用');
 pendingTextures.clear();
}
function boot(){
 if(disposed||ready||!canRender()){
  if(!disposed&&!ready&&!usableViewport())watchCanvasViewport();
  return Promise.resolve();
 }
 if(bootPromise)return bootPromise;
 restorePending=false;
 const generation=++bootGeneration;
 loaded=0;bootFailed=false;bootTerminal=false;showLoading('载入材质与机械结构…');
 const task=Promise.resolve().then(async()=>{
  try{
   if(!configurationLoaded){
    const prevGuard=readGuard();
    if(prevGuard&&prevGuard.stage){
     clearGuard();
     crashRecovered=String(prevGuard.stage);
     hadContextLoss=true;
     highVerified=false;benchDone=true;lastSafeQuality='low';
     settings.quality='low';settings.fps=30;
    }else if(!wallpaper){
     try{
      const saved=JSON.parse(localStorage.getItem(storageKey)||'{}');
      hasSavedConfig=Object.keys(saved).length>0;
      highVerified=saved.highOk===true;benchDone=saved.benchDone===true;
      for(const key of Object.keys(defaults))if(saved[key]!==undefined)settings[key]=saved[key];
     }catch(_){}
     if(mobile&&settings.quality==='high'&&!highVerified){
      unbrickedLegacyHigh=true;
      settings.quality='medium';
      settings.fps=Math.min(Number(settings.fps)||30,30);
     }
     lastSafeQuality=settings.quality==='high'?(mobile?'medium':'high'):settings.quality;
    }
    for(const key of ['mode','quality','environment'])if(query.has(key))settings[key]=query.get(key);
    setOptions({});
    let panelOpen=!mobile&&innerWidth>=1000;
    if(!mobile&&!wallpaper)try{const saved=localStorage.getItem('reactor-live-panel');if(saved!==null)panelOpen=saved==='1'&&innerWidth>=720;}catch(_){}
    $('panel').hidden=!panelOpen;$('toggle').setAttribute('aria-expanded',String(panelOpen));
    configurationLoaded=true;
   }
   await loadTextures(generation);
   if(disposed||generation!==bootGeneration)return;
   if(!canRender()){if(!usableViewport())watchCanvasViewport();return;}
   $('loadMessage').textContent='组装 2,121 个堆顶通道盖…';
   setGuard('boot');
   initializeGraphics();
   clearGuard('boot');
   syncUI();syncAudio();bindControls();
   ready=true;stableRenderMs=0;lastStableTick=performance.now();stopViewportWatch();
   document.body.dataset.ready='true';document.body.dataset.mode=settings.mode;
   $('loading').hidden=true;document.body.classList.remove('error');
   $('fullscreen').hidden=wallpaper||!document.fullscreenEnabled;
   lastDraw=lastUpdate=lastActivity=lastPointer=performance.now();
   if(contextAudio){audioInput.resumeFromReading(contextAudio,true);contextAudio=null;}
   window.ReactorStartup?.ready();
   emit('ready',{mobile,wallpaper,settings:{...settings},audio:audioInput.state,
    capabilities:window.ReactorUI?.capabilities?.()||{displayCapture:audioInput.canCapture}});
   syncMobileHighQuality();
   if(renderSettingsDirty)applyPendingSettings();
   scheduleFrame();loadDetails();
   updateBenchInfo((hadContextLoss?'安全模式：':'当前：')+(QUALITY_LABELS[settings.quality]||settings.quality)+' · '+settings.fps+' FPS');
   if(crashRecovered){
    notice(crashRecovered==='high'?'检测到上次高画质异常退出，已自动恢复安全节能画质。':'检测到上次启动异常退出，已自动恢复安全画质。');
    crashRecovered='';
   }else if(unbrickedLegacyHigh){
    notice('已将未验证的高画质重置为均衡档，避免设备白屏。');
    unbrickedLegacyHigh=false;
   }else if(!wallpaper&&!hadContextLoss&&!benchDone&&!hasSavedConfig&&!query.has('quality')){
    setTimeout(()=>{if(ready&&!disposed&&!contextLost)runAutoBenchmark(false);},80);
   }
  }catch(error){
   clearGuard('boot');
   if(disposed||generation!==bootGeneration)return;
   failStartup(error,'载入失败，正在重试…');
  }finally{
   if(bootPromise===task)bootPromise=null;
   if(generation!==bootGeneration&&!disposed&&!ready&&!contextLost&&!bootTerminal&&recoveryAttempts<MAX_RECOVERIES)queueBoot();
  }
 });
 bootPromise=task;
 return task;
}

// These listeners precede the first WebGL call, including failed constructors.
canvas.addEventListener('webglcontextlost',event=>{
 event.preventDefault();hadContextLoss=true;contextLost=true;ready=false;delete document.body.dataset.ready;
 highTrialActive=false;highTrialMs=0;highTrialTick=0;clearGuard();
 if(mobile){highVerified=false;lastSafeQuality='low';settings.quality='low';userQuality='low';save();updateBenchInfo('安全档：节能 · 30 FPS');}
 bootGeneration++;stableRenderMs=0;lastStableTick=0;restorePending=false;resetPerf();
 clearTimeout(bootTimer);bootTimer=0;clearTimeout(contextLossTimer);cancelFrame();
 contextAudio=audioInput?.pauseForReading();releaseRenderer(true);
 showLoading('图形设备暂停，等待恢复…');emit('context',{lost:true});
 contextLossTimer=setTimeout(()=>{
  contextLossTimer=0;
  if(!disposed&&contextLost)showLoading('图形设备长时间未恢复，请刷新页面',true,true);
 },12000);
});
canvas.addEventListener('webglcontextrestored',()=>{
 clearTimeout(contextLossTimer);contextLossTimer=0;
 contextLost=false;emit('context',{lost:false});
 if(disposed||bootTerminal)return;
 if(recoveryAttempts>=MAX_RECOVERIES){
  bootFailed=true;bootTerminal=true;restorePending=false;
  showLoading('图形设备反复重置，已暂停自动恢复。请重试。',true);
  return;
 }
 recoveryAttempts++;bootFailed=false;bootTerminal=false;restorePending=true;
 const startRestore=()=>{
  if(disposed||ready||contextLost||bootTerminal)return;
  if(!canRender()){if(!usableViewport())watchCanvasViewport();showLoading('载入材质与机械结构…',false);return;}
  boot();
 };
 if(bootPromise){bootPromise.finally(startRestore);return;}
 startRestore();
});
addEventListener('resize',()=>{
 layoutDirty=true;
 const preset=document.querySelector('.view-tools .selected');
 if(preset&&!pendingView)pendingView=preset.id;
 resumeRendering();
});
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){cancelFrame();return;}
 if(audioInput?.kind==='capture'&&!contextLost)audioInput.resumeCapture?.().finally(syncAudio);
 resumeRendering();
});
addEventListener('pagehide',event=>{
 clearGuard();
 cancelFrame();
 if(event.persisted){paused=true;pageAudio=audioInput?.pauseForReading();return;}
 disposed=true;ready=false;delete document.body.dataset.ready;bootGeneration++;clearTimeout(bootTimer);bootTimer=0;clearTimeout(contextLossTimer);contextLossTimer=0;
 for(const cancel of [...pendingLoads])cancel();
 stopViewportWatch();panelObserver?.disconnect();audioInput?.dispose();releaseRenderer(contextLost);cachedScenes.clear();
});
addEventListener('pageshow',event=>{
 if(!event.persisted)return;
 paused=false;
 if(!contextLost)audioInput?.resumeFromReading(pageAudio,pageAudio?.kind==='capture');
 pageAudio=null;resumeRendering();syncAudio();
});

window.wallpaperPropertyListener={
 applyUserProperties(p){
  const restoreCamera=!!p.cameraLocked && hostProps.cameraLocked===undefined;
  const q={};
  for(const k of Object.keys(defaults))if(p[k]&&p[k].value!==hostProps[k]){hostProps[k]=p[k].value;q[k]=p[k].value;}
  if(Object.keys(q).length)setOptions(q,false,restoreCamera);
  if(p.camera&&p.camera.value!==hostProps.camera){hostProps.camera=p.camera.value;view(p.camera.value);}
 },
 applyGeneralProperties(p){if(p.fps){hostFPS=L.clamp(+p.fps,1,240);applyPendingSettings();}},
 setPaused(value){
  paused=!!value;
  if(paused){cancelFrame();lastDraw=lastUpdate=performance.now();}
  else resumeRendering();
 }
};
if(wallpaper)window.wallpaperRegisterAudioListener(window.wallpaperAudioListener);
window.reactorLive={get ready(){return ready;},setOptions,stop,getStats(){return{contextLost,snowHeight,totalHeight:engine?.dynamics.totalHeight||0,totalExposedLength:engine?.dynamics.totalExposedLength||0,settings:{...settings},audio:engine?.getStats(),input:audioInput?.state,render:renderer&&{...renderer.getStats(),lod:currentLOD},gain:engine?.dynamics.gain,attract:attracting(),errors:[...errors]};}};
function bindControls(){
 if(controlsBound)return;
 controlsBound=true;
 addEventListener('reactor:toy',()=>syncAudio());
 for(const el of document.querySelectorAll('.ui')){
  el.addEventListener('pointerenter',()=>{uiHovered=true;},{passive:true});
  el.addEventListener('pointerleave',()=>{uiHovered=false;},{passive:true});
 }
 $('stop').onclick=()=>{stop();syncAudio();};$('local').onclick=()=>{audioInput.unlock();$('audioFile').click();};$('audioFile').onchange=async e=>{const file=e.target.files[0];e.target.value='';if(file){attract.on=false;await audioInput.loadFile(file);}};
 $('listen').onclick=async()=>{if(audioInput.kind==='capture'){stop();syncAudio();return;}attract.on=false;audioInput.unlock();if(!wallpaper&&audioInput.captureMode==='display')notice('监听浏览器声音请选择“标签页”；监听桌面软件请选择“整个屏幕”并勾选共享系统音频。');await audioInput.listen();};
 $('playPause').onclick=()=>audioInput.togglePlayback();
 $('loop').onclick=()=>audioInput.setLoop(!audioInput.loop);
 const applySeek=()=>{const dur=audioInput.progress.duration;if(dur>0){const t=(+$('seek').value/1000)*dur;$('seek').style.setProperty('--seek',(+$('seek').value/10).toFixed(1)+'%');$('timeOut').textContent=fmtTime(t)+' / '+fmtTime(dur);audioInput.seek(t);}};
 $('seek').addEventListener('pointerdown',()=>{seeking=true;});
 $('seek').addEventListener('input',applySeek);
 $('seek').addEventListener('change',()=>{applySeek();seeking=false;});
 addEventListener('pointerup',()=>{if(seeking)seeking=false;},{passive:true});
 for(const b of document.querySelectorAll('button[data-mode]'))b.onclick=()=>{setOptions({mode:b.dataset.mode});document.body.dataset.mode=settings.mode;syncAudio();};
 for(const b of document.querySelectorAll('[data-env]'))b.onclick=()=>setOptions({environment:b.dataset.env});
 for(const k of Object.keys(defaults)){const el=$(k);if(el)el.oninput=()=>setOptions({[k]:el.type==='checkbox'?el.checked:k==='orbit'?+el.value:el.tagName==='SELECT'?el.value:+el.value});}
 for(const b of document.querySelectorAll('[data-drag-mode]'))b.onclick=()=>setOptions({interaction:b.dataset.dragMode});
 $('cameraHome').onclick=()=>view('overview');for(const [id,delta] of [['cameraIn',-120],['cameraOut',120]])$(id).onclick=()=>{if(settings.cameraLocked)return;renderer.cameraRig.dolly(delta);lastActivity=performance.now();for(const key of ['overview','close','top'])$(key).classList.remove('selected');};
 $('overview').onclick=()=>view('overview');$('close').onclick=()=>view('close');$('top').onclick=()=>view('top');$('defaults').onclick=()=>{highVerified=false;lastSafeQuality=defaults.quality;if(typeof clearGuard==='function')clearGuard();setOptions({...defaults});document.body.dataset.mode=settings.mode;syncAudio();};$('toggle').onclick=()=>panel($('panel').hidden,true);$('fullscreen').onclick=toggleFullscreen;if($('benchRun'))$('benchRun').onclick=()=>{if(typeof runAutoBenchmark==='function')runAutoBenchmark(true);};
 document.addEventListener('fullscreenchange',()=>{const on=!!document.fullscreenElement;$('fullscreen').setAttribute('aria-label',on?'退出全屏':'全屏观看');$('fullscreen').title=on?'退出全屏（F）':'全屏观看（F）';});
 for(const type of ['pointermove','pointerdown','wheel','touchstart'])addEventListener(type,wake,{passive:true});
 addEventListener('keydown',e=>{if(contextLost)return;wake();if(e.target.matches?.('input,select,textarea')||e.ctrlKey||e.metaKey||e.altKey)return;
  if(e.code==='KeyH'){document.body.classList.toggle(wallpaper?'show-ui':'clean');layoutCanvas();const preset=document.querySelector('.view-tools .selected');if(preset)view(preset.id);}
  else if(e.code==='KeyF'&&!wallpaper)toggleFullscreen();
  else if(e.code==='Space'&&!e.target.matches?.('button')&&audioInput.kind==='file'){e.preventDefault();audioInput.togglePlayback();}
  else if(e.code==='Home'){e.preventDefault();view('overview');}
  else if(e.code==='Digit1')view('overview');else if(e.code==='Digit2')view('close');else if(e.code==='Digit3')view('top');
  else if(e.code==='Escape'&&!$('panel').hidden)panel(false,true);});
 let panelSize='';
 if(typeof ResizeObserver==='function'){panelObserver=new ResizeObserver(()=>{const r=$('panel').getBoundingClientRect(),key=[r.width,r.height,$('panel').hidden].join(':');if(key===panelSize)return;panelSize=key;layoutCanvas();const preset=document.querySelector('.view-tools .selected');if(preset)view(preset.id);});panelObserver.observe($('panel'));}
 if(!wallpaper){
  const hasFiles=e=>[...(e.dataTransfer?.types||[])].includes('Files');
  addEventListener('dragenter',e=>{if(!hasFiles(e))return;e.preventDefault();dragDepth++;$('dropHint').hidden=false;});
  addEventListener('dragover',e=>{if(hasFiles(e)){e.preventDefault();e.dataTransfer.dropEffect='copy';}});
  addEventListener('dragleave',e=>{if(!hasFiles(e))return;dragDepth=Math.max(0,dragDepth-1);if(!dragDepth)$('dropHint').hidden=true;});
  addEventListener('drop',async e=>{if(!hasFiles(e))return;e.preventDefault();dragDepth=0;$('dropHint').hidden=true;const file=e.dataTransfer.files[0];if(file){attract.on=false;await audioInput.loadFile(file);}});
 }

}

window.ReactorStartup?.runtimeStarted();
boot();
})();
