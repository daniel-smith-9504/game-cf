(() => {
  'use strict';

  const bounds = { left: -220, right: 220, far: -194, near: -32 };
  const groundY = -0.045;
  const sample = (low, high, random) => low + (high - low) * random();
  const select = (list, random) => list[Math.floor(random() * list.length)];
  const cssColor = color => '#' + color.toString(16).padStart(6, '0');

  function sequence(seed) {
    return () => {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }

  function coast(x) {
    const inlet = 17.8 * Math.exp(-(((x - 41) / 21.5) ** 2));
    const peninsula = 12.3 * Math.exp(-(((x + 74) / 22) ** 2));
    const curve = Math.sin(x * .027 + 1.4) * 2.9 + Math.sin(x * .020 - .9) * 4.6 + Math.sin(x * .093) * 1.22;
    return -169 + inlet - peninsula + curve;
  }

  function citySides(z) {
    return [bounds.left + 5.9 + Math.sin((z + 52) * .052) * 4.0 + Math.sin((z + 13) * .109) * 1.7,
      bounds.right - 4.6 + Math.sin((z + 81) * .048) * 3.4 + Math.sin(z * .125) * 1.2];
  }

  // 城市地坪在海岸收边。堤顶、护坡、潮滩与浪边沿同一条岸线贴合。
  function coastalMargin(T, group, rockMap) {
    const meshes = [
      { name: '海堤步道', start: -1.45, width: 1.36, inner: -.021, outer: -.019, color: 0xadab97 },
      { name: '海堤护坡', start: -.09, width: 1.37, inner: -.019, outer: -.36, color: 0x747971 },
      { name: '潮间带沙石', start: 1.28, width: 1.37, inner: -.36, outer: -.49, color: 0x94947c },
    ];
    for (const { name, start, width, inner, outer, color } of meshes) {
      const points = [], indices = [], hues = [], uv = [];
      const shade = new T.Color(color);
      const [left, right] = citySides(-171);
      for (let i = 0; i <= 192; i++) {
        const x = left + (right - left) * i / 192;
        const z = coast(x);
        points.push(x, inner, z - start, x, outer, z - start - width);
        uv.push(x * .23, start * .42, x * .23, (start + width) * .42);
        const tone = .90 + .08 * Math.sin(x * .13) + .095 * Math.sin(i * .58);
        const tip = T.MathUtils.smoothstep(Math.min(i, 192 - i), 0, 10);
        hues.push(shade.r * tone, shade.g * tone, shade.b * tone, tip, shade.r * .76, shade.g * .85, shade.b * .90, .92 * tip);
        if (i) {
          const a = (i - 1) * 2;
          indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
        }
      }
      const geometry = new T.BufferGeometry();
      geometry.setAttribute('position', new T.Float32BufferAttribute(points, 3));
      geometry.setAttribute('color', new T.Float32BufferAttribute(hues, 4));
      geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
      geometry.setIndex(indices);
      geometry.computeVertexNormals();
      const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: .97, transparent: true, depthWrite: false,
        map: name === '海堤步道' ? null : rockMap, envMapIntensity: .24,
        polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -5 });
      const mesh = new T.Mesh(geometry, material);
      mesh.name = name;
      group.add(mesh);
    }
    const random = sequence(86031);
    const rocks = [], plants = [], roadMarkers = [], port = [], portWindows = [], boats = [];
    const [leftEdge, rightEdge] = citySides(-171);
    for (let i = 0; i < 414; i++) {
      const x = sample(leftEdge + 2, rightEdge - 2, random), shore = coast(x);
      const w = sample(.18, .65, random);
      rocks.push({ x, y: -.264 + w * .17, z: shore - .53 - random() * 1.75, w, h: w * sample(.37, .80, random),
        d: w * sample(.76, 1.35, random), angle: random() * Math.PI, color: select([0x76766d, 0x858071, 0x5f655d, 0x999182], random) });
      if (random() > .46) {
        const size = sample(.16, .38, random);
        plants.push({ x, y: groundY + size * .44, z: shore + 1.12 + random() * 2.21, w: size, h: size * .94, d: size * 1.33,
          angle: random() * Math.PI, color: select([0x4f6249, 0x697354, 0x647057, 0x3f5548], random) });
      }
      if (i % 4 === 0) roadMarkers.push({ x, y: .055, z: shore + 2.9, w: .025, h: .19, d: .023, angle: 0, color: 0xa6a592 });
    }

    // 码头采用同一套构件，沿岸连接候船棚与系泊区。
    for (const [x, length, angle] of [[-88, 12.1, -.16], [47, 8.2, .12], [117, 8.9, -.07]]) {
      const shore = coast(x);
      const pier = { x, y: -.19, z: shore - length * .34, w: 1.95, h: .23, d: length, angle, color: 0x9c9990 };
      port.push(pier);
      port.push({ ...pier, z: shore - length * .83, w: 5.7, d: 1.36 });
      for (const xw of [-2.0, 0, 2]) {
        port.push({ ...pier, x: x + xw, z: shore - length * .83, y: -.36, w: .20, h: .43, d: .20, color: 0x626863 });
      }
      port.push({ ...pier, x: x + 3.0, y: .31, z: shore + 1.5, w: 4.0, h: .75, d: 1.72, color: 0x82887f });
      port.push({ ...pier, x: x + 3.0, y: .76, z: shore + 1.5, w: 4.12, h: .12, d: 1.86, color: 0x667b80 });
      for (let i = 0; i < 6; i++) portWindows.push({ ...pier, x: x + 1.50 + .59 * i, y: .41, z: shore + 2.34,
        w: .38, h: .22, d: .032, color: i % 3 ? 0x7e8069 : 0xb29e72 });
      for (const side of [-1, 1]) for (let i = 0; i < 7; i++) {
        const offset = i * 1.12 - 2.6;
        port.push({ x: x + side * .93 - offset * Math.sin(angle), y: .018,
          z: pier.z + offset * Math.cos(angle), w: .11, h: .27, d: .12, angle, color: 0xc0b398 });
      }
      const craft = { x: x - 4.1, y: -.275, z: shore - length * .73, w: 1.3, h: .52, d: length * .50, angle, color: 0x507488 };
      boats.push(craft);
      port.push({ ...craft, y: .12, w: .98, h: .26, d: craft.d * .77, color: 0xd1d0bc });
      port.push({ ...craft, y: .39, w: .74, h: .33, d: craft.d * .53, color: 0xb8bfba });
      portWindows.push({ ...craft, y: .45, w: .766, h: .14, d: craft.d * .48, color: 0x416174 });
    }
    const stock = new T.MeshStandardMaterial({ roughness: .87 });
    const rockMaterial = new T.MeshStandardMaterial({ map: rockMap, roughness: .98, envMapIntensity: .28 });
    const shoreRocks = addInstances(T, group, '滩边消波块', new T.DodecahedronGeometry(.52, 0), rockMaterial,
      rocks.sort((a, b) => b.w - a.w));
    const shorePlants = addInstances(T, group, '沿岸低矮绿化', new T.IcosahedronGeometry(.58, 0), stock,
      plants.sort((a, b) => b.w - a.w));
    const cube = new T.BoxGeometry(1, 1, 1);
    const shoreLights = addInstances(T, group, '海滨路护栏灯', cube, stock, roadMarkers);
    addInstances(T, group, '堤岸与码头', cube, stock, port);
    addInstances(T, group, '码头候船廊窗', cube, new T.MeshStandardMaterial({ roughness: .34, metalness: .27 }), portWindows);
    const hull = new T.Shape();
    hull.moveTo(0, -.5);
    hull.lineTo(.5, -.19);
    hull.lineTo(.43, .46);
    hull.lineTo(-.43, .46);
    hull.lineTo(-.5, -.19);
    hull.closePath();
    const boatGeometry = new T.ExtrudeGeometry(hull, { depth: 1, bevelEnabled: false }).rotateX(Math.PI / 2).translate(0, .5, 0);
    addInstances(T, group, '港湾系泊客船', boatGeometry, stock, boats);
    return [[shoreRocks, .28, .11], [shorePlants, .28, .08], [shoreLights, 0, 0]];
  }

  function localPosition(district, x, z) {
    return [district.x + x * district.cos - z * district.sin, district.z + x * district.sin + z * district.cos];
  }

  function drawLand(T, atlasWidth = 2560) {
    const textureCanvas = document.createElement('canvas');
    textureCanvas.width = atlasWidth;
    textureCanvas.height = atlasWidth / 2;
    const context = textureCanvas.getContext('2d');
    const width = bounds.right - bounds.left;
    const depth = bounds.near - bounds.far;
    context.setTransform(textureCanvas.width / width, 0, 0, textureCanvas.height / depth,
      -bounds.left * textureCanvas.width / width, -bounds.far * textureCanvas.height / depth);
    const base = context.createLinearGradient(0, bounds.far, 0, bounds.near);
    base.addColorStop(0, '#53604f');
    base.addColorStop(.32, '#555a49');
    base.addColorStop(.75, '#696753');
    base.addColorStop(1, '#676853');
    context.fillStyle = base;
    context.fillRect(bounds.left, bounds.far, width, depth);
    const random = sequence(1731);
    // 大尺度湿地色差和小尺度颗粒烘到同一张纹理，远处交给 mip 层。
    for (let i = 0; i < 480; i++) {
      const x = sample(bounds.left, bounds.right, random);
      const z = sample(bounds.far, bounds.near, random);
      const radius = sample(2.4, 10.4, random);
      const patch = context.createRadialGradient(x, z, 0, x, z, radius);
      patch.addColorStop(0, i % 3 ? 'rgba(103,125,83,.21)' : 'rgba(36,56,46,.25)');
      patch.addColorStop(1, 'rgba(76,104,73,0)');
      context.fillStyle = patch;
      context.fillRect(x - radius, z - radius, radius * 2, radius * 2);
    }
    const grains = ['rgba(45,52,43,.32)', 'rgba(164,148,108,.19)', 'rgba(95,123,81,.27)', 'rgba(36,44,44,.19)'];
    const grainCount = Math.round(12000 * (atlasWidth / 2560) ** 2);
    for (let i = 0; i < grainCount; i++) {
      context.fillStyle = select(grains, random);
      const size = sample(.09, 1.1, random);
      context.fillRect(sample(bounds.left, bounds.right, random), sample(bounds.far, bounds.near, random), size, size * .67);
    }
    const texture = new T.CanvasTexture(textureCanvas);
    texture.colorSpace = T.SRGBColorSpace;
    texture.anisotropy = window.AirshowQuality?.settings.anisotropy || 4;
    return { texture, context, canvas: textureCanvas };
  }

  // 投影与接触暗部烘到独立遮罩，强度随天气变化，不写死在地表颜色里。
  function shadeLayer(T, casters, size) {
    // 遮罩是软边，按贴图的一半分辨率烘焙即可，省下的显存留给地表本身。
    const width = Math.max(512, Math.round(size.width * (window.AirshowQuality?.settings.maskScale ?? .5)));
    const height = Math.max(256, Math.round(size.height * (window.AirshowQuality?.settings.maskScale ?? .5)));
    const worldWidth = bounds.right - bounds.left, worldDepth = bounds.near - bounds.far;
    const sharp = document.createElement('canvas');
    sharp.width = width;
    sharp.height = height;
    const paint = sharp.getContext('2d');
    paint.setTransform(width / worldWidth, 0, 0, height / worldDepth,
      -bounds.left * width / worldWidth, -bounds.far * height / worldDepth);
    // 接触暗部：贴着墙脚外扩一圈，让楼体落回地面。
    paint.fillStyle = 'rgba(255,255,255,.46)';
    for (const { x, z, w, d, angle = 0 } of casters) {
      paint.save();
      paint.translate(x, z);
      paint.rotate(angle);
      paint.fillRect(-w * .5 - .17, -d * .5 - .17, w + .34, d + .34);
      paint.restore();
    }
    // 投影：沿太阳反方向把占地扫过去，重叠处不叠加，避免老城一片死黑。
    paint.fillStyle = '#fff';
    for (const { x, z, w, d, h, angle = 0 } of casters) {
      const [dx, dz] = window.AirshowShade.project(h);
      const steps = Math.min(10, Math.max(1, Math.ceil(Math.hypot(dx, dz) / Math.max(.12, Math.min(w, d)))));
      for (let i = 0; i <= steps; i++) {
        paint.save();
        paint.translate(x + dx * i / steps, z + dz * i / steps);
        paint.rotate(angle);
        paint.fillRect(-w * .5, -d * .5, w, d);
        paint.restore();
      }
    }
    const soft = document.createElement('canvas');
    soft.width = width;
    soft.height = height;
    const blur = soft.getContext('2d');
    const radius = (window.AirshowQuality?.settings.shadeBlur || 1.6) * width / 1280;
    if ('filter' in blur) blur.filter = `blur(${radius.toFixed(2)}px)`;
    blur.drawImage(sharp, 0, 0);
    sharp.width = sharp.height = 0;
    const map = new T.CanvasTexture(soft);
    map.anisotropy = 4;
    return map;
  }

  function landGeometry(T) {
    const geometry = new T.PlaneGeometry(1, 1, 120, 14);
    const position = geometry.attributes.position;
    geometry.rotateX(-Math.PI / 2);
    const uv = geometry.attributes.uv;
    const colors = [];
    for (let i = 0; i < position.count; i++) {
      const across = uv.getX(i), inland = 1 - uv.getY(i) ** 1.35;
      const nominalZ = T.MathUtils.lerp(-171, bounds.near, inland);
      const [left, right] = citySides(nominalZ);
      const x = T.MathUtils.lerp(left, right, across);
      const z = T.MathUtils.lerp(coast(x), bounds.near, inland);
      const sideDistance = Math.min(across, 1 - across) * (right - left);
      const blend = T.MathUtils.smoothstep(sideDistance, 0.1, 8.5);
      const faded = T.MathUtils.smoothstep(bounds.near - z, .0, 5.4);
      // 城区和机场草地在交界处只混合颜色，地坪始终高于草地，避免两层相交争抢深度。
      position.setXYZ(i, x, groundY, z);
      uv.setX(i, (x - bounds.left) / (bounds.right - bounds.left));
      uv.setY(i, (bounds.near - z) / (bounds.near - bounds.far));
      colors.push(1, 1, 1, blend * faded);
    }
    geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 4));
    geometry.computeVertexNormals();
    return geometry;
  }

  function street(context, points, width, main = false) {
    context.beginPath();
    points.forEach(([x, z], i) => i ? context.lineTo(x, z) : context.moveTo(x, z));
    context.lineCap = 'round';
    context.lineJoin = 'round';
    context.lineWidth = width + .13;
    context.strokeStyle = main ? '#887d67' : '#6f6e60';
    context.stroke();
    context.lineWidth = width;
    context.strokeStyle = main ? '#454746' : '#4d4d44';
    context.stroke();
    if (main) {
      context.lineWidth = .067;
      context.strokeStyle = 'rgba(222,188,133,.65)';
      context.setLineDash([.25, .21]);
      context.stroke();
      context.setLineDash([]);
    }
  }

  function buildingAtlas(T, width, anisotropy) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = canvas.width / 2;
    const context = canvas.getContext('2d');
    context.scale(canvas.width / 512, canvas.width / 512);
    const random = sequence(48231);
    // 同一张图集提供四种立面和四种屋面，小窗和屋瓦随 mipmap 淡出。
    for (let variant = 0; variant < 4; variant++) {
      context.save();
      context.translate(variant * 128, 0);
      context.fillStyle = ['#eeeae2', '#e5e6e1', '#e5e1d8', '#e7ecec'][variant];
      context.fillRect(0, 0, 128, 128);
      context.fillStyle = 'rgba(85,92,92,.17)';
      context.fillRect(0, 103, 128, 25);
      context.fillRect(variant === 1 ? 52 : 7, 13, variant === 1 ? 25 : 6, 90);
      const columns = [5, 4, 5, 4][variant];
      const rows = [3, 3, 2, 4][variant];
      for (let row = 0; row < rows; row++) {
        const y = 17 + row * (82 / rows);
        context.fillStyle = 'rgba(78,78,72,.17)';
        context.fillRect(5, y - 5, 118, 2);
        for (let column = 0; column < columns; column++) {
          const span = 106 / columns;
          const x = 12 + column * span;
          const w = span * (variant === 3 ? .81 : .65);
          const h = variant === 2 ? 15 : 11;
          context.fillStyle = random() > .24 ? '#a4b0b5' : '#bfc0b8';
          context.fillRect(x, y, w, h);
          context.fillStyle = '#7f8c96';
          context.fillRect(x, y, w, 2.6);
          context.fillStyle = 'rgba(236,241,236,.72)';
          context.fillRect(x - 1.6, y + h, w + 3.2, 2);
          if (variant !== 2) context.fillRect(x + w * .53, y + 2.4, 1.35, h - 2.4);
        }
      }
      context.fillStyle = '#a2a49b';
      context.fillRect(51 + variant * 4, 93, variant === 2 ? 30 : 13, 22);
      context.translate(0, 128);
      context.fillStyle = ['#d7d8d4', '#e0dfd7', '#dfd9d0', '#d5dadd'][variant];
      context.fillRect(0, 0, 128, 128);
      if (variant < 2) {
        context.strokeStyle = '#b5bab9';
        context.lineWidth = 3;
        context.strokeRect(12, 12, 104, 104);
        for (let x = 30; x < 110; x += variant === 0 ? 25 : 13) {
          context.fillStyle = 'rgba(98,103,104,.22)';
          context.fillRect(x, 15, 2, 98);
        }
        context.fillStyle = '#b6bab7';
        context.fillRect(29 + variant * 27, 39, 35, 24);
        context.fillStyle = '#edece4';
        context.fillRect(29 + variant * 27, 39, 35, 3);
      } else {
        for (let y = 6; y < 128; y += 11) {
          context.fillStyle = 'rgba(86,91,93,.20)';
          context.fillRect(0, y, 128, 2);
          context.fillStyle = 'rgba(249,241,223,.42)';
          context.fillRect(0, y + 2, 128, 2);
          context.fillStyle = 'rgba(110,102,95,.17)';
          for (let x = y % 2 ? 7 : 0; x < 128; x += 15) context.fillRect(x, y + 4, 1.4, 7);
        }
      }
      for (let i = 0; i < 125; i++) {
        context.fillStyle = i % 2 ? 'rgba(82,91,88,.14)' : 'rgba(248,241,217,.28)';
        context.fillRect(random() * 128, random() * 128, 1 + random() * 3, 1 + random() * 1.6);
      }
      context.restore();
    }
    // 提前转成线性色，WebGL 1 也可为屋瓦与窗格生成 mipmap。
    const atlas = new T.CanvasTexture(T.ImageUtils.sRGBToLinear(canvas));
    atlas.colorSpace = T.LinearSRGBColorSpace;
    atlas.anisotropy = Math.min(4, anisotropy || 1);
    return atlas;
  }

  function buildingMaterial(T, atlas, close, pitched = false) {
    const material = new T.MeshStandardMaterial({ map: atlas, roughness: .86, envMapIntensity: .6 });
    material.customProgramCacheKey = () => pitched ? 'coastal-roof-atlas' : 'coastal-building-atlas';
    material.onBeforeCompile = shader => {
      Object.assign(shader.uniforms, close);
      shader.vertexShader = shader.vertexShader.replace('#include <uv_vertex>', `
        #include <uv_vertex>
        float variation = mod(floor(abs(dot(instanceMatrix[3].xz, vec2(21.0, 37.0)))), 4.0);
        float roofFace = step(${pitched ? '0.05' : '0.5'}, abs(normal.y));
        float atlasColumn = mix(variation, mod(variation, 2.0) + ${pitched ? '2.0' : '0.0'}, roofFace);
        vMapUv = (vec2(atlasColumn, 1.0 - roofFace) + uv * .875 + .0625) * vec2(.25, .5);
      `);
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>
          uniform sampler2D closeFacade;
          uniform float facadeRange, facadeBlend;`)
        .replace('#include <map_fragment>', `
          float facadeDistance = length(vViewPosition);
          float mipBias = 1.35 * smoothstep(30.0, 150.0, facadeDistance);
          vec4 facade = texture2D(map, vMapUv, mipBias);
          float detail = facadeBlend * (1.0 - smoothstep(facadeRange * .46, facadeRange, facadeDistance));
          if (detail > .004) facade = mix(facade, texture2D(closeFacade, vMapUv), detail);
          diffuseColor *= facade;`);
    };
    return material;
  }

  function towerMaterial(T) {
    const material = new T.MeshStandardMaterial({ roughness: .34, metalness: .38, envMapIntensity: 1.15 });
    const sky = { value: new T.Vector3(.52, .66, .80) };
    material.userData.sky = sky;
    material.customProgramCacheKey = () => 'coastal-glass-tower';
    material.onBeforeCompile = shader => {
      shader.uniforms.towerSky = sky;
      shader.vertexShader = shader.vertexShader.replace('#include <common>', `
        #include <common>
        varying vec3 vDistrictLocal, vDistrictScale, vDistrictFace;
        varying vec2 vDistrictSeed;
      `).replace('#include <begin_vertex>', `
        #include <begin_vertex>
        vDistrictLocal = position + 0.5;
        vDistrictFace = normal;
        vDistrictScale = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
        vDistrictSeed = instanceMatrix[3].xz;
      `);
      shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `
        #include <common>
        uniform vec3 towerSky;
        varying vec3 vDistrictLocal, vDistrictScale, vDistrictFace;
        varying vec2 vDistrictSeed;
        float districtHash(vec2 p) {
          return fract(sin(dot(p, vec2(121.7, 347.9))) * 43758.5453);
        }
      `).replace('#include <color_fragment>', `
        #include <color_fragment>
        vec3 meters = vDistrictLocal * vDistrictScale * 38.0;
        float side = step(0.5, abs(vDistrictFace.x));
        vec2 units = vec2(mix(meters.x, meters.z, side) / 3.65, meters.y / 3.45);
        vec2 cell = fract(units);
        float detail = 1.0 - smoothstep(0.38, 0.78, max(fwidth(units.x), fwidth(units.y)));
        float face = 1.0 - step(0.5, abs(vDistrictFace.y));
        float horizontal = smoothstep(0.115, 0.18, cell.x) * (1.0 - smoothstep(0.80, 0.86, cell.x));
        float vertical = smoothstep(0.21, 0.28, cell.y) * (1.0 - smoothstep(0.77, 0.84, cell.y));
        float windowMask = horizontal * vertical * face * detail;
        float room = districtHash(floor(units) + 6.0 * vDistrictSeed);
        float lighted = windowMask * step(0.94, room);
        float shadow = mix(0.60, 1.0, smoothstep(0.02, 0.62, vDistrictLocal.y));
        // 窗洞上沿压一道过梁暗边，下沿留窗台高光，中间加中梃，近看有进深。
        float paneV = clamp((cell.y - 0.21) / 0.63, 0.0, 1.0);
        float lintel = smoothstep(0.58, 1.0, paneV);
        float sill = 1.0 - smoothstep(0.0, 0.17, paneV);
        float mullion = smoothstep(0.455, 0.49, cell.x) * (1.0 - smoothstep(0.51, 0.545, cell.x));
        vec3 pane = diffuseColor.rgb * mix(0.32, 0.79, room) + vec3(0.008, 0.015, 0.025);
        pane *= 1.0 - 0.44 * lintel;
        pane *= 1.0 - 0.22 * mullion;
        pane += vec3(0.085, 0.095, 0.105) * sill;
        diffuseColor.rgb = mix(diffuseColor.rgb * shadow, pane, windowMask * 0.81);
        diffuseColor.rgb *= mix(0.9, 0.75, 1.0 - face);
      `).replace('#include <emissivemap_fragment>', `
        #include <emissivemap_fragment>
        totalEmissiveRadiance += vec3(0.66, 0.37, 0.14) * lighted * 0.32;
      `).replace('#include <lights_fragment_end>', `
        #include <lights_fragment_end>
        {
          float grazing = pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 4.0);
          reflectedLight.indirectSpecular += towerSky * grazing * windowMask * 0.62;
        }
      `);
    };
    return material;
  }

  function writeInstances(T, items, matrices, colors) {
    const transform = new T.Object3D();
    const tint = new T.Color();
    for (let i = 0; i < items.length; i++) {
      const { x, y, z, w, h, d, angle, color } = items[i];
      transform.position.set(x, y, z);
      transform.rotation.y = -angle;
      transform.scale.set(w, h, d);
      transform.updateMatrix();
      transform.matrix.toArray(matrices, i * 16);
      tint.set(color).toArray(colors, i * 3);
    }
  }

  function addInstances(T, group, name, geometry, material, items) {
    if (!items.length) return;
    const mesh = new T.InstancedMesh(geometry, material, items.length);
    mesh.name = name;
    mesh.layers.mask = group.layers.mask;
    mesh.matrixAutoUpdate = false;
    mesh.instanceColor = new T.InstancedBufferAttribute(new Float32Array(items.length * 3), 3);
    writeInstances(T, items, mesh.instanceMatrix.array, mesh.instanceColor.array);
    mesh.instanceMatrix.needsUpdate = true;
    mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
    group.add(mesh);
    return mesh;
  }

  function pitchedRoof(T) {
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', new T.Float32BufferAttribute([
      -.5, -.5, -.5, .5, -.5, -.5, 0, .5, -.5,
      -.5, -.5, .5, .5, -.5, .5, 0, .5, .5
    ], 3));
    geometry.setIndex([0, 2, 1, 3, 4, 5, 0, 3, 5, 0, 5, 2, 1, 2, 5, 1, 5, 4]);
    const flat = geometry.toNonIndexed();
    geometry.dispose();
    flat.computeVertexNormals();
    const points = flat.attributes.position, normals = flat.attributes.normal;
    const uv = [];
    for (let i = 0; i < points.count; i++) {
      if (Math.abs(normals.getY(i)) > .05) uv.push(points.getZ(i) + .5, Math.abs(points.getX(i)) * 2);
      else uv.push(points.getX(i) + .5, points.getY(i) + .5);
    }
    flat.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    return flat;
  }

  // 路网、屋顶与绿化共用一张地表图；从远处看仍有街区起伏和明暗变化。
  function bakeCityDetails(context, roofs, vegetation, traffic) {
    for (const { x, z, w, d, h, angle, color, peaked } of roofs) {
      context.save();
      context.translate(x, z);
      context.rotate(angle);
      context.fillStyle = cssColor(color);
      context.fillRect(-w * .5, -d * .5, w, d);
      context.fillStyle = peaked ? 'rgba(24,25,31,.34)' : 'rgba(35,40,43,.26)';
      context.fillRect(peaked ? 0 : w * .34, -d * .5, w * (peaked ? .5 : .16), d);
      context.fillStyle = 'rgba(232,216,187,.36)';
      context.fillRect(-w * .5, -d * .5, w, d * .13);
      if (h > .78 && !peaked) {
        context.fillStyle = 'rgba(37,44,47,.39)';
        context.fillRect(-w * .26, -d * .10, w * .25, d * .29);
      }
      context.restore();
    }
    for (const { x, z, w, d, color } of vegetation) {
      const radius = Math.max(.17, w * .86);
      context.fillStyle = 'rgba(25,37,28,.38)';
      context.beginPath();
      context.ellipse(x + radius * .31, z + radius * .40, radius * 1.27, radius, .3, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = cssColor(color);
      context.beginPath();
      context.ellipse(x, z, radius * .81, Math.max(.16, d * .68), .3, 0, Math.PI * 2);
      context.fill();
    }
    for (const { x, z, w, angle, color } of traffic) {
      context.save();
      context.translate(x, z);
      context.rotate(angle);
      context.fillStyle = cssColor(color);
      context.fillRect(-w * .65, -.055, w * 1.30, .11);
      context.restore();
    }
  }

  function manageDetail(T, group, batches, shore, close, previewAtlas, registerSurface) {
    const tiles = new Map();
    const corner = new T.Vector3();
    batches.forEach(({ items, material }, index) => {
      registerSurface?.(material);
      for (const item of items) {
        const { x, y, z, w, h, d } = item;
        const key = `${Math.floor((x - bounds.left) / 62)},${Math.floor((z - bounds.far) / 48)}`;
        if (!tiles.has(key)) tiles.set(key, { bounds: new T.Box3(), items: batches.map(() => []), data: [], counts: [], packed: [] });
        const tile = tiles.get(key);
        const radius = Math.hypot(w, d) * .58;
        tile.bounds.expandByPoint(corner.set(x - radius, y - h, z - radius));
        tile.bounds.expandByPoint(corner.set(x + radius, y + h, z + radius));
        tile.items[index].push(item);
      }
    });
    for (const tile of tiles.values()) tile.preload = tile.bounds.clone().expandByScalar(13);
    const shoreCounts = shore.map(([mesh]) => mesh.count);
    const candidates = [];
    let frame = 0;
    let atlasRequest = false;
    let standardAtlas = previewAtlas;
    let enhancedAtlas = null;
    group.userData.mapTiles = () => tiles.values();
    // 极高档沿用同一批实例和街区剔除，换档时恢复各自的基础材质。
    const buildingBatches = [batches[0], batches[1], batches[3]];
    const baseBuildings = buildingBatches.map(batch => batch.material);
    group.userData.setMapBuildings = replacements => {
      baseBuildings.forEach((base, index) => {
        const batch = buildingBatches[index];
        batch.material = replacements?.[index] || base;
        registerSurface?.(batch.material);
        if (batch.mesh) batch.mesh.material = batch.material;
      });
    };
    group.userData.setMapFacade = texture => {
      enhancedAtlas = texture;
      close.closeFacade.value = texture || standardAtlas;
    };
    group.userData.detailStats = () => {
      const stats = { chunks: tiles.size, resident: 0, visible: 0, instances: 0, triangles: 0, draws: 0,
        atlas: [], closeAtlas: atlasRequest && close.facadeBlend.value > 0 };
      const land = group.children.find(child => child.name === '城区地表与路网');
      if (land?.material.map?.image) stats.atlas = [land.material.map.image.width, land.material.map.image.height];
      for (const tile of tiles.values()) {
        if (tile.data.length) stats.resident++;
        if (tile.counts.some(Boolean)) stats.visible++;
      }
      group.traverseVisible(mesh => {
        if (!mesh.geometry) return;
        const count = mesh.isInstancedMesh ? mesh.count : 1;
        if (mesh.isInstancedMesh) stats.instances += count;
        stats.triangles += (mesh.geometry.index?.count || mesh.geometry.attributes.position.count) * count / 3;
        stats.draws++;
      });
      return stats;
    };

    function submit(batch, index) {
      let count = 0, changed = false;
      for (const tile of tiles.values()) {
        const visible = index === 4 && tile.mapTrees ? 0 : tile.counts[index] || 0;
        count += visible;
        changed ||= visible !== (tile.packed[index] || 0);
        tile.packed[index] = visible;
      }
      if (!count) {
        if (batch.mesh) batch.mesh.visible = false;
        return;
      }
      if (batch.mesh) batch.mesh.visible = true;
      if (!changed && batch.mesh) return;
      if (!batch.mesh || batch.mesh.instanceMatrix.count < count) {
        if (batch.mesh) {
          batch.mesh.dispose();
          batch.mesh.removeFromParent();
        }
        const capacity = Math.max(16, 2 ** Math.ceil(Math.log2(count)));
        const mesh = new T.InstancedMesh(batch.geometry, batch.material, capacity);
        mesh.name = batch.name;
        mesh.layers.mask = group.layers.mask;
        mesh.matrixAutoUpdate = false;
        // 实例列表已按相机视锥筛选，合在一批提交，避免每个街区多次调用绘制。
        mesh.frustumCulled = false;
        mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
        mesh.instanceColor = new T.InstancedBufferAttribute(new Float32Array(capacity * 3), 3).setUsage(T.DynamicDrawUsage);
        group.add(mesh);
        batch.mesh = mesh;
      }
      const mesh = batch.mesh;
      let offset = 0;
      for (const tile of tiles.values()) {
        const visible = tile.packed[index];
        if (!visible) continue;
        const { matrices, colors } = tile.data[index];
        mesh.instanceMatrix.array.set(matrices.subarray(0, visible * 16), offset * 16);
        mesh.instanceColor.array.set(colors.subarray(0, visible * 3), offset * 3);
        offset += visible;
      }
      mesh.count = count;
      for (const attribute of [mesh.instanceMatrix, mesh.instanceColor]) {
        attribute.clearUpdateRanges();
        attribute.addUpdateRange(0, count * attribute.itemSize);
        attribute.needsUpdate = true;
      }
    }

    group.userData.updateDetail = (camera, frustum, settings, viewScale, far, dt) => {
      frame++;
      candidates.length = 0;
      const { position } = camera;
      const range = settings.cityRange * viewScale;
      const near = settings.cityDetail * Math.sqrt(viewScale);
      const skyline = Math.min(far + 20, range + 54 + Math.max(0, position.y - 80) * .55);
      const ranges = [range, skyline, near * .70, near * 1.15, range * .50];
      close.facadeRange.value = near;
      let needsFacade = false;
      for (const tile of tiles.values()) {
        const distance = tile.bounds.distanceToPoint(position);
        const inView = distance <= skyline + 14 && frustum.intersectsBox(tile.bounds);
        const inFront = inView || distance < near + 18 && frustum.intersectsBox(tile.preload);
        if (!inFront) {
          tile.counts.fill(0);
          // 回头时保留近处的变换数据，飞过较远距离后回收街区缓存。
          if (tile.data.length && frame - tile.touched > 150 && distance > skyline + 30) tile.data = [];
          continue;
        }
        tile.touched = frame;
        needsFacade ||= distance < near * 1.15;
        const band = distance < near ? 1 : distance < range * .72 ? .74 : .39;
        let wantsModels = false;
        for (let index = 0; index < batches.length; index++) {
          const keep = distance <= ranges[index] + (tile.counts[index] ? 8 : 0);
          tile.counts[index] = tile.data[index] && inView && keep
            ? Math.ceil(tile.items[index].length * settings.cityDensity * (index === 1 ? 1 : band)) : 0;
          wantsModels ||= !tile.data[index] && keep && tile.items[index].length > 0;
        }
        if (wantsModels) candidates.push({ tile, distance, inView, band });
      }
      candidates.sort((a, b) => Number(b.inView) - Number(a.inView) || a.distance - b.distance);
      // 每帧只准备一至两个街区，地图首次出现时已由连续的低分辨率地表铺满。
      for (let i = 0; i < Math.min(candidates.length, settings.cityDensity >= .88 ? 2 : 1); i++) {
        const { tile, distance, inView, band } = candidates[i];
        batches.forEach((_, index) => {
          const items = tile.items[index];
          if (tile.data[index] || distance > ranges[index] || !items.length) return;
          const matrices = new Float32Array(items.length * 16);
          const colors = new Float32Array(items.length * 3);
          writeInstances(T, items, matrices, colors);
          tile.data[index] = { matrices, colors };
          if (inView) tile.counts[index] = Math.ceil(items.length * settings.cityDensity * (index === 1 ? 1 : band));
        });
      }
      batches.forEach(submit);
      if (needsFacade && !atlasRequest && settings.cityDensity > .58) {
        atlasRequest = true;
        const prepare = () => {
          standardAtlas = buildingAtlas(T, settings.detail ? 512 : 256, settings.anisotropy);
          if (!enhancedAtlas) close.closeFacade.value = standardAtlas;
        };
        if (typeof requestIdleCallback === 'function') requestIdleCallback(prepare, { timeout: 480 });
        else setTimeout(prepare, 0);
      }
      if (close.closeFacade.value !== previewAtlas) close.facadeBlend.value = Math.min(1, close.facadeBlend.value + dt * 3);
      const { x, y, z } = position;
      const distance = Math.hypot(y, z - coast(T.MathUtils.clamp(x, bounds.left, bounds.right)),
        Math.max(bounds.left - x, x - bounds.right, 0));
      shore.forEach(([mesh, mid, distant], index) => {
        const ratio = distance < near * .58 ? settings.cityDensity : distance < near ? mid : distant;
        mesh.count = Math.ceil(shoreCounts[index] * ratio);
        mesh.visible = mesh.count > 0;
      });
    };
  }

  window.createCinematicTerrain = (T, rockMap = null, registerSurface) => {
    const group = new T.Group();
    group.name = '珠海风格数字沿海城区';
    const quality = window.AirshowQuality?.settings || {};
    const { texture, context, canvas } = drawLand(T, quality.atlas >= 4096 ? 2048 : quality.meadow < 768 ? 512 : 1024);
    const base = new T.Mesh(landGeometry(T), new T.MeshStandardMaterial({ map: texture, roughness: .97, color: 0xc1b6a5,
      vertexColors: true, transparent: true, alphaTest: .04,
      polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -3 }));
    base.name = '城区地表与路网';
    group.add(base);
    const shorelineDetail = coastalMargin(T, group, rockMap);

    const shoreRoad = Array.from({ length: 91 }, (_, index) => {
      const x = bounds.left + index * (bounds.right - bounds.left) / 90;
      return [x, coast(x) + 4.1];
    });
    // 和机场岸线共同写入水面色层，避免两组透明水片重叠。
    group.userData.shoreline = shoreRoad.map(([x]) => [x, coast(x) - 1.1]);
    group.userData.onMainland = (x, z) => {
      if (z > bounds.near || z < coast(x) - 1.1) return false;
      const [left, right] = citySides(z);
      return x >= left && x <= right;
    };
    // 在航站楼外侧接入城区，机场和城区图集共用道路端点。
    const airportRoads = [
      [[-76, -32.45], [-82, -34.3], [-82, -42.8], [-79.7, -46.8], [-70.36, -57]],
      [[77.5, -32.45], [82.4, -34.3], [82.4, -42.7], [80.7, -46.7], [77.64, -57]],
    ];
    group.userData.airportRoads = airportRoads;
    const clearOfAirportRoad = ({ x, z, w, d }) => z < -61 || airportRoads.every(road =>
      road.slice(1).every(([endX, endZ], index) => {
        const [startX, startZ] = road[index];
        const dx = endX - startX, dz = endZ - startZ;
        const u = T.MathUtils.clamp(((x - startX) * dx + (z - startZ) * dz) / (dx * dx + dz * dz), 0, 1);
        return Math.hypot(x - startX - dx * u, z - startZ - dz * u) > 1.06 + Math.hypot(w, d) * .5;
      }));
    street(context, shoreRoad, 1.58, true);
    street(context, [[-202, -34.1], [-143, -35.2], [-95, -32.9], [-67, -35.4], [-56, -45.9]], 2.07, true);
    street(context, [[55, -48.7], [70, -37.9], [95, -35.9], [143, -39.3], [208, -35.0]], 1.69, true);

    const random = sequence(426014);
    const masonry = [];
    const reflective = [];
    const rooftop = [];
    const roofTiles = [];
    const vegetation = [];
    const roadTraffic = [];
    const bakedRoofs = [];
    const stone = [0x716c63, 0x94877a, 0x687477, 0x7e7469, 0x847766, 0x9b9081, 0x67726e, 0x9a8d76];
    const glass = [0x48596e, 0x57646d, 0x536d76, 0x5a6874, 0x4c5867, 0x787970];
    const landscape = [0x50624c, 0x4b5b43, 0x687357, 0x3b5047, 0x62664f];
    const tiles = [0x5c5757, 0x624f47, 0x625956, 0x4d535a, 0x755650, 0x595860, 0x535b57];
    const parcel = ['#777060', '#7d7769', '#635c50', '#625f51', '#6c695a'];
    const districts = [];
    for (let row = 0; row < 5; row++) {
      for (let column = 0; column < 9; column++) {
        const angle = sample(-.14, .14, random) + (row === 3 ? -.07 : .02);
        districts.push({
          x: -195 + column * 48.5 + (row % 2 ? 3 : 0),
          z: -47 - row * 25.5,
          width: sample(43.7, 46.6, random), depth: sample(19.6, 22.4, random),
          cos: Math.cos(angle), sin: Math.sin(angle), angle, row, column
        });
      }
    }

    function putTree(district, x, z, scale) {
      const [px, pz] = localPosition(district, x, z);
      const [left, right] = citySides(pz);
      if (pz > bounds.near - .8 || pz < coast(px) + .55 || px < left + 1.7 || px > right - 1.7) return;
      const size = scale * sample(.72, 1.29, random);
      vegetation.push({ x: px, y: groundY + size * .71, z: pz, w: size, h: size * sample(.82, 1.4, random),
        d: size * sample(.84, 1.17, random), angle: sample(0, 3, random), color: select(landscape, random) });
    }

    function putBuilding(district, x, z, w, d, h, tower) {
      const [px, pz] = localPosition(district, x, z);
      const [left, right] = citySides(pz);
      if (pz > bounds.near - 2.3 || pz < coast(px) + 2.3 || px < left + w + 1 || px > right - w - 1) return;
      const color = select(tower ? glass : stone, random);
      const angle = district.angle;
      const body = { x: px, y: groundY + h * .5, z: pz, w, d, h, angle, color };
      (tower ? reflective : masonry).push(body);
      const residential = !tower && h < .91 && random() < (district.row < 2 ? .49 : .17);
      if (residential) {
        const roofHeight = Math.min(.27, (w + d) * .07);
        const tint = select(tiles, random);
        bakedRoofs.push({ ...body, color: tint, peaked: true });
        roofTiles.push({ ...body, y: groundY + h + roofHeight * .5, w: w * 1.08, d: d * 1.06, h: roofHeight,
          color: tint });
        return;
      }
      bakedRoofs.push(body);
      const terrace = tower && random() < .56;
      if (terrace) {
        const top = h * sample(.09, .23, random);
        reflective.push({ ...body, y: groundY + h + top * .5, w: w * .70, d: d * .70, h: top });
        if (random() < .24) rooftop.push({ ...body, y: groundY + h + top + .17, w: .045, d: .045, h: .34, color: 0x686775 });
      }
      if (!terrace && random() < (h > .72 ? .59 : .27)) {
        const [ox, oz] = localPosition(district, x + w * .19, z - d * .14);
        const top = Math.min(.16, h * .15);
        rooftop.push({ x: ox, y: groundY + h + top * .5, z: oz, w: w * .26, d: d * .33, h: top, angle,
          color: random() < .42 ? 0x64676a : 0x826f61 });
      }
    }

    for (const district of districts) {
      context.save();
      context.translate(district.x, district.z);
      context.rotate(district.angle);
      const halfWidth = district.width * .5;
      const halfDepth = district.depth * .5;
      const columns = 6 + (random() > .72 ? 1 : 0);
      const rows = 4;
      const xs = Array.from({ length: columns + 1 }, (_, i) => -halfWidth + i * district.width / columns + sample(-.54, .54, random));
      const zs = Array.from({ length: rows + 1 }, (_, i) => -halfDepth + i * district.depth / rows + sample(-.42, .42, random));
      district.streets = { xs, zs, parks: 0 };
      const commercial = Math.max(Math.exp(-(((district.x + 63) / 50) ** 2 + ((district.z + 106) / 33) ** 2)),
        .86 * Math.exp(-(((district.x - 72) / 43) ** 2 + ((district.z + 123) / 29) ** 2)));
      for (let row = 0; row < rows; row++) {
        for (let col = 0; col < columns; col++) {
          const x = xs[col] + .41;
          const z = zs[row] + .35;
          const w = xs[col + 1] - x - .41;
          const d = zs[row + 1] - z - .35;
          const waterfront = district.row === 4 && district.column === 6 && row < 2 && col > 1 && col < 5;
          const civicGreen = district.row === 2 && district.column === 3 && row > 0 && col < 2;
          const park = waterfront || civicGreen || random() < .11 + (district.row === 0 ? .12 : 0);
          if (park) district.streets.parks |= 1 << (row * columns + col);
          context.fillStyle = park ? select(['#58654d', '#4c5a43', '#626b51'], random) : select(parcel, random);
          context.fillRect(x, z, w, d);
          if (park) {
            street(context, [[x + w * .08, z + d * .2], [x + w * .68, z + d * .51], [x + w * .88, z + d * .83]], .10);
            if (waterfront || civicGreen) {
              // 留出连续绿地，不在岸线与航站楼之间填满相同的住宅格网。
              street(context, [[x + w * .05, z + d * .5], [x + w * .48, z + d * .5], [x + w * .97, z + d * .5]], .23);
              context.fillStyle = 'rgba(176,167,130,.66)';
              context.beginPath();
              context.ellipse(x + w * .48, z + d * .5, w * .17, d * .14, 0, 0, Math.PI * 2);
              context.fill();
            }
            for (let k = 0; k < (waterfront || civicGreen ? 17 : 10); k++) putTree(district, x + w * random(), z + d * random(), sample(.19, .45, random));
            continue;
          }
          const lots = commercial > .49 ? 3 : 2 + Math.floor(random() * 4);
          const twoRows = lots >= 4;
          for (let i = 0; i < lots; i++) {
            const count = Math.ceil(lots / (twoRows ? 2 : 1));
            const lotWidth = w / count;
            const lotDepth = d / (twoRows ? 2 : 1);
            const width = sample(.31, .78, random) * lotWidth;
            const depth = sample(.33, .67, random) * lotDepth;
            const localX = x + (i % count + sample(.38, .62, random)) * lotWidth;
            const localZ = z + (Math.floor(i / count) + sample(.41, .59, random)) * lotDepth;
            const taller = random() < commercial * .46;
            const house = .22 + sample(.14, .67, random) + (district.row === 0 ? 0 : commercial * .62);
            const height = taller ? sample(1.06, 2.45, random) + commercial * sample(.82, 3.25, random) : house;
            putBuilding(district, localX, localZ, width, depth, height, taller || random() < commercial * .31);
          }
          if (random() < .55) putTree(district, x + w * .11, z + d * .12, .21);
        }
      }
      xs.forEach((x, i) => street(context, [[x, zs[0]], [x, zs.at(-1)]], i % 3 === 0 ? .50 : .30, i % 3 === 0));
      zs.forEach((z, i) => street(context, [[xs[0], z], [xs.at(-1), z]], i % 2 === 0 ? .48 : .32, i % 2 === 0));
      for (let i = 0; i < 12; i++) {
        const lane = select(zs, random);
        const [x, z] = localPosition(district, sample(xs[0], xs.at(-1), random), lane + .11);
        if (z > bounds.near || z < coast(x) + 2) continue;
        roadTraffic.push({ x, y: groundY + .022, z, w: sample(.068, .16, random), h: .033, d: .038, angle: district.angle,
          color: select([0x8f887b, 0x4e575d, 0x6c5150, 0xa1a09a], random) });
      }
      context.restore();
    }

    // 主干路跨区相接，地表图与极高档的路面细纹共用道路坐标。
    const crossTown = [-60.0, -85.7, -111.6, -137.8].map(z => ({ width: .85,
      points: [[-218, z + 1.8], [-115, z - 1.3], [0, z + .55], [104, z - .9], [218, z + 1.1]] }));
    const toShore = [-168, -118, -71, -22, 28, 77, 126, 174].map(x => {
      const access = x === -71 ? airportRoads[0] : x === 77 ? airportRoads[1] : [[x - 1.6, -35]];
      return { points: [...access, [x + .64,-66], [x - .80,-104], [x + 1.5,-156]], width: access.length > 1 ? 1.86 : .70 };
    });
    for (const road of [...crossTown, ...toShore]) street(context, road.points, road.width, true);
    const shoreline = [];
    for (let x = bounds.left; x <= bounds.right; x += 3.4) shoreline.push([x, coast(x) + .22]);
    street(context, shoreline, .37);
    const shoreAvenue = shoreline.map(([x, z]) => [x, z + 3.6]);
    street(context, shoreAvenue, .76, true);
    group.userData.mapRoads = () => [...crossTown, ...toShore, { points: shoreAvenue, width: .76 }];
    group.userData.mapStreetGrids = () => districts;
    group.userData.roadFitsLand = (x, z) => {
      const [minX, maxX] = citySides(z);
      return x > minX + 1 && x < maxX - 1 && z > coast(x) + 1.65 && z < bounds.near - .7;
    };
    for (let i = 0; i < 400; i++) {
      const x = sample(bounds.left, bounds.right, random);
      const z = coast(x) + sample(.75, 2.98, random);
      putTree({ x: 0, z: 0, sin: 0, cos: 1 }, x, z, sample(.18, .36, random));
    }
    const cityTrees = vegetation.filter(clearOfAirportRoad);
    group.userData.mapTraffic = () => roadTraffic;
    bakeCityDetails(context, bakedRoofs.filter(clearOfAirportRoad), cityTrees, roadTraffic);

    const standard = color => new T.MeshStandardMaterial({ color, roughness: .92, envMapIntensity: .47 });
    const cube = new T.BoxGeometry(1, 1, 1);
    // 高楼的可见距离大于低层建筑，远处街道和屋顶由地表图持续提供。
    const byHeight = (a, b) => b.h - a.h;
    const atlas = buildingAtlas(T, 128, 1);
    const close = { closeFacade: { value: atlas }, facadeRange: { value: 1 }, facadeBlend: { value: 0 } };
    const glassPaint = towerMaterial(T);
    const batch = (name, geometry, material, items) => ({ name, geometry, material, items: items.sort(byHeight) });
    manageDetail(T, group, [
      batch('城区住宅与商业楼', cube, buildingMaterial(T, atlas, close), masonry.filter(clearOfAirportRoad)),
      batch('沿岸玻璃立面与高层', cube, glassPaint, reflective.filter(clearOfAirportRoad)),
      batch('屋顶机房', cube, standard(0xffffff), rooftop.filter(clearOfAirportRoad)),
      batch('低层街区瓦屋面', pitchedRoof(T), buildingMaterial(T, atlas, close, true), roofTiles.filter(clearOfAirportRoad)),
      batch('城区树冠', new T.IcosahedronGeometry(1, quality.foliage ? 1 : 0), standard(0xffffff), cityTrees),
    ], shorelineDetail, close, atlas, registerSurface);

    // 楼体、瓦屋面、机房和树冠按同一太阳方位投影，墙脚另加一圈接触暗部。
    const casters = [...masonry, ...reflective, ...roofTiles, ...rooftop].filter(clearOfAirportRoad)
      .map(({ x, z, w, d, h, angle }) => ({ x, z, w, d, h, angle }));
    for (const { x, z, w, d, h } of cityTrees) casters.push({ x, z, w: w * .78, d: d * .78, h: h * .9, angle: 0 });
    const groundShade = window.AirshowShade?.attach(base.material, {
      mask: shadeLayer(T, casters, canvas),
      detail: quality.detail ? rockMap : null,
      detailScale: [(bounds.right - bounds.left) / 6.5, (bounds.near - bounds.far) / 6.5],
      detailRange: [26, 170],
      detailStrength: .58,
      key: 'city-land',
    });
    group.userData.mapGround = () => ({ bounds, shade: groundShade?.uniforms });
    group.userData.setSky = (r, g, b) => {
      glassPaint.userData.sky.value.set(r, g, b);
    };
    return group;
  };
})();
