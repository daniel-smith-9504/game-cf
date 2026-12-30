// Original OGG assets; audio is optional and never blocks the simulation.

class GameAudio {
 constructor(urls,{Context=globalThis.AudioContext||globalThis.webkitAudioContext,storage=globalThis.localStorage}={}){
  this.urls=urls;this.Context=Context;this.storage=storage;this.buffers=new Map;this.loading=new Map;this.active=new Set;this.cooldowns=new Map;this.generation=0;this.played=0;this.failed=0;this.paused=false;this.enabled=true;this.musicName='wheres-my-water-level1';this.musicVolume=.16;this.musicVoice=null;this.musicPaused=false;this.musicGeneration=0;
  this.volumes={music:1,sound:1};this.musicDuck=1;
  try{this.enabled=storage?.getItem('croco-audio-v1')!=='off';const saved=JSON.parse(storage?.getItem('croco-volumes-v1')||'null');for(const key of ['music','sound'])if(typeof saved?.[key]==='number'&&Number.isFinite(saved[key]))this.volumes[key]=Math.max(0,Math.min(1,saved[key]));}catch{}
 }
 async unlock(){
  if(!this.enabled||!this.Context)return;
  try{if(!this.context){this.context=new this.Context;this.master=this.context.createGain();this.master.gain.value=.55;this.master.connect(this.context.destination);this.effects=this.context.createGain();this.effects.gain.value=this.volumes.sound;this.effects.connect(this.master);let next=0;const names=Object.keys(this.urls);this.preload=Promise.all(Array.from({length:4},async()=>{while(next<names.length)await this.buffer(names[next++]);}));}if(this.context.state==='suspended')await this.context.resume();await this.startMusic();}catch{this.failed++;}
 }
 async buffer(name){
  if(this.buffers.has(name))return this.buffers.get(name);
  if(!this.context||!this.urls[name])return null;
  if(!this.loading.has(name))this.loading.set(name,(async()=>{try{
   const url=this.urls[name];let bytes;
   if(url.startsWith('data:')){const raw=atob(url.slice(url.indexOf(',')+1));bytes=Uint8Array.from(raw,c=>c.charCodeAt(0)).buffer;}
   else{const response=await fetch(url);if(!response.ok)throw Error('Audio HTTP '+response.status);bytes=await response.arrayBuffer();}
   const decoded=await this.context.decodeAudioData(bytes);this.buffers.set(name,decoded);return decoded;
  }catch{this.failed++;return null;}})());
  return this.loading.get(name);
 }
 setEnabled(value){this.enabled=value;if(!value)this.stop();else this.unlock();try{this.storage?.setItem('croco-audio-v1',value?'on':'off');}catch{}}
 getVolumes(){return{...this.volumes};}
 setVolume(channel,value){
  if(!Object.hasOwn(this.volumes,channel)||!Number.isFinite(value))return;
  this.volumes[channel]=Math.max(0,Math.min(1,value));this.updateVolumes();
  try{this.storage?.setItem('croco-volumes-v1',JSON.stringify(this.volumes));}catch{}
 }
 updateVolumes(){
  const apply=(node,value)=>{if(!node)return;const param=node.gain;if(param.setTargetAtTime)param.setTargetAtTime(value,this.context.currentTime,.04);else param.value=value;};
  apply(this.effects,this.volumes.sound);apply(this.musicVoice?.gain,this.musicVolume*this.volumes.music*this.musicDuck);
 }
 setPaused(value,{pauseMusic=true}={}){if(value&&!this.paused)this.stop(true,!pauseMusic);this.paused=value;if(pauseMusic)this.musicPaused=value;if(!this.musicPaused)this.startMusic();}
 setScene(phase,{hidden=false,modal=false,fromLevel=false}={}){
  const duck=phase==='paused'||phase==='settings'&&fromLevel,level=duck||['playing','observing','creating'].includes(phase);
  const factor=duck?.25:1;if(factor!==this.musicDuck){this.musicDuck=factor;this.updateVolumes();}
  return this.setMusic(level?'wheres-my-water-level1':'wheres-my-water-menu',{paused:hidden||modal||phase==='result'});
 }
 setMusic(name,{paused=false}={}){
  if(name!==this.musicName||paused!==this.musicPaused){this.stopMusic();this.musicName=name;this.musicPaused=paused;}
  return this.startMusic();
 }
 stopMusic(){this.musicGeneration++;const voice=this.musicVoice;this.musicVoice=null;if(!voice)return;this.active.delete(voice);try{voice.source.stop();}catch{}voice.source.disconnect();voice.gain.disconnect();}
 async startMusic(){
  const ctx=this.context,name=this.musicName,generation=this.musicGeneration;if(!this.enabled||this.musicPaused||!ctx||ctx.state!=='running'||this.musicVoice||!this.urls[name])return false;
  const buffer=await this.buffer(name);if(!buffer||generation!==this.musicGeneration||name!==this.musicName||!this.enabled||this.musicPaused||ctx.state!=='running'||this.musicVoice)return false;
  const source=ctx.createBufferSource(),gain=ctx.createGain();source.buffer=buffer;source.loop=true;gain.gain.value=this.musicVolume*this.volumes.music*this.musicDuck;source.connect(gain);gain.connect(this.master);const voice={source,gain,group:'music',ambient:true,music:true,ui:false};this.musicVoice=voice;this.active.add(voice);source.onended=()=>{this.active.delete(voice);if(this.musicVoice===voice)this.musicVoice=null;source.disconnect();gain.disconnect();};source.start();this.played++;return true;
 }
 ambience(name,enabled,volume,group,cooldown){if(enabled)return this.play(name,{volume,group,cooldown,ambient:true});for(const voice of this.active)if(voice.group===group&&!voice.stopping){voice.stopping=true;const now=this.context.currentTime;voice.gain.gain.setTargetAtTime(0,now,.06);voice.source.stop(now+.2);}}
 stop(preserveUI=false,preserveMusic=false){this.generation++;if(!preserveMusic)this.stopMusic();for(const voice of [...this.active]){if(voice.music||preserveUI&&voice.ui)continue;try{voice.source.stop();}catch{}voice.source.disconnect();voice.gain.disconnect();this.active.delete(voice);}this.cooldowns.clear();}
 async play(name,{volume=.5,pitch=1,group=name,cooldown=.08,ambient=false,ui=false}={}){
  const ctx=this.context;if(!this.enabled||(this.paused&&group!=='ui'&&!ui)||!ctx||ctx.state!=='running')return false;
  const now=ctx.currentTime;if(now<(this.cooldowns.get(group)??-1))return false;this.cooldowns.set(group,now+cooldown);
  const generation=this.generation,buffer=await this.buffer(name);
  if(!buffer||generation!==this.generation||!this.enabled||(this.paused&&group!=='ui'&&!ui)||ctx.state!=='running'||ctx.currentTime-now>.5)return false;
  if(ambient&&[...this.active].some(v=>v.group===group))return false;
  if(this.active.size>=12){if(ambient)return false;const first=[...this.active].find(v=>v.ambient&&!v.music)||[...this.active].find(v=>!v.music);if(!first)return false;first.source.stop();first.source.disconnect();first.gain.disconnect();this.active.delete(first);}
  const source=ctx.createBufferSource(),gain=ctx.createGain();source.buffer=buffer;source.playbackRate.value=pitch;gain.gain.value=Math.max(0,Math.min(1,volume));source.connect(gain);gain.connect(this.effects);const voice={source,gain,group,ambient,ui:ui||group==='ui'};this.active.add(voice);source.onended=()=>{this.active.delete(voice);source.disconnect();gain.disconnect();};source.start();this.played++;return true;
 }
 material(tile){return tile===2?'wood':tile===1?'gravel':tile===7?'grass':'stone';}
 event(event){
  const options={group:event.type,cooldown:.065};
  if(event.type==='melt'&&event.cause==='lava'){
   return this.play('fizz',{group:'ice-melt',volume:.45,cooldown:.18});
  }
  const minedIce=event.type==='break'&&isIceTile(event.material);
  if(event.type==='melt'||minedIce){
   const poison=event.poison||event.material===POISON_ICE;
   return this.play('ice_crack',{group:'ice-crack',volume:minedIce?.70:.64,pitch:poison?.92:1.05,cooldown:.05});
  }
  if(event.type==='break'||event.type==='place'){const base=this.material(event.material),name=base==='grass'?base:base+(Math.random()<.5?1:2);return this.play(name,{...options,volume:event.type==='place'?.32:.58,pitch:event.type==='place'?.85:.93+Math.random()*.14});}
  if(event.type==='anvil-land')return this.play('anvil_land',{...options,volume:1,pitch:1,cooldown:.035,ui:true});
  if(event.type==='anvil-splash')return this.play('splash',{...options,volume:.8,pitch:.9,cooldown:.06,ui:true});
  const voicePitch=event.creature==='baby'?1.45:1;
  if(event.type==='zombie-idle')return this.play('zombie_idle'+(1+Math.floor(Math.random()*3)),{...options,volume:.25,pitch:voicePitch,cooldown:1.6,ambient:true});
  if(event.type==='zombie-step')return this.play('zombie_step'+(Math.random()<.5?1:2),{...options,volume:.22,pitch:event.creature==='baby'?1.15:1,cooldown:.12});
  if(event.type==='zombie-jump')return this.play('stone_step1',{...options,volume:event.boosted?.35:.25,pitch:1.25,cooldown:.12});
  if(event.type==='zombie-land')return this.play(event.distance>=4?'fall_big':event.distance>=1.5?'fall_small':'stone_step2',{...options,volume:event.distance>=4?.65:.3,pitch:event.creature==='baby'?1.1:1,cooldown:.09,ui:true});
  if(event.type==='zombie-hurt')return this.play('zombie_hurt'+(Math.random()<.5?1:2),{...options,volume:.6,pitch:voicePitch,cooldown:.25});
  if(event.type==='zombie-death')return this.play('zombie_death',{...options,volume:.72,pitch:voicePitch,cooldown:.1,ui:true});
  if(event.type==='steve-hurt'||event.type==='steve-death')return this.play('player_hurt',{...options,volume:.65,cooldown:.2,ui:true});
  if(event.type==='zombie-hit')return this.play('player_hurt',{...options,volume:.75,cooldown:.1,ui:true});
  if(event.type==='zombie-splash')return this.play('splash',{...options,volume:.5,pitch:event.creature==='baby'?1.15:1,cooldown:.4});
  if(event.type==='zombie-swim')return this.play('swim'+(Math.random()<.5?1:2),{...options,volume:.25,cooldown:.3});
  if(event.type==='potion-pickup')return Promise.all([this.play('drink',{group:'potion-drink',volume:.5,cooldown:.14,ui:true}),this.play('orb',{group:'potion-buff',volume:.35,pitch:event.kind==='jump_boost'?1.3:1,cooldown:.14,ui:true})]).then(played=>played.some(Boolean));
  if(event.type==='duck-pickup'||event.type==='duck-drop')return this.play('item_pickup',{...options,volume:event.type==='duck-pickup'?.38:.23,pitch:event.type==='duck-pickup'?1.15:.8,cooldown:.1});
  if(event.type==='duck-drink')return this.play('drink',{...options,volume:.22,pitch:1.3,cooldown:.2});
  if(event.type==='duck-land'||event.type==='golem-step'||event.type==='golem-land')return this.play('cloth_step',{...options,volume:.23,cooldown:.15});
  if(event.type==='golem-jump')return this.play('cloth_step',{...options,volume:.27,pitch:1.25,cooldown:.2});
  if(event.type==='golem-turn')return this.play('cloth_step',{...options,volume:.3,pitch:.9,cooldown:.1});
  if(event.type==='freeze')return this.play('ice_crack',{...options,volume:.22,pitch:1.5,cooldown:.25});
  const sounds={'piston':event.extended?'piston_out':'piston_in','button':'click','wire-wash':'click','lever':'click','fuse':'fuse','explosion':'explode'+(Math.random()<.5?1:2),'fire':'ignite','zombie-fire':'ignite','extinguish':'fizz','zombie-extinguish':'fizz','steam':'fizz','duck-star':'orb','complete':'levelup','bucket':'bucket_'+(event.liquid==='poison'?'water':event.liquid)};
  if(sounds[event.type])return this.play(sounds[event.type],{...options,volume:event.type==='explosion'?.85:.55,cooldown:event.type==='explosion'?.16:.08,pitch:event.type==='duck-star'?1+event.index*.13:1,ui:['duck-star','explosion','zombie-extinguish'].includes(event.type)});
 }
}
