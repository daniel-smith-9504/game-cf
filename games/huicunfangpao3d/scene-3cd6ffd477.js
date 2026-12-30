"use strict";
var __defProp = Object.defineProperty;
var __defProps = Object.defineProperties;
var __getOwnPropDescs = Object.getOwnPropertyDescriptors;
var __getOwnPropSymbols = Object.getOwnPropertySymbols;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __propIsEnum = Object.prototype.propertyIsEnumerable;
var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
var __spreadValues = (a, b) => {
  for (var prop in b || (b = {}))
    if (__hasOwnProp.call(b, prop))
      __defNormalProp(a, prop, b[prop]);
  if (__getOwnPropSymbols)
    for (var prop of __getOwnPropSymbols(b)) {
      if (__propIsEnum.call(b, prop))
        __defNormalProp(a, prop, b[prop]);
    }
  return a;
};
var __spreadProps = (a, b) => __defProps(a, __getOwnPropDescs(b));
var _a;
const T = THREE, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), col = (c) => new T.Color(c);
const welcome = $("arrival"), bootLabel = $("bootText"), reloadView = $("reloadView");
reloadView.onclick = () => location.reload();
function bootProblem(text) {
  if (!welcome.isConnected) document.body.append(welcome);
  welcome.classList.add("problem");
  window.valleyFail(text);
  reloadView.hidden = false;
  bootLabel.textContent = text;
}
function createRenderer() {
  try {
    return new T.WebGLRenderer({ canvas: cv, antialias: false, preserveDrawingBuffer: true, powerPreference: "high-performance" });
  } catch (error) {
    bootProblem("3D 画面无法启动，请检查浏览器是否支持 WebGL 和硬件加速。");
    throw error;
  }
}
const fixedLampShadows = [];
function refreshShadows() {
  for (const shadow of fixedLampShadows) shadow.needsUpdate = true;
  renderer.shadowMap.needsUpdate = true;
}
const renderer = createRenderer();
let lostView = false;
cv.addEventListener("webglcontextlost", (event) => {
  event.preventDefault();
  lostView = true;
  if (ready && !paused) pause(true);
  bootProblem("正在恢复 3D 画面，游戏已暂停。");
});
cv.addEventListener("webglcontextrestored", () => {
  lostView = false;
  if (!ready) {
    bootProblem("画面已恢复，请重新加载村庄。");
    return;
  }
  villageView.restore();
  refreshShadows();
  lastMirror = -10;
  reflectionDirty = true;
  try {
    render(0);
    welcome.remove();
  } catch (error) {
    console.error(error);
    bootProblem("画面恢复失败，请重新加载。");
  }
});
function localShadows() {
  const key = "shadowmap_pars_fragment", source = T.ShaderChunk[key];
  const first = source.indexOf("float getPointShadow(");
  if (first < 0) return;
  const begin = source.indexOf("vec2 offset =", first), end = source.indexOf("#else", begin);
  if (begin < 0 || end < begin) return;
  T.ShaderChunk[key] = source.slice(0, begin) + "\n   if(dp>1.)return 1.;\n   vec2 uv=cubeToUV(bd3D,texelSize.y);\n   vec2 d=texelSize*min(.85,shadowRadius*.397);\n   return texture2DCompare(shadowMap,uv,dp)*.36+.16*(\n     texture2DCompare(shadowMap,uv+vec2(d.x,d.y),dp)+\n     texture2DCompare(shadowMap,uv+vec2(d.x,-d.y),dp)+\n     texture2DCompare(shadowMap,uv-vec2(d.x,-d.y),dp)+\n     texture2DCompare(shadowMap,uv-vec2(d.x,d.y),dp));\n   " + source.slice(end);
}
localShadows();
const lens = createLens(renderer);
const scene = new T.Scene(), cam = new T.PerspectiveCamera(75, 1, 0.035, 205), mirror = cam.clone(), rt = new T.WebGLRenderTarget(512, 512, { type: lens.type });
const hud = $("hud"), g = hud.getContext("2d");
scene.background = col(464692);
const textures = art.slice(0, 3).map((url) => {
  let im = new Image();
  im.src = url;
  let tex = new T.Texture(im);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
});
const [wall, view, wet] = textures;
const near = closeArt.map((url) => {
  let im = new Image();
  im.src = url;
  let tex = new T.Texture(im);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  textures.push(tex);
  return tex;
});
const maps = detail.map((url, i) => {
  if (!url) return null;
  let im = new Image();
  im.src = url;
  let tex = new T.Texture(im);
  tex.colorSpace = i < 4 ? T.NoColorSpace : T.SRGBColorSpace;
  tex.anisotropy = i >= 8 ? 6 : 2;
  textures.push(tex);
  return tex;
});
for (const tx of [wet, near[2], near[3], maps[10]]) tx.wrapS = tx.wrapT = T.RepeatWrapping;
view.wrapS = T.RepeatWrapping;
const rural = country.map((url) => {
  let im = new Image();
  im.src = url;
  let tex = new T.Texture(im);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  textures.push(tex);
  return tex;
});
rural[6].anisotropy = 6;
rural[7].anisotropy = 8;
rural[7].wrapS = rural[7].wrapT = rural[6].wrapS = rural[6].wrapT = T.RepeatWrapping;
const season = seasonArt.map((url) => {
  const im = new Image();
  im.src = url;
  const tex = new T.Texture(im);
  tex.anisotropy = 2;
  tex.colorSpace = T.SRGBColorSpace;
  textures.push(tex);
  return tex;
});
const valley = valleyArt.map((url, i) => {
  const im = new Image();
  im.src = url;
  const tex = new T.Texture(im);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = i === 4 ? 6 : 2;
  if (i === 4) tex.wrapS = tex.wrapT = T.RepeatWrapping;
  textures.push(tex);
  return tex;
});
scene.fog = new T.FogExp2(3887982, 0.0125);
let resolutionFactor = 1, lastBuffer = "", resizeTimer;
const modest = mobileView && ((navigator.deviceMemory || 8) <= 4 || (navigator.hardwareConcurrency || 8) <= 4);
function resize() {
  clearTimeout(resizeTimer);
  layoutView();
  if (!W || !H) return;
  const d = Math.min(devicePixelRatio, 2, 1990 / Math.max(W, H));
  const density = mobileView ? Math.min(devicePixelRatio, [1.1, modest ? 1.35 : 1.7, modest ? 1.8 : 2.2][pictureLevel]) : Math.max(devicePixelRatio, [1, 1.17, 1.55][pictureLevel]);
  const budget = mobileView ? (modest ? [265e3, 48e4, 82e4] : [35e4, 85e4, 137e4])[pictureLevel] : [81e4, 169e4, 292e4][pictureLevel];
  const base = Math.min(density, Math.sqrt(budget / (W * H)), (mobileView ? 2112 : 2784) / Math.max(W, H));
  const scale = Math.min(base, Math.max(0.68, base * resolutionFactor));
  const key = [W, H, d, scale].join("/");
  if (lastBuffer === key) return;
  lastBuffer = key;
  renderer.setDrawingBufferSize(W, H, scale);
  if (hud.width !== Math.floor(W * d) || hud.height !== Math.floor(H * d)) {
    hud.width = W * d;
    hud.height = H * d;
    g.setTransform(d, 0, 0, d, 0, 0);
  }
  cam.aspect = W / H;
  cam.fov = W > H ? 69 : 80;
  cam.updateProjectionMatrix();
  const f = (mobileView ? [0.19, 0.28, 0.43] : [0.29, 0.39, 0.53])[pictureLevel];
  rt.setSize(Math.floor(cv.width * f), Math.floor(cv.height * f));
  lens.resize(cv.width, cv.height);
  if (ready) {
    lastMirror = -10;
    reflectionDirty = true;
    if (paused) render(0);
  }
}
function queueResize() {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(resize, 85);
}
window.addEventListener("resize", queueResize);
(_a = window.visualViewport) == null ? void 0 : _a.addEventListener("resize", queueResize);
window.addEventListener("pageshow", queueResize);
resize();
function mesh(parent, geo, mat2, x, y, z) {
  let o = new T.Mesh(geo, mat2);
  o.position.set(x, y, z);
  parent.add(o);
  return o;
}
function group(parent, x, y, z, rot = 0) {
  let o = new T.Group();
  o.position.set(x, y, z);
  o.rotation.y = rot;
  parent.add(o);
  return o;
}
const cube = new T.BoxGeometry(), ball = new T.SphereGeometry(1, 13, 8), pole = new T.CylinderGeometry(1, 1, 1, 12), plane = new T.PlaneGeometry();
let mats = /* @__PURE__ */ new Map();
function mat(c) {
  if (typeof c === "object") return c;
  if (!mats.has(c)) mats.set(c, new T.MeshStandardMaterial({ color: c, roughness: 0.64 }));
  return mats.get(c);
}
function shape(p, geo, x, y, z, w, h, d, c) {
  let o = mesh(p, geo, mat(c), x, y, z);
  o.scale.set(w, h, d);
  return o;
}
const box = (p, ...args) => shape(p, cube, ...args), oval = (p, ...args) => shape(p, ball, ...args);
function rod(p, x, y, z, r, h, c) {
  return shape(p, pole, x, y, z, r, h, r, c);
}
function basic(c) {
  return new T.MeshBasicMaterial({ color: c });
}
function bulb(p, x, y, z, c, power2, r) {
  let l = new T.PointLight(c, power2, r, 1.65);
  l.position.set(x, y, z);
  p.add(l);
  return l;
}
function shadeLamp(l, size) {
  l.castShadow = !mobileView || !modest && pictureLevel === 2;
  if (mobileView) size = Math.min(size, 256);
  l.shadow.mapSize.set(size, size);
  l.shadow.autoUpdate = false;
  l.shadow.needsUpdate = true;
  fixedLampShadows.push(l.shadow);
  l.shadow.camera.near = 0.13;
  l.shadow.camera.far = l.distance;
  l.shadow.bias = -13e-4;
  l.shadow.normalBias = 0.026;
  l.shadow.radius = 2.16;
  return l;
}
function softTexture(smoky = false) {
  let c = document.createElement("canvas");
  c.width = c.height = 128;
  let ctx = c.getContext("2d"), f = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  f.addColorStop(0, "white");
  f.addColorStop(0.23, smoky ? "#ffffffca" : "#ffffff54");
  f.addColorStop(0.55, smoky ? "#ffffff64" : "#ffffff12");
  f.addColorStop(1, "#ffffff00");
  ctx.fillStyle = f;
  ctx.fillRect(0, 0, 128, 128);
  return new T.CanvasTexture(c);
}
const shine = softTexture(), mist = softTexture(true);
function halo(p, x, y, z, s, c, a) {
  let o = new T.Sprite(new T.SpriteMaterial({ map: shine, color: c, opacity: a, blending: T.AdditiveBlending, depthWrite: false }));
  o.position.set(x, y, z);
  o.scale.set(s, s, 1);
  p.add(o);
  return o;
}
const moon = new T.HemisphereLight(14935295, 12093800, 1.09);
scene.add(moon);
const sun = new T.DirectionalLight(10536191, 0.69);
sun.position.set(4, 8, -7);
scene.add(sun);
const pulse = bulb(scene, 0, 0, 0, 16738082, 0, 10), skyLight = bulb(scene, 0, 9, 0, 16750933, 0, 48);
const flare = distantView();
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate = false;
renderer.shadowMap.needsUpdate = true;
sun.castShadow = true;
const sunPixels = mobileView ? modest ? 768 : 1024 : 2048;
sun.shadow.mapSize.set(sunPixels, sunPixels);
Object.assign(sun.shadow.camera, { left: -27, right: 27, top: 27, bottom: -27, near: 0.1, far: 68 });
sun.position.multiplyScalar(3.83);
sun.target.position.set(0, 0, -6);
scene.add(sun.target);
sun.shadow.bias = -34e-5;
sun.shadow.normalBias = 0.027;
scene.matrixAutoUpdate = false;
const breakyard = makeBreakyard();
const world = group(scene, 0, 0, 0), porch = group(world, -5.25, 0, -3.8, 1.01);
scene.matrixAutoUpdate = world.matrixAutoUpdate = false;
const navy = 2306633, cream = 12891814, brass = 16232518, brick = 7431772;
function repeatMat(texture, u, v, color, rough = 0.63, bump = 4e-3) {
  const tex = texture.clone();
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.repeat.set(u, v);
  tex.needsUpdate = true;
  return new T.MeshStandardMaterial({ map: tex, bumpMap: tex, bumpScale: bump, roughness: rough, color });
}
const sideTile = repeatMat(maps[10], 7, 5, 13816276);
sideTile.onBeforeCompile = (sh) => {
  sh.uniforms.wash = { value: rural[5] };
  sh.fragmentShader = "uniform sampler2D wash;\n" + sh.fragmentShader.replace("#include <color_fragment>", "\n  #include <color_fragment>\n  vec2 p=vMapUv/vec2(7.,5.);\n  vec3 plaster=texture2D(wash,p).rgb;\n  float age=1.-smoothstep(.04,.46,min(p.y,1.-p.y));\n  diffuseColor.rgb*=mix(vec3(1.),.37+1.43*plaster,age*.22+.07);\n ");
};
const column = repeatMat(maps[10], 0.48, 4, 15724013, 0.33);
const stair = repeatMat(maps[11], 6, 0.89, 15787742, 0.36, 3e-3);
const underRoof = repeatMat(maps[11], 5, 2, 9668485);
const bannister = new T.LatheGeometry([[0.076, 0], [0.076, 0.075], [0.052, 0.09], [0.045, 0.18], [0.068, 0.245], [0.075, 0.305], [0.062, 0.37], [0.036, 0.44], [0.027, 0.57], [0.04, 0.68], [0.066, 0.715], [0.066, 0.766], [0.081, 0.79], [0.081, 0.88]].map(([x, y]) => new T.Vector2(x, y)), 12);
const enamel = repeatMat(rural[5], 0.19, 0.447, 15919583, 0.47, 4e-3);
enamel.emissiveMap = enamel.map;
enamel.emissive.setHex(7234657);
const darkWood = repeatMat(maps[11], 1, 2, 4928037);
const lantern = new T.ShaderMaterial({ uniforms: { lanternPaper: { value: wet } }, vertexShader: "\n varying vec2 v;varying float rim;\n void main(){\n  v=uv;\n  vec4 pos=vec4(position,1.);\n  vec3 n=normal;\n  #ifdef USE_INSTANCING\n   pos=instanceMatrix*pos;\n   mat3 axes=mat3(instanceMatrix);\n   n=axes*(n/vec3(dot(axes[0],axes[0]),dot(axes[1],axes[1]),dot(axes[2],axes[2])));\n  #endif\n  vec4 p=modelViewMatrix*pos;\n  rim=dot(normalize(normalMatrix*n),normalize(-p.xyz));\n  gl_Position=projectionMatrix*p;\n }\n", fragmentShader: "\n uniform sampler2D lanternPaper;varying float rim;varying vec2 v;\n void main(){\n  float rib=abs(fract(v.x*20.+.046*sin(v.y*5.55))-.5);\n  float support=smoothstep(.012,.077,rib);\n  float paper=texture2D(lanternPaper,v*vec2(1.8,.76)).r;\n  float horizontal=abs(fract(32.*v.y)-.5);\n  float silk=(.78+.22*smoothstep(.025,.145,horizontal))*(.86+.14*sin(v.y*201.06))*(.83+.21*paper);\n  float beam=.12+.88*max(0.,rim);\n  float heat=exp(-14.*(v.y-.46)*(v.y-.46));\n  float flare=exp(-17.*(v.y-.47)*(v.y-.47))*pow(beam,3.);\n  float ends=smoothstep(.06,.32,min(v.y,1.-v.y));\n  vec3 light=vec3(.248,.0026,.00055)+beam*vec3(.91,.015,.0003)+heat*vec3(.63,.022,.0006);\n  light+=vec3(2.55,.264,.014)*flare;\n  float edgeBand=abs(abs(v.y-.5)-.313);\n  float stripe=1.-smoothstep(.005,.012,edgeBand);\n  stripe+=.8*(1.-smoothstep(.001,.006,abs(edgeBand-.018)));\n  light=mix(light,vec3(.78,.246,.043)*(.7+rim),stripe);\n  gl_FragColor=vec4(light*silk*(.28+.72*support)*(.45+.55*ends),1.);\n }\n" });
const lanternBall = new T.SphereGeometry(1, 40, 22);
const cap = mat(12024113), tassel = mat(13926936);
const windowTrim = mat(5322789);
const blueGlaze = repeatMat(maps[11], 1.1, 1.2, 3823219, 0.31);
const tileEdge = mat(2238776), rollTile = new T.CylinderGeometry(0.079, 0.068, 1.55, 16, 1, false);
const slab = repeatMat(maps[10], 8, 0.19, 11971491, 0.52);
const wood = repeatMat(near[3], 1, 1, 9269604, 0.45);
const bronze = new T.MeshStandardMaterial({ color: 10715210, roughness: 0.34, metalness: 0.32 });
const interior = new T.MeshStandardMaterial({ map: maps[10], emissiveMap: maps[10], emissive: 11558185, emissiveIntensity: 0.36 });
const curtain = repeatMat(near[2], 1.21, 1.8, 13809037, 0.87, 2e-3);
curtain.emissive.setHex(6434329);
curtain.side = T.DoubleSide;
const litRoom = new T.MeshBasicMaterial({ map: near[4], color: new T.Color().setRGB(0.99, 0.76, 0.75) });
const sideRoom = new T.MeshBasicMaterial({ map: near[4], color: 11895909 });
const frosted = new T.MeshStandardMaterial({ map: near[2], color: 5720121, emissive: 2431764, roughness: 0.89 });
const glass = new T.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  uniforms: { pondTex: { value: view } },
  vertexShader: "\n varying vec3 r;varying float grazing;\n void main(){\n  vec4 p=modelViewMatrix*vec4(position,1.);\n  vec3 n=normalize(normalMatrix*normal);\n  vec3 e=normalize(p.xyz);\n  r=(vec4(reflect(e,n),0.)*viewMatrix).xyz;\n  grazing=pow(1.-max(0.,dot(-e,n)),3.);\n  gl_Position=projectionMatrix*p;\n }",
  fragmentShader: "uniform sampler2D pondTex;varying vec3 r;varying float grazing;\n void main(){\n  vec3 c=texture2D(pondTex,vec2(.5+atan(r.z,r.x)/6.283,.31+r.y*.7)).rgb;\n  gl_FragColor=vec4(c*vec3(.56,.65,.85)+vec3(.02,.033,.066),.21+.55*grazing);\n }"
});
const facade = new T.MeshStandardMaterial({ map: wall, emissiveMap: wall, emissive: 16772065, emissiveIntensity: 0.133, bumpMap: wall, bumpScale: 4e-3, roughness: 0.48 });
facade.onBeforeCompile = (sh) => {
  sh.uniforms.stains = { value: rural[5] };
  sh.fragmentShader = "uniform sampler2D stains;\n" + sh.fragmentShader.replace("#include <opaque_fragment>", "\n  vec2 p=vMapUv;\n  float underEaves=1.-.53*exp(-abs(p.y-.552)*17.)-.52*exp(-abs(p.y-.995)*14.);\n  float falloff=.81+.19*smoothstep(.01,.18,p.y);\n  vec3 age=texture2D(stains,p).rgb;\n  float dampWall=smoothstep(.0,.32,min(p.y,abs(p.y-.594)));\n  float grime=.57+.43*dampWall;\n  float wash=.65+.53*age.b;\n  float rainMark=1.-smoothstep(.004,.115,min(min(p.x,1.-p.x),abs(p.x-.285)));\n  float damage=(1.-dampWall)*.15+.12*rainMark+.08*smoothstep(.68,.98,p.y);\n  vec3 freckle=texture2D(stains,vec2(p.x,1.-p.y)).rgb;\n  outgoingLight*=mix(vec3(1.),vec3(.64,.69,.62)+age*.85,damage);\n  outgoingLight*=1.-.18*smoothstep(.24,.62,abs(freckle.g-age.g))*damage;\n  vec3 lime=texture2D(stains,fract(vec2(p.x*2.6,p.y*1.21))).rgb;\n  float drops=texture2D(stains,fract(p*vec2(11.5,.57))).g;\n  float weep=(1.-smoothstep(.045,.35,abs(p.y-.55)+.24*drops))*smoothstep(.01,.17,drops)*.51;\n  float scum=(1.-smoothstep(.009,.121,p.y-.131*lime.r))*smoothstep(.028,.31,age.r);\n  float chipped=smoothstep(.29,.52,abs(lime.r-age.r))*smoothstep(.34,.96,damage+scum);\n  outgoingLight*=1.-vec3(.15,.11,.16)*scum-.094*weep;\n  outgoingLight=mix(outgoingLight,outgoingLight*vec3(.83,.81,.79),chipped*.23);\n  outgoingLight*=mix(grime*wash,1.,.79)*underEaves*falloff*(.72+.28*smoothstep(.0,.069,min(p.x,1.-p.x)));\n  #include <opaque_fragment>\n ");
};
const openings = [
  [-3.01, 2.56, 1.88, 1.77],
  [3.01, 2.56, 1.88, 1.77],
  [0, 1.727, 1.114, 2.178],
  [-2.92, 5.59, 1.5, 1.49],
  [2.92, 5.59, 1.5, 1.49],
  [0, 5.59, 1.51, 1.49]
];
const frontGeo = (() => {
  const pos = [], uv = [], idx = [];
  const cuts = openings.map(([x, y, w, h]) => [x, y, y < 2 ? 2.43 : w, h]);
  const xs = Array.from(/* @__PURE__ */ new Set([-4.5, 4.5, ...cuts.flatMap(([x, y, w]) => [x - w / 2, x + w / 2])])).sort((a, b) => a - b);
  const ys = Array.from(/* @__PURE__ */ new Set([0.365, 6.815, ...openings.flatMap(([x, y, w, h]) => [y - h / 2, y + h / 2])])).sort((a, b) => a - b);
  for (let i = 1; i < xs.length; i++) for (let k = 1; k < ys.length; k++) {
    let l = xs[i - 1], r = xs[i], a = ys[k - 1], b = ys[k];
    if (cuts.some(([x, y, w, h]) => Math.abs(x - (l + r) * 0.5) < w / 2 && Math.abs(y - (a + b) * 0.5) < h / 2)) continue;
    const n = pos.length / 3;
    for (let [x, y] of [[l, a], [r, a], [r, b], [l, b]]) {
      pos.push(x, y, 0);
      uv.push(0.5 + x / 9, (y - 0.365) / 6.45);
    }
    idx.push(n, n + 1, n + 2, n, n + 2, n + 3);
  }
  let geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
})();
function house(p, main) {
  hallShell(p);
  box(p, 0, 0.115, -3.51, 9.05, 0.543, 7.078, stair);
  for (let i of [-1, 1]) box(p, i * 4.456, 3.59, -0.985, 0.087, 6.45, 1.96, sideTile);
  mesh(p, frontGeo, facade, 0, 0, 0);
  box(p, 0, 0.372, -0.89, 9, 0.115, 2.2, stair);
  for (let [x, y, w, h] of openings) {
    const door = y < 2, depth = door ? 0.31 : 0.93;
    const niche = group(p, x, y, 0);
    const lit2 = door || y < 3 || x < 0;
    for (let dir of [-1, 1]) {
      box(niche, dir * (w / 2 + 0.052), 0, -0.138, 0.104, h + 0.083, 0.28, wood);
      box(niche, dir * (w / 2 + 0.01), 0, 0.021, 0.036, h + 0.062, 0.057, bronze);
      box(niche, 0, dir * (h / 2 + 0.034), -0.125, w + 0.11, 0.079, 0.28, wood);
      box(niche, 0, dir * (h / 2 + 0.012), 0.026, w + 0.09, 0.025, 0.063, bronze);
      if (!door) {
        const inside = box(niche, dir * (w * 0.5 + depth * 0.248), 0, -depth * 0.56, 0.045, h + 0.68, depth * 1.44, interior);
        inside.rotation.y = -dir * 0.419;
      }
    }
    box(niche, 0, -h * 0.5 - 0.044, -depth * 0.57, door ? 3.19 : 2.8, 0.085, depth * 1.1, stair);
    box(niche, 0, h * 0.5 + 0.067, -depth * 0.58, door ? 3.26 : 2.8, 0.12, depth * 1.1, wood);
    if (door) {
      walkTop(box(niche, 0, -h * 0.5 - 0.082, 0.065, w + 0.1, 0.165, 0.294, stair), "门槛");
      for (let s of [-1, 1]) {
        const from = niche.children.length, w2 = (2.43 - w) * 0.5, cx = s * (w + w2) * 0.5;
        box(niche, cx, 0, -0.044, w2, h, 0.079, 7358769);
        damage.skin(niche, facade, cx, 0, 2e-3, w2, h, 0.5 + (cx - w2 * 0.5) / 9, (y - h * 0.5 - 0.365) / 6.45, w2 / 9, h / 6.45);
        box(niche, s * 0.626, 0, 0.064, 0.037, h, 0.061, bronze);
        for (let yy of [-0.89, -0.08, 0.88]) rod(niche, s * 0.574, yy, 0.093, 0.016, 0.125, bronze);
        rod(niche, s * 0.694, -0.023, 0.127, 0.017, 0.41, bronze);
        for (let yy of [-0.21, 0.17]) rod(niche, s * 0.694, yy, 0.081, 0.015, 0.092, bronze).rotation.x = Math.PI / 2;
        for (let yy of [-0.915, -0.204, 0.908]) box(niche, s * 0.924, yy, 0.081, 0.548, 0.019, 0.019, bronze);
        damage.tag(niche, "steelDoor", { name: "堂屋福字门", x: cx, y: 0, z: 0.013, w: w2, h, d: 0.166, from });
      }
    } else {
      box(niche, 0, -h * 0.5 - 0.072, 0.067, w + 0.21, 0.072, 0.285, stair);
      shape(niche, plane, 0, x < 0 ? -0.14 : 0, -depth, 2.91, x < 0 ? 2.62 : 2.49, 1, x < 0 ? sideRoom : lit2 ? litRoom : frosted);
      if (y < 3) {
        box(niche, 0, -0.74, -0.43, 1.59, 0.063, 0.56, darkWood);
        for (let j = 0; j < 4; j++) {
          let pos = 0.29 * j - 0.41, dy = 0.13 + 0.039 * Math.sin(2 * j + x);
          rod(niche, pos, -0.711 + dy * 0.5, -0.417, 0.071, dy, j % 2 ? blueGlaze : enamel);
          rod(niche, pos, -0.699 + dy, -0.417, 0.074, 0.022, bronze);
        }
      }
      windowDrapes(niche, x, y, w, h, lit2);
      const from = niche.children.length;
      shape(niche, plane, 0, 0, -0.16, w, h, 1, glass);
      box(niche, 0, 0.025, -0.122, 0.042, h, 0.057, windowTrim);
      box(niche, 0, h * 0.26, -0.125, w, 0.047, 0.066, windowTrim);
      for (let i = -4; i <= 4; i++) rod(niche, i * w * 0.103, 0, 0.078, 9e-3, h, windowTrim);
      for (let y2 of [-0.26, 0.19]) box(niche, 0, h * y2, 0.079, w, 0.019, 0.026, windowTrim);
      damage.tag(niche, "glass", { name: "堂屋窗扇", y: 0, w, h, d: 0.28, from });
    }
  }
  for (let side of [-1, 1]) {
    rod(p, side * 4.47, 3.61, 0.26, 0.041, 6.49, 5918538);
    for (let j = 0; j < 6; j++) rod(p, side * 4.47, 0.78 + j * 1.08, 0.26, 0.053, 0.09, 2695199);
  }
  for (let y of [3.77, 6.54]) {
    rod(p, 0, y, 0.93, 0.015, 0.31, 1511948);
    rod(p, 0, y - 0.165, 0.93, 0.099, 0.048, 3748910);
    oval(p, 0, y - 0.24, 0.93, 0.072, 0.093, 0.072, basic(16775626)).material.color.multiplyScalar(4.2);
    halo(p, 0, y - 0.24, 0.93, 0.9, 16751153, 0.82);
  }
  for (let j = 0; j < 3; j++) walkTop(box(p, 0, 0.119 + j * 0.14, 2.24 - j * 0.34, 9.35, 0.044, 0.105, stair), "门廊");
  for (let j = 0; j < 3; j++) walkTop(box(p, 0, 0.07 + j * 0.14, 0.82 - j * 0.17, 9.28, 0.14, 2.85 - j * 0.34, stair), "门廊");
  for (let y of [4.03, 6.87]) {
    box(p, 0, y, 0.66, 9.47, 0.19, 2.28, slab);
    box(p, 0, y - 0.02, 1.808, 9.5, 0.068, 0.024, navy);
    box(p, 0, y + 0.123, 0.7, 9.53, 0.055, 2.36, underRoof);
  }
  box(p, 0, 6.94, -3.4, 9.64, 0.19, 7.55, navy);
  for (let j = -30; j <= 30; j++) {
    const offset = 0.023 * Math.sin(j * 18.49) + 0.014 * Math.sin(j * 0.44);
    const sag = 0.012 * Math.sin(j * 2.33) - 0.018 * Math.cos(j * 0.21);
    const tile = mesh(p, rollTile, j % 9 === 3 ? tileEdge : blueGlaze, j * 0.16, 7.032 + sag, 1.21 + offset);
    tile.rotation.z = 6e-3 * Math.sin(j * 1.58);
    tile.rotation.x = Math.PI * 0.5 - 0.091;
    rod(p, j * 0.16, 6.976 + sag, 1.975 + offset, 0.067, 0.026, blueGlaze).rotation.x = Math.PI / 2;
    rod(p, j * 0.16, 6.976 + sag, 1.996 + offset, 0.046, 0.014, tileEdge).rotation.x = Math.PI / 2;
  }
  box(p, 0, 7.229, -1.45, 9.82, 0.173, 6.59, blueGlaze).rotation.x = 0.091;
  const rear = repeatMat(maps[11], 6.3, 1.97, 3686216, 0.64, 0.02);
  box(p, 0, 7.279, -5.985, 9.859, 0.184, 2.707, rear).rotation.x = -0.202;
  box(p, 0, 7.619, -4.702, 9.991, 0.183, 0.274, tileEdge);
  for (let side of [-1, 1]) {
    const slope = group(p, side * 4.63, 7.018, -4.706, side * Math.PI / 2);
    const g2 = new T.BufferGeometry();
    g2.setAttribute("position", new T.Float32BufferAttribute([-6.482, 0, 0, 2.652, 0, 0, 0, 0.528, 0].map((x, k) => k % 3 ? x : side === 1 ? x : -x), 3));
    g2.setAttribute("uv", new T.Float32BufferAttribute([0, 0, 1, 0, 0.69, 1], 2));
    g2.setIndex(side > 0 ? [0, 1, 2] : [0, 2, 1]);
    g2.computeVertexNormals();
    mesh(slope, g2, underRoof, 0, 0, 0);
    box(p, side * 4.803, 7.113, -1.44, 0.113, 0.161, 6.596, darkWood).rotation.x = 0.091;
    box(p, side * 4.803, 7.187, -5.948, 0.113, 0.149, 2.745, darkWood).rotation.x = -0.202;
  }
  box(p, 0, 6.954, -7.234, 9.857, 0.147, 0.181, tileEdge);
  box(p, 0, 6.931, 1.91, 9.81, 0.09, 0.106, tileEdge);
  for (let j = -9; j <= 9; j++) box(p, j * 0.51, 6.736, 0.81, 0.071, 0.104, 1.85, darkWood);
  box(p, 0, 6.738, 1.752, 9.52, 0.12, 0.14, darkWood);
  for (let x of [-4.26, 4.26]) for (let y of [0.445, 4.166]) box(p, x, y + 0.079, 1.41, 0.454, 0.158, 0.454, stair);
  for (let x of [-1.288, 1.288]) box(p, x, 1.986, 0.081, 0.066, 2.95, 0.105, 7626311);
  box(p, 0, 3.437, 0.072, 2.632, 0.044, 0.107, 9860162);
  for (let side of [-1, 1]) for (let j = 0; j < 6; j++) mesh(p, bannister, enamel, side * 4.28, 4.16, j * 0.228);
  for (let side of [-1, 1]) box(p, side * 4.28, 5.12, 0.72, 0.18, 0.13, 1.49, enamel);
  for (let x of [-4.27, 4.27]) {
    box(p, x, 3.55, 1.41, 0.34, 6.42, 0.34, column);
    for (let y of [0.56, 0.93, 3.77, 4.37, 6.52]) box(p, x, y, 1.41, 0.38, 0.12, 0.38, navy);
  }
  for (let j = -16; j <= 16; j++) {
    let x = j * 0.252;
    mesh(p, bannister, enamel, x, 4.18, 1.52).rotation.z = 9e-3 * Math.sin(j * 13.9);
  }
  box(p, 0, 5.12, 1.52, 8.7, 0.131, 0.18, enamel);
  box(p, 0, 5.191, 1.52, 8.76, 0.024, 0.208, stair);
  box(p, 0, 4.19, 1.52, 8.72, 0.083, 0.183, stair);
  for (const x of [-4.26, 4.26]) {
    for (let y of [4.22, 5.03, 6.52]) box(p, x, y, 1.41, 0.41, 0.046, 0.41, enamel);
  }
  for (let x of [-1.78, 1.78]) {
    let p1 = group(p, x, 3.21, 1.27);
    rod(p1, 0, 0.42, 0, 0.016, 0.59, 5253395);
    shape(p1, lanternBall, 0, 0, 0, 0.447, 0.356, 0.447, lantern);
    for (let s of [-1, 1]) {
      rod(p1, 0, s * 0.327, 0, 0.152, 0.083, cap);
      rod(p1, 0, s * 0.357, 0, 0.162, 0.016, darkWood);
    }
    for (let j = 0; j < 20; j++) rod(p1, R(0.153) - 0.076, -0.494, R(0.12) - 0.06, 7e-3, 0.23 + R(0.117), tassel);
    halo(p1, 0, 0, 0.265, 2.17, 16732177, 0.143);
    if (main) bulb(p1, 0, -0.24, 0.26, 16739362, 3.35, 5.8);
  }
  if (main) {
    shadeLamp(bulb(p, 0, 3.31, 0.96, 16762242, 8.4, 10.3), 448);
    bulb(p, 0, 6.14, 0.95, 16758359, 2.12, 4);
  }
}
house(porch, true);
$("bootText").textContent = "正在加载村巷…";
const villageView = makeVillageView();
const paths = riverPaths();
const site = makeSite(paths);
const updateVillage = landscape();
const leaves = maps.slice(4, 8).map((map, i) => map && new T.MeshStandardMaterial({
  map,
  emissiveMap: map,
  emissive: i === 0 ? 3553590 : 10060376,
  color: i === 0 ? 12765862 : 14739402,
  roughness: 0.5,
  side: T.DoubleSide,
  alphaTest: 0.53
}));
const branch = new T.PlaneGeometry(1, 1, 2, 2);
for (let i = 0; i < 9; i++) branch.attributes.position.setZ(i, (i % 3 === 1 ? 0.12 : 0) - (i < 3 ? 0.17 : 0));
branch.translate(0, 0.5, 0);
branch.computeVertexNormals();
const pot = new T.LatheGeometry([[0.205, 0], [0.21, 0.043], [0.19, 0.065], [0.27, 0.26], [0.254, 0.357], [0.284, 0.398], [0.282, 0.438], [0.23, 0.43], [0.221, 0.36]].map(([x, y]) => new T.Vector2(x, y)), 26);
const fruit = new T.MeshStandardMaterial({ color: 16029974, emissive: 5710081, roughness: 0.51 });
const porcelain = repeatMat(maps[11], 1, 1, 14007202, 0.2);
function plant(x, z, h, tree = false) {
  let p = group(world, x, 0, z, R(tau));
  if (tree) {
    mesh(p, pot, porcelain, 0, 0, 0);
    for (let y of [0.077, 0.34, 0.403]) rod(p, 0, y, 0, y < 0.1 ? 0.208 : 0.28, 0.021, navy);
    rod(p, 0, 0.389, 0, 0.226, 0.03, 2760726);
    rod(p, 0, 0.75, 0, 0.042, 0.79, 5585188);
    for (let j = 0; j < 23; j++) {
      let a = j * 2.4, r = 0.31 + R(0.178), y = 1.02 + R(0.53);
      let stalk = V(Math.cos(a) * r, y + 0.037, Math.sin(a) * r);
      let base = V(0, Math.min(1.117, y - 0.16), 0);
      let dir = stalk.clone().sub(base), mid = base.clone().lerp(stalk, 0.5);
      let twig = rod(p, mid.x, mid.y, mid.z, 6e-3, dir.length(), 5456933);
      twig.quaternion.setFromUnitVectors(V(0, 1, 0), dir.normalize());
      for (let k of [-1, 1]) {
        let leaf = mesh(p, branch, leaves[3], stalk.x * 0.95, stalk.y, stalk.z * 0.95);
        leaf.rotation.order = "YXZ";
        leaf.rotation.set(0.96, Math.PI / 2 - a + k * 0.74, 0.29 * k);
        leaf.scale.set(0.127, 0.147, 0.14);
      }
      oval(p, stalk.x, y, stalk.z, 0.04, 0.044, 0.04, fruit);
    }
  }
  for (let j = 0; j < (tree ? 48 : 9); j++) {
    let a = j * 2.39996, y = tree ? 0.71 + R(0.63) : 0.015;
    let leaf = mesh(p, branch, tree ? leaves[j % 2 === 0 ? 3 : 1] : leaves[2], 0, y, 0);
    leaf.rotation.order = "YXZ";
    leaf.rotation.set(0.16 + R(1.34), a, R(0.68) - 0.34);
    let size = 0.38 + R(0.29);
    leaf.scale.set(size, size, tree ? 0.7 : 1);
  }
  p.scale.setScalar(h);
  if (tree) breakyard.tag(p, "citrus", 0.51);
}
plant(-2.72, -3.08, 0.98, true);
function batch(root) {
  root.updateMatrixWorld(true);
  const buckets = /* @__PURE__ */ new Map(), flat = new Set(mats.values()), shades = /* @__PURE__ */ new Map();
  root.traverse((o) => {
    if (!o.isMesh) return;
    const g2 = o.geometry, m = o.material;
    let key = g2.uuid + m.uuid;
    if (flat.has(m) && !m.map && !m.transparent && !m.vertexColors && !m.emissive.getHex() && !o.isInstancedMesh && (g2 === cube || g2 === pole || g2 === ball)) {
      const e = o.matrixWorld.elements;
      const size = g2 === cube ? 0 : Math.max(Math.hypot(e[0], e[1], e[2]), Math.hypot(e[8], e[9], e[10]));
      key = g2.uuid + "/" + m.side + "/" + m.roughness + "/" + m.metalness + "/" + (size < 0.071 ? 0 : size < 0.237 ? 1 : 2);
      if (!shades.has(key)) {
        const neutral = m.clone();
        neutral.color.setHex(16777215);
        neutral.onBeforeCompile = m.onBeforeCompile;
        neutral.customProgramCacheKey = m.customProgramCacheKey;
        shades.set(key, neutral);
      }
    }
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key).push(o);
  });
  for (const [key, arr] of buckets) {
    if (arr.length < 2 || arr[0].material.isShaderMaterial || arr[0].isInstancedMesh) {
      for (const o of arr) {
        villageView.singleton(o);
        breakyard.link(o);
      }
      continue;
    }
    const material = shades.get(key);
    let inst = new T.InstancedMesh(arr[0].geometry, material || arr[0].material, arr.length);
    arr.forEach((o, i) => {
      inst.setMatrixAt(i, o.matrixWorld);
      breakyard.link(o, inst, i);
      if (material) inst.setColorAt(i, o.material.color);
      o.removeFromParent();
    });
    villageView.add(inst);
    inst.matrixAutoUpdate = false;
    scene.add(inst);
  }
  function prune(parent) {
    for (let i = parent.children.length - 1; i >= 0; i--) {
      const o = parent.children[i];
      if (!o.isGroup) continue;
      prune(o);
      if (!o.children.length && o !== porch) parent.remove(o);
    }
  }
  prune(root);
}
const signalLamp = new T.MeshStandardMaterial({ color: 16337664, emissive: 16737813, emissiveIntensity: 0 });
function bike(x, z) {
  const p = group(world, x, 0, z, 0.53);
  const rubber = repeatMat(rural[7], 2.81, 5.6, 4341050, 0.88, 26e-4), red2 = new T.MeshStandardMaterial({ color: 7538693, roughness: 0.235, metalness: 0.21 });
  const steel2 = new T.MeshStandardMaterial({ color: 11315615, roughness: 0.34, metalness: 0.57 });
  steel2.onBeforeCompile = (shader) => {
    shader.uniforms.lakeTex = { value: view };
    shader.uniforms.frontTex = { value: wall };
    shader.fragmentShader = "uniform sampler2D lakeTex; uniform sampler2D frontTex;\n" + shader.fragmentShader.replace("#include <opaque_fragment>", "\n  vec3 r=reflect(-normalize(vViewPosition),normal);\n  vec3 wc=inverseTransformDirection(r,viewMatrix);\n  vec2 uvR=vec2(.5+atan(wc.z,wc.x)/6.28318,clamp(.26+.75*wc.y,.02,.96));\n  vec3 ambient=texture2D(lakeTex,uvR).rgb*.78;\n  if(wc.x<-.5)ambient=texture2D(frontTex,vec2(wc.z*.6+.5,wc.y*.6+.5)).rgb;\n  outgoingLight+=ambient*(.2+.57*max(0.,wc.y))+.24*pow(max(0.,1.-abs(wc.y)),23.);\n  #include <opaque_fragment>\n  ");
  };
  p.rotation.z = -9e-3;
  function bar(a, b, r, c) {
    let axis = b.clone().sub(a), mid = a.clone().lerp(b, 0.5);
    let o = rod(p, mid.x, mid.y, mid.z, r, axis.length(), c);
    o.quaternion.setFromUnitVectors(V(0, 1, 0), axis.normalize());
  }
  for (let u of [-0.66, 0.66]) {
    mesh(p, new T.TorusGeometry(0.284, 0.061, 12, 44), mat(rubber), u, 0.345, 0);
    for (let j = 0; j < 54; j++) {
      const a = j * tau / 54;
      const tread = box(p, u + 0.344 * Math.cos(a), 0.345 + 0.344 * Math.sin(a), 0, 8e-3, 0.014, 0.065, rubber);
      tread.rotation.set(j % 2 ? 0.38 : -0.38, 0, a, "ZXY");
    }
    for (const side of [-1, 1]) {
      mesh(p, new T.TorusGeometry(0.248, 4e-3, 5, 40), rubber, u, 0.345, side * 0.052);
      for (let spoke = 0; spoke < 9; spoke++) {
        const a = spoke * tau / 9;
        rod(p, u + 0.064 * Math.cos(a), 0.345 + 0.064 * Math.sin(a), side * 0.086, 8e-3, 0.013, rubber).rotation.x = 1.571;
      }
    }
    mesh(p, new T.TorusGeometry(0.231, 0.018, 9, 40), mat(steel2), u, 0.345, 0);
    for (let i = 0; i < 14; i++) bar(V(u, 0.345, 0), V(u + 0.23 * Math.cos(tau * i / 14), 0.345 + 0.23 * Math.sin(tau * i / 14), 0), 5e-3, steel2);
    rod(p, u, 0.345, 0, 0.086, 0.17, steel2).rotation.x = Math.PI / 2;
    mesh(p, new T.TorusGeometry(0.37, 0.028, 8, 28, 2.65), mat(red2), u, 0.345, 0).rotation.z = 0.25;
  }
  for (let v of [-0.09, 0.09]) {
    bar(V(-0.66, 0.345, v), V(-0.4, 1.1, v), 0.028, steel2);
    bar(V(0.66, 0.345, v), V(0.42, 0.79, v), 0.027, steel2);
    bar(V(0.66, 0.345, v), V(-0.05, 0.33, v), 0.033, rubber);
    bar(V(0.19, 0.61, v), V(-0.41, 0.95, v), 0.039, rubber);
    bar(V(-0.41, 0.95, v), V(-0.24, 0.32, v), 0.032, red2);
    bar(V(-0.49, 1.05, v), V(-0.42, 1.23, v * 3.3), 0.018, steel2);
    bar(V(-0.42, 1.23, v * 3.3), V(-0.34, 1.23, v * 4.3), 0.023, rubber);
    bar(V(-0.42, 1.23, v * 3.3), V(-0.47, 1.45, v * 3.8), 9e-3, steel2);
    oval(p, -0.47, 1.45, v * 3.8, 0.044, 0.062, 0.088, rubber);
  }
  oval(p, 0.356, 0.72, 0, 0.31, 0.152, 0.147, red2);
  oval(p, 0.38, 0.741, 0.146, 0.126, 0.024, 6e-3, steel2);
  bar(V(0.18, 0.59, 0.163), V(0.55, 0.56, 0.16), 0.014, steel2);
  box(p, 0.275, 0.955, 0, 0.41, 0.042, 0.276, rubber);
  for (let j = 0; j < 11; j++) {
    let u = 0.565 + j * 0.018;
    bar(V(u, 0.32, 0.181), V(u, 0.385, 0.181), 6e-3, steel2);
  }
  for (let v of [-0.21, 0.21]) {
    bar(V(-0.158, 0.335, v), V(-0.057, 0.205, v), 0.021, steel2);
    bar(V(-0.057, 0.206, v), V(0.47, 0.245, v), 0.018, steel2);
    bar(V(0.43, 0.631, v * 0.77), V(0.567, 0.329, v * 0.77), 0.016, steel2);
    rod(p, -0.139, 0.36, v, 0.026, 0.156, rubber).rotation.x = Math.PI / 2;
  }
  for (let j = 0; j < 7; j++) rod(p, 0.498 + j * 0.01, 0.531 - j * 0.024, 0.163, 0.042, 0.014, steel2).rotation.z = 0.33;
  rod(p, 0.647, 0.35, 0.173, 0.099, 0.028, steel2).rotation.x = Math.PI / 2;
  rod(p, -0.014, 0.423, 0.194, 0.103, 0.033, steel2).rotation.x = Math.PI / 2;
  rod(p, -0.014, 0.423, 0.214, 0.051, 0.014, rubber).rotation.x = Math.PI / 2;
  bar(V(-0.251, 0.68, 0.145), V(-0.28, 0.367, 0.163), 0.023, steel2);
  bar(V(-0.28, 0.367, 0.163), V(-0.048, 0.324, 0.2), 0.022, steel2);
  for (let v of [-0.17, 0.17]) {
    bar(V(0.61, 0.934, v), V(0.939, 0.934, v), 0.014, steel2);
    bar(V(0.93, 0.934, v), V(0.714, 0.694, v), 0.014, steel2);
    oval(p, 0.885, 0.812, v, 0.057, 0.043, 0.045, signalLamp);
  }
  for (let j = 0; j < 5; j++) bar(V(0.71 + 0.046 * j, 0.934, -0.17), V(0.71 + 0.046 * j, 0.934, 0.17), 9e-3, steel2);
  box(p, 0.933, 0.827, 0, 0.058, 0.11, 0.203, 11278343);
  box(p, 0.956, 0.724, 0, 0.022, 0.116, 0.172, 9924911);
  oval(p, 0.4, 0.887, 0, 0.481, 0.087, 0.19, rubber);
  oval(p, -0.1, 0.838, 0, 0.324, 0.159, 0.212, red2);
  oval(p, -0.12, 0.861, 0.207, 0.122, 0.021, 7e-3, steel2);
  oval(p, -0.05, 0.45, 0, 0.196, 0.172, 0.2, steel2);
  for (let j = 0; j < 6; j++) box(p, -0.174, 0.509 + j * 0.029, 0, 0.197, 0.016, 0.351, rubber);
  rod(p, -0.579, 1, 0, 0.119, 0.164, rubber).rotation.z = Math.PI / 2;
  rod(p, -0.669, 1, 0, 0.092, 0.018, 16766620).rotation.z = Math.PI / 2;
  for (const s of [-1, 1]) {
    bar(V(0.481, 0.338, 0.17 * s), V(0.894, 0.383, 0.17 * s), 0.014, rubber);
    bar(V(-0.42, 1.25, 0.286 * s), V(-0.549, 1.23, 0.34 * s), 9e-3, steel2);
    oval(p, -0.486, 1.456, 0.378 * s, 0.018, 0.042, 0.071, steel2);
  }
  const cable = new T.CatmullRomCurve3([V(-0.42, 1.25, 0.27), V(-0.602, 1.191, 0.23), V(-0.565, 0.921, 0.135), V(-0.55, 0.766, 0.115), V(-0.66, 0.34, 0.087)]);
  mesh(p, new T.TubeGeometry(cable, 25, 7e-3, 6), rubber, 0, 0, 0);
  bar(V(-0.12, 0.324, 0.2), V(0.884, 0.416, 0.2), 0.052, steel2);
  rod(p, 0.874, 0.416, 0.2, 0.044, 0.029, rubber).rotation.z = Math.PI * 0.53;
  bar(V(0.12, 0.37, 0.1), V(0.2, 0.012, 0.29), 0.017, rubber);
  rod(p, -0.649, 1.01, 0.12, 0.037, 0.06, signalLamp).rotation.z = Math.PI / 2;
  damage.tag(p, "metal", { name: "旧摩托", y: 0.72, w: 1.99, h: 1.47, d: 0.51, range: 0.68 }).volume.motor = true;
}
bike(-3.68, -0.04);
const residents = buildResidents();
const evening = eveningDetails();
const veranda = decorateHouse();
const updateLane = villageLane();
const orchard = makeOrchard();
const wares = makeFarmObjects();
surveyFields(site);
hamletWest = buildWestBank();
site.collect(world);
breakyard.prepare();
makeFoothills(site);
plantVerge(site, paths);
bakeVillageLight(world);
batch(world);
scene.traverse((o) => {
  if (o.isMesh && o.material.isMeshStandardMaterial) {
    o.receiveShadow = true;
    o.castShadow = true;
  }
});
wares.prepare();
const splashPoints = Array.from({ length: 4 }, () => new T.Vector4(0, 0, -100, 0));
const wetMarks = Array.from({ length: 12 }, () => new T.Vector4(0, 0, -99, 1));
function pondNormalField() {
  const N = 128, A = new Float32Array(N * N), b = new Uint8Array(N * N * 4);
  const sample = (x, z) => site.noise.noise(x * 8, z * 11, 3.53) + 0.29 * site.noise.noise(x * 21, z * 37, 7.43) + 0.086 * site.noise.noise(x * 42, z * 53, 2.75);
  const mix = (a, b2, k) => a + k * k * (3 - 2 * k) * (b2 - a);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const u = i / N, v = j / N;
    A[j * N + i] = mix(mix(sample(u, v), sample(u - 1, v), u), mix(sample(u, v - 1), sample(u - 1, v - 1), u), v);
  }
  for (let i = 0; i < N * N; i++) {
    const x = i % N, row = i - x;
    const right = A[row + (x + 1) % N] - A[row + (x + N - 1) % N];
    const down2 = A[(i + N) % (N * N)] - A[(i - N + N * N) % (N * N)];
    b[4 * i] = clamp(128 + right * 218, 0, 255);
    b[4 * i + 1] = clamp(128 + down2 * 196, 0, 255);
    b[4 * i + 2] = clamp(128 + A[i] * 114, 0, 255);
    b[4 * i + 3] = 255;
  }
  const normalMap = new T.DataTexture(b, N, N, T.RGBAFormat);
  normalMap.wrapT = normalMap.wrapS = T.RepeatWrapping;
  normalMap.generateMipmaps = true;
  normalMap.minFilter = T.LinearMipmapLinearFilter;
  normalMap.magFilter = T.LinearFilter;
  normalMap.needsUpdate = true;
  return normalMap;
}
const groundUniform = __spreadProps(__spreadValues({ boats: { value: [new T.Vector4(4.08, -14.37, 0.882, -0.47), new T.Vector4(4.07, -23.53, -1, 0)] }, washMarks: { value: washMarks }, contactMap: { value: site.ao }, normalSampler: { value: pondNormalField() }, reflectionVP: { value: new T.Matrix4() }, marks: { value: wetMarks } }, weatherMix), { ducks: { value: evening.duckWake }, ripples: { value: splashPoints }, aggregate: { value: rural[7] }, weeds: { value: rural[6] }, stone: { value: wet }, reflection: { value: rt.texture }, size: { value: new T.Vector2() }, clock: { value: 0 }, flash: { value: pulse.position }, energy: { value: 0 }, skyColor: { value: col(0) }, lamps: { value: [porch.localToWorld(V(-1.78, 3, 1.27)), porch.localToWorld(V(1.78, 3, 1.27))] }, water: { value: 0 } });
function surface(y, water) {
  let uniforms = __spreadProps(__spreadValues({}, groundUniform), { water: { value: water } });
  let m = new T.ShaderMaterial({ uniforms, vertexShader: "\n varying vec3 wp;\n void main(){wp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}\n ", fragmentShader: "\n ".concat(contactShader, "\n uniform vec4 boats[2];\n uniform sampler2D stone,reflection,aggregate,weeds,normalSampler;\n // Water.js four drifting normal samples adapted to the short fetch of a pond.\n vec3 flowing(vec2 uv,float time){\n  vec2 uv0=uv*vec2(.37,.58)+vec2(time/17.,time/29.);\n  vec2 uv1=uv*vec2(.41,.52)-vec2(time/-19.,time/31.);\n  vec2 uv2=uv*vec2(.097,.115)+vec2(time/101.,time/97.);\n  vec2 uv3=uv*vec2(.176,.202)-vec2(time/109.,time/-113.);\n  vec3 n=texture2D(normalSampler,uv0).xyz+texture2D(normalSampler,uv1).xyz\n   +texture2D(normalSampler,uv2).xyz+texture2D(normalSampler,uv3).xyz;\n  return n*.5-1.;\n }\n uniform vec2 size;\n uniform mat4 reflectionVP;\n uniform vec3 flash,skyColor,lamps[2];\n uniform float energy,clock,water,rain,clearNight,sunset;\n uniform vec4 marks[12];uniform vec4 washMarks[2];\n uniform vec4 ripples[4];uniform vec3 ducks[2];\n varying vec3 wp;\n void main(){\n vec2 p=wp.xz;\n vec3 n=texture2D(stone,p*.224).rgb;\n float mask=texture2D(stone,p.yx*.097).g;\n // Project into the last reflected frame so the floor stays anchored while turning.\n vec4 clip=reflectionVP*vec4(wp,1.);\n vec2 uv=clamp(.5+vec2(.5,-.5)*clip.xy/max(clip.w,.001),.001,.999);\n float dist=distance(wp,cameraPosition);\n float puddle=smoothstep(.012,.19,mask*.84+n.r*.41);\n float fine=texture2D(stone,p*.64).g;\n vec2 scatter=vec2(n.r-.12,fine-.12);\n float stoneNoise=abs(dFdx(n.r))+abs(dFdy(n.r));\n vec3 result;\n float drizzle=0.;\n if(rain>.001&&dist<32.){\n  for(int i=0;i<2;i++){\n   vec2 cell=(p+vec2(2.45,12.533)*float(i))*(water>.5?1.56:2.66);\n   vec2 id=floor(cell);\n   float a=fract(clock*(1.23+float(i)*.38)+fract(sin(dot(id,vec2(49.31,84.972)))*415.438));\n   vec2 seed=fract(sin(vec2(dot(id,vec2(14.67,43.2)),dot(id,vec2(45.43,12.7))))*143.38);\n   float k=length(fract(cell)-.5-.38*(seed-.5))-a*.36;\n   drizzle+=rain*.74*exp(-46.*abs(k))*(1.-a)*sin(86.*k+.95)*smoothstep(.0,.18,a);\n  }\n }\n if(water>.5){\n vec3 waveField=flowing(mat2(.973,.226,-.226,.973)*p,clock*.85);\n float a=waveField.y*1.72+.41*waveField.x;\n float b=.109+waveField.z*.151;\n float gust=texture2D(aggregate,p*.047+clock*vec2(-.013,.007)).r;\n float secondary=.14+waveField.x*.17;\n float ripple=clamp(13./dist,.43,1.)*(.65+1.14*gust);\n float wake=0.;\n for(int j=0;j<2;j++){\n  float d=length(p-ducks[j].xz);\n  wake+=.068*exp(-2.65*d)*sin(27.*d-clock*3.21);\n }\n float froth=0.;\n for(int j=0;j<4;j++){\n  float age=clock-ripples[j].z;\n  if(age>0.&&age<3.6){\n   vec2 offset=p-ripples[j].xy;\n   float d=length(offset),strength=ripples[j].w;\n   float phase=d+.055*sin(p.x*7.+p.y*4.)+.039*sin(11.*p.y-clock);\n   float wave=phase-(2.31+.23*strength)*age/(1.+.26*age);\n   float band=exp(-abs(wave)*(wave>0.?8.:2.45)-.96*age)*strength;\n   float slope=sin(14.*wave-3.4*wave*wave)*band;\n   wake+=.45*slope;\n   uv.x+=offset.x/(d+.05)*slope*.029;\n   float noiseFoam=texture2D(aggregate,p*.78+offset*.15-age*.05).r;\n   froth+=exp(-d*d/(.08+age*.92)-1.43*age)*strength*smoothstep(.16,.55,noiseFoam+.11*sin(phase*24.));\n  }\n }\n uv.y+=wake*.135+drizzle*.054+rain*.0049*sin(p.x*17.54+clock*6.+p.y*22.3);\n \n vec3 normalP=normalize(vec3(waveField.x*.23,1.,waveField.y*.28+wake*.42+drizzle*.17));\n vec3 viewP=normalize(cameraPosition-wp);\n float theta=clamp(dot(viewP,normalP),.0,1.);\n float fresnel=.037+.963*pow(1.-theta,5.);\n float grazing=1.-abs(viewP.y);\n vec2 projected=(viewMatrix*vec4(normalP.x,0.,normalP.z,0.)).xy;\n float chop=.78+.44*smoothstep(.09,.31,gust);\n uv+=ripple*chop*vec2(.028,-.156)*projected;\n uv.y+=ripple*(.016*waveField.y+.011*waveField.z);\n vec3 lake=texture2D(reflection,clamp(uv,.004,.997)).rgb;\n vec3 spec=texture2D(reflection,clamp(uv+vec2(.0,.0031+.006*abs(a)),.004,.997)).rgb;\n vec3 teal=vec3(.0022,.0076,.012);\n float skyShare=.11+.54*grazing+.315*fresnel;\n float validUV=smoothstep(0.,.038,min(min(uv.x,uv.y),min(1.-uv.x,1.-uv.y)))*step(0.,clip.w);\n vec3 reflectionColor=mix(vec3(.012,.024,.036)+sunset*vec3(.054,.089,.099),mix(lake,spec,.28)*vec3(.71,.811,.83),validUV);\n vec3 depthTint=teal+vec3(.013,.033,.032)*sunset*(.89+.51*gust+.18*waveField.z);\n result=depthTint*(1.-.39*fresnel)+reflectionColor*skyShare;\n float gleam=clamp(.38+.79*a,0.,1.);\n result+=vec3(.008,.011,.014)*gleam*grazing*(.62+2.1*b);\n result*=.894+.15*smoothstep(-.33,.5,waveField.z);\n // Surface glitter is strongest on the line between each lamp and its reflection.\n vec2 dir2=normalize(wp.xz-cameraPosition.xz+vec2(.00001));\n vec2 toPier=vec2(4.23,-28.04)-cameraPosition.xz;\n float width=dot(normalize(toPier),dir2);\n float narrow=pow(max(width,0.),495.)*smoothstep(.19,.88,gleam*(.46+2.31*b));\n result+=vec3(.144,.041,.009)*narrow*(1.-smoothstep(15.,19.,distance(p,vec2(4.4,-28.))));\n result*=1.-.46*(1.-smoothstep(.0,3.4,length((p-vec2(-3.7,-28.88))*vec2(.62,1.))));\n float k=-p.y-9.12;\n float bank=5.06+k*.48+.46*sin(k*1.13+sign(p.x)*2.53)+.193*cos(k*2.26)+.66*sin(k*.67)-abs(p.x);\n float shallows=(1.-smoothstep(.0,1.54,bank))*(1.-smoothstep(12.,18.,k));\n result*=1.-shallows*(.53-.66*secondary);\n float eddy=40.;\n for(int j=0;j<2;j++){\n vec2 boatP=p-boats[j].xy;\n float shadow=length(vec2(dot(boatP,boats[j].zw*vec2(1.,-1.)),dot(boatP,boats[j].wz)*.34));\n result*=.46+.54*smoothstep(.44,1.14,shadow);eddy=min(eddy,length(boatP));\n }\n float boatW=sin(eddy*22.-clock*3.7+gust*5.)*exp(-eddy*.92);\n float drift=waveField.z+.36*waveField.x;\n float crest=pow(max(0.,drift*.56+a*.43),4.);\n float swash=(1.-smoothstep(0.,.96,bank))*sin(21.*bank-clock*2.6+6.*gust);\n result*=1.+.16*boatW+.085*swash;\n result+=vec3(.016,.022,.031)*min(1.,crest)*(.18+.76*grazing);\n result+=vec3(.15,.21,.24)*min(froth,1.);\n result+=vec3(.077,.123,.166)*max(wake,0.);\n result+=vec3(.118,.187,.243)*max(drizzle,0.);\n vec3 gleamDir=normalize(wp-cameraPosition);\n float path=dot(gleamDir,normalize(vec3(.352,-.796,-1.)));\n result+=vec3(.62,.76,.94)*clearNight*pow(max(path,0.),344.)*max(.0,.23+.41*a+2.*secondary)*.67;\n }else{\n float rough=smoothstep(.0,.19,mask)*.64+.29+.079*sin(p.x*.78+p.y*1.3);\n uv+=scatter*vec2(.13,.58)*rough;\n vec2 blur=vec2(.004,.021)*rough;\n vec3 reflected=(texture2D(reflection,uv).rgb*2.+texture2D(reflection,uv+blur).rgb+texture2D(reflection,uv-blur).rgb)*.25;\n vec3 alb=vec3(.109,.139,.204);\n vec3 mineral=texture2D(aggregate,p*.242).rgb;\n vec3 worn=texture2D(aggregate,p.yx*.118+vec2(.3,.43)).rgb;\n vec3 grit=texture2D(weeds,p*.43).rgb;\n float margin=min(min(p.y+9.05,11.6-p.y),min(7.18-p.x,p.x+7.16));\n margin=min(margin,length((p-vec2(5.85,-6.74))*vec2(.69,1.)) - 1.88);\n float silt=1.-smoothstep(-.05,.37,margin-.27*mask-fine*.56);\n float drain=1.-smoothstep(.08,.22,abs(p.x-7.01));\n silt=max(silt,drain);\n // Pools collect in low areas along the concrete joints.\n float cavity=.55*mask+.23*worn.g+.09*grit.g+.13*texture2D(aggregate,p*.081).r;\n float relief=cavity+.044*sin(p.x*1.91+p.y*.84)+.023*sin(p.y*2.62-p.x)+.088*worn.g;\n float film=1.-smoothstep(.086+.084*rain,.123+.116*rain,relief);\n float wetEdge=1.-smoothstep(.004,.021,abs(relief-.087));\n float absorb=clamp(.14+.42*puddle+1.4*worn.r-.31*film,.125,.87);\n float fissure=1.-smoothstep(.034,.105,mineral.g);\n reflected=mix(reflected,texture2D(reflection,clamp(uv-scatter*vec2(.118,.53)*rough,.001,.999)).rgb,.944*film);\n \n vec3 highlights=vec3(0.);\n vec3 toEye=normalize(cameraPosition-wp);\n float glint=smoothstep(.06,.44,fine+n.r*.42);\n for(int i=0;i<3;i++){\n vec3 v=(i==2?flash:lamps[i])-wp;\n vec3 h=normalize(normalize(v)+toEye);\n float power=i==2?energy:1.;\n float spec=pow(max(0.,h.y),95.);\n vec3 amber=i==2?vec3(1.,.28,.054):vec3(1.,.32,.059);\n highlights+=amber*spec*power*(.18+glint*3.8+stoneNoise*3.);\n if(i!=2)alb+=amber*4.45/(dot(v,v)+.05);\n }\n float edge=clamp((p.y+9.)*.9,.34,1.)*clamp((7.7-p.x)*.66,.24,1.);\n float el=distance(p,flash.xz);\n result=(alb+skyColor)*mix(.54*n+.023+.29*fine,mineral*.68+worn*.29,absorb)*edge;\n vec2 toStreet=p-vec2(-5.44,10.94);\n vec2 toSteps=p-vec2(5.49,-8.22);\n result+=vec3(.094,.059,.025)*(.56+mineral.g*2.45)*exp(-.109*dot(toSteps,toSteps));\n result+=vec3(.126,.069,.027)*(1.+2.1*mineral.g)*exp(-.131*dot(toStreet,toStreet));\n // Lateral light from the open door reaches past the top stair.\n vec2 courtP=p+vec2(5.25,3.8);\n float across=dot(courtP,vec2(.532,-.847)),ahead=dot(courtP,vec2(.847,.532));\n float track=abs(across+.12-.086*ahead);\n float softWidth=.25+.147*ahead;\n float spill=(1.-smoothstep(.47+.061*ahead,.72+softWidth,track))*exp(-.58*max(0.,ahead-2.));\n result+=vec3(.286,.132,.043)*spill*min(1.,.27+mineral.r*1.77+.21*film);\n // Diffuse light below the lanterns, before cracks and contact shadows.\n vec2 teaOffset=(p-vec2(4.1,-.34))*vec2(.39,.46);\n vec2 doorOffset=(p-vec2(-4.2,1.1))*vec2(.39,.44);\n float lanternWash=exp(-dot(teaOffset,teaOffset))+.75*exp(-dot(doorOffset,doorOffset));\n result+=lanternWash*(.55+.67*mineral.g+.26*film)*(vec3(.132,.061,.021)+result*vec3(.74,.39,.12));\n float redBounce=exp(-.29*(p.x-6.59)*(p.x-6.59))*smoothstep(-7.61,-4.41,p.y)*(1.-smoothstep(8.41,10.49,p.y));\n result+=redBounce*(.072+.24*mineral.g)*vec3(.346,.057,.019);\n float shade=.99-.8*exp(-length((p-vec2(-2.72,-3.08))*vec2(1.6,2.2)));\n shade*=1.-.66*exp(-length((p-vec2(4.4,-6.2))*vec2(.86,1.66)));\n shade*=smoothstep(1.35,3.5,dot(p+vec2(5.25,3.8),vec2(.847,.532))+.7)*.75+.25;\n result*=shade*(1.-.38*fissure)*(.983-.13*film);\n result*=1.12-.23*film-.12*wetEdge;\n \n float lowAngle=1.-min(1.,abs(toEye.y));\n float fresnel=.14+.86*lowAngle*lowAngle;\n result*=1.-.325*film;\n result+=mix(.092,.47,fresnel)*film*min(reflected,vec3(3.4))*smoothstep(.78,3.95,dist);\n\n float edgeGrit=1.-smoothstep(.0,.252,abs(ahead-2.29));\n result*=1.-edgeGrit*.33*(1.-smoothstep(4.49,4.78,abs(across)));\n result+=(min(reflected,vec3(2.4))*mix(.29,.047,puddle)*clamp(dist*.26,.16,1.)+highlights)*(1.-.57*absorb)*(.32+.78*film);\n result=mix(result,grit*vec3(.132,.154,.19),silt);\n result*=.85+.42*smoothstep(.02,.28,worn.r+n.r*.27);\n result*=1.-.54*(1.-smoothstep(.0,1.,margin));\n result*=.42+.58*smoothstep(.04,.84,abs(p.x+6.92)+max(0.,abs(p.y-7.04)-2.6));\n result*=clamp(.64+2.56*fine,.48,1.56);\n float cut=abs(fract((p.y+.35)*.31)-.5);\n result*=.58+.42*smoothstep(.0,.0027,cut+scatter.x*.004);\n float joint=abs(fract((p.x+.83)*.276)-.5);\n result*=.69+.31*smoothstep(.00013,.002,joint+scatter.y*.003);\n result*=.72+.28*smoothstep(.02,.44,length(fract(p*.014)-.5));\n vec2 bike=p-vec2(-3.68,-.04);\n float shadeBike=length(vec2(dot(bike,vec2(.796,-.605))*.82,dot(bike,vec2(.605,.796))*2.4));\n result*=.29+.71*smoothstep(.08,1.34,shadeBike);\n vec2 chassis=vec2(dot(bike,vec2(.8628,-.5055)),dot(bike,vec2(.5055,.8628)));\n float tread=length(vec2(abs(chassis.x)-.66,chassis.y)*vec2(.68,1.2));\n result*=.19+.81*smoothstep(.033,.176,tread);\n result*=.58+.42*smoothstep(.05,.39,length((p-vec2(.32,-9.04))*vec2(.31,1.)));\n vec2 post=p-vec2(6.41,-7.63);\n result*=.11+.89*smoothstep(.09,.37,length(post));\n result*=.16+.84*smoothstep(.26,1.,length((p-vec2(-2.72,-3.08))*vec2(.94,1.32)));\n result*=.27+.73*smoothstep(0.,1.69,length(p-vec2(4.4,-6.2)));\n vec2 toRack=abs(p-vec2(-6.96,6.92));\n float rack=length(max(toRack-vec2(.28,1.36),vec2(0.)));\n float jars=min(length(p-vec2(-6.46,8.95)),min(length(p-vec2(-6.24,9.64)),length(p-vec2(-6.77,4.82))));\n result*=.22+.78*smoothstep(.0,.48,min(rack,jars-.17));\n result*=.4+.6*smoothstep(.11,.79,11.61-p.y);\n result*=.51+.49*smoothstep(0.,.49,margin+.021);\n result+=vec3(1.,.24,.032)*energy*(n.r+.12)/(.4+el*el);\n result+=vec3(.056,.086,.136)*max(drizzle,0.)*(.28+.72*film);\n result*=1.-rain*.094;\n if(p.y< -4.&&p.y> -9.4){\n  float damp=0.;\n  for(int i=0;i<12;i++){\n   vec4 spot=marks[i];\n   float dry=clamp(1.-(clock-spot.z)/16.,0.,1.);\n   vec2 delta=(p-spot.xy)*vec2(1.,.76);\n   float d=length(delta)/spot.w+.19*scatter.x+.16*mineral.g;\n   damp=max(damp,dry*(1.-smoothstep(.26+.38*dry,.54+.52*dry,d)));\n  }\n  result=mix(result,result*.36+min(reflected,vec3(1.6))*.34+vec3(.007,.014,.025),damp);\n }\n result+=sunset*(result*.36+(.058+.084*mineral.r+.079*n.g)*vec3(.89,.88,1.)*(.31+.69*edge)*shade);\n result+=vec3(.006,.011,.021)*clearNight*(.77+mask);\n ").concat(runoffShader, "\n }\n result*=mix(1.,contactLight(wp),water>.5?.64:.91);\n gl_FragColor=vec4(result,1.);\n #include <colorspace_fragment>\n }") });
  let o = mesh(scene, new T.PlaneGeometry(water ? 333 : 16.18, water ? 333 : 21.31), m, water ? 0 : -0.13, y, water ? 0 : 1.51);
  o.rotation.x = -Math.PI / 2;
  return o;
}
const court = surface(0, 0), pond = surface(-0.34, 1);
const sunShade = mesh(scene, new T.PlaneGeometry(15.85, 20.55), new T.ShadowMaterial({ color: 594215, opacity: 0.382, depthWrite: false }), 0, 2e-3, 1.17);
sunShade.rotation.x = -Math.PI / 2;
sunShade.receiveShadow = true;
sunShade.material.onBeforeCompile = (sh) => {
  const mask = T.ShaderChunk.shadowmask_pars_fragment.replace(
    /shadow \*= receiveShadow \? (getPointShadow\(.*\)) : 1.0;/,
    "shadow *= mix(1.,receiveShadow ? $1 : 1.,1.-smoothstep(3.7,min(9.4,pointLight.shadowCameraFar*.94),length(vPointShadowCoord[ i ].xyz)));"
  );
  sh.fragmentShader = sh.fragmentShader.replace("#include <shadowmask_pars_fragment>", mask);
};
const clipPlane = new T.Plane(), clipNormal = V(0, 1, 0), clip = new T.Vector4(), opposite = new T.Vector4();
function clipAtWaterline(waterLevel) {
  mirror.updateMatrixWorld();
  clipPlane.set(clipNormal, -8e-3 - waterLevel).applyMatrix4(mirror.matrixWorldInverse);
  const n = clipPlane.normal, proj = mirror.projectionMatrix.elements;
  clip.set(n.x, n.y, n.z, clipPlane.constant);
  opposite.set((Math.sign(n.x) + proj[8]) / proj[0], (Math.sign(n.y) + proj[9]) / proj[5], -1, (1 + proj[10]) / proj[14]);
  const denom = clip.dot(opposite);
  if (denom < 1e-3) return;
  clip.multiplyScalar(2 / denom);
  proj[2] = clip.x;
  proj[6] = clip.y;
  proj[10] = clip.z + 1;
  proj[14] = clip.w;
  mirror.projectionMatrixInverse.copy(mirror.projectionMatrix).invert();
}
const mirrorAnchor = V(), mirrorFacing = new T.Quaternion();
let frame = 0, reflectionDirty = true, lastMirror = -10;
function paintWorld() {
  if (lostView) return;
  if (!(journey == null ? void 0 : journey.far)) {
    updateVillage();
    evening.frame();
    veranda();
  }
  scene.matrixWorldAutoUpdate = false;
  scene.updateMatrixWorld();
  journey.submit();
  flare.copy(skyLight.color).multiplyScalar(skyLight.intensity * 8e-3);
  if (cam.position.z > 18) {
    villageView.update();
    reflectionDirty = true;
    lens.draw();
    return;
  }
  const level = -0.34 * T.MathUtils.smoothstep(-cam.position.z, 2, 7.8) * Math.max(T.MathUtils.smoothstep(-cam.position.z, 8.6, 10.7), T.MathUtils.smoothstep(Math.cos(cam.rotation.y), 0.12, 0.86));
  mirror.position.copy(cam.position);
  mirror.rotation.copy(cam.rotation);
  mirror.projectionMatrix.copy(cam.projectionMatrix);
  mirror.position.y = 2 * level - cam.position.y;
  mirror.rotation.order = "YXZ";
  mirror.rotation.x = -cam.rotation.x;
  mirror.rotation.z = -cam.rotation.z;
  villageView.update();
  groundUniform.size.value.set(cv.width, cv.height);
  groundUniform.energy.value = pulse.intensity * 0.062;
  groundUniform.clock.value = t;
  groundUniform.skyColor.value.copy(skyLight.color).multiplyScalar(skyLight.intensity * 13e-4);
  const moving = (voyage == null ? void 0 : voyage.active) || delivery || reaching || mx || my || look || Object.values(keys).some(Boolean);
  const stride = lowLoad ? moving ? 6 : 10 : mobileView && pictureLevel === 1 ? moving ? 4 : 6 : moving ? avgStep > 22 || modest ? 3 : 2 : skyLight.intensity > 88 || pulse.intensity > 3 ? mobileView ? 3 : 2 : avgStep > 22 ? 5 : 4;
  if (cam.position.distanceToSquared(mirrorAnchor) > 1.48 || Math.abs(cam.quaternion.dot(mirrorFacing)) < 0.988) reflectionDirty = true;
  if (cam.rotation.x > cam.fov * Math.PI / 360 + 0.11) reflectionDirty = true;
  else if (cam.aspect !== mirror.userData.aspect || (frame++ % stride === 0 || reflectionDirty) && (reflectionDirty || !paceMirror || t - lastMirror >= (moving ? 0.066 : 0.108))) {
    lastMirror = t;
    mirrorAnchor.copy(cam.position);
    mirrorFacing.copy(cam.quaternion);
    reflectionDirty = false;
    groundUniform.reflectionVP.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    clipAtWaterline(level);
    mirror.userData.aspect = cam.aspect;
    sunShade.visible = court.visible = pond.visible = false;
    villageView.pass(true);
    renderer.setRenderTarget(rt);
    renderer.render(scene, mirror);
    renderer.setRenderTarget(null);
    villageView.pass(false);
    sunShade.visible = court.visible = pond.visible = true;
  }
  lens.draw();
}
function legal(x, z, r = 0.235) {
  return !(journey == null ? void 0 : journey.blocked(x, z, r)) && site.supported(x, z, r) && !residents.blocks(x, z, r) && !yard.blocks(x, z, r);
}
let visualFloor = 0;
function moveWalker(dx, dz) {
  const x = px, z = pz + 6.65, y = site.ground(x, z);
  const open = (u, v) => legal(u, v) && Math.abs(site.ground(u, v) - y) < 0.249;
  const go = (a, b) => {
    px = x + a;
    pz = z + b - 6.65;
  };
  if (open(x + dx, z + dz)) {
    go(dx, dz);
    return true;
  }
  const q = site.hit(x + dx, z + dz, 0.237, y + 0.214, y + 1.8);
  if (q) {
    let nx = x - q.x, nz = z - q.z;
    if (!q.round) {
      const du = clamp(nx * q.ux + nz * q.uz, -q.w, q.w), dv = clamp(-nx * q.uz + nz * q.ux, -q.d, q.d);
      nx -= du * q.ux - dv * q.uz;
      nz -= du * q.uz + dv * q.ux;
    }
    const d = nx * nx + nz * nz;
    if (d > 1e-4) {
      const dot = Math.min(0, (dx * nx + dz * nz) / d), u = dx - dot * nx, v = dz - dot * nz;
      if (u * u + v * v > 1e-7 && open(x + u, z + v)) {
        go(u, v);
        return true;
      }
    }
  }
  if (dx && open(x + dx, z)) {
    go(dx, 0);
    return true;
  }
  if (dz && open(x, z + dz)) {
    go(0, dz);
    return true;
  }
  return false;
}
function eye(dt) {
 if(!paused){
  yaw+=((keys.ArrowLeft?1:0)-(keys.ArrowRight?1:0))*dt*1.9
  pitch=clamp(pitch+((keys.ArrowUp?1:0)-(keys.ArrowDown?1:0))*dt*1.25,-1.35,1.54)
 }

  if (voyage == null ? void 0 : voyage.active) {
    voyage.eye(dt);
    return;
  }
  if (festival.active) {
    cam.position.set(0.08, 1.57, -7.79);
    cam.rotation.set(pitch - (W > H ? 0.023 : 0.076), yaw + 0.197, 0, "YXZ");
    cam.updateMatrixWorld();
    return;
  }
  let a = mx + (keys.d ? 1 : 0) - (keys.a ? 1 : 0), b = -my + (keys.w ? 1 : 0) - (keys.s ? 1 : 0);
  if (contests.active || residents.crowd.down) a = b = 0;
  let h = yaw + 0.197, k = dt * 3.45 / Math.max(1, Math.hypot(a, b));
  let dx = k * (a * Math.cos(h) - b * Math.sin(h)), dz = k * (-b * Math.cos(h) - a * Math.sin(h));
  const moving = (dx || dz) && moveWalker(dx, dz);
  if (moving) bob += dt * 11;
  const terrainLevel = site.ground(px, pz + 6.65);
  if (!moving || Math.abs(terrainLevel - visualFloor) > 0.334) visualFloor = terrainLevel;
  else visualFloor += (terrainLevel - visualFloor) * (1 - Math.exp(-dt * 19));
  cam.position.set(px, visualFloor + 1.56 + 0.021 * Math.sin(bob), pz + 6.65);
  const jolt = effects.jolt(), body = hands.shoulder();
  const forward = 0.074 * body.reach - 0.039 * body.back, side = 0.041 * body.back - 0.026 * body.reach;
  cam.position.x += -forward * Math.sin(h) + side * Math.cos(h);
  cam.position.z += -forward * Math.cos(h) - side * Math.sin(h);
  const bend = delivery && !reaching ? deliveryDip() : 0, carrying = delivery && delivery.o.i >= 2 ? 1 : 0;
  cam.position.y += 0.019 * body.back - 0.035 * body.reach - (0.626 - 0.25 * carrying) * bend;
  cam.position.x -= Math.sin(h) * 0.178 * bend;
  cam.position.z -= Math.cos(h) * 0.178 * bend;
  explore.seatFrame(dt);
  cam.rotation.set(pitch - (W > H ? 0.023 : 0.076) + jolt.pitch + 0.012 * body.back - 0.018 * body.reach - (0.292 - 0.137 * carrying) * bend, h - 0.018 * body.back + 0.011 * body.reach, jolt.roll - 0.027 * body.back + 0.029 * body.reach, "YXZ");
  residents.crowd.camera(cam);
  cam.updateMatrixWorld();
}
const fx = group(scene, 0, 0, 0), red = new T.MeshStandardMaterial({ map: maps[8], roughness: 0.48, emissiveMap: maps[8], emissive: 11298883 }), trim = mat(14977820), fuse = mat(14404522);
const carton = new T.MeshStandardMaterial({ map: maps[9], emissive: 9799289, emissiveMap: maps[9], roughness: 0.39 });
const fireMat = basic(16757570), cone = new T.ConeGeometry(0.156, 0.49, 26);
function firecracker(p, x, y, z) {
  let c = group(p, x, y, z);
  rod(c, 0, 0, 0, 0.034, 0.172, red);
  for (let s of [-1, 1]) rod(c, 0, s * 0.063, 0, 0.035, 0.013, trim);
  rod(c, 0, 0.111, 0, 4e-3, 0.05, fuse).rotation.z = -0.3;
  return c;
}
const contact = new T.MeshBasicMaterial({ map: mist, color: 525314, transparent: true, opacity: 0.84, depthWrite: false });
function singleCracker(container, position, rotation) {
  const core = group(container, position.x, position.y, position.z);
  for (const part of hands.right.prop.children) {
    if (!part.isMesh) continue;
    const piece = part.clone();
    if (piece.geometry.type === "TubeGeometry") {
      piece.scale.y = 1;
      piece.position.y = 0;
    }
    piece.position.y -= 0.025;
    core.add(piece);
  }
  if (rotation) core.quaternion.copy(rotation);
  return core;
}
function model(i, x, z) {
  let m = group(fx, x, 0, z);
  if (!i) singleCracker(m, V(0, 0.014, 0)).rotation.z = Math.PI / 2;
  if (i === 1) {
    const wraps = [red, trim, trim, fuse].map((material) => new T.InstancedMesh(pole, material, 32));
    wraps.forEach((w) => {
      w.frustumCulled = false;
      m.add(w);
    });
    m.userData.centers = [];
    const prototype = firecracker(new T.Group(), 0, 0, 0);
    for (let j = 0; j < 32; j++) {
      prototype.position.set(0.12 * Math.sin(j * 0.21) + (j % 2 ? 0.058 : -0.058), 0.041, j * 0.093 - 1.47);
      prototype.rotation.set(0, j % 2 ? 0.47 : -0.47, Math.PI / 2, "YXZ");
      prototype.updateMatrixWorld(true);
      m.userData.centers.push(prototype.position.clone());
      wraps.forEach((w, k) => w.setMatrixAt(31 - j, prototype.children[k].matrixWorld));
    }
  }
  if (i === 1) {
    const cord = new T.InstancedMesh(pole, mat(8922650), 32);
    cord.frustumCulled = false;
    const pin = new T.Object3D();
    for (let j = 0; j < 32; j++) {
      const a = m.userData.centers[j].clone(), b = m.userData.centers[Math.min(j + 1, 31)].clone();
      a.y = b.y = 0.067;
      if (j === 31) b.z += 0.102;
      pin.position.copy(a).lerp(b, 0.5);
      pin.scale.set(89e-4, a.distanceTo(b) + 0.018, 89e-4);
      pin.quaternion.setFromUnitVectors(V(0, 1, 0), b.sub(a).normalize());
      pin.updateMatrix();
      cord.setMatrixAt(31 - j, pin.matrix);
    }
    m.add(cord);
  }
  if (i === 2) rod(m, 0, 0.39, 0, 0.011, 0.78, fuse);
  if (i === 3) {
    m.userData.tail = rod(m, 0, 0.505, 0, 5e-3, 0.071, fuse);
    mesh(m, cone, red, 0, 0.25, 0);
    for (let j = 0; j < 4; j++) rod(m, 0, 0.06 + j * 0.09, 0, 0.145 - j * 0.028, 0.024, trim);
  }
  if (festivalTube(i)) makeTube(m, i, true);
  else if (i >= 4) {
    if (fair(i)) fairBody(m, i);
    else if (i === 12) thunderBody(m);
    else if (i === 6 || i === 7) customBody(m, i);
    else cakeBody(m, i);
    m.userData.tail = rod(m, 0, fuseHeight(i) - 0.023, 0, 25e-4, 0.046, fuse);
  }
  let shadow = mesh(m, plane, contact, 0, 6e-3, 0);
  shadow.rotation.x = -Math.PI / 2;
  shadow.scale.set(!i ? 0.21 : i === 12 ? 0.21 : i === 1 ? 0.6 : festivalTube(i) ? 0.38 : 0.94, !i ? 0.078 : i === 12 ? 0.21 : i === 1 ? 4 : festivalTube(i) ? 0.38 : 0.73, 1);
  return m;
}
let paper = [], particles = [];
const effects = createEffects();
const hands = buildHands();
const festival = createFestival();
const { draw: drawFX, burst, puff, flower, hot, smokePool: pool } = effects;
function aim() {
  let a = cam.rotation.y;
  return V(-Math.sin(a), 0, -Math.cos(a));
}
const basins = [];
let tracking = null;
const steel = new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { bronze: { value: 0 }, flashPoint: { value: pulse.position }, flashPower: { value: 0 } }, vertexShader: "\n varying vec3 n,p;\n void main(){p=(modelMatrix*vec4(position,1.)).xyz;n=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}", fragmentShader: "\n varying vec3 n,p;uniform float bronze;uniform vec3 flashPoint;uniform float flashPower;\n void main(){\n vec3 eye=normalize(cameraPosition-p),N=normalize(n),r=reflect(-eye,N);\n float f=pow(1.-abs(dot(N,eye)),3.);\n vec3 c=mix(vec3(.064,.049,.041),vec3(.31,.39,.47),smoothstep(-.21,.19,r.y));\n c+=vec3(.7,.36,.14)*pow(max(0.,dot(r,normalize(vec3(-3.,3.,-2.)-p))),8.);\n c+=vec3(.7,.8,1.)*pow(max(dot(r,normalize(vec3(.54,.66,.45))),0.),19.);\n c+=.16*f+.025*sin(1100.*p.y)+vec3(1.,.38,.07)*flashPower/(1.+dot(p-flashPoint,p-flashPoint));\n gl_FragColor=vec4(c*mix(vec3(1.),vec3(1.68,.88,.43),bronze),1.);\n #include <colorspace_fragment>\n }" });
const profile = [[0.42, 0], [0.44, 7e-3], [0.45, 0.018], [0.435, 0.031], [0.41, 0.033], [0.362, 0.13], [0.351, 0.145], [0.327, 0.195], [0.302, 0.22], [0.276, 0.226], [0.26, 0.224], [0.254, 0.238], [0.236, 0.24], [0.227, 0.224], [8e-3, 0.224], [8e-3, 0.214], [0.258, 0.212], [0.304, 0.201], [0.325, 0.177], [0.408, 0.012], [0.42, 0]];
const bowlGeo = new T.LatheGeometry(profile.map((v) => new T.Vector2(...v)), 64);
function resetBasins() {
  if (tracking) {
    pitch = tracking.restore;
    yaw = tracking.startYaw;
  }
  tracking = null;
  for (const b of basins) {
    b.root.visible = b.shadow.visible = false;
    b.state = "free";
  }
}
function clang(b, gain) {
  const f = b.large ? 359 : 528;
  for (const [m, g2, d] of [[1, 0.093, 0.94], [1.62, 0.055, 0.74], [2.84, 0.037, 0.41], [4.16, 0.022, 0.27]]) play(g2 * gain, d, f * m, f * m * 0.997);
  play(0.098 * gain, 0.095, 4240);
}
function coverBasin(o, duration) {
  let b = basins.find((q) => q.state === "free");
  if (!b && basins.length >= 6) b = basins.filter((q) => q.state === "rest").sort((a, b2) => a.at - b2.at)[0];
  if (!b) {
    if (basins.length >= 6) return;
    const root = mesh(scene, bowlGeo, steel, 0, 0, 0);
    const shadow = mesh(scene, plane, contact, 0, 0.012, 0);
    shadow.rotation.x = -Math.PI / 2;
    b = { root, shadow };
    basins.push(b);
  }
  const p = wick(o), large = basinMode === 2;
  Object.assign(b, { viewRevision, large, level: o.baseY || 0, x: p.x, z: p.z, at: t + duration * 0.17, d: duration * 0.59, state: "cover", scale: large ? 1.18 : 0.74 });
  o.basin = b;
  b.root.rotation.set(0, 0, 0);
  b.root.scale.setScalar(b.scale);
  b.root.visible = b.shadow.visible = true;
  b.root.position.set(p.x, b.level + 0.68, p.z);
  b.shadow.position.set(p.x, b.level + 0.013, p.z);
}
function launchBasin(o) {
  var _a2;
  const b = o.basin;
  if (!b || !["cover", "ready"].includes(b.state)) return;
  b.state = "air";
  b.at = t;
  b.round = 0;
  b.speed = (b.large ? 17.6 : 22.4) * (o.i === 12 ? 1.32 : o.i === 1 ? 1.13 : 1);
  b.skill = (_a2 = o.accuracy) != null ? _a2 : 0;
  b.speed *= 1 + 0.29 * b.skill * b.skill;
  contests.takeoff(b);
  b.spin = (b.large ? 2 : 3) * Math.PI * 9.81 / b.speed;
  const dir = aim();
  b.dx = dir.x * 0.41;
  b.dz = dir.z * 0.41;
  panMotion.start(b);
  clang(b, 1.15);
  if (journal.follow && b.viewRevision === viewRevision && !tracking && !look && !festival.active && Math.hypot(b.x - px, b.z - pz - 6.65) < 3) {
    tracking = b;
    b.startYaw = yaw;
    b.restore = lookBeforePlacement != null ? lookBeforePlacement : -0.19;
    b.duration = 2 * b.speed / 9.81;
    glance = null;
  }
}
function moveBasins(dt) {
  steel.uniforms.bronze.value = journal.tier >= 3 ? 1 : 0;
  steel.uniforms.flashPower.value = pulse.intensity * 0.034;
  if (look || festival.active) tracking = null;
  for (const b of basins) {
    if (b.state === "rest" && t - b.at > 7) {
      b.state = "free";
      b.root.visible = b.shadow.visible = false;
    }
    if (b.state === "free" || b.state === "rest") continue;
    const age = t - b.at, p = b.root.position;
    if (b.state === "cover") {
      const k = ease(age / b.d);
      b.root.visible = age >= 0;
      p.y = b.level + 0.012 + 0.61 * (1 - k);
      b.root.rotation.z = 0.32 * (1 - k);
      if (k === 1) {
        b.state = "ready";
        clang(b, 0.4);
      }
    } else if (b.state === "air") {
      panMotion.step(b, dt);
      if (!b.round) contests.altitude(b, Math.max(0, b.center.y - b.level - 0.132 * b.scale), age);
      if (tracking === b && (mx || my || Object.values(keys).some(Boolean))) {
        tracking = null;
        glance = { at: t, from: pitch, to: b.restore, walking: true };
      }
      if (tracking === b) {
        glance = null;
        const target = Math.atan2(p.y + 0.16 - 1.56 - paths.roadHeight(px, pz + 6.65), Math.hypot(p.x - px, p.z - pz - 6.65)) + 0.06;
        const lead = ease((age - b.duration + 0.76) / 0.76);
        const dx = px - p.x, dz = pz + 6.65 - p.z;
        const delta = Math.atan2(dx, dz) - 0.197 - yaw;
        if (Math.hypot(dx, dz) > 0.38) yaw += clamp(Math.atan2(Math.sin(delta), Math.cos(delta)) * (1 - Math.exp(-dt * 6)), -dt * 1.35, dt * 1.35);
        const goal = b.round ? target : target * (1 - lead) + Math.min(0.03, target) * lead;
        pitch += clamp((goal - pitch) * (1 - Math.exp(-dt * 8)), -dt * 3.1, dt * 3.7);
        if (b.state === "rest") {
          tracking = null;
          glance = { at: t + 0.53, from: pitch, to: b.restore, fromYaw: yaw, toYaw: b.startYaw };
        }
      }
    }
    b.shadow.position.set(p.x, floorAt(p.x, p.z) + 0.013, p.z);
    b.shadow.scale.setScalar(1.75 * b.scale);
    b.shadow.visible = p.y < 4 && b.root.visible;
  }
}
function placeItem(i, x, z, auto = false, demo = false, dx = 0, alignment = cam.rotation.y) {
  cases.removeNear(x, z, 0.36);
  let o = { i, x, z, m: model(i, x, z), direction: aim(), baseY: paths.roadHeight(x, z) };
  reflectionDirty = true;
  o.m.position.y = o.baseY;
  if (fair(i) || skyCake(i) || festivalTube(i)) o.m.rotation.y = alignment;
  if (i === 1) {
    let a = demo ? -0.618 : alignment + Math.PI + dx * 0.275;
    o.m.rotation.y = a;
    o.m.userData.centers.forEach((point) => point.applyAxisAngle(V(0, 1, 0), a));
  }
  stock.push(o);
  if (auto) burn(o, demo);
  return o;
}
function mark() {
  count++;
  save("count", count);
}
function burn(o, demo = false) {
  if (o.on) return;
  if (o.relay) {
    o.chain.total++;
    journal.link(o.chain.total);
  }
  if (o.m.userData.tail) o.m.userData.tail.visible = false;
  o.on = true;
  if (!demo && !o.counted) mark();
  if (!demo && o.i !== 0) residents.hear(o.x, o.z, "blast", o.i);
  let { i, x, z, m } = o, baseY = o.baseY || 0;
  if (fair(i)) {
    beginFair(o);
    return;
  }
  if (i === 12) later(0.043, () => {
    launchBasin(o);
    burst(x, baseY + 0.113, z, 2.08);
    relay(x, baseY + 0.113, z, o);
    o.done = true;
  });
  if (i === 0) later(0.088, () => {
    launchBasin(o);
    if (!demo) residents.hear(x, z, "blast", 0);
    burst(x, baseY + 0.06, z, 1);
    relay(x, baseY + 0.06, z, o);
    o.done = true;
  });
  if (i === 1) {
    if (o.hanging) o.start = t;
    let delay = 0;
    for (let j = 0; j < 32; j++) {
      delay += strandBeat(j);
      later(delay, () => {
        if (j === 0 && !o.hanging) launchBasin(o);
        const part = m.userData.centers[j];
        for (let k = 0; k < 5; k++) m.children[k].count = 31 - j;
        const fire = o.hanging ? m.localToWorld(part.clone()) : V(x + part.x, baseY + 0.09, z + part.z);
        if (o.hanging) o.flared++;
        burst(fire.x, fire.y, fire.z, 0.55 + R(0.23), !!o.hanging);
        if (j === 0 || j === 31) relay(fire.x, fire.y, fire.z, o);
        if (j === 31) {
          o.done = true;
          if (o.hanging) {
            o.spent = t;
            o.m.visible = false;
          }
        }
      });
    }
  }
  if (i === 2 || i === 3) fountain(o);
  else if (i === 6) doubleReport(o);
  else if (i === 7) spinner(o);
  else if (skyCake(i)) fireCake(o);
  else if (festivalTube(i)) launchLaidTube(o);
}
const ease = (u) => {
  u = clamp(u, 0, 1);
  return u * u * (3 - 2 * u);
};
let reaching = null, glance = null, lookBeforePlacement = null;
function fuseHeight(i) {
  return fair(i) ? fair(i)[4] + 0.046 : i === 12 ? 0.266 : festivalTube(i) ? wickLevel(i) + 0.046 : [0.015, 0.062, 0.782, 0.533, 0.213, 0.213, 0.257, 0.127, 0.213, 0.201][i];
}
function wick(o) {
  if (o.bamboo && !o.i) return o.m.localToWorld(V(-0.135, 0.014, 0));
  if (festivalTube(o.i)) return o.m.localToWorld(V(wickOffset(o.i), fuseHeight(o.i), 0));
  const h = (o.baseY || 0) + fuseHeight(o.i);
  if (o.i === 1) {
    if (o.hanging) return o.m.localToWorld(o.m.userData.centers[0].clone());
    const end = o.m.userData.centers[0];
    return V(o.x + end.x, h, o.z + end.z);
  }
  return V(o.x - (o.i === 0 ? 0.074 : 0), h, o.z);
}
let delivery = null;
function settleDelivery() {
  if (!delivery) return;
  const { o, home, rotation } = delivery;
  o.m.position.copy(home);
  o.m.quaternion.copy(rotation);
  o.m.scale.set(1, 1, 1);
  o.m.children.at(-1).visible = !o.bamboo;
  delivery = null;
}
function deliveryDip() {
  if (!delivery) return 0;
  const a = t - delivery.at;
  return ease(a / 0.319) * (1 - ease((a - 0.409) / 0.321));
}
function lowerProp(o) {
  settleDelivery();
  const home = o.m.position.clone(), rotation = o.m.quaternion.clone();
  const start = hands.right.prop.localToWorld(V(0, 0.025, 0)).applyMatrix4(cam.matrixWorld);
  const tilt = cam.quaternion.clone().multiply(hands.right.prop.getWorldQuaternion(new T.Quaternion()));
  if (!arms) {
    play(0.036, 0.077, 1340);
    return;
  }
  const orientation = festivalTube(o.i) || o.i === 12 ? tilt : o.i === 0 ? tilt.multiply(new T.Quaternion().setFromAxisAngle(V(0, 0, 1), -Math.PI / 2)) : rotation.clone();
  if (festivalTube(o.i)) start.add(V(0, -tubeGrip(o.i) - 0.025, 0).applyQuaternion(tilt));
  else if (o.i === 12) start.add(V(0, -0.102, 0).applyQuaternion(tilt));
  else if (o.i === 0) start.y -= 0.014;
  else if (o.i === 2) start.copy(cam.localToWorld(V(0.204, -0.821, -0.566)));
  else if (o.i === 1) {
    start.y -= 0.12;
    start.z -= 0.052;
  } else start.addScaledVector(aim(), 0.111).y -= 0.19;
  delivery = { o, home, rotation, start, orientation, at: t, sound: false };
  o.m.children.at(-1).visible = false;
  o.m.position.copy(start);
  o.m.quaternion.copy(orientation);
}
function deliveryGrip() {
  if (!delivery) return null;
  const { o, start, home, orientation, rotation } = delivery, a = t - delivery.at;
  if (a >= 0.731) {
    settleDelivery();
    return null;
  }
  const k = ease(a / 0.437), f = 1 - ease((a - 0.5) / 0.219), s = Math.sin(Math.PI * k);
  o.m.position.copy(start).lerp(home, k);
  o.m.position.y += (o.i >= 2 ? 0.052 : 0.154) * s;
  o.m.quaternion.copy(orientation).slerp(rotation, k);
  if (o.i === 1) o.m.scale.z = 0.084 + 0.916 * ease((a - 0.133) / 0.365);
  if (o.i === 3) o.m.scale.setScalar(0.49 + 0.51 * ease(a / 0.439));
  o.m.children.at(-1).visible = !o.bamboo && k >= 0.966;
  if (k > 0.976 && !delivery.sound) {
    play(0.049, 0.082, 860);
    play(0.023, 0.121, 2940, 0, 0.016);
    delivery.sound = true;
  }
  const local = fair(o.i) ? V(0, fair(o.i)[4] * 0.42, 0) : festivalTube(o.i) ? V(0, tubeGrip(o.i), 0) : o.i === 0 ? V(0.025, 0.014, 0) : o.i === 1 ? V(0.06, 0.074, -1.34) : o.i === 2 ? V(0, 0.28, 0) : o.i === 3 ? V(0.046, 0.24, 0) : o.i === 12 ? V(0, 0.077, 0) : o.i === 6 ? V(0, 0.086, 0) : o.i === 7 ? V(0, 0.045, 0) : V(0.091, 0.173, 0.058);
  const anchor = cam.worldToLocal(o.m.localToWorld(local));
  const facing = (o.i === 0 ? V(-1, 0, 0) : V(0, 1, 0)).applyQuaternion(o.m.quaternion).applyQuaternion(cam.quaternion.clone().invert());
  const release = ease((a - 0.41) / 0.121);
  anchor.x += 0.062 * release;
  anchor.y += 0.092 * release;
  return { anchor, facing, f, release: 0.035 + (o.i > 2 ? 0.41 : 0) + 0.51 * release };
}
function action(place = false, strength = 0.45) {
  if (residents.crowd.down || (voyage == null ? void 0 : voyage.active)) return;
  if (place && delivery && t - delivery.at < 0.414) return;
  if (contests.active && place) return;
  if (item === 13 && place) {
    say("摔炮直接投，落地就响");
    return;
  }
  if (!ready || paused || festival.active || reaching) return;
  if (hands.hurt) return;
  if (liftView) liftView = null;
  if (festivalTube(item)) {
    if (!place) {
      hands.aimTube();
      return;
    }
    if (["point", "stream", "spent"].includes(hands.action.phase)) return;
  }
  if (!place && item !== 2) {
    hands.throwNow(strength);
    return;
  }
  if (!place && item === 2) {
    hands.wave();
    return;
  }
  if (item >= 33 && stock.filter((o2) => o2.i >= 33 && !o2.done).length >= 3) {
    say("大型烟花最多同时摆三件，先放完这一批");
    return;
  }
  if (stock.length >= 18 || events.length > 550) {
    say("先等这一批放完");
    return;
  }
  if (hands.action.queued || hands.action.phase === "touch") {
    say("稍等，正在点火");
    return;
  }
  const a = wares.target();
  const o = !basinMode && (a == null ? void 0 : a.tag) === "bamboo" && !a.broken && !a.load && (item === 0 || item === 6 || item === 12) ? wares.insert(a) : lay(item);
  if (!o) {
    say("换到旁边的空地再放");
    return;
  }
  const expires = lit ? hands.action.expires : 0;
  hands.stow();
  lowerProp(o);
  play(0.035, 0.13, 925);
  if (expires) {
    fuseTrail(o, Math.max(1e-3, expires - t));
    say("已放下 · 引线还在烧", 960);
  } else {
    if (o.bamboo) {
      const d = Math.hypot(px - o.x, pz + 6.65 - o.z);
      if (!look) glance = { at: t, duration: 0.547, from: pitch, to: -Math.atan2(cam.position.y - o.bamboo.crown + 0.034, d) + 0.047 };
      say("已放进竹筒，点火后看它裂开", 1530);
      return;
    }
    if (!look && pitch > -0.58) {
      lookBeforePlacement != null ? lookBeforePlacement : lookBeforePlacement = pitch;
      glance = { at: t, from: pitch };
    }
    if (o.bowl) {
      journal.frame();
      say("等指针到金区，再点扣盆点火", 1350);
      return;
    }
    say(o.links ? "已接上 · 点一处连放" : stock.length === 1 ? "低头瞄准 · 靠近金圈接着摆" : "再向旁边挪一点，金圈能连放", 1250);
  }
}
function fuseTrail(o, duration) {
  if (o.arming || o.on) return;
  o.revision = viewRevision;
  o.arming = true;
  if (!o.hanging && !o.bamboo && !o.relay && basinMode && (o.i <= 1 || o.i === 12) && duration > 0.25) coverBasin(o, duration);
  const q = wick(o), steps = Math.ceil(duration / 0.032);
  play(0.033, 0.42, 4900);
  for (let j = 0; j < steps; j++) later(j * 0.032, () => {
    if (o.done) return;
    let h = j / steps;
    const end = o.m.userData.tail;
    if (end) {
      const len = o.i === 3 ? 0.071 : 0.046;
      end.scale.y = len * (1 - h);
      end.position.y = fuseHeight(o.i) - len + end.scale.y * 0.5;
    }
    if ((delivery == null ? void 0 : delivery.o) === o && !o.bamboo && !festivalTube(o.i)) {
      const p = o.i === 1 ? o.m.userData.centers[0].clone().applyAxisAngle(V(0, 1, 0), -o.m.rotation.y) : V(o.i ? 0 : -0.074, fuseHeight(o.i), 0);
      q.copy(o.m.localToWorld(p));
    } else q.copy(wick(o));
    let x = q.x + (o.i === 0 && !o.bamboo ? 0.029 * h : 0), y = q.y - (o.bamboo && !o.i ? 0.049 * h : 0) - (o.i === 3 ? 0.071 * h : o.i >= 4 ? 0.046 * h : 0);
    for (let k = 0; k < 7; k++) particles.push({ x, y, z: q.z, u: R(1.15) - 0.575, v: 0.25 + R(1.46), w: R(1.1) - 0.55, c: hot, width: 4e-3, b: t, d: 0.051 + R(0.046) });
    if (j % 4 === 0) {
      puff(x, y, q.z, 0.2);
      pulse.position.set(x, y + 0.12, q.z);
      pulse.intensity = 0.058;
    }
  });
  later(duration, () => {
    o.arming = false;
    burn(o);
  });
}
function withinReach(o) {
  if (o.done || o.on || o.arming || o.relay) return false;
  const q = wick(o), v = V(q.x - px, 0, q.z - pz - 6.65);
  const d = v.length();
  if (o.hanging) {
    if (d < 0.223 || d > 1.351 || v.dot(aim()) < 0.655 * d || pitch > 0.448) return false;
    const ray = q.clone().sub(cam.position), span = ray.length();
    return site.landRay(cam.position, ray.normalize(), span, 0.014) >= span - 0.058;
  }
  if (o.bamboo) return !o.bamboo.broken && d < 1.799 && v.dot(aim()) > 0.55 * d && pitch < 0.41 && site.landRay(cam.position, q.clone().sub(cam.position).normalize(), q.distanceTo(cam.position), 0.018) >= q.distanceTo(cam.position) - 0.076;
  if (d < 0.26 || d > 1.79 || v.dot(aim()) < 0.6 * d || pitch > 0.41) return false;
  for (let j = 1; j < 9; j++) {
    if (!legal(px + v.x * j / 9, pz + 6.65 + v.z * j / 9, 0.117)) return false;
  }
  return true;
}
function startReach(items) {
  settleDelivery();
  const origin = V(px, paths.roadHeight(px, pz + 6.65) + 1.56, pz + 6.65), heading = aim();
  const points = items.filter(withinReach).map((o) => ({ o, q: wick(o) }));
  const score = (q2) => {
    const r = V(q2.x - origin.x, 0, q2.z - origin.z);
    return r.length() + 0.72 * (r.length() - r.dot(heading));
  };
  points.sort((a, b) => score(a.q) - score(b.q));
  if (!points.length) {
    say("靠近一点，面向引线再点火");
    return;
  }
  const q = points[0].q;
  const ray = q.clone().sub(origin);
  ray.y = 0;
  const d = ray.length();
  if (d > (points[0].o.bamboo ? 1.796 : 1.356)) {
    say("再向引线走近一步");
    return;
  }
  const together = points[0].o.i <= 1 || [6, 12].includes(points[0].o.i) ? [points[0]] : points.filter((p) => p.o.i > 1 && p.o.i !== 6 && p.o.i !== 12 && p.q.distanceTo(q) < 1.18);
  const to = q.clone().addScaledVector(ray.normalize(), -Math.min(0.73, d * 0.84));
  to.y = Math.min(origin.y - 0.1, q.y + 0.713);
  const target = cam.clone();
  target.position.copy(to);
  target.lookAt(q);
  target.rotateX(0.068);
  hands.cancel();
  glance = null;
  reaching = { at: t, q, items: linkOrder(points[0].o, together.map((p) => p.o)), toward: to, rotation: target.quaternion.clone(), contact: false, progress: 0, abort: 0 };
  play(0.013, 0.3, 585);
}
function reachFrame() {
  var _a2, _b, _c;
  if (glance && !reaching) {
    const s = (t - glance.at) / (glance.duration || 0.5);
    if (look || !glance.walking && (mx || my || Object.values(keys).some(Boolean))) {
      glance = lookBeforePlacement = null;
      return;
    }
    if (glance.fromYaw !== void 0) {
      const delta = glance.toYaw - glance.fromYaw;
      yaw = glance.fromYaw + Math.atan2(Math.sin(delta), Math.cos(delta)) * ease(s);
    }
    pitch = glance.from + (((_a2 = glance.to) != null ? _a2 : W > H ? -0.94 : -0.89) - glance.from) * ease(s);
    if (s >= 1) glance = null;
  }
  if (!reaching) return;
  const r = reaching, a = t - r.at;
  const moving = look || mx || my || Object.values(keys).some(Boolean);
  if (!r.abort && moving) {
    lookBeforePlacement = null;
    r.abort = t;
    r.factor = ease(a / 0.82) * (1 - ease((a - 1.07) / 0.82));
    r.stretch = r.progress;
  }
  const first = r.items[0];
  const grounded = r.items.length === 1 && first.i === 0;
  const closeup = !first.hanging && showLift && [1, 2, 3, 7].includes(first.i) && (!basinMode || first.i > 1) && !contests.active;
  if (r.contact && !r.abort && (grounded || closeup || lookBeforePlacement !== null)) {
    if (r.restoreFrom === void 0) r.restoreFrom = pitch;
    const height = first.bamboo ? cam.position.y - first.bamboo.crown + 0.116 : first.i === 3 ? 0.44 : first.i === 2 ? 0.94 : 1.37;
    const sight = grounded || closeup ? -Math.atan2(height, Math.hypot(r.q.x - px, r.q.z - 6.65 - pz)) + 0.06 : lookBeforePlacement;
    pitch = r.restoreFrom + (sight - r.restoreFrom) * ease((a - 1.15) / 0.72);
  }
  if (a > 1.89 || r.abort && t - r.abort > 0.32) {
    if (closeup && !r.abort && r.contact && !liftView) {
      const old = (_b = lookBeforePlacement != null ? lookBeforePlacement : r.restoreFrom) != null ? _b : pitch;
      liftView = { start: t, from: pitch, to: pitch, old, until: t + { 1: 5.5, 2: 8, 3: 9, 7: 7.45 }[first.i], revision: viewRevision };
    }
    if (grounded && !r.abort && r.contact) glance = { at: t + 0.6, from: pitch, to: lookBeforePlacement != null ? lookBeforePlacement : r.restoreFrom };
    lookBeforePlacement = null;
    reaching = null;
    reflectionDirty = true;
    return;
  }
  const relax = r.abort ? 1 - ease((t - r.abort) / 0.32) : 1;
  const u = r.abort ? r.factor * relax : ease(a / 0.82) * (1 - ease((a - 1.07) / 0.82));
  r.progress = r.abort ? r.stretch * relax : ease((a - 0.405) / 0.433) * (1 - ease((a - 1.015) / 0.435));
  const weight = u;
  cam.position.lerp(r.toward, weight);
  cam.quaternion.slerp(r.rotation, weight);
  cam.updateMatrixWorld();
  if (!r.abort && !r.contact && a >= 0.888) {
    r.contact = true;
    if (r.items.length > 1 && r.items[0].links && ((_c = r.items[1].links) == null ? void 0 : _c.has(r.items[0]))) {
      linkedFuses(r.items);
      return;
    }
    for (const o of r.items) {
      const end = wick(o), length = end.distanceTo(r.q), gap = length * 0.32;
      if (length < 0.015) {
        fuseTrail(o, o.i === 0 ? 1.025 : 0.823);
        continue;
      }
      o.arming = true;
      for (let j = 0; j <= 14; j++) later(gap * j / 14, () => {
        const u2 = j / 14, pos = r.q.clone().lerp(end, u2);
        pos.y = Math.max(0.041, pos.y - 0.076 * Math.sin(u2 * Math.PI));
        for (let k = 0; k < 4; k++) particles.push({ x: pos.x, y: pos.y, z: pos.z, u: R(0.98) - 0.49, v: 0.06 + R(0.88), w: R(0.52) - 0.26, b: t, c: hot, width: 0.014, d: 0.087 });
      });
      later(gap, () => {
        o.arming = false;
        fuseTrail(o, 0.823 - gap * 0.47);
      });
    }
  }
}
function bowlTarget() {
  let best = null, cost = Infinity;
  for (const o of stock) {
    if (o.i !== 0 && o.i !== 1 && o.i !== 12 || o.bamboo || o.hanging || o.on || o.arming || o.done || o.relay) continue;
    const p = wick(o), d = Math.hypot(px - p.x, pz + 6.65 - p.z);
    if (d > 1.356 || !withinReach(o)) continue;
    const rank = d + (o.bowl ? 0 : 3) + (o.i === item ? 0 : 1.4);
    if (rank < cost) {
      cost = rank;
      best = o;
    }
  }
  return best;
}
function ignite() {
  if (voyage == null ? void 0 : voyage.active) return;
  if (residents.crowd.down) return;
  if (contests.active) return;
  if (paused || !ready || festival.active || reaching || lit || hands.hurt || hands.action.queued || festivalTube(item) && hands.busy) return;
  if (liftView) liftView = null;
  if (basinMode) {
    if (tracking) {
      tracking = null;
      pitch = -0.27;
      glance = null;
      return;
    }
    if (basins.length >= 6 && !basins.some((b) => b.state === "free" || b.state === "rest")) {
      say("等一个铁盆落地");
      return;
    }
    const next = bowlTarget();
    if (!next) {
      if (stock.some((o) => o.bowl && !o.done && !o.on && !o.arming)) {
        say("走近摆好的炮，面朝它再扣盆");
        return;
      }
      action(true);
      return;
    }
    if (delivery && t - delivery.at < 0.42) return;
    journal.lock([next]);
    $("msg").style.opacity = 0;
    startReach([next]);
    return;
  }
  const waiting = stock.filter((o) => !o.on && !o.arming && !o.done);
  const front = waiting.filter(withinReach);
  const hanging = !journey.far && orchard.visibleString();
  if (!front.length && hanging && !hanging.done) {
    startReach([hanging]);
    return;
  }
  if (front.length) {
    journal.lock(front);
    $("msg").style.opacity = 0;
    startReach(front);
  } else if (item !== 2) {
    if (waiting.length) say("正在点手中的炮 · 地上的需靠近并面向引线", 1900);
    hands.startLight();
  } else hands.wave();
}
const crowns = [];
function liftWater(x, z, power2) {
  let q = crowns.find((c) => !c.visible);
  if (!q) {
    if (crowns.length >= 6) return;
    const geo = new T.PlaneGeometry(1, 1, 88, 12);
    const mat2 = new T.ShaderMaterial({
      transparent: true,
      side: T.DoubleSide,
      depthWrite: false,
      uniforms: { age: { value: 0 }, grain: { value: maps[2] } },
      vertexShader: "varying vec2 st;varying vec3 pos;\n   void main(){st=uv;pos=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: "varying vec2 st;varying vec3 pos;uniform sampler2D grain;uniform float age;\n   void main(){\n    vec3 n=normalize(cross(dFdx(pos),dFdy(pos)));\n    float a=texture2D(grain,fract(st*vec2(4.,1.3)-vec2(.0,age*.6))).r;\n    float b=texture2D(grain,fract(st*vec2(12.,3.)+a*.11)).g;\n    float h=st.y;\n    float foam=smoothstep(.42,.87,a*.51+b*.49+h*.46);\n    float edge=abs(dot(n,normalize(vec3(-.6,.8,.5))));\n    vec3 c=mix(vec3(.023,.062,.088),vec3(.54,.68,.73),foam*.71+edge*.26);\n    c+=vec3(.43,.31,.18)*pow(edge,9.);\n    float opacity=(.28+.35*foam)*(1.-smoothstep(.59,1.,h))*smoothstep(.04,.25,a+b*.43-age*.46-h*h*.41)*(1.-smoothstep(.48,1.,age));\n    c+=.12*foam*smoothstep(.52,.84,h)*b;\n    gl_FragColor=vec4(c,opacity);\n   }"
    });
    q = new T.Mesh(geo, mat2);
    q.frustumCulled = false;
    scene.add(q);
    crowns.push(q);
  }
  q.visible = true;
  q.position.set(x, -0.35, z);
  q.userData = { b: t, power: power2, seed: R(6) };
}
function sheetFrame() {
  for (const q of crowns) if (q.visible) {
    const { power: power2, b, seed } = q.userData, a = t - b, k = Math.sqrt(power2), u = a / (0.51 * k);
    if (u >= 1) {
      q.visible = false;
      continue;
    }
    q.material.uniforms.age.value = u;
    const buf = q.geometry.attributes.position;
    for (let j = 0; j <= 88; j++) {
      const angle = tau * j / 88, f = 0.58 + 0.17 * Math.sin(angle * 7 + seed) + 0.14 * Math.cos(angle * 13) + 0.12 * Math.sin(angle * 23 - seed);
      const tongue = Math.pow(0.5 + 0.5 * Math.sin(angle * 9 - seed + 1.3 * Math.sin(angle * 4)), 4);
      const h = 4 * u * (1 - u) * power2 * (0.16 + f * 0.63 + tongue * 0.57);
      const aCos = Math.cos(angle), aSin = Math.sin(angle), scale = k * (0.12 + 0.58 * u + 0.21 * f + 0.13 * Math.sin(angle * 4));
      for (let i = 0; i <= 12; i++) {
        const v = 1 - i / 12, rad = scale * (1 - 0.48 * v + (0.97 + 0.63 * u - 0.39 * tongue) * v * v * v * v) + k * 0.032 * Math.sin(16 * v + angle * 8);
        buf.setXYZ(i * 89 + j, rad * aCos + a * 0.14, v * h * (1 + 0.07 * Math.sin(v * 10 + angle * 9 - u * 15)), rad * aSin);
      }
    }
    buf.needsUpdate = true;
  }
}
function bubbleBed() {
  const hz = 24e3, b = new AudioBuffer({ numberOfChannels: 1, length: hz * 2, sampleRate: hz }), data = b.getChannelData(0);
  for (let j = 0; j < 1600; j++) {
    const at = Math.floor((0.035 + R(1.8)) * hz), f = 185 + 4700 * rand() ** 3;
    const amp = (7e-3 + R(0.033)) * Math.sin(Math.PI * at / data.length) ** 0.65;
    for (let i = 0; i < 1350; i++) {
      const u = i / hz;
      data[at + i] += amp * Math.sin(tau * f * u * (1 + u * 2.7)) * Math.exp(-u * (66 + f * 0.054)) * Math.min(1, i / 12);
    }
  }
  return b;
}
const bubbles = typeof AudioBuffer === "function" ? bubbleBed() : null;
function pondSound(power2, pan) {
  if (!sound || !ac || paused) return;
  const bus = fieldBus(), now = ac.currentTime, k = Math.sqrt(power2);
  function wash(start, d, f, end, amp, side) {
    const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g2 = ac.createGain(), p = ac.createStereoPanner();
    s.buffer = noise;
    s.loop = true;
    b.type = "lowpass";
    b.Q.value = 1.7;
    const at = now + start;
    b.frequency.setValueAtTime(f, at);
    b.frequency.exponentialRampToValueAtTime(end, at + d);
    g2.gain.setValueAtTime(1e-4, at);
    g2.gain.linearRampToValueAtTime(amp, at + Math.min(0.085, d * 0.08));
    g2.gain.setTargetAtTime(1e-4, at + Math.min(0.09, d * 0.11), d * 0.17);
    p.pan.value = clamp(side, -1, 1);
    s.connect(b).connect(g2).connect(p).connect(bus);
    s.start(at, R(0.75));
    s.stop(at + d);
  }
  if (bubbles) {
    const stream = ac.createBufferSource(), gain = ac.createGain();
    stream.buffer = bubbles;
    stream.playbackRate.value = 1.36 / k;
    gain.gain.value = 0.62 * power2;
    stream.connect(gain).connect(bus);
    stream.start(now + 0.08);
  }
  wash(0, 0.49 * k, 420, 68, 1.15 * k, pan);
  wash(0.16, 1.58 * k, 1740, 650, 0.21 * k, pan);
  wash(0.38 * k, 1.13 * k, 3100, 740, 0.126 * k, pan);
  play(0.19 * k, 0.31, 124 / k, 42, 0, pan);
  wash(0.048, 1.16 * k, 2650, 530, 0.32 * k, pan);
  for (let j = 0; j < Math.round(12 * power2); j++) {
    const at = (0.26 + R(1.08)) * k, f = 470 + R(1450);
    wash(at, 0.11 + R(0.39), 2400 + R(5e3), 380, 0.016 + R(0.039), pan + R(0.74) - 0.37);
    if (j % 3 === 0) play(0.014 + R(0.017), 0.061, f, f * 1.43, at, pan);
  }
}
const sprayPool = new T.InstancedMesh(new T.SphereGeometry(1, 6, 4), new T.MeshPhongMaterial({ color: 8499144, emissive: 1386296, specular: 14084863, shininess: 16, transparent: true, opacity: 0.48, depthWrite: false }), 1800);
sprayPool.count = 0;
sprayPool.frustumCulled = false;
scene.add(sprayPool);
const droplets = [], minnows = [], sprayTransform = new T.Object3D();
let wetIndex = 0;
const bankSpray = wetLanding();
const bankFish = makeBankFish();
function jumpFish(x, z, power2) {
  let fish = minnows.find((q) => !q.root.visible);
  if (!fish) {
    if (minnows.length >= 6) return;
    const root = group(scene, 0, 0, 0), tail = group(root, -0.11, 0, 0);
    oval(root, 0, 0, 0, 0.141, 0.055, 0.036, 11256251);
    oval(root, -8e-3, 0.027, 0, 0.117, 0.037, 0.033, 4744540);
    for (const s of [-1, 1]) {
      oval(root, 0.088, 0.015, s * 0.028, 0.011, 0.011, 6e-3, 1185562);
      oval(tail, -0.035, 0.023 * s, 0, 0.055, 0.019, 9e-3, 11634008).rotation.z = -s * 0.59;
    }
    for (const side of [-1, 1]) oval(root, 0.025, -0.017, side * 0.037, 0.038, 6e-3, 0.022, 10257501).rotation.z = 0.42;
    oval(root, -0.028, 0.055, 0, 0.045, 0.019, 5e-3, 5401705);
    fish = { root, tail };
    minnows.push(fish);
  }
  Object.assign(fish, { x, z, b: t, u: (rand() < 0.5 ? -1 : 1) * (1.1 + R(1.3)), v: 4.05 + power2 * 0.87 + R(1), w: -0.6 - R(0.7) });
  fish.root.visible = true;
}
function waterPop(x, z, power2, first) {
  splashPoints[nextSplash++ % 4].set(x, z, t, power2);
  liftWater(x, z, power2);
  reflectionDirty = true;
  const pan = V(x, -0.34, z).sub(cam.position).normalize().applyQuaternion(cam.quaternion.clone().invert()).x;
  pondSound(power2, pan);
  if (first) {
    evening.scare(x, z);
    punt.hit(x, -0.34, z, power2, true);
    if (!bankFish.blast(x, z, power2)) {
      if (rand() < 0.32 + 0.23 * power2) jumpFish(x, z, power2);
      if (power2 > 1.6 && rand() < 0.46) jumpFish(x + 0.26, z, power2);
    }
  }
  const speed = 5.65 * Math.sqrt(power2);
  for (let i = 0; i < 235 * power2 && droplets.length < 1800; i++) {
    const angle = R(tau), jet = i % 3 === 0, r = jet ? 0.24 + R(0.76) : 0.9 + R(2.25) * power2;
    let u = r * Math.cos(angle), w = r * Math.sin(angle), v = speed * (jet ? 0.65 + R(0.45) : 0.29 + R(0.54));
    if (i % 12 === 0 && z < -12) {
      const east = z > -21;
      const dx = (east ? 6.41 : 4.04) - x, dz = (east ? -14.28 : -26.43) - z;
      if (dx * dx + dz * dz < 16.9 * power2 && v > 4.05) {
        const rise2 = east ? 0.615 : 0.422;
        const duration = (v + Math.sqrt(v * v - 19.6 * rise2)) / 9.8;
        u = (dx + R(1.31) - 0.655) / duration;
        w = (dz + R(1.18) - 0.59) / duration;
      }
    }
    if (i % 8 === 0 && z > -10 - 4.3 * power2) {
      v = speed * (0.71 + R(0.31));
      w = (-8.95 - z + R(1.37) * power2) / (v * 0.19);
      u = R(2.9) - 1.45;
    }
    droplets.push({ x, z, u, v, w, b: t + R(0.115), r: 27e-4 + 0.014 * R(1) ** 1.61 * (jet ? 1.15 : 1) });
  }
}
function underWater(s) {
  const { x, z } = s.p, k = s.kind;
  if (k === 2) return;
  const delay = Math.max(0.08, s.expires - t);
  later(delay, () => {
    if (k === 13) return;
    const power2 = fair(k) ? k <= 16 ? 0.69 : 0.42 : k === 12 ? 2.28 : [0.81, 1.26, 0, 1.45, 2.12, 2.12, 1.16, 0.57, 2.05, 1.93][k];
    journal.stamp("water");
    waterPop(x, z, power2, true);
    if (k === 6) later(0.79, () => waterPop(x + 0.15, z - 0.16, 0.73, false));
    if (k === 1) for (let j = 1; j < 11; j++) later(j * 0.126, () => waterPop(x + R(0.74) - 0.37, z - R(0.45), 0.32 + R(0.26), false));
  });
}
function pondFrame() {
  var _a2;
  bankFish.frame();
  sheetFrame();
  let n = 0;
  for (let i = droplets.length - 1; i >= 0; i--) {
    const d = droplets[i], a = t - d.b;
    if (a < 0) continue;
    const drag = 41e-4 / d.r, travel = Math.log1p(a * drag) / drag;
    const x = d.x + travel * d.u, z = d.z + travel * d.w, y = ((_a2 = d.y) != null ? _a2 : -0.32) + a * (d.v - 4.9 * a), vy = d.v - 9.8 * a;
    const ground = vy < 0 ? floorAt(x, z) : -Infinity;
    if (vy < 0 && y <= ground) {
      if (z < -9.31 && ground >= 0 && rand() < 0.83) bankSpray.add(x, z, ground);
      if (z >= -9.31 && ground === 0 && rand() < 0.45)
        wetMarks[wetIndex++ % 12].set(x, z, t, 0.23 + R(0.53));
      droplets[i] = droplets[droplets.length - 1];
      droplets.pop();
      continue;
    }
    const q = sprayTransform;
    sprayVelocity.set(d.u / (1 + a * drag), vy, d.w / (1 + a * drag));
    q.position.set(x, y, z);
    q.scale.set(d.r, d.r * (1.05 + 0.285 * sprayVelocity.length()), d.r);
    q.quaternion.setFromUnitVectors(sprayUp, sprayVelocity.normalize());
    q.updateMatrix();
    sprayPool.setMatrixAt(n++, q.matrix);
  }
  bankSpray.frame();
  sprayPool.count = n;
  if (n) {
    const a = sprayPool.instanceMatrix;
    a.clearUpdateRanges();
    a.addUpdateRange(0, n * 16);
    a.needsUpdate = true;
  }
  for (const f of minnows) if (f.root.visible) {
    const a = t - f.b, y = -0.32 + a * (f.v - 4.9 * a);
    f.root.position.set(f.x + a * f.u, y, f.z + a * f.w);
    f.root.rotation.set(0.94 * Math.sin(a * 12), Math.atan2(-f.w, f.u) + 0.21 * Math.sin(a * 22), Math.atan2(f.v - 9.8 * a, Math.hypot(f.u, f.w)) + 0.14 * Math.sin(a * 19), "YXZ");
    f.tail.rotation.y = (0.52 + 0.38 * Math.cos(a * 7)) * Math.sin(27 * a + 0.5 * Math.sin(11 * a));
    if (y < -0.34) {
      f.root.visible = false;
      splashWater(f.root.position, 4);
    }
  }
}
const sprayUp = V(0, 1, 0), sprayVelocity = V();
let nextSplash = 0;
function splashWater(p, speed) {
  const amount = clamp(speed * 0.115, 0.54, 1.25);
  splashPoints[nextSplash++ % 4].set(p.x, p.z, t, 0.28);
  reflectionDirty = true;
  play(0.133, 0.154, 1370);
  play(0.049, 0.119, 368, 96);
  play(0.088, 0.43, 5300, 0, 0.044);
  for (let j = 0; j < 61 * amount && droplets.length < 1800; j++) {
    const a = R(tau), r = (0.28 + R(1.05)) * amount, cs = Math.cos(a), sn = Math.sin(a);
    droplets.push({ x: p.x + 0.038 * cs, z: p.z + 0.038 * sn, u: r * cs, v: (0.68 + R(2.58)) * amount, w: r * sn, b: t + R(0.049), r: 3e-3 + R(9e-3) });
  }
}
function tossVelocity(strength, bow) {
  const dir = aim(), side = V(1, 0, 0).applyQuaternion(cam.quaternion);
  const incline = clamp(pitch, -1.15, 1.23);
  const speed = 3.26 + strength * 6.68;
  dir.applyAxisAngle(V(0, 1, 0), 0.019 * bow);
  const elevation = clamp(0.28 + 0.065 * strength + incline * 0.86, -1.06, 1.46);
  const v = dir.multiplyScalar(speed * Math.cos(elevation));
  v.y = speed * Math.sin(elevation) + 0.54;
  v.addScaledVector(side, -0.104 + 0.04 * strength);
  if (mx || my || Object.values(keys).some(Boolean)) {
    v.addScaledVector(aim(), (-my + (keys.w ? 1 : 0) - (keys.s ? 1 : 0)) * 1.93);
    v.addScaledVector(side, (mx + (keys.d ? 1 : 0) - (keys.a ? 1 : 0)) * 1.93);
  }
  const kind = item;
  if (kind === 1 || kind === 3 || kind >= 4) v.multiplyScalar(kind === 6 ? 0.94 : kind === 7 ? 0.91 : kind === 1 ? 0.89 : 0.79);
  return v;
}
function tossRadius(kind) {
  if (fair(kind)) return fair(kind)[4] * 0.5;
  return kind === 12 ? 0.034 : kind ? kind === 1 ? 0.103 : kind === 3 ? 0.118 : kind === 6 ? 0.104 : kind === 7 ? 0.041 : kind === 9 ? 0.071 : 0.078 : 0.0125;
}
function safeRelease(p, kind) {
  const reach = p.clone().sub(cam.position), dist = reach.length();
  const gap = kind ? 0.119 : 0.038;
  const stop = site.landRay(cam.position, reach.normalize(), dist, gap);
  if (stop < dist - 1e-3) p.copy(cam.position).addScaledVector(reach, Math.max(0.02, stop - 0.061));
  return p;
}
function launch(strength, origin, rotation, expires) {
  const v = tossVelocity(strength, hands.action.bow), kind = item, p = safeRelease(origin.clone(), kind);
  pondAim(v, p, strength, kind);
  orchard.windowShot(p, v, kind);
  const m = kind ? flyingBundle(kind, p, rotation) : singleCracker(fx, p, rotation);
  residents.hear(p.x, p.z, "throw", kind, v);
  const axis = V(-1, 0.143 + R(0.23), 0.18 + R(0.34)).normalize().applyQuaternion(cam.quaternion);
  const shadow = mesh(fx, plane, contact, p.x, 8e-3, p.z);
  shadow.rotation.x = -Math.PI * 0.5;
  shadow.visible = false;
  shots.push({ trial: contests.shot(), revision: viewRevision, direction: aim(), kind, p, v, b: t, m, axis, spin: kind === 12 ? 6 + strength * 5 : kind ? 3.4 + strength * 3 : 10 + strength * 9.2, expires, shadow, landed: false, trail: 0, wire: m.children.find((o) => {
    var _a2;
    return ((_a2 = o.geometry) == null ? void 0 : _a2.type) === "TubeGeometry";
  }) });
  play(0.04, 0.205, 3830);
  mark();
}
function floorAt(x, z, below = Infinity) {
  const h = site.ground(x, z, null, below);
  if (h < -0.285 && z < -9.32) {
    const deck = punt.deck(x, z);
    if (Number.isFinite(deck)) return deck;
  }
  return h;
}
function solid(x, y, z, r = 0.022) {
  if (y < floorAt(x, z, y) + 9e-3 || site.hit(x, z, r, y - r * 0.52, y + r * 0.52)) return true;
  return y < 2.2 && (yard.blocks(x, z, 0.015, y) || residents.blocks(x, z, 0.025, y));
}
function flying(s, dt) {
  var _a2;
  const { p, v, m } = s;
  const steps = Math.max(1, Math.ceil(dt / 48e-4)), h = dt / steps;
  const radius = tossRadius(s.kind);
  const sideRadius = fair(s.kind) ? fair(s.kind)[5] : Math.max(0.024, radius * 0.82);
  for (let k = 0; k < steps && !s.landed; k++) {
    v.y -= 9.81 * h;
    v.multiplyScalar(1 - 0.055 * h);
    const wasFree = !solid(p.x, p.y, p.z, sideRadius);
    if (s.kind === 13 && wasFree && solid(p.x + v.x * h, p.y, p.z + v.z * h, sideRadius)) {
      s.snap = true;
      break;
    }
    if (wasFree && solid(p.x + v.x * h, p.y, p.z, sideRadius)) {
      v.x *= -0.37;
      s.spin *= -0.67;
    }
    if (wasFree && solid(p.x + v.x * h, p.y, p.z + v.z * h, sideRadius)) {
      v.z *= -0.37;
      s.spin *= -0.67;
    }
    journey.deflect(s, sideRadius, h);
    if (!journey.far) porchProps.deflect(s, sideRadius);
    if (s.snap) break;
    if (s.trial) contests.cross(s, h);
    if (Math.abs(p.x - orchard.WC.x) < 1.14) orchard.inWindow(s);
    const y0 = p.y;
    p.addScaledVector(v, h);
    if (v.y > 0 && p.y < 9.87) {
      const stop = site.vertical(p.x, p.z, sideRadius, y0 + sideRadius, p.y + sideRadius);
      if (Number.isFinite(stop)) {
        p.y = stop - sideRadius - 6e-3;
        v.y = -0.31 * v.y;
        v.x *= 0.79;
        v.z *= 0.79;
        s.spin *= -0.65;
        if (!s.overhead) {
          s.overhead = true;
          play(0.04, 0.055, 1920);
        }
      }
    }
    m.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(s.axis, s.spin * h));
    const up = V(0, 1, 0).applyQuaternion(m.quaternion);
    let floor = s.caught ? 0.047 : floorAt(p.x, p.z, y0);
    const depth = radius + (s.kind === 12 ? 0.085 * Math.abs(up.y) : s.kind ? 0 : 0.045 * Math.abs(up.y));
    if (!s.caught && v.y < 0) {
      const step = Math.max(site.vertical(p.x, p.z, sideRadius, y0 - depth + 0.036, p.y - depth - 6e-3), porchProps.vertical(p.x, p.z, sideRadius, y0 - depth + 0.036, p.y - depth - 6e-3));
      if (step > floor) floor = step;
    }
    let surface2 = floor + depth;
    if (p.y < surface2 && v.y < 0) {
      if (floor === -0.34) {
        splashWater(p, v.length());
        underWater(s);
        m.traverse((c) => {
          if (c.isInstancedMesh) c.dispose();
        });
        m.removeFromParent();
        s.shadow.removeFromParent();
        return false;
      }
      if (p.z < -11.9 && p.z > -16.9 && Number.isFinite(punt.deck(p.x, p.z))) {
        if (!s.onDeck) play(0.089, 0.09, 285, 132);
        s.onDeck = true;
        v.x *= 0.094;
        v.z *= 0.094;
        v.y *= 0.42;
      }
      if (s.caught) {
        p.y = surface2;
        v.set(0, 0, 0);
        s.landed = true;
      }
      if (s.kind === 13) {
        s.snap = true;
        p.y = surface2;
        break;
      }
      if (!s.touched) {
        s.touched = true;
        residents.hear(p.x, p.z, "land", s.kind);
      }
      if (v.y < -1.1) {
        const impact = clamp(-v.y * 0.122, 0.19, 1);
        play(0.054 * impact, 0.07, 1810 + R(1200));
        play(0.057 * impact, 0.091, 191 + R(86), 82);
        const normal = V(0, 1, 0);
        s.axis.lerp(normal.cross(v).normalize(), 0.21).normalize();
      }
      p.y = surface2;
      v.y *= s.kind ? -0.155 : -0.324;
      v.x *= s.kind ? 0.4 : 0.71;
      v.z *= s.kind ? 0.4 : 0.71;
      s.spin *= 0.58;
      if (v.y < 0.55) {
        up.y = 0;
        up.normalize();
        const alignment = s.kind && s.kind !== 12 ? new T.Quaternion().setFromAxisAngle(V(0, 1, 0), s.axis.y * 3) : new T.Quaternion().setFromUnitVectors(V(0, 1, 0), up);
        m.quaternion.slerp(alignment, 0.47);
        if (Math.hypot(v.x, v.z) < 0.42) m.quaternion.copy(alignment);
        p.y = floor + radius + 2e-4;
        if (Math.hypot(v.x, v.z) < 0.42) {
          s.landed = true;
          s.level = floor;
        }
      }
    }
  }
  if (s.onDeck && s.landed) {
    const surface2 = punt.deck(p.x, p.z);
    if (Number.isFinite(surface2)) {
      s.level = surface2;
      p.y = surface2 + radius;
    } else {
      s.level = void 0;
      s.landed = false;
      s.onDeck = false;
    }
  }
  if (s.kind === 13 && (s.snap || s.overhead || t > s.expires)) {
    m.removeFromParent();
    s.shadow.removeFromParent();
    snapPop(p, 0.32);
    return false;
  }
  m.position.copy(p);
  const bottom = (_a2 = s.level) != null ? _a2 : floorAt(p.x, p.z, p.y), gap = p.y - bottom;
  s.shadow.position.set(p.x, bottom + 5e-3, p.z);
  s.shadow.visible = gap < 0.34 && bottom > -0.33;
  s.shadow.scale.set(s.kind ? 0.48 : 0.19 - gap * 0.27, s.kind ? 0.31 : 0.089 - gap * 0.14, 1);
  if (s.kind === 13) return true;
  let remaining = clamp((s.expires - t) / hands.fuseTime, 0, 1);
  if (s.wire) {
    s.wire.scale.y = Math.max(0.01, remaining);
    s.wire.position.y = 0.071 * (1 - remaining) - 0.025;
  }
  const rig = m.userData;
  if (rig.wire) {
    rig.wire.scale.y = 0.046 * remaining;
    rig.wire.position.y = rig.fuel + 0.023 * remaining;
    rig.wick.position.y = rig.fuel + 0.046 * remaining;
  }
  let q = rig.wick ? rig.wick.position.clone() : V(0, 0.046 + 0.028 * remaining, 0);
  q.applyQuaternion(m.quaternion).add(p);
  if (journal.tier >= 2 && R(1) < dt * 42) particles.push({ x: q.x, y: q.y, z: q.z, u: 0, v: 0.28, w: 0, b: t, c: hot, width: 0.024, d: 0.29, small: true });
  s.trail += dt * 148;
  while (s.trail >= 1) {
    s.trail--;
    particles.push({ x: q.x, y: q.y, z: q.z, u: R(1.3) - 0.65, v: R(1.25), w: R(0.68) - 0.34, b: t, c: hot, width: 0.014, d: 0.115 });
  }
  if (R(1) < dt * 19) puff(q.x, q.y, q.z, 0.145);
  if (t >= s.expires) {
    if ((fair(s.kind) || skyCake(s.kind) || s.kind === 7 || s.kind === 6 || s.kind === 3) && gap > 0.17 && t < s.expires + 2) {
      s.trail = 0;
      return true;
    }
    m.removeFromParent();
    s.shadow.removeFromParent();
    if (s.kind === 12) {
      residents.hear(p.x, p.z, "blast", 12);
      burst(p.x, p.y, p.z, 2.08);
      relay(p.x, p.y, p.z, s);
    } else if (s.kind) openBundle(s);
    else {
      residents.hear(p.x, p.z, "blast", 0);
      burst(p.x, p.y, p.z, 1.1);
      relay(p.x, p.y, p.z, s);
    }
    return false;
  }
  return true;
}
function stepShots(dt) {
  const moving = shots;
  shots = [];
  for (const s of moving) if (advance(s)) shots.push(s);
  function advance(s) {
    let a = t - s.b;
    if (a === 0) return true;
    if (s.fairRun) return runFair(s, dt);
    if (s.tube) return flyPearl(s, dt);
    if (s.rocket || s.salute) return rise(s, a);
    const alive = flying(s, dt);
    if (!alive && s.trial) contests.finish(s);
    return alive;
  }
  stock = stock.filter((o) => {
    if (o.done && !o.empty) {
      o.m.traverse((c) => {
        if (c.isInstancedMesh) c.dispose();
      });
      o.m.removeFromParent();
    }
    ;
    return !o.done;
  });
}
function clearScene() {
  countryGames.reset();
  voyage == null ? void 0 : voyage.reset();
  hamletWest == null ? void 0 : hamletWest.reset();
  hushTubes();
  cancelSky();
  bankSpray.reset();
  bankFish.clear();
  cases.reset();
  explore.reset();
  yard.reset();
  resetBasins();
  residents.reset();
  orchard.reset();
  settleDelivery();
  reaching = glance = lookBeforePlacement = null;
  crowns.forEach((q) => q.visible = false);
  droplets.length = sprayPool.count = 0;
  wetMarks.forEach((q) => q.z = -99);
  minnows.forEach((f) => f.root.visible = false);
  evening.calm();
  splashPoints.forEach((q) => q.z = -100);
  hands.cancel();
  for (let s of smoke) effects.smokePool.push(s.o);
  fx.traverse((c) => {
    if (c.isInstancedMesh) c.dispose();
  });
  effects.reset();
  reflectionDirty = true;
  fx.clear();
  paper = [];
  particles = [];
  pulse.intensity = skyLight.intensity = 0;
}
function render(dt, present = true) {
  t += dt;
  contests.frame();
  moveBasins(dt);
  followSky();
  eye(dt);
  if (!festival.active) reachFrame();
  festival.frame(dt);
  if (events.length) {
    let keep = 0, todo = null;
    for (const e of events) if (e.at <= t) (todo != null ? todo : todo = []).push(e);
    else events[keep++] = e;
    events.length = keep;
    if (todo) for (const e of todo) e.fn();
  }
  stepShots(dt);
  if (!journey.far) {
    yard.frame(dt);
    orchard.frame(dt, present);
    farmLife.frame(dt, present);
    wares.frame(dt, present);
    if (present) {
      pondFrame();
      runoff.frame();
    }
  }
  breakyard.frame(dt, present);
  if (!festival.active && !voyage.active) hands.frame();
  residents.frame(dt, present);
  drawFX(dt, present);
  if (present) {
    if (!journey.far) {
      journal.frame();
      updateLane();
      explore.frame();
    }
    cases.frame();
  }
  journey.frame(dt, present);
  hamletWest.frame(dt, present);
  voyage.frame(dt, present);
  if (!present) return;
  paintWorld();
  g.clearRect(0, 0, W, H);
  if (festival.active) return;
  if (!voyage.active && !countryGames.active) hands.overlay();
  journey.field.overlay();
  residents.crowd.overlay();
  if (!journey.far) orchard.caption();
  if (!liftView) placementGuide();
  if (voyage.active) return;
  if (!liftView) {
    g.fillStyle = "white";
    g.beginPath();
    g.arc(W / 2, H / 2, 2.1, 0, tau);
    g.fill();
  }
  if (lit && item !== 2) {
    let k = clamp((hands.action.expires - t) / hands.fuseTime, 0, 1);
    g.lineCap = "round";
    g.lineWidth = 2;
    g.strokeStyle = k < 0.55 ? "#ff7552" : "#ffcc83";
    g.beginPath();
    g.arc(W / 2, H / 2, 10, -Math.PI / 2, k * tau - Math.PI / 2);
    g.stroke();
  }
  if (down !== null && item !== 2 && item < 33 && !festivalTube(item)) {
    if (t - down > 0.13) previewThrow();
    g.strokeStyle = "#ffba40";
    g.lineWidth = 3;
    g.beginPath();
    g.arc(W / 2, H / 2, 17, -Math.PI / 2, power() * tau - Math.PI / 2);
    g.stroke();
  }
}
const panMotion = basinPhysics();
const contests = createContests();
const yard = buildYard();
const porchProps = makePorchProps();
const runoff = makeRunoff();
const farmLife = makeFarmLife();
const journal = createJournal();
const explore = createExplore();
const cases = spentCartons();
journey = createJourney();
hamletWest.init();
voyage = makeVoyage();
const countryGames = makeCountryGames();
orchard.hang();
async function prepareVillage(){
 const hint=$('stageLine')
 const breathe=()=>new Promise(ok=>setTimeout(ok,0))
 bootLabel.textContent='正在准备村庄贴图…'
 let decoded=0
 const decode=async tx=>{
   const img=tx.image
   if(img.decode)try{await img.decode()}catch(e){if(!img.naturalWidth)throw e}
   else if(!img.complete)await new Promise((yes,no)=>{img.addEventListener('load',yes,{once:true});img.addEventListener('error',no,{once:true})})
   if(!img.naturalWidth)throw Error('texture')
   hint.textContent=(++decoded)+' / '+textures.length
 }
 const images=Promise.all(textures.map(decode))
 const warm=async()=>{
  if(!renderer.extensions.has('KHR_parallel_shader_compile')||!renderer.compileAsync)return
  const park=effects.prime()
  let job
  try{
   renderer.setRenderTarget(rt)
   job=renderer.compileAsync(scene,cam)
  }finally{renderer.setRenderTarget(null);park()}
  await Promise.race([job,new Promise(resolve=>setTimeout(resolve,5500))])
 }
 const compiled=warm().catch(()=>{})
 
 try{await Promise.all([images,breathe().then(()=>{try{prepareSounds()}catch(e){console.warn('音效暂不可用')}})])}
 catch(e){bootProblem('贴图未能加载，请重新进入。');return}
 bootLabel.textContent='正在准备光影…'
 hint.textContent='贴图就绪'
 await compiled
 for(const tx of textures)tx.needsUpdate=true
 for(const sources of [art,closeArt,detail,country,seasonArt,valleyArt,window.valleyTextures])sources.length=0
 bootLabel.textContent='正在点亮灯笼…'
 hint.textContent='准备第一帧画面'
 await breathe()
 if(lostView||welcome.classList.contains('problem'))return
 ready=true
 render(0)
 if(lostView)return
 window.valleyDone()
 welcome.remove()
 say(desktop?'WASD 移动 · 拖动看四周 · T 赶集路线':'点「赶集路线」找钓鱼、喂牛和套圈',3200)
 requestAnimationFrame(tick)
}
prepareVillage().catch(e=>{ready=false;console.error(e);bootProblem('村庄加载失败，请重新加载。')})
