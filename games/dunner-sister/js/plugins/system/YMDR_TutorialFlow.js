/*:
 * @target MZ
 * @plugindesc チュートリアル進行とチュートリアル用日常シミュ画面を管理
 * @author yumidora
 *
 * @command OpenTutorialLifeSim
 * @text チュートリアル画面を開く
 * @desc チュートリアル専用の日常シミュレーション画面を開きます
 *
 * @arg actionKeys
 * @text 許可行動キー
 * @type string
 * @desc カンマ区切り（例: study,rest）またはJSON配列（例: ["study","rest"]）
 * @default
 *
 * @arg targetKaihenIds
 * @text 達成対象の改変ID
 * @type string
 * @desc カンマ区切りまたはJSON配列。いずれかを取得したらチュートリアルを終了
 * @default
 *
 * @arg nextCommonEventId
 * @text 遷移先コモンイベントID
 * @type common_event
 * @desc 達成時に開始する次のコモンイベントID（0で遷移なし）
 * @default 0
 *
 * @arg smartphoneEnabled
 * @text スマホ選択可否
 * @type boolean
 * @on 選択可能
 * @off 選択不可
 * @default true
 *
 * @arg smartphoneCommandKeys
 * @text スマホ許可コマンドキー
 * @type string
 * @desc カンマ区切りまたはJSON配列（例: status,kaihenSelect / ["status"]）
 * @default
 *
 * @arg menuEnabled
 * @text メニュー選択可否
 * @type boolean
 * @on 選択可能
 * @off 選択不可
 * @default true
 *
 * @arg restoreOnClose
 * @text 終了時に制限を復元
 * @type boolean
 * @on 復元する
 * @off 復元しない
 * @default true
 *
 * @arg showArrowMainScreen
 * @text メイン画面に矢印表示
 * @type boolean
 * @on 表示する
 * @off 表示しない
 * @default false
 * @desc スマホボタンを指す矢印を表示するか
 *
 * @arg showArrowSmartphoneScreen
 * @text スマホ画面に矢印表示
 * @type boolean
 * @on 表示する
 * @off 表示しない
 * @default false
 * @desc スマホ画面の常識改変ボタンを指す矢印を表示するか
 *
 * @arg showArrowKaihenSelectScreen
 * @text 常識改変選択画面に矢印表示
 * @type boolean
 * @on 表示する
 * @off 表示しない
 * @default false
 * @desc 常識改変選択画面で指定IDの改変を指す矢印を表示するか
 *
 * @arg arrowKaihenId
 * @text 矢印ターゲット改変ID
 * @type string
 * @default
 * @desc 常識改変選択画面で矢印が指す改変ID。複数の場合はカンマ区切り
 *
 * @command CloseTutorialLifeSim
 * @text チュートリアル画面を閉じる
 * @desc チュートリアル専用画面を閉じ、元のシーンに戻ります
 *
 * @command EndTutorialMode
 * @text チュートリアルモード終了
 * @desc チュートリアルフラグを終了し、必要なら設定を復元します
 *
 * @arg restoreSettings
 * @text 設定を復元する
 * @type boolean
 * @on 復元する
 * @off 復元しない
 * @default true
 *
 * @command SetTutorialAllowedSmartphoneCommands
 * @text チュートリアル許可スマホコマンドを設定
 * @desc 指定したスマホコマンドキーのみ選択可能にする（空で制限解除）
 *
 * @arg commandKeys
 * @text 許可するスマホコマンドキー
 * @type string
 * @desc カンマ区切りまたはJSON配列（例: status,kaihenSelect / ["status"]）
 *
 * @command ClearTutorialAllowedSmartphoneCommands
 * @text チュートリアル許可スマホコマンドを解除
 * @desc スマホコマンド選択の制限を解除する
 *
 * @help YMDR_TutorialFlow.js
 *
 * このプラグインはチュートリアル関連処理をまとめて提供します。
 *
 * - Scene_Map 継承の専用シーン Scene_LifeSimTutorial を追加
 * - チュートリアル状態の開始・終了・復元を一元管理
 * - コモンイベントからプラグインコマンドで専用画面を開閉可能
 */

(() => {
  'use strict';

  if (!window.LifeSim || !LifeSim.flags.coreReady) {
    throw new Error('LifeSim_Core is required for LifeSim_TutorialFlow');
  }

  const pluginName = 'YMDR_TutorialFlow';
  const TUTORIAL_DEBUG = true;

  function tutorialLog(...args) {
    if (!TUTORIAL_DEBUG) return;
    console.log('[TutorialFlow]', ...args);
  }

  // --------------------------------------------------
  // チュートリアル矢印ユーティリティ
  // --------------------------------------------------
  class TutorialArrowSprite extends Sprite {
    constructor() {
      super();
      // テキスト「click」を矢印の隣に描くため横幅を広めに確保
      this.bitmap = new Bitmap(160, 96);
      this._bobOffset = 0;
      this._bobDirection = 1;
      this._targetX = 0;
      this._targetY = 0;
      this._direction = 'up'; // 'up', 'down', 'left', 'right'
      this.anchor.set(0.5, 0.5);
      this._drawArrow();
    }

    setDirection(direction) {
      if (this._direction !== direction) {
        this._direction = direction;
        this._drawArrow();
      }
    }

    _drawArrow() {
      const bmp = this.bitmap;
      const w = 96;
      const h = 96;
      const cx = w / 2;
      const cy = h / 2;
      const ctx = bmp.context;

      bmp.clear();

      const arrowSize = 30;
      ctx.save();
      ctx.fillStyle = 'rgba(255, 100, 180, 0.95)';  // ピンク系
      ctx.strokeStyle = 'rgba(255, 200, 220, 0.9)';
      ctx.lineWidth = 3;

      // 方向に応じた矢印を描画
      const dir = this._direction;
      ctx.beginPath();

      if (dir === 'up') {
        // 上向き矢印
        ctx.moveTo(cx, cy - arrowSize);
        ctx.lineTo(cx + arrowSize * 0.6, cy);
        ctx.lineTo(cx - arrowSize * 0.6, cy);
      } else if (dir === 'down') {
        // 下向き矢印
        ctx.moveTo(cx, cy + arrowSize);
        ctx.lineTo(cx + arrowSize * 0.6, cy);
        ctx.lineTo(cx - arrowSize * 0.6, cy);
      } else if (dir === 'left') {
        // 左向き矢印
        ctx.moveTo(cx - arrowSize, cy);
        ctx.lineTo(cx, cy + arrowSize * 0.6);
        ctx.lineTo(cx, cy - arrowSize * 0.6);
      } else if (dir === 'right') {
        // 右向き矢印
        ctx.moveTo(cx + arrowSize, cy);
        ctx.lineTo(cx, cy + arrowSize * 0.6);
        ctx.lineTo(cx, cy - arrowSize * 0.6);
      }

      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.restore();

      // 矢印の隣にクリック誘導テキストを表示
      bmp.fontFace = $gameSystem && $gameSystem.mainFontFace ? $gameSystem.mainFontFace() : 'GameFont';
      bmp.fontSize = 20;
      bmp.textColor = 'rgba(255, 120, 190, 1.0)';
      bmp.outlineColor = 'rgba(255, 255, 255, 0.95)';
      bmp.outlineWidth = 4;

      const labelWidth = 72;
      let labelX = cx + 8;
      let labelY = cy - 12;

      // 右向き矢印のみ、テキストが矢印と重ならないよう左側に配置
      if (dir === 'right') {
        // 左端で見切れないよう、必ず表示領域内から描画する
        labelX = 6;
      }

      bmp.drawText('click', labelX, labelY, labelWidth, 24, 'left');
      bmp.baseTexture.update();
    }

    setTarget(x, y) {
      this._targetX = x;
      this._targetY = y;
    }

    update() {
      super.update();

      const dir = this._direction;
      this._bobOffset += this._bobDirection * 0.2;
      if (this._bobOffset > 12) this._bobDirection = -1;
      if (this._bobOffset < -12) this._bobDirection = 1;

      // 矢印がさしている方向に振動
      if (dir === 'up' || dir === 'down') {
        // 上下矢印: 上下振動
        this.x = this._targetX;
        this.y = this._targetY + this._bobOffset;
      } else if (dir === 'left' || dir === 'right') {
        // 左右矢印: 左右振動
        this.x = this._targetX + this._bobOffset;
        this.y = this._targetY;
      }
    }
  }

  function createAndShowTutorialArrow(scene, direction = 'up') {
    if (!scene || scene._tutorialArrow) return;
    const arrow = new TutorialArrowSprite();
    arrow.setDirection(direction);
    scene._tutorialArrow = arrow;
    scene.addChild(arrow);
    tutorialLog('Tutorial arrow created', { direction });
  }

  function hideTutorialArrow(scene) {
    if (!scene || !scene._tutorialArrow) return;
    scene.removeChild(scene._tutorialArrow);
    scene._tutorialArrow = null;
    tutorialLog('Tutorial arrow hidden');
  }

  function updateTutorialArrowTarget(scene, x, y) {
    if (scene && scene._tutorialArrow) {
      scene._tutorialArrow.setTarget(x, y);
    }
  }

  function parseBooleanArg(rawValue, defaultValue = false) {
    if (rawValue === undefined || rawValue === null || rawValue === '') {
      return defaultValue;
    }
    const text = String(rawValue).trim().toLowerCase();
    return text === 'true' || text === '1' || text === 'on';
  }

  function parseActionKeyList(rawValue) {
    if (rawValue === undefined || rawValue === null) return null;

    const text = String(rawValue).trim();
    if (!text) return null;

    if (text.startsWith('[')) {
      try {
        const parsed = JSON.parse(text);
        if (Array.isArray(parsed)) {
          const list = parsed
            .map(value => String(value || '').trim())
            .filter(value => value.length > 0);
          return list.length > 0 ? list : null;
        }
      } catch (_error) {
        // JSON解析失敗時は区切り文字形式で再解釈する
      }
    }

    const list = text
      .split(/[\s,]+/)
      .map(value => value.trim())
      .filter(value => value.length > 0);
    return list.length > 0 ? list : null;
  }

  function parseTargetKaihenIdList(rawValue) {
    if (rawValue === undefined || rawValue === null) return null;

    const text = String(rawValue).trim();
    if (!text) return null;

    if (text.startsWith('[')) {
      try {
        const parsed = JSON.parse(text);
        if (Array.isArray(parsed)) {
          const list = parsed
            .map(value => String(value || '').trim())
            .filter(value => value.length > 0);
          return list.length > 0 ? list : null;
        }
      } catch (_error) {
        // JSON解析失敗時は区切り文字形式で再解釈する
      }
    }

    const list = text
      .split(/[\s,]+/)
      .map(value => value.trim())
      .filter(value => value.length > 0);
    return list.length > 0 ? list : null;
  }

  function parseSmartphoneCommandKeyList(rawValue) {
    if (rawValue === undefined || rawValue === null) return null;

    const text = String(rawValue).trim();
    if (!text) return null;

    if (text.startsWith('[')) {
      try {
        const parsed = JSON.parse(text);
        if (Array.isArray(parsed)) {
          return parsed
            .map(value => String(value || '').trim())
            .filter(value => value.length > 0);
        }
      } catch (_error) {
        // JSON解析失敗時は区切り文字形式で再解釈する
      }
    }

    return text
      .split(/[\s,]+/)
      .map(value => value.trim())
      .filter(value => value.length > 0);
  }

  function getTutorialArrowConfig() {
    if (!$gameSystem) return null;
    return $gameSystem._lifeSimTutorialArrowConfig || null;
  }

  function setTutorialArrowConfig(config) {
    if (!$gameSystem) return;
    $gameSystem._lifeSimTutorialArrowConfig = config && typeof config === 'object' ? config : null;
  }

  function normalizeActionList(actionKeys) {
    if (!Array.isArray(actionKeys)) return null;

    const normalized = actionKeys
      .map(value => String(value || '').trim())
      .filter(value => value.length > 0);

    return normalized.length > 0 ? normalized : null;
  }

  function refreshActionWindowIfVisible() {
    const scene = SceneManager._scene;
    if (!scene || !(scene instanceof Scene_Map) || !scene._lifeSimActionWindow) return;

    scene._lifeSimActionWindow.refreshCommands();
    if (scene._lifeSimActionWindow._updateSmartphoneButtonVisual) {
      scene._lifeSimActionWindow._updateSmartphoneButtonVisual();
    }
    if (scene.updateLifeSimActionHelpWindow) {
      scene.updateLifeSimActionHelpWindow();
    }
  }

  function refreshSmartphoneWindowIfVisible() {
    const scene = SceneManager._scene;
    if (!scene || !scene._lifeSimSmartphoneWindow || typeof scene._lifeSimSmartphoneWindow.refresh !== 'function') {
      return;
    }

    const win = scene._lifeSimSmartphoneWindow;
    const wasActive = !!win.active;
    const currentIndex = typeof win.index === 'function' ? win.index() : 0;
    win.refresh();

    if (typeof win.maxItems === 'function' && win.maxItems() > 0 && typeof win.select === 'function') {
      const targetIndex = Math.max(0, Math.min(currentIndex, win.maxItems() - 1));
      win.select(targetIndex);
    }

    if (wasActive && typeof win.activate === 'function') {
      win.activate();
    }
  }

  function handleTutorialFollowupStoryReturn(scene) {
    const DayFlow = LifeSim.require('DayFlow');
    const Time = LifeSim.require('Time');
    tutorialLog('handleTutorialFollowupStoryReturn', {
      inNightSequence: !!(DayFlow && DayFlow._inNightSequence),
      slot: Time ? Time.getSlot() : null,
      phase: Time ? Time.getPhase() : null,
    });

    if (DayFlow && DayFlow._inNightSequence && Time.getSlot() === 2 && Time.getPhase() === 1) {
      DayFlow.onReturnFromAfterNightEvent();
      return;
    }

    if (DayFlow && DayFlow._inNightSequence && DayFlow._beforeSleepPending && Time.getSlot() === 2 && Time.getPhase() === 2) {
      DayFlow.onReturnFromBeforeSleepEvent();
      return;
    }

    if (DayFlow && DayFlow._inNightSequence && DayFlow._nowSleepPending && Time.getSlot() === 2 && Time.getPhase() === 2) {
      DayFlow.onReturnFromNowSleepEvent();
      return;
    }

    if (DayFlow && DayFlow._inNightSequence && Time.getSlot() === 2 && Time.getPhase() === 2) {
      if (typeof DayFlow.showDaySummary === 'function') {
        DayFlow.showDaySummary();
      } else if (scene && typeof scene.openLifeSimDaySummary === 'function') {
        scene.openLifeSimDaySummary();
      }
    }
  }

  function startTutorialFollowupStory(commonEventId) {
    const eventId = Number(commonEventId || 0);
    if (eventId <= 0) return false;

    const storySceneModule = LifeSim.modules && LifeSim.modules.StoryScene;
    if (storySceneModule && typeof storySceneModule.start === 'function') {
      tutorialLog('startTutorialFollowupStory: via module', { eventId });
      if ($gameTemp) {
        $gameTemp._lifeSimTutorialFollowupStarted = true;
      }
      storySceneModule.start(eventId, {
        onReturn: handleTutorialFollowupStoryReturn,
      });
      return true;
    }

    if (window.Scene_Story) {
      tutorialLog('startTutorialFollowupStory: via fallback', { eventId });
      if ($gameTemp) {
        $gameTemp._lifeSimTutorialFollowupStarted = true;
      }
      SceneManager.push(Scene_Story);
      SceneManager.prepareNextScene(eventId);
      return true;
    }

    return false;
  }

  const TutorialFlow = {
    isActive() {
      return !!($gameSystem && $gameSystem._lifeSimTutorialModeActive);
    },

    enter(options = {}) {
      if (!$gameSystem) {
        tutorialLog('enter: skipped because $gameSystem is missing');
        return;
      }

      tutorialLog('enter: options', JSON.stringify(options));

      if (!this.isActive()) {
        $gameSystem._lifeSimTutorialModeBackup = {
          allowedActions: Array.isArray($gameSystem._lifeSimTutorialAllowedActions)
            ? $gameSystem._lifeSimTutorialAllowedActions.slice()
            : null,
          allowedSmartphoneCommands: Array.isArray($gameSystem._lifeSimTutorialAllowedSmartphoneCommands)
            ? $gameSystem._lifeSimTutorialAllowedSmartphoneCommands.slice()
            : null,
          smartphoneEnabled: $gameSystem._lifeSimTutorialSmartphoneButtonEnabled,
          menuEnabled: $gameSystem._lifeSimTutorialMenuButtonEnabled,
        };
      }

      const hasActionKeysOption = Object.prototype.hasOwnProperty.call(options, 'actionKeys');
      if (hasActionKeysOption) {
        const normalizedActions = normalizeActionList(options.actionKeys);
        if (normalizedActions) {
          $gameSystem._lifeSimTutorialAllowedActions = normalizedActions;
        }
      }

      if (Object.prototype.hasOwnProperty.call(options, 'smartphoneEnabled')) {
        $gameSystem._lifeSimTutorialSmartphoneButtonEnabled = !!options.smartphoneEnabled;
      }

      if (Object.prototype.hasOwnProperty.call(options, 'smartphoneCommandKeys')) {
        const list = Array.isArray(options.smartphoneCommandKeys)
          ? options.smartphoneCommandKeys
              .map(value => String(value || '').trim())
              .filter(value => value.length > 0)
          : null;
        $gameSystem._lifeSimTutorialAllowedSmartphoneCommands = list;
      }

      if (Object.prototype.hasOwnProperty.call(options, 'menuEnabled')) {
        $gameSystem._lifeSimTutorialMenuButtonEnabled = !!options.menuEnabled;
      }

      const hasTargetKaihenIdsOption = Object.prototype.hasOwnProperty.call(options, 'targetKaihenIds');
      if (hasTargetKaihenIdsOption) {
        $gameSystem._lifeSimTutorialTargetKaihenIds = Array.isArray(options.targetKaihenIds)
          ? options.targetKaihenIds
              .map(value => String(value || '').trim())
              .filter(value => value.length > 0)
          : null;
      }

      const hasNextCommonEventIdOption = Object.prototype.hasOwnProperty.call(options, 'nextCommonEventId');
      if (hasNextCommonEventIdOption) {
        $gameSystem._lifeSimTutorialNextCommonEventId = Number(options.nextCommonEventId || 0);
      }

      if (Object.prototype.hasOwnProperty.call(options, 'restoreOnClose')) {
        $gameSystem._lifeSimTutorialRestoreOnAutoComplete = options.restoreOnClose !== false;
      }
      $gameSystem._lifeSimTutorialPendingCommonEventId = 0;
      $gameSystem._lifeSimTutorialCompleteRequested = false;

      $gameSystem._lifeSimTutorialModeActive = true;
      tutorialLog('enter: state applied', {
        allowedActions: $gameSystem._lifeSimTutorialAllowedActions,
        allowedSmartphoneCommands: $gameSystem._lifeSimTutorialAllowedSmartphoneCommands,
        targetKaihenIds: $gameSystem._lifeSimTutorialTargetKaihenIds,
        arrowConfig: getTutorialArrowConfig(),
        nextCommonEventId: $gameSystem._lifeSimTutorialNextCommonEventId,
        smartphoneEnabled: $gameSystem._lifeSimTutorialSmartphoneButtonEnabled,
        menuEnabled: $gameSystem._lifeSimTutorialMenuButtonEnabled,
        restoreOnAutoComplete: $gameSystem._lifeSimTutorialRestoreOnAutoComplete,
      });
      refreshActionWindowIfVisible();
      refreshSmartphoneWindowIfVisible();
    },

    leave(options = {}) {
      if (!$gameSystem) {
        tutorialLog('leave: skipped because $gameSystem is missing');
        return;
      }

      tutorialLog('leave: options', JSON.stringify(options));

      const shouldRestore = options.restoreSettings !== false;
      if (shouldRestore) {
        const backup = $gameSystem._lifeSimTutorialModeBackup;
        if (backup && typeof backup === 'object') {
          $gameSystem._lifeSimTutorialAllowedActions = Array.isArray(backup.allowedActions)
            ? backup.allowedActions.slice()
            : null;
          $gameSystem._lifeSimTutorialAllowedSmartphoneCommands = Array.isArray(backup.allowedSmartphoneCommands)
            ? backup.allowedSmartphoneCommands.slice()
            : null;
          $gameSystem._lifeSimTutorialSmartphoneButtonEnabled = backup.smartphoneEnabled;
          $gameSystem._lifeSimTutorialMenuButtonEnabled = backup.menuEnabled;
        }
      }

      $gameSystem._lifeSimTutorialModeBackup = null;
      $gameSystem._lifeSimTutorialModeActive = false;
      $gameSystem._lifeSimTutorialTargetKaihenIds = null;
      $gameSystem._lifeSimTutorialNextCommonEventId = 0;
      $gameSystem._lifeSimTutorialRestoreOnAutoComplete = true;
      $gameSystem._lifeSimTutorialPendingCommonEventId = 0;
      $gameSystem._lifeSimTutorialCompleteRequested = false;
      tutorialLog('leave: state cleared/restored', {
        allowedActions: $gameSystem._lifeSimTutorialAllowedActions,
        allowedSmartphoneCommands: $gameSystem._lifeSimTutorialAllowedSmartphoneCommands,
      });
      setTutorialArrowConfig(null);
      refreshActionWindowIfVisible();
      refreshSmartphoneWindowIfVisible();
    },

    completeNow() {
      if (!this.isActive() || !$gameSystem) {
        tutorialLog('completeNow: skipped', {
          isActive: this.isActive(),
          hasGameSystem: !!$gameSystem,
        });
        return false;
      }

      const nextCommonEventId = Number($gameSystem._lifeSimTutorialPendingCommonEventId || 0);
      const restoreOnClose = $gameSystem._lifeSimTutorialRestoreOnAutoComplete !== false;
      tutorialLog('completeNow: begin', {
        pendingCommonEventId: nextCommonEventId,
        restoreOnClose,
      });

      if ($gameTemp) {
        $gameTemp._lifeSimTutorialAutoNextCommonEventId = nextCommonEventId > 0
          ? nextCommonEventId
          : 0;
      }

      this.leave({ restoreSettings: restoreOnClose });

      tutorialLog('completeNow: goto Scene_Map');
      SceneManager.clearStack();
      SceneManager.goto(Scene_Map);
      return true;
    },

    onKaihenUnlocked(kaihenId) {
      tutorialLog('onKaihenUnlocked: received', {
        kaihenId,
        isActive: this.isActive(),
        hasGameSystem: !!$gameSystem,
      });

      if (!this.isActive() || !$gameSystem) return false;
      if (kaihenId === undefined || kaihenId === null || kaihenId === '') {
        tutorialLog('onKaihenUnlocked: skipped because kaihenId is empty');
        return false;
      }

      const targets = Array.isArray($gameSystem._lifeSimTutorialTargetKaihenIds)
        ? $gameSystem._lifeSimTutorialTargetKaihenIds
        : null;
      tutorialLog('onKaihenUnlocked: targets', targets);
      if (!targets || targets.length === 0) {
        tutorialLog('onKaihenUnlocked: no targets configured (OpenTutorialLifeSim の targetKaihenIds を確認してください)');
        return false;
      }

      const key = String(kaihenId || '');
      if (!targets.includes(key)) {
        tutorialLog('onKaihenUnlocked: not matched', { key, targets });
        return false;
      }

      const nextCommonEventId = Number($gameSystem._lifeSimTutorialNextCommonEventId || 0);
      $gameSystem._lifeSimTutorialPendingCommonEventId = nextCommonEventId > 0
        ? nextCommonEventId
        : 0;
      $gameSystem._lifeSimTutorialCompleteRequested = true;
      tutorialLog('onKaihenUnlocked: matched -> completeNow', {
        matchedKaihenId: key,
        nextCommonEventId: $gameSystem._lifeSimTutorialPendingCommonEventId,
      });
      this.completeNow();
      return true;
    },
  };

  class Scene_LifeSimTutorial extends Scene_Map {
    initialize() {
      super.initialize();
      this._lifeSimTutorialOptions = {
        actionKeys: undefined,
        targetKaihenIds: undefined,
        nextCommonEventId: undefined,
        smartphoneEnabled: undefined,
        menuEnabled: undefined,
        restoreOnClose: undefined,
      };
      this._lifeSimTutorialCompletionHandled = false;
      this._lifeSimTutorialLeaveHandled = false;
      this._lifeSimTutorialEntered = false;
      this._tutorialArrow = null;
    }

    _leaveTutorialIfNeeded(restoreSettings) {
      if (this._lifeSimTutorialLeaveHandled) return;
      this._lifeSimTutorialLeaveHandled = true;
      tutorialLog('Scene_LifeSimTutorial._leaveTutorialIfNeeded', { restoreSettings });
      TutorialFlow.leave({ restoreSettings });
    }

    prepare(options) {
      const source = options && typeof options === 'object' ? options : {};
      const hasActionKeys = Object.prototype.hasOwnProperty.call(source, 'actionKeys');
      const hasTargetKaihenIds = Object.prototype.hasOwnProperty.call(source, 'targetKaihenIds');
      const hasNextCommonEventId = Object.prototype.hasOwnProperty.call(source, 'nextCommonEventId');
      const hasSmartphoneEnabled = Object.prototype.hasOwnProperty.call(source, 'smartphoneEnabled');
      const hasMenuEnabled = Object.prototype.hasOwnProperty.call(source, 'menuEnabled');
      const hasRestoreOnClose = Object.prototype.hasOwnProperty.call(source, 'restoreOnClose');
      this._lifeSimTutorialOptions = {
        actionKeys: hasActionKeys ? normalizeActionList(source.actionKeys) : undefined,
        targetKaihenIds: hasTargetKaihenIds ? parseTargetKaihenIdList(source.targetKaihenIds) : undefined,
        nextCommonEventId: hasNextCommonEventId ? Number(source.nextCommonEventId || 0) : undefined,
        smartphoneEnabled: hasSmartphoneEnabled ? !!source.smartphoneEnabled : undefined,
        smartphoneCommandKeys: Object.prototype.hasOwnProperty.call(source, 'smartphoneCommandKeys')
          ? parseSmartphoneCommandKeyList(source.smartphoneCommandKeys)
          : undefined,
        menuEnabled: hasMenuEnabled ? !!source.menuEnabled : undefined,
        restoreOnClose: hasRestoreOnClose ? source.restoreOnClose !== false : undefined,
      };
      tutorialLog('Scene_LifeSimTutorial.prepare', this._lifeSimTutorialOptions);
    }

    start() {
      tutorialLog('Scene_LifeSimTutorial.start: begin');
      if (!this._lifeSimTutorialEntered) {
        this._lifeSimTutorialEntered = true;
        const enterOptions = {};
        if (this._lifeSimTutorialOptions.actionKeys !== undefined) {
          enterOptions.actionKeys = this._lifeSimTutorialOptions.actionKeys;
        }
        if (this._lifeSimTutorialOptions.targetKaihenIds !== undefined) {
          enterOptions.targetKaihenIds = this._lifeSimTutorialOptions.targetKaihenIds;
        }
        if (this._lifeSimTutorialOptions.nextCommonEventId !== undefined) {
          enterOptions.nextCommonEventId = this._lifeSimTutorialOptions.nextCommonEventId;
        }
        if (this._lifeSimTutorialOptions.restoreOnClose !== undefined) {
          enterOptions.restoreOnClose = this._lifeSimTutorialOptions.restoreOnClose;
        }
        if (this._lifeSimTutorialOptions.smartphoneEnabled !== undefined) {
          enterOptions.smartphoneEnabled = this._lifeSimTutorialOptions.smartphoneEnabled;
        }
        if (this._lifeSimTutorialOptions.smartphoneCommandKeys !== undefined) {
          enterOptions.smartphoneCommandKeys = this._lifeSimTutorialOptions.smartphoneCommandKeys;
        }
        if (this._lifeSimTutorialOptions.menuEnabled !== undefined) {
          enterOptions.menuEnabled = this._lifeSimTutorialOptions.menuEnabled;
        }
        tutorialLog('Scene_LifeSimTutorial.start: enterOptions', enterOptions);
        TutorialFlow.enter(enterOptions);
      } else {
        tutorialLog('Scene_LifeSimTutorial.start: enter skipped (already entered)');
      }

      super.start();

      const DayFlow = LifeSim.require('DayFlow');
      // チュートリアル画面は afterNight 中にも開くため、夜シーケンス中でもUIを表示する。
      if (this._lifeSimActionWindow && DayFlow) {
        const arrowConfig = getTutorialArrowConfig();
        if (arrowConfig && arrowConfig.showMainScreen) {
          createAndShowTutorialArrow(this, 'down');  // メイン画面では下向き矢印
          const button = this._lifeSimSmartphoneButton;
          if (button) {
            updateTutorialArrowTarget(this, button.x + 157, button.y - 50);
          }
        }
        tutorialLog('Scene_LifeSimTutorial.start: openLifeSimAction');
        this.openLifeSimAction();
      }

      this._tryCompleteByTargetKaihen();
    }

    update() {
      super.update();
      this._tryCompleteByTargetKaihen();
    }

    _tryCompleteByTargetKaihen() {
      if (this._lifeSimTutorialCompletionHandled) return;
      if (!$gameSystem || !$gameSystem._lifeSimTutorialCompleteRequested) return;

      tutorialLog('Scene_LifeSimTutorial._tryCompleteByTargetKaihen: triggered', {
        pendingCommonEventId: Number($gameSystem._lifeSimTutorialPendingCommonEventId || 0),
      });

      this._lifeSimTutorialCompletionHandled = true;
      const nextCommonEventId = Number($gameSystem._lifeSimTutorialPendingCommonEventId || 0);

      TutorialFlow.leave({
        restoreSettings: this._lifeSimTutorialOptions.restoreOnClose,
      });

      SceneManager.pop();

      if (nextCommonEventId > 0) {
        startTutorialFollowupStory(nextCommonEventId);
      }
    }

    callMenu() {
      const restoreOnClose = this._lifeSimTutorialOptions.restoreOnClose !== false;
      this._leaveTutorialIfNeeded(restoreOnClose);
      hideTutorialArrow(this);
      this.popScene();
    }

    terminate() {
      super.terminate();
      hideTutorialArrow(this);
    }
  }

  window.Scene_LifeSimTutorial = Scene_LifeSimTutorial;
  window.TutorialArrowSprite = TutorialArrowSprite;

  if (LifeSim.register && !LifeSim.modules.TutorialFlow) {
    LifeSim.register('TutorialFlow', TutorialFlow);
  }

  // Core の LifeSim.ui.emit は現状ペイロードを渡さない実装のため、
  // 改変IDを確実に受け取るために unlock を直接フックする。
  const KaihenManager = LifeSim.require('KaihenManager');
  const _KaihenManager_unlock = KaihenManager.unlock.bind(KaihenManager);
  KaihenManager.unlock = function(kaihenId) {
    tutorialLog('KaihenManager.unlock: called', { kaihenId });
    const success = _KaihenManager_unlock(kaihenId);
    tutorialLog('KaihenManager.unlock: result', { kaihenId, success });
    if (success) {
      TutorialFlow.onKaihenUnlocked(kaihenId);
    }
    return success;
  };

  const _Scene_Map_start = Scene_Map.prototype.start;
  Scene_Map.prototype.start = function() {
    _Scene_Map_start.call(this);

    if (!$gameTemp) return;
    const nextCommonEventId = Number($gameTemp._lifeSimTutorialAutoNextCommonEventId || 0);
    if (nextCommonEventId <= 0) {
      tutorialLog('Scene_Map.start: no tutorial handoff event');
      return;
    }

    $gameTemp._lifeSimTutorialAutoNextCommonEventId = 0;
    tutorialLog('Scene_Map.start: tutorial handoff detected', { nextCommonEventId });
    startTutorialFollowupStory(nextCommonEventId);
  };

  LifeSim.ui.on('kaihenUnlocked', kaihenId => {
    TutorialFlow.onKaihenUnlocked(kaihenId);
  });

  PluginManager.registerCommand(pluginName, 'OpenTutorialLifeSim', args => {
    const options = {
      actionKeys: parseActionKeyList(args && args.actionKeys),
      targetKaihenIds: parseTargetKaihenIdList(args && args.targetKaihenIds),
      nextCommonEventId: Number(args && args.nextCommonEventId ? args.nextCommonEventId : 0),
      smartphoneEnabled: parseBooleanArg(args && args.smartphoneEnabled, true),
      smartphoneCommandKeys: parseSmartphoneCommandKeyList(args && args.smartphoneCommandKeys),
      menuEnabled: parseBooleanArg(args && args.menuEnabled, true),
      restoreOnClose: parseBooleanArg(args && args.restoreOnClose, true),
    };

    const arrowConfig = {
      showMainScreen: parseBooleanArg(args && args.showArrowMainScreen, false),
      showSmartphoneScreen: parseBooleanArg(args && args.showArrowSmartphoneScreen, false),
      showKaihenSelectScreen: parseBooleanArg(args && args.showArrowKaihenSelectScreen, false),
      kaihenId: String((args && args.arrowKaihenId) || '').trim(),
    };
    // いずれかのスクリーンで矢印を表示する場合は設定を保存
    if (arrowConfig.showMainScreen || arrowConfig.showSmartphoneScreen || arrowConfig.showKaihenSelectScreen) {
      setTutorialArrowConfig(arrowConfig);
    }

    tutorialLog('PluginCommand OpenTutorialLifeSim', {
      rawArgs: args,
      parsedOptions: options,
    });

    SceneManager.push(Scene_LifeSimTutorial);
    SceneManager.prepareNextScene(options);
  });

  PluginManager.registerCommand(pluginName, 'CloseTutorialLifeSim', () => {
    const scene = SceneManager._scene;
    if (scene instanceof Scene_LifeSimTutorial) {
      const restoreOnClose = scene._lifeSimTutorialOptions.restoreOnClose !== false;
      scene._leaveTutorialIfNeeded(restoreOnClose);
      scene.popScene();
    }
  });

  PluginManager.registerCommand(pluginName, 'EndTutorialMode', args => {
    const restoreSettings = parseBooleanArg(args && args.restoreSettings, true);
    TutorialFlow.leave({ restoreSettings });
  });

  PluginManager.registerCommand(pluginName, 'SetTutorialAllowedSmartphoneCommands', args => {
    if (!$gameSystem) return;
    $gameSystem._lifeSimTutorialAllowedSmartphoneCommands = parseSmartphoneCommandKeyList(args && args.commandKeys);
    tutorialLog('PluginCommand SetTutorialAllowedSmartphoneCommands', {
      rawArgs: args,
      allowedSmartphoneCommands: $gameSystem._lifeSimTutorialAllowedSmartphoneCommands,
    });
    refreshSmartphoneWindowIfVisible();
  });

  PluginManager.registerCommand(pluginName, 'ClearTutorialAllowedSmartphoneCommands', () => {
    if (!$gameSystem) return;
    $gameSystem._lifeSimTutorialAllowedSmartphoneCommands = null;
    tutorialLog('PluginCommand ClearTutorialAllowedSmartphoneCommands');
    refreshSmartphoneWindowIfVisible();
  });
})();
