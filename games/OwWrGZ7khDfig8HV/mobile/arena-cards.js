(function (api) {
  "use strict";

  const tiers = {
    zako: {name: "杂鱼", cost: 1, weight: 40},
    normal: {name: "普通", cost: 2, weight: 40},
    elite: {name: "精英", cost: 4, weight: 16},
    outOfSpec: {name: "超规格", cost: 8, weight: 4}
  };
  const shapes = {square: "□ 方形", rectangle: "▭ 矩形", circle: "○ 圆形"};
  const motions = {none: "→ 直线", bounce: "↗ 弹跳", gyro: "↻ 陀螺"};
  const pick = list => list[Math.floor(Math.random() * list.length)];
  function deal(pool) {
    const groups = Object.keys(tiers).map(type => {
      const roster = pool.filter(card => card.rosterType === type);
      return {weight: tiers[type].weight, cards: roster.slice(), reserve: type === "zako" ? roster : []};
    });
    const hand = [];
    while (hand.length < 11) {
      const available = groups.filter(group => group.cards.length);
      let ticket = Math.random() * available.reduce((sum, group) => sum + group.weight, 0);
      const group = available.find(group => (ticket -= group.weight) < 0);
      const [ball] = group.cards.splice(Math.floor(Math.random() * group.cards.length), 1);
      hand.push({id: ball.id, name: ball.name, color: ball.color, rosterType: ball.rosterType});
      if (!group.cards.length) {
        group.cards = group.reserve;
        group.reserve = [];
      }
    }
    return hand.sort((a, b) => tiers[a.rosterType].cost - tiers[b.rosterType].cost);
  }

  function combinations(hand) {
    const byCost = Array.from({length: 9}, () => []);
    byCost[0].push([]);
    for (const card of hand) {
      const cost = tiers[card.rosterType].cost;
      for (let value = 8; value >= cost; value--) {
        for (const group of byCost[value - cost]) byCost[value].push(group.concat(card));
      }
    }
    return byCost;
  }

  function field() {
    const shape = pick(Object.keys(shapes));
    const side = pick([320, 360, 400]);
    let width = side, height = side;
    if (shape === "rectangle") {
      if (Math.random() < 0.5) width += 80;
      else height += 80;
    }
    return {arena: {shape, width, height}, motion: pick(Object.keys(motions))};
  }

  api.toyArenaCards = {tiers, shapes, motions, pick, deal, combinations, field};
})(globalThis.BallBattle);
