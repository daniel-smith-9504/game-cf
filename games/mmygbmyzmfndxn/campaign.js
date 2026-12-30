(() => {
  'use strict';

  const birds = {
    standard: { name: '红鸟', cost: 0, count: 5, damage: 8, fragment: .69, radius: 35, chip: 11, spread: 1, size: 1, color: '#f67468', matchup: [1, 1, 1], description: '免费试探弹道，靠倍率弹幕和稳定碰撞造成伤害。' },
    blue: { name: '蓝鸟', cost: 1, count: 3, damage: 6, fragment: .66, radius: 24, chip: 9, spread: .72, size: .8, color: '#86d6fa', skill: '三重分裂', matchup: [.7, 2.7, .35], description: '主动分成三只。克冰，打石头很弱。过门前分裂可让更多小鸟穿门。' },
    drill: { name: '黄鸟', cost: 2, count: 3, damage: 10, fragment: .85, radius: 34, chip: 12, spread: .64, size: 1.05, color: '#ffe07d', skill: '加速冲刺', matchup: [2.65, .8, .48], description: '沿飞行方向瞬间加速，对木材强，遇石容易停下。' },
    heavy: { name: '黑鸟', cost: 4, count: 2, damage: 16, fragment: 1.8, radius: 47, chip: 15, spread: .55, size: 1.22, color: '#ff9d84', skill: '立即爆炸', matchup: [1.25, 1.1, 2.4], description: '主动引爆或撞到实物后爆炸。擅长清理石墙和引爆附近的炸药箱。' },
    white: { name: '白鸟', cost: 3, count: 2, damage: 8, fragment: 1, radius: 31, chip: 11, spread: .66, size: 1.15, color: '#fff2cb', skill: '投下炸蛋', matchup: [1.2, 1.1, 1.15], description: '把炸蛋垂直投向下方，自己向上掠起。适合拆底座和低位障碍。' },
    green: { name: '绿鸟', cost: 2, count: 3, damage: 10, fragment: .9, radius: 29, chip: 10, spread: .7, size: 1.08, color: '#b1e589', skill: '折返回旋', matchup: [1.65, .9, .65], description: '主动折返，能从障碍背面进攻，也能从反方向进倍率门。' },
    orange: { name: '橙鸟', cost: 3, count: 2, damage: 10, fragment: .82, radius: 29, chip: 11, spread: .7, size: 1, color: '#ffc182', skill: '膨胀推倒', matchup: [1.2, 1.4, .9], description: '在落点附近膨胀并推开木板和冰块，对石头的推动较弱。' },
    giant: { name: '巨红鸟', cost: 4, count: 2, damage: 22, fragment: 1.4, radius: 44, chip: 15, spread: .4, size: 1.55, color: '#f09697', matchup: [1.45, 1.35, 1.45], description: '无主动技能。靠惯性撞穿已损坏的砖墙，适合补刀和压塌支撑。' },
    guard: { name: '架盾', cost: 0, description: '跳过本轮发射，回复 2 点能量并获得 18 点临时护盾。' }
  };

  // A gate specifies [x, y, base multiplier, material, thickness, height, behavior].
  const levels = [
    { name:'草地试射', scene:2, hp:72, turns:10, wind:0, start:[25,78], tip:'低门先开路。蓝鸟克冰，黄鸟克木。' , ridges:[443,440], gates:[[560,149,50,'stone',136,62],[560,255,20,'ice',70,60],[560,365,10,'wood',28,58]] },
    { name:'风穿木垛', scene:4, hp:85, turns:10, wind:35, start:[26,73], tip:'顺风推长弹道。低门两侧的木板适合用黄鸟冲开。', ridges:[465,432], gates:[[620,156,40,'stone',108,56],[525,268,18,'wood',82,66],[575,365,8,'wood',39,57]], props:[[754,405,'tnt'],[728,440,'wood']] },
    { name:'冰桥回声', scene:8, hp:95, turns:10, wind:-28, start:[39,72], tip:'蓝鸟穿冰效率最高。先用分身拉开角度，再抢过载门。', ridges:[461,450], gates:[[575,158,50,'stone',108,57],[535,259,24,'ice',92,66,'slide'],[655,374,10,'ice',36,50]] },
    { name:'岩窟夹层', scene:10, hp:105, turns:11, wind:-17, start:[48,72], tip:'上层石块耐打。对准下方炸药箱，爆炸会连带清空旁边障碍。', ridges:[424,416], gates:[[570,157,60,'stone',125,60],[624,265,26,'stone',74,57],[461,361,12,'wood',45,49]], props:[[700,331,'tnt'],[730,331,'tnt'],[716,359,'wood']] },
    { name:'砂谷折返', scene:9, hp:110, turns:11, wind:47, start:[46,70], tip:'有些门错开了，从正面很难进入。让绿鸟绕到背面再折返。', ridges:[483,438], gates:[[708,155,60,'stone',105,54],[523,264,30,'ice',70,57,'slide'],[650,375,12,'wood',37,51]] },
    { name:'岛屿落蛋', scene:13, hp:115, turns:11, wind:-30, start:[55,77], tip:'白鸟从高空掠过时投蛋，可直接打低处支撑。', ridges:[478,397], gates:[[538,142,64,'stone',110,56],[668,252,28,'ice',80,60],[529,354,12,'wood',40,60]], props:[[870,460,'tnt'],[900,467,'ice'],[873,493,'wood']] },
    { name:'夜线双门', scene:7, hp:120, turns:11, wind:22, start:[44,72], tip:'同一发弹幕可以串联不同门。利用高低差和移动门找连乘路线。', ridges:[417,454], gates:[[491,138,70,'stone',116,54],[705,216,38,'ice',77,52,'slide'],[520,299,22,'wood',52,50],[697,398,10,'ice',28,42]] },
    { name:'丛林卸甲', scene:14, hp:128, turns:11, wind:33, start:[37,84], tip:'上段压着重石，拆掉木底座或用橙鸟膨胀能让重物落下。', ridges:[438,415], gates:[[565,143,76,'stone',137,58],[640,243,34,'ice',87,60],[530,356,14,'wood',50,52]], props:[[774,361,'stone'],[774,399,'wood'],[812,365,'stone'],[812,406,'wood']] },
    { name:'云端棱镜', scene:11, hp:130, turns:12, wind:-43, start:[46,71], tip:'连续穿门能大幅增量，但石块会吃掉弱碎弹。预留能量给黑鸟。', ridges:[432,451], gates:[[650,136,84,'stone',116,52],[470,219,42,'ice',80,52],[690,305,24,'ice',62,52,'slide'],[508,389,12,'wood',37,46]] },
    { name:'高地复合塔', scene:6, hp:138, turns:12, wind:54, start:[51,66], tip:'高地可挡弹。先拆混合塔木柱，再用巨红鸟撕开裂缝。', ridges:[393,405], gates:[[580,138,92,'stone',132,57],[759,218,52,'stone',87,52],[515,300,32,'ice',64,49],[633,367,16,'wood',42,49]], props:[[843,314,'stone'],[843,350,'ice'],[843,386,'wood'],[881,391,'tnt']] },
    { name:'熔色连锁', scene:12, hp:145, turns:12, wind:-50, start:[55,73], tip:'炸药箱之间会连锁。可以先飞过近墙，让炸蛋或回旋鸟切进后方。', ridges:[419,422], gates:[[703,135,98,'stone',128,51],[505,218,52,'ice',80,48,'slide'],[660,298,30,'stone',65,45],[507,379,14,'wood',46,54]], props:[[838,292,'tnt'],[870,320,'tnt'],[903,349,'tnt'],[834,335,'ice'],[872,357,'wood']] },
    { name:'峭壁终局', scene:15, hp:185, turns:13, wind:58, start:[54,65], tip:'五道倍率门和错层山脊。顺风下可以把两扇错位门串在一起。', ridges:[385,416], gates:[[555,129,120,'stone',142,49],[745,200,76,'stone',102,48],[478,263,45,'ice',80,44,'slide'],[685,326,26,'ice',59,44],[513,393,13,'wood',43,43]], props:[[841,292,'stone'],[841,327,'ice'],[841,362,'wood'],[895,370,'tnt'],[922,398,'tnt'],[899,457,'stone'],[899,492,'wood']] }
  ];

  window.birdCampaign = { birds, levels };
})();
