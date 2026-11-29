"use strict";

const LOCATIONS = {
  pc: { name: "此电脑", icon: "pc", path: ["此电脑"] },
  docs: { name: "文档", icon: "documents", path: ["此电脑", "文档"] },
  downloads: { name: "下载", icon: "download", path: ["此电脑", "下载"] },
  pictures: { name: "图片", icon: "pictures", path: ["此电脑", "图片"] },
  disk: { name: "本地磁盘 (C:)", icon: "drive", path: ["此电脑", "本地磁盘 (C:)"] },
  logs: { name: "系统日志", icon: "folder", path: ["此电脑", "本地磁盘 (C:)", "系统日志"] },
  recovery: { name: "恢复分区 (D:)", icon: "drive", path: ["此电脑", "恢复分区 (D:)"] },
  trash: { name: "回收站", icon: "trash", path: ["桌面", "回收站"] },
  bait: { name: "不要点我", icon: "folder", path: ["桌面", "不要点我"] },
  drafts: { name: "草稿", icon: "folder", path: ["桌面", "不要点我", "草稿"] },
  archive: { name: "异常档案", icon: "archive" },
  chat: { name: "QQ 离线记录", icon: "chat" },
  browser: { name: "离线浏览器", icon: "web" },
  finale: { name: "恢复控制台", icon: "terminal" },
  search: { name: "搜索这台电脑", icon: "search" }
};

const FILES = {
  readme: {
    name: "先读我.txt", icon: "note", where: "bait", size: "1 KB",
    text: "如果机器开始替你说话，去看它从哪里学会的。\n\n我把删除的东西留在回收站，把没说出口的东西留在草稿里。能压成 ZIP 的异常都有一段原始记录。等最后一段回来，你要决定把它交给谁。\n\n今晚 23:47，断网。拔掉网线以后，这些通知还是没停。"
  },
  chatlink: {
    name: "聊天备份索引.link", icon: "chat", where: "bait", size: "2 KB",
    text: "离线聊天索引 // 本地备份\n\n恢复 QQ 离线记录后，可检索群聊和私信。恢复操作只读取磁盘上的旧记录。",
    action: ["chat", "恢复聊天记录"]
  },
  snapshot: {
    name: "11月18日_工作台.txt", icon: "note", where: "docs", size: "3 KB",
    text: "17:12　社团作品展示，纸桥的投影切错两页。\n18:04　我把他解释的那段静音，剪成十四秒。\n19:26　灰鹭问能不能拿去做热榜。\n20:01　我刷新了一次，下面有四百多条回复。\n\n原始视频里，他一直在说投影线松了。"
  },
  rules: {
    name: "受理回执模板.txt", icon: "note", where: "docs", size: "2 KB",
    text: "申诉需要原始链接、传播链和未篡改的时间戳。\n公开附件时应打码，当事人的联系方式只留在受理方的留存副本中。\n\n回执会退回到这台离线机器。"
  },
  cachelink: {
    name: "新闻缓存.link", icon: "web", where: "downloads", size: "4 KB",
    text: "旧站点的离线快照已下载，包含热榜、原帖和更正页。浏览器图标恢复后会出现在桌面。",
    action: ["browser", "恢复离线浏览器"]
  },
  missing: {
    name: "原片_校验单.txt", icon: "note", where: "downloads", size: "1 KB",
    text: "14 秒的文件只有画面。原始记录长 03:12，含完整声音。两份文件曾被起了同一个名字。\n\n校验人备注：如果群里只剩一个版本，先查回收站。"
  },
  photograph: {
    name: "无人的山谷.jpg", icon: "image", where: "pictures", size: "1.4 MB",
    text: "纸桥的摄影作业。角落的备注只有一句。\n\n「第二颗星旁边有一架飞机。你看得出来吗？」", picture: true
  },
  fragments: {
    name: "截屏_标红处.txt", icon: "note", where: "trash", size: "6 KB",
    text: "转帖把画面里的校徽圈成了红色。下一张图里，红圈挪到他胸口的姓名条上。\n\n还原可以把这份记录移到桌面旁的文档目录。",
    action: ["restore", "还原到文档"]
  },
  unedited: {
    name: "被裁掉的对白.txt", icon: "note", where: "trash", size: "2 KB",
    text: "［原始音轨，00:27］\n「我的投影线松了，等我几秒。」\n［01:03］\n「我把完整版本发群里吧。」\n\n这两句话都没出现在后来被转发的短片里。",
    flag: "source"
  },
  wish: {
    name: "收件人_留空.txt", icon: "note", where: "drafts", size: "2 KB",
    text: "我想撤掉视频、澄清经过。拜托别把我的号码和家里地址贴进声明。\n\n还有一件事。我想听到那个做第一份剪辑的人自己说，他删掉了什么。\n\n—— 纸桥",
    flag: "wish"
  },
  blank: {
    name: "回复草稿.txt", icon: "note", where: "drafts", size: "1 KB",
    text: "「大家都转了，我只是——」\n光标在第九个字后面闪了一个小时。\n\n文件批注：删掉前半句，从「我剪掉了原话」开始写。"
  },
  listener: {
    name: "监听器状态.log", icon: "terminal", where: "logs", size: "8 KB",
    text: "[23:47:00] 链路已断开。\n[23:47:02] 缓存回放进程仍在写入。\n[23:47:06] 出站队列为空。\n[23:47:07] 有人按下了转发。\n[23:47:07] 来源：本机。\n\n故障注释：只有压缩可切断回放。删除异常会让缓存重新生成。"
  },
  checkpoint: {
    name: "恢复说明.txt", icon: "note", where: "recovery", size: "2 KB",
    text: "撑到清晨五点就能结束值守。八份主线证据收齐后，天亮时可以打开恢复控制台。\n\n物理时钟从 23:47 继续走。缓存里的时钟停在了 23:47。连续敲四下右下角的时钟，看看它还记得什么。"
  }
};

const EVENTS = [
  { id: "clip", name: "短片副本（99+）.lnk", where: "pc", label: "此电脑 · 设备区", icon: "note", trace: "0 字节 · 快捷方式 (99)", effect: "echo", archive: "01_失真副本.zip",
    title: "失真副本", text: "十四秒。一次停顿被循环了十二遍。第十三遍出现了完整声音：「投影线松了，等我几秒。」\n\n剪辑项目所有者：本机用户。"
  },
  { id: "mentions", name: "@你 × 437", where: "desktop", label: "桌面", icon: "note", trace: "437 条未读", effect: "echo", archive: "02_未读声浪.zip",
    title: "未读声浪", text: "有人问原片，有人要他的地址。后来所有消息都开始使用同一个句式。\n\n通知共 437 条。系统识别出其中 312 条来自复制粘贴。"
  },
  { id: "recall", name: "撤回失败.txt", where: "trash", label: "回收站", icon: "note", trace: "删除日期　明天 23:47", effect: "blood", archive: "03_撤回失败.zip",
    title: "撤回失败", text: "一次本地删除成功。传播副本：28。\n\n在原帖消失后，有人把删帖截图称为「已经认了」。纸桥试过解释两次，两次都被当成新的素材。"
  },
  { id: "letter", name: "私信_未发送.txt", where: "bait", label: "不要点我", icon: "note", trace: "修改时间　23:47:61", effect: "blood", archive: "04_未寄出的信.zip",
    title: "未寄出的信", unlock: "chat", text: "23:41　你有原片吧。\n23:43　你能把你剪掉的那句发出来吗。\n23:47　我关掉消息了。\n\n三个写入时间。发送记录为空。"
  },
  { id: "ghost", name: "消息重影", where: "chat", label: "QQ 离线记录 · 群聊", icon: "chat", trace: "23:47　你还在电脑前吗？", effect: "blood", archive: "05_消息重影.zip",
    title: "消息重影", unlock: "browser", text: "「看看热闹」「大家都在发」「我没说什么重话」。\n\n这些辩解来自不同账号，最后却指向同一台负责剪辑的机器。灰鹭在 20:08 撤回过置顶消息。"
  },
  { id: "mirror", name: "热榜镜像.html", where: "browser", label: "离线浏览器 · 热榜快照", icon: "web", trace: "第 0 名　最后更新于明天", effect: "echo", archive: "06_热榜镜像.zip",
    title: "热榜镜像", text: "热度曲线往上走。更正投递的曲线没有动。\n\n网页离线缓存写入规则：新内容能覆盖旧内容，但已打开的镜像各自保留了一份。"
  },
  { id: "wall", name: "壁纸重影", where: "wallpaper", label: "桌面壁纸 · 窗格投影", icon: "image", trace: "显示缓存", effect: "echo", archive: "07_第零张壁纸.zip",
    title: "第零张壁纸", text: "桌面本该只有蓝色的窗格。错位的像素下面，藏着纸桥留给同桌的摄影作业。\n\n照片作者：林屿。拍摄地点：风停之前的山谷。"
  },
  { id: "origin", name: "转发源.log", where: "logs", label: "此电脑 · C 盘 · 系统日志", icon: "terminal", trace: "写入者　本机用户 / 本机用户", effect: "blood", archive: "08_转发源.zip",
    title: "转发源", text: "第一份删去原音的文件由本机生成。首发者请求抹去署名，本机自动恢复了原始校验。\n\n这条日志附带一份声明空白件。现在可以写下当晚究竟发生了什么。"
  }
];

const coreEvents = EVENTS.slice();
EVENTS.push(
  { id: "clock", name: "不存在的日期", where: "clock", label: "任务栏 · 日期", icon: "note", trace: "11 月 31 日", effect: "echo", archive: "09_第31天.zip", title: "第 31 天", text: "日期栏坚持今天是十一月三十一日。每当有人把旧帖重新顶起，日历就多算一天。纸桥已经在同一天解释了十七次。" },
  { id: "carbon", name: "不要点我 (2)", where: "carbon", label: "桌面 · 文件夹副本", icon: "folder", trace: "副本的影子朝着光源", effect: "echo", archive: "10_复写纸.zip", title: "复写纸", text: "两份文件夹大小完全相同。第二份里没有原片，只有一句被复制了八千次的「我也听说了」。" },
  { id: "capacity", name: "负数磁盘", where: "disk", label: "此电脑 · C 盘", icon: "drive", trace: "剩余 437 GB，共 100 GB", effect: "blood", archive: "11_负数磁盘.zip", title: "负数磁盘", text: "磁盘账本把每一次删除计作一次新增。多出来的三百多 GB 全是纸桥的澄清截图，每张都被截掉了最后一句。" },
  { id: "portrait", name: "合照里多了一人.jpg", where: "pictures", label: "图片 · 摄影作业", icon: "image", trace: "拍摄人数 0　识别人脸 1", effect: "blood", archive: "12_画外人.zip", title: "画外人", text: "林屿拍的是一座空山。那张盯着镜头的脸来自围观者的屏幕反光。照片背面留下一枚手指按住转发键的印子。" },
  { id: "typing", name: "对方正在输入", where: "dm", label: "QQ 离线记录 · 纸桥私信", icon: "chat", trace: "此账号已经离线 1,461 天", effect: "echo", archive: "13_输入中.zip", title: "输入中", text: "打字指示灯反复亮起。缓存恢复出一条从未发送的回复：「你们问的问题，我昨天已经答过了。」" },
  { id: "redact", name: "被涂黑的更正", where: "correction", label: "离线浏览器 · 更正与申诉", icon: "web", trace: "原文每显示一行就被覆盖一行", effect: "blood", archive: "14_遮住的原话.zip", title: "遮住的原话", text: "黑条下面是完整的投影故障说明。网页模板只把道歉的那一行留在了可见区域。" },
  { id: "pointer", name: "第二个鼠标指针", where: "pointer", label: "桌面 · 游标残影", icon: "note", trace: "正在替你转发", effect: "echo", archive: "15_第二只手.zip", title: "第二只手", text: "鼠标拔掉后，记录里又多了一次点击。签名是「大家」。校验页上却只有本机用户一人的登录凭据。" },
  { id: "reflection", name: "删掉的那句话.txt", where: "docs", label: "文档 · 镜像文字", icon: "note", trace: "请从另一边读", effect: "echo", archive: "16_倒过来的字幕.zip", title: "倒过来的字幕", text: "把字幕从右往左读，才看见原本的疑问句：「你听过前半段吗？」这句话在第一份转发里被改成了句号。" },
  { id: "glassprint", name: "桌面上的指印", where: "glass", label: "桌面 · 屏幕玻璃", icon: "image", effect: "echo", archive: "17_玻璃后的手.zip", title: "玻璃后的手", text: "拇指在错误的一边。指印粘在玻璃内侧，最密的一块刚好盖住了撤回键。缓存有 37 次重复点击，全发生在作者请求停止转发之后。" },
  { id: "rewind", name: "倒放的声轨", where: "downloads", label: "此电脑 · 下载", icon: "note", effect: "echo", archive: "18_倒放声轨.zip", title: "倒放声轨", text: "进度条走回零秒后，波形还在动。恢复器把旁观者的笑声和纸桥的原始对白分成两轨。最早的副本只导出了笑声。" },
  { id: "overprint", name: "自己出现的批注", where: "file:snapshot", label: "此电脑 · 文档 · 11月18日_工作台.txt", icon: "note", effect: "echo", archive: "19_本人批注.zip", title: "本人批注", text: "批注作者显示为你。旧版本说「我只点了一次」，新版本每过几秒就补出一个点。最后一次保存来自上传界面关闭之后。" },
  { id: "witness", name: "缓存里的新回复", where: "post", label: "离线浏览器 · 原帖历史版本", icon: "web", effect: "blood", archive: "20_第438条回复.zip", title: "第 438 条回复", text: "回帖时间是这一秒，作者是本机用户。所有人都在问是谁发的，日志里只有一个账号真正按过发送。" },
  { id: "seat", name: "多出来的用户图像", where: "recovery", label: "此电脑 · 恢复分区", icon: "image", effect: "blood", archive: "21_第二张椅子.zip", title: "第二张椅子", text: "恢复分区里有一张登录快照，只标记了一名用户。第二张椅子上的轮廓来自数百张转发者头像的叠印。" }
);

const EGGS = {
  clock: { name: "23:47 的来信", clue: "照着恢复分区的留言，连续敲四下时钟。", text: "如果能听懂那些安静的声音，点第四下的时候就停一停。\n\n［未发送］明天我还想去拍照。" },
  photo: { name: "第二颗星", clue: "图片文件里有一颗很暗的星。", text: "第二颗星右边确实有一架飞机。纸桥替你在暗处画了一个圈。\n\n背面留着一句话：「这张给你，不要上传。」" },
  local: { name: "回送地址", clue: "离线浏览器也认识本机的回送地址。", text: "请求地址 127.0.0.1。回信来自当年最后一个使用这台电脑的人。\n\n「如果能重来，请把那句话剪回去。」" }
};

const ENDINGS = {
  dawn: { name: "守到天亮", desc: "05:00。屏幕边缘的血丝褪了。最后一双眼睛闭上时，任务栏里跳出了清晨的第一分钟。你守住了这台电脑。", hint: "在第四个异常出现前收容异常，生存至次日 05:00。" },
  crash: { name: "内存转储", desc: "第四个异常挤进桌面，所有窗口一起停止了响应。已经压缩的证据留在了档案里。", hint: "同时留下四个未收容的异常。" },
  wipe: { name: "恢复出厂", desc: "开机以后连壁纸都换了。旧帖还在别处被转发，这台机器只剩一张干净的空桌面。", hint: "在恢复控制台选择清空本机。" },
  repost: { name: "二次传播", desc: "原样公开的压缩包进入了新一轮传播。有人从截图里抄出那个电话号码。评论说，这一次终于有了完整素材。", hint: "在恢复控制台选择原样公开。" },
  pending: { name: "待补充材料", desc: "受理回执回到了工作站。对方还需要原始证词，或当事人关于隐私的具体请求。这一次，你知道去哪里找。", hint: "材料不齐时提交打码证据。" },
  repair: { name: "归还原话", desc: "撤帖申请已受理。你的说明只有四行，第一行写着「我剪掉了他的原话」。后来收到一条私人消息：「这一次，可以到此为止了。」", hint: "读过回收站的原始对白与草稿中的请求，再提交打码证据。" },
  secret: { name: "风停之前", desc: "清晨，回送通道收到一张新照片。第二颗星旁没有飞机，远处有他拍到的第一束晨光。照片权限写着「仅你可见」。", hint: "完成归还原话，并找到全部三条隐藏记录。" }
};

const CHAT = {
  group: { name: "放映室 · 12 人", code: "群", messages: [
    ["灰鹭", "19:26", "片子太长，把他停住的那段单独剪出来。"],
    ["本机用户", "19:34", "发了。音轨关掉比较好玩。"],
    ["放映室", "20:08", "灰鹭撤回了一条置顶消息。"],
    ["纸桥", "20:12", "完整视频还在，我发给谁可以澄清？"],
    ["放映室", "23:47", "聊天记录在此处断开。"]
  ] },
  dm: { name: "纸桥", code: "纸", messages: [
    ["纸桥", "22:38", "你要看我拍的山吗？第二颗星边上那一下是飞机。"],
    ["纸桥", "22:53", "听说有人把我家电话也发出来了。我想把帖子撤掉。"],
    ["本机用户", "23:40", "我看一下。"],
    ["纸桥", "23:47", "你还在电脑前吗？"]
  ] },
  self: { name: "发给自己的备份", code: "备", messages: [
    ["本机用户", "23:38", "保存原始音轨，明天写说明。"],
    ["本机用户", "23:47", "如果页面一直刷，去下载文件夹里找新闻缓存。"]
  ] }
};

const PAGES = {
  home: { name: "本地热榜快照", url: "archive.local/trending", tag: "热榜快照 · 20:08", title: "十四秒的视频在一小时内被转发了 437 次", text: "旧站的热榜把这条内容留在了第一位。原帖已经撤回，标题仍在许多页面的缓存里。", links: ["post", "correction"] },
  post: { name: "原帖历史版本", url: "archive.local/post/437", tag: "历史版本 · 19:36", title: "有人拿到完整片段吗？", text: "第一条高赞回复引用了剪辑后的画面。发布者曾两次编辑标题，把疑问句改成了断言。评论区缓存含隐私信息，离线索引已遮盖。", links: ["home", "correction"] },
  correction: { name: "更正与申诉", url: "archive.local/correction", tag: "更正页 · 23:47", title: "关于流传视频的说明", text: "原始录制时长三分十二秒。纸桥在等待重新接通投影线。本站保留申诉入口及复核回执，公开材料需先打码。", links: ["home", "post"] }
};

const ITEM_SECTIONS = {
  docs: [["资料", ["snapshot", "rules"]]],
  downloads: [["本地下载", ["cachelink", "missing"]]],
  pictures: [["照片", ["photograph"]]],
  bait: [["随手留下的东西", ["readme", "chatlink", "drafts"]]],
  drafts: [["未发送", ["wish", "blank"]]],
  disk: [["目录", ["logs", "docs", "downloads"]]],
  logs: [["系统记录", ["listener"]]],
  recovery: [["恢复记录", ["checkpoint"]]]
};
