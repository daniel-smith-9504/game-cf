/*:
 * @target MZ
 * @plugindesc 常識改変管理テストプラグイン
 * @author yumidora
 *
 * @help YMDR_KaihenTest.js
 *
 * このプラグインは常識改変管理のテストを実行する。
 * 
 *
 */

(() => {
    'use strict';

    // --------------------------------------------------
    // Dependency check
    // --------------------------------------------------
    if (!window.LifeSim || !LifeSim.flags.coreReady) {
        throw new Error("LifeSim_Core is required for LifeSim_KaihenTest");
    }

        // --------------------------------------------------
    // Helper Functions
    // --------------------------------------------------
    
    // 前提条件なしのkaihenを探す
    const findKaihenWithoutRequires = () => {
        const KaihenManager = LifeSim.modules.KaihenManager;
        const all = KaihenManager.getAll();
        for (const kaihen of all) {
            if (!kaihen.requires || kaihen.requires.length === 0) {
                return kaihen;
            }
        }
        return null;
    };

    // 前提条件ありのkaihenを探す
    const findKaihenWithRequires = () => {
        const KaihenManager = LifeSim.modules.KaihenManager;
        const all = KaihenManager.getAll();
        for (const kaihen of all) {
            if (kaihen.requires && kaihen.requires.length > 0) {
                return kaihen;
            }
        }
        return null;
    };

    // 特定のカテゴリを探す
    const findCategories = () => {
        const KaihenManager = LifeSim.modules.KaihenManager;
        const all = KaihenManager.getAll();
        const categories = new Set();
        for (const kaihen of all) {
            if (kaihen.category) {
                categories.add(kaihen.category);
            }
        }
        return Array.from(categories);
    };

    // --------------------------------------------------
    // get Tests
    // --------------------------------------------------

    Test.register("KaihenManager get - 存在するkaihenを取得", () => {
        const KaihenManager = LifeSim.modules.KaihenManager;
        const all = KaihenManager.getAll();
        
        if (all.length === 0) {
            console.warn("No kaihen definitions found, skipping test");
            return;
        }
        
        const firstId = all[0].id;
        const kaihen = KaihenManager.get(firstId);
        Test.assert(kaihen !== null && kaihen !== undefined, "存在するkaihenが取得できるべき");
        Test.assert(kaihen.id === firstId, "取得したkaihenのIDが一致するべき");
    });

    Test.register("KaihenManager get - 存在しないキーでundefined", () => {
        const KaihenManager = LifeSim.modules.KaihenManager;
        const kaihen = KaihenManager.get("nonexistent_kaihen_12345");
        Test.assert(kaihen === undefined, "存在しないキーでundefinedが返るべき");
    });

    // --------------------------------------------------
    // getAll Tests
    // --------------------------------------------------

    Test.register("KaihenManager getAll - 配列を返す", () => {
        const KaihenManager = LifeSim.modules.KaihenManager;
        const all = KaihenManager.getAll();
        Test.assert(Array.isArray(all), "配列を返すべき");
        Test.assert(all.length > 0, "少なくとも1つのkaihenが定義されているべき");
    });

    Test.register("KaihenManager getAll - 各要素が必要なプロパティを持つ", () => {
        const KaihenManager = LifeSim.modules.KaihenManager;
        const all = KaihenManager.getAll();
        
        if (all.length === 0) {
            console.warn("No kaihen definitions found, skipping test");
            return;
        }
        
        const kaihen = all[0];
        Test.assert(
            kaihen.id && kaihen.name && kaihen.description !== undefined && 
            typeof kaihen.cost === "number" && Array.isArray(kaihen.requires),
            "各kaihenがid, name, description, cost, requiresを持つべき"
        );
    });

    // --------------------------------------------------
    // getByCategory Tests
    // --------------------------------------------------

    Test.register("KaihenManager getByCategory - カテゴリフィルタリング", () => {
        const KaihenManager = LifeSim.modules.KaihenManager;
        const categories = findCategories();
        
        if (categories.length === 0) {
            console.warn("No categories found, skipping test");
            return;
        }
        
        const category = categories[0];
        const filtered = KaihenManager.getByCategory(category);
        
        Test.assert(Array.isArray(filtered), "配列を返すべき");
        Test.assert(
            filtered.every(k => k.category === category),
            "すべてのkaihenが指定したカテゴリを持つべき"
        );
    });

    Test.register("KaihenManager getByCategory - 存在しないカテゴリで空配列", () => {
        const KaihenManager = LifeSim.modules.KaihenManager;
        const filtered = KaihenManager.getByCategory("nonexistent_category_12345");
        Test.assert(Array.isArray(filtered) && filtered.length === 0, "存在しないカテゴリで空配列を返すべき");
    });

    // --------------------------------------------------
    // init Tests
    // --------------------------------------------------

    Test.register("KaihenManager init - 初期化後は未取得状態", () => {
        const KaihenManager = LifeSim.modules.KaihenManager;
        const all = KaihenManager.getAll();
        
        if (all.length === 0) {
            console.warn("No kaihen definitions found, skipping test");
            return;
        }
        
        KaihenManager.init();
        
        const unlocked = KaihenManager.listUnlocked();
        Test.assert(unlocked.length === 0, "初期化後は取得済みkaihenがないべき");
        Test.assert(!KaihenManager.isUnlocked(all[0].id), "初期化後はどのkaihenも未取得であるべき");
    });

    // --------------------------------------------------
    // isUnlocked Tests
    // --------------------------------------------------

    Test.register("KaihenManager isUnlocked - 初期状態では未取得", () => {
        const KaihenManager = LifeSim.modules.KaihenManager;
        const Stats = LifeSim.modules.Stats;
        
        KaihenManager.init();
        Stats.define("kaihenPt", 1000, 0, Infinity);
        Stats.init();
        
        const kaihen = findKaihenWithoutRequires();
        if (!kaihen) {
            console.warn("No kaihen without requires found, skipping test");
            return;
        }
        
        Test.assert(!KaihenManager.isUnlocked(kaihen.id), "初期状態では未取得であるべき");
    });

    Test.register("KaihenManager isUnlocked - unlock後は取得済み", () => {
        const KaihenManager = LifeSim.modules.KaihenManager;
        const Stats = LifeSim.modules.Stats;
        
        KaihenManager.init();
        Stats.define("kaihenPt", 1000, 0, Infinity);
        Stats.init();
        
        const kaihen = findKaihenWithoutRequires();
        if (!kaihen) {
            console.warn("No kaihen without requires found, skipping test");
            return;
        }
        
        KaihenManager.unlock(kaihen.id);
        Test.assert(KaihenManager.isUnlocked(kaihen.id), "unlock後は取得済みであるべき");
    });

    // --------------------------------------------------
    // canUnlock Tests
    // --------------------------------------------------

    Test.register("KaihenManager canUnlock - 前提条件なしで十分なコストがあれば可能", () => {
        const KaihenManager = LifeSim.modules.KaihenManager;
        const Stats = LifeSim.modules.Stats;
        
        KaihenManager.init();
        
        const kaihen = findKaihenWithoutRequires();
        if (!kaihen) {
            console.warn("No kaihen without requires found, skipping test");
            return;
        }
        
        Stats.define("kaihenPt", kaihen.cost, 0, Infinity);
        Stats.init();
        
        Test.assert(KaihenManager.canUnlock(kaihen.id), "前提条件なしでコストが足りればcanUnlockがtrueであるべき");
    });

    Test.register("KaihenManager canUnlock - コスト不足で不可能", () => {
        const KaihenManager = LifeSim.modules.KaihenManager;
        const Stats = LifeSim.modules.Stats;
        
        KaihenManager.init();
        
        const kaihen = findKaihenWithoutRequires();
        if (!kaihen) {
            console.warn("No kaihen without requires found, skipping test");
            return;
        }
        
        Stats.define("kaihenPt", kaihen.cost - 1, 0, Infinity);
        Stats.init();
        
        Test.assert(!KaihenManager.canUnlock(kaihen.id), "コスト不足でcanUnlockがfalseであるべき");
    });

    Test.register("KaihenManager canUnlock - 前提条件未満で不可能", () => {
        const KaihenManager = LifeSim.modules.KaihenManager;
        const Stats = LifeSim.modules.Stats;
        
        KaihenManager.init();
        
        const kaihen = findKaihenWithRequires();
        if (!kaihen) {
            console.warn("No kaihen with requires found, skipping test");
            return;
        }
        
        Stats.define("kaihenPt", kaihen.cost, 0, Infinity);
        Stats.init();
        
        Test.assert(!KaihenManager.canUnlock(kaihen.id), "前提条件が満たされていない場合canUnlockがfalseであるべき");
    });

    Test.register("KaihenManager canUnlock - 既に取得済みで不可能", () => {
        const KaihenManager = LifeSim.modules.KaihenManager;
        const Stats = LifeSim.modules.Stats;
        
        KaihenManager.init();
        
        const kaihen = findKaihenWithoutRequires();
        if (!kaihen) {
            console.warn("No kaihen without requires found, skipping test");
            return;
        }
        
        Stats.define("kaihenPt", kaihen.cost * 2, 0, Infinity);
        Stats.init();
        
        KaihenManager.unlock(kaihen.id);
        
        Test.assert(!KaihenManager.canUnlock(kaihen.id), "既に取得済みの場合canUnlockがfalseであるべき");
    });

    Test.register("KaihenManager canUnlock - 存在しないkaihenでfalse", () => {
        const KaihenManager = LifeSim.modules.KaihenManager;
        const Stats = LifeSim.modules.Stats;
        
        KaihenManager.init();
        Stats.define("kaihenPt", 1000, 0, Infinity);
        Stats.init();
        
        Test.assert(!KaihenManager.canUnlock("nonexistent_kaihen_12345"), "存在しないkaihenでcanUnlockがfalseであるべき");
    });

    Test.register("KaihenManager isTrialLocked - 体験版で許可されたkaihenは解除される", () => {
        const KaihenManager = LifeSim.modules.KaihenManager;
        const originalTrialBuild = LifeSim.flags.isTrialBuild;
        const kaihen = KaihenManager.get("kaihen_013");

        if (!kaihen) {
            console.warn("kaihen_013 not found, skipping test");
            return;
        }

        try {
            LifeSim.flags.isTrialBuild = true;
            Test.assert(KaihenManager.isTrialLocked(kaihen.id) === false, "trialAvailable=true のkaihenは体験版でロックされないべき");
        } finally {
            LifeSim.flags.isTrialBuild = originalTrialBuild;
        }
    });

    // --------------------------------------------------
    // unlock Tests
    // --------------------------------------------------

    Test.register("KaihenManager unlock - 正常に取得", () => {
        const KaihenManager = LifeSim.modules.KaihenManager;
        const Stats = LifeSim.modules.Stats;
        
        KaihenManager.init();
        
        const kaihen = findKaihenWithoutRequires();
        if (!kaihen) {
            console.warn("No kaihen without requires found, skipping test");
            return;
        }
        
        Stats.define("kaihenPt", kaihen.cost, 0, Infinity);
        Stats.init();
        
        const success = KaihenManager.unlock(kaihen.id);
        
        Test.assert(success === true, "取得が成功するべき");
        Test.assert(KaihenManager.isUnlocked(kaihen.id), "取得後はisUnlockedがtrueであるべき");
    });

    Test.register("KaihenManager unlock - コストが消費される", () => {
        const KaihenManager = LifeSim.modules.KaihenManager;
        const Stats = LifeSim.modules.Stats;
        
        KaihenManager.init();
        
        const kaihen = findKaihenWithoutRequires();
        if (!kaihen) {
            console.warn("No kaihen without requires found, skipping test");
            return;
        }
        
        const initialPt = kaihen.cost + 10;
        Stats.define("kaihenPt", initialPt, 0, Infinity);
        Stats.init();
        
        KaihenManager.unlock(kaihen.id);
        const afterPt = Stats.get("kaihenPt");
        
        Test.assert(afterPt === initialPt - kaihen.cost, "コストが正しく消費されるべき");
    });

    Test.register("KaihenManager unlock - コスト不足で失敗", () => {
        const KaihenManager = LifeSim.modules.KaihenManager;
        const Stats = LifeSim.modules.Stats;
        
        KaihenManager.init();
        
        const kaihen = findKaihenWithoutRequires();
        if (!kaihen) {
            console.warn("No kaihen without requires found, skipping test");
            return;
        }
        
        Stats.define("kaihenPt", kaihen.cost - 1, 0, Infinity);
        Stats.init();
        
        const success = KaihenManager.unlock(kaihen.id);
        
        Test.assert(success === false, "コスト不足で失敗するべき");
        Test.assert(!KaihenManager.isUnlocked(kaihen.id), "失敗時は取得されないべき");
    });

    Test.register("KaihenManager unlock - 前提条件不足で失敗", () => {
        const KaihenManager = LifeSim.modules.KaihenManager;
        const Stats = LifeSim.modules.Stats;
        
        KaihenManager.init();
        
        const kaihen = findKaihenWithRequires();
        if (!kaihen) {
            console.warn("No kaihen with requires found, skipping test");
            return;
        }
        
        Stats.define("kaihenPt", kaihen.cost, 0, Infinity);
        Stats.init();
        
        const success = KaihenManager.unlock(kaihen.id);
        
        Test.assert(success === false, "前提条件不足で失敗するべき");
        Test.assert(!KaihenManager.isUnlocked(kaihen.id), "失敗時は取得されないべき");
    });

    Test.register("KaihenManager unlock - 二重取得を防ぐ", () => {
        const KaihenManager = LifeSim.modules.KaihenManager;
        const Stats = LifeSim.modules.Stats;
        
        KaihenManager.init();
        
        const kaihen = findKaihenWithoutRequires();
        if (!kaihen) {
            console.warn("No kaihen without requires found, skipping test");
            return;
        }
        
        Stats.define("kaihenPt", kaihen.cost * 2, 0, Infinity);
        Stats.init();
        
        const success1 = KaihenManager.unlock(kaihen.id);
        const success2 = KaihenManager.unlock(kaihen.id);
        
        Test.assert(success1 === true && success2 === false, "二重取得は防がれるべき");
    });

    Test.register("KaihenManager unlock - 前提条件が満たされれば取得可能", () => {
        const KaihenManager = LifeSim.modules.KaihenManager;
        const Stats = LifeSim.modules.Stats;
        
        KaihenManager.init();
        
        const kaihenWithReq = findKaihenWithRequires();
        if (!kaihenWithReq) {
            console.warn("No kaihen with requires found, skipping test");
            return;
        }
        
        const requiredId = kaihenWithReq.requires[0];
        const requiredKaihen = KaihenManager.get(requiredId);
        
        if (!requiredKaihen) {
            console.warn("Required kaihen not found, skipping test");
            return;
        }
        
        // 十分なポイントを設定
        const totalCost = requiredKaihen.cost + kaihenWithReq.cost;
        Stats.define("kaihenPt", totalCost, 0, Infinity);
        Stats.init();
        
        // 前提条件を取得
        KaihenManager.unlock(requiredId);
        
        // 本体を取得
        const success = KaihenManager.unlock(kaihenWithReq.id);
        
        Test.assert(success === true, "前提条件が満たされれば取得できるべき");
        Test.assert(KaihenManager.isUnlocked(kaihenWithReq.id), "取得後はisUnlockedがtrueであるべき");
    });

    // --------------------------------------------------
    // listAvailable Tests
    // --------------------------------------------------

    Test.register("KaihenManager listAvailable - 配列を返す", () => {
        const KaihenManager = LifeSim.modules.KaihenManager;
        const Stats = LifeSim.modules.Stats;
        
        KaihenManager.init();
        Stats.define("kaihenPt", 1000, 0, Infinity);
        Stats.init();
        
        const available = KaihenManager.listAvailable();
        Test.assert(Array.isArray(available), "配列を返すべき");
    });

    Test.register("KaihenManager listAvailable - 取得可能なkaihenのみを返す", () => {
        const KaihenManager = LifeSim.modules.KaihenManager;
        const Stats = LifeSim.modules.Stats;
        
        KaihenManager.init();
        Stats.define("kaihenPt", 0, 0, Infinity);
        Stats.init();
        
        const available = KaihenManager.listAvailable();
        
        // コスト0のkaihenがない限り、ポイント0では何も取得できないはず
        Test.assert(
            available.every(k => k.cost === 0),
            "kaihenPt=0の場合、コスト0のkaihenのみが取得可能であるべき"
        );
    });

    Test.register("KaihenManager listAvailable - canAffordフラグが正しい", () => {
        const KaihenManager = LifeSim.modules.KaihenManager;
        const Stats = LifeSim.modules.Stats;
        
        KaihenManager.init();
        
        const kaihen = findKaihenWithoutRequires();
        if (!kaihen) {
            console.warn("No kaihen without requires found, skipping test");
            return;
        }
        
        // ちょうど足りる量を設定
        Stats.define("kaihenPt", kaihen.cost, 0, Infinity);
        Stats.init();
        
        const available = KaihenManager.listAvailable();
        const item = available.find(k => k.id === kaihen.id);
        
        if (item) {
            Test.assert(item.canAfford === true, "コストが足りればcanAffordがtrueであるべき");
        }
    });

    // --------------------------------------------------
    // listUnlocked Tests
    // --------------------------------------------------

    Test.register("KaihenManager listUnlocked - 初期状態で空配列", () => {
        const KaihenManager = LifeSim.modules.KaihenManager;
        
        KaihenManager.init();
        
        const unlocked = KaihenManager.listUnlocked();
        Test.assert(Array.isArray(unlocked) && unlocked.length === 0, "初期状態で空配列を返すべき");
    });

    Test.register("KaihenManager listUnlocked - unlock後に取得済みkaihenを返す", () => {
        const KaihenManager = LifeSim.modules.KaihenManager;
        const Stats = LifeSim.modules.Stats;
        
        KaihenManager.init();
        
        const kaihen = findKaihenWithoutRequires();
        if (!kaihen) {
            console.warn("No kaihen without requires found, skipping test");
            return;
        }
        
        Stats.define("kaihenPt", kaihen.cost, 0, Infinity);
        Stats.init();
        
        KaihenManager.unlock(kaihen.id);
        
        const unlocked = KaihenManager.listUnlocked();
        
        Test.assert(unlocked.length === 1, "1つ取得後は配列の長さが1であるべき");
        Test.assert(unlocked[0].id === kaihen.id, "取得したkaihenが含まれるべき");
    });

    // --------------------------------------------------
    // saveData Tests
    // --------------------------------------------------

    Test.register("KaihenManager getSaveData - セーブデータを返す", () => {
        const KaihenManager = LifeSim.modules.KaihenManager;
        
        KaihenManager.init();
        
        const saveData = KaihenManager.getSaveData();
        
        Test.assert(saveData !== null && typeof saveData === "object", "オブジェクトを返すべき");
        Test.assert(Array.isArray(saveData.unlocked), "unlockedプロパティが配列であるべき");
    });

    Test.register("KaihenManager loadSaveData - セーブデータから復元", () => {
        const KaihenManager = LifeSim.modules.KaihenManager;
        const Stats = LifeSim.modules.Stats;
        
        KaihenManager.init();
        
        const kaihen = findKaihenWithoutRequires();
        if (!kaihen) {
            console.warn("No kaihen without requires found, skipping test");
            return;
        }
        
        Stats.define("kaihenPt", kaihen.cost, 0, Infinity);
        Stats.init();
        
        // 取得してセーブ
        KaihenManager.unlock(kaihen.id);
        const saveData = KaihenManager.getSaveData();
        
        // 初期化してロード
        KaihenManager.init();
        KaihenManager.loadSaveData(saveData);
        
        Test.assert(KaihenManager.isUnlocked(kaihen.id), "ロード後も取得状態が復元されるべき");
    });

    Test.register("KaihenManager loadSaveData - nullで初期化", () => {
        const KaihenManager = LifeSim.modules.KaihenManager;
        const Stats = LifeSim.modules.Stats;
        
        const kaihen = findKaihenWithoutRequires();
        if (!kaihen) {
            console.warn("No kaihen without requires found, skipping test");
            return;
        }
        
        Stats.define("kaihenPt", kaihen.cost, 0, Infinity);
        Stats.init();
        
        // 取得
        KaihenManager.unlock(kaihen.id);
        
        // nullでロード
        KaihenManager.loadSaveData(null);
        
        Test.assert(!KaihenManager.isUnlocked(kaihen.id), "nullでロードすると初期化されるべき");
    });

    // --------------------------------------------------
    // Complex Scenario Tests
    // --------------------------------------------------

    Test.register("KaihenManager - 複雑なシナリオ：連鎖的な前提条件", () => {
        const KaihenManager = LifeSim.modules.KaihenManager;
        const Stats = LifeSim.modules.Stats;
        
        KaihenManager.init();
        
        // 前提条件を持つkaihenを探す
        const kaihenWithReq = findKaihenWithRequires();
        if (!kaihenWithReq) {
            console.warn("No kaihen with requires found, skipping test");
            return;
        }
        
        const requiredId = kaihenWithReq.requires[0];
        const requiredKaihen = KaihenManager.get(requiredId);
        
        if (!requiredKaihen) {
            console.warn("Required kaihen not found, skipping test");
            return;
        }
        
        // 十分なポイントを設定
        const totalCost = requiredKaihen.cost + kaihenWithReq.cost;
        Stats.define("kaihenPt", totalCost, 0, Infinity);
        Stats.init();
        
        // 前提条件なしでは取得できない
        const canUnlockBefore = KaihenManager.canUnlock(kaihenWithReq.id);
        
        // 前提条件を取得
        KaihenManager.unlock(requiredId);
        
        // 前提条件取得後は取得できる
        const canUnlockAfter = KaihenManager.canUnlock(kaihenWithReq.id);
        
        Test.assert(
            !canUnlockBefore && canUnlockAfter,
            "前提条件取得前は不可能、取得後は可能であるべき"
        );
    });

    Test.register("KaihenManager - 複雑なシナリオ：複数のkaihenを順次取得", () => {
        const KaihenManager = LifeSim.modules.KaihenManager;
        const Stats = LifeSim.modules.Stats;
        
        KaihenManager.init();
        
        const all = KaihenManager.getAll();
        const withoutReq = all.filter(k => !k.requires || k.requires.length === 0);
        
        if (withoutReq.length < 2) {
            console.warn("Not enough kaihen without requires found, skipping test");
            return;
        }
        
        const kaihen1 = withoutReq[0];
        const kaihen2 = withoutReq[1];
        
        const totalCost = kaihen1.cost + kaihen2.cost;
        Stats.define("kaihenPt", totalCost, 0, Infinity);
        Stats.init();
        
        KaihenManager.unlock(kaihen1.id);
        KaihenManager.unlock(kaihen2.id);
        
        const unlocked = KaihenManager.listUnlocked();
        
        Test.assert(
            unlocked.length === 2 &&
            KaihenManager.isUnlocked(kaihen1.id) &&
            KaihenManager.isUnlocked(kaihen2.id),
            "複数のkaihenを順次取得できるべき"
        );
    });

})();
