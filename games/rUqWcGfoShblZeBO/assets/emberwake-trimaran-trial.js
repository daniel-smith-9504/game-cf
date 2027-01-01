// Local wire trial only. References point into the current campaign catalogue.
window.trimaranTrialScenes=function({ui,fleet,chapters,finalShips,enemyTypes,stageBossId,
  shipCardSrc,chartBossPortraits,actionIcon,menuEngraving,show,resume,pause,launch}){
  const ship=id=>fleet.find(p=>p.id===id);
  const targets=['kayak','motorboat','rowboat','fishing','multihull','cargo','passenger',
    'sea-platform','trim-submersible','saw-launch','smoke-launch','fireboat',
    'interceptor-escort','wake-launch','drift-racer','harpoon-boat','minelayer']
    .map(ship).filter(Boolean).map(p=>({id:p.id,name:p.name,image:shipCardSrc(p.id),sea:chapters[0]}));
  const encounters=[];
  for(const [id,area,name] of [
    ['patrol','blockade','封锁缺口'],['raider','reef','双翼快艇'],['mortar','storm','交叉封锁'],
    ['escort','convoy','航线哨戒'],['ironclad','convoy','交叉火线'],['freight','convoy','重载船团'],
    ['saws','narrows','偏航护送'],['smoke','blindbow','烟幕伏击'],['pincer','blindbow','两翼合围'],
    ['guard','tempest','风眼卫队']
  ]){
    const sea=chapters.find(c=>c.id===area),stage=sea?.stages.find(s=>s.name===name);
    if(!stage)continue;
    const names=stage.enemies.map(e=>typeof e==='string'?ship(e).name:e.name);
    const detail=[...new Set(names)].map(n=>{
      const count=names.filter(x=>x===n).length;
      return n+(count>1?' ×'+count:'');
    }).join(' · ');
    encounters.push({id,sea,stage,name,detail});
  }
  const bosses=[];
  for(const sea of chapters){
    const stage=sea.stages.at(-1),id=stageBossId(stage,sea.id);
    if(!finalShips[id]||bosses.some(b=>b.id===id))continue;
    const escorts=stage.enemies.filter(e=>e!==enemyTypes.flagship).length;
    bosses.push({id,sea,stage,escorts,name:finalShips[id].name,image:chartBossPortraits[id]});
  }
  bosses.sort((a,b)=>Number(!a.image)-Number(!b.image));
  const groups=[targets,encounters,bosses],titles=['停船练切','敌舰编队','首领交战'];
  const url=new URL(location.href),id=url.searchParams.get('target');
  let current=groups.flat().find(c=>c.id===(id==='cthulhu'?'octopus':id))??targets[0];
  let escort=url.searchParams.get('escort')==='1'&&!!current.escorts;
  const button=document.createElement('button');
  button.type='button';button.id='wire-scenes';button.hidden=true;
  button.innerHTML=actionIcon('hull')+'换场景';
  ui['drill-retry'].before(button);
  const grow=document.getElementById('grow-hull');
  grow.dataset.wireGain=grow.textContent.split(' ').at(-1);
  button.onclick=()=>{if(pause())open(resume)};
  const style=document.createElement('style');
  style.textContent=`
  .mobile #toolbar .tool-buttons:has(#wire-scenes:not([hidden])){display:grid;grid-template-columns:44px 63px;gap:3px;width:110px}
  .mobile #toolbar .tool-buttons:has(#wire-scenes:not([hidden])) button{min-width:0;padding-inline:2px;justify-content:center}
  .mobile #toolbar .tool-buttons:has(#wire-scenes:not([hidden])) #pause{grid-area:1/1}
  .mobile #toolbar .tool-buttons:has(#wire-scenes:not([hidden])) #grow-hull{grid-area:1/2;font-size:0;gap:0}
  .mobile #toolbar .tool-buttons:has(#wire-scenes:not([hidden])) #grow-hull::before{content:attr(data-wire-gain);font-size:13px}
  .mobile #toolbar #wire-scenes{grid-area:2/1/3/3}
  .mobile #toolbar .tool-buttons:has(#wire-scenes:not([hidden])) #drill-retry{grid-area:3/1}
  .mobile #toolbar .tool-buttons:has(#wire-scenes:not([hidden])) #skill-picks{grid-area:3/2}
  .mobile #toolbar .tool-buttons:has(#wire-scenes:not([hidden])) #skill-picks svg{display:none}
  #panel.wire-scenes{width:min(860px,94%);max-height:94%;display:flex;flex-direction:column;gap:12px;overflow:hidden;padding:20px}
  #panel.wire-scenes .panel-heading{margin:0;flex:none}
  #panel.wire-scenes h2{font-size:clamp(18px,3.4vmin,25px);margin:0}
  #panel.wire-scenes .wire-tabs{display:flex;align-items:center;gap:6px;flex:none}
  #panel.wire-scenes .wire-tabs button{padding:6px 14px;min-height:40px;font-size:15px}
  #panel.wire-scenes .wire-tabs button[aria-pressed=true]{color:#fff;background:#12678b;border-color:#7ad7ff}
  #panel.wire-scenes .wire-options{margin-left:auto;display:flex;align-items:center;gap:6px}
  #panel.wire-scenes .wire-options[hidden]{display:none}
  #panel.wire-scenes .wire-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));align-content:start;gap:8px;overflow:auto;min-height:0;padding:2px;touch-action:pan-y;overscroll-behavior:contain}
  #panel.wire-scenes .wire-grid[data-page="1"]{grid-template-columns:repeat(2,minmax(0,1fr))}
  #panel.wire-scenes .wire-grid button{display:flex;position:relative;justify-content:flex-start;align-items:center;text-align:left;gap:9px;min-height:74px;padding:7px 10px;min-width:0;white-space:normal;background:linear-gradient(114deg,#133e55,#0a263b);border:1px solid #46728a;color:#ecf8ff}
  #panel.wire-scenes .wire-grid button:is(:hover,:focus-visible){background:#12577a;border-color:#98e8ff}
  #panel.wire-scenes .wire-grid button[aria-current]{border-color:#ffcf82;box-shadow:inset 3px 0 #ffc06e;background:linear-gradient(115deg,#504135,#173549)}
  #panel.wire-scenes .wire-grid :is(img,svg){flex:none;width:52px;height:52px;object-fit:contain;margin:0}
  #panel.wire-scenes .wire-grid svg{color:#8ccee8;width:32px;height:32px}
  #panel.wire-scenes .wire-grid b{display:block;font-size:16px;line-height:1.4}
  #panel.wire-scenes .wire-grid small{display:block;color:#b9dcec;font-size:13px;line-height:1.45;margin-top:2px}
  #panel.wire-scenes .wire-foot{color:#c6deeb;line-height:1.4;font-size:14px;margin:0;flex:none}
  #panel.wire-scenes .panel-back{display:grid;place-items:center;min-height:38px;min-width:44px}
  #panel.wire-scenes .wire-grid[data-page="2"] img{border-radius:50%}
  @media(max-width:880px),(max-height:540px){
    #panel.wire-scenes{padding:10px;gap:6px}
    #panel.wire-scenes .wire-grid{grid-template-columns:repeat(3,minmax(0,1fr));gap:5px}
    #panel.wire-scenes .wire-grid button{min-height:58px;padding:5px 7px;gap:6px}
    #panel.wire-scenes .wire-grid img{width:40px;height:40px}
    #panel.wire-scenes .wire-grid b{font-size:14px}
    #panel.wire-scenes .wire-tabs button{min-height:36px;padding:4px 8px;font-size:14px}
    #panel.wire-scenes .wire-foot{font-size:12px}
  }
  @media(max-width:560px) and (orientation:portrait){
    html:not(.turned) #panel.wire-scenes .wire-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
    html:not(.turned) #panel.wire-scenes .wire-grid[data-page="1"]{grid-template-columns:1fr}
    html:not(.turned) #panel.wire-scenes .wire-tabs{flex-wrap:wrap}
  }`;
  document.head.append(style);
  function open(back){
    let tab=groups.findIndex(group=>group.includes(current)),withEscort=escort;
    show('古筝反演 · 换场景',
      '<div class="wire-tabs">'+titles.map((name,i)=>'<button type="button" data-wire-tab="'+i+'">'+name+'</button>').join('')+
      '<div class="wire-options"><button type="button" data-wire-escort="0">单挑</button><button type="button" data-wire-escort="1">带护航</button></div></div>'+
      '<div class="wire-grid"></div><div class="wire-foot"></div>',
      {kind:'wire-scenes',heading:'<button class="panel-back" type="button" aria-label="返回">'+menuEngraving('back')+'</button>',onExit:back});
    const panel=ui.panel,grid=panel.querySelector('.wire-grid');
    panel.querySelector('.panel-back').onclick=()=>back();
    function render(){
      for(const b of panel.querySelectorAll('[data-wire-tab]')){
        const i=Number(b.dataset.wireTab);
        b.setAttribute('aria-pressed',tab===i);
        b.onclick=()=>{tab=i;render()};
      }
      panel.querySelector('.wire-options').hidden=tab!==2;
      for(const b of panel.querySelectorAll('[data-wire-escort]')){
        const yes=b.dataset.wireEscort==='1';
        b.setAttribute('aria-pressed',yes===withEscort);
        b.onclick=()=>{withEscort=yes;render()};
      }
      grid.dataset.page=tab;
      grid.replaceChildren();
      for(const item of groups[tab]){
        if(tab===2&&withEscort&&!item.escorts)continue;
        const b=document.createElement('button');
        b.type='button';b.dataset.wireTarget=item.id;
        if(item===current&&(tab!==2||escort===withEscort))b.setAttribute('aria-current','true');
        const detail=tab===2?item.sea.name+(withEscort?' · 护航 ×'+item.escorts:''):item.detail;
        b.innerHTML=(item.image?'<img draggable="false" alt="" src="'+item.image+'">':menuEngraving(tab===1?'helm':'hull'))+
          '<span><b>'+item.name+'</b>'+(detail?'<small>'+detail+'</small>':'')+'</span>';
        b.onclick=()=>{
          current=item;escort=tab===2&&withEscort;
          const next=new URL(location.href);
          next.searchParams.set('target',item.id);
          if(escort)next.searchParams.set('escort','1');else next.searchParams.delete('escort');
          // Local file previews can disallow changing the query in-place.
          try{history.replaceState(history.state,'',next)}
          catch(error){if(error.name!=='SecurityError')throw error}
          launch(item.sea);
        };
        grid.append(b);
      }
      grid.scrollTop=0;
      panel.querySelector('.wire-foot').textContent=[
        '靶船随浪漂动，不主动开火。点按船技展开切线，再按一次收回',
        '敌舰会机动和开火。选择编队后重新出航',
        withEscort?'只列出原关卡有护航舰的首领。选择后重新出航':'单独迎战首领。选择后重新出航'
      ][tab];
    }
    render();
  }
  return {button,open,get current(){return current},get solo(){return bosses.includes(current)&&!escort},
    get label(){return current.name+(escort?' · 带护航':current.stage?'':' · 练切')}};
};
