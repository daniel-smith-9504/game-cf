/* ===========================================================
   Android · theme.js —— Material You 动态取色
   · 用 Google 官方 material-color-utilities（shared/vendor，Apache-2.0）
   · 壁纸 → 量化/打分取主色 → DynamicScheme（浅/深）→ CSS 变量 --android-*
   注意：vendor 里有几处 import 没写 .js 扩展名（如 '../dynamiccolor/dynamic_scheme'），
   浏览器直接 import() 会 404。这里自己 fetch 源码、把相对路径改写成 blob URL 再加载。
   =========================================================== */
(function () {
  'use strict';
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.android = OSSim.ns.android || {};

  const BASE = 'shared/vendor/material-color-utilities/';
  const NEED = {
    hct: 'hct/hct.js', str: 'utils/string_utils.js', cu: 'utils/color_utils.js',
    celebi: 'quantize/quantizer_celebi.js', score: 'score/score.js', tp: 'palettes/tonal_palette.js',
    tonal: 'scheme/scheme_tonal_spot.js', vibrant: 'scheme/scheme_vibrant.js', expressive: 'scheme/scheme_expressive.js',
    neutral: 'scheme/scheme_neutral.js', mono: 'scheme/scheme_monochrome.js', rainbow: 'scheme/scheme_rainbow.js',
    fruit: 'scheme/scheme_fruit_salad.js'
  };
  const SPEC_RE = /(\bfrom\s*|\bimport\s*\(?\s*)(['"])(\.{1,2}\/[^'"]+)\2/g;

  // 库加载结果只缓存这一份（纯库，不是运行状态）
  let libP = null;
  function loadLib() {
    if (libP) return libP;
    libP = (async () => {
      const cache = new Map();
      const load = url => {
        if (!/\.js$/.test(url)) url += '.js';
        if (cache.has(url)) return cache.get(url);
        const p = (async () => {
          const r = await fetch(url);
          if (!r.ok) throw new Error('MCU 加载失败 ' + url);
          let src = await r.text();
          const specs = new Set();
          src.replace(SPEC_RE, (m, a, q, s) => { specs.add(s); return m; });
          const map = {};
          for (const s of specs) map[s] = await load(new URL(s, url).href);
          src = src.replace(SPEC_RE, (m, a, q, s) => a + q + map[s] + q).replace(/\/\/# sourceMappingURL=.*$/m, '');
          return URL.createObjectURL(new Blob([src], { type: 'text/javascript' }));
        })();
        cache.set(url, p);
        return p;
      };
      const mods = {};
      for (const k of Object.keys(NEED)) mods[k] = await import(await load(OSSim.url(BASE + NEED[k])));
      const L = {
        Hct: mods.hct.Hct, hex: mods.str.hexFromArgb, argb: mods.str.argbFromHex, rgb: mods.cu.argbFromRgb,
        Celebi: mods.celebi.QuantizerCelebi, Score: mods.score.Score, TonalPalette: mods.tp.TonalPalette,
        schemes: {
          tonal: mods.tonal.SchemeTonalSpot, vibrant: mods.vibrant.SchemeVibrant, expressive: mods.expressive.SchemeExpressive,
          neutral: mods.neutral.SchemeNeutral, mono: mods.mono.SchemeMonochrome, rainbow: mods.rainbow.SchemeRainbow,
          fruit: mods.fruit.SchemeFruitSalad
        }
      };
      return L;
    })();
    libP.catch(() => { libP = null; });
    return libP;
  }

  const TOKENS = ['primary', 'onPrimary', 'primaryContainer', 'onPrimaryContainer', 'secondary', 'onSecondary', 'secondaryContainer',
    'onSecondaryContainer', 'tertiary', 'onTertiary', 'tertiaryContainer', 'onTertiaryContainer', 'error', 'onError', 'errorContainer',
    'onErrorContainer', 'background', 'onBackground', 'surface', 'onSurface', 'surfaceVariant', 'onSurfaceVariant', 'surfaceDim',
    'surfaceBright', 'surfaceContainerLowest', 'surfaceContainerLow', 'surfaceContainer', 'surfaceContainerHigh', 'surfaceContainerHighest',
    'outline', 'outlineVariant', 'inverseSurface', 'inverseOnSurface', 'inversePrimary', 'primaryFixed', 'primaryFixedDim', 'onPrimaryFixed',
    'onPrimaryFixedVariant', 'secondaryFixed', 'secondaryFixedDim', 'onSecondaryFixed', 'onSecondaryFixedVariant', 'tertiaryFixed',
    'tertiaryFixedDim', 'onTertiaryFixed', 'onTertiaryFixedVariant', 'scrim', 'shadow'];
  const kebab = s => s.replace(/[A-Z]/g, c => '-' + c.toLowerCase());

  function scheme(L, seed, variant, dark) {
    const C = L.schemes[variant] || L.schemes.tonal;
    return new C(L.Hct.fromInt(seed >>> 0), !!dark, 0, '2021');
  }

  /* 生成一套 CSS 变量（对象：'--android-primary' → '#xxxxxx'） */
  function vars(L, seed, variant, dark) {
    const s = scheme(L, seed, variant, dark);
    const o = {};
    TOKENS.forEach(t => { o['--android-' + kebab(t)] = L.hex(s[t]); });
    const P = s.primaryPalette, S = s.secondaryPalette, T = s.tertiaryPalette, N = s.neutralPalette, NV = s.neutralVariantPalette;
    [10, 20, 30, 40, 50, 60, 70, 80, 90, 95, 98].forEach(t => {
      o['--android-p' + t] = L.hex(P.tone(t)); o['--android-s' + t] = L.hex(S.tone(t));
      o['--android-t' + t] = L.hex(T.tone(t)); o['--android-n' + t] = L.hex(N.tone(t)); o['--android-nv' + t] = L.hex(NV.tone(t));
    });
    [4, 6, 12, 17, 22, 24, 87, 92, 94, 96].forEach(t => { o['--android-n' + t] = L.hex(N.tone(t)); });
    // 主题图标
    o['--android-ti-bg'] = dark ? L.hex(N.tone(20)) : L.hex(P.tone(90));
    o['--android-ti-fg'] = dark ? L.hex(P.tone(85)) : L.hex(P.tone(25));
    o['--android-seed'] = L.hex(seed);
    return o;
  }

  /* 小色块（壁纸和样式里的选项圆）：[上半, 左下, 右下] */
  function swatch(L, seed, variant) {
    const s = scheme(L, seed, variant, false);
    return [L.hex(s.primaryPalette.tone(variant === 'mono' ? 40 : 70)), L.hex(s.secondaryPalette.tone(80)), L.hex(s.tertiaryPalette.tone(70))];
  }

  /* 从像素取主色（Android 壁纸取色同款算法：Celebi 量化 + Score 打分） */
  function seedsFromPixels(L, data, desired) {
    const px = [];
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] < 255) continue;
      px.push(L.rgb(data[i], data[i + 1], data[i + 2]));
    }
    const q = L.Celebi.quantize(px, 128);
    return L.Score.score(q, { desired: desired || 4, fallbackColorARGB: 0xff4285f4, filter: true });
  }

  /* 把 SVG/图片 URL 栅格化成小图再取色 */
  async function seedsFromImage(L, url, desired) {
    const img = await OSSim.u.loadImage(url);
    const c = document.createElement('canvas');
    const w = 96, hgt = Math.round(96 * (img.naturalHeight || 2) / (img.naturalWidth || 1)) || 200;
    c.width = w; c.height = hgt;
    const g = c.getContext('2d');
    g.drawImage(img, 0, 0, w, hgt);
    return seedsFromPixels(L, g.getImageData(0, 0, w, hgt).data, desired);
  }

  /* 没加载出库时的兜底配色（M3 基线，蓝色） */
  const FALLBACK = {
    light: { primary: '#3d5f90', 'on-primary': '#ffffff', 'primary-container': '#d5e3ff', 'on-primary-container': '#001b3c', secondary: '#555f71', 'on-secondary': '#ffffff', 'secondary-container': '#d9e3f8', 'on-secondary-container': '#121c2b', tertiary: '#6e5676', 'on-tertiary': '#ffffff', 'tertiary-container': '#f8d8ff', 'on-tertiary-container': '#271430', error: '#ba1a1a', 'on-error': '#ffffff', 'error-container': '#ffdad6', 'on-error-container': '#410002', background: '#f9f9ff', 'on-background': '#191c20', surface: '#f9f9ff', 'on-surface': '#191c20', 'surface-variant': '#e0e2ec', 'on-surface-variant': '#43474e', 'surface-dim': '#d9d9e0', 'surface-bright': '#f9f9ff', 'surface-container-lowest': '#ffffff', 'surface-container-low': '#f3f3fa', 'surface-container': '#ededf4', 'surface-container-high': '#e7e8ee', 'surface-container-highest': '#e2e2e9', outline: '#74777f', 'outline-variant': '#c4c6cf', 'inverse-surface': '#2e3035', 'inverse-on-surface': '#f0f0f7', 'inverse-primary': '#a7c8ff', 'primary-fixed': '#d5e3ff', 'primary-fixed-dim': '#a7c8ff', 'on-primary-fixed': '#001b3c', 'on-primary-fixed-variant': '#224876', 'secondary-fixed': '#d9e3f8', 'secondary-fixed-dim': '#bdc7dc', 'tertiary-fixed': '#f8d8ff', 'tertiary-fixed-dim': '#dabde2', scrim: '#000000', shadow: '#000000', 'ti-bg': '#d5e3ff', 'ti-fg': '#0e3a68' },
    dark: { primary: '#a7c8ff', 'on-primary': '#03305f', 'primary-container': '#224876', 'on-primary-container': '#d5e3ff', secondary: '#bdc7dc', 'on-secondary': '#273141', 'secondary-container': '#3e4759', 'on-secondary-container': '#d9e3f8', tertiary: '#dabde2', 'on-tertiary': '#3d2846', 'tertiary-container': '#553f5d', 'on-tertiary-container': '#f8d8ff', error: '#ffb4ab', 'on-error': '#690005', 'error-container': '#93000a', 'on-error-container': '#ffdad6', background: '#111318', 'on-background': '#e2e2e9', surface: '#111318', 'on-surface': '#e2e2e9', 'surface-variant': '#43474e', 'on-surface-variant': '#c4c6cf', 'surface-dim': '#111318', 'surface-bright': '#37393e', 'surface-container-lowest': '#0c0e13', 'surface-container-low': '#191c20', 'surface-container': '#1d2024', 'surface-container-high': '#282a2f', 'surface-container-highest': '#33353a', outline: '#8e9099', 'outline-variant': '#43474e', 'inverse-surface': '#e2e2e9', 'inverse-on-surface': '#2e3035', 'inverse-primary': '#3d5f90', 'primary-fixed': '#d5e3ff', 'primary-fixed-dim': '#a7c8ff', 'on-primary-fixed': '#001b3c', 'on-primary-fixed-variant': '#224876', 'secondary-fixed': '#d9e3f8', 'secondary-fixed-dim': '#bdc7dc', 'tertiary-fixed': '#f8d8ff', 'tertiary-fixed-dim': '#dabde2', scrim: '#000000', shadow: '#000000', 'ti-bg': '#2e3035', 'ti-fg': '#d5e3ff' }
  };
  function fallbackVars(dark) {
    const f = FALLBACK[dark ? 'dark' : 'light'], o = {};
    Object.keys(f).forEach(k => { o['--android-' + k] = f[k]; });
    return o;
  }

  /* 预设「基本颜色」 */
  const BASIC = [
    { seed: '#4a7bd8', v: 'tonal', name: '蓝色' }, { seed: '#3d8a5a', v: 'tonal', name: '绿色' },
    { seed: '#8a5cc2', v: 'tonal', name: '紫色' }, { seed: '#b5577e', v: 'tonal', name: '粉色' },
    { seed: '#c06a2b', v: 'tonal', name: '橙色' }, { seed: '#2b8a8a', v: 'tonal', name: '青色' },
    { seed: '#8d6e4c', v: 'tonal', name: '棕色' }, { seed: '#6b7280', v: 'mono', name: '单色' }
  ];
  const VARIANT_NAMES = { tonal: '色调点缀', vibrant: '鲜艳', expressive: '富于表现力', neutral: '柔和', mono: '单色', rainbow: '彩虹', fruit: '缤纷' };

  NS.theme = { loadLib, vars, swatch, seedsFromPixels, seedsFromImage, fallbackVars, BASIC, VARIANT_NAMES };
})();
