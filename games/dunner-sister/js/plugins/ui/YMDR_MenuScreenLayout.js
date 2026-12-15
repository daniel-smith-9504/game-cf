/*:
 * @target MZ
 * @plugindesc メニュー画面レイアウト調整（コマンド中央配置・右側ウィンドウ非表示）
 * @author yumidora
 *
 * @help YMDR_MenuScreenLayout.js
 *
 * メニュー画面のレイアウトを調整します。
 * - コマンドウィンドウを中央に配置
 * - コマンドウィンドウの縦余白を削減
 * - ロードコマンドを追加
 * - 右側のステータスウィンドウを非表示
 */

(() => {
  'use strict';

  const _Window_MenuCommand_addOriginalCommands = Window_MenuCommand.prototype.addOriginalCommands;
  Window_MenuCommand.prototype.addOriginalCommands = function() {
    _Window_MenuCommand_addOriginalCommands.call(this);
  };

  const _Window_MenuCommand_addSaveCommand = Window_MenuCommand.prototype.addSaveCommand;
  Window_MenuCommand.prototype.addSaveCommand = function() {
    _Window_MenuCommand_addSaveCommand.call(this);
    this.addLoadCommand();
  };

  Window_MenuCommand.prototype.addLoadCommand = function() {
    const enabled = this.isLoadEnabled();
    this.addCommand('读档', 'load', enabled);
  };

  Window_MenuCommand.prototype.isLoadEnabled = function() {
    return DataManager.isAnySavefileExists();
  };

  Scene_Menu.prototype.commandLoad = function() {
    SceneManager.push(Scene_Load);
  };

  const _Scene_Menu_commandWindowRect = Scene_Menu.prototype.commandWindowRect;
  Scene_Menu.prototype.commandWindowRect = function() {
    const rect = _Scene_Menu_commandWindowRect.call(this);
    const mainTop = this.mainAreaTop();
    const mainHeight = this.mainAreaHeight();

    rect.x = Math.floor((Graphics.boxWidth - rect.width) / 2);
    rect.y = mainTop + Math.floor((mainHeight - rect.height) / 2);
    return rect;
  };

  const _Scene_Menu_createCommandWindow = Scene_Menu.prototype.createCommandWindow;
  Scene_Menu.prototype.createCommandWindow = function() {
    _Scene_Menu_createCommandWindow.call(this);
    if (!this._commandWindow) return;

    this._commandWindow.setHandler('load', this.commandLoad.bind(this));

    // コマンド数ぴったりの高さにして縦の空白を消す。
    const rows = Math.max(1, this._commandWindow.maxItems());
    this._commandWindow.height = this._commandWindow.fittingHeight(rows);
    this._commandWindow.createContents();
    this._commandWindow.refresh();

    const mainTop = this.mainAreaTop();
    const mainHeight = this.mainAreaHeight();
    this._commandWindow.y = mainTop + Math.floor((mainHeight - this._commandWindow.height) / 2);
  };

  Scene_Menu.prototype.statusWindowRect = function() {
    return new Rectangle(Graphics.boxWidth + 1000, Graphics.boxHeight + 1000, 1, 1);
  };

  const _Scene_Menu_createStatusWindow = Scene_Menu.prototype.createStatusWindow;
  Scene_Menu.prototype.createStatusWindow = function() {
    _Scene_Menu_createStatusWindow.call(this);
    if (this._statusWindow) {
      this._statusWindow.hide();
      this._statusWindow.opacity = 0;
      this._statusWindow.contentsOpacity = 0;
      this._statusWindow.deactivate();
    }
  };
})();
