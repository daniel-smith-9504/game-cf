/*:
 * @target MZ
 * @plugindesc 実績テストプラグイン
 * @author yumidora
 *
 * @help YMDR_AchievementTest.js
 *
 * このプラグインは実績のテストを実行する。
 *
 */

(() => {
    'use strict';

    // --------------------------------------------------
    // Dependency check
    // --------------------------------------------------
    if (!window.LifeSim || !LifeSim.flags.coreReady) {
        throw new Error("LifeSim_Core is required for YMDR_AchievementTest");
    }

    const Stats = LifeSim.require("Stats");
    const KaihenManager = LifeSim.require("KaihenManager");

    function withMockAchievementManager(fn) {
        const globalObject = window;
        const prevTorigoya = globalObject.Torigoya;

        const mockCalls = [];
        const mockManager = {
            unlock(key) {
                mockCalls.push(String(key));
                return true;
            },
        };

        globalObject.Torigoya = globalObject.Torigoya || {};
        globalObject.Torigoya.Achievement2 = globalObject.Torigoya.Achievement2 || {};
        globalObject.Torigoya.Achievement2.Manager = mockManager;

        try {
            fn(mockCalls);
        } finally {
            if (prevTorigoya) {
                globalObject.Torigoya = prevTorigoya;
            } else {
                delete globalObject.Torigoya;
            }
        }
    }

    function resetFavorability(value = 0) {
        Stats.define("favorability", value, 0, 100);
        Stats.init();
    }

    function includesAll(calls, expected) {
        return expected.every((key) => calls.includes(key));
    }

    function withMockKaihenState(unlockedCount, totalCount, fn) {
        const prevUnlocked = KaihenManager._unlocked;
        const prevGetAll = KaihenManager.getAll;

        KaihenManager._unlocked = new Set(
            Array.from({ length: unlockedCount }, (_, index) => `mock_kaihen_${index + 1}`)
        );
        KaihenManager.getAll = function() {
            return Array.from({ length: totalCount }, (_, index) => ({ id: `def_kaihen_${index + 1}` }));
        };

        try {
            fn();
        } finally {
            KaihenManager._unlocked = prevUnlocked;
            KaihenManager.getAll = prevGetAll;
        }
    }

    // --------------------------------------------------
    // Favorability achievement tests
    // --------------------------------------------------

    Test.register("Stats Achievement - 好感度19では実績取得しない", () => {
        withMockAchievementManager((calls) => {
            resetFavorability(0);
            Stats.apply({ favorability: 19 });

            Test.assert(calls.length === 0, "好感度19では実績を取得しないべき");
        });
    });

    Test.register("Stats Achievement - 好感度20でfavorability20を取得", () => {
        withMockAchievementManager((calls) => {
            resetFavorability(0);
            Stats.apply({ favorability: 20 });

            Test.assert(calls.includes("favorability20"), "favorability20 を取得するべき");
            Test.assert(!calls.includes("favorability50"), "favorability50 は取得しないべき");
        });
    });

    Test.register("Stats Achievement - 好感度50で20と50を取得", () => {
        withMockAchievementManager((calls) => {
            resetFavorability(0);
            Stats.apply({ favorability: 50 });

            Test.assert(includesAll(calls, ["favorability20", "favorability50"]), "20と50の実績を取得するべき");
            Test.assert(!calls.includes("favorability80"), "favorability80 は取得しないべき");
        });
    });

    Test.register("Stats Achievement - 好感度80で20/50/80を取得", () => {
        withMockAchievementManager((calls) => {
            resetFavorability(0);
            Stats.apply({ favorability: 80 });

            Test.assert(
                includesAll(calls, ["favorability20", "favorability50", "favorability80"]),
                "20/50/80の実績を取得するべき"
            );
            Test.assert(!calls.includes("favorability100"), "favorability100 は取得しないべき");
        });
    });

    Test.register("Stats Achievement - 好感度100で20/50/80/100を取得", () => {
        withMockAchievementManager((calls) => {
            resetFavorability(0);
            Stats.apply({ favorability: 100 });

            Test.assert(
                includesAll(calls, ["favorability20", "favorability50", "favorability80", "favorability100"]),
                "20/50/80/100の実績を取得するべき"
            );
        });
    });

    // --------------------------------------------------
    // Kaihen achievement tests
    // --------------------------------------------------

    Test.register("Kaihen Achievement - 取得数4では実績取得しない", () => {
        withMockAchievementManager((calls) => {
            withMockKaihenState(4, 20, () => {
                KaihenManager.checkAndUnlockKaihenAchievements();
            });

            Test.assert(calls.length === 0, "取得数4では実績を取得しないべき");
        });
    });

    Test.register("Kaihen Achievement - 取得数5でkaihen5を取得", () => {
        withMockAchievementManager((calls) => {
            withMockKaihenState(5, 20, () => {
                KaihenManager.checkAndUnlockKaihenAchievements();
            });

            Test.assert(calls.includes("kaihen5"), "kaihen5 を取得するべき");
            Test.assert(!calls.includes("kaihen10"), "kaihen10 は取得しないべき");
        });
    });

    Test.register("Kaihen Achievement - 取得数10でkaihen5とkaihen10を取得", () => {
        withMockAchievementManager((calls) => {
            withMockKaihenState(10, 20, () => {
                KaihenManager.checkAndUnlockKaihenAchievements();
            });

            Test.assert(includesAll(calls, ["kaihen5", "kaihen10"]), "kaihen5 と kaihen10 を取得するべき");
            Test.assert(!calls.includes("kaihen15"), "kaihen15 は取得しないべき");
        });
    });

    Test.register("Kaihen Achievement - 取得数15でkaihen5/kaihen10/kaihen15を取得", () => {
        withMockAchievementManager((calls) => {
            withMockKaihenState(15, 20, () => {
                KaihenManager.checkAndUnlockKaihenAchievements();
            });

            Test.assert(
                includesAll(calls, ["kaihen5", "kaihen10", "kaihen15"]),
                "kaihen5/kaihen10/kaihen15を取得するべき"
            );
            Test.assert(!calls.includes("kaihenall"), "kaihenall は取得しないべき");
        });
    });

    Test.register("Kaihen Achievement - 全取得でkaihenallを取得", () => {
        withMockAchievementManager((calls) => {
            withMockKaihenState(20, 20, () => {
                KaihenManager.checkAndUnlockKaihenAchievements();
            });

            Test.assert(
                includesAll(calls, ["kaihen5", "kaihen10", "kaihen15", "kaihenall"]),
                "全取得時にkaihen5/kaihen10/kaihen15/kaihenallを取得するべき"
            );
        });
    });
})();
