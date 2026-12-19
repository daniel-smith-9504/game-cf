// 同源 Range 代理：把 GitHub Release 上的大文件（模拟器镜像/快照/APK）流式转给浏览器。
// GET/HEAD /api/nemuri/asset?f=distro|home|data|apk[&dl=1]
const REPO = process.env.NEMURI_ASSET_REPO || "daniel-smith-9504/game-cf";
const TAG = process.env.NEMURI_ASSET_TAG || "nemuri-assets-v1";
const FILES = {
  distro: ["android-25b3694716302df8.erofs", "application/octet-stream"],
  home: ["set-1080-4cpus-home.kwsnap.gz", "application/gzip"],
  data: ["set-1080-4cpus-data.kwsparse.gz", "application/gzip"],
  apk: ["nemurimouto_v0.11c_android.apk", "application/vnd.android.package-archive"],
};

module.exports = async (req, res) => {
  let upstream;
  try {
    const url = new URL(req.url || "/", "http://localhost");
    const f = url.searchParams.get("f");
    const ent = FILES[f];
    if (!ent) {
      res.statusCode = 404;
      res.setHeader("content-type", "application/json; charset=utf-8");
      res.end(JSON.stringify({ error: "unknown file", allowed: Object.keys(FILES) }));
      return;
    }
    const [name, type] = ent;
    const src = `https://github.com/${REPO}/releases/download/${TAG}/${encodeURIComponent(name)}`;
    const headers = {};
    if (req.headers && req.headers.range) headers.range = req.headers.range;
    const method = req.method === "HEAD" ? "HEAD" : "GET";
    upstream = await fetch(src, { method, headers, redirect: "follow" });
    if (!upstream.ok && upstream.status !== 206 && upstream.status !== 416) {
      res.statusCode = 502;
      res.setHeader("content-type", "application/json; charset=utf-8");
      res.end(JSON.stringify({ error: "upstream " + upstream.status + " for " + name }));
      return;
    }
    res.statusCode = upstream.status;
    for (const h of ["content-range", "content-length", "accept-ranges", "etag", "last-modified"]) {
      const v = upstream.headers.get(h);
      if (v) res.setHeader(h, v);
    }
    res.setHeader("content-type", type);
    res.setHeader("cache-control", "public, max-age=31536000, immutable");
    res.setHeader("x-wasmdroid", "1");
    if (url.searchParams.get("dl")) res.setHeader("content-disposition", `attachment; filename="${name}"`);
    if (method === "HEAD" || upstream.status === 416 || !upstream.body) {
      res.end();
      return;
    }
    for await (const chunk of upstream.body) res.write(chunk);
    res.end();
  } catch (e) {
    if (upstream && upstream.body) { try { await upstream.body.cancel(); } catch (_) {} }
    if (!res.headersSent) {
      res.statusCode = 500;
      res.setHeader("content-type", "application/json; charset=utf-8");
    }
    res.end(JSON.stringify({ error: "proxy error: " + (e && e.message ? e.message : String(e)) }));
  }
};
