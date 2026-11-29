(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.ReactorInput=factory();})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
// A local transport adapter. It never uploads files, records a screen or
// routes captured system audio back to the speakers.
class AudioInput {
 constructor(engine,options={}){
  this.engine=engine;this.env=options.env||globalThis;this.host=!!options.wallpaper;
  this.onChange=options.onChange||(()=>{});this.onNotice=options.onNotice||(()=>{});
  this.kind=this.host?'wallpaper':'idle';this.name='';this.pending=false;this.generation=0;
  this.context=null;this.media=null;this.midi=null;this.silentVideoTimer=0;this.resumingCapture=false;this.stream=null;this.sink=null;this.buffer=null;this.source=null;this.analyser=null;this.gain=null;this.url=null;
  this.loop=true;this.lastHostFeed=0;this.reading=false;
  this.captureStartedAt=0;this.captureHeard=false;this.captureHinted=false;
  this.hostEnvelope=0;this.hostGain=1;this.hostActive=false;this.hostSilentFor=0;
  this.zero=new Float32Array(64);this.samples=new Float32Array(4096);this.fft=null;
 }
 get toyFramed(){
  const topLevel=!!(this.env.self&&this.env.parent&&this.env.parent===this.env.self);
  return !(topLevel&&this.env.ReactorToy?.framed===false);
 }
 get captureBlocked(){
  if(this.kind!=='capture'||this.reading)return false;
  const stalled=this.captureStartedAt>0&&Date.now()-this.captureStartedAt>800;
  if(this.context&&this.context.state!=='running')return stalled;
  return stalled&&!!this.sink?.paused;
 }
 get captureMode(){
  if(this.host)return'host';
  if(this.toyFramed&&(this.env.ReactorToy?.native||typeof this.env.toy?.requestMicrophone==='function'))return this.env.ReactorToy?.micSupported===false?'none':'mic';
  if(!this.env.ReactorDevice?.mobile&&this.env.isSecureContext&&this.env.navigator?.mediaDevices?.getDisplayMedia)return'display';
  if(this.env.isSecureContext&&this.env.navigator?.mediaDevices?.getUserMedia)return'mic';
  return'none';
 }
 get canCapture(){return this.captureMode!=='none';}
 get fileLabel(){return this.env.ReactorDevice?.mobile?'打开音乐':'本地音频';}
 get paused(){return this.kind==='file'?(this.midi?this.midi.paused:!!this.media?.paused):this.kind==='demo'?this.context?.state==='suspended':false;}
 get progress(){
  if(this.kind==='file'&&this.midi)return{currentTime:this.midi.currentTime,duration:this.midi.duration,loop:this.loop};
  const m=this.media,cur=this.kind==='file'&&m&&Number.isFinite(m.currentTime)?m.currentTime:0;
  const dur=this.kind==='file'&&m&&Number.isFinite(m.duration)&&m.duration>0?m.duration:0;
  return{currentTime:cur,duration:dur,loop:this.loop};
 }
 get state(){return{kind:this.kind,name:this.name,pending:this.pending,paused:this.paused,canCapture:this.canCapture,captureMode:this.captureMode,loop:this.loop};}
 changed(){this.onChange(this.state);}
 setLoop(on){this.loop=!!on;if(this.media)this.media.loop=this.loop;if(this.midi)this.midi.loop=this.loop;this.changed();}
 seek(seconds){if(this.kind==='file'&&Number.isFinite(+seconds)){if(this.midi){this.midi.seek(+seconds);this.changed();return;}if(this.media){try{const dur=Number.isFinite(this.media.duration)?this.media.duration:Infinity;this.media.currentTime=Math.max(0,Math.min(dur,+seconds));}catch(_){}}}}
 // Call synchronously inside a click gesture before async getDisplayMedia()
 // so the AudioContext is unlocked while transient user activation is active.
 createContext(C){
  const context=new C();
  context.onstatechange=()=>{if(this.context!==context)return;if((context.state==='interrupted'||context.state==='suspended')&&!this.reading&&this.kind==='file'&&!this.pending){this.media?.pause();this.midi?.pause();this.changed();}else if(this.kind==='capture'&&!this.reading)this.changed();};
  return context;
 }
 unlock(){
  const C=this.env.AudioContext||this.env.webkitAudioContext;
  if(!C)return;
  try{
   if(!this.context||this.context.state==='closed')this.context=this.createContext(C);
   if(!this.reading&&(this.context.state==='suspended'||this.context.state==='interrupted'))this.context.resume().catch(()=>{});
  }catch(_){}
 }
 resumeCapture(){
  if(this.kind!=='capture'||this.reading)return Promise.resolve();
  const tasks=[];
  if(this.context&&(this.context.state==='suspended'||this.context.state==='interrupted'))tasks.push(Promise.resolve(this.context.resume()).catch(()=>{}));
  if(this.sink&&this.sink.paused)tasks.push(Promise.resolve(this.sink.play()).catch(()=>{}));
  return tasks.length?Promise.all(tasks).finally(()=>{if(this.kind==='capture')this.changed();}):Promise.resolve();
 }
 stopStream(stream){
  if(!stream)return;
  for(const track of stream.getTracks?.()||[])track.stop();
  try{this.env.toy?.stopMedia?.(stream)?.catch?.(()=>{});}catch(_){}
 }
 clear(keepContextRunning=false){
  const media=this.media,midi=this.midi,stream=this.stream,sink=this.sink,buffer=this.buffer;this.media=this.midi=this.stream=this.sink=this.buffer=null;this.lastHostFeed=0;
  if(this.silentVideoTimer){clearTimeout(this.silentVideoTimer);this.silentVideoTimer=0;}
  this.captureStartedAt=0;this.captureHeard=false;this.captureHinted=false;
  this.hostEnvelope=0;this.hostGain=1;this.hostActive=false;this.hostSilentFor=0;
  if(media){media.pause();media.removeAttribute('src');media.load();}
  if(midi){try{midi.dispose();}catch(_){}}
  if(sink){try{sink.pause();sink.srcObject=null;}catch(_){}}
  this.stopStream(stream);
  if(buffer){buffer.onended=null;try{buffer.stop();}catch(_){}}
  for(const node of [this.source,this.analyser,this.gain]){try{node?.disconnect();}catch(_){}}
  this.source=this.analyser=this.gain=null;
  if(this.url){this.env.URL.revokeObjectURL(this.url);this.url=null;}
  this.engine.stop();if(!keepContextRunning&&this.context?.state==='running')this.context.suspend().catch(()=>{});
 }
 stop(keepContextRunning=false){this.generation++;this.clear(keepContextRunning);this.kind='idle';this.name='';this.pending=false;this.changed();}
 useSystem(){this.stop();if(this.host){this.kind='wallpaper';this.changed();}}
 // type: 'media' (local file, audible), 'stream' (captured, analysed only) or 'buffer' (demo, audible).
 async graph(source,type,token){
  const C=this.env.AudioContext||this.env.webkitAudioContext;
  if(!this.context||this.context.state==='closed')this.context=this.createContext(C);
  if(this.context.state!=='running'){
   await Promise.race([Promise.resolve(this.context.resume()).catch(()=>{}),new Promise(r=>setTimeout(r,300))]);
  }
  if(token!==this.generation)return false;
  // The analyser window equals the FFT window, so each analysis sees the newest
  // 4096 samples. An 8192 window fed only its oldest half to the 4096-point
  // FFT, which drew the music about 85 ms behind what the viewer hears.
  const fftSize=type==='stream'?2048:4096;
  this.analyser=this.context.createAnalyser();this.analyser.fftSize=fftSize;this.analyser.smoothingTimeConstant=0;
  if(this.samples.length!==fftSize)this.samples=new Float32Array(fftSize);
  this.gain=this.context.createGain();this.gain.gain.value=type==='stream'?0:0.85;
  if(type==='buffer'){const node=this.context.createBufferSource();node.buffer=source;this.buffer=node;this.source=node;}
  else if(type==='media'){this.source=this.context.createMediaElementSource(source);}
  else if(type==='midi'){this.source=source.output;}
  else{
   const audioTracks=source.getAudioTracks?.()||[];
   const hasVideo=(source.getVideoTracks?.()||[]).length>0||(source.getTracks?.().some(t=>t.kind==='video')||false);
   const audioStream=hasVideo&&typeof this.env.MediaStream==='function'&&audioTracks.length?new this.env.MediaStream(audioTracks):source;
   this.source=this.context.createMediaStreamSource(audioStream);
   // Chromium quirk (crbug.com/933677): a captured MediaStream may not pump
   // audio buffers into Web Audio unless also bound to a muted HTMLAudioElement.
   if(typeof this.env.HTMLAudioElement!=='undefined'&&typeof this.env.Audio==='function'){
    try{
     const sink=new this.env.Audio();sink.muted=true;sink.volume=0;sink.autoplay=true;sink.playsInline=true;sink.setAttribute?.('playsinline','');sink.srcObject=audioStream;
     sink.addEventListener?.('play',()=>{if(this.sink===sink&&this.kind==='capture')this.changed();});
     this.sink=sink;Promise.resolve(sink.play()).catch(()=>{});
    }catch(_){}
   }
  }
  this.source.connect(this.analyser);this.analyser.connect(this.gain);this.gain.connect(this.context.destination);
  this.fft=new this.env.ReactorAudio.FFTAnalyzer(this.context.sampleRate,fftSize);return true;
 }
 async loadFile(file){
  if(!file)return;
  const name=String(file.name||''),type=String(file.type||'');
  const isMidi=/\.(mid|midi)$/i.test(name)||/^audio\/(?:x-|sp-)?midi$/i.test(type);
  if(isMidi){
   if(Number.isFinite(file.size)&&file.size>16*1024*1024){this.onNotice('MIDI 文件超过 16 MB 上限，无法加载。');return false;}
   const MidiMod=this.env.ReactorMidi||(typeof require==='function'?(()=>{try{return require('./midi-player.js');}catch(_){return null;}})():null);
   if(!MidiMod){this.onNotice('当前页面未加载 MIDI 解析组件，请刷新重试。');return false;}
   this.unlock();this.stop(true);const token=this.generation;this.pending=true;this.name=name||'MIDI 文件';this.changed();
   let player=null;
   try{
    const buf=await file.arrayBuffer();
    if(token!==this.generation)return false;
    const parsed=MidiMod.parseMidi(buf);
    const C=this.env.AudioContext||this.env.webkitAudioContext;
    if(!C)throw new Error('当前浏览器不支持 Web Audio。');
    if(!this.context||this.context.state==='closed')this.context=this.createContext(C);
    player=new MidiMod.MidiPlayer(this.context,parsed,{
     mobile:!!this.env.ReactorDevice?.mobile,
     loop:this.loop,
     onEnded:()=>{if(token===this.generation&&this.midi===player&&!this.loop){this.stop();this.onNotice('播放结束，可再次点击“'+this.fileLabel+'”。');}},
    });
    if(!await this.graph(player,'midi',token)){player.dispose();return false;}
    if(token!==this.generation){player.dispose();return false;}
    this.midi=player;this.kind='file';this.pending=false;
    if(this.reading){
     player.pause();
     this.context.suspend().catch(()=>{});
     this.changed();
    }else{
     if(this.context.state==='suspended'||this.context.state==='interrupted'){
      await Promise.race([Promise.resolve(this.context.resume()).catch(()=>{}),new Promise(r=>setTimeout(r,300))]);
     }
     if(token!==this.generation||this.midi!==player){player.dispose();return false;}
     if(this.context.state&&this.context.state!=='running'){
      player.pause();
      this.changed();
      this.onNotice('文件已打开，点击“继续”开始播放。');
      return true;
     }
     player.play();
     this.changed();
    }
    if(parsed.thinned)this.onNotice('音符极其密集，已自动优化复音以保证流畅播放。');
    return true;
   }catch(error){
    player?.dispose();
    if(this.midi===player)this.midi=null;
    if(token!==this.generation)return false;
    this.stop();
    const msg=error?.message||'';
    this.onNotice(/MIDI|音符|16 MB/.test(msg)?msg:'无法解析或播放这个 MIDI 文件。');
    return false;
   }
  }
  const supportedMedia=/^(?:audio|video)\//.test(type)||/\.(?:mp3|wav|flac|ogg|oga|m4a|aac|opus|webm|mp4|m4v|mov|mkv|3gp)$/i.test(name);
  if((type||name)&&!supportedMedia){this.onNotice('“'+name+'”不是支持的媒体文件，请选择 MP3、WAV、FLAC、MIDI 或 MP4/WebM 视频文件。');return false;}
  const isVideo=(type&&/^video\//.test(type))||/\.(?:mp4|m4v|mov|mkv|3gp)$/i.test(name)||(/\.webm$/i.test(name)&&!/^audio\//.test(type));
  this.unlock();this.stop(true);const token=this.generation;this.pending=true;this.name=name;this.changed();
  let media=null,noMetaAudio=false,silentWarned=false;
  const warnSilent=()=>{
   if(silentWarned||token!==this.generation||this.media!==media)return;
   silentWarned=true;
   this.onNotice('这个视频文件似乎没有音轨，请换一个包含声音的视频或音频文件。');
  };
  const armVideoDecodeCheck=()=>{
   if(silentWarned||!isVideo)return;
   if(this.silentVideoTimer)clearTimeout(this.silentVideoTimer);
   this.silentVideoTimer=setTimeout(()=>{
    this.silentVideoTimer=0;
    if(token!==this.generation||this.media!==media||media.paused||this.reading)return;
    if(media.readyState>=2&&media.currentTime>1.0&&media.webkitAudioDecodedByteCount===0)warnSilent();
   },2000);
  };
  try{
   media=isVideo&&typeof this.env.document?.createElement==='function'?this.env.document.createElement('video'):new this.env.Audio();
   this.media=media;media.preload='metadata';media.loop=this.loop;
   this.url=this.env.URL.createObjectURL(file);media.src=this.url;
   for(const event of ['pause','play'])media.addEventListener(event,()=>{if(token===this.generation&&this.kind==='file')this.changed();});
   media.addEventListener('ended',()=>{if(token===this.generation&&!this.loop){this.stop();this.onNotice('播放结束，可再次点击“'+this.fileLabel+'”。');}});
   media.addEventListener('error',()=>{if(token===this.generation){this.stop();this.onNotice(isVideo?'无法解析这个视频文件的音轨，请换用 MP4、WebM 或常见音频格式。':'无法播放这个文件，请换用 MP3、WAV 或浏览器支持的格式。');}});
   if(isVideo){
    media.playsInline=true;media.setAttribute?.('playsinline','');
    media.addEventListener?.('loadedmetadata',()=>{
     if(token!==this.generation||this.media!==media)return;
     if((media.audioTracks&&media.audioTracks.length===0)||media.mozHasAudio===false){
      noMetaAudio=true;
      if(this.kind==='file'&&!this.pending)warnSilent();
     }
    });
    media.addEventListener?.('playing',armVideoDecodeCheck);
    media.addEventListener?.('pause',()=>{if(this.silentVideoTimer){clearTimeout(this.silentVideoTimer);this.silentVideoTimer=0;}});
   }
   const playing=Promise.resolve(media.play());playing.catch(()=>{});
   if(!await this.graph(media,'media',token))return false;
   await playing;
   if(token!==this.generation){media.pause();return false;}
   this.kind='file';this.pending=false;
   if(this.reading){media.pause();this.context.suspend().catch(()=>{});this.changed();}
   else if(this.context.state&&this.context.state!=='running'){
    media.pause();this.changed();
    this.onNotice('文件已打开，点击“继续”开始播放。');
   }else{
    this.changed();
    if(isVideo&&noMetaAudio)warnSilent();
   }
   return true;
  }catch(error){
   if(token!==this.generation)return false;
   if(error?.name==='NotAllowedError'||(this.reading&&error?.name==='AbortError')){
    this.kind='file';this.pending=false;media?.pause();this.changed();
    if(!this.reading)this.onNotice('文件已打开，点击“继续”开始播放。');
    return true;
   }
   this.stop();
   this.onNotice(isVideo?'无法播放这个视频文件的音轨。':'无法播放这个音频文件。');
   return false;
  }
 }
 async playDemo(){
  const data=this.engine.demoData||this.env.ReactorAudio.generateDemo();
  this.stop(true);const token=this.generation;this.pending=true;this.name='原创演示音轨';this.changed();
  try{
   const C=this.env.AudioContext||this.env.webkitAudioContext;
   if(!this.context||this.context.state==='closed')this.context=this.createContext(C);
   const buffer=this.context.createBuffer(2,data.left.length,data.sampleRate);buffer.copyToChannel(data.left,0);buffer.copyToChannel(data.right,1);
   if(!await this.graph(buffer,'buffer',token))return false;
   const node=this.buffer;node.onended=()=>{if(token===this.generation&&this.buffer===node){this.stop();}};
   node.start();this.kind='demo';this.pending=false;if(this.reading)this.context.suspend().catch(()=>{});this.changed();return true;
  }catch(error){if(token!==this.generation)return false;this.stop();this.onNotice('无法播放演示音轨。');return false;}
 }
 async attachStream(stream,label,token){
  this.stream=stream;
  for(const track of stream.getTracks())track.addEventListener('ended',()=>{if(this.stream===stream){this.stop();this.onNotice('监听已结束');}});
  if(!await this.graph(stream,'stream',token))return false;
  this.captureStartedAt=Date.now();this.captureHeard=false;this.captureHinted=false;
  if(this.reading)await this.context.suspend();
  if(token!==this.generation)return false;
  this.kind='capture';this.name=label;this.pending=false;this.changed();return true;
 }
 async listen(){
  if(this.host){this.useSystem();return true;}
  const mode=this.captureMode;
  if(mode==='none'){this.onNotice('当前环境不支持监听声音，请点击“'+this.fileLabel+'”播放音频文件。');return false;}
  if(mode==='mic'){
   const toyApi=this.env.toy,toyEnv=this.env.ReactorToy;
   const useToy=this.toyFramed&&(toyEnv?.native||typeof toyApi?.requestMicrophone==='function');
   if(useToy&&typeof toyApi?.requestMicrophone!=='function'){
    this.onNotice(toyEnv.ready?'当前环境暂不支持麦克风监听，请点击“'+this.fileLabel+'”。':'正在初始化麦克风组件，请稍候再试。');
    return false;
   }
   this.stop(true);const token=this.generation;this.pending=true;this.changed();
   try{
    // Call synchronously inside the click handler so Toy SDK and browsers keep transient user activation.
    const request=useToy
     ?toyApi.requestMicrophone()
     :this.env.navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}}).catch(err=>(err?.name==='OverconstrainedError'||err?.name==='TypeError')?this.env.navigator.mediaDevices.getUserMedia({audio:true}):Promise.reject(err));
    const stream=await request;
    if(token!==this.generation){this.stopStream(stream);return false;}
    if(!stream?.getAudioTracks?.().length){
     this.stopStream(stream);this.stop();
     this.onNotice('未检测到可用麦克风音轨，请检查权限或点击“'+this.fileLabel+'”。');
     return false;
    }
    return await this.attachStream(stream,'麦克风监听',token);
   }catch(error){
    if(token!==this.generation)return false;this.stop();
    if(error?.name==='ToyError'){
     const userAct=error.type==='unsupported'&&/user activation/i.test(String(error.message||''));
     const byType={
      user_denied:'未获得麦克风权限，请在 B 站或系统设置中允许麦克风访问，或点击“'+this.fileLabel+'”。',
      denied:'未获得麦克风权限，请在 B 站或系统设置中允许麦克风访问，或点击“'+this.fileLabel+'”。',
      timeout:'麦克风连接超时，请重试或点击“'+this.fileLabel+'”。',
      request_timeout:'麦克风连接超时，请重试或点击“'+this.fileLabel+'”。',
      unsupported:userAct?'请直接点击“麦克风”按钮重试，或点击“'+this.fileLabel+'”。':'当前客户端暂不支持麦克风监听，请升级客户端或点击“'+this.fileLabel+'”。',
      no_media_flow:'麦克风音频流未就绪，请检查系统麦克风权限或重试。',
      ice_timeout:'麦克风音频通道连接失败（开启 VPN/代理或网络受限时常见），请关闭代理后重试，或点击“'+this.fileLabel+'”。',
      no_candidate:'麦克风音频通道连接失败（开启 VPN/代理或网络受限时常见），请关闭代理后重试，或点击“'+this.fileLabel+'”。',
      ice_failed:'麦克风音频通道连接失败（开启 VPN/代理或网络受限时常见），请关闭代理后重试，或点击“'+this.fileLabel+'”。',
      candidate_error:'麦克风音频通道连接失败（开启 VPN/代理或网络受限时常见），请关闭代理后重试，或点击“'+this.fileLabel+'”。'
     };
     this.onNotice(byType[error.relayReason]||byType[error.type]||'未能开启麦克风监听，请重试或点击“'+this.fileLabel+'”。');
    }else if(error?.name==='NotAllowedError'||error?.name==='PermissionDeniedError'){
     this.onNotice('未获得麦克风权限，请在浏览器或系统设置中允许访问，或点击“'+this.fileLabel+'”。');
    }else if(error?.name!=='AbortError'){
     this.onNotice('未能开启麦克风监听，请重试或点击“'+this.fileLabel+'”。');
    }
    return false;
   }
  }
  this.stop(true);const token=this.generation,startedAt=Date.now();this.pending=true;this.changed();
  try{
   let captureController;
   if(typeof this.env.CaptureController==='function'){
    try{captureController=new this.env.CaptureController();captureController.setFocusBehavior?.('no-focus-change');}catch(_){}
   }
   const constraints={
    video:true,
    audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false,suppressLocalAudioPlayback:false},
    systemAudio:'include',
    selfBrowserSurface:'include',
    surfaceSwitching:'include',
    preferCurrentTab:false
   };
   if(captureController)constraints.controller=captureController;
   // Call directly in the click handler: display capture needs user activation.
   const stream=await this.env.navigator.mediaDevices.getDisplayMedia(constraints);
   if(token!==this.generation){this.stopStream(stream);return false;}
   if(!stream.getAudioTracks().length){
    this.stopStream(stream);this.stop();
    this.onNotice('未收到共享音频：浏览器“窗口”模式不支持传声，请选择“标签页”（监听网页声音）或“整个屏幕”（监听桌面声音），并勾选左下角“同时共享音频”。');
    return false;
   }
   return await this.attachStream(stream,'系统／标签页声音',token);
  }catch(error){
   if(token!==this.generation)return false;this.stop();
   const embedded=this.env.top&&this.env.self&&this.env.top!==this.env.self&&Date.now()-startedAt<120;
   if(embedded)this.onNotice('当前内嵌窗口限制了系统声音捕获，请点击“'+this.fileLabel+'”或在新窗口中打开。');
   else if(error.name!=='NotAllowedError'&&error.name!=='AbortError')this.onNotice('未能开始监听，可重试或点击“'+this.fileLabel+'”。');
   return false;
  }
 }
 async togglePlayback(){
  const token=this.generation,targetMidi=this.midi,targetMedia=this.media;
  try{
   if(this.kind==='file'&&targetMidi){
    if(targetMidi.paused){
     await Promise.resolve(this.context.resume());
     if(token!==this.generation||this.midi!==targetMidi||this.context.state!=='running')return;
     targetMidi.play();
    }else targetMidi.pause();
   }else if(this.kind==='file'&&targetMedia){
    if(targetMedia.paused){
     await Promise.all([this.context.resume(),targetMedia.play()]);
     if(token!==this.generation||this.media!==targetMedia){targetMedia.pause();return;}
    }else targetMedia.pause();
   }else if(this.kind==='demo'&&this.context){
    if(this.context.state==='suspended')await this.context.resume();else await this.context.suspend();
    if(token!==this.generation)return;
   }else return;
   this.changed();
  }catch(_){if(token===this.generation)this.onNotice('播放已暂停，请再次点击播放。');}
 }
 pauseForReading(){
  const snapshot={kind:this.kind,wasPlaying:(this.kind==='file'||this.kind==='demo')&&!this.paused,generation:this.generation};
  this.reading=true;this.media?.pause();this.midi?.pause();if(this.context?.state==='running')this.context.suspend().catch(()=>{});this.changed();return snapshot;
 }
 async resumeFromReading(snapshot,resume=true){
  this.reading=false;if(!resume||!snapshot||snapshot.generation!==this.generation)return false;
  const token=snapshot.generation,targetMidi=this.midi,targetMedia=this.media;
  try{
   if(snapshot.kind==='file'&&snapshot.wasPlaying&&targetMidi){
    await Promise.resolve(this.context.resume());
    if(token!==this.generation||this.midi!==targetMidi)return false;
    targetMidi.play();this.changed();return true;
   }
   if(snapshot.kind==='file'&&snapshot.wasPlaying&&targetMedia){
    await Promise.all([this.context.resume(),targetMedia.play()]);
    if(token!==this.generation||this.media!==targetMedia){targetMedia.pause();return false;}
    this.changed();return true;
   }
   if((snapshot.kind==='demo'&&snapshot.wasPlaying)||this.kind==='capture'){
    await this.context.resume();
    if(token!==this.generation)return false;
    if(this.sink&&this.sink.paused)Promise.resolve(this.sink.play()).catch(()=>{});
    this.changed();return true;
   }
  }catch(_){
   if(token===this.generation){
    if(this.media===targetMedia)targetMedia?.pause();
    if(this.midi===targetMidi)targetMidi?.pause();
    this.onNotice('点击“继续”恢复播放。');
   }
  }
  this.changed();return false;
 }
 sample(){
  if(this.reading)return;
  if(this.kind==='wallpaper'){if(this.lastHostFeed>0&&Date.now()-this.lastHostFeed>240){this.lastHostFeed=0;this.hostActive=false;this.engine.setSpectrum(this.zero);}return;}
  if(this.kind!=='file'&&this.kind!=='capture'&&this.kind!=='demo')return;
  if(this.kind==='capture'&&this.stream){
   const tracks=this.stream.getAudioTracks?.();
   if(tracks?.length&&tracks.every(t=>t.readyState==='ended')){this.stop();this.onNotice('监听已结束');return;}
  }
  if(this.kind==='capture'&&this.context&&(this.context.state==='suspended'||this.context.state==='interrupted')&&!this.resumingCapture){
   this.resumingCapture=true;
   Promise.resolve(this.context.resume()).catch(()=>{}).finally(()=>{this.resumingCapture=false;});
  }
  if(!this.analyser||this.context.state!=='running'||(this.kind==='file'&&this.paused)){
   if(this.kind==='capture'&&this.name==='麦克风监听'&&!this.captureHinted&&this.captureStartedAt>0&&Date.now()-this.captureStartedAt>1500){
    this.captureHinted=true;this.changed();
    this.onNotice('系统暂停了音频采集，轻点一下画面即可恢复麦克风收音。');
   }
   this.engine.setSpectrum(this.zero);return;
  }
  this.analyser.getFloatTimeDomainData(this.samples);
  let peak=0;for(const value of this.samples)peak=Math.max(peak,Math.abs(value));
  if(this.kind==='capture'&&this.name==='麦克风监听'){
   if(peak>=.0012){this.captureHeard=true;}
   else if(!this.captureHeard&&!this.captureHinted&&this.captureStartedAt>0&&Date.now()-this.captureStartedAt>3200){
    this.captureHinted=true;this.changed();
    this.onNotice(this.sink?.paused
     ?'音频流尚未激活，请轻点一下画面恢复麦克风收音；若仍无反应请断开蓝牙耳机或点击“'+this.fileLabel+'”。'
     :'未收到环境声音：连接蓝牙耳机时系统会切至通话麦且无法内录耳机音乐，请断开蓝牙耳机改用扬声器外放（或用另一台设备外放），也可点击“'+this.fileLabel+'”直接播放文件。');
   }
   if(peak>.00025){const boost=2.2;for(let i=0;i<this.samples.length;i++)this.samples[i]=Math.tanh(this.samples[i]*boost);peak=Math.tanh(peak*boost);}
  }
  this.engine.setSpectrum(peak<.0001?this.zero:this.fft.analyzeWindow(this.samples));
 }
 feedHost(values){
  if(this.kind!=='wallpaper')return;
  const now=Date.now(),dt=this.lastHostFeed?Math.max(1/240,Math.min(.1,(now-this.lastHostFeed)/1000)):1/60;
  this.lastHostFeed=now;
  const bands=new Float32Array(64);
  let bassPeak=0,peak=0;
  for(let i=0;i<64;i++){
   const left=Number.isFinite(+values?.[i])?Math.max(0,+values[i]):0,right=Number.isFinite(+values?.[i+64])?Math.max(0,+values[i+64]):0;
   const avg=Math.min(1,(left+right)*.5);
   bands[i]=avg;
   peak=Math.max(peak,avg);
   if(i<12&&avg>bassPeak)bassPeak=avg;
  }
  // Windows volume scales the host FFT. Normalize with one shared envelope,
  // preserving the spectrum's shape instead of leaving quiet bass below the
  // mechanical dead zone. Keep silence and the host noise floor seated.
  if(peak<=.001){
   this.hostSilentFor+=dt;if(this.hostSilentFor>.35)this.hostActive=false;
   this.engine.setSpectrum(this.zero);return;
  }
  this.hostSilentFor=0;
  if(!this.hostActive){this.hostEnvelope=peak;this.hostGain=Math.max(1,Math.min(48,.60/peak));this.hostActive=true;}
  else{
   this.hostEnvelope+=(peak-this.hostEnvelope)*(1-Math.exp(-dt/(peak>this.hostEnvelope?.045:.75)));
   const target=Math.max(1,Math.min(48,.60/Math.max(.0125,this.hostEnvelope)));
   this.hostGain+=(target-this.hostGain)*(1-Math.exp(-dt/(target<this.hostGain?.035:.25)));
  }
  this.hostGain=Math.min(this.hostGain,.98/peak);
  const noiseBlend=Math.max(0,Math.min(1,(peak-.001)/.002)),gain=this.hostGain*noiseBlend*noiseBlend*(3-2*noiseBlend);
  for(let i=0;i<64;i++)bands[i]=Math.min(1,bands[i]*gain);
  bassPeak*=gain;
  if(bassPeak>.001){
   for(let i=1;i<64;i++){
    const avg=bands[i],rolloff=Math.max(0,1-avg/bassPeak);
    if(rolloff>.01){const tilt=1+(i/63)*1.15*rolloff;bands[i]=Math.min(1,avg*tilt);}
   }
  }
  this.engine.setSpectrum(bands);
 }
 async dispose(){this.stop();if(this.context&&this.context.state!=='closed')await this.context.close();}
}
return{AudioInput};
});
