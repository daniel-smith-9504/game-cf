# Nemurimouto v0.11c（原版 APK · 浏览器模拟运行）

本仓库里只保留一个很小的 18+ 提示页 `index.html`（点击后跳转到 Cloudflare 独立站），不再放大文件或运行页。

## 实际托管（Cloudflare）

独立站地址：<https://nemuri.20130825.xyz/>

- **Worker `nemuri`**（自定义域 `nemuri.20130825.xyz`）：所有请求先到 Worker，代码见 `cloudflare/worker.js`、`cloudflare/wrangler.toml`。
  - 静态小文件（≤25MB/个，共 40 个）由 Worker 的静态资源托管（相当于 Pages：入口页 `/`、wasmdroid 运行页 `/w/`、其 `/assets` `/lineage/v6/*` 等），约占 40MB（最大单文件 14.7MB）。
  - 大文件走 **R2 存储桶 `pan`** 的 `game-cf/nemuri/` 前缀（983MB 的 Android 镜像超过 Pages 上限，所以放 R2），由 Worker 转发并支持 Range / 206：
    - `/files/distros/android-25b3694716302df8.erofs` → `android-25b3694716302df8.erofs`（983,195,648B，sha256 25b36947…9847）
    - `/lineage/v6/1080/light/home.kwsnap.xz` → `set-1080-4cpus-home.kwsnap.xz`（191,478,852B，xz 重压缩快照，rawSize 1,426,943,352）
    - `/lineage/v6/1080/light/data.kwsparse.gz` → `set-1080-4cpus-data.kwsparse.gz`（6,567,882B）
    - `/apk/nemurimouto_v0.11c_android.apk.xz` → `nemurimouto_v0.11c_android.apk.xz`（241,453,984B，xz 压缩，解压后 312,084,353B，sha256 267e32a7…5457b）
  - `POST /session` 由 Worker 直接放行（返回 `x-wasmdroid: 1`）；所有响应带 COOP/COEP/CORP 头以满足 `crossOriginIsolated`。
- 运行页 wasmdroid 页面（MIT，https://github.com/Aditya1404Sal/wasmdroid ，v0.0.1）相对原版的三处改动：
  1. `/assets/`、`/_android/`、`/licenses.md` 改到 `/w/...`；
  2. 加载 `assets/xz-decompress.min.js`（MIT，httptoolkit/xz-decompress）并暴露 `window.xzDecompress`；
  3. 快照解压处增加 `encoding === 'xz'` 分支，`/lineage/v6/1080/light/manifest.json` 的 snapshot 改为 `home.kwsnap.xz`。
- 首次下载合计约 1.42GB；勾选「省流量模式」（`?fresh=1` 跳过快照）约 1.23GB。
- GitHub Release 不再使用（旧资产已删除）。
