/* ============================================================================
 * 雷达暗影：1980→2026  |  js/toy-bridge.js
 * Bilibili Toy SDK Wrapper — 「STG工作室」关注解锁 AI 指挥官特权
 *
 * Platform-Safe & Rate-Limit-Safe Design:
 * - No timer polling; perk requests run on player action
 * - Local memory + localStorage caching for instant zero-quota repeat loads
 * - Graceful HTTP 307044 rate-limit handling with exponential backoff & plain copy
 * - Legacy WebView Safe (ES5/ES2017 compatible, standard array indexing)
 * ============================================================================ */
(function (root) {
  'use strict';

  var AUTHOR_UID = '1457751594';
  var AUTHOR_NAME = 'STG工作室';

  var TOY_CONFIG = {
    authorName: AUTHOR_NAME,
    authorUid: AUTHOR_UID,
    videoBvid: 'BV1iHCkzgE88',
    storageKey: 'radar_shadow_ai_perk_verified_v1_' + AUTHOR_UID,
    perkTitle: AUTHOR_NAME + '粉丝特权 · AI 指挥官全能辅助'
  };

  var listeners = [];

  var state = {
    isToyContainer: false,
    followed: false,
    unlocked: false,
    userName: '',
    busy: false,
    lastMessage: '',
    lastError: '',
    rateLimitedUntil: 0,
    backoffMs: 2000,
    lastCheckedAt: 0
  };

  function getSdk() {
    if (typeof window === 'undefined') return null;
    if (window.toy && typeof window.toy === 'object') return window.toy;
    if (window.ToySDK && typeof window.ToySDK === 'object') return window.ToySDK;
    return null;
  }

  function refreshEnvironmentFlag() {
    var sdk = getSdk();
    state.isToyContainer = !!sdk;
    return sdk;
  }

  function waitSdkReady(sdk) {
    if (sdk && typeof sdk.ready === 'function') {
      try {
        return Promise.resolve(sdk.ready()).catch(function () {});
      } catch (e) {
        return Promise.resolve();
      }
    }
    return Promise.resolve();
  }

  function loadCachedState() {
    refreshEnvironmentFlag();
    try {
      if (typeof window === 'undefined' || !window.localStorage) return;
      var raw = window.localStorage.getItem(TOY_CONFIG.storageKey);
      if (!raw) return;
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return;
      state.followed = !!parsed.followed;
      state.unlocked = !!parsed.unlocked || state.followed;
      state.userName = typeof parsed.userName === 'string' ? parsed.userName : '';
      state.lastCheckedAt = typeof parsed.lastCheckedAt === 'number' ? parsed.lastCheckedAt : 0;
    } catch (err) {
      // Ignore storage errors in restricted WebViews
    }
  }

  function saveCachedState() {
    try {
      if (typeof window === 'undefined' || !window.localStorage) return;
      var payload = {
        followed: !!state.followed,
        unlocked: !!state.unlocked,
        userName: state.userName || '',
        lastCheckedAt: state.lastCheckedAt || Date.now()
      };
      window.localStorage.setItem(TOY_CONFIG.storageKey, JSON.stringify(payload));
    } catch (err) {
      // Ignore quota / privacy mode errors
    }
  }

  function getSnapshot() {
    refreshEnvironmentFlag();
    return {
      isToyContainer: state.isToyContainer,
      followed: state.followed,
      unlocked: state.unlocked,
      userName: state.userName,
      busy: state.busy,
      lastMessage: state.lastMessage,
      lastError: state.lastError,
      rateLimitedUntil: state.rateLimitedUntil,
      lastCheckedAt: state.lastCheckedAt,
      config: {
        authorName: TOY_CONFIG.authorName,
        authorUid: TOY_CONFIG.authorUid,
        videoBvid: TOY_CONFIG.videoBvid,
        perkTitle: TOY_CONFIG.perkTitle
      }
    };
  }

  function notifyListeners() {
    var snap = getSnapshot();
    for (var i = 0; i < listeners.length; i++) {
      try {
        listeners[i](snap);
      } catch (err) {
        // Keep other listeners intact
      }
    }
  }

  function isRateLimitError(err) {
    if (!err) return false;
    var code = err.code;
    if (code === 307044 || String(code) === '307044') return true;
    if (err.data && (err.data.code === 307044 || String(err.data.code) === '307044')) return true;
    if (typeof err.message === 'string' && err.message.indexOf('307044') !== -1) return true;
    return false;
  }

  function handleSdkError(err, fallbackMsg) {
    if (isRateLimitError(err)) {
      var waitMs = state.backoffMs;
      state.rateLimitedUntil = Date.now() + waitMs;
      state.backoffMs = Math.min(30000, state.backoffMs * 2);
      var secs = Math.max(1, Math.ceil(waitMs / 1000));
      state.lastError = '平台接口限流（307044），请等待 ' + secs + ' 秒后再试。';
      state.lastMessage = '';
      return;
    }
    var msg = (err && typeof err.message === 'string' && err.message) ? err.message : fallbackMsg;
    state.lastError = msg || '暂无法读取状态，请稍后再试。';
    state.lastMessage = '';
  }

  function checkRateLimitCooldown() {
    var now = Date.now();
    if (state.rateLimitedUntil > now) {
      var secs = Math.max(1, Math.ceil((state.rateLimitedUntil - now) / 1000));
      state.lastError = '请求过于频繁（307044），请等待 ' + secs + ' 秒后再点击重试。';
      state.lastMessage = '';
      notifyListeners();
      return false;
    }
    return true;
  }

  function resetBackoff() {
    state.backoffMs = 2000;
    state.rateLimitedUntil = 0;
  }

  function unwrapResult(res) {
    if (!res || typeof res !== 'object') return res;
    if (res.data && typeof res.data === 'object') return res.data;
    return res;
  }

  function isMobilePreview() {
    if (typeof window === 'undefined' || window.self === window.top) return false;
    if (/BiliApp/i.test(window.navigator.userAgent)) return false;
    var location = window.location;
    if (!/(^|\.)bilibili(?:toy)?\.com$/i.test(location.hostname)) return false;
    var params = new URLSearchParams(location.search);
    return params.get('preview') === '1' && params.get('mobile') === '1';
  }

  function observeSafeArea(onInsets) {
    var sdk = getSdk();
    if (!sdk || (typeof sdk.onContainerChange !== 'function' &&
        typeof sdk.getContainerState !== 'function')) return false;

    var hasInsets = false;
    function publish(raw) {
      var snapshot = unwrapResult(raw);
      var area = snapshot && snapshot.safeArea;
      var sides = ['top', 'right', 'bottom', 'left'];
      if (!area || !sides.every(function (side) {
        return Number.isFinite(area[side]) && area[side] >= 0;
      })) return;
      hasInsets = true;
      onInsets(area);
    }

    waitSdkReady(sdk).then(async function () {
      try {
        if (typeof sdk.onContainerChange === 'function' &&
            (typeof sdk.isSupport !== 'function' || await sdk.isSupport('onContainerChange'))) {
          sdk.onContainerChange(publish);
        }
      } catch (e) {
        // The native change event is unavailable on some hosts.
      }

      try {
        if (!hasInsets && typeof sdk.getContainerState === 'function' &&
            (typeof sdk.isSupport !== 'function' || await sdk.isSupport('getContainerState'))) {
          var snapshot = await sdk.getContainerState();
          if (!hasInsets) publish(snapshot);
        }
      } catch (e) {
        // The layout can still use the browser's system insets.
      }
    });
    return true;
  }

  function extractFollowBoolean(raw) {
    if (raw === true) return true;
    if (!raw || typeof raw !== 'object') return false;
    var d = unwrapResult(raw);
    if (!d || typeof d !== 'object') return !!d;
    if (d.isFollowing === true || d.followed === true || d.isFollowed === true || d.isFollow === true || d.following === true) {
      return true;
    }
    if (d.attribute === 2 || d.attribute === 6 || d.relation === 2 || d.relation === 6) {
      return true;
    }
    if (d.status === 'followed' || d.status === 1) {
      return true;
    }
    return false;
  }

  function extractUserName(raw) {
    if (!raw || typeof raw !== 'object') return '';
    var d = unwrapResult(raw);
    if (!d || typeof d !== 'object') return '';
    return String(d.uname || d.nickname || d.name || d.username || '');
  }

  function invokeFirstMethod(sdk, methodNames, params) {
    if (!sdk) {
      return Promise.resolve({ found: false, result: null });
    }
    for (var i = 0; i < methodNames.length; i++) {
      var name = methodNames[i];
      if (typeof sdk[name] === 'function') {
        try {
          var ret = params !== undefined ? sdk[name](params) : sdk[name]();
          return Promise.resolve(ret).then(function (val) {
            return { found: true, method: name, result: val };
          });
        } catch (syncErr) {
          return Promise.reject(syncErr);
        }
      }
    }
    return Promise.resolve({ found: false, result: null });
  }

  function buildAuthorParams() {
    var p = {};
    if (TOY_CONFIG.authorUid) {
      p.uid = TOY_CONFIG.authorUid;
      p.mid = TOY_CONFIG.authorUid;
    }
    p.authorName = TOY_CONFIG.authorName;
    return p;
  }

  function probeUserInfo(sdk) {
    return invokeFirstMethod(sdk, ['getUserInfo'], undefined)
      .then(function (resp) {
        if (resp && resp.found && resp.result) {
          var uname = extractUserName(resp.result);
          if (uname) state.userName = uname;
        }
      })
      .catch(function (err) {
        if (isRateLimitError(err)) throw err;
      });
  }

  function probeFollowStatus(sdk) {
    var hasOfficialMethod = typeof sdk.getAuthorRelation === 'function';
    var methods = hasOfficialMethod ? ['getAuthorRelation'] : ['getRelation', 'checkFollowStatus', 'getFollowStatus'];
    var params = !hasOfficialMethod && TOY_CONFIG.authorUid ? buildAuthorParams() : undefined;
    return invokeFirstMethod(sdk, methods, params)
      .then(function (resp) {
        if (!resp.found || (hasOfficialMethod && (!resp.result || resp.result.status !== 'ok'))) return false;
        if (extractFollowBoolean(resp.result)) state.followed = true;
        return true;
      });
  }

  // Explicit user click: verify the author follow via Toy SDK (NO polling!)
  function verifyStatus() {
    var sdk = refreshEnvironmentFlag();
    if (!sdk) {
      state.lastError = '';
      state.lastMessage = '请在 B站 App 或 B站网页 Toy 页面中打开，以验证关注状态。';
      notifyListeners();
      return Promise.resolve(getSnapshot());
    }
    if (state.busy) {
      return Promise.resolve(getSnapshot());
    }
    if (!checkRateLimitCooldown()) {
      return Promise.resolve(getSnapshot());
    }

    state.busy = true;
    state.lastError = '';
    state.lastMessage = '正在向 B站 Toy 验证关注状态...';
    notifyListeners();

    return waitSdkReady(sdk)
      .then(function () {
        return probeUserInfo(sdk);
      })
      .then(function () {
        return probeFollowStatus(sdk);
      })
      .then(function (verified) {
        resetBackoff();
        state.lastCheckedAt = Date.now();
        if (state.followed) state.unlocked = true;
        if (state.unlocked) {
          state.lastMessage = '';
        } else if (!verified) {
          state.lastMessage = '暂时无法读取关注状态，请稍后再试。';
        } else {
          state.lastMessage = '尚未检测到关注。关注「' + TOY_CONFIG.authorName + '」后再点击验证。';
        }
        saveCachedState();
      })
      .catch(function (err) {
        handleSdkError(err, '验证失败，请确认已在 B站 登录并稍后重试。');
      })
      .then(function () {
        state.busy = false;
        notifyListeners();
        return getSnapshot();
      });
  }

  async function openPerkVideo() {
    var sdk = refreshEnvironmentFlag();
    if (state.busy || !TOY_CONFIG.videoBvid) return getSnapshot();

    state.busy = true;
    state.lastMessage = '';
    state.lastError = '';
    notifyListeners();

    try {
      if (!sdk || typeof sdk.navigate !== 'function') {
        state.lastError = '当前环境无法打开站内视频。';
      } else {
        // Call directly from the button's click to preserve the user gesture.
        await sdk.navigate({ type: 'video', id: TOY_CONFIG.videoBvid });
      }
    } catch (err) {
      handleSdkError(err, '视频暂时无法打开，请稍后重试。');
    } finally {
      state.busy = false;
      notifyListeners();
    }
    return getSnapshot();
  }

  function onChange(fn) {
    if (typeof fn === 'function') {
      listeners.push(fn);
    }
    return function () {
      var idx = listeners.indexOf(fn);
      if (idx !== -1) listeners.splice(idx, 1);
    };
  }

  loadCachedState();

  var ToyBridge = {
    CONFIG: TOY_CONFIG,
    isToyEnvironment: function () {
      return !!refreshEnvironmentFlag();
    },
    isUnlocked: function () {
      return !!state.unlocked;
    },
    getStatus: getSnapshot,
    isMobilePreview: isMobilePreview,
    observeSafeArea: observeSafeArea,
    verifyStatus: verifyStatus,
    openPerkVideo: openPerkVideo,
    onChange: onChange
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = ToyBridge;
  } else {
    root.ToyBridge = ToyBridge;
  }
})(typeof window !== 'undefined' ? window : globalThis);
