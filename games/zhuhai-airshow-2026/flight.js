(() => {
  const T = THREE;
  const { Vector3, Quaternion, Matrix4, MathUtils } = T;
  const clamp = MathUtils.clamp;
  const worldMeters = 38;
  const runwayLength = 528;
  // 固定翼通场的最远引导点约在 x=242，道面继续延伸至 x=264。保留两种起飞的出发点。
  const runway = Object.freeze({ length: runwayLength, width: 9.2, z: -15.6, surfaceY: .012,
    shoulder: .50, stopway: 8, threshold: runwayLength * .5 - 1.8,
    startX: -118, trainingStartX: -82 });
  const apron = Object.freeze({ length: 188, width: 33, z: 6, surfaceY: 0 });
  const timeScale = 2.1;
  const sampleCount = 240;
  const modeFractions = Object.freeze([0.27, 0.47, 0.70, 1]);
  const trainingSpeeds = Object.freeze([240, 340, 440, 520]);
  const visionRules=Object.freeze({positive:2.5,negative:-1.2,positiveGrace:2,negativeGrace:1.8});
  const origin = new Vector3();
  const up = new Vector3(0, 1, 0);
  const forward = new Vector3(0, 0, -1);
  const right = new Vector3(1, 0, 0);
  const standardGravity = 9.80665;
  const inverseLoadAttitude = new Quaternion();
  const airspaceMin = new Vector3(-48, 0, -28);
  const airspaceMax = new Vector3(48, 43, 28);
  const vector = ([x, y, z = 0]) => new Vector3(x, y, z);

  // 用米制空速与航迹方向重建速度向量。场景的位移倍率不参与仪表读数。
  // 比力为速度变化率减重力。机体坐标的 X 向右、Y 向上、负 Z 向前。
  function measureBodyG(telemetry, previousSpeed, previousDirection, dt, direction = telemetry.direction) {
    if (dt < 1e-6) return;
    const load = telemetry.bodyG;
    const averageSpeed = (telemetry.speed + previousSpeed) * .5;
    const speedDelta = telemetry.speed - previousSpeed;
    // 转向项投影到航迹的正交平面，离散转弯不会凭空增加沿航迹的加速度。
    load.copy(direction).multiplyScalar(direction.dot(previousDirection)).sub(previousDirection)
      .multiplyScalar(averageSpeed).addScaledVector(direction, speedDelta)
      .multiplyScalar(1 / (3.6 * standardGravity * dt));
    load.y += 1;
    load.applyQuaternion(inverseLoadAttitude.copy(telemetry.quaternion).invert());
  }

  function pavedHeight({ x, z }) {
    if (Math.abs(x) <= runway.length / 2 + runway.stopway && Math.abs(z - runway.z) <= runway.width / 2 + runway.shoulder) {
      return runway.surfaceY;
    }
    return Math.abs(x) <= apron.length / 2 && Math.abs(z - apron.z) <= apron.width / 2 ? apron.surfaceY : null;
  }

  function takeoffPerformance(route, aircraft) {
    return {
      rotationSpeed: route.quick ? 190 : aircraft.handling.rotationSpeed,
      groundAcceleration: route.quick ? 70 : 24 * (.72 + .28 * aircraft.stats.acceleration / 93),
    };
  }

  function createLandingRoll(t, finish, gear, takeoff) {
    const headingFrame = new Matrix4();
    const rotation = new Quaternion();
    const previousDirection = new Vector3();
    let heading = Math.atan2(t.direction.z, t.direction.x);
    let clearance = t.groundRoll ? t.position.y - t.groundSurface : 0;
    let pitch = 0;
    if (takeoff && t.groundRoll) t.rotationSpeed = takeoff.rotationSpeed;
    const setGroundAttitude = () => {
      t.direction.set(Math.cos(heading), 0, Math.sin(heading));
      t.quaternion.setFromRotationMatrix(headingFrame.lookAt(origin, t.direction, up))
        .multiply(rotation.setFromAxisAngle(right, pitch));
    };

    return {
      contact(groundSafety, water = null) {
        const afloat = water !== null;
        const surface = afloat ? water : gear ? pavedHeight(t.position) : null;
        const contactY = surface === null ? null : surface + (afloat ? gear.floatHeight() : gear.height() - runway.surfaceY);
        const impactHeight = contactY === null ? groundSafety : Math.min(groundSafety, contactY - .025);
        if (t.position.y > (contactY ?? impactHeight)) return false;
        if (afloat) {
          // 游戏允许轻微带坡度着水，放轮、倒飞或陡降仍会撞水。
          const gearOut = t.gearTarget !== 0 || gear.extension() > .05;
          const upright = previousDirection.copy(up).applyQuaternion(t.quaternion).y;
          if (gearOut || upright < .88 || -t.direction.y * t.speed / 3.6 > 12) {
            t.crashed = true;
            finish('incident', gearOut ? '水上降落前请完全收起起落架' : '撞击水面，请放平机翼、减缓下降');
            return true;
          }
        }
        const wheelsDown = gear && t.gearTarget === 1 && gear.extension() >= .95;
        if (afloat || (wheelsDown && contactY !== null)) {
          // 在接地自动调平前记录沉降率和姿态，供缓冲、回放与评价共用。
          t.touchdownTime = t.time;
          t.sinkRate = Math.max(0, -t.direction.y * t.speed / 3.6);
          const level = previousDirection.copy(up).applyQuaternion(t.quaternion).y > .95;
          t.landingGrade = !level || t.sinkRate > 9 ? '重着陆' : t.sinkRate <= 2.5 ? '轻柔' : '平稳';
          t.heldSpeed = 0;
          clearance = contactY - surface;
          heading = Math.atan2(t.direction.z, t.direction.x);
          pitch = 0;
          t.position.y = contactY;
          t.afloat = afloat;
          setGroundAttitude();
          Object.assign(t, { flightStage: 'landing', groundRoll: true, groundSurface: surface, airborneTime: 0, guidanceReady: false,
            altitude: t.position.y * t.metersPerUnit, signedG: 1, normalG: 1, longitudinalG: 0, g: 1, risk: 0,
            bank: 0, turnRate: 0, loadWarning: '', overspeed: false, buffet: 0, afterburner: false, afterburnerLevel: 0,
            throttle: .12, attitude: '着陆滑跑', status: '着陆滑跑', event: '', assistedControls: null });
          if (afloat) {
            t.altitude = t.clearance = 0;
            t.attitude = t.status = '水面滑行';
          }
          if (takeoff) t.rotationSpeed = takeoff.rotationSpeed;
          t.bodyG.set(0, 1, 0);
          return true;
        }
        if (t.position.y >= impactHeight) return false;
        // 仅实际撞地触发断联，正常接地、滑跑偏出和主动中止都沿用原结算。
        t.crashed = true;
        finish('incident', gear ? (wheelsDown ? '在跑道或机坪外触地' : '起落架未放到位，触地判负') : '触及地面安全线');
        return true;
      },
      step(dt, yaw = 0, pull = 0, boosting = false, boostPower = 0) {
        t.time += dt;
        const before = t.speed;
        const speedChange = takeoff ? MathUtils.lerp(boosting ? 0 : -24, takeoff.groundAcceleration, boostPower) : -24;
        t.speed = Math.max(0, before + (t.braking ? -72 : speedChange) * dt);
        const rotate = boosting && pull > 0 && t.speed >= takeoff?.rotationSpeed;
        pitch = MathUtils.damp(pitch, rotate ? .15 : 0, 5, dt);
        heading += clamp(yaw, -1, 1) * .12 * Math.min(1, before / 200) * dt;
        previousDirection.copy(t.direction);
        setGroundAttitude();
        t.position.addScaledVector(t.direction, (before + t.speed) * .5 / 3.6 / t.metersPerUnit * dt);
        const surface = t.afloat ? gear.waterSurface(t.position, t.map) : pavedHeight(t.position);
        if (surface === null) {
          if (t.afloat) t.crashed = true;
          return finish('incident', t.afloat ? '水面滑行触岸' : '着陆滑跑偏出道面');
        }
        if (t.afloat) clearance = gear.floatHeight();
        t.groundSurface = surface;
        t.position.y = surface + clearance;
        t.altitude = t.afloat ? 0 : t.position.y * t.metersPerUnit;
        t.acceleration = (t.speed - before) / (3.6 * dt);
        t.longitudinalG = t.acceleration / standardGravity;
        t.g = Math.hypot(1, t.longitudinalG);
        measureBodyG(t, before, previousDirection, dt);
        t.attitude = t.status = t.afloat ? (t.speed > 0 ? '水面滑行' : '水面停泊')
          : pitch > .03 ? '抬轮' : t.speed > 0 ? '着陆滑跑' : '已停稳';
        if (rotate && pitch > .09) {
          // 从本次滑跑位置抬轮，保留已经通过的航门和本局时间。
          t.direction.copy(forward).applyQuaternion(t.quaternion);
          t.position.y += .025;
          Object.assign(t, { flightStage: 'airborne', groundRoll: false, airborneTime: 0, guidanceReady: true,
            altitude: t.afloat ? 0 : t.position.y * t.metersPerUnit, afloat: false, attitude: '爬升', status: '重新起飞' });
          return true;
        }
        if (!t.speed && t.gatesTotal > 0 && t.nextGateIndex === t.gatesTotal) finish('complete', '安全着陆');
        return false;
      }
    };
  }

  function preset(label, points, roll = 0) {
    return { label, points: points.map(vector), roll };
  }

  function patternPreset(label, path) {
    const curve = new T.Curve();
    // CurvePath 按各段弧长取点，这一层保留飞行控制器使用的目标向量参数。
    curve.getPointAt = curve.getPoint = (u, target = new Vector3()) => target.copy(path.getPoint(u));
    curve.getTangentAt = curve.getTangent;
    curve.getLength = () => path.getLength();
    const points = curve.getSpacedPoints(40).map(point => point.set(
      Number(point.x.toFixed(2)), Number(point.y.toFixed(2)), 0));
    curve.points = points;
    return { label, points, curve, roll: 0 };
  }

  function heartPath() {
    const side = [
      [[0, 8], [4.2, 8], [20, 22], [20, 31.2]],
      [[20, 31.2], [20, 36.6], [15.8, 39.4], [11, 39.4]],
      [[11, 39.4], [6, 39.4], [3.8, 32.8], [0, 32.8]]
    ];
    const path = new T.CurvePath();
    // 左半边使用右半边的镜像，保持尖底、凹口与两侧弧线对称。
    const mirrored = side.slice().reverse().map(segment => segment.slice().reverse().map(([x, y]) => [-x, y]));
    for (const segment of [...side, ...mirrored]) path.add(new T.CubicBezierCurve3(...segment.map(vector)));
    return path;
  }

  function starPath() {
    const vertices = [3, 1, 4, 2, 0].map(index => {
      const angle = index * Math.PI * .4;
      return new Vector3(17 * Math.sin(angle), 23 + 17 * Math.cos(angle), 0);
    });
    const corners = vertices.map((tip, index) => ({
      tip, entry: tip.clone().lerp(vertices[(index + 4) % 5], .13),
      exit: tip.clone().lerp(vertices[(index + 1) % 5], .13)
    }));
    const path = new T.CurvePath();
    // 五个尖角采用相同的圆弧近似，直线部分保留正五角星的交点和比例。
    const handle = (4 / 3) * Math.tan(Math.PI / 5) / Math.tan(Math.PI * .4);
    corners.forEach(({ exit }, index) => {
      const next = corners[(index + 1) % 5];
      path.add(new T.LineCurve3(exit, next.entry));
      path.add(new T.CubicBezierCurve3(next.entry, next.entry.clone().lerp(next.tip, handle),
        next.exit.clone().lerp(next.tip, handle), next.exit));
    });
    return path;
  }

  const presets = {
    loop: preset('大回环', [[-35, 9], [-21, 9], [-5, 9], [5, 13], [9, 22], [5, 31],
      [-4, 35], [-13, 31], [-17, 22], [-13, 13], [-4, 9], [13, 9], [30, 9]]),
    cobra: preset('眼镜蛇', [[-33, 12], [-22, 12], [-11, 13], [-4, 17], [-0.4, 25],
      [3.9, 26], [10, 21], [21, 16], [32, 16]]),
    rolls: preset('连续滚转', [[-35, 10], [-26, 12], [-16, 16], [-5, 20], [7, 20],
      [19, 18], [32, 15]], 3),
    spiral: preset('螺旋爬升', [[-32, 9], [-20, 10, 2], [-9, 13, 5], [2, 17, 1],
      [10, 21, -9], [8, 27, -16], [-1, 32, -17], [-11, 37, -9],
      [-7, 40, 2], [6, 41, 5], [22, 40, 1]], 1),
    s: preset('S 形变向', [[-35, 15], [-24, 19], [-15, 25], [-7, 25], [2, 20], [10, 13],
      [19, 11], [29, 15], [36, 20]]),
    pass: preset('通场飞行', [[-38, 15], [-26, 12], [-13, 10], [0, 10], [13, 10], [27, 11], [39, 15]]),
    heart: patternPreset('爱心航迹', heartPath()),
    star: patternPreset('五角星航迹', starPath()),
    smile: preset('微笑航迹', [[-26, 30], [-23, 24], [-19, 19], [-13, 15], [-7, 12],
      [0, 11], [7, 12], [13, 15], [19, 19], [23, 24], [26, 30]]),
    circle: preset('平缓盘旋', [[-20, 19, 0], [-14, 20, -14], [0, 21, -20], [14, 22, -14], [20, 22, 0],
      [14, 21, 14], [0, 20, 20], [-14, 19, 14], [-20, 19, 0]]),
    precise: preset('精确航线', [[-35, 12], [-24, 12], [-13, 13], [-2, 17],
      [9, 22], [20, 23], [31, 23]]),
    formation: preset('编队彩烟', [[-36, 11], [-23, 12], [-11, 16], [1, 22], [12, 27], [23, 26], [35, 24]])
  };

  class AirspaceCurve extends T.CatmullRomCurve3 {
    getPoint(t, target) {
      return super.getPoint(t, target).clamp(airspaceMin, airspaceMax);
    }
  }

  function hotspotPositions(profile) {
    const peaks = [];
    for (let i = 2; i < profile.length - 2; i++) {
      const value = profile[i];
      if (value >= 0.077 && value > profile[i - 1] && value >= profile[i + 1]) {
        peaks.push({ u: i / (profile.length - 1), value });
      }
    }
    const isolated = [];
    for (const { u } of peaks.sort((a, b) => b.value - a.value)) {
      if (isolated.every(other => Math.abs(other - u) > 0.065)) isolated.push(u);
      if (isolated.length === 8) break;
    }
    return isolated.sort((a, b) => a - b);
  }

  function buildRoute(points, presetId = '') {
    const pattern = Object.hasOwn(presets, presetId) ? presets[presetId].curve : null;
    if (pattern) {
      const length = pattern.getLength();
      return { ...describeRoute(pattern, length, Math.max(sampleCount, Math.ceil(length * 4))), pattern: presetId };
    }
    const controls = [];
    for (const p of points || []) {
      if (!p || !Number.isFinite(p.x) || !Number.isFinite(p.y) || !Number.isFinite(p.z ?? 0)) continue;
      const point = new Vector3(p.x, p.y, p.z ?? 0).clamp(airspaceMin, airspaceMax);
      if (!controls.length || controls.at(-1).distanceToSquared(point) >= 0.0625) controls.push(point);
    }
    if (controls.length < 2) return null;
    const curve = new AirspaceCurve(controls, false, 'centripetal');
    curve.arcLengthDivisions = Math.min(1600, Math.max(480, controls.length * 8));
    const length = curve.getLength();
    if (length < 0.5) return null;
    return describeRoute(curve, length, sampleCount);
  }

  function describeRoute(curve, length, divisions) {
    const samples = curve.getSpacedPoints(divisions);
    // 使用等弧长采样估计转弯强度，密集绘图点不会平白抬高载荷。
    const curvature = new Float32Array(samples.length);
    const incoming = new Vector3();
    const outgoing = new Vector3();
    for (let i = 1; i < samples.length - 1; i++) {
      incoming.subVectors(samples[i], samples[i - 1]);
      outgoing.subVectors(samples[i + 1], samples[i]);
      const distance = (incoming.length() + outgoing.length()) * 0.5;
      curvature[i] = distance > 0.001 ? Math.min(1.6, incoming.angleTo(outgoing) / distance) : 0;
    }
    const profile = curvature.map((value, i) => {
      const start = Math.max(1, i - 2);
      const end = Math.min(curvature.length - 1, i + 3);
      let sum = 0;
      for (let j = start; j < end; j++) sum += curvature[j];
      return sum / (end - start);
    });
    return {
      curve, length, profile, maxY: Math.max(...samples.map(p => p.y)),
      maxCurvature: Math.max(...profile), risks: hotspotPositions(profile)
    };
  }

  // 去掉手绘区域单像素左右的折动；大于容差的转折点仍然保留。
  function simplifyPreviewControls(points) {
    const retained = new Set([0, points.length - 1]);
    const segment = new Vector3();
    const offset = new Vector3();
    const spans = [[0, points.length - 1]];
    while (spans.length) {
      const [first, last] = spans.pop();
      const start = points[first];
      segment.subVectors(points[last], start);
      const lengthSquared = segment.lengthSq();
      let furthest = -1;
      let greatest = .18 ** 2;
      for (let i = first + 1; i < last; i++) {
        offset.subVectors(points[i], start);
        const fraction = clamp(offset.dot(segment) / (lengthSquared || 1), 0, 1);
        const distance = offset.addScaledVector(segment, -fraction).lengthSq();
        if (distance > greatest) {
          greatest = distance;
          furthest = i;
        }
      }
      if (furthest < 0) continue;
      retained.add(furthest);
      spans.push([first, furthest], [furthest, last]);
    }
    return points.filter((_, index) => retained.has(index));
  }

  const previews = new WeakMap();
  function preparePreviewRoute(route) {
    if (previews.has(route)) return previews.get(route);
    if (route?.pattern) {
      previews.set(route, route);
      return route;
    }
    if (!route?.curve?.points) return route;
    const controls = simplifyPreviewControls(route.curve.points);
    const smoothSource = controls.length === route.curve.points.length ? route.curve
      : new AirspaceCurve(controls, false, 'centripetal');
    if (smoothSource !== route.curve) smoothSource.arcLengthDivisions = route.curve.arcLengthDivisions;
    const sections = clamp(Math.ceil(smoothSource.getLength() / 1.45), 4, 600);
    const samples = smoothSource.getSpacedPoints(sections);
    // 首尾向外延伸一段以保持起终点。内部 B 样条的转向和曲率连续。
    samples.unshift(samples[0].clone().multiplyScalar(2).sub(samples[1]));
    samples.push(samples.at(-1).clone().multiplyScalar(2).sub(samples.at(-2)));
    const curve = new T.Curve();
    curve.arcLengthDivisions = Math.min(2400, Math.max(480, sections * 6));
    curve.getPoint = (t, out = new Vector3()) => {
      const offset = clamp(t, 0, 1) * sections;
      const section = Math.min(sections - 1, Math.floor(offset));
      const u = offset - section;
      const squared = u * u;
      const cubed = squared * u;
      return out.copy(samples[section]).multiplyScalar((1 - u) ** 3 / 6)
        .addScaledVector(samples[section + 1], (4 - 6 * squared + 3 * cubed) / 6)
        .addScaledVector(samples[section + 2], (1 + 3 * u + 3 * squared - 3 * cubed) / 6)
        .addScaledVector(samples[section + 3], cubed / 6);
    };
    const preview = { ...route, ...describeRoute(curve, curve.getLength(), Math.max(sampleCount, sections * 2)),
      planningRoute: route };
    previews.set(route, preview);
    previews.set(preview, preview);
    return preview;
  }

  // 飞行节奏与数值均为游戏设定，模型机型不绑定任何真实飞行包线。
  const roleSettings = {
    jet: { top: 1240, lift: 1 },
    trainer: { top: 925, lift: 0.94 },
    heavy: { top: 780, lift: 0.58 },
    heli: { top: 310, lift: 0.25, pace: 1.55 },
    drone: { top: 670, lift: 0.65, vision: 0 }
  };

  function gameSpeed(rating, role) {
    return rating > 100 ? rating : role.top * (0.58 + 0.42 * clamp(rating / 100, 0, 1));
  }

  function throttleFor(mode) {
    return modeFractions[clamp(Math.trunc(mode) || 0, 0, 3)];
  }

  function speedProfile(aircraft, calibrated, speedScale=1) {
    const role = roleSettings[aircraft.role] || roleSettings.jet;
    const record = aircraft.physical;
    // 展演空域始终靠近地面，来源同时披露近地上限时优先采用。
    const publicLimit = record?.lowAltitudeMaxSpeed ?? record?.maxSpeed;
    const maxPublished = record?.sourceLabel && Number.isFinite(publicLimit) && publicLimit > 0;
    const cruisePublished = record?.sourceLabel && Number.isFinite(record.cruise) && record.cruise > 0;
    const hasSpeedReference = Boolean(calibrated && (maxPublished || cruisePublished));
    const gameMax = gameSpeed(aircraft.stats.speed, role);
    const maxSpeed = hasSpeedReference
      ? maxPublished ? publicLimit : Math.max(gameMax, record.cruise)
      : gameMax;
    const pace = hasSpeedReference ? 1 : timeScale * (role.pace ?? 1);
    const speedAt = mode => {
      if (!hasSpeedReference || !cruisePublished) return maxSpeed * throttleFor(mode);
      // 巡航速度来自公开数据，其他挡位仍保留游戏系数。
      const fraction = throttleFor(mode);
      const cruise = Math.min(maxSpeed, record.cruise);
      if (fraction <= modeFractions[1]) return cruise * fraction / modeFractions[1];
      return MathUtils.lerp(cruise, maxSpeed, (fraction - modeFractions[1]) / (1 - modeFractions[1]));
    };
    return { pace, maxSpeed, speedAt:mode=>speedAt(mode)*speedScale, hasSpeedReference };
  }

  function previewSpeedPlan(route, aircraft, { pace, maxSpeed, turnLimit = 1.72, braking, loadBudget, turnLoadScale }) {
    const role = roleSettings[aircraft.role] || roleSettings.jet;
    const acceleration = braking ?? (36 + aircraft.stats.acceleration * 1.6);
    const airframeLoad = Math.max(.65, aircraft.stats.g * .76 - 1);
    // 精确图案为连续弯道留出飞行员余量，并把航迹推进倍率计入所需载荷。
    const availableLoad = loadBudget ?? (route.pattern && role.vision !== 0
      ? Math.min(airframeLoad, (visionRules.positive - 1) * .8) : airframeLoad);
    const loadScale = turnLoadScale ?? (route.pattern ? pace : role.lift);
    const limits = route.profile.map(curvature => {
      if (curvature < .00001) return maxSpeed;
      const loadLimit = Math.sqrt(availableLoad * worldMeters * 9.81 / (curvature * loadScale));
      const rotationLimit = (route.metersPerUnit || worldMeters) * turnLimit / (curvature * pace);
      return Math.min(maxSpeed, 3.6 * Math.min(loadLimit, rotationLimit));
    });
    // 从下一处限速点向前留出制动距离，高速挡也能在折返点之前减速。
    const effectiveMeters = route.length * (route.metersPerUnit || worldMeters) / ((limits.length - 1) * pace);
    const stepEnergy = 2 * acceleration * effectiveMeters * 3.6;
    for (let i = limits.length - 2; i >= 0; i--) {
      limits[i] = Math.min(limits[i], Math.sqrt(limits[i + 1] ** 2 + stepEnergy * .95));
    }
    const limitAt = u => {
      const last = limits.length - 1;
      const index = Math.min(last - 1, Math.floor(u * last));
      return MathUtils.lerp(limits[index], limits[index + 1], u * last - index);
    };
    return { limits, limitAt, acceleration, effectiveMeters, stepEnergy };
  }

  function estimateDuration(route, aircraft, mode = 1, opts = {}) {
    if(route.quick) return route.length * worldMeters * 3.6 / trainingSpeeds[clamp(Math.trunc(mode)||0,0,3)];
    const profile = speedProfile(aircraft, opts.calibrated,route.speedScale||1);
    if (previews.has(route) && previews.get(route) === route) {
      const { limits, effectiveMeters, stepEnergy } = previewSpeedPlan(route, aircraft, profile);
      const cruiseSpeed = profile.speedAt(mode);
      let speed = Math.min(profile.speedAt(1), limits[0]);
      let time = 0;
      for (let i = 1; i < limits.length; i++) {
        const target = Math.min(cruiseSpeed, limits[i]);
        const next = clamp(target, Math.sqrt(Math.max(0, speed ** 2 - stepEnergy * 1.15)),
          Math.sqrt(speed ** 2 + stepEnergy));
        time += effectiveMeters * 7.2 / (speed + next);
        speed = next;
      }
      return time;
    }
    return route.length * (route.metersPerUnit || worldMeters) * 3.6 / (profile.speedAt(mode) * profile.pace);
  }

  // 扩大三维坐标中的航线，保持米/单位和飞机实际移动速度不变。
  function prepareRoute(route, aircraft, mode = 1, opts = {}) {
    if (!route) return null;
    const quick=Number(opts.targetDuration)>0 && Number(opts.targetDuration)<=20;
    const base = { ...route, quick, metersPerUnit: worldMeters, playScale: 1 };
    const groundSeconds = opts.takeoff ? 8 : 0;
    const plannedSessionSeconds = 85.4;
    const profile=speedProfile(aircraft,opts.calibrated);
    const start = route.curve.getPointAt(0);
    const minimumY = Math.min(...route.curve.getSpacedPoints(sampleCount).map(p => p.y));
    const cruiseUnits=profile.speedAt(mode)/3.6*profile.pace/worldMeters;
    // 保留演习原有的滑跑、进入图案和跟飞时长。高位起点留温和爬升距离，
    // 不再用最高加力速度硬放大整张图；折返图案通过减少门数留出反应空间。
    const entryDistance = scale => opts.takeoff ? Math.hypot(8+Math.max(20,(3.1+(start.y-minimumY)*scale)/Math.tan(MathUtils.degToRad(12))),3.1+(start.y-minimumY)*scale) : 0;
    let scale = 1, speedScale = 1;
    if (quick) {
      scale = clamp(Number(opts.targetDuration) / estimateDuration(base, aircraft, mode, opts), .005, 8192);
    } else {
      const flightSeconds = plannedSessionSeconds - groundSeconds;
      const totalDistance = ratio => route.length * ratio + entryDistance(ratio);
      let maximumScale = 8192;
      const maximumEntry = 4000 / worldMeters;
      if (entryDistance(maximumScale) > maximumEntry) {
        let lo = .001, hi = maximumScale;
        for (let i = 0; i < 48; i++) {
          const mid = (lo + hi) * .5;
          if (entryDistance(mid) > maximumEntry) hi = mid;
          else lo = mid;
        }
        maximumScale = lo;
        // 用正常挡计算本航线的统一航速标尺。选高挡也不会压低其他档位和加力上限。
        const normalCruiseUnits = profile.speedAt(1) / 3.6 * profile.pace / worldMeters;
        speedScale = Math.min(1, totalDistance(maximumScale) / (flightSeconds * normalCruiseUnits));
      }
      const plannedDistance = cruiseUnits * speedScale * flightSeconds;
      let lo = .001, hi = maximumScale;
      for (let i = 0; i < 48; i++) {
        const mid = (lo + hi) * .5;
        if (totalDistance(mid) > plannedDistance) hi = mid;
        else lo = mid;
      }
      scale = (lo + hi) * .5;
    }
    let gateCount=quick?3:6;
    const reactionMeters=quick?0:Math.min(500,profile.speedAt(mode)*speedScale/3.6*profile.pace*4);
    if(!quick)while(gateCount>4){
      const pts=route.curve.getSpacedPoints(gateCount);
      if(pts.slice(1).every((p,i)=>p.distanceTo(pts[i])*scale*worldMeters>=reactionMeters))break;
      gateCount--;
    }
    const lift = (start.y - minimumY) * (opts.takeoff && !quick ? scale : scale - 1);
    const verticalOffset = new Vector3(0, lift, 0);
    // 保留图案比例与最低离地高度，按约 12° 爬升留足进入绘制起点的距离。
    // 不再把高位起点紧贴跑道，也不会因起点后的下坡把图案埋进地面。
    const takeoffX = quick ? runway.trainingStartX : runway.startX;
    const entryX = takeoffX + 8 + (quick ? 0 : Math.max(20, (3.3 + lift - .2) / Math.tan(MathUtils.degToRad(12))));
    if(opts.takeoff) verticalOffset.add(new Vector3(entryX-start.x,3.3-start.y,runway.z-start.z));
    const placeInWorld = point => point.sub(start).multiplyScalar(scale).add(start).add(verticalOffset);
    const toWorld = point => placeInWorld(point.clone());
    const toPlan = point => point.clone().sub(verticalOffset).sub(start).divideScalar(scale).add(start);
    const curve = new T.Curve();
    // 航门引导每帧采样多次，直接将结果写入调用方的向量。
    curve.getPoint = (t, target = new Vector3()) => placeInWorld(route.curve.getPoint(t, target));
    curve.getPointAt = (t, target = new Vector3()) => placeInWorld(route.curve.getPointAt(t, target));
    curve.getTangent = (t, target = new Vector3()) => route.curve.getTangent(t, target);
    curve.getTangentAt = (t, target = new Vector3()) => route.curve.getTangentAt(t, target);
    curve.getLength = () => route.length * scale;
    const bounds = new T.Box3().setFromPoints(curve.getSpacedPoints(sampleCount));
    const entryOrigin = opts.takeoff && !quick ? new Vector3(takeoffX,.2,runway.z) : null;
    const plannedSpeed = cruiseUnits * speedScale;
    const entrySeconds = quick ? 0 : entryDistance(scale) / plannedSpeed;
    const plannedTotalSeconds = quick ? 28 : route.length * scale / plannedSpeed + entrySeconds + groundSeconds;
    // 起飞至起点同属可飞空域，但不算入绘制图案或图案评分。
    if(entryOrigin)bounds.expandByPoint(entryOrigin);
    return { ...base, curve, length: route.length * scale, playScale: scale, toWorld, toPlan, bounds,
      entryOrigin, speedScale, plannedTotalSeconds, entrySeconds,
      gateCount,minimumGateMeters:reactionMeters,
      takeoff: Boolean(opts.takeoff),startGate:Boolean(opts.takeoff&&!quick),
      planningRoute: route, profile: route.profile.map(value => value / scale),
      maxCurvature: route.maxCurvature / scale, maxY: bounds.max.y };
  }

  function gateLayout(route) {
    const count = route.gateCount || clamp(Math.ceil((route.planningRoute || route).length / 10), 6, 32);
    return {
      points: route.curve.getSpacedPoints(count).slice(route.startGate?0:1),startGate:Boolean(route.startGate),
      directions: route.startGate?[new Vector3(1,0,0),...Array.from({length:count},(_,i)=>route.curve.getTangentAt((i+1)/count))]
        :Array.from({ length: count }, (_, i) => route.curve.getTangentAt((i + 1) / count)),
      radius: route.gateCount ? 4.5 : clamp((route.planningRoute || route).length / count * .27, .65, 2.7)
    };
  }

  // 在当前航门区间寻找曲线上最近点，交叉/闭合图案不会跳到另一段。
  function createPathGuide(route){
    const count=720,samples=route.curve.getSpacedPoints(count),segment=new Vector3(),offset=new Vector3(),nearest=new Vector3();
    const candidate=new Vector3();
    return t=>{
      const gates=route.gateCount||Math.max(1,(t.gatesTotal||1)-(route.startGate?1:0));
      const index=t.nextGateIndex??t.gatesVisited??0,meters=route.metersPerUnit||worldMeters;
      const speedUnits=Math.max(.5,(t.speed||300)/3.6/meters);
      if(route.startGate&&index===0){
        const start=route.entryOrigin||t.position,end=samples[0];segment.subVectors(end,start);offset.subVectors(t.position,start);
        const u=clamp(offset.dot(segment)/(segment.lengthSq()||1),0,1);
        nearest.copy(start).addScaledVector(segment,u);
        const point=nearest.clone().addScaledVector(segment.clone().normalize(),Math.min(nearest.distanceTo(end),speedUnits*2));
        return {point,nearest:nearest.clone(),u:0,error:t.position.distanceTo(nearest),entry:true};
      }
      const gate=index-(route.startGate?1:0),from=clamp(gate/gates,0,1),to=clamp((gate+1)/gates,0,1);
      let best=Infinity,u=from;
      for(let i=Math.floor(from*count);i<Math.min(count,Math.ceil(to*count));i++){
        segment.subVectors(samples[i+1],samples[i]);offset.subVectors(t.position,samples[i]);
        const local=clamp(offset.dot(segment)/(segment.lengthSq()||1),0,1);
        const distance=t.position.distanceToSquared(candidate.copy(samples[i]).addScaledVector(segment,local));
        if(distance<best){best=distance;u=clamp((i+local)/count,from,to);nearest.copy(candidate);}
      }
      const ahead=Math.min(1,u+clamp(speedUnits*.8,.8,8)/route.length);
      return {point:route.curve.getPointAt(ahead),nearest:nearest.clone(),u,error:Math.sqrt(best),entry:false};
    };
  }

  // 游戏化的持续头脚向载荷暴露：+G 灰/黑视，-G 红视；不是医学耐受度预测。
  function updateVision(exposure,signedG,dt,factor=1){
    const positive=Math.max(0,(signedG||0)-visionRules.positive),negative=Math.max(0,visionRules.negative-(signedG||0));
    exposure.positiveHold=positive>0?(exposure.positiveHold||0)+dt:0;
    exposure.negativeHold=negative>0?(exposure.negativeHold||0)+dt:0;
    // 默认低速通场的连续急转也能触发；两秒宽限仍避免短促修正改变视野。
    const accumulatingPositive=positive>0&&exposure.positiveHold>visionRules.positiveGrace;
    const accumulatingNegative=negative>0&&exposure.negativeHold>visionRules.negativeGrace;
    exposure.positive=clamp((exposure.positive||0)+dt*(accumulatingPositive?(.16+positive*.04)*factor:-.24),0,1.8);
    exposure.negative=clamp((exposure.negative||0)+dt*(accumulatingNegative?(.18+negative*.06)*factor:-.30),0,1.8);
    if(!factor)exposure.positive=exposure.negative=exposure.positiveHold=exposure.negativeHold=0;
    const grey=MathUtils.smoothstep(exposure.positive,.12,.90);
    const black=MathUtils.smoothstep(exposure.positive,.85,1.60);
    const red=MathUtils.smoothstep(exposure.negative,.15,1.25);
    exposure.lossTime=Math.max(0,(exposure.lossTime||0)+dt*(exposure.positive>1.65||exposure.negative>1.65?1:-2));
    return {vision:Math.max(black,red),visionGrey:grey,visionBlack:black,visionRed:red,
      visionBlur:Math.max(grey*.65,black,red*.8),visionLoss:exposure.lossTime>=1.5};
  }

  // 自动预演复用手飞控制器，只切换操纵输入的来源。
  function createFlight(route, aircraft, opts = {}) {
    const prepared = route.planningRoute ? route : preparePreviewRoute(route);
    const flight = window.AirshowManual.createFlight(prepared, aircraft, opts);
    flight.automatic = true;
    return flight;
  }

  window.AirshowFlight = { presets, buildRoute, createFlight, estimateDuration, prepareRoute, preparePreviewRoute,
    gateLayout,createPathGuide, createLandingRoll, takeoffPerformance, previewSpeedPlan, updateVision,measureBodyG,visionRules,worldMeters, runway, apron,
    modeFractions, trainingSpeeds, speedProfile };
})();
