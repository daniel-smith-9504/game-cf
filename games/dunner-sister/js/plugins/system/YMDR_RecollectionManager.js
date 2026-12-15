/*:
 * @target MZ
 * @plugindesc 回想管理プラグイン
 * @author yumidora
 *
 * @command UnlockRecollection
 * @text 回想を解放
 * @desc 指定した回想IDを解放します。
 *
 * @arg recollectionId
 * @text 回想ID
 * @type string
 * @desc 解放する回想のID
 *
 * @command UnlockAllRecollections
 * @text 全回想を解放
 * @desc 登録済みの回想をすべて解放します。
 *
 * @help YMDR_RecollectionManager.js
 *
 * このプラグインは回想（シーン回想）の管理機能を提供する。
 * 
 * 回想の登録:
 *   RecollectionManager.register(recollectionId, data)
 * 
 * 回想の解放:
 *   RecollectionManager.unlock(recollectionId)
 * 
 * 回想のロック状態確認:
 *   RecollectionManager.isUnlocked(recollectionId)
 * 
 * 回想の実行:
 *   RecollectionManager.play(recollectionId)
 *
 */

(() => {
  'use strict';

  const pluginName = "YMDR_RecollectionManager";
  const GLOBAL_CONFIG_KEY = "lifesimRecollection";

  // --------------------------------------------------
  // Dependency check
  // --------------------------------------------------
  if (!window.LifeSim || !LifeSim.flags.coreReady) {
    throw new Error("LifeSim_Core is required for YMDR_RecollectionManager");
  }

  // --------------------------------------------------
  // RecollectionManager
  // --------------------------------------------------
  const RecollectionManager = {
    _recollections: {},      // 回想データの定義
    _unlockedList: new Set(), // 解放済み回想IDのSet

    /**
     * 回想を登録
     * @param {string} recollectionId - 回想ID
     * @param {object} data - 回想データ
     *   {
     *     title: string,          // 回想のタイトル
     *     description: string,    // 回想の説明
    *     unlockHint: string,     // 取得方法のヒント（未解放時ヘルプ用）
     *     commonEventId: number,  // 実行するコモンイベントID
     *     thumbnailImage: string, // サムネイル画像（オプション）
    *     recollectionType: string, // 回想の表示種別（hEvent / subHEvent）
    *     showInTrialBuild: boolean, // 体験版で表示するか
     *     category: string,       // カテゴリ（オプション）
     *   }
     */
    register(recollectionId, data) {
      if (!recollectionId || typeof recollectionId !== "string") {
        console.error("[RecollectionManager] Invalid recollectionId:", recollectionId);
        return;
      }

      this._recollections[recollectionId] = {
        id: recollectionId,
        title: data.title || "未命名",
        description: data.description || "",
        unlockHint: data.unlockHint || "",
        commonEventId: data.commonEventId || 0,
        thumbnailImage: data.thumbnailImage || "",
        recollectionType: data.recollectionType || "hEvent",
        showInTrialBuild: !!data.showInTrialBuild,
        category: data.category || "default",
      };

      console.log(`[RecollectionManager] Registered: ${recollectionId}`);
    },

    /**
     * 回想を解放（閲覧可能にする）
     * @param {string} recollectionId - 回想ID
     */
    unlock(recollectionId) {
      if (!this._recollections[recollectionId]) {
        console.warn(`[RecollectionManager] Unknown recollection: ${recollectionId}`);
        return;
      }

      if (this._unlockedList.has(recollectionId)) {
        return;
      }

      this._unlockedList.add(recollectionId);
      console.log(`[RecollectionManager] Unlocked: ${recollectionId}`);
      this.saveGlobalData();
    },

    /**
     * 回想が解放されているか確認
     * @param {string} recollectionId - 回想ID
     * @returns {boolean}
     */
    isUnlocked(recollectionId) {
      return this._unlockedList.has(recollectionId);
    },

    /**
     * 全ての回想データを取得
     * @returns {object[]}
     */
    getAllRecollections() {
      return Object.values(this._recollections);
    },

    /**
     * 解放済みの回想データを取得
     * @returns {object[]}
     */
    getUnlockedRecollections() {
      return this.getAllRecollections().filter(rec => this.isUnlocked(rec.id));
    },

    /**
     * カテゴリ別に回想を取得
     * @param {string} category - カテゴリ名
     * @returns {object[]}
     */
    getRecollectionsByCategory(category) {
      return this.getAllRecollections().filter(rec => rec.category === category);
    },

    /**
     * 回想を再生
     * @param {string} recollectionId - 回想ID
     */
    play(recollectionId) {
      const recollection = this._recollections[recollectionId];
      
      if (!recollection) {
        console.error(`[RecollectionManager] Unknown recollection: ${recollectionId}`);
        return false;
      }

      if (!this.isUnlocked(recollectionId)) {
        console.warn(`[RecollectionManager] Recollection not unlocked: ${recollectionId}`);
        return false;
      }

      const commonEventId = recollection.commonEventId;
      if (commonEventId > 0) {
        console.log(`[RecollectionManager] Playing recollection: ${recollectionId}`);
        const StoryScene = LifeSim.require("StoryScene");
        if (StoryScene) {
          StoryScene.start(commonEventId);
          return true;
        } else {
          console.error("[RecollectionManager] StoryScene not available");
          return false;
        }
      }

      return false;
    },

    /**
     * セーブデータへの保存用オブジェクトを取得
     * @returns {object}
     */
    makeSaveContents() {
      return {
        unlockedList: Array.from(this._unlockedList),
      };
    },

    /**
     * セーブデータから復元
     * @param {object} contents - セーブデータ
     */
    extractSaveContents(contents) {
      if (contents && contents.unlockedList) {
        this._unlockedList = new Set(contents.unlockedList);
      } else {
        this._unlockedList = new Set();
      }
    },

    /**
     * 解放済み回想IDリストをマージ
     * @param {string[]} unlockedList - 解放済み回想ID
     * @returns {boolean}
     */
    mergeUnlockedList(unlockedList) {
      if (!Array.isArray(unlockedList)) {
        return false;
      }

      let changed = false;
      unlockedList.forEach(id => {
        if (typeof id === "string" && id && !this._unlockedList.has(id)) {
          this._unlockedList.add(id);
          changed = true;
        }
      });
      return changed;
    },

    /**
     * グローバル保存用データを作成
     * @returns {object}
     */
    makeGlobalData() {
      return this.makeSaveContents();
    },

    /**
     * グローバル保存データを適用
     * @param {object} data - グローバル保存データ
     */
    applyGlobalData(data) {
      this.extractSaveContents(data);
    },

    /**
     * グローバル保存を実行
     */
    saveGlobalData() {
      if (ConfigManager && typeof ConfigManager.save === "function") {
        ConfigManager.save();
      }
    },

    /**
     * 初期化
     */
    init() {
      this._unlockedList.clear();
      console.log("[RecollectionManager] Initialized");
    },

    /**
     * デバッグ用：全ての回想を解放
     */
    unlockAll() {
      let changed = false;
      Object.keys(this._recollections).forEach(id => {
        if (!this._unlockedList.has(id)) {
          this._unlockedList.add(id);
          changed = true;
        }
      });

      if (changed) {
        this.saveGlobalData();
      }
      console.log("[RecollectionManager] All recollections unlocked");
    },

    /**
     * デバッグ用：回想の解放状態を全てリセット
     * @returns {number} リセットした回想数
     */
    resetUnlocks() {
      const resetCount = this._unlockedList.size;
      this._unlockedList.clear();
      this.saveGlobalData();
      console.log(`[RecollectionManager] Recollection unlocks reset: ${resetCount}`);
      return resetCount;
    },
  };

  PluginManager.registerCommand(pluginName, "UnlockRecollection", args => {
    const recollectionId = String(args.recollectionId || "").trim();
    if (!recollectionId) {
      console.warn("[RecollectionManager] UnlockRecollection requires recollectionId");
      return;
    }

    RecollectionManager.unlock(recollectionId);
  });

  PluginManager.registerCommand(pluginName, "UnlockAllRecollections", () => {
    RecollectionManager.unlockAll();
  });

  // --------------------------------------------------
  // Config hooks (global persistence)
  // --------------------------------------------------
  const _ConfigManager_makeData = ConfigManager.makeData;
  ConfigManager.makeData = function() {
    const config = _ConfigManager_makeData.call(this);
    config[GLOBAL_CONFIG_KEY] = RecollectionManager.makeGlobalData();
    return config;
  };

  const _ConfigManager_applyData = ConfigManager.applyData;
  ConfigManager.applyData = function(config) {
    _ConfigManager_applyData.call(this, config);
    const globalData = config ? config[GLOBAL_CONFIG_KEY] : null;
    RecollectionManager.applyGlobalData(globalData);
  };

  // --------------------------------------------------
  // Save/Load hook (migration from old save data)
  // --------------------------------------------------
  const _DataManager_extractSaveContents = DataManager.extractSaveContents;
  DataManager.extractSaveContents = function(contents) {
    _DataManager_extractSaveContents.call(this, contents);
    if (contents && contents.recollection && Array.isArray(contents.recollection.unlockedList)) {
      const changed = RecollectionManager.mergeUnlockedList(contents.recollection.unlockedList);
      if (changed) {
        RecollectionManager.saveGlobalData();
      }
    }
  };

  // --------------------------------------------------
  // Register to LifeSim
  // --------------------------------------------------
  LifeSim.register("RecollectionManager", RecollectionManager);
  window.RecollectionManager = RecollectionManager;

})();
