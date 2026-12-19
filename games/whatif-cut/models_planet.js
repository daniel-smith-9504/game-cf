// 行星工坊：经纬度只管落笔，裂谷、撞击坑和云眼都按球面上的距离取形。
import * as THREE from './vendor/three.module.min.js';

const PI = Math.PI, TAU = 2 * PI, DEG = PI / 180;
const V3 = THREE.Vector3;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;
function smooth(a, b, x) {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
}

function seeded(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let v = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    v ^= v + Math.imul(v ^ (v >>> 7), 61 | v);
    return ((v ^ (v >>> 14)) >>> 0) / 4294967296;
  };
}

// 在三维晶格里采样，两极和日期变更线也有连续的纹理。
function valueNoise(random) {
  const table = Float32Array.from({ length: 32 ** 3 }, random);
  return (x, y, z) => {
    const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
    let u = x - ix, v = y - iy, w = z - iz;
    u *= u * (3 - 2 * u);
    v *= v * (3 - 2 * v);
    w *= w * (3 - 2 * w);
    const a = ix & 31, b = (ix + 1) & 31;
    const c = (iy & 31) << 5, d = ((iy + 1) & 31) << 5;
    const e = (iz & 31) << 10, f = ((iz + 1) & 31) << 10;
    return lerp(
      lerp(lerp(table[a | c | e], table[b | c | e], u), lerp(table[a | d | e], table[b | d | e], u), v),
      lerp(lerp(table[a | c | f], table[b | c | f], u), lerp(table[a | d | f], table[b | d | f], u), v), w);
  };
}

function fbm(noise, x, y, z) {
  return noise(x, y, z) * 0.57 + noise(z * 2.1 + 7, x * 2.1 - 3, y * 2.1) * 0.29
    + noise(y * 4.6, z * 4.6 + 5, x * 4.6 - 9) * 0.14;
}

function mix(a, b, t) {
  const r = Math.round(lerp(a >> 16, b >> 16, t));
  const g = Math.round(lerp((a >> 8) & 255, (b >> 8) & 255, t));
  const blue = Math.round(lerp(a & 255, b & 255, t));
  return (r << 16) | (g << 8) | blue;
}

function paint(data, pixel, color, light = 0, alpha = 255) {
  const i = pixel * 4;
  data[i] = (color >> 16) + light;
  data[i + 1] = ((color >> 8) & 255) + light;
  data[i + 2] = (color & 255) + light;
  data[i + 3] = alpha;
}

function canvasTexture(w, h, data, color = true, wrap = true) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  const image = ctx.createImageData(w, h);
  image.data.set(data);
  ctx.putImageData(image, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  texture.anisotropy = 4;
  if (wrap) texture.wrapS = THREE.RepeatWrapping;
  return texture;
}

function add(group, name, geometry, material, shadow = true) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = name;
  mesh.castShadow = shadow;
  group.add(mesh);
  return mesh;
}

function finish(group) {
  const bottom = new THREE.Box3().setFromObject(group).min.y;
  for (const child of group.children) child.position.y -= bottom;
  group.updateMatrixWorld(true);
  return group;
}

function glow(group, color, scale, opacity) {
  (group.userData.glows ??= []).push({ color, scale, opacity });
}

function direction(lon, lat) {
  const c = Math.cos(lat * DEG);
  return new V3(c * Math.cos(lon * DEG), Math.sin(lat * DEG), -c * Math.sin(lon * DEG));
}

function basis(normal, bearing = 0) {
  const along = new V3(-normal.z, 0, normal.x).normalize().applyAxisAngle(normal, bearing);
  return { along, across: new V3().crossVectors(along, normal), normal };
}

function indexedGeometry(positions, indices) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// 焊合母球，再推挤岩层；陨坑两侧和经线上的三角面共用同一条边。
function displacedIco(detail, surface, pigment) {
  const guide = new THREE.IcosahedronGeometry(1, detail);
  const p = guide.attributes.position;
  const found = new Map(), samples = [], positions = [], indices = [];
  const n = new V3();
  for (let i = 0; i < p.count; i++) {
    n.fromBufferAttribute(p, i);
    const key = [n.x, n.y, n.z].map(v => Math.round(v * 1e6)).join(',');
    let id = found.get(key);
    if (id === undefined) {
      id = samples.length;
      found.set(key, id);
      const sample = surface(n.clone().normalize());
      samples.push(sample);
      positions.push(sample.point.x, sample.point.y, sample.point.z);
    }
    indices.push(id);
  }
  guide.dispose();
  const geo = indexedGeometry(positions, indices);
  const colors = [], tint = new THREE.Color();
  samples.forEach((sample, i) => {
    n.fromBufferAttribute(geo.attributes.normal, i);
    const slope = 1 - clamp(n.dot(sample.point) / sample.point.length());
    tint.setHex(pigment(sample, slope)).toArray(colors, i * 3);
  });
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  return geo;
}

function rockTint(height, slope, dust, stone, crest) {
  const t = clamp(height + 0.65 * slope);
  return t < 0.55 ? mix(dust, stone, t / 0.55) : mix(stone, crest, (t - 0.55) / 0.45);
}

// 矿脉是一小块有厚度的地形，平底藏在母岩内，切开时也能露出截面。
function closedHeightfield(cols, rows, sample) {
  const points = [], colors = [], indices = [];
  const stride = cols + 1, count = stride * (rows + 1);
  const tint = new THREE.Color();
  let floor = Infinity;
  for (let j = 0; j <= rows; j++) {
    for (let i = 0; i <= cols; i++) {
      const { x, y, z, color } = sample(i, j);
      points.push(x, y, z);
      tint.setHex(color).toArray(colors, colors.length);
      floor = Math.min(floor, y);
    }
  }
  for (let i = 0; i < count; i++) {
    points.push(points[i * 3], floor - 0.035, points[i * 3 + 2]);
    colors.push(colors[i * 3] * 0.46, colors[i * 3 + 1] * 0.46, colors[i * 3 + 2] * 0.46);
  }
  const wall = (a, b) => indices.push(a, a + count, b, b, a + count, b + count);
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const a = j * stride + i, b = a + 1, c = a + stride, d = c + 1;
      indices.push(a, c, b, b, c, d, a + count, b + count, c + count, b + count, d + count, c + count);
      if (!i) wall(a, c);
      if (!j) wall(b, a);
      if (i + 1 === cols) wall(d, b);
      if (j + 1 === rows) wall(c, d);
    }
  }
  const geo = indexedGeometry(points, indices);
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  return geo;
}

// 半个像素落在每个格子的中心；这套经纬与 SphereGeometry 的 UV 同向。
function globeGrid(w) {
  const h = w / 2;
  const lon = Float64Array.from({ length: w }, (_, i) => ((i + 0.5) / w - 0.5) * TAU);
  const lat = Float64Array.from({ length: h }, (_, j) => (0.5 - (j + 0.5) / h) * PI);
  return { w, h, lon, lat, cosLon: lon.map(Math.cos), sinLon: lon.map(Math.sin),
    cosLat: lat.map(Math.cos), sinLat: lat.map(Math.sin) };
}

function globePixels(grid, visit) {
  const { w, h, cosLon, sinLon, cosLat, sinLat } = grid;
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      visit(j * w + i, cosLat[j] * cosLon[i], sinLat[j], -cosLat[j] * sinLon[i], i, j);
    }
  }
}

// 笔尖有真实的角半径：在极区自动铺宽经度，跨过接缝的只盖一次。
function sphericalBrush(grid, lon, lat, radius, visit) {
  const { w, h, cosLon, sinLon, cosLat, sinLat } = grid;
  const l = lon * DEG, b = lat * DEG, sl = Math.sin(l), cl = Math.cos(l);
  const sb = Math.sin(b), cb = Math.cos(b), limit = Math.cos(radius);
  const center = (lon / 360 + 0.5) * w - 0.5;
  const first = Math.max(0, Math.floor((0.5 - (b + radius) / PI) * h));
  const last = Math.min(h - 1, Math.floor((0.5 - (b - radius) / PI) * h));
  for (let j = first; j <= last; j++) {
    const c = cosLat[j], s = sinLat[j];
    const edge = (limit - s * sb) / Math.max(1e-12, c * cb);
    if (edge > 1) continue;
    const span = Math.acos(clamp(edge, -1, 1)) * w / TAU;
    const start = Math.ceil(center - span), stop = Math.min(start + w - 1, Math.floor(center + span));
    for (let k = start; k <= stop; k++) {
      const i = ((k % w) + w) % w;
      const dl = cosLon[i] * cl + sinLon[i] * sl;
      visit(j * w + i, c * (sinLon[i] * cl - cosLon[i] * sl), s * cb - c * sb * dl);
    }
  }
}

function ovalField(grid, ovals, noise) {
  const field = new Float32Array(grid.w * grid.h);
  for (const [lon, lat, width, height, angle] of ovals) {
    const a = angle * DEG, ca = Math.cos(a), sa = Math.sin(a);
    const rx = Math.sin(width * DEG), ry = Math.sin(height * DEG);
    sphericalBrush(grid, lon, lat, Math.max(width, height) * 1.28 * DEG, (p, u, v) => {
      const x = (u * ca + v * sa) / rx, y = (v * ca - u * sa) / ry;
      const d = Math.sqrt(x * x + y * y) + (noise(u * 14, v * 14, lon) - 0.5) * 0.26;
      field[p] = Math.max(field[p], 1 - smooth(0.62, 1.13, d));
    });
  }
  return field;
}

// ───────── 小行星：被撞豁的铁石，裂口里有几道亮矿 ─────────

function asteroidCrust(random) {
  const noise = valueNoise(random);
  const sites = [
    [-63, 43, 0.42, 0.28], [-111, 24, 0.23, 0.15], [8, 19, 0.32, 0.21],
    [109, 39, 0.35, 0.23], [174, -3, 0.36, 0.24], [74, -40, 0.28, 0.19],
    [-67, -39, 0.31, 0.21], [-161, -25, 0.20, 0.13], [11, -66, 0.20, 0.12],
    [-157, 60, 0.18, 0.11], [52, 65, 0.19, 0.13],
  ].map(([lon, lat, radius, depth]) => ({ n: direction(lon, lat), radius, depth }));
  return n => {
    const { x, y, z } = n;
    const fold = fbm(noise, x * 2.8, y * 2.8, z * 2.8);
    const grain = noise(x * 10 + 4, y * 10, z * 10);
    let dent = 0, lip = 0, dust = 0;
    for (const site of sites) {
      const distanceSq = 2 * (1 - n.dot(site.n));
      if (distanceSq >= 1.9 * site.radius * site.radius) continue;
      const t = Math.sqrt(Math.max(0, distanceSq)) / site.radius + (grain - 0.5) * 0.10;
      const bowl = 1 - smooth(0.22, 1.01, t);
      lip += site.depth * 0.43 * (1 - smooth(0, 0.31, Math.abs(t - 0.98)));
      dent += site.depth * bowl;
      dust = Math.max(dust, bowl);
    }
    const r = 1.02 + (fold - 0.5) * 0.33 + (grain - 0.5) * 0.036
      + 0.087 * x * z - 0.053 * (2 * x * x - 1) * y - dent + lip;
    const point = new V3(1.02 * x + 0.075 * y, (0.60 + 0.055 * x) * y + 0.068 * x,
      (0.72 - 0.075 * x) * z + 0.045 * x * y).multiplyScalar(r);
    return { point, height: 0.44 + (fold - 0.49) * 1.6 + (grain - 0.5) * 0.24 + lip * 3.3 - dust * 0.40 };
  };
}

function oreSeam(group, crust, mat, lon, lat, bearing, path, width, silver) {
  const n = direction(lon, lat), { along, across } = basis(n, bearing * DEG);
  const origin = crust(n).point;
  const tarnish = silver ? 0x607b80 : 0x865734, flash = silver ? 0xd3dee0 : 0xf1c878;
  const geo = closedHeightfield(path.length - 1, 2, (i, j) => {
    const [u, v] = path[i], t = i / (path.length - 1);
    const half = width * (0.22 + 0.78 * Math.sin(t * PI)) * (1 + 0.15 * Math.sin(i * 7));
    const sample = n.clone().addScaledVector(along, u).addScaledVector(across, v + (j - 1) * half).normalize();
    const delta = crust(sample).point.sub(origin);
    const ridge = j === 1 ? 1 : 0;
    return { x: delta.dot(along), y: delta.dot(n) + 0.011 + 0.020 * ridge, z: delta.dot(across),
      color: mix(tarnish, flash, (ridge ? 0.85 : 0.34) + 0.13 * Math.cos(i * 2.2 + j)) };
  });
  const vein = add(group, silver ? '镍铁矿线' : '黄铁矿脉', geo, mat);
  vein.position.copy(origin);
  vein.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(along, n, across));
}

function buildAsteroid() {
  const group = new THREE.Group(), random = seeded(0x57a901);
  const crust = asteroidCrust(random);
  const basalt = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.94, flatShading: true });
  const ore = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0.58, flatShading: true });
  add(group, '撞击角砾岩', displacedIco(16, crust, (s, slope) =>
    rockTint(s.height, slope, 0x3e383b, 0x836e62, 0xc8aa91)), basalt);
  const ledges = [[-112, 48, 0.14], [-123, 46, 0.080], [131, 8, 0.13], [34, -24, 0.091]];
  for (const [lon, lat, size] of ledges) {
    const n = direction(lon, lat), { along, across } = basis(n, random() * PI);
    const noise = valueNoise(random);
    const geo = displacedIco(1, d => {
      const grain = noise(d.x * 2, d.y * 2, d.z * 2);
      return { point: d.multiplyScalar(0.78 + grain * 0.40), height: 0.22 + grain * 0.58 };
    }, (s, slope) => rockTint(s.height, slope, 0x524545, 0x927461, 0xbfa692));
    const rock = add(group, '崩落巨砾', geo, basalt);
    rock.position.copy(crust(n).point).addScaledVector(n, -0.022);
    rock.scale.set(size * 1.26, size * 0.76, size);
    rock.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(along, n, across));
  }
  const seam = [[-0.37, -0.04], [-0.26, -0.015], [-0.15, -0.055], [-0.06, 0.018],
    [0.045, 0.009], [0.13, 0.066], [0.23, 0.043], [0.34, 0.10]];
  oreSeam(group, crust, ore, -33, 58, -28, seam, 0.038, false);
  oreSeam(group, crust, ore, -33, 58, -28, [[-0.06, 0.018], [-0.01, 0.105], [0.07, 0.15], [0.12, 0.23]], 0.021, false);
  oreSeam(group, crust, ore, 141, -24, 58, seam, 0.034, true);
  oreSeam(group, crust, ore, -85, -7, 19, seam.slice(1, 7), 0.025, false);
  return finish(group);
}

// ───────── 冰卫星：老断层发锈，新裂隙露出蓝冰 ─────────

function brokenIce(grid, random, noise) {
  const ice = new Uint32Array(grid.w * grid.h);
  const regions = [[-61, 35, 18, 10, -24], [39, -16, 22, 12, 34], [157, 52, 16, 12, 12],
    [-148, -41, 23, 11, -41], [101, 8, 11, 8, 4]];
  for (const [lon, lat, width, height, bearing] of regions) {
    const a = bearing * DEG, ca = Math.cos(a), sa = Math.sin(a);
    const rx = Math.sin(width * DEG), ry = Math.sin(height * DEG);
    const sites = [];
    for (let i = 0; i < 34; i++) sites.push([(random() - 0.5) * 2.5, (random() - 0.5) * 2.5, random()]);
    sphericalBrush(grid, lon, lat, width * 1.22 * DEG, (p, u, v) => {
      const frost = noise(u * 21, v * 21, lon);
      const x = (ca * u + sa * v) / rx, y = (ca * v - sa * u) / ry;
      const mask = 1 - smooth(0.69, 1.08, Math.hypot(x, y) + (frost - 0.5) * 0.26);
      if (!mask) return;
      let near = Infinity, next = Infinity, tilt = 0;
      for (const [cx, cy, angle] of sites) {
        const dx = cx - x, dy = (cy - y) * ry / rx;
        const d = dx * dx + dy * dy;
        if (d < near) {
          next = near;
          near = d;
          tilt = angle;
        } else if (d < next) {
          next = d;
        }
      }
      const gap = Math.sqrt(next) - Math.sqrt(near);
      const plate = mix(0xa2bfcd, 0xe5ece5, tilt * 0.72 + frost * 0.28);
      const color = mix(0x759ba7, plate, smooth(0.003, 0.055, gap));
      ice[p] = (Math.round(mask * 198) << 24) | color;
    });
  }
  return ice;
}

function iceMap() {
  const random = seeded(0xe0209a), noise = valueNoise(random), grid = globeGrid(512);
  const data = new Uint8ClampedArray(grid.w * grid.h * 4);
  const faults = [];
  for (let i = 0; i < 22; i++) {
    const normal = direction((i * 137.5 + 19) % 360, 8 + (i * 23) % 63);
    const { along, across } = basis(normal, random() * TAU);
    const major = i >= 15;
    faults.push({ normal, along, across, offset: (random() - 0.5) * 1.12, phase: random() * TAU,
      span: major ? 3.1 + random() * 2.7 : 1.2 + random() * 2.5,
      width: major ? 0.020 + random() * 0.012 : 0.008 + random() * 0.009,
      scallops: 4 + Math.floor(random() * 5), rust: i % 3 !== 1, major });
  }
  for (const f of faults) {
    f.fork = (random() - 0.52) * f.span * 0.66;
    f.run = 0.46 + random() * 0.64;
    f.spread = (random() < 0.5 ? -1 : 1) * (0.105 + random() * 0.095);
  }
  const chaos = brokenIce(grid, random, noise);
  globePixels(grid, (p, x, y, z) => {
    const clouds = fbm(noise, x * 3.1, y * 3.1, z * 3.1);
    const splinter = noise(x * 21 + 4, y * 21, z * 21);
    let color = mix(0xaacbd9, 0xf1f8ed, smooth(0.24, 0.72, clouds));
    if (chaos[p]) color = mix(color, chaos[p] & 0xffffff, (chaos[p] >>> 24) / 255);
    for (const f of faults) {
      const pole = f.normal;
      const side = x * pole.x + y * pole.y + z * pole.z - f.offset;
      if (Math.abs(side) > (f.major ? 0.32 : 0.17)) continue;
      const a = f.along, b = f.across;
      const t = Math.atan2(x * b.x + y * b.y + z * b.z, x * a.x + y * a.y + z * a.z);
      if (Math.abs(t) >= f.span * 0.5) continue;
      const bend = 0.050 * Math.sin(t * 3 + f.phase) + 0.038 * Math.abs(Math.sin(t * f.scallops + f.phase))
        + (clouds - 0.5) * 0.048 + (splinter - 0.5) * 0.010;
      const d = side - bend, fade = smooth(0, 0.29, f.span * 0.5 - Math.abs(t));
      const width = f.width * (0.74 + 0.42 * clouds + 0.14 * Math.sin(8 * t + f.phase)) * (0.42 + 0.58 * fade);
      const fork = (t - f.fork) / f.run;
      if (f.major && fork > 0 && fork < 1) {
        const split = f.spread * fork + 0.024 * Math.sin(9 * fork) * fork;
        const tip = (1 - smooth(0.54, 1, fork)) * fade;
        const hairline = 1 - smooth(0.09, 0.72, Math.abs(d - split) / width);
        color = mix(color, f.rust ? 0xad8a74 : 0x6d9eac, tip * hairline * 0.76);
      }
      if (Math.abs(d) > width * 2.2) continue;
      const shoulder = (1 - smooth(0.7, 2.2, Math.abs(d) / width)) * fade;
      color = mix(color, f.rust ? 0xc3ab98 : 0x8dcbd6, shoulder * 0.81);
      const split = (1 - smooth(0.32, 1.0, Math.abs(d) / width)) * fade;
      color = mix(color, f.rust ? 0x985e45 : 0x407e8c, split * (f.major ? 0.94 : 0.72));
      if (f.major) {
        const ledge = 1 - smooth(0.08, 0.54, Math.abs(d / width - 0.90));
        color = mix(color, 0xe5f5ed, ledge * fade * 0.90);
      }
    }
    paint(data, p, color, (splinter - 0.5) * 6);
  });
  return canvasTexture(grid.w, grid.h, data);
}

// ───────── 月亮：月海在朝日的一面，背面是密密的古老环形山 ─────────

function ejectaRays(grid, layer, lon, lat, extent, count, random, noise) {
  const angle = random() * TAU, rays = [];
  for (let i = 0; i < count; i++) {
    rays.push({ offset: (random() - 0.5) * 0.29, bend: (random() - 0.5) * 0.28,
      length: extent * (0.51 + 0.49 * random()), width: 0.013 + random() * 0.020 });
  }
  sphericalBrush(grid, lon + 180, lat, extent * 1.10, (p, u, v) => {
    const radius = Math.sqrt(u * u + v * v);
    const sector = (Math.atan2(v, u) - angle) * count / TAU;
    const i = Math.round(sector), ray = rays[((i % count) + count) % count];
    if (radius > ray.length) return;
    const streak = ((sector - i) * TAU / count - ray.offset - ray.bend * radius) * radius;
    const grain = noise(u * 27, v * 27, lat);
    const brush = (1 - smooth(0.07, 1, Math.abs(streak) / ray.width)) * (0.44 + grain * 0.56);
    layer[p] = Math.max(layer[p], brush * (1 - smooth(0.05, ray.length, radius)));
  });
}

function lunarImpact(grid, shade, relief, lon, lat, radius, age, random) {
  const phase = random() * TAU, oval = 0.91 + random() * 0.15;
  sphericalBrush(grid, lon + 180, lat, radius * 1.45, (p, u, v) => {
    const x = u / radius, y = v / (radius * oval);
    const angle = Math.atan2(y, x);
    const d = Math.sqrt(x * x + y * y) * (1 + 0.035 * Math.sin(3 * angle + phase) + 0.02 * Math.sin(7 * angle - phase));
    if (d > 1.38) return;
    const bowl = 1 - smooth(0.44, 0.96, d);
    const lip = 1 - smooth(0.025, 0.22, Math.abs(d - 0.96));
    const scarp = 1 - smooth(0.04, 0.22, Math.abs(d - 0.73));
    const peak = radius > 0.065 ? 1 - smooth(0.04, 0.27, Math.hypot(x - 0.09, y + 0.06)) : 0;
    const ejecta = (1 - smooth(1.02, 1.38, d)) * smooth(0.97, 1.10, d);
    shade[p] = shade[p] * (1 - bowl * 0.62)
      + age * (-29 * bowl + (35 + 8 * Math.sin(angle + 0.6)) * lip - 16 * scarp + 28 * peak + 7 * ejecta);
    relief[p] = relief[p] * (1 - bowl * 0.52) + age * (35 * lip - 53 * bowl - 11 * scarp + 31 * peak);
  });
}

function moonMaps(width, withBump) {
  const random = seeded(0x74796368), noise = valueNoise(random), grid = globeGrid(width);
  const pixels = grid.w * grid.h;
  // 雨海、风暴洋、澄海、静海和危海的相对位置保留下来。
  const seas = [
    [-47, 17, 21, 32, -23], [-20, 33, 20, 15, 8], [-9, 13, 14, 8, 6],
    [18, 27, 12, 13, -13], [31, 8, 16, 12, 14], [58, 17, 8, 7, 8],
    [52, -6, 12, 14, 25], [35, -16, 8, 7, 20], [-17, -21, 15, 10, -12],
    [-39, -24, 9, 8, -8], [-8, 56, 21, 5, 1], [148, 27, 8, 5, 18],
  ].map(([lon, ...rest]) => [lon + 180, ...rest]);
  const maria = ovalField(grid, seas, noise);
  const rays = new Float32Array(pixels), shade = new Float32Array(pixels), relief = new Float32Array(pixels);
  ejectaRays(grid, rays, -11, -43, 0.89, 13, random, noise);
  ejectaRays(grid, rays, -20, 9, 0.58, 10, random, noise);
  ejectaRays(grid, rays, 103, 36, 0.50, 9, random, noise);
  for (let i = 0; i < 290; i++) {
    const lon = (random() * 2 - 1) * 180, lat = Math.asin(random() * 2 - 1) / DEG;
    if (Math.abs(lon) < 82 && random() < 0.56) continue;
    const radius = 0.014 + 0.115 * random() ** 2.8;
    lunarImpact(grid, shade, relief, lon, lat, radius, 0.43 + random() * 0.49, random);
  }
  const landmarks = [[-11, -43, 0.090], [-20, 9, 0.083], [-9, 58, 0.086], [-39, 24, 0.056],
    [103, 36, 0.062], [163, -9, 0.17], [-151, 38, 0.14], [76, -33, 0.13], [-94, -18, 0.16]];
  for (const [lon, lat, r] of landmarks) lunarImpact(grid, shade, relief, lon, lat, r, 1, random);
  const albedo = new Uint8ClampedArray(pixels * 4);
  const bump = withBump ? new Uint8ClampedArray(pixels * 4) : null;
  globePixels(grid, (p, x, y, z) => {
    const rock = fbm(noise, x * 8 + 4, y * 8, z * 8);
    const grit = noise(x * 76, y * 76, z * 76);
    const highlands = mix(0x96949a, 0xd5d0c5, smooth(0.20, 0.77, rock));
    const basalt = mix(0x565967, 0x82838a, rock);
    const base = mix(mix(highlands, basalt, maria[p] * 0.96), 0xe6e3d7, rays[p] * 0.78);
    paint(albedo, p, base, shade[p] + (grit - 0.5) * 11);
    if (bump) paint(bump, p, 0x848484, relief[p] - maria[p] * 11 + (rock - 0.5) * 16 + (grit - 0.5) * 5);
  });
  const maps = { map: canvasTexture(grid.w, grid.h, albedo) };
  if (bump) maps.bumpMap = canvasTexture(grid.w, grid.h, bump, false);
  return maps;
}

// ───────── 地球：先剪出陆块，再沿海岸铺浅滩，在陆上分水土 ─────────

// 经纬度折线，白令海峡两侧各自收口；南极沿冰架走一整圈。
const continents = [
  // 北美：哈德孙湾从北面深深切入，墨西哥湾和佛罗里达留出轮廓。
  [-168,65, -164,68, -157,71, -146,70, -140,69, -133,69, -127,71, -119,69, -112,68,
    -104,69, -97,68, -95,72, -90,70, -87,68, -82,70, -81,66, -86,64, -92,64, -95,60,
    -92,57, -85,55, -82,55, -80,51, -78,54, -79,58, -77,62, -72,62, -69,59, -65,60,
    -61,57, -59,55, -55,53, -59,50, -65,50, -68,48, -65,48, -64,46, -60,46, -65,44,
    -67,45, -70,43, -70,42, -74,41, -76,38, -75,35, -80,32, -81,30, -80,26, -81,25,
    -83,28, -83,30, -87,30, -89,29, -91,30, -94,29, -97,26, -97,22, -95,19, -91,18,
    -90,21, -87,22, -87,18, -88,16, -84,16, -83,14, -84,11, -82,9, -79,9, -77,8,
    -78,7, -81,8, -83,8, -86,11, -88,13, -92,15, -96,16, -101,17, -105,20, -106,23,
    -110,27, -114,31, -112,27, -110,24, -110,23, -113,25, -115,28, -117,32, -121,35,
    -124,40, -124,46, -123,48, -127,50, -130,54, -135,58, -140,60, -147,61, -151,59,
    -153,59, -158,56, -164,55, -160,57, -157,59, -162,60, -166,62, -161,64],
  // 南美
  [-81,12, -76,11, -72,12, -70,11, -67,11, -64,10, -61,10, -60,8, -56,6, -52,5,
    -50,2, -48,-1, -44,-2, -40,-3, -35,-5, -35,-9, -38,-13, -39,-18, -41,-22, -44,-23,
    -48,-25, -49,-29, -52,-33, -57,-36, -57,-38, -62,-39, -64,-42, -65,-47, -69,-51,
    -66,-55, -70,-55, -75,-51, -75,-47, -74,-43, -72,-40, -73,-36, -72,-30, -70,-25,
    -70,-19, -75,-15, -78,-10, -81,-5, -80,-2, -78,2, -77,5, -78,7, -77,9],
  // 非洲
  [-17,15, -16,20, -13,27, -10,30, -9,32, -6,36, -2,36, 3,37, 10,37, 11,34,
    15,32, 20,31, 22,33, 25,32, 31,31, 33,30, 35,25, 37,22, 39,17, 42,12,
    44,11, 51,12, 50,8, 47,4, 44,1, 42,-1, 40,-5, 40,-10, 41,-15, 37,-18,
    35,-20, 35,-24, 33,-26, 31,-30, 27,-33, 21,-35, 18,-34, 17,-30, 14,-23,
    12,-18, 12,-13, 14,-11, 13,-6, 10,-2, 9,4, 6,4, 4,6, 1,6, -5,5, -8,4,
    -11,7, -14,9, -17,14],
  // 欧亚：北欧、地中海诸半岛、阿拉伯、印度和中南半岛沿同一笔海岸连接。
  [-10,36, -9,43, -3,44, -1,46, -5,48, -2,49, 2,51, 5,52, 8,54, 8,57, 10,58,
    11,55, 13,54, 18,54, 22,55, 24,57, 24,59, 29,60, 23,61, 21,65, 24,66, 22,66,
    17,63, 18,60, 16,57, 13,55, 11,59, 8,58, 5,60, 5,62, 10,64, 14,67, 20,70,
    26,71, 32,70, 39,68, 41,67, 35,66, 40,64, 45,67, 53,68, 59,69, 67,68, 69,73,
    74,73, 74,69, 78,72, 82,72, 88,75, 99,78, 105,77, 106,74, 114,74, 122,73,
    129,71, 137,72, 145,72, 151,70, 160,70, 169,69, 177,70, 181,68, 190,66, 187,64,
    180,65, 177,62, 170,60, 164,58, 163,55, 159,51, 156,52, 156,56, 160,60, 153,59,
    148,59, 144,60, 140,58, 137,55, 141,53, 141,48, 137,46, 134,43, 131,42, 129,40,
    130,37, 128,35, 126,34, 125,38, 122,40, 121,39, 118,39, 119,37, 122,37, 120,34,
    122,31, 120,27, 117,24, 113,22, 109,21, 106,21, 106,17, 109,13, 108,10, 105,9,
    103,11, 101,13, 100,13, 100,8, 104,2, 103,1, 100,4, 98,8, 98,15, 96,16, 95,16,
    93,20, 91,22, 88,22, 85,20, 82,17, 80,15, 80,10, 78,8, 76,9, 74,15, 72,20,
    69,22, 68,24, 62,25, 57,25, 54,27, 50,30, 48,30, 50,26, 52,24, 55,25, 56,26,
    59,23, 58,20, 54,17, 49,15, 44,12, 42,14, 40,19, 38,23, 35,28, 34,28, 32,31,
    35,32, 36,36, 32,36, 29,37, 27,38, 26,40, 29,41, 28,42, 24,41, 24,39,
    23,37, 22,37, 20,40, 17,42, 14,45, 12,45, 13,43, 16,41, 18,40, 16,38,
    15,40, 12,42, 10,44, 8,44, 6,43, 3,43, 2,41, 0,40, -1,38, -5,36],
  // 澳大利亚、南极、格陵兰
  [113,-22, 114,-26, 115,-32, 118,-35, 123,-34, 128,-32, 132,-32, 135,-35,
    137,-35, 139,-37, 145,-39, 150,-37, 153,-29, 153,-25, 150,-21, 147,-18,
    145,-15, 143,-11, 142,-10, 141,-16, 139,-17, 137,-15, 136,-12, 131,-12,
    129,-15, 126,-14, 123,-17, 120,-20, 116,-20],
  [-180,-78, -162,-77, -152,-79, -148,-76, -128,-74, -111,-74, -102,-72, -87,-74,
    -78,-72, -72,-69, -65,-63, -60,-63, -63,-68, -60,-72, -55,-76, -45,-78,
    -35,-77, -25,-75, -13,-71, 1,-70, 16,-70, 30,-69, 46,-67, 57,-66, 69,-68,
    78,-69, 86,-66, 101,-66, 115,-67, 128,-67, 142,-66, 154,-69, 163,-71, 169,-77,
    180,-78, 180,-90, -180,-90],
  [-73,78, -68,76, -59,75, -54,71, -54,68, -50,64, -45,60, -42,60, -40,64, -37,66,
    -32,68, -26,69, -22,71, -25,73, -18,75, -20,78, -16,81, -24,83, -39,84, -52,83, -64,81],
  // 群岛也留出海峡，在小地球上仍能认出日本、英伦和东印度群岛。
  [-91,74, -85,73, -79,72, -76,70, -72,70, -66,67, -62,67, -65,63, -68,62,
    -72,65, -74,64, -79,66, -76,69, -83,70, -87,72],
  [-100,77, -94,76, -87,76, -81,77, -79,80, -63,82, -70,83, -88,83, -94,80],
  [-126,72, -120,71, -115,73, -107,72, -103,73, -106,76, -115,76, -120,74, -125,75],
  [-25,65, -22,63, -15,64, -13,66, -18,67, -23,66],
  [-8,58, -5,59, -2,58, -3,56, -1,54, 2,52, 1,51, -5,50, -3,52, -5,53, -3,55, -6,56],
  [-11,52, -10,55, -7,55, -6,54, -6,52, -9,51],
  [43,-23, 44,-18, 47,-15, 49,-12, 50,-15, 48,-21, 46,-25, 44,-25],
  [130,32, 132,34, 134,34, 136,35, 140,36, 141,40, 140,41, 139,39, 137,37, 133,36, 131,35],
  [140,42, 141,45, 143,44, 146,44, 144,42, 142,42],
  [80,10, 82,8, 81,6, 80,6, 79,8], [120,22, 122,25, 121,25, 120,24],
  [95,6, 99,4, 103,0, 106,-5, 104,-6, 100,-2, 97,2],
  [105,-6, 111,-7, 115,-8, 114,-9, 108,-8],
  [109,2, 113,4, 117,7, 119,5, 117,1, 117,-3, 114,-4, 110,-3],
  [119,-5, 120,1, 125,2, 122,0, 121,-2, 123,-4, 122,-5, 120,-3],
  [131,-1, 134,-2, 137,-2, 142,-3, 148,-6, 151,-10, 148,-10, 144,-8, 141,-9, 138,-8, 136,-5, 132,-4],
  [120,18, 122,19, 122,15, 124,13, 123,12, 120,15], [123,9, 126,9, 126,6, 124,7],
  [166,-46, 169,-44, 172,-41, 174,-41, 173,-43, 169,-47],
  [173,-41, 175,-38, 173,-35, 176,-37, 179,-38, 177,-40, 175,-41],
  [144,-41, 149,-41, 147,-44, 145,-44], [-85,22, -80,22, -77,20, -74,20, -76,21, -79,23, -83,23],
];

const inlandWater = [
  [28,41, 32,42, 36,41, 41,42, 40,44, 36,45, 34,44, 32,46, 29,46, 28,44],
  [48,47, 51,48, 53,46, 51,43, 54,40, 53,37, 49,37, 50,40, 48,43],
  [-92,47, -89,49, -85,48, -84,47, -88,47], [-88,42, -87,46, -85,46, -86,42],
  [31,-1, 33,0, 34,-1, 33,-3, 31,-3],
];

function fillCoasts(grid, mask, outlines, value) {
  const { w, h } = grid;
  for (const poly of outlines) {
    for (let j = 0; j < h; j++) {
      const lat = grid.lat[j] / DEG, cuts = [];
      for (let a = poly.length - 2, b = 0; b < poly.length; a = b, b += 2) {
        const y0 = poly[a + 1], y1 = poly[b + 1];
        if ((y0 > lat) === (y1 > lat)) continue;
        cuts.push(lerp(poly[a], poly[b], (lat - y0) / (y1 - y0)));
      }
      cuts.sort((a, b) => a - b);
      for (let k = 0; k < cuts.length; k += 2) {
        const first = Math.ceil((cuts[k] / 360 + 0.5) * w - 0.5);
        const end = Math.ceil((cuts[k + 1] / 360 + 0.5) * w - 0.5);
        for (let i = first; i < end; i++) mask[j * w + ((i % w) + w) % w] = value;
      }
    }
  }
}

// 两侧各接一小段太平洋，让大陆架穿过换日线时保持连续。
function coastDistance(grid, land) {
  const { w, h } = grid, pad = Math.ceil(w / 8), stride = w + pad * 2;
  const field = new Float32Array(stride * h);
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < stride; i++) {
      const col = (i - pad + w) % w, p = j * w + col;
      const edge = land[p] !== land[j * w + (col + 1) % w] || land[p] !== land[j * w + (col + w - 1) % w]
        || (j > 0 && land[p] !== land[p - w]) || (j + 1 < h && land[p] !== land[p + w]);
      field[j * stride + i] = edge ? 0.4 : 1000;
    }
  }
  for (const step of [1, -1]) {
    for (let j = step > 0 ? 0 : h - 1; j >= 0 && j < h; j += step) {
      const dx = grid.cosLat[j], diag = Math.hypot(1, dx), prev = j - step;
      for (let i = step > 0 ? 0 : stride - 1; i >= 0 && i < stride; i += step) {
        const p = j * stride + i;
        let d = field[p];
        if (i - step >= 0 && i - step < stride) d = Math.min(d, field[p - step] + dx);
        if (prev >= 0 && prev < h) {
          const q = prev * stride + i;
          d = Math.min(d, field[q] + 1);
          if (i > 0) d = Math.min(d, field[q - 1] + diag);
          if (i + 1 < stride) d = Math.min(d, field[q + 1] + diag);
        }
        field[p] = d;
      }
    }
  }
  const out = new Float32Array(w * h);
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) out[j * w + i] = field[j * stride + i + pad] * 512 / w;
  }
  return out;
}

function earthClouds(grid, noise) {
  const cover = new Float32Array(grid.w * grid.h);
  globePixels(grid, (p, x, y, z) => {
    const wind = 0.88 * Math.sin(y * 4.3 - 0.4) + 0.18 * Math.sin(y * 11.2);
    const c = Math.cos(wind), s = Math.sin(wind), u = c * x - s * z, v = s * x + c * z;
    const cells = fbm(noise, u * 3.5, y * 9 + 11, v * 3.5);
    const wisps = noise(u * 8 + cells, y * 28, v * 8);
    const vapor = noise(x * 2.7 + 9, y * 3, z * 2.7);
    const front = 1 - smooth(0.012, 0.095, Math.abs(cells + 0.075 * wisps - 0.56));
    cover[p] = clamp(smooth(0.51, 0.72, cells) * 0.44 + front * smooth(0.38, 0.78, vapor) * 0.48
      + (wisps - 0.5) * 0.16 - 0.055, 0, 0.84);
  });
  // 锋面拖着轻薄的卷云，云眼留一块干净的海色。
  const storms = [[-46, 38, 22, 0.4], [-141, 19, 15, 2.7], [72, -42, 26, 1.1],
    [156, 43, 24, 2.1], [-94, -48, 19, -1.4]];
  for (const [lon, lat, size, turn] of storms) {
    sphericalBrush(grid, lon, lat, size * 1.2 * DEG, (p, u, v) => {
      const radius = Math.hypot(u * 0.88, v * 1.14) / (size * DEG);
      if (radius >= 1.03) return;
      const fleck = noise(u * 39, v * 39, lon);
      const bearing = Math.sign(lat) * Math.atan2(v * 1.14, u * 0.88) - turn;
      const phase = bearing - (4.2 + size * 0.037) * radius + (fleck - 0.5) * 0.72;
      const arm = (a, spread) => 1 - smooth(0.025, spread, 2 * Math.max(0.14, radius) * Math.abs(Math.sin(a * 0.5)));
      const edge = 1 - smooth(0.42, 1.03, radius + 0.11 * Math.sin(bearing));
      const vapor = Math.max(arm(phase, 0.32), 0.57 * arm(phase + 2.5, 0.23)) * (0.49 + fleck * 0.51);
      const eye = smooth(0.045, 0.14, radius);
      cover[p] = Math.max(cover[p] * (1 - 0.55 * edge), vapor * edge) * eye;
    });
  }
  return cover;
}

function earthMaps(width, shell) {
  const noise = valueNoise(seeded(0x0ceab105)), grid = globeGrid(width), pixels = grid.w * grid.h;
  const land = new Uint8Array(pixels);
  fillCoasts(grid, land, continents, 1);
  fillCoasts(grid, land, inlandWater, 0);
  const coast = coastDistance(grid, land);
  const dry = ovalField(grid, [[13, 24, 30, 12, -2], [48, 23, 13, 9, 5], [134, -25, 16, 10, -14],
    [20, -24, 9, 7, 5], [91, 41, 17, 6, -2], [-111, 34, 9, 6, 18], [-69, -24, 8, 2.5, 76]], noise);
  const forest = ovalField(grid, [[-63, -4, 20, 10, -3], [22, 1, 13, 8, 6], [104, 6, 24, 12, -13],
    [-85, 36, 10, 5, 30], [80, 59, 33, 8, -4], [-106, 55, 25, 7, 0]], noise);
  const ridges = ovalField(grid, [[-72, -36, 15, 2.8, 83], [-70, -17, 12, 3, -73], [-76, -3, 11, 2.6, -77],
    [-108, 40, 12, 3.7, -55], [-121, 54, 12, 3.3, -52], [-101, 24, 8, 2, -49],
    [81, 30, 14, 3.5, -9], [66, 35, 8, 3.5, 31], [11, 46, 5, 2, 5],
    [37, 7, 9, 2.5, 72], [145, -6, 6, 2, -12], [149, -29, 9, 2, -68]], noise);
  const cover = earthClouds(grid, noise), albedo = new Uint8ClampedArray(pixels * 4);
  const rough = new Uint8ClampedArray(pixels * 4), clouds = shell ? new Uint8ClampedArray(pixels * 4) : null;
  globePixels(grid, (p, x, y, z, i, j) => {
    const lat = grid.lat[j] / DEG, lon = grid.lon[i] / DEG;
    const weather = fbm(noise, x * 5.8, y * 5.8 + 2, z * 5.8);
    const ripple = noise(x * 25, y * 25 + 8, z * 25), depth = coast[p];
    let color, matte;
    if (land[p]) {
      color = mix(0x73ad6a, 0xb1bf72, smooth(0.26, 0.75, weather));
      const taiga = smooth(43, 62, Math.abs(lat) + 8 * (weather - 0.5));
      color = mix(color, 0x57968a, taiga * 0.82);
      color = mix(color, mix(0x247f60, 0x579e65, weather), forest[p] * 0.94);
      const dunes = smooth(0.17, 0.82, weather + (ripple - 0.5) * 0.24);
      color = mix(color, mix(0xce9d56, 0xf2d78b, dunes), dry[p]);
      const mountain = ridges[p] * (0.68 + 0.32 * ripple);
      color = mix(color, mix(0x907d60, 0xb9a57e, weather), smooth(0.1, 0.74, mountain) * 0.91);
      color = mix(color, 0xf0eee0, smooth(0.70, 0.98, mountain));
      const frost = smooth(62, 79, Math.abs(lat) + 9 * (weather - 0.5));
      const ice = lat < -60 || (lon < -15 && lon > -66 && lat > 61)
        ? Math.max(frost, smooth(0.5, 5.5, depth) * 0.98) : frost;
      color = mix(color, mix(0xc4e1de, 0xf3f5e9, weather), ice);
      color = mix(color, ice > 0.6 ? 0xe9f3eb : 0xc8c38f, (1 - smooth(0.35, 1.8, depth)) * 0.34);
      matte = 202 + 39 * weather;
    } else {
      const shoal = 1 - smooth(0, 9.4 + 7 * (weather - 0.5), depth);
      const trench = smooth(0.29, 0.72, weather + 0.04 * ripple);
      color = mix(0x123f80, 0x206dac, trench);
      color = mix(color, 0x248fa8, shoal * 0.92);
      color = mix(color, 0x67ccbe, (1 - smooth(0.3, 2.8, depth)) * 0.79);
      matte = 55 + 23 * ripple + 11 * shoal;
      const floes = Math.max(smooth(77, 82, lat + 8 * (weather - 0.5)),
        smooth(62, 71, -lat) * (1 - smooth(0.5, 4.8, depth)) * 0.74);
      color = mix(color, mix(0xb0d9e0, 0xe4f3ee, ripple), floes);
      matte = lerp(matte, 152, floes);
    }
    const alpha = cover[p];
    if (clouds) {
      paint(clouds, p, mix(0xd2e3ee, 0xfffdf0, alpha), 0, alpha * 247);
    } else {
      color = mix(color, 0xf3f5eb, alpha * 0.87);
      matte = lerp(matte, 213, alpha);
    }
    paint(albedo, p, color, (ripple - 0.5) * 4);
    paint(rough, p, 0, matte);
  });
  const maps = { map: canvasTexture(grid.w, grid.h, albedo), roughnessMap: canvasTexture(grid.w, grid.h, rough, false) };
  if (clouds) maps.clouds = canvasTexture(grid.w, grid.h, clouds);
  return maps;
}

function earthBody(group, radius, width, shells) {
  const maps = earthMaps(width, shells);
  const geometry = new THREE.SphereGeometry(radius, 48, 32).rotateY(-95 * DEG);
  add(group, '大陆与洋盆', geometry, new THREE.MeshStandardMaterial({
    map: maps.map, roughnessMap: maps.roughnessMap, roughness: 1,
  }));
  if (shells) {
    const cloud = add(group, '对流云层', geometry, new THREE.MeshStandardMaterial({
      map: maps.clouds, transparent: true, depthWrite: false, roughness: 0.94,
    }), false);
    cloud.scale.setScalar(1.014);
    const air = add(group, '大气蓝边', geometry, new THREE.MeshBasicMaterial({
      color: 0x5ba9ff, side: THREE.BackSide, blending: THREE.AdditiveBlending, transparent: true, opacity: 0.46, depthWrite: false,
    }), false);
    air.scale.setScalar(1.033);
    air.renderOrder = 1;
  }
}

// ───────── 带环行星：金色带状云、六边形极涡和分层的冰环 ─────────

function gasMap(noise) {
  const grid = globeGrid(512), data = new Uint8ClampedArray(grid.w * grid.h * 4);
  const bands = [
    [-90, 0x867c84], [-73, 0xb19c92], [-62, 0xd5b486], [-53, 0xbb8a69], [-47, 0xe8c99c],
    [-36, 0xe6bc89], [-30, 0xb98162], [-24, 0xd09e74], [-16, 0xe9cda3], [-8, 0xf4dca9],
    [5, 0xe9c28d], [13, 0xdfb083], [18, 0xb7765c], [25, 0xe5b68a], [32, 0xf1d4a1],
    [43, 0xd1aa7d], [48, 0xe4c494], [57, 0xbfaa8f], [63, 0xd0b996],
  ];
  globePixels(grid, (p, x, y, z, i, j) => {
    const lat = grid.lat[j] / DEG, lon = grid.lon[i];
    const curl = fbm(noise, x * 5 + 3, y * 8, z * 5);
    const silk = noise(x * 11, y * 34 + 3 * curl, z * 11);
    const jet = lat + 5.8 * (curl - 0.5) + 1.6 * (silk - 0.5) + 1.2 * Math.sin(3 * lon + 7 * y) * grid.cosLat[j];
    let band = 0;
    while (band + 1 < bands.length && jet >= bands[band + 1][0] - 1.8) band++;
    const [edge, tone] = bands[band];
    let color = band ? mix(bands[band - 1][1], tone, smooth(edge - 1.8, edge + 1.8, jet)) : tone;
    const thread = 1 - smooth(0, 0.78, Math.abs(jet - edge - 3));
    color = mix(color, 0xf4daaf, thread * 0.33);
    // 从环面掠过的光在南半球留弯影，卡西尼缝在暗带中漏进一丝光。
    const sunward = clamp(0.5 - 0.44 * x + 0.27 * z);
    const shadow = lat + 3 + 18 * sunward;
    const shade = (1 - smooth(3.4, 7.4, Math.abs(shadow))) * (0.12 + 0.35 * sunward);
    const slit = 1 - smooth(0.2, 1.45, Math.abs(shadow + 2.3));
    color = mix(color, 0x73594f, shade * (1 - 0.53 * slit));
    const hex = lat - 1.65 * Math.cos(6 * lon + 0.7) + 2.3 * (curl - 0.5);
    color = mix(color, 0x938e80, smooth(66, 69, hex));
    color = mix(color, 0xdac7a0, (1 - smooth(0.5, 2.0, Math.abs(hex - 72))) * 0.80);
    color = mix(color, 0x778e89, smooth(75, 82, lat + (curl - 0.5) * 3));
    color = mix(color, 0x64626e, smooth(84, 87.5, lat));
    paint(data, p, color, (curl - 0.5) * 15 + (silk - 0.5) * 9 + 1.9 * Math.sin(jet * 2.4));
  });
  for (const [lon, lat, rx, ry, turn] of [[-72, 25, 0.32, 0.115, 0.13], [109, -33, 0.18, 0.072, -0.08]]) {
    sphericalBrush(grid, lon, lat, rx * 1.35, (p, u, v) => {
      const x = u / rx, y = (v - u * turn) / ry;
      const fibre = noise(u * 23, v * 35, lat);
      const r = Math.hypot(x, y) + (fibre - 0.5) * 0.12;
      if (r > 1.23) return;
      const a = Math.atan2(y, x);
      const wake = 1 - smooth(0.035, 0.20, Math.abs(r - 0.98));
      const swirl = 0.5 + 0.5 * Math.sin(12 * r - a * 2 + fibre * 1.3);
      let color = mix(0xc88362, 0xf6d39b, 0.22 + 0.67 * swirl);
      color = mix(color, 0xffe7b7, (1 - smooth(0.37, 0.65, r)) * 0.55);
      color = mix(color, 0xa76c55, wake * 0.71);
      const k = p * 4, base = (data[k] << 16) | (data[k + 1] << 8) | data[k + 2];
      paint(data, p, mix(base, color, 1 - smooth(0.80, 1.23, r)));
    });
  }
  return canvasTexture(grid.w, grid.h, data);
}

function iceRings(random) {
  const w = 512, h = 4, data = new Uint8ClampedArray(w * h * 4);
  const zones = [[0, 0xa29492, 42], [0.10, 0xceaf93, 98], [0.20, 0x907d7c, 75],
    [0.29, 0xd7bd9e, 170], [0.36, 0xf5deac, 239], [0.48, 0xe7c38e, 242],
    [0.56, 0xffe9c3, 251], [0.68, 0xeed2a5, 245], [0.74, 0xa49a97, 164],
    [0.81, 0xebd4b6, 220], [0.90, 0xc3ac98, 187], [0.98, 0xefd7ad, 182], [1, 0xb5a492, 84]];
  const threads = [];
  for (let i = 0; i < 55; i++) threads.push([random(), 0.001 + random() * 0.005, (random() - 0.54) * 42]);
  for (let i = 0, band = 0; i < w; i++) {
    const u = (i + 0.5) / w;
    while (u > zones[band + 1][0]) band++;
    const [a, c0, alpha0] = zones[band], [b, c1, alpha1] = zones[band + 1];
    const t = smooth(a, b, u), color = mix(c0, c1, t);
    let light = 3.5 * Math.sin(u * 426) + 2.5 * Math.sin(u * 718);
    for (const [r, width, contrast] of threads) light += contrast * (1 - smooth(0, width, Math.abs(u - r)));
    const cassini = smooth(0.034, 0.043, Math.abs(u - 0.719));
    const encke = smooth(0.006, 0.012, Math.abs(u - 0.918));
    const alpha = (lerp(alpha0, alpha1, t) + light * 0.73) * cassini * encke * smooth(0, 0.018, u) * smooth(0, 0.009, 1 - u);
    for (let j = 0; j < h; j++) paint(data, j * w + i, color, light, alpha);
  }
  return canvasTexture(w, h, data, true, false);
}

function buildRinged() {
  const group = new THREE.Group(), random = seeded(0xca551a1), radius = 0.6875;
  const body = add(group, '金色喷流带', new THREE.SphereGeometry(radius, 64, 40),
    new THREE.MeshStandardMaterial({ map: gasMap(valueNoise(random)), roughness: 0.72 }));
  body.scale.y = 0.92;
  body.receiveShadow = true;
  const inner = radius * 1.20, outer = radius * 2.20;
  const geo = new THREE.RingGeometry(inner, outer, 160);
  const pos = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, (Math.hypot(pos.getX(i), pos.getY(i)) - inner) / (outer - inner), 0.5);
  }
  geo.rotateX(-PI / 2);
  const ring = add(group, '冰粒环与卡西尼缝', geo, new THREE.MeshStandardMaterial({
    map: iceRings(random), roughness: 0.85, emissive: 0x503a27, emissiveIntensity: 0.31,
    side: THREE.DoubleSide, transparent: true, depthWrite: false, alphaTest: 0.035, forceSinglePass: true,
  }));
  ring.receiveShadow = true;
  glow(group, 0xfac786, 2.35, 0.17);
  return finish(group);
}

// ───────── 地月系：轨道上留足空隙，空间站用成对的蓝色太阳翼辨认 ─────────

function station(group, x, y, z, yaw, size, materials, pairs) {
  const frame = new THREE.Group();
  frame.position.set(x, y, z);
  frame.rotation.set(0.10, yaw, -0.12);
  frame.scale.setScalar(size);
  group.add(frame);
  const { hull, foil, solar } = materials;
  const bus = add(frame, '舱段', new THREE.CylinderGeometry(0.016, 0.016, 0.054, 8), hull);
  bus.geometry.rotateX(PI / 2);
  add(frame, '镀金桁架', new THREE.BoxGeometry(0.135, 0.009, 0.012), foil);
  const panel = new THREE.BoxGeometry(pairs === 2 ? 0.031 : 0.046, 0.008, 0.039);
  for (const side of [-1, 1]) {
    for (let k = 0; k < pairs; k++) {
      const wing = add(frame, '太阳翼', panel, solar);
      wing.position.x = side * (0.040 + 0.037 * k);
    }
  }
}

function buildPair() {
  const group = new THREE.Group();
  earthBody(group, 0.30, 256, false);
  const moon = add(group, '伴月', new THREE.SphereGeometry(0.09, 48, 32),
    new THREE.MeshStandardMaterial({ ...moonMaps(192, false), roughness: 0.94 }));
  moon.position.x = 0.92;
  const geo = new THREE.TorusGeometry(0.92, 0.0095, 6, 112).rotateX(-PI / 2);
  const pos = geo.attributes.position, colors = [], tint = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const light = smooth(-0.90, 0.92, pos.getX(i) - 0.20 * pos.getZ(i));
    tint.setHex(mix(0x5176ac, 0xa3dcff, light)).toArray(colors, i * 3);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  add(group, '月球轨迹', geo, new THREE.MeshBasicMaterial({ vertexColors: true }));
  const materials = {
    hull: new THREE.MeshStandardMaterial({ color: 0xe9ecdb, metalness: 0.26, roughness: 0.48 }),
    foil: new THREE.MeshStandardMaterial({ color: 0xe7ae58, metalness: 0.42, roughness: 0.4 }),
    solar: new THREE.MeshStandardMaterial({ color: 0x396bb0, emissive: 0x132655, roughness: 0.32, metalness: 0.29 }),
  };
  station(group, -0.43, 0.055, 0.24, -0.43, 1, materials, 2);
  station(group, 0.34, -0.027, -0.40, 0.81, 0.74, materials, 1);
  glow(group, 0x71baff, 1.38, 0.26);
  return finish(group);
}

export const HD = {
  asteroid() {
    return buildAsteroid();
  },
  icemoon() {
    const group = new THREE.Group();
    add(group, '板块冰壳', new THREE.SphereGeometry(0.75, 64, 40),
      new THREE.MeshStandardMaterial({ map: iceMap(), roughness: 0.30 }));
    glow(group, 0x91e8ff, 2.10, 0.17);
    return finish(group);
  },
  moon() {
    const group = new THREE.Group();
    add(group, '月海与高地', new THREE.SphereGeometry(0.75, 64, 40),
      new THREE.MeshStandardMaterial({ ...moonMaps(512, true), roughness: 0.96, bumpScale: 0.013 }));
    return finish(group);
  },
  earth() {
    const group = new THREE.Group();
    earthBody(group, 0.75, 512, true);
    glow(group, 0x61b5ff, 2.13, 0.28);
    return finish(group);
  },
  ringed() {
    return buildRinged();
  },
  earthmoon() {
    return buildPair();
  },
};
