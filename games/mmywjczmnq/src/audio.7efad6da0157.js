'use strict';
const audioFX=(()=>{
 let context,main,bed,hiss,rolling,air,active=new Set(),bank={},muted=false,decoded;
 const tracks={},layers={};
 try{muted=localStorage.getItem('coil_mute')==='1'}catch{}
 function decode(){
  if(!window.AudioContext&&!window.webkitAudioContext)return;
  if(context){if(!muted&&mode!=='pause')context.resume().catch(()=>{});return decoded}
  context=new (window.AudioContext||window.webkitAudioContext)();
  main=context.createGain();
  const limiter=context.createDynamicsCompressor();
  limiter.threshold.value=-7;limiter.knee.value=10;limiter.ratio.value=8;limiter.attack.value=.002;limiter.release.value=.13;
  // Catch overlapping explosions without flattening the music between hits.
  const peaks=context.createWaveShaper();
  peaks.curve=Float32Array.from({length:2049},(_,i)=>{
   const x=(i-1024)/1024;
   return abs(x)<.56?x:Math.sign(x)*(.56+.32*Math.tanh((abs(x)-.56)/.32))
  });
  main.connect(limiter);limiter.connect(peaks);peaks.connect(context.destination);
  main.gain.value=muted?0:.9;
  let noise=hiss=context.createBuffer(1,context.sampleRate*2,context.sampleRate),data=noise.getChannelData(0);
  for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
  function layer(freq,type,q){
   let s=context.createBufferSource(),f=context.createBiquadFilter(),g=context.createGain();
   s.buffer=noise;s.loop=true;f.type=type;f.frequency.value=freq;f.Q.value=q;
   s.connect(f);f.connect(g);g.gain.value=0;g.connect(main);s.start();return {f,g:g.gain}
  }
  rolling=layer(170,'lowpass',5);air=layer(550,'lowpass',.3);bed=layer(1430,'bandpass',.61);
  function load(source,dest){
   return Promise.all(Object.entries(source).map(([name,b64])=>new Promise(resolve=>{
    const raw=atob(b64),bytes=new Uint8Array(raw.length);
    for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
    context.decodeAudioData(bytes.buffer,b=>{dest[name]=b;resolve()},resolve)
   })))
  }
  decoded=Promise.all([load(samples,bank),load(musicTracks,tracks)]);
  return decoded
 }
 function play(key,vol=1,rate=1,delay=0){
  if(!context||!bank[key]||muted)return;
  let src=context.createBufferSource(),g=context.createGain();
  const balance=key.startsWith('hit')?.57:key==='boom'?.5:key==='debris'?.8:1;
  src.buffer=bank[key];src.playbackRate.value=rate;g.gain.value=vol*balance;src.connect(g);g.connect(main);
  src.start(context.currentTime+delay);active.add(src);src.onended=()=>{active.delete(src);src.disconnect();g.disconnect()}
 }
 function thud(level=1){
  if(!context||muted)return;
  let t=context.currentTime,o=context.createOscillator(),g=context.createGain();
  o.frequency.setValueAtTime(117,t);o.frequency.exponentialRampToValueAtTime(31,t+.17);
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.54*level,t+.007);g.gain.exponentialRampToValueAtTime(.0001,t+.26);
  o.connect(g);g.connect(main);o.start(t);o.stop(t+.29);o.onended=()=>{g.disconnect();o.disconnect()}
 }
 function hum(speed=0,ground=true,angle=0,slow=1){
  if(!context)return;let t=context.currentTime;
  rolling.f.frequency.setTargetAtTime(96+speed*2.55*slow,t,.06);
  rolling.g.setTargetAtTime(ground?(.24+.05*cos(angle))*speed/39:0,t,.04);
  air.g.setTargetAtTime((ground?.095:.168)*speed/39,t,.09);
  bed.g.setTargetAtTime(ground?.017*speed/39:0,t,.1)
 }
 function stop(){for(let s of active)s.stop();active.clear();hum();delete layers.road;delete layers.cyber}
 // Keep the road arrangement moving under each drop. The game clock decides
 // when the drop ends, even in slow motion or with a longer rush.
 function music(r){
  if(!context)return;
  const now=context.currentTime,done=r.final>=0||mode==='end',rush=r.rush>0&&!!tracks.cyber;
  function setLayer(name,volume,fade,offset=0){
   if(!tracks[name])return;
   if(!layers[name]&&volume){
    const src=context.createBufferSource(),amp=context.createGain();
    src.buffer=tracks[name];src.loop=true;src.loopStart=name==='road'?8:0;
    src.connect(amp);amp.connect(main);amp.gain.value=0;
    src.onended=()=>{active.delete(src);src.disconnect();amp.disconnect()};
    active.add(src);src.start(now,offset);layers[name]={src,gain:amp.gain}
   }
   const l=layers[name];if(!l||l.volume===volume)return;
   l.volume=volume;l.gain.setTargetAtTime(volume,now,fade);
   if(!volume){l.src.stop(now+5*fade);delete layers[name]}
  }
  const road=mode==='pick'?.14:r.wall<1.6?.34:r.s<300?.46:.51;
  setLayer('road',done?0:rush?.018:road,done?.22:rush?.026:.16);
  setLayer('cyber',!done&&rush?.72:0,rush?.009:.063,r.rushCount%2?0:6)
 }
 function icon(){$('soundUse').setAttribute('href',muted?'#mut':'#snd');$('audio').setAttribute('aria-pressed',String(!muted))}
 $('audio').onclick=()=>{muted=!muted;icon();if(!muted)decode();if(main)main.gain.setTargetAtTime(muted?0:.9,context.currentTime,.014);try{localStorage.setItem('coil_mute',muted?'1':'0')}catch{}};
 icon();
 function ping(freq){
  if(!context||muted)return;
  for(let j=0;j<2;j++){
   let t=context.currentTime+.067*j,s=context.createOscillator(),g=context.createGain();s.type='sine';s.frequency.value=freq*(1+.46*j);
   g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(.177,t+.01);g.gain.exponentialRampToValueAtTime(.0001,t+.26);
   s.connect(g);g.connect(main);s.start(t);s.stop(t+.28);s.onended=()=>{s.disconnect();g.disconnect()}
  }
 }
 let sweep,launchWave;
 function synth(kind){
  const turbo=kind!=='throw',sr=32000,len=turbo?.78:1.08;
  const buffer=context.createBuffer(1,Math.floor(sr*len),sr),data=buffer.getChannelData(0);
  const rng=randGen(526);
  let low=0,ph=0,laser=0,wind=0;
  for(let i=0;i<data.length;i++){
   const t=i/sr,n=rng()*2-1;low+=.12*(n-low);wind+=.026*(low-wind);
   const high=n-low;
   if(!turbo){
    const v=smooth(.06,.52,t)*(1-smooth(.55,1.08,t));
    ph+=TAU*(41+128*v)/sr;
    data[i]=(.26*sin(ph)+.14*sin(2*ph)+low*1.5+wind*1.8)*v+.12*high*exp(-abs(t-.49)*17);continue
   }
   laser+=TAU*(135+1360*exp(-t*9)+106*sin(17*t)*exp(-t*2))/sr;
   const whoosh=(.38*sin(laser)+.19*sin(laser*1.5)+.82*low)*exp(-t*4.5);
   data[i]=Math.tanh(whoosh*1.26)*smooth(0,.004,t)*(1-smooth(.54,.78,t))
  }
  return buffer
 }
 function cue(buffer,gain){
  if(!context||muted)return;
  const src=context.createBufferSource(),g=context.createGain();
  src.buffer=buffer;src.connect(g);g.gain.value=gain;g.connect(main);active.add(src);
  src.onended=()=>{active.delete(src);src.disconnect();g.disconnect()};src.start(context.currentTime)
 }
 function throwSound(){if(context&&!muted)cue(launchWave??=synth('throw'),.84)}
 function roar(duration=3){
  if(!context||muted)return;
  cue(sweep??=synth('turbo'),.8);
  const start=context.currentTime;
  for(let i=0;i<3;i++){
   const s=i===2?context.createBufferSource():context.createOscillator(),filter=context.createBiquadFilter(),g=context.createGain();
   if(i===2){s.buffer=hiss;s.loop=true}
   else{
    s.type=i?'triangle':'sawtooth';s.frequency.setValueAtTime(51+i*6,start);
    s.frequency.exponentialRampToValueAtTime(152+i*17,start+.51);
    s.frequency.linearRampToValueAtTime(102+i*14,start+.62);
    s.frequency.exponentialRampToValueAtTime(186+i*24,start+duration-.37);
    s.frequency.linearRampToValueAtTime(55,start+duration+.15)
   }
   filter.type=i===2?'bandpass':'lowpass';filter.Q.value=i===2?.74:2;
   filter.frequency.setValueAtTime(120,start);filter.frequency.exponentialRampToValueAtTime(i===2?2200:610,start+.32);
   filter.frequency.exponentialRampToValueAtTime(184,start+duration+.15);
   g.gain.setValueAtTime(.001,start);g.gain.exponentialRampToValueAtTime(i===2?.29:.132,start+.065);
   g.gain.linearRampToValueAtTime(i===2?.083:.071,start+.67);g.gain.linearRampToValueAtTime(.064,start+duration-.28);
   g.gain.exponentialRampToValueAtTime(.001,start+duration+.15);s.connect(filter);filter.connect(g);g.connect(main);
   active.add(s);s.onended=()=>{active.delete(s);s.disconnect();filter.disconnect();g.disconnect()};s.start(start);s.stop(start+duration+.2)
  }
 }
 return {throwSound,roar,play,decode,thud,hum,stop,music,ping,pause:()=>{if(context)context.suspend().catch(()=>{})},resume:()=>context?.resume().catch(()=>{}),get count(){return Object.keys(bank).length}}
})();
