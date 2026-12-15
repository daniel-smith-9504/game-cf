//=============================================================================
// RPG Maker MZ - Screen Flash Overlay
//=============================================================================

/*:
 * @target MZ
 * @plugindesc ピクチャの上に重なるようにフラッシュ演出を表示します。
 * @author yumidora
 *
 * @help
 * ピクチャが表示されていても見えるフラッシュ演出を、
 * プラグインコマンドで呼び出すことができます。
 *
 * プラグインコマンド:
 *   画面フラッシュ (color, duration)
 *   画面フラッシュを消す
 *
 * 例:
 *   画面フラッシュ 255,0,0,160,8
 *   画面フラッシュ 255,255,255,120,12
 *   画面フラッシュを消す
 *
 * @command flash
 * @text 画面フラッシュ
 * @desc ピクチャの上に重なるフラッシュ演出を表示します。
 *
 * @arg color
 * @type string
 * @default 255,255,255,160
 * @text 色設定
 * @desc RGB,アルファ値の形式で指定します。例: 255,0,0,160
 *
 * @arg duration
 * @type number
 * @default 8
 * @text フレーム数
 * @desc フラッシュの表示フレーム数です。
 *
 * @command clear
 * @text 画面フラッシュを消す
 * @desc 表示中のフラッシュ演出を消します。
 */

(() => {
    const pluginName = "YMDR_ScreenFlashOverlay";

    const parseFlashArgs = function(args) {
        const colorArg = args.color || args.Color || "";
        const colorParts = typeof colorArg === "string"
            ? colorArg.split(",").map(part => Number(part.trim()))
            : [];

        const red = Number.isFinite(colorParts[0]) ? colorParts[0] : Number(args.red ?? args.r ?? 255);
        const green = Number.isFinite(colorParts[1]) ? colorParts[1] : Number(args.green ?? args.g ?? 255);
        const blue = Number.isFinite(colorParts[2]) ? colorParts[2] : Number(args.blue ?? args.b ?? 255);
        const alpha = Number.isFinite(colorParts[3]) ? colorParts[3] : Number(args.alpha ?? args.a ?? args.opacity ?? 160);
        const duration = Math.max(1, Number(args.duration ?? args.frames ?? 8));
        return [red, green, blue, alpha, duration];
    };

    const getCurrentFlashTarget = function() {
        const scene = SceneManager._scene;
        if (scene && typeof scene.startScreenFlashOverlay === "function") {
            return scene;
        }
        if (scene && scene._spriteset && typeof scene._spriteset.startScreenFlashOverlay === "function") {
            return scene._spriteset;
        }
        return null;
    };

    Scene_Base.prototype.createScreenFlashOverlay = function() {
        if (this._screenFlashOverlay) {
            return this._screenFlashOverlay;
        }

        this._screenFlashOverlay = new ScreenSprite();
        this._screenFlashOverlay.opacity = 0;
        this._screenFlashOverlay.visible = false;
        this._screenFlashColor = [0, 0, 0, 0];
        this._screenFlashDuration = 0;
        this.addChild(this._screenFlashOverlay);
        return this._screenFlashOverlay;
    };

    Scene_Base.prototype.startScreenFlashOverlay = function(color, duration) {
        const sprite = this.createScreenFlashOverlay();
        const [red, green, blue, alpha, frames] = color;
        this._screenFlashColor = [red, green, blue, alpha];
        this._screenFlashDuration = Math.max(1, frames || duration || 8);
        sprite.setColor(red, green, blue);
        sprite.opacity = alpha;
        sprite.visible = true;
    };

    Scene_Base.prototype.updateScreenFlashOverlay = function() {
        const sprite = this._screenFlashOverlay;
        if (!sprite || this._screenFlashDuration <= 0) {
            if (sprite) {
                sprite.visible = false;
            }
            return;
        }

        const d = this._screenFlashDuration;
        const color = this._screenFlashColor;
        color[3] *= (d - 1) / d;
        sprite.opacity = color[3];
        this._screenFlashDuration--;

        if (this._screenFlashDuration <= 0) {
            sprite.visible = false;
            color[3] = 0;
        }
    };

    Scene_Base.prototype.clearScreenFlashOverlay = function() {
        const sprite = this._screenFlashOverlay;
        if (sprite) {
            sprite.visible = false;
            sprite.opacity = 0;
        }
        this._screenFlashColor = [0, 0, 0, 0];
        this._screenFlashDuration = 0;
    };

    const _Scene_Base_update = Scene_Base.prototype.update;
    Scene_Base.prototype.update = function() {
        _Scene_Base_update.call(this);
        this.updateScreenFlashOverlay();
    };

    PluginManager.registerCommand(pluginName, "flash", args => {
        const target = getCurrentFlashTarget();
        if (!target) {
            return;
        }
        const [red, green, blue, alpha, duration] = parseFlashArgs(args || {});
        target.startScreenFlashOverlay([red, green, blue, alpha], duration);
    });

    PluginManager.registerCommand(pluginName, "clear", () => {
        const target = getCurrentFlashTarget();
        if (target) {
            target.clearScreenFlashOverlay();
        }
    });
})();
