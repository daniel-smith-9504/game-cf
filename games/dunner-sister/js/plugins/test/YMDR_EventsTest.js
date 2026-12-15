/*:
 * @target MZ
 * @plugindesc イベント管理テストプラグイン
 * @author yumidora
 *
 * @help YMDR_EventsTest.js
 *
 * このプラグインはイベント管理のテストを実行する。
 * 
 *
 */

(() => {
    'use strict';

    // --------------------------------------------------
    // Dependency check
    // --------------------------------------------------
    if (!window.LifeSim || !LifeSim.flags.coreReady) {
        throw new Error("LifeSim_Core is required for LifeSim_EventsTest");
    }

    const EXPECTED_TIMINGS = [
        "onWakeUp",
        "beforeMorning",
        "betweenMorningNoon",
        "betweenNoonNight",
        "afterNight",
        "beforeSleep",
        "nowSleep",
    ];

    // --------------------------------------------------
    // Helper Functions
    // --------------------------------------------------

    const resetBaseStats = () => {
        const Stats = LifeSim.modules.Stats;
        Stats.define("kaihenPt", 0, 0, Infinity);
        Stats.define("favorability", 0, 0, Infinity);
        Stats.init();
    };

    const findEventByPredicate = (predicate) => {
        const EventsManager = LifeSim.modules.EventsManager;
        const allTimings = EventsManager.getAllTimings();
        for (const timing of allTimings) {
            const events = EventsManager.getRegisteredEvents(timing);
            for (const event of events) {
                if (predicate(event, timing)) {
                    return { event, timing };
                }
            }
        }
        return null;
    };

    const callCommand = (name, args) => {
        const key = `YMDR_Events:${name}`;
        if (!PluginManager || !PluginManager._commands || typeof PluginManager._commands[key] !== "function") {
            return false;
        }
        const testCommandContext = {
            eventId: () => 0,
        };
        PluginManager.callCommand(testCommandContext, "YMDR_Events", name, args);
        return true;
    };

    const getTestVariableId = (offset) => {
        const variableCount = $dataSystem && Array.isArray($dataSystem.variables)
            ? $dataSystem.variables.length
            : 0;
        return Math.max(1, variableCount - offset);
    };

    // --------------------------------------------------
    // 基本API Tests
    // --------------------------------------------------

    Test.register("EventsManager getAllTimings - 既定タイミングを返す", () => {
        const EventsManager = LifeSim.modules.EventsManager;
        const timings = EventsManager.getAllTimings();

        Test.assert(Array.isArray(timings), "配列を返すべき");
        const hasAllTimings = EXPECTED_TIMINGS.every(timing => timings.includes(timing));
        Test.assert(hasAllTimings, "既定タイミングがすべて含まれるべき");
    });

    Test.register("EventsManager getRegisteredEvents - 未知タイミングで空配列", () => {
        const EventsManager = LifeSim.modules.EventsManager;
        const events = EventsManager.getRegisteredEvents("unknown_timing_for_test");
        Test.assert(Array.isArray(events), "配列を返すべき");
        Test.assert(events.length === 0, "未知タイミングでは空配列であるべき");
    });

    Test.register("EventsManager execute - 未知タイミングでfalse", () => {
        const EventsManager = LifeSim.modules.EventsManager;
        const executed = EventsManager.execute("unknown_timing_for_test");
        Test.assert(executed === false, "未知タイミングではfalseを返すべき");
    });

    Test.register("EventsManager register - 不正タイミングでエラー", () => {
        const EventsManager = LifeSim.modules.EventsManager;
        let error = null;
        try {
            EventsManager.register("unknown_timing_for_test", {
                id: "events_test_invalid_timing",
                condition: () => true,
            });
        } catch (e) {
            error = e;
        }
        Test.assert(error !== null, "不正タイミングではエラーになるべき");
    });

    Test.register("EventsManager register - 不正commonEventIdでエラー", () => {
        const EventsManager = LifeSim.modules.EventsManager;
        let error = null;
        try {
            EventsManager.register("onWakeUp", {
                id: "events_test_invalid_common_event",
                commonEventId: 0,
                condition: () => true,
            });
        } catch (e) {
            error = e;
        }
        Test.assert(error !== null, "commonEventIdが0以下ならエラーになるべき");
    });

    // --------------------------------------------------
    // 実行/報酬 Tests
    // --------------------------------------------------

    Test.register("EventsManager execute - 報酬のみイベントでステータス加算", () => {
        const EventsManager = LifeSim.modules.EventsManager;
        resetBaseStats();

        EventsManager._events.beforeMorning = [];
        EventsManager.register("beforeMorning", {
            id: "events_test_reward_only",
            kaihenPtGain: 3,
            favorabilityGain: 2,
            condition: () => true,
        });

        const beforeKaihen = LifeSim.modules.Stats.get("kaihenPt");
        const beforeFavorability = LifeSim.modules.Stats.get("favorability");
        const executed = EventsManager.execute("beforeMorning");

        Test.assert(executed === true, "実行されるべき");
        Test.assert(LifeSim.modules.Stats.get("kaihenPt") === beforeKaihen + 3, "kaihenPtが3加算されるべき");
        Test.assert(LifeSim.modules.Stats.get("favorability") === beforeFavorability + 2, "favorabilityが2加算されるべき");
    });

    Test.register("EventsManager execute - playerDateEffects が適用される", () => {
        const EventsManager = LifeSim.modules.EventsManager;
        EventsManager._events.beforeSleep = [];

        const originalGetter = window.getPlayerKiss;
        const originalSetter = window.setPlayerKiss;
        let kissValue = 10;

        window.getPlayerKiss = () => kissValue;
        window.setPlayerKiss = (value) => {
            kissValue = Number(value);
        };

        try {
            EventsManager.register("beforeSleep", {
                id: "events_test_player_date_effects",
                playerDateEffects: { kiss: 4 },
                condition: () => true,
            });

            const executed = EventsManager.execute("beforeSleep");
            Test.assert(executed === true, "実行されるべき");
            Test.assert(kissValue === 14, "kissが4加算されるべき");
        } finally {
            if (originalGetter) {
                window.getPlayerKiss = originalGetter;
            } else {
                delete window.getPlayerKiss;
            }

            if (originalSetter) {
                window.setPlayerKiss = originalSetter;
            } else {
                delete window.setPlayerKiss;
            }
        }
    });

    Test.register("EventsManager execute - onceイベントは1回のみ", () => {
        const EventsManager = LifeSim.modules.EventsManager;
        EventsManager._events.nowSleep = [];

        EventsManager.register("nowSleep", {
            id: "events_test_once_event",
            once: true,
            condition: () => true,
        });

        const first = EventsManager.execute("nowSleep");
        const second = EventsManager.execute("nowSleep");

        Test.assert(first === true, "初回は実行されるべき");
        Test.assert(second === false, "2回目は実行されないべき");
        Test.assert(EventsManager.hasExecutedOnce("events_test_once_event"), "once履歴に記録されるべき");
    });

    Test.register("EventsManager execute - priority:true が優先される", () => {
        const EventsManager = LifeSim.modules.EventsManager;
        resetBaseStats();
        EventsManager._events.onWakeUp = [];

        EventsManager.register("onWakeUp", {
            id: "events_test_normal_priority",
            kaihenPtGain: 1,
            priority: false,
            condition: () => true,
        });

        EventsManager.register("onWakeUp", {
            id: "events_test_high_priority",
            kaihenPtGain: 5,
            priority: true,
            condition: () => true,
        });

        const executed = EventsManager.execute("onWakeUp");
        const currentKaihenPt = LifeSim.modules.Stats.get("kaihenPt");

        Test.assert(executed === true, "実行されるべき");
        Test.assert(currentKaihenPt === 5, "priority:true のイベント報酬が適用されるべき");
    });

    Test.register("EventsManager execute - 条件falseはスキップされる", () => {
        const EventsManager = LifeSim.modules.EventsManager;
        resetBaseStats();
        EventsManager._events.betweenNoonNight = [];

        EventsManager.register("betweenNoonNight", {
            id: "events_test_condition_false",
            kaihenPtGain: 9,
            condition: () => false,
        });

        EventsManager.register("betweenNoonNight", {
            id: "events_test_condition_true",
            kaihenPtGain: 2,
            condition: () => true,
        });

        const executed = EventsManager.execute("betweenNoonNight");
        const currentKaihenPt = LifeSim.modules.Stats.get("kaihenPt");

        Test.assert(executed === true, "実行されるべき");
        Test.assert(currentKaihenPt === 2, "false条件を飛ばして次のイベントが実行されるべき");
    });

    Test.register("EventsManager execute - 発展イベント条件trueなら発展側を実行", () => {
        const EventsManager = LifeSim.modules.EventsManager;
        resetBaseStats();
        EventsManager._events.afterNight = [];

        EventsManager.register("afterNight", {
            id: "events_test_development_true",
            kaihenPtGain: 1,
            favorabilityGain: 1,
            condition: () => true,
            developmentEvent: {
                kaihenPtGain: 4,
                favorabilityGain: 3,
                condition: () => true,
            },
        });

        const executed = EventsManager.execute("afterNight");

        Test.assert(executed === true, "実行されるべき");
        Test.assert(LifeSim.modules.Stats.get("kaihenPt") === 4, "発展イベントのkaihenPtGainが適用されるべき");
        Test.assert(LifeSim.modules.Stats.get("favorability") === 3, "発展イベントのfavorabilityGainが適用されるべき");
    });

    Test.register("EventsManager execute - 発展イベント条件falseなら通常側を実行", () => {
        const EventsManager = LifeSim.modules.EventsManager;
        resetBaseStats();
        EventsManager._events.afterNight = [];

        EventsManager.register("afterNight", {
            id: "events_test_development_false",
            kaihenPtGain: 2,
            favorabilityGain: 1,
            condition: () => true,
            developmentEvent: {
                kaihenPtGain: 8,
                favorabilityGain: 7,
                condition: () => false,
            },
        });

        const executed = EventsManager.execute("afterNight");

        Test.assert(executed === true, "実行されるべき");
        Test.assert(LifeSim.modules.Stats.get("kaihenPt") === 2, "通常イベントのkaihenPtGainが適用されるべき");
        Test.assert(LifeSim.modules.Stats.get("favorability") === 1, "通常イベントのfavorabilityGainが適用されるべき");
    });

    // --------------------------------------------------
    // セーブ/ロード Tests
    // --------------------------------------------------

    Test.register("EventsManager save/load - once履歴を保存復元できる", () => {
        const EventsManager = LifeSim.modules.EventsManager;
        EventsManager._events.nowSleep = [];

        EventsManager.register("nowSleep", {
            id: "events_test_save_once",
            once: true,
            condition: () => true,
        });

        const executed = EventsManager.execute("nowSleep");
        const saveContents = EventsManager.makeSaveContents();

        EventsManager.extractSaveContents(null);
        const afterReset = EventsManager.hasExecutedOnce("events_test_save_once");

        EventsManager.extractSaveContents(saveContents);
        const afterLoad = EventsManager.hasExecutedOnce("events_test_save_once");

        Test.assert(executed === true, "テストイベントが実行されるべき");
        Test.assert(afterReset === false, "初期化後はonce履歴が消えるべき");
        Test.assert(afterLoad === true, "ロード後はonce履歴が復元されるべき");
    });

    Test.register("EventsManager resetDay - executedTodayをクリアする", () => {
        const EventsManager = LifeSim.modules.EventsManager;
        EventsManager._events.beforeMorning = [];

        EventsManager.register("beforeMorning", {
            id: "events_test_reset_day",
            condition: () => true,
        });

        EventsManager.execute("beforeMorning");
        const beforeReset = EventsManager.makeSaveContents();

        EventsManager.resetDay();
        const afterReset = EventsManager.makeSaveContents();

        Test.assert(beforeReset.executedToday.includes("events_test_reset_day"), "実行後はexecutedTodayに記録されるべき");
        Test.assert(afterReset.executedToday.length === 0, "resetDay後はexecutedTodayが空になるべき");
    });

    // --------------------------------------------------
    // YMDR_Events plugin command Tests
    // --------------------------------------------------

    Test.register("Events command - GetEventKaihenPtGain が定義値を返す", () => {
        if (!PluginManager || !PluginManager._commands
            || typeof PluginManager._commands["YMDR_Events:GetEventKaihenPtGain"] !== "function") {
            console.warn("YMDR_Events:GetEventKaihenPtGain command not found, skipping test");
            return;
        }

        const found = findEventByPredicate(event => Number(event.kaihenPtGain || 0) > 0);
        if (!found) {
            console.warn("No event with kaihenPtGain found, skipping test");
            return;
        }

        const variableId = getTestVariableId(1);
        callCommand("GetEventKaihenPtGain", {
            EventId: found.event.id,
            VariableID: String(variableId),
        });
        const actual = $gameVariables.value(variableId);
        const expected = Number(found.event.kaihenPtGain || 0);

        Test.assert(actual === expected,
            `コマンドでkaihenPtGainを正しく取得できるべき (id=${found.event.id}, expected=${expected}, actual=${actual})`);
    });

    Test.register("Events command - GetEventDevelopmentFavorabilityGain が定義値を返す", () => {
        if (!PluginManager || !PluginManager._commands
            || typeof PluginManager._commands["YMDR_Events:GetEventDevelopmentFavorabilityGain"] !== "function") {
            console.warn("YMDR_Events:GetEventDevelopmentFavorabilityGain command not found, skipping test");
            return;
        }

        const found = findEventByPredicate(event => {
            return !!(event.developmentEvent && Number(event.developmentEvent.favorabilityGain || 0) > 0);
        });

        if (!found) {
            console.warn("No development event with favorabilityGain found, skipping test");
            return;
        }

        const variableId = getTestVariableId(2);
        callCommand("GetEventDevelopmentFavorabilityGain", {
            EventId: found.event.id,
            VariableID: String(variableId),
        });
        const actual = $gameVariables.value(variableId);
        const expected = Number(found.event.developmentEvent.favorabilityGain || 0);

        Test.assert(actual === expected,
            `コマンドで発展イベントfavorabilityGainを正しく取得できるべき (id=${found.event.id}, expected=${expected}, actual=${actual})`);
    });

    // --------------------------------------------------
    // データ定義連携 Tests
    // --------------------------------------------------

    Test.register("Events data - timing複数指定イベントが複数タイミングに登録される", () => {
        const EventsManager = LifeSim.modules.EventsManager;
        const idCounts = new Map();

        EventsManager.getAllTimings().forEach(timing => {
            EventsManager.getRegisteredEvents(timing).forEach(event => {
                const current = idCounts.get(event.id) || 0;
                idCounts.set(event.id, current + 1);
            });
        });

        const multiRegistered = Array.from(idCounts.values()).some(count => count >= 2);
        Test.assert(multiRegistered, "同一イベントIDが複数timingに登録されているべき");
    });

})();
