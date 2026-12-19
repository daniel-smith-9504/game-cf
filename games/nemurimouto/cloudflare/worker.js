var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });

// worker.js
var PAGES_ORIGIN = "https://game-cf.pages.dev";
var R2 = {
  "games/BlackWuKong/Build/01Web.data.unityweb": "application/octet-stream",
  "games/tickle-coco/Build/MY_TK_GAME_IN_WEB.data.unityweb": "application/octet-stream",
  "games/liuxiaoyan-action/data.183205bc5c0cb42b.data": "application/octet-stream",
  "games/pvz_perf/pvz-perf.data": "application/octet-stream",
  "games/mUkdMZw0U2ejkJIW/Build/ToyPortraitChoices-20260930.data.unityweb": "application/octet-stream",
  "games/mmyhcbbb/index.wasm": "application/wasm",
  "games/bocchi-the-fakku-ex/Build/bocchi-the-fakku-ex_v1.0_webgl_censored.data.unityweb": "application/octet-stream",
  "games/bocchi-the-fakku-ex/Build/bocchi-the-fakku-ex_v1.0_webgl_censored.wasm.unityweb": "application/octet-stream",
  "games/pvz_perf/pvz-perf-webgl-wasm64.wasm.gz": "application/gzip",
  "games/country-balls-world-war/Build/81538ec33d7f7011d64f5e305888f7a9.data": "application/octet-stream",
  "games/perfect-landing-plane-pilot/Build/2de2d2a4182db5da62cf816c505d2b46.wasm.unityweb": "application/octet-stream",
  "games/nemurimouto/web/Build/web_c.data.unityweb": "application/octet-stream",
  "games/nemurimouto/web/Build/web_c.wasm.unityweb": "application/octet-stream",
  "games/nemurimouto/web/StreamingAssets/aa/WebGL/gamecontent-sharedfonts_assets_all_16f139c75a3c3d37ab752dea45753aa3.bundle": "application/octet-stream"
};
var ISOLATION = {
  "cross-origin-opener-policy": "same-origin",
  "cross-origin-embedder-policy": "require-corp",
  "cross-origin-resource-policy": "same-origin"
};
function parseRange(header, size) {
  if (!header) return null;
  const m = /^bytes=(\d*)-(\d*)$/.exec(header.trim());
  if (!m || m[1] === "" && m[2] === "") return null;
  let start, end;
  if (m[1] === "") {
    const n = Number(m[2]);
    if (!(n > 0)) return { invalid: true };
    start = Math.max(0, size - n);
    end = size - 1;
  } else {
    start = Number(m[1]);
    end = m[2] === "" ? size - 1 : Math.min(Number(m[2]), size - 1);
  }
  if (!(start >= 0 && start <= end && start < size)) return { invalid: true };
  return { start, end };
}
__name(parseRange, "parseRange");
async function serveR2(request, env, key, type, iso) {
  const base = {
    "content-type": type,
    "accept-ranges": "bytes",
    "cache-control": "public, max-age=604800"
  };
  if (key.startsWith("games/nemurimouto/")) base["x-wasmdroid"] = "1";
  const head = request.method === "HEAD";
  const meta = await env.BUCKET.head(key);
  if (!meta) return new Response("not found", { status: 404, headers: { ...iso ? ISOLATION : {}, "content-type": "text/plain" } });
  const size = meta.size;
  if (head) {
    return new Response(null, {
      status: 200,
      headers: { ...iso ? ISOLATION : {}, ...base, "content-length": String(size), etag: `"${meta.etag}"` }
    });
  }
  const range = parseRange(request.headers.get("range"), size);
  if (range && range.invalid) {
    return new Response(null, { status: 416, headers: { ...iso ? ISOLATION : {}, ...base, "content-range": `bytes */${size}` } });
  }
  if (range) {
    const len = range.end - range.start + 1;
    const obj2 = await env.BUCKET.get(key, { range: { offset: range.start, length: len } });
    if (!obj2) return new Response("not found", { status: 404, headers: { ...iso ? ISOLATION : {} } });
    return new Response(obj2.body, {
      status: 206,
      headers: {
        ...iso ? ISOLATION : {},
        ...base,
        "content-range": `bytes ${range.start}-${range.end}/${size}`,
        "content-length": String(len),
        etag: `"${obj2.etag}"`
      }
    });
  }
  const obj = await env.BUCKET.get(key);
  if (!obj) return new Response("not found", { status: 404, headers: { ...iso ? ISOLATION : {} } });
  return new Response(obj.body, {
    status: 200,
    headers: { ...iso ? ISOLATION : {}, ...base, "content-length": String(size), etag: `"${obj.etag}"` }
  });
}
__name(serveR2, "serveR2");
var worker_default = {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;
    const iso = path === "/games/nemurimouto" || path.startsWith("/games/nemurimouto/");
    if (path === "/games/nemurimouto/session") {
      return new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: {
          ...ISOLATION,
          "content-type": "application/json; charset=utf-8",
          "cache-control": "no-store",
          "x-wasmdroid": "1",
          "set-cookie": "wd=ok; Path=/; SameSite=Lax"
        }
      });
    }
    const key = path.replace(/^\/+/, "");
    if (Object.prototype.hasOwnProperty.call(R2, key)) {
      return serveR2(request, env, key, R2[key], iso);
    }
    let staticPath = path;
    if (staticPath === "/games/nemurimouto/web/index.html") staticPath = "/games/nemurimouto/web/";
    const target = PAGES_ORIGIN + staticPath + url.search;
    const method = request.method === "GET" || request.method === "HEAD" ? request.method : "GET";
    const pres = await fetch(target, { method, headers: request.headers });
    const h = new Headers(pres.headers);
    if (iso) for (const [k, v] of Object.entries(ISOLATION)) h.set(k, v);
    return new Response(pres.body, { status: pres.status, statusText: pres.statusText, headers: h });
  }
};
export {
  worker_default as default
};
//# sourceMappingURL=worker.js.map