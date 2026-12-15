/*:
 * @target MZ
 * @plugindesc メニューにヘルプ一覧を追加し、選択でコモンイベントを再生する
 * @author yumidora
 *
 * @help YMDR_MenuHelp.js
 *
 * メニュー画面に「ヘルプ」コマンドを追加します。
 *
 * ヘルプコマンドを押すとヘルプ一覧を表示し、
 * 一覧から項目を選ぶと対応するコモンイベントを再生します。
 *
 * コモンイベントは StoryScene 経由で再生します。
 *
 * @param helpCommandName
 * @text メニュー表示名
 * @desc メニューに表示するヘルプコマンド名です。
 * @type string
 * @default ヘルプ
 *
 * @param helpItems
 * @text ヘルプ一覧
 * @desc ヘルプ項目の一覧です。各項目に表示名とコモンイベントIDを設定します。
 * @type struct<HelpItem>[]
 * @default []
 */

/*~struct~HelpItem:
 *
 * @param name
 * @text 項目名
 * @desc ヘルプ一覧に表示する項目名です。
 * @type string
 * @default ヘルプ項目
 *
 * @param commonEventId
 * @text コモンイベントID
 * @desc 選択時に再生するコモンイベントIDです。
 * @type common_event
 * @default 1
 *
 * @param description
 * @text 説明文
 * @desc 項目選択時に上部ヘルプ欄へ表示する説明文です。
 * @type multiline_string
 * @default
 */

(() => {
  'use strict';

  const pluginName = 'YMDR_MenuHelp';
  const parameters = PluginManager.parameters(pluginName);

  const HELP_SYMBOL = 'ymdrHelp';
  const HELP_COMMAND_NAME = String(parameters.helpCommandName || '帮助');

  function parseHelpItems(raw) {
    let source = [];
    try {
      source = JSON.parse(raw || '[]');
    } catch (e) {
      console.error('[YMDR_MenuHelp] Failed to parse helpItems.', e);
      return [];
    }

    if (!Array.isArray(source)) {
      return [];
    }

    return source
      .map(item => {
        try {
          const data = typeof item === 'string' ? JSON.parse(item) : item;
          return {
            name: String((data && data.name) || ''),
            commonEventId: Number((data && data.commonEventId) || 0),
            description: String((data && data.description) || ''),
          };
        } catch (e) {
          console.warn('[YMDR_MenuHelp] Ignored invalid help item.', item);
          return null;
        }
      })
      .filter(item => item && item.name.length > 0);
  }

  const HELP_ITEMS = parseHelpItems(parameters.helpItems);

  class Window_YMDR_MenuHelpList extends Window_Command {
    constructor(rect, items) {
      super(rect);
      this._helpItems = Array.isArray(items) ? items : [];
      this.refresh();
      this.select(0);
      this.activate();
    }

    maxCols() {
      return 1;
    }

    makeCommandList() {
      const items = Array.isArray(this._helpItems) ? this._helpItems : [];
      items.forEach(item => {
        const enabled = item.commonEventId > 0;
        this.addCommand(item.name, HELP_SYMBOL, enabled, item);
      });
    }

    currentHelpItem() {
      return this.currentExt();
    }

    updateHelp() {
      if (!this._helpWindow) {
        return;
      }

      const item = this.currentHelpItem();
      const text = item && item.description
        ? item.description
        : '请选择要查看的帮助。';
      this._helpWindow.setText(text);
    }
  }

  class Scene_YMDR_MenuHelp extends Scene_MenuBase {
    create() {
      super.create();
      this.createHelpWindow();
      this.createHelpListWindow();
    }

    helpWindowRect() {
      const wx = 0;
      const wy = this.mainAreaTop();
      const ww = Graphics.boxWidth;
      const wh = this.calcWindowHeight(2, false);
      return new Rectangle(wx, wy, ww, wh);
    }

    helpListWindowRect() {
      const ww = Math.min(720, Graphics.boxWidth - 800);
      const wx = Math.floor((Graphics.boxWidth - ww) / 2);
      const wy = this._helpWindow.y + this._helpWindow.height;
      const wh = this.mainAreaBottom() - wy;
      return new Rectangle(wx, wy, ww, wh);
    }

    createHelpListWindow() {
      const rect = this.helpListWindowRect();
      this._helpListWindow = new Window_YMDR_MenuHelpList(rect, HELP_ITEMS);
      this._helpListWindow.setHelpWindow(this._helpWindow);
      this._helpListWindow.setHandler(HELP_SYMBOL, this.onHelpItemOk.bind(this));
      this._helpListWindow.setHandler('cancel', this.popScene.bind(this));
      this.addWindow(this._helpListWindow);
    }

    onHelpItemOk() {
      const item = this._helpListWindow.currentHelpItem();
      if (!item || item.commonEventId <= 0) {
        SoundManager.playBuzzer();
        this._helpListWindow.activate();
        return;
      }

      if (!$dataCommonEvents || !$dataCommonEvents[item.commonEventId]) {
        console.warn(`[YMDR_MenuHelp] Common event not found: ${item.commonEventId}`);
        SoundManager.playBuzzer();
        this._helpListWindow.activate();
        return;
      }

      let storyScene = null;
      if (window.LifeSim && typeof LifeSim.require === 'function') {
        storyScene = LifeSim.require('StoryScene');
      }

      if (storyScene && typeof storyScene.start === 'function') {
        storyScene.start(item.commonEventId);
        return;
      }

      if (window.Scene_Story) {
        SceneManager.push(Scene_Story);
        SceneManager.prepareNextScene(item.commonEventId);
        return;
      }

      console.warn('[YMDR_MenuHelp] StoryScene not found, using reserveCommonEvent fallback');
      $gameTemp.reserveCommonEvent(item.commonEventId);
      SceneManager.clearStack();
      SceneManager.goto(Scene_Map);
    }
  }

  const _Window_MenuCommand_addOriginalCommands = Window_MenuCommand.prototype.addOriginalCommands;
  Window_MenuCommand.prototype.addOriginalCommands = function() {
    _Window_MenuCommand_addOriginalCommands.call(this);
    this.addYMDRHelpCommand();
  };

  Window_MenuCommand.prototype.addYMDRHelpCommand = function() {
    const enabled = HELP_ITEMS.length > 0;
    this.addCommand(HELP_COMMAND_NAME, HELP_SYMBOL, enabled);
  };

  const _Scene_Menu_createCommandWindow = Scene_Menu.prototype.createCommandWindow;
  Scene_Menu.prototype.createCommandWindow = function() {
    _Scene_Menu_createCommandWindow.call(this);
    this._commandWindow.setHandler(HELP_SYMBOL, this.commandYMDRHelp.bind(this));
  };

  Scene_Menu.prototype.commandYMDRHelp = function() {
    SceneManager.push(Scene_YMDR_MenuHelp);
  };
})();
