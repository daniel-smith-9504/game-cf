'use strict';
const catalog=forms.map((_,i)=>i).concat(keysOf(skills));
const skillNames=['剑气穿阵','近身横扫','蓄力齐射','双程回旋','琴音连锁','伤害提升','冰寒减速','持续回血','加快出招','增血减伤','暴击提升','飞剑追敌','飞针散射','掌风震退','连锁落雷','步步生莲','月轮护体'];
function iconTile(classes,cell,columns){
 const x=(cell%columns)*100/(columns-1),y=floor(cell/columns)*50;
 return '<i aria-hidden="true" class="'+classes+'" style="background-position:'+x+'% '+y+'%"></i>'
}
function art(id){
 const i=catalog.indexOf(id);
 if(i<5)return iconTile(i===4?'skill arms2':'skill arms1',[0,1,3,4,4][i],3);
 return iconTile('skill arts',i-5,4)
}
function info(id){return '<button class="info" data-do="info'+catalog.indexOf(id)+'" aria-label="查看'+skillInfo(id)[0]+'详情">!</button>'}
function levelOf(id){
 return !g?0:typeof id==='number'?(g.weapon===id?g.rank:0):g.learn[id]||0
}
function short(id){return skillNames[catalog.indexOf(id)]}
function metric(id,n){
 if(typeof id==='number'){
  const d=Math.ceil(basePower(id,n));
  return ['每三击分出三道剑气','近身环斩','齐射 '+arrowCount(n)+' 支','折返 '+fanCount(n)+' 扇','连奏至多 '+(n+3)+' 人'][id]+' · '+Number(attackReach(id,n).toFixed(2))+' 丈 · 威力 '+d;
 }
 const values={
  sun:'伤害 +'+internal.赤阳诀每层增伤百分比*n+'%',
  moon:'减速 '+(42+6.5*n)+'%　伤害 +'+internal.寒潭经每层增伤百分比*n+'%',
  flow:'每秒恢复 '+n*internal.归元心经每层每秒回血+' 气血',
  swift:'出招速度 +'+internal.听风引每层攻速百分比*n+'%',
  body:'气血上限 +'+n*internal.金刚经每层气血+'　减伤 '+internal.金刚经每层减伤百分比*n+'%',
  luck:'暴击率 +'+internal.观澜心法每层暴击率百分比*n+'%'
 };
 if(!outer[id])return values[id];
 const labels={fly:(1+n)+' 柄',fan:(6+4*n)+' 枚',palm:'半径 '+(3+n)+' 丈',bolt:'至多 '+(2+2*n)+' 人',lotus:'移速 +'+outer.lotus.每层移速百分比*n+'%',ring:(n+1)+' 轮'};
 return labels[id]+' · '+outer[id].间隔秒+' 秒 · '+(id==='lotus'?'每跳':'单次')+'威力 '+outerPower(id,n)
}
let detailOrigin='';
function detail(id){
 if(mode==='play'){render(g,false);detailOrigin='play'}else detailOrigin=mode;
 let [name,type,kind,desc,op]=skillInfo(id),main=typeof id==='number',r=levelOf(id),limit=main?9:4;
 let n=main&&g&&!r?g.rank:min(limit,r+1);
 let line=r?'<p>当前 '+levels[r]+'层　'+metric(id,r)+'</p>':'';
 if(r<limit)line+='<p><b>'+(r?'下层':main&&g?'换修':'初习')+' '+levels[n]+'层　'+metric(id,n)+'</b></p>';
 let hint=main?'主修只能保留一门，换修继承层数':op?'与「'+skills[op][0]+'」相冲，不能共修':'可与其他'+type+'兼修，最多三门';
 if(main&&forms[id][3]===1)hint='贴身 3.1 丈内斩首领或精英 +18% · 踏浪护体 '+dashStats.刀法护体秒+' 秒';
 if(main)hint='<div class="artTip"><b>'+signatures[id][0]+'</b>　'+signatures[id][1]+'<br>破一关且主修五层 · 每 '+signatures[id][2]+' 秒</div>'+hint;
 let pair=pairing(id);
 const special=techniques.find(t=>t.pair===id);
 if(special)hint+='<br>奇招 · '+special.name+'　'+special.bond;
 if(pair){
  let other=pair[0]===id?pair[1]:pair[0],active=g&&synergy(g,id);
  hint='<div class="bond">'+art(other)+'<span>'+(active?'已激活':'搭配 '+skills[other][0])+' · <b>'+pair[2]+'</b><br>'+pair[3]+'</span></div>'+hint
 }
 menu('detail',name,'<div class="detailArt">'+art(id)+'</div><h2>'+desc+'</h2><div class="slot">'+line+'</div><p>'+hint+'</p>'+actions(btn('closeInfo','返回',true)),type+' · '+kind,'closeInfo');
}
function closeInfo(){
 if(detailOrigin==='choose')choose();
 else if(detailOrigin==='book')book();
 else if(detailOrigin==='pause')pauseFromBook();
 else if(detailOrigin==='gear')showGear(false);
 else switchTo('play')
}
function badge(id){return '<button class="badge '+(typeof id==='number'&&hasSignature(g)?'master':'')+'" data-do="info'+catalog.indexOf(id)+'" aria-label="'+skillInfo(id)[0]+'详情">'+art(id)+'<small>'+levelOf(id)+'</small></button>'}
function rack(kind){
 let list=kind==='主修'?[g.weapon]:keysOf(g.learn).filter(id=>skills[id][1]===kind);
 return '<div class="rack"><b>'+kind+'</b>'+list.map(id=>'<div>'+art(id)+'<span>'+skillInfo(id)[0]+'<small>'+levels[levelOf(id)]+'层</small></span>'+info(id)+'</div>').join('')+(!list.length?'<small>尚未习得</small>':'')+'</div>'
}
let currentRack='';
function updateRack(){
 if(g.drawnRack===g.rackVersion&&g.drawnMaster===hasSignature(g))return;
 g.drawnMaster=hasSignature(g);
 g.drawnRack=g.rackVersion;
 let list=[g.weapon].concat(keysOf(g.learn)),code=list.map(id=>id+'-'+levelOf(id)).join('/')+'-'+g.drawnMaster;
 if(code!==currentRack){currentRack=code;$('weapon').innerHTML=list.map(badge).join('')}
}

// The painted atlas is shared by the action bar, rewards, details and loadout.
// Display order is six techniques, four seals, dash and finisher.
const scrolls=techniques.concat(seals);
const insigniaCells=[0,1,2,3,4,5,8,9,10,11,6,7];
function insignia(n){
 return iconTile('insignia',insigniaCells[n],4)
}
let focusArt=-1,artReturn='';
function artSlot(i){
 const a=g.arts,k=a.hands[i],sig=a.seals[i];
 return '<button class="inlay" data-do="inscribe'+i+'">'+insignia(k)+'<span><b>'+['E','R'][i]+' · '+techniques[k].name+'</b><small>'+(sig<0?'未附印':'附印 · '+seals[sig].name)+'</small></span></button>'
}
function artNote(n){
 const d=scrolls[n];
 return '<div class="scriptNote">'+insignia(n)+'<div><h2>'+d.name+'　<small>'+(d.cd?d.tag+' · '+d.cd+' 秒':'招印 · 随位保留')+'</small></h2><p>'+d.desc+'</p>'+(d.cd?'<p><b>连招</b>　'+d.chain+'</p><p><b>'+(g.learn[d.pair]?'已联动':'搭配')+' · '+skills[d.pair][0]+'</b>　'+d.bond+'</p>':'<p>同一招印只能用在一处。换下的招印本局保留。</p>')+'</div></div>'
}
function studyAfterChoice(){
 if(!g.route||g.route.training||g.arts.studied>=g.lv||!insightLevels.includes(g.lv)){
  switchTo('play');return
 }
 g.arts.studied=g.lv;
 if(insightOptions(g).length)openInsight();
 else switchTo('play')
}
function openInsight(){
 const a=g.arts;
 const cards=a.options.map((k,i)=>{
  const d=scrolls[k];
  return '<div class="option"><button class="card artCard" style="--a:'+d.color+'" data-do="readArt'+i+'"><small>'+(d.cd?'主动 · '+d.tag+'　'+d.cd+' 秒':'招印 · 改造一招')+'</small>'+insignia(k)+'<h2>'+d.name+'</h2><p>'+d.brief+'</p><em>'+(d.cd?(g.learn[d.pair]?'已搭配 ':'联动 ')+skills[d.pair][0]:'附于 E 或 R')+'</em></button><button class="info" aria-label="查看'+d.name+'详情" data-do="readArt'+i+'">!</button></div>'
 }).join('');
 menu('insight','参悟奇招','<p class="sub">额外择一　·　换下的招式可在暂停时重新装配</p><div class="row">'+cards+'</div><div class="artFoot"><span>当前</span>'+[0,1].map(i=>insignia(a.hands[i])+techniques[a.hands[i]].name).join('')+btn('noArt','本次略过')+'</div>','第 '+g.lv+' 境　·　机缘','');
 panel.className='manualArts'
}
function artPick(n){
 focusArt=n;artReturn=mode;
 const isMove=n<techniques.length;
 menu('artPick',isMove?'换入奇招':'附上招印',artNote(n)+'<p class="sub">选择装配位置　·　'+(isMove?'该位招印保留':'该位招式保留')+'</p><div class="handPair">'+artSlot(0)+artSlot(1)+'</div>'+actions(btn('artBack','返回重选')),'','artBack');
 panel.className='manualArts'
}
function artLibrary(n=g.arts.hands[0]){
 const a=g.arts;focusArt=n;
 const icons=scrolls.map((d,k)=>{
  const has=a.known.includes(k),i=k<techniques.length?a.hands.indexOf(k):a.seals.indexOf(k-techniques.length);
  return '<button data-do="inspectArt'+k+'" class="'+(n===k?'chosen ':'')+(has?'':'dim')+'">'+insignia(k)+'<span>'+d.name+'</span>'+(i>=0?'<b>'+['E','R'][i]+'</b>':'')+'</button>'
 }).join('');
 menu('artBook','奇招与招印','<p class="sub">'+techStats.连招窗口秒+' 秒内接另一招，触发后招的连招效果</p><div class="inscriptionGrid">'+icons+'</div>'+artNote(n)+actions(btn('artDone','返回暂停'),a.known.includes(n)?btn('equipArt','调整位置',true):'<span class="artLocked">破境时有机会参悟</span>'),'','artDone');
 panel.className='manualArts'
}
function artAction(key,i){
 if(key==='artBook'&&mode==='pause')artLibrary();
 else if(key==='artDone'&&mode==='artBook')pauseFromBook();
 else if(mode==='insight'&&key==='noArt'){g.arts.options=null;switchTo('play')}
 else if(mode==='insight'&&key.startsWith('readArt'))artPick(g.arts.options[i]);
 else if(mode==='artBook'&&key.startsWith('inspectArt'))artLibrary(i);
 else if(mode==='artBook'&&key==='equipArt')artPick(focusArt);
 else if(mode==='artPick'){
  const draft=artReturn==='insight';
  if(key==='artBack'){if(draft)openInsight();else artLibrary(focusArt)}
  else if(key.startsWith('inscribe')&&putArt(g,focusArt,i,draft)){
   if(!draft){artLibrary(focusArt);return}
   switchTo('play');hud();sound('up');toast(['E','R'][i]+' · '+scrolls[focusArt].name+'　已装配')
  }
 }
}
function artHud(o,plain){
 const a=o.arts;
 for(let i=0;i<2;i++){
  const b=$(i?'artR':'artE'),n=a.hands[i],d=techniques[n],sig=a.seals[i],cd=artWait(o,i);
  const ready=!cd&&chained(o,i),bonus=!!o.learn[d.pair];
  if(b.moveId!==n||b.markId!==sig||b.touchMode!==plain||b.linked!==ready||b.bonded!==bonus){
   b.moveId=n;b.markId=sig;b.touchMode=plain;b.linked=ready;b.bonded=bonus;
   b.innerHTML=insignia(n)+'<strong></strong>'+(sig>=0?'<small>'+insignia(techniques.length+sig)+'</small>':'');
   b.dataset.key=(plain?'':(i?'R':'E')+' · ')+d.name;
   b.title=d.name+' · '+d.brief+'　'+d.cd+' 秒'+(bonus?'　'+skills[d.pair][0]+'联动':'')+(sig>=0?'　'+seals[sig].name:'');
   b.setAttribute('aria-label',b.title);
   b.classList.toggle('linked',ready);b.classList.toggle('bonded',bonus);b.remain=-1
  }
  const tick=Math.ceil(cd*10);
  if(tick!==b.remain){
   b.remain=tick;b.classList.toggle('cool',tick>0);
   b.querySelector('strong').textContent=tick?(tick/10).toFixed(1):'';
   b.style.setProperty('--fill',100*(1-min(1,cd/max(.1,a.span[i]||d.cd)))+'%')
  }
 }
 const ribbon=$('linkRibbon'),other=1-a.lead,show=a.lead>=0&&o.t<a.limit&&!artWait(o,other);
 ribbon.hidden=!show;
 if(show){
  const value=Math.ceil((a.limit-o.t)*10);
  if(value!==ribbon.tick||ribbon.target!==a.hands[other]||ribbon.slot!==other){
   ribbon.tick=value;ribbon.target=a.hands[other];ribbon.slot=other;
   put('linkRibbon','接 '+(plain?'':other?'R · ':'E · ')+techniques[ribbon.target].name+'　'+(value/10).toFixed(1)+'s')
  }
 }
}
