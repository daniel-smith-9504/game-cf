/* global globalThis */
(() => {
  'use strict';

  const HARPOON = 'harpoon-boat', MINELAYER = 'minelayer';
  const harpoonSpec = Object.freeze({range:35, arc:42, speed:42, guideWait:.10, terminalRange:6,
    turnRate:38, turnLimit:22, holdTime:.20, cableRange:80, cooldown:10, bufferDelay:.65, roomVersion:3});
  const mineSpec = Object.freeze({cycle:3.5, legacyPlaceGap:1,
    arming:1.20, quickArming:.85, fuse:.25, proximity:1.35, contact:.80, deepContact:.86,
    depth:.65, diveRange:12, diveSpeed:2.2, maxDepth:8, minBulletHits:3, attractRange:6,
    repelRange:2.2, repelSpeed:1.35,
    separation:2.5, separationSpeed:.95});

  const arc = harpoonSpec.arc*Math.PI/180, turnRate = harpoonSpec.turnRate*Math.PI/180;
  const turnLimit = harpoonSpec.turnLimit*Math.PI/180;
  const clamp = (value,min,max) => Math.min(max,Math.max(min,value));
  const wrap = yaw => Math.atan2(Math.sin(yaw),Math.cos(yaw));
  const distance = (a,b) => Math.hypot(a.x-b.x,a.z-b.z);
  const applies = id => id===HARPOON||id===MINELAYER;
  const mineLanes=[0,-1,1,-2,2,-3,3];
  const mineViewDelay=125,mineSampleInterval=100,mineViewGap=360;
  const fullTurn=2*Math.PI,mineOrbitSlots=mineLanes.length*4;

  function mineOrbitWaypoint(mine,target,speed,arena){
    const {px,pz,vx,vz,turn,id}=target;
    const velocity=Math.hypot(vx,vz);
    const radius=Math.abs(turn)>=.055?velocity/Math.abs(turn):Infinity;
    if(velocity<2||radius<4||radius>125){mine.orbit=null;return null;}
    const cx=px+vz/turn,cz=pz-vx/turn,direction=Math.sign(turn);
    const previous=mine.orbit;
    if(previous?.id===id&&previous?.direction===direction&&
      Math.abs(Math.hypot(previous.x-cx,previous.z-cz)-radius)<=clamp(radius*.045,1.15,3))return previous;

    const bearing=Math.atan2(px-cx,pz-cz),lap=fullTurn/Math.abs(turn);
    let best=null,score=Infinity;
    for(let slot=mine.lane%mineLanes.length;slot<mineOrbitSlots;slot+=mineLanes.length){
      const heading=fullTurn*slot/mineOrbitSlots;
      const x=cx+radius*Math.sin(heading),z=cz+radius*Math.cos(heading);
      if(Math.hypot(x,z)>arena)continue;
      const travel=Math.hypot(x-mine.point.x,z-mine.point.z)/speed;
      const forward=(heading-bearing)*direction;
      const firstPass=((forward%fullTurn+fullTurn)%fullTurn)/Math.abs(turn);
      const laps=Math.max(0,Math.ceil((travel+.55-firstPass)/lap));
      const arrival=firstPass+laps*lap+.12*travel;
      if(arrival<score){score=arrival;best={id,direction,x,z};}
    }
    return mine.orbit=best;
  }

  function mineNavigation(mine,target,avoid,rank=0,arena=Infinity) {
    const speed=(1+2*clamp(rank,0,2))*.5144;
    const {attractRange,repelRange,repelSpeed}=mineSpec;
    const warning=Boolean(target&&target.gap<attractRange);
    let x=0,z=0;
    if(target){
      x=target.x*speed;z=target.z*speed;
      const velocity=Math.hypot(target.vx,target.vz);
      const orbit=mineOrbitWaypoint(mine,target,speed,arena);
      let waypoint=target.gap>1.1?orbit:null;
      if(!waypoint&&!warning&&velocity>.25){
        const lane=mineLanes[mine.lane%mineLanes.length];
        const row=Math.floor(mine.lane/mineLanes.length)%3;
        const lead=clamp(target.gap/(velocity+speed),1.25,6);
        const time=lead*(1+(row===1?-.30:row===2?.30:0));
        const yaw=clamp(target.turn*time,-1.5,1.5);
        const sin=Math.sin(yaw),cos=Math.cos(yaw);
        const along=yaw?sin/yaw:1,cross=yaw?(1-cos)/yaw:0;
        const vx=target.vx*cos+target.vz*sin,vz=target.vz*cos-target.vx*sin;
        const width=lane*3.5*clamp(velocity/3,0,1);
        const px=target.px+(target.vx*along+target.vz*cross)*time+vz/velocity*width;
        const pz=target.pz+(target.vz*along-target.vx*cross)*time-vx/velocity*width;
        const boundary=Math.min(1,arena/Math.max(.001,Math.hypot(px,pz)));
        waypoint={x:px*boundary,z:pz*boundary};
      }
      if(waypoint){
        x=waypoint.x-mine.point.x;
        z=waypoint.z-mine.point.z;
        const distance=Math.hypot(x,z);
        if(distance){const scale=Math.min(speed,2*distance)/distance;x*=scale;z*=scale;}
      }
    }else mine.orbit=null;
    if(avoid){
      const ox=-avoid.x,oz=-avoid.z;
      const proximity=clamp(1-avoid.gap/repelRange,0,1);
      const movement=Math.hypot(x,z);
      if(!movement){x=ox*repelSpeed*proximity;z=oz*repelSpeed*proximity;}
      else if(x*ox+z*oz<.12*movement){
        const cross=oz*x-ox*z;
        mine.bypass ||= Math.abs(cross)>.08*movement?Math.sign(cross):mine.lane%2?-1:1;
        const outward=.10+.55*proximity,forward=Math.sqrt(1-outward*outward);
        x=movement*(ox*outward+oz*mine.bypass*forward);
        z=movement*(oz*outward-ox*mine.bypass*forward);
      }else mine.bypass=0;
    }else mine.bypass=0;
    const depth=target?.gap<=mineSpec.diveRange?target.depth:mineSpec.depth;
    return {x,z,warning,depth};
  }

  function create(engine) {
    const {T} = engine;
    const harpoons = new Map(), mineTimers = new Map(), mines = new Map(), attached = new Map(), mineLanes = new Map();
    const scratch = new T.Vector3();
    let gesture = null, nextId = 0;

    function chooseHarpoonTarget(owner, muzzle) {
      const heading = engine.heading(owner), registered = engine.marked(owner);
      let best = null;
      for (const target of engine.targets(owner)) {
        const aim = engine.aim(owner,target,muzzle);
        if (!aim) continue;
        const range = distance(aim,muzzle), angle = wrap(Math.atan2(aim.x-muzzle.x,aim.z-muzzle.z)-heading);
        if (range<.1||range>harpoonSpec.range||Math.abs(angle)>arc||engine.obstacle(muzzle,aim)) continue;
        if (target===registered) return {target,aim,range};
        const score = Math.abs(angle);
        if (!best||score<best.score||score===best.score&&range<best.range) best = {target,aim,range,score};
      }
      return best;
    }

    function fire(owner) {
      if (!engine.operational(owner,'harpoon')||harpoons.has(owner)||attached.has(owner)) return false;
      const muzzle = engine.muzzle(owner);
      if (!muzzle) return false;
      const choice = chooseHarpoonTarget(owner,muzzle);
      if (!choice) {
        engine.event('harpoon-unavailable',{owner,reason:'no-anchor'});
        return false;
      }
      const {target,aim} = choice;
      const point = engine.fireMuzzle(owner,aim)??muzzle.clone();
      const range = distance(point,aim);
      const launchYaw = Math.atan2(aim.x-point.x,aim.z-point.z);
      const shot = {id:++nextId,owner,target,phase:'flying',point,age:0,traveled:0,range,
        launchYaw,yaw:launchYaw,fromY:point.y,toY:aim.y,locked:false};
      harpoons.set(owner,shot);
      engine.activation(owner,'harpoon-fire');
      engine.event('harpoon-fire',shot);
      return true;
    }

    function endLine(line, reason) {
      if (line.phase==='attached') {
        engine.releaseLine(line.rig);
        attached.delete(line.owner);
        attached.delete(line.target);
      } else engine.flight?.(line.owner,null);
      harpoons.set(line.owner,{phase:'cooldown',remaining:engine.cooldown(line.owner,harpoonSpec.cooldown)});
      engine.event('harpoon-end',{...line,reason});
    }

    function advanceFlight(shot, dt) {
      const {owner} = shot;
      if (!engine.operational(owner,'harpoon')) { endLine(shot,'launcher');return; }
      if (!shot.locked) {
        const aim = engine.aim(owner,shot.target,shot.point);
        shot.locked = !aim||distance(shot.point,aim)<=harpoonSpec.terminalRange||
          harpoonSpec.range-shot.traveled<=harpoonSpec.terminalRange;
        const guidanceTime = Math.min(dt,Math.max(0,shot.age+dt-harpoonSpec.guideWait));
        if (!shot.locked&&guidanceTime>0) {
          const lead = engine.leadAim(shot.target,shot.point,aim,harpoonSpec.speed);
          const desired = Math.atan2(lead.x-shot.point.x,lead.z-shot.point.z);
          const delta = clamp(wrap(desired-shot.yaw),-turnRate*guidanceTime,turnRate*guidanceTime);
          shot.yaw = shot.launchYaw+clamp(wrap(shot.yaw+delta-shot.launchYaw),-turnLimit,turnLimit);
        }
      }
      const step = Math.min(harpoonSpec.speed*dt,harpoonSpec.range-shot.traveled);
      const nextDistance = shot.traveled+step;
      const u = clamp(nextDistance/shot.range,0,1);
      const next = scratch.set(shot.point.x+Math.sin(shot.yaw)*step,
        shot.fromY+(shot.toY-shot.fromY)*u,
        shot.point.z+Math.cos(shot.yaw)*step);
      const hit = engine.trace(owner,shot.point,next);
      shot.age += dt;
      shot.traveled = nextDistance;
      shot.point.copy(hit?.point??next);
      engine.flight?.(owner,shot.point);
      if (hit) {
        engine.impact(owner,hit);
        const target = hit.target;
        if (target&&!attached.has(owner)&&!attached.has(target)&&engine.operational(owner,'winch')) {
          const rig = engine.attachLine(owner,target,hit);
          if (rig) {
            engine.flight?.(owner,null);
            const line = {id:shot.id,owner,target,rig,phase:'attached',point:rig.b,
              lead:rig.a,age:0,reeling:false};
            attached.set(owner,line);
            attached.set(target,line);
            harpoons.set(owner,line);
            engine.event('harpoon-hook',line);
            engine.activation(owner,'harpoon-hook');
            return;
          }
        }
        endLine({...shot,hitLayer:hit.contact?.layer,hitPart:hit.contact?.object?.name},hit.reason??'impact');
      } else if (nextDistance>=harpoonSpec.range) endLine(shot,'range');
    }

    function advanceLine(line, dt, simulationDt, reelTime) {
      const {owner,rig} = line;
      if (!engine.operational(owner,'winch')) { endLine(line,'equipment');return; }
      line.age += dt;
      const blocked = engine.obstacle(rig.a,rig.b);
      line.reeling = reelTime>0;
      const buffered = rig.buffered;
      const reason = engine.stepLine(rig,dt,line.reeling&&!blocked,{simulationDt,reelDt:blocked?0:reelTime,
        buffer:engine.hasTalent(owner,'放缆缓冲'),apply:!blocked});
      if (rig.buffered&&!buffered) engine.event('harpoon-buffer',line);
      if (reason) endLine(line,reason);
    }

    function countMines(owner) {
      let count = 0;
      for (const mine of mines.values()) if (mine.owner===owner) count++;
      return count;
    }

    function mineDropSite(owner) {
      if (!engine.operational(owner,'mine-rail')) return {reason:'rail'};
      const point = engine.drop(owner);
      return point&&engine.validDrop(owner,point)?{point}:{reason:'terrain'};
    }

    function deploy(owner) {
      const {point,reason} = mineDropSite(owner);
      if (!point) {
        engine.event('mine-unavailable',{owner,reason,remaining:0});
        return false;
      }
      const deep = false;
      const arming = mineSpec.arming;
      const depth = deep?engine.deepMineDepth():mineSpec.depth;
      const mine = {id:++nextId,owner,point:point.clone(),phase:'arming',deep,depth,arming,age:0,damage:0};
      mine.lane=mineLanes.get(owner)??0;
      mineLanes.set(owner,mine.lane+1);
      mine.point.y = engine.seaHeight(point.x,point.z)-depth;
      mines.set(mine.id,mine);
      startMineTimer(owner,true);
      engine.activation(owner);
      engine.event('mine-drop',mine);
      return true;
    }

    function startMineTimer(owner,activated=false) {
      const cycle=engine.mineCycle?.(owner,mineSpec.cycle,activated)??mineSpec.cycle;
      const timer={remaining:cycle,cycle,retry:0};
      mineTimers.set(owner,timer);
      return timer;
    }

    function finishMine(mine, explode, reason) {
      if (!mines.delete(mine.id)) return false;
      if (explode) engine.explode(mine);
      engine.event(explode?'mine-explode':'mine-end',{...mine,reason});
      return true;
    }

    function spreadMines() {
      const {separation, separationSpeed}=mineSpec, buckets=new Map();
      for (const mine of mines.values()) {
        mine.pushX=mine.pushZ=0;
        if (mine.phase==='triggered') continue;
        const column=Math.floor(mine.point.x/separation),row=Math.floor(mine.point.z/separation);
        for (let x=column-1;x<=column+1;x++) for (let z=row-1;z<=row+1;z++) {
          const neighbors=buckets.get(x+','+z);
          if (!neighbors) continue;
          for (const other of neighbors) {
            const dx=mine.point.x-other.point.x,dz=mine.point.z-other.point.z,d=Math.hypot(dx,dz);
            if (d>=separation) continue;
            // A pair dropping at identical coordinates still needs an outward direction.
            const bearing=d?0:(mine.id+other.id)*2.399963;
            const speed=separationSpeed*(1-d/separation);
            const vx=speed*(d?dx/d:Math.sin(bearing)),vz=speed*(d?dz/d:Math.cos(bearing));
            mine.pushX+=vx;mine.pushZ+=vz;
            other.pushX-=vx;other.pushZ-=vz;
          }
        }
        const key=column+','+row;
        const bucket=buckets.get(key);
        if(bucket)bucket.push(mine);
        else buckets.set(key,[mine]);
      }
    }

    function advanceMine(mine, dt, hulls) {
      mine.age += dt;
      mine.point.y = engine.seaHeight(mine.point.x,mine.point.z)-mine.depth;
      if (mine.phase==='triggered') {
        mine.fuse -= dt;
        if (mine.fuse<=1e-8) finishMine(mine,true,'trigger');
        return;
      }
      if (mine.phase==='arming'&&mine.age>=mine.arming) {
        mine.phase = 'armed';
        engine.event('mine-arm',mine);
      }
      const contact=engine.mineContact;
      const target = mine.phase==='armed'&&(contact?contact(mine):engine.mineEnemy(mine,mineSpec.proximity));
      if (!target) {
        const drift=engine.mineDrift?.(mine,hulls);
        const depth=drift?.depth??(mine.deep?.94:mineSpec.depth);
        const dive=mineSpec.diveSpeed*dt;
        mine.depth+=clamp(depth-mine.depth,-dive,dive);
        mine.point.y=engine.seaHeight(mine.point.x,mine.point.z)-mine.depth;
        const warn=drift?.warning&&!mine.warning;
        mine.warning=Boolean(drift?.warning);
        if (warn) engine.event('mine-warning',mine);
        const pushSpeed=Math.hypot(mine.pushX,mine.pushZ);
        if (drift||pushSpeed) {
          const limit=pushSpeed>mineSpec.separationSpeed?mineSpec.separationSpeed/pushSpeed:1;
          const vx=(drift?.x??0)+mine.pushX*limit,vz=(drift?.z??0)+mine.pushZ*limit;
          const x=mine.point.x+vx*dt,z=mine.point.z+vz*dt;
          if (engine.clearMineWater?.(x,z)!==false)mine.point.set(x,engine.seaHeight(x,z)-mine.depth,z);
        }
        return;
      }
      mine.phase = 'triggered';
      mine.target = target;
      mine.warning = false;
      mine.fuse = contact?0:mineSpec.fuse;
      engine.event('mine-trigger',mine);
      if (contact) finishMine(mine,true,'trigger');
    }

    function hitMine(id, source, bullet=false) {
      const mine = mines.get(id);
      if (!mine||!engine.hostile(source,mine.owner)) return false;
      mine.damage += bullet?1:mineSpec.minBulletHits;
      if (mine.phase==='triggered'||mine.damage>=mineSpec.minBulletHits)
        finishMine(mine,mine.phase!=='arming','shot');
      return true;
    }

    function skillPress(owner, id, input) {
      if (gesture||id!==HARPOON) return false;
      const line = harpoons.get(owner);
      gesture = {owner,id,input,time:0,line:line?.phase==='attached'?line:null,ready:!line};
      return true;
    }

    function skillRelease(input, commit=true) {
      if (gesture?.input!==input) return false;
      const {owner,time,line,ready} = gesture;
      gesture = null;
      if (line) line.reeling = false;
      if (!commit) return false;
      if (line&&harpoons.get(owner)===line&&time<harpoonSpec.holdTime) { endLine(line,'release');return true; }
      return ready&&fire(owner);
    }

    function cancelGesture() {
      if (gesture?.line) gesture.line.reeling = false;
      gesture = null;
    }

    function step(dt, simulationDt=dt, mineOwner=null) {
      if (!(dt>0)) return;
      let reelTime = 0;
      if (gesture) {
        const before = gesture.time;
        gesture.time += dt;
        reelTime = clamp(gesture.time-Math.max(before,harpoonSpec.holdTime),0,dt);
      }
      for (const [owner,entry] of harpoons) {
        if (entry.phase==='cooldown') {
          entry.remaining -= dt;
          if (entry.remaining<=0) harpoons.delete(owner);
        } else if (entry.phase==='flying') advanceFlight(entry,dt);
        else advanceLine(entry,dt,simulationDt,gesture?.line===entry?reelTime:0);
      }
      if (mineOwner) {
        let timer=mineTimers.get(mineOwner);
        if (!timer) timer=startMineTimer(mineOwner);
        timer.remaining=Math.max(0,timer.remaining-dt);
        timer.retry-=dt;
        if (timer.remaining<=1e-8&&timer.retry<=0&&engine.operational(mineOwner,'mine-rail')) {
          if (!deploy(mineOwner)) timer.retry=.25;
        }
      }
      if (mines.size) {
        spreadMines();
        const hulls=new Map();
        for (const mine of mines.values()) advanceMine(mine,dt,hulls);
      }
    }

    function resetMineCycle(owner) {
      mineTimers.delete(owner);
    }

    function reset() {
      cancelGesture();
      for (const line of harpoons.values()) if (line.phase!=='cooldown') {
        if (line.rig) engine.releaseLine(line.rig);
        else engine.flight?.(line.owner,null);
        engine.event('harpoon-end',{...line,reason:'reset'});
      }
      for (const mine of mines.values()) engine.event('mine-end',{...mine,reason:'reset'});
      harpoons.clear();
      attached.clear();
      mineTimers.clear();
      mineLanes.clear();
      mines.clear();
    }

    function read(owner, id) {
      if (id===MINELAYER) {
        const timer=mineTimers.get(owner),cycle=timer?.cycle??engine.mineCycle?.(owner,mineSpec.cycle,false)??mineSpec.cycle;
        const remaining=timer?.remaining??cycle;
        return {phase:'mines',remaining,cycle,field:countMines(owner),
          ready:remaining<=1e-8&&engine.operational(owner,'mine-rail')};
      }
      const entry = harpoons.get(owner);
      const ready = !entry&&engine.operational(owner,'harpoon')&&!attached.has(owner);
      return {phase:entry?.phase??'ready',ready,remaining:Math.max(0,entry?.remaining??0),
        length:entry?.rig?.length??0,tension:entry?.rig?.tension??0,overload:entry?.rig?.overload??0,
        reeling:entry?.reeling??false,aiming:gesture?.owner===owner&&gesture.ready};
    }

    return {step,reset,fire,deploy,resetMineCycle,hitMine,skillPress,skillRelease,cancelGesture,read,
      aimPreview(owner){const muzzle=engine.muzzle(owner);return muzzle&&chooseHarpoonTarget(owner,muzzle);},
      liveHarpoons:()=>harpoons.values(),liveMines:()=>mines.values()};
  }

  function ranked(engine, match, number, seat) {
    const lines = new Map(), mines = new Map(), pending = new Map();
    let state, receivedAt, seq = 0, applied = 0, ackSent = 0, gesture;
    let pendingMine=0,nextMineAttempt=0;
    let mineViewAt,previousViewFrame,mineViewEpoch=0;
    const elapsed = () => state ? state.elapsed+engine.now()-receivedAt : 0;
    function mineViewTime(){
      const now=engine.now(),desired=elapsed()-mineViewDelay;
      const step=now-previousViewFrame;
      previousViewFrame=now;
      if(mineViewAt===undefined||step>mineViewGap||Math.abs(desired-mineViewAt)>mineViewGap){
        mineViewAt=desired;
      }else{
        // Keep packet delay jitter away from the playback clock.
        mineViewAt+=step+clamp(desired-mineViewAt-step,-step*.15,step*.15);
      }
      return mineViewAt;
    }
    function recordMineView(mine,at){
      const {x,z}=mine.point,depth=mine.depth;
      const sample={x,z,depth,at};
      const path=mine.viewPath;
      const last=path?.at(-1);
      if(!last||mine.viewEpoch!==mineViewEpoch){
        mine.viewEpoch=mineViewEpoch;
        mine.viewPath=[sample];
      }else if(at>last.at&&(last.x!==x||last.z!==z||last.depth!==depth)){
        // A stationary stretch should hold, even when the server only sent
        // a packet once the mine began moving again.
        if(at-last.at>mineSampleInterval*1.6)path.push({...last,at:at-mineSampleInterval});
        path.push(sample);
        if(path.length>8)path.splice(0,path.length-8);
      }
    }
    function mineViewPose(mine,time,out){
      const path=mine.viewPath;
      while(path.length>1&&path[1].at<=time)path.shift();
      const [a,b]=path;
      const t=b?clamp((time-a.at)/(b.at-a.at),0,1):0;
      out.x=a.x+((b?.x??a.x)-a.x)*t;
      out.z=a.z+((b?.z??a.z)-a.z)*t;
      return a.depth+((b?.depth??a.depth)-a.depth)*t;
    }
    function send(op, data) {
      if (!state||!engine.connected()) return false;
      engine.send({match,number,seq:++seq,op,data});
      return true;
    }
    function request(op, id, data={}) {
      const key = op+':'+id;
      if (elapsed()<(pending.get(key)??0)) return false;
      if (!send(op,{id,...data})) return false;
      pending.set(key,elapsed()+170);
      return true;
    }
    function cancelGesture() {
      if (gesture?.reeling) send('reel',{id:gesture.line,active:false});
      gesture = null;
    }
    function reset() {
      gesture = null;
      for (const line of lines.values()) engine.retire(line);
      lines.clear();
      mines.clear();
      pending.clear();
      pendingMine=nextMineAttempt=0;
      mineViewAt=undefined;
    }
    function receive(msg) {
      if (msg.match!==match||msg.number!==number||state&&msg.revision<state.revision) return;
      const first = !state;
      const previous = state?.revision ?? -1;
      const retired = new Map();
      state = msg;
      receivedAt = engine.now();
      seq = Math.max(seq,msg.sequence);
      if (msg.sequence>=pendingMine) pendingMine=0;
      applied = Math.max(applied,msg.effectsThrough);
      for (const [key,until] of pending) if (until<=msg.elapsed) pending.delete(key);
      for (const item of msg.harpoons) {
        let line = lines.get(item.id);
        if (!line) {
          line = {id:item.id,owner:engine.hull(item.owner),target:engine.hull(item.target),phase:'flying',
            point:engine.point(item.point),segment:0,path:[]};
          if (!line.owner||!item.aim) continue;
          lines.set(line.id,line);
          if (item.state==='flying') {
            engine.event('harpoon-fire',line);
            if (item.owner===seat&&!first) engine.activation(line.owner,'harpoon-fire');
          }
        }
        const attached = item.state==='attached'&&line.phase!=='attached';
        if (attached) {
          engine.flight(line.owner,null);
          if (item.owner===seat&&!first) engine.activation(line.owner,'harpoon-hook');
        }
        if (item.buffered&&!line.wire?.buffered&&line.rig)engine.event('harpoon-buffer',line);
        if (line.wire?.length!==item.length||line.wire?.lengthAt!==item.lengthAt) line.rebase=true;
        line.wire = item;
        line.target = engine.hull(item.target);
        line.phase = item.state;
        line.reeling = Boolean(item.reeling);
        if (item.path) {
          if (!item.pathFrom) line.path=item.path.slice();
          else if(item.pathFrom===line.path.length) line.path.push(...item.path);
        }
      }
      for (const [id,line] of lines) {
        if (msg.harpoons.some(item=>item.id===id)) continue;
        engine.retire(line);
        retired.set(id,line);
        lines.delete(id);
      }
      for (const item of msg.mines) {
        let mine = mines.get(item.id);
        const phase = item.state==='fused'?'triggered':item.state==='unarmed'?'arming':'armed';
        const was = mine?.phase;
        if (!mine) {
          mine = {id:item.id,owner:engine.hull(item.owner),point:engine.point(item.point),deep:item.deep,
            depth:item.deep?.94:mineSpec.depth,age:0,phase};
          mines.set(item.id,mine);
          if (mine.owner) {
            engine.event('mine-drop',mine);
            if (item.owner===seat&&item.activation&&!first) engine.activation(mine.owner);
          }
        }
        mine.phase = phase;
        mine.depth=Number.isFinite(item.depth)?clamp(item.depth,mineSpec.depth,mineSpec.maxDepth):item.deep?.94:mineSpec.depth;
        mine.age = Math.max(0,(msg.elapsed-item.started)/1000);
        mine.point.set(...item.point);
        mine.point.y = engine.seaHeight(mine.point.x,mine.point.z)-mine.depth;
        recordMineView(mine,msg.elapsed);
        if (was&&was!==phase&&mine.owner) engine.event(phase==='triggered'?'mine-trigger':'mine-arm',mine);
      }
      for (const [id] of mines) if (!msg.mines.some(item=>item.id===id)) mines.delete(id);
      for (const end of msg.ends) {
        if (end.revision<=previous||first&&msg.elapsed-end.at>400) continue;
        const owner=engine.hull(end.owner);
        if (end.type==='mine'&&end.reason==='blast') engine.blast(end,owner,false);
        else if (owner) {
          const line=retired.get(end.id);
          engine.event(end.type+'-end',{...line,id:end.id,owner,reason:end.reason==='expired'&&line?.rig?'time':end.reason});
        }
      }
      for (const effect of msg.effects) if (effect.effect>applied) {
        engine.effect(effect);
        applied=effect.effect;
      }
      if (msg.strikes?.length) engine.stopShots(msg.strikes);
      if (applied>msg.effectsThrough&&applied!==ackSent&&send('ack',{through:applied})) ackSent=applied;
    }
    function reconnect() {
      ackSent = 0;
      gesture = null;
      pending.clear();
      pendingMine=nextMineAttempt=0;
      mineViewEpoch++;
      mineViewAt=undefined;
    }
    function step(dt, simulationDt, mineOwner=null) {
      if (!state||dt<=0) return;
      const now = elapsed();
      if (gesture?.line&&!gesture.reeling&&(gesture.time+=dt)>=harpoonSpec.holdTime)
        gesture.reeling=send('reel',{id:gesture.line,active:true});
      for (const line of lines.values()) {
        const item=line.wire;
        if (line.phase==='flying') {
          const path=line.path;
          while (!line.stopped&&line.segment+1<path.length) {
            const from=engine.point(path[line.segment]),to=engine.point(path[line.segment+1]);
            const hit=engine.trace(line,from,to);
            if (hit) {
              line.point.copy(hit.point);
              if (!hit.anchor||request('hook',line.id,hit.anchor)) line.stopped=true;
              break;
            }
            line.segment++;
            line.point.copy(to);
          }
          if(line.stopped)engine.flight(line.owner,null);
          else if(path.length>1){
            // Follow the confirmed path with one bundle of interpolation time.
            // Collision sweeps still consume every exact confirmed segment.
            const view=clamp((now-item.started-60)/20,0,path.length-1);
            const segment=Math.floor(view);
            const point=engine.point(path[segment]);
            if(segment+1<path.length)point.lerp(engine.point(path[segment+1]),view-segment);
            engine.flight(line.owner,point);
          }
        } else {
          if (!line.rig&&line.target) {
            line.rig=engine.attach(line,item);
            if (line.rig) {
              line.point=line.rig.b;
              line.lead=line.rig.a;
              engine.event('harpoon-hook',line);
            }
          }
          if (!line.rig) {
            if (item.target===seat&&now-item.attached>280) request('break',line.id);
            continue;
          }
          const rig=line.rig;
          if (line.rebase) {
            rig.length=item.length;
            line.rebase=false;
          }
          rig.buffered=item.buffered;
          const reason=engine.stepLine(line,dt,simulationDt);
          if (reason&&(item.owner===seat||item.target===seat)) request('break',line.id,{reason});
          if (item.owner!==seat||reason) continue;
          if (rig.buffered&&!item.buffered) request('buffer',line.id);
          else if (item.reeling&&rig.length<item.length-.055&&now-(line.lengthAt??0)>=110) {
            line.lengthAt=now;
            request('length',line.id,{length:Math.max(rig.length,item.length-2.4*Math.max(0,now-item.lengthAt-35)/1000)});
          }
        }
      }
      for (const mine of mines.values()) {
        mine.age+=dt;
        mine.point.y=engine.seaHeight(mine.point.x,mine.point.z)-mine.depth;
        if (mine.phase==='armed'&&mine.owner&&engine.mineEnemy(mine)) request('trigger',mine.id);
      }
      if (mineOwner&&mineOwner===engine.hull(seat)&&!pendingMine&&now>=nextMineAttempt&&read(mineOwner,MINELAYER).ready) {
        nextMineAttempt=now+250;
        const order=engine.drop(mineOwner);
        if (order&&send('place',order)) pendingMine=seq;
        else if (!order) engine.event('mine-unavailable',{owner:mineOwner,reason:'terrain',remaining:0});
      }
    }
    function read(owner,id) {
      const own = owner===engine.hull(seat), time = elapsed();
      const field = [...mines.values()].filter(mine=>mine.owner===owner).length;
      if (id===MINELAYER) {
        // The room already stores an accepted drop timestamp as nextPlace
        // minus its legacy placement gap. This also survives reconnects.
        const last=own&&state?.nextPlace?state.nextPlace/1000-mineSpec.legacyPlaceGap:0;
        const cycle=(own&&state?.mineCycle?state.mineCycle/1000:mineSpec.cycle);
        const remaining=Math.max(0,own&&state?.mineCycle?(state.nextPlace-time)/1000:cycle+last-time/1000);
        return {phase:'mines',remaining,cycle,field,ready:own&&!!state&&engine.connected()&&
          !pendingMine&&remaining<=1e-8&&engine.ready(owner)};
      }
      const line = [...lines.values()].find(line=>line.owner===owner);
      const remaining=Math.max(0,((state?.cooldown??time)-time)/1000);
      return {phase:line?.phase??(remaining?'cooldown':'ready'),remaining,ready:own&&!!state&&!line&&!remaining&&
        engine.ready(owner)&&![...lines.values()].some(line=>line.phase==='attached'&&line.target===owner),
        aiming:gesture?.owner===owner&&!gesture.line,length:line?.rig?.length??0,tension:line?.rig?.tension??0,
        overload:line?.rig?.overload??0,reeling:line?.reeling??false};
    }
    function skillPress(owner,id,input) {
      if (id!==HARPOON||gesture||!state||!engine.connected()) return false;
      const line=[...lines.values()].find(line=>line.phase==='attached'&&line.owner===owner);
      if (!line&&!read(owner,id).ready) return false;
      gesture={line:line?.id,owner,id,input,time:0,reeling:false};
      return true;
    }
    function skillRelease(input,commit=true) {
      if (gesture?.input!==input) return false;
      const {owner,time,line}=gesture;
      cancelGesture();
      if (!commit) return false;
      if (line) return time<harpoonSpec.holdTime&&send('release',{id:line});
      const order=engine.launch(owner);
      return order&&send('launch',order);
    }
    return {receive,reconnect,step,reset,skillPress,skillRelease,cancelGesture,read,mineViewTime,mineViewPose,
      aimPreview:engine.aimPreview,
      hitMine(id,source,bullet,shot){return source===engine.hull(seat)&&!!shot&&send('mine-hit',{id,shot,bullet});},
      liveHarpoons:()=>lines.values(),liveMines:()=>mines.values()};
  }

  globalThis.EmberwakeUtilityBoat = Object.freeze({create,ranked,applies,harpoonSpec,mineSpec,mineNavigation});
})();
