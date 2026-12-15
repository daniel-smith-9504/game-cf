/*:
 * @target MZ
 * @plugindesc 立ち絵管理プラグイン
 * @author yumidora
 *
 * @param clickSeName
 * @text クリック時SE
 * @desc 立ち絵をクリックしたときに鳴らすSEのファイル名（audio/seフォルダ内）
 * @type file
 * @dir audio/se
 * @default 
 *
 * @param clickSeVolume
 * @text クリック時SE音量
 * @desc クリックSEの音量（0〜100）
 * @type number
 * @min 0
 * @max 100
 * @default 90
 *
 * @param clickSePitch
 * @text クリック時SEピッチ
 * @desc クリックSEのピッチ（50〜150）
 * @type number
 * @min 50
 * @max 150
 * @default 100
 *
 * @command SetStandingPictureVisible
 * @text 立ち絵表示切り替え
 * @desc 立ち絵の表示・非表示を切り替える
 *
 * @arg visible
 * @text 表示する
 * @type boolean
 * @on 表示
 * @off 非表示
 * @default true
 *
 * @help YMDR_StandingPicture.js
 *
 * このプラグインは立ち絵の表示と管理を担当する。
 * 常識改変の取得状況に応じて立ち絵を切り替える。
 * 立ち絵をクリックするとSEを鳴らすことができる。
 *
 */

(() => {
  'use strict';

  const pluginName = 'YMDR_StandingPicture';
  const params = PluginManager.parameters(pluginName);
  const CLICK_MESSAGES_DATA_PATH = "dataEx/LifeSimStandingClickMessages.json";

  function parseBooleanArg(rawValue, defaultValue = true) {
    if (rawValue === undefined || rawValue === null || rawValue === "") {
      return defaultValue;
    }
    const text = String(rawValue).trim().toLowerCase();
    return text === "true" || text === "1" || text === "on";
  }

  function ensureStandingPictureSchema(system) {
    if (!system) return;
    if (system._lifeSimStandingPictureVisible === undefined || system._lifeSimStandingPictureVisible === null) {
      system._lifeSimStandingPictureVisible = true;
    } else {
      system._lifeSimStandingPictureVisible = !!system._lifeSimStandingPictureVisible;
    }
  }

  function isStandingPictureVisible() {
    if (!$gameSystem) return true;
    ensureStandingPictureSchema($gameSystem);
    return !!$gameSystem._lifeSimStandingPictureVisible;
  }

  function isStandingPictureVisibleInScene(scene) {
    if (!isStandingPictureVisible()) return false;
    if (!scene) return true;
    return !scene._lifeSimMorningTransitionPlaying;
  }

  function applyStandingPictureVisibilityToScene(scene) {
    if (!scene || !(scene instanceof Scene_Map) || !scene._standingSprite) return;
    const visible = isStandingPictureVisibleInScene(scene);
    scene._standingSprite.visible = visible;
    if (!visible && scene._standingMsgWindow) {
      scene._standingMsgWindow.hide();
    }
  }

  function setStandingPictureVisible(visible) {
    if (!$gameSystem) return;
    $gameSystem._lifeSimStandingPictureVisible = !!visible;
    applyStandingPictureVisibilityToScene(SceneManager._scene);
  }

  PluginManager.registerCommand(pluginName, "SetStandingPictureVisible", args => {
    const visible = parseBooleanArg(args && args.visible, true);
    setStandingPictureVisible(visible);
  });

  // --------------------------------------------------
  // クリック時ランダムメッセージ候補
  // --------------------------------------------------
  const DEFAULT_STANDING_CLICK_ENTRIES = [
    { message: "なに～？", standingPicturePath: "" },
    { message: "触りすぎじゃない？", standingPicturePath: "" },
    { message: "…どうしたの？", standingPicturePath: "" },
    { message: "えっ？", standingPicturePath: "" },
    { message: "くっ…くすぐったい……", standingPicturePath: "" },
    { message: "……なんでもない", standingPicturePath: "" },
  ];

  let STANDING_CLICK_ENTRIES = DEFAULT_STANDING_CLICK_ENTRIES.slice();
  let _lastStandingClickIndex = -1;

  // --------------------------------------------------
  // Dependency check
  // --------------------------------------------------
  if (!window.LifeSim || !LifeSim.flags.coreReady) {
    throw new Error("LifeSim_Core is required for LifeSim_StandingPicture");
  }

  const _Game_System_initialize = Game_System.prototype.initialize;
  Game_System.prototype.initialize = function() {
    _Game_System_initialize.call(this);
    ensureStandingPictureSchema(this);
  };

  const _Game_System_onAfterLoad = Game_System.prototype.onAfterLoad;
  Game_System.prototype.onAfterLoad = function() {
    _Game_System_onAfterLoad.call(this);
    ensureStandingPictureSchema(this);
  };

  function normalizeStandingClickEntry(entry) {
    if (typeof entry === "string") {
      const text = entry.trim();
      return text ? { message: text, standingPicturePath: "" } : null;
    }

    if (!entry || typeof entry !== "object") {
      return null;
    }

    const text = typeof entry.message === "string" ? entry.message.trim() : "";
    if (!text) {
      return null;
    }

    const rawPath = entry.standingPicturePath ?? entry.pictureName ?? entry.path ?? "";
    const path = typeof rawPath === "string" ? rawPath.trim() : "";
    return {
      message: text,
      standingPicturePath: path,
    };
  }

  function loadStandingClickMessages() {
    try {
      const raw = LifeSim.utils.loadJsonSync(CLICK_MESSAGES_DATA_PATH, "YMDR_StandingPicture");
      const source = Array.isArray(raw)
        ? raw
        : raw && Array.isArray(raw.entries)
          ? raw.entries
          : raw && Array.isArray(raw.messages)
            ? raw.messages
            : null;

      if (!source) {
        throw new Error("invalid schema: expected entries/messages array");
      }

      STANDING_CLICK_ENTRIES = source
        .map(normalizeStandingClickEntry)
        .filter(Boolean);

      if (STANDING_CLICK_ENTRIES.length === 0) {
        STANDING_CLICK_ENTRIES = DEFAULT_STANDING_CLICK_ENTRIES.slice();
      }
    } catch (error) {
      console.warn(`[YMDR_StandingPicture] click messages load failed: ${error.message}`);
      STANDING_CLICK_ENTRIES = DEFAULT_STANDING_CLICK_ENTRIES.slice();
    }
  }

  loadStandingClickMessages();

  // --------------------------------------------------
  // Scene_Map: 立ち絵追加
  // --------------------------------------------------
  Scene_Map.prototype.createStandingPicture = function() {
    const pictureName = this.getStandingPictureName();
    const bitmap = ImageManager.loadPicture(pictureName);
    const sprite = new Sprite(bitmap);

    sprite.anchor.x = -0.02;
    sprite.anchor.y = 0.7; // 足元基準

    sprite.x = Graphics.boxWidth / 2;
    sprite.y = Graphics.boxHeight;

    sprite.scale.x = 0.7;
    sprite.scale.y = 0.7;

    // バウンスアニメーション用状態
    sprite._bounceFrame = 0;
    sprite._bounceBaseY = sprite.y;

    this._standingSprite = sprite;
    this._spriteset._baseSprite.addChild(sprite);
    applyStandingPictureVisibilityToScene(this);
  };

  // --------------------------------------------------
  // 常識改変に応じた立ち絵ファイル名を取得
  // --------------------------------------------------
  Scene_Map.prototype.getStandingPictureName = function() {
    const KaihenManager = LifeSim.require("KaihenManager");
    if (!KaihenManager) {
      return "tatie/stand_rina_huku";
    }

    // kaihen_002（服装改変）を取得している場合
    if (KaihenManager.isUnlocked("kaihen_002")) {
      return "tatie/stand_mei_zenra"; // 全裸姿の画像
    }

    // kaihen_001（服装改変）を取得している場合
    if (KaihenManager.isUnlocked("kaihen_001")) {
      return "tatie/stand_mei_sitagi"; // 下着姿の画像
    }

    // デフォルト（制服）
    return "tatie/stand_rina_huku";
  };

  // --------------------------------------------------
  // 立ち絵を更新
  // --------------------------------------------------
  Scene_Map.prototype.updateStandingPicture = function() {
    if (!this._standingSprite) return;

    const pictureName = this.getStandingPictureName();
    const bitmap = ImageManager.loadPicture(pictureName);
    this._standingSprite.bitmap = bitmap;
    applyStandingPictureVisibilityToScene(this);
  };

  Scene_Map.prototype.setStandingPictureByPath = function(picturePath) {
    if (!this._standingSprite) return;
    if (typeof picturePath !== "string") return;
    const path = picturePath.trim();
    if (!path) return;

    const bitmap = ImageManager.loadPicture(path);
    this._standingSprite.bitmap = bitmap;
  };

  // --------------------------------------------------
  // ビットマップのピクセルアルファ値取得（WebGL対応）
  // --------------------------------------------------
  function getAlphaAtPixel(bitmap, x, y) {
    // キャッシュ済みのアルファ判定用キャンバスがなければ作成
    if (!bitmap._alphaCheckCtx) {
      const canvas = document.createElement('canvas');
      canvas.width = bitmap.width;
      canvas.height = bitmap.height;
      const ctx = canvas.getContext('2d');
      // WebGLモードでは _image に画像が入っている
      if (bitmap._image) {
        ctx.drawImage(bitmap._image, 0, 0);
      } else if (bitmap._canvas) {
        ctx.drawImage(bitmap._canvas, 0, 0);
      }
      bitmap._alphaCheckCtx = ctx;
    }
    const pixel = bitmap._alphaCheckCtx.getImageData(x, y, 1, 1).data;
    return pixel[3];
  }

  function isTouchOnSpriteVisibleArea(sprite) {
    if (!sprite || !sprite.visible || !sprite.bitmap) return false;
    const bitmap = sprite.bitmap;
    if (!bitmap.isReady()) return false;

    const bounds = sprite.getBounds();
    if (!bounds.contains(TouchInput.x, TouchInput.y)) return false;

    const local = sprite.worldTransform.applyInverse(
      new PIXI.Point(TouchInput.x, TouchInput.y)
    );

    const bitmapX = Math.floor(local.x + sprite.anchor.x * bitmap.width);
    const bitmapY = Math.floor(local.y + sprite.anchor.y * bitmap.height);

    if (bitmapX < 0 || bitmapY < 0 || bitmapX >= bitmap.width || bitmapY >= bitmap.height) {
      return false;
    }

    return getAlphaAtPixel(bitmap, bitmapX, bitmapY) >= 10;
  }

  Scene_Map.prototype._isTouchOnLifeSimUIButton = function() {
    const buttons = [
      this._lifeSimMenuButton,
      this._lifeSimStatusButton,
      this._lifeSimSmartphoneButton,
      this._lifeSimEndingButton,
    ];

    return buttons.some(isTouchOnSpriteVisibleArea);
  };

  // --------------------------------------------------
  // Window_StandingMessage: 立ち絵クリック時メッセージウィンドウ
  // --------------------------------------------------
  class Window_StandingMessage extends Window_Base {
    constructor() {
      const ww = 340;
      const wh = 100;
      const wx = Math.floor(Graphics.boxWidth * 0.68);
      const wy = Math.floor(Graphics.boxHeight * 0.45);
      super(new Rectangle(wx, wy, ww, wh));
      this._duration = 0;
      this._text = "";
      this.opacity = 0;
      this.backOpacity = 0;
      this.hide();
    }

    showMessage(text) {
      this._text = text;
      this.refresh();
      this._duration = 150; // 2.5秒表示
      this.contentsOpacity = 255;
      this.show();
    }

    refresh() {
      this.contents.clear();
      this.contentsBack.clear();
      if (!this._text) return;

      const pad = 8;
      const x = pad;
      const y = pad;
      const w = this.innerWidth - pad * 2;
      const h = this.innerHeight - pad * 2;
      this._fillRoundedRect(this.contentsBack, x, y, w, h, 12, "rgba(0, 0, 0, 0.4)");

      this.contents.fontSize = 18;
      this.resetTextColor();
      this.contents.outlineColor = "rgba(0, 0, 0, 0.8)";
      this.contents.outlineWidth = 2;
      this.drawText(this._text, 0, 20, this.contentsWidth(), 'center');
    }

    _fillRoundedRect(bitmap, x, y, w, h, r, color) {
      const ctx = bitmap.context;
      const radius = Math.max(0, Math.min(r, Math.floor(Math.min(w, h) / 2)));
      ctx.save();
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(x + radius, y);
      ctx.lineTo(x + w - radius, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
      ctx.lineTo(x + w, y + h - radius);
      ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
      ctx.lineTo(x + radius, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
      ctx.lineTo(x, y + radius);
      ctx.quadraticCurveTo(x, y, x + radius, y);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      bitmap.baseTexture.update();
    }

    update() {
      super.update();
      if (!this.visible || this._duration <= 0) return;
      this._duration--;
      // 最後30フレームでフェードアウト
      if (this._duration <= 30) {
        this.contentsOpacity = Math.floor(255 * this._duration / 30);
      }
      if (this._duration === 0) {
        this.hide();
        this.contentsOpacity = 255;
      }
    }
  }

  // --------------------------------------------------
  // 立ち絵のクリック判定（TouchInput使用・透明ピクセル除外）
  // --------------------------------------------------
  Scene_Map.prototype._updateStandingPictureClick = function() {
    if (!this._standingSprite) return;
    if (!this._standingSprite.visible) return;
    if (!TouchInput.isTriggered()) return;
    if (this._isTouchOnLifeSimUIButton && this._isTouchOnLifeSimUIButton()) return;
    const seName = params.clickSeName;

    const sprite = this._standingSprite;

    // 矩形の粗判定（外れていれば早期リターン）
    const bounds = sprite.getBounds();
    if (!bounds.contains(TouchInput.x, TouchInput.y)) return;

    // グローバル座標 → スプライトローカル座標に変換
    const local = sprite.worldTransform.applyInverse(
      new PIXI.Point(TouchInput.x, TouchInput.y)
    );

    // ローカル座標 → ビットマップのピクセル座標に変換
    const bitmap = sprite.bitmap;
    if (!bitmap || !bitmap.isReady()) return;

    const bitmapX = Math.floor(local.x + sprite.anchor.x * bitmap.width);
    const bitmapY = Math.floor(local.y + sprite.anchor.y * bitmap.height);

    // ビットマップ範囲外チェック
    if (bitmapX < 0 || bitmapY < 0 || bitmapX >= bitmap.width || bitmapY >= bitmap.height) return;

    // アルファ値チェック（ほぼ透明なら無視）
    if (getAlphaAtPixel(bitmap, bitmapX, bitmapY) < 10) return;

    if (seName) {
      AudioManager.playSe({
        name: seName,
        volume: Number(params.clickSeVolume) || 90,
        pitch: Number(params.clickSePitch) || 100,
        pan: 0
      });
    }

    // バウンスアニメーション開始
    sprite._bounceFrame = 1;

    // ランダムメッセージ表示（直前と同じ選択肢は除外）
    if (this._standingMsgWindow) {
      const entries = STANDING_CLICK_ENTRIES;
      let index;
      if (entries.length > 1) {
        do {
          index = Math.floor(Math.random() * entries.length);
        } while (index === _lastStandingClickIndex);
      } else {
        index = 0;
      }
      _lastStandingClickIndex = index;
      const entry = entries[index];
      if (entry && entry.message) {
        this._standingMsgWindow.showMessage(entry.message);
      }
      if (entry && entry.standingPicturePath) {
        this.setStandingPictureByPath(entry.standingPicturePath);
      }
    }
  };

  // --------------------------------------------------
  // 立ち絵のバウンスアニメーション更新
  // --------------------------------------------------
  Scene_Map.prototype._updateStandingPictureBounce = function() {
    const sprite = this._standingSprite;
    if (!sprite || !sprite.visible || sprite._bounceFrame === 0) return;

    const TOTAL = 15; // アニメーション全体フレーム数
    const HEIGHT = 15; // 跳ねる高さ（px）
    const t = sprite._bounceFrame / TOTAL; // 0→1
    // 単純な房物線: sinで一度山形に上がり下りる
    const offset = -Math.sin(t * Math.PI) * HEIGHT;
    sprite.y = sprite._bounceBaseY + offset;

    sprite._bounceFrame++;
    if (sprite._bounceFrame > TOTAL) {
      sprite._bounceFrame = 0;
      sprite.y = sprite._bounceBaseY;
    }
  };

  // --------------------------------------------------
  // 常識改変取得時に立ち絵を更新
  // --------------------------------------------------
  LifeSim.ui.on("kaihenUnlocked", () => {
    const scene = SceneManager._scene;
    if (scene && scene.updateStandingPicture) {
      scene.updateStandingPicture();
    }
  });

  // --------------------------------------------------
  // Scene_Map.createAllWindows時にメッセージウィンドウ生成
  // (_windowLayer が確実に存在するタイミング)
  // --------------------------------------------------
  const _Scene_Map_createAllWindows = Scene_Map.prototype.createAllWindows;
  Scene_Map.prototype.createAllWindows = function() {
    _Scene_Map_createAllWindows.call(this);
    this._standingMsgWindow = new Window_StandingMessage();
    this.addWindow(this._standingMsgWindow);
  };

  // --------------------------------------------------
  // Scene_Map.start時に立ち絵を更新
  // --------------------------------------------------
  const _Scene_Map_start = Scene_Map.prototype.start;
  Scene_Map.prototype.start = function() {
    _Scene_Map_start.call(this);
    this.updateStandingPicture();
  };

  // --------------------------------------------------
  // Scene_Map.update時にクリック判定
  // --------------------------------------------------
  const _Scene_Map_update = Scene_Map.prototype.update;
  Scene_Map.prototype.update = function() {
    _Scene_Map_update.call(this);
    this._updateStandingPictureClick();
    this._updateStandingPictureBounce();
  };

})();
