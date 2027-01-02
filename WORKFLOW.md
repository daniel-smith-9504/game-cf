# 新增游戏操作流程（双仓库：game-cf / game-pages）

> 适用范围：以后往合集里新增任何游戏，都按本文顺序执行。
> 相关文档：`LOCALIZATION.md`（单个游戏的下载与本地化细则）。

## 仓库分工

| 仓库 | 定位 | 是否直接对外 |
| --- | --- | --- |
| `game-cf`（[daniel-smith-9504/game-cf](https://github.com/daniel-smith-9504/game-cf)） | **原版完整合集**：所有文件保持未分片原样，包括超过 25 MiB 的大文件。新游戏先下载到这里。 | 否，不部署 |
| `game-pages`（[daniel-smith-9504/game-pages](https://github.com/daniel-smith-9504/game-pages)） | **Cloudflare Pages 部署版**：超过 20 MiB 的文件拆分到 `split-assets/`，由 `_worker.js` 透明拼接；其余文件原样存放。 | 是，线上 `game.ssure.net`（Pages 项目 `game-pages`） |

两个仓库的 `index.html`、`games/<slug>/` 的普通文件内容保持一致；区别只在超过阈值的文件是否被拆分。

## 第 1 步：按标准流程下载并本地化

按 `game-cf/LOCALIZATION.md` 的标准流程，把游戏完整下载、本地化到 `game-cf/games/<slug>/`：

1. 解析分享链接得到 `slug`（`b23.tv` 短链跟随重定向后取 `/toy/<slug>/`）。
2. 元数据：`curl 'https://api.bilibili.com/x/toy/detail?slug=<slug>'` 保存为 `games/<slug>/meta.json`，并把 `user_info.face` 改为本地 `_ext/...` 路径。
3. 找到真正的游戏本体：抓 `https://www.bilibili.com/toy/<slug>/index.html`，取内部 iframe 指向的 `bilibilitoy.com` 地址；登录墙游戏用 `meta.data.id` + 扫描 build 号（GET 判 200/302）。
4. 全量镜像资源：递归下载入口 HTML/JS/CSS 引用的所有 js、css、图片、音频、字体、wasm、bin/dat 等；注意 ES Module、`new URL(..., import.meta.url)`、运行时拼接数组等动态引用。外链资源放 `_ext/<host>/<path>` 并改写引用。
5. 删除页面顶层的「跳回 B 站」脚本；注入统一解锁桩（`__toyUnlockInstalled` / `__toyUnlockTimers`），按该游戏的校验逻辑补充必要字段（如 `getAuthorVideos` 的 `ref/data`、`isSupport`、`getRankList` 返回值等），必要时去掉 `localhost/https` 短路判断。
6. 封面四件套：`cover-poster.jpg`（原海报）、`cover-icon.png`（400×400）、`cover-share.png`（512×512）、`cover-thumb.webp`（480×360，首页卡片用）。
7. 在 `game-cf/index.html` 的 `ITEMS` 数组中登记该游戏（`slug`、`title`、`cover`、`author`、`cat`），同时把副标题的「共 N 款游戏」改成最新数量。
8. 本地起 `python3 -m http.server` 用无头浏览器验证：无 console error / pageerror、无 404，解锁状态与进入游戏正常。

完成后，新游戏的原始（未分片）文件保留在 `game-cf/games/<slug>/`。

## 第 2 步：检测大文件（Cloudflare Pages 单文件上限 25 MiB）

在 `game-cf` 仓库根目录检测新游戏目录里是否有大文件：

```bash
find games/<slug> -type f -size +20971520c -printf '%s %p\n' | sort -rn
```

> 说明：Pages 单文件上限为 **25 MiB**；仓库自带的分片脚本 `tools/split_large_files.py` 的阈值是 **20 MiB**（`LIMIT = 20 * 1024 * 1024`），留了余量。只要检测出超过 20 MiB 的文件，就按下面 A 处理；全部不超过就按 B 处理。

### A. 有文件超过阈值（> 20 MiB，必然涉及 > 25 MiB 上限）→ 拆分

1. 把整个 `game-cf/games/<slug>/` 拷贝到 `game-pages/games/<slug>/`。
2. 在 `game-pages` 仓库根目录运行分片脚本：

   ```bash
   python3 tools/split_large_files.py
   ```

   脚本会把超过 20 MiB 的文件切成每片 16 MiB 的 `split-assets/.../*.pNN.bin`，写入/更新 `split-assets/manifest.json`（含大小、sha256、分片列表），并删除原大文件。线上访问原路径时由 `_worker.js` 按清单顺序流式拼接返回（支持 `Range` 分段请求），网页端无需改动。
3. 同步首页：把更新后的 `index.html`（新游戏条目 + 总数）放到 `game-pages/index.html`。

### B. 没有文件超过阈值 → 直接拷贝

1. 不需要拆分、不需要运行分片脚本。
2. 把 `game-cf/games/<slug>/` 原样拷贝到 `game-pages/games/<slug>/`。
3. 同步首页：把更新后的 `index.html`（新游戏条目 + 总数）放到 `game-pages/index.html`。

> 提示：两个本地仓库的文件可能是硬链接共享的，直接原地改 `index.html` 会同时改到两边；建议先删除目标文件再拷贝，或拷贝后再确认另一边内容符合预期。

## 第 3 步：执行推送

### ① 推送原版仓库（game-cf）

```bash
cd game-cf
git add games/<slug> index.html
git commit -m "新增《游戏名》（<slug>）并完成离线本地化"
git push origin main
```

### ② 推送 Pages 版仓库（game-pages）

```bash
cd game-pages
git add games/<slug> index.html split-assets tools 2>/dev/null
git commit -m "新增《游戏名》（<slug>）：分片版更新"   # 未拆分时写「同步新游戏 <slug>」
git push origin main
```

### ③ 部署 Pages 线上站点（wrangler 直传，推送 Git 不会自动部署）

```bash
cd game-pages
wrangler pages deploy . --project-name game-pages --branch main
```

### ④ 上线验证

- 打开 `https://game.ssure.net/`：确认总数已更新、新游戏卡片出现、封面正常；
- 打开 `https://game.ssure.net/games/<slug>/`：确认无 404 / 无报错、解锁与进入游戏正常；
- 若走了拆分：确认大文件请求返回 200（由 `_worker.js` 拼接），`split-assets/manifest.json` 已包含对应条目；
- 若走了直接拷贝：确认 `game-pages` 中该游戏文件与 `game-cf` 完全一致。

## 一页速查

```
下载并本地化到 game-cf → 检测 games/<slug> 是否 >20 MiB
 ├─ 有 → 拷到 game-pages → python3 tools/split_large_files.py → 同步 index.html
 └─ 无 → 直接拷到 game-pages（含 index.html）
→ 推送 game-cf、推送 game-pages → wrangler pages deploy → 线上验证
```
