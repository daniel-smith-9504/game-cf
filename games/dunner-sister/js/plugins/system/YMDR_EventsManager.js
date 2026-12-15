/*:
 * @target MZ
 * @plugindesc イベント管理プラグイン
 * @author yumidora
 *
 * @help YMDR_EventsManager.js
 *
 * このプラグインは時間の節目で発生するイベントを管理する。
 * 
 * イベントタイミング:
 *  - onWakeUp: 起床直後
 *  - beforeMorning: 朝行動前
 *  - betweenMorningNoon: 朝と昼の間
 *  - betweenNoonNight: 昼と夜の間
 *  - afterNight: 夜行動後
 *  - beforeSleep: 就寝前
 *  - nowSleep: 就寝中
 *
 */

(() => {
  'use strict';

  // --------------------------------------------------
  // Dependency check
  // --------------------------------------------------
  if (!window.LifeSim || !LifeSim.flags.coreReady) {
    throw new Error("LifeSim_Core is required for LifeSim_EventsManager");
  }

  // --------------------------------------------------
  // EventsManager module
  // --------------------------------------------------
  const EventsManager = {

    _playerDateStatKeys: new Set([
      "lust", "kouin", "tikubi", "inkaku", "jii", "rosyutu", "sekuhara",
      "kiss", "siohuki", "nakadasi", "insei", "zechou", "okazu", "ticking"
    ]),

    // イベント定義を格納
    _events: {
      onWakeUp: [],            // 起床直後
      beforeMorning: [],       // 朝行動前
      betweenMorningNoon: [],  // 朝→昼の間
      betweenNoonNight: [],    // 昼→夜の間
      afterNight: [],          // 夜行動後
      beforeSleep: [],         // 就寝前
      nowSleep: []             // 就寝中
    },

    // 実行済みイベント履歴（1日単位でリセット）
    _executedToday: new Set(),

    // once指定イベントの実行済み履歴（セーブデータに永続化）
    _executedOnce: new Set(),

    // -----------------------------
    // イベント登録
    // -----------------------------
    /**
     * イベントを登録
     * @param {string} timing - イベントタイミング
     * @param {Object} event - イベント定義
     *   - id: イベントID（一意）
    *   - condition: 実行条件関数（省略可）
    *   - developmentEvent: 発展イベント定義（省略可）
    *   - commonEventId: コモンイベントID（省略可。省略時は報酬のみ）
     *   - once: 1度だけ実行するか（省略可、デフォルトfalse）
     *   - kaihenPtGain: 実行時に付与する改変Pt（省略可、デフォルト0）
    *   - favorabilityGain: 実行時に付与する好感度（省略可、デフォルト0）
    *   - playerDateEffects: 実行時に加算するアクター関連データ（省略可）
     *   - priority: trueの場合、同一タイミングで他の実行可能イベントより必ず優先される（省略可、デフォルトfalse）
     */
    register(timing, event) {
      if (!this._events[timing]) {
        throw new Error(`[EventsManager] Unknown timing: ${timing}`);
      }

      if (!event.id) {
        throw new Error(`[EventsManager] Event must have an id`);
      }

      if (event.commonEventId !== undefined && event.commonEventId !== null && (!Number.isInteger(event.commonEventId) || event.commonEventId <= 0)) {
        throw new Error(`[EventsManager] Event.commonEventId must be integer >= 1`);
      }

      if (event.kaihenPtGain !== undefined && (!Number.isInteger(event.kaihenPtGain) || event.kaihenPtGain < 0)) {
        throw new Error(`[EventsManager] Event.kaihenPtGain must be integer >= 0`);
      }

      if (event.favorabilityGain !== undefined && (!Number.isInteger(event.favorabilityGain) || event.favorabilityGain < 0)) {
        throw new Error(`[EventsManager] Event.favorabilityGain must be integer >= 0`);
      }

      this._validatePlayerDateEffects(event.playerDateEffects, "Event.playerDateEffects");

      if (event.priority !== undefined && typeof event.priority !== "boolean") {
        throw new Error(`[EventsManager] Event.priority must be boolean`);
      }

      if (event.developmentEvent !== undefined) {
        const developmentEvent = event.developmentEvent;
        if (!developmentEvent || typeof developmentEvent !== "object" || Array.isArray(developmentEvent)) {
          throw new Error(`[EventsManager] Event.developmentEvent must be object`);
        }

        if (developmentEvent.commonEventId !== undefined && developmentEvent.commonEventId !== null && (!Number.isInteger(developmentEvent.commonEventId) || developmentEvent.commonEventId <= 0)) {
          throw new Error(`[EventsManager] Event.developmentEvent.commonEventId must be integer >= 1`);
        }

        if (developmentEvent.kaihenPtGain !== undefined && (!Number.isInteger(developmentEvent.kaihenPtGain) || developmentEvent.kaihenPtGain < 0)) {
          throw new Error(`[EventsManager] Event.developmentEvent.kaihenPtGain must be integer >= 0`);
        }

        if (developmentEvent.favorabilityGain !== undefined && (!Number.isInteger(developmentEvent.favorabilityGain) || developmentEvent.favorabilityGain < 0)) {
          throw new Error(`[EventsManager] Event.developmentEvent.favorabilityGain must be integer >= 0`);
        }

        this._validatePlayerDateEffects(developmentEvent.playerDateEffects, "Event.developmentEvent.playerDateEffects");

        if (developmentEvent.condition !== undefined && typeof developmentEvent.condition !== "function") {
          throw new Error(`[EventsManager] Event.developmentEvent.condition must be function`);
        }
      }

      this._events[timing].push(event);
      LifeSim.utils.log(`Event registered: ${event.id} at ${timing}`);
    },

    // -----------------------------
    // イベント実行
    // -----------------------------
    /**
     * 指定タイミングのイベントを実行
     * @param {string} timing - イベントタイミング
     * @returns {boolean} イベントが実行されたか
     */
    execute(timing, options = {}) {
      if (!this._events[timing]) {
        console.warn(`[EventsManager] Unknown timing: ${timing}`);
        return false;
      }

      const onReturn = typeof options.onReturn === "function"
        ? options.onReturn
        : null;
      const events = this._events[timing];

      // priority指定イベントを優先的に探し、なければ通常の登録順で探す
      const match = this._findExecutableEvent(events, true) || this._findExecutableEvent(events, false);
      if (!match) {
        return false;
      }

      const { event, developmentEvent } = match;

      if (developmentEvent) {
        if (developmentEvent.commonEventId) {
          const startedStoryScene = this._runCommonEvent(developmentEvent.commonEventId, { onReturn });
          if (!startedStoryScene) {
            this._notifyOnReturn(onReturn);
          }
        } else {
          this._notifyOnReturn(onReturn);
        }
        this._grantRewards({
          kaihenPtGain: developmentEvent.kaihenPtGain || 0,
          favorabilityGain: developmentEvent.favorabilityGain || 0,
          playerDateEffects: developmentEvent.playerDateEffects,
        }, event.id);
        this._executedToday.add(event.id);
        if (event.once) {
          this._executedOnce.add(event.id);
        }

        this._logExecution(event, developmentEvent, true);
        return true;
      }

      if (event.commonEventId) {
        const startedStoryScene = this._runCommonEvent(event.commonEventId, { onReturn });
        if (!startedStoryScene) {
          this._notifyOnReturn(onReturn);
        }
      } else {
        this._notifyOnReturn(onReturn);
      }
      this._grantRewards({
        kaihenPtGain: event.kaihenPtGain || 0,
        favorabilityGain: event.favorabilityGain || 0,
        playerDateEffects: event.playerDateEffects,
      }, event.id);
      this._executedToday.add(event.id);
      if (event.once) {
        this._executedOnce.add(event.id);
      }

      this._logExecution(event, null, false);
      return true;
    },

    // -----------------------------
    // 実行可能イベントの検索
    // -----------------------------
    /**
     * 条件を満たす実行可能イベントを探す
     * @param {Array} events - イベント定義配列
     * @param {boolean} priorityOnly - trueの場合、priority:trueのイベントのみ対象にする
     * @returns {{event: Object, developmentEvent: Object|null}|null}
     */
    _findExecutableEvent(events, priorityOnly) {
      for (const event of events) {
        if (priorityOnly && !event.priority) {
          continue;
        }

        // 1度だけ実行で既に実行済みならスキップ
        if (event.once && this._executedOnce.has(event.id)) {
          continue;
        }

        const developmentEvent = event.developmentEvent;
        if (developmentEvent && (!developmentEvent.condition || developmentEvent.condition())) {
          return { event, developmentEvent };
        }

        // 条件チェック
        if (event.condition && !event.condition()) {
          continue;
        }

        return { event, developmentEvent: null };
      }

      return null;
    },

    // -----------------------------
    // コモンイベント実行
    // -----------------------------
    _runCommonEvent(commonEventId, options = {}) {
      const StoryScene = LifeSim.require("StoryScene");
      if (StoryScene) {
        StoryScene.start(commonEventId, options);
        return true;
      } else {
        console.warn("[EventsManager] StoryScene not found, using reserveCommonEvent");
        $gameTemp.reserveCommonEvent(commonEventId);
        return false;
      }
    },

    _notifyOnReturn(onReturn) {
      if (!onReturn) return;
      setTimeout(() => {
        onReturn();
      }, 0);
    },

    _logExecution(event, branchEvent, isDevelopment) {
      const target = branchEvent || event;
      const kaihenPtGain = Number(target.kaihenPtGain || 0);
      const favorabilityGain = Number(target.favorabilityGain || 0);
      const hasCommonEvent = !!(target.commonEventId);
      const label = isDevelopment ? "development event" : "event";
      const mode = hasCommonEvent ? `commonEventId:${target.commonEventId}` : "reward-only";
      const rewardParts = [];
      if (kaihenPtGain > 0) {
        rewardParts.push(`kaihenPt +${kaihenPtGain}`);
      }
      if (favorabilityGain > 0) {
        rewardParts.push(`favorability +${favorabilityGain}`);
      }
      const rewardText = rewardParts.length > 0 ? `, ${rewardParts.join(", ")}` : "";
      LifeSim.utils.log(`[EventsManager] ${label} triggered: ${event.id} (${mode}${rewardText})`);
    },

    _grantRewards(reward, eventId) {
      const kaihenPtGain = reward.kaihenPtGain || 0;
      const favorabilityGain = reward.favorabilityGain || 0;
      const playerDateEffects = reward.playerDateEffects;
      if (!kaihenPtGain && !favorabilityGain && !playerDateEffects) return;

      const stats = LifeSim.modules.Stats;
      if (!stats || typeof stats.apply !== "function") {
        console.warn(`[EventsManager] Stats not found, skipped reward: ${eventId}`);
        return;
      }

      try {
        const rewardStats = {};
        if (kaihenPtGain > 0) {
          rewardStats.kaihenPt = kaihenPtGain;
        }
        if (favorabilityGain > 0) {
          rewardStats.favorability = favorabilityGain;
        }

        if (Object.keys(rewardStats).length > 0) {
          stats.apply(rewardStats);
        }
        this._applyPlayerDateEffects(playerDateEffects);
        if (LifeSim.ui && typeof LifeSim.ui.emit === "function") {
          LifeSim.ui.emit("statsChanged");
        }
        const rewardLogs = [];
        if (kaihenPtGain > 0) {
          rewardLogs.push(`+${kaihenPtGain} kaihenPt`);
        }
        if (favorabilityGain > 0) {
          rewardLogs.push(`+${favorabilityGain} favorability`);
        }
        LifeSim.utils.log(`Event reward granted: ${eventId} (${rewardLogs.join(", ")})`);
      } catch (error) {
        console.warn(`[EventsManager] Failed to grant reward: ${eventId}`, error);
      }
    },

    _validatePlayerDateEffects(effects, label) {
      if (effects === undefined) return;
      if (!effects || typeof effects !== "object" || Array.isArray(effects)) {
        throw new Error(`[EventsManager] ${label} must be object`);
      }
      Object.entries(effects).forEach(([key, delta]) => {
        if (!this._playerDateStatKeys.has(key)) {
          throw new Error(`[EventsManager] ${label}.${key} is not supported`);
        }
        if (typeof delta !== "number" || Number.isNaN(delta)) {
          throw new Error(`[EventsManager] ${label}.${key} must be number`);
        }
      });
    },

    _applyPlayerDateEffects(effects) {
      if (!effects) return;
      Object.entries(effects).forEach(([key, delta]) => {
        const capKey = key.charAt(0).toUpperCase() + key.slice(1);
        const getter = window[`getPlayer${capKey}`];
        const setter = window[`setPlayer${capKey}`];
        if (typeof getter !== "function" || typeof setter !== "function") return;
        const current = Number(getter()) || 0;
        setter(current + Number(delta || 0));
      });
    },

    // -----------------------------
    // 1日のリセット
    // -----------------------------
    resetDay() {
      this._executedToday.clear();
      LifeSim.utils.log("EventsManager: Day reset");
    },

    // -----------------------------
    // デバッグ用
    // -----------------------------
    getRegisteredEvents(timing) {
      return this._events[timing] || [];
    },

    getEventById(eventId) {
      if (typeof eventId !== "string" || eventId.length === 0) {
        return null;
      }

      for (const timing of Object.keys(this._events)) {
        const event = this._events[timing].find(item => item.id === eventId);
        if (event) return event;
      }

      return null;
    },

    hasExecutedOnce(eventId) {
      return typeof eventId === "string"
        && eventId.length > 0
        && this._executedOnce.has(eventId);
    },

    getAllTimings() {
      return Object.keys(this._events);
    },

    // -----------------------------
    // セーブ/ロード用データ
    // -----------------------------
    makeSaveContents() {
      return {
        executedToday: Array.from(this._executedToday),
        executedOnce: Array.from(this._executedOnce),
      };
    },

    extractSaveContents(contents) {
      if (!contents) {
        this._executedToday = new Set();
        this._executedOnce = new Set();
        return;
      }

      const executedToday = Array.isArray(contents.executedToday) ? contents.executedToday : [];
      const executedOnce = Array.isArray(contents.executedOnce) ? contents.executedOnce : [];

      this._executedToday = new Set(executedToday.filter(id => typeof id === "string" && id.length > 0));
      this._executedOnce = new Set(executedOnce.filter(id => typeof id === "string" && id.length > 0));
    }
  };

  // --------------------------------------------------
  // Register
  // --------------------------------------------------
  LifeSim.register("EventsManager", EventsManager);

  // --------------------------------------------------
  // セーブ/ロード対応
  // --------------------------------------------------
  const _DataManager_makeSaveContents = DataManager.makeSaveContents;
  DataManager.makeSaveContents = function() {
    const contents = _DataManager_makeSaveContents.call(this);
    contents.lifesimEvents = EventsManager.makeSaveContents();
    return contents;
  };

  const _DataManager_extractSaveContents = DataManager.extractSaveContents;
  DataManager.extractSaveContents = function(contents) {
    _DataManager_extractSaveContents.call(this, contents);
    EventsManager.extractSaveContents(contents ? contents.lifesimEvents : null);
  };

  const _DataManager_setupNewGame = DataManager.setupNewGame;
  DataManager.setupNewGame = function() {
    _DataManager_setupNewGame.call(this);
    // セーブデータに依存しない新規開始では、イベント実行履歴を必ず初期化する。
    EventsManager.extractSaveContents(null);
  };

})();
