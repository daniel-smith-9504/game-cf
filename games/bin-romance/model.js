(function (root) {
  function makeEngine(D,legacyMap){
  'use strict';
  const copy=v=>JSON.parse(JSON.stringify(v));
  const allowed={z_reply:['invite','tease','later'],seat:['zeus','showmaker','keria','chovy','team'],s_interview:['listen','show','later'],k_photo:['notice','wait','late']};
  const declarations=D.variables||Object.fromEntries(Object.entries(allowed).map(([key,values])=>[key,{type:'enum',values}]));
  function accepts(key,value){const spec=declarations[key];if(!spec)return false;if(value===null&&spec.nullable)return true;if(spec.type==='enum')return spec.values.includes(value);if(spec.type==='boolean')return typeof value==='boolean';if(spec.type==='number')return typeof value==='number'&&Number.isFinite(value);return spec.type==='string'&&typeof value==='string';}
  const cleanFlags=f=>Object.fromEntries(Object.entries(f||{}).filter(([key,value])=>accepts(key,value)));
  function create(previous) {
    return {schema:1,version:D.version,started:false,node:D.start,index:0,frame:0,flags:copy(D.initial_state||{}),decisions:[],log:[],checkpoints:[],finished:false,ending:null,meta:copy(previous?.meta||{seen:[],nodes:[],completed:false,comics:[]}),settings:{auto:false,reduced:false,...previous?.settings,...root.BinRomanceAudio?.settings(previous?.settings)}};
  }
  function visible(beat, flags) {
    if (beat.when && !Object.entries(beat.when).every(([k,v])=>flags[k]===v))return false;
    if (beat.unless && Object.entries(beat.unless).every(([k,v])=>flags[k]===v))return false;
    return true;
  }
  const current=s=>D.nodes[s.node];
  const rawBeat=s=>current(s).beats[s.index]||null;
  function beat(s){
    const currentBeat=rawBeat(s);
    if(currentBeat?.type!=='sequence')return currentBeat;
    const sequence=D.comicSequences[currentBeat.sequence];
    const frame=s.frame||0;
    return {...currentBeat,...sequence.frames[frame],type:'comic',who:'',comicStep:frame+1,comicLength:sequence.frames.length};
  }
  function beatKey(s){return rawBeat(s)?.type==='sequence'?`comic/${rawBeat(s).sequence}/${s.frame||0}`:`${s.node}:${s.index}`;}
  const atChoice=s=>!s.finished&&s.index>=current(s).beats.length&&Boolean(current(s).choices);
  function mark(s) {
    const n=current(s),b=beat(s),key=beatKey(s);
    if(!s.meta.nodes.includes(s.node))s.meta.nodes.push(s.node);
    if(b){
      if(b.heartId&&D.heartEvents?.[b.heartId]){s.meta.hearts=s.meta.hearts||[];if(!s.meta.hearts.includes(b.heartId))s.meta.hearts.push(b.heartId);}
      if(!s.meta.seen.includes(key))s.meta.seen.push(key);
      if(b.type==='comic'&&!s.meta.comics.includes(b.panel))s.meta.comics.push(b.panel);
      if(s.log.at(-1)?.key!==key)s.log.push({key,who:b.who||'',text:b.text,type:b.type,title:n.title});
      if(s.log.length>400){s.log.shift();for(const c of s.checkpoints)c.logLength=Math.max(0,c.logLength-1);}
    }else if(atChoice(s)&&!s.checkpoints.some(c=>c.node===s.node)){
      s.checkpoints.push({node:s.node,index:s.index,flags:copy(s.flags),decisions:copy(s.decisions),logLength:s.log.length});
    }
  }
  function normalize(s) {
    syncAffection(s);
    for(let guard=0;guard<60;guard++){
      const n=current(s);
      if(s.index===0&&n.on_enter)Object.assign(s.flags,cleanFlags(n.on_enter));
      while(s.index<n.beats.length&&(n.beats[s.index].type==='covered'||!visible(n.beats[s.index],s.flags))){s.index++;s.frame=0;}
      if(s.index<n.beats.length||n.choices){mark(s);return;}
      if(n.type==='end'){s.finished=true;s.meta.completed=true;s.ending=n.ending||null;if(s.ending){s.meta.endings=s.meta.endings||[];if(!s.meta.endings.includes(s.ending))s.meta.endings.push(s.ending);}mark(s);return;}
      if(n.branches){const branch=n.branches.find(x=>visible(x,s.flags));if(!branch)throw new Error('条件没有匹配出口：'+n.id);s.node=branch.next;s.index=0;s.frame=0;continue;}
      if(!n.next)throw new Error('缺少剧情出口：'+n.id);
      s.node=n.next;s.index=0;s.frame=0;
    }
    throw new Error('剧情跳转次数异常');
  }
  function syncAffection(s){
    if(!D.affection)return;
    const scores={z:0,s:0,k:0,c:0};
    for(const decision of s.decisions){
      const effect=D.affection.choices[decision.node]?.[decision.choice]||{};
      for(const key of Object.keys(scores))scores[key]+=effect[key]||0;
    }
    for(const [key,value]of Object.entries(scores)){
      s.flags[key+'_affection']=value;
      s.flags[key+'_spark']=value>=D.affection.sparkThreshold;
      s.flags[key+'_bond']=value>=D.affection.perfectThreshold;
    }
    for(const event of Object.values(D.heartEvents||{}))s.flags[event.flag]=scores[event.route]>=event.minAffection&&visible(event,s.flags);
  }
  function start(s){s.started=true;normalize(s);return s;}
  function advance(s){
    if(!s.started||s.finished||atChoice(s))return false;
    const currentBeat=rawBeat(s);
    if(currentBeat?.type==='sequence'&&s.frame+1<D.comicSequences[currentBeat.sequence].frames.length){
      s.frame++;mark(s);return true;
    }
    s.index++;s.frame=0;normalize(s);return true;
  }
  function choose(s,nodeId,optionId){
    if(s.node!==nodeId||!atChoice(s))return false;
    const option=current(s).choices.find(o=>o.id===optionId);
    if(!option||!D.nodes[option.next]||!visible(option,s.flags))return false;
    if(option.rewind)return rewind(s,option.next);
    s.flags={...s.flags,...cleanFlags(option.set)};
    s.decisions.push({node:nodeId,choice:optionId,label:option.label});
    s.node=option.next;s.index=0;s.frame=0;normalize(s);return true;
  }
  function rewind(s,nodeId){
    const i=s.checkpoints.findIndex(c=>c.node===nodeId);if(i<0)return false;
    const c=s.checkpoints[i];
    s.node=c.node;s.index=c.index;s.flags=copy(c.flags);s.decisions=copy(c.decisions);s.log=s.log.slice(0,c.logLength);s.checkpoints=s.checkpoints.slice(0,i+1);s.finished=false;s.ending=null;s.started=true;
    s.frame=0;
    normalize(s);return true;
  }
  function restore(input){
    if(!input||input.schema!==1||!D.nodes[input.node]||!Number.isInteger(input.index))return null;
    const olderVersion=input.version!==D.version;
    const legacy=legacyMap;
    if(legacy&&input.version===legacy.from&&D.version===legacy.to){
      input=copy(input);
      const indexFor=(node,index)=>legacy.nodes[node]?.indices[index]??index;
      const keyFor=key=>{if(typeof key!=='string')return key;const split=key.lastIndexOf(':');if(split<0)return key;const node=key.slice(0,split),index=Number(key.slice(split+1));return node+':'+indexFor(node,index);};
      input.index=indexFor(input.node,input.index);
      if(Array.isArray(input.meta?.seen))input.meta.seen=input.meta.seen.map(keyFor);
      if(Array.isArray(input.log))input.log=input.log.map(x=>({...x,key:keyFor(x?.key)}));
      if(Array.isArray(input.checkpoints))input.checkpoints=input.checkpoints.map(x=>({...x,index:indexFor(x?.node,x?.index)}));
      input.version=D.version;
    }
    const s=create();s.started=Boolean(input.started);s.node=input.node;s.index=Math.max(0,Math.min(input.index,D.nodes[s.node].beats.length));s.flags={...copy(D.initial_state||{}),...cleanFlags(input.flags)};
    if(olderVersion&&input.finished&&D.nodes[s.node].type==='end')s.index=D.nodes[s.node].beats.length;
    const restoredBeat=rawBeat(s);
    if(restoredBeat?.type==='covered'&&olderVersion)s.index=restoredBeat.coveredBy;
    if(restoredBeat?.type==='sequence'&&Number.isInteger(input.frame))s.frame=Math.max(0,Math.min(input.frame,D.comicSequences[restoredBeat.sequence].frames.length-1));
    s.decisions=Array.isArray(input.decisions)?input.decisions.filter(x=>D.nodes[x?.node]?.choices?.some(o=>o.id===x.choice)).slice(0,30):[];
    s.log=Array.isArray(input.log)?input.log.filter(x=>typeof x?.text==='string'&&typeof x?.key==='string').slice(-400):[];
    s.checkpoints=Array.isArray(input.checkpoints)?input.checkpoints.filter(c=>D.nodes[c?.node]?.choices&&c.index===D.nodes[c.node].beats.length&&Number.isInteger(c.logLength)&&c.logLength>=0&&c.logLength<=s.log.length).map(c=>({node:c.node,index:c.index,flags:cleanFlags(c.flags),decisions:Array.isArray(c.decisions)?c.decisions.filter(x=>D.nodes[x?.node]?.choices?.some(o=>o.id===x.choice)):[],logLength:c.logLength})).slice(0,20):[];
    s.meta={seen:Array.isArray(input.meta?.seen)?input.meta.seen.filter(x=>typeof x==='string').slice(-4000):[],nodes:Array.isArray(input.meta?.nodes)?input.meta.nodes.filter(x=>D.nodes[x]):[],comics:Array.isArray(input.meta?.comics)?input.meta.comics.filter(x=>Number.isInteger(x)&&D.comics[x]):[],completed:Boolean(input.meta?.completed)};
    s.meta.endings=Array.isArray(input.meta?.endings)?[...new Set(input.meta.endings.filter(x=>D.endings?.[x]))]:[];
    s.meta.hearts=Array.isArray(input.meta?.hearts)?[...new Set(input.meta.hearts.filter(id=>D.heartEvents?.[id]))]:[];
    for(const event of Object.values(D.heartEvents||{}))if(event.legacyPanels?.some(panel=>s.meta.comics.includes(panel))&&!s.meta.hearts.includes(event.id))s.meta.hearts.push(event.id);
    s.settings={auto:false,reduced:Boolean(input.settings?.reduced),...root.BinRomanceAudio?.settings(input.settings)};s.finished=Boolean(input.finished)&&D.nodes[s.node].type==='end'&&s.index>=D.nodes[s.node].beats.length;
    if(s.finished){
      s.ending=D.nodes[s.node].ending||null;
      if(s.ending&&!s.meta.endings.includes(s.ending))s.meta.endings.push(s.ending);
    }
    syncAffection(s);
    if(s.started&&!s.finished)normalize(s);
    return s;
  }
  function summary(s){
    const r=[];
    if(s.flags.z_reply==='invite')r.push({person:'zeus',text:'你邀请她来后台坐一会儿。'});
    if(s.flags.z_reply==='tease')r.push({person:'zeus',text:'你用对手之间的默契，接住了她的邀请。'});
    if(s.flags.z_reply==='later')r.push({person:'zeus',text:'你约好20:40主动找她。'});
    if(s.flags.seat&&s.flags.seat!=='team')r.push({person:s.flags.seat,text:'庆功宴上，你选择坐在她旁边。'});
    if(s.flags.s_interview==='listen')r.push({person:'showmaker',text:'你问起了她明天真正想去的地方。'});
    if(s.flags.s_interview==='show')r.push({person:'showmaker',text:'你陪她接梗，也收到了留待以后回答的问题。'});
    if(s.flags.s_interview==='later')r.push({person:'showmaker',text:'你答应吃完饭，再认真回答她。'});
    if(s.flags.k_photo==='notice')r.push({person:'keria',text:'你在拍照前，给她留出了位置。'});
    if(s.flags.k_photo==='wait')r.push({person:'keria',text:'你们等她调好相机，一起入镜。'});
    if(s.flags.k_photo==='late')r.push({person:'keria',text:'你在倒计时亮起后发现缺人，补拍了一张。'});
    return r;
  }
  return {create,start,advance,choose,rewind,restore,current,beat,beatKey,atChoice,summary,visible,copy,accepts};
  }
  root.BinRomanceEngine={create:makeEngine};
  if(root.BinRomanceData)root.BinRomanceModel=makeEngine(root.BinRomanceData,root.BinRomanceLegacy);
})(typeof window==='undefined'?globalThis:window);
