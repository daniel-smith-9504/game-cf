(function initAchievementRuntime(root) {
  'use strict';
  const listeners = new Map();
  const unlocked = new Set();
  let adapter = null;
  const catalog = {
    FIRST_BLOOD: { event: 'enemy:defeated', test: data => Number(data?.kills) >= 1 },
    REACH_WAVE_5: { event: 'wave:started', test: data => Number(data?.wave) >= 5 },
    REACH_WAVE_10: { event: 'wave:started', test: data => Number(data?.wave) >= 10 },
    REACH_WAVE_20: { event: 'wave:started', test: data => Number(data?.wave) >= 20 },
    CLEAR_WAVE_30: { event: 'run:finished', test: data => Boolean(data?.cleared) },
    FIRST_CHARACTER_UNLOCK: { event: 'character:unlocked', test: data => Number(data?.total) >= 1 },
    // The developer character is derived from the regular roster and is not
    // counted by getUnlockedCharacterCountWithoutDeveloper().
    ALL_CHARACTERS: { event: 'character:unlocked', test: data => Number(data?.total) >= 14 },
    CARD_MASTERED: { event: 'card:mastered', test: () => true },
  };

  function on(name, listener) {
    const bucket = listeners.get(name) || new Set();
    bucket.add(listener); listeners.set(name, bucket);
    return () => bucket.delete(listener);
  }
  async function unlock(id) {
    if (unlocked.has(id)) return false;
    const succeeded = await adapter?.achievements?.unlock?.(id);
    if (succeeded === false) return false;
    unlocked.add(id);
    try { localStorage.setItem('funworldAchievementsV1', JSON.stringify([...unlocked])); } catch {}
    return true;
  }
  function emit(name, detail = {}) {
    for (const listener of listeners.get(name) || []) listener(detail);
    root.dispatchEvent(new CustomEvent(`qsd:${name}`, { detail }));
    for (const [id, definition] of Object.entries(catalog)) {
      if (definition.event === name && definition.test(detail)) void unlock(id);
    }
  }
  function setAdapter(value) {
    adapter = value;
    // Reconcile local offline unlocks with Steam on every session. Steam's
    // activate call is itself idempotent.
    for (const id of unlocked) void adapter?.achievements?.unlock?.(id);
  }
  try { for (const id of JSON.parse(localStorage.getItem('funworldAchievementsV1') || '[]')) unlocked.add(String(id)); } catch {}
  root.QSDGameEvents = { on, emit };
  root.QSDAchievements = { catalog, unlock, setAdapter, get unlocked() { return [...unlocked]; } };
})(window);
