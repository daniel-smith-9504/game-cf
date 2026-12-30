/* Speedrun (fastest time) & 60s Race (most spent) leaderboards (localStorage + Toy SDK notes) */
(function () {
  const SPEED_KEY = 'musk_mall_lb_v1';
  const RACE_KEY = 'musk_mall_race_v1';
  const NICK_KEY = 'musk_mall_nick_v1';

  const SPEED_SEEDS = [
    { id: 'seed_s1', name: '火星手速怪', ms: 16420, title: '火星头号大冤大头', isSeed: true },
    { id: 'seed_s2', name: '黑卡冒烟侠', ms: 23850, title: '火星头号大冤大头', isSeed: true },
    { id: 'seed_s3', name: '雪王大股东', ms: 34190, title: '人间败家粉碎机', isSeed: true },
    { id: 'seed_s4', name: '发呆多赚14万', ms: 48600, title: '优雅千亿散财童子', isSeed: true },
    { id: 'seed_s5', name: '普通打工人小王', ms: 69340, title: '优雅千亿散财童子', isSeed: true }
  ];

  const RACE_SEEDS = [
    { id: 'seed_r1', name: '火星手速怪', spentUsd: 685_000_000_000, ms: 60000, cleared: false, title: '60秒千亿焚钞机', isSeed: true },
    { id: 'seed_r2', name: '黑卡冒烟侠', spentUsd: 462_000_000_000, ms: 60000, cleared: false, title: '狂暴剁手战神', isSeed: true },
    { id: 'seed_r3', name: '雪王大股东', spentUsd: 248_000_000_000, ms: 60000, cleared: false, title: '狂暴剁手战神', isSeed: true },
    { id: 'seed_r4', name: '发呆多赚14万', spentUsd: 89_500_000_000, ms: 60000, cleared: false, title: '百亿冲刺达人', isSeed: true },
    { id: 'seed_r5', name: '普通打工人小王', spentUsd: 16_200_000_000, ms: 60000, cleared: false, title: '快乐败家新手', isSeed: true }
  ];

  function loadList(key) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return [];
      const arr = JSON.parse(raw);
      return Array.isArray(arr) ? arr : [];
    } catch (_) {
      return [];
    }
  }

  function saveList(key, list) {
    try {
      localStorage.setItem(key, JSON.stringify(list.slice(0, 30)));
    } catch (_) {}
  }

  function compareRace(a, b) {
    if (Boolean(a.cleared) !== Boolean(b.cleared)) return a.cleared ? -1 : 1;
    if (a.cleared && b.cleared && a.ms !== b.ms) return a.ms - b.ms;
    return (b.spentUsd || 0) - (a.spentUsd || 0);
  }

  function formatTime(ms) {
    const clamped = Math.max(0, Math.floor(ms));
    const mins = Math.floor(clamped / 60000);
    const secs = Math.floor((clamped % 60000) / 1000);
    const centis = Math.floor((clamped % 1000) / 10);
    return (
      String(mins).padStart(2, '0') + ':' +
      String(secs).padStart(2, '0') + '.' +
      String(centis).padStart(2, '0')
    );
  }

  /*
   * Bilibili Toy 云排行榜接入预留说明：
   * Toy SDK 的 submitScore 为“只增不减且幂等”，仅在单局结算时提交一次，并捕获 307044 指数退避重试。
   * - 速通榜：score = Math.max(1, 3600000 - Math.round(elapsedMs))（越快分越高）
   * - 竞速榜：score = Math.round(spentUsd / 1000)（花得越多分越高；提前清零可加固定加成分）
   */
  window.GameLeaderboard = {
    formatTime,
    getNickname() {
      try { return localStorage.getItem(NICK_KEY) || '我（本机）'; } catch (_) { return '我（本机）'; }
    },
    setNickname(name) {
      const clean = String(name || '').trim().slice(0, 12) || '我（本机）';
      try { localStorage.setItem(NICK_KEY, clean); } catch (_) {}
      [SPEED_KEY, RACE_KEY].forEach(k => {
        const list = loadList(k);
        list.forEach(item => { if (item.isMe) item.name = clean; });
        saveList(k, list);
      });
      return clean;
    },

    // Speedrun (fastest to $0)
    recordRun(ms, title, dateStr) {
      const mine = loadList(SPEED_KEY).filter(x => x && x.ms > 0);
      const entry = {
        id: 'me_s_' + Date.now(),
        name: this.getNickname(),
        ms: Math.max(100, Math.round(ms)),
        title: title || '火星头号大冤大头',
        date: dateStr || '',
        isMe: true
      };
      mine.push(entry);
      mine.sort((a, b) => a.ms - b.ms);
      saveList(SPEED_KEY, mine);
      return entry;
    },
    getPersonalBest() {
      const mine = loadList(SPEED_KEY).filter(x => x && x.ms > 0);
      if (!mine.length) return null;
      mine.sort((a, b) => a.ms - b.ms);
      return mine[0];
    },
    getAllEntries(onlyMine) {
      const mine = loadList(SPEED_KEY).filter(x => x && x.ms > 0);
      const combined = onlyMine ? mine.slice() : SPEED_SEEDS.concat(mine);
      combined.sort((a, b) => a.ms - b.ms);
      return combined.slice(0, 20);
    },
    getRankFor(ms) {
      const all = this.getAllEntries(false);
      let rank = 1;
      for (const item of all) {
        if (item.ms < ms) rank++;
        else break;
      }
      return rank;
    },

    // 60s Race (most spent in 60s; early full-clears rank on top by fastest time)
    recordRace(spentUsd, elapsedMs, cleared, title, dateStr) {
      const mine = loadList(RACE_KEY).filter(x => x && typeof x.spentUsd === 'number');
      const entry = {
        id: 'me_r_' + Date.now(),
        name: this.getNickname(),
        spentUsd: Math.max(0, Math.round(spentUsd)),
        ms: Math.max(100, Math.round(elapsedMs)),
        cleared: Boolean(cleared),
        title: title || '快乐败家新手',
        date: dateStr || '',
        isMe: true
      };
      mine.push(entry);
      mine.sort(compareRace);
      saveList(RACE_KEY, mine);
      return entry;
    },
    getRaceBest() {
      const mine = loadList(RACE_KEY).filter(x => x && typeof x.spentUsd === 'number');
      if (!mine.length) return null;
      mine.sort(compareRace);
      return mine[0];
    },
    getRaceEntries(onlyMine) {
      const mine = loadList(RACE_KEY).filter(x => x && typeof x.spentUsd === 'number');
      const combined = onlyMine ? mine.slice() : RACE_SEEDS.concat(mine);
      combined.sort(compareRace);
      return combined.slice(0, 20);
    },
    getRaceRankFor(entry) {
      const all = this.getRaceEntries(false);
      let rank = 1;
      for (const item of all) {
        if (compareRace(item, entry) < 0) rank++;
        else break;
      }
      return rank;
    },
    isBetterRace(next, prev) {
      if (!prev) return true;
      return compareRace(next, prev) < 0;
    }
  };
})();
