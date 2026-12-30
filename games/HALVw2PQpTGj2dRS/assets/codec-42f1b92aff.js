/* Cloud format v1. The dictionary, grid transforms and byte layout are part of
   the save format. Existing cities must continue to decode after a game update. */
const CityCodec = (() => {
  const grids = ['lvl', 'wat', 'gnd', 'road', 'rail', 'zone', 'tree', 'one', 'area', 'pv', 'bst'];
  const limit = 16 * 1024 * 1024;
  const check = ok => { if (!ok) throw new Error('云存档不完整或版本不匹配'); };
  const dictionary = o => o.tpl === 'xian' || o.tpl === 'tokyo' ? CityBases[o.tpl] : null;
  const inRange = (v, max) => Number.isInteger(v) && v >= 0 && v <= max;
  const validate = o => check(o && inRange(o.N, 512) && o.N > 0 && o.a && typeof o.a === 'object');
  function checksum(s) {
    // Check the final, reconstructed JSON as well as gzip's own CRC.
    let h = 0x811c9dc5;
    for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193);
    return h >>> 0;
  }
  async function stream(parts, compress) {
    if (typeof CompressionStream !== 'function' || typeof DecompressionStream !== 'function') {
      throw new Error('当前浏览器不支持云存档压缩，请更新客户端');
    }
    const pipe = compress ? new CompressionStream('gzip') : new DecompressionStream('gzip');
    const blob = new Blob(parts);
    check(blob.size <= limit);
    const reader = blob.stream().pipeThrough(pipe).getReader();
    let size = 0;
    const chunks = [];
    for (;;) {
      const {value, done} = await reader.read();
      if (done) break;
      size += value.length;
      if (size > limit) { await reader.cancel(); check(false); }
      chunks.push(value);
    }
    const result = new Uint8Array(size);
    let i = 0;
    for (const c of chunks) { result.set(c, i); i += c.length; }
    return result;
  }

  // Frozen copy of the terrain's tree predictor. Only integer mixing and
  // basic arithmetic are used. No invocation of the game's world generator.
  function rand(x, y, z) {
    let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 506952120);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    h = Math.imul(h ^ (h >>> 16), 2246822519);
    return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
  }
  function forest(x, y, seed) {
    let v = 0, a = .5;
    for (let i = 0; i < 3; i++) {
      const u = Math.floor(x), w = Math.floor(y), s = seed + i * 17;
      let p = x - u, q = y - w;
      p = p * p * (3 - 2 * p); q = q * q * (3 - 2 * q);
      const A = rand(u, w, s), B = rand(u + 1, w, s), C = rand(u, w + 1, s), D = rand(u + 1, w + 1, s);
      v += a * (A + (B - A) * p + (C - A) * q + (A - B - C + D) * p * q);
      x *= 2.03; y *= 2.03; a *= .5;
    }
    return v / .875;
  }
  function treePredictor(o, layers) {
    const {lvl, wat, gnd} = layers, N = o.N, s = o.seed % 9973;
    const dens = o.kind === 'plain' ? .56 : .5, expected = new Uint8Array(N * N);
    for (let i = 0; i < expected.length; i++) {
      if (wat[i]) continue;
      const x = i % N, y = i / N | 0, h = rand(x, y, s);
      if (gnd[i] === 1) { expected[i] = h < .07 ? 7 : h < .10 ? 11 : 0; continue; }
      const f = forest(x * .09 + 40, y * .09 + s, s + 9);
      if (f > dens) {
        const q = rand(x, y, s + 3);
        let count = f > dens + .13 ? 2 : f > dens + .05 ? 1 : 0;
        if (lvl[i] >= 9 && count) count--;
        const t = lvl[i] >= 6 ? 3 : q < .42 ? 1 : q < .56 ? 2 : q < .72 ? 3 : q < .8 ? 6 : q < .87 ? 5 : q < .93 ? 4 : 10;
        expected[i] = t | count << 4;
      } else if (h < .045) expected[i] = [1, 2, 10, 4, 5, 11][(h * 133 | 0) % 6];
    }
    return expected;
  }

  // Compare decoded cells. A one-tile edit may otherwise shift every later RLE pair.
  function reference(base, key, N) {
    const d = base.N, pad = (N - d) / 2;
    check(Number.isInteger(pad) && pad >= 0 && base.a[key]);
    const old = rleDec(base.a[key], d * d);
    if (!pad) return old;
    const result = new Uint8Array(N * N);
    for (let j = 0; j < d; j++) result.set(old.subarray(j * d, (j + 1) * d), (j + pad) * N + pad);
    return result;
  }
  function xor(a, b) { for (let i = 0; i < a.length; i++) a[i] ^= b[i]; }
  function packLayers(o, base, parts) {
    const layers = {}, N = o.N;
    for (const key of grids) {
      const s = o.a[key];
      if (typeof s !== 'string') continue;
      const a = rleDec(s, N * N);
      if (rleEnc(a) !== s) continue; // Non-canonical imports stay literal.
      layers[key] = a;
      let mode = 0, data = a.slice();
      if (base && base.a[key] && N >= base.N && (N - base.N) % 2 === 0) {
        mode = 1;
        xor(data, reference(base, key, N));
      } else if (key === 'tree' && layers.lvl && layers.wat && layers.gnd && Number.isInteger(o.seed)) {
        const tree = treePredictor(o, layers);
        let better = 0;
        for (let i = 0; i < a.length; i++) better += (a[i] === tree[i]) - (a[i] === 0);
        if (better > 0) { xor(data, tree); mode = 2; }
      }
      if (data.some(Boolean)) parts.push(data);
      else mode |= 4;
      o.a[key] = mode;
    }
  }
  function unpackLayers(o, base, take) {
    const layers = {}, N = o.N;
    for (const key of grids) {
      const mode = o.a[key];
      if (typeof mode !== 'number') continue;
      check(inRange(mode, 6) && (mode & 3) !== 3);
      const a = mode & 4 ? new Uint8Array(N * N) : take(N * N);
      if (mode & 1) xor(a, reference(base, key, N));
      if (mode & 2) { check(key === 'tree' && layers.lvl && layers.wat && layers.gnd); xor(a, treePredictor(o, layers)); }
      layers[key] = a;
      o.a[key] = rleEnc(a);
    }
  }

  // Original building records are seven bytes. Match by tile rather than list
  // index so demolition, growth and map expansion don't invalidate later matches.
  function landmarks(base, o) {
    if (!base) return null;
    const b = b64dec(base.bb), pad = (o.N - base.N) / 2;
    const ids = base.ty.map(t => o.ty.indexOf(t));
    for (let i = 0; i < b.length; i += 7) {
      const x = b[i + 1] + pad, y = b[i + 2] + pad;
      b[i] = ids[b[i]];
      b[i + 1] = x; b[i + 2] = y;
      b[i + 3] = (b[i + 3] & 240) | (x >> 8) | ((y >> 8) << 2);
    }
    return b;
  }
  function pos(b, i) { return b[i + 1] | b[i + 2] << 8 | (b[i + 3] & 15) << 16; }
  function packBuildings(o, base, parts) {
    if (typeof o.bb !== 'string' || !o.bb || !Array.isArray(o.ty)) return;
    const b = b64dec(o.bb), n = b.length / 7;
    if (!inRange(n, 512 * 512) || b64enc(b) !== o.bb) return;
    const old = landmarks(base, o), planes = new Uint8Array(b.length);
    const lookup = new Map(), steps = old && new Uint8Array(2 * n);
    if (old) {
      for (let i = 0; i < old.length; i += 7) lookup.set(pos(old, i), i / 7);
      parts.push(steps);
    }
    let prev = -1;
    for (let j = 0; j < n; j++) {
      const at = lookup.get(pos(b, j * 7));
      if (at !== undefined) {
        const step = 1 + ((at - prev - 1 + 65535) % 65535);
        steps[j * 2] = step; steps[j * 2 + 1] = step >> 8;
        prev = at;
      }
      for (let k = 0; k < 7; k++) planes[k * n + j] = b[j * 7 + k] ^ (at === undefined ? 0 : old[at * 7 + k]);
    }
    parts.push(planes);
    o.bb = n;
  }
  function unpackBuildings(o, base, take) {
    if (typeof o.bb !== 'number') return;
    const n = o.bb;
    check(inRange(n, 512 * 512) && Array.isArray(o.ty));
    const old = landmarks(base, o), steps = old && take(2 * n), planes = take(7 * n);
    const b = new Uint8Array(7 * n);
    let prev = -1;
    for (let j = 0; j < n; j++) {
      const step = steps && (steps[j * 2] | steps[j * 2 + 1] << 8);
      if (step) { prev = (prev + step) % 65535; check(prev * 7 < old.length); }
      for (let k = 0; k < 7; k++) b[j * 7 + k] = planes[k * n + j] ^ (step ? old[prev * 7 + k] : 0);
    }
    o.bb = b64enc(b);
  }

  const common = ['ty', 'tk', 'ars', 'nt', 'sg', 'bn'];
  async function encode(city) {
    const json = JSON.stringify(city);
    check(json && json.length <= limit);
    const o = JSON.parse(json), parts = [];
    validate(o);
    const base = dictionary(o);
    packLayers(o, base, parts);
    packBuildings(o, base, parts);
    // Static routes, paint and names are usually unchanged. Keep their keys
    // in place so the restored JSON has the original property order.
    let mask = 0;
    if (base) common.forEach((k, i) => {
      if (base[k] && JSON.stringify(o[k]) === JSON.stringify(base[k])) {
        o[k] = null; mask |= 1 << i;
      }
    });
    const header = new TextEncoder().encode(JSON.stringify([1, checksum(json), o, mask]) + '\n');
    return b64enc(await stream([header, ...parts], true));
  }
  async function decode(text) {
    check(typeof text === 'string' && text.length <= limit);
    const bytes = await stream([b64dec(text)], false);
    const split = bytes.indexOf(10);
    check(split > 0);
    const [version, sum, o, mask = 0] = JSON.parse(new TextDecoder('utf-8', {fatal: true}).decode(bytes.subarray(0, split)));
    check(version === 1);
    validate(o);
    let offset = split + 1;
    const take = n => { check(offset + n <= bytes.length); return bytes.subarray(offset, offset += n); };
    const base = dictionary(o);
    check(inRange(mask, (1 << common.length) - 1));
    common.forEach((k, i) => {
      if (mask & (1 << i)) {
        check(base && base[k] && o[k] === null);
        o[k] = JSON.parse(JSON.stringify(base[k]));
      }
    });
    unpackLayers(o, base, take);
    unpackBuildings(o, base, take);
    check(offset === bytes.length && checksum(JSON.stringify(o)) === sum);
    return o;
  }
  return Object.freeze({ encode, decode });
})();
