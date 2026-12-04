# B站 Toy 游戏本地化流程


本文记录把 B 站 Toy 小游戏加入本合集、去除三连/关注检测并保证纯静态离线可玩的完整流程，后续新增游戏直接照此执行。

## 1. 项目结构约定

每个游戏放在 `games/<slug>/`：

```
games/<slug>/
├── index.html          # 游戏入口，已注入解锁脚本、已本地化外部依赖
├── meta.json           # api.bilibili.com/x/toy/detail 的原始返回（face 改为本地路径）
├── cover-poster.jpg    # 对应 meta.data.poster_url
├── cover-icon.png      # 对应 meta.data.icon_url
├── cover-share.png     # 对应 meta.data.share_icon_url
├── _ext/<host>/<path>  # 原外链资源（Toy SDK、作者头像等）
└── ...                 # 游戏自身静态文件（保持原始相对路径）
```

根目录 `index.html` 里的 `ITEMS` 数组负责登记卡片，顺序无所谓，标题用 `meta.data.title`。

## 2. 解析分享链接

B 站短链重定向后取出 toy slug：

```bash
curl -sIL -o /dev/null -w '%{url_effective}\n' 'https://b23.tv/xxxxxxx'
# -> https://www.bilibili.com/toy/<slug>/index.html?...
```

注意多个短链可能指向同一游戏（本次 7 个链接只有 6 个不同 slug），先按 slug 去重。

元数据：

```bash
curl -s 'https://api.bilibili.com/x/toy/detail?slug=<slug>' -o meta.json
```

`data.url` 是 B 站详情页，不是游戏本体。

## 3. 找到真正的游戏地址

### 3.1 公开游戏

抓取 `https://www.bilibili.com/toy/<slug>/index.html`，找：

```html
<iframe src="https://www.bilibilitoy.com/toy/<slug>/<toy_id>-v<build>/index.html">
```

这个 iframe 地址才是游戏本体。`toy_id` 等于 `meta.data.id`。

### 3.2 登录墙游戏（reason: watermark）

部分游戏详情页只返回一个 577 字节的「登录提示」页，没有 iframe。此时：

1. `meta.data.id` 是 toy_id；
2. build 号需要探测：`HEAD` 请求对 bilibilitoy 一律返回 405，必须用 `GET`；
3. 不存在的 build 返回 `302`，真实 build 返回 `200`。

`build` 号通常与海报/图标上传编号或发布时间接近，可以在预估区间内扫描：

```bash
seq 55000 59000 | xargs -P 80 -I{} sh -c '
  c=$(curl -s -o /dev/null -w "%{http_code}" \
    "https://www.bilibilitoy.com/toy/<slug>/<toy_id>-v{}/index.html");
  [ "$c" = "200" ] && echo "HIT {}"'
```

本次实例：

- bilibilios：`57497486367744-v57095`
- windows10：`45238278419456-v59673`

扫描时务必用 `GET`，`302` 视为未命中；不要用 HEAD 判断。

## 4. 全量镜像资源

以游戏根目录为基准递归下载所有被引用的 js / css / html / 图片 / 音频 / 视频 / 字体 / json。推荐写一个爬虫：

1. 把 `index.html` 及入口脚本加入队列；
2. 对文本文件用正则找出 `"..."`、`'...'`、`url(...)` 中的相对路径；
3. 忽略 `http`、`//`、`data:`、`#`、含 `${` 或 `+` 的运行时拼接；
4. 以引用文件所在目录解析相对路径，`/` 开头则视为游戏根目录；
5. 下载后继续扫描，直到没有新文件。

### 4.1 必须额外处理的动态引用

静态正则抓不到下面这些写法，需要在源码里搜索并手动展开：

- `APPS.map(a => 'apps/' + a + '.js')`
- `CSS.map(c => 'css/' + c + '.css')`
- `['a', 'b'].concat(APPS)`
- `const APP_CSS = APP_JS.filter(...)`
- `'assets/icons/' + file`
- `BASE + 'sym/' + name + '.svg'`
- `BASE + 'mime/' + mime + '.png'`
- `'icons/places/' + name + '.png'`

典型例子：

- BiliBiliOS 每个系统的 `shells/<id>/index.js` 用 `.map()`/`.concat()` 生成脚本列表，10 个系统共 275+ 个文件，否则 iOS / iPadOS 会直接启动失败。
- Ubuntu 的图标是动态拼的：`icons/sym/*.svg`、`icons/mime/*.png`、`icons/apps/*.png`、`icons/places*/…`。
- Windows10 的应用图标集中在 `js/icons.js` 的 `APPICON_FILES` 映射里，另有 `assets/icons/user.png` 等模板字符串引用。
- 星际导航有 `assets/voice/{female,male}/*.mp3`，共 24 个语音片段 × 2。

### 4.2 外链本地化

所有外链资源放到 `_ext/<host>/<path>`，并改写引用：

```text
https://s1.hdslb.com/bfs/seed/toy/app/sdk/toy-sdk.js
-> _ext/s1.hdslb.com/bfs/seed/toy/app/sdk/toy-sdk.js
```

注意还有协议相对写法 `//s1.hdslb.com/...`（Windows10 就是这种）。

作者头像下载后，把 `meta.json` 的 `user_info.face` 改成 `_ext/...` 本地路径；海报/图标/分享图分别另存为三个 cover 文件。

其他可选外链（B 站空间、百度/Bing、地图瓦片、作者自建 LLM 代理等）保持原样即可，离线时失败但不影响启动。

## 5. 移除跳转与三连/关注检测

### 5.1 删除顶层跳转

游戏页常带：

```html
<script>if(window.self===window.top){window.location.replace("https://www.bilibili.com/toy/...");}</script>
```

必须整段删除，否则本地直接打开会跳回 B 站。

### 5.2 注入统一解锁脚本

从任意一个已完成游戏（如 `games/mmywgtf/index.html`）提取两段脚本：

- 头部的 `<script>...__toyUnlockInstalled...</script>`
- 尾部的 `<script>...__toyUnlockTimers...</script>`

注入位置：

- 顶部脚本放到 `<head>` 后第一个位置；
- 底部脚本放到 `</body>` 前。

它做的事情：

- 覆盖 `getAuthorRelation` / `getVideoUserActions` / `getUserProfile` / `getAuthorProfile` / 云存档 / 排行榜等 Toy SDK 方法；
- 关注、点赞、投币、收藏一律返回已完成；
- 定时重新安装，防止真实 SDK 后加载覆盖；
- 自动点击含「检查 / 验证 / 核验 / 检测」字样的按钮。

如果所有游戏都有这两段脚本，首页「已去除三连/关注检测」的声明就成立。

### 5.3 处理 SDK 覆盖竞态

真实 `toy-sdk.js` 是异步加载的，可能在下述时机覆盖 `window.toy`：

- 页面初始化后立即检查关注 → 拿到真实 SDK 的失败结果，之后不再重查；
- 解锁脚本虽然每 200ms 重装，但业务代码不会自动重试。

处理办法：

- 把游戏初始化时的首次关注检查延迟 600ms 左右（化学实验室 `init()` 即如此处理）；
- 或给检查逻辑加一次延时重试。

### 5.4 游戏自己的本地环境判断

有的游戏把 localhost 当作「本地预览」，主动禁用关注校验：

```js
const localPreview = ["localhost", "127.0.0.1"].includes(location.hostname)
  || location.protocol === "file:";
if (window.toy && !localPreview) { ... }
```

本地化时要删掉这些短路条件（本次改了化学实验室的 `resolveAuthorProfile`、`checkFollowStatus`、`navigateToAuthorSpace` 三处），让注入的 SDK 桩生效。

### 5.5 纯前端硬编码闸门

- BiliBiliOS：`core/gate.js` 的 `quick()` 直接 `return true;`，并在文件里注明「本地化：已去除三连/关注检测」。该游戏使用自己的 `OSSim.toy` postMessage 封装，非 iframe 环境本来就会放行，打补丁是双保险。
- Windows10：`js/activation.js` 通过 `toy.getAuthorRelation()` 自动激活；注入 SDK 桩后会自动写成专业版并隐藏水印，无需改业务代码。

## 6. 登记到合集首页

在根 `index.html` 的 `ITEMS` 末尾追加：

```js
{"slug": "zhenghe", "title": "大明航海模拟器",
 "cover": "games/zhenghe/cover-poster.jpg", "author": "", "desc": ""}
```

并更新副标题里的「共 N 款游戏」。本次从 45 款增加到 51 款。

## 7. 验证清单

本地启动：

```bash
cd /workspace && python3 -m http.server 8000
```

用无头浏览器（puppeteer-core + 本地 Chrome）逐页检查：

- `console` error、`pageerror`；
- `response.status >= 400` 的 URL；
- 页面标题、关键按钮/画布/桌面是否出现；
- 关注闸门是否已消失、器材/功能是否解锁；
- 存档标记（如 Windows10 的 `localStorage.win10_activation`）是否为 active。

重点：

- BiliBiliOS 有 10 个系统，必须逐个跑
  `?os=xp|win7|win10|win11|ubuntu|chromeos|macos|ios|ipados|android&fast=1`，
  检查每个系统都能进入桌面且无 404；
- 99U 是重型 WebGL 页面，`page.evaluate` 可能超时，需要把 `protocolTimeout` 调大；
- 无关噪音：`/favicon.ico` 404、视频/音频 `ERR_ABORTED` 属于正常；
- 真正的缺资源会表现为大量 `404 /games/<slug>/...`，按 URL 补下载即可。

## 8. 部署

全部资源使用相对路径，无后端依赖：

- `python3 -m http.server` 可直接预览；
- 整个仓库作为纯静态站点上传 Vercel 即可；
- 注意单个文件不要超过 100MB（本项目最大的郑和视频约 18MB）。

## 9. 踩坑速查

| 现象 | 原因 | 处理 |
|---|---|---|
| b23 链接解析出 404 | slug 拼错或链接失效 | 重新解析 effective URL |
| 详情页只有「登录提示」 | 游戏被登录墙保护 | 用 API 取 toy_id，扫描 build 号 |
| HEAD 探测全 405 | 服务器拒绝 HEAD | 改用 GET，302=不存在，200=命中 |
| 本地打开跳回 B 站 | 顶层 redirect 脚本 | 删除 `window.self===window.top` 整段 |
| iOS/iPadOS 启动失败 | `.map()`/`.concat()` 资源没镜像 | 展开数组，逐个下载 CSS/JS |
| Ubuntu 图标全 404 | 图标路径运行时拼接 | 从 `ui.js` 提取 sym/mime/apps/places 名单 |
| 关注校验一直失败 | 真实 SDK 覆盖了注入桩 | 延迟首次检查 / 补重试 |
| 本地预览仍显示「未关注」 | 代码里 `localPreview` 短路 | 删掉该条件 |
| 授权按钮报错读不到身份 | `getUserProfile` 返回结构不匹配 | 桩里同时提供顶层和 `data` 字段 |
| 大游戏测试脚本超时 | 主线程被 WebGL 占满 | 增大 puppeteer `protocolTimeout` |
| 爬虫下载到 gzip 原始字节 | 服务端返回 `Content-Encoding: gzip` | 请求头加 `Accept-Encoding`，按 `Content-Encoding` 解压 |
| 静态正则抓不到 ES Module 依赖 | `import ... from './x.js?v=1'` 带 query | 正则需允许扩展名后接 `?query` |
| 模块内 `./assets/x.png` 404 | 浏览器按**文档根**解析 `img.src`，非模块目录 | 资源放游戏根 `assets/`，别放 `js/assets/` |
| 离线排行榜空白 | 注入的 SDK 桩 `getRankList` 返回 `[]`，游戏本地兜底分支走不到 | 桩返回空时回落为「你 (本地记录)」 |
| 封面图在首页不显示 | 卡片用 `loading="lazy"`，视口外不请求 | 属正常，非缺资源 |

## 10. 本次新增游戏索引

| slug | 名称 | 备注 |
|---|---|---|
| `Interstellar-navigation` | 星际导航 | 身份授权、多语音包 |
| `huaxueshiyanshi` | 化学实验室—交互式虚拟实验 | 需移除 localhost 预览锁 |
| `zhenghe` | 大明航海模拟器 | 95MB，含视频/字体/大量美术 |
| `99U63U2Re7H0AMRB` | 堆顶频谱 · 3D音频可视化 | WebGL，assets/textures |
| `bilibilios` | BiliBiliOS 多系统模拟器 | 10 个系统、按需加载、gate.js |
| `windows10` | Windows 10 复刻 | 关注自动激活专业版、图标映射 |
| `frog-stacky-dash` | 小跳蛙叠砖迷宫 3D | Three.js、ES Module、bili-gate.js 全版本闸门 |
| `whatif-cut` | 指数之切 | Three.js + 后期处理、platform.js 关注/点赞/收藏闸门 |

## 11. ES Module + Three.js 类游戏要点

`frog-stacky-dash` 是典型代表（`js/*.js` 为 ES Module，`lib/three.module.min.js` 为本地 Three.js）：

1. 入口 `<script type="module" src="./js/main.js?v=1.6.3">`，静态抓取要同时覆盖
   `import ... from './x.js?v=1'` 形式；
2. `config.js` 里 28 张小跳蛙图 + 10 张硬币图 + 2 首 BGM 的路径是 `./assets/...`，
   写在 `js/config.js` 里但**按文档根解析**，资源必须放游戏根 `assets/`；
3. 三连闸门集中在 `js/bili-gate.js`（`BiliGateManager`），本地化做法：
   在构造函数里直接把 `save.fullUnlocked / startShield` 置真并补发解锁金币，
   再 `persistSave(false)`，这样无尽/竞速/步数模式、皮肤图鉴、工坊全部可用，
   右上角「🔓 完整版」按钮也会被自动隐藏；
4. `getRankList` 桩返回空数组时，游戏的「你 (本地记录)」兜底分支进不去，
   需在 `getLeaderboard` 里对空榜做一次回落。

`whatif-cut`（指数之切）是同类的单入口 Module 游戏：

1. 只有一个 `main.js` + `vendor/`（three、jsm 后期处理、GLTFLoader），
   `.map()`/动态 `import('./models_land.js')` 这类引用要单独确认已下载；
2. 闸门不在 main.js 里，而在 `platform.js` 的 `initSocial()`（关注/点赞/收藏），
   `main.js` 用 `GATE_LIVE` 总开关控制是否拦：本地化时直接改 `const GATE_LIVE = false;`；
3. `platform.js` 顶部硬编码 `https://s1.hdslb.com/.../toy-sdk.js`，要改成
   `_ext/s1.hdslb.com/...`；它只在 `localhost / 127.0.0.1 / ''` 时跳过加载，
   部署到 Vercel 后会真的去拉 SDK，所以必须本地化；
4. 技能图标清单是运行时读 `assets/icons/icons.json` 再拼 `assets/icons/<id>.png`，
   静态正则抓不到，要按 json 名单批量下载（本作 30 张）；
5. 加载画面 `Loading` 会等 `preloadModels()` 里的 GLB 解析，软件渲染的无头浏览器
   下可能耗时 20~35 秒，验证时要放宽等待，别误判成卡死。


