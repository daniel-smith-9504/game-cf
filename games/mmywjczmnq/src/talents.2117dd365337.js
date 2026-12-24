'use strict';
// The first five IDs in each family retain their original prices, levels and save keys.
// Coordinates and prerequisites come from the same tree.
const talentBranches={
 impact:['碾压强度','#ffb630',[
  ['破坏加成','所有撞击得分',6,'%','M14 2 4 14h7l-1 8 10-12h-7Z'],
  ['精准撞击','正中目标时得分',10,'%','M12 2v5m0 10v5M2 12h5m10 0h5M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M12 11v2'],
  ['连环爆破','连锁击破得分',12,'%','M5 4l5 4 4-6 1 7 7-1-5 5 5 5-8-1-3 5-2-6-7-1 5-4Z'],
  ['锁定靶心','弱点判定向两侧各扩大',.14,' 米','M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0'],
  ['重型猎手','撞击重卡、油罐车等重型目标时得分',15,'%','M3 9h12v9H3zM15 12h4l3 4v2h-7M7 18v2m11-2v2M6 4h7'],
  ['乘胜追击','每次连撞额外增加得分倍率',1.2,'%','M3 18l7-7 4 4 7-9M14 6h7v7'],
  ['极限连击','连撞得分倍率上限',.35,' 倍','M3 16 12 8l9 8M3 10l9-8 9 8M3 22l9-8 9 8']
 ]],
 road:['拓宽道路','#56e5c1',[
  ['拓宽道路','加宽路面，首级就有双车并排。总宽度增加 35% 后可排三辆。',10,'%','M9 4 6 20M15 4l3 16M12 4v3m0 4v2m0 4v3M4 9l-2 3 2 3m16-6 2 3-2 3'],
  ['外侧加宽','加宽路面，更多位置能并排停下两辆车。',6,'%','M3 12h18M7 8l-4 4 4 4m10-8 4 4-4 4M3 3v3m0 12v3M21 3v3m0 12v3'],
  ['灵敏转向','横移速度上限与加速度',8,'%','M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M3 11h18M12 21v-8m-8-1 6 3m10-3-6 3'],
  ['双肩延伸','继续拓宽路面。总宽度增加 35% 后可并排停三辆车。',9,'%','M3 5h18M3 19h18M10 8l-4 4 4 4m4-8 4 4-4 4'],
  ['高速匝道','继续拓宽路面。总宽度增加 35% 后可并排停三辆车。',5,'%','M4 21V11Q4 4 11 4h9M10 21v-9q0-2 3-2h7M17 1l4 3-4 3'],
  ['空中转向','腾空时转向响应',12,'%','M2 9h6l4-6 4 6h6l-3 5h-5v6h-4v-6H5Z'],
  ['稳固轴心','被撞时的偏转幅度',-20,'%','M5 5v14m14-14v14M2 8v8m20-8v8M5 12h4m6 0h4m-4 0a3 3 0 1 1-6 0 3 3 0 1 1 6 0']
 ]],
 traffic:['车流密度','#53caff',[
  ['车流密度','每公里额外轿车',4,' 辆','M3 17v-5l3-7h12l3 7v5H3Zm0-6h18M6 14h1m10 0h1M5 17v3m14-3v3'],
  ['加开车道','每公里额外跑车',3,' 辆','M2 11h20M2 17h12m5-3v6m-3-3h6M2 5h20'],
  ['车队召集','每公里额外旅行车',2,' 辆','M4 9h16l2 5v5H2v-5Zm0 5h16M6 5h12M6 17h1m10 0h1'],
  ['早高峰','每公里额外轿车',3,' 辆','M3 17h18M6 14a6 6 0 0 1 12 0M12 3v2M3 6l2 2m16-2-2 2M6 21h12'],
  ['紧密编队','每公里额外拉力车',1,' 辆','M9 3h6v7H9zM3 14h6v7H3zm12 0h6v7h-6Z'],
  ['越野车队','每公里额外越野车',2,' 辆','M2 16v-5l3-5h11l3 5 3 1v4H2ZM4 11h15m-8 0V6M5 16v3h3v-3m8 0v3h3v-3'],
  ['重载运输','每公里额外重卡',1,' 辆','M2 5h13v11H2zM15 9h4l3 4v3h-7M5 16v3h3v-3m9 0v3h3v-3M5 8h7m-7 4h7']
 ]],
 armor:['耐久结构','#a4a4ff',[
  ['钢板加固','直接碰撞损耗',-6,'%','M12 2 3 6v6q1 7 9 10 8-3 9-10V6Z M8 12l3 3 5-6'],
  ['耐磨涂层','行驶磨损',-6,'%','M2 7l10-5 10 5-10 5ZM2 12l10 5 10-5M2 17l10 5 10-5'],
  ['防撞横梁','重型目标碰撞损耗',-8,'%','M3 4h18v4H3Zm0 12h18v4H3ZM9 8v8m6-8v8'],
  ['背水一战','耐久低于 30% 时碰撞损耗',-10,'%','M12 2 3 6v6q1 7 9 10 8-3 9-10V6ZM12 7v6m0 3v.3'],
  ['隔热钢带','时速超过 150 公里时行驶磨损',-10,'%','M14 3q2 6-4 9l-2-6Q-2 18 12 22q12-1 7-14l-2 4ZM12 15l-2 4 2 2 2-2Z'],
  ['破轨装甲','列车关底碰撞损耗',-12,'%','M5 17V5q0-2 2-2h10q2 0 2 2v12ZM5 10h14M8 14h1m6 0h1M8 17l-4 5m12-5 4 5M7 20h10'],
  ['正面防护','命中弱点时碰撞损耗',-8,'%','M12 2 3 6v6q1 7 9 10 8-3 9-10V6ZM12 2v20M3 10h18']
 ]],
 charge:['冲击蓄能','#ff8a62',[
  ['快速蓄力','蓄力速度',10,'%','M4 19a10 10 0 1 1 16 0ZM12 14l5-6M5 11l2 1m3-6 1 2'],
  ['持续加力','冲击持续时间',.12,' 秒','M12 6a8 8 0 1 1-8 8 8 8 0 0 1 8-8ZM9 2h6M12 6V2m0 8v5l3 1M18 7l2-2'],
  ['冷却提速','冲击结束后的冷却时间',-.09,' 秒','M3 12a9 9 0 1 1 3 7M3 4v8h7m2-5v6l4 2'],
  ['爆发推进','松手瞬间额外提速',7.2,' km/h','M6 13Q10 3 21 3q0 11-10 15ZM6 13H2l4-6 5 1m0 10v4l6-4-1-6M6 18l-3 3M15 9h.2'],
  ['冲刺猛击','冲击期间撞车得分',12,'%','M3 4l8 8-8 8m9-16 8 8-8 8'],
  ['轻触点火','释放冲击所需的最低蓄力',-3,' 个百分点','M3 6h18v14H3ZM7 3h10M7 10v6m5-6v6M17 10v6'],
  ['冲击护甲','冲击期间碰撞损耗',-8,'%','M12 2 3 6v6q1 7 9 10 8-3 9-10V6ZM13 6l-5 7h5l-1 4 4-6h-4Z']
 ]],
 salvage:['废铁工艺','#f8d864',[
  ['废铁分拣','每个金色补给的废铁',1,' 块','M4 5h7l2 4h6l3 8h-9L12 13H2ZM4 17h7l2 4H2Z'],
  ['磁力拾取','金色补给拾取半径',.4,' 米','M3 4v10a9 9 0 0 0 18 0V4h-6v10a3 3 0 0 1-6 0V4ZM3 9h6m6 0h6'],
  ['重铸钢芯','每次击破额外增重',1,' 吨','M12 3 3 8v9l9 5 9-5V8ZM3 8l9 5 9-5m-9 5v9'],
  ['高价回收','每个金色补给的额外得分',300,' 分','M12 2 22 12 12 22 2 12ZM12 8l-4 4 4 4 4-4Z'],
  ['拆解专家','每击破 5 个目标额外获得废铁',1,' 块','M3 3l5 2 1 4 11 9-3 3L7 10 3 8Zm10 5 5-5 3 3-5 5M3 21l5-5'],
  ['紧密缠绕','拥有无限缠绕时每次击破额外增重',2,' 吨','M21 12a9 9 0 1 1-9-9 6 6 0 1 1-6 6 3 3 0 1 1 3 3'],
  ['满载而归','结算时获得的废铁',8,'%','M2 8h20v13H2ZM2 13h20M10 11h4v5h-4ZM6 8V4h12v4']
 ]]
};
const talentNodes=[],talentById={};
const rootPoint={id:'core',x:200,y:228};
for(const [i,[branch,[label,tint,defs]]] of Object.entries(talentBranches).entries()){
 const a=i*PI/3-PI/2;
 defs.forEach(([name,what,amount,unit,path],j)=>{
  const rank=j===0?0:j<3?1:2, r=[86,134,180][rank], theta=a+[0,-15,15,-22.5,-7.5,7.5,22.5][j]*PI/180;
  const id=branch+(j+1),parent=j?talentById[branch+Math.floor((j+1)/2)]:rootPoint;
  const n={id,branch,label,tint,name,what,amount,unit,path,rank,parent,max:j===4?3:2,cost:[2,4,6,8,10,8,10][j],
     x:200+r*cos(theta), y:228+1.09*r*sin(theta),a,theta};
  talentNodes.push(n);talentById[id]=n
 })
}
// An independent socket between road width and traffic. Keep both old trees' IDs intact.
const pullRanks=[null,{range:30,count:2},{range:40,count:3},{range:50,count:5}];
talentNodes.push(talentById.pull1={
 id:'pull1',branch:'pull',name:'聚车磁场',label:'聚车磁场',rank:0,parent:rootPoint,max:3,cost:2,amount:1,
 what:'自动把前方车辆吸成一团。撞中一辆，连带击破整组，只扣一次碰撞耐久。',
 tint:'#e994ff',path:'M2 4h5v9a5 5 0 0 0 10 0V4h5v9a10 10 0 0 1-20 0zM2 8h5m10 0h5M13 2l-3 5h4l-3 5',
 x:327,y:228,a:0,theta:0
});
// Keep paid ranks in the save. The verified extra rank is a view, never a purchase.
const paidLevel=id=>Math.max(0,Math.floor(Number(save.talents[id])||0));
const hasBranchBonus=n=>n?.parent===rootPoint&&window.coilToy?.active===true;
const talentLevel=id=>{
 if(id==='core')return 1;
 const n=talentById[id];
 return n?clamp(paidLevel(id)+(hasBranchBonus(n)?1:0),0,n.max):0
};
const talentCost=n=>n.cost+talentLevel(n.id)*2;
const openTalent=n=>n.parent===rootPoint||talentLevel(n.parent.id)===n.parent.max;
const canBuyTalent=n=>!!n&&openTalent(n)&&talentLevel(n.id)<n.max&&save.talent>=talentCost(n);
function buyTalent(id){
 const n=talentById[id];
 if(!canBuyTalent(n))return false;
 save.talent-=talentCost(n);save.talents[id]=paidLevel(id)+1;
 writeSave();audioFX.ping(785);return true
}
function talentEffects(lab){
 return Object.fromEntries(talentNodes.map(n=>[n.id,lab?0:talentLevel(n.id)*n.amount]))
}
function talentValue(n,lv){
 if(n.id==='pull1')return lv?pullRanks[lv].range+' 米 · '+pullRanks[lv].count+' 辆':'未解锁';
 if(n.wild)return lv?n.effect:'未激活';
 const v=+(lv*n.amount).toFixed(2);
 return (v>0?'+':'')+v+n.unit
}
function closeTree(){
 if(!treeSession)return;
 treeSession.stop();treeSession=null;
 $('panel').querySelector('.treeBalance')?.remove();
 $('panelBody').replaceChildren()
}
let treeSession=null;

function talentIcon(n){
 return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+n.path+'"/></svg>'
}
// Cable paths branch smoothly from the incoming radial tangent to each child socket.
function talentMap(nodes){
 let grid='',edges='',sockets='',titles='';
 for(let i=0;i<144;i++){
  const a=i*2.5;
  grid+='<path transform="rotate('+a+')" d="M0 -193V-'+(i%6?190:185)+'" opacity="'+(i%6?.34:.9)+'"/>'
 }
 for(const r of [47,94,105,130,157,194])grid+='<circle r="'+r+'" opacity=".45" stroke-dasharray="'+(r===94||r===157?'2 4':'none')+'"/>';
 for(let n of nodes){
  let p=n.parent,angle=p.theta??n.a;
  const d='M'+p.x+' '+p.y+' C'+(p.x+cos(angle)*32)+' '+(p.y+sin(angle)*34)+' '+(n.x-cos(n.theta)*24)+' '+(n.y-sin(n.theta)*26)+' '+n.x+' '+n.y;
  edges+='<g data-edge="'+n.id+'" style="--hue:'+n.tint+'"><path d="'+d+'" stroke="#060d15" stroke-width="7"/><path d="'+d+'" class="wire" pathLength="100"/><path d="'+d+'" class="wireCore" pathLength="100"/></g>';
  const pos='left:'+n.x/4+'%;top:'+n.y/4.56+'%;--hue:'+n.tint;
  sockets+='<button type="button" data-talent="'+n.id+'" class="talent-node tier'+n.rank+'" style="'+pos+'"><span class="socket">'+talentIcon(n)+'</span><span class="ranks">'+('<i></i>'.repeat(n.max))+'</span></button>';
  if(!n.rank){
   const x=n.id==='pull1'?372:200+cos(n.a)*91,y=228+Math.sign(sin(n.a))*(abs(cos(n.a))<.1?52:13.8);
   titles+='<button class="branchTitle" data-branch="'+n.branch+'" style="left:'+x/4+'%;top:'+y/4.56+'%;--hue:'+n.tint+'">'+n.label+'</button>'
  }
 }
 const core=`<svg class="hubArt" viewBox="-42 -42 84 84" aria-hidden="true">
  <defs>
   <linearGradient id="brass" x1="0" x2=".25" y1="0" y2="1"><stop stop-color="#fffad5"/><stop offset=".33" stop-color="#ffdc55"/><stop offset=".64" stop-color="#ff9e08"/><stop offset="1" stop-color="#ffe664"/></linearGradient>
   <radialGradient id="steelHub"><stop stop-color="#5f481a"/><stop offset="1" stop-color="#181b23"/></radialGradient>
  </defs>
  <circle r="37" fill="#111722" stroke="#ffb82e" stroke-width=".8" stroke-dasharray="1 2.2"/>
  <circle r="32" fill="#181d27" stroke="url(#brass)" stroke-width="5" stroke-dasharray="9 3.566"/>
  <circle r="28" fill="url(#steelHub)" stroke="#ffe075" stroke-width="1"/>
  <g transform="rotate(-17)" stroke="url(#brass)" stroke-width="2.25">
   <path d="M5 -16h-11a12 16 0 0 0 0 32H5M-2 -16a12 16 0 0 0 0 32"/>
   <ellipse cx="6" rx="12" ry="16" fill="#241f15"/><ellipse cx="6" rx="8.4" ry="12.3"/><ellipse cx="6" rx="4.6" ry="7.6" fill="#0d131c"/>
  </g>
 </svg>`;
 return '<svg class="treeLines" viewBox="0 0 400 456" fill="none" aria-hidden="true"><g transform="translate(200 228) scale(1 1.09)" stroke="#597692" stroke-width=".65">'+grid+'</g>'+edges+'</svg>'+sockets+titles+'<button class="tree-core" data-talent="core" aria-label="钢卷核心，查看天赋说明">'+core+'</button>'
}
function talentTree(page=0){
 const special=page===1,nodes=special?wildNodes:talentNodes;
 panel('talent','钢卷天赋树',`
 <div class="treeZone">
  <div id="treeTabs"><button data-page="0" aria-pressed="${!special}">钢卷基础</button><button data-page="1" aria-pressed="${special}"><svg><use href="#bolt"/></svg>奇想科技</button></div>
  <div id="treeWindow"><div id="treeMap">${talentMap(nodes)}</div></div>
  <div class="treeTools">
   <span id="treeHint">点图标看效果 · 双指或滚轮缩放</span>
   <div><button id="treeLess" aria-label="缩小">−</button><button id="treeFit" aria-label="全图居中"><svg viewBox="0 0 24 24"><path d="M3 9V3h6m6 0h6v6m0 6v6h-6M9 21H3v-6M10 12h4m-2-2v4"/></svg></button><button id="treeMore" aria-label="放大">＋</button></div>
  </div>
 </div>
 <section id="treeDetail" aria-live="polite"></section>`);
 $('closePanel').insertAdjacentHTML('beforebegin','<div class="treeBalance"><svg><use href="#bolt"/></svg>天赋点 <b id="treeBank"></b></div>');
 $('treeTabs').onclick=e=>{const b=e.target.closest('button');if(b&&b.getAttribute('aria-pressed')!=='true')talentTree(+b.dataset.page)};
 const map=$('treeMap'),view=$('treeWindow'),info=$('treeDetail');
 let selected='core',zoom=1,scale0=1,dx=0,dy=0;
 const buttons=[...map.querySelectorAll('.talent-node')],wires=[...map.querySelectorAll('[data-edge]')];
 const pointers=new Map();
 function render(){
  const lit=nodes.filter(n=>talentLevel(n.id)>0).length;
  $('treeBank').textContent=save.talent>9999?Math.floor(save.talent/10000)+'万':save.talent;
  $('treeBank').title=String(save.talent);
  let n=talentById[selected],route=new Set();
  for(let a=n;a&&a!==rootPoint;a=a.parent)route.add(a.id);
  for(let [idx,el] of buttons.entries()){
   let node=nodes[idx],lv=talentLevel(node.id),open=openTalent(node),ready=canBuyTalent(node),chosen=selected===node.id;
   el.className='talent-node tier'+node.rank+(lv?' owned':'')+(open?' open':' locked')+(ready?' ready':'')+(chosen?' selected':'')+(lv===node.max?' complete':'');
   el.setAttribute('aria-pressed',String(chosen));
   const state=(lv===node.max?'已满级':open?'升级需要 '+talentCost(node)+' 点':'需先点满'+node.parent.name);
   el.setAttribute('aria-label',node.name+'，'+lv+' / '+node.max+' 级，'+state);
   el.title=node.name+' · '+node.what+' '+talentValue(node,1)+' · '+state;
   for(let [j,pip] of [...el.querySelectorAll('i')].entries())pip.classList.toggle('lit',j<lv);
   wires[idx].setAttribute('class',(lv?'powered':open?'available':'')+(route.has(node.id)?' pathFocus':''))
  }
  info.style.setProperty('--hue',n?.tint||'#ffd04a');
  if(!n){
   const first=nodes.find(canBuyTalent);
   info.innerHTML=`<div class="nodeHead"><div><span class="nodeCat">永久天赋</span><h4>${special?'奇想核心':'钢卷核心'}</h4></div><b>已点亮 ${lit} / ${nodes.length}</b></div>
   <p>${special?'点亮后下局自动生效。六路可同时激活，特殊状态的撞击倍率相乘。':'点图标看效果，点满解锁分支。无尽每 5 万分换 1 点，余分累计。'}</p>
   <div class="stateKey"><span>可选</span><span>已投入</span><span>未解锁</span></div>
   <div class="nodeAction"><small>${persistent?'已累计 '+save.credit.toLocaleString()+' / 50,000 分':'本地存储不可用，进度仅本次保留'}</small><button class="treeBuy" data-jump="${first?.id||nodes[0].id}">${first?'查看可升级天赋':'查看'+nodes[0].label} ›</button></div>`;
  }else{
   let lv=talentLevel(n.id),cost=talentCost(n),maxed=lv===n.max,open=openTalent(n),ready=canBuyTalent(n);
   const children=nodes.filter(a=>a.parent===n);
   let hint=maxed?'本节点已满级':!open?'需先点满「'+n.parent.name+'」':ready?'消耗 '+cost+' 点，下局生效':'升级需要 '+cost+' 点';
   if(maxed&&children.length)hint='已解锁两个分支';
   let action=!open?'<button class="treeBuy" data-jump="'+n.parent.id+'">查看前置 ›</button>':'<button class="treeBuy" id="buyTalent" '+(ready?'':'disabled')+'>'+(maxed?'已满级':ready?'升级 · '+cost+' 点':'还差 '+(cost-save.talent)+' 点')+'</button>';
   info.innerHTML=`<div class="nodeHead"><div class="nodeEmblem">${talentIcon(n)}</div><div><span class="nodeCat">${n.label} · 第${n.rank+1}层</span><h4>${n.name}</h4></div><b>${lv} / ${n.max} 级</b></div>
    <p>${n.what}</p><div class="gainLine"><span>${maxed?'当前效果':talentValue(n,lv)}</span>${maxed?'':'<i>→</i>'}<strong>${talentValue(n,maxed?lv:lv+1)}</strong></div>
    <div class="nodeAction"><small>${hint}</small>${action}</div>`
  }
  if(window.coilToy?.active){
   if(!n)info.querySelector('.nodeCat').textContent='各主干首个技能 +1 级';
   else if(hasBranchBonus(n)&&paidLevel(n.id)<n.max)info.querySelector('.nodeCat').textContent=n.label+' · 含赠送 1 级'
  }
  info.scrollTop=0
 }
 function transform(){
  const w=view.clientWidth,h=view.clientHeight;
  scale0=min(w/408,h/456);const scale=scale0*zoom;
  const lx=max(0,200*scale-w/2+8),ly=max(0,228*scale-h/2+8);
  dx=clamp(dx,-lx,lx);dy=clamp(dy,-ly,ly);
  map.style.transform='translate('+dx+'px,'+dy+'px) scale('+scale+')';
  $('treeLess').disabled=zoom<=1;$('treeMore').disabled=zoom>=2.8;
  $('treeHint').textContent=zoom>1?'拖动查看 · 中间按钮回到全图':'点图标看效果 · 双指或滚轮缩放'
 }
 function select(id,focus=false){
  selected=id;render();const n=talentById[id]||rootPoint;
  if(focus&&zoom>1){dx=(200-n.x)*scale0*zoom;dy=(228-n.y)*scale0*zoom;transform()}
 }
 function zoomAt(z,x=0,y=0){
  z=clamp(z,1,2.8);
  dx=x+(dx-x)*z/zoom;dy=y+(dy-y)*z/zoom;
  zoom=z;if(zoom===1)dx=dy=0;transform()
 }
 const resizeMap=new ResizeObserver(transform);
 treeSession={render,stop(){resizeMap.disconnect();pointers.clear()}};
 resizeMap.observe(view);
 $('treeMore').onclick=()=>{zoomAt(zoom+.55);select(selected,true)};
 $('treeLess').onclick=()=>zoomAt(zoom-.55);
 $('treeFit').onclick=()=>zoomAt(1);
 info.onclick=e=>{
  let b=e.target.closest('button');if(!b)return;
  if(b.dataset.jump)select(b.dataset.jump,true);
  else if(b.id==='buyTalent'&&buyTalent(selected)){
   render();map.querySelector('.selected').animate?.([{filter:'brightness(2)'},{filter:'brightness(1)'}],350)
  }
 };
 const middle=()=>{
  const [a,b]=[...pointers.values()],rect=view.getBoundingClientRect();
  if(!a)return null;
  return {x:(b?(a.x+b.x)*.5:a.x)-rect.x-rect.width/2,y:(b?(a.y+b.y)*.5:a.y)-rect.y-rect.height/2,
   d:b?Math.hypot(a.x-b.x,a.y-b.y):0}
 };
 let moved=false,press=null,prev=null;
 view.onpointerdown=e=>{
  if(e.button!==0)return;
  if(!pointers.size){moved=false;press={x:e.clientX,y:e.clientY,target:e.target.closest('button')}}
  else moved=true;
  pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});prev=middle();
  view.setPointerCapture(e.pointerId)
 };
 view.onpointermove=e=>{
  if(!pointers.has(e.pointerId))return;
  if(Math.hypot(e.clientX-press.x,e.clientY-press.y)>6)moved=true;
  pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});const now=middle();
  if(moved){
   dx+=now.x-prev.x;dy+=now.y-prev.y;
   if(prev.d>4&&now.d>4)zoomAt(zoom*now.d/prev.d,now.x,now.y);else transform()
  }
  prev=now
 };
 view.onpointerup=view.onpointercancel=view.onlostpointercapture=e=>{
  if(!pointers.delete(e.pointerId))return;
  if(!moved&&e.type==='pointerup'&&press.target)activate(press.target);
  prev=middle()
 };
 function activate(b){select(b.dataset.talent||b.dataset.branch+'1')}
 map.onclick=e=>{let b=e.target.closest('button');if(b&&e.detail===0)activate(b)};
 map.onfocusin=e=>{if(zoom>1&&e.target.matches('button:focus-visible'))select(e.target.dataset.talent||e.target.dataset.branch+'1',true)};
 view.onwheel=e=>{e.preventDefault();const b=view.getBoundingClientRect();zoomAt(zoom*exp(-e.deltaY*.0015),e.clientX-b.x-b.width/2,e.clientY-b.y-b.height/2)};
 transform();render()
}


