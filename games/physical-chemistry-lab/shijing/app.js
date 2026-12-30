'use strict';
(() => {
  const $=id=>document.getElementById(id);
  const paths={scale:"M3 19h18M12 4v15M4 8h16M6 8l-3 6h6ZM18 8l-3 6h6Z",ray:"M3 19h18M12 4v11M3 6l9 11 9-11",flask:'M9 3h6m-5 0v6l-6 10a1 1 0 0 0 1 2h14a1 1 0 0 0 1-2L14 9V3M7 15h10',temp:'M10 14.5V5a2 2 0 1 1 4 0v9.5a4 4 0 1 1-4 0ZM12 8v9',book:'M3 4q5-1 9 2 4-3 9-2v14q-5-1-9 2-4-3-9-2ZM12 6v14',help:'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm-2-12a2.2 2.2 0 1 1 3.8 1.5c-1 .8-1.8 1.2-1.8 3M12 17h.01',notes:'M6 3h13v18H6zM3 7h5M3 12h5M3 17h5M11 8h5M11 12h5',reset:'M4 11a8 8 0 1 1 1 6M4 4v7h7',orbit:'M20 6c3 3-2 9-8 12S1 19 3 15M6 9a6 6 0 1 1 12 0 6 6 0 0 1-12 0Z',lens:'M14 3h7v7M21 3l-7 7M10 21H3v-7M3 21l7-7',minus:'M5 12h14',plus:'M5 12h14M12 5v14',focus:'M3 9V4h5m8 0h5v5m0 6v5h-5m-8 0H3v-5M9 12a3 3 0 1 0 6 0 3 3 0 0 0-6 0Z',expand:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',x:'m5 5 14 14M19 5 5 19'};
  document.querySelectorAll('[data-icon]').forEach(i=>i.innerHTML='<svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[i.dataset.icon]+'"/></svg>');
  const experiments=window.labCatalog;
  const modules={},roots={},states={};let mode='filter',active,renderer,scene,camera,room,timer,ended=false,ready=false;
  const stage=document.querySelector('.stage'),view=$('viewport'),dialog=$('info');
  const signatures={};
  let frozen=false, hostVisible=true;
  window.addEventListener('message',event=>{if(event.source===parent && event.data?.type==='chemLabVisibility')hostVisible=event.data.visible===true;});
  function setFrozen(value){frozen=value;$('freeze').setAttribute('aria-pressed',value);$('freeze').textContent=value?'继续动画':'暂停动画';}
  $('freeze').onclick=()=>setFrozen(!frozen);
  function toast(message){$('toast').textContent=message;$('toast').hidden=false;clearTimeout(timer);timer=setTimeout(()=>{$('toast').hidden=true;},2800);}
  function modal(title,html,buttons=[]){$('dialogTitle').textContent=title;$('dialogBody').innerHTML=html;$('dialogActions').replaceChildren();buttons.forEach(([label,fn])=>{const b=document.createElement('button');b.textContent=label;b.className='primary';b.onclick=()=>{dialog.close();fn?.();};$('dialogActions').append(b);});if(!dialog.open)dialog.showModal();}
  $('dismiss').onclick=()=>dialog.close();dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}});
  function showManual(){
    if(!states[mode])return;
    openLabManual(mode,states[mode],experiments[mode].name);
  }
  $('source').onclick=showManual;
  $('stepManual').onclick=showManual;
  $('phoneBook').onclick=showManual;
  const notebook=$('notebook'), phoneLayout=matchMedia('(max-width: 740px), (max-width: 1000px) and (max-height: 550px)');
  const paperBody=document.querySelector('.paper-body');
  function showPane(name){
    notebook.dataset.pane=name;
    $('workTab').setAttribute('aria-pressed',name==='work');
    $('recordTab').setAttribute('aria-pressed',name==='record');
    if(phoneLayout.matches)paperBody.scrollTop=0;
  }
  $('workTab').onclick=()=>showPane('work');
  $('recordTab').onclick=()=>showPane('record');
  $('phoneReset').onclick=()=>$('reset').click();
  const picker=$('labPicker');
  for(const subject of ['化学实验','物理实验']){
    const section=document.createElement('section'), heading=document.createElement('h3');
    heading.textContent=subject;section.append(heading);
    for(const [id,lab] of Object.entries(experiments)){
      if(lab.type!==subject)continue;
      const button=document.createElement('button');
      button.type='button';button.dataset.pick=id;button.textContent=lab.name;
      button.onclick=()=>{picker.close();document.querySelector('[data-mode="'+id+'"]').click();};
      section.append(button);
    }
    $('labChoices').append(section);
  }
  $('chooseLab').onclick=()=>{if(ready)picker.showModal();};
  $('closePicker').onclick=()=>picker.close();
  picker.addEventListener('click',e=>{if(e.target===picker){const r=picker.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)picker.close();}});
  $('help').onclick=()=>modal('操作指南','<p><b>查看器材</b><br>拖动空白处环看实验台，滚轮或双指捏合缩放。“操作特写”靠近仪器，“复位视角”回到最初的观察位置。</p><p><b>动手实验</b><br>点击当前器材或右侧操作按钮。用滑块调整工具位置和倾倒速度；温度计也可以直接上下拖动，安装过滤装置时可左右拖动接收烧杯。手机上点“实验记录”可查看读数、曲线和装置图，点“动手操作”回到当前步骤。</p><p><b>切换实验</b><br>切换时保留当前进度。按方向键可转动视角，按加减键可缩放。</p>');
  $('reset').onclick=()=>modal('重新开始本次实验？','<p>本次实验的器材状态和读数将清空。</p>',[['重新开始',()=>{showPane('work');setFrozen(false);ended=false;finished[mode]=false;active?.reset();resetCamera(false);toast('实验台已复位');}],['继续当前实验']]);
  function drawChart(data){
    const key=JSON.stringify(data||[]);if(signatures.chart===key)return;signatures.chart=key;
    if(!data?.length){$('chart').replaceChildren();return;}
    const w=250,h=119,left=31,right=13,top=18,bottom=24,xmax=Math.max(2,...data.map(p=>p.x)),x=n=>left+n/xmax*(w-left-right),y=n=>top+(102-n)/14*(h-top-bottom);
    const grid=[90,95,100].map(n=>'<path d="M'+left+' '+y(n)+'H'+(w-right)+'" stroke="#d6dfd6"/><text x="3" y="'+(y(n)+4)+'">'+n+'</text>').join('');
    const dots=data.map(p=>'<circle cx="'+x(p.x)+'" cy="'+y(p.y)+'" r="2.6" fill="#1b6e5b"/>').join('');
    $('chart').innerHTML='<svg viewBox="0 0 '+w+' '+h+'" role="img" aria-label="实测温度曲线" style="color:#52695a"><g fill="currentColor" font-size="10" font-family="sans-serif"><text x="2" y="10">℃</text>'+grid+'<text x="'+left+'" y="'+(h-3)+'">0</text><text x="'+(w-43)+'" y="'+(h-3)+'">'+xmax+' min</text></g><polyline stroke="#217a61" stroke-width="2" fill="none" points="'+data.map(p=>x(p.x)+','+y(p.y)).join(' ')+'"/>'+dots+'</svg>';
  }
  function drawTrials(data){
    const box=$('trialTable'), key=JSON.stringify(data||null);
    if(signatures.table===key)return;
    signatures.table=key;
    box.replaceChildren();box.hidden=!data?.rows?.length;
    if(box.hidden)return;
    const table=document.createElement('table');
    const header=table.createTHead().insertRow();
    for(const title of data.headers){
      const th=document.createElement('th');th.scope='col';th.textContent=title;header.append(th);
    }
    const caption=table.createCaption();caption.textContent='实测记录';
    const body=table.createTBody();
    for(const values of data.rows){
      const row=body.insertRow();
      for(const value of values)row.insertCell().textContent=value;
    }
    box.append(table);
  }
  function panel(s){
    
    const sample = s.observation;
    if (phoneLayout.matches && sample !== signatures.observation) {
      if (sample != null) resetCamera(true);
      else if (signatures.observation != null) resetCamera(false);
    }
    signatures.observation = sample;
    $('title').textContent=s.title;
    $('phoneTip').textContent=s.note||'';
    const dock=phoneLayout.matches&&s.actions?.length===1&&(s.controls?.length||s.readout);
    const actionParent=$(dock?'actionDock':'actionHome');
    if($('actions').parentElement!==actionParent)actionParent.append($('actions'));
    $('instruction').textContent=s.instruction||'';$('note').textContent=s.note||'';
    $('stepNum').textContent='步骤 '+String(s.step).padStart(2,'0')+' / '+String(s.total).padStart(2,'0');
    $('stepManual').setAttribute('aria-label','查看本步手册，第 '+s.step+' 步');
    $('stepPercent').textContent=ended?'已完成':experiments[mode].type;
    const stepKey=s.step+'/'+s.total;if(signatures.steps!==stepKey){if(phoneLayout.matches&&notebook.dataset.pane==='work')paperBody.scrollTop=0;signatures.steps=stepKey;$('steps').innerHTML=Array.from({length:s.total},(_,i)=>'<b class="'+(i<s.step?'on':'')+'"></b>').join('');}
    const akey=JSON.stringify(s.actions||[]);if(signatures.actions!==akey){signatures.actions=akey;$('actions').replaceChildren();(s.actions||[]).forEach(a=>{const b=document.createElement('button');b.className=a.primary?'primary':'';b.textContent=a.label;b.dataset.action=a.id;b.disabled=!!a.disabled;b.onclick=()=>run(a.id);$('actions').append(b);});}
    const controls=s.controls||[],ckey=JSON.stringify(controls.map(c=>[c.id,c.label,c.min,c.max,c.step,c.unit]));
    if(signatures.controls!==ckey){
      signatures.controls=ckey;$('controls').replaceChildren();
      controls.forEach(c=>{
        const wrap=document.createElement('div'),row=document.createElement('div'),head=document.createElement('label'),name=document.createElement('b'),out=document.createElement('output'),el=document.createElement('input');
        wrap.className='control';row.className='range-track';head.className='range-label';name.textContent=c.label;head.append(name,out);
        el.type='range';el.id='ctl-'+c.id;head.htmlFor=el.id;el.min=c.min;el.max=c.max;el.step=c.step;el.setAttribute('aria-label',c.label);
        el.oninput=()=>run(c.id,Number(el.value));
        function nudge(up){
          const key=document.createElement('button');key.type='button';key.className='mobile-only nudge';key.textContent=up?'＋':'−';
          key.setAttribute('aria-label',(up?'增加':'减少')+c.label+' '+c.step+(c.unit||''));
          key.onclick=()=>{if(up)el.stepUp();else el.stepDown();run(c.id,Number(el.value));};
          return key;
        }
        row.append(nudge(false),el,nudge(true));wrap.append(head,row);$('controls').append(wrap);
      });
    }
    controls.forEach(c=>{const el=$('ctl-'+c.id);if(el){el.value=c.value;const group=el.closest('.control');group.querySelector('output').value=c.value+(c.unit||'');const keys=group.querySelectorAll('.nudge');keys[0].disabled=Number(c.value)<=Number(c.min);keys[1].disabled=Number(c.value)>=Number(c.max);}});
    const metrics=s.metrics||[],mkey=metrics.map(m=>m.label).join('/');if(signatures.metrics!==mkey){signatures.metrics=mkey;$('metrics').replaceChildren();metrics.forEach(m=>{const d=document.createElement('div');d.className='metric';const a=document.createElement('small'),b=document.createElement('strong');a.textContent=m.label;d.append(a,b);$('metrics').append(d);});}metrics.forEach((m,i)=>{$('metrics').children[i].lastChild.textContent=m.value;});
    drawTrials(s.table);
    const readKey=JSON.stringify(s.readout||s.detailSvg||null);
    if(signatures.readout!==readKey){signatures.readout=readKey;const box=$('readingDetail');box.hidden=!s.readout&&!s.detailSvg;box.innerHTML=s.readout?labInstrumentDetail(s.readout):(s.detailSvg||'');}
    drawChart(s.chart);
    const diagramKey=mode+'/'+s.step;if(signatures.diagram!==diagramKey){signatures.diagram=diagramKey;$('diagram').innerHTML=labDiagram(mode,s.step);}
  }
  const finished={};
  function run(id,value){if(frozen)setFrozen(false);if(id==='again'){ended=false;finished[mode]=false;}active?.act(id,value);}
  function select(id){
    if(!experiments[id])return;
    showPane('work');setFrozen(false);mode=id; ended=!!finished[id]; ensureModule(id);
    for(const [k,g] of Object.entries(roots))g.visible=k===id;
    active=modules[id];document.querySelectorAll('[data-pick]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.pick===id));document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mode===id));$('discipline').textContent=experiments[id].type;$('stationTitle').textContent=experiments[id].name;
    Object.keys(signatures).forEach(k=>delete signatures[k]);if(states[id])panel(states[id]);$('hover').hidden=true;$('toast').hidden=true;resetCamera(phoneLayout.matches && states[id]?.observation != null);
  }
  document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{if(ready){location.hash=b.dataset.mode;if(mode!==b.dataset.mode)select(b.dataset.mode);}});
  window.addEventListener('hashchange',()=>{const id=location.hash.slice(1)||'filter';if(ready&&experiments[id]&&id!==mode)select(id);});
  let tx=0,tz=0,gtx=0,gtz=0;
  let yaw=.35,pitch=.28,distance=5,ty=.88,gyaw=yaw,gpitch=pitch,gd=distance,gty=ty,clock=0,last=0;
  function closeState(close){$('orbit').classList.toggle('chosen',!close);$('closeup').classList.toggle('chosen',close);}
  function overviewDistance(){
    const aspect=view.clientWidth/Math.max(1,view.clientHeight);
    const tan=Math.tan((aspect<1.12?43:38)*Math.PI/360);
    // Keep the whole filtration set (including the paper and tweezers) inside the clear area above the toolbar.
    const bounds=mode==='filter'?[2.11,2.15,1.10]:[1.77,1.92,.82];
    let required=3.8;
    for(const x of [-bounds[0],bounds[0]])for(const y of [0,bounds[1]])for(const z of [-.72,bounds[2]]){
      const across=Math.cos(gyaw)*x-Math.sin(gyaw)*z;
      const along=Math.sin(gyaw)*x+Math.cos(gyaw)*z;
      const up=Math.cos(gpitch)*(y-gty)-Math.sin(gpitch)*along;
      const near=Math.cos(gpitch)*along+Math.sin(gpitch)*(y-gty);
      required=Math.max(required,near+Math.abs(across)/(tan*aspect*.93),near+Math.abs(up)/(tan*(up>0?.75:.62)));
    }
    return required;
  }
  function detailTarget(){
    const step=states[mode]?.step||1;
    if(mode==='metals' && states[mode]?.observation != null)
      return [states[mode].observation,.58,.01,1.56];
    if(mode==='filter' && states[mode]?.observation==='filter-tip')return [.50,.52,.06,1.45];
    if(mode==='lever')return [0,.90,0,3.65];
    if(mode==='lens')return [0,.56,0,3.95];
    if(mode==='ph')return [0,.22,0,2.85];
    if(mode==='density')return step<=2?[-.63,.46,0,2.45]:[.74,.67,.045,2.55];
    if(mode==='filter')return step===1?[-.70,.36,.12,2.8]:step===2?[1.52,.20,.68,2.45]:[.48,.9,.08,3.3];
    if(mode==='solution')return [step===2||step===5?-.91:step===3||step===6?1.05:.10,.50,.15,2.65];
    if(mode==='reflection')return [0,.78,0,3.4];
    if(mode==='heat')return [0,1.10,0,3.25];
    return [0,.77,0,3.5];
  }
  function resetCamera(close){
    $('phoneCamera').value=close?'close':'orbit';$('discipline').textContent=experiments[mode].type;$('cameraPreset').value='';
    gyaw=close?.18:.33;gpitch=close?.22:.265;gtx=gtz=0;gty=close?.78:.83;
    if(phoneLayout.matches&&close)[gtx,gty,gtz,gd]=detailTarget();
    else gd=phoneLayout.matches?overviewDistance():(close?3.8:4.75);
    closeState(close);
  }
  $('cameraPreset').onchange=e=>{
    const poses={front:[0,.09],side:[1.06,.20],top:[.39,.82]};
    const pose=poses[e.target.value];delete renderer.domElement.dataset.view;if(!pose)return resetCamera(false);
    $('discipline').textContent=experiments[mode].type+' · '+e.target.selectedOptions[0].text;[gyaw,gpitch]=pose;gtx=gtz=tx=tz=0;gty=mode==='heat'?.93:.73;gd=phoneLayout.matches?overviewDistance():4.7;$('phoneCamera').value=e.target.value;
    $('orbit').classList.remove('chosen');$('closeup').classList.remove('chosen');
    yaw=gyaw;pitch=gpitch;distance=gd;ty=gty;
  };
  $('phoneCamera').onchange=e=>{const id=e.target.value;if(id==='orbit'||id==='close')resetCamera(id==='close');else{$('cameraPreset').value=id;$('cameraPreset').dispatchEvent(new Event('change'));}};
  $('orbit').onclick=()=>resetCamera(false);$('home').onclick=()=>resetCamera(false);$('closeup').onclick=()=>resetCamera(true);
  function zoom(mult){gd=Math.max(phoneLayout.matches?1.1:2.15,Math.min(phoneLayout.matches?16:8,gd*mult));} $('minus').onclick=()=>zoom(1.16);$('plus').onclick=()=>zoom(.84);
  $('expand').onclick=()=>{const y=stage.classList.toggle('expanded');$('expand').setAttribute('aria-label',y?'收起实验台':'展开实验台');resize();if(phoneLayout.matches)resetCamera(false);};
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!document.querySelector('dialog[open]')&&stage.classList.contains('expanded')){$('expand').click();}});
  view.addEventListener('keydown',e=>{const acts={ArrowLeft:()=>gyaw-=.08,ArrowRight:()=>gyaw+=.08,ArrowUp:()=>gpitch=Math.min(1.13,gpitch+.07),ArrowDown:()=>gpitch=Math.max(.04,gpitch-.07),'+':()=>zoom(.9),'=':()=>zoom(.9),'-':()=>zoom(1.1),Home:()=>resetCamera(false)};if(acts[e.key]){e.preventDefault();acts[e.key]();}});
  let ray,mouse;function pick(e){if(!active?.targets?.length)return null;const r=view.getBoundingClientRect();mouse.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(mouse,camera);const hits=ray.intersectObjects(active.targets,true);for(const h of hits){let o=h.object;let visible=true;for(let a=o;a;a=a.parent)if(!a.visible){visible=false;break;}if(!visible)continue;while(o&&!o.userData.action)o=o.parent;if(o)return o;}return null;}
  let pointer=null,pinch=0,pointers=new Map();
  function span(){const a=[...pointers.values()];return a.length>=2?Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y):0;}
  view.addEventListener('pointerdown',e=>{if(!ready)return;view.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pointers.size===1){const o=pick(e);pointer={id:e.pointerId,x:e.clientX,y:e.clientY,lx:e.clientX,ly:e.clientY,moved:false,object:o,thermo:mode==='heat'&&(o?.userData.action==='fix'||o?.userData.action==='thermometer')&&!!$('ctl-depth'),align:mode==='filter'&&!!o&&!!$('ctl-offset'),offset:+($('ctl-offset')?.value||0),start:+($('ctl-depth')?.value||0)};}else{pinch=span();pointer=null;}});
  view.addEventListener('pointermove',e=>{if(!ready)return;if(pointers.has(e.pointerId))pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pointers.size>1){const d=span();if(d>0&&pinch>0)zoom(pinch/d);pinch=d;return;}if(pointer&&pointer.id===e.pointerId){const dx=e.clientX-pointer.lx,dy=e.clientY-pointer.ly;if(Math.hypot(e.clientX-pointer.x,e.clientY-pointer.y)>4)pointer.moved=true;if(pointer.moved){$('hover').hidden=true;if(pointer.thermo)run('depth',Math.round(Math.max(0,Math.min(100,pointer.start+(e.clientY-pointer.y)*.63))));else if(pointer.align)run('offset',Math.round(Math.max(0,Math.min(Number($('ctl-offset')?.max||0),pointer.offset+(e.clientX-pointer.x)*.26))));else{
      if($('phoneCamera').value!=='orbit'){$('phoneCamera').value='orbit';$('cameraPreset').value='';$('discipline').textContent=experiments[mode].type;closeState(false);}
      gyaw-=dx*.008;gpitch=Math.max(.045,Math.min(1.12,gpitch+dy*.006));}}pointer.lx=e.clientX;pointer.ly=e.clientY;return;}
    if(e.pointerType!=='mouse')return;const o=pick(e),h=$('hover');h.hidden=!o;view.style.cursor=o?'pointer':'grab';if(o){h.textContent=o.userData.label||states[mode]?.actions?.find(a=>a.id===o.userData.action)?.label||'操作器材';const r=view.getBoundingClientRect();h.style.left=Math.min(r.width-148,Math.max(5,e.clientX-r.left+12))+'px';h.style.top=Math.max(6,e.clientY-r.top-40)+'px';}});
  function release(e,canClick){if(!pointers.has(e.pointerId))return;pointers.delete(e.pointerId);if(pointer?.id===e.pointerId){if(canClick&&!pointer.moved&&pointer.object)run(pointer.object.userData.action);pointer=null;}if(!pointers.size)pinch=0;}
  view.addEventListener('pointerup',e=>release(e,true));view.addEventListener('pointercancel',e=>release(e,false));view.addEventListener('pointerleave',()=>{$('hover').hidden=true;});
  view.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(Math.min(300,Math.max(-300,e.deltaY))*.0012));},{passive:false});
  function resize(){if(!renderer)return;const w=view.clientWidth,h=view.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.fov=w/h<1.12?43:38;camera.updateProjectionMatrix();if(phoneLayout.matches&&$('phoneCamera').value!=='close')gd=overviewDistance();}
  phoneLayout.addEventListener('change',()=>{if(ready){showPane('work');panel(states[mode]);resetCamera(false);}});
  let cappedRatio=Math.min(devicePixelRatio||1,1.6);
  function ensureModule(id){
    if(modules[id])return;
    const root=new THREE.Group();roots[id]=root;scene.add(root);
    const ctx={root,kit:{},ui:s=>{states[id]=s;if(id===mode)panel(s);},toast,complete:msg=>{
      finished[id]=true;ended=true;panel(states[id]);
      const ids=Object.keys(experiments),next=ids[(ids.indexOf(id)+1)%ids.length];
      modal('实验完成','<p>'+msg+'</p>',[['查看实验台'],[experiments[next].name+' →',()=>{location.hash=next;select(next);} ]]);
    }};
    modules[id]=window[experiments[id].factory](ctx);
  }
  function init(){
    const T=window.THREE;try{renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});}catch{renderer=new LabSoftwareRenderer();}renderer.setPixelRatio(cappedRatio);renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.03;renderer.outputColorSpace=T.SRGBColorSpace;
    view.append(renderer.domElement);scene=new T.Scene();scene.background=new T.Color(0x71817b);camera=new T.PerspectiveCamera(38,1,.055,65);ray=new T.Raycaster();mouse=new T.Vector2();room=makeRoom(renderer,scene);labDaylight(scene);

    ready=true;select(experiments[location.hash.slice(1)]?location.hash.slice(1):'filter');yaw=gyaw;pitch=gpitch;distance=gd;ty=gty;resize();new ResizeObserver(resize).observe(view);$('loading').hidden=true;
    renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();$('loading').hidden=false;$('loading').textContent='图形上下文中断，正在恢复…';});renderer.domElement.addEventListener('webglcontextrestored',()=>location.reload());
    function positionCamera(){
      const directionX=Math.sin(yaw)*Math.cos(pitch),directionY=Math.sin(pitch),directionZ=Math.cos(yaw)*Math.cos(pitch);
      // Stay below the ceiling during high-angle viewing. A wider lens preserves the framing on a narrow display.
      const ceilingLimit=(4.45-ty)/Math.max(.001,directionY);
      const sideLimit=(directionX>0?7.9-tx:7.9+tx)/Math.max(.001,Math.abs(directionX));
      const backLimit=(directionZ<0?4.0+tz:7.0-tz)/Math.max(.001,Math.abs(directionZ));
      const actual=Math.min(distance,ceilingLimit,sideLimit,backLimit);
      const factor=1+1.25*(distance/actual-1),base=camera.aspect<1.12?43:38;
      const fov=2*Math.atan(Math.tan(base*Math.PI/360)*factor)*180/Math.PI;
      if(Math.abs(camera.fov-fov)>.02){camera.fov=fov;camera.updateProjectionMatrix();}
      camera.position.set(tx+directionX*actual,ty+directionY*actual,tz+directionZ*actual);camera.lookAt(tx,ty,tz);
    }
    function frame(ts){requestAnimationFrame(frame);if(document.hidden||!hostVisible){last=ts;return;}const dt=Math.min(1,(ts-(last||ts))/1000);last=ts;clock+=dt;const k=1-Math.exp(-dt*13);yaw+=(gyaw-yaw)*k;pitch+=(gpitch-pitch)*k;distance+=(gd-distance)*k;ty+=(gty-ty)*k;tx+=(gtx-tx)*k;tz+=(gtz-tz)*k;positionCamera();if(!dialog.open&&!$('manualBook').open&&!picker.open&&!frozen){let remaining=dt;while(remaining>.085){active?.update(.085,clock-remaining+.085);remaining-=.085;}active?.update(remaining,clock);}room?.update?.(dt,clock);if(renderer.isSoftwareRenderer){if(ts-(renderer.lastFrame||0)<48)return;renderer.lastFrame=ts;renderer.contact=mode==='filter'?[[.58,-.06,.73,.38],[-.71,.12,.38,.32],[-1.18,-.69,.25,.38],[1.2,-.52,.28,.30]]:(mode==='heat'?[[0,0,.85,.4]]:[]);}renderer.render(scene,camera);renderer.domElement.dataset.view=$('cameraPreset').value||'orbit';renderer.domElement.dataset.experiment=mode;}
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(()=>{try{init();}catch(e){console.error(e);$('loading').hidden=false;$('loading').textContent='三维实验台未能启动，请使用支持 WebGL 的浏览器并启用图形加速后刷新。';}});
})();
