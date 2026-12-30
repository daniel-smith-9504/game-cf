(function (root, factory) {
  var api = factory();
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.createToyCloudSave = api.createToyCloudSave;
  }
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';

  var CHUNK_CHARS = 960;
  var MAX_CHUNKS = 24;

  function bytesToBase64(bytes) {
    if (typeof Buffer !== 'undefined') {
      return Buffer.from(bytes).toString('base64');
    }

    var binary = '';
    for (var index = 0; index < bytes.length; index += 1) {
      binary += String.fromCharCode(bytes[index]);
    }
    return btoa(binary);
  }

  function base64ToBytes(value) {
    if (typeof Buffer !== 'undefined') {
      return new Uint8Array(Buffer.from(value, 'base64'));
    }

    var binary = atob(value);
    var bytes = new Uint8Array(binary.length);
    for (var index = 0; index < binary.length; index += 1) {
      bytes[index] = binary.charCodeAt(index);
    }
    return bytes;
  }

  function crc32Hex(bytes) {
    var crc = 0xffffffff;
    for (var index = 0; index < bytes.length; index += 1) {
      crc ^= bytes[index];
      for (var bit = 0; bit < 8; bit += 1) {
        crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
      }
    }
    return ((crc ^ 0xffffffff) >>> 0).toString(16).padStart(8, '0');
  }

  function createToyCloudSave(options) {
    options = options || {};
    var toy = options.toy;
    var prefix = options.prefix;

    if (
      !toy ||
      typeof toy.getCloudStorage !== 'function' ||
      typeof toy.setCloudStorage !== 'function'
    ) {
      throw new Error('Toy cloud storage SDK is unavailable');
    }
    if (!prefix || typeof prefix !== 'string') {
      throw new Error('Cloud save prefix is required');
    }

    var headKey = prefix + '_head';
    var saveQueue = Promise.resolve();

    function bankMetaKey(bank) {
      return prefix + '_' + bank + '_meta';
    }

    function chunkKey(bank, index) {
      return prefix + '_' + bank + '_' + String(index).padStart(3, '0');
    }

    async function readBank(bank) {
      var metaRecord = await toy.getCloudStorage([bankMetaKey(bank)]);
      var metaValue = metaRecord[bankMetaKey(bank)];
      if (!metaValue) {
        return null;
      }

      var meta;
      try {
        meta = JSON.parse(metaValue);
      } catch (error) {
        return null;
      }
      if (
        meta.v !== 1 ||
        !Number.isInteger(meta.generation) ||
        meta.generation < 1 ||
        !Number.isInteger(meta.chunks) ||
        meta.chunks < 1 ||
        meta.chunks > MAX_CHUNKS ||
        !Number.isInteger(meta.bytes) ||
        meta.bytes < 0 ||
        typeof meta.checksum !== 'string'
      ) {
        return null;
      }

      var keys = [];
      for (var index = 0; index < meta.chunks; index += 1) {
        keys.push(chunkKey(bank, index));
      }
      var chunkRecord = await toy.getCloudStorage(keys);
      var encoded = '';
      for (var chunkIndex = 0; chunkIndex < keys.length; chunkIndex += 1) {
        if (typeof chunkRecord[keys[chunkIndex]] !== 'string') {
          return null;
        }
        encoded += chunkRecord[keys[chunkIndex]];
      }

      var bytes;
      try {
        bytes = base64ToBytes(encoded);
      } catch (error) {
        return null;
      }
      if (bytes.length !== meta.bytes || crc32Hex(bytes) !== meta.checksum) {
        return null;
      }

      var json;
      try {
        json = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
      } catch (error) {
        return null;
      }

      return {
        bank: bank,
        generation: meta.generation,
        json: json,
      };
    }

    function parseHead(value) {
      if (!value) {
        return null;
      }

      try {
        var head = JSON.parse(value);
        if (
          head.v !== 1 ||
          (head.bank !== 'a' && head.bank !== 'b') ||
          !Number.isInteger(head.generation) ||
          head.generation < 1
        ) {
          return null;
        }
        return head;
      } catch (error) {
        return null;
      }
    }

    async function readHead() {
      var record = await toy.getCloudStorage([headKey]);
      return parseHead(record[headKey]);
    }

    async function performLoadRecord() {
      var head = await readHead();
      if (head) {
        var active = await readBank(head.bank);
        if (active && active.generation === head.generation) {
          return active;
        }

        var fallbackBank = head.bank === 'a' ? 'b' : 'a';
        return readBank(fallbackBank);
      }

      var banks = await Promise.all([readBank('a'), readBank('b')]);
      var validBanks = banks.filter(Boolean);
      if (!validBanks.length) {
        return null;
      }
      validBanks.sort(function (left, right) {
        return right.generation - left.generation;
      });
      return validBanks[0];
    }

    async function performSave(json) {
      if (typeof json !== 'string') {
        throw new TypeError('Cloud save payload must be a string');
      }

      var bytes = new TextEncoder().encode(json);
      var encoded = bytesToBase64(bytes);
      var chunks = [];
      for (var offset = 0; offset < encoded.length; offset += CHUNK_CHARS) {
        chunks.push(encoded.slice(offset, offset + CHUNK_CHARS));
      }
      if (!chunks.length) {
        chunks.push('');
      }
      if (chunks.length > MAX_CHUNKS) {
        throw new Error('Cloud save exceeds ' + MAX_CHUNKS + ' chunks');
      }

      var head = await readHead();
      var bank = head && head.bank === 'a' ? 'b' : 'a';
      var generation = head ? head.generation + 1 : 1;
      var chunkRecord = {};
      for (var index = 0; index < chunks.length; index += 1) {
        chunkRecord[chunkKey(bank, index)] = chunks[index];
      }
      var meta = {
        v: 1,
        generation: generation,
        chunks: chunks.length,
        bytes: bytes.length,
        checksum: crc32Hex(bytes),
      };

      await toy.setCloudStorage(chunkRecord);
      await toy.setCloudStorage({
        [bankMetaKey(bank)]: JSON.stringify(meta),
      });
      var verified = await readBank(bank);
      if (
        !verified ||
        verified.generation !== generation ||
        verified.json !== json
      ) {
        throw new Error('Cloud save verification failed');
      }
      await toy.setCloudStorage({
        [headKey]: JSON.stringify({ v: 1, bank: bank, generation: generation }),
      });
    }

    function save(json) {
      var operation = saveQueue.then(function () {
        return performSave(json);
      });
      saveQueue = operation.catch(function () {});
      return operation;
    }

    async function load() {
      await saveQueue;
      var loaded = await performLoadRecord();
      return loaded ? loaded.json : null;
    }

    async function remove() {
      await saveQueue;
      var head = await readHead();
      var allKeys = [headKey, bankMetaKey('a'), bankMetaKey('b')];
      var banks = ['a', 'b'];
      for (var bi = 0; bi < banks.length; bi += 1) {
        for (var ci = 0; ci < MAX_CHUNKS; ci += 1) {
          allKeys.push(chunkKey(banks[bi], ci));
        }
      }
      await toy.removeCloudStorage(allKeys);
    }

    return {
      load: load,
      save: save,
      remove: remove,
    };
  }

  return {
    createToyCloudSave: createToyCloudSave,
  };
});
