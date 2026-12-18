// B 站 Toy 容器：横竖屏切换、安全区（刘海、底部横条），还有云存档。
// 横竖屏只在 B 站 App 里有用；云存档只要登录了 B 站就能用（电脑网页也行）。本机开发时两样都没有，游戏照常跑。
// 接口取自 Toy JS SDK（window.toy）：isSupport / onContainerChange / setContainerMode / getCloudStorage / setCloudStorage。
// 注意：手机上横屏必须同时开沉浸（SDK 说明：手机不支持“横屏且非沉浸”的组合）。
const SDK = '_ext/s1.hdslb.com/bfs/seed/toy/app/sdk/toy-sdk.js';
const LOCAL = ['localhost', '127.0.0.1', ''].includes(location.hostname);

let sdk = null; // SDK 只拉一次，横竖屏和云存档共用
function loadSdk() {
  return (sdk ??= new Promise((resolve) => {
    if (window.toy) return resolve(true);
    if (LOCAL) return resolve(false); // 本机不去拉线上的脚本
    const s = document.createElement('script');
    s.src = SDK;
    s.onload = () => resolve(!!window.toy);
    s.onerror = () => resolve(false);
    setTimeout(() => resolve(!!window.toy), 5000); // 脚本迟迟不来就不等了
    document.head.appendChild(s);
  }));
}

/**
 * 容器报的安全区不能全信：有玩家的竖屏画面右边空了一大半，纸卡被挤成一条竖条，
 * 就是容器报了个很大的右边距（可能是横屏时的数没更新、按物理像素报的，或者干脆报的是坐标）。
 * 所以每条边先过一遍：
 * - 竖屏时左右两边不用容器的数，只用系统 env() 报的（竖屏的手机左右本来就没有要让的东西）；
 * - 一条边超过屏幕这一向的 15% 不像真的：先当物理像素除以 devicePixelRatio 试试，还超就扔掉。
 * 横竖按此刻页面的真实宽高判断，不按容器说的方向（容器的方向也可能是旧的）。
 */
const SA_MAX = 0.15;
let lastSa = null; // 记住容器最后报的原始值，页面尺寸变了（转屏）要按新的宽高重新算一遍
function cleanInset(v, span) {
  v = +v;
  if (!(v > 0) || !(span > 0)) return 0;
  const max = span * SA_MAX;
  if (v <= max) return v;
  const dpr = window.devicePixelRatio || 1;
  if (dpr > 1 && v / dpr <= max) return v / dpr;
  return 0;
}
function applySafeArea(sa) {
  if (!sa) return;
  lastSa = sa;
  const w = window.innerWidth, h = window.innerHeight;
  const portrait = w < h;
  const px = {
    top: cleanInset(sa.top, h),
    bottom: cleanInset(sa.bottom, h),
    left: portrait ? 0 : cleanInset(sa.left, w),
    right: portrait ? 0 : cleanInset(sa.right, w),
  };
  const root = document.documentElement.style;
  for (const [k, side] of [['t', 'top'], ['r', 'right'], ['b', 'bottom'], ['l', 'left']]) {
    root.setProperty(`--sa-${k}`, `max(env(safe-area-inset-${side}, 0px), ${Math.round(px[side])}px)`);
  }
  // 留个底：再有玩家报排版不对，让他打开调试看这一行就知道容器报了什么
  console.info('[toy] safeArea', JSON.stringify({ raw: sa, used: px, w, h }));
}

/** 页面尺寸变了（转屏、容器改大小）以后调：按新的宽高把容器最后报的安全区重算一遍。要在重新排版之前调。 */
export function refreshSafeArea() {
  if (lastSa) applySafeArea(lastSa);
}

/**
 * onChange(state)：容器的方向、安全区变了以后调（游戏要重新排版）。
 * 返回 null 表示这个环境不能切横竖屏；否则返回 { state, setLandscape(on) }。
 */
export async function initPlatform(onChange) {
  if (!(await loadSdk())) return null;
  const toy = window.toy;
  let ok = false;
  try {
    ok = await toy.isSupport('setContainerMode');
  } catch {}
  if (!ok) return null;
  const state = { orientation: 'portrait', immersive: false };
  try {
    toy.onContainerChange((s) => {
      console.info('[toy] container', JSON.stringify(s));
      state.orientation = s.orientation;
      state.immersive = s.immersive;
      applySafeArea(s.safeArea);
      onChange?.(state);
    });
  } catch {}
  return {
    state,
    /** 切到横屏（同时开沉浸）或者切回竖屏。真切过去没有，以 onChange 收到的状态为准。 */
    setLandscape(on) {
      return toy.setContainerMode({ orientation: on ? 'landscape' : 'portrait', immersive: !!on }).catch(() => {});
    },
  };
}

/**
 * 云存档：存在 B 站账号上，换设备、清缓存都不会丢。
 * 为什么要它：游戏是嵌在另一个域名的框里跑的，浏览器给这种框的本地存储很不牢靠
 * （用户清缓存、手机清理、有的浏览器关掉就清、别的 Toy 清本地存储，都会把存档带走）。
 * 返回 null 表示这个环境用不了（本机、预览页、SDK 没拉到）；否则返回 { load(), save(text) }。
 * 注意：云存档接口是同一个 Toy 的所有玩家共用一份限流额度，只能在关键节点存，不能每次改动都存。
 */
const CLOUD_KEY = 'save_v3';
export async function initCloud() {
  if (!(await loadSdk())) return null;
  const toy = window.toy;
  try {
    if (!(await toy.isSupport('getCloudStorage')) || !(await toy.isSupport('setCloudStorage'))) return null;
  } catch {
    return null;
  }
  return {
    /** 读云端的存档文本；没存过返回 null。没登录、网络不通会抛错。 */
    async load() {
      const r = await toy.getCloudStorage([CLOUD_KEY]);
      const v = r?.[CLOUD_KEY];
      return typeof v === 'string' && v ? v : null;
    },
    save(text) {
      return toy.setCloudStorage({ [CLOUD_KEY]: text });
    },
  };
}

/**
 * 解锁任务：关注作者 + 给指定视频点赞、收藏。
 * 接口取自 Toy JS SDK：getAuthorRelation（是否关注了这个 Toy 的作者）、getVideoUserActions（对视频点没点赞、收藏）、
 * getAuthorProfile（拿作者 mid，用来跳空间）、navigate（跳视频页 / 作者空间，必须在用户点击里调）。
 * SDK 只能“查”，不能替玩家关注、点赞：玩家得自己跳过去点，回来再查。
 * 本机开发没有 SDK：返回一个模拟的，点任务行就当做完了，方便预览整个流程。
 */
export const SOCIAL_VIDEO = 'BV1bK1BzQEBx';

// 返回结构是 2026-12-03 在正式链接上用 ?gatetest 实测拿到的：
//   getAuthorRelation → { status: 'ok', data: { isFollowing, isAuthor, isOldFan, hasFanMedal, isCharging, followTime? } }
//   getVideoUserActions → { status: 'ok', items: [{ aid, bvid, ref: { bvid }, status: 'ok', liked, coinCount, favorited }] }
// 认不出来（status 不是 ok、字段缺了、类型不对）一律返回 null：调用方按“查不了，不拦”处理。
/** 关注关系 → true / false / null。作者本人自己关注不了自己，算完成。 */
export function parseFollow(r) {
  if (r?.status !== 'ok' || !r.data) return null;
  if (r.data.isAuthor === true) return true;
  return typeof r.data.isFollowing === 'boolean' ? r.data.isFollowing : null;
}
/** 视频互动 → { like, fav }，各是 true / false / null。 */
export function parseActions(r, bvid) {
  const none = { like: null, fav: null };
  if (r?.status !== 'ok' || !Array.isArray(r.items)) return none;
  const it = r.items.find((x) => x?.bvid === bvid || x?.ref?.bvid === bvid);
  if (!it || it.status !== 'ok') return none;
  return {
    like: typeof it.liked === 'boolean' ? it.liked : null,
    fav: typeof it.favorited === 'boolean' ? it.favorited : null,
  };
}

/**
 * 返回 null 表示这个环境查不了（SDK 没拉到、接口不支持）：调用方就别拦玩家了。
 * 否则返回 { mock, check(), open(task) }：
 * - check() → { follow, like, fav }，各是 true / false / null（null 是接口返回认不出来）；没登录、网络不通会抛错。
 * - open('follow' | 'like' | 'fav') 跳到能做这件事的页面。要在点击事件里同步调。
 */
export async function initSocial() {
  if (LOCAL) {
    const done = { follow: false, like: false, fav: false };
    return {
      mock: true,
      async check() {
        await new Promise((r) => setTimeout(r, 400));
        return { ...done, raw: { mock: true, ...done } };
      },
      open(task) {
        done[task] = true;
      },
    };
  }
  if (!(await loadSdk())) return null;
  const toy = window.toy;
  try {
    const [a, b, c] = await Promise.all(['getAuthorRelation', 'getVideoUserActions', 'navigate'].map((m) => toy.isSupport(m)));
    if (!a || !b || !c) return null;
  } catch {
    return null;
  }
  let mid = null;
  toy.getAuthorProfile?.().then((p) => {
    const m = p?.mid ?? p?.data?.mid ?? p?.uid;
    if (/^\d+$/.test(String(m ?? ''))) mid = String(m);
  }).catch(() => {});
  return {
    mock: false,
    async check() {
      // 两个分开查：哪个报错一眼能看出来（比如作者本人查不了“是否关注自己”）
      const [a, b] = await Promise.allSettled([
        toy.getAuthorRelation(),
        toy.getVideoUserActions({ videos: [{ bvid: SOCIAL_VIDEO }] }),
      ]);
      const why = (x) => (x.status === 'rejected' ? `${x.reason?.code ?? ''} ${x.reason?.message ?? x.reason}`.trim() : undefined);
      const raw = { rel: a.value, act: b.value, relErr: why(a), actErr: why(b) };
      console.info('[toy] social', JSON.stringify(raw));
      if (raw.relErr || raw.actErr) {
        const e = new Error(raw.relErr || raw.actErr);
        e.raw = raw;
        throw e;
      }
      return { follow: parseFollow(a.value), ...parseActions(b.value, SOCIAL_VIDEO), raw };
    },
    open(task) {
      // 关注去作者空间（拿不到 mid 就去视频页，视频页上也能关注）；点赞收藏去视频页
      const m = mid ?? (Number.isSafeInteger(window.__TOY_META__?.author_mid) ? String(window.__TOY_META__.author_mid) : null); // 宿主注入的作者 mid 兜底
      const req = task === 'follow' && m ? { type: 'space', id: m } : { type: 'video', id: SOCIAL_VIDEO };
      toy.navigate(req).catch((e) => console.warn('[toy] navigate', e));
    },
  };
}
