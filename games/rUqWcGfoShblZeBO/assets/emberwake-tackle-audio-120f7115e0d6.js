// Single-player utility boats. Only consume confirmed events and live cable state.
globalThis.EmberwakeTackleAudio=(()=>{
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  const drum='cableDrum',strain='cableStrain';
  function channels(){
    return {
      [drum]:{stream:drum,cutoff:4100,level:0},
      [strain]:{stream:strain,cutoff:2800,level:0}
    };
  }
  const levels={harpoonFire:.9,harpoonWood:.99,harpoonSteel:.88,cableSnap:.93,hookOff:.77,
    shaftSplash:.81,mineRail:.8,mineEntry:.84,mineFuse:1.16,mineDepth:.94};
  const gaps={mineDepth:.105,mineFuse:.085,mineEntry:.09,harpoonFire:.064,cableSnap:.072};
  const fallback={harpoonFire:'tube',harpoonWood:'woodHit',harpoonSteel:'iron',cableSnap:'linkSnap',
    hookOff:'winch',shaftSplash:'splash',mineRail:'chainPull',mineEntry:'splash',mineFuse:'slotLatch',mineDepth:'underwater'};
  function create(audio){
    const seen=new Map(),pending=new Map(),entries=new Map(),last=new Map();
    const ended=new Set(),buffered=new Set();
    let time=0;
    function reset(){
      seen.clear();ended.clear();last.clear();buffered.clear();pending.clear();entries.clear();
      time=0;
    }
    function position(p,listener,range){
      if(!p||!listener)return;
      const dx=p.x-listener.x,dz=p.z-listener.z,distance=Math.hypot(dx,dz);
      if(!(distance<range))return;
      return {pan:clamp(-dx/18,-.88,.88),distance,volume:(1-(distance/range)**2)/(1+(distance/22)**2)};
    }
    // Copy position now. A projectile may have moved before the next audio frame.
    function queue(name,p,rate=1,scale=1,untilEnd){
      if(!p)return;
      const list=pending.get(name)??[];
      list.push({x:p.x,z:p.z,rate,scale,untilEnd});
      pending.set(name,list);
    }
    function event(kind,e){
      if(e.id==null)return;
      const key=e.id;
      if(ended.has(key))return;
      let stages=seen.get(key);
      if(!stages){
        if(seen.size>=512){
          const oldest=seen.keys().next().value;
          seen.delete(oldest);ended.delete(oldest);
        }
        seen.set(key,stages=new Set());
      }
      if(stages.has(kind))return;
      stages.add(kind);
      switch(kind){
        case 'harpoon-fire':queue('harpoonFire',e.point);break;
        case 'harpoon-hook':queue(e.steel||e.rig?.steel?'harpoonSteel':'harpoonWood',e.point);break;
        case 'harpoon-buffer':
          buffered.add(key);
          queue('hookOff',e.lead,.73,.7);
          break;
        case 'harpoon-end':
          ended.add(key);
          if(e.reason==='overload'||e.reason==='broken'||e.reason==='range'&&e.rig)queue('cableSnap',e.lead??e.point);
          else if(e.reason==='water')queue('shaftSplash',e.point);
          else if(e.phase==='attached'&&(e.reason==='release'||e.reason==='time'||e.reason==='obstacle'))
            queue('hookOff',e.lead??e.point);
          break;
        case 'mine-drop':
          queue('mineRail',e.point);
          entries.set(key,e);
          break;
        case 'mine-warning':queue('mineFuse',e.point,1,1,key);break;
        case 'mine-trigger':if(!stages.has('mine-warning'))queue('mineFuse',e.point,1,1,key);break;
        case 'mine-explode':
          queue('mineDepth',e.point,e.deep?.88:1);
          // Fall through: retire on either outcome.
        case 'mine-end':
          entries.delete(key);ended.add(key);break;
      }
    }
    // Call once immediately before updateBattle. An absent feed releases the
    // mixer's shared loop on that frame. No wall-clock timers survive pause.
    function frame(dt,lines,listener,active=true){
      if(!active||audio.muted||document.hidden||audio.state!=='running'){
        pending.clear();entries.clear();buffered.clear();return;
      }
      time+=dt;
      for(const [key,mine] of entries){
        // Same clock as the workboat rig's seat-to-water handoff.
        if(mine.age<.28)continue;
        if(mine.age<.58)queue('mineEntry',mine.point);
        entries.delete(key);
      }
      for(const [name,list] of pending){
        if((last.get(name)??-Infinity)+(gaps[name]??.06)>time)continue;
        let best;
        for(const p of list){
          if(p.untilEnd!=null&&ended.has(p.untilEnd))continue;
          const pos=position(p,listener,name==='mineFuse'?16:name==='mineDepth'?68:49);
          if(!pos)continue;
          pos.volume*=levels[name]*p.scale;
          if(!best||best.volume<pos.volume)best={...pos,rate:p.rate,battle:true};
        }
        if(best){
          audio.play(audio.tackleReady?name:fallback[name],best);
          last.set(name,time);
        }
      }
      pending.clear();
      for(const line of lines){
        if(line.phase!=='attached'||ended.has(line.id)||buffered.has(line.id)||line.blocked>0)continue;
        const pos=position(line.lead,listener,44);
        if(!pos)continue;
        // The model supplies a dimensionless ratio, 1 at the safe limit.
        const {a,b,length,tension:ratio}=line.rig;
        const slack=Math.hypot(b.x-a.x,b.z-a.z)<=length;
        const tension=slack||!Number.isFinite(ratio)?0:clamp(ratio,0,1.5);
        if(line.reeling)audio.sustain(drum,pos.volume*(.48+.12*tension),pos.pan,1.08-.39*Math.min(1,tension));
        if(tension>1){
          audio.sustain(strain,pos.volume*(.52+.44*(tension-1)),pos.pan,.94+.6*(tension-1));
        }
      }
      buffered.clear();
    }
    return {event,frame,reset};
  }
  return {channels,create};
})();
