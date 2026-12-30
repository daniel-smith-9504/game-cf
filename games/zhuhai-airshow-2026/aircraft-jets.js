(() => {
  const T = THREE;
  const material = (color, roughness = 0.56, metalness = 0.15) =>
    new T.MeshStandardMaterial({ color, roughness, metalness, side: T.DoubleSide });
  const canopy = new T.MeshPhysicalMaterial({
    vertexColors: true, roughness: 0.19, metalness: 0.22, envMapIntensity: 1.15,
    clearcoat: 0.92, clearcoatRoughness: 0.14, side: T.DoubleSide,
    iridescence: 0.20, iridescenceIOR: 1.33, iridescenceThicknessRange: [265, 338]
  });
  const canopyRim = material(0x303c40, 0.6);
  const sealEdge = material(0x626864, 0.49, 0.20);
  const voidMat = material(0x111b20, 0.86, 0.04);
  const j20CanopyPaint = new T.MeshPhysicalMaterial({
    vertexColors: true, roughness: 0.20, metalness: 0.23,
    clearcoat: 0.93, clearcoatRoughness: 0.13, iridescence: 0.27, iridescenceIOR: 1.33,
    iridescenceThicknessRange: [245, 315], side: T.DoubleSide
  });
  const ductPaint = material(0xffffff, 0.91, 0.04);
  ductPaint.vertexColors = true;
  const exhaustMat = material(0x41484a, 0.39, 0.54);
  const silverMat = material(0x8c9290, 0.29, 0.52);
  const thermalMat = material(0x6c5748, 0.46, 0.42);
  const nozzleFeather = [material(0x65594e, 0.72, 0.24), material(0x73706b, 0.61, 0.29),
    material(0x4e5356, 0.75, 0.25)];
  const rearFrame = material(0x747475, 0.55, 0.34);
  const nozzleDepth = material(0x2b2826, 0.92, 0.16);
  const opticalGlass = material(0x263236, 0.24, 0.33);
  const ruWhite = material(0xe5e9df, 0.48, 0.08);
  const ruRed = material(0xbf291e, 0.5, 0.08);
  const aeGold = material(0xbba25b, 0.48, 0.23);
  const bayiWhite = material(0xe3e7e7, 0.47, 0.10);
  const bayiRed = material(0xb72525, 0.52, 0.08);

  function makeTexture(data, width, height, srgb = false) {
    const map = new T.DataTexture(data, width, height);
    if (srgb) map.colorSpace = T.SRGBColorSpace;
    map.wrapS = map.wrapT = T.RepeatWrapping;
    map.generateMipmaps = true;
    map.minFilter = T.LinearMipmapLinearFilter;
    map.magFilter = T.LinearFilter;
    map.anisotropy = 4;
    map.needsUpdate = true;
    return map;
  }

  // 面板线和铆钉的高度通道转成切线空间法线，侧光下接缝才有真实的明暗边。
  // 高度先做 3×3 平滑去掉逐像素噪点，否则粗纹素会把噪点放大成裂纹和皱褶。
  function normalTexture(heightData, width, height, strength = 2.4) {
    const pixels = new Uint8Array(width * height * 4);
    const raw = (x, y) => heightData[(((y + height) % height) * width + ((x + width) % width)) * 4];
    const tone = (x, y) => {
      let sum = 0;
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) sum += raw(x + i, y + j);
      return sum / (9 * 255);
    };
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const dx = (tone(x + 2, y) - tone(x - 2, y)) * strength;
        const dy = (tone(x, y + 2) - tone(x, y - 2)) * strength;
        const length = Math.hypot(dx, dy, 1);
        const i = (y * width + x) * 4;
        pixels[i] = Math.round((-dx / length * .5 + .5) * 255);
        pixels[i + 1] = Math.round((-dy / length * .5 + .5) * 255);
        pixels[i + 2] = Math.round((1 / length * .5 + .5) * 255);
        pixels[i + 3] = 255;
      }
    }
    return makeTexture(pixels, width, height);
  }

  // 可见接缝的风格与区段来自参考影像，具体不可辨的检修盖轮廓作展陈简化。
  const finishProfiles = {
    j20a: [11, 0.82, 0.16, 0.38, 0.58, 0.74, 0.86],
    j50: [104, 0.91, 0.21, 0.43, 0.61, 0.76, 0.91],
    j35a: [16, 0.88, 0.19, 0.44, 0.66, 0.81, 0.90],
    j35: [20, 0.84, 0.21, 0.41, 0.56, 0.67, 0.87],
    j16: [26, 0.62, 0.23, 0.36, 0.55, 0.70, 0.80],
    j15t: [35, 0.66, 0.22, 0.39, 0.59, 0.72, 0.82],
    j16d: [41, 0.73, 0.26, 0.37, 0.53, 0.69, 0.83],
    j10c: [49, 0.69, 0.19, 0.39, 0.54, 0.70, 0.87],
    su35s: [58, 0.67, 0.27, 0.45, 0.58, 0.68, 0.86],
    su30sm: [63, 0.65, 0.28, 0.43, 0.62, 0.73, 0.86],
    jl15: [76, 0.70, 0.20, 0.41, 0.56, 0.76, 0.88],
    l15e: [91, 0.72, 0.21, 0.47, 0.64, 0.78, 0.89]
  };
  const finishCache = new Map();

  function textureFinish(id, variant) {
    const key = id + '/' + variant;
    if (finishCache.has(key)) return finishCache.get(key);
    const [modelSeed, matte, ...stations] = finishProfiles[id];
    const width = variant === 'fuselage' ? 640 : 256;
    const height = variant === 'fuselage' ? 384 : 256;
    const color = new Uint8Array(width * height * 4);
    const surface = new Uint8Array(width * height * 4);
    const stain = (x, y) => Math.sin(x * 0.031 + modelSeed * 0.31) * 2.7 + Math.cos(y * 0.023) * 2.1;
    let seed = modelSeed * 54413 + 571231;
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        const grain = (seed >>> 27) - 16;
        const broad = stain(x, y);
        const value = Math.round(247 + grain * 0.24 + broad);
        const i = (y * width + x) * 4;
        color[i] = color[i + 1] = color[i + 2] = value;
        color[i + 3] = surface[i + 3] = 255;
        surface[i] = 132 + Math.round(grain * 0.14);
        surface[i + 1] = Math.round(241 + (matte - 0.75) * 35 + broad * 0.85 + grain * 0.32);
        surface[i + 2] = 139;
      }
    }
    const mark = (x, y, shade, emboss = 0) => {
      const col = ((Math.round(x) % width) + width) % width;
      const row = ((Math.round(y) % height) + height) % height;
      const i = (row * width + col) * 4;
      const value = T.MathUtils.clamp(color[i] + shade, 0, 255);
      color[i] = value;
      color[i + 1] = value;
      color[i + 2] = value;
      surface[i] = T.MathUtils.clamp(surface[i] + emboss, 0, 255);
    };
    const seam = (a, b, shade = -34, fasten = false) => {
      const ax = a[0] * width, ay = a[1] * height;
      const bx = b[0] * width, by = b[1] * height;
      const span = Math.ceil(Math.hypot(bx - ax, by - ay));
      const normalX = (by - ay) / (span || 1);
      const normalY = (ax - bx) / (span || 1);
      for (let i = 0; i <= span; i++) {
        const x = T.MathUtils.lerp(ax, bx, i / (span || 1));
        const y = T.MathUtils.lerp(ay, by, i / (span || 1));
        mark(x, y, shade, -11);
        if (Math.abs(shade) >= 32) mark(x - normalX, y - normalY, 4, 4);
        if (fasten && i % 12 === 4) {
          const xx = x + normalX * 3;
          const yy = y + normalY * 3;
          mark(xx, yy, shade - 6, -8);
          mark(xx + normalX, yy + normalY, 10, 9);
        }
      }
    };
    const panel = (x, y, w, h, beveled, fasten = true) => {
      const cut = beveled ? Math.min(w, 0.024) * 0.57 : 0;
      const rows = [[x + cut, y], [x + w - cut, y], [x + w, y + h * 0.25],
        [x + w, y + h * 0.77], [x + w - cut, y + h], [x + cut, y + h],
        [x, y + h * 0.77], [x, y + h * 0.25]];
      const tint = Math.round(-4 - (1 - matte) * 8 - ((Math.round(x * 148) + modelSeed) % 3) * 3);
      for (let yy = Math.ceil(y * height) + 5; yy < (y + h) * height - 5; yy++) {
        for (let xx = Math.ceil(x * width) + 6; xx < (x + w) * width - 5; xx++) {
          mark(xx, yy, tint);
        }
      }
      rows.forEach((p, i) => seam(p, rows[(i + 1) % rows.length], matte > 0.78 ? -25 : -33, fasten));
    };
    if (variant === 'fuselage') {
      // 以机背为对称轴铺设检修盖，避开座舱中央和机腹纹理接缝。
      for (const sign of [-1, 1]) {
        const side = .5 + sign * .25;
        const [nose, cabin, mid, flank, exhaust] = stations;
        const chamfer = matte > 0.77;
        panel(nose, side - .043, .072, .086, chamfer, false);
        panel(cabin, side - .056, .092, .112, chamfer);
        panel(mid, side - .046, .081, .092, chamfer, !chamfer);
        panel(flank, side - .042, .059, .084, chamfer);
        panel(exhaust, side - .067, .051, .134, chamfer);
        const spine = .5 + sign * .094;
        seam([.34, spine], [.91, spine], -21, !chamfer);
        seam([.18, side + sign * .086], [.83, side + sign * .086], -19);
        for (const x of [cabin, mid, flank, exhaust]) {
          seam([x, spine], [x + .014, side - sign * .059], -19);
        }
        panel(.44, .5 + sign * .045 - .026, .109, .052, true, false);
        panel(.58, .5 + sign * .045 - .026, .062, .052, true, false);
        for (let i = 0; i < 6; i++) {
          const x = .704 + i * .009;
          seam([x, .5 + sign * .032], [x + .005, .5 + sign * .067], -40);
        }
        for (let i = 0; i < 11; i++) {
          const y = side - sign * (.106 + i * .007);
          seam([0.86, y], [0.96 - (i % 3) * 0.021, y - sign * .004], -Math.max(5, 14 - i), false);
        }
      }
    } else if (variant === 'wing') {
      // 利用现有俯投坐标，分缝随每种机翼的后掠角和后缘折点走。
      const [root, front, span, tipFront, tipRear, kinkX, kinkZ, rear] = jets[id].wing;
      for (const side of [-1, 1]) {
        const at = (u, v) => {
          const x = T.MathUtils.lerp(root, span, u);
          const aft = x < kinkX ? T.MathUtils.lerp(rear, kinkZ, (x-root)/(kinkX-root))
            : T.MathUtils.lerp(kinkZ, tipRear, (x-kinkX)/(span-kinkX));
          return [.5 + side * x / 7.2, .5 + T.MathUtils.lerp(T.MathUtils.lerp(front, tipFront, u), aft, v) / 9.6];
        };
        const bend = (kinkX-root)/(span-root);
        for (const v of [.14, .67, .87]) {
          seam(at(.04, v), at(bend, v), -29, true);
          seam(at(bend, v), at(.975, v), -29, true);
        }
        for (const u of [.12, .29, bend, .66, .91]) seam(at(u, .025), at(u, .97), -22);
        for (const u of [.17, .36]) {
          const [x, y] = at(u, .44);
          panel(x - .014, y - .024, .028, .048, true, false);
        }
      }
    } else if (variant === 'metal') {
      for (let i = 0; i < 24; i++) {
        const y = i / 24;
        seam([0, y], [1, y + 0.012], i % 4 ? -24 : -43);
      }
    }
    const result = {
      color: makeTexture(color, width, height, true),
      surface: makeTexture(surface, width, height),
      normal: normalTexture(surface, width, height)
    };
    finishCache.set(key, result);
    return result;
  }

  const metalTexture = textureFinish('su35s', 'metal');
  for (const piece of [exhaustMat, silverMat, thermalMat, ...nozzleFeather, rearFrame]) {
    piece.map = metalTexture.color;
    piece.normalMap = metalTexture.normal;
    piece.normalScale.set(.8, .8);
  }
  const nozzlePaint = material(0xffffff, 0.49, 0.68);
  const collarPaint = material(0xffffff, 0.56, 0.62);
  for (const alloy of [nozzlePaint, collarPaint]) {
    Object.assign(alloy, { vertexColors: true, map: metalTexture.color, normalMap: metalTexture.normal, normalScale: new T.Vector2(.7, .7) });
  }

  // 非隐身涂装带一层清漆，机身在太阳下有连续的高光带；隐身涂层保持哑光。
  function airframeMaterial(color, texture, roughness = 0.76, coat = 0) {
    const mat = coat > 0
      ? new T.MeshPhysicalMaterial({ color, roughness, metalness: 0.055, side: T.DoubleSide,
        clearcoat: coat, clearcoatRoughness: 0.28 })
      : material(color, roughness, 0.055);
    mat.userData.airframePaint = true;
    mat.map = texture.color;
    mat.roughnessMap = texture.surface;
    mat.normalMap = texture.normal;
    mat.normalScale.set(.3, .3);
    mat.envMapIntensity = 0.66 + coat * 0.5;
    return mat;
  }

  function leaveNozzleBoreOpen(skin, engines) {
    const [side, y, z, radius] = engines;
    // 主机身与独立短舱的网格相接。喷口喉环内保留通孔，外形轮廓不变。
    skin.onBeforeCompile = shader => {
      shader.uniforms.exhibitBore = { value: new T.Vector4(side, y, z, radius) };
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vExhibitSkin;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvExhibitSkin = position;');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vExhibitSkin;\nuniform vec4 exhibitBore;')
        .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
          if (vExhibitSkin.z > exhibitBore.z - 0.455 &&
            length(vec2(abs(vExhibitSkin.x) - exhibitBore.x, vExhibitSkin.y - exhibitBore.y)) <
              exhibitBore.w * 0.67) discard;`);
    };
  }

  function mesh(parent, geometry, mat) {
    const object = new T.Mesh(geometry, mat);
    parent.add(object);
    return object;
  }

  function geometry(points, triangles) {
    const shape = new T.BufferGeometry();
    shape.setAttribute('position', new T.Float32BufferAttribute(points.flat(), 3));
    const uv = points.flatMap(([x, , z]) => [0.5 + x / 7.2, 0.5 + z / 9.6]);
    shape.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    shape.setIndex(triangles.flat());
    shape.computeVertexNormals();
    return shape;
  }

  function airframeSection(rows, z) {
    let index = 1;
    while (index < rows.length - 1 && rows[index][0] < z) index++;
    const a = rows[index - 1];
    const b = rows[index];
    const span = b[0] - a[0];
    const u = T.MathUtils.clamp((z - a[0]) / span, 0, 1);
    const u2 = u * u;
    const u3 = u2 * u;
    return [z, ...[1, 2, 3].map(channel => {
      const secant = (b[channel] - a[channel]) / span;
      const tangent = (x, y) => x * y > 0 ? (2 * x * y) / (x + y) : 0;
      const earlier = rows[index - 2];
      const later = rows[index + 1];
      const da = earlier ? tangent(secant, (a[channel] - earlier[channel]) / (a[0] - earlier[0])) : secant;
      const db = later ? tangent(secant, (later[channel] - b[channel]) / (later[0] - b[0])) : secant;
      return (2 * u3 - 3 * u2 + 1) * a[channel] + (u3 - 2 * u2 + u) * span * da
        + (-2 * u3 + 3 * u2) * b[channel] + (u3 - u2) * span * db;
    })];
  }

  const soften = (power, z, start) => T.MathUtils.lerp(Math.min(1, power + 0.16), power,
    T.MathUtils.smoothstep(z, start + 0.21, start + 1.78));

  function contourPoint(section, angle, power, offsetX = 0) {
    const [z, width, top, bottom] = section;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const mid = (top + bottom) / 2;
    return [offsetX + Math.sign(cos) * Math.abs(cos) ** power * width,
      mid + Math.sign(sin) * Math.abs(sin) ** power * (top - bottom) / 2, z];
  }

  const chineSections = {
    dragon: [[0, 1, 0], [15, 0.85, 0.27], [37, 0.57, 0.68], [66, 0.25, 0.95], [90, 0, 1], [91, 0, -1],
      [107, 0.26, -0.99], [130, 0.57, -0.84], [154, 0.87, -0.48], [167, 0.98, -0.15], [180, 1, 0]],
    falcon: [[0, 1, 0], [16, 0.90, 0.31], [36, 0.66, 0.69], [62, 0.34, 0.95], [90, 0, 1], [91, 0, -1],
      [114, 0.35, -1], [142, 0.75, -0.78], [159, 0.92, -0.45], [171, 0.995, -0.17], [180, 1, 0]]
  };

  function skinPoint(rows, z, angle, power, chine, offsetX = 0) {
    const section = airframeSection(rows, z);
    const round = contourPoint(section, angle, soften(power, z, rows[0][0]), offsetX);
    if (!chine) return round;
    const degrees = (angle * 180 / Math.PI + 360) % 360;
    const bearing = (degrees <= 90 ? degrees : degrees <= 270 ? 180 - degrees : degrees - 360);
    const folded = bearing >= 0 ? bearing : 91 + (90 + bearing) * 89 / 90;
    const profile = chineSections[chine];
    const i = Math.max(1, profile.findIndex(item => item[0] >= folded));
    const [a, b] = [profile[i - 1], profile[i]];
    const u = (folded - a[0]) / (b[0] - a[0]);
    const fractionX = T.MathUtils.lerp(a[1], b[1], u);
    const fractionY = T.MathUtils.lerp(a[2], b[2], u);
    const [, width, top, bottom] = section;
    const taper = T.MathUtils.smoothstep(z, rows[0][0] + 0.10, rows[0][0] + 0.69)
      * (1 - T.MathUtils.smoothstep(z, 2.1, 4.0) * 0.70);
    const lateral = degrees > 90 && degrees < 270 ? -1 : 1;
    const mid = (top + bottom) / 2 + (top - bottom) * (chine === 'dragon' ? 0.105 : 0.075);
    const chin = mid + fractionY * (fractionY > 0 ? top - mid : mid - bottom);
    return [T.MathUtils.lerp(round[0], offsetX + lateral * width * fractionX, taper),
      T.MathUtils.lerp(round[1], chin, taper), z];
  }

  // 放样截面定义公开可辨识的外形轮廓，尺寸仅用于展厅模型。
  function loft(parent, rows, mat, power = 0.9, offsetX = 0, count = 20, close = true, tint = null, chine = null, underside = null) {
    const points = [];
    const triangles = [];
    const first = rows[0][0];
    const last = rows.at(-1)[0];
    const smooth = tint || rows.length >= 7;
    const steps = smooth ? Math.ceil((last - first) * 10) + 1 : rows.length;
    const painted = [];
    for (let j = 0; j < steps; j++) {
      const z = T.MathUtils.lerp(first, last, j / (steps - 1));
      const row = smooth ? airframeSection(rows, z) : rows[j];
      const aspect = tint ? soften(power, z, first) : power;
      const color = tint?.(z);
      for (let i = 0; i < count; i++) {
        const angle = i * Math.PI * 2 / count;
        points.push(chine ? skinPoint(rows, z, angle, power, chine, offsetX) : contourPoint(row, angle, aspect, offsetX));
        if (color) {
          // 舱盖边缘加深，弧面用已有顶点表现镀膜明暗，不叠加透明层。
          const shade = mat === canopy
            ? .38 + .57 * Math.max(0, Math.sin(angle)) + .64 * Math.exp(-80 * (Math.abs(Math.cos(angle)) - .5) ** 2)
            : 0.965 + Math.sin(angle) * 0.024 + Math.cos(z * 4 + angle * 2.4) * 0.011;
          const belly = underside ? T.MathUtils.smoothstep(-Math.sin(angle), 0.07, 0.64)
            * T.MathUtils.smoothstep(z, first + 0.92, first + 1.80) : 0;
          painted.push(T.MathUtils.lerp(color.r, underside?.r ?? color.r, belly) * shade,
            T.MathUtils.lerp(color.g, underside?.g ?? color.g, belly) * shade,
            T.MathUtils.lerp(color.b, underside?.b ?? color.b, belly) * shade);
        }
      }
    }
    for (let j = 0; j < steps - 1; j++) {
      for (let i = 0; i < count; i++) {
        const a = j * count + i;
        const b = j * count + (i + 1) % count;
        triangles.push([a, b, a + count], [b, b + count, a + count]);
      }
    }
    if (close) {
      for (let i = 1; i < count - 1; i++) {
        const end = (steps - 1) * count;
        triangles.push([0, i + 1, i], [end, end + i, end + i + 1]);
      }
    }
    const shape = geometry(points, triangles);
    if (painted.length) {
      shape.setAttribute('color', new T.Float32BufferAttribute(painted, 3));
      // 底部重复列两侧共享法线，保留独立的 0/1 纹理坐标。
      const normals = shape.attributes.normal;
      const stride = count + 1;
      const stitched = new Float32Array(steps * stride * 3);
      const positions = new Float32Array(stitched.length);
      const baseColors = new Float32Array(stitched.length);
      const uv = new Float32Array(steps * stride * 2);
      const quietSeam = Math.round(count * 0.75);
      const indices = [];
      for (let j = 0; j < steps; j++) {
        for (let i = 0; i < stride; i++) {
          const original = j * count + (i + quietSeam) % count;
          const k = j * stride + i;
          positions.set(points[original], k * 3);
          baseColors.set(painted.slice(original * 3, original * 3 + 3), k * 3);
          stitched.set([normals.getX(original), normals.getY(original), normals.getZ(original)], k * 3);
          uv.set([j / (steps - 1), i / count], k * 2);
          if (j < steps - 1 && i < count) indices.push(k, k + 1, k + stride, k + 1, k + 1 + stride, k + stride);
          if (close && i > 0 && i < count - 1) {
            if (j === 0) indices.push(0, k + 1, k);
            if (j === steps - 1) indices.push(j * stride, k, k + 1);
          }
        }
      }
      shape.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
      shape.setAttribute('normal', new T.Float32BufferAttribute(stitched, 3));
      shape.setAttribute('color', new T.Float32BufferAttribute(baseColors, 3));
      shape.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
      shape.setIndex(indices);
    }
    return mesh(parent, shape, mat);
  }

  const mix = (a, b, t) => a.map((value, i) => value + (b[i] - value) * t);
  const point = (x, y, z, side) => [x * side, y, z];

  function paint(parent, points, mat) {
    const triangles = [];
    for (let i = 1; i < points.length - 1; i++) triangles.push([0, i, i + 1]);
    return mesh(parent, geometry(points, triangles), mat);
  }

  function paintStrip(parent, segments, mat, sectionAt) {
    const points = [];
    const faces = [];
    for (let i = 0; i <= segments; i++) {
      const section = sectionAt(i / segments);
      const columns = section.length;
      const start = points.length;
      points.push(...section);
      if (i > 0) {
        for (let j = 1; j < columns; j++) {
          const next = start + j;
          const previous = next - columns;
          faces.push([previous - 1, next - 1, next], [previous - 1, next, previous]);
        }
      }
    }
    mesh(parent, geometry(points, faces), mat);
  }

  function line(parent, points, color, opacity = 0.48) {
    const shape = new T.BufferGeometry().setFromPoints(points.map(([x, y, z]) => new T.Vector3(x, y, z)));
    const stroke = new T.Line(shape, new T.LineBasicMaterial({ color, transparent: true, opacity }));
    stroke.userData.ownMaterial = true;
    parent.add(stroke);
    return stroke;
  }

  const foilRings = [0, 0.41, 0.79, 1];
  // 中央切线平缓，外缘自然收薄，避免原曲线在翼面中央形成凹点。
  const foilCamber = t => t * (1 - t);

  function foilRise(t, height) {
    const index = Math.max(1, foilRings.findIndex(ring => ring >= t));
    const a = foilRings[index - 1];
    const b = foilRings[index];
    return height * T.MathUtils.lerp(foilCamber(a), foilCamber(b), (t - a) / (b - a));
  }

  // 翼面上下各有自身厚度，涂装与舵面线跟随翼面定位。
  function airfoil(parent, outline, height, side, colors, relief, profileOnly = false) {
    const contour = outline.map(([x, y, z]) => point(x, y, z, side));
    const center = contour.reduce((acc, cur) => acc.map((v, i) => v + cur[i] / contour.length), [0, 0, 0]);
    const top = [center[0] + relief[0] * side, center[1] + height, center[2] + relief[1]];
    const bottom = [center[0] + relief[0] * side, center[1] - height * 0.64, center[2] + relief[1]];
    const profile = { contour, top, height };
    if (profileOnly) return profile;
    const points = [];
    const groups = [[], [], []];
    const n = contour.length;
    // 翼面用三个同心截面形成弧度，上下表面各自计算法线。
    for (const [crown, camberHeight, upper] of [[top, height, true], [bottom, -height * 0.64, false]]) {
      const start = points.length;
      points.push(crown);
      for (const t of foilRings.slice(1)) {
        const lift = foilCamber(t) * camberHeight;
        for (const vertex of contour) {
          const p = mix(crown, vertex, t);
          p[1] += lift;
          points.push(p);
        }
      }
      const reverse = (side > 0) !== upper;
      const facet = (faces, a, b, c) => faces.push(reverse ? [a, c, b] : [a, b, c]);
      for (let i = 0; i < n; i++) {
        const next = (i + 1) % n;
        const faces = groups[upper ? i === n - 3 ? 1 : 0 : 2];
        facet(faces, start, start + 1 + next, start + 1 + i);
        for (let k = 1; k < foilRings.length - 1; k++) {
          const inner = start + 1 + (k - 1) * n;
          const outer = inner + n;
          facet(faces, inner + i, inner + next, outer + i);
          facet(faces, inner + next, outer + next, outer + i);
        }
      }
    }
    const shape = geometry(points, groups.flat());
    let first = 0;
    for (let i = 0; i < groups.length; i++) {
      const count = groups[i].length * 3;
      if (count) shape.addGroup(first, count, i);
      first += count;
    }
    mesh(parent, shape, [colors.main, colors.trailing, colors.underside]);
    return profile;
  }

  function movable(aircraft, from, to, input, factor) {
    const pivot = new T.Group();
    const hinge = new T.Group();
    const surface = new T.Group();
    const origin = new T.Vector3(...from);
    const axis = new T.Vector3(...to).sub(origin).normalize();
    const inverse = new T.Quaternion();
    pivot.position.copy(origin);
    pivot.quaternion.setFromUnitVectors(new T.Vector3(1, 0, 0), axis);
    inverse.copy(pivot.quaternion).invert();
    surface.position.copy(origin).negate().applyQuaternion(inverse);
    surface.quaternion.copy(inverse);
    aircraft.add(pivot);
    pivot.add(hinge);
    hinge.add(surface);
    (aircraft.userData.controls ||= []).push({ object: hinge, axis: 'x', input, factor });
    return surface;
  }

  function topPoint(wing, p) {
    const [x, , z] = p;
    const surface = wing.skin || wing;
    const q = surface.top;
    for (let i = 0; i < surface.contour.length; i++) {
      const a = surface.contour[i];
      const b = surface.contour[(i + 1) % surface.contour.length];
      const det = (a[0] - q[0]) * (b[2] - q[2]) - (a[2] - q[2]) * (b[0] - q[0]);
      const u = ((x - q[0]) * (b[2] - q[2]) - (z - q[2]) * (b[0] - q[0])) / det;
      const v = ((a[0] - q[0]) * (z - q[2]) - (a[2] - q[2]) * (x - q[0])) / det;
      if (u >= -0.001 && v >= -0.001 && u + v <= 1.001) {
        return [x, q[1] + u * (a[1] - q[1]) + v * (b[1] - q[1])
          + foilRise(T.MathUtils.clamp(u + v, 0, 1), surface.height) + 0.009, z];
      }
    }
    if (wing.skin) return topPoint({ contour: wing.contour, top: wing.top, height: wing.height }, p);
    return [x, p[1] + 0.012, z];
  }

  function wingCoordinate(wing, span, chord) {
    const [rootFront, tipFront, tipRear, , rootRear] = wing.contour;
    return mix(mix(rootFront, tipFront, span), mix(rootRear, tipRear, span), chord);
  }

  function wingFlowGuides(parent, surface, inner, outer) {
    const tracks = parent.userData.wingFlow ||= [];
    // 用主翼外廓找同一展向位置的前后缘，再沿真实翼面取点。
    for (const span of [.28, .45, .63]) {
      const x = T.MathUtils.lerp(inner, outer, span);
      const edges = [];
      for (let i = 0; i < surface.contour.length; i++) {
        const a = surface.contour[i], b = surface.contour[(i + 1) % surface.contour.length];
        if ((x - a[0]) * (x - b[0]) < 0) edges.push(T.MathUtils.lerp(a[2], b[2], (x - a[0]) / (b[0] - a[0])));
      }
      if (edges.length < 2) continue;
      const front = Math.min(...edges), rear = Math.max(...edges);
      const track = [.09, .46, .83].map(chord => {
        const point = topPoint(surface, [x, 0, T.MathUtils.lerp(front, rear, chord)]);
        return new T.Vector3(point[0], point[1] + .022, point[2]);
      });
      track.push(track.at(-1).clone().add(new T.Vector3(Math.sign(outer) * .07, .048, (rear - front) * .42)));
      tracks.push(track);
    }
  }

  function wingStripe(parent, wing, coords, mat) {
    // 涂装沿翼展及弦向细分，贴合弯曲翼面。
    const raw = coords.map(([span, chord]) => wingCoordinate(wing, span, chord));
    const [a, b, c, d] = raw;
    paintStrip(parent, 28, mat, t => {
      const left = mix(a, b, t);
      const right = mix(d, c, t);
      return Array.from({ length: 7 }, (_, i) => topPoint(wing, mix(left, right, i / 6)));
    });
  }

  function wingLivery(parent, wing, livery) {
    if (livery === 'russia') {
      wingStripe(parent, wing, [[0.02, 0.020], [0.98, 0.014], [0.98, 0.078], [0.02, 0.054]], ruWhite);
      wingStripe(parent, wing, [[0.02, 0.056], [0.98, 0.079], [0.98, 0.41], [0.02, 0.185]], ruRed);
      wingStripe(parent, wing, [[0.02, 0.187], [0.98, 0.412], [0.98, 0.468], [0.02, 0.213]], ruWhite);
      return;
    }
    if (livery === 'uae') {
      wingStripe(parent, wing, [[0.03, 0.12], [0.98, 0.22], [0.98, 0.49], [0.03, 0.32]], aeGold);
      return;
    }
    if (livery === 'bayi') {
      wingStripe(parent, wing, [[0.08, 0.37], [0.97, 0.21], [0.97, 0.40], [0.08, 0.49]], bayiWhite);
      wingStripe(parent, wing, [[0.08, 0.49], [0.97, 0.40], [0.97, 0.48], [0.08, 0.54]], bayiRed);
    }
  }

  function wing(parent, w, side, colors, livery, thickness = 0.084, hingeGap = 0.002) {
    const [root, front, span, tipFront, tipRear, kinkX, kinkZ, rear, height] = w;
    const outline = [
      [root, height, front], [span, height - 0.02, tipFront],
      [span * 0.98, height - 0.035, tipRear], [kinkX, height - 0.012, kinkZ],
      [root, height, rear]
    ];
    const shell = airfoil(parent, outline, thickness, side, colors, [-0.12, -0.13], true);
    const [leading, tip, outboard, pin, trailing] = outline;
    const outerJoint = mix(tip, outboard, 0.57);
    const innerTrailing = mix(outboard, pin, 0.74);
    const innerJoint = [innerTrailing[0] - 0.07, height - 0.015, innerTrailing[2] - (tipRear - tipFront) * 0.43];
    const relief = [-0.12, -0.13];
    const hull = airfoil(parent, [leading, tip, outerJoint, innerJoint, innerTrailing, pin, trailing],
      thickness * 0.91, side, colors, relief);
    shell.skin = hull;
    wingFlowGuides(parent, hull, side * root, side * span);
    wingLivery(parent, shell, livery);
    const pivot = [innerJoint, outerJoint].map(([x, y, z]) => point(x, y, z, side));
    if (side < 0) pivot.reverse();
    const aileron = movable(parent, ...pivot, 'roll', -side * 0.37);
    const offset = p => [p[0], p[1] - 0.002, p[2] + hingeGap];
    airfoil(aileron, [offset(innerJoint), offset(outerJoint), outboard, innerTrailing],
      thickness * 0.30, side, { ...colors, main: colors.trailing }, [0, 0]);
    const seam = (...nodes) => {
      const edge = nodes.slice(1).flatMap((end, index) =>
        Array.from({ length: 12 }, (_, i) => topPoint(hull, mix(nodes[index], end, i / 11))));
      line(parent, edge, 0x353c3e, 0.44);
      line(parent, edge.map(([x, y, z]) => [x, y + 0.001, z + 0.007]), 0xb9bcb5, 0.22);
    };
    const inboardLine = [
      mix(leading, tip, 0.28), mix(leading, tip, 0.57), mix(leading, tip, 0.84)
    ].map(p => point(p[0] * 0.995, p[1], p[2] + 0.066, side));
    seam(...inboardLine);
    if (livery === 'subdued') {
      const edgePoints = [innerJoint, outerJoint].map(([x, y, z]) => point(x, y + 0.005, z - 0.019, side));
      seam(edgePoints[0], edgePoints[1]);
    }
    line(parent, [wingCoordinate(shell, 0.15, 0.81), wingCoordinate(shell, 0.43, 0.82)]
      .map(p => topPoint(hull, p)), 0x2d393b, 0.52);
    return shell;
  }

  function lambdaWing(parent, wing, side, colors) {
    const [root, front, span, outerFront, outerRear, kinkX, kinkZ, rear, y] = wing;
    const leading = [root, y, front];
    const tip = [span, y - .034, outerFront];
    const tipRear = [span * .97, y - .043, outerRear];
    const notch = [kinkX, y - .018, kinkZ];
    const spike = [root + .29, y - .025, rear + .27];
    const trailing = [root - .12, y - .023, rear - .08];
    const tipHinge = [mix(leading, tip, .86), mix(tipRear, notch, .46)];
    const elevonHinge = [[root + .17, y - .020, rear - .18], [kinkX - .13, y - .014, kinkZ - .19]];
    // 后缘折口和可动外翼按试飞照片建形，铰接面供游戏展示及手动输入驱动。
    const hull = airfoil(parent, [leading, ...tipHinge, notch, elevonHinge[1], elevonHinge[0], trailing],
      .083, side, colors, [.04, -.24]);
    wingFlowGuides(parent, hull, side * root, side * span);
    const mirror = ([x, h, z]) => point(x, h, z, side);
    const wingtip = movable(parent, ...tipHinge.map(mirror), 'roll', .47);
    const tipGap = tipHinge.map(([x, h, z]) => [x + .013, h, z]);
    airfoil(wingtip, [tipGap[0], tip, tipRear, tipGap[1]], .034, side, colors, [0, 0]);
    navigationLight(wingtip, side, tip[0] * .992, tip[1], tip[2]);
    const elevon = movable(parent, ...elevonHinge.map(mirror), 'pitch', -side * .32);
    const elevonGap = elevonHinge.map(([x, h, z]) => [x, h - .003, z + .014]);
    airfoil(elevon, [...elevonGap, notch, spike], .027, side,
      { ...colors, main: colors.trailing }, [0, 0]);
  }

  function stabilizer(parent, dimensions, colors, side, pitchFactor = 0, downward = 0) {
    const [root, span, front, tipFront, tipRear, rear, y] = dimensions;
    const outline = [
      [root, y, front], [span, y - 0.035, tipFront],
      [span * 0.97, y - 0.045, tipRear], [root, y, rear]
    ];
    // 腹鳍以根部纵轴向下外倾，保持根部及前后站位，避免长成水平小翼。
    if (downward) for (const point of outline) {
      const width = point[0] - root;
      point[0] = root + width * Math.cos(downward);
      point[1] -= width * Math.sin(downward);
    }
    let holder = parent;
    if (pitchFactor) {
      const hinge = [mix(outline[0], outline[3], 0.43), mix(outline[1], outline[2], 0.39)]
        .map(([x, yy, z]) => point(x, yy, z, side));
      if (side < 0) hinge.reverse();
      holder = movable(parent, ...hinge, 'pitch', pitchFactor);
    }
    airfoil(holder, outline, 0.048, side, colors, [0, -0.05]);
  }

  function verticalTail(parent, d, colors, side, livery, allMoving) {
    const [base, tip, baseY, topY, front, topFront, topRear, rear] = d;
    const outline = [
      point(base, baseY, front, side), point(tip, topY, topFront, side),
      point(tip, topY + 0.025, topRear, side), point(base, baseY, rear, side)
    ];
    const upperHinge = mix(outline[1], outline[2], 0.71);
    const lowerHinge = mix(outline[0], outline[3], 0.72);
    const tail = allMoving ? movable(parent, mix(outline[0], outline[3], 0.39),
      mix(outline[1], outline[2], 0.31), 'yaw', -0.29) : parent;
    const fin = allMoving ? outline : [outline[0], outline[1], upperHinge, lowerHinge];
    // 垂尾按翼根、过渡段、翼尖放样，前缘圆钝，后缘收薄。
    const depth = allMoving ? .046 : base === 0 ? .078 : .061;
    const section = (h, t, face) => {
      const p = mix(mix(fin[0], fin[1], h), mix(fin[3], fin[2], h), t);
      const root = Math.max(0, 1 - h / .28);
      p[2] -= (allMoving ? .07 : base === 0 ? .52 : .27) * root * root * (1 - t);
      p[0] += face * depth * (1 - .72 * h) * Math.sqrt(t) * (1 - t) * 2.6;
      return p;
    };
    const points = [], faces = [];
    const chords = [0, .045, .18, .39, .68, 1];
    const levels = [0, .105, .28, .66, 1];
    const n = chords.length;
    for (const face of [-1, 1]) {
      for (const h of levels) {
        const row = points.length;
        for (const t of chords) {
          const i = points.length;
          points.push(section(h, t, face));
          if (!h || i === row) continue;
          if (face === 1) faces.push([i-n-1, i-1, i], [i-n-1, i, i-n]);
          else faces.push([i-n-1, i, i-1], [i-n-1, i-n, i]);
        }
      }
    }
    const stride = n * levels.length;
    for (const row of [0, stride - n]) {
      for (let i = row; i < row + n - 1; i++) {
        if (i > row) faces.push([i, i+1, i+stride]);
        if (i < row+n-2) faces.push([i+1, i+stride+1, i+stride]);
      }
    }
    mesh(tail, geometry(points, faces), colors.main);
    if (livery === 'bayi') {
      // 沿新版垂尾两侧的弧面贴合色带，不添加旗帜和徽记。
      for (const face of [-1, 1]) {
        const band = (low, high, mat) => paintStrip(tail, 8, mat, t => {
          const a = section(low, .09 + t * .86, face);
          const b = section(high, .035 + t * .93, face);
          a[0] += face * .005;
          b[0] += face * .005;
          return [a, b];
        });
        band(.15, .34, bayiWhite);
        band(.36, .42, bayiRed);
      }
    }
    if (allMoving) return;
    const rudder = movable(parent, lowerHinge, upperHinge, 'yaw', -0.40);
    const hingeInset = p => [p[0], p[1], p[2] + 0.012];
    const trailing = [hingeInset(lowerHinge), hingeInset(upperHinge), outline[2], outline[3]];
    const surface = trailing.reduce((sum, current) => sum.map((value, i) => value + current[i] * 0.25), [0, 0, 0]);
    const rudderSkin = livery === 'russia' ? ruRed : colors.trailing;
    mesh(rudder, geometry([...trailing, [surface[0] + 0.021, surface[1], surface[2]],
      [surface[0] - 0.021, surface[1], surface[2]]], [
      [4, 0, 1], [4, 1, 2], [4, 2, 3], [4, 3, 0],
      [5, 1, 0], [5, 2, 1], [5, 3, 2], [5, 0, 3]
    ]), rudderSkin);
  }

  function nozzleCore(parent, x, y, exit, radius, petals) {
    // 展陈喷口以可见的环形层级表达进深，隐藏结构采用通用展陈造型。
    const core = new T.Group();
    core.name = '喷口内衬';
    core.position.set(x, y, exit);
    parent.add(core);
    const r = (fraction, z) => [z, radius * fraction, radius * fraction, -radius * fraction];
    const shell = [
      r(0.88, 0.009), r(0.85, -0.033), r(0.82, -0.092), r(0.76, -0.175),
      r(0.70, -0.273), r(0.63, -0.354), r(0.62, -0.42)
    ].reverse();
    loft(core, shell, thermalMat, 1, 0, petals * 2, false);
    const ring = (diameter, thickness, depth, mat) => {
      const collar = mesh(core, new T.TorusGeometry(radius * diameter, radius * thickness, 7, petals * 3), mat);
      collar.position.z = depth;
    };
    ring(0.91, 0.048, 0.005, silverMat);
    ring(0.842, 0.032, -0.035, thermalMat);
    ring(0.701, 0.027, -0.263, rearFrame);
    ring(0.601, 0.030, -0.377, rearFrame);

    const shellPoints = [];
    const shellFaces = nozzleFeather.map(() => []);
    const polar = (angle, amount, depth) => [
      Math.cos(angle) * amount * radius, Math.sin(angle) * amount * radius, depth
    ];
    const count = petals * 2;
    const interval = Math.PI * 2 / count;
    for (let i = 0; i < count; i++) {
      const angle = i * interval;
      const start = shellPoints.length;
      shellPoints.push(polar(angle - interval * 0.43, 0.867, -0.021),
        polar(angle + interval * 0.43, 0.867, -0.021),
        polar(angle, 0.84, -0.08),
        polar(angle + interval * 0.40, 0.732, -0.209),
        polar(angle, 0.711, -0.244),
        polar(angle - interval * 0.40, 0.732, -0.209));
      shellFaces[i % shellFaces.length].push([start, start + 1, start + 2], [start + 1, start + 3, start + 2],
        [start + 2, start + 3, start + 4], [start + 2, start + 4, start + 5], [start, start + 2, start + 5]);
    }
    const lining = geometry(shellPoints, shellFaces.flat());
    let index = 0;
    for (let i = 0; i < shellFaces.length; i++) {
      const amount = shellFaces[i].length * 3;
      lining.addGroup(index, amount, i);
      index += amount;
    }
    mesh(core, lining, nozzleFeather);

    const depth = mesh(core, new T.CircleGeometry(radius * 0.64, petals * 3), voidMat);
    depth.position.z = -0.451;
    // 深处只保留暗色环形结构，避免把示意喷口画成外露风扇。
    ring(0.50, 0.037, -0.427, nozzleDepth);
    ring(0.32, 0.023, -0.430, nozzleDepth);
  }

  function nozzlePetals(parent, x, y, z, radius, petals, warmAlloy) {
    // 外露调节片保留暗缝和立体折脊，颜色放入同一张网格。
    const points = [];
    const faces = [];
    const uv = [];
    const colors = [];
    const interval = Math.PI * 2 / petals;
    const tints = (warmAlloy ? [0x5b5655, 0x625755, 0x71615b, 0x635650, 0x908274, 0x887b70, 0xa09488]
      : [0x515659, 0x5c625f, 0x707271, 0x676e72, 0x8d8a7b, 0x6b7479, 0xa2a5a2]).map(value => new T.Color(value));
    for (let i = 0; i < petals; i++) {
      const angle = i * interval;
      const j = points.length;
      const edge = (span, width, height, depth) => {
        const a = angle + span * interval;
        points.push([x + Math.cos(a) * radius * width, y + Math.sin(a) * radius * height, z + depth]);
        uv.push((depth + 0.271) / 0.283, (i + 0.5 + span) / petals);
      };
      edge(-0.46, 1.195, 1.08, -0.271);
      edge(0.46, 1.195, 1.08, -0.271);
      edge(0.41, 1.005, 1.005, -0.038);
      edge(-0.41, 1.005, 1.005, -0.038);
      edge(0, 1.027, 1.027, 0.012);
      edge(0, 1.174, 1.12, -0.17);
      edge(0, 1.064, 1.064, -0.043);
      const tone = 0.88 + 0.12 * Math.cos(i * 2.4);
      for (const tint of tints) colors.push(tint.r * tone, tint.g * tone, tint.b * tone);
      faces.push([j, j + 1, j + 5], [j + 1, j + 2, j + 5], [j + 2, j + 6, j + 5],
        [j + 5, j + 6, j + 3], [j, j + 5, j + 3], [j + 3, j + 6, j + 4], [j + 6, j + 2, j + 4]);
    }
    const shape = geometry(points, faces);
    shape.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    shape.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    mesh(parent, shape, nozzlePaint).name = '尾喷外调节片';
  }

  function engine(parent, x, y, z, radius, petals, config) {
    // 外层调节片、收口和内部反光通过不同材质与几何分别表现。
    loft(parent, [
      [z - 0.29, radius * 1.19, y + radius * 1.05, y - radius * 1.06],
      [z - 0.18, radius * 1.09, y + radius, y - radius],
      [z, radius, y + radius, y - radius]
    ], exhaustMat, 1, x, 32, false);
    if (config.flanker || config.trainer) {
      const warm = config.flanker && config.livery === 'russia';
      const forward = new T.Color(warm ? 0x5f646c : 0x62686a);
      const rear = new T.Color(warm ? 0x7f7060 : 0x7d796e);
      const shade = new T.Color();
      const start = z - (config.flanker ? 0.56 : 0.36);
      // 后段裸露金属环只作公开照片中的外观辨识。
      loft(parent, [[start, radius * 1.08, y + radius * 1.058, y - radius * 1.058],
        [start + 0.012, radius * 1.12, y + radius * 1.083, y - radius * 1.083],
        [z - 0.256, radius * 1.20, y + radius * 1.09, y - radius * 1.085]],
      collarPaint, 1, x, 28, false, depth => shade.copy(forward).lerp(rear, T.MathUtils.smoothstep(depth, start, z - 0.256)));
    }
    nozzleCore(parent, x, y, z, radius, petals);
    (parent.userData.exhausts ||= []).push({
      position: new T.Vector3(x, y, z + 0.016), direction: new T.Vector3(0, 0, 1), radius: radius * 0.91
    });
    nozzlePetals(parent, x, y, z, radius, petals, config.chine === 'dragon' || config.livery === 'russia');
  }

  function flatEngine(parent, x, y, z, radius) {
    // 扁平尾喷口只建可见的外沿与暗色内壁，尾焰沿用现有飞行效果。
    const section = (width, height, depth) => [
      [x - width * radius, y - height * radius, z + depth], [x + width * radius, y - height * radius, z + depth],
      [x + width * radius, y + height * radius, z + depth], [x - width * radius, y + height * radius, z + depth]
    ];
    const rings = [section(.98, .72, -.44), section(1.12, .52, -.18), section(1.06, .34, 0),
      section(.91, .23, -.008), section(.77, .18, -.33)];
    const triangles = [];
    for (let band = 0; band < rings.length - 1; band++) {
      for (let side = 0; side < 4; side++) {
        const a = band * 4 + side, b = band * 4 + (side + 1) % 4;
        triangles.push([a, b, a + 4], [b, b + 4, a + 4]);
      }
    }
    const shell = geometry(rings.flat(), triangles);
    shell.addGroup(0, 48, 0);
    shell.addGroup(48, 24, 1);
    shell.addGroup(72, 24, 2);
    mesh(parent, shell, [exhaustMat, rearFrame, thermalMat]).name = '矩形尾喷口';
    paint(parent, rings.at(-1), voidMat);
    (parent.userData.exhausts ||= []).push({
      position: new T.Vector3(x, y, z + .016), direction: new T.Vector3(0, 0, 1), radius: radius * .66
    });
  }

  function inletShoulder(parent, config, side, skin) {
    const [, y, z] = config.inlet;
    const dragon = config.chine === 'dragon';
    const points = [];
    const triangles = [];
    const rows = 14;
    const columns = 10;
    for (let i = 0; i <= rows; i++) {
      const u = i / rows;
      const station = z - (dragon ? 0.52 : 0.40) + u * (dragon ? 0.91 : 0.86);
      const center = y + (dragon ? 0.10 : 0.14) - 0.064 * u;
      const span = Math.sin(Math.PI * u);
      for (let j = 0; j <= columns; j++) {
        const v = j / columns;
        const height = center + (2 * v - 1) * (0.032 + 0.15 * span);
        let lower = -Math.PI / 2;
        let upper = Math.PI / 2;
        for (let k = 0; k < 10; k++) {
          const angle = (lower + upper) * 0.5;
          if (skinPoint(config.body, station, angle, config.power, config.chine)[1] < height) lower = angle;
          else upper = angle;
        }
        const [outer] = skinPoint(config.body, station, (lower + upper) * 0.5, config.power, config.chine);
        const bulge = (dragon ? 0.083 : 0.039) * span ** 1.35 * Math.sin(Math.PI * v) ** 1.2;
        points.push(point(outer + bulge - 0.013, height, station, side));
        if (i && j) {
          const d = points.length - 1, c = d - 1, b = d - columns - 1, a = b - 1;
          triangles.push(side > 0 ? [a, b, d] : [a, d, b], side > 0 ? [a, d, c] : [a, c, d]);
        }
      }
    }
    // 低可视进气口鼓包沿原机身截面贴合，收边埋入蒙皮。
    mesh(parent, geometry(points, triangles), skin).name = '进气口贴体整流面';
  }

  function intake(parent, config, side, colors) {
    const [x, baseY, z, w, h] = config.inlet;
    const [engineX] = config.jet;
    const stealth = config.stealth;
    const dragon = config.chine === 'dragon';
    const belly = x === 0;
    const count = 32;
    const y = baseY - (config.trainer ? 0.040 : 0);
    const power = belly ? 0.59 : stealth ? 0.53 : config.flanker ? 0.46 : 0.49;
    const aperture = (dx, dy, dz, width, height, tilt, roll) => Array.from({ length: count }, (_, i) => {
      const a = i * Math.PI * 2 / count;
      const cos = Math.cos(a);
      const sin = Math.sin(a);
      const u = Math.sign(cos) * Math.abs(cos) ** power;
      const v = Math.sign(sin) * Math.abs(sin) ** power;
      const taper = belly ? .96 + v * .12 : config.trainer ? 0.91 + v * 0.10 : 1;
      return point(dx + u * width * taper + v * roll, dy + v * height + u * (belly ? 0 : stealth ? 0.053 : 0.023),
        z + dz + u * tilt - v * (belly ? .085 : stealth ? 0.04 : 0.015), side);
    });
    const center = x + (stealth ? dragon ? 0.107 : 0.147 : config.trainer ? 0.078 : 0);
    const tip = dragon ? 0.183 : stealth ? 0.168 : belly ? 0 : config.flanker ? 0.08 : 0.11;
    const width = w * (belly ? 0.5 : dragon ? 0.45 : stealth ? 0.44 : 0.48);
    const height = h * (dragon ? 0.456 : stealth ? 0.43 : config.trainer ? 0.53 : 0.45);
    const roll = stealth ? -0.060 : config.trainer ? 0.045 : 0;
    const ring = aperture(center, y, 0, width, height, tip, roll);
    const bevel = aperture(center, y, 0.020, width * 0.88, height * 0.86, tip * 0.98, roll);
    const innerSweep = belly || config.flanker ? 0 : 0.07;
    const wall = aperture(center - innerSweep * 0.32, y + 0.01, 0.13, width * 0.78, height * 0.74, tip * 0.89, roll);
    const throat = aperture(center - innerSweep, y + 0.037, 0.34, width * 0.72, height * 0.68, tip * 0.50, roll * 0.7);
    const fairing = [
      ring,
      aperture(center + (belly ? 0 : 0.042), y + 0.032, 0.18, width * 1.03, height * 1.09, tip * 0.9, roll),
      aperture(T.MathUtils.lerp(center, engineX, 0.42), y + 0.034, 0.47,
        width * 1.15, height * 1.26, tip * 0.45, roll * 0.4),
      // 腹部短舱末端收进机身，侧视不再留一截悬空的直筒。
      belly ? aperture(0, y + .19, 1.46, width * .92, height * .94, 0, 0)
        : aperture(engineX, y + 0.06, 0.89, width * 1.22, height * 1.08, 0.045, roll * 0.1)
    ];
    const unite = (rings, mat, tints) => {
      const faces = [];
      for (let j = 1; j < rings.length; j++) {
        for (let i = 0; i < count; i++) {
          const a = (j - 1) * count + i;
          const b = (j - 1) * count + (i + 1) % count;
          faces.push(side > 0 ? [a, b, a + count] : [a, a + count, b],
            side > 0 ? [b, b + count, a + count] : [b, a + count, b + count]);
        }
      }
      const shape = geometry(rings.flat(), faces);
      if (tints) {
        const palette = tints.map(color => new T.Color(color));
        const shades = palette.flatMap(tint => Array.from({ length: count }, (_, i) => {
          const light = 0.82 + 0.17 * Math.sin(i * Math.PI * 2 / count);
          return [tint.r * light, tint.g * light, tint.b * light];
        }).flat());
        shape.setAttribute('color', new T.Float32BufferAttribute(shades, 3));
      }
      return mesh(parent, shape, mat);
    };
    unite(fairing, stealth ? colors.main : colors.underside);
    unite([ring, bevel], colors.trailing);
    // 入口倒角沿内壁过渡到深色遮蔽面，保留进气口深度。
    unite([bevel, wall, throat], ductPaint, stealth ? [0x53616a, 0x29343a, 0x111b20]
      : [0x626967, 0x30393d, 0x111b20]).name = '进气口内壁';
    paint(parent, throat, voidMat);
    if (stealth) inletShoulder(parent, config, side, colors.main);
    if (belly) {
      // 歼-10C 腹部进气口上沿的可见鼓包与下唇分开建面。
      loft(parent, [[z - 0.48, 0.034, y + 0.24, y + 0.22], [z - 0.25, width * 0.37, y + 0.26, y + 0.18],
        [z - 0.03, width * 0.57, y + 0.26, y + 0.10], [z + 0.22, width * 0.61, y + 0.28, y + 0.11],
        [z + 0.48, width * 0.36, y + 0.30, y + 0.22]], colors.underside, 0.8, 0, 24).name = '腹部进气口上沿整流';
    }
  }

  function j20Cockpit(parent, rows, power, chine) {
    // 玻璃边缘按机身截面取高，尾端在 A 型的整流隆起上收拢。
    const glazing = [[-3.30, .024, .012, 0], [-3.14, .133, .073, 0], [-2.94, .220, .184, 0],
      [-2.72, .278, .282, 0], [-2.48, .309, .324, 0], [-2.21, .309, .285, 0],
      [-1.98, .276, .169, 0], [-1.77, .205, .063, 0], [-1.59, .131, .015, 0], [-1.47, .032, 0, 0]];
    const steps = 32;
    const slices = 18;
    const stride = slices + 1;
    const points = [];
    const faces = [];
    const tint = [];
    const edge = new T.Color(0x273944);
    const crown = new T.Color(0x675448);
    const shade = new T.Color();
    for (let i = 0; i <= steps; i++) {
      const u = i / steps;
      const z = T.MathUtils.lerp(glazing[0][0], glazing.at(-1)[0], u);
      const [, width, lift] = airframeSection(glazing, z);
      for (let j = 0; j <= slices; j++) {
        const v = 2 * j / slices - 1;
        const x = width * v;
        const dome = (1 - v * v) ** .82;
        const y = sectionTop(rows, x, z, power, chine) + .009 + lift * dome * 1.12;
        points.push([x, y, z]);
        shade.copy(edge).lerp(crown, dome * (0.35 + 0.48 * Math.sin(u * Math.PI)))
          .multiplyScalar(.53 + .65 * dome + .52 * Math.exp(-90 * (Math.abs(v) - .44) ** 2));
        tint.push(shade.r, shade.g, shade.b);
        if (i === steps || j === slices) continue;
        const a = i * stride + j;
        faces.push([a, a + stride, a + 1], [a + 1, a + stride, a + stride + 1]);
      }
    }
    const glass = geometry(points, faces);
    glass.setAttribute('color', new T.Float32BufferAttribute(tint, 3));
    mesh(parent, glass, j20CanopyPaint).name = '歼-20A 一体式座舱盖';
    const left = [], right = [];
    for (let i = 0; i <= steps; i++) {
      for (const [list, index] of [[left, i * stride], [right, i * stride + slices]]) {
        const [x, y, z] = points[index];
        list.push(new T.Vector3(x, y + 0.003, z));
      }
    }
    const seal = new T.CatmullRomCurve3(left.concat(right.reverse()), true);
    mesh(parent, new T.TubeGeometry(seal, 54, 0.009, 5, true), canopyRim).name = '歼-20A 座舱盖密封边';
  }

  function cockpit(parent, d, skin, tandem, stealth) {
    const [start, end, width, base, top, bow] = d;
    const length = end - start;
    loft(parent, [
      [start - 0.17, 0.075, base + 0.007, base - 0.15],
      [start + length * 0.19, width * 0.50, base + 0.061, base - 0.18],
      [start + length * 0.45, width * 0.80, base + 0.085, base - 0.23],
      [start + length * 0.75, width * 0.86, base + 0.10, base - 0.17],
      [start + length * 0.91, width * 0.65, top - 0.205, base - 0.15],
      [end + 0.08, width * 0.36, base + 0.12, base - 0.17],
      [end + 0.55, 0.055, base - 0.006, base - 0.14]
    ], skin, 0.80);
    const glazing = [
      [start, 0.035, base + 0.017, base - 0.023],
      [start + length * 0.145, width * 0.50, top - 0.219, base - 0.028],
      [start + length * 0.245, width * 0.742, top - 0.086, base - 0.035],
      [start + length * 0.35, width * 0.91, top - (tandem ? 0.095 : 0.026), base - 0.035],
      [start + length * 0.48, width * 0.985, top - (tandem ? 0.055 : 0.005), base - 0.038],
      [start + length * 0.56, width, top - (tandem ? 0.032 : 0), base - 0.038],
      [start + length * 0.71, width * 0.92, top - (tandem ? 0 : 0.055), base - 0.04],
      [start + length * 0.87, width * 0.64, top - 0.155, base - 0.045],
      [start + length * 0.94, width * 0.40, top - 0.235, base - 0.049],
      [end, 0.048, base + 0.052, base - 0.05]
    ];
    const windshield = new T.Color(stealth ? 0x284961 : 0x305563);
    const midGlass = new T.Color(stealth ? 0x66584e : 0x506e7c);
    const rimGlass = new T.Color(0x101e28);
    const glassShade = new T.Color();
    loft(parent, glazing, canopy, 0.84, 0, 36, true, z => glassShade.copy(windshield)
      .lerp(midGlass, Math.sin(Math.PI * (z - start) / length) * 0.75), null, rimGlass).name = '座舱盖玻璃';
    for (const side of [-1, 1]) {
      const rim = Array.from({ length: 24 }, (_, i) => {
        const z = start + length * (0.018 + 0.963 * i / 23);
        const section = airframeSection(glazing, z);
        const [, radius, roof, floor] = section;
        const middle = (roof + floor) / 2;
        const vertical = T.MathUtils.clamp((base + 0.012 - middle) / ((roof - floor) / 2), -0.95, 0.95);
        const sin = Math.sign(vertical) * Math.abs(vertical) ** (1 / 0.84);
        const x = radius * (1 - sin * sin) ** 0.42;
        return new T.Vector3((x + 0.003) * side, base + 0.012, z);
      });
      const gasket = new T.CatmullRomCurve3(rim);
      mesh(parent, new T.TubeGeometry(gasket, 24, 0.012, 5, false), canopyRim);
      const trim = rim.slice(3, -2).map(p => new T.Vector3(p.x + side * 0.006, p.y + 0.006, p.z));
      mesh(parent, new T.TubeGeometry(new T.CatmullRomCurve3(trim), 20, 0.0045, 5, false), sealEdge);
    }
    for (const position of tandem ? [0.22, bow] : [bow]) {
      const bowZ = start + length * position;
      const bowSection = airframeSection(glazing, bowZ);
      const bowPoints = Array.from({ length: 17 }, (_, i) => {
        const angle = -0.37 + (Math.PI + 0.74) * i / 16;
        const p = contourPoint(bowSection, angle, 0.84);
        return new T.Vector3(p[0] + Math.cos(angle) * 0.006, p[1] + Math.sin(angle) * 0.005, bowZ);
      });
      const frame = new T.CatmullRomCurve3(bowPoints);
      mesh(parent, new T.TubeGeometry(frame, 25, position > 0.45 ? 0.013 : 0.008, 6, false), canopyRim);
    }
  }

  function sectionTop(rows, x, z, power, chine = null) {
    if (chine) {
      let a = 0;
      let b = Math.PI / 2;
      for (let i = 0; i < 12; i++) {
        const angle = (a + b) / 2;
        if (skinPoint(rows, z, angle, power, chine)[0] > Math.abs(x)) a = angle;
        else b = angle;
      }
      return skinPoint(rows, z, (a + b) / 2, power, chine)[1];
    }
    const [, width, top, bottom] = airframeSection(rows, z);
    const aspect = soften(power, z, rows[0][0]);
    const cosine = Math.min(1, Math.abs(x) / width) ** (1 / aspect);
    const sin = Math.sqrt(1 - cosine * cosine);
    return (top + bottom) / 2 + (top - bottom) / 2 * sin ** aspect;
  }

  function servicePanels(parent, rows, wide, power, stealth, chine) {
    const top = (x, z) => [x, sectionTop(rows, x, z, power, chine) + 0.006, z];
    // 紧固件已经烘焙在蒙皮纹理中，避免近景出现屏幕空间方块。
    const path = (nodes, color, opacity) => {
      const shape = [];
      for (let i = 1; i < nodes.length; i++) {
        const [a, b] = [nodes[i - 1], nodes[i]];
        for (let j = 0; j <= 10; j++) {
          const [x, z] = mix(a, b, j / 10);
          shape.push(top(x, z));
        }
      }
      line(parent, shape, color, opacity);
    };
    for (const side of [-1, 1]) {
      path([[side * 0.18, -2.78], [side * wide * 0.69, -1.67],
        [side * wide * 0.78, -0.78], [side * wide * 0.83, 0.68],
        [side * wide * 0.67, 1.65], [side * wide * 0.64, 2.7]], 0x313d42, 0.38);
      const x = side * wide * 0.3;
      path([[x, 0.29], [x + side * 0.26, 0.52], [x + side * 0.26, 1.09],
        [x, 1.18], [x, 0.29]], 0x354049, 0.45);
      if (stealth) {
        path([[x, 1.3], [x + side * 0.24, 1.58], [x + side * 0.24, 1.93], [x, 2.05],
          [x, 1.3]], 0x9fa8a7, 0.29);
        path([[side * wide * 0.36, -1.03], [side * wide * 0.54, -0.79],
          [side * wide * 0.57, -0.48], [side * wide * 0.34, -0.56]], 0x515b5e, 0.36);
      }
    }
  }

  function navigationLight(parent, side, x, y, z) {
    const color = side === -1 ? 0xb42326 : 0x349b70;
    const nav = mesh(parent, new T.SphereGeometry(0.036, 9, 6),
      new T.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.43, roughness: 0.35 }));
    nav.userData.ownMaterial = true;
    nav.position.set(x * side, y - 0.008, z + 0.036);
    nav.scale.set(0.54, 0.55, 1.6);
  }

  function navigationLights(parent, w) {
    const [,, span, z, , , , , y] = w;
    for (const side of [-1, 1]) navigationLight(parent, side, span * .992, y, z);
  }

  // 各型号的放样与附属结构独立定义，近缘机型共用相同的建模函数。
  const jets = {
    j20a: {
      skin: 0x747d82, bottom: 0x6c7379, trail: 0x667178, nose: 0x84888b,
      power: 0.77, chine: 'dragon', subdued: true,
      // A 型座舱后有整流隆起，后机身逐步并入分开的短舱。
      body: [[-4.72, .008, .026, .017], [-4.37, .157, .121, -.066],
        [-3.97, .297, .208, -.161], [-3.53, .403, .289, -.240],
        [-3.11, 0.487, 0.351, -0.304], [-2.68, 0.569, 0.416, -0.339],
        [-2.26, 0.621, 0.461, -0.351], [-1.87, 0.661, 0.536, -0.384],
        [-1.47, 0.751, 0.626, -0.462], [-1.02, 0.871, 0.662, -0.489],
        [-0.49, 0.952, 0.650, -0.486], [0.14, 0.986, 0.599, -0.463],
        [0.84, 0.982, 0.517, -0.445], [1.52, 0.938, 0.449, -0.428],
        [2.23, 0.894, 0.356, -0.392], [2.93, 0.834, 0.252, -0.339],
        [3.35, 0.771, 0.183, -0.292], [3.66, 0.634, 0.144, -0.244],
        [3.94, 0.408, 0.128, -0.214], [4.13, 0.205, 0.105, -0.161]],
      noseRings: 5,
      wing: [0.722, -0.95, 2.83, 1.15, 1.66, 1.49, 2.59, 2.46, 0.032],
      canard: [0.503, 1.71, -2.22, -1.48, -1.21, -1.17, 0.113],
      tail: [0.557, 1.205, 0.19, 1.31, 2.05, 2.79, 3.17, 3.66],
      strake: [0.73, 1.214, 2.43, 3.28, 3.64, 3.94, -0.287],
      inlet: [0.682, -0.241, -2.08, 0.532, 0.61],
      jet: [0.503, -0.091, 4.31, 0.336], stealth: true, allMovingTail: true
    },
    j50: {
      skin: 0x56616a, bottom: 0x465058, trail: 0x48535c, nose: 0x69777f,
      power: .72, chine: 'falcon', stealth: true, lambda: true,
      // 尺寸为展厅模型相对坐标。以公开侧影和机腹照校对尖机鼻、低座舱及无尾轮廓。
      body: [[-4.35, .009, .055, .051], [-4.02, .124, .118, -.056],
        [-3.55, .265, .220, -.158], [-3.04, .407, .312, -.233],
        [-2.55, .521, .389, -.301], [-2.08, .634, .430, -.354],
        [-1.61, .768, .461, -.414], [-1.08, .939, .467, -.468],
        [-.48, 1.06, .453, -.487], [.24, 1.13, .392, -.500],
        [1.03, 1.11, .316, -.478], [1.82, 1.02, .258, -.420],
        [2.51, .91, .167, -.348], [3.03, .76, .114, -.298],
        [3.46, .54, .075, -.225], [3.81, .23, .018, -.149], [3.99, .084, -.036, -.084]],
      noseRings: 5, canopy: [-2.94, -1.30, .327, .345, .650, .31],
      wing: [.69, -1.17, 3.13, 2.46, 3.24, 1.72, 2.72, 3.83, -.017],
      inlet: [.70, -.194, -1.62, .53, .57],
      jet: [.566, -.083, 4.06, .342]
    },
    j35a: {
      skin: 0x8c969e, bottom: 0x747e86, trail: 0x829198, nose: 0x808a93,
      power: 0.71, chine: 'falcon', subdued: true,
      body: [[-4.13, 0.009, 0.078, 0.071], [-3.81, 0.16, 0.122, -0.041],
        [-3.42, 0.31, 0.216, -0.184], [-2.95, 0.489, 0.318, -0.292],
        [-2.41, 0.588, 0.414, -0.393], [-1.97, 0.635, 0.481, -0.463],
        [-1.52, 0.773, 0.538, -0.504], [-0.92, 0.915, 0.565, -0.508],
        [-0.29, 0.987, 0.528, -0.506], [0.47, 1.025, 0.474, -0.482],
        [1.31, 0.992, 0.393, -0.419], [2.13, 0.901, 0.293, -0.367],
        [2.82, 0.775, 0.202, -0.325], [3.22, 0.627, 0.144, -0.254],
        [3.54, 0.451, 0.095, -0.200], [3.72, 0.260, 0.074, -0.157]],
      noseRings: 5, canopy: [-2.99, -1.36, 0.374, 0.356, 0.793, 0.31],
      wing: [0.741, -1.28, 2.53, 0.37, 0.90, 2.038, 1.46, 1.83, 0.039],
      stabilizer: [0.65, 1.85, 2.013, 2.51, 2.98, 3.61, 0.051],
      tail: [0.585, 1.075, 0.212, 1.402, 1.57, 2.37, 2.79, 3.23],
      inlet: [0.665, -0.185, -1.95, 0.49, 0.557],
      jet: [0.452, -0.055, 3.90, 0.313], stealth: true
    },
    j35: {
      skin: 0x858f98, bottom: 0x6b7581, trail: 0x78858d, nose: 0x78838b,
      power: 0.72, chine: 'falcon', subdued: true,
      body: [[-4.19, 0.014, 0.015, -0.019], [-3.77, 0.183, 0.15, -0.15],
        [-3.26, 0.35, 0.29, -0.28], [-2.84, 0.53, 0.411, -0.365],
        [-2.20, 0.64, 0.536, -0.46], [-1.70, 0.73, 0.58, -0.50],
        [-1.11, 0.94, 0.61, -0.565], [-0.39, 1.10, 0.59, -0.591],
        [0.45, 1.12, 0.53, -0.578], [1.32, 1.078, 0.473, -0.520],
        [2.22, 1.02, 0.368, -0.451], [3.01, 0.90, 0.297, -0.384],
        [3.67, 0.81, 0.215, -0.33]],
      noseRings: 4, canopy: [-2.89, -1.25, 0.381, 0.408, 0.845, 0.34],
      wing: [0.721, -1.53, 2.92, 0.40, 1.08, 2.21, 1.66, 1.92, 0.057],
      stabilizer: [0.68, 2.12, 1.97, 2.64, 3.16, 3.71, 0.062],
      tail: [0.616, 1.18, 0.244, 1.48, 1.45, 2.35, 2.82, 3.33],
      inlet: [0.694, -0.165, -1.98, 0.534, 0.57],
      jet: [0.46, -0.055, 3.93, 0.331], stealth: true, naval: true
    },
    j10c: {
      // 恢复蓝色表演涂装，只绘制红白饰带。
      skin: 0x426680, bottom: 0x28465f, trail: 0x4a687b, nose: 0x203750, power: 0.90,
      // 收薄机背与座舱盖，保持原有机腹、翼根和首尾位置。
      body: [[-3.92, .014, -.082, -.095], [-3.53, .151, .064, -.184],
        [-3.13, .288, .218, -.265], [-2.66, .382, .343, -.335],
        [-2.17, 0.437, 0.434, -0.392], [-1.67, 0.463, 0.485, -0.501],
        [-1.16, 0.540, 0.494, -0.589], [-0.59, 0.609, 0.505, -0.626],
        [0.10, 0.641, 0.475, -0.599], [0.88, 0.621, 0.430, -0.535],
        [1.67, 0.564, 0.388, -0.427], [2.61, 0.432, 0.265, -0.362],
        [3.48, 0.329, 0.213, -0.329]],
      noseRings: 4, canopy: [-2.81, -1.37, .295, .321, .758, .31],
      wing: [.483, -1.10, 2.34, 1.29, 1.86, 1.61, 2.02, 2.12, .008],
      canard: [0.306, 1.417, -2.28, -1.66, -1.34, -1.29, 0.132],
      tail: [0, 0, .252, 1.77, 1.28, 2.55, 3.04, 3.28],
      inlet: [0, -0.512, -2.23, 0.807, 0.479],
      jet: [0, -0.063, 3.76, 0.311], ventralFins: true, livery: 'bayi'
    },
    j16: {
      skin: 0x838f97, bottom: 0x738692, trail: 0x7a8791, nose: 0x9da5a8, power: 0.86, subdued: true,
      canopy: [-3.09, -1.05, 0.322, 0.319, 0.840, 0.52],
      wing: [0.54, -1.34, 2.92, 0.64, 1.28, 1.91, 1.74, 1.85, 0.029],
      stabilizer: [0.62, 1.96, 1.93, 2.66, 3.27, 3.65, -0.013],
      tail: [0.616, 0.72, 0.122, 1.47, 1.53, 2.39, 2.91, 3.56],
      inlet: [0.563, -0.382, -1.31, 0.56, 0.58],
      jet: [0.58, -0.198, 3.86, 0.312], flanker: true, tandem: true
    },
    j15t: {
      skin: 0xa5adb2, bottom: 0x8d9da8, trail: 0x87979d, nose: 0xbcc5c9, power: 0.82,
      canopy: [-3.24, -1.58, 0.315, 0.328, 0.781, 0.35],
      wing: [0.565, -1.39, 3.10, 0.75, 1.48, 2.30, 1.92, 1.86, 0.043],
      canard: [0.44, 1.55, -1.991, -1.10, -0.697, -0.817, 0.122],
      stabilizer: [0.63, 2.18, 1.92, 2.70, 3.28, 3.79, -0.018],
      tail: [0.63, 0.776, 0.125, 1.534, 1.54, 2.41, 2.88, 3.65],
      inlet: [0.57, -0.395, -1.349, 0.56, 0.593],
      jet: [0.58, -0.21, 3.88, 0.319], flanker: true, naval: true
    },
    su35s: {
      skin: 0x385d82, bottom: 0xaebfce, trail: 0x466788, nose: 0x90a4af, power: 0.86,
      canopy: [-3.11, -1.67, 0.333, 0.331, 0.819, 0.34],
      wing: [0.55, -1.43, 2.99, 0.67, 1.38, 2.26, 1.87, 1.78, 0.026],
      stabilizer: [0.64, 2.16, 1.89, 2.72, 3.31, 3.74, -0.011],
      tail: [0.634, 0.76, 0.097, 1.491, 1.53, 2.38, 2.85, 3.57],
      inlet: [0.558, -0.393, -1.34, 0.60, 0.60],
      jet: [0.583, -0.192, 3.86, 0.320], flanker: true, livery: 'russia'
    },
    su30sm: {
      skin: 0x34678b, bottom: 0xb5c3c9, trail: 0x456687, nose: 0xb0b8b9, power: 0.84,
      canopy: [-3.17, -1.04, 0.348, 0.329, 0.87, 0.48],
      wing: [0.58, -1.40, 2.97, 0.68, 1.38, 2.19, 1.89, 1.82, 0.035],
      canard: [0.455, 1.47, -1.962, -1.17, -0.80, -0.84, 0.11],
      stabilizer: [0.63, 2.14, 1.88, 2.71, 3.31, 3.73, -0.013],
      tail: [0.637, 0.765, 0.103, 1.525, 1.53, 2.40, 2.9, 3.59],
      inlet: [0.573, -0.40, -1.31, 0.585, 0.606],
      jet: [0.584, -0.198, 3.87, 0.314], flanker: true, tandem: true, livery: 'russia'
    },
    j16d: {
      skin: 0x8d9599, bottom: 0x788789, trail: 0x818d91, nose: 0x858d8e, power: 0.84, subdued: true,
      canopy: [-3.07, -1.06, 0.323, 0.326, 0.825, 0.52],
      wing: [0.55, -1.34, 2.94, 0.69, 1.31, 1.98, 1.79, 1.82, 0.029],
      stabilizer: [0.61, 1.99, 1.89, 2.67, 3.28, 3.67, -0.012],
      tail: [0.639, 0.74, 0.113, 1.515, 1.53, 2.42, 2.91, 3.62],
      inlet: [0.56, -0.385, -1.33, 0.583, 0.592],
      jet: [0.577, -0.198, 3.88, 0.32], flanker: true, tandem: true, wingPods: true
    },
    jl15: {
      skin: 0xb0babf, bottom: 0x899ca5, trail: 0x97a9b3, nose: 0x75858f, power: 0.87,
      canopy: [-2.89, -0.86, 0.359, 0.362, 0.944, 0.55],
      wing: [0.48, -0.97, 2.65, 0.48, 1.05, 1.52, 1.67, 1.3, 0.02],
      stabilizer: [0.48, 1.58, 1.85, 2.51, 2.91, 3.27, 0.012],
      tail: [0, 0, 0.36, 1.87, 1.29, 2.28, 2.64, 3.19],
      inlet: [0.55, -0.25, -1.51, 0.48, 0.51],
      jet: [0.33, -0.12, 3.54, 0.251], trainer: true, naval: true
    },
    l15e: {
      skin: 0x27343d, bottom: 0x1e2b35, trail: 0x34434a, nose: 0x27343d, power: 0.87,
      canopy: [-2.84, -0.79, 0.356, 0.348, 0.905, 0.53],
      wing: [0.50, -1.16, 2.59, 0.34, 0.93, 1.54, 1.49, 1.42, 0.078],
      stabilizer: [0.46, 1.57, 1.83, 2.48, 2.94, 3.25, 0.019],
      tail: [0, 0, 0.36, 1.71, 1.11, 2.28, 2.70, 3.20],
      inlet: [0.523, -0.231, -1.623, 0.51, 0.552],
      jet: [0.329, -0.112, 3.56, 0.25], trainer: true, livery: 'uae'
    }
  };

  const flankerBody = [[-4.66, .009, -.152, -.157], [-4.42, .103, -.036, -.214],
    [-4.06, .218, .091, -.284], [-3.67, .316, .205, -.332],
    [-3.28, 0.384, 0.295, -0.336], [-2.92, 0.432, 0.358, -0.380],
    [-2.39, 0.472, 0.431, -0.404], [-1.86, 0.534, 0.466, -0.391],
    [-1.36, 0.631, 0.445, -0.342], [-0.84, 0.732, 0.398, -0.31],
    [-0.28, 0.826, 0.363, -0.29], [0.41, 0.853, 0.316, -0.27],
    [1.02, 0.813, 0.262, -0.249], [1.67, 0.713, 0.223, -0.221],
    [2.25, 0.588, 0.172, -0.191], [2.83, 0.453, 0.131, -0.167],
    [3.32, 0.264, 0.111, -0.146], [3.72, 0.133, 0.068, -0.111]];

  function flankerDetails(parent, config, colors, side) {
    // 展机的翼根边条、两侧整流脊和中央尾锥各自保留轮廓。
    const [root, front, , , , , , , y] = config.wing;
    airfoil(parent, [[.392, y + .048, -2.55], [.669, y + .038, -1.89],
      [root + 0.85, y + 0.026, front + 0.56], [root + 0.16, y + 0.041, 0.23],
      [0.45, y + 0.056, -0.47]], 0.067, side, colors, [-0.16, -0.61]);
    loft(parent, [[1.67, 0.013, 0.20, 0.15], [2.16, 0.080, 0.27, 0.103],
      [2.58, 0.101, 0.264, 0.065], [3.00, 0.092, 0.20, 0.060],
      [3.36, 0.056, 0.117, 0.036]], colors.main, 0.60, side * 0.581, 18);
    if (side === 1) {
      loft(parent, [[2.49, 0.177, 0.123, -0.156], [3.13, 0.146, 0.103, -0.139],
        [3.67, 0.117, 0.073, -0.099], [4.05, 0.095, 0.057, -0.080],
        [4.22, 0.019, 0.025, -0.024]], colors.main, 0.85, 0, 27);
      if (!config.wingPods) {
        const dome = mesh(parent, new T.SphereGeometry(0.066, 14, 10), opticalGlass);
        dome.position.set(-0.148, 0.364, config.canopy[0] - 0.052);
        dome.scale.set(1, 0.81, 1.18);
      }
    }
  }

  function shoulderFairing(parent, rows, config, skin, side) {
    // 翼根前缘和短舱上肩以连续截面衔接，使三分之四视角能读出翼身过渡。
    const [root, front, , , , , , rear, base] = config.wing;
    const span = rear - front;
    const points = [];
    const faces = [];
    const ribs = 14;
    const chord = 5;
    for (let i = 0; i <= ribs; i++) {
      const u = i / ribs;
      const z = front + span * (u * 0.89 - 0.08);
      const bodyWidth = airframeSection(rows, z)[1];
      const inner = config.livery === 'uae' ? bodyWidth * 0.82 : Math.min(bodyWidth * 0.81, root * 0.80);
      const fade = i === 0 || i === ribs ? 0 : Math.sin(u * Math.PI);
      const outer = T.MathUtils.lerp(inner, Math.max(bodyWidth, root) + fade * (config.trainer ? .34 : .28), fade ** .64);
      const edge = base + fade * 0.033;
      for (let j = 0; j <= chord; j++) {
        const v = j / chord;
        const x = T.MathUtils.lerp(inner, outer, v);
        const height = sectionTop(rows, x, z, config.power, config.chine);
        const weight = T.MathUtils.smoothstep(v, .14, .96);
        const y = T.MathUtils.lerp(height - .009, edge, weight * T.MathUtils.smoothstep(fade, 0, .48)) + .076 * fade * Math.sin(v * Math.PI);
        points.push(point(x, y, z, side));
        if (i && j) {
          const b = points.length - 1, a = b - 1, c = b - chord - 1, d = c - 1;
          if (i < ribs) faces.push(side > 0 ? [a, b, d] : [a, d, b]);
          if (i > 1) faces.push(side > 0 ? [b, c, d] : [b, d, c]);
        }
      }
    }
    mesh(parent, geometry(points, faces), skin).name = '翼根上肩整流';
  }

  const trainerBody = [[-3.79, 0.013, -0.008, -0.03], [-3.43, 0.132, 0.107, -0.148],
    [-3.07, 0.258, 0.239, -0.234], [-2.62, 0.368, 0.346, -0.29],
    [-2.07, 0.459, 0.429, -0.335], [-1.47, 0.507, 0.496, -0.395],
    [-0.96, 0.641, 0.53, -0.468], [-0.45, 0.817, 0.512, -0.533],
    [0.28, 0.855, 0.446, -0.517], [1.02, 0.797, 0.366, -0.465],
    [1.85, 0.695, 0.282, -0.388], [2.66, 0.609, 0.193, -0.325],
    [3.4, 0.53, 0.105, -0.309]];

  function nacelles(parent, config, bodyMat, side, skin) {
    const [x, y, z, r] = config.jet;
    const z0 = config.inlet[2];
    const stations = config.lambda ? [
      [z0 + .42, r * .88, y + r * .78, y - r * .96],
      [-.32, r * 1.04, y + r * .83, y - r * 1.13],
      [.64, r * 1.12, y + r * .82, y - r * 1.07],
      [1.85, r * 1.12, y + r * .76, y - r * .95],
      [2.96, r * 1.13, y + r * .71, y - r * .78],
      [z - .23, r * 1.10, y + r * .56, y - r * .60]
    ] : config.chine === 'dragon' ? [
      [z0 + 0.43, r * 0.77, y + 0.27, y - 0.26],
      [z0 + 0.67, r * 0.84, y + 0.31, y - 0.33],
      [-0.43, r * 1.17, y + 0.40, y - 0.372],
      [0.62, r * 1.24, y + 0.45, y - 0.367],
      [1.58, r * 1.25, y + 0.46, y - 0.356],
      [2.34, r * 1.21, y + 0.43, y - 0.344],
      [3.06, r * 1.17, y + 0.40, y - 0.329],
      [3.56, r * 1.15, y + 0.374, y - 0.321],
      [z - 0.25, r * 1.08, y + 0.331, y - 0.325]
    ] : config.flanker ? [
      [z0 + 0.48, r * 0.88, y + r * 0.87, y - r * 1.12],
      [z0 + 0.68, r * 0.94, y + r * 1.02, y - r * 1.16],
      [0.11, r * 1.13, y + r * 1.32, y - r * 1.06],
      [0.90, r * 1.18, y + r * 1.42, y - r * 1.05],
      [1.68, r * 1.17, y + r * 1.48, y - r * 1.06],
      [2.58, r * 1.15, y + r * 1.42, y - r * 1.10],
      [3.09, r * 1.13, y + r * 1.29, y - r * 1.08],
      [z - 0.22, r * 1.08, y + r * 1.03, y - r * 1.02]
    ] : [
      [z0 + 0.49, r * 0.90, y + r * 0.98, y - r * 1.02],
      [z0 + 0.66, r * 0.99, y + r * 1.12, y - r * 1.25],
      [0.30, r * 1.09, y + r * 1.17, y - r * 1.12],
      [1.84, r * 1.12, y + r * 1.29, y - r * 1.09],
      [z - 0.69, r * 1.12, y + r * 1.19, y - r * 1.08],
      [z - 0.22, r * 1.03, y + r * 1.03, y - r * 1.02]
    ];
    // 两端由进气道与喷口覆盖。短舱放样不封口，以免挡住喷口内衬。
    const twoTone = config.id === 'blue' || config.id === 'eggplant';
    const shell = loft(parent, stations, twoTone ? skin : bodyMat,
      config.lambda ? .63 : config.chine === 'dragon' ? 0.68 : 0.80, side * x, 32, false);
    if (twoTone) {
      // 机腹的浅蓝色在短舱中线收住，后端逐渐过渡到喷口附近的金属色。
      const { position } = shell.geometry.attributes;
      const values = new Float32Array(position.count * 3);
      const lower = new T.Color(config.bottom), upper = new T.Color(config.skin), metal = new T.Color(0x686a72);
      const tint = new T.Color();
      for (let i = 0; i < position.count; i++) {
        tint.copy(lower).lerp(upper, T.MathUtils.smoothstep(position.getY(i), -.14, .04))
          .lerp(metal, T.MathUtils.smoothstep(position.getZ(i), z - 1.34, z - .94)).toArray(values, i * 3);
      }
      shell.geometry.setAttribute('color', new T.BufferAttribute(values, 3));
    }
  }

  function chineDetails(parent, rows, config, skin) {
    const tip = config.chine === 'dragon' ? -3.36 : -2.98;
    const baseY = airframeSection(rows, tip)[3];
    const housing = [
      [-0.115, baseY + 0.027, tip - 0.18], [0.115, baseY + 0.027, tip - 0.18],
      [-0.109, baseY + 0.005, tip + 0.31], [0.109, baseY + 0.005, tip + 0.31],
      [-0.071, baseY - 0.078, tip - 0.01], [0.071, baseY - 0.078, tip - 0.01],
      [0, baseY - 0.093, tip - 0.17], [0, baseY - 0.081, tip + 0.17]
    ];
    mesh(parent, geometry(housing, [[0, 1, 6], [0, 6, 4], [1, 5, 6], [0, 4, 2],
      [1, 3, 5], [2, 4, 7], [3, 7, 5], [2, 7, 3], [4, 6, 7], [5, 7, 6]]), skin);
    const window = housing.map(([x, y, z]) => [x, y - 0.003, z - 0.003]);
    mesh(parent, geometry(window, [[4, 6, 7], [5, 7, 6], [0, 6, 4], [1, 5, 6]]), opticalGlass);
  }

  function noseLine(parent, rows, base, power, stealth, chine) {
    const points = Array.from({ length: 65 }, (_, i) => {
      const a = 2 * Math.PI * i / 64;
      const z = base + (stealth ? 0.11 : 0.04) * Math.cos(2 * a) + 0.038 * Math.sin(a);
      const p = skinPoint(rows, z, a, power, chine);
      return [p[0] + Math.cos(a) * 0.005, p[1] + Math.sin(a) * 0.006, z];
    });
    line(parent, points, 0x4a565b, 0.42);
  }

  function paintedBack(parent, rows, power, livery) {
    if (livery === 'uae') {
      for (const side of [-1, 1]) {
        paintStrip(parent, 48, aeGold, t => {
          const z = T.MathUtils.lerp(-3.43, 3.40, t);
          const outer = airframeSection(rows, z)[1] * (0.683 + 0.13 * t);
          return Array.from({ length: 7 }, (_, i) => {
            const x = outer * T.MathUtils.lerp(0.56, 1, i / 6);
            return [x * side, sectionTop(rows, x, z, power) + 0.014, z];
          });
        });
      }
    }
    if (livery === 'bayi') {
      for (const side of [-1, 1]) {
        const stripe = (low, high, color) => paintStrip(parent, 54, color, u => {
          const z = T.MathUtils.lerp(-2.88, 3.41, u);
          const center = 0.12 + Math.sin(u * Math.PI) * 0.58;
          return [low, high].map(bias => {
            const angle = center + bias;
            const p = skinPoint(rows, z, side > 0 ? angle : Math.PI - angle, power);
            p[0] += Math.cos(angle) * side * 0.006;
            p[1] += Math.sin(angle) * 0.007;
            return p;
          });
        });
        stripe(-0.11, 0.015, bayiRed);
        stripe(0.017, 0.27, bayiWhite);
      }
    }
    if (livery === 'russia') {
      // 勇士队的红白 V 形涂装自机背向主翼前缘延伸。
      const chevrons = [[-0.13, 0.009, ruWhite], [0.009, 0.26, ruRed], [0.26, 0.32, ruWhite]];
      for (const side of [-1, 1]) {
        const p = (x, delta) => {
          const z = -1.24 + x * 0.19 + delta;
          return [x * side, sectionTop(rows, x, z, power) + 0.012, z];
        };
        for (const [front, back, color] of chevrons) {
          paintStrip(parent, 12, color, t => [p(t * 0.78, front), p(t * 0.78, back)]);
        }
      }
    }
  }

  function navalDetails(parent, config, wings) {
    for (const surface of wings) {
      const fold = [wingCoordinate(surface, 0.74, 0.018), wingCoordinate(surface, 0.72, 0.48),
        wingCoordinate(surface, 0.72, 0.96)];
      line(parent, fold.map(p => topPoint(surface, p)), 0x253640, 0.67);
    }
    const [, y, z] = config.jet;
    const arrestingHook = new T.CatmullRomCurve3([[0, y - 0.24, z - 1.16], [0, y - 0.32, z - 0.35],
      [0, y - 0.285, z - 0.17]].map(p => new T.Vector3(...p)));
    mesh(parent, new T.TubeGeometry(arrestingHook, 18, 0.021, 6, false), exhaustMat).name = '收拢的着舰钩';
  }

  // 只为有同型号资料的机体提供备选。底漆表示试飞状态，不改变飞机结构或性能。
  const yellowPrimer = { id: 'primer', name: '试飞黄底漆', skin: 0xcdb960, bottom: 0xb9aa69, trail: 0xada66c, nose: 0x5c6366 };
  const flankerPaints = [
    { id: 'blue', name: '蓝灰迷彩', skin: 0xc2d0d8, bottom: 0x94b6cf, trail: 0xb6c5ce, nose: 0xd6d9d6,
      swatches: [0x94b6cf, 0xc2c6c6, 0x5d85a2] },
    { id: 'eggplant', name: '茄紫灰', skin: 0x504e5b, bottom: 0x96b7cf, trail: 0x4e4d58, nose: 0xc7cdcf }
  ];
  const jetPaints = {
    j10c: [
      { id: 'default', name: '八一表演', swatches: [jets.j10c.skin, 0xe3e7e7, 0xb72525] },
      { id: 'gray', name: '作战灰', skin: 0x8a9499, bottom: 0x78868d, trail: 0x7d898f, nose: 0x5c666c },
      yellowPrimer
    ],
    su30sm: [{ id: 'default', name: '勇士表演', swatches: [jets.su30sm.skin, 0xe5e9df, 0xbf291e] }, ...flankerPaints],
    su35s: [{ id: 'default', name: '勇士表演', swatches: [jets.su35s.skin, 0xe5e9df, 0xbf291e] }, ...flankerPaints],
    j16: [{ id: 'default', name: '低可视灰' }, yellowPrimer],
    j20a: [{ id: 'default', name: '低可视灰' }, { ...yellowPrimer, skin: 0xdec660, trail: 0x888b83, nose: 0x777f83 }],
    j35: [{ id: 'default', name: '舰载灰' },
      { id: 'primer', name: '试飞绿底漆', skin: 0x92ae75, bottom: 0x75946e, trail: 0x6a796b, nose: 0x626c72 }]
  };
  window.AirshowJetLiveries = Object.fromEntries(Object.entries(jetPaints).map(([id, paints]) => [
    id, paints.map(paint => {
      const base = paint.id === 'default' ? jets[id] : paint;
      const colors = (paint.swatches || [base.skin, base.bottom, base.nose]).map(color => '#' + color.toString(16).padStart(6, '0'));
      return { id: paint.id, name: paint.name, colors };
    })
  ]));

  // 同一俯投坐标贯穿上翼面和机背。保留原有面板、铆钉和机腹色，不叠加网格或着色器。
  function flankerCamouflage(aircraft, config, colors, finish, skin) {
    const tone = (x, z) => {
      const u = x + .15 * Math.sin(z * 5 + x * 2) + .16 * Math.sin(z * 2.6);
      const v = z + .18 * Math.sin(x * 4.6 - z * 2) + .12 * Math.sin(x * 7.5);
      if (((u + 1.13) / .86) ** 2 + ((v + .34) / .82) ** 2 < 1 ||
          ((u - 1.65) / 1.13) ** 2 + ((v - 1.48) / .76) ** 2 < 1 ||
          ((u + .62) / 1.46) ** 2 + ((v - 3.02) / .61) ** 2 < 1 ||
          ((u - .36) / .67) ** 2 + ((v + 1.6) / .88) ** 2 < 1) return 2;
      if (((u + 2.1) / .95) ** 2 + ((v - 1.26) / .76) ** 2 < 1 ||
          ((u - .42) / .86) ** 2 + ((v - .14) / .85) ** 2 < 1 ||
          ((u - .98) / .95) ** 2 + ((v - 3.2) / .62) ** 2 < 1 ||
          ((u + .42) / .62) ** 2 + ((v + 1.94) / 1.12) ** 2 < 1) return 1;
      return 0;
    };
    const base = new T.Color(config.skin).toArray();
    const ratios = config.swatches.map(rgb => new T.Color(rgb).toArray().map((c, i) => c / base[i]));
    if (!finish.blueMap) {
      const { width, height, data } = finish.color.image;
      const pixels = data.slice();
      const filters = ratios.map(rgb => new T.Color(...rgb).convertLinearToSRGB().toArray());
      for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
        const filter = filters[tone((x / width - .5) * 7.2, (y / height - .5) * 9.6)];
        const i = (y * width + x) * 4;
        for (let c = 0; c < 3; c++) pixels[i + c] = Math.round(pixels[i + c] * filter[c]);
      }
      finish.blueMap = makeTexture(pixels, width, height, true);
    }
    colors.main.map = colors.trailing.map = finish.blueMap;
    for (const part of aircraft.children) {
      if (part.material !== skin) continue;
      const { position, color } = part.geometry.attributes;
      for (let i = 0; i < position.count; i++) {
        const z = position.getZ(i);
        const blend = T.MathUtils.smoothstep(z, -3.48, -3.24) * T.MathUtils.smoothstep(position.getY(i), -.18, .08);
        if (!blend) continue;
        const filter = ratios[tone(position.getX(i), z)];
        for (let c = 0; c < 3; c++) color.array[i * 3 + c] *= T.MathUtils.lerp(1, filter[c], blend);
      }
    }
  }

  window.makeJet = (id, schemeId) => {
    if (!Object.hasOwn(jets, id)) return null;
    const paint = schemeId && schemeId !== 'default' && jetPaints[id]?.find(option => option.id === schemeId);
    const config = paint ? { ...jets[id], ...paint, livery: null } : jets[id];
    const aircraft = new T.Group();
    aircraft.name = id;
    const dragon = config.chine === 'dragon';
    // 清漆只在支持物理材质的档位启用，弱机仍用标准材质。
    const coat = window.AirshowQuality?.settings.coat ?? 0;
    const wingFinish = textureFinish(id, 'wing');
    const bodyFinish = textureFinish(id, 'fuselage');
    const colors = {
      main: airframeMaterial(config.skin, wingFinish, config.stealth ? 0.85 : 0.81, config.stealth ? 0 : coat),
      trailing: airframeMaterial(config.trail, wingFinish, 0.88, config.stealth ? 0 : coat * .6),
      underside: airframeMaterial(config.bottom, wingFinish, 0.87, config.stealth ? 0 : coat * .6)
    };
    const rows = config.body || (config.trainer ? trainerBody : flankerBody);
    const rings = config.noseRings || 4;
    const crossSections = config.stealth ? 46 : 38;
    const livery = config.livery || (config.subdued ? 'subdued' : 'china');
    const skin = airframeMaterial(0xffffff, bodyFinish, config.stealth ? 0.89 : 0.83, config.stealth ? 0 : coat);
    // 同一架飞机的多个网格共用蒙皮材质，退场时统一释放，涂装贴图留给下一架复用。
    aircraft.userData.ownedMaterials = [skin, colors.main, colors.trailing, colors.underside];
    skin.vertexColors = true;
    if (!config.lambda) leaveNozzleBoreOpen(skin, config.jet);
    const noseColor = new T.Color(config.nose);
    const bodyColor = new T.Color(config.skin);
    const noseEnd = rows[rings - 1][0];
    const tint = z => {
      const color = noseColor.clone().lerp(livery === 'russia' ? ruWhite.color : bodyColor,
        T.MathUtils.smoothstep(z, noseEnd - 0.11, noseEnd + 0.22));
      return livery === 'russia' ? color.lerp(bodyColor, T.MathUtils.smoothstep(z, -1.29, -1.08)) : color;
    };
    loft(aircraft, rows, skin, config.power, 0, crossSections, true, tint, config.chine, new T.Color(config.bottom));
    noseLine(aircraft, rows, noseEnd, config.power, Boolean(config.stealth), config.chine);
    servicePanels(aircraft, rows, config.stealth ? 0.83 : 0.62, config.power, config.stealth, config.chine);
    paintedBack(aircraft, rows, config.power, livery);
    if (dragon) j20Cockpit(aircraft, rows, config.power, config.chine);
    else cockpit(aircraft, config.canopy, livery === 'russia' ? ruWhite : colors.main, config.tandem || config.trainer, config.stealth);
    if (config.chine) chineDetails(aircraft, rows, config, colors.underside);
    const surfaces = [];
    for (const side of [-1, 1]) {
      if (config.lambda) lambdaWing(aircraft, config.wing, side, colors);
      else surfaces.push(wing(aircraft, config.wing, side, colors, livery,
        dragon ? 0.062 : config.chine ? 0.072 : 0.084, dragon ? 0.018 : 0.012));
      if (config.stealth || config.trainer) shoulderFairing(aircraft, rows, config, colors.main, side);
      if (config.flanker) flankerDetails(aircraft, config, colors, side);
      if (config.trainer && config.livery === 'uae') {
        airfoil(aircraft, [[0.402, 0.082, -1.71], [0.65, 0.097, -1.30], [1.08, 0.101, -0.56],
          [0.85, 0.082, -0.19], [0.50, 0.087, -0.45]], 0.041, side, colors, [-0.12, -0.32]);
      }
      if (config.canard) stabilizer(aircraft, config.canard, colors, side, 0.35);
      if (config.stabilizer) stabilizer(aircraft, config.stabilizer, colors, side, -0.34);
      if (config.strake) stabilizer(aircraft, config.strake, colors, side, 0, Math.PI * .28);
      if (config.flanker || config.stealth || config.trainer) {
        nacelles(aircraft, config, config.stealth ? colors.main : colors.underside, side, skin);
      }
      if (config.tail && (config.tail[0] || side === 1)) {
        verticalTail(aircraft, config.tail, colors, side, livery, config.allMovingTail);
      }
      const [x, y, z, radius] = config.jet;
      if (x || side === 1) {
        intake(aircraft, config, side, colors);
        if (config.lambda) flatEngine(aircraft, side * x, y, z, radius);
        else engine(aircraft, side * x, y, z, radius, dragon ? 20 : config.trainer ? 14 : 18, config);
      }
      if (config.ventralFins) {
        stabilizer(aircraft, [0.23, 0.75, 1.83, 2.67, 2.98, 3.19, -0.35], colors, side, 0, Math.PI * .34);
      }
      if (config.wingPods) {
        const tipX = config.wing[2] - 0.012;
        loft(aircraft, [[0.41, 0.012, 0.03, -0.05], [0.67, 0.132, 0.116, -0.137],
          [1.72, 0.131, 0.116, -0.137], [2.02, 0.035, 0.017, -0.052]],
        colors.underside, 0.84, side * tipX, 12);
      }
    }
    // 在模型缩放前记录中央尾锥末端，放伞时使用同一局部坐标。
    if (id === 'j16') aircraft.userData.chuteAnchor = new T.Vector3(0, 0, 4.22);
    if (paint?.id === 'blue') flankerCamouflage(aircraft, config, colors, wingFinish, skin);
    if (!config.lambda) navigationLights(aircraft, config.wing);
    aircraft.userData.wingTips = [-1, 1].map(side =>
      new T.Vector3(side * config.wing[2] * .99, config.wing[8] - .008, config.wing[4]));
    if (config.naval) navalDetails(aircraft, config, surfaces);
    return aircraft;
  };
})();
