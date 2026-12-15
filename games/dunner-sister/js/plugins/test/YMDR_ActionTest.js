/*:
 * @target MZ
 * @plugindesc 行動管理テストプラグイン
 * @author yumidora
 *
 * @help YMDR_ActionTest.js
 *
 * このプラグインは行動管理のテストを実行する。
 * 
 *
 */

(() => {
    'use strict';

    // --------------------------------------------------
    // Dependency check
    // --------------------------------------------------
    if (!window.LifeSim || !LifeSim.flags.coreReady) {
        throw new Error("LifeSim_Core is required for LifeSim_ActionTest");
    }

    

    // --------------------------------------------------
    // Helper Functions
    // --------------------------------------------------
    
    // コストを持つアクションを探す
    const findActionWithCost = () => {
        const Actions = LifeSim.modules.Actions;
        const Time = LifeSim.modules.Time;
        Time.reset();
        const list = Actions.listAvailable();
        for (const item of list) {
            const cost = item.action.cost();
            if (Object.keys(cost).length > 0) {
                return { key: item.key, action: item.action, cost };
            }
        }
        return null;
    };

    // コストが空のアクションを探す
    const findActionWithoutCost = () => {
        const Actions = LifeSim.modules.Actions;
        const Time = LifeSim.modules.Time;
        Time.reset();
        const list = Actions.listAvailable();
        for (const item of list) {
            const cost = item.action.cost();
            if (Object.keys(cost).length === 0) {
                return { key: item.key, action: item.action };
            }
        }
        return null;
    };

    // サブアクションを持つアクションを探す
    const findActionWithSubActions = () => {
        const Actions = LifeSim.modules.Actions;
        const Time = LifeSim.modules.Time;
        Time.reset();
        const list = Actions.listAvailable();
        for (const item of list) {
            if (item.action.hasSubActions && item.action.subActions && item.action.subActions.length > 0) {
                return { key: item.key, action: item.action };
            }
        }
        return null;
    };

    // 条件に合うサブアクションを探す（unlock済み優先）
    const findExecutableSubAction = (predicate) => {
        const Actions = LifeSim.modules.Actions;
        const Time = LifeSim.modules.Time;
        Time.reset();

        const list = Actions.listAvailable();
        for (const item of list) {
            const actionKey = item.key;
            const action = item.action;
            if (!action || !action.hasSubActions || !Array.isArray(action.subActions)) continue;

            for (const subAction of action.subActions) {
                const unlocked = Actions.isSubActionUnlocked
                    ? Actions.isSubActionUnlocked(actionKey, subAction.key)
                    : true;
                if (!unlocked) continue;
                if (predicate(subAction, action, actionKey)) {
                    return { actionKey, action, subAction };
                }
            }
        }

        return null;
    };

    const prepareExecutableAction = () => {
        const Actions = LifeSim.modules.Actions;
        const Stats = LifeSim.modules.Stats;

        const actionWithoutCost = findActionWithoutCost();
        if (actionWithoutCost) {
            return actionWithoutCost;
        }

        const actionWithCost = findActionWithCost();
        if (!actionWithCost) {
            return null;
        }

        Object.entries(actionWithCost.cost).forEach(([key, value]) => {
            Stats.define(key, Math.max(999, Number(value) * 2), 0, Infinity);
        });
        Stats.init();
        return actionWithCost;
    };

    // --------------------------------------------------
    // get Tests
    // --------------------------------------------------

    Test.register("Actions get - 存在するアクションを取得", () => {
        const Actions = LifeSim.modules.Actions;
        const Time = LifeSim.modules.Time;
        Time.reset();
        const list = Actions.listAvailable();
        
        if (list.length === 0) {
            console.warn("No actions available, skipping test");
            return;
        }
        
        const firstKey = list[0].key;
        const action = Actions.get(firstKey);
        Test.assert(action !== null && action !== undefined, "存在するアクションが取得できるべき");
    });

    Test.register("Actions get - 存在しないキーでundefined", () => {
        const Actions = LifeSim.modules.Actions;
        const action = Actions.get("nonexistent_test_action_12345");
        Test.assert(action === undefined, "存在しないキーでundefinedが返るべき");
    });

    // --------------------------------------------------
    // listAvailable Tests
    // --------------------------------------------------

    Test.register("Actions listAvailable - 配列を返す", () => {
        const Actions = LifeSim.modules.Actions;
        const Time = LifeSim.modules.Time;
        Time.reset();
        
        const list = Actions.listAvailable();
        Test.assert(Array.isArray(list), "配列を返すべき");
    });

    Test.register("Actions listAvailable - 各要素が必要なプロパティを持つ", () => {
        const Actions = LifeSim.modules.Actions;
        const Time = LifeSim.modules.Time;
        Time.reset();
        
        const list = Actions.listAvailable();
        
        if (list.length === 0) {
            console.warn("No actions available, skipping test");
            return;
        }
        
        const item = list[0];
        Test.assert(
            item.key && item.action && typeof item.canPay === "boolean",
            "各要素がkey, action, canPayを持つべき"
        );
    });

    Test.register("Actions listAvailable - unlocked/canSelect整合性", () => {
        const Actions = LifeSim.modules.Actions;
        const Time = LifeSim.modules.Time;
        Time.reset();

        const list = Actions.listAvailable();
        if (list.length === 0) {
            console.warn("No actions available, skipping test");
            return;
        }

        const allValid = list.every(item => {
            const hasFlags = typeof item.unlocked === "boolean"
                && typeof item.canPay === "boolean"
                && typeof item.canSelect === "boolean";
            if (!hasFlags) return false;
            return item.canSelect === (item.unlocked && item.canPay);
        });

        Test.assert(allValid, "unlocked/canPay/canSelectの整合性が取れているべき");
    });

    Test.register("Actions listAvailable - canPayフラグの動作確認", () => {
        const Actions = LifeSim.modules.Actions;
        const Stats = LifeSim.modules.Stats;
        const Time = LifeSim.modules.Time;
        
        Time.reset();
        
        const actionWithCost = findActionWithCost();
        if (!actionWithCost) {
            console.warn("No action with cost found, skipping test");
            return;
        }
        
        const costKey = Object.keys(actionWithCost.cost)[0];
        const costValue = actionWithCost.cost[costKey];
        
        // 十分なリソースを持たせる
        Stats.define(costKey, costValue * 2, 0, Infinity);
        Stats.init();
        
        let list = Actions.listAvailable();
        let item = list.find(i => i.key === actionWithCost.key);
        const canPayWithResource = item ? item.canPay : false;
        
        // リソースを不足させる
        Stats.define(costKey, costValue - 1, 0, Infinity);
        Stats.init();
        
        list = Actions.listAvailable();
        item = list.find(i => i.key === actionWithCost.key);
        const canPayWithoutResource = item ? item.canPay : true;
        
        Test.assert(
            canPayWithResource && !canPayWithoutResource,
            "canPayフラグがリソースの状態を正しく反映するべき"
        );
    });

    // --------------------------------------------------
    // execute Tests - with cost
    // --------------------------------------------------

    Test.register("Actions execute - コスト有りアクションが正常実行", () => {
        const Actions = LifeSim.modules.Actions;
        const Stats = LifeSim.modules.Stats;
        
        const actionWithCost = findActionWithCost();
        if (!actionWithCost) {
            console.warn("No action with cost found, skipping test");
            return;
        }
        
        const costKey = Object.keys(actionWithCost.cost)[0];
        const costValue = actionWithCost.cost[costKey];
        
        Stats.define(costKey, costValue * 2, 0, Infinity);
        Stats.init();
        
        const beforeValue = Stats.get(costKey);
        const success = Actions.execute(actionWithCost.key);
        const afterValue = Stats.get(costKey);
        
        Test.assert(success === true, "十分なリソースがあれば成功するべき");
        Test.assert(afterValue <= beforeValue, "コストが消費されるべき");
    });

    Test.register("Actions execute - リソース不足で実行失敗", () => {
        const Actions = LifeSim.modules.Actions;
        const Stats = LifeSim.modules.Stats;
        
        const actionWithCost = findActionWithCost();
        if (!actionWithCost) {
            console.warn("No action with cost found, skipping test");
            return;
        }
        
        const costKey = Object.keys(actionWithCost.cost)[0];
        const costValue = actionWithCost.cost[costKey];
        
        Stats.define(costKey, costValue - 1, 0, Infinity);
        Stats.init();
        
        const beforeValue = Stats.get(costKey);
        const success = Actions.execute(actionWithCost.key);
        const afterValue = Stats.get(costKey);
        
        Test.assert(success === false, "リソース不足で失敗するべき");
        Test.assert(afterValue === beforeValue, "失敗時はリソースが消費されないべき");
    });

    Test.register("Actions execute - 境界値（ちょうど足りる）", () => {
        const Actions = LifeSim.modules.Actions;
        const Stats = LifeSim.modules.Stats;
        
        const actionWithCost = findActionWithCost();
        if (!actionWithCost) {
            console.warn("No action with cost found, skipping test");
            return;
        }
        
        const costKey = Object.keys(actionWithCost.cost)[0];
        const costValue = actionWithCost.cost[costKey];
        
        Stats.define(costKey, costValue, 0, Infinity);
        Stats.init();
        
        const success = Actions.execute(actionWithCost.key);
        
        Test.assert(success === true, "ちょうど足りる場合は成功するべき");
    });

    // --------------------------------------------------
    // execute Tests - without cost
    // --------------------------------------------------

    Test.register("Actions execute - コスト無しアクションは常に実行可能", () => {
        const Actions = LifeSim.modules.Actions;
        const Stats = LifeSim.modules.Stats;
        
        const actionWithoutCost = findActionWithoutCost();
        if (!actionWithoutCost) {
            console.warn("No action without cost found, skipping test");
            return;
        }
        
        // すべてのステータスを0にする
        Stats.define("test_stat", 0, 0, Infinity);
        Stats.init();
        
        const success = Actions.execute(actionWithoutCost.key);
        
        Test.assert(success === true, "コスト無しアクションはリソース0でも成功するべき");
    });

    // --------------------------------------------------
    // execute Tests - errors
    // --------------------------------------------------

    Test.register("Actions execute - 存在しないキーでエラー", () => {
        const Actions = LifeSim.modules.Actions;
        let error = null;
        try {
            Actions.execute("nonexistent_test_action_12345");
        } catch (e) {
            error = e;
        }
        Test.assert(error !== null, "存在しないアクションでエラーが発生するべき");
    });

    Test.register("Actions firstCommonEventId - 初回のみ取得できる", () => {
        const Actions = LifeSim.modules.Actions;

        const executableAction = prepareExecutableAction();
        if (!executableAction) {
            console.warn("No executable action found, skipping test");
            return;
        }

        const action = Actions.get(executableAction.key);
        const originalFirstCommonEventId = action.firstCommonEventId;

        try {
            action.firstCommonEventId = 999;
            Actions.resetExecutionHistory();

            const before = Actions.getActionFirstCommonEventId(executableAction.key);
            const success = Actions.execute(executableAction.key);
            const after = Actions.getActionFirstCommonEventId(executableAction.key);

            Test.assert(before === 999, "初回実行前はfirstCommonEventIdを返すべき");
            Test.assert(success === true, "テスト用アクションは実行成功するべき");
            Test.assert(after === 0, "一度実行した後はfirstCommonEventIdを返さないべき");
        } finally {
            action.firstCommonEventId = originalFirstCommonEventId;
            Actions.resetExecutionHistory();
        }
    });

    Test.register("Actions firstCommonEventId - セーブデータから復元される", () => {
        const Actions = LifeSim.modules.Actions;

        const executableAction = prepareExecutableAction();
        if (!executableAction) {
            console.warn("No executable action found, skipping test");
            return;
        }

        const action = Actions.get(executableAction.key);
        const originalFirstCommonEventId = action.firstCommonEventId;

        try {
            action.firstCommonEventId = 777;
            Actions.resetExecutionHistory();

            const success = Actions.execute(executableAction.key);
            const saveData = Actions.makeSaveContents();
            Actions.resetExecutionHistory();

            Test.assert(success === true, "テスト用アクションは実行成功するべき");
            Test.assert(Actions.getActionFirstCommonEventId(executableAction.key) === 777, "履歴リセット後は再び初回扱いになるべき");

            Actions.extractSaveContents(saveData);
            Test.assert(Actions.getActionFirstCommonEventId(executableAction.key) === 0, "復元後は既実行として扱うべき");
        } finally {
            action.firstCommonEventId = originalFirstCommonEventId;
            Actions.resetExecutionHistory();
        }
    });

    Test.register("Actions execution count - 回数で強化版に切り替わり保存される", () => {
        const Actions = LifeSim.modules.Actions;

        const action = Actions.get("rest");
        if (!action || !Array.isArray(action.enhancements) || action.enhancements.length === 0) {
            console.warn("No enhancement action found for rest, skipping test");
            return;
        }

        const enhancement = action.enhancements[0];
        const originalConditionUnlockKaihen = enhancement.conditionUnlockKaihen;
        const originalConditionActionCountGte = enhancement.conditionActionCountGte;
        const originalFirstCommonEventId = enhancement.firstCommonEventId;
        const originalActionFirstCommonEventId = action.firstCommonEventId;

        try {
            enhancement.conditionUnlockKaihen = [];
            enhancement.conditionActionCountGte = 2;
            enhancement.firstCommonEventId = 888;
            action.firstCommonEventId = 0;

            Actions.resetExecutionHistory();

            Test.assert(Actions.getActionExecutionCount("rest") === 0, "初期の実行回数は0であるべき");
            Test.assert(Actions.getActionFirstCommonEventId("rest") === 0, "初期状態では強化イベントはまだ出ないべき");

            const firstSuccess = Actions.execute("rest");
            Test.assert(firstSuccess === true, "1回目の実行は成功するべき");
            Test.assert(Actions.getActionExecutionCount("rest") === 1, "1回実行後の回数は1であるべき");
            Test.assert(Actions.getActionFirstCommonEventId("rest") === 0, "1回目ではまだ強化版にならないべき");

            const secondSuccess = Actions.execute("rest");
            Test.assert(secondSuccess === true, "2回目の実行は成功するべき");
            Test.assert(Actions.getActionExecutionCount("rest") === 2, "2回実行後の回数は2であるべき");
            Test.assert(Actions.get("rest").description === enhancement.description, "回数条件達成後は強化版に切り替わるべき");
            Test.assert(Actions.getActionFirstCommonEventId("rest") === 888, "強化版の初回イベントが返るべき");

            const saveData = Actions.makeSaveContents();
            Actions.resetExecutionHistory();

            Test.assert(Actions.getActionExecutionCount("rest") === 0, "履歴リセット後は回数が0に戻るべき");

            Actions.extractSaveContents(saveData);
            Test.assert(Actions.getActionExecutionCount("rest") === 2, "保存復元後は回数が戻るべき");
            Test.assert(Actions.get("rest").description === enhancement.description, "保存復元後も強化版を維持するべき");
        } finally {
            enhancement.conditionUnlockKaihen = originalConditionUnlockKaihen;
            enhancement.conditionActionCountGte = originalConditionActionCountGte;
            enhancement.firstCommonEventId = originalFirstCommonEventId;
            action.firstCommonEventId = originalActionFirstCommonEventId;
            Actions.resetExecutionHistory();
        }
    });

    Test.register("Actions subAction execution count - 同じサブアクション実行で回数が増える", () => {
        const Actions = LifeSim.modules.Actions;
        const Stats = LifeSim.modules.Stats;

        const found = findExecutableSubAction(() => true);
        if (!found) {
            console.warn("No executable sub-action found, skipping test");
            return;
        }

        const subAction = found.subAction;
        const originalEnhancements = Array.isArray(subAction.enhancements)
            ? subAction.enhancements.map(item => ({ ...item }))
            : null;

        try {
            if (Array.isArray(subAction.enhancements) && subAction.enhancements.length > 0) {
                subAction.enhancements.forEach(enhancement => {
                    enhancement.conditionUnlockKaihen = [];
                    enhancement.conditionActionCountGte = 999;
                    enhancement.conditionSubActionCountGte = 999;
                });
            }

            Actions.resetExecutionHistory();
            Stats.define("stamina", 999, 0, Infinity);
            Stats.init();

            Test.assert(
                Actions.getSubActionExecutionCount(found.actionKey, subAction.key) === 0,
                "初期のサブアクション実行回数は0であるべき"
            );

            const first = Actions.executeSubAction(found.actionKey, subAction.key);
            const second = Actions.executeSubAction(found.actionKey, subAction.key);
            const third = Actions.executeSubAction(found.actionKey, subAction.key);

            Test.assert(first && second && third, "同じサブアクションは連続で成功実行できるべき");
            Test.assert(
                Actions.getSubActionExecutionCount(found.actionKey, subAction.key) === 3,
                "同じサブアクションを3回実行すると回数が3になるべき"
            );
            Test.assert(
                Actions.getActionExecutionCount(found.actionKey) === 3,
                "サブアクション実行でも親行動の回数が増えるべき"
            );
        } finally {
            if (originalEnhancements) {
                subAction.enhancements = originalEnhancements;
            }
            Actions.resetExecutionHistory();
        }
    });

    Test.register("Actions subAction firstCommonEventId - 閾値到達回で強化イベントを先食いしない", () => {
        const Actions = LifeSim.modules.Actions;
        const Stats = LifeSim.modules.Stats;

        const found = findExecutableSubAction((subAction) => {
            return Array.isArray(subAction.enhancements) && subAction.enhancements.length > 0;
        });

        if (!found) {
            console.warn("No sub-action with enhancements found, skipping test");
            return;
        }

        const subAction = found.subAction;
        const enhancement = subAction.enhancements[0];
        const originalConditionUnlockKaihen = enhancement.conditionUnlockKaihen;
        const originalConditionActionCountGte = enhancement.conditionActionCountGte;
        const originalConditionSubActionCountGte = enhancement.conditionSubActionCountGte;
        const originalBaseFirstCommonEventId = subAction.firstCommonEventId;
        const originalEnhancedFirstCommonEventId = enhancement.firstCommonEventId;

        try {
            enhancement.conditionUnlockKaihen = [];
            enhancement.conditionActionCountGte = 0;
            enhancement.conditionSubActionCountGte = 2;
            subAction.firstCommonEventId = 0;
            enhancement.firstCommonEventId = 444;

            Actions.resetExecutionHistory();
            Stats.define("stamina", 999, 0, Infinity);
            Stats.init();

            Test.assert(
                Actions.getSubActionFirstCommonEventId(found.actionKey, subAction.key) === 0,
                "1回目実行前はベースイベント0を返すべき"
            );

            const first = Actions.executeSubAction(found.actionKey, subAction.key);
            Test.assert(first === true, "1回目実行は成功するべき");

            Test.assert(
                Actions.getSubActionExecutionCount(found.actionKey, subAction.key) === 1,
                "1回目実行後のサブアクション回数は1であるべき"
            );

            Test.assert(
                Actions.getSubActionFirstCommonEventId(found.actionKey, subAction.key) === 444,
                "2回目実行前に強化版イベントIDが取得できるべき"
            );

            const second = Actions.executeSubAction(found.actionKey, subAction.key);
            Test.assert(second === true, "2回目実行は成功するべき");

            Test.assert(
                Actions.getSubActionFirstCommonEventId(found.actionKey, subAction.key) === 0,
                "強化版実行後はイベントIDが0になるべき"
            );
        } finally {
            enhancement.conditionUnlockKaihen = originalConditionUnlockKaihen;
            enhancement.conditionActionCountGte = originalConditionActionCountGte;
            enhancement.conditionSubActionCountGte = originalConditionSubActionCountGte;
            subAction.firstCommonEventId = originalBaseFirstCommonEventId;
            enhancement.firstCommonEventId = originalEnhancedFirstCommonEventId;
            Actions.resetExecutionHistory();
        }
    });

    // --------------------------------------------------
    // executeSubAction Tests
    // --------------------------------------------------

    Test.register("Actions executeSubAction - サブアクションが正常実行", () => {
        const Actions = LifeSim.modules.Actions;
        const Stats = LifeSim.modules.Stats;
        
        const actionWithSub = findActionWithSubActions();
        if (!actionWithSub) {
            console.warn("No action with sub-actions found, skipping test");
            return;
        }
        
        const subAction = actionWithSub.action.subActions[0];
        
        // スタミナを十分に設定
        Stats.define("stamina", subAction.stamina * 2, 0, Infinity);
        
        // サブアクションの効果に応じてステータスを定義
        Object.keys(subAction).forEach(key => {
            if (key !== "key" && key !== "name" && key !== "stamina" && key !== "description") {
                Stats.define(key, 0, 0, Infinity);
            }
        });
        
        Stats.init();
        
        const success = Actions.executeSubAction(actionWithSub.key, subAction.key);
        
        Test.assert(success === true, "十分なリソースがあれば成功するべき");
    });

    Test.register("Actions executeSubAction - favorability効果が適用される", () => {
        const Actions = LifeSim.modules.Actions;
        const Stats = LifeSim.modules.Stats;

        const found = findExecutableSubAction((subAction) => {
            const top = Number(subAction.favorability || 0);
            const nested = subAction.effects && typeof subAction.effects === "object"
                ? Number(subAction.effects.favorability || 0)
                : 0;
            return top !== 0 || nested !== 0;
        });

        if (!found) {
            console.warn("No sub-action with favorability effect found, skipping test");
            return;
        }

        const expectedDelta = Number(found.subAction.favorability || 0)
            + (found.subAction.effects && typeof found.subAction.effects === "object"
                ? Number(found.subAction.effects.favorability || 0)
                : 0);

        Stats.define("stamina", 999, 0, Infinity);
        Stats.define("favorability", 0, -Infinity, Infinity);
        Stats.init();

        const before = Stats.get("favorability");
        const success = Actions.executeSubAction(found.actionKey, found.subAction.key);
        const after = Stats.get("favorability");

        Test.assert(success === true, "favorability効果を持つサブアクションは実行成功するべき");
        Test.assert(after - before === expectedDelta, "favorability効果が正しく適用されるべき");
    });

    Test.register("Actions executeSubAction - effects.stamina（回復）が適用される", () => {
        const Actions = LifeSim.modules.Actions;
        const Stats = LifeSim.modules.Stats;

        const found = findExecutableSubAction((subAction) => {
            return !!(subAction.effects && typeof subAction.effects === "object"
                && Number(subAction.effects.stamina || 0) !== 0);
        });

        if (!found) {
            console.warn("No sub-action with effects.stamina found, skipping test");
            return;
        }

        const cost = Number(found.subAction.stamina || 0);
        const staminaEffect = Number(found.subAction.effects.stamina || 0);

        Stats.define("stamina", 200, 0, Infinity);
        Stats.init();

        const before = Stats.get("stamina");
        const success = Actions.executeSubAction(found.actionKey, found.subAction.key);
        const after = Stats.get("stamina");
        const expectedDelta = -cost + staminaEffect;

        Test.assert(success === true, "effects.staminaを持つサブアクションは実行成功するべき");
        Test.assert(after - before === expectedDelta, "staminaコストとeffects.staminaが合算適用されるべき");
    });

    Test.register("Actions executeSubAction - stamina不足で実行失敗", () => {
        const Actions = LifeSim.modules.Actions;
        const Stats = LifeSim.modules.Stats;
        
        const actionWithSub = findActionWithSubActions();
        if (!actionWithSub) {
            console.warn("No action with sub-actions found, skipping test");
            return;
        }
        
        const subAction = actionWithSub.action.subActions[0];
        
        Stats.define("stamina", subAction.stamina - 1, 0, Infinity);
        Stats.init();
        
        const beforeValue = Stats.get("stamina");
        const success = Actions.executeSubAction(actionWithSub.key, subAction.key);
        const afterValue = Stats.get("stamina");
        
        Test.assert(success === false, "stamina不足で失敗するべき");
        Test.assert(afterValue === beforeValue, "失敗時はstaminaが消費されないべき");
    });

    Test.register("Actions executeSubAction - 境界値（ちょうど足りる）", () => {
        const Actions = LifeSim.modules.Actions;
        const Stats = LifeSim.modules.Stats;
        
        const actionWithSub = findActionWithSubActions();
        if (!actionWithSub) {
            console.warn("No action with sub-actions found, skipping test");
            return;
        }
        
        const subAction = actionWithSub.action.subActions[0];
        
        Stats.define("stamina", subAction.stamina, 0, Infinity);
        
        // サブアクションの効果に応じてステータスを定義
        Object.keys(subAction).forEach(key => {
            if (key !== "key" && key !== "name" && key !== "stamina" && key !== "description") {
                Stats.define(key, 0, 0, Infinity);
            }
        });
        
        Stats.init();
        
        const success = Actions.executeSubAction(actionWithSub.key, subAction.key);
        
        Test.assert(success === true, "ちょうど足りる場合は成功するべき");
    });

    Test.register("Actions executeSubAction - 存在しないサブアクションでエラー", () => {
        const Actions = LifeSim.modules.Actions;
        
        const actionWithSub = findActionWithSubActions();
        if (!actionWithSub) {
            console.warn("No action with sub-actions found, skipping test");
            return;
        }
        
        let error = null;
        try {
            Actions.executeSubAction(actionWithSub.key, "nonexistent_subaction_12345");
        } catch (e) {
            error = e;
        }
        Test.assert(error !== null, "存在しないサブアクションでエラーが発生するべき");
    });

    Test.register("Actions executeSubAction - サブアクションを持たないアクションでエラー", () => {
        const Actions = LifeSim.modules.Actions;
        
        const actionWithCost = findActionWithCost();
        if (!actionWithCost) {
            console.warn("No action with cost found, skipping test");
            return;
        }
        
        let error = null;
        try {
            Actions.executeSubAction(actionWithCost.key, "anything");
        } catch (e) {
            error = e;
        }
        Test.assert(error !== null, "サブアクションを持たないアクションでエラーが発生するべき");
    });

    Test.register("Actions executeSubAction - 存在しないアクションでエラー", () => {
        const Actions = LifeSim.modules.Actions;
        let error = null;
        try {
            Actions.executeSubAction("nonexistent_action_12345", "anything");
        } catch (e) {
            error = e;
        }
        Test.assert(error !== null, "存在しないアクションでエラーが発生するべき");
    });

    Test.register("Actions subAction firstCommonEventId - 初回のみ取得できる", () => {
        const Actions = LifeSim.modules.Actions;
        const Stats = LifeSim.modules.Stats;

        const found = findExecutableSubAction(() => true);
        if (!found) {
            console.warn("No executable sub-action found, skipping test");
            return;
        }

        const subAction = found.subAction;
        const originalFirstCommonEventId = subAction.firstCommonEventId;

        try {
            subAction.firstCommonEventId = 555;
            Actions.resetExecutionHistory();
            Stats.define("stamina", 999, 0, Infinity);
            Stats.init();

            const before = Actions.getSubActionFirstCommonEventId(found.actionKey, subAction.key);
            const success = Actions.executeSubAction(found.actionKey, subAction.key);
            const after = Actions.getSubActionFirstCommonEventId(found.actionKey, subAction.key);

            Test.assert(before === 555, "初回実行前はsubActionのfirstCommonEventIdを返すべき");
            Test.assert(success === true, "テスト用サブアクションは実行成功するべき");
            Test.assert(after === 0, "一度実行した後はsubActionのfirstCommonEventIdを返さないべき");
        } finally {
            subAction.firstCommonEventId = originalFirstCommonEventId;
            Actions.resetExecutionHistory();
        }
    });

    // --------------------------------------------------
    // Complex Scenario Tests
    // --------------------------------------------------

    Test.register("Actions - 複雑なシナリオ：複数の行動を順次実行", () => {
        const Actions = LifeSim.modules.Actions;
        const Stats = LifeSim.modules.Stats;
        const Time = LifeSim.modules.Time;
        
        Time.reset();
        const list = Actions.listAvailable();
        
        if (list.length < 2) {
            console.warn("Not enough actions available, skipping test");
            return;
        }
        
        // 十分なリソースを設定
        Stats.define("stamina", 1000, 0, 1000);
        Stats.init();
        
        const key1 = list[0].key;
        const key2 = list[1].key;
        
        const r1 = Actions.execute(key1);
        const r2 = Actions.execute(key2);
        
        Test.assert(r1 || r2, "複数の行動のうち少なくとも1つは実行されるべき");
    });

    Test.register("Actions - 複雑なシナリオ：リソース枯渇まで実行", () => {
        const Actions = LifeSim.modules.Actions;
        const Stats = LifeSim.modules.Stats;
        
        const actionWithCost = findActionWithCost();
        if (!actionWithCost) {
            console.warn("No action with cost found, skipping test");
            return;
        }
        
        const costKey = Object.keys(actionWithCost.cost)[0];
        const costValue = actionWithCost.cost[costKey];
        
        // まず1回実行して実際の消費量を確認
        Stats.define(costKey, costValue * 10, 0, Infinity);
        Stats.init();
        
        const before = Stats.get(costKey);
        Actions.execute(actionWithCost.key);
        const after = Stats.get(costKey);
        const actualCost = before - after;
        
        if (actualCost <= 0) {
            console.warn("Action does not consume resources, skipping test");
            return;
        }
        
        // ちょうど3回実行できる量を設定
        Stats.define(costKey, actualCost * 3, 0, Infinity);
        Stats.init();
        
        const r1 = Actions.execute(actionWithCost.key);
        const r2 = Actions.execute(actionWithCost.key);
        const r3 = Actions.execute(actionWithCost.key);
        const r4 = Actions.execute(actionWithCost.key);
        
        Test.assert(
            r1 && r2 && r3 && !r4,
            "リソースが枯渇するまで実行され、その後失敗するべき"
        );
    });

    Test.register("Actions - サブアクション：効果の適用を確認", () => {
        const Actions = LifeSim.modules.Actions;
        const Stats = LifeSim.modules.Stats;
        
        const actionWithSub = findActionWithSubActions();
        if (!actionWithSub || actionWithSub.action.subActions.length < 2) {
            console.warn("Not enough sub-actions found, skipping test");
            return;
        }
        
        const subAction1 = actionWithSub.action.subActions[0];
        const subAction2 = actionWithSub.action.subActions[1];
        
        // 効果を持つキーを探す
        const effectKeys = Object.keys(subAction1).filter(
            key => key !== "key" && key !== "name" && key !== "stamina" && key !== "description"
        );
        
        if (effectKeys.length === 0) {
            console.warn("No effect keys found in sub-actions, skipping test");
            return;
        }
        
        const effectKey = effectKeys[0];
        
        // テスト1: subAction1を実行
        Stats.define("stamina", 1000, 0, 1000);
        Stats.define(effectKey, 0, 0, Infinity);
        Stats.init();
        
        Actions.executeSubAction(actionWithSub.key, subAction1.key);
        const value1 = Stats.get(effectKey);
        
        // テスト2: subAction2を実行
        Stats.define("stamina", 1000, 0, 1000);
        Stats.define(effectKey, 0, 0, Infinity);
        Stats.init();
        
        Actions.executeSubAction(actionWithSub.key, subAction2.key);
        const value2 = Stats.get(effectKey);
        
        Test.assert(
            value1 > 0 || value2 > 0,
            "サブアクションの効果が適用されるべき"
        );
    });

})();
