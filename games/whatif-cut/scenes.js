// 五个场景的布景和灯光。每个场景都是“一块有边的舞台 + 四周的杂物 + 一盏主光”。
// buildEnv 返回 { group, bg, space, center?, update?(t, objs), tex[] }。
import * as THREE from './vendor/three.module.min.js';
import { mat, add, box, cyl, sph, cone, tex, glowSprite } from './models.js';

const V3 = THREE.Vector3;
const TAU = Math.PI * 2;
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = (a) => a[(Math.random() * a.length) | 0];
const FONT = '"PingFang SC", "Hiragino Sans GB", "Noto Sans SC", "Microsoft YaHei", sans-serif';

/**
 * 灯光。key 是从上往下打的一束主光（有影子，四周自然暗下去）；sun 是平行光。
 * shadow 写谁，谁投影。vig 是画面四角压暗的程度。
 */
export const LIGHTS = {
  desk: {
    hemi: [0xffe6c8, 0x2a1a10, 0.2],
    key: [0xffddb0, 3.3, [-3.5, 17, -2.5], [0, 0, 0.3], 0.74, 0.95],
    sun: [0xffd0a0, 0.25, [-6, 9, -4]],
    rim: [0x7fa8ff, 0.4, [8, 5, 8]],
    shadow: 'key', env: 0.2, bloom: 0.4, exp: 1.05, vig: 0.75,
  },
  street: {
    hemi: [0x7f93d8, 0x1a1622, 0.34],
    key: [0xffbe7a, 2.3, [-4, 17, -3], [0, 0, 0.3], 0.78, 1],
    sun: [0x8fa8ff, 0.3, [6, 10, 4]],
    rim: [0x6f8cff, 0.55, [9, 6, 8]],
    shadow: 'key', env: 0.35, bloom: 0.42, exp: 1.1, vig: 0.7,
  },
  land: {
    hemi: [0xfff0d8, 0x2c6f9e, 0.42],
    sun: [0xffe2b0, 2.3, [-11, 8.5, 3]],
    rim: [0xbfe4ff, 0.5, [8, 5, -6]],
    shadow: 'sun', env: 0.45, bloom: 0.3, exp: 0.9, vig: 0.45,
  },
  planet: {
    hemi: [0x8fa6e0, 0x101020, 0.3],
    sun: [0xffffff, 0.4, [-4, 10, 8]],
    rim: [0x6f9dff, 1.3, [6, 4, -8]],
    env: 0.15, bloom: 0.6, exp: 1.05, vig: 0.55, point: 3.6,
  },
  star: {
    hemi: [0xb0a0e8, 0x2a1a44, 0.7],
    sun: [0xffffff, 1.2, [-5, 10, 7]],
    rim: [0xff8ad0, 1.0, [6, 4, -8]],
    env: 0.2, bloom: 0.55, exp: 1.0, vig: 0.5,
  },
};

// ───────── 小工具 ─────────

/** 可平铺的分形噪声，返回 0–1 的浮点数组。 */
function fbm(size, base = 4, oct = 5) {
  const out = new Float32Array(size * size);
  let amp = 0.5, total = 0;
  for (let o = 0; o < oct; o++) {
    const n = base << o;
    const grid = new Float32Array(n * n);
    for (let i = 0; i < grid.length; i++) grid[i] = Math.random();
    for (let y = 0; y < size; y++) {
      const gy = (y / size) * n, y0 = gy | 0, fy = gy - y0, sy = fy * fy * (3 - 2 * fy), y1 = (y0 + 1) % n;
      for (let x = 0; x < size; x++) {
        const gx = (x / size) * n, x0 = gx | 0, fx = gx - x0, sx = fx * fx * (3 - 2 * fx), x1 = (x0 + 1) % n;
        const a = grid[y0 * n + x0], b = grid[y0 * n + x1], c = grid[y1 * n + x0], d = grid[y1 * n + x1];
        out[y * size + x] += amp * (a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy);
      }
    }
    total += amp;
    amp *= 0.5;
  }
  for (let i = 0; i < out.length; i++) out[i] /= total;
  return out;
}

/** 用一个逐像素的函数画贴图。fn(u, v, i) 返回 [r, g, b, a]（0–255）。 */
function pixelTex(size, fn, repeat, srgb = true) {
  const t = tex(size, size, (c) => {
    const img = c.createImageData(size, size), d = img.data;
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        const i = y * size + x, p = fn(x / size, y / size, i);
        d[i * 4] = p[0];
        d[i * 4 + 1] = p[1];
        d[i * 4 + 2] = p[2];
        d[i * 4 + 3] = p[3] ?? 255;
      }
    c.putImageData(img, 0, 0);
  }, repeat);
  if (!srgb) t.colorSpace = THREE.NoColorSpace;
  return t;
}

/** 把一张高度图变成法线贴图。 */
function normalTex(size, h, strength, repeat) {
  const at = (x, y) => h[((y + size) % size) * size + ((x + size) % size)];
  return pixelTex(size, (u, v, i) => {
    const x = i % size, y = (i / size) | 0;
    const dx = (at(x + 1, y) - at(x - 1, y)) * strength, dy = (at(x, y + 1) - at(x, y - 1)) * strength;
    const l = Math.hypot(dx, dy, 1);
    return [(-dx / l) * 127 + 128, (-dy / l) * 127 + 128, (1 / l) * 127 + 128];
  }, repeat, false);
}

function flat(g, geo, material, x, y, z, ry = 0) {
  const m = new THREE.Mesh(geo, material);
  m.rotation.set(-Math.PI / 2, 0, ry);
  m.position.set(x, y, z);
  m.receiveShadow = true;
  g.add(m);
  return m;
}
const plane = (w, d) => new THREE.PlaneGeometry(w, d);
// 布景自己建的材质打个记号，换场景时一起清掉（mat() 出来的是全局共用的，不清）
const own = (m) => ((m.userData.own = true), m);
const std = (o) => own(new THREE.MeshStandardMaterial(o));
const glowMat = (r, g, b) => own(new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b) }));

function gradient(stops) {
  return tex(4, 256, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h);
    stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s));
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
  });
}

/** 星空：几层点，远的小而密、近的大而稀，各转各的，有纵深。 */
function starLayer(g, n, spread, y0, y1, size, colors) {
  const pos = new Float32Array(n * 3), col = new Float32Array(n * 3), c = new THREE.Color();
  for (let i = 0; i < n; i++) {
    pos.set([rnd(-spread, spread), rnd(y0, y1), rnd(-spread * 0.8, spread * 0.6)], i * 3);
    c.set(pick(colors)).multiplyScalar(rnd(0.35, 1.25));
    col.set([c.r, c.g, c.b], i * 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size, vertexColors: true, sizeAttenuation: true, map: dotTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  g.add(pts);
  return pts;
}
let dot = null;
function dotTex() {
  return (dot ??= tex(32, 32, (c) => {
    const g = c.createRadialGradient(16, 16, 0, 16, 16, 16);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.4, 'rgba(255,255,255,0.6)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 32, 32);
  }));
}

/** 一团云雾：噪声做透明度，叠加混合。 */
function cloudTex(size, r, g, b, power = 1.6) {
  const n = fbm(size, 3, 5);
  return pixelTex(size, (u, v, i) => {
    const d = Math.hypot(u - 0.5, v - 0.5) * 2;
    const a = Math.pow(Math.max(0, n[i] * 1.5 - 0.35), power) * Math.max(0, 1 - d * d);
    return [r, g, b, Math.min(255, a * 300)];
  });
}

// ───────── 桌面：夜里的一张工作台 ─────────

function woodTex(repeat) {
  return tex(1024, 1024, (c, w, h) => {
    const planks = 6, ph = h / planks;
    for (let i = 0; i < planks; i++) {
      const k = rnd(-12, 12);
      c.fillStyle = `rgb(${96 + k},${60 + k * 0.7},${37 + k * 0.5})`;
      c.fillRect(0, i * ph, w, ph);
      for (let j = 0; j < 80; j++) {
        const y = i * ph + rnd(3, ph - 3), dy = rnd(-7, 7);
        c.strokeStyle = j % 3 ? `rgba(42,22,10,${rnd(0.06, 0.24)})` : `rgba(170,120,78,${rnd(0.05, 0.16)})`;
        c.lineWidth = rnd(0.6, 2.4);
        c.beginPath();
        c.moveTo(0, y);
        c.bezierCurveTo(w * 0.3, y + dy, w * 0.7, y - dy, w, y);
        c.stroke();
      }
      if (Math.random() < 0.7) {
        const kx = rnd(60, w - 60), ky = i * ph + rnd(30, ph - 30);
        for (let r = 4; r < 26; r += 4) {
          c.strokeStyle = `rgba(36,18,8,${0.35 - r * 0.01})`;
          c.lineWidth = 1.6;
          c.beginPath();
          c.ellipse(kx, ky, r * 1.9, r * 0.8, 0, 0, TAU);
          c.stroke();
        }
      }
      c.fillStyle = 'rgba(18,8,3,0.6)';
      c.fillRect(0, i * ph, w, 3);
      c.fillStyle = 'rgba(255,220,180,0.06)';
      c.fillRect(0, i * ph + 3, w, 2);
      c.fillStyle = 'rgba(18,8,3,0.5)';
      c.fillRect(rnd(80, w - 80), i * ph, 3, ph); // 一块板子的接头
    }
    for (let i = 0; i < 26; i++) {
      // 划痕
      const x = rnd(0, w), y = rnd(0, h), a = rnd(0, TAU), l = rnd(20, 120);
      c.strokeStyle = `rgba(210,170,130,${rnd(0.06, 0.16)})`;
      c.lineWidth = rnd(0.6, 1.4);
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
      c.stroke();
    }
  }, repeat);
}

function matTex(w, d) {
  // 裁切垫：1 格 = 场上 0.5 个单位
  // 尺寸保底：场地算坏了也别让画布宽高、渐变半径变成负数（会直接抛错，整个场景搭不出来）
  const px = 96, W = Math.max(px, Math.round(w * px)), H = Math.max(px, Math.round(d * px));
  return tex(W, H, (c) => {
    const g = c.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, W * 0.6);
    g.addColorStop(0, '#23705a');
    g.addColorStop(1, '#17503f');
    c.fillStyle = g;
    c.beginPath();
    c.roundRect(0, 0, W, H, px * 0.4); // 圆角：角上留透明，材质用 alphaTest 切掉
    c.fill();
    c.clip();
    const m = px * 0.5; // 留边
    c.strokeStyle = 'rgba(214,244,226,0.16)';
    c.lineWidth = 1.2;
    c.beginPath();
    for (let x = m; x <= W - m + 1; x += px * 0.5) {
      c.moveTo(x, m);
      c.lineTo(x, H - m);
    }
    for (let y = m; y <= H - m + 1; y += px * 0.5) {
      c.moveTo(m, y);
      c.lineTo(W - m, y);
    }
    c.stroke();
    c.strokeStyle = 'rgba(224,250,236,0.4)';
    c.lineWidth = 2.4;
    c.beginPath();
    for (let x = m; x <= W - m + 1; x += px * 2.5) {
      c.moveTo(x, m);
      c.lineTo(x, H - m);
    }
    for (let y = m; y <= H - m + 1; y += px * 2.5) {
      c.moveTo(m, y);
      c.lineTo(W - m, y);
    }
    c.stroke();
    c.strokeRect(m, m, W - 2 * m, H - 2 * m);
    // 边上的刻度数字
    c.fillStyle = 'rgba(232,252,240,0.6)';
    c.font = `600 ${px * 0.2}px ${FONT}`;
    c.textAlign = 'center';
    let n = 0;
    for (let x = m; x <= W - m + 1; x += px * 2.5) c.fillText(String(n++ * 5), x, m - px * 0.12);
    n = 0;
    c.textAlign = 'right';
    for (let y = m; y <= H - m + 1; y += px * 2.5) c.fillText(String(n++ * 5), m - px * 0.1, y + px * 0.07);
    // 角上的量角线
    c.strokeStyle = 'rgba(255,214,90,0.5)';
    c.lineWidth = 2;
    for (const [cx, cy, a0] of [[m, H - m, -Math.PI / 2], [W - m, m, Math.PI / 2]]) {
      for (const a of [15, 30, 45, 60, 75]) {
        const r = (a0 > 0 ? Math.PI - (a * Math.PI) / 180 : -(a * Math.PI) / 180);
        c.beginPath();
        c.moveTo(cx, cy);
        c.lineTo(cx + Math.cos(r) * px * 3.2, cy + Math.sin(r) * px * 3.2);
        c.stroke();
      }
      c.beginPath();
      c.arc(cx, cy, px * 2.5, a0 > 0 ? Math.PI / 2 : -Math.PI / 2, a0 > 0 ? Math.PI : 0);
      c.stroke();
    }
    c.fillStyle = 'rgba(255,214,90,0.6)';
    c.font = `800 ${px * 0.3}px ${FONT}`;
    c.textAlign = 'right';
    c.fillText('切断一切 · A1 裁切垫', W - m - px * 0.2, H - m - px * 0.25);
    // 用久了：到处是刀口，中间最多
    for (let i = 0; i < 260; i++) {
      const x = W / 2 + (Math.random() + Math.random() - 1) * W * 0.5, y = H / 2 + (Math.random() + Math.random() - 1) * H * 0.5;
      const a = rnd(0, TAU), l = rnd(20, 220);
      c.strokeStyle = i % 4 ? `rgba(225,250,236,${rnd(0.05, 0.2)})` : `rgba(6,30,22,${rnd(0.1, 0.3)})`;
      c.lineWidth = rnd(0.7, 1.8);
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
      c.stroke();
    }
    for (let i = 0; i < 2600; i++) {
      c.fillStyle = `rgba(${i % 2 ? '255,255,255' : '0,0,0'},${rnd(0.02, 0.06)})`;
      c.fillRect(rnd(0, W), rnd(0, H), 2, 2);
    }
  });
}

function paperTex(kind) {
  return tex(256, 360, (c, w, h) => {
    c.fillStyle = kind === 'note' ? '#fff3a8' : '#f4efe4';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#2b2a28';
    if (kind === 'bill') {
      c.font = `900 30px ${FONT}`;
      c.fillText('发 货 单', 20, 44);
      c.fillRect(20, 56, w - 40, 3);
      c.font = `600 15px ${FONT}`;
      const rows = ['橡皮 ×200', '胶带 ×48', '快递箱 ×12', '西瓜 ×3', '保险柜 ×1'];
      rows.forEach((r, i) => {
        c.fillText(r, 22, 92 + i * 34);
        c.fillStyle = '#b9b2a2';
        c.fillRect(20, 102 + i * 34, w - 40, 1.5);
        c.fillStyle = '#2b2a28';
      });
      c.strokeStyle = '#d2452d';
      c.lineWidth = 5;
      c.strokeRect(128, 262, 108, 56);
      c.fillStyle = '#d2452d';
      c.font = `900 30px ${FONT}`;
      c.fillText('已切', 150, 302);
    } else if (kind === 'sketch') {
      c.strokeStyle = '#3a5fb0';
      c.lineWidth = 3;
      c.strokeRect(40, 60, 170, 110);
      c.setLineDash([10, 8]);
      c.beginPath();
      c.moveTo(20, 30);
      c.lineTo(236, 200);
      c.stroke();
      c.setLineDash([]);
      c.font = `600 16px ${FONT}`;
      c.fillStyle = '#3a5fb0';
      c.fillText('长度 ×2 ？', 60, 230);
      for (let i = 0; i < 5; i++) c.fillRect(30, 260 + i * 18, rnd(90, 190), 3);
    } else {
      c.font = `700 22px ${FONT}`;
      c.fillText(pick(['今天切 5 个', '别切到手', '零点整！', '再长一点']), 22, 60);
      c.fillRect(22, 80, 150, 3);
      c.fillRect(22, 110, 110, 3);
    }
  });
}

function calcTex() {
  return tex(256, 320, (c, w, h) => {
    c.fillStyle = '#24262b';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#b9d7a8';
    c.fillRect(22, 20, w - 44, 62);
    c.fillStyle = '#1c2a1c';
    c.font = '700 40px ui-monospace, Menlo, monospace';
    c.textAlign = 'right';
    c.fillText('2^63', w - 32, 66);
    for (let r = 0; r < 4; r++)
      for (let k = 0; k < 4; k++) {
        c.fillStyle = k === 3 ? '#f08a2c' : r === 0 ? '#5a5f68' : '#e9e6df';
        c.beginPath();
        c.roundRect(22 + k * 55, 102 + r * 53, 46, 42, 8);
        c.fill();
      }
  });
}

function rulerTex() {
  return tex(1024, 64, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#d9dde2');
    g.addColorStop(1, '#aab1b9');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#23262b';
    for (let i = 0; i <= 150; i++) {
      const x = 10 + i * 6.7, big = i % 10 === 0, mid = i % 5 === 0;
      c.fillRect(x, 0, big ? 2 : 1.2, big ? 30 : mid ? 22 : 14);
      if (big) {
        c.font = '700 18px ui-monospace, Menlo, monospace';
        c.fillText(String(i / 10), x + 4, 50);
      }
    }
  });
}

function mug(color) {
  const g = new THREE.Group();
  const pts = [[0, 0], [0.62, 0], [0.7, 0.08], [0.72, 1.3], [0.66, 1.34], [0.6, 1.3], [0.58, 0.14], [0, 0.12]].map((p) => new THREE.Vector2(p[0], p[1]));
  add(g, new THREE.LatheGeometry(pts, 36), mat(color, { rough: 0.25 }));
  add(g, new THREE.TorusGeometry(0.36, 0.09, 10, 24, Math.PI * 1.15), mat(color, { rough: 0.25 }), 0.72, 0.68, 0, 0, 0, -Math.PI * 0.58);
  const coffee = add(g, cyl(0.6, 0.6, 0.02, 30), std({ color: 0x24140a, roughness: 0.05, metalness: 0.2 }), 0, 1.12, 0);
  coffee.castShadow = false;
  return g;
}

function pencil(color, len = 2.2) {
  const g = new THREE.Group();
  add(g, cyl(0.06, 0.06, len, 6), mat(color, { rough: 0.5 }), 0, len / 2, 0);
  add(g, cone(0.06, 0.2, 6), mat(0xe6c79a), 0, len + 0.1, 0);
  add(g, cone(0.022, 0.07, 6), mat(0x2b2b2b), 0, len + 0.185, 0);
  add(g, cyl(0.065, 0.065, 0.12, 8), mat(0xc9ccd1, { metal: 0.8, rough: 0.3 }), 0, 0.06, 0);
  add(g, cyl(0.06, 0.06, 0.12, 8), mat(0xf08aa0), 0, -0.05, 0);
  return g;
}

function knife() {
  // 美工刀：这游戏的主角，放在最显眼的桌角
  const g = new THREE.Group();
  add(g, box(2.3, 0.2, 0.5), mat(0xf2b632, { rough: 0.4 }), 0, 0.1, 0);
  add(g, box(1.5, 0.22, 0.16), mat(0x24262b, { rough: 0.5 }), 0.1, 0.11, 0);
  add(g, box(0.34, 0.26, 0.3), mat(0x24262b, { rough: 0.5 }), 0.2, 0.16, 0);
  add(g, box(0.95, 0.035, 0.34), std({ color: 0xe8eef4, metalness: 1, roughness: 0.14, envMapIntensity: 3 }), -1.5, 0.09, 0.03);
  add(g, box(0.5, 0.04, 0.3), std({ color: 0xe8eef4, metalness: 1, roughness: 0.14, envMapIntensity: 3 }), -2.1, 0.09, -0.04, 0, 0.42, 0);
  return g;
}

function scissors() {
  const g = new THREE.Group();
  const steel = std({ color: 0xdfe5ea, metalness: 1, roughness: 0.18, envMapIntensity: 2.5 });
  for (const s of [1, -1]) {
    const arm = new THREE.Group();
    add(arm, box(1.7, 0.04, 0.16), steel, 0.85, 0.05, 0);
    add(arm, new THREE.TorusGeometry(0.3, 0.075, 8, 22), mat(0xe2452d, { rough: 0.4 }), -0.42, 0.06, s * 0.14, Math.PI / 2);
    arm.rotation.y = s * 0.2;
    g.add(arm);
  }
  add(g, cyl(0.06, 0.06, 0.08, 10), mat(0x9aa1a8, { metal: 0.9, rough: 0.3 }), 0.12, 0.08, 0);
  return g;
}

const ENV = {
  desk(f) {
    const g = new THREE.Group(), T = [];
    const D = f.z1 - f.z0;
    // 桌子：比场地大一圈，前沿露出来，再往外是黑的
    const tw = f.hx * 2 + 11, zFar = f.z0 - 7, zNear = f.z1 + 1.15, td = zNear - zFar;
    const wood = woodTex([tw / 11, td / 11]);
    T.push(wood);
    const top = std({ map: wood, roughness: 0.5, envMapIntensity: 0.6 });
    const side = mat(0x4a2c18, { rough: 0.7 });
    const table = new THREE.Mesh(box(tw, 0.7, td), [side, side, top, side, mat(0x6b4326, { rough: 0.55 }), side]);
    table.position.set(0, -0.35, (zFar + zNear) / 2);
    table.receiveShadow = true;
    g.add(table);
    const floorT = tex(256, 256, (c, w, h) => {
      c.fillStyle = '#17110d';
      c.fillRect(0, 0, w, h);
      c.strokeStyle = 'rgba(0,0,0,0.6)';
      c.lineWidth = 4;
      c.strokeRect(0, 0, w, h);
    }, [16, 12]);
    T.push(floorT);
    flat(g, plane(120, 90), std({ map: floorT, roughness: 0.9 }), 0, -9, 0);

    // 裁切垫
    const mw = f.hx * 2 - 0.3, md = D - 0.1;
    const mt = matTex(mw, md);
    T.push(mt);
    flat(g, plane(mw, md), std({ map: mt, roughness: 0.78, envMapIntensity: 0.5, alphaTest: 0.5 }), 0, 0.03, f.cz);
    // 垫子有一点厚度：底下垫一块深色的，露出一道边
    flat(g, plane(mw + 0.06, md + 0.06), std({ map: mt, color: 0x1a2a24, roughness: 0.9, alphaTest: 0.5 }), 0.03, 0.012, f.cz + 0.04);

    const put = (o, x, z, ry = 0, s = 1) => {
      o.position.set(x, 0, z);
      o.rotation.y = ry;
      o.scale.setScalar(s);
      g.add(o);
      return o;
    };
    const sheet = (kind, x, z, ry, y = 0.012, w = 1.9, h = 2.6) => {
      const t = paperTex(kind);
      T.push(t);
      const p = flat(g, plane(w, h), std({ map: t, roughness: 0.85 }), x, y, z, ry);
      p.castShadow = false;
      return p;
    };
    const zb = f.z0 - 1.9; // 垫子后面那一排
    const xl = -f.hx - 1.7, xr = f.hx + 1.7; // 垫子左右两边

    // 后排：台灯、马克杯、笔筒、一摞书、便签
    put(mug(0xf1ede4), -f.hx * 0.28, zb + 0.1, 2.3, 0.95);
    const ring = flat(g, new THREE.RingGeometry(0.6, 0.7, 30), std({ color: 0x24120a, transparent: true, opacity: 0.35, roughness: 0.4 }), -f.hx * 0.28 + 1.5, 0.006, zb - 0.5);
    ring.castShadow = false;
    const cup = new THREE.Group();
    add(cup, new THREE.CylinderGeometry(0.55, 0.5, 1.3, 24, 1, true), mat(0x2f3a4a, { rough: 0.4, metal: 0.4, side: THREE.DoubleSide }), 0, 0.65, 0);
    add(cup, cyl(0.5, 0.5, 0.04, 24), mat(0x1c232d), 0, 0.02, 0);
    [[0xf2c12e, 0.15, 0.1, 0.16], [0xe2452d, -0.2, 0, -0.2], [0x3b7dd8, 0.05, -0.22, 0.12], [0x4caf50, -0.05, 0.2, -0.1], [0xf6f4ee, 0.25, -0.1, 0.22]].forEach(([c, x, z, lean]) => {
      const p = pencil(c, rnd(1.8, 2.3));
      p.position.set(x, 0.1, z);
      p.rotation.set(lean, rnd(0, 6), lean * 0.6);
      cup.add(p);
    });
    put(cup, f.hx * 0.18, zb - 0.2);
    const books = new THREE.Group();
    [[0x9a3b2e, 2.6, 0.34, 1.9, 0.05], [0x2f5f8a, 2.4, 0.28, 1.8, -0.1], [0xe0b354, 2.1, 0.22, 1.6, 0.18]].reduce((y, [c, w, h, d, r]) => {
      add(books, box(w, h, d), mat(c, { rough: 0.65 }), 0, y + h / 2, 0, 0, r, 0);
      add(books, box(w - 0.08, h - 0.07, d - 0.06), mat(0xf1eadb, { rough: 0.9 }), 0.05, y + h / 2, 0.05, 0, r, 0);
      return y + h;
    }, 0);
    put(books, f.hx * 0.62, zb - 0.3, -0.2);
    for (const [c, x, z, r] of [[0xffe27a, f.hx * 0.92, zb + 0.3, 0.2], [0xff9fb5, f.hx * 0.92 + 1.5, zb - 0.6, -0.15], [0x9fe0c0, f.hx * 0.92 + 0.5, zb - 1.9, 0.5]]) {
      add(g, box(1.5, 0.22, 1.5), mat(c, { rough: 0.9 }), x, 0.11, z, 0, r, 0);
    }
    sheet('note', -f.hx * 0.02, zb - 1.3, 0.3, 0.012, 1.4, 1.4);

    // 台灯：左后方，灯头探进画面，照出一片暖光
    const lamp = new THREE.Group();
    const enamel = mat(0x1f6f5c, { rough: 0.3, metal: 0.3, side: THREE.DoubleSide });
    const dark = mat(0x23262b, { metal: 0.7, rough: 0.35 });
    add(lamp, cyl(0.95, 1.1, 0.2, 28), dark, 0, 0.1, 0);
    add(lamp, cyl(0.08, 0.08, 2.6, 10), dark, 0.35, 1.35, 0, 0, 0, -0.28);
    add(lamp, sph(0.14, 12, 8), dark, 0.72, 2.6, 0);
    add(lamp, cyl(0.07, 0.07, 2.0, 10), dark, 1.5, 2.95, 0, 0, 0, -1.15);
    const head = new THREE.Group();
    add(head, new THREE.SphereGeometry(0.85, 28, 14, 0, TAU, 0, Math.PI / 2), enamel, 0, 0, 0).castShadow = false;
    add(head, cyl(0.2, 0.3, 0.3, 14), dark, 0, 0.85, 0);
    add(head, sph(0.26, 14, 10), glowMat(3.2, 2.5, 1.6), 0, 0.12, 0).castShadow = false;
    head.position.set(2.5, 3.0, 0);
    head.rotation.z = -0.5;
    lamp.add(head);
    const lx = -f.hx * 0.66, lz = zb - 0.4;
    put(lamp, lx, lz, -0.75);
    const spot = new THREE.SpotLight(0xffc98a, 90, 26, 0.95, 0.9, 1.4);
    spot.position.set(lx + 1.9, 3.1, lz + 1.7);
    spot.target.position.set(lx + 3.4, 0, lz + 4.2);
    g.add(spot, spot.target);

    // 左边：发货单、草稿、计算器
    sheet('bill', xl - 0.3, f.cz - 2.6, 0.22);
    sheet('sketch', xl - 1.0, f.cz - 1.4, -0.3, 0.02);
    const ct = calcTex();
    T.push(ct);
    const calc = new THREE.Mesh(box(1.5, 0.22, 1.9), [mat(0x1b1d21), mat(0x1b1d21), std({ map: ct, roughness: 0.5 }), mat(0x1b1d21), mat(0x1b1d21), mat(0x1b1d21)]);
    calc.position.set(xl - 0.4, 0.11, f.cz + 1.3);
    calc.rotation.y = 0.12;
    calc.castShadow = true;
    g.add(calc);
    for (let i = 0; i < 7; i++) {
      const coin = add(g, cyl(0.24, 0.24, 0.05, 20), std({ color: 0xd9a21f, metalness: 1, roughness: 0.4, envMapIntensity: 0.8 }), xl + rnd(-0.9, 0.5), 0.03 + (i > 4 ? 0.05 * (i - 4) : 0), f.cz + 3.4 + rnd(-0.5, 0.5));
      coin.receiveShadow = true;
    }

    // 右边：钢尺、美工刀、剪刀
    const rt = rulerTex();
    T.push(rt);
    const ruler = new THREE.Mesh(box(6.4, 0.04, 0.5), [mat(0xaab1b9), mat(0xaab1b9), std({ map: rt, metalness: 0.85, roughness: 0.3, envMapIntensity: 1.6 }), mat(0xaab1b9), mat(0xaab1b9), mat(0xaab1b9)]);
    ruler.position.set(xr - 0.55, 0.02, f.cz + 0.4);
    ruler.rotation.y = Math.PI / 2 + 0.05;
    ruler.castShadow = true;
    ruler.receiveShadow = true;
    g.add(ruler);
    put(knife(), xr + 0.7, f.cz - 1.2, 1.25, 0.95);
    put(scissors(), xr + 0.6, f.cz + 2.6, 2.0, 0.9);
    sheet('note', xr + 0.9, f.cz - 3.6, -0.2, 0.012, 1.4, 1.4);

    // 灯光里飘着的灰
    const N = 90, dust = new Float32Array(N * 3), seed = [];
    for (let i = 0; i < N; i++) {
      seed.push([rnd(-f.hx, f.hx), rnd(0.8, 6), rnd(f.z0 - 2, f.z1), rnd(0, 6.28), rnd(0.2, 0.6)]);
    }
    const dgeo = new THREE.BufferGeometry();
    dgeo.setAttribute('position', new THREE.BufferAttribute(dust, 3));
    const motes = new THREE.Points(dgeo, new THREE.PointsMaterial({ size: 0.075, color: 0xffdcae, map: dotTex(), transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending }));
    g.add(motes);

    return {
      group: g, tex: T, bg: new THREE.Color(0x0b0705), space: false,
      update(t) {
        for (let i = 0; i < N; i++) {
          const s = seed[i];
          dust[i * 3] = s[0] + Math.sin(t * s[4] + s[3]) * 0.6;
          dust[i * 3 + 1] = 0.8 + ((s[1] + t * s[4] * 0.25) % 5.5);
          dust[i * 3 + 2] = s[2] + Math.cos(t * s[4] * 0.8 + s[3]) * 0.5;
        }
        dgeo.attributes.position.needsUpdate = true;
      },
    };
  },

  // ───────── 街区：下过雨的夜里，一个路口 ─────────
  street(f) {
    const g = new THREE.Group(), T = [];
    const D = f.z1 - f.z0;
    const zr0 = f.z0 - 0.95, zr1 = f.z1 + 1.0; // 马路的两条边
    const rw = f.hx * 2 + 44, rd = zr1 - zr0;

    // 湿柏油：颜色、积水（积水的地方更光、更黑）
    const puddle = fbm(256, 3, 4);
    const asphalt = tex(1024, 512, (c, w, h) => {
      c.fillStyle = '#2a2d33';
      c.fillRect(0, 0, w, h);
      for (let i = 0; i < 9000; i++) {
        c.fillStyle = `rgba(${i % 2 ? '255,255,255' : '0,0,0'},${rnd(0.03, 0.11)})`;
        c.fillRect(rnd(0, w), rnd(0, h), rnd(1, 3), rnd(1, 3));
      }
      for (let i = 0; i < 9; i++) {
        // 补过的路面
        c.fillStyle = `rgba(0,0,0,${rnd(0.1, 0.22)})`;
        c.fillRect(rnd(0, w), rnd(0, h), rnd(40, 160), rnd(20, 70));
      }
      c.strokeStyle = 'rgba(0,0,0,0.5)';
      c.lineWidth = 1.5;
      for (let i = 0; i < 12; i++) {
        let x = rnd(0, w), y = rnd(0, h);
        c.beginPath();
        c.moveTo(x, y);
        for (let k = 0; k < 7; k++) c.lineTo((x += rnd(-30, 30)), (y += rnd(-22, 22)));
        c.stroke();
      }
    }, [rw / 22, rd / 11]);
    const rough = pixelTex(256, (u, v, i) => {
      const k = puddle[i] > 0.52 ? 0.1 : 0.5 + puddle[i] * 0.4;
      return [0, k * 255, 0];
    }, [rw / 26, rd / 13], false);
    T.push(asphalt, rough);
    flat(g, plane(rw, rd), std({ map: asphalt, roughnessMap: rough, roughness: 1, metalness: 0.05, envMapIntensity: 1.2 }), 0, 0, (zr0 + zr1) / 2);

    // 路面上的油漆：黄网格、斑马线、车道线、箭头，再磨旧
    const pw = f.hx * 2 + 6, px = 72, PW = Math.round(pw * px), PH = Math.round(rd * px);
    const paint = tex(PW, PH, (c) => {
      const X = (x) => (x + pw / 2) * px, Z = (z) => (z - zr0) * px;
      const white = '#bdbbb4', yellow = '#c99a1c';
      // 中间的黄色网格区
      const bx = f.hx * 0.42, bz0 = f.z0 + D * 0.12, bz1 = f.z1 - D * 0.12;
      c.save();
      c.beginPath();
      c.rect(X(-bx), Z(bz0), X(bx) - X(-bx), Z(bz1) - Z(bz0));
      c.clip();
      c.strokeStyle = yellow;
      c.lineWidth = px * 0.09;
      for (let k = -40; k < 40; k++) {
        c.beginPath();
        c.moveTo(X(-bx) + k * px * 0.9, Z(bz0));
        c.lineTo(X(-bx) + k * px * 0.9 + (Z(bz1) - Z(bz0)), Z(bz1));
        c.moveTo(X(-bx) + k * px * 0.9, Z(bz1));
        c.lineTo(X(-bx) + k * px * 0.9 + (Z(bz1) - Z(bz0)), Z(bz0));
        c.stroke();
      }
      c.restore();
      c.strokeStyle = yellow;
      c.lineWidth = px * 0.14;
      c.strokeRect(X(-bx), Z(bz0), X(bx) - X(-bx), Z(bz1) - Z(bz0));
      // 车道线
      c.fillStyle = white;
      for (const s of [-1, 1]) {
        for (let x = bx + 0.7; x < pw / 2; x += 2.2) c.fillRect(X(s * x) - (s < 0 ? px * 1.2 : 0), Z(f.cz) - px * 0.07, px * 1.2, px * 0.14);
        // 停止线、斑马线
        const sx = s * (bx + 0.35);
        c.fillRect(X(sx) - px * 0.1, Z(s > 0 ? f.cz : zr0 + 0.5), px * 0.2, (rd / 2 - 0.5) * px);
        const zx = s * f.hx * 0.86;
        for (let z = zr0 + 0.7; z < zr1 - 0.9; z += 0.95) c.fillRect(X(zx) - px * 1.0, Z(z), px * 2.0, px * 0.5);
        // 箭头
        c.save();
        c.translate(X(s * (bx + 2.6)), Z(f.cz + s * D * 0.25));
        c.scale(-s, 1);
        c.beginPath();
        c.moveTo(-px * 1.1, -px * 0.1);
        c.lineTo(px * 0.3, -px * 0.1);
        c.lineTo(px * 0.3, -px * 0.36);
        c.lineTo(px * 1.1, 0);
        c.lineTo(px * 0.3, px * 0.36);
        c.lineTo(px * 0.3, px * 0.1);
        c.lineTo(-px * 1.1, px * 0.1);
        c.fill();
        c.restore();
      }
      c.fillRect(0, Z(zr0 + 0.42), PW, px * 0.1);
      c.fillRect(0, Z(zr1 - 0.5), PW, px * 0.1);
      c.fillStyle = yellow;
      c.font = `900 ${px * 0.95}px ${FONT}`;
      c.textAlign = 'center';
      c.fillText('公交专用', X(-f.hx * 0.6), Z(f.cz - D * 0.25) + px * 0.3);
      c.fillStyle = white;
      c.fillText('慢', X(f.hx * 0.62), Z(f.cz - D * 0.27) + px * 0.3);
      // 磨旧：擦掉一些漆
      c.globalCompositeOperation = 'destination-out';
      for (let i = 0; i < 5200; i++) {
        c.fillStyle = `rgba(0,0,0,${rnd(0.2, 0.8)})`;
        c.fillRect(rnd(0, PW), rnd(0, PH), rnd(1, 7), rnd(1, 3));
      }
      for (let i = 0; i < 40; i++) {
        c.strokeStyle = `rgba(0,0,0,${rnd(0.3, 0.7)})`;
        c.lineWidth = rnd(2, 9);
        const y = rnd(0, PH), x = rnd(0, PW);
        c.beginPath();
        c.moveTo(x, y);
        c.bezierCurveTo(x + 200, y + rnd(-30, 30), x + 400, y + rnd(-30, 30), x + rnd(400, 700), y + rnd(-40, 40));
        c.stroke();
      }
      c.globalCompositeOperation = 'source-over';
      // 井盖、油渍
      for (const [mx, mz] of [[-f.hx * 0.25, f.cz + D * 0.2], [f.hx * 0.55, f.cz - D * 0.05], [-f.hx * 0.75, f.cz - D * 0.3]]) {
        c.fillStyle = '#1a1c20';
        c.beginPath();
        c.arc(X(mx), Z(mz), px * 0.42, 0, TAU);
        c.fill();
        c.strokeStyle = '#4a4e56';
        c.lineWidth = 3;
        for (const r of [0.4, 0.28, 0.14]) {
          c.beginPath();
          c.arc(X(mx), Z(mz), px * r, 0, TAU);
          c.stroke();
        }
      }
      for (let i = 0; i < 8; i++) {
        const x = rnd(0, PW), y = rnd(0, PH), r = rnd(20, 70);
        const og = c.createRadialGradient(x, y, 0, x, y, r);
        og.addColorStop(0, 'rgba(5,6,10,0.5)');
        og.addColorStop(1, 'rgba(5,6,10,0)');
        c.fillStyle = og;
        c.fillRect(x - r, y - r, r * 2, r * 2);
      }
    });
    T.push(paint);
    const decal = flat(g, plane(pw, rd), std({ map: paint, transparent: true, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2 }), 0, 0.012, (zr0 + zr1) / 2);
    decal.castShadow = false;

    // 人行道：路沿石 + 地砖
    const tile = tex(256, 256, (c, w, h) => {
      c.fillStyle = '#5c5e63';
      c.fillRect(0, 0, w, h);
      for (let y = 0; y < 4; y++)
        for (let x = 0; x < 4; x++) {
          c.fillStyle = `rgba(${(x + y) % 2 ? '255,255,255' : '0,0,0'},${rnd(0.02, 0.1)})`;
          c.fillRect(x * 64 + 2, y * 64 + 2, 60, 60);
        }
      c.strokeStyle = 'rgba(0,0,0,0.45)';
      c.lineWidth = 3;
      for (let i = 0; i <= 4; i++) {
        c.beginPath();
        c.moveTo(i * 64, 0);
        c.lineTo(i * 64, h);
        c.moveTo(0, i * 64);
        c.lineTo(w, i * 64);
        c.stroke();
      }
    }, [rw / 4, 1.2]);
    T.push(tile);
    const walkM = std({ map: tile, roughness: 0.8 });
    const kerb = mat(0x9a9b9e, { rough: 0.7 });
    for (const [z, d] of [[zr0 - 0.6, 1.2], [zr1 + 2.5, 5]]) {
      const w = new THREE.Mesh(box(rw, 0.22, d), walkM);
      w.position.set(0, 0.11, z);
      w.receiveShadow = true;
      g.add(w);
    }
    add(g, box(rw, 0.24, 0.22), kerb, 0, 0.12, zr0 - 0.02).receiveShadow = true;
    add(g, box(rw, 0.24, 0.22), kerb, 0, 0.12, zr1 + 0.02).receiveShadow = true;

    // 对面一排小店：亮着的橱窗和招牌
    const shops = [
      ['便利店', '#7fe0ff', '#eaf8ff'], ['拉 面', '#ff8a3c', '#ffd9a8'], ['修 车', '#ffd84a', '#fff0b8'], ['24H 药房', '#6dffa8', '#e8fff0'],
      ['奶 茶', '#ff7ab8', '#ffe0ee'], ['五 金', '#ffb347', '#ffe9c4'], ['网 吧', '#b08aff', '#e6dcff'], ['烧 烤', '#ff5a3c', '#ffd0b8'], ['快 递', '#4ad0ff', '#d8f4ff'],
    ];
    const zb = zr0 - 1.0; // 店面的位置：画面顶上只露得出橱窗的下半截和漏出来的光
    let x = -f.hx - 11, i = 0;
    while (x < f.hx + 11) {
      const [name, neon, glass] = shops[i++ % shops.length];
      const w = rnd(3.6, 5), hgt = rnd(2.6, 4.2), dep = 5;
      const draw = (lit) => (c, W, H) => {
        c.fillStyle = lit ? '#000' : pick(['#3a3440', '#2f3a44', '#40352f', '#33383f']);
        c.fillRect(0, 0, W, H);
        // 招牌
        c.fillStyle = lit ? '#000' : '#16171c';
        c.fillRect(10, 8, W - 20, 54);
        c.fillStyle = neon;
        c.font = `900 40px ${FONT}`;
        c.textAlign = 'center';
        c.shadowColor = neon;
        c.shadowBlur = lit ? 12 : 0;
        c.fillText(name, W / 2, 50);
        c.shadowBlur = 0;
        // 橱窗和门
        const g2 = c.createLinearGradient(0, 74, 0, H);
        g2.addColorStop(0, glass);
        g2.addColorStop(1, neon);
        c.fillStyle = g2;
        c.globalAlpha = lit ? 0.85 : 1;
        c.fillRect(16, 76, W * 0.58, H - 96);
        c.fillRect(W * 0.58 + 30, 76, W - W * 0.58 - 46, H - 82);
        c.globalAlpha = 1;
        if (!lit) {
          c.fillStyle = 'rgba(30,20,20,0.55)';
          for (let k = 0; k < 5; k++) c.fillRect(24 + k * (W * 0.11), H - 60 - rnd(0, 40), W * 0.08, 60); // 货架的剪影
          c.fillStyle = '#16171c';
          c.fillRect(16, 76 + (H - 96) / 2, W * 0.58, 4);
          c.fillRect(16 + W * 0.29, 76, 4, H - 96);
        }
      };
      const face = tex(256, 192, draw(false)), lit = tex(256, 192, draw(true));
      T.push(face, lit);
      const wall = mat(0x2b2d33, { rough: 0.9 });
      const b = new THREE.Mesh(box(w, hgt, dep), [wall, wall, mat(0x1d1f24, { rough: 0.95 }), wall, std({ map: face, emissiveMap: lit, emissive: 0xffffff, emissiveIntensity: 1.5, roughness: 0.6 }), wall]);
      b.position.set(x + w / 2, hgt / 2 + 0.22, zb - dep / 2);
      b.castShadow = true;
      g.add(b);
      // 屋顶：女儿墙、空调外机、水箱
      add(g, box(w, 0.25, 0.2), wall, x + w / 2, hgt + 0.34, zb - 0.1);
      add(g, box(1.0, 0.6, 0.7), mat(0x8d949b, { rough: 0.5, metal: 0.4 }), x + rnd(0.8, w - 0.8), hgt + 0.52, zb - rnd(1, 3));
      if (i % 3 === 0) add(g, cyl(0.6, 0.6, 1.1, 14), mat(0x6f7f8f, { rough: 0.5, metal: 0.3 }), x + w * 0.6, hgt + 0.77, zb - 2.6);
      // 雨棚和竖招牌
      add(g, box(w * 0.62, 0.08, 1.0), mat(pick([0xb0392b, 0x2f6f8e, 0x3f7f4f, 0xb07a2b]), { rough: 0.8 }), x + w * 0.36, 2.0, zb + 0.45, 0.28, 0, 0);
      if (i % 2) {
        const col = new THREE.Color(neon);
        add(g, box(0.34, 1.5, 0.12), glowMat(col.r * 2.4, col.g * 2.4, col.b * 2.4), x + w - 0.3, hgt - 0.5, zb + 0.5).castShadow = false;
      }
      x += w + 0.06;
    }
    // 自动售货机：在人行道上发着冷光
    add(g, box(1.0, 1.8, 0.7), mat(0xd94a3a, { rough: 0.4 }), f.hx * 0.3, 1.12, zr0 - 0.6);
    add(g, box(0.8, 1.1, 0.05), glowMat(1.6, 2.2, 2.6), f.hx * 0.3, 1.3, zr0 - 0.23).castShadow = false;
    // 路灯、行道树、红绿灯
    const pole = mat(0x2c3037, { metal: 0.6, rough: 0.4 });
    for (let k = -3; k <= 3; k++) {
      const lx = k * 6.2 + 1.2, lz = zr0 - 0.3;
      add(g, cyl(0.07, 0.1, 4.2, 8), pole, lx, 2.3, lz);
      add(g, box(0.1, 0.08, 1.5), pole, lx, 4.36, lz + 0.7);
      add(g, box(0.34, 0.1, 0.6), glowMat(3.2, 2.3, 1.2), lx, 4.28, lz + 1.3).castShadow = false;
      const halo = glowSprite(0xffb86a, 2.6, 0.35);
      halo.position.set(lx, 4.2, lz + 1.3);
      g.add(halo);
      if (k % 2) continue; // 树少种几棵，别把招牌挡住
      const tx = lx + 3.1;
      add(g, cyl(0.1, 0.14, 1.1, 7), mat(0x4a3626), tx, 0.77, lz - 0.2);
      for (const [dy, r] of [[1.6, 0.6], [2.05, 0.45]]) add(g, new THREE.IcosahedronGeometry(r, 1), mat(0x2f5f3f, { flat: true, rough: 1 }), tx + rnd(-0.1, 0.1), dy, lz - 0.2);
    }
    for (const s of [-1, 1]) {
      const tx = s * f.hx * 0.86 + s * 1.5, tz = zr0 - 0.5;
      add(g, cyl(0.08, 0.1, 3.4, 8), pole, tx, 1.9, tz);
      add(g, box(0.36, 1.0, 0.3), mat(0x15171b), tx, 3.4, tz + 0.1);
      add(g, sph(0.11, 10, 8), glowMat(3.2, 0.4, 0.3), tx, 3.7, tz + 0.27).castShadow = false;
      add(g, sph(0.11, 10, 8), mat(0x3a3410), tx, 3.4, tz + 0.27);
      add(g, sph(0.11, 10, 8), mat(0x0f3a1c), tx, 3.1, tz + 0.27);
    }
    // 路锥
    for (const [cx, cz] of [[-f.hx - 0.9, f.cz + 1.5], [-f.hx - 1.5, f.cz + 2.4], [f.hx + 1.1, f.cz - 2.2]]) {
      add(g, cone(0.26, 0.7, 12), mat(0xff6a1f, { rough: 0.5 }), cx, 0.37, cz);
      add(g, cyl(0.19, 0.22, 0.14, 12), mat(0xf6f4ee), cx, 0.32, cz);
      add(g, box(0.6, 0.04, 0.6), mat(0xff6a1f, { rough: 0.5 }), cx, 0.02, cz);
    }
    // 霓虹照在湿地上的颜色
    for (const [color, lx] of [[0xff4aa8, -f.hx * 0.5], [0x4ad0ff, f.hx * 0.45]]) {
      const pl = new THREE.PointLight(color, 120, 14, 1.8);
      pl.position.set(lx, 1.5, zr0 + 0.6);
      g.add(pl);
    }
    const warm = new THREE.PointLight(0xffb86a, 60, 16, 1.7);
    warm.position.set(f.hx * 0.05, 3.9, zr0 + 0.8);
    g.add(warm);

    // 雨丝：很淡，斜着落
    const N = 220, rain = new Float32Array(N * 6), seeds = [];
    for (let k = 0; k < N; k++) seeds.push([rnd(-f.hx - 4, f.hx + 4), rnd(0, 9), rnd(zr0 - 2, zr1), rnd(7, 11)]);
    const rgeo = new THREE.BufferGeometry();
    rgeo.setAttribute('position', new THREE.BufferAttribute(rain, 3));
    g.add(new THREE.LineSegments(rgeo, new THREE.LineBasicMaterial({ color: 0xbfd4ff, transparent: true, opacity: 0.16, depthWrite: false })));

    return {
      group: g, tex: T, bg: new THREE.Color(0x07080d), space: false,
      update(t) {
        for (let k = 0; k < N; k++) {
          const s = seeds[k], y = 9 - ((s[1] + t * s[3]) % 9);
          rain.set([s[0] + y * 0.12, y, s[2], s[0] + (y + 0.45) * 0.12, y + 0.45, s[2]], k * 6);
        }
        rgeo.attributes.position.needsUpdate = true;
      },
    };
  },

  // ───────── 山河：傍晚的一片海湾 ─────────
  land(f) {
    const g = new THREE.Group(), T = [];
    const D = f.z1 - f.z0;
    const zs = f.z0 - 1.5; // 海岸线
    // 海：近岸浅绿，往外变深；法线贴图让它反光起伏
    const mott = fbm(256, 4, 4);
    const seaCol = pixelTex(256, (u, v, i) => {
      const k = Math.min(1, Math.max(0, (v - 0.24) / 0.2)), n = (mott[i] - 0.5) * 22; // v 小的一头是岸
      const mix = (a, b) => a + (b - a) * k + n;
      return [mix(48, 10), mix(168, 66), mix(165, 128)];
    });
    const waves = fbm(256, 6, 4);
    const seaN = normalTex(256, waves, 5, [16, 12]);
    T.push(seaCol, seaN);
    flat(g, plane(150, 60), std({ map: seaCol, normalMap: seaN, normalScale: new THREE.Vector2(0.6, 0.6), roughness: 0.28, metalness: 0.1, envMapIntensity: 0.55 }), 0, 0, zs + 15);
    // 水面上的白色波纹，反着飘
    const foamT = tex(512, 512, (c, w, h) => {
      c.strokeStyle = 'rgba(255,255,255,0.9)';
      c.lineCap = 'round';
      for (let i = 0; i < 46; i++) {
        const x = rnd(0, w), y = rnd(0, h), l = rnd(18, 60);
        c.lineWidth = rnd(1.5, 3.5);
        c.beginPath();
        c.moveTo(x, y);
        c.quadraticCurveTo(x + l / 2, y - rnd(3, 9), x + l, y);
        c.stroke();
      }
    }, [9, 7]);
    T.push(foamT);
    const foam = flat(g, plane(150, 110), std({ map: foamT, transparent: true, opacity: 0.3, roughness: 0.6, depthWrite: false }), 0, 0.01, zs + 40);
    foam.receiveShadow = false;

    // 岸：沙滩、草坡、石崖，低面数
    const sand = mat(0xe8d39a, { flat: true, rough: 1 }), grass = mat(0x6a9a52, { flat: true, rough: 1 });
    const grass2 = mat(0x577f48, { flat: true, rough: 1 }), cliff = mat(0x8d8478, { flat: true, rough: 1 });
    const lump = (m, x, y, z, sx, sy, sz, det = 1) => {
      const me = add(g, new THREE.IcosahedronGeometry(1, det), m, x, y, z, 0, rnd(0, 6), 0);
      me.scale.set(sx, sy, sz);
      me.receiveShadow = true;
      return me;
    };
    const hills = [];
    for (let x = -f.hx - 14; x < f.hx + 14; x += rnd(3.4, 5.2)) {
      const z = zs - rnd(1.7, 2.4), r = rnd(3.2, 5);
      lump(sand, x, -0.15, z + 0.9, r * 1.15, 0.45, 2.0);
      lump(Math.random() < 0.5 ? grass : grass2, x, 0, z - 0.6, r, rnd(0.9, 1.6), 2.2);
      hills.push([x, z - 0.6, r]);
      if (Math.random() < 0.45) lump(cliff, x + rnd(-2, 2), 0, z - 3.5, rnd(2, 3.4), rnd(2.4, 4), 2.6);
    }
    // 岸边一圈白浪
    const surfT = tex(512, 64, (c, w, h) => {
      for (let i = 0; i < 70; i++) {
        c.fillStyle = `rgba(255,255,255,${rnd(0.3, 0.9)})`;
        c.beginPath();
        c.ellipse(rnd(0, w), h * 0.45 + rnd(-8, 8), rnd(14, 40), rnd(4, 10), 0, 0, TAU);
        c.fill();
      }
    }, [8, 1]);
    T.push(surfT);
    const surf = flat(g, plane(150, 1.3), std({ map: surfT, transparent: true, opacity: 0.8, depthWrite: false, roughness: 0.7 }), 0, 0.03, zs - 0.75);
    surf.receiveShadow = false;
    // 松树：一次画一大片
    const pineG = cone(0.36, 1.2, 6), pineM = mat(0x2f6a45, { flat: true, rough: 1 });
    const pines = new THREE.InstancedMesh(pineG, pineM, 150);
    const dm = new THREE.Object3D();
    let n = 0;
    for (const [hx, hz, r] of hills) {
      for (let k = 0; k < 9 && n < 150; k++) {
        const a = rnd(0, TAU), d = rnd(0, r * 0.75);
        dm.position.set(hx + Math.cos(a) * d, rnd(1.0, 1.5), hz - Math.abs(Math.sin(a)) * d * 0.3);
        dm.scale.setScalar(rnd(0.7, 1.3));
        dm.updateMatrix();
        pines.setMatrixAt(n++, dm.matrix);
      }
    }
    pines.count = n;
    pines.castShadow = true;
    g.add(pines);
    // 小渔村
    for (let k = 0; k < 7; k++) {
      const hx = -f.hx * 0.6 + k * 1.15 + rnd(-0.2, 0.2), hz = zs - 1.3 - (k % 2) * 0.7;
      add(g, box(0.8, 0.6, 0.7), mat(pick([0xf4ead8, 0xe9d9c0, 0xdfe6ea]), { rough: 0.9 }), hx, 0.95, hz);
      add(g, cone(0.68, 0.45, 4), mat(pick([0xc8553a, 0xb0463a, 0x4a6f8e]), { flat: true, rough: 0.8 }), hx, 1.47, hz, 0, Math.PI / 4, 0);
    }
    // 栈桥和小船
    const wood = mat(0x8a6a48, { rough: 0.9 });
    const px = -f.hx * 0.22;
    add(g, box(0.6, 0.1, 2.6), wood, px, 0.22, zs + 0.2);
    for (const dz of [-0.6, 0.4, 1.3]) for (const dx of [-0.26, 0.26]) add(g, cyl(0.05, 0.05, 0.5, 6), wood, px + dx, 0.05, zs + dz);
    const boats = [];
    const boat = (x, z, hull, sail) => {
      const b = new THREE.Group();
      const h = add(b, sph(0.5, 14, 8), mat(hull, { rough: 0.6 }), 0, 0.02, 0);
      h.scale.set(1.5, 0.45, 0.6);
      add(b, cyl(0.025, 0.025, 1.3, 6), wood, 0.05, 0.7, 0);
      const s = add(b, cone(0.42, 1.0, 3), mat(sail, { rough: 0.8, side: THREE.DoubleSide }), -0.1, 0.8, 0, 0, 0.5, 0);
      s.scale.z = 0.12;
      b.position.set(x, 0, z);
      b.rotation.y = rnd(0, 6);
      g.add(b);
      boats.push(b);
    };
    boat(px + 1.3, zs + 0.9, 0xe2452d, 0xffffff);
    boat(-f.hx - 1.6, f.cz - 2.2, 0x2f6f8e, 0xfff0c9);
    boat(f.hx + 1.5, f.cz - 0.6, 0xf2c12e, 0xffffff);
    boat(f.hx * 0.55, zs + 0.5, 0xf6f4ee, 0xff9f6a);
    // 灯塔：在右边的岬角上，光柱慢慢扫
    const lhx = f.hx * 0.7, lhz = zs - 0.9;
    lump(cliff, lhx, 0, lhz, 2.0, 1.1, 1.7);
    for (let k = 0; k < 4; k++) add(g, cyl(0.3 - k * 0.035, 0.34 - k * 0.035, 0.6, 14), mat(k % 2 ? 0xd9452f : 0xf6f4ee, { rough: 0.6 }), lhx, 1.3 + k * 0.6, lhz);
    add(g, cyl(0.26, 0.26, 0.34, 12), glowMat(3, 2.6, 1.6), lhx, 3.55, lhz).castShadow = false;
    add(g, cone(0.34, 0.36, 12), mat(0x9a2f25, { rough: 0.6 }), lhx, 3.9, lhz);
    const beam = new THREE.Group();
    for (const s of [1, -1]) {
      const b = new THREE.Mesh(new THREE.ConeGeometry(1.1, 9, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff0c0, transparent: true, opacity: 0.1, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
      b.rotation.z = s * Math.PI / 2;
      b.position.x = -s * 4.5;
      beam.add(b);
    }
    beam.position.set(lhx, 3.55, lhz);
    g.add(beam);
    // 远处的几朵云
    const clouds = [];
    for (let k = 0; k < 6; k++) {
      const c = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTex(), color: 0xfff4e6, opacity: 0.5, transparent: true, depthWrite: false }));
      c.scale.set(rnd(5, 9), rnd(2, 3), 1);
      c.position.set(rnd(-f.hx - 8, f.hx + 8), rnd(3.5, 5), zs - rnd(3, 7));
      g.add(c);
      clouds.push(c);
    }
    // 每样东西脚下的一圈白沫
    const ringG = new THREE.RingGeometry(0.72, 1.0, 40);
    const wakes = [];
    for (let k = 0; k < 14; k++) {
      const w = flat(g, ringG, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, depthWrite: false }), 0, 0.02, 0);
      w.receiveShadow = false;
      w.visible = false;
      wakes.push(w);
    }

    return {
      group: g, tex: T, bg: new THREE.Color(0x2f86b0), space: false,
      update(t, objs) {
        seaN.offset.set(t * 0.014, t * 0.008);
        foamT.offset.set(-t * 0.01, Math.sin(t * 0.3) * 0.02);
        surfT.offset.x = t * 0.02;
        surf.position.z = zs - 0.75 + Math.sin(t * 0.9) * 0.14;
        surf.material.opacity = 0.6 + Math.sin(t * 0.9) * 0.2;
        beam.rotation.y = t * 0.5;
        boats.forEach((b, k) => {
          b.position.y = Math.sin(t * 1.5 + k) * 0.04;
          b.rotation.z = Math.sin(t * 1.2 + k * 2) * 0.1;
        });
        clouds.forEach((c, k) => {
          c.position.x += 0.004 * (1 + (k % 3));
          if (c.position.x > f.hx + 12) c.position.x = -f.hx - 12;
        });
        let k = 0;
        for (const o of objs ?? []) {
          if (k >= wakes.length) break;
          if (o.state === 'dead' || o.state === 'cut' || o.y > 0.5) continue;
          const w = wakes[k++], s = o.group.scale.x * (0.98 + 0.08 * Math.sin(t * 2.4 + o.phase));
          w.visible = true;
          w.position.set(o.x, 0.02, o.z);
          w.scale.set(s, s, 1);
          w.material.opacity = 0.42 + 0.12 * Math.sin(t * 2.4 + o.phase);
        }
        for (; k < wakes.length; k++) wakes[k].visible = false;
      },
    };
  },

  // ───────── 星球：一个行星系 ─────────
  planet(f) {
    const g = new THREE.Group(), T = [];
    const far = starLayer(g, 2400, 80, -60, -30, 0.3, [0xffffff, 0xcfe0ff, 0xfff0c9]);
    const near = starLayer(g, 500, 60, -26, -10, 0.34, [0xffffff, 0x9fc4ff, 0xffd9a8]);
    // 远处的星云，给底色一点冷暖变化
    const nebA = cloudTex(256, 90, 120, 255), nebB = cloudTex(256, 255, 120, 90);
    T.push(nebA, nebB);
    const haze = [];
    for (const [t, x, z, s, o] of [[nebA, -f.hx * 0.9, f.cz - 4, 46, 0.5], [nebB, f.hx * 1.0, f.cz + 5, 40, 0.3], [nebA, f.hx * 0.3, f.cz - 9, 36, 0.3]]) {
      const m = flat(g, plane(s, s), new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: o, depthWrite: false, blending: THREE.AdditiveBlending }), x, -28, z, rnd(0, 6));
      m.receiveShadow = false;
      haze.push(m);
    }
    // 中间的恒星：一颗核 + 两层反着转的日冕 + 一大团晕
    const cy = 0.9;
    const core = new THREE.Mesh(sph(0.62, 28, 18), glowMat(2.2, 1.7, 1.0));
    core.position.set(0, cy, f.cz);
    g.add(core);
    const rays = tex(256, 256, (c, w, h) => {
      c.translate(w / 2, h / 2);
      for (let i = 0; i < 36; i++) {
        const a = (i / 36) * TAU + rnd(-0.05, 0.05), l = rnd(60, 126), wd = rnd(0.02, 0.06);
        const gr = c.createLinearGradient(0, 0, Math.cos(a) * l, Math.sin(a) * l);
        gr.addColorStop(0, 'rgba(255,240,200,0.9)');
        gr.addColorStop(1, 'rgba(255,200,120,0)');
        c.fillStyle = gr;
        c.beginPath();
        c.moveTo(0, 0);
        c.lineTo(Math.cos(a - wd) * l, Math.sin(a - wd) * l);
        c.lineTo(Math.cos(a + wd) * l, Math.sin(a + wd) * l);
        c.fill();
      }
    });
    T.push(rays);
    const corona = [1, -1].map((s) => {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: rays, color: 0xffc070, opacity: 0.55, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
      sp.scale.setScalar(s > 0 ? 4.4 : 3.2);
      sp.position.copy(core.position);
      g.add(sp);
      return sp;
    });
    const halo = glowSprite(0xffb85a, 5.6, 0.6);
    halo.position.copy(core.position);
    g.add(halo);
    // 轨道：亮线 + 每条上面一个顺着跑的光点
    const ratio = (f.z1 - f.z0) / 2 / f.hx, inner = 2.3 * f.unit;
    const runners = [];
    for (let i = 0; i < 6; i++) {
      const a = inner + (f.hx * 0.97 - inner) * (i / 5);
      const pts = new THREE.EllipseCurve(0, 0, a, a * ratio, 0, TAU).getPoints(160).map((p) => new V3(p.x, cy, p.y + f.cz));
      g.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: i % 2 ? 0x4f6fc0 : 0x6f8fe0, transparent: true, opacity: 0.5 })));
      const dotS = glowSprite(0x9fc4ff, 0.5, 0.9);
      g.add(dotS);
      runners.push({ s: dotS, a, w: 0.5 / Math.sqrt(a / inner), th: rnd(0, TAU) });
    }
    // 外圈一条小行星带
    const N = 320, rockG = new THREE.IcosahedronGeometry(1, 0);
    const belt = new THREE.InstancedMesh(rockG, mat(0x4f4a52, { flat: true, rough: 1 }), N);
    const dm = new THREE.Object3D();
    for (let i = 0; i < N; i++) {
      const a = rnd(0, TAU), r = f.hx * rnd(1.22, 1.6);
      dm.position.set(Math.cos(a) * r, cy + rnd(-0.4, 0.4), Math.sin(a) * r * ratio);
      dm.rotation.set(rnd(0, 6), rnd(0, 6), rnd(0, 6));
      dm.scale.setScalar(rnd(0.03, 0.1));
      dm.updateMatrix();
      belt.setMatrixAt(i, dm.matrix);
    }
    belt.position.z = f.cz;
    g.add(belt);

    return {
      group: g, tex: T, bg: gradient(['#0d1a44', '#070b22', '#03040c']), space: true, center: core.position.clone(),
      update(t) {
        far.rotation.y = t * 0.003;
        near.rotation.y = -t * 0.008;
        corona[0].material.rotation = t * 0.07;
        corona[1].material.rotation = -t * 0.11;
        corona[0].scale.setScalar(4.4 + Math.sin(t * 1.7) * 0.25);
        halo.scale.setScalar(5.6 + Math.sin(t * 1.3) * 0.3);
        belt.rotation.y = t * 0.02;
        haze.forEach((h, i) => (h.rotation.z += 0.0004 * (i % 2 ? 1 : -1)));
        for (const r of runners) {
          r.th += r.w * 0.016;
          r.s.position.set(Math.cos(r.th) * r.a, cy, f.cz + Math.sin(r.th) * r.a * ratio);
        }
      },
    };
  },

  // ───────── 星际：星云深处 ─────────
  star(f) {
    const g = new THREE.Group(), T = [];
    const far = starLayer(g, 3200, 90, -70, -34, 0.28, [0xffffff, 0xcfe0ff, 0xffd9c9, 0xd9c9ff]);
    const mid = starLayer(g, 700, 70, -30, -12, 0.36, [0xffffff, 0xbfd8ff, 0xffe0b0]);
    const near = starLayer(g, 90, 40, -8, -3, 0.5, [0xffffff, 0xa8d0ff, 0xffc9a0]);
    // 几层星云：噪声贴图，颜色不同，叠在一起慢慢转
    const layers = [];
    const cols = [[120, 70, 255], [255, 80, 160], [50, 140, 255], [60, 220, 190], [255, 150, 70], [170, 80, 255], [255, 90, 110]];
    cols.forEach((c, i) => {
      const t = cloudTex(256, c[0], c[1], c[2], 1.3 + (i % 3) * 0.3);
      T.push(t);
      const s = rnd(42, 70);
      const m = flat(g, plane(s, s), new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0.42, depthWrite: false, blending: THREE.AdditiveBlending }), rnd(-f.hx * 1.2, f.hx * 1.2), -22 - i * 3.5, f.cz + rnd(-9, 6), rnd(0, 6));
      m.receiveShadow = false;
      layers.push(m);
    });
    // 暗尘带：挡住一部分星云，才有层次
    const dustT = cloudTex(256, 6, 4, 14, 1.1);
    T.push(dustT);
    for (let i = 0; i < 3; i++) {
      const m = flat(g, plane(60, 60), new THREE.MeshBasicMaterial({ map: dustT, transparent: true, opacity: 0.7, depthWrite: false }), rnd(-10, 10), -17 - i * 2, f.cz + rnd(-6, 6), rnd(0, 6));
      m.receiveShadow = false;
      layers.push(m);
    }
    // 远处的几个星系
    const galT = tex(256, 256, (c, w, h) => {
      c.translate(w / 2, h / 2);
      const core = c.createRadialGradient(0, 0, 0, 0, 0, 40);
      core.addColorStop(0, 'rgba(255,244,220,1)');
      core.addColorStop(1, 'rgba(255,220,180,0)');
      c.fillStyle = core;
      c.fillRect(-60, -60, 120, 120);
      for (let arm = 0; arm < 2; arm++)
        for (let i = 0; i < 700; i++) {
          const k = i / 700, a = k * 5.4 + arm * Math.PI + rnd(-0.25, 0.25), r = 10 + k * 110 + rnd(-7, 7);
          c.fillStyle = `rgba(${200 + rnd(0, 55)},${200 + rnd(0, 40)},255,${(1 - k) * 0.5})`;
          c.fillRect(Math.cos(a) * r, Math.sin(a) * r, 2, 2);
        }
    });
    T.push(galT);
    const gals = [];
    for (const [x, z, s] of [[-f.hx * 1.05, f.cz - 4.5, 7], [f.hx * 0.95, f.cz + 3.5, 5], [f.hx * 0.2, f.cz - 7.5, 4]]) {
      const m = flat(g, plane(s, s), new THREE.MeshBasicMaterial({ map: galT, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending }), x, -9, z, rnd(0, 6));
      m.receiveShadow = false;
      m.rotation.x = -Math.PI / 2 + rnd(-0.5, 0.5);
      gals.push(m);
    }
    // 几颗特别亮的星，带十字星芒
    const flareT = tex(128, 128, (c) => {
      c.translate(64, 64);
      const core = c.createRadialGradient(0, 0, 0, 0, 0, 30);
      core.addColorStop(0, 'rgba(255,255,255,1)');
      core.addColorStop(0.25, 'rgba(255,255,255,0.35)');
      core.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = core;
      c.fillRect(-64, -64, 128, 128);
      const arm = c.createRadialGradient(0, 0, 0, 0, 0, 64);
      arm.addColorStop(0, 'rgba(255,255,255,0.9)');
      arm.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = arm;
      for (const [sx, sy] of [[1, 0.03], [0.03, 1]]) {
        c.save();
        c.scale(sx, sy);
        c.fillRect(-64, -64, 128, 128);
        c.restore();
      }
    });
    T.push(flareT);
    const flares = [];
    for (let i = 0; i < 9; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: flareT, color: pick([0xffffff, 0xbfd8ff, 0xffd9a8]), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
      s.position.set(rnd(-f.hx * 1.3, f.hx * 1.3), rnd(-12, -5), f.cz + rnd(-9, 6));
      s.scale.setScalar(rnd(1.0, 2.0));
      g.add(s);
      flares.push(s);
    }
    return {
      group: g, tex: T, bg: gradient(['#1c0c34', '#0c0620', '#030208']), space: true,
      update(t) {
        far.rotation.y = t * 0.003;
        mid.rotation.y = -t * 0.006;
        near.rotation.y = t * 0.012;
        layers.forEach((m, i) => {
          m.rotation.z += 0.0005 * (i % 2 ? 1 : -1);
          if (i < cols.length) m.material.opacity = 0.38 + Math.sin(t * 0.25 + i * 1.7) * 0.1;
        });
        gals.forEach((m, i) => (m.rotation.z += 0.0015 * (i % 2 ? 1 : -1)));
        flares.forEach((s, i) => (s.material.opacity = 0.65 + Math.sin(t * (1.2 + i * 0.37) + i) * 0.3));
      },
    };
  },
};

/** f：场地范围 { hx, z0, z1, cz, unit }。 */
export function buildEnv(id, f) {
  return ENV[id](f);
}

export function disposeEnv(env) {
  env.group.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    for (const m of Array.isArray(o.material) ? o.material : o.material ? [o.material] : []) if (m.userData.own) m.dispose();
  });
  for (const t of env.tex ?? []) t.dispose();
}
