/*:
 * @target MZ
 * @plugindesc 常識改変管理プラグイン
 * @author yumidora
 *
 * @help YMDR_kaihenManager.js
 *
 * このプラグインは常識改変のスキルツリー管理を担当する。
 * kaihenPtを消費して新しい常識改変を取得できる。
 *
 * @command GetKaihenUnlocked
 * @text 常識改変解放状態取得
 * @desc 指定した常識改変IDが解放済みかを判定し、指定したスイッチに代入します。
 *
 * @arg KaihenId
 * @text 常識改変ID
 * @desc 判定対象の常識改変ID（例: kaihen_013）
 * @type string
 * @default
 *
 * @arg SwitchID
 * @text 代入先スイッチ
 * @desc 解放済みならON、未解放ならOFFを代入するスイッチID
 * @type switch
 * @default 1
 *
 */

(() => {
  'use strict';

  const pluginName = "YMDR_kaihenManager";

  // --------------------------------------------------
  // Dependency check
  // --------------------------------------------------
  if (!window.LifeSim || !LifeSim.flags.coreReady) {
    throw new Error("LifeSim_Core is required for LifeSim_KaihenManager");
  }

  const Stats = LifeSim.require("Stats");

  const KAIHEN_DATA_PATH = "dataEx/LifeSimKaihenDefinitions.json";
  const KAIHEN_COUNT_ACHIEVEMENTS = [
    { threshold: 5, key: "kaihen5" },
    { threshold: 10, key: "kaihen10" },
    { threshold: 15, key: "kaihen15" },
  ];

  function unlockAchievement(key) {
    if (typeof Torigoya === "undefined" || !Torigoya.Achievement2 || !Torigoya.Achievement2.Manager) {
      return;
    }

    Torigoya.Achievement2.Manager.unlock(String(key));
  }

  function toOrderNumber(value) {
    if (typeof value !== "number" || !Number.isFinite(value)) {
      return Number.MAX_SAFE_INTEGER;
    }
    return value;
  }

  function sortKaihenByOrder(a, b) {
    const orderDiff = toOrderNumber(a.order) - toOrderNumber(b.order);
    if (orderDiff !== 0) return orderDiff;

    const sourceDiff = (a._sourceIndex || 0) - (b._sourceIndex || 0);
    if (sourceDiff !== 0) return sourceDiff;

    return String(a.id).localeCompare(String(b.id));
  }

  function validateKaihenDefinitions(definitions) {
    LifeSim.utils.validateRecordMap(
      definitions,
      (kaihen, key) => {
        const label = `kaihen.${key}`;

        if (typeof kaihen.id !== "string" || kaihen.id.length === 0) {
          throw new Error(`[LifeSim_KaihenManager] invalid schema: ${label}.id must be string`);
        }
        if (kaihen.id !== key) {
          throw new Error(`[LifeSim_KaihenManager] invalid schema: ${label}.id must match key`);
        }
        if (typeof kaihen.name !== "string" || kaihen.name.length === 0) {
          throw new Error(`[LifeSim_KaihenManager] invalid schema: ${label}.name must be string`);
        }
        if (typeof kaihen.description !== "string") {
          throw new Error(`[LifeSim_KaihenManager] invalid schema: ${label}.description must be string`);
        }
        if (typeof kaihen.cost !== "number" || Number.isNaN(kaihen.cost)) {
          throw new Error(`[LifeSim_KaihenManager] invalid schema: ${label}.cost must be number`);
        }
        if (!Array.isArray(kaihen.requires) || !kaihen.requires.every(req => typeof req === "string" && req.length > 0)) {
          throw new Error(`[LifeSim_KaihenManager] invalid schema: ${label}.requires must be string array`);
        }
        if (typeof kaihen.category !== "string" || kaihen.category.length === 0) {
          throw new Error(`[LifeSim_KaihenManager] invalid schema: ${label}.category must be string`);
        }
        if (kaihen.order !== undefined && (typeof kaihen.order !== "number" || !Number.isFinite(kaihen.order))) {
          throw new Error(`[LifeSim_KaihenManager] invalid schema: ${label}.order must be finite number`);
        }
        if (kaihen.alphaAvailable !== undefined && typeof kaihen.alphaAvailable !== "boolean") {
          throw new Error(`[LifeSim_KaihenManager] invalid schema: ${label}.alphaAvailable must be boolean`);
        }
        if (kaihen.trialAvailable !== undefined && typeof kaihen.trialAvailable !== "boolean") {
          throw new Error(`[LifeSim_KaihenManager] invalid schema: ${label}.trialAvailable must be boolean`);
        }
        if (kaihen.uiRewardOverride !== undefined) {
          const override = kaihen.uiRewardOverride;
          if (!override || typeof override !== "object" || Array.isArray(override)) {
            throw new Error(`[LifeSim_KaihenManager] invalid schema: ${label}.uiRewardOverride must be object`);
          }

          const numberFields = [
            "kaihenPt",
            "favorability",
            "conditionalKaihenPt",
            "conditionalFavorability",
          ];

          numberFields.forEach(field => {
            if (override[field] === undefined) return;
            if (typeof override[field] !== "number" || Number.isNaN(override[field])) {
              throw new Error(`[LifeSim_KaihenManager] invalid schema: ${label}.uiRewardOverride.${field} must be number`);
            }
          });

          if (override.note !== undefined && typeof override.note !== "string") {
            throw new Error(`[LifeSim_KaihenManager] invalid schema: ${label}.uiRewardOverride.note must be string`);
          }

          if (override.notes !== undefined) {
            if (!Array.isArray(override.notes)
              || !override.notes.every(note => typeof note === "string")) {
              throw new Error(`[LifeSim_KaihenManager] invalid schema: ${label}.uiRewardOverride.notes must be string array`);
            }
          }

          if (override.hideEffectText !== undefined
            && typeof override.hideEffectText !== "boolean") {
            throw new Error(`[LifeSim_KaihenManager] invalid schema: ${label}.uiRewardOverride.hideEffectText must be boolean`);
          }
        }
      },
      "LifeSim_KaihenManager",
      "kaihen"
    );
  }

  // --------------------------------------------------
  // 常識改変定義
  // --------------------------------------------------
  const KaihenDefinitions = LifeSim.utils.loadJsonSync(KAIHEN_DATA_PATH, "LifeSim_KaihenManager");
  validateKaihenDefinitions(KaihenDefinitions);
  const OrderedKaihenDefinitions = Object.values(KaihenDefinitions)
    .map((kaihen, index) => ({
      ...kaihen,
      _sourceIndex: index,
    }))
    .sort(sortKaihenByOrder)
    .map(({ _sourceIndex, ...kaihen }) => kaihen);

  // --------------------------------------------------
  // KaihenManager module
  // --------------------------------------------------
  const KaihenManager = {

    // 取得済み改変
    _unlocked: new Set(),

    // 日次取得制限
    _dailyUnlockCount: 0,
    _maxDailyUnlocks: 2,

    // -----------------------------
    // 初期化
    // -----------------------------
    init() {
      this._unlocked.clear();
      this._dailyUnlockCount = 0;
      LifeSim.utils.log("KaihenManager initialized");
    },

    // -----------------------------
    // 定義取得
    // -----------------------------
    get(kaihenId) {
      return KaihenDefinitions[kaihenId];
    },

    // -----------------------------
    // 全定義取得
    // -----------------------------
    getAll() {
      return OrderedKaihenDefinitions.slice();
    },

    // -----------------------------
    // カテゴリ別取得
    // -----------------------------
    getByCategory(category) {
      return this.getAll()
        .filter(k => k.category === category);
    },

    // -----------------------------
    // 取得済みか
    // -----------------------------
    isUnlocked(kaihenId) {
      return this._unlocked.has(kaihenId);
    },

    // -----------------------------
    // 取得可能か判定
    // -----------------------------
    canUnlock(kaihenId) {
      const kaihen = KaihenDefinitions[kaihenId];
      if (!kaihen) return false;

      // α版では、明示的に許可された改変のみ取得可能
      if (this.isAlphaLocked(kaihenId)) return false;

      // 体験版では、明示的に許可された改変のみ取得可能
      if (this.isTrialLocked(kaihenId)) return false;

      // 既に取得済み
      if (this.isUnlocked(kaihenId)) return false;

      // 日次取得上限チェック
      if (this._dailyUnlockCount >= this._maxDailyUnlocks) return false;

      // 前提条件チェック
      const requirementsMet = kaihen.requires.every(reqId => 
        this.isUnlocked(reqId)
      );
      if (!requirementsMet) return false;

      // コスト支払い可能か
      const canAfford = Stats.get("kaihenPt") >= kaihen.cost;
      if (!canAfford) return false;

      return true;
    },

    // -----------------------------
    // 取得処理
    // -----------------------------
    unlock(kaihenId) {
      if (!this.canUnlock(kaihenId)) {
        LifeSim.utils.log("Cannot unlock kaihen:", kaihenId);
        return false;
      }

      const kaihen = KaihenDefinitions[kaihenId];

      // コスト消費
      Stats.apply({ kaihenPt: -kaihen.cost });

      // 取得
      this._unlocked.add(kaihenId);
      this._dailyUnlockCount++;
      this.checkAndUnlockKaihenAchievements();

      LifeSim.utils.log("Unlocked kaihen:", kaihenId);
      
      // UI更新
      LifeSim.ui.emit("kaihenUnlocked", kaihenId);
      LifeSim.ui.emit("statsChanged");

      return true;
    },

    // -----------------------------
    // 実績判定
    // -----------------------------
    checkAndUnlockKaihenAchievements() {
      const unlockedCount = this._unlocked.size;
      const totalCount = this.getAll().length;

      KAIHEN_COUNT_ACHIEVEMENTS.forEach(({ threshold, key }) => {
        if (unlockedCount >= threshold) {
          unlockAchievement(key);
        }
      });

      if (totalCount > 0 && unlockedCount >= totalCount) {
        unlockAchievement("kaihenall");
      }
    },

    // -----------------------------
    // 取得可能な改変一覧
    // -----------------------------
    listAvailable() {
      return this.getAll()
        .filter(kaihen => this.canUnlock(kaihen.id))
        .map(kaihen => ({
          ...kaihen,
          canAfford: Stats.get("kaihenPt") >= kaihen.cost,
        }));
    },

    // -----------------------------
    // 日次取得制限
    // -----------------------------
    resetDailyCount() {
      this._dailyUnlockCount = 0;
    },

    getDailyUnlockCount() {
      return this._dailyUnlockCount;
    },

    getMaxDailyUnlocks() {
      return this._maxDailyUnlocks;
    },

    getRemainingDailyUnlocks() {
      return Math.max(0, this._maxDailyUnlocks - this._dailyUnlockCount);
    },

    hasReachedDailyLimit() {
      return this._dailyUnlockCount >= this._maxDailyUnlocks;
    },

    // -----------------------------
    // 前提条件のみ判定（PT・日次制限を含まない）
    // -----------------------------
    areRequirementsMet(kaihenId) {
      const kaihen = KaihenDefinitions[kaihenId];
      if (!kaihen) return false;
      return kaihen.requires.every(reqId => this.isUnlocked(reqId));
    },

    // -----------------------------
    // α版で取得不可か
    // -----------------------------
    isAlphaLocked(kaihenId) {
      const kaihen = KaihenDefinitions[kaihenId];
      if (!kaihen) return true;
      if (!LifeSim.flags.isAlphaBuild) return false;
      return kaihen.alphaAvailable !== true;
    },

    // -----------------------------
    // 体験版で取得不可か
    // -----------------------------
    isTrialLocked(kaihenId) {
      const kaihen = KaihenDefinitions[kaihenId];
      if (!kaihen) return true;
      if (!LifeSim.flags.isTrialBuild) return false;
      return kaihen.trialAvailable !== true;
    },

    // -----------------------------
    // 取得済み改変一覧
    // -----------------------------
    listUnlocked() {
      return this.getAll().filter(k => this._unlocked.has(k.id));
    },

    // -----------------------------
    // セーブ/ロード用データ
    // -----------------------------
    getSaveData() {
      return {
        unlocked: Array.from(this._unlocked),
        dailyUnlockCount: this._dailyUnlockCount,
      };
    },

    loadSaveData(data) {
      if (!data) {
        this.init();
        return;
      }

      this._unlocked = new Set(data.unlocked || []);
      this._dailyUnlockCount = data.dailyUnlockCount || 0;
      this.checkAndUnlockKaihenAchievements();
      LifeSim.utils.log("KaihenManager loaded from save");
    },
  };

  // --------------------------------------------------
  // Register
  // --------------------------------------------------
  LifeSim.register("KaihenManager", KaihenManager);

  // --------------------------------------------------
  // セーブ/ロード対応
  // --------------------------------------------------
  const _DataManager_makeSaveContents = DataManager.makeSaveContents;
  DataManager.makeSaveContents = function() {
    const contents = _DataManager_makeSaveContents.call(this);
    contents.lifesimKaihen = KaihenManager.getSaveData();
    return contents;
  };

  const _DataManager_extractSaveContents = DataManager.extractSaveContents;
  DataManager.extractSaveContents = function(contents) {
    _DataManager_extractSaveContents.call(this, contents);
    KaihenManager.loadSaveData(contents.lifesimKaihen);
  };

  PluginManager.registerCommand(pluginName, "GetKaihenUnlocked", args => {
    const kaihenId = String(args.KaihenId || "").trim();
    const switchId = Number(args.SwitchID) || 1;
    const isUnlocked = kaihenId.length > 0 && KaihenManager.isUnlocked(kaihenId);
    $gameSwitches.setValue(switchId, isUnlocked);
  });

})();
