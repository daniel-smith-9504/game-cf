# Nemurimouto v0.11c（原版 APK · 浏览器模拟运行）

- `index.html`：入口页（18+ 确认 → 同源 iframe 载入 `w/` → 自动下载 APK 并注入安装）。
- `w/`：wasmdroid 运行页（MIT，https://github.com/Aditya1404Sal/wasmdroid ，v0.0.1 release 的 `wasmdroid-page.zip` 解包），仅把 `/assets/`、`/_android/`、`/licenses.md` 改写到本目录。
- 大文件不进 git：放在本仓库 GitHub Release `nemuri-assets-v1`
  - `android-25b3694716302df8.erofs`（983MB，/files/distros/... → /api/nemuri/asset?f=distro）
  - `set-1080-4cpus-home.kwsnap.gz`（289MB，/lineage/v6/1080/light/home.kwsnap.gz → ?f=home）
  - `set-1080-4cpus-data.kwsparse.gz`（6.6MB，/lineage/v6/1080/light/data.kwsparse.gz → ?f=data）
  - `nemurimouto_v0.11c_android.apk`（312MB，?f=apk）
- `api/nemuri/asset.js`：同源 Range 代理；`api/nemuri/session.js`：wasmdroid 启动检查放行。
- `vercel.json`：给 `w/` 加 COOP/COEP 响应头，并把 `/lineage/v6/*`、`/files/*`、`/session` 路由到静态文件或代理。
