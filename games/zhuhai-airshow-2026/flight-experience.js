(() => {
  'use strict';
  const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
  const fields = ['speed','altitude','g','progress','time','structure','pilot','attitude','risk','status','state','event',
    'reason','deviation','vision','visionGrey','visionBlack','visionRed','visionBlur','signedG','hasSpeedReference','gatesVisited','gatesTotal','nextGateIndex','gateRadius','gateDistance','pathError','routeAssist','guidePathU','cornerAssist',
    'rollsCompleted','metersPerUnit','throttle','gearTarget','gearExtension','flightStage','groundRoll','groundSurface','rotationSpeed','airborneTime','guidanceReady','smokeActive','startGatePending','afterburner','afterburnerLevel','acceleration','normalG','longitudinalG','bank','turnRate','weather',
    'overspeed','overspeedLimit','speedLimit','buffet','loadWarning','verticalSpeed','groundSpeed','groundDistance',
    'spaceFrame','sun','blackHole','holeDistance','gravity','afloat','overWater','heldSpeed','braking','chuteAt','touchdownTime','sinkRate','landingGrade'];
  const vectors = ['position', 'direction', 'flightPathDirection', 'nextGate', 'nextGateDirection', 'quaternion', 'guidePoint', 'bodyG'];

  function trackMotion(initial, aircraft) {
    const previous = initial.position.clone();
    const velocity = initial.position.clone().set(0, 0, 0);
    let time = initial.time;
    let speed = initial.speed;
    let height = initial.altitude;
    let verticalSpeed = 0;
    let groundSpeed = initial.groundSpeed ?? null;
    let groundDistance = initial.groundDistance ?? 0;
    let chuteUsed = initial.chuteAt != null;
    return t => {
      const dt = t.time - time;
      if (!(dt > 0)) return;
      // 歼-16 仅在跑道着陆后按减速放伞。松键不倒放，复飞和停稳脱伞，本局不重新装填。
      if (aircraft.id === 'j16') {
        const landed = t.groundRoll && t.flightStage === 'landing' && !t.afloat;
        if (!landed || t.afterburner || !t.speed) t.chuteAt = null;
        else if (!chuteUsed && t.braking && t.groundSurface === window.AirshowFlight.runway.surfaceY) {
          t.chuteAt = t.time;
          chuteUsed = true;
        }
      }
      // 用实际仿真位移计算趋势，跨越较长采样间隔时重新计量。
      const reset = dt > .5;
      const climb = t.groundRoll || reset ? 0 : (t.altitude - height) / dt;
      verticalSpeed = reset || t.groundRoll ? 0 : verticalSpeed + (climb - verticalSpeed) * (1 - Math.exp(-dt * 10));
      velocity.subVectors(t.position, previous);
      // 近地视觉以实走距离推进。
      if (reset) groundSpeed = null;
      else {
        const horizontal = Math.hypot(velocity.x, velocity.z) * (t.metersPerUnit || window.AirshowFlight.worldMeters);
        groundDistance += horizontal;
        const kmh = horizontal * 3.6 / dt;
        groundSpeed = groundSpeed === null ? kmh : groundSpeed + (kmh - groundSpeed) * (1 - Math.exp(-dt * 8));
      }
      t.flightPathDirection = !reset && velocity.lengthSq() > 1e-10 ? velocity.normalize() : null;
      t.verticalSpeed = verticalSpeed;
      t.groundSpeed = groundSpeed;
      t.groundDistance = groundDistance;
      t.acceleration = reset ? 0 : (t.speed - speed) / (3.6 * dt);
      previous.copy(t.position);
      time = t.time;
      speed = t.speed;
      height = t.altitude;
    };
  }

  function capture(t) {
    const result = {};
    fields.forEach(key => { if (t[key] !== undefined) result[key] = t[key]; });
    for (const key of vectors) result[key] = t[key]?.clone() || null;
    result.controls = t.controls ? { ...t.controls } : null;
    return result;
  }
  function replaySample(frames, time, showTraffic) {
    if (!frames.length) return null;
    let lo = 0, hi = frames.length - 1;
    while (lo < hi) {
      const mid = Math.ceil((lo + hi) / 2);
      if (frames[mid].time <= time) lo = mid; else hi = mid - 1;
    }
    const a = frames[lo], b = frames[Math.min(lo + 1, frames.length - 1)];
    const u = b.time > a.time ? clamp((time - a.time) / (b.time - a.time), 0, 1) : 0;
    if (showTraffic) showTraffic(a.traffic, b.traffic, u);
    const out = capture(a);
    if (a.freeFX) {
      out.freeFX = a.freeFX;
      if (b.freeFX && (a.freeFX.cloud || b.freeFX.cloud)) {
        // 回放仅保存相对进度。插值跨过消散点时向前结束，避免雾圈倒放。
        const wave = a.freeFX.wave || 0, next = b.freeFX.wave || 0;
        out.freeFX = { ...a.freeFX,
          cloud: a.freeFX.cloud + (b.freeFX.cloud - a.freeFX.cloud) * u,
          wave: wave + ((next < wave ? 1 : next) - wave) * u };
      }
    }
    for (const key of ['position','direction','guidePoint','flightPathDirection','bodyG']) if (a[key] && b[key]) out[key].lerp(b[key], u);
    if (out.direction) out.direction.normalize();
    if (out.flightPathDirection) out.flightPathDirection.normalize();
    if (a.quaternion && b.quaternion) out.quaternion.slerp(b.quaternion, u);
    for (const key of ['speed','altitude','g','progress','structure','deviation','gearExtension','acceleration','normalG','longitudinalG','bank','turnRate','vision','visionGrey','visionBlack','visionRed','visionBlur','signedG','buffet','verticalSpeed','throttle','afterburnerLevel','groundSpeed','groundDistance']) {
      if (Number.isFinite(a[key]) && Number.isFinite(b[key])) out[key] = a[key] + (b[key] - a[key]) * u;
    }
    // 换门时按回放中的飞机位置与当前航门重算距离。
    if (out.position && out.nextGate) out.gateDistance = out.position.distanceTo(out.nextGate);
    out.time = clamp(time, frames[0].time, frames.at(-1).time);
    return out;
  }
  window.AirshowExperience = { capture, replaySample, trackMotion };
})();
