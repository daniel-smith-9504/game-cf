(() => {
  'use strict';

  const apronLinks = [-55.8, 57.3];

  function sequence(seed) {
    return () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }

  function canvasTexture(T, width, height, draw) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    draw(canvas.getContext('2d'), width, height);
    const texture = new T.CanvasTexture(canvas);
    texture.colorSpace = T.SRGBColorSpace;
    texture.anisotropy = 8;
    return texture;
  }

  // 道面的大色块和标线使用整块图集，细颗粒先在小块上生成再平铺。
  function aggregateTile(context, colors, variation, seed) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 128;
    const tile = canvas.getContext('2d');
    const pixels = tile.createImageData(canvas.width, canvas.height);
    const random = sequence(seed);
    for (let i = 0; i < pixels.data.length; i += 4) {
      const density = (random() - .5) * variation;
      for (let c = 0; c < 3; c++) pixels.data[i + c] = colors[c] + density;
      pixels.data[i + 3] = 255;
    }
    tile.putImageData(pixels, 0, 0);
    return context.createPattern(canvas, 'repeat');
  }

  function groundPhoto(T, material, repeat, strength, grass = false, runway = false) {
    const uniforms = {
      airportPhoto: { value: material.map }, airportRepeat: { value: new T.Vector2(...repeat) },
      airportPhotoRange: { value: 1 }, airportPhotoStrength: { value: 0 },
    };
    material.customProgramCacheKey = () => grass ? 'airport-grass-photo' : 'airport-pavement-photo';
    material.onBeforeCompile = shader => {
      Object.assign(shader.uniforms, uniforms);
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>
          uniform sampler2D airportPhoto;
          uniform vec2 airportRepeat;
          uniform float airportPhotoRange, airportPhotoStrength;`)
        .replace('#include <map_fragment>', `
          float airportDistance = length(vViewPosition);
          float airportMip = 1.3 * smoothstep(35.0, 200.0, airportDistance);
          vec4 groundColor = texture2D(map, vMapUv, airportMip);
          diffuseColor *= groundColor;
          float airportDetail = airportPhotoStrength * (1.0-smoothstep(airportPhotoRange*.30,airportPhotoRange,airportDistance));
          ${grass ? 'airportDetail *= smoothstep(.024,.068,groundColor.g-groundColor.b);' : ''}
          if (airportDetail > .004) {
            float grain = texture2D(airportPhoto, vMapUv * airportRepeat).r;
            diffuseColor.rgb *= 1.0 + (grain - .5) * ${Number(strength).toFixed(2)} * airportDetail;
          }`)
        .replace('#include <normal_fragment_maps>', `
          if (airportDetail > .004) {
            #include <normal_fragment_maps>
            normal = normalize(mix(nonPerturbedNormal, normal, airportDetail));
          }`);
    };
    const photoTexture = image => {
      const texture = new T.Texture(image);
      texture.wrapS = texture.wrapT = T.RepeatWrapping;
      texture.anisotropy = Math.min(8, window.AirshowQuality.settings.anisotropy);
      texture.needsUpdate = true;
      return texture;
    };
    function runwayNormal(image) {
      material.normalMap = photoTexture(image);
      material.normalMap.repeat.set(repeat[0], repeat[1]);
      material.normalScale.set(.29, .29);
    }
    if (runway && window.AirshowQuality.settings.detail) {
      // 异步加载前后都保留法线贴图槽，首次看到跑道时无需再编译材质。
      const neutral = document.createElement('canvas');
      neutral.width = neutral.height = 1;
      const context = neutral.getContext('2d');
      context.fillStyle = '#8080ff';
      context.fillRect(0, 0, 1, 1);
      runwayNormal(neutral);
    }
    material.userData.photo = {
      setImage(image, normal) {
        if (!image) return;
        uniforms.airportPhoto.value = photoTexture(image);
        if (normal) {
          const placeholder = material.normalMap;
          runwayNormal(normal);
          if (placeholder) placeholder.dispose();
          else material.needsUpdate = true;
        }
      },
      setView(range, amount) {
        uniforms.airportPhotoRange.value = Math.max(1, range);
        uniforms.airportPhotoStrength.value = uniforms.airportPhoto.value !== material.map ? amount : 0;
      },
    };
    return material;
  }

  const bayX = index => -83 + index * 11.6;
  const frontExhibitZ = .64, rearExhibitZ = 11.05;
  const exhibitionAircraft = [
    [0, frontExhibitZ, .14, .91, 2], [4, frontExhibitZ, -.10, .87, 0], [5, frontExhibitZ, .12, 1, 1],
    [8, frontExhibitZ, -.08, .98, 1], [10, frontExhibitZ, -.13, .96, 2], [11, frontExhibitZ, .09, .81, 0],
    [15, frontExhibitZ, .10, .86, 1],
    [2, rearExhibitZ, -.17, .96, 1], [4, rearExhibitZ, .17, 1.06, 2], [7, rearExhibitZ, .09, 1.13, 0, 'transport'],
    [9, rearExhibitZ, -.14, .93, 2], [12, rearExhibitZ, .13, 1.08, 0, 'transport'], [15, rearExhibitZ, -.11, .85, 2],
  ];
  const groundBays = [
    [1, 1.16, -.07, 'armored'], [2, 1.16, -.08, 'tank'], [3, 1.16, -.10, 'radar'], [6, 1.16, .09, 'carrier'],
    [9, 1.16, -.08, 'radar'], [12, 1.16, .11, 'carrier'], [13, 1.16, .08, 'tank'], [14, 1.16, .07, 'armored'],
    [1, rearExhibitZ, .08, 'radar'], [5, rearExhibitZ, -.06, 'armored'],
    [10, rearExhibitZ, .10, 'carrier'], [13, rearExhibitZ, -.09, 'tank'],
  ];
  const exhibitionTents = [-79, -34.8, -9.5, 9.8, 27, 72, 83];
  const exhibitionHalls = [[-54, 20.4], [48, 21.8]];

  // 机场构筑物的投影和接触暗部烘进一张遮罩，贴地覆盖机坪、跑道、道路和草地。
  function shadeMask(T, bounds, casters, width) {
    const [left, near, span, depth] = bounds;
    const height = Math.max(32, Math.round(width * depth / span));
    const sharp = document.createElement('canvas');
    sharp.width = width;
    sharp.height = height;
    const paint = sharp.getContext('2d');
    paint.setTransform(width / span, 0, 0, height / depth, -left * width / span, -near * height / depth);
    paint.fillStyle = 'rgba(255,255,255,.42)';
    for (const { x, z, w, d, angle = 0 } of casters) {
      paint.save();
      paint.translate(x, z);
      paint.rotate(angle);
      paint.fillRect(-w * .5 - .2, -d * .5 - .2, w + .4, d + .4);
      paint.restore();
    }
    paint.fillStyle = '#fff';
    for (const { x, z, w, d, h, angle = 0 } of casters) {
      const [dx, dz] = window.AirshowShade.project(h);
      const steps = Math.min(10, Math.max(1, Math.ceil(Math.hypot(dx, dz) / Math.max(.15, Math.min(w, d)))));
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
    const radius = (window.AirshowQuality?.settings.shadeBlur || 1.6) * width / 1024;
    if ('filter' in blur) blur.filter = `blur(${radius.toFixed(2)}px)`;
    blur.drawImage(sharp, 0, 0);
    sharp.width = sharp.height = 0;
    const map = new T.CanvasTexture(soft);
    map.anisotropy = 4;
    return map;
  }

  function pavement(T, bounds, kind) {
    const [left, near, width, depth] = bounds;
    const asphalt = kind === 'runway';
    const tileSize = asphalt ? 1.65 : 1.28;
    // 跑道横向保留 256 像素，滑跑时标线和补铺边缘仍然清晰。低档减半，省显存。
    const quality = window.AirshowQuality.settings;
    const span = quality.atlas >= 4096 ? 2048 : quality.airportDetail ? 1024 : 512;
    // 边线和接缝随跑道延伸，纵向纹理相应增加画布像素。
    const texture = canvasTexture(T, asphalt ? span * 2 : span, asphalt ? span / 8 : span / 4, (context, w, h) => {
      const rand = sequence(asphalt ? 8311 : 1147);
      context.fillStyle = asphalt
        ? aggregateTile(context, [83, 85, 89], 27, 583)
        : aggregateTile(context, [130, 128, 119], 17, 1917);
      context.fillRect(0, 0, w, h);
      context.setTransform(w / width, 0, 0, h / depth, -left * w / width, -near * h / depth);
      const line = (points, ink, weight) => {
        context.strokeStyle = ink;
        context.lineWidth = weight;
        context.beginPath();
        points.forEach(([x, z], i) => i ? context.lineTo(x, z) : context.moveTo(x, z));
        context.stroke();
      };
      if (asphalt) {
        const { runway } = window.AirshowFlight;
        const halfLength = runway.length / 2;
        const shoulder = context.createLinearGradient(0, near, 0, near + depth);
        shoulder.addColorStop(0, 'rgba(35,42,48,.58)');
        shoulder.addColorStop(.13, 'rgba(35,42,48,.07)');
        shoulder.addColorStop(.34, 'rgba(35,42,48,0)');
        shoulder.addColorStop(.69, 'rgba(35,42,48,0)');
        shoulder.addColorStop(.90, 'rgba(35,42,48,.08)');
        shoulder.addColorStop(1, 'rgba(34,40,44,.52)');
        context.fillStyle = shoulder;
        context.fillRect(left, near, width, depth);
        // 中段补铺和两端反复触地留下不同深浅的沥青条带。
        for (const [x, run, z, span] of [[-halfLength, 54, -18.25, 5.20], [-halfLength * .40, 35, -17.29, 3.12],
          [halfLength * .10, 61, -18.39, 5.53], [halfLength - 39, 39, -17.87, 4.61]]) {
          const repair = context.createLinearGradient(x, 0, x + run, 0);
          repair.addColorStop(0, 'rgba(37,44,51,0)');
          repair.addColorStop(.18, 'rgba(37,44,51,.24)');
          repair.addColorStop(.83, 'rgba(37,44,51,.24)');
          repair.addColorStop(1, 'rgba(37,44,51,0)');
          context.fillStyle = repair;
          context.fillRect(x, z, run, span);
        }
        for (let i = 0; i < 420; i++) {
          const end = i % 2 ? -1 : 1;
          const x = end * (halfLength - 54 + rand() * 44);
          const z = runway.z + (i % 4 < 2 ? -.65 : .65) + (rand() - .5) * 1.22;
          line([[x, z], [x + end * (1.1 + rand() * 4.8), z + (rand() - .5) * .12]], `rgba(25,28,33,${.055 + rand() * .14})`, .037 + rand() * .073);
        }
        // 沿道面绘制浅深交替的铺装接缝，滑跑时可直接看到近地景物掠过。
        // 复用跑道贴图，标线仍在上层，避免新增共面网格。
        const seamRandom = sequence(9073);
        for (let x = -halfLength + 6; x < halfLength - 6; x += .78 + seamRandom() * .45) {
          const skew = (seamRandom() - .5) * .17;
          line([[x, -20.16], [x + skew, -11.10]], 'rgba(37,42,48,.29)', .108);
          line([[x + .15, -20.16], [x + skew + .15, -11.10]], 'rgba(134,131,120,.20)', .075);
        }
        const edge = runway.width / 2 - .29;
        const chalk = 'rgba(242,240,222,.94)';
        context.fillStyle = 'rgba(34,39,45,.34)';
        context.fillRect(left, near, width, runway.shoulder + .19);
        context.fillRect(left, near + depth - runway.shoulder - .19, width, runway.shoulder + .19);
        for (const side of [-1, 1]) {
          const z = runway.z + side * edge;
          line([[-runway.threshold, z], [runway.threshold, z]], chalk, .128);
        }
        const dashCount = Math.floor((halfLength - 26) / 5.6);
        for (let index = -dashCount; index <= dashCount; index++) {
          const x = index * 5.6;
          line([[x - 1.55, runway.z], [x + 1.55, runway.z]], chalk, .15);
        }
        for (const end of [-1, 1]) {
          const station = inset => end * (halfLength - inset);
          const stopwayX = end < 0 ? left : halfLength;
          context.fillStyle = 'rgba(40,47,53,.52)';
          context.fillRect(stopwayX, near, runway.stopway, depth);
          for (const distance of [2.0, 5.2]) {
            const tip = end * (halfLength + distance);
            const back = tip + end * 1.85;
            line([[back, runway.z - 2.74], [tip, runway.z], [back, runway.z + 2.74]], 'rgba(237,181,87,.94)', .24);
          }
          for (const side of [-1, 1]) {
            for (let i = 0; i < 4; i++) {
              const z = runway.z + side * (.75 + i * .99);
              line([[station(9.2), z], [station(2.82), z]], chalk, .43);
            }
            const z = runway.z + side * 2.28;
            line([[station(35.1), z], [station(26.6), z]], chalk, .72);
            for (const inset of [46.7, 54.2]) {
              line([[station(inset), z - .20], [station(inset - 3.18), z - .20]], chalk, .23);
              line([[station(inset), z + .20], [station(inset - 3.18), z + .20]], chalk, .23);
            }
          }
          context.save();
          context.translate(station(15.1), runway.z);
          context.rotate(end > 0 ? -Math.PI / 2 : Math.PI / 2);
          context.scale(1, 2.06);
          context.font = 'bold 2.35px Arial, sans-serif';
          context.textAlign = 'center';
          context.textBaseline = 'middle';
          context.fillStyle = chalk;
          context.fillText(end === 1 ? '27' : '09', 0, .04);
          context.restore();
        }
      } else {
        for (let row = 0; row < 12; row++) for (let column = 0; column < 62; column++) {
          const x = left + column * 3.06 + (row % 2) * 1.53, z = near + row * 2.9;
          const tint = .66 + Math.sin(column * .13 + row * .36) * .34;
          context.fillStyle = rand() < .52 ? `rgba(57,60,54,${rand() * .13 * tint})` : `rgba(194,184,158,${rand() * .11 * tint})`;
          context.fillRect(x, z, 3.044, 2.87);
          line([[x, z], [x + 3.06, z], [x + 3.06, z + 2.9]], 'rgba(47,51,48,.47)', .037);
          line([[x + .10, z + .09], [x + 2.96, z + .09]], 'rgba(199,187,158,.21)', .031);
          if (rand() < .35) {
            const p = x + rand() * 2.7, q = z + rand() * 2.7;
            line([[p, q], [p + .4, q - .03], [p + .6, q + .14], [p + .92, q + .10]], 'rgba(62,53,48,.36)', .013);
          }
        }
        // 滑行车道、机位脚下与排水沟调成不同材质色，远看也能识别分区。
        context.fillStyle = 'rgba(48,53,56,.16)';
        context.fillRect(left, -7.9, width, 3.3);
        context.fillStyle = 'rgba(167,161,137,.13)';
        context.fillRect(left, -1.06, width, 5.9);
        for (let x = -90; x < 92; x += 5.2) {
          line([[x, 9.34], [x + 1.23, 9.34]], 'rgba(43,49,48,.40)', .098);
          line([[x, 9.46], [x + 1.23, 9.46]], 'rgba(165,169,148,.26)', .06);
        }
        for (const z of [-6.28, 17.30]) line([[-91, z], [91, z]], 'rgba(210,167,77,.88)', .086);
        // 展馆前的消防通道、步行线与机位标线分色，避免在俯视图里混为一块灰地。
        for (const [x, hallWidth] of exhibitionHalls) {
          context.fillStyle = 'rgba(151,153,137,.36)';
          context.fillRect(x - 13, 13.8, 26, 7.9);
          const canopy = context.createLinearGradient(0, 18.3, 0, 22.5);
          canopy.addColorStop(0, 'rgba(31,39,44,0)');
          canopy.addColorStop(.42, 'rgba(31,39,44,.12)');
          canopy.addColorStop(1, 'rgba(31,39,44,.42)');
          context.fillStyle = canopy;
          context.fillRect(x - hallWidth / 2 - .45, 18.3, hallWidth + .9, 4.2);
          line([[x - 13.3, 17.6], [x + 13.3, 17.6]], 'rgba(213,157,70,.78)', .13);
          for (let i = -6; i <= 6; i++) {
            const mark = x + i * .71;
            line([[mark, 15.36], [mark, 16.88]], 'rgba(216,220,202,.76)', .23);
          }
        }
        for (let index = 0; index <= 15; index++) {
          const x = bayX(index);
          context.beginPath();
          context.moveTo(x - 3.2, 4.1); context.lineTo(x - 3.2, -1.2); context.quadraticCurveTo(x - 3.2, -2.2, x - 2.15, -2.2);
          context.lineTo(x + 2.15, -2.2); context.quadraticCurveTo(x + 3.2, -2.2, x + 3.2, -1.2); context.lineTo(x + 3.2, 4.1);
          context.strokeStyle = 'rgba(220,215,181,.54)';
          context.lineWidth = .062;
          context.stroke();
          line([[x, -5.5], [x, .64], [x - .76, .64]], 'rgba(232,185,81,.90)', .085);
          context.font = 'bold .49px Arial, sans-serif';
          context.fillStyle = 'rgba(218,217,187,.69)';
          context.textAlign = 'center';
          context.fillText(String(index + 1).padStart(2, '0'), x, 1.35);
        }
        // 第二排用稍冷的展位底色，两排之间留出连续的参观通道。
        const rearBays = new Set([...exhibitionAircraft, ...groundBays]
          .filter(([, z]) => z === rearExhibitZ).map(([index]) => index));
        for (const index of rearBays) {
          const x = bayX(index), z = rearExhibitZ;
          const left = x - 3.2, right = x + (index === 15 ? 2.6 : 3.2);
          context.fillStyle = 'rgba(94,125,133,.26)';
          context.fillRect(left, z - 2.85, right - left, 5.7);
          line([[left, z - 1.7], [left, z - 2.85], [right, z - 2.85], [right, z - 1.7]], 'rgba(222,222,201,.72)', .105);
          line([[left, z + 1.8], [left, z + 2.85], [right, z + 2.85], [right, z + 1.8]], 'rgba(222,222,201,.55)', .095);
          line([[x, z - 2.48], [x, z - 1.78]], 'rgba(232,185,81,.78)', .11);
        }
        context.fillStyle = 'rgba(87,122,132,.27)';
        context.fillRect(-90.8, 5.8, 182.0, 1.5);
        for (const z of [5.8, 7.3]) line([[-90.8, z], [91.2, z]], 'rgba(205,220,217,.56)', .075);
        for (let x = -89.5; x < 90; x += 4.6) {
          line([[x, 6.55], [x + 1.24, 6.55]], 'rgba(221,227,212,.56)', .09);
        }
        // 展机轮下与机翼阴面的接触层直接进机坪图集，停放构图有重量感。
        for (const [index, z, yaw, size] of exhibitionAircraft) {
          context.save();
          context.translate(bayX(index), z);
          context.rotate(-yaw);
          context.scale(size, size);
          for (const [x, z, w, d] of [[.13, .2, .96, 2.44], [.14, 1.15, 2.94, .62]]) {
            context.save();
            context.translate(x, z);
            context.scale(w, d);
            const shade = context.createRadialGradient(0, 0, 0, 0, 0, 1);
            shade.addColorStop(0, 'rgba(27,32,35,.47)');
            shade.addColorStop(.56, 'rgba(34,40,43,.29)');
            shade.addColorStop(1, 'transparent');
            context.fillStyle = shade;
            context.fillRect(-1, -1, 2, 2);
            context.restore();
          }
          context.restore();
        }
        for (let i = 0; i < 470; i++) {
          const x = -92 + rand() * 184, z = -9.8 + rand() * 31;
          line([[x, z], [x + rand() * .72, z + (rand() - .5) * .15]], `rgba(36,40,44,${rand() * .21})`, .02 + rand() * .024);
        }
      }
    });
    // 机坪仍过渡到草地，跑道主体和两端防吹坪保持不透明，标线和灯基座不会浮在草上。
    if (!asphalt) {
      const canvas = texture.image;
      const context = canvas.getContext('2d');
      context.setTransform(1, 0, 0, 1, 0, 0);
      context.globalCompositeOperation = 'destination-out';
      const feather = (x0, y0, x1, y1, w, h) => {
        const gradient = context.createLinearGradient(x0, y0, x1, y1);
        gradient.addColorStop(0, 'rgba(0,0,0,1)');
        gradient.addColorStop(1, 'rgba(0,0,0,0)');
        context.fillStyle = gradient;
        context.fillRect(Math.min(x0, x1), Math.min(y0, y1), Math.max(1, w), Math.max(1, h));
      };
      const fx = Math.max(3, 7 / width * canvas.width);
      const fy = Math.max(3, 5 / depth * canvas.height);
      feather(0, 0, fx, 0, fx, canvas.height);
      feather(canvas.width, 0, canvas.width - fx, 0, fx, canvas.height);
      feather(0, 0, 0, fy, canvas.width, fy);
      feather(0, canvas.height, 0, canvas.height - fy, canvas.width, fy);
      context.globalCompositeOperation = 'source-over';
      texture.needsUpdate = true;
    }
    const surface = new T.MeshStandardMaterial({ map: texture, roughness: asphalt ? .88 : .92, color: asphalt ? 0xd9dce1 : 0xd8d9d8, envMapIntensity: .28, transparent: !asphalt });
    return groundPhoto(T, surface, [width / tileSize, depth / tileSize], asphalt ? .67 : .53, false, asphalt);
  }

  // 调蓄水塘布置在跑道外侧，延伸段及防吹坪下方保留连续地坪。
  const airportPools = [[162, 9, 26, 13, .26], [169, 37, 29, 11, .18], [218, 17, 23, 9, -.16], [-166, 40, 26, 12, -.29]];
  const meadowBounds = { left: -329, near: -181, width: 659, depth: 350 };
  const serviceRoads = [
    [[-88.5,20],[-88.5,44],[-84,48.7],[-57,49.6],[-18,47.5],[18,47.5],[51,49.6],[81,48.7],[85.5,44],[85.5,20]],
    [[.5,47.5],[.5,56],[-3,58.4],[-3,63],[4,63],[4,58.4],[.5,56]],
  ];

  // 机坪与道路保持平整，外围草地仅保留轻微起伏。
  function apronFalloff(T, x, z) {
    return T.MathUtils.smoothstep(Math.max(Math.abs(x) / 121, Math.abs(z - 5) / 42), 1.02, 1.45);
  }

  function meadow(T, airportRoads, waterLevel) {
    const quality = window.AirshowQuality?.settings;
    const meadowWidth = quality?.meadow || 1536;
    const map = canvasTexture(T, meadowWidth, meadowWidth / 2, (context, width, height) => {
      const random = sequence(11476);
      context.fillStyle = aggregateTile(context, [153, 157, 133], 20, 8672);
      context.fillRect(0, 0, width, height);
      const earth = context.createLinearGradient(0, 0, width, height);
      earth.addColorStop(0, 'rgba(95,121,109,.23)');
      earth.addColorStop(.46, 'rgba(183,175,128,.27)');
      earth.addColorStop(.73, 'rgba(129,150,115,.29)');
      earth.addColorStop(1, 'rgba(95,117,104,.24)');
      context.fillStyle = earth;
      context.fillRect(0, 0, width, height);
      const { left, near, width: worldWidth, depth } = meadowBounds;
      context.setTransform(width / worldWidth, 0, 0, height / depth, -left * width / worldWidth, -near * height / depth);
      // 割草纹顺着跑道铺开，外围植被保持不规则色块。
      const runwayHalf = window.AirshowFlight.runway.length * .5;
      for (const [x, z, span, band] of [[-runwayHalf, -10.7, runwayHalf * 2, 19],
        [-runwayHalf + 4, -37.6, runwayHalf * 2 - 8, 17], [-122, 24.6, 249, 62]]) {
        context.fillStyle = 'rgba(158,166,106,.25)';
        context.fillRect(x, z, span, band);
        for (let stripe = 0; stripe < band; stripe += 2.55) {
          const grass = context.createLinearGradient(x, 0, x + span, 0);
          const tint = stripe % 5.1 > 2 ? 'rgba(177,184,119,.34)' : 'rgba(71,110,68,.37)';
          grass.addColorStop(0, 'transparent');
          grass.addColorStop(.06, tint);
          grass.addColorStop(.94, tint);
          grass.addColorStop(1, 'transparent');
          context.fillStyle = grass;
          context.fillRect(x, z + stripe, span, Math.min(2.46, band - stripe));
        }
      }
      for (let index = 0; index < 62; index++) {
        const x = left + worldWidth * random(), z = near + depth * random(), span = 12 + random() * 46;
        const patch = context.createRadialGradient(x, z, 0, x, z, span);
        patch.addColorStop(0, index % 2 ? 'rgba(149,132,95,.24)' : 'rgba(57,88,67,.25)');
        patch.addColorStop(1, 'transparent');
        context.fillStyle = patch;
        context.fillRect(x - span, z - span, 2 * span, 2 * span);
      }
      for (const [x, z, width, depth, bend] of airportPools) {
        context.save();
        context.transform(width, width * bend, 0, depth, x, z);
        const marsh = context.createRadialGradient(0, 0, .56, 0, 0, 1.32);
        marsh.addColorStop(0, 'rgba(89,117,110,.48)');
        marsh.addColorStop(.56, 'rgba(83,109,79,.56)');
        marsh.addColorStop(.83, 'rgba(154,146,104,.29)');
        marsh.addColorStop(1, 'transparent');
        context.fillStyle = marsh;
        context.fillRect(-1.32, -1.32, 2.64, 2.64);
        context.restore();
      }
      // 环场路与进场道路贴在地表图集上，起伏处也能连续，不会被缓坡盖住。
      for (const [i, road] of [...serviceRoads, ...airportRoads].entries()) {
        context.beginPath();
        road.forEach(([x, z], index) => index ? context.lineTo(x, z) : context.moveTo(x, z));
        context.lineJoin = context.lineCap = 'round';
        context.lineWidth = i === 0 ? 3.30 : 2.35;
        context.strokeStyle = '#777b6c';
        context.stroke();
        context.lineWidth -= .49;
        context.strokeStyle = '#525957';
        context.stroke();
        context.lineWidth = .19;
        context.strokeStyle = 'rgba(215,207,167,.78)';
        context.setLineDash([.94,.83]);
        context.stroke();
        context.setLineDash([]);
      }
    });
    const surface = new T.MeshStandardMaterial({ map, vertexColors: true, side: T.DoubleSide, roughness: .99,
      clippingPlanes: [new T.Plane(new T.Vector3(0, 1, 0), -waterLevel)] });
    return groundPhoto(T, surface, [248, 132], 1.18, true);
  }

  function paintShallows(T, outline, mainland) {
    const width = 512;
    const height = 256;
    const bounds = new T.Vector4(-382, -237, 772, 442);
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    context.fillStyle = '#000';
    context.fillRect(0, 0, width, height);
    context.setTransform(width / bounds.z, 0, 0, height / bounds.w, -bounds.x * width / bounds.z, -bounds.y * height / bounds.w);
    context.beginPath();
    outline.forEach(({x,z}, index) => index ? context.lineTo(x,z) : context.moveTo(x,z));
    context.closePath();
    if (mainland?.length) {
      mainland.forEach(([x,z], index) => index ? context.lineTo(x,z) : context.moveTo(x,z));
    }
    context.lineJoin = context.lineCap = 'round';
    // 多次轻量绘制生成连续岸线距离，海面用统一片元混合水色与浪纹。
    for (let i = 0; i < 18; i++) {
      context.lineWidth = 38 - i * 2;
      const shade = Math.round(T.MathUtils.smoothstep(i / 17, 0, 1) * 232);
      context.strokeStyle = `rgb(${shade},${shade},${shade})`;
      context.stroke();
    }
    const map = new T.CanvasTexture(canvas);
    map.flipY = false;
    map.anisotropy = 2;
    return { map, bounds };
  }

  // 端墙、正门与屋面共用一张图集，接缝和卷帘细节无需额外模型。
  function exhibitionSkin(T) {
    const map = canvasTexture(T, 1024, 256, context => {
      const random = sequence(41876);
      const metal = context.createLinearGradient(0, 0, 0, 192);
      metal.addColorStop(0, '#92a5a9');
      metal.addColorStop(.14, '#718892');
      metal.addColorStop(.56, '#5e767f');
      metal.addColorStop(1, '#869496');
      context.fillStyle = metal;
      context.fillRect(0, 0, 1024, 256);
      for (let x = 1; x < 1024; x += 13) {
        context.fillStyle = 'rgba(24,43,56,.28)';
        context.fillRect(x, 0, 1, 192);
        context.fillStyle = 'rgba(216,221,217,.17)';
        context.fillRect(x + 1, 0, 1, 192);
      }
      context.fillStyle = '#4c6775';
      context.fillRect(0, 9, 768, 27);
      context.fillStyle = '#cbd2c6';
      context.font = 'bold 17px sans-serif';
      context.textAlign = 'center';
      context.fillText('航空装备展棚', 384, 29);
      context.fillStyle = '#b5b9a6';
      context.fillRect(0, 178, 1024, 14);
      for (let section = 0; section < 4; section++) {
        const x = section * 188 + 27;
        context.fillStyle = '#3f5461';
        context.fillRect(x - 5, 52, 161, 125);
        const door = context.createLinearGradient(0, 54, 0, 176);
        door.addColorStop(0, '#5b727e');
        door.addColorStop(.26, '#778e97');
        door.addColorStop(1, '#626e73');
        context.fillStyle = door;
        context.fillRect(x, 57, 151, 119);
        for (let y = 62; y < 177; y += 7) {
          context.fillStyle = 'rgba(26,43,53,.33)';
          context.fillRect(x, y, 151, 1);
          context.fillStyle = 'rgba(184,207,214,.14)';
          context.fillRect(x, y + 1, 151, 1);
        }
        context.fillStyle = '#486173';
        context.fillRect(x + 2, 79, 147, 16);
        for (let col = 0; col < 5; col++) {
          context.fillStyle = col % 2 ? '#8aa6b2' : '#718c9c';
          context.fillRect(x + 6 + col * 28, 81, 23, 11);
        }
        context.fillStyle = '#d4cfad';
        context.fillRect(x - 5, 158, 3, 18);
        context.fillRect(x + 151, 158, 4, 18);
      }
      context.fillStyle = '#485d68';
      context.fillRect(785, 66, 222, 28);
      for (let x = 795; x < 998; x += 32) {
        context.fillStyle = '#819da9';
        context.fillRect(x, 70, 24, 19);
      }
      context.fillStyle = '#596a75';
      context.fillRect(0, 192, 1024, 64);
      for (let x = 0; x < 1024; x += 15) {
        context.fillStyle = random() < .4 ? '#6e8189' : '#637680';
        context.fillRect(x + 1, 192, 14, 64);
        context.fillStyle = '#81959c';
        context.fillRect(x + 1, 192, 2, 64);
      }
      for (const y of [209, 231, 248]) {
        context.fillStyle = 'rgba(26,38,47,.26)';
        context.fillRect(0, y, 1024, 2);
      }
    });
    const geometry = new T.BoxGeometry(1, 1, 1);
    const uv = geometry.getAttribute('uv');
    const facade = [0, 0, 768, 192], roof = [0, 192, 768, 64], endWall = [768, 0, 256, 192];
    [endWall, endWall, roof, roof, facade, facade].forEach(([x, y, w, h], face) => {
      for (let corner = 0; corner < 4; corner++) {
        const index = face * 4 + corner;
        uv.setXY(index, (x + 2 + uv.getX(index) * (w - 4)) / map.image.width,
          1 - (y + 2 + (1 - uv.getY(index)) * (h - 4)) / map.image.height);
      }
    });
    const gable = new T.BufferGeometry();
    gable.setAttribute('position', new T.Float32BufferAttribute([-.5, 0, 0, .5, 0, 0, 0, 1, 0], 3));
    gable.setAttribute('uv', new T.Float32BufferAttribute([.76, .66, .99, .66, .875, .96], 2));
    gable.computeVertexNormals();
    return { geometry, gable, material: new T.MeshStandardMaterial({ map, roughness: .83, metalness: .10, envMapIntensity: .27 }) };
  }

  // 由连续岸线而非矩形平面生成机场地形。内圈保护机坪与街道的标高，外圈自然下沉入海。
  function airportGround(T, mainland, waterLevel, airportRoads) {
    const outline = [
      [-274, -111], [-241, -140], [-221, -158], [-194, -162], [-169, -155], [-118, -135], [-61, -139],
      [7, -148], [56, -135], [111, -131], [166, -145], [193, -155], [226, -151], [262, -135], [289, -99],
      // 展棚后方收为海岸，环场路和尽头支路留在岸内，外海让出完整群岛水域。
      [314, -63], [325, -26], [315, 4], [287, 22], [245, 37], [221, 51], [197, 60], [177, 66], [152, 62],
      [131, 58], [110, 61], [87, 68], [58, 70], [35, 67], [13, 73], [-12, 74], [-33, 69], [-64, 70],
      [-91, 66], [-118, 65], [-144, 64], [-172, 68], [-205, 63], [-238, 54], [-272, 38], [-298, 20],
      [-308, 1], [-290, -29], [-282, -67],
    ];
    const shore = new T.CatmullRomCurve3(outline.map(([x, z]) => new T.Vector3(x, 0, z)), true, 'centripetal');
    const quality = window.AirshowQuality.settings;
    const perimeter = shore.getPoints(quality.airportDetail === 0 ? 112 : quality.detail ? 190 : 152).slice(0, -1);
    const position = [], colors = [], uv = [], indices = [];
    const core = new T.Color(0x788566);
    const vegetation = new T.Color(0x566b58);
    const bank = new T.Color(0x939275);
    const wet = new T.Color(0x66746e);
    const shade = new T.Color();
    // 低画质减少平缓内圈的三角形。外圈仍保留水线附近的细分与完整岸线。
    const inland = quality.airportDetail === 0 ? 13 : quality.detail ? 23 : 18;
    const rings = [0, ...Array.from({ length: inland }, (_, index) => .9177 * (index + 1) / inland), .925, .945, .961, .975, .986, .994, 1];
    const count = perimeter.length;
    const group = new T.Group();
    group.name = '连续机场地坪与近岸';
    const fen = (x, z, [cx, cz, w, d, bend]) => Math.hypot((x - cx) / w, (z - cz - (x - cx) * bend) / d);
    const { left, near, width, depth } = meadowBounds;
    for (const radius of rings) {
      for (const edge of perimeter) {
        const x = edge.x * radius, z = 10 + (edge.z - 10) * radius;
        const ripples = Math.sin(x * .045 + z * .067) * .64 + Math.sin(z * .126 - x * .009) * .36;
        const pad = apronFalloff(T, x, z);
        const descent = T.MathUtils.smoothstep(radius + ripples * .007, .923, .997);
        const basin = Math.min(...airportPools.map(pool => fen(x, z, pool))) + ripples * .072;
        const culvert = 1 - T.MathUtils.smoothstep(basin, .81, 1.23);
        const height = -.087 + Math.min(0.013, pad * ripples * .039) - descent * .473 - culvert * .25;
        position.push(x, height, z);
        shade.copy(core).lerp(vegetation, pad * (.37 + .18 * ripples));
        shade.lerp(bank, T.MathUtils.smoothstep(radius + ripples * .018, .913, .964) * (1 - descent * .25));
        shade.lerp(wet, Math.max(descent * .73, culvert * .83));
        colors.push(shade.r, shade.g, shade.b);
        uv.push((x - left) / width, 1 - (z - near) / depth);
      }
    }
    for (let ring = 1; ring < rings.length; ring++) for (let segment = 0; segment < count; segment++) {
      const lower = (ring - 1) * count, upper = ring * count;
      const a = lower + segment, b = lower + (segment + 1) % count, c = upper + segment, d = upper + (segment + 1) % count;
      indices.push(a, c, b, b, c, d);
    }
    // 以海平面和斜坡的交点画岸线，避免浅滩色带偏离露出水面的岸边。
    const coastline = perimeter.map((edge, index) => {
      for (let ring = rings.length - 1; ring > 0; ring--) {
        const outer = (ring * count + index) * 3;
        const inner = outer - count * 3;
        if (position[outer + 1] > waterLevel || position[inner + 1] <= waterLevel) continue;
        const blend = (waterLevel - position[inner + 1]) / (position[outer + 1] - position[inner + 1]);
        return { x: T.MathUtils.lerp(position[inner], position[outer], blend),
          z: T.MathUtils.lerp(position[inner + 2], position[outer + 2], blend) };
      }
      return edge;
    });
    group.userData.shallows = paintShallows(T, coastline, mainland);
    group.userData.shoreline = coastline;
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', new T.Float32BufferAttribute(position, 3));
    geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    const turf = new T.Mesh(geometry, meadow(T, airportRoads, waterLevel));
    turf.name = '机场草地与割草纹';
    group.userData.photo = turf.material.userData.photo;
    group.add(turf);

    const wetland = new T.ShaderMaterial({
      transparent: true, depthWrite: false,
      polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -6,
      uniforms: { watercolor: { value: new T.Color(0x536f74) }, rim: { value: new T.Color(0x7b8a7d) } },
      vertexShader: `varying vec2 shoreUV;
        varying vec3 pondWorld;
        void main() { shoreUV = uv; pondWorld = (modelMatrix * vec4(position, 1.0)).xyz;
          gl_Position = projectionMatrix * viewMatrix * vec4(pondWorld, 1.0); }`,
      fragmentShader: `varying vec2 shoreUV;
        varying vec3 pondWorld;
        uniform vec3 watercolor, rim;
        void main() {
          float radius = length(shoreUV);
          float ripple = sin(pondWorld.x * 0.71 + pondWorld.z * 1.03) * cos(pondWorld.z * 0.69 - pondWorld.x * 0.41);
          float bed = sin(pondWorld.x * .26 + sin(pondWorld.z * .22) * 2.0) * cos(pondWorld.z * .37 + pondWorld.x * .13);
          float haze = smoothstep(33.0, 235.0, distance(cameraPosition, pondWorld));
          float shallows = smoothstep(.49, .94, radius + bed * .05);
          vec3 tint = mix(watercolor * (.72 + .15 * bed) + vec3(.009, .014, .015) * ripple, rim * .72, shallows * .57 + haze * .19);
          float alpha = (1.0 - smoothstep(0.78, 0.9, radius + ripple * 0.022)) * .92;
          gl_FragColor = vec4(tint, alpha);
          #include <colorspace_fragment>
        }`,
    });
    const reeds = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), new T.MeshStandardMaterial({ color: 0x62734c, roughness: .94 }),
      airportPools.length * 78);
    const reed = new T.Object3D();
    const random = sequence(3703);
    let seedling = 0;
    airportPools.forEach(([x, z, width, depth, tilt], index) => {
      const fringe = new T.Shape();
      for (let i = 0; i < 40; i++) {
        const angle = i * Math.PI / 20;
        const ratio = .87 + Math.sin(angle * 3.0 + index) * .036 + Math.sin(angle * 6.0 + index) * .019;
        const dx = Math.cos(angle) * width * ratio;
        const dz = Math.sin(angle) * depth * ratio + dx * tilt;
        if (i) fringe.lineTo(dx, -dz);
        else fringe.moveTo(dx, -dz);
      }
      fringe.closePath();
      const geometry = new T.ShapeGeometry(fringe);
      const outlinePoints = geometry.getAttribute('position');
      const uv = geometry.getAttribute('uv');
      for (let i = 0; i < outlinePoints.count; i++) {
        const x = outlinePoints.getX(i), z = -outlinePoints.getY(i);
        uv.setXY(i, x / width, (z - x * tilt) / depth);
      }
      const pond = new T.Mesh(geometry, wetland);
      pond.name = '道面外围调蓄水塘';
      pond.rotation.x = -Math.PI / 2;
      pond.position.set(x, -.216, z);
      group.add(pond);
      for (let i = 0; i < 78; i++) {
        const angle = random() * Math.PI * 2;
        if (Math.sin(3 * angle + index * .7) + Math.sin(7 * angle) * .66 < -.51) continue;
        const dx = Math.cos(angle) * width * (.94 + random() * .24);
        const dz = Math.sin(angle) * depth * (.91 + random() * .25) + dx * tilt;
        const scale = .14 + random() * .46;
        reed.position.set(x + dx, -.135 + scale * .43, z + dz);
        reed.rotation.set(0, random() * Math.PI, .16);
        reed.scale.set(scale, scale * (1.23 + random() * .79), scale * .61);
        reed.updateMatrix();
        reeds.setMatrixAt(seedling++, reed.matrix);
      }
    });
    reeds.count = seedling;
    reeds.computeBoundingSphere();
    group.add(reeds);

    return group;
  }

  // 机场主体使用重复部件的实例网格，把看台扶手、灯具、窗框和车辆保留在飞行视角中。
  window.createAirfieldDetail = (T, photos = {}, mainland, waterLevel = -.5, airportRoads = [], registerSurface) => {
    const { runway, apron } = window.AirshowFlight;
    const scene = new T.Group();
    scene.name = '数字机场 · 跑道与航展看台';
    const random = sequence(38195);
    const cube = new T.BoxGeometry(1, 1, 1);
    const paints = new Map();
    const batches = new Map();
    const casters = [];
    const standard = (color, roughness = .78, metalness = .04) => {
      const key = `${color}-${roughness}-${metalness}`;
      if (!paints.has(key)) paints.set(key, new T.MeshStandardMaterial({ color, roughness, metalness }));
      return paints.get(key);
    };
    const luminous = color => new T.MeshBasicMaterial({ color, toneMapped: false });
    const queue = (geometry, material, position, w = 1, h = 1, d = 1, pitch = 0, yaw = 0, roll = 0, color = null, nearOnly = false) => {
      const key = `${geometry.id}-${material.id}-${nearOnly}`;
      if (!batches.has(key)) batches.set(key, { geometry, material, nearOnly, placements: [] });
      batches.get(key).placements.push([position, w, h, d, pitch, yaw, roll, color]);
    };
    const box = (material, x, y, z, w, h, d, pitch, yaw, roll) => queue(cube, material, [x, y, z], w, h, d, pitch, yaw, roll);
    function flat(material, x, y, z, w, d, order = 0) {
      const mesh = new T.Mesh(new T.PlaneGeometry(w, d), material);
      mesh.position.set(x, y, z);
      mesh.rotation.x = -Math.PI / 2;
      mesh.receiveShadow = true;
      mesh.renderOrder = order;
      scene.add(mesh);
      return mesh;
    }
    function beam(material, a, b, width, depth = width) {
      const start = new T.Vector3(...a), end = new T.Vector3(...b);
      const center = start.clone().lerp(end, .5);
      const delta = end.sub(start);
      const orientation = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), delta.clone().normalize()));
      box(material, ...center.toArray(), width, delta.length(), depth, orientation.x, orientation.y, orientation.z);
    }
    const black = standard(0x2f3540), slate = standard(0x57606a), pale = standard(0xbfc1b7);
    const concrete = standard(0x9e9e8e), roof = standard(0x577184, .52, .27), glass = standard(0x345a72, .24, .43);
    const warmGlass = new T.MeshStandardMaterial({ color: 0x938367, emissive: 0xc29158, emissiveIntensity: .40, roughness: .31, metalness: .11 });
    const white = luminous(0xb6dbf0), ice = luminous(0x6ca4ef), amber = luminous(0xffba65);
    const green = luminous(0x8ef2bd), red = luminous(0xf66d64);
    const rust = standard(0x7e564e), gold = standard(0xc5aa64);
    const pavedLength = runway.length + runway.stopway * 2;
    const spectatorLength = runway.length - 24;
    const spectatorLimit = spectatorLength * .5;
    const pavedWidth = runway.width + runway.shoulder * 2;
    const asphalt = pavement(T, [-pavedLength / 2, runway.z - pavedWidth / 2, pavedLength, pavedWidth], 'runway');
    const slabs = pavement(T, [-apron.length / 2, apron.z - apron.width / 2, apron.length, apron.width], 'apron');
    const drive = standard(0x575858, .89);
    const bank = standard(0x6c7563, .96);
    // 道面与周边地表逐层拉开深度偏移：高空俯瞰时深度精度不足，共面层不会互相穿透闪烁。
    const layer = (material, units) => Object.assign(material, {
      polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: units });
    layer(drive, -5);
    layer(bank, -2);
    const strip = layer(new T.MeshStandardMaterial({ color: 0x9e9e8e, roughness: .78, metalness: .04 }), -5);
    const ground = airportGround(T, mainland, waterLevel, airportRoads);
    scene.userData.shallows = ground.userData.shallows;
    scene.add(ground);
    layer(slabs, -6);
    layer(asphalt, -8);
    flat(slabs, 0, apron.surfaceY, apron.z, apron.length, apron.width);
    flat(asphalt, 0, runway.surfaceY, runway.z, pavedLength, pavedWidth, 1).name = '09/27 跑道连续道面';
    flat(drive, 0, -.031, -23.2, spectatorLength, 4.1).name = '跑道侧观众区通道';
    flat(strip, 0, -.025, -25.7, spectatorLength, 1.1);
    flat(drive, 0, -.025, -32.45, spectatorLength, 2.6);
    flat(bank, 0, -.014, -10.62, runway.length, .6);
    const lamp = new T.SphereGeometry(1, 9, 6);
    const edgeLamp = runway.width / 2 + .18;
    const edgeCount = Math.floor((runway.threshold - 1) / 3.51);
    for (let i = -edgeCount; i <= edgeCount; i++) {
      const x = i * 3.51;
      for (const side of [-1, 1]) {
        if (side > 0 && apronLinks.some(link => Math.abs(link - x) < 1.9)) continue;
        const z = runway.z + side * edgeLamp;
        box(slate, x, .022, z, .18, .027, .18);
        queue(lamp, Math.abs(x) > runway.length * .5 - 22 ? amber : white, [x, .054, z], .054, .039, .054);
      }
    }
    const lens = new T.PlaneGeometry(1, 1);
    for (const direction of [-1, 1]) {
      const x = direction * runway.threshold;
      const outside = direction * Math.PI / 2;
      for (let i = 0; i < 14; i++) {
        const z = runway.z + (i - 6.5) * .66;
        // 进近侧看绿灯，跑道内看红灯；镜片朝向和灯座位置共用同一条入口线。
        box(slate, x, .032, z, .13, .041, .18);
        queue(lens, green, [x + direction * .066, .039, z], .14, .030, 1, 0, outside);
        queue(lens, red, [x - direction * .066, .039, z], .14, .030, 1, 0, -outside);
      }
    }
    for (let x = -spectatorLimit + 3; x <= spectatorLimit - 3; x += 4.18) {
      for (const z of [-24.81, -21.19]) queue(lamp, ice, [x, .028, z], .050, .022, .046);
    }
    for (const x of apronLinks) {
      // 连通道盖过机坪的过渡区，边灯留出开口，等待标线落在跑道边线外。
      flat(drive, x, .004, -8.18, 3.68, 6.2, 1).name = '跑道至机坪滑行联络道';
      box(gold, x, .014, -7.30, .076, .012, 3.4);
      for (const z of [-9.60, -9.40]) box(gold, x, .017, z, 3.06, .016, .098);
      for (let i = -5; i <= 5; i++) for (const z of [-9.99, -9.79]) {
        box(gold, x + i * .28, .017, z, .158, .014, .088);
      }
      for (const side of [-1, 1]) for (const z of [-10.49, -8.83, -7.17, -5.51]) {
        queue(lamp, ice, [x + side * 1.71, .040, z], .049, .027, .047);
      }
    }

    // 静态展机分两排停放，跑道侧中央机位留给玩家正在查看的机型。
    const displayBody = new T.LatheGeometry([
      [0, -2.55], [.23, -1.88], [.37, -.89], [.39, .67], [.29, 1.78], [.23, 2.24], [0, 2.24]
    ].map(([radius, z]) => new T.Vector2(radius, z)), 10).rotateX(Math.PI / 2);
    const displayPanel = (outline, depth) => {
      const shape = new T.Shape(outline.map(([x, z]) => new T.Vector2(x, z)));
      return new T.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
    };
    const displayWing = displayPanel([
      [-.29, -.66], [-2.66, .78], [-2.58, 1.29], [-.34, 1.09],
      [.34, 1.09], [2.58, 1.29], [2.66, .78], [.29, -.66]
    ], .11).rotateX(Math.PI / 2);
    const displayTail = displayPanel([
      [-.26, 1.29], [-1.24, 1.87], [-1.19, 2.15], [1.19, 2.15], [1.24, 1.87], [.26, 1.29]
    ], .09).rotateX(Math.PI / 2);
    const displayFin = displayPanel([[.64, 0], [.24, .72], [-.21, .70], [-.29, 0]], .085).rotateY(Math.PI / 2);
    const displayWheel = new T.CylinderGeometry(1, 1, 1, 9);
    const displayPaints = [pale, standard(0x9aa9b7, .67, .16), standard(0xb2a68f, .72, .11)];
    for (const [index, z, yaw, size, color, type] of exhibitionAircraft) {
      const x = bayX(index), transport = type === 'transport';
      casters.push({ x, z, w: (transport ? 3.2 : 2.7) * size, d: 4.4 * size, h: .82 * size, angle: -yaw });
      const trim = color ? slate : rust;
      const sin = Math.sin(yaw), cos = Math.cos(yaw);
      const place = (geometry, material, dx, y, dz, w, h, d, roll = 0) => {
        queue(geometry, material, [x + (dx * cos + dz * sin) * size, y * size,
          z + (dz * cos - dx * sin) * size], w * size, h * size, d * size, 0, yaw, roll);
      };
      const paint = displayPaints[color];
      place(displayBody, paint, 0, .68, 0, transport ? 1.44 : 1, transport ? 1.13 : .84, 1);
      place(displayWing, paint, 0, transport ? .88 : .72, transport ? -.25 : 0, transport ? 1.13 : 1, 1, 1);
      place(displayTail, paint, 0, .73, 0, 1, 1, 1);
      place(displayFin, trim, -.04, .84, 1.87, 1, 1, 1);
      place(lamp, glass, 0, .91, -.91, .29, .23, .62);
      place(lamp, black, 0, .65, 2.22, .19, .16, .09);
      const gearTrack = transport ? .81 : .52;
      if (transport) for (const dx of [-1.52, -.91, .91, 1.52]) {
        place(displayBody, paint, dx, .65, .37, .58, .59, .26);
        place(lamp, black, dx, .65, -.12, .13, .14, .048);
      }
      for (const [dx, dz, radius] of [[-gearTrack, .56, .16], [gearTrack, .56, .16], [0, -1.42, .13]]) {
        place(cube, slate, dx, .395, dz, .063, .48, .065);
        place(displayWheel, black, dx, radius, dz, radius, .125, radius, Math.PI / 2);
      }
    }

    // 同类车身共用一张迷彩贴图，装甲接缝和铆钉直接画在贴图上。
    function vehiclePaint(name, colors, seed) {
      const noise = sequence(seed);
      const map = canvasTexture(T, 128, 128, (context, w, h) => {
        context.fillStyle = colors[0];
        context.fillRect(0, 0, w, h);
        for (let i = 0; i < 17; i++) {
          const x = noise() * w - 16, y = noise() * h - 14;
          const width = 19 + noise() * 35, height = 15 + noise() * 30;
          context.fillStyle = colors[1 + i % (colors.length - 1)];
          context.beginPath();
          context.moveTo(x, y + height * .32);
          context.lineTo(x + width * .28, y);
          context.lineTo(x + width * .60, y + height * .10);
          context.lineTo(x + width, y + height * .57);
          context.lineTo(x + width * .75, y + height * .89);
          context.lineTo(x + width * .35, y + height);
          context.lineTo(x + width * .09, y + height * .68);
          context.closePath();
          context.fill();
        }
        context.globalAlpha = .52;
        context.strokeStyle = colors[1];
        context.lineWidth = 1.2;
        context.strokeRect(5, 8, w - 10, h - 16);
        context.globalAlpha = .65;
        context.fillStyle = colors.at(-1);
        for (const x of [9, w - 11]) for (const y of [12, h - 14]) context.fillRect(x, y, 2, 2);
      });
      return new T.MeshStandardMaterial({ name, map, roughness: .84, metalness: .06 });
    }
    const radarPaint = vehiclePaint('展车迷彩 · 雷达车', ['#747e64', '#46574b', '#868d70', '#5f7057'], 913);
    const carrierPaint = vehiclePaint('展车迷彩 · 筒舱车', ['#96866a', '#66684e', '#a69978', '#7c735c'], 401);
    const armorPaint = vehiclePaint('展车迷彩 · 装甲车辆', ['#6d7970', '#45584f', '#858e7a', '#587064'], 641);
    const sealedTube = displayWheel.clone().rotateX(Math.PI / 2);
    const track = displayPanel([
      [-1.25, .15], [-1.10, .045], [1.05, .045], [1.29, .23], [1.12, .46], [-1.12, .46], [-1.34, .30]
    ], .24).rotateY(Math.PI / 2);
    // 新增展车沿用相同的部件与贴图批次，每组三辆并排。
    const groundExhibits = groundBays.flatMap(([index, z, yaw, type]) =>
      [-1.8, 0, 1.8].map(offset => ({ x: bayX(index) + offset, z, yaw, type })));
    for (const { x, z, yaw, type } of groundExhibits) {
      const radar = type === 'radar';
      const sin = Math.sin(yaw), cos = Math.cos(yaw);
      const place = (geometry, material, dx, y, dz, w, h, d, pitch = 0, roll = 0) => {
        queue(geometry, material, [x + dx * cos + dz * sin, y, z + dz * cos - dx * sin],
          w, h, d, pitch, yaw, roll);
      };
      const part = (material, dx, y, dz, w, h, d, pitch) => place(cube, material, dx, y, dz, w, h, d, pitch);
      const wheel = (dx, dz, radius = .22) => {
        place(displayWheel, black, dx, radius, dz, radius, .17, radius, 0, Math.PI / 2);
        place(displayWheel, slate, dx + Math.sign(dx) * .091, radius, dz, radius * .42, .026, radius * .42, 0, Math.PI / 2);
      };
      casters.push({ x, z, w: type === 'tank' ? 1.36 : 1.12, d: 2.7, h: radar ? 1.86 : 1.48, angle: -yaw });

      if (type === 'tank') {
        part(armorPaint, 0, .52, .06, 1.20, .28, 2.36);
        part(armorPaint, 0, .59, -.98, 1.15, .23, .62, -.24);
        part(armorPaint, 0, .83, .04, .92, .34, 1.02);
        part(slate, 0, 1.03, .24, .68, .075, .46);
        part(slate, 0, .86, -.51, .34, .28, .23);
        place(sealedTube, armorPaint, 0, .89, -1.01, .062, .062, 1.1);
        place(sealedTube, slate, 0, .89, -1.53, .083, .083, .135);
        for (const side of [-1, 1]) {
          place(track, black, side * .57 - .12, 0, 0, 1, 1, 1);
          part(armorPaint, side * .61, .50, .02, .16, .14, 2.24);
          for (const axle of [-.84, -.42, 0, .43, .86]) wheel(side * .625, axle, .171);
        }
        continue;
      }

      if (type === 'armored') {
        part(armorPaint, 0, .49, .02, 1.0, .33, 2.55);
        part(armorPaint, 0, .75, .21, .88, .35, 1.91);
        part(armorPaint, 0, .67, -1.03, .93, .23, .61, -.27);
        part(glass, 0, .81, -.754, .64, .132, .047, -.26);
        part(slate, 0, .965, .43, .54, .083, .58);
        for (const side of [-1, 1]) {
          part(glass, side * .445, .81, -.42, .033, .123, .30);
          part(pale, side * .31, .57, -1.318, .11, .073, .031);
          for (const axle of [-.94, -.37, .35, .94]) wheel(side * .49, axle);
        }
        continue;
      }

      const paint = radar ? radarPaint : carrierPaint;
      part(slate, 0, .34, 0, .94, .21, 2.65);
      part(paint, 0, .52, .26, 1.01, .19, 2.04);
      part(paint, 0, .82, -.89, 1, .66, .81);
      part(slate, 0, .46, -1.31, 1.06, .12, .12);
      part(black, 0, .68, -1.301, .33, .11, .027);
      for (const side of [-1, 1]) {
        part(glass, side * .23, .97, -1.30, .40, .22, .035);
        part(glass, side * .505, .97, -.91, .027, .20, .44);
        part(pale, side * .37, .65, -1.32, .12, .084, .032);
        part(rust, side * .39, .48, 1.30, .106, .077, .031);
        for (const axle of [-.94, .40, .97]) wheel(side * .47, axle);
      }

      if (radar) {
        part(paint, 0, .80, .48, .94, .38, 1.31);
        part(slate, 0, 1.13, .56, .30, .45, .34);
        part(slate, 0, 1.52, .56, 1.30, .66, .13, .14);
        part(radarPaint, 0, 1.52, .478, 1.18, .55, .06, .14);
        for (const y of [1.37, 1.52, 1.67]) {
          part(slate, 0, y, .445 + (y - 1.52) * .14, 1.05, .027, .033, .14);
        }
      } else {
        for (const dz of [-.18, .96]) part(slate, 0, .72, dz, .98, .22, .16);
        for (const dx of [-.23, .23]) for (const y of [.91, 1.26]) {
          place(sealedTube, paint, dx, y, .405, .17, .17, 1.64);
          for (const dz of [-.405, 1.215]) place(sealedTube, slate, dx, y, dz, .178, .178, .086);
        }
      }
    }

    // 两侧展区的指示牌共用一张图，双面可读，避开机位和滑行道中心线。
    const displayLabel = new T.MeshBasicMaterial({ map: canvasTexture(T, 384, 96, (context, w, h) => {
      context.fillStyle = '#224354';
      context.fillRect(0, 0, w, h);
      context.fillStyle = '#dcb879';
      context.fillRect(0, 0, 12, h);
      context.fillStyle = '#edf2e8';
      context.font = 'bold 49px sans-serif';
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      context.fillText('静态展机区', w * .52, h * .53);
    }) });
    const displayLabelPlane = new T.PlaneGeometry(2.36, .59);
    for (const x of [-77.2, -30.8, -6.8, 20.0, 38.8, 76.1]) {
      const y = .81, z = 4.75;
      for (const dx of [-.86, .86]) box(slate, x + dx, .32, z, .075, .64, .075);
      box(slate, x, y, z, 2.42, .63, .10);
      for (const direction of [-1, 1]) {
        queue(displayLabelPlane, displayLabel, [x, y, z + direction * .052], 1, 1, 1, 0, direction < 0 ? Math.PI : 0);
      }
    }

    // 展馆之间的小棚朝向内侧展位，卷帘门前及两端服务道路保留通路。
    const canvasBlue = standard(0x4b7689, .86, .025);
    for (const [index, x] of exhibitionTents.entries()) {
      const z = 17.9, fabric = index % 3 === 1 ? canvasBlue : pale;
      casters.push({ x, z, w: 4.54, d: 2.44, h: 1.60 });
      for (const side of [-1, 1]) {
        box(fabric, x, 1.55, z + side * .61, 4.54, .085, 1.30, side * .18);
        box(fabric, x, 1.39, z + side * 1.23, 4.54, .15, .064);
        for (const dx of [-2.13, 2.13]) box(slate, x + dx, .69, z + side * 1.18, .062, 1.38, .062);
      }
      box(fabric, x, 1.41, z, 4.37, .14, 2.32);
      box(slate, x, .36, z + .48, 2.72, .72, .58);
      box(pale, x, .74, z + .48, 2.80, .074, .66);
      for (const dx of [-.99, 0, .99]) box(canvasBlue, x + dx, .43, z + .181, .79, .34, .035);
    }

    // 挡墙、扶手及后部桁架让看台在侧面也保持结构，阶梯之间保留通道。
    const roofRib = standard(0x808e91, .57, .27), seat = [standard(0x566d80), standard(0x6d868e), standard(0x909e9e), rust];
    const shirts = [0x85807b, 0x364a5b, 0x70695d, 0x7e5752, 0xb7ada7].map(color => new T.Color(color));
    const skin = [0x907268, 0xb29178, 0xbab0a0].map(color => new T.Color(color));
    // 同一材质用实例颜色保留每位观众的配色，避免每种衣服和肤色分别提交。
    const spectatorPaint = standard(0xffffff);
    // 看台人物主要作为色块和剪影，使用简化后的实例模型，保留坐席密度。
    const person = new T.CapsuleGeometry(1, .45, 2, 5);
    const spectatorHead = new T.IcosahedronGeometry(1, 0);
    const settings = window.AirshowQuality.settings;
    const crowdDensity = settings.crowd;
    const mainStands = [-47, -33.5, -20, -6.5, 26.5, 40, 53.5];
    const outerStands = [-239, -225.5, -174, -160.5, -112, -98.5, 98.5, 112, 160.5, 174, 225.5, 239];
    for (const x of [...mainStands, ...outerStands]) {
      const width = 12.55;
      const outer = Math.abs(x) > 90;
      const seatWidth = outer ? .48 : .232;
      casters.push({ x, z: -28.85, w: width, d: 4.9, h: 3.38 });
      box(concrete, x, .18, -28.7, width, .36, 4.7);
      box(slate, x, .48, -30.95, width, .96, .45);
      box(rust, x, .16, -26.38, width, .17, .11);
      for (let row = 0; row < 7; row++) {
        const y = .31 + row * .197, z = -26.75 - row * .57;
        box(concrete, x, y - .18, z, width, .30, .57);
        // 各档都保留排椅和通道的色块。中、高档飞近后再显示单独的椅背和座位。
        for (const [index, offset] of [-4.24, 0, 4.24].entries()) {
          box(seat[(row + index) % seat.length], x + offset, y + .014, z - .012, 3.65, .037, .24);
        }
        for (let col = 0; col < 37; col += outer ? 2 : 1) {
          if (col === 11 || col === 12 || col === 24 || col === 25) continue;
          const xPos = x - 5.93 + col * .329;
          if (settings.detail) {
            const shade = seat[(row + Math.floor(col / 6)) % seat.length];
            queue(cube, shade, [xPos, y + .040, z], seatWidth, .069, .19, 0, 0, 0, null, true);
            queue(cube, shade, [xPos, y + .128, z - .084], seatWidth, .173, .039, .18, 0, 0, null, true);
          }
          // 延伸段使用宽座席和较疏的观众实例，保留远景轮廓。
          if (random() < (outer ? .36 : .58) * crowdDensity) {
            const px = xPos + (random() - .5) * .044;
            const shirt = shirts[Math.floor(random() * shirts.length)];
            queue(person, spectatorPaint, [px, y + .238, z + .004], .075, .087 + random() * .026, .056, -.1, 0, 0, shirt, true);
            const face = skin[Math.floor(random() * skin.length)];
            queue(spectatorHead, spectatorPaint, [px, y + .396, z + .024], .045, .056, .045, 0, 0, 0, face, true);
          }
        }
      }
      for (const offset of [-5.9, -2.0, 2.0, 5.9]) {
        const px = x + offset;
        beam(slate, [px, .10, -31.15], [px, 3.20, -31.12], .061);
        beam(roofRib, [px, 2.15, -31.12], [px, 3.06, -27.82], .039);
        beam(slate, [px, 3.04, -27.79], [px, 3.36, -31.13], .085);
      }
      for (let slice = 0; slice < 8; slice++) {
        const z = -31.33 + slice * .513, h = 3.38 - (slice / 7) ** 1.72 * .36;
        box(roof, x, h, z, width + .31, .062, .55, -.04 - slice * .019);
        box(roofRib, x, h + .036, z + .237, width + .29, .021, .023);
      }
      beam(pale, [x - width / 2, 3.04, -27.49], [x + width / 2, 3.04, -27.49], .062, .035);
      for (let i = 0; i < 10; i++) {
        const px = x - 6.0 + i * 1.33;
        beam(roofRib, [px, .3, -26.24], [px, .83, -26.24], .027);
      }
      beam(roofRib, [x - 6.22, .83, -26.24], [x + 6.22, .83, -26.24], .026);
    }

    // 模拟航展独立塔台采用外扩玻璃驾驶层及屋顶天线。
    const tower = new T.Group();
    tower.position.set(13.8, 0, -30.1);
    scene.add(tower);
    casters.push({ x: 13.8, z: -30.1, w: 3.4, d: 3.4, h: 6.7 });
    const octagon = (bottom, top, width, taper, color) => {
      const mesh = new T.Mesh(new T.CylinderGeometry(width * taper, width, top - bottom, 8, 1, false, Math.PI / 8), color);
      mesh.position.y = (bottom + top) * .5;
      tower.add(mesh);
    };
    octagon(.01, .96, 2.10, .93, concrete);
    octagon(.94, 4.75, 1.00, .79, pale);
    octagon(4.72, 5.27, 1.10, 1.59, slate);
    octagon(5.24, 6.50, 1.66, 1.12, glass);
    octagon(6.46, 6.59, 1.93, 1.01, pale);
    octagon(6.56, 6.71, 1.72, .95, slate);
    for (let i = 0; i < 8; i++) {
      const angle = Math.PI / 8 + i * Math.PI / 4;
      const x = Math.sin(angle), z = Math.cos(angle);
      beam(pale, [13.8 + x * 1.66, 5.24, -30.1 + z * 1.66], [13.8 + x * 1.85, 6.50, -30.1 + z * 1.85], .058);
      box(i === 0 || i === 2 || i === 5 ? warmGlass : glass, 13.8 + x * .82, 3.49, -30.1 + z * .82, .18, .51, .034, 0, angle);
    }
    for (const offset of [-1.05, -.4, .33]) {
      const height = 6.90 + (offset + 1.2) * .41;
      beam(roofRib, [13.8 + offset, 6.67, -30.15], [13.8 + offset, height, -30.15], .028);
      queue(lamp, red, [13.8 + offset, height, -30.15], .048, .044, .048);
    }
    box(pale, 14.26, 6.90, -30.6, 1.36, .047, .081, 0, .18);

    // 飞行轨迹后侧是小型航站楼、车道与玻璃连接廊。
    const terminal = (x, z, width, depth) => {
      casters.push({ x, z, w: width + .6, d: depth + .6, h: 2.95 });
      box(concrete, x, .13, z, width + .6, .26, depth + .6);
      box(slate, x, 1.25, z - .05, width, 2.35, depth * .84);
      const front = z + depth * .43;
      box(glass, x, 1.45, front, width - .46, 1.72, .11);
      const bays = Math.floor(width / .79);
      for (let i = 0; i < bays; i++) {
        const dx = i * ((width - .65) / bays) - (width - .69) * .5;
        if (random() > .61) box(warmGlass, x + dx + .25, 1.52, front + .055, .41, 1.59, .042);
        box(roofRib, x + dx, 1.58, front + .095, .047, 1.75, .04);
        if (i % 4 === 0) box(slate, x + dx, 1.4, front + 1.02, .065, 2.45, .065);
      }
      for (const y of [.63, 1.43, 2.33]) box(roofRib, x, y, front + .115, width, .038, .041);
      for (let i = 0; i < 10; i++) {
        const t = i / 9;
        box(roof, x, 2.55 + .48 * Math.sin(t * Math.PI), z - depth * .50 + t * depth * 1.13, width + .64, .097, depth * .14, .22 * Math.cos(t * Math.PI));
        box(roofRib, x, 2.62 + .48 * Math.sin(t * Math.PI), z - depth * .50 + t * depth * 1.13, width + .60, .023, depth * .012);
      }
      box(roof, x, 2.49, front + .61, width + .42, .105, 1.54, -.045);
      for (let i = -1; i <= 1; i++) box(black, x + i * 2.85, 2.98, z - 1.02, 1.38, .39, .67);
    };
    const terminals = [[-66.2, -38.8, 24.9, 8.75], [69.6, -38.0, 19.3, 7.5]];
    for (const spec of terminals) terminal(...spec);
    // 展棚机坪侧保留卷帘门和雨棚，屋盖用两片连续坡面。
    const exterior = exhibitionSkin(T);
    for (const [x, width] of exhibitionHalls) {
      const z = 23, depth = 4.6;
      casters.push({ x, z, w: width + .85, d: depth + .55, h: 2.9 });
      box(concrete, x, .07, z, width + .56, .14, depth + .55);
      queue(exterior.geometry, exterior.material, [x, 1.46, z], width, 2.67, depth);
      for (const side of [-1, 1]) {
        queue(exterior.geometry, exterior.material, [x, 2.91, z + side * 1.25], width + .85, .102, 2.61, side * .126);
        queue(exterior.gable, exterior.material, [x + side * width * .5, 2.78, z], depth, .32, 1, 0, side * Math.PI * .5);
        box(slate, x, 2.72, z + side * 2.57, width + .82, .12, .12);
      }
      for (const offset of [-9.3, -4.7, 0, 4.7, 9.3]) {
        beam(slate, [x + offset, .03, 20.3], [x + offset, 2.45, 20.3], .081);
        box(gold, x + offset, .14, 19.49, .125, .28, .128);
      }
      queue(exterior.geometry, exterior.material, [x, 2.48, 20.3], width + .25, .091, 1.25, -.025);
      box(slate, x, 2.46, 19.67, width + .25, .12, .07);
    }
    flat(drive, -65.5, -.015, -31.25, 30.5, 3.3);
    flat(drive, 69, -.015, -30.7, 25.5, 3.35);
    for (let i = 0; i < 20; i++) {
      const x = -79.5 + i * 1.37;
      box(pale, x, .012, -30.12, .025, .014, .82);
      if (i % 3 === 0) box(pale, x, .015, -31.92, .082, .014, .41);
    }
    for (const x of [-74.0, -62.1, 65.5, 75.1]) {
      box(slate, x, 1.98, -33.4, 1.37, .22, 3.4);
      box(glass, x, 2.25, -33.4, 1.35, .55, 3.39);
      for (let i = 0; i < 7; i++) box(pale, x, 2.25, -34.92 + i * .49, 1.37, .49, .033);
      box(pale, x, 2.57, -33.4, 1.41, .075, 3.47);
    }
    for (const [x, z] of [[-68, -29.6], [-64, -29.6], [-62.2, -29.64], [64.7, -30.1], [70.7, -30.1], [74.6, -30.3], [20, -27.6]]) {
      const hue = random() < .4 ? gold : random() < .5 ? rust : slate;
      box(black, x, .105, z, .78, .12, .27);
      box(hue, x, .191, z, .81, .137, .255);
      box(glass, x - .08, .282, z, .44, .079, .23);
      box(hue, x - .105, .328, z, .42, .043, .239);
      for (const [dx, dz] of [[-.24, -.125], [.24, -.125], [-.24, .125], [.24, .125]]) box(black, x + dx, .09, z + dz, .105, .11, .045);
    }
    // 航展隔离栏与灯杆贴近道路、人行通道和看台，飞行面内没有凸起障碍。
    for (const x of [-239, -174, -112, -85, -56, -27, 4, 24, 47, 79, 112, 174, 239]) {
      beam(slate, [x, .00, -25.2], [x, 4.47, -25.2], .067);
      beam(slate, [x, 4.2, -25.2], [x, 4.57, -25.65], .052);
      for (const dx of [-.18, .18]) {
        box(black, x + dx, 4.60, -25.65, .31, .084, .18);
        box(white, x + dx, 4.55, -25.65, .24, .021, .132);
      }
    }
    for (let x = -spectatorLimit + 1; x < spectatorLimit - 2; x += 1.875) {
      if (Math.abs(x - 13.8) < 3.75) continue;
      beam(roofRib, [x, .01, -25.72], [x, .59, -25.72], .028);
      box(slate, x + .91, .39, -25.72, 1.84, .017, .023);
      box(slate, x + .91, .56, -25.72, 1.84, .021, .022);
    }
    const dummy = new T.Object3D();
    const smallBatches = [];
    const deferredBatches = [];
    function buildBatch(geometry, material, section) {
      const mesh = new T.InstancedMesh(geometry, material, section.length);
      mesh.layers.mask = scene.layers.mask;
      mesh.matrixAutoUpdate = false;
      section.forEach(([position, w, h, d, rx, ry, rz, color], index) => {
        dummy.position.set(...position);
        dummy.rotation.set(rx, ry, rz);
        dummy.scale.set(w, h, d);
        dummy.updateMatrix();
        mesh.setMatrixAt(index, dummy.matrix);
        if (color) mesh.setColorAt(index, color);
      });
      mesh.computeBoundingSphere();
      scene.add(mesh);
      return mesh;
    }
    for (const { geometry, material, nearOnly, placements } of batches.values()) {
      registerSurface?.(material);
      const vertexCount = geometry.index?.count || geometry.attributes.position.count;
      const sections = new Map();
      // 沿跑道切分大型批次，避免一段进入视锥就提交整个航展区。
      const split = nearOnly || placements.length >= 128 && vertexCount * placements.length >= 24000;
      for (const placement of placements) {
        const section = split ? Math.floor(placement[0][0] / 40) : 0;
        if (!sections.has(section)) sections.set(section, []);
        sections.get(section).push(placement);
      }
      for (const section of sections.values()) {
        if (nearOnly) {
          const bounds = new T.Box3();
          for (const [position] of section) bounds.expandByPoint(dummy.position.fromArray(position));
          const sphere = bounds.expandByScalar(.38).getBoundingSphere(new T.Sphere());
          deferredBatches.push({ geometry, material, section, sphere, mesh: null });
        } else {
          const mesh = buildBatch(geometry, material, section);
          if (section.length >= 25 && section.every(([, w, h, d]) => Math.max(w, h, d) < .48)) smallBatches.push(mesh);
        }
      }
    }

    // 遮罩略高于全部道面，深度偏移避免与跑道共面；雾里按距离淡出，不留黑斑。
    const shadeBounds = [-pavedLength * .5 - 12, -56, pavedLength + 24, 90];
    const shadeWidth = Math.min(window.AirshowQuality?.settings.meadow >= 2048 ? 4096 : 2048,
      window.AirshowQuality?.capability.maxTexture ?? 4096);
    const shade = new T.Mesh(
      new T.PlaneGeometry(shadeBounds[2], shadeBounds[3]),
      new T.MeshBasicMaterial({
        map: shadeMask(T, shadeBounds, casters, shadeWidth), color: 0x0c1319, transparent: true, depthWrite: false,
        polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -12,
      }));
    shade.name = '机场构筑物投影';
    shade.rotation.x = -Math.PI / 2;
    shade.position.set(shadeBounds[0] + shadeBounds[2] / 2, .032, shadeBounds[1] + shadeBounds[3] / 2);
    shade.renderOrder = 3;
    shade.onBeforeCompile = shader => {
      shader.fragmentShader = shader.fragmentShader.replace('#include <fog_fragment>', `
        #ifdef USE_FOG
          gl_FragColor.a *= 1.0 - smoothstep(fogNear, fogFar, vFogDepth);
        #endif`);
    };
    scene.add(shade);
    scene.userData.setShade = value => { shade.material.opacity = value * .6; };
    const closeArea = new T.Box3(new T.Vector3(-pavedLength * .5, -1, -42), new T.Vector3(pavedLength * .5, 6, 40));
    scene.userData.mapSources = () => ({ runway, terminals, exhibitionHalls, mainStands, outerStands,
      runwayMap: asphalt.map, apronMap: slabs.map, standPaints: [...seat, spectatorPaint, concrete],
      shoreline: ground.userData.shoreline, tower: tower.position, pools: airportPools, apronLinks });
    const surfacePhotos = [asphalt.userData.photo, slabs.userData.photo, ground.userData.photo];
    let requested = false, ready = false, blend = 0;
    scene.userData.updateDetail = (camera, frustum, settings, visibility, dt) => {
      const range = settings.airportDetail * Math.sqrt(visibility);
      if (!requested && range && closeArea.distanceToPoint(camera.position) < range && frustum.intersectsBox(closeArea) && photos.loadAirfield) {
        requested = true;
        photos.loadAirfield().then(({ asphalt, asphaltNormal, concrete, airfieldGrass }) => {
          surfacePhotos[0].setImage(asphalt, settings.detail ? asphaltNormal : null);
          surfacePhotos[1].setImage(concrete);
          surfacePhotos[2].setImage(airfieldGrass);
          ready = true;
        });
      }
      if (ready) blend = Math.min(1, blend + dt * 3);
      for (const photo of surfacePhotos) photo.setView(range, range ? blend : 0);
      const detailDistance = (27 + settings.cityDetail * .44) * visibility;
      for (const batch of smallBatches) {
        const { center, radius } = batch.boundingSphere;
        const limit = detailDistance + radius + (batch.visible ? 7 : 0);
        batch.visible = camera.position.distanceToSquared(center) < limit * limit;
      }
      // 只在附近看得见看台时准备独立座席，每帧限制上传数量。
      let room = 3;
      for (const item of deferredBatches) {
        const { sphere, geometry, material, section } = item;
        const limit = detailDistance + sphere.radius + (item.mesh?.visible ? 7 : 0);
        const visible = camera.position.distanceToSquared(sphere.center) < limit * limit && frustum.intersectsSphere(sphere);
        if (!item.mesh && visible && room > 0) {
          item.mesh = buildBatch(geometry, material, section);
          room--;
        }
        if (item.mesh) item.mesh.visible = visible;
      }
    };
    return scene;
  };
})();
