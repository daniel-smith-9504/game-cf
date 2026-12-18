(function initializeTeamSelection(root, factory) {
  const dependencies = typeof module === "object" && module.exports
    ? require("../core/battle-config.js")
    : root.BallBattle;
  const api = factory(dependencies);

  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }

  root.BallBattle = Object.assign(root.BallBattle || {}, api);
})(globalThis, function createTeamSelectionApi(dependencies) {
  "use strict";

  const {
    MODE_RULES,
    ARENA_PHYSICS_OPTIONS,
    ARENA_SIZE_PRESETS,
    MAX_CONFIG_EXPANSION_BYTES,
    createModeBattleConfig,
    createNvnBattleConfig,
    getBattleSlotRosterType,
    isArenaPhysicsEligibleMode,
    rosterTypeFitsSlot
  } = dependencies;

  function resizeSlots(slots, size) {
    const resized = slots.slice(0, size);
    while (resized.length < size) resized.push(null);
    return resized;
  }

  function freezeConfig(config) {
    const teams = config.teams.map((team) => Object.freeze({
      ...team,
      ...(team.ballTypeIds ? { ballTypeIds: Object.freeze(team.ballTypeIds.slice()) } : {}),
      ...(team.entries ? { entries: Object.freeze(team.entries.map((entry) => Object.freeze({ ...entry }))) } : {})
    }));
    const frozen = {
      mode: config.mode,
      arenaSize: config.arenaSize,
      bossTeamId: config.bossTeamId,
      teams: Object.freeze(teams)
    };
    if (config.arenaSizePreset !== undefined) frozen.arenaSizePreset = config.arenaSizePreset;
    if (config.arena) frozen.arena = Object.freeze({ ...config.arena });
    if (config.spawnLayout) frozen.spawnLayout = config.spawnLayout;
    if (config.modeOptions) {
      frozen.modeOptions = Object.freeze({ ...config.modeOptions });
    }
    return Object.freeze(frozen);
  }

  class TeamSelectionModel {
    constructor({
      left = [null],
      right = [null],
      enemyRosterMode = "custom",
      getRosterType = () => "normal",
      listBallIds = () => [],
      customTeams = false
    } = {}) {
      if (typeof getRosterType !== "function") {
        throw new TypeError("Team selection requires a roster type resolver");
      }
      if (typeof listBallIds !== "function") {
        throw new TypeError("Team selection requires a ball pool provider");
      }
      // 选择页没有独立的 1V1 入口：NVN 下限为 1，一对一是 NVN 的一个实例。
      this.mode = "nvn";
      // Three exclusive motion policies; custom geometry is independent of motion.
      this.physics = "none";
      this.customTeams = customTeams;
      this.arena = { shape: "square", width: 200, height: 200 };
      this.arenaExplicit = false;
      this.arenaSizePreset = undefined;
      this.spawnLayout = "split";
      this.teamOrder = ["left", "right"];
      this.nextTeamId = 3;
      this.entryDefaults = { left: { hpMultiplier: 1, attackMultiplier: 1 }, right: { hpMultiplier: 1, attackMultiplier: 1 } };
      this.entries = Object.fromEntries([["left", left], ["right", right]].map(([side, ids]) =>
        [side, ids.filter(Boolean).map((typeId) => ({ typeId, count: 1, hpMultiplier: 1, attackMultiplier: 1 }))]));
      this.revision = 0;
      this.enemyRosterMode = enemyRosterMode;
      this.getRosterType = getRosterType;
      this.listBallIds = listBallIds;
      this.slots = {
        left: resizeSlots(left, 1),
        right: resizeSlots(right, 1)
      };
      this.clearIncompatibleSelections();
      this._active = this.findFirstEmpty() || { teamId: "left", index: 0 };
    }

    get active() {
      return { ...this._active };
    }

    getSlots(teamId) {
      this.assertTeam(teamId);
      if (this.isCustomTeamMode()) return this.entries[teamId].map((entry) => entry.typeId);
      return this.slots[teamId].slice();
    }

    isCustomTeamMode() { return this.customTeams && this.mode === "nvn"; }

    getTeamIds() { return this.mode === "nvn" ? this.teamOrder.slice() : ["left", "right"]; }

    addTeam() {
      if (this.mode !== "nvn") throw new Error("Only NVN supports additional teams");
      const id = `team-${this.nextTeamId++}`;
      this.teamOrder.push(id);
      this.slots[id] = [null];
      this.entries[id] = [];
      this.entryDefaults[id] = { hpMultiplier: 1, attackMultiplier: 1 };
      this.spawnLayout = "split";
      this._active = { teamId: id, index: 0 };
      this.revision += 1;
      return id;
    }

    removeTeam(teamId) {
      if (this.mode !== "nvn" || !this.teamOrder.includes(teamId) || ["left", "right"].includes(teamId)) {
        throw new Error("The two base teams cannot be removed");
      }
      this.teamOrder.splice(this.teamOrder.indexOf(teamId), 1);
      delete this.slots[teamId];
      delete this.entries[teamId];
      delete this.entryDefaults[teamId];
      if (this._active.teamId === teamId) this._active = { teamId: "left", index: 0 };
      this.revision += 1;
    }

    getEntries(teamId) {
      this.assertTeam(teamId);
      return this.entries[teamId].map((entry) => ({ ...entry }));
    }

    activateTeam(teamId) {
      this.assertTeam(teamId);
      this._active = { teamId, index: 0 };
    }

    updateEntry(teamId, index, values) {
      this.assertTeam(teamId);
      const previous = this.entries[teamId][index];
      if (!previous) throw new Error("Unknown team entry");
      const entry = { ...previous, ...values };
      if (!Number.isSafeInteger(entry.count) || entry.count < 1) throw new Error("数量必须是大于零的安全整数");
      if (!Number.isFinite(entry.hpMultiplier) || entry.hpMultiplier <= 0) throw new Error("血量倍率必须大于零");
      if (!Number.isFinite(entry.attackMultiplier) || entry.attackMultiplier < 0) throw new Error("攻击倍率不能小于零");
      this.entries[teamId][index] = entry;
      this.revision += 1;
    }

    setArenaSizePreset(size) {
      if (!ARENA_SIZE_PRESETS.includes(size)) throw new Error(`Unknown arena size preset: ${size}`);
      if (this.arenaSizePreset === size) return;
      this.arenaSizePreset = size;
      this.revision += 1;
    }

    setArena(arena) {
      const next = { ...this.arena, ...arena };
      if (!["square", "rectangle", "circle"].includes(next.shape) ||
          !Number.isFinite(next.width) || next.width <= 0 || !Number.isFinite(next.height) || next.height <= 0) {
        throw new Error("场地尺寸必须为正数");
      }
      if (next.shape !== "rectangle") next.height = next.width;
      this.arena = next;
      this.arenaExplicit = true;
      this.revision += 1;
    }

    canUseSurroundLayout() {
      return this.getTeamIds().length === 2 &&
        this.entries.left.reduce((sum, entry) => sum + entry.count, 0) === 1;
    }

    getSpawnLayout() {
      return this.spawnLayout === "surround" && !this.canUseSurroundLayout() ? "split" : this.spawnLayout;
    }

    setSpawnLayout(layout) {
      if (!["split", "surround"].includes(layout)) throw new Error("Unknown spawn layout");
      if (layout === "surround" && this.getTeamIds().length !== 2) throw new Error("包围出生仅支持两队");
      if (layout === "surround" && !this.canUseSurroundLayout()) throw new Error("包围出生要求左队恰好一颗球");
      this.spawnLayout = layout;
      this.revision += 1;
    }

    applyPreset(preset) {
      if (!this.customTeams) throw new Error("Custom presets require creator mode");
      if (!["split", "old-boss", "brawl"].includes(preset)) throw new Error("Unknown team preset");
      if (preset === "brawl") {
        const entrants = this.teamOrder.flatMap(side => this.getEntries(side));
        const count = entrants.reduce((sum, entry) => sum + entry.count, 0);
        if (!Number.isSafeInteger(count) || count * 256 > MAX_CONFIG_EXPANSION_BYTES) throw new Error("混战配置超过安全展开预算，请减少数量");
        for (const id of this.teamOrder.slice(2)) this.removeTeam(id);
        this.entries.left = []; this.entries.right = [];
        let index = 0;
        for (const entry of entrants) for (let member = 0; member < entry.count; member += 1) {
          const id = index < 2 ? this.teamOrder[index] : this.addTeam();
          this.entries[id] = [{ ...entry, count: 1 }];
          index += 1;
        }
        this.spawnLayout = "split";
        this._active = { teamId: this.teamOrder.find(id => !this.entries[id].length) || "left", index: 0 };
        this.revision += 1;
        return;
      }
      this.physics = "none";
      this.setMode("nvn");
      for (const id of this.teamOrder.slice(2)) this.removeTeam(id);
      this.spawnLayout = preset === "old-boss" ? "surround" : "split";
      this.setArena({ shape: "square", width: preset === "old-boss" ? 300 : 200 });
      if (preset === "old-boss") {
        this.entries.left = this.entries.left.slice(0, 1).map((entry) => ({ ...entry, count: 1, hpMultiplier: 10 }));
      }
      for (const side of ["left", "right"]) {
        this.entryDefaults[side] = { hpMultiplier: preset === "old-boss" && side === "left" ? 10 : 1, attackMultiplier: 1 };
        this.entries[side] = this.entries[side].map((entry) => ({ ...entry,
          hpMultiplier: preset === "old-boss" && side === "left" ? 10 : 1, attackMultiplier: 1 }));
      }
      this.revision += 1;
    }

    canUsePhysics() {
      return isArenaPhysicsEligibleMode(this.mode);
    }

    // Three mutually exclusive motion policies. Explicit geometry is preserved.
    setPhysics(physics) {
      if (!ARENA_PHYSICS_OPTIONS.includes(physics)) {
        throw new Error(`Unknown arena physics: ${physics}`);
      }
      if (physics !== "none" && !this.canUsePhysics()) {
        throw new Error(`${this.mode} does not support ${physics} arena physics`);
      }
      if (this.physics === physics) return false;
      if (this.isCustomTeamMode() && physics !== "none") {
        if (!this.arenaExplicit) this.arena = { shape: "square", width: 240, height: 240 };
      } else if (this.isCustomTeamMode() && !this.arenaExplicit) {
        this.arena = { shape: "square", width: 200, height: 200 };
      }
      this.physics = physics;
      this.revision += 1;
      return true;
    }

    setMode(mode) {
      const rule = MODE_RULES[mode];
      if (!rule) throw new Error(`Unknown battle mode: ${mode}`);
      if (this.physics !== "none" && !isArenaPhysicsEligibleMode(mode)) {
        throw new Error(`${mode} does not support ${this.physics} arena physics`);
      }
      const leftSize = this.getModeTeamSize(mode, "left");
      const rightSize = this.getModeTeamSize(mode, "right");
      this.mode = mode;
      // 独立物理模式自带那一档物理，滑块回到关闭。
      if (this.physics === mode) this.physics = "none";
      this.slots.left = resizeSlots(this.slots.left, leftSize);
      this.slots.right = resizeSlots(this.slots.right, rightSize);
      this.clearIncompatibleSelections();
      this.revision += 1;
      if (!this.getTeamIds().includes(this._active.teamId) || !this.activeExists()) {
        this._active = this.findFirstEmpty() || { teamId: "left", index: 0 };
      } else {
        const firstEmpty = this.findFirstEmpty();
        if (firstEmpty) this._active = firstEmpty;
      }
    }

    getModeTeamSize(mode, teamId) {
      const teamIndex = teamId === "left" ? 0 : 1;
      const rule = MODE_RULES[mode];
      const expected = rule.teamSizes[teamIndex];
      if (expected !== null) return expected;
      const limit = rule.teamSizeLimits && rule.teamSizeLimits[teamIndex]
        ? rule.teamSizeLimits[teamIndex]
        : null;
      const current = this.slots[teamId].length;
      if (!limit) return current;
      const minimum = mode === "brawl" && teamId === "left"
        ? Math.max(2, limit.min)
        : limit.min;
      const maximum = mode === "nvn" && !this.customTeams ? 10 : limit.max;
      return Math.max(minimum, Math.min(maximum, current || minimum));
    }

    // 当前模式下某支队伍允许的槽位区间。与 setTeamSize/addTeamSlot 共用同一套
    // MODE_RULES；创作者 NVN 通过压缩条目编辑数量，玩家保留原槽位上限。
    getTeamLimit(teamId) {
      this.assertTeam(teamId);
      if (this.isCustomTeamMode()) return Object.freeze({ min: 1, max: Infinity });
      if (this.mode === "nvn" && !this.customTeams) return Object.freeze({ min: 1, max: 10 });
      const teamIndex = teamId === "left" ? 0 : 1;
      const rule = MODE_RULES[this.mode];
      const expected = rule.teamSizes[teamIndex];
      if (expected !== null) return Object.freeze({ min: expected, max: expected });
      const limit = rule.teamSizeLimits && rule.teamSizeLimits[teamIndex];
      if (!limit) return Object.freeze({ min: 1, max: 1 });
      const minimum = this.mode === "brawl" && teamId === "left"
        ? Math.max(2, limit.min)
        : limit.min;
      return Object.freeze({ min: minimum, max: limit.max });
    }

    setTeamSize(teamId, size) {
      this.assertTeam(teamId);
      if (!Number.isSafeInteger(size) || size < 0) {
        throw new TypeError("Team slot count must be an integer");
      }
      const teamIndex = teamId === "left" ? 0 : 1;
      const rule = MODE_RULES[this.mode];
      const expected = rule.teamSizes[teamIndex];
      const limit = rule.teamSizeLimits && rule.teamSizeLimits[teamIndex]
        ? rule.teamSizeLimits[teamIndex]
        : null;
      if (expected !== null && size !== expected) {
        throw new Error(this.mode + " " + teamId + " team has a fixed slot count");
      }
      const selectionLimit = this.getTeamLimit(teamId);
      if (limit && (size < selectionLimit.min || size > selectionLimit.max)) {
        throw new Error(
          this.mode + " " + teamId + " team requires " + selectionLimit.min +
          (Number.isFinite(selectionLimit.max) ? " to " + selectionLimit.max : " or more") + " slots"
        );
      }
      if (this.slots[teamId].length === size) return false;
      this.slots[teamId] = resizeSlots(this.slots[teamId], size);
      this.revision += 1;
      if (!this.activeExists()) {
        this._active = this.findFirstEmpty() || {
          teamId,
          index: Math.max(0, size - 1)
        };
      }
      return true;
    }

    addTeamSlot(teamId) {
      this.assertTeam(teamId);
      const nextSize = this.slots[teamId].length + 1;
      const allowed = this.getTeamLimit(teamId);
      if (allowed && nextSize > allowed.max) return false;
      const changed = this.setTeamSize(teamId, nextSize);
      if (changed) this._active = { teamId, index: nextSize - 1 };
      return changed;
    }

    removeTeamSlot(teamId) {
      this.assertTeam(teamId);
      const nextSize = this.slots[teamId].length - 1;
      const limit = MODE_RULES[this.mode].teamSizeLimits &&
        MODE_RULES[this.mode].teamSizeLimits[teamId === "left" ? 0 : 1];
      const allowed = limit || null;
      if (allowed && nextSize < allowed.min) return false;
      const changed = this.setTeamSize(teamId, nextSize);
      if (changed && !this.activeExists()) {
        this._active = this.findFirstEmpty() || {
          teamId,
          index: Math.max(0, nextSize - 1)
        };
      }
      return changed;
    }

    setEnemyRosterMode(mode) {
      if (this.mode !== "coop") {
        throw new Error("Enemy roster mode is only available in cooperative mode");
      }
      if (!MODE_RULES.coop.enemyRosterModes.includes(mode)) {
        throw new Error("Unknown cooperative enemy roster mode: " + mode);
      }
      if (this.enemyRosterMode !== mode) {
        this.enemyRosterMode = mode;
        this.revision += 1;
      }
    }

    setCoopEnemyMode(mode) {
      this.setEnemyRosterMode(mode);
    }

    setEnemyMode(mode) {
      this.setEnemyRosterMode(mode);
    }

    setEnemyTeamSize(size) {
      if (this.mode !== "coop") {
        throw new Error("Enemy team size is only available in cooperative mode");
      }
      return this.setTeamSize("right", size);
    }

    setEnemyCount(size) {
      return this.setEnemyTeamSize(size);
    }

    setEnemySize(size) {
      return this.setEnemyTeamSize(size);
    }

    activate(teamId, index) {
      this.assertSlot(teamId, index);
      this._active = { teamId, index };
    }

    assign(typeId) {
      if (typeof typeId !== "string" || typeId.length === 0) {
        throw new TypeError("Ball type ID must be a non-empty string");
      }
      const { teamId, index } = this._active;
      if (this.isCustomTeamMode()) {
        if (!this.canAssign(typeId, teamId)) throw new Error("Ball type is not available for this roster");
        const existing = this.entries[teamId].findIndex((entry) => entry.typeId === typeId);
        if (existing >= 0) this.updateEntry(teamId, existing, { count: this.entries[teamId][existing].count + 1 });
        else {
          this.entries[teamId].push({ typeId, count: 1, ...this.entryDefaults[teamId] });
          this.revision += 1;
        }
        return;
      }
      this.assertSlot(teamId, index);
      if (!this.canAssign(typeId, teamId)) {
        throw new Error(`Ball type ${typeId} is not available for the active roster`);
      }
      if (this.slots[teamId][index] !== typeId) {
        this.slots[teamId][index] = typeId;
        this.revision += 1;
      }
      const nextEmpty = this.findFirstEmpty();
      if (nextEmpty) this._active = nextEmpty;
    }

    clear(teamId, index) {
      if (this.isCustomTeamMode()) {
        this.entries[teamId].splice(index, 1);
        this._active = { teamId, index: 0 };
        this.revision += 1;
        return;
      }
      this.assertSlot(teamId, index);
      if (this.slots[teamId][index] !== null) {
        this.slots[teamId][index] = null;
        this.revision += 1;
      }
      this._active = { teamId, index };
    }

    addChallenger() {
      if (this.mode !== "boss" && this.mode !== "totalwar" && this.mode !== "wheel") return false;
      return this.addTeamSlot("right");
    }

    removeChallenger() {
      if (this.mode !== "boss" && this.mode !== "totalwar" && this.mode !== "wheel") return false;
      return this.removeTeamSlot("right");
    }

    canAssign(typeId, teamId = this._active.teamId) {
      this.assertTeam(teamId);
      if (typeof typeId !== "string" || typeId.length === 0) return false;
      let rosterType;
      try {
        rosterType = this.getRosterType(typeId);
      } catch (_error) {
        return false;
      }
      const teamIndex = teamId === "left" ? 0 : 1;
      return rosterTypeFitsSlot(rosterType, getBattleSlotRosterType(this.mode, teamIndex));
    }

    // 该队此刻能上场的球池：与 canAssign 共用同一套档位判定，所以 Boss 槽位只会
    // 抽出 Boss 球、普通槽位不会混进 Boss 球。
    listAssignableIds(teamId) {
      this.assertTeam(teamId);
      const pool = this.listBallIds();
      if (!Array.isArray(pool)) return [];
      return pool.filter((typeId) => (
        typeof typeId === "string" && typeId.length > 0 && this.canAssign(typeId, teamId)
      ));
    }

    // 随机键：整队重抽，每个槽位独立抽取（同一队允许重复），队伍大小不变。
    randomizeTeam(teamId, random = Math.random) {
      this.assertTeam(teamId);
      if (typeof random !== "function") {
        throw new TypeError("Team randomizer requires a random source");
      }
      const slots = this.slots[teamId];
      if (!this.isCustomTeamMode() && slots.length === 0) return false;
      const pool = this.listAssignableIds(teamId);
      if (pool.length === 0) {
        throw new Error(`No balls can fill the ${teamId} team in ${this.mode} mode`);
      }
      if (this.isCustomTeamMode()) {
        const entries = this.entries[teamId].length ? this.entries[teamId] : [{ count: 1, ...this.entryDefaults[teamId] }];
        this.entries[teamId] = entries.map((entry) => ({ ...entry,
          typeId: pool[Math.min(pool.length - 1, Math.max(0, Math.floor(random() * pool.length)))] }));
        this.revision += 1;
        return true;
      }
      this.slots[teamId] = slots.map(() => {
        const pick = Math.floor(random() * pool.length);
        return pool[Math.min(pool.length - 1, Math.max(0, pick))];
      });
      this.revision += 1;
      return true;
    }

    isComplete() {
      if (this.isCustomTeamMode()) return this.getTeamIds().every((side) =>
        this.entries[side].length > 0 && this.entries[side].every((entry) => this.canAssign(entry.typeId, side)));
      const rule = MODE_RULES[this.mode];
      if (this.mode === "brawl") {
        return this.slots.left.length >= 2 &&
          this.slots.left.every((typeId) => this.canAssign(typeId, "left"));
      }
      if (this.mode === "coop" && this.enemyRosterMode === "random") {
        return this.slots.left.every((typeId) => this.canAssign(typeId, "left")) &&
          this.slots.right.length >= 1 && this.slots.right.length <= 6;
      }
      const teamIds = rule.teamSizes[1] === 0 ? ["left"] : this.getTeamIds();
      return teamIds.every((teamId) => (
        this.slots[teamId].every((typeId) => this.canAssign(typeId, teamId))
      ));
    }

    clearIncompatibleSelections() {
      for (const teamId of ["left", "right"]) {
        this.slots[teamId] = this.slots[teamId].map((typeId) => (
          typeId !== null && !this.canAssign(typeId, teamId) ? null : typeId
        ));
      }
    }

    snapshot() {
      if (!this.isComplete()) throw new Error("Team selection is incomplete");
      if (this.isCustomTeamMode()) return freezeConfig(createNvnBattleConfig(
        this.getTeamIds().map(id => ({ id, entries: this.getEntries(id) })), {
          arena: { ...this.arena }, spawnLayout: this.getSpawnLayout(),
          ...(this.physics !== "none" ? { [this.physics]: true } : {})
        }));
      const options = this.mode === "coop"
        ? {
            enemyRosterMode: this.enemyRosterMode,
            enemyTeamSize: this.slots.right.length
          }
        : {};
      if (this.physics === "bounce" || this.physics === "gyro") {
        options[this.physics] = true;
      }
      if (this.arenaSizePreset !== undefined) options.arenaSizePreset = this.arenaSizePreset;
      if (this.mode === "nvn" && this.getTeamIds().length > 2) return freezeConfig(createNvnBattleConfig(
        this.getTeamIds().map(id => ({ id, ballTypeIds: this.getSlots(id) })), options));
      return freezeConfig(createModeBattleConfig(
        this.mode,
        this.slots.left,
        this.mode === "coop" && this.enemyRosterMode === "random" ? [] : this.slots.right,
        options
      ));
    }

    findFirstEmpty() {
      const teamIds = this.mode === "coop" && this.enemyRosterMode === "random"
        ? ["left"]
        : this.getTeamIds();
      for (const teamId of teamIds) {
        const index = this.slots[teamId].findIndex((typeId) => typeId === null);
        if (index >= 0) return { teamId, index };
      }
      return null;
    }

    activeExists() {
      const { teamId, index } = this._active;
      return Boolean(this.slots[teamId] && index >= 0 && index < this.slots[teamId].length);
    }

    assertTeam(teamId) {
      if (!Object.prototype.hasOwnProperty.call(this.slots, teamId)) {
        throw new Error(`Unknown team: ${teamId}`);
      }
    }

    assertSlot(teamId, index) {
      this.assertTeam(teamId);
      if (!Number.isInteger(index) || index < 0 || index >= this.slots[teamId].length) {
        throw new Error(`Unknown ${teamId} team slot: ${index}`);
      }
    }
  }

  return { TeamSelectionModel };
});
