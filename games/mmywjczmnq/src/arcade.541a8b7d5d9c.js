'use strict';
const rolls=[
 {name:'普通钢卷',cost:0,mass:131,note:'131 吨起步，操控均衡',color:'#a1b2c5'},
 {name:'黄金钢卷',cost:65,mass:131,note:'撞击破坏得分翻倍',color:'#ffc625'},
 {name:'熔岩钢卷',cost:115,mass:155,note:'开局自带烈焰钢卷',color:'#fc6524'},
 {name:'锯齿钢卷',cost:180,mass:185,note:'撞击减速减少 52%，得分 +20%',color:'#f1a225'},
 {name:'钨钢卷',cost:290,mass:330,note:'重达 330 吨，碰撞损耗再降 28%',color:'#456178'},
 {name:'黑洞钢卷',cost:480,mass:310,note:'周围车辆与补给自动靠近',color:'#9b59ff'},
 {name:'吴家村限定厕纸',cost:890,mass:10000,note:'一万吨巨卷，自带无限缠绕',color:'#fffbea'}
];
const pointPrice=50000;
function scoreCredit(score){const total=save.credit+score;return {gain:Math.floor(total/pointPrice),credit:total%pointPrice}}
let save={credit:0,money:0,owned:[0],equip:0,records:[],talent:0,talents:{}},persistent=true;
try{
 let q=JSON.parse(localStorage.getItem('wujia_coil_v2'));
 if(q&&Array.isArray(q.owned)&&Array.isArray(q.records)&&Number.isFinite(q.money)&&rolls[q.equip])save={...save,...q,credit:Number.isSafeInteger(q.credit)&&q.credit>=0&&q.credit<pointPrice?q.credit:0,talent:Number.isSafeInteger(q.talent)&&q.talent>=0?q.talent:0,talents:q.talents&&typeof q.talents==='object'&&!Array.isArray(q.talents)?q.talents:{}}
}catch{persistent=false}
function writeSave(){
 try{localStorage.setItem('wujia_coil_v2',JSON.stringify(save))}catch{persistent=false}
 showBank()
}
function showBank(){
 for(const [id,v] of [['money',save.money],['talentCount',save.talent]]){
  $(id).textContent=v>=10000?Math.floor(v/10000)+'万':v;
  $(id).title=String(v)
 }
 $('talentBtn').setAttribute('aria-label','打开天赋树，可用天赋点 '+save.talent);
 $('talentBtn').classList.toggle('available',Object.values(talentById).some(canBuyTalent))
}
let dialog='';
function panel(type,title,html,lock=false){
 window.mobileUI?.reset();
 closeTree();dialog=type;$('panel').dataset.name=type;$('panelTitle').textContent=title;
 $('panelBody').innerHTML=html;$('panelBody').scrollTop=0;
 $('closePanel').hidden=lock;$('panel').hidden=false;document.body.classList.add('hasPanel');
 window.mobileUI?.align()
}
function dismiss(){
 window.mobileUI?.reset();
 dialog='';$('panel').hidden=true;document.body.classList.remove('hasPanel');closeTree()
}
function exitPanel(){
 if(dialog==='perk'||dialog==='revive')return;
 if(dialog==='benefits'){window.coilToy.closeBenefits();return}
 dismiss()
}
$('closePanel').onclick=exitPanel;
$('panel').addEventListener('click',e=>{if(e.target===$('panel'))exitPanel()});
const perks={
 wrap:['无限缠绕','卷入残骸，额外增重。越重撞得越宽，掉速和碰撞损耗越少。','M18 17a8 8 0 1 1 1-10M18 3v5h-5M15 12a3 3 0 1 1-3-3',3],
 fire:['烈焰钢卷','点燃撞击目标，火焰殃及附近车辆。升级扩大范围。','M14 2q2 5-3 9Q7 9 8 6c-9 8-2 16 4 16S25 13 14 2zM12 15q-4 4 0 6 4-2 0-6',3],
 rocket:['火箭推进','常速增加约 6 km/h，蓄力更快，冲击延长 0.32 秒。','M5 14Q9 2 21 3q0 11-11 16zm0 0H2l3-6 5-1m0 12v3l6-4v-4M6 18l-3 3M15 9h.1',3],
 magnet:['超级磁铁','吸引前方车辆，扩大补给拾取范围。','M4 3v11a8 8 0 0 0 16 0V3h-5v11a3 3 0 0 1-6 0V3zM4 8h5m6 0h5',3],
 armor:['钢铁之躯','每层减少 30% 碰撞损耗。','M12 2 3 6v6q1 7 9 10 8-3 9-10V6zM8 12l3 3 5-6',4],
 bullseye:['靶心猎手','正中车辆或列车弱点时，每层额外获得 25% 得分。',talentById.impact2.path,3],
 plow:['势如破竹','撞击造成的减速每层降低 25%。',talentById.charge5.path,3],
 arc:['雷霆一击','电弧击碎前方另一辆车，连锁击破不扣耐久。','M14 2 4 14h6l-1 8 11-13h-7z',3],
 blast:['二次爆破','撞毁后延时爆炸，摧毁附近车辆。每层加大爆炸范围。','M9 3l4 5 7-4-2 7 4 5-7 1-4 5-2-6-7-1 5-5z',3],
 split:['钢卷分裂','左右各增加一个小钢卷，三卷同时碾压，共享耐久。','M4 9a3 3 0 1 0 0 .1M10 14a4 4 0 1 0 0 .1M17 6a2 2 0 1 0 0 .1',1],
 gamble:['赌狗强化','一半机会重量翻倍，一半机会重量减半，最低 30 吨。','M4 3h16l1 18H3zM8 8h.1m8 0h.1M12 12h.1M8 16h.1m8 0h.1',Infinity],
 repair:['紧急修复','立刻恢复 15% 耐久，最高恢复至 100%。','M9 3h6v6h6v6h-6v6H9v-6H3V9h6Z',Infinity],
 forge:['重锻增压','增重 60 吨，降低撞击损耗和掉速。另得 12 废铁。','M3 9h18l-2 10H5zM8 9V6a4 4 0 0 1 8 0v3',Infinity]
};
function offerPerks(){
 const a=tour;
 switchMode('pick');audioFX.hum();ping(620);
 let options=[],keys=Object.keys(perks).filter(k=>(a.skills[k]||0)<perks[k][3]);
 if(keys.length>3)keys=keys.filter(k=>k!=='repair');
 const take=k=>{if(keys.includes(k)){options.push(k);keys.splice(keys.indexOf(k),1)}};
 if(a.level===0){take('wrap');take('armor');take(['arc','blast','split'][Math.floor(a.random()*3)])}
 if(a.level===1)take('armor');
 while(options.length<3&&keys.length)take(keys[Math.floor(a.random()*keys.length)]);
 a.options=options;
 showPerks()
}
function showPerks(){
 const a=tour,options=a.options;
 panel('perk','选择强化',`<div class="minor">${Math.floor(run.s)} 米　·　${a.mass} 吨　·　耐久 ${Math.ceil(a.hp)}%</div><div class="picks">${options.map((key,i)=>{
   const [name,note,path]=perks[key];return `<button class="pick" data-pk="${key}"><svg viewBox="0 0 24 24"><path d="${path}"/></svg><strong>${name}</strong><span>${key==='gamble'&&a.mods.arsenal6&&!a.firstGamble?'首赌必胜已生效，这次选择必定让重量翻倍。':note}</span><em>${perks[key][3]===Infinity?'即时':('Lv.'+((a.skills[key]||0)+1))}</em></button>`
  }).join('')}</div>`,true);
 document.querySelectorAll('.pick').forEach(el=>el.onclick=()=>choosePerk(el.dataset.pk));
 if(window.coilToy)window.coilToy.stylePicks()
}
function choosePerk(key){
 if(mode!=='pick'||dialog!=='perk'||!tour.options.includes(key))return;
 if(document.body.dataset.toyBvid&&!window.coilToy?.active){window.coilToy?.ask(key);return}
 let a=tour,label=perks[key][0];
 if(key==='repair')a.hp=min(100,a.hp+15);
 else if(key==='forge'){setMass(a,a.mass+60);a.extraIron+=12}
 else if(key==='gamble'){let k=(a.mods.arsenal6&&!a.firstGamble)||a.random()<.5?2:.5;a.firstGamble=true;setMass(a,a.mass*k);label=k===2?'重量翻倍！':'重量减半'}
 else a.skills[key]=(a.skills[key]||0)+1;
 a.level++;dismiss();setCombo(label);switchMode('run');audioFX.resume();ping(750);last=performance.now()
}
function workshop(pageIndex=0){
 panel('garage','钢卷车库',`<div class="minor">可用废铁 <b>${save.money}</b>　·　无尽挑战和沙盒可用</div>
 <div class="massTip">无尽中越重，碾压越宽，撞车掉速和损耗越少。<br>从 131 吨加到 262 吨，普通碰撞损耗降低约 23%，掉速减半。吨位不会补充耐久。</div>
 <div class="stock">${rolls.map((c,i)=>{
  let held=save.owned.includes(i),equipped=i===save.equip;return `<button data-id="${i}" style="--metal:${c.color}" class="item ${equipped?'chosen':''}" ${equipped||(!held&&c.cost>save.money)?'disabled':''}><i></i><span><strong>${c.name}</strong><small>${c.note}</small></span><b>${equipped?'使用中':held?'装备':c.cost+' 废铁'}</b></button>`
 }).join('')}</div><div class="footnote">${persistent?'无尽挑战结束时结算废铁。点击价格解锁并装备。':'浏览器未启用本地存储，进度只保留到本次关闭。'}</div>`);
 document.querySelectorAll('.item').forEach(b=>b.onclick=()=>{
  const i=+b.dataset.id;
  if(!save.owned.includes(i)){if(save.money<rolls[i].cost)return;save.money-=rolls[i].cost;save.owned.push(i)}
  save.equip=i;writeSave();workshop(+$('stockPages').dataset.start);draw()
 });
 document.querySelector('.stock').insertAdjacentHTML('afterend','<div id="stockPages"></div>');
 mobileUI.pages(document.querySelector('.stock'),$('stockPages'),Number(pageIndex)||0)
}
function stats(sort='distance'){
 const fields={distance:['最远距离','米'],value:['破坏得分','分'],peak:['最大重量','吨']};
 const rec=save.records.slice().sort((a,b)=>b[sort]-a[sort]).slice(0,10);
 panel('records','本机纪录',`<div class="tabs">${Object.keys(fields).map(k=>`<button data-sort="${k}" class="${sort===k?'sel':''}">${fields[k][0]}</button>`).join('')}</div>`+
 (rec.length?rec.map((v,i)=>`<div class="entry"><b>${i+1}</b><span>${rolls[Number(v.skin)]?.name||'普通钢卷'} · ${+v.hits} 击破</span><strong>${Number(v[sort]).toLocaleString()} ${fields[sort][1]}</strong></div>`).join(''):'<p class="empty">完成一局无尽挑战，留下第一条纪录。</p>')+'<div class="footnote">仅记录本设备上的无尽挑战成绩</div>');
 document.querySelectorAll('[data-sort]').forEach(b=>b.onclick=()=>stats(b.dataset.sort));
 const entries=[...document.querySelectorAll('.entry')];
 if(entries.length){
  entries[0].insertAdjacentHTML('beforebegin','<div id="localList"></div><div id="localPages"></div>');
  $('localList').append(...entries);mobileUI.pages($('localList'),$('localPages'))
 }
 if(window.coilToy){
  const foot=$('panelBody').querySelector('.footnote');
  foot.innerHTML='<button class="toRank">‹ 返回总分榜</button>';foot.firstChild.onclick=()=>window.coilToy.leaderboard()
 }
}
function tourResults(){
 const r=run,a=tour;
 if(a.paid)return;
 a.paid=true;
 const lab=a.type==='lab',distance=Math.floor(r.s);
 if(!lab){
  const reward=Math.max(1,Math.floor((Math.floor(a.iron*.21+distance/118)+a.extraIron)*(1+a.mods.salvage7/100)));
  const previous=save.credit,{gain:talentGain,credit}=scoreCredit(a.value);
  a.payment={score:a.value,previous,credit,gain:talentGain};save.credit=credit;
  save.talent+=talentGain;
  save.money+=reward;
  save.records.push({distance,value:a.value,peak:a.peak,skin:a.skin,hits:r.hit,points:talentGain});
  const keep=new Set();
  for(let key of ['distance','value','peak'])save.records.slice().sort((a,b)=>b[key]-a[key]).slice(0,10).forEach(r=>keep.add(r));
  save.records=[...keep];writeSave();
  $('ending').textContent=distance.toLocaleString()+' 米';
  $('finalScore').innerHTML=`击破 ${r.hit} 辆 · 峰值 ${a.peak} 吨 · 废铁 +${reward}<br><span class="scoreSum">本局 ${a.value.toLocaleString()} 分 ＋ 结余 ${previous.toLocaleString()} 分</span><br><strong class="tpEarn">天赋点 +${talentGain}</strong><small class="tpCarry">每 5 万分换 1 点 · 余 ${credit.toLocaleString()} 分带入下局</small>`
  $('resultTree').hidden=false;
  window.coilToy?.settle(a)
 }else{
  $('ending').textContent='实验完成';
  $('finalScore').innerHTML=`击破 ${r.hit} / ${a.plan.length}　·　${a.value.toLocaleString()} 分<br>${a.mass} 吨　·　峰值 ${Math.round(r.top*3.6)} km/h`
 }
}
const labState={weight:131,scale:1,speed:120,brush:1,page:0,items:Array(100).fill(null)};
function labPlan(){
 return labState.items.flatMap((v,i)=>v?[{...v,s:37+8.35*i}]:[])
}
function preset(key){
 const a=labState;a.page=0;
 a.items=Array.from({length:100},(_,i)=>{
  if(key==='cars')return {id:i%11,x:0};
  if(key==='empty'||i>11)return null;
  return {id:[1,12,3,13,17,14,11,23,12,16,22,15][i],x:[0,-1.08,1,0,-1.22,.7,1.88,0,-.85,0,.67,0][i]}
 })
}
preset('mix');
const palette=[1,3,9,18,19,11,12,13,14,15,16,17,20,21,22,23,24,25];
function labEditor(){
 const a=labState;
 panel('lab','沙盒实验',`<div class="labGrid">
 <div class="labLeft">
  <div class="ranges">${[['weight','重量',30,10000,1,'吨'],['scale','尺寸',.6,2.5,.1,'倍'],['speed','初速',40,280,5,'km/h']].map(([k,n,min,max,step,unit])=>`<label>${n}<input aria-label="${n}" type="range" min="${min}" max="${max}" step="${step}" value="${a[k]}" data-param="${k}"><b>${a[k]} ${unit}</b></label>`).join('')}</div>
  <div class="tabs"><button data-set="mix">混合阵</button><button data-set="cars">百车阵</button><button data-set="empty">清空</button></div>
  <div class="brush"><label for="kind">目标</label><select id="kind">${palette.map(id=>`<option value="${id}" ${a.brush===id?'selected':''}>${targetTypes[id][0]}</option>`).join('')}</select><button id="erase">擦除</button></div>
  <div class="footnote">点格子放置，拖动调位置。<br>越重掉速越少、得分越高，尺寸单独调。</div>
 </div>
 <div class="labMap">
  <div class="page"><button id="prev" aria-label="前十排">‹</button><b id="rows"></b><button id="next" aria-label="后十排">›</button></div>
  <div id="layout"></div>
 </div></div><div class="labGo"><strong id="count"></strong><button class="go" id="launch">释放钢卷 »</button></div>`);
 let labels=['吨','倍','km/h'];
 document.querySelectorAll('[data-param]').forEach((el,i)=>el.oninput=()=>{a[el.dataset.param]=+el.value;el.nextElementSibling.textContent=el.value+' '+labels[i]});
 function map(){
  const nRows=mobileUI.labRows();
  if(a.rows&&a.rows!==nRows)a.page=Math.floor(a.page*a.rows/nRows);
  a.rows=nRows;
  $('rows').textContent='第 '+(a.page*nRows+1)+'–'+(a.page*nRows+nRows)+' 排';
  $('prev').disabled=!a.page;$('next').disabled=a.page>=100/nRows-1;
  $('prev').setAttribute('aria-label','前一页');$('next').setAttribute('aria-label','后一页');
  const list=$('layout');list.innerHTML='';
  for(let i=a.page*nRows+nRows-1;i>=a.page*nRows;i--){
   const line=document.createElement('div'),v=a.items[i];
   line.className='row';line.dataset.row=i;
   line.innerHTML='<small>'+(i+1)+'</small>'+(v?`<i style="left:${50+v.x*6.2}%;--tone:#${color(models[v.id].body).getHexString()}">${targetTypes[v.id][0]}</i>`:'');
   list.appendChild(line)
  }
  let n=labPlan().length;$('count').textContent=n+' / 100 个目标';$('launch').disabled=!n
 }
 let erase=false,edit=null;
 $('kind').onchange=e=>{a.brush=+e.target.value;erase=false;$('erase').classList.remove('sel')};
 $('erase').onclick=()=>{erase=!erase;$('erase').classList.toggle('sel',erase)};
 $('prev').onclick=()=>{a.page=max(0,a.page-1);map()};$('next').onclick=()=>{a.page=min(100/a.rows-1,a.page+1);map()};
 document.querySelectorAll('[data-set]').forEach(el=>el.onclick=()=>{preset(el.dataset.set);map()});
 function put(e){
  const box=$('layout').getBoundingClientRect(),x=clamp(((e.clientX-box.x)/box.width-.5)*16,-5.38,5.38);
  let i=edit.i;a.items[i]=erase?null:{id:edit.brush,x:clamp(x,-max(.82,7.7-models[edit.brush].L/2),max(.82,7.7-models[edit.brush].L/2))};map()
 }
 $('layout').onpointerdown=e=>{
  if(edit||e.button!==0)return;
  let line=e.target.closest('.row');if(!line)return;
  let i=+line.dataset.row;edit={pointer:e.pointerId,i,brush:e.target.tagName==='I'?a.items[i].id:a.brush};
  $('layout').setPointerCapture(e.pointerId);put(e)
 };
 $('layout').onpointermove=e=>{if(edit&&e.pointerId===edit.pointer)put(e)};
 $('layout').onlostpointercapture=$('layout').onpointerup=$('layout').onpointercancel=e=>{if(edit?.pointer===e.pointerId)edit=null};
 $('launch').onclick=()=>launch('lab');map();
 mobileUI.onLayout(()=>{edit=null;map()})
}
 $('labBtn').onclick=labEditor;$('endlessBtn').onclick=()=>launch('endless');$('talentBtn').onclick=talentTree;
$('garageBtn').onclick=workshop;$('recordsBtn').onclick=()=>stats();
$('reedit').onclick=()=>{home();labEditor()};
$('resultTree').onclick=talentTree;


