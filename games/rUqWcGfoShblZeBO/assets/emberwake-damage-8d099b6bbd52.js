// Physical properties in existing game units. No renderer, encounter or loadout dependencies.
window.EmberwakeDamage=(()=>{
  'use strict';
  const t=EmberwakeImpactTuning;
  const wood=Object.freeze({id:'wood',...t.wood,
    heatLoss:loss=>Math.min(t.wood.heatLimit,t.wood.heatLossRate*loss)});
  const steel=Object.freeze({id:'steel',...t.steel,
    heatLoss:(loss,heat)=>Math.min(t.steel.heatLimit,t.steel.heatLossRate*loss+t.steel.hotLoss*heat*Math.min(1,loss*3))});
  const muscle=Object.freeze({id:'muscle',...t.muscle});
  const membrane=Object.freeze({id:'membrane',sawWear:muscle.sawWear,...t.membrane});
  const shell=Object.freeze({id:'shell',...t.shell});
  const materials=Object.freeze({wood,steel,muscle,shell,membrane});
  const material=id=>materials[id],plate=metal=>metal?steel:wood;
  const families=new Map();
  for(const [name,kinds] of [
    ['heat',['flame','fuel','burn']],['blast',['blast','explosive','torpedo','mine','keelTear']],
    ['cut',['chain','chainSlot','saw','blade','bowBlade','wire','dorsal','tooth','toothSide']],
    ['ram',['ram','collision','crush','scrape','flail']]
  ])for(const kind of kinds)families.set(kind,name);
  const family=kind=>families.get(kind)??'projectile';
  // Preserve the physical law (e.g. a mine is a blast) independently
  // of the input that supplied its work. Never infer a tool from a build.
  function inputKey(kind,shot,keel=false){
    if(shot?.swell||shot?.tentacle)return null;
    if(shot?.utilityMine||shot?.utilityMineOwner)return 'mine';
    if(shot?.harpoon)return 'harpoon';
    if(shot?.bullet||shot?.machineGun)return 'machine';
    if(kind==='blade')return keel?'teeth':'bowBlade';
    if(kind==='tooth'||kind==='toothSide'||kind==='teeth')return 'teeth';
    if(kind==='chainSlot')return 'chain';
    if(family(kind)==='heat')return 'flame';
    return Object.hasOwn(t.weapon,kind)?kind:null;
  }
  function shipWork(kind,shot){
    const key=inputKey(kind,shot);
    return key?t.shipWeapon[key]:1;
  }
  function roundKey(shell){return inputKey(shotKind(shell),shell)}
  function roundWork(group,shell){
    return group.userData.shipBoss?shipWork(shotKind(shell),shell):1;
  }
  function hullWork(group,kind){
    return group.userData.shipBoss?shipWork(kind):1;
  }
  // A tool supplies finite edge segments in world space. The target supplies
  // surviving meshes, not the volumes used for steering or separation.
  function traceEdge(ray,from,to,meshes,accept,opposite=null){
    const dir=ray.ray.direction.subVectors(to,from);
    ray.far=dir.length();
    if(ray.far<1e-6)return;
    ray.ray.origin.copy(from);dir.normalize();
    const hits=Array.isArray(meshes)?ray.intersectObjects(meshes,false):ray.intersectObject(meshes,false);
    const hit=accept?hits.find(accept):hits[0];
    if(hit)hit.incoming=dir.clone();
    // Only for double-sided surfaces. The farthest surviving face is
    // the first seen from the opposite eye. Keep the same tie order.
    if(hit&&opposite){
      let i=hits.length-1;
      while(i>0&&accept&&!accept(hits[i]))i--;
      let last=hits[i];
      while(i>0&&hits[i-1].distance===last.distance){
        i--;
        if(!accept||accept(hits[i]))last=hits[i];
      }
      if(hit!==last)opposite.hit={...last,distance:ray.far-last.distance,incoming:dir.clone().negate()};
    }
    return hit;
  }
  function traceEdges(ray,paths,meshes,accept){
    if(!meshes.length)return;
    for(const [from,to] of paths){
      const hit=traceEdge(ray,from,to,meshes,accept);
      if(hit)return hit;
    }
  }
  // A point can enter by thrust or feed along an already engaged edge.
  // Neither elapsed time nor motion through empty space buys a cut.
  function edgeWork(pass,advance,closing,dt){
    const pierce=!pass.struck&&closing>.48;
    pass.travel=Math.max(0,pass.travel+advance);
    if(!pierce&&(advance<=0||pass.travel<.31))return;
    const speed=pierce?closing:advance/dt;
    pass.travel=pierce?0:pass.travel%.31;
    pass.struck=true;
    return {pierce,speed,force:Math.min(24,12+speed*(pierce?8:2.5))};
  }
  // The iron skin is a facing on a timber plate. Interpolate between
  // the existing wood and solid steel reactions at the full 12 mm gauge.
  // Unplated metal parts and receivers without a plate gauge stay solid.
  function dorsalWear(metal,mm){
    if(!metal)return .045;
    if(mm==null||mm>=12)return .48;
    return .045+(.48-.045)*Math.max(0,mm)/12;
  }
  // Common roll integration. Hulls supply the remaining waterplane, load
  // and any external support (ballast, airbag or a neighbouring socket).
  const surfaceArm=(roll,limit)=>Math.max(-.5,Math.min(1,1-(Math.abs(roll)/limit)**3));
  const righting=(ratio,water,damage,stability,balance=1)=>
    Math.max(.16,Math.min(2.2,(.72+ratio)*(1-water*.85-damage*.35)*stability/balance));
  const rollLimit=(ratio,water,damage,stability,balance=1)=>
    Math.max(.40,Math.min(1.55,.8+ratio*.95-water*.68-damage*.27+(1/balance-1)*.16+(stability-1)*.34));
  const rollVelocity=(rate,moment,frequency,damping,dt)=>
    (rate+moment*frequency**2*dt)*Math.exp(-damping*dt);
  const overturnAngle=limit=>Math.max(1.48,limit+.20);
  function overturn(motion,angle,dt,recovery=true,seconds=1.15){
    const heel=Math.abs(motion.roll),beyond=heel>angle;
    if(recovery){
      const step=Math.PI/36,reference=motion.overturnRecoveryAngle;
      const hold=beyond||(reference!==undefined&&heel>angle-step);
      const recovering=reference!==undefined&&reference-heel>=step;
      motion.overturnRecoveryAngle=hold?(recovering||reference===undefined?heel:reference):undefined;
      if(!hold||recovering)motion.overturnTime=0;
      else if(beyond)motion.overturnTime=(motion.overturnTime??0)+dt;
    }else{
      const count=beyond&&motion.rollRate*Math.sign(motion.roll)>=-.04;
      motion.overturnTime=count?(motion.overturnTime??0)+dt:0;
    }
    return beyond&&motion.overturnTime+1e-8>=seconds;
  }
  // The caller supplies the existing campaign allowance for bottom cuts.
  function crushLimit(kind,metal,thickness,tube,wear,thermal,reinforced,tempered,bottomCut){
    const m=plate(metal);
    const steelLimit=bottomCut?17+.60*thickness:kind==='flail'?27+3*(thickness||3):m.crushResistance+(thickness||3);
    return (tube?12:metal?steelLimit:kind==='ram'?8:m.crushResistance)*
      (1-(bottomCut?.85:.35)*wear)*(reinforced?.8:1)*thermal*(tempered?.72:1);
  }
  // Capacity and signed loads use the same reference frame for every hull.
  // All coordinates are in physical hull axes, measured from the keel.
  // Retain all three moments even when two opposed forces cancel exactly.
  function pointLoad(pulls,z,x,y,arm,lateral,vertical,axial,radius=0){
    let bin=pulls.at(-1);
    if(!bin||bin.z!==z||bin.radius!==radius){
      bin={z,radius,axial:0,lateral:0,vertical:0,moment:0,pitch:0,twist:0};
      pulls.push(bin);
    }
    bin.axial+=axial;bin.lateral+=lateral;bin.vertical+=vertical;
    bin.moment+=lateral*arm-axial*x;
    bin.pitch+=axial*y-vertical*arm;
    bin.twist+=vertical*x-lateral*y;
    return bin;
  }
  function sectionOverload(plan,z,section,loads,impact,pulls){
    const {area,firstX,firstY,secondX,secondY,left,right,low,high}=section;
    if(!area)return Infinity;
    const x=firstX/area,y=firstY/area;
    const verticalModulus=(secondY-firstY*y)/Math.max(high-y,y-low);
    const lateralModulus=(secondX-firstX*x)/Math.max(right-x,x-left);
    const grip=1+(plan.framing??0)*.28;
    const {low:aftEnd,high:bowEnd,mass,span,scale,stations}=loads;
    const t=(z-aftEnd)/(bowEnd-aftEnd),coupledMass=mass*t*(1-t),arm=span*.25;
    let load=0,bend=0;
    for(const s of stations)if(s.z<z){
      load+=s.force;bend+=s.force*(z-s.z)*scale.z;
    }
    // Retain the existing still-water scantling load. Superpose the unbalanced
    // weight/buoyancy and the impulse transferred between the two sides.
    const heave=coupledMass*.065;
    const near=impact?Math.max(0,1-Math.abs(z-impact.z)/impact.reach):0;
    const blow=near*Math.min(coupledMass*.46,impact?.force*.015||0);
    const vertical=blow*Math.abs(impact?.direction.y??0);
    let axial=0,lateral=0,torque=0,lift=0,pitch=0,twist=0;
    if(pulls)for(const p of pulls){
      const share=(p.radius?Math.max(0,Math.min(1,.5+(z-p.z)/(2*p.radius))):p.z<z?1:0)-t;
      axial+=share*p.axial;
      if(p.twist==null){
        lateral+=share*p.lateral;
        torque+=share*(p.moment-p.lateral*z*scale.z+p.axial*x);
        continue;
      }
      // Remove rigid translation and rotation. Integrate the corresponding
      // linear inertia distribution up to the section, not a point support.
      const mid=(aftEnd+bowEnd)*.5*scale.z,at=t+share;
      const yaw0=p.moment-p.lateral*mid+p.axial*x,tilt0=p.pitch+p.vertical*mid-p.axial*y;
      const gradient=6*t*(1-t)/span,curve=t*t*(3-2*t);
      const lever=t*t*span*.5-at*(z*scale.z-mid);
      lateral+=share*p.lateral+gradient*yaw0;
      lift+=share*p.vertical-gradient*tilt0;
      torque+=(at-curve)*yaw0+p.lateral*lever;
      pitch+=(at-curve)*tilt0-p.vertical*lever;
      twist+=share*(p.twist-p.vertical*x+p.lateral*y);
    }
    axial=Math.abs(axial)+blow*Math.abs(impact?.direction.z??0);
    const transverse=blow*Math.abs(impact?.direction.x??0);
    const shear=Math.hypot(heave+Math.abs(load*.32+lift)+vertical,Math.abs(lateral)+transverse,axial)/(area*12*grip);
    const verticalBend=(heave*arm+Math.abs(bend*.32+pitch)+vertical*arm*.5)/(Math.max(1e-8,verticalModulus)*24*grip);
    const lateralBend=(Math.abs(torque)+transverse*arm*.5)/(Math.max(1e-8,lateralModulus)*24*grip);
    if(!twist)return Math.hypot(shear,verticalBend,lateralBend);
    // Polar section modulus of the surviving stock. An open ring has
    // lost its closed shear path, even when both gunwales are still there.
    const radius=Math.hypot(Math.max(high-y,y-low),Math.max(right-x,x-left));
    const polar=(secondY-firstY*y+secondX-firstX*x)/Math.max(1e-8,radius);
    const continuity=section.whole?Math.min(1,section.skin/section.whole):1;
    const torsion=twist/(Math.max(1e-8,polar)*12*grip*Math.max(.1,continuity));
    return Math.hypot(shear,verticalBend,lateralBend,torsion);
  }
  // Fractions refer to remaining local stock. The caller owns the single
  // persistent field (plate, anatomical cell, organ or load-bearing member).
  function absorb(remaining,work,resistance=1){
    return remaining>0&&work>0&&resistance>0?Math.min(remaining,work/resistance):0;
  }
  function spend(loss,key,work,capacity,limit=capacity){
    const prior=loss[key]??0,delta=absorb(capacity-prior,Math.min(limit,work));
    if(delta>0)loss[key]=prior+delta;
    return delta;
  }
  function failed(lost,total,threshold=1){return total>0&&lost>=threshold*total}
  // Traverse a ring of physically contiguous regions from the contact side.
  // Never wrap through the back to debit a remote surviving region.
  function rim(stock,at,side){
    if(stock[at]>0)return at;
    const n=stock.length;
    for(let d=1;d*2<n;d++){
      const a=(at+d*side+n)%n,b=(at-d*side+n)%n;
      if(stock[a]>0)return a;
      if(stock[b]>0)return b;
    }
    return -1;
  }
  // Some wound solvers use 'shot' for both calibres. Their surface events still
  // identify machine rounds from the original projectile.
  function shotKind(s,splitMachine=false){
    return s.flame?'fuel':splitMachine&&s.machineGun?'machine':s.torpedo?'torpedo':
      s.explosive?'explosive':s.ricochet?'ricochet':'shot';
  }

  // One contact can have several physical effects. The contact solver supplies the
  // angle, effective material and support. Never sample target type or weapon count.
  function impactAngle(iron,incidence,skip){
    if(skip)return .08+.92*incidence**2;
    const m=plate(iron);
    return m.incidence+m.angleGain*incidence;
  }
  function projectileCost(iron,backing,thermal,wear,fatigue,plated,belt,woodBase){
    const k=iron?(28+1.8*iron)*Math.max(.8,Math.min(1.65,backing)):
      woodBase*Math.max(.85,Math.min(1.20,backing));
    return k*thermal*(plated?1-fatigue:1-.35*wear)*(belt?1+iron*.10:1);
  }
  function residual(force,resistance,angle,followUp,fixture){
    const cost=resistance/(angle*(followUp?1.55:1));
    return Math.max(0,force-cost)*(fixture?(followUp?.96:.90):(followUp?.78:.60));
  }
  function blastWork(energy,distance,reach,transmission=1,scale=1,underKeel=1,support=1,frame=1,armor=0){
    if(!(reach>0)||distance>=reach)return 0;
    return energy*(1-distance/reach)**2*transmission*scale*underKeel/(support*frame*(1+armor*.55));
  }
  // The direct torpedo contact has priority at the caller. For a nearby burst
  // query live tissue in its current pose. Keep the closest immersed point only.
  function submergedBlast(objects,origin,reach,water,shell,hit,rings=false){
    let best=reach,mesh,at;
    const v=origin.clone(),point=origin.clone();
    for(const object of objects){
      const g=object.geometry,pos=g.attributes.position,bound=g.boundingSphere;
      if(!rings&&bound&&v.copy(bound.center).applyMatrix4(object.matrixWorld).distanceTo(origin)>
        reach+bound.radius*object.matrixWorld.getMaxScaleOnAxis())continue;
      const indexed=!rings||object.userData.tissueHost;
      const n=indexed?g.index.count:Math.min(pos.count,g.drawRange.count/6+g.userData.sides);
      for(let i=0;i<n;i++){
        const j=indexed?g.index.getX(i):i;
        if(rings&&g.userData.surfaceVertices&&!g.userData.surfaceVertices[j])continue;
        v.fromBufferAttribute(pos,j).applyMatrix4(object.matrixWorld);
        const d=v.distanceTo(origin);
        if(d>=best||v.y>water(v.x,v.z))continue;
        best=d;mesh=object;at=j;point.copy(v);
      }
    }
    if(!mesh)return;
    const contact={object:mesh,point,incoming:point.clone().sub(origin).normalize()};
    if(rings)contact.face={a:at};
    hit(contact,{...shell,blastOrigin:origin,force:blastWork(shell.force,best,reach)});
  }
  function cutsThrough(iron,support,extended,wear,force,travel){
    const m=plate(iron);
    if(travel!=null)return travel>=(m.wireTravel+.03*iron)*support;
    return force>support*(m.edgeResistance+(iron?iron*(extended?6:1):0))*(1-.35*wear);
  }
  // Radius is in mesh space. An elliptical effect's outer shading ring
  // is not an opening. Only the surviving material under this bite can
  // contribute prior work, never a whole bay or an adjacent plate.
  function strand(c,iron,support,scale,n,marks,gain=1){
    const through=t=>cutsThrough(iron,support,false,0,c.tension,t*gain);
    let prior=0;
    if(!through(c.travel))for(const m of marks??[]){
      if(m.kind!==c.kind||m.hole||m.cell!==(c.cell??null)||m.layer!==c.layer||m.n.dot(n)<.8)continue;
      for(const bite of m.bites??[]){
        if(bite.p.distanceToSquared(c.stroke.to)<(.055/scale)**2)prior=Math.max(prior,bite.travel);
      }
    }
    const travel=prior+c.travel,hole=through(travel);
    return {travel,hole,radius:c.width*(hole?1:1.9/2.45)/scale,loss:c.travel*.019*gain};
  }
  function rememberStroke(mark,c,bite){
    mark.wireTravel=(mark.wireTravel??0)+c.travel;
    if(!bite.hole)(mark.bites??=[]).push({p:c.stroke.to.clone(),travel:bite.travel});
  }
  const listeners=new Set();
  function subscribe(fn){listeners.add(fn);return ()=>listeners.delete(fn)}
  function publish(event){
    for(const fn of listeners)try{fn(event)}catch(error){console.error('Damage listener',error)}
  }
  function segment(c,kind,force,time,water){
    if(!listeners.size)return;
    const mesh=c.object,d=mesh.userData,point=c.point.clone(),scar=c.slot??null;
    const opening=!!scar?.hole&&(mesh.name==='port'||mesh.name==='starboard');
    publish({target:'segment',kind,inputKey:inputKey(kind,c.projectile),family:family(kind),time,mesh,part:mesh.name,station:d.station,stroke:stroke(c),
      local:mesh.worldToLocal(point.clone()),point,material:'steel',force,scar,path:scar?.paths??null,
      normal:c.normal?.clone()??c.face?.normal?.clone().transformDirection(mesh.matrixWorld)??null,
      direction:c.incoming.clone(),failed:!mesh.visible,penetrated:!!scar?.hole,opening,
      wet:point.y<=water(point.x,point.z),authority:'local'});
  }
  // Rendering and audio may subscribe. No second damage journal or persistent
  // world-space attachment. Allocate snapshots only when somebody is listening.
  // The same measured sweep reaches all subscribers, independent of substrate.
  // The two endpoints describe only the fresh cut in the struck mesh's space.
  function stroke(c){
    if(!c?.stroke)return;
    const {from,to}=c.stroke;
    return {from:from.clone(),to:to.clone(),travel:c.travel,tension:c.tension,
      duration:c.duration,width:c.width,tangent:c.tangent.clone()};
  }
  function tissue(data,hard){
    if(listeners.size)publish({...data,target:'tissue',material:hard?'shell':'muscle',scar:null,opening:false});
  }
  function hullWriter({capacity,setLoss,clock,water}){
    function openings(cell){return cell.shellHoles??=new Set()}
    function open(cell,scar,at){
      if(!scar?.hole||scar.cell!==cell)return false;
      const holes=openings(cell),fresh=!holes.has(scar);
      holes.add(scar);
      if(at)cell.lastHole=at;
      return fresh;
    }
    function observe(c,d,cell=c.cell){
      if(!listeners.size)return;
      const mesh=c.object,scar=d.scar??null,layer=c.layer??scar?.layer;
      const point=c.point?.clone()??mesh.localToWorld(d.local.clone());
      const local=d.local?.clone()??mesh.worldToLocal(point.clone());
      const part=c.partition??cell?.part??cell;
      const thermal=d.thermal??scar?.thermal;
      const kind=d.kind;
      const event={target:c.partition?'partition':cell?.part?'fitting':'hull',time:clock(),
        mesh,part,layer,point,local,normal:c.normal?.clone()??null,direction:c.incoming?.clone()??null,
        kind,inputKey:d.inputKey!==undefined?d.inputKey:inputKey(kind),family:family(kind),
        material:plate(d.metal).id,force:d.force,scar,
        penetrated:!!d.pierced,opening:!!(d.pierced&&scar&&cell?.shellHoles?.has(scar)),
        depth:scar?.depth??null,temperature:thermal?.heat??0,heatLoss:thermal?.loss??0,
        path:scar?.paths??null,wear:d.wear??0,residual:d.residual??0,
        failed:cell?.level===3,wet:point.y<=water(point),authority:'local'};
      if(c.stroke)event.stroke=stroke(c);
      if(d.batch)(d.batch.events??=[]).push({cell,event});
      else publish(event);
    }
    function finish(batch){
      if(!batch.events)return;
      const events=batch.events;batch.events=null;
      for(const {cell,event} of events){
        event.failed=cell.level===3;
        publish(event);
      }
    }
    // Local surface wear and structural loss are distinct. A batch may defer
    // aggregate loss, but a subsequent ray must already see the actual aperture.
    function commit(c,d){
      const cell=c.cell;
      cell.localized=true;
      if(d.wear!=null){
        const layers=cell.skinLoss??={deck:0,side:0,bottom:0};
        const layer=c.layer??(c.woodDeck?'deck':'side');
        spend(layers,layer,d.wear,d.limit??capacity);
      }
      if(d.exterior){
        openings(cell);
        if(d.pierced)open(cell,d.scar,d.at);
      }else if(d.at&&d.pierced)cell.lastHole=d.at;
      if(d.batch){
        const loads=d.batch.loads;
        loads.set(cell,(loads.get(cell)??0)+d.loss);
      }
      else if(d.next!=null||d.loss!=null){
        if(setLoss(cell,d.next??cell.loss+d.loss)&&!d.deferRebuild)cell.rebuild();
      }
      if(listeners.size)observe(c,d,cell);
    }
    return {openings,open,commit,observe,finish};
  }
  return Object.freeze({material,plate,family,shotKind,absorb,spend,failed,rim,impactAngle,projectileCost,residual,blastWork,submergedBlast,
    inputKey,shipWork,roundKey,roundWork,hullWork,traceEdge,traceEdges,edgeWork,dorsalWear,righting,rollLimit,surfaceArm,rollVelocity,overturnAngle,overturn,
    crushLimit,pointLoad,sectionOverload,cutsThrough,strand,rememberStroke,hullWriter,stroke,subscribe,segment,tissue});
})();
