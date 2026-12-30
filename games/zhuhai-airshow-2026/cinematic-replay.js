(() => {
  const { Vector3, MathUtils } = THREE;
  const { clamp, lerp, smoothstep } = MathUtils;
  const vertical = new Vector3(0, 1, 0);
  const shotLabels = {
    runway: '跑道机位', pursuit: '后侧跟拍', profile: '平行跟拍',
    telephoto: '定点长焦', wing: '翼侧近景', front: '迎面跟拍',
    aerial: '高空全景', orbit: '绕机拉远',
  };

  function create(frames) {
    if (frames.length < 2) return null;
    const firstTime = frames[0].time;
    const lastTime = frames.at(-1).time;
    const duration = lastTime - firstTime;
    if (!(duration > 0)) return null;

    function frameIndex(time) {
      let low = 0;
      let high = frames.length - 1;
      while (low < high) {
        const middle = Math.ceil((low + high) / 2);
        if (frames[middle].time <= time) low = middle;
        else high = middle - 1;
      }
      return low;
    }

    function samplePosition(time, output) {
      const i = frameIndex(time);
      const a = frames[i];
      const b = frames[i + 1];
      output.copy(a.position);
      if (b && b.time > a.time) output.lerp(b.position, clamp((time - a.time) / (b.time - a.time), 0, 1));
      return output;
    }

    const before = new Vector3();
    const after = new Vector3();
    const center = new Vector3();
    const direction = new Vector3();
    const side = new Vector3();
    const eye = new Vector3();
    const at = new Vector3();
    const arm = new Vector3();
    const result = { eye, at, fov: 44, shot: null };

    function headingAt(time, output, fallback) {
      samplePosition(time - .65, before);
      samplePosition(time + .65, after);
      output.subVectors(after, before);
      output.y = 0;
      if (output.lengthSq() < .10) {
        output.copy(fallback || frames[frameIndex(time)].direction);
        output.y = 0;
      }
      if (output.lengthSq() < .01) output.set(1, 0, 0);
      return output.normalize();
    }

    // 水滴从机头前方穿过。沿入场航向拍摄整段通场，竖直爬升时也保留当时的上下方向。
    const pass = frames[Math.floor(frames.length / 2)].traffic?.formation;
    if (pass) {
      const up = new Vector3(0, 1, 0).applyQuaternion(pass.basis);
      side.crossVectors(pass.axis, up);
      result.shot = { id: 'droplets', label: '水滴舰队', start: firstTime, end: lastTime, index: 1, total: 1, up };
      return { frame(telemetry, aircraft, aspect) {
        const travel = arm.subVectors(telemetry.position, pass.anchor).dot(pass.axis);
        const distance = Math.max(1.65, (aircraft[0]?.scale.x || 0) * 19);
        eye.copy(pass.anchor).addScaledVector(pass.axis, travel - distance)
          .addScaledVector(up, distance * .29).addScaledVector(side, distance * .42);
        at.copy(eye).addScaledVector(pass.axis, 10).addScaledVector(up, -1.2);
        result.fov = clamp(55 / aspect, 42, 76);
        return result;
      } };
    }

    // 镜头表只取自录下来的飞行帧；从中间跳播也会得到完全一样的构图。
    const takeoffFrame = frames.find((frame, index) => index > 0 && !frame.groundRoll && frames[index - 1].groundRoll);
    const shotCount = duration >= 4.3 ? Math.max(3, Math.round(duration / 6.4))
      : duration >= 2.5 ? 2 : 1;
    const spacing = duration / shotCount;
    const breaks = [firstTime];
    for (let i = 1; i < shotCount; i++) {
      const expected = firstTime + i * spacing;
      const takeoff = takeoffFrame?.time;
      breaks.push(Number.isFinite(takeoff) && Math.abs(takeoff - expected) < spacing * .28 ? takeoff : expected);
    }
    breaks.push(lastTime);

    const airborne = ['pursuit', 'profile', 'front', 'wing', 'aerial', 'telephoto', 'orbit'];
    const ground = ['runway', 'telephoto', 'profile'];
    const recent = [];
    const shots = breaks.slice(0, -1).map((start, i) => {
      const end = breaks[i + 1];
      const middle = lerp(start, end, .5);
      const anchor = samplePosition(middle, new Vector3());
      const heading = headingAt(middle, new Vector3());
      const startHeading = headingAt(lerp(start, end, .15), new Vector3(), heading);
      const endHeading = headingAt(lerp(start, end, .85), new Vector3(), heading);
      const first = frames[frameIndex(start)];
      const middleFrame = frames[frameIndex(middle)];
      const rolling = Boolean(first.groundRoll && middleFrame.groundRoll);
      const banking = startHeading.dot(endHeading) < .58 ||
        Math.max(Math.abs(first.bank || 0), Math.abs(middleFrame.bank || 0)) > 42 ||
        (middleFrame.rollsCompleted || 0) > (first.rollsCompleted || 0);
      const midAltitude = anchor.y;
      // 特技优先拍机翼，加力优先看侧面。连续的特技也会更换不同机位。
      const focus = banking ? 'wing' : middleFrame.afterburner ? 'profile' : airborne[i % airborne.length];
      const fallback = airborne.slice(i % airborne.length).concat(airborne.slice(0, i % airborne.length));
      let id;
      if (rolling) id = ground[i % ground.length];
      else if (i === shotCount - 1 && i > 1) id = recent.at(-1) === 'aerial' ? 'orbit' : 'aerial';
      else if (i === 0) id = 'pursuit';
      else id = [focus, ...fallback].find(candidate => !recent.includes(candidate));
      recent.push(id);
      if (recent.length > 5) recent.shift();
      const sign = rolling || midAltitude < 4 ? (heading.x < 0 ? -1 : 1) : i % 2 === 0 ? -1 : 1;
      return { id, label: shotLabels[id], index: i + 1, total: shotCount, start, end, anchor, heading, sign, rolling };
    });

    function frame(telemetry, aircraft, aspect, reducedMotion) {
      const time = telemetry.time;
      let low = 0;
      let high = shots.length - 1;
      while (low < high) {
        const middle = Math.ceil((low + high) / 2);
        if (shots[middle].start <= time) low = middle;
        else high = middle - 1;
      }
      const shot = shots[low];
      const progress = smoothstep(time, shot.start, shot.end);
      const motion = reducedMotion ? .5 : progress;
      center.set(0, 0, 0);
      for (const exhibit of aircraft) center.add(exhibit.position);
      if (aircraft.length) center.divideScalar(aircraft.length);
      else center.copy(telemetry.position);
      const span = aircraft.reduce((largest, exhibit) => Math.max(largest,
        exhibit.position.distanceTo(center) + exhibit.userData.radius * exhibit.scale.x), .25);
      const factor = Math.max(.09, aircraft[0]?.scale.x / .44 || 1);
      direction.copy(shot.heading);
      if (shot.id === 'pursuit' || shot.id === 'front' || shot.id === 'orbit') {
        headingAt(time, direction, shot.heading);
      }
      side.crossVectors(direction, vertical).multiplyScalar(shot.sign);

      // 跑道长焦固定机位，空中跟拍则用世界上方向，倒飞也不跟着翻转地平线。
      if (shot.id === 'runway' || shot.id === 'telephoto') {
        const runway = shot.rolling;
        const length = Math.max(runway ? 7 : 8, span * 7);
        eye.copy(shot.anchor)
          .addScaledVector(side, length)
          .addScaledVector(shot.heading, length * (runway ? .51 : -.34));
        eye.y = Math.max(runway ? 1.15 : 4.7, shot.anchor.y + span * (runway ? .62 : 1.75));
        if (runway) eye.y += .38 * motion;
        const distance = eye.distanceTo(center);
        const wanted = 2 * Math.atan(span * 3.2 / Math.max(span, distance)) * 180 / Math.PI;
        result.fov = clamp(wanted, 20, 43);
        at.copy(center);
      } else {
        let forward = 0;
        let lateral = 1;
        let rise = .3;
        let distance = 1;
        let fov = 41;
        switch (shot.id) {
          case 'pursuit':
            forward = -.94;
            lateral = lerp(.34, .68, motion);
            rise = lerp(.29, .44, motion);
            fov = 47;
            break;
          case 'profile':
            forward = lerp(-.53, .22, motion);
            rise = .32;
            fov = 38;
            break;
          case 'front':
            forward = 1;
            lateral = lerp(.82, .52, motion);
            rise = .38;
            fov = 41;
            break;
          case 'wing':
            forward = -.19;
            rise = .10;
            fov = 44;
            distance = .87;
            break;
          case 'aerial':
            forward = lerp(-.57, -.35, motion);
            rise = 1.39;
            distance = lerp(1.58, 2.07, motion);
            fov = 47;
            break;
          case 'orbit':
            forward = lerp(-.96, -.22, motion);
            lateral = lerp(.33, 1, motion);
            rise = lerp(.22, .44, motion);
            distance = lerp(1.05, 1.44, motion);
            fov = 45;
            break;
        }
        const viewWidth = Math.min(.76, aspect * .78);
        const framing = Math.sin(Math.atan(Math.tan(fov * Math.PI / 360) * Math.max(.31, viewWidth)));
        const fit = Math.max(4.5 * factor, span * 1.29 / framing);
        arm.copy(direction).multiplyScalar(forward).addScaledVector(side, lateral).addScaledVector(vertical, rise);
        eye.copy(center).addScaledVector(arm.setLength(fit * distance), 1);
        eye.y = Math.max(telemetry.groundRoll ? .85 : 1.1, eye.y);
        // 镜头给航向留少许空间，飞机仍保持在上下黑边之间。
        const lead = (shot.id === 'aerial' ? .12 : .072) * smoothstep(aspect, .60, 1.22);
        at.copy(center).addScaledVector(direction, Math.min(eye.distanceTo(center) * lead, span * .68));
        result.fov = fov;
      }
      result.shot = shot;
      return result;
    }

    return { frame };
  }

  window.AirshowCinematicReplay = { create };
})();
