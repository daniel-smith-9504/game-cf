/* ===========================================================
   Win10 · 壁纸（Canvas 程序化生成 + 缓存）
   NS.walls.list               [{ id, name }]
   NS.walls.url(id, W, H)      → Promise<dataURL>（内存 + IndexedDB 缓存，JPEG）
   NS.walls.canvas(id, W, H)   → canvas（同步绘制）
   NS.walls.avgColor(id)       → 主色（"从背景自动选取主题色"用）
   NS.walls.size(w, h)         → [W, H] 桌面/锁屏壁纸的绘制尺寸：宽至少 2560（按 dpr 放大，最大 3840），比例同屏幕
   生成器在 NS.wallGen[id] = (g, W, H) => {}；hero / heroLight 在 wall-hero.js，其余在 walls2.js
   =========================================================== */
(function () {
  'use strict';
  const NS = OSSim.ns.win10;
  NS.wallGen = NS.wallGen || {};

  const LIST = [
    { id: 'hero', name: 'Windows', accent: '#0078d7' },
    { id: 'heroLight', name: 'Windows (浅色)', accent: '#0063b1' },
    { id: 'lake', name: '湖光山色', accent: '#ca5010' },
    { id: 'coast', name: '海岸日落', accent: '#c239b3' },
    { id: 'aurora', name: '极光', accent: '#00b294' },
    { id: 'bloom', name: '鲜花', accent: '#e3008c' },
    { id: 'dunes', name: '沙丘', accent: '#ca5010' }
  ];

  const mem = Object.create(null);
  function canvas(id, W, H) {
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d');
    (NS.wallGen[id] || NS.wallGen.hero)(g, W, H);
    return c;
  }
  function url(id, W, H) {
    W = Math.max(64, Math.round(W)); H = Math.max(64, Math.round(H));
    const key = 'win10:wall:' + id + ':' + W + 'x' + H + ':v3';
    if (mem[key]) return mem[key];
    return (mem[key] = (async () => {
      try { const v = await OSSim.kv.get(key); if (v && typeof v === 'string') return v; } catch (e) {}
      await new Promise(r => setTimeout(r, 0));
      const d = canvas(id, W, H).toDataURL('image/jpeg', 0.9);
      try { OSSim.kv.set(key, d); } catch (e) {}
      return d;
    })());
  }
  function avgColor(id) {
    const c = canvas(id, 48, 30), d = c.getContext('2d').getImageData(0, 0, 48, 30).data;
    let best = null, bs = -1;
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i], g = d[i + 1], b = d[i + 2];
      const mx = Math.max(r, g, b), mn = Math.min(r, g, b), sat = mx ? (mx - mn) / mx : 0;
      const score = sat * 0.7 + (mx / 255) * 0.3 - (mx > 235 ? 0.4 : 0);
      if (score > bs) { bs = score; best = [r, g, b]; }
    }
    const k = Math.max(...best) > 200 ? 0.78 : 1;
    return '#' + best.map(v => Math.round(v * k).toString(16).padStart(2, '0')).join('');
  }
  function size(sw, sh) {
    sw = Math.max(320, sw || 1440); sh = Math.max(200, sh || 900);
    const W = Math.min(3840, Math.max(2560, Math.round(sw * Math.min(2, window.devicePixelRatio || 1))));
    return [W, Math.round(W * sh / sw)];
  }
  NS.walls = { list: LIST, url, canvas, avgColor, size };
})();
