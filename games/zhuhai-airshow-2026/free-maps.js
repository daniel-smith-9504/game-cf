(() => {
  'use strict';
  const T = THREE;
  const { smoothstep, lerp } = T.MathUtils;
  const cells = 512, mask = cells - 1, step = 1.5, period = cells * step;
  const tile = 64, size = tile * step;
  const index = (x, z) => (z & mask) * cells + (x & mask);
  const maps = {};

  // 材质重复使用，地形从绝对坐标取样。离开初始航道后，各处的分水岭和河谷独立变化。
  function generate(ice) {
    const shelf = new Uint8Array(cells * cells * 4);
    const seed = new Float32Array(cells * cells);
    let value = ice ? 2340 : 1427;
    for (let i = 0; i < seed.length; i++) {
      value = (Math.imul(value, 1664525) + 1013904223) >>> 0;
      seed[i] = value / 2147483648 - 1;
    }
    function noise(x, z, scale) {
      const k = scale - 1;
      const a = Math.floor(x), b = Math.floor(z);
      const u = smoothstep(x - a, 0, 1), v = smoothstep(z - b, 0, 1);
      const left = a & k, right = (a + 1) & k;
      const top = (b & k) * cells, bottom = ((b + 1) & k) * cells;
      return lerp(lerp(seed[top + left], seed[top + right], u),
        lerp(seed[bottom + left], seed[bottom + right], u), v);
    }
    // 浅滩纹理的其余通道存放风化斑驳、裂隙和砂砾，材质按不同尺度重复使用。
    for (let i = 0; i < cells; i++) for (let j = 0; j < cells; j++) {
      const n = index(i - cells / 2, j - cells / 2);
      const cracks = noise(i / 4, j / 4, 128);
      const grit = seed[index(i, j)];
      shelf[n * 4 + 1] = 128 + 59 * noise(i / 16, j / 16, 32) + 38 * noise(i / 8, j / 8, 64) + 23 * cracks + 7 * grit;
      shelf[n * 4 + 2] = 255 * Math.abs(cracks);
      shelf[n * 4 + 3] = 127 + 127 * grit;
    }
    function sample(u, v) {
      const i = u + cells / 2, j = v + cells / 2;
      const x = u * step, z = v * step + 5;
      const outside = smoothstep(Math.max(Math.abs(x), Math.abs(z)), 212, 352);
      const basin = outside * noise(u / 135 + 27.4, v / 145 + .31, cells);
      const divide = outside * noise(u / 94 + 74, v / 112 + 91, cells);
      const a = x * Math.PI * 2 / period + divide * .48, b = z * Math.PI * 2 / period - basin * .63;
      const meander = 6.8 * Math.sin(a * 4) + 2.3 * Math.sin(a * 9);
      const bend = 112 * basin + 37 * divide + outside * 26 * Math.sin(x * .0163);
      const coarse = lerp(noise(i / 64 + 3.4, j / 64 + .8, 8), noise(i / 57, j / 78, cells), outside);
      const folds = noise(i / 16 + basin * 4, j / 16 + divide * 3, 32);
      const cracks = noise(i / 4 + divide, j / 4 + basin, 128);
      const grit = seed[index(i, j)];
      const warp = folds * 3 + cracks * 1.3 + grit * .42;
      // 机场同一出生点向东的通道留给低空竞速。两侧的横谷穿通前后两条山脊。
      const channel = z - Math.round(z / period) * period - bend;
      const bank = Math.abs(channel) - 16;
      const pass = 45 * Math.abs(Math.sin(3 * a - 1.28 + .36 * Math.sin(4 * b) + .18 * folds));
      let h;
      if (ice) {
        const coast = bank - 9 - 12 * Math.sin(a * 5 + b) - warp * 2.35;
        const island = Math.min(bank, coast, pass - 7, 34 - 35 * Math.cos(4 * b + Math.sin(a * 5)) + warp);
        const spine = 1 - Math.abs(noise(i / 32 + warp * .05, j / 32 + 3, 16));
        const peak = 15 + 25 * coarse + 26 * spine * spine + 9 * folds + 4 * cracks + grit;
        const ridge = smoothstep(island, -5, 41);
        const mass = Math.max(1, peak + 22 * Math.sin(a * 3 + .82) * Math.cos(2 * b));
        // 低矮的断冰带与主山体之间留出第二道狭窄水路。
        const floe = 1.9 * cracks + .8 * folds + grit * .48 - .94;
        const icefield = Math.min(.65, floe, bank - 1 + 5 * folds + 5 * Math.sin(5 * a + b * 6));
        h = Math.max(icefield, -3 + smoothstep(island, -3, 3) * (4 + warp * .52) + ridge * mass);
      } else {
        const river = Math.abs(channel - meander - warp * .42);
        const wash = smoothstep(river, 1.5 + folds, 3.8 + folds) * 1.36 - 1.28;
        const valley = Math.max(0, bank + Math.min(0, 6.1 * Math.sin(7 * a + b * 2) + warp * 1.8));
        const wall = Math.min(valley, pass - 5, 42 - 55 * Math.cos(4 * b + .4 * Math.sin(a * 6)) + 23);
        const ramp = smoothstep(wall, 0, 11);
        const bed = .16 * grit + .32 * folds + .13 * cracks;
        const edge = .37 * Math.sin(6 * a + b * 3) + .44 * coarse + folds * .36 + cracks * .14;
        const bench = smoothstep(wall, 5 + warp, 10 + warp) * (9 + 6 * edge);
        const mesa = smoothstep(wall, 11 - 6 * edge, 16 - 6 * edge) * smoothstep(edge, -.33, .03);
        h = wash + bed + ramp * (4.7 + 2 * edge) + bench + mesa * (14 + 13 * edge);
        h += smoothstep(wall, 17, 34) * (7 + coarse * 6) + grit * ramp * .4;
      }
      // 出发航向留出贯通山口，持续加力直飞也能越过后续分水岭。
      if (Math.abs(z) < 31 && h > 2) {
        const saddle = 7 + 3 * folds + 2 * coarse + cracks;
        h = Math.min(h, saddle + 112 * smoothstep(Math.abs(z), 4, 23 + coarse * 6));
      }
      return h;
    }
    return { sample, shelf };
  }

  function field(map) {
    return maps[map] ||= generate(map === 'glacier');
  }

  // 与近景索引采用同一块三角形插值，贴壁飞行时以画面上的坡面为准。
  function height(map, x, z, floor = 0) {
    if (map !== 'canyon' && map !== 'glacier') return 0;
    const { sample } = field(map);
    const i = Math.floor(x / step), j = Math.floor(z / step);
    const u = x / step - i, v = z / step - j;
    const a = sample(i, j), b = sample(i + 1, j);
    const c = sample(i, j + 1), d = sample(i + 1, j + 1);
    return Math.max(floor, u + v < 1 ? a + u * (b - a) + v * (c - a)
      : d + (1 - u) * (c - d) + (1 - v) * (b - d));
  }

  // 远景仅简化内部网格。分块相接的一行逐点保留，不同密度间没有透光裂口。
  function faces(stride) {
    const indices = [];
    const row = tile + 1;
    for (let z = 0; z < tile; z += stride) for (let x = 0; x < tile; x += stride) {
      const a = z * row + x, b = a + stride, c = a + row * stride, d = c + stride;
      if (stride === 1 || (x && z && x + stride < tile && z + stride < tile)) {
        indices.push(a, c, b, b, c, d);
      } else {
        const center = (a + d) / 2;
        const edge = (start, end, jump) => {
          for (let i = start; i !== end; i += jump) indices.push(center, i, i + jump);
        };
        edge(a, c, x === 0 ? row : stride * row);
        edge(c, d, z + stride === tile ? 1 : stride);
        edge(d, b, x + stride === tile ? -row : -stride * row);
        edge(b, a, z === 0 ? -1 : -stride);
      }
    }
    return new T.Uint16BufferAttribute(indices, 1);
  }

  function create(map, world, rockMap, air, horizonShader) {
    const { sample, shelf } = field(map), ice = map === 'glacier';
    const levels = [faces(1), faces(2), faces(4)];
    const tiles = [];
    const shore = new T.DataTexture(shelf, cells, cells);
    shore.magFilter = T.LinearFilter;
    shore.minFilter = T.LinearMipmapLinearFilter;
    shore.generateMipmaps = true;
    shore.wrapS = shore.wrapT = T.RepeatWrapping;
    shore.needsUpdate = true;
    const visibility = { value: new T.Vector2() };
    const material = new T.ShaderMaterial({
      uniforms: { ...air, rock: { value: rockMap }, stone: { value: shore }, visibility },
      defines: { ...(ice ? { GLACIER: 1 } : {}), ...(window.AirshowQuality.settings.detail ? { DETAIL: 1 } : {}) },
      vertexShader: `
        attribute vec4 terrain;
        varying vec3 point;
        varying vec4 relief;
        void main() {
          point = (modelMatrix * vec4(position, 1.0)).xyz;
          relief = terrain;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: `${horizonShader}
        varying vec3 point;
        varying vec4 relief;
        uniform sampler2D rock, stone;
        uniform vec2 visibility;
        uniform float consoleLook;
        void main() {
          vec3 ray = point - cameraPosition;
          float dist = length(ray);
          float h = point.y;
          vec3 n = normalize(relief.xyz);
          float light = max(0.0, dot(n, sunDirection));
          float ao = relief.w;
          float steep = 1.0 - smoothstep(.48, .94, n.y);
          // 高度参与纹理投影，让陡壁也有岩石细节。近处叠加一层错位细纹。
          vec2 uv = point.xz + h * vec2(.47,.93);
          vec2 slope = vec2(point.x - point.z * .72, h);
          vec3 bed = mix(texture2D(stone, point.xz * .013).gba,
            texture2D(stone, mat2(.8,-.6,.6,.8) * slope * .015).gba, steep);
          vec3 chips = texture2D(stone, (point.zx - h * vec2(.47,.92)) * .084).gba;
          float grain = .12 + bed.r + .68 * (chips.r - .5) + .41 * (chips.b - .5);
          #ifdef DETAIL
            grain += (texture2D(rock, uv * .31).g - .2) * .42 * (1.0 - smoothstep(16., 100., dist));
          #endif
          grain = clamp(grain, .05, 1.);
          vec3 base;
          #ifdef GLACIER
            float snow = smoothstep(.49,.82,n.y + h * .003 + (grain - .62) * .72 + (bed.g - .33) * .24);
            base = mix(vec3(.065,.108,.16) * (grain + .42), vec3(.8,.93,.98) * (.76 + .4 * grain), snow);
            vec3 blueIce = mix(vec3(.1,.53,.72), vec3(.84,.98,1.), smoothstep(-.05,.92,h + grain * .54));
            base = mix(blueIce, base, smoothstep(1.3, 6.8, h + grain));
            base *= mix(vec3(.35,.53,.73), vec3(.81,.89,.98), ao);
          #else
            float seam = h * 1.86 + 1.4 * sin(point.x * .16 + point.z * .12) + grain * 1.64;
            float shale = smoothstep(.19, .94, sin(seam) * .41 + .37 * sin(seam * .347) + .75 * bed.r);
            vec3 sandstone = mix(vec3(.42,.124,.045), vec3(.68,.285,.104), shale);
            float sand = (1.0 - steep) * (1.0 - smoothstep(.5, 5.0, h));
            base = mix(sandstone, vec3(.79,.49,.219), .84 * sand + .16 * smoothstep(.74,.97,n.y));
            base *= mix(.42 + grain * .81 + bed.g * .19, .72 + grain * .39, sand);
            base *= .46 + .54 * smoothstep(-.45,.24,h + .32 * (grain - .6));
            base *= mix(vec3(.49,.42,.47), vec3(.95,.87,.75), ao);
          #endif
          vec3 lit = base * (vec3(.76,.85,.96) * (.81 - sunlight * .25) +
            mix(vec3(1.,.93,.8),vec3(1.,.66,.43),warmth) * (light * .98 + .18) * sunlight * ao);
          float fog = smoothstep(visibility.x, visibility.y, dist);
          fog = mix(fog, sqrt(fog), .36 + .18 * consoleLook);
          gl_FragColor = vec4(mix(lit, horizonGlow(ray / max(.01,dist)), fog), 1.);
          #include <colorspace_fragment>
        }`
    });
    // 向日照方向多算一条采样带，四个字节存下法线和天空可见度。
    const grid = new Float32Array(cells * cells);
    function fill(mesh, tx, tz) {
      const { position, terrain } = mesh.geometry.attributes;
      for (let z = -1; z <= tile + 10; z++) for (let x = -1; x <= tile + 32; x++) {
        grid[index(tx + x, tz + z)] = sample(tx + x, tz + z);
      }
      for (let z = 0; z <= tile; z++) for (let x = 0; x <= tile; x++) {
        const i = tx + x, j = tz + z, a = z * (tile + 1) + x;
        const k = index(i, j), y = grid[k];
        position.setXYZ(a, x * step, y, z * step);
        if (x < tile && z < tile) shelf[k * 4] = 255 * smoothstep(y, -3.5, -.25);
        const nx = grid[index(i - 1, j)] - grid[index(i + 1, j)];
        const nz = grid[index(i, j - 1)] - grid[index(i, j + 1)];
        const scale = 127 / Math.sqrt(nx * nx + nz * nz + 4 * step * step);
        terrain.array[a * 4] = nx * scale;
        terrain.array[a * 4 + 1] = 2 * step * scale;
        terrain.array[a * 4 + 2] = nz * scale;
        let obstruction = 0;
        for (let d = 1; d <= 32; d *= 2) {
          obstruction = Math.max(obstruction, (grid[index(i + d, j + Math.round(d * .29))] - y) / (d * step));
        }
        terrain.array[a * 4 + 3] = 127 - 80 * smoothstep(obstruction, .19, .76);
      }
      position.needsUpdate = terrain.needsUpdate = shore.needsUpdate = true;
      mesh.position.set(tx * step, 0, tz * step);
      mesh.updateMatrix();
    }
    // 固定数量的网格随玩家滚动，飞远时复用视野外的缓冲区，避免累计内存。
    for (let tz = 0; tz < cells; tz += tile) for (let tx = 0; tx < cells; tx += tile) {
      const geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.BufferAttribute(new Float32Array((tile + 1) ** 2 * 3), 3));
      geo.setAttribute('terrain', new T.BufferAttribute(new Int8Array((tile + 1) ** 2 * 4), 4, true));
      const mesh = new T.Mesh(geo, material);
      mesh.name = ice ? '冰川群岛 · 裂冰与雪脊' : '赤岩峡谷 · 丹霞与河床';
      mesh.matrixAutoUpdate = false;
      mesh.frustumCulled = false;
      mesh.visible = false;
      world.add(mesh);
      tiles.push({mesh, left: tx * step, top: tz * step});
    }
    const bounds = new T.Box3();
    return {
      map, shore, shoreBounds: new T.Vector4(-step / 2, -step / 2, -period, -period),
      hide() {
        for (const {mesh} of tiles) mesh.visible = false;
      },
      update(camera, frustum, settings, far) {
        const reach = Math.min(328, far);
        visibility.value.set(Math.min(world.fog.near, reach * .34), reach);
        const eye = camera.position;
        let warmed = false;
        for (const {mesh, left, top} of tiles) {
          const x = left + Math.round((eye.x - left - size / 2) / period) * period;
          const z = top + Math.round((eye.z - top - size / 2) / period) * period;
          bounds.min.set(x, -4, z);
          bounds.max.set(x + size, 120, z + size);
          const distance = bounds.distanceToPoint(eye);
          mesh.visible = distance < reach && frustum.intersectsBox(bounds);
          if ((mesh.visible || !warmed) && (!mesh.userData.ready || mesh.position.x !== x || mesh.position.z !== z)) {
            fill(mesh, x / step, z / step);
            mesh.userData.ready = true;
            warmed = true;
          }
          if (mesh.visible) mesh.geometry.setIndex(levels[distance < (settings.detail ? 102 : 50) ? 0
            : distance < (settings.detail ? 240 : 150) ? 1 : 2]);
        }
      },
      dispose() {
        for (const {mesh} of tiles) {
          mesh.removeFromParent();
          mesh.geometry.dispose();
        }
        material.dispose();
        shore.dispose();
      }
    };
  }
  window.AirshowFreeMaps = { create, height };
})();
