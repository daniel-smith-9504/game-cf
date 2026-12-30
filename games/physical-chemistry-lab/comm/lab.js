(() => {
  'use strict';
  const root=document.getElementById('comm'), el=id=>document.getElementById('cm-'+id);
  const canvas=el('main'), controls=el('controls');
  const state={mode:'array',count:8,spacing:.5,steer:20,pair:'00',db:3,phase:0,correct:false,noise:true,seed:2701,stage:3};
  const stages=['信源比特','载波调制','噪声信道','相干解调','比特判决'];
  const titles={
    array:['相控阵波束转向','改变相邻阵元的相位差，观察波束指向和半功率宽度。'],
    qpsk:['QPSK 四相调制','选择两位比特，在星座图上找到对应相位，再观察一个符号周期内的载波。'],
    link:['全链路调制与解调','沿信号链查看同一帧的五个观测点，对照发送与接收比特，找出误码发生的位置。']
  };
  const buttons=(items,attr,active)=>items.map(([key,name])=>'<button type="button" data-'+attr+'="'+key+'" aria-pressed="'+(String(active)===String(key))+'">'+name+'</button>').join('');
  const range=(key,label,min,max,step)=>'<div class="cm-control"><label for="cm-'+key+'">'+label+'<output id="cm-o-'+key+'"></output></label><input type="range" id="cm-'+key+'" data-param="'+key+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+state[key]+'"></div>';
  const check=(key,name)=>'<label class="cm-field"><input type="checkbox" data-param="'+key+'" '+(state[key]?'checked':'')+'>'+name+'</label>';
  const note=t=>'<p class="cm-note">'+t+'</p>';
  const panel=(title)=>'<div class="cm-panel"><h3>'+title+'</h3><canvas class="cm-short" id="cm-wave" role="img" aria-label="'+title+'"></canvas></div>';
  const stats=items=>{el('stats').innerHTML=items.map(([name,value])=>'<div class="cm-stat"><small>'+name+'</small><strong>'+value+'</strong></div>').join('');};
  const degrees=v=>(Math.abs(v)<.05?0:v).toFixed(1)+'°';
  const readings=(key,value)=>{el('o-'+key).textContent=value;el(key).setAttribute('aria-valuetext',value);};
  let frame=null, frameKey='', request=0;
  function queueDraw(){
    if(!request)request=requestAnimationFrame(()=>{request=0;if(root.classList.contains('active'))draw();});
  }
  function setMode(mode){
    state.mode=mode;
    root.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));
    [el('name').textContent,el('desc').textContent]=titles[mode];
    el('stages').innerHTML=mode==='link'?buttons(stages.map((s,i)=>[i,s]),'stage',state.stage):'';
    if(mode==='array'){
      controls.innerHTML=range('count','阵元数',2,16,1)+range('spacing','阵元间距 / 波长',.25,1,.05)+range('steer','波束指向',-60,60,1)+'<h4>观察示例</h4><div class="cm-presets"><button data-demo="broad">正侧向</button><button data-demo="grating">观察栅瓣</button></div>';
      el('tip').textContent='先选「正侧向」，逐渐增加阵元数，观察橙色半功率点靠近。再选「观察栅瓣」，找到与主瓣等高的另一个峰。';
    }else if(mode==='qpsk'){
      controls.innerHTML='<h4>发送比特对</h4><div class="cm-presets" role="group" aria-label="发送比特对">'+buttons(['00','10','11','01'].map(p=>[p,p]),'pair',state.pair)+'</div>';
      el('tip').textContent='按 00 → 10 → 11 → 01 依次切换。每次绕星座转过 90°，相邻点只有一位比特发生变化。橙色矢量给出所选相位。';
    }else{
      controls.innerHTML=range('db','每比特信噪比 Eb/N₀',-5,12,.5)+range('phase','信道相位偏移',-90,90,5)+check('noise','加入高斯白噪声')+check('correct','补偿已知相位偏移')+'<h4>发送数据</h4><button data-frame="new">换一帧比特与噪声</button>';
      el('tip').textContent='关闭噪声，把相位偏移设为 90°，对照收发比特。打开相位补偿，再开启噪声并降低 Eb/N₀，观察两种误码来源。';
    }
    queueDraw();
  }
  function drawArray(){
    const {count:n,spacing:d,steer:a}=state,b=CommModel.beam(n,d,a);
    readings('count',n+' 个');readings('spacing',d.toFixed(2)+' λ');readings('steer',a+'°');
    el('plot-title').textContent='归一化方向图 · 正前方半平面';
    CommPlots.beam(canvas,n,d,a,b);
    stats([['设定指向',a+'°'],['半功率宽度',b.left===null||b.right===null?'超出视场':degrees(b.right-b.left)],['相邻馈电相位差',degrees(b.step)]]);
    el('aux').innerHTML='<h3 class="cm-mini">阵元馈电相位</h3><div class="cm-phase">'+Array.from({length:n},(_,j)=>'<i title="'+(j+1)+' 号阵元，'+degrees(j*b.step)+'"><b style="transform:rotate('+(-j*b.step)+'deg)"></b></i>').join('')+'</div>'+note((b.replicas.length?'等高栅瓣位于 '+b.replicas.map(degrees).join('、')+'。':'当前可见角域内只有一个等高主峰。')+' 图中 0° 为阵列正侧向，外圈为 0 dB，中心截断于 −40 dB。模型采用等幅、等间距的理想线阵。');
  }
  function drawQpsk(){
    const {i,q}=CommModel.symbol(state.pair),angle=(360+Math.atan2(q,i)*180/Math.PI)%360;
    controls.querySelectorAll('[data-pair]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.pair===state.pair)));
    el('plot-title').textContent='I/Q 星座 · 格雷映射';
    CommPlots.constellation(canvas,[],state.pair);
    stats([['符号相位',angle+'°'],['同相分量 I',i.toFixed(3)],['正交分量 Q',q.toFixed(3)]]);
    el('aux').innerHTML=panel('已调载波 · 一个符号周期 T')+note('载波 s(t) = I cos(2πf₍c₎t) − Q sin(2πf₍c₎t)，图中每个符号包含两个载波周期，幅度已归一化。');
    const data=Array.from({length:97},(_,t)=>i*Math.cos(Math.PI*t/24)-q*Math.sin(Math.PI*t/24));
    CommPlots.wave(el('wave'),[{data,inclusive:true}],1);
  }
  function drawLink(){
    const {db,phase,noise,correct,seed,stage}=state;
    readings('db',db.toFixed(1)+' dB');readings('phase',phase+'°');
    el('db').disabled=!noise;
    const key=[db,phase,noise,correct,seed].join('|');
    if(key!==frameKey){frame=CommModel.simulate({seed,db,phase,correct,noise});frameKey=key;}
    const {sent,received,errors,total,tx,rx,cloud}=frame;
    el('stages').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.stage===stage)));
    el('plot-title').textContent=['发送比特 · 前 4 个符号，每符号 2 bit','发送通带波形 · 前 4 个符号','接收通带波形 · 青色发送，橙色接收','积分抽样后的 I/Q 星座 · 前 384 个符号','比特判决 · 青色发送，橙色接收（虚线）'][stage];
    if(stage===3)CommPlots.constellation(canvas,cloud,null);
    else if(stage===1||stage===2)CommPlots.wave(canvas,stage===1?[{data:tx}]:[{data:tx},{data:rx}]);
    else {
      const digital=groups=>groups.slice(0,4).join('').split('').flatMap(ch=>Array(16).fill(+ch));
      CommPlots.wave(canvas,stage===0?[{data:digital(sent)}]:[{data:digital(sent)},{data:digital(received),dash:true}]);
    }
    stats([['本帧比特数',String(total)],['错误比特',String(errors)],['实测误码率',(100*errors/total).toFixed(2)+'%']]);
    const pairs=(list,compare)=>'<div class="cm-pairs">'+list.map((v,j)=>'<span class="'+(compare&&v!==sent[j]?'cm-err':'')+'">'+v+'</span>').join('')+'</div>';
    const detail=[
      '伪随机信源产生 4096 位，按发送顺序每两位分为一个符号。',
      '使用格雷映射和矩形脉冲成形，每个符号取 32 个通带采样点，离散符号能量归一为 1。',
      '同一帧叠加可调相位偏移和加性高斯白噪声。改变参数时沿用同一组比特与噪声样本，方便比较。',
      '接收端用同频正交载波混频，在每个符号周期积分并抽样。白圈为理想点，橙色点表示该符号至少一位判错。',
      '接收端按 I、Q 的正负分别判决两位比特，下方标出有误的比特对。'
    ];
    el('aux').innerHTML=note(detail[stage])+'<h3 class="cm-mini">逐位核对 · 前 16 个符号</h3><small>发送</small>'+pairs(sent,false)+'<small>接收</small>'+pairs(received,true)+note('整帧统计采用未编码 QPSK、理想符号定时与同频本振。相位补偿使用设定的信道偏移。');
  }
  function draw(){if(state.mode==='array')drawArray();else if(state.mode==='qpsk')drawQpsk();else drawLink();}
  root.addEventListener('click',event=>{
    const target=event.target.closest('button');if(!target)return;
    const {mode,pair,demo,stage,frame:newFrame}=target.dataset;
    if(mode){setMode(mode);return;}
    if(pair)state.pair=pair;
    if(stage!==undefined)state.stage=Number(stage);
    if(newFrame)state.seed=(Math.imul(state.seed,1664525)+1013904223)>>>0;
    if(demo){
      Object.assign(state,{count:8,spacing:demo==='broad'?.5:1,steer:demo==='broad'?0:30});
      ['count','spacing','steer'].forEach(key=>el(key).value=state[key]);
    }
    queueDraw();
  });
  controls.addEventListener('input',event=>{
    const input=event.target,key=input.dataset.param;if(!key)return;
    state[key]=input.type==='checkbox'?input.checked:Number(input.value);queueDraw();
  });
  new ResizeObserver(queueDraw).observe(canvas);
  setMode('array');
})();
(() => {
  if(!/(^|\.)bilibili\.com$/.test(location.hostname))return;
  function attach(){
    const sdk=window.toy;if(!sdk||!sdk.getContainerState)return;
    const apply=state=>{
      if(!state||!state.safeArea)return;
      for(const side of ['top','right','bottom','left']){
        const v=state.safeArea[side];if(Number.isFinite(v))document.documentElement.style.setProperty('--toy-safe-'+side,Math.max(0,v)+'px');
      }
    };
    Promise.resolve(sdk.getContainerState()).then(apply).catch(()=>{});
    try{sdk.onContainerChange(apply);}catch{}
  }
  if(window.toy){attach();return;}
  const script=document.createElement('script');script.src='_ext/s1.hdslb.com/bfs/seed/toy/app/sdk/toy-sdk.js';script.onload=attach;document.head.append(script);
})();
