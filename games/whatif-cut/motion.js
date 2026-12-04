// 每样东西怎么动：一种东西一种动法，名字写在 data.js 的 motion 里。
// 这里只算“这一帧它在哪、什么姿势”，结果写回 o 上，由 main.js 摆到场景里：
//   o.x / o.z      地面上的位置（撞墙、互相推开都靠 o.vx / o.vz）
//   o.py           比平时高出多少
//   o.ox / o.oz    只影响画面的小抖动
//   o.ry rz rx     朝向、抬头、侧倾（不翻跟头的东西用这个）
//   o.q + o.tumble 绕自己中心翻滚的东西用四元数；o.ch 是此刻中心离地多高
//   o.sqx / o.sqy  压扁、拉长
//   o.ev = 'land'  这一帧落地了（main.js 拿去放一圈灰）
import * as THREE from './vendor/three.module.min.js';

const V3 = THREE.Vector3, Quat = THREE.Quaternion;
const X = new V3(1, 0, 0), Y = new V3(0, 1, 0), Z = new V3(0, 0, 1);
const qa = new Quat(), ax = new V3();
const TAU = Math.PI * 2;
const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const sgn = () => (Math.random() < 0.5 ? -1 : 1);
const ease = (k) => k * k * (3 - 2 * k);
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

/** 模型的 +x 朝着前进方向时，该转到的角度。 */
const yawOf = (o) => Math.atan2(-o.vz, o.vx);
function turn(o, a) {
  const c = Math.cos(a), s = Math.sin(a), vx = o.vx * c - o.vz * s;
  o.vz = o.vx * s + o.vz * c;
  o.vx = vx;
}
function go(o, dt, k = 1) {
  o.x += o.vx * dt * k;
  o.z += o.vz * dt * k;
}
function walls(o, f) {
  const r = o.vis * 0.95;
  if (o.x < -f.hx + r && o.vx < 0) o.vx *= -1;
  if (o.x > f.hx - r && o.vx > 0) o.vx *= -1;
  if (o.z < f.z0 + r && o.vz < 0) o.vz *= -1;
  if (o.z > f.z1 - r && o.vz > 0) o.vz *= -1;
}
/** 快出界时把方向往场地中间掰：会拐弯的东西靠它绕回来，不用硬弹。 */
function steerIn(o, f, dt, rate) {
  const r = o.vis * 0.95, m = 1.7 * f.unit;
  const px = Math.abs(o.x) - (f.hx - r - m), pz = Math.abs(o.z - f.cz) - ((f.z1 - f.z0) / 2 - r - m);
  const out = Math.max(0, px) + Math.max(0, pz);
  if (out <= 0) return;
  const d = wrap(Math.atan2(f.cz - o.z, -o.x) - Math.atan2(o.vz, o.vx));
  turn(o, clamp(d, -1, 1) * Math.min(1, dt * rate * (1 + out / m)));
}
function face(o, dt, rate) {
  o.ry += wrap(yawOf(o) - o.ry) * Math.min(1, dt * rate);
}
/** 把速度拉回这种动法该有的快慢（互相推开会改方向，不该改快慢）。 */
function pace(o, sp) {
  const v = Math.hypot(o.vx, o.vz);
  if (v < 1e-5) {
    const a = rnd(0, TAU);
    o.vx = Math.cos(a) * sp;
    o.vz = Math.sin(a) * sp;
  } else {
    o.vx *= sp / v;
    o.vz *= sp / v;
  }
}
function inside(f, x, z, r) {
  return x > -f.hx + r && x < f.hx - r && z > f.z0 + r && z < f.z1 - r;
}

// ───────── 绕着恒星转的：同一套轨道，六种脾气 ─────────

const ORBIT = {
  tumble: { w: 1.9, ecc: 0.32, roll: 2.4 }, // 小行星：扁轨道，近处猛冲，边飞边乱滚
  loop: { w: 1.05, epi: 0.5, epiN: 4, spin: 0.9, tilt: 0.1 }, // 冰卫星：边绕边打小圈
  lock: { w: 0.8, lock: true }, // 月亮：永远一面朝着中间
  tilt: { w: 1.0, tilt: 0.41, spin: 1.4 }, // 地球：歪着轴自转
  precess: { w: 0.6, tilt: 0.47, spin: 0.5, prec: 0.7 }, // 带环行星：光环慢慢摇
  pair: { w: 0.75, tilt: 0.14, spin: 2.2 }, // 地月系：两个互相绕着转
};

function orbitStep(o, m, dt, t, f) {
  const p = m.p;
  const e = p.ecc ?? 0;
  const k = 1 + e * Math.cos(m.th - m.th0);
  m.th += m.w * dt * k * k; // 离中间越近越快
  const r = (m.a * (1 - e * e)) / k;
  let x = Math.cos(m.th) * r, z = Math.sin(m.th) * r;
  if (p.epi) {
    x += Math.cos(m.th * p.epiN) * p.epi * f.unit;
    z += Math.sin(m.th * p.epiN) * p.epi * f.unit;
  }
  o.x = x;
  o.z = f.cz + z * m.ratio;
  o.tumble = true;
  if (p.roll) {
    o.q.premultiply(qa.setFromAxisAngle(m.axis, p.roll * dt));
  } else if (p.lock) {
    o.q.setFromAxisAngle(Y, -m.th + Math.sin(t * 0.9 + o.phase) * 0.12);
  } else {
    m.spin += (p.spin ?? 0.5) * dt;
    o.q.setFromAxisAngle(Y, p.prec ? t * p.prec : m.lean).multiply(qa.setFromAxisAngle(Z, p.tilt ?? 0)).multiply(qa.setFromAxisAngle(Y, m.spin));
  }
}

// ───────── 各种动法 ─────────

const M = {
  // 橡皮：蹲一下，蹦出去
  hop: {
    speed: 1.0,
    step(o, m, dt, t, f) {
      m.c = (m.c ?? rnd(0, 1)) + dt / 0.82;
      if (m.c >= 1) {
        m.c -= 1;
        turn(o, rnd(-0.8, 0.8));
        o.ev = 'land';
      }
      if (m.c < 0.28) {
        const k = Math.sin((m.c / 0.28) * Math.PI);
        o.sqy = 1 - 0.3 * k;
        o.sqx = 1 + 0.16 * k;
      } else {
        const q = (m.c - 0.28) / 0.72, arc = Math.sin(q * Math.PI);
        go(o, dt, 1.4);
        walls(o, f);
        o.py = arc * 0.95 * o.vis;
        o.sqy = 1 + 0.16 * arc * (1 - q);
        o.sqx = 1 - 0.07 * arc * (1 - q);
        o.rz = Math.cos(q * Math.PI) * 0.3;
      }
      face(o, dt, 9);
    },
  },

  // 胶带卷：立起来像轮子一样滚，画着弧线，往拐的那边歪
  wheel: {
    speed: 1.35,
    init(o, m) {
      m.w = rnd(0.5, 0.9) * sgn();
      m.n = rnd(1.5, 3.5);
      m.th = 0;
      m.lean = 0;
    },
    step(o, m, dt, t, f, sp) {
      if ((m.n -= dt) <= 0) {
        m.n = rnd(1.5, 3.5);
        m.w = -Math.sign(m.w) * rnd(0.5, 1.1);
      }
      turn(o, m.w * dt);
      steerIn(o, f, dt, 4);
      go(o, dt);
      walls(o, f);
      const R = o.vis * o.ext.x;
      m.th -= (sp * dt) / R;
      m.lean += (Math.sign(m.w) * 0.55 - m.lean) * Math.min(1, dt * 3); // 歪得够多，从上面才看得出是个圈
      o.q.setFromAxisAngle(Y, yawOf(o)).multiply(qa.setFromAxisAngle(X, m.lean)).multiply(qa.setFromAxisAngle(Z, m.th)).multiply(qa.setFromAxisAngle(X, Math.PI / 2));
      o.tumble = true;
      o.ch = R;
    },
  },

  // U 型锁：蹦起来翻一个跟头再落地
  flip: {
    speed: 0.95,
    init(o, m) {
      m.c = rnd(0, 1);
      m.yaw = yawOf(o);
    },
    step(o, m, dt, t, f) {
      m.c += dt / 1.3;
      if (m.c >= 1) {
        m.c -= 1;
        turn(o, rnd(-1.2, 1.2));
        o.ev = 'land';
      }
      let ang = 0;
      if (m.c < 0.34) {
        const k = Math.sin((m.c / 0.34) * Math.PI);
        o.sqy = 1 - 0.2 * k;
        o.sqx = 1 + 0.1 * k;
        m.yaw += wrap(yawOf(o) - m.yaw) * Math.min(1, dt * 8);
      } else {
        const q = (m.c - 0.34) / 0.66;
        go(o, dt, 1.5);
        walls(o, f);
        o.py = Math.sin(q * Math.PI) * 1.25 * o.vis;
        ang = -ease(q) * TAU;
      }
      o.q.setFromAxisAngle(Y, m.yaw).multiply(qa.setFromAxisAngle(Z, ang));
      o.tumble = true;
    },
  },

  // 快递箱：沿着棱一面一面地翻
  boxroll: {
    speed: 0.8,
    init(o, m) {
      m.yaw0 = rnd(0, TAU);
      m.e = [o.ext.x, o.ext.y, o.ext.z];
      m.base = new Quat().setFromAxisAngle(Y, m.yaw0);
      m.q0 = new Quat();
      m.axis = new V3();
      m.a = 1;
      m.rest = rnd(0, 0.4);
      o.q.copy(m.base);
    },
    step(o, m, dt, t, f, sp) {
      const s = o.vis;
      o.tumble = true;
      if (m.a >= 1) {
        o.ch = m.e[1] * s;
        if ((m.rest -= dt) > 0) return;
        // 挑一个方向：尽量顺着现在的去向，翻过去不能出界
        const c = Math.cos(m.yaw0), sn = Math.sin(m.yaw0);
        const dirs = [[c, -sn, 0], [-c, sn, 0], [sn, c, 2], [-sn, -c, 2]];
        let best = null, bestScore = -9;
        for (const d of dirs) {
          const len = (m.e[d[2]] + m.e[1]) * s;
          let score = (d[0] * o.vx + d[1] * o.vz) / sp + rnd(-0.4, 0.4);
          if (!inside(f, o.x + d[0] * len, o.z + d[1] * len, s * 0.8)) score -= 5;
          if (score > bestScore) {
            bestScore = score;
            best = d;
          }
        }
        m.d = best;
        m.a = 0;
        m.q0.copy(m.base);
        m.axis.set(best[1], 0, -best[0]);
        o.vx = best[0] * sp;
        o.vz = best[1] * sp;
      }
      const ed = m.e[m.d[2]], ey = m.e[1];
      const reach = (th) => ed - (ed * Math.cos(th) - ey * Math.sin(th));
      const th0 = ease(m.a) * Math.PI * 0.5;
      m.a = Math.min(1, m.a + dt / 0.62);
      const th = ease(m.a) * Math.PI * 0.5;
      const step = (reach(th) - reach(th0)) * s;
      o.x += m.d[0] * step;
      o.z += m.d[1] * step;
      o.ch = (ey * Math.cos(th) + ed * Math.sin(th)) * s;
      o.q.setFromAxisAngle(m.axis, th).multiply(m.q0);
      if (m.a >= 1) {
        m.base.copy(o.q);
        m.e[1] = ed;
        m.e[m.d[2]] = ey;
        m.rest = rnd(0.15, 0.4);
        o.ev = 'land';
      }
    },
  },

  // 西瓜：骨碌碌地滚，时快时慢，撞墙弹回来
  roll: {
    speed: 1.25,
    step(o, m, dt, t, f, sp) {
      const k = 1 + 0.35 * Math.sin(t * 1.1 + o.phase);
      turn(o, Math.sin(t * 0.7 + o.phase) * 0.3 * dt);
      go(o, dt, k);
      walls(o, f);
      ax.set(o.vz, 0, -o.vx).normalize();
      o.q.premultiply(qa.setFromAxisAngle(ax, (sp * k * dt) / (o.cy * o.vis)));
      o.tumble = true;
    },
  },

  // 三层蛋糕：像在转盘上，一边自转一边画圈，颤巍巍的
  waltz: {
    speed: 0.85,
    init(o, m) {
      m.w = 0.95 * sgn();
      m.n = rnd(3, 5);
    },
    step(o, m, dt, t, f) {
      if ((m.n -= dt) <= 0) {
        m.n = rnd(3, 5.5);
        m.w = -m.w;
      }
      turn(o, m.w * dt);
      steerIn(o, f, dt, 3);
      go(o, dt);
      walls(o, f);
      o.ry += dt * 1.5 * Math.sign(m.w);
      const j = Math.sin(t * 6 + o.phase);
      o.sqy = 1 + 0.035 * j;
      o.sqx = 1 - 0.02 * j;
      o.rz = Math.sin(t * 3 + o.phase) * 0.05;
      o.rx = Math.cos(t * 3 + o.phase) * 0.05;
    },
  },

  // 保险柜：太沉，憋半天才往前墩一下
  stomp: {
    speed: 0.6,
    init(o, m) {
      m.c = rnd(0, 1);
      m.land = 0;
    },
    step(o, m, dt, t, f) {
      m.c += dt / 1.5;
      m.land = Math.max(0, m.land - dt * 5);
      if (m.c >= 1) {
        m.c -= 1;
        m.land = 1;
        turn(o, rnd(-0.9, 0.9));
        o.ev = 'land';
      }
      if (m.c > 0.62) {
        const q = (m.c - 0.62) / 0.38;
        go(o, dt, 2.6);
        walls(o, f);
        o.py = Math.sin(q * Math.PI) * 0.5 * o.vis;
        o.rz = Math.sin(q * Math.PI) * 0.16;
      } else if (m.c > 0.45) {
        const k = (m.c - 0.45) / 0.17; // 起跳前往下蹲
        o.sqy = 1 - 0.1 * k;
        o.sqx = 1 + 0.05 * k;
      }
      o.sqy -= 0.16 * m.land;
      o.sqx += 0.09 * m.land;
      face(o, dt, 3);
    },
  },

  // 小轿车：到处乱窜，拐弯时甩尾
  drive: {
    speed: 2.0,
    init(o, m) {
      m.w = 0;
    },
    step(o, m, dt, t, f) {
      m.w = clamp(m.w + (rnd(-1, 1) * 9 - m.w * 1.4) * dt, -1.6, 1.6);
      turn(o, m.w * dt);
      steerIn(o, f, dt, 4.5);
      go(o, dt);
      walls(o, f);
      const before = o.ry;
      face(o, dt, 5);
      o.rx = clamp(wrap(o.ry - before) / Math.max(dt, 1e-3), -2, 2) * 0.07;
      o.py = Math.abs(Math.sin(t * 9 + o.phase)) * 0.02;
    },
  },

  // 公交车：只走横线，中途靠站，到头掉头换一条线
  route: {
    speed: 1.25,
    init(o, m) {
      const d = o.vx < 0 ? -1 : 1;
      o.vz = 0;
      o.vx = d;
      m.stop = rnd(1.5, 3.5);
      m.wait = 0;
      m.k = 1;
      m.u = 0;
      m.side = 1;
    },
    step(o, m, dt, t, f, sp) {
      const r = o.vis * 0.95, R = 0.9 * f.unit;
      if (m.u > 0) {
        // 掉头：画半个圈
        const da = Math.min(m.u, (dt * sp) / R);
        m.u -= da;
        turn(o, da * m.side);
        go(o, dt);
      } else {
        o.vz *= Math.exp(-dt * 6);
        pace(o, sp);
        if (m.wait > 0) m.wait -= dt;
        else if ((m.stop -= dt) <= 0) {
          m.wait = 0.9;
          m.stop = rnd(2.5, 4.5);
        }
        m.k += ((m.wait > 0 ? 0 : 1) - m.k) * Math.min(1, dt * 5);
        go(o, dt, m.k);
        const ahead = o.x + Math.sign(o.vx) * (r + R);
        if (Math.abs(ahead) > f.hx && Math.sign(o.vx) === Math.sign(o.x)) {
          m.u = Math.PI;
          // 往场地中间那一侧拐；turn 的正方向是 vx→vz
          const toMid = o.z < f.cz ? 1 : -1;
          m.side = toMid * Math.sign(o.vx);
          m.wait = 0;
        }
      }
      o.z = clamp(o.z, f.z0 + r, f.z1 - r);
      face(o, dt, 10);
      o.rz = (1 - m.k) * 0.03; // 刹车点头
      o.py = Math.abs(Math.sin(t * 7 + o.phase)) * 0.015;
    },
  },

  // 报废飞机：低空盘旋，侧着身子拐弯
  glide: {
    speed: 2.2,
    init(o, m) {
      m.w = 0.6 * sgn();
      m.n = rnd(4, 7);
      m.bank = 0;
    },
    step(o, m, dt, t, f) {
      if ((m.n -= dt) <= 0) {
        m.n = rnd(4, 7);
        m.w = -m.w;
      }
      turn(o, m.w * dt);
      steerIn(o, f, dt, 4);
      go(o, dt);
      walls(o, f);
      const before = o.ry;
      face(o, dt, 6);
      const rate = clamp(wrap(o.ry - before) / Math.max(dt, 1e-3), -2, 2);
      m.bank += (rate * 0.42 - m.bank) * Math.min(1, dt * 3);
      o.rx = m.bank;
      o.rz = Math.sin(t * 1.7 + o.phase) * 0.06;
      o.py = (1.25 + 0.14 * Math.sin(t * 1.3 + o.phase)) * o.vis;
    },
  },

  // 烂尾楼：左一晃右一晃地往前挪，隔一阵打个哆嗦
  lurch: {
    speed: 0.36,
    init(o, m) {
      m.n = rnd(3, 6);
      m.sh = 0;
    },
    step(o, m, dt, t, f) {
      const rock = Math.sin(t * 2.5 + o.phase);
      go(o, dt, 0.3 + 1.5 * Math.abs(rock));
      walls(o, f);
      o.rx = rock * 0.11;
      o.py = Math.abs(rock) * 0.07 * o.vis;
      if ((m.n -= dt) <= 0) {
        m.n = rnd(4, 7);
        m.sh = 0.5;
      }
      if (m.sh > 0) {
        m.sh -= dt;
        o.ox = Math.sin(t * 70) * 0.035 * o.vis * (m.sh / 0.5);
        o.rz = Math.sin(t * 55) * 0.03 * (m.sh / 0.5);
      }
      o.ry += Math.sin(t * 0.3 + o.phase) * 0.1 * dt;
    },
  },

  // 体育场：像飞碟一样浮着转，往哪飘就往哪歪
  saucer: {
    speed: 0.65,
    init(o, m) {
      m.spin = rnd(0, TAU);
    },
    step(o, m, dt, t, f, sp) {
      turn(o, Math.sin(t * 0.5 + o.phase) * 0.6 * dt);
      go(o, dt);
      walls(o, f);
      m.spin += dt * 1.2;
      ax.set(o.vz, 0, -o.vx).normalize();
      o.q.setFromAxisAngle(ax, 0.16).multiply(qa.setFromAxisAngle(Y, m.spin));
      o.tumble = true;
      o.py = (0.3 + 0.1 * Math.sin(t * 2 + o.phase)) * o.vis;
    },
  },

  // 跨江大桥：顺着桥身来回抽，桥头慢慢摆
  shuttle: {
    speed: 0.9,
    step(o, m, dt, t, f) {
      turn(o, Math.cos(t * 0.45 + o.phase) * 0.5 * dt);
      const k = Math.sin(t * 0.9 + o.phase);
      go(o, dt, k);
      const r = o.vis * 0.95;
      // 来回走的东西不能靠“撞墙反向”，出界了直接拉回来
      o.x = clamp(o.x, -f.hx + r, f.hx - r);
      o.z = clamp(o.z, f.z0 + r, f.z1 - r);
      o.ry = yawOf(o);
      o.rz = Math.sin(t * 2.3 + o.phase) * 0.035;
      o.py = Math.abs(Math.sin(t * 2.3 + o.phase)) * 0.04 * o.vis;
    },
  },

  // 冰山：在水里一沉一浮，隔一阵整个翻个身
  bob: {
    speed: 0.45,
    init(o, m) {
      m.n = rnd(4, 8);
      m.f = 0;
    },
    step(o, m, dt, t, f) {
      go(o, dt);
      walls(o, f);
      o.ry += dt * 0.15;
      o.py = (-0.1 + 0.09 * Math.sin(t * 1.6 + o.phase)) * o.vis;
      o.rz = Math.sin(t * 1.3 + o.phase) * 0.12;
      let roll = Math.cos(t * 0.9 + o.phase) * 0.1;
      if ((m.n -= dt) <= 0) {
        m.n = rnd(6, 10);
        m.f = 1.5;
      }
      if (m.f > 0) {
        m.f -= dt;
        const q = 1 - Math.max(0, m.f) / 1.5;
        roll += ease(q) * TAU;
        o.py -= Math.sin(q * Math.PI) * 0.25 * o.vis;
      }
      o.q.setFromAxisAngle(Y, o.ry).multiply(qa.setFromAxisAngle(Z, o.rz)).multiply(qa.setFromAxisAngle(X, roll));
      o.tumble = true;
    },
  },

  // 石山：一动不动，然后猛地一震挪一截
  quake: {
    speed: 0.5,
    init(o, m) {
      m.c = rnd(0, 1);
    },
    step(o, m, dt, t, f) {
      m.c += dt / 1.8;
      if (m.c >= 1) {
        m.c -= 1;
        turn(o, rnd(-1.4, 1.4));
        o.ev = 'land';
      }
      if (m.c > 0.74) {
        const q = (m.c - 0.74) / 0.26, k = Math.sin(q * Math.PI);
        go(o, dt, 3.8);
        walls(o, f);
        o.ox = Math.sin(t * 75) * 0.05 * o.vis * k;
        o.oz = Math.cos(t * 63) * 0.04 * o.vis * k;
        o.rz = Math.sin(t * 50) * 0.05 * k;
        o.py = k * 0.08 * o.vis;
      }
    },
  },

  // 雪山：慢慢从海里升起来，又慢慢沉下去一截
  heave: {
    speed: 0.26,
    step(o, m, dt, t, f) {
      go(o, dt);
      walls(o, f);
      const up = 0.5 + 0.5 * Math.sin(t * 0.75 + o.phase);
      o.py = -0.42 * (1 - up) * o.vis;
      o.ry += dt * 0.1;
      o.rz = Math.sin(t * 0.75 + o.phase + 1.2) * 0.03;
    },
  },

  // 海岛：像只大乌龟，一划一划地游
  swim: {
    speed: 0.62,
    step(o, m, dt, t, f) {
      const s = t * 1.6 + o.phase;
      turn(o, Math.cos(s) * 0.9 * dt);
      steerIn(o, f, dt, 2.5);
      go(o, dt, 0.65 + 0.5 * Math.max(0, Math.sin(s * 2)));
      walls(o, f);
      face(o, dt, 5);
      o.rz = Math.sin(s * 2) * 0.05;
      o.rx = Math.sin(s) * 0.1;
      o.py = (-0.06 + 0.04 * Math.sin(s * 2)) * o.vis;
    },
  },

  // 大冰原：像冰壶，被推一把滑出去，转着圈慢慢停下
  skate: {
    speed: 0.9,
    init(o, m) {
      m.k = rnd(0.6, 2.2);
      m.spin = rnd(0.5, 1.1) * sgn();
    },
    step(o, m, dt, t, f) {
      m.k *= Math.exp(-dt * 0.55);
      if (m.k < 0.3) {
        m.k = 2.4;
        m.spin = rnd(0.5, 1.1) * sgn();
        turn(o, rnd(0, TAU));
      }
      go(o, dt, m.k);
      walls(o, f);
      o.ry += m.spin * m.k * dt;
      o.py = -0.05 * o.vis;
    },
  },

  // 山脉：像条蛇，扭着身子顺着自己的长边游
  slither: {
    speed: 0.7,
    step(o, m, dt, t, f) {
      const s = t * 2.1 + o.phase;
      turn(o, Math.cos(s) * 1.4 * dt);
      steerIn(o, f, dt, 3);
      go(o, dt);
      walls(o, f);
      face(o, dt, 12);
      o.rx = -Math.cos(s) * 0.16;
      o.py = Math.abs(Math.sin(s)) * 0.05 * o.vis;
    },
  },

  // 黄矮星：稳稳地飘，轻轻地一胀一缩
  pulse: {
    speed: 0.5,
    step(o, m, dt, t, f) {
      go(o, dt);
      walls(o, f);
      o.ry += dt * 0.35;
      o.sqx = o.sqy = 1 + 0.04 * Math.sin(t * 2.6 + o.phase);
      o.py = Math.sin(t * 1.4 + o.phase) * 0.15;
    },
  },

  // 橙巨星：又慢又沉，胀缩得很深
  throb: {
    speed: 0.34,
    step(o, m, dt, t, f) {
      go(o, dt);
      walls(o, f);
      o.ry += dt * 0.2;
      o.sqx = o.sqy = 1 + 0.09 * Math.sin(t * 1.15 + o.phase);
      o.rz = Math.sin(t * 0.6 + o.phase) * 0.12;
      o.py = Math.sin(t * 0.8 + o.phase) * 0.2;
    },
  },

  // 蓝巨星：年轻气盛，嗖地窜出去再悬停
  dart: {
    speed: 1.5,
    init(o, m) {
      m.c = rnd(0, 1);
    },
    step(o, m, dt, t, f) {
      m.c += dt / 1.45;
      if (m.c >= 1) {
        m.c -= 1;
        // 朝场地里空的地方窜
        const a = Math.atan2(f.cz - o.z + rnd(-3, 3) * f.unit, -o.x + rnd(-5, 5) * f.unit);
        const v = Math.hypot(o.vx, o.vz);
        o.vx = Math.cos(a) * v;
        o.vz = Math.sin(a) * v;
      }
      const dash = m.c < 0.3 ? 1 - m.c / 0.3 : 0;
      go(o, dt, 0.12 + 4.2 * dash * dash);
      walls(o, f);
      o.ry += dt * (0.6 + 5 * dash);
      o.sqx = 1 + 0.1 * dash;
      o.sqy = 1 - 0.08 * dash;
      o.ox = Math.sin(t * 23 + o.phase) * 0.02 * (1 - dash);
      o.py = Math.sin(t * 3.1 + o.phase) * 0.1;
    },
  },

  // 红超巨星：几乎不走，喘气似的忽大忽小
  swell: {
    speed: 0.22,
    step(o, m, dt, t, f) {
      go(o, dt);
      walls(o, f);
      o.ry += dt * 0.12;
      o.sqx = o.sqy = 1 + 0.1 * Math.sin(t * 0.85 + o.phase) + 0.045 * Math.sin(t * 2.3 + o.phase * 2);
      o.rz = Math.sin(t * 0.5 + o.phase) * 0.2;
      o.py = Math.sin(t * 0.6 + o.phase) * 0.18;
    },
  },

  // 行星系：整个盘子斜着转，慢慢换朝向
  disc: {
    speed: 0.5,
    init(o, m) {
      m.spin = rnd(0, TAU);
    },
    step(o, m, dt, t, f) {
      go(o, dt);
      walls(o, f);
      m.spin += dt * 0.9;
      o.q.setFromAxisAngle(Y, t * 0.25 + o.phase).multiply(qa.setFromAxisAngle(X, 0.38)).multiply(qa.setFromAxisAngle(Y, m.spin));
      o.tumble = true;
      o.py = Math.sin(t * 1.1 + o.phase) * 0.15;
    },
  },

  // 原行星盘：像一枚快停下来的硬币，晃着圈转
  coin: {
    speed: 0.45,
    init(o, m) {
      m.spin = rnd(0, TAU);
    },
    step(o, m, dt, t, f) {
      go(o, dt);
      walls(o, f);
      m.spin += dt * 0.5;
      const tilt = 0.5 + 0.22 * Math.sin(t * 0.7 + o.phase);
      o.q.setFromAxisAngle(Y, t * 1.7 + o.phase).multiply(qa.setFromAxisAngle(X, tilt)).multiply(qa.setFromAxisAngle(Y, m.spin - t * 1.7));
      o.tumble = true;
      o.py = Math.sin(t * 1.7 + o.phase) * 0.12;
    },
  },

  // 彗星云：被场地中间吸着走，近了猛冲，远了慢慢荡回来
  swoop: {
    speed: 1.0,
    free: true,
    step(o, m, dt, t, f, sp) {
      const dx = -o.x, dz = f.cz - o.z;
      const d2 = dx * dx + dz * dz + 1.2 * f.unit * f.unit, d = Math.sqrt(d2);
      const g = (7 * f.unit * f.unit * f.unit) / d2;
      o.vx += (dx / d) * g * dt;
      o.vz += (dz / d) * g * dt;
      const v = Math.hypot(o.vx, o.vz), lim = clamp(v, sp * 0.45, sp * 3);
      o.vx *= lim / v;
      o.vz *= lim / v;
      go(o, dt);
      walls(o, f);
      o.ry += dt * (0.4 + v);
      o.rz = Math.sin(t * 0.9 + o.phase) * 0.15;
      o.py = Math.sin(t * 1.2 + o.phase) * 0.15;
    },
  },

  // 星云：最慢，像一团烟，横着胀、竖着缩
  billow: {
    speed: 0.24,
    step(o, m, dt, t, f) {
      go(o, dt);
      walls(o, f);
      o.ry += Math.sin(t * 0.22 + o.phase) * 0.45 * dt;
      o.sqx = 1 + 0.11 * Math.sin(t * 0.7 + o.phase);
      o.sqy = 1 + 0.11 * Math.sin(t * 0.9 + o.phase + 2);
      o.rz = Math.sin(t * 0.35 + o.phase) * 0.2;
      o.py = Math.sin(t * 0.5 + o.phase) * 0.2;
    },
  },

  // 没专门写的：随便飘
  drift: {
    speed: 0.55,
    step(o, m, dt, t, f) {
      go(o, dt);
      walls(o, f);
      o.py = Math.sin(t * 1.4 + o.phase) * 0.22;
      o.ry += dt * 0.45;
      o.rz = Math.sin(t * 0.7 + o.phase) * 0.16;
    },
  },

  // 金色目标：横穿全场，上下起伏，转得飞快
  cross: {
    speed: 2.4,
    free: true,
    step(o, m, dt, t, f) {
      go(o, dt);
      if (o.x > f.hx + 4) o.gone = true;
      m.z0 ??= o.z;
      o.z = m.z0 + Math.sin(t * 1.9 + o.phase) * 0.7 * f.unit;
      o.py = Math.sin(t * 2.6 + o.phase) * 0.25;
      o.ry += dt * 2.2;
      o.rz = Math.sin(t * 1.3 + o.phase) * 0.2;
    },
  },

  // 超新星：慢慢横穿全场，一胀一缩，像随时要炸
  nova: {
    speed: 1.25,
    free: true,
    step(o, m, dt, t, f) {
      go(o, dt);
      if (o.x > f.hx + 4) o.gone = true;
      m.z0 ??= o.z;
      o.z = m.z0 + Math.sin(t * 1.3 + o.phase) * 0.5 * f.unit;
      o.py = Math.sin(t * 2.2 + o.phase) * 0.2;
      o.ry += dt * 1.4;
      o.rz = Math.sin(t * 1.1 + o.phase) * 0.3;
      o.sqx = o.sqy = 1 + 0.1 * Math.sin(t * 7 + o.phase) + 0.05 * Math.sin(t * 17);
    },
  },

  // 流星：又小又快，斜着砸过去，边飞边翻
  meteor: {
    speed: 5.2,
    free: true,
    init(o, m) {
      m.axis = new V3().randomDirection();
    },
    step(o, m, dt, t, f) {
      go(o, dt);
      if (o.x > f.hx + 3 || o.z > f.z1 + 3) o.gone = true;
      o.q.premultiply(qa.setFromAxisAngle(m.axis, dt * 7));
      o.tumble = true;
    },
  },

  // 够不着的：远远地挂着
  far: {
    speed: 0,
    free: true,
    step(o, m, dt, t) {
      o.py = Math.sin(t * 1.4 + o.phase) * 0.12;
      o.ry += dt * 0.25;
    },
  },
};

const kindOf = (o) => (o.gold ? 'cross' : o.nova ? 'nova' : o.meteor ? 'meteor' : o.far ? 'far' : o.def.motion);
export const isOrbit = (def) => def.motion.startsWith('orbit');

/**
 * 上场时调一次。o.x / o.z 已经定好（绕恒星转的除外：它自己挑轨道）。
 * nearest(x, z) 返回那一点离场上最近的东西有多远。
 */
export function initMotion(o, f, nearest) {
  const kind = kindOf(o);
  const m = (o.m = {});
  Object.assign(o, { py: 0, ox: 0, oz: 0, rx: 0, rz: 0, sqx: 1, sqy: 1, tumble: false, ch: null, ev: null, gone: false });
  if (kind.startsWith('orbit')) {
    m.p = ORBIT[kind.split(':')[1]] ?? ORBIT.tilt;
    m.ratio = (f.z1 - f.z0) / 2 / f.hx;
    const inner = 2.3 * f.unit, outer = f.hx * 0.97;
    let best = null;
    for (let i = 0; i < 10; i++) {
      const lane = ((Math.random() * 6) | 0) / 5;
      const far = inner + (outer - inner) * lane; // 这条轨道最远到哪
      const th0 = rnd(0, TAU), th = rnd(0, TAU);
      const e = m.p.ecc ?? 0, a = Math.max(inner, far - (m.p.epi ?? 0) * f.unit) / (1 + e);
      const r = (a * (1 - e * e)) / (1 + e * Math.cos(th - th0));
      const d = nearest(Math.cos(th) * r, f.cz + Math.sin(th) * r * m.ratio);
      if (!best || d > best.d) best = { a, th, th0, d };
    }
    Object.assign(m, { a: best.a, th: best.th, th0: best.th0 });
    m.w = (0.42 * m.p.w) / Math.sqrt(best.a / (2.3 * f.unit));
    m.axis = new V3().randomDirection();
    m.spin = rnd(0, TAU);
    m.lean = rnd(0, TAU);
    return;
  }
  const def = M[kind] ?? M.drift;
  const lane = kind === 'cross' || kind === 'nova'; // 从左到右横穿的
  const sp = def.speed * f.unit * (lane ? 1 : rnd(0.85, 1.15));
  m.sp = sp;
  if (kind === 'meteor') {
    const a = rnd(0.25, 0.6); // 斜着往右下砸
    o.vx = Math.cos(a) * sp;
    o.vz = Math.sin(a) * sp;
  } else if (lane) {
    o.vx = sp;
    o.vz = 0;
  } else {
    const a = rnd(0, TAU);
    o.vx = Math.cos(a) * sp;
    o.vz = Math.sin(a) * sp;
  }
  def.init?.(o, m);
}

export function stepMotion(o, dt, t, f) {
  const kind = kindOf(o), m = o.m;
  o.py = o.ox = o.oz = o.rx = o.rz = 0;
  o.sqx = o.sqy = 1;
  o.tumble = false;
  o.ch = null;
  o.ev = null;
  if (kind.startsWith('orbit')) return orbitStep(o, m, dt, t, f);
  const def = M[kind] ?? M.drift;
  if (!def.free) pace(o, m.sp);
  def.step(o, m, dt, t, f, m.sp);
}
