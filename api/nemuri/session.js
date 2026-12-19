// wasmdroid 页面启动时会 POST /session 做一次“人类检查”。
// 自托管环境不再接 Cloudflare Turnstile 校验，直接放行（静态站点本身没有服务端资源需要保护）。
module.exports = async (req, res) => {
  if (req.method === "POST") {
    try { for await (const _ of req) { /* drain */ } } catch (_) {}
  }
  res.statusCode = 200;
  res.setHeader("content-type", "application/json; charset=utf-8");
  res.setHeader("cache-control", "no-store");
  res.setHeader("x-wasmdroid", "1");
  res.setHeader("set-cookie", "wd=ok; Path=/; SameSite=Lax");
  res.end(JSON.stringify({ ok: true }));
};
