(() => {
  const $ = id => document.getElementById(id);
  const toDegrees = THREE.MathUtils.radToDeg;
  const clamp = THREE.MathUtils.clamp;
  const nose = new THREE.Vector3();
  const localUp = new THREE.Vector3();
  const localPath = new THREE.Vector3();
  const toGate = new THREE.Vector3();
  const inverse = new THREE.Quaternion();
  const svgNamespace = 'http://www.w3.org/2000/svg';
  const pitchSpacing = 4.65;
  const compassLabels = { 0: 'N', 90: 'E', 180: 'S', 270: 'W' };
  let heading = 0;
  let bank = 0;
  let toPlan = null;
  let patternRoute = false;
  const pfd = $('primary-instrument');
  const map = $('route-display');
  const headingBand = $('osd-heading-band');
  const headingTicks = createTicks(headingBand, 21);
  const pfdSpeedTicks = createTicks($('speed-scale'), 9);
  const pfdAltTicks = createTicks($('alt-scale'), 9);
  const hudSpeedTicks = createTicks($('osd-speed-scale'), 19);
  const hudAltTicks = createTicks($('osd-alt-scale'), 19);
  const boostFill = $('osd-boost-fill');

  function createTicks(node, count) {
    const marks = Array.from({ length: count }, () => document.createElement('span'));
    node.append(...marks);
    return marks;
  }

  function buildPitchLadder() {
    // 坡度指针在弧内移动，30、45、60 度使用更长的参考刻线。
    const scale = $('osd-bank-ticks');
    for (let angle = -60; angle <= 60; angle += 5) {
      const tick = document.createElementNS(svgNamespace, 'path');
      tick.setAttribute('transform', 'rotate(' + angle + ' 215 124)');
      tick.setAttribute('d', angle % 30 === 0 || Math.abs(angle) === 45 ? 'M215 6V-4'
        : angle % 10 === 0 ? 'M215 6V0' : 'M215 6V3');
      scale.append(tick);
      if (angle && angle % 30 === 0) {
        const label = document.createElementNS(svgNamespace, 'text');
        const rad = THREE.MathUtils.degToRad(angle);
        label.setAttribute('x', 215 + 140 * Math.sin(rad));
        label.setAttribute('y', 128 - 140 * Math.cos(rad));
        label.textContent = Math.abs(angle);
        scale.append(label);
      }
    }
    const ladder = $('osd-pitch');
    for (let angle = -90; angle <= 90; angle += 5) {
      const y = 124 - angle * pitchSpacing;
      const major = angle % 10 === 0;
      const width = angle === 0 ? 68 : major ? 41 : 24;
      const start = 181 - width;
      const shape = document.createElementNS(svgNamespace, 'path');
      // 刻线端头指向地平线，负俯仰用虚线。中央留出航迹圆和机头基准。
      const tip = (angle > 0 ? 1 : -1) * (major ? 6 : 3);
      const endCaps = angle ? `M${start} ${y}v${tip}M${430-start} ${y}v${tip}` : '';
      shape.setAttribute('d', `M${start} ${y}h${width}m68 0h${width}${endCaps}`);
      if (!angle) shape.classList.add('hud-horizon');
      shape.classList.toggle('hud-pitch-negative', angle < 0);
      if (!major) shape.setAttribute('opacity', '.65');
      ladder.append(shape);
      if (!major || !angle) continue;
      for (const x of [start - 16, 446 - start]) {
        const text = document.createElementNS(svgNamespace, 'text');
        text.setAttribute('x', x);
        text.setAttribute('y', y + 4);
        text.textContent = angle < 0 ? '−' + -angle : String(angle);
        ladder.append(text);
      }
    }
  }

  buildPitchLadder();

  const number = (value, fallback = 0) => Number.isFinite(value) ? value : fallback;
  const compassAngle = value => (value % 360 + 360) % 360;
  const headingText = value => String(Math.round(value) % 360).padStart(3, '0') + '°';
  const signedAngle = value => {
    if (!Number.isFinite(value)) return '—';
    const rounded = Math.round(value * 10) / 10;
    return (rounded > 0 ? '+' : '') + rounded.toFixed(1) + '°';
  };
  const normalRangeG = 6;
  const displayLimitG = 12;

  // 姿态来自机体朝向，起飞抬轮时即使航迹还平行跑道，机头也能正确抬起。
  function read(t = {}, gearExtension = t.gearExtension, gearTarget = t.gearTarget) {
    if (t.quaternion) {
      nose.set(0, 0, -1).applyQuaternion(t.quaternion);
      inverse.copy(t.quaternion).invert();
      localUp.set(0, 1, 0).applyQuaternion(inverse);
      if (Math.hypot(localUp.x, localUp.y) > .015) bank = toDegrees(Math.atan2(-localUp.x, localUp.y));
    } else {
      nose.set(0, 0, -1);
      if (t.direction) nose.copy(t.direction).normalize();
      bank = 0;
    }
    if (Math.hypot(nose.x, nose.z) > .02) heading = compassAngle(toDegrees(Math.atan2(nose.x, -nose.z)));
    const speed = Math.max(0, number(t.speed));
    const verticalSpeed = number(t.verticalSpeed);
    const path = t.flightPathDirection || (t.groundRoll ? t.direction : null);
    const horizontal = path ? Math.hypot(path.x, path.z) : 0;
    const pathLength = path ? Math.hypot(horizontal, path.y) : 0;
    // 仪表与空速使用同一飞行速度标尺，航门 ETA 则用游戏地图上的实际接近速度。
    const groundSpeed = pathLength > .015 ? speed * horizontal / pathLength : t.groundRoll ? speed : null;
    const track = horizontal > .015 ? compassAngle(toDegrees(Math.atan2(path.x, -path.z))) : null;
    const climbAngle = pathLength > .015 ? toDegrees(Math.atan2(path.y, horizontal)) : null;
    let alpha = null;
    let gateETA = null;
    // 在机身坐标量迎角，侧滑和滚转时仍取纵向剖面。航门时间以接近速度计算。
    if (path && t.quaternion && !t.groundRoll && speed > 55) {
      localPath.copy(path).applyQuaternion(inverse);
      if (localPath.z < -.12) alpha = toDegrees(Math.atan2(-localPath.y, -localPath.z));
    }
    if (path && t.nextGate && t.position && Number.isFinite(t.gateDistance) && t.gateDistance > 0) {
      const closing = toGate.subVectors(t.nextGate, t.position).normalize().dot(path) * Math.hypot(number(t.groundSpeed) / 3.6, verticalSpeed);
      if (closing > 4) gateETA = t.gateDistance * (t.metersPerUnit || window.AirshowFlight.worldMeters) / closing;
    }
    const hasGear = Number.isFinite(gearExtension);
    const gearMoving = hasGear && (gearExtension > .05 && gearExtension < .95 ||
      Number.isFinite(gearTarget) && Math.abs(gearExtension - gearTarget) > .05);
    const gear = hasGear ? (gearMoving ? 'transit' : gearExtension >= .95 ? 'down' : 'up') : '';
    const normalG = number(t.bodyG?.y, number(t.normalG, 1));
    const longitudinalG = -number(t.bodyG?.z);
    const lateralG = number(t.bodyG?.x);
    const totalG = Math.hypot(normalG, longitudinalG, lateralG);
    // 6 G 以内直接显示。更大的载荷连续压进表盘量程，三个分量按同一比例变化。
    const excessG = Math.max(0, totalG - normalRangeG);
    const displayRoom = displayLimitG - normalRangeG;
    const indicatedG = excessG > 0 ? displayLimitG - displayRoom ** 2 / (displayRoom + excessG) : totalG;
    const displayScale = excessG > 0 ? indicatedG / totalG : 1;
    return {
      speed, altitude: number(t.altitude), groundSpeed, verticalSpeed,
      g: number(t.g, 1), normalG: normalG * displayScale, longitudinalG: longitudinalG * displayScale,
      lateralG: lateralG * displayScale, totalG: indicatedG,
      structure: clamp(number(t.structure, 100), 0, 100),
      acceleration: number(t.acceleration),
      throttle: Math.max(0, number(t.throttle)), afterburner: Boolean(t.afterburner),
      speedLimit: Math.max(0, number(t.speedLimit)), overspeedLimit: Math.max(0, number(t.overspeedLimit)),
      heading, pitch: toDegrees(Math.asin(clamp(nose.y, -1, 1))), bank,
      track, climbAngle, alpha, gear, gateETA, rotation: t.groundRoll ? number(t.rotationSpeed) : 0,
    };
  }

  function mount(cockpit) {
    const pfdSlot = $(cockpit ? 'cockpit-pfd-slot' : 'drawer-pfd-slot');
    const mapSlot = $(cockpit ? 'cockpit-nav-slot' : 'hud-scope-slot');
    if (pfd.parentElement !== pfdSlot) pfdSlot.append(pfd);
    if (map.parentElement !== mapSlot) mapSlot.append(map);
  }

  function scope(point) {
    const xScale = 136 / 96;
    const yScale = patternRoute ? xScale : 91 / 43;
    return [Math.round(point.x * xScale + 73), Math.round((21.5 - point.y) * yScale + 50.5)];
  }

  function loadRoute(route) {
    // 飞行使用米制航程，原仪表仍以绘制坐标显示图案。
    toPlan = route?.toPlan || null;
    patternRoute = Boolean(route?.pattern);
    const points = route ? (route.planningRoute || route).curve.getSpacedPoints(120).map(point => scope(point).join(',')) : [];
    $('osd-route').setAttribute('points', points.join(' '));
  }

  function scopePoint(id, point) {
    const dot = $(id);
    dot.toggleAttribute('hidden', !point);
    if (!point) return;
    const [x, y] = scope(toPlan ? toPlan(point) : point);
    dot.setAttribute('cx', toPlan ? clamp(x, 5, 141) : x);
    dot.setAttribute('cy', toPlan ? clamp(y, 5, 96) : y);
  }

  // 平飞时，未变化的标尺和读数无需重复生成文本节点或写入样式。
  const tapeReadings = new WeakMap();
  let lastHeading;
  function updateTape(ticks, value, interval, minimum = 0, subdivisions = 1) {
    if (tapeReadings.get(ticks) === value) return;
    tapeReadings.set(ticks, value);
    const centerTick = Math.floor(value / interval);
    const center = (ticks.length - 1) / 2;
    const step = 13.5 / subdivisions;
    ticks.forEach((tick, index) => {
      const label = (centerTick + center - index) * interval;
      tick.hidden = label < minimum;
      if (tick.hidden) return;
      // 主刻度保留数字，半格细刻度补出连续移动的光学尺，主飞行显示器沿用原密度。
      const major = label % (interval * subdivisions) === 0;
      tick.dataset.major = String(major);
      const text = major ? String(label) : '';
      if (tick.textContent !== text) tick.textContent = text;
      tick.style.top = (50 + (value - label) / interval * step) + '%';
    });
  }

  function updateHeading(value) {
    if (lastHeading === value) return;
    lastHeading = value;
    const base = Math.floor(value / 5) * 5;
    headingTicks.forEach((tick, index) => {
      const mark = base + (index - 10) * 5;
      const degree = compassAngle(mark);
      const label = degree % 10 ? '' : compassLabels[degree] || String(degree / 10).padStart(2, '0');
      if (tick.textContent !== label) tick.textContent = label;
      tick.style.left = (50 + (mark - value) * 1.2) + '%';
    });
  }

  function updateTrend(node, value, unit, scale, span) {
    const rounded = Math.round(value);
    const direction = rounded > 0 ? 'up' : rounded < 0 ? 'down' : 'level';
    node.dataset.direction = scale.dataset.trend = direction;
    scale.style.setProperty('--hud-trend-length', Math.min(42, Math.abs(value) / span * 42) + '%');
    const text = `${rounded > 0 ? '+' : ''}${rounded} ${unit}`;
    if (node.textContent !== text) node.textContent = text;
  }

  function loadText(value, signed = false) {
    const rounded = Number(value.toFixed(2));
    return (signed && rounded > 0 ? '+' : '') + rounded.toFixed(2) + ' G';
  }

  function write(id, value) {
    const el = $(id);
    const text = String(value);
    if (el.textContent !== text) el.textContent = text;
  }

  function updateCockpit(data, speed) {
    write('osd-cockpit-ground', data.groundSpeed === null ? '—' : Math.round(data.groundSpeed) + ' km/h');
    write('osd-cockpit-alpha-label', data.rotation ? '抬轮' : '迎角');
    write('osd-cockpit-alpha', data.rotation ? String(data.rotation) + ' km/h' : signedAngle(data.alpha));
    write('osd-cockpit-track', data.track === null ? '—' : headingText(data.track));
    write('osd-cockpit-climb', signedAngle(data.climbAngle));
    $('osd-cockpit-gearline').hidden = !data.gear;
    $('osd-cockpit-gear').dataset.transit = String(data.gear === 'transit');
    write('osd-cockpit-gear', { down: '放下', up: '收上', transit: '作动' }[data.gear] || '—');
    const eta = $('osd-nav-eta');
    eta.hidden = data.gateETA === null || data.gateETA > 120;
    if (!eta.hidden) write('osd-nav-eta', Math.ceil(data.gateETA) + ' s');
    const rotationPosition = 50 + (speed - data.rotation) / 50 * 13.5;
    const marker = $('osd-rotation-mark');
    marker.hidden = !data.rotation || rotationPosition < 8 || rotationPosition > 92;
    if (!marker.hidden) marker.style.setProperty('--hud-rotation-position', rotationPosition + '%');
  }

  function update(t, { phase, gearExtension, gearTarget } = {}) {
    const data = read(t, gearExtension, gearTarget);
    const { altitude, bank: roll, heading: course, pitch, g, speed, structure, verticalSpeed } = data;
    const { totalG, longitudinalG, lateralG, normalG } = data;
    const roundSpeed = Math.round(speed);
    const roundAltitude = Math.round(altitude);
    const headingReading = headingText(course);
    write('hud-speed', roundSpeed);
    write('hud-alt', roundAltitude);
    write('metric-speed', roundSpeed + ' km/h');
    write('metric-alt', roundAltitude + ' m');
    updateTape(pfdSpeedTicks, speed, 50);
    updateTape(pfdAltTicks, altitude, 100, -Infinity);
    $('horizon-pitch').setAttribute('transform', 'translate(0 ' + clamp(pitch * 3.05, -156, 156) + ')');
    $('horizon-roll').setAttribute('transform', 'rotate(' + -roll + ' 80 74)');
    $('bank-pointer').setAttribute('transform', 'rotate(' + clamp(-roll, -48, 48) + ' 80 74)');
    write('hud-heading', 'HDG ' + headingReading);
    write('osd-heading', headingReading);
    updateHeading(course);
    write('osd-speed', roundSpeed);
    write('osd-alt', String(roundAltitude));
    $('osd-alt').classList.toggle('long-value', roundAltitude >= 10000 || roundAltitude < -999);
    // 高度带始终为海拔。地形图近地飞行时另外显示本机到地表的垂直距离。
    const clearance = $('osd-clearance');
    const showClearance = Number.isFinite(t.clearance) && t.clearance < 10000;
    if (clearance.hidden === showClearance) {
      clearance.hidden = !showClearance;
      $('pilot-hud').classList.toggle('has-clearance', showClearance);
    }
    if (!clearance.hidden) {
      write('osd-clearance', 'AGL ' + Math.max(0, Math.round(t.clearance)) + ' m');
      clearance.dataset.warning = String(t.clearance < 135 && verticalSpeed < -36);
    }
    updateTape(hudSpeedTicks, speed, 25, 0, 2);
    updateTape(hudAltTicks, altitude, 50, -Infinity, 2);
    const speedScale = $('osd-speed-scale');
    const limitPosition = 50 + (speed - data.overspeedLimit) / 50 * 13.5;
    speedScale.dataset.limit = String(data.overspeedLimit > 0 && limitPosition >= 3 && limitPosition <= 97);
    speedScale.style.setProperty('--hud-limit-position', limitPosition + '%');
    $('osd-speed').dataset.warning = String(Boolean(t.overspeed));
    if ($('flight-deck').dataset.view === 'cockpit' && !$('pilot-hud').hidden) updateCockpit(data, speed);
    updateTrend($('osd-acceleration'), data.acceleration * 3.6, 'km/h/s', speedScale, 100);
    updateTrend($('osd-vertical-speed'), verticalSpeed, 'm/s', $('osd-alt-scale'), 70);
    const power = $('osd-power');
    power.dataset.power = data.afterburner ? 'afterburner' : 'cruise';
    power.style.setProperty('--hud-power-fill', clamp(data.throttle / 1.18, 0, 1) * 100 + '%');
    write('osd-throttle', t.heldSpeed && !t.braking ? Math.round(t.heldSpeed) : data.afterburner ? 'AB' : Math.round(data.throttle * 100) + '%');
    write('osd-structure', Math.round(structure) + '%');
    $('osd-integrity').value = structure;
    write('osd-g', loadText(totalG));
    write('hud-total-g', loadText(totalG));
    write('osd-longitudinal-g', loadText(longitudinalG, true));
    write('hud-longitudinal-g', loadText(longitudinalG, true));
    write('osd-normal-g', loadText(normalG, true));
    write('hud-normal-g', loadText(normalG, true));
    write('hud-lateral-g', loadText(lateralG, true));
    write('hud-g', g.toFixed(1));
    $('osd-g').dataset.warning = String(Boolean(t.loadWarning) || g >= 6);
    $('osd-pitch').setAttribute('transform', 'translate(0 ' + (pitch * pitchSpacing) + ')');
    $('osd-roll').setAttribute('transform', 'rotate(' + -roll + ' 215 124)');
    $('osd-bank-pointer').setAttribute('transform', 'rotate(' + clamp(roll, -60, 60) + ' 215 124)');
    // 侧读数始终正向，翻滚或大坡度时也能辨认。加力条按实际建立的推力展开。
    write('osd-pitch-value', (Math.round(pitch) > 0 ? '+' : '') + Math.round(pitch) + '°');
    write('osd-roll-value', Math.round(roll) + '°');
    const lit = String(Math.round(29 * (t.boostLevel ?? t.afterburnerLevel ?? 0)));
    if (boostFill.getAttribute('width') !== lit) boostFill.setAttribute('width', lit);
    const time = number(t.time);
    const minutes = String(Math.floor(time / 60)).padStart(2, '0');
    const seconds = String(Math.floor(time % 60)).padStart(2, '0');
    write('dash-g', normalG.toFixed(1));
    $('dash-g').dataset.warning = $('osd-g').dataset.warning;
    write('dash-vs', Math.round(verticalSpeed));
    write('dash-integrity', Math.round(structure) + '%');
    write('dash-gear', { down: '放下', up: '收上', transit: '作动' }[data.gear] || '—');
    $('dash-gear').dataset.warning = String(data.gear === 'transit');
    write('dash-time', minutes + ':' + seconds);
    write('dash-heading', headingReading);
    write('systems-mode', phase === 'paused' ? '暂停' : t.risk > .6 ? '注意' : '正常');
    $('systems-mode').dataset.warning = String(t.risk > .6);
    $('load-needle').setAttribute('transform', 'rotate(' + (-128 + clamp((normalG + 3) / (displayLimitG + 3), 0, 1) * 256) + ' 32 35)');
    $('vertical-needle').setAttribute('transform', 'rotate(' + clamp(verticalSpeed * 5, -128, 128) + ' 32 35)');
    scopePoint('osd-player', t.position);
    scopePoint('osd-gate', t.nextGate);
  }
  window.AirshowInstruments = { read, update, loadRoute, mount };
})();

