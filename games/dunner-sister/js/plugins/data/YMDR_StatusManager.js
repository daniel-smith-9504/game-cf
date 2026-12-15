/*:
 * @target MZ
 * @plugindesc ステータス管理プラグイン
 * @author yumidora
 *
 * @help YMDR_StatusManager.js
 *
 * このプラグインはプレイヤーのステータス管理を担当する。
 *
 * @command GetFavorability
 * @text 好感度取得
 * @desc 現在のfavorabilityを取得して指定した変数に代入します。
 *
 * @arg VariableID
 * @text 代入先変数
 * @desc 現在のfavorabilityを代入する変数ID
 * @type variable
 * @default 1
 *
 */

(() => {
  'use strict';

  // --------------------------------------------------
  // Dependency check
  // --------------------------------------------------
  if (!window.LifeSim || !LifeSim.flags.coreReady) {
    throw new Error("LifeSim_Core is required for LifeSim_Stats");
  }

  // --------------------------------------------------
  // Stats module
  // --------------------------------------------------
  const Stats = {

    _favorabilityAchievements: [
      { threshold: 20, key: "favorability20" },
      { threshold: 50, key: "favorability50" },
      { threshold: 80, key: "favorability80" },
      { threshold: 100, key: "favorability100" },
    ],

    _data: {},
    _limits: {},
    _initial: {},
    _initialLimits: {},

    // -----------------------------
    // 定義
    // -----------------------------
    define(key, initial, min = 0, max = Infinity) {
      this._data[key] = initial;
      this._initial[key] = initial;
      this._limits[key] = { min, max };
      this._initialLimits[key] = { min, max };
    },

    // -----------------------------
    // 初期化（DayFlow.start から呼ぶ）
    // -----------------------------
    init() {
      Object.keys(this._initial).forEach(key => {
        this._data[key] = this._initial[key];

        const initialLimit = this._initialLimits[key];
        const currentLimit = this._limits[key];
        if (initialLimit && currentLimit) {
          currentLimit.min = initialLimit.min;
          currentLimit.max = initialLimit.max;
        }
      });
    },

    // -----------------------------
    // 取得
    // -----------------------------
    get(key) {
      if (!(key in this._data)) {
        throw new Error(`[LifeSim_Stats] Unknown stat: ${key}`);
      }
      return this._data[key];
    },

    // -----------------------------
    // 支払い可能か
    // -----------------------------
    canPay(cost) {
      return Object.entries(cost).every(([key, value]) => {
        return this.get(key) >= value;
      });
    },

    // -----------------------------
    // 適用
    // -----------------------------
    apply(delta) {
      Object.entries(delta).forEach(([key, value]) => {
        if (!(key in this._data)) {
          throw new Error(`[LifeSim_Stats] Unknown stat: ${key}`);
        }

        const limit = this._limits[key];
        let next = this._data[key] + value;

        if (limit) {
          next = Math.max(limit.min, Math.min(limit.max, next));
        }

        this._data[key] = next;

        if (key === "favorability") {
          this.unlockFavorabilityAchievements(next);
        }
      });
    },

    unlockFavorabilityAchievements(favorability) {
      if (typeof favorability !== "number" || Number.isNaN(favorability)) {
        return;
      }

      if (typeof Torigoya === "undefined" || !Torigoya.Achievement2 || !Torigoya.Achievement2.Manager) {
        return;
      }

      this._favorabilityAchievements.forEach(({ threshold, key }) => {
        if (favorability >= threshold) {
          Torigoya.Achievement2.Manager.unlock(key);
        }
      });
    },

    // -----------------------------
    // 最大値取得
    // -----------------------------
    max(key) {
      const limit = this._limits?.[key];
      if (!limit) {
        throw new Error(`[LifeSim_Stats] Unknown stat: ${key}`);
      }
      return limit.max;
    },

    // -----------------------------
    // 最大値変更
    // -----------------------------
    addMax(key, deltaMax) {
      const limit = this._limits?.[key];
      if (!limit) {
        throw new Error(`[LifeSim_Stats] Unknown stat: ${key}`);
      }
      if (typeof deltaMax !== "number" || Number.isNaN(deltaMax)) {
        throw new Error(`[LifeSim_Stats] Invalid max delta: ${deltaMax}`);
      }

      limit.max += deltaMax;
      if (limit.max < limit.min) {
        limit.max = limit.min;
      }

      if (this._data[key] > limit.max) {
        this._data[key] = limit.max;
      }
    },

    // -----------------------------
    // 最小値取得
    // -----------------------------
    min(key) {
      const limit = this._limits?.[key];
      if (!limit) {
        throw new Error(`[LifeSim_Stats] Unknown stat: ${key}`);
      }
      return limit.min;
    },

    // -----------------------------
    // セーブ/ロード用データ
    // -----------------------------
    getSaveData() {
      const limits = {};
      Object.keys(this._limits).forEach(key => {
        const limit = this._limits[key];
        if (!limit) return;
        limits[key] = {
          min: Number(limit.min),
          max: Number(limit.max),
        };
      });

      return {
        data: { ...this._data },
        limits,
      };
    },

    loadSaveData(saveData) {
      if (!saveData || typeof saveData !== "object") {
        this.init();
        return;
      }

      const savedData = saveData.data;
      if (!savedData || typeof savedData !== "object") {
        this.init();
        return;
      }

      const savedLimits = saveData.limits;
      if (savedLimits && typeof savedLimits === "object") {
        Object.keys(this._limits).forEach(key => {
          const currentLimit = this._limits[key];
          const loadedLimit = savedLimits[key];
          if (!currentLimit || !loadedLimit || typeof loadedLimit !== "object") {
            return;
          }

          const min = typeof loadedLimit.min === "number" && !Number.isNaN(loadedLimit.min)
            ? loadedLimit.min
            : currentLimit.min;
          const max = typeof loadedLimit.max === "number" && !Number.isNaN(loadedLimit.max)
            ? loadedLimit.max
            : currentLimit.max;

          currentLimit.min = Math.min(min, max);
          currentLimit.max = Math.max(min, max);
        });
      }

      Object.keys(this._initial).forEach(key => {
        const limit = this._limits[key];
        const rawValue = savedData[key];
        const fallback = this._initial[key];
        const nextValue = typeof rawValue === "number" && !Number.isNaN(rawValue)
          ? rawValue
          : fallback;

        this._data[key] = Math.max(limit.min, Math.min(limit.max, nextValue));
      });
    },
  };

  // --------------------------------------------------
  // Register
  // --------------------------------------------------
  LifeSim.register("Stats", Stats);

  // --------------------------------------------------
  // セーブ/ロード対応
  // --------------------------------------------------
  PluginManager.registerCommand("YMDR_StatusManager", "GetFavorability", args => {
    const variableId = Number(args.VariableID) || 1;
    $gameVariables.setValue(variableId, Stats.get("favorability"));
  });

  const _DataManager_makeSaveContents = DataManager.makeSaveContents;
  DataManager.makeSaveContents = function() {
    const contents = _DataManager_makeSaveContents.call(this);
    contents.lifesimStats = Stats.getSaveData();
    return contents;
  };

  const _DataManager_extractSaveContents = DataManager.extractSaveContents;
  DataManager.extractSaveContents = function(contents) {
    _DataManager_extractSaveContents.call(this, contents);
    Stats.loadSaveData(contents ? contents.lifesimStats : null);
  };

})();

