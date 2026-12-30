(function (root) {
  'use strict';
  var G = 432;
  function floor(x, w) { return { x: x, y: G, w: w, h: 240 }; }
  function ledge(x, y, w) { return { x: x, y: y, w: w, h: 48, oneWay: true }; }
  function post(x, w) { return { x: x, y: G, w: w, h: 240, wooden: true }; }
  function cloud(x, y, w) { return { x: x, y: y, w: w, h: 48, oneWay: true, cloud: true }; }
  function signalLedge(x, y, w, group, on) { var b = ledge(x, y, w); b[on ? 'needsSignal' : 'offSignal'] = group; return b; }
  function woodBridge(x, count, span, delay) {
    var out = [];
    for (var i = 0; i < count; i++) out.push({ type: 'bridge', x: x + i * span, y: G, w: span, h: 24, delay: delay });
    return out;
  }
  function crumble(x, count) {
    var out = [];
    for (var i = 0; i < count; i++) out.push({ type: 'crumble', x: x + i * 48, y: G, w: 48, h: 48, delay: 0.24 });
    return out;
  }
  root.RageLevels = [
    {
      name: '欢迎，勇者', subtitle: '看上去，一切都很正常。', theme: 'grass', width: 1632,
      floors: [floor(0, 432), floor(576, 1056)],
      traps: crumble(432, 3).concat([
        { type: 'pop', x: 816, y: G, w: 96, h: 22, trigger: 744, delay: 0.18 },
        { type: 'spikes', x: 1152, y: G, w: 96, h: 22 }
      ]),
      coins: [{ x: 504, y: 338 }, { x: 1200, y: 320 }],
      signs: [{ x: 216, text: '放心走，路很结实。' }, { x: 696, text: '前方没有尖刺 →' }],
      exit: { x: 1512 },
      hint: '裂纹地板只撑一小会儿。保持移动；过了桥，也别完全相信路牌。'
    },
    {
      name: '金币说它很安全', subtitle: '贪心，是最好的起跳理由。', theme: 'grass', width: 1728,
      floors: [floor(0, 864), floor(1008, 720)],
      traps: [
        { type: 'ceiling', x: 384, y: 300, w: 96, h: 22, trigger: 312, delay: 0.12 },
        { type: 'pop', x: 576, y: G, w: 96, h: 22, trigger: 504, delay: 0.17 },
        { type: 'pop', x: 1200, y: G, w: 96, h: 22, trigger: 1128, delay: 0.17 },
        { type: 'ceiling', x: 1392, y: 300, w: 96, h: 22, trigger: 1296, delay: 0.12 }
      ],
      coins: [{ x: 432, y: 318 }, { x: 936, y: 324 }, { x: 1440, y: 318 }],
      signs: [{ x: 216, text: '金币都在安全的地方。' }, { x: 1056, text: '勇敢起跳！' }],
      exit: { x: 1608 },
      hint: '有些金币专门骗你起跳。先从头顶尖刺下走过，再跳过地刺；断崖要从边缘全力起跳。'
    },
    {
      name: '请勿停留', subtitle: '犹豫一下，地板就先走了。', theme: 'sand', width: 1920,
      floors: [floor(0, 384), floor(912, 1008)],
      traps: crumble(384, 11).concat([
        { type: 'saw', x: 1200, y: 405, r: 23, range: 120, period: 2.6 },
        { type: 'spikes', x: 1488, y: G, w: 96, h: 22 }
      ]),
      coins: [{ x: 552, y: 345 }, { x: 744, y: 345 }, { x: 1536, y: 320 }],
      signs: [{ x: 192, text: '累了就站一会儿。' }, { x: 1008, text: '慢慢来，别着急。' }],
      exit: { x: 1800 },
      hint: '塌桥可以直接跑过。过桥后观察锯子的方向，找准时机跳过去；它不会随机变速。'
    },
    {
      name: '抬头有惊喜', subtitle: '天上不会掉馅饼。', theme: 'sand', width: 1872,
      floors: [floor(0, 720), floor(864, 1008)],
      traps: [
        { type: 'drop', x: 576, y: 72, w: 64, h: 64, trigger: 384, delay: 0.16 },
        { type: 'drop', x: 1104, y: 72, w: 64, h: 64, trigger: 864, triggerEnd: 1070, triggerMode: 'land', delay: 0.16 },
        { type: 'pop', x: 1392, y: G, w: 96, h: 22, trigger: 1320, delay: 0.16 },
        { type: 'spikes', x: 1584, y: G, w: 48, h: 22 }
      ],
      coins: [{ x: 608, y: 330 }, { x: 792, y: 326 }, { x: 1136, y: 330 }],
      signs: [{ x: 216, text: '向前走，别抬头。' }, { x: 960, text: '刚才只是意外。' }],
      exit: { x: 1752 },
      hint: '第一块靠近就会落下；断崖后的落地声会叫醒第二块。落地后别急着冲，诱发后等它砸地，再当台阶跳过。'
    },
    {
      name: '终点前别庆祝', subtitle: '门都看见了，还能有什么事？', theme: 'purple', width: 1968,
      floors: [floor(0, 1056), floor(1200, 768)],
      traps: crumble(1056, 3).concat([
        { type: 'pop', x: 1344, y: G, w: 96, h: 22, trigger: 1272, delay: 0.16 },
        { type: 'chase', x: 1040, y: 405, r: 23, trigger: 1248, speed: 246 },
        { type: 'spikes', x: 1632, y: G, w: 96, h: 22 }
      ]),
      coins: [{ x: 456, y: 354 }, { x: 1104, y: 326 }, { x: 1680, y: 320 }],
      signs: [{ x: 336, text: '恭喜！前面就是终点。' }, { x: 816, text: '可以松手了。' }],
      exit: { x: 1008, fake: true, trigger: 900, target: 1848 },
      hint: '门会逃跑，追到它真正停下的位置。追击锯启动后保持前进，提前跳过地刺。'
    },
    {
      name: '你已经学会了', subtitle: '入门结束。接下来才认真。', theme: 'purple', width: 2352,
      floors: [floor(0, 336), floor(480, 288), floor(912, 1440)],
      traps: crumble(336, 3).concat([
        { type: 'pop', x: 624, y: G, w: 96, h: 22, trigger: 552, delay: 0.16 },
        { type: 'ceiling', x: 1008, y: 300, w: 96, h: 22, trigger: 936, triggerEnd: 1120, triggerMode: 'jump', delay: 0.12 },
        { type: 'drop', x: 1296, y: 72, w: 64, h: 64, trigger: 1104, delay: 0.16 },
        { type: 'saw', x: 1608, y: 405, r: 23, range: 108, period: 2.3 },
        { type: 'pop', x: 1848, y: G, w: 96, h: 22, trigger: 1776, delay: 0.16 }
      ]),
      coins: [{ x: 408, y: 326 }, { x: 840, y: 326 }, { x: 1056, y: 318 }, { x: 1896, y: 320 }],
      signs: [{ x: 168, text: '相信你的肌肉记忆。' }, { x: 1440, text: '剩下的路绝对安全。' }],
      exit: { x: 2112, fake: true, trigger: 2016, target: 2232 },
      hint: '过塌桥，跳地刺；断崖落地后别再贪金币，额外起跳才会叫醒头顶机关。诱发落块再跳，观察锯子，最后别信门。'
    },
    {
      name: '别跳那么高', subtitle: '会跳，不代表每次都该跳高。', theme: 'snow', width: 2208,
      floors: [floor(0, 1008), floor(1152, 1056)],
      traps: [
        { type: 'ceiling', x: 432, y: 285, w: 240, h: 22, always: true },
        { type: 'spikes', x: 480, y: G, w: 48, h: 22 },
        { type: 'spikes', x: 624, y: G, w: 48, h: 22 },
        { type: 'pop', x: 816, y: G, w: 96, h: 22, trigger: 744, delay: 0.16 },
        { type: 'ceiling', x: 1344, y: 285, w: 336, h: 22, always: true },
        { type: 'spikes', x: 1392, y: G, w: 48, h: 22 },
        { type: 'spikes', x: 1584, y: G, w: 48, h: 22 },
        { type: 'pop', x: 1824, y: G, w: 96, h: 22, trigger: 1680, triggerEnd: 1870, triggerMode: 'land', delay: 0.16 }
      ],
      coins: [{ x: 504, y: 319 }, { x: 1080, y: 326 }, { x: 1608, y: 319 }],
      signs: [{ x: 216, text: '按住跳跃，一定能过。' }, { x: 1248, text: '刚才跳得还不够高？' }],
      exit: { x: 2088 },
      hint: '矮顶双刺要轻点短跳，断崖必须长跳。第二段短跳落地后会激活前方突刺，别把安全落地当作可以松手的信号。'
    },
    {
      name: '落脚点请续费', subtitle: '这块地板只限时存在。', theme: 'snow', width: 2112,
      floors: [floor(0, 384), floor(960, 1152)],
      traps: [
        { type: 'vanish', x: 384, y: G, w: 96, h: 48, period: 2.4, solid: 1.5, offset: 0 },
        { type: 'vanish', x: 528, y: G, w: 96, h: 48, period: 2.4, solid: 1.5, offset: 0.45 },
        { type: 'vanish', x: 672, y: G, w: 96, h: 48, period: 2.4, solid: 1.5, offset: 0.9 },
        { type: 'vanish', x: 816, y: G, w: 144, h: 48, period: 2.4, solid: 1.5, offset: 1.35 },
        { type: 'pop', x: 1152, y: G, w: 96, h: 22, trigger: 1080, delay: 0.16 },
        { type: 'saw', x: 1536, y: 405, r: 23, range: 108, period: 2.1 },
        { type: 'spikes', x: 1776, y: G, w: 96, h: 22 }
      ],
      coins: [{ x: 576, y: 340 }, { x: 864, y: 340 }, { x: 1824, y: 325 }],
      signs: [{ x: 192, text: '放心落地，它一直都在。' }, { x: 1008, text: '这下总能休息了。' }],
      exit: { x: 1992 },
      hint: '蓝色边缘的平台会按固定节奏消失。虚线时不能落脚，闪烁说明快没了；在岸上等好时机再连跳。'
    },
    {
      name: '钥匙不包回程', subtitle: '拿到了？现在原路返回。', theme: 'grass', width: 1920,
      floors: [floor(0, 1920)],
      traps: [
        { type: 'spikes', x: 480, y: G, w: 96, h: 22 },
        { type: 'ceiling', x: 768, y: 285, w: 192, h: 22, always: true },
        { type: 'spikes', x: 816, y: G, w: 48, h: 22 },
        { type: 'spikes', x: 1152, y: G, w: 96, h: 22 },
        { type: 'pop', x: 1392, y: G, w: 96, h: 22, trigger: 0, requiresKey: true, delay: 0.23 },
        { type: 'pop', x: 672, y: G, w: 48, h: 22, trigger: 0, requiresKey: true, delay: 0.23 }
      ],
      key: { x: 1716, y: 396 },
      coins: [{ x: 528, y: 326 }, { x: 840, y: 319 }, { x: 1200, y: 326 }],
      signs: [{ x: 240, text: '钥匙在右边，门在这边。' }, { x: 1488, text: '拿完就能轻松回家。' }],
      exit: { x: 144, needsKey: true },
      hint: '门留在起点。去右端拿钥匙，再往左返回；拿到钥匙后会新增两处地刺。头顶矮刺的地方，两程都要短跳。'
    },
    {
      name: '尖刺也要换班', subtitle: '看到空地，别高兴太早。', theme: 'sand', width: 2304,
      floors: [floor(0, 2304)],
      traps: [
        { type: 'pulse', x: 432, y: G, w: 192, h: 22, period: 2.4, active: 1.45, offset: 0 },
        { type: 'ceiling', x: 432, y: 267, w: 192, h: 22, always: true },
        { type: 'pulse', x: 816, y: G, w: 240, h: 22, period: 2.7, active: 1.55, offset: 0.6 },
        { type: 'ceiling', x: 816, y: 267, w: 240, h: 22, always: true },
        { type: 'drop', x: 1296, y: 72, w: 64, h: 64, trigger: 1104, triggerEnd: 1280, triggerMode: 'jump', delay: 0.10 },
        { type: 'pulse', x: 1536, y: G, w: 240, h: 22, period: 2.7, active: 1.65, offset: 1.2 },
        { type: 'ceiling', x: 1536, y: 267, w: 240, h: 22, always: true },
        { type: 'spikes', x: 1920, y: G, w: 96, h: 22 }
      ],
      coins: [{ x: 528, y: 326 }, { x: 936, y: 326 }, { x: 1280, y: 318 }, { x: 1656, y: 326 }],
      signs: [{ x: 240, text: '地刺下班了，快冲。' }, { x: 1104, text: '时间刚刚好。' }],
      exit: { x: 2184 },
      hint: '长地刺和矮顶组合要等缩回后跑过。中段起跳会叫醒落块；想贪金币就先诱发机关，别直接跳到它下面。'
    },
    {
      name: '回头也别松手', subtitle: '身后的锯子，也拿到了钥匙。', theme: 'purple', width: 2208,
      floors: [floor(0, 768), floor(1056, 1152)],
      traps: [
        { type: 'spikes', x: 384, y: G, w: 96, h: 22 },
        { type: 'vanish', x: 768, y: G, w: 96, h: 48, period: 2.5, solid: 1.65, offset: 0.6 },
        { type: 'vanish', x: 912, y: G, w: 144, h: 48, period: 2.5, solid: 1.65, offset: 1.1 },
        { type: 'spikes', x: 1296, y: G, w: 96, h: 22 },
        { type: 'pop', x: 1632, y: G, w: 96, h: 22, trigger: 0, requiresKey: true, delay: 0.2 },
        { type: 'chase', x: 2180, y: 405, r: 25, trigger: 0, requiresKey: true, direction: -1, speed: 205, delay: 0.7 }
      ],
      key: { x: 1944, y: 396 },
      coins: [{ x: 432, y: 326 }, { x: 984, y: 340 }, { x: 1344, y: 326 }],
      signs: [{ x: 192, text: '回去的路，你已经熟了。' }, { x: 1728, text: '拿到就走，别回头看。' }],
      exit: { x: 144, needsKey: true },
      hint: '拿钥匙后立刻往左，锯子会从右边追来。回程新增的地刺要跳过；消失平台的节奏不重置，提前留好等候距离。'
    },
    {
      name: '最后一次相信你', subtitle: '前面学过的，这里都会考。', theme: 'snow', width: 2880,
      floors: [floor(0, 672), floor(1104, 1776)],
      traps: [
        { type: 'ceiling', x: 336, y: 285, w: 240, h: 22, always: true },
        { type: 'spikes', x: 384, y: G, w: 48, h: 22 },
        { type: 'spikes', x: 528, y: G, w: 48, h: 22 },
        { type: 'vanish', x: 672, y: G, w: 96, h: 48, period: 2.2, solid: 1.45, offset: 0 },
        { type: 'vanish', x: 816, y: G, w: 96, h: 48, period: 2.2, solid: 1.45, offset: 0.5 },
        { type: 'vanish', x: 960, y: G, w: 144, h: 48, period: 2.2, solid: 1.45, offset: 1 },
        { type: 'drop', x: 1392, y: 72, w: 64, h: 64, trigger: 1104, triggerEnd: 1360, triggerMode: 'land', delay: 0.12 },
        { type: 'pulse', x: 1632, y: G, w: 240, h: 22, period: 2.5, active: 1.4, offset: 0.4 },
        { type: 'ceiling', x: 1632, y: 267, w: 240, h: 22, always: true },
        { type: 'saw', x: 2136, y: 405, r: 24, range: 108, period: 1.9 },
        { type: 'pop', x: 2400, y: G, w: 96, h: 22, trigger: 2328, delay: 0.12 },
        { type: 'chase', x: 2256, y: 405, r: 24, trigger: 2480, speed: 248 }
      ],
      coins: [{ x: 408, y: 319 }, { x: 888, y: 340 }, { x: 1752, y: 326 }, { x: 2448, y: 326 }],
      signs: [{ x: 168, text: '最后一关，不骗你。' }, { x: 1152, text: '到这儿就简单了。' }, { x: 2520, text: '这次一定是真的 →' }],
      exit: { x: 2604, fake: true, trigger: 2520, target: 2760 },
      hint: '短跳过双刺，踩准消失平台；落块先诱发再跳。等节奏刺缩回，一口气跑过。最后连跳躲锯和突刺，别在门前停下。'
    },
    {
      name: '它只是路过', subtitle: '可爱，不代表可以抱。', theme: 'grass', width: 1872,
      floors: [floor(0, 1872)],
      enemies: [{ kind: 'mouse', x: 432, range: 72, speed: 92 }, { kind: 'mouse', x: 1224, range: 72, speed: 110, direction: -1 }],
      traps: [{ type: 'pop', x: 864, y: G, w: 96, h: 22, trigger: 792, delay: 0.18 }, { type: 'spikes', x: 1488, y: G, w: 96, h: 22 }],
      coins: [{ x: 468, y: 324 }, { x: 1260, y: 324 }],
      signs: [{ x: 216, text: '小动物都很温顺。' }, { x: 1056, text: '再抱一次试试？' }],
      exit: { x: 1752 },
      hint: '普通小鼠可以从上方落下踩背，也可以直接跳过；横着碰到仍会失败。观察巡逻转向，别把跳跃落点交给它。'
    },
    {
      name: '软乎乎也别抱', subtitle: '踩赢了，也可能输在反弹。', theme: 'purple', width: 2016,
      floors: [floor(0, 2016)],
      enemies: [{ kind: 'slime', x: 600, range: 48, speed: 72 }, { kind: 'slime', x: 1440, range: 60, speed: 80 }],
      traps: [{ type: 'ceiling', x: 720, y: 320, w: 144, h: 22, always: true }, { type: 'spikes', x: 1104, y: G, w: 96, h: 22 }, { type: 'ceiling', x: 1560, y: 320, w: 144, h: 22, always: true }],
      coins: [{ x: 636, y: 324 }, { x: 1480, y: 324 }],
      signs: [{ x: 288, text: '踩一下就安全了。' }, { x: 1296, text: '小心弹得太开心。' }],
      exit: { x: 1896 },
      hint: '普通史莱姆能踩，但踩头会自动反弹。它前方有顶刺，别靠反弹闷头往前；也可以整只跨过，落地后再走过矮顶。'
    },
    {
      name: '蛙在等你跳', subtitle: '它刚才真的没动。', theme: 'grass', width: 2160,
      floors: [floor(0, 864), floor(1008, 1152)],
      enemies: [{ kind: 'frog', x: 528, range: 160 }, { kind: 'frog', x: 1272, range: 160 }],
      traps: [{ type: 'pop', x: 1536, y: G, w: 96, h: 22, trigger: 1464, delay: 0.18 }, { type: 'spikes', x: 1776, y: G, w: 96, h: 22 }],
      coins: [{ x: 564, y: 324 }, { x: 936, y: 326 }],
      signs: [{ x: 240, text: '它只是坐在这里。' }, { x: 1104, text: '这只应该不会跳。' }],
      exit: { x: 2040 },
      hint: '靠近后青蛙先蹲伏，再朝当时的方向跳扑；空中不会追踪你。先诱发再退开，等它跃起后从空档通过，或找机会踩背。'
    },
    {
      name: '缩壳不等于投降', subtitle: '壳越安静，越别踩。', theme: 'sand', width: 2160,
      floors: [floor(0, 2160)],
      enemies: [{ kind: 'snail', x: 456, range: 72, speed: 44 }, { kind: 'snail', x: 984, range: 72, speed: 48 }, { kind: 'snail', x: 1752, range: 54, speed: 48 }],
      traps: [{ type: 'ceiling', x: 1296, y: 285, w: 240, h: 22, always: true }, { type: 'spikes', x: 1392, y: G, w: 48, h: 22 }],
      coins: [{ x: 492, y: 324 }, { x: 1020, y: 324 }],
      signs: [{ x: 216, text: '缩起来就是认输了。' }, { x: 1608, text: '最后一只也很乖。' }],
      exit: { x: 2040 },
      hint: '蜗牛看到近处起跳会缩壳，硬壳期间不能踩。先看姿态再选择跨过；普通状态踩一下只会让它缩壳，并不会消失。'
    },
    {
      name: '免费送你上天', subtitle: '免费服务，概不负责。', theme: 'snow', width: 2160,
      floors: [floor(0, 624), floor(912, 1248)],
      springs: [{ x: 576, power: 1100 }, { x: 1344, power: 920 }],
      traps: [{ type: 'ceiling', x: 1296, y: 230, w: 192, h: 22, always: true }, { type: 'pop', x: 1680, y: G, w: 96, h: 22, trigger: 1608, delay: 0.17 }],
      coins: [{ x: 768, y: 170 }, { x: 1380, y: 305 }],
      signs: [{ x: 336, text: '第一次免费，放心踩。' }, { x: 1104, text: '再送你飞一次？' }],
      exit: { x: 2040 },
      hint: '第一只弹簧用于过宽沟，走上去自动弹射并持续向右。第二只上方有顶刺，要普通跳跃跨过弹簧。松开跳跃键可截短上升。'
    },
    {
      name: '动物园不包售后', subtitle: '刚认识的朋友，都来了。', theme: 'grass', width: 2496,
      floors: [floor(0, 624), floor(912, 1584)],
      enemies: [{ kind: 'mouse', x: 360, range: 48, speed: 85 }, { kind: 'frog', x: 1176, range: 144 }, { kind: 'snail', x: 1536, range: 48, speed: 46 }, { kind: 'slime', x: 1880, range: 60, speed: 74 }],
      springs: [{ x: 576, power: 1100 }],
      traps: [{ type: 'pop', x: 2112, y: G, w: 96, h: 22, trigger: 2040, delay: 0.17 }],
      coins: [{ x: 768, y: 175 }, { x: 1572, y: 324 }, { x: 1916, y: 324 }],
      signs: [{ x: 168, text: '都是老朋友了。' }, { x: 1296, text: '依次拥抱，不要插队。' }],
      exit: { x: 2256, fake: true, trigger: 2160, target: 2376 },
      hint: '先过小鼠，用弹簧跨宽沟；诱青蛙跳离通道，跨过硬壳，躲开或踩史莱姆。每次起跳都先看下一处落点，门还是可能跑。'
    }
  ];
  root.RageLevels = root.RageLevels.concat([
    {
      name: '蜜蜂不追金币', subtitle: '它盯上的，是跳起来的你。', theme: 'grass', width: 2208,
      floors: [floor(0, 2208)],
      enemies: [{ kind: 'bee', x: 576, range: 36 }, { kind: 'bee', x: 1296, range: 44 }],
      traps: [{ type: 'spikes', x: 912, y: G, w: 96, h: 22 }, { type: 'pop', x: 1632, y: G, w: 96, h: 22, trigger: 1560, delay: 0.18 }],
      coins: [{ x: 564, y: 314 }, { x: 1296, y: 314 }],
      signs: [{ x: 240, text: '蜜蜂只对花感兴趣。' }, { x: 1104, text: '跳起来跟它打个招呼。' }],
      exit: { x: 2088 },
      hint: '蜜蜂先亮预兆，再朝预兆出现时你所在的位置俯冲，途中不会追踪。先在地面诱它，离开落点再通过；飞虫不能踩，别为金币高跳。'
    },
    {
      name: '你跳它也跳', subtitle: '你的起跳，它听得见。', theme: 'purple', width: 2232,
      floors: [floor(0, 2232)],
      enemies: [{ kind: 'fly', x: 624, range: 48 }, { kind: 'fly', x: 1248, range: 48 }],
      traps: [{ type: 'spikes', x: 672, y: G, w: 48, h: 22 }, { type: 'spikes', x: 1296, y: G, w: 48, h: 22 }, { type: 'ceiling', x: 1536, y: 285, w: 192, h: 22, always: true }, { type: 'spikes', x: 1584, y: G, w: 48, h: 22 }],
      coins: [{ x: 648, y: 318 }, { x: 1272, y: 318 }],
      signs: [{ x: 288, text: '跳过去，就没事了。' }, { x: 1008, text: '一起起跳才有气氛。' }],
      exit: { x: 2112 },
      hint: '苍蝇会对近处真实起跳作出反应，先预告再向上飞。可在安全处短跳诱它升空，再从低路穿过；带刺处等跳线空出来再跳。'
    },
    {
      name: '瓢虫开飞行模式', subtitle: '地面规则，只管它还在地面时。', theme: 'grass', width: 2328,
      floors: [floor(0, 864), floor(1008, 1320)],
      enemies: [{ kind: 'ladybug', x: 576, range: 120, speed: 100 }, { kind: 'ladybug', x: 1320, range: 144, speed: 96 }],
      traps: [{ type: 'pop', x: 1656, y: G, w: 96, h: 22, trigger: 1584, delay: 0.17 }, { type: 'saw', x: 1908, y: 405, r: 23, range: 84, period: 2.4 }],
      coins: [{ x: 600, y: 326 }, { x: 936, y: 326 }, { x: 1344, y: 326 }],
      signs: [{ x: 240, text: '瓢虫当然只会走路。' }, { x: 1056, text: '还按刚才的方法就行。' }],
      exit: { x: 2208 },
      hint: '瓢虫走到巡逻边缘会展翅预告，再飞回另一端。步行时可以踩背，展翅和飞行时不能踩；等它飞离后再选落点，别追着它起跳。'
    },
    {
      name: '有刺的那只别踩', subtitle: '都软乎乎，区别长在头上。', theme: 'sand', width: 2376,
      floors: [floor(0, 2376)],
      enemies: [{ kind: 'slime', x: 432, range: 48, speed: 70 }, { kind: 'spike', x: 648, range: 36, speed: 60 }, { kind: 'slime', x: 1368, range: 42, speed: 70 }, { kind: 'spike', x: 1560, range: 48, speed: 80 }],
      traps: [{ type: 'spikes', x: 1008, y: G, w: 96, h: 22 }, { type: 'ceiling', x: 1848, y: 285, w: 192, h: 22, always: true }, { type: 'spikes', x: 1896, y: G, w: 48, h: 22 }],
      coins: [{ x: 466, y: 324 }, { x: 682, y: 324 }, { x: 1594, y: 324 }],
      signs: [{ x: 216, text: '史莱姆嘛，踩就完了。' }, { x: 1200, text: '两个看着差不多。' }],
      exit: { x: 2256 },
      hint: '无刺普通史莱姆可踩反弹，头上长刺的完全不能踩。两只连续出现时，主动落地重整节奏，或一只一只跨过，不要闭眼连踩。'
    },
    {
      name: '火气比你还大', subtitle: '有些热情，真的接不住。', theme: 'sand', width: 2280,
      floors: [floor(0, 2280)],
      enemies: [{ kind: 'fire', x: 480, range: 84, speed: 65 }, { kind: 'fire', x: 1248, range: 72, speed: 80 }],
      traps: [{ type: 'pulse', element: 'fire', x: 816, y: G, w: 96, h: 64, period: 2.8, active: 1.35, offset: 0.4 }, { type: 'pulse', element: 'fire', x: 1584, y: G, w: 144, h: 64, period: 2.9, active: 1.3, offset: 0.8 }, { type: 'spikes', x: 1872, y: G, w: 96, h: 22 }],
      coins: [{ x: 514, y: 324 }, { x: 864, y: 320 }, { x: 1282, y: 324 }],
      signs: [{ x: 216, text: '暖手可以，拥抱不行。' }, { x: 1056, text: '刚才只是火气有点大。' }],
      exit: { x: 2160 },
      hint: '火史莱姆和喷口都不能踩。先跳过火史莱姆，留在喷口以外等它熄火，再一口气跑过；红点与小火苗是在预告下一轮。'
    },
    {
      name: '园长亲自送客', subtitle: '今天全员上班。', theme: 'purple', width: 3240,
      floors: [floor(0, 720), floor(864, 2376)],
      enemies: [{ kind: 'mouse', x: 360, range: 48, speed: 90 }, { kind: 'frog', x: 1104, range: 120 }, { kind: 'snail', x: 1560, range: 48, speed: 46 }, { kind: 'bee', x: 2088, range: 36 }, { kind: 'spike', x: 2380, range: 40, speed: 64 }],
      traps: crumble(720, 3).concat([{ type: 'pop', x: 1776, y: G, w: 96, h: 22, trigger: 1704, delay: 0.17 }, { type: 'pulse', element: 'fire', x: 2568, y: G, w: 96, h: 64, period: 2.8, active: 1.4, offset: 0.7 }]),
      coins: [{ x: 792, y: 326 }, { x: 1594, y: 324 }, { x: 2100, y: 314 }],
      signs: [{ x: 168, text: '出园请依次合影。' }, { x: 1368, text: '每一只都想送送你。' }, { x: 2760, text: '门就在这里，真的。' }],
      exit: { x: 2880, fake: true, trigger: 2784, target: 3120 },
      hint: '巡逻鼠、塌桥、青蛙、硬壳、蜜蜂、带刺软体和喷火依次分段通过。每个空档先稳住，再读下一只动物的状态；门前也别松手。'
    }
  ]);
  root.RageLevels = root.RageLevels.concat([
    {
      name: '弹簧也分脾气', subtitle: '同样是免费，落点可不一样。', theme: 'snow', width: 2304,
      floors: [floor(0, 576), floor(864, 1440)],
      springs: [{ x: 528, power: 1100 }, { x: 1152, power: 780 }, { x: 1728, power: 1100 }],
      enemies: [{ kind: 'spike', x: 984, range: 28, speed: 54 }],
      traps: [{ type: 'spikes', x: 1296, y: G, w: 96, h: 22 }, { type: 'ceiling', x: 1680, y: 230, w: 192, h: 22, always: true }, { type: 'pop', x: 2016, y: G, w: 96, h: 22, trigger: 1944, delay: 0.17 }],
      coins: [{ x: 720, y: 170 }, { x: 1370, y: 295 }, { x: 1760, y: 275 }],
      signs: [{ x: 288, text: '三个弹簧，一样的快乐。' }, { x: 1536, text: '第三次更高兴。' }],
      exit: { x: 2184 },
      hint: '第一处弹簧过宽沟，保持向右并观察落地的刺软体；第二处弹力低，要从它前侧带速通过地刺；第三处上方有顶刺，普通跳跃跨过弹簧。'
    },
    {
      name: '站稳了再发货', subtitle: '你停了，地板没停。', theme: 'sand', width: 2208,
      floors: [floor(0, 2208)],
      conveyors: [{ x: 336, y: G, w: 336, speed: 150 }, { x: 1104, y: G, w: 384, speed: -140 }],
      enemies: [{ kind: 'mouse', x: 960, range: 30, speed: 74 }],
      traps: [{ type: 'spikes', x: 720, y: G, w: 96, h: 22 }, { type: 'pop', x: 1680, y: G, w: 96, h: 22, trigger: 1608, delay: 0.17 }],
      coins: [{ x: 600, y: 326 }, { x: 1336, y: 326 }],
      signs: [{ x: 168, text: '站着等，货会自己到。' }, { x: 936, text: '回头不是返工。' }],
      exit: { x: 2088 },
      hint: '箭头带会持续推你；逆着走可以抵消推力，跳离后仍带着水平惯性。先在安全边界观察，再选起跳点；后半段带向相反，别用同一个起跳节奏。'
    },
    {
      name: '逆风不包邮', subtitle: '跳得够高，也可能跳得不够远。', theme: 'purple', width: 2592,
      floors: [floor(0, 864), floor(1056, 672), floor(2016, 576)],
      conveyors: [{ x: 336, y: G, w: 480, speed: -160 }, { x: 1392, y: G, w: 336, speed: 170 }],
      traps: [{ type: 'spikes', x: 2184, y: G, w: 96, h: 22 }],
      coins: [{ x: 936, y: 326 }, { x: 1872, y: 326 }],
      signs: [{ x: 168, text: '箭头反着，也能一样跳。' }, { x: 1200, text: '这次再晚一点起跳。' }],
      exit: { x: 2472 },
      hint: '第一段先走离逆向带，在末端稳定地面重新起跳；从逆向带上跳会带着逆风。第二段沟更宽，必须借顺向带惯性，从靠近带尾处长跳。'
    },
    {
      name: '物流件请勿抛掷', subtitle: '落地签收的，不一定是朋友。', theme: 'grass', width: 2352,
      floors: [floor(0, 624), floor(912, 1440)],
      springs: [{ x: 576, power: 1100 }, { x: 1536, power: 940 }],
      enemies: [{ kind: 'spike', x: 1020, range: 36, speed: 58 }, { kind: 'spike', x: 1788, range: 48, speed: 68 }],
      traps: [{ type: 'pop', x: 2016, y: G, w: 96, h: 22, trigger: 1944, delay: 0.17 }],
      coins: [{ x: 768, y: 170 }, { x: 1816, y: 290 }],
      signs: [{ x: 288, text: '落点已有人帮你看着。' }, { x: 1320, text: '请直接送到它头上。' }],
      exit: { x: 2232 },
      hint: '弹射落点被带刺史莱姆巡逻占着，它不能踩。弹射后继续看地面，空中改变左右位置或缩短上升，落在敌人侧边安全处，再处理下一段。'
    },
    {
      name: '梯子上面没东西', subtitle: '这次，门真的不在地面。', theme: 'sand', width: 1920,
      floors: [floor(0, 720), ledge(648, 240, 1272)],
      ladders: [{ x: 624, y: 240, w: 48, h: 192 }],
      enemies: [{ kind: 'mouse', x: 1584, range: 48, speed: 74, groundY: 240 }],
      traps: [{ type: 'drop', x: 1008, y: 0, w: 64, h: 64, trigger: 864, delay: 0.18, landY: 240 }, { type: 'ceiling', x: 1248, y: 93, w: 192, h: 22, always: true }, { type: 'spikes', x: 1296, y: 240, w: 48, h: 22 }],
      coins: [{ x: 648, y: 300 }, { x: 1320, y: 127 }],
      signs: [{ x: 336, text: '↑↓ 爬梯，空格跳离。' }, { x: 744, y: 240, text: '上来了，就别抬头。' }],
      exit: { x: 1800, y: 240 },
      hint: '靠近梯子按↑↓攀爬（手机有独立上下按钮），松开可停住，空格可跳离。爬到顶端再向右；先诱发落块，等它落稳再跳过。高台上的矮顶地刺要短跳，门在上层。'
    },
    {
      name: '桥说它承重很好', subtitle: '慢的不是桥，是前面的蜗牛。', theme: 'grass', width: 2112,
      floors: [floor(0, 384), floor(960, 528), floor(1632, 480)],
      enemies: [{ kind: 'snail', x: 312, range: 28, speed: 40 }, { kind: 'snail', x: 1080, range: 36, speed: 44 }],
      traps: woodBridge(384, 6, 96, 0.42).concat(woodBridge(1488, 3, 48, 0.24), [{ type: 'pop', x: 1776, y: G, w: 96, h: 22, trigger: 1704, delay: 0.17 }]),
      coins: [{ x: 576, y: 334 }, { x: 768, y: 334 }, { x: 1560, y: 326 }],
      signs: [{ x: 120, text: '跟着蜗牛慢慢走。' }, { x: 1248, text: '木桥比泥桥还结实。' }],
      exit: { x: 1992 },
      hint: '木桥踩上后逐段计时断裂，比蜗牛的步子快得多。先在岸上跨过蜗牛，过桥不停留；短桥计时更紧。所有桥段每次重试都会恢复。'
    }
  ]);
  root.RageLevels = root.RageLevels.concat([
    {
      name: '按箭头反着想', subtitle: '路牌会骗人，带子不会停。', theme: 'purple', width: 2256,
      floors: [floor(0, 768), floor(960, 1296), ledge(624, 288, 1056)],
      ladders: [{ x: 600, y: 288, w: 48, h: 144 }],
      conveyors: [{ x: 768, y: 288, w: 624, speed: 190 }, { x: 1488, y: G, w: 288, speed: -120 }],
      traps: [{ type: 'spikes', x: 1104, y: 288, w: 192, h: 22 }, { type: 'spikes', x: 1872, y: G, w: 96, h: 22 }],
      coins: [{ x: 816, y: 190 }, { x: 1008, y: 190 }, { x: 912, y: 326 }],
      signs: [{ x: 288, text: '出口在上面，跟箭头。' }, { x: 936, y: 288, text: '继续跟着金币走 →' }, { x: 1320, text: '下面这条路应该不通。' }],
      exit: { x: 2136 },
      hint: '上层金币和路牌把你引向传送带上的地刺，真实门在下层。可直接从地面跨沟，或从梯子退回低路；在逆向带上别太早起跳。'
    },
    {
      name: '蘑菇不能当伞', subtitle: '看着挡住了，不代表真的挡住。', theme: 'grass', width: 2256,
      floors: [floor(0, 576), floor(864, 1392)],
      springs: [{ x: 528, power: 1100 }, { x: 1344, power: 960 }],
      decorations: [{ sprite: 'mushroom_red', x: 1284, y: G, w: 192, h: 192 }, { sprite: 'mushroom_red', x: 960, y: G, w: 96, h: 96 }],
      traps: [{ type: 'ceiling', x: 1296, y: 230, w: 240, h: 22, always: true }, { type: 'pop', x: 1776, y: G, w: 96, h: 22, trigger: 1704, delay: 0.17 }],
      enemies: [{ kind: 'mouse', x: 1968, range: 48, speed: 84 }],
      coins: [{ x: 720, y: 170 }, { x: 1404, y: 285 }],
      signs: [{ x: 288, text: '大蘑菇，肯定能挡一下。' }, { x: 1104, text: '放心弹，它给你撑伞。' }],
      exit: { x: 2136 },
      hint: '蘑菇是装饰，没有支撑或挡刺能力。第一弹簧过沟；第二只藏在蘑菇边，头顶是真尖刺，普通跳跃跨过弹簧，别弹进“伞”里面。'
    },
    {
      name: '挤一挤就过去了', subtitle: '好落点，已经被占了。', theme: 'snow', width: 2352,
      floors: [floor(0, 480), ledge(576, 384, 96), ledge(768, 336, 96), ledge(960, 384, 144), floor(1248, 1104)],
      enemies: [{ kind: 'mouse', x: 790, range: 10, speed: 48, groundY: 336 }, { kind: 'mouse', x: 1008, range: 32, speed: 66, groundY: 384 }, { kind: 'mouse', x: 1656, range: 48, speed: 90 }],
      traps: [{ type: 'pop', x: 1920, y: G, w: 96, h: 22, trigger: 1848, delay: 0.17 }],
      coins: [{ x: 624, y: 290 }, { x: 810, y: 238 }, { x: 1032, y: 290 }],
      signs: [{ x: 264, text: '每块台子都留好位置了。' }, { x: 1392, text: '先来后到，别挤。' }],
      exit: { x: 2232 },
      hint: '窄台上的小鼠会占住中央落点。可以等它转身后落边缘，或从正上方踩背再转移；不要在空中才决定下一块台子。'
    },
    {
      name: '楼梯突然长高了', subtitle: '不是腿短，是开关还没踩。', theme: 'sand', width: 2256,
      floors: [floor(0, 576), ledge(504, 336, 96), ledge(1248, 192, 1008)],
      ladders: [{ x: 480, y: 336, w: 48, h: 96 }],
      switches: [{ x: 540, y: 336, group: 'stairs' }],
      steps: [{ x: 672, y: 288, w: 96, h: 48, group: 'stairs' }, { x: 864, y: 240, w: 96, h: 48, group: 'stairs' }, { x: 1056, y: 192, w: 96, h: 48, group: 'stairs' }],
      traps: [{ type: 'spikes', x: 1536, y: 192, w: 96, h: 22 }],
      coins: [{ x: 720, y: 194 }, { x: 912, y: 146 }, { x: 1104, y: 98 }],
      signs: [{ x: 264, text: '空气楼梯，先信再踩。' }, { x: 1320, y: 192, text: '长高的，不只有楼梯。' }],
      exit: { x: 2136, y: 192, needsSwitch: 'stairs' },
      hint: '先爬上小台踩绿开关，虚线台阶才会升起并变实。可等台阶到位再连跳，也可踩住上升台随它升高；出口必须开关启动后才开。'
    },
    {
      name: '一件换一件', subtitle: '第一弹不等第二弹准备好。', theme: 'purple', width: 2400,
      floors: [floor(0, 576), floor(1392, 1008)],
      springs: [{ x: 528, power: 1100 }, { x: 1056, power: 1100, supportTrap: 0 }],
      traps: [{ type: 'vanish', x: 864, y: G, w: 240, h: 48, period: 3.4, solid: 1.9, offset: 0.2 }, { type: 'spikes', x: 1632, y: G, w: 96, h: 22 }, { type: 'pop', x: 1968, y: G, w: 96, h: 22, trigger: 1896, delay: 0.17 }],
      coins: [{ x: 720, y: 170 }, { x: 984, y: 326 }, { x: 1248, y: 170 }],
      signs: [{ x: 288, text: '踩了就能一口气到。' }, { x: 1488, text: '刚才只是中转延误。' }],
      exit: { x: 2280 },
      hint: '第二只弹簧和中转台一起出现/消失。在第一只前等好相位，确保落台时平台为实线，跑到第二只再弹走；虚线时弹簧也不能踩。'
    },
    {
      name: '签收前还有一跳', subtitle: '门自己走了，怎么还催签收？', theme: 'grass', width: 2880,
      floors: [floor(0, 576), floor(864, 2016), ledge(1344, 288, 720)],
      springs: [{ x: 528, power: 1100 }, { x: 1872, y: 288, power: 780 }],
      conveyors: [{ x: 1008, y: G, w: 336, speed: 130 }],
      ladders: [{ x: 1320, y: 288, w: 48, h: 144 }],
      switches: [{ x: 1680, y: 288, group: 'delivery' }],
      enemies: [{ kind: 'mouse', x: 1032, range: 48, speed: 80 }, { kind: 'mouse', x: 1944, range: 36, speed: 62, groundY: 288 }],
      traps: [{ type: 'spikes', x: 2448, y: G, w: 96, h: 22 }],
      coins: [{ x: 720, y: 170 }, { x: 1728, y: 194 }, { x: 1920, y: 160 }],
      signs: [{ x: 288, text: '发货→上楼盖章→签收。' }, { x: 1440, y: 288, text: '踩绿开关，才给你开门。' }, { x: 2184, text: '门就在原地，放心签。' }],
      exit: { x: 2400, fake: true, trigger: 2260, target: 2712, needsSwitch: 'delivery', platform: { offset: -48, w: 144 } },
      hint: '先弹过沟，借传送带接近梯子，上楼踩绿开关，再看高台弹簧的落点。门会带着自己的平台往右滑，脚下尖刺仍要跳；没有盖章，门不会开。'
    }
  ]);
  root.RageLevels = root.RageLevels.concat([
    {
      name: '水里有条好朋友', subtitle: '它想送你一程，方向朝下。', theme: 'sand', width: 2208,
      floors: [floor(0, 480), post(624, 96), post(864, 96), floor(1104, 1104)],
      waters: [{ x: 480, y: G + 28, w: 624 }],
      enemies: [{ kind: 'fish_blue', x: 752, surface: G + 30, height: 176, noticeRange: 230 }, { kind: 'fish_blue', x: 1000, surface: G + 30, height: 156, rest: 1.35 }],
      traps: [{ type: 'pop', x: 1632, y: G, w: 96, h: 22, trigger: 1560, delay: 0.18 }],
      coins: [{ x: 768, y: 322 }, { x: 1016, y: 322 }], signs: [{ x: 240, text: '踩着鱼过去，更省力。' }, { x: 1272, text: '上岸就安全了。' }],
      exit: { x: 2088 },
      hint: '蓝鱼前先冒水纹和叹号，再沿固定竖线跃起，不能踩背。木桩能站，水面不能。站在木桩边诱发，等鱼落回水里再跨；水面金币只是诱饵。'
    },
    {
      name: '黄色那条走横线', subtitle: '会躲竖线了？那换一条。', theme: 'sand', width: 2304,
      floors: [floor(0, 480), ledge(480, G, 576), floor(1056, 432), ledge(1488, G, 384), floor(1872, 432)],
      waters: [{ x: 480, y: G + 46, w: 576 }, { x: 1488, y: G + 46, w: 384 }],
      enemies: [{ kind: 'fish_yellow', x: 672, surface: G + 22, travel: 280, height: 68, noticeRange: 220, rest: 1.4 }, { kind: 'fish_yellow', x: 1760, surface: G + 22, direction: -1, travel: 240, height: 76, noticeRange: 240 }],
      traps: [{ type: 'spikes', x: 1272, y: G, w: 48, h: 22 }],
      coins: [{ x: 816, y: 370 }, { x: 1620, y: 360 }], signs: [{ x: 240, text: '黄的也只会往上跳。' }, { x: 1152, text: '另一条从对面来。' }], exit: { x: 2184 },
      hint: '黄鱼锁定自己的横穿方向，不追踪你。桥头先诱发，退开等它穿过后跟进；第二条从右往左穿，别站在桥中央等。'
    },
    {
      name: '紫鱼负责天花板', subtitle: '跳高不行，跳低也要挑时间。', theme: 'purple', width: 2160,
      floors: [floor(0, 576), ledge(576, G, 864), floor(1440, 720)],
      waters: [{ x: 576, y: G + 42, w: 864 }],
      enemies: [{ kind: 'fish_purple', x: 784, surface: G + 24, height: 152, duration: 1.3, rest: 1.3, noticeRange: 210 }, { kind: 'fish_purple', x: 1168, surface: G + 24, height: 168, duration: 1.25, rest: 1.4 }],
      traps: [{ type: 'ceiling', x: 624, y: 270, w: 768, h: 22, always: true }, { type: 'spikes', x: 960, y: G, w: 48, h: 22 }, { type: 'pop', x: 1728, y: G, w: 96, h: 22, trigger: 1656, delay: 0.18 }],
      coins: [{ x: 800, y: 350 }, { x: 1184, y: 350 }], signs: [{ x: 312, text: '低头就没有危险。' }, { x: 1512, text: '现在可以抬头了。' }], exit: { x: 2040 },
      hint: '紫鱼先预警，再封住整条竖直跳线。别用长跳撞顶刺，等鱼落回水里，从桥面走过鱼的位置，遇地刺再短跳。'
    },
    {
      name: '钓的就是你', subtitle: '那颗宝石，标价一条命。', theme: 'sand', width: 2352,
      floors: [floor(0, 576), post(720, 144), floor(1008, 1344)],
      waters: [{ x: 576, y: G + 30, w: 432 }],
      enemies: [{ kind: 'fish_blue', x: 882, surface: G + 30, height: 188, noticeRange: 240 }],
      traps: [{ type: 'pop', x: 1056, y: G, w: 96, h: 22, trigger: 900, delay: 0.20, requiresCoin: 0 }, { type: 'ceiling', x: 1488, y: 285, w: 240, h: 22, always: true }, { type: 'spikes', x: 1536, y: G, w: 48, h: 22 }],
      coins: [{ x: 792, y: 407, sprite: 'gem_blue' }, { x: 1584, y: 330 }], signs: [{ x: 288, text: '宝石免费，落点也免费。' }, { x: 1248, text: '不拿也能过，真的。' }], exit: { x: 2232 },
      hint: '金币和宝石都不影响通关。可高跳略过低处宝石；若要收集，先落到木桩，诱鱼回水，靠近对岸时宝石会让落点冒刺，记得多留一跳。'
    },
    {
      name: '嘴巴只是装饰吗', subtitle: '靠近看清楚，正好够得着。', theme: 'sand', width: 2256,
      floors: [floor(0, 720), post(864, 144), floor(1152, 1104)],
      waters: [{ x: 720, y: G + 30, w: 432 }],
      enemies: [{ kind: 'barnacle', x: 624, surface: G, reach: 86, noticeRange: 165, warning: 0.32, rest: 1.5 }, { kind: 'barnacle', x: 922, surface: G, reach: 86, noticeRange: 180, rest: 1.4 }, { kind: 'barnacle', x: 1576, surface: G, reach: 92, noticeRange: 170 }],
      traps: [{ type: 'ceiling', x: 1488, y: 270, w: 288, h: 22, always: true }],
      coins: [{ x: 640, y: 330 }, { x: 940, y: 326 }, { x: 1592, y: 342 }], signs: [{ x: 288, text: '紫色嘴巴，不会动吧。' }, { x: 1248, text: '跳高点？上面也有嘴。' }], exit: { x: 2136 },
      hint: '藤壶蓄势后朝上伸嘴，身体和伸出的嘴都不能踩。先靠近诱发，再等它缩回，跳过闭合的小身体；末段有顶刺，必须在回缩空窗短跳。'
    },
    {
      name: '地里也有鱼吗', subtitle: '土包看着稳，还会主动长高。', theme: 'grass', width: 2496,
      floors: [floor(0, 864), floor(1008, 1488)], waters: [{ x: 864, y: G + 32, w: 144 }],
      enemies: [{ kind: 'worm', x: 528, surface: G, height: 82, noticeRange: 190 }, { kind: 'worm', x: 1192, surface: G, height: 80, noticeRange: 200 }, { kind: 'worm', x: 1780, surface: G, height: 94, noticeRange: 200, warning: 0.28 }],
      traps: [{ type: 'spikes', x: 1440, y: G, w: 96, h: 22 }, { type: 'ceiling', x: 1680, y: 270, w: 336, h: 22, always: true }, { type: 'pop', x: 2160, y: G, w: 96, h: 22, trigger: 2088, delay: 0.17 }],
      coins: [{ x: 548, y: 332 }, { x: 936, y: 326 }, { x: 1800, y: 340 }], signs: [{ x: 264, text: '土包就是免费的台阶。' }, { x: 1104, text: '怎么岸上也有水纹？' }], exit: { x: 2376 },
      hint: '地虫出土前土包鼓起并出现叹号，出土期间不能踩；土包也不能站。靠近诱发，在安全地面等它落回地下再通过，矮顶下不要为了躲虫长跳。'
    }
  ]);
  root.RageLevels = root.RageLevels.concat([
    {
      name: '圈圈不是甜甜圈', subtitle: '它的圈，是给你绕的。', theme: 'grass', width: 2352,
      intro: '环虫更宽、出土更久 · 两只都缩回后再过',
      floors: [floor(0, 912), floor(1056, 1296)], waters: [{ x: 912, y: G + 30, w: 144 }],
      enemies: [{ kind: 'worm_ring', x: 576, surface: G, height: 86, noticeRange: 220, rest: 1.3 }, { kind: 'worm', x: 696, surface: G, height: 78, noticeRange: 210, warning: 0.48, rest: 1.6 }, { kind: 'worm_ring', x: 1560, surface: G, height: 86, noticeRange: 220, rest: 1.3 }, { kind: 'worm', x: 1680, surface: G, height: 78, noticeRange: 210, warning: 0.46, rest: 1.6 }],
      traps: [{ type: 'ceiling', x: 480, y: 270, w: 384, h: 22, always: true }, { type: 'ceiling', x: 1488, y: 270, w: 384, h: 22, always: true }, { type: 'spikes', x: 2064, y: G, w: 48, h: 22 }],
      coins: [{ x: 598, y: 346 }, { x: 716, y: 346 }, { x: 1582, y: 346 }], signs: [{ x: 264, text: '一只缩回去，就能走了。' }, { x: 1248, text: '圈圈里没有加命。' }], exit: { x: 2232 },
      hint: '环虫和普通虫都不能踩，环虫身体更宽、出土更久。先在两只虫外诱发，等两只同时缩回的空窗再走过；矮顶下别靠长跳硬闯。'
    },
    {
      name: '三根木桩两条鱼', subtitle: '竖着来一条，横着再送一条。', theme: 'sand', width: 2400,
      floors: [floor(0, 480), post(624, 96), post(888, 96), post(1152, 96), floor(1416, 984)],
      waters: [{ x: 480, y: G + 30, w: 936 }],
      enemies: [{ kind: 'fish_blue', x: 770, surface: G + 30, height: 168, noticeRange: 220, rest: 1.4 }, { kind: 'fish_yellow', x: 1024, surface: G + 24, height: 78, travel: 280, noticeRange: 230, rest: 1.5 }, { kind: 'fish_blue', x: 1316, surface: G + 30, height: 160, noticeRange: 210, rest: 1.4 }],
      traps: [{ type: 'ceiling', x: 1704, y: 285, w: 288, h: 22, always: true }, { type: 'spikes', x: 1776, y: G, w: 48, h: 22 }],
      coins: [{ x: 786, y: 326 }, { x: 1140, y: 356 }, { x: 1332, y: 326 }], signs: [{ x: 240, text: '三根木桩，一口气跳。' }, { x: 1512, text: '到岸再抬头庆祝。' }], exit: { x: 2280 },
      hint: '蓝鱼沿竖线，黄鱼横穿下一根木桩。别连续盲跳，木桩边缘是可观察的中转点；先等竖线退回，再看黄鱼是否已经穿过落点。'
    },
    {
      name: '水是水，火是火', subtitle: '都像地板，两个都不是。', theme: 'sand', width: 2448,
      intro: '蓝水和橙色岩浆都不能站 · 走描边实体高台',
      floors: [floor(0, 480), ledge(600, 336, 144), ledge(816, 288, 144), ledge(1056, 336, 240), floor(1440, 1008)],
      waters: [{ x: 480, y: G + 30, w: 480 }, { x: 960, y: G + 18, w: 480, element: 'lava' }],
      enemies: [{ kind: 'fire', x: 1164, groundY: 336, range: 34, speed: 56 }, { kind: 'fire', x: 1752, range: 52, speed: 70 }],
      traps: [{ type: 'spikes', x: 2088, y: G, w: 96, h: 22 }], coins: [{ x: 672, y: 240 }, { x: 888, y: 192 }, { x: 1200, y: 240 }],
      signs: [{ x: 240, text: '蓝色能踩，橙色不能？' }, { x: 1512, text: '身上着火的也不能踩。' }], exit: { x: 2328 },
      hint: '蓝水和带黄色气泡的橙色岩浆都不能站。走描边实体高台，长跳过宽沟；火史莱姆不能踩背，别把它当落地缓冲。'
    },
    {
      name: '返回请走水路', subtitle: '钥匙包去程，不包桥的心情。', theme: 'purple', width: 2448,
      intro: '取钥匙后桥换相位 · 回程重新看实线与虚线',
      floors: [floor(0, 576), floor(864, 624), floor(1776, 672)], waters: [{ x: 576, y: G + 30, w: 288 }, { x: 1488, y: G + 30, w: 288 }],
      enemies: [{ kind: 'fish_purple', x: 788, surface: G + 30, height: 158, noticeRange: 190, rest: 1.4 }, { kind: 'fish_purple', x: 1698, surface: G + 30, height: 162, noticeRange: 200, rest: 1.4 }],
      traps: [{ type: 'vanish', x: 672, y: G, w: 96, h: 48, period: 3.4, solid: 2.5, offset: 0.2, keyOffset: 1.7 }, { type: 'vanish', x: 1584, y: G, w: 96, h: 48, period: 3.4, solid: 2.5, offset: 0.6, keyOffset: 1.7 }, { type: 'pop', x: 2016, y: G, w: 96, h: 22, trigger: 1900, delay: 0.22, requiresKey: true }],
      coins: [{ x: 720, y: 334 }, { x: 1632, y: 334 }], key: { x: 2304, y: 342 },
      signs: [{ x: 288, text: '拿完钥匙，原路照着跳。' }, { x: 1104, text: '桥变虚线时不能落脚。' }, { x: 2112, text: '领取钥匙，桥也换班。' }], exit: { x: 168, needsKey: true },
      hint: '先到右边拿钥匙，再回左侧门。取钥匙后两块消失桥会错开半个周期，回程重新看实线/虚线与倒计时；在固定岸上等，不在鱼的跳线上等。'
    },
    {
      name: '岸上也不给喘气', subtitle: '鱼没追上来，岸边还有人。', theme: 'grass', width: 2592,
      floors: [floor(0, 576), post(720, 144), floor(1008, 1584)], waters: [{ x: 576, y: G + 30, w: 432 }],
      enemies: [{ kind: 'fish_blue', x: 900, surface: G + 30, height: 176, noticeRange: 220, rest: 1.4 }, { kind: 'barnacle', x: 1152, surface: G, reach: 92, noticeRange: 180, rest: 1.4 }, { kind: 'frog', x: 1560, range: 132 }, { kind: 'barnacle', x: 1908, surface: G, reach: 88, noticeRange: 180, rest: 1.4 }],
      traps: [{ type: 'ceiling', x: 1128, y: 270, w: 288, h: 22, always: true }, { type: 'spikes', x: 2184, y: G, w: 96, h: 22 }],
      coins: [{ x: 924, y: 326 }, { x: 1168, y: 336 }, { x: 1924, y: 336 }], signs: [{ x: 288, text: '上岸以后，想停就停。' }, { x: 1344, text: '青蛙会帮你看落点。' }], exit: { x: 2472 },
      hint: '岸边先留出安全落地距离，别直接落到藤壶上。等嘴回缩后短跳，落到青蛙守区前再诱发它蹲跳；它起跳方向锁定，跳离后才穿过地面空隙。'
    }
  ]);
  root.RageLevels = root.RageLevels.concat([
    {
      name: '不是水族馆出口', subtitle: '鱼都送完了，门也来送你。', theme: 'sand', width: 3168,
      floors: [floor(0, 480), post(624, 96), post(864, 144), floor(1152, 624), post(1920, 96), floor(2208, 960)],
      waters: [{ x: 480, y: G + 30, w: 672 }, { x: 1776, y: G + 30, w: 432 }],
      enemies: [{ kind: 'fish_blue', x: 752, surface: G + 30, height: 170, noticeRange: 220, rest: 1.4 }, { kind: 'fish_yellow', x: 1016, surface: G + 24, direction: -1, travel: 240, height: 76, noticeRange: 235, rest: 1.5 }, { kind: 'barnacle', x: 1376, surface: G, reach: 90, noticeRange: 180, rest: 1.4 }, { kind: 'fish_purple', x: 2072, surface: G + 30, height: 164, noticeRange: 200, rest: 1.4 }],
      traps: [{ type: 'ceiling', x: 1248, y: 270, w: 336, h: 22, always: true }, { type: 'spikes', x: 2352, y: G, w: 48, h: 22 }, { type: 'pop', x: 2832, y: G, w: 96, h: 22, trigger: 2760, delay: 0.18 }],
      coins: [{ x: 768, y: 326 }, { x: 960, y: 354 }, { x: 2088, y: 326 }], signs: [{ x: 240, text: '出馆不需要再看鱼了。' }, { x: 1632, text: '下一条绝对只横着来。' }, { x: 2496, text: '出口到了，可以松手。' }],
      exit: { x: 2688, fake: true, trigger: 2560, target: 3048 },
      hint: '三种鱼沿各自固定轨迹，藤壶在矮顶下等回缩后短跳。最后一根木桩要看紫鱼，门后仍有突刺；门向右滑走后保留落点，不要追着门站进刺里。'
    },
    {
      name: '红钥匙开红门', subtitle: '门认颜色，不认路牌。', theme: 'purple', width: 2496,
      intro: '红钥匙配红锁 · 拿到后回左侧低处开门',
      floors: [floor(0, 864), floor(1008, 1488), ledge(624, 288, 816)], ladders: [{ x: 600, y: 288, w: 48, h: 144 }],
      decorations: [{ sprite: 'door_closed', x: 912, y: 288, w: 48, h: 48 }, { sprite: 'door_closed_top', x: 912, y: 240, w: 48, h: 48 }, { sprite: 'lock_red', x: 923, y: 268, w: 28, h: 28 }],
      traps: [{ type: 'spikes', x: 1296, y: G, w: 96, h: 22 }, { type: 'ceiling', x: 1728, y: 285, w: 288, h: 22, always: true }, { type: 'spikes', x: 1776, y: G, w: 48, h: 22 }, { type: 'pop', x: 576, y: G, w: 96, h: 22, trigger: 500, delay: 0.22, requiresKey: true }],
      coins: [{ x: 1056, y: 190 }, { x: 936, y: 326 }], key: { x: 2320, y: 342, color: 'red' },
      signs: [{ x: 360, text: '红门在楼上，就近开门。' }, { x: 720, y: 288, text: '装饰门也涂了红色。' }, { x: 2112, text: '真门在左边低处。' }], exit: { x: 168, needsKey: true, color: 'red' },
      hint: '看钥匙颜色和锁形标签，拿红钥匙后回左侧地面真门。上层红锁只是装饰，不能通关；回程才伸出的地刺要重新看，不要照去程原样走。'
    },
    {
      name: '蓝按钮不只是门', subtitle: '门开了，脚下也开始营业。', theme: 'snow', width: 2448,
      intro: '蓝开关会开门和升桥，也会叫醒前方地刺',
      floors: [floor(0, 912), ledge(1104, 384, 144), floor(1392, 1056)],
      switches: [{ x: 624, y: G, group: 'blue-gate', color: 'blue' }],
      steps: [{ x: 960, y: G, w: 96, h: 48, group: 'blue-gate' }, { x: 1248, y: 384, w: 96, h: 48, group: 'blue-gate' }],
      traps: [{ type: 'pop', x: 768, y: G, w: 96, h: 22, trigger: 600, delay: 0.32, needsSignal: 'blue-gate' }, { type: 'pop', x: 1104, y: 384, w: 48, h: 22, trigger: 1008, delay: 0.22, needsSignal: 'blue-gate' }, { type: 'spikes', x: 1872, y: G, w: 96, h: 22 }],
      coins: [{ x: 1008, y: 326 }, { x: 1192, y: 288 }], signs: [{ x: 312, text: '只管踩蓝按钮，别管路。' }, { x: 1488, text: '开关一踩，不接受撤回。' }], exit: { x: 2328, needsSwitch: 'blue-gate', switchColor: 'blue' },
      hint: '先踩蓝开关，再看前方突刺预警，给起跳留距离。它同时升起虚线桥和开门；高台左缘也会冒刺，要落在台子右半边，别只盯着门。'
    },
    {
      name: '帮小鼠拿一下', subtitle: '它说借一下，借着就跑了。', theme: 'grass', width: 2352,
      intro: '黄钥匙跟着小鼠走 · 拦截固定巡逻线，不要追进刺区',
      floors: [floor(0, 1632), floor(1776, 576)],
      enemies: [{ kind: 'mouse', x: 1200, range: 180, speed: 140 }, { kind: 'mouse', x: 816, range: 64, speed: 82 }],
      key: { x: 1217, y: 387, color: 'yellow', carrier: 0 },
      traps: [{ type: 'ceiling', x: 720, y: 270, w: 288, h: 22, always: true }, { type: 'spikes', x: 1440, y: G, w: 96, h: 22 }, { type: 'pop', x: 576, y: G, w: 96, h: 22, trigger: 500, delay: 0.22, requiresKey: true }],
      coins: [{ x: 1490, y: 326 }, { x: 1704, y: 326 }], signs: [{ x: 312, text: '跟着小鼠，钥匙包送到。' }, { x: 1056, text: '它会在尖刺前掉头。' }], exit: { x: 168, needsKey: true, color: 'yellow' },
      hint: '携钥匙的小鼠沿固定地面跑道巡逻，到尖刺前会掉头。可以在它迎面来时从上方取钥匙或踩背；别只追背影。拿到后回左门，回程地刺已经伸出。'
    },
    {
      name: '绿色钥匙在上面', subtitle: '爬上去，别急着跳下来。', theme: 'sand', width: 2544,
      intro: '绿钥匙在上层 · 爬梯取钥匙，再向右开绿门',
      floors: [floor(0, 720), ledge(648, 240, 1056), floor(1872, 672)],
      ladders: [{ x: 624, y: 240, w: 48, h: 192 }], waters: [{ x: 720, y: G + 30, w: 1152 }],
      key: { x: 1424, y: 184, color: 'green', platformY: 240 },
      traps: [{ type: 'spikes', x: 1008, y: 240, w: 48, h: 22 }, { type: 'ceiling', x: 1248, y: 93, w: 384, h: 22, always: true }, { type: 'pop', x: 2184, y: G, w: 96, h: 22, trigger: 2112, delay: 0.18 }],
      coins: [{ x: 1056, y: 140 }, { x: 1764, y: 250 }], signs: [{ x: 288, text: '钥匙很高，直接长跳。' }, { x: 744, y: 240, text: '绿钥匙配右边的绿锁。' }, { x: 1944, text: '拿完不用再回左边。' }], exit: { x: 2424, y: G, needsKey: true, color: 'green', forward: true },
      hint: '先爬梯上平台，短跳取绿钥匙，长跳会撞上顶刺。继续往右从平台末端跳向对岸，门在右边，不需要回头；水面下方没有能救你的隐藏路。'
    }
  ]);
  root.RageLevels = root.RageLevels.concat([
    {
      name: '两把钥匙一个坑', subtitle: '顺手拿近的，远的就不顺手了。', theme: 'purple', width: 2688,
      intro: '门要红蓝两把 · 红钥匙会改变消失桥相位',
      floors: [floor(0, 768), floor(1200, 1488)], waters: [{ x: 768, y: G + 30, w: 432 }],
      keys: [{ x: 2472, y: 342, color: 'blue' }, { x: 624, y: 342, color: 'red' }],
      traps: [{ type: 'vanish', x: 912, y: G, w: 144, h: 48, period: 3.6, solid: 2.7, offset: 0.1, keyColor: 'red', keyOffset: 1.8 }, { type: 'spikes', x: 1632, y: G, w: 96, h: 22 }, { type: 'ceiling', x: 2016, y: 285, w: 288, h: 22, always: true }, { type: 'spikes', x: 2064, y: G, w: 48, h: 22 }, { type: 'pop', x: 336, y: G, w: 96, h: 22, trigger: 320, delay: 0.22, requiresKey: true }],
      coins: [{ x: 984, y: 334 }, { x: 2112, y: 326 }], signs: [{ x: 360, text: '红钥匙很近，先拿红的。' }, { x: 1368, text: '远的蓝钥匙，不会催你。' }, { x: 2232, text: '一把开不了双色门。' }],
      exit: { x: 168, requiredKeys: ['red', 'blue'] },
      hint: '必须收齐红、蓝两把才能开左门。红钥匙会让桥错开半周期；可先略过近处红钥匙去取远处蓝钥匙，回程再拿红的，减少在变相位桥上往返。'
    },
    {
      name: '门开了，路没了', subtitle: '先站稳，再扳那根杆。', theme: 'sand', width: 2592,
      intro: '走近踩地扳拉杆 · 门与临时桥只开8.3秒',
      floors: [floor(0, 576), post(720, 96), signalLedge(576, G, 144, 'shift', false), signalLedge(816, G, 144, 'shift', false), signalLedge(912, G, 96, 'shift', true), signalLedge(1152, 384, 96, 'shift', true), floor(1440, 1152)],
      waters: [{ x: 816, y: G + 30, w: 624 }], switches: [{ x: 752, y: G, group: 'shift', mode: 'lever', duration: 8.3 }],
      enemies: [{ kind: 'snail', x: 1944, range: 42, speed: 44 }],
      traps: [{ type: 'ceiling', x: 1632, y: 285, w: 288, h: 22, always: true }, { type: 'spikes', x: 1680, y: G, w: 48, h: 22 }, { type: 'pop', x: 2256, y: G, w: 96, h: 22, trigger: 2184, delay: 0.18 }],
      coins: [{ x: 1008, y: 326 }, { x: 1200, y: 286 }], signs: [{ x: 288, text: '门开了，桥当然也在。' }, { x: 1488, text: '到门前再想下一步。' }], exit: { x: 2472, needsSwitch: 'shift', switchLabel: '拉杆' },
      hint: '先走旧桥到中间稳定木桩，再靠近扳拉杆。旧路会切走，新桥只在8.3秒内实心；别只看开门，先记住两次跨台路线。时间到了可重试，或回拉杆离开再踩以重启。'
    },
    {
      name: '问号箱不回答问题', subtitle: '它吐一枚金币，顺便吐一句谎。', theme: 'grass', width: 2496,
      intro: '跳起顶箱底 · 棕砖能碎，铁箱不碎；金币可不拿',
      floors: [floor(0, 1392), floor(1536, 960)],
      blocks: [{ kind: 'question', x: 624, y: 288, w: 48, h: 48, revealTrap: 0 }, { kind: 'brick', x: 864, y: 336, w: 48, h: 48 }, { kind: 'brick', x: 912, y: 336, w: 48, h: 48 }],
      traps: [{ type: 'ceiling', x: 768, y: 270, w: 336, h: 22, delay: 0.22 }, { type: 'spikes', x: 1776, y: G, w: 96, h: 22 }, { type: 'pop', x: 2112, y: G, w: 96, h: 22, trigger: 2040, delay: 0.18 }],
      coins: [{ x: 936, y: 236 }, { x: 1464, y: 326 }], signs: [{ x: 288, text: '问号箱会告诉你安全路线。' }, { x: 1128, text: '刚才敲出来的，不只有钱。' }], exit: { x: 2376 },
      hint: '从下方跳起来顶问号箱，一箱只给一次金币，同时叫醒右边顶刺。金币不是通关条件，可以不敲；已经敲了就走低路，别从旁边砖台再往顶刺里跳。棕砖从下方能打碎，箱子只能顶动。'
    },
    {
      name: '坚固不等于安全', subtitle: '破得开的是路，砸不碎的是误会。', theme: 'snow', width: 2496,
      intro: '梯口要跳顶碎棕砖 · 灰铁箱敲不碎', breakRequired: true,
      floors: [floor(0, 720), ledge(648, 192, 1728)], ladders: [{ x: 624, y: 192, w: 48, h: 240 }], waters: [{ x: 720, y: G + 30, w: 1776 }],
      blocks: [{ kind: 'brick', x: 624, y: 192, w: 48, h: 48 }, { kind: 'strong', x: 672, y: 192, w: 48, h: 48 }],
      traps: [{ type: 'drop', x: 1200, y: -40, w: 64, h: 64, trigger: 1056, delay: 0.22, landY: 192 }, { type: 'ceiling', x: 1632, y: 42, w: 240, h: 22, always: true }, { type: 'spikes', x: 1680, y: 192, w: 48, h: 22 }],
      coins: [{ x: 1080, y: 98 }, { x: 1728, y: 88 }], signs: [{ x: 336, text: '都长得方，应该都能碎。' }, { x: 744, y: 192, text: '梯口跳着顶，别敲隔壁铁箱。' }, { x: 1392, y: 192, text: '上来还得先看头顶。' }], exit: { x: 2256, y: 192 },
      hint: '爬到梯口下方，按空格跳离并顶碎棕砖，再抓梯子爬上去。旁边灰铁箱不能打碎；上层先诱发落块，落稳后再跳过，后段矮顶用短跳。'
    },
    {
      name: '四个按钮三句谎', subtitle: '牌子意见很多，按钮只认顺序。', theme: 'purple', width: 2496,
      intro: '踩错顺序会全复位 · 红→蓝→绿→黄',
      floors: [floor(0, 2496)],
      sequence: { group: 'four-order', order: ['red', 'blue', 'green', 'yellow'] },
      switches: [{ x: 480, y: G, group: 'order-red', color: 'red', sequence: 'red' }, { x: 768, y: G, group: 'order-yellow', color: 'yellow', sequence: 'yellow' }, { x: 1152, y: G, group: 'order-blue', color: 'blue', sequence: 'blue' }, { x: 1536, y: G, group: 'order-green', color: 'green', sequence: 'green' }],
      traps: [{ type: 'spikes', x: 960, y: G, w: 48, h: 22 }, { type: 'spikes', x: 1728, y: G, w: 96, h: 22 }, { type: 'spikes', x: 2160, y: G, w: 96, h: 22 }],
      enemies: [{ kind: 'mouse', x: 1968, range: 48, speed: 78 }],
      coins: [{ x: 792, y: 326 }, { x: 1776, y: 326 }], signs: [{ x: 240, text: '按地上排的顺序踩。' }, { x: 1032, text: '黄色一定排第二个。' }, { x: 1392, text: '先绿再蓝，保证不开玩笑。' }], exit: { x: 2376, needsSwitch: 'four-order', switchLabel: '四色顺序' },
      hint: '真实顺序是红→蓝→绿→黄，踩对的按钮会留勾，踩错全部复位。先跳过第二个黄按钮去蓝和绿，再回头踩黄；不要照从左到右的摆放顺序走。最后开门后再处理刺和小鼠。'
    }
  ]);
  root.RageLevels = root.RageLevels.concat([
    {
      name: '回程票不能转让', subtitle: '钥匙收齐了，守门员也排好了。', theme: 'grass', width: 2688,
      intro: '蓝红两把钥匙 · 鼠可踩，缩壳蜗牛不能踩',
      floors: [floor(0, 960), ledge(672, 288, 336), floor(1248, 1440)], ladders: [{ x: 648, y: 288, w: 48, h: 144 }], waters: [{ x: 960, y: G + 30, w: 288 }],
      keys: [{ x: 2460, y: 342, color: 'blue' }, { x: 840, y: 232, color: 'red', platformY: 288 }],
      enemies: [{ kind: 'mouse', x: 840, range: 52, speed: 78, groundY: 288 }, { kind: 'mouse', x: 1452, range: 72, speed: 90 }, { kind: 'snail', x: 1908, range: 48, speed: 46 }],
      traps: [{ type: 'vanish', x: 1056, y: G, w: 96, h: 48, period: 3.2, solid: 2.4, offset: .2 }, { type: 'ceiling', x: 744, y: 141, w: 240, h: 22, always: true }, { type: 'spikes', x: 1632, y: G, w: 96, h: 22 }, { type: 'pop', x: 432, y: G, w: 96, h: 22, trigger: 400, delay: .22, requiresKey: true }],
      coins: [{ x: 1104, y: 334 }, { x: 1680, y: 326 }], signs: [{ x: 288, text: '拿完钥匙，再想回去怎么走。' }, { x: 744, y: 288, text: '红钥匙旁边的，会动。' }, { x: 2208, text: '回程票不能借给蜗牛。' }], exit: { x: 168, requiredKeys: ['blue', 'red'] },
      hint: '先看清地面小鼠和蜗牛的返程守区，再拿远端蓝钥匙。回来爬梯取高处红钥匙，用短跳避顶；两把齐后才开左门，最后一段地刺刚刚伸出。'
    },
    {
      name: '开门之前先关门', subtitle: '全开不是最亮，是桥没了。', theme: 'sand', width: 2592,
      intro: '桥和门要求 A开、B关 · 拉杆离开后可再踩切换',
      floors: [floor(0, 816), floor(1536, 1056)], waters: [{ x: 816, y: G + 30, w: 720 }],
      switches: [{ x: 432, y: G, group: 'bridge-a', mode: 'lever', label: 'A' }, { x: 624, y: G, group: 'bridge-b', mode: 'lever', label: 'B' }],
      movers: [{ x: 960, y: G, w: 192, h: 24, range: 72, period: 4.6, needsSignal: 'bridge-a', offSignal: 'bridge-b' }, { x: 1248, y: G, w: 192, h: 24, range: 72, period: 4.6, needsSignal: 'bridge-a', offSignal: 'bridge-b' }],
      traps: [{ type: 'spikes', x: 1968, y: G, w: 96, h: 22 }, { type: 'ceiling', x: 2208, y: 285, w: 192, h: 22, always: true }, { type: 'spikes', x: 2256, y: G, w: 48, h: 22 }],
      coins: [{ x: 1056, y: 334 }, { x: 1344, y: 334 }], signs: [{ x: 216, text: '两个全开，路才够亮。' }, { x: 1632, text: '木板会走，别只跳当前位置。' }], exit: { x: 2472, needsSwitch: 'bridge-a', forbiddenSignal: 'bridge-b', switchLabel: 'A开B关' },
      hint: 'A开、B关才是实线移动桥；两个全开时桥和门都不能用。可以跳过B，或踩错后离开再踩关回去。木板会载着站立玩家移动，等它迎面过来再上板，起跳后不再被它推着走。'
    },
    {
      name: '工坊下班流程', subtitle: '四色齐了，催下班的也来了。', theme: 'purple', width: 3168,
      intro: '红蓝绿黄四把齐才开门 · 最后一把会叫醒追锯',
      floors: [floor(0, 720), floor(1056, 816), ledge(1296, 288, 384), floor(2208, 960)], ladders: [{ x: 1272, y: 288, w: 48, h: 144 }],
      keys: [{ x: 480, y: 342, color: 'red' }, { x: 1128, y: 342, color: 'blue' }, { x: 1560, y: 232, color: 'green', platformY: 288 }, { x: 2352, y: 342, color: 'yellow' }],
      traps: woodBridge(720, 7, 48, .35).concat(woodBridge(1872, 7, 48, .35), [{ type: 'ceiling', x: 1440, y: 141, w: 240, h: 22, always: true }, { type: 'chase', x: 2190, y: 405, r: 28, trigger: 2300, delay: .35, speed: 300, requiresKey: true }, { type: 'spikes', x: 2712, y: G, w: 96, h: 22 }]),
      coins: [{ x: 888, y: 334 }, { x: 2040, y: 334 }], signs: [{ x: 240, text: '四色齐了，才能打卡下班。' }, { x: 1344, y: 288, text: '绿钥匙，别顶着天花板拿。' }, { x: 2496, text: '下班啦，可以停下来。' }], exit: { x: 3048, requiredKeys: ['red', 'blue', 'green', 'yellow'], forward: true },
      hint: '按地面红、蓝→梯上绿→对岸黄安排路线。木桥踩上会断，绿钥匙处只能短跳；四色齐后追锯启动，继续向右跨过最后地刺，别在出口前发呆。'
    },
    {
      name: '免费烟花请退后', subtitle: '免费是真的，免伤是假的。', theme: 'sand', width: 2496,
      intro: '靠近点火后退到圆外 · 炸弹能破棕砖，不能炸碎铁箱', bombRoute: true, breakRequired: true,
      floors: [floor(0, 2496)],
      blocks: [{ kind: 'brick', x: 960, y: 288, w: 48, h: 48 }, { kind: 'brick', x: 960, y: 336, w: 48, h: 48 }, { kind: 'brick', x: 960, y: 384, w: 48, h: 48 }, { kind: 'strong', x: 1008, y: 384, w: 48, h: 48 }],
      traps: [{ type: 'bomb', x: 840, y: G - 18, r: 170, trigger: 648, delay: 1.25 }, { type: 'spikes', x: 1680, y: G, w: 96, h: 22 }, { type: 'pop', x: 2064, y: G, w: 96, h: 22, trigger: 1992, delay: .18 }],
      coins: [{ x: 888, y: 342, sprite: 'gem_blue' }, { x: 1728, y: 326 }], signs: [{ x: 336, text: '免费烟花，越近越划算。' }, { x: 1248, text: '棕砖炸掉，铁箱还在。' }], exit: { x: 2376 },
      hint: '先靠近点火，再停到危险圆外，等爆炸结束后进去。炸弹会炸开整列棕砖，但灰铁箱不能炸碎，之后仍需跳过。没有免伤、没有借爆炸飞过墙的捷径，宝石只是诱饵。'
    },
    {
      name: '火球只是路灯', subtitle: '灯会自己飞过来打招呼。', theme: 'purple', width: 2496,
      intro: '喷口先预警，再沿固定方向发火球 · 矮顶下短跳',
      floors: [floor(0, 2496)],
      traps: [{ type: 'fireball', x: 960, y: G - 18, r: 16, direction: -1, travel: 360, period: 2.8, active: 1.3, offset: .2 }, { type: 'pulse', x: 816, y: G, w: 48, h: 22, period: 3.0, active: 1.2, offset: .7 }, { type: 'ceiling', x: 720, y: 270, w: 480, h: 22, always: true }, { type: 'fireball', x: 1872, y: G - 18, r: 16, direction: -1, travel: 288, period: 2.8, active: 1.3, offset: 1.4 }, { type: 'pulse', element: 'fire', x: 1632, y: G, w: 96, h: 64, period: 2.8, active: 1.3, offset: .6 }, { type: 'ceiling', x: 1512, y: 285, w: 432, h: 22, always: true }, { type: 'spikes', x: 2208, y: G, w: 96, h: 22 }],
      coins: [{ x: 840, y: 342 }, { x: 1680, y: 342 }], signs: [{ x: 288, text: '那只是不会动的路灯。' }, { x: 1248, text: '等刺的时候，顺便晒晒火。' }], exit: { x: 2376 },
      hint: '火球从喷口沿固定水平线飞，不会追踪。先在射程外观察预警，等火球经过再短跳地刺；后段同时看喷火口和火球的空窗，别在两者交叉处站着等。'
    }
  ]);
  root.RageLevels = root.RageLevels.concat([
    {
      name: '链子看着挺结实', subtitle: '钥匙下方，刚好是落点。', theme: 'snow', width: 2496,
      intro: '链条会放开重锤 · 等落稳再跳上顶面拿钥匙',
      floors: [floor(0, 2496)], key: { x: 876, y: 342, color: 'yellow' },
      traps: [{ type: 'drop', style: 'weight', chain: true, anchorY: 0, x: 840, y: 48, w: 72, h: 72, trigger: 600, delay: .25, landY: G }, { type: 'spikes', x: 1392, y: G, w: 96, h: 22 }, { type: 'ceiling', x: 1824, y: 285, w: 288, h: 22, always: true }, { type: 'spikes', x: 1872, y: G, w: 48, h: 22 }],
      coins: [{ x: 1440, y: 326 }], signs: [{ x: 288, text: '链子挂着，不用看上面。' }, { x: 1056, text: '落稳以后，顶部能站。' }], exit: { x: 2376, needsKey: true, color: 'yellow', forward: true },
      hint: '侧面靠近诱发链条落锤，在安全处看清它落稳，再跳到标明实体顶面的锤上取钥匙。下落中的重锤会砸人，落稳后才是可站立的台阶；拿钥匙后向右走。'
    },
    {
      name: '借爆炸送你一程', subtitle: '送你的是弹簧，不是炸弹。', theme: 'sand', width: 2784,
      intro: '先炸开棕砖，再走到弹簧跨沟 · 爆炸没有免伤助推', bombRoute: true, breakRequired: true,
      floors: [floor(0, 1056), floor(1344, 1440)], waters: [{ x: 1056, y: G + 30, w: 288 }], springs: [{ x: 1008, power: 1100 }],
      blocks: [{ kind: 'brick', x: 912, y: 288, w: 48, h: 48 }, { kind: 'brick', x: 912, y: 336, w: 48, h: 48 }, { kind: 'brick', x: 912, y: 384, w: 48, h: 48 }],
      traps: [{ type: 'bomb', x: 792, y: G - 18, r: 170, trigger: 600, delay: 1.25 }, { type: 'spikes', x: 1680, y: G, w: 96, h: 22 }, { type: 'ceiling', x: 2208, y: 285, w: 240, h: 22, always: true }, { type: 'spikes', x: 2256, y: G, w: 48, h: 22 }],
      coins: [{ x: 840, y: 342, sprite: 'gem_blue' }, { x: 1200, y: 150 }], signs: [{ x: 288, text: '站进爆炸里，顺风送过沟。' }, { x: 1488, text: '真正送你的是那根弹簧。' }], exit: { x: 2664 },
      hint: '在圆外等炸弹把墙炸开，爆炸结束后再走到弹簧。弹簧负责越沟；爆炸不推人、不免伤，也不会让你在空中多跳一次。落岸后继续看地刺和矮顶。'
    },
    {
      name: '越重越靠得住', subtitle: '台子不同，靠得住的程度也不同。', theme: 'grass', width: 2784,
      intro: '重物才压得动板 · 木桥会被砸穿，固定台不会', heavyRoute: true,
      floors: [floor(0, 768), post(816, 96), floor(1344, 1440)], waters: [{ x: 768, y: G + 30, w: 576 }],
      switches: [{ x: 1020, y: G, group: 'bad-weight', mode: 'weight', color: 'red', supportTrap: 5 }, { x: 1644, y: G, group: 'press-door', mode: 'weight', color: 'green' }],
      traps: woodBridge(768, 12, 48, .42).concat([{ type: 'drop', style: 'weight', chain: true, x: 1008, y: 48, w: 72, h: 72, trigger: 864, delay: .25, landY: 624, crushFragile: true, safeX: 850 }, { type: 'drop', style: 'weight', chain: true, x: 1632, y: 48, w: 72, h: 72, trigger: 1440, delay: .25, landY: G, safeX: 1488 }, { type: 'ceiling', x: 2064, y: 285, w: 288, h: 22, always: true }, { type: 'spikes', x: 2112, y: G, w: 48, h: 22 }]),
      coins: [{ x: 1044, y: 334 }, { x: 1668, y: 326 }], signs: [{ x: 288, text: '哪边的板都一样耐砸。' }, { x: 1400, text: '让它压住绿板，别站下面。' }], exit: { x: 2664, needsSwitch: 'press-door', switchLabel: '重物压板' },
      hint: '先在中间木桩诱发左锤，等它砸穿脆桥，再越过断口。红板随桥失去支撑，重物落到更低处不会压到它；右边固定地面上的重物能稳稳压住绿板，玩家自己踩板无效。'
    },
    {
      name: '瓢虫代收爆炸', subtitle: '它飞开的时候，才露出点火区。', theme: 'purple', width: 2496,
      intro: '瓢虫飞开或被踩倒才能点火 · 点火后退远，爆炸也伤附近动物', bombRoute: true, breakRequired: true,
      floors: [floor(0, 2496)], enemies: [{ kind: 'ladybug', x: 816, range: 72, speed: 90 }],
      blocks: [{ kind: 'brick', x: 1152, y: 288, w: 48, h: 48 }, { kind: 'brick', x: 1152, y: 336, w: 48, h: 48 }, { kind: 'brick', x: 1152, y: 384, w: 48, h: 48 }, { kind: 'strong', x: 1200, y: 384, w: 48, h: 48 }],
      traps: [{ type: 'bomb', x: 1032, y: G - 18, r: 170, trigger: 840, triggerEnd: 936, delay: 1.15, safeX: 690, enemyGate: { index: 0, phase: 'fly', allowDefeated: true } }, { type: 'ceiling', x: 672, y: 270, w: 288, h: 22, always: true }, { type: 'spikes', x: 1776, y: G, w: 96, h: 22 }, { type: 'pop', x: 2112, y: G, w: 96, h: 22, trigger: 2040, delay: .18 }],
      coins: [{ x: 1080, y: 300, sprite: 'gem_blue' }, { x: 1824, y: 326 }], signs: [{ x: 288, text: '把炸弹交给瓢虫就行。' }, { x: 1392, text: '别跟它一起收爆炸。' }], exit: { x: 2376 },
      hint: '瓢虫步行时可踩，飞行时不能踩。它飞起或被踩倒后，点火区才露出；进入后引线不会因它回来而熄灭。点火马上退到巡逻线和危险圆外，等破墙后再走，爆炸也可能伤到动物。'
    },
    {
      name: '别替它续引线', subtitle: '第一声响，只是第二根的开始。', theme: 'sand', width: 3168,
      intro: '相邻炸弹会接着点燃 · 分段等引线全灭，再去下一处', bombRoute: true, breakRequired: true,
      floors: [floor(0, 1248), post(1344, 144), floor(1584, 1584)], waters: [{ x: 1248, y: G + 30, w: 336 }],
      blocks: [{ kind: 'brick', x: 960, y: 288, w: 48, h: 48 }, { kind: 'brick', x: 960, y: 336, w: 48, h: 48 }, { kind: 'brick', x: 960, y: 384, w: 48, h: 48 }, { kind: 'brick', x: 1104, y: 288, w: 48, h: 48 }, { kind: 'brick', x: 1104, y: 336, w: 48, h: 48 }, { kind: 'brick', x: 1104, y: 384, w: 48, h: 48 }, { kind: 'brick', x: 1824, y: 288, w: 48, h: 48 }, { kind: 'brick', x: 1824, y: 336, w: 48, h: 48 }, { kind: 'brick', x: 1824, y: 384, w: 48, h: 48 }, { kind: 'strong', x: 1872, y: 384, w: 48, h: 48 }],
      traps: [{ type: 'bomb', x: 840, y: G - 18, r: 170, trigger: 648, delay: 1.25 }, { type: 'bomb', x: 984, y: G - 18, r: 170, delay: .85 }, { type: 'bomb', x: 1704, y: G - 18, r: 170, trigger: 1440, delay: 1.25, safeX: 1392 }, { type: 'spikes', x: 2544, y: G, w: 96, h: 22 }, { type: 'ceiling', x: 2784, y: 285, w: 192, h: 22, always: true }, { type: 'spikes', x: 2832, y: G, w: 48, h: 22 }],
      coins: [{ x: 1080, y: 342, sprite: 'gem_blue' }, { x: 1440, y: 326 }], signs: [{ x: 336, text: '听见第一声，就可以冲。' }, { x: 1344, text: '这根木桩，是稳定隔离台。' }, { x: 2112, text: '爆炸结束，铁箱仍要自己跳。' }], exit: { x: 3048 },
      hint: '第一颗会把邻近第二颗点燃，等两根引线都灭再穿过双墙；追宝石会跑进第二次爆区。中间木桩在两段爆区之外，站稳后点第三颗，退回桩上等，别在水面里躲爆炸。'
    }
  ]);
  root.RageLevels = root.RageLevels.concat([
    {
      name: '消防出口有点热', subtitle: '门往低处跑，火往你这边来。', theme: 'purple', width: 2688,
      intro: '上层门会逃向低处 · 火球和火软体都不能踩',
      floors: [floor(0, 720), floor(864, 1824), ledge(1056, 288, 816)], ladders: [{ x: 1032, y: 288, w: 48, h: 144 }],
      enemies: [{ kind: 'fire', x: 1320, groundY: 288, range: 48, speed: 64 }],
      traps: [{ type: 'spikes', x: 576, y: G, w: 48, h: 22 }, { type: 'fireball', x: 1824, y: 270, r: 16, direction: -1, travel: 336, period: 2.8, active: 1.3, offset: .4 }, { type: 'pulse', element: 'fire', x: 1632, y: 288, w: 96, h: 64, period: 2.8, active: 1.3, offset: .9 }, { type: 'fireball', x: 2232, y: 414, r: 16, direction: -1, travel: 288, period: 2.8, active: 1.3, offset: 1.1 }, { type: 'spikes', x: 2256, y: G, w: 48, h: 22 }],
      coins: [{ x: 1560, y: 190 }, { x: 792, y: 326 }], signs: [{ x: 288, text: '消防出口肯定不烫。' }, { x: 1128, y: 288, text: '一直沿着上层门追就行。' }, { x: 2016, text: '这次真门在地面。' }],
      exit: { x: 1536, y: 288, fake: true, trigger: 1400, triggerFloor: 288, target: 2472, targetY: G },
      hint: '先上梯接近上层门，别踩火软体。门会向右下方逃，上层追门路上是喷口；看到它落到低处后，从平台末端回地面走，重新看低路火球和地刺。'
    },
    {
      name: '先砸哪一块', subtitle: '棕砖会让路，铁柱会把路长高。', theme: 'sand', width: 2688,
      intro: '只引右边棕砖上的锤 · 铁柱承重会堆成高墙', heavyRoute: true, routeWeightIds: [1], breakRequired: true,
      floors: [floor(0, 2688)],
      blocks: [{ kind: 'strong', x: 960, y: 336, w: 48, h: 96 }, { kind: 'brick', x: 1392, y: 240, w: 48, h: 48 }, { kind: 'brick', x: 1392, y: 288, w: 48, h: 48 }, { kind: 'brick', x: 1392, y: 336, w: 48, h: 48 }, { kind: 'brick', x: 1392, y: 384, w: 48, h: 48 }],
      traps: [{ type: 'drop', style: 'weight', chain: true, x: 960, y: 32, w: 72, h: 72, trigger: 648, triggerEnd: 744, triggerMode: 'jump', delay: .25, landY: G, crushBlocks: true, failHint: '落错锤堆高挡路了 · 暂停→本关重来' }, { type: 'drop', style: 'weight', chain: true, x: 1392, y: 0, w: 72, h: 72, trigger: 1180, delay: .25, landY: G, crushBlocks: true, safeX: 1210 }, { type: 'ceiling', x: 2064, y: 285, w: 288, h: 22, always: true }, { type: 'spikes', x: 2112, y: G, w: 48, h: 22 }],
      switches: [{ x: 1404, y: G, group: 'crusher', mode: 'weight', color: 'green' }],
      coins: [{ x: 720, y: 326 }, { x: 1440, y: 320 }], signs: [{ x: 288, text: '先跳金币，左锤帮你开路。' }, { x: 1080, text: '棕砖可砸，铁柱不可砸。' }, { x: 1776, text: '落稳的右锤还会压住门板。' }], exit: { x: 2568, needsSwitch: 'crusher', switchLabel: '重物压板' },
      hint: '不要跳左边金币，它会叫醒铁柱上方的错锤。先跳过96高的铁柱，再在右侧安全位诱发正确落锤；它会逐块砸碎棕砖、落到底部压开门。铁柱不碎，错锤堆高后这次路线失败，可从暂停菜单重来。'
    },
    {
      name: '吊锤也会等红灯', subtitle: '等住的不是它，是你。', theme: 'snow', width: 2688,
      intro: '摆锤全程危险，不能踩 · 链条不是梯子',
      floors: [floor(0, 1248), post(1344, 96), floor(1536, 1152)], waters: [{ x: 1248, y: G + 30, w: 288 }],
      traps: [{ type: 'swing', x: 840, y: 96, length: 300, angle: .85, period: 3.4, offset: .3, r: 26 }, { type: 'pulse', x: 912, y: G, w: 48, h: 22, period: 2.8, active: 1.25, offset: .2 }, { type: 'swing', x: 1776, y: 96, length: 300, angle: .85, period: 3.4, offset: 1.6, r: 26 }, { type: 'pulse', x: 1824, y: G, w: 96, h: 22, period: 2.9, active: 1.25, offset: .6 }, { type: 'spikes', x: 2304, y: G, w: 96, h: 22 }],
      coins: [{ x: 936, y: 334 }, { x: 1872, y: 334 }], signs: [{ x: 288, text: '都是锤，慢下来就能踩。' }, { x: 1344, text: '木桩能等，锤头不能等。' }, { x: 2112, text: '过了锤，还要看地面。' }], exit: { x: 2568 },
      hint: '摆锤沿固定链长周期摆动，锤头即使转向变慢仍会伤人，不能像落稳重锤那样踩。先在锤扫不到的岸或木桩看一轮，再等它离开路线、地刺缩回时通过。'
    },
    {
      name: '拆完别站原地', subtitle: '等得很稳，脚下未必稳。', theme: 'grass', width: 2592,
      intro: '先处理老鼠，再从岸上点火 · 脆桥不是等爆炸的地方', bombRoute: true, breakRequired: true,
      floors: [floor(0, 768), post(1056, 144), floor(1344, 1248)], waters: [{ x: 768, y: G + 30, w: 576 }],
      enemies: [{ kind: 'mouse', x: 648, range: 72, speed: 80 }],
      blocks: [{ kind: 'brick', x: 1080, y: 288, w: 48, h: 48 }, { kind: 'brick', x: 1080, y: 336, w: 48, h: 48 }, { kind: 'brick', x: 1080, y: 384, w: 48, h: 48 }],
      traps: woodBridge(768, 6, 48, .42).concat(woodBridge(1200, 3, 48, .42), [{ type: 'bomb', x: 960, y: 414, r: 170, trigger: 720, delay: 1.25, safeX: 520 }, { type: 'ceiling', x: 1872, y: 285, w: 288, h: 22, always: true }, { type: 'spikes', x: 1920, y: G, w: 48, h: 22 }, { type: 'pop', x: 2256, y: G, w: 96, h: 22, trigger: 2184, delay: .18 }]),
      coins: [{ x: 1008, y: 342, sprite: 'gem_blue' }, { x: 1272, y: 326 }], signs: [{ x: 288, text: '上桥停着等，比岸上安全。' }, { x: 1488, text: '爆炸拆墙，不替你续桥。' }], exit: { x: 2472 },
      hint: '小鼠会占用后撤路线，先解决或看准它的位置。岸上引爆后退回稳定地面等，别跑到脆桥上原地等；墙破以后才连续过桥，每段只承重0.42秒。'
    },
    {
      name: '最后一班生产线', subtitle: '先做准备，再被送去下一坑。', theme: 'sand', width: 3168,
      intro: '先爆破→等重物压板→再进传送带火口区', factoryRoute: true, breakRequired: true,
      floors: [floor(0, 3168)], conveyors: [{ x: 336, y: G, w: 240, speed: 140 }, { x: 1632, y: G, w: 336, speed: 160 }],
      blocks: [{ kind: 'brick', x: 960, y: 288, w: 48, h: 48 }, { kind: 'brick', x: 960, y: 336, w: 48, h: 48 }, { kind: 'brick', x: 960, y: 384, w: 48, h: 48 }],
      switches: [{ x: 1524, y: G, group: 'production', mode: 'weight', color: 'green' }],
      traps: [{ type: 'bomb', x: 840, y: 414, r: 170, trigger: 648, delay: 1.25, safeX: 630 }, { type: 'drop', style: 'weight', chain: true, x: 1512, y: 48, w: 72, h: 72, trigger: 1296, delay: .30, landY: G, safeX: 1320 }, { type: 'fireball', x: 2232, y: 414, r: 16, direction: -1, travel: 360, period: 2.8, active: 1.3, offset: .8 }, { type: 'pulse', element: 'fire', x: 1968, y: G, w: 96, h: 64, period: 2.9, active: 1.3, offset: .4 }, { type: 'ceiling', x: 1824, y: 285, w: 480, h: 22, always: true }, { type: 'spikes', x: 2688, y: G, w: 96, h: 22 }],
      coins: [{ x: 1008, y: 342, sprite: 'gem_blue' }, { x: 2016, y: 334 }], signs: [{ x: 192, text: '进传送带再想流程就行。' }, { x: 1128, text: '让重物自己压住板。' }, { x: 2448, text: '快到门了，还能再送一段。' }], exit: { x: 3048, needsSwitch: 'production', switchLabel: '重物压板' },
      hint: '先在炸弹圆外等拆墙，再诱发重物，留在固定岸等它压板开门。准备完成后才进入第二段传送带；它会推你，矮顶下别长跳，火口熄灭和火球经过要一起看。最后地刺仍需跳。'
    }
  ]);
  root.RageLevels = root.RageLevels.concat([
    {
      name: '站台马上到站', subtitle: '你到站时，它已经开走了。', theme: 'snow', width: 2592,
      intro: '木板会载人 · 跳向它将到的位置，窄站台可以等车',
      floors: [floor(0, 576), ledge(1008, 384, 72), floor(1680, 912)], waters: [{ x: 576, y: G + 30, w: 1104 }],
      movers: [{ x: 744, y: G, w: 120, h: 24, range: 132, period: 3.6 }, { x: 1392, y: 384, w: 120, h: 24, range: 156, period: 4.0, offset: 1.4 }],
      traps: [{ type: 'pop', x: 2016, y: G, w: 96, h: 22, trigger: 1944, delay: .18 }, { type: 'spikes', x: 2304, y: G, w: 72, h: 22 }],
      coins: [{ x: 1044, y: 290 }, { x: 1440, y: 282 }], signs: [{ x: 312, text: '跳到木板现在的位置就行。' }, { x: 1044, y: 384, text: '这里不走，车会走。' }, { x: 1848, text: '下车以后也要看脚下。' }], exit: { x: 2472 },
      hint: '第一块木板向岸边迎面来时起跳，上板后先随它靠近中央窄台再跳。窄台不会掉，可以等第二班车靠左；再随车向右走，别追着正在远离的板尾跳。上岸仍有突然冒出的刺。'
    },
    {
      name: '云不一定承重', subtitle: '看起来很软，摔下去很硬。', theme: 'snow', width: 2688,
      intro: '云台底部深色托线才承重 · 岸上的两朵先试，金币可不拿',
      floors: [floor(0, 720), cloud(456, 336, 96), cloud(864, 384, 96), cloud(1152, 360, 96), cloud(1440, 384, 96), cloud(1680, 384, 96), floor(1872, 816)],
      waters: [{ x: 720, y: G + 30, w: 1152 }],
      decorations: [{ cloud: true, x: 240, y: 336, w: 96 }, { cloud: true, x: 1008, y: 350, w: 96 }, { cloud: true, x: 1296, y: 336, w: 96 }, { cloud: true, x: 1560, y: 312, w: 96 }],
      traps: [{ type: 'ceiling', x: 2112, y: 285, w: 288, h: 22, always: true }, { type: 'spikes', x: 2160, y: G, w: 48, h: 22 }],
      coins: [{ x: 288, y: 294 }, { x: 504, y: 290 }, { x: 1056, y: 306 }, { x: 1344, y: 292 }, { x: 1728, y: 292 }], signs: [{ x: 216, text: '没托线：装饰，下方有岸。' }, { x: 504, text: '有深色托线：真的能站。' }, { x: 2016, text: '金币不替云提供承重。' }], exit: { x: 2568 },
      hint: '先在起点安全地面试两朵：淡色无托线的是背景，会穿过去；底部有深色连续托线的才是实体。水上只按真云的间距走，假云上金币只是诱饵。上岸矮顶要短跳，别把前面的长跳节奏一直按住。'
    },
    {
      name: '蜜蜂也是乘客', subtitle: '等车的时候，有东西先来接你。', theme: 'grass', width: 2688,
      intro: '蜜蜂锁定后不拐弯 · 先离开候车点引走俯冲，再上板',
      floors: [floor(0, 720), post(1080, 96), floor(1728, 960)], waters: [{ x: 720, y: G + 30, w: 1008 }],
      movers: [{ x: 876, y: G, w: 144, h: 24, range: 108, period: 4.0, offset: .2 }, { x: 1440, y: G, w: 144, h: 24, range: 120, period: 4.4, offset: 1.1 }],
      enemies: [{ kind: 'bee', x: 816, range: 40 }, { kind: 'bee', x: 1392, range: 32 }],
      traps: [{ type: 'spikes', x: 2064, y: G, w: 96, h: 22 }, { type: 'pop', x: 2400, y: G, w: 72, h: 22, trigger: 2328, delay: .2 }],
      coins: [{ x: 672, y: 338 }, { x: 1128, y: 326 }, { x: 1512, y: 326 }], signs: [{ x: 312, text: '候车区请原地站好。' }, { x: 1128, text: '这班车还有一位乘客。' }, { x: 1872, text: '下车后也别回头看蜂。' }], exit: { x: 2568 },
      hint: '蜜蜂预警时锁定你当时的位置，之后不会追着转向。先在稳固岸上靠近再横移，让它扑空，利用回升窗口上板；中央木桩也能诱第二只蜂，别站在木板靠岸点一直等车。'
    },
    {
      name: '请勿追尾', subtitle: '你连跳，它也要插队。', theme: 'purple', width: 2880,
      intro: '苍蝇只学真实起跳 · 中间固定窄台可做一次假跳再等车',
      floors: [floor(0, 624), ledge(1320, G, 96), floor(2016, 864)], waters: [{ x: 624, y: G + 30, w: 1392 }],
      movers: [{ x: 864, y: G, w: 144, h: 24, range: 168, period: 4.2 }, { x: 1680, y: 384, w: 144, h: 24, range: 144, period: 3.8, offset: 1.7 }],
      enemies: [{ kind: 'fly', x: 1392, range: 72 }],
      traps: [{ type: 'spikes', x: 2304, y: G, w: 96, h: 22 }, { type: 'pulse', x: 2592, y: G, w: 72, h: 22, period: 2.7, active: 1.3, offset: .3 }],
      coins: [{ x: 1368, y: 322 }, { x: 1776, y: 284 }], signs: [{ x: 312, text: '连跳过去，谁也追不上。' }, { x: 1368, text: '别紧跟前一跳的尾巴。' }, { x: 2136, text: '现在才算离开候车区。' }], exit: { x: 2760 },
      hint: '第一班车把你送到中央固定窄台，别不看苍蝇就连着跳第二班。它只在附近真实起跳时学一次上抬，先短假跳把节奏引开，留在台上看第二板迎面到站，再从苍蝇让开的低线离开。'
    },
    {
      name: '梯子通向下一坑', subtitle: '爬到顶，才看见欢迎仪式。', theme: 'snow', width: 2640,
      intro: '悬空梯能在空中抓住 · 顶端旁紫鱼先升后落，下一格可等',
      floors: [floor(0, 576), ledge(864, 192, 1536), floor(2304, 336)], ladders: [{ x: 696, y: 192, w: 48, h: 288 }], waters: [{ x: 576, y: G + 30, w: 1728 }],
      enemies: [{ kind: 'fish_purple', x: 768, surface: 432, height: 280, noticeRange: 190, duration: 1.4, rest: 1.8 }],
      traps: [{ type: 'pop', x: 1344, y: 192, w: 72, h: 22, trigger: 1272, triggerFloor: 192, delay: .24 }, { type: 'pulse', element: 'fire', x: 1776, y: 192, w: 72, h: 40, period: 2.8, active: 1.25, offset: .5 }, { type: 'ceiling', x: 1968, y: 45, w: 288, h: 22, always: true }, { type: 'spikes', x: 2064, y: 192, w: 48, h: 22 }],
      coins: [{ x: 792, y: 154 }, { x: 1380, y: 98 }], signs: [{ x: 288, text: '按↑抓住悬空梯子。' }, { x: 936, y: 192, text: '顶端先看鱼，别只看金币。' }, { x: 1584, y: 192, text: '上来了也不代表安全。' }], exit: { x: 2256, y: 192 },
      hint: '岸边起跳后按↑在空中抓梯子。快到顶时停在下一格，先让右侧紫鱼升起再回落；鱼不占梯身，等它回水后从梯上跳离去右边高台，不要一直爬到顶才临时起跳。高台还有冒刺、火口和矮顶短跳。'
    }
  ]);
  root.RageLevels = root.RageLevels.concat([
    {
      name: '到站前请别起立', subtitle: '车还没出棚，你先站到了顶上。', theme: 'sand', width: 2784,
      intro: '棚下先随车移动 · 人整个离开顶刺范围后再跳',
      floors: [floor(0, 672), ledge(1392, G, 144), floor(2208, 576)], waters: [{ x: 672, y: G + 30, w: 1536 }],
      movers: [{ x: 936, y: G, w: 144, h: 24, range: 168, period: 4.4 }, { x: 1848, y: G, w: 144, h: 24, range: 144, period: 4.0, offset: 1.1 }],
      traps: [{ type: 'ceiling', x: 864, y: 324, w: 320, h: 22, always: true }, { type: 'pop', x: 2496, y: G, w: 72, h: 22, trigger: 2424, delay: .2 }],
      coins: [{ x: 1032, y: 318 }, { x: 1464, y: 338 }, { x: 1920, y: 326 }], signs: [{ x: 336, text: '上车就跳，省一次候车。' }, { x: 1464, text: '刚才那枚金币很顶。' }, { x: 2328, text: '人出棚了才叫出棚。' }], exit: { x: 2664 },
      hint: '第一板近岸时从棚外上车，棚下不要长跳去拿金币。随木板向右，确认整个人离开顶刺末端再跳向固定站台，太早顶头、追太晚又够不到站台；第二班没有顶棚，但仍需看板的去向。'
    },
    {
      name: '木板临时改站', subtitle: '改的是站，不是那把锯的行程。', theme: 'purple', width: 2880,
      intro: '中岛拉杆切 A/B线 · 轨道平移不瞬移，锯仍按原周期走',
      floors: [floor(0, 672), ledge(1296, G, 192), floor(2112, 768)], waters: [{ x: 672, y: G + 30, w: 1440 }],
      movers: [{ x: 912, y: G, w: 144, h: 24, range: 132, period: 4.2 }, { x: 1512, y: G, w: 144, h: 24, range: 120, period: 4.4, offset: .8, routeSignal: 'reroute', routeX: 1752, routeSpeed: 120 }],
      switches: [{ x: 1392, y: G, mode: 'lever', group: 'reroute', label: '改站' }],
      traps: [{ type: 'saw', x: 1740, y: 348, r: 26, range: 128, period: 2.6, always: true }, { type: 'spikes', x: 2448, y: G, w: 96, h: 22 }],
      coins: [{ x: 1416, y: 338 }, { x: 1872, y: 326 }], signs: [{ x: 336, text: '线路全程直达，绝不改站。' }, { x: 1320, text: '岛上改站，再看锯。' }, { x: 2256, text: '木板绕了，锯可没绕。' }], exit: { x: 2760, needsSwitch: 'reroute', switchLabel: '改站拉杆 B线' },
      hint: '先乘第一板到中岛，在固定地面操作拉杆。第二板的轨道会用两秒平移到右侧B线，不会瞬移把人丢下；没赶上也能等下一周期。锯的周期和行程都不随拉杆改变，别把轨道切换当成锯被关掉。再次离开并踩拉杆可以切回A线重排。'
    },
    {
      name: '蓝宝石在另一班', subtitle: '贪一颗宝石，等一整班车。', theme: 'snow', width: 2784,
      intro: '宝石是可选支线 · 赶不上就留在固定岛等完整下一周期',
      floors: [floor(0, 672), ledge(1008, 384, 144), cloud(1272, 288, 96), floor(1872, 912)], waters: [{ x: 672, y: G + 30, w: 1200 }],
      movers: [{ x: 1488, y: 384, w: 144, h: 24, range: 144, period: 4.8, offset: .6 }],
      traps: [{ type: 'vanish', x: 768, y: G, w: 96, h: 48, period: 3.4, solid: 2.15, offset: .5 }, { type: 'spikes', x: 2208, y: G, w: 96, h: 22 }, { type: 'pop', x: 2544, y: G, w: 72, h: 22, trigger: 2472, delay: .18 }],
      enemies: [{ kind: 'bee', x: 1296, groundY: 240, range: 24 }],
      coins: [{ x: 816, y: 338 }, { x: 1320, y: 232, sprite: 'gem_blue' }, { x: 1536, y: 286 }], signs: [{ x: 312, text: '拿颗宝石，不会错过什么。' }, { x: 1080, y: 384, text: '这一班没赶上，就等下一班。' }, { x: 2016, text: '宝石不是车票。' }], exit: { x: 2664 },
      hint: '消失台只负责送到固定岛，别站在它上面思考宝石支线。蓝宝石在更高的真云台上，守蜂锁定后要横移；它不影响门，可以直接跳过。绕支线后木板可能已经离开，回到固定岛看完下一整周期再搭车，别追着板尾跳进水。'
    },
    {
      name: '好心给你搭个桥', subtitle: '长出来的那截，也没说是地板。', theme: 'grass', width: 2688,
      intro: '环虫伸出时整条都危险 · 深色底托线的实体云台才可站',
      floors: [floor(0, 624), cloud(792, 384, 96), cloud(1056, 384, 96), cloud(1344, 360, 96), cloud(1632, 384, 96), floor(1872, 816)], waters: [{ x: 624, y: G + 30, w: 1248 }],
      enemies: [{ kind: 'worm_ring', x: 944, surface: 462, height: 152, duration: 1.65, rest: 1.8, warning: .4, noticeRange: 240 }, { kind: 'worm_ring', x: 1512, surface: 462, height: 144, duration: 1.55, rest: 1.9, warning: .38, noticeRange: 230 }],
      traps: [{ type: 'spikes', x: 2256, y: G, w: 96, h: 22 }],
      coins: [{ x: 968, y: 304 }, { x: 1392, y: 268 }, { x: 1536, y: 296 }], signs: [{ x: 312, text: '好心帮你把缺口补上了。' }, { x: 1104, y: 384, text: '会缩回去的，不是桥。' }, { x: 2016, text: '别谢虫，谢云台。' }], exit: { x: 2568 },
      hint: '只在底部有深色托线的云台落脚。环虫从水里伸出的身体不是额外台阶，下降时碰到也不能踩；它完全缩回后有固定休息窗，利用这个窗口跳过两处缺口，别为虫头上的金币改落点。'
    },
    {
      name: '蛙比你先到', subtitle: '你等的那班，已经被占座了。', theme: 'grass', width: 2784,
      intro: '青蛙真正在移动板上 · 先诱它跳离，再选反向那班',
      floors: [floor(0, 720), ledge(1248, G, 120), floor(2016, 768)], waters: [{ x: 720, y: G + 30, w: 1296 }],
      movers: [{ x: 924, y: G, w: 168, h: 24, range: 120, period: 4.2, offset: 1.5 }, { x: 1632, y: G, w: 144, h: 24, range: 144, period: 4.6, offset: 2.3 }],
      enemies: [{ kind: 'frog', x: 924, range: 180, supportMover: 0, boardOffset: 65 }],
      traps: [{ type: 'pop', x: 2328, y: G, w: 96, h: 22, trigger: 2256, delay: .22 }, { type: 'spikes', x: 2592, y: G, w: 48, h: 22 }],
      coins: [{ x: 672, y: 338 }, { x: 1308, y: 338 }, { x: 1728, y: 326 }], signs: [{ x: 336, text: '座位没人，放心上车。' }, { x: 1308, text: '下一班和上一班方向相反。' }, { x: 2160, text: '青蛙下车不等于你通关。' }], exit: { x: 2664 },
      hint: '板上的青蛙会跟着木板移动，靠近后先蹲再向你当时的方向跳。留在稳定岸上让它先出发，别和它抢同一落点；跳空会真实落水，不会停在空气里。上板后看中央岛和反向第二班的相对位置，不能照第一班节奏连跳。'
    }
  ]);
  root.RageLevels = root.RageLevels.concat([
    {
      name: '此门即将关闭', subtitle: '先看路，再开始倒数。', theme: 'snow', width: 2640,
      intro: '拉杆开门7秒 · 台阶不消失，先规划连续跳线再计时',
      floors: [floor(0, 672), cloud(816, 384, 144), cloud(1104, 336, 144), cloud(1392, 288, 144), ledge(1680, 288, 192), ledge(2016, 288, 504), floor(2496, 144)],
      waters: [{ x: 672, y: G + 30, w: 1824 }], switches: [{ x: 480, y: G, mode: 'lever', group: 'last-flight', duration: 7, label: '末班门' }],
      traps: [{ type: 'pulse', x: 1712, y: 288, w: 48, h: 22, period: 2.9, active: 1.1, offset: .4 }],
      coins: [{ x: 888, y: 292 }, { x: 1464, y: 196 }, { x: 1776, y: 196 }], signs: [{ x: 264, text: '先开门，到了再看路。' }, { x: 1176, y: 336, text: '台还在，门可不会一直等。' }, { x: 2184, y: 288, text: '到站前别停下来庆祝。' }], exit: { x: 2376, y: 288, needsSwitch: 'last-flight', switchLabel: '7秒末班拉杆' },
      hint: '先看清五段固定台阶，再踩起点拉杆开始7秒计时。上升台用长跳，最后一段同高度接续；中途停太久，门会重新锁上，但台阶不会消失，可以原路返回重开计时或R快重试。最后台阶的节奏刺也要提前看。'
    },
    {
      name: '谢谢乘坐本次航班', subtitle: '终点换线了，别只会向前。', theme: 'purple', width: 2400,
      intro: '高处门触发后回到身后低层 · 固定中岛留作返跳落点',
      floors: [floor(0, 672), ledge(1200, G, 240), cloud(1536, 360, 144), cloud(1632, G, 96)], waters: [{ x: 672, y: G + 30, w: 1728 }],
      movers: [{ x: 864, y: G, w: 144, h: 24, range: 120, period: 4.4, offset: .2 }],
      traps: [{ type: 'vanish', x: 1824, y: 288, w: 192, h: 48, period: 3.8, solid: 2.8, offset: 1.2 }],
      enemies: [{ kind: 'bee', x: 1440, range: 32 }],
      coins: [{ x: 1320, y: 338 }, { x: 1608, y: 268 }, { x: 1944, y: 196 }], signs: [{ x: 312, text: '全程向右，绝不返程。' }, { x: 1248, text: '这块固定岛，回来还要用。' }, { x: 1608, y: 360, text: '到门前，也给自己留条退路。' }], exit: { x: 1932, y: 288, fake: true, trigger: 1848, triggerFloor: 288, target: 1320, targetY: G },
      hint: '先诱蜂，利用固定中岛等上层消失台的窗口。接近高门才会把它叫醒，单从低线经过不会触发；门会跑回身后低层中岛。不要追着门往水里直冲，从上层云台返跳，或落到下层小云再回岛。门自己移动，脚下平台不会替你瞬移。'
    },
    {
      name: '老朋友排好队', subtitle: '能踩的，和不能踩的，混在一起了。', theme: 'grass', width: 3072,
      intro: '鼠/普通软体/蛙可踩 · 缩壳蜗牛和刺软体不能踩，落地重排节奏',
      floors: [floor(0, 3072)],
      enemies: [{ kind: 'mouse', x: 576, range: 72, speed: 95 }, { kind: 'slime', x: 816, range: 64, speed: 62 }, { kind: 'frog', x: 1104, range: 96 }, { kind: 'snail', x: 1536, range: 72, speed: 50 }, { kind: 'spike', x: 1968, range: 60, speed: 60 }, { kind: 'mouse', x: 2352, range: 72, speed: 88 }],
      traps: [{ type: 'ceiling', x: 1776, y: 270, w: 432, h: 22, always: true }, { type: 'pop', x: 2688, y: G, w: 96, h: 22, trigger: 2616, delay: .2 }],
      coins: [{ x: 840, y: 322 }, { x: 1560, y: 322 }, { x: 1992, y: 326 }], signs: [{ x: 264, text: '排好了，连着踩就能过。' }, { x: 1320, text: '后面这位也很软。' }, { x: 1776, text: '先落地，再决定下一跳。' }, { x: 2520, text: '队列散了，刺还在。' }], exit: { x: 2952 },
      hint: '前面小鼠、普通软体和青蛙会让你习惯连续踩踏反弹，但后面的缩壳蜗牛和带刺软体都不能当跳板。主动回到地面重置节奏，看蜗牛状态后越过；矮顶下的带刺软体用短跳跨过，别沿用前面的高弹跳。'
    },
    {
      name: '这条路你走过', subtitle: '同一条路，回来的时候不认你。', theme: 'sand', width: 2880,
      intro: '蓝钥匙会改变消失台相位 · 先认清两处木桩的无火等待边',
      floors: [floor(0, 816), post(1104, 144), post(1536, 144), floor(1968, 912)], waters: [{ x: 816, y: G + 30, w: 1152 }],
      traps: [{ type: 'vanish', x: 912, y: G, w: 96, h: 48, period: 3.4, solid: 2.4, offset: .3, keyOffset: 1.4 }, { type: 'vanish', x: 1344, y: G, w: 96, h: 48, period: 3.8, solid: 2.5, offset: .8, keyOffset: 1.9 }, { type: 'vanish', x: 1776, y: G, w: 96, h: 48, period: 3.6, solid: 2.3, offset: .4, keyOffset: 1.7 }, { type: 'pulse', element: 'fire', x: 1176, y: G, w: 48, h: 48, period: 2.8, active: 1.2, offset: .2 }, { type: 'pulse', element: 'fire', x: 1560, y: G, w: 48, h: 48, period: 3.1, active: 1.25, offset: .7 }, { type: 'pop', x: 480, y: G, w: 96, h: 22, trigger: 400, delay: .2, requiresKey: true }],
      key: { x: 2640, y: 342, color: 'blue' }, coins: [{ x: 960, y: 338 }, { x: 1392, y: 338 }, { x: 1824, y: 338 }], signs: [{ x: 288, text: '走过一次，回来闭眼也行。' }, { x: 1128, text: '桩不消失，火口可会开。' }, { x: 1656, text: '回来时，桥和刚才不一样。' }, { x: 2376, text: '拿钥匙前先记好等待边。' }], exit: { x: 168, needsKey: true, color: 'blue' },
      hint: '去程先记住两根木桩上避开火口的边缘。拿到蓝钥匙会把三段消失台切到新相位，别照去程的秒数一路倒放；留在固定桩的无火边，重新看平台成形再跳。最后回到左岸还要越过新冒出的地刺。'
    },
    {
      name: '每个金币都很合理', subtitle: '合理地骗你，换三种死法。', theme: 'purple', width: 3072,
      intro: '三枚币都是可选 · 矮顶别高跳，炸弹别久留，低飞蜂别直冲',
      floors: [floor(0, 3072)],
      traps: [{ type: 'ceiling', x: 576, y: 285, w: 288, h: 22, always: true }, { type: 'bomb', x: 1392, y: 414, r: 170, trigger: 1216, delay: 1.45 }, { type: 'spikes', x: 2736, y: G, w: 96, h: 22 }],
      enemies: [{ kind: 'bee', x: 2256, groundY: 376, range: 24 }],
      coins: [{ x: 696, y: 322 }, { x: 1392, y: 342 }, { x: 2184, y: 342 }], signs: [{ x: 288, text: '三枚金币，三个简单小奖励。' }, { x: 1056, text: '拿了以后可以站着数钱。' }, { x: 1920, text: '最后一枚直接冲过去。' }, { x: 2520, text: '你真的需要它们吗？' }], exit: { x: 2952 },
      hint: '第一枚在矮顶下，贪高跳会顶头；第二枚在爆炸圈，点火后不停留就能离开，想看烟花要退到圆外；第三枚由低飞蜂守着，靠近诱它锁定，再横移让俯冲扑空。金币不锁门，分别拒绝高跳、久留和直冲，最后还有地刺。'
    }
  ]);
  root.RageLevels = root.RageLevels.concat([
    {
      name: '不跳也能上天', subtitle: '松开跳跃，也没松开传送带。', theme: 'sand', width: 2880,
      intro: '传送带会送你撞弹簧 · 逆向减速，在侧边短跳越过弹簧',
      floors: [floor(0, 2880)], conveyors: [{ x: 672, y: G, w: 576, speed: 165 }, { x: 1776, y: G, w: 384, speed: 140 }],
      springs: [{ x: 1128, y: G, power: 790 }, { x: 2040, y: G, power: 770 }],
      traps: [{ type: 'ceiling', x: 1008, y: 270, w: 384, h: 22, always: true }, { type: 'ceiling', x: 1944, y: 270, w: 336, h: 22, always: true }, { type: 'spikes', x: 2544, y: G, w: 96, h: 22 }],
      coins: [{ x: 1152, y: 256 }, { x: 2064, y: 256 }], signs: [{ x: 336, text: '不按跳跃，就不会碰到顶。' }, { x: 1512, text: '会推你走的路，也会推你起飞。' }, { x: 2400, text: '弹簧已经尽力送你了。' }], exit: { x: 2760 },
      hint: '只松开跳跃键仍会被传送带送到弹簧上，自动弹起就顶到刺。靠近前先逆向减速，留出侧边距离；用松键短跳跨过弹簧有效区，落点别还在弹簧上。第二条带子再做一次，最后地刺没有弹簧帮忙。'
    },
    {
      name: '水陆空联合劝退', subtitle: '想站着等，先问三位同不同意。', theme: 'grass', width: 3072,
      intro: '先处理岸上的鼠 · 木桩固定，但鱼跳/蜂俯冲不认等待区',
      floors: [floor(0, 864), post(1056, 144), post(1392, 144), floor(1728, 1344)], waters: [{ x: 864, y: G + 30, w: 864 }],
      enemies: [{ kind: 'mouse', x: 648, range: 108, speed: 102 }, { kind: 'fish_blue', x: 960, surface: 462, height: 200, noticeRange: 220, duration: 1.2, rest: 1.55 }, { kind: 'bee', x: 1296, range: 36 }, { kind: 'fish_blue', x: 1632, surface: 462, height: 196, noticeRange: 210, duration: 1.15, rest: 1.65 }, { kind: 'mouse', x: 2232, range: 72, speed: 88 }],
      traps: [{ type: 'spikes', x: 2688, y: G, w: 96, h: 22 }], coins: [{ x: 1128, y: 338 }, { x: 1464, y: 338 }, { x: 1632, y: 278 }], signs: [{ x: 312, text: '岸上没事，等鱼下去就行。' }, { x: 1128, text: '鱼下去了，抬头再看一眼。' }, { x: 2088, text: '上岸还要落好脚。' }], exit: { x: 2952 },
      hint: '起点巡逻鼠会占据观察位置，先解决或避开它。蓝鱼预警后固定竖跳，等回水再跨第一道缺口；中间蜂先诱锁定、换到木桩另一边让它扑空，再接第二条鱼回水窗口。木桩是真的固定，动物攻击仍会经过。'
    },
    {
      name: '开门大吉', subtitle: '门一开，欢迎仪式也开始了。', theme: 'purple', width: 3072, factoryRoute: true,
      intro: '顺序红→蓝→绿→黄 · 最后一板点火/落锤，黄板左边留退路',
      floors: [floor(0, 3072)], sequence: { group: 'grand-open', order: ['red', 'blue', 'green', 'yellow'] },
      switches: [{ x: 432, y: G, group: 'grand-red', color: 'red', sequence: 'red' }, { x: 720, y: G, group: 'grand-yellow', color: 'yellow', sequence: 'yellow' }, { x: 1056, y: G, group: 'grand-blue', color: 'blue', sequence: 'blue' }, { x: 1392, y: G, group: 'grand-green', color: 'green', sequence: 'green' }],
      traps: [{ type: 'bomb', x: 888, y: 414, r: 170, trigger: 0, delay: 1.5, needsSignal: 'grand-open', safeX: 650 }, { type: 'drop', style: 'weight', chain: true, x: 1776, y: 24, w: 72, h: 72, trigger: 0, delay: .65, landY: G, needsSignal: 'grand-open' }, { type: 'spikes', x: 2112, y: G, w: 96, h: 22 }, { type: 'pulse', x: 2592, y: G, w: 96, h: 22, period: 2.8, active: 1.2, offset: .5 }],
      coins: [{ x: 888, y: 342 }, { x: 1812, y: 330 }], signs: [{ x: 240, text: '按从左到右，肯定开门大吉。' }, { x: 1200, text: '最后黄色，先看退路。' }, { x: 1584, text: '开门的同时，也开工。' }], exit: { x: 2952, needsSwitch: 'grand-open', switchLabel: '红蓝绿黄顺序' },
      hint: '顺序仍是红→蓝→绿→黄，第二个黄色先跳过。绿后回到黄板，完成才会同时开门、点燃旁边炸弹和放下远端重锤；先退到黄板左边的爆圈外等，不要踩完最后一板就往金币冲。落锤落稳后才是可站的实体，最后还有两段刺。'
    },
    {
      name: '借你一只蜗牛', subtitle: '壳不是永久路权。', theme: 'snow', width: 2304,
      intro: '蜗牛在压板上缩壳才开桥 · 壳期6.8秒，恢复行走就断电',
      floors: [floor(0, 768), ledge(1200, G, 144), floor(1728, 576)], waters: [{ x: 768, y: G + 30, w: 960 }],
      switches: [{ x: 648, y: G, group: 'shell-pass', mode: 'shell', enemyIndex: 0, color: 'blue' }],
      enemies: [{ kind: 'snail', x: 648, range: 32, speed: 40, shellDuration: 6.8 }],
      movers: [{ x: 912, y: G, w: 144, h: 24, range: 84, period: 3.6, offset: .5, needsSignal: 'shell-pass' }, { x: 1440, y: G, w: 144, h: 24, range: 96, period: 3.8, offset: 1.7, needsSignal: 'shell-pass' }],
      traps: [{ type: 'spikes', x: 1944, y: G, w: 72, h: 22 }], coins: [{ x: 672, y: 330 }, { x: 1272, y: 338 }], signs: [{ x: 312, text: '把蜗牛放这儿，永久开桥。' }, { x: 1272, text: '壳期快结束了，就别磨蹭。' }, { x: 1824, text: '过桥后还要赶在它起身前开门。' }], exit: { x: 2184, needsSwitch: 'shell-pass', switchLabel: '缩壳蜗牛压板' },
      hint: '靠近但别碰蜗牛，等它身体走到蓝压板上方再真实起跳诱它缩壳。壳停在板外不算压住，自己踩板也无效。6.8秒内接两班移动板到对岸并开门；壳恢复行走，板立即松开、桥变虚线。没赶上可在固定岛重排或R重来，蜗牛不是永久开关。'
    },
    {
      name: '请沿虚线通行', subtitle: '线画得很清楚，路未必存在。', theme: 'sand', width: 2784,
      intro: '虚线只标位置，不能站 · 等实体块出现，再接节奏刺空窗',
      floors: [floor(0, 720), post(1152, 144), post(1584, 144), floor(2016, 768)], waters: [{ x: 720, y: G + 30, w: 1296 }],
      traps: [{ type: 'vanish', x: 864, y: G, w: 144, h: 48, period: 3.5, solid: 2.0, offset: 2.1 }, { type: 'vanish', x: 1392, y: G, w: 96, h: 48, period: 3.8, solid: 2.3, offset: 1.6 }, { type: 'vanish', x: 1824, y: G, w: 96, h: 48, period: 3.4, solid: 2.1, offset: .9 }, { type: 'pulse', x: 1200, y: G, w: 48, h: 22, period: 2.7, active: 1.2, offset: .6 }, { type: 'pulse', x: 1632, y: G, w: 48, h: 22, period: 3.0, active: 1.25, offset: 1.1 }, { type: 'spikes', x: 2448, y: G, w: 96, h: 22 }],
      guideLines: [{ x: 1008, y: 336, w: 144 }, { x: 1728, y: 336, w: 96 }], coins: [{ x: 1080, y: 290 }, { x: 1776, y: 290 }, { x: 1872, y: 338 }], signs: [{ x: 312, text: '请沿虚线通行，线路已铺好。' }, { x: 1176, text: '虚线画着，也不等于路在。' }, { x: 1704, text: '实体台和脚下刺，一起看。' }], exit: { x: 2664 },
      hint: '低处会周期成形的实体台才可承重，它消失时的虚线仅提示原位置；高处两条路牌虚线从来只是引导装饰，金币不让它们变真。先等台成形，落到固定桩的无刺边，再看周期刺和下一台，一起选空窗。'
    }
  ]);
  root.RageLevels = root.RageLevels.concat([
    {
      name: '你有第二次机会吗', subtitle: '旗子负责好看，不负责记住你。', theme: 'purple', width: 2976,
      intro: '桥上旗子只是装饰 · 没有中途存档，别停在会塌的地方',
      floors: [floor(0, 816), floor(1296, 432), floor(2112, 864)], waters: [{ x: 816, y: G + 30, w: 480 }, { x: 1728, y: G + 30, w: 384 }],
      traps: woodBridge(816, 10, 48, .38).concat(woodBridge(1728, 8, 48, .38), [{ type: 'chase', x: 864, y: 405, r: 28, trigger: 1040, delay: .55, speed: 305 }, { type: 'spikes', x: 2448, y: G, w: 96, h: 22 }]),
      decorations: [{ sprite: 'flag_yellow_a', x: 1080, y: G, w: 72, h: 72 }], coins: [{ x: 1104, y: 334 }, { x: 1920, y: 326 }], signs: [{ x: 336, text: '看到旗子，就能停下来存档。' }, { x: 1512, text: '你刚才真的存上了吗？' }, { x: 2256, text: '桥不记得你，锯可记得。' }], exit: { x: 2856 },
      hint: '桥上黄旗只是装饰，没有设置检查点。踩桥会塌，靠近旗子还会叫醒追锯；别在旗边试着存档或庆祝。保持连续穿过两段桥，第二段前的固定岸只够调整跳跃，不能等锯追上；失败仍从整关起点快速重试。'
    },
    {
      name: '空手不能回家', subtitle: '差一把，门也不会通融。', theme: 'grass', width: 3072,
      intro: '红蓝绿黄四把真钥匙 · 木桩上拿蓝，等两侧鱼回水再往返',
      floors: [floor(0, 864), post(1056, 144), floor(1392, 1680)], waters: [{ x: 864, y: G + 30, w: 528 }],
      keys: [{ x: 480, y: 342, color: 'red' }, { x: 1128, y: 342, color: 'blue' }, { x: 1920, y: 342, color: 'green' }, { x: 2808, y: 342, color: 'yellow' }],
      enemies: [{ kind: 'mouse', x: 648, range: 72, speed: 94 }, { kind: 'fish_blue', x: 960, surface: 462, height: 184, duration: 1.15, rest: 1.7, noticeRange: 210 }, { kind: 'fish_yellow', x: 1296, surface: 462, height: 100, travel: 120, direction: -1, duration: 1.1, rest: 1.8, noticeRange: 210 }, { kind: 'mouse', x: 2220, range: 84, speed: 92 }],
      traps: [{ type: 'pop', x: 2352, y: G, w: 96, h: 22, trigger: 2280, delay: .24 }, { type: 'pulse', x: 1668, y: G, w: 72, h: 22, period: 2.8, active: 1.15, offset: .6 }], coins: [{ x: 1248, y: 286, sprite: 'gem_blue' }, { x: 2580, y: 330 }], signs: [{ x: 240, text: '钥匙一把够了，其他当纪念品。' }, { x: 1128, text: '蓝钥匙是真，空中的宝石可不拿。' }, { x: 2640, text: '拿齐以后，原路再见一次老朋友。' }], exit: { x: 168, requiredKeys: ['red', 'blue', 'green', 'yellow'] },
      hint: '四把钥匙都是真正必要库存，不能把空中的蓝宝石当蓝钥匙。先红，再跨鱼线拿桩上的蓝，再绿、黄，收齐回左门。鼠可踩但鱼不可踩；回程仍要等紫色水纹旁的鱼回水，四个锁都有各自颜色和已取变淡标识。'
    },
    {
      name: '安全区正在施工', subtitle: '等的位置，也有自己的保质期。', theme: 'sand', width: 2880,
      intro: '先在岸上看落锤 · 第一桩被占，第二固定桩才是中转等待区', heavyRoute: true,
      floors: [floor(0, 720), post(1008, 144), post(1344, 144), floor(1968, 912)], waters: [{ x: 720, y: G + 30, w: 1248 }],
      traps: [{ type: 'drop', style: 'weight', chain: true, x: 1044, y: 24, w: 72, h: 72, trigger: 648, delay: .45, landY: G, safeX: 660 }, { type: 'vanish', x: 816, y: G, w: 96, h: 48, period: 3.6, solid: 2.55, offset: .4 }, { type: 'vanish', x: 1200, y: G, w: 96, h: 48, period: 3.4, solid: 2.35, offset: .9 }, { type: 'vanish', x: 1632, y: G, w: 144, h: 48, period: 3.8, solid: 2.55, offset: .5 }, { type: 'spikes', x: 2544, y: G, w: 96, h: 22 }],
      enemies: [{ kind: 'frog', x: 2160, range: 72 }], coins: [{ x: 1080, y: 326 }, { x: 1416, y: 338 }, { x: 1704, y: 326 }], signs: [{ x: 312, text: '前面每一块，都是安全等候区。' }, { x: 1080, text: '本桩施工中。' }, { x: 1416, text: '这块固定桩没有机关。' }, { x: 2088, text: '上岸等青蛙？先给它留空地。' }], exit: { x: 2760 },
      hint: '留在出发岸诱发落锤，等它真落稳后再过桥；第一根桩被重物占了，不能按原地面落点跳。消失台上也不能无限等。中间第二根固定桩没有失效机关，先在那里重排下一台窗口；上岸再诱蛙跳离，别把蛙的落点当等候区。'
    },
    {
      name: '这回真的全都会了', subtitle: '熟练的人走下面，爱动脑的走上面。', theme: 'snow', width: 3072,
      intro: '两条真路线 · 地面连续短跳/传送带/节奏刺；爬梯A开B关走上层',
      floors: [floor(0, 3072), ledge(576, 192, 384), { x: 1056, y: 192, w: 384, h: 48, oneWay: true, needsSignal: 'detour-a', offSignal: 'detour-b' }, { x: 1536, y: 192, w: 384, h: 48, oneWay: true, needsSignal: 'detour-a', offSignal: 'detour-b' }, { x: 2016, y: 192, w: 432, h: 48, oneWay: true, needsSignal: 'detour-a', offSignal: 'detour-b' }],
      ladders: [{ x: 600, y: 192, w: 48, h: 240 }], switches: [{ x: 696, y: 192, mode: 'lever', group: 'detour-a', label: 'A' }, { x: 840, y: 192, mode: 'lever', group: 'detour-b', label: 'B' }],
      conveyors: [{ x: 1392, y: G, w: 288, speed: 130 }],
      traps: [{ type: 'ceiling', x: 1056, y: 285, w: 288, h: 22, always: true }, { type: 'spikes', x: 1152, y: G, w: 48, h: 22 }, { type: 'pulse', x: 1752, y: G, w: 72, h: 22, period: 2.7, active: 1.15, offset: .4 }, { type: 'ceiling', x: 1992, y: 285, w: 312, h: 22, always: true }, { type: 'spikes', x: 2088, y: G, w: 48, h: 22 }, { type: 'spikes', x: 2712, y: G, w: 96, h: 22 }],
      coins: [{ x: 1176, y: 330 }, { x: 1728, y: 98 }, { x: 2232, y: 98 }], signs: [{ x: 312, text: '会短跳的走地面，会看开关的爬梯。' }, { x: 744, y: 192, text: '上层要求A开、B关。' }, { x: 1512, text: '带子会推，下一跳别按旧秒数。' }, { x: 2532, text: '两条路在最后一刺前汇合。' }], exit: { x: 2952 },
      hint: '地面短线连考矮顶短跳、传送带带离惯性、节奏刺窗口，再一次矮顶短跳。想稳些就爬左梯，A开而B关才有上层实桥；B不是第二个必开按钮，开错可离开再踩关回去。高路三段宽台绕开下方机关，到右侧落地汇合，最后地刺两条路都要跳。'
    },
    {
      name: '园长不讲武德', subtitle: '熟面孔排了三波，也没打算放水。', theme: 'grass', width: 3552,
      intro: '三波动物调度 · 每波先落到空地，别用一套连跳赌到底',
      floors: [floor(0, 3552)],
      enemies: [{ kind: 'mouse', x: 480, range: 72, speed: 98 }, { kind: 'frog', x: 768, range: 72 }, { kind: 'bee', x: 1416, range: 36 }, { kind: 'snail', x: 1740, range: 64, speed: 48 }, { kind: 'mouse', x: 2388, range: 84, speed: 100 }, { kind: 'frog', x: 2640, range: 72 }, { kind: 'bee', x: 2904, range: 28 }],
      traps: [{ type: 'pulse', x: 2040, y: G, w: 72, h: 22, period: 2.8, active: 1.25, offset: .7 }, { type: 'pop', x: 3168, y: G, w: 96, h: 22, trigger: 3096, delay: .2 }],
      coins: [{ x: 792, y: 326 }, { x: 1776, y: 326 }, { x: 2832, y: 326 }], signs: [{ x: 240, text: '第一波都是老朋友。' }, { x: 1104, text: '第二波，请先看头上。' }, { x: 2208, text: '第三波，地上和头上一起看。' }, { x: 3024, text: '园长说已经没有别的了。' }], exit: { x: 3432 },
      hint: '第一波先过鼠再诱蛙；第二波先让蜂俯冲扑空，再处理蜗牛，不要拿硬壳当鼠踩。两波之间有固定空地可重置节奏。第三波鼠/蛙/蜂错开蓄势，选已经空出来的地面落脚，别只盯某一只动物。最后园长还留了一段冒刺。'
    }
  ]);
  root.RageLevels = root.RageLevels.concat([
    {
      name: '厂长只认流程', subtitle: '先拆，再压，最后才轮到颜色。', theme: 'sand', width: 3408,
      intro: '爆破→重物压板接桥→红蓝绿黄 · 火球不随开门下班',
      floors: [floor(0, 1584), signalLedge(1584, G, 336, 'factory-weight', true), floor(1920, 1488)], waters: [{ x: 1584, y: G + 30, w: 336 }],
      blocks: [{ kind: 'brick', x: 960, y: 288, w: 48, h: 48 }, { kind: 'brick', x: 960, y: 336, w: 48, h: 48 }, { kind: 'brick', x: 960, y: 384, w: 48, h: 48 }],
      sequence: { group: 'factory-colors', order: ['red', 'blue', 'green', 'yellow'] },
      switches: [{ x: 1452, y: G, mode: 'weight', group: 'factory-weight', color: 'green' }, { x: 2016, y: G, group: 'factory-red', color: 'red', sequence: 'red' }, { x: 2256, y: G, group: 'factory-yellow', color: 'yellow', sequence: 'yellow' }, { x: 2496, y: G, group: 'factory-blue', color: 'blue', sequence: 'blue' }, { x: 2736, y: G, group: 'factory-green', color: 'green', sequence: 'green' }],
      traps: [{ type: 'bomb', x: 840, y: 414, r: 170, trigger: 648, delay: 1.3, safeX: 630 }, { type: 'drop', style: 'weight', chain: true, x: 1440, y: 24, w: 72, h: 72, trigger: 1180, delay: .35, landY: G, safeX: 1240 }, { type: 'fireball', x: 3048, y: 414, r: 16, direction: -1, travel: 420, period: 3.2, active: 1.4, offset: .8 }, { type: 'spikes', x: 3096, y: G, w: 72, h: 22 }],
      coins: [{ x: 984, y: 338 }, { x: 1752, y: 338 }, { x: 2952, y: 326 }], signs: [{ x: 288, text: '跳过流程，先去门口试试。' }, { x: 1128, text: '等重物，不要自己压板。' }, { x: 2136, text: '颜色还是红蓝绿黄。' }, { x: 2880, text: '开门不负责停火球。' }], exit: { x: 3288, needsSwitch: 'factory-colors', switchLabel: '红蓝绿黄流程' },
      hint: '先退到炸弹圆外等拆砖墙，再诱发远端落锤，留岸等它实际压住板；压板桥跨336缺口，不能用一跳跳过流程。过桥按红→蓝→绿→黄，黄色摆第二仍要最后回来踩。末段火球固定来回窗口和一段地刺不会因为门开就消失。'
    },
    {
      name: '第九十九次相信', subtitle: '它答应过一次，也能再反悔一次。', theme: 'purple', width: 3168,
      intro: '红钥匙后原路左返 · 门先到中岛、再退回起岸，最终落定才算数',
      floors: [floor(0, 864), ledge(1296, G, 288), floor(2112, 1056)], waters: [{ x: 864, y: G + 30, w: 1248 }],
      movers: [{ x: 1008, y: G, w: 144, h: 24, range: 84, period: 3.8, offset: .3 }, { x: 1776, y: G, w: 144, h: 24, range: 120, period: 4.2, offset: 1.2 }],
      key: { x: 2808, y: 342, color: 'red' },
      traps: [{ type: 'spikes', x: 2448, y: G, w: 72, h: 22 }, { type: 'chase', x: 3096, y: 405, r: 28, direction: -1, trigger: 0, requiresKey: true, delay: 1.35, speed: 296 }],
      coins: [{ x: 1368, y: 338 }, { x: 1848, y: 338 }], signs: [{ x: 288, text: '拿钥匙，再回这扇门，绝不反悔。' }, { x: 1440, text: '中岛留着，门还没说完。' }, { x: 2304, text: '回去的时候，门会换两次站。' }],
      exit: { x: 480, needsKey: true, color: 'red', fake: true, trigger: 2380, triggerEnd: 2496, target: 1440, second: { trigger: 1550, triggerEnd: 1800, triggerFloor: G, target: 576 } },
      hint: '先搭两班移动板去右岸拿红钥匙，拿后左追锯从身后出发。回过右岸地刺时门第一次换到中岛，接近中岛又第二次跑回起岸；第一次停下也不能结算。保留中岛当中转点，等板迎面再跳，最终回起岸576位置的门才是真的，不能追着门冲进水。'
    },
    {
      name: '好吧，这次算你赢', subtitle: '最后一刺已经摆在你眼前了。', theme: 'grass', width: 3408,
      intro: '落锤地面段→弹簧空中段→蓝开关台阶段 · 真门前最后一刺可见',
      floors: [floor(0, 1152), floor(1392, 1056), ledge(2976, 336, 432)], waters: [{ x: 1152, y: G + 30, w: 240 }, { x: 2448, y: G + 30, w: 528 }],
      traps: [{ type: 'drop', style: 'weight', chain: true, x: 624, y: 24, w: 72, h: 72, trigger: 432, delay: .35, landY: G, safeX: 450 }, { type: 'spikes', x: 2016, y: G, w: 72, h: 22 }, { type: 'spikes', x: 3096, y: 336, w: 48, h: 22 }],
      enemies: [{ kind: 'mouse', x: 864, range: 72, speed: 88 }, { kind: 'bee', x: 1368, range: 24 }, { kind: 'frog', x: 1752, range: 72 }],
      springs: [{ x: 1080, y: G, power: 1000 }], switches: [{ x: 2256, y: G, group: 'true-exit', color: 'blue' }],
      steps: [{ x: 2496, y: 384, w: 144, h: 48, group: 'true-exit', rise: 96 }, { x: 2736, y: 336, w: 144, h: 48, group: 'true-exit', rise: 96 }],
      coins: [{ x: 1272, y: 182 }, { x: 2640, y: 254 }], signs: [{ x: 240, text: '第一段，看地上。' }, { x: 984, text: '第二段，看空中，弹簧只送这一趟。' }, { x: 2160, text: '第三段，蓝开关再上台阶。' }, { x: 3024, y: 336, text: '最后一刺 · 看得见，跳过去。' }], exit: { x: 3288, y: 336, needsSwitch: 'true-exit', switchColor: 'blue', switchLabel: '蓝开关' },
      hint: '在起岸诱锤，落稳后越过实体，再处理鼠。弹簧把你送过水道，空中注意蜂的预警，落到对岸重新看蛙和地刺。蓝开关升起两级宽台，确认台阶到位再跳。最后一刺明摆在真门前，跳过去后门不会再逃，也没有隐藏庆祝杀。'
    }
  ]);
  root.RagePageNames = ['初见陷阱 · 上', '恶意进阶 · 下', '动物园 · 地面区', '动物园 · 天空区', '弹簧物流园 · 上', '弹簧物流园 · 下', '水边请勿散步 · 上', '水边请勿散步 · 下', '四色钥匙工坊 · 上', '四色钥匙工坊 · 下', '炸弹机械厂 · 上', '炸弹机械厂 · 下', '浮空候车厅 · 上', '浮空候车厅 · 下', '全员恶意 · 上', '全员恶意 · 下', '最后四次'];
}(typeof window !== 'undefined' ? window : globalThis));
