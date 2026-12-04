// 能切的东西的 3D 模型：assets/models/ 里有的用外部模型，没有的用基本几何体现拼。
import * as THREE from './vendor/three.module.min.js';
import { GLTFLoader } from './vendor/jsm/loaders/GLTFLoader.js';

const V3 = THREE.Vector3;
const rnd = (a, b) => a + Math.random() * (b - a);

// ───────── 小工具 ─────────

const matCache = new Map();
function mat(color, o = {}) {
  const key = `${color}|${o.rough ?? 0.75}|${o.metal ?? 0}|${o.flat ? 1 : 0}|${o.emi ?? 0}|${o.op ?? 1}|${o.side ?? 0}`;
  let m = matCache.get(key);
  if (!m) {
    m = new THREE.MeshStandardMaterial({
      color,
      roughness: o.rough ?? 0.75,
      metalness: o.metal ?? 0,
      flatShading: !!o.flat,
      emissive: o.emi ?? 0x000000,
      transparent: (o.op ?? 1) < 1,
      opacity: o.op ?? 1,
      side: o.side ?? THREE.FrontSide,
    });
    matCache.set(key, m);
  }
  return m;
}

function add(g, geo, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const me = new THREE.Mesh(geo, m);
  me.position.set(x, y, z);
  me.rotation.set(rx, ry, rz);
  me.castShadow = true;
  g.add(me);
  return me;
}

const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const cyl = (rt, rb, h, s = 20) => new THREE.CylinderGeometry(rt, rb, h, s);
const sph = (r, w = 28, h = 18) => new THREE.SphereGeometry(r, w, h);
const cone = (r, h, s = 6) => new THREE.ConeGeometry(r, h, s);

function tex(w, h, draw, repeat) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat[0], repeat[1]);
  }
  return t;
}

function blobs(c, n, colors, w, h, rMin, rMax, alpha = 1) {
  c.globalAlpha = alpha;
  for (let i = 0; i < n; i++) {
    c.fillStyle = colors[i % colors.length];
    c.beginPath();
    c.ellipse(rnd(0, w), rnd(h * 0.12, h * 0.88), rnd(rMin, rMax), rnd(rMin, rMax) * 0.7, rnd(0, 3), 0, 6.3);
    c.fill();
  }
  c.globalAlpha = 1;
}

let glowTex = null;
function glowSprite(color, scale, opacity = 0.9) {
  glowTex ??= tex(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.35, 'rgba(255,255,255,0.45)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  });
  const s = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: glowTex, color, opacity, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
  );
  s.scale.setScalar(scale);
  return s;
}

/** 给模型挂一团光晕：等量完包围盒再加，免得光晕把模型撑大。 */
function glow(g, color, scale, opacity) {
  (g.userData.glows ??= []).push({ color, scale, opacity });
}

// ───────── 能切的东西 ─────────

const B = {
  eraser() {
    const g = new THREE.Group();
    add(g, box(1.7, 0.6, 0.85), mat(0xf6f4ee), 0, 0.3, 0);
    add(g, box(0.95, 0.63, 0.88), mat(0x3b7dd8), 0.2, 0.3, 0);
    return g;
  },
  tape() {
    const g = new THREE.Group();
    add(g, new THREE.TorusGeometry(0.7, 0.3, 14, 36), mat(0xe6c97f, { rough: 0.35 }), 0, 0.3, 0, Math.PI / 2);
    add(g, new THREE.TorusGeometry(0.42, 0.07, 8, 30), mat(0xa9814a), 0, 0.3, 0, Math.PI / 2);
    return g;
  },
  lock() {
    const g = new THREE.Group();
    const steel = mat(0xcdd5db, { metal: 0.7, rough: 0.3 });
    add(g, new THREE.TorusGeometry(0.5, 0.11, 10, 24, Math.PI), steel, 0, 0.75, 0);
    add(g, cyl(0.11, 0.11, 0.55, 12), steel, -0.5, 0.48, 0);
    add(g, cyl(0.11, 0.11, 0.55, 12), steel, 0.5, 0.48, 0);
    add(g, cyl(0.22, 0.22, 1.5, 16), mat(0x24262b, { rough: 0.5 }), 0, 0.22, 0, 0, 0, Math.PI / 2);
    add(g, cyl(0.23, 0.23, 0.3, 16), mat(0xf2b632), 0, 0.22, 0, 0, 0, Math.PI / 2);
    return g;
  },
  parcel() {
    const g = new THREE.Group();
    add(g, box(1.5, 1, 1.15), mat(0xc99a5f), 0, 0.5, 0);
    add(g, box(0.26, 1.02, 1.17), mat(0xe9d6a4, { rough: 0.4 }), 0, 0.5, 0);
    add(g, box(0.5, 0.02, 0.36), mat(0xffffff), 0.42, 1.01, 0.2);
    return g;
  },
  melon() {
    const g = new THREE.Group();
    const t = tex(256, 128, (c, w, h) => {
      c.fillStyle = '#3a9a48';
      c.fillRect(0, 0, w, h);
      c.strokeStyle = '#1c5a2a';
      for (let i = 0; i < 11; i++) {
        const x = (i + 0.5) * (w / 11);
        c.lineWidth = rnd(7, 11);
        c.beginPath();
        c.moveTo(x, 0);
        for (let y = 0; y <= h; y += 8) c.lineTo(x + Math.sin(y * 0.13 + i) * 4, y);
        c.stroke();
      }
    });
    const m = add(g, sph(0.8), new THREE.MeshStandardMaterial({ map: t, roughness: 0.45 }), 0, 0.8, 0, 0, 0, Math.PI / 2);
    m.scale.set(1, 1.28, 1);
    return g;
  },
  cake() {
    const g = new THREE.Group();
    const cream = mat(0xfff3da, { rough: 0.6 });
    const pink = mat(0xff8fab, { rough: 0.5 });
    const tiers = [
      [1, 0],
      [0.72, 0.5],
      [0.45, 1],
    ];
    for (const [r, y] of tiers) {
      add(g, cyl(r, r, 0.5, 32), cream, 0, y + 0.25, 0);
      add(g, new THREE.TorusGeometry(r, 0.07, 8, 32), pink, 0, y + 0.5, 0, Math.PI / 2);
    }
    add(g, cyl(1.15, 1.15, 0.06, 32), mat(0xd9dde2, { metal: 0.4, rough: 0.3 }), 0, 0.03, 0);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * 6.283;
      add(g, cyl(0.03, 0.03, 0.3, 8), mat(0x5aa9e6), Math.cos(a) * 0.2, 1.65, Math.sin(a) * 0.2);
      add(g, sph(0.05, 8, 6), mat(0xffd257, { emi: 0xffa000 }), Math.cos(a) * 0.2, 1.84, Math.sin(a) * 0.2);
    }
    return g;
  },

  safe() {
    const g = new THREE.Group();
    add(g, box(1.1, 1.3, 1), mat(0x7f8c99, { metal: 0.5, rough: 0.4 }), 0, 0.65, 0);
    add(g, box(0.9, 1.08, 0.06), mat(0x9aa7b3, { metal: 0.5, rough: 0.35 }), 0, 0.65, 0.51);
    add(g, cyl(0.17, 0.17, 0.08, 20), mat(0xd9dde2, { metal: 0.8, rough: 0.2 }), -0.12, 0.72, 0.57, Math.PI / 2);
    add(g, box(0.08, 0.34, 0.08), mat(0xd9dde2, { metal: 0.8, rough: 0.2 }), 0.26, 0.66, 0.57);
    for (const x of [-0.42, 0.42]) for (const z of [-0.36, 0.36]) add(g, box(0.16, 0.1, 0.16), mat(0x22262b), x, 0.02, z);
    return g;
  },
  car() {
    const g = new THREE.Group();
    add(g, box(2.1, 0.46, 0.98), mat(0xe2493a, { rough: 0.35, metal: 0.2 }), 0, 0.5, 0);
    add(g, box(1.15, 0.42, 0.86), mat(0x26323f, { rough: 0.15, metal: 0.3 }), -0.1, 0.92, 0);
    add(g, box(1.0, 0.05, 0.9), mat(0xe2493a, { rough: 0.35, metal: 0.2 }), -0.1, 1.15, 0);
    const tire = mat(0x1b1d21, { rough: 0.9 });
    for (const x of [-0.68, 0.68])
      for (const z of [-0.5, 0.5]) {
        add(g, cyl(0.24, 0.24, 0.16, 16), tire, x, 0.24, z, Math.PI / 2);
        add(g, cyl(0.12, 0.12, 0.17, 12), mat(0xc7ccd1, { metal: 0.7, rough: 0.3 }), x, 0.24, z, Math.PI / 2);
      }
    for (const z of [-0.33, 0.33]) {
      add(g, box(0.04, 0.12, 0.2), mat(0xfff6c9, { emi: 0xffe08a }), 1.06, 0.55, z);
      add(g, box(0.04, 0.1, 0.2), mat(0xff3b30, { emi: 0x8a0000 }), -1.06, 0.55, z);
    }
    return g;
  },
  bus() {
    const g = new THREE.Group();
    add(g, box(3.3, 1.15, 1.05), mat(0xf2b632, { rough: 0.4 }), 0, 0.85, 0);
    add(g, box(3.0, 0.42, 1.07), mat(0x26323f, { rough: 0.15, metal: 0.3 }), -0.05, 1.05, 0);
    add(g, box(0.04, 0.6, 0.9), mat(0x26323f, { rough: 0.15, metal: 0.3 }), 1.65, 0.98, 0);
    add(g, box(3.3, 0.1, 1.07), mat(0x2f6fd0), 0, 0.5, 0);
    const tire = mat(0x1b1d21, { rough: 0.9 });
    for (const x of [-1.05, 1.05]) for (const z of [-0.52, 0.52]) add(g, cyl(0.28, 0.28, 0.18, 16), tire, x, 0.28, z, Math.PI / 2);
    return g;
  },
  plane() {
    const g = new THREE.Group();
    const white = mat(0xeef1f4, { rough: 0.35, metal: 0.2 });
    const blue = mat(0x2f6fd0, { rough: 0.4 });
    add(g, cyl(0.36, 0.36, 2.6, 20), white, 0, 0.75, 0, 0, 0, Math.PI / 2);
    add(g, new THREE.SphereGeometry(0.36, 20, 12), white, 1.3, 0.75, 0).scale.set(1.5, 1, 1);
    add(g, cone(0.36, 1.1, 20), white, -1.85, 0.75, 0, 0, 0, Math.PI / 2);
    add(g, box(0.85, 0.07, 3.3), white, 0.1, 0.62, 0);
    add(g, box(0.5, 0.06, 1.3), white, -1.95, 0.8, 0);
    add(g, box(0.6, 0.75, 0.07), blue, -1.95, 1.18, 0);
    add(g, box(2.4, 0.08, 0.74), blue, 0.05, 0.75, 0);
    for (const z of [-0.95, 0.95]) add(g, cyl(0.15, 0.15, 0.5, 14), mat(0x8d949b, { metal: 0.6, rough: 0.3 }), 0.25, 0.46, z, 0, 0, Math.PI / 2);
    for (const [x, z] of [[1.1, 0], [-0.1, -0.4], [-0.1, 0.4]]) add(g, cyl(0.12, 0.12, 0.1, 12), mat(0x1b1d21), x, 0.12, z, Math.PI / 2);
    return g;
  },
  ruin() {
    const g = new THREE.Group();
    const conc = mat(0x9a9da3, { rough: 0.95 });
    const dark = mat(0x7d8087, { rough: 0.95 });
    for (let f = 0; f < 6; f++) {
      add(g, box(1.7, 0.08, 1.25), conc, 0, f * 0.46 + 0.04, 0);
      if (f === 5) break;
      for (const x of [-0.75, 0, 0.75]) for (const z of [-0.55, 0.55]) add(g, box(0.11, 0.4, 0.11), dark, x, f * 0.46 + 0.28, z);
    }
    for (let i = 0; i < 5; i++) add(g, cone(0.07, 0.2, 5), mat(0x5fae4e, { flat: true }), rnd(-0.7, 0.7), 2.44, rnd(-0.5, 0.5));
    for (const x of [-0.75, 0.75]) add(g, cyl(0.015, 0.015, 0.5, 5), mat(0x8a5a3a), x, 2.6, 0.55);
    return g;
  },

  stadium() {
    const g = new THREE.Group();
    const bowl = add(g, new THREE.TorusGeometry(0.72, 0.24, 12, 40), mat(0xdfe5ea, { rough: 0.5 }), 0, 0.22, 0, Math.PI / 2);
    bowl.scale.set(1, 0.78, 1.25);
    const roof = add(g, new THREE.TorusGeometry(0.82, 0.07, 8, 40), mat(0x4f8fe6, { rough: 0.4, metal: 0.3 }), 0, 0.5, 0, Math.PI / 2);
    roof.scale.set(1, 0.78, 1);
    const pitch = add(g, cyl(0.56, 0.56, 0.04, 32), mat(0x4caf50, { rough: 0.9 }), 0, 0.05, 0);
    pitch.scale.z = 0.78;
    add(g, box(0.5, 0.045, 0.02), mat(0xffffff), 0, 0.06, 0, 0, Math.PI / 2, 0).castShadow = false;
    for (const [x, z] of [[-0.75, -0.6], [0.75, -0.6], [-0.75, 0.6], [0.75, 0.6]]) {
      add(g, cyl(0.02, 0.02, 0.9, 6), mat(0x9aa3ab, { metal: 0.6, rough: 0.4 }), x, 0.45, z);
      add(g, box(0.16, 0.1, 0.04), mat(0xfff6d0, { emi: 0xfff0b0 }), x, 0.92, z, 0, Math.atan2(x, z), 0);
    }
    return g;
  },
  bridge() {
    const g = new THREE.Group();
    const white = mat(0xeef1f4, { rough: 0.45 });
    const steel = mat(0x5f87c8, { rough: 0.4, metal: 0.3 });
    add(g, box(3.2, 0.08, 0.42), mat(0x4a4f57, { rough: 0.9 }), 0, 0.5, 0);
    add(g, box(3.2, 0.05, 0.04), steel, 0, 0.57, 0.21);
    add(g, box(3.2, 0.05, 0.04), steel, 0, 0.57, -0.21);
    for (const x of [-0.8, 0.8]) {
      for (const z of [-0.2, 0.2]) add(g, box(0.09, 1.6, 0.09), white, x, 0.8, z);
      add(g, box(0.1, 0.08, 0.5), white, x, 1.5, 0);
      add(g, box(0.1, 0.08, 0.5), white, x, 1.0, 0);
      add(g, box(0.3, 0.5, 0.6), mat(0x9a9da3, { rough: 0.95 }), x, 0.2, 0);
      for (const z of [-0.2, 0.2])
        for (let i = 1; i <= 4; i++)
          for (const dir of [-1, 1]) {
            const dx = i * 0.18 * dir, len = Math.hypot(i * 0.18, 1.0 - i * 0.06);
            const c = add(g, box(0.012, len, 0.012), white, x + dx / 2, 0.54 + (1.0 - i * 0.06) / 2, z, 0, 0, Math.atan2(dx, 1.0 - i * 0.06));
            c.castShadow = false;
          }
    }
    return g;
  },

  berg() {
    const g = new THREE.Group();
    const ice = mat(0xeafcff, { flat: true, rough: 0.3 });
    add(g, cyl(0.95, 1.05, 0.25, 7), mat(0xbfeaf7, { flat: true, rough: 0.3 }), 0, 0.12, 0);
    add(g, cone(0.6, 1.5, 5), ice, -0.1, 0.95, 0);
    add(g, cone(0.42, 0.95, 5), ice, 0.45, 0.7, 0.15, 0, 0.6, 0);
    add(g, cone(0.36, 0.7, 5), ice, -0.5, 0.58, -0.25, 0, 1.1, 0);
    return g;
  },
  rock() {
    const g = new THREE.Group();
    const r = mat(0x8c7461, { flat: true, rough: 1 });
    const gr = mat(0x5f9a52, { flat: true, rough: 1 });
    add(g, cone(1.0, 0.5, 8), gr, 0, 0.25, 0);
    add(g, cone(0.62, 1.4, 6), r, -0.15, 0.75, 0);
    add(g, cone(0.5, 1.0, 6), r, 0.42, 0.55, 0.2, 0, 0.5, 0);
    add(g, cone(0.42, 0.8, 6), r, -0.5, 0.45, 0.3, 0, 1, 0);
    return g;
  },
  peak() {
    const g = new THREE.Group();
    const r = mat(0x7b6f6a, { flat: true, rough: 1 });
    const snow = mat(0xffffff, { flat: true, rough: 0.6 });
    add(g, cone(1.0, 1.9, 7), r, 0, 0.95, 0);
    add(g, cone(0.43, 0.8, 7), snow, 0, 1.52, 0);
    add(g, cone(0.6, 1.1, 6), r, 0.62, 0.55, 0.3, 0, 0.4, 0);
    add(g, cone(0.25, 0.45, 6), snow, 0.62, 0.9, 0.3, 0, 0.4, 0);
    add(g, cone(0.55, 0.95, 6), r, -0.62, 0.47, -0.2, 0, 0.9, 0);
    return g;
  },
  isle() {
    const g = new THREE.Group();
    add(g, cyl(1.0, 1.1, 0.14, 9), mat(0xe6cf95, { flat: true }), 0, 0.07, 0);
    const hill = add(g, sph(0.7, 10, 8), mat(0x56a85c, { flat: true }), -0.1, 0.12, 0);
    hill.scale.set(1, 0.55, 0.85);
    for (const [x, z, h] of [[0.55, 0.25, 0.7], [0.38, -0.4, 0.55]]) {
      add(g, cyl(0.035, 0.05, h, 6), mat(0x8a6a44), x, 0.14 + h / 2, z);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * 6.283;
        add(g, cone(0.06, 0.34, 4), mat(0x3f9a4a, { flat: true }), x + Math.cos(a) * 0.14, 0.14 + h, z + Math.sin(a) * 0.14, Math.sin(a) * 1.2, 0, -Math.cos(a) * 1.2);
      }
    }
    return g;
  },
  shelf() {
    const g = new THREE.Group();
    const ice = mat(0xe4f8ff, { flat: true, rough: 0.35 });
    add(g, cyl(1.0, 1.06, 0.34, 8), ice, 0, 0.17, 0);
    add(g, cyl(0.55, 0.62, 0.2, 6), mat(0xf6fdff, { flat: true, rough: 0.35 }), -0.2, 0.44, 0.1);
    add(g, box(0.3, 0.22, 0.26), ice, 0.5, 0.45, -0.25, 0, 0.5, 0);
    add(g, box(1.5, 0.02, 0.05), mat(0x7fc6e6), 0.1, 0.35, 0.45, 0, 0.3, 0);
    return g;
  },

  range() {
    const g = new THREE.Group();
    const r = mat(0x7b6f6a, { flat: true, rough: 1 });
    const gr = mat(0x5f8f58, { flat: true, rough: 1 });
    const snow = mat(0xffffff, { flat: true, rough: 0.6 });
    add(g, box(3.3, 0.16, 1.1), gr, 0, 0.08, 0);
    const hs = [0.8, 1.25, 1.0, 1.5, 1.1, 1.35, 0.85];
    hs.forEach((h, i) => {
      const x = -1.35 + i * 0.45, z = (i % 2 ? 0.14 : -0.12);
      add(g, cone(0.42, h, 6), r, x, h / 2 + 0.1, z, 0, i, 0);
      if (h > 0.95) add(g, cone(0.42 * 0.4, h * 0.4, 6), snow, x, h * 0.8 + 0.11, z, 0, i, 0);
    });
    return g;
  },

  asteroid() {
    const g = new THREE.Group();
    const geo = new THREE.IcosahedronGeometry(0.9, 1);
    const p = geo.attributes.position;
    const seen = new Map();
    for (let i = 0; i < p.count; i++) {
      const key = `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
      if (!seen.has(key)) seen.set(key, rnd(0.72, 1.18));
      const k = seen.get(key);
      p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * 0.8, p.getZ(i) * k);
    }
    geo.computeVertexNormals();
    add(g, geo, mat(0x7a6a5f, { flat: true, rough: 1 }), 0, 0.9, 0);
    return g;
  },
  icemoon() {
    const g = new THREE.Group();
    const t = tex(512, 256, (c, w, h) => {
      c.fillStyle = '#d9eef8';
      c.fillRect(0, 0, w, h);
      c.strokeStyle = '#86b8d4';
      for (let i = 0; i < 34; i++) {
        c.lineWidth = rnd(1, 3);
        c.beginPath();
        let x = rnd(0, w), y = rnd(0, h);
        c.moveTo(x, y);
        for (let k = 0; k < 6; k++) c.lineTo((x += rnd(-50, 50)), (y += rnd(-28, 28)));
        c.stroke();
      }
    });
    add(g, sph(0.9, 32, 20), new THREE.MeshStandardMaterial({ map: t, roughness: 0.4 }), 0, 0.9, 0);
    return g;
  },
  moon() {
    const g = new THREE.Group();
    const t = tex(512, 256, (c, w, h) => {
      c.fillStyle = '#b9bcc4';
      c.fillRect(0, 0, w, h);
      blobs(c, 9, ['#a3a6af'], w, h, 30, 60, 0.7);
      for (let i = 0; i < 46; i++) {
        const x = rnd(0, w), y = rnd(20, h - 20), r = rnd(4, 17);
        c.fillStyle = '#9799a2';
        c.beginPath();
        c.arc(x, y, r, 0, 6.3);
        c.fill();
        c.strokeStyle = '#d3d5db';
        c.lineWidth = 1.5;
        c.beginPath();
        c.arc(x, y, r, 3.4, 5.6);
        c.stroke();
      }
    });
    add(g, sph(0.9, 32, 20), new THREE.MeshStandardMaterial({ map: t, roughness: 0.95 }), 0, 0.9, 0);
    return g;
  },
  earth() {
    const g = new THREE.Group();
    const t = tex(512, 256, (c, w, h) => {
      c.fillStyle = '#2a6fc4';
      c.fillRect(0, 0, w, h);
      for (let k = 0; k < 7; k++) {
        const cx = rnd(0, w), cy = rnd(h * 0.25, h * 0.75);
        for (let i = 0; i < 9; i++) {
          c.fillStyle = ['#4caf50', '#6fb24a', '#8bb857', '#c2b26a'][i % 4];
          c.beginPath();
          c.ellipse(cx + rnd(-38, 38), cy + rnd(-26, 26), rnd(10, 30), rnd(8, 20), rnd(0, 3), 0, 6.3);
          c.fill();
        }
      }
      c.fillStyle = '#ffffff';
      c.fillRect(0, 0, w, 16);
      c.fillRect(0, h - 18, w, 18);
      blobs(c, 26, ['#ffffff'], w, h, 14, 40, 0.28);
    });
    add(g, sph(0.9, 36, 24), new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 }), 0, 0.9, 0);
    glow(g, 0x6fb7ff, 3.1, 0.35);
    return g;
  },
  ringed() {
    const g = new THREE.Group();
    const t = tex(64, 256, (c, w, h) => {
      const cols = ['#e9c98a', '#d9b06c', '#f1dba6', '#c99a5a', '#e6c382', '#f3e2b8'];
      let y = 0, i = 0;
      while (y < h) {
        const hh = rnd(10, 34);
        c.fillStyle = cols[i++ % cols.length];
        c.fillRect(0, y, w, hh);
        y += hh;
      }
    });
    const tilt = new THREE.Group();
    tilt.position.y = 0.9;
    tilt.rotation.set(0.35, 0, 0.25);
    g.add(tilt);
    add(tilt, sph(0.62, 32, 20), new THREE.MeshStandardMaterial({ map: t, roughness: 0.7 }));
    const rings = [
      [0.8, 0.93, 0xd9c08f, 0.75],
      [0.96, 1.12, 0xf0dcae, 0.9],
      [1.16, 1.25, 0xbfa46f, 0.6],
    ];
    for (const [a, b, c, op] of rings) {
      const r = add(tilt, new THREE.RingGeometry(a, b, 64), mat(c, { op, side: THREE.DoubleSide, rough: 0.9 }), 0, 0, 0, Math.PI / 2);
      r.castShadow = false;
    }
    return g;
  },

  earthmoon() {
    const g = new THREE.Group();
    const t = tex(256, 128, (c, w, h) => {
      c.fillStyle = '#2a6fc4';
      c.fillRect(0, 0, w, h);
      blobs(c, 16, ['#4caf50', '#6fb24a', '#8bb857'], w, h, 8, 22, 1);
      c.fillStyle = '#ffffff';
      c.fillRect(0, 0, w, 9);
      c.fillRect(0, h - 10, w, 10);
    });
    add(g, sph(0.3, 24, 16), new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 }), 0, 0.3, 0);
    const ring = add(g, new THREE.TorusGeometry(0.92, 0.012, 6, 72), mat(0x9fc4ff, { emi: 0x5f86d8 }), 0, 0.3, 0, Math.PI / 2);
    ring.castShadow = false;
    add(g, sph(0.09, 16, 10), mat(0xb9bcc4, { rough: 0.95 }), 0.92, 0.3, 0);
    glow(g, 0x6fb7ff, 1.3, 0.35);
    return g;
  },

  sun: () => star(0xffd75a, ['#ffb300', '#fff2a8'], 0xffc54a),
  orangegiant: () => star(0xffa64a, ['#ff7a1a', '#ffe0a0'], 0xff9a3a),
  bluegiant: () => star(0xcfe6ff, ['#8fc4ff', '#ffffff'], 0x7fb8ff),
  redgiant: () => star(0xff7a3a, ['#e2501c', '#ffb057'], 0xff5a2a),
  system() {
    const g = new THREE.Group();
    const core = new THREE.Mesh(sph(0.16, 16, 12), new THREE.MeshBasicMaterial({ color: 0xfff0a0 }));
    core.position.y = 0.3;
    g.add(core);
    const cols = [0x9a8f86, 0x4f8fe6, 0xe07a4a, 0xe6c88a, 0x7fd0d8];
    for (let i = 0; i < 5; i++) {
      const r = 0.3 + i * 0.17;
      const ring = add(g, new THREE.TorusGeometry(r, 0.008, 5, 64), mat(0x8fa6d8, { emi: 0x44557a }), 0, 0.3, 0, Math.PI / 2);
      ring.castShadow = false;
      const a = rnd(0, 6.283);
      add(g, sph(0.035 + (i === 3 ? 0.035 : 0) + rnd(0, 0.015), 12, 8), mat(cols[i]), Math.cos(a) * r, 0.3, Math.sin(a) * r);
    }
    glow(g, 0xffe9a0, 1.1, 0.8);
    return g;
  },
  comets() {
    const g = new THREE.Group();
    const n = 260;
    const pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const v = new V3().randomDirection().multiplyScalar(rnd(0.55, 1));
      pos.set([v.x, v.y * 0.8 + 0.9, v.z], i * 3);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.add(new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xdff6ff, size: 0.09, sizeAttenuation: true })));
    const shell = add(g, sph(0.95, 20, 14), mat(0x9fd6ff, { op: 0.16, rough: 1 }), 0, 0.9, 0);
    shell.scale.y = 0.8;
    shell.castShadow = false;
    const core = new THREE.Mesh(sph(0.07, 10, 8), new THREE.MeshBasicMaterial({ color: 0xfff0a0 }));
    core.position.y = 0.9;
    g.add(core);
    return g;
  },
  disk() {
    const g = new THREE.Group();
    const rings = [
      [0.12, 0.3, 0xffe2a8, 0.95],
      [0.33, 0.52, 0xf2a45a, 0.85],
      [0.56, 0.74, 0xd9773f, 0.7],
      [0.78, 1.0, 0x9a4f3a, 0.5],
    ];
    for (const [a, b, c, op] of rings) {
      const r = add(g, new THREE.RingGeometry(a, b, 64), mat(c, { op, side: THREE.DoubleSide, rough: 1, emi: 0x331a08 }), 0, 0.3, 0, Math.PI / 2);
      r.castShadow = false;
    }
    const core = new THREE.Mesh(sph(0.09, 12, 8), new THREE.MeshBasicMaterial({ color: 0xfff3c0, toneMapped: false }));
    core.position.y = 0.3;
    g.add(core);
    glow(g, 0xffc070, 1.5, 0.8);
    return g;
  },
  nebula() {
    const g = new THREE.Group();
    const n = 420;
    const pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
    const c = new THREE.Color();
    for (let i = 0; i < n; i++) {
      const v = new V3().randomDirection().multiplyScalar(Math.pow(Math.random(), 0.6));
      pos.set([v.x, v.y * 0.7 + 0.8, v.z], i * 3);
      c.set([0xff7ad9, 0x7ad9ff, 0xffffff, 0xb07aff][i % 4]);
      col.set([c.r, c.g, c.b], i * 3);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.add(new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.11, vertexColors: true, sizeAttenuation: true })));
    const shell = add(g, sph(0.98, 20, 14), mat(0xd96ad0, { op: 0.22, rough: 1, emi: 0x40103a }), 0, 0.8, 0);
    shell.scale.y = 0.7;
    shell.castShadow = false;
    const inner = add(g, sph(0.5, 16, 12), mat(0x6ad0e6, { op: 0.25, rough: 1, emi: 0x103a40 }), 0.15, 0.8, 0.1);
    inner.castShadow = false;
    glow(g, 0xff8ae0, 2.6, 0.45);
    return g;
  },
  // 超新星：一颗烧到发白的核，往外扎着一圈火刺
  nova() {
    const g = new THREE.Group();
    const core = new THREE.Mesh(sph(0.52, 24, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 2.2, 1.5) }));
    core.position.y = 0.9;
    g.add(core);
    const spike = new THREE.MeshStandardMaterial({ color: 0xff8a2d, emissive: 0xff5a10, emissiveIntensity: 1.6, roughness: 0.5, flatShading: true });
    const dirs = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1], [1, 1, 1], [-1, 1, 1], [1, -1, 1], [1, 1, -1], [-1, -1, 1], [-1, 1, -1], [1, -1, -1], [-1, -1, -1]];
    dirs.forEach((d, i) => {
      const v = new V3(...d).normalize(), len = i < 6 ? 0.55 : 0.36;
      const c = new THREE.Mesh(cone(0.17, len, 5), spike);
      c.position.copy(v).multiplyScalar(0.5 + len / 2).add(new V3(0, 0.9, 0));
      c.quaternion.setFromUnitVectors(new V3(0, 1, 0), v);
      c.castShadow = true;
      g.add(c);
    });
    glow(g, 0xffb040, 3.4, 0.7);
    return g;
  },
  // 流星：一块烧红的石头
  meteor() {
    const g = new THREE.Group();
    const rock = new THREE.Mesh(new THREE.IcosahedronGeometry(0.5, 1), new THREE.MeshStandardMaterial({ color: 0x8a6a58, emissive: 0xff5a1a, emissiveIntensity: 0.9, roughness: 0.8, flatShading: true }));
    rock.position.y = 0.5;
    rock.scale.set(1.25, 0.9, 1);
    rock.castShadow = true;
    g.add(rock);
    glow(g, 0xff8a3a, 2.2, 0.6);
    return g;
  },
  dinner() {
    const g = new THREE.Group();
    const stone = mat(0x8a7f8f, { flat: true, rough: 1 });
    add(g, cyl(0.9, 0.82, 0.12, 9), stone, 0, 0.62, 0);
    add(g, cyl(0.22, 0.3, 0.56, 7), stone, 0, 0.28, 0);
    // 当地的大果子：紫色、带螺旋纹
    const t = tex(256, 128, (c, w, h) => {
      c.fillStyle = '#7b3fc4';
      c.fillRect(0, 0, w, h);
      c.strokeStyle = '#c69bff';
      c.lineWidth = 7;
      for (let i = -4; i < 8; i++) {
        c.beginPath();
        c.moveTo(i * 40, 0);
        c.lineTo(i * 40 + 110, h);
        c.stroke();
      }
    });
    add(g, sph(0.34, 20, 14), new THREE.MeshStandardMaterial({ map: t, roughness: 0.4 }), 0, 1.0, 0).scale.set(1, 1.15, 1);
    add(g, cyl(0.07, 0.07, 0.05, 12), mat(0xff3b30, { emi: 0x7a0000 }), 0.6, 0.7, 0.3);
    add(g, cyl(0.015, 0.015, 1.3, 6), mat(0xb9c0c8, { metal: 0.7, rough: 0.3 }), -0.72, 1.3, -0.35);
    add(g, sph(0.05, 8, 6), mat(0xff8f6a, { emi: 0xaa3300 }), -0.72, 1.97, -0.35);
    // 两个外星人：矮胖梨形、浅灰蓝、两根短触角、三只小圆点眼
    for (const s of [-1, 1]) {
      const a = new THREE.Group();
      a.position.set(s * 1.25, 0, 0.1);
      a.rotation.y = s > 0 ? -Math.PI / 2 : Math.PI / 2;
      const skin = mat(0x9fb6cf, { rough: 0.6 });
      add(a, sph(0.3, 16, 12), skin, 0, 0.36, 0).scale.set(1, 1.2, 1);
      add(a, sph(0.22, 16, 12), skin, 0, 0.82, 0);
      for (const x of [-0.09, 0.09]) {
        add(a, cyl(0.02, 0.025, 0.2, 6), skin, x, 1.08, 0, 0, 0, -x * 3);
        add(a, sph(0.04, 8, 6), mat(0xffd257, { emi: 0x8a6000 }), x * 1.6, 1.19, 0);
      }
      for (const x of [-0.09, 0, 0.09]) add(a, sph(0.03, 8, 6), mat(0x16181d), x, 0.86 + (x === 0 ? 0.05 : 0), 0.2);
      g.add(a);
    }
    return g;
  },
};

function star(color, spots, glowColor) {
  const g = new THREE.Group();
  const t = tex(256, 128, (c, w, h) => {
    c.fillStyle = `#${new THREE.Color(color).getHexString()}`;
    c.fillRect(0, 0, w, h);
    blobs(c, 60, spots, w, h, 5, 20, 0.35);
  });
  const m = new THREE.Mesh(sph(0.78, 32, 20), new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color(1.12, 1.12, 1.12) }));
  m.position.y = 0.78;
  g.add(m);
  glow(g, glowColor, 3.6, 0.75);
  return g;
}

const protos = new Map();

// ───────── 外部模型：assets/models/ 里有的就用它，没有的退回上面现拼的 ─────────

const glbs = new Map(); // id → 模型（已经转好朝向、压过贴图）
const TEX_MAX = 1024; // 贴图最长边：再大就在加载时缩一下，省显存

function shrinkTexture(t) {
  const img = t?.image;
  if (!img || Math.max(img.width, img.height) <= TEX_MAX) return t;
  const k = TEX_MAX / Math.max(img.width, img.height);
  const c = document.createElement('canvas');
  c.width = Math.round(img.width * k);
  c.height = Math.round(img.height * k);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  const n = new THREE.CanvasTexture(c);
  n.colorSpace = t.colorSpace;
  n.flipY = t.flipY;
  n.wrapS = t.wrapS;
  n.wrapT = t.wrapT;
  n.anisotropy = 4;
  t.dispose();
  return n;
}

/**
 * 按 assets/models/manifest.json 把模型都读进来。
 * manifest：{ "melon": { "file": "melon.glb", "yaw": 0, "pitch": 0 } }，yaw / pitch 是把模型转正的角度（度）。
 * 读不到清单或某个文件坏了都不算错，那一样就用现拼的。
 */
// 精细版的现拼模型（codex 写的）：有这些文件就用，没有或者出错就退回上面 B 里的简版
const HD = {};
const HD_FILES = ['./models_land.js', './models_planet.js'];
function buildRaw(id) {
  if (HD[id]) {
    try {
      return HD[id]();
    } catch (e) {
      console.warn('精细模型出错，用简版：', id, e?.message);
      delete HD[id];
    }
  }
  return B[id]();
}

/** onProgress(done, total)：done 可以带小数（正在下的模型算下了几成）。 */
export async function preloadModels(onProgress) {
  for (const f of HD_FILES) {
    try {
      Object.assign(HD, (await import(f)).HD);
    } catch (e) {
      console.warn('没有精细模型：', f, e?.message);
    }
  }
  for (const id of Object.keys(HD)) protos.delete(id);
  let manifest = {};
  try {
    const r = await fetch('./assets/models/manifest.json', { cache: 'no-cache' });
    if (r.ok) manifest = await r.json();
  } catch {}
  const ids = Object.keys(manifest);
  const loader = new GLTFLoader();
  let done = 0;
  const part = {}; // 正在下的模型各下了几成（0~1）：大模型一个文件好几百 K，网慢时要让进度条跟着动
  const report = () => onProgress?.(done + Object.values(part).reduce((a, b) => a + b, 0), ids.length);
  await Promise.all(
    ids.map(async (id) => {
      const m = manifest[id];
      try {
        const gltf = await loader.loadAsync(`./assets/models/${m.file}`, (e) => {
          if (e.total > 0) {
            part[id] = Math.min(1, e.loaded / e.total);
            report();
          }
        });
        const root = gltf.scene;
        root.traverse((o) => {
          if (!o.isMesh) return;
          o.castShadow = true;
          for (const mt of Array.isArray(o.material) ? o.material : [o.material]) {
            if (mt.map) mt.map = shrinkTexture(mt.map);
            mt.envMapIntensity = 0.7;
            if (m.rough != null) mt.roughness = m.rough;
            if (m.metal != null) mt.metalness = m.metal;
          }
        });
        const turn = new THREE.Group();
        turn.rotation.set(THREE.MathUtils.degToRad(m.pitch || 0), THREE.MathUtils.degToRad(m.yaw || 0), THREE.MathUtils.degToRad(m.roll || 0));
        turn.add(root);
        const g = new THREE.Group();
        g.add(turn);
        glbs.set(id, g);
        protos.delete(id);
      } catch (e) {
        console.warn('模型没读到，用现拼的：', id, e?.message);
      }
      delete part[id];
      done++;
      report();
    }),
  );
  return glbs.size;
}

export const hasModel = (id) => glbs.has(id);

/**
 * 取一个模型的副本。归一化成：底面在 y = 0、水平居中、最大半径 1。
 * userData.cy 是中心高度（归一化后）。
 */
export function getModel(def) {
  let p = protos.get(def.id);
  if (!p) {
    const raw = glbs.get(def.id) ?? buildRaw(def.id);
    const bb = new THREE.Box3().setFromObject(raw);
    const size = bb.getSize(new V3());
    const ctr = bb.getCenter(new V3());
    const k = 1 / Math.max(size.x / 2, size.z / 2, size.y / 2);
    raw.position.set(-ctr.x, -bb.min.y, -ctr.z);
    for (const gl of raw.userData.glows ?? []) {
      const s = glowSprite(gl.color, gl.scale, gl.opacity);
      s.position.set(ctr.x, ctr.y, ctr.z);
      raw.add(s);
    }
    const inner = new THREE.Group();
    inner.add(raw);
    inner.scale.setScalar(k);
    p = new THREE.Group();
    p.add(inner);
    p.userData.cy = (size.y * k) / 2;
    protos.set(def.id, p);
  }
  const c = p.clone(true);
  c.userData.cy = p.userData.cy;
  return c;
}

// 场景布景在 scenes.js，用的是同一套小工具
export { mat, add, box, cyl, sph, cone, tex, glowSprite };
