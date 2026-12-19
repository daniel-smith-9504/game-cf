# Nemurimouto · 离线网页复刻版 (Web Remake v0.11c)

用本地 Windows 版（`win_c.zip`）与 Android APK（`nemurimouto_v0.11c_android.apk`）两套文件互相配合逆向、**重写的可玩游戏本体**。
纯静态 HTML/CSS/JS，**不联网、不使用 itch.io 官方 HTML5/WebGL 页面**，所有素材与剧本随包携带。

> 18+ 提示：本作包含成人向文字与视觉内容。请确认你已年满 18 周岁并在当地法律允许的范围内使用。
> 版权归原作者 pachipoi 所有，仅供个人学习与离线收藏，请勿二次分发素材。

---

## 一、怎么运行

浏览器出于安全策略不允许 `file://` 页面 `fetch()` 本地 JSON，所以请用下面任意一种方式启动（本质都是在本目录起一个静态文件服务器）：

| 系统 | 方法 |
| --- | --- |
| Windows | 双击 `启动.bat`（需要已安装 Python 3；没有的话装一个，或参考下方“任意静态服务器”） |
| macOS | 双击 `start.command`（首次可能要右键→打开） |
| Linux / 终端 | `./start.sh` |
| 任意 | 在本目录执行 `python3 -m http.server 8137`，然后用浏览器打开 `http://127.0.0.1:8137/` |

启动后：18+ 确认 → 标题画面（继续 / 新游戏 / 关于）→ 输入名字 → 原版序章 → 进入 30 天日常循环。

## 二、玩法（网页复刻版）

- **一天 5 个时段**（早晨/上午/午后/傍晚/夜晚），每个行动消耗 1 时段，用完自动进入次日；也可以随时“睡觉”直接跳到下一天。
- **地点**：房间 / 客厅 / 厨房 / 浴室 / 街道，各有专属背景 + Live2D 模型。
- **聊天**：从符合原版条件的话题里选（地点、爱意/欲望等级进度、心情区间、前置剧情、一次性/可重复），对话是原版 Ink 剧本，由 inkjs 原样执行。
- **送礼 / 商店**：26 件原版道具（中英文名称与说明），每日限购、唯一物品、永久加成、临时效果、两件特殊道具（猫耳比基尼 / R18 同人本，需欲望 Lv.6 触发专属剧情）。
- **工作**：30 个原版委托/培训（C/B/A/S 按人脉 0/60/150/300 解锁）；自由职业接单→推进回合→结算报酬与人脉；培训提升专业/效率/人脉。效率换算公式与上限取自反编译的 `WorkBalance`。
- **数值**：爱意 / 欲望阈值 `90 / 200 / 330 / 480 / 660 / 910 / 1250 / 1710 / 2380 / 5680`（取自 `RelationshipStatLevels`）；心情 <70 / <50 时正向收益衰减 15% / 30%（取自 `MoodRules`）。
- **剧情事件**：爱意 4 个（90/200/330/480）、欲望 8 个（90/200/330/480/660/910/1250/1710）达到门槛自动触发，播放原版 `Event_love_0N` / `Event_desire_0N` Ink 剧本，并解锁后续话题。
- **亲亲**：完成“亲一下脸颊”话题后解锁 `KissInteraction`；爱意/欲望 ≥990 解锁 `Loved` / `Naked` 剧本。
- **结局**：第 30 天结束进入结算（按爱意/欲望等级给出精简结局），可进入无尽模式继续或从第 1 天重开。
- **自动存档**：保存在浏览器 localStorage（键 `nemuri_remake_save_v1`），菜单里可立即保存 / 返回标题 / 删除存档 / 切换 中文·English。
- **音频**：BGM/SFX/语音根据 Ink 里的 `playBGM` / `playSFX` / `say` / `sayA` 调用，在 `assets/audio/index.json` 里模糊匹配并播放。

## 三、逆向来源与两套文件如何配合

| 内容 | 来源 | 说明 |
| --- | --- | --- |
| 程序逻辑（数值规则、目录、枚举、SO 字段） | Windows 版 `Nemurimouto_Data/Managed/Assembly-CSharp.dll` | ilspycmd 反编译阅读：`GameManager`、`DialogueManager`、`RelationshipStatLevels`、`MoodRules`、`EndingRules`、`WorkCatalog`、`WorkBalance`、`DR*SO` 等 |
| 游戏数据（道具/聊天条件/工作/场景定义） | Windows 版 Addressables `resources.assets` + `definitions` 包 | UnityPy 读出 MonoBehaviour 原始字节，再用 TypeTreeGeneratorAPI 按 6000.3.18f1 的构建类型树解码（`ItemSO`、`EffectSupplySO`、`EffectStartDialogueSO`、`ChatData`、`WorkCatalog` 等）→ `assets/game/{items,chats,work_jobs}.json` |
| 剧情（76 个 Ink JSON） | 两版共有的 `gamecontent-storydefinitions` bundle | TextAsset 原样导出到 `assets/game/ink/`，inkjs 2.3.0 直接运行 |
| 语言表（1558 条术语） | Windows 版 `resources.assets` 中的 I2 Localization 源 | 自写字节解析器解出 8 种语言，网页版使用 英文原文 + 中文（中文缺项自动回落英文）→ `assets/game/loc.json` |
| Live2D / 背景 / CG / 音频 | APK 与 Windows 版资源交叉核对提取 | `assets/live2d/models/*`（11 个模型）、`assets/bg`（21）、`assets/cg`（24）、`assets/audio`（296） |
| 前端运行时 | npm 安装后本地化 | Live2D Cubism Core 5.0.0、pixi.js 6.5.10、pixi-live2d-display 0.4.0（cubism4 构建）、inkjs 2.3.0，均放在 `vendor/` |

APK 与 Windows 包同为 Unity 6000.3.18f1 Addressables 构建：Windows 版用于反编译 C# 逻辑和读取带类型树的 definitions / 语言表，APK 用于核对资源清单与补充资源；剧情 bundle 两包一致，取其一即可。

## 四、已实现 / 未实现（如实说明）

**已实现**
- 30 天日程循环、地点切换、聊天筛选与 Ink 对话（含选项）、自动关系事件、送礼、商店、背包、打工/培训、自动存档、精简结局、无尽模式、中英文切换、Live2D 渲染（表情随心情/好感变化、视线跟随、拖拽缩放）、BGM/语音/音效。

**未实现（与原版 Unity 工程的差距）**
- 原版触摸互动/H 小游戏的操作环节、CG 画廊演出与 `cg`/`face`/`sprite` 等表现层指令（这些外调在 `js/dialogue.js` 里是空实现，仅保留对白与选项）。
- 天赋树（Talents）与临时效果的具体回合结算（部分道具的临时效果只显示不结算）。
- 原版精确的 UI 动效、Live2D 表情/动作轨道、原版第 30 天后的完整结局演出。
- 部分依赖特殊交互置位的状态（如 `touchedOutside`、`cameInsideSleeping`、`pansuSeenByOthers`）没有对应操作入口，因此极少数后续话题/事件可能无法解锁。
- 部分 Live2D 模型自带原画底板（如房间躺姿、客厅躺姿），是素材本身的组成，不是渲染错误。

## 五、目录结构

```
Nemurimouto_WebRemake/
├─ index.html            入口（18+ 门 → 标题 → 游戏主界面 → 对话 → 结局）
├─ css/style.css         全部样式
├─ js/live2d.js          Live2D 舞台（PIXI + cubism4）
├─ js/dialogue.js        Ink 运行时 + 对话 UI（绑定原版外调函数）
├─ js/game.js            游戏状态机、存档、行动、商店、工作、事件、结局、音频匹配
├─ vendor/               cubism core / pixi / pixi-live2d-display / inkjs
├─ assets/
│  ├─ game/              loc.json chats.json items.json work_jobs.json ink/*.json
│  ├─ live2d/            11 个模型 + thumbs
│  ├─ bg/ cg/            背景与 CG
│  └─ audio/             bgm/voice/sfx + index.json
├─ start.sh / start.command / 启动.bat
└─ README.md
```

## 六、与旧交付的关系

之前交付的 `Nemurimouto_OfflineWeb`（资源查看器：看 Live2D / CG / 听音乐）是“素材浏览器”，不是游戏；本目录 `Nemurimouto_WebRemake` 是按“把游戏复刻一遍”重做的**可玩版本**，两者互不依赖。
