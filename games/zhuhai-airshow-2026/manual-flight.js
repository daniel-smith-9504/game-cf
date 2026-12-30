(() => {
  const T = THREE;
  const F = window.AirshowFlight;
  const { Vector3, Quaternion, Matrix4, MathUtils } = T;
  const forward = new Vector3(0, 0, -1);
  const up = new Vector3(0, 1, 0);
  const right = new Vector3(1, 0, 0);
  const origin = new Vector3();
  const clamp = MathUtils.clamp;
  const controls = {
    jet: { turn: 1, roll: 1.7, load: 1, vision: 1 },
    trainer: { turn: 1.04, roll: 1.5, load: 0.92, vision: 1 },
    heavy: { turn: 0.61, roll: 0.71, load: 0.82, vision: 0.36 },
    heli: { turn: 0.73, roll: 0.62, load: 0.53, vision: 0.42 },
    drone: { turn: 0.8, roll: 0.84, load: 0.74, vision: 0 }
  };

  // 用航迹的等弧长采样测量偏离并设置检查点，手绘频率不影响评分。
  function distanceSquared(point, from, to, segment, offset) {
    segment.subVectors(to, from);
    offset.subVectors(point, from);
    const t = clamp(offset.dot(segment) / (segment.lengthSq() || 1), 0, 1);
    return offset.addScaledVector(segment, -t).lengthSq();
  }

  function createFlight(route, aircraft, opts = {}) {
    const meters = route.metersPerUnit || F.worldMeters;
    const stats = aircraft.stats;
    const handling = aircraft.handling;
    const role = controls[aircraft.role] || controls.jet;
    const reference = F.speedProfile(aircraft, opts.calibrated, route.speedScale || 1);
    const duration = F.estimateDuration(route, aircraft, 1, opts);
    const pace = route.quick ? 1 : reference.pace;
    const speeds = route.quick ? F.trainingSpeeds : F.modeFractions.map((_, i) => reference.speedAt(i));
    const initialMode = clamp(Math.trunc(opts.speedMode ?? 1) || 0, 0, 3);
    const resume = opts.resume;
    const position = resume?.position.clone() || route.curve.getPointAt(0);
    const direction = resume?.direction.clone() || route.curve.getTangentAt(0).normalize();
    const attitudeFrame = new Matrix4();
    const attitude = resume?.quaternion.clone() || new Quaternion().setFromRotationMatrix(attitudeFrame.lookAt(origin, direction, up));
    const multiplication = new Quaternion();
    const previous = position.clone();
    const previousDirection = new Vector3();
    const segment = new Vector3();
    const offset = new Vector3();
    const crosswind = new Vector3();
    const bodyRight=new Vector3(),bodyUp=new Vector3();
    const freeFlight = Boolean(opts.freeFlight);
    const travelSegment = new T.Line3(previous, position);
    const gravityVelocity = new Vector3();
    const returnCourse = new Vector3();
    const path = freeFlight ? [] : route.curve.getSpacedPoints(clamp(Math.ceil(route.length / 2), 20, 1600));
    const pathGuide = freeFlight ? null : F.createPathGuide(route);
    const guideLocal = new Vector3();
    const layout = freeFlight ? { points: [], directions: [], radius: 0 } : F.gateLayout(route);
    const gates = layout.points;
    const gateDirections = layout.directions;
    const proximity = layout.radius;
    const radiusSquared = proximity ** 2;
    const entrySeconds = route.entryOrigin ? route.entryOrigin.distanceTo(position)*meters/(Math.max(handling.rotationSpeed,speeds[initialMode])/3.6*pace) : 0;
    const maximumTime = route.quick ? 23 : clamp((duration+entrySeconds) * 3.4 + 30, 60, 1800);
    const turnRate = role.turn * (0.55 + stats.agility * 0.0052) * .68 * handling.turn;
    const bankRate = role.roll * (0.52 + stats.aerobatics * 0.0064) * handling.roll;
    // 各机型保留转向幅度差异，输入起响应和松手收势分别调节。
    const response = (5.1 + stats.stability * .042 + role.turn * 2.1) * handling.response;
    const releaseResponse = response * 1.55;
    // 只调整自由手飞的建立和收势时间，反打仍迅速卸掉旧角速。
    const heavy = aircraft.role === 'heavy';
    const inertia = heavy ? .68 : aircraft.role === 'heli' ? .82 : aircraft.role === 'trainer' ? 1.08 : 1;
    const acceleration = route.quick ? 55 : 12 + stats.acceleration * .18;
    // 预演在转弯前选择普通油门档位，按手飞的减速能力预留距离。
    const automaticSpeedPlan = freeFlight ? null : F.previewSpeedPlan(route, aircraft, {
      pace, maxSpeed: speeds[3], turnLimit: turnRate * .64 * Math.min(1, handling.slowControl),
      braking: acceleration * .90 / handling.retention,
      loadBudget: Math.max(.55, Math.min(stats.g * .72, role.vision ? F.visionRules.positive : Infinity) - 1),
      turnLoadScale: pace * role.load * .55
    });
    const durability = 0.66 + stats.structure / 150;
    // 航速配置只用于巡航档位和高速操纵响应，加力不设速度封顶。
    const canAfterburn = route.quick || aircraft.role === 'jet' || aircraft.role === 'trainer';
    const highSpeedReference = speeds[3] * 1.12;
    const slowControlSpeed = Math.min(handling.rotationSpeed ?? speeds[0], speeds[1] * .7);
    const boostAcceleration = acceleration * (route.quick ? 1.8 : canAfterburn ? 3.8 : 1.8);
    const random = opts.random || Math.random;
    let pitchRate = 0;
    let yawRate = 0;
    let rollRate = 0;
    let rollTravel = 0;
    let turnBank = 0;
    let bankDemand = 0;
    let boostPitch = 0;
    let boostSpool = 0;
    let correcting = 0;
    const visionExposure={};
    let durationOffField = 0;
    let nextEvent = (resume?.time || 0) + 5;
    let shake = 0;
    let shakeTimer = 0;
    let traveled = 0;
    let cumulativeError = 0;
    let groundSafety=.18;
    let automaticRoll = false;
    let recoveringAltitude = false;

    const telemetry = {
      map: opts.map || 'airport', returning: false,
      position, direction, quaternion: attitude, speed: speeds[initialMode], bodyG: new Vector3(),
      altitude: position.y * meters, g: 1, progress: 0, completion: 0, time: 0, metersPerUnit: meters,
      structure: 100, pilot: role.vision ? '专注' : '无人', attitude: '平飞', risk: 0,
      state: 'flying', status: '手动飞行', event: '', reason: '', deviation: 0, vision: 0,
      throttle: F.modeFractions[initialMode], afterburner: false, afterburnerLevel: 0, acceleration: 0,
      overspeed: false, overspeedLimit: null, speedLimit: null, buffet: 0, loadWarning: '',
      hasSpeedReference: reference.hasSpeedReference, gatesVisited: 0, gatesTotal: gates.length, nextGateIndex: 0, rollsCompleted: 0,
      nextGate: gates[0], nextGateDirection: gateDirections[0], gateRadius: proximity,
      routeAssist:Boolean(opts.routeAssist),guidePoint:null,
      gateDistance: gates.length ? position.distanceTo(gates[0]) : 0, pathError: 0
    };
    // 自动预演移交时从当前姿态和遥测继续，原控制器不再推进。
    if (resume) Object.assign(telemetry, resume, {
      position, direction, quaternion: attitude, bodyG: resume.bodyG.clone(), routeAssist: Boolean(opts.routeAssist)
    });
    else F.measureBodyG(telemetry, telemetry.speed, direction, 1);
    const amphibious = aircraft.id === 'ag600' && Boolean(opts.landingGear?.waterSurface);
    const landing = F.createLandingRoll(telemetry, finish, opts.landingGear, F.takeoffPerformance(route, aircraft));

    const controller = {
      speedMode: initialMode, boost:false, brake:false, automatic:false, arcade:false, independentRoll:false, event: '', input: { pitch: 0, yaw: 0, roll: 0, rudder:0 },
      telemetry, step, updateThrust,
      toggleReturn() {
        if (!freeFlight || telemetry.state !== 'flying' || (!telemetry.returning && telemetry.altitude < 10000)) return;
        telemetry.returning = !telemetry.returning;
        telemetry.returned = false;
        if (!telemetry.returning) return;
        // 只返回大气层，保留当前水平航向。机头竖直时用机翼确定改平航向。
        returnCourse.copy(direction).setY(0);
        if (returnCourse.lengthSq() < .0025) returnCourse.crossVectors(up, bodyRight.copy(right).applyQuaternion(attitude));
        returnCourse.normalize();
      },
      launch(p,q,speed) {
        position.copy(p);previous.copy(p);attitude.copy(q);direction.copy(forward).applyQuaternion(attitude);
        telemetry.speed=speed;groundSafety=Math.max(.025,p.y-.035);
        // 延后抬轮时，把滑跑跨过的航门记为漏门。
        if (route.takeoff) advanceGates(new Vector3(route.quick ? F.runway.trainingStartX : F.runway.startX, p.y, F.runway.z), false);
      },
      stop() { finish('incident', '已执行紧急中止'); },
      climb() {
        if (telemetry.state !== 'flying') return;
        boostPitch = 1.1;
        setEvent('正在拉升');
      },
      correct() {
        if (telemetry.state !== 'flying') return;
        correcting = 1.4;
        shake = 0;
        shakeTimer = 0;
        setEvent('姿态已修正');
      }
    };

    function setEvent(message) {
      telemetry.event = controller.event = message;
    }

    // 滑跑和空中手飞共用推力状态。按住时缓升，松开时收回，离地不重置。
    function updateThrust(baseThrottle, dt, requested = controller.boost) {
      telemetry.braking = controller.brake && !controller.automatic;
      if (telemetry.braking) {
        requested = false;
        boostSpool = 0;
        baseThrottle = .06;
      }
      const quick = telemetry.arcade && !telemetry.groundRoll;
      const seconds = requested ? (quick ? .30 : 1.3) : (quick ? .17 : .46);
      boostSpool = clamp(boostSpool + (requested ? dt : -dt) / seconds, 0, 1);
      const boostPower = MathUtils.smoothstep(boostSpool, 0, 1);
      telemetry.boostLevel = boostPower;
      telemetry.afterburner = requested && canAfterburn;
      telemetry.afterburnerLevel = canAfterburn ? boostPower : 0;
      telemetry.throttle = MathUtils.lerp(baseThrottle, canAfterburn ? 1.18 : 1, boostPower);
      return boostPower;
    }

    function followRate(rate, target, dt, release = 1.78, onset = 2.08) {
      // 反向打杆先卸掉旧角速，回中短收尾；不提高任何机型的最大角速。
      const reversing = rate * target < 0;
      const slowing = reversing || Math.abs(target) < Math.abs(rate);
      const gain = !telemetry.arcade ? 1 : reversing ? 3.9 : (slowing ? release : onset) * inertia;
      return MathUtils.damp(rate, target, (slowing ? releaseResponse : response) * gain, dt);
    }

    function finish(state, reason) {
      if (telemetry.state !== 'flying') return;
      telemetry.state = state;
      telemetry.status = telemetry.reason = reason;
      setEvent(reason);
    }

    // 入轨时固定星空朝向。引力改变实际航迹，保留机头指向和飞行员的操纵权。
    function exploreSpace(speedMS, dt) {
      if (telemetry.altitude < 9000) telemetry.spaceFrame = null;
      else if (telemetry.altitude >= 10000 && !telemetry.spaceFrame) telemetry.spaceFrame = attitude.clone().invert();
      if (telemetry.altitude < 30000) {
        telemetry.blackHole = null;
        telemetry.holeDistance = null;
        telemetry.gravity = 0;
        gravityVelocity.set(0, 0, 0);
        return;
      }
      if (!telemetry.blackHole && telemetry.altitude >= 36000) {
        const lead = Math.max(160, 6 * speedMS * pace / meters);
        const center = position.clone().addScaledVector(direction, lead)
          .addScaledVector(bodyRight.copy(right).applyQuaternion(attitude), lead * .18);
        telemetry.blackHole = { center, radius: lead * .085 };
      }
      const hole = telemetry.blackHole;
      if (!hole) return;
      const radii = offset.subVectors(hole.center, position).length() / hole.radius;
      const strength = 1 - MathUtils.smoothstep(radii, 1, 5.5);
      // 以暗核半径归一化，低速直升机和高速喷气机都有反应时间。内圈加力也难以脱身。
      const escape = (telemetry.boostLevel || 0) * MathUtils.smoothstep(radii, 1.15, 2.6);
      gravityVelocity.multiplyScalar(Math.exp(-dt * (1.45 + 2.4 * escape)));
      if (strength > 0) {
        const acceleration = 19 * strength * (1 - .82 * escape) / (.38 + radii * radii);
        gravityVelocity.addScaledVector(offset.normalize(), acceleration * hole.radius * dt);
      }
      position.addScaledVector(gravityVelocity, dt);
      telemetry.gravity = strength;
      telemetry.altitude = position.y * meters;
      telemetry.holeDistance = position.distanceTo(hole.center);
      // 对整段航迹判交，避免高速低帧率下跨过暗核。
      if (travelSegment.closestPointToPoint(hole.center, true, offset).distanceToSquared(hole.center) <= hole.radius ** 2) {
        telemetry.swallowed = true;
        telemetry.crashed = true;
        finish('incident', '坠入黑洞 · 通信中断');
      }
    }

    function expireFlight() {
      if (!freeFlight && telemetry.time >= maximumTime) {
        finish(route.quick ? 'complete' : 'incident', route.quick ? '短局结束 · 按实际完成度结算' : '超过演习时限');
      }
    }

    function step(dt) {
      if (!Number.isFinite(dt) || dt <= 0) return telemetry;
      let remaining = Math.min(dt, 0.5);
      while (remaining > 0 && telemetry.state === 'flying') {
        const slice = Math.min(remaining, 1 / 40);
        advance(slice);
        remaining -= slice;
      }
      return telemetry;
    }

    function updateEvents(dt) {
      boostPitch = Math.max(0, boostPitch - dt);
      correcting = Math.max(0, correcting - dt);
      if (opts.events && telemetry.time >= nextEvent) {
        nextEvent += 5.4 + 4 * random();
        if (random() < 0.6) {
          shake = (random() * 2 - 1) * 0.65;
          shakeTimer = 2.4;
          setEvent('侧风扰动');
        }
      }
      shakeTimer = Math.max(0, shakeTimer - dt);
      if (!shakeTimer) shake = 0;
      if (!boostPitch && !correcting && !shakeTimer && controller.event) setEvent('');
    }

    function advanceGates(from, airborne = true) {
      let previousCrossing = -1;
      while (telemetry.nextGateIndex < gates.length) {
        const index = telemetry.nextGateIndex;
        const gate = gates[index], gateDirection = gateDirections[index];
        const before = offset.subVectors(from, gate).dot(gateDirection);
        const after = offset.subVectors(position, gate).dot(gateDirection);
        if (before > 0 || after < 0 || after - before <= 0.000001) break;
        const crossing = -before / (after - before);
        if (crossing <= previousCrossing) break;
        const point = offset.copy(from).lerp(position, crossing);
        const distanceSquared = point.distanceToSquared(gate);
        // 远离圆环时确认交点已到当前航段末端，折返或闭合航线不会因远处的平面交叉提前跳门。
        if (airborne && distanceSquared > radiusSquared * 4 && (!route.startGate || index > 0)) {
          const gateU = route.startGate ? index / (gates.length - 1) : (index + 1) / gates.length;
          const guide = pathGuide({ ...telemetry, position: point });
          if ((gateU - guide.u) * route.length > proximity * 2) break;
        }
        previousCrossing = crossing;
        telemetry.nextGateIndex++;
        if (airborne && distanceSquared <= radiusSquared) {
          telemetry.gatesVisited++;
          telemetry.lastPassedGate = gate;
          if (telemetry.nextGateIndex === gates.length) position.copy(point);
        }
      }
      const next = gates[telemetry.nextGateIndex];
      telemetry.gateDistance = next ? position.distanceTo(next) : 0;
      telemetry.nextGate = next || null;
      telemetry.nextGateDirection = gateDirections[telemetry.nextGateIndex] || null;
      telemetry.completion = telemetry.gatesVisited / gates.length;
      telemetry.progress = Math.max(telemetry.completion, resume?.progress || 0);
    }

    function updatePath() {
      telemetry.guidanceReady = !route.quick || telemetry.time >= 2.2;
      advanceGates(previous);
      if (!telemetry.guidanceReady) return;
      const distance = previous.distanceTo(position);
      if(route.startGate && telemetry.nextGateIndex===0 && route.entryOrigin){
        telemetry.deviation=Math.sqrt(distanceSquared(position,route.entryOrigin,gates[0],segment,offset));
      }else{
        let nearest = Infinity;
        for (let i = 1; i < path.length; i++) {
          nearest = Math.min(nearest, distanceSquared(position, path[i - 1], path[i], segment, offset));
        }
        telemetry.deviation = Math.sqrt(nearest);
        traveled += distance;
        cumulativeError += telemetry.deviation * distance;
      }
      telemetry.pathError = traveled > 0 ? cumulativeError / traveled : 0;
    }

    function advance(dt) {
      const input = controller.input;
      // 返航期间仍采集真实杆量。接管的这一帧就按玩家输入飞行。
      if (telemetry.returning && (controller.boost || controller.brake || input.pitch || input.yaw || input.roll || input.rudder)) {
        telemetry.returning = false;
      }
      const returning = telemetry.returning;
      const automatic = controller.automatic || returning;
      const arcade = telemetry.arcade = freeFlight && controller.arcade && !automatic;
      if (telemetry.groundRoll) {
        telemetry.heldSpeed = 0;
        telemetry.turnBank = turnBank = bankDemand = 0;
        const { automatic, input } = controller;
        const boosting = controller.boost || automatic;
        const power = updateThrust(.12, dt, boosting);
        if (landing.step(dt, automatic ? 0 : input.yaw, automatic ? 1 : input.pitch, boosting, power)) {
          // 复飞沿用当前机位，清掉接地前的舵面惯性和未完成的滚转。
          pitchRate = yawRate = rollRate = rollTravel = 0;
          automaticRoll = false;
          recoveringAltitude = false;
          groundSafety = telemetry.overWater ? .18 : Math.max(.025, position.y - .035);
        }
        expireFlight();
        return;
      }
      telemetry.time += dt;
      if (Number.isFinite(telemetry.airborneTime)) telemetry.airborneTime += dt;
      updateEvents(dt);
      const intent = value => clamp(Number(value) || 0, -1, 1);
      const highSpeed = MathUtils.smoothstep(telemetry.speed, speeds[2], highSpeedReference);
      const reduction = correcting ? .62 : 1;
      // 低速航段按各机型的修正能力渐变到巡航响应，训练短局保留统一手感。
      const lowSpeed = route.quick ? 0 : 1 - MathUtils.smoothstep(telemetry.speed, slowControlSpeed, speeds[1]);
      const slowAuthority = MathUtils.lerp(1, handling.slowControl, lowSpeed);
      const turnAuthority = reduction * slowAuthority * MathUtils.lerp(1, arcade ? .84 : .68, highSpeed);
      const rollAuthority = reduction * slowAuthority * MathUtils.lerp(1, arcade ? .94 : .83, highSpeed);
      bodyRight.copy(right).applyQuaternion(attitude);bodyUp.copy(up).applyQuaternion(attitude);
      const bank=Math.atan2(-bodyRight.y,bodyUp.y);
      // 教学俯仰辅助仅在正飞且远离垂直时生效；倒飞不自动翻回正面。
      const assistance=MathUtils.smoothstep(bodyUp.y,.05,.35)
        *MathUtils.smoothstep(Math.hypot(direction.x,direction.z),.2,.5);
      const guide = pathGuide?.(telemetry);
      telemetry.guidePathU = guide?.u;
      const nextGate = telemetry.nextGate;
      const gateDirection = telemetry.nextGateDirection;
      const passedGate = nextGate && gateDirection && offset.subVectors(position, nextGate).dot(gateDirection) > 0;
      guideLocal.copy(guide?.point || position);
      const speedUnits = telemetry.speed / 3.6 * pace / meters;
      if (returning) {
        // 用现有舵面控制器跟踪下降角。速度越快、机体越重，越早开始拉平。
        const lead = Math.max(360, speedUnits * meters * .96 / turnRate);
        const dive = clamp((telemetry.altitude - 8200) / lead, 0, 1.16);
        guideLocal.copy(returnCourse).setY(-Math.tan(dive)).normalize();
        // 若返程会切入暗核，选择当前一侧的切线绕开，不改变黑洞和飞机的位置。
        const hole = telemetry.blackHole;
        if (hole) {
          offset.subVectors(hole.center, position);
          const ahead = offset.dot(guideLocal);
          const gap = segment.copy(guideLocal).multiplyScalar(ahead).sub(offset);
          if (ahead > 0 && gap.length() < 4 * hole.radius) {
            if (gap.lengthSq() < .0001) gap.crossVectors(returnCourse, up);
            guideLocal.copy(offset).add(gap.setLength(4 * hole.radius)).normalize();
          }
        }
        guideLocal.add(position);
      }
      if (automatic && guide && !guide.entry) {
        // 预瞄点只产生操纵指令。用实际移动速度决定预瞄距离，避免急弯追着脚下转。
        const lookAhead = MathUtils.clamp(speedUnits * .70, .6, 12);
        route.curve.getPointAt(Math.min(1, guide.u + lookAhead / route.length), guideLocal);
      }
      // 折返航线可能提早进入航门背面。只有已到当前航段末端，才回头对准进门方向。
      if (automatic && passedGate && guide) {
        const gateU = (telemetry.nextGateIndex + Number(!layout.startGate)) / (gates.length - Number(layout.startGate));
        if (guide.entry || (gateU - guide.u) * route.length < proximity) {
          guideLocal.copy(nextGate).addScaledVector(gateDirection, -Math.max(proximity * 1.5, 5));
        }
      }
      // 下冲高度余量不足时，给出拉升与降档指令，仍由实际机动和触地判定决定结果。
      const descend = -direction.y;
      const clearance = Math.max(2.6, groundSafety + 1);
      const lowClearance = automatic && guide && (recoveringAltitude ? position.y < clearance + .65 || descend > 0
        : descend > .08 && position.y - descend * speedUnits * (.45 + descend * .55 / turnRate) < clearance);
      recoveringAltitude = Boolean(lowClearance);
      if (lowClearance) {
        guideLocal.copy(position).addScaledVector(direction, Math.max(2, speedUnits * 1.3));
        guideLocal.y = position.y + Math.max(1.4, speedUnits * .62);
      }
      telemetry.guidePoint = automatic && guide ? guide.point.copy(guideLocal) : guide?.point;
      guideLocal.sub(position).applyQuaternion(attitude.clone().invert());
      // 已越过当前门的平面且路线在后方时，等玩家自行转向再接手轻微修正。
      const assistWeight = !automatic && opts.routeAssist && !(passedGate && guideLocal.z >= 0) && !boostPitch && !correcting
        ? 1 - Math.abs(intent(input.roll)) : 0;
      const lateral=Math.hypot(guideLocal.x,guideLocal.y),aimAngle=Math.atan2(lateral,-guideLocal.z);
      const pitchHelp=clamp(aimAngle*guideLocal.y/Math.max(.00001,lateral)*2.5/turnRate,-.9,.9);
      const yawHelp=automatic&&lateral<.01&&guideLocal.z>0?.9:
        clamp(aimAngle*guideLocal.x/Math.max(.00001,lateral)*2.5/(turnRate*.72),-.9,.9);
      // 自动输入也受圆形摇杆的合成舵量限制，斜拉时俯仰和转向共用同一行程。
      const stickLimit = automatic ? Math.max(1, Math.hypot(pitchHelp, yawHelp)) : 1;
      let pitchIntent = automatic ? pitchHelp / stickLimit : intent(input.pitch);
      let yawIntent = automatic ? yawHelp / stickLimit : intent(input.yaw);
      if (arcade) {
        // 中心小幅修正更细，半杆起保留原曲线。俯仰与转向共用增益，斜推不偏轴。
        const precision = .8 + .2 * MathUtils.smoothstep(Math.hypot(pitchIntent, yawIntent), 0, .5);
        pitchIntent *= precision;
        yawIntent *= precision;
      }
      const desiredPitch = clamp(pitchIntent+assistWeight*(1-Math.abs(pitchIntent))*pitchHelp + (boostPitch ? 0.65 : 0), -1, 1);
      const pitchCommand=route.quick ? MathUtils.lerp(desiredPitch*turnRate,
        clamp((desiredPitch*.24-Math.asin(clamp(direction.y,-1,1)))*2.8,-.65,.65),assistance) : desiredPitch*turnRate;
      // 保留中心区的微调精度，越接近满杆，拉升与转向越快。
      const pitchGain = arcade ? 1 + .48 * desiredPitch ** 2 : 1;
      pitchRate = followRate(pitchRate, pitchCommand * turnAuthority * pitchGain, dt);
      const turnIntent=clamp(yawIntent+assistWeight*(1-Math.abs(yawIntent))*yawHelp,-1,1);
      let rollIntent = intent(input.roll);
      if (arcade) rollIntent *= .8 + .2 * MathUtils.smoothstep(Math.abs(rollIntent), 0, .5);
      if (automatic) {
        const levelWings = returning || lowClearance || telemetry.visionRed > .12;
        const canRoll = guide && !guide.entry && !levelWings && telemetry.rollsCompleted < (opts.roll || 0);
        automaticRoll = Boolean(canRoll && (automaticRoll ? aimAngle < .72 && guide.error < proximity * 1.6 && guide.u < .93
          : aimAngle < .14 && guide.error < proximity * .60 && guide.u > .13 && guide.u < .80 && Math.abs(direction.y) < .48));
        // 垂直回环顶点保留倒飞姿态。水平转向只给小幅坡度，不强行把机身翻正。
        const nearLevelBank = levelWings ? bank : .5 * Math.atan2(Math.sin(bank * 2), Math.cos(bank * 2));
        const targetBank = levelWings ? 0 : yawIntent * .42;
        const bankAuthority = MathUtils.smoothstep(Math.hypot(direction.x, direction.z), .18, .60);
        rollIntent = automaticRoll ? .83 : clamp((targetBank - nearLevelBank) * 1.65 * bankAuthority, -1, 1);
      } else automaticRoll = false;
      telemetry.assistedControls=automatic||opts.routeAssist?{pitch:desiredPitch,yaw:turnIntent,roll:rollIntent}:null;
      // 初版易操纵模式：A/D 直接绕机体上轴转向，Q/E 单独滚转。
      rollRate = followRate(rollRate, rollIntent * bankRate * rollAuthority * (arcade ? 1.52 : 1), dt);
      const speedBefore=telemetry.speed;
      const yawGain = arcade ? 1 + .82 * turnIntent ** 2 : 1;
      // 大舵量逐步建立转速，小幅瞄准、松手制止和持续转向的上限不变。
      const yawOnset = 2.08 - .96 * turnIntent ** 2;
      yawRate = followRate(yawRate, turnIntent * turnRate * .72 * turnAuthority * yawGain, dt, heavy ? 1.78 : 3.2, yawOnset);

      previousDirection.copy(direction);
      // 每步先撤去上一帧的转弯压坡，再按玩家的机体坐标积分。长按转向不会累积成滚转或俯冲。
      if (turnBank) attitude.multiply(multiplication.setFromAxisAngle(forward, -turnBank));
      // 手飞和自动都只通过同一组舵量和响应速度累计姿态。
      attitude.multiply(multiplication.setFromAxisAngle(right, pitchRate * dt));
      attitude.multiply(multiplication.setFromAxisAngle(up, -yawRate * dt));
      attitude.multiply(multiplication.setFromAxisAngle(up, -(automatic ? 0 : intent(input.rudder)) * .055 * turnAuthority * dt));
      const rollStep = rollRate * dt;
      attitude.multiply(multiplication.setFromAxisAngle(forward, rollStep));
      if (arcade || turnBank || bankDemand) {
        // 独立滚转和倒飞姿态完全保留，回中只收回转弯额外产生的坡度。
        const lean = arcade && !controller.independentRoll ? turnIntent * .35 * (1 - Math.abs(rollIntent)) : 0;
        // 先平滑目标，再让机翼跟随。起坡和回正都从缓到快再减速，主动反打仍快速换向。
        const rollResponse = (turnBank * lean < 0 ? 21 : 10.5) * (heavy ? .7 : 1);
        bankDemand = MathUtils.damp(bankDemand, lean, rollResponse, dt);
        turnBank = MathUtils.damp(turnBank, bankDemand, rollResponse, dt);
        if (!lean && Math.abs(turnBank) < .0001 && Math.abs(bankDemand) < .0001) turnBank = bankDemand = 0;
        attitude.multiply(multiplication.setFromAxisAngle(forward, turnBank));
      }
      telemetry.turnBank = turnBank;
      if (Math.abs(rollRate) > 0.05) {
        if (rollStep * rollTravel < 0) rollTravel = 0;
        rollTravel += rollStep;
        if (Math.abs(rollTravel) >= Math.PI * 2) {
          telemetry.rollsCompleted++;
          rollTravel -= Math.sign(rollTravel) * Math.PI * 2;
        }
      }
      attitude.normalize();
      direction.copy(forward).applyQuaternion(attitude);

      let mode = clamp(Math.trunc(controller.speedMode) || 0, 0, 3);
      if (lowClearance) mode = 0;
      else if (automatic && guide) {
        const captureLimit = MathUtils.lerp(speeds[mode], speeds[0], MathUtils.smoothstep(aimAngle, .34, 1.30));
        const limit = Math.min(automaticSpeedPlan.limitAt(guide.u), captureLimit);
        while (mode > 0 && speeds[mode] > limit * 1.02) mode--;
      }
      // 深空下降先加力，接近改平区后收油。黑洞外圈借加力脱离，仍然受实际引力影响。
      const returnBoost = telemetry.gravity > .02 || (direction.y < -.42 &&
        telemetry.altitude - 8200 > Math.max(3600, speedUnits * meters * 1.5 / turnRate));
      const boostPower = updateThrust(F.modeFractions[mode], dt, returning ? returnBoost : !automatic && controller.boost);
      let flightPace = 1;
      if (assistWeight > 0 && !guide.entry) {
        const aheadU = Math.min(1, guide.u + Math.max(3, speedUnits * 4.8) / route.length);
        const bend = route.curve.getTangentAt(guide.u).angleTo(route.curve.getTangentAt(aheadU));
        flightPace = MathUtils.lerp(1, .38, MathUtils.smoothstep(bend, .5, 1.3) * (1 - boostPower));
      }
      telemetry.cornerAssist=flightPace<.9;
      // 加力持续增加空速，高速机动的代价由载荷、结构和飞行员承受。
      // 低于巡航速度时松刹车保速，加力解除。航线引导不继承保速。
      if (!freeFlight || automatic || controller.boost) telemetry.heldSpeed = 0;
      const targetSpeed = telemetry.heldSpeed || speeds[mode] * flightPace * (correcting ? .82 : 1);
      const speedDelta = targetSpeed - telemetry.speed;
      // 松开后保留当前空速，随目标差收敛，避免速度跳变和临近巡航时猛减速。
      const releaseDrag = MathUtils.smoothstep(-speedDelta, 0, Math.max(24, Math.min(100, speeds[3] * .065)));
      const deceleration = acceleration * MathUtils.lerp(.55, 2, releaseDrag) / handling.retention;
      const braking = arcade ? deceleration * (1.45 + Math.max(Math.abs(turnIntent), Math.abs(desiredPitch)) * 1.5)
        : telemetry.cornerAssist ? Math.max(95, deceleration) : deceleration;
      const cruiseChange = clamp(speedDelta, -braking * dt, acceleration * dt);
      const burst = arcade ? 1 + .55 * (1 - MathUtils.smoothstep(telemetry.speed, speeds[1], speeds[3])) : 1;
      // 空中保留低速操纵余量，刚离地低于下限时不强行提速。
      if (telemetry.braking) {
        const floor = Math.min(telemetry.speed, slowControlSpeed);
        telemetry.speed = Math.max(floor, telemetry.speed - Math.max(55, speeds[1] * .24, acceleration * 3) * dt);
        if (freeFlight) telemetry.heldSpeed = telemetry.speed < speeds[mode] ? telemetry.speed : 0;
      } else telemetry.speed += MathUtils.lerp(cruiseChange, boostAcceleration * burst * dt, boostPower);
      telemetry.acceleration = (telemetry.speed - speedBefore) / (3.6 * dt);
      const speedMS = telemetry.speed / 3.6;
      const distance = speedMS * dt * pace / meters;
      previous.copy(position);
      position.addScaledVector(direction, distance);
      if(assistWeight>0&&!guide.entry){
        const neutral=assistWeight*(1-Math.max(Math.abs(pitchIntent),Math.abs(yawIntent)));
        const near=pathGuide(telemetry),corridor=proximity*.85;
        // 只在路线附近、松杆时消除小幅漂移；远离路线与主动操作均不吸附或传送。
        if(neutral>0&&near.error<corridor){
          offset.subVectors(near.nearest,position).multiplyScalar(1-Math.exp(-dt*1.6*neutral));
          offset.clampLength(0,distance*.32*neutral);position.add(offset);
        }
      }
      if (shake) {
        crosswind.copy(right).applyQuaternion(attitude);
        position.addScaledVector(crosswind, shake * dt);
      }
      if (!freeFlight) updatePath();
      telemetry.altitude = (amphibious ? Math.max(0, position.y) : position.y) * meters;
      // 机场、冰川和峡谷共用船体触水判定，岸上仍沿用各地图的地形规则。
      if (amphibious) {
        const water = position.y < 3 ? opts.landingGear.waterSurface(position, telemetry.map) : null;
        telemetry.overWater = water !== null;
        if (telemetry.overWater) {
          telemetry.clearance = Math.max(0, (position.y - water - opts.landingGear.floatHeight()) * meters);
          if (landing.contact(groundSafety, water)) return;
        } else if (telemetry.map === 'airport') telemetry.clearance = undefined;
      }

      F.measureBodyG(telemetry, speedBefore, previousDirection, dt);

      // 机体损伤、飞行员耐受度和挑战评分沿用游戏载荷模型。
      const longitudinalG=telemetry.acceleration/9.81;
      const normalG = aircraft.role === 'heli' ? 1 : 1 + speedMS * Math.abs(yawRate) * role.load * .42 / 9.81;
      const pullG = speedMS * Math.abs(pitchRate) * role.load * .42 / 9.81;
      const gTarget = Math.min(18, Math.hypot(normalG + pullG, longitudinalG));
      telemetry.normalG=normalG+pullG;telemetry.longitudinalG=longitudinalG;
      telemetry.signedG = assistance * normalG + (1 - assistance) * bodyUp.y + speedMS * pitchRate * role.load * .42 / 9.81;
      telemetry.bank=bank;telemetry.turnRate=yawRate;
      telemetry.g = MathUtils.lerp(telemetry.g, gTarget, 1 - Math.exp(-dt * 6));
      // 自由飞行保留 G 值读数，略去演习边界、损伤和失控判定。
      if (freeFlight) {
        telemetry.status = telemetry.afterburner ? '加力加速' : '自由飞行';
        if (telemetry.altitude >= 10000 || telemetry.spaceFrame) exploreSpace(speedMS, dt);
        if (telemetry.crashed) return;
        if (returning && telemetry.altitude < 9000 && Math.abs(direction.y) < .012 && Math.abs(bank) < .01 &&
            Math.abs(pitchRate) + Math.abs(yawRate) + Math.abs(rollRate) < .015) {
          // 只消除收杆后的微小余量，交还操纵后不会继续缓慢下沉。
          direction.y = 0;
          direction.normalize();
          attitude.setFromRotationMatrix(attitudeFrame.lookAt(origin, direction, up));
          rollRate = pitchRate = yawRate = 0;
          telemetry.returning = false;
          telemetry.returned = true;
          telemetry.assistedControls = null;
        }
        if (telemetry.overWater) return;
        if (telemetry.map === 'airport') landing.contact(groundSafety);
        else {
          // 群岛和峡谷没有跑道。按渲染网格的实际表面计算离地高度。
          const surface = window.AirshowFreeMaps.height(telemetry.map, position.x, position.z);
          telemetry.clearance = (position.y - surface) * meters;
          if (position.y <= surface + groundSafety) {
            telemetry.crashed = true;
            finish('incident', surface > 0 ? '碰撞地形' : '触及水面');
          }
        }
        return;
      }
      // 边界外保留回转空间，方便玩家重新切入航线。
      const margin = route.gateCount ? 100 : 32;
      const outside = route.bounds ? Math.max(0, route.bounds.min.x - margin - position.x, position.x - route.bounds.max.x - margin,
        position.y - route.bounds.max.y - margin, route.bounds.min.z - margin - position.z, position.z - route.bounds.max.z - margin)
        : Math.max(Math.abs(position.x) - 64, position.y - 55, Math.abs(position.z) - 44, 0);
      durationOffField = outside > 0.12 ? durationOffField + dt : Math.max(0, durationOffField - dt * 2);
      const ratio = telemetry.g / stats.g;
      const departureGrace=route.takeoff && telemetry.time<8;
      const risk = Math.max(0, ratio - 0.9) * 0.93 + (departureGrace?0:Math.max(0, 3 - position.y) * 0.23)
        + Math.min(0.58, outside * 0.42) + Math.abs(shake) * 0.42;
      telemetry.risk = clamp(risk, 0, 1);
      const structuralLoad = risk > .46 ? (risk - .41) * 23 : 0;
      telemetry.structure = Math.max(0, telemetry.structure - structuralLoad * dt / durability);
      const signedLoad = telemetry.signedG;
      // 飞行员告警先于视野变化，结构告警仍按本机型的游戏载荷限值判断。
      const structuralWarning = ratio >= .95;
      telemetry.loadWarning = signedLoad < F.visionRules.negative && (role.vision || structuralWarning) ? 'negative'
        : structuralWarning || (role.vision && signedLoad > F.visionRules.positive) ? 'positive' : '';
      Object.assign(telemetry,F.updateVision(visionExposure,signedLoad,dt,role.vision));
      telemetry.pilot = !role.vision ? '无人' : telemetry.visionBlack >= .64 ? '黑视':telemetry.visionRed>.25?'红视':telemetry.visionGrey>.3?'灰视'
        : risk > 0.7 ? '紧张' : correcting || boostPitch ? '修正中' : '专注';
      telemetry.attitude = direction.y > 0.22 ? '爬升' : direction.y < -0.22 ? '下降'
        : Math.abs(rollRate) > 0.35 ? '滚转' : Math.abs(yawRate) > .15 ? '转向' : '平飞';
      telemetry.status = telemetry.visionBlack >= .64 ? '飞行员黑视' : telemetry.visionRed >= .64 ? '飞行员红视'
        : outside > 0.12 ? '越界警报'
        : telemetry.loadWarning === 'positive' ? '高 G 警报 · 松杆'
        : telemetry.loadWarning === 'negative' ? '负 G 警报 · 放缓压杆'
        : risk > 0.53 ? '高载荷警报' : telemetry.deviation > proximity ? '偏离规划航线'
        : telemetry.braking ? '减速中' : telemetry.afterburner ? '加力加速' : controller.boost ? '推力增加' : automatic ? '自动跟飞' : '手动飞行';

      if (!telemetry.overWater && landing.contact(groundSafety)) return;
      if (durationOffField > (route.gateCount ? 8 : .15)) finish('incident', '飞出表演空域');
      else if (telemetry.visionLoss) finish('incident',telemetry.visionRed>.5?'负过载持续过久':'飞行员黑视失控');
      else if (telemetry.structure <= 0) finish('incident', '结构耐受度耗尽');
      else if (telemetry.nextGateIndex === gates.length) {
        finish('complete', telemetry.gatesVisited === gates.length ? '航线已完成' : '航线结束 · 按实际通过数结算');
      }
      else expireFlight();
    }

    return controller;
  }

  window.AirshowManual = { createFlight };
})();
