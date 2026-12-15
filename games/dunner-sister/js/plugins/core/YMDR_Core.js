/*:
 * @target MZ
 * @plugindesc コアプラグイン
 * @author yumidora
 *
 * @help YMDR_Core.js
 *
 * このプラグインは他のプラグインの基礎となるコアプラグインです。
 *
 * @command GetIsTrialBuild
 * @text 体験版判定取得
 * @desc 体験版かどうかを判定し、指定したスイッチに ON/OFF で代入します。
 *
 * @arg SwitchID
 * @text 代入先スイッチ
 * @desc 判定結果を ON/OFF で代入するスイッチID
 * @type switch
 * @default 1
 *
 */

(() => {
    'use strict';

    // --------------------------------------------------
    // Guard
    // --------------------------------------------------
    if (window.LifeSim) {
        console.warn("[LifeSim] Core already loaded.");
        return;
    }

    // --------------------------------------------------
    // Namespace
    // --------------------------------------------------
    const LifeSim = {
        version: "0.1.0",

        // 登録領域
        modules: {},   // Time, Stats, Actions など
        utils: {},     // 汎用関数
        config: {},    // 定数・設定
        flags: {},     // 実行状態フラグ

        // デバッグ
        debug: false,
    };

    window.LifeSim = LifeSim;

    // --------------------------------------------------
    // Utils
    // --------------------------------------------------

    /**
     * 値を min〜max に収める
     */
    LifeSim.utils.clamp = function (value, min, max) {
        return Math.max(min, Math.min(max, value));
    };

    /**
     * 整数かどうか
     */
    LifeSim.utils.isInt = function (value) {
        return Number.isInteger(value);
    };

    /**
     * 乱数（0〜max-1）
     */
    LifeSim.utils.rand = function (max) {
        return Math.floor(Math.random() * max);
    };

    /**
     * デバッグログ
     */
    LifeSim.utils.log = function (...args) {
        if (LifeSim.debug) {
            console.log("[LifeSim]", ...args);
        }
    };

    /**
     * JSONファイルを同期読み込みする
     */
    LifeSim.utils.loadJsonSync = function (src, errorLabel = "LifeSim") {
        try {
            if (typeof require === "function" && window.Utils && Utils.isNwjs()) {
                const fs = require("fs");
                const path = require("path");
                const basePath = path.dirname(process.mainModule.filename);
                const filePath = path.join(basePath, src);
                const json = fs.readFileSync(filePath, "utf8");
                return JSON.parse(json);
            }

            const xhr = new XMLHttpRequest();
            xhr.open("GET", src, false);
            xhr.overrideMimeType("application/json");
            xhr.send();

            if (xhr.status < 400) {
                return JSON.parse(xhr.responseText);
            }

            throw new Error(`Failed to load: ${src}`);
        } catch (error) {
            throw new Error(`[${errorLabel}] json load failed: ${error.message}`);
        }
    };

    /**
     * レコード形式JSONのスキーマを検証する
     */
    LifeSim.utils.validateRecordMap = function (recordMap, itemValidator, errorLabel = "LifeSim", rootLabel = "records") {
        if (!recordMap || typeof recordMap !== "object" || Array.isArray(recordMap)) {
            throw new Error(`[${errorLabel}] invalid schema: ${rootLabel} must be object`);
        }

        for (const [key, value] of Object.entries(recordMap)) {
            if (!value || typeof value !== "object" || Array.isArray(value)) {
                throw new Error(`[${errorLabel}] invalid schema: ${rootLabel}.${key} must be object`);
            }
            itemValidator(value, key);
        }
    };

    function validateConfig(config) {
        const errorLabel = "LifeSim_Core";

        if (!config || typeof config !== "object" || Array.isArray(config)) {
            throw new Error(`[${errorLabel}] invalid schema: config must be object`);
        }

        if (!Array.isArray(config.timeSlots) || !config.timeSlots.every(slot => typeof slot === "string" && slot.length > 0)) {
            throw new Error(`[${errorLabel}] invalid schema: config.timeSlots must be string array`);
        }

        if (!Number.isInteger(config.maxTimeSlot) || config.maxTimeSlot < 0) {
            throw new Error(`[${errorLabel}] invalid schema: config.maxTimeSlot must be non-negative integer`);
        }

        if (!config.defaultStats || typeof config.defaultStats !== "object" || Array.isArray(config.defaultStats)) {
            throw new Error(`[${errorLabel}] invalid schema: config.defaultStats must be object`);
        }

        for (const [key, value] of Object.entries(config.defaultStats)) {
            if (typeof key !== "string" || key.length === 0) {
                throw new Error(`[${errorLabel}] invalid schema: config.defaultStats key is invalid`);
            }
            if (typeof value !== "number" || Number.isNaN(value)) {
                throw new Error(`[${errorLabel}] invalid schema: config.defaultStats.${key} must be number`);
            }
        }

        LifeSim.utils.validateRecordMap(
            config.statLimits,
            (limit, statKey) => {
                if (typeof limit.min !== "number" || Number.isNaN(limit.min)) {
                    throw new Error(`[${errorLabel}] invalid schema: config.statLimits.${statKey}.min must be number`);
                }
                if (typeof limit.max !== "number" || Number.isNaN(limit.max)) {
                    throw new Error(`[${errorLabel}] invalid schema: config.statLimits.${statKey}.max must be number`);
                }
                if (limit.min > limit.max) {
                    throw new Error(`[${errorLabel}] invalid schema: config.statLimits.${statKey}.min must be <= max`);
                }
            },
            errorLabel,
            "config.statLimits"
        );

        if (config.actionSkip !== undefined) {
            if (!Array.isArray(config.actionSkip)) {
                throw new Error(`[${errorLabel}] invalid schema: config.actionSkip must be array`);
            }

            const validSlots = ["morning", "noon", "night"];
            config.actionSkip.forEach((entry, index) => {
                const label = `config.actionSkip[${index}]`;
                if (!entry || typeof entry !== "object" || Array.isArray(entry)) {
                    throw new Error(`[${errorLabel}] invalid schema: ${label} must be object`);
                }
                if (!Number.isInteger(entry.day) || entry.day < 1) {
                    throw new Error(`[${errorLabel}] invalid schema: ${label}.day must be positive integer`);
                }
                if (!Array.isArray(entry.slots) || entry.slots.length === 0) {
                    throw new Error(`[${errorLabel}] invalid schema: ${label}.slots must be non-empty array`);
                }
                if (!entry.slots.every(slot => validSlots.includes(slot))) {
                    throw new Error(`[${errorLabel}] invalid schema: ${label}.slots contains invalid slot`);
                }
            });
        }
    }

    // --------------------------------------------------
    // Config (定数のみ)
    // --------------------------------------------------
    const configData = LifeSim.utils.loadJsonSync("dataEx/LifeSimConfig.json", "LifeSim_Core");
    validateConfig(configData);
    LifeSim.config = configData;

    // --------------------------------------------------
    // Module management
    // --------------------------------------------------

    /**
     * モジュール登録
     */
    LifeSim.register = function (name, module) {
        if (LifeSim.modules[name]) {
            throw new Error(`[LifeSim] Module already registered: ${name}`);
        }
        LifeSim.modules[name] = module;
        LifeSim.utils.log(`Module registered: ${name}`);
    };

    /**
     * 依存チェック
     */
    LifeSim.require = function (name) {
        if (!LifeSim.modules[name]) {
            throw new Error(`[LifeSim] Required module missing: ${name}`);
        }
        return LifeSim.modules[name];
    };

    // --------------------------------------------------
    // Debug control
    // --------------------------------------------------
    LifeSim.enableDebug = function () {
        LifeSim.debug = true;
        console.log("[LifeSim] Debug enabled");
    };

    LifeSim.disableDebug = function () {
        LifeSim.debug = false;
    };

    // --------------------------------------------------
    // Boot flag
    // --------------------------------------------------
    LifeSim.flags.coreReady = true;

    // ビルド種別フラグ（該当ビルド時のみ true にする）
    LifeSim.flags.isAlphaBuild = false;
    LifeSim.flags.isTrialBuild = false;

    // --------------------------------------
    // UI Event System
    // --------------------------------------
    LifeSim.ui = {
        _listeners: {},

        on(event, callback) {
            if (!this._listeners[event]) {
                this._listeners[event] = [];
            }
            this._listeners[event].push(callback);
        },

        emit(event) {
            const list = this._listeners[event];
            if (!list) return;
            for (const cb of list) {
                cb();
            }
        },
    };

    PluginManager.registerCommand("YMDR_Core", "GetIsTrialBuild", args => {
        const value = !!(LifeSim.flags && LifeSim.flags.isTrialBuild);
        const switchId = Number(args.SwitchID) || 0;

        if (switchId > 0) {
            $gameSwitches.setValue(switchId, value);
        }
    });

})();

