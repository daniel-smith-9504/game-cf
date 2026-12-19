# Nemurimouto v0.11c（itch.io 原版 Unity WebGL 网页版）

游戏本体**全部托管在 Cloudflare**（整站 `game-cf` 三件套）：

- 入口：<https://game.ssure.net/games/nemurimouto/> 或 <https://game-cf.20130825.xyz/games/nemurimouto/>
- 原版网页构建位于 `/games/nemurimouto/web/`（`Build/`、`TemplateData/`、`StreamingAssets/aa/`）
- 超过 Pages 单文件 25MiB 上限的 3 个文件放 R2 桶 `game-cf-assets`：
  - `games/nemurimouto/web/Build/web_c.data.unityweb`（63.6MB）
  - `games/nemurimouto/web/Build/web_c.wasm.unityweb`（45.3MB）
  - `games/nemurimouto/web/StreamingAssets/aa/WebGL/gamecontent-sharedfonts_assets_all_16f139c75a3c3d37ab752dea45753aa3.bundle`（42.8MB）
- 本仓库的 `index.html` 只是很小的 18+ 提示页，点击「进入游戏」跳到 `web/index.html`；完整站点由 Cloudflare Pages `game-cf` + Worker `game-cf` + R2 `game-cf-assets` 提供，Worker 源码见 `cloudflare/`。
