// 直播扩展入口：角色参数、建筑列表、人类类型与随机事件。
(function (root) {
  const config = {
    endless: true, difficultyEvery: 30, humanSpawnEvery: 1.6, maxHumans: 42,
    oceanFish: { heal: 24, spawnEvery: 5.5, maxCount: 8 },
    cars: { spawnEvery: 14, warning: 1.3, speed: 360, damage: 18, maxCount: 2 },
    bombers: { unlockWave: 4, spawnEvery: 25, maxCount: 1, speed: 145, dropEvery: 1.8,
      warning: .8, fallSpeed: 340, blast: 110, damage: 22 },
    maxEquippedCards: 4, firstDraftCost: 8, draftCostStep: 4, maxDraftCost: 28,
    bili: { videoBvid: 'BV12z4c6UEoo', rankBoard: 1, cloudKey: 'fatfish_total_v1' },
    rarity: {
      common: { name: '普通', power: 1, color: '#b6c6cd' },
      uncommon: { name: '优秀', power: 1.2, color: '#9ed7b3' },
      rare: { name: '稀有', power: 1.45, color: '#8ac5f2' },
      epic: { name: '史诗', power: 1.7, color: '#d4a3f4' },
      legendary: { name: '传说', power: 2.1, color: '#ffd27b' }
    },
    // Token 三选一：主动技能占四个槽位，被动技能获得后永久生效且不占槽。
    cards: {
      dash: { name: '肥鱼冲刺', rarity: 'uncommon', element: '风', kind: 'active', maxLevel: Infinity, description: '短暂无敌并冲撞；与爆裂鳞片联动', icon: 'pixel-dash' },
      rice: { name: '白米饭回血', rarity: 'common', element: '食', kind: 'active', maxLevel: Infinity, description: '消耗白米饭回血；与贪吃体质联动', icon: 'pixel-rice' },
      shock: { name: '超级鱼震', rarity: 'rare', element: '电', kind: 'active', maxLevel: Infinity, description: '范围鱼震；电容回路减少冷却', icon: 'pixel-token' },
      flight: { name: '飞天激光鱼', rarity: 'epic', element: '光', kind: 'active', maxLevel: Infinity, description: '短暂飞行发激光；电容回路强化激光', icon: 'pixel-flight', baseDuration: 3.2, laserDamage: 13, laserEvery: .36, cooldown: 16 },
      capacitor: { name: '电容回路', rarity: 'rare', element: '电', kind: 'passive', maxLevel: Infinity, description: '鱼震冷却缩短，飞行激光增伤', icon: 'pixel-token' },
      scales: { name: '爆裂鳞片', rarity: 'uncommon', element: '火', kind: 'passive', maxLevel: Infinity, description: '普通攻击和冲刺拆楼伤害提升', icon: 'pixel-attack' },
      glutton: { name: '贪吃体质', rarity: 'common', element: '食', kind: 'passive', maxLevel: Infinity, description: '海洋鱼与白米饭回血增加', icon: 'pixel-rice' },
      shell: { name: '潮汐护盾', rarity: 'uncommon', element: '水', kind: 'passive', maxLevel: Infinity, description: '减少所受伤害；吃海洋鱼后短暂强化', icon: 'pixel-dash' },
      bubble: { name: '泡泡陷阱', rarity: 'uncommon', element: '水', kind: 'active', maxLevel: Infinity, description: '困住 BOSS，延缓出招；与潮汐护盾联动' },
      cannon: { name: '米饭炮', rarity: 'rare', element: '食', kind: 'active', maxLevel: Infinity, description: '消耗白米饭远程轰击；贪吃体质强化伤害' },
      mirror: { name: '镜面鱼鳞', rarity: 'rare', element: '光', kind: 'passive', maxLevel: Infinity, description: '减轻飞弹伤害，并把部分伤害反弹给 BOSS' },
      hunter: { name: '猎王直觉', rarity: 'epic', element: '风', kind: 'passive', maxLevel: Infinity, description: '对 BOSS 增伤；冲刺后短暂再增伤' },
      ember: { name: '焦糖火球', rarity: 'uncommon', element: '火', kind: 'active', maxLevel: Infinity, description: '给 BOSS 持续灼烧；爆裂鳞片延长燃烧' }
    },
    // 每次击败一阶 BOSS 免费获得一次稀有三选一，所有加强均可持续叠加。
    rareUpgrades: {
      might: { name: '怪力鱼鳍', description: '普攻与主动技能伤害 +8%，可叠加', maxLevel: Infinity },
      fork: { name: '多轨弹幕', description: '每级追加一份 65% 弹道伤害；同屏最多绘制 12 轨', maxLevel: Infinity },
      haste: { name: '加速回路', description: '主动技能冷却持续缩短，等级越高收益越平缓', maxLevel: Infinity },
      predator: { name: '猎王印记', description: '对 BOSS 的伤害额外 +8%，可叠加', maxLevel: Infinity },
      armor: { name: '深海重甲', description: '所受伤害持续降低，等级越高收益越平缓', maxLevel: Infinity },
      feast: { name: '海味盛宴', description: '吃海洋鱼额外恢复 5 点生命，可叠加', maxLevel: Infinity },
      tempo: { name: '鱼鳍引擎', description: '移动速度继续提升，高等级增幅更平缓', maxLevel: Infinity }
    },
    boss: { firstDelay: 22, nextDelay: 9, baseHp: 95, hpPerRank: 39, baseDamage: 5, damagePerRank: 2.7, rewardToken: 4, rewardHeal: 16,
      stages: [
        { name: '哈基米', members: [{ id: 'cat', image: '哈基米.png', move: 132, pattern: 'claw' }], skill: '猫爪扑击', color: '#e7b979' },
        { name: '豆包', members: [{ id: 'doubao', image: '豆包.png', move: 96, pattern: 'orbs' }], skill: '三连算力弹', color: '#ef8a79' },
        { name: '肥嘟嘟', members: [{ id: 'dudu', image: '肥嘟嘟.png', move: 122, pattern: 'charge' }], skill: '横向冲撞', color: '#f7c95a' },
        { name: '奶龙', members: [{ id: 'dragon', image: '奶龙.png', move: 108, pattern: 'beam' }], skill: '奶龙光束', color: '#f9d580' },
        { name: '老木师 + 大运蜀黍', members: [
          { id: 'teacher', image: '老木师.png', crop: [280, 0, 820, 900], move: 93, pattern: 'staff' },
          { id: 'truck', image: '大运蜀黍.png', move: 118, pattern: 'charge' }
        ], skill: '法杖落点 + 货车冲锋', color: '#f2a167' }
      ]
    },
    fish: { name: '大肥鱼', speed: 255, maxHp: 100, attackRange: 150, attackDamage: 38, attackCooldown: .65, color: '#309fd6' },
    humans: {
      civilian: { name: '上班族', color: '#fa8374', speed: 100, hp: 1 },
      guard: { name: '城市保安', color: '#5685d0', speed: 82, hp: 3, damage: 4, fireEvery: 2.6 },
      rocket: { name: '人类火箭兵', color: '#91a56a', speed: 74, hp: 4, damage: 9, fireEvery: 3.8 },
      kobe: { name: '科比 · 篮球传奇', color: '#8f6bb6', speed: 115, hp: 14, damage: 12, fireEvery: 1.5, unlockWave: 5, spawnEvery: 22 }
    },
    buildings: [
      ['摸鱼便利店', '#f7bd68', 145], ['Token 银行', '#76baca', 220], ['加班大厦', '#a395d6', 280],
      ['白米饭食堂', '#ec8e8b', 180], ['AI 研究所', '#6eafd0', 255], ['奶茶有限公司', '#b5c77a', 200],
      ['赛博健身房', '#e5a273', 240], ['禁止摸鱼局', '#8dabc7', 290], ['周一制造厂', '#b894c6', 210],
      ['摸鱼直播间', '#e7b46a', 245], ['地球总公司', '#6daab5', 300], ['鱼类不许入内', '#e8949c', 190]
    ],
    events: [
      { id: 'rush', title: '下班啦！人类大量涌出', apply(game) { for (let i = 0; i < 7; i++) game.spawnHuman('civilian'); } },
      { id: 'guards', title: '保安增援：禁止在城里摸鱼！', apply(game) { for (let i = 0; i < 4; i++) game.spawnHuman('guard'); } },
      { id: 'rockets', title: '火箭兵小队空降！注意爆炸范围', apply(game) { for (let i = 0; i < 3; i++) game.spawnHuman('rocket'); } },
      { id: 'traffic', title: '人类司机组团冲锋！快换车道', apply(game) { game.spawnCar(); game.spawnCar(); } },
      { id: 'ocean', title: '海洋鱼游进城市！靠近就能回血', apply(game) { for (let i = 0; i < 3; i++) game.spawnOceanFish(); } },
      { id: 'buff', title: '白米饭狂热！大肥鱼加速 8 秒', apply(game) { game.state.fish.frenzy = 8; game.state.rice += 2; } },
      { id: 'tokens', title: '天降 Token：鱼的算力到账了', apply(game) { game.state.tokens += 6; game.burst(game.state.fish.x, game.state.fish.y - 90, '#f8d76d', 25); } }
    ]
  };
  root.FishConfig = config;
  if (typeof module !== 'undefined') module.exports = config;
})(typeof window !== 'undefined' ? window : globalThis);
