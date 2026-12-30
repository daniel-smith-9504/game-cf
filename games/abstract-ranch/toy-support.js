(function () {
  "use strict";
  const config = window.RANCH_TOY_SUPPORT;
  if (!/^BV[0-9A-Za-z]{10}$/.test(config?.bvid || "") || !/^\d+$/.test(config?.authorId || "")) return;

  function getToy() {
    try { return window.parent.toy ?? window.toy; } catch { return window.toy; }
  }

  async function read(method, argument) {
    const sdk = getToy();
    if (typeof sdk?.[method] !== "function") return null;
    let timeout;
    try {
      return await Promise.race([
        Promise.resolve().then(() => argument ? sdk[method](argument) : sdk[method]()),
        new Promise(resolve => { timeout = setTimeout(() => resolve(null), 5000); })
      ]);
    } catch {
      return null;
    } finally {
      clearTimeout(timeout);
    }
  }

  function show(body, onVerified, onReturn) {
    const intro = document.createElement("p");
    intro.textContent = "关注作者并为《抽象牧场》投稿三连，即可继续扩建池塘。在视频里长按点赞即可三连。";
    const items = document.createElement("div");
    items.className = "support-guide";
    const message = document.createElement("p");
    message.setAttribute("role", "status");
    message.textContent = "完成后回来，点「检查解锁」。";

    function step(label, type, id, url, action) {
      const row = document.createElement("div");
      row.className = "support-step";
      const name = document.createElement("strong");
      name.textContent = label + " · 待核验";
      const link = document.createElement("a");
      link.className = "paper-button";
      link.href = url;
      link.target = "_blank";
      link.rel = "noopener";
      link.textContent = action;
      link.onclick = event => {
        const sdk = getToy();
        if (typeof sdk?.navigate !== "function") return;
        try {
          const result = sdk.navigate({ type, id });
          event.preventDefault();
          Promise.resolve(result).catch(() => {
            message.textContent = "暂时无法跳转，请从 B 站 App 打开牧场后重试。";
          });
        } catch {}
      };
      row.append(name, link);
      items.appendChild(row);
      return name;
    }

    const followLabel = step("关注作者", "space", config.authorId,
      "https://space.bilibili.com/" + config.authorId, "前往关注");
    const tripleLabel = step("投稿三连", "video", config.bvid,
      "https://www.bilibili.com/video/" + config.bvid, "去视频三连");
    const check = document.createElement("button");
    check.type = "button";
    check.className = "solid-button";
    check.textContent = "检查解锁";
    check.onclick = async () => {
      check.disabled = true;
      message.textContent = "正在核验关注和三连…";
      const [relation, actions] = await Promise.all([
        read("getAuthorRelation"),
        read("getVideoUserActions", { videos: [{ bvid: config.bvid }] })
      ]);
      if (!body.contains(check)) return;
      const following = relation?.status === "ok" ? relation.data?.isFollowing : null;
      const video = Array.isArray(actions?.items) ? actions.items.find(item => item.bvid === config.bvid) : null;
      const triple = video?.status === "ok" && video.liked === true && Number(video.coinCount) > 0 && video.favorited === true;
      followLabel.textContent = "关注作者 · " + (following === true ? "已完成" : following === false ? "未完成" : "待核验");
      tripleLabel.textContent = "投稿三连 · " + (triple ? "已完成" : video?.status === "ok" ? "未完成" : "待核验");
      if (following === true && triple) {
        onVerified();
        message.textContent = "已核验，可以继续扩建池塘。";
        check.textContent = "返回牧场";
        check.onclick = onReturn;
        check.disabled = false;
        return;
      }
      check.disabled = false;
      message.textContent = typeof following !== "boolean" || video?.status !== "ok"
        ? "暂时无法核验，请登录 B 站 App 后重试。"
        : "两项都完成后，再点「检查解锁」。";
    };
    body.append(intro, items, message, check);
  }

  window.RanchToySupport = { show };
}());
