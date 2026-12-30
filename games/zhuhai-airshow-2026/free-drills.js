(() => {
  'use strict';
  const T = window.THREE;
  const { clamp } = T.MathUtils;
  const up = new T.Vector3(0, 1, 0);
  const drills = {
    roam: ['自由漫游', 0, 0], chase: ['空中追逐', 45, 12], ace: ['王牌挑战', 55, 16],
    formation: ['编队演习', 45, 15], escape: ['极限突围', 30, 18], race: ['低空竞速', 45, 6]
  };
  const colors = [0xff6651, 0x54c4ff, 0xf6fafc].map(color => new T.Color(color));

  // 僚机只占几十像素。合并同一小格的顶点，保留原机体轮廓、着色和材质。
  const reduced = new WeakMap();
  function distantMesh(source) {
    const tier = window.AirshowQuality?.tier;
    if (tier !== 'low' && tier !== 'ultralow') return source;
    const p = source.attributes.position;
    if (!p || p.count < 15000) return source;
    if (reduced.has(source)) return reduced.get(source);
    const cells = new Map(), indices = [];
    function vertex(i) {
      const key = Math.round(p.getX(i) * 9) + 256 * Math.round(p.getY(i) * 9) + 65536 * Math.round(p.getZ(i) * 9);
      if (!cells.has(key)) cells.set(key, i);
      return cells.get(key);
    }
    for (let i = 0; i < p.count; i += 3) {
      const a = vertex(i), b = vertex(i + 1), c = vertex(i + 2);
      if (a !== b && b !== c && c !== a) indices.push(a, b, c);
    }
    const geometry = new T.BufferGeometry();
    for (const name in source.attributes) geometry.setAttribute(name, source.attributes[name]);
    geometry.setIndex(indices);
    source.addEventListener('dispose', () => geometry.dispose());
    reduced.set(source, geometry);
    return geometry;
  }

  function create({ world, wingman, smokeTrail, previewTexture, renderer, playerModel }) {
    const forward = new T.Vector3(), right = new T.Vector3(), lead = new T.Vector3();
    const direction = new T.Vector3(), offset = new T.Vector3(), previous = new T.Vector3(), tail = new T.Vector3();
    const inverse = new T.Quaternion();
    const planes = [], gates = [], previews = [];
    let status, smoke, lastTime, elapsed, goal, credit, baseSpeed, nextVisit, turn, returnLeg, pace, agility;
    let combat, map;

    function ground(p) {
      return map && map !== 'airport' ? window.AirshowFreeMaps.height(map, p.x, p.z) : 0;
    }

    function clear() {
      combat?.clear();
      combat = null;
      for (const plane of planes) plane.removeFromParent();
      for (const marker of previews) {
        marker.removeFromParent();
        marker.material.dispose();
      }
      smoke?.delete();
      smoke = null;
      status = null;
      planes.length = previews.length = gates.length = 0;
    }

    function addPlanes(count, ids) {
      for (let i = 0; i < count; i++) {
        const shape = wingman(ids?.[i], i);
        const plane = new T.Mesh(distantMesh(shape.geometry), shape.material);
        plane.userData.aircraftId = ids?.[i];
        plane.scale.setScalar(.096);
        plane.userData.trail = new T.Vector3();
        world.add(plane);
        planes.push(plane);
      }
    }

    function place(index, position, vector, bank, trail, time) {
      const plane = planes[index];
      plane.position.copy(position);
      plane.position.y = Math.max(plane.position.y, ground(position) + .65);
      plane.rotation.set(Math.asin(clamp(vector.y, -1, 1)), Math.atan2(-vector.x, -vector.z), bank, 'YXZ');
      trailAt(index, vector, trail, time);
    }

    function trailAt(index, vector, trail, time) {
      const plane = planes[index];
      tail.copy(plane.position).addScaledVector(vector, -.4);
      const last = plane.userData.trail;
      if (!trail || !plane.userData.trailing) {
        plane.userData.trailing = trail;
        last.copy(tail);
        return;
      }
      const count = Math.min(42, Math.floor(last.distanceTo(tail) / (planes.length === 1 ? .18 : .11)));
      if (!count) return;
      smoke ||= smokeTrail(world, true);
      for (let i = count; i > 0; i--) smoke.write(last.lerp(tail, 1 / i), colors[index], time);
    }

    function align(t) {
      forward.copy(t.direction).setY(0);
      if (forward.lengthSq() < .001) forward.set(1, 0, 0);
      forward.normalize();
      right.crossVectors(forward, up);
      lead.copy(t.position);
      lead.y = Math.max(2.5, lead.y);
      // 手飞位置使用世界单位，未校准机型还有游戏速度倍率。
      baseSpeed = Math.max(.8, t.speed / 3.6 / t.metersPerUnit * pace);
    }

    function start(mode, t, aircraft, wingmen) {
      clear();
      map = t.map;
      pace = window.AirshowFlight.speedProfile(aircraft, t.hasSpeedReference).pace;
      if (window.AirshowFreeCombat?.isBattle(mode)) {
        combat = window.AirshowFreeCombat.create(world, playerModel?.());
        if (mode === 'escort') {
          align(t);
          lead.addScaledVector(forward, 5).addScaledVector(right, -2);
          lastTime = t.time;
          addPlanes(1, ['y20b']);
          place(0, lead, forward, 0, false, t.time);
        }
        return combat.start(t, aircraft, mode);
      }
      const [label, remaining, target] = drills[mode];
      goal = target;
      status = { mode, label, remaining, score: 0, progress: 0, done: false, success: false, active: false,
        hint: '', target: null, radius: 1, index: 0, total: mode === 'race' ? 8 : 1, passed: null };
      previous.copy(t.position);
      lastTime = t.time;
      elapsed = credit = turn = 0;
      nextVisit = 3;
      returnLeg = false;
      // 重型机和旋翼机建立转向较慢，领机按参演机型延长转弯周期。
      agility = ({ heavy: .35, heli: .57, drone: .66 })[aircraft.role] || Math.min(1, aircraft.handling.turn);
      align(t);
      if (mode === 'escape') {
        addPlanes(2);
        planes.forEach((plane, i) => {
          plane.position.copy(lead).addScaledVector(forward, 5).addScaledVector(right, i ? 4 : -4);
          plane.userData.vector = forward.clone();
        });
      } else if (mode !== 'race' && mode !== 'roam') {
        if (mode === 'formation') status.wingmen = wingmen;
        addPlanes(mode === 'formation' ? 2 : 1, status.wingmen);
        lead.addScaledVector(forward, mode === 'formation' ? 5 : 9);
      }
      return update(t);
    }

    function flyby(t, dt, speed) {
      if (elapsed < nextVisit) return null;
      if (!planes.length) {
        if (t.groundRoll || Math.abs(t.direction.y) > .55 || t.altitude >= 10000) return null;
        align(t);
        nextVisit = elapsed;
        addPlanes(window.AirshowQuality?.tier === 'ultralow' ? 2 : 3);
        // 从侧面切入，交汇点留在玩家前方，下一次从另一侧经过。
        const fromRight = Math.floor(elapsed / 35) % 2;
        if (fromRight) right.negate();
        status.hint = (fromRight ? '右侧' : '左侧') + '来机 · 彩烟通场';
        baseSpeed = Math.max(5, speed);
        direction.copy(right).addScaledVector(forward, -.38).normalize();
        lead.addScaledVector(t.direction, speed * 3 + 8).addScaledVector(direction, -baseSpeed * 3);
        lead.y = Math.max(2.5, lead.y - .75);
      }
      if (elapsed >= nextVisit + 11) {
        planes.forEach(plane => plane.removeFromParent());
        planes.length = 0;
        smoke?.delete();
        smoke = null;
        nextVisit += 35;
        return null;
      }
      const bank = .34 * Math.sin((elapsed - nextVisit) * .86);
      lead.addScaledVector(direction, baseSpeed * dt);
      planes.forEach((plane, i) => {
        const wing = offset.copy(lead);
        if (i) {
          const side = i === 1 ? -1 : 1;
          wing.addScaledVector(direction, -1.6).addScaledVector(forward, side * .95);
          wing.y += (.55 + bank) * side;
        }
        place(i, wing, direction, bank, true, t.time);
      });
      return elapsed >= nextVisit + 1.2 && elapsed < nextVisit + 5 ? status : null;
    }

    function race(t) {
      if (!gates.length) {
        align(t);
        status.missed = status.missedUntil = 0;
        // 山谷与冰川首段控制在开阔地带，按距地高度计算入场余量。
        const step = clamp(baseSpeed * 3.7, 7, map && map !== 'airport' ? 29 : Infinity);
        const clearance = lead.y - ground(lead);
        const first = Math.max(step * 1.35, clearance * 1.05);
        status.radius = clamp(step * .14, 2.3, 4.5);
        // 前两门引导下降，随后贴近海面蛇形通场。间距随开局实际速度缩放。
        [0, -.13, -.33, -.22, .14, .32, .1, -.16].forEach((x, i) => {
          const point = lead.clone().addScaledVector(forward, first + i * step).addScaledVector(right, step * x * (agility < .5 ? .72 : 1));
          point.y = i === 0 ? Math.max(4, clearance * .55) : i === 1 ? 4.6 : 3.2 + .55 * Math.cos(i * 2);
          point.y += ground(point);
          gates.push(point);
        });
        for (let i = 0; i < 2; i++) {
          const sprite = new T.Sprite(new T.SpriteMaterial({ map: previewTexture, transparent: true,
            opacity: .74 - .25 * i, depthWrite: false, toneMapped: false }));
          sprite.scale.setScalar(status.radius * 1.22);
          world.add(sprite);
          previews.push(sprite);
        }
      }
      // 用本帧线段与门平面的交点判定，低帧率高速飞越也不会漏判。
      if (elapsed >= status.missedUntil) status.missed = 0;
      while (status.index < gates.length) {
        const gate = gates[status.index];
        const before = offset.subVectors(previous, gate).dot(forward);
        const after = offset.subVectors(t.position, gate).dot(forward);
        if (after < 0 || after <= before) break;
        if (!t.groundRoll && before <= 0 &&
            offset.lerpVectors(previous, t.position, -before / (after - before)).distanceTo(gate) <= status.radius) {
          status.passed = gate;
          status.missed = 0;
          credit++;
        } else {
          status.missed = status.index + 1;
          status.missedUntil = elapsed + 1.5;
        }
        status.index++;
      }
      status.target = gates[status.index] || null;
      previews.forEach((marker, i) => {
        const next = gates[status.index + i + 1];
        marker.visible = Boolean(next);
        if (next) marker.position.copy(next);
      });
      status.active = Boolean(status.passed && !status.missed);
      status.hint = status.missed ? '漏过第' + status.missed + '门 · 已过' + credit + '/8'
        : '通过 ' + credit + '/8 门 · 至少 6 门';
    }

    function chase(t, dt, speed) {
      const formation = status.mode === 'formation';
      const ace = status.mode === 'ace';
      const gap = formation ? 4 : 6;
      const range = formation ? 7 : ace ? 10 : 14;
      const distance = offset.subVectors(lead, t.position).length();
      // 领机自主变坡、升降。玩家落后较远时盘回重迎，避免一次失误后永远追不上。
      if (distance > range * 2) returnLeg = true;
      if (distance < range) returnLeg = false;
      if (returnLeg) {
        direction.copy(t.position).addScaledVector(t.direction, gap * 1.5).sub(lead).normalize();
      } else {
        // 狭窄航道提前折返，避免王牌带着后方跟飞的重型机直撞谷壁。
        const valley = ace && (map === 'canyon' || map === 'glacier');
        const phase = elapsed * agility * (valley ? .62 : ace ? .52 : .36);
        const yaw = (formation ? .39 : valley ? .56 : ace ? .73 : .52) * Math.sin(phase);
        direction.copy(forward).multiplyScalar(Math.cos(yaw)).addScaledVector(right, Math.sin(yaw));
        direction.y = (formation ? .08 : ace ? .22 : .16) * Math.sin(phase * 1.6);
      }
      direction.y = Math.max(direction.y, clamp((2.6 - lead.y) / speed, -1, .25));
      direction.normalize();
      const heading = Math.atan2(direction.dot(right), direction.dot(forward));
      const delta = Math.atan2(Math.sin(heading - turn), Math.cos(heading - turn));
      const bank = dt ? clamp(delta * 2.2 / dt, -1, 1) : 0;
      turn += clamp(delta, -.76 * dt, .76 * dt);
      const pitch = direction.y;
      direction.copy(forward).multiplyScalar(Math.cos(turn)).addScaledVector(right, Math.sin(turn))
        .multiplyScalar(Math.sqrt(1 - pitch * pitch)).setY(pitch);
      const rate = returnLeg ? speed * 1.55 : clamp(speed + (gap - distance) * .7, speed * .49, speed * 1.45);
      lead.addScaledVector(direction, rate * dt);
      lead.y = Math.max(ground(lead) + 1.7, lead.y);
      if (formation) {
        const wing = offset.crossVectors(direction, up).normalize().multiplyScalar(1.5);
        wing.y = -.7 * bank;
        place(0, wing.add(lead), direction, -bank, true, t.time);
        place(1, wing.multiplyScalar(-1).addScaledVector(lead, 2), direction, -bank, true, t.time);
      } else place(0, lead, direction, -bank, Math.abs(bank) > .2, t.time);
      status.target = lead;
      const rangeNow = offset.subVectors(lead, t.position).length();
      const onCourse = t.direction.dot(direction) > (formation ? .93 : .68);
      const aligned = offset.dot(t.direction) > rangeNow * (ace ? .94 : .90);
      status.active = !t.groundRoll && aligned && onCourse && rangeNow > 1.6 && rangeNow <= range;
      const metres = Math.round(rangeNow * t.metersPerUnit) + '米';
      if (t.groundRoll) status.hint = '离地后跟随';
      else if (status.active) status.hint = (formation ? '编队中 ' : '追随中 ') + metres;
      else if (rangeNow <= 1.6) status.hint = '太近 · 拉开';
      else if (!aligned || !onCourse) {
        // 对准领机后再对齐航向，倒飞时仍按玩家的机身坐标提示方向。
        if (aligned) offset.copy(direction);
        offset.applyQuaternion(inverse.copy(t.quaternion).invert());
        const steer = Math.abs(offset.x) > Math.abs(offset.y) ? (offset.x > 0 ? '向右' : '向左')
          : (offset.y > 0 ? '抬头' : '低头');
        status.hint = offset.z > 0 ? '回转跟随' : steer + (formation ? '入列' : '跟进') + ' ' + metres;
      } else {
        status.hint = (formation ? '收拢 ' : '再靠近 ') + Math.ceil((rangeNow - range) * t.metersPerUnit) + '米';
      }
    }

    function escape(t, dt, speed) {
      let nearest = Infinity;
      planes.forEach((plane, i) => {
        const gap = plane.position.distanceTo(t.position);
        const cruise = baseSpeed * clamp((gap + 1) / 5, .56, i ? 1.43 : 1.21);
        // 高速飞行时追兵分批从两侧赶上，速度渐变，保留机动甩开的空间。
        const rush = T.MathUtils.smoothstep(speed / baseSpeed, 1.7, 2);
        const phase = (elapsed + i * .3) % 12;
        const surge = T.MathUtils.smoothstep(phase, 5, 7) - T.MathUtils.smoothstep(phase, 8, 10);
        const behind = offset.subVectors(t.position, plane.position).dot(t.direction);
        const catchUp = clamp(speed + (behind - 16 + surge * 27) * 1.8, speed * .48, speed * 1.65);
        const aim = offset.addScaledVector(t.direction, 2 + rush * 16)
          .addScaledVector(right, (i ? 1 : -1) * (1 + 4.85 * rush)).normalize();
        const vector = plane.userData.vector;
        const bank = clamp((aim.x * vector.z - aim.z * vector.x) * 1.4, -.96, .96);
        vector.lerp(aim, 1 - Math.exp(-dt * (i ? .95 : 1.4))).normalize();
        plane.position.addScaledVector(vector, T.MathUtils.lerp(cruise, catchUp, rush) * dt);
        plane.position.y = Math.max(.9, plane.position.y);
        place(i, plane.position, vector, bank, true, t.time);
        const distance = plane.position.distanceTo(t.position);
        if (distance < nearest) {
          nearest = distance;
          status.target = plane.position;
        }
      });
      const metres = nearest * t.metersPerUnit;
      status.active = !t.groundRoll && metres > 250;
      const climb = (map === 'canyon' || map === 'glacier') && t.altitude < 1200;
      status.hint = t.groundRoll ? '离地后突围' : status.active ? '已甩开 ' + Math.round(metres) + '米'
        : (climb ? '爬升拉开 ' : '再拉开 ') + (Math.floor(250 - metres) + 1) + '米';
    }

    function update(t, inputs) {
      if (combat) {
        if (planes.length) {
          // 运输机沿入场航向飞行，保持地形净空，独立于敌方锁定列表。
          lead.addScaledVector(forward, baseSpeed * (t.time - lastTime));
          lead.y = Math.max(lead.y, ground(lead) + 4);
          place(0, lead, forward, 0, false, t.time);
          lastTime = t.time;
        }
        return combat.update(t, inputs);
      }
      if (!status || status.done) return status;
      const dt = Math.max(0, t.time - lastTime);
      lastTime = t.time;
      const speed = Math.max(.8, dt ? previous.distanceTo(t.position) / dt : baseSpeed);
      const mode = status.mode;
      if (mode === 'race' && !gates.length && t.altitude - ground(t.position) * t.metersPerUnit > 900) {
        status.hint = '降至距地900米后计时';
        previous.copy(t.position);
        return status;
      }
      elapsed += dt;
      status.passed = null;
      if (mode === 'race') race(t);
      previous.copy(t.position);
      let visit;
      if (mode === 'roam') visit = flyby(t, dt, speed);
      else if (mode === 'escape') escape(t, dt, speed);
      else if (mode !== 'race') chase(t, dt, speed);
      smoke?.update(t.time, 1, renderer.domElement.height);
      if (mode === 'roam') return visit;
      if (mode !== 'race') {
        if (status.active) credit += Math.min(dt, status.remaining);
        credit = Math.min(goal, credit);
        status.hint += ' · ' + Math.floor(credit) + '/' + goal + '秒';
      }
      status.remaining = Math.max(0, drills[mode][1] - elapsed);
      status.progress = Math.min(1, credit / goal);
      status.done = !status.remaining || (mode === 'race' ? !status.target : credit >= goal);
      status.success = status.done && credit >= goal;
      status.score = Math.floor(credit * (mode === 'race' ? 200 : mode === 'ace' ? 150 : 100)) +
        (status.success ? Math.round(status.remaining * 20) : 0);
      return status;
    }

    function capture() {
      if (combat) {
        const frame = combat.capture();
        if (planes.length) frame.escort = { position: planes[0].position.clone(), quaternion: planes[0].quaternion.clone() };
        return frame;
      }
      return planes.length ? planes.map(plane => ({ position: plane.position.clone(), quaternion: plane.quaternion.clone(),
        aircraftId: plane.userData.aircraftId, time: lastTime, trail: plane.userData.trailing })) : null;
    }

    function showReplay(a, b, u) {
      const sample = u < .5 ? a : b;
      if (sample?.combat) {
        if (!combat || Boolean(planes.length) !== Boolean(sample.escort)) {
          clear();
          if (sample.escort) addPlanes(1, ['y20b']);
          combat = window.AirshowFreeCombat.create(world, playerModel?.());
        }
        if (sample.escort) {
          const l = a?.escort || sample.escort, r = b?.escort || sample.escort;
          planes[0].position.lerpVectors(l.position, r.position, u);
          planes[0].quaternion.slerpQuaternions(l.quaternion, r.quaternion, u);
        }
        return combat.showReplay(a?.combat ? a : sample, b?.combat ? b : sample, u);
      }
      if (combat) clear();
      if (a?.combat) a = null;
      if (b?.combat) b = null;
      const time = a && b ? T.MathUtils.lerp(a[0].time, b[0].time, u) : sample?.[0].time;
      // 拖动回放时清空旧烟迹，避免把两个不相邻的采样位置连成直线。
      if (planes.length !== (sample?.length || 0) || time < lastTime || time - lastTime > .5 ||
          planes.some((plane, i) => plane.userData.aircraftId !== sample[i].aircraftId)) {
        clear();
        if (sample) addPlanes(sample.length, sample.map(item => item.aircraftId));
      }
      lastTime = time;
      planes.forEach((plane, i) => {
        const left = a?.[i]?.aircraftId === sample[i].aircraftId && a?.[i] || sample[i];
        const right = b?.[i]?.aircraftId === sample[i].aircraftId && b?.[i] || sample[i];
        plane.position.lerpVectors(left.position, right.position, u);
        plane.quaternion.slerpQuaternions(left.quaternion, right.quaternion, u);
        trailAt(i, direction.set(0, 0, -1).applyQuaternion(plane.quaternion), sample[i].trail, time);
      });
      smoke?.update(time, 1, renderer.domElement.height);
    }

    return { start, update, clear, capture, showReplay };
  }

  window.AirshowFreeDrills = { create };
})();
