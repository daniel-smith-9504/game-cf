'use strict';
const waveCount=[0,20,24,23,27,28,24,29,30,25,23];
const captains={1:[10,17],2:[6,14,21],3:[4,9,14,19,22],4:[6,13,20,25],5:[7,14,21,26],
 6:[5,11,17,22],7:[6,12,18,24,28],8:[6,12,18,24,29],9:[4,9,14,19,23],10:[4,8,12,16,22]};
const lines=new Map();
let speech=null,voiceToken=0,speakingUntil=0;
function stopSpeech(){
 voiceToken++;if(speech){speech.stop();speech=null}
 speakingUntil=0
}
function defeat(e){
 if(e.spoken||(!e.captain&&!e.boss))return;
 e.spoken=true;
 if(!e.boss){run.cleared++;run.xp+=3;heal('击败精英')}
 log(e.boss?'bossKO':'captainKO',e.id,index);
 const clip=dialogue[e.id];
 run.caption={text:types[e.id]+'「'+clip.text+'」',until:performance.now()+2450};
 playLine(e.id)
}
function previewVoice(){playLine(2)}
function playLine(id){
 if(mute||!audio||!studio||!mix.voice)return;
 const clip=dialogue[id];
 stopSpeech();const token=voiceToken;
 if(!lines.has(id)){
  const bytes=Uint8Array.from(atob(clip.audio),c=>c.charCodeAt(0));
  lines.set(id,audio.decodeAudioData(bytes.buffer))
 }
 lines.get(id).then(buf=>{
  if(token!==voiceToken||mute)return;
  const src=audio.createBufferSource(),gain=audio.createGain();
  gain.gain.value=.96;src.buffer=buf;src.connect(gain);gain.connect(studio.voice);
  speech=src;speakingUntil=audio.currentTime+buf.duration;pumpMusic();src.start()
 }).catch(()=>lines.delete(id))
}
function markCaptain(group){
 if(!captains[stage].includes(index))return;
 const free=group.filter(e=>e.part==null&&e.lamp==null);
 const e=free[(stage+index)%free.length];if(!e)return;
 setRank(e,stage===1?2:3);e.captain=true;
 e.maxHp=e.hp=stage===1?5:stage===3?9:8;
 e.rate=stage===3?1.55:1.38;
 notice('精英 · '+types[e.id]+'   击败修复一格')
}
function countdownArt(){
 if(mode!=='run')return;
 for(const e of enemies)if(e.captain&&!e.dead){
  const x=e.x,y=e.y-(e.state==='shell'?e.hh:24);
  for(const d of [-1,1]){
   line('#ffce63',2,[x+d*16,y-3],[x+d*24,y-9],[x+d*21,y+1]);
   if(level)oval(x+e.hw*d,e.y+sin(tick*.065)*e.hh,2.7,2.7,'#ff6040',gold)
  }
  c.save();c.shadowColor='#ff4e16';c.shadowBlur=8;
  seal(x-18,y-10,36,16,'#8d2317','#ffed8d',5);
  txt('精英',x,y+2,10,'#fff5a7');
  c.restore();
  if(e.state!=='shell')oval(e.x,e.y,24,24,null,'#ffb631',1.7)
 }
}
function sayCaption(){
 if(run.attack||!run.caption||run.caption.until<=performance.now())return;
 const y=mode==='run'?83:54;
 seal(43,y,274,21,'#0a1e26f5','#c19142',6);txt(run.caption.text,180,y+15,12,white)
}
function recordGate(){
 book.best??={};book.best.streak=max(book.best.streak||0,run.record);
 book.times??={};
 book.times[stage]=min(tick,book.times[stage]||Infinity)
}
function sumBest(){
 return Object.keys(book.times||{}).length===10?clockText(Object.values(book.times).reduce((s,x)=>s+x,0)/120):'--:--'
}
