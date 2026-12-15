/*:
 * @target MZ
 * @plugindesc 回想メニューコマンド追加プラグイン
 * @author yumidora
 *
 * @help YMDR_RecollectionMenuButton.js
 *
 * このプラグインはメニュー画面とタイトル画面に回想コマンドを追加する。
 * 
 * メニュー画面：セーブボタンの上に「回想」コマンドが表示される。
 * タイトル画面：コンティニューの下に「回想」コマンドが表示される。
 *
 */

(() => {
  'use strict';

  // --------------------------------------------------
  // Dependency check
  // --------------------------------------------------
  if (!window.LifeSim || !LifeSim.flags.coreReady) {
    throw new Error("LifeSim_Core is required for YMDR_RecollectionMenuButton");
  }

  // --------------------------------------------------
  // Window_MenuCommand: 回想コマンドの追加
  // --------------------------------------------------
  
  /**
   * addOriginalCommands をオーバーライドして回想コマンドを追加
   */
  const _Window_MenuCommand_addOriginalCommands = Window_MenuCommand.prototype.addOriginalCommands;
  Window_MenuCommand.prototype.addOriginalCommands = function() {
    _Window_MenuCommand_addOriginalCommands.call(this);
    
    // 回想コマンドを追加
    this.addRecollectionCommand();
  };

  /**
   * 回想コマンドを追加
   */
  Window_MenuCommand.prototype.addRecollectionCommand = function() {
    const enabled = this.isRecollectionEnabled();
    this.addCommand("回想", "recollection", enabled);
  };

  /**
   * 回想コマンドが有効か判定
   */
  Window_MenuCommand.prototype.isRecollectionEnabled = function() {
    // 常に有効
    return true;
  };

  // --------------------------------------------------
  // Scene_Menu: 回想コマンドのハンドラー追加
  // --------------------------------------------------
  
  /**
   * createCommandWindow をフックして回想コマンドのハンドラーを追加
   */
  const _Scene_Menu_createCommandWindow = Scene_Menu.prototype.createCommandWindow;
  Scene_Menu.prototype.createCommandWindow = function() {
    _Scene_Menu_createCommandWindow.call(this);
    
    // 回想コマンドのハンドラーを追加
    this._commandWindow.setHandler("recollection", this.commandRecollection.bind(this));
  };

  /**
   * 回想コマンドが選択された時の処理
   */
  Scene_Menu.prototype.commandRecollection = function() {
    console.log("[Scene_Menu] Opening recollection scene");
    const RecollectionScene = LifeSim.require("RecollectionScene");
    if (RecollectionScene) {
      RecollectionScene.open();
    } else {
      console.error("[Scene_Menu] RecollectionScene not available");
    }
  };

  // --------------------------------------------------
  // Window_TitleCommand: 回想コマンドの追加
  // --------------------------------------------------

  /**
   * makeCommandList をオーバーライドして回想コマンドを追加
   */
  const _Window_TitleCommand_makeCommandList = Window_TitleCommand.prototype.makeCommandList;
  Window_TitleCommand.prototype.makeCommandList = function() {
    _Window_TitleCommand_makeCommandList.call(this);
    
    // コンティニューの後に回想コマンドを追加
    this.addRecollectionCommandToTitle();
  };

  /**
   * タイトル画面用の回想コマンドを追加
   */
  Window_TitleCommand.prototype.addRecollectionCommandToTitle = function() {
    this.addCommand("回想", "recollection");
  };

  // --------------------------------------------------
  // Scene_Title: 回想コマンドのハンドラー追加
  // --------------------------------------------------

  /**
   * commandWindowRect をオーバーライドして高さを調整
   */
  const _Scene_Title_commandWindowRect = Scene_Title.prototype.commandWindowRect;
  Scene_Title.prototype.commandWindowRect = function() {
    const rect = _Scene_Title_commandWindowRect.call(this);
    // 回想と実績のコマンドを含む5行分を確保する
    rect.height = this.calcWindowHeight(5, true);
    rect.y = Graphics.boxHeight - rect.height - 96 + ($dataSystem.titleCommandWindow.offsetY || 0);
    return rect;
  };

  /**
   * createCommandWindow をフックして回想コマンドのハンドラーを追加
   */
  const _Scene_Title_createCommandWindow = Scene_Title.prototype.createCommandWindow;
  Scene_Title.prototype.createCommandWindow = function() {
    _Scene_Title_createCommandWindow.call(this);
    
    // 回想コマンドのハンドラーを追加
    this._commandWindow.setHandler("recollection", this.commandRecollection.bind(this));
  };

  /**
   * タイトル画面から回想コマンドが選択された時の処理
   */
  Scene_Title.prototype.commandRecollection = function() {
    console.log("[Scene_Title] Opening recollection scene");
    this._commandWindow.close();
    const RecollectionScene = LifeSim.require("RecollectionScene");
    if (RecollectionScene) {
      RecollectionScene.open();
    } else {
      console.error("[Scene_Title] RecollectionScene not available");
      this._commandWindow.activate();
    }
  };

})();
