/*:
 * @target MZ
 * @plugindesc イベント登録プラグイン
 * @author yumidora
 *
 * @help YMDR_Events.js
 *
 * このプラグインは時間の節目で発生するイベントを登録する。
 * commonEventId がないイベントは、報酬だけを付与するイベントとして扱う。
 *
 * @command GetEventKaihenPtGain
 * @text イベント改変Pt取得
 * @desc 指定したイベントIDのkaihenPtGain値を取得して変数に代入します。未設定・未登録時は0。
 * 
 * @arg EventId
 * @text イベントID
 * @desc LifeSimEvents.json のイベントID（例: mixed_bathing）
 * @type string
 * @default
 *
 * @arg VariableID
 * @text 代入先変数
 * @desc 取得したkaihenPtGainを代入する変数ID
 * @type variable
 * @default 1
 *
 * @command GetEventDevelopmentKaihenPtGain
 * @text 発展イベント改変Pt取得
 * @desc 指定したイベントIDの発展イベントkaihenPtGain値を取得して変数に代入します。未設定・未登録・発展なし時は0。
 *
 * @arg EventId
 * @text イベントID
 * @desc LifeSimEvents.json のイベントID（例: mixed_bathing）
 * @type string
 * @default
 *
 * @arg VariableID
 * @text 代入先変数
 * @desc 取得したkaihenPtGainを代入する変数ID
 * @type variable
 * @default 1
 *
 * @command GetEventFavorabilityGain
 * @text イベント好感度取得
 * @desc 指定したイベントIDのfavorabilityGain値を取得して変数に代入します。未設定・未登録時は0。
 *
 * @arg EventId
 * @text イベントID
 * @desc LifeSimEvents.json のイベントID（例: mixed_bathing）
 * @type string
 * @default
 *
 * @arg VariableID
 * @text 代入先変数
 * @desc 取得したfavorabilityGainを代入する変数ID
 * @type variable
 * @default 1
 *
 * @command GetEventDevelopmentFavorabilityGain
 * @text 発展イベント好感度取得
 * @desc 指定したイベントIDの発展イベントfavorabilityGain値を取得して変数に代入します。未設定・未登録・発展なし時は0。
 *
 * @arg EventId
 * @text イベントID
 * @desc LifeSimEvents.json のイベントID（例: mixed_bathing）
 * @type string
 * @default
 *
 * @arg VariableID
 * @text 代入先変数
 * @desc 取得したfavorabilityGainを代入する変数ID
 * @type variable
 * @default 1
 * 
 * イベントタイミング:
 *  - timing は文字列または文字列配列で指定できる
 *  - onWakeUp: 起床直後
 *  - beforeMorning: 朝行動前
 *  - betweenMorningNoon: 朝と昼の間
 *  - betweenNoonNight: 昼と夜の間
 *  - afterNight: 夜行動後
 *  - beforeSleep: 就寝前
 *  - nowSleep: 就寝中
 *
 * イベント定義JSON:
 *  - dataEx/LifeSimEvents.json
 *  - 形式は「イベントIDをキーにしたオブジェクト」
 *
 * condition 仕様:
 *  - { type: "always" }
 *      常に true
 *  - { type: "statGte", stat: "favorability", value: 30 }
 *      Stats.get(stat) >= value
 *  - { type: "dayGte", value: 3 }
 *      Time.getDay() >= value
 *  - { type: "dayEq", value: 5 }
 *      Time.getDay() === value
 *  - { type: "allOf", conditions: [ ... ] }
 *      conditions 内の全条件が true のとき true
 *  - { type: "kaihenUnlocked", kaihenId: "kaihen_001" }
 *      KaihenManager.isUnlocked(kaihenId) が true のとき true
 *  - { type: "kaihenLocked", kaihenId: "kaihen_001" }
 *      KaihenManager.isUnlocked(kaihenId) が false のとき true
 *
 * 発展イベント仕様:
 *  - kaihenPtGain / favorabilityGain を指定すると、イベント実行時に対応ステータスが加算される
 *  - playerDateEffects を指定すると、アクター関連データを加算できる
 *  - developmentEvent: { commonEventId?, kaihenPtGain?, favorabilityGain?, playerDateEffects?, condition }
 *      condition が true のとき、通常イベントの代わりに発展イベントを実行する
 *      commonEventId を省略すると、報酬だけを付与する発展イベントになる
 *      どちらも同じイベントIDとして扱われ、once は共通で判定される
 *
 * priority 仕様:
 *  - priority: true を指定すると、同一timingで他に実行可能なイベントがあっても必ずこのイベントが優先して実行される
 *  - 複数のイベントにpriority: trueが指定されている場合は、JSON内での登録順（先に定義された方）が優先される
 *  - 省略時はfalse扱いとなり、従来通り登録順で最初に条件を満たしたイベントが実行される
 *
 * JSON例:
 * {
 *   "wake_up_intro": {
 *     "timing": "onWakeUp",
 *     "commonEventId": 1401,
 *     "condition": { "type": "always" }
 *   },
 *   "morning_greeting": {
 *     "timing": "beforeMorning",
 *     "commonEventId": 1402,
 *     "condition": { "type": "always" }
 *   },
 *   "kaihen_reward_event": {
 *     "timing": "afterNight",
 *     "commonEventId": 1404,
 *     "kaihenPtGain": 10,
 *     "favorabilityGain": 2,
 *     "developmentEvent": {
 *       "commonEventId": 1405,
 *       "kaihenPtGain": 20,
 *       "favorabilityGain": 5,
 *       "condition": { "type": "statGte", "stat": "favorability", "value": 8000 }
 *     },
 *     "condition": { "type": "kaihenUnlocked", "kaihenId": "kaihen_014" }
 *   },
 *   "sleep_event": {
 *     "timing": "beforeSleep",
 *     "commonEventId": 1406,
 *     "condition": { "type": "always" }
 *   }
 * }
 *
 */

(() => {
  'use strict';

  const pluginName = "YMDR_Events";

  // --------------------------------------------------
  // Dependency check
  // --------------------------------------------------
  if (!window.LifeSim || !LifeSim.flags.coreReady) {
    throw new Error("LifeSim_Core is required for LifeSim_Events");
  }

  const EventsManager = LifeSim.require("EventsManager");
  const Stats = LifeSim.require("Stats");
  const Time = LifeSim.require("Time");
  const EVENTS_DATA_PATH = "dataEx/LifeSimEvents.json";

  const VALID_TIMINGS = [
    "onWakeUp",
    "beforeMorning",
    "betweenMorningNoon",
    "betweenNoonNight",
    "afterNight",
    "beforeSleep",
    "nowSleep",
  ];

  function normalizeTimings(timing, label) {
    if (typeof timing === "string") {
      if (!VALID_TIMINGS.includes(timing)) {
        throw new Error(`[LifeSim_Events] invalid schema: ${label} is invalid`);
      }
      return [timing];
    }

    if (Array.isArray(timing)) {
      if (timing.length === 0) {
        throw new Error(`[LifeSim_Events] invalid schema: ${label} must not be empty`);
      }

      timing.forEach((item, index) => {
        if (typeof item !== "string" || item.length === 0) {
          throw new Error(`[LifeSim_Events] invalid schema: ${label}[${index}] must be string`);
        }

        if (!VALID_TIMINGS.includes(item)) {
          throw new Error(`[LifeSim_Events] invalid schema: ${label}[${index}] is invalid`);
        }
      });

      return timing;
    }

    throw new Error(`[LifeSim_Events] invalid schema: ${label} must be string or string array`);
  }

  function validateKaihenPtGain(value, label) {
    if (!Number.isInteger(value) || value < 0) {
      throw new Error(`[LifeSim_Events] invalid schema: ${label} must be integer >= 0`);
    }
  }

  function validateFavorabilityGain(value, label) {
    if (!Number.isInteger(value) || value < 0) {
      throw new Error(`[LifeSim_Events] invalid schema: ${label} must be integer >= 0`);
    }
  }

  function validatePlayerDateEffects(value, label) {
    if (!value || typeof value !== "object" || Array.isArray(value)) {
      throw new Error(`[LifeSim_Events] invalid schema: ${label} must be object`);
    }
    Object.entries(value).forEach(([key, delta]) => {
      if (typeof delta !== "number" || Number.isNaN(delta)) {
        throw new Error(`[LifeSim_Events] invalid schema: ${label}.${key} must be number`);
      }
    });
  }

  function validateCommonEventDefinition(definition, label, options = {}) {
    const { requireCondition = false, allowOnce = true } = options;

    if (!definition || typeof definition !== "object" || Array.isArray(definition)) {
      throw new Error(`[LifeSim_Events] invalid schema: ${label} must be object`);
    }

    if (definition.commonEventId !== undefined && (!Number.isInteger(definition.commonEventId) || definition.commonEventId <= 0)) {
      throw new Error(`[LifeSim_Events] invalid schema: ${label}.commonEventId must be positive integer`);
    }

    if (!allowOnce && definition.once !== undefined) {
      throw new Error(`[LifeSim_Events] invalid schema: ${label}.once is not supported`);
    }

    if (definition.once !== undefined && typeof definition.once !== "boolean") {
      throw new Error(`[LifeSim_Events] invalid schema: ${label}.once must be boolean`);
    }

    if (definition.kaihenPtGain !== undefined) {
      validateKaihenPtGain(definition.kaihenPtGain, `${label}.kaihenPtGain`);
    }

    if (definition.kaihenPt !== undefined) {
      validateKaihenPtGain(definition.kaihenPt, `${label}.kaihenPt`);
    }

    if (definition.favorabilityGain !== undefined) {
      validateFavorabilityGain(definition.favorabilityGain, `${label}.favorabilityGain`);
    }

    if (definition.favorability !== undefined) {
      validateFavorabilityGain(definition.favorability, `${label}.favorability`);
    }

    if (definition.playerDateEffects !== undefined) {
      validatePlayerDateEffects(definition.playerDateEffects, `${label}.playerDateEffects`);
    }

    if (definition.priority !== undefined && typeof definition.priority !== "boolean") {
      throw new Error(`[LifeSim_Events] invalid schema: ${label}.priority must be boolean`);
    }

    if (
      definition.kaihenPtGain !== undefined &&
      definition.kaihenPt !== undefined &&
      definition.kaihenPtGain !== definition.kaihenPt
    ) {
      throw new Error(`[LifeSim_Events] invalid schema: ${label}.kaihenPtGain and ${label}.kaihenPt must match`);
    }

    if (
      definition.favorabilityGain !== undefined &&
      definition.favorability !== undefined &&
      definition.favorabilityGain !== definition.favorability
    ) {
      throw new Error(`[LifeSim_Events] invalid schema: ${label}.favorabilityGain and ${label}.favorability must match`);
    }

    if (requireCondition && definition.condition === undefined) {
      throw new Error(`[LifeSim_Events] invalid schema: ${label}.condition is required`);
    }

    if (definition.condition !== undefined) {
      validateConditionRule(definition.condition, `${label}.condition`);
    }
  }

  function getKaihenPtGain(definition) {
    if (definition.kaihenPtGain !== undefined) {
      return definition.kaihenPtGain;
    }
    if (definition.kaihenPt !== undefined) {
      return definition.kaihenPt;
    }
    return 0;
  }

  function getFavorabilityGain(definition) {
    if (definition.favorabilityGain !== undefined) {
      return definition.favorabilityGain;
    }
    if (definition.favorability !== undefined) {
      return definition.favorability;
    }
    return 0;
  }

  function hasCommonEventId(definition) {
    return !!(definition && Number.isInteger(definition.commonEventId) && definition.commonEventId > 0);
  }

  function getEventKaihenPtGain(eventDefinitions, eventId) {
    if (typeof eventId !== "string" || eventId.length === 0) {
      return 0;
    }

    const definition = eventDefinitions[eventId];
    if (!definition) {
      return 0;
    }

    return getKaihenPtGain(definition);
  }

  function getEventDevelopmentKaihenPtGain(eventDefinitions, eventId) {
    if (typeof eventId !== "string" || eventId.length === 0) {
      return 0;
    }

    const definition = eventDefinitions[eventId];
    if (!definition || !definition.developmentEvent) {
      return 0;
    }

    return getKaihenPtGain(definition.developmentEvent);
  }

  function getEventFavorabilityGain(eventDefinitions, eventId) {
    if (typeof eventId !== "string" || eventId.length === 0) {
      return 0;
    }

    const definition = eventDefinitions[eventId];
    if (!definition) {
      return 0;
    }

    return getFavorabilityGain(definition);
  }

  function getEventDevelopmentFavorabilityGain(eventDefinitions, eventId) {
    if (typeof eventId !== "string" || eventId.length === 0) {
      return 0;
    }

    const definition = eventDefinitions[eventId];
    if (!definition || !definition.developmentEvent) {
      return 0;
    }

    return getFavorabilityGain(definition.developmentEvent);
  }

  function validateConditionRule(rule, label) {
    if (!rule || typeof rule !== "object" || Array.isArray(rule)) {
      throw new Error(`[LifeSim_Events] invalid schema: ${label} must be object`);
    }

    if (typeof rule.type !== "string") {
      throw new Error(`[LifeSim_Events] invalid schema: ${label}.type must be string`);
    }

    if (rule.type === "always") {
      return;
    }

    if (rule.type === "statGte") {
      if (typeof rule.stat !== "string" || rule.stat.length === 0) {
        throw new Error(`[LifeSim_Events] invalid schema: ${label}.stat must be string`);
      }
      if (typeof rule.value !== "number" || Number.isNaN(rule.value)) {
        throw new Error(`[LifeSim_Events] invalid schema: ${label}.value must be number`);
      }
      return;
    }

    if (rule.type === "dayGte" || rule.type === "dayEq") {
      if (!Number.isInteger(rule.value)) {
        throw new Error(`[LifeSim_Events] invalid schema: ${label}.value must be integer`);
      }
      return;
    }

    if (rule.type === "allOf") {
      if (!Array.isArray(rule.conditions)) {
        throw new Error(`[LifeSim_Events] invalid schema: ${label}.conditions must be array`);
      }
      rule.conditions.forEach((childRule, index) => {
        validateConditionRule(childRule, `${label}.conditions[${index}]`);
      });
      return;
    }

    if (rule.type === "kaihenUnlocked" || rule.type === "kaihenLocked") {
      if (typeof rule.kaihenId !== "string" || rule.kaihenId.length === 0) {
        throw new Error(`[LifeSim_Events] invalid schema: ${label}.kaihenId must be string`);
      }
      return;
    }

    throw new Error(`[LifeSim_Events] invalid schema: ${label}.type is unknown`);
  }

  function validateEventDefinitions(definitions) {
    LifeSim.utils.validateRecordMap(
      definitions,
      (definition, eventId) => {
        const label = `events.${eventId}`;

        normalizeTimings(definition.timing, `${label}.timing`);

        validateCommonEventDefinition(definition, label);

        if (definition.developmentEvent !== undefined) {
          validateCommonEventDefinition(definition.developmentEvent, `${label}.developmentEvent`, {
            requireCondition: true,
            allowOnce: false,
          });
        }
      },
      "LifeSim_Events",
      "events"
    );
  }

  function compileCondition(rule) {
    if (!rule || rule.type === "always") {
      return () => true;
    }

    if (rule.type === "statGte") {
      return () => Stats.get(rule.stat) >= rule.value;
    }

    if (rule.type === "dayGte") {
      return () => Time.getDay() >= rule.value;
    }

    if (rule.type === "dayEq") {
      return () => Time.getDay() === rule.value;
    }

    if (rule.type === "allOf") {
      const childConditions = rule.conditions.map(childRule => compileCondition(childRule));
      return () => childConditions.every(condition => condition());
    }

    if (rule.type === "kaihenUnlocked" || rule.type === "kaihenLocked") {
      return () => {
        const manager = LifeSim.modules.KaihenManager;
        if (!manager || typeof manager.isUnlocked !== "function") return false;
        const isUnlocked = manager.isUnlocked(rule.kaihenId);
        return rule.type === "kaihenUnlocked" ? isUnlocked : !isUnlocked;
      };
    }

    return () => false;
  }

  // --------------------------------------------------
  // イベント登録
  // --------------------------------------------------
  const eventDefinitions = LifeSim.utils.loadJsonSync(EVENTS_DATA_PATH, "LifeSim_Events");
  validateEventDefinitions(eventDefinitions);

  Object.entries(eventDefinitions).forEach(([eventId, definition]) => {
    const timings = normalizeTimings(definition.timing, `events.${eventId}.timing`);
    const developmentEvent = definition.developmentEvent
      ? {
          commonEventId: hasCommonEventId(definition.developmentEvent)
            ? definition.developmentEvent.commonEventId
            : null,
          kaihenPtGain: getKaihenPtGain(definition.developmentEvent),
          favorabilityGain: getFavorabilityGain(definition.developmentEvent),
          playerDateEffects: definition.developmentEvent.playerDateEffects || {},
          condition: compileCondition(definition.developmentEvent.condition),
        }
      : undefined;

    timings.forEach(timing => {
      EventsManager.register(timing, {
        id: eventId,
        commonEventId: hasCommonEventId(definition) ? definition.commonEventId : null,
        once: !!definition.once,
        kaihenPtGain: getKaihenPtGain(definition),
        favorabilityGain: getFavorabilityGain(definition),
        playerDateEffects: definition.playerDateEffects || {},
        priority: !!definition.priority,
        condition: compileCondition(definition.condition),
        developmentEvent,
      });
    });
  });

  PluginManager.registerCommand(pluginName, "GetEventKaihenPtGain", args => {
    const eventId = String(args.EventId || "").trim();
    const variableId = Number(args.VariableID) || 1;
    const kaihenPtGain = getEventKaihenPtGain(eventDefinitions, eventId);
    $gameVariables.setValue(variableId, kaihenPtGain);
  });

  PluginManager.registerCommand(pluginName, "GetEventDevelopmentKaihenPtGain", args => {
    const eventId = String(args.EventId || "").trim();
    const variableId = Number(args.VariableID) || 1;
    const kaihenPtGain = getEventDevelopmentKaihenPtGain(eventDefinitions, eventId);
    $gameVariables.setValue(variableId, kaihenPtGain);
  });

  PluginManager.registerCommand(pluginName, "GetEventFavorabilityGain", args => {
    const eventId = String(args.EventId || "").trim();
    const variableId = Number(args.VariableID) || 1;
    const favorabilityGain = getEventFavorabilityGain(eventDefinitions, eventId);
    $gameVariables.setValue(variableId, favorabilityGain);
  });

  PluginManager.registerCommand(pluginName, "GetEventDevelopmentFavorabilityGain", args => {
    const eventId = String(args.EventId || "").trim();
    const variableId = Number(args.VariableID) || 1;
    const favorabilityGain = getEventDevelopmentFavorabilityGain(eventDefinitions, eventId);
    $gameVariables.setValue(variableId, favorabilityGain);
  });

  LifeSim.utils.log("Events registered");

})();
