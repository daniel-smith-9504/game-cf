(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const song = window.frogSong;
  const freeKeys = 3;
  const performanceIdleMs = 30000;
  const names = ['奶蛙', '丹尼尔', '冰冰冰', '大狗', '蛋仔', '希儿', '红狼', '无名', '蚊子', 'man', '鹰哥'];
  const shortcuts = '1234567890-';
  const colors = ['#b1d299', '#d6b5d3', '#a6cfe1', '#dbbc94', '#9ecdb0', '#d3b7c5', '#a8b5bc', '#a5bda0', '#dbd699', '#c8bbac', '#dea99b'];
  const glyphs = {
    play:'<path d="m8 5 11 7-11 7z" fill="currentColor"/>',
    pause:'<path d="M8 5v14m8-14v14" stroke-width="4"/>',
    restart:'<path d="M4 11a8 8 0 1 1 1 6M4 5v6h6"/>',
    volume:'<path d="M3 9h4l5-4v14l-5-4H3zM16 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',
    muted:'<path d="M3 9h4l5-4v14l-5-4H3zm13 1 5 5m0-5-5 5"/>',
    keyboard:'<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M5 9h1m3 0h1m3 0h1m3 0h1M5 12h1m3 0h1m3 0h1m3 0h1m-10 4h8"/>',
    lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2"/>',
    unlocked:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 7.6-1.7M12 15v2"/>',
    share:'<path d="M12 15V3m-4 4 4-4 4 4M6 11H4v9h16v-9h-2"/>'
  };
  function icon(el, type) {
    el.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">'+glyphs[type]+'</svg>';
  }
  document.querySelectorAll('[data-icon]').forEach(el=>icon(el,el.dataset.icon));
  const logo = $('logo').getContext('2d');
  const pixels = ['   ###   ###   ','  #ggg###ggg#  ','  #g#ggggg#g#  ',' ##ggggggggg## ','#ggggggggggggg#','#gg#ggggggg#gg#',' #gg#######gg# ','  ##ggggggg##  ','    #######    '];
  pixels.forEach((row,y)=>[...row].forEach((p,x)=>{
    if(p===' ') return;
    logo.fillStyle = p==='#' ? '#2b402f' : '#b7dc89';
    logo.fillRect(x*2,3+y*2,2,2);
  }));

  const keys = names.map((name, index) => {
    const key = document.createElement('button');
    key.type='button'; key.className='key'; key.style.setProperty('--tint',colors[index]);
    key.setAttribute('aria-label',name+'，快捷键 '+shortcuts[index]);
    key.innerHTML='<span class="frog-wrap"><img alt="" draggable="false" src="assets/frog-'+index+'.webp"></span><span class="key-name"></span><span class="cap"></span>';
    key.querySelector('.key-name').textContent=name;
    key.querySelector('.cap').textContent=shortcuts[index]==='-'?'−':shortcuts[index];
    if(index>=freeKeys){
      const lock=document.createElement('span');
      lock.className='icon key-lock';
      icon(lock,'lock');
      key.append(lock);
    }
    key.addEventListener('pointerdown',e=>{if(e.button===0){e.preventDefault(); manual(index);}});
    key.addEventListener('click',e=>{if(e.detail===0 || !window.PointerEvent) manual(index);});
    $('keys').append(key);
    return key;
  });
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const hitTimers = [], jumps = [];
  let cursor=0, selected=0, muted=false, demo=false, timer=0, generation=0;
  let queuedKey=null;
  let nextAllowed=0, beatTimer=0, beatAnimation;
  let ctx, master, resuming;
  let lastGatedPlay=-Infinity;
  let gateOpened=false, away=false;
  let newTake=false;
  let friendPlayback=null;
  const unlockDialog=$('unlock');
  const gate=window.createFrogToyGate(renderGate);
  const share=window.createFrogShare({
    songLength:song.length,keyCount:names.length,
    pauseGame:pausePlayback,playFriend,stopFriend
  });
  const voices=new Set();
  const decoded=new Map();
  const originalRmsRatio=.5;
  // Reuse each key's actual MP3 one-shots from the intro. Missing pitches in
  // this song are at most two semitones from a recorded note.
  const introSamples=song.map(([pitch,,,intro],position)=>({pitch,intro,position})).filter(n=>n.intro);
  const originals=new Map();
  for(const [pitch] of song){
    if(originals.has(pitch))continue;
    const closest=introSamples.reduce((a,b)=>Math.abs(b.pitch-pitch)<Math.abs(a.pitch-pitch)?b:a);
    originals.set(pitch,{position:closest.position,rate:2**((pitch-closest.pitch)/12)});
  }
  function canPlayKey(index){
    return index<freeKeys || (gate.state.allowed &&
      performance.now()-Math.max(gate.state.checkedAt,lastGatedPlay)<performanceIdleMs);
  }
  function renderGate(state){
    for(let i=freeKeys;i<keys.length;i++){
      keys[i].classList.toggle('locked',!state.allowed);
      keys[i].querySelector('.key-lock').hidden=state.allowed;
      keys[i].setAttribute('aria-label',names[i]+'，快捷键 '+shortcuts[i]+(state.allowed?'':'，需要解锁'));
    }
    function renderItem(id,value,complete,pending){
      const row=$(id);
      row.textContent=value===null?'待验证':value?complete:pending;
      row.classList.toggle('verified',value===true);
    }
    renderItem('gate-follow',state.follow,'已关注','未关注');
    renderItem('gate-like',state.liked,'已点赞','未点赞');
    renderItem('gate-favorite',state.favorite,'已收藏','未收藏');
    const coins=state.coins;
    renderItem('gate-coins',coins===null?null:coins>=2,'已投 '+coins+' 币',coins+' / 2 币');
    $('gate-status').textContent=state.checking?'正在核验 B 站互动状态…':
      state.allowed?'验证通过，11 个琴键都可以弹奏。':
      state.message||'完成互动后返回，点击「检查解锁」。';
    $('gate-check').disabled=state.checking;
    $('gate-open-label').textContent=state.allowed?'11 键已解锁':'解锁其余 8 键';
    icon($('gate-open').querySelector('.icon'),state.allowed?'unlocked':'lock');
  }
  function openGate(){
    gateOpened=true;
    if(!unlockDialog.open){
      pausePlayback();
      unlockDialog.showModal();
    }
    if(!canPlayKey(freeKeys))void gate.check();
  }
  function leaveGate(){
    if(!gateOpened || away)return;
    away=true;
    lastGatedPlay=-Infinity;
    if(selected>=freeKeys || queuedKey>=freeKeys)pausePlayback();
    gate.invalidate();
  }
  function returnToGate(){
    if(document.hidden || !away)return;
    away=false;
    void gate.check();
  }
  function prepareSound() {
    if(!ctx) {
      const Audio=window.AudioContext || window.webkitAudioContext;
      if(!Audio) throw Error('当前浏览器不支持网页音频，请换用支持 Web Audio 的浏览器。');
      ctx=new Audio(); master=ctx.createGain();
      const compressor=ctx.createDynamicsCompressor();
      compressor.threshold.value=-12;compressor.knee.value=12;compressor.ratio.value=5;
      compressor.attack.value=.002;compressor.release.value=.09;
      master.gain.value=muted?0:.88;master.connect(compressor);compressor.connect(ctx.destination);
      ctx.onstatechange=()=>{
        if(ctx.state==='running'){
          showBeat();
          scheduleNext();
        }
      };
    }
    if(ctx.state==='running') return null;
    if(!resuming) resuming=ctx.resume().then(()=>{
      if(ctx.state!=='running') throw Error('声音尚未开启，请再点一次琴键。');
    }).finally(()=>{resuming=null;});
    return resuming;
  }
  function reportAudioError(error) {
    stopDemo();
    $('notice').textContent=error.message||'声音加载失败，请再点一次琴键。';
  }
  function withAudio(fn,onError=reportAudioError) {
    const version=generation;
    const run=()=>{if(version===generation){$('notice').textContent='';fn();}};
    const failure=e=>{if(version===generation)onError(e);};
    try{const ready=prepareSound(); if(ready) ready.then(run).catch(failure); else run();}catch(e){failure(e);}
  }
  // Every entry is an independent IMA ADPCM recording starting at predictor/index zero.
  const steps=[7,8,9,10,11,12,13,14,16,17,19,21,23,25,28,31,34,37,41,45,50,55,60,66,73,80,88,97,107,118,130,143,157,173,190,209,230,253,279,307,337,371,408,449,494,544,598,658,724,796,876,963,1060,1166,1282,1411,1552,1707,1878,2066,2272,2499,2749,3024,3327,3660,4026,4428,4871,5358,5894,6484,7132,7845,8630,9493,10442,11487,12635,13899,15289,16818,18500,20350,22385,24623,27086,29794,32767];
  const stepChange=[-1,-1,-1,-1,2,4,6,8];
  function sampleFor(index,position) {
    const key=index+'/'+position;
    if(!decoded.has(key)) {
      const bank=window.frogVoices?.[index];
      if(!bank?.[position])throw Error('音节文件没有加载完整，请在完整解压后重新打开游戏。');
      const bytes=atob(bank[position]);
      const buf=ctx.createBuffer(1,bytes.length*2,24000);
      const channel=buf.getChannelData(0);
      let lookup=0, sample=0, energy=0;
      for(let j=0;j<channel.length;j++){
        const packed=bytes.charCodeAt(j>>1);
        const nibble=j%2 ? packed&15 : packed>>4;
        const step=steps[lookup];
        const delta=(step>>3)+(nibble&4?step:0)+(nibble&2?step>>1:0)+(nibble&1?step>>2:0);
        sample=Math.max(-32768,Math.min(32767,sample+(nibble&8?-delta:delta)));
        lookup=Math.max(0,Math.min(88,lookup+stepChange[nibble&7]));
        channel[j]=sample/32768;
        energy+=channel[j]*channel[j];
      }
      if(decoded.size>=64)decoded.delete(decoded.keys().next().value);
      decoded.set(key,{buffer:buf,rms:Math.sqrt(energy/channel.length)});
    }
    return decoded.get(key);
  }
  function release(at) {
    for(const voice of voices) {
      voice.tailLevel=0;
      voice.gain.gain.setTargetAtTime(0,at,.004);
      try {voice.source.stop(at+.023);} catch {}
    }
  }
  function showBeat() {
    clearTimeout(beatTimer);
    beatAnimation?.cancel();
    const remaining=ctx ? Math.max(0,nextAllowed-ctx.currentTime) : 0;
    $('beat-label').textContent=queuedKey!==null?'下一拍已接键':remaining>0?'等下一拍':'可以按键';
    if(remaining>0){
      if(!reduced.matches && $('beat-fill').animate) {
        beatAnimation=$('beat-fill').animate([{transform:'scaleX(0)'},{transform:'scaleX(1)'}],{duration:remaining*1000});
      }
      beatTimer=setTimeout(()=>{if(ctx.state==='running')showBeat();},Math.ceil(remaining*1000)+3);
    }
  }
  function playSample(buffer,at,level,rate,tailLevel) {
    const source=ctx.createBufferSource(), gain=ctx.createGain();
    source.buffer=buffer;source.playbackRate.value=rate;gain.gain.value=level;
    source.connect(gain);gain.connect(master);
    const voice={source,gain,tailLevel,end:at+buffer.duration/rate};
    voices.add(voice);
    source.onended=()=>{source.disconnect();gain.disconnect();voices.delete(voice);};
    source.start(at);
  }
  function soundNote(index, position, earliest) {
    const [pitch,,,intro]=song[position];
    const main=sampleFor(index,position);
    const original=originals.get(pitch);
    const accent=intro ? null : sampleFor(index,original.position);
    // Finish all decoding before choosing the common start time of the two layers.
    const at=Math.max(ctx.currentTime+.004,earliest);
    for(const previous of voices){
      if(previous.tailLevel && at<previous.end){
        previous.gain.gain.setTargetAtTime(previous.tailLevel,at,.020);
        previous.tailLevel=0;
      }
    }
    playSample(main.buffer,at,1,1,intro ? .15 : 0);
    if(accent){
      const level=Math.max(.18,Math.min(.65,originalRmsRatio*main.rms/Math.max(accent.rms,.0001)));
      playSample(accent.buffer,at,level,original.rate,level*.15);
    }
    return {at,length:Math.max(main.buffer.duration,accent ? accent.buffer.duration/original.rate : 0)};
  }
  function stopFriend(message='已停止播放。',releaseSound=true){
    const playback=friendPlayback;
    if(!playback)return;
    friendPlayback=null;
    clearTimeout(playback.timer);
    if(releaseSound && ctx)release(ctx.currentTime);
    playback.onStop(message);
  }
  function playFriend(notes,onProgress,onStop){
    const playback={timer:0,onStop};
    friendPlayback=playback;
    let nextAt=0;
    let step=0;
    function fail(){
      if(friendPlayback===playback)stopFriend('暂时无法播放，请再点一次。');
    }
    function tick(){
      if(friendPlayback!==playback)return;
      if(ctx.state!=='running'){
        fail();
        return;
      }
      const remaining=nextAt-ctx.currentTime;
      if(remaining>.018){
        playback.timer=setTimeout(tick,(remaining-.012)*1000);
        return;
      }
      try {
        // A shared recording uses its own playhead. It never feeds the piano
        // controls, verification state or the player's personal recording.
        const {position,index}=notes[step];
        const {at,length}=soundNote(index,position,nextAt);
        nextAt=at+song[position][1];
        onProgress(++step);
        if(step===notes.length){
          playback.timer=setTimeout(()=>{
            if(friendPlayback===playback)stopFriend('已听完好友的演奏。',false);
          },Math.max(0,(at+length-ctx.currentTime)*1000));
        }else{
          playback.timer=setTimeout(tick,Math.max(1,(nextAt-ctx.currentTime-.012)*1000));
        }
      } catch {
        fail();
      }
    }
    withAudio(tick,fail);
  }
  function jump(index) {
    const key=keys[index], frog=key.querySelector('img');
    keys.forEach(k=>k.classList.remove('active'));key.classList.add('active','hit');
    clearTimeout(hitTimers[index]);hitTimers[index]=setTimeout(()=>key.classList.remove('hit'),120);
    if(reduced.matches || !frog.animate)return;
    jumps[index]?.cancel();
    jumps[index]=frog.animate([
      {transform:'translateY(0) scale(1.13,.83)',offset:0},
      {transform:'translateY(-42%) scale(.94,1.07) rotate(-5deg)',offset:.39},
      {transform:'translateY(0) scale(1.09,.92)',offset:.79},
      {transform:'none',offset:1}
    ],{duration:335,easing:'ease-out'});
    key.querySelector('.pop')?.remove();
    const badge=document.createElement('span'); badge.className='pop';badge.ariaHidden='true';badge.textContent=cursor%2?'♪':'♫';
    key.querySelector('.frog-wrap').append(badge);
    const animation=badge.animate([{opacity:0,transform:'translateY(5px)'},{opacity:1,offset:.2},{opacity:0,transform:'translate(8px,-20px) rotate(15deg)'}],{duration:440});
    animation.onfinish=()=>badge.remove();
  }
  function display() {
    $('step').textContent=String(cursor).padStart(3,'0');
    $('total').textContent=song.length;$('fill').style.width=(100*cursor/song.length)+'%';
    $('screen-state').textContent=cursor===song.length?'全曲完成':demo?'旋律试听':cursor?'正在演奏':'准备演奏';
    const g=$('melody').getContext('2d');g.clearRect(0,0,140,44);
    const start=cursor===song.length ? Math.max(0,cursor-18) : cursor;
    for(let i=0;i<18;i++){
      const n=song[start+i];if(!n)break;
      const dots=Math.max(1,Math.min(10,Math.round((n[0]-52)/2)));
      g.fillStyle=i===0?'#293d27':'#617b4e';
      for(let j=0;j<dots;j++)g.fillRect(i*8,40-4*j,5,3);
    }
  }
  function perform(index,record) {
    if(cursor===song.length){cursor=0;newTake=true;}
    const note=song[cursor];
    const {at}=soundNote(index,cursor,nextAllowed);
    nextAllowed=at+note[1];
    showBeat();
    if(record){
      if(newTake){share.clear();newTake=false;}
      share.record(cursor,index);
    }
    selected=index;cursor++;
    if(index>=freeKeys)lastGatedPlay=performance.now();
    if(cursor===song.length && gate.state.allowed){
      lastGatedPlay=-Infinity;
      gate.invalidate();
    }
    jump(index);document.querySelector('.instrument').classList.add('played');
    $('voice-status').textContent=names[index]+(note[3]?'　·　前奏单音节':'　·　接唱歌词');
    display();return note;
  }
  function stopDemo() {
    demo=false;
    queuedKey=null;
    clearTimeout(timer);
    $('listen-label').textContent='试听旋律';$('listen').setAttribute('aria-pressed','false');
    icon($('listen').querySelector('.icon'),'play');
    showBeat();
    display();
  }
  function scheduleNext() {
    clearTimeout(timer);
    if(ctx?.state!=='running' || (!demo && queuedKey===null))return;
    const remaining=nextAllowed-ctx.currentTime;
    if(remaining>.012){
      timer=setTimeout(scheduleNext,(remaining-.009)*1000);
      return;
    }

    const record=queuedKey!==null;
    const index=queuedKey??selected;
    queuedKey=null;
    if(!canPlayKey(index)){
      openGate();
      return;
    }
    try {
      perform(index,record);
    } catch(error) {
      reportAudioError(error);
      return;
    }
    if(demo){
      if(cursor===song.length)stopDemo();
      else scheduleNext();
    }
  }
  function manual(index){
    if(!canPlayKey(index)){
      openGate();
      return;
    }
    stopFriend();
    if(demo){generation++;stopDemo();}
    withAudio(()=>{
      // Keep one pending note. Fast taps can change its frog without skipping lyrics.
      queuedKey=index;
      scheduleNext();
      if(queuedKey!==null){
        keys.forEach((key,i)=>key.classList.toggle('active',i===index));
        $('beat-label').textContent='下一拍已接键';
      }
    });
  }
  $('listen').addEventListener('click',()=>{
    stopFriend();
    generation++;
    if(demo){stopDemo();if(ctx) release(ctx.currentTime);return;}
    if(!canPlayKey(selected))selected=0;
    demo=true;$('listen-label').textContent='暂停试听';$('listen').setAttribute('aria-pressed','true');
    icon($('listen').querySelector('.icon'),'pause');
    withAudio(scheduleNext);
  });
  $('restart').addEventListener('click',()=>{
    stopFriend('已停止播放。',false);
    generation++;cursor=0;stopDemo();if(ctx) release(ctx.currentTime);
    share.clear();
    newTake=false;
    lastGatedPlay=-Infinity;
    if(gate.state.allowed || gate.state.checking)gate.invalidate();
    keys.forEach(k=>k.classList.remove('active','hit'));$('voice-status').textContent='等待按键';
    document.querySelector('.instrument').classList.remove('played');
  });
  $('sound').addEventListener('click',()=>{
    muted=!muted;if(master)master.gain.setTargetAtTime(muted?0:.88,ctx.currentTime,.008);
    $('sound-label').textContent=muted?'声音关':'声音开';$('sound').setAttribute('aria-pressed',String(!muted));
    icon($('sound').querySelector('.icon'),muted?'muted':'volume');
  });
  function pausePlayback(){
    generation++;
    stopDemo();
    stopFriend('已停止播放。',false);
    if(ctx)release(ctx.currentTime);
  }
  $('help-open').addEventListener('click',()=>{pausePlayback();$('help').showModal();});
  $('gate-open').addEventListener('click',openGate);
  $('gate-check').addEventListener('click',()=>{
    away=false;
    lastGatedPlay=-Infinity;
    void gate.check();
  });
  $('gate-video').addEventListener('click',()=>{
    function navigationFailed(error){
      away=false;
      $('gate-status').textContent=error?.type==='unsupported'
        ? '请在 B 站 Toy 中打开，再使用站内视频跳转。'
        : '站内视频跳转失败，请稍后重试。';
    }
    try{
      const navigation=gate.navigate();
      leaveGate();
      Promise.resolve(navigation).catch(navigationFailed);
    }catch(error){
      navigationFailed(error);
    }
  });
  unlockDialog.addEventListener('close',()=>{if(gate.state.checking)gate.invalidate();});
  window.addEventListener('blur',leaveGate);
  window.addEventListener('focus',returnToGate);
  window.addEventListener('pageshow',returnToGate);
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){
      pausePlayback();
      leaveGate();
    }else{
      returnToGate();
    }
  });
  window.addEventListener('keydown',event=>{
    if(event.repeat || event.isComposing || event.ctrlKey || event.metaKey || event.altKey ||
      $('help').open || unlockDialog.open || $('share-card').open) return;
    const index=shortcuts.indexOf(event.key);
    if(event.key.length===1 && index>=0){event.preventDefault();manual(index);}
  });
  renderGate(gate.state);
  display();
})();
