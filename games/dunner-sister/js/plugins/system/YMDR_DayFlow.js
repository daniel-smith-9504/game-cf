/*:
 * @target MZ
 * @plugindesc 日々の流れ管理プラグイン
 * @author yumidora
 *
 * @help YMDR_DayFlow.js
 *
 * このプラグインは日々の流れを管理する。
 * 「いつ・何を呼ぶか」という全体の進行を制御する役割を担う。
 * 
 * 例）
 *  朝／昼／夜のフェーズ管理
 *  行動決定後の進行
 *  日終了・ゲーム終了判定
 *
 */

(() => {
  'use strict';

  // --------------------------------------------------
  // Dependency check
  // --------------------------------------------------
  if (!window.LifeSim || !LifeSim.flags.coreReady) {
    throw new Error("LifeSim_Core is required for LifeSim_DayFlow");
  }

  const Time    = LifeSim.require("Time");
  const Stats   = LifeSim.require("Stats");
  const EventsManager = LifeSim.require("EventsManager");
  const MORNING_EVENT_TIMINGS = ["onWakeUp", "beforeMorning"];

  // --------------------------------------------------
  // DayFlow module
  // --------------------------------------------------
  const DayFlow = {

    // -----------------------------
    // State
    // -----------------------------
    _active: false,
    _inNightSequence: false, // _onDayEndから始まる夜シーケンス中かどうか
    _beforeSleepPending: false,
    _nowSleepPending: false,
    _morningUiDeferred: false,
    _morningEventSequenceCompleted: false,
    _daySummaryDeferred: false,
    _morningTransitionPending: false,
    _morningTransitionActionDeferred: false,
    _resumingMorningTransitionAction: false,
    // 夜のシーケンスは Time._phase で管理する
    // Time.slot===2 + _inNightSequenceのときのみ有効： phase 0:常識改変シーン / 1:afterNightイベント / 2:beforeSleep → nowSleep → デイサマリー

    // -----------------------------
    // Start / End
    // -----------------------------
    start() {
      console.log("[LifeSim] DayFlow.start called");
      this._active = true;
      this._inNightSequence = false;
      this._beforeSleepPending = false;
      this._nowSleepPending = false;
      this._morningUiDeferred = false;
      this._morningEventSequenceCompleted = false;
      this._daySummaryDeferred = false;
      this._morningTransitionPending = false;
      this._morningTransitionActionDeferred = false;
      this._resumingMorningTransitionAction = false;
      Time.reset();
      Stats.init();

      // KaihenManager初期化
      const KaihenManager = LifeSim.require("KaihenManager");
      if (KaihenManager) {
        KaihenManager.init();
      }

      this._onDayStart();

      LifeSim.utils.log("DayFlow started");
    },

    stop() {
      this._active = false;
      this._inNightSequence = false;
      this._beforeSleepPending = false;
      this._nowSleepPending = false;
      this._morningUiDeferred = false;
      this._morningEventSequenceCompleted = false;
      this._daySummaryDeferred = false;
      this._morningTransitionPending = false;
      this._morningTransitionActionDeferred = false;
      this._resumingMorningTransitionAction = false;
      LifeSim.utils.log("DayFlow stopped");
    },

    isActive() {
      return this._active;
    },

    // -----------------------------
    // Phase
    // -----------------------------
    currentPhase() {
      return Time.getSlot(); // 0:朝 1:昼 2:夜
    },

    phaseName() {
      return Time.getSlotName();
    },

    _actionSkipSlotNames: ["morning", "noon", "night"],

    shouldSkipAction() {
      const actionSkip = Array.isArray(LifeSim.config.actionSkip)
        ? LifeSim.config.actionSkip
        : [];
      const slotName = this._actionSkipSlotNames[Time.getSlot()];
      return actionSkip.some(entry => (
        entry
        && entry.day === Time.getDay()
        && Array.isArray(entry.slots)
        && entry.slots.includes(slotName)
      ));
    },

    shouldOpenActionWindow() {
      return !this._inNightSequence && !this.shouldSkipAction();
    },

    // -----------------------------
    // Action
    // -----------------------------
    /**
     * 行動実行 → 時間進行
     */
    doAction(actionKey) {
      if (!this._active) return false;

      const Actions = LifeSim.require("Actions");
      const success = Actions.execute(actionKey);
      if (!success) return false;

      this._afterAction();
      return true;
    },

    // -----------------------------
    // Flow
    // -----------------------------
    _afterAction(autoAdvance = false) {
      // フェーズ終了処理（拡張ポイント）
      this._onPhaseEnd();

      const currentSlot = Time.getSlot();
      const wasNight = currentSlot === 2;
      const proceedAfterTransition = () => {
        if (wasNight) {
          // 夜終了 → まとめ演出（時間は進めない）
          this._onDayEnd();
        } else {
          // 朝または昼の場合は時間を進める
          Time.next();
          if (this.shouldSkipAction()) {
            this._afterAction(true);
          } else if (autoAdvance) {
            this.openMorningActionUiIfNeeded();
          }
        }
      };

      if (wasNight) {
        proceedAfterTransition();
        return;
      }

      if (
        currentSlot === 0
        && autoAdvance
        && this.shouldSkipAction()
        && !this._resumingMorningTransitionAction
      ) {
        this._morningTransitionActionDeferred = true;
        return;
      }

      if (EventsManager && (currentSlot === 0 || currentSlot === 1)) {
        const timing = currentSlot === 0
          ? "betweenMorningNoon"
          : "betweenNoonNight";
        const executed = EventsManager.execute(timing, {
          onReturn: () => {
            proceedAfterTransition();
          },
        });

        if (!executed) {
          proceedAfterTransition();
        }
        return;
      }

      // 時間遷移イベント実行
      proceedAfterTransition();
    },

    // -----------------------------
    // Hooks (empty)
    // -----------------------------
    _onPhaseEnd() {
      // 夜の自然回復など
    },

    _onDayStart() {
      LifeSim.utils.log("New day:", Time.getDay());
      this._morningUiDeferred = false;
      this._morningEventSequenceCompleted = false;
      this._morningTransitionActionDeferred = false;
      
      // イベント履歴リセット
      if (EventsManager) {
        EventsManager.resetDay();
      }
      
      LifeSim.ui.emit("timeChanged");
      LifeSim.ui.emit("statsChanged");
      this._processMorningEventSequence(0);
    },

    _onDayEnd() {
      // スタミナ回復
      this.recoverDayEnd();

      Time.setPhase(1);
      this._inNightSequence = true;
      this._beforeSleepPending = true;
      this._nowSleepPending = true;
      this._processNightPhase();
    },

    _processMorningEventSequence(index) {
      if (!EventsManager || index >= MORNING_EVENT_TIMINGS.length) {
        this._completeMorningEventSequence();
        return;
      }

      const timing = MORNING_EVENT_TIMINGS[index];
      const executed = EventsManager.execute(timing, {
        onReturn: () => this._processMorningEventSequence(index + 1),
      });
      if (!executed) {
        this._processMorningEventSequence(index + 1);
      } else {
        this._morningUiDeferred = true;
      }
    },

    _completeMorningEventSequence() {
      this._morningEventSequenceCompleted = true;
      if (this.shouldSkipAction()) {
        this._morningUiDeferred = true;
        this._afterAction(true);
        this.resumeDeferredUiOnMapStart(SceneManager._scene);
        return;
      }
      this.openMorningActionUiIfNeeded();
    },

    resumeMorningTransitionAction() {
      if (!this._morningTransitionActionDeferred) {
        return false;
      }

      this._morningTransitionActionDeferred = false;
      this._resumingMorningTransitionAction = true;
      try {
        this._afterAction(true);
      } finally {
        this._resumingMorningTransitionAction = false;
      }
      return true;
    },

    resumeAfterMorningTransition(scene) {
      if (this.resumeMorningTransitionAction()) {
        return true;
      }

      const resumed = this.openMorningActionUiIfNeeded();
      if (!resumed && typeof scene.openLifeSimAction === "function") {
        scene.openLifeSimAction();
      }
      return true;
    },

    openMorningActionUiIfNeeded() {
      if (!this._morningUiDeferred) {
        return false;
      }

      const scene = SceneManager._scene;
      const isTutorialScene = !!(
        window.Scene_LifeSimTutorial
        && scene instanceof window.Scene_LifeSimTutorial
      );

      if (!scene || isTutorialScene) {
        return false;
      }

      if (this._inNightSequence) {
        this._morningUiDeferred = false;
        return false;
      }

      // 日替わり演出中はUI非表示仕様。演出終了後に再試行する。
      if (scene._lifeSimMorningTransitionPlaying) {
        return false;
      }
      if (typeof scene.openLifeSimAction === "function" && scene._lifeSimActionWindow) {
        this._morningUiDeferred = false;
        scene.openLifeSimAction();
        return true;
      }

      return false;
    },

    // -----------------------------
    // 夜フェーズ処理
    // -----------------------------
    _processNightPhase() {
      console.log("Processing night phase:", Time.getPhase());
      if (Time.getPhase() === 0) {
        // Phase 0: 常識改変シーン
        this.openKaihenSelectScene();

      } else if (Time.getPhase() === 1) {
        // Phase 1: afterNightイベント
        const executed = EventsManager ? EventsManager.execute("afterNight", {
          onReturn: () => this.onReturnFromAfterNightEvent(),
        }) : false;
        if (!executed) {
          // イベントなし → 即 Phase 2 へ
          Time.setPhase(2);
          this._processNightPhase();
        }
        // イベントあり → StoryScene終了後にonReturnFromAfterNightEvent()が呼ばれるまで待機

      } else if (Time.getPhase() === 2) {
        if (this._beforeSleepPending) {
          // Phase 2: beforeSleepイベント
          const executed = EventsManager ? EventsManager.execute("beforeSleep", {
            onReturn: () => this.onReturnFromBeforeSleepEvent(),
          }) : false;
          if (!executed) {
            this._beforeSleepPending = false;
            this._processNightPhase();
          }
        } else if (this._nowSleepPending) {
          // Phase 2: nowSleepイベント
          const executed = EventsManager ? EventsManager.execute("nowSleep", {
            onReturn: () => this.onReturnFromNowSleepEvent(),
          }) : false;
          if (!executed) {
            this._nowSleepPending = false;
            this._processNightPhase();
          }
        } else {
          // Phase 2: デイサマリー
          this.showDaySummary();
        }
      }
    },

    recoverDayEnd() {
      const recoveryStamina = 30;
      Stats.apply({ stamina: recoveryStamina });
    },

    showDaySummary() {
      const scene = SceneManager._scene;
      if (scene && scene.openLifeSimDaySummary) {
        this._daySummaryDeferred = false;
        scene.openLifeSimDaySummary();
      } else {
        this._daySummaryDeferred = true;
      }
    },

    resumeDeferredUiOnMapStart(scene) {
      if (!scene) return false;

      const isTutorialScene = !!(
        window.Scene_LifeSimTutorial
        && scene instanceof window.Scene_LifeSimTutorial
      );
      if (isTutorialScene) {
        // チュートリアル画面上では保留UIを消費しない。
        // 本来のScene_Map復帰時に再開させる。
        return false;
      }

      const canStartMorningTransition = typeof scene.startLifeSimMorningTransitionEffect === "function";
      const morningEventSequencePending = !!(
        this._morningUiDeferred
        && !this._morningEventSequenceCompleted
        && !this._inNightSequence
        && Time.getSlot() === 0
        && Time.getPhase() === 0
      );
      if (morningEventSequencePending) {
        return true;
      }
      const shouldStartMorningTransition = !!(
        this._morningUiDeferred
        && this._morningEventSequenceCompleted
        && !this._inNightSequence
        && Time.getSlot() === 0
        && Time.getPhase() === 0
        && canStartMorningTransition
      );
      if (shouldStartMorningTransition) {
        // pendingの有無に関わらず、朝UIが保留されている朝開始時は
        // 先に日替わり演出を挟んでからUIを復帰する。
        this.consumeMorningTransitionPending();
        scene.startLifeSimMorningTransitionEffect(() => {
          this.resumeAfterMorningTransition(scene);
        });
        return true;
      }

      if (this.consumeMorningTransitionPending()) {
        if (typeof scene.startLifeSimMorningTransitionEffect === "function") {
          scene.startLifeSimMorningTransitionEffect(() => {
            this.resumeAfterMorningTransition(scene);
          });
          return true;
        }
      }

      if (
        this._inNightSequence
        && this._daySummaryDeferred
        && Time.getSlot() === 2
        && Time.getPhase() === 2
        && !this._beforeSleepPending
        && !this._nowSleepPending
      ) {
        this._daySummaryDeferred = false;
        if (typeof scene.openLifeSimDaySummary === "function") {
          scene.openLifeSimDaySummary();
          return true;
        }
      }

      if (this.openMorningActionUiIfNeeded()) {
        return true;
      }

      return false;
    },

    openKaihenSelectScene() {
      SceneManager.push(Scene_KaihenSelect);
    },

    // 常識改変シーンから戻った後の処理
    onReturnFromKaihenSelect() {
      console.log("Returned from KaihenSelect scene", "current phase:", Time.getPhase());
      if (this._inNightSequence && Time.getSlot() === 2 && Time.getPhase() === 0) {
        Time.setPhase(1);
        this._processNightPhase();
      }
    },

    // afterNightイベント（StoryScene）終了後の処理
    onReturnFromAfterNightEvent() {
      if (this._inNightSequence && Time.getSlot() === 2 && Time.getPhase() === 1) {
        Time.setPhase(2);
        this._processNightPhase();
      }
    },

    onReturnFromBeforeSleepEvent() {
      if (this._inNightSequence && Time.getSlot() === 2 && Time.getPhase() === 2) {
        this._beforeSleepPending = false;
        this._processNightPhase();
      }
    },

    onReturnFromNowSleepEvent() {
      if (this._inNightSequence && Time.getSlot() === 2 && Time.getPhase() === 2) {
        this._nowSleepPending = false;
        this._processNightPhase();
      }
    },

    // まとめウィンドウが閉じられた後の処理
    onDaySummaryClose() {
      this._inNightSequence = false;
      this._beforeSleepPending = false;
      this._nowSleepPending = false;
      this._daySummaryDeferred = false;
      this.markMorningTransitionPending();

      // 翌日が確定した時点で日次改変取得カウントをリセットする
      const KaihenManager = LifeSim.modules.KaihenManager;
      if (KaihenManager) {
        KaihenManager.resetDailyCount();
      }

      // 日付を次の日に進める（phase・slotもリセットされる）
      Time.nextDay();

      // 翌日開始処理
      this._onDayStart();
    },

    markMorningTransitionPending() {
      this._morningTransitionPending = true;
    },

    consumeMorningTransitionPending() {
      if (!this._morningTransitionPending) {
        return false;
      }
      this._morningTransitionPending = false;
      return true;
    },

    // -----------------------------
    // セーブ/ロード用データ
    // -----------------------------
    makeSaveContents() {
      return {
        active: !!this._active,
        inNightSequence: !!this._inNightSequence,
        beforeSleepPending: !!this._beforeSleepPending,
        nowSleepPending: !!this._nowSleepPending,
        morningUiDeferred: !!this._morningUiDeferred,
        morningEventSequenceCompleted: !!this._morningEventSequenceCompleted,
        daySummaryDeferred: !!this._daySummaryDeferred,
        morningTransitionPending: !!this._morningTransitionPending,
        morningTransitionActionDeferred: !!this._morningTransitionActionDeferred,
      };
    },

    extractSaveContents(contents) {
      if (!contents || typeof contents !== "object") {
        this._active = false;
        this._inNightSequence = false;
        this._beforeSleepPending = false;
        this._nowSleepPending = false;
        this._morningUiDeferred = false;
        this._morningEventSequenceCompleted = false;
        this._daySummaryDeferred = false;
        this._morningTransitionPending = false;
        this._morningTransitionActionDeferred = false;
        this._resumingMorningTransitionAction = false;
        return;
      }

      this._active = !!contents.active;
      this._inNightSequence = !!contents.inNightSequence;
      this._beforeSleepPending = !!contents.beforeSleepPending;
      this._nowSleepPending = !!contents.nowSleepPending;
      this._morningUiDeferred = !!contents.morningUiDeferred;
      this._morningEventSequenceCompleted = !!contents.morningEventSequenceCompleted;
      this._daySummaryDeferred = !!contents.daySummaryDeferred;
      this._morningTransitionPending = !!contents.morningTransitionPending;
      this._morningTransitionActionDeferred = !!contents.morningTransitionActionDeferred;
      this._resumingMorningTransitionAction = false;
    },
  };

  // --------------------------------------------------
  // Register
  // --------------------------------------------------
  LifeSim.register("DayFlow", DayFlow);

  // --------------------------------------------------
  // セーブ/ロード対応
  // --------------------------------------------------
  const _DataManager_makeSaveContents = DataManager.makeSaveContents;
  DataManager.makeSaveContents = function() {
    const contents = _DataManager_makeSaveContents.call(this);
    contents.lifesimDayFlow = DayFlow.makeSaveContents();
    return contents;
  };

  const _DataManager_extractSaveContents = DataManager.extractSaveContents;
  DataManager.extractSaveContents = function(contents) {
    _DataManager_extractSaveContents.call(this, contents);
    DayFlow.extractSaveContents(contents ? contents.lifesimDayFlow : null);
  };

})();

