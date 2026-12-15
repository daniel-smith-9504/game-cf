/*:
 * @target MZ
 * @plugindesc 起動順制御プラグイン
 * @author yumidora
 *
 * @help YMDR_Boot.js
 *
 * 起動順制御を担当する。
 *
 */

(() => {
  'use strict';

  // --------------------------------------------------
  // Dependency check
  // --------------------------------------------------
  if (!window.LifeSim || !LifeSim.flags.coreReady) {
    throw new Error("LifeSim_Core is required for LifeSim_Boot");
  }

  const DayFlow = LifeSim.require("DayFlow");
  const BgmManager = LifeSim.require("BgmManager");
  const StoryScene = LifeSim.require("StoryScene");
  const Time = LifeSim.require("Time");

  const NEW_GAME_INTRO_DATA_PATH = "dataEx/LifeSimNewGameIntroEvent.json";

  function loadNewGameIntroDefinition() {
    const definition = LifeSim.utils.loadJsonSync(NEW_GAME_INTRO_DATA_PATH, "LifeSim_Boot");

    if (!definition || typeof definition !== "object" || Array.isArray(definition)) {
      throw new Error("[LifeSim_Boot] invalid schema: newGameIntro must be object");
    }

    if (definition.enabled !== undefined && typeof definition.enabled !== "boolean") {
      throw new Error("[LifeSim_Boot] invalid schema: newGameIntro.enabled must be boolean");
    }

    if (!Number.isInteger(definition.commonEventId) || definition.commonEventId <= 0) {
      throw new Error("[LifeSim_Boot] invalid schema: newGameIntro.commonEventId must be positive integer");
    }

    return {
      enabled: definition.enabled !== false,
      commonEventId: definition.commonEventId,
    };
  }

  const NEW_GAME_INTRO = loadNewGameIntroDefinition();

  function shouldPlayNewGameIntro() {
    if (!NEW_GAME_INTRO.enabled) return false;
    if (!$gameTemp || !$gameSystem) return false;
    if (!$gameTemp._lifeSimPendingNewGameIntro) return false;
    if ($gameSystem._lifeSimNewGameIntroPlayed) return false;
    return true;
  }

  function startNewGameIntro(returnToMapAfterEnd = false) {
    if (!$gameTemp || !$gameSystem) return;

    $gameTemp._lifeSimPendingNewGameIntro = false;
    $gameSystem._lifeSimNewGameIntroPlayed = true;

    if (returnToMapAfterEnd) {
      $gameTemp._lifeSimReturnToMapAfterIntro = true;
    }

    StoryScene.start(NEW_GAME_INTRO.commonEventId);
  }

  function restoreLifeSimActionUiAfterStoryReturn(scene) {
    if (!scene || SceneManager._scene !== scene) return;

    // 日替わり演出中はUIを表示しない仕様のため、復元を抑止する。
    if (scene._lifeSimMorningTransitionPlaying) return;

    const isTutorialScene = !!(
      window.Scene_LifeSimTutorial
      && scene instanceof window.Scene_LifeSimTutorial
    );
    if (isTutorialScene) return;

    if (!DayFlow || DayFlow._inNightSequence) return;
    if (!scene._lifeSimActionWindow || typeof scene.openLifeSimAction !== "function") return;

    scene.openLifeSimAction();
  }

  const _DataManager_setupNewGame = DataManager.setupNewGame;
  DataManager.setupNewGame = function() {
    // タイトル復帰後のニューゲームでも前プレイ状態を残さない。
    if (DayFlow && typeof DayFlow.stop === "function") {
      DayFlow.stop();
    }

    _DataManager_setupNewGame.call(this);
    if ($gameTemp) {
      $gameTemp._lifeSimPendingNewGameIntro = true;
      $gameTemp._lifeSimReturnToMapAfterIntro = false;
    }
    if ($gameSystem) {
      $gameSystem._lifeSimNewGameIntroPlayed = false;
    }
  };

  Scene_Title.prototype.commandNewGame = function() {
    DataManager.setupNewGame();
    this._commandWindow.close();
    this.fadeOutAll();

    if (shouldPlayNewGameIntro()) {
      startNewGameIntro(true);
      return;
    }

    SceneManager.goto(Scene_Map);
  };

  const _SceneManager_pop = SceneManager.pop;
  SceneManager.pop = function() {
    if (
      $gameTemp &&
      $gameTemp._lifeSimReturnToMapAfterIntro &&
      this._scene instanceof Scene_Story
    ) {
      $gameTemp._lifeSimReturnToMapAfterIntro = false;
      this.clearStack();
      this.goto(Scene_Map);
      return;
    }

    _SceneManager_pop.call(this);
  };

  // --------------------------------------------------
  // Scene_Map.start hook
  // --------------------------------------------------
  const _Scene_Map_start = Scene_Map.prototype.start;
  Scene_Map.prototype.start = function() {
    if (shouldPlayNewGameIntro()) {
      startNewGameIntro();
      return;
    }

    _Scene_Map_start.call(this);

    if ($gameTemp && $gameTemp._lifeSimTutorialFollowupStarted) {
      $gameTemp._lifeSimTutorialFollowupStarted = false;
      return;
    }

    BgmManager.playDailySim();

    // ニューゲーム or 継続中判定は DayFlow 側に任せる
    if (!DayFlow.isActive()) {
      DayFlow.start();
    }

    const pendingStoryReturnHandler = StoryScene
      && typeof StoryScene.consumePendingReturnHandler === "function"
      ? StoryScene.consumePendingReturnHandler()
      : null;
    const handledStoryReturn = typeof pendingStoryReturnHandler === "function";
    if (handledStoryReturn) {
      this._lifeSimPendingStoryReturnHandler = pendingStoryReturnHandler;
    }

    // ステータスウィンドウを更新
    if (this._lifeSimStatusWindow) {
      this._lifeSimStatusWindow.refresh();
    }

    if (handledStoryReturn) {
      return;
    }

    const isTutorialScene = !!(
      window.Scene_LifeSimTutorial
      && this instanceof window.Scene_LifeSimTutorial
    );

    // 常識改変シーンから戻った後の処理
    if (!isTutorialScene && DayFlow._inNightSequence && Time.getSlot() === 2 && Time.getPhase() === 0) {
      DayFlow.onReturnFromKaihenSelect();

    // afterNightイベント（StoryScene）から戻った後の処理
    } else if (!isTutorialScene && DayFlow._inNightSequence && Time.getSlot() === 2 && Time.getPhase() === 1) {
      DayFlow.onReturnFromAfterNightEvent();

    // beforeSleepイベント（StoryScene）から戻った後の処理
    } else if (!isTutorialScene && DayFlow._inNightSequence && DayFlow._beforeSleepPending && Time.getSlot() === 2 && Time.getPhase() === 2) {
      DayFlow.onReturnFromBeforeSleepEvent();

    // nowSleepイベント（StoryScene）から戻った後の処理
    } else if (!isTutorialScene && DayFlow._inNightSequence && DayFlow._nowSleepPending && Time.getSlot() === 2 && Time.getPhase() === 2) {
      DayFlow.onReturnFromNowSleepEvent();
    }

    const resumedDeferredUi = !!(
      !isTutorialScene
      && DayFlow
      && typeof DayFlow.resumeDeferredUiOnMapStart === "function"
      && DayFlow.resumeDeferredUiOnMapStart(this)
    );

    // アクションウィンドウを開く（夜シーケンス中・保留UI再開済みは開かない）
    if (!isTutorialScene && !resumedDeferredUi && this._lifeSimActionWindow && !DayFlow._inNightSequence) {
      this.openLifeSimAction();
    }
  };

  const _Scene_Map_update = Scene_Map.prototype.update;
  Scene_Map.prototype.update = function() {
    _Scene_Map_update.call(this);

    const pendingStoryReturnHandler = this._lifeSimPendingStoryReturnHandler;
    if (typeof pendingStoryReturnHandler === "function") {
      this._lifeSimPendingStoryReturnHandler = null;
      pendingStoryReturnHandler(this);
      restoreLifeSimActionUiAfterStoryReturn(this);
    }
  };


  // --------------------------------------------------
  // Stats definitions
  // --------------------------------------------------
  const Stats = LifeSim.require("Stats");
  const lifeSimConfig = LifeSim.config || {};
  const defaultStats = lifeSimConfig.defaultStats || {};
  const statLimits = lifeSimConfig.statLimits || {};

  // ステータス定義（LifeSimConfig.json の設定を使用）
  Object.entries(defaultStats).forEach(([key, initialValue]) => {
    const limit = statLimits[key];
    const min = limit && typeof limit.min === "number" ? limit.min : 0;
    const max = limit && typeof limit.max === "number" ? limit.max : Infinity;
    Stats.define(key, initialValue, min, max);
  });

  // --------------------------------------------------
  // プレイヤー移動無効化
  // --------------------------------------------------
  Game_Player.prototype.canMove = function() {
    return false;
  };

  // スクロール無効化
  Game_Map.prototype.scrollDown = function() {};
  Game_Map.prototype.scrollUp   = function() {};
  Game_Map.prototype.scrollLeft = function() {};
  Game_Map.prototype.scrollRight= function() {};

})();

