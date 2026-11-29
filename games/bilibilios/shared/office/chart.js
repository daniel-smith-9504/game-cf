/* ===========================================================
   OSSim 共享办公引擎 · 图表（SVG）：柱状 / 条形 / 折线 / 饼图 / 圆环
   O.chart.svg(spec, w, h, opts) → SVG 字符串；spec = { type, title, cats:[], series:[{ name, values:[] }] }
   O.chart.fromGrid(rows) → { cats, series }（首行=系列名，首列=类别）
   =========================================================== */
(function () {
  'use strict';
  const O = OSSim.office, esc = OSSim.u.esc;
  const PAL = { office: ['#4472c4', '#ed7d31', '#a5a5a5', '#ffc000', '#5b9bd5', '#70ad47', '#264478', '#9e480e'],
    iwork: ['#1d9bf6', '#33c759', '#ff9f0a', '#ff375f', '#af52de', '#5ac8fa', '#ffcc00', '#8e8e93'],
    libre: ['#004586', '#ff420e', '#ffd320', '#579d1c', '#7e0021', '#83caff', '#314004', '#aecf00'],
    gdocs: ['#4285f4', '#ea4335', '#fbbc04', '#34a853', '#ff6d01', '#46bdc6', '#7baaf7', '#f07b72'] };
  O.CHART_TYPES = [['bar', '柱形图'], ['hbar', '条形图'], ['line', '折线图'], ['pie', '饼图'], ['donut', '圆环图']];

  function nice(max) {
    if (max <= 0) return 1;
    const e = Math.pow(10, Math.floor(Math.log10(max))), f = max / e;
    return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * e;
  }
  const fmt = v => Math.abs(v) >= 1e6 ? (v / 1e6).toFixed(1) + 'M' : Math.abs(v) >= 1e4 ? (v / 1e3).toFixed(0) + 'K' : String(Math.round(v * 100) / 100);

  O.chart = {
    palette: (skin) => PAL[skin === 'iwork' ? 'iwork' : skin === 'libre' ? 'libre' : skin === 'gdocs' ? 'gdocs' : 'office'],
    fromGrid(rows) {
      rows = rows.filter(r => r.some(v => v !== null && v !== ''));
      if (!rows.length) return { cats: [], series: [] };
      const isNum = v => typeof v === 'number';
      const headRow = rows[0].slice(1).some(v => v !== null && !isNum(v)) || (rows.length > 1 && !isNum(rows[0][0]) && rows[0].slice(1).every(v => !isNum(v)));
      const headCol = rows.slice(headRow ? 1 : 0).some(r => r[0] !== null && !isNum(r[0]));
      const body = rows.slice(headRow ? 1 : 0);
      const c0 = headCol ? 1 : 0, ncol = Math.max(...rows.map(r => r.length));
      const series = [];
      for (let c = c0; c < ncol; c++) series.push({ name: headRow ? String(rows[0][c] == null ? '' : rows[0][c]) : '系列' + (c - c0 + 1), values: body.map(r => isNum(r[c]) ? r[c] : 0) });
      const cats = body.map((r, i) => headCol ? String(r[0] == null ? '' : r[0]) : String(i + 1));
      return { cats, series: series.filter(s => s.values.length) };
    },
    svg(spec, w, h, opts) {
      opts = opts || {};
      const pal = opts.palette || PAL.office, fg = opts.dark ? '#ddd' : '#404040', grid = opts.dark ? '#444' : '#d9d9d9';
      const font = opts.font || '"Microsoft YaHei","PingFang SC",sans-serif';
      const cats = spec.cats || [], series = spec.series || [];
      let s = '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '" font-family=\'' + font + '\' font-size="11">';
      s += '<rect width="' + w + '" height="' + h + '" fill="' + (opts.bg || (opts.dark ? '#262626' : '#fff')) + '"/>';
      let top = 10;
      if (spec.title) { s += '<text x="' + w / 2 + '" y="24" text-anchor="middle" font-size="15" fill="' + fg + '">' + esc(spec.title) + '</text>'; top = 36; }
      if (!series.length || !cats.length) return s + '<text x="' + w / 2 + '" y="' + h / 2 + '" text-anchor="middle" fill="#999">没有可用的数据</text></svg>';
      const legendH = 22, bottom = h - legendH - 6;
      /* 图例 */
      const leg = (spec.type === 'pie' || spec.type === 'donut') ? cats.map((c, i) => [c, pal[i % pal.length]]) : series.map((x, i) => [x.name, pal[i % pal.length]]);
      let lx = 0; const items = leg.map(l => { const wdt = 18 + Math.min(110, l[0].length * 11 + 6); const it = [lx, l]; lx += wdt; return it; });
      const off = Math.max(6, (w - lx) / 2);
      items.forEach(([x, l]) => { if (off + x + 20 > w) return; s += '<rect x="' + (off + x) + '" y="' + (h - legendH + 2) + '" width="10" height="10" fill="' + l[1] + '"/><text x="' + (off + x + 14) + '" y="' + (h - legendH + 11) + '" fill="' + fg + '">' + esc(l[0].slice(0, 10)) + '</text>'; });
      if (spec.type === 'pie' || spec.type === 'donut') {
        const vals = series[0].values.map(v => Math.max(0, v)), tot = vals.reduce((a, b) => a + b, 0) || 1;
        const cx = w / 2, cy = (top + bottom) / 2, R = Math.max(10, Math.min(w / 2 - 20, (bottom - top) / 2 - 6)), r0 = spec.type === 'donut' ? R * 0.55 : 0;
        let a = -Math.PI / 2;
        vals.forEach((v, i) => {
          const da = v / tot * Math.PI * 2; if (!da) return;
          const a2 = a + da, big = da > Math.PI ? 1 : 0, col = pal[i % pal.length];
          const P = (ang, rr) => (cx + rr * Math.cos(ang)).toFixed(2) + ' ' + (cy + rr * Math.sin(ang)).toFixed(2);
          if (da >= Math.PI * 2 - 1e-6) s += '<circle cx="' + cx + '" cy="' + cy + '" r="' + R + '" fill="' + col + '"/>';
          else s += '<path d="M' + (r0 ? P(a, r0) : cx + ' ' + cy) + ' L' + P(a, R) + ' A' + R + ' ' + R + ' 0 ' + big + ' 1 ' + P(a2, R) + (r0 ? ' L' + P(a2, r0) + ' A' + r0 + ' ' + r0 + ' 0 ' + big + ' 0 ' + P(a, r0) : '') + 'Z" fill="' + col + '" stroke="' + (opts.dark ? '#262626' : '#fff') + '" stroke-width="1.5"/>';
          const mid = a + da / 2, lr = r0 ? (R + r0) / 2 : R * 0.65;
          if (da > 0.25) s += '<text x="' + (cx + lr * Math.cos(mid)) + '" y="' + (cy + lr * Math.sin(mid) + 4) + '" text-anchor="middle" fill="#fff" font-size="11">' + Math.round(v / tot * 100) + '%</text>';
          a = a2;
        });
        if (r0) s += '<circle cx="' + cx + '" cy="' + cy + '" r="' + r0 + '" fill="' + (opts.dark ? '#262626' : '#fff') + '"/>';
        return s + '</svg>';
      }
      const all = [].concat(...series.map(x => x.values));
      const max = Math.max(0, ...all), min = Math.min(0, ...all);
      const step = nice((max - min) / 5 || 1), hi = Math.ceil(max / step) * step, lo = Math.floor(min / step) * step;
      const horiz = spec.type === 'hbar';
      const L = horiz ? 10 + Math.min(80, Math.max(...cats.map(c => c.length)) * 11) : 14 + String(fmt(hi)).length * 7, R = w - 14, T = top + 4, B = bottom - (horiz ? 18 : 22);
      const span = (hi - lo) || 1;
      const vpos = v => horiz ? L + (v - lo) / span * (R - L) : B - (v - lo) / span * (B - T);
      for (let v = lo; v <= hi + 1e-9; v += step) {
        const p = vpos(v);
        s += horiz ? '<line x1="' + p + '" y1="' + T + '" x2="' + p + '" y2="' + B + '" stroke="' + grid + '"/><text x="' + p + '" y="' + (B + 14) + '" text-anchor="middle" fill="' + fg + '">' + fmt(v) + '</text>'
          : '<line x1="' + L + '" y1="' + p + '" x2="' + R + '" y2="' + p + '" stroke="' + grid + '"/><text x="' + (L - 5) + '" y="' + (p + 4) + '" text-anchor="end" fill="' + fg + '">' + fmt(v) + '</text>';
      }
      const n = cats.length, band = ((horiz ? B - T : R - L)) / n;
      cats.forEach((c, i) => {
        const p = (horiz ? T : L) + band * (i + 0.5);
        const lbl = esc(c.length > 8 ? c.slice(0, 7) + '…' : c);
        if (horiz) s += '<text x="' + (L - 5) + '" y="' + (p + 4) + '" text-anchor="end" fill="' + fg + '">' + lbl + '</text>';
        else if (band > 18 || i % Math.ceil(18 / band) === 0) s += '<text x="' + p + '" y="' + (B + 15) + '" text-anchor="middle" fill="' + fg + '">' + lbl + '</text>';
      });
      const zero = vpos(0);
      if (spec.type === 'line') {
        series.forEach((x, k) => {
          const col = pal[k % pal.length];
          const pts = x.values.map((v, i) => (L + band * (i + 0.5)).toFixed(1) + ',' + vpos(v).toFixed(1));
          s += '<polyline points="' + pts.join(' ') + '" fill="none" stroke="' + col + '" stroke-width="2.25" stroke-linejoin="round"/>';
          pts.forEach(p => { const [px, py] = p.split(','); s += '<circle cx="' + px + '" cy="' + py + '" r="3" fill="' + col + '"/>'; });
        });
      } else {
        const gw = band * 0.7, bw = gw / series.length;
        series.forEach((x, k) => x.values.forEach((v, i) => {
          const a = (horiz ? T : L) + band * i + band * 0.15 + bw * k, p = vpos(v);
          s += horiz ? '<rect x="' + Math.min(p, zero) + '" y="' + a + '" width="' + Math.abs(p - zero) + '" height="' + Math.max(1, bw - 1) + '" fill="' + pal[k % pal.length] + '"/>'
            : '<rect x="' + a + '" y="' + Math.min(p, zero) + '" width="' + Math.max(1, bw - 1) + '" height="' + Math.abs(p - zero) + '" fill="' + pal[k % pal.length] + '"/>';
        }));
      }
      s += horiz ? '<line x1="' + zero + '" y1="' + T + '" x2="' + zero + '" y2="' + B + '" stroke="' + fg + '" stroke-opacity=".5"/>' : '<line x1="' + L + '" y1="' + zero + '" x2="' + R + '" y2="' + zero + '" stroke="' + fg + '" stroke-opacity=".5"/>';
      return s + '</svg>';
    }
  };
})();
