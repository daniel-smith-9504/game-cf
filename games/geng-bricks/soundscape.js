'use strict';
// Original musicScores. Digits are scale degrees in eighth notes, dots let the phrase breathe.
const musicScores=[
 ['柳桥听雨',90,62,[0,2,4,7,9],[0,-2,-3,-1,0,-3,-1,0],
  '2. 3. 42 1. | 0.1.2... | 34 5. 43 21 | 3...1... | 2. 34 5. 6. | 54 32 1... | 02 1. 3. 21 | 0.......'],
 ['灯市游龙',112,60,[0,2,4,7,9],[0,0,-2,-3,-1,-2,-3,0],
  '3.32 34 5. | 2.1.02 3. | 44 65 43 21 | 3.2.1... | 5.56 75 4. | 34 53 2.0. | 1.21 03 21 | 0..3 2.1.'],
 ['霜天问剑',102,57,[0,3,5,7,10],[0,-1,-3,-2,0,-1,-2,0],
  '5...3.4. | 2..1 03 2. | 1.2.3.6. | 5...4... | 7.65 3.4. | 5.32 10 1. | 3.41 2.1. | 0.......'],
 ['沧海星潮',78,55,[0,2,5,7,10],[0,-2,-1,-3,0,-2,-3,0],
  '3...5..4 | 3.2.1... | 2..3 4..6 | 5....... | 7..6 5..3 | 4.3.2... | 1..0 23 1. | 0.......']
].map(([title,bpm,key,scale,roots,phrase])=>({title,bpm,key,scale,roots,notes:phrase.replace(/[ |]/g,'')}));
const mix={music:52,effects:66,voice:90};
let studio=null;
function makeStudio(ctx){
 const node=(dest,n=1)=>{const g=ctx.createGain();g.gain.value=n;g.connect(dest);return g};
 const master=ctx.createDynamicsCompressor();
 master.threshold.value=-11;master.knee.value=9;master.ratio.value=5;master.attack.value=.004;master.release.value=.18;master.connect(ctx.destination);
 const music=node(master),effects=node(master),voice=node(master);
 const band=node(music),echo=ctx.createDelay(.6),filter=ctx.createBiquadFilter();
 echo.delayTime.value=.289;filter.frequency.value=2800;
 echo.connect(filter);node(band,.21).connect(echo);filter.connect(music);node(filter,.26).connect(echo);
 const buf=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);
 let seed=925;
 const data=buf.getChannelData(0);
 for(let i=0;i<data.length;i++){seed=seed*16807%2147483647;data[i]=seed/1073741824-1}
 const waves={};
 for(const [key,amps] of Object.entries({reed:[0,1,.18,.08,.025],silk:[0,1,.45,.23,.11,.08,.05,.03],bell:[0,1,.06,.04,.013]})){
  waves[key]=ctx.createPeriodicWave(new Float32Array(amps.length),new Float32Array(amps))
 }
 function play(bus,t,f,end,d,v,type='sine',attack=.005){
  const env=node(bus),o=ctx.createOscillator();
  if(waves[type])o.setPeriodicWave(waves[type]);else o.type=type;
  o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(end,t+d);
  env.gain.setValueAtTime(0,t);env.gain.linearRampToValueAtTime(v,t+attack);
  if(type==='reed')env.gain.linearRampToValueAtTime(v*.77,t+d*.66);
  env.gain.exponentialRampToValueAtTime(.00001,t+d);
  o.connect(env);o.start(t);o.stop(t+d+.008)
 }
 function air(bus,t,hz,d,v,q=.8){
  const o=ctx.createBufferSource(),f=ctx.createBiquadFilter(),env=node(bus);
  o.buffer=buf;f.type='bandpass';f.Q.value=q;f.frequency.value=hz;
  o.connect(f);f.connect(env);
  env.gain.setValueAtTime(0,t);env.gain.linearRampToValueAtTime(v,t+.005);env.gain.exponentialRampToValueAtTime(.00001,t+d);
  o.start(t,(t*.157)%0.4);o.stop(t+d)
 }
 function beat(id,boss,i,t){
  const song=musicScores[id],bar=Math.floor(i/8),step=i%8,cycle=Math.floor(bar/8)%4;
  const freq=n=>440*2**((song.key+12*Math.floor(n/5)+song.scale[(n%5+5)%5]-69)/12);
  const root=song.roots[bar%8],pluck=(n,vol,d=.96,at=t)=>{
   const f=freq(n);play(band,at,f*1.003,f,d,vol,'silk',.003);play(band,at,f*2.01,f*2,.18,vol*.4)
  };
  if(!step||step===4){
   const f=freq(root-(step?7:10));
   play(band,t,f,f,1.65,.167,'bell',.016)
  }
  const arp=[[0,-1,3,-1,5,-1,3,2],[0,2,3,5,3,2,5,3],[0,-1,3,2,5,-1,6,3],[0,-1,-1,3,5,-1,3,-1]][id][step];
  if(arp>=0)pluck(root+arp-5,step%4===0?.12:.078,id===3?1.7:1);
  const note=song.notes[i%64];
  if(note!=='.'&&note!=null){
   const n=+note+(cycle===2&&bar%2===1?-2:0);
   const f=freq(n);let len=1;
   while(len<6&&song.notes[(i+len)%64]==='.')len++;
   if(cycle===1||id===1||boss){
    pluck(n,.17,1.5);
    if(step===0&&cycle===1)pluck(n+2,.06,.95,t+.032)
   }else{
    const dur=.16+len*30/song.bpm;
    play(band,t,f*.993,f*1.005,dur,.106,'reed',.048);
    air(band,t,2300,.18,.021);
    if(len>2)pluck(n-5,.08,1.3)
   }
  }
  if(cycle===3&&step===7)pluck(root+5,.056);
  if(step===0||(boss&&[3,4,6].includes(step))||(id===1&&step===4)){
   play(band,t,138,53,.38,boss?.245:.14,'sine',.003);air(band,t,610,.1,.07)
  }
  if(step===2||step===6){
   play(band,t,step===2?720:575,470,.095,boss||id===1?.07:.03,'silk');
   if(boss)air(band,t,1850,.128,.16)
  }
  if((id===1||boss)&&step%2)air(band,t,7200,.083,.044);
  if(boss&&step%2===0)pluck(root-2,.085,.45);
  if(!step&&bar%4===0){
   const f=freq(root+5);play(band,t,f,f,2,.045);play(band,t,f*2.71,f*2.7,.8,.012)
  }
 }
 return {ctx,beat,play,air,band,music,effects,voice,limits:{},next:0,i:0,key:'',lastGain:-1}
}
function resetVolumes(){
 if(!studio)return;
 for(let id of Object.keys(mix)){
  const g=studio[id].gain;
  g.setTargetAtTime(mute?0:mix[id]/100,audio.currentTime,.025)
 }
}
function unlock(){
 try{
  if(!audio){
   audio=new (window.AudioContext||window.webkitAudioContext)();
   studio=makeStudio(audio);resetVolumes();setInterval(pumpMusic,48)
  }
  if(audio.state==='suspended'||audio.state==='interrupted')audio.resume().catch(()=>{});
  pumpMusic()
 }catch{}
}
function trackId(){return mode==='ready'?0:realm()}
function pumpMusic(){
 if(!studio)return;
 const s=studio,t=audio.currentTime,id=trackId(),boss=!!elite&&['run','pause','level'].includes(mode);
 const resting=activePanel!=='mixer'&&['map','pause','level','choose'].includes(mode);
 const gain=mute||!mix.music||document.hidden||mode==='end'||mode==='festival'?0:t<speakingUntil?.18:resting||mode==='pass'?.36:.87;
 if(gain!==s.lastGain){
  s.band.gain.setTargetAtTime(gain,t,gain<.3?.035:.16);s.lastGain=gain
 }
 if(!gain||audio.state!=='running')return;
 if(s.key!==id+'-'+boss){s.key=id+'-'+boss;s.i=0;s.next=t+.025}
 if(s.next<t-.06)s.next=t+.015;
 while(s.next<t+.16){
  s.beat(id,boss,s.i,s.next);
  s.next+=30/(musicScores[id].bpm+(boss?19:0));s.i=(s.i+1)%256
 }
}
function limited(key,delay){
 if(!studio||mute||!mix.effects||document.hidden||audio.state==='closed')return true;
 const now=audio.currentTime;
 if(now<(studio.limits[key]||0))return true;
 studio.limits[key]=now+delay;return false
}
function tone(f,to,d=.12,type='sine'){
 if(limited('t'+f,.056))return;
 studio.play(studio.effects,audio.currentTime,f,to,d,audio.currentTime<speakingUntil?.023:.073,type)
}
function cue(id){
 if(limited(id,id==='wall'?.055:.095))return;
 const s=studio,t=audio.currentTime,g=t<speakingUntil?.33:1;
 const ping=(hz,end,d,v=.12,offset=0,type='sine')=>s.play(s.effects,t+offset,hz,end,d,v*g,type);
 const hiss=(f,d,v,offset=0)=>s.air(s.effects,t+offset,f,d,v*g);
 const chime=(notes,pace=.088,vol=.105)=>notes.forEach((f,j)=>{ping(f,f,.52,vol,j*pace,'bell');ping(2.63*f,2.63*f,.14,vol*.21,j*pace)});
 switch(id){
  case 'tap':ping(612,466,.09,.071,0,'silk');break;
  case 'shoot':hiss(1650,.102,.062);ping(324,525,.11,.058);break;
  case 'wall':ping(851,782,.125,.08);ping(1588,1450,.113,.032);break;
  case 'catch':chime([587,880,1175],.048,.115);break;
  case 'break':hiss(2750,.168,.21);hiss(817,.21,.17);ping(161,47,.24,.21);chime([987,1319],.032,.052);break;
  case 'water':ping(430,1030,.127,.11);ping(692,1030,.097,.076,.047);hiss(3650,.16,.058);break;
  case 'fire':hiss(460,.31,.34);ping(142,43,.31,.205);hiss(1920,.18,.1);break;
  case 'blade':hiss(4250,.22,.146);ping(1570,1180,.29,.058);ping(2350,1900,.19,.031);break;
  case 'upgrade':chime([392,587,784,988],.072);break;
  case 'fuse':chime([440,659,880,1318,1760],.082);hiss(1400,.48,.15);break;
  case 'alert':ping(523,493,.16,.13,0,'silk');ping(784,740,.17,.137,.147,'silk');break;
  case 'boss':ping(130,65,1.45,.22);ping(223,214,1.83,.11);hiss(1920,.49,.12);break;
  case 'tide':hiss(470,.54,.33);hiss(1820,.51,.24,.09);ping(94,46,.51,.17);break;
  case 'win':chime([392,494,587,784,988,1175],.115,.14);break;
  case 'fail':chime([523,392,294,196],.152,.12);break
 }
}
function audioUI(){
 const open=()=>{
  unlock();if(mode==='run')pause();
  showPanel('mixer');syncMixer()
 };
 $('sound').onclick=$('homeSound').onclick=open;
 for(const id of Object.keys(mix)){
  const slider=$(id+'Vol');
  slider.oninput=()=>{
   mix[id]=Number(slider.value);mute=false;
   if(id==='voice'&&!mix.voice)stopSpeech();
   resetVolumes();syncMixer();pumpMusic()
  };
  slider.onchange=()=>{savePrefs();if(id==='effects')cue('catch');if(id==='voice'&&mix.voice)previewVoice()}
 }
 $('silence').onclick=()=>{mute=!mute;if(mute)stopSpeech();resetVolumes();syncMixer();pumpMusic();savePrefs()};
 document.addEventListener('pointerdown',unlock,{once:true,capture:true});
 document.addEventListener('keydown',unlock,{once:true,capture:true});
 document.addEventListener('click',e=>{if(e.target.closest('button')&&e.target.id!=='silence')cue('tap')});
 document.addEventListener('visibilitychange',()=>{
  if(!audio)return;
  if(document.hidden){stopSpeech();audio.suspend().catch(()=>{})}
  else if(mode!=='pause')unlock()
 });
 syncMixer()
}
function syncMixer(){
 for(const id of Object.keys(mix)){
  $(id+'Vol').value=mix[id];$(id+'Value').textContent=mix[id]+'%'
 }
 $('track').textContent='正在试听 · '+musicScores[trackId()].title;
 $('silence').textContent=mute?'恢复声音':'全部静音';
 $('homeSound').textContent=$('sound').textContent=mute?'×':'♫'
}
