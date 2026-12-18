(() => {
  "use strict";

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const lerp = (a, b, t) => a + (b - a) * t;
  const mod = (n, m) => ((n % m) + m) % m;
  const escapeHTML = (value) =>
    String(value)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");

  const icon = (name, className = "icon") =>
    `<svg class="${className}" aria-hidden="true"><use href="#i-${name}"></use></svg>`;

  const destinationData = {
    earth: {
      name: "地球",
      sub: "太阳系第三行星",
      type: "planet",
      x: 0,
      y: 0,
      distanceLy: 0,
      categories: ["solar", "near", "rank"],
      aliases: "earth diqiu 蓝色星球",
      color: "#54a7ff",
    },
    sun: {
      name: "太阳",
      sub: "G2V 黄矮星",
      type: "star",
      x: 0,
      y: 132,
      distanceLy: 0.0000158,
      categories: ["solar", "bright", "rank"],
      aliases: "sun taiyang",
      color: "#ffd46a",
    },
    mars: {
      name: "火星",
      sub: "太阳系第四行星",
      type: "planet",
      x: -92,
      y: 72,
      distanceLy: 0.0000059,
      categories: ["solar", "rank"],
      aliases: "mars huoxing",
      color: "#ff7658",
    },
    jupiter: {
      name: "木星",
      sub: "太阳系最大行星",
      type: "planet",
      x: 164,
      y: 42,
      distanceLy: 0.000083,
      categories: ["solar"],
      aliases: "jupiter muxing",
      color: "#eab681",
    },
    proxima: {
      name: "比邻星",
      sub: "距太阳最近的恒星",
      type: "star",
      x: 201,
      y: -102,
      distanceLy: 4.24,
      categories: ["near", "rank"],
      aliases: "proxima bilingxing",
      color: "#ff8a64",
    },
    acen: {
      name: "半人马座α",
      sub: "南门二 · 三星系统",
      type: "star",
      x: 245,
      y: -154,
      distanceLy: 4.37,
      categories: ["near", "bright", "rank", "scifi"],
      aliases: "alpha centauri acen nanmen er",
      color: "#ffc46b",
      code: "AC-437",
    },
    barnard: {
      name: "巴纳德星",
      sub: "蛇夫座红矮星",
      type: "star",
      x: -42,
      y: -178,
      distanceLy: 5.96,
      categories: ["near", "rank"],
      aliases: "barnard banade",
      color: "#ff826f",
    },
    wolf: {
      name: "沃尔夫359",
      sub: "狮子座红矮星",
      type: "star",
      x: 118,
      y: 138,
      distanceLy: 7.86,
      categories: ["near"],
      aliases: "wolf 359 woerfu",
      color: "#ff796a",
    },
    sirius: {
      name: "天狼星",
      sub: "大犬座α · 蓝白主序星",
      type: "star",
      x: 280,
      y: 225,
      distanceLy: 8.6,
      categories: ["near", "bright", "rank", "scifi"],
      aliases: "sirius tianlang xing",
      color: "#a8d8ff",
    },
    tau: {
      name: "天苑四",
      sub: "波江座ε",
      type: "star",
      x: 134,
      y: 267,
      distanceLy: 10.5,
      categories: ["near"],
      aliases: "epsilon eridani tianyuan si",
      color: "#ffbd78",
      note: "距太阳10.5光年",
    },
    ross: {
      name: "罗斯248",
      sub: "仙女座红矮星",
      type: "star",
      x: -203,
      y: 207,
      distanceLy: 10.3,
      categories: ["near"],
      aliases: "ross 248 luosi",
      color: "#ff8671",
    },
    cyg61: {
      name: "天鹅座61",
      sub: "双星系统",
      type: "star",
      x: -268,
      y: 94,
      distanceLy: 11.4,
      categories: ["near"],
      aliases: "61 cygni tianeczuo",
      color: "#ffb078",
    },
    kapteyn: {
      name: "卡普坦星",
      sub: "绘架座高速星",
      type: "star",
      x: 262,
      y: 286,
      distanceLy: 12.8,
      categories: ["near"],
      aliases: "kapteyn kaputan",
      color: "#ff9e70",
    },
    gliese: {
      name: "格利泽581",
      sub: "天秤座红矮星",
      type: "star",
      x: -160,
      y: -280,
      distanceLy: 20.4,
      categories: ["near", "exoplanet"],
      aliases: "gliese 581 gelize",
      color: "#ff8b68",
    },
    trappist: {
      name: "TRAPPIST-1",
      sub: "七行星系统",
      type: "planet",
      x: -342,
      y: 246,
      distanceLy: 40.7,
      categories: ["near", "exoplanet"],
      aliases: "trappist 特拉普斯特",
      color: "#ff9977",
    },
    arcturus: {
      name: "大角星",
      sub: "牧夫座α · 橙巨星",
      type: "star",
      x: -306,
      y: -84,
      distanceLy: 36.7,
      categories: ["near", "bright"],
      aliases: "arcturus dajiao xing",
      color: "#ffac60",
    },
    vega: {
      name: "织女星",
      sub: "天琴座α",
      type: "star",
      x: -380,
      y: -230,
      distanceLy: 25,
      categories: ["bright"],
      aliases: "vega zhinv xing",
      color: "#c1e2ff",
    },
    betelgeuse: {
      name: "参宿四",
      sub: "猎户座红超巨星",
      type: "star",
      x: 410,
      y: -310,
      distanceLy: 548,
      categories: ["bright"],
      aliases: "betelgeuse shenxiu si",
      color: "#ff7455",
    },
    m42: {
      name: "猎户座大星云",
      sub: "M42 · 恒星育婴室",
      type: "nebula",
      x: 354,
      y: -238,
      distanceLy: 1344,
      categories: ["nebula", "rank", "scifi"],
      aliases: "m42 orion nebula liehuzuo",
      color: "#b67cff",
    },
    pleiades: {
      name: "昴星团",
      sub: "M45 · 疏散星团",
      type: "cluster",
      x: 430,
      y: 44,
      distanceLy: 444,
      categories: ["cluster", "nebula"],
      aliases: "m45 pleiades maoxingtuan",
      color: "#83c9ff",
    },
    sgra: {
      name: "人马座A*",
      sub: "银河系中心超大质量黑洞",
      type: "blackhole",
      x: -476,
      y: 38,
      distanceLy: 26000,
      categories: ["blackhole", "rank", "scifi"],
      aliases: "sagittarius a sgra renuma",
      color: "#f2c56c",
    },
    cygnusx1: {
      name: "天鹅座X-1",
      sub: "黑洞双星系统",
      type: "blackhole",
      x: -442,
      y: -250,
      distanceLy: 7240,
      categories: ["blackhole"],
      aliases: "cygnus x1 tianeczuo",
      color: "#efc879",
    },
    trisolaris: {
      name: "三体行星",
      sub: "半人马座三合星世界",
      type: "planet",
      x: -146,
      y: 340,
      distanceLy: 4.22,
      categories: ["scifi", "rank", "near"],
      aliases: "trisolaris santixingxing",
      color: "#ff9771",
      source: "《三体》",
      code: "TS-422",
    },
    gargantua: {
      name: "卡冈图雅",
      sub: "星际穿越 · 超大质量黑洞",
      type: "blackhole",
      x: 472,
      y: 124,
      distanceLy: 1000000000,
      categories: ["scifi", "easteregg", "blackhole"],
      aliases: "gargantua kagangtuya",
      color: "#f7d07d",
      source: "《星际穿越》",
    },
    dx3906: {
      name: "DX3906",
      sub: "三体宇宙 · 宜居行星系",
      type: "planet",
      x: 72,
      y: 392,
      distanceLy: 286.5,
      categories: ["scifi", "easteregg"],
      aliases: "dx3906",
      color: "#68b6ff",
      source: "《三体》",
    },
    m31: {
      name: "仙女座星系",
      sub: "M31 · 本星系群最大旋涡星系",
      type: "galaxy",
      x: 8,
      y: -420,
      distanceLy: 2540000,
      categories: ["galaxy", "arm"],
      aliases: "m31 andromeda xiannvzuo",
      color: "#a7c7ff",
    },
  };

  const hotDestinations = [
    "acen",
    "sgra",
    "m42",
    "mars",
    "trisolaris",
    "sirius",
    "gargantua",
    "m31",
    "trappist",
  ];

  const nearbyConnections = [
    ["earth", "sun"],
    ["earth", "mars"],
    ["earth", "acen"],
    ["acen", "proxima"],
    ["earth", "barnard"],
    ["earth", "sirius"],
    ["sirius", "tau"],
    ["earth", "tau"],
    ["earth", "ross"],
    ["earth", "wolf"],
    ["earth", "cyg61"],
    ["earth", "kapteyn"],
    ["earth", "gliese"],
    ["cyg61", "gliese"],
    ["acen", "m42"],
    ["proxima", "trisolaris"],
    ["tau", "sirius"],
    ["earth", "arcturus"],
    ["vega", "sirius"],
    ["betelgeuse", "m42"],
    ["sgra", "gargantua"],
  ];

  const vehicles = [
    {
      id: "warp",
      name: "曲率飞船",
      short: "曲率",
      speedText: "1.00c",
      speedC: 1,
      icon: "rocket",
      description: "经典航线首选，稳定且符合本航道限速",
      shipTime: "2小时30分",
    },
    {
      id: "fusion",
      name: "核聚变飞船",
      short: "核动力",
      speedText: "0.12c",
      speedC: 0.12,
      icon: "rocket",
      description: "燃料充足，适合慢速观光与货运",
      shipTime: "约2天",
    },
    {
      id: "antimatter",
      name: "反物质飞船",
      short: "反物质",
      speedText: "0.35c",
      speedC: 0.35,
      icon: "rocket",
      description: "高能推进，可显著缩短恒星际航程",
      shipTime: "约18小时",
    },
    {
      id: "sail",
      name: "太阳帆飞船",
      short: "太阳帆",
      speedText: "0.06c",
      speedC: 0.06,
      icon: "saucer",
      description: "借星风持续加速，能耗低但通行规则较多",
      shipTime: "约9天",
    },
    {
      id: "wormhole",
      name: "虫洞穿梭舰",
      short: "虫洞舰",
      speedText: "1.80c",
      speedC: 1.8,
      icon: "rocket",
      description: "只能沿已开放虫洞航道航行，出生点不固定",
      shipTime: "约47分钟",
    },
    {
      id: "ark",
      name: "世代方舟",
      short: "方舟",
      speedText: "0.012c",
      speedC: 0.012,
      icon: "saucer",
      description: "超长航程载具，适合远距离殖民地迁航",
      shipTime: "约17天",
    },
  ];

  const modes = {
    drive: { name: "驾船", title: "驾船导航", ai: "AI 航路规划" },
    taxi: { name: "搭飞船", title: "搭飞船行程", ai: "AI 派船调度" },
    carpool: { name: "顺风船", title: "顺风船行程", ai: "AI 同路匹配" },
    transit: { name: "公共航行", title: "公共航行", ai: "AI 换乘规划" },
  };

  const hazards = [
    {
      severity: 1,
      title: "前方有等离子体风暴",
      description: "通讯可能短暂中断，防护罩已进入低功率预热状态。",
      action: "开启防护",
      voice: "深空预警，前方有低等级等离子体风暴，通讯可能短暂中断。",
      clip: "hazard_plasma",
    },
    {
      severity: 1,
      title: "引力透镜扰动",
      description: "航道出现轻微空间弯曲，导航系统正在自动校准。",
      action: "校准航线",
      voice: "深空预警，前方引力透镜扰动，导航系统正在自动校准。",
      clip: "hazard_gravity",
    },
    {
      severity: 1,
      title: "太阳风粒子密度升高",
      description: "船体外层电荷上升，建议缩短通讯间隔。",
      action: "调整船体",
      voice: "深空预警，太阳风粒子密度升高，请注意船体电荷。",
      clip: "hazard_solar_wind",
    },
    {
      severity: 2,
      title: "前方有陨石群",
      description: "检测到高密度碎石带，自动驾驶建议减速并保持当前航道。",
      action: "启动偏转",
      voice: "深空预警，前方有中等级陨石群，自动驾驶建议减速并保持当前航道。",
      clip: "hazard_meteor",
    },
    {
      severity: 2,
      title: "高辐射带接近",
      description: "前方存在脉冲星辐射带，建议立即开启全船辐射防护。",
      action: "开启护盾",
      voice: "深空预警，前方高辐射带，建议立即开启全船辐射防护。",
      clip: "hazard_radiation",
    },
    {
      severity: 2,
      title: "暗物质湍流",
      description: "附近引力场不稳定，飞船姿态可能出现短暂漂移。",
      action: "稳定姿态",
      voice: "深空预警，前方暗物质湍流，飞船姿态可能出现短暂漂移。",
      clip: "hazard_dark_matter",
    },
    {
      severity: 2,
      title: "星际碎片密集区",
      description: "检测到航道两侧有高速碎片，将继续沿主航道通行。",
      action: "保持航道",
      voice: "深空预警，前方星际碎片密集区，请保持主航道。",
      clip: "hazard_debris",
    },
    {
      severity: 3,
      title: "伽马射线暴",
      description: "高能射线暴正在扫过前方航道，请立即进入防护舱并启动紧急规避。",
      action: "紧急规避",
      voice: "严重警告，前方探测到伽马射线暴，请立即进入防护舱并启动紧急规避。",
      clip: "hazard_gamma",
    },
    {
      severity: 3,
      title: "磁星耀发",
      description: "磁星磁场强度骤增，电子设备可能失效，导航即将切换至惯性模式。",
      action: "切换惯性导航",
      voice: "严重警告，前方磁星耀发，电子设备可能失效，请立即采取避险措施。",
      clip: "hazard_magnetar",
    },
    {
      severity: 3,
      title: "微黑洞潮汐区",
      description: "航道前方出现强潮汐力，飞船需立即拉开安全距离。",
      action: "立即规避",
      voice: "严重警告，前方微黑洞潮汐区，请立即规避。",
      clip: "hazard_black_hole",
    },
  ];

  const warningNames = ["低", "中", "高"];
  const warningClass = ["low", "medium", "high"];

  const SETTINGS_KEY = "starroutex-replica-settings-v1";
  const IDENTITY_KEY = "starroutex-replica-bili-identity-v1";
  const FOLLOW_PROMPT_KEY = "starroutex-replica-follow-prompted-v1";
  const LAST_JOURNEY_KEY = "starroutex-replica-last-journey-v1";
  const AUTHOR_MID = "3546943038949927";
  const AUTHOR_SPACE_URL = `https://space.bilibili.com/${AUTHOR_MID}/`;
  const BRAND_ASSET_URL = "./assets/star-navigation-brand.png";
  const VOICE_PACKS = {
    female: {
      label: "星港女声",
      folder: "female",
      rate: 1,
      filter: 1,
    },
    male: {
      label: "深空男声",
      folder: "male",
      rate: 0.98,
      filter: 0.92,
    },
    ai: {
      label: "AI 塔台",
      folder: "female",
      rate: 1.08,
      filter: 1.08,
    },
    soft: {
      label: "轻柔播报",
      folder: "female",
      rate: 0.9,
      filter: 0.82,
    },
  };

  const savedSettings = (() => {
    try {
      return JSON.parse(localStorage.getItem(SETTINGS_KEY) || "{}");
    } catch {
      return {};
    }
  })();

  const savedIdentity = (() => {
    try {
      const parsed = JSON.parse(localStorage.getItem(IDENTITY_KEY) || "{}");
      return {
        consent: ["accepted", "declined"].includes(parsed.consent) ? parsed.consent : "unasked",
        profile:
          parsed.profile &&
          typeof parsed.profile.nickname === "string" &&
          typeof parsed.profile.avatar === "string"
            ? {
                nickname: parsed.profile.nickname,
                avatar: parsed.profile.avatar,
                toyOpenId: parsed.profile.toyOpenId || "",
              }
            : null,
      };
    } catch {
      return { consent: "unasked", profile: null };
    }
  })();

  const followPrompted = (() => {
    try {
      return localStorage.getItem(FOLLOW_PROMPT_KEY) === "1";
    } catch {
      return false;
    }
  })();

  const savedLastJourney = (() => {
    try {
      const journey = JSON.parse(localStorage.getItem(LAST_JOURNEY_KEY) || "null");
      if (
        !journey ||
        typeof journey.originId !== "string" ||
        typeof journey.destinationId !== "string" ||
        typeof journey.vehicleId !== "string" ||
        !journey.plan ||
        !Array.isArray(journey.plan.points)
      ) {
        return null;
      }
      return journey;
    } catch {
      return null;
    }
  })();

  const state = {
    screen: "home",
    category: "near",
    mode: "drive",
    origin: "earth",
    destination: null,
    vias: [],
    vehicle: "warp",
    selectedRoute: 0,
    plans: [],
    activePlan: null,
    traffic: true,
    reachable: false,
    layers: { routes: true, places: true, orbits: true },
    searchPurpose: "to",
    searchCategory: "",
    language: "zh",
    workDestination: "",
    warningActive: false,
    warningTimer: 0,
    toastTimer: 0,
    nav: null,
    posterDataUrl: "",
    sdk: { saveImage: false, sharePicture: false },
    viewer: savedIdentity.profile,
    identityConsent: savedIdentity.consent,
    profileRequesting: false,
    profilePromptTimer: 0,
    pendingFollowPrompt: false,
    followPrompted,
    audioUnlocked: false,
    lastVoiceClip: "",
    lastJourney: savedLastJourney,
    posterContext: null,
    shareAfterNavigation: false,
    authorProfile: null,
    authorRelation: null,
    preferences: {
      avoidHazard: true,
      noWormhole: false,
      avoidTraffic: false,
      trunkFirst: true,
    },
    settings: {
      theme: ["starport", "aurora", "nebula"].includes(savedSettings.theme)
        ? savedSettings.theme
        : "starport",
      navStyle: ["amap", "immersive", "minimal"].includes(savedSettings.navStyle)
        ? savedSettings.navStyle
        : "amap",
      distanceUnit: ["ly", "au", "km"].includes(savedSettings.distanceUnit)
        ? savedSettings.distanceUnit
        : "ly",
      voiceEnabled: savedSettings.voiceEnabled !== false,
      voiceRate: clamp(Number(savedSettings.voiceRate) || 1, 0.7, 1.3),
      voiceURI: ["pack:female", "pack:male", "pack:ai", "pack:soft"].includes(
        savedSettings.voiceURI,
      )
        ? savedSettings.voiceURI
        : "pack:female",
      warningLevel: ["all", "high", "silent"].includes(savedSettings.warningLevel)
        ? savedSettings.warningLevel
        : "all",
    },
  };

  const elements = {};
  let map;
  let brandLogoImage = null;
  let brandLogoPromise = null;
  let voiceAudioContext = null;
  let voiceAudioUnlockPromise = null;
  let activeVoiceSource = null;
  const voiceBufferCache = new Map();

  function hashString(value) {
    let hash = 2166136261;
    for (let index = 0; index < value.length; index += 1) {
      hash ^= value.charCodeAt(index);
      hash = Math.imul(hash, 16777619);
    }
    return hash >>> 0;
  }

  function seededRandom(seed) {
    let value = seed >>> 0;
    return () => {
      value += 0x6d2b79f5;
      let result = value;
      result = Math.imul(result ^ (result >>> 15), result | 1);
      result ^= result + Math.imul(result ^ (result >>> 7), result | 61);
      return ((result ^ (result >>> 14)) >>> 0) / 4294967296;
    };
  }

  function catmullRom(points, steps = 9) {
    if (points.length < 3) return points.map((point) => ({ ...point }));
    const result = [];
    for (let index = 0; index < points.length - 1; index += 1) {
      const p0 = points[Math.max(0, index - 1)];
      const p1 = points[index];
      const p2 = points[index + 1];
      const p3 = points[Math.min(points.length - 1, index + 2)];
      for (let step = 0; step < steps; step += 1) {
        const t = step / steps;
        const t2 = t * t;
        const t3 = t2 * t;
        result.push({
          x:
            0.5 *
            (2 * p1.x +
              (-p0.x + p2.x) * t +
              (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 +
              (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
          y:
            0.5 *
            (2 * p1.y +
              (-p0.y + p2.y) * t +
              (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 +
              (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3),
        });
      }
    }
    result.push({ ...points[points.length - 1] });
    return result;
  }

  function pathMetrics(points) {
    const lengths = [];
    let total = 0;
    for (let index = 1; index < points.length; index += 1) {
      const length = Math.hypot(
        points[index].x - points[index - 1].x,
        points[index].y - points[index - 1].y,
      );
      total += length;
      lengths.push(total);
    }
    return { lengths, total };
  }

  function pointOnPath(points, progress) {
    if (!points.length) return { x: 0, y: 0, angle: 0 };
    if (points.length === 1) return { ...points[0], angle: 0 };
    const metrics = pathMetrics(points);
    const target = clamp(progress, 0, 1) * metrics.total;
    let index = metrics.lengths.findIndex((length) => length >= target);
    if (index < 0) {
      const last = points[points.length - 1];
      const previous = points[points.length - 2];
      return {
        x: last.x,
        y: last.y,
        angle: Math.atan2(last.y - previous.y, last.x - previous.x),
      };
    }
    const startLength = index === 0 ? 0 : metrics.lengths[index - 1];
    const segmentLength = Math.max(0.000001, metrics.lengths[index] - startLength);
    const t = clamp((target - startLength) / segmentLength, 0, 1);
    const start = points[index];
    const end = points[index + 1];
    return {
      x: lerp(start.x, end.x, t),
      y: lerp(start.y, end.y, t),
      angle: Math.atan2(end.y - start.y, end.x - start.x),
    };
  }

  function makeRoutePoints(origin, destination, variant, seedText) {
    const random = seededRandom(hashString(seedText));
    const dx = destination.x - origin.x;
    const dy = destination.y - origin.y;
    const length = Math.max(1, Math.hypot(dx, dy));
    const perpendicular = { x: -dy / length, y: dx / length };
    const side = variant === 0 ? -1 : variant === 1 ? 1 : variant === 2 ? -0.25 : 0.25;
    const wobble = 0.82 + random() * 0.36;
    const baseOffset = Math.min(84, Math.max(28, length * 0.24)) * side * wobble;
    const offsets =
      variant === 0
        ? [0, 0.02, 0.48, 1, 0.58, 0.22, 0.04]
        : variant === 1
          ? [0, -0.04, -0.26, -0.52, -0.32, -0.12, 0]
          : [0, 0.08, 0.32, 0.58, 0.74, 0.45, 0];
    const basePoints = [
      { x: origin.x, y: origin.y },
      { x: lerp(origin.x, destination.x, 0.12), y: lerp(origin.y, destination.y, 0.12) },
      { x: lerp(origin.x, destination.x, 0.31), y: lerp(origin.y, destination.y, 0.31) },
      { x: lerp(origin.x, destination.x, 0.51), y: lerp(origin.y, destination.y, 0.51) },
      { x: lerp(origin.x, destination.x, 0.68), y: lerp(origin.y, destination.y, 0.68) },
      { x: lerp(origin.x, destination.x, 0.88), y: lerp(origin.y, destination.y, 0.88) },
      { x: destination.x, y: destination.y },
    ];
    return catmullRom(
      basePoints.map((point, index) => ({
        x: point.x + perpendicular.x * baseOffset * offsets[index],
        y: point.y + perpendicular.y * baseOffset * offsets[index],
      })),
      8,
    );
  }

  function formatDuration(years) {
    if (!Number.isFinite(years) || years <= 0) return "即刻抵达";
    const totalMonths = Math.max(1, Math.round(years * 12));
    if (totalMonths < 12) return `${totalMonths}个月`;
    const wholeYears = Math.floor(totalMonths / 12);
    const months = totalMonths % 12;
    return months ? `${wholeYears}年${months}个月` : `${wholeYears}年`;
  }

  function formatDistanceParts(lightYears) {
    const unit = state.settings.distanceUnit;
    if (unit === "au") {
      const value = lightYears * 63241.077;
      if (value >= 10000) return { value: (value / 10000).toFixed(2), unit: "万天文单位" };
      return { value: value.toFixed(value >= 100 ? 0 : 2), unit: "天文单位" };
    }
    if (unit === "km") {
      const value = lightYears * 9.460730472e12;
      if (value >= 1e12) return { value: (value / 1e12).toFixed(2), unit: "万亿公里" };
      if (value >= 1e8) return { value: (value / 1e8).toFixed(2), unit: "亿公里" };
      if (value >= 1e4) return { value: (value / 1e4).toFixed(0), unit: "万公里" };
      return { value: value.toFixed(0), unit: "公里" };
    }
    if (lightYears >= 1) return { value: lightYears.toFixed(2), unit: "光年" };
    if (lightYears >= 0.01) return { value: (lightYears * 63241.077).toFixed(0), unit: "天文单位" };
    return { value: ((lightYears * 9.460730472e12) / 1e4).toFixed(0), unit: "万公里" };
  }

  function formatDistance(lightYears, withSpace = true) {
    const parts = formatDistanceParts(lightYears);
    return `${parts.value}${withSpace ? " " : ""}${parts.unit}`;
  }

  function getVehicle() {
    return vehicles.find((vehicle) => vehicle.id === state.vehicle) || vehicles[0];
  }

  function getDestination(id) {
    return destinationData[id];
  }

  function getTypeIcon(type) {
    if (type === "nebula" || type === "cluster") return "nebula";
    return type;
  }

  function getTypeClass(type) {
    if (type === "star") return "star";
    if (type === "planet") return "planet";
    if (type === "nebula" || type === "cluster") return "nebula";
    if (type === "blackhole") return "blackhole";
    if (type === "galaxy") return "galaxy";
    return "planet";
  }

  class StarMap {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.width = 1;
      this.height = 1;
      this.dpr = 1;
      this.mode = "home";
      this.category = "near";
      this.visibleNodes = [];
      this.pointers = new Map();
      this.dragStart = null;
      this.pinchDistance = 0;
      this.wheelLock = 0;
      this.routePlans = [];
      this.selectedPlanIndex = 0;
      this.routePath = [];
      this.navPoint = null;
      this.navHeading = 0;
      this.navWarping = false;
      this.navWormholeProgress = null;
      this.reachable = false;
      this.traffic = true;
      this.layers = { routes: true, places: true, orbits: true };
      this.onNodeClick = null;
      this.onUserMove = null;
      this.onFrame = null;
      this.camera = { x: 12, y: 6, scale: 0.63, rot: 0, anchorY: 0.46 };
      this.cameraTarget = { ...this.camera };
      this.homeCamera = { x: 10, y: 10, scale: 0.63, rot: 0, anchorY: 0.46 };
      this.starfield = this.createStarfield();
      this.bindInteraction();
      this.resize();
      this.lastTime = performance.now();
      this.frame = this.frame.bind(this);
      requestAnimationFrame(this.frame);
    }

    createStarfield() {
      const random = seededRandom(9128317);
      return Array.from({ length: 230 }, () => ({
        x: random(),
        y: random(),
        radius: 0.35 + random() * 1.65,
        alpha: 0.22 + random() * 0.75,
        phase: random() * Math.PI * 2,
        speed: 0.25 + random() * 0.8,
        warm: random() > 0.84,
      }));
    }

    resize() {
      const rect = this.canvas.getBoundingClientRect();
      this.width = Math.max(1, rect.width);
      this.height = Math.max(1, rect.height);
      this.dpr = Math.min(2, window.devicePixelRatio || 1);
      this.canvas.width = Math.round(this.width * this.dpr);
      this.canvas.height = Math.round(this.height * this.dpr);
      if (this.homeCamera) {
        this.homeCamera.scale = this.preferredHomeScale();
        if (this.mode === "home" && ["near", "rank", "bright"].includes(this.category)) {
          this.cameraTarget.scale = this.homeCamera.scale;
        }
      }
    }

    preferredHomeScale() {
      if (this.width < 900) return 0.63;
      return clamp(Math.min(this.width / 1100, this.height / 760), 0.82, 1.24);
    }

    frame(now) {
      const dt = Math.min(0.05, (now - this.lastTime) / 1000);
      this.lastTime = now;
      if (this.onFrame) this.onFrame(now, dt);
      this.updateCamera(dt);
      this.draw(now, dt);
      requestAnimationFrame(this.frame);
    }

    smoothValue(current, target, amount) {
      return current + (target - current) * amount;
    }

    smoothAngle(current, target, amount) {
      let diff = target - current;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      return current + diff * amount;
    }

    updateCamera(dt) {
      const amount = 1 - Math.exp(-dt * 5.2);
      this.camera.x = this.smoothValue(this.camera.x, this.cameraTarget.x, amount);
      this.camera.y = this.smoothValue(this.camera.y, this.cameraTarget.y, amount);
      this.camera.scale = Math.exp(
        lerp(Math.log(this.camera.scale), Math.log(this.cameraTarget.scale), amount),
      );
      this.camera.rot = this.smoothAngle(this.camera.rot, this.cameraTarget.rot, amount);
      this.camera.anchorY = this.smoothValue(
        this.camera.anchorY,
        this.cameraTarget.anchorY,
        amount,
      );
    }

    setView(view, immediate = false) {
      this.cameraTarget = { ...this.cameraTarget, ...view };
      if (immediate) this.camera = { ...this.cameraTarget };
    }

    setMode(mode) {
      this.mode = mode;
      if (mode === "home") {
        this.setView(this.homeCamera, true);
      }
    }

    setCategory(category) {
      this.category = category;
      this.mode = "home";
      if (category === "solar") {
        this.setView({ x: 0, y: 68, scale: 0.92, rot: 0, anchorY: 0.44 });
      } else if (category === "galaxy" || category === "arm") {
        this.setView({ x: 8, y: -210, scale: 0.5, rot: 0, anchorY: 0.47 });
      } else if (category === "blackhole") {
        this.setView({ x: -450, y: -70, scale: 0.72, rot: 0, anchorY: 0.46 });
      } else if (category === "nebula") {
        this.setView({ x: 340, y: -220, scale: 0.84, rot: 0, anchorY: 0.46 });
      } else {
        this.setView(this.homeCamera);
      }
    }

    setRouteEmpty() {
      this.mode = "route";
      this.routePlans = [];
      this.routePath = [];
      this.setView({ x: 0, y: 55, scale: 0.9, rot: 0, anchorY: 0.44 });
    }

    setRoutePlans(plans, selected = 0) {
      this.mode = "route";
      this.routePlans = plans;
      this.selectedPlanIndex = selected;
      this.routePath = plans[selected]?.points || [];
      this.fitPath(this.routePath, 142, Math.max(225, this.height * 0.285));
    }

    selectPlan(index) {
      this.selectedPlanIndex = index;
      this.routePath = this.routePlans[index]?.points || [];
      this.fitPath(this.routePath, 142, Math.max(225, this.height * 0.285));
    }

    fitPath(path, top = 130, bottom = 230) {
      if (!path.length) return;
      const xs = path.map((point) => point.x);
      const ys = path.map((point) => point.y);
      const minX = Math.min(...xs);
      const maxX = Math.max(...xs);
      const minY = Math.min(...ys);
      const maxY = Math.max(...ys);
      const availableWidth = Math.max(160, this.width - 58);
      const availableHeight = Math.max(160, this.height - top - bottom - 35);
      const scale = clamp(
        Math.min(
          availableWidth / Math.max(45, maxX - minX),
          availableHeight / Math.max(45, maxY - minY),
        ),
        0.45,
        4.1,
      );
      this.setView({
        x: (minX + maxX) / 2,
        y: (minY + maxY) / 2,
        scale,
        rot: 0,
        anchorY: (top + (this.height - bottom - top) / 2) / this.height,
      });
    }

    startNavigation(plan) {
      this.mode = "nav";
      this.routePath = plan.points;
      this.selectedPlanIndex = 0;
      this.routePlans = [plan];
      this.navWormholeProgress = plan.wormholes ? plan.wormholePoint : null;
      this.setView({
        x: plan.points[0].x,
        y: plan.points[0].y,
        scale: 2.25,
        rot: 0,
        anchorY: 0.62,
      });
    }

    setNavSample(point, heading, warping = false, overview = false) {
      this.navPoint = point;
      this.navHeading = heading;
      this.navWarping = warping;
      if (overview) return;
      const desiredRotation = heading + Math.PI / 2;
      this.setView({
        x: point.x,
        y: point.y,
        rot: desiredRotation,
        anchorY: 0.62,
      });
    }

    setOverview(path, top = 140, bottom = 115) {
      this.fitPath(path, top, bottom);
      this.cameraTarget.rot = 0;
    }

    resumeFollowing(point) {
      this.setView({ x: point.x, y: point.y, scale: 2.1, anchorY: 0.62 });
    }

    zoomBy(factor) {
      this.setView({ scale: clamp(this.cameraTarget.scale * factor, 0.3, 8) });
    }

    resetHome() {
      this.setView({
        ...this.homeCamera,
        scale: this.category === "solar" ? 0.92 : this.homeCamera.scale,
      });
    }

    screenPoint(point) {
      const dx = point.x - this.camera.x;
      const dy = point.y - this.camera.y;
      const cosine = Math.cos(-this.camera.rot);
      const sine = Math.sin(-this.camera.rot);
      return {
        x: this.width * 0.5 + (dx * cosine - dy * sine) * this.camera.scale,
        y: this.height * this.camera.anchorY + (dx * sine + dy * cosine) * this.camera.scale,
      };
    }

    draw(now, dt) {
      const ctx = this.ctx;
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      ctx.clearRect(0, 0, this.width, this.height);
      this.drawBackground(now);
      if (this.layers.orbits) this.drawOrbits();
      if (this.layers.routes && this.mode !== "nav") this.drawStellarNetwork();
      if (this.mode === "home" || this.mode === "route") this.drawPlaces(now);
      if (this.mode === "route" && this.routePlans.length) {
        this.drawRoutePlans(now);
      }
      if (this.mode === "nav" && this.routePath.length) {
        this.drawNavigationRoute(now);
        this.drawNavigationShip(now);
        if (this.navWarping) this.drawWarpStreaks(now);
      }
    }

    drawBackground(now) {
      const ctx = this.ctx;
      const gradient = ctx.createLinearGradient(0, 0, 0, this.height);
      gradient.addColorStop(0, "#060b18");
      gradient.addColorStop(0.45, "#091222");
      gradient.addColorStop(1, "#05070f");
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, this.width, this.height);

      const cameraShiftX = mod(this.camera.x * 0.15, 80);
      const cameraShiftY = mod(this.camera.y * 0.15, 80);
      for (const star of this.starfield) {
        const x = mod(star.x * this.width - cameraShiftX, this.width + 30) - 15;
        const y = mod(star.y * this.height - cameraShiftY, this.height + 30) - 15;
        const twinkle = 0.68 + Math.sin(now * 0.001 * star.speed + star.phase) * 0.32;
        ctx.globalAlpha = star.alpha * twinkle;
        ctx.fillStyle = star.warm ? "#ffe0bb" : "#deebff";
        ctx.beginPath();
        ctx.arc(x, y, star.radius, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      const blueGlow = ctx.createRadialGradient(
        this.width * 0.15,
        this.height * 0.2,
        0,
        this.width * 0.15,
        this.height * 0.2,
        this.width * 0.72,
      );
      blueGlow.addColorStop(0, "rgba(52,91,160,.09)");
      blueGlow.addColorStop(1, "rgba(52,91,160,0)");
      ctx.fillStyle = blueGlow;
      ctx.fillRect(0, 0, this.width, this.height);

      const purpleGlow = ctx.createRadialGradient(
        this.width * 0.82,
        this.height * 0.34,
        0,
        this.width * 0.82,
        this.height * 0.34,
        this.width * 0.48,
      );
      purpleGlow.addColorStop(0, "rgba(86,57,150,.055)");
      purpleGlow.addColorStop(1, "rgba(86,57,150,0)");
      ctx.fillStyle = purpleGlow;
      ctx.fillRect(0, 0, this.width, this.height);
    }

    drawOrbits() {
      const ctx = this.ctx;
      if (this.mode === "nav") {
        const sun = this.screenPoint(destinationData.sun);
        const maxRadius = Math.max(this.width * 0.95, 260);
        ctx.save();
        ctx.strokeStyle = "rgba(132,154,214,.13)";
        ctx.lineWidth = 0.85;
        for (let index = 0; index < 6; index += 1) {
          const radius = maxRadius * (0.24 + index * 0.13);
          ctx.beginPath();
          ctx.ellipse(sun.x, sun.y, radius, radius * 0.38, -0.12, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
        return;
      }
      if (this.mode !== "route" && this.category !== "solar") return;
      const sun = this.screenPoint(destinationData.sun);
      const scale = this.camera.scale;
      const radii = [38, 64, 91, 126, 169, 218, 286];
      ctx.save();
      for (let index = 0; index < radii.length; index += 1) {
        const radius = radii[index] * scale;
        if (radius < 14) continue;
        ctx.strokeStyle = index === 2 ? "rgba(110,145,206,.34)" : "rgba(108,138,201,.22)";
        ctx.lineWidth = index === 2 ? 1.15 : 0.8;
        ctx.setLineDash(index === 0 || index === 4 ? [2, 5] : []);
        ctx.beginPath();
        ctx.arc(sun.x, sun.y, radius, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.setLineDash([]);
      ctx.restore();
    }

    drawStellarNetwork() {
      if (!state.layers.routes) return;
      const ctx = this.ctx;
      ctx.save();
      ctx.lineCap = "round";
      for (const [fromId, toId] of nearbyConnections) {
        const from = getDestination(fromId);
        const to = getDestination(toId);
        if (!from || !to) continue;
        const start = this.screenPoint(from);
        const end = this.screenPoint(to);
        if (
          Math.max(start.x, end.x) < -30 ||
          Math.min(start.x, end.x) > this.width + 30 ||
          Math.max(start.y, end.y) < -30 ||
          Math.min(start.y, end.y) > this.height + 30
        ) {
          continue;
        }
        ctx.strokeStyle = this.traffic
          ? "rgba(144,176,220,.22)"
          : "rgba(127,163,231,.18)";
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(start.x, start.y);
        ctx.lineTo(end.x, end.y);
        ctx.stroke();

        if (this.traffic && (fromId === "earth" || toId === "earth")) {
          const mid = { x: (start.x + end.x) / 2, y: (start.y + end.y) / 2 };
          ctx.fillStyle = fromId === "acen" || toId === "acen" ? "#35c987" : "rgba(117,162,230,.32)";
          ctx.beginPath();
          ctx.arc(mid.x, mid.y, 1.3, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    categoryIds() {
      if (this.mode === "route") {
        return ["earth", "sun", "mars", "acen", "proxima", "barnard", "sirius", "tau", "wolf"];
      }
      if (this.category === "rank") {
        return hotDestinations;
      }
      return Object.entries(destinationData)
        .filter(([, destination]) => destination.categories.includes(this.category))
        .map(([id]) => id);
    }

    drawPlaces(now) {
      if (!state.layers.places) return;
      const ctx = this.ctx;
      this.visibleNodes = [];
      const ids = this.categoryIds();
      for (const id of ids) {
        const destination = getDestination(id);
        if (!destination) continue;
        const point = this.screenPoint(destination);
        if (
          point.x < -35 ||
          point.x > this.width + 45 ||
          point.y < -25 ||
          point.y > this.height - 30
        ) {
          continue;
        }

        const isOrigin = id === state.origin;
        const isDestination = id === state.destination;
        const isLarge = destination.type === "galaxy" || destination.type === "nebula";
        const baseRadius = isLarge ? 4 : destination.type === "blackhole" ? 3.2 : 2.1;
        const pulse = 1 + Math.sin(now * 0.002 + hashString(id) % 17) * 0.08;
        ctx.save();

        if (this.reachable) {
          const reachRadius = 12 + Math.sin(now * 0.0022 + (hashString(id) % 10)) * 2;
          ctx.strokeStyle = "rgba(57,219,146,.38)";
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(point.x, point.y, reachRadius, 0, Math.PI * 2);
          ctx.stroke();
        } else if (destination.categories.includes("near")) {
          const glow = ctx.createRadialGradient(point.x, point.y, 0, point.x, point.y, 10);
          glow.addColorStop(0, `${destination.color}55`);
          glow.addColorStop(1, `${destination.color}00`);
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(point.x, point.y, 10, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.shadowColor = destination.color;
        ctx.shadowBlur = isLarge ? 11 : 6;
        ctx.fillStyle = destination.color;
        ctx.beginPath();
        ctx.arc(point.x, point.y, baseRadius * pulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;

        if (destination.type === "blackhole") {
          ctx.strokeStyle = "#f4dc9e";
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.ellipse(point.x, point.y, 10, 3.4, -0.15, 0, Math.PI * 2);
          ctx.stroke();
        }

        const label = destination.name;
        ctx.font =
          this.mode === "route"
            ? '500 11px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif'
            : '500 10.5px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
        const textWidth = ctx.measureText(label).width;
        const labelX = clamp(point.x + 6.5, 8, this.width - textWidth - 8);
        const labelY = point.y - 7;
        ctx.fillStyle = "rgba(0,0,0,.52)";
        ctx.fillText(label, labelX + 0.7, labelY + 0.8);
        ctx.fillStyle = isDestination ? "#fff2bd" : "rgba(235,240,251,.9)";
        ctx.fillText(label, labelX, labelY);

        if (destination.source) {
          ctx.font = '500 9px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
          ctx.fillStyle = "rgba(213,197,255,.72)";
          ctx.fillText(destination.source, labelX, labelY + 12);
        }

        if (isDestination) {
          this.drawDestinationPin(point.x, point.y - 22, "终");
        } else if (isOrigin) {
          this.drawOriginPin(point.x, point.y - 20);
        }

        this.visibleNodes.push({ id, x: point.x, y: point.y, radius: 17 });
        ctx.restore();
      }
    }

    drawOriginPin(x, y) {
      const ctx = this.ctx;
      ctx.save();
      ctx.fillStyle = "#12a86f";
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(x, y, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#fff";
      ctx.font = '700 10px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("起", x, y + 0.5);
      ctx.restore();
    }

    drawDestinationPin(x, y, label) {
      const ctx = this.ctx;
      ctx.save();
      ctx.fillStyle = "#f15858";
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(x, y, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#fff";
      ctx.font = '700 10px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(label, x, y + 0.5);
      ctx.restore();
    }

    drawScreenPolyline(points) {
      if (points.length < 2) return;
      const ctx = this.ctx;
      ctx.beginPath();
      ctx.moveTo(points[0].x, points[0].y);
      for (let index = 1; index < points.length; index += 1) {
        ctx.lineTo(points[index].x, points[index].y);
      }
    }

    drawRoutePlans(now) {
      const ctx = this.ctx;
      for (let index = this.routePlans.length - 1; index >= 0; index -= 1) {
        if (index === this.selectedPlanIndex) continue;
        const points = this.routePlans[index].points.map((point) => this.screenPoint(point));
        ctx.save();
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.strokeStyle = "rgba(4,10,23,.62)";
        ctx.lineWidth = 7;
        this.drawScreenPolyline(points);
        ctx.stroke();
        ctx.strokeStyle = "rgba(116,155,208,.66)";
        ctx.lineWidth = 4.2;
        this.drawScreenPolyline(points);
        ctx.stroke();
        ctx.restore();
      }
      const plan = this.routePlans[this.selectedPlanIndex];
      if (!plan) return;
      const points = plan.points.map((point) => this.screenPoint(point));
      ctx.save();
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.strokeStyle = "rgba(43,212,125,.17)";
      ctx.lineWidth = 17;
      ctx.shadowColor = "rgba(43,212,125,.65)";
      ctx.shadowBlur = 11;
      this.drawScreenPolyline(points);
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = "#063b24";
      ctx.lineWidth = 9.5;
      this.drawScreenPolyline(points);
      ctx.stroke();

      const colors = this.traffic
        ? [plan.congestion < 0.33 ? "#2bd47d" : plan.congestion < 0.62 ? "#ffc23d" : "#ff5b4f"]
        : ["#58a6ff"];
      ctx.strokeStyle = colors[0];
      ctx.lineWidth = 6.2;
      this.drawScreenPolyline(points);
      ctx.stroke();

      if (this.traffic) {
        const metrics = pathMetrics(points);
        const split = metrics.total * 0.7;
        const green = [];
        const yellow = [];
        const red = [];
        let distance = 0;
        for (let index = 0; index < points.length; index += 1) {
          if (index > 0) {
            distance += Math.hypot(
              points[index].x - points[index - 1].x,
              points[index].y - points[index - 1].y,
            );
          }
          const bucket =
            distance < split
              ? green
              : distance < metrics.total * 0.92
                ? yellow
                : red;
          bucket.push(points[index]);
        }
        const drawSegment = (segment, color) => {
          if (segment.length < 2) return;
          ctx.strokeStyle = color;
          this.drawScreenPolyline(segment);
          ctx.stroke();
        };
        if (plan.congestion < 0.33) {
          ctx.strokeStyle = "#2bd47d";
          this.drawScreenPolyline(points);
          ctx.stroke();
        } else if (plan.congestion < 0.62) {
          drawSegment(green, "#2bd47d");
          drawSegment(yellow, "#ffc23d");
        } else {
          drawSegment(green, "#2bd47d");
          drawSegment(yellow, "#ffc23d");
          drawSegment(red, "#ff5b4f");
        }
      }

      ctx.strokeStyle = "rgba(255,255,255,.9)";
      ctx.lineWidth = 1.4;
      this.drawScreenPolyline(points);
      ctx.stroke();
      this.drawChevrons(points, now * 0.026, 27, 5.2, "rgba(255,255,255,.96)");
      ctx.restore();

      if (plan.wormholes && plan.wormholePoint != null) {
        const gate = pointOnPath(plan.points, plan.wormholePoint);
        const screen = this.screenPoint(gate);
        this.drawPortal(screen.x, screen.y, 10, 0.62);
      }
    }

    drawNavigationRoute(now) {
      const ctx = this.ctx;
      const points = this.routePath.map((point) => this.screenPoint(point));
      ctx.save();
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.strokeStyle = "rgba(39,224,133,.18)";
      ctx.lineWidth = 16;
      ctx.shadowColor = "#2de28a";
      ctx.shadowBlur = 11;
      this.drawScreenPolyline(points);
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = "rgba(0,27,16,.85)";
      ctx.lineWidth = 8.4;
      this.drawScreenPolyline(points);
      ctx.stroke();
      ctx.strokeStyle = "#20c977";
      ctx.lineWidth = 5.4;
      this.drawScreenPolyline(points);
      ctx.stroke();
      ctx.strokeStyle = "rgba(255,255,255,.74)";
      ctx.lineWidth = 1;
      this.drawScreenPolyline(points);
      ctx.stroke();
      this.drawChevrons(points, now * 0.055, 25, 4.2, "rgba(255,255,255,.98)");

      if (this.navWormholeProgress != null) {
        const gatePoint = pointOnPath(this.routePath, this.navWormholeProgress);
        const gate = this.screenPoint(gatePoint);
        this.drawPortal(gate.x, gate.y, this.navWarping ? 25 : 12, this.navWarping ? 1 : 0.62);
      }
      ctx.restore();

      const origin = this.screenPoint(this.routePath[0]);
      const destination = this.screenPoint(this.routePath[this.routePath.length - 1]);
      if (destination.y > 30 && destination.y < this.height - 30) {
        this.drawDestinationPin(destination.x, destination.y - 18, "终");
      }
      if (origin.y > 30 && origin.y < this.height - 30) {
        this.drawOriginPin(origin.x, origin.y - 18);
      }
    }

    drawChevrons(points, offset, spacing, size, color) {
      if (points.length < 2) return;
      const ctx = this.ctx;
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.4;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      let carried = mod(offset, spacing);
      for (let index = 1; index < points.length; index += 1) {
        const start = points[index - 1];
        const end = points[index];
        const dx = end.x - start.x;
        const dy = end.y - start.y;
        const length = Math.hypot(dx, dy);
        if (length < 0.01) continue;
        const ux = dx / length;
        const uy = dy / length;
        let position = carried;
        while (position < length) {
          const x = start.x + ux * position;
          const y = start.y + uy * position;
          const angle = Math.atan2(uy, ux);
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(angle);
          ctx.beginPath();
          ctx.moveTo(-size, -size * 0.8);
          ctx.lineTo(0, 0);
          ctx.lineTo(-size, size * 0.8);
          ctx.stroke();
          ctx.restore();
          position += spacing;
        }
        carried = mod(position - length, spacing);
      }
      ctx.restore();
    }

    drawPortal(x, y, radius, alpha = 1) {
      const ctx = this.ctx;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.globalCompositeOperation = "lighter";
      const glow = ctx.createRadialGradient(x, y, 0, x, y, radius * 2.8);
      glow.addColorStop(0, "rgba(235,215,255,.9)");
      glow.addColorStop(0.28, "rgba(151,102,255,.58)");
      glow.addColorStop(1, "rgba(92,50,190,0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(x, y, radius * 2.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalCompositeOperation = "source-over";
      ctx.fillStyle = "#170924";
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(220,193,255,.92)";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.stroke();
      const rotation = performance.now() * 0.0017;
      ctx.strokeStyle = "rgba(185,145,255,.94)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, radius * 0.55, rotation, rotation + Math.PI * 1.45);
      ctx.stroke();
      ctx.fillStyle = "#f7efff";
      ctx.beginPath();
      ctx.arc(x, y, Math.max(1.8, radius * 0.16), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    drawNavigationShip(now) {
      if (!this.navPoint) return;
      const ctx = this.ctx;
      const point = this.screenPoint(this.navPoint);
      const routeTangent = pointOnPath(this.routePath, this.navProgress || 0).angle;
      const screenAngle = routeTangent - this.camera.rot;
      const pulse = 1 + Math.sin(now * 0.006) * 0.07;

      ctx.save();
      ctx.translate(point.x, point.y);
      ctx.rotate(screenAngle + Math.PI / 2);
      const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 26);
      glow.addColorStop(0, "rgba(67,166,255,.56)");
      glow.addColorStop(0.38, "rgba(48,121,255,.24)");
      glow.addColorStop(1, "rgba(48,121,255,0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, 27, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "rgba(89,171,255,.45)";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(0, 0, 15 * pulse, 0, Math.PI * 2);
      ctx.stroke();

      ctx.shadowColor = "#7dd2ff";
      ctx.shadowBlur = 9;
      ctx.fillStyle = "#f6fcff";
      ctx.beginPath();
      ctx.moveTo(0, -16);
      ctx.lineTo(7, 5);
      ctx.lineTo(2.5, 3);
      ctx.lineTo(0, 8);
      ctx.lineTo(-2.5, 3);
      ctx.lineTo(-7, 5);
      ctx.closePath();
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = "#49baff";
      ctx.beginPath();
      ctx.moveTo(0, -9);
      ctx.lineTo(2.5, 1);
      ctx.lineTo(-2.5, 1);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = "rgba(119,210,255,.28)";
      ctx.beginPath();
      ctx.moveTo(-3, 5);
      ctx.lineTo(0, 24 + Math.sin(now * 0.01) * 3);
      ctx.lineTo(3, 5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    drawWarpStreaks(now) {
      const ctx = this.ctx;
      const centerX = this.width / 2;
      const centerY = this.height * 0.61;
      const random = seededRandom(7719283);
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (let index = 0; index < 92; index += 1) {
        const angle = random() * Math.PI * 2;
        const base = 55 + random() * 150;
        const travel = mod(now * (0.11 + random() * 0.18) + random() * 900, 700);
        const inner = base + travel * 0.38;
        const outer = inner + 15 + random() * 88;
        ctx.strokeStyle = random() > 0.45 ? "rgba(205,176,255,.35)" : "rgba(118,170,255,.27)";
        ctx.lineWidth = 0.7 + random() * 1.4;
        ctx.beginPath();
        ctx.moveTo(centerX + Math.cos(angle) * inner, centerY + Math.sin(angle) * inner);
        ctx.lineTo(centerX + Math.cos(angle) * outer, centerY + Math.sin(angle) * outer);
        ctx.stroke();
      }
      ctx.restore();
    }

    bindInteraction() {
      this.canvas.addEventListener("pointerdown", (event) => {
        this.canvas.setPointerCapture?.(event.pointerId);
        this.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
        if (this.pointers.size === 1) {
          this.dragStart = {
            x: event.clientX,
            y: event.clientY,
            cameraX: this.cameraTarget.x,
            cameraY: this.cameraTarget.y,
            scale: this.cameraTarget.scale,
          };
        } else if (this.pointers.size === 2) {
          const [first, second] = [...this.pointers.values()];
          this.pinchDistance = Math.hypot(first.x - second.x, first.y - second.y);
        }
      });

      this.canvas.addEventListener("pointermove", (event) => {
        if (!this.pointers.has(event.pointerId)) return;
        const previous = this.pointers.get(event.pointerId);
        this.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
        if (this.pointers.size === 2) {
          const [first, second] = [...this.pointers.values()];
          const distance = Math.hypot(first.x - second.x, first.y - second.y);
          if (this.pinchDistance > 0 && distance > 0) {
            this.setView({
              scale: clamp(this.cameraTarget.scale * (distance / this.pinchDistance), 0.3, 8),
            });
            this.pinchDistance = distance;
            this.onUserMove?.();
          }
          return;
        }
        if (!this.dragStart || !previous) return;
        const dx = event.clientX - this.dragStart.x;
        const dy = event.clientY - this.dragStart.y;
        if (Math.hypot(dx, dy) < 2) return;
        const cosine = Math.cos(this.camera.rot);
        const sine = Math.sin(this.camera.rot);
        this.setView({
          x: this.dragStart.cameraX - (dx * cosine + dy * sine) / this.dragStart.scale,
          y: this.dragStart.cameraY - (-dx * sine + dy * cosine) / this.dragStart.scale,
        });
        this.onUserMove?.();
      });

      const release = (event) => {
        const wasSingle = this.pointers.size === 1;
        const start = this.dragStart;
        this.pointers.delete(event.pointerId);
        if (this.pointers.size < 2) this.pinchDistance = 0;
        if (!wasSingle || !start) return;
        const moved = Math.hypot(event.clientX - start.x, event.clientY - start.y);
        if (moved < 7) {
          if (this.mode === "nav") {
            this.onUserMove?.();
            return;
          }
          let closest = null;
          let closestDistance = Infinity;
          for (const node of this.visibleNodes) {
            const distance = Math.hypot(event.clientX - node.x, event.clientY - node.y);
            if (distance < closestDistance) {
              closest = node;
              closestDistance = distance;
            }
          }
          if (closest && closestDistance <= closest.radius + 8) {
            this.onNodeClick?.(closest.id);
          }
        }
        this.dragStart = null;
      };
      this.canvas.addEventListener("pointerup", release);
      this.canvas.addEventListener("pointercancel", release);
      this.canvas.addEventListener(
        "wheel",
        (event) => {
          event.preventDefault();
          const factor = Math.exp(-event.deltaY * 0.0012);
          this.setView({ scale: clamp(this.cameraTarget.scale * factor, 0.3, 8) });
          this.onUserMove?.();
        },
        { passive: false },
      );
    }
  }

  function cacheElements() {
    Object.assign(elements, {
      phone: $("#phone"),
      canvas: $("#spaceCanvas"),
      statusbar: $("#statusbar"),
      statusTime: $("#statusTime"),
      homeScreen: $("#homeScreen"),
      routeScreen: $("#routeScreen"),
      navScreen: $("#navScreen"),
      mineScreen: $("#mineScreen"),
      searchPage: $("#searchPage"),
      modalBackdrop: $("#modalBackdrop"),
      modalSheet: $("#modalSheet"),
      modalContent: $("#modalContent"),
      homeSearchButton: $("#homeSearchButton"),
      languageButton: $("#languageButton"),
      profileButton: $("#profileButton"),
      profileHeaderImage: $("#profileHeaderImage"),
      profileHeaderFallback: $("#profileHeaderFallback"),
      categoryChips: $("#categoryChips"),
      layersButton: $("#layersButton"),
      trafficButton: $("#trafficButton"),
      reachableButton: $("#reachableButton"),
      zoomInButton: $("#zoomInButton"),
      zoomOutButton: $("#zoomOutButton"),
      locateButton: $("#locateButton"),
      scaleSelectButton: $("#scaleSelectButton"),
      scaleName: $("#scaleName"),
      scaleLabel: $("#scaleLabel"),
      homeSheet: $("#homeSheet"),
      homeSheetGrabber: $("#homeSheetGrabber"),
      workCard: $("#workCard"),
      homeModes: $("#homeModes"),
      routeBackButton: $("#routeBackButton"),
      originEndpoint: $("#originEndpoint"),
      originText: $("#originText"),
      destinationEndpoint: $("#destinationEndpoint"),
      destinationText: $("#destinationText"),
      swapButton: $("#swapButton"),
      addStopButton: $("#addStopButton"),
      routeModeTabs: $("#routeModeTabs"),
      driveModeTab: $("#driveModeTab"),
      driveModeLabel: $("#driveModeLabel"),
      routeLayersButton: $("#routeLayersButton"),
      routeTrafficButton: $("#routeTrafficButton"),
      preferenceButton: $("#preferenceButton"),
      routeScaleButton: $("#routeScaleButton"),
      routeScaleName: $("#routeScaleName"),
      routeScaleLabel: $("#routeScaleLabel"),
      routeLocateButton: $("#routeLocateButton"),
      routeSearchButton: $("#routeSearchButton"),
      routeSheet: $("#routeSheet"),
      routeEmptyState: $("#routeEmptyState"),
      routeResults: $("#routeResults"),
      routeCards: $("#routeCards"),
      aiTipTitle: $("#aiTipTitle"),
      aiTipDetail: $("#aiTipDetail"),
      routeShareButton: $("#routeShareButton"),
      stepsButton: $("#stepsButton"),
      startNavigationButton: $("#startNavigationButton"),
      routeTabbar: $("#routeTabbar"),
      mineBackButton: $("#mineBackButton"),
      mineAvatar: $("#mineAvatar"),
      mineAvatarImage: $("#mineAvatarImage"),
      mineAvatarFallback: $("#mineAvatarFallback"),
      mineUsernameButton: $("#mineUsernameButton"),
      mineUsername: $("#mineUsername"),
      mineSubtitle: $("#mineSubtitle"),
      identityStatePill: $("#identityStatePill"),
      navStyleSelect: $("#navStyleSelect"),
      distanceUnitSelect: $("#distanceUnitSelect"),
      voiceEnabledInput: $("#voiceEnabledInput"),
      voiceSelect: $("#voiceSelect"),
      voiceRateLabel: $("#voiceRateLabel"),
      voiceRateInput: $("#voiceRateInput"),
      testVoiceButton: $("#testVoiceButton"),
      warningLevelSelect: $("#warningLevelSelect"),
      mineShareButton: $("#mineShareButton"),
      followAuthorSettingsButton: $("#followAuthorSettingsButton"),
      searchBackButton: $("#searchBackButton"),
      destinationSearchInput: $("#destinationSearchInput"),
      clearSearchButton: $("#clearSearchButton"),
      searchCategories: $("#searchCategories"),
      currentLocationButton: $("#currentLocationButton"),
      destinationResults: $("#destinationResults"),
      searchEmpty: $("#searchEmpty"),
      modalCloseButton: $("#modalCloseButton"),
      voiceToggleButton: $("#voiceToggleButton"),
      playbackButton: $("#playbackButton"),
      playbackLabel: $("#playbackLabel"),
      overviewButton: $("#overviewButton"),
      resumeButton: $("#resumeButton"),
      exitNavigationButton: $("#exitNavigationButton"),
      navHead: $(".nav-head"),
      navTurnIcon: $("#navTurnIcon"),
      navAheadValue: $("#navAheadValue"),
      navAheadUnit: $("#navAheadUnit"),
      navInstruction: $("#navInstruction"),
      navLane: $("#navLane"),
      navThenIcon: $("#navThenIcon"),
      navCards: $("#navCards"),
      speedValue: $("#speedValue"),
      speedUnit: $("#speedUnit"),
      navRemaining: $("#navRemaining"),
      navRemainingTime: $("#navRemainingTime"),
      navModeInfo: $("#navModeInfo"),
      navProgressBar: $("#navProgressBar"),
      alertLayer: $("#alertLayer"),
      alertCard: $("#alertCard"),
      alertGlyph: $("#alertGlyph"),
      alertSeverity: $("#alertSeverity"),
      alertCollapse: $("#alertCollapse"),
      alertTitle: $("#alertTitle"),
      alertDescription: $("#alertDescription"),
      alertDistance: $("#alertDistance"),
      alertCountdown: $("#alertCountdown"),
      alertIgnoreButton: $("#alertIgnoreButton"),
      alertActionButton: $("#alertActionButton"),
      arrivalLayer: $("#arrivalLayer"),
      arrivalCloseButton: $("#arrivalCloseButton"),
      arrivalDestination: $("#arrivalDestination"),
      arrivalVehicle: $("#arrivalVehicle"),
      arrivalDistance: $("#arrivalDistance"),
      arrivalEarthTime: $("#arrivalEarthTime"),
      arrivalShipTime: $("#arrivalShipTime"),
      arrivalDoneButton: $("#arrivalDoneButton"),
      identityConsentLayer: $("#identityConsentLayer"),
      identityConsentClose: $("#identityConsentClose"),
      identityConsentError: $("#identityConsentError"),
      identityDeclineButton: $("#identityDeclineButton"),
      identityAllowButton: $("#identityAllowButton"),
      followPromptLayer: $("#followPromptLayer"),
      followPromptClose: $("#followPromptClose"),
      followAuthorAvatar: $("#followAuthorAvatar"),
      followAuthorName: $("#followAuthorName"),
      followAuthorMeta: $("#followAuthorMeta"),
      followAuthorButton: $("#followAuthorButton"),
      followLaterButton: $("#followLaterButton"),
      shareSheet: $("#shareSheet"),
      shareTitle: $("#shareTitle"),
      shareSubtitle: $("#shareSubtitle"),
      shareCloseButton: $("#shareCloseButton"),
      posterLoading: $("#posterLoading"),
      posterPreview: $("#posterPreview"),
      shareHint: $("#shareHint"),
      savePosterButton: $("#savePosterButton"),
      sharePosterButton: $("#sharePosterButton"),
      toast: $("#toast"),
    });
  }

  function persistSettings() {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(state.settings));
    } catch {
      // Storage may be disabled inside a webview. The current session still works.
    }
  }

  function applySettings() {
    document.body.dataset.theme = state.settings.theme;
    document.body.dataset.navStyle = state.settings.navStyle;
    if (elements.navStyleSelect) elements.navStyleSelect.value = state.settings.navStyle;
    if (elements.distanceUnitSelect) {
      elements.distanceUnitSelect.value = state.settings.distanceUnit;
    }
    if (elements.voiceEnabledInput) {
      elements.voiceEnabledInput.checked = state.settings.voiceEnabled;
    }
    if (elements.voiceRateInput) elements.voiceRateInput.value = state.settings.voiceRate;
    if (elements.voiceRateLabel) {
      elements.voiceRateLabel.textContent = `${state.settings.voiceRate.toFixed(1)}×`;
    }
    if (elements.warningLevelSelect) {
      elements.warningLevelSelect.value = state.settings.warningLevel;
    }
    $$("[data-theme-value]").forEach((button) => {
      button.classList.toggle("is-active", button.dataset.themeValue === state.settings.theme);
    });
    updateVoiceButton();
  }

  function showToast(message, duration = 2200) {
    window.clearTimeout(state.toastTimer);
    elements.toast.textContent = message;
    elements.toast.hidden = false;
    state.toastTimer = window.setTimeout(() => {
      elements.toast.hidden = true;
    }, duration);
  }

  function updateClock() {
    const now = new Date();
    elements.statusTime.textContent = `${String(now.getHours()).padStart(2, "0")}:${String(
      now.getMinutes(),
    ).padStart(2, "0")}`;
  }

  function normalizeBiliImage(url) {
    const value = String(url || "").trim();
    if (!value) return "";
    if (value.startsWith("//")) return `https:${value}`;
    if (value.startsWith("http://")) return `https://${value.slice(7)}`;
    return value;
  }

  function setProfileAvatar(image, fallback, avatar) {
    const source = normalizeBiliImage(avatar);
    const host = image.closest(".avatar-button, .mine-avatar");
    host?.classList.remove("has-avatar");
    image.onload = () => {
      image.hidden = false;
      fallback.hidden = true;
      host?.classList.add("has-avatar");
    };
    image.onerror = () => {
      image.hidden = true;
      fallback.hidden = false;
      host?.classList.remove("has-avatar");
    };
    if (source) {
      image.referrerPolicy = "no-referrer";
      image.src = source;
      image.hidden = false;
      fallback.hidden = true;
    } else {
      image.removeAttribute("src");
      image.hidden = true;
      fallback.hidden = false;
    }
  }

  function renderViewerProfile() {
    const viewer = state.viewer;
    const nickname = viewer?.nickname?.trim() || "B站用户";
    setProfileAvatar(
      elements.profileHeaderImage,
      elements.profileHeaderFallback,
      viewer?.avatar,
    );
    setProfileAvatar(elements.mineAvatarImage, elements.mineAvatarFallback, viewer?.avatar);
    elements.profileButton.setAttribute("aria-label", viewer ? `我的，${nickname}` : "我的，未授权B站身份");
    elements.mineUsername.textContent = nickname;
    elements.mineSubtitle.textContent = viewer
      ? "B站领航员 · 已航行 12,804 光年"
      : "点击授权昵称与头像";
    elements.identityStatePill.textContent = viewer ? "B站已连接" : "未授权";
    elements.mineAvatar.classList.toggle("is-authorized", Boolean(viewer));
    elements.mineUsernameButton.title = viewer ? "B站昵称与头像来自官方 SDK" : "授权 B站昵称与头像";
  }

  function persistIdentity() {
    try {
      localStorage.setItem(
        IDENTITY_KEY,
        JSON.stringify({
          consent: state.identityConsent,
          profile: state.viewer,
        }),
      );
    } catch {
      // The authorized identity remains available for this session.
    }
  }

  function openIdentityConsent() {
    window.clearTimeout(state.profilePromptTimer);
    elements.identityConsentError.hidden = true;
    elements.identityConsentError.textContent = "";
    elements.identityAllowButton.disabled = false;
    elements.identityAllowButton.innerHTML = `${icon("shield")}允许并继续`;
    elements.identityConsentLayer.hidden = false;
    window.setTimeout(() => elements.identityAllowButton.focus(), 120);
  }

  function closeIdentityConsent({ rememberDecline = true } = {}) {
    elements.identityConsentLayer.hidden = true;
    if (rememberDecline && !state.viewer) {
      state.identityConsent = "declined";
      persistIdentity();
    }
  }

  function identityErrorMessage(error) {
    const type = error?.type || error?.code || error?.name || "";
    if (type === "user_denied" || type === "denied") {
      return "你已取消 B站授权，可稍后点击头像重新授权。";
    }
    if (type === "not_logged_in" || type === "unauthorized") {
      return "请先登录 B站账号，再重新点击授权。";
    }
    if (type === "unsupported") {
      return "当前环境不支持身份授权，请在 B站 App 内打开本作品。";
    }
    return "暂时无法读取 B站身份，请稍后重试或在 B站 App 内打开。";
  }

  async function requestBiliIdentity() {
    if (state.profileRequesting) return;
    state.profileRequesting = true;
    elements.identityAllowButton.disabled = true;
    elements.identityAllowButton.textContent = "正在申请授权…";
    elements.identityConsentError.hidden = true;
    try {
      if (!window.toy || typeof window.toy.getUserProfile !== "function") {
        const error = new Error("getUserProfile is unavailable");
        error.type = "unsupported";
        throw error;
      }
      const profile = await window.toy.getUserProfile();
      if (!profile || typeof profile.nickname !== "string") {
        throw new Error("getUserProfile returned no nickname");
      }
      state.viewer = {
        nickname: profile.nickname.trim() || "B站用户",
        avatar: normalizeBiliImage(profile.avatar),
        toyOpenId: profile.toyOpenId || "",
      };
      state.identityConsent = "accepted";
      persistIdentity();
      renderViewerProfile();
      closeIdentityConsent({ rememberDecline: false });
      showToast(`欢迎回来，${state.viewer.nickname}`);
    } catch (error) {
      if (error?.type === "user_denied" || error?.type === "denied") {
        state.identityConsent = "declined";
        persistIdentity();
      }
      elements.identityConsentError.textContent = identityErrorMessage(error);
      elements.identityConsentError.hidden = false;
    } finally {
      state.profileRequesting = false;
      elements.identityAllowButton.disabled = false;
      elements.identityAllowButton.innerHTML = `${icon("shield")}允许并继续`;
    }
  }

  function scheduleIdentityPrompt() {
    renderViewerProfile();
    if (state.viewer || state.identityConsent === "declined") return;
    window.clearTimeout(state.profilePromptTimer);
    state.profilePromptTimer = window.setTimeout(() => {
      if (!state.viewer && elements.identityConsentLayer.hidden) openIdentityConsent();
    }, 900);
  }

  function collectPayloadNodes(value, nodes = [], depth = 0) {
    if (!value || typeof value !== "object" || depth > 4) return nodes;
    if (!nodes.includes(value)) nodes.push(value);
    for (const key of ["data", "profile", "author", "relation", "result"]) {
      if (value[key] && typeof value[key] === "object") {
        collectPayloadNodes(value[key], nodes, depth + 1);
      }
    }
    return nodes;
  }

  function findBooleanFlag(nodes, keys) {
    for (const node of nodes) {
      for (const key of keys) {
        if (node[key] === true) return true;
        if (node[key] === 1) return true;
      }
    }
    return false;
  }

  function normalizeAuthorProfile(payload) {
    const nodes = collectPayloadNodes(payload);
    const firstString = (keys) => {
      for (const node of nodes) {
        for (const key of keys) {
          if (typeof node[key] === "string" && node[key].trim()) return node[key].trim();
        }
      }
      return "";
    };
    return {
      name: firstString(["name", "nickname", "uname", "authorName"]) || "星际导航作者",
      avatar: normalizeBiliImage(firstString(["avatar", "face", "avatarUrl"])),
      mid: String(firstString(["mid", "uid", "authorMid"]) || AUTHOR_MID),
    };
  }

  function analyzeAuthorRelation(relationPayload, authorPayload = null) {
    const relationNodes = collectPayloadNodes(relationPayload);
    const authorNodes = collectPayloadNodes(authorPayload);
    const nodes = [...relationNodes, ...authorNodes];
    const isSelf = findBooleanFlag(nodes, [
      "is_self",
      "isSelf",
      "is_author",
      "isAuthor",
      "is_owner",
      "isOwner",
      "self",
    ]);
    const relationWords = nodes
      .flatMap((node) =>
        ["relation", "relation_type", "relationType", "author_relation", "authorRelation"].map(
          (key) => (typeof node[key] === "string" ? node[key].toLowerCase() : ""),
        ),
      )
      .filter(Boolean);
    const selfByRelation = relationWords.some((word) =>
      ["self", "author", "owner"].includes(word),
    );
    const followed = findBooleanFlag(nodes, [
      "followed",
      "is_followed",
      "isFollowed",
      "following",
      "isFollowing",
    ]);
    let attribute = -1;
    for (const node of nodes) {
      if (Number.isInteger(node.attribute) && node.attribute >= 0) {
        attribute = node.attribute;
        break;
      }
    }
    return {
      available: Boolean(relationPayload || authorPayload),
      isSelf: isSelf || selfByRelation,
      followed: followed || attribute > 0,
    };
  }

  async function loadAuthorPresentation() {
    if (!window.toy || typeof window.toy.getAuthorProfile !== "function") return null;
    try {
      const profile = await window.toy.getAuthorProfile();
      state.authorProfile = normalizeAuthorProfile(profile);
      return profile;
    } catch {
      state.authorProfile = null;
      return null;
    }
  }

  async function resolveAuthorRelation() {
    let relationPayload = null;
    const authorPayload = await loadAuthorPresentation();
    if (window.toy && typeof window.toy.getAuthorRelation === "function") {
      try {
        relationPayload = await window.toy.getAuthorRelation();
      } catch {
        relationPayload = null;
      }
    }
    const analysis = analyzeAuthorRelation(relationPayload, authorPayload);
    state.authorRelation = analysis;
    return analysis;
  }

  function renderFollowAuthor() {
    const author = state.authorProfile || {
      name: "星际导航作者",
      avatar: "",
      mid: AUTHOR_MID,
    };
    elements.followAuthorName.textContent = author.name;
    elements.followAuthorMeta.textContent = `space.bilibili.com/${author.mid || AUTHOR_MID}`;
    if (author.avatar) {
      const image = document.createElement("img");
      image.alt = `${author.name}的B站头像`;
      image.referrerPolicy = "no-referrer";
      image.src = author.avatar;
      image.onerror = () => {
        elements.followAuthorAvatar.replaceChildren(
          new DOMParser().parseFromString(icon("rocket"), "text/html").body.firstElementChild,
        );
      };
      elements.followAuthorAvatar.replaceChildren(image);
    } else {
      elements.followAuthorAvatar.innerHTML = icon("rocket");
    }
  }

  function showFollowPrompt() {
    renderFollowAuthor();
    elements.toast.hidden = true;
    elements.followPromptLayer.hidden = false;
    window.setTimeout(() => elements.followAuthorButton.focus(), 120);
  }

  function persistFollowPrompted() {
    state.followPrompted = true;
    state.pendingFollowPrompt = false;
    try {
      localStorage.setItem(FOLLOW_PROMPT_KEY, "1");
    } catch {
      // Keep the in-memory flag if storage is unavailable.
    }
  }

  function hideFollowPrompt({ remember = true } = {}) {
    elements.followPromptLayer.hidden = true;
    if (remember) persistFollowPrompted();
  }

  async function maybeShowFollowPrompt() {
    if (!state.pendingFollowPrompt || state.followPrompted) return;
    const relation = await resolveAuthorRelation();
    if (relation.isSelf) {
      state.pendingFollowPrompt = false;
      return;
    }
    if (!relation.available) {
      state.pendingFollowPrompt = false;
      return;
    }
    if (relation.followed) {
      state.pendingFollowPrompt = false;
      return;
    }
    showFollowPrompt();
  }

  async function openAuthorSpace() {
    if (!elements.followPromptLayer.hidden) hideFollowPrompt();
    try {
      if (window.toy && typeof window.toy.navigate === "function") {
        await window.toy.navigate({ type: "space", id: AUTHOR_MID });
      } else {
        window.open(AUTHOR_SPACE_URL, "_blank", "noopener,noreferrer");
      }
      showToast("已打开作者的B站主页");
    } catch {
      window.open(AUTHOR_SPACE_URL, "_blank", "noopener,noreferrer");
    }
  }

  function currentArrivalText(years) {
    const now = new Date();
    const arrivalYear = now.getFullYear() + Math.ceil(years);
    const arrivalMonth = clamp(Math.round((years - Math.floor(years)) * 12) || 1, 1, 12);
    if (years > 120) return `${arrivalYear}年${arrivalMonth}月到达`;
    return `${arrivalYear}年${arrivalMonth}月到达`;
  }

  function calculatePlans() {
    if (!state.destination) return [];
    const origin = getDestination(state.origin);
    const destination = getDestination(state.destination);
    if (!origin || !destination || state.origin === state.destination) return [];
    const vehicle = getVehicle();
    const baseDistance = destination.distanceLy;
    const baseYears = baseDistance / Math.max(0.000001, vehicle.speedC);
    const baseMultipliers = [1, 1.018, 1.213];
    const congestion = [
      state.preferences.avoidTraffic ? 0.12 : 0.12,
      state.preferences.avoidTraffic ? 0.28 : 0.54,
      state.preferences.avoidTraffic ? 0.4 : 0.79,
    ];
    const titles = ["经典航线·稳定", "备选航线", "备选航线"];
    const chips = ["综合推荐", "换路多走", "换路多走"];
    return baseMultipliers.map((multiplier, index) => {
      const distance = baseDistance * multiplier * (state.preferences.noWormhole ? 1.08 : 1);
      let earthYears;
      if (state.destination === "acen" && vehicle.id === "warp" && !state.preferences.noWormhole) {
        earthYears = [4 + 5 / 12, 5 + 1 / 12, 5 + 7 / 12][index];
      } else {
        const congestionDelay = 1 + congestion[index] * 0.16;
        earthYears = (distance / Math.max(0.001, vehicle.speedC)) * congestionDelay;
      }
      const hasWormhole =
        !state.preferences.noWormhole &&
        (vehicle.id === "wormhole" ||
          index === 1 ||
          (index === 0 && Math.random() < 0.68) ||
          (index === 2 && Math.random() < 0.38));
      const points = makeRoutePoints(
        origin,
        destination,
        index,
        `${state.origin}-${state.destination}-${index}`,
      );
      return {
        index,
        points,
        distance,
        earthYears,
        shipYears:
          vehicle.id === "warp"
            ? earthYears * 0.00078
            : Math.max(0.0002, earthYears / Math.max(1.2, vehicle.speedC * 6)),
        congestion: congestion[index],
        title: titles[index],
        chip: chips[index],
        wormholes: hasWormhole ? 1 : 0,
        wormholePoint: hasWormhole ? 0.3 + Math.random() * 0.3 : null,
        hazards: state.preferences.avoidHazard ? 0 : index === 0 ? 0 : 1,
      };
    });
  }

  function rebuildPlans({ fit = true } = {}) {
    state.plans = calculatePlans();
    state.selectedRoute = clamp(state.selectedRoute, 0, Math.max(0, state.plans.length - 1));
    state.activePlan = state.plans[state.selectedRoute] || null;
    if (state.activePlan && fit) map.setRoutePlans(state.plans, state.selectedRoute);
    return state.activePlan;
  }

  function renderEndpoints() {
    const origin = getDestination(state.origin);
    elements.originText.textContent =
      state.origin === "earth" ? `我的位置（${origin.name}）` : origin.name;
    const destination = state.destination ? getDestination(state.destination) : null;
    elements.destinationText.textContent = destination ? destination.name : "输入终点";
    elements.destinationText.classList.toggle("placeholder", !destination);

    $$(".endpoint.via", elements.routeScreen).forEach((row) => row.remove());
    const endpointList = $(".endpoint-list", elements.routeScreen);
    state.vias.forEach((viaId, index) => {
      const via = getDestination(viaId);
      if (!via) return;
      const button = document.createElement("button");
      button.className = "endpoint via";
      button.type = "button";
      button.dataset.removeVia = String(index);
      button.innerHTML = `<i class="endpoint-dot blue"></i><span>${escapeHTML(via.name)}</span><small>途经</small>`;
      endpointList.insertBefore(button, elements.destinationEndpoint);
    });
  }

  function renderModeTabs() {
    $$("[data-route-mode]", elements.routeModeTabs).forEach((button) => {
      button.classList.toggle("is-active", button.dataset.routeMode === state.mode);
    });
    elements.driveModeLabel.textContent = `驾船·${getVehicle().name}`;
  }

  function routeAI(plan, context = null) {
    const vehicle =
      vehicles.find((item) => item.id === context?.vehicleId) || getVehicle();
    const destination = getDestination(context?.destinationId || state.destination);
    const modeKey = context?.mode || state.mode;
    if (!plan || !destination) return { title: "", detail: "" };
    let routeState;
    if (state.preferences.avoidHazard && plan.hazards === 0) {
      routeState = "已为您避开高辐射区，全程畅通";
    } else if (plan.congestion >= 0.62) {
      routeState = "避开高辐射区，仍需经过拥堵航段";
    } else if (plan.congestion >= 0.33) {
      routeState = "已为您避开高辐射区，部分航段缓行";
    } else {
      routeState = "已为您避开高辐射区，全程畅通";
    }
    let detail;
    if (vehicle.id === "warp") {
      detail = `船上时间约${vehicle.shipTime}，地球上已过去${formatDuration(plan.earthYears)}`;
    } else {
      detail = `地球时间${formatDuration(plan.earthYears)}，舰上预计${vehicle.shipTime}`;
    }
    return {
      title: `${modes[modeKey].ai}：${routeState}`,
      detail,
    };
  }

  function renderRouteResults({ regenerate = true } = {}) {
    renderEndpoints();
    renderModeTabs();
    if (!state.destination || state.origin === state.destination) {
      state.plans = [];
      state.activePlan = null;
      elements.routeEmptyState.hidden = false;
      elements.routeResults.hidden = true;
      elements.routeSheet.classList.add("is-empty");
      elements.routeSheet.classList.remove("has-results");
      elements.routeScreen.classList.remove("has-results");
      elements.routeTabbar.style.removeProperty("display");
      map.setRouteEmpty();
      updateScaleUI();
      return;
    }

    if (regenerate || state.plans.length !== 3) {
      rebuildPlans({ fit: false });
    } else {
      state.activePlan = state.plans[state.selectedRoute] || state.plans[0];
    }
    elements.routeEmptyState.hidden = true;
    elements.routeResults.hidden = false;
    elements.routeSheet.classList.remove("is-empty");
    elements.routeSheet.classList.add("has-results");
    elements.routeScreen.classList.add("has-results");
    elements.routeCards.innerHTML = state.plans
      .map((plan, index) => {
        const distance = formatDistanceParts(plan.distance);
        return `
          <button class="route-card${index === state.selectedRoute ? " is-active" : ""}" type="button"
            data-route-index="${index}" aria-pressed="${index === state.selectedRoute}">
            <b>${distance.value}<small>${distance.unit}</small></b>
            <span class="eta">预计${formatDuration(plan.earthYears)}后到达</span>
            <span class="route-name">${escapeHTML(plan.title)}</span>
            <span class="route-chip ${index === 0 ? "recommended" : ""}">${escapeHTML(plan.chip)}</span>
          </button>`;
      })
      .join("");
    const ai = routeAI(state.activePlan);
    elements.aiTipTitle.textContent = ai.title;
    elements.aiTipDetail.textContent = ai.detail;
    map.setRoutePlans(state.plans, state.selectedRoute);
    updateScaleUI();
  }

  function updateScaleUI() {
    if (state.screen === "route" && !state.destination) {
      elements.routeScaleName.textContent = "行星系";
      elements.routeScaleLabel.textContent = "10000万公里";
      return;
    }
    if (state.screen === "route") {
      elements.routeScaleName.textContent = state.destination === "mars" ? "太阳系" : "近邻恒星";
      elements.routeScaleLabel.textContent = state.destination === "mars" ? "1000万公里" : "1光年";
      return;
    }
    const labels = {
      solar: ["太阳系", "1000万公里"],
      near: ["近邻恒星", "5光年"],
      bright: ["亮星", "50光年"],
      nebula: ["星云", "1000光年"],
      cluster: ["星团", "5000光年"],
      blackhole: ["黑洞", "10000光年"],
      exoplanet: ["系外行星", "50光年"],
      scifi: ["科幻坐标", "500光年"],
      easteregg: ["科幻彩蛋", "100万光年"],
      arm: ["旋臂", "10万光年"],
      galaxy: ["河外星系", "100万光年"],
      rank: ["扫星榜", "100光年"],
    };
    const value = labels[state.category] || labels.near;
    elements.scaleName.textContent = value[0];
    elements.scaleLabel.textContent = value[1];
  }

  function setDestination(id, options = {}) {
    const destination = getDestination(id);
    if (!destination) return;
    if (state.searchPurpose === "from" && options.fromSearch) {
      if (id === state.destination) {
        showToast("起点和终点不能是同一地点");
        return;
      }
      state.origin = id;
      renderEndpoints();
      if (state.destination) {
        state.selectedRoute = 0;
        renderRouteResults();
      }
      closeSearch();
      showScreen("route");
      return;
    }
    if (state.searchPurpose === "via" && options.fromSearch) {
      if (id === state.origin || id === state.destination) {
        showToast("途经点不能与起点或终点相同");
        return;
      }
      if (state.vias.length >= 3) {
        showToast("最多添加 3 个途经点");
        return;
      }
      state.vias.push(id);
      renderEndpoints();
      closeSearch();
      showScreen("route");
      showToast(`${destination.name}已加入途经点`);
      return;
    }
    if (id === state.origin) {
      showToast("您已在这个地点");
      return;
    }
    state.destination = id;
    state.selectedRoute = 0;
    closeSearch();
    showScreen("route");
    renderRouteResults();
  }

  function openSearch(purpose = "to") {
    state.searchPurpose = purpose;
    state.searchCategory = "";
    elements.searchPage.hidden = false;
    elements.statusbar.classList.add("is-dark");
    elements.destinationSearchInput.value = "";
    elements.clearSearchButton.hidden = true;
    const placeholders = {
      to: "输入终点，例如“半人马座α”",
      from: "输入起点",
      via: "添加途经点",
    };
    elements.destinationSearchInput.placeholder = placeholders[purpose] || placeholders.to;
    $$(".search-categories button", elements.searchPage).forEach((button) =>
      button.classList.remove("is-active"),
    );
    renderSearchResults();
    window.setTimeout(() => {
      if (window.matchMedia("(pointer: fine)").matches) {
        elements.destinationSearchInput.focus();
      }
    }, 120);
  }

  function closeSearch() {
    elements.searchPage.hidden = true;
    elements.destinationSearchInput.blur();
    elements.statusbar.classList.toggle("is-dark", state.screen === "mine");
  }

  function searchMatches(id, query) {
    const destination = getDestination(id);
    if (!destination) return false;
    if (!query) return true;
    const haystack = [
      destination.name,
      destination.sub,
      destination.aliases || "",
      destination.source || "",
      destination.code || "",
    ]
      .join(" ")
      .toLowerCase();
    return query
      .toLowerCase()
      .split(/\s+/)
      .filter(Boolean)
      .every((part) => haystack.includes(part));
  }

  function renderSearchResults() {
    const query = elements.destinationSearchInput.value.trim();
    let ids;
    if (query) {
      ids = Object.keys(destinationData).filter((id) => searchMatches(id, query));
    } else if (state.searchCategory) {
      ids = Object.entries(destinationData)
        .filter(([, destination]) => destination.categories.includes(state.searchCategory))
        .map(([id]) => id);
    } else {
      ids = hotDestinations;
    }
    const sectionTitle = $(".search-section-title", elements.searchPage);
    sectionTitle.textContent = query
      ? `搜索结果 · ${ids.length}`
      : state.searchCategory
        ? "分类目的地"
        : "热门目的地";
    elements.destinationResults.innerHTML = ids
      .map((id) => {
        const destination = getDestination(id);
        const typeLabel = {
          planet: "行星",
          star: "恒星",
          nebula: "星云",
          cluster: "星团",
          blackhole: "黑洞",
          galaxy: "星系",
        }[destination.type];
        const actionLabel =
          state.searchPurpose === "from"
            ? "设为起点"
            : state.searchPurpose === "via"
              ? "设为途经"
              : "路线";
        return `
          <button class="destination-row" type="button" data-destination="${id}">
            <span class="dest-icon ${getTypeClass(destination.type)}">${icon(getTypeIcon(destination.type))}</span>
            <span>
              <b>${escapeHTML(destination.name)}</b>
              <em>${typeLabel} · ${escapeHTML(destination.sub)}${destination.source ? ` · ${escapeHTML(destination.source)}` : ""}${id !== state.origin ? ` · 距你 ${formatDistance(destination.distanceLy)}` : " · 当前位置"}</em>
            </span>
            <span class="go-pill">${icon("navigation")}${actionLabel}</span>
          </button>`;
      })
      .join("");
    elements.searchEmpty.hidden = ids.length > 0;
  }

  function showScreen(name) {
    state.screen = name;
    [elements.homeScreen, elements.routeScreen, elements.navScreen, elements.mineScreen].forEach(
      (screen) => {
        screen.hidden = true;
        screen.classList.remove("is-active");
      },
    );
    const screen = {
      home: elements.homeScreen,
      route: elements.routeScreen,
      nav: elements.navScreen,
      mine: elements.mineScreen,
    }[name];
    if (screen) {
      screen.hidden = false;
      screen.classList.add("is-active");
    }
    elements.statusbar.classList.toggle("is-dark", name === "mine");
    elements.statusbar.classList.toggle("statusbar-map", name !== "mine");
    if (name === "home") {
      map.setMode("home");
      map.setCategory(state.category);
      map.setView({
        x: map.homeCamera.x,
        y: map.homeCamera.y,
        scale: map.homeCamera.scale,
        rot: 0,
        anchorY: map.homeCamera.anchorY,
      });
      updateScaleUI();
    } else if (name === "route") {
      renderModeTabs();
      renderRouteResults();
    } else if (name === "mine") {
      updateSettingsInputs();
    }
    closeModal();
  }

  function setMode(mode, { showRoute = true } = {}) {
    state.mode = mode;
    renderModeTabs();
    if (showRoute) showScreen("route");
  }

  function updateSettingsInputs() {
    elements.navStyleSelect.value = state.settings.navStyle;
    elements.distanceUnitSelect.value = state.settings.distanceUnit;
    elements.voiceEnabledInput.checked = state.settings.voiceEnabled;
    elements.voiceRateInput.value = state.settings.voiceRate;
    elements.voiceRateLabel.textContent = `${state.settings.voiceRate.toFixed(1)}×`;
    elements.warningLevelSelect.value = state.settings.warningLevel;
    $$("[data-theme-value]").forEach((button) => {
      button.classList.toggle("is-active", button.dataset.themeValue === state.settings.theme);
    });
  }

  function updateVoiceButton() {
    const enabled =
      state.screen === "nav" && state.nav
        ? state.nav.voiceEnabled !== false
        : state.settings.voiceEnabled;
    if (elements.voiceToggleButton) {
      elements.voiceToggleButton.classList.toggle("is-muted", !enabled);
      const use = $("#voiceIcon use");
      if (use) use.setAttribute("href", enabled ? "#i-volume" : "#i-volume-off");
    }
  }

  function refreshVoices() {
    if (!elements.voiceSelect) return;
    elements.voiceSelect.innerHTML = Object.entries(VOICE_PACKS)
      .map(
        ([id, pack]) =>
          `<option value="pack:${id}">${escapeHTML(pack.label)}</option>`,
      )
      .join("");
    elements.voiceSelect.value = state.settings.voiceURI;
  }

  async function unlockVoiceAudio() {
    if (voiceAudioUnlockPromise) return voiceAudioUnlockPromise;
    voiceAudioUnlockPromise = (async () => {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return null;
      if (!voiceAudioContext) {
        voiceAudioContext = new AudioContextClass();
        voiceAudioContext.onstatechange = () => {
          state.audioUnlocked = voiceAudioContext?.state === "running";
          if (voiceAudioContext?.state === "suspended") {
            voiceAudioUnlockPromise = null;
          }
        };
      }
      if (voiceAudioContext.state === "suspended") {
        await voiceAudioContext.resume();
      }
      if (!state.audioUnlocked) {
        const silence = voiceAudioContext.createBuffer(
          1,
          1,
          voiceAudioContext.sampleRate,
        );
        const source = voiceAudioContext.createBufferSource();
        source.buffer = silence;
        source.connect(voiceAudioContext.destination);
        source.start(0);
      }
      state.audioUnlocked = voiceAudioContext.state === "running";
      return voiceAudioContext;
    })().catch(() => {
      voiceAudioUnlockPromise = null;
      return null;
    });
    return voiceAudioUnlockPromise;
  }

  function stopVoicePlayback() {
    if (!activeVoiceSource) return;
    try {
      activeVoiceSource.stop();
    } catch {
      // A source can only be stopped once.
    }
    activeVoiceSource = null;
  }

  async function loadVoiceBuffer(clipKey) {
    const packId = state.settings.voiceURI.replace(/^pack:/, "") || "female";
    const pack = VOICE_PACKS[packId] || VOICE_PACKS.female;
    const cacheKey = `${pack.folder}/${clipKey}`;
    if (voiceBufferCache.has(cacheKey)) return voiceBufferCache.get(cacheKey);
    const context = await unlockVoiceAudio();
    if (!context) throw new Error("Web Audio is unavailable");
    const response = await fetch(`./assets/voice/${pack.folder}/${clipKey}.mp3`);
    if (!response.ok) throw new Error(`voice clip ${clipKey} is unavailable`);
    const bytes = await response.arrayBuffer();
    const buffer = await context.decodeAudioData(bytes);
    voiceBufferCache.set(cacheKey, buffer);
    return buffer;
  }

  async function playVoiceClip(clipKey, { interrupt = true } = {}) {
    if (!state.settings.voiceEnabled || !clipKey) return false;
    try {
      const context = await unlockVoiceAudio();
      if (!context) return false;
      if (context.state !== "running") return false;
      const packId = state.settings.voiceURI.replace(/^pack:/, "") || "female";
      const pack = VOICE_PACKS[packId] || VOICE_PACKS.female;
      const buffer = await loadVoiceBuffer(clipKey);
      if (interrupt) stopVoicePlayback();
      const source = context.createBufferSource();
      const filter = context.createBiquadFilter();
      filter.type = "highshelf";
      filter.frequency.value = 2400;
      filter.gain.value = (pack.filter - 1) * 3;
      source.buffer = buffer;
      source.playbackRate.value = pack.rate * state.settings.voiceRate;
      source.connect(filter);
      filter.connect(context.destination);
      source.onended = () => {
        if (activeVoiceSource === source) activeVoiceSource = null;
      };
      activeVoiceSource = source;
      state.lastVoiceClip = clipKey;
      source.start();
      return true;
    } catch {
      return false;
    }
  }

  function speak(_text, { interrupt = true, clip = null } = {}) {
    return playVoiceClip(clip, { interrupt });
  }

  function modalCloseButton() {
    return `<button class="modal-close" id="modalCloseInline" type="button" aria-label="关闭">${icon("close")}</button>`;
  }

  function openModal(kind) {
    let content = "";
    if (kind === "vehicle") {
      content = `
        <div class="modal-heading">
          <h2>选择载具</h2>
          <p>不同飞船的巡航速度、通行规则与舰上时间不同</p>
        </div>
        <div class="vehicle-list">
          ${vehicles
            .map(
              (vehicle) => `
                <button class="vehicle-option${vehicle.id === state.vehicle ? " is-active" : ""}"
                  type="button" data-vehicle="${vehicle.id}">
                  <span class="vehicle-picture">${icon(vehicle.icon)}</span>
                  <span class="vehicle-copy">
                    <b>${vehicle.name}<i>${vehicle.speedText}</i></b>
                    <em>${vehicle.description}</em>
                  </span>
                  <span class="vehicle-check">${vehicle.id === state.vehicle ? icon("flag") : ""}</span>
                </button>`,
            )
            .join("")}
        </div>`;
    } else if (kind === "preferences") {
      content = `
        <div class="modal-heading">
          <h2>航线偏好</h2>
          <p>偏好会改变规划结果，但不会更改手动选中的目的地</p>
        </div>
        <div class="preferences-list">
          ${[
            ["avoidHazard", "避开高辐射区", "绕开黑洞、脉冲星与磁星周边危险空域"],
            ["noWormhole", "不走虫洞", "全程常规航道，航程会更长"],
            ["avoidTraffic", "躲避拥堵", "优先选择飞船较少的航道"],
            ["trunkFirst", "主航道优先", "尽量使用已认证的恒星际主航道"],
          ]
            .map(
              ([key, title, note]) => `
                <div class="preference-row">
                  <span><b>${title}</b><em>${note}</em></span>
                  <label class="switch"><input type="checkbox" data-preference="${key}"
                    ${state.preferences[key] ? "checked" : ""}><i></i></label>
                </div>`,
            )
            .join("")}
        </div>`;
    } else if (kind === "steps") {
      const destination = getDestination(state.destination);
      const plan = state.activePlan;
      const labels = [
        ["up", "沿当前航道直行", "驶离地球引力圈"],
        ["turn-right", "右转 18°", "进入太阳—目的地主航道"],
        ["up", "保持直线航行", "通过星际导航检查点"],
        ["turn-left", "左转 12°", "绕开高辐射区"],
        [plan?.wormholes ? "overview" : "up", plan?.wormholes ? "进入虫洞放行区" : "保持航道", "深空通讯已同步"],
        ["flag", `抵达${destination?.name || "目的地"}`, "导航结束"],
      ];
      content = `
        <div class="modal-heading">
          <h2>航段详情${plan ? ` · 全程${formatDistance(plan.distance)}` : ""}</h2>
          <p>${modes[state.mode].name} · ${getVehicle().name}</p>
        </div>
        <div class="step-list">
          ${labels
            .map(
              ([symbol, title, note], index) => `
                <div class="step-row">
                  <span class="step-symbol">${icon(symbol)}</span>
                  <span class="step-copy"><b>${escapeHTML(title)}</b><em>${note}${index ? ` · 第 ${index} 航段` : ""}</em></span>
                </div>`,
            )
            .join("")}
        </div>`;
    } else if (kind === "layers") {
      content = `
        <div class="modal-heading"><h2>星图图层</h2><p>显示或隐藏当前层级的导航信息</p></div>
        <div class="layers-panel">
          <label><input type="checkbox" data-layer="routes" ${state.layers.routes ? "checked" : ""}>星际航道网</label>
          <label><input type="checkbox" data-layer="places" ${state.layers.places ? "checked" : ""}>星球与恒星标注</label>
          <label><input type="checkbox" data-layer="orbits" ${state.layers.orbits ? "checked" : ""}>轨道与引力边界</label>
        </div>`;
    } else if (kind === "rank") {
      content = `
        <div class="modal-heading"><h2>扫星榜</h2><p>根据近期搜索与跃迁热度生成</p></div>
        <div class="destination-results">
          ${hotDestinations
            .map((id, index) => {
              const destination = getDestination(id);
              return `<button class="destination-row" type="button" data-rank-destination="${id}">
                <span class="rank-number">${String(index + 1).padStart(2, "0")}</span>
                <span class="dest-icon ${getTypeClass(destination.type)}">${icon(getTypeIcon(destination.type))}</span>
                <span><b>${destination.name}</b><em>${destination.sub} · ${formatDistance(destination.distanceLy)}</em></span>
                <span class="go-pill">${icon("navigation")}路线</span>
              </button>`;
            })
            .join("")}
        </div>`;
    } else if (kind === "work") {
      content = `
        <div class="modal-heading"><h2>设置公司的位置</h2><p>快捷回家与通勤会使用已设置地点</p></div>
        <div class="quick-destinations modal-destinations">
          ${["mars", "acen", "sirius", "m42", "trisolaris", "trappist"]
            .map((id) => `<button type="button" data-work="${id}">${getDestination(id).name}</button>`)
            .join("")}
        </div>`;
    } else if (kind === "scale") {
      content = `
        <div class="modal-heading"><h2>地图比例尺</h2><p>快速切换星图观察尺度</p></div>
        <div class="quick-destinations modal-destinations">
          <button type="button" data-scale-view="solar">行星系 · 1000万公里</button>
          <button type="button" data-scale-view="near">近邻恒星 · 5光年</button>
          <button type="button" data-scale-view="bright">亮星 · 50光年</button>
          <button type="button" data-scale-view="galaxy">河外星系 · 100万光年</button>
        </div>`;
    } else if (kind === "exit") {
      content = `
        <div class="modal-heading"><h2>退出本次导航？</h2><p>当前位置和航线规划会保留，可随时继续。</p></div>
        <div class="route-actions modal-route-actions">
          <button class="button soft grow" type="button" data-modal-close>继续导航</button>
          <button class="button primary grow" type="button" data-confirm-exit>确认退出</button>
        </div>`;
    }
    elements.modalContent.innerHTML = `${modalCloseButton()}${content}`;
    elements.modalBackdrop.hidden = false;
    elements.modalSheet.hidden = false;
  }

  function closeModal() {
    elements.modalBackdrop.hidden = true;
    elements.modalSheet.hidden = true;
    elements.modalContent.innerHTML = "";
  }

  function bindSharedEvents() {
    elements.homeSearchButton.addEventListener("click", () => openSearch("to"));
    elements.profileButton.addEventListener("click", () => showScreen("mine"));
    elements.mineBackButton.addEventListener("click", () => showScreen("home"));
    elements.mineUsernameButton.addEventListener("click", () => {
      if (!state.viewer) {
        openIdentityConsent();
      } else {
        showToast("昵称与头像已通过 B站 Toy SDK 授权");
      }
    });
    elements.identityConsentClose.addEventListener("click", () => closeIdentityConsent());
    elements.identityDeclineButton.addEventListener("click", () => closeIdentityConsent());
    elements.identityAllowButton.addEventListener("click", requestBiliIdentity);
    elements.identityConsentLayer.addEventListener("click", (event) => {
      if (event.target === elements.identityConsentLayer) closeIdentityConsent();
    });
    elements.routeSearchButton.addEventListener("click", () => openSearch("to"));
    elements.destinationEndpoint.addEventListener("click", () => openSearch("to"));
    elements.originEndpoint.addEventListener("click", () => openSearch("from"));
    elements.routeBackButton.addEventListener("click", () => showScreen("home"));
    elements.addStopButton.addEventListener("click", () => openSearch("via"));
    elements.languageButton.addEventListener("click", () => {
      state.language = state.language === "zh" ? "en" : "zh";
      elements.languageButton.textContent = state.language === "zh" ? "EN" : "中";
      showToast(state.language === "en" ? "English map labels are a preview" : "已切换为中文");
    });

    elements.categoryChips.addEventListener("click", (event) => {
      const button = event.target.closest("[data-category]");
      if (!button) return;
      const category = button.dataset.category;
      if (category === "rank") {
        $$("[data-category]", elements.categoryChips).forEach((chip) =>
          chip.classList.toggle("active", chip === button),
        );
        openModal("rank");
        return;
      }
      state.category = category;
      $$("[data-category]", elements.categoryChips).forEach((chip) =>
        chip.classList.toggle("active", chip === button),
      );
      map.setCategory(category);
      updateScaleUI();
    });

    elements.zoomInButton.addEventListener("click", () => map.zoomBy(1.28));
    elements.zoomOutButton.addEventListener("click", () => map.zoomBy(0.78));
    elements.locateButton.addEventListener("click", () => {
      map.resetHome();
      showToast("已定位到太阳系");
    });
    elements.routeLocateButton.addEventListener("click", () => {
      if (state.activePlan) map.fitPath(state.activePlan.points, 142, 235);
    });
    elements.scaleSelectButton.addEventListener("click", () => openModal("scale"));
    elements.routeScaleButton.addEventListener("click", () => openModal("scale"));

    elements.layersButton.addEventListener("click", () => openModal("layers"));
    elements.routeLayersButton.addEventListener("click", () => openModal("layers"));
    const toggleTraffic = () => {
      state.traffic = !state.traffic;
      map.traffic = state.traffic;
      elements.trafficButton.classList.toggle("is-on", state.traffic);
      elements.routeTrafficButton.classList.toggle("is-on", state.traffic);
      showToast(state.traffic ? "路况已显示：绿色畅通，黄色缓行，红色拥堵" : "路况图层已关闭");
    };
    elements.trafficButton.addEventListener("click", toggleTraffic);
    elements.routeTrafficButton.addEventListener("click", toggleTraffic);
    elements.reachableButton.addEventListener("click", () => {
      state.reachable = !state.reachable;
      map.reachable = state.reachable;
      elements.reachableButton.classList.toggle("is-on", state.reachable);
      showToast(state.reachable ? "已标出当前飞船可达地点" : "可达范围已关闭");
    });

    elements.homeSheetGrabber.addEventListener("click", () => {
      elements.homeSheet.classList.toggle("is-open");
      elements.homeSheetGrabber.setAttribute(
        "aria-label",
        elements.homeSheet.classList.contains("is-open") ? "收起快捷面板" : "展开快捷面板",
      );
    });

    elements.homeModes.addEventListener("click", (event) => {
      const button = event.target.closest("[data-mode]");
      if (!button) return;
      setMode(button.dataset.mode, { showRoute: true });
    });

    $$("[data-tab]").forEach((button) => {
      button.addEventListener("click", () => {
        if (button.dataset.tab === "route" && !state.destination) {
          showScreen("route");
        } else if (button.dataset.tab === "route") {
          showScreen("route");
        } else {
          showScreen(button.dataset.tab);
        }
      });
    });

    $$("[data-destination]").forEach((button) => {
      button.addEventListener("click", () => setDestination(button.dataset.destination));
    });

    elements.workCard.addEventListener("click", () => {
      if (!state.workDestination) {
        openModal("work");
      } else {
        setDestination(state.workDestination);
      }
    });

    elements.swapButton.addEventListener("click", () => {
      if (!state.destination) {
        showToast("请先输入终点");
        return;
      }
      const previous = state.origin;
      state.origin = state.destination;
      state.destination = previous;
      state.vias = [];
      state.selectedRoute = 0;
      renderRouteResults();
      showToast("已交换起点与终点");
    });

    elements.routeModeTabs.addEventListener("click", (event) => {
      const button = event.target.closest("[data-route-mode]");
      if (!button) return;
      const mode = button.dataset.routeMode;
      if (mode === "drive" && state.mode === "drive") {
        openModal("vehicle");
        return;
      }
      setMode(mode, { showRoute: false });
      renderRouteResults();
    });

    elements.routeCards.addEventListener("click", (event) => {
      const button = event.target.closest("[data-route-index]");
      if (!button) return;
      state.selectedRoute = Number(button.dataset.routeIndex);
      state.activePlan = state.plans[state.selectedRoute];
      renderRouteResults({ regenerate: false });
      map.selectPlan(state.selectedRoute);
    });
    elements.preferenceButton.addEventListener("click", () => openModal("preferences"));
    elements.stepsButton.addEventListener("click", () => openModal("steps"));
    elements.routeShareButton.addEventListener("click", openShareSheet);
    elements.mineShareButton.addEventListener("click", openShareSheet);

    elements.searchBackButton.addEventListener("click", closeSearch);
    elements.destinationSearchInput.addEventListener("input", () => {
      elements.clearSearchButton.hidden = !elements.destinationSearchInput.value;
      renderSearchResults();
    });
    elements.clearSearchButton.addEventListener("click", () => {
      elements.destinationSearchInput.value = "";
      elements.clearSearchButton.hidden = true;
      renderSearchResults();
      elements.destinationSearchInput.focus();
    });
    elements.searchCategories.addEventListener("click", (event) => {
      const button = event.target.closest("[data-category]");
      if (!button) return;
      const category = button.dataset.category;
      state.searchCategory = state.searchCategory === category ? "" : category;
      $$("[data-category]", elements.searchCategories).forEach((chip) =>
        chip.classList.toggle("is-active", chip.dataset.category === state.searchCategory),
      );
      elements.destinationSearchInput.value = "";
      elements.clearSearchButton.hidden = true;
      renderSearchResults();
    });
    elements.destinationResults.addEventListener("click", (event) => {
      const button = event.target.closest("[data-destination]");
      if (!button) return;
      setDestination(button.dataset.destination, { fromSearch: true });
    });
    elements.currentLocationButton.addEventListener("click", () => {
      if (state.searchPurpose === "from" || state.searchPurpose === "via") {
        state.origin = "earth";
        renderEndpoints();
        closeSearch();
        showScreen("route");
        showToast("我的位置已设为地球");
      } else {
        showToast("您当前就在地球");
      }
    });

    $(".endpoint-list", elements.routeScreen).addEventListener("click", (event) => {
      const via = event.target.closest("[data-remove-via]");
      if (!via) return;
      const index = Number(via.dataset.removeVia);
      const removed = state.vias.splice(index, 1)[0];
      renderEndpoints();
      showToast(`${getDestination(removed)?.name || "途经点"}已移除`);
    });

    elements.modalBackdrop.addEventListener("click", closeModal);
    elements.modalCloseButton.addEventListener("click", closeModal);
    elements.modalContent.addEventListener("click", (event) => {
      if (event.target.closest("#modalCloseInline, [data-modal-close]")) {
        closeModal();
        return;
      }
      const vehicle = event.target.closest("[data-vehicle]");
      if (vehicle) {
        state.vehicle = vehicle.dataset.vehicle;
        state.selectedRoute = 0;
        closeModal();
        renderModeTabs();
        renderRouteResults();
        showToast(`已切换为${getVehicle().name}`);
        return;
      }
      const rankDestination = event.target.closest("[data-rank-destination]");
      if (rankDestination) {
        closeModal();
        setDestination(rankDestination.dataset.rankDestination);
        return;
      }
      const work = event.target.closest("[data-work]");
      if (work) {
        state.workDestination = work.dataset.work;
        $("em", elements.workCard).textContent = getDestination(state.workDestination).name;
        closeModal();
        showToast(`公司位置已设为${getDestination(state.workDestination).name}`);
        return;
      }
      const scaleView = event.target.closest("[data-scale-view]");
      if (scaleView) {
        state.category = scaleView.dataset.scaleView;
        map.setCategory(state.category);
        $$("[data-category]", elements.categoryChips).forEach((chip) =>
          chip.classList.toggle("active", chip.dataset.category === state.category),
        );
        updateScaleUI();
        closeModal();
        return;
      }
      if (event.target.closest("[data-confirm-exit]")) {
        closeModal();
        exitNavigation();
      }
    });
    elements.modalContent.addEventListener("change", (event) => {
      const preference = event.target.closest("[data-preference]");
      if (preference) {
        state.preferences[preference.dataset.preference] = preference.checked;
        state.selectedRoute = 0;
        renderRouteResults();
        showToast("航线偏好已更新");
      }
      const layer = event.target.closest("[data-layer]");
      if (layer) {
        state.layers[layer.dataset.layer] = layer.checked;
        map.layers = state.layers;
      }
    });

    elements.navStyleSelect.addEventListener("change", () => {
      state.settings.navStyle = elements.navStyleSelect.value;
      applySettings();
      persistSettings();
    });
    elements.distanceUnitSelect.addEventListener("change", () => {
      state.settings.distanceUnit = elements.distanceUnitSelect.value;
      persistSettings();
      renderRouteResults();
      updateNavigationHUD(true);
    });
    elements.voiceEnabledInput.addEventListener("change", () => {
      state.settings.voiceEnabled = elements.voiceEnabledInput.checked;
      if (state.nav) state.nav.voiceEnabled = state.settings.voiceEnabled;
      persistSettings();
      updateVoiceButton();
    });
    elements.voiceSelect.addEventListener("change", () => {
      state.settings.voiceURI = elements.voiceSelect.value;
      persistSettings();
    });
    elements.voiceRateInput.addEventListener("input", () => {
      state.settings.voiceRate = clamp(Number(elements.voiceRateInput.value), 0.7, 1.3);
      elements.voiceRateLabel.textContent = `${state.settings.voiceRate.toFixed(1)}×`;
      persistSettings();
    });
    elements.testVoiceButton.addEventListener("click", () => {
      void unlockVoiceAudio();
      speak("", { clip: "voice_ready" });
    });
    elements.warningLevelSelect.addEventListener("change", () => {
      state.settings.warningLevel = elements.warningLevelSelect.value;
      persistSettings();
    });
    $$("[data-theme-value]").forEach((button) => {
      button.addEventListener("click", () => {
        state.settings.theme = button.dataset.themeValue;
        applySettings();
        persistSettings();
      });
    });

    elements.alertCollapse.addEventListener("click", () => {
      elements.alertLayer.classList.toggle("is-collapsed");
    });
    elements.alertIgnoreButton.addEventListener("click", () => closeWarning("keep"));
    elements.alertActionButton.addEventListener("click", () => closeWarning("action"));
    elements.voiceToggleButton.addEventListener("click", () => {
      if (state.nav) {
        state.nav.voiceEnabled = !state.nav.voiceEnabled;
        state.settings.voiceEnabled = state.nav.voiceEnabled;
        if (!state.nav.voiceEnabled) stopVoicePlayback();
      } else {
        state.settings.voiceEnabled = !state.settings.voiceEnabled;
      }
      persistSettings();
      updateVoiceButton();
    });
    elements.playbackButton.addEventListener("click", () => {
      if (!state.nav) return;
      state.nav.playback = state.nav.playback === 1 ? 2 : state.nav.playback === 2 ? 4 : 1;
      elements.playbackLabel.textContent = `${state.nav.playback}×`;
      showToast(`导航动画速度 ${state.nav.playback}×`);
    });
    elements.overviewButton.addEventListener("click", toggleNavigationOverview);
    elements.resumeButton.addEventListener("click", resumeNavigation);
    elements.exitNavigationButton.addEventListener("click", () => openModal("exit"));
    elements.arrivalCloseButton.addEventListener("click", () => {
      elements.arrivalLayer.hidden = true;
      window.setTimeout(showCompletionShare, 260);
    });
    elements.arrivalDoneButton.addEventListener("click", finishArrival);
    elements.followPromptClose.addEventListener("click", () => hideFollowPrompt());
    elements.followLaterButton.addEventListener("click", () => hideFollowPrompt());
    elements.followAuthorButton.addEventListener("click", openAuthorSpace);
    elements.followPromptLayer.addEventListener("click", (event) => {
      if (event.target === elements.followPromptLayer) hideFollowPrompt();
    });
    elements.followAuthorSettingsButton.addEventListener("click", openAuthorSpace);
    elements.shareCloseButton.addEventListener("click", closeShareSheet);
    elements.savePosterButton.addEventListener("click", savePoster);
    elements.sharePosterButton.addEventListener("click", sharePoster);

    window.addEventListener("resize", () => map.resize());
    window.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        if (!elements.identityConsentLayer.hidden) closeIdentityConsent();
        else if (!elements.followPromptLayer.hidden) hideFollowPrompt();
        else if (!elements.shareSheet.hidden) closeShareSheet();
        else if (!elements.modalSheet.hidden) closeModal();
        else if (!elements.searchPage.hidden) closeSearch();
      }
    });
    document.addEventListener(
      "pointerdown",
      () => {
        void unlockVoiceAudio();
      },
      { capture: true, passive: true },
    );
  }

  function buildMilestones(destination) {
    const destinationName = destination?.name || "目的地";
    return [
      { at: 0, icon: "up", text: "穿越柯伊伯带", speech: "保持航线，前方穿越柯伊伯带。", clip: "kuiper" },
      { at: 0.075, icon: "up", text: "沿星际主航道直行", speech: "沿星际主航道保持直行。", clip: "main_lane" },
      { at: 0.19, icon: "turn-right", text: "右转 18°进入恒星际航道", speech: "前方右转十八度，进入恒星际航道。", clip: "turn_right_18" },
      { at: 0.34, icon: "up", text: "沿银河系旋臂直行", speech: "沿银河系旋臂继续直行。", clip: "arm_straight" },
      { at: 0.48, icon: "turn-left", text: "左转 12°，绕开高辐射区", speech: "前方左转十二度，已自动绕开高辐射区。", clip: "turn_left_12" },
      { at: 0.62, icon: "up", text: "穿越半人马座星际云", speech: "正在穿越星际云，船体防护状态正常。", clip: "star_cloud" },
      { at: 0.77, icon: "turn-right", text: "右转 8°，进入目的地引力圈", speech: "前方右转八度，进入目的地引力圈。", clip: "turn_right_8" },
      { at: 0.9, icon: "up", text: "开始减速，准备抵达", speech: "开始减速，准备抵达。", clip: "slow_down" },
      { at: 1, icon: "flag", text: `抵达${destinationName}`, speech: `已到达目的地${destinationName}。`, clip: "arrived" },
    ];
  }

  function startNavigation() {
    if (!state.activePlan || !state.destination) {
      showToast("请先选择一个目的地");
      return;
    }
    if (state.screen === "mine") elements.searchPage.hidden = true;
    const plan = state.activePlan;
    const destination = getDestination(state.destination);
    const vehicle = getVehicle();
    void unlockVoiceAudio();
    const milestones = buildMilestones(destination);
    const randomGate = plan.wormholePoint ?? 0.3 + Math.random() * 0.3;
    state.nav = {
      plan,
      destination,
      vehicle,
      milestones,
      progress: 0,
      elapsed: 0,
      duration: 86000,
      durationSeconds: 86,
      playback: 1,
      voiceEnabled: state.settings.voiceEnabled,
      overview: false,
      warping: false,
      warpStart: 0,
      warpEntryProgress: randomGate,
      crossedWormhole: !plan.wormholes,
      completed: false,
      currentMilestone: 0,
      lastMilestoneSpoken: -1,
      nextWarningAt: 4.5 + Math.random() * 4.5,
      warningBudget: 2 + Math.floor(Math.random() * 3),
      warningCount: 0,
      usedHazards: [],
      talkUntil: 0,
      talkText: "",
      routeColor: state.traffic ? "#27d57e" : "#5ca9ff",
    };
    elements.arrivalLayer.hidden = true;
    elements.alertLayer.hidden = true;
    elements.navScreen.classList.remove("is-warping");
    elements.resumeButton.hidden = true;
    elements.playbackLabel.textContent = "1×";
    elements.navCards.innerHTML = "";
    elements.navProgressBar.style.width = "0%";
    map.startNavigation(plan);
    showScreen("nav");
    updateNavigationHUD(true);
    renderNavigationCards();
    updateVoiceButton();
    speak("", { clip: "start" });
  }

  function instructionProgress(nav, progress) {
    let index = 0;
    for (let cursor = 0; cursor < nav.milestones.length; cursor += 1) {
      if (progress + 0.0001 >= nav.milestones[cursor].at) index = cursor;
    }
    return index;
  }

  function aheadDistance(nav, progress) {
    if (progress < 0.028) return { value: "48.81", unit: "亿公里" };
    let index = 0;
    while (index < nav.milestones.length - 1 && progress >= nav.milestones[index].at) {
      index += 1;
    }
    const current = nav.milestones[Math.max(0, index - 1)];
    const next = nav.milestones[index];
    const interval = Math.max(0.0001, next.at - current.at);
    const localProgress = 1 - clamp((progress - current.at) / interval, 0, 1);
    const segmentDistance = nav.plan.distance * Math.max(0.0000001, interval);
    return formatDistanceParts(Math.max(segmentDistance * localProgress, nav.plan.distance * 0.00002));
  }

  function updateNavigationHUD(force = false) {
    const nav = state.nav;
    if (!nav) return;
    const progress = clamp(nav.progress, 0, 1);
    const destination = nav.destination;
    const currentIndex = instructionProgress(nav, progress);
    const current = nav.milestones[currentIndex];
    const next = nav.milestones[Math.min(nav.milestones.length - 1, currentIndex + 1)];
    nav.currentMilestone = currentIndex;

    if (progress >= 1 || nav.completed) {
      elements.navAheadValue.textContent = "已到达";
      elements.navAheadUnit.textContent = "";
      $(".after-word", elements.navHead).style.display = "none";
      elements.navInstruction.textContent = destination.name;
      elements.navRemaining.textContent = "0光年";
      elements.navRemainingTime.textContent = "已抵达";
      elements.navModeInfo.textContent = `${modes[state.mode].title} · 已到达`;
    } else if (nav.warping) {
      elements.navAheadValue.textContent = "跨维";
      elements.navAheadUnit.textContent = "航行中";
      $(".after-word", elements.navHead).style.display = "none";
      elements.navInstruction.textContent = "正在穿越虫洞";
      elements.navRemaining.textContent = formatDistance(nav.plan.distance * (1 - progress), false);
      elements.navRemainingTime.textContent = formatDuration(
        nav.plan.earthYears * (1 - progress),
      );
      elements.navModeInfo.textContent = `${modes[state.mode].title} · 虫洞跃迁中`;
    } else {
      const ahead = aheadDistance(nav, progress);
      elements.navAheadValue.textContent = ahead.value;
      elements.navAheadUnit.textContent = ahead.unit;
      $(".after-word", elements.navHead).style.display = "";
      elements.navInstruction.textContent = current.text;
      elements.navRemaining.textContent = formatDistance(nav.plan.distance * (1 - progress), false);
      elements.navRemainingTime.textContent = formatDuration(
        nav.plan.earthYears * (1 - progress),
      );
      elements.navModeInfo.textContent = `${modes[state.mode].title} · ${currentArrivalText(nav.plan.earthYears)}`;
    }

    const iconName = nav.warping ? "overview" : current.icon;
    elements.navTurnIcon.innerHTML = icon(iconName);
    elements.navThenIcon.setAttribute("href", `#i-${next.icon}`);
    elements.navLane.textContent = nav.warping
      ? "虫洞航道 · 跨维跃迁"
      : state.origin === "earth"
        ? `太阳—${destination.name}航道`
        : `${getDestination(state.origin)?.name || "出发地"}—${destination.name}航道`;
    elements.speedValue.textContent =
      nav.vehicle.speedC >= 1 ? nav.vehicle.speedC.toFixed(2) : nav.vehicle.speedC.toFixed(2);
    elements.speedUnit.textContent = "c";
    elements.navProgressBar.style.width = `${progress * 100}%`;

    if (currentIndex !== nav.lastMilestoneSpoken && progress > 0.006) {
      nav.lastMilestoneSpoken = currentIndex;
      if (currentIndex > 0 && nav.voiceEnabled) {
        speak(current.speech, { interrupt: false, clip: current.clip });
        nav.talkUntil = performance.now() + 6200;
        nav.talkText =
          currentIndex === 6
            ? "船体已进入减速程序，目的地引力圈锁定"
            : `${destination.name}航线检查点已通过`;
        renderNavigationCards();
      }
    } else if (force) {
      renderNavigationCards();
    }
  }

  function renderNavigationCards() {
    const nav = state.nav;
    if (!nav || nav.completed) {
      elements.navCards.innerHTML = "";
      return;
    }
    if (nav.warping) {
      elements.navCards.innerHTML = `
        <div class="nav-card gate">${icon("overview")}<b>虫洞放行区</b>
          <span>跃迁窗口稳定 · 正在通过爱因斯坦-罗森桥</span>
        </div>`;
      return;
    }
    const now = performance.now();
    if (nav.talkUntil > now && nav.talkText) {
      elements.navCards.innerHTML = `
        <div class="nav-card talk">${icon("ai")}<b>${escapeHTML(nav.destination.name)}<i>途经提示</i></b>
          <span>${escapeHTML(nav.talkText)}</span>
        </div>`;
      return;
    }
    if (
      nav.plan.wormholes &&
      !nav.crossedWormhole &&
      nav.progress > nav.warpEntryProgress - 0.06
    ) {
      elements.navCards.innerHTML = `
        <div class="nav-card gate">${icon("overview")}<b>虫洞放行区</b>
          <span>前方跃迁窗口已开启 · 保持当前航道</span>
        </div>`;
      return;
    }
    elements.navCards.innerHTML = "";
  }

  function enterWormhole() {
    const nav = state.nav;
    if (!nav || nav.crossedWormhole) return;
    nav.warping = true;
    nav.crossedWormhole = true;
    nav.warpStart = performance.now();
    elements.navScreen.classList.add("is-warping");
    elements.alertLayer.hidden = true;
    if (nav.voiceEnabled) {
      speak("", { interrupt: true, clip: "wormhole_open" });
    }
    renderNavigationCards();
  }

  function finishNavigation() {
    const nav = state.nav;
    if (!nav || nav.completed) return;
    nav.completed = true;
    nav.progress = 1;
    nav.warping = false;
    rememberCompletedJourney(nav);
    elements.navScreen.classList.remove("is-warping");
    closeWarning("silent");
    const end = nav.plan.points[nav.plan.points.length - 1];
    const previous = nav.plan.points[Math.max(0, nav.plan.points.length - 2)];
    map.setNavSample(
      { ...end, angle: Math.atan2(end.y - previous.y, end.x - previous.x) },
      Math.atan2(end.y - previous.y, end.x - previous.x),
      false,
      nav.overview,
    );
    updateNavigationHUD(true);
    elements.arrivalDestination.textContent = nav.destination.name;
    elements.arrivalVehicle.textContent = `${nav.vehicle.name} · ${modes[state.mode].name}导航`;
    elements.arrivalDistance.textContent = formatDistance(nav.plan.distance);
    elements.arrivalEarthTime.textContent = formatDuration(nav.plan.earthYears);
    elements.arrivalShipTime.textContent = nav.vehicle.shipTime;
    elements.arrivalLayer.hidden = false;
    state.pendingFollowPrompt = !state.followPrompted;
    if (nav.voiceEnabled) {
      speak("", { interrupt: true, clip: "arrived" });
    }
  }

  function updateNavigation(now, dt) {
    const nav = state.nav;
    if (!nav || nav.completed) return;
    if (nav.warping) {
      const warpElapsed = now - nav.warpStart;
      nav.progress = nav.warpEntryProgress;
      const gatePoint = pointOnPath(nav.plan.points, nav.warpEntryProgress);
      map.navProgress = nav.progress;
      map.setNavSample(gatePoint, gatePoint.angle, true, nav.overview);
      updateNavigationHUD();
      if (warpElapsed >= 2700) {
        nav.warping = false;
        elements.navScreen.classList.remove("is-warping");
        nav.progress = clamp(nav.warpEntryProgress + 0.045, 0, 0.995);
        nav.elapsed = nav.progress * nav.durationSeconds;
        nav.talkUntil = now + 5200;
        nav.talkText = "虫洞跃迁完成，飞船已回到规划航道";
        renderNavigationCards();
        if (nav.voiceEnabled) {
          speak("", { interrupt: false, clip: "wormhole_done" });
        }
      }
      return;
    }

    const previousProgress = nav.progress;
    nav.elapsed += dt * nav.playback;
    nav.progress = clamp(nav.elapsed / nav.durationSeconds, 0, 1);
    if (
      nav.plan.wormholes &&
      !nav.crossedWormhole &&
      nav.progress >= nav.warpEntryProgress
    ) {
      enterWormhole();
      return;
    }

    const point = pointOnPath(nav.plan.points, nav.progress);
    map.navProgress = nav.progress;
    map.setNavSample(point, point.angle, false, nav.overview);
    updateNavigationHUD();
    renderNavigationCards();

    if (
      state.settings.warningLevel !== "silent" &&
      !state.warningActive &&
      nav.elapsed >= nav.nextWarningAt
    ) {
      showRandomWarning();
    }

    if (previousProgress !== nav.progress && Math.random() < dt * 0.05) {
      nav.nextWarningAt += dt;
    }
    if (nav.progress >= 1) finishNavigation();
  }

  function weightedHazard(nav) {
    let pool = hazards;
    if (state.settings.warningLevel === "high") {
      pool = hazards.filter((hazard) => hazard.severity === 3);
    }
    const unused = pool.filter((hazard) => !nav?.usedHazards?.includes(hazard.title));
    if (unused.length) pool = unused;
    const weighted = pool.flatMap((hazard) =>
      hazard.severity === 1 ? [hazard, hazard, hazard] : hazard.severity === 2 ? [hazard, hazard, hazard, hazard] : [hazard, hazard],
    );
    return weighted[Math.floor(Math.random() * weighted.length)];
  }

  function showRandomWarning(forced = null) {
    const nav = state.nav;
    if (!nav || nav.completed || state.settings.warningLevel === "silent") return;
    if (!forced && nav.warningCount >= nav.warningBudget) return;
    const hazard = forced || weightedHazard(nav);
    if (!hazard) return;
    nav.warningCount += 1;
    if (!nav.usedHazards.includes(hazard.title)) nav.usedHazards.push(hazard.title);
    const severityClass = warningClass[hazard.severity - 1];
    state.warningActive = true;
    window.clearInterval(state.warningTimer);
    elements.alertLayer.dataset.severity = severityClass;
    elements.alertLayer.classList.remove("is-collapsed");
    elements.alertSeverity.textContent = `严重等级${warningNames[hazard.severity - 1]}`;
    elements.alertTitle.textContent = hazard.title;
    elements.alertDescription.textContent = hazard.description;
    elements.alertGlyph.innerHTML = icon("hazard");
    elements.alertDistance.textContent = `距风险区 ${(0.8 + Math.random() * 3.3).toFixed(1)} 光年`;
    elements.alertActionButton.textContent = hazard.action;
    elements.alertIgnoreButton.textContent = hazard.severity === 3 ? "保持当前航线" : "稍后处理";
    let remaining = hazard.severity === 3 ? 15 : hazard.severity === 2 ? 10 : 7;
    elements.alertCountdown.textContent = `${remaining}s`;
    elements.alertLayer.hidden = false;
    elements.toast.hidden = true;
    if (nav.voiceEnabled) speak("", { interrupt: true, clip: hazard.clip });
    state.warningTimer = window.setInterval(() => {
      remaining -= 1;
      elements.alertCountdown.textContent = `${Math.max(0, remaining)}s`;
      if (remaining <= 0 && hazard.severity < 3) {
        closeWarning("timeout");
      }
    }, 1000);
  }

  function closeWarning(reason = "timeout") {
    window.clearInterval(state.warningTimer);
    elements.alertLayer.hidden = true;
    elements.alertLayer.classList.remove("is-collapsed");
    const wasActive = state.warningActive;
    state.warningActive = false;
    const nav = state.nav;
    if (nav) {
      nav.nextWarningAt =
        nav.warningCount < nav.warningBudget
          ? Math.max(nav.elapsed + 12 + Math.random() * 10, nav.nextWarningAt + 8)
          : Number.POSITIVE_INFINITY;
    }
    if (wasActive && reason === "action" && nav?.voiceEnabled) {
      speak("", { interrupt: true, clip: "avoidance" });
      showToast("规避指令已执行");
    } else if (wasActive && reason === "keep") {
      showToast("已确认风险，继续保持规划航线");
    }
  }

  function pauseNavigationFollow() {
    if (!state.nav || state.nav.completed || state.nav.overview) return;
    state.nav.overview = true;
    elements.resumeButton.hidden = false;
  }

  function toggleNavigationOverview() {
    if (!state.nav) return;
    if (state.nav.overview) {
      resumeNavigation();
    } else {
      state.nav.overview = true;
      map.setOverview(state.nav.plan.points, 138, 90);
      elements.resumeButton.hidden = false;
    }
  }

  function resumeNavigation() {
    if (!state.nav) return;
    state.nav.overview = false;
    const point = pointOnPath(state.nav.plan.points, state.nav.progress);
    map.resumeFollowing(point);
    map.setNavSample(point, point.angle, state.nav.warping, false);
    elements.resumeButton.hidden = true;
  }

  function exitNavigation() {
    stopVoicePlayback();
    window.clearInterval(state.warningTimer);
    state.warningActive = false;
    elements.alertLayer.hidden = true;
    elements.navScreen.classList.remove("is-warping");
    if (state.nav) state.nav.completed = true;
    state.nav = null;
    showScreen("route");
    renderRouteResults();
  }

  function finishArrival() {
    const destinationId = state.destination;
    const destination = getDestination(destinationId);
    elements.arrivalLayer.hidden = true;
    state.origin = destinationId || state.origin;
    state.destination = null;
    state.vias = [];
    state.nav = null;
    showScreen("home");
    showToast(`我的位置已更新为${destination?.name || "目的地"}`);
    window.setTimeout(showCompletionShare, 420);
  }

  function roundedRect(context, x, y, width, height, radius) {
    const r = Math.min(radius, width / 2, height / 2);
    context.beginPath();
    context.moveTo(x + r, y);
    context.arcTo(x + width, y, x + width, y + height, r);
    context.arcTo(x + width, y + height, x, y + height, r);
    context.arcTo(x, y + height, x, y, r);
    context.arcTo(x, y, x + width, y, r);
    context.closePath();
  }

  function fillRounded(context, x, y, width, height, radius, color) {
    roundedRect(context, x, y, width, height, radius);
    context.fillStyle = color;
    context.fill();
  }

  function strokeRounded(context, x, y, width, height, radius, color, lineWidth) {
    roundedRect(context, x, y, width, height, radius);
    context.strokeStyle = color;
    context.lineWidth = lineWidth;
    context.stroke();
  }

  function wrapCanvasText(context, text, x, y, maxWidth, lineHeight, maxLines) {
    const characters = [...String(text)];
    const lines = [];
    let current = "";
    for (const character of characters) {
      const test = current + character;
      if (context.measureText(test).width > maxWidth && current) {
        lines.push(current);
        current = character;
      } else {
        current = test;
      }
    }
    if (current) lines.push(current);
    lines.slice(0, maxLines).forEach((line, index) => {
      context.fillText(line, x, y + lineHeight * index);
    });
  }

  function normalizedPosterPath(points, box) {
    const xs = points.map((point) => point.x);
    const ys = points.map((point) => point.y);
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);
    const scale = Math.min(
      box.width / Math.max(1, maxX - minX),
      box.height / Math.max(1, maxY - minY),
    );
    const centerX = (minX + maxX) / 2;
    const centerY = (minY + maxY) / 2;
    return points.map((point) => ({
      x: box.x + box.width / 2 + (point.x - centerX) * scale,
      y: box.y + box.height / 2 + (point.y - centerY) * scale,
    }));
  }

  function tracePosterPath(context, points) {
    if (!points.length) return;
    context.beginPath();
    context.moveTo(points[0].x, points[0].y);
    for (let index = 1; index < points.length; index += 1) {
      context.lineTo(points[index].x, points[index].y);
    }
  }

  function drawPosterShip(context, x, y, angle) {
    context.save();
    context.translate(x, y);
    context.rotate(angle);
    context.shadowColor = "rgba(62,230,166,.85)";
    context.shadowBlur = 22;
    context.fillStyle = "#eafff7";
    context.beginPath();
    context.moveTo(20, 0);
    context.lineTo(-13, -10);
    context.lineTo(-7, 0);
    context.lineTo(-13, 10);
    context.closePath();
    context.fill();
    context.shadowBlur = 0;
    context.fillStyle = "#2de09b";
    context.beginPath();
    context.moveTo(8, 0);
    context.lineTo(-7, -4);
    context.lineTo(-4, 0);
    context.lineTo(-7, 4);
    context.closePath();
    context.fill();
    context.restore();
  }

  function ensureBrandLogo() {
    if (brandLogoImage) return Promise.resolve(brandLogoImage);
    if (brandLogoPromise) return brandLogoPromise;
    brandLogoPromise = new Promise((resolve) => {
      const image = new Image();
      image.decoding = "async";
      image.onload = () => {
        brandLogoImage = image;
        resolve(image);
      };
      image.onerror = () => {
        brandLogoImage = null;
        resolve(null);
      };
      image.src = BRAND_ASSET_URL;
    });
    return brandLogoPromise;
  }

  function rememberCompletedJourney(nav) {
    if (!nav?.plan || !state.destination) return null;
    const journey = {
      originId: state.origin,
      destinationId: state.destination,
      vehicleId: state.vehicle,
      mode: state.mode,
      completedAt: Date.now(),
      plan: JSON.parse(JSON.stringify(nav.plan)),
    };
    state.lastJourney = journey;
    try {
      localStorage.setItem(LAST_JOURNEY_KEY, JSON.stringify(journey));
    } catch {
      // The completed route remains shareable for this session.
    }
    return journey;
  }

  function getShareContext() {
    if (state.destination && state.activePlan) {
      return {
        originId: state.origin,
        destinationId: state.destination,
        vehicleId: state.vehicle,
        mode: state.mode,
        plan: state.activePlan,
        isCurrent: true,
      };
    }
    return state.lastJourney;
  }

  function showCompletionShare() {
    if (!getShareContext()) {
      window.setTimeout(() => void maybeShowFollowPrompt(), 260);
      return;
    }
    state.shareAfterNavigation = true;
    openShareSheet({ afterNavigation: true });
  }

  function generatePoster(journey = getShareContext()) {
    if (!journey) return "";
    const destination = getDestination(journey.destinationId);
    const origin = getDestination(journey.originId);
    const plan = journey.plan;
    const vehicle =
      vehicles.find((item) => item.id === journey.vehicleId) || vehicles[0];
    if (!destination || !origin || !plan) return "";
    const canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 1440;
    const context = canvas.getContext("2d");
    const width = canvas.width;
    const height = canvas.height;

    const background = context.createLinearGradient(0, 0, width, height);
    background.addColorStop(0, "#050b23");
    background.addColorStop(0.52, "#0a1734");
    background.addColorStop(1, "#060a17");
    context.fillStyle = background;
    context.fillRect(0, 0, width, height);

    const blueGlow = context.createRadialGradient(105, 270, 0, 105, 270, 510);
    blueGlow.addColorStop(0, "rgba(54,121,230,.25)");
    blueGlow.addColorStop(1, "rgba(43,92,190,0)");
    context.fillStyle = blueGlow;
    context.fillRect(0, 0, width, height);

    const purpleGlow = context.createRadialGradient(930, 820, 0, 930, 820, 600);
    purpleGlow.addColorStop(0, "rgba(117,76,218,.18)");
    purpleGlow.addColorStop(1, "rgba(117,76,218,0)");
    context.fillStyle = purpleGlow;
    context.fillRect(0, 0, width, height);

    const random = seededRandom(20261128);
    for (let index = 0; index < 210; index += 1) {
      const x = random() * width;
      const y = random() * height;
      const radius = 0.5 + random() * 2.2;
      context.fillStyle = `rgba(224,237,255,${0.18 + random() * 0.66})`;
      context.beginPath();
      context.arc(x, y, radius, 0, Math.PI * 2);
      context.fill();
    }

    if (brandLogoImage) {
      context.save();
      roundedRect(context, 70, 58, 82, 82, 18);
      context.clip();
      context.drawImage(brandLogoImage, 70, 58, 82, 82);
      context.restore();
      strokeRounded(context, 70, 58, 82, 82, 18, "rgba(115,194,255,.6)", 2);
    } else {
      fillRounded(context, 70, 60, 82, 82, 18, "rgba(255,255,255,.08)");
      strokeRounded(context, 70, 60, 82, 82, 18, "rgba(120,184,255,.55)", 2);
      context.strokeStyle = "#79c7ff";
      context.lineWidth = 3;
      context.beginPath();
      context.arc(111, 101, 21, 0, Math.PI * 2);
      context.stroke();
      context.fillStyle = "#eff9ff";
      context.beginPath();
      context.arc(111, 101, 5.5, 0, Math.PI * 2);
      context.fill();
    }

    context.textAlign = "left";
    context.fillStyle = "#77c3ff";
    context.font = '700 20px "SF Pro Display", "Microsoft YaHei", sans-serif';
    context.fillText("INTERSTELLAR NAVIGATION", 172, 87);
    context.fillStyle = "rgba(207,226,255,.58)";
    context.font = '500 17px "PingFang SC", "Microsoft YaHei", sans-serif';
    context.fillText("星际导航 · AI 星际航线计划", 172, 118);

    context.fillStyle = "#ffffff";
    context.font = '750 58px "PingFang SC", "Microsoft YaHei", sans-serif';
    context.fillText("星际导航", 70, 202);
    context.fillStyle = "rgba(239,246,255,.95)";
    context.font = '650 36px "PingFang SC", "Microsoft YaHei", sans-serif';
    context.fillText(`${origin.name}  →  ${destination.name}`, 70, 250);

    fillRounded(context, 70, 281, 178, 45, 22, "rgba(42,211,139,.16)");
    context.fillStyle = "#71efc1";
    context.font = '600 20px "PingFang SC", "Microsoft YaHei", sans-serif';
    context.fillText("全程畅通", 99, 311);
    fillRounded(context, 260, 281, 216, 45, 22, "rgba(67,131,255,.18)");
    context.fillStyle = "#9ac6ff";
    context.fillText(vehicle.name, 287, 311);

    const routeBox = { x: 88, y: 364, width: 904, height: 500 };
    context.strokeStyle = "rgba(111,157,216,.15)";
    context.lineWidth = 1;
    for (let index = 0; index < 5; index += 1) {
      context.beginPath();
      context.arc(210, 825, 160 + index * 74, 0, Math.PI * 2);
      context.stroke();
    }
    const posterRoute = normalizedPosterPath(plan.points, routeBox);
    context.save();
    context.lineCap = "round";
    context.lineJoin = "round";
    tracePosterPath(context, posterRoute);
    context.strokeStyle = "rgba(186,255,226,.18)";
    context.lineWidth = 42;
    context.stroke();
    context.shadowColor = "rgba(44,232,153,.7)";
    context.shadowBlur = 24;
    context.strokeStyle = "#26dc90";
    context.lineWidth = 14;
    context.stroke();
    context.shadowBlur = 0;
    context.setLineDash([2, 31]);
    context.strokeStyle = "rgba(255,255,255,.95)";
    context.lineWidth = 5;
    context.stroke();
    context.restore();
    const start = posterRoute[0];
    const end = posterRoute[posterRoute.length - 1];
    context.fillStyle = "#18ba7a";
    context.strokeStyle = "#fff";
    context.lineWidth = 5;
    context.beginPath();
    context.arc(start.x, start.y, 18, 0, Math.PI * 2);
    context.fill();
    context.stroke();
    context.fillStyle = "#f25959";
    context.beginPath();
    context.arc(end.x, end.y, 18, 0, Math.PI * 2);
    context.fill();
    context.stroke();
    context.fillStyle = "#fff";
    context.font = '700 15px "PingFang SC", "Microsoft YaHei", sans-serif';
    context.textAlign = "center";
    context.fillText("起", start.x, start.y + 5);
    context.fillText("终", end.x, end.y + 5);
    const shipPoint = posterRoute[Math.floor(posterRoute.length * 0.56)];
    const previousPoint = posterRoute[Math.max(0, Math.floor(posterRoute.length * 0.56) - 1)];
    drawPosterShip(
      context,
      shipPoint.x,
      shipPoint.y,
      Math.atan2(shipPoint.y - previousPoint.y, shipPoint.x - previousPoint.x),
    );
    context.textAlign = "left";
    context.fillStyle = "rgba(234,243,255,.88)";
    context.font = '600 21px "PingFang SC", "Microsoft YaHei", sans-serif';
    context.fillText(origin.name, start.x + 25, start.y + 3);
    context.fillText(destination.name, end.x + 25, end.y + 3);

    const cardY = 905;
    const cardGap = 18;
    const cardWidth = (944 - cardGap * 2) / 3;
    [
      ["航线里程", formatDistance(plan.distance), "#7ac5ff"],
      ["地球上经过", formatDuration(plan.earthYears), "#83efc6"],
      ["航行方式", vehicle.name, "#c6d6f6"],
    ].forEach(([label, value, color], index) => {
      const x = 68 + index * (cardWidth + cardGap);
      fillRounded(context, x, cardY, cardWidth, 132, 23, "rgba(240,247,255,.075)");
      strokeRounded(
        context,
        x,
        cardY,
        cardWidth,
        132,
        23,
        index === 0 ? "rgba(90,170,255,.65)" : "rgba(197,215,242,.12)",
        1.5,
      );
      context.fillStyle = "rgba(186,207,236,.68)";
      context.font = '500 18px "PingFang SC", "Microsoft YaHei", sans-serif';
      context.fillText(label, x + 22, cardY + 37);
      context.fillStyle = color;
      context.font = '700 27px "PingFang SC", "Microsoft YaHei", sans-serif';
      context.fillText(value, x + 22, cardY + 79);
      context.fillStyle = "rgba(197,216,243,.48)";
      context.font = '500 15px "PingFang SC", "Microsoft YaHei", sans-serif';
      context.fillText(index === 0 ? plan.title : index === 1 ? "预计抵达时间" : plan.chip, x + 22, cardY + 108);
    });

    fillRounded(context, 68, 1064, 944, 166, 25, "rgba(240,247,255,.078)");
    fillRounded(context, 91, 1088, 70, 70, 20, "rgba(53,129,238,.19)");
    context.fillStyle = "#66b9ff";
    context.font = '900 29px -apple-system, sans-serif';
    context.fillText("AI", 108, 1132);
    const ai = routeAI(plan, journey);
    context.fillStyle = "#ffffff";
    context.font = '600 22px "PingFang SC", "Microsoft YaHei", sans-serif';
    context.fillText(ai.title.replace(/^AI 航路规划：/, "AI 航路规划："), 187, 1113);
    context.fillStyle = "rgba(198,216,241,.72)";
    context.font = '500 18px "PingFang SC", "Microsoft YaHei", sans-serif';
    wrapCanvasText(context, ai.detail, 187, 1147, 785, 27, 2);

    context.strokeStyle = "rgba(154,187,238,.18)";
    context.beginPath();
    context.moveTo(68, 1332);
    context.lineTo(1012, 1332);
    context.stroke();
    context.fillStyle = "rgba(175,198,232,.45)";
    context.font = '500 16px "PingFang SC", "Microsoft YaHei", sans-serif';
    context.fillText("另一条星际航线，也许就在下一次出发。", 68, 1375);
    context.textAlign = "right";
    context.fillStyle = "rgba(213,231,255,.72)";
    context.fillText("B 站 Toy · 星际导航", 1012, 1375);
    context.textAlign = "left";

    let dataUrl = canvas.toDataURL("image/jpeg", 0.9);
    if (dataUrl.length > 1850000) dataUrl = canvas.toDataURL("image/jpeg", 0.75);
    return dataUrl;
  }

  function openShareSheet(options = {}) {
    const context = getShareContext();
    if (!context) {
      showToast("请先规划一条路线，完成导航后即可保存航线图");
      return;
    }
    const origin = getDestination(context.originId);
    const destination = getDestination(context.destinationId);
    const afterNavigation = options?.afterNavigation === true;
    state.posterContext = context;
    state.shareAfterNavigation = afterNavigation;
    if (afterNavigation) elements.toast.hidden = true;
    elements.shareTitle.textContent = afterNavigation ? "本次星际航线已完成" : "分享星际航线";
    elements.shareSubtitle.textContent = afterNavigation
      ? `${origin.name} → ${destination.name} · 已生成高清路线图`
      : `星际导航 · ${origin.name} → ${destination.name}`;
    elements.shareSheet.hidden = false;
    elements.posterLoading.hidden = false;
    elements.posterLoading.textContent = "正在绘制航线…";
    elements.posterPreview.removeAttribute("src");
    state.posterDataUrl = "";
    elements.shareHint.textContent = state.sdk.saveImage || state.sdk.sharePicture
      ? "B 站 App 内可直接保存到相册或分享图片。"
      : "当前为网页环境，保存时会下载高清航线图。";
    window.setTimeout(async () => {
      try {
        await ensureBrandLogo();
        state.posterDataUrl = generatePoster(context);
        elements.posterPreview.src = state.posterDataUrl;
      } catch {
        elements.posterLoading.textContent = "生成失败，请关闭后重试";
        return;
      }
      elements.posterLoading.hidden = true;
    }, 60);
  }

  function closeShareSheet() {
    const shouldShowFollow = state.shareAfterNavigation;
    state.shareAfterNavigation = false;
    elements.shareSheet.hidden = true;
    if (shouldShowFollow) {
      window.setTimeout(() => void maybeShowFollowPrompt(), 280);
    }
  }

  function posterFileName(context = state.posterContext || getShareContext()) {
    const origin = getDestination(context?.originId)?.name || "地球";
    const destination = getDestination(context?.destinationId)?.name || "目的地";
    return `星际导航-${origin}-${destination}.jpg`;
  }

  function downloadDataUrl(dataUrl, fileName) {
    const anchor = document.createElement("a");
    anchor.href = dataUrl;
    anchor.download = fileName;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
  }

  async function savePoster() {
    await ensureBrandLogo();
    const context = state.posterContext || getShareContext();
    if (!context) {
      showToast("没有可保存的航线");
      return;
    }
    if (!state.posterDataUrl) state.posterDataUrl = generatePoster(context);
    elements.savePosterButton.disabled = true;
    try {
      let supported = false;
      try {
        supported = Boolean(await window.toy?.isSupport?.("saveImageToAlbum"));
      } catch {
        supported = false;
      }
      if (supported) {
        await window.toy.saveImageToAlbum({
          base64Data: state.posterDataUrl,
          hintMsg: "需要相册权限来保存星际导航图片",
        });
        showToast("分享图已保存到相册");
      } else {
        downloadDataUrl(state.posterDataUrl, posterFileName(context));
        showToast("分享图已下载");
      }
    } catch {
      showToast("保存失败，请检查相册权限后重试");
    } finally {
      elements.savePosterButton.disabled = false;
    }
  }

  async function sharePoster() {
    await ensureBrandLogo();
    const context = state.posterContext || getShareContext();
    if (!context) {
      showToast("没有可分享的航线");
      return;
    }
    if (!state.posterDataUrl) state.posterDataUrl = generatePoster(context);
    elements.sharePosterButton.disabled = true;
    try {
      let supported = false;
      try {
        supported = Boolean(await window.toy?.isSupport?.("sharePicture"));
      } catch {
        supported = false;
      }
      if (supported) {
        await window.toy.sharePicture({
          base64Data: state.posterDataUrl,
          hintMsg: "分享这张星际导航航线图",
        });
        return;
      }
      if (navigator.share) {
        const blob = await (await fetch(state.posterDataUrl)).blob();
        const file = new File([blob], posterFileName(context), { type: "image/jpeg" });
        if (!navigator.canShare || navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: "星际导航航线",
            text: `${getDestination(context.originId)?.name || "地球"} → ${getDestination(context.destinationId)?.name || "目的地"}`,
            files: [file],
          });
          return;
        }
      }
      downloadDataUrl(state.posterDataUrl, posterFileName(context));
      showToast("当前环境不支持图片分享，已为你下载");
    } catch (error) {
      if (error?.name === "AbortError") return;
      showToast("图片分享未完成，请稍后重试");
    } finally {
      elements.sharePosterButton.disabled = false;
    }
  }

  async function initializeToySdk() {
    try {
      if (!window.toy || typeof window.toy.isSupport !== "function") return;
      const [saveImage, sharePicture] = await Promise.all([
        window.toy.isSupport("saveImageToAlbum").catch(() => false),
        window.toy.isSupport("sharePicture").catch(() => false),
      ]);
      state.sdk.saveImage = Boolean(saveImage);
      state.sdk.sharePicture = Boolean(sharePicture);
    } catch {
      state.sdk.saveImage = false;
      state.sdk.sharePicture = false;
    }
  }

  function bindRuntimeEvents() {
    elements.startNavigationButton.addEventListener("click", startNavigation);
    map.onNodeClick = (id) => {
      if (id === state.origin) {
        showToast("这是我的位置");
        return;
      }
      setDestination(id);
    };
    map.onUserMove = pauseNavigationFollow;
    map.onFrame = updateNavigation;
  }

  function init() {
    cacheElements();
    elements.languageButton.textContent = "EN";
    applySettings();
    map = new StarMap(elements.canvas);
    map.traffic = state.traffic;
    map.reachable = state.reachable;
    map.layers = state.layers;
    bindSharedEvents();
    bindRuntimeEvents();
    void ensureBrandLogo();
    updateClock();
    window.setInterval(updateClock, 20000);
    showScreen("home");
    scheduleIdentityPrompt();
    refreshVoices();
    window.setTimeout(refreshVoices, 500);
    initializeToySdk();

    window.StarRoute = {
      jump(progress = 0.5) {
        if (!state.nav) return false;
        state.nav.elapsed = clamp(progress, 0, 0.999) * state.nav.durationSeconds;
        state.nav.progress = clamp(progress, 0, 0.999);
        updateNavigationHUD(true);
        return true;
      },
      warning(severity = 1) {
        if (!state.nav) return false;
        const candidate =
          hazards.find((hazard) => hazard.severity === Number(severity)) || hazards[0];
        showRandomWarning(candidate);
        return true;
      },
      requestProfile() {
        openIdentityConsent();
      },
      async authorizeProfile() {
        await requestBiliIdentity();
        return state.viewer;
      },
      showFollowPrompt() {
        state.pendingFollowPrompt = true;
        showFollowPrompt();
      },
      async checkFollowPrompt() {
        state.pendingFollowPrompt = true;
        await maybeShowFollowPrompt();
      },
      getState() {
        return state;
      },
    };
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
