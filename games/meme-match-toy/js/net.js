/* ==========================================================================
   net.js · 实时联机 WebSocket 客户端 + 全服排名 REST API
   对接 Docker 容器服务：https://smdx.yunshaotech.com/memematch (game-memematch:3003)
   ========================================================================== */
(function (global) {
  const G = (global.MemeGame = global.MemeGame || {});

  const DEFAULT_HTTP = 'https://smdx.yunshaotech.com/memematch';
  const DEFAULT_WS = 'wss://smdx.yunshaotech.com/memematch/ws';

  function genPlayerId() {
    const bytes = new Uint8Array(6);
    if (global.crypto && global.crypto.getRandomValues) {
      global.crypto.getRandomValues(bytes);
    } else {
      for (let i = 0; i < 6; i++) bytes[i] = Math.floor(Math.random() * 256);
    }
    return 'mm_' + Array.from(bytes).map(b => b.toString(16).padStart(2, '0')).join('');
  }

  function fetchWithTimeout(url, options, timeoutMs = 5500) {
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), timeoutMs) : null;
    const opts = { ...(options || {}), ...(ctrl ? { signal: ctrl.signal } : {}) };
    return fetch(url, opts).finally(() => { if (timer) clearTimeout(timer); });
  }

  const Net = {
    httpBase: DEFAULT_HTTP,
    wsUrl: DEFAULT_WS,
    ws: null,
    connected: false,
    connecting: false,
    reconnectAttempts: 0,
    reconnectTimer: null,
    pingTimer: null,

    onlineCount: 0,
    queueCount: 0,
    activeRooms: 0,
    matchBotWaitMs: 10000,
    serverRank: 0,

    // 当前实时联机状态
    state: 'idle', // 'idle' | 'queueing' | 'room_waiting' | 'in_match'
    roomId: null,
    roomCode: null,
    matchMode: null,
    yourSide: null,
    opponent: null,
    lastMatchInfo: null,

    // 供 App 注册的回调钩子
    handlers: {},

    init(handlers) {
      this.handlers = handlers || {};
      this.ensureIdentity();
      this.connect();
    },

    ensureIdentity() {
      const save = G.Storage && G.Storage.data;
      if (!save) return { playerId: 'mm_guest000001', playerName: '萌梗玩家' };
      if (!save.pvp) save.pvp = { elo: 1000, wins: 0, losses: 0, lastGhostCode: '' };
      let dirty = false;
      if (!save.pvp.playerId || String(save.pvp.playerId).length < 6) {
        save.pvp.playerId = genPlayerId();
        dirty = true;
      }
      if (!save.pvp.playerName || !String(save.pvp.playerName).trim()) {
        save.pvp.playerName = '萌梗玩家_' + String(save.pvp.playerId).slice(-4).toUpperCase();
        dirty = true;
      }
      if (dirty && G.Storage.save) G.Storage.save();
      return {
        playerId: save.pvp.playerId,
        playerName: save.pvp.playerName,
        heroId: save.selectedHero || 'naiwa',
        elo: save.pvp.elo || 1000
      };
    },

    getPlayerId() {
      return this.ensureIdentity().playerId;
    },

    getPlayerName() {
      return this.ensureIdentity().playerName;
    },

    _emit(name, payload) {
      const fn = this.handlers && this.handlers[name];
      if (typeof fn === 'function') {
        try { fn(payload); } catch (e) { console.error('[Net handler]', name, e); }
      }
    },

    _applyServerPlayer(player, rank) {
      if (!player || !G.Storage || !G.Storage.data) return;
      const pvp = G.Storage.data.pvp;
      if (typeof player.elo === 'number') pvp.elo = player.elo;
      if (typeof player.wins === 'number') pvp.wins = player.wins;
      if (typeof player.losses === 'number') pvp.losses = player.losses;
      if (player.name) pvp.playerName = player.name;
      if (typeof rank === 'number' && rank > 0) this.serverRank = rank;
      G.Storage.save();
    },

    connect() {
      if (this.connected || this.connecting) return;
      if (typeof WebSocket === 'undefined') return;
      clearTimeout(this.reconnectTimer);
      this.connecting = true;
      this._emit('onStatus', this.getStatus());

      let ws;
      try {
        ws = new WebSocket(this.wsUrl);
      } catch (e) {
        this.connecting = false;
        this._scheduleReconnect();
        return;
      }
      this.ws = ws;

      ws.onopen = () => {
        if (this.ws !== ws) return;
        this.connecting = false;
        this.connected = true;
        this.reconnectAttempts = 0;
        const id = this.ensureIdentity();
        this.send({
          type: 'hello',
          playerId: id.playerId,
          name: id.playerName,
          heroId: id.heroId,
          initialElo: id.elo
        });
        clearInterval(this.pingTimer);
        this.pingTimer = setInterval(() => {
          if (this.connected) this.send({ type: 'ping' });
        }, 15000);
        this._emit('onStatus', this.getStatus());
      };

      ws.onmessage = ev => {
        if (this.ws !== ws) return;
        let msg;
        try { msg = JSON.parse(ev.data); } catch (e) { return; }
        if (!msg || !msg.type) return;
        this._handleMessage(msg);
      };

      ws.onclose = () => {
        if (this.ws !== ws) return;
        const wasInMatch = this.state === 'in_match';
        this.connected = false;
        this.connecting = false;
        clearInterval(this.pingTimer);
        if (this.state === 'queueing' || this.state === 'room_waiting') {
          this.state = 'idle';
          this.roomCode = null;
        }
        this._emit('onStatus', this.getStatus());
        if (wasInMatch) {
          this._emit('onDisconnectInMatch', { roomId: this.roomId });
        }
        this._scheduleReconnect();
      };

      ws.onerror = () => {
        // onclose 会统一接管重连
      };
    },

    _scheduleReconnect() {
      clearTimeout(this.reconnectTimer);
      const delay = Math.min(10000, 1500 * Math.pow(1.6, this.reconnectAttempts));
      this.reconnectAttempts++;
      this.reconnectTimer = setTimeout(() => this.connect(), delay);
    },

    send(obj) {
      if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return false;
      try {
        this.ws.send(JSON.stringify(obj));
        return true;
      } catch (e) {
        return false;
      }
    },

    getStatus() {
      return {
        connected: this.connected,
        connecting: this.connecting,
        onlineCount: this.onlineCount,
        queueCount: this.queueCount,
        activeRooms: this.activeRooms,
        state: this.state,
        roomCode: this.roomCode,
        serverRank: this.serverRank
      };
    },

    _handleMessage(msg) {
      switch (msg.type) {
        case 'welcome':
          this.onlineCount = Number(msg.onlineCount) || 1;
          this.queueCount = Number(msg.queueCount) || 0;
          if (msg.matchBotWaitMs) this.matchBotWaitMs = msg.matchBotWaitMs;
          this._applyServerPlayer(msg.player, msg.rank);
          this._emit('onStatus', this.getStatus());
          this._emit('onProfileSynced', msg.player);
          break;

        case 'pong':
        case 'online_stats':
          if (typeof msg.onlineCount === 'number') this.onlineCount = msg.onlineCount;
          if (typeof msg.queueCount === 'number') this.queueCount = msg.queueCount;
          if (typeof msg.activeRooms === 'number') this.activeRooms = msg.activeRooms;
          this._emit('onStatus', this.getStatus());
          break;

        case 'profile_updated':
          this._applyServerPlayer(msg.player);
          this._emit('onProfileSynced', msg.player);
          break;

        case 'queue_waiting':
          this.state = 'queueing';
          this.onlineCount = Number(msg.onlineCount) || this.onlineCount;
          this.queueCount = Number(msg.queueCount) || 1;
          this._emit('onQueueWaiting', msg);
          this._emit('onStatus', this.getStatus());
          break;

        case 'queue_cancelled':
          if (this.state === 'queueing') this.state = 'idle';
          this._emit('onQueueCancelled', msg);
          this._emit('onStatus', this.getStatus());
          break;

        case 'room_waiting':
          this.state = 'room_waiting';
          this.roomCode = msg.code;
          this._emit('onRoomWaiting', msg);
          this._emit('onStatus', this.getStatus());
          break;

        case 'room_left':
          this.state = 'idle';
          this.roomId = null;
          this.roomCode = null;
          this.opponent = null;
          this._emit('onStatus', this.getStatus());
          break;

        case 'match_found':
          this.state = 'in_match';
          this.roomId = msg.roomId;
          this.roomCode = msg.code || null;
          this.matchMode = msg.mode || (msg.code ? 'room' : 'ranked');
          this.yourSide = msg.yourSide;
          this.opponent = msg.opponent;
          this.lastMatchInfo = {
            mode: this.matchMode,
            code: this.roomCode,
            opponent: msg.opponent || null
          };
          this._emit('onMatchFound', msg);
          this._emit('onStatus', this.getStatus());
          break;

        case 'opp_action':
          if (msg.roomId === this.roomId) {
            this._emit('onOppAction', msg.action);
          }
          break;

        case 'opp_damage':
          if (msg.roomId === this.roomId) {
            this._emit('onOppDamage', msg);
          }
          break;

        case 'hp_update':
        case 'timer_sync':
          if (msg.roomId === this.roomId) {
            this._emit('onSyncState', msg);
          }
          break;

        case 'match_over':
          if (msg.roomId === this.roomId || this.state === 'in_match') {
            const endedCode = msg.code || this.roomCode || (this.lastMatchInfo && this.lastMatchInfo.code) || null;
            const endedMode = msg.mode || this.matchMode || (endedCode ? 'room' : 'ranked');
            this.lastMatchInfo = {
              mode: endedMode,
              code: endedCode,
              opponent: this.opponent || (this.lastMatchInfo && this.lastMatchInfo.opponent) || null
            };
            this.state = 'idle';
            this.roomId = null;
            this.roomCode = null;
            this.matchMode = null;
            this.opponent = null;
            this._applyServerPlayer({
              elo: msg.newElo,
              wins: msg.wins,
              losses: msg.losses
            }, msg.newRank);
            this._emit('onMatchOver', { ...msg, mode: endedMode, code: endedCode });
            this._emit('onStatus', this.getStatus());
          }
          break;

        case 'rematch_invite':
          this._emit('onRematchInvite', msg);
          break;

        case 'rematch_cancelled':
          this._emit('onRematchCancelled', msg);
          break;

        case 'error':
          this._emit('onError', msg.message || '联机服务提示');
          break;
      }
    },

    // ============== 实时匹配 / 好友房间 / 对战事件发送 ==============
    joinQueue() {
      const id = this.ensureIdentity();
      if (!this.connected) {
        this.connect();
        return false;
      }
      this.state = 'queueing';
      return this.send({
        type: 'queue_join',
        playerId: id.playerId,
        name: id.playerName,
        heroId: id.heroId
      });
    },

    cancelQueue() {
      if (this.state === 'queueing') this.state = 'idle';
      this.send({ type: 'queue_cancel' });
    },

    joinPrivateRoom(code, opts) {
      const id = this.ensureIdentity();
      const cleanCode = String(code || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10);
      if (!this.connected) {
        this.connect();
        return false;
      }
      return this.send({
        type: 'room_join',
        code: cleanCode,
        isRematch: Boolean(opts && opts.isRematch),
        playerId: id.playerId,
        name: id.playerName,
        heroId: id.heroId
      });
    },

    leaveRoom() {
      this.state = 'idle';
      this.roomId = null;
      this.roomCode = null;
      this.matchMode = null;
      this.opponent = null;
      this.send({ type: 'room_leave' });
    },

    sendBattleAction(action) {
      if (this.state !== 'in_match' || !this.roomId) return false;
      return this.send({
        type: 'battle_action',
        roomId: this.roomId,
        action
      });
    },

    sendBattleDamage(amount) {
      if (this.state !== 'in_match' || !this.roomId) return false;
      const dmg = Math.max(1, Math.round(Number(amount) || 0));
      return this.send({
        type: 'battle_damage',
        roomId: this.roomId,
        amount: dmg
      });
    },

    sendBattleHeal(amount) {
      if (this.state !== 'in_match' || !this.roomId) return false;
      const heal = Math.max(1, Math.round(Number(amount) || 0));
      return this.send({
        type: 'battle_heal',
        roomId: this.roomId,
        amount: heal
      });
    },

    forfeitBattle() {
      if (this.state !== 'in_match' || !this.roomId) return;
      const rid = this.roomId;
      this.send({ type: 'battle_forfeit', roomId: rid });
    },

    // ============== REST 全服档案与实时排行榜 ==============
    async syncProfile(newName) {
      const id = this.ensureIdentity();
      if (typeof newName === 'string' && newName.trim()) {
        const clean = newName.trim().slice(0, 14);
        G.Storage.data.pvp.playerName = clean;
        G.Storage.save();
        id.playerName = clean;
      }
      if (this.connected) {
        this.send({ type: 'update_profile', name: id.playerName, heroId: id.heroId });
      }
      try {
        const res = await fetchWithTimeout(`${this.httpBase}/api/profile`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            playerId: id.playerId,
            name: id.playerName,
            heroId: id.heroId,
            initialElo: id.elo
          })
        });
        if (!res.ok) return null;
        const data = await res.json();
        if (data && data.ok && data.player) {
          this._applyServerPlayer(data.player, data.rank);
          if (typeof data.onlineCount === 'number') this.onlineCount = data.onlineCount;
        }
        return data;
      } catch (e) {
        return null;
      }
    },

    async fetchLeaderboard(limit = 50) {
      const id = this.ensureIdentity();
      try {
        const url = `${this.httpBase}/api/leaderboard?playerId=${encodeURIComponent(id.playerId)}&limit=${limit}`;
        const res = await fetchWithTimeout(url, { method: 'GET' }, 5500);
        if (!res.ok) return null;
        const data = await res.json();
        if (data && data.ok) {
          if (typeof data.onlineCount === 'number') this.onlineCount = data.onlineCount;
          if (typeof data.queueCount === 'number') this.queueCount = data.queueCount;
          if (data.me) this._applyServerPlayer(data.me, data.me.rank);
          return data;
        }
        return null;
      } catch (e) {
        return null;
      }
    },

    async reportSoloResult(win, oppElo, mode) {
      const id = this.ensureIdentity();
      try {
        const res = await fetchWithTimeout(`${this.httpBase}/api/match/result`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            playerId: id.playerId,
            name: id.playerName,
            heroId: id.heroId,
            initialElo: id.elo,
            win: Boolean(win),
            oppElo: Number(oppElo) || id.elo,
            mode: mode || 'mirror'
          })
        }, 5500);
        if (!res.ok) return null;
        const data = await res.json();
        if (data && data.ok && data.player) {
          this._applyServerPlayer(data.player, data.rank);
          return data;
        }
        return null;
      } catch (e) {
        return null;
      }
    }
  };

  G.Net = Net;
})(window);
