/*:
 * @target MZ
 * @plugindesc プレイヤー関連のデータ管理プラグイン
 * @author yumidora
 *
 * @help YMDR_PlayerDateManager.js
 *
 * プレイヤーの各種データを管理するためのプラグインです。
 * 必要に応じて機能を追加してください。
 *
 * @param actorInitialStats
 * @text アクター初期ステータス設定
 * @desc 各アクターの初期ステータスを設定します。
 * @type struct<ActorStats>[]
 * @default []
 *
 * @command GetPlayerLust
 * @text 淫乱度取得
 * @desc 指定アクターの淫乱度を取得して指定変数に代入します。
 *
 * @arg ActorID
 * @text アクターID
 * @desc アクターID（数値）または "vN" 形式で変数参照。省略すると先頭アクターを使います。
 * @type string
 *
 * @arg VariableID
 * @text 代入先変数
 * @desc 取得した淫乱度を代入する変数のID
 * @type variable
 * @default 1
 *
 * @command SetPlayerLust
 * @text 淫乱度設定
 * @desc 指定アクターの淫乱度を設定または増減します。値に「+N」/"-N"で相対変更可能。変数参照は "vN"。
 *
 * @arg ActorID
 * @text アクターID
 * @desc アクターID（数値）または "vN" 形式で変数参照。省略すると先頭アクターを使います。
 * @type string
 * @default
 *
 * @arg Value
 * @text 値
 * @desc 設定する値、または "+N" / "-N" 形式で相対変更、"vN" で変数参照
 * @type string
 * @default

 * @command SetActorStat
 * @text アクターステータス設定
 * @desc 指定アクターのActorStats項目を設定します。数値項目は「+N」/"-N" で相対変更、"vN" で変数参照可能。

 * @arg ActorID
 * @text アクターID
 * @desc アクターID（数値）または "vN" 形式で変数参照。省略すると先頭アクターを使います。
 * @type string
 * @default

 * @arg StatKey
 * @text ステータス項目
 * @desc 設定対象のActorStats項目
 * @type select
 * @option 淫乱度
 * @value lust
 * @option 口淫経験
 * @value kouin
 * @option 乳首経験
 * @value tikubi
 * @option 陰核経験
 * @value inkaku
 * @option 自慰
 * @value jii
 * @option 露出
 * @value rosyutu
 * @option セクハラ
 * @value sekuhara
 * @option キス
 * @value kiss
 * @option 潮吹き
 * @value siohuki
 * @option 中出し
 * @value nakadasi
 * @option 飲精
 * @value insei
 * @option 絶頂
 * @value zechou
 * @option おかず回数
 * @value okazu
 * @option くすぐり回数
 * @value ticking
 * @option 初体験相手
 * @value firstPartner
 * @default lust

 * @arg Value
 * @text 値
 * @desc 設定する値。数値項目は "+N" / "-N" の相対変更と "vN" 変数参照に対応。firstPartner は文字列として設定。
 * @type string
 * @default

 */

/*~struct~ActorStats:
 *
 * @param actorId
 * @text アクターID
 * @desc 対象のアクターID
 * @type actor
 * @default 1
 *
 * @param lust
 * @text 淫乱度
 * @desc 淫乱度の初期値
 * @type number
 * @default 0
 *
 * @param kouin
 * @text 口淫経験
 * @desc 口淫経験の初期値
 * @type number
 * @default 0
 *
 * @param tikubi
 * @text 乳首経験
 * @desc 乳首経験の初期値
 * @type number
 * @default 0
 *
 * @param inkaku
 * @text 陰核経験
 * @desc 陰核経験の初期値
 * @type number
 * @default 0
 *
 * @param jii
 * @text 自慰
 * @desc 自慰の初期値
 * @type number
 * @default 0
 *
 * @param rosyutu
 * @text 露出
 * @desc 露出の初期値
 * @type number
 * @default 0
 *
 * @param sekuhara
 * @text セクハラ
 * @desc セクハラの初期値
 * @type number
 * @default 0
 *
 * @param kiss
 * @text キス
 * @desc キスの初期値
 * @type number
 * @default 0
 *
 * @param siohuki
 * @text 潮吹き
 * @desc 潮吹きの初期値
 * @type number
 * @default 0
 *
 * @param nakadasi
 * @text 中出し
 * @desc 中出しの初期値
 * @type number
 * @default 0
 *
 * @param insei
 * @text 飲精
 * @desc 飲精の初期値
 * @type number
 * @default 0
 *
 * @param zechou
 * @text 絶頂
 * @desc 絶頂の初期値
 * @type number
 * @default 0
 *
 * @param okazu
 * @text おかずにされた回数
 * @desc おかずにされた回数の初期値
 * @type number
 * @default 0
 *
 * @param ticking
 * @text くすぐられた回数
 * @desc くすぐられた回数の初期値
 * @type number
 * @default 0
 *
 * @param firstPartner
 * @text 初体験相手
 * @desc 初体験相手の名前
 * @type string
 * @default
 */

(() => {
    'use strict';
    const pluginName = 'YMDR_PlayerDateManager';
    const actorStatKeys = [
        "lust", "kouin", "tikubi", "inkaku", "jii", "rosyutu", "sekuhara",
        "kiss", "siohuki", "nakadasi", "insei", "zechou", "okazu", "ticking", "firstPartner"
    ];
    const numericStatKeys = new Set([
        "lust", "kouin", "tikubi", "inkaku", "jii", "rosyutu", "sekuhara",
        "kiss", "siohuki", "nakadasi", "insei", "zechou", "okazu", "ticking"
    ]);

    // プラグインパラメータの取得
    const parameters = PluginManager.parameters(pluginName);
    const actorInitialStatsRaw = JSON.parse(parameters['actorInitialStats'] || '[]');
    
    // アクターごとの初期値を格納するオブジェクト
    const actorInitialStats = {};
    actorInitialStatsRaw.forEach(dataStr => {
        const data = JSON.parse(dataStr);
        const actorId = Number(data.actorId || 1);
        actorInitialStats[actorId] = {
            lust: Number(data.lust || 0),
            kouin: Number(data.kouin || 0),
            tikubi: Number(data.tikubi || 0),
            inkaku: Number(data.inkaku || 0),
            jii: Number(data.jii || 0),
            rosyutu: Number(data.rosyutu || 0),
            sekuhara: Number(data.sekuhara || 0),
            kiss: Number(data.kiss || 0),
            siohuki: Number(data.siohuki || 0),
            nakadasi: Number(data.nakadasi || 0),
            insei: Number(data.insei || 0),
            zechou: Number(data.zechou || 0),
            okazu: Number(data.okazu || 0),
            ticking: Number(data.ticking || 0),
            firstPartner: String(data.firstPartner || "")
        };
    });

    // アクターIDごとにplayerDateを格納するオブジェクト
    let playerDates = {};

    // デフォルト値生成関数（プラグインパラメータで設定された値を使用）
    function defaultPlayerDate(actorId) {
        if (actorInitialStats[actorId]) {
            // アクター固有の設定がある場合はそれを使用
            return Object.assign({}, actorInitialStats[actorId]);
        } else {
            // デフォルト値
            return {
                lust: 0,
                kouin: 0,
                tikubi: 0,
                inkaku: 0,
                jii: 0,
                rosyutu: 0,
                sekuhara: 0,
                kiss: 0,
                siohuki: 0,
                nakadasi: 0,
                insei: 0,
                zechou: 0,
                okazu: 0,
                ticking: 0,
                firstPartner: ""
            };
        }
    }

    // アクターID取得（先頭アクター）
    function getCurrentActorId() {
        return $gameParty.leader() ? $gameParty.leader().actorId() : 1;
    }

    function resolveActorIdArg(actorIdArg) {
        let actorId = actorIdArg;
        if (typeof actorId === 'string' && actorId.startsWith('v')) {
            actorId = $gameVariables.value(Number(actorId.slice(1)));
        }
        return (actorId === null || actorId === "" || typeof actorId === 'undefined')
            ? undefined
            : Number(actorId);
    }

    function parseNumericStatValue(valueArg, currentValue) {
        if (typeof valueArg === 'string' && valueArg.startsWith('v')) {
            return Number($gameVariables.value(Number(valueArg.slice(1))) || 0);
        }
        if (typeof valueArg === 'string' && (valueArg.startsWith('+') || valueArg.startsWith('-'))) {
            const delta = Number(valueArg) || 0;
            return Number(currentValue || 0) + delta;
        }
        return Number(valueArg) || 0;
    }

    // playerDate取得（なければ初期化）
    function getPlayerDate(actorId) {
        actorId = actorId || getCurrentActorId();
        if (!playerDates[actorId]) playerDates[actorId] = defaultPlayerDate(actorId);
        return playerDates[actorId];
    }
    // 初体験相手の名前
    window.getPlayerFirstPartner = function(actorId) {
        return getPlayerDate(actorId).firstPartner;
    };
    window.setPlayerFirstPartner = function(name, actorId) {
        getPlayerDate(actorId).firstPartner = String(name || "");
    };

    // 自慰
    window.getPlayerJii = function(actorId) {
        return getPlayerDate(actorId).jii;
    };
    window.setPlayerJii = function(value, actorId) {
        const num = Number(value);
        if (!isNaN(num)) getPlayerDate(actorId).jii = num;
    };

    // 露出
    window.getPlayerRosyutu = function(actorId) {
        return getPlayerDate(actorId).rosyutu;
    };
    window.setPlayerRosyutu = function(value, actorId) {
        const num = Number(value);
        if (!isNaN(num)) getPlayerDate(actorId).rosyutu = num;
    };

    // セクハラ
    window.getPlayerSekuhara = function(actorId) {
        return getPlayerDate(actorId).sekuhara;
    };
    window.setPlayerSekuhara = function(value, actorId) {
        const num = Number(value);
        if (!isNaN(num)) getPlayerDate(actorId).sekuhara = num;
    };

    // キス
    window.getPlayerKiss = function(actorId) {
        return getPlayerDate(actorId).kiss;
    };
    window.setPlayerKiss = function(value, actorId) {
        const num = Number(value);
        if (!isNaN(num)) getPlayerDate(actorId).kiss = num;
    };

    // 潮吹き
    window.getPlayerSiohuki = function(actorId) {
        return getPlayerDate(actorId).siohuki;
    };
    window.setPlayerSiohuki = function(value, actorId) {
        const num = Number(value);
        if (!isNaN(num)) getPlayerDate(actorId).siohuki = num;
    };

    // 中出し
    window.getPlayerNakadasi = function(actorId) {
        return getPlayerDate(actorId).nakadasi;
    };
    window.setPlayerNakadasi = function(value, actorId) {
        const num = Number(value);
        if (!isNaN(num)) getPlayerDate(actorId).nakadasi = num;
    };

    // 飲精
    window.getPlayerInsei = function(actorId) {
        return getPlayerDate(actorId).insei;
    };
    window.setPlayerInsei = function(value, actorId) {
        const num = Number(value);
        if (!isNaN(num)) getPlayerDate(actorId).insei = num;
    };

    // 絶頂
    window.getPlayerZechou = function(actorId) {
        return getPlayerDate(actorId).zechou;
    };
    window.setPlayerZechou = function(value, actorId) {
        const num = Number(value);
        if (!isNaN(num)) getPlayerDate(actorId).zechou = num;
    };

    // オカズ
    window.getPlayerOkazu = function(actorId) {
        return getPlayerDate(actorId).okazu;
    };
    window.setPlayerOkazu = function(value, actorId) {
        const num = Number(value);
        if (!isNaN(num)) getPlayerDate(actorId).okazu = num;
    };

    // くすぐり
    window.getPlayerTicking = function(actorId) {
        return getPlayerDate(actorId).ticking;
    };
    window.setPlayerTicking = function(value, actorId) {
        const num = Number(value);
        if (!isNaN(num)) getPlayerDate(actorId).ticking = num;
    };

    // 淫乱度
    window.getPlayerLust = function(actorId) {
        return getPlayerDate(actorId).lust;
    };
    window.setPlayerLust = function(value, actorId) {
        const num = Number(value);
        if (!isNaN(num)) {
            getPlayerDate(actorId).lust = num;
            // 淫乱度による実績取得
            if (typeof Torigoya !== 'undefined' && Torigoya.Achievement2 && Torigoya.Achievement2.Manager) {
                if (num >= 50) {
                    Torigoya.Achievement2.Manager.unlock('Lust50over');
                }
                if (num >= 20) {
                    Torigoya.Achievement2.Manager.unlock('Lust20over');
                }
            }
        }
    };

    // 口淫経験値
    window.getPlayerKouin = function(actorId) {
        return getPlayerDate(actorId).kouin;
    };
    window.setPlayerKouin = function(value, actorId) {
        const num = Number(value);
        if (!isNaN(num)) getPlayerDate(actorId).kouin = num;
    };

    // 乳首経験値
    window.getPlayerTikubi = function(actorId) {
        return getPlayerDate(actorId).tikubi;
    };
    window.setPlayerTikubi = function(value, actorId) {
        const num = Number(value);
        if (!isNaN(num)) getPlayerDate(actorId).tikubi = num;
    };

    // 陰核経験値
    window.getPlayerInkaku = function(actorId) {
        return getPlayerDate(actorId).inkaku;
    };
    window.setPlayerInkaku = function(value, actorId) {
        const num = Number(value);
        if (!isNaN(num)) getPlayerDate(actorId).inkaku = num;
    };

    // 必要に応じてプレイヤー関連のデータ管理機能を追加してください

    // セーブデータにplayerDatesを保存
    const _DataManager_makeSaveContents = DataManager.makeSaveContents;
    DataManager.makeSaveContents = function() {
        const contents = _DataManager_makeSaveContents.call(this);
        contents.playerDates = playerDates;
        return contents;
    };

    // セーブデータからplayerDatesを復元
    const _DataManager_extractSaveContents = DataManager.extractSaveContents;
    DataManager.extractSaveContents = function(contents) {
        _DataManager_extractSaveContents.call(this, contents);
        if (contents.playerDates) {
            playerDates = contents.playerDates;
        } else {
            playerDates = {};
        }
    };

    // ニューゲーム時にplayerDatesを初期化
    const _DataManager_setupNewGame = DataManager.setupNewGame;
    DataManager.setupNewGame = function() {
        _DataManager_setupNewGame.call(this);
        playerDates = {};
        console.log("[PlayerDateManager] ニューゲーム: プレイヤーステータスを初期化しました");
    };

    // プラグインコマンド: 指定アクターの淫乱度を取得して変数に代入
    PluginManager.registerCommand(pluginName, "GetPlayerLust", args => {
        let actorId = args.ActorID;
        // 変数参照対応 (例: "v10")
        if (typeof actorId === 'string' && actorId.startsWith('v')) {
            actorId = $gameVariables.value(Number(actorId.slice(1)));
        }
        // 未指定の場合は先頭アクターを使用するため、undefined を渡す
        actorId = (actorId === null || actorId === "" || typeof actorId === 'undefined') ? undefined : Number(actorId);
        const variableId = Number(args.VariableID) || 1;
        const lust = (typeof window.getPlayerLust === 'function') ? window.getPlayerLust(actorId) : ($gameVariables ? $gameVariables.value(511) : 0);
        $gameVariables.setValue(variableId, Number(lust) || 0);
    });

    // プラグインコマンド: 指定アクターの淫乱度を設定または相対変更する
    PluginManager.registerCommand(pluginName, "SetPlayerLust", args => {
        const actorId = resolveActorIdArg(args.ActorID);

        let valArg = args.Value;
        let newValue = 0;

        // 値が変数参照形式の場合
        if (typeof valArg === 'string' && valArg.startsWith('v')) {
            newValue = Number($gameVariables.value(Number(valArg.slice(1))) || 0);
        } else if (typeof valArg === 'string' && (valArg.startsWith('+') || valArg.startsWith('-'))) {
            // 相対変更: +N / -N
            const delta = Number(valArg) || 0;
            const current = (typeof window.getPlayerLust === 'function') ? Number(window.getPlayerLust(actorId)) || 0 : ($gameVariables ? Number($gameVariables.value(511)) || 0 : 0);
            newValue = current + delta;
        } else {
            // 直接数値指定 (文字列でも数値変換)
            newValue = Number(valArg) || 0;
        }

        if (typeof window.setPlayerLust === 'function') {
            window.setPlayerLust(newValue, actorId);
            console.log(`SetPlayerLust: actor=${actorId}, newLust=${newValue}`);
            // 淫乱度による実績取得
            if (typeof Torigoya !== 'undefined' && Torigoya.Achievement2 && Torigoya.Achievement2.Manager) {
                if (newValue >= 50) {
                    Torigoya.Achievement2.Manager.unlock('Lust50over');
                }
                if (newValue >= 20) {
                    Torigoya.Achievement2.Manager.unlock('Lust20over');
                }
            }
        } else {
            console.log(`SetPlayerLust: setPlayerLust not available. actor=${actorId}, newLust=${newValue}`);
        }
    });

    // プラグインコマンド: 指定アクターのActorStats項目を設定
    PluginManager.registerCommand(pluginName, "SetActorStat", args => {
        const actorId = resolveActorIdArg(args.ActorID);
        const statKey = String(args.StatKey || "");
        const valueArg = args.Value;

        if (!actorStatKeys.includes(statKey)) {
            console.warn(`[PlayerDateManager] SetActorStat: Unknown stat key: ${statKey}`);
            return;
        }

        if (statKey === "firstPartner") {
            const textValue = (valueArg === null || typeof valueArg === 'undefined') ? "" : String(valueArg);
            getPlayerDate(actorId).firstPartner = textValue;
            return;
        }

        const target = getPlayerDate(actorId);
        const currentValue = Number(target[statKey] || 0);
        const newValue = parseNumericStatValue(valueArg, currentValue);
        target[statKey] = Number.isNaN(newValue) ? currentValue : newValue;

        if (statKey === "lust") {
            window.setPlayerLust(target[statKey], actorId);
        }
    });

})();
