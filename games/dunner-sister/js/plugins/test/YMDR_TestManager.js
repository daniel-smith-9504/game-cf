/*:
 * @target MZ
 * @plugindesc テストマネージャープラグイン
 * @author yumidora
 *
 * @help YMDR_TestManager.js
 *
 * このプラグインはテスト関連を管理する。
 * 
 *
 */

(() => {
    'use strict';

    // --------------------------------------------------
    // Dependency check
    // --------------------------------------------------
    if (!window.LifeSim || !LifeSim.flags.coreReady) {
        throw new Error("LifeSim_Core is required for LifeSim_TestManager");
    }

    const TestManager = {

        // 登録されたテスト
        _tests: [],

        // 状態バックアップ
        _backup: null,

        // 状態をバックアップ
        _backupState() {
            const backup = {};
            
            // Statsモジュールのバックアップ
            if (LifeSim.modules.Stats) {
                const Stats = LifeSim.modules.Stats;
                backup.stats = {
                    definitions: JSON.parse(JSON.stringify(Stats._stats || {})),
                };
            }
            
            // KaihenManagerモジュールのバックアップ
            if (LifeSim.modules.KaihenManager) {
                const KaihenManager = LifeSim.modules.KaihenManager;
                backup.kaihen = {
                    unlocked: new Set(KaihenManager._unlocked || []),
                };
            }
            
            // Timeモジュールのバックアップ
            if (LifeSim.modules.Time) {
                const Time = LifeSim.modules.Time;
                backup.time = {
                    day: Time._day,
                    slot: Time._slot,
                };
            }

            // EventsManagerモジュールのバックアップ
            if (LifeSim.modules.EventsManager) {
                const EventsManager = LifeSim.modules.EventsManager;
                const events = EventsManager._events || {};
                const eventsBackup = {};
                Object.keys(events).forEach(timing => {
                    eventsBackup[timing] = Array.isArray(events[timing])
                        ? events[timing].slice()
                        : [];
                });
                backup.events = {
                    events: eventsBackup,
                    executedToday: new Set(EventsManager._executedToday || []),
                    executedOnce: new Set(EventsManager._executedOnce || []),
                };
            }
            
            return backup;
        },

        // 状態を復元
        _restoreState(backup) {
            if (!backup) return;
            
            // Statsモジュールの復元
            if (backup.stats && LifeSim.modules.Stats) {
                const Stats = LifeSim.modules.Stats;
                Stats._stats = JSON.parse(JSON.stringify(backup.stats.definitions));
            }
            
            // KaihenManagerモジュールの復元
            if (backup.kaihen && LifeSim.modules.KaihenManager) {
                const KaihenManager = LifeSim.modules.KaihenManager;
                KaihenManager._unlocked = new Set(backup.kaihen.unlocked);
            }
            
            // Timeモジュールの復元
            if (backup.time && LifeSim.modules.Time) {
                const Time = LifeSim.modules.Time;
                Time._day = backup.time.day;
                Time._slot = backup.time.slot;
            }

            // EventsManagerモジュールの復元
            if (backup.events && LifeSim.modules.EventsManager) {
                const EventsManager = LifeSim.modules.EventsManager;
                EventsManager._events = backup.events.events;
                EventsManager._executedToday = new Set(backup.events.executedToday);
                EventsManager._executedOnce = new Set(backup.events.executedOnce);
            }
        },

        // テストを登録（実行はしない）
        register(name, fn) {
            this._tests.push({ name, fn });
        },

        // 個別のテストを実行
        run(name, fn) {
            // テスト実行前に状態をバックアップ
            const backup = this._backupState();
            
            try {
                fn();
                console.log(`%c✔ ${name}`, "color:green");
                return true;
            } catch (e) {
                console.error(`✘ ${name}`, e);
                return false;
            } finally {
                // テスト実行後に状態を復元
                this._restoreState(backup);
            }
        },

        // すべてのテストを実行
        runAll() {
            console.log(`%c=== Running ${this._tests.length} tests ===`, "color:cyan;font-weight:bold");
            
            let passed = 0;
            let failed = 0;
            
            for (const test of this._tests) {
                const success = this.run(test.name, test.fn);
                if (success) {
                    passed++;
                } else {
                    failed++;
                }
            }
            
            console.log(`%c=== Test Results: ${passed} passed, ${failed} failed ===`, 
                failed === 0 ? "color:green;font-weight:bold" : "color:orange;font-weight:bold");
        },

        // 特定のモジュールのテストのみ実行
        runModule(moduleName) {
            const moduleTests = this._tests.filter(t => t.name.includes(moduleName));
            
            if (moduleTests.length === 0) {
                console.warn(`No tests found for module: ${moduleName}`);
                return;
            }
            
            console.log(`%c=== Running ${moduleTests.length} tests for ${moduleName} ===`, "color:cyan;font-weight:bold");
            
            let passed = 0;
            let failed = 0;
            
            for (const test of moduleTests) {
                const success = this.run(test.name, test.fn);
                if (success) {
                    passed++;
                } else {
                    failed++;
                }
            }
            
            console.log(`%c=== ${moduleName} Results: ${passed} passed, ${failed} failed ===`, 
                failed === 0 ? "color:green;font-weight:bold" : "color:orange;font-weight:bold");
        },

        // 登録されているテスト一覧を表示
        list() {
            console.log(`%c=== Registered Tests (${this._tests.length}) ===`, "color:cyan");
            this._tests.forEach((test, index) => {
                console.log(`${index + 1}. ${test.name}`);
            });
        },

        // テストをクリア
        clear() {
            this._tests = [];
            console.log("All tests cleared");
        },

        assert(cond, msg = "Assertion failed") {
            if (!cond) throw new Error(msg);
        },
    };

    window.Test = TestManager;

    // グローバルコマンド（コンソールから実行用）
    window.runTests = () => TestManager.runAll();
    window.runTestModule = (moduleName) => TestManager.runModule(moduleName);
    window.listTests = () => TestManager.list();

    console.log("%cTest Manager loaded. Use runTests() to run all tests, or runTestModule('Stats') to run specific module tests.", "color:cyan");

})();

