// Nemurimouto 独立站（全部在 Cloudflare）：Worker 负责转发 ——
//   小文件（符合 Pages 上限：单文件 ≤25MiB、≤20000 个）→ Cloudflare Pages 项目 nemuri-game（nemuri-game.pages.dev）；
//   大文件（Android 镜像 / 手机快照 / 数据盘 / APK）→ R2 存储桶 pan 的 game-cf/nemuri/ 前缀；
//   /session 自检直接由 Worker 应答。
const R2_PREFIX = "game-cf/nemuri/";
const PAGES_ORIGIN = "https://nemuri-game.pages.dev";
const BIG_BY_PATH = {
  "/files/distros/android-25b3694716302df8.erofs": ["android-25b3694716302df8.erofs", "application/octet-stream"],
  "/lineage/v6/1080/light/home.kwsnap.xz": ["set-1080-4cpus-home.kwsnap.xz", "application/x-xz"],
  "/lineage/v6/1080/light/data.kwsparse.gz": ["set-1080-4cpus-data.kwsparse.gz", "application/gzip"],
  "/apk/nemurimouto_v0.11c_android.apk.xz": ["nemurimouto_v0.11c_android.apk.xz", "application/x-xz"],
};
const BIG_BY_KEY = {
  distro: BIG_BY_PATH["/files/distros/android-25b3694716302df8.erofs"],
  home: BIG_BY_PATH["/lineage/v6/1080/light/home.kwsnap.xz"],
  data: BIG_BY_PATH["/lineage/v6/1080/light/data.kwsparse.gz"],
  apk: BIG_BY_PATH["/apk/nemurimouto_v0.11c_android.apk.xz"],
};
const ISOLATION = {
  "cross-origin-opener-policy": "same-origin",
  "cross-origin-embedder-policy": "require-corp",
  "cross-origin-resource-policy": "same-origin",
};

function withHeaders(resp, extra) {
  const h = new Headers(resp.headers);
  for (const [k, v] of Object.entries(extra)) h.set(k, v);
  return new Response(resp.body, { status: resp.status, statusText: resp.statusText, headers: h });
}

function parseRange(header, size) {
  if (!header) return null;
  const m = /^bytes=(\d*)-(\d*)$/.exec(header.trim());
  if (!m || (m[1] === "" && m[2] === "")) return null;
  let start, end;
  if (m[1] === "") {
    const n = Number(m[2]);
    if (!(n > 0)) return { invalid: true };
    start = Math.max(0, size - n); end = size - 1;
  } else {
    start = Number(m[1]);
    end = m[2] === "" ? size - 1 : Math.min(Number(m[2]), size - 1);
  }
  if (!(start >= 0 && start <= end && start < size)) return { invalid: true };
  return { start, end };
}

async function serveBig(request, env, entry, dl) {
  const [name, type] = entry;
  const key = R2_PREFIX + name;
  const base = {
    "content-type": type,
    "accept-ranges": "bytes",
    "cache-control": "public, max-age=31536000, immutable",
    "x-wasmdroid": "1",
  };
  if (dl) base["content-disposition"] = `attachment; filename="${name}"`;
  const head = request.method === "HEAD";
  if (head) {
    const obj = await env.BUCKET.head(key);
    if (!obj) return new Response("not found", { status: 404, headers: ISOLATION });
    const h = { ...ISOLATION, ...base, "content-length": String(obj.size), etag: `"${obj.etag}"` };
    return new Response(null, { status: 200, headers: h });
  }
  const meta = await env.BUCKET.head(key);
  if (!meta) return new Response("not found", { status: 404, headers: ISOLATION });
  const size = meta.size;
  const range = parseRange(request.headers.get("range"), size);
  if (range && range.invalid) {
    return new Response(null, { status: 416, headers: { ...ISOLATION, ...base, "content-range": `bytes */${size}` } });
  }
  if (range) {
    const len = range.end - range.start + 1;
    const obj = await env.BUCKET.get(key, { range: { offset: range.start, length: len } });
    if (!obj) return new Response("not found", { status: 404, headers: ISOLATION });
    return new Response(obj.body, {
      status: 206,
      headers: {
        ...ISOLATION, ...base,
        "content-range": `bytes ${range.start}-${range.end}/${size}`,
        "content-length": String(len),
        etag: `"${obj.etag}"`,
      },
    });
  }
  const obj = await env.BUCKET.get(key);
  if (!obj) return new Response("not found", { status: 404, headers: ISOLATION });
  return new Response(obj.body, {
    status: 200,
    headers: { ...ISOLATION, ...base, "content-length": String(size), etag: `"${obj.etag}"` },
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;

    // wasmdroid 的启动自检（要求响应头 x-wasmdroid: 1）
    if (path === "/session") {
      return new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: {
          ...ISOLATION,
          "content-type": "application/json; charset=utf-8",
          "cache-control": "no-store",
          "x-wasmdroid": "1",
          "set-cookie": "wd=ok; Path=/; SameSite=Lax",
        },
      });
    }

    // 同源大文件接口 /api/nemuri/asset?f=distro|home|data|apk[&dl=1]
    if (path === "/api/nemuri/asset") {
      const f = url.searchParams.get("f");
      const ent = BIG_BY_KEY[f];
      if (!ent) return new Response(JSON.stringify({ error: "unknown file", allowed: Object.keys(BIG_BY_KEY) }), { status: 404, headers: { ...ISOLATION, "content-type": "application/json" } });
      return serveBig(request, env, ent, !!url.searchParams.get("dl"));
    }

    // 固定路径的大文件 → R2
    const big = BIG_BY_PATH[path];
    if (big) return serveBig(request, env, big, false);

    // 其余静态文件 → Cloudflare Pages（/lineage/v6/* 在 Pages 里位于 /w/lineage/v6/*；/w/index.html 归一到 /w/ 避免 308）
    let staticPath = path;
    if (staticPath === "/w/index.html") staticPath = "/w/";
    else if (staticPath.startsWith("/lineage/")) staticPath = "/w" + staticPath;
    const target = PAGES_ORIGIN + staticPath + url.search;
    const pres = await fetch(target, { method: request.method === "HEAD" ? "HEAD" : "GET", headers: request.headers });
    const h = new Headers(pres.headers);
    for (const [k, v] of Object.entries(ISOLATION)) h.set(k, v);
    if (!h.has("cache-control")) h.set("cache-control", "public, max-age=600");
    return new Response(pres.body, { status: pres.status, statusText: pres.statusText, headers: h });
  },
};
