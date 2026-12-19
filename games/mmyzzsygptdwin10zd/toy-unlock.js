"use strict";

const horrorAccess = (() => {
  const video = "BV1WR1szrEca";
  let state = { allowed: false, checking: false, message: "在 B站 Toy 内核验互动即可开启。" };
  let generation = 0, job = null, away = false, navigating = false;
  let onChange;

  function publish(next) {
    const changed = state.allowed !== next.allowed;
    state = next;
    onChange?.(changed);
  }

  function timed(result) {
    let timer;
    return Promise.race([
      result,
      new Promise((_, reject) => { timer = setTimeout(() => reject({ code: "timeout" }), 8000); })
    ]).finally(() => clearTimeout(timer));
  }

  function messageFor(status) {
    return {
      unauthorized: "请登录 B站账号后重新核验。",
      unsupported: "请在 B站 Toy 内打开并核验。",
      denied: "互动查询未获授权，请在 B站 Toy 内重新打开。",
      author_mismatch: "该视频需要是本 Toy 作者投稿或共创的视频。",
      video_not_found: "暂时找不到指定的视频。",
      video_invisible: "指定视频对当前账号不可见。",
      timeout: "B站查询超时，请重新核验。",
      incomplete: "B站返回的互动状态不完整，请重新核验。"
    }[status] || "暂时无法核验互动，请重试。";
  }

  function verify() {
    if (document.hidden) return Promise.resolve(false);
    if (job) return job;
    const sdk = window.toy;
    if (typeof sdk?.getAuthorRelation !== "function" || typeof sdk.getVideoUserActions !== "function") {
      publish({ allowed: false, checking: false, message: messageFor("unsupported") });
      return Promise.resolve(false);
    }

    const request = generation;
    publish({ allowed: false, checking: true, message: "正在核验关注、点赞、收藏和投币…" });
    const requestState = async () => {
      const [follow, actions] = await timed(Promise.all([
        Promise.resolve().then(() => sdk.getAuthorRelation()),
        Promise.resolve().then(() => sdk.getVideoUserActions({ videos: [{ bvid: video }] }))
      ]));
      if (follow?.status !== "ok") throw { code: follow?.status || "incomplete" };
      if (actions?.status !== "ok" && actions?.status !== "partial") throw { code: actions?.status || "incomplete" };
      const item = Array.isArray(actions.items) && actions.items.find((entry) =>
        typeof entry?.bvid === "string" && entry.bvid.toUpperCase() === video.toUpperCase());
      if (item?.status !== "ok") throw { code: item?.status || "incomplete" };
      const following = follow.data?.isFollowing, { liked, favorited, coinCount } = item;
      if (typeof following !== "boolean" || typeof liked !== "boolean" || typeof favorited !== "boolean" ||
          !Number.isInteger(coinCount) || coinCount < 0) throw { code: "incomplete" };
      const missing = [];
      if (!following) missing.push("关注作者");
      if (!liked) missing.push("点赞");
      if (!favorited) missing.push("收藏");
      if (coinCount < 2) missing.push("投币 " + coinCount + "/2");
      const allowed = missing.length === 0;
      return { allowed, checking: false, message: allowed ? "恐怖完整版已开启" : "还差 " + missing.join("、") };
    };
    job = requestState().catch((error) => ({
      allowed: false, checking: false, message: messageFor(error?.code || error?.type)
    })).then((next) => {
      if (request !== generation || document.hidden) return false;
      publish(next);
      return next.allowed;
    }).finally(() => {
      if (request === generation) job = null;
    });
    return job;
  }

  function leave() {
    if (away) return;
    away = true;
    generation++;
    job = null;
    publish({ allowed: false, checking: false, message: "回到游戏后核验互动状态。" });
  }

  function returned() {
    if (!away || document.hidden) return;
    away = false;
    verify();
  }

  async function openVideo() {
    if (navigating) return;
    const sdk = window.toy;
    navigating = true;
    let before = state;
    try {
      if (typeof sdk?.navigate !== "function") throw { code: "unsupported" };
      const result = sdk.navigate({ type: "video", id: video });
      leave();
      before = state;
      const opened = await timed(result);
      if (opened === false || (opened?.status && opened.status !== "ok")) {
        throw { code: opened?.status };
      }
    } catch (error) {
      if (state === before && !state.checking && !state.allowed) {
        publish({ allowed: false, checking: false, message: error?.code === "unsupported"
          ? "请在 B站 Toy 内打开视频。"
          : "视频打开失败，请重试。" });
      }
    } finally {
      navigating = false;
    }
  }

  function connect(listener) {
    onChange = listener;
    window.addEventListener("blur", leave);
    window.addEventListener("focus", returned);
    window.addEventListener("pagehide", leave);
    window.addEventListener("pageshow", returned);
    document.addEventListener("visibilitychange", () => document.hidden ? leave() : returned());
    document.addEventListener("pointerdown", (event) => {
      // Some in-app video views return without firing focus or visibilitychange.
      if (event.isTrusted && !navigating && event.target.closest("#game-screen") &&
          !event.target.closest('[data-act="horror-video"], [data-act="horror-check"]')) returned();
    }, true);
    if (window.toy) {
      verify();
    } else if (location.protocol === "https:" || location.protocol === "http:") {
      const sdk = document.createElement("script");
      sdk.src = "_ext/s1.hdslb.com/bfs/seed/toy/app/sdk/toy-sdk.js";
      sdk.addEventListener("load", verify, { once: true });
      sdk.addEventListener("error", verify, { once: true });
      document.head.append(sdk);
    } else {
      verify();
    }
  }

  return { connect, verify, openVideo, get state() { return state; } };
})();
