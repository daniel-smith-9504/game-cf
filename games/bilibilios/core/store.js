/* ===========================================================
   OSSim 内核 · store.js —— 持久化
   OSSim.store.ns(id)   同步小数据（设置/状态），localStorage，键前缀 ossim:<id>:
   OSSim.kv             异步大数据（文件系统等），IndexedDB，失败回退 localStorage / 内存
   以后要接云存档或"系统合并"时，只需替换这里的后端。
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  const NEST = Math.max(0, parseInt(new URLSearchParams(location.search).get('nest') || '0', 10) || 0);
  // 套娃：第 n 层虚拟机用独立的存储前缀和数据库，和外层完全隔离
  const PREFIX = NEST ? 'ossim:vm' + NEST + ':' : 'ossim:';
  const mem = Object.create(null);

  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return mem[k] == null ? null : mem[k]; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) { mem[k] = v; } }
  function lsDel(k) { try { localStorage.removeItem(k); } catch (e) { delete mem[k]; } }
  function lsKeys() {
    try { const a = []; for (let i = 0; i < localStorage.length; i++) a.push(localStorage.key(i)); return a; }
    catch (e) { return Object.keys(mem); }
  }

  /* ---------- 同步命名空间 ---------- */
  function ns(id) {
    const p = PREFIX + id + ':';
    return {
      id,
      get(key, def) {
        const raw = lsGet(p + key);
        if (raw == null) return def;
        try { return JSON.parse(raw); } catch (e) { return def; }
      },
      set(key, val) { lsSet(p + key, JSON.stringify(val)); return val; },
      del(key) { lsDel(p + key); },
      /* 合并更新一个对象值 */
      patch(key, obj) { const cur = this.get(key, {}) || {}; return this.set(key, Object.assign(cur, obj)); },
      keys() { return lsKeys().filter(k => k && k.indexOf(p) === 0).map(k => k.slice(p.length)); },
      clear() { this.keys().forEach(k => lsDel(p + k)); }
    };
  }

  /* ---------- 异步 KV（IndexedDB） ---------- */
  const DB_NAME = NEST ? 'ossim-vm' + NEST : 'ossim', STORE = 'kv';
  let dbp = null;
  function db() {
    if (dbp) return dbp;
    dbp = new Promise((res) => {
      try {
        if (!window.indexedDB) return res(null);
        const r = indexedDB.open(DB_NAME, 1);
        r.onupgradeneeded = () => { r.result.createObjectStore(STORE); };
        r.onsuccess = () => res(r.result);
        r.onerror = () => res(null);
        r.onblocked = () => res(null);
        setTimeout(() => res(null), 2500); // 某些容器里 IDB 永不回调
      } catch (e) { res(null); }
    });
    return dbp;
  }
  function tx(mode, fn) {
    return db().then(d => {
      if (!d) return undefined;
      return new Promise((res, rej) => {
        try {
          const t = d.transaction(STORE, mode);
          const st = t.objectStore(STORE);
          const req = fn(st);
          t.oncomplete = () => res(req && req.result);
          t.onerror = () => rej(t.error);
          t.onabort = () => rej(t.error);
        } catch (e) { rej(e); }
      });
    }).catch(() => undefined);
  }
  const kv = {
    async get(key) {
      const v = await tx('readonly', st => st.get(key));
      if (v !== undefined) return v;
      const raw = lsGet(PREFIX + 'kv:' + key);
      if (raw != null) { try { return JSON.parse(raw); } catch (e) {} }
      return undefined;
    },
    async set(key, val) {
      const d = await db();
      if (d) { await tx('readwrite', st => st.put(val, key)); return; }
      lsSet(PREFIX + 'kv:' + key, JSON.stringify(val));
    },
    async del(key) {
      await tx('readwrite', st => st.delete(key));
      lsDel(PREFIX + 'kv:' + key);
    }
  };

  /* 清掉某个系统的全部数据（设置 + 文件系统） */
  async function wipe(id) {
    ns(id).clear();
    await kv.del('fs:' + id);
  }

  OSSim.store = { ns, wipe };
  OSSim.kv = kv;
})();
