/* Core game loop: speedrun stopwatch, 4-tier unlocks, hold-to-buy, meme notifications & feed */
(function () {
  const $ = (id) => document.getElementById(id);
  const RACE_DURATION_MS = 60_000;
  const NW_CACHE_KEY = 'musk_mall_nw_cache_v2';
  const NW_CACHE_TTL_MS = 30 * 60 * 1000;
  const DEFAULT_LIVE_NW_URLS = [
    'https://cdn.jsdelivr.net/gh/komed3/rtb-api@main/api/profile/elon-musk/latest',
    'https://fastly.jsdelivr.net/gh/komed3/rtb-api@main/api/profile/elon-musk/latest',
    'https://forbes400.onrender.com/api/forbes400/getAllBillionaires?limit=5'
  ];

  // Runtime state
  let config = Object.assign({}, window.DEFAULT_NETWORTH);
  let activeScreen = 'home'; // 'home' | 'game'
  let homeSubTab = 'main'; // 'main' | 'hot'
  let selectedHomeMode = 'race'; // 'race' | 'speedrun' | 'free'
  let mode = 'race'; // 'race' | 'speedrun' | 'free'
  let lbMode = 'race'; // 'race' | 'speedrun'
  let isCNY = false;
  let activeTab = 'shop';
  let activeCat = 'all';
  let mult = 10; // 1 | 10 | 100 | 'max' (race: locked 1; speedrun: max 100; free: includes 'max')
  let lbFilter = 'all'; // 'all' | 'mine'
  let lbExpanded = false;

  // Live net-worth sync & PDD home hero state
  let nwSyncState = 'snapshot'; // 'snapshot' | 'syncing' | 'live' | 'cached'
  let nwLoading = false;
  let nwChangePct = null;
  let nwHasLiveCache = false;
  let slashPending = false;
  let slashTimers = [];
  let pddTickerIdx = 0;
  let pddTickerClockMs = 0;
  let lastCalendarDate = '';
  let dateWatchClockMs = 0;

  // Step-by-step Mode Unlock state (Follow UP -> speedrun, Triple-Like -> free)
  const UNLOCK_FALLBACK_KEY = 'musk_mall_sanlian_v2';
  let unlockEnv = 'detecting'; // 'detecting' | 'sdk' | 'fallback'
  let unlockVerifying = false;
  let unlockModalMode = null; // 'speedrun' | 'free' | null
  let unlockState = { like: true, coin: true, fav: true, followed: true };
  let sdkAuthError = ''; // '' | 'not_logged_in' | 'denied'
  let resolvedVideoMeta = null; // { bvid, aid, title, candidates: [...] }
  let pendingReturnVerifyMode = null;
  let lastReturnVerifyTs = 0;
  let syncSanlianCardUI = () => {};

  let balance = config.netWorthUsd;
  let spentTotal = 0;
  let earnedTotal = 0;
  let bouncebackCount = 0;
  let unlockedTier = 1;
  let owned = {}; // id -> qty
  let newTierDot = {}; // tierId -> bool

  // Stopwatch & economy clock
  let runState = 'idle'; // 'idle' | 'running' | 'finished'
  let startTs = 0;
  let elapsedMs = 0;
  let eventClockMs = 0;
  let lastFrameTs = 0;
  let lastCardSyncTs = 0;
  let passiveAccum = 0;

  // Combo
  let combo = 0;
  let comboTimer = null;

  // Notifications
  let activeNotif = null;
  let nextNotifAtMs = 5500;
  let usedEventIds = new Set();
  let eventOrderLog = []; // { name, cost }

  // Lemonade clear-out flash state (probabilistic / ultra-low tail)
  let sprintFlashLeftMs = 0;
  let sprintRollClockMs = 0;
  let sprintCooldownMs = 0;

  // Feed & Hot search (live auto-refreshing shuffle-bag meme pools)
  let hotItems = [];
  let feedPosts = [];
  let hotBag = [];
  let postBag = [];
  let homeHotClockMs = 0;
  let homePostClockMs = 0;
  let lastFinishSummary = null;

  // Hold-to-repeat handle
  let holdDelay = null;
  let holdInterval = null;

  // Cached card element references
  const cardEls = new Map();

  // Confetti particles
  let confettiParts = [];
  let confettiRaf = null;

  function escHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /* ---------- Formatting helpers ---------- */
  function fmtExact(usd) {
    const val = Math.round(isCNY ? usd * config.usdToCny : usd);
    return (isCNY ? '¥' : '$') + val.toLocaleString('en-US');
  }

  function fmtShort(usd) {
    const abs = Math.abs(usd);
    const val = isCNY ? abs * config.usdToCny : abs;
    const sym = isCNY ? '¥' : '$';
    if (val >= 1e12) return sym + (val / 1e12).toFixed(2).replace(/\.00$/, '') + '万亿';
    if (val >= 1e8) return sym + (val / 1e8).toFixed(val >= 1e10 ? 0 : 1).replace(/\.0$/, '') + '亿';
    if (val >= 1e4) return sym + (val / 1e4).toFixed(val >= 1e6 ? 0 : 1).replace(/\.0$/, '') + '万';
    return sym + Math.round(val).toLocaleString('en-US');
  }

  function fmtQty(n) {
    if (n >= 1e8) return (n / 1e8).toFixed(1).replace(/\.0$/, '') + '亿';
    if (n >= 1e4) return (n / 1e4).toFixed(n >= 1e6 ? 0 : 1).replace(/\.0$/, '') + '万';
    return Math.round(n).toLocaleString('en-US');
  }

  function formatDeltaLabel(rawLabel) {
    return rawLabel.replace(/\(([-+])\$(\d+(?:\.\d+)?)亿\)/g, (_, sign, numStr) => {
      const usd = Number(numStr) * 1e8;
      return `(${sign}${fmtShort(usd)})`;
    });
  }

  /* ---------- Toast ---------- */
  function showToast(msg, dur) {
    const host = $('toastHost');
    const el = document.createElement('div');
    el.className = 'toast-pill';
    el.textContent = msg;
    host.innerHTML = '';
    host.appendChild(el);
    clearTimeout(host._t);
    host._t = setTimeout(() => {
      if (el.parentNode) el.remove();
    }, dur || 1800);
  }

  /* ---------- Net-worth snapshot & real-time live sync ---------- */
  function getTodayIsoDate() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function getTodayShortDate() {
    return getTodayIsoDate().slice(5).replace('-', '.');
  }

  function toIsoDate(val) {
    if (!val && val !== 0) return '';
    if (typeof val === 'string') {
      const m = val.trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
      if (m) return `${m[1]}-${m[2]}-${m[3]}`;
      const num = Number(val);
      if (Number.isFinite(num) && num > 1e9) val = num;
    }
    if (typeof val === 'number' && Number.isFinite(val)) {
      const ms = val > 1e12 ? val : val * 1000;
      const d = new Date(ms);
      if (!Number.isNaN(d.getTime())) {
        return d.toISOString().slice(0, 10);
      }
    }
    return '';
  }

  function compareIsoDate(a, b) {
    const da = toIsoDate(a);
    const db = toIsoDate(b);
    if (!da && !db) return 0;
    if (!da) return -1;
    if (!db) return 1;
    return da === db ? 0 : (da > db ? 1 : -1);
  }

  function normalizeUsdWorth(raw) {
    const n = Number(raw);
    if (!Number.isFinite(n) || n <= 0) return 0;
    // Forbes RTB & komed3/rtb-api store values in millions USD (e.g. 918100 -> $918.1B)
    const usd = n < 1e8 ? Math.round(n * 1e6) : Math.round(n);
    return (usd >= 1e10 && usd <= 1e14) ? usd : 0;
  }

  function parseLiveNetWorthPayload(raw) {
    if (!raw || typeof raw !== 'object') return null;

    // 1. Custom / local networth.json format
    if (typeof raw.netWorthUsd === 'number') {
      const usd = normalizeUsdWorth(raw.netWorthUsd);
      if (!usd) return null;
      return {
        netWorthUsd: usd,
        date: toIsoDate(raw.date),
        source: typeof raw.source === 'string' ? raw.source : '实时身价源',
        passivePerSecUsd: typeof raw.passivePerSecUsd === 'number' ? raw.passivePerSecUsd : undefined,
        usdToCny: typeof raw.usdToCny === 'number' ? raw.usdToCny : undefined,
        changePct: typeof raw.changePct === 'number' ? raw.changePct : null,
        unlockVideoBvid: typeof raw.unlockVideoBvid === 'string' ? raw.unlockVideoBvid : undefined
      };
    }

    // 2. komed3/rtb-api profile/elon-musk/latest ({ date, networth (millions), change: { pct } })
    if (typeof raw.networth === 'number') {
      const usd = normalizeUsdWorth(raw.networth);
      if (!usd) return null;
      const pct = raw.change && typeof raw.change.pct === 'number' ? raw.change.pct : null;
      return {
        netWorthUsd: usd,
        date: toIsoDate(raw.date || (raw.change && raw.change.date)),
        source: '福布斯实时榜镜像',
        changePct: pct
      };
    }

    // 3. Forbes400 array or Forbes RTB personList wrapper
    const list = Array.isArray(raw)
      ? raw
      : (raw.personList && Array.isArray(raw.personList.personsLists) ? raw.personList.personsLists : null);
    if (list && list.length) {
      const musk = list.find(item => {
        if (!item) return false;
        const uri = String(item.uri || '').toLowerCase();
        const name = String(item.personName || (item.person && item.person.name) || '').toLowerCase();
        return uri === 'elon-musk' || name.includes('elon musk');
      });
      if (musk) {
        const usd = normalizeUsdWorth(musk.finalWorth ?? musk.estWorthPrev);
        if (!usd) return null;
        let pct = null;
        const prevUsd = normalizeUsdWorth(musk.estWorthPrev);
        if (prevUsd > 0 && usd !== prevUsd) {
          pct = Number((((usd - prevUsd) / prevUsd) * 100).toFixed(2));
        }
        return {
          netWorthUsd: usd,
          date: toIsoDate(musk.timestamp || musk.date || raw.date),
          source: '福布斯实时榜',
          changePct: pct
        };
      }
    }

    return null;
  }

  function applyNetWorthData(data, stateLabel) {
    if (!data || typeof data.netWorthUsd !== 'number' || data.netWorthUsd < 1e10) return false;
    const diff = data.netWorthUsd - config.netWorthUsd;
    const next = Object.assign({}, config);
    next.netWorthUsd = Math.round(data.netWorthUsd);
    if (data.date) next.date = data.date;
    if (data.source) next.source = data.source;
    if (typeof data.passivePerSecUsd === 'number' && data.passivePerSecUsd > 0) {
      next.passivePerSecUsd = Math.round(data.passivePerSecUsd);
    }
    if (typeof data.usdToCny === 'number' && data.usdToCny > 1) {
      next.usdToCny = data.usdToCny;
    }
    if (Array.isArray(data.liveApiUrls)) {
      next.liveApiUrls = data.liveApiUrls;
    }
    if (typeof data.unlockVideoBvid === 'string' && data.unlockVideoBvid.trim()) {
      const cleanedBv = data.unlockVideoBvid.trim();
      if (next.unlockVideoBvid !== cleanedBv) {
        next.unlockVideoBvid = cleanedBv;
        resolvedVideoMeta = null;
      }
    }
    config = next;
    if (typeof data.changePct === 'number' && Number.isFinite(data.changePct)) {
      nwChangePct = data.changePct;
    }
    if (stateLabel) nwSyncState = stateLabel;
    if (spentTotal === 0 && Math.abs(diff) > 0) {
      balance = Math.max(0, balance + diff);
      updateBalanceUI();
    }
    updateNetWorthMeta();
    return true;
  }

  async function fetchJsonWithTimeout(url, timeoutMs, bustCache) {
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), timeoutMs || 4500) : null;
    try {
      const isRel = !/^https?:\/\//i.test(url);
      let target = url;
      if (bustCache) {
        target += (target.includes('?') ? '&' : '?') + (isRel ? 'refresh=1&_t=' : '_t=') + Date.now();
      }
      const res = await fetch(target, {
        cache: 'no-cache',
        mode: isRel ? 'same-origin' : 'cors',
        signal: ctrl ? ctrl.signal : undefined
      });
      if (!res.ok) return null;
      const ct = String(res.headers.get('content-type') || '').toLowerCase();
      if (ct.includes('text/html') || ct.includes('javascript')) return null;
      const text = await res.text();
      if (!text || text.trim()[0] === '<') return null;
      return JSON.parse(text);
    } catch (_) {
      return null;
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  async function loadDailyNetWorth(forceRefresh) {
    if (nwLoading) return;
    nwLoading = true;
    const prevState = nwSyncState;
    if (forceRefresh) {
      nwSyncState = 'syncing';
      updateNetWorthMeta();
    }

    let updatedLive = false;
    let sawStale = false;

    try {
      // 1. Local bundled daily snapshot (never blocked by CSP)
      try {
        const localRes = await fetch('./data/networth.json', { cache: 'no-cache' });
        if (localRes.ok) {
          const localData = await localRes.json();
          if (localData && typeof localData.netWorthUsd === 'number' && compareIsoDate(localData.date, config.date) >= 0) {
            applyNetWorthData(localData, forceRefresh ? 'syncing' : (nwHasLiveCache ? 'cached' : 'snapshot'));
          } else if (localData && Array.isArray(localData.liveApiUrls)) {
            config.liveApiUrls = localData.liveApiUrls;
          }
        }
      } catch (_) {}

      // 2. Fresh localStorage cache (avoids redundant remote hits on reload)
      if (!forceRefresh) {
        try {
          const rawCache = localStorage.getItem(NW_CACHE_KEY);
          if (rawCache) {
            const cached = JSON.parse(rawCache);
            if (
              cached &&
              cached.savedAt &&
              Date.now() - cached.savedAt < NW_CACHE_TTL_MS &&
              cached.date === getTodayIsoDate() &&
              compareIsoDate(cached.date, config.date) >= 0 &&
              cached.netWorthUsd >= 1e10
            ) {
              nwHasLiveCache = true;
              applyNetWorthData(cached, 'cached');
              nwLoading = false;
              return;
            }
          }
        } catch (_) {}
      }

      // 3. Query same-origin edge function first (fast path on EdgeOne / Cloudflare Pages)
      const isHttp = typeof location !== 'undefined' && /^https?:$/i.test(location.protocol);
      let best = null;
      if (isHttp) {
        const edgeRaw = await fetchJsonWithTimeout('./api/networth', 6000, Boolean(forceRefresh));
        const edgeParsed = parseLiveNetWorthPayload(edgeRaw);
        if (edgeParsed) {
          if (compareIsoDate(edgeParsed.date, config.date) >= 0) {
            best = edgeParsed;
          } else {
            sawStale = true;
          }
        }
      }

      // 4. Fallback: query custom liveApiUrls & public mirrors in parallel (bounded by single timeout)
      if (!best) {
        const customUrls = Array.isArray(config.liveApiUrls)
          ? config.liveApiUrls
              .filter(u => typeof u === 'string' && /^(https?:\/\/|\.\/|\/)/i.test(u.trim()))
              .map(u => u.trim())
          : [];
        const candidates = customUrls.concat(DEFAULT_LIVE_NW_URLS);

        const results = await Promise.allSettled(
          candidates.map((url, idx) =>
            fetchJsonWithTimeout(url, 3800, Boolean(forceRefresh))
              .then(raw => ({ idx, parsed: parseLiveNetWorthPayload(raw) }))
          )
        );

        let bestIdx = Infinity;
        for (const r of results) {
          if (r.status !== 'fulfilled' || !r.value || !r.value.parsed) continue;
          const { idx, parsed } = r.value;
          // Strict freshness guard: never let an outdated mirror downgrade today's snapshot
          if (compareIsoDate(parsed.date, config.date) < 0) {
            sawStale = true;
            continue;
          }
          const cmp = best ? compareIsoDate(parsed.date, best.date) : 1;
          if (cmp > 0 || (cmp === 0 && idx < bestIdx)) {
            best = parsed;
            bestIdx = idx;
          }
        }
      }

      if (best) {
        nwHasLiveCache = true;
        applyNetWorthData(best, 'live');
        updatedLive = true;
        try {
          localStorage.setItem(NW_CACHE_KEY, JSON.stringify({
            netWorthUsd: best.netWorthUsd,
            date: best.date || config.date,
            source: best.source,
            usdToCny: best.usdToCny,
            changePct: best.changePct,
            savedAt: Date.now()
          }));
        } catch (_) {}
      }
    } finally {
      nwLoading = false;
      if (!updatedLive) {
        nwSyncState = nwHasLiveCache ? 'cached' : (prevState === 'live' ? 'live' : 'snapshot');
        updateNetWorthMeta();
      }
      if (forceRefresh) {
        const todayShort = getTodayShortDate();
        const baseShort = (config.date || '').slice(5).replace('-', '.') || todayShort;
        if (updatedLive) {
          showToast(`已同步 ${todayShort} 实时身价：${fmtExact(config.netWorthUsd)}`, 2200);
        } else if (sawStale) {
          showToast(`今日 ${todayShort} · 公开镜像暂未更新，使用 ${baseShort} 福布斯基准`, 2400);
        } else {
          showToast(`今日 ${todayShort} · 实时源暂不可达，使用 ${baseShort} 福布斯基准`, 2400);
        }
      }
    }
  }

  function updateNetWorthMeta() {
    const todayIso = getTodayIsoDate();
    const todayShort = getTodayShortDate();
    lastCalendarDate = todayIso;

    $('freeDateLabel').textContent = `马斯克今日身价 · ${todayShort}`;

    const isLive = nwSyncState === 'live' || nwSyncState === 'cached';
    const isSyncing = nwSyncState === 'syncing';
    const pill = $('homeSyncPill');
    if (pill) {
      pill.classList.toggle('is-live', isLive);
      pill.classList.toggle('is-syncing', isSyncing);
    }
    const dateEl = $('homeDateLabel');
    if (dateEl) {
      if (isSyncing) dateEl.textContent = '同步中...';
      else if (isLive) dateEl.textContent = `实时 ${todayShort}`;
      else dateEl.textContent = `今日 ${todayShort}`;
    }

    const balLabel = $('pddBalLabel');
    if (balLabel) {
      balLabel.textContent = isLive ? `马斯克实时身价 · ${todayShort}` : `马斯克今日身价 · ${todayShort}`;
    }

    if (isLive) {
      $('nwInfoText').textContent = `${config.source}（${todayIso} · 已实时同步）· 本地试玩榜`;
    } else if (config.date && config.date !== todayIso) {
      $('nwInfoText').textContent = `${config.source}（基准 ${config.date} · 今日 ${todayShort}）· 本地试玩榜`;
    } else {
      $('nwInfoText').textContent = `${config.source}（${todayIso} 基准）· 本地试玩榜`;
    }
    renderHomeHero();
  }

  function getPddTickerLines() {
    const earned3s = fmtShort(config.passivePerSecUsd * 3);
    const earned10s = fmtShort(config.passivePerSecUsd * 10);
    const cut50 = fmtShort(50);
    const rem001 = fmtShort(Math.max(1, config.netWorthUsd * 0.0001));
    return [
      `小王刚砍掉 ${cut50}，利息又涨 ${earned3s}`,
      `火星手速怪 发呆 3 秒，首富又多赚 ${earned3s}`,
      `玄学提示：一键三连 + 关注 UP，手速疑似提升 200%`,
      `阿珍邀请 8,000 位好友助力，进度条纹丝不动`,
      `雪王大股东 狂买 999 杯柠檬水，还差 0.01%`,
      `黑卡冒烟侠 刚砍一刀，首富 10 秒回血 ${earned10s}`,
      `老板玩爽了别忘给「AI神魔东西」点个三连关注～`,
      `提示：所谓「最后 0.01%」其实还有约 ${rem001}`
    ];
  }

  function renderPddTicker(animate) {
    const el = $('pddTickerText');
    if (!el) return;
    const lines = getPddTickerLines();
    const text = lines[pddTickerIdx % lines.length];
    el.textContent = text;
    if (animate) {
      el.classList.remove('is-swap');
      void el.offsetWidth;
      el.classList.add('is-swap');
    }
  }

  /* ---------- Step-by-Step Mode Unlock (Toy SDK + External/Preview Fallback) ---------- */
  function getUnlockCfg() {
    const base = window.TOY_UNLOCK_CONFIG || { authorMid: '508370718', authorName: 'AI神魔东西', videoBvid: '' };
    const bvid = (config && config.unlockVideoBvid) || base.videoBvid || '';
    return {
      authorMid: String(base.authorMid || '508370718'),
      authorName: String(base.authorName || 'AI神魔东西'),
      videoBvid: String(bvid).trim()
    };
  }

  function isTripleDone() {
    return Boolean(unlockState.like && unlockState.coin && unlockState.fav);
  }

  function isModeUnlocked(m) {
    return true;
  }

  function loadFallbackUnlockState() {
    try {
      const saved = JSON.parse(localStorage.getItem(UNLOCK_FALLBACK_KEY) || 'null');
      if (saved && typeof saved === 'object') {
        unlockState.like = true;
        unlockState.coin = true;
        unlockState.fav = true;
        unlockState.followed = true;
      }
    } catch (_) {}
  }

  function saveFallbackUnlockState() {
    if (unlockEnv !== 'fallback') return;
    try {
      localStorage.setItem(UNLOCK_FALLBACK_KEY, JSON.stringify(unlockState));
    } catch (_) {}
  }

  function pulseModeUnlocked(m) {
    const btn = document.querySelector(`#pddModeSwitch .pdd-mode-btn[data-pick-mode="${m}"]`);
    if (!btn) return;
    btn.classList.remove('is-just-unlocked');
    void btn.offsetWidth;
    btn.classList.add('is-just-unlocked');
  }

  function shakeLockedModeBtn(m) {
    const btn = document.querySelector(`#pddModeSwitch .pdd-mode-btn[data-pick-mode="${m}"]`);
    if (!btn) return;
    btn.classList.remove('is-lock-shake');
    void btn.offsetWidth;
    btn.classList.add('is-lock-shake');
  }

  function syncModeLockButtons() {
    const speedUnlocked = isModeUnlocked('speedrun');
    const freeUnlocked = isModeUnlocked('free');

    const speedBtn = document.querySelector('#pddModeSwitch .pdd-mode-btn[data-pick-mode="speedrun"]');
    if (speedBtn) {
      speedBtn.classList.toggle('is-locked', !speedUnlocked);
      speedBtn.setAttribute('aria-description', speedUnlocked ? '已解锁' : '关注 UP 主解锁');
    }
    const freeBtn = document.querySelector('#pddModeSwitch .pdd-mode-btn[data-pick-mode="free"]');
    if (freeBtn) {
      freeBtn.classList.toggle('is-locked', !freeUnlocked);
      freeBtn.setAttribute('aria-description', freeUnlocked ? '已解锁' : '视频一键三连解锁');
    }

    const pb = window.GameLeaderboard.getPersonalBest();
    const speedSub = $('homePbSpeed');
    if (speedSub) {
      speedSub.textContent = speedUnlocked
        ? (pb ? `最快 ${window.GameLeaderboard.formatTime(pb.ms)}` : '最快到 $0')
        : '关注UP解锁';
    }
    const freeSub = $('homeSubFree');
    if (freeSub) {
      freeSub.textContent = freeUnlocked ? '不计时扫光' : '三连解锁';
    }

    if (!isModeUnlocked(selectedHomeMode)) {
      selectedHomeMode = 'race';
      document.querySelectorAll('#pddModeSwitch .pdd-mode-btn').forEach(btn => {
        const on = btn.dataset.pickMode === 'race';
        btn.classList.toggle('active', on);
        btn.setAttribute('aria-checked', on ? 'true' : 'false');
      });
      const hint = $('pddModeHint');
      if (hint) hint.textContent = '竞速 · 无倍率 · 60 秒比谁花得最多（长按连发）';
    }
  }

  function setUmFeedback(text, isOk) {
    const el = $('umFeedback');
    if (!el) return;
    if (!text) {
      el.textContent = '';
      el.classList.add('hidden');
      el.classList.remove('is-ok');
      return;
    }
    el.textContent = text;
    el.classList.remove('hidden');
    el.classList.toggle('is-ok', Boolean(isOk));
  }

  function renderUnlockModal() {
    const modal = $('unlockModal');
    if (!modal || modal.classList.contains('hidden') || !unlockModalMode) return;
    const cfg = getUnlockCfg();
    const isSdk = unlockEnv === 'sdk';
    const isSpeed = unlockModalMode === 'speedrun';

    $('umBadge').textContent = isSpeed ? '关注 UP 主解锁' : '视频三连解锁';
    const envChip = $('umEnvChip');
    if (envChip) {
      envChip.textContent = isSdk ? 'B站官方校验' : '端外 / 预览体验';
      envChip.classList.toggle('is-fallback', !isSdk);
    }

    $('umTitle').textContent = isSpeed ? '解锁「极速清零」模式' : '解锁「自由模式」';
    $('umDesc').textContent = isSpeed
      ? '正计时冲击全站最快清零榜，最高可开 ×100 败家倍率！'
      : '24 件全阶黑卡直接开放，不计时独享「扫光」倍率！';

    $('umFollowBox').classList.toggle('hidden', !isSpeed);
    $('umTripleBox').classList.toggle('hidden', isSpeed);

    if (isSpeed) {
      const st = $('umFollowState');
      st.textContent = unlockState.followed ? '已关注 ✓' : '未关注';
      st.classList.toggle('is-ok', unlockState.followed);
      $('umFollowHint').textContent = isSdk
        ? `点击下方前往关注「${cfg.authorName}」，返回本页自动验证解锁`
        : `端外 / 预览模式：点击下方按钮前往 UP 主页并立即解锁体验（B站 Toy 正式版将真实校验关注状态）`;
    } else {
      const vLbl = $('umVideoLabel');
      if (vLbl) {
        if (resolvedVideoMeta && resolvedVideoMeta.title) {
          vLbl.textContent = resolvedVideoMeta.title;
        } else if (resolvedVideoMeta && resolvedVideoMeta.bvid) {
          vLbl.textContent = resolvedVideoMeta.bvid;
        } else if (cfg.videoBvid) {
          vLbl.textContent = cfg.videoBvid;
        } else {
          vLbl.textContent = isSdk ? 'UP 主关联/最新视频' : '点亮三连体验解锁';
        }
      }
      const map = [
        ['like', 'umStLike'],
        ['coin', 'umStCoin'],
        ['fav', 'umStFav']
      ];
      map.forEach(([k, stId]) => {
        const ok = Boolean(unlockState[k]);
        const btn = document.querySelector(`#umTripleGrid .um-tri-item[data-um-tri="${k}"]`);
        if (btn) btn.classList.toggle('is-ok', ok);
        const stEl = $(stId);
        if (stEl) stEl.textContent = ok ? '已完成 ✓' : (isSdk ? '未完成' : '点我点亮');
      });
      $('umTripleHint').textContent = isSdk
        ? '在视频页完成点赞、投币、收藏后返回本页，将自动校验解锁'
        : '端外 / 预览模式：点亮上方三项或点下方按钮即可体验解锁（B站 Toy 正式版将真实校验视频三连）';
    }

    const actBtn = $('btnUmAction');
    const verBtn = $('btnUmVerify');
    if (isSdk) {
      actBtn.textContent = isSpeed
        ? `+ 去关注 UP 主（${cfg.authorName}）`
        : '去视频页一键三连 ›';
      verBtn.classList.remove('hidden');
      verBtn.disabled = unlockVerifying;
      verBtn.textContent = unlockVerifying ? '正在同步 B 站状态...' : '我已完成，立即验证解锁';
    } else {
      actBtn.textContent = isSpeed
        ? `+ 关注「${cfg.authorName}」并解锁极速清零`
        : '点亮一键三连并解锁自由模式';
      verBtn.classList.add('hidden');
    }

    $('umFootNote').textContent = isSpeed
      ? '视频三连可解锁「自由模式」· 也可先玩「60秒限时」'
      : '关注 UP 可解锁「极速清零」· 也可先玩「60秒限时」';
  }

  function openUnlockModal(targetMode) {
    if (targetMode !== 'speedrun' && targetMode !== 'free') return;
    unlockModalMode = targetMode;
    setUmFeedback('');
    $('unlockModal').classList.remove('hidden');
    renderUnlockModal();
    if (unlockEnv === 'sdk' && !unlockVerifying) {
      verifyViaToySdk({ wantMode: targetMode, silent: true });
    }
  }

  function closeUnlockModal() {
    unlockModalMode = null;
    setUmFeedback('');
    $('unlockModal').classList.add('hidden');
  }

  function handleUnlockTransition(prevFollowed, prevTriple, preferMode) {
    const nowFollowed = Boolean(unlockState.followed);
    const nowTriple = isTripleDone();
    let unlockedNow = null;

    if (!prevFollowed && nowFollowed) {
      pulseModeUnlocked('speedrun');
      unlockedNow = 'speedrun';
    }
    if (!prevTriple && nowTriple) {
      pulseModeUnlocked('free');
      if (!unlockedNow || preferMode === 'free') unlockedNow = 'free';
    }
    if (pendingReturnVerifyMode && isModeUnlocked(pendingReturnVerifyMode)) {
      pendingReturnVerifyMode = null;
    }

    syncModeLockButtons();
    syncSanlianCardUI();
    renderUnlockModal();

    if (unlockedNow) {
      window.GameAudio.playUnlock();
      launchConfetti(64);
      const chosen = (preferMode && isModeUnlocked(preferMode)) ? preferMode : unlockedNow;
      if (unlockModalMode && isModeUnlocked(unlockModalMode)) {
        const openedFor = unlockModalMode;
        closeUnlockModal();
        setSelectedHomeMode(openedFor, true);
        showToast(
          openedFor === 'speedrun'
            ? '🎉 验证通过！已解锁「极速清零」模式'
            : '🎉 感谢一键三连！已解锁「自由模式」',
          2600
        );
      } else {
        setSelectedHomeMode(chosen, true);
        if (!prevFollowed && nowFollowed && !prevTriple && nowTriple) {
          showToast('🎉 已全部解锁「极速清零」与「自由模式」！', 2600);
        } else if (chosen === 'speedrun') {
          showToast('🎉 已关注 UP 主！「极速清零」模式已解锁', 2400);
        } else {
          showToast('🎉 感谢一键三连！「自由模式」已解锁', 2400);
        }
      }
    }
  }

  function parseFollowFromRelation(res) {
    if (!res || typeof res !== 'object') return false;
    const d = (res.data && typeof res.data === 'object') ? res.data : res;
    if (typeof d.isFollowing === 'boolean') return d.isFollowing;
    if (typeof d.is_following === 'boolean') return d.is_following;
    if (typeof d.following === 'boolean') return d.following;
    if (typeof d.followed === 'boolean') return d.followed;
    if (typeof d.isFollow === 'boolean') return d.isFollow;
    if (typeof d.is_follow === 'boolean') return d.is_follow;
    const attr = Number(d.attribute ?? d.relation ?? d.status_code);
    if (attr === 2 || attr === 6) return true;
    if (d.status === 'followed' || d.relation === 'following' || d.relation === 'mutual') return true;
    return false;
  }

  function parseTripleFromActions(res) {
    const out = { like: false, coin: false, fav: false };
    if (!res || typeof res !== 'object') return out;
    const items = Array.isArray(res.items)
      ? res.items
      : (res.data && Array.isArray(res.data.items)
        ? res.data.items
        : (Array.isArray(res.list)
          ? res.list
          : (res.data && Array.isArray(res.data.list)
            ? res.data.list
            : (Array.isArray(res) ? res : [res.data || res]))));
    let bestScore = -1;
    for (const it of items) {
      if (!it || typeof it !== 'object') continue;
      const like = Boolean(it.liked ?? it.like ?? it.is_liked ?? it.isLiked ?? (Number(it.like_state) === 1));
      const coinNum = Number(it.coinCount ?? it.coin_count ?? it.coins ?? it.coin ?? 0);
      const coin = Boolean(it.coined ?? it.is_coined ?? it.isCoined ?? (Number.isFinite(coinNum) && coinNum > 0));
      const fav = Boolean(it.favorited ?? it.fav ?? it.is_favorited ?? it.isFavorited ?? it.collected ?? it.is_collected ?? (Number(it.fav_state) === 1));
      const score = (like ? 1 : 0) + (coin ? 1 : 0) + (fav ? 1 : 0);
      if (score > bestScore) {
        bestScore = score;
        out.like = like;
        out.coin = coin;
        out.fav = fav;
      }
      if (score === 3) break;
    }
    return out;
  }

  async function resolveUnlockVideos() {
    if (resolvedVideoMeta && resolvedVideoMeta.candidates && resolvedVideoMeta.candidates.length) {
      return resolvedVideoMeta;
    }
    // 1. Check URL ?bvid= or ?aid=
    try {
      const qs = new URLSearchParams(location.search || '');
      const qBv = (qs.get('bvid') || '').trim();
      if (/^BV[0-9A-Za-z]{10}$/.test(qBv)) {
        resolvedVideoMeta = { bvid: qBv, aid: 0, title: '', candidates: [{ bvid: qBv }] };
        return resolvedVideoMeta;
      }
      const qAid = Number(qs.get('aid'));
      if (Number.isSafeInteger(qAid) && qAid > 0) {
        resolvedVideoMeta = { bvid: '', aid: qAid, title: '', candidates: [{ aid: qAid }] };
        return resolvedVideoMeta;
      }
    } catch (_) {}

    // 2. Check configured videoBvid (js/data.js or data/networth.json)
    const cfg = getUnlockCfg();
    if (cfg.videoBvid) {
      if (/^BV[0-9A-Za-z]{10}$/.test(cfg.videoBvid)) {
        resolvedVideoMeta = { bvid: cfg.videoBvid, aid: 0, title: '', candidates: [{ bvid: cfg.videoBvid }] };
        return resolvedVideoMeta;
      }
      const nAid = Number(cfg.videoBvid);
      if (Number.isSafeInteger(nAid) && nAid > 0) {
        resolvedVideoMeta = { bvid: '', aid: nAid, title: '', candidates: [{ aid: nAid }] };
        return resolvedVideoMeta;
      }
    }

    // 3. Dynamically query the UP's recent published videos via Toy SDK (cached per session)
    if (window.toy && typeof window.toy.getAuthorVideoRange === 'function') {
      try {
        const nowSec = Math.floor(Date.now() / 1000);
        const raw = await window.toy.getAuthorVideoRange({ start: nowSec - 180 * 86400, end: nowSec });
        const list = Array.isArray(raw && raw.items)
          ? raw.items
          : (Array.isArray(raw && raw.videos)
            ? raw.videos
            : (Array.isArray(raw && raw.list)
              ? raw.list
              : (raw && raw.data && Array.isArray(raw.data.items)
                ? raw.data.items
                : (raw && raw.data && Array.isArray(raw.data.list)
                  ? raw.data.list
                  : (Array.isArray(raw) ? raw : [])))));
        const candidates = [];
        let firstBvid = '';
        let firstAid = 0;
        let firstTitle = '';
        for (const v of list) {
          if (!v || typeof v !== 'object') continue;
          const bv = typeof v.bvid === 'string' ? v.bvid.trim() : '';
          const aid = Number(v.aid);
          if (/^BV[0-9A-Za-z]{10}$/.test(bv)) {
            candidates.push({ bvid: bv });
            if (!firstBvid) {
              firstBvid = bv;
              firstAid = Number.isSafeInteger(aid) && aid > 0 ? aid : 0;
              firstTitle = String(v.title || '').trim();
            }
          } else if (Number.isSafeInteger(aid) && aid > 0) {
            candidates.push({ aid });
            if (!firstAid && !firstBvid) {
              firstAid = aid;
              firstTitle = String(v.title || '').trim();
            }
          }
          if (candidates.length >= 5) break;
        }
        if (candidates.length) {
          resolvedVideoMeta = { bvid: firstBvid, aid: firstAid, title: firstTitle, candidates };
          return resolvedVideoMeta;
        }
      } catch (_) {}
    }

    return null;
  }

  function isToyUnsupportedErr(err) {
    if (!err) return false;
    const t = String(err.type || '').toLowerCase();
    const msg = String(err.message || '').toLowerCase();
    return t === 'unsupported' || t === 'timeout' || msg.includes('toy id is not available') || msg.includes('unsupported');
  }

  function isToyAuthErr(err, res) {
    if (res && (res.status === 'unauthorized' || res.status === 'denied')) return res.status;
    if (!err) return '';
    const t = String(err.type || '').toLowerCase();
    if (t === 'not_logged_in' || Number(err.code) === -101) return 'not_logged_in';
    if (t === 'no_permission' || t === 'denied') return 'denied';
    return '';
  }

  async function verifyViaToySdk(opts) {
    const o = opts || {};
    if (unlockVerifying || !window.toy) return false;
    unlockVerifying = true;
    sdkAuthError = '';
    renderUnlockModal();

    const prevFollowed = Boolean(unlockState.followed);
    const prevTriple = isTripleDone();
    let sawUnsupported = false;
    let sawRealSdkReply = false;
    let videoMissing = false;

    try {
      // 1. Check author follow relation
      try {
        const relRes = await window.toy.getAuthorRelation();
        if (relRes && relRes.status === 'unsupported') {
          sawUnsupported = true;
        } else {
          const authSt = isToyAuthErr(null, relRes);
          if (authSt) {
            sdkAuthError = authSt;
            sawRealSdkReply = true;
          } else {
            sawRealSdkReply = true;
            unlockState.followed = parseFollowFromRelation(relRes);
          }
        }
      } catch (err) {
        const authSt = isToyAuthErr(err, null);
        if (authSt) {
          sdkAuthError = authSt;
          sawRealSdkReply = true;
        } else if (isToyUnsupportedErr(err)) {
          sawUnsupported = true;
        }
      }

      // If probe says unsupported (external web / preview / unsupported mobile browser), switch cleanly to fallback
      if (sawUnsupported && !sawRealSdkReply) {
        unlockEnv = 'fallback';
        loadFallbackUnlockState();
        syncModeLockButtons();
        syncSanlianCardUI();
        renderUnlockModal();
        return false;
      }

      unlockEnv = 'sdk';

      // 2. Check video triple-like (点赞 / 投币 / 收藏) if logged in & authorized
      if (!sdkAuthError && typeof window.toy.getVideoUserActions === 'function') {
        const meta = await resolveUnlockVideos();
        if (meta && meta.candidates && meta.candidates.length) {
          try {
            const actRes = await window.toy.getVideoUserActions({ videos: meta.candidates });
            if (actRes && actRes.status !== 'unsupported') {
              const authSt = isToyAuthErr(null, actRes);
              if (authSt) {
                sdkAuthError = authSt;
              } else {
                const tri = parseTripleFromActions(actRes);
                unlockState.like = tri.like;
                unlockState.coin = tri.coin;
                unlockState.fav = tri.fav;
              }
            }
          } catch (err) {
            const authSt = isToyAuthErr(err, null);
            if (authSt) sdkAuthError = authSt;
          }
        } else {
          videoMissing = true;
        }
      }
    } finally {
      unlockVerifying = false;
    }

    handleUnlockTransition(prevFollowed, prevTriple, o.wantMode);

    // Give clear human feedback if user explicitly clicked Verify (or returned from Bilibili) and mode is still locked
    if (!o.silent && unlockModalMode && !isModeUnlocked(unlockModalMode)) {
      const cfg = getUnlockCfg();
      if (sdkAuthError === 'not_logged_in' || sdkAuthError === 'unauthorized') {
        setUmFeedback('请先登录 B 站账号，完成关注/三连后再点击验证哦～', false);
      } else if (sdkAuthError === 'denied') {
        setUmFeedback('需要允许读取关注/三连状态才能验证，请重新点击验证并同意授权～', false);
      } else if (unlockModalMode === 'speedrun') {
        setUmFeedback(`暂未检测到关注「${cfg.authorName}」，点完关注后约 1–3 秒再点一次验证即可`, false);
      } else if (videoMissing) {
        setUmFeedback('暂未拉取到绑定视频，请前往 UP 主主页为最新视频完成三连后再试', false);
      } else {
        const miss = [];
        if (!unlockState.like) miss.push('点赞');
        if (!unlockState.coin) miss.push('投币');
        if (!unlockState.fav) miss.push('收藏');
        setUmFeedback(
          miss.length
            ? `还差：${miss.join('、')}！在视频页点满三连后再点验证（约有 1–3 秒延迟）`
            : '验证已同步，请再试一次',
          false
        );
      }
    }
    return Boolean(o.wantMode && isModeUnlocked(o.wantMode));
  }

  function navigateBiliSpace() {
    const cfg = getUnlockCfg();
    const url = `https://space.bilibili.com/${cfg.authorMid}`;
    if (window.toy && typeof window.toy.navigate === 'function') {
      try {
        window.toy.navigate({ type: 'space', id: cfg.authorMid }).catch(() => {
          window.open(url, '_blank', 'noopener,noreferrer');
        });
        return;
      } catch (_) {}
    }
    window.open(url, '_blank', 'noopener,noreferrer');
  }

  function navigateBiliVideo() {
    const cfg = getUnlockCfg();
    const bv = (resolvedVideoMeta && resolvedVideoMeta.bvid) || cfg.videoBvid || '';
    const aid = (resolvedVideoMeta && resolvedVideoMeta.aid) || 0;
    const vid = bv || (aid ? `av${aid}` : '');
    if (vid) {
      const url = `https://www.bilibili.com/video/${vid}`;
      if (window.toy && typeof window.toy.navigate === 'function') {
        try {
          window.toy.navigate({ type: 'video', id: vid }).catch(() => {
            window.open(url, '_blank', 'noopener,noreferrer');
          });
          return;
        } catch (_) {}
      }
      window.open(url, '_blank', 'noopener,noreferrer');
      return;
    }
    navigateBiliSpace();
  }

  async function initToyUnlockSystem() {
    const isPreview = typeof location !== 'undefined' && /^\/toy\/preview(?:\/|$)/.test(location.pathname || '');
    const ua = typeof navigator !== 'undefined' ? (navigator.userAgent || '') : '';
    const host = typeof location !== 'undefined' ? (location.hostname || '') : '';
    let inIframe = false;
    try { inIframe = window.self !== window.top; } catch (_) { inIframe = true; }
    const mayBeToy = !isPreview && (/BiliApp/i.test(ua) || /(^|\.)bilibili\.com$/i.test(host) || inIframe);

    if (!mayBeToy) {
      unlockEnv = 'fallback';
      loadFallbackUnlockState();
      syncModeLockButtons();
      syncSanlianCardUI();
      return;
    }

    // Wait briefly for async toy-sdk.js to initialize window.toy
    const deadline = Date.now() + 1800;
    while (!window.toy && Date.now() < deadline) {
      await new Promise(r => setTimeout(r, 120));
    }

    if (!window.toy || typeof window.toy.getAuthorRelation !== 'function') {
      unlockEnv = 'fallback';
      loadFallbackUnlockState();
      syncModeLockButtons();
      syncSanlianCardUI();
      return;
    }

    // Probe real SDK silently once on boot
    await verifyViaToySdk({ silent: true });
  }

  function setSelectedHomeMode(nextMode, silent) {
    if (!['race', 'speedrun', 'free'].includes(nextMode)) return;
    if (!isModeUnlocked(nextMode)) {
      if (silent) {
        nextMode = 'race';
      } else {
        window.GameAudio.playClick();
        shakeLockedModeBtn(nextMode);
        openUnlockModal(nextMode);
        return;
      }
    }
    selectedHomeMode = nextMode;
    document.querySelectorAll('#pddModeSwitch .pdd-mode-btn').forEach(btn => {
      const on = btn.dataset.pickMode === nextMode;
      btn.classList.toggle('active', on);
      btn.setAttribute('aria-checked', on ? 'true' : 'false');
    });
    const hint = $('pddModeHint');
    if (hint) {
      if (nextMode === 'race') hint.textContent = '竞速 · 无倍率 · 60 秒比谁花得最多（长按连发）';
      else if (nextMode === 'speedrun') hint.textContent = '速通 · 正计时 · 最高 ×100 最快花到 $0';
      else hint.textContent = '自由 · 24 件全开放 · 独享「扫光」倍率';
    }
    if (!silent) window.GameAudio.playClick();
  }

  function clearSlashTimers() {
    slashTimers.forEach(t => clearTimeout(t));
    slashTimers = [];
    slashPending = false;
  }

  function spawnPddFloat(text, cls, offsetX) {
    const host = $('pddFloatHost');
    if (!host) return;
    const el = document.createElement('span');
    el.className = `pdd-float-pop tabular ${cls}`;
    el.style.marginLeft = `${offsetX || 0}px`;
    el.textContent = text;
    host.appendChild(el);
    setTimeout(() => { if (el.parentNode) el.remove(); }, 760);
  }

  function triggerSlashAndStart() {
    if (slashPending) return;
    if (!isModeUnlocked(selectedHomeMode)) {
      openUnlockModal(selectedHomeMode);
      return;
    }
    slashPending = true;
    const balEl = $('homeBalance');
    const bounceUsd = Math.max(50, config.passivePerSecUsd * 3);

    window.GameAudio.playBuy(6, false);
    spawnPddFloat(`-${fmtShort(50)}`, 'is-down', -28);
    if (balEl) {
      balEl.textContent = fmtExact(Math.max(0, config.netWorthUsd - 50));
      balEl.classList.add('is-bump');
    }

    slashTimers.push(setTimeout(() => {
      if (!slashPending) return;
      window.GameAudio.playWindfall();
      spawnPddFloat(`+${fmtShort(bounceUsd)}`, 'is-up', 26);
      if (balEl) {
        balEl.textContent = fmtExact(config.netWorthUsd);
        balEl.classList.remove('is-bump');
      }
    }, 150));

    slashTimers.push(setTimeout(() => {
      if (!slashPending) return;
      slashPending = false;
      startMode(selectedHomeMode);
    }, 360));
  }

  function setHomeSubTab(tab) {
    homeSubTab = tab === 'hot' ? 'hot' : 'main';
    $('homeScroll').classList.toggle('hidden', homeSubTab !== 'main');
    $('homeHotView').classList.toggle('hidden', homeSubTab !== 'hot');
    if (homeSubTab === 'hot') {
      const wrap = $('homeSearchWrap');
      if (wrap) wrap.classList.add('hidden');
      $('homeSearchDrop').classList.add('hidden');
      renderFeed();
    }
  }

  function renderHomeHero() {
    const balEl = $('homeBalance');
    if (balEl && !slashPending) {
      balEl.textContent = fmtExact(config.netWorthUsd);
      balEl.classList.toggle('is-cny', isCNY);
    }

    const changeEl = $('pddChangeBadge');
    if (changeEl) {
      if (typeof nwChangePct === 'number' && Number.isFinite(nwChangePct) && Math.abs(nwChangePct) >= 0.01) {
        const up = nwChangePct >= 0;
        changeEl.textContent = `今日 ${up ? '+' : ''}${nwChangePct.toFixed(2)}%`;
        changeEl.classList.remove('hidden', 'is-up', 'is-down');
        changeEl.classList.add(up ? 'is-up' : 'is-down');
      } else {
        changeEl.classList.add('hidden');
      }
    }

    const perSec = Math.round(isCNY ? config.passivePerSecUsd * config.usdToCny : config.passivePerSecUsd);
    $('homePassive').textContent = `+${isCNY ? '¥' : '$'}${perSec.toLocaleString('en-US')}/秒`;
    $('homeEquiv').textContent = isCNY
      ? `约合 $${(config.netWorthUsd / 1e8).toFixed(0)} 亿`
      : `约合 ¥${((config.netWorthUsd * config.usdToCny) / 1e12).toFixed(2)} 万亿`;
    $('btnHomeCurrency').textContent = isCNY ? '切 $' : '切 ¥';

    const remEl = $('pddRemainTip');
    if (remEl) {
      const rem001 = Math.max(1, config.netWorthUsd * 0.0001);
      remEl.textContent = `还差 0.01%（约 ${fmtShort(rem001)}）`;
    }

    const rb = window.GameLeaderboard.getRaceBest();
    $('homePbRace').textContent = rb
      ? (rb.cleared ? `清零 ${window.GameLeaderboard.formatTime(rb.ms)}` : `最高 ${fmtShort(rb.spentUsd)}`)
      : '比谁花得多';

    syncModeLockButtons();
    renderPddTicker(false);
  }

  /* ---------- Confetti ---------- */
  function launchConfetti(count) {
    const canvas = $('confettiCanvas');
    const rect = $('appScreen').getBoundingClientRect();
    canvas.width = rect.width;
    canvas.height = rect.height;
    const colors = ['#FDE047', '#FB7299', '#FF5A1F', '#FF2E4D', '#38BDF8', '#4ADE80', '#F2D08B'];
    for (let i = 0; i < (count || 70); i++) {
      confettiParts.push({
        x: rect.width * (0.15 + Math.random() * 0.7),
        y: rect.height * 0.18 + Math.random() * 60,
        vx: (Math.random() - 0.5) * 9,
        vy: -Math.random() * 9 - 2,
        w: 6 + Math.random() * 5,
        h: 4 + Math.random() * 5,
        rot: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 0.28,
        color: colors[i % colors.length],
        life: 1
      });
    }
    if (!confettiRaf) stepConfetti();
  }

  function stepConfetti() {
    const canvas = $('confettiCanvas');
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    confettiParts = confettiParts.filter(p => p.life > 0.02 && p.y < canvas.height + 20);
    confettiParts.forEach(p => {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.24;
      p.rot += p.vr;
      p.life -= 0.011;
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    });
    if (confettiParts.length) {
      confettiRaf = requestAnimationFrame(stepConfetti);
    } else {
      confettiRaf = null;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  }

  function triggerShake() {
    const el = $('appScreen');
    el.classList.remove('shaking');
    void el.offsetWidth;
    el.classList.add('shaking');
  }

  /* ---------- Economy & Tier logic ---------- */
  function allFiniteSoldOut() {
    for (const p of window.PRODUCTS) {
      if (p.stock !== null && getRemainingStock(p) > 0) return false;
    }
    return true;
  }

  function allHighTierSoldOut() {
    for (const p of window.PRODUCTS) {
      if (p.tier >= 3 && p.stock !== null && getRemainingStock(p) > 0) return false;
    }
    return true;
  }

  function isSprintGuaranteed() {
    if (balance <= 0) return false;
    if (mode === 'free') return balance <= 1_000_000_000 || allFiniteSoldOut();
    if (mode === 'speedrun') return unlockedTier >= 4 && (balance <= 500_000_000 || allFiniteSoldOut());
    // 60s race never guarantees a free sweep; only lucky flash triggers it
    return false;
  }

  function isSprintEligibleForRoll() {
    if (balance <= 0 || isSprintGuaranteed() || unlockedTier < 4) return false;
    if (mode === 'race') return balance <= 30_000_000_000;
    if (mode === 'speedrun') return balance <= 30_000_000_000 || allHighTierSoldOut();
    return false;
  }

  function isSprintFinal() {
    if (balance <= 0) return false;
    return isSprintGuaranteed() || sprintFlashLeftMs > 0;
  }

  function isEconomyActive() {
    if (activeScreen !== 'game' || runState === 'finished') return false;
    if (mode === 'free') return true;
    return runState === 'running';
  }

  /* Passive income never pauses; scales upward as your empire & spending grow */
  function getPassivePerSec() {
    const base = config.passivePerSecUsd;
    if (mode === 'free') {
      return Math.round(base + spentTotal * 0.004);
    }
    if (mode === 'race') {
      return Math.round(base + Math.min(spentTotal * 0.00025, 250_000_000));
    }
    return Math.round(base + Math.min(spentTotal * 0.00045, 500_000_000));
  }

  function getUniqueOwnedInTier(tierId) {
    let count = 0;
    for (const p of window.PRODUCTS) {
      if (p.tier === tierId && (owned[p.id] || 0) > 0) count++;
    }
    return count;
  }

  function getQtyOwnedInTier(tierId) {
    let sum = 0;
    for (const p of window.PRODUCTS) {
      if (p.tier === tierId) sum += (owned[p.id] || 0);
    }
    return sum;
  }

  function getRemainingStock(p) {
    if (p.stock === null) return Infinity;
    return Math.max(0, p.stock - (owned[p.id] || 0));
  }

  function calcBuyQty(p) {
    const rem = getRemainingStock(p);
    if (rem <= 0) return 0;
    const afford = Math.floor(balance / p.price);
    if (afford <= 0) return 0;
    if (mode === 'race') return 1;
    if (mult === 'max' && mode === 'free') {
      return p.stock === null ? afford : Math.min(rem, afford);
    }
    const step = mult === 'max' ? 100 : Math.min(mult, 100);
    return Math.min(step, rem, afford);
  }

  function checkTierUnlocks() {
    if (mode === 'free') {
      unlockedTier = 4;
      return;
    }
    while (unlockedTier < 4) {
      const next = window.TIERS[unlockedTier]; // tier id = unlockedTier + 1
      const uniq = getUniqueOwnedInTier(unlockedTier);
      const qty = getQtyOwnedInTier(unlockedTier);
      const needUniq = mode === 'race' ? next.raceMinUniquePrev : next.minUniquePrev;
      const needQty = mode === 'race' ? next.raceMinQtyPrev : 0;
      if (spentTotal >= next.minSpent && uniq >= needUniq && qty >= needQty) {
        unlockedTier++;
        newTierDot[unlockedTier] = true;
        window.GameAudio.playUnlock();
        launchConfetti(42);
        flashInGameTicker(`黑卡升至「${next.badge}」，解锁${next.name}专区！`, '爆');
        showToast(`🔓 黑卡升级！已解锁「${next.name}」`, 2200);
        updateCategoryTabsUI();
        renderProductGrid();
        showUnlockJumpBar(next);
      } else {
        break;
      }
    }
    updateUnlockBar();
  }

  let jumpTierTarget = null;
  function showUnlockJumpBar(tier) {
    jumpTierTarget = tier.key;
    const bar = $('unlockBar');
    bar.classList.remove('hidden');
    bar.classList.add('ready');
    $('unlockText').textContent = `🎉 已解锁「${tier.name}」！更猛的败家商品来了`;
    $('unlockAction').textContent = '立刻去逛 ›';
  }

  function updateUnlockBar() {
    const bar = $('unlockBar');
    if (mode === 'free' || isSprintFinal() || runState === 'finished') {
      if (isSprintFinal() || runState === 'finished') jumpTierTarget = null;
      if (!jumpTierTarget) bar.classList.add('hidden');
      return;
    }
    if (jumpTierTarget) {
      // Keep jump bar until user taps it or visits that category
      if (activeCat === jumpTierTarget) jumpTierTarget = null;
      else return;
    }
    if (unlockedTier >= 4) {
      bar.classList.add('hidden');
      return;
    }
    const next = window.TIERS[unlockedTier];
    const uniq = getUniqueOwnedInTier(unlockedTier);
    const remainSpend = Math.max(0, next.minSpent - spentTotal);
    bar.classList.remove('hidden', 'ready');
    if (mode === 'race') {
      const qty = getQtyOwnedInTier(unlockedTier);
      const parts = [];
      if (remainSpend > 0) parts.push(`花${fmtShort(remainSpend)}`);
      if (qty < next.raceMinQtyPrev) parts.push(`${qty}/${next.raceMinQtyPrev}件`);
      if (uniq < next.raceMinUniquePrev) parts.push(`${uniq}/${next.raceMinUniquePrev}类`);
      $('unlockText').textContent = `解锁「${next.name}」：${parts.join(' · ') || '即将解锁'}`;
    } else {
      const spendPart = remainSpend > 0 ? `再花 ${fmtShort(remainSpend)}` : '金额已达标';
      const uniqPart = `品类 ${uniq}/${next.minUniquePrev}`;
      $('unlockText').textContent = `解锁「${next.name}」：${spendPart} · ${uniqPart}`;
    }
    $('unlockAction').textContent = `T${next.id}`;
  }

  /* ---------- Purchasing ---------- */
  function buyItem(p, sourceCard) {
    if (runState === 'finished') return false;
    if (mode !== 'free' && p.tier > unlockedTier) {
      showToast(`请先解锁「${window.TIERS[p.tier - 1].name}」专区`);
      return false;
    }
    const qty = calcBuyQty(p);
    if (qty <= 0) {
      stopHold();
      return false;
    }

    // Start stopwatch / 60s countdown on very first purchase
    if ((mode === 'speedrun' || mode === 'race') && runState === 'idle') {
      runState = 'running';
      startTs = performance.now();
      lastFrameTs = startTs;
      $('heroCard').classList.add('running');
      $('timerPill').classList.add('running');
      $('bcHint').textContent = mode === 'race' ? '冲啊！60秒内花得越多越好（长按连发）' : '冲啊！越快花光排名越高';
    }

    const cost = qty * p.price;
    balance = Math.max(0, balance - cost);
    spentTotal += cost;
    owned[p.id] = (owned[p.id] || 0) + qty;

    // Combo
    combo++;
    clearTimeout(comboTimer);
    comboTimer = setTimeout(() => {
      combo = 0;
      $('comboPill').classList.add('hidden');
    }, 1100);
    if (combo >= 2) {
      const cp = $('comboPill');
      cp.textContent = `COMBO ×${combo}`;
      cp.classList.remove('hidden');
      cp.style.animation = 'none';
      void cp.offsetWidth;
      cp.style.animation = '';
    }

    const isBig = cost >= 1_000_000_000;
    window.GameAudio.playBuy(combo, isBig);
    if (isBig) triggerShake();

    // Floating spend text
    const card = sourceCard || cardEls.get(p.id);
    if (card) {
      const pop = document.createElement('div');
      pop.className = 'pop-float tabular';
      pop.textContent = `-${fmtShort(cost)}`;
      card.appendChild(pop);
      setTimeout(() => pop.remove(), 660);

      card.classList.add('just-bought');
      clearTimeout(card._bt);
      card._bt = setTimeout(() => card.classList.remove('just-bought'), 180);
    }

    // Flash live 1-line ticker in-game on first buy or huge purchase (does NOT spam Home feed)
    const totalOwned = owned[p.id];
    if (totalOwned === qty || isBig || totalOwned === 100 || totalOwned === 1000) {
      flashInGameTicker(p.hot.replace('{n}', fmtQty(totalOwned)), p.tier >= 3 ? '爆' : '热');
    }

    checkTierUnlocks();
    updateBalanceUI();
    updateVisibleCards();

    if (balance === 0) {
      stopHold();
      if (mode === 'race') handleRaceFinish(true);
      else handleZeroBalance();
    }
    return true;
  }

  function clearRemainderWithLemonade() {
    if (balance <= 0 || runState === 'finished' || !isSprintFinal()) return;
    sprintFlashLeftMs = 0;
    const lemon = window.PRODUCTS[0];
    const qty = Math.floor(balance / lemon.price);
    if (qty <= 0) {
      balance = 0;
      if (mode === 'race') handleRaceFinish(true);
      else handleZeroBalance();
      return;
    }
    balance = Math.max(0, balance - qty * lemon.price);
    spentTotal += qty * lemon.price;
    owned[lemon.id] = (owned[lemon.id] || 0) + qty;
    window.GameAudio.playBuy(20, true);
    triggerShake();
    flashInGameTicker(lemon.hot.replace('{n}', fmtQty(owned[lemon.id])), '爆');
    updateBalanceUI();
    updateVisibleCards();
    if (mode === 'race') handleRaceFinish(true);
    else handleZeroBalance();
  }

  function handleRaceFinish(clearedEarly) {
    if (runState === 'finished') return;
    stopHold();
    dismissNotif();
    runState = 'finished';
    $('heroCard').classList.remove('running');
    $('timerPill').classList.remove('running', 'urgent');
    if (!clearedEarly) {
      elapsedMs = RACE_DURATION_MS;
      $('timerDisplay').textContent = '00:00.00';
    }
    window.GameAudio.playVictory();
    launchConfetti(clearedEarly ? 130 : 85);

    const badge = window.getRaceTitle(spentTotal, clearedEarly);
    const prevBest = window.GameLeaderboard.getRaceBest();
    const entry = window.GameLeaderboard.recordRace(spentTotal, elapsedMs, clearedEarly, badge.title, getTodayIsoDate());
    const isNewPb = window.GameLeaderboard.isBetterRace(entry, prevBest);
    const rank = window.GameLeaderboard.getRaceRankFor(entry);
    const rankText = `#${rank}`;
    renderLeaderboard();

    const remSec = Math.max(0, (RACE_DURATION_MS - elapsedMs) / 1000).toFixed(2);
    lastFinishSummary = buildReceiptSummary(badge, rankText, {
      timeLabel: clearedEarly ? '清零用时' : '挑战时长',
      timeText: clearedEarly ? window.GameLeaderboard.formatTime(elapsedMs) : '01:00.00',
      modeLabel: clearedEarly ? `60秒竞速 · 提前 ${remSec}秒清零` : '60秒竞速挑战 · 结算报告',
      stampText: clearedEarly ? '提前花光!' : '时间到!'
    });

    $('vicPill').textContent = clearedEarly ? `🔥 提前 ${remSec} 秒清空身价！` : '⏱ 60 秒竞速挑战结束！';
    $('vicTitle').textContent = `${badge.emoji} ${badge.title}`;
    $('vicDesc').textContent = badge.desc;
    $('vicTimeLabel').textContent = clearedEarly ? '清零用时' : '挑战时长';
    $('vicTime').textContent = clearedEarly ? window.GameLeaderboard.formatTime(elapsedMs) : '01:00.00';
    $('vicSpent').textContent = lastFinishSummary.spentShort;
    $('vicRank').textContent = rankText;
    $('vicPbTag').textContent = '🎉 刷新 60 秒竞速纪录！';
    $('vicPbTag').classList.toggle('hidden', !isNewPb);
    $('vicReceiptMount').innerHTML = renderReceiptHtml(lastFinishSummary);
    $('victoryOverlay').classList.remove('hidden');
  }

  function handleZeroBalance() {
    if (runState === 'finished') return;
    dismissNotif();
    runState = 'finished';
    $('heroCard').classList.remove('running');
    $('timerPill').classList.remove('running', 'urgent');
    window.GameAudio.playVictory();
    launchConfetti(120);

    const badge = window.getFinishTitle(elapsedMs, bouncebackCount);
    let rankText = '自由模式';
    let isNewPb = false;

    if (mode === 'speedrun') {
      const prevPb = window.GameLeaderboard.getPersonalBest();
      isNewPb = !prevPb || elapsedMs < prevPb.ms;
      window.GameLeaderboard.recordRun(elapsedMs, badge.title, getTodayIsoDate());
      const rank = window.GameLeaderboard.getRankFor(elapsedMs);
      rankText = `#${rank}`;
      renderLeaderboard();
    }

    lastFinishSummary = buildReceiptSummary(badge, rankText, { timeLabel: '清零用时' });
    $('vicPill').textContent = mode === 'speedrun' ? '⚡ 速通成功 · 余额已清零！' : '🎉 自由挥霍 · 余额已清零！';
    $('vicTitle').textContent = `${badge.emoji} ${badge.title}`;
    $('vicDesc').textContent = badge.desc;
    $('vicTimeLabel').textContent = mode === 'speedrun' ? '清零用时' : '游玩模式';
    $('vicTime').textContent = mode === 'speedrun' ? lastFinishSummary.timeText : '不计时';
    $('vicSpent').textContent = lastFinishSummary.spentShort;
    $('vicRank').textContent = rankText;
    $('vicPbTag').textContent = '🎉 刷新个人最快纪录！';
    $('vicPbTag').classList.toggle('hidden', !isNewPb);
    $('vicReceiptMount').innerHTML = renderReceiptHtml(lastFinishSummary);
    $('victoryOverlay').classList.remove('hidden');
  }

  /* ---------- Hold-to-repeat ---------- */
  function stopHold() {
    clearTimeout(holdDelay);
    clearInterval(holdInterval);
    holdDelay = null;
    holdInterval = null;
  }

  /* ---------- Hot Search & Social Feed (Shuffle-Bag, Zero Duplicates) ---------- */
  function shuffleCopy(arr) {
    const out = arr.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = out[i];
      out[i] = out[j];
      out[j] = tmp;
    }
    return out;
  }

  function drawHotMeme(excludeTexts) {
    for (let tries = 0; tries < 2; tries++) {
      if (!hotBag.length) hotBag = shuffleCopy(window.AMBIENT_HOT);
      const idx = hotBag.findIndex(item => !excludeTexts || !excludeTexts.has(item.text));
      if (idx !== -1) {
        const picked = hotBag.splice(idx, 1)[0];
        return {
          text: picked.text,
          badge: picked.badge,
          color: picked.color,
          heatNum: Math.floor(Math.random() * 4200) + 980,
          isNew: false
        };
      }
      hotBag = [];
    }
    const fallback = window.AMBIENT_HOT[0];
    return { text: fallback.text, badge: fallback.badge, color: fallback.color, heatNum: 1500, isNew: false };
  }

  function drawPostMeme(excludeIds) {
    for (let tries = 0; tries < 2; tries++) {
      if (!postBag.length) postBag = shuffleCopy(window.AMBIENT_POSTS);
      const idx = postBag.findIndex(item => !excludeIds || !excludeIds.has(item.id));
      if (idx !== -1) {
        const picked = postBag.splice(idx, 1)[0];
        return Object.assign({ ageMin: 0, isNew: false }, picked);
      }
      postBag = [];
    }
    return Object.assign({ ageMin: 0, isNew: false }, window.AMBIENT_POSTS[0]);
  }

  function initFeed(withAnim) {
    const seenHot = new Set(hotItems.map(h => h.text));
    const seenPost = new Set(feedPosts.map(p => p.id));
    hotItems = [];
    for (let i = 0; i < 6; i++) {
      const item = drawHotMeme(seenHot);
      seenHot.add(item.text);
      item.isNew = Boolean(withAnim);
      hotItems.push(item);
    }
    hotItems.sort((a, b) => b.heatNum - a.heatNum);

    feedPosts = [];
    for (let i = 0; i < 6; i++) {
      const post = drawPostMeme(seenPost);
      seenPost.add(post.id);
      post.ageMin = i === 0 ? 0 : i * 2 + Math.floor(Math.random() * 2);
      post.isNew = Boolean(withAnim);
      feedPosts.push(post);
    }
    renderFeed();
    updateTicker();
  }

  function rotateOneHot() {
    if (!hotItems.length) { initFeed(false); return; }
    hotItems.forEach(h => {
      h.isNew = false;
      h.heatNum = Math.max(400, h.heatNum + Math.floor((Math.random() - 0.45) * 260));
    });
    const currentSet = new Set(hotItems.map(h => h.text));
    const fresh = drawHotMeme(currentSet);
    fresh.isNew = true;
    // Place fresh hot meme at top or 2nd spot so ranking feels alive
    hotItems.pop();
    hotItems.unshift(fresh);
    renderHotOnly();
    renderDesktopHot();
    updateTicker();
  }

  function rotateOnePost() {
    if (!feedPosts.length) { initFeed(false); return; }
    // Avoid scroll jump only if user is scrolled deep inside the full Hot Search tab's feed list
    if (homeSubTab === 'hot') {
      const hs = $('hotViewScroll');
      const fl = $('feedList');
      if (hs && fl && hs.scrollTop > fl.offsetTop + 90) return;
    }

    feedPosts.forEach(p => {
      p.isNew = false;
      p.ageMin = Math.min(59, (p.ageMin || 0) + 1);
    });
    const currentIds = new Set(feedPosts.map(p => p.id));
    const fresh = drawPostMeme(currentIds);
    fresh.ageMin = 0;
    fresh.isNew = true;
    feedPosts.unshift(fresh);
    if (feedPosts.length > 8) feedPosts.pop();
    renderMiniPosts();
    if (homeSubTab === 'hot') renderPostsOnly();
  }

  function flashInGameTicker(text, badge) {
    $('tickerText').textContent = `#${text}#`;
    $('tickerBadge').textContent = badge || '热';
  }

  function updateTicker() {
    if (!hotItems.length) return;
    flashInGameTicker(hotItems[0].text, hotItems[0].badge);
  }

  function renderHotOnly() {
    $('hotList').innerHTML = hotItems.slice(0, 6).map((h, i) => `
      <div class="hot-row ${h.isNew ? 'is-new' : ''}">
        <span class="hot-num ${i < 3 ? 'n' + (i + 1) : ''} tabular">${i + 1}</span>
        <span class="hot-txt">${h.text}</span>
        <span class="hot-heat tabular">${h.heatNum}万</span>
        <span class="hot-badge" style="background:${h.color};">${h.badge}</span>
      </div>
    `).join('');
  }

  function renderPostsOnly() {
    $('feedList').innerHTML = feedPosts.map(post => `
      <article class="post-card ${post.isNew ? 'is-new' : ''}">
        <div class="post-head">
          <div class="post-avatar">${post.avatar}</div>
          <div>
            <div class="post-name-row">
              <span class="post-name">${post.name}</span>
              <span class="v-check">✓</span>
              <span class="post-role">${post.role}</span>
            </div>
            <div class="post-sub">${post.ageMin <= 0 ? '刚刚' : post.ageMin + '分钟前'} · ${post.source}</div>
          </div>
        </div>
        <p class="post-text">${post.text}</p>
        ${post.tag ? `<div class="post-order"><span>#${post.tag}#</span><strong style="color:#FF5A00;">热议中</strong></div>` : ''}
        <div class="post-comment">
          <span class="shenping">神评</span><strong>${post.commenter}：</strong>${post.comment}
        </div>
      </article>
    `).join('');
  }

  function renderMiniPosts() {
    const el = $('homeMiniPosts');
    if (!el) return;
    el.innerHTML = feedPosts.slice(0, 3).map(post => `
      <article class="mini-post ${post.isNew ? 'is-new' : ''}">
        <div class="mp-head">
          <span class="mp-av">${post.avatar}</span>
          <span class="mp-name">${post.name}</span>
          <span class="v-check">✓</span>
          <span class="mp-time">${post.ageMin <= 0 ? '刚刚' : post.ageMin + '分钟前'}</span>
        </div>
        <p class="mp-text">${post.text}</p>
        <div class="mp-reply"><span class="shenping">神评</span>${post.commenter}：${post.comment}</div>
      </article>
    `).join('');
  }

  function renderFeed() {
    renderMiniPosts();
    renderHotOnly();
    renderPostsOnly();
    renderDesktopHot();
  }

  function renderDesktopHot() {
    const el = $('deskHotList');
    if (!el) return;
    el.innerHTML = hotItems.slice(0, 5).map((h, i) => `
      <div class="hot-row">
        <span class="hot-num ${i < 3 ? 'n' + (i + 1) : ''} tabular">${i + 1}</span>
        <span class="hot-txt">${h.text}</span>
        <span class="hot-badge" style="background:${h.color};">${h.badge}</span>
      </div>
    `).join('');
  }

  /* ---------- Elon Musk Meme Push Notifications ---------- */
  function pickNextEvent(forceInstant) {
    let basePool = window.MEME_EVENTS.filter(e => !usedEventIds.has(e.id));
    if (!basePool.length) {
      usedEventIds.clear();
      basePool = window.MEME_EVENTS.slice();
    }
    let pool = basePool;
    // When late-game balance is low, gently tilt toward direct windfalls so players can afford big cosmic items
    if ((mode === 'free' || unlockedTier >= 4) && balance < 45_000_000_000 && Math.random() < 0.55) {
      const earnPool = basePool.filter(e => e.type === 'instant' && e.delta > 0);
      if (earnPool.length) pool = earnPool;
      else pool = window.MEME_EVENTS.filter(e => e.type === 'instant' && e.delta > 0);
    } else if (forceInstant) {
      const inst = basePool.filter(e => e.type === 'instant');
      if (inst.length) pool = inst;
    } else {
      // Roughly 55% uncontrollable instant shocks, 45% two-choice dilemmas
      const wantInstant = Math.random() < 0.55;
      const typed = basePool.filter(e => e.type === (wantInstant ? 'instant' : 'choice'));
      if (typed.length) pool = typed;
    }
    const ev = pool[Math.floor(Math.random() * pool.length)];
    usedEventIds.add(ev.id);
    return ev;
  }

  function spawnMemeNotif(forceInstant) {
    if (activeNotif || runState === 'finished') return;
    const ev = pickNextEvent(Boolean(forceInstant));
    const isInstant = ev.type === 'instant';
    const isEarn = isInstant && ev.delta > 0;
    const LIFE_MS = isInstant ? 4200 : 7200;

    const host = $('notifHost');
    host.innerHTML = '';
    const card = document.createElement('div');
    card.className = 'ios-notif' + (isInstant ? (isEarn ? ' instant-earn' : ' instant-loss') : '');

    if (isInstant) {
      const sign = isEarn ? '+' : '-';
      card.innerHTML = `
        <div class="notif-row">
          <div class="notif-icon" style="background:${ev.iconBg};">${ev.icon}</div>
          <div class="notif-body-wrap">
            <div class="notif-meta"><span>${ev.app}</span><span>不可控 · 刚刚</span></div>
            <div class="notif-title">${ev.title}</div>
            <p class="notif-body">${ev.body}</p>
            <div class="notif-instant-row">
              <span class="notif-instant-tag">${isEarn ? '⚡ 突发 · 直接到账' : '⚡ 突发 · 直接亏损'}</span>
              <span class="notif-instant-delta tabular">${sign}${fmtShort(ev.delta)}</span>
            </div>
          </div>
          <button type="button" class="notif-close" aria-label="关闭">×</button>
        </div>
        <div class="notif-timer" id="notifTimerBar"></div>
      `;
    } else {
      card.innerHTML = `
        <div class="notif-row">
          <div class="notif-icon" style="background:${ev.iconBg};">${ev.icon}</div>
          <div class="notif-body-wrap">
            <div class="notif-meta"><span>${ev.app}</span><span>需决策 · 刚刚</span></div>
            <div class="notif-title">${ev.title}</div>
            <p class="notif-body">${ev.body}</p>
            <div class="notif-actions">
              ${ev.actions.map((a, idx) => `<button type="button" class="notif-btn ${a.primary ? 'primary' : ''}" data-idx="${idx}">${formatDeltaLabel(a.label)}</button>`).join('')}
            </div>
          </div>
          <button type="button" class="notif-close" aria-label="关闭">×</button>
        </div>
        <div class="notif-timer" id="notifTimerBar"></div>
      `;
    }
    host.appendChild(card);

    // Animate countdown bar
    requestAnimationFrame(() => {
      const bar = card.querySelector('#notifTimerBar');
      if (bar) {
        bar.style.transition = `transform ${LIFE_MS}ms linear`;
        bar.style.transform = 'scaleX(0)';
      }
    });

    const timeout = setTimeout(() => {
      if (!isInstant) {
        applyEventDelta(ev, ev.autoDelta, ev.autoNote, { isInstant: false });
      }
      dismissNotif();
    }, LIFE_MS);

    activeNotif = { ev, timeout, card };

    card.querySelector('.notif-close').addEventListener('click', () => {
      dismissNotif();
    });
    // Allow swiping a notification up/left/right to dismiss like native iOS banners
    attachNotifSwipeDismiss(card, dismissNotif);

    if (isInstant) {
      // Apply uncontrollable gain/loss immediately upon arrival
      applyEventDelta(ev, ev.delta, ev.title, { isInstant: true });
    } else {
      window.GameAudio.playNotif();
      card.querySelectorAll('.notif-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const act = ev.actions[Number(btn.dataset.idx)];
          applyEventDelta(ev, act.delta, act.log, { isInstant: false });
          dismissNotif();
        });
      });
    }
  }

  function applyEventDelta(ev, delta, note, opts) {
    if (runState === 'finished') return;
    const isInstant = Boolean(opts && opts.isInstant);
    if (delta < 0) {
      const spend = Math.min(balance, Math.abs(delta));
      balance = Math.max(0, balance - spend);
      spentTotal += spend;
      eventOrderLog.push({ name: ev.title.replace(/^[^\u4e00-\u9fa5A-Za-z0-9]+/, '').slice(0, 11), cost: spend });
      if (isInstant) window.GameAudio.playLoss();
      else window.GameAudio.playBuy(14, true);
      triggerShake();
      if (!isInstant) showToast(`💸 ${note}（-${fmtShort(spend)}）`, 2200);
      else if (balance === 0) showToast(`💥 突发亏损直接帮你清空身价！`, 2600);
    } else if (delta > 0) {
      balance += delta;
      earnedTotal += delta;
      bouncebackCount++;
      if (isInstant) window.GameAudio.playWindfall();
      else window.GameAudio.playClick();
      if (!isInstant) showToast(`📈 ${note}（+${fmtShort(delta)}）`, 2200);
    }
    flashInGameTicker(ev.hot, '爆');
    checkTierUnlocks();
    updateBalanceUI();
    updateVisibleCards();
    if (balance === 0) {
      if (mode === 'race') handleRaceFinish(true);
      else handleZeroBalance();
    }
  }

  function dismissNotif() {
    if (!activeNotif) return;
    clearTimeout(activeNotif.timeout);
    activeNotif = null;
    $('notifHost').innerHTML = '';
  }

  /* ---------- Receipt rendering ---------- */
  function buildReceiptSummary(badgeOverride, rankTextOverride, opts) {
    const items = [];
    for (const p of window.PRODUCTS) {
      const q = owned[p.id] || 0;
      if (q > 0) {
        items.push({
          name: p.name,
          qty: q,
          qtyText: fmtQty(q),
          cost: q * p.price,
          costText: fmtShort(q * p.price)
        });
      }
    }
    if (eventOrderLog.length) {
      const evSum = eventOrderLog.reduce((s, x) => s + x.cost, 0);
      if (evSum > 0) {
        items.push({
          name: '突发事件支出与亏损',
          qty: eventOrderLog.length,
          qtyText: `${eventOrderLog.length}次`,
          cost: evSum,
          costText: fmtShort(evSum)
        });
      }
    }
    items.sort((a, b) => b.cost - a.cost);

    const badge = badgeOverride || (mode === 'race'
      ? window.getRaceTitle(spentTotal, balance === 0)
      : window.getFinishTitle(elapsedMs || 35000, bouncebackCount));
    const defaultStamp = balance === 0 ? (bouncebackCount >= 2 ? '越花越有钱!' : '已全部花光!') : '正在狂买中';
    const defaultModeLabel = mode === 'speedrun'
      ? '花光身价速通 · 结算报告'
      : (mode === 'race' ? '60秒竞速挑战 · 实时账单' : '自由挥霍模式 · 消费账单');

    const defaultRank = mode === 'race'
      ? (window.GameLeaderboard.getRaceBest() ? `#${window.GameLeaderboard.getRaceRankFor(window.GameLeaderboard.getRaceBest())}` : '--')
      : (window.GameLeaderboard.getPersonalBest() ? `#${window.GameLeaderboard.getRankFor(window.GameLeaderboard.getPersonalBest().ms)}` : '--');

    return {
      modeLabel: (opts && opts.modeLabel) || defaultModeLabel,
      timeLabel: (opts && opts.timeLabel) || (mode === 'race' ? '剩余时间' : '清零用时'),
      date: getTodayIsoDate(),
      nickname: window.GameLeaderboard.getNickname(),
      timeText: (opts && opts.timeText) || (mode === 'race'
        ? window.GameLeaderboard.formatTime(Math.max(0, RACE_DURATION_MS - elapsedMs))
        : window.GameLeaderboard.formatTime(elapsedMs)),
      spentShort: fmtShort(spentTotal),
      earnedShort: fmtShort(earnedTotal),
      leftText: fmtShort(balance),
      rankText: rankTextOverride || defaultRank,
      anchorText: window.getAnchorComparison(spentTotal),
      anchor: window.getAnchorParts(spentTotal),
      stampText: (opts && opts.stampText) || defaultStamp,
      badge,
      items
    };
  }

  function renderReceiptHtml(summary) {
    const listHtml = summary.items.length
      ? summary.items.map(it => `
          <div class="rp-row">
            <span class="rp-item-name">${it.name} ×${it.qtyText}</span>
            <span class="rp-item-val tabular">${it.costText}</span>
          </div>
        `).join('')
      : '<div class="rp-empty">还没有买任何东西，快去商城扫货吧！</div>';

    return `
      <div class="rec-edge-top"></div>
      <div class="rec-paper">
        <div class="rp-head">
          <div class="rp-brand">首富严选 · X-MALL</div>
          <div class="rp-meta">${escHtml(summary.date)} · ${escHtml(summary.nickname)}</div>
        </div>
        <div class="rp-dash"></div>
        <div class="rp-items">${listHtml}</div>
        <div class="rp-dash"></div>
        <div class="rp-totals">
          <div class="rp-tot-row"><span>本次败家总计</span><span class="val spend tabular">-${summary.spentShort}</span></div>
          <div class="rp-tot-row"><span>利息与热梗反赚</span><span class="val earn tabular">+${summary.earnedShort}</span></div>
          <div class="rp-tot-row"><span>当前剩余身价</span><span class="val left tabular">${summary.leftText}</span></div>
          <div class="rp-stamp">${summary.stampText}</div>
        </div>
        <div class="rp-anchor">
          <div class="rp-anchor-label">${summary.anchor.label}</div>
          <div class="rp-anchor-val tabular">${summary.anchor.value}</div>
          <div class="rp-anchor-sub">${summary.anchor.sub}</div>
        </div>
        <div class="rp-barcode">
          <svg width="210" height="26" viewBox="0 0 210 26" fill="none" aria-hidden="true">
            <rect x="0" y="0" width="3" height="26" fill="#18181B"/><rect x="5" y="0" width="1.5" height="26" fill="#18181B"/>
            <rect x="9" y="0" width="4" height="26" fill="#18181B"/><rect x="16" y="0" width="2" height="26" fill="#18181B"/>
            <rect x="21" y="0" width="1.5" height="26" fill="#18181B"/><rect x="25" y="0" width="5" height="26" fill="#18181B"/>
            <rect x="33" y="0" width="2" height="26" fill="#18181B"/><rect x="38" y="0" width="3" height="26" fill="#18181B"/>
            <rect x="44" y="0" width="1.5" height="26" fill="#18181B"/><rect x="49" y="0" width="4" height="26" fill="#18181B"/>
            <rect x="56" y="0" width="2" height="26" fill="#18181B"/><rect x="61" y="0" width="5" height="26" fill="#18181B"/>
            <rect x="69" y="0" width="1.5" height="26" fill="#18181B"/><rect x="73" y="0" width="3" height="26" fill="#18181B"/>
            <rect x="79" y="0" width="4" height="26" fill="#18181B"/><rect x="86" y="0" width="1.5" height="26" fill="#18181B"/>
            <rect x="91" y="0" width="2.5" height="26" fill="#18181B"/><rect x="97" y="0" width="5" height="26" fill="#18181B"/>
            <rect x="105" y="0" width="2" height="26" fill="#18181B"/><rect x="110" y="0" width="3" height="26" fill="#18181B"/>
            <rect x="116" y="0" width="1.5" height="26" fill="#18181B"/><rect x="121" y="0" width="4" height="26" fill="#18181B"/>
            <rect x="128" y="0" width="2" height="26" fill="#18181B"/><rect x="133" y="0" width="1.5" height="26" fill="#18181B"/>
            <rect x="138" y="0" width="5" height="26" fill="#18181B"/><rect x="146" y="0" width="2" height="26" fill="#18181B"/>
            <rect x="151" y="0" width="3.5" height="26" fill="#18181B"/><rect x="158" y="0" width="1.5" height="26" fill="#18181B"/>
            <rect x="163" y="0" width="4" height="26" fill="#18181B"/><rect x="170" y="0" width="2" height="26" fill="#18181B"/>
            <rect x="175" y="0" width="5" height="26" fill="#18181B"/><rect x="183" y="0" width="1.5" height="26" fill="#18181B"/>
            <rect x="188" y="0" width="3" height="26" fill="#18181B"/><rect x="194" y="0" width="2" height="26" fill="#18181B"/>
            <rect x="199" y="0" width="4" height="26" fill="#18181B"/><rect x="206" y="0" width="4" height="26" fill="#18181B"/>
          </svg>
          <span>Bilibili Toy · 首富严选</span>
        </div>
      </div>
      <div class="rec-edge-bot"></div>
    `;
  }

  function renderLiveReceipt() {
    const s = buildReceiptSummary();
    $('liveRecTimeLabel').textContent = mode === 'race' ? '剩余倒计时' : '当前用时';
    $('liveRecTime').textContent = mode === 'free' ? '自由' : s.timeText;
    $('liveRecSpent').textContent = s.spentShort;
    const kinds = window.PRODUCTS.filter(p => (owned[p.id] || 0) > 0).length;
    $('liveRecKinds').textContent = `${kinds} / ${window.PRODUCTS.length}`;
    $('liveRecPill').textContent = runState === 'finished' ? '已完成 · 最终购物小票' : '当前购物小票 · 实时生成';
    $('liveReceiptMount').innerHTML = renderReceiptHtml(s);
  }

  /* ---------- Leaderboard rendering ---------- */
  function renderLeaderboard() {
    $('lbTabSpeed').classList.toggle('active', lbMode === 'speedrun');
    $('lbTabRace').classList.toggle('active', lbMode === 'race');
    renderHomeHero();

    const allRows = lbMode === 'race'
      ? window.GameLeaderboard.getRaceEntries(lbFilter === 'mine')
      : window.GameLeaderboard.getAllEntries(lbFilter === 'mine');
    const visibleRows = lbExpanded ? allRows : allRows.slice(0, 5);
    const toggleBtn = $('btnLbToggle');
    if (allRows.length > 5) {
      toggleBtn.classList.remove('hidden');
      toggleBtn.textContent = lbExpanded ? '收起榜单（仅看 1–5 名） ⌃' : `展开全部（共 ${allRows.length} 条） ⌄`;
    } else {
      toggleBtn.classList.add('hidden');
    }

    if (lbMode === 'race') {
      $('lbRule').textContent = '无倍率加成，60 秒花得越多越靠前（提前花光居首）';
      $('lbList').innerHTML = visibleRows.length
        ? visibleRows.map((r, i) => `
            <div class="lb-row ${r.isMe ? 'is-me' : ''}">
              <span class="lb-rank ${i < 3 ? 'r' + (i + 1) : ''} tabular">${i + 1}</span>
              <div class="lb-info">
                <div class="lb-name">
                  <span>${escHtml(r.name)}</span>
                  ${r.isMe ? '<span class="lb-me-tag">我</span>' : '<span class="lb-seed-tag">参考</span>'}
                </div>
                <div class="lb-title">${r.title}</div>
              </div>
              <div>
                <span class="lb-time tabular">${fmtShort(r.spentUsd)}</span>
                ${r.cleared ? `<span class="lb-sub-time tabular">⚡ ${window.GameLeaderboard.formatTime(r.ms)}清零</span>` : ''}
              </div>
            </div>
          `).join('')
        : '<div class="rp-empty">你还没有完成过 60 秒限时，点上方「立刻砍一刀！」开一把！</div>';
    } else {
      $('lbRule').textContent = '最高 ×100，精准花到 $0 用时越短越靠前';
      $('lbList').innerHTML = visibleRows.length
        ? visibleRows.map((r, i) => `
            <div class="lb-row ${r.isMe ? 'is-me' : ''}">
              <span class="lb-rank ${i < 3 ? 'r' + (i + 1) : ''} tabular">${i + 1}</span>
              <div class="lb-info">
                <div class="lb-name">
                  <span>${escHtml(r.name)}</span>
                  ${r.isMe ? '<span class="lb-me-tag">我</span>' : '<span class="lb-seed-tag">参考</span>'}
                </div>
                <div class="lb-title">${r.title}</div>
              </div>
              <span class="lb-time tabular">${window.GameLeaderboard.formatTime(r.ms)}</span>
            </div>
          `).join('')
        : '<div class="rp-empty">你还没有完成过极速清零，点上方「立刻砍一刀！」开一把！</div>';
    }

    // Desktop top 3 follows active screen & leaderboard mode
    const desk = $('deskLbList');
    const deskTitle = $('deskLbTitle');
    if (desk) {
      const showRace = activeScreen === 'game' ? mode === 'race' : lbMode === 'race';
      if (deskTitle) deskTitle.textContent = showRace ? '🔥 60秒限时前三' : '🏆 极速清零前三';
      const top3 = showRace
        ? window.GameLeaderboard.getRaceEntries(false).slice(0, 3)
        : window.GameLeaderboard.getAllEntries(false).slice(0, 3);
      desk.innerHTML = top3.map((r, i) => `
        <div class="lb-row ${r.isMe ? 'is-me' : ''}">
          <span class="lb-rank r${i + 1} tabular">${i + 1}</span>
          <div class="lb-info">
            <div class="lb-name"><span>${escHtml(r.name)}</span></div>
          </div>
          <span class="lb-time tabular">${showRace ? fmtShort(r.spentUsd) : window.GameLeaderboard.formatTime(r.ms)}</span>
        </div>
      `).join('');
    }
  }

  /* ---------- Shop DOM rendering (in-place updates for 60fps tapping) ---------- */
  function updateCategoryTabsUI() {
    document.querySelectorAll('#catTabs .cat-btn').forEach(btn => {
      const cat = btn.dataset.cat;
      btn.classList.toggle('active', cat === activeCat);
      if (cat === 'all') return;
      const tid = Number(cat.slice(1));
      const locked = mode !== 'free' && tid > unlockedTier;
      btn.classList.toggle('locked', locked);
      btn.classList.toggle('has-new', Boolean(newTierDot[tid]));
      const ic = btn.querySelector('.lock-ic');
      if (ic) ic.classList.toggle('hidden', !locked);
    });
  }

  function renderProductGrid() {
    const grid = $('productGrid');
    grid.innerHTML = '';
    cardEls.clear();

    const list = activeCat === 'all'
      ? window.PRODUCTS
      : window.PRODUCTS.filter(p => p.tier === Number(activeCat.slice(1)));

    let lastTier = 0;
    list.forEach(p => {
      if (activeCat === 'all' && p.tier !== lastTier) {
        lastTier = p.tier;
        const t = window.TIERS[p.tier - 1];
        const unlocked = mode === 'free' || p.tier <= unlockedTier;
        const div = document.createElement('div');
        div.className = `tier-divider ${unlocked ? 'unlocked' : ''}`;
        div.innerHTML = `
          <span>${unlocked ? '✨' : '🔒'} ${t.name} · ${t.badge}</span>
          <span>${unlocked ? '已解锁' : (mode === 'race' ? `需 ${fmtShort(t.minSpent)} + ${t.raceMinQtyPrev}件` : `需花 ${fmtShort(t.minSpent)}`)}</span>
        `;
        grid.appendChild(div);
      }

      const card = document.createElement('article');
      card.className = 'prod-card';
      card.dataset.id = p.id;
      card.innerHTML = `
        <div class="prod-thumb" style="background:${p.bg};">
          <span class="prod-tag" style="background:${p.tagBg};color:${p.tagColor};">${p.tag}</span>
          <span class="prod-owned tabular hidden"></span>
          ${window.getIconSvg(p.id)}
          <span class="prod-stock tabular"></span>
          <div class="sold-stamp hidden">已售罄</div>
          <div class="lock-veil hidden">🔒</div>
        </div>
        <div class="prod-name">${p.name}</div>
        <div class="prod-foot">
          <span class="prod-price tabular"></span>
          <button type="button" class="btn-buy prod-buy">买!</button>
        </div>
      `;

      const buyBtn = card.querySelector('.prod-buy');
      let downX = 0;
      let downY = 0;
      buyBtn.addEventListener('pointerdown', (e) => {
        if (buyBtn.disabled) return;
        downX = e.clientX;
        downY = e.clientY;
        if (e.pointerType === 'mouse') e.preventDefault();
        buyItem(p, card);
        stopHold();
        holdDelay = setTimeout(() => {
          holdInterval = setInterval(() => {
            if (!buyItem(p, card)) stopHold();
          }, 72);
        }, 240);
      });
      buyBtn.addEventListener('pointermove', (e) => {
        if (!holdDelay && !holdInterval) return;
        if (Math.abs(e.clientX - downX) > 12 || Math.abs(e.clientY - downY) > 12) {
          stopHold();
        }
      });
      buyBtn.addEventListener('pointerup', stopHold);
      buyBtn.addEventListener('pointerleave', stopHold);
      buyBtn.addEventListener('pointercancel', stopHold);

      // Keyboard / accessibility click fallback when not using pointer
      buyBtn.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          buyItem(p, card);
        }
      });

      grid.appendChild(card);
      cardEls.set(p.id, card);
    });

    updateVisibleCards();
  }

  function updateVisibleCards() {
    for (const p of window.PRODUCTS) {
      const card = cardEls.get(p.id);
      if (!card) continue;
      const locked = mode !== 'free' && p.tier > unlockedTier;
      const rem = getRemainingStock(p);
      const soldOut = rem <= 0;
      const q = owned[p.id] || 0;
      const canQty = locked ? 0 : calcBuyQty(p);

      card.classList.toggle('locked-card', locked);
      card.classList.toggle('sold-out', soldOut);

      const ownedEl = card.querySelector('.prod-owned');
      ownedEl.classList.toggle('hidden', q <= 0);
      if (q > 0) ownedEl.textContent = `×${fmtQty(q)}`;

      const stockEl = card.querySelector('.prod-stock');
      if (p.stock === null) {
        stockEl.classList.add('hidden');
      } else {
        stockEl.classList.remove('hidden');
        stockEl.textContent = soldOut ? '库存 0' : `剩 ${fmtQty(rem)}`;
      }

      card.querySelector('.sold-stamp').classList.toggle('hidden', !soldOut);
      card.querySelector('.lock-veil').classList.toggle('hidden', !locked);
      card.querySelector('.prod-price').textContent = fmtShort(p.price);

      const btn = card.querySelector('.prod-buy');
      btn.disabled = locked || soldOut || canQty <= 0 || runState === 'finished';
      if (locked) btn.textContent = '未解锁';
      else if (soldOut) btn.textContent = '已售罄';
      else if (mode === 'race') btn.textContent = '买!';
      else if (mult === 'max' && mode === 'free' && canQty > 1) btn.textContent = `扫光 ×${fmtQty(canQty)}`;
      else btn.textContent = mult === 1 ? '买!' : `买 ×${canQty || mult}`;
    }
  }

  function updateBalanceUI() {
    $('heroBalance').textContent = fmtExact(balance);

    const denom = spentTotal + balance;
    const pct = balance === 0 ? 100 : (denom > 0 ? Math.min(99.9, (spentTotal / denom) * 100) : 0);
    $('spentBar').style.width = `${balance === 0 ? 100 : Math.max(pct > 0 ? 2 : 0, pct)}%`;
    $('spentPct').textContent = `已挥霍 ${pct.toFixed(pct < 1 ? 3 : 1)}%`;

    if (mode === 'speedrun') {
      const pb = window.GameLeaderboard.getPersonalBest();
      $('pbOrEquiv').textContent = pb
        ? `最快纪录 ${window.GameLeaderboard.formatTime(pb.ms)}`
        : (isCNY ? `约合 $${(balance / 1e8).toFixed(0)} 亿` : `约合 ¥${((balance * config.usdToCny) / 1e12).toFixed(2)} 万亿`);
    } else if (mode === 'race') {
      const rb = window.GameLeaderboard.getRaceBest();
      $('pbOrEquiv').textContent = rb
        ? (rb.cleared ? `最高 清零 ${window.GameLeaderboard.formatTime(rb.ms)}` : `最高挥霍 ${fmtShort(rb.spentUsd)}`)
        : `已花 ${fmtShort(spentTotal)}`;
    } else {
      const otherVal = isCNY
        ? `约合 $${(balance / 1e8).toFixed(0)} 亿`
        : `约合 ¥${((balance * config.usdToCny) / 1e12).toFixed(2)} 万亿`;
      $('pbOrEquiv').textContent = otherVal;
    }

    const tier = window.TIERS[unlockedTier - 1];
    $('tierBadge').textContent = tier.badge;

    const pBadge = $('passiveBadge');
    const perSecUsd = getPassivePerSec();
    const dispPerSec = Math.round(isCNY ? perSecUsd * config.usdToCny : perSecUsd);
    pBadge.textContent = dispPerSec >= 1_000_000
      ? `+${fmtShort(perSecUsd)}/秒`
      : `+${isCNY ? '¥' : '$'}${dispPerSec.toLocaleString('en-US')}/秒`;
    pBadge.classList.toggle('surging', perSecUsd >= 1_000_000);

    // Final sprint banner (lucky timed flash or ultra-low tail)
    const sb = $('sprintBanner');
    if (isSprintFinal() && runState !== 'finished') {
      sb.classList.remove('hidden');
      $('sprintLeft').textContent = fmtShort(balance);
      const isFlash = sprintFlashLeftMs > 0 && !isSprintGuaranteed();
      $('sprintPrefix').textContent = isFlash ? '🍀 限时清仓！剩' : '🎯 仅剩零头';
      $('sprintCta').textContent = isFlash
        ? `全买柠檬水清零 ${Math.max(1, Math.ceil(sprintFlashLeftMs / 1000))}s ›`
        : '全买柠檬水清零 ›';
    } else {
      sb.classList.add('hidden');
    }

    updateUnlockBar();
  }

  /* ---------- Main rAF loop ---------- */
  function tick(now) {
    const dt = lastFrameTs ? Math.min(200, Math.max(0, now - lastFrameTs)) : 0;
    lastFrameTs = now;

    if (runState === 'running') {
      elapsedMs = now - startTs;
      if (mode === 'race') {
        const remMs = Math.max(0, RACE_DURATION_MS - elapsedMs);
        const tStr = window.GameLeaderboard.formatTime(remMs);
        $('timerDisplay').textContent = tStr;
        $('timerPill').classList.toggle('urgent', remMs <= 10_000 && remMs > 0);
        if (remMs <= 0) {
          handleRaceFinish(false);
          requestAnimationFrame(tick);
          return;
        }
      } else {
        const tStr = window.GameLeaderboard.formatTime(elapsedMs);
        $('timerDisplay').textContent = tStr;
      }
    }

    // Keep displayed date synced with real-world calendar across midnight
    if (dt > 0) {
      dateWatchClockMs += dt;
      if (dateWatchClockMs >= 15000) {
        dateWatchClockMs = 0;
        const todayNow = getTodayIsoDate();
        if (lastCalendarDate && todayNow !== lastCalendarDate) {
          nwHasLiveCache = false;
          if (nwSyncState === 'live' || nwSyncState === 'cached') nwSyncState = 'snapshot';
          updateNetWorthMeta();
          loadDailyNetWorth(false);
        }
      }
    }

    // Live auto-refreshing hot search & rotating PDD slash ticker while browsing Home
    if (activeScreen === 'home' && dt > 0 && $('productDetailOverlay').classList.contains('hidden')) {
      homeHotClockMs += dt;
      homePostClockMs += dt;
      pddTickerClockMs += dt;
      if (homeHotClockMs >= 6000) {
        homeHotClockMs = 0;
        rotateOneHot();
      }
      if (homePostClockMs >= 5500) {
        homePostClockMs = 0;
        rotateOnePost();
      }
      if (homeSubTab === 'main' && pddTickerClockMs >= 4200) {
        pddTickerClockMs = 0;
        pddTickerIdx = (pddTickerIdx + 1) % getPddTickerLines().length;
        renderPddTicker(true);
      }
    }

    // Passive income & meme notifications keep running continuously at any balance (including free mode)
    if (isEconomyActive() && dt > 0) {
      passiveAccum += (getPassivePerSec() * dt) / 1000;
      if (passiveAccum >= 1) {
        const whole = Math.floor(passiveAccum);
        passiveAccum -= whole;
        balance += whole;
        earnedTotal += whole;
        $('heroBalance').textContent = fmtExact(balance);
      }

      // Periodically re-sync buy buttons & progress bar so items light up as soon as balance can afford them
      if (now - lastCardSyncTs >= 250) {
        lastCardSyncTs = now;
        updateBalanceUI();
        updateVisibleCards();
        if (activeTab === 'receipt') {
          const leftEl = document.querySelector('#liveReceiptMount .rp-tot-row .val.left');
          const earnEl = document.querySelector('#liveReceiptMount .rp-tot-row .val.earn');
          if (leftEl) leftEl.textContent = fmtShort(balance);
          if (earnEl) earnEl.textContent = '+' + fmtShort(earnedTotal);
          if (mode === 'race') $('liveRecTime').textContent = window.GameLeaderboard.formatTime(Math.max(0, RACE_DURATION_MS - elapsedMs));
          else if (mode === 'speedrun') $('liveRecTime').textContent = window.GameLeaderboard.formatTime(elapsedMs);
        }
      }

      // Update probabilistic lemonade sweep flash timer (cancel if a huge windfall pushed balance way back up)
      if (sprintFlashLeftMs > 0) {
        const cap = mode === 'race' ? 45_000_000_000 : 50_000_000_000;
        if (!allFiniteSoldOut() && balance > cap) {
          sprintFlashLeftMs = 0;
          sprintCooldownMs = 8000;
        } else {
          sprintFlashLeftMs = Math.max(0, sprintFlashLeftMs - dt);
          if (sprintFlashLeftMs === 0) sprintCooldownMs = 10000;
        }
      } else if (sprintCooldownMs > 0) {
        sprintCooldownMs = Math.max(0, sprintCooldownMs - dt);
      } else if (isSprintEligibleForRoll()) {
        // Give an early roll 2s after first crossing into the zone, then every 4s
        if (sprintRollClockMs === 0) sprintRollClockMs = 2000;
        sprintRollClockMs += dt;
        if (sprintRollClockMs >= 4000) {
          sprintRollClockMs = 1;
          const chance = mode === 'race' ? 0.22 : 0.30;
          if (Math.random() < chance) {
            sprintFlashLeftMs = mode === 'race' ? 4500 : 5500;
            window.GameAudio.playNotif();
            updateBalanceUI();
          }
        }
      } else {
        sprintRollClockMs = 0;
      }

      eventClockMs += dt;
      if (!activeNotif && eventClockMs >= nextNotifAtMs) {
        const raceRem = RACE_DURATION_MS - elapsedMs;
        if (mode !== 'race' || raceRem > 2500) {
          spawnMemeNotif(mode === 'race' && raceRem <= 6500);
          const gap = mode === 'free' ? 11000 : (mode === 'race' ? 8800 : 8500);
          nextNotifAtMs = eventClockMs + gap + Math.random() * 4000;
        }
      }
    }

    requestAnimationFrame(tick);
  }

  /* ---------- Navigation & Screen Switching ---------- */
  function showHome(scrollToLb, targetLbMode) {
    const wasRunning = activeScreen === 'game' && runState === 'running' && mode !== 'free';
    clearSlashTimers();
    stopHold();
    dismissNotif();
    runState = 'idle';
    activeScreen = 'home';
    if (targetLbMode === 'speedrun' || targetLbMode === 'race') lbMode = targetLbMode;
    if (mode === 'race' || mode === 'speedrun' || mode === 'free') {
      setSelectedHomeMode(mode, true);
    }

    const balEl = $('homeBalance');
    if (balEl) balEl.classList.remove('is-bump');
    $('victoryOverlay').classList.add('hidden');
    $('homeScreen').classList.add('active');
    $('gameScreen').classList.remove('active');
    homeHotClockMs = 0;
    homePostClockMs = 0;
    pddTickerClockMs = 0;
    renderLeaderboard();
    renderFeed();

    setHomeSubTab('main');
    if (scrollToLb) {
      requestAnimationFrame(() => {
        const el = $('homeLeaderboard');
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    } else {
      $('homeScroll').scrollTop = 0;
    }

    if (wasRunning) showToast('已返回主页（本局未计榜）', 1600);
  }

  function startMode(nextMode) {
    if (!isModeUnlocked(nextMode)) {
      openUnlockModal(nextMode);
      return;
    }
    clearSlashTimers();
    const sw = $('homeSearchWrap');
    if (sw) sw.classList.add('hidden');
    $('homeSearchDrop').classList.add('hidden');
    activeScreen = 'game';
    $('homeScreen').classList.remove('active');
    $('gameScreen').classList.add('active');
    resetGame(nextMode);
    switchTab('shop');
  }

  function switchTab(tab) {
    if (!tab) return;
    activeTab = tab;
    document.querySelectorAll('#gameScreen .tab-view').forEach(v => v.classList.toggle('active', v.dataset.tab === tab));
    document.querySelectorAll('#gameScreen .nav-btn[data-tab]').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
    if (tab === 'receipt') {
      renderLiveReceipt();
    }
  }

  function updateMultiplierUI() {
    const bar = $('multBar');
    const maxBtn = $('multMaxBtn');
    if (mode === 'race') {
      mult = 1;
      bar.classList.add('hidden');
      return;
    }
    bar.classList.remove('hidden');
    if (mode === 'speedrun') {
      maxBtn.classList.add('hidden');
      if (mult === 'max' || mult > 100) mult = 100;
    } else {
      maxBtn.classList.remove('hidden');
    }
    document.querySelectorAll('.mult-btn').forEach(b => {
      b.classList.toggle('active', String(b.dataset.mult) === String(mult));
    });
  }

  function resetGame(nextMode) {
    stopHold();
    dismissNotif();
    const prevMode = mode;
    if (nextMode) {
      mode = nextMode;
      if (nextMode === 'speedrun' || nextMode === 'race') lbMode = nextMode;
    }

    balance = config.netWorthUsd;
    spentTotal = 0;
    earnedTotal = 0;
    bouncebackCount = 0;
    unlockedTier = mode === 'free' ? 4 : 1;
    owned = {};
    newTierDot = {};
    jumpTierTarget = null;
    eventOrderLog = [];
    usedEventIds.clear();

    runState = 'idle';
    elapsedMs = 0;
    eventClockMs = 0;
    lastFrameTs = performance.now();
    lastCardSyncTs = lastFrameTs;
    passiveAccum = 0;
    sprintFlashLeftMs = 0;
    sprintRollClockMs = 0;
    sprintCooldownMs = 0;
    nextNotifAtMs = mode === 'free' ? 7500 : 5500;
    combo = 0;
    clearTimeout(comboTimer);

    if (prevMode === 'race' && mode !== 'race') mult = 10;
    if (mode === 'speedrun' && mult === 'max') mult = 100;

    activeCat = 'all';
    $('comboPill').classList.add('hidden');
    $('victoryOverlay').classList.add('hidden');
    $('heroCard').classList.remove('running');
    $('heroCard').classList.toggle('race-mode', mode === 'race');
    $('timerPill').classList.remove('running', 'urgent');
    const initTime = mode === 'race' ? '01:00.00' : '00:00.00';
    $('timerDisplay').textContent = initTime;
    $('timerWrap').classList.toggle('hidden', mode === 'free');
    $('freeDateLabel').classList.toggle('hidden', mode !== 'free');
    $('bcHint').textContent = mode === 'speedrun'
      ? '点任意「买!」开始计时（最高 ×100）'
      : (mode === 'race' ? '点任意「买!」开始 60 秒计时（无倍率，长按连发）' : '全阶解锁，独享「扫光」倍率');

    const pill = $('activeModePill');
    pill.classList.remove('is-race', 'is-free');
    if (mode === 'race') {
      pill.textContent = '🔥 60秒限时';
      pill.classList.add('is-race');
    } else if (mode === 'free') {
      pill.textContent = '🛍️ 自由模式';
      pill.classList.add('is-free');
    } else {
      pill.textContent = '⚡ 极速清零';
    }
    $('btnTriggerMeme').classList.toggle('hidden', mode !== 'free');

    updateMultiplierUI();
    $('shopScroll').scrollTop = 0;
    updateCategoryTabsUI();
    renderProductGrid();
    updateBalanceUI();
    if (!hotItems.length) initFeed();
    renderLeaderboard();
  }

  function setMultiplier(val) {
    if (mode === 'race') return;
    if (mode === 'speedrun' && val === 'max') return;
    mult = val === 'max' ? 'max' : Math.min(100, Number(val));
    updateMultiplierUI();
    window.GameAudio.playClick();
    updateVisibleCards();
  }

  function toggleCurrency() {
    isCNY = !isCNY;
    $('btnCurrency').textContent = isCNY ? '福布斯 · 切$' : '福布斯 · 切¥';
    window.GameAudio.playClick();
    renderHomeHero();
    updateBalanceUI();
    renderProductGrid();
    renderLeaderboard();
    if (activeTab === 'receipt') renderLiveReceipt();
  }

  function updateMuteIcon() {
    const m = window.GameAudio.isMuted();
    document.querySelectorAll('.ic-sound-on').forEach(el => el.classList.toggle('hidden', m));
    document.querySelectorAll('.ic-sound-off').forEach(el => el.classList.toggle('hidden', !m));
  }

  /* ---------- Unified Touch & Mouse 4-Way Swipe / Scroll Helpers ---------- */
  let suppressClickUntil = 0;

  function applyElasticX(el, dx) {
    if (!el) return;
    const clamped = Math.max(-40, Math.min(40, dx * 0.24));
    el.style.transition = 'none';
    el.style.transform = `translate3d(${clamped}px, 0, 0)`;
  }

  function resetElastic(el) {
    if (!el || !el.style.transform) return;
    el.style.transition = 'transform 0.22s cubic-bezier(0.22, 1, 0.36, 1)';
    el.style.transform = 'translate3d(0, 0, 0)';
    clearTimeout(el._et);
    el._et = setTimeout(() => {
      el.style.transition = '';
      el.style.transform = '';
    }, 230);
  }

  function attachNotifSwipeDismiss(card, onDismiss) {
    let sx = 0, sy = 0, tracking = false;
    const start = (x, y) => { sx = x; sy = y; tracking = true; card.style.transition = 'none'; };
    const move = (x, y) => {
      if (!tracking) return;
      const dx = x - sx;
      const dy = Math.min(24, y - sy);
      if (Math.abs(dx) > 6 || dy < -6) {
        card.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;
        card.style.opacity = String(Math.max(0.25, 1 - (Math.abs(dx) + Math.max(0, -dy)) / 180));
      }
    };
    const end = (x, y) => {
      if (!tracking) return;
      tracking = false;
      const dx = x - sx;
      const dy = y - sy;
      if (Math.abs(dx) > 72 || dy < -42) {
        suppressClickUntil = performance.now() + 200;
        onDismiss();
      } else {
        card.style.transition = 'transform 0.2s ease, opacity 0.2s ease';
        card.style.transform = '';
        card.style.opacity = '';
      }
    };
    card.addEventListener('touchstart', (e) => {
      if (e.touches.length === 1 && !e.target.closest('button')) start(e.touches[0].clientX, e.touches[0].clientY);
    }, { passive: true });
    card.addEventListener('touchmove', (e) => {
      if (e.touches.length === 1) move(e.touches[0].clientX, e.touches[0].clientY);
    }, { passive: true });
    card.addEventListener('touchend', (e) => {
      if (e.changedTouches.length) end(e.changedTouches[0].clientX, e.changedTouches[0].clientY);
    }, { passive: true });
    card.addEventListener('touchcancel', () => { tracking = false; card.style.transform = ''; card.style.opacity = ''; }, { passive: true });
  }

  /* Mouse drag-to-scroll (desktop preview) + optional horizontal swipe trigger when axis === 'y' */
  function attachMouseDragScroll(el, opts) {
    if (!el) return;
    const axis = (opts && opts.axis) || 'x';
    const vertFallback = opts && opts.vertFallback;
    const ignore = (opts && opts.ignore) || 'input, textarea';
    const visualEl = opts && opts.visualEl;
    const threshold = (opts && opts.threshold) || 56;
    let active = false;
    let locked = null; // 'x' | 'y'
    let sx = 0, sy = 0, sl = 0, st = 0, moved = false;

    el.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      if (e.target.closest(ignore)) return;
      active = true;
      locked = null;
      sx = e.clientX;
      sy = e.clientY;
      sl = el.scrollLeft;
      st = vertFallback ? vertFallback.scrollTop : el.scrollTop;
      moved = false;
    });

    window.addEventListener('pointermove', (e) => {
      if (!active || e.pointerType !== 'mouse') return;
      const dx = e.clientX - sx;
      const dy = e.clientY - sy;
      if (!moved && Math.abs(dx) <= 6 && Math.abs(dy) <= 6) return;
      if (!locked) {
        locked = Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y';
      }
      if (locked === 'x') {
        if (axis === 'x' || axis === 'both') {
          if (!moved) {
            moved = true;
            el.classList.add('is-dragging');
          }
          el.scrollLeft = sl - dx;
        } else if ((opts && (opts.onLeft || opts.onRight)) && (!opts.swipeIgnore || !document.elementFromPoint(sx, sy)?.closest(opts.swipeIgnore))) {
          moved = true;
          applyElasticX(visualEl, dx);
        }
      } else if (locked === 'y') {
        const target = vertFallback || (axis === 'y' || axis === 'both' ? el : null);
        if (target) {
          moved = true;
          target.scrollTop = st - dy;
        }
      }
    });

    const finish = (clientX) => {
      if (!active) return;
      const wasMoved = moved;
      const wasX = locked === 'x';
      const dx = clientX - sx;
      active = false;
      moved = false;
      locked = null;
      el.classList.remove('is-dragging');
      if (visualEl) resetElastic(visualEl);
      if (wasMoved) {
        suppressClickUntil = performance.now() + 200;
        if (wasX) {
          if (opts && opts.onSnapEnd) opts.onSnapEnd(dx);
          else if (Math.abs(dx) >= threshold) {
            if (dx < 0 && opts && opts.onLeft) opts.onLeft();
            else if (dx > 0 && opts && opts.onRight) opts.onRight();
          }
        }
      }
    };

    window.addEventListener('pointerup', (e) => { if (e.pointerType === 'mouse') finish(e.clientX); });
    window.addEventListener('pointercancel', (e) => { if (e.pointerType === 'mouse') finish(sx); });
  }

  /* Native passive touch swipe detector (never blocks vertical compositor scrolling) */
  function attachTouchSwipe(el, opts) {
    if (!el || !opts) return;
    const threshold = opts.threshold || 52;
    const pullThreshold = opts.pullThreshold || 96;
    const ignore = opts.ignore || '';
    const visualEl = opts.visualEl;
    const scrollEl = opts.scrollEl;
    let sx = 0, sy = 0, st = 0, startScrollTop = 0, draggedX = false, draggedDown = false;

    el.addEventListener('touchstart', (e) => {
      if (e.touches.length !== 1) return;
      if (ignore && e.target.closest(ignore)) { st = 0; return; }
      sx = e.touches[0].clientX;
      sy = e.touches[0].clientY;
      st = performance.now();
      startScrollTop = scrollEl ? scrollEl.scrollTop : 0;
      draggedX = false;
      draggedDown = false;
    }, { passive: true });

    el.addEventListener('touchmove', (e) => {
      if (!st || e.touches.length !== 1) return;
      const dx = e.touches[0].clientX - sx;
      const dy = e.touches[0].clientY - sy;
      if (Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy) * 1.35) {
        draggedX = true;
        applyElasticX(visualEl, dx);
      } else if (opts.onPullDown && startScrollTop <= 2 && dy > 16 && dy > Math.abs(dx) * 1.5) {
        draggedDown = true;
        if (opts.pullVisualEl) {
          opts.pullVisualEl.style.transition = 'none';
          opts.pullVisualEl.style.transform = `translate3d(0, ${Math.min(72, dy * 0.35)}px, 0)`;
        }
      }
    }, { passive: true });

    const cancel = () => {
      st = 0;
      if (draggedX) resetElastic(visualEl);
      if (draggedDown && opts.pullVisualEl) resetElastic(opts.pullVisualEl);
      draggedX = false;
      draggedDown = false;
    };
    el.addEventListener('touchcancel', cancel, { passive: true });

    el.addEventListener('touchend', (e) => {
      if (!st || !e.changedTouches.length) return;
      const dx = e.changedTouches[0].clientX - sx;
      const dy = e.changedTouches[0].clientY - sy;
      const dt = performance.now() - st;
      st = 0;
      if (draggedX) resetElastic(visualEl);
      if (draggedDown && opts.pullVisualEl) resetElastic(opts.pullVisualEl);

      if (opts.onPullDown && startScrollTop <= 2 && dy >= pullThreshold && dy > Math.abs(dx) * 1.5 && dt < 650) {
        suppressClickUntil = performance.now() + 220;
        opts.onPullDown();
      } else if (dt < 600 && Math.abs(dx) >= threshold && Math.abs(dx) > Math.abs(dy) * 1.45) {
        suppressClickUntil = performance.now() + 220;
        if (dx < 0 && opts.onLeft) opts.onLeft();
        else if (dx > 0 && opts.onRight) opts.onRight();
      }
      draggedX = false;
      draggedDown = false;
    }, { passive: true });
  }

  function selectCategory(cat) {
    activeCat = cat;
    if (activeCat !== 'all') delete newTierDot[Number(activeCat.slice(1))];
    if (activeCat === jumpTierTarget) jumpTierTarget = null;
    updateCategoryTabsUI();
    renderProductGrid();
    $('shopScroll').scrollTop = 0;
    updateUnlockBar();
    const btn = document.querySelector(`#catTabs .cat-btn[data-cat="${cat}"]`);
    if (btn) btn.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
  }

  /* ---------- Bind events ---------- */
  function bindEvents() {
    $('homeSyncPill').addEventListener('click', () => {
      window.GameAudio.playClick();
      loadDailyNetWorth(true);
    });

    $('btnHomeRank').addEventListener('click', () => {
      window.GameAudio.playClick();
      const el = $('homeLeaderboard');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });

    document.querySelectorAll('#pddModeSwitch .pdd-mode-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        setSelectedHomeMode(btn.dataset.pickMode);
      });
    });

    $('btnSlashStart').addEventListener('click', (e) => {
      if (performance.now() < suppressClickUntil) {
        e.preventDefault();
        return;
      }
      triggerSlashAndStart();
    });

    // Bilibili triple-like (点赞/投币/收藏) & follow prompt on Home + Unlock Modal wiring
    (function initBiliSanlianAndModal() {
      const card = $('homeSanlian');
      const noteEl = $('bslNote');
      const envChip = $('bslEnvChip');
      const subEl = $('bslSubText');
      const tripleBtn = $('btnBiliTriple');
      const followBtn = $('btnBiliFollow');
      const followTxt = $('bslFollowText');
      if (!card || !tripleBtn || !followBtn) return;
      const itemBtns = Array.from(card.querySelectorAll('.bsl-item[data-bsl]'));

      syncSanlianCardUI = () => {
        const isSdk = unlockEnv === 'sdk';
        itemBtns.forEach(btn => {
          const on = Boolean(unlockState[btn.dataset.bsl]);
          btn.classList.toggle('is-lit', on);
          btn.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        const allTri = isTripleDone();
        const fol = Boolean(unlockState.followed);

        if (envChip) {
          envChip.textContent = (fol && allTri) ? '已全解锁' : (isSdk ? '官方校验' : '体验解锁');
        }
        if (subEl) {
          if (fol && allTri) subEl.textContent = '「极速清零」与「自由模式」已全部解锁！';
          else if (fol) subEl.textContent = '已解锁「极速清零」 · 三连解锁「自由模式」';
          else if (allTri) subEl.textContent = '已解锁「自由模式」 · 关注解锁「极速清零」';
          else subEl.textContent = '关注解锁「极速清零」· 三连解锁「自由模式」';
        }

        tripleBtn.classList.toggle('is-done', allTri);
        tripleBtn.textContent = allTri ? '已三连 ✓' : (isSdk ? '去三连解锁' : '一键三连');

        followBtn.classList.toggle('is-done', fol);
        if (followTxt) followTxt.textContent = fol ? '已关注 ✓' : '+ 关注 UP';

        if (noteEl) {
          noteEl.classList.toggle('is-done', fol && allTri);
          if (fol && allTri) {
            noteEl.textContent = '感谢老板关注 + 三连！全部玩法模式已解锁，直接开造～';
          } else if (isSdk) {
            noteEl.textContent = 'B 站内实时校验真实关注与视频三连 · 完成后返回自动解锁';
          } else {
            noteEl.textContent = '体验模式：点亮互动按钮即可解锁模式（B站 Toy 内自动切换官方真实校验）';
          }
        }
      };

      const fallbackCelebrateTriple = () => {
        if (unlockEnv === 'detecting') {
          showToast('正在连接 B 站状态，请稍候 1 秒…', 1400);
          return;
        }
        const prevFol = Boolean(unlockState.followed);
        const prevTri = isTripleDone();
        unlockState.like = true;
        unlockState.coin = true;
        unlockState.fav = true;
        saveFallbackUnlockState();
        card.classList.remove('is-celebrate');
        void card.offsetWidth;
        card.classList.add('is-celebrate');
        if (!prevTri) {
          handleUnlockTransition(prevFol, prevTri, 'free');
        } else {
          syncSanlianCardUI();
          window.GameAudio.playUnlock();
          launchConfetti(48);
          showToast('感谢老板三连打气！「自由模式」已解锁～', 2000);
        }
      };

      const fallbackFollowUnlock = () => {
        if (unlockEnv === 'detecting') {
          showToast('正在连接 B 站状态，请稍候 1 秒…', 1400);
          return;
        }
        const prevFol = Boolean(unlockState.followed);
        const prevTri = isTripleDone();
        unlockState.followed = true;
        saveFallbackUnlockState();
        if (!prevFol) {
          handleUnlockTransition(prevFol, prevTri, 'speedrun');
        } else {
          syncSanlianCardUI();
          window.GameAudio.playClick();
          showToast('已解锁「极速清零」，正在前往 UP 主主页～', 1800);
        }
      };

      let holdTimer = null;
      let holdFired = false;
      const clearCharge = () => {
        clearTimeout(holdTimer);
        holdTimer = null;
        itemBtns.forEach(b => b.classList.remove('is-charging'));
      };

      itemBtns.forEach(btn => {
        btn.addEventListener('pointerdown', (e) => {
          if (e.button && e.button !== 0) return;
          if (unlockEnv !== 'fallback') return;
          holdFired = false;
          clearCharge();
          itemBtns.forEach(b => { if (!unlockState[b.dataset.bsl]) b.classList.add('is-charging'); });
          holdTimer = setTimeout(() => {
            holdFired = true;
            clearCharge();
            fallbackCelebrateTriple();
          }, 620);
        });
        btn.addEventListener('pointerup', clearCharge);
        btn.addEventListener('pointerleave', clearCharge);
        btn.addEventListener('pointercancel', clearCharge);
        btn.addEventListener('click', () => {
          if (holdFired) { holdFired = false; return; }
          if (unlockEnv === 'detecting') {
            showToast('正在连接 B 站状态，请稍候 1 秒…', 1400);
            return;
          }
          if (unlockEnv === 'sdk') {
            window.GameAudio.playClick();
            if (isTripleDone()) {
              showToast('已完成视频三连，「自由模式」已解锁！', 1800);
            } else {
              openUnlockModal('free');
            }
            return;
          }
          const k = btn.dataset.bsl;
          const prevFol = Boolean(unlockState.followed);
          const prevTri = isTripleDone();
          unlockState[k] = true;
          saveFallbackUnlockState();
          if (!prevTri && isTripleDone()) {
            handleUnlockTransition(prevFol, prevTri, 'free');
          } else {
            syncSanlianCardUI();
            renderUnlockModal();
            window.GameAudio.playBuy(9, false);
            const names = { like: '点赞', coin: '投币', fav: '收藏' };
            showToast(
              isTripleDone()
                ? '「自由模式」已解锁！'
                : `已点亮${names[k] || ''}！三项全亮即可解锁「自由模式」`,
              1600
            );
          }
        });
      });

      tripleBtn.addEventListener('click', () => {
        if (unlockEnv === 'sdk') {
          window.GameAudio.playClick();
          if (isTripleDone()) {
            setSelectedHomeMode('free', false);
            showToast('已切换至已解锁的「自由模式」！', 1600);
          } else {
            openUnlockModal('free');
          }
          return;
        }
        fallbackCelebrateTriple();
      });

      followBtn.addEventListener('click', (e) => {
        if (unlockEnv === 'sdk') {
          e.preventDefault();
          window.GameAudio.playClick();
          if (unlockState.followed) {
            navigateBiliSpace();
            showToast('正在前往 UP 主「AI神魔东西」B 站主页～', 1800);
          } else {
            openUnlockModal('speedrun');
          }
          return;
        }
        fallbackFollowUnlock();
      });

      // Modal controls
      $('btnUmClose').addEventListener('click', () => { window.GameAudio.playClick(); closeUnlockModal(); });
      $('umBackdrop').addEventListener('click', () => { window.GameAudio.playClick(); closeUnlockModal(); });

      // Interactive triple items inside modal (in fallback mode, tapping lights each one up; in SDK mode, jumps to video)
      document.querySelectorAll('#umTripleGrid .um-tri-item').forEach(btn => {
        btn.addEventListener('click', () => {
          if (unlockEnv === 'sdk') {
            window.GameAudio.playClick();
            pendingReturnVerifyMode = 'free';
            navigateBiliVideo();
            setUmFeedback('已跳转视频页，完成点赞 + 投币 + 收藏后返回自动验证！', true);
            return;
          }
          const k = btn.dataset.umTri;
          const prevFol = Boolean(unlockState.followed);
          const prevTri = isTripleDone();
          unlockState[k] = true;
          saveFallbackUnlockState();
          if (!prevTri && isTripleDone()) {
            handleUnlockTransition(prevFol, prevTri, 'free');
          } else {
            syncSanlianCardUI();
            renderUnlockModal();
            window.GameAudio.playBuy(9, false);
          }
        });
      });

      $('btnUmAction').addEventListener('click', () => {
        window.GameAudio.playClick();
        if (!unlockModalMode) return;
        if (unlockEnv === 'detecting') {
          setUmFeedback('正在同步 B 站环境，请稍候 1 秒再试～', false);
          return;
        }
        if (unlockEnv === 'sdk') {
          pendingReturnVerifyMode = unlockModalMode;
          if (unlockModalMode === 'speedrun') {
            navigateBiliSpace();
            setUmFeedback('已前往 UP 主页，点完关注返回本页会自动验证（也可点下方按钮验证）', true);
          } else {
            navigateBiliVideo();
            setUmFeedback('已前往视频页，完成点赞 + 投币 + 收藏后返回自动验证！', true);
          }
          return;
        }
        // Fallback mode
        if (unlockModalMode === 'speedrun') {
          navigateBiliSpace();
          fallbackFollowUnlock();
        } else {
          fallbackCelebrateTriple();
        }
      });

      $('btnUmVerify').addEventListener('click', () => {
        window.GameAudio.playClick();
        if (!unlockModalMode || unlockVerifying) return;
        setUmFeedback('');
        verifyViaToySdk({ wantMode: unlockModalMode, silent: false });
      });

      syncSanlianCardUI();
    })();

    // Real live product search drawer on Home — opens Product Image Viewer directly (never launches a game mode)
    const searchWrap = $('homeSearchWrap');
    const searchInput = $('homeSearchInput');
    const searchDrop = $('homeSearchDrop');
    const searchClear = $('btnSearchClear');
    const detailOverlay = $('productDetailOverlay');
    let detailIds = window.FEATURED_SEARCH.map(x => x.id);
    let detailIdx = 0;

    function closeHomeSearch(hideDrawer) {
      searchDrop.classList.add('hidden');
      if (hideDrawer && searchWrap) searchWrap.classList.add('hidden');
    }

    function renderProductDetail() {
      const pid = detailIds[detailIdx];
      const p = window.PRODUCTS.find(x => x.id === pid);
      if (!p) return;
      const tier = window.TIERS[p.tier - 1];
      const imgUrl = window.PRODUCT_IMAGES[p.id];
      const imgEl = $('pdImg');
      const svgEl = $('pdSvgFallback');

      if (imgUrl) {
        imgEl.src = imgUrl;
        imgEl.alt = p.name;
        imgEl.classList.remove('hidden');
        svgEl.classList.add('hidden');
      } else {
        imgEl.classList.add('hidden');
        svgEl.style.background = p.bg;
        svgEl.innerHTML = window.getIconSvg(p.id);
        svgEl.classList.remove('hidden');
      }

      $('pdCounter').textContent = `${detailIdx + 1} / ${detailIds.length}`;
      $('btnPdPrev').classList.toggle('hidden', detailIds.length <= 1);
      $('btnPdNext').classList.toggle('hidden', detailIds.length <= 1);

      const tagEl = $('pdTag');
      tagEl.textContent = p.tag;
      tagEl.style.background = '#111827';
      tagEl.style.color = '#FFFFFF';
      $('pdTier').textContent = `${tier.name} · ${tier.badge}`;
      $('pdStock').textContent = p.stock === null ? '无限供应' : `限购 ${fmtQty(p.stock)} 件`;
      $('pdName').textContent = p.name;
      $('pdPrice').textContent = fmtShort(p.price);
      $('pdAnchor').textContent = window.getAnchorComparison(p.price);
      $('pdTweet').textContent = `“${p.tweet.replace('{n}', '100')}”`;
      $('pdComment').innerHTML = `<span class="shenping">热评</span><strong>${p.commenter}：</strong>${p.comment}`;

      // Featured 6-image quick thumbnail strip
      $('pdThumbs').innerHTML = window.FEATURED_SEARCH.map(f => `
        <button type="button" class="pd-thumb-btn ${f.id === p.id ? 'active' : ''}" data-pd-feat="${f.id}" title="${f.label}">
          <img src="${f.img}" alt="${f.label}" />
        </button>
      `).join('');
      const activeThumb = $('pdThumbs').querySelector('.pd-thumb-btn.active');
      if (activeThumb) activeThumb.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }

    function openProductDetail(productId, listIds) {
      detailIds = (listIds && listIds.length) ? listIds : window.FEATURED_SEARCH.map(x => x.id);
      const found = detailIds.indexOf(productId);
      if (found === -1) {
        detailIds = [productId];
        detailIdx = 0;
      } else {
        detailIdx = found;
      }
      closeHomeSearch(true);
      searchInput.blur();
      renderProductDetail();
      $('pdScroll').scrollTop = 0;
      detailOverlay.classList.remove('hidden');
    }

    function closeProductDetail() {
      detailOverlay.classList.add('hidden');
      detailOverlay.style.transition = '';
      detailOverlay.style.transform = '';
    }

    function stepProductDetail(dir) {
      if (detailIds.length <= 1) return;
      detailIdx = (detailIdx + dir + detailIds.length) % detailIds.length;
      window.GameAudio.playClick();
      renderProductDetail();
    }

    $('btnPdClose').addEventListener('click', () => { window.GameAudio.playClick(); closeProductDetail(); });
    $('btnPdDone').addEventListener('click', () => { window.GameAudio.playClick(); closeProductDetail(); });
    $('btnPdPrev').addEventListener('click', () => stepProductDetail(-1));
    $('btnPdNext').addEventListener('click', () => stepProductDetail(1));
    $('pdThumbs').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-pd-feat]');
      if (!btn) return;
      window.GameAudio.playClick();
      openProductDetail(btn.dataset.pdFeat, window.FEATURED_SEARCH.map(x => x.id));
    });
    attachTouchSwipe(detailOverlay, {
      ignore: '#pdThumbs',
      visualEl: $('pdStage'),
      scrollEl: $('pdScroll'),
      pullVisualEl: detailOverlay,
      onLeft: () => stepProductDetail(1),
      onRight: () => stepProductDetail(-1),
      onPullDown: () => { window.GameAudio.playClick(); closeProductDetail(); }
    });
    attachMouseDragScroll($('pdScroll'), {
      axis: 'y',
      ignore: '#pdThumbs, button',
      visualEl: $('pdStage'),
      onLeft: () => stepProductDetail(1),
      onRight: () => stepProductDetail(-1)
    });
    attachMouseDragScroll($('pdThumbs'), { axis: 'x', vertFallback: $('pdScroll') });

    function renderHomeSearch(raw) {
      const q = String(raw || '').trim().toLowerCase();
      searchClear.classList.toggle('hidden', !q);
      if (!q) {
        searchDrop.innerHTML = `
          <div class="sr-label">大家都在搜（点击直达商品大图）</div>
          <div class="sr-hot-tags">
            ${window.FEATURED_SEARCH.map(f => `
              <button type="button" class="sr-hot-tag" data-hq-id="${f.id}">
                <img class="sr-hot-img" src="${f.img}" alt="${f.label}" />
                <span>${f.label}</span>
              </button>
            `).join('')}
          </div>
        `;
      } else {
        const hits = window.PRODUCTS.filter(p =>
          p.name.toLowerCase().includes(q) || p.tag.toLowerCase().includes(q)
        );
        if (!hits.length) {
          searchDrop.innerHTML = `<div class="sr-empty">没找到「${escHtml(raw.trim())}」，试试搜星舰、月球或疯狂星期四</div>`;
        } else {
          searchDrop.innerHTML = `<div class="sr-label">找到 ${hits.length} 件商品（点击查看商品大图）</div>` + hits.map(p => {
            const tName = window.TIERS[p.tier - 1].name;
            const imgUrl = window.PRODUCT_IMAGES[p.id];
            const thumb = imgUrl
              ? `<img src="${imgUrl}" alt="${p.name}" />`
              : window.getIconSvg(p.id);
            return `
              <button type="button" class="sr-item" data-pick-id="${p.id}">
                <span class="sr-thumb" style="background:${p.bg};">${thumb}</span>
                <span class="sr-info">
                  <div class="sr-name">${p.name}</div>
                  <div class="sr-tier">${tName} · ${p.tag}</div>
                </span>
                <span class="sr-price tabular">${fmtShort(p.price)}</span>
              </button>
            `;
          }).join('');
        }
      }
      searchDrop.classList.remove('hidden');
    }

    $('btnHomeSearch').addEventListener('click', () => {
      window.GameAudio.playClick();
      const willOpen = searchWrap.classList.contains('hidden');
      searchWrap.classList.toggle('hidden', !willOpen);
      if (willOpen) {
        renderHomeSearch(searchInput.value);
        searchInput.focus();
      } else {
        searchDrop.classList.add('hidden');
        searchInput.blur();
      }
    });
    $('btnSearchCancel').addEventListener('click', () => {
      window.GameAudio.playClick();
      closeHomeSearch(true);
      searchInput.blur();
    });

    searchInput.addEventListener('focus', () => renderHomeSearch(searchInput.value));
    searchInput.addEventListener('input', () => renderHomeSearch(searchInput.value));
    searchInput.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeHomeSearch(true);
        searchInput.blur();
      }
    });
    searchClear.addEventListener('click', () => {
      searchInput.value = '';
      renderHomeSearch('');
      searchInput.focus();
    });
    searchDrop.addEventListener('click', (e) => {
      e.stopPropagation();
      const hq = e.target.closest('[data-hq-id]');
      if (hq) {
        window.GameAudio.playClick();
        openProductDetail(hq.dataset.hqId, window.FEATURED_SEARCH.map(x => x.id));
        return;
      }
      const pick = e.target.closest('[data-pick-id]');
      if (pick) {
        window.GameAudio.playClick();
        const pid = pick.dataset.pickId;
        const featuredIds = window.FEATURED_SEARCH.map(x => x.id);
        const list = featuredIds.includes(pid) ? featuredIds : window.PRODUCTS.map(x => x.id);
        openProductDetail(pid, list);
      }
    });
    document.addEventListener('pointerdown', (e) => {
      if (!searchWrap.classList.contains('hidden') && !e.target.closest('#homeSearchWrap') && !e.target.closest('#btnHomeSearch')) {
        closeHomeSearch(true);
      }
    });
    document.addEventListener('keydown', (e) => {
      if (!detailOverlay.classList.contains('hidden')) {
        if (e.key === 'Escape') closeProductDetail();
        else if (e.key === 'ArrowLeft') stepProductDetail(-1);
        else if (e.key === 'ArrowRight') stepProductDetail(1);
      }
    });

    // Suppress stray click immediately after a mouse drag
    document.addEventListener('click', (e) => {
      if (performance.now() < suppressClickUntil) {
        e.preventDefault();
        e.stopPropagation();
      }
    }, true);

    const catOrder = ['all', 't1', 't2', 't3', 't4'];
    const swipeShopLeft = () => {
      const i = catOrder.indexOf(activeCat);
      if (i < catOrder.length - 1) {
        window.GameAudio.playClick();
        selectCategory(catOrder[i + 1]);
      } else {
        window.GameAudio.playClick();
        switchTab('receipt');
      }
    };
    const swipeShopRight = () => {
      const i = catOrder.indexOf(activeCat);
      if (i > 0) {
        window.GameAudio.playClick();
        selectCategory(catOrder[i - 1]);
      }
    };

    const swipeHomeToHot = () => {
      if (!$('homeSearchWrap').classList.contains('hidden') || !$('homeSearchDrop').classList.contains('hidden')) return;
      window.GameAudio.playClick();
      setHomeSubTab('hot');
      $('hotViewScroll').scrollTop = 0;
    };
    const swipeLbTab = (nextLb) => {
      if (lbMode === nextLb) return;
      lbMode = nextLb;
      lbExpanded = false;
      window.GameAudio.playClick();
      renderLeaderboard();
    };

    // Mouse drag scrolling + horizontal swipe across all scrollable views
    attachMouseDragScroll($('catTabs'), { axis: 'x' });
    attachMouseDragScroll($('homeSearchDrop'), { axis: 'y' });
    attachMouseDragScroll($('homeLeaderboard'), {
      axis: 'y',
      vertFallback: $('homeScroll'),
      visualEl: $('lbList'),
      onLeft: () => swipeLbTab('speedrun'),
      onRight: () => swipeLbTab('race')
    });
    attachMouseDragScroll($('homeScroll'), {
      axis: 'y',
      ignore: '#homeLeaderboard, #homeSanlian, #homeSearchWrap, #pddModeSwitch, #btnSlashStart, input, textarea',
      visualEl: $('homeScroll'),
      onLeft: swipeHomeToHot
    });
    attachMouseDragScroll($('hotViewScroll'), {
      axis: 'y',
      visualEl: $('homeHotView'),
      onRight: () => { window.GameAudio.playClick(); setHomeSubTab('main'); }
    });
    attachMouseDragScroll($('shopScroll'), {
      axis: 'y',
      ignore: '.prod-buy, input, textarea',
      visualEl: $('productGrid'),
      onLeft: swipeShopLeft,
      onRight: swipeShopRight
    });
    const shopSticky = document.querySelector('#viewShop .shop-sticky');
    attachMouseDragScroll(shopSticky, {
      axis: 'y',
      vertFallback: $('shopScroll'),
      ignore: '#catTabs, button',
      visualEl: $('productGrid'),
      onLeft: swipeShopLeft,
      onRight: swipeShopRight
    });
    const receiptScroll = document.querySelector('#viewReceipt .receipt-scroll');
    attachMouseDragScroll(receiptScroll, {
      axis: 'y',
      visualEl: $('viewReceipt'),
      onRight: () => { window.GameAudio.playClick(); switchTab('shop'); }
    });
    const victoryScroll = document.querySelector('#victoryOverlay .victory-scroll');
    attachMouseDragScroll(victoryScroll, {
      axis: 'y',
      visualEl: $('victoryOverlay'),
      threshold: 90,
      onRight: () => { window.GameAudio.playClick(); showHome(true, mode === 'race' ? 'race' : 'speedrun'); }
    });

    // Native touch horizontal & pull-down swipe across every screen
    attachTouchSwipe($('homeLeaderboard'), {
      visualEl: $('lbList'),
      onLeft: () => swipeLbTab('speedrun'),
      onRight: () => swipeLbTab('race')
    });
    attachTouchSwipe($('homeScroll'), {
      ignore: '#homeLeaderboard, #homeSanlian, #homeSearchWrap, #pddModeSwitch',
      visualEl: $('homeScroll'),
      onLeft: swipeHomeToHot
    });
    attachTouchSwipe($('viewShop'), {
      ignore: '#catTabs',
      visualEl: $('productGrid'),
      onLeft: swipeShopLeft,
      onRight: swipeShopRight
    });
    attachTouchSwipe($('viewReceipt'), {
      visualEl: $('viewReceipt'),
      onRight: () => { window.GameAudio.playClick(); switchTab('shop'); }
    });
    attachTouchSwipe($('victoryOverlay'), {
      visualEl: $('victoryOverlay'),
      threshold: 88,
      onRight: () => { window.GameAudio.playClick(); showHome(true, mode === 'race' ? 'race' : 'speedrun'); }
    });

    const openHotTab = () => {
      window.GameAudio.playClick();
      setHomeSubTab('hot');
      $('hotViewScroll').scrollTop = 0;
    };
    $('btnHomeHot').addEventListener('click', openHotTab);
    $('btnHotBack').addEventListener('click', () => {
      window.GameAudio.playClick();
      setHomeSubTab('main');
    });
    $('btnBrandTop').addEventListener('click', () => {
      window.GameAudio.playClick();
      if (homeSubTab !== 'main') setHomeSubTab('main');
      $('homeScroll').scrollTo({ top: 0, behavior: 'smooth' });
    });

    attachTouchSwipe($('homeHotView'), {
      visualEl: $('homeHotView'),
      onRight: () => {
        window.GameAudio.playClick();
        setHomeSubTab('main');
      }
    });

    $('btnRefreshFeed').addEventListener('click', () => {
      window.GameAudio.playClick();
      homeHotClockMs = 0;
      homePostClockMs = 0;
      initFeed(true);
    });

    $('btnBackHome').addEventListener('click', () => {
      window.GameAudio.playClick();
      showHome(false);
    });

    $('btnRestart').addEventListener('click', () => {
      window.GameAudio.playClick();
      resetGame(mode);
      switchTab('shop');
      showToast('已重置身价，重新开花！');
    });

    const onToggleMute = () => {
      const m = window.GameAudio.toggleMute();
      updateMuteIcon();
      showToast(m ? '已静音' : '音效已开启');
    };
    $('btnMute').addEventListener('click', onToggleMute);
    $('btnHomeMute').addEventListener('click', onToggleMute);

    $('btnCurrency').addEventListener('click', toggleCurrency);
    $('btnHomeCurrency').addEventListener('click', toggleCurrency);
    $('sprintBanner').addEventListener('click', clearRemainderWithLemonade);

    $('unlockBar').addEventListener('click', () => {
      if (jumpTierTarget) {
        const key = jumpTierTarget;
        jumpTierTarget = null;
        activeCat = key;
        delete newTierDot[Number(key.slice(1))];
        updateCategoryTabsUI();
        renderProductGrid();
        $('shopScroll').scrollTop = 0;
        updateUnlockBar();
      }
    });

    document.querySelectorAll('#catTabs .cat-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        if (performance.now() < suppressClickUntil) { e.preventDefault(); return; }
        window.GameAudio.playClick();
        selectCategory(btn.dataset.cat);
      });
    });

    document.querySelectorAll('.mult-btn').forEach(btn => {
      btn.addEventListener('click', () => setMultiplier(btn.dataset.mult));
    });

    document.querySelectorAll('#gameScreen .nav-btn[data-tab]').forEach(btn => {
      btn.addEventListener('click', () => {
        window.GameAudio.playClick();
        switchTab(btn.dataset.tab);
      });
    });

    document.querySelectorAll('[data-goto]').forEach(btn => {
      btn.addEventListener('click', () => {
        window.GameAudio.playClick();
        switchTab(btn.dataset.goto);
      });
    });

    $('btnTriggerMeme').addEventListener('click', () => {
      if (activeNotif) dismissNotif();
      spawnMemeNotif();
    });

    $('btnSaveLiveReceipt').addEventListener('click', () => {
      window.ReceiptExporter.downloadPng(buildReceiptSummary());
      showToast('小票 PNG 已开始下载');
    });
    $('btnSaveVicReceipt').addEventListener('click', () => {
      window.ReceiptExporter.downloadPng(lastFinishSummary || buildReceiptSummary());
      showToast('战绩小票 PNG 已开始下载');
    });
    $('btnVicRank').addEventListener('click', () => {
      window.GameAudio.playClick();
      showHome(true, mode === 'race' ? 'race' : 'speedrun');
    });
    $('btnVicReplay').addEventListener('click', () => {
      resetGame(mode);
      switchTab('shop');
    });
    $('btnVicHome').addEventListener('click', () => {
      window.GameAudio.playClick();
      showHome(false);
    });

    $('btnLbToggle').addEventListener('click', () => {
      lbExpanded = !lbExpanded;
      window.GameAudio.playClick();
      renderLeaderboard();
    });

    // Only switch Home underline tabs with .amz-lbtab
    document.querySelectorAll('#homeLeaderboard .amz-lbtab').forEach(btn => {
      btn.addEventListener('click', () => {
        lbMode = btn.dataset.lbmode;
        lbExpanded = false;
        window.GameAudio.playClick();
        renderLeaderboard();
      });
    });

    document.querySelectorAll('.lb-fbtn').forEach(btn => {
      btn.addEventListener('click', () => {
        lbFilter = btn.dataset.lb;
        lbExpanded = false;
        document.querySelectorAll('.lb-fbtn').forEach(b => b.classList.toggle('active', b === btn));
        window.GameAudio.playClick();
        renderLeaderboard();
      });
    });

    // Refresh date & net worth if user returns to the tab on a new calendar day,
    // and auto-verify Bilibili Toy follow / triple-like after returning from Bilibili space/video
    const onReturnCheckUnlock = () => {
      if (unlockEnv !== 'sdk' || !pendingReturnVerifyMode || unlockVerifying) return;
      const now = Date.now();
      if (now - lastReturnVerifyTs < 2500) return;
      lastReturnVerifyTs = now;
      const want = pendingReturnVerifyMode;
      verifyViaToySdk({ wantMode: want, silent: !unlockModalMode });
    };
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState !== 'visible') return;
      const todayNow = getTodayIsoDate();
      if (lastCalendarDate && todayNow !== lastCalendarDate) {
        nwHasLiveCache = false;
        if (nwSyncState === 'live' || nwSyncState === 'cached') nwSyncState = 'snapshot';
        updateNetWorthMeta();
        loadDailyNetWorth(false);
      }
      onReturnCheckUnlock();
    });
    window.addEventListener('focus', onReturnCheckUnlock);

    // Global safety to cancel hold-to-repeat
    window.addEventListener('pointerup', stopHold);
    window.addEventListener('blur', stopHold);

    // PC keyboard shortcuts (active only during gameplay)
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && unlockModalMode) {
        closeUnlockModal();
        return;
      }
      if (activeScreen !== 'game') return;
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      if (e.key === '1') setMultiplier(1);
      else if (e.key === '2') setMultiplier(10);
      else if (e.key === '3') setMultiplier(100);
      else if (e.key === '4' && mode === 'free') setMultiplier('max');
      else if (e.key === 'r' || e.key === 'R') {
        resetGame(mode);
        switchTab('shop');
        showToast('已快速重开！');
      }
    });
  }

  /* ---------- Bilibili Toy Safe-Area Top Clearance ---------- */
  function initToySafeArea() {
    const ua = typeof navigator !== 'undefined' ? (navigator.userAgent || '') : '';
    const host = typeof location !== 'undefined' ? (location.hostname || '') : '';
    const isBiliApp = /BiliApp|Bilibili/i.test(ua);
    let inIframe = false;
    try { inIframe = window.self !== window.top; } catch (_) { inIframe = true; }
    const isBiliHost = /(^|\.)(bilibili\.com|hdslb\.com|biligame\.com)$/i.test(host);
    const isToyPath = typeof location !== 'undefined' && /\/toy\//i.test(location.pathname || '');

    let sdkTop = 0;
    const applySafeTop = () => {
      const mobile = window.innerWidth < 768;
      const biliMobile = mobile && (isBiliApp || isBiliHost || isToyPath || inIframe);
      document.documentElement.classList.toggle('is-bili-mobile', biliMobile);
      if (!mobile) {
        document.documentElement.style.setProperty('--toy-safe-top', '0px');
        return;
      }
      const floor = biliMobile ? 108 : 0;
      const topPx = Math.max(sdkTop, floor);
      document.documentElement.style.setProperty('--toy-safe-top', `${topPx}px`);
    };

    applySafeTop();
    window.addEventListener('resize', applySafeTop);

    const ingestState = (st) => {
      if (!st || typeof st !== 'object') return;
      const t = st.safeArea && typeof st.safeArea.top === 'number' && Number.isFinite(st.safeArea.top)
        ? Math.round(st.safeArea.top)
        : 0;
      if (t > 0) {
        sdkTop = t;
        applySafeTop();
      }
    };

    (async () => {
      const deadline = Date.now() + 2500;
      while (!window.toy && Date.now() < deadline) {
        await new Promise(r => setTimeout(r, 120));
      }
      if (!window.toy) return;
      try {
        if (typeof window.toy.onContainerChange === 'function') {
          window.toy.onContainerChange(ingestState);
        }
      } catch (_) {}
      try {
        if (typeof window.toy.getContainerState === 'function') {
          const st = await window.toy.getContainerState();
          ingestState(st);
        }
      } catch (_) {}
    })();
  }

  /* ---------- Boot ---------- */
  document.addEventListener('DOMContentLoaded', () => {
    initToySafeArea();
    updateMuteIcon();
    bindEvents();
    syncModeLockButtons();
    setSelectedHomeMode('race', true);
    resetGame('race');
    updateNetWorthMeta();
    showHome(false);
    loadDailyNetWorth(false);
    initToyUnlockSystem();
    requestAnimationFrame(tick);
  });
})();
