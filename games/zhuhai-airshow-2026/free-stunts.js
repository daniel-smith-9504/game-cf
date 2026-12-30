(() => {
  'use strict';

  function create() {
    let total = 0, combo = 0, bestCombo = 0, count = 0;
    let previous = '', expires = 0;
    let rolls = 0, softApproach = false;
    let invertedAt = null, lowAt = null, climbAt = null;
    let invertedScored = false, lowScored = false, climbScored = false;
    const up = new THREE.Vector3();
    const entry = new THREE.Vector3();
    let stage = 0, sign = 0;

    function award(time, label, base) {
      combo = label === previous ? 1 : Math.min(5, combo + 1);
      bestCombo = Math.max(bestCombo, combo);
      previous = label;
      expires = time + 10;
      count++;
      const points = base * combo;
      total += points;
      return { label, points, combo, total };
    }

    // 筋斗需依次经过平飞、竖直、反向倒飞、反向竖直，并回到原航向。
    // 以机身坐标判断侧倾，避免俯仰穿过垂直时欧拉角翻转。
    function loop(direction, upY) {
      const y = direction.y;
      if (y * y + upY * upY < .75 || (stage === 4 && upY < -.5)) stage = 0;
      else if (upY > .97) {
        if (stage === 4 && y * sign < -.025) return false;
        const complete = stage === 4 && direction.dot(entry) > .85;
        entry.copy(direction);
        stage = 1;
        return complete;
      } else if (stage === 1 && Math.abs(y) > .9) {
        sign = Math.sign(y);
        stage = 2;
      } else if (stage === 2 && upY < -.9 && direction.dot(entry) < -.8) stage = 3;
      else if (stage === 3 && y * sign < -.9) stage = 4;
      return false;
    }

    // 从纯飞行切回计分时，以当前滚转圈数为起点，不追补之前的动作。
    function resume(t) {
      rolls = t.rollsCompleted;
      stage = combo = 0;
      previous = '';
      invertedAt = lowAt = climbAt = null;
      invertedScored = lowScored = climbScored = softApproach = false;
    }

    function update(t) {
      const { time, direction } = t;
      if (time > expires) combo = 0;
      if (t.state === 'incident') return null;
      const rolled = t.rollsCompleted > rolls;
      rolls = t.rollsCompleted;
      if (t.groundRoll) {
        // 接地时物理层已自动摆正飞机，须检查接地前的姿态与下降率。
        const landed = t.flightStage === 'landing' && softApproach && t.landingGrade !== '重着陆';
        softApproach = invertedScored = lowScored = climbScored = false;
        invertedAt = lowAt = climbAt = null;
        stage = 0;
        return landed ? award(time, t.afloat ? '精准着水' : '精准着陆', 800) : null;
      }

      const upY = up.set(0, 1, 0).applyQuaternion(t.quaternion).y;
      const y = direction.y;
      softApproach = upY > .95 && y <= 0 && -y * t.speed / 3.6 <= 9;
      const completedLoop = loop(direction, upY);
      const inverted = upY < -.9 && Math.abs(y) < .25;
      const clearance = t.clearance ?? t.altitude;
      const low = clearance <= 120 && t.speed >= 150 && !t.gearTarget && Math.abs(y) < .15;
      const lowInverted = low && inverted;
      // 用飞行时钟计时。离开动作区间后再解锁，防止临界高度抖动或长按刷分。
      invertedAt = inverted ? invertedAt ?? time : null;
      lowAt = low && (upY > .85 || inverted) ? lowAt ?? time : null;
      climbAt = y > .96 ? climbAt ?? time : null;
      if (upY > -.7) invertedScored = false;
      if (clearance > 160) lowScored = false;
      if (y < .8) climbScored = false;

      if (rolled) return award(time, '360° 滚转', 100);
      if (completedLoop) return award(time, '完整筋斗', 300);
      if (lowAt !== null && time - lowAt >= 1.5 && (!lowScored || (lowInverted && !invertedScored))) {
        lowScored = true;
        if (lowInverted) {
          invertedScored = true;
          return award(time, '低空倒飞', 600);
        }
        return award(time, '低空通场', 400);
      }
      if (!invertedScored && invertedAt !== null && time - invertedAt >= 3) {
        invertedScored = true;
        return award(time, '持续倒飞', 200);
      }
      if (!climbScored && climbAt !== null && time - climbAt >= 1) {
        climbScored = true;
        return award(time, '垂直爬升', 200);
      }
      return null;
    }

    return { update, resume, snapshot: () => ({ total, combo, bestCombo, count }) };
  }

  window.AirshowFreeStunts = { create };
})();
