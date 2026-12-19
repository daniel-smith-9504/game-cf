// 联机暂时关闭；以后开放时启用 enabled 并配置 wss:// 房间服务地址。
window.ONLINE_CONFIG = { enabled: false, serverUrl: "" };

window.createOnlineClient = function (onMessage) {
  let socket = null;
  const local = ["localhost", "127.0.0.1"].includes(location.hostname);
  function match(ballId, tripleVerified, address, mode = "random", roomCode = "") {
    if (window.ONLINE_CONFIG.enabled !== true) throw new Error("联机模式以后开放");
    const url = (address || "").trim() || window.ONLINE_CONFIG.serverUrl || (local ? "ws://127.0.0.1:8766/match" : "");
    if (!url) throw new Error("联机房间服务尚未配置 WSS 地址");
    if (location.protocol === "https:" && !url.startsWith("wss://")) throw new Error("B站页面需要 wss:// 房间地址");
    if (!/^wss?:\/\/[^/?#]+\/match\/?$/.test(url)) throw new Error("房间地址应为 wss://域名/match");
    close();
    const current = new WebSocket(url);
    socket = current;
    current.addEventListener("open", () => {
      if (socket === current) current.send(JSON.stringify({ type: "join", ballId, tripleVerified: tripleVerified === true, mode, roomCode }));
    });
    current.addEventListener("message", event => {
      if (socket !== current) return;
      try { const message = JSON.parse(event.data); if (message && typeof message.type === "string") onMessage(message); } catch (_) {}
    });
    current.addEventListener("error", () => { if (socket === current) onMessage({ type: "error", message: "房间服务连接失败" }); });
    current.addEventListener("close", () => { if (socket === current) { socket = null; onMessage({ type: "closed" }); } });
  }
  function send(message) { if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify(message)); }
  function close() { if (socket) { const current = socket; socket = null; current.close(); } }
  return { match, send, close, get connected() { return socket?.readyState === WebSocket.OPEN; } };
};
