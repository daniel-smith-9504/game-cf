window.createMultihullJumpDemo=function(art,control='Shift'){
  const demo=document.createElement('figure');
  demo.className='mail-jump-demo';
  demo.innerHTML='<div class="film-head"><strong>双体船跳跃对照</strong><button type="button">重播演示</button></div>';
  const lanes=[{label:'短按后松开',hold:.15},{label:'一直按到最远',hold:.65}].map(plan=>{
    const lane=document.createElement('div');
    lane.className='jump-lane';
    lane.innerHTML='<div class="jump-instructions"><span class="jump-label"></span><span class="jump-input"><kbd></kbd><span></span></span></div><i class="jump-track"></i><i class="jump-ring jump-limit"></i><i class="jump-ring jump-target"></i><i class="jump-shadow"></i><i class="jump-wake"></i><img class="jump-ship" alt="双体船">';
    lane.querySelector('.jump-label').textContent=plan.label;
    lane.querySelector('kbd').textContent=control;
    lane.querySelector('img').src=art;
    demo.append(lane);
    const find=selector=>lane.querySelector(selector);
    return {...plan,ship:find('img'),target:find('.jump-target'),shadow:find('.jump-shadow'),
      wake:find('.jump-wake'),key:find('kbd'),status:find('.jump-input span')};
  });
  const legend=document.createElement('figcaption');
  legend.className='film-legend';
  legend.innerHTML='<b>蓝色</b> 最远落点　<b>金色</b> 当前落点';
  demo.append(legend);
  let frame=0;
  function paint(time){
    const chargeStart=.62;
    const visualCharge=1.7;
    for(const lane of lanes){
      const charged=Math.min(lane.hold,Math.max(0,time-chargeStart)*.65/visualCharge);
      const release=chargeStart+visualCharge*lane.hold/.65;
      const flying=Math.max(0,Math.min(1,(time-release)/.85));
      const end=13+73*(.35+.65*charged/.65);
      const position=13+(end-13)*flying;
      lane.target.style.left=end+'%';
      for(const part of [lane.ship,lane.shadow,lane.wake])part.style.left=position+'%';
      lane.ship.style.transform='translate(-50%,calc(-50% - '+(Math.sin(Math.PI*flying)*27)+'px))';
      const splash=Math.max(0,1-(time-release-.85)*2);
      lane.wake.style.opacity=flying===1?splash:0;
      lane.wake.style.transform='translate(-50%,-50%) scale('+(1+1.3*(1-splash))+')';
      const pressed=time>=chargeStart&&time<release;
      lane.key.dataset.down=String(pressed);
      lane.status.textContent=time<chargeStart?'准备':pressed?'按住':flying<1?(lane.hold===.65?'到最远自动起跳':'松开起跳'):(lane.hold===.65?'最远落点':'较近落点');
    }
  }
  function play(){
    cancelAnimationFrame(frame);
    const start=performance.now();
    function tick(now){
      if(!demo.isConnected||!demo.getClientRects().length)return;
      const seconds=(now-start)/1000;
      paint(seconds);
      if(seconds<4.6)frame=requestAnimationFrame(tick);
    }
    paint(0);
    frame=requestAnimationFrame(tick);
  }
  demo.querySelector('button').onclick=play;
  if(matchMedia('(prefers-reduced-motion:reduce)').matches)paint(4.6);
  else requestAnimationFrame(()=>{if(demo.isConnected)play()});
  return demo;
};
