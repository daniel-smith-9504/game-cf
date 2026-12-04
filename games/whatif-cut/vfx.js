// 特效：切开热搜目标时的那一套（刀光、放射光、冲击波、光柱、火花），和它飞行时拖的金粉。
// 都是叠加混合的发光体，颜色故意给得很亮，靠后期的泛光晕开。
import * as THREE from './vendor/three.module.min.js';

const V3 = THREE.Vector3;
const TAU = Math.PI * 2;
const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const easeOut = (k) => 1 - Math.pow(1 - clamp(k, 0, 1), 3);

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const add = (o) => ({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, ...o });

export function makeVfx(scene, camera) {
  const root = new THREE.Group();
  root.renderOrder = 5;
  scene.add(root);

  // ───────── 贴图 ─────────
  const streakT = canvasTex(256, 64, (c, w, h) => {
    // 一道刀光：中间一条亮芯，两头收尖
    const img = c.createImageData(w, h), d = img.data;
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const u = (x / (w - 1)) * 2 - 1, v = (y / (h - 1)) * 2 - 1;
        const taper = Math.pow(Math.max(0, 1 - u * u), 0.7);
        const core = Math.exp(-(v * v) / (0.012 * taper + 1e-4)), soft = Math.exp(-(v * v) / (0.18 * taper + 1e-4));
        const a = Math.min(1, core + soft * 0.45) * taper;
        const i = (y * w + x) * 4;
        d[i] = d[i + 1] = d[i + 2] = 255;
        d[i + 3] = a * 255;
      }
    c.putImageData(img, 0, 0);
  });
  const raysT = canvasTex(512, 512, (c, w) => {
    c.translate(w / 2, w / 2);
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * TAU + rnd(-0.06, 0.06), l = rnd(150, 254), wd = rnd(0.025, 0.09);
      const g = c.createLinearGradient(0, 0, Math.cos(a) * l, Math.sin(a) * l);
      g.addColorStop(0, 'rgba(255,255,255,0.95)');
      g.addColorStop(0.5, 'rgba(255,255,255,0.35)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(Math.cos(a - wd) * l, Math.sin(a - wd) * l);
      c.lineTo(Math.cos(a + wd) * l, Math.sin(a + wd) * l);
      c.fill();
    }
  });
  const ringT = canvasTex(256, 256, (c, w) => {
    const g = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(0.8, 'rgba(255,255,255,0)');
    g.addColorStop(0.9, 'rgba(255,255,255,0.25)');
    g.addColorStop(0.95, 'rgba(255,255,255,1)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, w, w);
  });
  const pillarT = canvasTex(8, 256, (c, w, h) => {
    const g = c.createLinearGradient(0, h, 0, 0); // 底下亮，往上淡掉
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.25, 'rgba(255,255,255,0.5)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
  });
  const glowT = canvasTex(128, 128, (c, w) => {
    const g = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.3, 'rgba(255,255,255,0.5)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, w, w);
  });

  // ───────── 粒子：一次画完的一大把亮点 ─────────
  const N = 900;
  const pos = new Float32Array(N * 3), col = new Float32Array(N * 3), size = new Float32Array(N);
  const P = []; // { p, v, age, life, size, r, g, b, drag, grav, tw }
  const pgeo = new THREE.BufferGeometry();
  pgeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  pgeo.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
  pgeo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
  pgeo.setDrawRange(0, 0);
  const pmat = new THREE.ShaderMaterial(add({
    uniforms: { uScale: { value: 600 } },
    vertexShader: `
      attribute vec3 aColor; attribute float aSize; uniform float uScale; varying vec3 vColor;
      void main() {
        vColor = aColor;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = aSize * uScale / -mv.z;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      varying vec3 vColor;
      void main() {
        float d = length(gl_PointCoord - 0.5) * 2.0;
        float a = smoothstep(1.0, 0.0, d);
        gl_FragColor = vec4(vColor * a * a * a * a, 1.0);
      }`,
  }));
  const points = new THREE.Points(pgeo, pmat);
  points.frustumCulled = false;
  root.add(points);

  function emit(p, v, o) {
    if (P.length >= N) P.shift();
    P.push({ p: p.clone(), v, age: 0, life: o.life, size: o.size, r: o.r, g: o.g, b: o.b, drag: o.drag ?? 0, grav: o.grav ?? 0, tw: o.tw ?? 0, ph: rnd(0, TAU) });
  }

  // ───────── 一次性的发光体 ─────────
  let gain = 1; // 光效减弱时调低：所有发光体、亮点一起变暗
  const fxs = []; // { mesh, age, life, tick(k, age) }
  function spawn(mesh, life, tick, delay = 0) {
    mesh.visible = false;
    root.add(mesh);
    fxs.push({ mesh, age: -delay, life, tick });
    return mesh;
  }
  const planeG = new THREE.PlaneGeometry(1, 1);
  const pillarG = new THREE.CylinderGeometry(1, 1, 1, 24, 1, true);
  pillarG.translate(0, 0.5, 0);

  const GOLD = new THREE.Color(1.5, 0.95, 0.22), WHITE = new THREE.Color(2.0, 1.8, 1.35);
  const mX = new V3(), mY = new V3(), mZ = new V3(), basis = new THREE.Matrix4();

  /**
   * 切开热搜目标。c：中心；d：刀口方向；n：切面法线（两半朝这两边分开）；s：这东西有多大。
   */
  function goldCut(c, d, n, s) {
    const view = mZ.copy(camera.position).sub(c).normalize().clone(); // 朝着镜头

    // 1. 刀光：一道贯穿画面的白线，粗的金边 + 细的白芯，瞬间拉长，再收细
    for (const [thick, color, life] of [[1.6, GOLD, 0.55], [0.45, WHITE, 0.42]]) {
      const m = new THREE.Mesh(planeG, new THREE.MeshBasicMaterial(add({ map: streakT, color, depthTest: false, side: THREE.DoubleSide })));
      mX.copy(d);
      mY.crossVectors(view, d).normalize();
      basis.makeBasis(mX, mY, view);
      m.quaternion.setFromRotationMatrix(basis);
      m.position.copy(c).addScaledVector(view, s * 1.2);
      spawn(m, life, (k) => {
        m.scale.set(s * (4 + 30 * easeOut(k * 4)), s * thick * (1 - easeOut(k)) + 0.01, 1);
        m.material.opacity = 1 - k * k;
      });
    }

    // 2. 放射光：在它背后转着炸开
    for (const [sc, spin, op] of [[7.5, 0.9, 0.34], [4.5, -1.4, 0.3]]) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial(add({ map: raysT, color: GOLD })));
      sp.position.copy(c).addScaledVector(view, -s * 1.3);
      spawn(sp, 1.25, (k, age) => {
        sp.scale.setScalar(s * sc * (0.25 + 0.75 * easeOut(k * 3)));
        sp.material.rotation = age * spin;
        sp.material.opacity = op * (1 - k) * (k < 0.08 ? k / 0.08 : 1);
      });
    }
    // 3. 冲击波：贴着地面的三圈，一圈追一圈
    for (let i = 0; i < 3; i++) {
      const m = new THREE.Mesh(planeG, new THREE.MeshBasicMaterial(add({ map: ringT, color: GOLD, side: THREE.DoubleSide })));
      m.rotation.x = -Math.PI / 2;
      m.position.set(c.x, Math.max(0.06, c.y - s * 0.6) + i * 0.02, c.z);
      spawn(m, 0.9, (k) => {
        m.scale.setScalar(s * (1.2 + (13 - i * 2.5) * easeOut(k)));
        m.material.opacity = (1 - k) * (1 - k) * 0.8;
      }, i * 0.13);
    }

    // 4. 光柱：从切口往上冲
    for (const [r, op] of [[0.22, 0.4]]) {
      const m = new THREE.Mesh(pillarG, new THREE.MeshBasicMaterial(add({ map: pillarT, color: GOLD, side: THREE.DoubleSide })));
      m.position.set(c.x, 0, c.z);
      spawn(m, 1.15, (k) => {
        const w = s * r * (0.2 + 1.1 * easeOut(k * 5)) * (1 - k * k);
        m.scale.set(w, 22 * easeOut(k * 4), w);
        m.material.opacity = op * (1 - k);
      });
    }

    // 5. 火花：顺着刀口两头喷得最多，其余四面八方；先冲出去再被拽下来
    for (let i = 0; i < 260; i++) {
      const along = Math.random() < 0.55;
      const v = new V3();
      if (along) v.copy(d).multiplyScalar((Math.random() < 0.5 ? -1 : 1) * rnd(7, 20)).addScaledVector(n, rnd(-2.5, 2.5)).addScaledVector(view, rnd(-1, 4));
      else v.randomDirection().multiplyScalar(rnd(3, 12)).addScaledVector(view, rnd(0, 4));
      v.multiplyScalar(0.6 + 0.4 * s);
      const hot = Math.random() < 0.3;
      emit(c, v, { life: rnd(0.5, 1.3), size: rnd(0.1, 0.3) * (0.7 + 0.3 * s), r: hot ? 5 : 4, g: hot ? 4.2 : 2.2, b: hot ? 2.6 : 0.3, drag: 2.2, grav: 7 });
    }
    // 6. 金粉：慢慢飘起来、一闪一闪，特写结束了还在
    for (let i = 0; i < 110; i++) {
      const p = c.clone().add(new V3().randomDirection().multiplyScalar(rnd(0.2, 1.6) * s));
      emit(p, new V3(rnd(-1, 1), rnd(0.6, 2.4), rnd(-1, 1)), { life: rnd(1.2, 2.6), size: rnd(0.1, 0.22), r: 4.5, g: 3.2, b: 0.9, drag: 0.8, grav: -0.4, tw: rnd(8, 16) });
    }
  }

  /**
   * 一圈炸开的气浪：贴地的几道环 + 中心一团光 + 一把火花。
   * reach 是最外一圈扩到多远；big 时再加一层转着的放射光（超新星用）。
   */
  function blast(c, reach, color, big) {
    const hot = new THREE.Color(color);
    const n = big ? 4 : 2;
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(planeG, new THREE.MeshBasicMaterial(add({ map: ringT, color: i ? hot : WHITE, side: THREE.DoubleSide })));
      m.rotation.x = -Math.PI / 2;
      m.position.set(c.x, Math.max(0.06, c.y - 0.4) + i * 0.02, c.z);
      spawn(m, big ? 0.85 : 0.55, (k) => {
        m.scale.setScalar(1 + reach * 2 * easeOut(k) * (1 - i * 0.12));
        m.material.opacity = (1 - k) * (1 - k) * 0.9;
      }, i * (big ? 0.09 : 0.07));
    }
    const core = new THREE.Sprite(new THREE.SpriteMaterial(add({ map: glowT, color: WHITE, depthTest: false })));
    core.position.copy(c);
    spawn(core, big ? 0.5 : 0.3, (k) => {
      core.scale.setScalar((big ? 3 : 1.5) + reach * (big ? 0.9 : 0.5) * easeOut(k * 2));
      core.material.opacity = (big ? 0.75 : 0.5) * (1 - k) * (1 - k);
    });
    if (big) {
      const view = mZ.copy(camera.position).sub(c).normalize().clone();
      for (const [sc, spin, op] of [[1.1, 0.8, 0.45], [0.7, -1.3, 0.35]]) {
        const sp = new THREE.Sprite(new THREE.SpriteMaterial(add({ map: raysT, color: hot })));
        sp.position.copy(c).addScaledVector(view, -1.5);
        spawn(sp, 1.1, (k, age) => {
          sp.scale.setScalar(reach * sc * (0.2 + 0.8 * easeOut(k * 3)));
          sp.material.rotation = age * spin;
          sp.material.opacity = op * (1 - k) * (k < 0.08 ? k / 0.08 : 1);
        });
      }
    }
    for (let i = 0; i < (big ? 320 : 110); i++) {
      const a = rnd(0, TAU), sp = rnd(4, big ? 22 : 12);
      const v = new V3(Math.cos(a) * sp, rnd(0.5, big ? 7 : 4), Math.sin(a) * sp);
      const w = Math.random() < 0.3;
      emit(c, v, { life: rnd(0.4, big ? 1.3 : 0.8), size: rnd(0.1, 0.3), r: w ? 5 : hot.r * 2.5, g: w ? 4.2 : hot.g * 2.5, b: w ? 2.6 : hot.b * 2.5, drag: 2.4, grav: 6 });
    }
  }

  /** 热搜目标飞行时拖在身后的金粉。每帧调一次。 */
  function trail(c, s, dt) {
    const n = Math.random() < dt * 70 ? 2 : 1;
    for (let i = 0; i < n; i++) {
      const p = c.clone().add(new V3().randomDirection().multiplyScalar(rnd(0.2, 0.9) * s));
      emit(p, new V3(rnd(-1.4, -0.3), rnd(-0.2, 0.9), rnd(-0.5, 0.5)), { life: rnd(0.5, 1.1), size: rnd(0.1, 0.24), r: 4.5, g: 3, b: 0.6, drag: 1.2, grav: -0.3, tw: rnd(7, 14) });
    }
  }

  /** real：真实过了多久（发光体按这个走）；dt：粒子用的时间（慢镜头时也别慢得看不出在动）。 */
  function update(real, dt) {
    for (let i = fxs.length - 1; i >= 0; i--) {
      const f = fxs[i];
      f.age += real;
      if (f.age < 0) continue;
      const k = f.age / f.life;
      if (k >= 1) {
        root.remove(f.mesh);
        f.mesh.material.dispose();
        fxs.splice(i, 1);
        continue;
      }
      f.mesh.visible = true;
      f.tick(k, f.age);
      if (gain < 1) f.mesh.material.opacity *= gain;
    }
    let w = 0;
    for (let i = 0; i < P.length; i++) {
      const q = P[i];
      q.age += dt;
      if (q.age >= q.life) continue;
      const damp = Math.exp(-q.drag * dt);
      q.v.multiplyScalar(damp);
      q.v.y -= q.grav * dt;
      q.p.addScaledVector(q.v, dt);
      if (q.p.y < 0.05 && q.grav > 0) {
        q.p.y = 0.05;
        q.v.y *= -0.35;
      }
      const k = q.age / q.life, fade = gain * (1 - k) * (1 - k) * (q.tw ? 0.55 + 0.45 * Math.sin(q.age * q.tw + q.ph) : 1);
      pos[w * 3] = q.p.x;
      pos[w * 3 + 1] = q.p.y;
      pos[w * 3 + 2] = q.p.z;
      col[w * 3] = q.r * fade;
      col[w * 3 + 1] = q.g * fade;
      col[w * 3 + 2] = q.b * fade;
      size[w] = q.size * (1 - 0.5 * k);
      P[w++] = q;
    }
    P.length = w;
    pgeo.setDrawRange(0, w);
    pgeo.attributes.position.needsUpdate = true;
    pgeo.attributes.aColor.needsUpdate = true;
    pgeo.attributes.aSize.needsUpdate = true;
  }

  /** 画布大小变了以后调：粒子的大小要跟着屏幕高度走。 */
  function resize(h) {
    pmat.uniforms.uScale.value = h * 1.6;
  }

  return { goldCut, blast, trail, update, resize, setGain: (g) => (gain = g), get busy() { return fxs.length > 0; } };
}
