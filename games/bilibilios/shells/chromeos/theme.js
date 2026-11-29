/* ===========================================================
   ChromeOS · theme.js —— Material You 动态取色（壁纸 → 整套 M3 配色）
   · 库：shared/vendor/material-color-utilities（Apache-2.0），直接 import() 其 index.js
   · 壁纸栅格化 → Celebi 量化 + Score 打分取主色 → DynamicScheme（浅/深）→ CSS 变量 --cr-*
   · 只放纯函数和库缓存；运行状态在 shell.js 的 mount 闭包里
   =========================================================== */
(function () {
  'use strict';
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.chromeos = OSSim.ns.chromeos || {};

  let libP = null;
  function loadLib() {
    if (libP) return libP;
    libP = import(OSSim.url('shared/vendor/material-color-utilities/index.js')).then(m => ({
      Hct: m.Hct, hex: m.hexFromArgb, argb: m.argbFromHex, rgb: m.argbFromRgb,
      Celebi: m.QuantizerCelebi, Score: m.Score,
      schemes: { tonal: m.SchemeTonalSpot, vibrant: m.SchemeVibrant, expressive: m.SchemeExpressive, neutral: m.SchemeNeutral, content: m.SchemeContent }
    }));
    libP.catch(() => { libP = null; });
    return libP;
  }

  const TOKENS = ['primary', 'onPrimary', 'primaryContainer', 'onPrimaryContainer', 'secondary', 'onSecondary', 'secondaryContainer',
    'onSecondaryContainer', 'tertiary', 'onTertiary', 'tertiaryContainer', 'onTertiaryContainer', 'error', 'onError', 'errorContainer',
    'onErrorContainer', 'background', 'onBackground', 'surface', 'onSurface', 'surfaceVariant', 'onSurfaceVariant', 'surfaceDim',
    'surfaceBright', 'surfaceContainerLowest', 'surfaceContainerLow', 'surfaceContainer', 'surfaceContainerHigh', 'surfaceContainerHighest',
    'outline', 'outlineVariant', 'inverseSurface', 'inverseOnSurface', 'inversePrimary', 'scrim', 'shadow'];
  const kebab = s => s.replace(/[A-Z]/g, c => '-' + c.toLowerCase());
  const VARIANTS = { tonal: '色调点缀', neutral: '中性', vibrant: '鲜艳', expressive: '富有表现力' };

  function scheme(L, seed, variant, dark) {
    const C = L.schemes[variant] || L.schemes.tonal;
    return new C(L.Hct.fromInt(seed >>> 0), !!dark, 0);
  }
  function hexToRgb(hx) { const n = parseInt(hx.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255].join(','); }

  /* 一整套 CSS 变量：--cr-primary …；另附 *-rgb 方便半透明（shelf、气泡的毛玻璃） */
  function vars(L, seed, variant, dark) {
    const s = scheme(L, seed, variant, dark);
    const o = {};
    TOKENS.forEach(t => { o['--cr-' + kebab(t)] = L.hex(s[t]); });
    const P = s.primaryPalette, N = s.neutralPalette, NV = s.neutralVariantPalette, T = s.tertiaryPalette, S2 = s.secondaryPalette;
    [10, 20, 30, 40, 50, 60, 70, 80, 90, 95].forEach(t => {
      o['--cr-p' + t] = L.hex(P.tone(t)); o['--cr-n' + t] = L.hex(N.tone(t)); o['--cr-nv' + t] = L.hex(NV.tone(t));
      o['--cr-t' + t] = L.hex(T.tone(t)); o['--cr-s' + t] = L.hex(S2.tone(t));
    });
    // ChromeOS 系统界面专用：文件架/气泡底色（带透明度用 rgb）
    o['--cr-shelf-rgb'] = hexToRgb(L.hex(dark ? N.tone(10) : N.tone(95)));
    o['--cr-bubble-rgb'] = hexToRgb(L.hex(dark ? N.tone(12) : N.tone(96)));
    o['--cr-tile'] = L.hex(dark ? NV.tone(25) : S2.tone(90));
    o['--cr-on-tile'] = L.hex(dark ? N.tone(90) : N.tone(10));
    o['--cr-tile-on'] = L.hex(dark ? P.tone(80) : P.tone(40));
    o['--cr-on-tile-on'] = L.hex(dark ? P.tone(20) : P.tone(100));
    o['--cr-app-base'] = L.hex(dark ? N.tone(6) : N.tone(98));
    o['--cr-header'] = L.hex(dark ? N.tone(12) : P.tone(95));
    o['--cr-header-inactive'] = L.hex(dark ? N.tone(10) : N.tone(94));
    o['--cr-highlight'] = L.hex(dark ? P.tone(30) : P.tone(90));
    o['--cr-primary-rgb'] = hexToRgb(L.hex(s.primary));
    o['--cr-on-surface-rgb'] = hexToRgb(L.hex(s.onSurface));
    o['--cr-seed'] = L.hex(seed);
    return o;
  }

  /* 色块（壁纸和样式里的配色选项）：[主色, 次色, 第三色] */
  function swatch(L, seed, variant) {
    const s = scheme(L, seed, variant, false);
    return [L.hex(s.primaryPalette.tone(variant === 'neutral' ? 50 : 60)), L.hex(s.secondaryPalette.tone(80)), L.hex(s.tertiaryPalette.tone(70))];
  }

  function seedsFromPixels(L, data, desired) {
    const px = [];
    for (let i = 0; i < data.length; i += 4) { if (data[i + 3] < 250) continue; px.push(L.rgb(data[i], data[i + 1], data[i + 2])); }
    const q = L.Celebi.quantize(px, 128);
    return L.Score.score(q, { desired: desired || 4, fallbackColorARGB: 0xff4f6bb0, filter: true });
  }
  async function seedsFromImage(L, url, desired) {
    const img = await OSSim.u.loadImage(url);
    const c = document.createElement('canvas');
    const w = 112, hh = Math.max(40, Math.round(112 * (img.naturalHeight || 63) / (img.naturalWidth || 112)));
    c.width = w; c.height = hh;
    const g = c.getContext('2d');
    g.drawImage(img, 0, 0, w, hh);
    return seedsFromPixels(L, g.getImageData(0, 0, w, hh).data, desired);
  }

  /* 库加载失败时的兜底（M3 基线蓝） */
  const FB = {
    light: { primary: '#3e5f90', 'on-primary': '#ffffff', 'primary-container': '#d6e3ff', 'on-primary-container': '#001b3d', secondary: '#565f71', 'on-secondary': '#ffffff', 'secondary-container': '#dae2f9', 'on-secondary-container': '#131c2b', tertiary: '#705575', 'on-tertiary': '#ffffff', 'tertiary-container': '#fad8fd', 'on-tertiary-container': '#28132e', error: '#ba1a1a', 'on-error': '#ffffff', 'error-container': '#ffdad6', 'on-error-container': '#410002', background: '#f9f9ff', 'on-background': '#191c20', surface: '#f9f9ff', 'on-surface': '#191c20', 'surface-variant': '#e0e2ec', 'on-surface-variant': '#44474e', 'surface-dim': '#d9d9e0', 'surface-bright': '#f9f9ff', 'surface-container-lowest': '#ffffff', 'surface-container-low': '#f3f3fa', 'surface-container': '#ededf4', 'surface-container-high': '#e7e8ee', 'surface-container-highest': '#e2e2e9', outline: '#74777f', 'outline-variant': '#c4c6d0', 'inverse-surface': '#2e3036', 'inverse-on-surface': '#f0f0f7', 'inverse-primary': '#a8c8ff', scrim: '#000000', shadow: '#000000' },
    dark: { primary: '#a8c8ff', 'on-primary': '#05305f', 'primary-container': '#254777', 'on-primary-container': '#d6e3ff', secondary: '#bec6dc', 'on-secondary': '#283141', 'secondary-container': '#3e4759', 'on-secondary-container': '#dae2f9', tertiary: '#ddbce0', 'on-tertiary': '#3f2844', 'tertiary-container': '#573e5c', 'on-tertiary-container': '#fad8fd', error: '#ffb4ab', 'on-error': '#690005', 'error-container': '#93000a', 'on-error-container': '#ffdad6', background: '#111318', 'on-background': '#e2e2e9', surface: '#111318', 'on-surface': '#e2e2e9', 'surface-variant': '#44474e', 'on-surface-variant': '#c4c6d0', 'surface-dim': '#111318', 'surface-bright': '#37393e', 'surface-container-lowest': '#0c0e13', 'surface-container-low': '#191c20', 'surface-container': '#1d2024', 'surface-container-high': '#282a2f', 'surface-container-highest': '#33353a', outline: '#8e9099', 'outline-variant': '#44474e', 'inverse-surface': '#e2e2e9', 'inverse-on-surface': '#2e3036', 'inverse-primary': '#3e5f90', scrim: '#000000', shadow: '#000000' }
  };
  function fallbackVars(dark) {
    const f = FB[dark ? 'dark' : 'light'], o = {};
    Object.keys(f).forEach(k => { o['--cr-' + k] = f[k]; });
    Object.assign(o, dark ? {
      '--cr-shelf-rgb': '25,28,32', '--cr-bubble-rgb': '29,32,36', '--cr-tile': '#3e4759', '--cr-on-tile': '#e2e2e9', '--cr-tile-on': '#a8c8ff', '--cr-on-tile-on': '#05305f',
      '--cr-app-base': '#111318', '--cr-header': '#1d2024', '--cr-header-inactive': '#191c20', '--cr-highlight': '#254777', '--cr-primary-rgb': '168,200,255', '--cr-on-surface-rgb': '226,226,233'
    } : {
      '--cr-shelf-rgb': '237,237,244', '--cr-bubble-rgb': '243,243,250', '--cr-tile': '#dae2f9', '--cr-on-tile': '#191c20', '--cr-tile-on': '#3e5f90', '--cr-on-tile-on': '#ffffff',
      '--cr-app-base': '#f9f9ff', '--cr-header': '#eef0fa', '--cr-header-inactive': '#ededf4', '--cr-highlight': '#d6e3ff', '--cr-primary-rgb': '62,95,144', '--cr-on-surface-rgb': '25,28,32'
    });
    ['p', 'n', 'nv', 't', 's'].forEach(p => [10, 20, 30, 40, 50, 60, 70, 80, 90, 95].forEach(t => { o['--cr-' + p + t] = o['--cr-' + p + t] || (t > 50 ? (dark ? '#c4c6d0' : '#dfe2eb') : (dark ? '#44474e' : '#5c5f66')); }));
    return o;
  }

  /* 预设「基本颜色」（不跟随壁纸时） */
  const BASIC = [
    { seed: '#4f6bb0', name: '蓝色' }, { seed: '#3f7d58', name: '绿色' }, { seed: '#7d5ab0', name: '紫色' }, { seed: '#b0577a', name: '粉色' },
    { seed: '#b5651d', name: '橙色' }, { seed: '#2d7d82', name: '青色' }, { seed: '#8a6d3b', name: '金色' }, { seed: '#6b6f78', name: '灰色' }
  ];

  NS.theme = { loadLib, vars, swatch, seedsFromImage, seedsFromPixels, fallbackVars, BASIC, VARIANTS };
})();
