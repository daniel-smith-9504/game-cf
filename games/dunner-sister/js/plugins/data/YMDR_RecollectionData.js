/*:
 * @target MZ
 * @plugindesc 回想データ定義サンプル
 * @author yumidora
 *
 * @help YMDR_RecollectionData.js
 *
 * このプラグインは回想データの定義例を提供する。
 * 
 * 実際のゲームに合わせて回想データを追加してください。
 *
 */

(() => {
  'use strict';

  // --------------------------------------------------
  // Dependency check
  // --------------------------------------------------
  if (!window.LifeSim || !LifeSim.flags.coreReady) {
    throw new Error("LifeSim_Core is required for YMDR_RecollectionData");
  }

  const RecollectionManager = LifeSim.require("RecollectionManager");
  const RECOLLECTION_DATA_PATH = "dataEx/LifeSimRecollections.json";

  function validateRecollectionDefinitions(definitions) {
    LifeSim.utils.validateRecordMap(
      definitions,
      (definition, key) => {
        const label = `recollections.${key}`;

        if (definition.title !== undefined && typeof definition.title !== "string") {
          throw new Error(`[LifeSim_RecollectionData] invalid schema: ${label}.title must be string`);
        }
        if (definition.description !== undefined && typeof definition.description !== "string") {
          throw new Error(`[LifeSim_RecollectionData] invalid schema: ${label}.description must be string`);
        }
        if (definition.commonEventId !== undefined && !Number.isInteger(definition.commonEventId)) {
          throw new Error(`[LifeSim_RecollectionData] invalid schema: ${label}.commonEventId must be integer`);
        }
        if (definition.thumbnailImage !== undefined && typeof definition.thumbnailImage !== "string") {
          throw new Error(`[LifeSim_RecollectionData] invalid schema: ${label}.thumbnailImage must be string`);
        }
        if (definition.recollectionType !== undefined) {
          if (typeof definition.recollectionType !== "string") {
            throw new Error(`[LifeSim_RecollectionData] invalid schema: ${label}.recollectionType must be string`);
          }
          if (definition.recollectionType !== "hEvent" && definition.recollectionType !== "subHEvent") {
            throw new Error(`[LifeSim_RecollectionData] invalid schema: ${label}.recollectionType must be 'hEvent' or 'subHEvent'`);
          }
        }
        if (definition.showInTrialBuild !== undefined && typeof definition.showInTrialBuild !== "boolean") {
          throw new Error(`[LifeSim_RecollectionData] invalid schema: ${label}.showInTrialBuild must be boolean`);
        }
        if (definition.category !== undefined && typeof definition.category !== "string") {
          throw new Error(`[LifeSim_RecollectionData] invalid schema: ${label}.category must be string`);
        }
        if (definition.unlockHint !== undefined && typeof definition.unlockHint !== "string") {
          throw new Error(`[LifeSim_RecollectionData] invalid schema: ${label}.unlockHint must be string`);
        }
      },
      "LifeSim_RecollectionData",
      "recollections"
    );
  }

  // --------------------------------------------------
  // 回想データの登録
  // --------------------------------------------------
  const recollectionDefinitions = LifeSim.utils.loadJsonSync(RECOLLECTION_DATA_PATH, "LifeSim_RecollectionData");
  validateRecollectionDefinitions(recollectionDefinitions);

  Object.entries(recollectionDefinitions).forEach(([recollectionId, data]) => {
    RecollectionManager.register(recollectionId, data);
  });

  // --------------------------------------------------
  // デバッグ用：ゲーム開始時に一部を解放
  // --------------------------------------------------
  const _Scene_Boot_start = Scene_Boot.prototype.start;
  Scene_Boot.prototype.start = function() {
    _Scene_Boot_start.call(this);
    
    // // デバッグモードの場合は全て解放（後で使うかもしれないのでコメントアウトして残している）
    // if ($gameTemp.isPlaytest()) {
    //   console.log("[RecollectionData] Debug mode: unlocking sample recollections");
    //   RecollectionManager.unlock("morning_greeting");
    //   RecollectionManager.unlock("lunch_scene");
    //   RecollectionManager.unlock("night_talk");
    //   // 特別イベントは通常は非公開
    //   // RecollectionManager.unlock("special_event_1");
    // }
  };

  // --------------------------------------------------
  // プラグインコマンド風のヘルパー関数
  // --------------------------------------------------
  
  /**
   * 回想を解放するヘルパー関数
   * イベントコマンド「スクリプト」から呼び出し可能
   * 
   * 使用例: unlockRecollection("morning_greeting");
   */
  window.unlockRecollection = function(recollectionId) {
    const RecollectionManager = LifeSim.require("RecollectionManager");
    if (RecollectionManager) {
      RecollectionManager.unlock(recollectionId);
      console.log(`[RecollectionData] Unlocked: ${recollectionId}`);
    }
  };

  /**
   * コンソールから回想の解放状態を全てリセットするデバッグ用関数
   * 使用例: resetRecollections();
   */
  window.resetRecollections = function() {
    const RecollectionManager = LifeSim.require("RecollectionManager");
    if (!RecollectionManager || typeof RecollectionManager.resetUnlocks !== "function") {
      console.error("[RecollectionData] RecollectionManager.resetUnlocks is not available");
      return 0;
    }

    return RecollectionManager.resetUnlocks();
  };

  /**
   * 回想シーンを開くヘルパー関数
   * イベントコマンド「スクリプト」から呼び出し可能
   * 
   * 使用例: openRecollectionScene();
   */
  window.openRecollectionScene = function() {
    const RecollectionScene = LifeSim.require("RecollectionScene");
    if (RecollectionScene) {
      RecollectionScene.open();
    }
  };

  console.log("[RecollectionData] Loaded sample recollection data");

})();
