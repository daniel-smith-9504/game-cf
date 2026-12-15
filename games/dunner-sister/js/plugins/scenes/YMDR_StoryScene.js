/*:
 * @target MZ
 * @plugindesc ストーリーシーン（イベントCG・セルフパート表示用）
 * @author yumidora
 *
 * @help YMDR_StoryScene.js
 *
 * このプラグインはイベントCGやセルフパートを表示するための
 * シンプルなシーンを提供します。
 * 
 * コモンイベント実行に特化しており、マップ移動などの
 * 不要な機能は含まれていません。
 *
 * 使い方:
 * SceneManager.push(Scene_Story);
 * SceneManager.prepareNextScene(commonEventId);
 * 
 * または：
 * LifeSim.StoryScene.start(commonEventId);
 */

(() => {
  'use strict';

  const STORY_RETURN_FADE_OUT_DURATION = 18;
  const STORY_RETURN_FADE_IN_DURATION = 12;
  const STORY_CHAIN_WAIT_FRAMES = 30;
  const STORY_CHAIN_FADE_OUT_DURATION = 12;
  const STORY_CHAIN_FADE_IN_DURATION = 12;
  let _pendingReturnHandler = null;

  //=============================================================================
  // Scene_Story
  //=============================================================================

  class Scene_Story extends Scene_Message {

    /**
     * 初期化
     */
    initialize() {
      super.initialize();
      this._interpreter = new Game_Interpreter();
      this._endingWithFade = false;
      this._queuedEntries = [];
      this._currentOnReturn = null;
      this._queueWaitFrames = 0;
      this._awaitingNextQueuedEvent = false;
      this._queueFadeOutStarted = false;
    }

    /**
     * 準備
     */
    prepare(commonEventId, options = {}) {
      this._queuedEntries = [];
      this._currentOnReturn = null;
      this._queueWaitFrames = 0;
      this._awaitingNextQueuedEvent = false;
      this._queueFadeOutStarted = false;
      this.enqueueStoryEvent(commonEventId, options);
    }

    /**
     * 作成
     */
    create() {
      super.create();
      this.createBackground();
      this.createPictureContainer();
      this.createWindowLayer();
      this.createAllWindows();
    }

    /**
     * 背景作成（黒背景）
     */
    createBackground() {
      this._backgroundSprite = new Sprite();
      this._backgroundSprite.bitmap = new Bitmap(Graphics.width, Graphics.height);
      this._backgroundSprite.bitmap.fillAll('#000000');
      this.addChild(this._backgroundSprite);
    }

    /**
     * ピクチャ表示レイヤー作成
     */
    createPictureContainer() {
      this._pictureContainer = new Sprite();
      this._pictureContainer.setFrame(0, 0, Graphics.width, Graphics.height);

      for (let i = 1; i <= $gameScreen.maxPictures(); i++) {
        this._pictureContainer.addChild(new Sprite_Picture(i));
      }

      this.addChild(this._pictureContainer);
    }

    /**
     * 開始
     */
    start() {
      super.start();
      this.startFadeIn(this.fadeSpeed(), false);
      this.startNextQueuedEvent();
    }

    /**
     * コモンイベント開始
     */
    enqueueStoryEvent(commonEventId, options = {}) {
      if (!Number.isInteger(commonEventId) || commonEventId <= 0) {
        return false;
      }

      const entry = {
        commonEventId,
        onReturn: typeof options.onReturn === "function" ? options.onReturn : null,
      };
      this._queuedEntries.push(entry);
      return true;
    }

    startNextQueuedEvent() {
      this._awaitingNextQueuedEvent = false;
      this._queueWaitFrames = 0;
      this._queueFadeOutStarted = false;
      while (this._queuedEntries.length > 0) {
        const entry = this._queuedEntries.shift();
        const commonEventId = entry.commonEventId;
        const commonEvent = $dataCommonEvents[commonEventId];

        if (!commonEvent) {
          console.warn("[Scene_Story] Common event not found:", commonEventId);
          continue;
        }

        this._commonEventId = commonEventId;
        this._currentOnReturn = entry.onReturn;
        this._interpreter.setup(commonEvent.list, 0);
        this._endingWithFade = false;
        console.log("[Scene_Story] Common event started:", commonEventId);
        return true;
      }

      this._currentOnReturn = null;
      return false;
    }

    /**
     * 更新
     */
    update() {
      super.update();
      $gameScreen.update();
      this.updateInterpreter();
      this.checkSceneEnd();
    }

    /**
     * インタープリタ更新
     */
    updateInterpreter() {
      this._interpreter.update();
    }

    /**
     * シーン終了チェック
     */
    checkSceneEnd() {
      if (!this._interpreter.isRunning() && !$gameMessage.isBusy()) {
        if (this._awaitingNextQueuedEvent) {
          if (!this._queueFadeOutStarted) {
            this._queueFadeOutStarted = true;
            this.startFadeOut(STORY_CHAIN_FADE_OUT_DURATION, false);
            return;
          }

          if (this.isFading()) {
            return;
          }

          if (this._queueWaitFrames > 0) {
            this._queueWaitFrames -= 1;
            return;
          }
          this._awaitingNextQueuedEvent = false;
          this._queueFadeOutStarted = false;
          if (this.startNextQueuedEvent()) {
            this.startFadeIn(STORY_CHAIN_FADE_IN_DURATION, false);
            return;
          }
        }

        if (this.processCurrentEventCompletion()) {
          return;
        }

        if (!this._endingWithFade) {
          this._endingWithFade = true;
          console.log("[Scene_Story] Event finished, fading out");
          this.startFadeOut(STORY_RETURN_FADE_OUT_DURATION, false);
        } else if (!this.isFading()) {
          console.log("[Scene_Story] Fade out finished, closing scene");
          if ($gameTemp) {
            $gameTemp._lifeSimReturnFromStoryFade = true;
          }
          this.popScene();
        }
      }
    }

    processCurrentEventCompletion() {
      const onReturn = this._currentOnReturn;
      this._currentOnReturn = null;

      if (typeof onReturn === "function") {
        try {
          onReturn();
        } catch (error) {
          console.error("[Scene_Story] onReturn handler failed", error);
        }
      }

      if (SceneManager._scene !== this) {
        return true;
      }

      if (this._queuedEntries.length > 0) {
        this._awaitingNextQueuedEvent = true;
        this._queueWaitFrames = STORY_CHAIN_WAIT_FRAMES;
        this._queueFadeOutStarted = false;
        return true;
      }

      return false;
    }

    /**
     * 終了
     */
    terminate() {
      super.terminate();
      this._interpreter.terminate();
      $gameScreen.clearPictures();
      this._queuedEntries = [];
      this._currentOnReturn = null;
      this._queueWaitFrames = 0;
      this._awaitingNextQueuedEvent = false;
      this._queueFadeOutStarted = false;
    }
  }

  window.Scene_Story = Scene_Story;

  // StoryScene から Scene_Map に戻る際、暗転明けを滑らかにする
  const _Scene_Map_start = Scene_Map.prototype.start;
  Scene_Map.prototype.start = function() {
    _Scene_Map_start.call(this);
    if ($gameTemp && $gameTemp._lifeSimReturnFromStoryFade) {
      $gameTemp._lifeSimReturnFromStoryFade = false;
      this.startFadeIn(STORY_RETURN_FADE_IN_DURATION, false);
    }
  };

  //=============================================================================
  // API for LifeSim
  //=============================================================================

  if (window.LifeSim) {
    const StorySceneAPI = {
      /**
       * ストーリーシーンを開始
       * @param {number} commonEventId - 実行するコモンイベントID
       */
      start(commonEventId, options = {}) {
        if (SceneManager._scene instanceof Scene_Story) {
          const scene = SceneManager._scene;
          if (scene.enqueueStoryEvent(commonEventId, options)) {
            console.log("[StoryScene] Queued common event:", commonEventId);
            return;
          }
        }

        console.log("[StoryScene] Starting with common event:", commonEventId);
        _pendingReturnHandler = null;
        SceneManager.push(Scene_Story);
        SceneManager.prepareNextScene(commonEventId, options);
      },

      consumePendingReturnHandler() {
        const handler = _pendingReturnHandler;
        _pendingReturnHandler = null;
        return handler;
      },

      /**
       * 現在のシーンがストーリーシーンか
       */
      isActive() {
        return SceneManager._scene instanceof Scene_Story;
      },
    };

    // LifeSimに登録
    if (LifeSim.register) {
      LifeSim.register("StoryScene", StorySceneAPI);
      console.log("[StoryScene] Registered to LifeSim via register()");
    } else {
      LifeSim.StoryScene = StorySceneAPI;
      console.log("[StoryScene] Registered to LifeSim directly");
    }
  } else {
    console.warn("[StoryScene] LifeSim not found!");
  }

  //=============================================================================
  // Plugin Command (for RPG Maker MZ event commands)
  //=============================================================================

  PluginManager.registerCommand("YMDR_StoryScene", "startStory", args => {
    const commonEventId = Number(args.commonEventId);
    if (window.LifeSim && LifeSim.StoryScene) {
      LifeSim.StoryScene.start(commonEventId);
    } else {
      SceneManager.push(Scene_Story);
      SceneManager.prepareNextScene(commonEventId);
    }
  });

})();