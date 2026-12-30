(() => {
  'use strict';

  // 快波留出较宽的闪避角，重波蓄力更久。各类投影都允许转向、翻滚或打断。
  const waves = {
    plane:    { label: '干扰波',   duration: 2.6, turn: 13, roll: 44, damage: 25 },
    elite:    { label: '过载波',   duration: 2.7, turn: 18, roll: 55, damage: 32 },
    saucer:   { label: '相位波',   duration: 2.2, turn: 11, roll: 40, damage: 23 },
    cruiser:  { label: '星潮波',   duration: 2.8, turn: 17, roll: 52, damage: 26 },
    sentinel: { label: '星环脉冲', duration: 2.3, turn: 14, roll: 46, damage: 26 }
  };

  function create() {
    const heading = new THREE.Vector3(), entryUp = new THREE.Vector3(), up = new THREE.Vector3();
    let session, wave, alien, cleared, lastSlot, readyAt, endsAt, duration, pulse, previous;

    function update(t, task) {
      const now = t.time;
      task.defense = null;
      task.warning = false;
      const fresh = session !== task;
      if (fresh) {
        session = task;
        cleared = task.cleared;
        task.evades = task.interrupts = 0;
        readyAt = now + 1.25;
      } else if (task.frozenUntil > previous) {
        // 只延后两个时限。跨过凝时尾帧时按实际重叠时长补回，动作和打断依然生效。
        const held = Math.min(now, task.frozenUntil) - previous;
        if (task.threat) endsAt += held;
        else readyAt += held;
      }
      previous = now;
      // 新编队、跨越星空边界和接地均取消原来的倒计时，不带入上一轮的干扰。
      if (fresh || wave !== task.wave || alien !== task.alien || t.groundRoll || t.structure <= 0) {
        wave = task.wave;
        alien = task.alien;
        lastSlot = -1;
        task.threat = null;
        readyAt = Math.max(readyAt, now + .8);
        if (t.groundRoll || t.structure <= 0) return task;
      }
      if (task.cleared > cleared) {
        cleared = task.cleared;
        if (t.structure < 100) {
          t.structure = Math.min(100, t.structure + 12);
          task.defense = 'repair';
        }
      }

      const threat = task.threat;
      const pressure = task.mode === 'survival' ? 1.6 * task.progress : Math.min(1, (wave - 1) / 5);
      if (!threat) {
        if (now < readyAt || now < task.frozenUntil || !task.targets.length) return task;
        // 入场和跨界显现期间不给不可锁定的目标发起反击。
        const candidates = task.targets.filter(unit => !unit.arriving);
        const source = candidates.find(unit => unit.slot > lastSlot) || candidates[0];
        if (!source) return task;
        lastSlot = source.slot;
        pulse = waves[source.elite ? 'elite' : source.kind];
        // 低速机的动作响应较慢，额外保留最多 0.85 秒的反应时间。
        duration = pulse.duration - pressure * .5 + .85 * (1 - THREE.MathUtils.smoothstep(t.speed, 200, 520));
        endsAt = now + duration;
        heading.copy(t.direction);
        entryUp.set(0, 1, 0).applyQuaternion(t.quaternion);
        task.threat = { id: source.id, progress: 0, remaining: duration, label: pulse.label };
        task.warning = true;
        return task;
      }

      // 用预警瞬间的机头与机身上轴做参照，倒飞或竖直爬升时也能正常判定。
      up.set(0, 1, 0).applyQuaternion(t.quaternion);
      if (task.kill?.id === threat.id) {
        task.defense = 'interrupt';
        task.interrupts++;
      } else if (!task.targets.some(unit => unit.id === threat.id)) {
        // 自然飞离的投影不算玩家打断。
        task.threat = null;
        readyAt = now + .8;
        return task;
      } else if (heading.dot(t.direction) <= Math.cos(THREE.MathUtils.degToRad(pulse.turn)) ||
                 entryUp.dot(up) <= Math.cos(THREE.MathUtils.degToRad(pulse.roll))) {
        task.defense = 'evade';
      } else if (now < endsAt) {
        threat.remaining = Math.min(duration, endsAt - now);
        threat.progress = 1 - threat.remaining / duration;
        return task;
      } else if (now < task.guardedUntil) {
        task.guardedUntil = 0;
        task.defense = 'evade';
      } else {
        t.structure = Math.max(0, t.structure - pulse.damage);
        task.combo = 0;
        task.defense = 'damage';
      }
      if (task.defense === 'evade') task.evades++;
      task.threat = null;
      readyAt = now + (task.defense === 'damage' ? 3.3 : 2.9) - pressure * .7;
      return task;
    }
    return { update };
  }

  window.AirshowFreeRival = { create };
})();
