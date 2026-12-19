window.setupCombustion = function (addLog) {
  const get=id=>document.getElementById(id);
  const experiments=[
    {
      kind:'C',name:'木炭',condition:'碳充分燃烧 · 点燃',symbol:'C',topic:'木炭的发光强度',eq:'C + O₂ → CO₂',
      question:'相同的木炭在两种气氛中，哪一块发光更强？',
      start:'两只燃烧匙中各放一块木炭，左瓶装空气，右瓶装氧气。',
      run:'左侧木炭红热，右侧燃烧更剧烈，发出白光。两侧都以固体表面发光为主。',
      end:'氧气中的木炭发光更强、消耗更快。气体产物无色。',
      reason:'这里列出碳充分燃烧的反应。供氧不足时还可能生成一氧化碳。仅凭发光现象无法鉴定气体产物。'
    },
    {
      kind:'S',name:'硫',symbol:'S',topic:'硫的火焰颜色',eq:'S + O₂ → SO₂',
      question:'比较两侧火焰的颜色、亮度与大小。',
      start:'两只燃烧匙内是黄色硫，瓶底的水用于吸收部分二氧化硫。',
      run:'空气中出现微弱的淡蓝色火焰，氧气中火焰更明亮，呈蓝紫色。',
      end:'氧气中硫燃烧更剧烈。蓝紫色来自火焰，生成的二氧化硫是无色气体。',
      reason:'二氧化硫有毒且有刺激性，不能直接闻气味。画面仅模拟火焰颜色和燃烧强弱。'
    },
    {
      kind:'Fe',name:'细铁丝',symbol:'Fe',topic:'细铁丝能否持续燃烧',eq:'3Fe + 2O₂ → Fe₃O₄',
      question:'观察红热的细铁丝能否持续燃烧，留意瓶底的变化。',
      start:'两瓶放置相同的螺旋状细铁丝，瓶底铺有细沙。',
      run:'空气中的细铁丝短暂红热后变暗。氧气中铁丝剧烈燃烧、火星四射，熔滴落向瓶底。',
      end:'右瓶底留下黑色固体，左侧细铁丝未持续燃烧。',
      reason:'按中学实验用四氧化三铁表示主要产物。细沙承接高温熔滴。铁的形态会影响反应，铁丝和细铁绒的表现可不同。'
    },
    {
      kind:'Mg',name:'镁带',symbol:'Mg',topic:'镁带在空气中燃烧',eq:'2Mg + O₂ → 2MgO',
      question:'银白色镁带燃烧时发出什么光，冷却后留下什么？',
      start:'银白色镁带悬在瓷盘上方。演示已降低强光亮度。',
      run:'镁带发出耀眼的白光，伴随白烟，白色固体逐渐落在瓷盘里。',
      end:'瓷盘中留下白色固体，主要是氧化镁。',
      reason:'白烟主要由细小的氧化镁颗粒形成。镁在空气中还可能生成少量氮化镁。真实实验应避免直视强光。'
    },
    {
      kind:'Na',name:'金属钠',action:'加热观察',symbol:'Na',topic:'钠在空气中受热燃烧',eq:'2Na + O₂ → Na₂O₂',
      question:'先看钠的形状，再比较火焰和冷却后固体的颜色。',
      start:'坩埚内有银白色金属钠，本组演示受热燃烧。',
      run:'钠先熔成小球，随后出现明亮的黄色火焰。',
      end:'反应后留下淡黄色固体，主要是过氧化钠。',
      reason:'钠在空气中受热燃烧与常温下缓慢氧化的主要产物不同。这里展示的是受热燃烧。'
    },
    {
      kind:'wax',name:'蜡烛',condition:'石蜡组分完全燃烧示例 · 点燃',symbol:'石蜡',topic:'供氧与蜡烛燃烧',eq:'C₂₅H₅₂ + 38O₂ → 25CO₂ + 26H₂O',
      question:'两支蜡烛点燃后，给右侧加罩。火焰熄灭前揭罩，再观察一次。',
      start:'两支相同的蜡烛均敞开。先点燃，再改变右侧的通风条件。',
      run:'两支蜡烛持续燃烧。点「罩住右烛」后比较火焰变化。',
      end:'右烛因供氧不足熄灭，左烛继续燃烧。此时罩内仍有氧气。',
      reason:'燃烧的是石蜡蒸气。石蜡是混合物，方程式以其中一种烷烃的完全燃烧为例。揭罩后已熄灭的蜡烛需要重新点燃。'
    },
    {
      kind:'H2',name:'氢气',symbol:'H₂',topic:'淡蓝色火焰产生了什么？',eq:'2H₂ + O₂ → 2H₂O',
      question:'先观察火焰，再用冷玻璃片和石灰水分别检验产物。',
      start:'演示纯净氢气在管口稳定燃烧的情形。气体已在模拟中验纯。',
      run:'管口出现很淡的蓝色火焰，在强光下可能很难看清。生成的水蒸气本身无色。',
      end:'氢气燃烧生成水。火焰上方的水蒸气遇冷后才形成可见的水滴。',
      reason:'氢气不含碳，完全燃烧不会生成二氧化碳。混有空气的氢气遇火有爆炸危险。',
      products:{water:true,co2:false}
    },
    {
      kind:'CO',name:'一氧化碳',symbol:'CO',topic:'蓝色火焰一定生成水吗？',eq:'2CO + O₂ → 2CO₂',
      question:'与氢气比较，观察两种火焰产生的气体有何区别。',
      start:'一氧化碳无色、无味、有毒。本组仅模拟独立供气、尾气受控的情形。',
      run:'一氧化碳燃烧时发出蓝色火焰。生成的二氧化碳无色，无法直接看到。',
      end:'一氧化碳燃烧生成二氧化碳，反应物中没有氢元素，因而不生成水。',
      reason:'火焰颜色不能单独用来鉴别燃气。这里仅讨论一氧化碳和氧气反应的产物。',
      products:{water:false,co2:true}
    },
    {
      kind:'CH4',name:'甲烷',symbol:'CH₄',topic:'甲烷的充分燃烧',eq:'CH₄ + 2O₂ → CO₂ + 2H₂O',
      question:'比较氢气、甲烷和一氧化碳的燃烧产物。也可以切换供氧条件。',
      start:'空气供应充足，甲烷与空气混合良好。观察火焰，再检验燃烧产物。',
      run:'火焰呈蓝色，内锥轮廓较清晰，没有明显的黑烟。',
      end:'甲烷完全燃烧同时生成二氧化碳和水。可切换到供氧不足的情形比较。',
      reason:'充分供氧和良好的混合都有助于完全燃烧。蓝色火焰本身不能证明燃烧完全。',
      products:{water:true,co2:true},
      leanAir:{
        topic:'甲烷的不完全燃烧',condition:'不完全燃烧 · 两种简化路径',
        eq:'2CH₄ + 3O₂ → 2CO + 4H₂O\nCH₄ + O₂ → C + 2H₂O',
        question:'同样是甲烷，供氧不足时，火焰的颜色和烟尘有什么变化？',
        start:'本组模拟局部缺氧、出现炭黑的一种情形。可切回充分供氧作对照。',
        run:'火焰上部变得黄亮，可见少量黑烟。高温炭粒发光，部分炭粒未能燃尽。',
        end:'缺氧时可能产生一氧化碳和炭黑，也可同时有二氧化碳和水生成。',
        reason:'两式分别示意生成一氧化碳和炭黑的路径。实际产物比例随条件变化。看不到黑烟也不能排除有毒的一氧化碳。',products:null
      }
    },
    {
      kind:'EtOH',name:'乙醇',symbol:'C₂H₅OH',topic:'乙醇蒸气的燃烧',eq:'C₂H₅OH + 3O₂ → 2CO₂ + 3H₂O',
      question:'观察灯芯附近的火焰。乙醇和甲烷的燃烧产物相同吗？',
      start:'本组使用乙醇作燃料，灯芯吸取液体，挥发出的乙醇蒸气参与燃烧。',
      run:'灯芯上方出现浅蓝色火焰，边缘较淡。这里模拟供氧充分、杂质很少的情形。',
      end:'乙醇充分燃烧也生成水和二氧化碳。仅凭这两项检验不能区分乙醇和甲烷。',
      reason:'乙醇本身含氧。不能仅从燃烧产物推断燃料是否含氧。烧瓶试剂栏中的稀乙醇水溶液不用于本实验。',
      products:{water:true,co2:true}
    },
    {
      kind:'P',name:'红磷',symbol:'P',topic:'红磷燃烧测空气中氧气含量',eq:'4P + 5O₂ → 2P₂O₅',
      question:'观察白烟和水面。反应停止后，为什么还要等装置冷却？',
      start:'左瓶内有空气和足量红磷，止水夹闭合。刻线将起始水面以上的气体体积分为五等份。',
      run:'红磷燃烧，发光、放热，产生大量白烟。止水夹仍然闭合。',
      end:'进入瓶中的水约占原气体体积的 1/5，反映空气中氧气所占的体积分数。',
      reason:'P₂O₅ 是教材常用的最简式。氧化产物可与水反应。冷却后瓶内气压较低，大气压将水压入瓶中。漏气、未冷却或氧气消耗不充分都会影响读数。',
      captions:['集气瓶','水槽'],action:'开始演示'
    },
    {
      kind:'wood',name:'木条复燃',symbol:'检验 O₂',topic:'带火星的木条检验氧气',condition:'纤维素完全燃烧 · 简化模型',
      eq:'(C₆H₁₀O₅)ₙ + 6nO₂ → 6nCO₂ + 5nH₂O',
      question:'两根木条最初都只有火星。哪一侧会重新出现火焰？',
      start:'左瓶装空气，右瓶装氧气。比较带火星的木条进入两瓶后的变化。',
      run:'木条末端仍有红热的余烬。观察两侧是否出现明火。',
      end:'右侧木条在氧气中复燃，左侧在本次空气对照中没有复燃。氧气能支持燃烧。',
      reason:'燃烧的是木条。木材由纤维素、木质素等组成，上式只表示纤维素完全燃烧。复燃现象用于定性判断，不能测出氧气纯度。',
      action:'开始对照'
    },
    {
      kind:'MgCO2',name:'镁与CO₂',symbol:'Mg',topic:'镁在二氧化碳中继续燃烧',eq:'2Mg + CO₂ → 2MgO + C',
      condition:'主要反应 · 点燃的镁',captions:['二氧化碳中'],action:'开始演示',
      question:'与镁在空气中的燃烧比较，这次除了白色固体还有什么？',
      start:'集气瓶中充满二氧化碳。演示从已点燃的镁带进入瓶内开始。',
      run:'镁带继续剧烈燃烧，发出强白光，出现白烟，逐渐可见黑色沉积。',
      end:'白色氧化镁与黑色碳同时生成，混合后有些区域呈灰黑色。',
      reason:'镁能夺取二氧化碳中的氧，二氧化碳在这里是氧化剂。二氧化碳不适用于扑灭燃烧的镁。画面已降低强光亮度。'
    },
    {
      kind:'C2H4',name:'乙烯',symbol:'C₂H₄',topic:'乙烯的明亮火焰',eq:'C₂H₄ + 3O₂ → 2CO₂ + 2H₂O',
      condition:'完全燃烧方程式 · 供对照',
      question:'比较乙烯和乙炔在空气中燃烧时的火焰和黑烟。',
      start:'模拟乙烯在管口与周围空气接触燃烧，燃料和空气在火焰附近混合。',
      run:'火焰明亮，上部呈黄色，伴有黑烟。局部缺氧使部分碳形成炭黑。',
      end:'除水和二氧化碳外，还有未燃尽的炭粒。黑烟表明燃烧不完全。',
      reason:'上式仅表示完全燃烧。画面中存在局部缺氧，实际还可能生成一氧化碳。黑烟的多少与空气混合情况有关。'
    },
    {
      kind:'C2H2',name:'乙炔',symbol:'C₂H₂',topic:'乙炔燃烧的浓黑烟',eq:'2C₂H₂ + 5O₂ → 4CO₂ + 2H₂O',
      condition:'完全燃烧方程式 · 供对照',
      question:'与乙烯在相近条件下比较，哪一组黑烟更浓？',
      start:'本组模拟乙炔在空气中形成的扩散火焰。观察明亮区域上方的烟。',
      run:'火焰很明亮，黄色发光区明显，上方出现较浓的黑烟。',
      end:'本次乙炔燃烧比乙烯产生更浓的黑烟。烟里含有未燃尽的炭粒。',
      reason:'乙炔中碳的质量分数比乙烯高。在类似扩散燃烧条件下更易生烟。上式是完全燃烧的理想情况，未包括炭黑和可能生成的一氧化碳。'
    }
  ];
  const groups=[
    ['燃料与产物',['H2','CO','CH4','EtOH','wax']],
    ['单质燃烧',['C','S','Fe','Mg','Na']],
    ['拓展探究',['P','wood','MgCO2','C2H4','C2H2']]
  ];
  const byKind=new Map(experiments.map(e=>[e.kind,e]));
  const root=get('chem'),lab=get('burnLab'),tabs=get('burnTabs'),events=get('burnEvents'),groupBar=get('burnGroups');
  const play=get('burnPlay'),cover=get('burnCover'),view=get('burnView'),slow=get('burnSlow'),air=get('burnAir');
  const results=new Map();
  let exp,model,s,previous=0,frame=0,opener,groupIndex=0;
  const wax=()=>exp.kind==='wax';
  function note(text){
    const li=document.createElement('li');li.textContent=text;
    events.prepend(li);
    while(events.children.length>24)events.lastChild.remove();
    addLog('燃烧实验 · '+exp.name+(exp.limited?'（供氧不足）':'')+'　'+text);
  }
  function describe(phase,text,log=false){
    get('burnPhase').textContent=phase;
    get('burnObservation').textContent=text;
    if(log)note(text);
  }
  function showEvidence(){
    const table=get('burnResults');
    get('burnEvidence').hidden=!exp.products||!results.size;
    table.replaceChildren();
    for(const kind of groups[0][1]){
      if(!results.has(kind))continue;
      const {water,co2}=results.get(kind);
      const row=document.createElement('tr');
      if(kind===exp.kind)row.className='current';
      for(const value of [byKind.get(kind).name,water?'有水滴':'无水滴',co2?'变浑浊':'仍澄清']){
        const cell=document.createElement('td');cell.textContent=value;row.append(cell);
      }
      table.append(row);
    }
  }
  function controls(){
    play.textContent=s.paused?'继续观察':s.lit?'暂停观察':s.next==='test'?'检验产物':s.next==='fill'?'打开止水夹':s.done?'重新演示':exp.action||'点燃观察';
    play.dataset.next=String(!!s.next);
    cover.hidden=!wax();
    get('burnProgress').parentElement.hidden=wax()&&!s.covered;
    cover.disabled=!s.lit||s.paused;
    cover.textContent=s.covered?'揭开玻璃罩':s.out?'点燃右烛':'罩住右烛';
    air.hidden=exp.kind!=='CH4';
    air.disabled=s.lit;
    air.textContent=exp.limited?'充分供氧':'改为缺氧';
    view.textContent=s.classic?'切换到三维':'切换到经典二维';
    get('burnHome').hidden=s.classic;
    let labels=exp.captions||(['C','S','Fe','wood'].includes(exp.kind)?['空气','氧气']:['空气中']);
    if(wax())labels=['左烛 · 敞开',s.covered?'右烛 · 加罩':'右烛 · 敞开'];
    if(exp.kind==='CH4')labels=[exp.limited?'供氧不足':'供氧充分'];
    if(s.stage==='test')labels=s.done?[s.products.water?'有水滴':'无水滴',s.products.co2?'石灰水变浑浊':'石灰水仍澄清']:['冷玻璃片','石灰水'];
    if(s.stage==='fill'&&s.done)labels=['进水约 1/5','水槽'];
    const captions=get('burnCaptions');
    if(captions.children.length!==labels.length)captions.replaceChildren(...labels.map(()=>document.createElement('span')));
    labels.forEach((text,i)=>captions.children[i].textContent=text);
  }
  function reset(){
    s={kind:exp.kind,classic:s?.classic ?? !get('classicCanvas').hidden,progress:0,time:0,lit:false,done:false,paused:false,covered:false,out:false,smoke:0,
      stage:'burn',next:null,limited:!!exp.limited,products:exp.products};
    previous=0;
    get('burnProgress').style.width='0%';
    get('burnTopic').textContent=exp.topic;
    get('burnQuestion').textContent=exp.question;
    get('burnCondition').textContent=exp.condition||(exp.kind==='Na'?'主要反应 · 加热':'主要反应 · 点燃');
    get('burnEq').textContent=exp.eq;
    get('burnExplanation').textContent=exp.reason;
    events.replaceChildren();showEvidence();
    describe('准备',exp.start);controls();model?.home();
    for(const b of tabs.children)b.setAttribute('aria-pressed',String(b.dataset.kind===exp.kind));
  }
  function select(kind){
    if(exp?.kind===kind&&s)return;
    exp=byKind.get(kind);
    if(s){reset();requestDraw();}
  }
  function chooseGroup(index){
    groupIndex=index;
    [...groupBar.children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));
    tabs.replaceChildren();
    for(const kind of groups[index][1]){
      const e=byKind.get(kind);
      const b=document.createElement('button');b.type='button';b.dataset.kind=kind;
      b.textContent=e.name;
      const small=document.createElement('small');small.textContent=e.symbol;b.append(small);
      b.onclick=()=>select(kind);tabs.append(b);
    }
    select(groups[index][1][0]);
  }
  groups.forEach(([name,kinds],index)=>{
    const b=document.createElement('button');b.type='button';b.textContent=name;
    const small=document.createElement('small');small.textContent=kinds.length;b.append(small);
    b.onclick=()=>{if(index!==groupIndex)chooseGroup(index);};groupBar.append(b);
  });
  chooseGroup(0);
  function candle(dt){
    if(s.covered&&!s.out){
      s.progress=Math.min(1,s.progress+dt/6);
      if(s.progress===1){
        s.out=true;s.smoke=0;describe('右烛熄灭',exp.end,true);
      }
    }else if(s.out)s.smoke+=dt;
    else s.progress=Math.max(0,s.progress-dt*.9);
  }
  function beginNext(){
    s.stage=s.next;s.next=null;s.time=0;s.progress=0;s.lit=true;previous=0;
    get('burnProgress').style.width='0%';
    if(s.stage==='test'){
      model.home();
      get('burnQuestion').textContent='两份气样分别用于冷凝和石灰水检验。模拟已排除空气中原有水汽和 CO₂ 的干扰。';
      get('burnCondition').textContent='石灰水检验 · 适量 CO₂';
      get('burnEq').textContent='CO₂ + Ca(OH)₂ → CaCO₃↓ + H₂O';
      get('burnExplanation').textContent='温度低于露点时，水蒸气在冷玻璃上凝结。若有适量 CO₂，石灰水中生成白色碳酸钙沉淀。CO₂ 过量时沉淀可再溶解。';
      describe('检验中','左侧观察冷玻璃片上是否凝结水滴，右侧观察石灰水的澄清程度。',true);
    }else describe('进水中','打开止水夹后，水沿导管进入集气瓶。观察水面上升了几格。',true);
  }
  function finish(){
    s.lit=false;
    if(s.stage==='test'){
      const {water,co2}=s.products;
      results.set(exp.kind,s.products);showEvidence();
      const evidence=(water?'冷玻璃片上出现水滴':'冷玻璃片上未见水滴')+'，石灰水'+(co2?'变浑浊。':'仍澄清。');
      describe('检验结果',evidence+exp.end,true);
      get('burnCondition').textContent='燃烧反应 · 点燃';
      get('burnEq').textContent=exp.eq;
      get('burnExplanation').textContent=co2?'白色浑浊来自碳酸钙沉淀。CO₂ + Ca(OH)₂ → CaCO₃↓ + H₂O。'+exp.reason:exp.reason;
    }else if(s.stage==='burn'&&exp.products){
      s.next='test';
      describe('已取样','已留取两份燃烧产物。点「检验产物」，比较冷玻璃片和石灰水的变化。');
    }else if(s.stage==='burn'&&exp.kind==='P'){
      s.next='fill';
      describe('冷却完成','已恢复到室温，瓶内气压低于外界气压。点「打开止水夹」观察水面。',true);
    }else describe('观察结果',exp.end,true);
    s.done=!s.next;controls();
  }
  function tick(now){
    frame=0;
    if(lab.hidden||!root.classList.contains('active')||document.hidden){previous=0;return;}
    const dt=previous?Math.min(.2,(now-previous)/1000)*(slow.checked ? .35 : 1):0;
    previous=now;
    if(s.lit&&!s.paused){
      s.time+=dt;
      if(wax())candle(dt);
      else{
        const duration=s.stage==='test'?4:s.stage==='fill'?3.2:exp.kind==='P'?9:exp.products?5.5:8;
        s.progress=Math.min(1,s.time/duration);
        if(exp.kind==='Na'&&s.progress>=.22&&!s.ignited){
          s.ignited=true;describe('燃烧中',exp.run,true);
        }
        if(exp.kind==='S'&&s.progress>=.13&&!s.ignited){
          s.ignited=true;describe('燃烧中',exp.run,true);
        }
        if(exp.kind==='P'&&s.stage==='burn'&&s.progress>=.54&&!s.cooling){
          s.cooling=true;describe('冷却中','火焰熄灭，白烟逐渐消散。止水夹保持闭合，等待装置冷却到室温。',true);
        }
        if(exp.kind==='wood'&&s.progress>=.24&&!s.ignited){
          s.ignited=true;describe('复燃','右侧木条的余烬变亮，重新出现火焰。空气中的木条逐渐变暗。',true);
        }
        if(s.progress===1)finish();
      }
      get('burnProgress').style.width=(100*s.progress)+'%';
    }
    model.draw(s,now);
    if(s.lit&&!s.paused)requestDraw();
  }
  function requestDraw(){
    if(!lab.hidden&&!frame)frame=requestAnimationFrame(tick);
  }
  function open(e){
    opener=e.currentTarget;root.classList.add('burning');lab.hidden=false;
    if(!model)model=makeBurnScene(get('burnScene'),get('burnEffects'));
    if(!s)reset();
    previous=0;requestDraw();
    get('burnBack').focus({preventScroll:true});
    window.scrollTo({top:0,behavior:'instant'});
  }
  get('burnOpen').onclick=open;
  get('burnDemo').onclick=open;
  get('burnBack').onclick=()=>{
    lab.hidden=true;root.classList.remove('burning');previous=0;
    window.dispatchEvent(new Event('resize'));opener.focus({preventScroll:true});
    window.scrollTo({top:0,behavior:'instant'});
  };
  air.onclick=()=>{
    const methane=byKind.get('CH4');
    exp=exp.limited?methane:{...methane,...methane.leanAir,limited:true};
    reset();requestDraw();
  };
  play.onclick=()=>{
    if(s.lit){s.paused=!s.paused;previous=0;}
    else if(s.next)beginNext();
    else {
      if(s.done)reset();
      s.lit=true;
      const heating=exp.kind==='Na'||exp.kind==='S';
      const line=heating?(exp.kind==='Na'?'钠受热，逐渐熔化成小球。':'黄色固态硫受热，先熔化成液态硫。'):exp.run;
      describe(heating?'受热中':exp.kind==='wood'?'观察中':'燃烧中',line,true);
    }
    controls();requestDraw();
  };
  cover.onclick=()=>{
    if(s.covered){
      s.covered=false;
      const msg=s.out?'揭罩后右烛仍熄灭，左烛继续燃烧。':'空气重新补充，右烛的火焰逐渐恢复。';
      note(msg);describe('已揭罩',msg);
    }else if(s.out){
      s.out=false;s.progress=0;
      describe('燃烧中',exp.run);note('重新点燃右烛，两支蜡烛均敞开燃烧。');
    }else{
      s.covered=true;const msg='右侧空气补充受限，火焰逐渐变小。左烛仍敞开燃烧。';
      describe('已加罩',msg);note(msg);
    }
    controls();requestDraw();
  };
  get('burnReset').onclick=()=>{reset();requestDraw();};
  view.onclick=()=>{s.classic=!s.classic;controls();model.home();requestDraw();};
  get('burnHome').onclick=()=>{model.home();requestDraw();};
  get('burnScene').addEventListener('pointermove',requestDraw);
  window.addEventListener('resize',requestDraw);
  document.addEventListener('visibilitychange',()=>{previous=0;requestDraw();});
  new ResizeObserver(requestDraw).observe(get('burnStage'));
};
