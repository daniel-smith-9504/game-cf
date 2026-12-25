const SLOTS = [['auto','自动存档'],['trial','试玩存档'],['s1','存档一'],['s2','存档二'],['s3','存档三'],['s4','存档四'],['s5','存档五']];
const CITY_KEYS = SLOTS.map(s => s[0]);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const CityArchive = (() => {
  const meta = 'city1_index', part = n => 'city1_p' + n, size = 1024, max = 127 * size;
  const id = () => Array.from(crypto.getRandomValues(new Uint8Array(10)), x => x.toString(16).padStart(2,'0')).join('');
  const error = type => Object.assign(new Error(type), {type});
  const ok = o => o?.v === 1 && typeof o.name === 'string' && Number.isSafeInteger(o.t) && o.t > 0 &&
    Number.isInteger(o.N) && o.N >= 32 && o.N <= 512 && o.a && o.sim &&
    Array.isArray(o.b) && Array.isArray(o.ty) && Array.isArray(o.cam) && o.cam.length >= 4 &&
    Object.keys(o.a).every(k => ['lvl','wat','gnd','road','rail','zone','tree','one','area','pv','bst'].includes(k) && typeof o.a[k] === 'string') &&
    ['lvl','wat','gnd','road','rail','zone','tree'].every(k => typeof o.a[k] === 'string');
  function valid(o) {
    try {
      if (!ok(o) || !o.cam.every(Number.isFinite) || !Number.isFinite(o.h) ||
          typeof o.sim !== 'object' || o.ty.some(t => typeof t !== 'string') ||
          o.b.some(x => !Array.isArray(x) || x.length < 7 || !o.ty[x[0]]) ||
          ['cu','bp','ars','sg','tg','tk','bn','tn'].some(key => o[key] != null && !Array.isArray(o[key]))) return false;
      for (const grid of Object.values(o.a)) {
        const pairs = b64dec(grid);
        if (pairs.length % 2 || pairs.length > 2 * o.N * o.N) return false;
        let n = 0;
        for (let i = 0; i < pairs.length; i += 2) {
          if (pairs[i] === 0) return false;
          n += pairs[i];
        }
        if (n !== o.N * o.N) return false;
      }
      const records = b64dec(o.bb || '');
      if (records.length % 7 !== 0 || records.length > 7 * o.N * o.N) return false;
      for (let i = 0; i < records.length; i += 7) if (!o.ty[records[i]]) return false;
      return true;
    } catch { return false; }
  }
  function pack(owner, entries) {
    const slots = {};
    let body = '';
    for (const k of CITY_KEYS) {
      const item = entries[k];
      if (!item) continue;
      const {code, key} = item;
      if (!code || !/^[\x20-\x7e]+$/.test(code)) throw error('format');
      slots[k] = [code.length,key];
      body += code;
    }
    if (body.length > max) throw error('large');
    const count = Math.ceil(body.length / size);
    const header = {v:1,owner,rev:id(),count,slots,hash:hashStr(body)};
    const out = {[meta]: JSON.stringify(header)};
    if (out[meta].length > size) throw error('large');
    for (let i=0; i<count; i++) out[part(i)] = body.slice(i*size,(i+1)*size);
    return {out,header};
  }
  async function unpack(data) {
    if (!data || Array.isArray(data) || typeof data !== 'object') throw error('format');
    if (!(meta in data)) {
      if (Object.keys(data).some(k => k.startsWith('city1_p'))) throw error('format');
      return {header:null,entries:{}};
    }
    try {
      const h = JSON.parse(data[meta]);
      if (h.v !== 1 || !/^[a-f0-9]{20}$/.test(h.owner) || !/^[a-f0-9]{20}$/.test(h.rev) ||
          !Number.isInteger(h.count) || h.count < 0 || h.count > 127 ||
          !Object.keys(h.slots).every(k => CITY_KEYS.includes(k))) throw error('format');
      let body = '';
      for (let i=0; i<h.count; i++) {
        const text = data[part(i)];
        if (!text || typeof text !== 'string' || text.length > size) throw error('format');
        body += text;
      }
      if (hashStr(body) !== h.hash) throw error('format');
      const entries = {};
      let pos = 0;
      for (const k of CITY_KEYS) {
        if (!h.slots[k]) continue;
        const [len,key] = h.slots[k];
        if (!Number.isInteger(len) || len <= 0 || pos + len > body.length) throw error('format');
        const code = body.slice(pos, pos += len);
        const o = await CityCodec.decode(code);
        const raw = JSON.stringify(o);
        if (!valid(o) || hashStr(raw) !== key) throw error('format');
        entries[k] = {code,key,raw};
      }
      if (pos !== body.length) throw error('format');
      return {header:h,entries};
    } catch (e) { throw error('format'); }
  }
  return {pack, unpack, id, ok, valid, meta, max, part, error};
})();

class Store {
  constructor() {
    this.scope = 'mycity:toy1:' + (CityToy.offline ? 'local' : location.pathname.split('/').slice(0,3).join('/')) + ':';
    this.status = CityToy.offline ? '本地试玩 · 进度保存在本机' : '正在连接哔哩哔哩云存档…';
    this.entries = {};
    this.active = false;
    this.setup('guest');
    this.lastWrite = 0;
    this.revision = 0;
    this.timer = 0;
    this.retryAt = 0;
  }
  setup(owner) {
    this.owner = owner;
    this.prefix = this.scope + owner + ':';
    this.mem = {};
    this.idx = {};
    this.disk = {};
    this.deleted = {};
    this.localError = false;
    try {
      const state = JSON.parse(localStorage.getItem(this.prefix + 'idx') || '{}');
      this.deleted = state.deleted || {};
      for (const [key, info] of Object.entries(state.slots || {})) {
        if (!(CITY_KEYS.includes(key) || /^backup\d+$/.test(key))) continue;
        const raw = localStorage.getItem(this.prefix + key);
        if (!raw || !info || hashStr(raw) !== info.key) continue;
        this.idx[key] = this.disk[key] = info;
        this.mem[key] = raw;
      }
    } catch { this.localError = true; }
  }
  list() { return this.idx; }
  writeIdx() {
    try {
      localStorage.setItem(this.prefix + 'idx', JSON.stringify({slots:this.disk,deleted:this.deleted}));
      return true;
    } catch { this.localError = true; return false; }
  }
  local(k, raw, cloud=false, base) {
    const o = JSON.parse(raw);
    const key = hashStr(raw);
    const info = {t:o.t,name:o.name,pop:o.pop || 0,key,cloud,base:cloud ? key : base};
    this.idx[k] = info;
    this.mem[k] = raw;
    delete this.deleted[k];
    try { localStorage.setItem(this.prefix + k, raw); this.disk[k] = info; }
    catch { info.volatile = true; this.localError = true; }
    this.writeIdx();
    return info;
  }
  backup(raw) {
    if (!raw || Object.keys(this.mem).some(k => k.startsWith('backup') && this.mem[k] === raw)) return;
    let n = 1;
    while (this.idx['backup' + n]) n++;
    if (this.local('backup' + n, raw).volatile || !this.writeIdx()) throw CityArchive.error('backup');
  }
  remove(k) {
    delete this.idx[k]; delete this.mem[k]; delete this.disk[k];
    try { localStorage.removeItem(this.prefix + k); } catch { this.localError = true; }
    this.writeIdx();
  }
  del(k) {
    if (!this.idx[k]) return;
    if (CITY_KEYS.includes(k)) this.deleted[k] = this.idx[k].base || '';
    this.remove(k);
    this.revision++;
    if (CITY_KEYS.includes(k)) this.plan(true);
    this.changed();
  }
  save(k, o, manual) {
    if (!CITY_KEYS.includes(k) || !CityArchive.ok(o)) return false;
    const raw = JSON.stringify(o);
    const sig = hashStr(JSON.stringify({...o, t:0}));
    const old = this.idx[k];
    if (!manual && old?.sig === sig) return !old.volatile;
    const info = this.local(k, raw, false, old?.base || this.deleted[k]);
    info.sig = sig;
    this.revision++;
    this.plan(manual);
    if (info.volatile) G?.toast('本机空间不足，请查看云存档状态并导出备份');
    return !info.volatile;
  }
  async load(k) {
    try {
      const o = JSON.parse(this.mem[k]);
      return CityArchive.valid(o) ? o : null;
    } catch { return null; }
  }
  changed() {
    if (this.done) this.done();
    if (this.update) this.update();
  }
  say(text) {
    this.status = text;
    if (this.update) this.update();
  }
  init(playing, done) {
    this.playing = playing; this.done = done;
    if (CityToy.offline) return;
    CityToy.init();
    if (window.toy) this.start();
    else setTimeout(() => {
      if (!window.toy && !this.running) this.say('未连接平台 · 进度留在本机，可重新同步');
    }, 4000);
  }
  start() { if (!this.active && !this.running) return this.sync(true); }
  dirty() { return CITY_KEYS.some(k => this.idx[k] && !this.idx[k].cloud || k in this.deleted); }
  plan(manual) {
    if (CityToy.offline) return;
    if (this.active) this.say('已更新本机进度 · 等待同步');
    clearTimeout(this.timer);
    const delay = manual ? 250 : Math.max(1200, 45000 - (Date.now() - this.lastWrite));
    this.timer = setTimeout(() => this.flush(), Math.max(delay, this.retryAt - Date.now() + 50));
  }
  flush() {
    if (!this.dirty() || this.running || !this.active) return;
    if (Date.now() < this.retryAt) { this.plan(true); return; }
    return this.sync(false);
  }
  async sync(refresh = true) {
    if (CityToy.offline) return;
    if (this.running) return this.running;
    if (Date.now() < this.retryAt) { this.say('请稍后再试 · 本次进度保留在本机'); return; }
    clearTimeout(this.timer);
    const revision = this.revision;
    this.running = this.transfer(refresh).catch(e => {
      const detail = {
        backup:'本机空间不足，冲突备份未写入，已暂停同步',
        format:'云存档校验失败，已暂停写入',
        large:'云空间不足，较大的存档只保留在本机',
        account:'登录账号已变化，请重新打开作品',
        busy:'另一台设备刚刚更新了存档，请重新同步'
      };
      if (['account','format','backup'].includes(e?.type)) this.active = false;
      this.retryAt = Date.now() + (+e?.code === 307044 ? 5500 : 2000);
      this.say(detail[e?.type] || CityToy.reason(e) + ' · 进度暂留本机');
    }).finally(() => {
      this.running = null;
      if (this.revision !== revision && this.dirty() && this.active) this.plan(true);
      this.changed();
    });
    return this.running;
  }
  async read() {
    const data = await CityToy.call('getCloudStorage');
    const {header, entries} = await CityArchive.unpack(data);
    if (this.header && this.header.owner !== header?.owner) throw CityArchive.error('account');
    let conflict = false;
    if (header && this.owner !== header.owner) {
      const prior = this.mem, changed = this.revision > 0;
      this.setup(header.owner);
      // Preserve both versions when a cloud read finishes after a player has started.
      if (changed) for (const [k,raw] of Object.entries(prior)) {
        if (this.playing?.() && G?.saveSlot === k) {
          if (this.mem[k] && this.mem[k] !== raw) this.backup(this.mem[k]);
          this.local(k,raw);
        } else this.backup(raw);
      }
    }
    this.header = header;
    this.entries = entries;
    for (const k of CITY_KEYS) {
      const remote = entries[k], local = this.idx[k];
      if (k in this.deleted && (!remote || this.deleted[k] === remote.key)) continue;
      delete this.deleted[k];
      if (local && remote?.key === local.key) {
        local.cloud = true; local.base = remote.key;
      } else if (!local && remote) {
        this.local(k, remote.raw, true);
      } else if (local && local.base !== remote?.key) {
        if (!local.cloud || (this.playing?.() && G?.saveSlot === k)) {
          // Preserve the other branch before choosing a live city. Never replace
          // a world already being played with an asynchronous download.
          if (remote) {
            conflict = true;
            if ((this.playing?.() && G?.saveSlot === k) || local.t >= JSON.parse(remote.raw).t) {
              this.backup(remote.raw);
              local.base = remote.key; local.cloud = false;
            } else {
              this.backup(this.mem[k]); this.local(k, remote.raw, true);
            }
          } else { local.base = undefined; local.cloud = false; }
        } else if (remote) {
          this.local(k, remote.raw, true);
        } else this.remove(k);
      }
    }
    this.conflict = conflict;
    this.active = true;
    this.writeIdx();
    this.changed();
  }
  async transfer(refresh) {
    this.say('正在同步云存档…');
    if (refresh || !this.active) await this.read();
    let over = [];
    if (this.dirty()) {
      const next = {...this.entries}, snapshot = {...this.idx}, gone = {...this.deleted};
      for (const k of Object.keys(gone)) delete next[k];
      const pending = CITY_KEYS.filter(k => snapshot[k] && !snapshot[k].cloud);
      const changes = [];
      for (const k of pending) {
        const raw = this.mem[k];
        if (!raw || hashStr(raw) !== snapshot[k].key) continue;
        const code = await CityCodec.encode(JSON.parse(raw));
        changes.push({k, entry:{code,raw,key:snapshot[k].key}, add:code.length - (next[k]?.code.length || 0)});
      }
      // Use smaller replacements first. Never evict another slot to fit a big city.
      changes.sort((a,b) => (a.add > 0) - (b.add > 0));
      let total = Object.values(next).reduce((s,item) => s + item.code.length,0);
      for (const {k,entry,add} of changes) {
        if (total + add > CityArchive.max) { over.push(k); continue; }
        total += add; next[k] = entry;
      }
      if (Object.keys(gone).length || changes.length > over.length) {
        const owner = this.header?.owner || CityArchive.id();
        const {out,header} = CityArchive.pack(owner, next);
        // Check the cloud revision immediately before writing. No periodic reads.
        const latest = await CityToy.call('getCloudStorage', [CityArchive.meta]);
        if (!latest || typeof latest !== 'object') throw CityArchive.error('format');
        const prev = latest[CityArchive.meta];
        if (prev !== (this.header ? JSON.stringify(this.header) : undefined)) {
          this.active = false;
          throw CityArchive.error('busy');
        }
        // Clear the old tail in the SAME batch. A delayed remove request could
        // otherwise delete chunks subsequently written from another device.
        for (let i=header.count; i<(this.header?.count || 0); i++) out[CityArchive.part(i)] = '-';
        await CityToy.call('setCloudStorage', out);
        this.lastWrite = Date.now();
        this.header = header;
        this.entries = next;
        for (const k of Object.keys(gone)) if (this.deleted[k] === gone[k]) delete this.deleted[k];
        for (const k of pending) {
          if (over.includes(k) || next[k]?.key !== snapshot[k].key) continue;
          if (this.idx[k]) { this.idx[k].base = snapshot[k].key; this.idx[k].cloud = this.idx[k] === snapshot[k]; }
          else if (k in this.deleted) this.deleted[k] = snapshot[k].key;
        }
        if (this.owner !== owner) {
          const current = this.mem, infos = this.idx, goneNow = this.deleted, previous = this.prefix;
          this.setup(owner);
          this.deleted = goneNow;
          for (const [k, raw] of Object.entries(current)) {
            const info = this.local(k,raw,infos[k].cloud,infos[k].base);
            info.sig = infos[k].sig;
          }
          if (!this.localError && this.writeIdx()) try {
            for (const k of Object.keys(current)) localStorage.removeItem(previous + k);
            localStorage.removeItem(previous + 'idx');
          } catch {}
        }
        this.writeIdx();
      }
    }
    this.retryAt = Date.now() + 1400;
    if (over.length) {
      const text = SLOTS.filter(([k]) => over.includes(k)).map(([,n]) => n).join('、');
      this.say('云空间不足 · ' + text + '的最新进度未上传，旧云档已保留');
      G?.toast('云空间不足，请查看存档并导出备份');
    } else if (this.dirty()) this.say('本机进度有更新，等待同步');
    else this.say(this.conflict ? '已同步 · 两台设备的不同进度已分别保留' : this.header ? '已同步到哔哩哔哩云端' : '已连接云存档 · 新进度将自动同步');
  }
}
