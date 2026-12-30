(function(root){
  'use strict';
  const defaults={music:true,sound:true,haptics:true,musicVolume:24,soundVolume:45};
  const tracks={celebration:'assets/audio/celebration.mp3',everyday:'assets/audio/everyday.mp3',tender:'assets/audio/tender.mp3',reflection:'assets/audio/reflection.mp3'};
  function settings(value={}){
    value=value&&typeof value==='object'?value:{};
    const result={};
    for(const key of ['music','sound','haptics'])result[key]=typeof value[key]==='boolean'?value[key]:defaults[key];
    for(const key of ['musicVolume','soundVolume'])result[key]=typeof value[key]==='number'&&Number.isFinite(value[key])?Math.max(0,Math.min(100,Math.round(value[key]))):defaults[key];
    return result;
  }
  function mood(info={}){
    if(info.view==='home')return 'everyday';
    if(info.ending||/^E_/.test(info.node||''))return /_HE$/.test(info.ending||info.node)?'tender':'reflection';
    if(/kiss|confess|promise|fullscore|cake-sharing|shared-umbrella|picture-kept|card-kept/.test(info.sequence||''))return 'tender';
    if(/rain|terrace|gallery_rest|screening|quiet|river/.test(info.scene||''))return 'reflection';
    if(/opening|backstage|banquet|photo/.test(info.scene||'')||info.node==='opening')return 'celebration';
    return 'everyday';
  }
  function create(environment=root){
    let prefs=settings(),context=null,musicBus=null,fxBus=null,activated=false,hidden=false,desired='everyday',active=null;
    let lastSound=-Infinity,lastHaptic=-Infinity,lastError='';
    const slots=new Map(),timers=new Map(),voices=new Set(),history=[];
    const now=()=>environment.performance?.now?.()??Date.now();
    function note(kind,name){history.push({kind,name,at:now()});if(history.length>32)history.shift();}
    function ramp(parameter,value,duration=.15){
      if(!context||!parameter)return;
      const time=context.currentTime;
      if(parameter.cancelAndHoldAtTime)parameter.cancelAndHoldAtTime(time);
      else {parameter.cancelScheduledValues(time);parameter.setValueAtTime(parameter.value,time);}
      parameter.linearRampToValueAtTime(value,time+duration);
    }
    function ensureContext(){
      if(context)return context;
      const Constructor=environment.AudioContext||environment.webkitAudioContext;
      if(!Constructor)return null;
      try{context=new Constructor();musicBus=context.createGain();fxBus=context.createGain();musicBus.connect(context.destination);fxBus.connect(context.destination);musicBus.gain.value=prefs.musicVolume/100;fxBus.gain.value=prefs.soundVolume/100;}catch(error){lastError=String(error.message||error);context=null;}
      return context;
    }
    function slotFor(id){
      if(slots.has(id))return slots.get(id);
      try{
        const audio=new environment.Audio(tracks[id]);audio.loop=true;audio.preload='none';
        const slot={audio,gain:null};
        if(context){const source=context.createMediaElementSource(audio);slot.gain=context.createGain();slot.gain.gain.value=0;source.connect(slot.gain);slot.gain.connect(musicBus);}
        else audio.volume=prefs.musicVolume/100;
        audio.addEventListener('error',()=>{lastError='音乐暂未载入';});slots.set(id,slot);return slot;
      }catch(error){lastError=String(error.message||error);return null;}
    }
    function stopMusic(immediate=false){
      active=null;
      for(const [id,slot]of slots){
        clearTimeout(timers.get(id));
        if(immediate){if(slot.gain)ramp(slot.gain.gain,0,.01);slot.audio.pause();}
        else {if(slot.gain)ramp(slot.gain.gain,0,.35);else slot.audio.pause();timers.set(id,setTimeout(()=>{slot.audio.pause();},400));}
      }
    }
    function playMusic(){
      if(!activated||hidden||!prefs.music||prefs.musicVolume===0){stopMusic(hidden);return;}
      if(active===desired){const current=slots.get(active);if(current&&!current.audio.paused)return;}
      const slot=slotFor(desired);if(!slot)return;
      const next=desired,previous=active;
      clearTimeout(timers.get(next));active=next;
      const pending=slot.audio.play();
      if(pending?.catch)pending.catch(error=>{if(active===next){active=null;lastError=error.name==='NotAllowedError'?'轻触后开启声音':'音乐暂未载入';}});
      if(slot.gain)ramp(slot.gain.gain,1,.8);else slot.audio.volume=prefs.musicVolume/100;
      if(previous&&previous!==next){const old=slots.get(previous);if(old){if(old.gain)ramp(old.gain.gain,0,.8);else old.audio.pause();timers.set(previous,setTimeout(()=>{if(active!==previous)old.audio.pause();},850));}}
      note('music',next);
    }
    function apply(value){
      const before=prefs;prefs=settings(value);
      if(context){ramp(musicBus.gain,prefs.music?prefs.musicVolume/100:0);ramp(fxBus.gain,prefs.sound?prefs.soundVolume/100:0);}
      else for(const slot of slots.values())slot.audio.volume=prefs.musicVolume/100;
      if(!prefs.sound&&before.sound)for(const voice of voices){try{voice.stop();}catch{}}
      if(!prefs.haptics&&before.haptics)try{environment.navigator?.vibrate?.(0);}catch{}
      playMusic();
    }
    function wake(){
      activated=true;if(hidden||(!prefs.music&&!prefs.sound))return;
      ensureContext();
      if(context&&context.state!=='running')context.resume().then(()=>{if(hidden)context.suspend().catch(()=>{});}).catch(()=>{});
      playMusic();
    }
    function tone(frequency,start,length,volume=.2,type='sine'){
      const oscillator=context.createOscillator(),gain=context.createGain(),time=context.currentTime+start;
      oscillator.type=type;oscillator.frequency.value=frequency;
      gain.gain.setValueAtTime(0,time);gain.gain.linearRampToValueAtTime(volume,time+.008);gain.gain.exponentialRampToValueAtTime(.0001,time+length);
      oscillator.connect(gain);gain.connect(fxBus);oscillator.start(time);oscillator.stop(time+length+.02);
      voices.add(oscillator);oscillator.onended=()=>{voices.delete(oscillator);oscillator.disconnect();gain.disconnect();};
    }
    function sound(name){
      if(!activated||hidden||!prefs.sound||prefs.soundVolume===0||!context||context.state!=='running')return false;
      if(now()-lastSound<45)return false;lastSound=now();note('sound',name);
      if(name==='next')tone(730,0,.055,.09);
      else if(name==='choose'){tone(660,0,.17,.17);tone(990,.055,.24,.11);}
      else if(name==='message'){tone(880,0,.2,.14);tone(1175,.12,.28,.1);}
      else if(name==='camera'){tone(1800,0,.025,.08,'triangle');tone(420,.025,.045,.12,'triangle');}
      else if(name==='perfect'||name==='unlock'){
        const notes=name==='perfect'?[523.25,659.25,783.99,1046.5]:[523.25,659.25,783.99];
        notes.forEach((frequency,index)=>tone(frequency,index*.115,.8,.16));
      }else tone(name==='close'?540:820,0,.075,.12);
      return true;
    }
    function haptic(name){
      if(!activated||hidden||!prefs.haptics||typeof environment.navigator?.vibrate!=='function'||now()-lastHaptic<100)return false;
      lastHaptic=now();
      try{const ok=environment.navigator.vibrate(name==='perfect'||name==='unlock'?[16,55,24]:12);note('haptic',name);return ok===true;}catch{return false;}
    }
    function visibility(isHidden){
      hidden=isHidden;
      if(hidden){stopMusic(true);for(const voice of voices){try{voice.stop();}catch{}}try{environment.navigator?.vibrate?.(0);}catch{}if(context?.state==='running')context.suspend().catch(()=>{});}
      else if(activated){if(context?.state==='suspended')context.resume().then(()=>{if(hidden)context.suspend().catch(()=>{});}).catch(()=>{});playMusic();}
    }
    return {apply,wake,sound,haptic,visibility,sync(info){desired=mood(info);playMusic();},status(){return {activated,hidden,desired,active,contextState:context?.state||'unavailable',playing:active?slots.get(active)?.audio.paused===false:false,hapticsSupported:typeof environment.navigator?.vibrate==='function',lastError,preferences:{...prefs},history:history.slice()};}};
  }
  root.BinRomanceAudio={create,settings,mood,defaults};
})(typeof window==='undefined'?globalThis:window);
