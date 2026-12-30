(function initSaveEnvelope(root) {
  'use strict';
  const SCHEMA_VERSION = 1;
  const TRACKED_KEYS = new Set([
    'survivorPrototypeDiamonds', 'survivorPrototypeMaterials', 'funworldCharacterUnlocksV1',
    'funworldMaodieGodDefeatedV1', 'survivorPrototypePauseSettings',
    'survivorPrototypeMobileControlSettings', 'survivorPrototypeEndlessMode', 'funworldHighestWaveV1',
    'funworldTutorialProgressV1',
  ]);

  function stableStringify(value) {
    if (value === null || typeof value !== 'object') return JSON.stringify(value);
    if (Array.isArray(value)) return `[${value.map(stableStringify).join(',')}]`;
    return `{${Object.keys(value).sort().map(key => `${JSON.stringify(key)}:${stableStringify(value[key])}`).join(',')}}`;
  }
  function checksum(payload) {
    const input = stableStringify(payload);
    let hash = 2166136261;
    for (let index = 0; index < input.length; index += 1) {
      hash ^= input.charCodeAt(index);
      hash = Math.imul(hash, 16777619);
    }
    return `fnv1a-${(hash >>> 0).toString(16).padStart(8, '0')}`;
  }

  function readJson(storage, key, fallback) {
    try { const value = JSON.parse(storage.getItem(key) || 'null'); return value ?? fallback; } catch { return fallback; }
  }

  function fromLegacy(storage = root.localStorage) {
    const payload = {
      diamonds: Math.max(0, Math.floor(Number(storage.getItem('survivorPrototypeDiamonds')) || 0)),
      materials: Math.max(0, Math.floor(Number(storage.getItem('survivorPrototypeMaterials')) || 0)),
      unlockedCharacters: readJson(storage, 'funworldCharacterUnlocksV1', []).map(String),
      defeatedFinalBoss: storage.getItem('funworldMaodieGodDefeatedV1') === '1',
      highestWave: Math.max(0, Math.floor(Number(storage.getItem('funworldHighestWaveV1')) || 0)),
      tutorialProgress: readJson(storage, 'funworldTutorialProgressV1', { version: 1, localCompleted: false, accounts: {} }),
      settings: {
        pause: readJson(storage, 'survivorPrototypePauseSettings', {}),
        mobileControls: readJson(storage, 'survivorPrototypeMobileControlSettings', {}),
        endlessMode: storage.getItem('survivorPrototypeEndlessMode') === '1',
      },
    };
    return { schemaVersion: SCHEMA_VERSION, revision: 0, updatedAt: new Date().toISOString(), checksum: checksum(payload), payload };
  }

  function validate(envelope) {
    if (!envelope || envelope.schemaVersion !== SCHEMA_VERSION || !envelope.payload) return false;
    return envelope.checksum === checksum(envelope.payload);
  }

  function applyToLegacy(envelope, storage = root.localStorage) {
    if (!validate(envelope)) return false;
    const payload = envelope.payload;
    storage.setItem('survivorPrototypeDiamonds', String(Math.max(0, payload.diamonds || 0)));
    storage.setItem('survivorPrototypeMaterials', String(Math.max(0, payload.materials || 0)));
    storage.setItem('funworldCharacterUnlocksV1', JSON.stringify(payload.unlockedCharacters || []));
    storage.setItem('funworldMaodieGodDefeatedV1', payload.defeatedFinalBoss ? '1' : '0');
    storage.setItem('funworldHighestWaveV1', String(Math.max(0, payload.highestWave || 0)));
    if (payload.tutorialProgress) storage.setItem('funworldTutorialProgressV1', JSON.stringify(payload.tutorialProgress));
    if (payload.settings?.pause) storage.setItem('survivorPrototypePauseSettings', JSON.stringify(payload.settings.pause));
    if (payload.settings?.mobileControls) storage.setItem('survivorPrototypeMobileControlSettings', JSON.stringify(payload.settings.mobileControls));
    storage.setItem('survivorPrototypeEndlessMode', payload.settings?.endlessMode ? '1' : '0');
    return true;
  }

  function next(storage, previous) {
    const envelope = fromLegacy(storage);
    envelope.revision = Math.max(0, Number(previous?.revision) || 0) + 1;
    envelope.checksum = checksum(envelope.payload);
    return envelope;
  }

  root.QSDSave = { SCHEMA_VERSION, TRACKED_KEYS, checksum, fromLegacy, validate, applyToLegacy, next };
})(window);
