/*:
 * @target MZ
 * @plugindesc 時間管理テストプラグイン
 * @author yumidora
 *
 * @help YMDR_TimeTest.js
 *
 * このプラグインは時間管理のテストを実行する。
 * 
 *
 */

(() => {
    'use strict';

    // --------------------------------------------------
    // Dependency check
    // --------------------------------------------------
    if (!window.LifeSim || !LifeSim.flags.coreReady) {
        throw new Error("LifeSim_Core is required for LifeSim_TimeTest");
    }

    

    // --------------------------------------------------
    // Getter Tests
    // --------------------------------------------------

    Test.register("Time getDay - 初期値が1", () => {
        const Time = LifeSim.modules.Time;
        Time.reset();
        Test.assert(Time.getDay() === 1, "初期日数は1であるべき");
    });

    Test.register("Time getSlot - 初期値が0（朝）", () => {
        const Time = LifeSim.modules.Time;
        Time.reset();
        Test.assert(Time.getSlot() === 0, "初期時間帯は0（朝）であるべき");
    });

    Test.register("Time getSlotName - 初期値が朝", () => {
        const Time = LifeSim.modules.Time;
        Time.reset();
        const slotName = Time.getSlotName();
        Test.assert(slotName === "朝", "初期時間帯名は「朝」であるべき");
    });

    // --------------------------------------------------
    // setDay Tests
    // --------------------------------------------------

    Test.register("Time setDay - 正常な値を設定", () => {
        const Time = LifeSim.modules.Time;
        Time.reset();
        Time.setDay(5);
        Test.assert(Time.getDay() === 5, "setDay(5)で日数が5になるべき");
    });

    Test.register("Time setDay - 1を設定", () => {
        const Time = LifeSim.modules.Time;
        Time.reset();
        Time.setDay(1);
        Test.assert(Time.getDay() === 1, "setDay(1)で日数が1になるべき");
    });

    Test.register("Time setDay - 大きな値を設定", () => {
        const Time = LifeSim.modules.Time;
        Time.reset();
        Time.setDay(100);
        Test.assert(Time.getDay() === 100, "setDay(100)で日数が100になるべき");
    });

    Test.register("Time setDay - 0でエラー", () => {
        const Time = LifeSim.modules.Time;
        Time.reset();
        let error = null;
        try {
            Time.setDay(0);
        } catch (e) {
            error = e;
        }
        Test.assert(error !== null, "setDay(0)でエラーが発生するべき");
    });

    Test.register("Time setDay - 負の値でエラー", () => {
        const Time = LifeSim.modules.Time;
        Time.reset();
        let error = null;
        try {
            Time.setDay(-1);
        } catch (e) {
            error = e;
        }
        Test.assert(error !== null, "setDay(-1)でエラーが発生するべき");
    });

    Test.register("Time setDay - 小数でエラー", () => {
        const Time = LifeSim.modules.Time;
        Time.reset();
        let error = null;
        try {
            Time.setDay(1.5);
        } catch (e) {
            error = e;
        }
        Test.assert(error !== null, "setDay(1.5)でエラーが発生するべき");
    });

    // --------------------------------------------------
    // setSlot Tests
    // --------------------------------------------------

    Test.register("Time setSlot - 0（朝）を設定", () => {
        const Time = LifeSim.modules.Time;
        Time.reset();
        Time.setSlot(0);
        Test.assert(Time.getSlot() === 0, "setSlot(0)で朝になるべき");
    });

    Test.register("Time setSlot - 1（昼）を設定", () => {
        const Time = LifeSim.modules.Time;
        Time.reset();
        Time.setSlot(1);
        Test.assert(Time.getSlot() === 1, "setSlot(1)で昼になるべき");
    });

    Test.register("Time setSlot - 2（夜）を設定", () => {
        const Time = LifeSim.modules.Time;
        Time.reset();
        Time.setSlot(2);
        Test.assert(Time.getSlot() === 2, "setSlot(2)で夜になるべき");
    });

    Test.register("Time setSlot - 最大値を超える値がクランプされる", () => {
        const Time = LifeSim.modules.Time;
        Time.reset();
        Time.setSlot(10);
        const maxSlot = LifeSim.config.maxTimeSlot;
        Test.assert(Time.getSlot() === maxSlot, `setSlot(10)は${maxSlot}にクランプされるべき`);
    });

    Test.register("Time setSlot - 負の値が0にクランプされる", () => {
        const Time = LifeSim.modules.Time;
        Time.reset();
        Time.setSlot(-5);
        Test.assert(Time.getSlot() === 0, "setSlot(-5)は0にクランプされるべき");
    });

    Test.register("Time setSlot - 小数でエラー", () => {
        const Time = LifeSim.modules.Time;
        Time.reset();
        let error = null;
        try {
            Time.setSlot(1.5);
        } catch (e) {
            error = e;
        }
        Test.assert(error !== null, "setSlot(1.5)でエラーが発生するべき");
    });

    // --------------------------------------------------
    // next Tests
    // --------------------------------------------------

    Test.register("Time next - 朝から昼へ", () => {
        const Time = LifeSim.modules.Time;
        Time.reset();
        Time.next();
        Test.assert(Time.getSlot() === 1 && Time.getDay() === 1, "朝→昼で日数は変わらない");
    });

    Test.register("Time next - 昼から夜へ", () => {
        const Time = LifeSim.modules.Time;
        Time.reset();
        Time.setSlot(1);
        Time.next();
        Test.assert(Time.getSlot() === 2 && Time.getDay() === 1, "昼→夜で日数は変わらない");
    });

    Test.register("Time next - 夜から翌朝へ", () => {
        const Time = LifeSim.modules.Time;
        Time.reset();
        Time.setSlot(2);
        Time.next();
        Test.assert(Time.getSlot() === 0 && Time.getDay() === 2, "夜→翌朝で日数が2になるべき");
    });

    Test.register("Time next - 複数回実行で正しく進む", () => {
        const Time = LifeSim.modules.Time;
        Time.reset();
        Time.next(); // 朝→昼
        Time.next(); // 昼→夜
        Time.next(); // 夜→翌朝
        Time.next(); // 朝→昼
        Test.assert(Time.getSlot() === 1 && Time.getDay() === 2, "4回進めて2日目の昼になるべき");
    });

    Test.register("Time next - 複数日進める", () => {
        const Time = LifeSim.modules.Time;
        Time.reset();
        for (let i = 0; i < 9; i++) {
            Time.next();
        }
        Test.assert(Time.getSlot() === 0 && Time.getDay() === 4, "9回進めて4日目の朝になるべき");
    });

    // --------------------------------------------------
    // nextDay Tests
    // --------------------------------------------------

    Test.register("Time nextDay - 朝から強制的に翌日の朝へ", () => {
        const Time = LifeSim.modules.Time;
        Time.reset();
        Time.nextDay();
        Test.assert(Time.getSlot() === 0 && Time.getDay() === 2, "nextDayで2日目の朝になるべき");
    });

    Test.register("Time nextDay - 昼から強制的に翌日の朝へ", () => {
        const Time = LifeSim.modules.Time;
        Time.reset();
        Time.setSlot(1);
        Time.nextDay();
        Test.assert(Time.getSlot() === 0 && Time.getDay() === 2, "昼からnextDayで2日目の朝になるべき");
    });

    Test.register("Time nextDay - 夜から強制的に翌日の朝へ", () => {
        const Time = LifeSim.modules.Time;
        Time.reset();
        Time.setSlot(2);
        Time.nextDay();
        Test.assert(Time.getSlot() === 0 && Time.getDay() === 2, "夜からnextDayで2日目の朝になるべき");
    });

    Test.register("Time nextDay - 複数回実行", () => {
        const Time = LifeSim.modules.Time;
        Time.reset();
        Time.nextDay();
        Time.nextDay();
        Time.nextDay();
        Test.assert(Time.getSlot() === 0 && Time.getDay() === 4, "nextDay×3で4日目の朝になるべき");
    });

    // --------------------------------------------------
    // reset Tests
    // --------------------------------------------------

    Test.register("Time reset - 日数がリセットされる", () => {
        const Time = LifeSim.modules.Time;
        Time.setDay(10);
        Time.setSlot(2);
        Time.reset();
        Test.assert(Time.getDay() === 1, "resetで日数が1に戻るべき");
    });

    Test.register("Time reset - 時間帯がリセットされる", () => {
        const Time = LifeSim.modules.Time;
        Time.setDay(10);
        Time.setSlot(2);
        Time.reset();
        Test.assert(Time.getSlot() === 0, "resetで時間帯が0（朝）に戻るべき");
    });

    Test.register("Time reset - 両方リセットされる", () => {
        const Time = LifeSim.modules.Time;
        Time.setDay(50);
        Time.setSlot(2);
        Time.reset();
        Test.assert(Time.getDay() === 1 && Time.getSlot() === 0, "resetで1日目の朝に戻るべき");
    });

    // --------------------------------------------------
    // Weekday Tests
    // --------------------------------------------------

    Test.register("Time getWeekday - 初期値が1（月曜日）", () => {
        const Time = LifeSim.modules.Time;
        Time.reset();
        Test.assert(Time.getWeekday() === 1, "初期曜日は1（月曜日）であるべき");
    });

    Test.register("Time getWeekdayName - 初期値が月", () => {
        const Time = LifeSim.modules.Time;
        Time.reset();
        Test.assert(Time.getWeekdayName() === "月", "初期曜日名は「月」であるべき");
    });

    Test.register("Time isWeekend - 初期値は平日", () => {
        const Time = LifeSim.modules.Time;
        Time.reset();
        Test.assert(Time.isWeekend() === false, "初期状態（月曜日）は週末ではないべき");
    });

    Test.register("Time isWeekday - 初期値は平日", () => {
        const Time = LifeSim.modules.Time;
        Time.reset();
        Test.assert(Time.isWeekday() === true, "初期状態（月曜日）は平日であるべき");
    });

    Test.register("Time - setDayで曜日が更新される", () => {
        const Time = LifeSim.modules.Time;
        Time.reset();
        Time.setDay(6); // 6日目 = 土曜日
        Test.assert(Time.getWeekday() === 6 && Time.getWeekdayName() === "土", "6日目は土曜日であるべき");
    });

    Test.register("Time - setDayで日曜日になる", () => {
        const Time = LifeSim.modules.Time;
        Time.reset();
        Time.setDay(7); // 7日目 = 日曜日
        Test.assert(Time.getWeekday() === 0 && Time.getWeekdayName() === "日", "7日目は日曜日であるべき");
    });

    Test.register("Time isWeekend - 土曜日判定", () => {
        const Time = LifeSim.modules.Time;
        Time.reset();
        Time.setDay(6); // 土曜日
        Test.assert(Time.isWeekend() === true, "土曜日は週末であるべき");
    });

    Test.register("Time isWeekend - 日曜日判定", () => {
        const Time = LifeSim.modules.Time;
        Time.reset();
        Time.setDay(7); // 日曜日
        Test.assert(Time.isWeekend() === true, "日曜日は週末であるべき");
    });

    Test.register("Time isWeekday - 月曜日判定", () => {
        const Time = LifeSim.modules.Time;
        Time.reset();
        Time.setDay(1); // 月曜日
        Test.assert(Time.isWeekday() === true, "月曜日は平日であるべき");
    });

    Test.register("Time isWeekday - 金曜日判定", () => {
        const Time = LifeSim.modules.Time;
        Time.reset();
        Time.setDay(5); // 金曜日
        Test.assert(Time.isWeekday() === true, "金曜日は平日であるべき");
    });

    Test.register("Time - nextで曜日は変わらない", () => {
        const Time = LifeSim.modules.Time;
        Time.reset();
        const weekdayBefore = Time.getWeekday();
        Time.next(); // 朝→昼
        Test.assert(Time.getWeekday() === weekdayBefore, "時間帯が進んでも曜日は変わらないべき");
    });

    Test.register("Time - nextで日付が変わると曜日も変わる", () => {
        const Time = LifeSim.modules.Time;
        Time.reset();
        Time.setSlot(2); // 夜
        Time.next(); // 翌日の朝
        Test.assert(Time.getWeekday() === 2 && Time.getWeekdayName() === "火", "翌日は火曜日であるべき");
    });

    Test.register("Time - nextDayで曜日が進む", () => {
        const Time = LifeSim.modules.Time;
        Time.reset();
        Time.nextDay();
        Test.assert(Time.getWeekday() === 2 && Time.getWeekdayName() === "火", "nextDayで火曜日になるべき");
    });

    Test.register("Time - 1週間進めて曜日が一巡する", () => {
        const Time = LifeSim.modules.Time;
        Time.reset();
        Time.setDay(8); // 8日目
        Test.assert(Time.getWeekday() === 1 && Time.getWeekdayName() === "月", "8日目は再び月曜日であるべき");
    });

    Test.register("Time - 複数週間進めて正しい曜日", () => {
        const Time = LifeSim.modules.Time;
        Time.reset();
        Time.setDay(15); // 15日目
        Test.assert(Time.getWeekday() === 1 && Time.getWeekdayName() === "月", "15日目は月曜日であるべき");
    });

    Test.register("Time - resetで曜日もリセットされる", () => {
        const Time = LifeSim.modules.Time;
        Time.setDay(20);
        Time.reset();
        Test.assert(Time.getWeekday() === 1 && Time.getWeekdayName() === "月", "resetで月曜日に戻るべき");
    });

    Test.register("Time - 全曜日名が正しく取得できる", () => {
        const Time = LifeSim.modules.Time;
        Time.reset();
        const weekdays = [];
        for (let i = 1; i <= 7; i++) {
            Time.setDay(i);
            weekdays.push(Time.getWeekdayName());
        }
        const expected = ["月", "火", "水", "木", "金", "土", "日"];
        Test.assert(
            weekdays.join(",") === expected.join(","),
            "1週間の曜日名が正しく取得されるべき"
        );
    });

    // --------------------------------------------------
    // Complex Scenario Tests
    // --------------------------------------------------

    Test.register("Time - 複雑なシナリオ：進行とリセット", () => {
        const Time = LifeSim.modules.Time;
        Time.reset();
        Time.next(); // 昼
        Time.next(); // 夜
        Time.next(); // 2日目の朝
        Time.setDay(5);
        Time.setSlot(1);
        Time.next(); // 夜
        Time.nextDay(); // 6日目の朝
        Test.assert(Time.getDay() === 6 && Time.getSlot() === 0, "複雑なシナリオの最終状態が正しいべき");
    });

    Test.register("Time - 複雑なシナリオ：境界値", () => {
        const Time = LifeSim.modules.Time;
        Time.reset();
        Time.setDay(1);
        Time.setSlot(LifeSim.config.maxTimeSlot);
        Time.next();
        Test.assert(Time.getDay() === 2 && Time.getSlot() === 0, "最大スロットからnextで翌日になるべき");
    });

    Test.register("Time getSlotName - 各時間帯名が正しい", () => {
        const Time = LifeSim.modules.Time;
        Time.reset();
        Time.setSlot(0);
        const morning = Time.getSlotName();
        Time.setSlot(1);
        const noon = Time.getSlotName();
        Time.setSlot(2);
        const night = Time.getSlotName();
        Test.assert(
            morning === "朝" && noon === "昼" && night === "夜",
            "各時間帯名が正しく取得されるべき"
        );
    });

})();
