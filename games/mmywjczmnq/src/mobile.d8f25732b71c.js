'use strict';
// In-game pages use the screen's actual size. Host insets only displace controls.
window.mobileUI=(()=>{
 const host=!!document.body.dataset.toyBvid;
 const touch=matchMedia('(any-pointer:coarse)').matches||navigator.maxTouchPoints>0||/bili(?:bili|droid)|biliapp/i.test(navigator.userAgent);
 let container=null,api,unsubscribe,serial=0,timer,frame=0,layout=null,rotated=W>H;
 const moved=new Set();
 const probe=document.createElement('div');
 probe.style.cssText='position:fixed;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)';
 document.body.appendChild(probe);
 function labRows(){
  if(innerWidth>innerHeight)return innerHeight>=454?10:5;
  const vars=document.documentElement.style;
  const room=innerHeight-(parseFloat(vars.getPropertyValue('--native-bottom'))||0)-(parseFloat(vars.getPropertyValue('--control-b'))||0);
  return room<470?4:innerHeight>=760&&room>=635?10:5
 }
 function pages(list,controls,first=0){
  const rows=[...list.children];
  controls.className='pageSwitch';
  controls.innerHTML='<button aria-label="上一页">‹</button><span></span><button aria-label="下一页">›</button>';
  const [left,label,right]=controls.children;
  let start=first,count=0;
  function paint(){
   const page=Math.floor(start/count);
   start=page*count;controls.dataset.start=start;
   rows.forEach((row,i)=>row.hidden=i<start||i>=start+count);
   label.textContent=(page+1)+' / '+Math.ceil(rows.length/count);
   left.disabled=!start;right.disabled=start+count>=rows.length;
   controls.hidden=rows.length<=count;
   align()
  }
  function fit(){
   if(!controls.isConnected)return;
   const box=$('panelBody');
   controls.hidden=false;rows.forEach(row=>{row.hidden=false;row.style.minHeight=''});
   const maxRows=innerHeight<=350?3:innerHeight<450?5:innerHeight<620?5:innerHeight<700?6:10;
   count=Math.min(maxRows,rows.length);
   // Reserve the height of the tallest items even when paging to longer descriptions.
   const tallest=Math.ceil(Math.max(...rows.map(row=>row.getBoundingClientRect().height)));
   rows.forEach((row,i)=>{row.hidden=i>=count;row.style.minHeight=tallest+'px'});
   while(count>1){
    const comfortable=innerHeight<innerWidth||box.closest('.sheet').offsetHeight<=innerHeight-112;
    if(box.scrollHeight<=box.clientHeight+1&&comfortable)break;
    rows[--count].hidden=true
   }
   paint()
  }
  left.onclick=()=>{start=Math.max(0,start-count);paint()};
  right.onclick=()=>{if(start+count<rows.length){start+=count;paint()}};
  layout=fit;fit();requestAnimationFrame(fit)
 }
 function paused(){
  const el=$('loadout');
  if(!tour||tour.type!=='endless')return;
  if(host&&!tour.level&&!Object.keys(tour.skills).length)el.textContent='首次击破可选强化，之后每 10 辆或 500 米触发';
  if(tour.usedRevive)el.textContent+='　·　复活已使用';
  if(el.textContent.length>48){
   const text=el.textContent.split(/　+/),parts=[];
   for(let i=0;i<text.length;i+=3)parts.push(text.slice(i,i+3).join(' · '));
   let at=0;el.innerHTML='<button id="skillsPage"></button>';
   const btn=$('skillsPage');
   function cycle(){btn.textContent=parts[at]+'　'+(at+1)+'/'+parts.length+' ›';at=(at+1)%parts.length}
   btn.onclick=cycle;cycle()
  }
  align()
 }
 function align(){if(!frame)frame=requestAnimationFrame(place)}
 // Keep the three menu tools together. Independent offsets can put a later
 // button on top of an earlier one when balances grow or a notch is present.
 function homePortrait(safe,cap){
  const tools=document.querySelector('#home .toolbox'),nav=document.querySelector('nav'),gift=$('giftBtn');
  const t=tools.getBoundingClientRect(),n=nav.getBoundingClientRect();
  const title=document.querySelector('#home h1').getBoundingClientRect();
  const tag=document.querySelector('#home .mass').getBoundingClientRect();
  const play=$('endlessBtn').getBoundingClientRect();
  const left=Math.max(t.left,safe.left+4),right=Math.min(n.right,safe.right-4);
  const y=Math.max(14,safe.top+2),gap=8,height=Math.max(t.height,n.height);
  const end=cap?cap.left-gap:right,below=cap?cap.bottom+gap:y;
  let toolsY=y,navY=y,navX=right-n.width;
  const fitsTop=y+height+5<=tag.top&&left+t.width<=end;
  if(fitsTop&&left+t.width+gap+n.width<=end){
   navX=end-n.width
  }else if(fitsTop&&below+n.height+5<=title.top&&navX>Math.max(tag.right+8,left+t.width+gap)){
   navY=below
  }else{
   toolsY=navY=Math.max(below,title.bottom+Math.max(10,title.height*.13))
  }
  if(navX<left+t.width+gap)navY=Math.max(navY,toolsY+t.height+gap);
  function move(el,box,x,y){
   el.style.translate=Math.round(x-box.left)+'px '+Math.round(y-box.top)+'px';
   moved.add(el)
  }
  move(tools,t,left,toolsY+(height-t.height)/2);
  move(nav,n,navX,navY+(height-n.height)/2);
  if(gift){
   const g=gift.getBoundingClientRect();
   if(navY===toolsY&&left+t.width+g.width+gap*2<=navX){
    move(gift,g,left+t.width+gap,toolsY+(height-g.height)/2)
   }else{
    move(gift,g,left,play.top-g.height-Math.max(16,Math.min(32,innerHeight*.03)))
   }
  }
 }
 function place(){
  frame=0;
  for(const el of moved)el.style.removeProperty('translate');
  moved.clear();
  const w=innerWidth,h=innerHeight,css=getComputedStyle(probe);
  const [top,right,bottom,left]=['top','right','bottom','left'].map((k,i)=>{
   const n=container?.safeArea?.[k];
   return Math.min((i%2?w:h)*.25,Math.max(0,parseFloat(css.getPropertyValue('padding-'+k))||0,Number.isFinite(n)?Math.ceil(n):0))
  });
  const mobile=container?.deviceType!=='desktop'&&(touch||['phone','tablet'].includes(container?.deviceType));
  const capsule=host&&mobile&&container?.immersive!==false;
  const root=document.documentElement;
  root.style.setProperty('--control-r',right+'px');
  const oldBottom=root.style.getPropertyValue('--control-b');
  root.style.setProperty('--control-b',bottom+'px');
  const portrait=h>=w;
  const cap={left:w-right-154,right:w,top:0,bottom:Math.max(58,top+(portrait?48:5))};
  const safe={left:left+3,top:top+3,right:w-right-3,bottom:h-bottom-3};
  const cutoff=capsule?cap.bottom+5:safe.top;
  const oldHead=root.style.getPropertyValue('--native-bottom');
  root.style.setProperty('--control-top',safe.top+'px');
  root.style.setProperty('--native-bottom',cutoff+'px');
  if(layout&&(oldHead!==cutoff+'px'||oldBottom!==bottom+'px'))layout();
  if(!dialog&&mode==='home'&&portrait){
   homePortrait(safe,capsule?cap:null);
   return
  }
  const hits=(a,b)=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top;
  const blocked=capsule?[cap]:[];
  const ids=dialog?'#closePanel,#treeTabs,.treeTools>div,.nodeAction button,#panelBody button:not(#treeMap *,#treeTabs *, .treeTools *, .nodeAction *)':
   mode==='home'?'.toolbox button,nav,#giftBtn,#home .foot button':
   mode==='run'?'nav,#slow,#massInfo':
   mode==='intro'?'#skipIntro':mode==='pause'?'nav,#break button':'nav,#result button';
  const visible=[...document.querySelectorAll(ids)].filter(e=>e.offsetWidth&&e.offsetHeight);
  const elBoxes=visible.map(e=>e.getBoundingClientRect());
  const other=dialog?['.treeBalance','#panelTitle']:mode==='run'?['#streak','#tourHUD','#score']:mode==='home'?['#home .mass','#home h1']:[];
  for(const id of other){const e=document.querySelector(id);if(e?.offsetWidth)blocked.push(e.getBoundingClientRect())}
  const delta=(v,low,high)=>Math.max(low,Math.min(high,v));
  for(const [idx,el] of visible.entries()){
   const a=elBoxes[idx];
   if(a.width>safe.right-safe.left||a.height>safe.bottom-safe.top)continue;
   const box=(x,y)=>({left:a.left+x,right:a.right+x,top:a.top+y,bottom:a.bottom+y});
   const dx=x=>delta(x,safe.left-a.left,safe.right-a.right);
   const dy=y=>delta(y,safe.top-a.top,safe.bottom-a.bottom);
   let x=dx(0),y=dy(0);
   const constraints=blocked.filter(b=>b===cap||!hits(a,b)).concat(elBoxes.filter((b,j)=>j!==idx&&!hits(a,b)));
   if(capsule&&hits(a,cap)||x||y||moved.size&&elBoxes.some((b,j)=>j!==idx&&hits(a,b))){
    const extra=el.closest('.sheet')?.getBoundingClientRect();
    const fit=q=>!extra||q.left>=extra.left&&q.right<=extra.right&&q.bottom<=extra.bottom&&q.top>=extra.top;
    const legal=q=>fit(q)&&!constraints.some(b=>hits(q,b));
    if(el.id==='closePanel'&&capsule&&hits(a,cap)&&legal(box(dx(cap.left-6-a.right),y))){
     x=dx(cap.left-6-a.right)
    }else if(!legal(box(x,y))){
     const candidates=[];
     for(const b of constraints){
      for(const u of [dx(b.left-5-a.right),dx(b.right+5-a.left)])candidates.push([u,y]);
      for(const v of [dy(b.bottom+5-a.top),dy(b.top-5-a.bottom)])candidates.push([x,v])
     }
     const ok=candidates.filter(([u,v])=>legal(box(u,v))).sort(([u,v],[s,t])=>u*u+v*v-s*s-t*t);
     if(ok.length)[x,y]=ok[0];
     else if(capsule&&hits(box(x,y),cap))y=dy(cap.bottom+4-a.top)
    }
   }
   if(x||y){el.style.translate=x+'px '+y+'px';moved.add(el);elBoxes[idx]=box(x,y)}
  }
 }
 function apply(s){
  if(!s||typeof s!=='object')return;
  serial++;container=s;align()
 }
 function sync(){
  const sdk=window.toy;
  if(!host||!sdk)return;
  if(sdk!==api){
   api=sdk;
   try{if(typeof unsubscribe==='function')unsubscribe();unsubscribe=sdk.onContainerChange?.(apply)}catch{}
  }
  const token=++serial;
  try{Promise.resolve(sdk.getContainerState?.()).then(s=>{if(token===serial)apply(s)}).catch(()=>{})}catch{}
 }
 function resizeUI(){
  if((innerWidth>innerHeight)!==rotated){
   rotated=!rotated;release()
  }
  layout?.();align();clearTimeout(timer);timer=setTimeout(sync,140)
 }
 window.addEventListener('resize',resizeUI);
 window.addEventListener('orientationchange',release);
 window.addEventListener('load',()=>{sync();resizeUI()},{once:true});
 window.addEventListener('pageshow',e=>{if(e.persisted)resizeUI()});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)resizeUI()});
 new MutationObserver(align).observe(document.body,{attributes:true,attributeFilter:['data-mode','class']});
 new MutationObserver(align).observe($('panelBody'),{childList:true,subtree:true});
 new MutationObserver(align).observe($('result'),{childList:true,subtree:true});
 if(window.ResizeObserver){
  const observer=new ResizeObserver(align);
  for(const el of document.querySelectorAll('.toolbox,nav,#home .foot'))observer.observe(el)
 }
 document.fonts?.ready.then(()=>{layout?.();align()});
 align();
 return {align,pages,paused,labRows,reset(){layout=null},onLayout(fn){layout=fn}}
})();

