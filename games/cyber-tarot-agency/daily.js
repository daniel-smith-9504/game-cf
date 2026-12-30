(function (root) {
  'use strict';
  var size = 22;
  var slots = 3;
  var topicCount = 4;

  function day(now) { return new Date(now + 28800000).toISOString().slice(0, 10); }

  function validCard(card, album) {
    return card && Number.isInteger(card.id) && card.id >= 0 && card.id < size &&
      typeof card.reversed === 'boolean' && (album[card.id] & (card.reversed ? 2 : 1)) !== 0;
  }

  function valid(raw) {
    if (!raw || [1, 2, 3, 4].indexOf(raw.version) < 0 || !Array.isArray(raw.album)) return false;
    if (raw.followPromptSeen !== undefined && typeof raw.followPromptSeen !== 'boolean') return false;
    if (raw.album.length !== size || !raw.album.every(function (mark) {
      return Number.isInteger(mark) && mark >= 0 && mark <= 3;
    })) return false;
    if (raw.latest === null) return true;
    var latest = raw.latest;
    if (!latest || typeof latest.day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(latest.day) ||
      typeof latest.sign !== 'boolean') return false;
    if (raw.version === 1) return validCard(latest, raw.album);
    if (raw.version === 4 && (!Number.isInteger(latest.topic) || latest.topic < 0 || latest.topic >= topicCount)) return false;
    if (!Array.isArray(latest.spread) || latest.spread.length !== slots ||
      !latest.spread.every(function (card) { return card === null || validCard(card, raw.album); })) return false;
    var ids = latest.spread.filter(Boolean).map(function (card) { return card.id; });
    if (latest.readStep !== undefined && (!Number.isInteger(latest.readStep) || latest.readStep < 0 ||
      latest.readStep > slots || ids.length !== slots)) return false;
    return ids.length > 0 && new Set(ids).size === ids.length &&
      (raw.version < 3 || !latest.sign || ids.length === slots);
  }

  function fresh() { return { version: 4, latest: null, album: Array(size).fill(0) }; }

  function restore(raw) {
    if (raw.version === 4) return raw;
    var latest = raw.latest;
    return {
      version: 4,
      album: raw.album,
      latest: latest ? {
        day: latest.day,
        topic: 0,
        spread: raw.version >= 2 ? latest.spread : [null, { id: latest.id, reversed: latest.reversed }, null],
        sign: raw.version >= 3 ? Boolean(latest.sign) : false
      } : null
    };
  }

  function nextSlot(state) {
    return state.latest ? state.latest.spread.indexOf(null) : 0;
  }

  function remaining(state) {
    var used = state.latest ? state.latest.spread.filter(Boolean) : [];
    return state.album.map(function (_, id) { return id; }).filter(function (id) {
      return !used.some(function (card) { return card.id === id; });
    });
  }

  function deck(state, random) {
    var pool = remaining(state);
    for (var i = pool.length - 1; i > 0; i -= 1) {
      var next = Math.floor(random() * (i + 1));
      var card = pool[i];
      pool[i] = pool[next];
      pool[next] = card;
    }
    return pool;
  }

  function draw(state, date, id, random, topic) {
    var slot = nextSlot(state);
    if (slot < 0 || remaining(state).indexOf(id) === -1) return null;
    var chosenTopic = Number.isInteger(topic) && topic >= 0 && topic < topicCount ? topic : 0;
    if (!state.latest) {
      state.latest = { day: date, topic: chosenTopic, spread: [null, null, null], sign: false };
    }
    var reversed = random() < 0.5;
    state.latest.spread[slot] = { id: id, reversed: reversed };
    state.album[id] |= reversed ? 2 : 1;
    return slot;
  }

  function exchange(state) {
    var latest = state.latest;
    if (!latest || latest.sign || latest.readStep !== slots || nextSlot(state) !== -1 || reversedCount(latest.spread) < 2) return false;
    latest.sign = true;
    return true;
  }

  function reversedCount(spread) {
    return spread.filter(function (card) { return card.reversed; }).length;
  }

  function advanceReading(state) {
    var latest = state.latest;
    if (!latest || latest.sign || nextSlot(state) !== -1 || latest.readStep === slots) return false;
    latest.readStep = (latest.readStep || 0) + 1;
    return true;
  }

  root.TarotDaily = { day: day, valid: valid, fresh: fresh, restore: restore, nextSlot: nextSlot, deck: deck, draw: draw,
    exchange: exchange, advanceReading: advanceReading, reversedCount: reversedCount };
})(window);
