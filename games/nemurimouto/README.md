# Nemurimouto v0.11c（itch.io 原版 Unity WebGL 网页版）

- 入口：<https://game.ssure.net/games/nemurimouto/>
- 全部静态文件随整站在 Vercel 部署，位于 `games/nemurimouto/web/`（`Build/`、`TemplateData/`、`StreamingAssets/aa/`）。
- 本目录的 `index.html` 是 18+ 提示页，点击「进入游戏」跳到 `web/index.html`。
- 为控制仓库体积（Vercel 单次部署约 1GB 上限），仓库内体积较大的可压缩静态资源（wasm / data / bundle / js 等）已用 Brotli 预压缩后原路径存放；`vercel.json` 为这些文件设置 `Content-Encoding: br`，并为 `/games/nemurimouto/*` 设置 COOP/COEP 隔离响应头。
- 版权归原作者 pachipoi 所有，仅供个人学习与离线收藏。
