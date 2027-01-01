// Relay simulation frames over the captain's existing authenticated connection.
(()=> {
  const pilots=new Map();
  const runtime=Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('');
  const {simulator,worker:workerPath}=document.currentScript.dataset;
  const playerPending=[];
  let connection,timer=null,rankedLink=false;
  let perfSink=null,nextPerfRunner=0;
  const send=(kind,data={})=>connection?.readyState===WebSocket.OPEN&&
    connection.send(JSON.stringify({kind,...data}));
  function close(lease){
    const pilot=pilots.get(lease);
    if(!pilot)return;
    clearTimeout(pilot.timeout);
    pilot.worker?.terminate();
    pilot.frame?.remove();
    pilots.delete(lease);
  }
  function reset(){
    for(const lease of pilots.keys())close(lease);
    playerPending.length=0;
    offline(connection);
  }
  function offline(socket){
    if(connection!==socket)return;
    connection=null;
    clearInterval(timer);
    timer=null;
    for(const [lease,pilot] of pilots)if(!pilot.ranked)close(lease);
  }
  function attach(socket,ranked){
    rankedLink=ranked===true;
    if(connection===socket)return;
    offline(connection);
    connection=socket;
    const live=()=>{if(rankedLink)send('team-link');};
    timer=setInterval(live,500);
    live();
    for(const data of playerPending.splice(0))if(rankedLink)send(data.kind,data);
    for(const [lease,pilot] of pilots){
      if(pilot.liveAt&&performance.now()-pilot.liveAt<1000)send('team-crew-live',{lease});
      for(const data of pilot.pending.splice(0))send(data.kind,{lease,event:data.event});
    }
  }
  function open(lease,ranked,timing){
    if(!/^[0-9a-f]{32}$/.test(lease)||pilots.has(lease))return;
    if(document.hidden&&!ranked){send('team-crew-failed',{lease});return;}
    const usedPaces=new Set(Array.from(pilots.values(),pilot=>pilot.pace));
    const pace=['0','1','2'].find(value=>!usedPaces.has(value))??'0';
    const perfRunner=ranked&&perfSink?nextPerfRunner++:null;
    const pilot={lease,ranked,pace,perfRunner,pending:[],startup:'launch',
      timing,poseWait:0,merged:0,stale:0,blocked:0};
    pilot.timeout=setTimeout(()=>report(pilot,{kind:'team-crew-failed',lease,
      event:{reason:'startup_timeout',stage:pilot.startup}}),ranked?9500:8500);
    pilots.set(lease,pilot);
    if(workerPath){
      const unavailable=type=>receivePilot(pilot,{kind:'team-crew-startup',lease,
        stage:'script_error',asset:'simulation_module',type});
      try{
        const worker=pilot.worker=new Worker(new URL(workerPath,document.baseURI),
          {name:'Emberwake 2V2 simulation'});
        worker.onmessage=({data})=>{if(pilots.get(lease)===pilot)receivePilot(pilot,data);};
        worker.onerror=event=>{if(!pilot.ready)unavailable('Error');};
        worker.postMessage({kind:'crew-init',lease,ranked,pace,timing,perf:perfRunner!==null,hidden:document.hidden});
      }catch(error){unavailable(error?.name);}
      return;
    }
    const frame=document.createElement('iframe');
    frame.title='2V2 陪练模拟';
    frame.setAttribute('aria-hidden','true');
    frame.tabIndex=-1;
    frame.inert=true;
    // Keep an active document for timers without showing it or allocating a WebGL context.
    frame.style.cssText='position:fixed;left:-802px;top:0;width:800px;height:450px;pointer-events:none;border:0';
    frame.dataset.lease=lease;
    if(ranked)frame.dataset.rankedCrew='1';
    frame.dataset.pace=pace;
    if(perfSink)frame.dataset.perf='1';
    frame.src=simulator+'#'+lease;
    pilot.frame=frame;
    document.body.append(frame);
  }
  async function measure(nonce,socket){
    if(document.hidden)return;
    const before=performance.now(),samples=[];
    let last=before;
    for(let i=0;i<3;i++){
      const current=await new Promise(requestAnimationFrame);
      samples.push(Math.max(.05,current-last));last=current;
    }
    // A small fixed numeric workload. It gates spare capacity, not device identity.
    const grid=new Float32Array(4096);
    grid[64]=1;
    const start=performance.now();
    for(let pass=0;pass<24;pass++)for(let i=65;i<4031;i++)
      grid[i]=Math.max(-15,Math.min(15,grid[i]+(grid[i-1]+grid[i+1]+grid[i-64]+grid[i+64]-4*grid[i])*.21));
    const work=Math.max(.05,performance.now()-start);
    const frame=samples.sort((a,b)=>a-b)[1];
    if(connection===socket&&!document.hidden)send('team-crew-measure',{nonce,work,frame});
  }
  window.emberwakePracticeCrew={runtime,reset,attach,offline,setPerfSink(sink){perfSink=sink;},queuePlayer(kind,data){
    if(kind==='pose'){
      const previous=playerPending.findIndex(event=>event.kind==='pose');
      if(previous>=0)playerPending.splice(previous,1);
    }
    if(playerPending.length<128)playerPending.push({kind,...data});
    else if(playerPending[playerPending.length-1]?.kind!=='team-simulation-stopped')
      playerPending.push({kind:'team-simulation-stopped'});
  },receive(msg,socket){
    if(!msg.kind.startsWith('team-crew-')||msg.kind==='team-crew-wait')return false;
    if(msg.kind==='team-crew-probe')measure(msg.nonce,socket);
    else if(msg.kind==='team-crew-ping')send('team-crew-echo',{nonce:msg.nonce,sample:msg.sample});
    else if(msg.kind==='team-crew-open')open(msg.lease,msg.ranked===true,msg.ranked===true&&msg.timing===1);
    else if(msg.kind==='team-crew-close')close(msg.lease);
    else if(msg.kind==='team-crew-event'){
      const pilot=pilots.get(msg.lease),data={kind:'crew-event',message:msg.event};
      if(pilot?.timing&&msg.event?.kind==='team-play'&&pilot.round!==msg.event.number){
        pilot.round=msg.event.number;
        pilot.poseWait=pilot.merged=pilot.stale=pilot.blocked=0;
      }
      if(pilot?.worker)pilot.worker.postMessage(data);
      else pilot?.frame?.contentWindow?.postMessage(data,location.origin);
    }
    return true;
  }};
  function report(pilot,data){
    if(!pilot)return;
    const {kind,lease}=data;
    let event=data.event;
    if(kind==='team-crew-live'){
      pilot.liveAt=performance.now();
      if(pilot.timing&&Array.isArray(event)){
        const [round,wake,work,posted]=event;
        const delay=performance.timeOrigin+pilot.liveAt-posted;
        event=[round,wake,work,delay,pilot.poseWait,pilot.merged,pilot.stale,pilot.blocked,Number(document.hidden)]
          .map(value=>Math.min(60000,Math.max(0,Math.round(value)||0)));
        pilot.poseWait=pilot.merged=pilot.stale=pilot.blocked=0;
      }else event=undefined;
    }
    if(connection?.readyState===WebSocket.OPEN){send(kind,{lease,event});return;}
    if(!pilot.ranked||kind==='team-crew-live')return;
    if(kind==='team-crew-message'&&event?.kind==='pose')
      pilot.pending=pilot.pending.filter(p=>p.event?.kind!=='pose');
    if(pilot.pending.length<128)pilot.pending.push(data);
    else pilot.pending=[{kind:'team-crew-failed',lease}];
  }
  addEventListener('message',event=>{
    const data=event.data;
    if(event.origin!==location.origin||!data||typeof data.lease!=='string')return;
    const pilot=pilots.get(data.lease);
    if(!pilot?.frame||event.source!==pilot.frame.contentWindow)return;
    receivePilot(pilot,data);
  });
  function receivePilot(pilot,data){
    if(data?.lease!==pilot.lease)return;
    if(data.kind==='team-crew-perf'){
      if(pilot.perfRunner!==null)perfSink?.(pilot.perfRunner,'timing',data.event);
      return;
    }
    if(data.kind==='team-crew-startup'){
      if(['document','module','script_error','runtime_error'].includes(data.stage)&&pilot.startup!==data.stage){
        pilot.startup=data.stage;
        if(pilot.ranked)report(pilot,{kind:data.kind,lease:data.lease,
          event:{stage:data.stage,asset:data.asset,type:data.type}});
        if(pilot.worker&&['script_error','runtime_error'].includes(data.stage))clearTimeout(pilot.timeout);
      }
      return;
    }
    if(data.kind==='team-crew-ready'){pilot.ready=true;clearTimeout(pilot.timeout);}
    if(['team-crew-ready','team-crew-live','team-crew-message','team-crew-failed'].includes(data.kind)){
      if(data.kind==='team-crew-message'&&data.event?.kind==='pose'){
        const relayMs=Number.isFinite(data.sentAt)?performance.timeOrigin+performance.now()-data.sentAt:0;
        // Leave a path for progress when a busy page repeatedly takes more
        // than one playback window to dispatch the worker's newest message.
        const stale=Boolean(pilot.worker&&!document.hidden&&relayMs>=250&&!pilot.skippedStalePose);
        pilot.skippedStalePose=stale;
        const dropped=stale||connection?.bufferedAmount>4096;
        if(pilot.timing){
          pilot.poseWait=Math.max(pilot.poseWait,relayMs);
          pilot.merged+=data.merged||0;
          if(stale)pilot.stale++;
          if(connection?.bufferedAmount>4096)pilot.blocked++;
        }
        pilot.worker?.postMessage({kind:'crew-pose-ack'});
        if(pilot.perfRunner!==null)perfSink?.(pilot.perfRunner,'pose',dropped,relayMs,stale,data.merged);
        if(dropped)return;
      }
      report(pilot,data);
    }
  }
  document.addEventListener('visibilitychange',()=>{
    for(const pilot of pilots.values())pilot.worker?.postMessage({kind:'crew-visibility',hidden:document.hidden});
    if(!document.hidden){send('team-crew-available');return;}
    const ranked=[...pilots.values()].some(p=>p.ranked);
    send(ranked?'team-crew-hidden':'team-crew-unavailable');
    for(const [lease,pilot] of pilots)if(!pilot.ranked)close(lease);
  });
})();
