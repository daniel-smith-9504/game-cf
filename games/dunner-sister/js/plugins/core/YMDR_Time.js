/*:
 * @target MZ
 * @plugindesc 時間管理プラグイン
 * @author yumidora
 *
 * @help YMDR_Time.js
 *
 * このプラグインは時間管理を担当する。
 * 現在の日数、現在の時間帯（朝・昼・夜）、曜日、時間を進める操作などを提供する。
 *
 * @command GetCurrentSlot
 * @text 現在slot取得
 * @desc 現在のslot番号を取得して指定した変数に代入します。
 *
 * @arg VariableID
 * @text 代入先変数
 * @desc 取得したslot番号を代入する変数ID
 * @type variable
 * @default 1
 *
 */

(() => {
  'use strict';

  const pluginName = "YMDR_Time";

  // --------------------------------------------------
  // Dependency check
  // --------------------------------------------------
  if (!window.LifeSim || !LifeSim.flags.coreReady) {
    throw new Error("LifeSim_Core is required for LifeSim_Time");
  }

  // --------------------------------------------------
  // 曜日定義
  // --------------------------------------------------
  const WEEKDAYS = ["日", "一", "二", "三", "四", "五", "六"];

  // --------------------------------------------------
  // スロット内フェーズ定義
  //   インデックスは _slot に対応（0:朝 1:昼 2:夜）
  //   SLOT_PHASES[i] の数だけフェーズが存在する
  // --------------------------------------------------
  const SLOT_PHASES = [
    ["早上"],         // slot 0: 朝（1フェーズ）
    ["中午"],         // slot 1: 昼（1フェーズ）
    ["傍晚", "夜晚", "深夜"], // slot 2: 夜（3フェーズ）
  ];

  // --------------------------------------------------
  // Time module
  // --------------------------------------------------
  const Time = {
    _day: 1,
    _slot: 0,    // 0:朝 1:昼 2:夜
    _phase: 0,   // スロット内フェーズ（0始まり）
    _weekday: 0, // 0:日曜 1:月曜 ... 6:土曜

    // -----------------------------
    // Getters
    // -----------------------------
    getDay() {
      return this._day;
    },

    getSlot() {
      return this._slot;
    },

    getSlotName() {
      return LifeSim.config.timeSlots[this._slot];
    },

    getPhase() {
      return this._phase;
    },

    getPhaseName() {
      return SLOT_PHASES[this._slot][this._phase];
    },

    getMaxPhase() {
      return SLOT_PHASES[this._slot].length;
    },

    isLastPhase() {
      return this._phase >= SLOT_PHASES[this._slot].length - 1;
    },

    getWeekday() {
      return this._weekday;
    },

    getWeekdayName() {
      return WEEKDAYS[this._weekday];
    },

    isWeekend() {
      return this._weekday === 0 || this._weekday === 6; // 日曜または土曜
    },

    isWeekday() {
      return !this.isWeekend();
    },

    // -----------------------------
    // Setters (制限付き)
    // -----------------------------
    setDay(day) {
      if (!LifeSim.utils.isInt(day) || day < 1) {
        throw new Error("[LifeSim_Time] Invalid day value");
      }
      this._day = day;
      this._updateWeekday();
    },

    setSlot(slot) {
      if (!LifeSim.utils.isInt(slot)) {
        throw new Error("[LifeSim_Time] Invalid slot value");
      }
      this._slot = LifeSim.utils.clamp(
        slot,
        0,
        LifeSim.config.maxTimeSlot
      );
      this._phase = 0;
    },

    setPhase(phase) {
      if (!LifeSim.utils.isInt(phase) || phase < 0) {
        throw new Error("[LifeSim_Time] Invalid phase value");
      }
      this._phase = LifeSim.utils.clamp(phase, 0, SLOT_PHASES[this._slot].length - 1);
    },

    // -----------------------------
    // 曜日更新
    // -----------------------------
    _updateWeekday() {
      // 日数から曜日を計算（1日目を月曜日として開始）
      this._weekday = (this._day) % 7;
    },

    // -----------------------------
    // Progress
    // -----------------------------
    /**
     * 時間帯を進める
     * フェーズが残っている場合はフェーズを進める
     * フェーズが末尾の場合はスロットを進める（夜 → 翌朝 もここで処理）
     */
    next() {
      const maxPhase = SLOT_PHASES[this._slot].length;

      if (this._phase < maxPhase - 1) {
        // 同スロット内の次フェーズへ
        this._phase++;
        LifeSim.utils.log(
          "Phase advanced:",
          this.getPhaseName(),
          `（第${this._day}天 星期${this.getWeekdayName()}）`
        );
      } else {
        // スロット末尾 → 次スロットへ
        this._phase = 0;
        this._slot++;

        if (this._slot > LifeSim.config.maxTimeSlot) {
          this._slot = 0;
          this._day++;
          this._updateWeekday();
          LifeSim.utils.log("Day advanced to", this._day, `（星期${this.getWeekdayName()}）`);
        }

        LifeSim.utils.log(
          "Time advanced:",
          this.getSlotName(),
          `（第${this._day}天 星期${this.getWeekdayName()}）`
        );
      }

      // UI更新
      LifeSim.ui.emit("timeChanged");
    },

    /**
     * 強制的に翌日へ
     */
    nextDay() {
      this._slot = 0;
      this._phase = 0;
      this._day++;
      this._updateWeekday();
      LifeSim.utils.log("Forced next day:", this.getDay(), `（星期${this.getWeekdayName()}）`);
    },

    /**
     * 初期化（ニューゲーム用）
     */
    reset() {
      this._day = 1;
      this._slot = 0;
      this._phase = 0;
      this._weekday = 1; // 1日目は月曜日
      LifeSim.utils.log("Time reset");
      LifeSim.ui.emit("timeChanged");
    },

    // -----------------------------
    // セーブ/ロード用データ
    // -----------------------------
    getSaveData() {
      return {
        day: this._day,
        slot: this._slot,
        phase: this._phase,
      };
    },

    loadSaveData(saveData) {
      if (!saveData || typeof saveData !== "object") {
        this.reset();
        return;
      }

      const day = Number.isInteger(saveData.day) ? saveData.day : 1;
      const slot = Number.isInteger(saveData.slot) ? saveData.slot : 0;
      const phase = Number.isInteger(saveData.phase) ? saveData.phase : 0;

      this._day = Math.max(1, day);
      this._slot = LifeSim.utils.clamp(slot, 0, LifeSim.config.maxTimeSlot);
      this._phase = LifeSim.utils.clamp(phase, 0, SLOT_PHASES[this._slot].length - 1);
      this._updateWeekday();
    },
  };

  // --------------------------------------------------
  // Register
  // --------------------------------------------------
  LifeSim.register("Time", Time);

  // --------------------------------------------------
  // セーブ/ロード対応
  // --------------------------------------------------
  const _DataManager_makeSaveContents = DataManager.makeSaveContents;
  DataManager.makeSaveContents = function() {
    const contents = _DataManager_makeSaveContents.call(this);
    contents.lifesimTime = Time.getSaveData();
    return contents;
  };

  const _DataManager_extractSaveContents = DataManager.extractSaveContents;
  DataManager.extractSaveContents = function(contents) {
    _DataManager_extractSaveContents.call(this, contents);
    Time.loadSaveData(contents ? contents.lifesimTime : null);
  };

  PluginManager.registerCommand(pluginName, "GetCurrentSlot", args => {
    const variableId = Number(args.VariableID) || 1;
    const slot = Time.getSlot();
    $gameVariables.setValue(variableId, slot + 1); // 1始まりに変換
  });

})();

