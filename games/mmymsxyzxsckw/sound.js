'use strict';
// Original, locally synthesized 8-bit effects. No downloads or network requests.
const SOUND_KEY='fanverse-sound-v1';
let soundOn=true,soundVolume=.6,audioContext,soundBus;
try{const s=JSON.parse(localStorage.getItem(SOUND_KEY));if(s){soundOn=s.enabled!==false;if(Number.isFinite(s.volume))soundVolume=Math.max(0,Math.min(1,s.volume));}}catch{}
function saveSoundSettings(){try{localStorage.setItem(SOUND_KEY,JSON.stringify({enabled:soundOn,volume:soundVolume}));}catch{}}
function warmAudio(){
  if(!soundOn)return false;
  try{
    if(!audioContext||audioContext.state==='closed'){
      const Context=window.AudioContext||window.webkitAudioContext;if(!Context)return false;
      audioContext=new Context();soundBus=audioContext.createGain();soundBus.gain.value=soundVolume*.45;soundBus.connect(audioContext.destination);
    }
    if(audioContext.state==='suspended')audioContext.resume().catch(()=>{});
    return true;
  }catch{return false;}
}
function syncSoundUI(){
  const button=$('#sound-btn');button.setAttribute('aria-label',soundOn?'关闭音效':'开启音效');button.title=soundOn?'关闭音效':'开启音效';button.setAttribute('aria-pressed',String(soundOn));$('#sound-btn .sound-off').hidden=soundOn;
  $('#sound-enabled').checked=soundOn;$('#sound-volume').value=Math.round(soundVolume*100);$('#sound-volume-value').textContent=Math.round(soundVolume*100)+'%';$('#sound-status').textContent=soundOn?'已开启 · '+Math.round(soundVolume*100)+'%':'已静音';
  if(soundBus){const t=audioContext.currentTime;soundBus.gain.cancelScheduledValues(t);soundBus.gain.setValueAtTime(soundOn?soundVolume*.45:0,t);}
}
function setSoundEnabled(enabled){soundOn=enabled;if(enabled)warmAudio();syncSoundUI();saveSoundSettings();if(enabled)playSound('SR');}
function playSound(kind){
  if(!soundOn||soundVolume===0||!warmAudio())return;
  const now=audioContext.currentTime+.012;
  const tone=(frequency,offset,duration=.1,type='square',volume=.1,endFrequency)=>{
    const o=audioContext.createOscillator(),gain=audioContext.createGain(),start=now+offset;
    o.type=type;o.frequency.setValueAtTime(frequency,start);if(endFrequency)o.frequency.exponentialRampToValueAtTime(endFrequency,start+duration);
    gain.gain.setValueAtTime(.0001,start);gain.gain.exponentialRampToValueAtTime(volume,start+.005);gain.gain.exponentialRampToValueAtTime(.0001,start+duration);
    o.connect(gain);gain.connect(soundBus);o.start(start);o.stop(start+duration+.02);o.onended=()=>{o.disconnect();gain.disconnect();};
  };
  try{
    if(kind==='draw'){
      [196,262,330,392,523].forEach((n,i)=>tone(n,i*.075,.1,'square',.075));
      [0,.08,.16,.24,.32].forEach(t=>tone(100,t,.035,'triangle',.16,45));
    }else if(kind==='flip')tone(950,0,.065,'triangle',.09,210);
    else if(kind==='SSR'){
      [523.25,659.25,783.99,1046.5,1318.5,1567.98].forEach((n,i)=>tone(n,i*.07,.24,'square',.075));
      [523.25,659.25,783.99].forEach(n=>tone(n,.49,.65,'triangle',.13));
      [2093,2637,3136].forEach((n,i)=>tone(n,.55+i*.12,.18,'sine',.075));
    }else if(kind==='SR') [440,554.37,659.25,880].forEach((n,i)=>tone(n,i*.07,.18,'square',.075));
    else if(kind==='R') [392,523.25].forEach((n,i)=>tone(n,i*.075,.14,'triangle',.16));
    else if(kind==='aiStart') [330,440,659,880].forEach((n,i)=>tone(n,i*.065,.1,'square',.075));
    else if(kind==='aiStop') [523,392,330].forEach((n,i)=>tone(n,i*.07,.13,'triangle',.12));
    else if(kind==='finish') [523,659,784,1047].forEach((n,i)=>tone(n,i*.1,.22,'triangle',.12));
    else tone(660,0,.045,'square',.055,880);
  }catch{/* Audio availability must never interrupt drawing or saving. */}
}
function setupSound(){
  syncSoundUI();
  document.addEventListener('pointerdown',warmAudio,{capture:true,passive:true});
  document.addEventListener('keydown',warmAudio,{capture:true});
  $('#sound-btn').addEventListener('click',()=>setSoundEnabled(!soundOn));
  $('#sound-enabled').addEventListener('change',e=>setSoundEnabled(e.target.checked));
  $('#sound-volume').addEventListener('input',e=>{soundVolume=Number(e.target.value)/100;warmAudio();syncSoundUI();saveSoundSettings();});
  $('#sound-volume').addEventListener('change',()=>playSound('R'));
  $('#sound-test').addEventListener('click',()=>{if(!soundOn)setSoundEnabled(true);if(soundVolume===0){soundVolume=.6;syncSoundUI();saveSoundSettings();}playSound('SSR');});
  document.addEventListener('click',e=>{if(e.target.closest('.nav-btn,.filter,.spot-card,.fan-card,.dialog-close,[data-close]'))playSound('click');});
}
