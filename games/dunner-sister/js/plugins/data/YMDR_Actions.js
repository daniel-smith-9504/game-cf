/*:
 * @target MZ
 * @plugindesc 行動管理プラグイン
 * @author yumidora
 *
 * @help YMDR_Actions.js
 *
 * このプラグインは各行動の内容等を管理する。
 * イメージとしては、行動の辞書のような役割を果たす。
 *
 * Action = {
 *  condition() → 実行可能な状態か？
 *  cost        → コストを支払えるか？
 *  effect()    → 実行結果
 * }
 *
 * @command GetActionKaihenPtGain
 * @text 行動改変Pt取得
 * @desc 指定した行動ID（必要ならサブ行動ID）のkaihenPt値を取得して変数に代入します。未設定・未登録時は0。
 *
 * @arg ActionId
 * @text 行動ID
 * @desc LifeSimActions.json の行動ID（例: training, talk）
 * @type string
 * @default
 *
 * @arg SubActionId
 * @text サブ行動ID
 * @desc サブ行動の場合のみ指定（例: talk_casual）。通常行動は空欄。
 * @type string
 * @default
 *
 * @arg VariableID
 * @text 代入先変数
 * @desc 取得したkaihenPtを代入する変数ID
 * @type variable
 * @default 1
 *
 * @arg EnhancementId
 * @text 変更ID
 * @desc enhancements に定義された id（例: training_with_sister）。空欄時は通常の行動値を取得します。
 * @type string
 * @default
 *
 * @command GetActionFavorabilityGain
 * @text 行動好感度取得
 * @desc 指定した行動ID（必要ならサブ行動ID）のfavorability値を取得して変数に代入します。未設定・未登録時は0。
 *
 * @arg ActionId
 * @text 行動ID
 * @desc LifeSimActions.json の行動ID（例: training, talk）
 * @type string
 * @default
 *
 * @arg SubActionId
 * @text サブ行動ID
 * @desc サブ行動の場合のみ指定（例: talk_casual）。通常行動は空欄。
 * @type string
 * @default
 *
 * @arg VariableID
 * @text 代入先変数
 * @desc 取得したfavorabilityを代入する変数ID
 * @type variable
 * @default 1
 *
 * @arg EnhancementId
 * @text 変更ID
 * @desc enhancements に定義された id（例: training_with_sister）。空欄時は通常の行動値を取得します。
 * @type string
 * @default
 */

(() => {
  'use strict';

  const pluginName = "YMDR_Actions";

  // --------------------------------------------------
  // Dependency check
  // --------------------------------------------------
  if (!window.LifeSim || !LifeSim.flags.coreReady) {
    throw new Error("LifeSim_Core is required for LifeSim_Actions");
  }

  const Stats = LifeSim.require("Stats");
  const Time  = LifeSim.require("Time");

  const PLAYER_DATE_STAT_KEYS = new Set([
    "lust", "kouin", "tikubi", "inkaku", "jii", "rosyutu", "sekuhara",
    "kiss", "siohuki", "nakadasi", "insei", "zechou", "okazu", "ticking"
  ]);

  function applyPlayerDateEffects(effects) {
    if (!effects || typeof effects !== "object") return;
    Object.entries(effects).forEach(([key, delta]) => {
      if (!PLAYER_DATE_STAT_KEYS.has(key)) return;
      const capKey = key.charAt(0).toUpperCase() + key.slice(1);
      const getter = window[`getPlayer${capKey}`];
      const setter = window[`setPlayer${capKey}`];
      if (typeof getter !== "function" || typeof setter !== "function") return;
      const current = Number(getter()) || 0;
      setter(current + Number(delta || 0));
    });
  }

  const ACTIONS_DATA_PATH = "dataEx/LifeSimActions.json";

  function isPositiveInteger(value) {
    return Number.isInteger(value) && value > 0;
  }

  function validateNumberMap(value, label) {
    if (!value || typeof value !== "object" || Array.isArray(value)) {
      throw new Error(`[LifeSim_Actions] invalid schema: ${label} must be object`);
    }
    for (const [key, num] of Object.entries(value)) {
      if (typeof key !== "string" || key.length === 0) {
        throw new Error(`[LifeSim_Actions] invalid schema: ${label} key is invalid`);
      }
      if (typeof num !== "number" || Number.isNaN(num)) {
        throw new Error(`[LifeSim_Actions] invalid schema: ${label}.${key} must be number`);
      }
    }
  }

  function validateUnlockKaihen(value, label) {
    if (typeof value === "string") {
      if (value.length === 0) {
        throw new Error(`[LifeSim_Actions] invalid schema: ${label} must not be empty`);
      }
      return;
    }

    if (Array.isArray(value)) {
      if (!value.every(item => typeof item === "string" && item.length > 0)) {
        throw new Error(`[LifeSim_Actions] invalid schema: ${label} must be string or string array`);
      }
      return;
    }

    throw new Error(`[LifeSim_Actions] invalid schema: ${label} must be string or string array`);
  }

  function toUnlockKaihenList(value) {
    if (!value) return [];
    if (typeof value === "string") return [value];
    if (Array.isArray(value)) return value.slice();
    return [];
  }

  function validatePictureName(value, label) {
    if (typeof value === "string") {
      if (value.length === 0) {
        throw new Error(`[LifeSim_Actions] invalid schema: ${label} must not be empty`);
      }
      return;
    }

    if (Array.isArray(value)) {
      if (!value.every(item => typeof item === "string" && item.length > 0)) {
        throw new Error(`[LifeSim_Actions] invalid schema: ${label} must be string or string array`);
      }
      return;
    }

    throw new Error(`[LifeSim_Actions] invalid schema: ${label} must be string or string array`);
  }

  function toPictureNameList(value) {
    if (!value) return [];
    if (typeof value === "string") return [value];
    if (Array.isArray(value)) return value.filter(item => typeof item === "string" && item.length > 0);
    return [];
  }

  function normalizeEnhancementId(rawId, defaultPrefix, index) {
    if (typeof rawId === "string" && rawId.trim().length > 0) {
      return rawId.trim();
    }
    return `${defaultPrefix}_enh_${index + 1}`;
  }

  function validateActionEnhancement(value, label) {
    if (!value || typeof value !== "object" || Array.isArray(value)) {
      throw new Error(`[LifeSim_Actions] invalid schema: ${label} must be object`);
    }

    if (value.id !== undefined && (typeof value.id !== "string" || value.id.trim().length === 0)) {
      throw new Error(`[LifeSim_Actions] invalid schema: ${label}.id must be non-empty string`);
    }

    if (value.conditionUnlockKaihen !== undefined) {
      validateUnlockKaihen(value.conditionUnlockKaihen, `${label}.conditionUnlockKaihen`);
    }

    if (value.conditionActionCountGte !== undefined && !isPositiveInteger(value.conditionActionCountGte)) {
      throw new Error(`[LifeSim_Actions] invalid schema: ${label}.conditionActionCountGte must be positive integer`);
    }

    if (value.name !== undefined && typeof value.name !== "string") {
      throw new Error(`[LifeSim_Actions] invalid schema: ${label}.name must be string`);
    }

    if (value.description !== undefined && typeof value.description !== "string") {
      throw new Error(`[LifeSim_Actions] invalid schema: ${label}.description must be string`);
    }

    if (value.isKaihenSelect !== undefined && typeof value.isKaihenSelect !== "boolean") {
      throw new Error(`[LifeSim_Actions] invalid schema: ${label}.isKaihenSelect must be boolean`);
    }

    if (value.slots !== undefined) {
      if (!Array.isArray(value.slots) || !value.slots.every(slot => Number.isInteger(slot))) {
        throw new Error(`[LifeSim_Actions] invalid schema: ${label}.slots must be integer array`);
      }
    }

    if (value.cost !== undefined) {
      validateNumberMap(value.cost, `${label}.cost`);
    }

    if (value.effects !== undefined) {
      validateNumberMap(value.effects, `${label}.effects`);
    }

    if (value.maxEffects !== undefined) {
      validateNumberMap(value.maxEffects, `${label}.maxEffects`);
    }

    if (value.pictureName !== undefined) {
      validatePictureName(value.pictureName, `${label}.pictureName`);
    }

    if (value.playerDateEffects !== undefined) {
      validateNumberMap(value.playerDateEffects, `${label}.playerDateEffects`);
    }

    if (value.firstCommonEventId !== undefined && !isPositiveInteger(value.firstCommonEventId)) {
      throw new Error(`[LifeSim_Actions] invalid schema: ${label}.firstCommonEventId must be positive integer`);
    }
  }

  function validateSubActionEnhancement(value, label) {
    if (!value || typeof value !== "object" || Array.isArray(value)) {
      throw new Error(`[LifeSim_Actions] invalid schema: ${label} must be object`);
    }

    if (value.id !== undefined && (typeof value.id !== "string" || value.id.trim().length === 0)) {
      throw new Error(`[LifeSim_Actions] invalid schema: ${label}.id must be non-empty string`);
    }

    if (value.conditionUnlockKaihen !== undefined) {
      validateUnlockKaihen(value.conditionUnlockKaihen, `${label}.conditionUnlockKaihen`);
    }

    if (value.conditionActionCountGte !== undefined && !isPositiveInteger(value.conditionActionCountGte)) {
      throw new Error(`[LifeSim_Actions] invalid schema: ${label}.conditionActionCountGte must be positive integer`);
    }

    if (value.conditionSubActionCountGte !== undefined && !isPositiveInteger(value.conditionSubActionCountGte)) {
      throw new Error(`[LifeSim_Actions] invalid schema: ${label}.conditionSubActionCountGte must be positive integer`);
    }

    if (value.name !== undefined && typeof value.name !== "string") {
      throw new Error(`[LifeSim_Actions] invalid schema: ${label}.name must be string`);
    }

    if (value.description !== undefined && typeof value.description !== "string") {
      throw new Error(`[LifeSim_Actions] invalid schema: ${label}.description must be string`);
    }

    if (value.stamina !== undefined && (typeof value.stamina !== "number" || Number.isNaN(value.stamina))) {
      throw new Error(`[LifeSim_Actions] invalid schema: ${label}.stamina must be number`);
    }

    if (value.kaihenPt !== undefined && (typeof value.kaihenPt !== "number" || Number.isNaN(value.kaihenPt))) {
      throw new Error(`[LifeSim_Actions] invalid schema: ${label}.kaihenPt must be number`);
    }

    if (value.favorability !== undefined && (typeof value.favorability !== "number" || Number.isNaN(value.favorability))) {
      throw new Error(`[LifeSim_Actions] invalid schema: ${label}.favorability must be number`);
    }

    if (value.skill !== undefined && (typeof value.skill !== "number" || Number.isNaN(value.skill))) {
      throw new Error(`[LifeSim_Actions] invalid schema: ${label}.skill must be number`);
    }

    if (value.effects !== undefined) {
      validateNumberMap(value.effects, `${label}.effects`);
    }

    if (value.pictureName !== undefined) {
      validatePictureName(value.pictureName, `${label}.pictureName`);
    }

    if (value.unlockKaihen !== undefined) {
      validateUnlockKaihen(value.unlockKaihen, `${label}.unlockKaihen`);
    }

    if (value.playerDateEffects !== undefined) {
      validateNumberMap(value.playerDateEffects, `${label}.playerDateEffects`);
    }

    if (value.firstCommonEventId !== undefined && !isPositiveInteger(value.firstCommonEventId)) {
      throw new Error(`[LifeSim_Actions] invalid schema: ${label}.firstCommonEventId must be positive integer`);
    }
  }

  function isKaihenUnlocked(requirements) {
    if (!requirements || requirements.length === 0) return true;

    const manager = LifeSim.modules.KaihenManager;
    if (!manager || typeof manager.isUnlocked !== "function") {
      return false;
    }

    return requirements.every(kaihenId => manager.isUnlocked(kaihenId));
  }

  function validateActionDefinitions(definitions) {
    LifeSim.utils.validateRecordMap(
      definitions,
      (definition, actionKey) => {
        if (typeof definition.name !== "string" || definition.name.length === 0) {
          throw new Error(`[LifeSim_Actions] invalid schema: actions.${actionKey}.name must be string`);
        }

        if (definition.description !== undefined && typeof definition.description !== "string") {
          throw new Error(`[LifeSim_Actions] invalid schema: actions.${actionKey}.description must be string`);
        }

        if (definition.isKaihenSelect !== undefined && typeof definition.isKaihenSelect !== "boolean") {
          throw new Error(`[LifeSim_Actions] invalid schema: actions.${actionKey}.isKaihenSelect must be boolean`);
        }

        if (definition.hasSubActions !== undefined && typeof definition.hasSubActions !== "boolean") {
          throw new Error(`[LifeSim_Actions] invalid schema: actions.${actionKey}.hasSubActions must be boolean`);
        }

        if (definition.unlockKaihen !== undefined) {
          validateUnlockKaihen(definition.unlockKaihen, `actions.${actionKey}.unlockKaihen`);
        }

        if (definition.slots !== undefined) {
          if (!Array.isArray(definition.slots) || !definition.slots.every(slot => Number.isInteger(slot))) {
            throw new Error(`[LifeSim_Actions] invalid schema: actions.${actionKey}.slots must be integer array`);
          }
        }

        if (definition.cost !== undefined) {
          validateNumberMap(definition.cost, `actions.${actionKey}.cost`);
        }

        if (definition.effects !== undefined) {
          validateNumberMap(definition.effects, `actions.${actionKey}.effects`);
        }

        if (definition.maxEffects !== undefined) {
          validateNumberMap(definition.maxEffects, `actions.${actionKey}.maxEffects`);
        }

        if (definition.pictureName !== undefined) {
          validatePictureName(definition.pictureName, `actions.${actionKey}.pictureName`);
        }

        if (definition.playerDateEffects !== undefined) {
          validateNumberMap(definition.playerDateEffects, `actions.${actionKey}.playerDateEffects`);
        }

        if (definition.firstCommonEventId !== undefined && !isPositiveInteger(definition.firstCommonEventId)) {
          throw new Error(`[LifeSim_Actions] invalid schema: actions.${actionKey}.firstCommonEventId must be positive integer`);
        }

        if (definition.enhancements !== undefined) {
          if (!Array.isArray(definition.enhancements)) {
            throw new Error(`[LifeSim_Actions] invalid schema: actions.${actionKey}.enhancements must be array`);
          }

          definition.enhancements.forEach((enhancement, index) => {
            validateActionEnhancement(enhancement, `actions.${actionKey}.enhancements[${index}]`);
          });
        }

        if (definition.hasSubActions) {
          if (!Array.isArray(definition.subActions)) {
            throw new Error(`[LifeSim_Actions] invalid schema: actions.${actionKey}.subActions must be array`);
          }

          definition.subActions.forEach((subAction, index) => {
            const label = `actions.${actionKey}.subActions[${index}]`;
            if (!subAction || typeof subAction !== "object" || Array.isArray(subAction)) {
              throw new Error(`[LifeSim_Actions] invalid schema: ${label} must be object`);
            }
            if (typeof subAction.key !== "string" || subAction.key.length === 0) {
              throw new Error(`[LifeSim_Actions] invalid schema: ${label}.key must be string`);
            }
            if (typeof subAction.name !== "string" || subAction.name.length === 0) {
              throw new Error(`[LifeSim_Actions] invalid schema: ${label}.name must be string`);
            }
            if (subAction.stamina !== undefined && (typeof subAction.stamina !== "number" || Number.isNaN(subAction.stamina))) {
              throw new Error(`[LifeSim_Actions] invalid schema: ${label}.stamina must be number`);
            }
            if (subAction.kaihenPt !== undefined && (typeof subAction.kaihenPt !== "number" || Number.isNaN(subAction.kaihenPt))) {
              throw new Error(`[LifeSim_Actions] invalid schema: ${label}.kaihenPt must be number`);
            }
            if (subAction.favorability !== undefined && (typeof subAction.favorability !== "number" || Number.isNaN(subAction.favorability))) {
              throw new Error(`[LifeSim_Actions] invalid schema: ${label}.favorability must be number`);
            }
            if (subAction.skill !== undefined && (typeof subAction.skill !== "number" || Number.isNaN(subAction.skill))) {
              throw new Error(`[LifeSim_Actions] invalid schema: ${label}.skill must be number`);
            }
            if (subAction.effects !== undefined) {
              validateNumberMap(subAction.effects, `${label}.effects`);
            }
            if (subAction.description !== undefined && typeof subAction.description !== "string") {
              throw new Error(`[LifeSim_Actions] invalid schema: ${label}.description must be string`);
            }
            if (subAction.pictureName !== undefined) {
              validatePictureName(subAction.pictureName, `${label}.pictureName`);
            }
            if (subAction.unlockKaihen !== undefined) {
              validateUnlockKaihen(subAction.unlockKaihen, `${label}.unlockKaihen`);
            }
            if (subAction.firstCommonEventId !== undefined && !isPositiveInteger(subAction.firstCommonEventId)) {
              throw new Error(`[LifeSim_Actions] invalid schema: ${label}.firstCommonEventId must be positive integer`);
            }
            if (subAction.playerDateEffects !== undefined) {
              validateNumberMap(subAction.playerDateEffects, `${label}.playerDateEffects`);
            }

            if (subAction.enhancements !== undefined) {
              if (!Array.isArray(subAction.enhancements)) {
                throw new Error(`[LifeSim_Actions] invalid schema: ${label}.enhancements must be array`);
              }

              subAction.enhancements.forEach((enhancement, enhancementIndex) => {
                validateSubActionEnhancement(
                  enhancement,
                  `${label}.enhancements[${enhancementIndex}]`
                );
              });
            }
          });
        }
      },
      "LifeSim_Actions",
      "actions"
    );
  }

  function normalizeActionEnhancement(enhancement, actionKey, index) {
    const pictureNames = toPictureNameList(enhancement.pictureName);
    return {
      ...enhancement,
      id: normalizeEnhancementId(enhancement.id, actionKey, index),
      conditionUnlockKaihen: toUnlockKaihenList(enhancement.conditionUnlockKaihen),
      conditionActionCountGte: isPositiveInteger(enhancement.conditionActionCountGte)
        ? enhancement.conditionActionCountGte
        : 0,
      cost: enhancement.cost !== undefined ? { ...enhancement.cost } : undefined,
      effects: enhancement.effects !== undefined ? { ...enhancement.effects } : undefined,
      maxEffects: enhancement.maxEffects !== undefined ? { ...enhancement.maxEffects } : undefined,
      playerDateEffects: enhancement.playerDateEffects !== undefined
        ? { ...enhancement.playerDateEffects }
        : undefined,
      pictureName: pictureNames[0] || "",
      pictureNames: pictureNames.slice(),
      firstCommonEventId: isPositiveInteger(enhancement.firstCommonEventId)
        ? enhancement.firstCommonEventId
        : 0,
      slots: Array.isArray(enhancement.slots) ? enhancement.slots.slice() : undefined,
    };
  }

  function normalizeSubActionEnhancement(enhancement, actionKey, subActionKey, index) {
    const pictureNames = toPictureNameList(enhancement.pictureName);
    return {
      ...enhancement,
      id: normalizeEnhancementId(enhancement.id, `${actionKey}_${subActionKey}`, index),
      conditionUnlockKaihen: toUnlockKaihenList(enhancement.conditionUnlockKaihen),
      conditionActionCountGte: isPositiveInteger(enhancement.conditionActionCountGte)
        ? enhancement.conditionActionCountGte
        : 0,
      conditionSubActionCountGte: isPositiveInteger(enhancement.conditionSubActionCountGte)
        ? enhancement.conditionSubActionCountGte
        : 0,
      effects: enhancement.effects !== undefined ? { ...enhancement.effects } : undefined,
      playerDateEffects: enhancement.playerDateEffects !== undefined
        ? { ...enhancement.playerDateEffects }
        : undefined,
      pictureName: pictureNames[0] || "",
      pictureNames: pictureNames.slice(),
      unlockKaihen: enhancement.unlockKaihen !== undefined
        ? toUnlockKaihenList(enhancement.unlockKaihen)
        : undefined,
      firstCommonEventId: isPositiveInteger(enhancement.firstCommonEventId)
        ? enhancement.firstCommonEventId
        : 0,
    };
  }

  function normalizeAction(definition, actionKey) {
    const costDefinition = definition.cost || {};
    const effectsDefinition = definition.effects || {};
    const maxEffectsDefinition = definition.maxEffects || {};
    const unlockKaihenDefinition = toUnlockKaihenList(definition.unlockKaihen);
    const pictureNames = toPictureNameList(definition.pictureName);
    const hasSubActions = !!definition.hasSubActions;
    const enhancements = Array.isArray(definition.enhancements)
      ? definition.enhancements.map((enhancement, index) => normalizeActionEnhancement(enhancement, actionKey, index))
      : [];

    return {
      name: definition.name,
      description: definition.description || "",
      unlockKaihen: unlockKaihenDefinition.slice(),
      costInfo: { ...costDefinition },
      effectsInfo: { ...effectsDefinition },
      maxEffectsInfo: { ...maxEffectsDefinition },
      playerDateEffects: definition.playerDateEffects ? { ...definition.playerDateEffects } : {},
      pictureName: pictureNames[0] || "",
      pictureNames: pictureNames.slice(),
      firstCommonEventId: isPositiveInteger(definition.firstCommonEventId)
        ? definition.firstCommonEventId
        : 0,
      isKaihenSelect: !!definition.isKaihenSelect,
      hasSubActions,
      subActions: hasSubActions
        ? (Array.isArray(definition.subActions)
          ? definition.subActions.map(subAction => {
            const subActionPictureNames = toPictureNameList(subAction.pictureName);
            return {
              ...subAction,
              pictureName: subActionPictureNames[0] || "",
              pictureNames: subActionPictureNames.slice(),
              unlockKaihen: toUnlockKaihenList(subAction.unlockKaihen),
              firstCommonEventId: isPositiveInteger(subAction.firstCommonEventId)
                ? subAction.firstCommonEventId
                : 0,
              playerDateEffects: subAction.playerDateEffects ? { ...subAction.playerDateEffects } : {},
              enhancements: Array.isArray(subAction.enhancements)
                ? subAction.enhancements.map((enhancement, index) => {
                  return normalizeSubActionEnhancement(
                    enhancement,
                    actionKey,
                    subAction.key,
                    index
                  );
                })
                : [],
            };
          })
          : [])
        : undefined,
      slots: Array.isArray(definition.slots) ? definition.slots : null,
      enhancements,
    };
  }

  // --------------------------------------------------
  // Actions
  // --------------------------------------------------
  const actionDefinitions = LifeSim.utils.loadJsonSync(ACTIONS_DATA_PATH, "LifeSim_Actions");
  validateActionDefinitions(actionDefinitions);
  const Actions = Object.fromEntries(
    Object.entries(actionDefinitions).map(([key, definition]) => {
      return [key, normalizeAction(definition, key)];
    })
  );

  const _knownUnlockedActions = new Set();
  const _newlyUnlockedActions = new Set();
  const _knownUnlockedSubActions = new Set();
  const _newlyUnlockedSubActions = new Set();
  const _activeActionVariantKeys = new Map();
  const _newlyEnhancedActions = new Set();
  const _activeSubActionVariantKeys = new Map();
  const _newlyEnhancedSubActions = new Set();
  const _executedActions = new Set();
  const _executedSubActions = new Set();
  const _actionExecutionCounts = new Map();
  const _subActionExecutionCounts = new Map();
  let _unlockTrackingInitialized = false;

  function _actionExecutionStateKey(actionKey, variantId) {
    return `${actionKey}::${variantId || "base"}`;
  }

  function _subActionExecutionStateKey(actionKey, subActionKey, variantId) {
    return `${actionKey}::${subActionKey}::${variantId || "base"}`;
  }

  function _subActionCompositeKey(actionKey, subActionKey) {
    return `${actionKey}::${subActionKey}`;
  }

  function _getActionExecutionCount(actionKey) {
    return Number(_actionExecutionCounts.get(actionKey) || 0);
  }

  function _getSubActionExecutionCount(actionKey, subActionKey) {
    return Number(_subActionExecutionCounts.get(_subActionCompositeKey(actionKey, subActionKey)) || 0);
  }

  function _meetsActionEnhancementConditions(actionKey, enhancement) {
    if (!enhancement) return true;
    if (!isKaihenUnlocked(enhancement.conditionUnlockKaihen)) return false;
    if (isPositiveInteger(enhancement.conditionActionCountGte)
      && _getActionExecutionCount(actionKey) < enhancement.conditionActionCountGte) {
      return false;
    }
    return true;
  }

  function _meetsSubActionEnhancementConditions(actionKey, subActionKey, enhancement) {
    if (!enhancement) return true;
    if (!isKaihenUnlocked(enhancement.conditionUnlockKaihen)) return false;
    if (isPositiveInteger(enhancement.conditionActionCountGte)
      && _getActionExecutionCount(actionKey) < enhancement.conditionActionCountGte) {
      return false;
    }
    if (isPositiveInteger(enhancement.conditionSubActionCountGte)
      && _getSubActionExecutionCount(actionKey, subActionKey) < enhancement.conditionSubActionCountGte) {
      return false;
    }
    return true;
  }

  function _pickActiveEnhancement(enhancements, isAvailable) {
    if (!Array.isArray(enhancements) || enhancements.length === 0) {
      return null;
    }

    let active = null;
    enhancements.forEach(enhancement => {
      if (isAvailable(enhancement)) {
        active = enhancement;
      }
    });
    return active;
  }

  function _applyActionEnhancement(baseAction, enhancement) {
    const merged = {
      ...baseAction,
      costInfo: { ...(baseAction.costInfo || {}) },
      effectsInfo: { ...(baseAction.effectsInfo || {}) },
      maxEffectsInfo: { ...(baseAction.maxEffectsInfo || {}) },
      playerDateEffects: { ...(baseAction.playerDateEffects || {}) },
      pictureNames: Array.isArray(baseAction.pictureNames) ? baseAction.pictureNames.slice() : [],
      slots: Array.isArray(baseAction.slots) ? baseAction.slots.slice() : baseAction.slots,
      enhancements: Array.isArray(baseAction.enhancements) ? baseAction.enhancements.slice() : [],
    };

    if (!enhancement) {
      merged.executionVariantId = "base";
      return merged;
    }

    if (enhancement.name !== undefined) merged.name = enhancement.name;
    if (enhancement.description !== undefined) merged.description = enhancement.description;
    if (enhancement.isKaihenSelect !== undefined) merged.isKaihenSelect = !!enhancement.isKaihenSelect;
    if (enhancement.slots !== undefined) {
      merged.slots = Array.isArray(enhancement.slots) ? enhancement.slots.slice() : merged.slots;
    }
    if (enhancement.cost !== undefined) merged.costInfo = { ...enhancement.cost };
    if (enhancement.effects !== undefined) merged.effectsInfo = { ...enhancement.effects };
    if (enhancement.maxEffects !== undefined) merged.maxEffectsInfo = { ...enhancement.maxEffects };
    if (enhancement.playerDateEffects !== undefined) {
      merged.playerDateEffects = { ...enhancement.playerDateEffects };
    }
    if (enhancement.pictureName !== undefined || enhancement.pictureNames !== undefined) {
      const names = Array.isArray(enhancement.pictureNames)
        ? enhancement.pictureNames.slice()
        : toPictureNameList(enhancement.pictureName);
      merged.pictureNames = names;
      merged.pictureName = names[0] || "";
    }
    if (enhancement.firstCommonEventId !== undefined) {
      merged.firstCommonEventId = isPositiveInteger(enhancement.firstCommonEventId)
        ? enhancement.firstCommonEventId
        : 0;
    }

    merged.executionVariantId = enhancement.id;
    return merged;
  }

  function _applySubActionEnhancement(baseSubAction, enhancement) {
    const merged = {
      ...baseSubAction,
      effects: baseSubAction.effects ? { ...baseSubAction.effects } : undefined,
      playerDateEffects: baseSubAction.playerDateEffects
        ? { ...baseSubAction.playerDateEffects }
        : {},
      pictureNames: Array.isArray(baseSubAction.pictureNames)
        ? baseSubAction.pictureNames.slice()
        : [],
      unlockKaihen: Array.isArray(baseSubAction.unlockKaihen)
        ? baseSubAction.unlockKaihen.slice()
        : [],
      enhancements: Array.isArray(baseSubAction.enhancements)
        ? baseSubAction.enhancements.slice()
        : [],
    };

    if (!enhancement) {
      merged.executionVariantId = "base";
      return merged;
    }

    if (enhancement.name !== undefined) merged.name = enhancement.name;
    if (enhancement.description !== undefined) merged.description = enhancement.description;
    if (enhancement.stamina !== undefined) merged.stamina = enhancement.stamina;
    if (enhancement.kaihenPt !== undefined) merged.kaihenPt = enhancement.kaihenPt;
    if (enhancement.favorability !== undefined) merged.favorability = enhancement.favorability;
    if (enhancement.skill !== undefined) merged.skill = enhancement.skill;
    if (enhancement.effects !== undefined) merged.effects = { ...enhancement.effects };
    if (enhancement.playerDateEffects !== undefined) {
      merged.playerDateEffects = { ...enhancement.playerDateEffects };
    }
    if (enhancement.unlockKaihen !== undefined) {
      merged.unlockKaihen = toUnlockKaihenList(enhancement.unlockKaihen);
    }
    if (enhancement.pictureName !== undefined || enhancement.pictureNames !== undefined) {
      const names = Array.isArray(enhancement.pictureNames)
        ? enhancement.pictureNames.slice()
        : toPictureNameList(enhancement.pictureName);
      merged.pictureNames = names;
      merged.pictureName = names[0] || "";
    }
    if (enhancement.firstCommonEventId !== undefined) {
      merged.firstCommonEventId = isPositiveInteger(enhancement.firstCommonEventId)
        ? enhancement.firstCommonEventId
        : 0;
    }

    merged.executionVariantId = enhancement.id;
    return merged;
  }

  function _decorateRuntimeAction(actionData) {
    return {
      ...actionData,
      condition() {
        return isKaihenUnlocked(actionData.unlockKaihen);
      },
      cost() {
        return { ...(actionData.costInfo || {}) };
      },
      effect() {
        if (actionData.effectsInfo && Object.keys(actionData.effectsInfo).length > 0) {
          Stats.apply({ ...actionData.effectsInfo });
        }

        if (actionData.maxEffectsInfo && Object.keys(actionData.maxEffectsInfo).length > 0) {
          Object.entries(actionData.maxEffectsInfo).forEach(([key, deltaMax]) => {
            Stats.addMax(key, deltaMax);
          });
        }

        if (actionData.playerDateEffects && Object.keys(actionData.playerDateEffects).length > 0) {
          applyPlayerDateEffects(actionData.playerDateEffects);
        }
      },
    };
  }

  function _resolveRuntimeSubAction(actionKey, baseSubAction) {
    const enhancement = _pickActiveEnhancement(
      baseSubAction.enhancements,
      item => _meetsSubActionEnhancementConditions(actionKey, baseSubAction.key, item)
    );
    const resolved = _applySubActionEnhancement(baseSubAction, enhancement);
    resolved.executionStateKey = _subActionExecutionStateKey(
      actionKey,
      resolved.key,
      resolved.executionVariantId
    );
    return resolved;
  }

  function _resolveRuntimeAction(actionKey) {
    const baseAction = Actions[actionKey];
    if (!baseAction) return null;

    const enhancement = _pickActiveEnhancement(
      baseAction.enhancements,
      item => _meetsActionEnhancementConditions(actionKey, item)
    );
    const resolved = _applyActionEnhancement(baseAction, enhancement);

    resolved.subActions = resolved.hasSubActions && Array.isArray(baseAction.subActions)
      ? baseAction.subActions.map(subAction => _resolveRuntimeSubAction(actionKey, subAction))
      : undefined;

    resolved.executionStateKey = _actionExecutionStateKey(actionKey, resolved.executionVariantId);
    return _decorateRuntimeAction(resolved);
  }

  function _toFiniteNumberOrZero(value) {
    const num = Number(value);
    return Number.isFinite(num) ? num : 0;
  }

  function _getActionStatGain(actionData, statKey, enhancement) {
    if (!actionData || !actionData.effectsInfo || typeof actionData.effectsInfo !== "object") {
      return 0;
    }
    if (enhancement && enhancement.effects && typeof enhancement.effects === "object") {
      return _toFiniteNumberOrZero(enhancement.effects[statKey]);
    }
    return _toFiniteNumberOrZero(actionData.effectsInfo[statKey]);
  }

  function _getSubActionStatGain(subAction, statKey, enhancement) {
    if (!subAction || typeof subAction !== "object") {
      return 0;
    }

    let total = 0;
    if (enhancement) {
      if (statKey === "kaihenPt") {
        total += _toFiniteNumberOrZero(enhancement.kaihenPt);
      } else if (statKey === "favorability") {
        total += _toFiniteNumberOrZero(enhancement.favorability);
      }

      if (enhancement.effects && typeof enhancement.effects === "object") {
        total += _toFiniteNumberOrZero(enhancement.effects[statKey]);
      }
      return total;
    }

    if (statKey === "kaihenPt") {
      total += _toFiniteNumberOrZero(subAction.kaihenPt);
    } else if (statKey === "favorability") {
      total += _toFiniteNumberOrZero(subAction.favorability);
    }

    if (subAction.effects && typeof subAction.effects === "object") {
      total += _toFiniteNumberOrZero(subAction.effects[statKey]);
    }

    return total;
  }

  function _findActionEnhancement(actionKey, enhancementId) {
    const action = Actions[actionKey];
    if (!action || !Array.isArray(action.enhancements)) {
      return null;
    }
    return action.enhancements.find(item => item && item.id === enhancementId) || null;
  }

  function _findSubActionEnhancement(actionKey, subActionKey, enhancementId) {
    const action = Actions[actionKey];
    if (!action || !Array.isArray(action.subActions)) {
      return null;
    }
    const subAction = action.subActions.find(item => item && item.key === subActionKey) || null;
    if (!subAction || !Array.isArray(subAction.enhancements)) {
      return null;
    }
    return subAction.enhancements.find(item => item && item.id === enhancementId) || null;
  }

  function _findRuntimeSubAction(actionKey, subActionKey) {
    const action = _resolveRuntimeAction(actionKey);
    if (!action || !action.hasSubActions || !Array.isArray(action.subActions)) {
      return null;
    }
    return action.subActions.find(subAction => subAction.key === subActionKey) || null;
  }

  function _hasAnyNewSubAction(actionKey) {
    const prefix = `${actionKey}::`;
    for (const compositeKey of _newlyUnlockedSubActions) {
      if (compositeKey.startsWith(prefix)) return true;
    }
    for (const compositeKey of _newlyEnhancedSubActions) {
      if (compositeKey.startsWith(prefix)) return true;
    }
    return false;
  }

  function _markActionExecuted(key, executionKeyOverride) {
    const executionKey = executionKeyOverride || (_resolveRuntimeAction(key) || {}).executionStateKey;
    if (!executionKey || _executedActions.has(executionKey)) return false;
    _executedActions.add(executionKey);
    return true;
  }

  function _markSubActionExecuted(actionKey, subActionKey, executionKeyOverride) {
    let executionKey = executionKeyOverride;
    if (!executionKey) {
      const action = _resolveRuntimeAction(actionKey);
      if (!action || !action.hasSubActions || !Array.isArray(action.subActions)) {
        return false;
      }
      const subAction = action.subActions.find(sa => sa.key === subActionKey);
      if (!subAction) return false;
      executionKey = subAction.executionStateKey;
    }

    if (!executionKey || _executedSubActions.has(executionKey)) return false;
    _executedSubActions.add(executionKey);
    return true;
  }

  function _recordActionExecutionCount(actionKey) {
    _actionExecutionCounts.set(actionKey, _getActionExecutionCount(actionKey) + 1);
  }

  function _recordSubActionExecutionCount(actionKey, subActionKey) {
    const compositeKey = _subActionCompositeKey(actionKey, subActionKey);
    _subActionExecutionCounts.set(compositeKey, _getSubActionExecutionCount(actionKey, subActionKey) + 1);
  }

  function _refreshUnlockStates() {
    const markAsNew = _unlockTrackingInitialized;

    Object.keys(Actions).forEach(actionKey => {
      const action = _resolveRuntimeAction(actionKey);
      const actionUnlocked = !!(action && action.condition());

      if (actionUnlocked) {
        const currentVariantKey = action.executionStateKey || _actionExecutionStateKey(actionKey, "base");
        const previousVariantKey = _activeActionVariantKeys.get(actionKey);
        _activeActionVariantKeys.set(actionKey, currentVariantKey);
        if (markAsNew && previousVariantKey && previousVariantKey !== currentVariantKey) {
          _newlyEnhancedActions.add(actionKey);
        }

        if (!_knownUnlockedActions.has(actionKey)) {
          _knownUnlockedActions.add(actionKey);
          if (markAsNew) {
            _newlyUnlockedActions.add(actionKey);
          }
        }
      } else {
        _activeActionVariantKeys.delete(actionKey);
        _newlyEnhancedActions.delete(actionKey);
        _knownUnlockedActions.delete(actionKey);
        _newlyUnlockedActions.delete(actionKey);
      }

      if (!action || !action.hasSubActions || !Array.isArray(action.subActions)) return;

      action.subActions.forEach(subAction => {
        const subActionKey = _subActionCompositeKey(actionKey, subAction.key);
        const subActionUnlocked = isKaihenUnlocked(subAction.unlockKaihen);

        if (subActionUnlocked) {
          const currentVariantKey = subAction.executionStateKey
            || _subActionExecutionStateKey(actionKey, subAction.key, "base");
          const previousVariantKey = _activeSubActionVariantKeys.get(subActionKey);
          _activeSubActionVariantKeys.set(subActionKey, currentVariantKey);
          if (markAsNew && previousVariantKey && previousVariantKey !== currentVariantKey) {
            _newlyEnhancedSubActions.add(subActionKey);
          }

          if (!_knownUnlockedSubActions.has(subActionKey)) {
            _knownUnlockedSubActions.add(subActionKey);
            if (markAsNew) {
              _newlyUnlockedSubActions.add(subActionKey);
            }
          }
        } else {
          _activeSubActionVariantKeys.delete(subActionKey);
          _newlyEnhancedSubActions.delete(subActionKey);
          _knownUnlockedSubActions.delete(subActionKey);
          _newlyUnlockedSubActions.delete(subActionKey);
        }
      });
    });

    _unlockTrackingInitialized = true;
  }

  // --------------------------------------------------
  // API
  // --------------------------------------------------
  const API = {

    /**
     * 行動一覧取得（時間帯フィルタ）
     */
    listAvailable() {
      _refreshUnlockStates();
      const slot = Time.getSlot();
      return Object.keys(Actions)
        .map(key => [key, _resolveRuntimeAction(key)])
        .filter(([_, action]) => {
          if (!action) return false;
          return !action.slots || action.slots.includes(slot);
        })
        .map(([key, action]) => {
          const unlocked = action.condition();
          const canPay = Stats.canPay(action.cost());
          return {
            key,
            action,
            unlocked,
            canPay,
            canSelect: unlocked && canPay,
            isNew: _newlyUnlockedActions.has(key)
              || _newlyEnhancedActions.has(key)
              || (action.hasSubActions && _hasAnyNewSubAction(key)),
          };
        });
    },

    isActionUnlocked(key) {
      _refreshUnlockStates();
      const action = _resolveRuntimeAction(key);
      if (!action) return false;
      return action.condition();
    },

    isActionNew(key) {
      _refreshUnlockStates();
      const action = _resolveRuntimeAction(key);
      if (!action) return false;
      return _newlyUnlockedActions.has(key)
        || _newlyEnhancedActions.has(key)
        || (action.hasSubActions && _hasAnyNewSubAction(key));
    },

    markActionSeen(key) {
      const removedUnlocked = _newlyUnlockedActions.delete(key);
      const removedEnhanced = _newlyEnhancedActions.delete(key);
      return removedUnlocked || removedEnhanced;
    },

    isSubActionUnlocked(actionKey, subActionKey) {
      _refreshUnlockStates();
      const action = _resolveRuntimeAction(actionKey);
      if (!action || !action.hasSubActions || !Array.isArray(action.subActions)) {
        return false;
      }
      const subAction = action.subActions.find(sa => sa.key === subActionKey);
      if (!subAction) return false;
      return isKaihenUnlocked(subAction.unlockKaihen);
    },

    isSubActionNew(actionKey, subActionKey) {
      _refreshUnlockStates();
      const compositeKey = _subActionCompositeKey(actionKey, subActionKey);
      return _newlyUnlockedSubActions.has(compositeKey)
        || _newlyEnhancedSubActions.has(compositeKey);
    },

    markSubActionSeen(actionKey, subActionKey) {
      const compositeKey = _subActionCompositeKey(actionKey, subActionKey);
      const removedUnlocked = _newlyUnlockedSubActions.delete(compositeKey);
      const removedEnhanced = _newlyEnhancedSubActions.delete(compositeKey);
      return removedUnlocked || removedEnhanced;
    },

    /**
     * 行動取得
     */
    get(key) {
      return _resolveRuntimeAction(key);
    },

    getActionFirstCommonEventId(key) {
      const action = _resolveRuntimeAction(key);
      if (!action) return 0;
      if (_executedActions.has(action.executionStateKey)) {
        return 0;
      }
      if (action.executionVariantId === "base" && _executedActions.has(key)) {
        return 0;
      }
      return Number(action.firstCommonEventId || 0);
    },

    getSubActionFirstCommonEventId(actionKey, subActionKey) {
      const action = _resolveRuntimeAction(actionKey);
      if (!action || !action.hasSubActions || !Array.isArray(action.subActions)) {
        return 0;
      }

      const subAction = action.subActions.find(sa => sa.key === subActionKey);
      if (!subAction) return 0;
      const legacyCompositeKey = _subActionCompositeKey(actionKey, subActionKey);
      if (_executedSubActions.has(subAction.executionStateKey)) {
        return 0;
      }
      if (subAction.executionVariantId === "base" && _executedSubActions.has(legacyCompositeKey)) {
        return 0;
      }
      return Number(subAction.firstCommonEventId || 0);
    },

    makeSaveContents() {
      return {
        knownUnlockedActions: Array.from(_knownUnlockedActions),
        newlyUnlockedActions: Array.from(_newlyUnlockedActions),
        knownUnlockedSubActions: Array.from(_knownUnlockedSubActions),
        newlyUnlockedSubActions: Array.from(_newlyUnlockedSubActions),
        activeActionVariantKeys: Array.from(_activeActionVariantKeys.entries()),
        newlyEnhancedActions: Array.from(_newlyEnhancedActions),
        activeSubActionVariantKeys: Array.from(_activeSubActionVariantKeys.entries()),
        newlyEnhancedSubActions: Array.from(_newlyEnhancedSubActions),
        unlockTrackingInitialized: !!_unlockTrackingInitialized,
        executedActions: Array.from(_executedActions),
        executedSubActions: Array.from(_executedSubActions),
        actionExecutionCounts: Array.from(_actionExecutionCounts.entries()),
        subActionExecutionCounts: Array.from(_subActionExecutionCounts.entries()),
      };
    },

    extractSaveContents(contents) {
      _knownUnlockedActions.clear();
      _newlyUnlockedActions.clear();
      _knownUnlockedSubActions.clear();
      _newlyUnlockedSubActions.clear();
      _activeActionVariantKeys.clear();
      _newlyEnhancedActions.clear();
      _activeSubActionVariantKeys.clear();
      _newlyEnhancedSubActions.clear();
      _executedActions.clear();
      _executedSubActions.clear();
      _actionExecutionCounts.clear();
      _subActionExecutionCounts.clear();
      _unlockTrackingInitialized = false;

      if (!contents || typeof contents !== "object") {
        return;
      }

      if (Array.isArray(contents.knownUnlockedActions)) {
        contents.knownUnlockedActions.forEach(key => {
          if (typeof key === "string" && key.length > 0) {
            _knownUnlockedActions.add(key);
          }
        });
      }

      if (Array.isArray(contents.newlyUnlockedActions)) {
        contents.newlyUnlockedActions.forEach(key => {
          if (typeof key === "string" && key.length > 0) {
            _newlyUnlockedActions.add(key);
          }
        });
      }

      if (Array.isArray(contents.knownUnlockedSubActions)) {
        contents.knownUnlockedSubActions.forEach(key => {
          if (typeof key === "string" && key.length > 0) {
            _knownUnlockedSubActions.add(key);
          }
        });
      }

      if (Array.isArray(contents.newlyUnlockedSubActions)) {
        contents.newlyUnlockedSubActions.forEach(key => {
          if (typeof key === "string" && key.length > 0) {
            _newlyUnlockedSubActions.add(key);
          }
        });
      }

      if (Array.isArray(contents.activeActionVariantKeys)) {
        contents.activeActionVariantKeys.forEach(item => {
          if (!Array.isArray(item) || item.length !== 2) return;
          const [actionKey, variantKey] = item;
          if (typeof actionKey !== "string" || actionKey.length === 0) return;
          if (typeof variantKey !== "string" || variantKey.length === 0) return;
          _activeActionVariantKeys.set(actionKey, variantKey);
        });
      }

      if (Array.isArray(contents.newlyEnhancedActions)) {
        contents.newlyEnhancedActions.forEach(key => {
          if (typeof key === "string" && key.length > 0) {
            _newlyEnhancedActions.add(key);
          }
        });
      }

      if (Array.isArray(contents.activeSubActionVariantKeys)) {
        contents.activeSubActionVariantKeys.forEach(item => {
          if (!Array.isArray(item) || item.length !== 2) return;
          const [subActionKey, variantKey] = item;
          if (typeof subActionKey !== "string" || subActionKey.length === 0) return;
          if (typeof variantKey !== "string" || variantKey.length === 0) return;
          _activeSubActionVariantKeys.set(subActionKey, variantKey);
        });
      }

      if (Array.isArray(contents.newlyEnhancedSubActions)) {
        contents.newlyEnhancedSubActions.forEach(key => {
          if (typeof key === "string" && key.length > 0) {
            _newlyEnhancedSubActions.add(key);
          }
        });
      }

      _unlockTrackingInitialized = !!contents.unlockTrackingInitialized;

      if (Array.isArray(contents.executedActions)) {
        contents.executedActions.forEach(key => {
          if (typeof key === "string" && key.length > 0) {
            _executedActions.add(key);
          }
        });
      }

      if (Array.isArray(contents.executedSubActions)) {
        contents.executedSubActions.forEach(compositeKey => {
          if (typeof compositeKey === "string" && compositeKey.length > 0) {
            _executedSubActions.add(compositeKey);
          }
        });
      }

      if (Array.isArray(contents.actionExecutionCounts)) {
        contents.actionExecutionCounts.forEach(item => {
          if (!Array.isArray(item) || item.length !== 2) return;
          const [key, count] = item;
          if (typeof key !== "string" || key.length === 0) return;
          const num = Number(count);
          if (!Number.isFinite(num) || num < 0) return;
          _actionExecutionCounts.set(key, Math.floor(num));
        });
      }

      if (Array.isArray(contents.subActionExecutionCounts)) {
        contents.subActionExecutionCounts.forEach(item => {
          if (!Array.isArray(item) || item.length !== 2) return;
          const [key, count] = item;
          if (typeof key !== "string" || key.length === 0) return;
          const num = Number(count);
          if (!Number.isFinite(num) || num < 0) return;
          _subActionExecutionCounts.set(key, Math.floor(num));
        });
      }
    },

    resetExecutionHistory() {
      _knownUnlockedActions.clear();
      _newlyUnlockedActions.clear();
      _knownUnlockedSubActions.clear();
      _newlyUnlockedSubActions.clear();
      _activeActionVariantKeys.clear();
      _newlyEnhancedActions.clear();
      _activeSubActionVariantKeys.clear();
      _newlyEnhancedSubActions.clear();
      _executedActions.clear();
      _executedSubActions.clear();
      _actionExecutionCounts.clear();
      _subActionExecutionCounts.clear();
      _unlockTrackingInitialized = false;
    },

    getActionExecutionCount(key) {
      return _getActionExecutionCount(key);
    },

    getSubActionExecutionCount(actionKey, subActionKey) {
      return _getSubActionExecutionCount(actionKey, subActionKey);
    },

    getActionKaihenPtGain(actionKey, enhancementId) {
      if (enhancementId) {
        return _getActionStatGain(_resolveRuntimeAction(actionKey), "kaihenPt", _findActionEnhancement(actionKey, enhancementId));
      }
      return _getActionStatGain(_resolveRuntimeAction(actionKey), "kaihenPt");
    },

    getActionFavorabilityGain(actionKey, enhancementId) {
      if (enhancementId) {
        return _getActionStatGain(_resolveRuntimeAction(actionKey), "favorability", _findActionEnhancement(actionKey, enhancementId));
      }
      return _getActionStatGain(_resolveRuntimeAction(actionKey), "favorability");
    },

    getSubActionKaihenPtGain(actionKey, subActionKey, enhancementId) {
      if (enhancementId) {
        return _getSubActionStatGain(_findRuntimeSubAction(actionKey, subActionKey), "kaihenPt", _findSubActionEnhancement(actionKey, subActionKey, enhancementId));
      }
      return _getSubActionStatGain(_findRuntimeSubAction(actionKey, subActionKey), "kaihenPt");
    },

    getSubActionFavorabilityGain(actionKey, subActionKey, enhancementId) {
      if (enhancementId) {
        return _getSubActionStatGain(_findRuntimeSubAction(actionKey, subActionKey), "favorability", _findSubActionEnhancement(actionKey, subActionKey, enhancementId));
      }
      return _getSubActionStatGain(_findRuntimeSubAction(actionKey, subActionKey), "favorability");
    },

    /**
     * 行動実行
     */
    execute(key) {
      const action = _resolveRuntimeAction(key);
      if (!action) {
        throw new Error(`[LifeSim_Actions] Unknown action: ${key}`);
      }

      if (!action.condition()) {
        LifeSim.utils.log("Action condition failed:", key);
        return false;
      }

      const cost = action.cost();
      if (!Stats.canPay(cost)) {
        LifeSim.utils.log("Not enough resources:", key);
        return false;
      }

      // 支払い
      Stats.apply(
        Object.fromEntries(
          Object.entries(cost).map(([k, v]) => [k, -v])
        )
      );

      // 効果
      action.effect();

      const executedKey = action.executionStateKey;
      _recordActionExecutionCount(key);
      _markActionExecuted(key, executedKey);

      // UI更新
      LifeSim.ui.emit("statsChanged");

      LifeSim.utils.log("Action executed:", key);
      return true;
    },

    /**
     * サブアクション実行
     */
    executeSubAction(actionKey, subActionKey) {
      const action = _resolveRuntimeAction(actionKey);
      if (!action || !action.hasSubActions) {
        throw new Error(`[LifeSim_Actions] Invalid subAction: ${actionKey}`);
      }

      const subAction = action.subActions.find(sa => sa.key === subActionKey);
      if (!subAction) {
        throw new Error(`[LifeSim_Actions] Unknown subAction: ${subActionKey}`);
      }

      if (!isKaihenUnlocked(subAction.unlockKaihen)) {
        LifeSim.utils.log("SubAction is locked:", subActionKey);
        return false;
      }

      // コスト計算（サブアクションのスタミナをチェック）
      const cost = { stamina: subAction.stamina };
      if (!Stats.canPay(cost)) {
        LifeSim.utils.log("Not enough stamina:", subActionKey);
        return false;
      }

      // 効果適用
      const effects = {
        stamina: -subAction.stamina,
      };

      const appendEffect = (key, value) => {
        if (value === undefined || value === null) return;
        const num = Number(value);
        if (!Number.isFinite(num) || num === 0) return;
        effects[key] = (effects[key] || 0) + num;
      };

      appendEffect("kaihenPt", subAction.kaihenPt);
      appendEffect("favorability", subAction.favorability);
      appendEffect("skill", subAction.skill);

      if (subAction.effects && typeof subAction.effects === "object") {
        Object.entries(subAction.effects).forEach(([key, value]) => {
          appendEffect(key, value);
        });
      }

      Stats.apply(effects);

      // playerDateEffects の適用
      applyPlayerDateEffects(subAction.playerDateEffects);

      const executedSubActionKey = subAction.executionStateKey;
      _recordActionExecutionCount(actionKey);
      _recordSubActionExecutionCount(actionKey, subActionKey);
      _markSubActionExecuted(actionKey, subActionKey, executedSubActionKey);

      // UI更新
      LifeSim.ui.emit("statsChanged");

      LifeSim.utils.log("SubAction executed:", subActionKey);
      return true;
    },
  };

  // --------------------------------------------------
  // Register
  // --------------------------------------------------
  LifeSim.register("Actions", API);

  PluginManager.registerCommand(pluginName, "GetActionKaihenPtGain", args => {
    const actionId = String(args.ActionId || "").trim();
    const subActionId = String(args.SubActionId || "").trim();
    const enhancementId = String(args.EnhancementId || "").trim();
    const variableId = Number(args.VariableID) || 1;
    const value = subActionId
      ? API.getSubActionKaihenPtGain(actionId, subActionId, enhancementId)
      : API.getActionKaihenPtGain(actionId, enhancementId);
    $gameVariables.setValue(variableId, value);
  });

  PluginManager.registerCommand(pluginName, "GetActionFavorabilityGain", args => {
    const actionId = String(args.ActionId || "").trim();
    const subActionId = String(args.SubActionId || "").trim();
    const enhancementId = String(args.EnhancementId || "").trim();
    const variableId = Number(args.VariableID) || 1;
    const value = subActionId
      ? API.getSubActionFavorabilityGain(actionId, subActionId, enhancementId)
      : API.getActionFavorabilityGain(actionId, enhancementId);
    $gameVariables.setValue(variableId, value);
  });

  const _DataManager_makeSaveContents = DataManager.makeSaveContents;
  DataManager.makeSaveContents = function() {
    const contents = _DataManager_makeSaveContents.call(this);
    contents.lifesimActions = API.makeSaveContents();
    return contents;
  };

  const _DataManager_extractSaveContents = DataManager.extractSaveContents;
  DataManager.extractSaveContents = function(contents) {
    _DataManager_extractSaveContents.call(this, contents);
    API.extractSaveContents(contents ? contents.lifesimActions : null);
  };

  const _DataManager_setupNewGame = DataManager.setupNewGame;
  DataManager.setupNewGame = function() {
    _DataManager_setupNewGame.call(this);
    API.resetExecutionHistory();
  };

})();

