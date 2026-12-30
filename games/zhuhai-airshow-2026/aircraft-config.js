(() => {
  const sources = {
    airforce: {
      label: '珠海市人民政府 · 空军参展机型'
    },
    navy: {
      label: '新华社 · 海军参展机型与展示方式'
    },
    j35a: {
      label: '央视网 · 歼-35A 真机室内静态展出'
    },
    transports: {
      label: '新华社 · 运-20B、运油-20A 抵达珠海'
    },
    j10c: {
      label: '新华社 · 歼-10C 真机静态展出'
    },
    bayi: {
      label: '人民空军 · 八一飞行表演队抵达本届航展'
    },
    bayiAircraft: {
      label: '新华网 · 八一飞行表演队换装歼-10C'
    },
    russianKnights: {
      label: '珠海市人民政府 · 毛熊国“勇士”参演阵容'
    },
    uaeKnights: {
      label: '央视网 · 阿联酋“骑士”驾驶 L-15E 参演'
    },
    airforceStatic: {
      label: '央视网报道 · 歼-16D、空警-500A 静态展示'
    },
    h6k: {
      label: '央视网 · 轰-6K 静态展示'
    },
    wingLoong: {
      label: '澎湃新闻 · 航空工业发布翼龙-10B 抵珠消息'
    },
    ag600: {
      label: '央视新闻 · AG600 动态飞行与静态展示'
    },
    z9: {
      label: '民航局 · 直九系列介绍'
    },
    j50Under: {
      label: 'The War Zone · 公开试飞照片'
    },
    j50Side: {
      label: 'The Aviationist · 侧面试飞照片'
    }
  };

  // 只录入来源明确标注为本型号的数据。缺项使用空值，避免套用同系列的参数。
  const unpublished = {
    length: null, span: null, height: null, cruise: null, maxSpeed: null, lowAltitudeMaxSpeed: null,
    sourceLabel: null,
    note: '暂缺可核验的本型号尺寸和速度数据。'
  };
  const physicalReferences = {
    j16: {
      length: 21.95, span: 14.7, height: 6.36,
      sourceLabel: '新华网 · 歼-16 公开报道',
      note: '该报道用马赫数表示最高速度，未列对应飞行条件及 km/h 数值。'
    },
    kj600: {
      length: 18.14, span: 25, maxSpeed: 693,
      sourceLabel: '科普时报 · 空警-600 公开报道',
      note: '翼展为展开状态。机高、巡航速度及最高速度对应飞行条件未见于报道。'
    },
    su35s: {
      length: 21.9, span: 14.7, height: 5.9, lowAltitudeMaxSpeed: 1400,
      sourceLabel: '毛熊国勇士飞行表演队 · 苏-35S',
      note: '表演队资料列出高空最高速度 2.25 马赫、近地最高速度 1,400 km/h。'
    },
    su30sm: {
      length: 21.9, span: 14.7, height: 6.36, maxSpeed: 2125, lowAltitudeMaxSpeed: 1350,
      sourceLabel: '毛熊国勇士飞行表演队 · 苏-30SM',
      note: '最高速度为高空数据。表演队资料另列近地最高速度 1,350 km/h。'
    },
    h6k: {
      length: 34.8, span: 33, height: 10.36,
      sourceLabel: '新华网 · 轰-6K 公开尺寸',
      note: '报道列出机体尺寸，飞行速度待核验。'
    },
    ag600: {
      length: 38.9, span: 38.8, height: 11.7, cruise: 480,
      sourceLabel: '中航通飞华南 · AG600 产品介绍',
      note: '采用制造商 AG600 产品资料。480 km/h 为巡航速度。'
    },
    z9: {
      length: 13.46, span: 11.93, spanBasis: 'rotor', maxSpeed: 306,
      sourceLabel: '民航局 · 直九系列介绍',
      note: '机身长 11.44 米，旋翼直径 11.93 米，最高速度采用最大平飞速度。'
    },
    j50: {
      note: '公开试飞照片用于外形参考。尺寸、速度和飞行数据暂缺可核验资料。'
    }
  };

  // 手感系数和抬轮速度用于游戏调校，公开的尺寸和空速单独列在 physical 中。
  // rotationSpeed 为固定翼的游戏抬轮速度，单位 km/h；直升机从空中开始。
  const flightHandling = {
    j20a: { rotationSpeed: 190, turn: 1.00, roll: 1.00, response: 1.00, slowControl: .94, retention: 1.00,
      feel: '加力提速快，拉升有节奏，适合先拉开距离再做大幅度动作。' },
    j35a: { rotationSpeed: 182, turn: 1.04, roll: 1.05, response: 1.10, slowControl: .99, retention: .97,
      feel: '中速变向和回中迅速，连续调整姿态轻快。' },
    j16: { rotationSpeed: 205, turn: .94, roll: .88, response: .85, slowControl: .89, retention: 1.12,
      feel: '大角度机动启动稍慢，收油后仍能滑出较长一段距离。' },
    y20b: { rotationSpeed: 225, turn: .87, roll: .76, response: .66, slowControl: .82, retention: 1.26,
      feel: '滑跑较长，滚转需要提前输入，收油后保速明显。' },
    yy20a: { rotationSpeed: 235, turn: .83, roll: .70, response: .60, slowControl: .79, retention: 1.36,
      feel: '建立坡度和松杆收势都较慢，适合用小输入做长直线和平缓转弯。' },
    j10c: { rotationSpeed: 178, turn: 1.14, roll: 1.17, response: 1.20, slowControl: 1.06, retention: .87,
      feel: '俯仰和滚转起势很快，收油容易减速，适合紧凑的特技。' },
    j35: { rotationSpeed: 168, turn: 1.01, roll: .98, response: 1.04, slowControl: 1.15, retention: 1.06,
      feel: '低速仍能较快修正方向，滚转比歼-35A更柔和。' },
    j15t: { rotationSpeed: 187, turn: .95, roll: .84, response: .79, slowControl: 1.07, retention: 1.16,
      feel: '低速小幅修正有力，大幅滚转建立较慢，适合平稳进场。' },
    kj600: { rotationSpeed: 152, turn: .99, roll: .91, response: .90, slowControl: 1.02, retention: .92,
      feel: '抬轮门槛较低，减速后容易稳住航线，适合慢速盘旋。' },
    jl15: { rotationSpeed: 162, turn: 1.02, roll: 1.02, response: 1.02, slowControl: 1.04, retention: .92,
      feel: '小幅操作容易控制，拉杆和松杆的过渡平顺。' },
    z9: { turn: 1.09, roll: 1.02, response: 1.10, slowControl: 1.16, retention: .79,
      feel: '轻型机身转向轻快，松杆后收势快，适合沿海岸低速巡航。' },
    z20j: { turn: 1.06, roll: 1.00, response: 1.04, slowControl: 1.14, retention: .82,
      feel: '转向灵敏，慢速时适合反复小幅修正。' },
    z8c: { turn: .86, roll: .82, response: .77, slowControl: .99, retention: 1.16,
      feel: '大机身转动舒缓，收油后带有明显惯性，需提前摆正。' },
    z20f: { turn: .97, roll: .90, response: .91, slowControl: 1.08, retention: 1.02,
      feel: '低速修正细腻，滚转与收势介于直-20J和直-8C之间。' },
    su35s: { rotationSpeed: 191, turn: 1.16, roll: 1.08, response: 1.12, slowControl: 1.17, retention: 1.03,
      feel: '低速俯仰响应强，速度掉下来后依然容易抬头和变向。' },
    su30sm: { rotationSpeed: 198, turn: 1.02, roll: 1.01, response: .91, slowControl: 1.04, retention: 1.13,
      feel: '动作幅度充足，起势比苏-35S更缓，适合连续大回环。' },
    l15e: { rotationSpeed: 155, turn: 1.10, roll: 1.15, response: 1.16, slowControl: 1.09, retention: .87,
      feel: '轻盈跟杆，滚转干脆，适合快速切换表演动作。' },
    j16d: { rotationSpeed: 210, turn: .85, roll: .72, response: .72, slowControl: .86, retention: 1.18,
      feel: '大幅滚转比歼-16更慢，松杆后有更长的收势，平飞手感厚重。' },
    kj500a: { rotationSpeed: 172, turn: .92, roll: .78, response: .74, slowControl: .96, retention: 1.11,
      feel: '适合稳速通场，大幅换向需要比空警-600提前操作。' },
    h6k: { rotationSpeed: 219, turn: .87, roll: .74, response: .64, slowControl: .77, retention: 1.43,
      feel: '滚转舒缓，收油后保速突出，需留出较长的减速和转弯距离。' },
    wl10b: { rotationSpeed: 160, turn: .92, roll: .81, response: .87, slowControl: .92, retention: 1.21,
      feel: '长翼机身适合平稳巡航，收油保速，连续反向滚转会拖长。' },
    ag600: { rotationSpeed: 165, turn: .93, roll: .84, response: .79, slowControl: 1.05, retention: .97,
      feel: '水陆两栖。收轮后可在开阔水面平缓降落，放轮后可降落跑道。' },
    j50: { rotationSpeed: 196, turn: .99, roll: 1.12, response: 1.05, slowControl: .86, retention: 1.17,
      feel: '巡航时滚转响应直接，收油后保速明显。低速变向时需要提前修正。' }
  };

  // 公开资料用于描述机型状态，游戏飞行权限由 playable 决定。
  window.AirshowCatalog = {
    event: {
      date: '2026.12.07 — 12.13',
      venue: '熊猫国 · 广东珠海',
      checked: '2026-11-30'
    },
    categories: [
      { id: 'airforce', label: '熊猫国空军' },
      { id: 'navy', label: '熊猫国海军' },
      { id: 'teams', label: '国际飞行表演队' },
      { id: 'special', label: '无人机与特种飞机' },
      { id: 'large', label: '运输机与大型飞机' }
    ],
    aircraft: [
      {
        id: 'j20a', name: '歼-20A', code: 'J-20A', type: '隐身战斗机',
        country: '熊猫国', affiliation: '熊猫国空军', status: '飞行展示',
        sources: [sources.airforce], playable: true, role: 'jet', groups: ['airforce'],
        detail: '菱形机鼻后布置前置鸭翼和大三角翼，外倾双垂尾分列双发尾喷口两侧。',
        moves: ['大回环', '螺旋爬升', '连续滚转'],
        stats: { speed: 1450, acceleration: 93, agility: 89, g: 9, stability: 81, structure: 87, altitude: 96, aerobatics: 92 }
      },
      {
        id: 'j35a', name: '歼-35A', code: 'J-35A', type: '中型隐身多用途战斗机',
        country: '熊猫国', affiliation: '熊猫国空军', status: '飞行与静态展示',
        statusNote: '空军公布飞行展示，馆内另设真机静态展出。',
        sources: [sources.airforce, sources.j35a], playable: true, role: 'jet', groups: ['airforce'],
        detail: '单座双发，机身与梯形机翼平滑过渡，两侧进气口与后掠外倾双垂尾构成辨识特征。',
        moves: ['大回环', '连续滚转', 'S 形变向'],
        stats: { speed: 1340, acceleration: 88, agility: 94, g: 8.8, stability: 85, structure: 81, altitude: 89, aerobatics: 91 }
      },
      {
        id: 'j50', name: '歼-50', code: 'J-50 / J-XDS', type: '无尾试验机',
        country: '熊猫国', affiliation: '沈飞试验机', status: '试飞机型',
        statusNote: '歼-50 为公开影像报道中的暂称。游戏机模和操纵数据为演绎。',
        sources: [sources.j50Under, sources.j50Side], playable: true, role: 'jet', groups: ['airforce'],
        detail: '尖机鼻和低座舱向后过渡到翼身融合的无尾机体。Λ 形机翼后缘带折口，外翼可随输入转动，机尾是并列的扁平喷口。',
        moves: ['通场飞行', 'S 形变向', '连续滚转'],
        stats: { speed: 1410, acceleration: 90, agility: 83, g: 8.6, stability: 92, structure: 84, altitude: 88, aerobatics: 87 }
      },
      {
        id: 'j16', name: '歼-16', code: 'J-16', type: '重型多用途战斗机',
        country: '熊猫国', affiliation: '熊猫国空军', status: '飞行展示',
        sources: [sources.airforce], playable: true, role: 'jet', groups: ['airforce'],
        detail: '串列双座座舱拉长前机身，翼身融合的大边条衔接展开的后掠翼，机尾保留并列双发和双垂尾。',
        moves: ['通场飞行', '大回环', 'S 形变向'],
        stats: { speed: 1380, acceleration: 82, agility: 75, g: 8.6, stability: 84, structure: 94, altitude: 90, aerobatics: 76 }
      },
      {
        id: 'y20b', name: '运-20B', code: 'Y-20B', type: '大型运输机',
        country: '熊猫国', affiliation: '熊猫国空军', status: '飞行与静态展示',
        statusNote: '另有真机开放货舱供公众参观。',
        sources: [sources.airforce, sources.transports], playable: true, role: 'heavy', groups: ['airforce', 'large'],
        detail: '宽体货舱、后部装卸坡道和高置 T 形尾翼构成大型运输布局，四台大直径涡扇发动机吊挂在上单翼下。',
        moves: ['精确航线', '平缓盘旋', '通场飞行'],
        stats: { speed: 780, acceleration: 36, agility: 24, g: 2.5, stability: 96, structure: 91, altitude: 78, aerobatics: 23 }
      },
      {
        id: 'yy20a', name: '运油-20A', code: 'YY-20A', type: '大型空中加油机',
        country: '熊猫国', affiliation: '熊猫国空军', status: '飞行与静态展示',
        sources: [sources.airforce, sources.transports], playable: true, role: 'heavy', groups: ['airforce', 'large'],
        detail: '沿用运-20家族的宽体、上单翼、四发和 T 形尾翼，机翼下另设翼下加油吊舱。',
        moves: ['精确航线', '平缓盘旋', '通场飞行'],
        stats: { speed: 750, acceleration: 32, agility: 21, g: 2.3, stability: 98, structure: 87, altitude: 81, aerobatics: 19 }
      },
      {
        id: 'j10c', name: '歼-10C', code: 'J-10C', type: '多用途战斗机',
        country: '熊猫国', affiliation: '熊猫国空军 · 八一飞行表演队', status: '飞行与静态展示',
        statusNote: '模型默认采用蓝底红白条纹表演涂装。作战型真机静态展出，换装歼-10C的八一飞行表演队另行参演。',
        sources: [sources.j10c, sources.bayi, sources.bayiAircraft], playable: true, role: 'jet', groups: ['airforce'],
        detail: '近耦合鸭翼搭配大三角翼，单发、单垂尾，进气口位于机腹。',
        moves: ['爱心航迹', '五角星航迹', '连续滚转'],
        stats: { speed: 1250, acceleration: 87, agility: 97, g: 9.1, stability: 76, structure: 83, altitude: 85, aerobatics: 97 }
      },
      {
        id: 'j35', name: '歼-35', code: 'J-35', type: '舰载隐身战斗机',
        country: '熊猫国', affiliation: '熊猫国海军', status: '飞行展示',
        sources: [sources.navy], playable: true, role: 'jet', groups: ['navy'],
        detail: '隐身双发机身与外倾双垂尾之外，外翼折叠结构和舰载起落架体现上舰需求。',
        moves: ['精确航线', '大回环', 'S 形变向'],
        stats: { speed: 1290, acceleration: 84, agility: 90, g: 8.4, stability: 88, structure: 89, altitude: 86, aerobatics: 86 }
      },
      {
        id: 'j15t', name: '歼-15T', code: 'J-15T', type: '舰载战斗机',
        country: '熊猫国', affiliation: '熊猫国海军', status: '飞行与静态展示',
        sources: [sources.navy], playable: true, role: 'jet', groups: ['navy'],
        detail: '前置鸭翼配合可折叠外翼，尾部是双发、双垂尾和舰载拦阻钩，前起落架适配弹射起飞。',
        moves: ['通场飞行', '平缓盘旋', 'S 形变向'],
        stats: { speed: 1300, acceleration: 78, agility: 72, g: 8.2, stability: 87, structure: 96, altitude: 85, aerobatics: 72 }
      },
      {
        id: 'kj600', name: '空警-600', code: 'KJ-600', type: '舰载预警机',
        country: '熊猫国', affiliation: '熊猫国海军', status: '飞行展示',
        sources: [sources.navy], playable: true, role: 'heavy', groups: ['navy', 'special', 'large'],
        detail: '机背圆盘形雷达罩覆盖双涡桨上单翼，两侧大直径螺旋桨和多片垂尾勾勒出舰载预警机轮廓。',
        moves: ['精确航线', '平缓盘旋', '通场飞行'],
        stats: { speed: 590, acceleration: 34, agility: 35, g: 2.9, stability: 97, structure: 82, altitude: 73, aerobatics: 28 }
      },
      {
        id: 'jl15', name: '教-15', code: 'JL-15', type: '高级教练机',
        country: '熊猫国', affiliation: '熊猫国海军', status: '飞行展示',
        sources: [sources.navy], playable: true, role: 'trainer', groups: ['navy'],
        detail: '海军公布了参展型号。展机的外形与涂装尚缺可核验的同型号影像。',
        statusNote: '当前使用临时模型供游戏演习，外形待实拍核对。',
        moves: ['连续滚转', '大回环', '微笑航迹'],
        stats: { speed: 910, acceleration: 74, agility: 91, g: 8.3, stability: 88, structure: 78, altitude: 77, aerobatics: 91 }
      },
      {
        id: 'z20j', name: '直-20J', code: 'Z-20J', type: '舰载通用直升机',
        country: '熊猫国', affiliation: '熊猫国海军', status: '飞行展示',
        sources: [sources.navy], playable: true, role: 'heli', groups: ['navy'],
        detail: '五桨叶主旋翼覆盖宽敞的通用座舱，长尾梁末端配侧置尾桨。',
        moves: ['精确航线', '平缓盘旋', '通场飞行'],
        stats: { speed: 318, acceleration: 54, agility: 67, g: 2.7, stability: 92, structure: 76, altitude: 62, aerobatics: 46 }
      },
      {
        id: 'z8c', name: '直-8C', code: 'Z-8C', type: '大型舰载直升机',
        country: '熊猫国', affiliation: '熊猫国海军', status: '飞行展示',
        sources: [sources.navy], playable: true, role: 'heli', groups: ['navy', 'large'],
        detail: '大型机舱呈船形下腹，机背安装六桨叶主旋翼，机身两侧设外置凸舱。',
        moves: ['平缓盘旋', '通场飞行', '精确航线'],
        stats: { speed: 295, acceleration: 39, agility: 44, g: 2.4, stability: 95, structure: 83, altitude: 56, aerobatics: 32 }
      },
      {
        id: 'z20f', name: '直-20F', code: 'Z-20F', type: '舰载反潜直升机',
        country: '熊猫国', affiliation: '熊猫国海军', status: '静态展示',
        sources: [sources.navy], playable: true, role: 'heli', groups: ['navy', 'special'],
        detail: '五桨叶主旋翼与直-20系列通用布局相承，前机腹下的雷达罩区分其舰载反潜构型。',
        moves: ['精确航线', '平缓盘旋'],
        stats: { speed: 305, acceleration: 47, agility: 59, g: 2.6, stability: 93, structure: 80, altitude: 59, aerobatics: 38 }
      },
      {
        id: 'su35s', name: '苏-35S', code: 'Su-35S', type: '重型多用途战斗机',
        country: '毛熊国', affiliation: '毛熊国空天军 · 勇士', status: '飞行展示',
        statusNote: '珠海市人民政府公布表演队将携六架苏-35S、一架苏-30SM亮相。',
        sources: [sources.russianKnights], playable: true, role: 'jet', groups: ['teams'],
        detail: '单座、双发、双垂尾，长机身与宽大翼根相接，机模默认采用红白蓝表演队涂装。',
        moves: ['连续滚转', '眼镜蛇', '编队彩烟'],
        stats: { speed: 1430, acceleration: 92, agility: 96, g: 9.3, stability: 79, structure: 93, altitude: 92, aerobatics: 99 }
      },
      {
        id: 'su30sm', name: '苏-30SM', code: 'Su-30SM', type: '双座重型多用途战斗机',
        country: '毛熊国', affiliation: '毛熊国空天军 · 勇士', status: '飞行展示',
        statusNote: '本届公布阵容含一架苏-30SM。游戏可自由编排其他数量。',
        sources: [sources.russianKnights], playable: true, role: 'jet', groups: ['teams'],
        detail: '串列双座与进气口前方的鸭翼区分单座苏-35S，保留并列双发和双垂尾布局。',
        moves: ['大回环', 'S 形变向', '编队彩烟'],
        stats: { speed: 1310, acceleration: 85, agility: 87, g: 8.7, stability: 88, structure: 92, altitude: 88, aerobatics: 94 }
      },
      {
        id: 'l15e', name: 'L-15E', code: 'L-15E', type: '高级教练机',
        country: '阿联酋', affiliation: '阿联酋空军 · 骑士', status: '飞行展示',
        statusNote: '阿联酋表演队使用熊猫国研制的 L-15E。',
        sources: [sources.uaeKnights], playable: true, role: 'trainer', groups: ['teams'],
        detail: '流线形串列双座机身采用宽翼根、双发和单垂尾，机模采用骑士表演队黑金风格。',
        moves: ['编队彩烟', '爱心航迹', '连续滚转'],
        stats: { speed: 935, acceleration: 78, agility: 95, g: 8.9, stability: 86, structure: 79, altitude: 79, aerobatics: 96 }
      },
      {
        id: 'j16d', name: '歼-16D', code: 'J-16D', type: '电子战飞机',
        country: '熊猫国', affiliation: '熊猫国空军', status: '静态展示',
        sources: [sources.airforceStatic], playable: true, role: 'jet', groups: ['airforce', 'special'],
        detail: '沿用歼-16的串列双座、双发和双垂尾布局，左右翼尖各装一具辨识度高的吊舱。',
        moves: ['通场飞行', '平缓盘旋'],
        stats: { speed: 1180, acceleration: 73, agility: 65, g: 7.6, stability: 91, structure: 88, altitude: 83, aerobatics: 61 }
      },
      {
        id: 'kj500a', name: '空警-500A', code: 'KJ-500A', type: '预警机',
        country: '熊猫国', affiliation: '熊猫国空军', status: '静态展示',
        sources: [sources.airforceStatic], playable: true, role: 'heavy', groups: ['airforce', 'special', 'large'],
        detail: '四台涡桨发动机沿上单翼布置，机背装有圆盘形雷达罩，机首上方带有受油探管。',
        moves: ['精确航线', '平缓盘旋'],
        stats: { speed: 610, acceleration: 35, agility: 28, g: 2.7, stability: 97, structure: 86, altitude: 76, aerobatics: 20 }
      },
      {
        id: 'h6k', name: '轰-6K', code: 'H-6K', type: '中远程轰炸机',
        country: '熊猫国', affiliation: '熊猫国空军', status: '静态展示',
        sources: [sources.h6k], playable: true, role: 'heavy', groups: ['airforce', 'special', 'large'],
        detail: '细长机身与后掠中单翼相接，两台发动机靠近左右翼根，机尾采用单垂尾。',
        moves: ['通场飞行', '平缓盘旋'],
        stats: { speed: 835, acceleration: 33, agility: 22, g: 2.4, stability: 96, structure: 90, altitude: 82, aerobatics: 16 }
      },
      {
        id: 'wl10b', name: '翼龙-10B', code: 'Wing Loong-10B', type: '高空高速长航时无人机',
        country: '熊猫国', affiliation: '熊猫国航空工业集团', status: '展出形式待确认',
        statusNote: '已公布抵珠消息，具体展出形式待确认。游戏中开放飞行。',
        sources: [sources.wingLoong], playable: true, role: 'drone', groups: ['special'],
        detail: '修长机身、窄长机翼与 V 形尾翼构成无人机外廓，双喷气发动机布置于机身后部。',
        moves: ['精确航线', '平缓盘旋'],
        stats: { speed: 900, acceleration: 57, agility: 48, g: 4, stability: 94, structure: 71, altitude: 87, aerobatics: 39 }
      },
      {
        id: 'ag600', name: 'AG600', code: 'AG600', type: '大型水陆两栖飞机',
        country: '熊猫国', affiliation: '熊猫国航空工业集团', status: '飞行与静态展示',
        statusNote: '两架同台参展，分别进行静态展示与动态飞行演示。',
        sources: [sources.ag600], playable: true, role: 'heavy', groups: ['special', 'large'],
        detail: '船形机身配机翼浮筒与高置尾翼，四台涡桨发动机排列在上单翼前缘。',
        moves: ['通场飞行', '精确航线', '平缓盘旋'],
        stats: { speed: 540, acceleration: 29, agility: 31, g: 2.8, stability: 94, structure: 88, altitude: 65, aerobatics: 27 }
      },
      {
        id: 'z9', name: '直-9', code: 'Z-9', type: '轻型多用途直升机',
        country: '熊猫国', affiliation: '熊猫国航空工业集团', status: '扩展机型',
        statusNote: '游戏增补的通用构型，涂装参考直九系列执行警航、海上搜救和海洋监测任务时的配色。',
        sources: [sources.z9], playable: true, role: 'heli', groups: ['special'],
        detail: '四叶主旋翼下方是并列双发整流罩，尾桨藏在尾鳍的圆形涵道内。',
        moves: ['精确航线', '平缓盘旋', '通场飞行'],
        stats: { speed: 306, acceleration: 57, agility: 72, g: 2.6, stability: 90, structure: 70, altitude: 61, aerobatics: 44 }
      }
    ].map(item => ({ ...item, handling: flightHandling[item.id], physical: { ...unpublished, ...physicalReferences[item.id] } }))
  };
})();
