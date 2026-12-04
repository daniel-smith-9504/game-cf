import * as THREE from './vendor/three.module.min.js';

const TAU = Math.PI * 2;
const point = (x, y, z) => new THREE.Vector3(x, y, z);
const mix = (a, b, t) => a + (b - a) * t;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const tint = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), clamp(t));
const tone = (color, light) => new THREE.Color(color).multiplyScalar(light);

function smooth(a, b, x) {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
}

function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let n = Math.imul(seed ^ (seed >>> 15), seed | 1);
    n ^= n + Math.imul(n ^ (n >>> 7), n | 61);
    return ((n ^ (n >>> 14)) >>> 0) / 4294967296;
  };
}

function lattice(x, z, seed) {
  let n = Math.imul(x, 0x1f1f1f1f) ^ Math.imul(z, 0x6c8e9cf5) ^ seed;
  n = Math.imul(n ^ (n >>> 16), 0x45d9f3b);
  n = Math.imul(n ^ (n >>> 16), 0x45d9f3b);
  return ((n ^ (n >>> 16)) >>> 0) / 2147483648 - 1;
}

function noise(x, z, seed) {
  const i = Math.floor(x), j = Math.floor(z);
  const u = smooth(0, 1, x - i), v = smooth(0, 1, z - j);
  return mix(mix(lattice(i, j, seed), lattice(i + 1, j, seed), u),
    mix(lattice(i, j + 1, seed), lattice(i + 1, j + 1, seed), u), v);
}

function fbm(x, z, seed) {
  return noise(x, z, seed) * 0.58 + noise(x * 2.1 - 4, z * 2.1 + 7, seed) * 0.28
    + noise(x * 4.3 + 8, z * 4.3 - 2, seed) * 0.14;
}

// 海拔决定植被，陡壁露出基岩。
function heightColor(height, slope, stops, bedrock) {
  let i = 1;
  while (i < stops.length - 1 && height > stops[i][0]) i++;
  const [a, low] = stops[i - 1], [b, high] = stops[i];
  const color = tint(low, high, smooth(a, b, height));
  return color.lerp(bedrock, 0.66 * smooth(0.30, 0.65, slope));
}

function canvasTexture(width, height, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  paint(canvas.getContext('2d'), width, height);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

// 同一材质的碎石、树冠等合在一起，切开时也只需克隆一次材质。
class Facets {
  constructor() {
    this.positions = [];
    this.colors = [];
    this.ink = new THREE.Color();
  }

  tri(a, b, c, ca, cb = ca, cc = ca) {
    this.positions.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
    for (const color of [ca, cb, cc]) this.ink.set(color).toArray(this.colors, this.colors.length);
  }

  quad(a, b, c, d, color) {
    this.tri(a, b, c, color);
    this.tri(a, c, d, color);
  }

  up(a, b, c, color) {
    if ((b.z - a.z) * (c.x - a.x) > (b.x - a.x) * (c.z - a.z)) this.tri(a, b, c, color);
    else this.tri(a, c, b, color);
  }

  mesh(group, name, roughness = 0.86, map = null) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(this.positions, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(this.colors, 3));
    if (map) {
      const uv = [];
      for (let i = 0; i < this.positions.length; i += 3) {
        uv.push(0.5 + this.positions[i] / 3.2, 0.5 - this.positions[i + 2] / 2);
      }
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    }
    geo.computeVertexNormals();
    const material = new THREE.MeshStandardMaterial({ side: THREE.FrontSide, vertexColors: true, flatShading: true, roughness, map });
    const mesh = new THREE.Mesh(geo, material);
    mesh.name = name;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  }
}

const loop = (n, fn) => Array.from({ length: n }, (_, i) => fn(i * TAU / n, i));

function mean(ring) {
  const p = point(0, 0, 0);
  for (const v of ring) p.add(v);
  return p.multiplyScalar(1 / ring.length);
}

function cap(faces, ring, center, color, up) {
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length];
    if (up) faces.tri(center, b, a, color);
    else faces.tri(center, a, b, color);
  }
}

function belt(faces, low, high, colorAt) {
  for (let i = 0; i < low.length; i++) {
    const j = (i + 1) % low.length;
    faces.quad(low[i], high[i], high[j], low[j], colorAt(i));
  }
}

function loft(faces, rings, wall, lid, floor, crown = mean(rings[rings.length - 1])) {
  cap(faces, rings[0], mean(rings[0]), floor, false);
  for (let k = 1; k < rings.length; k++) belt(faces, rings[k - 1], rings[k], i => wall(k - 1, i));
  cap(faces, rings[rings.length - 1], crown, lid, true);
}

function perimeter(grid) {
  const back = grid[0], front = grid[grid.length - 1], last = back.length - 1;
  return [...back, ...grid.slice(1, -1).map(row => row[last]), ...front.slice().reverse(),
    ...grid.slice(1, -1).reverse().map(row => row[0])];
}

// 用真实三角面取高度，让冰缝、栈桥和树根贴在同一片地表上。
function groundSampler(faces) {
  const data = faces.positions, tris = [];
  for (let i = 0; i < data.length; i += 9) {
    const x = data[i], y = data[i + 1], z = data[i + 2];
    const bx = data[i + 3] - x, bz = data[i + 5] - z, cx = data[i + 6] - x, cz = data[i + 8] - z;
    const det = bx * cz - cx * bz;
    if (det >= -1e-10) continue;
    tris.push({ x, y, z, bx, bz, cx, cz, det, by: data[i + 4] - y, cy: data[i + 7] - y,
      left: x + Math.min(0, bx, cx), right: x + Math.max(0, bx, cx),
      far: z + Math.min(0, bz, cz), near: z + Math.max(0, bz, cz) });
  }
  return (x, z) => {
    for (const t of tris) {
      if (x < t.left || x > t.right || z < t.far || z > t.near) continue;
      const dx = x - t.x, dz = z - t.z;
      const u = (dx * t.cz - dz * t.cx) / t.det, v = (t.bx * dz - t.bz * dx) / t.det;
      if (u >= -1e-7 && v >= -1e-7 && u + v <= 1.0000001) return t.y + u * t.by + v * t.cy;
    }
    return null;
  };
}

// 高度场连着侵蚀断崖和平底，俯视与切面共用同一个轮廓。
function heightfield(faces, cols, rows, at, paint, skirt) {
  const grid = [];
  const ab = point(0, 0, 0), ac = point(0, 0, 0);
  function face(a, b, c, row) {
    const normal = ab.subVectors(b, a).cross(ac.subVectors(c, a)).normalize();
    faces.tri(a, b, c, paint(a, normal, row), paint(b, normal, row), paint(c, normal, row));
  }
  for (let j = 0; j <= rows; j++) {
    const row = [];
    for (let i = 0; i <= cols; i++) row.push(at(i, j));
    grid.push(row);
  }
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const a = grid[j][i], b = grid[j][i + 1], c = grid[j + 1][i + 1], d = grid[j + 1][i];
      if (a.distanceToSquared(c) < b.distanceToSquared(d)) {
        face(a, d, c, j);
        face(a, c, b, j);
      } else {
        face(a, d, b, j);
        face(b, d, c, j);
      }
    }
  }
  const rim = perimeter(grid);
  const foot = rim.map(p => point(p.x * 0.965, 0, p.z * 0.965));
  const ledge = rim.map(p => point(p.x, p.y * 0.55, p.z));
  belt(faces, foot, ledge, () => skirt[0]);
  belt(faces, ledge, rim, () => skirt[1]);
  cap(faces, foot, mean(foot), skirt[0], false);
}

// 同方向的顶点取同一份位移，石块转到底面也没有裂口。
const icoTemplates = new Map();
function boulder(faces, x, y, z, rx, h, rz, seed, dark, light, detail = 0) {
  if (!icoTemplates.has(detail)) {
    const geo = new THREE.IcosahedronGeometry(1, detail);
    icoTemplates.set(detail, geo.getAttribute('position').array);
    geo.dispose();
  }
  const source = icoTemplates.get(detail), points = [];
  const angle = seed * 2.39996, co = Math.cos(angle), si = Math.sin(angle);
  let low = Infinity, high = -Infinity;
  for (let i = 0; i < source.length; i += 3) {
    const u = source[i], v = source[i + 1], w = source[i + 2];
    const k = 1 + 0.22 * fbm(2.5 * u + v, 2.5 * w - v, seed);
    const p = point(x + (co * u - si * w) * k * rx, v * k, z + (si * u + co * w) * k * rz);
    low = Math.min(low, p.y);
    high = Math.max(high, p.y);
    points.push(p);
  }
  for (const p of points) p.y = y + h * (p.y - low) / (high - low);
  for (let i = 0; i < points.length; i += 3) {
    const [a, b, c] = points.slice(i, i + 3);
    const t = ((a.y + b.y + c.y) / 3 - y) / h;
    faces.tri(a, b, c, tint(dark, light, t * t + 0.08 * noise(a.x * 9, a.z * 9, seed)));
  }
}

function rect(x, y, z, w, d) {
  return [point(x - w / 2, y, z - d / 2), point(x + w / 2, y, z - d / 2),
    point(x + w / 2, y, z + d / 2), point(x - w / 2, y, z + d / 2)];
}

function block(faces, x, y, z, w, h, d, color) {
  loft(faces, [rect(x, y, z, w, d), rect(x, y + h, z, w, d)], () => color, color, color);
}

function spar(faces, a, b, r0, r1, color, sides = 6) {
  const axis = b.clone().sub(a).normalize();
  const u = axis.clone().cross(Math.abs(axis.z) < 0.85 ? point(0, 0, 1) : point(1, 0, 0)).normalize();
  const v = u.clone().cross(axis);
  const end = (p, r) => loop(sides, t => p.clone().addScaledVector(u, r * Math.cos(t)).addScaledVector(v, r * Math.sin(t)));
  loft(faces, [end(a, r0), end(b, r1)], () => color, color, color);
}

function gable(faces, x, y, z, w, d, rise, roof, end) {
  const [p, q, r, s] = rect(x, y, z, w, d);
  const a = point(x - w / 2, y + rise, z), b = point(x + w / 2, y + rise, z);
  faces.quad(p, a, b, q, roof);
  faces.quad(r, b, a, s, roof);
  faces.tri(q, b, r, end);
  faces.tri(s, a, p, end);
  faces.quad(p, q, r, s, end);
}

// 三角面里一道尖细的冰纹，边沿仍然严丝合缝。
function iceVein(faces, a, b, c, ice, water) {
  const inside = (u, v) => a.clone().multiplyScalar(1 - u - v).addScaledVector(b, u).addScaledVector(c, v);
  const p = inside(0.09, 0.07), q = inside(0.53, 0.33), r = inside(0.40, 0.47);
  faces.quad(a, b, q, p, ice);
  faces.quad(b, c, r, q, ice);
  faces.quad(c, a, p, r, ice);
  faces.tri(p, q, r, water);
}

function rockStack(faces, x, y, z, rx, h, rz, lean, grassy, strike, rand) {
  const phase = strike + (rand() - 0.5) * 0.62, co = Math.cos(phase), si = Math.sin(phase);
  const plan = [[-0.95, -0.39], [-0.60, -0.81], [0.15, -0.94], [0.64, -0.69], [0.91, -0.51], [0.84, -0.08],
    [1, 0.31], [0.55, 0.69], [0.17, 0.89], [0.04, 0.84], [-0.03, 0.54], [-0.20, 0.82], [-0.70, 0.73], [-0.97, 0.34]];
  const corners = plan.map(([u, v]) => {
    const scale = 0.91 + rand() * 0.16;
    return [(co * u - si * v) * scale, (si * u + co * v) * scale, rand() - 0.5];
  });
  // 海蚀槽横切斜层理，柱面的大裂口一直通到草甸。
  const beds = [[0, 1.04], [0.18, 1.00], [0.29, 0.91], [0.32, 0.96], [0.37, 0.95],
    [0.55, 0.87], [0.59, 0.82], [0.62, 0.88], [0.77, 0.83], [0.84, 0.71], [0.95, 0.63], [0.99, 0.57]];
  const colors = [0x594f52, 0x94796a, 0x69575a, 0xcdb18d, 0xa48974, 0x806b66,
    0xc1a385, 0x927d72, 0xa28978, 0x88776b, grassy ? 0x7a8153 : 0xb69f89];
  const rings = beds.map(([t, r]) => corners.map(([u, v, j]) => {
    const lip = 1 + 0.075 * Math.sin(t * 8 + v * 4) + j * t * 0.16;
    const dip = 0.077 * u - 0.043 * v + 0.025 * Math.sin(4 * u + v);
    return point(x + rx * u * r * lip + lean * t * t + v * t * 0.028,
      y + h * (t + dip * Math.min(1, t * 6) + (j * 0.16 + u * (grassy ? 0.06 : 0.16)) * t ** 4),
      z + rz * v * r * lip + 0.046 * t * u);
  }));
  const top = rings[rings.length - 1];
  cap(faces, rings[0], mean(rings[0]), colors[0], false);
  for (let k = 1; k < rings.length; k++) {
    belt(faces, rings[k - 1], rings[k], i => tone(colors[k - 1], (i === 9 || i === 10 ? 0.73 : 0.98) + 0.21 * corners[i][2]));
  }
  const crown = point(x + lean + (grassy ? -0.028 : rx * 0.20), y + h * (grassy ? 1.02 : 1.20), z - 0.025);
  const turf = top.map((p, i) => p.clone().lerp(crown, grassy ? 0.12 + 0.24 * (0.5 + corners[i][2]) : 0.31)
    .add(point(0, grassy ? 0.010 : 0.021, 0)));
  belt(faces, top, turf, i => i === 9 || i === 10 ? 0x92816b : grassy ? 0x839159 : 0xb59d87);
  for (let i = 0; i < top.length; i++) {
    const color = tint(grassy ? 0x688951 : 0x998779, grassy ? 0x9caf64 : 0xc3b29d, 0.5 + corners[i][2]);
    faces.tri(crown, turf[(i + 1) % turf.length], turf[i], color);
  }
  return crown;
}

function spruce(faces, x, y, z, h, rand) {
  const phase = rand() * TAU, r = h * (0.21 + rand() * 0.08);
  const rings = [[0, 0.24], [0.16, 1], [0.49, 0.46], [0.43, 0.74], [0.72, 0.32]];
  const tiers = rings.map(([v, w]) => loop(5, a => point(x + Math.cos(a + phase) * r * w,
    y + h * v, z + Math.sin(a + phase) * r * w)));
  const greens = [0x394a39, 0x225245, 0x223d37, 0x386b50];
  loft(faces, tiers, k => greens[k], 0x4a785d, greens[0], point(x + h * 0.035, y + h, z));
}

function glacier(z) {
  const t = clamp((z + 0.045) / 0.855);
  const x = -0.18 + 0.31 * smooth(-0.02, 0.32, z) - 0.15 * smooth(0.27, 0.58, z) + 0.23 * smooth(0.54, 0.82, z);
  const nose = Math.sqrt(1 - smooth(0.84, 1, t) ** 2);
  const width = 0.016 + (0.060 + 0.079 * Math.sin(Math.PI * t)) * nose;
  return { x, width, t };
}

function iceTongue(faces, ground) {
  // 冰瀑的横裂隙随弯道弓起，末端在林线以下收成圆钝的蓝鼻尖。
  const along = [-0.025, 0.020, 0.066, 0.11, 0.15, 0.19, 0.215, 0.232, 0.26, 0.30, 0.34, 0.365,
    0.382, 0.41, 0.45, 0.48, 0.505, 0.522, 0.55, 0.585, 0.62, 0.646, 0.662, 0.69, 0.724, 0.751, 0.773, 0.793];
  const across = [-1, -0.68, -0.24, 0.27, 0.69, 1], cuts = new Set([0.215, 0.365, 0.505, 0.646]);
  const top = along.map(z => across.map(u => {
    const arch = 1 - u * u, pz = z + arch * 0.024 + u * 0.006 * Math.sin(z * 14);
    const g = glacier(pz), x = g.x + u * g.width * 0.91;
    const relief = (0.026 - (cuts.has(z) ? 0.021 : 0)) * arch;
    return point(x, ground(x, pz) + 0.010 + relief, pz);
  }));
  const base = top.map(row => row.map(p => point(p.x, p.y - 0.075, p.z)));
  function firn(u, z) {
    const wind = 0.44 + 0.20 * Math.cos(z * 24 - u * 1.6 + u * u) + 0.23 * fbm(u * 1.6, z * 8, 831);
    return tint(0x82c6d5, 0xd4e9e8, wind + 0.16 * (1 - z));
  }
  for (let j = 0; j < along.length - 1; j++) {
    for (let i = 0; i < across.length - 1; i++) {
      const z = along[j], next = along[j + 1], u = across[i], v = across[i + 1];
      const a = firn(u, z), b = firn(u, next), c = firn(v, next), d = firn(v, z);
      if (cuts.has(z) && i >= (j % 2 ? 2 : 1) && i <= (j % 2 ? 3 : 2)) {
        a.lerp(new THREE.Color(0x4798b1), 0.70);
        d.lerp(new THREE.Color(0x4798b1), 0.55);
      }
      faces.tri(top[j][i], top[j + 1][i], top[j + 1][i + 1], a, b, c);
      faces.tri(top[j][i], top[j + 1][i + 1], top[j][i + 1], a, c, d);
      faces.quad(base[j][i], base[j][i + 1], base[j + 1][i + 1], base[j + 1][i], 0x65aaba);
    }
  }
  belt(faces, perimeter(base), perimeter(top), () => 0x61b4c7);
}

function palmLeaf(faces, root, angle, length, width, arch, drop, light) {
  const dx = Math.cos(angle), dz = Math.sin(angle);
  const along = (t, side, h) => point(root.x + dx * length * t - dz * side,
    root.y + arch * Math.sin(Math.PI * t) - drop * t + h, root.z + dz * length * t + dx * side);
  // 叶片沿中脉折起，海风在两边撕出错开的缺口。
  const sections = [[0.12, 0.44, 0.42], [0.36, 0.97, 0.91], [0.53, 1, 0.93],
    [0.59, 0.56, 0.83], [0.72, 0.78, 0.69], [0.78, 0.61, 0.32], [0.89, 0.38, 0.35]];
  const rings = sections.map(([t, right, left]) => [along(t, right * width, 0),
    along(t, 0, width * right * 0.45), along(t, -left * width, 0), along(t, 0, -width * right * 0.13)]);
  const hues = [light, tone(light, 0.67), 0x287452, 0x307c4c];
  cap(faces, rings[0], root, hues[2], false);
  for (let i = 1; i < rings.length; i++) belt(faces, rings[i - 1], rings[i], k => hues[k]);
  cap(faces, rings[rings.length - 1], along(1, 0, 0), light, true);
}

function palm(faces, x, y, z, h, leanX, leanZ, rand) {
  const phase = rand() * TAU;
  const center = t => point(x + leanX * (0.35 * t + 0.65 * t * t), y + h * t, z + leanZ * t * t);
  const profile = [[0, 0.066], [0.12, 0.052], [0.31, 0.043], [0.34, 0.050], [0.52, 0.038],
    [0.55, 0.044], [0.74, 0.034], [0.77, 0.041], [0.95, 0.032], [1, 0.047]];
  const trunk = profile.map(([t, r]) => loop(7, a => center(t).add(point(r * h * Math.cos(a), 0, r * h * Math.sin(a)))));
  const bark = [0x88613f, 0xb08450, 0x795438, 0xc59d65, 0x88633f, 0xcda56d, 0x886940, 0xc79b59, 0x78934b];
  loft(faces, trunk, k => bark[k], 0x728b42, bark[0]);
  const crown = center(1), greens = [0x78b942, 0x3d9e52, 0x93c940, 0x4fac54, 0x65b64a];
  for (let i = 0; i < 8; i++) {
    const a = phase + i * TAU / 8 + (rand() - 0.5) * 0.23;
    const young = i % 3 === 0;
    palmLeaf(faces, crown, a, h * (young ? 0.37 : 0.52 + 0.13 * rand()), h * (0.063 + 0.021 * rand()),
      h * (young ? 0.19 : 0.095 + 0.04 * rand()), h * (young ? -0.12 : 0.11 + 0.10 * rand()), greens[i % greens.length]);
  }
  for (let i = 0; i < 2; i++) {
    const a = phase + i * 2;
    boulder(faces, crown.x + h * 0.040 * Math.cos(a), crown.y - h * 0.085, crown.z + h * 0.040 * Math.sin(a),
      h * 0.042, h * 0.078, h * 0.041, 71 + i, 0x855326, 0xc59237);
  }
}

function thatch(faces, x, y, z) {
  const plan = [[-1, -0.9], [-0.37, -1], [0.28, -0.96], [0.96, -1], [1, -0.04], [0.98, 0.95],
    [0.39, 1], [0.03, 0.94], [-0.48, 1.015], [-1, 0.92], [-0.96, 0.15]];
  const courses = [[1.00, 1.00, 0], [1.01, 1.02, 0.011], [0.85, 0.63, 0.046],
    [0.89, 0.70, 0.043], [0.65, 0.30, 0.082], [0.69, 0.35, 0.080], [0.49, 0.08, 0.107]];
  const rings = courses.map(([sx, sz, h]) => plan.map(([u, v], i) => point(x + 0.149 * sx * u,
    y + h - Math.abs(u * v) * sz * 0.011 + 0.003 * Math.sin(i * 2), z + 0.117 * sz * v)));
  const straw = [0xab753a, 0xd6a756, 0xa4783c, 0xe6bc6c, 0xad8045, 0xddae5d];
  loft(faces, rings, (k, i) => tone(straw[k], 0.95 + 0.06 * Math.cos(i * 2)), 0xe9c780, straw[0]);
  spar(faces, point(x - 0.090, y + 0.108, z), point(x + 0.090, y + 0.108, z), 0.009, 0.009, 0xa0763c);
}

function shoreTrail(faces, ground) {
  const route = new THREE.CatmullRomCurve3([[0.27, 0.49], [0.23, 0.40], [0.10, 0.35],
    [0.035, 0.29], [0.079, 0.22], [0.053, 0.16], [-0.071, 0.11], [-0.14, 0.055]].map(([x, z]) => point(x, 0, z)));
  const rings = [];
  for (let i = 0; i <= 24; i++) {
    const t = i / 24, p = route.getPoint(t), d = route.getTangent(t), w = mix(0.027, 0.007, t);
    const at = (s, h) => {
      const x = p.x - d.z * s, z = p.z + d.x * s;
      return point(x, ground(x, z) + h, z);
    };
    rings.push([at(w, 0.002), at(0, 0.008), at(-w, 0.002), at(0, -0.032)]);
  }
  loft(faces, rings, k => tint(0xe6c992, 0xa5a06a, k / 24), 0xa5a06a, 0xe6c992);
}

const iceLevel = (x, z) => 0.294 + 0.008 * x - 0.012 * z;

function crevasse(ice, path) {
  const left = [], right = [], floor = [];
  for (let i = 0; i < path.length; i++) {
    const [x, z, w] = path[i], prev = path[Math.max(0, i - 1)], next = path[Math.min(path.length - 1, i + 1)];
    const dx = next[0] - prev[0], dz = next[1] - prev[1], k = w / Math.hypot(dx, dz);
    const lip = (px, pz) => point(px, iceLevel(px, pz), pz);
    left.push(lip(x - dz * k, z + dx * k));
    right.push(lip(x + dz * k, z - dx * k));
    floor.push(point(x - dz * k * 0.20, iceLevel(x, z) - w * 2.35, z + dx * k * 0.20));
  }
  for (let i = 0; i < path.length - 1; i++) {
    for (const [bank, shade] of [[left, 0x2e9cb8], [right, 0x165e82]]) {
      if (i > 0) ice.up(bank[i], floor[i], floor[i + 1], shade);
      if (i < path.length - 2) ice.up(bank[i], floor[i + 1], bank[i + 1], shade);
    }
  }
  return [...left, ...right.slice(1, -1).reverse()];
}

function windSlab(faces, x, z, length, width, h, angle, snow, shade, tilted = false) {
  const u = Math.cos(angle), v = Math.sin(angle);
  const local = (along, across, rise) => {
    const px = x + u * along * length - v * across * width, pz = z + v * along * length + u * across * width;
    return point(px, iceLevel(px, pz) + rise, pz);
  };
  const plan = [[-0.53, -0.04], [-0.29, -0.47], [0.19, -0.38], [0.52, -0.09], [0.31, 0.38], [-0.21, 0.52]];
  const foot = plan.map(([a, b]) => local(a, b, -0.009));
  const top = plan.map(([a, b]) => tilted ? local(a + 0.06, b - 0.10, h * (0.57 - b + a * 0.13))
    : local(a * 0.94, b * 0.9, h * (0.28 - 0.37 * b)));
  const crown = tilted ? local(0.12, -0.27, h * 0.94) : local(-0.10, -0.16, h);
  loft(faces, [foot, top], () => shade, snow, shade, crown);
}

function snowMap(rand) {
  return canvasTexture(512, 320, (ctx, w, h) => {
    ctx.fillStyle = '#fffefd';
    ctx.fillRect(0, 0, w, h);
    ctx.setTransform(w / 3.2, 0, 0, h / 2, w / 2, h / 2);
    function stroke(path, color, width) {
      ctx.beginPath();
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.moveTo(...path[0]);
      for (const p of path.slice(1)) ctx.lineTo(...p);
      ctx.stroke();
    }
    // 风蚀雪纹顺着冰原掠过，雪橇的两道车辙在红屋后转弯。
    for (let i = 0; i < 85; i++) {
      const x = rand() * 3 - 1.5, z = rand() * 1.7 - 0.85, l = 0.044 + rand() ** 2 * 0.23;
      stroke([[x, z], [x + l * 0.52, z - l * 0.16], [x + l, z - l * 0.20]], i % 3 ? '#e6f1f4' : '#d7e9ed', 0.003 + rand() * 0.006);
    }
    for (const d of [-0.014, 0.014]) {
      stroke([[0.80, -0.30 + d], [0.62, -0.42 + d], [0.32, -0.46 + d], [0.06, -0.42 + d], [-0.10, -0.34 + d]], '#c5dce2', 0.008);
    }
    const cracks = [[[-0.85, 0.06], [-0.79, -0.05], [-0.81, -0.12], [-0.71, -0.22]],
      [[-0.58, 0.25], [-0.71, 0.29], [-0.76, 0.37], [-0.88, 0.40]],
      [[0.47, 0.28], [0.42, 0.17], [0.45, 0.12], [0.40, 0.06]], [[0.81, 0.11], [0.91, 0.20], [1.03, 0.21]]];
    for (const path of cracks) stroke(path, '#93c6d4', 0.009);
  });
}

function polarHut(faces, x, z, w, d, h, wall) {
  const floor = iceLevel(x, z) + 0.028;
  for (const side of [-1, 1]) {
    block(faces, x, floor - 0.034, z + side * d * 0.32, w * 1.07, 0.037, 0.020, 0x435c67);
  }
  block(faces, x, floor, z, w, h, d, wall);
  const eave = floor + h;
  gable(faces, x, eave, z, w * 1.09, d * 1.19, d * 0.29, 0xa83f3d, 0x90353b);
  gable(faces, x - w * 0.17, eave + 0.004, z, w * 0.37, d * 1.19, d * 0.29, 0xf6f3e7, 0xe6e1d6);
  const front = z + d * 0.5;
  for (const dx of [-0.29, -0.05]) {
    block(faces, x + w * dx, floor + h * 0.34, front, w * 0.18, h * 0.43, 0.011, 0xffdfa6);
    block(faces, x + w * dx, floor + h * 0.40, front + 0.005, w * 0.13, h * 0.30, 0.007, 0x365f73);
  }
  block(faces, x + w * 0.28, floor, front + 0.001, w * 0.14, h * 0.71, 0.012, 0xf3be69);
  block(faces, x + w * 0.28, floor - 0.013, front + 0.013, w * 0.24, 0.018, 0.035, 0x627c85);
  const chimney = point(x - w * 0.27, eave + d * 0.15, z - d * 0.19);
  spar(faces, chimney, chimney.clone().add(point(0, 0.058, 0)), 0.011, 0.010, 0x506875);
}

export const HD = {
  berg() {
    const group = new THREE.Group(), ice = new Facets(), rand = rng(601);
    // 三道相连的冰刃共用冰脚，主刃朝海风一侧倾斜。
    const sections = [
      // x，后岸，前岸，脊线偏移，冰刃高
      [-1.09, -0.17, 0.16, -0.04, 0.77], [-0.91, -0.41, 0.33, 0.00, 0.92],
      [-0.73, -0.48, 0.46, -0.13, 1.18], [-0.54, -0.56, 0.43, -0.05, 0.98],
      [-0.32, -0.49, 0.57, -0.12, 1.54], [-0.19, -0.54, 0.51, -0.17, 1.48],
      [0.06, -0.43, 0.55, 0.07, 0.94], [0.27, -0.50, 0.48, 0.13, 1.04],
      [0.49, -0.47, 0.50, 0.03, 1.31], [0.64, -0.39, 0.43, -0.04, 1.16],
      [0.84, -0.29, 0.39, 0.09, 0.85], [1.07, -0.12, 0.14, 0.02, 0.73],
    ];
    const sectionsByRow = [[], [], [], [], []];
    for (const [x, back, front, spine, h] of sections) {
      const by = 0.68 + rand() * 0.075, fy = 0.67 + rand() * 0.065;
      sectionsByRow[0].push(point(x, by, back));
      sectionsByRow[1].push(point(x - 0.02, mix(by, h, 0.47 + 0.16 * rand()), mix(back, spine, 0.53)));
      sectionsByRow[2].push(point(x - (h - 0.74) * 0.17, h, spine));
      sectionsByRow[3].push(point(x + 0.025, mix(fy, h, 0.23 + 0.24 * rand()), mix(front, spine, 0.50)));
      sectionsByRow[4].push(point(x, fy, front));
    }
    const rows = sectionsByRow.map(() => []), panels = [];
    for (let i = 0; i < sections.length - 1; i++) {
      const etched = i === 1 || i === 4 || i === 8;
      for (let j = 0; j < rows.length; j++) {
        const a = sectionsByRow[j][i], b = sectionsByRow[j][i + 1];
        rows[j].push(a);
        if (etched) {
          const center = [0.54, 0.42, 0.51, 0.66, 0.42][j] + 0.04 * (i % 3), w = [0.05, 0.05, 0.033, 0.075, 0.046][j];
          rows[j].push(a.clone().lerp(b, center - w), a.clone().lerp(b, center + w));
        }
      }
      panels.push([i, false]);
      if (etched) panels.push([i, true], [i, false]);
    }
    for (let j = 0; j < rows.length; j++) rows[j].push(sectionsByRow[j][sections.length - 1]);
    const flanks = [[0x99dced, 0xd8f5f5], [0xc9eff4, 0xfffcf0], [0xa5dcea, 0xe9faf6], [0x5cbad5, 0xb4eaf0]];
    for (let j = 0; j < 4; j++) {
      for (let i = 0; i < panels.length; i++) {
        const a = rows[j][i], b = rows[j][i + 1], c = rows[j + 1][i + 1], d = rows[j + 1][i];
        const [section, etched] = panels[i], shade = 0.49 + 0.39 * Math.sin(section * 2.61 + j * 4.35);
        for (const tri of (section % 2 ? [[a, d, c], [a, c, b]] : [[a, d, b], [b, d, c]])) {
          const color = tint(...flanks[j], shade + (rand() - 0.5) * 0.20);
          if (etched && j >= 2) color.lerp(new THREE.Color(j === 2 ? 0x8eccdc : 0x4cacc5), 0.78);
          ice.tri(...tri, color);
        }
      }
    }
    const rim = perimeter(rows);
    // 深水冰腹从圆钝的底脊渐宽，到吃水线处收出一圈钴蓝。
    const profile = [[0.29, 0.20, 0.055], [0.60, 0.55, 0.14], [0.87, 0.86, 0.28],
      [1.01, 1.02, 0.46], [1.025, 1.035, 0.53], [1.012, 1.018, 0.578], [0.985, 0.99, 0.607]];
    const rings = profile.map(([sx, sz, y]) => rim.map(p => {
      const wave = Math.sin(4.3 * p.x + 3 * p.z) + 0.45 * Math.cos(9 * p.z - 2 * p.x);
      const a = Math.atan2(p.z / 0.55, p.x / 1.09), rounded = Math.max(0, 1 - sz) * 0.76;
      const x = mix(p.x, 1.09 * Math.cos(a), rounded), z = mix(p.z, 0.55 * Math.sin(a), rounded);
      return point(x * sx + (1 - sx) * 0.16, y + wave * 0.012, z * sz - (1 - sz) * 0.07);
    }));
    rings.push(rim);
    const blues = [0x174d87, 0x206da6, 0x298bb7, 0x237caa, 0x105182, 0x60c5dc, 0x86d9e7];
    cap(ice, rings[0], point(0.16, 0, -0.07), 0x153f73, false);
    for (let k = 0; k < rings.length - 1; k++) {
      for (let i = 0; i < rim.length; i++) {
        const j = (i + 1) % rim.length, a = rings[k][i], b = rings[k + 1][i], c = rings[k + 1][j], d = rings[k][j];
        const shade = tone(blues[k], 0.97 + 0.18 * noise(5 * b.x + k * 0.43, 7 * b.z, 611));
        if ((k === 1 || k === 2 || k === 6) && i % 4 === k % 4 && a.distanceToSquared(d) > 0.007) {
          iceVein(ice, a, b, c, shade, k === 6 ? 0xd4f9fa : 0x3f9fc3);
        } else ice.tri(a, b, c, shade);
        ice.tri(a, c, d, tone(shade, 0.94 + 0.13 * rand()));
      }
    }
    ice.mesh(group, '冰刃与深水冰腹', 0.35);
    return group;
  },

  rock() {
    const group = new THREE.Group(), rock = new Facets(), pine = new Facets(), rand = rng(2003);
    const outline = [[-1.05, -0.12], [-0.89, -0.42], [-0.47, -0.52], [-0.18, -0.47],
      [0.09, -0.62], [0.54, -0.51], [0.64, -0.31], [1.00, -0.23], [1.03, 0.12],
      [0.84, 0.27], [0.60, 0.26], [0.47, 0.47], [0.07, 0.56], [-0.15, 0.45], [-0.59, 0.56], [-0.92, 0.36]];
    const shore = [[0, 0.94], [0.065, 1.02], [0.14, 0.95], [0.185, 1.00], [0.235, 0.91]];
    const rings = shore.map(([y, s]) => outline.map(([x, z]) => point(x * s, y * (1 + 0.15 * x - 0.06 * z), z * s)));
    const beds = [0x534f55, 0x776c66, 0xb19b83, 0x947b63];
    loft(rock, rings, (k, i) => tone(beds[k], 0.94 + (i % 3) * 0.06), 0x838549, beds[0], point(-0.04, 0.31, -0.02));
    const bench = groundSampler(rock);
    const perch = rockStack(rock, -0.31, 0.19, 0.03, 0.51, 0.87, 0.44, -0.09, true, 0.10, rand);
    rockStack(rock, 0.19, 0.19, -0.23, 0.33, 0.96, 0.30, 0.10, false, -1.15, rand);
    rockStack(rock, 0.69, 0.16, 0.07, 0.29, 0.61, 0.29, 0.045, true, 2.10, rand);
    rockStack(rock, -0.77, 0.16, -0.18, 0.28, 0.55, 0.26, -0.08, false, 0.87, rand);
    for (const [x, z, r] of [[-0.55, 0.37, 0.092], [-0.46, 0.39, 0.056], [-0.20, 0.32, 0.070],
      [0.10, 0.28, 0.13], [0.20, 0.32, 0.078], [0.25, 0.23, 0.065], [0.49, 0.18, 0.057]]) {
      boulder(rock, x, bench(x, z) - 0.012, z, r, r * 0.84, r * 0.65, Math.floor(rand() * 9000), 0x6f665c, 0xa29a79);
    }
    for (const [x, z, r] of [[-0.91, 0.43, 0.19], [-0.69, 0.59, 0.15], [-0.46, 0.60, 0.09],
      [0.18, 0.52, 0.17], [0.35, 0.59, 0.12], [0.98, 0.28, 0.19], [1.13, 0.16, 0.105], [-0.98, -0.38, 0.14]]) {
      boulder(rock, x, 0.006, z, r, r * 1.30, r * 0.86, Math.floor(rand() * 9000), 0x564f50, 0xb89b80);
    }
    rock.mesh(group, '海蚀岩柱与碎石滩');
    // 盐风把孤松的枝盘全梳向一侧。
    const root = perch.clone();
    root.y -= 0.015;
    const elbow = root.clone().add(point(0.025, 0.15, 0.005));
    const crown = root.clone().add(point(-0.113, 0.31, 0.025));
    spar(pine, root, elbow, 0.023, 0.017, 0x5c4634);
    spar(pine, elbow, crown, 0.019, 0.010, 0x664d37);
    for (const [dx, h, dz, size] of [[-0.15, 0.18, 0.006, 0.129], [0.06, 0.23, -0.025, 0.085], [-0.115, 0.30, 0.02, 0.141]]) {
      const end = root.clone().add(point(dx, h, dz));
      spar(pine, elbow, end, 0.011, 0.006, 0x70533a, 5);
      boulder(pine, end.x, end.y - 0.012, end.z, size, size * 0.56, size * 0.69, Math.floor(rand() * 9000), 0x234c38, 0x719648, 1);
    }
    pine.mesh(group, '迎风的孤松');
    return group;
  },

  peak() {
    const group = new THREE.Group(), massif = new Facets(), forest = new Facets(), rand = rng(8017);
    const cols = 44, rows = 40, seed = 8209;
    function summit(x, z, cx, cz, rx, rz, h, twist) {
      const dx = (x - cx) / rx, dz = (z - cz) / rz, r = Math.hypot(dx, dz), a = Math.atan2(dz, dx);
      const spur = 0.14 * Math.cos(5 * a + twist + 1.9 * r) + 0.072 * Math.cos(3 * a - 2.2 * r + twist)
        + 0.045 * Math.cos(8 * a + 0.5 * twist);
      return h * Math.max(0, 1 - r * (1 - spur)) ** 1.23;
    }
    function at(i, j) {
      const u = (i + (i > 0 && i < cols ? (rand() - 0.5) * 0.36 : 0)) * 2 / cols - 1;
      const v = (j + (j > 0 && j < rows ? (rand() - 0.5) * 0.36 : 0)) * 2 / rows - 1;
      const edge = Math.max(Math.abs(u), Math.abs(v)), a = Math.atan2(v, u);
      const coast = 1 + edge * (0.047 * Math.sin(5 * a + 1) + 0.032 * Math.cos(8 * a));
      const x = 1.16 * u * Math.sqrt(1 - v * v * 0.50) * coast, z = v * Math.sqrt(1 - u * u * 0.50) * coast;
      const main = summit(x, z, -0.19, -0.11, 1.07, 0.99, 1.47, 0.8);
      const shoulder = summit(x, z, 0.47, -0.26, 0.71, 0.72, 1.06, 3.2);
      const ridge = Math.max(main, shoulder) + Math.max(0, 0.09 - Math.abs(main - shoulder)) * 0.38;
      const teeth = 1 - Math.abs(noise(x * 4.3 + z, z * 4.6, seed));
      const g = glacier(z), bowl = 1 - smooth(0.5, 1.7, Math.abs(x - g.x) / g.width);
      let y = 0.115 + ridge + (teeth * teeth * 0.080 + 0.087 * fbm(5 * x, 5 * z, seed)) * smooth(0.02, 0.32, edge);
      y -= 0.065 * bowl * Math.sin(Math.PI * g.t);
      y = mix(y, 0.085 + 0.033 * (1 + Math.sin(3 * a + 0.3)), smooth(0.79, 1, edge));
      return point(x, y, z);
    }
    const stops = [[0.06, 0x496e50], [0.18, 0x668451], [0.30, 0x325c49], [0.45, 0x416953],
      [0.53, 0x8c896c], [0.69, 0x84766d], [0.93, 0x625f69], [1.52, 0x777d86]];
    const bedrock = new THREE.Color(0x786d69);
    function paint(p, n) {
      const m = fbm(p.x * 5, p.z * 5, seed + 7), slope = 1 - n.y;
      let color = heightColor(p.y + 0.10 * m, slope, stops, bedrock);
      const snowline = 0.79 + 0.26 * slope + 0.105 * m + 0.09 * n.x + 0.035 * n.z;
      const snow = tint(0xb7d5e1, 0xfffcf0, 0.67 + p.y * 0.22 - slope * 0.52 + m * 0.15);
      color.lerp(snow, smooth(snowline - 0.035, snowline + 0.035, p.y));
      const g = glacier(p.z), across = (p.x - g.x) / g.width;
      if (g.t > 0 && g.t < 1 && Math.abs(across) < 1.36) {
        const coverage = 1 - smooth(0.83, 1.36, Math.abs(across));
        color.lerp(tint(0x819d9e, 0xafc6c5, 0.47 + m), coverage * 0.83);
      }
      return color;
    }
    heightfield(massif, cols, rows, at, paint, [0x655f5c, 0x838170]);
    const ground = groundSampler(massif), tongue = new Facets();
    massif.mesh(group, '雪峰、刃脊与谷冰川');
    iceTongue(tongue, ground);
    tongue.mesh(group, '冰舌与横裂隙', 0.44);
    // 林带沿山脚断续生长，冰舌出口留出砾石河床。
    for (const [cx, cz, count] of [[-0.69, 0.36, 14], [-0.42, 0.63, 12], [0.55, 0.43, 14],
      [0.80, 0.08, 12], [-0.82, -0.27, 12], [0.14, -0.71, 9]]) {
      for (let i = 0; i < count; i++) {
        const x = cx + (rand() - 0.5) * 0.34, z = cz + (rand() - 0.5) * 0.29, y = ground(x, z);
        if (y === null || y > 0.52 || y < 0.15) continue;
        spruce(forest, x, y - 0.012, z, 0.064 + rand() * 0.075, rand);
      }
    }
    for (const [x, z] of [[-0.07, 0.50], [0.13, 0.67], [0.12, 0.73], [0.24, 0.79], [0.31, 0.77]]) {
      const y = ground(x, z);
      boulder(forest, x, y - 0.017, z, 0.038, 0.042, 0.029, Math.floor(rand() * 9000), 0x596269, 0xacaba0);
    }
    forest.mesh(group, '林线与冰碛');
    return group;
  },

  isle() {
    const group = new THREE.Group(), sand = new Facets(), grove = new Facets(), pier = new Facets(), rand = rng(30011);
    const sides = 64;
    const bump = (a, center, spread) => Math.exp((Math.cos(a - center) - 1) / (spread * spread));
    // 东面的岬角和四道沙嘴在俯视时隐约组成海龟的轮廓。
    const coast = loop(sides, a => {
      const capes = bump(a, 0.04, 0.17) * 0.34 - 0.085 * (bump(a, 0.34, 0.13) + bump(a, -0.29, 0.13))
        + 0.29 * bump(a, 0.96, 0.16) + 0.34 * bump(a, -0.90, 0.17)
        + 0.27 * bump(a, 2.31, 0.18) + 0.24 * bump(a, -2.38, 0.18);
      const r = 1 + capes + 0.024 * Math.cos(7 * a + 0.3) + 0.018 * Math.sin(11 * a);
      return point(r * Math.cos(a) * 1.03 - 0.105, 0, r * Math.sin(a) * 0.70);
    });
    const foot = coast.map(p => point(p.x * 0.95, 0, p.z * 0.95));
    const lip = coast.map(p => point(p.x, 0.041, p.z));
    cap(sand, foot, mean(foot), 0x377d83, false);
    belt(sand, foot, lip, () => 0x388f98);
    const layers = [[0.987, 0.057, 0x38b7b7], [0.934, 0.079, 0x78d9d0], [0.887, 0.089, 0xc3e8d4],
      [0.866, 0.099, 0xf1daa0], [0.768, 0.137, 0xf7d794], [0.713, 0.152, 0xeccb83],
      [0.682, 0.160, 0x9ab95f], [0.562, 0.24, 0x61a354], [0.435, 0.32, 0x398657],
      [0.297, 0.39, 0x318051], [0.17, 0.442, 0x62a354], [0.071, 0.447, 0x79ae59]];
    let previous = lip, previousInk = lip.map(() => 0x36b2b6);
    for (const [r, h, color] of layers) {
      const ring = coast.map((p, i) => {
        const a = i * TAU / sides, inland = 1 - smooth(0.52, 0.96, r);
        const shore = Math.sin(Math.PI * r) * (0.032 * Math.sin(3 * a + 1) + 0.036 * Math.cos(5 * a - 0.2));
        const x = mix(-0.22, p.x, r + shore), z = mix(-0.08, p.z, r + shore);
        const relief = 0.11 * fbm(x * 3.6 + 1, z * 3.6, 331) + 0.075 * Math.cos(2.6 * a + r * 2) * Math.sin(r * Math.PI);
        return point(x, h + relief * inland + 0.009 * Math.sin(a * 3 + r * 5) * r, z);
      });
      const ink = ring.map(p => {
        const canopy = fbm(p.x * 4.9, p.z * 5.8, 113);
        const shade = (1 - smooth(0.45, 0.70, r)) * smooth(-0.46, 0.25, canopy);
        return tone(tint(color, 0x277a52, shade * 0.62), 1 + 0.10 * canopy);
      });
      for (let i = 0; i < sides; i++) {
        const j = (i + 1) % sides, a = previous[i], b = ring[i], c = ring[j], d = previous[j];
        sand.tri(a, b, c, previousInk[i], ink[i], ink[j]);
        sand.tri(a, c, d, previousInk[i], ink[j], previousInk[j]);
      }
      previous = ring;
      previousInk = ink;
    }
    const summit = point(-0.22, 0.466, -0.08);
    for (let i = 0; i < sides; i++) {
      const j = (i + 1) % sides;
      sand.tri(summit, previous[j], previous[i], 0x6a9d54, previousInk[j], previousInk[i]);
    }
    const ground = groundSampler(sand);
    sand.mesh(group, '礁盘、沙嘴与林丘');
    for (const [x, z, r] of [[-0.72, 0.26, 0.115], [-0.83, 0.23, 0.076], [0.80, -0.22, 0.105],
      [0.83, -0.17, 0.061], [-0.51, -0.46, 0.13], [-0.66, -0.52, 0.073], [1.04, 0.055, 0.058]]) {
      boulder(grove, x, ground(x, z) - 0.020, z, r, r * 1.16, r * 0.82, Math.floor(rand() * 9999), 0x706c62, 0xc2b9a0);
    }
    for (const [x, z, r] of [[-0.39, -0.18, 0.16], [-0.51, -0.08, 0.12], [-0.24, -0.22, 0.14],
      [-0.03, -0.17, 0.15], [0.09, -0.20, 0.11], [-0.41, 0.065, 0.13], [0.08, 0.08, 0.12], [0.59, 0.00, 0.11],
      [-0.34, -0.065, 0.13], [-0.17, -0.14, 0.14], [-0.083, -0.19, 0.11], [-0.31, 0.095, 0.085],
      [-0.10, 0.14, 0.10], [0.145, 0.052, 0.082], [0.51, 0.026, 0.075]]) {
      const leaves = rand() > 0.47 ? 0x89bd58 : 0x63a852;
      boulder(grove, x, ground(x, z) - 0.036, z, r, r * 0.96, r * 0.85, Math.floor(rand() * 9999), 0x2e754b, leaves, 1);
    }
    for (const [x, z, h, dx, dz] of [[-0.47, 0.15, 0.50, -0.14, 0.025], [-0.55, -0.05, 0.36, -0.05, -0.09],
      [0.08, -0.28, 0.54, 0.105, -0.08], [0.57, 0.19, 0.42, 0.11, 0.04], [0.78, 0.06, 0.29, 0.075, -0.03]]) {
      palm(grove, x, ground(x, z) - 0.016, z, h, dx, dz, rand);
    }
    grove.mesh(group, '椰林与礁石');
    // 茅亭的木栈道越过浅滩，外侧的系船桩露出水面。
    const hx = 0.29, hz = 0.50;
    const deck = Math.max(ground(hx - 0.09, hz - 0.10), ground(hx + 0.09, hz - 0.10)) + 0.025;
    shoreTrail(pier, ground);
    for (const dx of [-0.080, 0.080]) {
      for (const dz of [-0.067, 0.067]) {
        spar(pier, point(hx + dx, 0.035, hz + dz), point(hx + dx, deck + 0.131, hz + dz), 0.013, 0.010, 0x835732);
      }
    }
    block(pier, hx, deck, hz, 0.23, 0.021, 0.19, 0xa8713f);
    thatch(pier, hx, deck + 0.12, hz);
    for (let i = 0; i < 9; i++) {
      const z = hz + 0.109 + i * 0.039, y = mix(deck, 0.15, i / 8);
      block(pier, hx + 0.045, y, z, 0.109 + 0.009 * rand(), 0.018, 0.035, i % 3 ? 0xb27a49 : 0xc7965d);
      if (i % 4 === 0) {
        for (const dx of [-0.045, 0.045]) spar(pier, point(hx + 0.045 + dx, 0.012, z),
          point(hx + 0.045 + dx, y + 0.040, z), 0.009, 0.008, 0x855b39, 5);
      }
    }
    pier.mesh(group, '茅亭与系船栈桥');
    return group;
  },

  shelf() {
    const group = new THREE.Group(), slab = new Facets(), drifts = new Facets(), station = new Facets(), rand = rng(120013);
    const coast = [[-1.38, -0.18], [-1.20, -0.53], [-0.88, -0.62], [-0.69, -0.76], [-0.25, -0.71],
      [-0.03, -0.78], [0.42, -0.74], [0.59, -0.59], [1.05, -0.57], [1.28, -0.35], [1.25, -0.15],
      [1.41, 0.015], [1.26, 0.38], [0.97, 0.49], [0.82, 0.67], [0.43, 0.72], [0.24, 0.66],
      [-0.17, 0.79], [-0.53, 0.68], [-0.68, 0.53], [-0.97, 0.51], [-1.23, 0.32], [-1.19, 0.16], [-1.36, 0.07]];
    const rim = [];
    for (let i = 0; i < coast.length; i++) {
      const [x, z] = coast[i], [nx, nz] = coast[(i + 1) % coast.length];
      rim.push(point(x, iceLevel(x, z), z));
      if (Math.hypot(nx - x, nz - z) > 0.26) {
        const t = 0.36 + rand() * 0.26, px = mix(x, nx, t) + (nz - z) * 0.035, pz = mix(z, nz, t) - (nx - x) * 0.035;
        rim.push(point(px, iceLevel(px, pz), pz));
      }
    }
    const holes = [crevasse(slab, [[-1.17, -0.13, 0], [-0.98, -0.09, 0.025], [-0.85, 0.055, 0.043],
      [-0.64, 0.105, 0.027], [-0.58, 0.25, 0.043], [-0.42, 0.29, 0.024], [-0.27, 0.51, 0]]),
    crevasse(slab, [[0.00, 0.61, 0], [0.17, 0.46, 0.025], [0.36, 0.43, 0.045], [0.47, 0.28, 0.032],
      [0.70, 0.24, 0.040], [0.81, 0.11, 0.022], [1.13, 0.045, 0]]),
    crevasse(slab, [[-0.89, -0.48, 0], [-0.66, -0.44, 0.016], [-0.52, -0.33, 0.022], [-0.32, -0.35, 0.012], [-0.15, -0.27, 0]])];
    // 冰缝是冰面上真正的 V 形凹槽，断面和顶面共用两岸的顶点。
    const plan = ring => ring.map(p => new THREE.Vector2(p.x, p.z));
    const points = rim.concat(...holes);
    for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(plan(rim), holes.map(plan))) slab.up(points[a], points[b], points[c], 0xf1fafb);
    const bands = [[0.93, 0], [0.993, 0.060], [1, 0.133], [0.998, 0.206], [1.002, 0.256]];
    const rings = bands.map(([s, y]) => rim.map(p => point(p.x * s, y === 0 ? 0 : y + 0.012 * Math.sin(p.x * 4 + p.z * 6), p.z * s)));
    rings.push(rim);
    cap(slab, rings[0], mean(rings[0]), 0x40879e, false);
    const ice = [0x216589, 0x2d8ea9, 0x62b7cb, 0x9ad9e3, 0xdaf3f4];
    for (let k = 0; k < rings.length - 1; k++) {
      for (let i = 0; i < rim.length; i++) {
        const j = (i + 1) % rim.length, a = rings[k][i], b = rings[k + 1][i], c = rings[k + 1][j], d = rings[k][j];
        const shade = tone(ice[k], 0.87 + 0.22 * (0.5 + 0.5 * Math.sin(i * 4.2)));
        if (k === 2 && i % 3 === 0) iceVein(slab, a, b, c, shade, 0x9bdce4);
        else slab.tri(a, b, c, shade);
        slab.tri(a, c, d, shade);
      }
    }
    slab.mesh(group, '冰架与裂隙', 0.62, snowMap(rand));
    for (let i = 0; i < 11; i++) {
      const x = -1.09 + i * 0.092, z = -0.28 - 0.33 * (i / 10) + 0.043 * Math.sin(1.7 * i);
      windSlab(drifts, x, z, 0.17 + rand() * 0.10, 0.082 + rand() * 0.06, 0.052 + rand() * 0.083,
        -0.47 + rand() * 1.2, i % 3 ? 0xe3f6f5 : 0xc4e8ec, 0x72b6c9, true);
    }
    for (const [x, z, len, w, h] of [[-0.62, 0.44, 0.30, 0.10, 0.040], [-0.84, 0.35, 0.21, 0.07, 0.035],
      [0.71, 0.47, 0.30, 0.085, 0.039], [0.09, -0.57, 0.36, 0.092, 0.046], [1.02, -0.36, 0.22, 0.08, 0.032]]) {
      windSlab(drifts, x, z, len, w, h, -0.25, 0xf9fcf8, 0xc3e1e8);
    }
    drifts.mesh(group, '挤压冰脊与风积雪', 0.73);
    polarHut(station, 0.45, -0.23, 0.32, 0.157, 0.112, 0xc53e37);
    polarHut(station, 0.84, -0.12, 0.185, 0.12, 0.085, 0xe35d39);
    const mast = point(0.19, iceLevel(0.19, -0.27) - 0.005, -0.27), tip = mast.clone().add(point(0, 0.295, 0));
    spar(station, mast, tip, 0.010, 0.005, 0x4b606d);
    for (const dx of [-0.072, 0.072]) {
      spar(station, mast.clone().add(point(dx, 0, 0.035)), mast.clone().add(point(0, 0.153, 0)), 0.004, 0.003, 0x617582, 4);
    }
    for (const h of [0.224, 0.268]) {
      spar(station, mast.clone().add(point(-0.052, h, 0)), mast.clone().add(point(0.052, h, 0)), 0.004, 0.004, 0x455d69, 4);
    }
    for (let i = 0; i < 6; i++) {
      const x = 0.12 - i * 0.137, z = -0.08 + Math.sin(i * 0.55) * 0.053, y = iceLevel(x, z);
      spar(station, point(x, y - 0.007, z), point(x, y + 0.106, z), 0.005, 0.004, 0x786456, 5);
      const a = point(x, y + 0.103, z), b = point(x, y + 0.061, z), c = point(x + 0.068, y + 0.085, z + 0.014);
      const fold = point(x + 0.025, y + 0.081, z + 0.017), flag = i % 2 ? 0xe96c2f : 0xca3836;
      station.tri(a, c, b, flag);
      station.tri(a, b, fold, flag);
      station.tri(a, fold, c, tone(flag, 1.12));
      station.tri(b, c, fold, flag);
    }
    station.mesh(group, '越冬站、天线与路标旗');
    return group;
  },

  range() {
    const group = new THREE.Group(), chain = new Facets(), rand = rng(600011);
    const skyline = [[-1.59, 0.105], [-1.35, 0.41], [-1.23, 0.29], [-1.035, 0.70], [-0.86, 0.41],
      [-0.63, 0.85], [-0.43, 0.55], [-0.19, 1.07], [0.045, 0.53], [0.31, 0.79], [0.53, 0.43],
      [0.765, 0.94], [0.96, 0.40], [1.17, 0.58], [1.39, 0.245], [1.59, 0.095]];
    const cross = [-1, -0.90, -0.79, -0.67, -0.56, -0.45, -0.35, -0.26, -0.18, -0.09, 0,
      0.075, 0.15, 0.225, 0.30, 0.38, 0.46, 0.53, 0.585, 0.62, 0.646, 0.723, 0.755, 0.819, 0.90, 1];
    const channel = cross.indexOf(0.646);
    function crest(x) {
      let i = 1;
      while (i < skyline.length - 1 && x > skyline[i][0]) i++;
      const [a, low] = skyline[i - 1], [b, high] = skyline[i];
      const t = clamp((x - a) / (b - a));
      return mix(low, high, mix(t, smooth(0, 1, t), 0.18));
    }
    // 鞍部、支脊、河岸都占用同一张网；最窄的两行留给河床。
    const spine = x => 0.095 * Math.sin(3.7 * x + 0.16) + 0.049 * Math.sin(7.0 * x - 0.48);
    const columns = 70;
    function at(i, j) {
      const v = cross[j], q = Math.abs(v);
      const jitter = i > 0 && i < columns ? 0.24 * (rand() - 0.5) : 0;
      const u = 2 * (i + jitter) / columns - 1, x = 1.59 * u * (1 - 0.032 * q ** 2.5 * u ** 6);
      const envelope = Math.max(0, 1 - Math.abs(x / 1.59) ** 2.25) ** 0.78;
      const width = 0.084 + 0.46 * envelope, riverOffset = 0.105 * Math.sin(x * 6 + 1.2) + 0.053 * Math.sin(x * 11.1);
      const bank = v > 0 ? Math.max(0, 1 - Math.abs(v - 0.68) / 0.34) : 0;
      const lateral = v > 0 ? v * (0.80 + 0.20 * v * v) : v;
      const z = 0.84 * (spine(x) * (1 - 0.18 * q) + width * (lateral + riverOffset * bank
        + v * (0.06 * Math.sin(5 * x + v) - 0.028 * Math.cos(11 * x))));
      const coast = 0.055 + 0.035 * envelope + 0.017 * Math.sin(7 * x + v);
      const fork = x + v * (0.18 * Math.sin(6 * x - 1) + 0.084 * Math.sin(11 * x + 0.4)) + v * v * 0.09;
      const fall = Math.max(0, 1 - q / (v < 0 ? 1.06 : 0.76)) ** 1.22;
      const flutes = 0.5 + 0.5 * Math.cos(x * 17 + v * 3.5 + 0.82 * Math.sin(6 * x - 2 * v));
      let y = coast + (crest(fork) - coast) * fall;
      y += envelope * Math.sin(Math.PI * q) * (0.135 * flutes ** 2 + 0.12 * fbm(5 * x, 7 * z, 919));
      if (v > 0) {
        y += envelope * 0.115 * Math.exp(-((v - 0.84) ** 2) / 0.008) * (0.60 + 0.40 * Math.sin(8 * x));
        const floodplain = 1 - smooth(0.04, 0.15, Math.abs(v - 0.684));
        y = mix(y, 0.071 + 0.061 * (1 - u) / 2 + Math.abs(v - 0.684) * 0.07, floodplain);
      }
      return point(x, y, z);
    }
    const foothills = [[0.05, 0x699261], [0.13, 0x659354], [0.235, 0x3d7050], [0.32, 0x638154],
      [0.42, 0x98916a], [0.54, 0xb19a7b], [0.69, 0x947e6e], [1.07, 0x736970]];
    const rock = new THREE.Color(0x917d68);
    function paint(p, n, row) {
      const m = fbm(5 * p.x, 8 * p.z, 907), slope = 1 - n.y;
      if (p.x > -1.41) {
        if (row === channel) return tint(0x318f99, 0x82d4cc, 0.38 + 0.58 * m + 0.2 * p.x);
        if (row === channel + 1) return tint(0xa8b57b, 0xc6ba8a, 0.52 + m);
        if (row === channel - 1) return tint(0x537b61, 0x76a88b, 0.5 + m);
      }
      const color = heightColor(p.y + m * 0.105, slope, foothills, rock);
      const snowline = 0.63 + 0.18 * slope + 0.07 * n.x + 0.055 * m + 0.038 * Math.sin(p.x * 17 + p.z * 8);
      const snow = tint(0xc3d9de, 0xfffae9, 0.42 + 0.61 * n.y + 0.12 * m);
      return color.lerp(snow, smooth(snowline - 0.016, snowline + 0.033, p.y));
    }
    heightfield(chain, columns, cross.length - 1, at, paint, [0x6b6d58, 0x979571]);
    chain.mesh(group, '七峰、支脉与河谷');
    return group;
  },
};
