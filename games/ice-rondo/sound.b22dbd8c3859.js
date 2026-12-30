"use strict";
function SoundEngine() {
  let ctx, music, effects, noise, grit, rink, master;
  let options={music:true, effects:true};
  const live=new Set(), voices=new Set();
  const now=()=>ctx?ctx.currentTime:performance.now()/1000;
  const hz=note=>261.625565*Math.pow(2,note/12);
  function settings(data){
    options=data;
    if(ctx) {
      music.gain.setTargetAtTime(data.music ? .87:0,now(),.009);
      effects.gain.setTargetAtTime(data.effects ? .77:0,now(),.009);
    }
  }
  function init(){
    if(!ctx) {
      const Context=window.AudioContext || window.webkitAudioContext;
      if(!Context) return false;
      try {ctx=new Context({latencyHint:"interactive"})} catch(e){return false}
      master=ctx.createDynamicsCompressor();
      master.threshold.value=-9;
      master.knee.value=8;
      master.ratio.value=6;
      master.connect(ctx.destination);
      music=ctx.createGain(); effects=ctx.createGain();
      music.connect(master); effects.connect(master);
      settings(options);
      noise=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate);
      const a=noise.getChannelData(0);
      for(let i=0;i<a.length;i++) a[i]=Math.random()*2-1;
      grit=surfaceTexture();
      rink=ctx.createGain();
      // +4.6 dB on ice alone. Keep accompaniment and UI feedback unchanged.
      rink.gain.value=1;
      rink.connect(effects);
      for(const [delay,vol] of [[.009,.19],[.027,.126],[.043,.076],[.067,.054]]){
        const echo=ctx.createDelay(.1),amount=ctx.createGain();
        echo.delayTime.value=delay;amount.gain.value=vol;
        rink.connect(echo);echo.connect(amount);amount.connect(effects);
      }
    }
    if(ctx.state!=="running") ctx.resume().catch(()=>{});
    return true;
  }
  function source(type,output,t,end){
    const buffer=type==="noise"?noise:type==="grit"?grit:null;
    const src=buffer?ctx.createBufferSource():ctx.createOscillator();
    if(buffer){src.buffer=buffer;src.loop=true}
    else src.type=type;
    if(output)src.connect(output);
    const begin=()=>{
      live.add(src);
      src.onended=()=>{live.delete(src);src.disconnect()};
      if(buffer) src.start(t,Math.random()*buffer.duration);
      else src.start(t);
      if(end) src.stop(end);
    };
    return [src,begin];
  }
  function envelope(out,t,level,attack,decay){
    const g=ctx.createGain();
    g.gain.setValueAtTime(0,t);
    g.gain.linearRampToValueAtTime(level,t+attack);
    g.gain.exponentialRampToValueAtTime(.00001,t+attack+decay);
    g.connect(out);
    return g;
  }
  function bell(out,t,f,vol,dur,type="sine",end=f){
    let [o,begin]=source(type,envelope(out,t,vol,.008,dur),t,t+dur+.03);
    o.frequency.setValueAtTime(f,t);
    if(f!==end) o.frequency.exponentialRampToValueAtTime(end,t+dur*.54);
    begin();
  }
  function flick(out,t,f,volume,dur,q=2){
    const b=ctx.createBiquadFilter();
    b.type="bandpass";b.frequency.value=f;b.Q.value=q;
    b.connect(envelope(out,t,volume,.003,dur));
    source("noise",b,t,t+dur+.01)[1]();
  }
  function feedback(name){
    if(!ctx||!options.effects) return;
    const t=now();
    if(name==="miss"){
      flick(effects,t,1800,.19,.22);
      bell(effects,t,230,.22,.34,"triangle",85);
    }else if(name==="pass"||name==="fail"){
      const notes=name==="pass"?[0,4,7,12,16,19]:[7,4,0,-5];
      notes.forEach((p,i)=>bell(effects,t+i*.105,hz(p),.22,.75,"triangle"));
    }else if(name==="bonus"){
      bell(effects,t,1318,.078,.32);bell(effects,t+.065,1760,.065,.33);
    }else if(name==="count"){
      bell(effects,t,820,.115,.145,"sine",640);
    }else{
      bell(effects,t,680,.095,.105,"sine",950);
    }
  }
  // Scattered hard grains excite a piece of ice. Fine grit is continuous,
  // coarse grains arrive in bunches, with short gaps between contact patches.
  function surfaceTexture(){
    const rate=24000, buffer=ctx.createBuffer(1,rate*3,rate);
    const x=buffer.getChannelData(0);
    let patch=.5,press=.5,next=0,edge=0,dust=0;
    for(let i=0;i<x.length;i++){
      if(i>=next){
        patch=.07+Math.random()**1.4;
        next=i+Math.floor(rate*(.003+Math.random()**2*.035));
      }
      press+=(patch-press)*.028;
      const r=Math.random()*2-1;
      edge*=.91;
      if(Math.random()<.026)edge+=Math.random()**2*.86;
      dust=.46*dust+.54*r;
      x[i]=Math.tanh((r*.12+dust*.15+edge*r*2.35)*(.17+press*1.65));
    }
    return buffer;
  }
  // Use the contact itself to drive short, slightly detuned resonances.
  // No pitched oscillator runs under the ice. Faster travel changes the
  // spacing and brightness of impacts, not the note assigned to the sheet.
  function ice(note){
    if(!ctx||!options.effects) return {rub(){},end(){}};
    const t=now(), rnd=Math.random, f=Math.min(ctx.sampleRate*.405,hz(note)*8*(.996+.008*rnd()));
    const release=ctx.createGain(), motion=ctx.createGain(),body=ctx.createGain();
    body.connect(motion);motion.connect(release);release.connect(rink);
    const [scrape,begin]=source("grit",null,t);
    const [drift,wiggle]=source("noise",null,t);
    const wobble=ctx.createBiquadFilter();wobble.type="lowpass";
    wobble.frequency.value=34;drift.connect(wobble);
    const bend=ctx.createGain();bend.gain.value=630;wobble.connect(bend);
    // Filtered direct path retains small unpitched taps and a rough edge.
    const rough=ctx.createBiquadFilter();rough.type="highpass";rough.frequency.value=1150;
    scrape.connect(rough);
    const dry=ctx.createGain();dry.gain.value=.115;rough.connect(dry);dry.connect(body);
    function mode(freq,q,weight,modulated=true){
      freq=Math.min(ctx.sampleRate*.43,freq);
      const b=ctx.createBiquadFilter(),g=ctx.createGain();
      b.type="bandpass";b.frequency.value=freq;b.Q.value=q;
      if(modulated)bend.connect(b.detune);
      // Compensate for bandwidth so changing key doesn't change loudness.
      g.gain.value=weight*Math.sqrt(q/Math.sin(2*Math.PI*freq/ctx.sampleRate))*.84;
      scrape.connect(b);b.connect(g);g.connect(body);
      return b;
    }
    const ring=mode(f,68+rnd()*29,.368);
    mode(f*(.939+.034*rnd()),25,.226);
    mode(f*1.043,18,.15);
    mode(f*.502,36,.147);
    mode(Math.min(8400,f*(1.72+.18*rnd())),29,.236);
    mode(7100+600*rnd(),5.2,.141,false);
    mode(670+120*rnd(),2.1,.126,false);
    ring.frequency.setValueAtTime(f*(.985+.06*rnd()),t);
    ring.frequency.setTargetAtTime(f,t+.007,.014);
    const speed=scrape.playbackRate,energy=motion.gain;
    const glide=.128+.075*rnd();
    speed.setValueAtTime(.72,t);
    speed.linearRampToValueAtTime(1.12,t+.04);
    speed.setTargetAtTime(.83,t+.065,.115);
    energy.setValueAtTime(.015,t);
    energy.linearRampToValueAtTime(.79+rnd()*.16,t+.012+rnd()*.024);
    energy.setTargetAtTime(.57+.18*rnd(),t+.038,.041);
    energy.setTargetAtTime(.19,t+glide,.061);
    energy.setTargetAtTime(.003,t+glide+.19,.08);
    begin();wiggle();
    let ended=false,lastRub=-1;
    const v={
      rub(intensity,turn=false){
        if(ended)return;
        const at=now(),s=Math.min(1,Math.max(0,intensity));
        if((at-t<.03 && s<.3)||(!turn && at-lastRub<.009))return;
        lastRub=at;
        energy.cancelScheduledValues(at);
        speed.cancelScheduledValues(at);
        if(turn){
          energy.setTargetAtTime(.105,at,.004);
          flick(rink,at,1900,.0915,.036,1.4);
        }
        const onset=turn?at+.009:at;
        speed.setTargetAtTime(.57+s*.67,onset,.014);
        speed.setTargetAtTime(.71,onset+.045,.055);
        energy.setTargetAtTime(.21+s*.71,onset,.011);
        energy.setTargetAtTime(.004,onset+.037,.045);
        dry.gain.setTargetAtTime(.07+s*.11,at,.015);
        bend.gain.setTargetAtTime(470+s*400,at,.021);
      },
      end(delay=0){
        if(ended)return;
        voices.delete(v);ended=true;
        const at=Math.max(now()+delay,t+.112);
        release.gain.setTargetAtTime(0,at,.016);
        scrape.stop(at+.1);drift.stop(at+.1);
      }
    };
    voices.add(v);return v;
  }
  const chords={C:[0,4,7],F:[-7,-3,0],G:[-5,-1,2],Am:[-3,0,4],E:[-8,-4,-1],Dm:[2,5,9],Em:[-8,-5,-1],
    D:[2,6,9],Cm:[0,3,7],Fm:[-7,-4,0]};
  // Additional charts use all twelve major/minor roots in concert pitch.
  for(let key=0;key<24;key++){
    const root=(key%12+7)%12-7;
    chords[key]=[root,root+(key<12?4:3),root+7];
  }
  function beat(song,i,when){
    if(!ctx||!options.music)return;
    const t=Math.max(now(),when),step=song.seconds;
    const position=i%song.meter;
    const c=chords[song.harmony[Math.floor(i/song.chordBeats)]];
    if(!c)return;
    const note=x=>hz(x+song.transpose);
    if(position===0 || (song.meter===4 && position===2)){
      bell(music,t,note(c[position===0||song.chordBeats===2?0:2]-12),.185,step*2.9,"triangle");
      bell(music,t,105,.125,.28,"sine",47);
    }else{
      flick(music,t,1280,.072,.19);
      bell(music,t,380,.026,.12,"triangle",260);
    }
    c.forEach((p,j)=> {
      const offset=t+j*.016, vol=position===0?.075:.054;
      bell(music,offset,note(p),vol,step*2.4);
      bell(music,offset,note(p+12),vol*.21,step*1.2);
    });
    bell(music,t+step*.5,note(c[(i+1)%3]+12),.047,.59);
    flick(music,t+step*.5,7500,.043,.12,1.3);
  }
  function stop(){
    if(!ctx)return;
    for(const v of voices)v.end();
    for(const s of live){try{s.stop()}catch(e){}}
    live.clear();
  }
  function capture(){
    if(!ctx||!ctx.createMediaStreamDestination)return null;
    const output=ctx.createMediaStreamDestination();
    master.connect(output);
    return {track:output.stream.getAudioTracks()[0],close(){
      try{master.disconnect(output)}catch(e){}
      output.stream.getTracks().forEach(track=>track.stop());
    }};
  }
  return {init,settings,now,ice,feedback,beat,stop,capture,
    suspended:()=>!!ctx&&ctx.state==="suspended",
    silent:()=>!ctx||ctx.state!=="running"};
}
