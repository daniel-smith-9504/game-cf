/*:
 * @target MZ
 * @plugindesc UIのウィンドウ群管理プラグイン
 * @author yumidora
 *
 * @help YMDR_UIWindowManager.js
 *
 * このプラグインはUIのウィンドウ群を管理する。
 * 
 *
 */

(() => {
  'use strict';

  // --------------------------------------------------
  // Dependency check
  // --------------------------------------------------
  if (!window.LifeSim || !LifeSim.flags.coreReady) {
    throw new Error("LifeSim_Core is required for LifeSim_UI");
  }

  const Time = LifeSim.require("Time");
  const Stats = LifeSim.require("Stats");
  const MORNING_TRANSITION_SE_NAME = "add_Sparrow-Real_Ambi01-1_intro";
  const STATUS_ICON_PICTURE_NAMES = {
    stamina: "icon/icon_stamina",
    kaihenPt: "icon/icon_smartphone",
    favorability: "icon/icon_heart",
  };

  // --------------------------------------
  // Scene_Map default menu button 無効化
  // --------------------------------------
  Scene_Map.prototype.createMenuButton = function() {
    this._menuButton = null;
  };

  // --------------------------------------
  // Scene_Map.createAllWindows (統合)
  // --------------------------------------
  const _Scene_Map_createAllWindows =
    Scene_Map.prototype.createAllWindows;

  Scene_Map.prototype.createAllWindows = function() {
    _Scene_Map_createAllWindows.call(this);

    if (this._lifeSimUIReady) return;
    this._lifeSimUIReady = true;

    this.createLifeSimTopBar();
    // this.createLifeSimTimeWindow();
    // this.createLifeSimStatusWindow();
    this.createLifeSimActionWindow();
    this.createLifeSimSubActionSelectWindow();
    this.createLifeSimDaySummaryWindow();
  };

  Scene_Map.prototype.createLifeSimTopBar = function() {
    const barHeight = 64;
    const bitmap = new Bitmap(Graphics.boxWidth, barHeight);
    this._lifeSimTopBarBitmap = bitmap;
    this._lifeSimTopBarBlinkCount = 0;
    this._lifeSimStaminaPreviewBlinkAlpha = 0.9;
    this._lifeSimStatusIconBitmaps = this._lifeSimStatusIconBitmaps || {};

    Object.entries(STATUS_ICON_PICTURE_NAMES).forEach(([type, pictureName]) => {
      const iconBitmap = ImageManager.loadPicture(pictureName);
      this._lifeSimStatusIconBitmaps[type] = iconBitmap;
      if (!iconBitmap.isReady()) {
        iconBitmap.addLoadListener(() => {
          if (this._lifeSimTopBarBitmap) {
            this.refreshLifeSimTopBar();
          }
        });
      }
    });

    const sprite = new Sprite(bitmap);
    sprite.x = 0;
    sprite.y = 0;
    sprite.opacity = 200;

    this._lifeSimTopBarHeight = barHeight;
    this._lifeSimTopBar = sprite;
    if (this._spriteset) {
      this._spriteset.addChild(sprite);
    } else {
      this.addChild(sprite);
    }

    this.refreshLifeSimTopBar();
  };

  Scene_Map.prototype.lifeSimTopBarHeight = function() {
    return this._lifeSimTopBarHeight || 0;
  };

  Scene_Map.prototype.refreshLifeSimTopBar = function() {
    const bitmap = this._lifeSimTopBarBitmap;
    if (!bitmap) return;

    const barHeight = this.lifeSimTopBarHeight();
    bitmap.clear();
    bitmap.fillRect(0, 0, Graphics.boxWidth, barHeight, "#481940");

    const leftPadding = 16;
    const centerY = Math.floor(barHeight / 2);

    const day = Time.getDay();
    const DayFlow = LifeSim.require("DayFlow");
    const phase = DayFlow ? DayFlow.phaseName() : "";
    const rawWeekday = Time.getWeekdayName();
    const weekdayText = String(rawWeekday || "");
    const weekdayShort = weekdayText.endsWith("星期")
      ? weekdayText.slice(0, -2)
      : weekdayText;
    const weekday = `（${weekdayShort}）`;

    const smallFont = 20;
    const largeFont = 34;

    bitmap.textColor = "#ffffff";
    bitmap.outlineColor = "rgba(0, 0, 0, 0.7)";
    bitmap.outlineWidth = 4;
    bitmap.fontBold = true;

    bitmap.fontSize = smallFont;
    const prefix = "Day ";
    const prefixWidth = bitmap.measureTextWidth(prefix);

    bitmap.fontSize = largeFont;
    const dayText = String(day);
    const dayWidth = bitmap.measureTextWidth(dayText);

    bitmap.fontSize = smallFont;
    const suffix = ` ${weekday} ${phase}`;

    const textBottomY = centerY + 12;
    const smallY = textBottomY - smallFont;
    const largeY = textBottomY - largeFont;

    bitmap.drawText(prefix, leftPadding, smallY, prefixWidth + 8, smallFont + 8, "left");
    bitmap.fontSize = largeFont;
    bitmap.drawText(dayText, leftPadding + prefixWidth, largeY, dayWidth + 8, largeFont + 8, "left");
    bitmap.fontSize = smallFont;
    bitmap.drawText(suffix, leftPadding + prefixWidth + dayWidth, smallY, 360, smallFont + 8, "left");

    this.drawLifeSimTopBarStatusCards(bitmap, barHeight);
  };

  Scene_Map.prototype.drawLifeSimTopBarStatusCards = function(bitmap, barHeight) {
    const cardHeight = 48;
    const baseCardWidth = 200;
    const wideStatusCardWidth = 230;
    const cardGap = 10;
    const rightMargin = 20;
    const cardY = Math.floor((barHeight - cardHeight) / 2);

    const items = [
      { label: "好感度", value: Stats.get("favorability"), icon: "favorability", statKey: "favorability" },
      { label: "改变Pt", value: Stats.get("kaihenPt"), icon: "kaihenPt", statKey: "kaihenPt" },
      { label: "体力", value: `${Stats.get("stamina")}/${Stats.max("stamina")}`, icon: "stamina", statKey: "stamina" },
    ];

    let cardX = Graphics.boxWidth - rightMargin;
    items.forEach(item => {
      let cardWidth = baseCardWidth;
      let gaugeWidth = 0;

      if (item.icon === "stamina") {
        const maxStamina = Math.max(1, Number(Stats.max("stamina") || 1));
        const gaugeCapacityWidth = 200;
        gaugeWidth = Math.min(gaugeCapacityWidth, maxStamina);
        cardWidth = Math.max(baseCardWidth, gaugeCapacityWidth + 56);
      } else {
        cardWidth = wideStatusCardWidth;
      }

      cardX -= cardWidth;
      this.drawLifeSimRoundedRect(bitmap, cardX, cardY, cardWidth, cardHeight, 42, "rgba(255,255,255,0.22)");
      this.drawLifeSimStatusIcon(bitmap, cardX + 12, cardY + 6, 30, item.icon);

      bitmap.fontBold = true;
      bitmap.textColor = "#ffffff";
      bitmap.outlineColor = "rgba(0,0,0,0.65)";
      bitmap.outlineWidth = 3;

      if (item.icon === "stamina") {
        const stamina = Number(Stats.get("stamina") || 0);
        const maxStamina = Math.max(1, Number(Stats.max("stamina") || 1));
        const previewCost = Math.max(0, Number(this._lifeSimStaminaPreviewCost || 0));
        const previewRecover = Math.max(0, Number(this._lifeSimStaminaPreviewRecover || 0));

        bitmap.fontSize = 18;
        bitmap.drawText(`${item.label} ${item.value}`, cardX + 40, cardY + 3, cardWidth - 48, 22, "left");

        const gaugeX = cardX + 40;
        const gaugeY = cardY + 28;
        const gaugeW = gaugeWidth;
        const gaugeH = 12;
        this.drawLifeSimStaminaGauge(bitmap, gaugeX, gaugeY, gaugeW, gaugeH, stamina, maxStamina, previewCost, previewRecover);
      } else {
        const previewEffects = this._lifeSimTopBarEffectPreview || {};
        const delta = Number(previewEffects[item.statKey] || 0);

        bitmap.fontSize = 24;
        bitmap.drawText(`${item.label} ${item.value}`, cardX + 40, cardY + 8, cardWidth - 48, 32, "left");

        if (delta !== 0) {
          bitmap.fontSize = 20;
          if (delta > 0) {
            bitmap.textColor = "#c8ffc8";
          } else {
            bitmap.textColor = "#ffb8b8";
          }
          const sign = delta > 0 ? "+" : "";
          bitmap.drawText(`${sign}${delta}`, cardX + 46, cardY + 8, cardWidth - 56, 32, "right");
          bitmap.textColor = "#ffffff";
        }
      }

      cardX -= cardGap;
    });
  };

  Scene_Map.prototype.drawLifeSimStaminaGauge = function(bitmap, x, y, width, height, value, maxValue, previewCost = 0, previewRecover = 0) {
    const currentValue = Math.max(0, Number(value || 0));
    const currentWidth = Math.max(0, Math.min(width - 2, Math.floor(currentValue)));
    const maxWidth = Math.max(1, Math.min(width - 2, Math.floor(Number(maxValue || 1))));
    const previewWidth = Math.max(0, Math.min(currentWidth, Math.floor(Number(previewCost || 0))));
    const remainWidth = Math.max(0, currentWidth - previewWidth);
    const previewRecoverWidth = Math.max(0, Math.min(maxWidth - currentWidth, Math.floor(Number(previewRecover || 0))));
    const radius = Math.floor(height / 2);

    this.drawLifeSimRoundedRect(bitmap, x, y, width, height, radius, "rgba(0,0,0,0.48)");

    const innerX = x + 1;
    const innerY = y + 1;
    const innerW = width - 2;
    const innerH = height - 2;
    const innerR = Math.max(1, radius - 1);

    const ctx = bitmap.context;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(innerX + innerR, innerY);
    ctx.lineTo(innerX + innerW - innerR, innerY);
    ctx.quadraticCurveTo(innerX + innerW, innerY, innerX + innerW, innerY + innerR);
    ctx.lineTo(innerX + innerW, innerY + innerH - innerR);
    ctx.quadraticCurveTo(innerX + innerW, innerY + innerH, innerX + innerW - innerR, innerY + innerH);
    ctx.lineTo(innerX + innerR, innerY + innerH);
    ctx.quadraticCurveTo(innerX, innerY + innerH, innerX, innerY + innerH - innerR);
    ctx.lineTo(innerX, innerY + innerR);
    ctx.quadraticCurveTo(innerX, innerY, innerX + innerR, innerY);
    ctx.closePath();
    ctx.clip();

    if (remainWidth > 0) {
      ctx.fillStyle = "rgba(120, 255, 140, 0.95)";
      ctx.fillRect(innerX, innerY, remainWidth, innerH);
    }

    if (previewWidth > 0) {
      const previewAlpha = Math.max(0.45, Math.min(0.95, Number(this._lifeSimStaminaPreviewBlinkAlpha || 0.9)));
      ctx.fillStyle = `rgba(255, 150, 90, ${previewAlpha})`;
      ctx.fillRect(innerX + remainWidth, innerY, previewWidth, innerH);
    }

    if (previewRecoverWidth > 0) {
      const recoverAlpha = Math.max(0.22, Math.min(0.55, Number(this._lifeSimStaminaPreviewBlinkAlpha || 0.9) - 0.25));
      ctx.fillStyle = `rgba(205, 255, 205, ${recoverAlpha})`;
      ctx.fillRect(innerX + currentWidth, innerY, previewRecoverWidth, innerH);
    }

    ctx.restore();
    bitmap.baseTexture.update();
  };

  Scene_Map.prototype.setLifeSimStaminaPreview = function(cost, recover = 0) {
    const normalizedCost = Math.max(0, Number(cost || 0));
    const normalizedRecover = Math.max(0, Number(recover || 0));
    if (this._lifeSimStaminaPreviewCost === normalizedCost
      && this._lifeSimStaminaPreviewRecover === normalizedRecover) {
      return;
    }

    this._lifeSimStaminaPreviewCost = normalizedCost;
    this._lifeSimStaminaPreviewRecover = normalizedRecover;
    this._lifeSimTopBarBlinkCount = 0;
    this._lifeSimStaminaPreviewBlinkAlpha = 0.9;
    this.refreshLifeSimTopBar();
  };

  Scene_Map.prototype.setLifeSimStaminaPreviewCost = function(cost) {
    this.setLifeSimStaminaPreview(cost, 0);
  };

  Scene_Map.prototype.clearLifeSimStaminaPreviewCost = function() {
    this.setLifeSimStaminaPreview(0, 0);
  };

  Scene_Map.prototype.setLifeSimTopBarEffectPreview = function(effects) {
    const source = effects && typeof effects === "object" ? effects : {};
    const toNumber = (keys) => {
      for (const key of keys) {
        if (source[key] !== undefined && source[key] !== null) {
          const num = Number(source[key]);
          if (Number.isFinite(num)) return num;
        }
      }
      return 0;
    };
    const normalized = {};

    normalized.kaihenPt = toNumber(["kaihenPt", "改变Pt", "kaihen_pt"]);
    normalized.favorability = toNumber(["favorability", "好感度", "affection", "favor"]);

    const current = this._lifeSimTopBarEffectPreview || {};
    if (current.kaihenPt === normalized.kaihenPt && current.favorability === normalized.favorability) {
      return;
    }

    this._lifeSimTopBarEffectPreview = normalized;
    this.refreshLifeSimTopBar();
  };

  Scene_Map.prototype.clearLifeSimTopBarEffectPreview = function() {
    this.setLifeSimTopBarEffectPreview({});
  };

  Scene_Map.prototype.updateLifeSimTopBarBlink = function() {
    if (!this._lifeSimTopBarBitmap) return;

    const previewCost = Math.max(0, Number(this._lifeSimStaminaPreviewCost || 0));
    const previewRecover = Math.max(0, Number(this._lifeSimStaminaPreviewRecover || 0));
    if (previewCost <= 0 && previewRecover <= 0) {
      this._lifeSimTopBarBlinkCount = 0;
      this._lifeSimStaminaPreviewBlinkAlpha = 0.9;
      return;
    }

    this._lifeSimTopBarBlinkCount = (this._lifeSimTopBarBlinkCount || 0) + 1;
    const phase = this._lifeSimTopBarBlinkCount % 60;
    const wave = (Math.sin((phase / 60) * Math.PI * 2) + 1) / 2;
    this._lifeSimStaminaPreviewBlinkAlpha = 0.55 + wave * 0.35;

    if (phase % 3 === 0) {
      this.refreshLifeSimTopBar();
    }
  };

  Scene_Map.prototype.startLifeSimMorningTransitionEffect = function(onComplete) {
    if (this._lifeSimMorningTransitionPlaying) {
      return;
    }

    if (typeof this.closeLifeSimAction === "function") {
      this.closeLifeSimAction();
    }

    const day = Time.getDay();
    const weekdayName = String(Time.getWeekdayName() || "");

    this._lifeSimMorningTransitionPlaying = true;
    this._lifeSimMorningTransitionCallback = onComplete;
    this._lifeSimMorningTransitionCount = 120;
    if (typeof this.updateStandingPicture === "function") {
      this.updateStandingPicture();
    }

    const width = Math.min(300, Graphics.boxWidth - 180);
    const height = 120;
    const bitmap = new Bitmap(width, height);
    const ctx = bitmap.context;

    ctx.save();
    ctx.fillStyle = "rgba(14, 18, 30, 0.78)";
    const radius = 18;
    ctx.beginPath();
    ctx.moveTo(radius, 0);
    ctx.lineTo(width - radius, 0);
    ctx.quadraticCurveTo(width, 0, width, radius);
    ctx.lineTo(width, height - radius);
    ctx.quadraticCurveTo(width, height, width - radius, height);
    ctx.lineTo(radius, height);
    ctx.quadraticCurveTo(0, height, 0, height - radius);
    ctx.lineTo(0, radius);
    ctx.quadraticCurveTo(0, 0, radius, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    bitmap.textColor = "#fffdf6";
    bitmap.outlineColor = "rgba(0, 0, 0, 0.72)";
    bitmap.outlineWidth = 5;
    bitmap.fontBold = true;

    bitmap.fontSize = 46;
    bitmap.drawText(`DAY ${day}`, 0, 40, width, 40, "center");

    const sprite = new Sprite(bitmap);
    sprite.x = Math.floor((Graphics.boxWidth - width) / 2);
    sprite.y = Math.floor((Graphics.boxHeight - height) / 2);
    sprite.opacity = 0;
    sprite.scale.x = 0.96;
    sprite.scale.y = 0.96;

    this._lifeSimMorningTransitionSprite = sprite;
    this.addChild(sprite);

    AudioManager.playSe({
      name: MORNING_TRANSITION_SE_NAME,
      volume: 90,
      pitch: 100,
      pan: 0,
    });
  };

  Scene_Map.prototype.updateLifeSimMorningTransitionEffect = function() {
    if (!this._lifeSimMorningTransitionPlaying) return;

    const sprite = this._lifeSimMorningTransitionSprite;
    if (!sprite) {
      this._lifeSimMorningTransitionPlaying = false;
      return;
    }

    const total = 120;
    const count = Math.max(0, Number(this._lifeSimMorningTransitionCount || 0));
    const elapsed = total - count;

    if (elapsed < 16) {
      sprite.opacity = Math.floor(255 * (elapsed / 16));
    } else if (elapsed > 84) {
      sprite.opacity = Math.floor(255 * ((total - elapsed) / 36));
    } else {
      sprite.opacity = 255;
    }

    if (elapsed < 24) {
      const scale = 0.96 + (elapsed / 24) * 0.04;
      sprite.scale.x = scale;
      sprite.scale.y = scale;
    } else {
      sprite.scale.x = 1;
      sprite.scale.y = 1;
    }

    this._lifeSimMorningTransitionCount = count - 1;
    if (this._lifeSimMorningTransitionCount > 0) {
      return;
    }

    if (sprite.parent) {
      sprite.parent.removeChild(sprite);
    }
    this._lifeSimMorningTransitionSprite = null;
    this._lifeSimMorningTransitionPlaying = false;
    if (typeof this.updateStandingPicture === "function") {
      this.updateStandingPicture();
    }

    const callback = this._lifeSimMorningTransitionCallback;
    this._lifeSimMorningTransitionCallback = null;
    if (typeof callback === "function") {
      callback();
    }
  };

  Scene_Map.prototype.drawLifeSimStatusIcon = function(bitmap, x, y, size, type) {
    const iconBitmap = this._lifeSimStatusIconBitmaps
      ? this._lifeSimStatusIconBitmaps[type]
      : null;
    if (iconBitmap && iconBitmap.isReady() && iconBitmap.width > 0 && iconBitmap.height > 0) {
      bitmap.blt(iconBitmap, 0, 0, iconBitmap.width, iconBitmap.height, x, y, size, size);
    }
  };

  Scene_Map.prototype.drawLifeSimRoundedRect = function(bitmap, x, y, width, height, radius, color) {
    const ctx = bitmap.context;
    const r = Math.max(0, Math.min(radius, Math.floor(Math.min(width, height) / 2)));

    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + width - r, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + r);
    ctx.lineTo(x + width, y + height - r);
    ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
    ctx.lineTo(x + r, y + height);
    ctx.quadraticCurveTo(x, y + height, x, y + height - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    bitmap.baseTexture.update();
  };

  LifeSim.ui.on("timeChanged", () => {
    const scene = SceneManager._scene;
    if (scene && scene.refreshLifeSimTopBar) {
      scene.refreshLifeSimTopBar();
    }
  });

  LifeSim.ui.on("statsChanged", () => {
    const scene = SceneManager._scene;
    if (scene && scene.refreshLifeSimTopBar) {
      scene.refreshLifeSimTopBar();
    }
  });

  const _Scene_Map_update = Scene_Map.prototype.update;
  Scene_Map.prototype.update = function() {
    _Scene_Map_update.call(this);
    this.updateLifeSimTopBarBlink();
    this.updateLifeSimMorningTransitionEffect();
  };
})();

