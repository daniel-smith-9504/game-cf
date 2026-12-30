(() => {
  'use strict';

  // 画质档位决定贴图分辨率、模型密度和渲染密度。贴图与几何在场景创建时读取，
  // 像素比与阴影贴图可在运行中切换，因此改档后刷新页面才能完全生效。
  const levels = {
    ultralow: {
      label: '极低 · 流畅', pixelRatio: .64, budget: 280000, mobileRatio: .64, mobileBudget: 220000,
      shadow: 0, shadowBasic: true, atlas: 1024, maskScale: .5, meadow: 512,
      island: .36, anisotropy: 1, detail: 0, foliage: 0, coat: 0, shadeBlur: 1, shade: .75, crowd: .07,
      visibility: .78, cityRange: 94, cityDetail: 32, airportDetail: 0, cityDensity: .58,
      aa: false, post: false, shadows: false,
    },
    low: {
      label: '低', pixelRatio: 1, budget: 840000, mobileRatio: .85, mobileBudget: 480000,
      shadow: 512, shadowBasic: true, atlas: 1024, maskScale: .5, meadow: 768,
      island: .45, anisotropy: 1, detail: 0, foliage: 0, coat: 0, shadeBlur: 1, shade: .75, crowd: .18,
      visibility: .88, cityRange: 134, cityDetail: 52, airportDetail: 41, cityDensity: .72,
      aa: false, post: false, shadows: true,
    },
    medium: {
      label: '中', pixelRatio: 1.35, budget: 2200000, mobileRatio: 1.05, mobileBudget: 920000,
      shadow: 1024, atlas: 2048, maskScale: .5, meadow: 1024,
      island: .8, anisotropy: 4, detail: 1, foliage: 0, coat: .36, shadeBlur: 1.6, shade: 1, crowd: .55,
      visibility: 1, cityRange: 191, cityDetail: 84, airportDetail: 72, cityDensity: .88,
      aa: true, post: true, shadows: true,
    },
    high: {
      label: '高', pixelRatio: 2, budget: 6400000, mobileRatio: 1.35, mobileBudget: 1440000,
      shadow: 2048, atlas: 4096, maskScale: .5, meadow: 2048,
      island: 1.8, anisotropy: 16, detail: 1, foliage: 1, coat: .36, shadeBlur: 2.2, shade: 1, crowd: 1,
      visibility: 1.12, cityRange: 278, cityDetail: 120, airportDetail: 108, cityDensity: 1,
      aa: true, post: true, shadows: true,
    },
  };
  // 极高档增加地景细节和地景视距，屏幕分辨率与后期沿用高档。
  levels.ultrahigh = { ...levels.high, label: '极高 · 地图细节', visibility: 1.19,
    cityRange: 334, cityDetail: 147, airportDetail: 126 };
  const storageKey = 'airshow-quality';
  const mobile = () => Boolean(window.AirshowDevice?.isMobile?.());

  // 自动档先给保守值，等场景拿到真实显卡信息再定档。
  let capability = { tier: mobile() ? 'low' : 'medium', reason: 'pending', name: '', maxTexture: 4096, mobile: mobile() };
  let current = 'auto';
  try {
    const saved = localStorage.getItem(storageKey);
    if (saved && (saved === 'auto' || Object.hasOwn(levels, saved))) current = saved;
  } catch { /* 离线或隐私模式下本地存储不可用。 */ }

  const listeners = new Set();
  const clampTexture = value => Math.min(value, capability.maxTexture);
  const resolved = () => (current === 'auto' ? capability.tier : current);

  window.AirshowQuality = {
    levels,
    get level() { return current; },
    get tier() { return resolved(); },
    get renderTier() { return resolved() === 'ultrahigh' ? 'high' : resolved(); },
    get auto() { return current === 'auto'; },
    get capability() { return capability; },
    // 手机自动档从低档起步，桌面仍结合已知的显卡型号与内存定档。
    detect(gl) {
      const isMobile = mobile() || (typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches
        && Math.min(screen.width || 0, screen.height || 0) < 900);
      const memory = Number(navigator.deviceMemory) || 0;
      const cores = Number(navigator.hardwareConcurrency) || 0;
      let name = '';
      try {
        const info = gl.getExtension('WEBGL_debug_renderer_info');
        name = String(info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER) || '');
      } catch { /* 拿不到型号时按保守档处理。 */ }
      const software = /swiftshader|llvmpipe|software|basic render/i.test(name);
      const generic = !name || /^(?:webkit |mozilla )?webgl(?: \d(?:\.\d)?)?$|^apple gpu$/i.test(name);
      const integrated = /intel|mali|adreno|powervr|videocore|apple [am]\d/i.test(name) && !/arc|iris\(r\) xe/i.test(name);
      let tier = 'high';
      let reason = 'desktop';
      if (software) { tier = 'low'; reason = 'software'; }
      else if (isMobile) { tier = memory > 0 && memory <= 3 ? 'ultralow' : 'low'; reason = 'mobile'; }
      else if (generic) { tier = 'medium'; reason = 'unknown-gpu'; }
      else if (integrated) { tier = 'medium'; reason = 'integrated'; }
      else if (memory && memory <= 4) { tier = 'medium'; reason = 'memory'; }
      let maxTexture = 4096;
      try { maxTexture = gl.getParameter(gl.MAX_TEXTURE_SIZE) || 4096; } catch { /* 保持保守值。 */ }
      capability = { tier, reason, name, maxTexture, mobile: isMobile, memory, cores };
      listeners.forEach(listener => listener(levels[resolved()], resolved()));
      return capability;
    },
    get settings() {
      const base = levels[resolved()];
      return { ...base, atlas: clampTexture(base.atlas), meadow: clampTexture(base.meadow) };
    },
    // 抗锯齿和绘图缓冲必须在创建渲染器前定下来，所以先用一次性上下文探一次显卡。
    probe() {
      if (capability.reason !== 'pending') return capability;
      let gl = null;
      try {
        const canvas = document.createElement('canvas');
        gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
        if (gl) this.detect(gl);
      } catch { /* 拿不到上下文时保持保守档。 */ }
      finally {
        try { gl?.getExtension('WEBGL_lose_context')?.loseContext(); } catch { /* 忽略释放失败。 */ }
      }
      return capability;
    },
    set(level) {
      if (level !== 'auto' && !Object.hasOwn(levels, level)) return current;
      if (level === current) return current;
      current = level;
      try { localStorage.setItem(storageKey, level); } catch { /* 仅本次页面生效。 */ }
      listeners.forEach(listener => listener(levels[resolved()], resolved()));
      return current;
    },
    // 画质档位设定基础预算；飞行时的短期降载由场景处理，不写入用户偏好。
    onChange(listener) { listeners.add(listener); return () => listeners.delete(listener); },
  };

  // 烘焙阴影与近景细节共用同一处着色器注入。阴影遮罩在贴图空间里，
  // 强度由天气驱动；细节层按视距淡出，低空掠地时地表不再发糊。
  const sunUniforms = { value: 1 };
  const attached = new Set();

  window.AirshowShade = {
    // 投影方向取自主光方位。高度每增加一个单位，地面投影在 XZ 上偏移的量。
    project(height) {
      const length = Math.hypot(0.92, 0.29, 0.27);
      const scale = height * 0.55 / (0.29 / length);
      return [-0.92 / length * scale, -0.27 / length * scale];
    },
    attach(material, { mask, tint = [0.40, 0.46, 0.56], detail = null, detailScale = [1, 1], detailRange = [40, 220],
      detailStrength = 0.5, key = 'shade' } = {}) {
      const uniforms = {
        shadeMask: { value: mask },
        shadeTint: { value: new THREE.Vector3(...tint) },
        shadeStrength: { value: 1 },
        detailMap: { value: detail },
        detailScale: { value: new THREE.Vector2(...detailScale) },
        detailRange: { value: new THREE.Vector2(...detailRange) },
        detailStrength: { value: detail ? detailStrength : 0 },
      };
      const previous = material.onBeforeCompile;
      material.onBeforeCompile = (shader, renderer) => {
        previous?.call(material, shader, renderer);
        Object.assign(shader.uniforms, uniforms);
        shader.fragmentShader = shader.fragmentShader
          .replace('#include <common>', `#include <common>
            uniform sampler2D shadeMask;
            uniform vec3 shadeTint;
            uniform float shadeStrength;
            uniform sampler2D detailMap;
            uniform vec2 detailScale, detailRange;
            uniform float detailStrength;`)
          .replace('#include <map_fragment>', `#include <map_fragment>
            #ifdef USE_MAP
              float bakedShade = texture2D(shadeMask, vMapUv).r * shadeStrength;
              diffuseColor.rgb *= mix(vec3(1.0), shadeTint, bakedShade);
              if (detailStrength > 0.0) {
                float detailFade = 1.0 - smoothstep(detailRange.x, detailRange.y, length(vViewPosition));
                if (detailFade > .004) {
                  float detailTone = dot(texture2D(detailMap, vMapUv * detailScale).rgb, vec3(0.3333));
                  diffuseColor.rgb *= 1.0 + (detailTone - 0.46) * detailStrength * detailFade * 2.0;
                }
              }
            #endif`);
      };
      material.customProgramCacheKey = () => key + (detail ? '-detail' : '');
      material.needsUpdate = true;
      attached.add(uniforms);
      return {
        uniforms,
        setStrength(value) { uniforms.shadeStrength.value = value; },
        setDetail(value) { uniforms.detailStrength.value = detail ? value : 0; },
      };
    },
    // 天气切换时统一调整全部烘焙阴影的浓度。
    setSun(value) { sunUniforms.value = value; attached.forEach(uniforms => { uniforms.shadeStrength.value = value; }); },
    // 低档设备直接关掉近景细节层，省一次贴图采样。
    setDetail(value) { attached.forEach(uniforms => { uniforms.detailStrength.value = uniforms.detailMap.value ? value : 0; }); },
    get sun() { return sunUniforms.value; },
  };
})();
