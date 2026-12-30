(() => {
  'use strict';
  const T = window.THREE;
  const squads = ['巡航队', '交叉队', '王牌队'];
  const fleets = [
    ['飞碟群', 'saucer', 'cruiser', 'saucer'],
    ['星舰队', 'cruiser', 'saucer', 'sentinel'],
    ['旗舰队', 'cruiser', 'sentinel', 'sentinel'],
    ['星环阵', 'sentinel', 'saucer', 'saucer']
  ];
  const dropletAltitude = 32000;
  const ships = { saucer: 1, cruiser: 2, sentinel: 3, droplet: 4 };
  // 只用于全息试验的原创能力。根据机库中的游戏操控手感分配，不代表实机配置。
  const primaries = {
    pulse:  { name: '脉冲', stock: 36, delay: .11, power: 1, tint: 4 },
    echo:   { name: '双闪', stock: 30, delay: .17, power: 1, tint: 3 },
    prism:  { name: '棱晶', stock: 18, delay: .23, power: 2, tint: 6 },
    stream: { name: '光流', stock: 48, delay: .087, power: 1, tint: 7 }
  };
  const specials = {
    nova:  { name: '星爆', power: 4, tint: 1 },
    link:  { name: '连锁', power: 3, tint: 6 },
    ward:  { name: '反相', power: 3, tint: 4 },
    freeze:{ name: '凝时', power: 3, tint: 5 },
    surge: { name: '超频', power: 4, tint: 3 },
    leech: { name: '回流', power: 3, tint: 7 }
  };
  // 只给参加靶机对抗的游戏机型配置能力。运输、预警、救援和教练表演等展机仅飞行。
  const kits = {
    j10c:   ['pulse', 'surge', '转向快，超频后脉冲加速'],
    j20a:   ['pulse', 'nova', '加速快，星爆削弱整组投影'],
    j35:    ['pulse', 'ward', '低速转向稳，反相抵消一次干扰'],
    su30sm: ['pulse', 'link', '适合大回环，连锁跳至第二个投影'],
    j35a:   ['echo', 'surge', '回中快，超频加快双闪节奏'],
    su35s:  ['echo', 'nova', '翻滚灵活，星爆削弱整组投影'],
    j15t:   ['echo', 'ward', '低速平稳，反相抵消一次干扰'],
    j16d:   ['echo', 'freeze', '收势较慢，凝时暂停敌方蓄力'],
    z20f:   ['echo', 'leech', '适合低速微调，回流命中修复机体'],
    j16:    ['prism', 'nova', '转向偏慢，星爆削弱整组投影'],
    j50:    ['prism', 'surge', '保速强，超频缩短棱晶间隔'],
    h6k:    ['prism', 'link', '适合平缓转弯，连锁波及第二架'],
    wl10b:  ['stream', 'freeze', '长翼偏稳，凝时暂停敌方蓄力']
  };
  function loadout(aircraft) {
    if (!kits[aircraft.id]) return null;
    const [primary, special, reason] = kits[aircraft.id];
    return { primary, special, reason, primaryName: primaries[primary].name, specialName: specials[special].name };
  }
  const palette = [0xff5a0d, 0xffb729, 0xfff7c9, 0xffb735, 0x81faff, 0xffefb0, 0xc390ff, 0x52ff9d].map(hex => new T.Color(hex));

  // 船体、装甲和推进器共用同一份三角网格。色阶大于 1 的切面是内嵌灯带。
  function bridge(face, a, b, tones) {
    for (let i = 0; i < tones.length; i++) {
      const j = (i + 1) % a.length;
      if (a[i] !== b[i]) face(tones[i], a[i], b[i], a[j]);
      if (a[j] !== b[j]) face(tones[i], a[j], b[i], b[j]);
    }
  }

  // 截面各站为半径、轴向位置和到下一站的表面色阶。整圈共用轴心，分片装甲封住两端。
  function shell(face, profile, count, point, start = 0, span = Math.PI * 2) {
    const partial = span < Math.PI * 2;
    const tones = profile.map(p => p[2]);
    if (!partial) tones.pop();
    let last;
    for (let i = 0; i <= count; i++) {
      const angle = start + span * i / count;
      const slice = profile.map(([r,z], j) => !r && last ? last[j] : point(r*Math.cos(angle), r*Math.sin(angle), z));
      if (i) bridge(face, last, slice, tones);
      if (partial && (!i || i === count)) {
        for (let j = 2; j < slice.length; j++) face(.18, slice[0], slice[j-1], slice[j]);
      }
      last = slice;
    }
  }

  function saucer(face) {
    const axis = (x,z,y) => [x,y,z];
    // 烟色观察罩、分层承力环、内收的发光腰线及腹部推进口。
    shell(face, [[0,.407,.16],[.16,.398,.08],[.29,.344,.07],[.364,.244,.10],
      [.38,.224,.76],[.41,.218,.21],[.42,.195,1.12],[.43,.173,.23],[.82,.074,.13],
      [.96,.058,.54],[1.016,.037,.22],[1.016,.008,1.13],[.961,.001,.06],[.958,-.059,.18],
      [1.014,-.067,.73],[.992,-.099,.19],[.79,-.124,.14],[.444,-.183,.54],
      [.371,-.25,.19],[.358,-.28,.68],[.31,-.285,1.42],[.269,-.24,.13],[.186,-.24,1.8],[0,-.264]], 40,axis);
    const step = Math.PI / 16;
    for (let i = 0; i < 32; i++) {
      const a = step*i;
      const plate = i % 4 ? .55 + .035*(i%3) : .27;
      shell(face, [[.456,.173,.94],[.498,.206,plate],[.78,.151,.79],[.918,.09,.22],
        [.922,.056,.12],[.465,.135,.14]], 1,axis,a,step*.94);
      shell(face, [[.43,-.175,.22],[.462,-.205,plate*.65],[.82,-.14,.89],
        [.923,-.106,.14],[.78,-.1,.12]], 1,axis,a,step*.93);
      if (i%4 === 0) {
        // 凹槽两侧是抬高的检修盖，侧视能看见舱壁和间隙。
        shell(face, [[.528,.195,.29],[.552,.23,.32],[.798,.179,1.18],[.814,.14,.1]],
          1,axis,a+.012,step*.76);
      }
      // 间隔布置的舷窗和外露肋条在机体旋转时形成视差。
      shell(face, [[.953,0,.41],[1.003,-.014,i%4 ? 1.28 : .34],
        [1.003,-.043,.17],[.953,-.059,.1]], 1,axis,a,step*(i%4 ? .46 : .86));
    }
  }

  function cruiser(face) {
    // 沿舰身或翼展放样带倒角的封闭截面，首尾、背腹均有体积。
    const octagon = [[-.55,1],[.55,1],[1,.44],[1,-.38],[.55,-1],[-.55,-1],[-1,-.38],[-1,.44]];
    function beam(rows, tone, side = 1, wing = false) {
      const tones = [tone,.92,.22,.38,.14,.38,.22,.92];
      let last;
      for (const [index,[x,y,z,w,h]] of rows.entries()) {
        const slice = octagon.map(([a,b]) => [side*(x+(wing?0:a*w)),y+b*h,z+(wing?a*w:0)]);
        if (last) bridge(face,last,slice,tones);
        if (!last || index === rows.length-1) {
          for (let i=2; i<8; i++) face(.24,slice[0],slice[i-1],slice[i]);
        }
        last = slice;
      }
    }
    // 向内凹的喷管，只有最深处和喷口内壁发光。
    function engine(x,y,z,r) {
      shell(face, [[.86,-.8,.52],[1,-.36,.17],[.89,-.23,.74],[.96,-.09,.88],[.88,0,.34],
        [.70,0,.1],[.59,-.32,1.16],[.52,-.32,1.7],[.35,-.42,2],[0,-.35]],16,
        (u,v,w)=>[x+u*r,y+v*r,z+w*r]);
    }
    beam([[0,0,-1.28,.024,.035],[0,-.03,-.48,.205,.14],[0,0,.02,.375,.28],
      [0,.024,.49,.325,.305],[0,.01,.745,.225,.228]],.55);
    beam([[0,.075,-.9,.024,.02],[0,.24,-.14,.162,.105],[0,.325,.29,.138,.123],[0,.305,.59,.085,.053]],.27);
    engine(0,0,.94,.29);
    // 驾驶舱压入舰桥，后段装甲逐层盖住脊梁。
    beam([[0,.161,-.519,.013,.012],[0,.254,-.24,.096,.083],[0,.335,-.078,.108,.047]],.07);
    for (let i=0; i<4; i++) {
      const z=.05+i*.112;
      beam([[0,.37+i*.009,z,.126,.03],[0,.39+i*.009,z+.083,.127,.058]],.52);
    }
    for (const s of [-1,1]) {
      beam([[.21,.02,.13,.46,.137],[.50,.03,.21,.37,.089],[.77,.11,.39,.28,.113],
        [1.13,.236,.68,.19,.068],[1.41,.37,.904,.024,.025]],.55,s,true);
      beam([[.36,.02,.27,.19,.061],[.69,-.126,.52,.156,.052],[1.22,-.404,.85,.036,.026]],.38,s,true);
      // 分叉翼让出发动机通道，靠后两侧有独立的发动机舱和散热鳍。
      beam([[.506,.06,-.55,.026,.034],[.586,.045,.02,.136,.125],[.63,.05,.56,.17,.152],
        [.633,.044,.79,.122,.12]],.72,s);
      engine(s*.633,.044,.922,.175);
      beam([[.79,.10,.6,.061,.044],[1.15,.242,.841,.058,.032],[1.325,.33,.928,.034,.016]],1.22,s,true);
      beam([[.325,-.094,.421,.03,.018],[.713,-.121,.645,.028,.018],[.989,-.262,.76,.022,.022]],1.12,s,true);
      beam([[.566,.14,-.11,.044,.054],[.69,.26,.17,.061,.15],[.895,.495,.58,.035,.158],
        [.975,.651,.692,.019,.03]],.46,s);
      beam([[.154,-.063,-1.03,.012,.012],[.324,-.126,-.06,.074,.059],[.39,-.14,.38,.05,.062]],.65,s);
      beam([[.19,.09,-.43,.012,.015],[.295,.205,.13,.073,.066],[.29,.193,.52,.049,.063]],.78,s);
      for (let i=0;i<4;i++) {
        const x=.315+i*.054;
        beam([[x,.138-i*.008,.11,.016,.018],[x,.15-i*.006,.48,.016,.027]],i===0 ? 1.17 : .48,s);
      }
    }
  }

  function sentinel(face) {
    // 三组弧形装甲环绕悬浮内核。前后两圈错开，侧面仍能看到肋条和独立的驱动段。
    const axis = (x,y,z) => [x,y,z];
    shell(face, [[0,.455,2],[.073,.427,1.26],[.135,.373,.18],[.169,.353,1.43],[.21,.31,.39],[.32,.18,.95],
      [.352,.045,1.3],[.352,-.045,.21],[.285,-.235,.5],[0,-.42]],10,axis);
    const step = Math.PI/12;
    for (let i=0;i<24;i++) {
      const a=i*step;
      if (i%8 === 7) continue;
      const peak = i%8 === 2;
      shell(face, [[.618,-.16,1.13],[.618,.04,.26],[.672,.185,.7],[.796,.224,.96],
        [peak ? 1.17 : .966,peak ? .14 : .087,.25],[.965,-.09,.4],[.8,-.231,.19]],
        2,axis,a,step*.96);
      shell(face, [[.68,.186,.18],[.736,.249,peak?1.48:.47],[.807,.257,.83],
        [.905,.14,.16]],2,axis,a+.014,step*.81);
      shell(face, [[.517,.015,.32],[.52,.108,1.24],[.558,.093,.35],[.563,-.06,.17]],
        2,axis,a-.21,step*.978);
    }
  }

  // 每个机体切面保留重心与重心坐标，既能描边也能独立解体。
  function hull(kind) {
    const xyz = [], bary = [], facets = [];
    function face(tone, a, b, c) {
      xyz.push(...a, ...b, ...c);
      bary.push(1,0,0, 0,1,0, 0,0,1);
      const middle = a.map((v, i) => (v + b[i] + c[i]) / 3);
      for (let i = 0; i < 3; i++) facets.push(...middle, tone);
    }
    if (kind === 'saucer') saucer(face);
    else if (kind === 'cruiser') cruiser(face);
    else if (kind === 'sentinel') sentinel(face);
    else if (kind === 'droplet') {
      // 圆头朝局部负 Z，沿轴线收成尖尾。两端加密截面，侧视也保留光顺的轮廓。
      const profile = Array.from({ length: 25 }, (_, i) => {
        const u = .5 - .5 * Math.cos(i * Math.PI / 24);
        return [1.56 * Math.sqrt(u) * (1 - u), 2.6 * u - 1.3, .5];
      });
      shell(face, profile, 32, (x, y, z) => [x, y, z]);
    }
    else for (const side of [-1, 1]) {
      const v = (x, y, z) => [side * x, y, z];
      const nose = v(0,.025,-1), crown = v(0,.17,-.33), keel = v(0,-.12,.28);
      const root = v(.16,.03,-.45), fin = v(.23,.07,.49), mid = v(0,.08,.39);
      const tip = v(.92,.04,.17), edge = v(.84,.085,.52), fold = v(.5,.02,.18);
      face(.24, root, tip, fold);
      face(.53, tip, edge, fold);
      face(.08, root, fold, fin);
      face(.42, edge, fin, fold);
      face(.32, nose, root, crown);
      face(.14, nose, root, keel);
      face(.48, crown, mid, root);
      face(.26, root, mid, fin);
      face(.12, root, fin, keel);
      face(.32, fin, mid, keel);
      const top = v(.38,.39,.66), rear = v(.18,.025,.71);
      face(.25, v(.15,.05,.1), top, rear);
      face(.66, v(.15,.05,.1), v(.31,.39,.48), top);
      face(.11, fin, rear, v(.57,.085,.68));
      face(.83, v(.04,.035,.53), v(.18,.035,.53), v(.11,-.058,.56));
      if (kind === 'elite') {
        face(.72, tip, edge, v(.96,.27,.49));
        face(.80, v(.12,.07,-.53), v(.5,.06,-.34), root);
      }
    }
    const shape = new T.BufferGeometry();
    shape.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
    shape.setAttribute('bary', new T.Float32BufferAttribute(bary, 3));
    shape.setAttribute('facet', new T.Float32BufferAttribute(facets, 4));
    if (kind === 'droplet') {
      // 解体需要每个三角形独立存点，用轮廓导数求光滑法线，接缝处不会出现棱角。
      const normals = new T.Float32BufferAttribute(new Float32Array(xyz.length), 3);
      const n = new T.Vector3();
      for (let i = 0; i < xyz.length; i += 3) {
        const u = (xyz[i + 2] + 1.3) / 2.6;
        n.set(xyz[i], xyz[i + 1], u === 1 ? 1 : .468 * (1 - u) * (3 * u - 1)).normalize();
        normals.setXYZ(i / 3, n.x, n.y, n.z);
      }
      shape.setAttribute('normal', normals);
    } else shape.computeVertexNormals();
    return shape;
  }

  function projection() {
    return new T.ShaderMaterial({
      transparent: true, depthWrite: false, side: T.DoubleSide, forceSinglePass: true, toneMapped: false,
      extensions: { derivatives: true },
      uniforms: { clock: { value: 0 }, flash: { value: 0 }, breakup: { value: 0 }, ship: { value: 0 }, charge: { value: 0 }, reveal: { value: 0 } },
      vertexShader: `
        attribute vec3 bary;
        attribute vec4 facet;
        uniform float clock, flash, breakup, ship, reveal;
        varying float passFade;
        varying vec3 outline, surface, local;
        varying vec4 signal;
        void main() {
          float seed = fract(dot(facet.xyz, vec3(81.2, 46.3, 13.1)));
          float split = smoothstep(.14 + .13 * seed, .93, breakup);
          vec3 p = mix(position, facet.xyz, split * .94);
          p += split * (facet.xyz * 1.4 + vec3(sin(seed*31.), seed*2.4-1., cos(seed*23.)));
          outline = bary;
          local = position;
          vec3 n = normal;
          if (ship == 3. && facet.w > 0. && dot(facet.xy,facet.xy) > .25) {
            float a = clock * 1.6;
            mat2 spin = mat2(cos(a),-sin(a),sin(a),cos(a));
            p.xy = spin * p.xy;
            n.xy = spin * n.xy;
          }
          #ifdef USE_INSTANCING
            p = (instanceMatrix * vec4(p,1.)).xyz;
            n = mat3(instanceMatrix) * n;
          #endif
          surface = normalize(normalMatrix * n);
          signal = vec4(position.y + position.z * .22, facet.w, seed, split);
          // 用已录制的闪光强度驱动回弹和分层错位，回放倒带时不依赖实际帧率。
          if (flash > 0. && facet.w >= 0.) {
            float kick = flash * cos((1. - flash) * 6.);
            p.xy *= vec2(1. + .11 * kick, 1. - .23 * kick);
            p.x += flash * (.1 * sin(floor(facet.y * 15.) * 2.4) + .11 * (seed - .5));
          }
          // 掠过机位前按投影视角淡出，避免玩家从投影内部穿过时画面被完全遮挡。
          #ifdef USE_INSTANCING
            // 批量绘制的原点靠近座机，淡出距离应从每枚水滴各自的中心算起。
            float depth = -(modelViewMatrix * instanceMatrix[3]).z;
          #else
            float depth = -modelViewMatrix[3].z / max(.01, length(modelViewMatrix[0].xyz));
          #endif
          passFade = reveal * smoothstep(1.65, 3.6, depth / (ship == 2. ? 1.38 : 1.));
          vec4 eye = modelViewMatrix * vec4(p, 1.);
          if (ship > 3.5) local = eye.xyz;
          gl_Position = projectionMatrix * eye;
        }`,
      fragmentShader: `
        uniform float clock, flash, breakup, ship, charge;
        varying float passFade;
        varying vec3 outline, surface, local;
        varying vec4 signal;
        void main() {
          vec3 d = outline / max(fwidth(outline), vec3(.0001));
          float border = min(min(d.x,d.y),d.z);
          float rim = 1. - smoothstep(.22, .93, border);
          vec3 color;
          float opacity = 1.;
          if (ship > 3.5) {
            // 镜面采样程序化的深空与地平线。反射方向转回世界坐标，翻滚时高光不会粘在镜头上。
            vec3 n = normalize(surface);
            vec3 ray = normalize(local);
            vec3 sky = (vec4(reflect(ray,n),0.) * viewMatrix).xyz;
            float rimLight = pow(1.-min(1.,abs(dot(n,ray))), 3.);
            float horizon = sky.y + .36;
            float band = dot(sky,vec3(.37,.57,-.73)) + .12;
            float sun = clamp(dot(sky,vec3(-.66,.69,.30)),0.,1.);
            color = vec3(.002,.004,.009) + vec3(.13,.18,.27)*pow(max(0.,sky.y),4.);
            color += vec3(.16,.38,.62)*exp(-abs(horizon)*10.);
            color += vec3(.65,.92,1.)*exp(-abs(horizon)*86.);
            color += vec3(.24,.31,.37)*smoothstep(.03,.56,-horizon);
            color += vec3(.70,.84,1.)*(.85*exp(-abs(band)*7.) + 1.3*exp(-abs(band-.08)*45.));
            color *= .12+.88*smoothstep(.012,.14,abs(horizon-.19));
            color += vec3(.26,.41,.62)*exp(-abs(band+.18)*75.);
            color += vec3(.32,.22,.18)*exp(-abs(dot(sky,vec3(.65,.72,.24)) + .57)*35.);
            color += vec3(1.,.88,.67)*(pow(sun,12.)*.82 + pow(sun,96.)*4.);
            color += vec3(.6,.85,1.)*rimLight*rimLight;
          } else if (ship > .5) {
            // 合金用宽窄两组环境反射带和冷暖侧光分出切面。高亮集中在舷窗与喷管。
            vec3 n = surface.z < 0. ? -surface : surface;
            vec3 light = ship < 1.5 ? vec3(.02,.87,1.) : ship < 2.5 ? vec3(1.,.25,.026) : vec3(.72,.19,1.);
            vec3 alloy = ship < 1.5 ? vec3(.50,.64,.76) : ship < 2.5 ? vec3(.64,.55,.49) : vec3(.52,.49,.68);
            float tone = signal.y;
            float sun = max(0.,dot(n,vec3(-.52,.78,.35)));
            float lip = pow(1.-abs(n.z),3.);
            vec3 ref = reflect(vec3(0.,0.,-1.),n);
            float line = ref.y + .29*ref.x;
            float strip = smoothstep(.07,.15,line) * (1.-smoothstep(.15,.49,line));
            float edge = pow(max(0.,dot(n,vec3(.71,-.16,.68))),26.);
            float glint = pow(max(0.,dot(n,vec3(-.32,.48,.817))),40.);
            float pulse = .8 + .2*sin(clock*4.+signal.x*6.);
            color = vec3(.004,.008,.017) + alloy * tone*tone*(.08 + sun*.83);
            color += tone*(vec3(.28,.44,.65)*strip + vec3(.65,.82,1.)*lip*.58);
            color += vec3(.12,.18,.31)*tone*smoothstep(.6,.94,-line);
            color += vec3(1.,.87,.69)*glint*.85 + vec3(.36,.59,.96)*edge*.7;
            if (ship < 1.5) {
              float r = length(local.xz);
              if (local.y > .23 && r < .38) {
                color = color*.24 + vec3(.003,.016,.035) + light*(.23*lip+.13*strip);
                color += light*.55*exp(-abs(local.y-.255)*152.);
              } else if (r > .485 && abs(local.y) > .105) {
                // 只有像素足够时才显示细分缝，远处不会闪动成一圈噪点。
                float band = 1.-smoothstep(.006,.04,fwidth(r));
                float trim = 1.-smoothstep(.003,.014,abs(r-.745));
                float notch = 1.-smoothstep(.003,.018,abs(r-.586));
                color *= 1.-band*(trim*.78 + .6*notch);
                color += band*light*notch*step(tone,.41);
              }
              color += light * (.18*exp(-abs(local.y+.025)*24.) + .09*exp(-abs(local.y+.28)*21.));
            } else if (ship < 2.5) {
              vec2 lens = vec2(abs(local.x),local.y);
              float deck = abs(local.x) - .18*local.z;
              if (local.z < .58 && deck < .57 && local.y > .02) {
                float seam = abs(fract((local.z+.18*abs(local.x))*5.)-.5);
                color *= .54+.46*smoothstep(.0,.055,seam);
                if (local.y > .19 && abs(local.x)<.11 && local.z < -.1)
                  color = vec3(.006,.015,.035) + vec3(.14,.41,.58)*(.14+strip);
              }
              float nozzle = min(length(lens),length(lens-vec2(.633,.044))*1.66);
              color += light * exp(-nozzle*9.) * smoothstep(.45,.87,local.z) * pulse*1.8;
            } else {
              float r = length(local.xy);
              color += light * exp(-abs(r-.55)*15.) * .27;
              if (r < .42) color += light * exp(-r*6.) * 2.*pulse;
              if (r > .72) color *= .53+.47*smoothstep(.003,.023,abs(r-.84));
            }
            if (tone > 1.) color = mix(light*pulse,vec3(1.),smoothstep(1.2,2.,tone));
          } else {
            float scan = smoothstep(.2, 1., sin(gl_FragCoord.y * 1.92 - clock * 4.));
            float beam = 1. - smoothstep(.0,.065,abs(signal.x - fract(clock*.43) + .35));
            float tone = signal.y * signal.y;
            color = mix(vec3(.001,.012,.073),vec3(.012,.31,.76),tone);
            color += vec3(.02,.19,.37) * (scan * .5 + beam * .85);
            color = mix(color,vec3(.07,.8,1.),rim * .88);
            opacity = .9 + .1 * rim - .14 * scan;
          }
          if (charge > 0.) {
            float stripe = .5 + .5 * cos(15. * signal.x - charge * 23.);
            color = mix(color, vec3(1.,.048,.016), .38 + .35 * charge + .17 * stripe);
          }
          color = mix(color,vec3(.72,1.,1.),flash);
          color = mix(color,vec3(.1,.86,1.),signal.w);
          opacity *= 1.-smoothstep(.56,.95,breakup + signal.z*.12);
          if (passFade < .01) discard;
          gl_FragColor = vec4(color, opacity * passFade);
          #include <colorspace_fragment>
        }`
    });
  }

  // 十枚水滴先以四列三角阵掠入，再按列向两侧折转。用相同时钟采样机身、尾迹和回放。
  function dropPoint(out, slot, age) {
    const row = slot < 1 ? 0 : slot < 3 ? 1 : slot < 6 ? 2 : 3;
    const col = slot - row * (row + 2) / 2;
    const side = col < 0 || !slot ? -1 : 1;
    const far = Math.max(0, 2.3 - age);
    const dash = Math.max(0, age - 2.95 - row * .55);
    const turn = dash * dash / (.22 + dash);
    return out.set(3.35 * col + 2.7 * (2.5 - age) + 2.7 * far * far + side * 15 * turn,
      -3.5 + 1.45 * row + .16 * col + .5 * far + (row < 2 ? 3.6 : -3.8) * turn,
      -14 - 1.33 * row - 5.6 * far * far + (1.15 + .32 * col) * (age - 2.5) + 8.4 * turn);
  }

  // 脉冲、火花和冲击波共用动态缓冲，爆裂的发光层只追加一个面向镜头的四边形。
  function sparks(world, lead) {
    // 各机型的原始尺寸、缩放和中心各不相同。用主翼气流轨迹的前端贴住翼面。
    const raw = lead?.children[0];
    const mounts = [-1, 1].map((side, i) => {
      if (!raw) return new T.Vector3();
      const tracks = raw.userData.wingFlow?.filter(track => Math.sign(track[0].x) === side);
      const point = raw.userData.pulseOrigins?.[i] || tracks[1][0];
      return point.clone().multiply(raw.scale).add(raw.position);
    });
    const geometry = new T.BufferGeometry();
    const pos = new T.BufferAttribute(new Float32Array(1536 * 3), 3).setUsage(T.DynamicDrawUsage);
    const tint = new T.BufferAttribute(new Float32Array(1536 * 3), 3).setUsage(T.DynamicDrawUsage);
    const glow = new T.BufferAttribute(new Float32Array(1536 * 4), 4).setUsage(T.DynamicDrawUsage);
    geometry.setAttribute('position', pos);
    geometry.setAttribute('tint', tint);
    geometry.setAttribute('glow', glow);
    const mesh = new T.Mesh(geometry, new T.ShaderMaterial({
      transparent: true, depthWrite: false, side: T.DoubleSide, forceSinglePass: true, toneMapped: false,
      vertexShader: `
        attribute vec4 glow;
        attribute vec3 tint;
        varying vec4 burst;
        varying vec3 sparks;
        void main() {
          vec4 p = modelViewMatrix * vec4(position,1.);
          p.xy += glow.xy * min(glow.w,max(0.,-p.z*.42));
          // 只将命中光晕沿视线移至船壳前，透视尺寸和落点不变。
          if (glow.w > 0. && tint.x > -1.5) p.xyz *= max(.4, 1. + 1.6 / min(-.01, p.z));
          burst = glow;
          sparks = tint;
          gl_Position = projectionMatrix * p;
        }`,
      fragmentShader: `
        varying vec4 burst;
        varying vec3 sparks;
        float hash(vec2 p) {
          vec3 q = fract(vec3(p.xyx) * vec3(.1031,.1030,.0973));
          q += dot(q,q.yzx+33.33);
          return fract((q.x+q.y)*q.z);
        }
        float noise(vec2 p) {
          vec2 v = fract(p), i = floor(p);
          v = v*v*(3.-2.*v);
          return mix(mix(hash(i),hash(i+vec2(1,0)),v.x),mix(hash(i+vec2(0,1)),hash(i+1.),v.x),v.y);
        }
        void main() {
          gl_FragColor = vec4(sparks,1.);
          if (burst.w > 0.) {
            vec2 uv = burst.xy;
            float t = burst.z, r = length(uv);
            if (r > 1.) discard;
            if (sparks.x < -1.5) {
              vec3 rim = sparks.y > .5 ? vec3(1.,.58,.12) : vec3(.24,.86,1.);
              gl_FragColor = vec4(mix(rim,vec3(1.),1.-smoothstep(.0,.36,r)), (1.-t)*exp(-4.*r*r));
              return;
            }
            if (sparks.x < -.5) {
              float band = abs(r - .72);
              float ring = 1. - smoothstep(.004,.023,band);
              float echo = 1. - smoothstep(.002,.022,abs(r-.59));
              float core = exp(-r*6.) * (1.-t);
              gl_FragColor = vec4(1.,.25+.41*ring,.14,.76*ring+.31*echo+.26*exp(-band*19.) + core);
              return;
            }
            bool hot = sparks.x > .5;
            // 击碎先短暂聚光，随后外圈冲开，内层碎光稍晚消退。
            float phase = hot ? max(0., (t-.065)/.935) : t;
            float ring = .11 + .84 * (1.-(1.-phase)*(1.-phase));
            float edge = abs(r-ring);
            float wave = (1.-smoothstep(.004,.033,edge))*(1.-t);
            float aura = (1.-smoothstep(0.,.14,edge)) * .48 * (1.-t);
            float flare = exp(-abs(uv.y)*53.-abs(uv.x)*1.75-phase*9.) * (2.2 + sparks.y);
            float rays = max(.0, 1.-min(abs(uv.x-.41*uv.y),abs(uv.x+.63*uv.y))*40.);
            flare += rays * (1.-smoothstep(0.,.68,r)) * max(0.,1.-phase*4.);
            float shape = r, textureDetail = .5;
            if (hot && r < .72) {
              vec2 c = uv * (12. - t*5.) - vec2(0.,t*3.);
              textureDetail = .62*noise(c) + .38*noise(c*2.8);
              shape += (textureDetail-.47)*.31;
            }
            float radius = hot ? .21 + .36*sqrt(phase) : .32;
            float fire = (1.-smoothstep(radius*.26,radius,shape))*(1.-smoothstep(.23,.91,t));
            float core = (1.-smoothstep(0.,radius*.86,shape))*(1.-smoothstep(.04,.65,t));
            vec3 ice = vec3(.07,.85,1.);
            vec3 heat = mix(vec3(1.,.03,.001),vec3(1.,.64,.075),fire*clamp(1.57-1.9*textureDetail,0.,1.));
            if (sparks.z > .5) heat = mix(vec3(.47,.025,1.),ice,clamp(fire*1.3-textureDetail*.54,0.,1.));
            vec3 color = hot ? mix(heat,vec3(1.,.79,.36),wave) : mix(ice,vec3(1.,.39,.015),wave);
            color = mix(color,vec3(1.,1.,.92),min(1.,core*1.85 + flare + wave*.46));
            gl_FragColor = vec4(color,min(1.,fire*1.37 + core + wave + aura + flare*1.5));
          }
          #include <colorspace_fragment>
        }`
    }));
    mesh.frustumCulled = false;
    mesh.renderOrder = 11;
    mesh.visible = false;
    world.add(mesh);
    const a = new T.Vector3(), b = new T.Vector3(), edge = new T.Vector3(), center = new T.Vector3();
    const offset = new T.Vector3();
    let cursor;
    function point(v, shift, color) {
      pos.setXYZ(cursor, v.x + edge.x * shift, v.y + edge.y * shift, v.z + edge.z * shift);
      glow.setXYZW(cursor, 0, 0, 0, 0);
      tint.setXYZ(cursor++, color.r, color.g, color.b);
    }
    function ribbon(width, color, end, tip = width) {
      point(a, width, color);
      point(a, -width, color);
      point(b, tip, end);
      point(b, tip, end);
      point(a, -width, color);
      point(b, -tip, end);
    }
    function halo(phase, size, type, heavy, alien) {
      for (let i = 0; i < 6; i++) {
        pos.setXYZ(cursor, center.x, center.y, center.z);
        tint.setXYZ(cursor, type, heavy ? 1 : 0, alien ? 1 : 0);
        glow.setXYZW(cursor++, i === 0 || i === 2 || i === 5 ? -1 : 1, i === 0 || i === 1 || i === 3 ? -1 : 1,
          phase, size);
      }
    }
    function draw(list, now, origin, planes, attitude, pass) {
      cursor = 0;
      mesh.position.copy(origin);
      if (pass) {
        // 尾迹从尖端出发，沿真实轨迹回采。转折处留下短暂的折线，暂停、倒带都跟随飞行时间。
        const age = now - pass.start;
        const fade = T.MathUtils.smoothstep(age, .6, 1.6) * (1 - T.MathUtils.smoothstep(age, 5.35, 6.3));
        offset.subVectors(pass.anchor, origin);
        offset.addScaledVector(pass.axis, -offset.dot(pass.axis));
        for (let i = 0; i < 10; i++) {
          dropPoint(a, i, age);
          dropPoint(b, i, age + .012);
          const speed = b.distanceTo(a) / .012;
          const power = fade * (.32 + .68 * T.MathUtils.smoothstep(speed, 3, 15));
          if (power < .01) continue;
          center.subVectors(a, b).setLength(1.27);
          a.add(center).applyQuaternion(pass.basis).add(offset);
          for (let j = 1; j <= 8; j++) {
            dropPoint(b, i, age - j * .044).add(center).applyQuaternion(pass.basis).add(offset);
            edge.crossVectors(a, b).normalize();
            const width = .036 * power;
            ribbon(width * (9 - j) / 8, palette[4], palette[4], width * (8 - j) / 8);
            a.copy(b);
          }
        }
      }
      // 模型在场景绘制时才更新。直接用本帧姿态定位，避免急滚时慢一帧。
      const scale = lead?.scale.x ?? .06;
      // 干扰从红色投影收束再向外扩散。与火花共用缓冲，回放随进度还原。
      for (const plane of planes) {
        const charge = plane.material.uniforms.charge.value;
        if (!plane.visible || !charge) continue;
        const wave = T.MathUtils.smoothstep(charge, .58, 1);
        center.subVectors(plane.position, origin).multiplyScalar(1 - .78 * wave);
        halo(charge, 1.38 - charge * .97 + wave * 2.8, -1);
      }
      for (const fx of list) {
        const { type, vector, x, y } = fx;
        const u = (now - fx.time) / fx.life;
        if (u < 0 || u >= 1) continue;
        if (type === 'burst' || type === 'hit') {
          center.subVectors(vector, origin).addScaledVector(fx.velocity, (now - fx.time) * (1 - .28 * u));
          const large = type === 'burst', count = large ? 41 : 11;
          const size = (large ? 2.65 : 1.05) * (fx.heavy ? 1.26 : 1);
          for (let i = 0; i < count; i++) {
            const angle = 2.4 * i + u * .17 + fx.time * 9, dx = Math.cos(angle), dy = Math.sin(angle);
            const spread = (i * .713) % 1;
            const r = size * (.52 + spread * .92) * Math.sqrt(u + .04);
            a.copy(center).addScaledVector(x, dx * r).addScaledVector(y, dy * r);
            b.lerpVectors(center, a, .25 + u * .58 + spread * .16);
            edge.copy(y).multiplyScalar(dx).addScaledVector(x, -dy);
            const streak = fx.alien ? 4 : i % 3;
            ribbon((large ? .048 : .029) * (1 - u), palette[streak], palette[2], 0);
          }
          halo(u, size, large ? 1 : 0, fx.heavy, fx.alien);
        } else if (type === 'link') {
          a.copy(fx.from);
          b.copy(vector);
          edge.crossVectors(a, b).normalize();
          ribbon(.06 * (1 - u), palette[6], palette[2]);
        } else if (type === 'missile') {
          center.copy(mounts[fx.side > 0 ? 1 : 0]).multiplyScalar(scale).applyQuaternion(attitude);
          halo(u, scale * .5, -2, true);
          for (let i = 0; i < 3; i++) {
            const curve = (v, f) => {
              const angle = i * 2.094 + f * 6.28;
              const radius = .82 * Math.sin(f * Math.PI);
              v.lerpVectors(center, vector, f).addScaledVector(x, Math.cos(angle) * radius)
                .addScaledVector(y, Math.sin(angle) * radius);
            };
            const head = .04 + .96 * Math.min(1, u * 1.35);
            let f = 0;
            curve(a, f);
            const step = (head - f) / 9;
            for (let j = 0; j < 9; j++) {
              curve(b, f += step);
              edge.crossVectors(a, b).normalize();
              const light = i === 1 ? palette[2] : palette[fx.tint];
              ribbon((j ? .009 + j * .004 : scale * .025) * (1 - u), light, j === 8 ? palette[2] : light);
              a.copy(b);
            }
          }
        } else {
          const crystal = fx.primary === 'prism', stream = fx.primary === 'stream';
          for (let side = -1; side <= 1; side += 2) {
            if (fx.primary === 'echo' && side !== fx.side) continue;
            // 窄尾迹贴住模型，亮芯沿同一条线前移。机动时只改变近端，保留发出时的方向。
            center.copy(mounts[side > 0 ? 1 : 0]).multiplyScalar(scale).applyQuaternion(attitude);
            halo(u, scale * (crystal ? .43 : .30), -2, fx.primary === 'echo');
            edge.copy(x).addScaledVector(y, side * .45).normalize();
            // 近处透视放大明显，让亮芯先在翼边出现，再加快前移。
            const head = stream ? 1 : Math.min(1, .012 + u * (1.12 + u * 3.5));
            const width = (crystal ? .038 : .017) * (1 - u);
            a.copy(center);
            b.lerpVectors(center, vector, stream ? .12 : head * (.038 + .8 * u * u));
            ribbon(scale * (crystal ? .043 : .024) * (1 - u), palette[fx.tint], palette[fx.tint], width * .47);
            a.copy(b);
            b.lerpVectors(center, vector, head);
            ribbon(width * Math.min(1, .28 + head * 2), palette[fx.tint], palette[2], width * (.48 + head * 1.12));
          }
        }
      }
      mesh.visible = cursor > 0;
      if (!cursor) return;
      geometry.setDrawRange(0, cursor);
      pos.needsUpdate = tint.needsUpdate = glow.needsUpdate = true;
    }
    return { draw, clear() { mesh.removeFromParent(); geometry.dispose(); mesh.material.dispose(); } };
  }

  function create(world, lead) {
    const shapes = { plane: hull('plane') };
    const planes = [0, 1, 2].map(() => {
      const mesh = new T.Mesh(shapes.plane, projection());
      mesh.visible = false;
      mesh.renderOrder = 10;
      world.add(mesh);
      return mesh;
    });
    const fx = sparks(world, lead);
    const attitude = new T.Quaternion(), inverse = new T.Quaternion();
    const basis = new T.Quaternion(), delta = new T.Vector3(), origin = new T.Vector3(), anchor = new T.Vector3();
    let status, now, waveAt, nextWave, nextPulse, missileAt, held, pending, comboUntil;
    let pace, speed, pattern, lastSeen, pullUp, reloadAt = 0, refillAt = 0;
    let fleet, primary, special, pathAlien, frozenTime = 0;
    let effects = [];
    let started, nextCheck, protectedSince, aceHp;
    let seenDrops, formation, drops;
    const dropPos = new T.Vector3(), dropUp = new T.Vector3(0, 1, 0), dropPose = new T.Matrix4();

    // 观赏队独立于可锁定目标，只有首次抵达时才创建网格。十枚共用一次绘制。
    function drawDrops(pass, time, eye) {
      if (!pass) {
        if (drops) drops.visible = false;
        return;
      }
      if (!drops) {
        shapes.droplet = hull('droplet');
        drops = new T.InstancedMesh(shapes.droplet, projection(), 10);
        drops.material.uniforms.ship.value = ships.droplet;
        drops.material.depthWrite = true;
        drops.renderOrder = 10;
        drops.frustumCulled = false;
        drops.instanceMatrix.setUsage(T.DynamicDrawUsage);
        world.add(drops);
      }
      const age = time - pass.start;
      drops.visible = true;
      // 仅补偿玩家沿入场轴的航程，转头、侧飞和掉头时舰队不会跟着视角转。
      const travel = delta.subVectors(eye, pass.anchor).dot(pass.axis);
      drops.position.copy(pass.anchor).addScaledVector(pass.axis, travel);
      drops.quaternion.copy(pass.basis);
      drops.material.uniforms.reveal.value = T.MathUtils.smoothstep(age, .36, 1.2) * (1 - T.MathUtils.smoothstep(age, 5.35, 6.3));
      for (let i = 0; i < drops.count; i++) {
        dropPoint(dropPos, i, age);
        dropPoint(delta, i, age + .012);
        dropPose.lookAt(dropPos, delta, dropUp).setPosition(dropPos);
        drops.setMatrixAt(i, dropPose);
      }
      drops.instanceMatrix.needsUpdate = true;
    }

    function model(mesh, kind, elite) {
      const key = kind === 'plane' && elite ? 'elite' : kind;
      mesh.geometry = shapes[key] ||= hull(key);
      mesh.userData.kind = kind;
      mesh.userData.elite = elite;
      mesh.material.uniforms.ship.value = ships[kind] || 0;
      mesh.material.depthWrite = kind !== 'plane';
    }

    function wave(t) {
      if (!status.targets.length) {
        status.wave++;
        pattern = (status.wave - 1) % squads.length;
        planes.forEach((mesh, slot) => {
          const duel = status.mode === 'duel';
          if (duel && slot) return;
          const elite = duel || (pattern === 2 && slot === 0);
          const hp = duel ? 24 : elite ? 8 : 4;
          status.targets.push({ id: (status.wave - 1) * 3 + slot + 1, slot, position: mesh.position,
            elite, hp: duel ? aceHp : hp, maxHp: hp, selected: false, ready: false });
        });
      }
      waveAt = lastSeen = now;
      frozenTime = 0;
      // 只在相遇时读一次航向与速度。此后整队沿自己的世界航程飞行，玩家可以超越、掉头和离开。
      anchor.copy(t.position);
      basis.copy(t.quaternion);
      const cruise = Math.max(1, t.speed / 3.6 / t.metersPerUnit * pace);
      speed = cruise - Math.min(1.1, cruise * .29);
      pullUp = status.alien ? 0 : Math.max(0, -t.direction.y) * speed * .82;
      // 仅在新队入场时挑选编队，飞越银河边界时保留当前舰队。
      fleet = fleets[pattern === 0 && t.altitude >= 28000 ? 3 : pattern];
      pathAlien = status.alien;
      for (const target of status.targets) {
        const { slot, elite } = target;
        const mesh = planes[slot];
        target.alien = status.alien;
        target.crossAt = -Infinity;
        target.kind = status.alien ? fleet[slot + 1] : 'plane';
        target.pathKind = target.kind;
        target.changeAt = -Infinity;
        target.arriving = true;
        target.reveal = 0;
        model(mesh, target.kind, elite);
        mesh.userData.id = target.id;
        mesh.material.uniforms.reveal.value = 0;
        mesh.userData.burst = null;
        mesh.userData.impact = -Infinity;
        mesh.visible = true;
      }
    }

    function start(t, aircraft, mode = 'combat') {
      started = t.time;
      seenDrops = false;
      formation = null;
      nextCheck = 8;
      protectedSince = 0;
      aceHp = 24;
      pace = window.AirshowFlight.speedProfile(aircraft, t.hasSpeedReference).pace;
      const kit = loadout(aircraft);
      primary = kit && primaries[kit.primary];
      special = kit && specials[kit.special];
      status = { targets: [], wave: 0, frozenUntil: 0 };
      if (kit) Object.assign(status, { mode, label: '靶机对抗', score: 0, done: false, success: false,
        remaining: 0, integrity: 100, target: null, kills: 0, combo: 0, bestCombo: 0, cleared: 0,
        ...kit, ammo: primary.stock, ammoMax: primary.stock, missiles: 3, missileMax: 3,
        guardedUntil: 0, surgeUntil: 0 });
      now = nextPulse = missileAt = nextWave = comboUntil = t.time;
      return update(t);
    }

    function effect(type, life, t, vector) {
      const item = { type, time: now, life, vector, x: new T.Vector3(1, 0, 0).applyQuaternion(t.quaternion),
        y: new T.Vector3(0, 1, 0).applyQuaternion(t.quaternion) };
      if (type === 'hit' || type === 'burst') {
        item.velocity = new T.Vector3(0, 0, -speed).applyQuaternion(basis);
        item.alien = status.alien;
      }
      effects.push(item);
      return item;
    }

    function strike(target, t, power, heavy = false) {
      target.hp = Math.max(0, target.hp - power);
      if (status.mode === 'duel') aceHp = target.hp;
      // 命中回执和选中框分开，延迟到达的重击仍然反馈在原来的投影上。
      status.hit = true;
      status.contact = target;
      status.heavy = heavy;
      const vector = target.position.clone();
      const visual = planes[target.slot].userData;
      visual.impact = now;
      if (target.hp) {
        effect('hit', heavy ? .29 : .19, t, vector).heavy = heavy;
        return;
      }
      // 立即停止判分，画面先保留投影，让亮芯爆裂带走分解后的碎面。
      visual.burst = effect('burst', .64, t, vector);
      visual.burst.heavy = status.heavy || target.elite;
      status.targets.splice(status.targets.indexOf(target), 1);
      // 领队消散后，只有一名僚机从侧面穿过空位。另一名留在原航迹上，仍需玩家转向追逐。
      if (!target.slot && status.targets.length === 2) status.targets[status.wave % 2].crossAt = now - frozenTime;
      status.kills++;
      status.combo++;
      comboUntil = now + 4;
      status.bestCombo = Math.max(status.combo, status.bestCombo);
      const points = (target.elite ? 450 : 150) + 50 * Math.min(status.combo - 1, 7);
      status.score += points;
      status.kill = { id: target.id, elite: target.elite, alien: target.alien, kind: target.kind,
        position: vector, points, combo: status.combo };
      if (!status.targets.length) {
        nextWave = now + 1.25;
        status.cleared++;
        status.supply = true;
        status.ammo = Math.min(status.ammoMax, status.ammo + status.ammoMax / 3);
        status.missiles = Math.min(status.missileMax, status.missiles + 1);
        reloadAt = 0;
        if (status.missiles === status.missileMax) refillAt = 0;
      }
    }

    function resolveSpecial(t) {
      const { target, chained } = pending;
      pending = null;
      strike(target, t, chained ? 2 : special.power, true);
      if (chained) return;
      // 星爆只削弱其他投影，连锁的第二次回响单独结算，避免一帧重叠两次得分。
      if (status.special === 'nova') {
        for (const unit of status.targets) {
          if (unit === target) continue;
          unit.hp = Math.max(1, unit.hp - 1);
          planes[unit.slot].userData.impact = now;
          effect('hit', .2, t, unit.position.clone());
        }
      } else if (status.special === 'link') {
        const next = status.targets.find(unit => unit !== target);
        if (next) {
          pending = { target: next, time: now + .17, chained: true };
          effect('link', .2, t, next.position.clone().sub(origin)).from = target.position.clone().sub(origin);
        }
      } else if (status.special === 'leech') {
        t.structure = Math.min(100, t.structure + 10);
      } else if (status.special === 'freeze') {
        status.frozenUntil = now + 2.2;
      } else if (status.special === 'surge') {
        status.surgeUntil = now + 2.2;
      }
    }

    function move(target, t) {
      const { slot, position, elite } = target;
      const mesh = planes[slot];
      const side = slot === 0 ? 0 : slot === 1 ? -1 : 1;
      const age = now - waveAt - frozenTime;
      const phase = age * .86 + slot * 2.5;
      const arrival = 1 - T.MathUtils.smoothstep(age, 0, 1.6);
      let x = side * 3.6 + Math.sin(phase) * .8;
      let y = -.22 + .54 * Math.sin(phase * .73);
      const disk = target.pathKind === 'saucer';
      const ring = target.pathKind === 'sentinel';
      if (pathAlien) {
        // 异星编队的两翼错开高度，哨卫环绕旗舰，飞碟上下跃动，星舰缓慢横移。
        if (ring && pattern === 2) {
          x = .65 * Math.sin(age * .57) + side * 4.85 * Math.cos(age * .69);
          y = .46 + side * 2.95 * Math.sin(age * .69);
        } else {
          x = side * 4.85 + (disk ? Math.sin(phase) : .65 * Math.sin(phase * .66));
          if (side) y += 1.1 + side * .55;
          if (ring) y += .68 * Math.sin(phase * 2);
          if (disk) y += .38 * Math.sin(phase * 2.2);
        }
      } else if (pattern === 1) {
        // 交叉队上下错开换位，王牌队的护航机向外侧分散。
        x = side * 4.2 * Math.cos(age * .62) + Math.sin(phase);
        y += side * 1.1 * Math.sin(age * .62);
      } else if (pattern === 2) {
        x = side * (3.6 + 1.4 * Math.sin(age * .75)) + Math.sin(phase * 1.6) * 1.6;
        y += Math.cos(phase) * .7;
      }
      // 单挑时横向急转与短暂平飞交替，重新接敌继承对手剩余耐久。
      if (status.mode === 'duel') {
        x = 3.2 * Math.sin(age * 1.35) * Math.cos(age * .48);
        y = 1.45 * Math.sin(age * 1.75);
      }
      const crossing = now - frozenTime - target.crossAt;
      if (crossing < 2.1) {
        const pass = T.MathUtils.smoothstep(crossing, .12, .86) * (1 - T.MathUtils.smoothstep(crossing, 1.19, 2.1));
        x += (side * (.94 - crossing) - x) * pass;
        y += (.38 - y) * pass;
      }
      // 首轮正面迎敌，后续换侧接近，给玩家转向追击的机会。
      if (status.mode && status.mode !== 'combat' && status.wave > 1) {
        const flank = status.wave % 2 ? -1 : 1;
        x += flank * (status.mode === 'duel' ? 3.8 : 6.2);
        y += 1.25 * Math.cos(age * .55);
      }
      // 保持实际尺寸，从远处汇入队形。接近过程与世界航迹连续，消除原来的原地放大。
      x += side * 2.4 * arrival;
      y += 1.8 * arrival;
      const closing = status.mode === 'duel' ? 3.8 * Math.sin(age * 1.15) : 0;
      const z = 9.5 + closing + slot * 1.75 + 20 * arrival + speed * (now - waveAt) + .42 * Math.sin(phase);
      position.set(x, y, -z).applyQuaternion(basis).add(anchor);
      mesh.quaternion.copy(basis);
      if (ring) {
        mesh.rotateY(.4 * Math.sin(phase * 1.7));
        mesh.rotateX(.28 * Math.cos(phase));
        mesh.rotateZ(age * .85);
      } else if (disk) {
        mesh.rotateZ(.3 * Math.sin(phase * 1.4));
        mesh.rotateX(.32 + .16 * Math.sin(phase));
        mesh.rotateY(age * 1.7);
      } else if (pathAlien) {
        mesh.rotateZ(.35 * Math.sin(phase * .9));
        mesh.rotateY(.27 * Math.cos(phase));
        mesh.rotateX(.35);
      } else {
        const ground = t.map && t.map !== 'airport' ? window.AirshowFreeMaps.height(t.map, position.x, position.z) : 0;
        // 俯冲途中相遇的队伍逐渐改平，连续追逐不会把靶机一路带向地面。
        position.y = Math.max(ground + 4.8, position.y + pullUp * age);
        mesh.rotateZ(.36 * Math.cos(phase));
        mesh.rotateY(.29 * Math.sin(phase * .8));
        mesh.rotateX(-.36);
      }
      if (crossing < 2.1) mesh.rotateZ(side * .53 * Math.sin(crossing * 3));
      mesh.scale.setScalar(elite ? 1.38 : 1);
      let reveal = T.MathUtils.smoothstep(age, 0, .8);
      const change = now - target.changeAt;
      if (change < .44) {
        // 跨越星空边界时保留原航迹，淡出后在同一位置切换外形，再重新显现。
        reveal *= change < .22 ? 1 - T.MathUtils.smoothstep(change, 0, .22)
          : T.MathUtils.smoothstep(change, .22, .44);
        if (change >= .22 && target.kind !== target.nextKind) {
          target.kind = target.nextKind;
          model(mesh, target.kind, elite);
        }
      } else if (target.nextKind && target.kind !== target.nextKind) {
        target.kind = target.nextKind;
        model(mesh, target.kind, elite);
      }
      target.reveal = mesh.material.uniforms.reveal.value = reveal;
      target.arriving = age < 1.6 || change < .44;
    }

    function mission() {
      const mode = status.mode;
      const elapsed = now - started;
      const limit = mode === 'escort' ? 40 : mode === 'survival' ? 60 : 45;
      status.remaining = Math.max(0, limit - elapsed);
      status.progress = 1 - status.remaining / limit;
      const clock = Math.ceil(status.remaining) + 's';
      if (mode === 'escort') {
        // 每段拦截单独结算，前一段的多余击落不抵扣后续威胁。
        status.escortHit = false;
        while (elapsed >= nextCheck && nextCheck <= limit) {
          if (status.kills === protectedSince) {
            status.integrity = Math.max(0, status.integrity - 25);
            status.escortHit = true;
          }
          protectedSince = status.kills;
          nextCheck += 8;
        }
        status.hint = status.kills > protectedSince ? '本轮已拦截' : Math.ceil(nextCheck - elapsed) + 's 内击落一架';
        status.objective = '运-20B ' + status.integrity + '% · ' + clock;
        status.done = !status.remaining || !status.integrity;
        status.success = status.done && status.integrity > 0;
      } else if (mode === 'survival') {
        status.hint = elapsed >= 40 ? '最终冲刺 · 加速反击' : '保持机体完整度';
        status.objective = '生存 ' + clock + ' · 击落 ' + status.kills + '/5';
        status.done = !status.remaining;
        status.success = status.done && status.kills >= 5;
      } else {
        status.hint = '追击王牌 · 注意变向';
        status.progress = 1 - aceHp / 24;
        status.objective = '王牌 ' + Math.ceil(aceHp / 24 * 100) + '% · ' + clock;
        status.done = !aceHp || !status.remaining;
        status.success = !aceHp;
      }
      if (status.success) status.score += 1000;
    }

    function update(t, inputs = {}) {
      if (status.done) return status;
      const alien = t.altitude >= alienAltitude;
      t.dropletPass = false;
      if (!alien) seenDrops = false;
      if (!primary && !alien) {
        if (formation) {
          formation = null;
          drawDrops(null);
          fx.draw(effects, t.time, t.position, planes, t.quaternion);
        }
        status.targets.length = 0;
        for (const mesh of planes) mesh.visible = false;
        return null;
      }
      frozenTime += Math.max(0, Math.min(t.time, status.frozenUntil) - now);
      now = t.time;
      origin.copy(t.position);
      attitude.copy(t.quaternion);
      status.fired = status.launched = status.hit = status.heavy = status.supply = false;
      status.kill = status.contact = null;
      status.solarAim = false;
      if (reloadAt && now >= reloadAt) {
        status.ammo = status.ammoMax;
        reloadAt = 0;
      }
      if (refillAt && now >= refillAt) {
        status.missiles++;
        refillAt = status.missiles < status.missileMax ? now + 6 : 0;
      }
      if (now >= comboUntil) status.combo = 0;
      effects = effects.filter(e => now - e.time < e.life);
      if (status.alien !== alien) {
        // 跨界保留存活目标的世界航迹、耐久和飞行时钟，仅平滑切换可见外形。
        status.alien = alien;
        status.label = alien ? '异星遭遇' : '靶机对抗';
        pending = null;
        for (const target of status.targets) {
          target.alien = alien;
          target.nextKind = alien ? fleet[target.slot + 1] : 'plane';
          target.changeAt = now;
        }
      }
      // 自由探索和靶机对抗各沿用原来的异星入口。只在首次抵达时截取一段和平的通场。
      if (!seenDrops && (status.mode === 'combat' || !primary) && t.altitude >= dropletAltitude && !t.returning) {
        seenDrops = true;
        formation = { start: now, anchor: origin.clone(), basis: attitude.clone(), axis: t.direction.clone() };
        status.targets.length = 0;
        status.threat = status.defense = pending = null;
        status.warning = status.active = false;
        status.hint = '';
        status.squad = '水滴舰队';
        effects.length = 0;
        for (const mesh of planes) {
          mesh.userData.departure = mesh.material.uniforms.reveal.value;
          mesh.material.uniforms.charge.value = 0;
        }
      }
      if (formation) {
        const age = now - formation.start;
        if (alien && age < 6.3) {
          // 收起前一队，停止计分、弹耗和反击。水滴本身始终不进目标列表。
          t.dropletPass = true;
          for (const mesh of planes) {
            mesh.material.uniforms.reveal.value = mesh.userData.departure * (1 - T.MathUtils.smoothstep(age, 0, .55));
            if (age >= .55) mesh.visible = false;
          }
          drawDrops(formation, now, origin);
          fx.draw(effects, now, origin, planes, attitude, formation);
          return primary ? status : null;
        }
        formation = null;
        drawDrops(null);
        for (const mesh of planes) mesh.visible = false;
        if (!primary) fx.draw(effects, now, origin, planes, attitude);
        nextWave = now + .6;
      }
      if (!status.targets.length && now >= nextWave) wave(t);
      status.squad = alien ? fleet?.[0] || '异星舰队' : squads[pattern];
      let selected, best = .72;
      // 仅自由探索有日核，水滴通场已在上方提前返回。
      status.solarAim = Boolean(primary && alien && t.sun && t.sun.burstAt === null &&
        t.altitude < 30500 && !t.returning && t.direction.dot(t.sun.axis) > .9936);
      for (const target of status.targets) {
        move(target, t);
        const range = delta.subVectors(target.position, origin).length();
        const center = range < 65 ? delta.normalize().dot(t.direction) : -1;
        if (center > .63) lastSeen = now;
        // 观光时只更新编队动作与材质，不选中目标，也不向飞行界面交出战斗任务。
        if (!primary) {
          planes[target.slot].material.uniforms.clock.value = now;
          continue;
        }
        target.ready = !status.solarAim && !target.arriving && center >= .992 && pending?.target !== target;
        target.selected = false;
        planes[target.slot].material.uniforms.charge.value = status.threat?.id === target.id ? status.threat.progress : 0;
        if (!status.solarAim && !target.arriving && center > best && pending?.target !== target) {
          best = center;
          selected = target;
        }
      }
      if (status.targets.length && !pending && now - lastSeen > 1.8) {
        // 离开本队后留出重新选方向的间隙，不把遗漏的靶机算作清队。
        status.targets.length = 0;
        planes.forEach(mesh => { mesh.visible = false; });
        nextWave = now + .6;
      }
      if (!primary) return null;
      // 新任务保留宽角追踪框，进入内圈才允许释放特殊能力。
      if (selected) {
        selected.selected = true;
        selected.locked = status.mode === 'combat' || best >= .971;
      }
      if (pending && now >= pending.time) resolveSpecial(t);
      if (!t.groundRoll && inputs.missile && !held && (selected?.locked || status.solarAim) && status.missiles && now >= missileAt) {
        missileAt = now + .7;
        status.missiles--;
        if (!refillAt) refillAt = now + 6;
        status.launched = true;
        if (selected) pending = { target: selected, time: now + .27 };
        if (status.special === 'ward') status.guardedUntil = now + 4.5;
        const spiral = effect('missile', .36, t, status.solarAim ? t.sun.axis.clone().multiplyScalar(45) : selected.position.clone().sub(origin));
        spiral.tint = special.tint;
        spiral.side = status.missiles % 2 ? 1 : -1;
      }
      held = Boolean(inputs.missile);
      if (!t.groundRoll && inputs.fire && status.ammo && !status.hit && !status.launched && now >= nextPulse) {
        status.fired = true;
        status.ammo--;
        if (!status.ammo) reloadAt = now + 1.6;
        const delay = status.primary === 'echo' && status.ammo % 2 ? .065 : primary.delay;
        const period = delay * (now < status.surgeUntil ? .68 : 1);
        nextPulse = Math.max(now + period * .68, nextPulse + period);
        const pulse = effect('pulse', .13, t, selected?.ready ? selected.position.clone().sub(origin) : t.direction.clone().multiplyScalar(status.solarAim ? 55 : 14));
        pulse.tint = primary.tint;
        pulse.primary = status.primary;
        pulse.side = status.ammo % 2 ? -1 : 1;
        if (selected?.ready) strike(selected, t, primary.power);
      }
      for (const mesh of planes) {
        if (!mesh.visible) continue;
        const { burst, impact } = mesh.userData;
        const uniforms = mesh.material.uniforms;
        uniforms.clock.value = now;
        uniforms.flash.value = Math.max(0, 1 - (now - impact) * 10);
        uniforms.breakup.value = 0;
        if (burst) {
          uniforms.charge.value = 0;
          const u = (now - burst.time) / burst.life;
          mesh.position.copy(burst.vector).addScaledVector(burst.velocity, (now - burst.time) * (1 - .28 * u));
          uniforms.breakup.value = u;
          mesh.visible = u < .95;
        }
      }
      fx.draw(effects, now, origin, planes, attitude);
      status.active = status.targets.some(item => item.ready);
      status.progress = 1 - status.targets.length / 3;
      status.reload = Math.max(0, reloadAt - now);
      status.refill = Math.max(0, refillAt - now);
      status.missileCooldown = status.missiles ? Math.max(0, missileAt - now) : status.refill;
      if (status.mode === 'combat') {
        status.hint = status.squad + ' ' + status.wave + ' · 击落 ' + status.kills +
          (status.combo > 1 ? ' · ×' + status.combo : '');
      } else {
        mission();
        if (selected && !selected.locked && !status.kill) {
          delta.subVectors(selected.position, origin).applyQuaternion(inverse.copy(attitude).invert());
          const steer = Math.abs(delta.x) > Math.abs(delta.y) ? (delta.x > 0 ? '向右' : '向左') : (delta.y > 0 ? '抬头' : '低头');
          status.hint = steer + (status.mode === 'escort' ? ' · ' + status.hint : '追击 · 对准锁定');
        }
      }
      return status;
    }

    function capture() {
      return { combat: true, formation, time: now, origin: origin.clone(), attitude: attitude.clone(), effects: effects.slice(),
        units: planes.map(mesh => mesh.visible ? { id: mesh.userData.id, position: mesh.position.clone(), elite: mesh.userData.elite, kind: mesh.userData.kind,
          quaternion: mesh.quaternion.clone(), size: mesh.scale.x, flash: mesh.material.uniforms.flash.value,
          reveal: mesh.material.uniforms.reveal.value, charge: mesh.material.uniforms.charge.value, breakup: mesh.material.uniforms.breakup.value } : null) };
    }

    function showReplay(a, b, u) {
      const sample = u < .5 ? a : b;
      planes.forEach((mesh, i) => {
        const item = sample.units[i];
        mesh.visible = Boolean(item);
        if (!item) return;
        model(mesh, item.kind, item.elite);
        // 同一槽位会复用到下一队，只有目标身份相同才插值，避免把两队连成瞬移航迹。
        const l = a.units[i]?.id === item.id ? a.units[i] : item;
        const r = b.units[i]?.id === item.id ? b.units[i] : item;
        mesh.position.lerpVectors(l.position, r.position, u);
        mesh.quaternion.slerpQuaternions(l.quaternion, r.quaternion, u);
        mesh.scale.setScalar(T.MathUtils.lerp(l.size, r.size, u));
        const uniforms = mesh.material.uniforms;
        uniforms.clock.value = T.MathUtils.lerp(a.time, b.time, u);
        uniforms.flash.value = T.MathUtils.lerp(l.flash, r.flash, u);
        uniforms.reveal.value = T.MathUtils.lerp(l.reveal, r.reveal, u);
        uniforms.charge.value = T.MathUtils.lerp(l.charge, r.charge, u);
        uniforms.breakup.value = T.MathUtils.lerp(l.breakup, r.breakup, u);
      });
      // 两次采样之间新出现的光效按出生时间显示，避免回放跳过出发的前几帧。
      const active = a.effects.concat(b.effects.filter(fx => fx.time > a.time));
      const time = T.MathUtils.lerp(a.time, b.time, u);
      origin.lerpVectors(a.origin, b.origin, u);
      drawDrops(sample.formation, time, origin);
      fx.draw(active, time, origin, planes, attitude.slerpQuaternions(a.attitude, b.attitude, u), sample.formation);
    }

    function clear() {
      fx.clear();
      if (drops) {
        drops.removeFromParent();
        drops.dispose();
        drops.material.dispose();
      }
      Object.values(shapes).forEach(shape => shape.dispose());
      planes.forEach(mesh => {
        mesh.removeFromParent();
        mesh.material.dispose();
      });
    }
    return { start, update, capture, showReplay, clear };
  }

  const alienAltitude = 18000;
  const isBattle = mode => ['combat', 'escort', 'survival', 'duel'].includes(mode);
  window.AirshowFreeCombat = { create, alienAltitude, loadout, isBattle };
})();
