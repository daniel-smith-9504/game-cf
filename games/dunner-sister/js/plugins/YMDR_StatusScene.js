/*:
 * @target MZ
 * @plugindesc ステータス画面専用カスタマイズ
 * @author yumidora
 *
 * @help YMDR_StatusScene.js
 *
 * ステータス画面（Scene_Status）専用のカスタマイズスクリプトです。
 * YMDR_MenuManager.jsからScene_Status関連の処理を分離しています。
 *
 * @param SkillIdList
 * @text 主人公取得可能スキルIDリスト
 * @type skill[]
 * @default []
 * @desc ステータス画面で表示するスキルIDのリスト
 */

(() => {
// プラグインパラメータ取得
const pluginName = "YMDR_StatusScene";
const parameters = PluginManager.parameters(pluginName);
let skillIdList = [];
try {
    skillIdList = JSON.parse(parameters["SkillIdList"] || "[]").map(id => Number(id)).filter(id => !isNaN(id));
} catch (e) {
    skillIdList = [];
}

const checkSkillAllAchievement = function(actor) {
    if (!actor || actor.actorId() !== 1 || skillIdList.length === 0) {
        return;
    }
    if (typeof Torigoya === "undefined" || !Torigoya.Achievement2 || !Torigoya.Achievement2.Manager) {
        return;
    }
    const achievementManager = Torigoya.Achievement2.Manager;
    if (skillIdList.every(skillId => actor.isLearnedSkill(skillId))) {
        if (!achievementManager.getAchievement("skillall") && Array.isArray(achievementManager.achievements)) {
            achievementManager.setAchievements(achievementManager.achievements.concat({
                key: "skillall",
                title: "取得可能スキル全取得",
                description: "主人公が取得可能なスキルをすべて取得した。",
                icon: 0,
                hint: "主人公が取得可能なスキルをすべて取得する",
                isSecret: false,
                note: ""
            }));
        }
        achievementManager.unlock("skillall");
    }
};

const _YMDR_Game_Actor_learnSkill = Game_Actor.prototype.learnSkill;
Game_Actor.prototype.learnSkill = function(skillId) {
    _YMDR_Game_Actor_learnSkill.call(this, skillId);
    checkSkillAllAchievement(this);
};

// ステータス画面のキャラクター切り替えボタンを非表示にする
Scene_Status.prototype.createButtons = function() {
    // 何もしない
};

// ステータス画面をカスタマイズして menu.png 画像のみを表示
Scene_Status.prototype.create = function() {
    Scene_MenuBase.prototype.create.call(this);
    checkSkillAllAchievement($gameActors.actor(1));
    if (this._backgroundSprite) {
        this.removeChild(this._backgroundSprite); // デフォルト背景を削除
        this._backgroundSprite = null;
    }
    this.createMenuImage();
};

// ESCキーと右クリックでメニューに戻る処理を追加
Scene_Status.prototype.update = function() {
    Scene_MenuBase.prototype.update.call(this);
    if (Input.isTriggered('cancel') || TouchInput.isCancelled()) {
        SoundManager.playCancel();
        this.popScene();
    }
};

Scene_Status.prototype.createMenuImage = function() {
    const actor = $gameParty.leader();
    this._menuSprite = new Sprite();
    this._menuSprite.bitmap = ImageManager.loadPicture("menu/rina_status");
    if (actor.actorId() === 2) {
        this._menuSprite.bitmap = ImageManager.loadPicture("menu/hutaba_status");
    }
    this.addChildAt(this._menuSprite, 0); // 最背面に追加
    this.createVariableText();
};

Scene_Status.prototype.createVariableText = function() {
    let lewdValue = (typeof window.getPlayerJii === "function")
        ? window.getPlayerJii()
        : $gameVariables.value(502); // フォールバック
    this.createTextSpriteFromValue(lewdValue, 290, 193);
    // lewdValue = (typeof window.getPlayerRosyutu === "function")
    //     ? window.getPlayerRosyutu()
    //     : $gameVariables.value(503); // フォールバック
    // this.createTextSpriteFromValue(lewdValue, 290, 226);
    lewdValue = (typeof window.getPlayerSekuhara === "function")
        ? window.getPlayerSekuhara()
        : $gameVariables.value(504); // フォールバック
    this.createTextSpriteFromValue(lewdValue, 290, 226);
    lewdValue = (typeof window.getPlayerKiss === "function")
        ? window.getPlayerKiss()
        : $gameVariables.value(505); // フォールバック
    this.createTextSpriteFromValue(lewdValue, 290, 259);
    lewdValue = (typeof window.getPlayerSiohuki === "function")
        ? window.getPlayerSiohuki()
        : $gameVariables.value(506); // フォールバック
    this.createTextSpriteFromValue(lewdValue, 290, 292);
    lewdValue = (typeof window.getPlayerNakadasi === "function")
        ? window.getPlayerNakadasi()
        : $gameVariables.value(507); // フォールバック
    this.createTextSpriteFromValue(lewdValue, 290, 325);
    lewdValue = (typeof window.getPlayerInsei === "function")
        ? window.getPlayerInsei()
        : $gameVariables.value(508); // フォールバック
    this.createTextSpriteFromValue(lewdValue, 290, 358);
    lewdValue = (typeof window.getPlayerZechou === "function")
        ? window.getPlayerZechou()
        : $gameVariables.value(509); // フォールバック
    this.createTextSpriteFromValue(lewdValue, 290, 391);
    // lewdValue = (typeof window.getPlayerOkazu === "function")
    //     ? window.getPlayerOkazu()
    //     : $gameVariables.value(510); // フォールバック
    // this.createTextSpriteFromValue(lewdValue, 290, 459);
    lewdValue = (typeof window.getPlayerTicking === "function")
        ? window.getPlayerTicking()
        : $gameVariables.value(511); // フォールバック
    this.createTextSpriteFromValue(lewdValue, 290, 424);

    // // 淫乱度
    // lewdValue = (typeof window.getPlayerLust === "function")
    //     ? window.getPlayerLust()
    //     : $gameVariables.value(516); // フォールバック
    // this.createTextSpriteFromValue(lewdValue, 460, 280);
    // 好感度
    let favorability = 0;
    try {
        if (window.LifeSim && LifeSim.modules && LifeSim.modules.Stats && typeof LifeSim.modules.Stats.get === "function") {
            favorability = LifeSim.modules.Stats.get("favorability");
        } else {
            favorability = $gameVariables.value(518); // フォールバック
        }
    } catch (e) {
        favorability = $gameVariables.value(518); // フォールバック
    }
    this.createTextSpriteFromValue(favorability, 460, 370);

    // 各部位経験
    lewdValue = (typeof window.getPlayerKouin === "function")
        ? window.getPlayerKouin()
        : $gameVariables.value(521); // フォールバック
    this.createTextSpriteFromValue(lewdValue, 700, 184);
    lewdValue = (typeof window.getPlayerTikubi === "function")
        ? window.getPlayerTikubi()
        : $gameVariables.value(522); // フォールバック
    this.createTextSpriteFromValue(lewdValue, 1080, 296);
    lewdValue = (typeof window.getPlayerInkaku === "function")
        ? window.getPlayerInkaku()
        : $gameVariables.value(523); // フォールバック
    this.createTextSpriteFromValue(lewdValue, 700, 502);
    
};

Scene_Status.prototype.createTextSpriteFromValue = function(value, x, y) {
    const textSprite = new Sprite();
    textSprite.bitmap = new Bitmap(200, 50);
    textSprite.bitmap.fontSize = 26;
    textSprite.bitmap.fontBold = true;
    textSprite.bitmap.textColor = "#fba9fc";
    textSprite.bitmap.outlineWidth = 0;

    textSprite.bitmap.drawText(value, 0, 0, 200, 50, "left");

    textSprite.x = x;
    textSprite.y = y;

    this.addChild(textSprite);
};

Scene_Status.prototype.createTextSprite = function(variableId, x, y) {
    const textSprite = new Sprite();
    textSprite.bitmap = new Bitmap(200, 50);
    textSprite.bitmap.fontSize = 26;
    textSprite.bitmap.fontBold = true;
    textSprite.bitmap.textColor = "#fba9fc";
    textSprite.bitmap.outlineWidth = 0;
    const currentValue = $gameVariables.value(variableId);
    textSprite.bitmap.drawText(currentValue, 0, 0, 200, 50, "left");
    textSprite.x = x;
    textSprite.y = y;
    this.addChild(textSprite);
};

Scene_Status.prototype.refreshActor = function() {
    // 何もしない - 画像のみを表示
};

Scene_Status.prototype.createStatusWindow = function() {
    // 何もしない - ウィンドウを作成しない
};

Scene_Status.prototype.createStatusParamsWindow = function() {
    // 何もしない - パラメータウィンドウを作成しない
};

Scene_Status.prototype.createStatusEquipWindow = function() {
    // 何もしない - 装備ウィンドウを作成しない
};


// ステータス画面用スキル表示ウィンドウ
function Window_StatusSkills(rect, actor) {
    Window_Selectable.call(this, rect);
    this._actor = actor;
    // アクターが現在習得しているスキルのみ保持
    this._skillList = actor ? actor.skills() : [];
    this.backOpacity = 60; // 背景の透明度を下げる（0:完全透明, 255:不透明, 60はかなり薄い）
    this.refresh();
    // アクターIDが1の場合のみ選択とアクティブ化
    if (actor && actor.actorId() === 1) {
        this.select(0);
        this.activate();
    } else {
        this.select(-1);
        this.deactivate();
    }
}

Window_StatusSkills.prototype = Object.create(Window_Selectable.prototype);
Window_StatusSkills.prototype.constructor = Window_StatusSkills;

Window_StatusSkills.prototype.maxCols = function() {
    return 3;
};

Window_StatusSkills.prototype.itemRect = function(index) {
    // 3列レイアウト用にrect計算
    const cols = this.maxCols();
    const colWidth = Math.floor(this.width / cols);
    const row = Math.floor(index / cols);
    const col = index % cols;
    const x = col * colWidth;
    const y = row * this.itemHeight();
    return new Rectangle(x, y, colWidth, this.itemHeight());
};

Window_StatusSkills.prototype.maxItems = function() {
    return skillIdList.length;
};

Window_StatusSkills.prototype.itemHeight = function() {
    return 28;
};

Window_StatusSkills.prototype.isCursorMovable = function() {
    // アクターIDが1でない場合はカーソル移動不可
    if (!this._actor || this._actor.actorId() !== 1) {
        return false;
    }
    return Window_Selectable.prototype.isCursorMovable.call(this);
};

Window_StatusSkills.prototype.isCursorVisible = function() {
    // アクターIDが1でない場合はカーソル非表示
    if (!this._actor || this._actor.actorId() !== 1) {
        return false;
    }
    return Window_Selectable.prototype.isCursorVisible.call(this);
};

Window_StatusSkills.prototype.drawItem = function(index) {
    // アクターIDが1でない場合は何も描画しない
    if (!this._actor || this._actor.actorId() !== 1) {
        return;
    }
    const skillId = skillIdList[index];
    let skill = null;
    if (Array.isArray(this._skillList)) {
        skill = this._skillList.find(s => s.id === skillId);
    }
    const rect = this.itemRect(index);
    let text = "？？？";
    if (skill) {
        text = skill.name;
    }
    // 選択状態の描画（Selectable標準API）
    if (this.index() === index && this.active) {
        this.changePaintOpacity(true);
    }
    this.contents.fontSize = 14;
    this.changeTextColor(ColorManager.normalColor());
    // 中央揃え: y座標をitemHeightとfontSizeで調整
    const textX = rect.x + 4;
    const textY = rect.y - Math.floor((this.itemHeight() - this.contents.fontSize) / 2);
    this.drawText(text, textX, textY, rect.width, 'left');
};

Window_StatusSkills.prototype.refresh = function() {
    this.contents.clear();
    for (let i = 0; i < this.maxItems(); i++) {
        this.drawItem(i);
    }
    // 下部に説明文表示
    this.drawSkillDescription();
};

Window_StatusSkills.prototype.drawSkillDescription = function() {
    // アクターIDが1でない場合は何も描画しない
    if (!this._actor || this._actor.actorId() !== 1) {
        return;
    }
    const index = this.index();
    const skillId = skillIdList[index];
    let skill = null;
    if (Array.isArray(this._skillList)) {
        skill = this._skillList.find(s => s.id === skillId);
    }
    let desc = "";
    if (skill) {
        desc = skill.description || "";
    } else {
        desc = "未取得の特殊体質です";
        const skillData = $dataSkills[skillId];
        const hint = skillData && skillData.meta ? skillData.meta.hint : "";
        if (hint) {
            desc += `\nヒント：${hint}`;
        }
    }
    this.contents.fontSize = 14;
    this.changeTextColor(ColorManager.normalColor());
    const lines = String(desc).split("\n");
    const lineHeight = 24;
    const maxLines = 2;
    const startY = this.height - 80;
    lines.slice(0, maxLines).forEach((line, index) => {
        this.drawText(line, 8, startY + index * lineHeight, this.width - 16, 'left');
    });
};

// 選択時に説明文も更新
Window_StatusSkills.prototype.select = function(index) {
    Window_Selectable.prototype.select.call(this, index);
    this.refresh();
};

// Scene_Status拡張：スキルウィンドウ生成
const _YMDR_Scene_Status_create = Scene_Status.prototype.create;
Scene_Status.prototype.create = function() {
    _YMDR_Scene_Status_create.call(this);
    this.createSkillsWindow();
};

Scene_Status.prototype.createSkillsWindow = function() {
    const actor = this.actor ? this.actor() : $gameParty.leader();
    const rect = new Rectangle(20, 540, 550, 200);
    this._skillsWindow = new Window_StatusSkills(rect, actor);
    this.addChild(this._skillsWindow);
};

})();

