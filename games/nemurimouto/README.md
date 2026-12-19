# Nemurimouto v0.11c（原版 APK · 浏览器模拟运行）

游戏本体**全部托管在 Cloudflare**：<https://nemuri.20130825.xyz/>

本仓库里只保留一个很小的 18+ 提示页 `index.html`（点击后跳转到 Cloudflare 独立站）和 Cloudflare 部署源码，不再放大文件或运行页。

## Cloudflare 结构（三件）

| 组件 | 名称 | 内容 |
|---|---|---|
| **Worker** | `nemuri`（新建，自定义域 `nemuri.20130825.xyz`） | 所有请求先到它：`/session` 自检直接放行（返回 `x-wasmdroid: 1`）；大文件路径从 R2 读取并转发（支持 Range/206）；其余静态请求转发到 Pages；所有响应加 COOP/COEP/CORP 头。源码：`cloudflare/worker.js`、`cloudflare/wrangler.toml` |
| **Pages** | `nemuri-game`（新建，`nemuri-game.pages.dev`） | 符合 Pages 上限（单文件 ≤25MiB、≤20000 个文件）的小文件：入口页 `/`、wasmdroid 运行页 `/w/`、`/w/assets/*`（含 `xz-decompress.min.js`）、`/w/lineage/v6/*`，共 40 个文件约 40MB（最大单文件 14.7MB） |
| **R2** | 新建专用存储桶 `nemuri-assets`（对象放在桶根） | 超过 Pages 上限的大文件：`android-25b3694716302df8.erofs`（983MB，sha256 25b36947…9847）、`set-1080-4cpus-home.kwsnap.xz`（191MB，xz 重压缩快照）、`set-1080-4cpus-data.kwsparse.gz`（6.6MB）、`nemurimouto_v0.11c_android.apk.xz`（241MB，xz 压缩，解压后 312MB） |

Worker 路由规则：
- `/files/distros/android-25b3694716302df8.erofs` → R2
- `/lineage/v6/1080/light/home.kwsnap.xz`、`/lineage/v6/1080/light/data.kwsparse.gz` → R2
- `/apk/nemurimouto_v0.11c_android.apk.xz`（及 `/api/nemuri/asset?f=distro|home|data|apk`）→ R2
- `/lineage/v6/*`（其余）→ Pages `/w/lineage/v6/*`
- `/w/index.html` → Pages `/w/`（避免 308）
- 其他 → Pages 原路径

运行页 wasmdroid（MIT，https://github.com/Aditya1404Sal/wasmdroid ，v0.0.1）相对原版的三处改动：路径 `/assets` `/_android` `/licenses.md` 改到 `/w/...`；加载 `xz-decompress.min.js`（MIT，httptoolkit/xz-decompress）暴露 `window.xzDecompress`；快照解压增加 `encoding === 'xz'` 分支（`manifest.json` 中 snapshot 改 `home.kwsnap.xz`）。

首次下载合计约 1.42GB；勾选「省流量模式」（`?fresh=1` 跳过快照）约 1.23GB。GitHub Release 不再使用（旧资产已删除）。
