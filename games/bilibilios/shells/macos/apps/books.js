/* ===========================================================
   macOS 应用 · 图书
   侧栏：主页 / 图书商店 / 有声书商店；书库：全部、想读、已读完、图书、有声书、PDF；我的合集（可新建、重命名、删除）
   商店："获取"免费书、购买付费书 → 进入书库；详情页可试读、加入想读
   阅读窗口：分页排版（按钮/方向键/点按页边翻页）、字号、主题（白/米色/灰/夜间）、字体、目录、书签、进度百分比（持久化）
   有声书：底部播放条（进度可拖动、暂停、倍速、前后跳）；右键：标为已读完 / 移到合集 / 从书库移除
   书名、作者、正文全部为原创虚构内容
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  const NS = OSSim.ns.macos;
  const { esc, clamp } = OSSim.u;

  /* ---------------- 书目（全部虚构，正文为原创） ----------------
     k: book | audio | pdf；st: 封面样式 0-5；price: 0 = 免费；ch: [[章节名, [段落…]]]；audio: dur 分钟、narr 朗读者、parts 章节 */
  const BOOKS = [
    { id: 'lighthouse', t: '云上的灯塔', a: '江屿', k: 'book', g: '小说', c: ['#1d4e89', '#7fb7e6', '#fff4c9'], st: 0, price: 0,
      desc: '一座海岛上的灯塔守护人，在灯塔改成自动航标灯之前的最后一个冬天，等来了一位背着画板的不速之客。两个陌生人之间缓慢展开的友谊，让孤岛重新亮起了灯。',
      ch: [['第一章　最后一个冬天', ['岛上的灯塔已经亮了六十一年。老许守着它的第三十个冬天，港务局寄来一封信，说明年开春，灯塔就要换成自动的航标灯，不再需要人了。',
        '他把信折好，压在煤油灯下面。窗外的海是铁灰色的，风从缝隙里钻进来，吹得墙上的潮汐表一页一页翻动。他想，还有一个冬天，足够做完很多事，也足够什么都不做。',
        '傍晚他照例爬上一百二十七级台阶，擦镜片，上油，点灯。光柱扫过海面的时候，远处有一艘小船在浪里起伏，像一片不肯沉下去的叶子。']],
        ['第二章　不速之客', ['第二天清晨，那艘小船靠上了码头。下来的是个背着画板的年轻人，裤脚湿到膝盖，冻得说不出完整的句子。',
          '老许给他倒了一碗姜汤，没有问他从哪里来。岛上很少有客人，客人也很少说实话，这是他在岛上学会的第一件事。',
          '年轻人说他想画灯塔，画它亮着的样子。老许说那你得快一点，开春以后，它就不归人管了。年轻人愣了一下，低头把姜汤喝完，说：“那我就画一个冬天。”']],
        ['第三章　灯下的人', ['他们很快有了默契。白天年轻人在礁石上支起画板，老许修补渔网；傍晚两个人一起爬台阶，一个点灯，一个看灯。',
          '有一天夜里起了大雾，灯光照出去只有几十米。老许拉响了雾笛，低沉的声音一遍一遍滚过海面。年轻人问他，这么大的雾，真的有船能听见吗？',
          '老许说，听不听得见是船的事，响不响是灯塔的事。说完他又拉了一下，雾里好像真的有一声回应，很远，很轻，像谁在黑暗里点了点头。']]] },
    { id: 'south', t: '南方以南', a: '苏木', k: 'book', g: '散文', c: ['#e76f51', '#f4a261', '#fff1dc'], st: 4, price: 0,
      desc: '作者在南方小城生活十年写下的随笔：骑楼、凉茶铺、台风天，和永远晒不干的衣服。',
      ch: [['骑楼下的雨', ['南方的雨是没有预告的。上一秒还是晴天，下一秒整条街的人都挤到了骑楼底下，彼此点点头，像是被同一场雨请来做客。',
        '骑楼下有卖凉茶的铺子，铜壶擦得发亮，老板娘一边舀茶一边看天，说这雨最多下一刻钟。她说得很准，这座城市的雨，她大概听了四十年。',
        '我在那里躲过很多次雨，也喝过很多碗苦得皱眉的凉茶。后来离开了，才发现想念的不是雨，是那一刻钟里，一街陌生人安安静静站在一起的样子。']],
        ['晒不干的衣服', ['回南天来的时候，墙壁会出汗，镜子起雾，衣服晾三天也还是潮的。北方来的朋友问我怎么受得了，我说受不了也得受，南方人就是这样一边抱怨一边过日子。',
          '母亲有她的办法：把衣服挂在风扇前，把木炭放进米缸，把报纸塞进鞋里。那些办法未必有用，但做着做着，天就晴了。',
          '我现在住的城市干燥得多，衣服一晚上就能晾干。有时候收衣服，摸到那种干脆的触感，反而会愣一下，好像少了点什么。']]] },
    { id: 'fold', t: '时间的褶皱', a: '林深', k: 'book', g: '科普', c: ['#2b2d42', '#8d99ae', '#edf2f4'], st: 3, price: 0,
      desc: '从影子到原子，从钟摆到卫星，一本写给所有人的“时间”小书：我们是怎样一步步学会测量那个看不见的东西的。',
      ch: [['第一章　一秒有多长', ['我们习惯说“一秒钟”，好像它是世界上最确定的东西。可是在很长的历史里，人们并不知道一秒到底有多长，只能把一天分成若干份，再把每一份继续切小。',
        '影子、流水、摆锤，人们一次次换用更稳定的东西来计时。每一种方法都比上一种更精确，也都带着各自的麻烦：阴天看不见影子，冬天的水会结冰，钟摆会随温度热胀冷缩。',
        '今天最精密的钟依靠原子内部的振动来计时，误差小到几千万年才差上一秒。人类花了很长时间，终于找到一把足够稳定的尺子，去量那个看不见、摸不着的东西。']],
        ['第二章　快一点的时间', ['有一个听起来像科幻的事实：放在高处的钟，会比放在地面的钟走得快一点点。差别小到日常生活完全察觉不到，但精密的仪器可以测出来。',
          '这是因为引力会影响时间的流逝。离地球越近，引力越强，时间就流得越慢。在轨道上运行的导航卫星必须考虑这种差别，否则定位误差会一天天累积起来。',
          '所以，下次站在楼顶看日落时，可以想一想：此刻你的时间，正比楼下的人快上那么一丁点。']]] },
    { id: 'summer', t: '夏夜十七度', a: '白鹭', k: 'book', g: '小说', c: ['#ff6b6b', '#ffd166', '#fff8e7'], st: 1, price: 25,
      desc: '考试结束的那个夏夜，四个少年骑车穿过半座城市，去看一场据说永远不会落幕的烟火。',
      ch: [['第一章　散场', ['最后一门考试结束的铃声响起时，阿杰正在草稿纸的角落画一辆自行车。他画得很认真，连链条都画出来了，好像只要画完，就能骑着它离开这间闷热的教室。',
        '校门口挤满了家长和卖冰棍的小贩。小敏站在梧桐树下朝他招手，身后是另外两个人：总在吃东西的胖子，和一句话也不说的林远。',
        '“今晚去看烟火吧，”小敏说，“听说城西的河边，放一整夜。”谁也不知道这个消息是从哪里来的，可是四个人都点了头。']],
        ['第二章　穿过半座城', ['他们骑车出发的时候，太阳还没有完全落下去。街道被晒了一整天，地面冒着热气，路边的西瓜摊亮起了灯泡。',
          '胖子的车链子在第三个路口掉了，林远蹲下来，用一根树枝把它重新挂上。手上沾满了黑色的油，他在裤子上擦了擦，第一次笑了。',
          '风从河的方向吹过来，带着一点水草的味道。小敏说，温度降到十七度了。没有人去查证，大家都相信，这是这个夏天最凉快的一个晚上。']]] },
    { id: 'whale', t: '鲸鱼与星辰', a: '陈安', k: 'book', g: '童话', c: ['#073b4c', '#118ab2', '#ffe8a3'], st: 5, price: 0,
      desc: '一头想看星星的小鲸鱼，和一颗想看大海的星星。适合睡前读给孩子听的温柔故事。',
      ch: [['小鲸鱼的愿望', ['在很深很深的海里，住着一头小鲸鱼。它每天跟着妈妈游来游去，吃小虾，唱长长的歌。可是它心里有一个秘密：它想看看星星。',
        '妈妈说，星星在天上，鲸鱼在海里，我们只能在浮上水面换气的时候，偷偷看一眼。小鲸鱼就记住了，每一次换气，都把眼睛睁得大大的。',
        '可是海面上总是有云。小鲸鱼一次也没有看清楚过。']],
        ['掉进海里的星星', ['有一天夜里，一颗小星星从天上掉了下来，扑通一声落进海里，正好落在小鲸鱼的鼻子前面。',
          '小星星说：“我想看看大海，所以跳下来了。可是海水好冷，我快要不亮了。”小鲸鱼赶紧把它托在背上，游到了海面上。',
          '那天晚上，云散开了。小鲸鱼背着一颗星星，看见了满天的星星；小星星趴在鲸鱼背上，看见了整个大海。它们都觉得，这是自己见过最好看的东西。']]] },
    { id: 'room', t: '第七个房间', a: '沈墨', k: 'book', g: '悬疑', c: ['#111111', '#6d2e46', '#e9d2c0'], st: 3, price: 32,
      desc: '一栋只有六个房间的老宅，设计图上却画着第七扇门。暴雨夜，被困在宅子里的七个人开始一个接一个地消失……',
      ch: [['第一章　暴雨夜', ['雨是从傍晚开始下的。到了九点，通往山下的唯一一条路被冲垮了，老宅里的七个人只好各自回到房间，等待天亮。',
        '管家说，宅子一共六个房间，加上客厅和厨房，足够大家住下。可是律师翻开那份泛黄的设计图时，所有人都看见了：二楼走廊的尽头，画着第七扇门。',
        '“那里是一堵墙。”管家的声音很平静，“我在这里工作了二十年，从来没有见过第七个房间。”']],
        ['第二章　少了一个人', ['第二天早上，雨停了。大家在餐厅集合的时候，律师的位置是空的。他的房门没有锁，床铺整整齐齐，像从来没有人睡过。',
          '有人说他也许连夜下山了，可是路还断着。有人说他在开玩笑，可是他的眼镜还放在餐桌上，镜片上落着一层薄薄的灰。',
          '小说家站起身，走到二楼走廊的尽头。她把手掌贴在那面墙上，墙是温的，像是有人刚刚从里面离开。']]] },
    { id: 'mountain', t: '山中来信', a: '何溪', k: 'book', g: '散文', c: ['#606c38', '#dda15e', '#fefae0'], st: 2, price: 0,
      desc: '辞职后搬进山里的第三年，她开始给城里的朋友写信，记录四季、农事和遇见的每一个人。',
      ch: [['第一封信：春', ['你好。我搬进山里已经三年了。这里的春天来得晚，城里的花开败了，山上的才刚冒出芽。我每天早上沿着溪水走一圈，看哪一棵树先醒过来。',
        '隔壁的阿婆教我认野菜，说这个可以炒，那个只能看。我总是记混，她也不恼，下一次再教一遍。',
        '山里没有快递，寄信要走四十分钟到镇上。所以我写得很慢，你也慢慢看吧。']],
        ['第二封信：秋', ['秋天的山是有声音的。栗子掉在屋顶上，咚的一声；风穿过竹林，沙沙一阵；夜里有不知名的鸟，一声长一声短地叫。',
          '我学会了晒柿饼，挂了满满一屋檐，橙红色的，像一串小灯笼。阿婆说要等霜降以后才甜，我就每天去捏一捏，好像这样它们会甜得快一点。',
          '你上次问我会不会寂寞。我想了很久，答案是会的，但寂寞也有很多种，山里的这一种，是安静的。']]] },
    { id: 'tea', t: '一杯茶的时间', a: '周衡', k: 'book', g: '随笔', c: ['#3a5a40', '#a3b18a', '#f1f5e9'], st: 0, price: 0,
      desc: '关于等待、慢下来和第二泡茶的一组小文章。',
      ch: [['等水开', ['泡茶最难的部分是等水开。水壶在炉子上发出细细的响声，从低到高，像一个人慢慢清嗓子。这几分钟里，什么也做不了，只能等。',
        '后来我发现，正是这几分钟，让一天慢了下来。手机放在一边，窗外的光一点点移动，杯子里的茶叶还没有醒，人也还没有。']],
        ['第二泡', ['有人说第一泡是洗茶，第二泡才是真正的味道。我觉得人也差不多：第一次见面总是客气的，第二次才开始说真话。',
          '所以我很珍惜那些愿意坐下来喝第二泡茶的朋友。他们不赶时间，也不急着下结论，茶凉了就再续一点热水。']]] },
    { id: 'a-lighthouse', t: '云上的灯塔', a: '江屿', narr: '周屿', k: 'audio', g: '小说', c: ['#1d4e89', '#7fb7e6', '#fff4c9'], st: 0, price: 0, dur: 372,
      desc: '《云上的灯塔》有声书，由周屿朗读，海浪声与雾笛声贯穿全书。', parts: ['开场', '最后一个冬天', '不速之客', '灯下的人', '雾笛', '画布上的海', '开春', '尾声'] },
    { id: 'a-street', t: '小城故事集', a: '叶青', narr: '何溪', k: 'audio', g: '短篇', c: ['#f2cc8f', '#e07a5f', '#3d2b1f'], fg: '#3d2b1f', st: 2, price: 0, dur: 245,
      desc: '十二个发生在同一条街上的故事：修鞋匠、花店老板、补习班老师，和一只总在屋顶散步的猫。', parts: ['修鞋铺', '花店的早晨', '补习班', '屋顶上的猫', '停电的夜晚', '最后一班公交'] },
    { id: 'a-sleep', t: '晚安，小镇', a: '陈安', narr: '林朵朵', k: 'audio', g: '童话', c: ['#22223b', '#4a4e69', '#f2e9e4'], st: 5, price: 12, dur: 95,
      desc: '几个适合睡前听的短故事，声音轻轻的，故事暖暖的。', parts: ['月亮邮差', '会打呵欠的路灯', '小熊的毯子', '数星星', '晚安'] },
    { id: 'a-river', t: '一条河的一生', a: '秦朗', narr: '林深', k: 'audio', g: '纪实', c: ['#0b525b', '#56b3a8', '#e0fbfc'], st: 4, price: 28, dur: 460,
      desc: '从雪山源头到入海口，作者沿着一条河走了三千公里，记录下沿岸的风景与人。', parts: ['源头', '峡谷', '第一座城', '平原', '入海口'] },
    { id: 'pdf-coffee', t: '咖啡冲煮笔记', a: '个人笔记', k: 'pdf', g: 'PDF', c: ['#6f4e37', '#c8a27a', '#fff'], st: 0, price: 0, desc: '手冲咖啡的比例、水温与步骤记录。',
      ch: [['基本比例', ['粉水比 1:15 是一个好的起点：15 克咖啡粉，225 毫升热水。喜欢浓一点就改成 1:13，喜欢清淡就改成 1:17。', '水温控制在 90 到 94 度之间。深烘的豆子用低一点的温度，浅烘的豆子用高一点的温度。']],
        ['冲煮步骤', ['先用 30 毫升热水闷蒸 30 秒，让咖啡粉充分排气。', '然后分三次注水，每次画小圈，从中心向外，再回到中心。总时间控制在两分半左右。', '如果味道发酸，下次磨细一点；如果发苦，下次磨粗一点。记下每一次的参数，慢慢就能找到自己喜欢的味道。']]] },
    { id: 'pdf-plan', t: '2026 年读书计划', a: '个人笔记', k: 'pdf', g: 'PDF', c: ['#264653', '#2a9d8f', '#fff'], st: 0, price: 0, desc: '今年的阅读目标与书单。',
      ch: [['目标', ['今年计划读完 24 本书，平均每个月两本。小说和非虚构各占一半，再留几本给诗歌和童话。', '每读完一本，写三句话的笔记：它讲了什么，我记住了什么，我会推荐给谁。']],
        ['书单（上半年）', ['《云上的灯塔》《时间的褶皱》《山中来信》《南方以南》《一杯茶的时间》。', '有声书留给通勤时间：《云上的灯塔》有声版，以及一本适合睡前听的童话。']]] }
  ];
  const byId = id => BOOKS.find(b => b.id === id) || null;
  const KLBL = { book: '图书', audio: '有声书', pdf: 'PDF' };
  const fmtMin = m => m >= 60 ? Math.floor(m / 60) + ' 小时' + (m % 60 ? ' ' + (m % 60) + ' 分钟' : '') : m + ' 分钟';
  const clock = s => { s = Math.max(0, Math.floor(s)); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(x).padStart(2, '0'); };
  const pagesOf = b => Math.max(4, Math.round((b.ch || []).reduce((n, c) => n + c[1].join('').length, 0) / 230) + (b.ch || []).length);
  const rating = id => { let h = 0; for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return [(4 + (h % 9) / 10).toFixed(1), 120 + h % 2400]; };
  const THEMES = [['white', '白色', '#ffffff', '#1d1d1f'], ['sepia', '米色', '#f6efe1', '#4a3b2a'], ['gray', '灰色', '#4a4a4c', '#ececec'], ['night', '夜间', '#121212', '#cfcfcf']];
  const FONTS = [['serif', '宋体', '"Songti SC","STSong","SimSun","Noto Serif CJK SC",serif'], ['sans', '黑体', '-apple-system,"PingFang SC","Microsoft YaHei",sans-serif'], ['kai', '楷体', '"Kaiti SC","STKaiti","KaiTi",serif']];
  const SIZES = [14, 16, 18, 20, 23, 26, 30];
  const SPEEDS = [0.75, 1, 1.25, 1.5, 2];

  /* ---------------- 封面（自绘 SVG） ---------------- */
  let gid = 0;
  const titleLines = (t, max) => t.length <= max ? [t] : [t.slice(0, Math.ceil(t.length / 2)), t.slice(Math.ceil(t.length / 2))];
  function cover(b) {
    const g = 'bkc' + (++gid), c = b.c, fg = b.fg || '#fff', F = 'PingFang SC,Microsoft YaHei,sans-serif';
    if (b.k === 'pdf') {
      return '<svg class="bk-svg" viewBox="0 0 200 260" preserveAspectRatio="xMidYMid slice"><rect width="200" height="260" fill="#fff"/><rect width="200" height="70" fill="' + c[0] + '"/>' +
        '<text x="16" y="44" font-size="19" font-weight="700" fill="#fff" font-family="' + F + '">' + esc(b.t.length > 9 ? b.t.slice(0, 9) + '…' : b.t) + '</text>' +
        Array.from({ length: 11 }, (_, i) => '<rect x="16" y="' + (90 + i * 14) + '" width="' + (i % 4 === 3 ? 100 : 168) + '" height="5" rx="2" fill="#d9d9de"/>').join('') +
        '<rect x="148" y="224" width="38" height="20" rx="4" fill="#e5483f"/><text x="167" y="238" text-anchor="middle" font-size="11" font-weight="800" fill="#fff" font-family="Helvetica,Arial,sans-serif">PDF</text></svg>';
    }
    const sq = b.k === 'audio', W = sq ? 300 : 200, H = 300;
    const deco = [
      '<circle cx="' + W * .66 + '" cy="' + H * .5 + '" r="' + W * .2 + '" fill="' + c[2] + '" opacity=".9"/><rect x="0" y="' + H * .6 + '" width="' + W + '" height="' + H * .4 + '" fill="' + c[0] + '" opacity=".55"/>',
      Array.from({ length: 9 }, (_, i) => '<path d="M' + (i * 46 - 120) + ' ' + H + 'L' + (i * 46 + 80) + ' ' + H * .25 + '" stroke="' + c[2] + '" stroke-width="12" opacity=".28"/>').join(''),
      '<path d="M0 ' + H + 'V' + H * .62 + 'L' + W * .28 + ' ' + H * .42 + 'L' + W * .5 + ' ' + H * .58 + 'L' + W * .74 + ' ' + H * .36 + 'L' + W + ' ' + H * .56 + 'V' + H + 'Z" fill="' + c[2] + '" opacity=".35"/><path d="M0 ' + H + 'V' + H * .76 + 'L' + W * .4 + ' ' + H * .62 + 'L' + W + ' ' + H * .78 + 'V' + H + 'Z" fill="' + c[0] + '" opacity=".6"/>',
      '<rect x="14" y="14" width="' + (W - 28) + '" height="' + (H - 28) + '" fill="none" stroke="' + c[2] + '" stroke-width="1.5" opacity=".7"/><rect x="20" y="20" width="' + (W - 40) + '" height="' + (H - 40) + '" fill="none" stroke="' + c[2] + '" stroke-width=".8" opacity=".5"/><circle cx="' + W / 2 + '" cy="' + H * .62 + '" r="16" fill="none" stroke="' + c[2] + '" stroke-width="1.5" opacity=".7"/>',
      [0, 1, 2].map(i => '<path d="M0 ' + (H * .62 + i * 26) + ' q' + W / 8 + ' -18 ' + W / 4 + ' 0 t' + W / 4 + ' 0 t' + W / 4 + ' 0 t' + W / 4 + ' 0 V' + H + ' H0Z" fill="' + c[2] + '" opacity="' + (.18 + i * .12) + '"/>').join(''),
      Array.from({ length: 48 }, (_, i) => '<circle cx="' + (18 + (i % 8) * (W - 36) / 7) + '" cy="' + (H * .48 + Math.floor(i / 8) * 22) + '" r="' + (2 + (i * 7 % 5) * .6) + '" fill="' + c[2] + '" opacity=".55"/>').join('')
    ][b.st % 6];
    const tl = titleLines(b.t, sq ? 7 : 5), ts = sq ? 30 : 26, x0 = sq ? 22 : 18;
    return '<svg class="bk-svg" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="' + g + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + c[0] + '"/><stop offset="1" stop-color="' + c[1] + '"/></linearGradient>' +
      '<linearGradient id="' + g + 's" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".28"/><stop offset=".05" stop-color="#fff" stop-opacity=".18"/><stop offset=".09" stop-color="#000" stop-opacity="0"/></linearGradient></defs>' +
      '<rect width="' + W + '" height="' + H + '" fill="url(#' + g + ')"/>' + deco +
      tl.map((s, i) => '<text x="' + x0 + '" y="' + (48 + i * (ts + 6)) + '" font-size="' + ts + '" font-weight="800" fill="' + fg + '" letter-spacing="1" font-family="' + F + '">' + esc(s) + '</text>').join('') +
      '<text x="' + x0 + '" y="' + (H - 22) + '" font-size="' + (sq ? 15 : 13) + '" fill="' + fg + '" opacity=".85" font-family="' + F + '">' + esc(b.a + (sq ? ' 著 · ' + b.narr + ' 朗读' : '')) + '</text>' +
      (sq ? '<g transform="translate(' + (W - 50) + ' ' + (H - 52) + ')"><circle cx="15" cy="15" r="17" fill="rgba(0,0,0,.35)"/><path d="M7 19v-4a8 8 0 0 1 16 0v4" fill="none" stroke="#fff" stroke-width="2.2"/><rect x="5.5" y="17" width="5" height="7" rx="2" fill="#fff"/><rect x="19.5" y="17" width="5" height="7" rx="2" fill="#fff"/></g>'
        : '<rect width="' + W + '" height="' + H + '" fill="url(#' + g + 's)"/>') + '</svg>';
  }

  /* ---------------- 小图标 ---------------- */
  const sv = (d, s) => '<svg width="' + (s || 16) + '" height="' + (s || 16) + '" viewBox="0 0 24 24">' + d + '</svg>';
  const ln = (d, w) => '<path d="' + d + '" fill="none" stroke="currentColor" stroke-width="' + (w || 1.9) + '" stroke-linecap="round" stroke-linejoin="round"/>';
  const TX = n => '<text x="12" y="15.6" font-size="6.6" font-weight="800" text-anchor="middle" fill="currentColor" font-family="Helvetica,Arial,sans-serif">' + n + '</text>';
  const IC = {
    play: '<path d="M7 4.6v14.8c0 .8.9 1.3 1.6.9l12-7.4a1 1 0 0 0 0-1.8l-12-7.4C7.9 3.3 7 3.8 7 4.6Z" fill="currentColor"/>',
    pause: '<rect x="5.5" y="4" width="4.6" height="16" rx="1.2" fill="currentColor"/><rect x="13.9" y="4" width="4.6" height="16" rx="1.2" fill="currentColor"/>',
    b15: ln('M12 4.5a7.5 7.5 0 1 1-7.1 5.1', 1.7) + ln('M12.6 2.2 10 4.5l2.6 2.3', 1.7) + TX(15),
    f30: ln('M12 4.5a7.5 7.5 0 1 0 7.1 5.1', 1.7) + ln('M11.4 2.2 14 4.5l-2.6 2.3', 1.7) + TX(30),
    x: ln('M7 7l10 10M17 7 7 17', 2), toc: ln('M8 6h12M8 12h12M8 18h12') + '<circle cx="4" cy="6" r="1.3" fill="currentColor"/><circle cx="4" cy="12" r="1.3" fill="currentColor"/><circle cx="4" cy="18" r="1.3" fill="currentColor"/>',
    bm: ln('M7 3.5h10v17l-5-3.6-5 3.6Z'), bmf: '<path d="M7 3.5h10v17l-5-3.6-5 3.6Z" fill="currentColor" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/>',
    aa: '<text x="7.5" y="18" font-size="11" font-weight="600" text-anchor="middle" fill="currentColor" font-family="Georgia,serif">A</text><text x="16.5" y="18" font-size="16" font-weight="600" text-anchor="middle" fill="currentColor" font-family="Georgia,serif">A</text>',
    lib: ln('M4.5 4v16M9.5 4v16M14 5l4.6 14.6'), left: ln('M15 5l-7 7 7 7', 2.2), right: ln('M9 5l7 7-7 7', 2.2),
    head: ln('M5 17v-4a7 7 0 0 1 14 0v4', 1.8) + '<rect x="3.5" y="14.5" width="4.5" height="6" rx="1.8" fill="currentColor"/><rect x="16" y="14.5" width="4.5" height="6" rx="1.8" fill="currentColor"/>',
    check: ln('M5 12.5l4.5 4.5L19 7.5', 2.2), plus: ln('M12 5v14M5 12h14', 2.1),
    star: '<path d="M12 3.5l2.6 5.5 6 .7-4.4 4.1 1.2 5.9L12 16.8l-5.4 2.9 1.2-5.9L3.4 9.7l6-.7Z" fill="currentColor"/>',
    col: ln('M3.5 7.5h17v11.5h-17ZM6 4.5h12') , doc: ln('M6 3h8l4 4v14H6ZM14 3v4h4')
  };
  const ic = (n, s) => sv(IC[n], s);
  function editMenu(S) {
    const m = S.stdEditMenu(), drop = ['自动填充', '开始听写…', '表情与符号'];
    m.items = m.items.filter(x => !(x && drop.includes(x.label)));
    while (m.items.length && m.items[m.items.length - 1] === '-') m.items.pop();
    return m;
  }

  /* ---------------- 共享数据（主窗口和阅读窗口共用，改动后广播 books:changed） ---------------- */
  function defaults() {
    const now = Date.now(), d = 864e5;
    return { lib: [{ id: 'lighthouse', t: now - 9 * d }, { id: 'south', t: now - 40 * d }, { id: 'fold', t: now - 3 * d }, { id: 'a-lighthouse', t: now - 12 * d }, { id: 'pdf-coffee', t: now - 20 * d }, { id: 'pdf-plan', t: now - 6 * d }],
      pos: { lighthouse: 0.34, fold: 0.12 }, done: { south: now - 15 * d }, last: { lighthouse: now - 3600e3, fold: now - 2 * d, 'a-lighthouse': now - 5 * d },
      want: ['summer', 'whale'], cols: [{ id: 'c1', name: '周末读物', items: ['south', 'fold'] }], bm: { lighthouse: [0.1] },
      theme: 'sepia', size: 2, font: 'serif', apos: { 'a-lighthouse': 5130 }, aspeed: 1, acur: 'a-lighthouse', sort: 'recent' };
  }
  function model(S) {
    const st = S.appStore('books');
    let D = st.get('d', null) || defaults();
    const M = {
      get D() { return D; },
      reload() { D = st.get('d', null) || defaults(); return D; },
      save(from) { st.set('d', D); S.emit('books:changed', from || null); },
      owned: id => D.lib.some(x => x.id === id),
      add(id) { if (!M.owned(id)) D.lib.push({ id, t: Date.now() }); D.want = D.want.filter(x => x !== id); },
      remove(id) { D.lib = D.lib.filter(x => x.id !== id); D.cols.forEach(c => { c.items = c.items.filter(x => x !== id); }); delete D.pos[id]; delete D.done[id]; delete D.last[id]; delete D.bm[id]; delete D.apos[id]; if (D.acur === id) D.acur = null; },
      progress(id) { const b = byId(id); if (!b) return 0; if (D.done[id]) return 1; return b.k === 'audio' ? clamp((D.apos[id] || 0) / (b.dur * 60), 0, 1) : clamp(D.pos[id] || 0, 0, 1); },
      status(id) {
        const b = byId(id); if (D.done[id]) return '已读完';
        const p = M.progress(id);
        if (b.k === 'audio') return p > 0 ? '剩余 ' + fmtMin(Math.max(1, Math.round(b.dur * (1 - p)))) : fmtMin(b.dur);
        return p > 0 ? Math.round(p * 100) + '%' : '新';
      },
      setDone(id, v) { if (v) { D.done[id] = Date.now(); } else delete D.done[id]; }
    };
    return M;
  }

  const NAV = [['home', '主页', 'house'], ['store', '图书商店', 'bag'], ['astore', '有声书商店', 'head']];
  const LIB = [['all', '全部', 'lib'], ['want', '想读', 'bm'], ['done', '已读完', 'check'], ['books', '图书', 'book'], ['audios', '有声书', 'head'], ['pdfs', 'PDF', 'doc']];
  const TITLE = { home: '主页', store: '图书商店', astore: '有声书商店', all: '全部', want: '想读', done: '已读完', books: '图书', audios: '有声书', pdfs: 'PDF', search: '搜索' };
  const symOf = n => IC[n] ? '<span class="mx-sym">' + ic(n, 16) + '</span>' : NS.sym(n);

  /* 打开阅读窗口（同一本书只开一个） */
  function openReader(S, id, sample) {
    const ex = S.appWindows('books').find(w => w.api && w.api.rd && w.api.rd.id === id);
    if (ex) { if (ex.state === 'min') ex.restore(); ex.focus(); return; }
    const b = byId(id); if (!b) return;
    S.openWindow('books', { reader: id, sample: !!sample }, { def: { titlebar: 'toolbar', sidebar: 0, w: 780, h: 760, minW: 480, minH: 440, single: false, cls: 'bk-rwin' }, title: b.t, render: renderReader });
  }
  function mainWin(S) { return S.appWindows('books').find(w => w.api && w.api.bk); }

  NS.defineApp({
    id: 'books', name: '图书', icon: 'books', bundle: '图书.app', procName: 'Books', keywords: 'books 图书 读书 电子书 有声书 pdf 书库 阅读',
    titlebar: 'toolbar', sidebar: 220, w: 1080, h: 720, minW: 780, minH: 500, single: true,
    about: { version: '7.4', build: '6130.2.1' },
    menus(api, S) {
      if (api.rd) return api.rd.menus();
      const K = api.bk, has = !!(K && api.win), D = has ? K.M.D : null, A = has ? K.audio : null;
      const nav = (v, k) => ({ label: TITLE[v], key: k, checked: has && !K.nav.item && K.nav.v === v, disabled: !has, action: () => K.go(v) });
      return [
        { title: '文件', items: [{ label: '新建合集…', key: '⇧⌘N', disabled: !has, action: () => K.newCol() }, { label: '搜索', key: '⌘F', disabled: !has, action: () => K.focusSearch() }, '-',
          { label: '关闭窗口', key: '⌘W', disabled: !has, action: () => api.close() }] },
        editMenu(S),
        { title: '显示', items: [nav('home', '⌘1'), nav('store', '⌘2'), nav('astore', '⌘3'), nav('all', '⌘4'), '-',
          { label: '排序方式', disabled: !has, sub: [['recent', '最近'], ['title', '书名'], ['author', '作者']].map(x => ({ label: x[1], checked: has && D.sort === x[0], action: () => K.setSort(x[0]) })) }, '-',
          { label: '返回', key: '⌘[', disabled: !has || !K.canBack(), action: () => K.back() }] },
        { title: '控制', items: [
          { label: A && A.playing ? '暂停' : '播放', disabled: !A || !A.id, action: () => K.atoggle() },
          { label: '后退 15 秒', key: '⌘←', disabled: !A || !A.id, action: () => K.askip(-15) },
          { label: '前进 30 秒', key: '⌘→', disabled: !A || !A.id, action: () => K.askip(30) }, '-',
          { label: '播放速度', disabled: !A || !A.id, sub: SPEEDS.map(v => ({ label: v + '×', checked: has && D.aspeed === v, action: () => K.aspeed(v) })) }, '-',
          { label: '停止', key: '⌘.', disabled: !A || !A.id, action: () => K.astop() }] }
      ];
    },
    render(body, api) {
      const S = api.shell, M = model(S), tb = api.toolbar, win = api.win.el;
      const nav = { v: 'home', item: null, q: '' }, hist = [];
      const K = api.bk = { M, nav, audio: { id: null, playing: false } };
      win.classList.add('bk-win');
      tb.innerHTML = '<button class="mx-tbtn" data-a="back" title="返回">' + NS.sym('nav-back') + '</button><div class="mx-tb-title bk-tbt"></div><span class="mx-spacer"></span>' +
        '<button class="mx-tbtn" data-a="sort" title="排序方式">' + NS.sym('sort') + '</button><button class="mx-tbtn" data-a="colmore" title="合集选项">' + NS.sym('ellipsis-circle') + '</button>';
      body.innerHTML = '<div class="mx-sidebar bk-sb"></div><div class="mx-main bk-main"><div class="bk-scroll"></div><div class="bk-ap" hidden></div></div>';
      const sb = body.querySelector('.bk-sb'), scroll = body.querySelector('.bk-scroll'), ap = body.querySelector('.bk-ap');
      let search;
      const D = () => M.D;

      /* ---------- 侧栏 ---------- */
      function paintSb() {
        const d = D(), q = search ? search.value : '';
        const cnt = { all: d.lib.length, want: d.want.length, done: Object.keys(d.done).filter(M.owned).length, books: d.lib.filter(x => byId(x.id).k === 'book').length, audios: d.lib.filter(x => byId(x.id).k === 'audio').length, pdfs: d.lib.filter(x => byId(x.id).k === 'pdf').length };
        sb.innerHTML = '<div class="mx-search mx-small"><span class="mx-sym">' + NS.symSvg('search') + '</span><input placeholder="搜索" value="' + esc(q) + '"></div>' +
          NAV.map(n => '<div class="mx-sb-item" data-v="' + n[0] + '">' + symOf(n[2]) + '<span class="mx-sb-label">' + n[1] + '</span></div>').join('') +
          '<div class="mx-sb-head">书库</div>' + LIB.map(n => '<div class="mx-sb-item" data-v="' + n[0] + '">' + symOf(n[2]) + '<span class="mx-sb-label">' + n[1] + '</span><span class="mx-sb-count">' + (cnt[n[0]] || '') + '</span></div>').join('') +
          '<div class="mx-sb-head">我的合集</div>' + d.cols.map(c => '<div class="mx-sb-item" data-v="col:' + c.id + '" data-col="' + c.id + '">' + symOf('col') + '<span class="mx-sb-label">' + esc(c.name) + '</span><span class="mx-sb-count">' + (c.items.length || '') + '</span></div>').join('') +
          '<div class="mx-sb-item bk-newcol" data-a="newcol">' + NS.sym('plus') + '<span class="mx-sb-label">新建合集</span></div>';
        search = sb.querySelector('input');
        search.addEventListener('input', () => { nav.q = search.value.trim(); nav.item = null; hist.length = 0; nav.v = 'search'; render(true); });
        search.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') { search.value = ''; K.go('home'); } });
        markSb();
      }
      const markSb = () => sb.querySelectorAll('[data-v]').forEach(x => x.classList.toggle('mx-sel', x.dataset.v === nav.v));

      /* ---------- 卡片 ---------- */
      const cv = b => '<div class="bk-cv bk-cv-' + b.k + '">' + cover(b) + (D().done[b.id] && M.owned(b.id) ? '<span class="bk-donebadge">' + ic('check', 11) + '</span>' : '') + '</div>';
      function btnFor(b) {
        if (M.owned(b.id)) return '<button class="bk-get bk-own" data-open="' + b.id + '">' + (b.k === 'audio' ? '播放' : '打开') + '</button>';
        return '<button class="bk-get" data-get="' + b.id + '">' + (b.price ? '¥' + b.price.toFixed(2) : '获取') + '</button>';
      }
      function card(b, o) {
        o = o || {};
        const own = M.owned(b.id), p = M.progress(b.id);
        return '<div class="bk-it" data-id="' + b.id + '">' + cv(b) + '<b>' + (o.rank ? '<em class="bk-rank">' + o.rank + '</em>' : '') + esc(b.t) + '</b><span>' + esc(b.a) + '</span>' +
          (o.store ? btnFor(b) : own ? '<small class="bk-stat' + (p > 0 && p < 1 && !D().done[b.id] ? ' bk-on' : '') + '">' + (p > 0 && p < 1 && !D().done[b.id] ? '<i><u style="width:' + (p * 100).toFixed(1) + '%"></u></i>' : '') + esc(M.status(b.id)) + '</small>' : '') + '</div>';
      }
      const shelf = (title, list, o) => list.length ? '<section class="bk-shelf"><h2>' + title + '</h2><div class="bk-row">' + list.map(b => card(b, o)).join('') + '</div></section>' : '';
      const grid = (list, empty) => list.length ? '<div class="bk-grid">' + list.map(b => card(b)).join('') + '</div>' : '<div class="bk-empty">' + empty + '</div>';
      function sorted(list) {
        const d = D(), s = d.sort, tOf = id => Math.max(d.last[id] || 0, (d.lib.find(x => x.id === id) || {}).t || 0);
        return list.slice().sort(s === 'title' ? (a, b) => a.t.localeCompare(b.t, 'zh') : s === 'author' ? (a, b) => a.a.localeCompare(b.a, 'zh') : (a, b) => tOf(b.id) - tOf(a.id));
      }
      const libList = f => sorted(D().lib.map(x => byId(x.id)).filter(b => b && (!f || f(b))));

      /* ---------- 页面 ---------- */
      const h1 = (t, sub) => '<div class="bk-h1"><h1>' + esc(t) + '</h1>' + (sub ? '<span>' + sub + '</span>' : '') + '</div>';
      function banner(b, tag) {
        return '<div class="bk-ban" data-id="' + b.id + '" style="--bk-c1:' + b.c[0] + ';--bk-c2:' + b.c[1] + '"><div class="bk-bant"><small>' + tag + '</small><h2>' + esc(b.t) + '</h2><p>' + esc(b.desc) + '</p>' + btnFor(b) + '</div><div class="bk-bancv">' + cv(b) + '</div></div>';
      }
      const PAGES = {
        home() {
          const d = D(), cont = libList(b => M.progress(b.id) > 0 && !d.done[b.id]).sort((a, b) => (d.last[b.id] || 0) - (d.last[a.id] || 0));
          return h1('主页') + (cont.length ? '<section class="bk-shelf"><h2>继续阅读</h2><div class="bk-cont">' + cont.map(b => {
            const p = M.progress(b.id);
            return '<div class="bk-cc" data-id="' + b.id + '" style="--bk-c1:' + b.c[0] + '">' + cv(b) + '<div class="bk-cct"><small>' + (b.k === 'audio' ? '继续收听' : '继续阅读') + '</small><b>' + esc(b.t) + '</b><span>' + esc(b.a) + '</span><em><i style="width:' + (p * 100).toFixed(1) + '%"></i></em><span>' + esc(M.status(b.id)) + '</span></div></div>';
          }).join('') + '</div></section>' : '') +
            shelf('想读', d.want.map(byId).filter(Boolean)) +
            shelf('为你推荐', BOOKS.filter(b => b.k === 'book' && !M.owned(b.id)), { store: true }) +
            shelf('有声书推荐', BOOKS.filter(b => b.k === 'audio'), { store: true });
        },
        store() {
          const bk = BOOKS.filter(b => b.k === 'book');
          return h1('图书商店') + banner(byId('room'), '本周推荐 · 悬疑新作') +
            shelf('免费精选', bk.filter(b => !b.price), { store: true }) + shelf('新书上架', bk.filter(b => b.price || b.id === 'lighthouse'), { store: true }) +
            '<section class="bk-shelf"><h2>畅销榜</h2><div class="bk-chart">' + ['room', 'summer', 'lighthouse', 'mountain', 'south', 'whale'].map((id, i) => { const b = byId(id), r = rating(id);
              return '<div class="bk-cr" data-id="' + id + '"><em>' + (i + 1) + '</em>' + cv(b) + '<div><b>' + esc(b.t) + '</b><span>' + esc(b.a) + ' · ' + b.g + '</span><small>' + ic('star', 10) + ' ' + r[0] + '</small></div>' + btnFor(b) + '</div>'; }).join('') + '</div></section>';
        },
        astore() {
          const au = BOOKS.filter(b => b.k === 'audio');
          return h1('有声书商店') + banner(byId('a-river'), '新上架 · 纪实') + shelf('热门有声书', au, { store: true }) + shelf('睡前听', au.filter(b => b.g === '童话' || b.g === '短篇'), { store: true });
        },
        all: () => h1('全部', D().lib.length + ' 项') + grid(libList(), '书库是空的。前往“图书商店”获取图书。'),
        want: () => h1('想读') + grid(D().want.map(byId).filter(Boolean), '在图书详情页点按“想读”，即可把它放在这里。'),
        done: () => h1('已读完') + grid(libList(b => !!D().done[b.id]), '读完的图书会出现在这里。'),
        books: () => h1('图书') + grid(libList(b => b.k === 'book'), '书库中没有图书。'),
        audios: () => h1('有声书') + grid(libList(b => b.k === 'audio'), '书库中没有有声书。前往“有声书商店”看看。'),
        pdfs: () => h1('PDF') + grid(libList(b => b.k === 'pdf'), '书库中没有 PDF 文稿。'),
        search() {
          const q = nav.q; if (!q) return h1('搜索') + '<div class="bk-empty">输入书名、作者或类型。</div>';
          const hit = BOOKS.filter(b => (b.t + b.a + b.g + (b.narr || '') + b.desc).includes(q));
          const mine = hit.filter(b => M.owned(b.id)), other = hit.filter(b => !M.owned(b.id));
          return h1('“' + q + '”的搜索结果') + (hit.length ? (mine.length ? '<h3 class="bk-h3">书库</h3>' + grid(mine) : '') + (other.length ? '<h3 class="bk-h3">商店</h3>' + '<div class="bk-grid">' + other.map(b => card(b, { store: true })).join('') + '</div>' : '') : '<div class="bk-empty">找不到与“' + esc(q) + '”相关的图书。</div>');
        }
      };
      function colPage(c) { return h1(c.name, c.items.length + ' 项') + grid(sorted(c.items.map(byId).filter(Boolean)), '这个合集是空的。在书库中右键点按图书，选择“移到合集”。'); }
      function detail(b) {
        const own = M.owned(b.id), r = rating(b.id), want = D().want.includes(b.id);
        const info = [['类型', b.g], [b.k === 'audio' ? '时长' : '篇幅', b.k === 'audio' ? fmtMin(b.dur) : b.ch.length + ' 章 · 约 ' + pagesOf(b) + ' 页'], ['语言', '简体中文'], b.k === 'audio' ? ['朗读', b.narr] : ['出版方', '云帆文化'], ['发行', '2025 年']];
        return '<div class="bk-det"><div class="bk-dcv">' + cv(b) + '</div><div class="bk-dinfo"><small>' + KLBL[b.k] + ' · ' + b.g + '</small><h1>' + esc(b.t) + '</h1><a data-q="' + esc(b.a) + '">' + esc(b.a) + (b.narr ? ' 著 · ' + esc(b.narr) + ' 朗读' : '') + '</a>' +
          '<div class="bk-rate">' + ic('star', 12) + ' ' + r[0] + ' · ' + r[1] + ' 个评分</div><div class="bk-dbtns">' + btnFor(b) +
          (own ? '' : '<button class="bk-btn2" data-sample="' + b.id + '">' + (b.k === 'audio' ? '试听' : '试读') + '</button>') +
          '<button class="bk-btn2" data-want="' + b.id + '">' + ic(want ? 'check' : 'plus', 13) + (want ? '已在想读' : '想读') + '</button></div>' +
          '<p>' + esc(b.desc) + '</p><div class="bk-info">' + info.map(x => '<div><small>' + x[0] + '</small><b>' + esc(x[1]) + '</b></div>').join('') + '</div></div></div>' +
          shelf('你可能还喜欢', BOOKS.filter(x => x.id !== b.id && x.k === b.k && x.k !== 'pdf'), { store: true });
      }

      /* ---------- 渲染与导航 ---------- */
      function render(keepSb) {
        if (!keepSb) paintSb(); else markSb();
        const b = nav.item ? byId(nav.item) : null, colId = nav.v.indexOf('col:') === 0 ? nav.v.slice(4) : null, col = colId ? D().cols.find(c => c.id === colId) : null;
        if (colId && !col) nav.v = 'all';
        scroll.innerHTML = b ? detail(b) : col ? colPage(col) : PAGES[nav.v]();
        tb.querySelector('.bk-tbt').textContent = b ? b.t : col ? col.name : TITLE[nav.v];
        tb.querySelector('[data-a=back]').disabled = !hist.length;
        tb.querySelector('[data-a=sort]').hidden = !!b || !(LIB.some(x => x[0] === nav.v) || col);
        tb.querySelector('[data-a=colmore]').hidden = !col || !!b;
        api.refreshMenus();
      }
      const refresh = () => { const y = scroll.scrollTop; render(); scroll.scrollTop = y; };
      K.go = v => { hist.length = 0; nav.v = v; nav.item = null; if (v !== 'search' && search) { search.value = ''; nav.q = ''; } render(); scroll.scrollTop = 0; };
      K.show = id => { hist.push({ v: nav.v, item: nav.item, y: scroll.scrollTop }); nav.item = id; render(true); scroll.scrollTop = 0; };
      K.back = () => { const h = hist.pop(); if (!h) return; nav.v = h.v; nav.item = h.item; render(true); scroll.scrollTop = h.y; };
      K.canBack = () => hist.length > 0;
      K.focusSearch = () => { search.focus(); search.select(); };
      K.setSort = s => { D().sort = s; M.save(api.win.id); refresh(); };
      function openItem(id) {
        const b = byId(id); if (!b) return;
        if (!M.owned(id)) { K.show(id); return; }
        D().last[id] = Date.now(); M.save(api.win.id);
        if (b.k === 'audio') K.aplay(id); else openReader(S, id);
        refresh();
      }
      K.openItem = openItem;
      function get(id) {
        const b = byId(id); if (!b || M.owned(id)) return;
        const done = () => { M.add(id); M.save(api.win.id); refresh(); api.notify({ title: b.price ? '购买成功' : '已添加到书库', body: '《' + b.t + '》已添加到书库。' }); };
        if (!b.price) { done(); return; }
        api.alert({ title: '要购买《' + b.t + '》吗？', message: KLBL[b.k] + ' · ' + b.a + (b.narr ? ' 著，' + b.narr + ' 朗读' : '') + '，价格 ¥' + b.price.toFixed(2) + '。购买后会出现在你的书库中。', buttons: [{ label: '购买', primary: true }, { label: '取消', cancel: true }] })
          .then(r => { if (r.index === 0) done(); });
      }
      K.get = get;
      function toggleWant(id) { const d = D(), i = d.want.indexOf(id); if (i >= 0) d.want.splice(i, 1); else d.want.unshift(id); M.save(api.win.id); refresh(); }
      function newCol(addId) {
        api.alert({ title: '新建合集', message: '为新合集命名。', input: { value: '未命名合集', placeholder: '合集名称' }, buttons: [{ label: '创建', primary: true }, { label: '取消', cancel: true }] }).then(r => {
          if (r.index !== 0 || !String(r.value || '').trim()) return;
          const c = { id: 'c' + Date.now().toString(36), name: r.value.trim(), items: addId ? [addId] : [] };
          D().cols.push(c); M.save(api.win.id); K.go('col:' + c.id);
        });
      }
      K.newCol = () => newCol();
      function colMenu(c) {
        return [{ label: '重命名…', action: () => api.alert({ title: '重命名合集', input: { value: c.name }, buttons: [{ label: '好', primary: true }, { label: '取消', cancel: true }] }).then(r => { if (r.index === 0 && r.value.trim()) { c.name = r.value.trim(); M.save(api.win.id); refresh(); } }) },
          { label: '删除合集…', action: () => api.alert({ title: '要删除合集“' + c.name + '”吗？', message: '合集里的图书不会从书库中移除。', buttons: [{ label: '删除', primary: true, danger: true }, { label: '取消', cancel: true }] }).then(r => { if (r.index === 0) { D().cols = D().cols.filter(x => x !== c); M.save(api.win.id); K.go('all'); } }) }];
      }
      function itemMenu(b) {
        const d = D(), own = M.owned(b.id), colId = nav.v.indexOf('col:') === 0 ? nav.v.slice(4) : null, cur = colId && d.cols.find(c => c.id === colId);
        if (!own) return [{ label: '查看详细信息', action: () => K.show(b.id) }, { label: b.price ? '购买 ¥' + b.price.toFixed(2) + '…' : '获取', action: () => get(b.id) },
          { label: d.want.includes(b.id) ? '从“想读”中移除' : '添加到“想读”', action: () => toggleWant(b.id) }, '-', { label: '拷贝书名', action: () => S.setTextClip('《' + b.t + '》' + b.a) }];
        return [
          { label: b.k === 'audio' ? '播放' : '打开', action: () => openItem(b.id) },
          { label: '查看详细信息', action: () => K.show(b.id) }, '-',
          d.done[b.id] ? { label: '标为未读完', action: () => { M.setDone(b.id, false); M.save(api.win.id); refresh(); } } : { label: '标为已读完', action: () => { M.setDone(b.id, true); M.save(api.win.id); refresh(); } },
          { label: d.want.includes(b.id) ? '从“想读”中移除' : '添加到“想读”', action: () => toggleWant(b.id) },
          { label: '移到合集', sub: () => d.cols.map(c => ({ label: c.name, checked: c.items.includes(b.id), action: () => { if (c.items.includes(b.id)) c.items = c.items.filter(x => x !== b.id); else c.items.push(b.id); M.save(api.win.id); refresh(); } })).concat(['-', { label: '新建合集…', action: () => newCol(b.id) }]) },
          cur ? { label: '从“' + cur.name + '”中移除', action: () => { cur.items = cur.items.filter(x => x !== b.id); M.save(api.win.id); refresh(); } } : null, '-',
          { label: '拷贝书名', action: () => S.setTextClip('《' + b.t + '》' + b.a) },
          { label: '从书库移除…', action: () => api.alert({ title: '要从书库中移除《' + b.t + '》吗？', message: '阅读进度、书签和合集中的条目也会一并移除。', buttons: [{ label: '移除', primary: true, danger: true }, { label: '取消', cancel: true }] })
            .then(r => { if (r.index !== 0) return; if (K.audio.id === b.id) K.astop(); M.remove(b.id); M.save(api.win.id); S.appWindows('books').forEach(w => { if (w.api && w.api.rd && w.api.rd.id === b.id) w.close(); }); refresh(); }) }
        ].filter(Boolean);
      }

      /* ---------- 有声书播放条 ---------- */
      const A = K.audio;
      A.pos = 0; A.sample = false;
      ap.innerHTML = '<div class="bk-apcv"></div><div class="bk-apt"><b></b><span></span></div>' +
        '<div class="bk-apc"><button data-ap="b15" title="后退 15 秒">' + ic('b15', 22) + '</button><button data-ap="play" class="bk-appp"></button><button data-ap="f30" title="前进 30 秒">' + ic('f30', 22) + '</button></div>' +
        '<div class="bk-apbar"><span class="bk-apcur"></span><div class="bk-aptrack"><div class="bk-aptr"><i></i></div><s></s></div><span class="bk-aprem"></span></div>' +
        '<button data-ap="speed" class="bk-apspd" title="播放速度"></button><button data-ap="parts" title="章节">' + ic('toc', 17) + '</button><button data-ap="close" title="关闭播放器">' + ic('x', 15) + '</button>';
      const apq = s => ap.querySelector(s), track = apq('.bk-aptrack');
      const adur = () => { const b = byId(A.id); return b ? (A.sample ? 120 : b.dur * 60) : 1; };
      function apPaint() {
        const b = byId(A.id); if (!b) return;
        const f = clamp(A.pos / adur(), 0, 1), part = b.parts[Math.min(b.parts.length - 1, Math.floor(f * b.parts.length))];
        apq('.bk-aptr i').style.width = f * 100 + '%'; apq('.bk-aptrack s').style.left = f * 100 + '%';
        apq('.bk-apcur').textContent = clock(A.pos); apq('.bk-aprem').textContent = '-' + clock(adur() - A.pos);
        apq('.bk-apt span').textContent = (A.sample ? '试听 · ' : '') + part + ' · ' + b.narr + ' 朗读';
      }
      function apShow() {
        const b = byId(A.id);
        ap.hidden = !b; body.querySelector('.bk-main').classList.toggle('bk-hasap', !!b);
        if (!b) return;
        apq('.bk-apcv').innerHTML = cover(b); apq('.bk-apt b').textContent = b.t;
        apq('[data-ap=play]').innerHTML = ic(A.playing ? 'pause' : 'play', 24); apq('[data-ap=play]').title = A.playing ? '暂停' : '播放';
        apq('.bk-apspd').textContent = D().aspeed + '×';
        apPaint(); api.refreshMenus();
      }
      function apSave() { if (!A.id || A.sample) return; D().apos[A.id] = Math.floor(A.pos); D().last[A.id] = Date.now(); M.save(api.win.id); }
      K.aplay = function (id, sample) {
        if (A.id && A.id !== id) apSave();
        const b = byId(id); if (!b) return;
        if (A.id === id && !!A.sample === !!sample) { K.atoggle(); return; }
        A.id = id; A.sample = !!sample && !M.owned(id); A.pos = A.sample ? 0 : (D().apos[id] || 0); A.playing = true;
        if (!A.sample) { D().acur = id; if (D().done[id]) { M.setDone(id, false); A.pos = 0; } M.save(api.win.id); }
        apShow();
      };
      K.atoggle = () => { if (!A.id) return; A.playing = !A.playing; if (!A.playing) apSave(); apShow(); };
      K.askip = d => { if (!A.id) return; A.pos = clamp(A.pos + d, 0, adur() - 1); apPaint(); apSave(); };
      K.aspeed = v => { D().aspeed = v; M.save(api.win.id); apShow(); };
      K.astop = () => { apSave(); A.id = null; A.playing = false; if (!A.sample) { D().acur = null; M.save(api.win.id); } A.sample = false; apShow(); };
      ap.addEventListener('click', e => {
        const b = e.target.closest('[data-ap]'); if (!b) return;
        const a = b.dataset.ap, bk = byId(A.id);
        if (a === 'play') K.atoggle(); else if (a === 'b15') K.askip(-15); else if (a === 'f30') K.askip(30); else if (a === 'close') K.astop();
        else if (a === 'speed') api.menu([{ header: '播放速度' }].concat(SPEEDS.map(v => ({ label: v + '×', checked: D().aspeed === v, action: () => K.aspeed(v) }))), { anchor: b, side: 'top', align: 'center', gap: 4 });
        else if (a === 'parts' && bk) api.menu([{ header: '章节' }].concat(bk.parts.map((p, i) => ({ label: (i + 1) + '. ' + p, checked: Math.floor(A.pos / adur() * bk.parts.length) === i, action: () => { A.pos = adur() * i / bk.parts.length; apPaint(); apSave(); } }))), { anchor: b, side: 'top', align: 'end', gap: 4 });
      });
      /* 进度拖动：捕获指针，拖动中只改样式，松手才写入 */
      track.addEventListener('pointerdown', e => {
        if (e.button || !A.id) return;
        e.preventDefault();
        try { track.setPointerCapture(e.pointerId); } catch (x) {}
        track.classList.add('bk-drag'); A.seeking = true;
        const at = ev => { const r = track.getBoundingClientRect(); A.pos = clamp((ev.clientX - r.left) / (r.width || 1), 0, 1) * (adur() - 1); apPaint(); };
        const up = () => { track.removeEventListener('pointermove', at); track.removeEventListener('pointerup', up); track.removeEventListener('pointercancel', up); track.classList.remove('bk-drag'); A.seeking = false; apSave(); };
        track.addEventListener('pointermove', at); track.addEventListener('pointerup', up); track.addEventListener('pointercancel', up);
        at(e);
      });
      let ticks = 0;
      api.interval(() => {
        if (!A.id || !A.playing || A.seeking) return;
        A.pos += 0.25 * D().aspeed;
        if (A.pos >= adur()) {
          const b = byId(A.id);
          if (A.sample) { A.playing = false; A.pos = 0; apShow(); api.notify({ title: '试听结束', body: '获取《' + b.t + '》即可收听完整内容。' }); return; }
          A.playing = false; A.pos = 0; delete D().apos[A.id]; M.setDone(A.id, true); M.save(api.win.id); apShow(); refresh(); return;
        }
        apPaint();
        if (++ticks % 20 === 0) apSave();
      }, 250);
      if (D().acur && byId(D().acur) && M.owned(D().acur)) { A.id = D().acur; A.pos = D().apos[A.id] || 0; }

      /* ---------- 事件 ---------- */
      const inStore = () => !nav.item && (nav.v === 'store' || nav.v === 'astore');
      scroll.addEventListener('click', e => {
        const f = s => e.target.closest(s);
        let x;
        if ((x = f('[data-get]'))) { get(x.dataset.get); return; }
        if ((x = f('[data-open]'))) { openItem(x.dataset.open); return; }
        if ((x = f('[data-sample]'))) { const b = byId(x.dataset.sample); if (b.k === 'audio') K.aplay(b.id, true); else openReader(S, b.id, true); return; }
        if ((x = f('[data-want]'))) { toggleWant(x.dataset.want); return; }
        if ((x = f('[data-q]'))) { search.value = x.dataset.q; nav.q = x.dataset.q; hist.length = 0; nav.item = null; nav.v = 'search'; render(true); return; }
        if ((x = f('[data-id]'))) { const id = x.dataset.id; if (M.owned(id) && !inStore() && !x.classList.contains('bk-ban')) openItem(id); else K.show(id); }
      });
      scroll.addEventListener('contextmenu', e => {
        const x = e.target.closest('[data-id]'); if (!x) return;
        e.preventDefault(); x.classList.add('bk-ctx');
        api.menu(itemMenu(byId(x.dataset.id)), S.evPos(e), { onClose: () => x.classList.remove('bk-ctx') });
      });
      sb.addEventListener('click', e => {
        if (e.target.closest('[data-a=newcol]')) { newCol(); return; }
        const x = e.target.closest('[data-v]'); if (x) K.go(x.dataset.v);
      });
      sb.addEventListener('contextmenu', e => { const x = e.target.closest('[data-col]'); if (!x) return; e.preventDefault(); const c = D().cols.find(c => c.id === x.dataset.col); if (c) api.menu(colMenu(c), S.evPos(e)); });
      tb.addEventListener('click', e => {
        const b = e.target.closest('[data-a]'); if (!b) return;
        if (b.dataset.a === 'back') K.back();
        else if (b.dataset.a === 'sort') api.menu([{ header: '排序方式' }].concat([['recent', '最近'], ['title', '书名'], ['author', '作者']].map(x => ({ label: x[1], checked: D().sort === x[0], action: () => K.setSort(x[0]) }))), { anchor: b, side: 'bottom', align: 'end', gap: 2 });
        else if (b.dataset.a === 'colmore') { const c = D().cols.find(c => 'col:' + c.id === nav.v); if (c) api.menu(colMenu(c), { anchor: b, side: 'bottom', align: 'end', gap: 2 }); }
      });
      api.listen(document, 'keydown', e => {
        if (!api.isActive() || e.metaKey || e.ctrlKey || e.altKey || NS.ui.menuOpen() || !A.id) return;
        if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable) return;
        if (e.key === ' ') { e.preventDefault(); K.atoggle(); }
      });
      api.sub('books:changed', from => { if (from === api.win.id) return; M.reload(); refresh(); });
      api.cleanup(() => { apSave(); delete api.bk; });
      api.onArgs(a => { if (a && a.show) K.go(a.show); });
      render(); apShow();
    }
  });
/*@@bk-next@@*/
})();
