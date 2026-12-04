// 切断一切：一天一局的增量游戏。移动鼠标划过东西就是一刀，切够次数就切开。
import * as THREE from './vendor/three.module.min.js';
import { EffectComposer } from './vendor/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from './vendor/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from './vendor/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from './vendor/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from './vendor/jsm/environments/RoomEnvironment.js';
import * as D from './data.js';
import { getModel, preloadModels } from './models.js';
import { buildEnv, disposeEnv, LIGHTS } from './scenes.js';
import { initMotion, stepMotion, isOrbit } from './motion.js';
import { makeVfx } from './vfx.js';
import { makeMusic } from './music.js';
import { initPlatform, initCloud, initSocial, refreshSafeArea } from './platform.js';

const $ = (s) => document.querySelector(s);
const V3 = THREE.Vector3;
const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const easeOut = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
const easeIO = (t) => ((t = clamp(t, 0, 1)), t * t * (3 - 2 * t));
const easeBack = (t) => {
  t = clamp(t, 0, 1) - 1;
  return 1 + t * t * (2.7 * t + 1.7);
};
const easeBounce = (t) => {
  t = clamp(t, 0, 1);
  const n = 7.5625, d = 2.75;
  if (t < 1 / d) return n * t * t;
  if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75;
  if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375;
  return n * (t -= 2.625 / d) * t + 0.984375;
};

// ───────── 存档 ─────────

const SAVE_KEY = 'cut-game-save-v3';
/** 把存档文本读成状态；读不了返回 null。本地存档和云存档都走这里。 */
function parseSave(text) {
  try {
    const s = JSON.parse(text);
    if (s && s.v === 3) {
      const base = D.newState();
      const out = { ...base, ...s, up: { ...base.up, ...s.up } };
      // 某项技能的上限后来调低了（比如熬夜）：多出来的档退钱
      for (const n of D.TREE) {
        for (let k = n.max; k < out.up[n.id]; k++) out.money += D.costOf(n, k);
        out.up[n.id] = Math.min(out.up[n.id] || 0, n.max);
      }
      return out;
    }
  } catch {}
  return null;
}
function load() {
  try {
    return parseSave(localStorage.getItem(SAVE_KEY));
  } catch {
    return null;
  }
}
function save() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(st));
  } catch {}
}
let st = load() ?? D.newState();

// 云存档（platform.js）：本地存储不牢靠，进度同时存一份到 B 站账号上。
// 读：开局读一次，云端的比本地新就用云端的。写：只在每天开始、看到结局、页面切到后台时写（接口有限流，不能每次改动都写）。
let cloud = null; // 读成功以后才有值：没读到云端是什么样之前不往上写，免得拿一份空存档盖掉云端的好存档
let cloudLast = ''; // 上一次写上去（或读下来）的内容，一样就不重复写
let cloudBusy = false;
let cloudNewer = null; // 人已经开始玩了，云端才读回来一份更新的存档：等到下一天开始时换上
/** a 是不是比 b 更新：先比第几周目，再比一共挣过多少钱。 */
const newerSave = (a, b) => ((a.gen || 0) !== (b.gen || 0) ? (a.gen || 0) > (b.gen || 0) : (a.total || 0) > (b.total || 0));
let cloudHold = 0, cloudWait = 30000; // 被限流以后，到什么时候之前先不写；连着被限流就越等越久
async function flushCloud() {
  if (!cloud || cloudBusy || performance.now() < cloudHold) return;
  const text = JSON.stringify(st);
  if (text === cloudLast) return;
  cloudBusy = true;
  try {
    await cloud.save(text);
    cloudLast = text;
    cloudWait = 30000;
  } catch (e) {
    // 307044 是平台限流（同一个 Toy 的所有玩家共用额度）：退避一阵再写，等的时间每次翻倍，最多 8 分钟。
    // 别的错（断网、没登录）：这次不存了，下一个节点再试。
    if (e?.code === 307044) {
      cloudHold = performance.now() + cloudWait;
      cloudWait = Math.min(cloudWait * 2, 480000);
    }
  }
  cloudBusy = false;
}
/** 重新开始：清空进度，周目加一（这样云端那份旧存档不会又被读回来）。 */
function resetState() {
  const gen = (st.gen || 0) + 1;
  st = D.newState();
  st.gen = gen;
}

// ───────── 渲染 ─────────

// 手机 / 平板：没有键盘和悬停，画质也要收一档（低一点的分辨率、小一点的阴影、不开多重采样）
const TOUCH = window.matchMedia?.('(pointer: coarse)').matches ?? false;
const SHADOW = TOUCH ? 1024 : 2048;
const stage = $('#stage');
const fx = $('#fx');
const ctx = fx.getContext('2d');
const renderer = new THREE.WebGLRenderer({ canvas: $('#gl'), antialias: false, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.localClippingEnabled = true; // 切开的两半各用一块裁剪平面
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;

const scene = new THREE.Scene();
// 环境反射：金属、切面、金币都靠它出质感
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 400);
const camBase = new V3(), camQuat = new THREE.Quaternion();
const hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 1);
const sun = new THREE.DirectionalLight(0xffffff, 2); // 主光，投影
sun.castShadow = true;
sun.shadow.mapSize.set(SHADOW, SHADOW);
Object.assign(sun.shadow.camera, { left: -18, right: 18, top: 16, bottom: -16, near: 1, far: 70 });
sun.shadow.bias = -0.0004;
sun.shadow.normalBias = 0.04;
const rim = new THREE.DirectionalLight(0xffffff, 0.6); // 逆光，勾轮廓
const point = new THREE.PointLight(0xfff0c0, 0, 0, 0);
// 主光：从上往下打的一束，中间亮、四周自然暗下去（桌面的台灯、街上的路灯）
const key = new THREE.SpotLight(0xffffff, 0, 0, 0.75, 1, 0);
key.shadow.mapSize.set(SHADOW, SHADOW);
key.shadow.bias = -0.0005;
key.shadow.normalBias = 0.04;
Object.assign(key.shadow.camera, { near: 4, far: 40 });
scene.add(hemi, sun, sun.target, rim, rim.target, point, key, key.target);
// 光效减弱（左下角的开关）：全屏闪白、泛光、切开时的闪光、特效的亮度都调低。只动“亮”，不动镜头震动
const LOWFX_KEY = 'cut-game-lowfx';
let lowFx = false;
try {
  lowFx = localStorage.getItem(LOWFX_KEY) === '1';
} catch {}
const dimK = (k) => (lowFx ? k : 1);
// 流畅模式（左下角的开关）：给跑不动的手机、平板用。分辨率降到 1 倍、不做泛光后期、不算实时阴影、金币和碎屑减半。
// 存 '1' / '0'；从没存过的话，游戏自己看帧数，连着卡几秒就自动打开（见 watchPerf）。
const LOWQ_KEY = 'cut-game-lowq';
let lowQ = false, lowQChosen = false;
try {
  const v = localStorage.getItem(LOWQ_KEY);
  lowQChosen = v != null;
  lowQ = v === '1';
} catch {}
// 切开时闪一下的光：照亮周围，马上暗下去
const pulse = new THREE.PointLight(0xffffff, 0, 16, 1.6);
scene.add(pulse);
function pulseAt(c, color, power) {
  pulse.position.set(c.x, c.y + 1.3, c.z + 0.5);
  pulse.color.set(color);
  pulse.intensity = Math.max(pulse.intensity, 26 * power * dimK(0.3));
}

// 后期：泛光 + 色调映射。发光的东西（恒星、灯、切口、金币的高光）会晕开。
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: TOUCH ? 0 : 4 }));
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.4, 0.5, 1.0);
composer.addPass(bloom);
composer.addPass(new OutputPass());
const vfx = makeVfx(scene, camera);

let W = 1, H = 1, DPR = 1;
/** 场地范围（世界坐标）：x ∈ [-hx, hx]，z ∈ [z0, z1]。 */
const field = { hx: 9, z0: -5, z1: 5, cz: 0, unit: 1 };
// 场地最窄半宽、最浅纵深：只拦算坏了的数。手机竖屏的半宽本来就只有 3 左右（折叠屏外屏不到 3），纵深 9～13，别设得太高
const FIELD_MIN_HX = 1, FIELD_MIN_D = 2;
const center = { x: 0, y: 0 }; // 场地中心在屏幕上的位置（镜像刀光用）
const ray = new THREE.Raycaster();
const tmpPlane = new THREE.Plane(new V3(0, 1, 0), -0.5);
function groundAt(nx, ny) {
  ray.setFromCamera(new THREE.Vector2(nx, ny), camera);
  return ray.ray.intersectPlane(tmpPlane, new V3()) ?? new V3();
}

function layout() {
  W = stage.clientWidth || 1;
  H = stage.clientHeight || 1;
  DPR = Math.min(window.devicePixelRatio || 1, lowQ ? 1 : TOUCH ? 1.5 : 2);
  renderer.setPixelRatio(DPR);
  renderer.setSize(W, H, false);
  composer.setPixelRatio(DPR);
  composer.setSize(W, H);
  fx.width = Math.round(W * DPR);
  fx.height = Math.round(H * DPR);
  const portrait = W / H < 1;
  camera.aspect = W / H;
  camera.fov = fb.fov = portrait ? 52 : 36;
  camBase.set(0, portrait ? 19 : 15, 10);
  camera.position.copy(camBase);
  camera.lookAt(0, 0, 0.5);
  camQuat.copy(camera.quaternion);
  vfx.resize(H * DPR);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  // 安全区（刘海、底部横条）：界面那一层已经让开了，场地也要跟着让
  const hr = $('#hud').getBoundingClientRect(), sr = stage.getBoundingClientRect();
  const sa = { t: hr.top - sr.top, b: sr.bottom - hr.bottom, x: Math.max(hr.left - sr.left, sr.right - hr.right) };
  const short = H < 500 && W > H; // 手机横屏：屏幕很矮，界面上下各只占一条
  // 顶上留给计数器、时钟和小目标（手机竖屏时这些排成三行，要留得多一点）
  const top = Math.min(0.7, 1 - (2 * ((W < 560 ? 196 : short ? 92 : 128) + sa.t)) / H);
  const bottom = Math.max(-0.84, -1 + (2 * ((short ? 66 : 92) + sa.b)) / H); // 底下留给技能栏
  field.z0 = groundAt(0, top).z;
  field.z1 = groundAt(0, bottom).z;
  field.hx = groundAt(0.9 - (2 * sa.x) / W, bottom).x;
  // 场地保底：窗口被压得极窄极矮、安全区报得离谱时，上面算出来的宽度、纵深会是负数或零，
  // 后面搭场景（裁切垫的贴图、路面）会直接报错停掉。宁可场地伸到界面底下，也不能塌。
  field.hx = Math.max(FIELD_MIN_HX, field.hx || 0);
  if (!(field.z1 - field.z0 >= FIELD_MIN_D)) {
    const mid = Number.isFinite(field.z0 + field.z1) ? (field.z0 + field.z1) / 2 : 0;
    field.z0 = mid - FIELD_MIN_D / 2;
    field.z1 = mid + FIELD_MIN_D / 2;
  }
  field.cz = (field.z0 + field.z1) / 2;
  field.unit = clamp(Math.min(field.hx / 9, (field.z1 - field.z0) / 10), 0.45, 1.15);
  const c = new V3(0, 0.5, field.cz).project(camera);
  center.x = (c.x * 0.5 + 0.5) * W;
  center.y = (0.5 - c.y * 0.5) * H;
}

let env = null;
let envT = 0;
const rig = { hemi: 1, sun: 1, key: 0 }; // 当前场景的灯有多亮（特写时整体压暗，再恢复）
function setScene(idx) {
  if (env) {
    scene.remove(env.group);
    disposeEnv(env);
  }
  const id = D.SCENES[idx].id;
  env = buildEnv(id, field);
  scene.add(env.group);
  scene.background = env.bg;
  const L = LIGHTS[id];
  hemi.color.set(L.hemi[0]);
  hemi.groundColor.set(L.hemi[1]);
  hemi.intensity = L.hemi[2];
  sun.color.set(L.sun[0]);
  sun.intensity = L.sun[1];
  sun.position.set(...L.sun[2]);
  rig.shadow = L.shadow;
  sun.castShadow = L.shadow === 'sun' && !lowQ;
  key.visible = !!L.key;
  key.castShadow = L.shadow === 'key' && !lowQ;
  if (L.key) {
    key.color.set(L.key[0]);
    key.intensity = L.key[1];
    key.position.set(...L.key[2]);
    key.target.position.set(...L.key[3]);
    key.angle = L.key[4];
    key.penumbra = L.key[5];
  }
  $('#vignette').style.opacity = L.vig ?? 0.5;
  Object.assign(rig, { hemi: hemi.intensity, sun: sun.intensity, key: L.key ? key.intensity : 0 });
  rim.color.set(L.rim[0]);
  rim.intensity = L.rim[1];
  rim.position.set(...L.rim[2]);
  point.intensity = L.point ?? 0;
  if (env.center) point.position.copy(env.center);
  scene.environmentIntensity = L.env;
  rig.bloom = L.bloom;
  bloom.strength = L.bloom * dimK(0.35);
  renderer.toneMappingExposure = L.exp;
  run.sceneIdx = idx;
}

// ───────── 声音（全部现场合成） ─────────

let ac = null, master = null, noiseBuf = null, muted = false, lastSi = 0;
let music = null; // 背景音乐：平时一首，上热搜时换一首（music.js）
let musicAuto = true; // 录宣传片时关掉，音乐由录制脚本自己切
function audioOn() {
  if (!ac) {
    try {
      ac = new (window.AudioContext || window.webkitAudioContext)();
    } catch {
      return;
    }
    master = ac.createGain();
    master.gain.value = 0.55;
    master.connect(ac.destination);
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    music = makeMusic(ac, master);
  }
  if (ac.state === 'suspended') ac.resume();
}
function noise(dur, type, f0, f1, gain, q = 0.8) {
  if (!ac || muted) return;
  const t = ac.currentTime;
  const src = ac.createBufferSource();
  src.buffer = noiseBuf;
  src.loop = true;
  const f = ac.createBiquadFilter();
  f.type = type;
  f.Q.value = q;
  f.frequency.setValueAtTime(f0, t);
  f.frequency.exponentialRampToValueAtTime(f1, t + dur);
  const g = ac.createGain();
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g).connect(master);
  src.start(t, Math.random() * 0.5);
  src.stop(t + dur + 0.02);
}
function tone(f0, dur, gain, type = 'sine', f1 = f0, delay = 0) {
  if (!ac || muted) return;
  const t = ac.currentTime + delay;
  const o = ac.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + dur + 0.02);
}
let tickN = 0, tickAt = 0, lastCha = 0;
const sfx = {
  si() {
    if (!ac || ac.currentTime - lastSi < 0.035) return;
    lastSi = ac.currentTime;
    noise(0.05, 'highpass', 5200, 7500, 0.07);
  },
  cha(big) {
    if (!ac || ac.currentTime - lastCha < 0.04) return; // 一炸十几样时别叠成一声巨响
    lastCha = ac.currentTime;
    noise(0.14, 'bandpass', 3000, 800, 0.2);
    tone(big ? 90 : 160, 0.16, 0.12, 'sine', big ? 50 : 90);
  },
  /** 金币进账：连着进，音越来越高。 */
  tick() {
    if (!ac) return;
    if (ac.currentTime - tickAt > 0.5) tickN = 0;
    if (ac.currentTime - tickAt < 0.03) return;
    tickAt = ac.currentTime;
    tickN = Math.min(tickN + 1, 14);
    tone(880 * Math.pow(1.06, tickN), 0.07, 0.05, 'triangle');
  },
  mirror() {
    [2093, 3136, 4186].forEach((f, i) => tone(f, 0.7, 0.07, 'sine', f, i * 0.04));
    noise(0.35, 'highpass', 6000, 9000, 0.06);
  },
  jackpot() {
    [523, 659, 784, 1046, 1318, 1568].forEach((f, i) => tone(f, 0.22, 0.09, 'triangle', f, i * 0.06));
    noise(0.7, 'highpass', 4000, 8000, 0.05);
  },
  gold() {
    [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.16, 0.08, 'triangle', f, i * 0.07));
  },
  unlock() {
    [392, 523, 659, 784].forEach((f, i) => tone(f, 0.3, 0.08, 'triangle', f, i * 0.08));
  },
  beep() {
    tone(1000, 0.16, 0.12, 'sine');
  },
  /** 切开：一声脆响 + 一声闷响；连击越高，叠的那个音越高（五声音阶往上走）。 */
  open(big, combo) {
    noise(0.1, 'bandpass', 3600, 1200, 0.1 + 0.05 * big);
    tone(190 / big, 0.14, 0.1 + 0.05 * big, 'sine', 80 / big);
    const k = Math.min(combo, 20) - 1;
    const semi = [0, 2, 4, 7, 9][k % 5] + 12 * Math.floor(k / 5);
    tone(523 * Math.pow(2, semi / 12), 0.13, 0.05, 'triangle');
  },
  heavy() {
    tone(130, 0.2, 0.2, 'sine', 55);
    noise(0.12, 'lowpass', 1800, 500, 0.16);
  },
  tock(n) {
    tone(n <= 1 ? 1320 : 880, 0.09, 0.11, 'square');
  },
  timeup() {
    [660, 494, 330].forEach((f, i) => tone(f, 0.28, 0.1, 'triangle', f, i * 0.12));
  },
  node() {
    [523, 784, 1046, 1568].forEach((f, i) => tone(f, 0.16, 0.07, 'triangle', f, i * 0.05));
    noise(0.3, 'highpass', 5000, 9000, 0.04);
  },
  /** 零点那一刀：午夜的一声钟，接一道从低到高的刀风，底下一声闷响。 */
  zero() {
    for (const [mulF, dur, g] of [[1, 1.7, 0.16], [2, 1.2, 0.09], [2.76, 0.9, 0.06], [5.4, 0.45, 0.035]]) tone(330 * mulF, dur, g, 'sine');
    tone(660, 0.05, 0.1, 'triangle'); // 钟槌敲上去的那一下
    noise(0.55, 'highpass', 1400, 9000, 0.15, 1.2);
    noise(0.5, 'bandpass', 500, 4200, 0.12, 2);
    tone(110, 0.6, 0.2, 'sine', 38);
    tone(2400, 0.3, 0.035, 'sawtooth', 1500, 0.08);
  },
  /** 乱刀发动：拔刀的一声金属响，底下一道往上冲的锯齿音，再跟三下急促的刀鸣。 */
  frenzy() {
    noise(0.45, 'bandpass', 1800, 9000, 0.24, 3);
    tone(110, 0.6, 0.18, 'sawtooth', 440);
    tone(165, 0.6, 0.12, 'sawtooth', 660);
    [1900, 2400, 3000].forEach((f, i) => tone(f, 0.16, 0.09, 'triangle', f * 0.9, 0.1 + i * 0.07));
    tone(90, 0.35, 0.28, 'sine', 45);
  },
  /** 乱刀期间每一刀：比平时更脆、带一点金属的“叮”。 */
  slashHot() {
    if (!ac || ac.currentTime - lastSi < 0.03) return;
    lastSi = ac.currentTime;
    noise(0.05, 'highpass', 6000, 9000, 0.08);
    tone(rnd(1500, 2300), 0.06, 0.035, 'triangle');
  },
  /** 乱刀结束：一口气泄下来。 */
  frenzyEnd() {
    tone(520, 0.4, 0.16, 'sawtooth', 110);
    noise(0.35, 'lowpass', 2400, 300, 0.14);
  },
  /** 超新星炸开：一声很沉的爆响，上面盖一层往外散的亮噪声。 */
  nova() {
    tone(95, 1.3, 0.34, 'sine', 26);
    tone(190, 0.5, 0.14, 'triangle', 60);
    noise(0.9, 'lowpass', 3000, 200, 0.26);
    noise(1.1, 'highpass', 2500, 9000, 0.1, 0.9);
    [784, 988, 1175, 1568, 1976].forEach((f, i) => tone(f, 0.25, 0.05, 'triangle', f, 0.12 + i * 0.05));
  },
  /** 连击爆发：一声短促的炸响。 */
  boom() {
    tone(150, 0.35, 0.22, 'sine', 48);
    noise(0.3, 'bandpass', 2600, 500, 0.16, 0.9);
    tone(880, 0.12, 0.06, 'triangle', 1320);
  },
  /** 流星雨来了：几道从高到低的哨音。 */
  meteor() {
    [0, 0.12, 0.26, 0.4].forEach((d, i) => tone(2200 - i * 180, 0.45, 0.12, 'sine', 700 - i * 60, d));
    noise(0.8, 'bandpass', 5000, 1200, 0.14, 2);
  },
  whoosh() {
    noise(0.6, 'bandpass', 600, 5000, 0.16, 1.5);
    tone(120, 0.5, 0.14, 'sine', 50);
  },
  thud() {
    tone(70, 0.9, 0.3, 'sine', 38);
  },
  buy() {
    tone(660, 0.07, 0.08, 'square', 880);
  },
  no() {
    tone(160, 0.1, 0.07, 'square', 120);
  },
  scene() {
    [262, 330, 392, 523].forEach((f, i) => tone(f, 0.5, 0.07, 'triangle', f, i * 0.09));
  },
};

// ───────── 一局的状态 ─────────

const run = {
  phase: 'title', // title | card | day | end | shop | ending
  sceneIdx: -1,
  t: 0, T: 30,
  earned: 0, opened: 0, cuts: 0,
  hot: 0, goldT: 8, frenzy: 0, helperT: [1, 1.7], heavyN: 0,
  blasts: [], novaT: 8, meteorT: 12, meteorLeft: 0, meteorGapT: 0, bonusT: 0,
  combo: 0, comboT: 0, comboMax: 0,
  cdZero: 0, cdFrenzy: 0, sweepDir: 1,
  objs: [], pending: [], sweeps: [],
  cardT: 0, endT: 0, endingT: 0,
};

// 画在 2D 层上的效果
const trails = [[], [], [], []];
const scars = [];
const sparks = [];
const pops = [];
const rings = [];

// ───────── 反馈：横幅、闪屏、震动、顿帧 ─────────

function toast(text, cls = '') {
  const el = document.createElement('div');
  el.className = `toast ${cls}`;
  el.textContent = text;
  $('#toasts').prepend(el);
  while ($('#toasts').children.length > 4) $('#toasts').lastChild.remove();
  setTimeout(() => el.remove(), 2800);
}

function banner(k, v, cls = '') {
  const b = $('#banner');
  $('#banner-k').textContent = k;
  $('#banner-v').textContent = v;
  b.className = cls;
  void b.offsetWidth; // 重新触发动画
  b.classList.add('go');
}

const fb = { flashA: 0, flashT: 0, flashDur: 0.25, shake: 0, slow: 0, kick: 0, fov: 36 };
function flash(color, a, dur = 0.25) {
  $('#flash').style.background = color;
  fb.flashA = a * dimK(0.25);
  fb.flashT = 0;
  fb.flashDur = dur;
}
const shake = (a) => (fb.shake = Math.max(fb.shake, a));
const hitStop = (dur) => (fb.slow = Math.max(fb.slow, dur));

/** 特写：镜头推到 c 跟前，时间放慢，四周压暗，上下出黑边。前后 1.2 秒。 */
const cine = { on: false, t: 0, k: 0, c: new V3(), side: 1 };
function closeUp(c) {
  cine.on = true;
  cine.t = 0;
  cine.c.copy(c);
  cine.side = c.x > 0 ? -1 : 1;
  stage.classList.add('cine');
}
/** 镜头往前一顿（视角瞬间收窄一点，再弹回去）。 */
const kick = (a) => (fb.kick = Math.max(fb.kick, a));

let comboPopAt = -1;
function comboPop() {
  if (envT - comboPopAt < 0.06) return;
  comboPopAt = envT;
  const el = $('#combo');
  el.classList.remove('pop');
  void el.offsetWidth;
  el.classList.add('pop');
}

function burst(x, y, n, color, speed = 420) {
  for (let i = 0; i < n; i++) {
    const a = rnd(0, 6.283), v = rnd(0.3, 1) * speed;
    sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, life: rnd(0.3, 0.7), color, w: rnd(2, 4) });
  }
}

// ───────── 金币：切开后掉出来，再飞进左上角 ─────────

const COIN_MAX = 1600;
const coinFace = (() => {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#f7c948';
  g.fillRect(0, 0, 128, 128);
  g.strokeStyle = '#c98a12';
  g.lineWidth = 9;
  g.beginPath();
  g.arc(64, 64, 50, 0, 6.3);
  g.stroke();
  g.fillStyle = '#b87a0a';
  g.font = '900 78px sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('¥', 64, 70);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
})();
const coinSide = new THREE.MeshStandardMaterial({ color: 0xf2b632, metalness: 1, roughness: 0.3, envMapIntensity: 2 });
const coinTop = new THREE.MeshStandardMaterial({ map: coinFace, metalness: 0.9, roughness: 0.28, envMapIntensity: 2, emissive: 0x7a4a00, emissiveIntensity: 0.7 });
const coinMesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.21, 0.21, 0.055, 20), [coinSide, coinTop, coinTop], COIN_MAX);
coinMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
coinMesh.castShadow = true;
coinMesh.frustumCulled = false;
coinMesh.count = 0;
for (let i = 0; i < COIN_MAX; i++) coinMesh.setColorAt(i, new THREE.Color(1, 1, 1));
scene.add(coinMesh);
const coins = [];
const coinTarget = new V3();
const GOLD = new THREE.Color(1, 1, 1), MIRROR = new THREE.Color(0.7, 1.05, 1.3);

function dropCoins(c, n, total, tint, power = 1) {
  if (lowQ) n = Math.ceil(n * 0.5); // 流畅模式：金币个数减半（钱不少给）
  n = Math.min(n, COIN_MAX - coins.length);
  for (let i = 0; i < n; i++) {
    const a = rnd(0, 6.283), sp = rnd(0.7, 4.4) * power * field.unit; // 有的落在脚边，有的滚出去老远
    coins.push({
      p: c.clone(),
      v: new V3(Math.cos(a) * sp, env.space ? rnd(0.5, 2.5) : rnd(4.5, 7.5) * Math.sqrt(power), Math.sin(a) * sp),
      rx: rnd(0, 6), rz: rnd(0, 6), wx: rnd(-12, 12), wz: rnd(-12, 12),
      t: 0, hang: 0.8 + rnd(0, 0.35) + (i / n) * Math.min(0.6, n * 0.02), from: null, s: 1, // 一枚接一枚地飞走，再多也在 0.6 秒内走完
      value: total / n, tint,
    });
  }
}

const coinM = new THREE.Matrix4(), coinQ = new THREE.Quaternion(), coinE = new THREE.Euler(), coinS = new V3();
let bumpAt = 0;
function updateCoins(dt) {
  if (coins.length) {
    // 目标：左上角的钱数，换算成相机前面的一个点
    const r = $('#money').getBoundingClientRect(), s = stage.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2(((r.left + 26 - s.left) / W) * 2 - 1, 1 - ((r.top + r.height / 2 - s.top) / H) * 2), camera);
    coinTarget.copy(ray.ray.origin).addScaledVector(ray.ray.direction, 8);
  }
  for (let i = coins.length - 1; i >= 0; i--) {
    const c = coins[i];
    c.t += dt;
    if (c.t < c.hang) {
      if (!env.space) c.v.y -= 20 * dt;
      else c.v.multiplyScalar(1 - 1.5 * dt);
      c.p.addScaledVector(c.v, dt);
      if (!env.space && c.p.y < 0.07 && c.v.y < 0) {
        c.p.y = 0.07;
        c.v.y *= -0.45;
        c.v.x *= 0.65;
        c.v.z *= 0.65;
        c.wx *= 0.6;
        c.wz *= 0.6;
      }
    } else {
      c.from ??= c.p.clone();
      const k = (c.t - c.hang) / 0.42;
      if (k >= 1) {
        coins.splice(i, 1);
        sfx.tick();
        if (envT - bumpAt > 0.09) {
          bumpAt = envT;
          const m = $('#money');
          m.classList.remove('bump');
          void m.offsetWidth;
          m.classList.add('bump');
        }
        continue;
      }
      const e = k * k;
      c.p.lerpVectors(c.from, coinTarget, e);
      c.p.y += Math.sin(Math.PI * k) * 0.9;
      c.s = 1 - 0.62 * e;
    }
    c.rx += c.wx * dt;
    c.rz += c.wz * dt;
  }
  coinMesh.count = coins.length;
  for (let i = 0; i < coins.length; i++) {
    const c = coins[i];
    coinQ.setFromEuler(coinE.set(c.rx, 0, c.rz));
    coinM.compose(c.p, coinQ, coinS.setScalar(c.s * field.unit));
    coinMesh.setMatrixAt(i, coinM);
    coinMesh.setColorAt(i, c.tint);
  }
  coinMesh.instanceMatrix.needsUpdate = true;
  if (coinMesh.instanceColor) coinMesh.instanceColor.needsUpdate = true;
}

// ───────── 碎屑：每一刀都崩出几块，切开时崩一堆 ─────────

const BIT_MAX = 600;
const bitMesh = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(0.14), new THREE.MeshStandardMaterial({ roughness: 0.55, metalness: 0.05 }), BIT_MAX);
bitMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
bitMesh.castShadow = true;
bitMesh.frustumCulled = false;
bitMesh.count = 0;
for (let i = 0; i < BIT_MAX; i++) bitMesh.setColorAt(i, new THREE.Color(1, 1, 1));
scene.add(bitMesh);
const bits = [];
const bitColor = new Map();

function spawnBits(o, n, power = 1) {
  if (lowQ) n = Math.ceil(n * 0.5);
  n = Math.min(n, BIT_MAX - bits.length);
  let color = bitColor.get(o.def.id);
  if (!color) bitColor.set(o.def.id, (color = new THREE.Color(o.def.inner)));
  const s = o.group.scale.x;
  for (let i = 0; i < n; i++) {
    const a = rnd(0, 6.283), sp = rnd(1.5, 5) * power * field.unit;
    bits.push({
      p: new V3(o.x + rnd(-0.3, 0.3) * o.vis, o.y + o.cy * s, o.z + rnd(-0.3, 0.3) * o.vis),
      v: new V3(Math.cos(a) * sp, env.space ? rnd(-1.5, 1.5) * power : rnd(2.5, 6.5) * Math.sqrt(power), Math.sin(a) * sp),
      rx: rnd(0, 6), rz: rnd(0, 6), wx: rnd(-14, 14), wz: rnd(-14, 14),
      t: 0, life: rnd(0.9, 1.9), s: rnd(0.5, 1.3) * o.vis, color,
    });
  }
}

function updateBits(dt) {
  for (let i = bits.length - 1; i >= 0; i--) {
    const b = bits[i];
    b.t += dt;
    if (b.t >= b.life) {
      bits.splice(i, 1);
      continue;
    }
    if (!env.space) b.v.y -= 20 * dt;
    else b.v.multiplyScalar(1 - 1.2 * dt);
    b.p.addScaledVector(b.v, dt);
    if (!env.space && b.p.y < 0.06 && b.v.y < 0) {
      b.p.y = 0.06;
      b.v.y *= -0.4;
      b.v.x *= 0.6;
      b.v.z *= 0.6;
      b.wx *= 0.5;
      b.wz *= 0.5;
    }
    b.rx += b.wx * dt;
    b.rz += b.wz * dt;
  }
  bitMesh.count = bits.length;
  for (let i = 0; i < bits.length; i++) {
    const b = bits[i];
    coinQ.setFromEuler(coinE.set(b.rx, 0, b.rz));
    coinM.compose(b.p, coinQ, coinS.setScalar(b.s * Math.min(1, (b.life - b.t) / 0.25)));
    bitMesh.setMatrixAt(i, coinM);
    bitMesh.setColorAt(i, b.color);
  }
  bitMesh.instanceMatrix.needsUpdate = true;
  if (bitMesh.instanceColor) bitMesh.instanceColor.needsUpdate = true;
}

// ───────── 场上的东西 ─────────

function visOf(def) {
  const list = D.sceneDefs(def.scene);
  const i = list.indexOf(def);
  const rank = i < 0 ? 0.5 : i / Math.max(1, list.length - 1);
  return (0.62 + 0.75 * Math.pow(rank, 0.9)) * field.unit;
}

/** 这个场景里现在能上场的最大那样东西（特殊目标的大小、收益按它定）。 */
function topDef() {
  const pl = D.pool(st, run.sceneIdx);
  return pl.reduce((a, p) => (p.def.size > a.size ? p.def : a), pl[0].def);
}

function pickDef() {
  // 会自己合上的（地球）场上只放一个
  const hasHeal = run.objs.some((o) => o.def.heals && o.state !== 'dead');
  let pl = D.pool(st, run.sceneIdx);
  const ok = pl.filter((p) => !(p.def.heals && hasHeal));
  if (ok.length) pl = ok;
  let r = Math.random() * pl.reduce((a, p) => a + p.w, 0);
  for (const p of pl) if ((r -= p.w) <= 0) return p.def;
  return pl[0].def;
}

function makeObj(def, opts = {}) {
  const L = D.lengthOf(D.levelOf(st));
  let need = D.needCuts(def, L);
  const gold = !!opts.gold, nova = !!opts.nova, meteor = !!opts.meteor;
  const special = gold || nova || meteor; // 横穿全场的特殊目标：不占上货名额、不进图鉴、不和别的东西互相推
  if (gold) need = Math.min(need, 6);
  if (nova) need = Math.min(need, 4);
  if (meteor) need = 1;
  if (opts.need) need = opts.need;
  const far = !isFinite(need);
  const model = getModel(def);
  const group = new THREE.Group();
  group.add(model);
  const vis = visOf(def) * (gold ? 1.5 : nova ? 1.3 : meteor ? 0.5 : far ? 0.6 : 1);
  group.rotation.order = 'YZX'; // 先转朝向，再抬头，最后侧倾
  const o = {
    def, group, vis, need, hp: need, gold, nova, meteor, special, far,
    ext: new THREE.Box3().setFromObject(model).getSize(new V3()).multiplyScalar(0.5), // 半长宽高（按 vis = 1 算）
    cy: model.userData.cy,
    state: 'alive', age: 0, punch: 0, in: [false, false, false, false], tr: [0, 0, 0, 0],
    x: 0, z: 0, y: 0, vx: 0, vz: 0, ry: rnd(0, 6.28), phase: rnd(0, 6.28),
    q: new THREE.Quaternion(), mats: [],
    sx: -999, sy: -999, sr: 1,
    baseY: env.space ? 0.9 - model.userData.cy * vis : 0,
  };
  const r = vis;
  if (gold) {
    // 金色目标：从左边飞进来，横穿全场
    o.x = -field.hx - 2;
    o.z = rnd(field.z0 + 1.5, field.z1 - 1.5);
    o.baseY = env.space ? 0.9 - o.cy * vis : 0.9;
    model.traverse((m) => {
      if (!m.material || m.isSprite) return;
      const mm = m.material.clone();
      // 整个镀成金的：金属、反光、自己微微发亮
      mm.color?.lerp(new THREE.Color(0xffae14), 0.88);
      if (mm.emissive) {
        mm.emissive.set(0xc86400);
        mm.emissiveIntensity = 0.45;
        mm.metalness = 0.75;
        mm.roughness = 0.3;
        mm.envMapIntensity = 2.5;
      }
      m.material = mm;
      o.mats.push(mm);
    });
  } else if (nova) {
    // 超新星：和金色目标一样从左边横穿，但慢得多
    o.x = -field.hx - 2;
    o.z = rnd(field.z0 + 2, field.z1 - 2);
    o.baseY = env.space ? 0.9 - o.cy * vis : 0.9;
  } else if (meteor) {
    // 流星：从左上方斜着砸进来
    o.x = -field.hx - rnd(1, 3);
    o.z = rnd(field.z0 - 2, field.cz + 1);
    o.baseY = env.space ? 0.9 - o.cy * vis : 0.9;
  } else if (far) {
    o.x = field.hx * 0.62;
    o.z = field.z0 + 1.3;
  } else if (!isOrbit(def)) {
    let best = null;
    for (let i = 0; i < 14; i++) {
      const x = rnd(-field.hx + r, field.hx - r), z = rnd(field.z0 + r, field.z1 - r);
      const d = nearest(x, z);
      if (!best || d > best.d) best = { x, z, d };
    }
    o.x = opts.x ?? best.x;
    o.z = opts.z ?? best.z;
  }
  initMotion(o, field, nearest);
  if (!special) st.met[def.id] = 1;
  group.scale.setScalar(0.001);
  scene.add(group);
  run.objs.push(o);
  moveObj(o, 0, envT);
  return o;
}

function nearest(x, z) {
  let d = 99;
  for (const p of run.objs) if (p.state === 'alive') d = Math.min(d, Math.hypot(p.x - x, p.z - z) - p.vis);
  return d;
}

function removeObj(o) {
  scene.remove(o.group);
  o.mats.forEach((m) => m.dispose());
  o.state = 'dead';
}

const tmpC = new V3();
function moveObj(o, dt, t) {
  if (!o.still) stepMotion(o, dt, t, field);
  if (o.gone) return removeObj(o);
  const ch = o.ch ?? o.cy * o.vis; // 中心离地多高
  const top = o.baseY + o.py + ch;
  o.y = top - o.cy * o.vis;
  if (o.tumble) {
    // 绕自己的中心转：模型的原点在脚底，所以要把位置倒推回去
    o.group.quaternion.copy(o.q);
    tmpC.set(0, o.cy * o.group.scale.y, 0).applyQuaternion(o.q);
    o.group.position.set(o.x + o.ox - tmpC.x, top - tmpC.y, o.z + o.oz - tmpC.z);
  } else {
    o.group.position.set(o.x + o.ox, o.y, o.z + o.oz);
    o.group.rotation.set(o.rx, o.ry, o.rz);
  }
}

function separate() {
  const a = run.objs;
  const free = (p) => p.state === 'alive' && !p.special && !p.far && !isOrbit(p.def);
  for (let i = 0; i < a.length; i++) {
    const p = a[i];
    if (!free(p)) continue;
    for (let j = i + 1; j < a.length; j++) {
      const q = a[j];
      if (!free(q)) continue;
      const dx = q.x - p.x, dz = q.z - p.z;
      const d = Math.hypot(dx, dz) || 0.001, min = (p.vis + q.vis) * 0.9;
      if (d >= min) continue;
      const nx = dx / d, nz = dz / d, push = (min - d) * 0.5;
      p.x -= nx * push;
      p.z -= nz * push;
      q.x += nx * push;
      q.z += nz * push;
      const pv = p.vx * nx + p.vz * nz;
      if (pv > 0) {
        p.vx -= 2 * pv * nx;
        p.vz -= 2 * pv * nz;
      }
      const qv = q.vx * nx + q.vz * nz;
      if (qv < 0) {
        q.vx -= 2 * qv * nx;
        q.vz -= 2 * qv * nz;
      }
    }
  }
}

const tmpV = new V3();
const camR = new V3(), camU = new V3();
function project(o) {
  const cx = o.x, cy = o.y + o.cy * o.vis, cz = o.z;
  tmpV.set(cx, cy, cz).project(camera);
  o.sx = (tmpV.x * 0.5 + 0.5) * W;
  o.sy = (0.5 - tmpV.y * 0.5) * H;
  tmpV.set(cx, cy, cz).addScaledVector(camR, o.vis * 0.9).project(camera);
  o.sr = Math.abs((tmpV.x * 0.5 + 0.5) * W - o.sx);
}

// ───────── 切 ─────────

function distSeg(px, py, x0, y0, x1, y1) {
  const dx = x1 - x0, dy = y1 - y0;
  const l2 = dx * dx + dy * dy;
  const t = l2 ? clamp(((px - x0) * dx + (py - y0) * dy) / l2, 0, 1) : 0;
  return Math.hypot(px - x0 - t * dx, py - y0 - t * dy);
}

/** 第 b 道刀光从 (x0,y0) 划到 (x1,y1)：划进一样东西算一刀；在里面继续划，每划过它半径那么远再算一刀。 */
function sweep(x0, y0, x1, y1, b = 0) {
  const len = Math.hypot(x1 - x0, y1 - y0);
  if (len < 0.5) return;
  const ux = (x1 - x0) / len, uy = (y1 - y0) / len;
  const blade = 9 * D.wideMul(st.up.wide);
  for (const o of run.objs) {
    if (o.state !== 'alive' || o.age < 0.12) continue;
    const R = o.sr + blade;
    if (distSeg(o.sx, o.sy, x0, y0, x1, y1) < R) {
      if (!o.in[b]) {
        o.tr[b] = 0;
        bladeHit(o, ux, uy);
      } else {
        o.tr[b] += len;
        if (o.tr[b] > R * 1.1) {
          o.tr[b] = 0;
          bladeHit(o, ux, uy);
        }
      }
    }
    o.in[b] = Math.hypot(x1 - o.sx, y1 - o.sy) < R;
  }
}

/** 你自己划中的一刀：乱刀时算三刀；点了重刀，每隔几刀有一刀特别重。 */
function bladeHit(o, ux, uy) {
  if (o.far) return hit(o, ux, uy, 1);
  let power = run.frenzy > 0 ? D.FRENZY_MUL : 1;
  let src = 'blade';
  if (st.up.heavy && ++run.heavyN >= D.heavyEvery(st.up.heavy)) {
    run.heavyN = 0;
    power *= D.HEAVY_MUL;
    src = 'heavy';
  }
  hit(o, ux, uy, power, 0, src);
}

let lastNo = 0;
function hit(o, ux, uy, power, depth = 0, src = '') {
  if (o.state !== 'alive') return;
  if (o.far) {
    if (envT - lastNo > 0.6) {
      lastNo = envT;
      const lack = Math.ceil(Math.log2(o.def.size / D.lengthOf(D.levelOf(st))));
      pops.push({ x: o.sx, y: o.sy - o.sr - 14, text: `够不着，还差 ${lack} 级`, color: '#ffb9a8', t: 0, life: 1.1, size: 15 });
      sfx.no();
    }
    return;
  }
  const heavy = src === 'heavy';
  o.hp -= power;
  o.punch = heavy ? 1.6 : 1;
  run.cuts++;
  if (run.tut) tutHit(o);
  const color = run.frenzy > 0 ? '255,170,90' : heavy ? '255,236,170' : '158,234,255';
  scars.push({ x: o.sx, y: o.sy, ux, uy, len: o.sr * (heavy ? 1.9 : 1.25), t: 0, life: heavy ? 0.34 : 0.22, w: heavy ? 6 : 3, color });
  for (let i = 0; i < (heavy ? 9 : 3); i++) {
    const a = Math.atan2(uy, ux) + rnd(-0.5, 0.5) + (Math.random() < 0.5 ? Math.PI : 0), v = rnd(80, 260) * (heavy ? 1.6 : 1);
    sparks.push({ x: o.sx, y: o.sy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, life: rnd(0.15, 0.3), color: o.gold ? '255,207,90' : '220,246,255', w: 2 });
  }
  spawnBits(o, heavy ? 6 : 2, heavy ? 1 : 0.6);
  if (heavy) {
    shake(0.08);
    kick(0.3);
    rings.push({ x: o.sx, y: o.sy, r0: o.sr * 0.5, r1: o.sr * 1.6, t: 0, life: 0.22, color: '255,236,170', w: 4 });
    sfx.heavy();
  } else if (run.frenzy > 0) sfx.slashHot();
  else sfx.si();
  if (run.cuts === 6) $('#hint').style.opacity = 0;
  // 收刀：只剩一点没切时，直接切开
  if (o.hp > 0 && st.up.execute && o.need > 2 && o.hp / o.need <= D.executePct(st.up.execute)) {
    o.hp = 0;
  }
  if (o.hp <= 0) openObj(o, ux, uy, depth, src);
}

const HOLD = 0.12; // 切完纹丝不动，停一拍
const SLIDE = 0.36; // 两半弹开
const FADE = 0.28; // 躺一会儿以后缩掉

function openObj(o, ux, uy, depth, src = '') {
  if (o.state !== 'alive') return;
  o.state = 'opening'; // 先改状态：余波会连锁，别让同一样东西被切开两次
  const def = o.def;
  const big = o.vis / field.unit; // 0.6（小东西）到 1.4（大件）
  const c = new V3(o.x, o.y + o.cy * o.vis, o.z);

  // 连击：连着切开不停手
  run.combo++;
  run.comboT = D.COMBO_WINDOW;
  run.comboMax = Math.max(run.comboMax, run.combo);
  comboPop();
  // 连击爆发：每满若干层炸一圈（被爆炸带开的不算，免得一路连锁下去）
  const every = D.comboBoomEvery(st.up.comboboom);
  if (every && run.combo % every === 0 && src !== 'boom' && src !== 'nova') comboBoom(o, c);

  let mul = D.incomeMul(st) * (run.hot > 0 ? 2 : 1) * (o.gold ? 20 : o.nova ? 6 : 1);
  if (src === 'nova') mul *= D.novaMul(st.up.nova);
  mul *= 1 + D.comboPct(st.up.combo) * Math.min(run.combo, D.COMBO_CAP);
  if (run.t < D.rushDur(st.up.rush)) mul *= 2;
  if (src === 'zero') mul *= D.zgoldMul(st.up.zgold);
  if (run.frenzy > 0) mul *= D.fgoldMul(st.up.fgold);
  let tag = '', color = '#ffffff', size = 15;
  let nCoins = clamp(8 + 3 * Math.round(Math.log2(o.need + 1)) + Math.round(6 * big), 12, 30); // 东西越大、越难切，掉得越多
  let tint = GOLD, power = 1, lightColor = 0xfff2d8, lightPow = 0.5 + 0.5 * big;

  const mirror = !def.heals && !o.special && Math.random() < D.critChance(st.up.mirror);
  if (mirror) {
    // 镜面切口：顿一下、一道贯穿全屏的亮线、切面变成镜子、掉青色的币
    const cm = D.critMul(st.up.mirrormul);
    mul *= cm;
    tag = `镜面！×${cm}`;
    color = '#9eeaff';
    size = 30;
    nCoins += 18;
    tint = MIRROR;
    power = 1.3;
    lightColor = 0x9eeaff;
    lightPow = 2.4;
    hitStop(0.1);
    flash('#bff2ff', 0.3, 0.3);
    shake(0.16);
    kick(1.3);
    scars.push({ x: o.sx, y: o.sy, ux, uy, len: W + H, t: 0, life: 0.4, w: 5, color: '158,234,255' });
    rings.push({ x: o.sx, y: o.sy, r0: o.sr, r1: o.sr * 3.2, t: 0, life: 0.45, color: '158,234,255', w: 5 });
    burst(o.sx, o.sy, 26, '190,244,255');
    sfx.mirror();
  }
  const lootP = (def.loot ? 0.12 : 0) + D.lootChance(st.up.loot);
  if (!o.special && !def.heals && Math.random() < lootP) {
    // 开出横财：金币喷出来
    mul *= 10;
    color = '#ffcf5a';
    size = 30;
    nCoins = 80;
    power = 1.7;
    lightColor = 0xffc94a;
    lightPow = 3;
    banner('开出横财', '×10', 'gold');
    flash('#ffd66b', 0.4, 0.45);
    shake(0.3);
    kick(1.8);
    hitStop(0.12);
    rings.push({ x: o.sx, y: o.sy, r0: o.sr, r1: o.sr * 4.5, t: 0, life: 0.6, color: '255,207,90', w: 7 });
    burst(o.sx, o.sy, 46, '255,207,90', 620);
    sfx.jackpot();
  } else if (def.loot && !o.gold && Math.random() < 0.1) tag = '纸条：谢谢开箱';
  if (o.gold) {
    color = '#ffcf5a';
    size = 28;
    nCoins = 110;
    power = 2.1;
    lightColor = 0xffc94a;
    lightPow = 2.6;
    run.hot = D.hotDur(st.up.hot);
    const hotFor = run.hot;
    setTimeout(() => banner('上热搜了', `收益 ×2 · ${hotFor} 秒`, 'gold'), 780); // 等特写放完再出字
    flash('#fff3c4', 0.32, 0.2);
    shake(0.3);
    closeUp(c);
    sfx.gold();
    if (st.up.goldtime) {
      // 加时每天有上限：加满了就不再加，免得一局越拖越长
      const add = Math.min(D.goldTime(st.up.goldtime), D.GOLD_TIME_CAP - run.bonusT);
      if (add > 0) {
        run.T += add;
        run.bonusT += add;
        toast(run.bonusT >= D.GOLD_TIME_CAP ? `加时 +${add} 秒（今天已加满 ${D.GOLD_TIME_CAP} 秒）` : `加时 +${add} 秒`, 'gold');
      }
    }
  }
  const reward = D.valueOf(def) * mul;
  st.money += reward;
  st.total += reward;
  run.earned += reward;
  run.opened++;
  if (!def.special) {
    if (!st.seen[def.id]) toast(`图鉴 +1：${def.name}（${def.reach ? '距离 ' : ''}${D.fmtLen(def.size)}）`);
    st.seen[def.id] = (st.seen[def.id] || 0) + 1;
  }
  if (o.nova) {
    // 超新星：自己先喷一大把金币，然后气浪往外扩，扩到哪炸到哪
    color = '#ffcf5a';
    size = 30;
    nCoins = 70;
    power = 2.2;
    lightColor = 0xffd9a0;
    lightPow = 3.4;
    novaBlast(c);
  }
  pops.push({
    x: o.sx, y: o.sy - o.sr * 0.4, text: `${tag ? tag + '  ' : ''}+¥${D.fmtMoney(reward)}`, color, t: 0, size,
    life: o.gold ? 1.7 : size > 20 ? 1.2 : 0.7,
    at: o.gold ? c.clone().setY(c.y + o.vis * 1.2) : null, // 特写时镜头在动，字要钉在东西上
  });
  dropCoins(c, nCoins, reward, tint, power);

  // 每次切开都有的反馈：闪一下光、镜头一顿、崩一堆碎屑、一圈气浪
  pulseAt(c, lightColor, lightPow);
  kick(0.18 + 0.24 * big);
  shake(0.02 + 0.045 * big);
  spawnBits(o, 6 + Math.round(7 * big), 1 + 0.4 * big);
  if (!o.gold) rings.push({ x: o.sx, y: o.sy, r0: o.sr * 0.6, r1: o.sr * 1.9, t: 0, life: 0.28, color: '255,255,255', w: 3 });
  if (src !== 'nova' && src !== 'boom') sfx.open(big, run.combo); // 被爆炸带开的不单独出声，爆炸自己有声

  // 余波：旁边的东西各挨几刀
  if (st.up.splash > 0 && depth < 2) {
    const reach = 1.5 * field.unit;
    rings.push({ x: o.sx, y: o.sy, r0: o.sr, r1: o.sr + reach * (o.sr / o.vis) * 1.05, t: 0, life: 0.3, color: '255,255,255', w: 2.5 });
    for (const p of [...run.objs]) {
      if (p === o || p.state !== 'alive' || p.far) continue;
      if (Math.hypot(p.x - o.x, p.z - o.z) > o.vis + p.vis + reach) continue;
      const dx = p.sx - o.sx, dy = p.sy - o.sy, l = Math.hypot(dx, dy) || 1;
      hit(p, -dy / l, dx / l, D.splashCuts(st.up.splash), depth + 1, 'splash');
    }
  }

  if (def.heals && !o.gold) {
    // 地球：停一拍，再停一拍，没有滑开。切口自己合上了。
    o.state = 'heal';
    o.healT = 0;
    scars.push({ x: o.sx, y: o.sy, ux, uy, len: o.sr * 1.5, t: 0, life: 1.1, w: 5, follow: o, color: '158,234,255' });
    sfx.thud();
    shake(0.25);
    if (!st.earthBonus) {
      st.earthBonus = true;
      setTimeout(() => banner('切口合上了', '地球没有裂开', ''), 500);
      setTimeout(() => toast('全世界都在看直播：收益永久 ×2', 'gold'), 1900);
    }
  } else {
    // 切开：按划过的方向定切面（切面过相机，所以切口在屏幕上是一条线）
    camR.setFromMatrixColumn(camera.matrixWorld, 0);
    camU.setFromMatrixColumn(camera.matrixWorld, 1);
    const v = c.clone().sub(camera.position).normalize();
    let d = camR.clone().multiplyScalar(ux).addScaledVector(camU, -uy);
    const n = new V3().crossVectors(v, d).normalize();
    d = new V3().crossVectors(n, v).normalize();
    o.state = 'cut';
    o.cutT = 0;
    o.cut = makeHalves(o, c, d, n, mirror ? 'mirror' : o.gold ? 'gold' : '');
    if (o.gold) {
      vfx.goldCut(c, d, n, o.vis);
      sfx.whoosh();
      sfx.jackpot();
    }
    o.group.visible = false;
    if (!o.gold) scars.push({ x: o.sx, y: o.sy, ux, uy, len: o.sr * 1.5, t: 0, life: HOLD + 0.12, w: 4.5, color: '158,234,255' });
    if (def.reach && !st.ended) run.endingT = 1.5;
  }

  announce(D.tryUnlock(st, run.sceneIdx));
  renderGoal();
}

/** 新东西上场：横幅 + 当场放一个出来。 */
function announce(list) {
  if (!list.length) return;
  for (const d of list) {
    toast(`新货上场：${d.name}（${D.fmtLen(d.size)}）`, 'gold');
    if (run.phase === 'day') makeObj(d, { x: 0, z: field.cz });
  }
  const d = list[list.length - 1];
  banner('新货上场', d.name, '');
  flash('#ffffff', 0.18, 0.3);
  sfx.unlock();
}

function makeHalves(o, c, d, n, kind) {
  const mirror = kind === 'mirror', gold = kind === 'gold';
  const pivot = new THREE.Group();
  pivot.position.copy(c);
  scene.add(pivot);
  const halves = [];
  const mats = [];
  for (const s of [1, -1]) {
    const half = new THREE.Group();
    pivot.add(half);
    const plane = new THREE.Plane();
    const clone = o.group.clone(true);
    clone.position.sub(c);
    half.add(clone);
    // 切面：把背面涂成切面的颜色，从切口看进去就是实心的。镜面切口的切面是一面镜子。
    const cap = mirror
      ? new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 1, roughness: 0.03, envMapIntensity: 3, emissive: 0x7fdcff, emissiveIntensity: 0.9, side: THREE.BackSide, clippingPlanes: [plane] })
      : gold
        ? new THREE.MeshBasicMaterial({ color: new THREE.Color(1.9, 1.0, 0.16), side: THREE.BackSide, clippingPlanes: [plane] }) // 热搜目标：切面是一块烧红的金子
        : new THREE.MeshBasicMaterial({ color: new THREE.Color(o.def.inner).multiplyScalar(0.92), side: THREE.BackSide, clippingPlanes: [plane] });
    mats.push(cap);
    const list = [];
    clone.traverse((m) => list.push(m));
    for (const m of list) {
      if (m.isSprite) {
        m.visible = false;
        continue;
      }
      if (!m.material) continue;
      const src = m.material;
      const mm = src.clone();
      mm.clippingPlanes = [plane];
      mm.clipShadows = true;
      m.material = mm;
      mats.push(mm);
      if (m.isMesh && !src.transparent && src.side === THREE.FrontSide) m.add(new THREE.Mesh(m.geometry, cap));
    }
    halves.push({ s, half, plane });
  }
  // 切开的东西在地上躺一会儿再消失；场上已经很乱时就躺得短一点
  let lying = 0;
  for (const p of run.objs) if (p.state === 'cut') lying++;
  const linger = env.space ? 0.2 : clamp(1.5 - 0.13 * lying, 0.1, 1.5);
  const cut = { pivot, halves, mats, c, d, n, sep: o.vis * (gold ? 1.25 : 0.78), hop: env.space ? 0 : 0.4 * o.vis, linger: gold ? 0.9 : linger, real: gold };
  poseHalves(cut, 0, 1, 0);
  return cut;
}

const tmpN = new V3(), tmpP = new V3();
function poseHalves(cut, e, scale, hop) {
  cut.pivot.scale.setScalar(scale);
  for (const h of cut.halves) {
    h.half.position.copy(cut.n).multiplyScalar(h.s * e * cut.sep);
    h.half.position.y += hop;
    h.half.quaternion.setFromAxisAngle(cut.d, h.s * e * 0.95); // 往外倒，切面转向镜头
    tmpN.copy(cut.n).multiplyScalar(h.s).applyQuaternion(h.half.quaternion);
    tmpP.copy(h.half.position).multiplyScalar(scale).add(cut.c);
    h.plane.setFromNormalAndCoplanarPoint(tmpN, tmpP);
  }
}

function updateCut(o, dt) {
  const before = o.cutT;
  o.cutT += dt;
  const t = o.cutT, cut = o.cut;
  if (before < HOLD && t >= HOLD) sfx.cha(o.vis > 1);
  const k = clamp((t - HOLD) / SLIDE, 0, 1);
  const e = easeBounce(k); // 弹开，落地时颠一下
  const hop = Math.sin(Math.PI * k) * cut.hop;
  const f = clamp((t - HOLD - SLIDE - cut.linger) / FADE, 0, 1);
  poseHalves(cut, e, 1 - f * f, hop);
  if (f >= 1) {
    scene.remove(cut.pivot);
    cut.mats.forEach((m) => m.dispose());
    removeObj(o);
  }
}

// ───────── 爆炸：超新星、连击爆发 ─────────

/** 一圈往外扩的气浪：扩到哪样东西，那样东西就直接切开。 */
function pushBlast(c, reach, speed, src) {
  run.blasts.push({ x: c.x, z: c.z, r: 0, reach, speed, src, done: new Set() });
}

/** 超新星被切开：全场一起炸。 */
function novaBlast(c) {
  const reach = Math.hypot(field.hx * 2, field.z1 - field.z0) + 2; // 够盖住整个场地
  pushBlast(c, reach, reach / 0.55, 'nova');
  vfx.blast(c, reach * 0.55, 0xffb040, true);
  banner('超新星', '全场一起炸', 'gold');
  flash('#fff3d0', 0.6, 0.4);
  shake(0.55);
  kick(2.4);
  hitStop(0.14);
  sfx.nova();
}

/** 连击满了若干层：以刚切开的那样东西为中心炸一圈，再白送一把金币。 */
function comboBoom(o, c) {
  const reach = 4.2 * field.unit;
  pushBlast(c, reach, reach / 0.3, 'boom');
  vfx.blast(c, reach, 0xff8a3d, false);
  const bonus = D.valueOf(o.def) * D.incomeMul(st) * 3;
  st.money += bonus;
  st.total += bonus;
  run.earned += bonus;
  dropCoins(c, 36, bonus, GOLD, 1.8);
  pops.push({ x: o.sx, y: o.sy - o.sr - 30, text: `${run.combo} 连击爆发！`, color: '#ffb070', t: 0, life: 1.1, size: 26 });
  flash('#ffb070', 0.25, 0.25);
  shake(0.2);
  kick(1);
  sfx.boom();
}

function updateBlasts(dt) {
  for (let i = run.blasts.length - 1; i >= 0; i--) {
    const b = run.blasts[i];
    b.r += b.speed * dt;
    for (const p of [...run.objs]) {
      if (p.state !== 'alive' || p.far || p.gold || p.nova || b.done.has(p)) continue; // 金色目标留给玩家自己切（它有自己的特写）
      const dx = p.x - b.x, dz = p.z - b.z;
      if (Math.hypot(dx, dz) - p.vis > b.r) continue;
      b.done.add(p);
      // 刀口垂直于“从爆心指过来”的方向：两半正好朝外飞
      const cx = (0.5 + 0.5 * tmpV.set(b.x, 0.5, b.z).project(camera).x) * W, cy = (0.5 - 0.5 * tmpV.y) * H;
      const rx = p.sx - cx, ry = p.sy - cy, l = Math.hypot(rx, ry) || 1;
      openObj(p, -ry / l, rx / l, 1, b.src);
    }
    if (b.r >= b.reach) run.blasts.splice(i, 1);
  }
}

// ───────── 能力 ─────────

function pushSweeps(pow, delay, dir) {
  run.sweeps.push({ axis: 'x', dir, t: 0, pos: null, pow, delay });
  if (st.up.zcross) run.sweeps.push({ axis: 'y', dir, t: 0, pos: null, pow, delay }); // 十字斩：再来一道从上往下的
}

function sweepFx() {
  flash('#dff6ff', 0.22, 0.3);
  shake(0.22);
  kick(0.9);
  sfx.zero();
}

/** 零点那一刀：一道光横扫全场，每样东西直接切掉一截。 */
function useZero() {
  if (run.phase !== 'day' || !st.up.zero || run.cdZero > 0 || run.sweeps.length) return;
  run.cdZero = D.zeroCd(st.up.zero);
  run.sweepDir *= -1;
  pushSweeps(1, 0, run.sweepDir);
  if (st.up.zecho) pushSweeps(D.echoPow(st.up.zecho), 2.1, -run.sweepDir); // 回声：过一会儿原路扫回来
  sweepFx();
}

/** 乱刀：几秒内每一刀算三刀。 */
function useFrenzy() {
  if (run.phase !== 'day' || !st.up.frenzy || run.cdFrenzy > 0) return;
  run.cdFrenzy = D.frenzyCd(st.up.fcd);
  run.frenzy = D.frenzyDur(st.up.frenzy);
  banner('乱刀', `每一刀算 ${D.FRENZY_MUL} 刀`, 'gold');
  flash('#ff9a5a', 0.25, 0.35);
  kick(0.8);
  sfx.frenzy();
}

function updateSweeps(dt) {
  for (let i = run.sweeps.length - 1; i >= 0; i--) {
    const sw = run.sweeps[i];
    if (sw.delay > 0) {
      sw.delay -= dt;
      if (sw.delay <= 0 && sw.axis === 'x') sweepFx();
      continue;
    }
    sw.t += dt / 0.6;
    const span = sw.axis === 'x' ? W : H;
    const pos = sw.dir > 0 ? -60 + (span + 120) * sw.t : span + 60 - (span + 120) * sw.t;
    if (sw.pos !== null) {
      const a = Math.min(sw.pos, pos), b = Math.max(sw.pos, pos), pct = D.zeroPct(st.up.zero) * sw.pow;
      for (const o of [...run.objs]) {
        if (o.state !== 'alive' || o.far) continue;
        const q = sw.axis === 'x' ? o.sx : o.sy;
        if (q >= a && q < b) hit(o, sw.axis === 'x' ? 0 : 1, sw.axis === 'x' ? 1 : 0, Math.max(1, Math.ceil(o.need * pct)), 0, 'zero');
      }
    }
    sw.pos = pos;
    if (sw.t >= 1) run.sweeps.splice(i, 1);
  }
}

/** 帮手自己找一样东西来一刀。 */
function helperCut(i) {
  const list = run.objs.filter((o) => o.state === 'alive' && !o.far && o.age > 0.3);
  if (!list.length) return;
  const o = list[(Math.random() * list.length) | 0], a = rnd(0, 6.283);
  pops.push({ x: o.sx + o.sr * 0.7, y: o.sy - o.sr * 0.7, text: i ? '✂️' : '🔪', color: '#fff', t: 0, life: 0.45, size: 18 });
  hit(o, Math.cos(a), Math.sin(a), D.helperPow(st.up.hpower), 0, 'helper');
}

const SKILLS = [
  { id: 'zero', key: '空格', name: '零点那一刀', use: useZero, cd: () => run.cdZero, total: () => D.zeroCd(st.up.zero), on: () => run.sweeps.some((s) => s.delay <= 0) },
  { id: 'frenzy', key: 'E', name: '乱刀', use: useFrenzy, cd: () => run.cdFrenzy, total: () => D.frenzyCd(st.up.fcd), on: () => run.frenzy > 0 },
];

function renderSkills() {
  $('#skills').innerHTML = SKILLS.filter((s) => st.up[s.id] > 0)
    .map(
      (s) => `<div class="skill" data-id="${s.id}"><div class="slot">${icons.has(s.id) ? `<img class="ski" src="./assets/icons/${s.id}.png" alt="">` : `<b class="sk-t">${s.name}</b>`}<i class="cdm"></i><kbd>${TOUCH ? '点按' : s.key}</kbd></div><span>${s.name}<small></small></span></div>`,
    )
    .join('');
}

function updateSkills() {
  for (const el of $('#skills').children) {
    const s = SKILLS.find((x) => x.id === el.dataset.id);
    const cd = s.cd();
    el.style.setProperty('--cd', clamp(cd / s.total(), 0, 1));
    el.classList.toggle('ready', cd <= 0 && run.phase === 'day');
    el.classList.toggle('on', s.on());
    const txt = s.on() && s.id === 'frenzy' ? `还剩 ${Math.ceil(run.frenzy)} 秒` : cd > 0 ? `${Math.ceil(cd)} 秒` : '可以用了';
    if (el._t !== txt) el.querySelector('small').textContent = el._t = txt;
  }
}

// ───────── 一天的流程 ─────────

function clearObjs() {
  for (const o of run.objs) {
    if (o.cut) {
      scene.remove(o.cut.pivot);
      o.cut.mats.forEach((m) => m.dispose());
    }
    if (o.state !== 'dead') removeObj(o);
  }
  run.objs.length = 0;
}

// ───────── 换场景的过场：从旧场景一路拉远，穿过一层云（或者一片光），落到新场景上 ─────────

const travel = { on: false, t: 0, from: 0, to: 0, swapped: false, k: 0, A: new V3(), v0: 1, v1: 1 };
const TRAVEL = 3.6; // 全程几秒
const ZOOM = 7; // 旧场景缩到几分之一、新场景从几倍缩回来
// 中间那一层是什么颜色：出屋子是暗的，上天是云，出大气层是天蓝，飞出行星系是一片恒星的光
const WIPE = ['', '#17100b', '#eef6ff', '#bfe0ff', '#fff0cc'];
/** 镜头落到新场景时先对着哪儿（再平移到场地正中）。 */
function anchorOf(idx) {
  const d = field.z1 - field.z0;
  if (idx === 1) return new V3(-field.hx * 0.5, 0, field.cz - d * 0.22); // 路口左上角的公交车道
  if (idx === 2) return new V3(-field.hx * 0.42, 0, field.z0 + 0.4); // 渔村外面的栈桥
  if (idx === 3) return new V3(-field.hx * 0.55, 0.9, field.cz - d * 0.3); // 一条轨道上
  return new V3(field.hx * 0.45, 0.9, field.cz - d * 0.22);
}
/** 这个场景的画面大概有多宽（给过场上的“视野”读数用）。 */
const viewOf = (idx) => D.sceneDefs(idx)[0].size * 30;

function startTravel(from, to) {
  Object.assign(travel, { on: true, t: 0, from, to, swapped: false, k: 0, v0: viewOf(from), v1: viewOf(to) });
  run.phase = 'travel';
  stage.classList.add('travel');
  $('#wipe').style.background = WIPE[to] ?? '#000';
  $('#zoomout').classList.add('show');
  sfx.whoosh();
}

function updateTravel(real) {
  const tv = travel;
  tv.t += real;
  const u = Math.min(1, tv.t / TRAVEL);
  tv.k = Math.sin(Math.PI * u);
  if (!tv.swapped && u >= 0.5) {
    // 盖得最严的那一刻换布景和灯光
    tv.swapped = true;
    setScene(tv.to);
    tv.A.copy(anchorOf(tv.to));
    sfx.scene();
    $('#sc-name').textContent = D.SCENES[tv.to].name;
    $('#sc-blurb').textContent = D.SCENES[tv.to].blurb;
    $('#scenecard').classList.add('show', 'travel');
  }
  const g = env.group;
  if (!tv.swapped) {
    // 前半段：旧场景越缩越小，越缩越快
    const k = Math.exp(-Math.log(ZOOM) * (u / 0.5) ** 2);
    g.scale.setScalar(k);
    g.position.set(0, 0, field.cz * (1 - k));
  } else {
    // 后半段：新场景从放大的状态缩回来，同时把镜头从落点平移到场地正中
    const v = (u - 0.5) / 0.5;
    const k = Math.exp(Math.log(ZOOM) * (1 - easeOut(v)));
    tmpA.set(0, 0, field.cz).lerp(tv.A, easeIO(v));
    g.scale.setScalar(k);
    g.position.copy(tmpA).addScaledVector(tv.A, -k);
  }
  $('#wipe').style.opacity = clamp(1 - Math.abs(u - 0.5) / 0.12, 0, 1);
  // 视野读数：按倍数匀速涨上去
  $('#zo-v').textContent = D.fmtLen(tv.v0 * Math.pow(tv.v1 / tv.v0, easeIO(u)));
  if (u >= 1) {
    tv.on = false;
    tv.k = 0;
    g.scale.setScalar(1);
    g.position.set(0, 0, 0);
    stage.classList.remove('travel');
    $('#zoomout').classList.remove('show');
    $('#wipe').style.opacity = 0;
    run.phase = 'day';
    setTimeout(() => $('#scenecard').classList.remove('show', 'travel'), 900);
    announce(D.tryUnlock(st, run.sceneIdx));
  }
}

// ───────── 新手引导 ─────────
// 第一次进来：场上只放一块橡皮，表不走，一根手指示范“划过去”。切开了，第一天才正式开始。
// 手机上最容易卡住的地方是“点”：点一下不算刀，要划过去。所以点了没划会专门提醒一句。

const TUT_KEY = 'cut-game-tut';
function needTut() {
  if (st.day !== 1 || st.total > 0) return false;
  try {
    return localStorage.getItem(TUT_KEY) !== '1';
  } catch {
    return true;
  }
}

function tutText(big, small) {
  const el = $('#tut');
  el.querySelector('b').textContent = big;
  el.querySelector('small').textContent = small;
}

function startTut() {
  const o = makeObj(D.OBJECTS.find((d) => d.id === 'eraser'), { x: 0, z: field.cz });
  Object.assign(o, { still: true, py: 0, ox: 0, oz: 0, rx: 0, rz: 0, sqx: 1, sqy: 1 }); // 老老实实待在正中间，别蹦
  o.vis *= 2; // 放大一倍：手机上原来的橡皮只有指甲盖大，不好认也不好划
  run.tut = { o, t: 0, x: center.x, y: center.y, r: 40, doneT: null };
  tutText(TOUCH ? '按住屏幕，划过这块橡皮' : '移动鼠标，划过这块橡皮', TOUCH ? '划过去就是一刀，点一下不算' : '不用点，划过去就是一刀');
  $('#tut').classList.add('show');
}

function tutHit(o) {
  const tu = run.tut;
  if (o !== tu.o || tu.doneT != null) return;
  $('#tut').classList.remove('nag');
  if (o.hp > 0) tutText('对，就这样！再划一刀', `还差 ${Math.ceil(o.hp)} 刀就切开`);
  else {
    // 切开了：停一拍让人看清，然后开始走表、上货
    tu.doneT = 1.2;
    tutText('切开了！', `掉的钱自动到账。${Math.round(run.T)} 秒内，切得越多越好`);
    $('#tut').classList.add('done');
    try {
      localStorage.setItem(TUT_KEY, '1');
    } catch {}
  }
}

/** 点了一下却没划：提醒一句。 */
function tutNag(mouse) {
  const tu = run.tut;
  if (!tu || tu.doneT != null) return;
  const el = $('#tut');
  el.querySelector('small').textContent = mouse ? '不用点：直接移动鼠标，从它身上划过去' : '点一下不算：按住屏幕，从它身上划过去';
  el.classList.remove('nag');
  void el.offsetWidth;
  el.classList.add('nag');
  sfx.no();
}

function updateTut(dt) {
  const tu = run.tut;
  tu.t += dt;
  if (tu.doneT != null && (tu.doneT -= dt) <= 0) {
    run.tut = null;
    for (let i = 0; i < D.stockCount(st.up.stock); i++) run.pending.push(0.05 + i * 0.1);
    setTimeout(() => $('#tut').classList.remove('show', 'done'), 1500);
  }
}

/** 引导的画面：四周压暗、橡皮外面一圈虚线、一根手指（电脑上是鼠标箭头）来回示范划过去。 */
function drawTut(tc) {
  const tu = run.tut, o = tu.o;
  if (o.state === 'alive' && o.sx > -900) {
    tu.x = o.sx;
    tu.y = o.sy;
    tu.r = o.sr;
  }
  const x = tu.x, y = tu.y, r = Math.max(tu.r, 26);
  const done = tu.doneT != null;
  const fade = done ? clamp(tu.doneT / 0.6, 0, 1) : clamp(tu.t / 0.4, 0, 1);
  const g = ctx.createRadialGradient(x, y, r * 2.4, x, y, r * 6);
  g.addColorStop(0, 'rgba(8,6,4,0)');
  g.addColorStop(1, `rgba(8,6,4,${0.62 * fade})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // 说明贴在橡皮下面
  const el = $('#tut');
  el.style.left = `${x}px`;
  const gap = Math.max(r * 2.2, 74) + 22, h = el.offsetHeight || 70;
  el.style.top = `${y + gap + h > H - 12 ? Math.max(8, y - gap - h) : y + gap}px`; // 下面放不下（横着拿的手机）就放上面
  if (done) return;

  ctx.save();
  ctx.strokeStyle = `rgba(255,236,190,${0.55 + 0.35 * Math.sin(envT * 6)})`;
  ctx.lineWidth = 3;
  ctx.setLineDash([10, 9]);
  ctx.lineDashOffset = -envT * 30;
  ctx.beginPath();
  ctx.arc(x, y, r * 1.6, 0, 6.283);
  ctx.stroke();
  ctx.setLineDash([]);

  // 示范：从左下划到右上，再从右上划回来。一趟 1.5 秒：落下、划过、抬起
  const P = 1.5, u = (tu.t % (P * 2)) / P, back = u >= 1, k = back ? u - 1 : u;
  const m = easeIO((k - 0.18) / 0.5);
  const a = clamp(k / 0.14, 0, 1) * clamp((1 - k) / 0.2, 0, 1) * (tapAt ? 0.2 : 1); // 人自己按着屏幕时，示范让开
  const d = Math.max(r * 2.3, 78);
  const ax = x - d * 0.86, ay = y + d * 0.5, bx = x + d * 0.86, by = y - d * 0.5;
  const [x0, y0, x1, y1] = back ? [bx, by, ax, ay] : [ax, ay, bx, by];
  const fx = x0 + (x1 - x0) * m, fy = y0 + (y1 - y0) * m;
  ctx.lineCap = 'round';
  for (const [lw, col] of [[15, `rgba(${tc},${0.22 * a})`], [6.5, `rgba(${tc},${0.75 * a})`], [2.4, `rgba(255,255,255,${a})`]]) {
    ctx.strokeStyle = col;
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(fx, fy);
    ctx.stroke();
  }
  ctx.globalAlpha = a;
  ctx.translate(fx, fy);
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#14110e';
  ctx.fillStyle = '#fff6e2';
  ctx.lineWidth = 3.5;
  if (TOUCH) {
    // 一根手指：指尖按在 (fx, fy)
    ctx.strokeStyle = `rgba(255,255,255,0.9)`;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, 17, 0, 6.283);
    ctx.stroke();
    ctx.rotate(-0.42);
    ctx.strokeStyle = '#14110e';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.roundRect(-13, -9, 26, 74, 13);
    ctx.fill();
    ctx.stroke();
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 4, 8, Math.PI * 1.1, Math.PI * 1.9); // 指甲
    ctx.stroke();
  } else {
    // 鼠标箭头：尖儿在 (fx, fy)
    ctx.beginPath();
    for (const [i, [px, py]] of [[0, 0], [0, 30], [7.5, 23.5], [13, 35], [18, 32.5], [12.5, 21], [22, 21]].entries()) {
      if (i) ctx.lineTo(px, py);
      else ctx.moveTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

// ───────── 解锁山河：关注作者 + 给视频点赞收藏（platform.js 的 initSocial）─────────
// 长度够了、要从街区飞去山河的那一天开始前拦一下。已经到过山河的老存档不拦。
// 查不了的环境（SDK 没拉到、接口不支持）不拦；接口返回认不出来的项也算过，宁可放过不能卡死玩家。
const GATE_SCENE = 2;
// 总开关：2026-12-03 在正式链接上用 ?gatetest 测通检测以后打开。出了问题改成 false 发一版就能关掉。
const GATE_LIVE = false; // 本地化：已去除三连/关注检测
let social; // undefined：还在初始化；null：这个环境查不了
const socialReady = initSocial().then((s) => (social = s), () => (social = null));
let gateThen = null; // 解锁以后接着做什么（下一天 / 开始）
let gateFails = 0; // 连着查失败几次：没登录、网络不好时别让人卡死在这儿
const gateDone = { follow: false, like: false, fav: false };
const GATE_NAME = { follow: '关注', like: '点赞', fav: '收藏' };

/**
 * 要拦的话返回 true（之后由 gatePrecheck 决定弹不弹卡片）；then 是放行以后接着做的事。
 * 不弹卡片就先在后台查一次：已经关注、点赞、收藏过的玩家直接放行，不打扰。
 */
let gatePrechecking = false;
function gateBlock(then) {
  if (!GATE_LIVE || st.social || st.scene >= GATE_SCENE || D.sceneForLevel(D.levelOf(st)) < GATE_SCENE || social === null) return false;
  gateThen = then;
  if (!gatePrechecking) gatePrecheck(); // 正在查的时候又点了一次：等这次的结果
  return true;
}
async function gatePrecheck() {
  gatePrechecking = true;
  const btn = $('#btn-next');
  const label = btn.textContent;
  btn.disabled = true;
  try {
    await Promise.race([socialReady, new Promise((r) => setTimeout(r, 4000))]);
    if (!social) return gatePass(null); // 查不了：不拦
    let r;
    try {
      // 正常环境一秒内就回来；宿主不应答时 SDK 要等很久才超时，别让玩家对着按钮干等
      r = await Promise.race([social.check(), new Promise((_, no) => setTimeout(() => no(new Error('precheck timeout')), 4000))]);
    } catch (e) {
      console.warn('[gate] precheck', e); // 没登录、宿主不给查：不拦，也不打扰
      return gatePass(null);
    }
    for (const k of Object.keys(gateDone)) gateDone[k] = r[k] !== false; // null（认不出来）也算过
    if (Object.values(gateDone).every(Boolean)) return gatePass(null); // 早就做完了：直接放行，不弹卡片
    gateWent = {};
    $('#gate-msg').textContent = '';
    $('#gate-mock').hidden = !social.mock;
    renderGate();
    $('#gate').classList.add('show');
  } finally {
    gatePrechecking = false;
    btn.disabled = false;
    btn.textContent = label;
  }
}
function renderGate(went = {}) {
  for (const el of document.querySelectorAll('#gate .task')) {
    const t = el.dataset.t, ok = gateDone[t];
    el.classList.toggle('done', ok);
    el.querySelector('.st').textContent = ok ? '已完成 ✓' : went[t] ? '已前往，做完回来检测' : '去完成 ›';
  }
}
let gateWent = {};
let gateBusy = false;
/** 查一遍完成情况。quiet：只刷新任务行（打开卡片、从别的页面回来时），不提示、不放行。 */
async function gateCheck(quiet = false) {
  if (gateBusy) return;
  gateBusy = true;
  const btn = $('#gate-go');
  if (!quiet) {
    btn.disabled = true;
    btn.textContent = '检测中…';
  }
  try {
    if (social === undefined) await new Promise((r) => setTimeout(r, 800)); // SDK 还没初始化完：等一下
    if (!social) return gatePass(); // 查不了：不拦
    const r = await social.check();
    gateFails = 0;
    if (GATE_TEST) $('#gate-mock').textContent = `测试模式 · 接口原始返回：${JSON.stringify(r.raw)} → 解析：${JSON.stringify({ follow: r.follow, like: r.like, fav: r.fav })}`;
    for (const k of Object.keys(gateDone)) gateDone[k] = r[k] !== false; // null（认不出来）也算过
    renderGate(gateWent);
    if (quiet) return;
    const left = Object.keys(gateDone).filter((k) => !gateDone[k]);
    if (!left.length) return gatePass();
    $('#gate-msg').textContent = `还差：${left.map((k) => GATE_NAME[k]).join('、')}。点上面的任务去完成，回来再检测一次。`;
    sfx.deny?.();
  } catch (e) {
    console.warn('[gate] check', e);
    if (quiet) return;
    gateFails++;
    if (GATE_TEST) {
      $('#gate-mock').textContent = `测试模式 · 第 ${gateFails} 次检测出错：${JSON.stringify(e?.raw ?? { err: String(e?.message ?? e) })}`;
      $('#gate-msg').textContent = gateFails >= 3 ? '测试模式：连续 3 次出错（正式版这里会放行，免得玩家卡住）' : '测试模式：检测出错，原因见卡片底部';
      return;
    }
    if (gateFails >= 3) return gatePass('一直查不到，先放你过去，记得回来支持一下～');
    $('#gate-msg').textContent = '没查到结果：可能没登录 B 站，或者网络不太好。再点一次试试。';
  } finally {
    gateBusy = false;
    btn.disabled = false;
    btn.textContent = '检测完成情况，继续游戏';
  }
}
/** 放行。msg 为 null 时不提示（预检就通过了，别打扰）。 */
function gatePass(msg = '解锁山河！谢谢支持') {
  if (GATE_TEST && $('#gate').classList.contains('show')) {
    $('#gate-msg').textContent = '测试模式：检测通过（正式版这里会关掉卡片、飞去山河；存档没改）';
    return;
  }
  st.social = 1;
  save();
  $('#gate').classList.remove('show');
  if (msg) toast(msg, 'gold');
  const then = gateThen;
  gateThen = null;
  then?.();
}
// 测试用：链接带 ?gatetest 时一打开就弹解锁卡片，走真实检测，把接口原始返回写在卡片上（手机上没法看控制台）。检测通过也不改存档。
const GATE_TEST = new URLSearchParams(location.search).has('gatetest');
if (GATE_TEST) setTimeout(() => {
  $('#gate-mock').hidden = false;
  $('#gate-mock').textContent = social === null ? '测试模式 · 这个环境查不了（SDK 没拉到或接口不支持），正式版会直接放行' : '测试模式 · 点下面的按钮检测';
  renderGate();
  $('#gate').classList.add('show');
}, 2500);
$('#gate .tasks').addEventListener('click', (e) => {
  const el = e.target.closest('.task');
  if (!el || gateDone[el.dataset.t] || !social) return;
  audioOn();
  social.open(el.dataset.t); // navigate 要在点击里同步调
  gateWent[el.dataset.t] = true;
  renderGate(gateWent);
});
$('#gate-go').addEventListener('click', () => {
  audioOn();
  gateCheck();
});
$('#gate-x').addEventListener('click', () => $('#gate').classList.remove('show'));
// 从视频页、作者空间回来：刷新一下任务行
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && $('#gate').classList.contains('show')) gateCheck(true);
});

function startDay() {
  if (cloudNewer) {
    st = cloudNewer;
    cloudNewer = null;
    toast('已换上云端更新的存档', 'gold');
  }
  if (gateBlock(startDay)) return;
  for (const id of ['#title', '#shop', '#ending']) $(id).classList.remove('show');
  layout();
  const lv = D.levelOf(st);
  const idx = D.sceneForLevel(lv);
  clearObjs();
  const moving = idx > st.scene; // 长度够了，要换到下一个场景：先摆出旧场景，再放过场
  setScene(moving ? st.scene : idx);
  Object.assign(run, {
    phase: 'day', t: 0, T: D.dayLength(st.up.late), earned: 0, opened: 0, cuts: 0, hot: 0, frenzy: 0,
    goldT: rnd(6, 9) * D.hotGap(st.up.hot), helperT: [1, 1.7], heavyN: 0, combo: 0, comboT: 0, comboMax: 0,
    cdZero: 0, cdFrenzy: 0, pending: [], sweeps: [], endingT: 0,
    blasts: [], novaT: rnd(5, 8), meteorT: rnd(9, 13), meteorLeft: 0, meteorGapT: 0, bonusT: 0, tut: null,
  });
  $('#tut').classList.remove('show', 'done', 'nag');
  if (needTut()) startTut();
  else for (let i = 0; i < D.stockCount(st.up.stock); i++) run.pending.push(0.05 + i * 0.1);
  if (lv >= D.DINNER_SHOW) makeObj(D.OBJECTS.find((d) => d.reach));
  trails.forEach((t) => (t.length = 0));
  scars.length = sparks.length = pops.length = rings.length = bits.length = 0;
  pointer = null;
  if (st.total > 0 || run.tut) $('#hint').style.opacity = 0;
  const fresh = D.tryUnlock(st, idx); // 长度升上来以后，可能有东西够条件了
  if (moving) {
    const from = st.scene;
    st.scene = idx;
    startTravel(from, idx);
  } else if (fresh.length) setTimeout(() => announce(fresh), 500);
  renderScenes();
  renderSkills();
  renderGoal();
  save();
  flushCloud();
}

function endDay() {
  run.phase = 'end';
  run.endT = 0;
  run.sweeps.length = 0;
  run.frenzy = 0;
  run.combo = 0;
  pointer = null;
  $('#zero').style.display = 'flex';
  flash('#ffffff', 0.25, 0.4);
  sfx.timeup();
}

function openShop() {
  run.phase = 'shop';
  $('#zero').style.display = 'none';
  $('#shop-title').textContent = `第 ${st.day} 天 · 结算`;
  $('#shop-n').textContent = run.opened;
  $('#shop-combo').textContent = run.comboMax;
  $('#shop-earn').textContent = `¥${D.fmtMoney(run.earned)}`;
  showNode(null);
  $('#shop').classList.add('show');
  renderShop(); // 先显示再画：技能树要按显示出来的大小缩放
  save();
}

const TX = (n) => 620 + n.x * 128, TY = (n) => 345 + n.y * 108;
/** 技能属于哪条分支（顺着上一级一直找到连着起点的那个），界面按分支上色。 */
const BRANCH = { stock: 'biz', wide: 'blade', zero: 'act', helper: 'help', mirror: 'luck', nova: 'sky' };
function branchOf(n) {
  while (n.req !== 'root') n = D.nodeOf(n.req);
  return BRANCH[n.id];
}
const icons = new Set(); // assets/icons/ 里有图的技能
const iconOf = (n) => (icons.has(n.id) ? `<img class="ici" src="./assets/icons/${n.id}.png" alt="">` : n.icon);

/** 长度这一项的说明：下一级多长、离下一个场景还差几级。 */
function lenDesc() {
  const lv = D.levelOf(st);
  let desc = '一刀更长：同一样东西要切的次数减半';
  const g = D.nextGoal(st, D.sceneForLevel(lv));
  const next = D.SCENES[D.sceneForLevel(lv) + 1];
  if (next) {
    const gap = next.unlock - lv;
    desc += gap <= 1 ? `。买下这一级，解锁新场景「${next.name}」` : `。再升 ${gap} 级解锁「${next.name}」`;
  } else if (lv < D.MAX_LEVEL) desc += `。到 4.24 光年就够得着比邻星 b（还差 ${D.MAX_LEVEL - lv} 级）`;
  if (g.kind === 'len') desc += `。再升 ${g.levels} 级，${g.def.name}上场`;
  return desc;
}

function renderShop() {
  $('#shop-money').textContent = D.fmtMoney(st.money);
  // 技能树：正中间是长度，能点的技能画出来，再往外一层只露个问号
  let lines = '', thin = '';
  const lk = st.up.len, lmax = lk >= D.LEN.max, lcost = D.costOf(D.LEN, lk);
  let nodes = `<button class="node root ${lmax ? 's-max' : st.money < lcost ? 's-poor' : 's-can'}" data-id="len" style="left:${TX({ x: 0 })}px;top:${TY({ y: 0 })}px">
    <span class="ic">${iconOf(D.LEN)}</span><span class="lv">${D.fmtLen(D.lengthOf(lk + 1))}</span>
    <span class="nm">长度 ×2</span><span class="pr">${lmax ? '已升满' : '¥ ' + D.fmtMoney(lcost)}</span></button>`;
  for (const n of D.TREE) {
    const open = D.canBuy(st, n), hint = D.isHinted(st, n);
    if (!open && !hint) continue;
    const p = n.req === 'root' ? { x: 0, y: 0 } : D.nodeOf(n.req);
    const k = st.up[n.id];
    const xy = `x1="${TX(p)}" y1="${TY(p)}" x2="${TX(n)}" y2="${TY(n)}"`;
    lines += `<line ${xy}/>`;
    thin += `<line ${xy} class="thin ${k > 0 ? 'on' : ''}"/>`;
    const pos = `left:${TX(n)}px;top:${TY(n)}px`;
    if (hint) {
      nodes += `<div class="node s-hint" style="${pos}">？</div>`;
      continue;
    }
    const maxed = k >= n.max, cost = D.costOf(n, k), poor = !maxed && st.money < cost;
    const cls = maxed ? 's-max' : k > 0 ? 's-own' : 's-open';
    nodes += `<button class="node b-${branchOf(n)} ${cls} ${poor ? 's-poor' : ''}" data-id="${n.id}" style="${pos}">
      ${st.shop[n.id] ? '' : '<b class="new">新</b>'}
      <span class="ic">${iconOf(n)}</span>${levelHtml(k, n.max)}
      <span class="nm">${n.name}</span><span class="pr">${maxed ? '已点满' : '¥ ' + D.fmtMoney(cost)}</span></button>`;
  }
  $('#tree').innerHTML = `<svg viewBox="0 0 1240 690">${lines}${thin}</svg>${nodes}`;
  fitTree();
  const got = D.OBJECTS.filter((d) => st.seen[d.id]).length;
  const cur = D.sceneForLevel(D.levelOf(st));
  $('#book').innerHTML =
    `图鉴 ${got} / ${D.OBJECTS.length} · ${D.SCENES[cur].name}：` +
    D.OBJECTS.filter((d) => d.scene === cur)
      .map((d) => (st.seen[d.id] ? `<span class="got">${d.name} ×${st.seen[d.id]}</span>` : st.met[d.id] ? `<span>${d.name}</span>` : '<span>？？？</span>'))
      .join('');
}

/** 等级：档数少的画成一排小菱形，多的写数字。 */
function levelHtml(k, max) {
  if (max > 6) return `<span class="lv">${k}/${max}</span>`;
  let h = '<span class="pips">';
  for (let i = 0; i < max; i++) h += `<i class="${i < k ? 'on' : ''}"></i>`;
  return h + '</span>';
}

function fitTree() {
  const b = $('#treebox').getBoundingClientRect();
  if (!b.width) return;
  if (W < 560 || (H < 500 && W > H)) {
    // 手机（竖屏或横屏）：尽量按高度放满，但不小于手指点得准的大小（竖屏一个技能约 50px），放不下就上下左右拖；
    // 一开始把树根（长度）放在正中。树四周有 CSS 加的留白，所以按树根实际的位置去对
    const k = Math.max(W < 560 ? 0.64 : 0.6, Math.min(0.8, b.height / 690));
    $('#tree').style.setProperty('--s', k);
    const box = $('#treebox');
    if (!box.dataset.centered) {
      box.dataset.centered = 1;
      const r = box.querySelector('.node.root').getBoundingClientRect();
      box.scrollLeft += r.left + r.width / 2 - (b.left + b.width / 2);
      box.scrollTop += r.top + r.height / 2 - (b.top + b.height / 2);
    }
    return;
  }
  $('#tree').style.setProperty('--s', Math.min(1, b.width / 1240, b.height / 690));
}

/** 左边那块说明：鼠标移到哪个技能上，就讲哪个。 */
function showNode(id) {
  const n = id && D.TREE.find((x) => x.id === id);
  if (!n) {
    // 没指着哪个技能时，讲正中间的长度
    const lv = D.levelOf(st), L = D.lengthOf(lv), lmax = st.up.len >= D.LEN.max, cost = D.costOf(D.LEN, st.up.len);
    $('#nodeinfo').innerHTML = `<div class="h"><span class="ic b-root">${iconOf(D.LEN)}</span><div><b>长度 ×2</b>${lmax ? D.fmtLen(L) : `${D.fmtLen(L)} → ${D.fmtLen(L * 2)}`}</div></div>
      ${lmax ? '已升满。' : lenDesc()}
      ${lmax ? '' : `<div class="c ${st.money < cost ? 'poor' : ''}">¥ ${D.fmtMoney(cost)}${st.money < cost ? '（钱不够）' : ''}</div>`}`;
    return;
  }
  const k = st.up[n.id], maxed = k >= n.max, cost = D.costOf(n, k);
  $('#nodeinfo').innerHTML = `<div class="h"><span class="ic b-${branchOf(n)}">${iconOf(n)}</span><div><b>${n.name}</b>等级 ${k} / ${n.max}${n.key ? (TOUCH ? ' · 点技能格发动' : ` · 按键 ${n.key}`) : ''}</div></div>
    ${maxed ? '已点满。' : (k > 0 ? '下一级：' : '') + n.desc(k)}
    ${maxed ? '' : `<div class="c ${st.money < cost ? 'poor' : ''}">¥ ${D.fmtMoney(cost)}${st.money < cost ? '（钱不够）' : ''}</div>`}`;
}

function buy(id) {
  const u = D.nodeOf(id);
  if (!u) return;
  const k = st.up[id];
  if (k >= u.max || (id !== 'len' && !D.canBuy(st, u))) return;
  const cost = D.costOf(u, k);
  if (st.money < cost) return sfx.no();
  st.money -= cost;
  st.up[id]++;
  st.shop[id] = 1;
  if (id === 'len') sfx.buy();
  else sfx.node();
  if (k === 0 && u.key) toast(TOUCH ? `${u.name}：切的时候点底下的技能格` : `${u.name}：切的时候按 ${u.key}`, 'gold');
  renderShop();
  showNode(id);
  document.querySelector(`.node[data-id="${id}"]`)?.classList.add('bought');
  save();
}

function nextDay() {
  if (gateBlock(nextDay)) return; // 先拦再加天数，不然关掉卡片再点一次会多跳一天
  for (const n of D.TREE) if (D.canBuy(st, n)) st.shop[n.id] = 1; // 看过了，不再标「新」
  st.day++;
  startDay();
}

function showEnding() {
  st.ended = true;
  run.phase = 'ending';
  $('#end-text').innerHTML =
    `你用了 ${st.day} 天，把一刀从 1 厘米升到了 ${D.fmtLen(D.lengthOf(D.levelOf(st)))}，够到了 4.24 光年外的比邻星 b。<br>` +
    '桌子、果子和天线都被切开了，他们的星球没事。<br>他们顺着切口，望向天边一颗很暗的黄色小星星。<br><br>感谢游玩。';
  $('#ending').classList.add('show');
  sfx.jackpot();
  save();
  flushCloud();
}

// ───────── 界面 ─────────

function renderScenes() {
  const lv = D.levelOf(st);
  $('#scenes').innerHTML = D.SCENES.map((s, i) => `<span class="${i === run.sceneIdx ? 'now' : lv >= s.unlock ? 'open' : ''}">${s.name}</span>`).join('');
}

function renderGoal() {
  const g = D.nextGoal(st, Math.max(0, run.sceneIdx));
  let text = '', p = 0;
  if (g.kind === 'count') {
    text = `下一样「${g.def.name}」：再切开 ${g.need - g.have} 个${g.prev.name}`;
    p = g.have / g.need;
  } else if (g.kind === 'len') {
    text = `下一样「${g.def.name}」：长度再升 ${g.levels} 级`;
    p = 1;
  } else if (g.kind === 'scene') {
    text = `下一个场景「${g.scene.name}」：长度再升 ${g.levels} 级`;
    p = 1 - g.levels / (g.scene.unlock - g.base);
  } else if (g.kind === 'reach') {
    text = `够到比邻星 b：长度再升 ${g.levels} 级`;
    p = 1 - g.levels / (D.MAX_LEVEL - 37);
  }
  $('#goal').style.display = text ? '' : 'none';
  $('#goal-t').textContent = text;
  $('#goal-bar').style.width = `${clamp(p, 0, 1) * 100}%`;
}

const hudCache = {};
function setText(id, text) {
  if (hudCache[id] !== text) {
    hudCache[id] = text;
    $(id).textContent = text;
  }
}

let shownMoney = 0;
function updateHud(real = 1 / 60) {
  let pendingCoins = 0;
  for (const c of coins) pendingCoins += c.value;
  // 钱数滚着涨上去
  const target = Math.max(0, st.money - pendingCoins);
  shownMoney += (target - shownMoney) * Math.min(1, real * 14);
  if (Math.abs(target - shownMoney) <= Math.max(0.5, target * 1e-4)) shownMoney = target;
  const playing = run.phase === 'day' || run.phase === 'end';
  setText('#c-day', String(st.day));
  setText('#c-len', D.fmtLen(D.lengthOf(D.levelOf(st))));
  setText('#m-val', D.fmtMoney(shownMoney));
  setText('#m-day', playing ? `今天 +${D.fmtMoney(Math.max(0, run.earned - pendingCoins))}` : '');
  // 倒计时
  const left = run.phase === 'end' || run.phase === 'shop' ? 0 : clamp(run.T - run.t, 0, run.T);
  setText('#clock-t', left.toFixed(1));
  $('#clock-bar').style.width = `${(left / run.T) * 100}%`;
  $('#clock').classList.toggle('hurry', run.phase === 'day' && left <= 5);
  stage.classList.toggle('playing', run.phase === 'day');
  // 临时加成
  const rushLeft = D.rushDur(st.up.rush) - run.t;
  const buff = run.hot > 0 ? `热搜 ×2 · ${Math.ceil(run.hot)} 秒` : run.phase === 'day' && rushLeft > 0 ? `开门红 ×2 · ${Math.ceil(rushLeft)} 秒` : '';
  $('#buff').style.display = buff ? 'block' : 'none';
  if (buff) setText('#buff', buff);
  const hf = $('#hotframe');
  hf.style.opacity = run.hot > 0 || run.frenzy > 0 ? 1 : 0;
  hf.classList.toggle('frenzy', run.frenzy > 0);
  // 连击
  const cb = $('#combo');
  const on = run.combo >= 2 && run.phase === 'day';
  cb.classList.toggle('on', on);
  if (on) {
    const bonus = D.comboPct(st.up.combo) * Math.min(run.combo, D.COMBO_CAP);
    setText('#combo-n', String(run.combo));
    setText('#combo-b', bonus ? `收益 +${Math.round(bonus * 100)}%` : '');
    $('#combo-bar').style.width = `${clamp(run.comboT / D.COMBO_WINDOW, 0, 1) * 100}%`;
    cb.classList.toggle('hot', run.combo >= 10);
    cb.classList.toggle('max', run.combo >= D.COMBO_CAP);
  }
  updateSkills();
}

function line(x0, y0, x1, y1) {
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
}

function drawFx(dt) {
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  ctx.clearRect(0, 0, W, H);
  ctx.lineCap = 'round';
  // 后期一秒能切开十几样：特效只留最新的一批，免得糊成一片
  if (pops.length > 22) pops.splice(0, pops.length - 22);
  if (scars.length > 70) scars.splice(0, scars.length - 70);
  if (rings.length > 26) rings.splice(0, rings.length - 26);
  if (sparks.length > (lowQ ? 120 : 320)) sparks.splice(0, sparks.length - (lowQ ? 120 : 320));

  // 换场景拉远时：一圈往中间收的细线
  if (travel.k > 0.02) {
    const cx = W / 2, cy = H / 2, far = Math.hypot(W, H);
    ctx.fillStyle = `rgba(255,255,255,${0.32 * travel.k})`;
    ctx.beginPath();
    for (let i = 0; i < 56; i++) {
      const a = (i / 56) * 6.283 + rnd(-0.05, 0.05), wd = rnd(0.003, 0.014), r0 = Math.min(W, H) * rnd(0.34, 0.6);
      ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
      ctx.lineTo(cx + Math.cos(a - wd) * far, cy + Math.sin(a - wd) * far);
      ctx.lineTo(cx + Math.cos(a + wd) * far, cy + Math.sin(a + wd) * far);
    }
    ctx.fill();
  }

  // 特写时的集中线：从四周指向被切开的东西，每帧都重画，所以在抖
  if (cine.on) scars.length = rings.length = sparks.length = 0; // 镜头在动，贴在屏幕上的刀痕会对不上，先不画
  if (cine.k > 0.02) {
    tmpV.copy(cine.c).project(camera);
    const cx = (tmpV.x * 0.5 + 0.5) * W, cy = (0.5 - tmpV.y * 0.5) * H;
    const far = Math.hypot(W, H), near = Math.min(W, H) * 0.3;
    ctx.fillStyle = `rgba(255,246,214,${0.5 * cine.k})`;
    ctx.beginPath();
    for (let i = 0; i < 44; i++) {
      const a = (i / 44) * 6.283 + rnd(-0.05, 0.05), wd = rnd(0.006, 0.03), r0 = near * rnd(0.85, 1.5);
      ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
      ctx.lineTo(cx + Math.cos(a - wd) * far, cy + Math.sin(a - wd) * far);
      ctx.lineTo(cx + Math.cos(a + wd) * far, cy + Math.sin(a + wd) * far);
    }
    ctx.fill();
  }

  // 零点那一刀的光（十字斩时还有一道横的）
  for (const sw of run.sweeps) {
    if (sw.delay > 0 || sw.pos === null) continue;
    const q = sw.pos, x = sw.axis === 'x';
    const g = x ? ctx.createLinearGradient(q - 90, 0, q + 90, 0) : ctx.createLinearGradient(0, q - 90, 0, q + 90);
    g.addColorStop(0, 'rgba(158,234,255,0)');
    g.addColorStop(0.5, `rgba(158,234,255,${0.3 + 0.25 * sw.pow})`);
    g.addColorStop(1, 'rgba(158,234,255,0)');
    ctx.fillStyle = g;
    if (x) ctx.fillRect(q - 90, 0, 180, H);
    else ctx.fillRect(0, q - 90, W, 180);
    ctx.fillStyle = '#ffffff';
    if (x) ctx.fillRect(q - 2.5, 0, 5, H);
    else ctx.fillRect(0, q - 2.5, W, 5);
  }

  // 刀光（乱刀时是橙色）
  const tc = run.frenzy > 0 ? '255,170,90' : '158,234,255';
  for (const trail of trails) {
    while (trail.length && envT - trail[0].t > 0.2) trail.shift();
    for (let i = 1; i < trail.length; i++) {
      const a = trail[i - 1], b = trail[i];
      if (b.brk) continue;
      const k = 1 - (envT - b.t) / 0.2;
      ctx.strokeStyle = `rgba(${tc},${0.45 * k})`;
      ctx.lineWidth = 3 + 11 * k;
      line(a.x, a.y, b.x, b.y);
      ctx.strokeStyle = `rgba(255,255,255,${0.95 * k})`;
      ctx.lineWidth = 1 + 3.5 * k;
      ctx.stroke();
    }
  }

  // 切口的亮线
  for (let i = scars.length - 1; i >= 0; i--) {
    const s = scars[i];
    s.t += dt;
    if (s.t >= s.life) {
      scars.splice(i, 1);
      continue;
    }
    if (s.follow) {
      s.x = s.follow.sx;
      s.y = s.follow.sy;
    }
    const k = 1 - s.t / s.life;
    ctx.strokeStyle = `rgba(${s.color},${0.5 * k})`;
    ctx.lineWidth = s.w * 3;
    line(s.x - s.ux * s.len, s.y - s.uy * s.len, s.x + s.ux * s.len, s.y + s.uy * s.len);
    ctx.strokeStyle = `rgba(255,255,255,${k})`;
    ctx.lineWidth = s.w;
    ctx.stroke();
  }

  // 扩散的圈
  for (let i = rings.length - 1; i >= 0; i--) {
    const r = rings[i];
    r.t += dt;
    if (r.t >= r.life) {
      rings.splice(i, 1);
      continue;
    }
    const k = r.t / r.life;
    ctx.strokeStyle = `rgba(${r.color},${1 - k})`;
    ctx.lineWidth = r.w * (1 - k * 0.6);
    ctx.beginPath();
    ctx.arc(r.x, r.y, r.r0 + (r.r1 - r.r0) * easeOut(k), 0, 6.283);
    ctx.stroke();
  }

  // 火花
  for (let i = sparks.length - 1; i >= 0; i--) {
    const p = sparks[i];
    p.t += dt;
    if (p.t >= p.life) {
      sparks.splice(i, 1);
      continue;
    }
    const k = 1 - p.t / p.life;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 1 - 2.5 * dt;
    p.vy = p.vy * (1 - 2.5 * dt) + 500 * dt;
    ctx.strokeStyle = `rgba(${p.color},${k * dimK(0.5)})`;
    ctx.lineWidth = p.w;
    line(p.x, p.y, p.x - p.vx * 0.03, p.y - p.vy * 0.03);
  }

  // 还要切几刀
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (run.phase === 'day' || run.phase === 'end') {
    for (const o of run.objs) {
      if (o.state !== 'alive' || o.age < 0.2) continue;
      if (o.punch > 0.3) {
        // 挨刀的一瞬间闪白
        ctx.globalCompositeOperation = 'lighter';
        const g = ctx.createRadialGradient(o.sx, o.sy, 0, o.sx, o.sy, o.sr * 1.15);
        g.addColorStop(0, `rgba(255,255,255,${Math.min(0.7, 0.45 * o.punch) * dimK(0.35)})`);
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(o.sx, o.sy, o.sr * 1.15, 0, 6.283);
        ctx.fill();
        ctx.globalCompositeOperation = 'source-over';
      }
      if (o.nova) {
        // 超新星：一圈一胀一缩的白橙色光环，提醒“切它”
        ctx.strokeStyle = `rgba(255,236,190,${0.55 + 0.45 * Math.sin(envT * 13)})`;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(o.sx, o.sy, o.sr * (1.2 + 0.08 * Math.sin(envT * 7)), 0, 6.283);
        ctx.stroke();
      }
      if (o.gold) {
        ctx.strokeStyle = `rgba(255,207,90,${0.6 + 0.4 * Math.sin(envT * 10)})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(o.sx, o.sy, o.sr * 1.15, 0, 6.283);
        ctx.stroke();
      }
      if (o.need <= 1 && !o.far) continue;
      const text = o.far ? '够不着' : String(Math.max(0, Math.ceil(o.hp)));
      ctx.font = '800 13px "PingFang SC", sans-serif';
      const w = Math.max(30, ctx.measureText(text).width + 16);
      const x = o.sx, y = o.sy - o.sr - 14;
      ctx.fillStyle = 'rgba(12,14,20,0.68)';
      ctx.beginPath();
      ctx.roundRect(x - w / 2, y - 10, w, 20, 10);
      ctx.fill();
      if (!o.far && o.hp < o.need) {
        ctx.fillStyle = o.gold ? '#ffcf5a' : '#f2853a';
        ctx.beginPath();
        ctx.roundRect(x - w / 2 + 3, y + 6, (w - 6) * (1 - Math.max(0, o.hp) / o.need), 2.5, 1.2);
        ctx.fill();
      }
      ctx.fillStyle = o.far ? '#ffb9a8' : '#ffffff';
      ctx.fillText(text, x, y - 1);
    }
  }

  // 飘字
  for (let i = pops.length - 1; i >= 0; i--) {
    const p = pops[i];
    p.t += dt;
    if (p.t >= p.life) {
      pops.splice(i, 1);
      continue;
    }
    const k = p.t / p.life;
    ctx.globalAlpha = k < 0.75 ? 1 : 1 - (k - 0.75) / 0.25;
    ctx.font = `900 ${p.size * (1 + 0.5 * Math.max(0, 1 - p.t * 7))}px "PingFang SC", sans-serif`;
    if (p.at) {
      tmpV.copy(p.at).project(camera);
      p.x = (tmpV.x * 0.5 + 0.5) * W;
      p.y = (0.5 - tmpV.y * 0.5) * H;
    }
    const y = p.y - 46 * easeOut(k);
    ctx.lineWidth = 5;
    ctx.strokeStyle = 'rgba(10,12,18,0.8)';
    ctx.strokeText(p.text, p.x, y);
    ctx.fillStyle = p.color;
    ctx.fillText(p.text, p.x, y);
    ctx.globalAlpha = 1;
  }

  if (run.tut) drawTut(tc);

  // 刀尖：鼠标位置的一点光
  if (pointer && run.phase === 'day') {
    const g = ctx.createRadialGradient(pointer.x, pointer.y, 0, pointer.x, pointer.y, 24);
    g.addColorStop(0, `rgba(${tc},0.8)`);
    g.addColorStop(1, `rgba(${tc},0)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(pointer.x, pointer.y, 24, 0, 6.283);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(pointer.x, pointer.y, 3.5, 0, 6.283);
    ctx.fill();
  }
}

// ───────── 主循环 ─────────

function update(dt) {
  envT += dt;
  env?.update?.(envT, run.objs);
  camR.setFromMatrixColumn(camera.matrixWorld, 0);

  if (run.phase === 'card') {
    run.cardT -= dt;
    if (run.cardT <= 0) {
      $('#scenecard').classList.remove('show');
      run.phase = 'day';
      announce(D.tryUnlock(st, run.sceneIdx));
    }
  }

  if (run.phase === 'day' && run.tut) updateTut(dt); // 新手引导：表不走，不上货
  else if (run.phase === 'day') {
    const before = run.T - run.t;
    run.t += dt;
    const left = run.T - run.t;
    if (left <= 5 && left > 0 && Math.ceil(left) !== Math.ceil(before)) {
      // 最后五秒，每秒响一下
      sfx.tock(Math.ceil(left));
      const el = $('#clock');
      el.classList.remove('tock');
      void el.offsetWidth;
      el.classList.add('tock');
    }
    run.hot = Math.max(0, run.hot - dt);
    if (run.frenzy > 0 && (run.frenzy -= dt) <= 0) {
      run.frenzy = 0;
      sfx.frenzyEnd();
    }
    run.cdZero = Math.max(0, run.cdZero - dt);
    run.cdFrenzy = Math.max(0, run.cdFrenzy - dt);
    if (run.comboT > 0 && (run.comboT -= dt) <= 0) run.combo = 0;
    updateSweeps(dt);

    // 金色目标
    run.goldT -= dt;
    if (run.goldT <= 0 && run.T - run.t > 4) {
      run.goldT = rnd(9, 14) * D.hotGap(st.up.hot);
      makeObj(pickDef(), { gold: true });
    }
    // 超新星、流星雨：都要在技能树上点了才有；大小跟着这个场景里最大的那样东西走
    if (st.up.nova && (run.novaT -= dt) <= 0 && run.T - run.t > 4) {
      run.novaT = D.novaGap(st.up.nova) * rnd(0.85, 1.15);
      makeObj({ ...D.NOVA, size: topDef().size }, { nova: true });
    }
    if (st.up.meteor && run.meteorLeft <= 0 && (run.meteorT -= dt) <= 0 && run.T - run.t > 5) {
      run.meteorT = D.meteorGap(st.up.meteor) * rnd(0.85, 1.15);
      run.meteorLeft = D.meteorCount(st.up.meteor);
      run.meteorGapT = 0;
      banner('流星雨', '一刀一个', '');
      sfx.meteor();
    }
    if (run.meteorLeft > 0 && (run.meteorGapT -= dt) <= 0) {
      run.meteorGapT = rnd(0.1, 0.22);
      run.meteorLeft--;
      makeObj({ ...D.METEOR, size: topDef().size * 0.5 }, { meteor: true }); // 一颗流星的收益大约是场上最大那样东西的四成
    }
    updateBlasts(dt);
    // 帮手
    if (st.up.helper > 0) {
      for (let i = 0; i <= st.up.helper2; i++) {
        if ((run.helperT[i] -= dt) <= 0) {
          run.helperT[i] = D.helperGap(st.up.helper);
          helperCut(i);
        }
      }
    }
    // 补货
    let alive = 0;
    for (const o of run.objs) if (o.state === 'alive' && !o.special && !o.far) alive++;
    if (alive + run.pending.length < D.stockCount(st.up.stock)) run.pending.push(rnd(0.3, 0.55));
    for (let i = run.pending.length - 1; i >= 0; i--) {
      if ((run.pending[i] -= dt) <= 0) {
        run.pending.splice(i, 1);
        makeObj(pickDef());
      }
    }
    if (run.endingT > 0 && (run.endingT -= dt) <= 0) showEnding();
    else if (run.t >= run.T && run.phase === 'day') endDay();
  } else if (run.phase === 'end') {
    run.endT += dt;
    if (run.endT > 1.15) openShop();
  }

  const frozen = run.phase === 'shop' || run.phase === 'ending';
  for (const o of run.objs) {
    if (o.state === 'dead') continue;
    o.age += dt;
    o.punch = Math.max(0, o.punch - dt * 7);
    if (o.state === 'cut') {
      updateCut(o, o.cut.real ? Math.max(dt, fb.real * 0.85) : dt); // 热搜目标的两半不跟着慢镜头慢下来

      continue;
    }
    if (o.state === 'heal') {
      o.healT += dt;
      if (o.healT > 1.1) {
        o.state = 'alive';
        o.hp = o.need;
      }
    }
    if (!frozen) moveObj(o, dt, envT);
    if (o.state === 'dead') continue;
    if (o.special && o.state === 'alive') vfx.trail(tmpA.set(o.x, o.y + o.cy * o.vis, o.z), o.vis, dt);
    const k = o.vis * easeBack(o.age / 0.3) * (1 + 0.13 * o.punch);
    o.group.scale.set(k * o.sqx, k * o.sqy, k * o.sqx);
    // 新东西从上面掉下来，落地颠两下
    if (!env.space && !o.special && o.age < 0.5) o.group.position.y += (1 - easeBounce(o.age / 0.5)) * 2.6;
    project(o);
  }
  if (!frozen) separate();
  for (let i = run.objs.length - 1; i >= 0; i--) if (run.objs[i].state === 'dead') run.objs.splice(i, 1);
  updateCoins(dt);
  updateBits(dt);
}

/** 推进一帧。real 是真实经过的时间；顿帧时游戏里的时间走得慢。 */
const tmpA = new V3(), tmpB = new V3();
function tick(real, draw = true) {
  let ts = 1; // 特写时的时间流速
  if (cine.on) {
    const t = (cine.t += real);
    ts = t < 0.12 ? 0.03 : t < 0.72 ? 0.22 : 0.22 + 0.78 * easeIO((t - 0.72) / 0.48);
    cine.k = t < 0.2 ? 1 - Math.pow(1 - t / 0.2, 3) : t < 0.75 ? 1 : 1 - easeIO((t - 0.75) / 0.45);
    if (t >= 1.2) {
      cine.on = false;
      cine.k = 0;
      stage.classList.remove('cine');
      camera.quaternion.copy(camQuat);
    }
  }
  fb.real = real;
  if (travel.on) updateTravel(real);
  const dt = (fb.slow > 0 ? real * 0.08 : real) * ts;
  fb.slow = Math.max(0, fb.slow - real);
  // 震动：相机在原位附近抖，越来越小
  fb.shake = Math.max(0, fb.shake - real * 1.6);
  camera.position.set(camBase.x + rnd(-1, 1) * fb.shake, camBase.y + rnd(-1, 1) * fb.shake * 0.6, camBase.z + rnd(-1, 1) * fb.shake);
  // 镜头一顿：视角收窄一点，马上弹回去
  const lk = 1 - 0.8 * cine.k;
  hemi.intensity = rig.hemi * lk;
  sun.intensity = rig.sun * lk;
  key.intensity = rig.key * lk;
  if (cine.k > 0) {
    const k = cine.k;
    tmpA.copy(camBase).sub(cine.c).multiplyScalar(0.66).add(cine.c);
    camera.position.lerp(tmpA, k);
    camera.lookAt(tmpB.set(0, 0, 0.5).lerp(cine.c, k));
    camera.rotateZ(0.06 * k * cine.side);
    pulse.position.set(cine.c.x, cine.c.y + 1.6, cine.c.z + 0.8);
    pulse.color.set(0xffc94a);
    pulse.intensity = Math.max(pulse.intensity, 15 * k * dimK(0.3));
  }
  const zoom = 3 * cine.k - 6 * travel.k; // 特写时收窄；换场景拉远时放宽
  if (fb.kick > 0 || camera.fov !== fb.fov - zoom) {
    if (fb.kick < 0.003) fb.kick = 0;
    camera.fov = fb.fov - fb.kick - zoom;
    camera.updateProjectionMatrix();
    fb.kick *= Math.exp(-real * 13);
  }
  pulse.intensity *= Math.exp(-real * 9);
  camera.updateMatrixWorld();
  update(dt);
  if (music && musicAuto) {
    music.setMuted(muted);
    music.setMode(run.hot > 0 && run.phase === 'day' ? 'live' : 'calm');
    music.setDim(run.phase !== 'day' && run.phase !== 'card' && run.phase !== 'end' && run.phase !== 'travel'); // 标题、商店、结局：隔着一扇门听
  }
  vfx.update(real, real * Math.max(ts, 0.45) * (fb.slow > 0 ? 0.3 : 1));
  if (fb.flashA > 0) {
    fb.flashT += real;
    const a = fb.flashA * (1 - fb.flashT / fb.flashDur);
    $('#flash').style.opacity = Math.max(0, a);
    if (a <= 0) fb.flashA = 0;
  }
  if (!draw) return;
  if (lowQ) renderer.render(scene, camera); // 流畅模式：直接画到屏幕上，不走泛光那一套
  else composer.render();
  drawFx(dt);
  updateHud(real);
}

// 切到别的标签页时把声音停掉，回来再继续
document.addEventListener('visibilitychange', () => {
  if (document.hidden) flushCloud(); // 切到后台、关页面之前，把进度存到云上
  if (!ac) return;
  if (document.hidden) ac.suspend();
  else ac.resume();
});
window.addEventListener('pagehide', flushCloud);

if (TOUCH) $('#hint').textContent = '手指划过一样东西，就是一刀';

// 看卡不卡：切东西的时候每 3 秒算一次平均帧数，连着两次不到 26 帧，就自动开流畅模式。
// 人自己动过开关以后就不再自动管了。
const perf = { t: 0, n: 0, slow: 0, grace: 2000 };
function watchPerf(ms) {
  if (lowQ || lowQChosen || manualClock) return;
  if (ms > 400 || document.hidden || run.phase !== 'day' || cine.on) {
    // 切到别的页面、结算、特写慢镜头：不算数，回来以后先缓一缓
    perf.t = perf.n = 0;
    perf.grace = 1000;
    return;
  }
  if (perf.grace > 0) return void (perf.grace -= ms);
  perf.t += ms;
  perf.n++;
  if (perf.t < 3000) return;
  perf.slow = (perf.n * 1000) / perf.t < 26 ? perf.slow + 1 : 0; // 26 而不是 30：手机省电模式会把画面锁在 30 帧，那不算卡
  perf.t = perf.n = 0;
  if (perf.slow >= 2) {
    setLowQ(true);
    toast('有点卡，已自动开启流畅模式（左下角可关）', 'gold');
  }
}

let prev = performance.now();
let manualClock = false; // 录宣传片时由录制脚本一帧一帧推，游戏自己不走
function frame(now) {
  watchPerf(now - prev);
  const real = Math.min(0.05, (now - prev) / 1000);
  prev = now;
  if (!manualClock) tick(real);
  requestAnimationFrame(frame);
}

// ───────── 输入 ─────────

/** 第 b 道刀光的位置：0 是鼠标本身，1 中心对称，2 左右镜像，3 上下镜像。 */
function bladePos(b, x, y) {
  if (b === 1) return [2 * center.x - x, 2 * center.y - y];
  if (b === 2) return [2 * center.x - x, y];
  if (b === 3) return [x, 2 * center.y - y];
  return [x, y];
}

let pointer = null;
let tapAt = null; // 按下的位置和这一下划出去多远：用来分辨“点”和“划”
function onMove(e) {
  const r = stage.getBoundingClientRect();
  const x = e.clientX - r.left, y = e.clientY - r.top;
  if (tapAt) tapAt.far = Math.max(tapAt.far, Math.hypot(e.clientX - tapAt.x, e.clientY - tapAt.y));
  if (run.phase !== 'day') {
    pointer = null;
    return;
  }
  const blades = 1 + st.up.twin;
  for (let b = 0; b < blades; b++) {
    const [bx, by] = bladePos(b, x, y);
    if (pointer) {
      const [px, py] = bladePos(b, pointer.x, pointer.y);
      sweep(px, py, bx, by, b);
      trails[b].push({ x: bx, y: by, t: envT });
    } else trails[b].push({ x: bx, y: by, t: envT, brk: true });
  }
  pointer = { x, y };
}
stage.addEventListener('pointermove', (e) => {
  const list = e.getCoalescedEvents?.() ?? [];
  if (list.length > 1) list.forEach(onMove);
  else onMove(e);
});
stage.addEventListener('pointerdown', (e) => {
  audioOn();
  if (e.target.closest?.('.skill, .overlay, #mute, #rotate, #lowfx, #lowq')) return;
  pointer = null;
  tapAt = { x: e.clientX, y: e.clientY, far: 0 };
  onMove(e);
});
stage.addEventListener('pointerleave', () => (pointer = null));
stage.addEventListener('pointerup', (e) => {
  if (e.pointerType !== 'mouse') pointer = null;
  if (tapAt && tapAt.far < 14) tutNag(e.pointerType === 'mouse');
  tapAt = null;
});
stage.addEventListener('pointercancel', () => (pointer = tapAt = null));
window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  if (e.code === 'Space') {
    e.preventDefault();
    useZero();
  } else if (e.code === 'KeyE') useFrenzy();
});
$('#skills').addEventListener('click', (e) => {
  const el = e.target.closest('.skill');
  if (el) SKILLS.find((s) => s.id === el.dataset.id)?.use();
});

$('#btn-start').addEventListener('click', () => {
  audioOn();
  startDay();
});
let newArmed = -1e9; // 上一次点“重新开始”是什么时候（一开始是“很久以前”）
$('#btn-new').addEventListener('click', (e) => {
  audioOn();
  // 就在“继续”旁边，容易点错：要连点两次才清空
  if (performance.now() - newArmed < 3000) {
    e.target.textContent = '重新开始';
    resetState();
    startDay();
  } else {
    newArmed = performance.now();
    e.target.textContent = '再点一次：清空存档';
    setTimeout(() => (e.target.textContent = '重新开始'), 3000);
  }
});
$('#btn-next').addEventListener('click', nextDay);
$('#btn-end').addEventListener('click', () => {
  $('#ending').classList.remove('show');
  run.phase = 'day';
});
let tapNode = '';
$('#tree').addEventListener('click', (e) => {
  const b = e.target.closest('.node[data-id]');
  if (!b) return;
  // 手机上没有悬停：第一下先看说明，再点同一个才是买
  if (TOUCH && tapNode !== b.dataset.id) {
    tapNode = b.dataset.id;
    showNode(tapNode);
    $('#nodeinfo').insertAdjacentHTML('beforeend', '<div class="again">再点一下购买</div>');
    return;
  }
  buy(b.dataset.id);
});
$('#tree').addEventListener('pointerover', (e) => {
  const b = e.target.closest('.node[data-id]');
  if (b) showNode(b.dataset.id);
});
let resetArmed = -1e9;
$('#btn-reset').addEventListener('click', (e) => {
  if (performance.now() - resetArmed < 3000) {
    resetState();
    e.target.textContent = '重新开始';
    startDay();
  } else {
    resetArmed = performance.now();
    e.target.textContent = '再点一次：清空存档';
    setTimeout(() => (e.target.textContent = '重新开始'), 3000);
  }
});
$('#mute').addEventListener('click', () => {
  muted = !muted;
  $('#mute').classList.toggle('off', muted);
});

function applyLowFx() {
  bloom.strength = (rig.bloom ?? bloom.strength) * dimK(0.35);
  vfx.setGain(dimK(0.4));
  stage.classList.toggle('lowfx', lowFx);
  const b = $('#lowfx');
  b.classList.toggle('on', lowFx);
  b.setAttribute('aria-pressed', lowFx);
}
$('#lowfx').addEventListener('click', () => {
  lowFx = !lowFx;
  try {
    localStorage.setItem(LOWFX_KEY, lowFx ? '1' : '0');
  } catch {}
  applyLowFx();
});
applyLowFx();

function syncLowQ() {
  stage.classList.toggle('lowq', lowQ);
  const b = $('#lowq');
  b.classList.toggle('on', lowQ);
  b.setAttribute('aria-pressed', lowQ);
}
function applyLowQ() {
  syncLowQ();
  sun.castShadow = rig.shadow === 'sun' && !lowQ;
  key.castShadow = rig.shadow === 'key' && !lowQ;
  layout(); // 分辨率变了
}
function setLowQ(on) {
  lowQ = on;
  lowQChosen = true;
  try {
    localStorage.setItem(LOWQ_KEY, on ? '1' : '0');
  } catch {}
  applyLowQ();
}
$('#lowq').addEventListener('click', () => setLowQ(!lowQ));
syncLowQ(); // 开局时只对一下按钮：分辨率和阴影在后面的 layout()、setScene() 里已经按流畅模式来了

// 横屏 / 竖屏：只有 B 站 App 里能切（platform.js），能切时左下角多一个按钮，选过的记住
const ROT_KEY = 'cut-game-landscape';
let platform = null;
function syncRotate() {
  if (!platform) return;
  $('#rotate').textContent = platform.state.orientation === 'landscape' ? '竖屏' : '横屏';
}
initPlatform(() => {
  syncRotate();
  delete $('#treebox').dataset.centered; // 方向变了，技能树重新对一次中
  layout();
  fitTree();
}).then((p) => {
  if (!p) return;
  platform = p;
  $('#rotate').hidden = false;
  syncRotate();
  let want = false;
  try {
    want = localStorage.getItem(ROT_KEY) === '1';
  } catch {}
  if (want) p.setLandscape(true);
});
$('#rotate').addEventListener('click', () => {
  if (!platform) return;
  const on = platform.state.orientation !== 'landscape';
  try {
    localStorage.setItem(ROT_KEY, on ? '1' : '0');
  } catch {}
  platform.setLandscape(on);
});

let resizeTimer = 0;
window.addEventListener('resize', () => {
  refreshSafeArea(); // 安全区按新的宽高重算，排版要用到
  layout();
  fitTree();
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    if (run.sceneIdx >= 0) setScene(run.sceneIdx);
  }, 200);
});

// ───────── 启动 ─────────

layout();
setScene(D.sceneForLevel(D.levelOf(st)));
renderScenes();
renderGoal();
/** 标题页的按钮：有进度就是“继续（第几天）”加“重新开始”，没有就是“开始”。 */
function startLabel() {
  const has = st.day > 1 || st.total > 0;
  $('#btn-new').style.display = has ? '' : 'none';
  return has ? `继续（第 ${st.day} 天）` : '开始';
}
/** 读云存档。云端的比手上的新：还在标题页就直接换上，已经开玩了就记着、下一天开始时换。 */
async function pullCloud() {
  try {
    const c = await initCloud();
    if (!c) return;
    const text = await c.load();
    const cs = text ? parseSave(text) : null;
    if (cs && newerSave(cs, st)) {
      if (run.phase === 'title') {
        st = cs;
        save();
        clearObjs(); // 标题页后面摆着的东西是旧场景的
        setScene(D.sceneForLevel(D.levelOf(st)));
        renderScenes();
        renderGoal();
        const btn = $('#btn-start'), label = startLabel();
        if (!btn.disabled) btn.textContent = label; // 等不及先放行了，这会儿才读回来：按钮上的字跟着改
        toast('已读取云端存档', 'gold');
      } else cloudNewer = cs;
      cloudLast = JSON.stringify(cs);
    }
    cloud = c; // 读成功了，从现在起可以往云上写
  } catch {} // 没登录、断网：这一局只用本地存档
}
requestAnimationFrame(frame);
// 先把模型和技能图标读进来，再让人开始
(async () => {
  const btn = $('#btn-start');
  btn.disabled = $('#btn-new').disabled = true;
  btn.textContent = '加载中…';
  startLabel();
  const cloudP = pullCloud(); // 和读模型同时进行
  window.__load?.('正在加载模型', 0.52); // 走到这里说明游戏脚本都下完了（加载画面见 index.html 底部）
  try {
    const r = await fetch('./assets/icons/icons.json', { cache: 'no-cache' });
    if (r.ok) for (const id of await r.json()) icons.add(id);
  } catch {}
  // 网不好时有的模型会一直读不完：最多等 12 秒，没读到的先用现拼的简版顶着
  let waiting = true;
  await Promise.race([
    preloadModels((done, total) => {
      if (!waiting) return;
      btn.textContent = `加载中 ${Math.floor(done)}/${total}`;
      window.__load?.('正在加载模型', 0.52 + 0.4 * (done / total));
    }),
    new Promise((r) => setTimeout(r, 12000)),
  ]);
  waiting = false;
  // 云存档最多再等 5 秒：等不到就先用本地的开始，读回来以后再说（见 pullCloud）
  btn.textContent = '读取存档…';
  window.__load?.('正在读取存档', 0.93);
  await Promise.race([cloudP, new Promise((r) => setTimeout(r, 5000))]);
  window.__booted?.();
  btn.textContent = startLabel();
  btn.disabled = $('#btn-new').disabled = false;
  // 标题画面后面先摆几样东西，会动
  if (run.phase === 'title') for (let i = 0; i < 4; i++) makeObj(pickDef()).age = 1;
})();

// 调试用：在控制台里看状态、加钱、手动推进
// 只在本机开发时挂出来；发布出去的版本没有
const LOCAL = ['localhost', '127.0.0.1', ''].includes(location.hostname);
if (LOCAL) window.__cut = {
  get st() {
    return st;
  },
  run, field, scene, camera, coins, bits, sweep, cine, travelState: travel, fb, sfx, setScene, clearObjs, closeUp, dropCoins, layout,
  get music() {
    return music;
  },
  /** 录宣传片用：把声音接到指定的 AudioContext 上（可以是离线渲染的），音乐改由外面手动切。 */
  audio(ctx) {
    ac = ctx;
    master = ctx.createGain();
    master.gain.value = 0.55;
    master.connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    music = makeMusic(ctx, master);
    musicAuto = false;
    manualClock = true;
    return music;
  }, endDay, openShop, startDay, buy, useZero, useFrenzy, makeObj, openObj, hit,
  give(n) {
    st.money += n;
  },
  /** 预览解锁山河那张卡：把长度设到刚好能去山河，清掉解锁记录，再点「下一天」就会弹出来。 */
  gatePreview() {
    st.up.len = D.SCENES[GATE_SCENE].unlock - 1;
    st.scene = GATE_SCENE - 1;
    st.social = 0;
    Object.keys(gateDone).forEach((k) => (gateDone[k] = false));
    gateWent = {};
    return D.levelOf(st);
  },
  /** 看从 from 到 to 的过场。 */
  travel(from, to) {
    clearObjs();
    if (run.sceneIdx !== from) setScene(from); // 已经在这个场景就别重建，不然布景会跳一下
    startTravel(from, to);
  },
  /** 看某个场景：清场，摆上指定的几样东西（不管现在够不够长）。 */
  show(idx, ids = []) {
    for (const o of run.objs) {
      if (o.cut) scene.remove(o.cut.pivot);
      removeObj(o);
    }
    run.objs.length = 0;
    setScene(idx);
    return ids.map((id) => makeObj(D.OBJECTS.find((d) => d.id === id), { need: 4 }));
  },
  /** 手动推进 n 帧（页面在后台时浏览器不跑动画帧，测试用）。 */
  step(n = 1, dt = 1 / 60, draw = true) {
    for (let i = 0; i < n; i++) tick(dt, draw && i === n - 1);
  },
};
