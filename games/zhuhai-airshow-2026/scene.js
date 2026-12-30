(function () {
  'use strict';

  const T = window.THREE;
  const up = new T.Vector3(0, 1, 0);
  const turn = Math.PI * 2;
  const menuLayer = 2;
  const waterLevel = -.5;
  const aboveSea = [new T.Plane(up.clone(), -waterLevel)];
  const weatherProfiles = {
    clear: {
      haze: 0x9ab9cf, fog: 0x859eb0, fogRange: [43, 450], waterRange: [75, 560],
      wind: 0.83, cloud: 0.34, sun: 1, warmth: 0.22, direction: [0.92, 0.29, 0.27],
      light: [0xffe0bd, 2.74], ambient: [0xbcd7eb, 0x6e777e, 0.88], rim: 0.51,
    },
    overcast: {
      haze: 0xa9b5c1, fog: 0x929ea9, fogRange: [27, 350], waterRange: [50, 410],
      wind: 0.47, cloud: 0.91, sun: 0.12, warmth: 0.04, direction: [0.92, 0.29, 0.27],
      light: [0xd0dcea, 0.72], ambient: [0xc1cad4, 0x788792, 1.39], rim: 0.33,
    },
    fog: {
      haze: 0xb5c5cd, fog: 0xaabdc8, fogRange: [5, 106], waterRange: [10, 115],
      wind: 0.18, cloud: 0.67, sun: 0.05, warmth: 0.01, direction: [0.92, 0.29, 0.27], mistiness: .82,
      light: [0xd2dbe1, 0.35], ambient: [0xc9d4de, 0x889aa7, 1.40], rim: 0.19,
    },
    sunset: {
      haze: 0x939eb7, fog: 0x8a91a7, fogRange: [31, 390], waterRange: [55, 430],
      wind: 0.66, cloud: 0.46, sun: 1.08, warmth: 1, direction: [0.95, 0.054, 0.29],
      light: [0xffaf75, 2.96], ambient: [0xadbfe3, 0x706a81, 0.84], rim: 0.54,
    },
  };
  const menuClear = {
    ...weatherProfiles.clear, haze: 0xa3afbf, fog: 0x667486, fogRange: [38, 415], warmth: 0.72,
    light: [0xffd2b0, 1.58], ambient: [0xb8d0e6, 0x667384, 1.23], rim: 0.82,
  };
  const teamPaint = { su35s: [0xe34440, 0xf5f5ef, 0x3d72eb], su30sm: [0xe34440, 0xf5f5ef, 0x3d72eb], l15e: [0xe44246, 0xf2f4e3, 0x3d9f64] };
  const smokePaint = { red: 0xf65654, blue: 0x53b7ff, green: 0x62d399, yellow: 0xfbd665, violet: 0xc695ff, team: 0xe8f5fd };

  function randomSequence(seed) {
    return () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }

  function material(color, roughness = 0.86) {
    return new T.MeshStandardMaterial({ color, roughness });
  }

  function box(scene, w, h, d, x, y, z, material) {
    const object = new T.Mesh(new T.BoxGeometry(w, h, d), material);
    object.position.set(x, y, z);
    scene.add(object);
    return object;
  }

  function plane(scene, w, d, x, y, z, material) {
    const object = new T.Mesh(new T.PlaneGeometry(w, d), material);
    object.rotation.x = -Math.PI / 2;
    object.position.set(x, y, z);
    scene.add(object);
    return object;
  }

  function lightRig(scene, compact) {
    const sky = new T.HemisphereLight(compact ? 0xf1f5ff : 0xb5d2ea, compact ? 0x819198 : 0x556678, compact ? 1.0 : 1.08);
    const key = new T.DirectionalLight(compact ? 0xffecd5 : 0xffd5a4, compact ? 2.0 : 2.6);
    if (compact) key.position.set(-20, 24, 11);
    else key.position.set(92, 29, 27);
    const rim = new T.DirectionalLight(0xdce8f7, compact ? 0.53 : 0.56);
    if (compact) rim.position.set(7, 7, -13);
    else rim.position.set(-7, 9, -13);
    scene.add(sky, key, rim);
    return { sky, key, rim };
  }

  function loadTextureImage(src) {
    return new Promise(resolve => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => resolve(null);
      image.src = src;
    });
  }

  function loadTextureScript(path, key) {
    // 图片用包内相对路径加载，本地双击和 Toy 的子路径使用同一套资源。
    return new Promise(resolve => {
      const script = document.createElement('script');
      script.src = path;
      script.onerror = () => { script.remove(); resolve(null); };
      script.onload = () => {
        const src = window[key];
        delete window[key];
        script.remove();
        resolve(src || null);
      };
      document.head.append(script);
    });
  }

  async function decodeTextureSet(source) {
    return Object.fromEntries(await Promise.all(Object.entries(source || {}).map(async ([name, src]) =>
      [name, await loadTextureImage(src)])));
  }

  async function loadCloudAtlas(size) {
    const src = await loadTextureScript(`assets/airshow-sky-${size}.js`, 'AirshowSkyImage');
    return src ? loadTextureImage(src) : null;
  }

  window.loadAirshowTextures = async () => {
    const photos = decodeTextureSet(window.AirshowTextureData);
    delete window.AirshowTextureData;
    return { ...await photos,
      loadAirfield: async () => decodeTextureSet(await loadTextureScript('assets/airshow-airfield-textures.js', 'AirshowAirfieldTextureData')) };
  };

  function coastalEnvironment(image, diffuse = false) {
    if (!image) return null;
    const canvas = document.createElement('canvas');
    canvas.width = image.width;
    canvas.height = image.height;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    context.drawImage(image, 0, 0);
    const { data } = context.getImageData(0, 0, canvas.width, canvas.height);
    const radiance = new Uint16Array(data.length);
    const curve = Array.from({ length: 256 }, (_, value) => {
      const light = 2 ** (value / 51) - 1;
      return T.DataUtils.toHalfFloat(diffuse ? .86 * light / (1 + light * 1.35) : light);
    });
    const alpha = T.DataUtils.toHalfFloat(1);
    // 天穹采用渲染天气，实拍海岸环境只用于玻璃、喷口与金属的粗糙反射。
    for (let row = 0; row < canvas.height; row++) {
      const source = (canvas.height - 1 - row) * canvas.width * 4;
      const target = row * canvas.width * 4;
      for (let x = 0; x < canvas.width * 4; x += 4) {
        radiance[target + x] = curve[data[source + x]];
        radiance[target + x + 1] = curve[data[source + x + 1]];
        radiance[target + x + 2] = curve[data[source + x + 2]];
        radiance[target + x + 3] = alpha;
      }
    }
    const texture = new T.DataTexture(radiance, canvas.width, canvas.height, T.RGBAFormat, T.HalfFloatType);
    texture.mapping = T.EquirectangularReflectionMapping;
    texture.colorSpace = T.LinearSRGBColorSpace;
    texture.needsUpdate = true;
    return texture;
  }

  // 天空与远海共享同一地平线散射颜色，水面边界在远景中自然消失。
  const horizonShader = `
    uniform vec3 horizonMist, sunDirection;
    uniform float sunlight, warmth;
    vec3 horizonGlow(vec3 ray) {
      vec2 horizontal = ray.xz / max(length(ray.xz), 0.00001);
      float facing = max(dot(horizontal, normalize(sunDirection.xz)), 0.0);
      vec3 scattering = mix(vec3(.12, .072, .034), vec3(.47, .20, .065), warmth);
      return horizonMist + scattering * sunlight * pow(facing, mix(15.0, 7.0, warmth));
    }
  `;

  const cloudLayerShader = `
    uniform sampler2D cloudAtlas;
    const float cloudHeight = 66.0;
    float lowCloud(vec2 position, float time, float windStrength) {
      float cycle = time * 0.002618;
      vec2 p = position + vec2(sin(cycle), cos(cycle) - 1.0) * vec2(115.0, 44.0) * windStrength;
      vec2 uv = vec2(.58 + dot(p, vec2(.00105, .00032)), .43 + dot(p, vec2(-.00041, .00128)));
      float edge = smoothstep(.08, .26, uv.y) * (1.0 - smoothstep(.64, .94, uv.y));
      return edge * smoothstep(.35, .87, texture2D(cloudAtlas, uv).r);
    }
  `;

  // 云的轮廓和明暗来自同一张实拍图，颜色、太阳和海雾跟随现有天气。
  function skyDome(scene, air, cloudAtlas, tier) {
    const sky = new T.Mesh(new T.SphereGeometry(720, 32, 20), new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      defines: cloudAtlas ? { CLOUD_ATLAS: 1, ...(tier === 'low' ? {} : { CLOUD_MOTION: 1 }),
        ...(tier === 'high' ? { CLOUD_NEAR: 1 } : {}) } : {},
      uniforms: {
        cloudAtlas: { value: cloudAtlas },
        zenith: { value: new T.Color(0x296194) },
        vapor: { value: new T.Color(0xe0e7ed) },
        underside: { value: new T.Color(0x65798d) },
        amber: { value: new T.Color(0xe6a783) },
        glow: { value: new T.Color(0xffe6c0) },
        ...air,
      },
      vertexShader: `varying vec3 ray;
        varying vec2 cloudUv;
        void main() {
          ray = (modelMatrix * vec4(position, 1.0)).xyz - cameraPosition;
          // 球面顶点在经度接缝两侧各有自己的 UV，纹理采样能保留正常的 mip 层。
          cloudUv = vec2(uv.x + .025, uv.y * 2.0 - 1.0);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          // 天幕在不透明地景之后绘制，只给还没有写入深度的像素着色。
          gl_Position.z = gl_Position.w;
        }`,
      fragmentShader: `${horizonShader}
        ${cloudLayerShader}
        uniform vec3 zenith, vapor, underside, amber, glow;
        uniform float menuTone, cloudiness, mistiness, wind, oceanTime, consoleLook;
        varying vec3 ray;
        varying vec2 cloudUv;
        void main() {
          vec3 direction = normalize(ray);
          vec3 horizon = horizonGlow(direction);
          // 地平线以下云层的混合权重为零，直接使用原本的地平线颜色。
          if (direction.y <= 0.0) {
            gl_FragColor = vec4(horizon, 1.0);
            #include <colorspace_fragment>
            return;
          }
          float height = max(0.0, direction.y);
          vec3 sunset = sunDirection;
          float align = max(dot(direction, sunset), 0.0);
          float lowGlow = exp(-pow((direction.y - 0.022) * 7.25, 2.0));
          float warmBand = pow(align, 7.5) * lowGlow;
          float cover = smoothstep(.48, .90, cloudiness);
          if (consoleLook > .5) {
            // 用色块绘出云底和受光边缘，保留云图轮廓，抹去摄影纹理里的细碎亮点。
            vec3 upper = mix(vec3(.041,.16,.36), vec3(.115,.13,.25), warmth);
            vec3 backdrop = mix(horizon, mix(upper, horizonMist * .68, cover), smoothstep(.025,.54,height));
            vec2 plate = vec2(cover, .42);
            #ifdef CLOUD_ATLAS
              vec2 drift = vec2(sin(oceanTime * .002618) * .025 * wind, 0.0);
              plate = texture2D(cloudAtlas, cloudUv + drift, 2.6).rg;
            #endif
            float cloudMass = mix(smoothstep(.16,.76,plate.r), .94, cover * .72);
            vec3 cloudBase = mix(vec3(.25,.34,.49), vec3(.32,.24,.32), warmth);
            vec3 cloudLight = mix(vec3(.84,.89,.92), vec3(1.0,.68,.45), warmth * (.45 + .55 * align));
            vec3 paint = mix(cloudBase, cloudLight, smoothstep(.15,.67,plate.g));
            paint = mix(paint, horizonMist * (.65 + .40 * plate.g), cover * .72);
            vec3 result = mix(backdrop, paint, cloudMass * smoothstep(.012,.13,height));
            float sun = smoothstep(.99978,.99994,align) + .33 * pow(align,120.0) + .12 * warmBand;
            result += glow * sun * sunlight * (1.0 - .83 * cloudMass);
            result = mix(horizon, result, smoothstep(0.0,.064,height) * (1.0 - .83 * mistiness));
            gl_FragColor = vec4(result, 1.0);
            #include <colorspace_fragment>
            return;
          }
          vec3 zenithColor = mix(zenith, vec3(.052, .092, .17), warmth * .66);
          vec3 sky = mix(horizon, mix(zenithColor, horizon * .80, cover), smoothstep(0.023, 0.58, height));
          vec3 coastalBlue = mix(vec3(0.33, 0.51, 0.64), vec3(0.038, 0.116, 0.22), smoothstep(0.016, 0.61, height));
          sky = mix(sky, coastalBlue, 0.82 * menuTone * sunlight);
          sky = mix(sky, amber, warmBand * mix(0.18, 0.53, warmth) * sunlight);
          sky = mix(sky, vec3(0.64, 0.31, 0.16), 0.26 * menuTone * sunlight * lowGlow * pow(align, 2.6));

          float cloud = cover * .66;
          float litFace = .39;
          #ifdef CLOUD_ATLAS
            vec2 uv = cloudUv;
            #ifdef CLOUD_MOTION
              uv.x += sin(oceanTime * .002618) * .032 * wind;
            #endif
            vec2 photo = texture2D(cloudAtlas, uv).rg;
            cloud = mix(smoothstep(.19 - cover * .12, .93 - cover * .31, photo.r), .95, cover * .63);
            litFace = pow(photo.g, 1.42);
          #endif
          vec3 cloudShade = mix(underside, vec3(.135, .151, .225), warmth * .78);
          vec3 cloudEdge = mix(vapor, vec3(1.0, .65, .39), warmth * sunlight * (.31 + .46 * align));
          vec3 ceiling = mix(cloudShade, cloudEdge, litFace * .83 + .04);
          ceiling = mix(ceiling, horizonMist * (.71 + .27 * litFace), cover * .77);
          ceiling = mix(ceiling, amber * (.45 + litFace * .55), warmth * .46 * lowGlow * sunlight);
          ceiling += amber * warmBand * sunlight * (0.15 + 0.23 * litFace);
          ceiling += glow * pow(align, 7.0) * litFace * (1.0 - menuTone) * 0.15 * sunlight;
          float twilightBreak = pow(align, 66.0) * exp(-pow(direction.y * 15.0 - 0.78, 2.0));
          vec3 result = mix(sky, ceiling, cloud * smoothstep(.005, .16, height));
          #ifdef CLOUD_NEAR
            // 近层薄云固定在世界坐标，通过实际飞行产生视差，并与海面使用同一张云影。
            float layerHeight = cloudHeight - cameraPosition.y;
            if (height > .08 && layerHeight > .5) {
              vec2 point = cameraPosition.xz + direction.xz * (layerHeight / height);
              float nearCloud = lowCloud(point, oceanTime, wind) * smoothstep(.08, .28, height);
              nearCloud *= (1.0 - cover * .59) * smoothstep(.5, 7.0, layerHeight);
              vec3 rimLight = mix(vec3(.70, .79, .86), vec3(1.0, .64, .38), warmth * (.29 + .5 * align));
              result = mix(result, rimLight, nearCloud * .26);
            }
          #endif
          result += glow * twilightBreak * (1.0 - cloud * 0.88) * 0.73 * sunlight;
          result += vec3(0.21, 0.076, 0.018) * warmth * sunlight * lowGlow * pow(align, 4.5) * (0.36 + cloud * 0.27);
          float lowerCloudLight = exp(-14.0 * max(0.0, direction.y - .083)) * pow(align, 3.1);
          result = mix(result, vec3(0.91, 0.43, 0.22), warmth * sunlight * lowerCloudLight * 0.17);
          float sunBody = smoothstep(.999962, .999985, align);
          float halo = pow(align, 147.0);
          float glare = pow(align, 27.0);
          result += (vec3(1.1, 0.67, 0.37) * (halo * 0.48 + glare * mix(0.18, 0.115, menuTone)) +
            vec3(1.0, 0.95, 0.77) * sunBody * 1.31) * (1.0 - cloud * .79) * sunlight;
          float northwest = smoothstep(0.0, .6, -direction.x + .33) * smoothstep(.08, .32, height);
          result *= 1.0 - .31 * northwest * menuTone;
          result = mix(result, horizon, mistiness * (1.0 - .30 * height));
          result = mix(horizon, result, smoothstep(0.0, 0.064, direction.y));
          // 极高天光在此合成，普通档直接输出当前天空。
          gl_FragColor = vec4(result, 1.0);
          #include <colorspace_fragment>
        }`,
    }));
    sky.name = '滨海天穹';
    sky.renderOrder = 2;
    scene.add(sky);
    return sky;
  }

  // 万米彩蛋共用天穹球面。星云和星点固定在同一组世界方向，转头和翻滚时不会贴着屏幕走。
  function starDome(sky) {
    const random = randomSequence(1211);
    const pixels = new Uint8Array(128 * 128 * 4);
    for (let i = 0; i < pixels.length; i++) pixels[i] = random() * 256;
    const noise = new T.DataTexture(pixels, 128, 128);
    noise.wrapS = noise.wrapT = T.RepeatWrapping;
    noise.magFilter = noise.minFilter = T.LinearFilter;
    noise.needsUpdate = true;
    const fade = { value: 0 };
    const orbit = { value: new T.Matrix3() }, rotation = new T.Matrix4();
    const depth = { value: 0 }, hole = { value: new T.Vector4() }, clock = { value: 0 };
    const limb = { value: 0 };
    const solar = { value: new T.Vector4(0, 0, -1, 0) }, flare = { value: new T.Vector3() };
    const direction = new T.Vector3();
    const drift = { value: new T.Vector3() };
    const detailed = window.AirshowQuality?.settings?.detail !== 0;
    // 星点与星云共用遮挡轮廓，近处的星球和黑洞内部不会透出背景星光。
    const spaceCode = `
      uniform float depth, limb;
      uniform mat3 orbit;
      uniform vec4 hole, solar;
      uniform vec3 flare;
      vec2 planet(vec3 v) {
        vec2 p = v.xy - vec2(-.51 - .42 * smoothstep(19.,28.,depth), .075);
        p.x *= 1.17;
        return mat2(.934,-.358,.358,.934) * p / (.185 + .13*smoothstep(11.,24.,depth));
      }
      vec2 moon(vec3 v) {
        return (v.xy - vec2(.49,.19 - .01*(depth-16.))) * vec2(1.15,1.) / .061;
      }
      float shell(vec3 v) {
        return smoothstep(11.,15.,depth) * (1. - smoothstep(23.,28.,depth)) * smoothstep(0.,.24,-v.z);
      }
    `;
    const dome = new T.Mesh(sky.geometry, new T.ShaderMaterial({
      // 先写入星幕深度，避免随后绘制的半透明跑道和树林穿到星空前面。
      side: T.BackSide, transparent: true,
      uniforms: { fade, dust: { value: noise }, orbit, depth, hole, clock, limb, solar, flare },
      vertexShader: `varying vec3 ray;
        void main() {
          ray = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: `varying vec3 ray;
        uniform sampler2D dust;
        uniform float fade;
        uniform float clock;
        ${spaceCode}
        vec3 ringWorld(vec2 p, vec3 sky) {
          float r = length(p);
          if (r > 2.24) return sky;
          float rings = length(p * vec2(1., 4.35));
          vec3 col = sky;
          if (r < 1.18) {
            vec3 n = vec3(p, sqrt(max(0., 1.-r*r)));
            // 纬线绕球面弯曲，以低频湍流扭动细云带，环面在背光区留下窄阴影。
            float day = max(0., dot(n, vec3(.91,.35,-.14)));
            vec2 uv = vec2(n.x*.12 + clock*.0006, n.y - n.z*.235);
            vec2 eddy = texture2D(dust, uv * vec2(.86,.083)).gb;
            float lat = uv.y + (eddy.x-.5)*.036 + .008*sin(uv.x*82.+eddy.y*4.);
            vec2 streak = texture2D(dust, vec2(uv.x*.31,lat*.67)).ra;
            float clouds = .53 + .21 * sin(29.*lat + eddy.y) + .16*streak.x + .14*streak.y;
            vec3 gas = mix(vec3(.016,.037,.22),vec3(.29,.89,1.),clouds*clouds);
            gas = mix(gas, vec3(.83,.55,.81),smoothstep(.69,.87,streak.x)*.33);
            float shadow = smoothstep(.05,.085,lat)*(1.-smoothstep(.18,.20,lat));
            gas *= day*(1.-shadow*.58) + .009;
            col = mix(gas, col, smoothstep(.987,1.0,r));
            float halo = exp(-abs(1.-r)*34.) + .38*exp(-abs(1.-r)*14.);
            col += vec3(.09,.46,1.) * (.065 + day) * halo * (1.-smoothstep(1.1,1.18,r));
          }
          if ((p.y < 0. || r > 1.) && rings < 2.22) {
            float grain = texture2D(dust, vec2(.45, rings * .58)).r;
            float disk = smoothstep(1.12,1.29,rings) * (1.-smoothstep(1.76,2.21,rings));
            disk *= .09 + .91 * smoothstep(.021,.048,abs(rings-1.58));
            disk *= .22 + .78 * smoothstep(.006,.019,abs(rings-1.85));
            float penumbra = smoothstep(-1.23,-.83,p.x + .92*abs(p.y));
            vec3 ice = mix(vec3(.11,.32,.84),vec3(.98,.78,.55), smoothstep(1.2,1.77,rings));
            col = mix(col, ice * (.075 + .925*penumbra), disk * (.21+.66*grain));
          }
          return col;
        }
        vec3 spiral(vec2 point, float zoom) {
          vec2 p = mat2(.953,-.303,.303,.953) * point * vec2(1.,2.38) * zoom;
          float r = length(p);
          if (r > 1.1) return vec3(0.);
          float a = atan(p.y, p.x+.00001) + 4.4 * log(.18 + r);
          vec2 q = vec2(cos(a),sin(a)) * r;
          float cloud = texture2D(dust,q*.13).r*.64 + texture2D(dust,p*.81).g*.36;
          float arm = .5+.5*cos(3.*a+cloud*3.3);
          float halo = exp(-r*4.8);
          vec3 stars = mix(vec3(.21,.29,.84), vec3(.68,.47,.99), cloud);
          vec3 light = stars * (arm*arm+.08) * cloud*cloud * halo * 7.;
          light += vec3(1.,.63,.34) * (halo*.18 + 3.2*exp(-r*14.));
          return light * (1.-smoothstep(.75,1.1,r));
        }
        vec3 singularity(vec3 v, vec3 sky) {
          vec3 side = normalize(cross(abs(hole.y) < .98 ? vec3(0.,1.,0.) : vec3(0.,0.,1.),hole.xyz));
          vec2 p = vec2(dot(v,side),dot(v,cross(hole.xyz,side))) / hole.w;
          p = mat2(.978,.208,-.208,.978) * p;
          float r = length(p);
          if (r > 6.) return sky;
          // 远侧光带沿暗核弯曲，近侧盘面有多层明暗交替的旋转纹理。
          float arc = length(p * vec2(.85, p.y>0. ? .87 : .96));
          float disk = length(vec2(p.x,p.y*6.8));
          float bend = smoothstep(.25, .65, abs(p.y));
          float warp = mix(disk, arc, bend);
          float u = atan(p.y*4., p.x+.00001);
          vec2 swirl = vec2(cos(u),sin(u)) * warp;
          float eddy = texture2D(dust,swirl*.045+clock*.008).a;
          float grain = texture2D(dust,vec2(warp*.24+.022*eddy, swirl.y*.013 - .046*clock)).g;
          float hot = .32 + .5 * grain + .16 * sin(warp*44.+eddy*6.+u*2.-clock*2.);
          float belt = (1.-smoothstep(1.22,1.86,arc)) * smoothstep(1.,1.16,r);
          belt += (1.-smoothstep(1.3,4.7,disk)) * (.3+.7*hot) + .8*exp(-abs(p.y)*17.-abs(p.x)*.32);
          float rim = exp(-abs(r-1.02)*48.);
          float haze = exp(-abs(r-1.)*2.8) + .47 * exp(-disk*.84);
          vec3 fire = mix(vec3(.98,.11,.024),vec3(1.,.87,.6),hot*hot);
          vec3 col = sky + vec3(.41,.057,.012)*haze + fire * belt * hot * (1.34-.24*p.x);
          return mix((col + vec3(1.9,1.14,.57)*rim) * smoothstep(.982,1.009,r),sky,smoothstep(4.5,6.,r));
        }
        // 使用世界下方作球心，入轨姿态只影响远方星系。复用星云噪声绘制海岸、云带和夜灯。
        vec3 earth(vec3 d, float edge) {
          vec2 p = d.xz * inversesqrt(1.-limb*limb);
          vec3 n = vec3(p, sqrt(max(0.,1.-dot(p,p))));
          vec2 uv = p / (1.+.52*n.z);
          vec3 low = texture2D(dust, uv*.054).rgb;
          vec3 mid = texture2D(dust, uv*.185).rgb;
          vec3 fine = texture2D(dust, uv*.75).rgb;
          vec3 detail = texture2D(dust, uv*3.2).rgb;
          float height = dot(vec4(low.r,mid.r,fine.r,detail.r),vec4(.55,.26,.14,.05));
          float land = smoothstep(.558,.575,height);
          vec3 ocean = mix(vec3(.002,.021,.09),vec3(.01,.28,.40),smoothstep(.48,.57,height));
          vec3 coast = mix(vec3(.039,.13,.077),vec3(.43,.33,.16),smoothstep(.54,.76,height));
          vec2 curl = uv + .10 * (low.gb-.5) + .032 * (mid.gb-.5);
          float clouds = texture2D(dust, curl*vec2(.085,.24)).g*.53 + .25*mid.b + .15*fine.g + .07*detail.b;
          float cover = smoothstep(.48,.72,clouds);
          float day = dot(n, normalize(vec3(-.64,-.72,.41)));
          vec3 albedo = mix(ocean,coast,land) * (.55+.55*fine.b);
          vec3 color = mix(albedo,vec3(.85,.93,1.)*(.63+.37*detail.b),cover)*(.025+max(day,0.));
          float lights = smoothstep(.8,.99,detail.g)*smoothstep(.55,.8,fine.r);
          color += vec3(1.,.47,.12)*lights*land*(1.-cover)*(1.-smoothstep(-.32,.02,day));
          color += vec3(.015,.19,.57)*exp(-max(edge,0.)*8.)*(.19+max(day,0.));
          return color;
        }
        // 同一张噪声图生成日面颗粒、拱形日珥和随角度变化的冕流，不加全屏后处理。
        vec3 corona(vec3 d, vec3 sky) {
          float r = length(cross(d,solar.xyz)) / .113;
          float age = max(0.,flare.z);
          float wave = 1. + 5.8 * age;
          vec3 gold = vec3(1.,.33,.055);
          if (r < 3.4) {
            vec3 east = normalize(cross(solar.xyz, abs(solar.y)<.94 ? vec3(0,1,0) : vec3(1,0,0)));
            vec2 p = vec2(dot(d,east),dot(d,cross(east,solar.xyz))) / .113;
            vec2 radial = p / max(r,.001);
            vec3 grain = texture2D(dust,radial*.078 + .002*clock).rgb;
            float flash = max(0.,1.-flare.y*4.) * .52 + .38*flare.x;
            float halo = exp(-abs(r-1.)*2.6);
            float disc = (1.-smoothstep(.98,1.012,r))*(1.-smoothstep(.025,.38,age));
            if (disc > 0.) {
              vec2 uv = p/(1.+sqrt(max(0.,1.-r*r))) + vec2(.004*clock,0.);
              vec3 pores = texture2D(dust,uv*.15).rgb;
              float cells = .62*pores.r + .38*texture2D(dust,uv*.48+.019*pores.gb).g;
              vec3 plasma = mix(vec3(.88,.075,.002),vec3(1.55,.89,.29),cells);
              sky = mix(sky,plasma + vec3(.42,.29,.12)*(1.-r*r) + flash + 2.*age, disc);
            }
            float arc = min(abs(length(p+vec2(.82,.49))-.28), abs(length(p-vec2(.91,.22))-.21));
            float loopGlow = exp(-arc*54.)*smoothstep(.92,1.02,r)*(.35+grain.g);
            float rays = exp(-abs(r-1.-1.7*age)*(5.-3.*grain.r));
            float rim = exp(-abs(r-1.)*52.);
            sky += solar.w*gold*(halo*(.20+flash)+rim+loopGlow+rays*grain.b*grain.b) * (1.-smoothstep(.12,1.18,age));
            sky += vec3(1.,.71,.39)*exp(-age*2.8)*smoothstep(0.,.09,age)*(rays*grain.r*4.+halo);
          }
          if (age>0.) {
            float front = abs(r-wave);
            sky += (vec3(.54,.88,1.)*exp(-front*24.) + gold*exp(-front*4.)) *
              (1.-smoothstep(.3,1.65,age)) * smoothstep(0.,.07,age);
          }
          return sky;
        }
        vec3 starField(vec3 d, vec3 v) {
          float latitude = dot(d, normalize(vec3(.32, -.32, .89)));
          vec2 p = vec2(d.x - d.y, latitude) + d.z * vec2(.28, .12);
          vec2 cloud = texture2D(dust, p * .043).rg * .49
                     + texture2D(dust, p * .105).gb * .26
                     + texture2D(dust, p * .25).ba * .15
                     + texture2D(dust, p * .73).ar * .10;
          float lane = latitude + (cloud.x - .5) * .27;
          float band = exp(-abs(lane) * 6.5);
          float rift = smoothstep(.0, .068, abs(lane + (cloud.y - .5) * .16));
          float glow = band * (.22 + .78 * rift) * cloud.y * cloud.y;
          vec3 tint = mix(vec3(.008,.34,1.12), vec3(1.,.082,.44), smoothstep(.29,.71,cloud.x));
          float core = pow(max(0.0, dot(d, normalize(vec3(.82,.56,-.1)))), 6.0);
          vec3 night = vec3(.001,.002,.009) + vec3(.006,.011,.044) * cloud.x;
          night += glow * (tint + core * vec3(.74,.46,.19));
          float beyond = smoothstep(23.,30.,depth);
          float veil = abs(v.y - .32*v.x + .25 - cloud.y*.29);
          night += mix(vec3(.013,.18,.48),vec3(.24,.026,.52),cloud.x) * exp(-veil*6.) * cloud.x*cloud.x;
          float approach = shell(v);
          if (approach > 0.) {
            night = mix(night, ringWorld(planet(v),night), approach);
            vec2 q = moon(v);
            float m = length(q);
            if (m < 1.23) {
              vec3 n = vec3(q,sqrt(max(0.,1.-m*m)));
              float lit = max(0., dot(n,vec3(-.87,.45,-.24)));
              float stone = texture2D(dust,q*.083).b;
              vec3 ash = vec3(.004,.006,.018) + vec3(.83,.53,.41)*lit*(.36+.66*stone);
              night = mix(night,ash,approach*(1.-smoothstep(.95,1.,m)));
              night += vec3(.97,.55,.31)*lit*exp(-abs(1.-m)*23.)*approach;
            }
          }
          night *= 1.-beyond*.74;
          if (beyond > 0. && v.z < 0.) night += beyond * smoothstep(0.,.25,-v.z) * spiral(v.xy+vec2(.49,-.11),mix(1.7,4.,smoothstep(27.,54.,depth)));
          if (solar.w>0. && dot(d,solar.xyz)>.05) night = mix(night,corona(d,night),solar.w);
          return night;
        }
        void main() {
          vec3 d = normalize(ray);
          vec3 v = orbit * d;
          float edge = (-d.y - limb) / (1.-limb);
          // 球面内跳过被遮挡的星云和行星，蓝色大气弧始终跟随真实地平线。
          vec3 night = vec3(0.);
          if (edge < .006) night = starField(d,v);
          // 大气弧上方的极光帘沿水平切线缓慢流动，地平线以外不采样。
          if (edge>-.24 && edge<0. && depth<30.) {
            vec2 strip = normalize(d.xz);
            vec3 fold = texture2D(dust,strip*.045 + clock*.0008).rgb;
            float h = -edge - .015 - .048*fold.r;
            float threads = texture2D(dust,strip*.85 + fold.gb*.038 + h*.065).g;
            float veil = smoothstep(-.017,.004,h)*(1.-smoothstep(.0,.15,h))*(.23+.77*threads);
            night += mix(vec3(.015,.88,.43), vec3(.32,.09,.82),smoothstep(.01,.12,h)) *
              veil * smoothstep(.12,.72,fold.g) * (1.-smoothstep(19.,30.,depth));
          }
          if (edge > -.006) night = mix(night,earth(d,edge),smoothstep(-.006,.006,edge));
          if (edge > -.34) {
            float rim = exp(-abs(edge)*99.) + .32*exp(-abs(edge)*16.);
            night += vec3(.06,.48,1.24)*rim*(.66-dot(d.xz,vec2(.23,.29)));
          }
          float facing = dot(v,hole.xyz);
          if (hole.w > 0. && facing > 0.) night = mix(night,singularity(v,night),smoothstep(0.,.28,facing));
          gl_FragColor = vec4(night, fade);
          #include <colorspace_fragment>
        }`
    }));
    // 星幕位于飞机与远处海面之间，俯视时也能遮住地景，近处的机身和尾焰照常显示。
    dome.name = '万米星空';
    dome.scale.setScalar(1 / 6);
    dome.renderOrder = -2;
    const positions = new Float32Array(11500 * 3);
    const point = new T.Vector3();
    for (let i = 0; i < positions.length; i += 3) {
      point.setFromSphericalCoords(710, Math.acos(2 * random() - 1), turn * random()).toArray(positions, i);
    }
    const stars = new T.Points(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(positions, 3)),
      new T.ShaderMaterial({
        transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { fade, orbit, depth, hole, limb, solar, flare },
        vertexShader: `varying vec3 light;
          ${spaceCode}
          void main() {
            float power = pow(fract(position.z * .719), 6.0);
            light = mix(vec3(.50,.71,1.), vec3(1.,.82,.58), fract(position.y * .71)) * (.28 + power * 2.4);
            vec3 v = orbit * normalize(position);
            if (dot(normalize(position),solar.xyz)>.9936 && flare.z<.3) light *= 1.-solar.w;
            if (v.z < 0. && (length(planet(v)) < 1. || length(moon(v)) < 1.)) light *= 1.-shell(v);
            // 靠近暗核时星光沿吸积盘外侧向两边弯折，离开后回到原来的方向。
            vec3 star = position;
            if (hole.w > 0. && dot(v,hole.xyz) > 0.) {
              vec3 tangent = v - hole.xyz * dot(v,hole.xyz);
              float separation = length(tangent) / hole.w;
              float pull = (1.-smoothstep(1.,4.,separation))*smoothstep(0.,.28,dot(v,hole.xyz)) / (separation*separation+.38);
              vec3 bent = normalize(v + tangent*pull);
              star = (bent * orbit) * 710.;
              light *= smoothstep(1.01,1.18,length(cross(bent,hole.xyz))/hole.w);
            }
            light *= smoothstep(-.006,.003,star.y/710.+limb);
            light *= 1.-.58*smoothstep(23.,30.,depth);
            gl_PointSize = 2.6 + power * 9.0;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(star, 1.);
          }`,
        fragmentShader: `varying vec3 light;
          uniform float fade;
          void main() {
            vec2 p = gl_PointCoord - .5;
            float r = dot(p,p);
            gl_FragColor = vec4(light, fade * (exp(-r * 88.) + .13 * exp(-r * 16.)));
            #include <colorspace_fragment>
          }`
      }));
    stars.renderOrder = -1;
    dome.add(stars);
    // 一批碎岩占据航道周围的三维空间。按相机位移循环取样，远近两端淡隐，回放拖动无需重建粒子。
    const belt = new T.InstancedBufferGeometry();
    const rock = new T.IcosahedronGeometry(1, detailed ? 1 : 0);
    belt.setAttribute('position', rock.getAttribute('position'));
    const seeds = new Float32Array((detailed ? 320 : 104) * 4);
    for (let i = 0; i < seeds.length; i++) seeds[i] = random();
    belt.setAttribute('seed', new T.InstancedBufferAttribute(seeds, 4));
    const rocks = new T.Mesh(belt, new T.ShaderMaterial({
      transparent: true, depthWrite: false, extensions: { derivatives: true },
      uniforms: { fade, clock, depth, drift, dust: { value: noise } },
      vertexShader: `attribute vec4 seed;
        uniform float clock, depth, fade;
        uniform vec3 drift;
        varying vec3 facet;
        varying float opacity;
        void main() {
          vec3 center = (fract(seed.xyz-drift) - .5) * 216.;
          float dist = length(center);
          opacity = fade * smoothstep(11.,15.,depth) * (1.-smoothstep(24.,35.,depth));
          opacity *= smoothstep(8.,24.,dist) * (1.-smoothstep(79.,106.,dist));
          vec3 v = position * (.77 + .24*sin(dot(position,seed.xyz*12.) + seed.w*26.));
          v.xy *= vec2(.65 + seed.x,.56 + seed.y*.54);
          float angle = clock*(seed.z-.5)*.46 + seed.w*30.;
          float c = cos(angle), s = sin(angle);
          v.xz = mat2(c,s,-s,c)*v.xz;
          v.xy = mat2(s,-c,c,s)*v.xy;
          facet = v;
          vec3 pos = center + v * (.12 + 2.68 * pow(seed.w,5.));
          gl_Position = projectionMatrix * modelViewMatrix * vec4(pos*6.,1.);
        }`,
      fragmentShader: `uniform sampler2D dust;
        varying vec3 facet;
        varying float opacity;
        void main() {
          vec3 n = normalize(cross(dFdx(facet),dFdy(facet)));
          float ice = texture2D(dust, (facet.xy+facet.z*.45)*.14).a;
          float lit = max(0.,dot(n,vec3(.61,.52,-.59)));
          float rim = max(0.,dot(n,vec3(-.73,-.13,.67)));
          vec3 color = vec3(.004,.007,.021) + (vec3(.44,.56,.87)*lit + vec3(.13,.042,.15)*rim) * (.26+.64*ice);
          gl_FragColor = vec4(color,opacity);
          #include <colorspace_fragment>
        }`
    }));
    rocks.frustumCulled = false;
    rocks.renderOrder = -.5;
    dome.add(rocks);
    dome.userData.update = (t, eye) => {
      if (t?.spaceFrame) orbit.value.setFromMatrix4(rotation.makeRotationFromQuaternion(t.spaceFrame));
      else orbit.value.identity();
      depth.value = t?.spaceFrame ? t.altitude / 1000 : 0;
      // 飞得越高，脚下的地平线越收拢，深空仍留有足够大的返航参照。
      limb.value = .085 + .88 * T.MathUtils.smoothstep(depth.value, 9, 46);
      clock.value = t?.time || 0;
      if (t?.sun) {
        const { axis, hits, hitAt, burstAt } = t.sun;
        const age = burstAt === null ? -1 : t.time - burstAt;
        const intensity = T.MathUtils.smoothstep(depth.value, 11, 16) * (1 - T.MathUtils.smoothstep(depth.value, 30.5, 32));
        solar.value.set(axis.x, axis.y, axis.z, age > 1.7 ? 0 : intensity);
        flare.value.set(hits / 6, t.time - hitAt, age);
      } else solar.value.w = 0;
      rocks.visible = depth.value > 11 && depth.value < 35;
      if (rocks.visible) drift.value.copy(eye).multiplyScalar(.32 / 216);
      if (t?.blackHole) {
        const distance = direction.subVectors(t.blackHole.center, eye).length();
        direction.normalize().applyMatrix3(orbit.value);
        hole.value.set(direction.x, direction.y, direction.z, t.blackHole.radius / Math.max(distance, .01));
      } else hole.value.w = 0;
    };
    return dome;
  }

  // 穿过视界后才创建这段星隧。复用星空噪声，不再绘制地形、飞行器或座舱。
  function createStarPass(dust) {
    const backdrop = new T.Scene();
    const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const uniforms = { dust, clock: { value: 0 }, aspect: { value: 1 } };
    const tunnel = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({
      uniforms, depthWrite: false, depthTest: false,
      vertexShader: `
        uniform float aspect;
        varying vec2 p;
        void main() {
          p = position.xy * vec2(aspect, 1.);
          gl_Position = vec4(position.xy, 0., 1.);
        }`,
      fragmentShader: `
        varying vec2 p;
        uniform sampler2D dust;
        uniform float clock;
        void main() {
          float t = clock;
          // 暖色视界收缩，冷色星云沿弯折光路向两侧铺开，随后短暂凝止。
          float open = smoothstep(0., 1.23, t);
          float freeze = smoothstep(1.28, 1.85, t);
          float collapse = smoothstep(2.55, 3.32, t);
          float phase = mix(t, 1.78, freeze) + collapse * .48;
          float r = max(length(p), .0001);
          float a = atan(p.y,p.x+.00001) + .13 * log(.11+r) - .21 * phase;
          float horizon = mix(1.51,.11,open) * (1.-collapse);
          float offset = r-horizon;
          float edge = abs(offset);
          float spiral = a + .52 * log(.08+edge);
          vec2 path = vec2(cos(spiral),sin(spiral));
          vec2 q = path * (.06 + .19*edge) - phase * .026;
          vec3 clouds = texture2D(dust, q*.42).rgb * .56 + texture2D(dust,q*1.27).rgb * .29
                      + texture2D(dust,q*3.7).rgb * .15;
          float strand = texture2D(dust,vec2(a*1.27324,log(r+.04)*.08-.11*phase)).g;
          float density = max(0.,clouds.r + .35*clouds.b - .45);
          vec3 blue = mix(vec3(.026,.36,1.),vec3(.52,.06,1.),smoothstep(-.82,.6,sin(a*2.+clouds.g*3.)));
          vec3 hue = mix(vec3(1.,.25,.044),blue,smoothstep(.08,.8,open));
          vec3 ice = mix(vec3(1.,.72,.33),vec3(.45,.94,1.),open);
          vec3 col = vec3(.001,.002,.009);
          float rays = pow(strand,6.) * (.36 + .94*clouds.b);
          col += hue * (.022 + density*density*2.75 + rays) * exp(-r*.9);
          col += hue * exp(-edge*7.) * (.16 + .72*strand);
          col += ice * exp(-edge*37.) * (.17 + clouds.g);
          col *= smoothstep(-.012,.009,offset);
          col += ice * exp(-edge*236.) * 2.4;
          // 弯曲的细光弧在暗核周围逐层展开。
          float arc = abs(fract(log(.012+edge)*2.1 - phase*.68 + sin(a*3.)*.17)-.5);
          col += ice * exp(-arc*51.) * clouds.g * clouds.g * exp(-edge*6.) * step(0.,offset);
          float plane = abs(p.y+.08*p.x+.12*p.x*p.x);
          col += ice * exp(-plane*68.-abs(p.x)*2.5) * (.48+.36*strand) * smoothstep(-.01,.01,offset);
          col += vec3(.64,.84,1.) * exp(-r*14.) * freeze * (.3+collapse);
          gl_FragColor = vec4(col * (1.-smoothstep(2.88,3.4,t)), 1.);
          #include <colorspace_fragment>
        }`
    }));
    tunnel.frustumCulled = false;
    backdrop.add(tunnel);
    // 每对顶点沿同一条三维轨迹投影。冲过视界时拉出星轨，减速后收束为星点。
    const count = window.AirshowQuality?.settings?.detail === 0 ? 1500 : 3400;
    const seeds = new Float32Array(count * 6);
    const random = randomSequence(594);
    for (let i = 0; i < count; i++) {
      const angle = random() * turn, z = random();
      seeds.set([angle, z, 0, angle, z, 1], i * 6);
    }
    const lines = new T.LineSegments(new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(seeds,3)),
      new T.ShaderMaterial({
        uniforms, transparent: true, blending: T.AdditiveBlending, depthTest: false, depthWrite: false,
        vertexShader: `
          uniform float aspect;
          uniform float clock;
          varying vec3 light;
          void main() {
            float t = clock;
            float stop = smoothstep(1.12,1.88,t);
            float fall = smoothstep(2.53,3.36,t);
            float power = fract(position.y*73.13);
            float travel = 1. - pow(1.-min(1.,t/1.89),2.);
            float z = fract(position.y - travel*(.94+power*.71));
            float r = (.12+power*.16)/(.04+z);
            r *= (1.-fall) * (1.-position.z*(.005 + .36*(1.-stop) + fall*.42));
            float a = position.x + .17*travel + .036*log(r+.02) + fall*.4;
            vec2 xy = vec2(cos(a)/aspect,sin(a))*r;
            gl_Position = vec4(xy,0.,1.);
            light = mix(vec3(.35,.64,1.),vec3(.94,.79,1.),power) * (.19+.81*power);
            light *= smoothstep(.32,1.12,t) * (1.-fall) * (1.-smoothstep(.64,1.,z)) * (1.-.79*position.z);
          }`,
        fragmentShader: `varying vec3 light; void main(){gl_FragColor=vec4(light,1.);}`
      }));
    lines.frustumCulled = false;
    backdrop.add(lines);
    return (renderer, time) => {
      uniforms.clock.value = time;
      uniforms.aspect.value = renderer.domElement.width / renderer.domElement.height;
      renderer.render(backdrop, camera);
    };
  }

  function canvasTexture(width, height, paint) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    paint(canvas.getContext('2d'), width, height);
    const texture = new T.CanvasTexture(canvas);
    texture.colorSpace = T.SRGBColorSpace;
    return texture;
  }

  // 从实拍贴图的明暗推法线，岩岸和岛体在侧光下才有沟壑和石面的起伏。
  function normalFromImage(image, texture = new T.DataTexture()) {
    const strength = 2.4;
    const size = Math.min(256, image.width);
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    context.drawImage(image, 0, 0, size, size);
    const { data } = context.getImageData(0, 0, size, size);
    const tone = (x, y) => {
      const i = (((y + size) % size) * size + ((x + size) % size)) * 4;
      return (data[i] * .3 + data[i + 1] * .59 + data[i + 2] * .11) / 255;
    };
    const pixels = new Uint8Array(size * size * 4);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const dx = (tone(x + 1, y) - tone(x - 1, y)) * strength;
        const dy = (tone(x, y + 1) - tone(x, y - 1)) * strength;
        const length = Math.hypot(dx, dy, 1);
        const i = (y * size + x) * 4;
        pixels[i] = Math.round((-dx / length * .5 + .5) * 255);
        pixels[i + 1] = Math.round((-dy / length * .5 + .5) * 255);
        pixels[i + 2] = Math.round((1 / length * .5 + .5) * 255);
        pixels[i + 3] = 255;
      }
    }
    // 原图补齐后重设显存尺寸，各岛屿材质继续共享同一个纹理。
    texture.dispose();
    texture.image = { data: pixels, width: size, height: size };
    texture.wrapS = texture.wrapT = T.RepeatWrapping;
    texture.generateMipmaps = true;
    texture.minFilter = T.LinearMipmapLinearFilter;
    texture.magFilter = T.LinearFilter;
    texture.anisotropy = 4;
    texture.needsUpdate = true;
    return texture;
  }

  function waterDetail() {
    const size = 128;
    const pixels = new Uint8Array(size * size * 4);
    const waves = [[1,4,.27,.8], [3,-7,.19,2.4], [5,6,.16,1.2], [6,-3,.12,4.7],
      [8,11,.09,2.9], [10,-9,.07,3.7], [12,13,.06,5.2], [13,-16,.04,.4]];
    for (let row = 0; row < size; row++) {
      for (let column = 0; column < size; column++) {
        let height = 0;
        let slopeX = 0;
        let slopeZ = 0;
        for (const [x, z, weight, phase] of waves) {
          const angle = 2 * Math.PI * (column * x + row * z) / size + phase;
          const slope = Math.cos(angle) * weight;
          height += Math.sin(angle) * weight;
          slopeX += slope * x;
          slopeZ += slope * z;
        }
        const offset = (row * size + column) * 4;
        pixels[offset] = Math.round(128 + slopeX * 15);
        pixels[offset + 1] = Math.round(128 + slopeZ * 15);
        pixels[offset + 2] = Math.round(128 + height * 120);
        pixels[offset + 3] = 255;
      }
    }
    // 平铺贴图的 R/G 是微坡，B 是浪峰掩码。mipmap 让掠视角的细浪自然消失。
    const map = new T.DataTexture(pixels, size, size);
    map.wrapS = map.wrapT = T.RepeatWrapping;
    map.generateMipmaps = true;
    map.minFilter = T.LinearMipmapLinearFilter;
    map.magFilter = T.LinearFilter;
    map.anisotropy = 4;
    map.needsUpdate = true;
    return map;
  }

  function sea(scene, air, shallows, cloudAtlas, tier) {
    const water = new T.ShaderMaterial({
      // 水下地形另行裁掉。遇到高空量化后的相同深度时，海水让陆地保留该像素。
      depthFunc: T.LessDepth, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1,
      uniforms: {
        blue: { value: new T.Color(0x28586f) },
        shallow: { value: new T.Color(0x678c9a) },
        glint: { value: new T.Color(0xf4b87f) },
        seaDetail: { value: waterDetail() },
        shoreMask: { value: shallows?.map || null },
        shoreBounds: { value: shallows?.bounds || new T.Vector4() },
        cloudAtlas: { value: cloudAtlas },
        ...air,
      },
      defines: {
        ...(shallows ? { AIRFIELD_SHORE: 1 } : {}),
        ...(tier === 'low' ? { SEA_LOW: 1 } : {}),
        ...(tier === 'high' ? { SEA_HIGH: 1 } : {}),
        ...(tier === 'high' && cloudAtlas ? { SEA_CLOUDS: 1 } : {}),
      },
      vertexShader: `varying vec3 vWorld;
        void main() {
          vWorld = (modelMatrix * vec4(position, 1.0)).xyz;
          gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
        }`,
      fragmentShader: `${horizonShader}
        ${cloudLayerShader}
        uniform vec3 blue, shallow, glint;
        uniform sampler2D seaDetail;
        #ifdef AIRFIELD_SHORE
        uniform sampler2D shoreMask;
        uniform vec4 shoreBounds;
        #endif
        uniform vec2 waterRange;
        uniform float menuTone, wind, mistiness, oceanTime, consoleLook;
        varying vec3 vWorld;
        void main() {
          float distanceToView = distance(vWorld, cameraPosition);
          vec3 eye = normalize(cameraPosition - vWorld);
          #ifdef SEA_LOW
            float fade = 1.0 - smoothstep(52.0, 145.0, distanceToView);
            float rippleRange = 1.0 - smoothstep(18.0, 78.0, distanceToView);
          #else
            float fade = 1.0 - smoothstep(95.0, 345.0, distanceToView);
            float rippleRange = 1.0 - smoothstep(24.0, 174.0, distanceToView);
          #endif
          vec3 swell = vec3(.5);
          vec3 ripple = vec3(.5);
          vec2 point = vWorld.xz;
          float flowTime = oceanTime * wind;
          // 两种水面共用岸距与远雾，切换画风时保留浅滩轮廓和海天交界。
          float shelf = 0.0;
          #ifdef AIRFIELD_SHORE
            vec2 shelfUV = (point - shoreBounds.xy) / shoreBounds.zw;
            if (shoreBounds.z < 0.0) shelf = texture2D(shoreMask, -shelfUV).r;
            else if (all(greaterThanEqual(shelfUV, vec2(0.0))) && all(lessThanEqual(shelfUV, vec2(1.0))))
              shelf = texture2D(shoreMask, shelfUV).r;
          #endif
          float highView = smoothstep(65.0, 295.0, cameraPosition.y) * (1.0 - mistiness);
          float lowMist = smoothstep(waterRange.x, waterRange.y, distanceToView);
          float highMist = 1.0 - smoothstep(.17, .62, eye.y);
          float depthMist = mix(lowMist, highMist, highView);
          float farMist = smoothstep(505.0, 935.0, distanceToView);
          float grazing = 1.0 - smoothstep(0.005, 0.070, abs(eye.y));
          float aerial = max(depthMist, max(farMist, grazing));
          if (consoleLook > .5) {
            // 两层不同尺度的浪列只在近处交错，远处先消去浪脊，再与海雾衔接。
            float reach = 1.0 - smoothstep(22.0, 152.0, distanceToView);
            vec3 wave = vec3(.5);
            if (reach > .001) {
              vec2 bend = .28 * sin(point.yx * vec2(.042,.028) + point * .011);
              vec2 broadUV = point * vec2(.018,.028) + bend + vec2(-.009,.014) * flowTime;
              vec3 broad = texture2D(seaDetail, broadUV, 1.6).rgb;
              vec2 crossUV = vec2(.72 * point.x + .69 * point.y, -.69 * point.x + .72 * point.y);
              crossUV = crossUV * .054 - bend.yx + vec2(.013,-.019) * flowTime;
              vec3 crossWave = texture2D(seaDetail, crossUV + .21 * broad.rg, 1.5).rgb;
              wave = mix(broad, crossWave, .44);
            }
            float crest = smoothstep(.44,.65,wave.b);
            vec2 tilt = (wave.rg - .5) * wind * reach;
            vec3 reflected = reflect(-eye, normalize(vec3(tilt.x * .26, 1.0, tilt.y * .31)));
            vec2 heading = -eye.xz / max(.001,length(eye.xz));
            float sunPath = smoothstep(.89,.995,dot(heading,normalize(sunDirection.xz)));
            float glimmer = pow(max(dot(reflected, sunDirection), 0.0), 32.0) * sunPath;
            vec3 deep = mix(vec3(.034,.13,.22), vec3(.082,.107,.172), warmth * .8);
            deep = mix(deep, horizonMist * .42, .38 * (1.0 - min(sunlight,1.0)));
            vec3 tint = mix(deep, vec3(.093,.30,.33), shelf * .84);
            tint = mix(tint, horizonMist * .70, .42 * pow(1.0 - clamp(eye.y,0.0,1.0), 2.0));
            tint += vec3(.022,.038,.044) * (crest - .43) * wind * reach;
            tint += glint * glimmer * (.15 + .18 * (crest - .43) * reach) * sunlight;
            tint = mix(tint, horizonGlow(-eye), max(aerial, mistiness * .25));
            gl_FragColor = vec4(tint, 1.0);
            #include <colorspace_fragment>
            return;
          }
          // 细浪淡完就跳过采样。远海保持天光与太阳反射，避免掠海时出现细纹闪烁。
          if (fade > 0.0) {
            vec2 current = sin(vec2(dot(point, vec2(.034, .017)), dot(point, vec2(-.022, .042))));
            vec2 swellUV = point * vec2(.045, .054) + current * .54 + vec2(-.018, .037) * flowTime;
            #ifndef SEA_LOW
              swellUV += sin(vec2(dot(point, vec2(-.041, .023)), dot(point, vec2(.024, .047))) + current.yx) * .28;
            #endif
            swell = texture2D(seaDetail, swellUV).rgb;
            if (rippleRange > 0.0) {
              vec2 fineUV = vec2(point.x + point.y * .44, point.y - point.x * .62) * vec2(.22, .31) - current * .67;
              fineUV += vec2(.037, -.054) * flowTime + (swell.rg - .5) * .42;
              ripple = texture2D(seaDetail, fineUV).rgb;
              #ifdef SEA_HIGH
                vec2 crossedUV = vec2(point.y - point.x * .38, point.x + point.y * .31) * .42;
                vec3 crossed = texture2D(seaDetail, crossedUV + vec2(.021, .034) * flowTime).rgb;
                ripple = mix(ripple, crossed, .29);
              #endif
            }
          }
          float wave = (swell.b * 2.0 - 1.0) * fade;
          float reflectedSky = pow(1.0 - max(eye.y, 0.0), 2.9);
          vec2 facets = (swell.rg - .5) * .18 * fade + (ripple.rg - .5) * .28 * rippleRange;
          vec3 waterNormal = vec3(facets.x * wind, 1.0, facets.y * wind);
          vec3 reflected = reflect(-eye, normalize(waterNormal));
          vec3 west = sunDirection;
          float sun = pow(max(dot(reflected, west), 0.0), 43.0);
          vec3 tint = mix(blue, shallow, reflectedSky * 0.71);
          float directLight = sunlight;
          #ifdef SEA_CLOUDS
            if (sunlight > .17 && distanceToView < 430.0) {
              // 投到水面上的云影与天空薄云共用位置、风向和时间。
              vec2 shadowPoint = point + west.xz * ((cloudHeight - vWorld.y) / max(.035, west.y));
              float shade = lowCloud(shadowPoint, oceanTime, wind) * (1.0 - smoothstep(225.0, 430.0, distanceToView));
              tint *= 1.0 - shade * .16;
              directLight *= 1.0 - shade * .43;
            }
          #endif
          tint += glint * sun * (0.09 + wave * 0.055) * fade * directLight;
          vec2 eyeHorizontal = eye.xz / max(.001, length(eye.xz));
          float sunsetPath = pow(max(dot(eyeHorizontal, -normalize(west.xz)), 0.0), 56.0);
          float crest = smoothstep(.55, .83, swell.b * .45 + ripple.b * .55);
          float glitter = smoothstep(.54, .73, ripple.b) * rippleRange;
          float warmBand = sun * (0.18 + glitter * 0.62) + sunsetPath * (0.052 + 0.052 * wave) * reflectedSky;
          #ifdef SEA_HIGH
            float sparkles = pow(max(dot(reflected, west), 0.0), 114.0) * glitter;
            warmBand += sparkles * (.46 + .43 * warmth);
          #endif
          tint = mix(tint, vec3(0.062, 0.154, 0.235), menuTone * 0.31 * fade);
          tint += glint * mix(0.59 + .23 * warmth, 1.0, menuTone) * warmBand * directLight;
          tint += wave * wind * vec3(0.013, 0.017, 0.019);
          // 海面细浪固定在世界坐标里，低空掠海时提供近景视差。
          float nearRipples = (ripple.b - .5) * .48 + wave * .26;
          tint += rippleRange * wind * (1.0 - menuTone * .38) * (nearRipples * .081 + crest * .028) * vec3(.56, .79, .89);
          #ifdef AIRFIELD_SHORE
          // 原来的浅水片边缘会切断反光。这里用平滑岸距改变同一片水的底色。
          if (shelf > 0.0) {
            tint += shelf * vec3(.037, .084, .058);
            float swash = smoothstep(.64, .92, shelf) * smoothstep(.52, .82, ripple.b * .65 + swell.b * .35);
            tint += swash * rippleRange * wind * vec3(.069, .087, .075);
          }
          #endif
          // 极高海面在雾化前叠加同一片天空的倒影。
          tint = mix(tint, horizonGlow(-eye), max(aerial, mistiness * .25));
          gl_FragColor = vec4(tint, 1.0);
          #include <colorspace_fragment>
        }`,
    });
    // 飞行航线可越过旧水面边界。移动同一张四边形，纹理仍按世界坐标采样。
    const surface = plane(scene, 3000, 3000, 0, waterLevel, 0, water);
    surface.name = '连续海面与近岸浅滩';
    // 先写入地面、离岛和飞机的深度，挡住的海水无需执行波纹着色。
    surface.renderOrder = 1;
    return surface;
  }

  function islandGeometry(x, z, w, d, h, seed, near, density) {
    const geometry = new T.PlaneGeometry(w, d, Math.round((near ? 48 : 32) * density), Math.round((near ? 26 : 18) * density));
    geometry.rotateX(-Math.PI / 2);
    const points = geometry.attributes.position;
    const uv = geometry.attributes.uv;
    const tile = 23;
    // 给坡面加分叉的沟壑，沿用现有网格密度与岛屿轮廓。
    for (let i = 0; i < points.count; i++) {
      const u = 2 * points.getX(i) / w;
      const v = 2 * points.getZ(i) / d;
      const axis = .16 * Math.sin(u * 4.4 + seed);
      const coast = 1 - u * u * 1.19 - (v - axis) ** 2 * 1.54
        + .10 * Math.sin(7 * u + 8 * v + seed) + .054 * Math.cos(11 * u - 13 * v);
      const ridge = Math.exp(-((v - axis) ** 2) * 8.1);
      const peaks = .77 + .20 * Math.sin(u * 6.4 + seed) + .13 * Math.sin(u * 13.4 - seed);
      const ravine = .5 + .5 * Math.cos(u * 21 - v * 11 + Math.sin(u * 9 + seed) * 2.2);
      const folds = 1 + .075 * Math.sin(u * 29 + v * 6 + seed) - .16 * ravine ** 3;
      const height = Math.max(0, coast) ** 1.03 * (.45 + .55 * ridge) * peaks * folds * h;
      points.setY(i, height - 1.3);
      uv.setXY(i, (points.getX(i) + x) / tile + seed * .23, (points.getZ(i) + z) / tile + seed * .37);
    }
    geometry.computeVertexNormals();
    const normals = geometry.attributes.normal;
    const colors = [];
    const rockMix = new Float32Array(points.count);
    // 地貌的底色与纹理尺度不随网格分辨率切换，远近的色差由天气雾决定。
    const vegetation = new T.Color(0xe0e7d3);
    const crest = new T.Color(0xe5e0ca);
    const tideline = new T.Color(0xe3cfad);
    const gully = new T.Color(0xa7b9a2);
    const tint = new T.Color();
    for (let i = 0; i < points.count; i++) {
      const height = points.getY(i);
      const cliff = 1 - T.MathUtils.smoothstep(normals.getY(i), .68, .93);
      const localX = points.getX(i);
      const localZ = points.getZ(i);
      const channel = Math.sin(localX * .16 + Math.sin(localZ * .09 + seed) * 1.85);
      const lowShore = 1 - T.MathUtils.smoothstep(height, -.45, 1.75);
      const exposedRidge = cliff * (.36 + .64 * T.MathUtils.smoothstep(channel, -.24, .82));
      rockMix[i] = Math.max(exposedRidge, lowShore * .96);
      tint.copy(vegetation).lerp(crest, T.MathUtils.smoothstep(height, h * .17, h * .81));
      tint.lerp(gully, T.MathUtils.smoothstep(channel, .41, .94) * cliff * .70);
      tint.lerp(tideline, lowShore);
      colors.push(tint.r, tint.g, tint.b);
    }
    geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    geometry.setAttribute('islandRockMix', new T.BufferAttribute(rockMix, 1));
    return geometry;
  }

  function offshoreIslands(scene, air, photos, rockMap) {
    const quality = window.AirshowQuality?.settings;
    const canopy = photos.islandCanopy ? new T.Texture(photos.islandCanopy) : null;
    if (canopy) {
      canopy.colorSpace = T.SRGBColorSpace;
      canopy.wrapS = canopy.wrapT = T.RepeatWrapping;
      canopy.anisotropy = Math.min(4, quality?.anisotropy ?? 4);
      canopy.needsUpdate = true;
    }
    const map = canopy || rockMap;
    const rockNormal = photos.coast && quality?.detail !== 0 ? normalFromImage(photos.coast) : null;
    const rockLayer = Boolean(quality?.detail && canopy && rockMap);

    function surface(distant) {
      const material = new T.MeshStandardMaterial({
        map, vertexColors: true, color: map ? 0xffffff : 0x7a8e79,
        roughness: .95, envMapIntensity: .22,
        normalMap: distant ? null : rockNormal, normalScale: new T.Vector2(.54, .54),
        clippingPlanes: aboveSea,
      });
      material.customProgramCacheKey = () => `island-${distant ? 'distant' : 'near'}-${rockLayer}`;
      material.onBeforeCompile = shader => {
        shader.uniforms.islandHaze = air.horizonMist;
        shader.uniforms.islandMenuTone = air.menuTone;
        shader.uniforms.islandSunlight = air.sunlight;
        if (rockLayer) shader.uniforms.islandRockMap = { value: rockMap };
        shader.vertexShader = shader.vertexShader
          .replace('#include <common>', '#include <common>\nattribute float islandRockMix;\nvarying vec2 islandProfile;')
          .replace('#include <begin_vertex>', '#include <begin_vertex>\nislandProfile = vec2(islandRockMix, position.y);');
        shader.fragmentShader = shader.fragmentShader
          .replace('#include <common>', `#include <common>
            uniform vec3 islandHaze;
            uniform float islandMenuTone, islandSunlight;
            varying vec2 islandProfile;
            ${rockLayer ? 'uniform sampler2D islandRockMap;' : ''}`)
          .replace('#include <map_fragment>', `
            float islandDistance = length(vViewPosition);
            float softness = smoothstep(58.0, 328.0, islandDistance);
            #ifdef USE_MAP
              // 远山采样更低分辨率的 mip 层，贴近山体时保留林冠和地表颗粒。
              float mipBias = 1.6 * softness;
              vec3 canopyColor = texture2D(map, vMapUv, mipBias).rgb;
              ${rockLayer ? `
                vec3 rock = texture2D(islandRockMap, vMapUv * 1.63 + vec2(0.0, islandProfile.y * .021), mipBias).rgb;
                canopyColor = mix(canopyColor, rock, islandProfile.x * (1.0 - softness * .37));` : ''}
              diffuseColor.rgb *= canopyColor;
            #endif`)
          .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
            #ifdef USE_NORMALMAP
              float encounterDetail = 1.0 - smoothstep(26.0, 63.0, islandDistance);
              normal = normalize(mix(nonPerturbedNormal, normal, encounterDetail * (.27 + islandProfile.x * .58)));
            #endif`)
          .replace('#include <fog_fragment>', `
            vec3 slopeColor = gl_FragColor.rgb;
            #include <fog_fragment>
            // 首页有日照时多保留山坡纹理，地平线仍随雾融合。海雾天气沿用原强度。
            float menuClarity = islandMenuTone * smoothstep(.25, .9, islandSunlight);
            #ifdef USE_FOG
              float clarity = .50 * menuClarity * (1.0 - smoothstep(.54, .99, fogFactor));
              gl_FragColor.rgb = mix(gl_FragColor.rgb, slopeColor, clarity);
            #endif
            // 山脚雾和掠视角的山脊一起退入天气色，远景轮廓在单次绘制内变柔。
            float facing = max(0.0, dot(nonPerturbedNormal, normalize(vViewPosition)));
            float rim = 1.0 - smoothstep(.035, .58, facing);
            float waterMist = 1.0 - smoothstep(.3, 17.0, islandProfile.y);
            float veil = softness * (.16 + rim * .33 + waterMist * .31) * (1.0 - .42 * menuClarity);
            #ifdef USE_FOG
              veil *= 1.0 - smoothstep(.55, 1.0, fogFactor);
            #endif
            vec3 haze = linearToOutputTexel(vec4(islandHaze, 1.0)).rgb;
            gl_FragColor.rgb = mix(gl_FragColor.rgb, haze, veil);`);
      };
      return material;
    }

    const near = surface(false);
    const distant = surface(true);
    const density = Math.min(.92, quality.island);
    const islands = [[-236, -391, 329, 152, 59, 20, false], [29, -443, 305, 125, 57, 76, false],
      [275, -378, 296, 171, 52, 43, false], [-174, -255, 168, 114, 25, 13, true], [156, -249, 192, 97, 31, 54, true],
      [-23, -231, 78, 52, 10, 38, true], [257, -198, 114, 56, 19, 63, true],
      // 展棚后方以近岛、海峡和远岛分层展开，岛体与机场岸线间保留通透海面。
      [-208, 133, 89, 59, 13, 91, true], [-88, 155, 110, 67, 19, 62, true],
      [62, 176, 141, 87, 25, 28, true], [205, 122, 91, 60, 14, 81, true],
      [311, 172, 118, 90, 20, 58, true], [-281, 281, 185, 121, 28, 47, false],
      [-85, 330, 211, 119, 36, 69, false], [176, 332, 224, 139, 42, 24, false],
      [397, 323, 221, 156, 33, 37, false]].map(args => {
        const [x, z, w, d, h] = args;
        const base = islandGeometry(...args, density);
        const mesh = new T.Mesh(base, distant);
        mesh.name = args.at(-1) ? '离岛与岩质岸线' : '远景山脊';
        mesh.position.set(x, 0, z);
        scene.add(mesh);
        const bounds = new T.Box3(new T.Vector3(x - w * .5, -1.3, z - d * .5),
          new T.Vector3(x + w * .5, h * 1.25, z + d * .5));
        return { args, bounds, mesh, base, fine: null, detail: false };
      });
    function update(camera, frustum, settings, visibility, far) {
      let built = false;
      for (const item of islands) {
        const { bounds, mesh, base, args } = item;
        const range = settings.cityDetail * visibility;
        const distance = bounds.distanceToPoint(camera.position);
        mesh.visible = distance <= far + 72 && frustum.intersectsBox(bounds);
        if (!mesh.visible) continue;
        const demand = settings.island > .70 && distance < range * (item.detail ? 1.03 : .77);
        if (demand && !item.fine && !built) {
          item.fine = settings.island > density * 1.20 ? islandGeometry(...args, settings.island) : base;
          built = true;
        }
        item.detail = demand && !!item.fine;
        mesh.geometry = item.detail ? item.fine : base;
        mesh.material = item.detail ? near : distant;
      }
    }
    return { update, islands, near, distant };
  }

  function menuClouds(scene) {
    const random = randomSequence(14471);
    const texture = canvasTexture(384, 144, (context, w, h) => {
      for (let i = 0; i < 30; i++) {
        const x = w * (0.15 + random() * 0.70);
        const y = h * (0.30 + random() * 0.42);
        const span = 19 + random() * 50;
        context.save();
        context.translate(x, y);
        context.scale(1, 0.46 + random() * 0.22);
        const diffuse = context.createRadialGradient(0, 0, 2, 0, 0, span);
        diffuse.addColorStop(0, 'rgba(242,230,210,0.36)');
        diffuse.addColorStop(.47, 'rgba(225,216,207,0.25)');
        diffuse.addColorStop(1, 'rgba(196,189,191,0)');
        context.fillStyle = diffuse;
        context.fillRect(-span, -span, span * 2, span * 2);
        context.restore();
      }
      const fog = context.getImageData(0, 0, w, h);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const alpha = (x + y * w) * 4 + 3;
        const drift = Math.sin(x * .05 + Math.cos(y * .118) * 1.6) * Math.sin(y * .136 + Math.sin(x * .060));
        fog.data[alpha] *= .76 + drift * .14 + random() * .18;
      }
      context.putImageData(fog, 0, 0);
    });
    return [
      [-132, 17, -176, 108, 19, 0.38],
      [28, 18, -211, 114, 21, 0.40],
      [-36, 25, -143, 89, 19, 0.39],
      [-184, 30, -228, 154, 23, 0.36],
      [115, 20, -194, 142, 23, 0.24],
      [53, 14, -273, 157, 16, 0.27],
      [67, 23, -169, 74, 16, 0.292]
    ].map(([x, y, z, w, h, opacity], index) => {
      const sprite = new T.Sprite(new T.SpriteMaterial({ map: texture, opacity, depthWrite: false, fog: true }));
      sprite.layers.set(menuLayer);
      sprite.position.set(x, y, z);
      sprite.scale.set(w, h, 1);
      sprite.material.rotation = (index % 3 - 1) * 0.09;
      scene.add(sprite);
      return { sprite, x, z, opacity };
    });
  }

  function menuWake(raw) {
    if (!raw.userData.exhausts?.length) return;
    const exhaustColor = new T.Color(0x9fa7b0);
    const wakeMaterial = new T.ShaderMaterial({
      transparent: true, depthWrite: false, side: T.DoubleSide,
      uniforms: { tint: { value: exhaustColor }, clock: { value: 0 } },
      vertexShader: `varying vec2 vWake;
        void main() {
          vWake = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: `uniform vec3 tint;
        uniform float clock;
        varying vec2 vWake;
        void main() {
          float edge = max(0.0, sin(vWake.y * 3.14159));
          float fade = smoothstep(0.0, .06, vWake.x) * pow(1.0 - vWake.x, 1.67);
          float wisp = .79 + .21 * sin(vWake.x * 42.0 - clock * 3.7 + vWake.y * 8.0);
          gl_FragColor = vec4(tint, edge * fade * wisp * 0.25);
          #include <colorspace_fragment>
        }`,
    });
    return raw.userData.exhausts.map((socket, index) => {
      const length = 15 + 1.8 * index;
      const width = Math.max(0.13, socket.radius * 0.81);
      const wake = new T.Group();
      wake.position.copy(socket.position);
      wake.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), socket.direction);
      raw.add(wake);
      for (const angle of [0, Math.PI * .5]) {
        const geometry = new T.PlaneGeometry(length, 1, 34, 1);
        const points = geometry.attributes.position;
        for (let i = 0; i < points.count; i++) {
          const t = points.getX(i) / length + .5;
          const spread = width + t * 0.53;
          const altitude = points.getY(i) * spread + Math.sin(t * 13.6) * t * 0.11;
          points.setXYZ(i, altitude * Math.sin(angle), altitude * Math.cos(angle), t * length + 0.08);
        }
        const plume = new T.Mesh(geometry, wakeMaterial);
        plume.renderOrder = 3;
        wake.add(plume);
      }
      if (!index) wake.children[0].userData.ownMaterial = true;
      return wake;
    });
  }

  // 远处僚机共用从当前机型合并出的外轮廓网格，保留翼形和尾翼并减少绘制次数。
  function wingmanShape(lead) {
    lead.updateMatrixWorld(true);
    const positions = [];
    const normals = [];
    const colors = [];
    const rotation = new T.Matrix3();
    const size = new T.Vector3();
    const point = new T.Vector3();
    const normal = new T.Vector3();
    lead.traverseVisible(object => {
      if (!object.isMesh || object.isInstancedMesh) return;
      const surface = Array.isArray(object.material) ? object.material[0] : object.material;
      if (!surface.color?.isColor) return;
      const source = object.geometry;
      if (!source.attributes.normal) return;
      source.computeBoundingBox();
      source.boundingBox.getSize(size);
      if (Math.max(size.x, size.y, size.z) < 0.54) return;
      rotation.getNormalMatrix(object.matrixWorld);
      const { position, normal: normalAttribute } = source.attributes;
      const finish = source.index?.count ?? position.count;
      for (let i = 0; i < finish; i++) {
        const j = source.index ? source.index.getX(i) : i;
        point.fromBufferAttribute(position, j).applyMatrix4(object.matrixWorld);
        normal.fromBufferAttribute(normalAttribute, j).applyNormalMatrix(rotation);
        positions.push(point.x, point.y, point.z);
        normals.push(normal.x, normal.y, normal.z);
        colors.push(surface.color.r, surface.color.g, surface.color.b);
      }
    });
    if (!positions.length) return null;
    // 按方向记录轮廓极点，以实际投影边界计算构图，避免后喷口在小屏幕被裁掉。
    const extremes = [];
    for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) for (const c of [-1, 0, 1]) {
      if (!a && !b && !c) continue;
      let best = -Infinity;
      for (let i = 0; i < positions.length; i += 3) {
        const distance = a * positions[i] + b * positions[i + 1] + c * positions[i + 2];
        if (distance <= best) continue;
        best = distance;
        point.fromArray(positions, i);
      }
      extremes.push(point.clone());
    }
    lead.userData.menuOutline = extremes;
    const shape = new T.BufferGeometry();
    shape.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
    shape.setAttribute('normal', new T.Float32BufferAttribute(normals, 3));
    shape.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    const paint = new T.MeshStandardMaterial({ vertexColors: true, roughness: .85, side: T.DoubleSide });
    paint.userData.airframePaint = true;
    return { geometry: shape, material: paint };
  }

  function menuWingmen(lead, world) {
    const merged = wingmanShape(lead);
    if (!merged) return [];
    const { geometry: shape, material: paint } = merged;
    // 远景编队只是几个小点，弱机只留一架，省下的三角形留给主场景。
    const flyby = [[24, 3.5, -63, 0.78], [49, 4.9, -85, 0.75], [12, 2.5, -96, 0.71]];
    const flybyCount = window.AirshowQuality?.settings.island >= 1.5 ? 3 : window.AirshowQuality?.settings.island >= .7 ? 2 : 1;
    return flyby.slice(0, flybyCount).map(([x, y, z, size], index) => {
      const aircraft = new T.Group();
      const shell = new T.Mesh(index ? shape.clone() : shape, index ? paint.clone() : paint);
      shell.userData.ownMaterial = true;
      aircraft.add(shell);
      const raw = lead.children[0];
      if (raw.userData.exhausts?.length) {
        const wakeMount = new T.Group();
        wakeMount.userData.exhausts = raw.userData.exhausts;
        wakeMount.position.copy(raw.position);
        wakeMount.scale.copy(raw.scale);
        aircraft.add(wakeMount);
        const wakes = menuWake(wakeMount);
        aircraft.userData.wake = wakes?.[0]?.children[0].material;
      }
      aircraft.scale.setScalar(size);
      aircraft.traverse(object => object.layers.set(menuLayer));
      world.add(aircraft);
      return { aircraft, x, y, z };
    });
  }

  function pavedTexture(seed, intensity) {
    const random = randomSequence(seed);
    const texture = canvasTexture(256, 256, (context, width, height) => {
      const pixels = context.createImageData(width, height);
      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          const i = (y * width + x) * 4;
          const mottling = Math.sin(x / 31 + y / 19) * 2.5 + Math.sin(y / 13 - x / 17) * 1.8;
          const gravel = (random() - 0.5) * intensity;
          const value = 225 + gravel + mottling;
          pixels.data.set([value, value + 2, value + 4, 255], i);
        }
      }
      context.putImageData(pixels, 0, 0);
      for (let i = 0; i < 13; i++) {
        context.fillStyle = 'rgba(16, 28, 36, 0.06)';
        context.fillRect(random() * width, random() * height, 15 + random() * 49, 1 + 4 * random());
      }
    });
    texture.wrapS = texture.wrapT = T.RepeatWrapping;
    texture.repeat.set(18, 4);
    texture.anisotropy = 4;
    return texture;
  }

  function instances(scene, geometry, material, transforms) {
    const mesh = new T.InstancedMesh(geometry, material, transforms.length);
    const dummy = new T.Object3D();
    transforms.forEach(([x, y, z, scale = 1], i) => {
      dummy.position.set(x, y, z);
      dummy.scale.setScalar(scale);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    scene.add(mesh);
    return mesh;
  }

  function airfield(scene) {
    const { runway } = window.AirshowFlight;
    const concrete = material(0x878f99, 0.83);
    concrete.map = pavedTexture(9021, 24);
    const tarmac = material(0x4b5564, 0.77);
    tarmac.map = pavedTexture(722, 35);
    const white = material(0xb4bdc4);
    const yellow = material(0xc3a75f);
    const footing = material(0x72808d);
    const redStrip = material(0x62515a);
    const metal = material(0x516273);
    const canopy = material(0x365d73);
    const glazing = material(0x3d6175, 0.22);
    const random = randomSequence(615);
    const apron = box(scene, 188, 0.17, 35, 0, -0.11, 5, concrete);
    apron.rotation.y = -0.012;
    box(scene, runway.length + runway.stopway * 2, .18, runway.width + runway.shoulder * 2,
      0, runway.surfaceY - .09, runway.z, tarmac);
    box(scene, 148, 0.17, 2, 0, -0.11, -22.2, tarmac);
    for (const side of [-1, 1]) box(scene, runway.threshold * 2, .024, .12,
      0, runway.surfaceY, runway.z + side * (runway.width * .5 - .29), white);
    box(scene, 164, 0.03, 0.10, 0, -0.003, -3.78, yellow);
    box(scene, 164, 0.03, 0.10, 0, -0.003, 16.32, yellow);
    const dashes = Math.floor((runway.length * .5 - 26) / 5.85);
    instances(scene, new T.BoxGeometry(2.75, .024, .13), white,
      Array.from({ length: dashes * 2 + 1 }, (_, i) => [(i - dashes) * 5.85, runway.surfaceY, runway.z]));
    const edgeGlow = new T.MeshBasicMaterial({ color: 0xa5d6ff, toneMapped: false });
    const sideLights = [];
    const lamps = Math.floor(runway.threshold / 3.85);
    const edge = runway.width * .5 + .18;
    for (let index = -lamps; index <= lamps; index++) {
      const x = index * 3.85;
      sideLights.push([x, .035, runway.z - edge], [x, .035, runway.z + edge]);
    }
    instances(scene, new T.SphereGeometry(0.060, 7, 4), edgeGlow, sideLights);
    const marks = [];
    for (const end of [-1, 1]) for (let i = 0; i < 9; i++) {
      marks.push([end * (runway.threshold - 4.25), runway.surfaceY, runway.z + (i - 4) * .9]);
    }
    instances(scene, new T.BoxGeometry(6.0, 0.04, 0.33), white, marks);
    const slabs = Array.from({ length: 27 }, (_, i) => [-94 + 7.2 * i, -0.011, 5]);
    instances(scene, new T.BoxGeometry(0.022, 0.04, 34.8), footing, slabs);
    instances(scene, new T.BoxGeometry(187.5, 0.03, 0.021), footing, [-9.84, -2.50, 5, 12.20, 19.50].map(z => [0, -0.006, z]));

    // 观众席、看台遮篷、塔台和机坪照明使用不同的几何体。
    const seats = [[], [], [], []];
    const people = [[], [], [], []];
    for (const x of [-42, -28, -14, 2, 28, 42]) {
      box(scene, 12.8, 1.15, 3.9, x, 0.60, -29.5, footing);
      box(scene, 13.5, 0.21, 0.8, x, 0.23, -27.6, redStrip);
      box(scene, 13.1, 0.14, 2.67, x, 3.38, -30.52, canopy).rotation.x = -0.14;
      box(scene, 13.16, 0.12, 0.07, x, 3.21, -29.21, white);
      for (const dx of [-5.9, -1.98, 1.98, 5.9]) box(scene, 0.09, 2.06, 0.09, x + dx, 2.27, -31.10, metal);
      for (let row = 0; row < 6; row++) {
        box(scene, 12.5, 0.17, 0.56, x, 0.42 + row * 0.286, -27.92 - row * 0.54, concrete);
        for (let j = 0; j < 44; j++) {
          const px = x - 6 + 0.28 * j;
          const y = 0.59 + row * 0.286;
          const z = -27.82 - row * 0.54;
          const c = Math.floor(random() * 4);
          seats[c].push([px, y, z]);
          if (random() < 0.45) people[c].push([px + (random() - 0.5) * 0.075, y + 0.13, z - 0.027, 0.75 + random() * 0.38]);
        }
      }
    }
    const seatGeometry = new T.BoxGeometry(0.24, 0.20, 0.13);
    const crowdGeometry = new T.CapsuleGeometry(0.068, 0.125, 2, 4);
    [0xb6c8d3, 0x68798c, 0x2d607b, 0xa66d60].forEach((color, i) => {
      instances(scene, seatGeometry, material(color), seats[i]);
      instances(scene, crowdGeometry, material(color), people[i]);
    });
    box(scene, 3.4, 2.1, 2.7, 16.8, 1.05, -30.8, concrete);
    box(scene, 1.75, 4.3, 1.74, 16.86, 3.08, -30.7, footing);
    box(scene, 3.06, 0.82, 2.56, 16.86, 5.60, -30.7, glazing);
    box(scene, 3.25, 0.15, 2.72, 16.86, 6.06, -30.7, white);
    box(scene, 2.96, 0.15, 2.54, 16.86, 5.17, -30.7, concrete);
    for (const dx of [-1.36, -0.67, 0, 0.67, 1.36]) box(scene, 0.069, 0.79, 0.025, 16.86 + dx, 5.6, -29.405, metal);
    box(scene, 0.065, 1.13, 0.065, 16.34, 6.65, -30.87, metal);
    for (const x of [-64, -35, -7, 22, 51, 68]) {
      box(scene, 0.08, 4.59, 0.08, x, 2.30, -33.5, metal);
      box(scene, 0.65, 0.15, 0.26, x, 4.50, -33.39, white);
      box(scene, 0.49, 0.021, 0.14, x, 4.41, -33.35, edgeGlow);
    }
  }

  // 只按机型保存涂装编号，不修改机型目录、飞行参数和解锁记录。
  const liveries = id => window.AirshowJetLiveries?.[id] || window.AirshowLargeLiveries?.[id] || [];
  const paintChoices = new Map();
  function liveryId(id) {
    if (!paintChoices.has(id)) {
      const options = liveries(id);
      let saved;
      if (options.length) {
        try { saved = localStorage.getItem('airshow-paint-' + id); } catch { /* 仅本次生效。 */ }
      }
      paintChoices.set(id, options.find(item => item.id === saved)?.id || 'default');
    }
    return paintChoices.get(id);
  }
  function model(id, registerSurface) {
    const scheme = liveryId(id);
    const raw = window.makeJet?.(id, scheme) || window.makeLargeAircraft?.(id, scheme);
    if (!raw) return null;
    const bounds = new T.Box3().setFromObject(raw);
    const size = bounds.getSize(new T.Vector3());
    const center = bounds.getCenter(new T.Vector3());
    const configuration = window.AirshowCatalog?.aircraft.find(item => item.id === id);
    const physical = configuration?.physical;
    const groundDistance = window.AirshowFlight?.worldMeters || 38;
    const known = number => Number.isFinite(number) && number > 0;
    const bodyLength = raw.userData.bodyLength || size.z;
    const rotorSpan = raw.userData.rotorSpan || size.x;
    const zRatio = physical?.sourceLabel && known(physical.length) ? physical.length / (physical.lengthBasis === 'fuselage' ? bodyLength : size.z) : null;
    const xRatio = physical?.sourceLabel && known(physical.span) ? physical.span / (physical.spanBasis === 'rotor' ? rotorSpan : size.x) : null;
    const proportional = zRatio || xRatio || 1;
    // 公布高度可能含起落架。用它限制已校准机身的外廓上限，保留较低的飞行构型。
    const yRatio = (zRatio || xRatio) && known(physical.height) ? Math.min(proportional, physical.height / size.y) : proportional;
    raw.scale.set(xRatio || proportional, yRatio, zRatio || proportional);
    const fit = 8.7 / Math.max(raw.scale.x * size.x, raw.scale.z * size.z);
    raw.scale.multiplyScalar(fit);
    raw.position.copy(center).multiply(raw.scale).negate();
    const wrapper = new T.Group();
    wrapper.userData.livery = scheme;
    wrapper.userData.spinners = raw.userData.spinners || [];
    wrapper.userData.spinnerDisks = raw.userData.spinnerDisks || [];
    wrapper.userData.controls = raw.userData.controls || [];
    wrapper.userData.flightScale = zRatio || xRatio ? (1 / groundDistance) / fit : null;
    // 展台按统一大小展示，飞行中的机体按机型尺寸缩放。
    const gameLength = ({ jet: 21, trainer: 13, heavy: 39, heli: 18, drone: 15 })[configuration?.role] || 21;
    wrapper.userData.gameFlightScale = gameLength / (groundDistance * 8.7);
    wrapper.userData.tailZ = (bounds.max.z - center.z) * raw.scale.z;
    wrapper.userData.width = size.x * raw.scale.x;
    wrapper.userData.radius = size.clone().multiply(raw.scale).length() * 0.5;
    const gear = window.addAirshowLandingGear?.(raw, id);
    if (gear) {
      gear.setExtension(1);
      const groundLevel = raw.position.y - gear.extendedDepth * raw.scale.y;
      wrapper.userData.gear = { ...gear, level: 1, groundLevel };
    }
    const fixedContacts = raw.userData.fixedGroundContacts;
    if (fixedContacts?.length === 3) {
      const points = fixedContacts.map(point => point.clone().multiply(raw.scale).add(raw.position));
      const center = points[0].clone().lerp(points[1], .5);
      const axle = points[2].clone().sub(center);
      const pitch = Math.atan2(axle.y * Math.sign(axle.z), Math.abs(axle.z));
      const axis = new T.Vector3(1, 0, 0);
      const level = Math.min(...points.map(point => point.applyAxisAngle(axis, pitch).y));
      wrapper.userData.fixedGear = { level, pitch, contacts: fixedContacts };
    }
    wrapper.add(raw);
    raw.traverse(part => {
      if (!part.isMesh) return;
      const materials = Array.isArray(part.material) ? part.material : [part.material];
      materials.forEach(registerSurface);
      if (!materials.some(material => material && !material.transparent)) return;
      part.castShadow = true;
      part.receiveShadow = true;
    });
    return wrapper;
  }

  // 只合并机身上共用纯色材质的固定件。活动面、透明件和贴花保留原绘制方式。
  function batchAirframe(raw) {
    const groups = new Map();
    const moving = new Set([...(raw.userData.spinners || []), ...(raw.userData.controls || [])].map(item => item.object));
    for (const mesh of raw.children) {
      const mat = mesh.material;
      if (!mesh.isMesh || mesh.isInstancedMesh || !mesh.visible || mesh.children.length || moving.has(mesh)
          || !mat.isMeshStandardMaterial || mat.transparent || mat.map || mat.vertexColors || mesh.renderOrder
          || mesh.userData.ownMaterial || !mesh.geometry.attributes.normal || mesh.matrix.determinant() <= 0) continue;
      if (!groups.has(mat)) groups.set(mat, []);
      groups.get(mat).push(mesh);
    }
    for (const [mat, parts] of groups) {
      if (parts.length < 2) continue;
      const positions = [], normals = [], indices = [];
      const v = new T.Vector3(), rotation = new T.Matrix3();
      for (const part of parts) {
        const { index, attributes: { position, normal } } = part.geometry;
        const base = positions.length / 3;
        rotation.getNormalMatrix(part.matrix);
        for (let i = 0; i < position.count; i++) {
          v.fromBufferAttribute(position, i).applyMatrix4(part.matrix).toArray(positions, positions.length);
          v.fromBufferAttribute(normal, i).applyNormalMatrix(rotation).toArray(normals, normals.length);
        }
        for (let i = 0; i < (index?.count ?? position.count); i++) indices.push(base + (index ? index.getX(i) : i));
        raw.remove(part);
      }
      const shape = new T.BufferGeometry();
      shape.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
      shape.setAttribute('normal', new T.Float32BufferAttribute(normals, 3));
      shape.setIndex(indices);
      const shell = new T.Mesh(shape, mat);
      shell.castShadow = shell.receiveShadow = true;
      raw.add(shell);
    }
  }

  function animateParts(object, dt) {
    for (const { object: part, axis, speed } of object.userData.spinners) part.rotation[axis] += dt * speed;
  }

  function showSpinnerDisks(aircraft) {
    for (const disk of aircraft.userData.spinnerDisks) disk.visible = true;
  }

  function animateControls(aircraft, controls, dt, instant = false) {
    window.AirshowFlightVisuals.moveControls(aircraft.userData.controls, controls, dt, instant);
  }

  function animateGear(aircraft, target, dt, instant = false) {
    const gear = aircraft.userData.gear;
    if (!gear) return;
    const movement = T.MathUtils.clamp(target - gear.level, -dt * 0.42, dt * 0.55);
    const level = instant ? target : gear.level + movement;
    if (level !== gear.level) {
      gear.setExtension(level);
      gear.level = level;
    }
  }

  function engineFlare(texture, socket, parent) {
    const root = new T.Group();
    root.position.copy(socket.position);
    root.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), socket.direction);
    parent.add(root);
    const r = socket.radius;
    const seed = socket.position.x * 17.13 + socket.position.y * 31.7 + socket.position.z * 7.91 + r * 23.3;
    const turbulence = `
      float plumeNoise(vec2 point) {
        vec2 cell = floor(point);
        vec2 blend = fract(point);
        blend = blend * blend * (3.0 - 2.0 * blend);
        vec4 corners = fract(sin(vec4(dot(cell, vec2(127.1, 311.7)),
          dot(cell + vec2(1.0, 0.0), vec2(127.1, 311.7)),
          dot(cell + vec2(0.0, 1.0), vec2(127.1, 311.7)),
          dot(cell + vec2(1.0), vec2(127.1, 311.7)))) * 43758.5453);
        return mix(mix(corners.x, corners.y, blend.x), mix(corners.z, corners.w, blend.x), blend.y);
      }`;
    const glowMaterial = new T.MeshBasicMaterial({
      color: 0xff9c55, map: texture, transparent: true, depthWrite: false, opacity: 0.71, blending: T.AdditiveBlending, side: T.DoubleSide, toneMapped: false,
    });
    const nozzle = new T.Mesh(new T.CircleGeometry(r * 0.82, 21), glowMaterial);
    nozzle.position.z = r * 0.07;
    root.add(nozzle);
    const falloff = new T.SpriteMaterial({
      color: 0xffb570, map: texture, transparent: true, depthWrite: false, opacity: 0.52, blending: T.AdditiveBlending, toneMapped: false,
    });
    const glow = new T.Sprite(falloff);
    glow.position.z = r * 0.65;
    glow.scale.setScalar(r * 3.75);
    root.add(glow);
    const plume = new T.Mesh(new T.CylinderGeometry(r * 0.035, r * 0.77, 1, 14, 8, true), new T.ShaderMaterial({
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      uniforms: { energy: { value: 0.25 }, clock: { value: 0 }, seed: { value: seed }, flickerScale: { value: 0 } },
      // 连续涡流使尾焰随燃烧变化，喷口处稳定，变化沿喷流方向逐渐放大。
      vertexShader: `uniform float clock, seed, flickerScale;
        varying vec2 plumeUV;
        ${turbulence}
        void main() {
          plumeUV = uv;
          vec3 jet = position;
          vec2 flow = vec2(uv.y * 7.7 - clock * 5.2, seed);
          vec2 drift = vec2(plumeNoise(flow), plumeNoise(flow * 1.61 + vec2(11.8, clock * .63))) * 2.0 - 1.0;
          jet.xz += drift * flickerScale * uv.y * uv.y * 0.27;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(jet, 1.0);
        }`,
      fragmentShader: `uniform float energy, clock, seed, flickerScale;
        varying vec2 plumeUV;
        ${turbulence}
        void main() {
          float distanceAlong = plumeUV.y;
          vec2 ring = vec2(cos(plumeUV.x * 6.2831853), sin(plumeUV.x * 6.2831853));
          vec2 flow = ring * (1.7 + distanceAlong) + vec2(distanceAlong * 10.3 - clock * 8.7, seed);
          float eddy = plumeNoise(flow);
          float fine = plumeNoise(flow * 2.31 + vec2(seed, -clock * 2.17));
          float flicker = .64 + eddy * .43 + fine * .19;
          float diamond = pow(0.5 + 0.5 * cos(distanceAlong * 29.0 + eddy * 3.6 - 1.2), 4.0);
          vec3 color = mix(vec3(1.0, 0.26, 0.028), vec3(0.38, 0.30, 1.0), smoothstep(0.34, 0.89, distanceAlong));
          float surge = pow(plumeNoise(vec2(clock * 4.9, seed + 27.8)), 3.0);
          float core = diamond * 0.54 * (1.0 - distanceAlong);
          core += flickerScale * surge * 1.3 * (1.0 - smoothstep(.03, .45, distanceAlong));
          color = mix(color, vec3(1.0, 0.82, 0.43), min(core, 1.0));
          gl_FragColor = vec4(color, energy * flicker * pow(1.0 - distanceAlong, 1.32) * (1.0 + core * flickerScale * 0.65));
          #include <colorspace_fragment>
        }`,
    }));
    plume.rotation.x = Math.PI / 2;
    root.add(plume);
    for (const effect of [nozzle, glow, plume]) {
      effect.userData.ownMaterial = true;
      effect.renderOrder = 9;
    }
    return { root, r, seed, nozzle, glow, plume };
  }

  function exhaustPulse(clock, seed) {
    const time = clock + seed;
    const cell = Math.floor(time);
    const blend = time - cell;
    const smooth = blend * blend * (3 - 2 * blend);
    const a = Math.sin(cell * 127.1 + seed * 311.7) * 43758.5453;
    const b = Math.sin((cell + 1) * 127.1 + seed * 311.7) * 43758.5453;
    return T.MathUtils.lerp(a - Math.floor(a), b - Math.floor(b), smooth);
  }

  function paintExhaust(exhibit, throttle, clock, cinematic = false, boost = 0) {
    const intensity = T.MathUtils.clamp(throttle, 0.15, 1);
    // 收油到底时外焰退去，喷口仍保留余热。仅改变显示，不修改推力或减速率。
    const heat = T.MathUtils.smoothstep(throttle, .06, .25);
    const { lerp } = T.MathUtils;
    for (const { r, seed, nozzle, glow, plume } of exhibit.userData.flares || []) {
      const pulse = exhaustPulse(clock * 8.7, seed) * .66 + exhaustPulse(clock * 21.3, seed + 8.4) * .34;
      const baseLength = 0.45 + intensity * (cinematic ? 1.02 : 3.7);
      const extension = r * lerp(baseLength, 6.1, boost) * (.90 + pulse * .19);
      plume.position.z = extension * 0.49;
      plume.scale.y = extension;
      plume.material.uniforms.energy.value = lerp((0.19 + intensity * 0.81) * heat * (cinematic ? 0.57 : 1), 1.4, boost) * (.89 + pulse * .20);
      plume.material.uniforms.clock.value = clock;
      plume.material.uniforms.flickerScale.value = r * (cinematic ? .7 : .26 + boost * .22);
      glow.material.opacity = lerp((0.21 + intensity * 0.37) * heat, 0.85, boost) * (.92 + pulse * .12);
      nozzle.material.opacity = lerp(.40 * heat + intensity * (cinematic ? .57 : .47), 1, boost) * (.97 + pulse * .03);
    }
  }

  function orbit(camera, canvas, canMove) {
    const target = new T.Vector3(0, 3.22, 0);
    let drag = null;
    let sensitivity = 1;
    function position(event) {
      return window.AirshowDevice?.toLocalPoint(event.clientX, event.clientY, canvas)
        ?? { x: event.clientX, y: event.clientY };
    }
    function move(event) {
      if (!drag || drag.pointer !== event.pointerId || !canMove()) return;
      const { x, y } = position(event);
      const offset = new T.Spherical().setFromVector3(camera.position.clone().sub(target));
      offset.theta -= (x - drag.x) * 0.0085 * sensitivity;
      offset.phi = T.MathUtils.clamp(offset.phi + (y - drag.y) * 0.006 * sensitivity, 0.19, Math.PI * 0.475);
      camera.position.copy(target).add(new T.Vector3().setFromSpherical(offset));
      camera.lookAt(target);
      drag.x = x;
      drag.y = y;
    }
    const release = event => {
      if (event.pointerId === drag?.pointer) drag = null;
    };
    canvas.addEventListener('pointerdown', event => {
      if (event.button !== 0 || !canMove()) return;
      drag = { ...position(event), pointer: event.pointerId };
      canvas.setPointerCapture(event.pointerId);
    });
    canvas.addEventListener('pointermove', move);
    canvas.addEventListener('pointerup', release);
    canvas.addEventListener('pointercancel', release);
    canvas.addEventListener('lostpointercapture', release);
    canvas.addEventListener('wheel', event => {
      if (!canMove()) return;
      event.preventDefault();
      const relative = camera.position.clone().sub(target);
      const radius = T.MathUtils.clamp(relative.length() * Math.exp(event.deltaY * 0.001), 6.8, 29);
      camera.position.copy(target).add(relative.setLength(radius));
      camera.lookAt(target);
    }, { passive: false });
    return { target, set rotateSpeed(value) { sensitivity = value; }, get dragging() { return drag !== null; } };
  }

  function dispose(object) {
    object.traverse(child => {
      // 起落架等实例网格还持有独立的实例变换缓冲。
      if (child.isInstancedMesh) child.dispose();
      child.geometry?.dispose();
      if (child.userData.ownMaterial) child.material?.dispose();
      child.userData.ownedMaterials?.forEach(material => material.dispose());
    });
    object.removeFromParent();
  }

  // 结构失效仅表现为外观动画，飞行位置与报告继续使用模拟器的遥测原值。
  function failedPanel(world, exhibit, forward) {
    exhibit.updateMatrixWorld(true);
    const side = new T.Vector3(1, 0.22, 0.12).applyQuaternion(exhibit.quaternion).normalize();
    const down = new T.Vector3(0, -1, 0).applyQuaternion(exhibit.quaternion);
    const wingX = 0.27 * exhibit.userData.width;
    const trial = new T.Vector3(wingX, exhibit.userData.radius, exhibit.userData.tailZ * 0.15);
    const ray = new T.Raycaster(exhibit.localToWorld(trial.clone()), down, 0, exhibit.userData.radius * exhibit.scale.x * 2);
    const surface = ray.intersectObject(exhibit, true).find(item => item.object.isMesh);
    const base = surface ? exhibit.worldToLocal(surface.point.clone()) : new T.Vector3(wingX, 0, trial.z);
    base.y += 0.023;
    const sideLength = 0.23 * exhibit.userData.radius;
    const outline = new T.Shape();
    outline.moveTo(-0.72 * sideLength, -0.37 * sideLength);
    outline.lineTo(0.53 * sideLength, -0.55 * sideLength);
    outline.lineTo(0.79 * sideLength, 0.08 * sideLength);
    outline.lineTo(0.11 * sideLength, 0.52 * sideLength);
    outline.lineTo(-0.51 * sideLength, 0.38 * sideLength);
    outline.closePath();
    const geometry = new T.ShapeGeometry(outline);
    geometry.rotateX(-Math.PI / 2);
    const char = new T.Mesh(geometry, new T.MeshStandardMaterial({ color: 0x282c30, roughness: 0.91, side: T.DoubleSide }));
    char.position.copy(base);
    char.userData.ownMaterial = true;
    exhibit.add(char);

    const coat = Array.isArray(surface?.object.material) ? surface.object.material[0] : surface?.object.material;
    const panel = new T.Mesh(geometry.clone(), new T.MeshStandardMaterial({ color: coat?.color || 0x92999e, roughness: 0.63, metalness: 0.24, side: T.DoubleSide }));
    panel.scale.copy(exhibit.scale);
    panel.userData.ownMaterial = true;
    const border = new T.LineLoop(new T.BufferGeometry().setFromPoints(outline.getPoints().map(({ x, y }) => new T.Vector3(x, 0.016, -y))), new T.LineBasicMaterial({ color: 0x363d45 }));
    border.userData.ownMaterial = true;
    panel.add(border);
    world.add(panel);
    return {
      panel,
      origin: exhibit.localToWorld(base.clone()),
      attitude: exhibit.quaternion.clone(),
      impulse: side.multiplyScalar(exhibit.scale.x * 4.8).addScaledVector(forward, exhibit.scale.x * 2.7),
      elapsed: 0,
    };
  }

  // 原生 WebGL 线宽不可靠。沿投影法线展开面片，旋转与缩放后仍保持可读。
  function routeRibbon(samples, route, preview) {
    const positions = [];
    const tangents = [];
    const sides = [];
    const hazards = [];
    const directions = samples.map((point, i) => {
      const next = samples[Math.min(i + 1, samples.length - 1)];
      const previous = samples[Math.max(0, i - 1)];
      const tangent = new T.Vector3().subVectors(next, previous);
      if (tangent.lengthSq() < .0001) tangent.subVectors(next, point);
      return tangent.normalize();
    });
    const profile = route?.profile;
    const riskLevels = samples.map((_, i) => profile?.length
      ? T.MathUtils.smoothstep(profile[Math.round(i / (samples.length - 1) * (profile.length - 1))], .060, .135) : 0);
    const addVertex = (index, side) => {
      positions.push(...samples[index].toArray());
      tangents.push(...directions[index].toArray());
      sides.push(side);
      hazards.push(riskLevels[index]);
    };
    for (let i = 1; i < samples.length; i++) {
      addVertex(i - 1, -1); addVertex(i - 1, 1); addVertex(i, -1);
      addVertex(i - 1, 1); addVertex(i, 1); addVertex(i, -1);
    }
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('routeTangent', new T.Float32BufferAttribute(tangents, 3));
    geometry.setAttribute('routeSide', new T.Float32BufferAttribute(sides, 1));
    geometry.setAttribute('routeHazard', new T.Float32BufferAttribute(hazards, 1));
    const airframeMasks = [new T.Vector3(), new T.Vector3(), new T.Vector3()];
    const material = new T.ShaderMaterial({
      depthTest: false, depthWrite: false, side: T.DoubleSide, transparent: true, toneMapped: false,
      uniforms: {
        viewport: { value: new T.Vector2(1, 1) }, radius: { value: preview ? 4 : 4.8 }, opacity: { value: 1 },
        edge: { value: new T.Color(0x102b39) }, fill: { value: new T.Color(preview ? 0xe8fcff : 0x83ebee) },
        warning: { value: new T.Color(0xffb468) }, airframeMasks: { value: airframeMasks }
      },
      vertexShader: `
        attribute vec3 routeTangent;
        attribute float routeSide, routeHazard;
        uniform vec2 viewport;
        uniform float radius;
        varying float lateral, hazard;
        varying vec4 clipPosition;
        void main() {
          vec4 clip = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          vec4 ahead = projectionMatrix * modelViewMatrix * vec4(position + routeTangent, 1.0);
          vec2 delta = (ahead.xy * clip.w - clip.xy * ahead.w) * viewport;
          vec2 normal = vec2(-delta.y, delta.x) / max(length(delta), .0001);
          clip.xy += normal * routeSide * radius * 2.0 / viewport * clip.w;
          gl_Position = clip;
          clipPosition = clip;
          lateral = routeSide;
          hazard = routeHazard;
        }`,
      fragmentShader: `
        uniform vec3 edge, fill, warning, airframeMasks[3];
        uniform vec2 viewport;
        uniform float opacity;
        varying float lateral, hazard;
        varying vec4 clipPosition;
        void main() {
          float band = abs(lateral);
          float inner = 1.0 - smoothstep(.32,.60,band);
          vec3 body = mix(fill,warning,hazard);
          float alpha = opacity * mix(.66,.96,inner) * (1.0 - smoothstep(.77,1.0,band));
          vec2 pixel = clipPosition.xy / clipPosition.w * viewport * .5;
          for (int i = 0; i < 3; i++) {
            vec3 mask = airframeMasks[i];
            if (mask.z > 0.0) alpha *= smoothstep(mask.z, mask.z + 7.0, distance(pixel, mask.xy));
          }
          gl_FragColor = vec4(mix(edge,body,inner), alpha);
          #include <colorspace_fragment>
        }`
    });
    const mesh = new T.Mesh(geometry, material);
    mesh.frustumCulled = false;
    mesh.renderOrder = 49;
    mesh.userData.ownMaterial = true;
    const viewPoint = new T.Vector3();
    mesh.onBeforeRender = (renderer, scene, camera) => {
      const { viewport, radius, opacity } = material.uniforms;
      renderer.getSize(viewport.value);
      const aircraft = mesh.parent.userData.aircraft;
      const inFlight = Boolean(aircraft?.length);
      material.depthTest = inFlight;
      radius.value = inFlight ? 2.1 : preview ? 4 : 4.8;
      opacity.value = inFlight ? .58 : 1;
      // 按飞机在屏幕中的范围留空，连位于镜头前方的航线也不会盖住机身。
      airframeMasks.forEach((mask, index) => {
        mask.set(0, 0, 0);
        const exhibit = aircraft?.[index];
        if (!exhibit?.visible) return;
        viewPoint.copy(exhibit.position).applyMatrix4(camera.matrixWorldInverse);
        const depth = -viewPoint.z;
        if (depth <= camera.near) return;
        const body = exhibit.userData.radius * exhibit.scale.x * 1.12;
        const zoom = camera.projectionMatrix.elements[5] * viewport.value.y * .5;
        const size = body * zoom / (camera.isPerspectiveCamera ? Math.max(camera.near, depth - body) : 1);
        viewPoint.applyMatrix4(camera.projectionMatrix);
        mask.set(viewPoint.x * viewport.value.x * .5, viewPoint.y * viewport.value.y * .5, size);
      });
    };
    return mesh;
  }

  function pathObject(route, points, target, preview = false) {
    // 参考航线可能被包装成只暴露部分方法的曲线，按能力降级取样，避免启动时抛错。
    const samples = route?.curve?.getSpacedPoints ? route.curve.getSpacedPoints(190)
      : route?.curve?.getPoints ? route.curve.getPoints(190) : (points || []);
    if (!samples.length || target && samples.length < 2) return null;
    const object = new T.Group();
    if (target) {
      const material = new T.LineDashedMaterial({
        color: 0xdeeff7, dashSize: 1.04, gapSize: 0.47, transparent: true, opacity: 0.78,
        depthTest: false, depthWrite: false, toneMapped: false
      });
      const path = new T.Line(new T.BufferGeometry().setFromPoints(samples), material);
      path.computeLineDistances();
      path.renderOrder = 48;
      path.userData.ownMaterial = true;
      object.add(path);
      return object;
    }
    if (samples.length >= 2) object.add(routeRibbon(samples, route, preview));

    function anchors(positions, color, size, order) {
      if (!positions.length) return;
      const material = new T.PointsMaterial({
        color, map: anchorDot(), alphaTest: 0.04, size, sizeAttenuation: false,
        depthTest: false, depthWrite: false, toneMapped: false, transparent: true
      });
      const dots = new T.Points(new T.BufferGeometry().setFromPoints(positions), material);
      dots.renderOrder = order;
      dots.userData.ownMaterial = true;
      object.add(dots);
    }

    const nodes = points || [];
    const stride = Math.max(1, Math.ceil(nodes.length / 18));
    anchors(nodes.slice(1, -1).filter((_, i) => i % stride === 0), 0xd4f6ff, 6, 50);
    if (nodes.length) anchors([nodes[0]], 0xb0ffcc, 12, 51);
    if (nodes.length > 1) anchors([nodes.at(-1)], 0xffe1a4, 12, 51);
    return object;
  }

  let anchorTexture;
  function anchorDot() {
    anchorTexture ||= canvasTexture(16, 16, context => {
      context.fillStyle = '#ffffff';
      context.beginPath();
      context.arc(8, 8, 6, 0, turn);
      context.fill();
    });
    return anchorTexture;
  }

  // 航圈位于实际三维航点，分段、描边和亮度让它从海面和座舱玻璃背景中凸显。
  function gateTexture(preview) {
    return canvasTexture(192, 192, (context, width, height) => {
      context.translate(width / 2, height / 2);
      context.lineCap = 'round';
      const radius = preview ? 65 : 72;
      const arc = new Path2D();
      for (let index = 0; index < 4; index++) {
        const angle = index * Math.PI / 2;
        arc.moveTo(radius * Math.cos(angle + .16), radius * Math.sin(angle + .16));
        arc.arc(0, 0, radius, angle + .16, angle + Math.PI / 2 - .16);
      }
      context.lineWidth = preview ? 9 : 13;
      context.strokeStyle = '#102c38';
      context.stroke(arc);
      context.lineWidth = preview ? 4.2 : 7;
      context.strokeStyle = preview ? '#7ed5ec' : '#9bffe0';
      context.stroke(arc);
      if (preview) return;
      const ticks = new Path2D();
      for (let index = 0; index < 4; index++) {
        const angle = index * Math.PI / 2;
        const x = Math.cos(angle), y = Math.sin(angle);
        ticks.moveTo(x * 87, y * 87);
        ticks.lineTo(x * 68, y * 68);
      }
      context.lineWidth = 12;
      context.strokeStyle = '#103141';
      context.stroke(ticks);
      context.lineWidth = 5;
      context.strokeStyle = '#e9fff6';
      context.stroke(ticks);
    });
  }

  function gatePassTexture() {
    return canvasTexture(192, 192, (context, width, height) => {
      context.translate(width / 2, height / 2);
      const ring = new Path2D();
      ring.arc(0, 0, 74, 0, turn);
      context.shadowColor = '#67ffc1';
      context.shadowBlur = 10;
      context.lineWidth = 7;
      context.strokeStyle = '#73ffbd';
      context.stroke(ring);
      context.shadowBlur = 0;
      context.lineWidth = 2.5;
      context.strokeStyle = '#eafff1';
      context.stroke(ring);
      const marks = new Path2D();
      for (let i = 0; i < 12; i++) {
        const angle = i * turn / 12;
        const x = Math.cos(angle), y = Math.sin(angle);
        const end = i % 3 === 0 ? 93 : 88;
        marks.moveTo(x * 80, y * 80);
        marks.lineTo(x * end, y * end);
      }
      context.stroke(marks);
    });
  }

  function nextGateMarker(texture) {
    const marker = new T.Sprite(new T.SpriteMaterial({ map: texture, transparent: true, depthTest: false, depthWrite: false, toneMapped: false }));
    marker.name = 'manual-next-gate';
    marker.visible = false;
    marker.renderOrder = 60;
    return marker;
  }

  function gateDirectionMarker() {
    const map = canvasTexture(96, 96, context => {
      context.beginPath();
      context.moveTo(48, 14);
      context.lineTo(77, 53);
      context.lineTo(48, 42);
      context.lineTo(19, 53);
      context.closePath();
      context.lineJoin = 'round';
      context.lineWidth = 11;
      context.strokeStyle = '#30252b';
      context.stroke();
      context.fillStyle = '#ffdc87';
      context.fill();
      context.beginPath();
      context.moveTo(30, 70);
      context.lineTo(48, 59);
      context.lineTo(66, 70);
      context.lineWidth = 10;
      context.stroke();
      context.lineWidth = 4;
      context.strokeStyle = '#ffedb9';
      context.stroke();
    });
    const marker = new T.Sprite(new T.SpriteMaterial({ map, transparent: true, depthWrite: false, depthTest: false, sizeAttenuation: false, toneMapped: false }));
    marker.name = 'manual-gate-direction';
    marker.visible = false;
    marker.renderOrder = 61;
    return marker;
  }

  // 彩烟在表演期间写进定长缓冲区，暂停时保留时间、颜色及轨迹。
  function smokeTrail(scene, exhaust = false) {
    const length = exhaust ? 2700 : 36000;
    const pos = new Float32Array(length * 3);
    const cols = new Float32Array(length * 3);
    const born = new Float32Array(length).fill(-1000);
    const seeds = new Float32Array(length);
    const geom = new T.BufferGeometry();
    const positions = new T.BufferAttribute(pos, 3).setUsage(T.DynamicDrawUsage);
    const colors = new T.BufferAttribute(cols, 3).setUsage(T.DynamicDrawUsage);
    const dates = new T.BufferAttribute(born, 1).setUsage(T.DynamicDrawUsage);
    geom.setAttribute('position', positions);
    geom.setAttribute('tint', colors);
    geom.setAttribute('born', dates);
    const seedAttribute = new T.BufferAttribute(seeds, 1).setUsage(T.DynamicDrawUsage);
    geom.setAttribute('seed', seedAttribute);
    const attributes = [positions, colors, dates, seedAttribute];
    for (const attribute of attributes) attribute.onUpload(() => attribute.clearUpdateRanges());
    geom.setDrawRange(0, 0);
    const shader = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { now: { value: 0 }, pixels: { value: 1 }, span: { value: exhaust ? 6 : 600 },viewportHeight:{value:720} },
      vertexShader: `uniform float now, pixels, span, viewportHeight;
        attribute vec3 tint;
        attribute float born,seed;
        varying vec4 shade;varying float puffSeed;
        void main() {
          float age=max(0.0,now-born),life=clamp(age/span,0.0,1.0),spread=sqrt(min(age,180.0));
          puffSeed=seed;
          vec3 drift=vec3(sin(seed*37.0+age*.13),cos(seed*53.0+age*.09),sin(seed*71.0-age*.11))*(.012+spread*.025);
          drift.y+=min(age,180.0)*.004;
          vec4 mvPosition = modelViewMatrix * vec4(position + drift, 1.0);
          shade = vec4(mix(tint, vec3(.86,.89,.91),min(.34,.06+spread*.02))*(.87+seed*.13), pow(1.0-life,.9)*(.12+seed*.075));
          gl_Position = projectionMatrix * mvPosition;
          bool perspective = projectionMatrix[3][3] < 0.5;
          float diameter=(.22+spread*.12)*(.75+seed*.5);
          float projection=viewportHeight*pixels*projectionMatrix[1][1]*.5;
          gl_PointSize=clamp(diameter*projection/(perspective?max(.1,-mvPosition.z):1.0),2.0,110.0*pixels);
        }`,
      fragmentShader: `varying vec4 shade;varying float puffSeed;
        float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
        float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
        void main() {
          vec2 p=gl_PointCoord-.5;
          // 噪声最多将烟团边缘推至 .535，透明角落及已消散的烟点无需计算噪声。
          if (shade.a <= 0.0 || dot(p,p) >= .54*.54) discard;
          float angle=puffSeed*6.283,c=cos(angle),s=sin(angle);p=mat2(c,-s,s,c)*p;
          float cloud=noise(p*7.0+puffSeed*41.0)*.65+noise(p*15.0+puffSeed*13.0)*.35;
          float edge=1.0-smoothstep(.13,.49,length(p)+(.5-cloud)*.09);
          float alpha=shade.a*edge*(.45+cloud*.8);
          gl_FragColor = vec4(shade.rgb*(.86+cloud*.17),alpha);
          #include <colorspace_fragment>
        }`,
    });
    const mesh = new T.Points(geom, shader);
    mesh.visible = false;
    mesh.frustumCulled = false;
    mesh.renderOrder = 12;
    mesh.userData.ownMaterial = true;
    scene.add(mesh);
    let cursor = 0, totalWritten = 0, queued = 0;
    return {
      write(p, color, when) {
        totalWritten++;
        const offset = 3 * cursor;
        pos[offset] = p.x;
        pos[offset + 1] = p.y;
        pos[offset + 2] = p.z;
        cols[offset] = color.r;
        cols[offset + 1] = color.g;
        cols[offset + 2] = color.b;
        born[cursor] = when;
        const random = Math.sin(p.x * 12.9898 + p.y * 78.233 + p.z * 39.425 + when * .79) * 43758.5453;
        seeds[cursor] = random - Math.floor(random);
        cursor = (cursor + 1) % length;
      },
      update(when, pixels, height = 720) {
        shader.uniforms.now.value = when;
        shader.uniforms.pixels.value = pixels;
        shader.uniforms.viewportHeight.value = height;
        const pending = totalWritten - queued;
        if (!pending) return;
        // 只提交已写入的点。环形缓冲跨过末尾时，分别上传末尾和开头的改动。
        const start = queued % length;
        const tail = Math.min(pending, length - start);
        for (const attribute of attributes) {
          const size = attribute.itemSize;
          if (pending >= length) {
            attribute.clearUpdateRanges();
            attribute.addUpdateRange(0, length * size);
          } else {
            attribute.addUpdateRange(start * size, tail * size);
            if (pending > tail) attribute.addUpdateRange(0, (pending - tail) * size);
          }
          attribute.needsUpdate = true;
        }
        queued = totalWritten;
        geom.setDrawRange(0, Math.min(totalWritten, length));
        mesh.visible = true;
      },
      delete() { dispose(mesh); },
      get count(){return Math.min(length,totalWritten);},
    };
  }

  window.createAirshowScene = function (container, textures = {}) {
    // 先用一次性上下文探显卡，定档后再建渲染器，抗锯齿等构造期开关才能一次到位。
    const quality = window.AirshowQuality;
    quality?.probe();
    const renderSettings = quality?.settings;
    const detailTier = quality?.renderTier === 'ultralow' ? 'low' : quality?.renderTier || 'medium';
    const renderer = new T.WebGLRenderer({ antialias: renderSettings?.aa !== false, alpha: false,
      preserveDrawingBuffer: true, powerPreference: 'high-performance' });
    const effects = window.createAirshowEffects?.(T, renderer);
    const retroSurfaces = window.AirshowRetroSurfaces.create(T);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.outputColorSpace = T.SRGBColorSpace;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.99;
    renderer.localClippingEnabled = true;
    renderer.shadowMap.enabled = renderSettings?.shadows !== false;
    // 低档用单次采样的硬阴影，保留地面投影但省掉软阴影的多重采样。
    renderer.shadowMap.type = renderSettings?.shadowBasic ? T.BasicShadowMap : T.PCFSoftShadowMap;
    const canvas = renderer.domElement;
    canvas.setAttribute('aria-label', '交互式航展空域与三维展机');
    canvas.style.touchAction = 'none';
    if (document.documentElement.dataset.airshowTouchFallback === 'true') canvas.setAttribute('touch-action', 'none');
    container.appendChild(canvas);

    const world = new T.Scene();
    if (effects) world.add(effects.speedTrails);
    const environment = renderer.capabilities.isWebGL2 ? coastalEnvironment(textures.environment) : null;
    let overcastEnvironment = null;
    world.environment = environment;
    const rockMap = textures.coast ? new T.Texture(textures.coast) : null;
    if (rockMap) {
      rockMap.colorSpace = T.SRGBColorSpace;
      rockMap.wrapS = rockMap.wrapT = T.RepeatWrapping;
      rockMap.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      rockMap.needsUpdate = true;
    }
    const air = {
      consoleLook: { value: 0 },
      menuTone: { value: 0 }, horizonMist: { value: new T.Color() }, sunDirection: { value: new T.Vector3() },
      sunlight: { value: 1 }, warmth: { value: 0 }, cloudiness: { value: 0 }, mistiness: { value: 0 },
      wind: { value: 0 }, oceanTime: { value: 0 }, waterRange: { value: new T.Vector2() },
    };
    const cloudAtlas = textures.cloudAtlas ? new T.Texture(textures.cloudAtlas) : null;
    if (cloudAtlas) {
      cloudAtlas.wrapS = T.RepeatWrapping;
      cloudAtlas.needsUpdate = true;
    }
    world.fog = new T.Fog();
    const { sky: worldSky, key: worldKey, rim: worldRim } = lightRig(world, false);
    const keyAxis = new T.Vector3();
    world.add(worldKey.target);
    const shadowSize = window.AirshowQuality?.settings.shadow || (window.AirshowDevice?.isMobile() ? 512 : 1024);
    worldKey.shadow.mapSize.set(shadowSize, shadowSize);
    worldKey.shadow.camera.near = 1;
    worldKey.shadow.camera.far = 90;
    worldKey.shadow.bias = -.00048;
    const sky = skyDome(world, air, cloudAtlas, detailTier);
    let space = null, starPass = null;
    const airportGround = new T.Group();
    world.add(airportGround);
    const islands = offshoreIslands(airportGround, air, textures, rockMap);
    const city = window.createCinematicTerrain?.(T, rockMap, retroSurfaces.register);
    if (city) airportGround.add(city);
    const field = window.createAirfieldDetail?.(T, textures, city?.userData.shoreline, waterLevel, city?.userData.airportRoads, retroSurfaces.register);
    if (field) airportGround.add(field);
    else {
      const { runway } = window.AirshowFlight;
      box(airportGround, runway.length + 2 * runway.stopway + 36, 0.47, 161, 0, -0.33, 41.5, material(0x596c68));
      airfield(airportGround);
    }
    const ocean = sea(world, air, field?.userData.shallows, cloudAtlas, detailTier);
    const coast = field?.userData.mapSources?.().shoreline;
    const islandProbe = new T.Raycaster();
    islandProbe.ray.direction.set(0, -1, 0);
    // 近水时才检查岸线，只对落在岛屿包围盒内的点查询岛面。
    function waterSurface({ x, z }, map) {
      if (map !== 'airport') return window.AirshowFreeMaps.height(map, x, z, waterLevel) === waterLevel ? waterLevel : null;
      if (!coast || city?.userData.onMainland(x, z)) return null;
      let inland = false;
      for (let i = 0, j = coast.length - 1; i < coast.length; j = i++) {
        const a = coast[i], b = coast[j];
        if ((a.z > z) !== (b.z > z) && x < a.x + (z - a.z) * (b.x - a.x) / (b.z - a.z)) inland = !inland;
      }
      if (inland) return null;
      for (const { bounds, mesh } of islands.islands) {
        if (x < bounds.min.x || x > bounds.max.x || z < bounds.min.z || z > bounds.max.z) continue;
        islandProbe.ray.origin.set(x, bounds.max.y + 1, z);
        islandProbe.far = islandProbe.ray.origin.y - waterLevel;
        if (islandProbe.intersectObject(mesh, false).length) return null;
      }
      return waterLevel;
    }
    let terrain = null;
    retroSurfaces.register(world);
    retroSurfaces.register(islands.near);
    const groundFrustum = new T.Frustum();
    const groundProjection = new T.Matrix4();
    // 主菜单共享地景和天光，独立层隔离航点、演出轨迹与展台飞机。
    world.traverse(object => {
      object.layers.enable(menuLayer);
      // 地景的局部变换在创建时确定，后续只更新天气材质和实例数量。
      if (object === sky || object === ocean || !(object.isMesh || object.isGroup || object === world)) return;
      object.updateMatrix();
      object.matrixAutoUpdate = false;
    });
    const menuScenery = new T.Group();
    menuScenery.layers.set(menuLayer);
    const menuSun = new T.DirectionalLight(0xffbd8b, 1.61);
    menuSun.layers.set(menuLayer);
    menuSun.position.set(6, 13, -49);
    menuScenery.add(menuSun);
    const shadowMaterial = new T.MeshBasicMaterial({ map: canvasTexture(128, 128, (ctx, w, h) => {
      const gradient = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
      gradient.addColorStop(0, 'rgba(12, 34, 46, 0.4)');
      gradient.addColorStop(1, 'rgba(12, 34, 46, 0)');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, w, h);
    }), transparent: true, depthWrite: false });
    const shadow = plane(world, 8.8, 5.8, -1.0, 0.037, -0.7, shadowMaterial);
    const contactShadows = Array.from({ length: 3 }, () => {
      const item = plane(world, 0.65, 0.57, 0, 0.036, 0, shadowMaterial.clone());
      item.visible = false;
      return item;
    });
    const wheelContact = new T.Vector3();
    const tracker = new T.Sprite(new T.SpriteMaterial({
      map: canvasTexture(64, 64, (ctx, w, h) => {
        ctx.lineWidth = 3;
        ctx.strokeStyle = 'rgba(243, 252, 255, 0.92)';
        const mid = w / 2;
        for (let i = 0; i < 4; i++) {
          ctx.save();
          ctx.translate(mid, h / 2);
          ctx.rotate(i * Math.PI / 2);
          ctx.beginPath();
          ctx.moveTo(-22, -13);
          ctx.lineTo(-22, -22);
          ctx.lineTo(-13, -22);
          ctx.stroke();
          ctx.restore();
        }
      }), depthTest: false, sizeAttenuation: false, toneMapped: false,
    }));
    tracker.name = '规划本机标记';
    tracker.visible = false;
    tracker.renderOrder = 24;
    world.add(tracker);
    const navigation = new T.Scene();
    const pilotLayouts = new Map();
    let pilot = null;
    const nextGate = nextGateMarker(gateTexture(false));
    const previewTexture = gateTexture(true);
    const planningGates = new T.Group();
    planningGates.name = 'planning-route-gates';
    planningGates.visible = false;
    let planningGateRoute = null;
    let planningGateCount = 0;
    const upcomingGates = [nextGateMarker(previewTexture), nextGateMarker(previewTexture)];
    const gateWave = nextGateMarker(gatePassTexture());
    const gateEcho = nextGateMarker(previewTexture);
    gateWave.name = 'gate-pass-wave';
    gateEcho.name = 'gate-pass-echo';
    gateWave.renderOrder = 62;
    gateEcho.renderOrder = 61;
    const gatePassViewPoint = new T.Vector3();
    let gatePassAt = -Infinity;
    let gatePassRadius = 0;
    const gatePointer = gateDirectionMarker();
    upcomingGates.forEach((marker, index) => {
      marker.name = `manual-following-gate-${index + 1}`;
      marker.renderOrder = 57 - index;
    });
    navigation.add(nextGate, gatePointer, ...upcomingGates, gateWave, gateEcho, planningGates);
    let flareTexture = null;

    const plan = new T.OrthographicCamera(-51, 51, 30, -30, 0.05, 920);
    plan.position.set(0, 21.5, 125);
    plan.lookAt(0, 21.5, 0);
    const inspection = new T.PerspectiveCamera(38, 1, 0.05, 950);
    const runCamera = new T.PerspectiveCamera(43, 1, 0.045, 950);
    const transitionCamera = runCamera.clone();
    const viewBlendTime = .94;
    let viewBlend = null;
    const freeCamera = new T.PerspectiveCamera(43, 1, 0.045, 950);
    let freeFocus = null;
    const freeTravel = new T.Vector3();
    const menuCamera = new T.PerspectiveCamera(43, 1, 0.08, 950);
    menuCamera.layers.set(menuLayer);
    const freeOrbit = typeof T.OrbitControls === 'function' ? new T.OrbitControls(freeCamera, canvas) : null;
    if (freeOrbit) {
      freeOrbit.enabled = false;
      freeOrbit.enableDamping = true;
      freeOrbit.dampingFactor = 0.09;
      freeOrbit.minDistance = 4.5;
      freeOrbit.maxDistance = 195;
      freeOrbit.maxPolarAngle = Math.PI * 0.497;
      freeOrbit.getPointerCoordinates = event => window.AirshowDevice?.isRotated()
        ? window.AirshowDevice.toLocalPoint(event.clientX, event.clientY, canvas) : null;
    }
    const thumbnailCache = new Map();
    let thumbnailUnavailable = false;
    const inspections = new Map();
    let thumbnailRenderer = null;
    let mode = 'plan';
    let drawing = false;
    let routeVisible = false;
    let guideObject = null;
    let routeLine = null;
    let routeDraft = null;
    let overviewRouteLine = null;
    let overviewRouteBounds = null;
    let routeGuidance = null;
    let routeBounds = null;
    let routeHasStartGate = false;
    const routeCenter = new T.Vector3(0, 16.5, 0);
    let routeViewScale = 1;
    let navigationRoute = null;
    let navigationFlightRoute = null;
    let navigationPoints = [];
    let gateHud = null;
    let navigationTop = 0;
    let weather = 'clear';
    let active = null;
    let activeId = null;
    let flight = null;
    let physicalEnabled = false;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let rotationEnabled = !reducedMotion.matches;
    let menuEnabled = false;
    let menuTime = 0;
    let menuElapsed = 0;
    let menuNeedsDraw = true;
    canvas.addEventListener('webglcontextrestored', () => {
      // Three.js 重建缓冲后，静态首页也要强制重绘一次。
      menuNeedsDraw = sizeDirty = true;
      lastDpr = 0;
      resetPaceWindow();
    });
    function loadSceneryDetail() {
      // 首帧已经交给浏览器。逐套补齐原图，离线或载入失败时保留首屏纹理。
      function upgrade(texture, image) {
        if (!texture || !image) return;
        texture.dispose();
        texture.image = image;
        texture.needsUpdate = true;
        menuNeedsDraw = true;
      }
      const largeSky = detailTier === 'high' && renderer.capabilities.maxTextureSize >= 4096;
      const skyImage = largeSky ? loadCloudAtlas('4k').then(image => image || loadCloudAtlas('2k')) : loadCloudAtlas('2k');
      skyImage.then(image => upgrade(cloudAtlas, image));
      loadTextureScript('assets/airshow-terrain-textures.js', 'AirshowTerrainTextureData')
        .then(decodeTextureSet).then(({ coast, islandCanopy }) => {
          upgrade(rockMap, coast);
          if (islands.near.map !== rockMap) upgrade(islands.near.map, islandCanopy);
          if (coast && islands.near.normalMap) normalFromImage(coast, islands.near.normalMap);
        });
    }
    let menuReducedMotion = false;
    let menuLead = null;
    let menuLeadId = null;
    let menuFormation = [];
    let menuVapor = null;
    const menuReadings = { speed: 0, altitude: 0, heading: 0 };
    const menuAhead = new T.Vector3();
    const menuOffset = new T.Vector3();
    const menuLook = new T.Vector3();
    const projectedMenuPoint = new T.Vector3();
    const menuAttitude = new T.Euler(0, 0, 0, 'YXZ');
    const followerAim = new T.Vector3();
    const followerAttitude = new T.Quaternion();
    const followerUp = new T.Vector3();
    const followerLook = new T.Vector2();
    const followerLead = new T.Vector3();
    const leadUp = new T.Vector3();
    const cockpitTarget = new T.Vector2();
    const cockpitAngles = new T.Vector2();
    const cockpitLocal = new T.Euler(0, 0, 0, 'YXZ');
    const cockpitRotation = new T.Quaternion();
    const cockpitForward = new T.Vector3(0, 0, -1);
    const cockpitAttitude = new T.Quaternion();
    const noseProjection = new T.Vector3();
    const pathProjection = new T.Vector3();
    let boresight = null;
    let flightPathHud = null;
    const pilotEye = new T.Vector3();
    const headOffset = new T.Vector3();
    const headTarget = new T.Vector3();
    let replayShot = null;
    let replayCut = false;
    const speedFeedback = { age: Infinity, ignited: false, boost: 0, impulse: 0, rebound: 0, rush: 0, buffet: 0, acceleration: 0 };
    const heatSources = Array.from({ length: 2 }, () => ({ from: new T.Vector4(), to: new T.Vector4(), gain: 0, nearDepth: 1 }));
    const heatStart = new T.Vector3();
    const heatEnd = new T.Vector3();
    const heatDepth = new T.Vector3();
    const heatScale = new T.Vector3();
    let heatClearDepth = 1;
    let cameraSetback = 0;
    let chaseSway = 0;
    let cameraBankLag = 0;
    let previousPerspective = '';
    let inspectionGear = true;
    let inspectionControls = false;
    let demonstrationClock = 0;
    let lastW = 0;
    let lastDensity = 0;
    let lastDpr = 0;
    let lastRasterHeight = 0;
    let lastMobile;
    let sizeDirty = true;
    // HUD 每帧会写入样式。容器尺寸由观察器通知，避免下一帧先强制浏览器重新布局。
    const sizeObserver = typeof ResizeObserver === 'function' ? new ResizeObserver(() => { sizeDirty = true; }) : null;
    sizeObserver?.observe(container);
    // 自动档先缩短远景，再按持续压力调整三维分辨率和绘制频率。
    let postEnabled = Boolean(effects) && renderSettings?.post !== false;
    let groundSettings = renderSettings;
    let ultraMap = null;
    let ultraLoad = null;
    let ultraFailed = false;
    const ultraRequests = new Map();
    function loadUltraTexture(path, key) {
      // 快速降档再升档时共享在途脚本，避免两个回调争用同一份图像数据。
      if (!ultraRequests.has(path)) {
        ultraRequests.set(path, loadTextureScript(path, key).finally(() => ultraRequests.delete(path)));
      }
      return ultraRequests.get(path);
    }
    let paceClock = 0;
    let paceStamp = null;
    const frameIntervals = [];
    let sampledView = '';
    let viewTarget = 1;
    let fastWindows = 0;
    const pace = { fps: 0, p95Ms: 0, longFrames: 0, view: '', stage: 0, scale: 1,
      tier: window.AirshowQuality?.tier || 'medium', windows: 0, slow: 0, hidden: false };

    function resetPaceWindow() {
      frameIntervals.length = 0;
      paceClock = 0;
      paceStamp = null;
      pace.slow = fastWindows = 0;
    }

    function setPaceStage(stage) {
      if ((stage >= 2) !== (pace.stage >= 2)) lastDpr = 0;
      pace.stage = stage;
      viewTarget = stage ? .84 : 1;
      pace.slow = fastWindows = 0;
    }

    function watchPace(paused, dt, now) {
      pace.hidden = document.hidden;
      const activeView = flight && !paused && !pace.hidden ? mode : '';
      if (activeView !== sampledView) {
        sampledView = activeView;
        resetPaceWindow();
      }
      if (!activeView) return;
      pace.scale = T.MathUtils.damp(pace.scale, viewTarget, .95, dt);
      // 切后台、切机位和暂停已在上面重置。飞行中的长帧仍计入，以识别持续卡顿。
      if (paceStamp === null || now <= paceStamp) {
        resetPaceWindow();
        paceStamp = now;
        return;
      }
      const interval = now - paceStamp;
      paceStamp = now;
      frameIntervals.push(interval);
      paceClock += interval;
      if (paceClock < 2000) return;
      frameIntervals.sort((a, b) => a - b);
      pace.fps = frameIntervals.length * 1000 / paceClock;
      pace.p95Ms = frameIntervals[Math.ceil(frameIntervals.length * .95) - 1];
      pace.longFrames = frameIntervals.reduce((count, ms) => count + Number(ms > 100), 0);
      pace.view = activeView;
      pace.windows++;
      paceClock = 0;
      frameIntervals.length = 0;
      if (!quality.auto) return;
      if (pace.stage === 3) {
        // 限帧本身会把读数压到 30。连续稳定后主动解除上限，重新测量余量。
        // 40 / 50 Hz 屏幕取整后会交替绘制长短帧，稳定的平均 30 帧也应得到试跑机会。
        fastWindows = pace.fps >= 27 && pace.p95Ms <= 52 ? fastWindows + 1 : 0;
        if (fastWindows >= 8) setPaceStage(2);
        return;
      }
      const slow = pace.fps < (pace.stage === 2 ? 45 : 54) && pace.p95Ms > 22;
      pace.slow = slow ? pace.slow + 1 : 0;
      fastWindows = pace.fps >= 55 && pace.p95Ms < 20 ? fastWindows + 1 : 0;
      if (pace.slow >= 2) {
        setPaceStage(pace.stage + 1);
      } else if (fastWindows >= 3) {
        if (pace.stage) setPaceStage(pace.stage - 1);
        else viewTarget = Math.min(1.10, viewTarget + .045);
        fastWindows = 0;
      }
    }

    function applyQuality() {
      const settings = window.AirshowQuality?.settings;
      if (!settings) return;
      if (quality.tier !== 'ultrahigh') {
        ultraMap?.dispose();
        ultraMap = null;
        ultraFailed = false;
      }
      groundSettings = settings;
      resetPaceWindow();
      setPaceStage(0);
      pace.scale = 1;
      renderer.shadowMap.enabled = settings.shadows !== false;
      if (settings.shadow > 0 && worldKey.shadow.mapSize.x !== settings.shadow) {
        worldKey.shadow.mapSize.set(settings.shadow, settings.shadow);
        worldKey.shadow.map?.dispose();
        worldKey.shadow.map = null;
      }
      // 降档立即释放后期缓冲。再次升档时按当前尺寸和采样数重建。
      const enablePost = Boolean(effects) && settings.post !== false;
      if (postEnabled && !enablePost) effects.releaseTarget();
      postEnabled = enablePost;
      window.AirshowShade?.setDetail(settings.detail ? .58 : 0);
      lastDpr = 0;
      menuNeedsDraw = true;
    }
    let lastH = 0;
    let clearAspect = 1;
    let showMargin = 1;
    let overviewMargin = 1;
    let insets = { left: 0, right: 0, top: 0, bottom: 0 };
    let viewFrame = insets;
    let viewChanged = true;
    const inspectionOrbit = orbit(inspection, canvas, () => !menuEnabled && !flight && !drawing && !routeVisible && (mode === 'plan' || mode === 'free' && !freeOrbit));

    function updateAtmosphere() {
      const inMenu = menuEnabled && (weather === 'clear' || weather === 'sunset');
      const profile = menuEnabled && weather === 'clear' ? menuClear : weatherProfiles[weather];
      // 云层和海雾压低镜面高光，使座舱与机身反射随亮度条件变化。
      if (environment && (weather === 'overcast' || weather === 'fog')) {
        overcastEnvironment ||= coastalEnvironment(textures.environment, true);
        world.environment = overcastEnvironment;
      } else world.environment = environment;
      air.menuTone.value = Number(menuEnabled);
      air.horizonMist.value.set(profile.haze);
      if (inMenu) air.sunDirection.value.set(-0.23, weather === 'sunset' ? .060 : .082, -0.965);
      else air.sunDirection.value.fromArray(profile.direction);
      air.sunDirection.value.normalize();
      air.sunlight.value = profile.sun;
      air.warmth.value = profile.warmth;
      air.cloudiness.value = profile.cloud;
      air.mistiness.value = profile.mistiness ?? 0;
      air.wind.value = profile.wind;
      air.waterRange.value.fromArray(profile.waterRange);
      world.fog.color.set(profile.fog);
      if (terrain) {
        const ice = terrain.map === 'glacier';
        const dust = new T.Color(ice ? 0x94cbde : 0xe2b590);
        air.horizonMist.value.lerp(dust, profile.sun * .56);
        world.fog.color.lerp(dust, profile.sun * .48);
        world.fog.color.lerp(air.horizonMist.value, .2);
        air.warmth.value *= ice ? .46 : 1.13;
      }
      // 拉近远山与天幕的色调，阴天和海雾仍取各自的天气色。
      if (air.consoleLook.value) world.fog.color.lerp(air.horizonMist.value, .58);
      [world.fog.near, world.fog.far] = profile.fogRange;
      worldSky.color.set(profile.ambient[0]);
      worldSky.groundColor.set(profile.ambient[1]);
      worldSky.intensity = profile.ambient[2];
      worldKey.color.set(profile.light[0]);
      worldKey.intensity = profile.light[1];
      if (inMenu) worldKey.position.set(-20, 7, -21);
      else worldKey.position.copy(air.sunDirection.value).multiplyScalar(300);
      keyAxis.copy(worldKey.position).normalize();
      worldKey.target.position.set(0, 0, 0);
      worldRim.intensity = profile.rim;
      if (inMenu) worldRim.position.set(7, 7, -13);
      else worldRim.position.set(-7, 9, -13);
      menuSun.intensity = inMenu ? (weather === 'sunset' ? 1.18 : 1.61) : 0;
      // 烘焙投影随日照强度变化，阴天和海雾里退成淡淡的接触暗部。
      const shade = Math.min(1, profile.sun * .82 + .16) * (window.AirshowQuality?.settings.shade ?? 1);
      window.AirshowShade?.setSun(shade);
      field?.userData.setShade?.(shade);
      city?.userData.setSky?.(air.horizonMist.value.r * (.6 + .5 * profile.sun),
        air.horizonMist.value.g * (.6 + .5 * profile.sun), air.horizonMist.value.b * (.6 + .5 * profile.sun));
      for (const { sprite, opacity } of menuVapor || []) sprite.material.opacity = opacity * (weather === 'fog' ? .52 : 1);
      menuNeedsDraw = true;
    }

    function updateAircraftShadow(exhibit, onRunway) {
      // 阴影相机只包住近景飞机，避免机场和城市参与额外的阴影通道。
      worldKey.castShadow = renderer.shadowMap.enabled && Boolean(exhibit);
      worldKey.target.position.set(0, 0, 0);
      worldKey.position.copy(keyAxis).multiplyScalar(36);
      if (!worldKey.castShadow) return;
      const radius = Math.max(.58, exhibit.userData.radius * exhibit.scale.x * 1.45);
      const shadow = worldKey.shadow;
      if (shadow.camera.right !== radius) {
        shadow.camera.left = shadow.camera.bottom = -radius;
        shadow.camera.right = shadow.camera.top = radius;
        shadow.camera.updateProjectionMatrix();
      }
      shadow.normalBias = onRunway ? .0022 : .043;
      worldKey.target.position.copy(exhibit.position);
      worldKey.position.add(exhibit.position);
    }

    function setWeather(value) {
      weather = Object.hasOwn(weatherProfiles, value) ? value : 'clear';
      updateAtmosphere();
    }

    function setMenuScreen(value) {
      const enabled = Boolean(value);
      if (menuEnabled === enabled) return;
      menuEnabled = enabled;
      // 首页离场后保留编队和云层，飞行时无需遍历这些首页节点。
      if (enabled) world.add(menuScenery);
      else menuScenery.removeFromParent();
      menuElapsed = 0;
      gateHud = null;
      boresight = null;
      updateAtmosphere();
      if (freeOrbit) freeOrbit.enabled = !menuEnabled && mode === 'free' && !drawing;
      viewChanged = true;
    }

    function menuFrame(dt) {
      const id = activeId || 'j20a';
      const motionOff = reducedMotion.matches;
      if (!motionOff) menuElapsed += dt;
      const dirty = menuNeedsDraw || menuLeadId !== id || menuReducedMotion !== motionOff;
      if (!dirty && (motionOff || lastW < 620 && menuElapsed < 1 / 30)) return;
      const elapsed = motionOff ? 0 : menuElapsed;
      menuNeedsDraw = false;
      menuReducedMotion = motionOff;
      menuElapsed = 0;
      menuTime += elapsed;
      if (id !== menuLeadId) {
        if (menuLead) dispose(menuLead);
        menuFormation.forEach(({ aircraft }) => dispose(aircraft));
        menuFormation = [];
        menuLead = model(id, retroSurfaces.register);
        menuLeadId = id;
        if (menuLead) {
          animateGear(menuLead, 0, 0, true);
          menuFormation = menuWingmen(menuLead, menuScenery);
          menuFormation.forEach(({ aircraft }) => retroSurfaces.register(aircraft));
          showSpinnerDisks(menuLead);
          attachExhaust(menuLead);
          const wakes = menuWake(menuLead.children[0]);
          menuLead.userData.menuWake = wakes?.[0]?.children[0].material;
          menuLead.traverse(object => object.layers.set(menuLayer));
          menuScenery.add(menuLead);
        }
      }
      if (!menuVapor) {
        menuVapor = menuClouds(menuScenery);
        updateAtmosphere();
      }
      const t = menuTime;
      const circuit = t * .033 + 2.11;
      const altitude = 34.8 + 1.15 * Math.sin(t * .19);
      menuLook.set(107 + 109 * Math.cos(circuit), altitude, -196 + 74 * Math.sin(circuit));
      menuAhead.set(-109 * .033 * Math.sin(circuit), 1.15 * .19 * Math.cos(t * .19), 74 * .033 * Math.cos(circuit));
      const meters = window.AirshowFlight?.worldMeters || 38;
      menuReadings.speed = menuAhead.length() * meters * 3.6;
      menuReadings.altitude = altitude * meters;
      menuReadings.heading = (T.MathUtils.radToDeg(Math.atan2(menuAhead.x, -menuAhead.z)) + 360) % 360;
      const yaw = Math.atan2(-menuAhead.x, -menuAhead.z);
      menuAttitude.set(0, yaw, 0);
      if (menuLead) {
        menuLead.position.copy(menuLook);
        menuLead.rotation.set(-0.022 + 0.035 * Math.sin(t * .49), yaw, -.11 + .065 * Math.sin(t * .44 + .66), 'YXZ');
        paintExhaust(menuLead, 0.98 + 0.019 * Math.sin(t * .43), t, true);
        if (menuLead.userData.menuWake) menuLead.userData.menuWake.uniforms.clock.value = t;
        if (elapsed > 0) animateParts(menuLead, elapsed);
      }
      for (const [index, { aircraft, x, y, z }] of menuFormation.entries()) {
        menuOffset.set(x + Math.sin(t * .27 + index) * .45, y + Math.cos(t * .32 + index) * .32, z);
        aircraft.position.copy(menuLook).add(menuOffset.applyEuler(menuAttitude));
        aircraft.rotation.set(-.018, yaw + (index - 1) * .021, -.095 + .053 * Math.sin(t * .44 + index * .49), 'YXZ');
        if (aircraft.userData.wake) aircraft.userData.wake.uniforms.clock.value = t * .86 + index;
      }
      for (const { sprite, x, z } of menuVapor) {
        sprite.position.x = x + Math.sin(t * .07 + x) * 3.8;
        sprite.position.z = z + Math.cos(t * .05 + z) * 1.3;
      }
      const portrait = lastW / lastH < .96;
      const cameraDistance = portrait ? Math.min(3.25, Math.max(1.3, 1.55 * lastH / lastW)) : 1.03;
      menuOffset.set(-4.2 + .29 * Math.sin(t * .36), 1.91 + .20 * Math.sin(t * .29), 7.05 + .38 * Math.sin(t * .24))
        .multiplyScalar(cameraDistance).applyEuler(menuAttitude);
      menuCamera.position.copy(menuLook).add(menuOffset);
      menuCamera.up.copy(up);
      menuCamera.lookAt(menuLook);
      menuCamera.setViewOffset(lastW, lastH, 0, 0, lastW, lastH);
      menuCamera.updateMatrixWorld();
      let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
      for (const point of menuLead?.userData.menuOutline || []) {
        projectedMenuPoint.copy(point).applyQuaternion(menuLead.quaternion).add(menuLook).project(menuCamera);
        minX = Math.min(minX, projectedMenuPoint.x);
        maxX = Math.max(maxX, projectedMenuPoint.x);
        minY = Math.min(minY, projectedMenuPoint.y);
        maxY = Math.max(maxY, projectedMenuPoint.y);
      }
      const horizontalCenter = Number.isFinite(minX) ? (minX + maxX) * 0.25 : 0;
      const verticalCenter = Number.isFinite(minY) ? (minY + maxY) * 0.25 : 0;
      // 竖屏把飞机往下移，避免机鼻与左侧菜单选项重叠。
      menuCamera.setViewOffset(lastW, lastH, (horizontalCenter - (portrait ? .084 : .168)) * lastW,
        (-verticalCenter - (portrait ? .185 : .163)) * lastH, lastW, lastH);
      updateExteriorNear(menuCamera, false);
      updateGroundView(menuCamera, weather === 'clear' ? menuClear : weatherProfiles[weather], false, elapsed);
      // 首页环飞同样让天空随镜头移动，避免球面远端越过裁剪面露出黑色背景。
      sky.position.copy(menuCamera.position);
      ocean.position.x = menuCamera.position.x;
      ocean.position.z = menuCamera.position.z;
      if (postEnabled) effects.render(world, menuCamera, elapsed, null, true);
      else {
        renderer.info.autoReset = true;
        renderer.render(world, menuCamera);
      }
    }

    function flightFraming() {
      const center = new T.Vector3();
      for (const exhibit of flight.aircraft) center.add(exhibit.position);
      center.divideScalar(flight.aircraft.length);
      const radius = flight.aircraft.reduce((size, exhibit) => Math.max(size,
        center.distanceTo(exhibit.position) + exhibit.userData.radius * exhibit.scale.x), 0);
      return { center, radius };
    }

    function freeReset() {
      freeFocus = null;
      if (!freeOrbit || flight) return;
      freeOrbit.minDistance = 4.5;
      freeOrbit.maxDistance = 195 * routeViewScale;
      if (drawing || routeVisible) {
        freeOrbit.target.copy(routeCenter);
        freeCamera.position.set(43, 26.5, 92).multiplyScalar(overviewMargin * routeViewScale).add(freeOrbit.target);
      } else {
        freeCamera.position.copy(inspection.position);
        freeOrbit.target.copy(inspectionOrbit.target);
      }
      freeOrbit.update();
    }

    function trackFreeCamera({ center, radius }) {
      if (freeFocus) {
        // 跟着飞机平移观察中心，保留用户绕看的方向、平移和缩放。
        freeTravel.subVectors(center, freeFocus);
        freeOrbit.target.add(freeTravel);
        freeCamera.position.add(freeTravel);
      } else {
        freeOrbit.minDistance = radius * 2.8;
        freeOrbit.maxDistance = Math.max(24, radius * 38);
        freeOrbit.target.copy(center);
        freeCamera.position.set(.77, .45, 1).setLength(radius * 7.8 * overviewMargin).add(center);
      }
      freeFocus = center;
    }

    function cameraReset() {
      inspection.position.set(2.9 * showMargin, inspectionOrbit.target.y + 4.28 * showMargin, 10.8 * showMargin);
      inspection.lookAt(inspectionOrbit.target);
      if (mode === 'free') freeReset();
      viewChanged = true;
    }

    function setPerspectiveFrame(camera, cockpit = false) {
      const x = cockpit ? 0 : (viewFrame.right - viewFrame.left) * 0.5;
      const y = cockpit ? (flight?.cockpit ? 0 : lastH * 0.07) : (viewFrame.bottom - viewFrame.top) * 0.5;
      camera.setViewOffset(lastW, lastH, x, y, lastW, lastH);
    }

    const sideViewOffset = new T.Vector3(-.08, .115, 1).normalize();
    const overheadViewOffset = new T.Vector3(-.14, .95, .36).normalize();
    function framePlan() {
      const center = !drawing && navigationFlightRoute?.pattern && navigationFlightRoute.toWorld
        ? navigationFlightRoute.toWorld(new T.Vector3(0, 21.5, 0)) : new T.Vector3(0, 21.5, 0);
      plan.position.copy(center);
      plan.position.z += 125;
      plan.lookAt(center);
    }

    function updateFraming() {
      const { left, right, top, bottom } = insets;
      // 浮层可偏移构图，最小保留一半的画幅，避免手机大抽屉把镜头推离场景。
      const horizontal = Math.min(1, lastW * 0.50 / Math.max(1, left + right));
      const vertical = Math.min(1, lastH * 0.50 / Math.max(1, top + bottom));
      viewFrame = { left: left * horizontal, right: right * horizontal, top: top * vertical, bottom: bottom * vertical };
      const usableWidth = lastW - viewFrame.left - viewFrame.right;
      const usableHeight = lastH - viewFrame.top - viewFrame.bottom;
      clearAspect = usableWidth / lastH;
      const nextMargin = Math.max(1.04, 1.25 / clearAspect, lastH * 0.93 / usableHeight);
      inspection.position.sub(inspectionOrbit.target).multiplyScalar(nextMargin / showMargin).add(inspectionOrbit.target);
      showMargin = nextMargin;
      overviewMargin = Math.max(1, 0.88 / clearAspect);
      setPerspectiveFrame(inspection);
      setPerspectiveFrame(freeCamera);
      setPerspectiveFrame(runCamera, mode === 'cockpit');

      // 平面绘图独立校准横纵轴，竖屏也能触及全部高度；透视飞行仍使用统一场景比例。
      const verticalWorld = Math.max(26, Math.min(35, 53 * usableHeight / usableWidth));
      const horizontalWorld = Math.max(53, 26 * usableWidth / usableHeight);
      let stepX = 2 * horizontalWorld / usableWidth;
      let stepY = 2 * verticalWorld / usableHeight;
      // 预设图案使用等比例投影，手绘时继续用原有的画布坐标。
      if (!drawing && navigationFlightRoute?.pattern) {
        stepX = stepY = Math.max(stepX, stepY) * (navigationFlightRoute.playScale || 1);
      }
      plan.left = -stepX * (usableWidth * .5 + viewFrame.left);
      plan.right = stepX * (usableWidth * .5 + viewFrame.right);
      plan.top = stepY * (usableHeight * .5 + viewFrame.top);
      plan.bottom = -stepY * (usableHeight * .5 + viewFrame.bottom);
      framePlan();
      plan.updateProjectionMatrix();
      viewChanged = true;
    }

    function resize(measure = true) {
      const readSize = measure || sizeDirty || !sizeObserver;
      const width = readSize ? Math.max(1, Math.round(container.clientWidth)) : lastW;
      const height = readSize ? Math.max(1, Math.round(container.clientHeight)) : lastH;
      const dpr = window.devicePixelRatio || 1;
      const mobile = window.AirshowDevice?.isMobile();
      // 同一画质下各飞行机位共用绘图缓冲。切镜时不重建画布或后期纹理。
      const constrained = mobile || quality.tier === 'low' || quality.tier === 'ultralow';
      const highDetailFlight = flight && !menuEnabled && !mobile && quality.renderTier === 'high' && quality.capability.tier === 'high';
      const rasterHeight = air.consoleLook.value ? (highDetailFlight ? 576 : 448) : Infinity;
      sizeDirty = false;
      if (width === lastW && height === lastH && dpr === lastDpr && mobile === lastMobile && rasterHeight === lastRasterHeight) return;
      lastRasterHeight = rasterHeight;
      lastDpr = dpr;
      lastMobile = mobile;
      const settings = window.AirshowQuality?.settings;
      const pixelBudget = mobile ? settings?.mobileBudget || 1440000 : settings?.budget || 3600000;
      const ratio = mobile ? settings?.mobileRatio || 1.35 : settings?.pixelRatio || 1.5;
      if (postEnabled) effects.setSampling(quality.renderTier, mobile);
      const baseDensity = Math.min(dpr, ratio, Math.sqrt(pixelBudget / (width * height)), rasterHeight / height);
      // 原生 HUD 不随三维缓冲缩放。自动降档时保持各机位的分辨率下限一致。
      const floorHeight = constrained ? 320 : 448;
      const density = pace.stage >= 2 ? Math.min(baseDensity, Math.max(floorHeight / height, baseDensity * .85)) : baseDensity;
      const sizeChanged = width !== lastW || height !== lastH;
      if (!sizeChanged && density === lastDensity) return;
      lastW = width;
      lastH = height;
      lastDensity = density;
      menuNeedsDraw = true;
      if (density !== renderer.getPixelRatio()) renderer.setPixelRatio(density);
      if (sizeChanged) renderer.setSize(width, height);
      updateFraming();
    }

    function setSafeArea(area = {}) {
      const read = direction => Number.isFinite(area[direction]) ? Math.max(0, area[direction]) : 0;
      const next = { left: read('left'), right: read('right'), top: read('top'), bottom: read('bottom') };
      if (Object.keys(next).every(key => next[key] === insets[key])) return;
      insets = next;
      updateFraming();
    }

    // 每个队位只保留一种合批模型，拖动回放时复用。
    const wingSlots = [];
    const freeDrills = window.AirshowFreeDrills.create({
      world, smokeTrail, previewTexture, renderer,
      playerModel: () => flight?.aircraft[0],
      wingman(id, slot) {
        if (id) {
          const previous = wingSlots[slot];
          if (previous?.id === id && previous.livery === liveryId(id)) return previous;
          const source = model(id, () => {});
          animateGear(source, 0, 0, true);
          const merged = wingmanShape(source);
          dispose(source);
          if (merged) {
            previous?.geometry.dispose();
            previous?.material.dispose();
            wingSlots[slot] = { id, livery: liveryId(id), ...merged };
            return merged;
          }
        }
        // 直接进入飞行时也能复用首页已合批的僚机。
        if (!menuFormation.length) menuFrame(0);
        return menuFormation[0]?.aircraft.children[0];
      }
    });

    function setFlightMap(map) {
      if ((terrain?.map || 'airport') === map) return;
      // 同一张地图的回放复用地形。退出时归还原场景的海岸、天空和天气。
      terrain?.dispose();
      terrain = null;
      const water = ocean.material.uniforms;
      if (map === 'glacier' || map === 'canyon') {
        ultraMap?.dispose();
        ultraMap = null;
        terrain = window.AirshowFreeMaps.create(map, world, rockMap, air, horizonShader);
      }
      // 隐藏节点仍会逐帧递归更新世界矩阵，换地图时直接移出场景。
      if (terrain) airportGround.removeFromParent();
      else world.add(airportGround);
      water.shoreMask.value = terrain?.shore || field?.userData.shallows?.map || null;
      water.shoreBounds.value = terrain?.shoreBounds || field?.userData.shallows?.bounds || new T.Vector4();
      water.blue.value.set(map === 'glacier' ? 0x0d607d : terrain ? 0x28776e : 0x28586f);
      water.shallow.value.set(map === 'glacier' ? 0x6ac6d5 : terrain ? 0x779985 : 0x678c9a);
      sky.material.uniforms.zenith.value.set(map === 'glacier' ? 0x214e88 : terrain ? 0x417daa : 0x296194);
      updateAtmosphere();
    }

    function dropFlight(map = 'airport') {
      setFlightMap(map);
      if (!flight) return;
      freeDrills.clear();
      for (const slot of wingSlots) {
        slot.geometry.dispose();
        slot.material.dispose();
      }
      wingSlots.length = 0;
      if (space) {
        space.visible = false;
        space.material.uniforms.fade.value = 0;
        sky.visible = true;
        airportGround.visible = ocean.visible = true;
      }
      resetPaceWindow();
      setPaceStage(0);
      pace.scale = 1;
      flight.smoke?.delete();
      flight.damage?.delete();
      if (flight.puffs) {
        flight.puffs[0].material.map.dispose();
        flight.puffs[0].material.dispose();
        for (const puff of flight.puffs) puff.removeFromParent();
      }
      if (flight.wake) {
        flight.wake.material.map.dispose();
        dispose(flight.wake);
      }
      if (flight.breakup) dispose(flight.breakup.panel);
      flight.aircraft.forEach(dispose);
      flight = null;
      if (active && !active.parent) world.add(active);
      viewBlend = null;
      if (pilot) {
        pilot.root.visible = false;
        pilot.projectDisplays();
        pilot.root.removeFromParent();
      }
      routeGuidance?.dispose();
      routeGuidance = null;
      framePlan();
      tracker.visible = false;
      nextGate.visible = false;
      gatePointer.visible = false;
      gatePassAt = -Infinity;
      gateHud = null;
      boresight = null;
    }

    function exhibitOf(id) {
      let exhibit = inspections.get(id);
      if (exhibit) {
        inspections.delete(id);
      } else {
        exhibit = model(id, retroSurfaces.register);
        if (!exhibit) return null;
        exhibit.visible = false;
      }
      inspections.set(id, exhibit);
      // 允许来回对比两架机型，释放更早的展机，避免整个机库常驻显存。
      if (inspections.size > 2) {
        for (const [key, previous] of inspections) {
          if (previous === active || previous === exhibit) continue;
          inspections.delete(key);
          dispose(previous);
          break;
        }
      }
      return exhibit;
    }

    function poseExhibit(exhibit, dt, instant = false) {
      const gear = exhibit.userData.gear;
      const extended = inspectionGear && gear ? 1 : 0;
      animateGear(exhibit, extended, dt, instant);
      // 固定轮机型同样按轮胎底部停放，机库不会把没有收放机构的直升机悬起来。
      const fixedGear = exhibit.userData.fixedGear;
      const groundLevel = gear?.groundLevel ?? fixedGear?.level;
      const grounded = Number.isFinite(groundLevel);
      const deployment = gear?.level ?? (grounded ? 1 : 0);
      const influence = T.MathUtils.smoothstep(deployment, 0, 1);
      const y = T.MathUtils.lerp(3.27, grounded ? -groundLevel - (gear ? .006 : 0) : 3.27, influence);
      exhibit.position.set(0, y, 0);
      exhibit.rotation.x = fixedGear?.pitch ?? -0.09 * (1 - influence);
      exhibit.rotation.z = 0.28 * (1 - influence);
      const orbitShift = y - (inspectionOrbit.target.y + 0.05);
      if (Math.abs(orbitShift) > 0.0001) {
        inspectionOrbit.target.y += orbitShift;
        inspection.position.y += orbitShift;
        inspection.lookAt(inspectionOrbit.target);
        if (mode === 'free' && freeOrbit) {
          freeCamera.position.y += orbitShift;
          freeOrbit.target.y += orbitShift;
        }
      }
      shadow.scale.set(1.0 - influence * 0.18, 1.0 - influence * 0.16, 1);
      shadow.position.set(-1.0 * (1 - influence), 0.037, -0.7 * (1 - influence));
      shadow.material.opacity = 0.77 + influence * 0.23;
      const raw = exhibit.children[0];
      raw.updateWorldMatrix(true, false);
      for (const [index, item] of contactShadows.entries()) {
        const point = (gear?.contacts ?? fixedGear?.contacts)?.[index];
        if (!point || deployment < 0.91) continue;
        const position = raw.localToWorld(point.clone());
        item.position.set(position.x, 0.039, position.z);
        item.scale.setScalar(1);
        item.material.opacity = influence;
        item.visible = true;
      }
    }

    function setLivery(id, scheme) {
      if (flight || !liveries(id).some(item => item.id === scheme) || liveryId(id) === scheme) return;
      paintChoices.set(id, scheme);
      try { localStorage.setItem('airshow-paint-' + id, scheme); } catch { /* 浏览器关闭存储时继续使用内存选择。 */ }
      thumbnailCache.delete(id);
      thumbnailCache.delete(id + ':large');
      if (menuLeadId === id) menuLeadId = null;
      const old = inspections.get(id);
      if (old) {
        inspections.delete(id);
        dispose(old);
        if (old === active) {
          active = exhibitOf(id);
          active.quaternion.copy(old.quaternion);
          world.add(active);
          poseExhibit(active, 0, true);
        }
      }
    }

    function select(id) {
      const changing = id !== activeId;
      dropFlight();
      if (active) {
        active.visible = false;
        if (changing) active.removeFromParent();
      }
      active = exhibitOf(id);
      activeId = id;
      if (active) {
        if (changing) world.add(active);
        if (changing) active.rotation.set(0, 2.14, 0, 'YXZ');
        poseExhibit(active, 0, changing);
      }
      if (changing) cameraReset();
      return Boolean(active);
    }

    function thumbnail(id, { large = false } = {}) {
      const cacheKey = large ? id + ':large' : id;
      if (thumbnailCache.has(cacheKey)) return thumbnailCache.get(cacheKey);
      if (thumbnailUnavailable) return '';
      if (!thumbnailRenderer) {
        try {
          thumbnailRenderer = new T.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
          thumbnailRenderer.toneMapping = T.ACESFilmicToneMapping;
        } catch {
          // 部分设备只允许一个 WebGL 上下文，保留主场景和机型资料。
          thumbnailUnavailable = true;
          return '';
        }
      }
      if (thumbnailRenderer.getContext().isContextLost()) return '';
      const exhibit = model(id, retroSurfaces.register);
      if (!exhibit) return '';
      try {
        const url = renderThumbnail(exhibit, large);
        thumbnailCache.set(cacheKey, url);
        return url;
      } finally {
        dispose(exhibit);
      }
    }

    function renderThumbnail(exhibit, large) {
      const width = large ? 684 : 228;
      const height = large ? 360 : 120;
      if (thumbnailRenderer.domElement.width !== width || thumbnailRenderer.domElement.height !== height) {
        thumbnailRenderer.setSize(width, height, false);
      }
      const stage = new T.Scene();
      stage.environment = environment;
      lightRig(stage, true);
      const portrait = new T.PerspectiveCamera(41, width / height, 0.02, 100);
      portrait.position.set(1.65, 6.4, 11.1);
      exhibit.rotation.set(0.0, 2.35, -0.08);
      animateGear(exhibit, 0, 0, true);
      stage.add(exhibit);
      if (large) {
        // 依据可见机体的顶点投影取景，让翼尖和旋翼完整入画，同时减少留白。
        const bounds = new T.Box3().setFromObject(exhibit);
        const center = bounds.getCenter(new T.Vector3());
        const distance = bounds.getSize(new T.Vector3()).length() * 1.6;
        portrait.position.setLength(distance).add(center);
        portrait.lookAt(center);
        portrait.updateMatrixWorld(true);
        const point = new T.Vector3();
        const projection = new T.Matrix4().multiplyMatrices(portrait.projectionMatrix, portrait.matrixWorldInverse);
        const transform = new T.Matrix4();
        let extent = 0;
        exhibit.traverseVisible(part => {
          if (!part.isMesh) return;
          const vertices = part.geometry.attributes.position;
          transform.multiplyMatrices(projection, part.matrixWorld);
          for (let i = 0; i < vertices.count; i++) {
            point.fromBufferAttribute(vertices, i).applyMatrix4(transform);
            extent = Math.max(extent, Math.abs(point.x), Math.abs(point.y));
          }
        });
        portrait.zoom = 0.91 / extent;
        portrait.updateProjectionMatrix();
      } else {
        portrait.lookAt(0, -0.05, 0);
      }
      thumbnailRenderer.render(stage, portrait);
      return thumbnailRenderer.domElement.toDataURL('image/png');
    }

    function flightModelScale(exhibit) {
      return (physicalEnabled && exhibit.userData.flightScale) || exhibit.userData.gameFlightScale;
    }

    function attachExhaust(exhibit) {
      const raw = exhibit.children[0];
      if (!raw.userData.exhausts?.length) return;
      flareTexture ||= canvasTexture(80, 80, (context, w, h) => {
        const radial = context.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
        radial.addColorStop(0, 'rgba(255, 240, 208, 0.92)');
        radial.addColorStop(0.38, 'rgba(255, 169, 116, 0.48)');
        radial.addColorStop(1, 'rgba(255, 137, 87, 0)');
        context.fillStyle = radial;
        context.fillRect(0, 0, w, h);
      });
      exhibit.userData.flares = raw.userData.exhausts.map(socket => engineFlare(flareTexture, socket, raw));
    }

    function begin(id, count, smoke, { manual = false, replay = false, replayFrames = [], freeFlight = false, map = 'airport' } = {}) {
      // 缩略图已经缓存成图片，移动端飞行时释放第二套 WebGL 上下文及其显存。
      if (thumbnailRenderer && window.AirshowQuality?.capability.mobile) {
        thumbnailRenderer.dispose();
        thumbnailRenderer.forceContextLoss();
        thumbnailRenderer = null;
      }
      dropFlight(map);
      const role = window.AirshowCatalog?.aircraft.find(item => item.id === id)?.role;
      const manned = Boolean(role && role !== 'drone');
      pilot = manned ? pilotLayouts.get(role) : null;
      if (manned && !pilot) {
        pilot = window.createPilotCockpit(T, role);
        pilotLayouts.set(role, pilot);
      }
      if (pilot) world.add(pilot.root);
      window.AirshowFlightVisuals.updateCameraSpeed(speedFeedback, null, 0, 0, true);
      replayShot = null;
      replayCut = false;
      headOffset.set(0, 0, 0);
      const aircraft = [];
      const color = teamPaint[id] || [0xea5446, 0xf1f4e6, 0x48a5e4];
      for (let i = 0; i < (count === 3 ? 3 : 1); i++) {
        const exhibit = model(id, retroSurfaces.register);
        if (!exhibit) continue;
        if (pace.tier === 'low' || pace.tier === 'ultralow') batchAirframe(exhibit.children[0]);
        attachExhaust(exhibit);
        exhibit.userData.wingVapor = window.AirshowFlightVisuals.createWingVapor(exhibit.children[0], freeFlight && i === 0);
        showSpinnerDisks(exhibit);
        exhibit.scale.setScalar(flightModelScale(exhibit));
        exhibit.visible = false;
        world.add(exhibit);
        aircraft.push(exhibit);
      }
      flight = {
        id, aircraft, map, color, smokeType: smoke, manual, replay, cockpit: manned ? pilot : null,
        replayView: replay ? window.AirshowFlightVisuals.createReplaySideView(replayFrames, routeBounds) : null,
        director: replay ? window.AirshowCinematicReplay?.create(replayFrames) : null,
        displaySpeed: window.AirshowCatalog?.aircraft.find(item => item.id === id)?.stats.speed || 1200,
        smoke: smoke !== 'off' ? smokeTrail(world) : null,
        damage: null, lastDamage: -1,
        breakup: null,
        previous: aircraft.map(() => null),
        time: 0, exhaustBoost: 0,
      };
      setPerspectiveFrame(runCamera, mode === 'cockpit');
      resetRouteGuidance();
      framePlan();
      // 飞行中不更新机库展机，退出时复用原模型。
      if (active) {
        active.visible = false;
        active.removeFromParent();
      }
      viewChanged = true;
      if (mode === 'free') freeReset();
    }

    function resetRouteGuidance() {
      routeGuidance?.dispose();
      routeGuidance = flight ? window.AirshowFlightVisuals.createRouteGuidance(navigationFlightRoute) : null;
      if (routeGuidance) {
        routeGuidance.root.visible = false;
        world.add(routeGuidance.root);
      }
    }

    function formationOffset(exhibit, index, groundRoll) {
      if (index === 0) return new T.Vector3();
      const sideways = Math.max(2.35, exhibit.userData.width * 0.44 * 0.78);
      return new T.Vector3(index === 1 ? -sideways : sideways, groundRoll ? 0 : -0.24, 2.2)
        .multiplyScalar(exhibit.scale.x / 0.44);
    }

    function smokeTint(index, time) {
      const type = flight.smokeType;
      if (type === 'rainbow') return new T.Color().setHSL((time * 0.19 + index / 3) % 1, 0.88, 0.62);
      return window.AirshowFlightVisuals.smokeColor(type, type === 'team' ? flight.color[index] : smokePaint[type] || smokePaint.team);
    }

    const smokeSample = new T.Vector3();
    // 实时飞行和回放按同样的间距写入烟迹。
    function writeSmokeSample(index, tail, time) {
      const prior = flight.previous[index];
      if (prior) {
        const distance = prior.position.distanceTo(tail);
        const steps = Math.min(60, Math.floor(distance / .06));
        if (!steps) return;
        const tint = smokeTint(index, time);
        for (let step = 1; step <= steps; step++) {
          const ratio = step / steps;
          flight.smoke.write(smokeSample.copy(prior.position).lerp(tail, ratio), tint, T.MathUtils.lerp(prior.time, time, ratio));
        }
      }
      flight.previous[index] = { position: tail, time };
    }

    function tailOffset(exhibit) {
      const scale = exhibit.scale.x;
      return new T.Vector3(0, -0.25 * scale, Math.max(0.1, exhibit.userData.tailZ - 0.08) * scale);
    }

    function alignGroundWheels(exhibit, telemetry, shadeWheels) {
      const { gear } = exhibit.userData;
      const blend = telemetry.groundRoll ? 1 : 1 - T.MathUtils.smoothstep(telemetry.airborneTime ?? 1, 0, .42);
      if (!blend || gear?.level < .95 || !gear?.contacts?.length) return;
      const raw = exhibit.children[0];
      raw.updateWorldMatrix(true, false);
      let lowest = Infinity;
      for (const contact of gear.contacts) lowest = Math.min(lowest, raw.localToWorld(wheelContact.copy(contact)).y);
      const surface = telemetry.groundSurface ?? window.AirshowFlight.runway.surfaceY;
      const neutralHeight = -gear.groundLevel * exhibit.scale.x + .025;
      // 只校正模型显示高度，抬轮时让最低的主轮贴地，离地后平滑回到遥测位置。
      const correction = (surface - lowest + (telemetry.groundRoll ? 0 : telemetry.position.y - neutralHeight)) * blend;
      exhibit.position.y += correction;
      if (!shadeWheels) return;
      for (const [index, item] of contactShadows.entries()) {
        const position = raw.localToWorld(wheelContact.copy(gear.contacts[index]));
        const opacity = 1 - T.MathUtils.smoothstep(position.y - surface, .006, .068);
        item.position.set(position.x, surface + .003, position.z);
        item.scale.setScalar(exhibit.scale.x * 1.35);
        item.material.opacity = opacity;
        item.visible = opacity > .02;
      }
    }

    // 接地短雾只在首次触地时创建，两侧共用材质和纹理。
    function createPuffs() {
      const map = canvasTexture(64, 64, ctx => {
        const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
        g.addColorStop(0, '#fff');
        g.addColorStop(.48, 'rgba(235,246,255,.56)');
        g.addColorStop(1, 'rgba(235,246,255,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 64, 64);
      });
      const mat = new T.SpriteMaterial({ map, transparent: true, depthWrite: false });
      const pair = [new T.Sprite(mat), new T.Sprite(mat)];
      world.add(...pair);
      return pair;
    }

    // 滑水与低空掠水共用一张透明泡沫面片。
    function createWake() {
      const map = canvasTexture(128, 256, ctx => {
        for (let i = 0; i < 900; i++) {
          const v = (i * .618034) % 1, spread = (i * .414214) % 1;
          const side = i % 2 ? 1 : -1;
          const x = 64 + side * (4 + 54 * v) * (1 - spread ** 2);
          ctx.fillStyle = `rgba(230,252,255,${.42 * (1 - v) ** 2 * Math.min(1, v * 12)})`;
          ctx.beginPath();
          ctx.ellipse(x, v * 256, 1.6, 6, -.21 * side, 0, Math.PI * 2);
          ctx.fill();
        }
      });
      const wake = plane(world, 1, 1, 0, waterLevel + .006, 0,
        new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }));
      wake.userData.ownMaterial = true;
      return wake;
    }

    function applyFlight(dt, telemetry, paused, cameraCut) {
      const { position, direction, quaternion } = telemetry;
      const age = telemetry.groundRoll ? telemetry.time - (telemetry.touchdownTime ?? -10) : 10;
      const force = T.MathUtils.clamp((telemetry.sinkRate || 0) / 9, .25, 1);
      const pulse = age < .85 ? force * Math.sin(age * 11) * Math.exp(-age * 5.6) : 0;
      const light = quality.tier === 'low' || quality.tier === 'ultralow';
      const skim = !telemetry.groundRoll && !reducedMotion.matches && position.y < 1.25 && telemetry.freeFX?.skim > .06
        && waterSurface(position, telemetry.map || flight.map) !== null
        ? telemetry.freeFX.skim * (1 - T.MathUtils.smoothstep(position.y, .16, 1.25)) : 0;
      if ((telemetry.afloat || skim > .02) && telemetry.speed > 1 && direction) {
        const wake = flight.wake ||= createWake();
        const speed = Math.min(1, telemetry.speed / 180);
        wake.visible = true;
        wake.scale.set(.45 + speed + (skim ? .85 : Math.max(0, pulse) * 1.8), .65 + speed * 2.5, 1);
        wake.rotation.set(-Math.PI / 2, Math.atan2(-direction.x, -direction.z), 0, 'YXZ');
        wake.position.copy(position).addScaledVector(direction, .12 - wake.scale.y / 2);
        wake.position.y = waterLevel + .006;
        wake.material.opacity = skim ? skim * .53 : Math.min(1, speed * 3);
      } else if (flight.wake) flight.wake.visible = false;
      if (flight.puffs) for (const puff of flight.puffs) puff.visible = false;
      // 按遥测中的实际加力渲染，切镜和回放跳转不会把尾焰强度推到满值。
      flight.exhaustBoost = window.AirshowFlightVisuals.chaseTarget(telemetry);
      const angle = quaternion || new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, -1), direction);
      const forward = direction || new T.Vector3(0, 0, -1).applyQuaternion(angle);
      flight.aircraft.forEach((exhibit, index) => {
        const leader = index === 0;
        const scale = exhibit.scale.x;
        const spacing = formationOffset(exhibit, index, telemetry.groundRoll).applyQuaternion(angle);
        exhibit.visible = mode !== 'cockpit' || !leader;
        exhibit.position.copy(position).add(spacing);
        exhibit.quaternion.copy(angle);
        const failure = !flight.replay && leader && telemetry.state === 'incident' && telemetry.structure <= 0 && telemetry.reason === '结构耐受度耗尽';
        if (failure) {
          flight.breakup ||= failedPanel(world, exhibit, forward);
          const effect = flight.breakup;
          effect.elapsed = Math.min(1.08, reducedMotion.matches ? 1.08 : effect.elapsed + (paused ? 0 : dt));
          const t = effect.elapsed;
          const fall = scale * t * t;
          effect.panel.position.copy(effect.origin).addScaledVector(effect.impulse, t);
          effect.panel.position.y = Math.max(0.12, effect.panel.position.y - 1.45 * fall);
          effect.panel.quaternion.copy(effect.attitude).multiply(new T.Quaternion().setFromEuler(new T.Euler(4.4 * t, 2.0 * t, -3.6 * t)));
          exhibit.quaternion.multiply(new T.Quaternion().setFromEuler(new T.Euler(-0.79 * t, 0.46 * t, -3.22 * t, 'ZXY')));
          exhibit.position.addScaledVector(forward, scale * t * 1.9);
          exhibit.position.y = Math.max(0.24, exhibit.position.y - 0.88 * fall);
          effect.panel.visible = mode !== 'cockpit';
        }
        if (flight.replay && Number.isFinite(telemetry.gearExtension)) animateGear(exhibit, telemetry.gearExtension, 0, true);
        // 仅歼-16 的落地记录有放伞时刻。按需创建，普通飞行不增加绘制。
        if (telemetry.chuteAt != null && !exhibit.userData.dragChute && exhibit.children[0].userData.chuteAnchor) {
          exhibit.userData.dragChute = window.AirshowFlightVisuals.createDragChute(exhibit.children[0]);
        }
        exhibit.userData.dragChute?.(telemetry);
        if (!paused || flight.replay) {
          if (!paused) animateParts(exhibit, dt);
          const controls = window.AirshowFlightVisuals.controlInputs(telemetry.assistedControls || telemetry.controls);
          animateControls(exhibit, controls, dt, flight.replay && (paused || cameraCut));
          const gearTarget = Number.isFinite(telemetry.gearTarget) ? T.MathUtils.clamp(telemetry.gearTarget, 0, 1) : 0;
          if (!flight.replay && telemetry.state !== 'incident') animateGear(exhibit, gearTarget, dt);
          const gear = exhibit.userData.gear;
          if (!paused && gear?.level > 0.13) gear.spinWheels?.(dt * Math.min(25, (telemetry.speed || 0) / 55));
        }
        if (leader) {
          const gear = exhibit.userData.gear;
          gear?.setCompression(telemetry.afloat || reducedMotion.matches ? 0 : Math.max(0, pulse) * .19);
          if (telemetry.afloat && !reducedMotion.matches) {
            const bob = (1 - T.MathUtils.smoothstep(telemetry.speed, 0, 70)) * Math.sin(telemetry.time * 1.8);
            exhibit.position.y += scale * (.014 * bob - .12 * pulse);
            exhibit.rotateZ(bob * .012);
          }
        }
        const justRelaunched = telemetry.groundSurface != null && telemetry.airborneTime < .42;
        if (!failure && leader && (flight.id === 'j20a' || telemetry.flightStage === 'landing' || justRelaunched)) {
          alignGroundWheels(exhibit, telemetry, exhibit.visible);
        }
        if (leader && !light && !reducedMotion.matches && age >= 0 && age < .8 && direction && exhibit.visible && exhibit.userData.gear) {
          const puffs = flight.puffs ||= createPuffs();
          const water = telemetry.afloat;
          const size = scale * (.28 + age * 1.65) * (.8 + force);
          puffs[0].material.opacity = (.35 + force * .55) * (1 - age / .8) ** 2;
          for (let i = 0; i < 2; i++) {
            const puff = puffs[i];
            puff.visible = true;
            if (water) puff.position.set((i ? 1 : -1) * (.25 + age) * scale, 0, 0).applyQuaternion(exhibit.quaternion).add(position);
            else puff.position.copy(contactShadows[i * 2].position);
            puff.position.addScaledVector(direction, -age * telemetry.speed / (3.6 * telemetry.metersPerUnit) * .75);
            puff.position.y = telemetry.groundSurface + size * .2;
            puff.scale.set(size * 1.5, size * (water ? 1.1 : .66), 1);
          }
        }
        const throttle = Number.isFinite(telemetry.throttle) ? telemetry.throttle : (telemetry.speed || 0) / flight.displaySpeed;
        exhibit.userData.wingVapor?.update(telemetry, weather, dt, paused, reducedMotion.matches);
        paintExhaust(exhibit, telemetry.state === 'incident' ? 0.15 : throttle, telemetry.time, false, flight.exhaustBoost);
        const tail = tailOffset(exhibit).applyQuaternion(exhibit.quaternion).add(exhibit.position);
        const emitsExhaust = telemetry.state === 'flying' || failure && flight.breakup.elapsed < 1.08;
        if (!flight.replay && leader && !paused && telemetry.structure < 83 && flight.time - flight.lastDamage > 0.055 && emitsExhaust) {
          if (!flight.damage) flight.damage = smokeTrail(world, true);
          const distress = new T.Color(telemetry.structure < 36 ? 0x383038 : 0x5a6972);
          flight.damage.write(tail, distress, flight.time);
          flight.lastDamage = flight.time;
        }
        if (!flight.smoke || paused) return;
        const smokeActive = telemetry.smokeActive ?? (!routeHasStartGate && telemetry.state === 'flying');
        if (smokeActive) writeSmokeSample(index, tail, telemetry.time);
        else flight.previous[index] = null;
      });
      flight.time = telemetry.time;
      flight.smoke?.update(flight.time, renderer.getPixelRatio(), lastH);
      flight.damage?.update(flight.time, renderer.getPixelRatio(), lastH);
      // 俯视拉远后沿用本机标记，避免飞机与跑道纹理混在一起。
      tracker.visible = !flight.replay && (mode === 'plan' || mode === 'overview')
        || Boolean(physicalEnabled && flight.aircraft[0]?.userData.flightScale && ['plan', 'overview', 'free'].includes(mode));
      if (tracker.visible) {
        tracker.position.copy(position);
        tracker.scale.setScalar(0.049);
      }
      return forward;
    }

    function setCockpitLook(yaw, pitch, instant = false) {
      cockpitTarget.set(
        T.MathUtils.clamp(Number.isFinite(yaw) ? yaw : 0, -1.2, 1.2),
        T.MathUtils.clamp(Number.isFinite(pitch) ? pitch : 0, -.70, .70)
      );
      if (instant || reducedMotion.matches) cockpitAngles.copy(cockpitTarget);
    }

    function frameCinematicReplay(telemetry) {
      const { eye, at, fov, shot } = flight.director.frame(telemetry, flight.aircraft, lastW / lastH, reducedMotion.matches);
      replayCut = replayShot?.index !== shot.index;
      replayShot = shot;
      runCamera.position.copy(eye);
      runCamera.up.copy(shot.up || up);
      runCamera.fov = fov;
      if (runCamera.view?.enabled) runCamera.clearViewOffset();
      else runCamera.updateProjectionMatrix();
      runCamera.lookAt(at);
      viewChanged = false;
      previousPerspective = mode;
      return runCamera;
    }

    function chooseCamera(dt, telemetry, forward, paused, cameraCut) {
      boresight = null;
      const visuals = window.AirshowFlightVisuals;
      if (mode !== 'cinematic') replayShot = null;
      replayCut = false;
      const dynamicView = flight && (mode === 'follow' || mode === 'cockpit') && !reducedMotion.matches;
      const chase = dynamicView && mode === 'follow' && !telemetry?.groundRoll && !flight.replay;
      const quickChase = chase && telemetry?.arcade;
      const motionDelta = paused ? 0 : dt;
      visuals.updateCameraSpeed(speedFeedback, dynamicView ? telemetry : null, flight?.displaySpeed, cameraCut && viewBlend ? 0 : motionDelta,
        cameraCut && !viewBlend || !dynamicView, chase);
      const { boost, rush, impulse, rebound, buffet, acceleration } = speedFeedback;
      const kick = impulse - rebound;
      if (!chase || cameraCut) chaseSway = 0;
      cameraSetback = 0;
      cameraBankLag = 0;
      if (mode === 'cinematic' && telemetry?.position && flight?.director) return frameCinematicReplay(telemetry);
      const groundRush = telemetry?.groundRoll ? rush : 0;
      const clock = telemetry?.time || 0;
      const cockpit = flight?.cockpit;
      const lead = flight?.aircraft[0];
      const sizeFactor = lead ? lead.scale.x / .44 : 1;
      // 舱室以眼位为原点。缩短舱内景深，保留相同取景比例并让脚舱高于道面。
      const cockpitScale = Math.max(.06, sizeFactor) * .40;
      // 单机追尾收窄视场，稍微抬高观察点，增加机身纵深。不改变世界尺寸和着陆接地点。
      const soloFrame = mode === 'follow' && flight?.aircraft.length === 1 && !flight.replay;
      const baseFov = mode === 'follow' ? (soloFrame ? 54 : 59) : 43;
      const cockpitFov = mode === 'cockpit' && cockpit ? cockpit.fieldOfView(lastW / Math.max(1, lastH)) : baseFov;
      // 即使空速触顶，持续加力仍保持打开的视野；短冲击独立于持续段。
      // 加力先打开广角，随后机位拉远、压低，松开后由阻尼收回。
      let targetFov = chase ? Math.min(92, cockpitFov + rush * 7.2 + boost * 13.2 + kick * 33)
        : mode === 'follow'
        ? Math.min(87, cockpitFov + rush * 7.2 + boost * 10.4 + kick * 17.5)
        : cockpitFov + rush * 2.25 + boost * 4.25 + kick * 3.25;
      // 命中先收紧视角再回弹，按飞行时钟衰减。只动镜头，不中断操纵或移动机体。
      if (chase && telemetry.freeFX) targetFov = Math.min(92, targetFov + (telemetry.freeFX.skim || 0) * 3.6 + telemetry.freeFX.cloud * 2.2);
      const hit = dynamicView && telemetry?.freeFX?.impact;
      let jolt = 0;
      if (hit) {
        const age = clock - hit.time;
        const force = hit.shattered ? (hit.heavy ? 1.2 : 1) : hit.heavy ? .65 : .23;
        jolt = force * Math.cos(age * 56) * Math.exp(-age * 17);
        targetFov -= (mode === 'follow' ? 8.2 : 2.5) * force * Math.cos(age * 21) * Math.exp(-age * 11);
      }
      // 座舱比例远小于展台，转头时用随舱缩放的近平面保留近处窗框与控制台。
      // 近平面按眼点到舱体的最近几何抬高，避免高空远景因深度精度不足而穿透闪烁。
      const cockpitNear = cockpit
        ? T.MathUtils.clamp((Number.isFinite(cockpit.eyeClearance) ? cockpit.eyeClearance : .16) * cockpitScale * .75, .012, .12)
        : .012;
      // 鸟瞰没有贴近镜头的物体，提高近平面以分辨远处相邻道面。
      const nearPlane = mode === 'cockpit' && cockpit ? cockpitNear : .045;
      if (runCamera.near !== nearPlane) {
        runCamera.near = nearPlane;
        runCamera.updateProjectionMatrix();
      }
      if (Math.abs(runCamera.fov - targetFov) > .01) {
        runCamera.fov = cameraCut || reducedMotion.matches
          ? targetFov : T.MathUtils.damp(runCamera.fov, targetFov, hit ? 25 : targetFov > runCamera.fov ? 14 : 6.2, motionDelta);
        runCamera.updateProjectionMatrix();
      }
      if (mode === 'plan' && !flight && (drawing || routeVisible)) {
        viewChanged = false;
        previousPerspective = mode;
        return plan;
      }
      if (mode === 'free' && freeOrbit) {
        if (lead && telemetry?.position) trackFreeCamera(flightFraming());
        freeOrbit.update();
        viewChanged = false;
        previousPerspective = mode;
        return freeCamera;
      }
      if (!flight && mode !== 'overview') return inspection;
      if (mode === 'free') return inspection;
      const p = telemetry?.position;
      const routeView = mode === 'plan' || mode === 'overview';
      let eye;
      let at;
      let keepOut = 0;
      const seatAttitude = p && (mode === 'cockpit' || viewBlend) ?
        telemetry.quaternion || cockpitAttitude.setFromUnitVectors(cockpitForward, forward) : null;
      if (seatAttitude) {
        // 拉出座舱时，仍在淡出的舱内件要继续跟着机身。
        pilotEye.set(0, .64, -1.23).multiplyScalar(sizeFactor).applyQuaternion(seatAttitude).add(p);
        if (cockpit) {
          cockpit.root.position.copy(pilotEye);
          cockpit.root.quaternion.copy(seatAttitude);
          cockpit.root.scale.setScalar(cockpitScale);
        }
      }
      if (p && mode === 'cockpit') {
        const attitude = seatAttitude;
        if (reducedMotion.matches || cockpitAngles.distanceToSquared(cockpitTarget) < 1e-8) cockpitAngles.copy(cockpitTarget);
        else cockpitAngles.lerp(cockpitTarget, 1 - Math.exp(-dt * 17));
        const controls = telemetry.controls || {};
        const boostPressure = boost * (.80 + .20 * acceleration);
        headTarget.set(
          T.MathUtils.clamp(-(controls.yaw || 0) * .018, -.018, .018),
          -T.MathUtils.clamp(((telemetry.g ?? 1) - 1) * .006, -.012, .025) - speedFeedback.pull * .011,
          T.MathUtils.clamp(-(controls.pitch || 0) * .009 + (telemetry.longitudinalG || 0) * .01, -.014, .026)
            + boostPressure * .061 + kick * .041
        );
        if (reducedMotion.matches) headOffset.set(0, 0, 0);
        else if (cameraCut) headOffset.copy(headTarget);
        else headOffset.lerp(headTarget, 1 - Math.exp(-motionDelta * 8));
        runCamera.position.copy(pilotEye).add(headOffset.clone().multiplyScalar(cockpitScale).applyQuaternion(attitude));
        if (groundRush > 0) {
          const bump = groundRush * groundRush * .012 * cockpitScale;
          runCamera.position.y += bump * (Math.sin(clock * 43) + .35 * Math.sin(clock * 79));
        }
        // 仪表台和风挡使用机身姿态，鼠标转头只作用于相机。
        const groundNod = Math.sin(clock * 23) * groundRush * groundRush * .0015;
        const pitchBuffet = Math.sin(clock * 44) * buffet * .0033;
        const yawBuffet = Math.sin(clock * 53) * buffet * .0022;
        const thrustTremor = (Math.sin(clock * 37) + Math.sin(clock * 53) * .35) * boostPressure * .0015;
        cockpitLocal.set(cockpitAngles.y + groundNod + pitchBuffet + thrustTremor - kick * .0055,
          -cockpitAngles.x + yawBuffet, 0, 'YXZ');
        cockpitRotation.setFromEuler(cockpitLocal);
        runCamera.quaternion.copy(attitude).multiply(cockpitRotation);
        runCamera.up.copy(up).applyQuaternion(runCamera.quaternion);
        previousPerspective = 'cockpit';
        viewChanged = false;
        return runCamera;
      }
      if (p && mode === 'follow') {
        const cameraFactor = T.MathUtils.clamp(sizeFactor, .11, 1);
        const snap = cameraCut || reducedMotion.matches;
        const orientation = telemetry.quaternion || lead?.quaternion || cockpitAttitude.setFromUnitVectors(cockpitForward, forward);
        visuals.followAttitude(followerAttitude, orientation, motionDelta, snap, quickChase ? 11 : 4.2);
        at = flight.aircraft.reduce((center, exhibit) => center.add(exhibit.position), new T.Vector3()).divideScalar(flight.aircraft.length || 1);
        if (!flight.aircraft.length) at.copy(p);
        const formationCenter = at;
        const rear = visuals.rearFrame(at, followerAttitude, cameraFactor, chase ? boost * .66 : boost, rush, chase ? kick * 1.36 : kick, speedFeedback.pull);
        // 飞行中按平滑后的机体上轴跟随，倒飞时机位和画面一起翻转。回放沿用原有地平线。
        const chaseUp = flight.replay ? up : rear.up;
        cameraSetback = rear.setback * (soloFrame ? .8 : 1);
        leadUp.set(0, 1, 0).applyQuaternion(orientation);
        cameraBankLag = T.MathUtils.radToDeg(Math.atan2(leadUp.dot(rear.right), leadUp.dot(rear.up)));
        // 追尾镜头稍高、稍远，机身先压坡，机位稍后向外侧滑动。
        const slip = reducedMotion.matches ? 0 : T.MathUtils.clamp(forward.dot(rear.right) * 3.1 - cameraBankLag / 68, -1, 1);
        // 侧移沿机翼方向滞后，倒飞时也不交换左右。视线只带少量倾角。
        if (chase) {
          const sway = slip * (.45 + boost * .84) + (telemetry.controls?.yaw || 0) * boost * .44;
          chaseSway = T.MathUtils.damp(chaseSway, T.MathUtils.clamp(sway, -1.15, 1.15), 6.4, motionDelta);
        }
        // 点火短震之后保留轻微引擎颤动，超速抖振仍独立于加力。
        const shudder = buffet * (.78 + Math.sin(clock * 8) * .22);
        const engineKick = impulse ? Math.sin(speedFeedback.age * 48) * impulse * Math.exp(-speedFeedback.age * 5) : 0;
        const thrustTremor = (Math.sin(clock * 32) + Math.sin(clock * 51) * .42) * boost * .025;
        eye = rear.eye
          .addScaledVector(rear.forward, (-.86 + rear.setback - cameraSetback) * cameraFactor)
          .addScaledVector(chaseUp, ((soloFrame ? 1.23 : 1.05) - (chase ? .18 * boost + .22 * kick : 0)) * cameraFactor)
          .addScaledVector(rear.right, (Math.sin(clock * 53) * shudder * .078 - slip * .70 - chaseSway) * cameraFactor)
          .addScaledVector(rear.up, (Math.sin(clock * 44) * shudder * .069
            + engineKick * .096 + thrustTremor + jolt * .17) * cameraFactor);
        eye.y = Math.max(.065, eye.y);
        at = rear.at.addScaledVector(rear.forward, .58 * cameraFactor).addScaledVector(chaseUp, (.41 + (chase ? .37 * boost : 0)) * cameraFactor)
          .addScaledVector(rear.right, -slip * .22 * cameraFactor);
        followerUp.copy(rear.up).addScaledVector(rear.right, chaseSway * .068).normalize();
        if (flight.replay) followerUp.lerp(up, .69).normalize();
        // 被拖向暗核时围绕座机转动追尾镜头，保持机体构图。加力掠过、反向脱离时不强拉视角。
        if (chase && telemetry.blackHole && telemetry.gravity > .28) {
          const inward = new T.Vector3().subVectors(telemetry.blackHole.center, formationCenter).normalize();
          const sight = new T.Vector3().subVectors(at, eye).normalize();
          const approach = T.MathUtils.smoothstep(sight.dot(inward), -.96, -.37);
          const pull = T.MathUtils.smoothstep(telemetry.gravity, .28, .96) * approach * (1 - telemetry.boostLevel);
          if (pull > 0) {
            const turn = new T.Quaternion().setFromUnitVectors(sight, inward);
            turn.slerp(new T.Quaternion(), 1 - pull);
            eye.sub(formationCenter).applyQuaternion(turn).add(formationCenter);
            at.sub(formationCenter).applyQuaternion(turn).add(formationCenter);
            followerUp.applyQuaternion(turn);
          }
        }
        followerLead.copy(at);
        if (!flight.replay) {
          // 鼠标给镜头一点预瞄，机位间距和机体姿态仍由飞行状态决定。
          followerLead.addScaledVector(rear.right, Math.tan(followerLook.x) * cameraFactor * 4.0)
            .addScaledVector(followerUp, Math.tan(followerLook.y) * cameraFactor * 4.0);
        }
        if (snap) followerAim.copy(followerLead);
        else followerAim.lerp(followerLead, 1 - Math.exp(-motionDelta * (quickChase ? 14 : 8.1)));
        // 视线稍有惯性，快速通场时仍把迟滞限制在机身周围。
        const aimLag = followerAim.distanceTo(followerLead);
        const aimLimit = (quickChase ? .28 : .48) * cameraFactor;
        if (aimLag > aimLimit) followerAim.lerp(followerLead, 1 - aimLimit / aimLag);
        // 按编队实际外廓与可用视野算出最近位置，竖屏和打开抽屉时仍保持完整画面。
        const verticalRoom = (lastH - viewFrame.top - viewFrame.bottom) / lastH;
        const halfFrame = Math.atan(Math.tan(runCamera.fov * Math.PI / 360) * Math.min(clearAspect, verticalRoom));
        const flightRadius = flight.aircraft.reduce((radius, exhibit) => Math.max(radius,
          formationCenter.distanceTo(exhibit.position) + exhibit.userData.radius * exhibit.scale.x * .68), 0);
        keepOut = flightRadius * 1.045 / Math.sin(halfFrame);
        const offset = eye.clone().sub(at);
        eye.copy(at).add(offset.setLength(Math.max(offset.length(), keepOut)));
      } else if (p && mode === 'overview' && flight?.replay) {
        const verticalRoom = (lastH - viewFrame.top - viewFrame.bottom) / lastH;
        const side = window.AirshowFlightVisuals.replaySideFrame(flight.replayView, p, runCamera.fov, clearAspect, verticalRoom, {
          time: telemetry.time, radius: (lead?.userData.radius || 2) * (lead?.scale.x || .1), pixelHeight: lastH,
        });
        eye = side.eye;
        at = side.at;
      } else if (p && lead && routeView) {
        const { center, radius } = flightFraming();
        at = center;
        // 规划视角保留侧拍航线，上帝视角拉高拉远，看清机群与下方地形。
        const overhead = mode === 'overview';
        const offset = overhead ? overheadViewOffset : sideViewOffset;
        const distance = overhead ? Math.max(34, radius * 24) : Math.max(13.5, radius * 18);
        eye = offset.clone().multiplyScalar(distance * overviewMargin).add(center);
      } else {
        // 同时框住机场与航线，长航线允许向两侧扩展。
        const { runway } = window.AirshowFlight;
        const runwayEnd = runway.length * .5 + runway.stopway;
        const left = Math.min(-runwayEnd, overviewRouteBounds?.min.x ?? 0);
        const right = Math.max(runwayEnd, overviewRouteBounds?.max.x ?? 0);
        const high = overviewRouteBounds?.max.y ?? 0;
        const near = Math.max(10, overviewRouteBounds?.max.z ?? 0);
        const far = Math.min(-205, overviewRouteBounds?.min.z ?? 0);
        const fit = Math.max(1, (right - left) / 231, (high + 64) / 162, (near - far) / 240);
        at = new T.Vector3((left + right) * .5, Math.max(3.5, high * .19), (near + far) * .5 + 9.5);
        eye = new T.Vector3(15, 146, 190).multiplyScalar(overviewMargin * fit).add(at);
      }
      const liveRouteView = flight && !flight.replay && routeView;
      const follow = cameraCut || reducedMotion.matches || liveRouteView ? 1 : 1 - Math.exp(-motionDelta * (quickChase ? 9 : 4.3));
      runCamera.position.lerp(eye, follow);
      if (p && mode === 'follow') {
        // 跟随惯性仅限机身附近，低 FPS 或高速前进不能把镜头甩到数十米外。
        const lag = runCamera.position.clone().sub(eye);
        const maxLag = Math.max(.02, sizeFactor * (quickChase ? .20 : .30));
        if (lag.lengthSq() > maxLag * maxLag) runCamera.position.copy(eye).add(lag.setLength(maxLag));
      }
      if (keepOut && runCamera.position.distanceToSquared(at) < keepOut ** 2) {
        const offset = runCamera.position.clone().sub(at);
        runCamera.position.copy(offset.lengthSq() < 0.004 ? eye : offset.setLength(keepOut).add(at));
      }
      if (keepOut) runCamera.position.y = Math.max(.065, runCamera.position.y);
      const focus = keepOut ? followerAim : at;
      runCamera.up.copy(up);
      if (keepOut) runCamera.up.copy(followerUp);
      runCamera.lookAt(focus);
      viewChanged = false;
      previousPerspective = mode;
      return runCamera;
    }

    function blendFlightView(dt, camera, lead) {
      const blend = viewBlend;
      if (!blend) return camera;
      if (blend.elapsed >= blend.duration || camera !== runCamera || !lead || reducedMotion.matches) {
        viewBlend = null;
        return camera;
      }
      const eased = T.MathUtils.smootherstep(blend.elapsed, 0, blend.duration);
      blend.elapsed += dt;
      blend.seat = T.MathUtils.lerp(blend.startSeat, mode === 'cockpit' ? 1 : 0, eased);
      transitionCamera.copy(camera, false);
      // 用机体坐标记录出发位置。飞机转向或加速时，推拉镜头仍跟着机体移动。
      transitionCamera.position.copy(blend.offset).applyQuaternion(lead.quaternion).add(lead.position)
        .lerp(camera.position, eased);
      const lift = blend.seat * (1 - blend.seat) - (1 - eased) * blend.startSeat * (1 - blend.startSeat);
      transitionCamera.position.addScaledVector(leadUp.set(0, 1, 0).applyQuaternion(lead.quaternion), lift * lead.scale.x * 3.6);
      transitionCamera.position.y = Math.max(.065, transitionCamera.position.y);
      transitionCamera.quaternion.copy(lead.quaternion).multiply(blend.rotation).slerp(camera.quaternion, eased);
      transitionCamera.fov = T.MathUtils.lerp(blend.fov, camera.fov, eased);
      transitionCamera.near = T.MathUtils.lerp(blend.near, camera.near, eased);
      const frame = transitionCamera.view;
      if (frame?.enabled) {
        frame.offsetX = T.MathUtils.lerp(blend.frameX * frame.fullWidth, frame.offsetX, eased);
        frame.offsetY = T.MathUtils.lerp(blend.frameY * frame.fullHeight, frame.offsetY, eased);
      }
      transitionCamera.updateProjectionMatrix();
      transitionCamera.updateMatrixWorld();
      // 靠近眼点时收起外壳，座舱已经开始淡入，不会露出一帧空景。
      lead.visible = blend.seat < .93;
      return transitionCamera;
    }

    function warmFlightView() {
      const lead = flight.aircraft[0];
      const showSeat = mode !== 'cockpit';
      const leadVisible = lead.visible;
      const pilotVisible = pilot.root.visible;
      const pilotOpacity = pilot.viewOpacity.value;
      lead.visible = !showSeat;
      pilot.root.visible = showSeat;
      pilot.viewOpacity.value = 1;
      // 加载层下先绘制备用机位，让首次实际绘制的开销留在加载阶段。
      try {
        renderer.render(world, transitionCamera);
      } finally {
        lead.visible = leadVisible;
        pilot.root.visible = pilotVisible;
        pilot.viewOpacity.value = pilotOpacity;
      }
    }

    function updateUltraMap(camera, far) {
      if (quality.tier !== 'ultrahigh') return;
      if (ultraMap) {
        if (ultraMap.update(camera, groundFrustum, far)) menuNeedsDraw = true;
        return;
      }
      if (ultraLoad || ultraFailed) return;
      // 普通档没有脚本请求。切出期间即使下载完成，也不创建模型或解码贴图。
      const assets = document.documentElement.dataset.airshowCompat === 'true' ? 'assets/compat/' : 'assets/';
      ultraLoad = loadTextureScript(assets + 'airshow-map-ultra.js', 'createAirshowUltraMap').then(create => {
        if (quality.tier !== 'ultrahigh' || terrain) return;
        if (typeof create === 'function') ultraMap = create(T, { world, field: field?.userData.mapSources?.(),
          city: city?.userData, islands, islandGeometry, renderer, waterLevel, air, menuLayer, sky, ocean,
          loadTextureScript: loadUltraTexture, loadTextureImage, registerSurface: retroSurfaces.register, invalidate: () => { menuNeedsDraw = true; } });
        else ultraFailed = true;
        menuNeedsDraw = true;
      }).catch(error => {
        ultraFailed = true;
        console.warn('极高画质地景载入失败，使用基础地景。', error);
      }).finally(() => { ultraLoad = null; });
    }

    function updateExteriorNear(camera, overview) {
      if (camera.isPerspectiveCamera && !(camera === runCamera && mode === 'cockpit' && flight?.cockpit)) {
        // 远景抬高近平面来增加深度精度，最大值由任何可能贴近镜头的机体限制。
        let near = overview ? 12 : T.MathUtils.clamp(camera.position.y * .017, .09, 3.4);
        for (const model of flight?.aircraft || []) {
          if (model.visible) near = Math.min(near, Math.max(.08,
            (camera.position.distanceTo(model.position) - model.userData.radius * model.scale.x) * .33));
        }
        near = Math.max(.08, Math.round(near * 50) / 50);
        if (camera.near !== near) {
          camera.near = near;
          camera.updateProjectionMatrix();
        }
      }
    }

    function updateGroundView(camera, profile, overview, dt) {
      const fog = weather === 'fog';
      const height = Math.max(0, camera.position.y);
      const aerial = fog ? 0 : Math.min(112, Math.max(0, height - 48) * .39);
      const visibility = groundSettings.visibility * pace.scale;
      const framing = overview && !fog ? Math.min(1.7, 1.09 + height / 640) : 1;
      const fogOffset = overview && fog ? height * 1.38 : 0;
      // 清天保留跑道和前方航路。鸟瞰时给脚下地景留出完整的可见范围，海雾仍按天气生效。
      const far = Math.max(fog ? 82 : 265, profile.fogRange[1] * visibility * framing) + aerial + fogOffset;
      world.fog.near = profile.fogRange[0] + aerial * .64 + fogOffset;
      world.fog.far = far;
      air.waterRange.value.set(profile.waterRange[0] + aerial * .48 + fogOffset,
        Math.max(far, profile.waterRange[1] * visibility * framing + aerial + fogOffset));
      camera.updateMatrixWorld();
      groundFrustum.setFromProjectionMatrix(groundProjection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      if (terrain) return terrain.update(camera, groundFrustum, groundSettings, far);
      city?.userData.updateDetail?.(camera, groundFrustum, groundSettings, pace.scale, far, dt);
      islands.update(camera, groundFrustum, groundSettings, pace.scale, far);
      field?.userData.updateDetail?.(camera, groundFrustum, groundSettings, pace.scale, dt);
      updateUltraMap(camera, far);
    }

    function frame(dt, telemetry, paused, now = performance.now()) {
      dt = Math.max(0, Math.min(0.1, dt || 0));
      watchPace(paused, dt, now);
      resize(false);
      if (!paused && !reducedMotion.matches) air.oceanTime.value = (air.oceanTime.value + dt) % 2400;
      if (menuEnabled) {
        updateAircraftShadow(null, false);
        if (pilot) {
          pilot.root.visible = false;
          pilot.projectDisplays();
        }
        effects?.updateFlightFlow();
        menuFrame(dt);
        return;
      }
      const showExhibit = Boolean(active) && !flight && !drawing && !routeVisible;
      const groundOverview = !flight && mode === 'overview';
      if (overviewRouteLine) overviewRouteLine.visible = groundOverview;
      if (active) active.visible = showExhibit;
      shadow.visible = showExhibit;
      for (const item of contactShadows) item.visible = false;
      // 目标虚线只在绘制时作为参考，预览已选航线时不叠加挑战图案。
      if (guideObject) guideObject.visible = !flight && drawing && mode === 'plan';
      const manualRoute = Boolean(flight && (flight.manual || telemetry?.guidePoint));
      const flightPlan = Boolean(flight && !flight.replay && mode === 'plan');
      const flightOverview = Boolean(flight && !flight.replay && mode === 'overview');
      const cameraCut = viewChanged || previousPerspective !== mode;
      if (routeGuidance) {
        const showGuidance = flightPlan || flightOverview || manualRoute && ['follow', 'cockpit'].includes(mode);
        const cockpit = mode === 'cockpit';
        const overlayHeight = cockpit && !flight?.cockpit ? renderer.domElement.height : 0;
        routeGuidance.update(showGuidance ? telemetry : null, mode, overlayHeight);
      }
      if (routeLine) {
        routeLine.visible = !flight ? !routeDraft && (!groundOverview || !overviewRouteLine)
          : ['plan', 'free'].includes(mode);
        routeLine.userData.aircraft = flight?.aircraft;
        for (const anchor of routeLine.children) if (anchor.isPoints) anchor.visible = !flight;
      }
      if (routeDraft) routeDraft.visible = !flight && drawing && mode === 'plan';
      if (showExhibit && rotationEnabled && !inspectionOrbit.dragging) {
        active.rotation.y = (active.rotation.y + dt * 0.20) % turn;
        animateParts(active, dt * 0.18);
      }
      if (showExhibit) {
        poseExhibit(active, dt, reducedMotion.matches);
        if (!reducedMotion.matches) demonstrationClock += dt;
        const demo = inspectionControls && reducedMotion.matches ? { pitch: 0.75, roll: -0.65, yaw: 0.40 } : inspectionControls ? {
          pitch: Math.sin(demonstrationClock * 1.41), roll: Math.sin(demonstrationClock * 1.66 + 1.0), yaw: Math.sin(demonstrationClock * 1.11 - 0.62),
        } : null;
        animateControls(active, demo, dt, reducedMotion.matches);
      }
      const forward = flight && telemetry?.position ? applyFlight(dt, telemetry, paused, cameraCut) : null;
      const runwayShadow = Boolean(telemetry?.groundRoll && ['follow', 'cinematic'].includes(mode) && flight?.aircraft[0]);
      updateAircraftShadow(showExhibit ? active : runwayShadow ? flight.aircraft[0] : null, runwayShadow);
      if (showExhibit) shadow.material.opacity *= .63;
      const lead = flight?.aircraft[0];
      const warmView = Boolean(lead && pilot && forward && !flight.viewsPrepared);
      if (warmView) {
        flight.viewsPrepared = true;
        const initialView = mode;
        const near = runCamera.near;
        mode = mode === 'cockpit' ? 'follow' : 'cockpit';
        setPerspectiveFrame(runCamera, mode === 'cockpit');
        transitionCamera.copy(chooseCamera(0, telemetry, forward, paused, true), false);
        if (mode === 'cockpit') pilot.update(telemetry, navigationRoute, lead.userData.gear?.level, lastH);
        mode = initialView;
        runCamera.near = near;
        setPerspectiveFrame(runCamera, mode === 'cockpit');
      }
      const destination = chooseCamera(dt, telemetry, forward, paused, cameraCut || warmView);
      updateExteriorNear(destination, groundOverview);
      // 地景裁剪会抬高机外镜头的近平面。过渡机位沿用插值结果，避免切掉近处仪表。
      const camera = blendFlightView(dt, destination, lead);
      const seat = viewBlend?.seat ?? Number(mode === 'cockpit');
      // 航程可超出原首页的天空球范围，飞行时让天空随镜头移动。
      sky.position.copy(camera.position);
      const inSpace = flight && telemetry?.altitude >= 10000;
      if (inSpace && !space) {
        space = starDome(sky);
        world.add(space);
      }
      if (inSpace || space?.visible) {
        const fade = space.material.uniforms.fade;
        // 只按飞机高度触发，切换镜头不改变进度。下降时原路淡回当前天气。
        if (flight?.replay) fade.value = Number(inSpace);
        else if (!paused) fade.value = T.MathUtils.clamp(fade.value + (inSpace ? dt : -dt), 0, 1);
        space.visible = fade.value > 0;
        sky.visible = fade.value < 1;
        space.position.copy(camera.position);
        space.userData.update(telemetry, camera.position);
      }
      // 星幕完全遮住地面后停止地景细节更新，下降第一帧就恢复，保留双向过渡。
      const covered = space?.visible && space.material.uniforms.fade.value === 1;
      airportGround.visible = ocean.visible = !covered;
      if (covered) {
        terrain?.hide();
        camera.updateMatrixWorld();
      } else updateGroundView(camera, weatherProfiles[weather], groundOverview, dt);
      updateFlightPath(telemetry, camera);
      updateHeatSources(telemetry, camera);
      if (pilot) {
        pilot.viewOpacity.value = T.MathUtils.smoothstep(seat, .77, .99);
        pilot.root.visible = Boolean(forward && pilot.viewOpacity.value > 0);
        // 首帧预热和切镜仍需完整座舱。
        if (pilot.root.visible || warmView) {
          if (!pilot.root.parent) world.add(pilot.root);
        } else if (pilot.root.parent) pilot.root.removeFromParent();
        if (pilot.root.visible) pilot.update(telemetry, navigationRoute, lead?.userData.gear?.level, lastH);
      }
      if (forward && mode === 'cockpit' && seat >= .85) {
        noseProjection.copy(cockpitForward).multiplyScalar(9).applyQuaternion(telemetry.quaternion || cockpitAttitude)
          .add(camera.position).project(camera);
        boresight = {
          x: T.MathUtils.clamp((noseProjection.x + 1) * .5, 0, 1),
          y: T.MathUtils.clamp((1 - noseProjection.y) * .5, 0, 1),
          visible: Math.abs(noseProjection.x) <= 1 && Math.abs(noseProjection.y) <= 1 && Math.abs(noseProjection.z) <= 1,
        };
      }
      // 与机头标记使用同一帧的相机，切换视角时标记跟随靶机。
      if (!flight?.replay && telemetry?.drill?.targets) {
        const burst = telemetry.freeFX?.burst;
        if (burst && burst.visible === undefined) {
          noseProjection.copy(burst.position).project(camera);
          burst.x = (1 + noseProjection.x) * .5;
          burst.y = (1 - noseProjection.y) * .5;
          burst.visible = Math.abs(noseProjection.z) <= 1 && Math.abs(noseProjection.x) <= 1 && Math.abs(noseProjection.y) <= 1;
        }
        for (const mark of telemetry.drill.targets) {
          noseProjection.copy(mark.position).project(camera);
          mark.x = (1 + noseProjection.x) * .5;
          mark.y = (1 - noseProjection.y) * .5;
          mark.visible = mark.reveal > .01 && Math.abs(noseProjection.z) <= 1 && Math.abs(noseProjection.x) <= 1 && Math.abs(noseProjection.y) <= 1;
          // 按相机透视缩放标记，掠过时限制上限，给座舱正前方留出视野。
          const distance = camera.position.distanceTo(mark.position);
          const span = (mark.elite ? 1.45 : 1.06) * lastH * camera.projectionMatrix.elements[5] / Math.max(1, distance);
          const cruiser = mark.kind === 'cruiser';
          mark.width = Math.round(T.MathUtils.clamp(cruiser ? span * 1.36 : span, 28, lastH * (cruiser ? .28 : .19)));
          // 低于座舱前缘的靶机只保留方向提示，避免标记压在仪表读数上。
          mark.below = seat > .85 && mark.y > .565 && Math.abs(mark.x - .5) < .25;
        }
      }
      const target = !flight?.replay && telemetry?.drill?.target;
      const liveGate = Boolean(flight && !flight.replay && (telemetry?.nextGate || target));
      updateGate(telemetry, camera, manualRoute || liveGate, flightPlan);
      updateGatePass(camera, now);
      updatePlanningGates(camera);
      ocean.position.x = camera.position.x;
      ocean.position.z = camera.position.z;
      // 低画质仍可在当前场景通道内绘制少量速度线，保持后期缓冲关闭。
      const trailDensity = pace.tier === 'ultralow' ? 14 : lastMobile || pace.tier === 'low' ? 22 : undefined;
      effects?.updateFlightFlow(telemetry, paused || reducedMotion.matches, cameraCut || replayCut,
        speedFeedback, mode, flightPathHud, trailDensity);
      // 电影镜头只呈现外景及实际操作，不叠加飞行员视野受损或自动航门提示。
      if (postEnabled) effects.render(world, camera, dt, telemetry,
        paused, cameraCut || replayCut || Boolean(viewBlend), mode, heatSources, heatClearDepth, warmView ? warmFlightView : null, seat);
      else {
        if (warmView) warmFlightView();
        renderer.info.autoReset = true;
        renderer.render(world, camera);
      }
      // 渲染后复用相机和仪表台的世界矩阵。切镜与失去视野时仍由原三维贴图承担淡出。
      if (pilot) {
        const clearSeat = pilot.root.visible && mode === 'cockpit' && !viewBlend &&
          !flight.replay && Math.abs(cockpitAngles.x) < .85 && !(telemetry?.visionBlur > .05);
        pilot.projectDisplays(container, clearSeat ? camera : null, lastW, lastH);
      }
      // 航点提示单独绘制，转向拖影和调色不会降低领航标识的清晰度。
      if (gateHud || gateWave.visible || planningGates.visible) {
        const clear = renderer.autoClear;
        const resetInfo = renderer.info.autoReset;
        renderer.autoClear = false;
        renderer.info.autoReset = false;
        renderer.render(navigation, camera);
        renderer.autoClear = clear;
        renderer.info.autoReset = resetInfo;
      }
    }

    function updateHeatSources(telemetry, camera) {
      for (const source of heatSources) source.gain = 0;
      heatClearDepth = 0;
      const lead = flight?.aircraft[0];
      const flares = lead?.userData.flares;
      if (!postEnabled || !effects.heatAvailable || !lead?.visible || reducedMotion.matches ||
          telemetry?.state !== 'flying' || !camera.isPerspectiveCamera) return;
      const { clamp, lerp, smoothstep } = T.MathUtils;
      const power = clamp(telemetry.throttle ?? .47, .12, 1);
      const boost = flight.exhaustBoost;
      camera.updateMatrixWorld();
      const aspect = lastW / lastH;
      const projectionScale = camera.projectionMatrix.elements[5] * .5;
      const leadDepth = heatStart.copy(lead.position).applyMatrix4(camera.matrixWorldInverse).z;
      // 飞行拖影用机体整体深度保护前景，喷口热浪使用各自的近场深度。
      heatClearDepth = heatStart.set(0, 0, leadDepth - lead.userData.radius * lead.scale.x)
        .applyMatrix4(camera.projectionMatrix).z * .5 + .5;
      // 只在空速超过 100 km/h 后逐渐扩大热扭曲，机体景深仍供拖影使用。
      const heatSpeed = smoothstep(telemetry.speed ?? 0, 100, 320);
      if (!flares?.length || heatSpeed <= 0) return;
      const heatSize = lerp(.55, 1, heatSpeed);
      for (let i = 0; i < Math.min(flares.length, heatSources.length); i++) {
        const { root, r } = flares[i];
        root.updateWorldMatrix(true, false);
        heatScale.setFromMatrixScale(root.matrixWorld);
        const worldRadius = r * Math.min(heatScale.x, heatScale.y);
        heatStart.set(0, 0, r * .04).applyMatrix4(root.matrixWorld).applyMatrix4(camera.matrixWorldInverse);
        heatEnd.set(0, 0, r * (8.8 + power * 4.2 + boost * 9.8) * heatSize).applyMatrix4(root.matrixWorld).applyMatrix4(camera.matrixWorldInverse);
        const near = -camera.near * 1.85;
        if (heatStart.z >= near) continue;
        if (heatEnd.z > near) heatEnd.lerp(heatStart, (near - heatEnd.z) / (heatStart.z - heatEnd.z));
        const startRadius = worldRadius * 1.24 * projectionScale * heatSize / -heatStart.z;
        const endRadius = worldRadius * 2.25 * projectionScale * heatSize / -heatEnd.z;
        const visible = smoothstep(startRadius * lastH, 1.25, 7.5);
        if (visible <= .001) continue;
        const source = heatSources[i];
        source.nearDepth = heatDepth.set(0, 0, Math.min(near, heatStart.z + worldRadius * 1.08))
          .applyMatrix4(camera.projectionMatrix).z * .5 + .5;
        heatStart.applyMatrix4(camera.projectionMatrix);
        heatEnd.applyMatrix4(camera.projectionMatrix);
        source.from.set(heatStart.x * .5 + .5, heatStart.y * .5 + .5, heatStart.z * .5 + .5, Math.min(.075, startRadius));
        source.to.set(heatEnd.x * .5 + .5, heatEnd.y * .5 + .5, heatEnd.z * .5 + .5, Math.min(.12, endRadius));
        const margin = Math.max(source.from.w * 1.68, source.to.w);
        if (Math.min(source.from.x, source.to.x) > 1 + margin / aspect || Math.max(source.from.x, source.to.x) < -margin / aspect ||
            Math.min(source.from.y, source.to.y) > 1 + margin || Math.max(source.from.y, source.to.y) < -margin) continue;
        // 无需额外绘制尾焰网格，只给后处理传递实际喷口的屏幕位置与深度。
        source.gain = visible * heatSpeed * (.34 + power * .32 + boost * .43);
      }
    }

    function updateFlightPath(telemetry, camera) {
      flightPathHud = null;
      const heading = telemetry?.flightPathDirection || telemetry?.direction;
      if (!flight || !['follow', 'cockpit'].includes(mode) || telemetry?.speed < 55 || !heading?.isVector3 || !heading.lengthSq()) return;
      camera.updateMatrixWorld();
      // 地球始终在世界下方。按当前镜头求屏幕方位，倒飞和座舱转头时箭头随之转动。
      const basis = camera.matrixWorld.elements;
      // 以机位为起点投影移动方向，准星继续表示机头方向。
      pathProjection.copy(heading).normalize().multiplyScalar(9).add(camera.position).project(camera);
      flightPathHud = {
        earthAngle: telemetry.spaceFrame && Math.hypot(basis[1], basis[5]) > .055
          ? T.MathUtils.radToDeg(Math.atan2(-basis[1], -basis[5])) : null,
        x: T.MathUtils.clamp((pathProjection.x + 1) * .5, 0, 1),
        y: T.MathUtils.clamp((1 - pathProjection.y) * .5, 0, 1),
        visible: Math.abs(pathProjection.x) < .90 && Math.abs(pathProjection.y) < .85 && Math.abs(pathProjection.z) < 1,
      };
    }

    function flightGatePoints() {
      if (!navigationPoints.length && navigationFlightRoute?.curve) {
        navigationPoints = window.AirshowFlight.gateLayout(navigationFlightRoute).points;
      }
      return navigationPoints;
    }

    function gateUnitsPerPixel(camera, depth) {
      return 2 * (camera.isPerspectiveCamera ? Math.max(depth, camera.near) : 1) / (lastH * camera.projectionMatrix.elements[5]);
    }

    function updatePlanningGates(camera) {
      const route = routeDraft ? routeDraft.userData.route : navigationFlightRoute;
      planningGates.visible = Boolean(!flight && mode === 'plan' && route);
      if (!planningGates.visible) return;
      if (route !== planningGateRoute) {
        // 复用飞行预览的分段航圈，拖动时只更新坐标，避免反复创建贴图。
        const { points } = window.AirshowFlight.gateLayout(route);
        planningGateCount = points.length;
        points.forEach((point, index) => {
          let marker = planningGates.children[index];
          if (!marker) {
            marker = nextGateMarker(previewTexture);
            marker.name = 'planning-gate';
            planningGates.add(marker);
          }
          marker.position.copy(point);
        });
        planningGates.children.forEach((marker, index) => { marker.visible = index < planningGateCount; });
        planningGateRoute = route;
      }
      const unit = gateUnitsPerPixel(camera, 1);
      const radius = Math.min(17 * unit, lastH * .034 * unit, route.length / planningGateCount * .4);
      planningGates.children.forEach(marker => marker.scale.setScalar(radius * 192 / 65));
    }

    function playGatePass(point, radius, now) {
      if (!point?.isVector3) return;
      gatePassAt = now;
      gatePassRadius = radius;
      gateWave.position.copy(point);
      gateEcho.position.copy(point);
    }

    function updateGatePass(camera, now) {
      gateWave.visible = false;
      gateEcho.visible = false;
      const age = (now - gatePassAt) / 560;
      if (age >= 1 || !flight || flight.replay || mode === 'cockpit' || reducedMotion.matches) return;
      const depth = -gatePassViewPoint.copy(gateWave.position).applyMatrix4(camera.matrixWorldInverse).z;
      if (depth <= camera.near) return;
      // 光圈留在已通过的航门，快速扩散后再留一道较弱的残影。
      const unit = gateUnitsPerPixel(camera, depth);
      const ceiling = Math.min(82, lastH * .19);
      const radius = T.MathUtils.clamp(gatePassRadius * .28 / unit, ceiling * .52, ceiling);
      const spread = 1 - (1 - age) ** 3;
      gateWave.scale.setScalar(radius * unit * (192 / 74) * (1 + spread * 1.3));
      gateWave.material.opacity = (1 - age) ** 1.6;
      gateWave.visible = true;
      if (age < .05) return;
      const echo = (1 - age) / .95;
      gateEcho.scale.setScalar(radius * unit * (192 / 65) * (1 + (1 - echo ** 2) * 1.1));
      gateEcho.material.opacity = .60 * echo ** 1.4;
      gateEcho.visible = true;
    }

    function updateGate(telemetry, camera, flightGuidance, flightPlan) {
      nextGate.visible = false;
      gatePointer.visible = false;
      for (const marker of upcomingGates) marker.visible = false;
      gateHud = null;
      if ((!flightGuidance && !flightPlan) || (['overview', 'cinematic'].includes(mode) && flight?.replay) ||
          telemetry?.state !== 'flying' || !flightPlan && !telemetry.drill && telemetry.guidanceReady === false) return;
      const drill = telemetry.drill;
      const gateIndex = drill?.index ?? telemetry.nextGateIndex ?? telemetry.gatesVisited ?? 0;
      const point = drill?.target || telemetry.nextGate || (flightPlan ? flightGatePoints()[gateIndex] : null);
      if (!point?.isVector3) return;
      const inCockpit = mode === 'cockpit';
      camera.updateMatrixWorld();
      const viewPoint = point.clone().applyMatrix4(camera.matrixWorldInverse);
      const depth = -viewPoint.z;
      const location = viewPoint.clone().applyMatrix4(camera.projectionMatrix);
      const behind = depth < camera.near;
      const gateRadius = drill?.radius ?? telemetry.gateRadius;
      const tolerance = Number.isFinite(gateRadius) ? T.MathUtils.clamp(gateRadius, 0.5, 6) : 1.75;
      const unit = gateUnitsPerPixel(camera, depth);
      // 远处保持足够大的空心指示，贴近时按投影放大，给机体和仪表留出空间。
      const maxRadius = Math.min(inCockpit ? 90 : 76, lastW * .17, lastH * .22);
      const tracking = drill && drill.mode !== 'race';
      const radius = tracking ? Math.min(34, maxRadius * .33)
        : T.MathUtils.clamp(tolerance / unit * (inCockpit ? .46 : .28), maxRadius * .54, maxRadius);
      const centerX = (viewFrame.left - viewFrame.right) / lastW;
      const centerY = (viewFrame.bottom - viewFrame.top) / lastH;
      const margin = Math.max(32, radius * .72);
      const edgeX = Math.max(.065, 1 - (viewFrame.left + viewFrame.right + 2 * margin) / lastW);
      const edgeY = Math.max(.065, 1 - (viewFrame.top + viewFrame.bottom + 2 * margin) / lastH);
      // 航向带上方使用现有的边缘指向符号，避免航门圆环遮挡刻度。
      const top = navigationTop + (drill ? 18 : 0);
      const upper = Math.max(.065, Math.min(edgeY, 1 - 2 * (top + margin) / lastH - centerY));
      // 掉到主仪表台下方的航门改用向下指引，读数区域不被航门圆环挡住。
      const lower = inCockpit && flight?.cockpit ? Math.min(edgeY, .13) : edgeY;
      const beyondY = y => y - centerY > upper || centerY - y > lower;
      const outside = behind || Math.abs(location.x - centerX) > edgeX || beyondY(location.y);
      let displayRadius = radius;
      if (outside) {
        // 航点位于身后时按机体左右、上下方向给提示，避免负深度翻转箭头。
        const projection = camera.projectionMatrix.elements;
        const x = behind ? viewPoint.x * projection[0] : location.x - centerX;
        const y = behind ? viewPoint.y * projection[5] : location.y - centerY;
        const direction = new T.Vector2(x, y);
        if (direction.lengthSq() < 0.0001) direction.set(0, -1);
        const boundary = Math.max(Math.abs(direction.x) / edgeX, Math.abs(direction.y) / (direction.y > 0 ? upper : lower));
        location.set(centerX + direction.x / boundary, centerY + direction.y / boundary, 0);
        gatePointer.position.copy(location).unproject(camera);
        gatePointer.material.rotation = Math.atan2(direction.y * lastH, direction.x * lastW) - Math.PI / 2;
        displayRadius = inCockpit ? 34 : 28;
        gatePointer.scale.setScalar(2.55 * displayRadius / (lastH * projection[5]));
        gatePointer.visible = true;
      } else {
        nextGate.position.copy(point);
        nextGate.scale.setScalar(radius * unit * 192 / 87);
        nextGate.visible = !tracking;
      }

      // 通过或漏过后都使用控制器给出的实际目标序号。
      const index = gateIndex + 1;
      const total = drill?.total || telemetry.gatesTotal || flightGatePoints().length;
      gateHud = {
        x: T.MathUtils.clamp((location.x + 1) * .5, 0, 1),
        y: T.MathUtils.clamp((1 - location.y) * .5, 0, 1),
        outside, behind, radius: displayRadius,
        distance: telemetry.position.distanceTo(point) * (telemetry.metersPerUnit || window.AirshowFlight.worldMeters),
        index, total, startGate: index === 1 && routeHasStartGate,
      };
      if (outside || !navigationFlightRoute || index >= total) return;
      // 起飞后的首门是航线起点，预览也从实际判定的同一组航门取坐标。
      const gates = flightGatePoints();

      // 预览后续两个航圈，投影重叠时优先保留当前航圈。
      const painted = [{ x: location.x, y: location.y, radius }];
      for (const [offset, marker] of upcomingGates.entries()) {
        const upcoming = gates[index + offset];
        if (!upcoming) break;
        viewPoint.copy(upcoming).applyMatrix4(camera.matrixWorldInverse);
        if (-viewPoint.z <= camera.near) continue;
        location.copy(viewPoint).applyMatrix4(camera.projectionMatrix);
        if (Math.abs(location.x - centerX) > edgeX || beyondY(location.y)) continue;
        const previewRadius = Math.max(15, radius * (offset ? .34 : .44));
        if (painted.some(gate => Math.hypot((gate.x - location.x) * lastW * .5, (gate.y - location.y) * lastH * .5) < gate.radius + previewRadius + 8)) continue;
        marker.position.copy(upcoming);
        marker.scale.setScalar(previewRadius * gateUnitsPerPixel(camera, -viewPoint.z) * 192 / 65);
        marker.material.opacity = offset ? .40 : .62;
        marker.visible = true;
        painted.push({ x: location.x, y: location.y, radius: previewRadius });
      }
    }

    const aim = new T.Raycaster();
    const screenPoint = new T.Vector2();
    const drawingPlane = new T.Plane(new T.Vector3(0, 0, 1), 0);
    function drawPoint(localX, localY, depth = 0) {
      resize();
      // 绘图输入已换算到未旋转的画布坐标，宽高与相机使用同一逻辑尺寸。
      const x = localX / lastW;
      const y = localY / lastH;
      if (!Number.isFinite(x) || !Number.isFinite(y) || x < 0 || x > 1 || y < 0 || y > 1) return null;
      screenPoint.set(x * 2 - 1, 1 - y * 2);
      drawingPlane.constant = -(Number.isFinite(depth) ? depth : 0);
      plan.updateMatrixWorld();
      aim.setFromCamera(screenPoint, plan);
      const location = aim.ray.intersectPlane(drawingPlane, new T.Vector3());
      if (!location) return null;
      location.x = T.MathUtils.clamp(location.x, -48, 48);
      location.y = T.MathUtils.clamp(location.y, 0.35, 43);
      return location;
    }

    const routeProjection = new T.Vector3();
    function projectRoutePoint(point) {
      resize();
      plan.updateMatrixWorld();
      const clip = routeProjection.copy(point).project(plan);
      if (Math.abs(clip.x) > 1 || Math.abs(clip.y) > 1 || Math.abs(clip.z) > 1) return null;
      return { x: (clip.x + 1) * lastW * .5, y: (1 - clip.y) * lastH * .5 };
    }

    function setRoutePreview(route, points) {
      if (routeDraft) dispose(routeDraft);
      routeDraft = pathObject(route, points, false, true);
      if (routeDraft) {
        routeDraft.userData.route = route;
        world.add(routeDraft);
      }
    }

    setWeather('clear');
    resize();
    cameraReset();
    return {
      mapDetail() {
        const detail = city?.userData.detailStats?.();
        return ultraMap ? { ...detail, ultrahigh: ultraMap.stats() } : detail || null;
      },
      renderer, select, frame, begin, drawPoint, projectRoutePoint, setRoutePreview, thumbnail, setSafeArea, setMenuScreen, setWeather, setCockpitLook, loadSceneryDetail,
      liveries, liveryId, setLivery,
      drawStarPass(time) {
        if (!space) return;
        starPass ||= createStarPass(space.material.uniforms.dust);
        starPass(renderer, time);
      },
      waterSurface,
      floatHeight() {
        // 由机腹断阶和当前机体缩放确定吃水线，兼容实物比例开关。
        const lead = flight.aircraft[0], raw = lead.children[0];
        return (.84 * raw.scale.y - raw.position.y) * lead.scale.x;
      },
      takeoffHeight() {
        const lead = flight?.aircraft[0];
        return lead?.userData.gear ? -lead.userData.gear.groundLevel * lead.scale.x + .025 : .16;
      },
      menuTelemetry() { return menuEnabled ? { ...menuReadings } : null; },
      navigationHUD() { return gateHud ? { ...gateHud } : null; },
      playGatePass, freeDrills,
      cinematicReplayShot() {
        if (mode !== 'cinematic' || !replayShot) return null;
        const { id, label, start, end, index, total } = replayShot;
        return { id, label, start, end, index, total };
      },
      setNavigationClearance(top) { navigationTop = top; },
      setViewSensitivity(factor) {
        inspectionOrbit.rotateSpeed = factor;
        if (freeOrbit) freeOrbit.rotateSpeed = factor;
      },
      cockpitLook() { return { yaw: cockpitAngles.x, pitch: cockpitAngles.y }; },
      setFlightMouseLook(yaw = 0, pitch = 0) {
        followerLook.set(T.MathUtils.clamp(yaw, -.24, .24), T.MathUtils.clamp(pitch, -.16, .16));
      },
      hasPilotCockpit() { return Boolean(flight?.cockpit); },
      cockpitBoresight() { return boresight ? { ...boresight } : null; },
      flightPathHUD() { return flightPathHud ? { ...flightPathHud } : null; },
      get viewTransitionSeat() { return viewBlend?.seat ?? null; },
      setView(value) {
        if (mode !== value) {
          replayShot = null;
          const lead = flight?.aircraft[0];
          if (lead && pilot && flight.viewsPrepared && !menuEnabled && !reducedMotion.matches && previousPerspective === mode &&
              (mode === 'cockpit' && value === 'follow' || mode === 'follow' && value === 'cockpit')) {
            const from = viewBlend ? transitionCamera : runCamera;
            const inverse = lead.quaternion.clone().invert();
            const seat = viewBlend?.seat ?? Number(mode === 'cockpit');
            const distance = Math.abs(Number(value === 'cockpit') - seat);
            const duration = Math.max(.28, viewBlendTime * Math.sqrt(distance));
            viewBlend = { elapsed: 0, duration, startSeat: seat, seat, fov: from.fov, near: from.near,
              frameX: from.view?.enabled ? from.view.offsetX / from.view.fullWidth : 0,
              frameY: from.view?.enabled ? from.view.offsetY / from.view.fullHeight : 0,
              offset: from.position.clone().sub(lead.position).applyQuaternion(inverse),
              rotation: inverse.multiply(from.quaternion) };
          } else {
            viewBlend = null;
          }
        }
        mode = value;
        if (mode !== 'cockpit') boresight = null;
        viewChanged = true;
        setPerspectiveFrame(runCamera, mode === 'cockpit');
        if (freeOrbit) freeOrbit.enabled = !menuEnabled && mode === 'free' && !drawing;
        if (mode === 'free') freeReset();
      },
      setDrawing(value) {
        drawing = Boolean(value);
        if (drawing) mode = 'plan';
        if (freeOrbit) freeOrbit.enabled = !menuEnabled && mode === 'free' && !drawing;
      },
      setRotation(value) { rotationEnabled = Boolean(value); },
      hasLandingGear(id = activeId) { return Boolean(exhibitOf(id)?.userData.gear); },
      hasFlightControls(id = activeId) { return Boolean(exhibitOf(id)?.userData.controls.length); },
      gearExtension() { return (flight?.aircraft[0] || active)?.userData.gear?.level ?? null; },
      airframeState() {
        const exhibit = flight?.aircraft[0] || active;
        if (!exhibit) return null;
        const { gear, controls, wingVapor } = exhibit.userData;
        return {
          livery: exhibit.userData.livery,
          gearExtension: gear?.level ?? null,
          chaseBoost: speedFeedback.boost,
          chaseImpulse: speedFeedback.impulse,
          speedRush: speedFeedback.rush,
          cameraBuffet: speedFeedback.buffet,
          cameraFov: flight ? runCamera.fov : null,
          cinematicCamera: mode === 'cinematic' && replayShot ? { eye: runCamera.position.toArray(), shot: replayShot.id } : null,
          cameraSetback,
          chaseSway,
          cameraBankLag,
          heatSources: heatSources.filter(source => source.gain > .001).length,
          heatStrength: Math.max(heatSources[0].gain, heatSources[1].gain),
          lowSpeedFlow: effects?.speedFlow || 0,
          wingCondensation: wingVapor?.strength || 0,
          wingAirflow: wingVapor?.airflow || 0,
          smokePoints: flight?.smoke?.count || 0,
          controls: controls.map(({ object, axis, input }) => ({ input, angle: object.rotation[axis] })),
        };
      },
      setInspectionGear(value) { inspectionGear = Boolean(value); },
      previewControls(value) { inspectionControls = Boolean(value); demonstrationClock = 0; },
      setMotionBlur(value) { effects?.setMotionBlur(value); },
      setRetro(value) {
        if (Boolean(air.consoleLook.value) === value) return;
        air.consoleLook.value = Number(value);
        retroSurfaces.setEnabled(value);
        effects?.setRetro(value);
        thumbnailCache.clear();
        updateAtmosphere();
        resize();
      },
      setQuality(level) {
        const settings = window.AirshowQuality?.levels[level] || window.AirshowQuality?.settings;
        if (!settings) return;
        // 阴影贴图和渲染密度立即生效；贴图分辨率与模型密度在下次载入时读取。
        pace.tier = window.AirshowQuality?.tier || pace.tier;
        applyQuality();
        resize();
      },
      get frameRateCap() { return flight && pace.stage === 3 ? 30 : 0; },
      pace() { return { ...pace, visibility: world.fog.far, level: quality.level, reason: quality.capability.reason }; },
      // 调试用：按对象汇总三角形占用，定位渲染开销来源。
      renderStats(onlyTop = false) {
        const rows = [];
        (onlyTop ? [...world.children] : [world]).forEach(root => root.traverse(object => {
          if (!object.isMesh || !object.visible || !object.geometry) return;
          const geometry = object.geometry;
          const triangles = (geometry.index ? geometry.index.count : geometry.attributes.position?.count || 0) / 3;
          const count = object.isInstancedMesh ? object.count : 1;
          if (!triangles || !count) return;
          const box = new T.Box3().setFromObject(object);
          rows.push({ name: object.name || object.type, parent: object.parent?.name || '', geo: geometry.type, mat: object.material?.type, ord: object.renderOrder, pts: object.isPoints === true,
            at: [box.min.x, box.max.x].map(v => Math.round(v)),
            triangles: Math.round(triangles * count), instances: count });
        }));
        rows.sort((a, b) => b.triangles - a.triangles);
        return rows.slice(0, 18);
      },
      setPhysical(value) {
        physicalEnabled = Boolean(value);
        if (flight) {
          flight.aircraft.forEach(exhibit => exhibit.scale.setScalar(flightModelScale(exhibit)));
          flight.previous.fill(null);
          viewChanged = true;
        }
      },
      setOverviewRoute(route, manual) {
        if (overviewRouteLine) dispose(overviewRouteLine);
        overviewRouteBounds = route?.bounds ?? null;
        overviewRouteLine = route?.curve ? pathObject(route, [], false) : null;
        if (!overviewRouteLine) return;
        // 手动预览采用本局的世界坐标，虚线表示跑道到首门的进场方向。
        if (route.entryOrigin) {
          const approach = new T.Line(new T.BufferGeometry().setFromPoints([route.entryOrigin, route.curve.getPointAt(0)]),
            new T.LineDashedMaterial({ color: 0xffc788, dashSize: 1.6, gapSize: .92, depthTest: false, toneMapped: false }));
          approach.computeLineDistances();
          approach.renderOrder = 52;
          approach.userData.ownMaterial = true;
          overviewRouteLine.add(approach);
        }
        if (manual) {
          const gates = window.AirshowFlight.gateLayout(route).points;
          const markers = new T.Points(new T.BufferGeometry().setFromPoints(gates),
            new T.PointsMaterial({ color: 0xf0fffa, map: anchorDot(), size: 6, sizeAttenuation: false,
              alphaTest: .08, depthTest: false, depthWrite: false, transparent: true, toneMapped: false }));
          markers.renderOrder = 53;
          markers.userData.ownMaterial = true;
          overviewRouteLine.add(markers);
        }
        world.add(overviewRouteLine);
      },
      setRoute(route, points, editing) {
        const updatePatternFrame = Boolean(route?.pattern || navigationFlightRoute?.pattern);
        routeBounds = route?.bounds || null;
        routeHasStartGate = Boolean(route?.startGate);
        routeCenter.set(0, 16.5, 0);
        if (routeBounds) routeBounds.getCenter(routeCenter);
        const span = routeBounds?.getSize(new T.Vector3());
        routeViewScale = span ? Math.max(1, span.x / 85, span.y / 46, span.z / 70) : 1;
        for (const camera of [plan, runCamera, freeCamera]) {
          camera.far = Math.max(950, routeViewScale * 250);
          camera.updateProjectionMatrix();
        }
        if (routeLine) dispose(routeLine);
        routeLine = pathObject(route, points, false);
        navigationFlightRoute = route;
        navigationRoute = route?.curve || null;
        resetRouteGuidance();
        navigationPoints = [];
        if (routeLine) world.add(routeLine);
        routeVisible = Boolean(routeLine);
        if (editing !== undefined) drawing = Boolean(editing);
        if (updatePatternFrame) updateFraming();
        else framePlan();
        if (mode === 'free') freeReset();
      },
      setTarget(route) {
        if (guideObject) dispose(guideObject);
        guideObject = pathObject(route, route?.points, true);
        if (guideObject) world.add(guideObject);
      },
      end() { dropFlight(); },
      seekReplay(frames, time) {
        if (!flight?.replay) return;
        flight.time = time;
        flight.previous.fill(null);
        flight.smoke?.delete();
        flight.smoke = flight.smokeType !== 'off' ? smokeTrail(world) : null;
        if (flight.smoke) {
          for (const frame of frames) {
            if (frame.time < time - 600 || frame.time > time) continue;
            if (!frame.smokeActive) {
              flight.previous.fill(null);
              continue;
            }
            const angle = frame.quaternion || new T.Quaternion().setFromUnitVectors(cockpitForward, frame.direction);
            flight.aircraft.forEach((exhibit, index) => {
              const tail = formationOffset(exhibit, index, frame.groundRoll).add(tailOffset(exhibit));
              tail.applyQuaternion(angle).add(frame.position);
              writeSmokeSample(index, tail, frame.time);
            });
          }
          flight.smoke.update(time, renderer.getPixelRatio(), lastH);
        }
        viewChanged = true;
      },
      resetCamera: cameraReset,
    };
  };
})();
