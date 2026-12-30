(function () {
  "use strict";

  var CYCLE = 6000;
  var OFFLINE_LIMIT = 30 * 60 * 1000;
  var LEVEL_MAX = 5;
  var GOLD_MAX = 99999999;
  var LEVEL_COST = [25, 170, 330, 535, 690];
  var LEVEL_MULTIPLIER = [1, 3, 6, 11];
  var GATE_COST = [88, 620, 980, 1640];
  const SCENE_REWARD = [10, 25, 50, 75, 125];

  function songInterval(level) {
    return Math.round(6500 * Math.pow(0.82, level - 1) / 100) * 100;
  }

  function walkMultiplier(level) {
    return (level + 4) / 5;
  }

  function performanceCoins(level) {
    return 1 + Math.floor((level - 1) / 2);
  }
  const legacyOrder = [
    ["big-bark","classmate-dog","drog","bugles-cat"],
    ["banana-cat","luna","opossum","crazy-pigeon"],
    ["cowlai","grass-cow","kangaroo"],
    ["milk-frog","cicada-seal","night-heron"],
    ["administrator-penguin","elegant-penguin","laughing-dragon","crying-horse"]
  ];

  function readTake(notes, cast = ["big-bark", "drog", "opossum", "laughing-dragon"]) {
    if (!Array.isArray(notes)) return [];
    return notes.slice(0, 8).filter(note => note && cast.includes(note.key)
      && Number.isInteger(note.slot) && note.slot >= 0 && note.slot < 16)
      .map(note => ({ key: note.key, slot: note.slot, tier: [0, 1, 2].includes(note.tier) ? note.tier : 1 }))
      .sort((a, b) => a.slot - b.slot);
  }

  function integer(value, min, max) {
    return Number.isSafeInteger(value) ? Math.max(min, Math.min(max, value)) : min;
  }

  function restore(raw, zones, now) {
    raw = raw && typeof raw === "object" ? raw : {};
    var state = {
      version: 3,
      openedThrough: 0,
      coins: integer(raw.coins, 0, GOLD_MAX),
      counts: [1, 0, 0, 0, 0],
      levels: {},
      echoes: {},
      take: readTake(raw.take),
      orchardTake: readTake(raw.orchardTake, zones[1].residents.map(entry => entry[0])),
      centralTake: readTake(raw.centralTake, zones[2].residents.map(entry => entry[0])),
      pondTake: readTake(raw.pondTake, zones[3].residents.map(entry => entry[0])),
      barnTake: readTake(raw.barnTake, zones[4].residents.map(entry => entry[0])),
      scenes: {},
      firstCoin: Boolean(raw.firstCoin),
      music: raw.music !== false,
      voices: raw.voices !== false,
      showModes: zones.map((_, index) => raw.showModes?.[index] !== false),
      supportVerified: raw.supportVerified === true,
      incomeHundredths: Number.isSafeInteger(raw.incomeHundredths)
        ? integer(raw.incomeHundredths, 0, 99) : 10 * integer(raw.incomeTenths, 0, 9),
      incomeAt: Number.isSafeInteger(raw.incomeAt) && raw.incomeAt > 0 ? raw.incomeAt : now,
      area: integer(raw.area, 0, zones.length - 1)
    };
    Object.defineProperty(state, "voiceBonuses", { value: new Map() });
    for (const zone of zones) {
      for (const scene of [...(zone.scenes || []), ...(zone.skit ? [zone.skit] : [])]) {
        const take = readTake(raw.scenes && raw.scenes[scene.id], zone.residents.map(entry => entry[0]));
        if (take.length >= 2) state.scenes[scene.id] = take;
      }
    }
    // v1/v2 counts described prefixes in the old roster. Recover IDs before
    // counting them in their new homes, including homes still awaiting expansion.
    const owned = new Set(Object.keys(raw.levels || {}).filter(key => raw.levels[key] > 0));
    if (raw.version === 3) state.openedThrough = integer(raw.openedThrough,0,zones.length-1);
    else {
      legacyOrder.every((names,i) => {
        const count = integer(raw.counts && raw.counts[i], i === 0 ? 1 : 0, names.length);
        if (!count) return false;
        state.openedThrough = i;
        names.slice(0,count).forEach(key => owned.add(key));
        return true;
      });
    }
    zones.forEach((zone,i) => {
      state.counts[i] = 0;
      zone.residents.forEach(([key]) => {
        const open = i <= state.openedThrough;
        if (!open && !owned.has(key)) return;
        state.levels[key] = integer(raw.levels && raw.levels[key], 1, LEVEL_MAX);
        if (open) state.counts[i]++;
      });
    });
    zones.forEach((zone, index) => {
      if ((index === 0 && raw.firstEcho) || (raw.echoes && raw.echoes[index] === true)) {
        state.echoes[index] = true;
      }
    });
    return state;
  }

  function level(state, pet) {
    return state.levels[pet.row.slug] || 0;
  }

  function yieldGold(zone, rank, currentLevel) {
    return (zone + 1 + Math.floor(rank / 2)) * currentLevel;
  }

  function residentIncomeHundredths(state, zone, rank, key, currentLevel) {
    return yieldGold(zone, rank, currentLevel) * (100 + (state.voiceBonuses.get(key) || 0));
  }

  function residentIncome(state, zone, rank, key, currentLevel) {
    return residentIncomeHundredths(state, zone, rank, key, currentLevel) / 10;
  }

  function cycleIncomeHundredths(state, zones) {
    return zones.slice(0, state.openedThrough + 1).reduce((total, zone, index) => total + zone.residents
      .reduce((sum, [key], rank) => sum + residentIncomeHundredths(state, index, rank, key, state.levels[key] || 0), 0), 0);
  }

  function incomePerMinute(state, zones) {
    return cycleIncomeHundredths(state, zones) / 10;
  }

  function rate(state, zones) {
    return cycleIncomeHundredths(state, zones) / 100;
  }

  function award(state, value) {
    var previous = state.coins;
    state.coins = Math.min(GOLD_MAX, state.coins + value);
    return state.coins - previous;
  }

  function accrue(state, zones, now) {
    if (now < state.incomeAt) {
      state.incomeAt = now;
      return 0;
    }
    var elapsed = Math.min(now - state.incomeAt, OFFLINE_LIMIT);
    var cycles = Math.floor(elapsed / CYCLE);
    if (!cycles) return 0;
    state.incomeAt = now - elapsed % CYCLE;
    var hundredths = cycles * cycleIncomeHundredths(state, zones) + state.incomeHundredths;
    state.incomeHundredths = hundredths % 100;
    return award(state, Math.floor(hundredths / 100));
  }

  function upgradeCost(pet, currentLevel) {
    return (LEVEL_COST[pet.zone] + pet.rank * (pet.zone + 1)) * LEVEL_MULTIPLIER[currentLevel - 1];
  }

  function gate(state, zones, from) {
    if (from !== state.openedThrough || !zones[from + 1]) return null;
    var trained = zones[from].residents.some(entry => state.levels[entry[0]] >= 2);
    return { cost: GATE_COST[from], trained, ready: trained };
  }

  function upgrade(state, pet) {
    var current = level(state, pet);
    if (!current || current >= LEVEL_MAX) return false;
    var price = upgradeCost(pet, current);
    if (state.coins < price) return false;
    state.coins -= price;
    state.levels[pet.row.slug] = current + 1;
    return true;
  }

  function expand(state, zones, from) {
    var entry = gate(state, zones, from);
    if (!entry || !entry.ready || state.coins < entry.cost) return false;
    state.coins -= entry.cost;
    state.openedThrough = from + 1;
    for (const [key] of zones[from + 1].residents) {
      state.levels[key] ||= 1;
    }
    state.counts[from + 1] = zones[from + 1].residents.length;
    return true;
  }

  window.RanchEconomy = { CYCLE, LEVEL_MAX, SCENE_REWARD, restore, level, rate, yieldGold, residentIncome, incomePerMinute,
    award, accrue, upgradeCost, gate, upgrade, expand, songInterval, walkMultiplier, performanceCoins };
}());
