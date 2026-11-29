(function (api) {
  "use strict";
  const registry = api.ballRegistry;
  const rosterGet = registry.get.bind(registry);
  const rates = [0, 0.5, 0.9, 0.99];
  const roundCount = 20;
  const minSpeed = api.ZOMBIE_MODE_CONSTANTS.zombieMinSpeed;
  const speedCount = api.ZOMBIE_MODE_CONSTANTS.zombieMaxSpeed - minSpeed + 1;
  const dodgeStride = roundCount * speedCount;
  const reductionStride = dodgeStride * rates.length;
  const rangedStride = reductionStride * rates.length;
  const rollCount = rangedStride * 2;
  // Catch IDs carry the roll into restarts and ORB workers without adding
  // river-only fighters to public selection or borrowed-attack pools.
  registry.get = function (id) {
    if (typeof id !== "string" || !id.startsWith("river:")) return rosterGet(id);
    const [, kind, value] = id.split(":");
    if (kind === "boss") {
      const base = rosterGet(value);
      if (base.rosterType !== "boss") return rosterGet(id);
      return { ...base, rosterType: "normal" };
    }
    const roll = Number(value);
    if (!["demon", "zombie"].includes(kind) || !Number.isInteger(roll) || roll < 0 || roll >= rollCount) return rosterGet(id);
    const demon = kind === "demon";
    const base = demon ? api.HELL_DEMON_DEFINITION : api.ZOMBIE_DEFINITION;
    const round = 1 + roll % roundCount;
    const speed = minSpeed + Math.floor(roll / roundCount) % speedCount;
    const dodgeChance = rates[Math.floor(roll / dodgeStride) % rates.length];
    const damageReduction = rates[Math.floor(roll / reductionStride) % rates.length];
    const maxHp = demon ? api.hellDemonStrength(round) : api.zombieHpForRound(round);
    const isRanged = maxHp > api.ZOMBIE_MODE_CONSTANTS.rangedZombieHpThreshold && Math.floor(roll / rangedStride) % 2 === 1;
    return {
      ...base, id, rosterType: "normal", stats: { ...base.stats, speed, maxHp },
      description: demon ? base.description : (isRanged ? "远程丧尸 · 每 5 秒射击一次，碰撞也可造成伤害。" : "近战丧尸 · 通过碰撞造成伤害。"),
      catchStats: demon ? [["闪避率", dodgeChance * 100 + "%"], ["减伤率", damageReduction * 100 + "%"],
        ["碰撞伤害", api.hellDemonCollisionDamage(round)], ["火焰弹伤害", api.hellDemonBulletDamage(round)]]
        : [["碰撞伤害", api.ZOMBIE_MODE_CONSTANTS.zombieContactDamage]],
      createBehavior(services) {
        return { ...base.createBehavior(services), onPrepare({ ball }) {
          Object.assign(ball, { isRanged, dodgeChance, damageReduction,
            collisionDamage: api.hellDemonCollisionDamage(round), bulletDamage: api.hellDemonBulletDamage(round) });
        } };
      }
    };
  };
  const pick = (items, random) => items[Math.floor(random() * items.length)];
  function rollMinionId(kind, random) {
    return "river:" + kind + ":" + Math.floor(random() * rollCount);
  }
  function pools() {
    const roster = registry.list();
    const normal = roster.filter(d => d.rosterType === "normal");
    const elite = roster.filter(d => d.rosterType === "elite");
    const zako = roster.filter(d => d.rosterType === "zako");
    return { normal, elite, zako, easy: [...normal, ...elite, ...roster.filter(d => d.rosterType === "boss"), "zombie"], all: [...roster, "zombie", "demon"] };
  }
  function draw(mode, pool, random = Math.random) {
    const chance = random();
    let group = pool.all;
    if (mode === "easy") group = chance < 0.3 ? pool.zako : pool.easy;
    if (mode === "hard") {
      if (chance >= 0.9) return { doom: true, color: "#111111", radius: 25 };
      group = chance < 0.5 ? pool.zako : chance < 0.75 ? ["zombie", "demon"] : pool.normal;
    }
    const item = pick(group, random);
    const id = typeof item === "string" ? rollMinionId(item, random)
      : item.rosterType === "boss" ? "river:boss:" + item.id : item.id;
    const definition = registry.get(id);
    return { id, color: definition.color, radius: Math.min(25, Math.max(10, definition.stats.radius)) };
  }
  api.riverFishing = { pools, draw, pick, rollMinionId };
})(globalThis.BallBattle);
