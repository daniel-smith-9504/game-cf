"use strict";
// Record game events only. No camera, microphone, screen capture or publishing on finish.
// A take is [library ID, duration in centiseconds, cleared, judgements, optional drag samples].
function IceReplay({sound,modal,toast,state}){
  const $=id=>document.getElementById(id),host=IceHost.replay;
  const stage=document.createElement("canvas"),rink=IceRink(stage,true),c=stage.getContext("2d");
  stage.id="takeScreen";
  const clock=seconds=>Math.floor(seconds/60)+":"+("0"+Math.floor(seconds%60)).slice(-2);
  let view=null;
  function keep(run,t){
    const data=state();
    if(!Array.isArray(data.takes))data.takes=[];
    const end=Math.min(Math.round((run.song.length+1)*100),Math.max(1,Math.round(t*100)));
    data.takes[data.player||0]=[run.song.recordId,end,run.passed?1:0,run.events,run.moves];
  }
  // A comment is an untrusted, read-only performance. Never assign it to a real run or save.
  function decode(raw,local){
    if(!Array.isArray(raw))return;
    const [id,end,pass,events,moves]=raw;
    const song=songsById.get(id);
    if(!song)return;
    if(![0,1].includes(pass)||!Number.isInteger(end)||
       end<=0||end>Math.ceil((song.length+1)*100)||!Array.isArray(events)||
       !events.length||events.length>3*song.notes.length+4)return;
    let before=0,cursor=0,hold=false,rub=false,lives=3,combo=0,max=0,perfect=0,score=0;
    for(const e of events){
      if(!Array.isArray(e)||e.length!==3)return;
      const [at,k,i]=e;
      if(!Number.isInteger(at)||at<before||at>end||!Number.isInteger(i)||i<0||!lives||
          typeof k!=="string"||!/^[hpgrxmsXMS]$/.test(k))return;
      before=at;
      if(k==="x"||k==="X"){
        if(i>3||hold)return;
        if(k==="x")lives--;
        combo=0;continue;
      }
      const n=song.notes[i];
      if(i!==cursor||!n)return;
      if(k==="h"){if(hold||!n.hold)return;hold=true;continue}
      if(k==="r"){if(!hold||rub)return;rub=true;continue}
      if(k==="p"||k==="g"){
        if(hold!==!!n.hold)return;
        const points=(k==="p"?100:65)+5*Math.min(combo,20)+(hold?50:0)+(rub?50:0);
        score+=points;max=Math.max(++combo,max);if(k==="p")perfect++;
      }else{
        if((k.toLowerCase()==="s")!==hold)return;
        if(k===k.toLowerCase())lives--;
        combo=0;
      }
      hold=rub=false;cursor++;
    }
    if(hold||!!pass!==(lives>0)||pass&&cursor!==song.notes.length)return;
    const samples=local&&Array.isArray(moves)&&moves.length<1500&&moves.every(m=>
      Array.isArray(m)&&m.length===4&&m.every(Number.isInteger)&&m[0]>=0&&m[0]<=end&&
      Math.abs(m[1])<=36&&Math.abs(m[2])<=28&&m[3]>=0&&m[3]<=100)?moves:[];
    return {raw,song,events,pass,end:end/100,score,max,perfect,samples,local};
  }
  function last(){
    const data=state();
    return decode(data.takes&&data.takes[data.player||0],true);
  }
  function incoming(){}
  function label(text,x,y,size,color="#fff",align="center",width=330){
    c.save();c.font='900 '+size+'px "Microsoft YaHei","PingFang SC",sans-serif';
    c.textAlign=align;c.textBaseline="middle";c.lineJoin="round";
    c.strokeStyle="#075293";c.lineWidth=size*.18;c.strokeText(text,x,y,width);
    c.fillStyle=color;c.fillText(text,x,y,width);c.restore();
  }
  function paint(v,t,final){
    const r=v.run,s=v.take.song;
    rink.frame(t);rink.play(r,t,false,0);rink.effects();
    const gradient=c.createLinearGradient(0,0,0,96);
    gradient.addColorStop(0,"#005091bc");gradient.addColorStop(1,"#057cb900");
    c.fillStyle=gradient;c.fillRect(0,0,360,96);
    label(s.name,18,27,21,"#fff","left",228);
    label(r.score,342,28,27,"#fff292","right",94);
    label("♥".repeat(r.lives),18,55,18,"#ff767e","left");
    label("最高连击 "+r.max,342,55,15,"#fff","right");
    c.fillStyle="#fff";c.fillRect(17,72,326,6);
    c.fillStyle="#ffb51b";c.fillRect(18,73,324*Math.min(t/s.length,1),4);
    label("搓冰进行曲  ·  演奏回放",180,608,16);
    if(!final)return;
    c.fillStyle="#04396d8a";c.fillRect(0,0,360,640);
    const pup=$("icePup");
    if(rink.readable(pup))drawIcePup(c,pup,180,175,109);
    label("搓冰进行曲",180,194,21);
    label(s.name,180,253,34,"#fff", "center",308);
    label(v.take.pass?(v.take.max===s.notes.length?"全连通关":"演奏完成"):"本局演奏",180,305,19,"#b9f7ff");
    label(v.take.score+" 分",180,366,51,"#ffeb6a");
    label("最高连击 "+v.take.max+"   ·   完美 "+v.take.perfect,180,427,21);
    label(clock(v.take.end)+"   /   "+s.bpm+" BPM",180,475,16,"#c8f5ff");
  }
  function reset(v){
    rink.reset();rink.resize(v.take.song);
    v.run={song:v.take.song,cursor:0,combo:0,score:0,max:0,lives:3,hold:null};
    v.index=v.beat=v.move=0;v.over=false;
  }
  function event(v,e,audio){
    const [stamp,k,i]=e,r=v.run,n=r.song.notes[i],h=r.hold;
    if(k==="h"){
      r.hold={n,voice:audio?sound.ice(n.pitch):null,shift:0,slide:0,since:stamp/100,bonus:false};
      rink.hit(n.lane,"按住搓！",true);return;
    }
    if(k==="r"){
      h.bonus=true;
      if(audio)sound.feedback("bonus");
      return;
    }
    if(h&&h.voice)h.voice.end();
    r.hold=null;
    const stray=k==="x"||k==="X";
    if(!stray)r.cursor++;
    if(k==="p"||k==="g"){
      if(!h&&audio)sound.ice(n.pitch).end(Math.min(.31,n.beats*r.song.seconds*.7));
      const bonus=h&&h.bonus;
      r.score+=(k==="p"?100:65)+5*Math.min(r.combo,20)+(h?50:0)+(bonus?50:0);
      r.max=Math.max(r.max,++r.combo);
      rink.hit(n.lane,bonus?"搓冰 +50":k==="p"?"完美！":"不错",!!bonus);
      if(audio&&(bonus||r.combo%10===0))sound.feedback("bonus");
    }else{
      r.combo=0;
      if(k!==k.toLowerCase())return;
      r.lives--;
      rink.hit(stray?i:n.lane,stray?"踩空了":k==="s"?"松早了":"漏掉了");
      if(audio)sound.feedback("miss");
    }
  }
  function advance(v,t,audio){
    const take=v.take,r=v.run,s=take.song;
    if(audio){
      while(v.beat<s.harmony.length*s.chordBeats&&v.beat*s.seconds<=t+.1){
        const dt=v.beat*s.seconds-t;
        if(dt>-.15)sound.beat(s,v.beat,sound.now()+dt);
        v.beat++;
      }
    }
    while(v.index<take.events.length&&take.events[v.index][0]<=t*100+.001)
      event(v,take.events[v.index++],audio);
    const h=r.hold;
    while(v.move<take.samples.length&&take.samples[v.move][0]<=t*100){
      const m=take.samples[v.move++];
      if(!h||m[0]<h.since*100-.01)continue;
      h.shift=m[1]/100;h.slide=m[2]/100;h.sample=true;
      if(h.voice)h.voice.rub(m[3]/100);
    }
    if(h&&h.bonus&&!h.sample){
      h.shift=.21*Math.sin(21*(t-h.since));
      if(h.voice)h.voice.rub(.62);
    }
  }
  function still(take,fraction){
    const v={take},t=take.end*fraction;
    reset(v);advance(v,t,false);paint(v,t,fraction===1);
    return stage.toDataURL("image/jpeg",.88);
  }
  // Encode only while watching, after the scored round. Omit pauses and all app chrome.
  function encoder(v){
    if(!host||!v.take.local||!window.MediaRecorder||!stage.captureStream||!window.FileReader)return null;
    let audio,stream,rec,timer,done=false;
    const chunks=[];
    function release(){
      if(done)return;
      done=true;clearTimeout(timer);
      if(rec)rec.onstop=rec.onerror=rec.ondataavailable=null;
      if(rec&&rec.state!=="inactive")try{rec.stop()}catch(e){}
      if(stream)stream.getVideoTracks().forEach(t=>t.stop());
      if(audio)audio.close();
    }
    try{
      const types=["video/mp4;codecs=avc1.42E01E,mp4a.40.2","video/mp4;codecs=avc1,mp4a.40.2","video/mp4","video/webm;codecs=vp8,opus","video/webm"];
      const mimeType=types.find(m=>!MediaRecorder.isTypeSupported||MediaRecorder.isTypeSupported(m));
      if(!mimeType)return null;
      audio=sound.capture();
      if(!audio||!audio.track)throw Error("audio");
      stream=stage.captureStream(24);
      stream.addTrack(audio.track);
      rec=new MediaRecorder(stream,{mimeType,videoBitsPerSecond:1200000,audioBitsPerSecond:96000});
      rec.ondataavailable=e=>{if(e.data&&e.data.size)chunks.push(e.data)};
      rec.onerror=()=>{release();if(view===v){v.encoder=null;controls(v)}};
      rec.start();
      return {release,finish(){
        return new Promise(resolve=>{
          const finish=blob=>{release();resolve(blob)};
          rec.onerror=()=>finish(null);
          rec.onstop=()=>{
            const file=new Blob(chunks,{type:mimeType.split(";")[0]});
            finish(file.size>1000?file:null);
          };
          timer=setTimeout(()=>finish(null),6000);
          try{rec.stop()}catch(e){finish(null)}
        });
      }};
    }catch(e){release();return null}
  }
function controls(v){
    if(view!==v)return;
    $("takePlay").textContent=v.playing?"停止回放":v.started?"重新播放":"播放回放";
    $("takePlay").disabled=v.busy||v.encoding;
    $("takeCard").disabled=v.busy;
    $("takeCard").textContent=host.cardLabel();
    const exportable=!!(v.encoder||v.encoding||v.file);
    $("takeVideo").hidden=!exportable;
    $("takeVideo").disabled=v.busy||!v.file;
    $("takeVideo").textContent=v.file?host.videoLabel():v.encoding?"正在合成…":"生成视频中…";
    $("takeCard").style.width=exportable?"":"100%";
    $("takeTip").textContent=v.busy?"正在处理…":v.message||
      (v.file?"回放视频已生成，可保存后自行投稿。":
      exportable?"完整播放后可保存本局演奏视频。":
      v.stopped?"重新播放可尝试生成视频。":"已保留本局操作，可随时回看。");
  }

  function stop(v){
    v.playing=false;v.encoding=false;
    if(v.encoder)v.encoder.release();
    v.encoder=null;sound.stop();
  }
  function close(){
    if(!view)return;
    stop(view);stage.remove();view=null;
  }
  function interrupt(){
    if(!view||!view.playing)return;
    stop(view);view.stopped=true;controls(view);
  }
  function play(v){
    sound.stop();reset(v);paint(v,0,false);
    v.started=v.playing=true;v.stopped=false;
    v.encoder=v.file?null:encoder(v);
    v.audioClock=!sound.silent();
    v.now=v.audioClock?sound.now:()=>performance.now()/1000;
    v.zero=v.now()+.28;v.nextFrame=-1;
    controls(v);
  }
  function open(take=last()){
    if(!take){toast("这次录制暂时无法读取");return}
    const share=host&&take.local;
    modal("movie","演奏回放",
      '<div id="takeStage"></div><div class="takeLine">'+
      '<button id="takePlay">播放回放</button><span id="takeTime"></span></div>'+
      '<div class="takeActions" '+(share?"":"hidden")+'><button id="takeCard" class="secondary">分享战报</button>'+
      '<button id="takeVideo" class="primary">保存视频</button></div>'+
      '<div id="takeTip" role="status"></div>');
    $("takeStage").appendChild(stage);
    const v=view={take,file:null,playing:false,busy:false,encoder:null,encoding:false,started:false};
    try{v.cover=still(take,1)}catch(e){
      $("takeCard").hidden=true;
      toast("此设备暂时无法导出战报图");
    }
    $("takeTime").textContent="0:00 / "+clock(take.end);
    if(take.local)play(v);
    else controls(v);
  }
  function tick(){
    const v=view;
    if(!v||!v.playing)return;
    const elapsed=v.now()-v.zero;
    if(elapsed<v.nextFrame||elapsed<0)return;
    v.nextFrame=elapsed+.025;
    const t=Math.min(elapsed,v.take.end);
    if(!v.over){
      advance(v,t,true);
      $("takeTime").textContent=clock(t)+" / "+clock(v.take.end);
      if(elapsed>=v.take.end){
        v.over=true;
        sound.stop();sound.feedback(v.take.pass?"pass":"fail");
      }
    }
    paint(v,t,elapsed>=v.take.end+.24);
    if(elapsed<v.take.end+1.45)return;
    v.playing=false;
    if(v.encoder){
      const active=v.encoder;
      v.encoding=true;controls(v);
      active.finish().then(file=>{
        if(view!==v||active!==v.encoder)return;
        v.file=file;v.encoder=null;v.encoding=false;controls(v);
      });
    }else controls(v);
  }
async function share(v,video){
    if(video&&!v.file)return;
    v.busy=true;controls(v);
    try{v.message=await host.send(v.cover,video?v.file:null)}
    catch(e){v.message=e?.message==="视频过大，可分享本局战报。"?e.message:"未完成操作，请重试。"}
    finally{if(view===v){v.busy=false;controls(v)}}
  }
  function action(key){
    const v=view;
    if(!v||v.busy)return;
    if(key==="takePlay"&&!v.encoding){
      v.message="";
      if(v.playing)interrupt();else play(v);
    }
    if(key==="takeCard"||key==="takeVideo")share(v,key==="takeVideo");
  }
  return {keep,last,incoming,open,tick,action,close,interrupt};
}
