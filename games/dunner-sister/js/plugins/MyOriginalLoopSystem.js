/*:
 * @target MZ
 * @plugindesc setMyMenu
 * @author yumidora
 *
 * @help MyMenu.js
 *
 * setMyMenu
 *
 * @plugindesc サンプルPlugin
 * @target MZ
 * @help
 * 独自コマンドウィンドウを表示するサンプル
 */

/*:ja
 * @target MZ
 * @plugindesc メニュのレイアウト変更
 * @author yumidora
 *
 * @help MyMenu.js
 *
 * メニューのレイアウトを変更する
 * 
 * @command openScene
 * @text シーン開始
 * @desc サンプルシーンの開始。
 *
 */


(() => {

Window_MenuCommand.prototype.makeCommandList = function() {
    this.addMainCommands();
    //this.addFormationCommand();
    this.addOriginalCommands();
    this.addOptionsCommand();
    this.addSaveCommand();
    this.addLoadCommand();
    this.addGameEndCommand();
};

//ロードの追加
Window_MenuCommand.prototype.addLoadCommand = function() {
    if (this.needsCommand("load")) {
        const enabled = this.isSaveEnabled();
        this.addCommand("读档", "load", enabled);
    }
};


/*メニューでスキル，装備，ステータスを選択するとキャラ選択をせず，直接スキル画面に映る
（キャラが一人の場合のみ使って）

*/
Scene_Menu.prototype.commandSkill = function() {
    SceneManager.push(Scene_Skill);
};
Scene_Menu.prototype.commandEquip = function() {
    SceneManager.push(Scene_Equip);
};
Scene_Menu.prototype.commandStatus = function() {
    SceneManager.push(Scene_Status);
};
Scene_Menu.prototype.commandLoad = function() {
    SceneManager.push(Scene_Load);
};

Scene_Menu.prototype.createCommandWindow = function() {
    const rect = this.commandWindowRect();
    const commandWindow = new Window_MenuCommand(rect);
    commandWindow.setHandler("item", this.commandItem.bind(this));
    commandWindow.setHandler("skill", this.commandSkill.bind(this));
    commandWindow.setHandler("equip", this.commandEquip.bind(this));
    commandWindow.setHandler("status", this.commandStatus.bind(this));
    //commandWindow.setHandler("formation", this.commandFormation.bind(this));
    commandWindow.setHandler("options", this.commandOptions.bind(this));
    commandWindow.setHandler("save", this.commandSave.bind(this));
    commandWindow.setHandler("load", this.commandLoad.bind(this));
    commandWindow.setHandler("gameEnd", this.commandGameEnd.bind(this));
    commandWindow.setHandler("cancel", this.popScene.bind(this));
    this.addWindow(commandWindow);
    this._commandWindow = commandWindow;
};

Window_MenuStatus.prototype.drawItemBackground = function(index) {
    const rect = this.itemRect(index);
    // this.drawBackgroundRect(rect);
};

Window_StatusBase.prototype.drawActorSimpleStatus = function(actor, x, y) {
    const lineHeight = this.lineHeight();
    const x2 = x + 180;
    this.drawActorName(actor, x, y);
    // this.drawActorLevel(actor, x, y + lineHeight * 1);
    this.drawActorIcons(actor, x, y + lineHeight * 2);
    this.drawActorClass(actor, x2, y);
    // this.placeBasicGauges(actor, x2, y + lineHeight);
};



const Scene_SkillTree = SkillTreeClassAlias.Scene_SkillTree;

//仮作成、シミュレーションシステム
const pluginName = document.currentScript.src.match(/^.*\/(.*).js$/)[1];
// Plugin Command
PluginManager.registerCommand(pluginName, "openScene", () => {
    SceneManager.push(Scene_SchoolScheduleMenu);
});

//サンプルウィンドウを管理するシーン
class Scene_SchoolScheduleMenu extends Scene_MenuBase {

    static MAX_COMMITTEE_TYPE1 = 2;
    static MAX_COMMITTEE_TYPE2 = 2;
    static MAX_COMMITTEE_TYPE3 = 2;

    constructor() {
        super();
        this.committeeType1Level = 0;
        this.committeeType2Level = 0;
        this.committeeType3Level = 0;
        this.MaxTimeZone = 1;
    }

    create() {
        super.create();
        //ウィンドウレイヤーを作成
        this.createWindowLayer();
        //サイズの決定。x座業,y座標,幅,高さ、
        const rect = new Rectangle(30, 100, 280, 400);
        //ウィンドゥの作成
        this._schoolScheduleWindow = new Window_CommandSample(rect);
        //このウィンドウにフォーカスを当てる。
        this._schoolScheduleWindow.activate();
        //決定・キャンセルでウィンドウを閉じる。
        this._schoolScheduleWindow.setHandler("ok", this.popScene.bind(this));
        this._schoolScheduleWindow.setHandler("cancel", this.opneMenu.bind(this));
        this._schoolScheduleWindow.setHandler("displayString", this.DisplayString.bind(this));
        this._schoolScheduleWindow.setHandler("back", this.popScene.bind(this));
        this._schoolScheduleWindow.setHandler("skillTree", this.CommandSkillTree.bind(this));
        this._schoolScheduleWindow.setHandler("status", this.commandStatus.bind(this));
        this._schoolScheduleWindow.setHandler("action", this.onActionSelected.bind(this));
        this._schoolScheduleWindow.setHandler("committee", this.onCommitteeSelected.bind(this));
        this._schoolScheduleWindow.setHandler("endday", this.advanceDay.bind(this));
        
        this.createDayCounter();
        this._dayWindow.updateDay();

        //上記設定でウィンドウを作成
        this.addWindow(this._schoolScheduleWindow);            
    }

    update(){
        super.update();
        
        if (this._waitCount > 0) {
            this._waitCount--;
            if (this._waitCount === 0) {
                // 待機終了後にフェードイン
                this.startFadeIn(30, false);
            }
        }
    }

    opneMenu() {
        SceneManager.push(Scene_Menu);
    }

    DisplayString() {
        //「サンプル」と書かれた文字を表示
        this._text = new Sprite(new Bitmap(Graphics.width, Graphics.height));
        this._text.bitmap.drawText("Sample", 0, 0, Graphics.width, Graphics.height, "center");
        this._text.x = (Graphics.width - this._text.bitmap.width) / 2;
        this._text.y = (Graphics.height - this._text.bitmap.height) / 2;
        this.addChild(this._text);

        //非アクティブになるので再度アクティブ化
        this._schoolScheduleWindow.activate();
    }

    CommandSkillTree() {
        SceneManager.push(Scene_SkillTree);
    };

    commandStatus() {
        SceneManager.push(Scene_Status);
    };

    onActionSelected() {

        this._schoolScheduleWindow.deactivate(); // メインウィンドウを一時無効に
    
        const rect = new Rectangle(320, 100, 400, 200); // 好きな位置とサイズ
        this._actionDetailWindow = new Window_CommandAction(rect);

        //このウィンドウにフォーカスを当てる。
        this._actionDetailWindow.activate();

        // this._actionDetailWindow.setHandler("ok", this.popScene.bind(this));
        this._actionDetailWindow.setHandler("cancel", this.closeActionWindow.bind(this));
        this._actionDetailWindow.setHandler("actionType1", this.commandActionType1.bind(this));
        this._actionDetailWindow.setHandler("actionType2", this.commandActionType2.bind(this));
        this._actionDetailWindow.setHandler("actionType3", this.commandActionType3.bind(this));
        // this._actionDetailWindow.drawText("授業内容を選んでください", 0, 0, 380, "left");

        // 説明ウィンドウ作成
        this._actionDetailWindow.setHelpWindow = function(helpWindow) {
            this._helpWindow = helpWindow;
        };
    
        this._actionDetailWindow.updateHelp = function() {
            if (this._helpWindow) {
                const symbol = this.currentSymbol();
                const helpText = this._helpTexts[symbol] || "";
                this._helpWindow.setText(helpText);
            }
        };
    
        this._actionDetailWindow._helpTexts = {
            actionType1: "积极与女生交谈",
            actionType2: "认真上课",
            actionType3: "以学生会身份工作"
        };

        this.addWindow(this._actionDetailWindow);

        this._helpWindow = new Window_CommandActionHelp();
        this.addWindow(this._helpWindow);

        this._actionDetailWindow.setHelpWindow(this._helpWindow);
    };

    canAdvanceToNextDay(timeZone) {
        return timeZone > this.MaxTimeZone;
    }

    advanceDay() {
        $gameVariables.setValue(36, $gameVariables.value(36) + 1);
        $gameVariables.setValue(37, 0);
        this._dayWindow.updateDay();
        this.advanceDayEffect();
        this._schoolScheduleWindow.activate();
    }

    advanceDayEffect() {
        // フェードアウト
        this.startFadeOut(30, false);

        this._waitCount = 40;
    }

    executeAction() {
        //時間帯を変える
        $gameVariables.setValue(37, $gameVariables.value(37) + 1);
        if (this.canAdvanceToNextDay($gameVariables.value(37))) {
            this.advanceDay()
        }
        this._dayWindow.updateDay();
        this.closeActionWindow();
    };

    commandActionType1() {
        skt_gainSp1(1,50);
        skt_gainSp2(1,10);
        skt_gainSp3(1,10);
        this.executeAction();
    };

    commandActionType2() {
        skt_gainSp1(1,10);
        skt_gainSp2(1,50);
        skt_gainSp3(1,10);
        this.executeAction();
    };

    commandActionType3() {
        skt_gainSp1(1,10);
        skt_gainSp2(1,10);
        skt_gainSp3(1,50);
        this.executeAction();
    };

    closeActionWindow() {
        this._actionDetailWindow.deactivate();
        this._windowLayer.removeChild(this._actionDetailWindow);
        this._actionDetailWindow = null;
        this._windowLayer.removeChild(this._helpWindow);
        this._helpWindow = null;
        this._schoolScheduleWindow.activate();
    };

    onCommitteeSelected() {

        this._schoolScheduleWindow.deactivate(); // メインウィンドウを一時無効に
    
        const rect = new Rectangle(320, 100, 800, 360); // 好きな位置とサイズ
        this._committeeDetailWindow = new Window_CommandCommittee(rect, this);

        //このウィンドウにフォーカスを当てる。
        this._committeeDetailWindow.activate();

        this._committeeDetailWindow.setHandler("cancel", this.closeCommitteeWindow.bind(this));
        this._committeeDetailWindow.setHandler("committeeType1", this.commandCommitteeType1.bind(this));
        this._committeeDetailWindow.setHandler("committeeType2", this.commandCommitteeType2.bind(this));
        this._committeeDetailWindow.setHandler("committeeType3", this.commandCommitteeType3.bind(this));


        // 説明ウィンドウ作成
        this._committeeDetailWindow.setHelpWindow = function(helpWindow) {
            this._helpWindow = helpWindow;
        };
    
        this._committeeDetailWindow.updateHelp = function() {
            if (this._helpWindow) {
                const symbol = this.currentSymbol();
                let helpText = this._helpTexts[symbol] || "";
    
                switch (symbol) {
                    case "committeeType1":
                        helpText += `\n当前等级：${this._scene.committeeType1Level}/${Scene_SchoolScheduleMenu.MAX_COMMITTEE_TYPE1}`;
                        break;
                    case "committeeType2":
                        helpText += `\n当前等级：${this._scene.committeeType2Level}/${Scene_SchoolScheduleMenu.MAX_COMMITTEE_TYPE2}`;
                        break;
                    case "committeeType3":
                        helpText += `\n当前等级：${this._scene.committeeType3Level}/${Scene_SchoolScheduleMenu.MAX_COMMITTEE_TYPE3}`;
                        break;
                }
    
                this._helpWindow.setText(helpText);
            }
        };
    
        this._committeeDetailWindow._helpTexts = {
            committeeType1: "积极与女生交谈",
            committeeType2: "认真上课",
            committeeType3: "以学生会身份工作"
        };

        this.addWindow(this._committeeDetailWindow);

        this._helpWindow = new Window_CommandActionHelp();
        this.addWindow(this._helpWindow);

        this._committeeDetailWindow.setHelpWindow(this._helpWindow);
    };

    executeCommittee() {
        this._committeeDetailWindow.refresh();
        this._committeeDetailWindow.activate();
    };

    commandCommitteeType1() {
        this.committeeType1Level += 1;
        this.MaxTimeZone += 1;
        this.executeCommittee();
    };

    commandCommitteeType2() {
        this.committeeType2Level += 1;
        this.executeCommittee();
    };

    commandCommitteeType3() {
        this.committeeType3Level += 1;
        this.executeCommittee();
    };

    closeCommitteeWindow() {
        this._committeeDetailWindow.deactivate();
        this._windowLayer.removeChild(this._committeeDetailWindow);
        this._committeeDetailWindow = null;
        this._windowLayer.removeChild(this._helpWindow);
        this._helpWindow = null;
        this._schoolScheduleWindow.activate();
    };

    createDayCounter() {
        this._dayWindow = new Window_DayCounter();
        this.addWindow(this._dayWindow);
    };
}

//サンプルウィンドウ(コマンド型)
class Window_CommandSample extends Window_Command {
    
    makeCommandList(){
        this.addCommand("决定今天的安排", "action");
        this.addCommand("常识改变一览", "skillTree");
        this.addCommand("学生手册", "status");
        this.addCommand("委员会", "committee");
        this.addCommand("前往回想房间", "displayString");
        this.addCommand("查看学园情况", "displayString");
        this.addCommand("结束这一天", "endday");
        this.addCommand("返回", "back");
    }
}

//サンプルウィンドウ(コマンド型)
class Window_CommandAction extends Window_Command {
    
    makeCommandList(){
        this.addCommand("积极与女生交谈", "actionType1");
        this.addCommand("认真上课", "actionType2");
        this.addCommand("以学生会身份工作", "actionType3");
    }
}

class Window_CommandCommittee extends Window_Command {

    initialize(rect, scene) {
        super.initialize(rect);
        this._scene = scene;
        this.refresh();
    }
    
    makeCommandList(){
        if (!this._scene) {
            return;
        }
        const isCommitteeType1Enabled = this._scene.committeeType1Level < Scene_SchoolScheduleMenu.MAX_COMMITTEE_TYPE1;
        const isCommitteeType2Enabled = this._scene.committeeType2Level < Scene_SchoolScheduleMenu.MAX_COMMITTEE_TYPE2;
        const isCommitteeType3Enabled = this._scene.committeeType3Level < Scene_SchoolScheduleMenu.MAX_COMMITTEE_TYPE3;
        this.addCommand("早上のおはようフェラ委員会", "committeeType1", isCommitteeType1Enabled);
        this.addCommand("膝枕委員会", "committeeType2", isCommitteeType2Enabled);
        this.addCommand("風紀委員会", "committeeType3", isCommitteeType3Enabled);
    }
}

Window_CommandCommittee.prototype.itemHeight = function() {
    return 160;
};

Window_CommandCommittee.prototype.maxCols = function() {
    return 2;
};

Window_CommandCommittee.prototype.drawItem = function(index) {
    const rect = this.itemLineRect(index);
    const icon = 79;
    const text = this.commandName(index);

    this.resetTextColor();
    this.contents.fontSize = 24;
    this.drawIcon(icon, rect.x, rect.y + 4);
    this.drawText(text, rect.x + 36, rect.y, rect.width - 36, "left"); 
};

function Window_CommandActionHelp() {
    Window_Base.call(this, new Rectangle(320, 480, 800, 200)); // 表示位置とサイズ
}
Window_CommandActionHelp.prototype = Object.create(Window_Base.prototype);
Window_CommandActionHelp.prototype.constructor = Window_CommandActionHelp;

Window_CommandActionHelp.prototype.setText = function(text) {
    if (this._text !== text) {
        this._text = text;
        this.contents.clear();
        this.drawTextEx(this._text, 0, 0);
    }
};

function Window_DayCounter() {
    const rect = new Rectangle(100, 20, 200, 60); // 表示位置とサイズを調整
    Window_Base.call(this, rect);
    this._day = 0;
    this.refresh();
}
Window_DayCounter.prototype = Object.create(Window_Base.prototype);
Window_DayCounter.prototype.constructor = Window_DayCounter;

Window_DayCounter.prototype.updateDay = function() {
    let currentDay = $gameVariables.value(36);
    this._day = currentDay;
    this.refresh();
};

Window_DayCounter.prototype.refresh = function() {
    this.contents.clear();
    let timeZone;
    switch ($gameVariables.value(37)) {
        case 0:
            timeZone = "早上"
            break;
        case 1:
            timeZone = "中午"
            break;
        case 2:
            timeZone = "傍晚"
            break;
        case 3:
            timeZone = "夜晚"
            break;
    }
    this.drawText(`${timeZone}`, 0, 0, this.contents.width, "left");

    this.drawText(`第${this._day}天`, 0, 0, this.contents.width, "center");
};


})();