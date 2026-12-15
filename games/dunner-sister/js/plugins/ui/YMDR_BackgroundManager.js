/*:
 * @target MZ
 * @plugindesc 背景画像管理プラグイン
 * @author yumidora
 *
 * @param PatternAMorning
 * @text パターンA 朝
 * @type file
 * @dir img/pictures
 * @default background/living_morning
 *
 * @param PatternAEvening
 * @text パターンA 昼
 * @type file
 * @dir img/pictures
 * @default background/living_evening
 *
 * @param PatternANight
 * @text パターンA 夜
 * @type file
 * @dir img/pictures
 * @default background/living_night
 *
 * @param PatternADefault
 * @text パターンA 予備
 * @type file
 * @dir img/pictures
 * @default menu/menu_background
 *
 * @param PatternBMorning
 * @text パターンB 朝
 * @type file
 * @dir img/pictures
 * @default background/living_morning
 *
 * @param PatternBEvening
 * @text パターンB 昼
 * @type file
 * @dir img/pictures
 * @default background/living_evening
 *
 * @param PatternBNight
 * @text パターンB 夜
 * @type file
 * @dir img/pictures
 * @default background/living_night
 *
 * @param PatternBDefault
 * @text パターンB 予備
 * @type file
 * @dir img/pictures
 * @default menu/menu_background
 *
 * @command SetBackgroundPattern
 * @text 背景パターン切り替え
 * @desc 背景画像パターンをA/Bで切り替える
 *
 * @arg patternKey
 * @text パターン
 * @type select
 * @option パターンA
 * @value A
 * @option パターンB
 * @value B
 * @default A
 *
 * @help YMDR_BackgroundManager.js
 *
 * このプラグインは時間帯に応じた背景画像の管理を担当する。
 * 
 * 背景画像:
 *  - 朝: menu/menu_background_morning
 *  - 昼: menu/menu_background_afternoon
 *  - 夜: menu/menu_background_night
 *
 */

(() => {
  'use strict';

  const pluginName = "YMDR_BackgroundManager";
  const params = PluginManager.parameters(pluginName);
  const DEFAULT_PATTERN_KEY = "A";

  const backgroundPatterns = {
      A: {
          morning: String(params.PatternAMorning || "background/living_morning"),
          evening: String(params.PatternAEvening || "background/living_evening"),
          night: String(params.PatternANight || "background/living_night"),
          fallback: String(params.PatternADefault || "menu/menu_background"),
      },
      B: {
          morning: String(params.PatternBMorning || "background/living_morning"),
          evening: String(params.PatternBEvening || "background/living_evening"),
          night: String(params.PatternBNight || "background/living_night"),
          fallback: String(params.PatternBDefault || "menu/menu_background"),
      },
  };

  function normalizePatternKey(value) {
      const key = String(value || "").trim().toUpperCase();
      return key === "B" ? "B" : "A";
  }

  function ensureBackgroundPatternSchema(system) {
      if (!system) return;
      system._lifeSimBackgroundPatternKey = normalizePatternKey(system._lifeSimBackgroundPatternKey || DEFAULT_PATTERN_KEY);
  }

  function currentBackgroundPatternKey() {
      if (!$gameSystem) return DEFAULT_PATTERN_KEY;
      ensureBackgroundPatternSchema($gameSystem);
      return $gameSystem._lifeSimBackgroundPatternKey;
  }

  function currentBackgroundPattern() {
      return backgroundPatterns[currentBackgroundPatternKey()] || backgroundPatterns[DEFAULT_PATTERN_KEY];
  }

  function setBackgroundPatternKey(key) {
      if (!$gameSystem) return;
      $gameSystem._lifeSimBackgroundPatternKey = normalizePatternKey(key);
      refreshCurrentMapBackgroundIfNeeded();
  }

  function refreshCurrentMapBackgroundIfNeeded() {
      const scene = SceneManager._scene;
      if (!scene || !(scene instanceof Scene_Map) || !scene.updateBackgroundImage) return;
      scene.updateBackgroundImage();
  }

  PluginManager.registerCommand(pluginName, "SetBackgroundPattern", args => {
      setBackgroundPatternKey(args && args.patternKey);
  });

  // --------------------------------------------------
  // Dependency check
  // --------------------------------------------------
  if (!window.LifeSim || !LifeSim.flags.coreReady) {
    throw new Error("LifeSim_Core is required for LifeSim_BackgroundManager");
  }

    const _Game_System_initialize = Game_System.prototype.initialize;
    Game_System.prototype.initialize = function() {
            _Game_System_initialize.call(this);
            ensureBackgroundPatternSchema(this);
    };

    const _Game_System_onAfterLoad = Game_System.prototype.onAfterLoad;
    Game_System.prototype.onAfterLoad = function() {
            _Game_System_onAfterLoad.call(this);
            ensureBackgroundPatternSchema(this);
    };

  // --------------------------------------------------
  // Scene_Map 背景画像管理
  // --------------------------------------------------
  const _Scene_Map_createDisplayObjects = Scene_Map.prototype.createDisplayObjects;
  Scene_Map.prototype.createDisplayObjects = function() {
      _Scene_Map_createDisplayObjects.call(this);
      this.createBackgroundImage();
      this.createStandingPicture();
  };

  // 背景画像を作成
  Scene_Map.prototype.createBackgroundImage = function() {
      this._lifeSimBackground = new Sprite();
      this._lifeSimBackground.x = 0;
      this._lifeSimBackground.y = 0;
      this._lifeSimBackground.scale.x = 0.6;
      this._lifeSimBackground.scale.y = 0.6;

      // 背景は WindowLayer の背面に追加
      this._spriteset._baseSprite.addChild(this._lifeSimBackground);
      
      // 初期背景を設定
      this.updateBackgroundImage();
      
      // 時間変更時に背景を更新
      LifeSim.ui.on("timeChanged", () => this.updateBackgroundImage());
  };

  // 背景画像を更新
  Scene_Map.prototype.updateBackgroundImage = function() {
      if (!this._lifeSimBackground) return;
      
      const Time = LifeSim.require("Time");
      const slot = Time.getSlot(); // 0:朝 1:昼 2:夜

      const pattern = currentBackgroundPattern();
      let imagePath;
      switch(slot) {
          case 0:
              imagePath = pattern.morning;
              break;
          case 1:
              imagePath = pattern.evening;
              break;
          case 2:
              imagePath = pattern.night;
              break;
          default:
              imagePath = pattern.fallback;
              break;
      }
      
      const bgBitmap = ImageManager.loadPicture(imagePath);
      this._lifeSimBackground.bitmap = bgBitmap;
  };

})();
