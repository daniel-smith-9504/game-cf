/*:
 * @target MZ
 * @plugindesc 回想システムテストプラグイン
 * @author yumidora
 *
 * @help YMDR_RecollectionTest.js
 *
 * このプラグインは回想システムのテストを実行する。
 * 
 *
 */

(() => {
    'use strict';

    // --------------------------------------------------
    // Dependency check
    // --------------------------------------------------
    if (!window.LifeSim || !LifeSim.flags.coreReady) {
        throw new Error("LifeSim_Core is required for YMDR_RecollectionTest");
    }

    const RecollectionManager = LifeSim.require("RecollectionManager");

    // --------------------------------------------------
    // Register Tests
    // --------------------------------------------------

    Test.register("Recollection register - 回想を正常に登録", () => {
        RecollectionManager._recollections = {};
        RecollectionManager.register("test_recollection", {
            title: "テスト回想",
            description: "テスト用の回想です",
            commonEventId: 1,
            category: "test",
        });
        
        const recollection = RecollectionManager._recollections["test_recollection"];
        Test.assert(recollection !== undefined, "回想が登録されているべき");
        Test.assert(recollection.title === "テスト回想", "タイトルが正しく設定されるべき");
        Test.assert(recollection.commonEventId === 1, "コモンイベントIDが正しく設定されるべき");
    });

    Test.register("Recollection register - thumbnailImageを設定", () => {
        RecollectionManager._recollections = {};
        RecollectionManager.register("test_thumb", {
            title: "サムネイルテスト",
            description: "サムネイル付き",
            commonEventId: 2,
            thumbnailImage: "test_image",
        });
        
        const recollection = RecollectionManager._recollections["test_thumb"];
        Test.assert(recollection.thumbnailImage === "test_image", "サムネイル画像が設定されるべき");
    });

    Test.register("Recollection register - デフォルト値が設定される", () => {
        RecollectionManager._recollections = {};
        RecollectionManager.register("test_default", {
            commonEventId: 3,
        });
        
        const recollection = RecollectionManager._recollections["test_default"];
        Test.assert(recollection.title === "無題", "デフォルトタイトルが設定されるべき");
        Test.assert(recollection.description === "", "デフォルト説明が設定されるべき");
        Test.assert(recollection.category === "default", "デフォルトカテゴリが設定されるべき");
    });

    Test.register("Recollection register - 無効なIDでエラー処理", () => {
        RecollectionManager._recollections = {};
        const initialCount = Object.keys(RecollectionManager._recollections).length;
        
        // コンソール出力を一時的に抑制
        const originalError = console.error;
        console.error = () => {};
        
        RecollectionManager.register(null, { title: "無効" });
        RecollectionManager.register("", { title: "空文字" });
        
        // コンソール出力を復元
        console.error = originalError;
        
        const finalCount = Object.keys(RecollectionManager._recollections).length;
        Test.assert(finalCount === initialCount, "無効なIDでは登録されないべき");
    });

    // --------------------------------------------------
    // Unlock Tests
    // --------------------------------------------------

    Test.register("Recollection unlock - 回想を解放", () => {
        RecollectionManager._recollections = {};
        RecollectionManager._unlockedList = new Set();
        
        RecollectionManager.register("unlock_test", {
            title: "解放テスト",
            commonEventId: 1,
        });
        
        RecollectionManager.unlock("unlock_test");
        Test.assert(RecollectionManager.isUnlocked("unlock_test"), "解放した回想はisUnlockedがtrueを返すべき");
    });

    Test.register("Recollection unlock - 複数の回想を解放", () => {
        RecollectionManager._recollections = {};
        RecollectionManager._unlockedList = new Set();
        
        RecollectionManager.register("unlock1", { title: "1", commonEventId: 1 });
        RecollectionManager.register("unlock2", { title: "2", commonEventId: 2 });
        RecollectionManager.register("unlock3", { title: "3", commonEventId: 3 });
        
        RecollectionManager.unlock("unlock1");
        RecollectionManager.unlock("unlock3");
        
        Test.assert(RecollectionManager.isUnlocked("unlock1"), "unlock1が解放されているべき");
        Test.assert(!RecollectionManager.isUnlocked("unlock2"), "unlock2は解放されていないべき");
        Test.assert(RecollectionManager.isUnlocked("unlock3"), "unlock3が解放されているべき");
    });

    Test.register("Recollection unlock - 未登録の回想を解放しようとする", () => {
        RecollectionManager._recollections = {};
        RecollectionManager._unlockedList = new Set();
        
        // コンソール出力を一時的に抑制
        const originalWarn = console.warn;
        console.warn = () => {};
        
        // 警告は出るが、エラーにはならない
        RecollectionManager.unlock("nonexistent");
        
        // コンソール出力を復元
        console.warn = originalWarn;
        
        Test.assert(!RecollectionManager.isUnlocked("nonexistent"), "未登録の回想は解放されないべき");
    });

    Test.register("Recollection unlock - 重複して解放", () => {
        RecollectionManager._recollections = {};
        RecollectionManager._unlockedList = new Set();
        
        RecollectionManager.register("duplicate", { title: "重複", commonEventId: 1 });
        
        RecollectionManager.unlock("duplicate");
        RecollectionManager.unlock("duplicate");
        RecollectionManager.unlock("duplicate");
        
        Test.assert(RecollectionManager.isUnlocked("duplicate"), "重複して解放しても正常に動作すべき");
        Test.assert(RecollectionManager._unlockedList.size === 1, "Setなので重複は保存されないべき");
    });

    // --------------------------------------------------
    // isUnlocked Tests
    // --------------------------------------------------

    Test.register("Recollection isUnlocked - 未解放の回想", () => {
        RecollectionManager._recollections = {};
        RecollectionManager._unlockedList = new Set();
        
        RecollectionManager.register("locked", { title: "ロック済み", commonEventId: 1 });
        
        Test.assert(!RecollectionManager.isUnlocked("locked"), "未解放の回想はfalseを返すべき");
    });

    Test.register("Recollection isUnlocked - 存在しない回想", () => {
        RecollectionManager._recollections = {};
        RecollectionManager._unlockedList = new Set();
        
        Test.assert(!RecollectionManager.isUnlocked("nonexistent"), "存在しない回想はfalseを返すべき");
    });

    // --------------------------------------------------
    // Get Recollections Tests
    // --------------------------------------------------

    Test.register("Recollection getAllRecollections - 全ての回想を取得", () => {
        RecollectionManager._recollections = {};
        RecollectionManager._unlockedList = new Set();
        
        RecollectionManager.register("rec1", { title: "回想1", commonEventId: 1 });
        RecollectionManager.register("rec2", { title: "回想2", commonEventId: 2 });
        RecollectionManager.register("rec3", { title: "回想3", commonEventId: 3 });
        
        const all = RecollectionManager.getAllRecollections();
        Test.assert(all.length === 3, "3つの回想が返されるべき");
    });

    Test.register("Recollection getUnlockedRecollections - 解放済みのみ取得", () => {
        RecollectionManager._recollections = {};
        RecollectionManager._unlockedList = new Set();
        
        RecollectionManager.register("rec1", { title: "回想1", commonEventId: 1 });
        RecollectionManager.register("rec2", { title: "回想2", commonEventId: 2 });
        RecollectionManager.register("rec3", { title: "回想3", commonEventId: 3 });
        
        RecollectionManager.unlock("rec1");
        RecollectionManager.unlock("rec3");
        
        const unlocked = RecollectionManager.getUnlockedRecollections();
        Test.assert(unlocked.length === 2, "2つの解放済み回想が返されるべき");
        Test.assert(unlocked.some(r => r.id === "rec1"), "rec1が含まれるべき");
        Test.assert(unlocked.some(r => r.id === "rec3"), "rec3が含まれるべき");
        Test.assert(!unlocked.some(r => r.id === "rec2"), "rec2は含まれないべき");
    });

    Test.register("Recollection getRecollectionsByCategory - カテゴリで絞り込み", () => {
        RecollectionManager._recollections = {};
        RecollectionManager._unlockedList = new Set();
        
        RecollectionManager.register("daily1", { title: "日常1", commonEventId: 1, category: "daily" });
        RecollectionManager.register("daily2", { title: "日常2", commonEventId: 2, category: "daily" });
        RecollectionManager.register("special1", { title: "特別1", commonEventId: 3, category: "special" });
        
        const daily = RecollectionManager.getRecollectionsByCategory("daily");
        Test.assert(daily.length === 2, "dailyカテゴリは2つ");
        
        const special = RecollectionManager.getRecollectionsByCategory("special");
        Test.assert(special.length === 1, "specialカテゴリは1つ");
    });

    // --------------------------------------------------
    // Save/Load Tests
    // --------------------------------------------------

    Test.register("Recollection makeSaveContents - セーブデータを作成", () => {
        RecollectionManager._recollections = {};
        RecollectionManager._unlockedList = new Set();
        
        RecollectionManager.register("save1", { title: "セーブ1", commonEventId: 1 });
        RecollectionManager.register("save2", { title: "セーブ2", commonEventId: 2 });
        
        RecollectionManager.unlock("save1");
        
        const saveData = RecollectionManager.makeSaveContents();
        Test.assert(saveData.unlockedList !== undefined, "unlockedListが存在するべき");
        Test.assert(Array.isArray(saveData.unlockedList), "unlockedListは配列であるべき");
        Test.assert(saveData.unlockedList.includes("save1"), "save1が含まれるべき");
        Test.assert(!saveData.unlockedList.includes("save2"), "save2は含まれないべき");
    });

    Test.register("Recollection extractSaveContents - セーブデータを復元", () => {
        RecollectionManager._recollections = {};
        RecollectionManager._unlockedList = new Set();
        
        RecollectionManager.register("load1", { title: "ロード1", commonEventId: 1 });
        RecollectionManager.register("load2", { title: "ロード2", commonEventId: 2 });
        
        const saveData = {
            unlockedList: ["load1", "load2"]
        };
        
        RecollectionManager.extractSaveContents(saveData);
        
        Test.assert(RecollectionManager.isUnlocked("load1"), "load1が解放されているべき");
        Test.assert(RecollectionManager.isUnlocked("load2"), "load2が解放されているべき");
    });

    Test.register("Recollection extractSaveContents - 空のデータで初期化", () => {
        RecollectionManager._recollections = {};
        RecollectionManager._unlockedList = new Set();
        
        RecollectionManager.register("empty", { title: "空", commonEventId: 1 });
        RecollectionManager.unlock("empty");
        
        RecollectionManager.extractSaveContents({});
        
        Test.assert(RecollectionManager._unlockedList.size === 0, "空のデータで初期化されるべき");
    });

    // --------------------------------------------------
    // Init Tests
    // --------------------------------------------------

    Test.register("Recollection init - 初期化", () => {
        RecollectionManager._recollections = {};
        RecollectionManager._unlockedList = new Set();
        
        RecollectionManager.register("init1", { title: "初期化1", commonEventId: 1 });
        RecollectionManager.unlock("init1");
        
        Test.assert(RecollectionManager._unlockedList.size === 1, "解放済みが1つ");
        
        RecollectionManager.init();
        
        Test.assert(RecollectionManager._unlockedList.size === 0, "初期化後は解放リストが空になるべき");
    });

    // --------------------------------------------------
    // unlockAll Tests
    // --------------------------------------------------

    Test.register("Recollection unlockAll - 全ての回想を解放", () => {
        RecollectionManager._recollections = {};
        RecollectionManager._unlockedList = new Set();
        
        RecollectionManager.register("all1", { title: "全て1", commonEventId: 1 });
        RecollectionManager.register("all2", { title: "全て2", commonEventId: 2 });
        RecollectionManager.register("all3", { title: "全て3", commonEventId: 3 });
        
        RecollectionManager.unlockAll();
        
        Test.assert(RecollectionManager.isUnlocked("all1"), "all1が解放されているべき");
        Test.assert(RecollectionManager.isUnlocked("all2"), "all2が解放されているべき");
        Test.assert(RecollectionManager.isUnlocked("all3"), "all3が解放されているべき");
        Test.assert(RecollectionManager._unlockedList.size === 3, "3つ全て解放されているべき");
    });

    console.log("[RecollectionTest] All tests registered");

})();
