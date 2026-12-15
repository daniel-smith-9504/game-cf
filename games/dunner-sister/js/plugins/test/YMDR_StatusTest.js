/*:
 * @target MZ
 * @plugindesc ステータステストプラグイン
 * @author yumidora
 *
 * @help YMDR_StatusTest.js
 *
 * このプラグインはステータスのテストを管理する。
 * 
 *
 */

(() => {
    'use strict';

    // --------------------------------------------------
    // Dependency check
    // --------------------------------------------------
    if (!window.LifeSim || !LifeSim.flags.coreReady) {
        throw new Error("LifeSim_Core is required for LifeSim_StatusTest");
    }

    // --------------------------------------------------
    // stamina Tests
    // --------------------------------------------------
    
    Test.register("Stats stamina - 初期値が正しく設定される", () => {
        const Stats = LifeSim.modules.Stats;
        Stats.define("stamina", 50, 0, 100);
        Test.assert(Stats.get("stamina") === 50, "初期値は50であるべき");
    });

    Test.register("Stats stamina - apply で値が増加する", () => {
        const Stats = LifeSim.modules.Stats;
        Stats.define("stamina", 50, 0, 100);
        Stats.apply({"stamina": 20});
        Test.assert(Stats.get("stamina") === 70, "50 + 20 = 70であるべき");
    });

    Test.register("Stats stamina - apply で値が減少する", () => {
        const Stats = LifeSim.modules.Stats;
        Stats.define("stamina", 50, 0, 100);
        Stats.apply({"stamina": -20});
        Test.assert(Stats.get("stamina") === 30, "50 - 20 = 30であるべき");
    });

    Test.register("Stats stamina - 最大値でクランプされる", () => {
        const Stats = LifeSim.modules.Stats;
        Stats.define("stamina", 50, 0, 100);
        Stats.apply({"stamina": 60});
        Test.assert(Stats.get("stamina") === 100, "50 + 60は100でクランプされるべき");
    });

    Test.register("Stats stamina - 最小値でクランプされる", () => {
        const Stats = LifeSim.modules.Stats;
        Stats.define("stamina", 50, 0, 100);
        Stats.apply({"stamina": -60});
        Test.assert(Stats.get("stamina") === 0, "50 - 60は0でクランプされるべき");
    });

    Test.register("Stats stamina - 境界値テスト（最大値）", () => {
        const Stats = LifeSim.modules.Stats;
        Stats.define("stamina", 100, 0, 100);
        Stats.apply({"stamina": 10});
        Test.assert(Stats.get("stamina") === 100, "最大値100を超えないべき");
    });

    Test.register("Stats stamina - 境界値テスト（最小値）", () => {
        const Stats = LifeSim.modules.Stats;
        Stats.define("stamina", 0, 0, 100);
        Stats.apply({"stamina": -10});
        Test.assert(Stats.get("stamina") === 0, "最小値0を下回らないべき");
    });

    Test.register("Stats stamina - 複数回のapplyが累積される", () => {
        const Stats = LifeSim.modules.Stats;
        Stats.define("stamina", 50, 0, 100);
        Stats.apply({"stamina": 10});
        Stats.apply({"stamina": 15});
        Stats.apply({"stamina": -5});
        Test.assert(Stats.get("stamina") === 70, "50 + 10 + 15 - 5 = 70であるべき");
    });

    Test.register("Stats stamina - init で初期値に戻る", () => {
        const Stats = LifeSim.modules.Stats;
        Stats.define("stamina", 50, 0, 100);
        Stats.apply({"stamina": 30});
        Stats.init("stamina");
        Test.assert(Stats.get("stamina") === 50, "initで初期値50に戻るべき");
    });

    Test.register("Stats stamina - ゼロ値の適用", () => {
        const Stats = LifeSim.modules.Stats;
        Stats.define("stamina", 50, 0, 100);
        Stats.apply({"stamina": 0});
        Test.assert(Stats.get("stamina") === 50, "0を適用しても値は変わらないべき");
    });

    Test.register("Stats stamina - 大きな正の値の適用", () => {
        const Stats = LifeSim.modules.Stats;
        Stats.define("stamina", 10, 0, 100);
        Stats.apply({"stamina": 1000});
        Test.assert(Stats.get("stamina") === 100, "大きな値でも100にクランプされるべき");
    });

    Test.register("Stats stamina - 大きな負の値の適用", () => {
        const Stats = LifeSim.modules.Stats;
        Stats.define("stamina", 90, 0, 100);
        Stats.apply({"stamina": -1000});
        Test.assert(Stats.get("stamina") === 0, "大きな負の値でも0にクランプされるべき");
    });

    // --------------------------------------------------
    // max/min Tests
    // --------------------------------------------------

    Test.register("Stats max - 最大値を正しく取得", () => {
        const Stats = LifeSim.modules.Stats;
        Stats.define("stamina", 50, 0, 100);
        Test.assert(Stats.max("stamina") === 100, "最大値は100であるべき");
    });

    Test.register("Stats min - 最小値を正しく取得", () => {
        const Stats = LifeSim.modules.Stats;
        Stats.define("stamina", 50, 0, 100);
        Test.assert(Stats.min("stamina") === 0, "最小値は0であるべき");
    });

    Test.register("Stats max - Infinityの最大値", () => {
        const Stats = LifeSim.modules.Stats;
        Stats.define("money", 1000);
        Test.assert(Stats.max("money") === Infinity, "デフォルトの最大値はInfinityであるべき");
    });

    // --------------------------------------------------
    // canPay Tests
    // --------------------------------------------------

    Test.register("Stats canPay - 単一ステータスで支払い可能", () => {
        const Stats = LifeSim.modules.Stats;
        Stats.define("money", 100, 0, Infinity);
        Test.assert(Stats.canPay({"money": 50}), "100 >= 50なので支払い可能");
    });

    Test.register("Stats canPay - 単一ステータスで支払い不可", () => {
        const Stats = LifeSim.modules.Stats;
        Stats.define("money", 100, 0, Infinity);
        Test.assert(!Stats.canPay({"money": 150}), "100 < 150なので支払い不可");
    });

    Test.register("Stats canPay - 複数ステータスで全て支払い可能", () => {
        const Stats = LifeSim.modules.Stats;
        Stats.define("money", 100, 0, Infinity);
        Stats.define("stamina", 50, 0, 100);
        Test.assert(Stats.canPay({"money": 50, "stamina": 30}), "両方とも十分なので支払い可能");
    });

    Test.register("Stats canPay - 複数ステータスで一部不足", () => {
        const Stats = LifeSim.modules.Stats;
        Stats.define("money", 100, 0, Infinity);
        Stats.define("stamina", 50, 0, 100);
        Test.assert(!Stats.canPay({"money": 50, "stamina": 60}), "staminaが不足するので支払い不可");
    });

    Test.register("Stats canPay - 複数ステータスで全て不足", () => {
        const Stats = LifeSim.modules.Stats;
        Stats.define("money", 100, 0, Infinity);
        Stats.define("stamina", 50, 0, 100);
        Test.assert(!Stats.canPay({"money": 150, "stamina": 60}), "両方とも不足するので支払い不可");
    });

    Test.register("Stats canPay - 境界値テスト（ちょうど足りる）", () => {
        const Stats = LifeSim.modules.Stats;
        Stats.define("money", 100, 0, Infinity);
        Test.assert(Stats.canPay({"money": 100}), "ちょうど100なので支払い可能");
    });

    Test.register("Stats canPay - 境界値テスト（1足りない）", () => {
        const Stats = LifeSim.modules.Stats;
        Stats.define("money", 100, 0, Infinity);
        Test.assert(!Stats.canPay({"money": 101}), "1足りないので支払い不可");
    });

    // --------------------------------------------------
    // init Tests
    // --------------------------------------------------

    Test.register("Stats init - 全ステータスが初期値に戻る", () => {
        const Stats = LifeSim.modules.Stats;
        Stats.define("stamina", 50, 0, 100);
        Stats.define("money", 1000, 0, Infinity);
        Stats.apply({"stamina": 30, "money": 500});
        Stats.init();
        Test.assert(Stats.get("stamina") === 50 && Stats.get("money") === 1000, "全ステータスが初期値に戻るべき");
    });

    // --------------------------------------------------
    // Multiple Stats Tests
    // --------------------------------------------------

    Test.register("Stats apply - 複数ステータスを同時に変更", () => {
        const Stats = LifeSim.modules.Stats;
        Stats.define("stamina", 50, 0, 100);
        Stats.define("money", 1000, 0, Infinity);
        Stats.apply({"stamina": 20, "money": -300});
        Test.assert(Stats.get("stamina") === 70 && Stats.get("money") === 700, "複数ステータスが同時に変更されるべき");
    });

    Test.register("Stats apply - 一方がクランプされても他方は正常", () => {
        const Stats = LifeSim.modules.Stats;
        Stats.define("stamina", 90, 0, 100);
        Stats.define("money", 1000, 0, Infinity);
        Stats.apply({"stamina": 50, "money": 500});
        Test.assert(Stats.get("stamina") === 100 && Stats.get("money") === 1500, "staminaはクランプ、moneyは通常加算");
    });

    // --------------------------------------------------
    // Error Tests
    // --------------------------------------------------

    Test.register("Stats get - 存在しないキーでエラー", () => {
        const Stats = LifeSim.modules.Stats;
        let error = null;
        try {
            Stats.get("nonexistent");
        } catch (e) {
            error = e;
        }
        Test.assert(error !== null, "存在しないキーでエラーが発生するべき");
    });

    Test.register("Stats apply - 存在しないキーでエラー", () => {
        const Stats = LifeSim.modules.Stats;
        let error = null;
        try {
            Stats.apply({"nonexistent": 10});
        } catch (e) {
            error = e;
        }
        Test.assert(error !== null, "存在しないキーでエラーが発生するべき");
    });

    Test.register("Stats max - 存在しないキーでエラー", () => {
        const Stats = LifeSim.modules.Stats;
        let error = null;
        try {
            Stats.max("nonexistent");
        } catch (e) {
            error = e;
        }
        Test.assert(error !== null, "存在しないキーでエラーが発生するべき");
    });

    Test.register("Stats min - 存在しないキーでエラー", () => {
        const Stats = LifeSim.modules.Stats;
        let error = null;
        try {
            Stats.min("nonexistent");
        } catch (e) {
            error = e;
        }
        Test.assert(error !== null, "存在しないキーでエラーが発生するべき");
    });

})();

