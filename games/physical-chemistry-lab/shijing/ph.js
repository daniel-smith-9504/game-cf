'use strict';
(() => {
  // The physical card and the magnified card share one set of swatches.
  const palette = ['#b22d45','#d84438','#ed6631','#f49432','#e8b63c','#ced351','#85b75e','#4caa83','#279ba1','#317faa','#4162a1','#684c96','#814583','#94416c'];
  const samples = [{name:'澄清石灰水',pH:12},{name:'稀盐酸',pH:3}];
  const titles = ['清点器材','放置干试纸','点取石灰水','比色并记录','更换器材，再点样','读取第二份样品','回收与整理'];
  const source = '东莞市教育局《2025 年初中学业水平考试理化生实验操作考试化学实验规范操作指引》';
  const reference = '化学试题 10《碱的化学性质》，印刷页 6，';
  const pages = [
    {items:['核对玻璃片、玻璃棒、镊子、pH 试纸及其配套比色卡。核对样品名称及回收容器的标签。'],ref:'器材准备 · 指引 1',practice:'本台分装两份无色样品。第一份为澄清石灰水，第二份稀盐酸用于练习比较。'},
    {items:['用洁净的镊子夹取一小片试纸，平放在洁净、干燥的玻璃片上。保持试纸干燥，以免点样时稀释样品。'],ref:'操作指引 2 及备注 1'},
    {items:['用洁净、干燥的玻璃棒蘸取少量澄清石灰水，用棒端轻点试纸中央，观察湿润小斑的颜色。'],ref:'操作指引 2',practice:'点击样品取样，再点击试纸点样；新纸的其余部分保留底色。'},
    {items:['显色后及时将湿斑与这套试纸的标准色卡逐格比较，记录最接近的整数 pH。'],ref:'操作指引 3',practice:'本组数值和颜色由模拟样品和配套色卡设定。实际读数取决于待测样品浓度和所用试纸。'},
    {items:['用镊子将已用试纸投入指定废物容器。洗净玻璃棒与玻璃片，擦干后另取一张干试纸，再按前法蘸取、点样。'],ref:'换样练习 · 取样方法与收整要求见指引 2、9、10 及备注 1',adapted:true,practice:'网页增加第二份稀盐酸样品，用于练习避免样品交叉污染。'},
    {items:['把第二张试纸的湿斑与同一色卡比较，将所得读数与样品名称一同记录。'],ref:'换样练习 · 比色方法见指引 3',adapted:true,practice:'比较记录表中两个整数，判断两份样品在本次常温模拟中的酸碱性。'},
    {items:['将用过的试纸和剩余液体分别收入指定的废物、废液容器。洗净并擦干器具，恢复台面。'],ref:'操作指引 9、10 及备注 1'}
  ];
  window.labManuals.ph = {
    source:source+'。采用题中测定澄清石灰水 pH 的部分，并增设稀盐酸作独立练习。两份样品的模拟读数与色块为本网页设定。',
    links:[['东莞市教育局 · 化学试题 10，第 6 页','https://edu.dg.gov.cn/attachment/0/326/326649/4359397.pdf#page=6']],
    steps:pages.map((page,i)=>({...page,title:titles[i],ref:reference+page.ref}))
  };
  window.phReadout = ({value}) => {
    const label='变色试纸与配套比色卡';
    const patches=palette.map((color,i)=>{
      const x=9+(i%7)*36,y=45+Math.floor(i/7)*35;
      return '<rect x="'+x+'" y="'+y+'" width="30" height="17" rx="2" fill="'+color+'"/><text x="'+(x+15)+'" y="'+(y+30)+'" text-anchor="middle">'+(i+1)+'</text>';
    }).join('');
    return '<figure class="instrument-detail"><figcaption>'+label+'</figcaption><svg role="img" aria-label="'+label+'" viewBox="0 0 266 116"><g fill="#304c43" font-family="sans-serif" font-size="12"><text x="10" y="22">试纸湿斑</text><rect x="77" y="6" width="113" height="23" rx="2" stroke="#b8a273" fill="#ead39d"/><ellipse cx="134" cy="17" rx="15" ry="9" fill="'+palette[value-1]+'"/>'+patches+'</g></svg></figure>';
  };
  window.phDiagram = step => {
    let content;
    if(step===4||step===6)content='<rect x="20" y="38" width="74" height="22" fill="#ead39d"/><ellipse cx="57" cy="49" rx="12" ry="8" fill="'+palette[(step===4?12:3)-1]+'"/><text x="25" y="87">试纸湿斑</text>'+palette.map((color,i)=>'<rect x="'+(117+(i%7)*21)+'" y="'+(30+Math.floor(i/7)*25)+'" width="18" height="19" fill="'+color+'"/>').join('')+'<text x="143" y="94">配套比色卡</text>';
    else if(step===7)content='<g stroke="#547569" fill="none" stroke-width="2"><path d="M34 46l4 47h51l5-47M168 46l4 47h51l5-47"/><path d="m210 28-13 23m-128-21-9 22"/></g><text x="32" y="116">废物 · 试纸</text><text x="162" y="116">废液 · 样品</text>';
    else content='<polygon points="40,82 175,82 205,65 70,65" fill="#d3e7de" stroke="#587f76"/><polygon points="84,72 133,72 146,65 97,65" fill="#ead39d" stroke="#b8a273"/><path d="M117 65l44-43 4 4-44 43" fill="#c5e1e0" stroke="#608078"/><text x="164" y="25">玻璃棒</text><text x="29" y="106">干玻璃片</text><text x="131" y="105">试纸平放</text>';
    return '<svg viewBox="0 0 280 136" role="img" aria-label="pH 试纸实验器材示意" xmlns="http://www.w3.org/2000/svg"><rect width="280" height="136" rx="6" fill="#f1f3e9"/><g font-family="sans-serif" font-size="12" fill="#39564a">'+content+'</g></svg>';
  };

  window.makePh = function makePh(ctx) {
    const T=THREE, scene=new T.Group(), targets=[];
    ctx.root.add(scene);
    const mat=(color,opts={})=>new T.MeshStandardMaterial({color,roughness:.46,...opts});
    const glass=mat(0xcde6e3,{transparent:true,opacity:.22,side:T.DoubleSide,depthWrite:false});
    const rim=mat(0xb2ccca,{metalness:.28}),paper=mat(0xe5d1a4), porcelain=mat(0xe9e3d1);
    const metal=mat(0x9ba9a5,{metalness:.72,roughness:.25}), wood=mat(0x735237), frame=mat(0x3d5448);
    function mesh(parent,geo,material,x,y,z){
      const o=new T.Mesh(geo,material);o.position.set(x,y,z);parent.add(o);
      o.castShadow=!material.transparent;o.receiveShadow=!material.transparent;
      return o;
    }
    function box(p,x,y,z,w,h,d,m){return mesh(p,new T.BoxGeometry(w,h,d),m,x,y,z);}
    function cylinder(p,x,y,z,r,h,m){return mesh(p,new T.CylinderGeometry(r,r,h,36),m,x,y,z);}
    function join(p,from,to,r,m){
      const a=new T.Vector3(...from),b=new T.Vector3(...to),mid=a.clone().lerp(b,.5);
      const o=cylinder(p,mid.x,mid.y,mid.z,r,a.distanceTo(b),m);
      o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),b.sub(a).normalize());return o;
    }
    function label(p,s,x,y,z,w,h){
      const c=document.createElement('canvas');c.width=384;c.height=96;
      const g=c.getContext('2d');g.fillStyle='#f3efe2';g.fillRect(0,0,384,96);g.fillStyle='#253e35';
      g.font='600 48px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(s,192,49);
      const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
      return mesh(p,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex,side:T.DoubleSide}),x,y,z);
    }
    function mark(o,id,name){o.userData.action=id;o.userData.label=name;targets.push(o);}
    function vessel(x,z,name,height,action,r=.225){
      const group=new T.Group();scene.add(group);group.position.set(x,0,z);
      const profile=[[.001,0],[r-.012,0],[r,.018],[r,height],[r-.014,height],[r-.014,.03],[.001,.03]];
      const wall=mesh(group,new T.LatheGeometry(profile.map(a=>new T.Vector2(...a)),36),glass,0,0,0);wall.renderOrder=3;
      const lip=mesh(group,new T.TorusGeometry(r-.007,.01,6,40),rim,0,height,0);lip.rotation.x=Math.PI/2;
      label(group,name,0,height*.54,r+.003,.39,.105);
      mark(group,action,name);return group;
    }
    const vessels=[vessel(-1.17,-.06,samples[0].name,.62,'take-0'),vessel(1.13,-.06,samples[1].name,.62,'take-1')];
    const liquid=mat(0xc8deda,{transparent:true,opacity:.38,depthWrite:false});
    const fluids=vessels.map(g=>cylinder(g,0,.19,0,.209,.32,liquid));
    const bin=vessel(1.12,.62,'废试纸',.37,'discard',.225);
    const liquidWaste=vessel(-1.17,.64,'废液',.55,'clean',.28);
    const wasteFluid=cylinder(liquidWaste,0,.23,0,.264,.40,liquid);
    // A rigid comparison card rests on a low, broad easel behind the sample slide.
    const card=new T.Group();scene.add(card);card.position.set(0,.072,-.44);card.rotation.x=-.23;
    box(scene,0,.034,-.58,1.55,.068,.48,wood);
    join(scene,[-.49,.07,-.77],[-.49,.64,-.59],.027,wood);join(scene,[.49,.07,-.77],[.49,.64,-.59],.027,wood);
    box(card,0,.40,0,1.52,.80,.042,frame);
    label(card,'pH   标准比色卡',0,.688,.024,1.32,.142);
    palette.forEach((color,i)=>{
      const x=-.603+(i%7)*.20,y=.518-Math.floor(i/7)*.25;
      box(card,x,y,.026,.175,.113,.01,new T.MeshBasicMaterial({color}));
      label(card,String(i+1),x,y-.098,.025,.14,.069);
    });
    // The glass slide lies on an opaque tile with a visible margin around all edges.
    box(scene,0,.027,.42,1.36,.054,.56,porcelain);
    const slide=box(scene,0,.065,.42,1.13,.022,.435,glass);
    box(scene,0,.066,.641,1.13,.016,.009,rim);
    const rack=box(scene,-.72,.027,-.14,.36,.054,.58,wood);
    box(scene,-.72,.069,-.14,.26,.03,.43,paper);
    const forceps=new T.Group();scene.add(forceps);
    join(forceps,[0,0,0],[-.035,0,.36],.011,metal);join(forceps,[.055,0,0],[-.035,0,.36],.011,metal);
    const rod=new T.Group();scene.add(rod);
    cylinder(rod,0,.35,0,.017,.70,rim);
    const wetTip=mesh(rod,new T.SphereGeometry(.023,12,8),liquid,0,0,0);
    box(scene,-.31,.015,.815,.89,.03,.12,porcelain);
    mark(rod,'rod','玻璃棒');mark(slide,'dot','干玻璃片');mark(rack,'paper','干试纸');
    mark(forceps,'paper','镊子');
    const strips=samples.map((s,i)=>{
      const group=new T.Group();scene.add(group);
      box(group,0,.003,0,.31,.006,.145,paper);
      const patch=cylinder(group,0,.007,0,.050,.002,new T.MeshBasicMaterial({color:palette[s.pH-1]}));
      patch.scale.x=1.28;patch.visible=false;mark(group,'dot','pH 试纸');
      return {group,patch};
    });
    let step,index,part,answer,animation,finished,records;
    const current=()=>strips[index], name=()=>samples[index].name;
    const btn=(id,label,primary=true)=>({id,label,primary});
    function restRod(){rod.position.set(-.66,.048,.815);rod.rotation.set(0,0,-Math.PI/2);wetTip.visible=false;}
    function restTweezers(){forceps.position.set(-.71,.014,.17);forceps.rotation.set(0,-.32,0);}
    function chooseActions(){
      if(finished)return [btn('again','重新实验')];
      if(step===1)return [btn('inspect','核对试纸、样品与色卡')];
      if(step===2||part==='paper')return [btn('paper','用镊子放一张干试纸'),btn('wet','先润湿试纸',false)];
      if(part==='dip')return [btn('take-'+index,'用玻璃棒蘸取'+name()),btn('immerse','把试纸伸入样品',false)];
      if(part==='dot')return [btn('dot','轻点试纸中央')];
      if(step===4||step===6)return [btn('record','记录读数')];
      if(part==='discard')return [btn('discard','用镊子回收用过的试纸')];
      if(part==='wash')return [btn('wash','洗净并擦干玻璃棒和玻璃片')];
      return [btn('clean','分类收集余液并整理台面')];
    }
    function render(){
      const comparing=step===4||step===6;
      let instruction;
      if(finished)instruction='两份样品已测定，试纸和余液已分类收集。';
      else if(step===1)instruction='核对两份无色样品，找到干玻璃片、玻璃棒、镊子、试纸与配套色卡。';
      else if(part==='paper')instruction='夹住新试纸的边缘，把它平放在洁净、干燥的玻璃片上。';
      else if(part==='dip')instruction='用干净、干燥的玻璃棒蘸取少量'+name()+'。';
      else if(part==='dot')instruction='用带有样液的棒端轻点试纸中央，观察局部颜色。';
      else if(comparing)instruction='把'+name()+'留下的湿斑与下方色格比较，调到最相近的整数再记录。';
      else if(part==='discard')instruction='用过的试纸夹入废物容器。';
      else if(part==='wash')instruction='换样前洗净玻璃棒和玻璃片，再擦干，避免上一份样品影响读数。';
      else instruction='将剩余样液收集到指定废液容器，清洗器材并擦干。';
      ctx.ui({title:finished?'实验完成':titles[step-1],step,total:titles.length,instruction,actions:chooseActions().map(a=>({...a,disabled:!!animation})),
        controls:comparing?[{id:'estimate',label:'我的 pH 读数',min:1,max:14,step:1,value:answer}]:[],
        readout:comparing?{kind:'ph',value:samples[index].pH}:null,
        metrics:records.map(row=>({label:row[0],value:'pH '+row[1]})),
        table:{headers:['样品','pH（约）','酸碱性'],rows:records},
        note:comparing?'同一型号试纸配套色卡 · 本台按整数估读。':''});
    }
    function move(seconds,apply,done){animation={elapsed:0,seconds,apply,done};apply(0);render();}
    function update(dt){
      if(!animation)return;
      const a=animation;a.elapsed+=Math.max(0,dt);
      const p=Math.min(1,a.elapsed/a.seconds);a.apply(p*p*(3-2*p));
      if(p===1){animation=null;a.done();render();}
    }
    function reset(){
      step=1;index=0;part='inspect';answer=7;animation=null;finished=false;records=[];
      strips.forEach(({group,patch})=>{group.visible=false;patch.visible=false;group.rotation.set(0,0,0);});
      fluids.forEach(f=>f.visible=true);wasteFluid.visible=false;restRod();restTweezers();render();
    }
    function act(id,value){
      if(finished&&id==='again'){reset();return;}
      if(finished||animation)return;
      if(id==='inspect'&&step===1){step=2;part='paper';render();return;}
      if(id==='wet'&&part==='paper'){ctx.toast('测 pH 使用干试纸，额外的水会稀释样品。');return;}
      if(id==='paper'&&part==='paper'){
        const g=current().group;g.visible=true;
        move(.85,p=>{
          g.position.set(-.72*(1-p),.086-.009*p+Math.sin(Math.PI*p)*.21,-.14+.56*p);
          forceps.position.set(g.position.x-.16,g.position.y+.009,g.position.z);
          forceps.rotation.y=-Math.PI/2;
        },()=>{restTweezers();if(step===2)step=3;part='dip';});return;
      }
      if(id==='immerse'&&part==='dip'){ctx.toast('试纸上的指示剂可能污染样品，请用玻璃棒取少量液体。');return;}
      if((id==='rod'||id.startsWith('take-'))&&part==='dip'){
        if(id!=='rod'&&id!=='take-'+index){ctx.toast('当前应取'+name()+'。');return;}
        const g=vessels[index];
        move(.85,p=>{const lift=Math.min(1,p*2);rod.rotation.z=-Math.PI/2*(1-lift);rod.position.set(-.66+(g.position.x+.66)*lift,.048+.77*lift-.53*Math.max(0,2*p-1),.815+(g.position.z-.815)*lift);},()=>{part='dot';wetTip.visible=true;});return;
      }
      if((id==='dot'||id==='rod')&&part==='dot'){
        const x=vessels[index].position.x;
        move(1,p=>{
          const travel=Math.max(0,Math.min(1,(p-.25)/.45));
          rod.position.set(x*(1-travel),.288+.49*Math.min(1,p/.25)-.696*Math.max(0,(p-.7)/.3),-.06+.48*travel);
          rod.rotation.z=.32*travel;
        },()=>{current().patch.visible=true;restRod();step=index?6:4;part='read';answer=7;});return;
      }
      if((step===4||step===6)&&id==='estimate'){const n=Number(value);if(Number.isFinite(n)){answer=Math.max(1,Math.min(14,Math.round(n)));render();}return;}
      if(part==='read'&&id==='record'){
        if(answer!==samples[index].pH){ctx.toast('再对比相邻色格的色调，选择与湿斑最接近的一格。');return;}
        records=[...records,[name(),String(answer),answer>7?'碱性':'酸性']];step=index?7:5;part='discard';render();return;
      }
      if(part==='discard'&&id==='discard'){
        const g=current().group;move(.82,p=>{
          g.position.set(bin.position.x*p,.077+.05*p+Math.sin(Math.PI*p)*.64,.42+(bin.position.z-.42)*p);
          forceps.rotation.y=-Math.PI/2;forceps.position.set(g.position.x-.16,g.position.y+.009,g.position.z);
        },()=>{g.visible=false;restTweezers();part=index?'clean':'wash';});return;
      }
      if(part==='wash'&&id==='wash'){index=1;part='paper';render();return;}
      if(part==='clean'&&id==='clean'){
        fluids.forEach(f=>f.visible=false);wasteFluid.visible=true;finished=true;render();
        ctx.complete('用配套色卡估得本次石灰水样品 pH 约 12，稀盐酸样品 pH 约 3。你已完成两份样品的独立取样和记录。');
      }
    }
    reset();
    function dispose(){
      scene.removeFromParent();const geometries=new Set(),materials=new Set();
      scene.traverse(o=>{if(o.geometry)geometries.add(o.geometry);if(o.material)materials.add(o.material);});
      geometries.forEach(g=>g.dispose());materials.forEach(m=>{m.map?.dispose();m.dispose();});
    }
    return {act,update,reset,dispose,targets};
  };
})();
