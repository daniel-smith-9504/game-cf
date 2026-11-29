(function(root,factory){
 if(typeof module==='object'&&module.exports)module.exports=factory();
 else root.ReactorMidi=factory();
})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';

const MAX_MIDI_BYTES=16*1024*1024;
const MAX_RAW_EVENTS=600000;
const MAX_NOTES=120000;
const SLICE_SEC=0.02;
const MAX_PER_SLICE=32;
const MAX_NOTE_HOLD_SEC=30.0;
const MAX_DANGLING_SEC=8.0;
const MIN_TEMPO_US=5000;
const MAX_TEMPO_US=60000000;

function toUint8(input){
 if(input instanceof Uint8Array)return input;
 if(ArrayBuffer.isView(input))return new Uint8Array(input.buffer,input.byteOffset,input.byteLength);
 if(input instanceof ArrayBuffer)return new Uint8Array(input);
 throw new Error('MIDI 数据格式无效。');
}

function readU16(bytes,pos){return (bytes[pos]<<8)|bytes[pos+1];}
function readU32(bytes,pos){return ((bytes[pos]<<24)|(bytes[pos+1]<<16)|(bytes[pos+2]<<8)|bytes[pos+3])>>>0;}

function smpteRate(division){
 const rawFps=(division>>8)&0xFF;
 const signedFps=rawFps>=128?rawFps-256:-rawFps;
 const absFps=Math.abs(signedFps);
 const tpf=division&0xFF;
 if(!tpf||(absFps!==24&&absFps!==25&&absFps!==29&&absFps!==30)){
  throw new Error('不支持的 MIDI 时间精度（SMPTE 编码无效）。');
 }
 const exactFps=absFps===29?(30000/1001):absFps;
 return exactFps*tpf;
}

function resolveSequence(format,tracksList,division,isSmpte,tpqn,smpteTicksPerSec){
 const tempoEvents=[];
 const channelEvents=[];
 let maxTick=0;

 for(let tIdx=0;tIdx<tracksList.length;tIdx++){
  const tr=tracksList[tIdx];
  if(tr.maxTick>maxTick)maxTick=tr.maxTick;
  for(let i=0;i<tr.tempoEvents.length;i++)tempoEvents.push(tr.tempoEvents[i]);
  for(let i=0;i<tr.events.length;i++)channelEvents.push(tr.events[i]);
 }

 tempoEvents.sort((a,b)=>(a.tick-b.tick)||(a.trackIdx-b.trackIdx)||(a.order-b.order));
 const tempos=[{tick:0,us:500000,sec:0}];
 for(let i=0;i<tempoEvents.length;i++){
  const ev=tempoEvents[i];
  const last=tempos[tempos.length-1];
  if(ev.tick===last.tick){
   last.us=ev.us;
  }else{
   const dtSec=isSmpte?(ev.tick-last.tick)/smpteTicksPerSec:((ev.tick-last.tick)/tpqn)*(last.us/1e6);
   tempos.push({tick:ev.tick,us:ev.us,sec:last.sec+dtSec});
  }
 }

 function tickToSec(tick){
  if(isSmpte)return tick/smpteTicksPerSec;
  let lo=0,hi=tempos.length-1;
  while(lo<hi){
   const mid=(lo+hi+1)>>1;
   if(tempos[mid].tick<=tick)lo=mid;
   else hi=mid-1;
  }
  const seg=tempos[lo];
  return seg.sec+((tick-seg.tick)/tpqn)*(seg.us/1e6);
 }

 // Preserve original event order within the same track and tick.
 channelEvents.sort((a,b)=>(a.tick-b.tick)||(a.trackIdx-b.trackIdx)||(a.order-b.order));

 const chState=Array.from({length:16},()=>({
  prog:0,
  vol:100/127,
  expr:1,
  sustain:false,
  bend:0,
  active:Array.from({length:128},()=>null),
  sustained:[],
 }));

 const notes=[];

 function finishNote(noteObj,endSec,maxCap=MAX_NOTE_HOLD_SEC){
  if(!noteObj||noteObj._closed)return;
  noteObj._closed=true;
  const cap=noteObj.ch===9?0.9:maxCap;
  noteObj.d=Math.max(0.03,Math.min(cap,endSec-noteObj.t));
 }

 function releaseChannelSustained(ch,endSec){
  const st=chState[ch];
  for(let i=0;i<st.sustained.length;i++){
   finishNote(st.sustained[i],endSec);
  }
  st.sustained.length=0;
 }

 function closeAllOnChannel(ch,endSec,includeSustained,maxCap=MAX_NOTE_HOLD_SEC){
  const st=chState[ch];
  for(let pitch=0;pitch<128;pitch++){
   const queue=st.active[pitch];
   if(queue&&queue.length){
    for(let i=0;i<queue.length;i++){
     const obj=queue[i];
     if(includeSustained||!st.sustain||ch===9)finishNote(obj,endSec,maxCap);
     else if(!obj._closed)st.sustained.push(obj);
    }
    queue.length=0;
   }
  }
  if(includeSustained)releaseChannelSustained(ch,endSec);
 }

 for(let i=0;i<channelEvents.length;i++){
  const ev=channelEvents[i];
  const st=chState[ev.ch];
  const sec=tickToSec(ev.tick);

  if(ev.kind==='prog'){
   st.prog=ev.n;
  }else if(ev.kind==='bend'){
   st.bend=((ev.n-8192)/8192)*2;
  }else if(ev.kind==='cc'){
   if(ev.n===7)st.vol=ev.v/127;
   else if(ev.n===11)st.expr=ev.v/127;
   else if(ev.n===64){
    const down=ev.v>=64;
    if(st.sustain&&!down)releaseChannelSustained(ev.ch,sec);
    st.sustain=down;
   }else if(ev.n===120){
    // All Sound Off silences sound immediately while keeping controller states intact.
    closeAllOnChannel(ev.ch,sec,true);
   }else if(ev.n===123){
    // All Notes Off releases held keys, honoring CC64 sustain pedal if currently pressed.
    closeAllOnChannel(ev.ch,sec,false);
   }else if(ev.n===121){
    st.expr=1;
    st.bend=0;
    if(st.sustain){st.sustain=false;releaseChannelSustained(ev.ch,sec);}
   }
  }else if(ev.kind==='off'){
   const queue=st.active[ev.n];
   if(queue&&queue.length){
    const noteObj=queue.shift();
    if(!noteObj._closed){
     if(st.sustain&&ev.ch!==9)st.sustained.push(noteObj);
     else finishNote(noteObj,sec);
    }
   }
  }else if(ev.kind==='on'){
   let queue=st.active[ev.n];
   if(!queue){queue=[];st.active[ev.n]=queue;}
   // End audible overlap cleanly while preserving FIFO NoteOff slots for each NoteOn.
   if(queue.length){
    const prev=queue[queue.length-1];
    finishNote(prev,sec);
   }
   const gainMul=st.vol*st.expr;
   const noteObj={
    t:sec,
    d:ev.ch===9?0.35:0.45,
    ch:ev.ch,
    n:ev.n,
    v:gainMul>0?Math.max(0.03,Math.min(1,(ev.v/127)*gainMul)):0,
    p:st.prog,
    b:ev.ch===9?0:st.bend,
    _closed:false,
   };
   if(noteObj.v>0)notes.push(noteObj);
   else noteObj._closed=true;
   if(ev.ch===9)finishNote(noteObj,sec+0.35);
   else queue.push(noteObj);
  }
 }

 const maxTickSec=tickToSec(maxTick);
 const tailSec=maxTickSec+0.25;
 for(let ch=0;ch<16;ch++){
  closeAllOnChannel(ch,tailSec,true,MAX_DANGLING_SEC);
 }

 let seqDuration=maxTickSec;
 for(let i=0;i<notes.length;i++){
  const end=notes[i].t+notes[i].d;
  if(end>seqDuration)seqDuration=end;
 }
 return{notes,duration:seqDuration};
}

function parseMidi(input){
 const bytes=toUint8(input);
 if(bytes.byteLength<14)throw new Error('这个 MIDI 文件过短或已损坏。');
 if(bytes.byteLength>MAX_MIDI_BYTES)throw new Error('MIDI 文件超过 16 MB 上限，无法加载。');
 if(bytes[0]!==0x4D||bytes[1]!==0x54||bytes[2]!==0x68||bytes[3]!==0x64){
  throw new Error('不是有效的标准 MIDI 文件（缺少 MThd 文件头）。');
 }
 const headerLen=readU32(bytes,4);
 if(headerLen<6||8+headerLen>bytes.byteLength)throw new Error('MIDI 文件头已损坏。');
 const format=readU16(bytes,8);
 const declaredTracks=readU16(bytes,10);
 const division=readU16(bytes,12);
 if(format>2||division===0)throw new Error('不支持的 MIDI 格式或时间精度。');

 const isSmpte=(division&0x8000)!==0;
 let tpqn=480,smpteTicksPerSec=0;
 if(isSmpte)smpteTicksPerSec=smpteRate(division);
 else tpqn=division;

 let pos=8+headerLen;
 let rawEventCount=0;
 let eventOrder=0;
 const parsedTracks=[];

 while(pos+8<=bytes.byteLength){
  const c0=bytes[pos],c1=bytes[pos+1],c2=bytes[pos+2],c3=bytes[pos+3];
  const chunkLen=readU32(bytes,pos+4);
  const chunkStart=pos+8;
  const chunkEnd=Math.min(bytes.byteLength,chunkStart+chunkLen);
  if(c0===0x4D&&c1===0x54&&c2===0x72&&c3===0x6B){
   if(parsedTracks.length>=256){
    throw new Error('MIDI 音轨数超过 256 条上限，无法加载。');
   }
   const trackIdx=parsedTracks.length;
   const trackTempos=[];
   const trackEvs=[];
   let p=chunkStart;
   let tick=0;
   let running=0;

   const readVarLen=()=>{
    let val=0;
    for(let i=0;i<4;i++){
     if(p>=chunkEnd)return -1;
     const b=bytes[p++];
     val=(val<<7)|(b&0x7F);
     if((b&0x80)===0)return val;
    }
    throw new Error('MIDI 时间编码（VLQ）已损坏。');
   };

   while(p<chunkEnd){
    const delta=readVarLen();
    if(delta<0)break;
    tick+=delta;
    if(p>=chunkEnd)break;

    let status=bytes[p];
    let firstData=-1;
    if(status>=0x80){
     p++;
     if(status<0xF0)running=status;
    }else{
     if(running<0x80)throw new Error('MIDI 音轨状态字节缺失或已损坏。');
     status=running;
     firstData=bytes[p++];
    }

    if(status===0xFF){
     running=0;
     if(p>=chunkEnd)break;
     const metaType=bytes[p++];
     const metaLen=readVarLen();
     if(metaLen<0||p+metaLen>chunkEnd)break;
     if(metaType===0x2F)break;
     if(metaType===0x51&&metaLen===3){
      const rawUs=(bytes[p]<<16)|(bytes[p+1]<<8)|bytes[p+2];
      if(rawUs>0){
       if(rawEventCount>=MAX_RAW_EVENTS)throw new Error('MIDI 事件数超过限制，无法加载。');
       const clampedUs=Math.max(MIN_TEMPO_US,Math.min(MAX_TEMPO_US,rawUs));
       trackTempos.push({tick,trackIdx,us:clampedUs,order:eventOrder++});
       rawEventCount++;
      }
     }
     p+=metaLen;
     continue;
    }

    if(status===0xF0||status===0xF7){
     running=0;
     const sysLen=readVarLen();
     if(sysLen<0)break;
     p=Math.min(chunkEnd,p+sysLen);
     continue;
    }

    if(status>=0xF1){
     running=0;
     const skipBytes=status===0xF2?2:(status===0xF1||status===0xF3)?1:0;
     if(p+skipBytes>chunkEnd)break;
     p+=skipBytes;
     continue;
    }

    const hi=status&0xF0;
    const ch=status&0x0F;
    const oneByte=(hi===0xC0||hi===0xD0);
    let d1=firstData;
    if(d1<0){
     if(p>=chunkEnd)break;
     d1=bytes[p++];
    }
    let d2=0;
    if(!oneByte){
     if(p>=chunkEnd)break;
     d2=bytes[p++];
    }

    if(rawEventCount>=MAX_RAW_EVENTS){
     throw new Error('MIDI 事件数超过限制，无法加载。');
    }

    if(hi===0x80){
     trackEvs.push({trackIdx,tick,order:eventOrder++,kind:'off',ch,n:d1&0x7F,v:0});
     rawEventCount++;
    }else if(hi===0x90){
     const vel=d2&0x7F;
     if(vel===0)trackEvs.push({trackIdx,tick,order:eventOrder++,kind:'off',ch,n:d1&0x7F,v:0});
     else trackEvs.push({trackIdx,tick,order:eventOrder++,kind:'on',ch,n:d1&0x7F,v:vel});
     rawEventCount++;
    }else if(hi===0xB0){
     const cc=d1&0x7F,val=d2&0x7F;
     if(cc===7||cc===11||cc===64||cc===120||cc===121||cc===123){
      trackEvs.push({trackIdx,tick,order:eventOrder++,kind:'cc',ch,n:cc,v:val});
      rawEventCount++;
     }
    }else if(hi===0xC0){
     trackEvs.push({trackIdx,tick,order:eventOrder++,kind:'prog',ch,n:d1&0x7F,v:0});
     rawEventCount++;
    }else if(hi===0xE0){
     const bend=((d2&0x7F)<<7)|(d1&0x7F);
     trackEvs.push({trackIdx,tick,order:eventOrder++,kind:'bend',ch,n:bend,v:0});
     rawEventCount++;
    }
   }
   parsedTracks.push({tempoEvents:trackTempos,events:trackEvs,maxTick:tick});
  }
  pos=chunkEnd;
 }

 if(parsedTracks.length===0||(declaredTracks>0&&parsedTracks.length===0)){
  throw new Error('这个 MIDI 文件不包含有效的音轨。');
 }

 let notes=[];
 let duration=0;

 if(format===2){
  let seqOffset=0;
  for(let i=0;i<parsedTracks.length;i++){
   const res=resolveSequence(2,[parsedTracks[i]],division,isSmpte,tpqn,smpteTicksPerSec);
   for(let k=0;k<res.notes.length;k++){
    const n=res.notes[k];
    n.t+=seqOffset;
    notes.push(n);
   }
   seqOffset+=res.duration;
   if(i+1<parsedTracks.length)seqOffset+=0.25;
  }
  duration=seqOffset;
 }else{
  const res=resolveSequence(format,parsedTracks,division,isSmpte,tpqn,smpteTicksPerSec);
  notes=res.notes;
  duration=res.duration;
 }

 if(notes.length===0){
  throw new Error('这个 MIDI 文件里没有可播放的音符。');
 }

 notes.sort((a,b)=>(a.t-b.t)||(a.n-b.n));

 let finalNotes=notes;
 let thinned=false;

 if(finalNotes.length>MAX_PER_SLICE){
  const compacted=[];
  let sliceStart=0;
  while(sliceStart<finalNotes.length){
   const bucketId=Math.floor(finalNotes[sliceStart].t/SLICE_SEC);
   let sliceEnd=sliceStart+1;
   while(sliceEnd<finalNotes.length&&Math.floor(finalNotes[sliceEnd].t/SLICE_SEC)===bucketId){
    sliceEnd++;
   }
   const count=sliceEnd-sliceStart;
   if(count<=MAX_PER_SLICE){
    for(let k=sliceStart;k<sliceEnd;k++)compacted.push(finalNotes[k]);
   }else{
    thinned=true;
    let loIdx=sliceStart,hiIdx=sliceStart;
    for(let k=sliceStart+1;k<sliceEnd;k++){
     if(finalNotes[k].n<finalNotes[loIdx].n)loIdx=k;
     if(finalNotes[k].n>finalNotes[hiIdx].n)hiIdx=k;
    }
    const chosen=new Set([loIdx,hiIdx]);
    const rest=[];
    for(let k=sliceStart;k<sliceEnd;k++){
     if(!chosen.has(k))rest.push(k);
    }
    rest.sort((ia,ib)=>(finalNotes[ib].v-finalNotes[ia].v)||(ia-ib));
    const slicePicks=[loIdx];
    if(hiIdx!==loIdx)slicePicks.push(hiIdx);
    for(let k=0;k<rest.length&&slicePicks.length<MAX_PER_SLICE;k++){
     slicePicks.push(rest[k]);
    }
    slicePicks.sort((ia,ib)=>ia-ib);
    for(let k=0;k<slicePicks.length;k++)compacted.push(finalNotes[slicePicks[k]]);
   }
   sliceStart=sliceEnd;
  }
  finalNotes=compacted;
 }

 if(finalNotes.length>MAX_NOTES){
  thinned=true;
  const sampled=[];
  for(let k=0;k<MAX_NOTES;k++){
   const idx=Math.floor(k*finalNotes.length/MAX_NOTES);
   sampled.push(finalNotes[idx]);
  }
  finalNotes=sampled;
 }

 let maxDuration=0.5;
 for(let i=0;i<finalNotes.length;i++){
  delete finalNotes[i]._closed;
  if(finalNotes[i].d>maxDuration)maxDuration=finalNotes[i].d;
  const end=finalNotes[i].t+finalNotes[i].d;
  if(end>duration)duration=end;
 }
 if(!(duration>0))throw new Error('这个 MIDI 文件里没有可播放的音符。');

 return{
  format,
  tracks:parsedTracks.length,
  division,
  duration,
  maxNoteDur:maxDuration,
  notes:finalNotes,
  thinned,
 };
}

function midiToFreq(note){
 return 440*Math.pow(2,(note-69)/12);
}

function timbreFor(program){
 if(program>=32&&program<=39)return'bass';
 if(program<=23)return'keys';
 if((program>=24&&program<=31)||program===45||program===46||(program>=104&&program<=111))return'pluck';
 if((program>=40&&program<=55)||(program>=88&&program<=103))return'pad';
 return'lead';
}

class MidiPlayer{
 constructor(context,parsed,options={}){
  this.context=context;
  this.parsed=parsed;
  this.notes=parsed?.notes||[];
  this.duration=Math.max(0.05,Number(parsed?.duration)||0);
  this.maxNoteDur=Math.max(0.5,Number(parsed?.maxNoteDur)||MAX_NOTE_HOLD_SEC);
  this.mobile=!!options.mobile;
  this.loop=options.loop!==undefined?!!options.loop:true;
  this.onEnded=typeof options.onEnded==='function'?options.onEnded:null;
  this.maxVoices=this.mobile?20:32;

  this._playing=false;
  this._disposed=false;
  this._songOffset=0;
  this._startCtxTime=0;
  this._lastPumpSong=0;
  this._nextIndex=0;
  this._timer=0;
  this._activeVoices=new Set();
  this._noiseBuffer=null;

  this.master=context.createGain();
  this.master.gain.value=0.65;
  this.output=context.createGain();
  this.output.gain.value=1;
  this.limiter=typeof context.createDynamicsCompressor==='function'?context.createDynamicsCompressor():null;
  if(this.limiter){
   if(this.limiter.threshold)this.limiter.threshold.value=-10;
   if(this.limiter.knee)this.limiter.knee.value=12;
   if(this.limiter.ratio)this.limiter.ratio.value=8;
   if(this.limiter.attack)this.limiter.attack.value=0.003;
   if(this.limiter.release)this.limiter.release.value=0.12;
   this.master.connect(this.limiter);
   this.limiter.connect(this.output);
  }else{
   this.master.connect(this.output);
  }
 }

 get paused(){return !this._playing;}

 get currentTime(){
  if(!this._playing)return Math.max(0,Math.min(this.duration,this._songOffset));
  const nowCtx=this._nowCtx();
  const pos=this._songOffset+Math.max(0,nowCtx-this._startCtxTime);
  if(this.loop&&this.duration>0)return pos%this.duration;
  return Math.max(0,Math.min(this.duration,pos));
 }

 _nowCtx(){
  const t=this.context?.currentTime;
  return Number.isFinite(t)&&t>=0?t:0;
 }

 _safeTime(t){
  const now=this._nowCtx();
  return Number.isFinite(t)?Math.max(now,t):now;
 }

 _getNoiseBuffer(){
  if(this._noiseBuffer)return this._noiseBuffer;
  if(typeof this.context.createBuffer!=='function')return null;
  const sr=Math.max(8000,Math.min(96000,this.context.sampleRate||44100));
  const buf=this.context.createBuffer(1,sr,sr);
  const ch=buf.getChannelData(0);
  for(let i=0;i<ch.length;i++)ch[i]=Math.random()*2-1;
  this._noiseBuffer=buf;
  return buf;
 }

 _findIndex(songTime){
  const notes=this.notes;
  let lo=0,hi=notes.length;
  while(lo<hi){
   const mid=(lo+hi)>>1;
   if(notes[mid].t<songTime)lo=mid+1;
   else hi=mid;
  }
  return lo;
 }

 _stopAllVoices(){
  const nowCtx=this._nowCtx();
  for(const v of [...this._activeVoices]){
   v.stopNow(nowCtx);
  }
  this._activeVoices.clear();
 }

 _stopTimer(){
  if(this._timer){
   clearInterval(this._timer);
   this._timer=0;
  }
 }

 _makeSpaceForVoice(nowCtx){
  for(const v of [...this._activeVoices]){
   if(v.endCtx<=nowCtx)v.stopNow(nowCtx);
  }
  while(this._activeVoices.size>=this.maxVoices){
   let victim=null;
   for(const v of this._activeVoices){
    if(!v.isBass){victim=v;break;}
   }
   if(!victim)victim=this._activeVoices.values().next().value;
   if(!victim)break;
   // Synchronous removal from _activeVoices guarantees bounded loop even before async onended fires.
   victim.stopNow(nowCtx);
  }
 }

 _scheduleSustainedAt(songTime,atCtx){
  if(this._disposed||!(songTime>0))return;
  const lookbackStart=Math.max(0,songTime-this.maxNoteDur-0.05);
  let idx=this._findIndex(lookbackStart);
  const endIdx=this._findIndex(songTime);
  for(;idx<endIdx;idx++){
   const note=this.notes[idx];
   if(note.ch===9)continue;
   const rem=note.t+note.d-songTime;
   if(rem>=0.04){
    this._spawnVoice(note,atCtx,rem);
   }
  }
 }

 _spawnVoice(note,atCtx,remDur){
  if(this._disposed||!(note.v>0))return;
  const ctx=this.context;
  const start=this._safeTime(atCtx);
  const now=this._nowCtx();

  if(note.ch===9){
   this._spawnPercussion(note.n,note.v,start);
   return;
  }

  this._makeSpaceForVoice(now);

  const freq=Math.max(20,Math.min(16000,midiToFreq(note.n+(note.b||0))));
  const kind=timbreFor(note.p||0);
  const isBass=kind==='bass'||note.n<48;
  const amp=Math.max(0.005,Math.min(0.45,note.v*(isBass?0.36:0.24)));

  const env=ctx.createGain();
  const osc=ctx.createOscillator();
  let osc2=null;
  let filter=typeof ctx.createBiquadFilter==='function'?ctx.createBiquadFilter():null;

  let attack=0.006,decay=0.14,sustainRatio=0.45,release=0.12;
  if(kind==='keys'){
   osc.type='triangle';
   osc2=ctx.createOscillator();
   osc2.type='sine';
   osc2.frequency.setValueAtTime(freq*2,start);
   attack=0.004;decay=0.18;sustainRatio=0.35;release=0.14;
   if(filter){filter.type='lowpass';filter.frequency.setValueAtTime(Math.min(9500,freq*(3.5+note.v*5)),start);}
  }else if(kind==='pluck'){
   osc.type='sawtooth';
   attack=0.003;decay=0.14;sustainRatio=0.22;release=0.09;
   if(filter){
    filter.type='lowpass';
    filter.frequency.setValueAtTime(Math.min(8500,freq*7),start);
    filter.frequency.exponentialRampToValueAtTime(Math.max(220,freq*1.8),start+Math.min(0.28,remDur));
   }
  }else if(kind==='bass'){
   osc.type='sine';
   osc2=ctx.createOscillator();
   osc2.type='triangle';
   osc2.frequency.setValueAtTime(freq,start);
   attack=0.005;decay=0.12;sustainRatio=0.68;release=0.10;
   if(filter){filter.type='lowpass';filter.frequency.setValueAtTime(Math.max(280,Math.min(2400,freq*3.5)),start);}
  }else if(kind==='pad'){
   osc.type='triangle';
   osc2=ctx.createOscillator();
   osc2.type='sawtooth';
   osc2.frequency.setValueAtTime(freq*1.003,start);
   attack=0.045;decay=0.20;sustainRatio=0.72;release=0.26;
   if(filter){filter.type='lowpass';filter.frequency.setValueAtTime(Math.min(4800,freq*3.8),start);}
  }else{
   osc.type='sawtooth';
   attack=0.012;decay=0.14;sustainRatio=0.62;release=0.14;
   if(filter){filter.type='lowpass';filter.Q.setValueAtTime(1.5,start);filter.frequency.setValueAtTime(Math.min(7200,freq*4.8),start);}
  }

  osc.frequency.setValueAtTime(freq,start);
  let subGain=null;
  if(osc2){
   subGain=ctx.createGain();
   subGain.gain.value=kind==='bass'?0.35:kind==='pad'?0.22:0.25;
   osc2.connect(subGain);
   if(filter)subGain.connect(filter);
   else subGain.connect(env);
  }
  if(filter){
   osc.connect(filter);
   filter.connect(env);
  }else{
   osc.connect(env);
  }
  env.connect(this.master);

  const noteEnd=start+Math.max(0.03,remDur);
  const stopAt=noteEnd+release;
  env.gain.setValueAtTime(0.0001,start);
  env.gain.linearRampToValueAtTime(amp,start+Math.min(attack,remDur*0.4));
  const decayAt=start+Math.min(attack+decay,remDur);
  env.gain.linearRampToValueAtTime(Math.max(0.0001,amp*sustainRatio),decayAt);
  env.gain.setValueAtTime(Math.max(0.0001,amp*sustainRatio),noteEnd);
  env.gain.exponentialRampToValueAtTime(0.0001,stopAt);

  let cleaned=false;
  const detachNodes=()=>{
   if(cleaned)return;
   cleaned=true;
   this._activeVoices.delete(voice);
   try{osc.disconnect();}catch(_){}
   try{osc2?.disconnect();}catch(_){}
   try{subGain?.disconnect();}catch(_){}
   try{filter?.disconnect();}catch(_){}
   try{env.disconnect();}catch(_){}
  };

  const voice={
   endCtx:stopAt,
   isBass,
   stopNow:(at)=>{
    this._activeVoices.delete(voice);
    const t=this._safeTime(at);
    try{
     env.gain.cancelScheduledValues?.(t);
     env.gain.setTargetAtTime?.(0.0001,t,0.004);
     const cut=t+0.015;
     osc.stop(cut);
     osc2?.stop(cut);
    }catch(_){
     detachNodes();
    }
   },
  };
  this._activeVoices.add(voice);
  osc.onended=detachNodes;
  osc.start(start);
  osc.stop(stopAt+0.02);
  if(osc2){osc2.start(start);osc2.stop(stopAt+0.02);}
 }

 _spawnPercussion(noteNum,vel,start){
  const ctx=this.context;
  const now=this._nowCtx();
  const amp=Math.max(0.005,Math.min(0.50,vel*0.36));
  const isKick=noteNum===35||noteNum===36;
  const isClosedHat=noteNum===42||noteNum===44;
  const isCymbal=noteNum===46||noteNum===49||noteNum===51||noteNum===52||noteNum===55||noteNum===57||noteNum===59;
  const isSnare=noteNum===38||noteNum===40;

  if(isKick||(!isClosedHat&&!isCymbal)){
   this._makeSpaceForVoice(now);
   const osc=ctx.createOscillator();
   const env=ctx.createGain();
   osc.type=isKick?'sine':'triangle';
   const dur=isKick?0.22:isSnare?0.13:0.15;
   const hiF=isKick?145:isSnare?185:Math.max(75,Math.min(480,midiToFreq(noteNum)*0.65));
   const loF=isKick?42:isSnare?95:hiF*0.55;
   osc.frequency.setValueAtTime(hiF,start);
   osc.frequency.exponentialRampToValueAtTime(loF,start+dur);
   env.gain.setValueAtTime(0.0001,start);
   env.gain.linearRampToValueAtTime(isKick?amp*1.1:amp*0.55,start+0.003);
   env.gain.exponentialRampToValueAtTime(0.0001,start+dur);
   osc.connect(env);
   env.connect(this.master);

   let cleaned=false;
   const detachNodes=()=>{
    if(cleaned)return;
    cleaned=true;
    this._activeVoices.delete(voice);
    try{osc.disconnect();}catch(_){}
    try{env.disconnect();}catch(_){}
   };
   const voice={
    endCtx:start+dur,
    isBass:isKick,
    stopNow:(at)=>{
     this._activeVoices.delete(voice);
     const t=this._safeTime(at);
     try{env.gain.cancelScheduledValues?.(t);osc.stop(t+0.01);}catch(_){detachNodes();}
    },
   };
   this._activeVoices.add(voice);
   osc.onended=detachNodes;
   osc.start(start);
   osc.stop(start+dur+0.02);
  }

  if(!isKick&&(isSnare||isClosedHat||isCymbal)){
   const buf=this._getNoiseBuffer();
   if(!buf||typeof ctx.createBufferSource!=='function')return;
   this._makeSpaceForVoice(now);
   const src=ctx.createBufferSource();
   src.buffer=buf;
   const env=ctx.createGain();
   const filter=typeof ctx.createBiquadFilter==='function'?ctx.createBiquadFilter():null;
   const dur=isClosedHat?0.055:isCymbal?0.32:0.16;
   if(filter){
    filter.type=isSnare?'bandpass':'highpass';
    filter.frequency.setValueAtTime(isSnare?1800:isClosedHat?6500:5200,start);
    src.connect(filter);
    filter.connect(env);
   }else{
    src.connect(env);
   }
   env.connect(this.master);
   env.gain.setValueAtTime(0.0001,start);
   env.gain.linearRampToValueAtTime(amp*(isClosedHat?0.45:isCymbal?0.40:0.75),start+0.002);
   env.gain.exponentialRampToValueAtTime(0.0001,start+dur);

   let cleaned=false;
   const detachNodes=()=>{
    if(cleaned)return;
    cleaned=true;
    this._activeVoices.delete(voice);
    try{src.disconnect();}catch(_){}
    try{filter?.disconnect();}catch(_){}
    try{env.disconnect();}catch(_){}
   };
   const voice={
    endCtx:start+dur,
    isBass:false,
    stopNow:(at)=>{
     this._activeVoices.delete(voice);
     const t=this._safeTime(at);
     try{env.gain.cancelScheduledValues?.(t);src.stop(t+0.01);}catch(_){detachNodes();}
    },
   };
   this._activeVoices.add(voice);
   src.onended=detachNodes;
   src.start(start);
   src.stop(start+dur+0.02);
  }
 }

 _pump(){
  if(!this._playing||this._disposed)return;
  if(this.context.state&&this.context.state!=='running')return;

  const nowCtx=this._nowCtx();
  let songNow=this._songOffset+Math.max(0,nowCtx-this._startCtxTime);

  if(songNow>=this.duration){
   if(this.loop){
    this._stopAllVoices();
    const wrapped=this.duration>0?(songNow%this.duration):0;
    this._songOffset=wrapped;
    this._startCtxTime=nowCtx;
    this._lastPumpSong=wrapped;
    this._nextIndex=this._findIndex(wrapped);
    this._scheduleSustainedAt(wrapped,nowCtx);
    songNow=wrapped;
   }else{
    this._playing=false;
    this._songOffset=this.duration;
    this._stopTimer();
    this._stopAllVoices();
    this.onEnded?.();
    return;
   }
  }else if(songNow-this._lastPumpSong>0.35){
   // Returning from a background tab skips expired short notes while resuming long active notes.
   this._nextIndex=this._findIndex(songNow);
   this._scheduleSustainedAt(songNow,nowCtx);
  }
  this._lastPumpSong=songNow;

  const notes=this.notes;
  const horizon=songNow+0.12;
  while(this._nextIndex<notes.length&&notes[this._nextIndex].t<=horizon){
   const note=notes[this._nextIndex++];
   const missed=Math.max(0,songNow-note.t);
   const remDur=note.d-missed;
   if(remDur>=0.02){
    const atCtx=nowCtx+Math.max(0,note.t-songNow);
    this._spawnVoice(note,atCtx,remDur);
   }
  }
 }

 play(){
  if(this._disposed||this._playing)return;
  if(this._songOffset>=this.duration){
   this._songOffset=0;
  }
  const nowCtx=this._nowCtx();
  this._startCtxTime=nowCtx;
  this._lastPumpSong=this._songOffset;
  this._nextIndex=this._findIndex(this._songOffset);
  this._playing=true;
  this._scheduleSustainedAt(this._songOffset,nowCtx);
  this._pump();
  this._stopTimer();
  this._timer=setInterval(()=>this._pump(),30);
 }

 pause(){
  if(!this._playing)return;
  this._songOffset=this.currentTime;
  this._playing=false;
  this._stopTimer();
  this._stopAllVoices();
 }

 seek(seconds){
  if(this._disposed||!Number.isFinite(+seconds))return;
  const clamped=Math.max(0,Math.min(this.duration,+seconds));
  this._songOffset=clamped;
  this._lastPumpSong=clamped;
  this._nextIndex=this._findIndex(clamped);
  this._stopAllVoices();
  if(this._playing){
   const nowCtx=this._nowCtx();
   this._startCtxTime=nowCtx;
   this._scheduleSustainedAt(clamped,nowCtx);
   this._pump();
  }
 }

 stop(){
  this._playing=false;
  this._songOffset=0;
  this._lastPumpSong=0;
  this._nextIndex=0;
  this._stopTimer();
  this._stopAllVoices();
 }

 dispose(){
  this._disposed=true;
  this.stop();
  this._noiseBuffer=null;
  try{this.master.disconnect();}catch(_){}
  try{this.limiter?.disconnect();}catch(_){}
  try{this.output.disconnect();}catch(_){}
 }
}

return{parseMidi,MidiPlayer,MAX_MIDI_BYTES};
});
