# B站 Toy 游戏本地化流程


本文记录把 B 站 Toy 小游戏加入本合集、去除三连/关注检测并保证纯静态离线可玩的完整流程，后续新增游戏直接照此执行。

> **适用范围（重要）**：本文第 2~8 节涉及的「解锁脚本注入」「三连/关注检测处理」「`index.html` 的强制通过」**只适用于 B 站 Toy 游戏**（那些带关注、点赞、投币、收藏校验的作品）。非 B 站 Toy 游戏（如 itch.io 官方 Unity WebGL、RPG Maker MZ 等自带网页版的作品）**不要**在 `index.html` 里注入解锁脚本或 `toyAuth` 强制跳转，保持官方原版 `index.html` 即可。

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

## 5. 移除跳转与三连/关注检测（仅 B 站 Toy 游戏）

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

### 5.6 新版 SDK 的 `isSupport()` 校验与 provider 短路

`shangdiyoudianxian`（上帝有点闲）用的是新版 Toy SDK 形态：先 `sdk.isSupport(name)` 判断能力，再调 `getAuthorRelation()` / `getVideoUserActions()`。注入桩要补三处：

- 桩里 `isSupport` 必须返回 `Promise.resolve(true)`，否则游戏直接 `fail('不支持')`，压根不会调用后面两个方法；
- 游戏用 `document.createElement('script')` 懒加载 SDK，离线时 `onerror` → `fail('网络失败')`。除了把 `script.src` 指向 `_ext/...`，在 `officialToy()` 的 `if(pending) return pending;` 后加一行短路更稳：

  ```js
  if(window.toy&&typeof window.toy.isSupport==='function'&&window.toy.__toyStub){return Promise.resolve(window.toy);}
  ```

  桩安装时给 `window.toy.__toyStub=1`，定时重装时一并补回（真实 SDK 若加载成功会整对象覆盖，标记会丢）；
- 该游戏还校验稿件一致性：`item.aid===issue.aid`、`item.bvid===target`。而它调用 `getVideoUserActions` 只传 `{videos:[{bvid}]}`，桩拿不到 aid，会被判 `稿件不符`。桩里要按 bvid 回填真实 aid：

  ```js
  var KNOWN={'BV16hmRz4EUf':117799829707056};
  var aid=(v&&typeof v==='object'&&(v.aid||v.av))||KNOWN[bvid]||0;
  ```

另外本作 `officialToy()` 开头有 `if(location.protocol!=='https:') return Promise.reject(Error('请在站内打开'));`，本地 http 预览会直接失败，必须删掉这一行（同 5.4 的本地环境短路）。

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
| 解锁状态显示「请在站内打开」 | 游戏里 `location.protocol!=="https:"` 直接 reject | 删掉该行判断 |
| 关注已解锁但三连仍锁 | `getVideoUserActions` 只传 bvid，游戏校验 `item.aid` | 桩里按 bvid 回填真实 aid |
| 桩装好了仍报「不支持」 | 新版 SDK 先走 `isSupport(name)` | 桩里 `isSupport` 返回 `true` |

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
| `colette-loop` | 科莱特轮回（コレットループ） | RPG Maker MZ、System.json 术语、插件赌场文案、正文批量汉化、localforage 存档 |
| `dunner-sister` | 与阴郁系妹妹共度的常识改写生活（ダウナー系妹と過ごす常識改変生活） | RPG Maker MZ、资源加密（*.png_/`*.ogg_`，16 字节头 + 16 字节 XOR）、界面与标题汉化、1120×750 |
| `shangdiyoudianxian` | 上帝有点闲 | B 站 Toy，单文件 1MB HTML；新版 SDK `isSupport()` 校验、https 限制、稿件 aid 校验 |
| `shangdi` | 上帝模拟器 | B 站 Toy，单文件 530KB HTML + `audio/peace.mp3`、`audio/war.mp3`；注入桩的 `isSupport` 只对 `getAuthorRelation`/`getVideoUserActions`/`getUserProfile` 返回 true（`share`/`sharePicture` 走本地兜底）；`getChargeUnlock` 需返回 `{status:"ok",data:{unlocked:true}}` 才解锁金身；不加载真实 `toy-sdk.js`（会覆盖桩） |
| `city-metro-simulator` | 城市地铁模拟器 | B 站 Toy，index.html + style.css + boot-map.js + coverage.js + metro.js + trees.js（街景树 bake）+ avenue.webp/portrait.webp 背景 + `cities/<hash>.js` 768 个城市 DLC 全量；自带 `toy-sdk.js` 有 `if(!window.toy && …)` 保护，无需移除；通行证门槛 `Hv()` 用 `getAuthorRelation` + `getVideoUserActions`（关注/点赞/收藏，不看投币）核验 `BV1FsUVz5EiL`；`getUserProfile` 需顶层 nickname（游客模式 localStorage 存档） |
| `vp` | 虫洞｜体素池核｜测试版 | B 站 Toy，Vite/React 打包，`assets/` 下 31 个 JS/CSS/Worker + `icons/` + `CHANGELOG.json`/`LICENSE.json`/`THIRD_PARTY_NOTICES.json`；关注门控 `Ci()` 只需 `getAuthorRelation`（isFollowing/isAuthor），`isSupport` 只放行三个接口即可；主包内作者封面图与 toy-sdk.js 外链改写为 `_ext/`；`voxpool.shao.fun/api/reports` 为可选遥测保持原样 |
| `deadcraft` | DeadCraft | B 站 Toy，Vite/React 单主包（assets/index-*.js 2.5MB + 105 个 MP3 + 贴图/字体）；运行时判定 `jA()` 的 `local-web` 改为 `bilibili-web` 让注入桩生效；关注门控 `checkAuthorFollowStatus` 需 `getAuthorRelation` 返回 `isAuthor/isFollowing`；三连奖励 `checkAuthorVideoTripleActions` 依赖 `getAuthorVideoRange` 返回带 DeadCraft 标题的合法 BV 视频 + `getUserProfile`/`getAuthorProfile`（作者 mid 1439869603）|
| `radar-shadow` | 雷达暗影 | B 站 Toy，index.html + 4 个 CSS + 11 个 JS；`js/toy-bridge.js` 关注门控只需 `getAuthorRelation`（isFollowing/isAuthor）与 `getUserInfo` 缺失回落；`isSupport` 只放行三个接口即可；顶层跳转已删、真实 `toy-sdk.js` 不加载，只保留 `#toy-sdk` 元素引用 |
| `zhuhai-airshow-2026` | 特技飞行员模拟器 | B 站 Toy，Three.js 航展飞行模拟；入口经 `<template id="airshow-resources">` 动态加载 40+ JS/CSS（含 `vendor/compat`、`assets/compat` 旧浏览器兼容包）；`toy-community.js` 关注/点赞/投币/收藏奖励要求 `isSupport('getCloudStorage')` 为 true 才恢复存档、`getUserID` 无需；注入桩额外放行 `getCloudStorage/setCloudStorage/getRankList/submitScore` 等；`toy-layout.js` 依赖 `#toy-sdk` 元素存在，改成惰性占位即可 |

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



## 12. RPG Maker MZ 游戏（`colette-loop` / 科莱特轮回）

合集里第一款非 B 站 Toy 的游戏，引擎是 RPG Maker MZ 导出的 NW.js 工程，资源**未加密**（没有 `*.png_` 这类重命名），可以直接当静态站点托管。

### 12.1 目录与约定差异

```
games/colette-loop/
├── index.html          # MZ 入口（SceneManager 启动）
├── js/                 # rmmz_*.js 与 plugins/
├── data/               # System.json、Map001~125.json、CommonEvents.json…
├── img/ audio/ effects/ fonts/ css/ icon/
├── saves/              # 4 个 .rmmzsave，供 import-save.html 导入
├── cover-poster.jpg    # 标题画面
├── cover-icon.png      # 128×128 图标
├── meta.json           # 本作自定义字段（slug/title/engine/game_id…）
└── import-save.html    # 浏览器端存档导入页
```

与 Toy 类游戏的区别：没有 `_ext/`（无外链资源）、没有 Toy SDK、`meta.json` 是本作自定义的（记录 `engine`、`game_id`、窗口尺寸等），`index.html` 就是 MZ 原生入口，不需要注入 Toy 的解锁/三连脚本。**按文首「适用范围」：非 B 站 Toy 游戏不需要 `index.html` 的强制通过（`toyAuth` 门禁）**——早期接入的 `colette-loop` / `dunner-sister` 曾注入过该守卫，保留现状不再改动；新接入的非 Toy 作品保持官方原版 `index.html`，不要加。首页 `ITEMS` 条目带 `tags`，首个 tag 决定它落在哪个分类组。

### 12.2 先看 `data/System.json` 的 `advanced`

```json
{"gameId": 99587687, "mainFontFilename": "NotoSansSC.woff2",
 "numberFontFilename": "komorebi-gothic.woff", "fontSize": 26,
 "screenScale": 1, "windowOpacity": 192, "optDrawTitle": false}
```

- `gameId` 决定浏览器存档的键前缀（`rmmzsave.<gameId>.<name>`），改存档页时要对齐；
- `locale` **故意保持 `ja_JP`**：部分插件用 `$gameSystem.isJapanese()` 决定显示日文还是英文文案，改成 `zh_CN` 会让这些界面变英文；
- 窗口固定 816×624，封面按 4:3 出图正好。

### 12.3 术语、消息与插件文案

1. `System.json` 的 `terms.basic / commands / params / messages`、`armorTypes / elements / equipTypes / skillTypes / weaponTypes` 全量替换成中文；`gameTitle` 改中文，并同步 `package.json` 的 `window.title` 与 `index.html` 的 `<title>`；
2. 插件里写死的玩家可见文案（本项目是赌场插件 `Tatsu_BlackJack.js`、`Tatsu_HighAndLowVerMZ.js` 的下注、要牌/停牌/双倍、`YOU WIN`、`はい`/`いいえ` 等 28 处）逐条替换；注释、参数键名、插件命令名、调试日志**不动**；
3. 改完 js 用 `node --check` 过一遍。

### 12.4 字体

把 `fonts/NotoSansSC.woff2` 放进 `fonts/`，`advanced.mainFontFilename` 指向它，`fallbackFonts` 补 `Noto Sans SC, Microsoft YaHei, PingFang SC, sans-serif`；`numberFontFilename` 可保留原数字字体以维持数字手感。

### 12.5 标题画面

原日文 logo「コレット／ループ」是手绘字形，直接擦字会连天空、云和砂漏一起糊掉。做法是**保留原 logo**，在右下空白处叠一行中文名（中心约 51.5% × 42.5%，字号 38，旋转 −4°）：Pillow 画粉紫渐变文字 + 5px 白描边（用 `ImageChops.subtract(dil, mask)` 做膨胀环）+ 高斯投影，再合成回 `img/titles1/*.png`。

### 12.6 正文与数据表的批量汉化

1. **抽取**：遍历 `data/*.json`，把每个字符串按 JSON 指针记进 jsonl（`id` / `file` / `path` / `kind` / `ja`）。本项目 24,824 条、39.7 万字，去重后 12,345 条；
2. **保护控制符**：`\C[n]`、`\N[n]`、`\V[n]`、`\I[n]`、`\{`、`\}`、`\.`、`\|`、`\!`、`\>`、`\<`、`\^` 先替换成 `Z0Z`、`Z1Z` 之类占位符，译完再逐个还原，否则控制符会被当成正文翻掉；
3. **翻译引擎选择（踩坑记录）**：离线环境只剩本地模型可用，而 **NLLB-200 直接日→中质量不可用**——`大丈夫コレット？` 被译成「丈夫科莱特？」、`治療してあげるわ` 被译成「治疗，给你一个」，且约 7% 的短句会退化成标点/字重复串（`，，，，，`）。改成两段式 pivot：`Marian opus-mt-ja-en`（日→英）→ `NLLB-200 600M`（`eng_Latn`→`zho_Hans`），同一个句子变成「你没事吧，科莱特？」「我会治疗你」。beam 从 4 降到 2 后吞吐从 1.2 提到约 1.9 片段/秒，质量肉眼无差；
4. **专名处理要换思路**：pivot 管线里，把人名替成 `XKA` 这类字母令牌会让 Marian 整句崩掉（`コレット、こんなところで…` 直接输出 `(Laughter)`）。最终做法是**人名照常送进模型**，译后按异译表归一（`科尔特`/`柯莱特`/`科雷特` → `科莱特`，`利米尔`/`莱梅尔` → `利缪尔`，`伊拉` → `艾拉`）；纯名字片段（`コレット`、`リミュエル`）直接查表，不进模型；
5. **短句单独建表**：`はい`/`いいえ`/`戻る`/`見てみる` 这类 UI 与感叹碎片，机翻最不靠谱（`はい` → 「是的，是的」、`じー…。` → 「,这是一个好事」）。这类高频短句走固定译表，命中率约 1,300 条 / 8,900 次出现，既准又省算力；
6. **控制符按段切分**：不再用 `Z0Z` 占位（pivot 下占位符会被英译吃掉），改成按正则 `\C[n]` 切段——控制符原样保留，只把文字段送进模型，再按原顺序拼回；
7. **过滤插件参数样句**：`セル数 = 4`、`36:ダメージ`、`行の高さ = 0` 这类是插件参数/配置文本，不是剧情，正则识别后直接跳过，避免把配置值译成动作；
8. **按行切分**：MZ 的对话用 `\n` 断行，按行切段单独翻译，再按原结构 `\n` 拼回，保证排版不乱；
9. **回填**：按 `path` 逐层定位写回，落盘用 `json.dumps(..., ensure_ascii=False, separators=(",", ":"))`，与原文件风格保持一致（MZ 不要求缩进）；
10. **专有名词表**：道具/武器/防具/技能/状态/敌人/地图名的名称与说明单独维护译名表，按 `ja → zh` 字符串直接替换，比机翻稳定得多；
11. **边界**：露骨性描写段落按约定不翻译，原样保留日文，并输出 `未译清单_露骨.txt`（本项目 276 条）；
12. **断点续跑**：片段级缓存 `zh_units3.jsonl`（`{"p": 原片段, "z": 译文}`），外层 shell 循环反复拉起脚本直到达到目标行数——这台机器会不定期重启，`/tmp` 里的模型目录随之丢失，重启后需从 HF 缓存 `cp -L` 重建（约 55 秒）；
13. **验收**：`name` / `description` / `displayName` 等字段不允许残留假名；正文另用 `check_body.py` 按「露骨跳过 / 参数样式 / 未译」三分类统计残留学名，前两类属预期，第三类必须为 0。动画名、公共事件名、事件页名属于编辑器内部字段，可以保留日文。

### 12.7 网页化

删掉 NW.js 相关文件（`*.exe`、`*.dll`、`*.pak`、`icudtl.dat`、`v8_context_snapshot.bin`、`swiftshader/`、`locales/`、`package.json`），919 MB → 693 MB；用 `icon/icon.png` 转一份多尺寸 `favicon.ico`，消掉浏览器对 `/favicon.ico` 的 404。

### 12.8 存档互通

桌面端存档在 `save/<name>.rmmzsave`；浏览器端 MZ 走 localforage（IndexedDB），键格式为 `rmmzsave.<gameId>.<name>`（见 `js/rmmz_managers.js` 的 `StorageManager.forageKey`）。`import-save.html` 的做法：

```js
const buf = await (await fetch(`saves/${name}.rmmzsave`)).arrayBuffer();
await localforage.setItem(`rmmzsave.99587687.${name}`, new Blob([buf]));
```

四个文件（`file1` / `global` / `config` / `titleInfo`）逐个写入，另配「清除已导入存档」按钮。注意 `gameId` 必须与 `data/System.json` 的 `advanced.gameId` 一致，否则游戏读不到。

### 12.9 验证清单（MZ 专用）

1. 所有 `data/*.json` 能 `JSON.parse`，可见字段无残留假名；
2. 资源引用静态校验：把 2530 个 `img/`、`audio/` 引用逐个落盘比对，缺失必须为 0；
3. `js/` 下 151 个文件全部 `node --check`，启用插件无缺失文件；
4. 本地起静态服务器，逐 URL 探测 `index.html`、`js/main.js`、`data/System.json`、字体、标题图、`saves/*.rmmzsave`、`import-save.html` 全部 200；
5. 浏览器实跑看 Network：应为 0 失败；无头/软件渲染环境没有 WebGL 时，`SceneManager.checkBrowser` 会停在 `Your browser does not support WebGL.`，这属于环境限制，需在有 GPU 的浏览器里验收画面；
6. `import-save.html` 点一次导入，用 DevTools → Application → IndexedDB 确认 4 条 `rmmzsave.99587687.*` 的字节数与源文件一致。

## 13. 加密资源版 RPG Maker MZ（`dunner-sister` / 与阴郁系妹妹共度的常识改写生活）

同样引擎，差别在于这款**开了资源加密**：`img/`、`audio/` 下的文件都带 `_` 后缀（`*.png_`、`*.ogg_`），密钥在 `data/System.json` 的**顶层** `encryptionKey`（不是 `advanced` 里），本项目是 32 位十六进制串。

```json
{"hasEncryptedImages": true, "hasEncryptedAudio": true,
 "encryptionKey": "d1cb93965d9ef357b5b5b9fb9bb6128b"}
```

### 13.1 解出来才能做封面

MZ 的加密**不是整文件异或**，而是「16 字节容器头 + 前 16 字节载荷异或 + 其余原样」：

```
raw[0:16]   = "RPGMV" + 版本号，明文，不参与解密
raw[16:32]  = 载荷前 16 字节，与 key 逐字节异或（key 循环）
raw[32:]    = 明文
```

所以正确解法是 `dec = bytes(raw[16:32][i] ^ key[i%16]) + raw[32:]`。若把整段载荷都异或（`raw[16:]` 全解），PNG 签名会对、但 `IHDR` 的宽高会变成乱码——`file` 会报 `PNG image data, -775186442 x 1570697657`，这正好是「多解了一段」的特征。标题图解出来 1120×750，居中裁 4:3 出 `cover-poster.jpg`，`icon/icon.png` 缩 128×128 出 `cover-icon.png`。

### 13.2 与 `colette-loop` 的差异

| 项 | colette-loop | dunner-sister |
|---|---|---|
| 资源加密 | 无 | 有（`*.png_` / `*.ogg_`） |
| `/tmp` 走静态托管 | 可直接 | 可直接（浏览器端由 `rmmz_core.js` 解密） |
| 浏览器端存档键 | `rmmzsave.99587687.*` | `rmmzsave.73717338.*` |
| 窗口 | 816×624 | 1120×750 |
| 汉化范围 | 界面 + 名称 + 正文 | 界面 + 系统消息 + 标题（正文留日文） |

### 13.3 网页版必须走 http

加密资源靠 XHR 拉取再解密，`file://` 下会被同源策略拦掉，表现是黑屏。包内保留了 `启动游戏.bat` / `启动游戏.command` / `serve.py` 三选一，托管到 Pages/Vercel 时这些本地启动件不进仓库。

### 13.4 验收

1. `data/System.json` 能 `JSON.parse`，`terms.commands` / `terms.params` / `terms.messages` 全为中文；
2. 标题图 `img/titles1/title.png_` 按 13.1 的方式解开能出 1120×750 的 PNG；
3. 起本地静态服务，`index.html`、`js/main.js`、`data/System.json`、`data/dataEx/*`、`fonts/NotoSansSC.woff2`、`img/titles1/title.png_`、`audio/*` 抽样全部 200；
4. 首页卡片 `dunner-sister` 有 `cover-poster.jpg` 与 `cover-icon.png`，`meta.json` 的 `game_id` 与 `System.json` 的 `advanced.gameId` 一致（73717338）。
