(() => {
  'use strict';
  const T=THREE, F=window.AirshowFlight;
  const { runway } = F;
  // 手动起飞从静止开始，速度和抬轮均由玩家输入决定。
  function manualTakeoff(inner,route,aircraft,groundHeight) {
    const ground=Math.max(.02,groundHeight), target=inner.telemetry;
    const { rotationSpeed, groundAcceleration } = F.takeoffPerformance(route, aircraft);
    const startX = route.quick ? runway.trainingStartX : runway.startX;
    const t={...target,rotationSpeed,position:new T.Vector3(startX,ground,runway.z),direction:new T.Vector3(1,0,0),
      quaternion:new T.Quaternion(),bodyG:new T.Vector3()};
    const zero=new T.Vector3(),up=new T.Vector3(0,1,0),axis=new T.Vector3(1,0,0);
    const previousDirection = new T.Vector3();
    let elapsed=0,departureTime=0,airborne=false,gearReleased=false,pitch=0,heading=0,speed=0;
    const f={telemetry:t,input:inner.input,
      get speedMode(){return inner.speedMode;},set speedMode(v){inner.speedMode=v;},
      get boost(){return inner.boost;},set boost(v){inner.boost=Boolean(v);},
      get brake(){return inner.brake;},set brake(v){inner.brake=Boolean(v);},
      get automatic(){return inner.automatic;},set automatic(v){inner.automatic=Boolean(v);},
      get event(){return inner.event;},
      stop(){inner.stop();t.state='incident';t.reason=t.status='已执行紧急中止';},
      climb(){inner.climb();},correct(){inner.correct();},
      step(dt){
        if(!Number.isFinite(dt)||dt<=0||t.state!=='flying')return t;
        let remaining=Math.min(dt,.5);
        while(remaining>1e-8 && t.state==='flying'){
          const d=Math.min(remaining,1/80);remaining-=d;elapsed+=d;
          if(!airborne){
            const before=speed;
            const boosting = inner.boost || inner.automatic;
            const boostPower = inner.updateThrust(.12, d, boosting);
            const acceleration = T.MathUtils.lerp(boosting ? 0 : -24, groundAcceleration, boostPower);
            speed = Math.max(0, speed + (target.braking ? -72 : acceleration) * d);
            // 自动接管沿用本次滑跑位置与空速，回中后按同一抬轮门槛起飞。
            const yaw=inner.automatic?-heading*3-(t.position.z-runway.z)*.35:f.input.yaw;
            heading+=T.MathUtils.clamp(yaw,-1,1)*.12*d*(speed/200);
            pitch=T.MathUtils.damp(pitch,(inner.automatic||f.input.pitch>0)&&speed>=rotationSpeed?.15:0,5,d);
            previousDirection.copy(t.direction);
            t.direction.set(Math.cos(heading),0,Math.sin(heading));
            t.position.addScaledVector(t.direction,speed/3.6/F.worldMeters*d);
            t.quaternion.setFromRotationMatrix(new T.Matrix4().lookAt(zero,t.direction,up)).multiply(new T.Quaternion().setFromAxisAngle(axis,pitch));
            Object.assign(t,{speed,time:elapsed,flightStage:'roll',groundRoll:true,gearTarget:1,altitude:ground*F.worldMeters,
              g:Math.hypot(1,(speed-before)/(3.6*d*9.81)),normalG:1,longitudinalG:(speed-before)/(3.6*d*9.81),
              afterburner:target.afterburner,afterburnerLevel:target.afterburnerLevel,throttle:target.throttle,acceleration:(speed-before)/(3.6*d),
              attitude:pitch>.03?'抬轮':'跑道滑跑',status:speed<rotationSpeed?`加速至 ${rotationSpeed} km/h`:'达到抬轮速度 · 拉杆起飞',
              nextGate:null,nextGateDirection:null,gateDistance:0});
            F.measureBodyG(t, before, previousDirection, d);
            if (Math.abs(t.position.z - runway.z) > runway.width * .5 - .28 || Math.abs(t.position.x) > runway.length * .5) {
              t.state = 'incident';
              t.reason = '滑跑偏出跑道';
            }
            if(t.state==='flying' && speed>=rotationSpeed && pitch>.09 && elapsed>=(route.quick?3.6:6.5)){
              airborne=true;departureTime=elapsed;
              inner.launch(t.position,t.quaternion,speed);
            }
          }else{
            const airborneTime=elapsed-departureTime;
            // 自动收轮只在起飞后执行一次，之后将玩家的收放指令交给空中控制器。
            if (target.groundRoll) gearReleased = true;
            if (gearReleased) target.gearTarget=t.gearTarget;
            else {
              gearReleased=!target.groundRoll&&airborneTime>=1.2;
              target.gearTarget=gearReleased?0:1;
            }
            inner.step(d);const gear=t.gearExtension;
            Object.assign(t,target,{time:target.time+departureTime,airborneTime:target.airborneTime ?? airborneTime,flightStage:target.flightStage||'airborne',
              groundRoll:Boolean(target.groundRoll),guidanceReady:!target.groundRoll&&(!route.quick||airborneTime>=2.2)});
            if(gear!==undefined)t.gearExtension=gear;
          }
          if(route.quick && elapsed>=23 && t.state==='flying'){
            t.state='complete';t.reason=t.status=t.gatesVisited===t.gatesTotal?'航线已完成':'短局结束 · 按实际完成度结算';
          }
        }
        return t;
      }
    };
    t.speed=0;t.throttle=.12;t.altitude=ground*F.worldMeters;t.flightStage='roll';t.groundRoll=true;t.gearTarget=1;t.nextGate=null;t.nextGateDirection=null;t.gateDistance=0;
    t.quaternion.setFromRotationMatrix(new T.Matrix4().lookAt(zero,t.direction,up));
    F.measureBodyG(t, t.speed, t.direction, 1);
    t.status='加速至抬轮速度后拉杆起飞';return f;
  }
  // 从跑道出发的固定翼共用滑跑和抬轮流程，空中出发与直升机直接使用飞行控制器。
  F.withTakeoff = (controller, route, aircraft, { groundHeight = .6 } = {}) => {
    if (!route.takeoff || aircraft.role === 'heli' || !controller.launch) return controller;
    return manualTakeoff(controller, route, aircraft, groundHeight);
  };
})();
