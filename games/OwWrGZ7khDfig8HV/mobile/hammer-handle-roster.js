(function (api) {
  "use strict";
  // Encode the equipment in the lineup so restart and seed workers can reconstruct
  // the same fighter without publishing a second copy of every roster entry.
  const prefix = "hammer-handle:";
  const registry = api.ballRegistry;
  const rosterGet = registry.get.bind(registry);
  registry.get = function (id) {
    if (typeof id !== "string" || !id.startsWith(prefix)) return rosterGet(id);
    const head = rosterGet(id.slice(prefix.length));
    if (!api.isOrdinaryRosterType(head.rosterType)) throw new Error("Invalid mounted fighter: " + head.id);
    const mounted = {
      ...head,
      createBehavior(services) {
        const kit = head.createBehavior(services);
        const profile = kit.getContactProfile;
        kit.getContactProfile = function (context) {
          const own = profile && profile.call(this, context);
          // Keep native contact attacks without shoving the target out of the hammer's sweep.
          return { ...own, physical: false, solid: false,
            bodyContact: !own || (own.solid !== false && own.physical !== false) || own.bodyContact === true };
        };
        return kit;
      }
    };
    return { ...api.hammerHandleV2Definition, id, usesOrbSeed: head.id === "orb",
      createBehavior(services) { return api.hammerV2Definition.createBehavior(services, {mountedHead: mounted}); }
    };
  };
  const ordinary = () => registry.list().filter(d => api.isOrdinaryRosterType(d.rosterType));
  function shuffle(items, random) {
    for (let i = items.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [items[i], items[j]] = [items[j], items[i]];
    }
    return items;
  }
  api.hammerHandleGame = {
    belt(random = Math.random) {
      const roles = shuffle(ordinary(), random).slice(0, 6).map(d => ({kind: "role", id: d.id}));
      return shuffle([...roles, {kind: "metal"}, {kind: "doom"}], random);
    },
    battle(item, random = Math.random) {
      if (item.kind === "doom") return null;
      const limit = api.MODE_RULES.wheel.teamSizeLimits[1];
      const count = limit.min + Math.floor(random() * (limit.max - limit.min + 1));
      const enemyIds = shuffle(ordinary(), random).slice(0, count).map(d => d.id);
      return api.createModeBattleConfig("wheel",
        [item.kind === "metal" ? "hammerV2" : prefix + item.id], enemyIds);
    }
  };
})(globalThis.BallBattle);
