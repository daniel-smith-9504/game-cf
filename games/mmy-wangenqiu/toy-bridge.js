// 进阶角色需关注本 Toy 作者，并完成该视频的点赞、投两枚硬币和收藏。
window.TOY_CONFIG = { bvid: "BV1BS4h6WEQE", groupBvid: "BV1mUWn6YEGk" };

window.ToyBridge = (() => {
  let checking = null;
  let checkingGroup = null;
  const bvid = () => String(window.TOY_CONFIG?.bvid || "").trim();
  const groupBvid = () => String(window.TOY_CONFIG?.groupBvid || "").trim();
  const isHost = () => true;
  const timeout = (promise, ms = 6500) => Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error("请求超时")), ms))
  ]);
  function reason(status) {
    return ({ unauthorized: "请先登录B站", author_mismatch: "视频不是本 Toy 作者的稿件", video_not_found: "视频不存在或不可查询",
      unsupported: "当前环境不支持核验", timeout: "请求超时" })[status] || `核验失败：${status || "未知错误"}`;
  }
  function rankFailure(error) {
    const detail = String(error?.code ?? error?.message ?? error ?? "");
    if (detail.includes("307044")) return new Error("排行榜请求过于频繁，请稍后手动重试");
    return error instanceof Error ? error : new Error("排行榜请求失败，请稍后再试");
  }
  function checkTriple() {
    if (checking) return checking;
    checking = (async () => {
      const video = bvid();
      if (!/^BV[0-9A-Za-z]{10}$/.test(video)) return { unlocked: false, message: "尚未配置解锁视频 BV 号" };
      if (!isHost() || typeof window.toy.getAuthorRelation !== "function" || typeof window.toy.getVideoUserActions !== "function")
        return { unlocked: false, message: "请在 B站 Toy 页面登录后检查关注与三连" };
      try {
        const [relation, result] = await Promise.all([
          timeout(window.toy.getAuthorRelation()),
          timeout(window.toy.getVideoUserActions({ videos: [{ bvid: video }] }))
        ]);
        if (relation?.status !== "ok") return { unlocked: false, message: reason(relation?.status) };
        if (!result || !["ok", "partial"].includes(result.status) || !Array.isArray(result.items)) {
          return { unlocked: false, message: reason(result?.status) };
        }
        const item = result.items.find(entry => entry?.bvid === video);
        if (!item || item.status !== "ok") return { unlocked: false, message: reason(item?.status || "结果不匹配") };
        const followed = relation.data?.isFollowing === true;
        const triple = item.liked === true && Number.isInteger(item.coinCount) && item.coinCount >= 2 && item.favorited === true;
        const unlocked = followed && triple;
        return { unlocked, followed, triple, message: unlocked ? "已解锁全部角色，主角技能冷却减半" :
          `解锁需${followed ? "" : "关注作者、"}${item.liked === true ? "" : "点赞、"}${Number.isInteger(item.coinCount) && item.coinCount >= 2 ? "" : "投至少 2 枚硬币、"}${item.favorited === true ? "" : "收藏"}`.replace(/、$/, "") };
      } catch (error) { return { unlocked: false, message: reason(error?.message === "请求超时" ? "timeout" : "请求异常") }; }
    })().finally(() => { checking = null; });
    return checking;
  }
  function checkGroupTriple() {
    if (checkingGroup) return checkingGroup;
    checkingGroup = (async () => {
      const video = groupBvid();
      if (!/^BV[0-9A-Za-z]{10}$/.test(video)) return { unlocked: false, message: "尚未配置模式解锁视频" };
      if (!isHost() || typeof window.toy.getVideoUserActions !== "function")
        return { unlocked: false, message: "请在 B站 Toy 页面登录后检查模式解锁" };
      try {
        const result = await timeout(window.toy.getVideoUserActions({ videos: [{ bvid: video }] }));
        if (!result || !["ok", "partial"].includes(result.status) || !Array.isArray(result.items))
          return { unlocked: false, message: reason(result?.status) };
        const item = result.items.find(entry => entry?.bvid === video);
        if (!item || item.status !== "ok") return { unlocked: false, message: reason(item?.status || "结果不匹配") };
        const unlocked = item.liked === true && Number.isInteger(item.coinCount) && item.coinCount >= 2 && item.favorited === true;
        return { unlocked, message: unlocked ? "BOSS 和小队模式已解锁" :
          `解锁需${item.liked === true ? "" : "点赞、"}${Number.isInteger(item.coinCount) && item.coinCount >= 2 ? "" : "投至少 2 枚硬币、"}${item.favorited === true ? "" : "收藏"}`.replace(/、$/, "") };
      } catch (error) { return { unlocked: false, message: reason(error?.message === "请求超时" ? "timeout" : "请求异常") }; }
    })().finally(() => { checkingGroup = null; });
    return checkingGroup;
  }
  function navigateToVideo(video = bvid()) {
    if (!/^BV[0-9A-Za-z]{10}$/.test(video)) return Promise.reject(new Error("解锁视频 BV 号无效"));
    if (!isHost() || typeof window.toy.navigate !== "function") return Promise.reject(new Error("请在 B站 Toy 中打开游戏后使用站内跳转"));
    try {
      // 必须在用户点击的同步调用栈里触发原生站内跳转。
      return Promise.resolve(window.toy.navigate({ type: "video", id: video })).then(result => {
        if (result?.status && result.status !== "ok") throw new Error(reason(result.status));
        return result;
      });
    } catch (error) { return Promise.reject(error); }
  }
  const validBoard = board => Number.isInteger(board) && board >= 1 && board <= 2;
  async function getMyStage(board = 1) {
    if (!validBoard(board)) return null;
    if (!isHost() || typeof window.toy.getMyRank !== "function") return null;
    try {
      const data = await timeout(window.toy.getMyRank({ board, period: "all" }));
      return data?.ranked === true && Number.isInteger(data.score) ? data.score : 0;
    } catch (_) { return null; }
  }
  async function submitStage(stage, board = 1) {
    if (!Number.isInteger(stage) || stage < 1 || !validBoard(board) || !isHost() || typeof window.toy.submitScore !== "function") throw new Error("当前无法上传关卡成绩");
    try {
      const result = await timeout(window.toy.submitScore({ board, score: stage }));
      if (!Number.isInteger(result?.score) || result.score < stage) throw new Error("平台没有确认关卡成绩");
      return result.score;
    } catch (error) { throw rankFailure(error); }
  }
  async function loadRank(board = 1) {
    if (!validBoard(board)) throw new Error("排行榜编号无效");
    if (!isHost() || typeof window.toy.getRankList !== "function") throw new Error("排行榜需在 B站 Toy 页面查看");
    try {
      const rows = await timeout(window.toy.getRankList({ board, period: "all", limit: 20 }));
      if (!Array.isArray(rows)) throw new Error("排行榜返回数据异常");
      return rows.filter(row => Number.isInteger(row?.rank) && Number.isInteger(row?.score))
        .map(row => ({ rank: row.rank, stage: row.score, nickname: String(row.nickname || "B站玩家") }));
    } catch (error) { throw rankFailure(error); }
  }
  return { bvid, groupBvid, isHost, checkTriple, checkGroupTriple, navigateToVideo, getMyStage, submitStage, loadRank };
})();
