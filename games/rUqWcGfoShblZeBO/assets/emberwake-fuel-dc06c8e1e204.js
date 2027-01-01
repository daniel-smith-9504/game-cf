// Adhered fuel uses simulation seconds. Receivers choose how a dose is
// converted to work. Presentation never grants, replaces or expires a dose.
window.EmberwakeFuel=(()=>{
  'use strict';
  const extra=ranks=>.4*ranks;
  const policy=Object.freeze({
    // Nearest surviving face per jet, summed jets at one seat, grouped
    // continuous exposure, or one peak per seat (existing shared raid).
    face:'face', sum:'sum', zone:'zone', peak:'peak'
  });

  // A stream's packet counter is local to that stream. Interleaved packets
  // must neither reset the first-deposit allowance nor erase its neighbours.
  function feedOil(m,batch,amount,interval,ranks,residue,factor){
    const streams=m.streams??=new WeakMap();
    let receipt=streams.get(batch);
    const first=!receipt;
    if(first)streams.set(batch,receipt={volume:0});
    else if(receipt.packet===batch.packet)return;
    receipt.packet=batch.packet;
    m.batch=batch;
    m.damageFactor=factor;
    receipt.volume+=amount;
    m.r=Math.max(m.r,.57*Math.sqrt(receipt.volume));
    const added=extra(ranks);
    m.oil=Math.min(2.2+added,m.oil+interval+(first?residue+added:0));
    m.heat=Math.max(m.heat,.28);
  }
  function oilPower(m,dt,wet){
    m.submerged=wet?(m.submerged||0)+dt:0;
    m.oil=m.submerged>.13?0:Math.max(0,m.oil-dt);
    m.touch=Math.max(0,(m.touch||0)-dt);
    const power=wet?0:m.oil?1:m.touch?.32:0;
    m.heat=Math.max(0,Math.min(1,m.heat+dt*(power?1.72*power:wet?-2:-.58)));
    return power;
  }
  function heatRate(material,plate,iron,heavy,hotSide){
    const layers=Math.max(0,iron-1);
    let rate=plate?material.heatPlateRate/(1+.32*layers):material.heatPartRate/(1+.48*layers);
    if(heavy)rate=Math.max(rate,.58/(1+.07*layers));
    if(hotSide)rate=Math.min(rate*2.2,Math.max(1.15/(1+.52*layers),heavy?.72/(1+.07*layers):0));
    return rate;
  }

  function attach(list,boss,contact,local,mode,nozzle,site,force,ranks,anchorFor,visual,facePresent){
    const source=mode===policy.zone&&!visual?nozzle:null;
    const emitter=mode===policy.face&&!visual?nozzle:null;
    const surface=emitter&&contact.bed?contact.bed:contact;
    let patch=list.find(p=>p.boss===boss&&p.contact.object===contact.object&&
      p.source===source&&p.site?.zone===site?.zone&&p.emitter===emitter&&
      p.surface===surface.object&&p.local.distanceToSquared(local)<.9**2&&
      // A just-deleted triangle must not take the next jet to a new surface
      // with it when the stale patch is purged later in this same step.
      (!emitter||p.index===surface.object.geometry.index||facePresent(p)));
    if(!patch){
      // Cosmetic playback is bounded separately. Physical patches expire with
      // their own fuel, water contact, removed faces or a change of encounter.
      if(visual&&list.length>=40)list.shift();
      const anchor=!site&&surface.object.geometry?.attributes?.normal?
        anchorFor(surface,surface===contact?local:undefined):null;
      patch={boss,contact,local,visual,source,site,emitter,surface:surface.object,
        index:emitter?surface.object.geometry.index:null,anchor,since:0,seed:local.x+local.z,force:0,life:0};
      list.push(patch);
    }else if(site){
      patch.site=site;patch.local=local;patch.contact=contact;
    }
    const life=.65+extra(ranks);
    patch.life=Math.max(patch.life,life);
    patch.force=Math.max(patch.force,force);
    if(mode===policy.sum&&!visual){
      const fires=patch.nozzles??=new Map();
      let fire=fires.get(nozzle);
      if(!fire)fires.set(nozzle,fire={life:0,force:0});
      fire.life=Math.max(life,fire.life);
      fire.force=Math.max(force,fire.force);
    }
    return patch;
  }

  // Age every source on the same clock, even between .16 s damage ticks.
  // A late, long-lived jet cannot extend another nozzle's contribution.
  function advance(patch,dt){
    const duration=Math.min(dt,patch.life);
    patch.life-=dt;
    if(patch.nozzles){
      patch.force=0;
      for(const [source,fire] of patch.nozzles){
        if((fire.life-=dt)>0)patch.force+=fire.force;
        else patch.nozzles.delete(source);
      }
    }
    return patch.site?duration:patch.life>0?dt:0;
  }
  function deliver(patch,point,duration,dt,secondsScale,damage,burning){
    if(patch.visual)return;
    if(patch.source){
      burning.push({site:patch.site,source:patch.source,duration:duration/secondsScale,width:patch.force/.9*damage});
    }else if((patch.since-=dt)<=0&&patch.force>0){
      patch.since+=.16;
      const contact={...patch.contact,point};
      if(patch.emitter&&contact.bed)contact.bed={...contact.bed,point};
      patch.boss.hit(contact,{flame:true,force:patch.force*damage,radius:.12,caliber:1});
    }
  }
  return Object.freeze({policy,feedOil,oilPower,heatRate,attach,advance,deliver});
})();
