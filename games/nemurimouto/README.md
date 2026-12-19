# Nemurimouto · 离线典藏版（v0.11c）

> 从本地下载的 **Android APK** 与 **Windows 版（win_c.zip）** 中逆向提取素材、重组而成的**纯静态离线网页**。
> **不包含** itch.io 官方的 HTML5 / WebGL 页面，全部资源来自你本地的两个游戏文件；**运行时零联网请求**。

---

## 一、怎么打开（重要）

本页面用 `fetch()` 读取模型与清单文件，**不能直接双击 `index.html`（file:// 协议会被浏览器拦截）**，必须通过任意本地静态服务器打开。

### 方式 A：Windows 一键启动（推荐）

双击 **`启动.bat`**。脚本会在 8765 端口启动一个只监听本机 `127.0.0.1` 的静态服务器，并自动打开浏览器。

> 需要系统里有 Python 3（[python.org](https://www.python.org/downloads/) 安装时勾选 *Add python.exe to PATH*，或 Microsoft Store 搜索 Python）。
> 若 8765 端口被占用，脚本会自动尝试 8766–8770。

### 方式 B：macOS / Linux 一键启动

```bash
./start.sh
```

同样会自动起服务并尝试打开默认浏览器（端口被占用时自动顺延）。

### 方式 C：手动起服务

在 `Nemurimouto_OfflineWeb` 目录下执行任意一条：

```bash
python3 -m http.server 8765
# 或
python -m http.server 8765
# 或
npx serve -l 8765 .
```

然后浏览器访问 <http://127.0.0.1:8765/>。

### 浏览器要求

- 建议 **Chrome / Edge / Firefox 最新版**（需 WebGL2；开启「硬件加速」效果最佳）。
- 首次进入某个 Live2D 模型时需要解码 4096×4096 贴图，低配机器可能等 1–3 秒（有加载遮罩）。
- 若模型区域全黑：请在浏览器设置里打开硬件加速，或换 Chrome/Edge 再试。

---

## 二、里面有什么

| 板块 | 数量 | 说明 |
| --- | --- | --- |
| **Live2D 角色** | 11 个模型 | 原版 `.moc3`（v4/v5）+ 透明 WebP 贴图，Cubism Core 5 实时渲染。可拖拽平移、滚轮缩放、鼠标视线跟随、8 种表情预设（参数插值过渡）、自动摇曳、呼吸开关、一键复位 |
| **CG 画廊** | 24 张 | 2048×1152 级全彩图，点击进入灯箱，支持 `←/→` 翻页、`Esc` 关闭；可切换「模糊预览」 |
| **场景背景** | 21 张 | 原版背景图（卧室、街道、浴室、教室……），同样支持灯箱 |
| **音乐 · 语音** | 296 段 | BGM 11 首 + 语音 170 条（按 日常 / Desire / Love / 序章 分组）+ 音效 115 条，全部 MP3。底部固定播放器：上一首 / 播放暂停 / 下一首 / 拖动进度 / 音量 / 循环，列表内可按名称搜索 |
| **逆向笔记** | — | 页面内 `逆向笔记` 标签页记录了这次「两个文件怎么配合」的完整思路 |

### Live2D 模型清单

| # | 中文名 | 资源代号 | 原始画布 |
| --- | --- | --- | --- |
| 01 | 床边坐姿（默认） | `lwd_flt_cut` | 6000 × 10000 |
| 02 | 被窝睡眠 | `lwd_cut` | 5000 × 8835 |
| 03 | 沙发躺姿 | `lwd_couch` | 6000 × 10000 |
| 04 | 书桌背影 | `lwd_bck` | 6000 × 10000 |
| 05 | 地板躺姿 | `lwd_pzr_cut` | 10000 × 7000 |
| 06 | 侧身 | `lwd_bob_cut` | 8000 × 6779 |
| 07 | 猫娘装 | `lwd_nkbkn` | 7000 × 10000 |
| 08 | 近景特写 | `lwd_exhbtonsm` | 6000 × 10000 |
| 09 | 卫生间 | `lwd_toilet` | 6000 × 10000 |
| 10 | 粉发少女 | `bcc_cut` | 5000 × 8483 |
| 11 | Q 版背影 | `chibi_outside` | 5000 × 8000 |

### 操作小抄

- **Live2D**：鼠标移动 = 视线跟随；按住拖动 = 平移；滚轮 = 缩放；右侧滑块也可调倍率；`复位` 回到默认构图。
- **表情预设**：自然 / 微笑 / 害羞 / 惊讶 / 生气 / 困倦 / 眨眼 / 闭眼 —— 直接驱动模型参数（眼、嘴、眉、脸颊、眼球），带缓动过渡；若模型没有某个参数会自动跳过。
- **CG / 背景**：点任意卡片打开灯箱，左右方向键翻页，`Esc` 或点空白处关闭。
- **音频**：任意列表项点击即播；底部播放器全局常驻，切换标签页不会中断播放。

---

## 三、目录结构

```
Nemurimouto_OfflineWeb/
├─ index.html                 单页入口（5 个标签页 + 18+ 入口提示）
├─ css/style.css              全套深色粉紫主题、响应式样式
├─ js/app.js                  全部前端逻辑（无框架、无构建步骤）
├─ vendor/
│  ├─ cubism4.min.js          pixi-live2d-display 0.4.0（Cubism 4 运行时封装）
│  ├─ live2dcubismcore.min.js Live2D Cubism Core for Web 5.0.0
│  └─ pixi.min.js             pixi.js 6.5.10（WebGL2 渲染）
├─ assets/
│  ├─ live2d/
│  │  ├─ models/<id>/         model.moc3 + texture_0X.webp + model3.json
│  │  └─ thumbs/<id>.jpg      模型选择面板的 300×400 缩略图（本页渲染后截取）
│  ├─ cg/                     24 张 CG + index.json
│  ├─ bg/                     21 张背景 + index.json
│  └─ audio/{bgm,voice,sfx}/  296 段 MP3 + index.json
├─ 启动.bat                   Windows 一键启动
├─ start.sh                   macOS / Linux 一键启动
└─ README.md                  本文件
```

所有路径均为**相对路径**，整个文件夹可以随意拷贝、改名、放 U 盘，只要通过本地服务器打开即可。

---

## 四、这是怎么做出来的（简述）

1. **两套文件分工**：`win_c.zip`（Windows / Mono）里有可读的 `Assembly-CSharp.dll` 与完整的 Addressables 包，是主力提取源；`.apk`（ARM64 / il2cpp）资源清单与之一致，用来交叉核对，确认模型、贴图版本、CG、音频完全对得上。
2. **Live2D**：`moc3` 不在独立文件里，而藏在模型 prefab 的 `CubismMoc._bytes` 字节数组里，按原样导出；贴图是 4096×4096 的 BC7 Texture2D，解码后转带透明通道的 WebP；贴图顺序从 `CubismRenderController._renderers → _mainTexture` 与 drawable 的 `textureIndices` 对照还原，写回 `model3.json`。
3. **CG / 背景**：优先导完整 `Texture2D`；只存在于 SpriteAtlas 的图集，按基底 Sprite 坐标从 4096 图集里裁回整图。
4. **音频**：`AudioClip` 解码成 WAV → ffmpeg 转 192k MP3，文件名与分组保留原资源名。
5. **前端**：纯静态 HTML/CSS/JS，`pixi.js` + `pixi-live2d-display` + `Live2D Cubism Core 5`，无后端、无 CDN、无任何联网请求；表情与动作是在运行时直接读写模型参数实现的，不依赖原游戏的剧情脚本。

详细过程见页面里的 **「逆向笔记」** 标签页。

---

## 五、声明

- 本离线页仅用于**个人学习、备份与离线收藏**；所有角色、美术、音乐、语音版权归原作者 **pachipoi** 所有，请勿二次分发原始素材。
- 页面内**包含成人向视觉内容与语音**，仅限已满 18 周岁且所在地法律允许的访客使用。
- 与 itch.io 官方版本无关，也没有使用官方的 HTML5 / WebGL 构建。
- 如果喜欢本作，请前往 itch.io 支持原作者。