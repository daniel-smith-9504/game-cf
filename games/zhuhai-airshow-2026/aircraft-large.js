(function () {
  'use strict';

  const T = window.THREE;
  const radians = Math.PI / 180;
  const tau = 2 * Math.PI;
  const shades = new Map();
  const lineShades = new Map();
  const finishMaps = new Map();
  const pendingDecals = new WeakMap();

  function paint(color, metalness = 0.23, roughness = 0.56) {
    const key = `${color}-${metalness}-${roughness}`;
    if (!shades.has(key)) {
      shades.set(key, new T.MeshStandardMaterial({ color, metalness, roughness, side: T.DoubleSide }));
    }
    return shades.get(key);
  }

  function finish(color, type, metalness = 0.23, roughness = 0.56) {
    const key = `${color}-${metalness}-${roughness}-${type}`;
    if (shades.has(key)) return shades.get(key);
    // 大飞机蒙皮带一层薄清漆，机身在太阳下有连续高光带；低档设备退回标准材质。
    const coat = window.AirshowQuality?.settings.coat ?? 0;
    const material = coat > 0
      ? new T.MeshPhysicalMaterial({ color, metalness, roughness, side: T.DoubleSide,
        clearcoat: coat * .85, clearcoatRoughness: 0.32 })
      : new T.MeshStandardMaterial({ color, metalness, roughness, side: T.DoubleSide });
    material.userData.airframePaint = true;
    if (typeof document !== 'undefined') {
      if (!finishMaps.has(type)) {
        const width = 192, height = 128;
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const context = canvas.getContext('2d');
        const pixels = context.createImageData(width, height);
        const grade = { transport: 9.0, naval: 7.8, rotor: 8.5, bomber: 7.6, composite: 4.8, amphibian: 5.1 }[type];
        let seed = 137;
        for (let y = 0; y < height; y++) {
          for (let x = 0; x < width; x++) {
            seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
            const grain = ((seed >>> 24) / 255 - 0.5) * grade * 0.58;
            const u = x / width * tau, v = y / height * tau;
            const washed = Math.sin(u * 2 + Math.sin(v)) * grade * 0.49 + Math.sin(v * 5 - u * 3) * grade * 0.18;
            const i = (y * width + x) * 4;
            const streak = Math.sin(u * 13 + Math.sin(v * 2) * 1.7) * Math.cos(v * 3) * grade * 0.18;
            const value = 248.5 + washed + streak + grain;
            pixels.data[i] = pixels.data[i + 1] = pixels.data[i + 2] = value;
            pixels.data[i + 3] = 255;
          }
        }
        context.putImageData(pixels, 0, 0);
        // 左侧为机身环向展开，右侧为翼面。留出滤波边距，沿用原贴图尺寸。
        const joint = (x, y, w, h, alpha) => {
          context.fillStyle = 'rgba(45,57,65,' + alpha * .61 + ')';
          context.fillRect(x, y, w, h);
        };
        const rows = type === 'rotor' ? [24, 47, 68, 89, 104] : [16, 29, 43, 60, 76, 91, 103, 113];
        for (const y of rows) joint(0, y, 112, 1, .095);
        for (const x of [8, 19, 37, 48, 64, 104]) joint(x, 12, 1, 105, .075);
        for (const x of [11, 40]) {
          for (const y of [32, 79]) {
            joint(x, y, 5, 9, .05);
            joint(x, y, 5, 1, .16);
            joint(x, y + 8, 5, 1, .13);
          }
        }
        joint(116, 0, 8, 128, .055);
        for (const x of [124, 136, 164, 176]) joint(x, 0, 1, 128, .14);
        for (const y of [8, 24, 42, 65, 87, 109]) {
          joint(116, y, 72, 1, .12);
          joint(136, y + 2, 4, 2, .15);
        }
        const texture = new T.CanvasTexture(canvas);
        texture.colorSpace = T.SRGBColorSpace;
        texture.wrapS = texture.wrapT = T.RepeatWrapping;
        finishMaps.set(type, texture);
      }
      material.map = finishMaps.get(type);
    }
    shades.set(key, material);
    return material;
  }

  const glass = paint(0x13252f, 0.58, 0.18);
  const windscreen = paint(0x263b46, 0.72, 0.21);
  const windowFrame = paint(0x414d53, 0.30, 0.63);
  const glaze = new T.MeshPhysicalMaterial({ color: 0x91b7ca, metalness: 0.45, roughness: 0.19,
    clearcoat: 1, clearcoatRoughness: 0.18, transparent: true, opacity: 0.19, side: T.DoubleSide, depthWrite: false });
  const dark = paint(0x232b31);
  const bare = paint(0x727e83, 0.63, 0.45);
  const intakeMetal = paint(0x54616a, 0.57, 0.42);
  const exhaustMetal = paint(0x5c5049, 0.49, 0.65);
  const blade = paint(0x353d40);
  const yellow = paint(0xe9b047);
  const red = paint(0xb82924);

  function surface(parent, positions, indices, material) {
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    const mesh = new T.Mesh(geometry, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  function oval(parent, x, y, z, rx, ry, rz, material) {
    const object = new T.Mesh(new T.SphereGeometry(1, 24, 12), material);
    object.position.set(x, y, z);
    object.scale.set(rx, ry, rz);
    object.castShadow = true;
    parent.add(object);
    return object;
  }

  function seam(parent, points, color = 0x303b44, opacity = 0.48) {
    const geometry = new T.BufferGeometry().setFromPoints(points.map(p => new T.Vector3(...p)));
    const key = `${color}-${opacity}`;
    if (!lineShades.has(key)) lineShades.set(key, new T.LineBasicMaterial({ color, transparent: true, opacity, depthWrite: false }));
    parent.add(new T.Line(geometry, lineShades.get(key)));
  }

  function contour(angle, roundness = 1, chine = 0) {
    const cosine = Math.cos(angle), sine = Math.sin(angle);
    const fore = Math.sign(cosine) * Math.abs(cosine) ** roundness;
    const height = Math.sign(sine) * Math.abs(sine) ** roundness;
    return [fore * (1 - chine * Math.max(0, -sine) ** 1.3), height];
  }

  // 轴向各站位保留自己的横截面曲率，方形货舱和收窄船底可以共存于同一条外壳。
  function hull(parent, profile, materials) {
    const sides = 56;
    const positions = [];
    const hasFinishBands = Array.isArray(materials);
    const bands = hasFinishBands ? [[], [], []] : [[]];
    const uvs = [];
    const circumference = sides + 1;
    const span = profile.at(-1)[0] - profile[0][0];
    for (const [z, halfWidth, halfHeight, centerY = 0, x = 0, roundness, chine] of profile) {
      for (let i = 0; i <= sides; i++) {
        const angle = i * tau / sides;
        const [width, height] = contour(angle, roundness, chine);
        positions.push(x + width * halfWidth, centerY + height * halfHeight, z);
        uvs.push((2 + 108 * i / sides) / 192, (z - profile[0][0]) / Math.max(0.01, span));
      }
    }
    for (let ring = 1; ring < profile.length; ring++) {
      for (let i = 0; i < sides; i++) {
        const a = (ring - 1) * circumference + i;
        const b = a + 1;
        const height = Math.sin((i + 0.5) * tau / sides);
        const finishBand = hasFinishBands ? (height < -0.46 ? 1 : height < -0.17 ? 2 : 0) : 0;
        bands[finishBand].push(a, b, a + circumference, b, b + circumference, a + circumference);
      }
    }
    const mesh = surface(parent, positions, bands.flat(), materials);
    mesh.geometry.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
    const normals = mesh.geometry.getAttribute('normal');
    for (let ring = 0; ring < profile.length; ring++) {
      const start = ring * circumference, end = start + sides;
      const average = new T.Vector3().fromBufferAttribute(normals, start).add(new T.Vector3().fromBufferAttribute(normals, end)).normalize();
      normals.setXYZ(start, average.x, average.y, average.z);
      normals.setXYZ(end, average.x, average.y, average.z);
    }
    if (hasFinishBands) {
      let cursor = 0;
      for (const [index, band] of bands.entries()) {
        mesh.geometry.addGroup(cursor, band.length, index);
        cursor += band.length;
      }
    }
  }

  function sample(profile, z, angle, offset = 0.016) {
    let index = profile.findIndex(section => section[0] >= z);
    if (index < 0) index = profile.length - 1;
    const front = profile[Math.max(0, index - 1)];
    const rear = profile[index];
    const t = rear === front ? 0 : T.MathUtils.clamp((z - front[0]) / (rear[0] - front[0]), 0, 1);
    const lerp = (i, fallback = 0) => T.MathUtils.lerp(front[i] ?? fallback, rear[i] ?? fallback, t);
    const [width, height] = contour(angle, lerp(5, 1), lerp(6));
    return [lerp(4) + (lerp(1) + offset) * width, lerp(3) + (lerp(2) + offset) * height, z];
  }

  // 玻璃、多段涂装和舱门线贴着剖面绘制，避免浮在机身外侧。
  function decal(parent, profile, corners, material, offset = 0.023, renderOrder = 0) {
    if (!pendingDecals.has(parent)) pendingDecals.set(parent, new Map());
    const entries = pendingDecals.get(parent);
    const key = `${material.id}-${renderOrder}`;
    if (!entries.has(key)) entries.set(key, { material, renderOrder, positions: [], indices: [] });
    const { positions, indices } = entries.get(key);
    const midpoint = (a, b) => [(a[0] + b[0]) * 0.5, (a[1] + b[1]) * 0.5];
    function subdivide(a, b, c, level) {
      if (level === 0) {
        const start = positions.length / 3;
        positions.push(...[a, b, c].flatMap(([z, angle]) => sample(profile, z, angle * radians, offset)));
        indices.push(start, start + 1, start + 2);
        return;
      }
      const ab = midpoint(a, b), bc = midpoint(b, c), ca = midpoint(c, a);
      subdivide(a, ab, ca, level - 1);
      subdivide(ab, b, bc, level - 1);
      subdivide(ca, bc, c, level - 1);
      subdivide(ab, bc, ca, level - 1);
    }
    for (let i = 1; i < corners.length - 1; i++) subdivide(corners[0], corners[i], corners[i + 1], 2);
  }

  function flushDecals(parent) {
    // 同一机身上的窗框、玻璃及涂装按材质合批，保留透明玻璃的原绘制顺序。
    for (const { positions, indices, material, renderOrder } of pendingDecals.get(parent)?.values() || []) {
      const detail = surface(parent, positions, indices, material);
      detail.castShadow = false;
      detail.renderOrder = renderOrder;
    }
    pendingDecals.delete(parent);
  }

  function cockpit(parent, profile, z, height = 1, helicopter = false, width = 1) {
    for (const side of [1, -1]) {
      const a = angle => side === 1 ? angle : 180 - angle;
      const windowAt = (corners, material) => {
        const frame = corners.map(([dz, angle]) => [z + dz * width, a(angle * height)]);
        const mean = frame.reduce(([x, y], [z, angle]) => [x + z / frame.length, y + angle / frame.length], [0, 0]);
        const inner = frame.map(([z, angle]) => [T.MathUtils.lerp(mean[0], z, 0.88), T.MathUtils.lerp(mean[1], angle, 0.86)]);
        decal(parent, profile, frame, windowFrame, 0.017);
        decal(parent, profile, inner, material, 0.028);
        decal(parent, profile, inner, glaze, 0.037, 7);
      };
      windowAt([[0, 87], [0.01, 63], [0.36, 58], [0.43, 87]], windscreen);
      windowAt([[0.03, 59], [0.10, 37], [0.47, 31], [0.41, 55]], windscreen);
      windowAt([[0.13, 33], [0.24, helicopter ? 8 : 17], [0.58, helicopter ? 6 : 15], [0.52, 28]], glass);
    }
  }

  function cabin(parent, profile, z, length, angle, halfWidth, height, material = glass) {
    for (const mirror of [1, -1]) {
      const a = mirror === 1 ? angle : 180 - angle;
      const corners = [
        [z, a - height * 0.65], [z + halfWidth, a - height],
        [z + length - halfWidth, a - height], [z + length, a - height * 0.65],
        [z + length, a + height * 0.65], [z + length - halfWidth, a + height],
        [z + halfWidth, a + height], [z, a + height * 0.65],
      ];
      decal(parent, profile, corners, windowFrame, .017);
      decal(parent, profile, corners.map(([u, v]) => [T.MathUtils.lerp(z + length * .5, u, .85),
        T.MathUtils.lerp(a, v, .83)]), material, .028);
    }
  }

  function panel(parent, profile, z1, z2, a1, a2) {
    for (const side of [1, -1]) {
      const a = angle => (side === 1 ? angle : 180 - angle) * radians;
      const corners = [[z1, a1], [z2, a1], [z2, a2], [z1, a2]];
      const points = corners.flatMap(([z, angle], i) => {
        const [endZ, endAngle] = corners[(i + 1) % corners.length];
        return Array.from({ length: 5 }, (_, j) => sample(profile,
          T.MathUtils.lerp(z, endZ, j / 5), a(T.MathUtils.lerp(angle, endAngle, j / 5)), 0.021));
      });
      seam(parent, [...points, points[0]], 0x354047, 0.58);
    }
  }

  function skinDetails(parent, profile, seams, rails, fasteners = []) {
    const xyz = (z, angle, offset) => sample(profile, z, angle * radians, offset);
    for (const z of seams) {
      for (const side of [1, -1]) {
        const angles = Array.from({ length: 18 }, (_, index) => (side === 1 ? -53 + index * 7 : 180 + 53 - index * 7));
        seam(parent, angles.map(angle => xyz(z, angle, 0.009)), 0x394752, 0.49);
      }
    }
    const longitudinal = profile.filter(([z]) => z > profile[0][0] + 0.65 && z < profile.at(-1)[0] - 0.5);
    for (const angle of rails) {
      for (const mirror of [angle, 180 - angle]) {
        seam(parent, longitudinal.map(([z]) => xyz(z, mirror, 0.012)), 0x475561, 0.42);
      }
    }
    if (fasteners.length) {
      const dots = fasteners.flatMap(([start, end, angle, count]) => {
        const z = index => T.MathUtils.lerp(start, end, index / (count - 1));
        return [angle, 180 - angle].flatMap(a => Array.from({ length: count }, (_, index) => new T.Vector3(...xyz(z(index), a, 0.016))));
      });
      const points = new T.Points(new T.BufferGeometry().setFromPoints(dots), new T.PointsMaterial({
        color: 0x667480, size: 1.35, sizeAttenuation: false, transparent: true, opacity: 0.54, depthWrite: false,
      }));
      points.userData.ownMaterial = true;
      parent.add(points);
    }
  }

  function taperedBand(parent, profile, guides, material) {
    for (let index = 1; index < guides.length; index++) {
      const [start, topA, bottomA] = guides[index - 1];
      const [end, topB, bottomB] = guides[index];
      for (const side of [1, -1]) {
        const a = angle => side === 1 ? angle : 180 - angle;
        const rows = [start, ...profile.filter(section => section[0] > start && section[0] < end).map(section => section[0]), end];
        for (let row = 1; row < rows.length; row++) {
          const z1 = rows[row - 1], z2 = rows[row];
          const angle = (z, x, y) => a(T.MathUtils.lerp(x, y, (z - start) / (end - start)));
          decal(parent, profile, [[z1, angle(z1, topA, topB)], [z2, angle(z2, topA, topB)],
            [z2, angle(z2, bottomA, bottomB)], [z1, angle(z1, bottomA, bottomB)]], material);
        }
      }
    }
  }

  // 各站位提供前后缘、安装高度和全厚度，机翼、平尾和垂尾共享翼型生成器。
  function airfoil(parent, sections, material, side = 1, controls = true) {
    const count = 24;
    const positions = [];
    const indices = [];
    const uvs = [];
    for (const [x, leading, trailing, y, thickness] of sections) {
      for (let i = 0; i < count; i++) {
        const angle = i * tau / count;
        const chord = (1 - Math.cos(angle)) / 2;
        // 复用原有截面采样，翼型厚度向前集中，后半段逐渐收成薄边。
        const radius = (.76 - .41 * chord) * Math.sqrt(Math.min(1, (1 - chord) / .24));
        positions.push(x * side, y + Math.sin(angle) * thickness * radius, T.MathUtils.lerp(leading, trailing, chord));
        uvs.push((116 + 72 * chord) / 192, x / sections.at(-1)[0]);
      }
    }
    for (let ring = 1; ring < sections.length; ring++) {
      for (let i = 0; i < count; i++) {
        const a = (ring - 1) * count + i;
        const b = (ring - 1) * count + (i + 1) % count;
        if (side === 1) indices.push(a, b, a + count, b, b + count, a + count);
        else indices.push(a, a + count, b, b, a + count, b + count);
      }
    }
    const tip = (sections.length - 1) * count;
    for (let i = 1; i < count - 1; i++) {
      if (side === 1) indices.push(tip, tip + i, tip + i + 1);
      else indices.push(tip, tip + i + 1, tip + i);
    }
    surface(parent, positions, indices, material).geometry.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
    if (controls) {
      seam(parent, sections.slice(1).map(([x, leading, trailing, y, thickness]) => [x * side, y + thickness * 0.41 + 0.008, T.MathUtils.lerp(leading, trailing, 0.76)]));
      sections.slice(1, -1).forEach(([x, leading, trailing, y, thickness]) => {
        seam(parent, [[x * side, y + thickness * 0.41 + 0.008, T.MathUtils.lerp(leading, trailing, 0.76)], [x * side, y + 0.009, trailing]]);
      });
    }
  }

  function controlSurface(owner, parent, sections, material, side, input) {
    const hinge = 0.79;
    const startIndex = input === 'roll' && sections.length > 3 ? sections.length - 3 : 0;
    const endIndex = sections.length - 1;
    const hingePoint = ([x, leading, trailing, y]) => new T.Vector3(x * side, y, T.MathUtils.lerp(leading, trailing, hinge));
    const base = hingePoint(sections[startIndex]);
    const axis = hingePoint(sections[endIndex]).sub(base).normalize();
    const basis = new T.Group();
    basis.name = `${input} 舵面轴`;
    basis.position.copy(base);
    basis.quaternion.setFromUnitVectors(new T.Vector3(1, 0, 0), axis);
    parent.add(basis);
    const pivot = new T.Group();
    basis.add(pivot);

    // 翼面先按铰链切开，再把后缘网格换到铰链局部空间，原始翼型在中位闭合。
    const fixed = sections.map(([x, leading, trailing, y, thickness], i) => [x, leading,
      i >= startIndex ? T.MathUtils.lerp(leading, trailing, hinge) - 0.008 : trailing, y, thickness]);
    if (startIndex) {
      const edge = sections[startIndex];
      fixed.splice(startIndex, 0, [edge[0] - 0.012, edge[1], edge[2], edge[3], edge[4]]);
    }
    airfoil(parent, fixed, material, side, false);
    const movable = new T.Group();
    const flap = sections.slice(startIndex).map(([x, leading, trailing, y, thickness]) => [x,
      T.MathUtils.lerp(leading, trailing, hinge) + 0.009, trailing - 0.004, y, thickness * 0.32]);
    airfoil(movable, flap, material, side, false);
    const mesh = movable.children[0];
    const inverse = basis.quaternion.clone().invert();
    const inverseMatrix = new T.Matrix4().makeRotationFromQuaternion(inverse);
    mesh.geometry.translate(-base.x, -base.y, -base.z);
    mesh.geometry.applyMatrix4(inverseMatrix);
    pivot.add(mesh);
    const factor = input === 'roll' ? 0.33 : input === 'pitch' ? side * 0.32 : -0.35;
    owner.userData.controls.push({ object: pivot, axis: 'x', input, factor });
  }

  function wing(parent, sections, material, lights = true, control = null) {
    for (const sign of [1, -1]) {
      if (control) controlSurface(parent, parent, sections, material, sign, control);
      else airfoil(parent, sections, material, sign);
    }
    if (lights) {
      const [x, leading, trailing, y] = sections.at(-1);
      oval(parent, x - 0.05, y + 0.013, leading + (trailing - leading) * 0.28, 0.06, 0.034, 0.08, paint(0x438d63));
      oval(parent, -x + 0.05, y + 0.013, leading + (trailing - leading) * 0.28, 0.06, 0.034, 0.08, red);
      if (control === 'roll') {
        const lerp = T.MathUtils.lerp;
        // 高翼、螺旋桨机和无人机从各自的主翼站位取气流轨迹。
        const tracks = parent.userData.wingFlow = [];
        for (const span of [.28, .45, .63]) {
          const station = lerp(sections[0][0], x, span);
          const index = sections.findIndex(section => section[0] >= station);
          const low = sections[index - 1], high = sections[index];
          const blend = (station - low[0]) / (high[0] - low[0]);
          const [, front, rear, y, depth] = low.map((value, i) => lerp(value, high[i], blend));
          for (const side of [-1, 1]) {
            const track = [.09, .44, .80].map(chord => new T.Vector3(side * station,
              y + 2 * Math.sqrt(chord * (1 - chord)) * depth * (.72 - .36 * chord) + .032, lerp(front, rear, chord)));
            track.push(track.at(-1).clone().add(new T.Vector3(side * .07, .052, (rear - front) * .47)));
            tracks.push(track);
          }
        }
        parent.userData.wingTips = [-1, 1].map(side => new T.Vector3(side * x, y, trailing));
      }
    }
  }

  function tail(parent, sections, material, x = 0, y = 0, tilt = 0, rudder = false) {
    const fin = new T.Group();
    fin.position.set(x, y, 0);
    fin.rotation.z = (90 + tilt) * radians;
    parent.add(fin);
    if (rudder) controlSurface(parent, fin, sections, material, 1, 'yaw');
    else airfoil(fin, sections, material);
    return fin;
  }

  function cylinder(parent, x, y, z, r1, r2, depth, material, axis = 'z') {
    const mesh = new T.Mesh(new T.CylinderGeometry(r1, r2, depth, 32), material);
    mesh.position.set(x, y, z);
    if (axis === 'z') mesh.rotation.x = Math.PI / 2;
    if (axis === 'x') mesh.rotation.z = -Math.PI / 2;
    mesh.castShadow = true;
    parent.add(mesh);
    return mesh;
  }

  function ring(parent, x, y, z, radius, rim, material) {
    const object = new T.Mesh(new T.TorusGeometry(radius, rim, 10, 40), material);
    object.position.set(x, y, z);
    parent.add(object);
  }

  function duct(parent, stations, material) {
    const profile = stations.map(([z, radius]) => new T.Vector2(radius, z));
    const mesh = new T.Mesh(new T.LatheGeometry(profile, 28).rotateX(Math.PI / 2), material);
    parent.add(mesh);
  }

  function jet(parent, x, y, z, size, length, material) {
    const local = new T.Group();
    local.name = '发动机短舱 · 进气与喷口';
    local.position.set(x, y, z);
    parent.add(local);
    const casing = [[0, .89], [.045, .944], [.11, .981], [.24, 1], [.45, .984], [.62, .95], [.78, .857], [.90, .76], [.955, .70]];
    hull(local, casing.map(([u, r]) => [u * length, r * size, r * size]), material);
    // 唇口连到内壁，风扇藏在进气道内，尾端用发暗的金属环过渡到凹陷喷口。
    duct(local, [[.045 * length, .944 * size], [0, .89 * size], [-.053 * size, .855 * size],
      [-.06 * size, .804 * size], [0, .762 * size], [.14 * length, .805 * size], [.28 * length, .836 * size]], intakeMetal);
    duct(local, [[.90 * length, .76 * size], [.975 * length, .699 * size], [length, .674 * size],
      [length, .567 * size], [.96 * length, .548 * size], [.83 * length, .573 * size]], exhaustMetal);
    cylinder(local, 0, 0, length * .29, size * .843, size * .843, .012, dark);
    cylinder(local, 0, 0, length * .835, size * .56, size * .56, .012, dark);
    hull(local, [[length * .088, .012 * size, .012 * size], [length * .12, .11 * size, .11 * size],
      [length * .19, .174 * size, .174 * size], [length * .25, .20 * size, .20 * size]], intakeMetal);
    const blades = [];
    const indices = [];
    for (let i = 0; i < 22; i++) {
      const angle = i * tau / 22;
      const point = (radius, offset, depth) => [Math.cos(angle + offset) * size * radius,
        Math.sin(angle + offset) * size * radius, length * .25 + size * depth];
      const start = i * 4;
      blades.push(...point(.17, -.13, -.068), ...point(.80, .03, -.04), ...point(.829, .14, .023), ...point(.18, .09, .041));
      indices.push(start, start + 1, start + 2, start, start + 2, start + 3);
    }
    surface(local, blades, indices, intakeMetal);
    for (const [axial, radius] of [[.11, .984], [.45, .987], [.78, .86]]) {
      seam(local, Array.from({ length: 33 }, (_, i) => [size * radius * Math.cos(i * tau / 32),
        size * radius * Math.sin(i * tau / 32), length * axial]), 0x43505a, .56);
    }
  }

  // 仅飞行场景打开半透明残影。真实叶片网格与旋转方向仍参与每帧绘制。
  function rotationBlur(owner, mount, radius, count, axis) {
    const geometry = new T.RingGeometry(radius * 0.24, radius * 0.992, 72, 4);
    if (axis === 'y') geometry.rotateX(-Math.PI / 2);
    const material = new T.ShaderMaterial({
      transparent: true, depthWrite: false, side: T.DoubleSide, toneMapped: false,
      uniforms: { bladeCount: { value: count } },
      vertexShader: `varying vec2 spinUV;
        void main() { spinUV = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `varying vec2 spinUV; uniform float bladeCount;
        void main() {
          float r = length(spinUV);
          float sweep = atan(spinUV.y, spinUV.x) * bladeCount;
          float smudge = smoothstep(-0.8, 0.7, cos(sweep + 0.8 * r));
          float edge = smoothstep(0.21, 0.38, r) * (1.0 - smoothstep(0.88, 0.99, r));
          float tip = exp(-pow((r - 0.93) * 26.0, 2.0));
          gl_FragColor = vec4(mix(vec3(0.28, 0.36, 0.41), vec3(0.58, 0.57, 0.49), 0.6 * tip), edge * (0.05 + 0.13 * smudge) + tip * 0.12);
          #include <colorspace_fragment>
        }`,
    });
    const disk = new T.Mesh(geometry, material);
    disk.visible = false;
    disk.name = '旋转残影';
    disk.userData.ownMaterial = true;
    disk.renderOrder = 4;
    mount.add(disk);
    owner.userData.spinnerDisks.push(disk);
  }

  function propeller(parent, x, y, z, size, count, speed, tip = yellow) {
    const rotor = new T.Group();
    rotor.name = '桨毂与后掠桨叶';
    rotor.position.set(x, y, z);
    parent.add(rotor);
    oval(rotor, 0, 0, -.075 * size, size * .181, size * .181, size * .229, intakeMetal);
    const blades = [], tips = [], bladeIndices = [], tipIndices = [];
    for (let i = 0; i < count; i++) {
      const angle = i * tau / count;
      const p = (r, w, d) => [size * (Math.cos(angle) * r - Math.sin(angle) * w),
        size * (Math.sin(angle) * r + Math.cos(angle) * w), size * d];
      blades.push(...p(.13, -.040, -.04), ...p(.48, -.071, -.06), ...p(.89, -.008, -.041), ...p(1, .069, -.008),
        ...p(.87, .108, .004), ...p(.50, .087, .033), ...p(.13, .049, .044));
      bladeIndices.push(...[0, 1, 6, 1, 5, 6, 1, 2, 5, 2, 4, 5, 2, 3, 4].map(index => index + i * 7));
      tips.push(...p(.89, -.008, -.044), ...p(1, .069, -.011), ...p(.87, .108, .001), ...p(.82, .106, .005));
      tipIndices.push(...[0, 1, 2, 0, 2, 3].map(index => index + i * 4));
    }
    surface(rotor, blades, bladeIndices, blade);
    surface(rotor, tips, tipIndices, tip);
    parent.userData.spinners.push({ object: rotor, axis: 'z', speed });
    rotationBlur(parent, rotor, size, count, 'z');
  }

  function turboprop(parent, x, y, z, diameter, length, propRadius, blades, material) {
    const r = diameter * 0.5;
    const shell = [[z, r * .64, r * .68, y, x], [z + .15, r * .94, r, y, x, .83],
      [z + length * .28, r, r * .99, y, x, .82], [z + length * .56, r * .91, r * .92, y, x, .85],
      [z + length * .79, r * .65, r * .67, y + .017, x], [z + length, r * .21, r * .23, y + .06, x]];
    hull(parent, shell, material);
    oval(parent, x, y - r * .59, z + .055, r * .40, r * .20, r * .17, intakeMetal);
    oval(parent, x, y - r * .59, z + .018, r * .32, r * .126, r * .081, dark);
    const outlet = x + Math.sign(x) * r * .89;
    oval(parent, outlet, y - .046, z + length * .55, r * .18, r * .24, r * .48, exhaustMetal);
    oval(parent, outlet, y - .046, z + length * .60, r * .185, r * .181, r * .33, dark);
    panel(parent, shell, z + length * .18, z + length * .46, -24, 22);
    // 桨轴贯通桨毂与短舱前壁，转动时从侧面也看不到空档。
    cylinder(parent, x, y + .02, z - .052, r * .28, r * .32, .19, intakeMetal);
    propeller(parent, x, y + 0.02, z - 0.13, propRadius, blades, (x > 0 ? -1 : 1) * 15);
  }

  function carrierDishStand(parent, y, z, height, material) {
    const lower = 0.63;
    const upper = y - height * 0.40;
    const supportCenter = (lower + upper) * 0.5;
    const supportHeight = (upper - lower) * 0.5;
    oval(parent, 0, supportCenter, z - .34, .123, supportHeight, .18, material).rotation.x = -.22;
    oval(parent, 0, supportCenter, z + .34, .134, supportHeight, .19, material).rotation.x = .21;
    oval(parent, 0, lower + .03, z, .239, .115, .60, material);
  }

  function dish(parent, y, z, radius, height, material, trim, panelMaterial) {
    const dome = new T.Group();
    dome.position.set(0, y, z);
    parent.add(dome);
    const shell = [[0, -1], [.53, -.88], [.86, -.66], [.983, -.25], [1, -.095], [1, .095],
      [.982, .26], [.907, .51], [.87, .62], [.56, .88], [.454, .912], [0, 1]];
    const profile = new T.LatheGeometry(shell.map(([r, h]) => new T.Vector2(radius * r, height * h)), 48);
    // 防护边和三个分区直接写在圆盘的面上，避免叠层被盘面截成断续的色块。
    const faceIndices = profile.index.array;
    const bands = [[], [], []];
    for (let i = 0; i < 48; i++) {
      const azimuth = Math.PI / 2 - (i + .5) * tau / 48;
      const inPanel = panelMaterial && Math.cos(3 * azimuth) > .67;
      for (let j = 0; j < shell.length - 1; j++) {
        const start = (i * (shell.length - 1) + j) * 6;
        const band = j === 4 ? 1 : inPanel && j >= 7 && j <= 9 ? 2 : 0;
        bands[band].push(...faceIndices.subarray(start, start + 6));
      }
    }
    profile.setIndex(bands.flat());
    let offset = 0;
    for (const [index, indices] of bands.entries()) {
      if (indices.length) profile.addGroup(offset, indices.length, index);
      offset += indices.length;
    }
    const domeShell = new T.Mesh(profile, panelMaterial ? [material, trim, panelMaterial] : [material, trim]);
    dome.add(domeShell);
    return dome;
  }

  function kj500Cockpit(parent, profile) {
    const glazing = new T.Group();
    glazing.name = '空警-500A 驾驶舱风挡';
    parent.add(glazing);
    // 前风挡沿抬升的机鼻后倾，侧窗随上部机身逐渐转到侧面。
    const panes = [
      [[-4.17, 89], [-4.12, 63], [-3.83, 57], [-3.77, 89]],
      [[-4.10, 60], [-4.00, 37], [-3.72, 33], [-3.82, 54]],
      [[-3.98, 34], [-3.88, 22], [-3.61, 21], [-3.61, 30]],
    ];
    for (const sign of [1, -1]) {
      for (const [i, pane] of panes.entries()) {
        const frame = pane.map(([z, angle]) => [z, sign > 0 ? angle : 180 - angle]);
        const center = frame.reduce(([x, y], [z, angle]) => [x + z / 4, y + angle / 4], [0, 0]);
        const inside = frame.map(([z, angle]) => [T.MathUtils.lerp(center[0], z, .91), T.MathUtils.lerp(center[1], angle, .90)]);
        decal(glazing, profile, frame, windowFrame, .009);
        decal(glazing, profile, inside, i === 2 ? glass : windscreen, .014);
      }
    }
    flushDecals(glazing);
  }

  function kj500Probe(parent, material) {
    const probe = new T.Group();
    probe.name = '空警-500A 机顶受油探管';
    parent.add(probe);
    // 机背基座向前抬起，细管从风挡上方伸出。
    hull(probe, [[-3.73, .035, .033, .722], [-3.65, .089, .055, .702],
      [-3.47, .129, .075, .671], [-3.18, .133, .065, .670],
      [-2.72, .089, .047, .700], [-2.25, .028, .020, .713], [-2.04, .002, .004, .719]], material);
    hull(probe, [[-4.86, .016, .017, .773], [-4.78, .021, .021, .771],
      [-4.43, .024, .024, .755], [-4.03, .031, .029, .739], [-3.64, .036, .033, .721]], material);
    hull(probe, [[-4.95, .009, .009, .777], [-4.93, .012, .012, .776],
      [-4.86, .016, .017, .773]], dark);
  }

  function transport(parent, tanker) {
    const body = finish(tanker ? 0x687078 : 0x747b7e, 'transport', .17, .67);
    const belly = finish(tanker ? 0x535c64 : 0x5c666c, 'transport', .18, .66);
    const edge = finish(tanker ? 0x777d83 : 0x82898a, 'transport', .22, .59);
    // 根据珠海公开地面照片区分短舱长径、机腹整流与后部外廓。
    const profile = [[-4.49, .009, .011, -.203], [-4.46, .152, .125, -.202],
      [-4.37, .319, .253, -.178, 0, .94], [-4.22, .471, .366, -.137, 0, .89],
      [-4.055, .575, .459, -.085, 0, .83], [-3.82, .672, .644, .03, 0, .73],
      [-3.55, .751, .771, .071, 0, .74], [-3.20, 0.805, 0.827, 0.061, 0, 0.74],
      [-2.68, 0.825, 0.84, 0.056, 0, 0.68], [-1.96, 0.827, 0.84, 0.056, 0, 0.64],
      [0.92, 0.827, 0.84, 0.056, 0, 0.64], [1.42, 0.812, 0.815, 0.09, 0, 0.66],
      [1.86, .743, .703, .205, 0, .66], [2.25, .647, .584, .286, 0, .71],
      [2.61, .546, .488, .353, 0, .76], [2.98, .443, .411, .402, 0, .82],
      [3.33, 0.346, 0.362, 0.424, 0, 0.91], [3.68, 0.244, 0.273, 0.457, 0, 0.93],
      [3.99, 0.154, 0.188, 0.472], [4.22, 0.084, 0.124, 0.465], [4.44, 0.012, 0.026, 0.42]];
    hull(parent, profile, [body, belly, body]);
    cockpit(parent, profile, -4.25, 0.98, false, 1.10);
    wing(parent, [[0.31, -1.76, 1.51, 0.66, 0.33], [0.78, -1.63, 1.40, 0.67, 0.27],
      [1.41, -1.29, 1.25, 0.64, 0.22], [2.17, -0.86, 1.24, 0.58, 0.17],
      [2.96, -0.40, 1.39, 0.51, 0.135], [3.73, 0.10, 1.46, 0.47, 0.095],
      [4.61, 0.62, 1.56, 0.43, 0.045], [4.78, 0.72, 1.53, 0.44, 0.020]], body, true, 'roll');
    for (const side of [1, -1]) {
      for (const [index, [x, y, z]] of [[1.54, 0.065, -1.64], [2.87, 0.00, -0.93]].entries()) {
        // 高翼吊挂和发动机短舱分开成形，使用与衍生型号相符的视觉比例。
        const thickness = index ? 0.106 : 0.145;
        const height = index ? .49 : .53;
        tail(parent, [[0, z + 0.18, z + 1.09, 0, thickness], [0.26, z + 0.39, z + 1.19, 0, thickness * 0.83],
          [height, z + .55, z + 1.23, 0, .036]], edge, side * x, y + .032);
        jet(parent, side * x, y, z, tanker ? 0.214 : 0.322, tanker ? 1.44 : 1.26, body);
      }
      hull(parent, [[-1.74, 0.011, 0.010, -0.43, side * 0.66], [-1.35, 0.090, 0.13, -0.48, side * 0.75],
        [-0.89, 0.178, 0.202, -0.54, side * 0.79], [0.28, 0.225, 0.227, -0.54, side * 0.80],
        [0.91, 0.211, 0.23, -0.53, side * 0.78], [1.44, 0.114, 0.15, -0.46, side * 0.73],
        [1.99, 0.010, 0.010, -0.36, side * 0.69]], [body, belly, body]);
      if (tanker) {
        tail(parent, [[0, 0.46, 1.48, 0, 0.091], [0.32, 0.63, 1.42, 0, 0.036]], body, side * 3.55, 0.20);
        hull(parent, [[0.12, 0.012, 0.014, 0.19, side * 3.55], [0.27, 0.075, 0.080, 0.19, side * 3.55],
          [0.47, 0.103, 0.112, 0.19, side * 3.55], [1.21, 0.103, 0.109, 0.19, side * 3.55],
          [1.52, 0.067, 0.072, 0.19, side * 3.55]], belly);
        ring(parent, side * 3.55, .19, 1.52, .061, .011, exhaustMetal);
        cylinder(parent, side * 3.55, .19, 1.515, .051, .051, .016, dark);
        seam(parent, [[side * 3.654, .19, .63], [side * 3.656, .19, .85], [side * 3.653, .19, 1.18]], 0x333b43, .68);
      }
    }
    tail(parent, [[0, 1.58, 4.17, 0, 0.23], [0.41, 2.01, 4.23, 0, 0.21], [0.68, 2.43, 4.25, 0, 0.18],
      [1.44, 2.99, 4.25, 0, 0.12], [2.05, 3.42, 4.20, 0, 0.036]], body, 0, 0.46, 0, true);
    wing(parent, [[0.03, 3.14, 4.37, 2.47, 0.16], [0.69, 3.35, 4.44, 2.46, 0.11],
      [1.63, 3.72, 4.53, 2.41, 0.048], [1.91, 3.87, 4.49, 2.40, 0.026]], body, false, 'pitch');
    panel(parent, profile, -3.25, -2.79, -7, 43);
    panel(parent, profile, 1.22, 1.63, 0, 23);
    cabin(parent, profile, -3.07, 0.11, 29, 0.025, 3);
    panel(parent, profile, -2.64, -2.29, -41, -18);
    skinDetails(parent, profile, tanker ? [-2.65, -1.68, 0.97, 2.47] : [-2.70, -1.72, 0.98, 1.74], [33, -31], [[-1.42, 0.82, -34, 31]]);
    panel(parent, profile, -1.03, -0.21, -32, -20);
    for (const side of [1, -1]) {
      const positions = [-0.92, -0.83, -0.74, -0.65, -0.56, -0.47];
      for (const z of positions) {
        const [x, y] = sample(profile, z, (side === 1 ? -25 : 205) * radians, 0.018);
        oval(parent, x, y, z, 0.012, 0.043, 0.019, dark);
      }
    }
    if (tanker) {
      hull(parent, [[2.42, .016, .021, -.26], [2.72, .138, .091, -.20, 0, .79],
        [3.14, .177, .121, -.13, 0, .73], [3.57, .143, .091, -.03], [3.89, .064, .059, .10]], belly);
      oval(parent, 0, -.019, 3.89, .063, .051, .015, intakeMetal);
    }
    else {
      // 运货型的上翘尾段保留门框，尾端收口贴合圆滑外廓。
      for (const azimuth of [-46, -95, -136]) {
        seam(parent, [1.63, 2.18, 2.75, 3.26, 3.63].map(z => sample(profile, z, azimuth * radians, 0.026)), 0x303b46, 0.74);
      }
      const ramp = Array.from({ length: 31 }, (_, i) => sample(profile, 1.72, (-141 + i * 3.34) * radians, .016));
      seam(parent, ramp, 0x333b40, .60);
    }
  }

  function radarPlane(parent, carrier) {
    const body = finish(carrier ? 0x939da2 : 0xaab0ad, 'naval', .14, .68);
    const trim = finish(carrier ? 0x656e73 : 0x667274, 'naval', .18, .64);
    const scope = finish(carrier ? 0x687074 : 0x889091, 'naval', .13, .73);
    const profile = carrier ? [[-3.62, 0.008, 0.008, -0.19], [-3.59, 0.19, 0.18, -0.16, 0, 0.83],
      [-3.46, 0.33, 0.29, -0.11, 0, 0.84], [-3.29, 0.46, 0.45, -0.04, 0, 0.86],
      [-3.09, 0.54, 0.54, 0.0, 0, 0.81], [-2.80, 0.599, 0.635, 0.03, 0, 0.80],
      [-2.36, 0.643, 0.698, 0.039, 0, 0.79], [-1.52, 0.65, 0.70, 0.03, 0, 0.76],
      [1.22, 0.65, 0.69, 0.03, 0, 0.77], [1.66, 0.595, 0.626, 0.09, 0, 0.78],
      [2.12, 0.50, 0.50, 0.164, 0, 0.79], [2.64, 0.37, 0.367, 0.218, 0, 0.89],
      [3.01, 0.282, 0.273, 0.237], [3.52, 0.17, 0.18, 0.247], [3.86, 0.094, 0.113, 0.25],
      [4.17, 0.015, 0.051, 0.25]] :
      [[-4.47, .013, .017, -.217], [-4.43, .139, .107, -.195], [-4.35, .245, .169, -.154],
        [-4.22, .354, .251, -.088], [-4.09, .436, .332, -.043], [-3.94, .521, .431, -.013],
        [-3.75, .584, .525, .001], [-3.47, 0.66, 0.63, 0, 0, 0.80], [-2.85, 0.69, 0.69, 0.02, 0, 0.76],
        [-2.12, 0.70, 0.707, 0.02, 0, 0.71], [1.69, 0.69, 0.68, 0.02, 0, 0.71],
        [2.50, 0.58, 0.57, 0.12, 0, 0.80],
        [3.37, 0.35, 0.36, 0.24], [4.01, 0.18, 0.20, 0.3], [4.59, 0.01, 0.02, 0.26]];
    if (carrier) {
      hull(parent, profile, [body, trim, body]);
      cockpit(parent, profile, -3.29, .96, false, 1.16);
    } else {
      const nose = new T.Group();
      nose.name = '空警-500A 鼻锥';
      parent.add(nose);
      hull(nose, profile.slice(0, 4), paint(0x4f595e, .14, .73));
      hull(parent, profile.slice(3), [body, trim, body]);
      kj500Cockpit(parent, profile);
      kj500Probe(parent, body);
    }
    skinDetails(parent, profile, carrier ? [-2.49, -1.63, 0.98, 1.82] : [-3.28, -2.24, -0.83, 1.63, 3.16], [21, -38],
      carrier ? [[-2.37, 0.96, 24, 28]] : [[-2.75, 1.57, 22, 33]]);
    wing(parent, carrier ? [[0.15, -1.30, 1.24, 0.59, 0.25], [0.77, -1.27, 1.17, 0.58, 0.23],
      [1.93, -1.08, 1.13, 0.53, 0.18], [2.37, -0.96, 1.04, 0.505, 0.149],
      [3.48, -0.62, 0.88, 0.465, 0.084], [4.25, -0.37, 0.73, 0.441, 0.049],
      [4.43, -0.27, 0.65, 0.442, 0.022]] :
      [[0.16, -1.05, 1.50, 0.47, 0.27], [0.90, -1.02, 1.49, 0.48, 0.23], [1.65, -1.01, 1.45, 0.49, 0.21],
        [2.89, -0.92, 1.27, 0.45, 0.13], [4.90, -0.65, 0.89, 0.40, 0.025]], body, true, 'roll');
    for (const s of [-1, 1]) {
      if (carrier) {
        turboprop(parent, s * 1.19, 0.43, -1.78, 0.56, 1.93, 0.76, 6, body);
        hull(parent, [[-1.57, 0.02, 0.04, 0.20, s * 1.19], [-1.18, 0.25, 0.30, 0.14, s * 1.19, 0.66],
          [-0.16, 0.24, 0.34, 0.12, s * 1.19, 0.62], [0.67, 0.198, 0.27, 0.18, s * 1.19, 0.78],
          [1.19, 0.02, 0.022, 0.29, s * 1.19]], body);
        const cap = new T.Group();
        cap.position.set(s * 2.37, 0.565, -0.02);
        parent.add(cap);
        seam(parent, [[s * 2.37, 0.526, -0.96], [s * 2.37, 0.602, -0.54], [s * 2.37, 0.578, 0.61],
          [s * 2.37, 0.536, 0.94]], 0x4e5658, 0.74);
        oval(cap, 0, 0.03, 0.12, 0.057, 0.022, 0.154, trim);
        oval(cap, 0, .003, -.29, .073, .019, .106, trim);
      }
      else {
        turboprop(parent, s * 1.46, 0.34, -1.47, 0.53, 1.71, 0.61, 6, body);
        turboprop(parent, s * 2.82, 0.34, -1.34, 0.49, 1.49, 0.56, 6, body);
      }
    }
    if (carrier) {
      carrierDishStand(parent, 1.64, .33, .153, scope);
      const dome = dish(parent, 1.64, 0.33, 1.62, 0.153, scope, trim);
      parent.userData.spinners.push({ object: dome, axis: 'y', speed: 0.72 });
      seam(dome, Array.from({ length: 61 }, (_, i) => [Math.cos(i * tau / 60) * 1.60, 0.023, Math.sin(i * tau / 60) * 1.60]), 0x292f34, 0.56);
      wing(parent, [[0, 2.57, 3.72, 0.48, 0.12], [0.70, 2.65, 3.81, 0.47, 0.085],
        [1.46, 2.74, 3.87, 0.47, 0.045], [1.61, 2.79, 3.82, 0.48, 0.028]], body, false, 'pitch');
      for (const x of [-1.51, -0.61, 0.61, 1.51]) {
        const span = Math.abs(x) > 1 ? 0.81 : 0.68;
        tail(parent, [[0, 2.80, 3.91, 0, 0.12], [span * 0.64, 3.00, 3.89, 0, 0.066],
          [span, 3.17, 3.80, 0, 0.025]], body, x, 0.45, 0, true);
      }
      panel(parent, profile, -2.35, -1.96, -15, 25);
      cabin(parent, profile, -2.30, 0.17, 18, 0.039, 8);
      cabin(parent, profile, -.68, .20, 29, .056, 7);
      panel(parent, profile, .56, 1.08, -27, 16);
    } else {
      // 薄翼型支柱下端埋进机背，上端接入雷达盘下壳，避免圆柱脚和外露底座。
      const stand = new T.Group();
      stand.name = '空警-500A 雷达盘整流支柱';
      stand.position.y = .60;
      stand.rotation.z = Math.PI / 2;
      parent.add(stand);
      airfoil(stand, [[0, -.09, 1.34, 0, .24], [.15, .09, 1.25, 0, .22],
        [.47, .28, 1.17, 0, .18], [1.03, .39, 1.12, 0, .15]], body, 1, false);
      dish(parent, 1.64, .72, 1.51, .23, scope, trim, paint(0x667377, .11, .66));
      tail(parent, [[0, 1.81, 4.40, 0, 0.20], [0.50, 2.67, 4.29, 0, 0.16], [1.97, 3.11, 4.20, 0, 0.08],
        [2.04, 3.43, 4.16, 0, 0.025]], body, 0, 0.46, 0, true);
      wing(parent, [[0, 2.39, 4.01, 0.48, 0.16], [0.97, 2.71, 4.11, 0.49, 0.12],
        [2.05, 3.16, 4.20, 0.57, 0.032]], body, false, 'pitch');
      for (const x of [-1, 1]) oval(parent, x * 0.45, 0.14, 2.57, 0.23, 0.22, 1.04, trim);
      panel(parent, profile, -3.12, -2.69, -11, 31);
      cabin(parent, profile, -3.03, 0.22, 21, 0.044, 7);
      cabin(parent, profile, 1.30, .15, 20, .035, 6);
      panel(parent, profile, 1.11, 1.62, -32, -3);
    }
  }

  function rod(parent, from, to, radius, material) {
    const a = new T.Vector3(...from);
    const direction = new T.Vector3(...to).sub(a);
    const mesh = new T.Mesh(new T.CylinderGeometry(radius, radius, direction.length(), 10), material);
    mesh.position.copy(a).addScaledVector(direction, 0.5);
    mesh.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), direction.normalize());
    parent.add(mesh);
  }

  function mainRotor(parent, height, z, radius, count, pitchTilt = .13) {
    cylinder(parent, 0, height - 0.16, z, 0.081, 0.087, 0.44, bare, 'y');
    const pivot = new T.Group();
    pivot.position.set(0, height, z);
    parent.add(pivot);
    const rotor = new T.Group();
    rotor.name = '主旋翼 · 中心毂与桨根';
    pivot.add(rotor);
    cylinder(rotor, 0, -.082, 0, .173, .18, .071, dark, 'y');
    cylinder(rotor, 0, -.024, 0, .211, .201, .055, intakeMetal, 'y');
    oval(rotor, 0, .024, 0, .25, .079, .25, bare);
    for (let i = 0; i < count; i++) {
      const bladeRoot = new T.Group();
      bladeRoot.rotation.y = i * tau / count + Math.PI / 10;
      rotor.add(bladeRoot);
      airfoil(bladeRoot, [[.12, -.092, .092, 0, .044], [.42, -.115, .11, .006, .047], [.65, -.151, .127, .009, .037],
        [radius * .72, -.149, .107, -.013, .026], [radius - .27, -.139, .095, -.03, .020],
        [radius - .10, -.067, .115, -.037, .017], [radius, .011, .128, -.048, .010]], blade, 1, false);
      surface(bladeRoot, [radius - 0.18, -0.020, -0.075, radius, -0.027, -0.018, radius, -0.027, 0.121, radius - 0.18, -0.020, 0.075], [0, 1, 2, 0, 2, 3], yellow);
      rod(bladeRoot, [0, 0.032, 0.03], [0.43, 0.031, 0.045], 0.039, bare);
      rod(bladeRoot, [.17, -.107, .081], [.46, .023, .104], .018, intakeMetal);
    }
    parent.userData.spinners.push({ object: rotor, axis: 'y', speed: 11 });
    rotationBlur(parent, rotor, radius, count, 'y');
    parent.userData.controls.push({ object: pivot, axis: 'x', input: 'pitch', factor: -pitchTilt },
      { object: pivot, axis: 'z', input: 'roll', factor: -0.15 });
  }

  function tailRotor(parent, x, y, z, radius, count) {
    cylinder(parent, x * 0.5, y, z, 0.07, 0.07, Math.abs(x) + 0.07, bare, 'x');
    const mount = new T.Group();
    mount.position.set(x, y, z);
    mount.rotation.y = Math.PI / 2;
    parent.add(mount);
    mount.userData.spinners = parent.userData.spinners;
    mount.userData.spinnerDisks = parent.userData.spinnerDisks;
    propeller(mount, 0, 0, 0, radius, count, 21, red);
  }

  function helicopter(parent, id) {
    const heavy = id === 'z8c';
    const patrol = id === 'z20f';
    const mainRadius = heavy ? 4.18 : patrol ? 3.83 : 3.72;
    const body = finish(heavy ? 0xa8aeae : patrol ? 0xb2b8b8 : 0x838e91, 'rotor', .13, .73);
    const belly = finish(heavy ? 0x939fa1 : patrol ? 0x8b999e : 0x68787e, 'rotor', .14, .70);
    const profile = heavy ? [[-3.78, 0.01, 0.023, -0.23], [-3.66, .245, .192, -.216], [-3.53, .443, .315, -.19, 0, .78, .34],
      [-3.30, .645, .548, -.095, 0, .68, .32], [-3.00, 0.77, 0.75, 0.01, 0, 0.65, 0.22],
      [-2.53, 0.847, 0.857, 0.01, 0, 0.62, 0.21], [-1.90, 0.872, 0.87, 0.01, 0, 0.63, 0.22],
      [0.62, 0.87, 0.84, 0.01, 0, 0.65, 0.23], [1.12, 0.78, 0.72, 0.035, 0, 0.71],
      [1.60, .61, .555, .128, 0, .77], [2.13, .382, .373, .246, 0, .92],
      [2.47, 0.29, 0.31, 0.28], [3.16, 0.223, 0.23, 0.35], [4.03, 0.164, 0.169, 0.44], [4.47, 0.035, 0.065, 0.49]] :
      [[-3.51, .012, .018, -.245], [-3.44, .257, .184, -.228, 0, .86], [-3.30, .472, .303, -.189, 0, .72],
        [-3.105, .606, .437, -.123, 0, .61], [-2.83, .697, .608, -.023, 0, .59], [-2.44, 0.743, 0.688, -0.028, 0, 0.58],
        [-1.89, 0.785, 0.713, -0.016, 0, 0.57], [-0.28, 0.792, 0.717, -0.019, 0, 0.57], [0.35, 0.784, 0.703, -0.020, 0, 0.59],
        [0.87, 0.739, 0.638, 0.004, 0, 0.64], [1.29, .559, .484, .136, 0, .75], [1.75, .335, .309, .282, 0, .92],
        [2.39, .217, .22, .361], [3.15, 0.178, 0.206, 0.428], [3.71, 0.145, 0.168, 0.504], [4.28, 0.045, 0.065, 0.577]];
    parent.userData.bodyLength = 4.57 - profile[0][0];
    parent.userData.rotorSpan = 2 * mainRadius;
    // 旋翼机没有固定翼的气流采样点，沿机舱曲面取两个全息光效起点。
    parent.userData.pulseOrigins = [152, 28].map(angle =>
      new T.Vector3(...sample(profile, -1.9, angle * radians)));
    hull(parent, profile, [body, belly, body]);
    cockpit(parent, profile, heavy ? -3.47 : -3.37, 0.94, true, heavy ? 1.23 : 1.42);
    for (const z of heavy ? [-2.43, -1.88, -1.33, -0.77, -0.21, 0.34] : patrol ? [-2.07, -1.41, -0.78] : [-2.26, -1.69, -1.09, -0.47]) {
      cabin(parent, profile, z, heavy ? 0.29 : 0.37, 19, 0.063, heavy ? 9 : 15);
    }
    panel(parent, profile, -2.63, -2.03, -43, 46);
    panel(parent, profile, -1.77, heavy ? .37 : -.63, -54, 41);
    panel(parent, profile, heavy ? .59 : -.39, heavy ? 1.20 : .38, -35, 30);
    skinDetails(parent, profile, heavy ? [-2.36, -0.51, 0.83, 1.94, 2.77, 3.67] : [-2.18, -0.35, 0.55, 1.79, 2.38, 3.40], [-36, 36],
      [[-1.82, 0.52, 31, 25], [1.94, 3.67, -15, 19]]);
    const roof = heavy ? [[-2.42, 0.019, 0.017, 0.71], [-2.14, 0.29, 0.22, 0.90, 0, 0.73],
      [-1.70, 0.51, 0.36, 0.99, 0, 0.70], [-0.76, 0.52, 0.39, 1.01, 0, 0.78],
      [0.25, 0.452, 0.31, 0.884, 0, 0.81], [1.32, 0.22, 0.12, 0.75], [1.57, 0.026, 0.031, 0.67]] :
      [[-2.11, 0.018, 0.016, 0.60], [-1.84, 0.38, 0.24, 0.775, 0, 0.74],
        [-1.23, 0.474, 0.35, 0.834, 0, 0.77], [-0.42, 0.487, 0.364, 0.839, 0, 0.71],
        [0.17, 0.403, 0.26, 0.77, 0, 0.76], [0.99, 0.23, 0.15, 0.68], [1.44, 0.025, 0.021, 0.60]];
    hull(parent, roof, body);

    const mainWheelZ = heavy ? .74 : -1.88;
    const mainWheelX = heavy ? .99 : .81;
    const mainWheelY = -.85;
    const mainWheelRadius = .158;
    const centerWheel = heavy ? [-.9, -2.66, .14] : [-.22, 3.73, .13];
    // 机库用实际轮胎下缘调整站姿；这些固定轮没有收放控制器。
    parent.userData.fixedGroundContacts = [
      new T.Vector3(-mainWheelX, mainWheelY - mainWheelRadius, mainWheelZ),
      new T.Vector3(mainWheelX, mainWheelY - mainWheelRadius, mainWheelZ),
      new T.Vector3(0, centerWheel[0] - centerWheel[2], centerWheel[1])
    ];
    for (const side of [-1, 1]) {
      const x = side * (heavy ? 0.53 : 0.48);
      const height = heavy ? .91 : .78;
      const width = heavy ? .31 : .26;
      hull(parent, [[-1.68, .012, .015, height + .016, x], [-1.55, width * .66, .146, height + .036, x, .73],
        [-1.29, width * .96, .256, height + .021, x, .76], [-.74, width, .273, height, x, .79],
        [-.15, width * .89, .231, height - .027, x, .85], [.31, width * .55, .126, height - .079, x],
        [.49, .014, .015, height - .132, x]], [body, belly, body]);
      oval(parent, x, height + .034, -1.545, width * .59, .114, .058, intakeMetal);
      oval(parent, x, height + .037, -1.575, width * .45, .085, .038, dark);
      const exhaust = new T.Group();
      exhaust.position.set(x + side * (width - .02), height - .046, .15);
      exhaust.rotation.y = side * .43;
      parent.add(exhaust);
      duct(exhaust, [[-.082, .126], [.094, .124], [.146, .109], [.146, .088], [.054, .085]], exhaustMetal);
      cylinder(exhaust, 0, 0, .054, .085, .085, .008, dark);
      const ventSlots = [];
      const ventIndices = [];
      for (let i = 0; i < 6; i++) {
        const slotX = x + side * (width + .007 - i * .004), slotY = height + .07 - i * .026;
        ventSlots.push(slotX, slotY, -.94, slotX, slotY, -.68, slotX, slotY - .011, -.65, slotX, slotY - .011, -.91);
        ventIndices.push(...[0, 1, 2, 0, 2, 3].map(index => index + i * 4));
      }
      surface(parent, ventSlots, ventIndices, dark).castShadow = false;
      if (heavy) {
        hull(parent, [[-1.67, 0.016, 0.017, -0.43, side * 0.82], [-1.29, 0.29, 0.24, -0.49, side * 0.93],
          [0.95, 0.31, 0.27, -0.47, side * 0.96], [1.52, 0.037, 0.046, -0.37, side * 0.83]], body);
      }
      const sx = side * mainWheelX;
      rod(parent, [side * .58, -.51, mainWheelZ - .28], [sx, mainWheelY, mainWheelZ], .042, bare);
      rod(parent, [side * .70, -.50, mainWheelZ + .15], [sx, mainWheelY + .04, mainWheelZ], .024, intakeMetal);
      cylinder(parent, sx, mainWheelY, mainWheelZ, mainWheelRadius, mainWheelRadius, .11, dark, 'x');
      cylinder(parent, sx * 1.026, mainWheelY, mainWheelZ, .073, .073, .115, bare, 'x');
      if (!heavy) {
        const stepX = side * (patrol ? .895 : .847);
        rod(parent, [stepX, -.59, -1.75], [stepX, -.59, -.74], .023, intakeMetal);
        rod(parent, [side * .70, -.52, -1.65], [stepX, -.59, -1.64], .019, bare);
        rod(parent, [side * .70, -.52, -.83], [stepX, -.59, -.82], .019, bare);
      }
    }

    if (heavy) {
      hull(parent, [[-1.42, .014, .017, 1.12], [-1.29, .148, .139, 1.166, 0, .76],
        [-1.07, .243, .265, 1.146, 0, .73], [-.74, .261, .267, 1.131, 0, .76],
        [-.53, .152, .171, 1.067, 0, .85], [-.37, .022, .022, .985]], body);
      oval(parent, 0, 1.170, -1.302, .131, .106, .053, intakeMetal);
      oval(parent, 0, 1.170, -1.333, .104, .082, .036, dark);
      rod(parent, [0, -0.54, -2.60], [0, -0.86, -2.65], 0.05, bare);
      tail(parent, [[0, 3.02, 4.38, 0, 0.15], [0.46, 3.70, 4.45, 0, 0.13], [1.11, 4.15, 4.57, 0, 0.038]], body, 0, 0.43, 4);
      wing(parent, [[0, 3.10, 3.66, 0.46, 0.083], [0.65, 3.14, 3.64, 0.50, 0.06], [1.23, 3.25, 3.65, 0.55, 0.024]], body, false);
      tailRotor(parent, -0.21, 1.32, 4.33, 0.64, 5);
      mainRotor(parent, 1.63, -0.49, mainRadius, 6);
    } else {
      tail(parent, [[0, 3.47, 4.40, 0, 0.13], [0.34, 3.72, 4.47, 0, 0.10], [0.98, 4.18, 4.57, 0, 0.028]], body, 0, 0.54, -12);
      airfoil(parent, [[0, 3.51, 4.29, 0.36, 0.10], [0.70, 3.56, 4.34, 0.34, 0.075], [1.26, 3.70, 4.32, 0.25, 0.020]], body);
      tailRotor(parent, 0.31, 1.31, 4.29, 0.59, 4);
      rod(parent, [0, 0.21, 3.57], [0, -0.14, 3.69], 0.044, bare);
      mainRotor(parent, 1.39, -0.63, mainRadius, 5);
    }
    const [centerWheelY, centerWheelZ, centerWheelRadius] = centerWheel;
    cylinder(parent, 0, centerWheelY, centerWheelZ, centerWheelRadius, centerWheelRadius, .11, dark, 'x');
    cylinder(parent, 0, centerWheelY, centerWheelZ, .064, .064, .121, bare, 'x');
    if (patrol) {
      hull(parent, [[-3.69, .013, .016, -.405], [-3.54, .213, .132, -.442, 0, .64],
        [-3.25, .462, .215, -.473, 0, .66], [-2.89, .43, .183, -.465, 0, .71], [-2.61, .015, .018, -.410]], belly);
      oval(parent, 0.16, -0.54, -3.36, 0.17, 0.15, 0.151, windowFrame);
      oval(parent, 0.16, -0.55, -3.47, 0.088, 0.087, 0.051, glass);
      for (const side of [-1, 1]) {
        hull(parent, [[-1.79, 0.012, 0.014, -0.42, side * 0.69], [-1.50, 0.108, 0.12, -0.51, side * 0.78],
          [-0.68, 0.19, 0.16, -0.56, side * 0.81, 0.76], [0.15, 0.21, 0.17, -0.55, side * 0.80, 0.81],
          [0.61, 0.04, 0.05, -0.46, side * 0.72]], body);
      }
      panel(parent, profile, -0.66, 0.18, -29, -8);
      oval(parent, 0, -0.69, -0.37, 0.355, 0.13, 0.53, belly);
    }
    if (heavy) oval(parent, 0, -0.43, -3.53, 0.14, 0.18, 0.15, dark);
  }

  function bomber(parent) {
    const body = finish(0xadb1ae, 'bomber', .17, .68);
    const underside = finish(0x8a9295, 'bomber', .19, .65);
    const nose = finish(0x4d5558, 'bomber', .08, .76);
    const profile = [[-4.66, 0.012, 0.012, -0.14], [-4.59, 0.19, 0.17, -0.122], [-4.43, 0.304, 0.271, -0.086],
      [-4.21, 0.412, 0.388, -0.057], [-3.93, 0.473, 0.505, -0.015, 0, 0.86],
      [-3.61, 0.534, 0.573, 0.011, 0, 0.80], [-3.21, 0.575, 0.626, 0.025, 0, 0.79],
      [-2.64, 0.597, 0.65, 0.036, 0, 0.86], [-1.91, 0.599, 0.657, 0.037, 0, 0.90],
      [1.74, 0.59, 0.637, 0.041, 0, 0.90], [2.11, 0.57, 0.605, 0.056], [2.67, 0.522, 0.556, 0.074],
      [3.25, 0.42, 0.453, 0.102], [3.72, 0.325, 0.365, 0.13], [4.12, 0.222, 0.271, 0.16],
      [4.41, 0.108, 0.145, 0.16], [4.61, 0.012, 0.018, 0.157]];
    hull(parent, profile.slice(0, 5), nose);
    hull(parent, profile.slice(4), [body, underside, body]);
    cockpit(parent, profile, -3.95, 0.99, false, 1.06);
    skinDetails(parent, profile, [-3.60, -2.56, -1.41, 0.48, 1.63, 2.45, 3.57], [-30, 32], [[-2.08, 1.61, -42, 39]]);
    wing(parent, [[0.20, -2.30, 1.80, 0.03, 0.38], [1.0, -1.79, 1.73, 0.12, 0.28], [1.76, -1.22, 1.95, 0.17, 0.24],
      [3.4, 0.03, 2.74, 0.25, 0.15], [4.72, 1.04, 2.91, 0.34, 0.09], [5.35, 1.54, 3.08, 0.39, 0.026]], body, true, 'roll');
    for (const sign of [-1, 1]) {
      // 唇口留在机身外侧，整流罩在后方并入翼根，避免机身截断进气环。
      jet(parent, sign * 1.01, -.073, -1.94, .392, 3.17, body);
      hull(parent, [[-1.78, 0.016, 0.017, 0.14, sign * 0.70], [-1.4, 0.291, 0.244, 0.173, sign * 0.82, 0.88],
        [-0.72, 0.30, 0.24, 0.208, sign * 0.84, 0.81], [0.29, 0.29, 0.19, 0.208, sign * 0.85],
        [1.19, 0.02, 0.020, 0.12, sign * 0.82]], body);
      hull(parent, [[-0.53, 0.018, 0.02, -0.12, sign * 1.76], [0.06, 0.16, 0.14, -0.08, sign * 1.82],
        [1.63, 0.18, 0.16, -0.05, sign * 1.84], [2.19, 0.015, 0.018, 0, sign * 1.86]], body);
    }
    tail(parent, [[0, 1.80, 4.03, 0, 0.28], [0.52, 2.35, 4.13, 0, 0.23], [1.42, 3.30, 4.39, 0, 0.14],
      [1.90, 3.66, 4.38, 0, 0.038]], body, 0, 0.56, 0, true);
    wing(parent, [[0, 2.62, 4.11, 0.31, 0.22], [0.70, 2.96, 4.16, 0.32, 0.13],
      [2.32, 3.91, 4.78, 0.51, 0.036]], body, false, 'pitch');
    panel(parent, profile, -3.27, -2.9, -24, 19);
    cabin(parent, profile, -3.22, .13, 21, .03, 6);
    panel(parent, profile, 2.64, 3.02, -23, 16);
    hull(parent, [[-4.53, .014, .016, -.29], [-4.34, .19, .121, -.424, 0, .71],
      [-4.08, .25, .165, -.462, 0, .76], [-3.78, .196, .117, -.48, 0, .80], [-3.47, .013, .020, -.47]], underside);
    for (const angle of [-118, -62]) seam(parent, [-1.28, -.68, .11, 1.12, 1.63].map(z =>
      sample(profile, z, angle * radians, .018)), 0x4a5458, .56);
  }

  function drone(parent) {
    const body = finish(0x405774, 'composite', .12, .58);
    const nose = finish(0x394e65, 'composite', .06, .70);
    const trim = finish(0x343f4c, 'composite', .15, .65);
    const wings = finish(0x748086, 'composite', .17, .63);
    const profile = [[-4.14, 0.012, 0.015, 0.092], [-4.11, 0.197, 0.122, 0.089], [-3.99, 0.367, 0.204, 0.101],
      [-3.81, 0.481, 0.297, 0.117, 0, 0.92, 0.21], [-3.54, 0.582, 0.385, 0.128, 0, 0.89, 0.24],
      [-3.25, 0.615, 0.425, 0.117, 0, 0.84, 0.34], [-2.94, 0.59, 0.446, 0.094, 0, 0.81, 0.33],
      [-2.56, 0.512, 0.438, 0.061, 0, 0.86, 0.23], [-2.05, 0.46, 0.403, 0.031, 0, 0.91, 0.15],
      [-0.63, 0.425, 0.34, 0.021], [0.46, 0.464, 0.345], [1.39, 0.421, 0.320, 0.011],
      [2.41, 0.326, 0.279, 0.035], [3.36, 0.252, 0.20, 0.039], [4.02, 0.152, 0.119, 0.037]];
    hull(parent, profile.slice(0, 7), [nose, trim, trim]);
    hull(parent, profile.slice(6), [body, trim, trim]);
    wing(parent, [[0, -1.46, 0.94, -0.01, 0.27], [0.58, -1.35, 0.88, 0, 0.20], [2.95, -0.72, 0.83, 0.08, 0.13],
      [5.18, -0.06, 0.66, 0.16, 0.073], [6.36, 0.30, 0.63, 0.27, 0.019]], wings, true, 'roll');
    for (const side of [-1, 1]) {
      tail(parent, [[0, 1.88, 3.74, 0, 0.16], [0.62, 2.43, 3.86, 0, 0.109],
        [1.42, 3.11, 4.13, 0, 0.061], [1.79, 3.46, 4.11, 0, 0.028]], body, side * 0.17, 0.11, side * -50, true);
      jet(parent, side * 0.24, 0.28, 0.78, 0.163, 3.16, trim);
      hull(parent, [[.52, .012, .015, .20, side * .237], [.80, .132, .101, .211, side * .267, .75],
        [1.25, .159, .103, .225, side * .261], [1.81, .109, .071, .220, side * .240],
        [2.31, .012, .016, .21, side * .225]], body);
    }
    oval(parent, 0, -.282, -2.81, .195, .087, .21, intakeMetal);
    oval(parent, 0, -.381, -2.83, .168, .152, .155, trim);
    oval(parent, -.052, -.405, -2.962, .064, .066, .027, glass);
    oval(parent, .057, -.396, -2.957, .041, .044, .021, windscreen);
    seam(parent, Array.from({ length: 49 }, (_, i) => sample(profile, -2.94, i * tau / 48, .011)), 0x283c4f, .69);
    panel(parent, profile, -2.09, -1.38, 58, 114);
    skinDetails(parent, profile, [-2.14, 0.54, 2.57], [56], [[-1.89, -1.52, 56, 8]]);
  }

  function amphibian(parent, schemeId) {
    const prototype = schemeId === 'prototype', fire = schemeId === 'fire';
    const body = finish(prototype || fire ? 0xf6f6f2 : 0xeeeae1, 'amphibian', .11, .62);
    const keel = finish(prototype ? 0x195b97 : fire ? 0xc22924 : 0x892d31, 'amphibian', .18, .60);
    const trim = paint(prototype ? 0x43b8d9 : fire ? 0xffbf25 : 0x204b72, 0.19, 0.56);
    const stripe = paint(prototype ? 0x195b97 : 0xc22e25, 0.18, 0.54);
    // 取证与后续现役照片都呈现明显折角船底和单断阶，此处用独立截面描述机鼻到断阶。
    const profile = [[-4.59, 0.008, 0.010, 0.09], [-4.57, 0.116, 0.087, 0.052],
      [-4.50, 0.244, 0.18, 0.003, 0, 0.91, 0.20], [-4.37, 0.377, 0.33, -0.056, 0, 0.88, 0.37],
      [-4.20, 0.49, 0.50, -0.077, 0, 0.85, 0.48], [-3.93, 0.577, 0.66, -0.098, 0, 0.80, 0.56],
      [-3.58, 0.642, 0.756, -0.094, 0, 0.78, 0.54], [-3.08, 0.697, 0.827, -0.12, 0, 0.78, 0.52],
      [-2.38, 0.72, 0.86, -0.155, 0, 0.75, 0.49], [-1.35, 0.727, 0.888, -0.17, 0, 0.72, 0.43],
      [0.51, 0.72, 0.911, -0.198, 0, 0.73, 0.47], [0.66, 0.709, 0.904, -0.183, 0, 0.74, 0.46],
      [0.73, 0.696, 0.749, -0.049, 0, 0.76, 0.47], [1.07, 0.663, 0.66, -0.018, 0, 0.79, 0.33],
      [1.72, 0.591, 0.559, 0.044, 0, 0.81, 0.25], [2.39, 0.499, 0.453, 0.087, 0, 0.89, 0.18],
      [3.07, 0.364, 0.33, 0.14, 0, 0.94, 0.11], [3.69, 0.216, 0.222, 0.197],
      [4.14, 0.119, 0.131, 0.218], [4.48, 0.055, 0.082, 0.236], [4.56, 0.010, 0.020, 0.238]];
    hull(parent, profile, [body, keel, body]);
    cockpit(parent, profile, -4.17, 0.98, false, 1.03);
    skinDetails(parent, profile, [-3.39, -2.31, 0.60, 1.67, 2.85], [-32], [[-3.27, -1.34, -43, 25], [0.90, 3.24, -31, 25]]);
    // 防溅边从机鼻过渡到断阶，沿船底剖面收薄。
    for (const side of [-1, 1]) {
      const angle = (side === 1 ? -39 : 219) * radians;
      const stations = [-4.36, -4.20, -3.93, -3.58, -3.08, -2.38, -1.35, -.38, .51, .66];
      const outer = stations.map((z, i) => sample(profile, z, angle, .014 + Math.sin(i * Math.PI / (stations.length - 1)) * .035));
      seam(parent, outer, 0x8a8580, .81);
      const inner = stations.map(z => sample(profile, z, angle - side * .028, .006));
      const indices = stations.slice(1).flatMap((_, index) => {
        const i = index * 2;
        return [i, i + 1, i + 2, i + 1, i + 3, i + 2];
      });
      surface(parent, inner.flatMap((point, index) => [...point, ...outer[index]]), indices, paint(0xa6a19a, .17, .63));
    }
    // 首飞方案使用蓝色波带，灭火机以红黄饰带向垂尾上扬。
    if (prototype) {
      taperedBand(parent, profile, [[-4.38,-8,-20],[-2.6,-15,-34],[-.7,-28,-38],[1.2,-16,-31],[2.6,9,-15],[4.31,16,6]], stripe);
      taperedBand(parent, profile, [[-4.38,-3,-7],[-2.6,-6,-13],[-.7,-21,-26],[1.2,-6,-14],[2.6,15,11],[4.31,19,17]], trim);
    } else {
      taperedBand(parent, profile, [[-4.31, -21, -23], [-3.31, -19, -26], [-1.41, -4, -19], [0.69, 12, -4],
        [2.31, 9, -11], [3.78, 4, -15], [4.37, -5, -18]], stripe);
      taperedBand(parent, profile, [[-4.2, -16, -19], [-3.28, -14, -18], [-1.45, 0, -4], [0.63, 17, 12],
        [2.32, 14, 9], [3.77, 9, 4], [4.37, 1, -5]], trim);
    }
    wing(parent, [[0.07, -1.42, 1.46, 0.51, 0.27], [0.79, -1.35, 1.44, 0.54, 0.243], [1.67, -1.24, 1.35, 0.545, 0.213],
      [2.35, -1.12, 1.19, 0.546, 0.192], [3.37, -0.89, 1.02, 0.58, 0.137], [4.30, -0.70, 0.80, 0.65, 0.070],
      [4.75, -0.60, 0.67, 0.691, 0.026]], body, true, 'roll');
    for (const side of [-1, 1]) {
      turboprop(parent, side * 1.31, 0.46, -1.98, 0.54, 1.81, 0.67, 6, [body, stripe, trim]);
      turboprop(parent, side * 2.53, 0.46, -1.77, 0.51, 1.64, 0.65, 6, [body, stripe, trim]);
      rod(parent, [side * 3.73, 0.66, -0.23], [side * 3.98, -0.14, 0.14], 0.067, body);
      rod(parent, [side * 4.13, 0.67, 0.32], [side * 3.98, -0.13, 0.32], 0.052, body);
      rod(parent, [side * 3.86, 0.66, 0.58], [side * 3.98, -0.10, 0.41], 0.044, body);
      hull(parent, [[-0.74, 0.011, 0.012, -0.09, side * 3.98], [-0.55, 0.079, 0.093, -0.15, side * 3.98],
        [-0.32, 0.154, 0.142, -0.18, side * 3.98, 0.80, 0.30], [0.14, 0.208, 0.153, -0.19, side * 3.98, 0.76, 0.38],
        [.50, .184, .147, -.19, side * 3.98, .78, .32], [.54, .182, .103, -.159, side * 3.98, .79, .23],
        [0.61, 0.16, 0.112, -0.17, side * 3.98], [1.01, 0.076, 0.079, -0.14, side * 3.98],
        [1.29, 0.015, 0.020, -0.08, side * 3.98]], [body, stripe, trim]);
    }
    tail(parent, [[0, 1.79, 4.39, 0, 0.195], [0.44, 2.38, 4.36, 0, 0.165], [0.89, 2.71, 4.23, 0, 0.139],
      [1.59, 3.08, 4.11, 0, 0.089], [1.98, 3.24, 4.08, 0, 0.025]], fire ? stripe : body, 0, 0.23, 0, true);
    wing(parent, [[0, 3.11, 4.31, 2.18, 0.128], [0.65, 3.23, 4.31, 2.19, 0.087],
      [1.73, 3.48, 4.20, 2.19, 0.049], [1.97, 3.58, 4.14, 2.18, 0.021]], body, false, 'pitch');
    for (const z of [-2.86, -2.36, -1.92, -0.85, 0.25]) cabin(parent, profile, z, 0.14, 21, 0.036, 5);
    panel(parent, profile, -2.09, -1.55, -13, 43);
    panel(parent, profile, 0.71, 1.13, -13, 42);
  }

  window.AirshowLargeLiveries = {
    ag600: [
      { id: 'default', name: '原版航展', colors: ['#eeeae1','#c22e25','#204b72'] },
      { id: 'prototype', name: '首飞蓝白', colors: ['#f6f6f2','#195b97','#43b8d9'] },
      { id: 'fire', name: '消防红黄', colors: ['#f6f6f2','#c22924','#ffbf25'] }
    ],
    z9: [
      { id: 'default', name: '警航蓝白', colors: ['#f3f6f6', '#235196'] },
      { id: 'rescue', name: '海上搜救', colors: ['#558ca9', '#edf4f4', '#f57224'] },
      { id: 'marine', name: '海监白', colors: ['#e8edee', '#abbac2'] }
    ]
  };

  function z9(parent, schemeId) {
    const options = window.AirshowLargeLiveries.z9;
    const scheme = options.find(option => option.id === schemeId) || options[0];
    const [body, belly, trim = belly] = scheme.colors.map(color => finish(color, 'rotor', .12, .65));
    const rescue = scheme.id === 'rescue';
    const police = scheme.id === 'default';
    const boomPaint = rescue ? trim : body;

    // 以主旋翼轴为纵向零点，各站位使用米。机鼻到尾鳍 11.44 米，桨盘至尾鳍 13.46 米。
    parent.userData.bodyLength = 11.44;
    parent.userData.rotorSpan = 11.93;
    const profile = [
      [-3.945,.018,.02,-.34],[-3.88,.26,.17,-.33],[-3.65,.53,.35,-.29],
      [-3.39,.69,.48,-.24],[-3.10,.78,.64,-.13],[-2.71,.86,.82,-.005,0,.86],
      [-2.43,.89,.90,.06,0,.78],[-2.06,.93,.93,.065,0,.74],
      [-1.2,.96,.94,.055,0,.71],[.54,.965,.93,.06,0,.72],
      [1.1,.91,.875,.09,0,.74],[1.48,.79,.75,.18,0,.79],
      [1.95,.60,.56,.32,0,.89],[2.38,.42,.39,.47],[2.72,.33,.31,.53]
    ];
    hull(parent, profile, [body, belly, police ? body : belly]);
    const boom = [[2.72,.33,.31,.53],[3.2,.29,.28,.56],[4.54,.218,.227,.67],
      [5.42,.195,.19,.74],[5.81,.164,.168,.77],[5.92,.11,.14,.78]];
    hull(parent, boom, boomPaint);
    // 前风挡、驾驶舱门和带圆角的两扇后舱门。
    cockpit(parent, profile, -3.47, 1.02, true, 1.97);
    cabin(parent, profile, -2.34, .93, 18, .085, 25);
    cabin(parent, profile, -1.21, .91, 18, .082, 21);
    cabin(parent, profile, -.13, .86, 18, .076, 21);
    panel(parent, profile, -2.41, -1.32, -36, 48);
    panel(parent, profile, -1.28, .91, -33, 45);
    for (const side of [-1, 1]) {
      const angle = a => side === 1 ? a : 180 - a;
      const band = (sections, z1, z2, y1, y2, width) => decal(parent, sections,
        [[z1,angle(y1)], [z2,angle(y2)], [z2,angle(y2 + width)], [z1,angle(y1 + width)]], trim, .022);
      if (police) {
        band(profile, -3.65, -3.1, -21, -21, 7);
        band(profile, -3.1, -2.43, -21, -21, 7);
        band(profile, -2.43, .54, -21, -21, 7);
        band(profile, .54, 1.48, -21, -19, 7);
        band(profile, 1.48, 2.72, -19, -13, 7);
        band(boom, 2.72, 5.78, -13, -7, 14);
      }
      // 双发整流罩，进气口和外偏的排气口。
      const x = .413 * side;
      hull(parent, [[-1.29,.035,.041,.94,x],[-1.08,.285,.21,1.017,x],
        [-.71,.372,.303,1.101,x],[-.12,.395,.361,1.13,x],
        [.72,.399,.383,1.14,x],[1.38,.359,.321,1.09,x],
        [1.92,.253,.201,.988,x],[2.38,.04,.055,.846,x]], body);
      oval(parent, x, 1.175, -.928, .245, .145, .129, dark);
      const outlet = new T.Group();
      parent.add(outlet);
      outlet.position.set(.603 * side, 1.18, 1.43);
      outlet.rotation.y = side * .38;
      duct(outlet, [[-.21,.185],[.14,.18],[.31,.158],[.31,.136],[.09,.129]], exhaustMetal);
      cylinder(outlet, 0, 0, .125, .135, .135, .01, dark);

      // 宽距主轮和前双轮的最低点处在同一平面。
      const wheel = 1.015 * side;
      rod(parent, [.72 * side,-.44,1.15], [wheel,-1.12,1.18], .056, bare);
      rod(parent, [.71 * side,-.46,.78], [wheel,-1.11,1.18], .031, intakeMetal);
      cylinder(parent, wheel, -1.12, 1.18, .21, .21, .155, dark, 'x');
      cylinder(parent, wheel, -1.12, 1.18, .11, .11, .163, bare, 'x');
      cylinder(parent, .091 * side, -1.165, -2.43, .165, .165, .101, dark, 'x');
    }
    cylinder(parent, 0, -1.165, -2.43, .078, .078, .297, bare, 'x');
    rod(parent, [0,-.67,-2.37], [0,-1.165,-2.43], .058, bare);
    parent.userData.fixedGroundContacts = [
      new T.Vector3(-1.015, -1.33, 1.18), new T.Vector3(1.015, -1.33, 1.18), new T.Vector3(0, -1.33, -2.43)
    ];

    // 尾桨在贯通的环形进气唇内旋转，尾鳍根部只与涵道外壁相交。
    const ductRing = new T.Group();
    ductRing.position.set(0, .78, 6.4);
    ductRing.rotation.y = Math.PI / 2;
    parent.add(ductRing);
    duct(ductRing, [[-.115,.477],[-.14,.503],[-.129,.57],[-.081,.667],[0,.702],
      [.081,.667],[.129,.57],[.14,.503],[.115,.477]], body);
    duct(ductRing, [[.115,.477],[.088,.462],[-.088,.462],[-.115,.477]], intakeMetal);
    ductRing.userData.spinners = parent.userData.spinners;
    ductRing.userData.spinnerDisks = parent.userData.spinnerDisks;
    propeller(ductRing, 0, 0, 0, .45, 13, 24, bare);
    tail(parent, [[0,5.68,6.99,0,.145],[.46,5.99,7.10,0,.112],
      [1.25,6.66,7.495,0,.053],[1.35,6.78,7.495,0,.034]], body, 0, 1.29);
    tail(parent, [[0,6.07,6.99,0,.113],[.42,6.37,6.99,0,.088],[.82,6.74,7.15,0,.028]],
      boomPaint, 0, .264, 180);
    wing(parent, [[0,4.07,4.81,.65,.11],[1.05,4.14,4.85,.64,.078],[1.66,4.28,4.86,.61,.039]], body, false);
    for (const side of [-1, 1]) {
      tail(parent, [[0,4.15,4.81,0,.063],[.56,4.23,4.91,0,.063],[1.03,4.57,4.98,0,.029]],
        boomPaint, 1.64 * side, .06, -side * 4);
    }
    cylinder(parent, 0, 1.32, 0, .297, .365, .64, body, 'y');
    // 直九的旋翼盘掠过涵道前缘，限制前后倾斜幅度以保留桨尖净空。
    mainRotor(parent, 1.924, 0, 5.965, 4, .043);
  }

  const builders = {
    y20b: group => transport(group, false),
    yy20a: group => transport(group, true),
    kj600: group => radarPlane(group, true),
    kj500a: group => radarPlane(group, false),
    z20j: group => helicopter(group, 'z20j'),
    z8c: group => helicopter(group, 'z8c'),
    z20f: group => helicopter(group, 'z20f'),
    z9,
    h6k: bomber,
    wl10b: drone,
    ag600: amphibian,
  };

  window.makeLargeAircraft = function (id, schemeId) {
    if (!Object.hasOwn(builders, id)) return null;
    const aircraft = new T.Group();
    aircraft.name = id;
    aircraft.userData.spinners = [];
    aircraft.userData.spinnerDisks = [];
    aircraft.userData.controls = [];
    builders[id](aircraft, schemeId);
    flushDecals(aircraft);
    return aircraft;
  };
})();
