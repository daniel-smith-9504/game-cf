"use strict";

const $ = (id) => document.getElementById(id);
const desktop = $("desktop");
const windowLayer = $("windows");
const overlay = $("overlay");
const bootMarkup = overlay.innerHTML;
const menu = $("context");
const storageKey = "offline-echo-v1";
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const entity = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
const esc = (value) => String(value).replace(/[&<>"']/g, (char) => entity[char]);
const icon = (type) => '<span class="icon icon-' + type + '" aria-hidden="true"></span>';


const unique = (items, value) => { if (!items.includes(value)) items.push(value); };
const clamp = (value, min, max) => Math.max(min, Math.min(value, max));

const clockSpeed = 90;
const shiftStart = Date.UTC(2021, 10, 18, 23, 47);
const shiftLength = (5 * 60 + 13) * 60 / clockSpeed;
// Keep the night moving. The first interruption arrives quickly, then the
// pressure grows while unresolved anomalies remain on the desktop.
const spreadSeconds = [6, 12, 17, 22];

function eventOrder(collected) {
  const groups = [["clip","carbon","glassprint"], ["clock","recall"], ["mentions","capacity","rewind"],
    ["letter","portrait"], ["ghost","typing","overprint"], ["mirror","redact","witness"],
    ["wall","pointer","seat"], ["origin","reflection"]];
  const order = groups.flatMap((group) => {
    for (let i = group.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [group[i], group[j]] = [group[j], group[i]];
    }
    return group;
  });
  return [...order.filter((id) => !collected.includes(id)), ...order.filter((id) => collected.includes(id))];
}

function newRun(collected = []) {
  return { rules: 3, armed: false, elapsed: 0, captured: [], active: [], order: eventOrder(collected),
    due: spreadSeconds[0], introSeen: false, flags: [], apps: [], eggs: [], restored: false, ending: "" };
}

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (saved && saved.run && Array.isArray(saved.endingBook) && Array.isArray(saved.zipBook) && Array.isArray(saved.eggBook)) return saved;
  } catch (error) {
    console.info("档案未能读取", error);
  }
  return { run: newRun(), zipBook: [], endingBook: [], eggBook: [], slow: false, sound: true };
}

let saveData = load();
let run = saveData.run;
// Older saves stored the number of completed events and one outstanding deadline.
if (!Array.isArray(run.captured)) {
  run.captured = EVENTS.slice(0, run.stage).map((event) => event.id);
  const pending = EVENTS[run.stage];
  run.active = pending && run.deadline != null && !run.ending
    ? [{ id: pending.id, deadline: run.deadline, extended: Boolean(run.extended) }] : [];
  delete run.stage;
  delete run.deadline;
  delete run.extended;
}
if (run.rules !== 3) {
  run.active = [...new Set(run.active.map((entry) => entry.id))];
  run.elapsed = Math.min(shiftLength, run.elapsed / clockSpeed);
  run.due = run.elapsed + spreadSeconds[Math.min(3, run.active.length)];
  run.order = eventOrder(saveData.zipBook);
  run.introSeen = false;
  run.rules = 3;
  delete run.warningPending;
}
run.order = [...new Set([...run.order, ...eventOrder(saveData.zipBook)])];
let windows = new Map();
let front = "";
let z = 20;
let selection = null;
let paused = false;
let contextTarget = null;
let archiveTab = "session";
let chatTab = "group";
let browserPage = "home";
let browserHistory = ["home"];
let browserIndex = 0;
let searchQuery = "";
let searchScope = "";
let clockClicks = 0;
let clockHit = 0;
let lastFrame = performance.now();
let lastSaved = -1;
let crashToken = 0;
let desktopHidden = [];
let longPress = null;

function persist() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(saveData));
  } catch (error) {
    if (!persist.warned) {
      persist.warned = true;
      notify("本机存储不可用。关闭页面前可以手动导出已收容的 ZIP。");
    }
  }
}

function liveEvent(where) {
  if (run.ending) return;
  return EVENTS.find((event) => event.where === where && run.active.includes(event.id));
}

function canResolveStory() {
  return run.ending === "dawn" && coreEvents.every((event) => saveData.zipBook.includes(event.id));
}

function gameDate() {
  return new Date(shiftStart + Math.round(Math.min(run.elapsed, shiftLength) * clockSpeed * 1000));
}

function currentZips() {
  return EVENTS.filter((event) => run.captured.includes(event.id));
}

function timeOfRun() {
  return gameDate().toISOString().slice(11, 16);
}

function notify(message, urgent = false) {
  const item = document.createElement("div");
  item.className = "notice" + (urgent ? " urgent" : "");
  item.textContent = message;
  $("notices").append(item);
  if ($("notices").children.length > 2) $("notices").firstElementChild.remove();
  setTimeout(() => item.remove(), 3400);
}

function notifyAnomalyCount() {
  const notices = $("notices");
  notices.querySelector(".anomaly-count")?.remove();
  const notice = document.createElement("div");
  notice.className = "notice anomaly-count";
  const title = document.createElement("strong");
  title.textContent = "系统通知";
  notice.append(title, "还有 " + run.active.length + " 处异常未找到。");
  notices.append(notice);
  if (notices.children.length > 2) notices.firstElementChild.remove();
  setTimeout(() => notice.remove(), 5200);
}

function renderHorrorAccess(changed = false) {
  const { allowed, checking, message } = horrorAccess.state;
  for (const card of document.querySelectorAll(".horror-unlock")) {
    card.toggleAttribute("data-unlocked", allowed);
    card.querySelector('[data-act="horror-check"]').disabled = checking;
    card.querySelector(".horror-unlock-status").textContent = message;
  }
  if (!changed) return;
  desktop.classList.remove("event-arrival");
  renderDesk();
  refreshViews(() => true);
  if (allowed) {
    for (const notice of $("notices").querySelectorAll(".anomaly-count")) notice.remove();
  } else {
    for (const notice of $("notices").querySelectorAll(".urgent")) notice.remove();
    if (overlay.matches(".cascading, .blue")) showPlainFailure();
    else if (!overlay.hidden && run.ending === "dawn" && $("end-title")) showEnding();
    if (!checking && run.active.length) notifyAnomalyCount();
  }
}

function sound(kind) {
  if (!horrorAccess.state.allowed && ["alert", "rewind", "error"].includes(kind)) return;
  if (saveData.sound && !document.hidden) echoAudio.play(kind);
}

function updateAtmosphere() {
  const visible = !document.hidden;
  const full = horrorAccess.state.allowed;
  const level = full && visible && overlay.hidden && !paused && run.armed && !run.ending ? Math.min(run.active.length, 3) : 0;
  echoAudio.mix(saveData.sound && visible, level);
  if (saveData.sound && level) echoAudio.update();
  if (!full || !run.active.length || run.ending || saveData.danmaku === false) echoFeed(0, run.elapsed);
  else if (level) echoFeed(level, run.elapsed);
}

function unlock(app, silent = false) {
  if (!run.apps.includes(app)) {
    run.apps.push(app);
    if (!silent) notify("已恢复快捷方式 · " + LOCATIONS[app].name);
    renderDesk();
    renderTasks();
  }
}

function renderDesk() {
  const fault = liveEvent("desktop");
  const wall = liveEvent("wallpaper");
  const full = horrorAccess.state.allowed;
  desktop.toggleAttribute("data-full-horror", full);
  renderHaunting(full && !run.ending ? run.active.length : 0);
  updateAtmosphere();
  const items = ["trash", "pc", "bait", ...(run.ending === "wipe" ? [] : run.apps)];
  if (canResolveStory()) items.push("finale");
  if (liveEvent("carbon")) items.push("inspect:carbon");
  if (fault) items.push("inspect:" + fault.id);
  if (run.ending !== "wipe") items.push(...currentZips().map((item) => "zip:" + item.id));
  if (saveData.sortBy === "name" || saveData.sortBy === "type") {
    items.sort((a, b) => {
      const first = itemInfo(a), second = itemInfo(b);
      const type = saveData.sortBy === "type" ? first.icon.localeCompare(second.icon) : 0;
      return type || first.name.localeCompare(second.name, "zh-CN");
    });
  }
  desktop.dataset.iconSize = saveData.iconSize || "medium";
  $("desktop-icons").innerHTML = items.map((id) => {
    const item = itemInfo(id);
    return '<button class="desk-item" data-item="' + id + '" title="' + esc(item.name) + '">' + icon(item.icon) +
      '<span class="desk-label">' + esc(item.name) + '</span></button>';
  }).join("");
  $("wall-fault").innerHTML = full ? (wall
    ? '<button class="wall-glitch" aria-label="壁纸上错位的窗格" data-item="fault:' + wall.id + '"></button>' : "") +
    (liveEvent("pointer") ? '<button class="stray-cursor" data-item="fault:pointer" aria-label="第二个鼠标指针"><i></i><span>正在替你转发…</span></button>' : "") +
    (liveEvent("glass") ? '<button class="glass-print" data-item="fault:glassprint" aria-label="玻璃上的指印"><i></i><i></i><i></i><i></i><i></i></button>' : "")
    : [[wall, "壁纸错位", 69, 42], [liveEvent("pointer"), "重复游标", 55, 46], [liveEvent("glass"), "屏幕印记", 34, 35]]
      .filter(([event]) => event).map(([event, label, x, y]) =>
        '<button class="plain-fault" data-item="fault:' + event.id + '" style="--fault-x:' + x + '%;--fault-y:' + y + '%">' + label + '</button>').join("");
  const clockButton = $("clock").parentElement;
  if (liveEvent("clock")) clockButton.dataset.item = "fault:clock";
  else delete clockButton.dataset.item;

  $("sound-button").setAttribute("aria-pressed", String(saveData.sound));
  refreshSelection();
}

function itemInfo(id) {
  if (!id) return;
  if (id.startsWith("file:")) return FILES[id.slice(5)];
  if (id.startsWith("egg:")) {
    const egg = EGGS[id.slice(4)];
    return egg && { ...egg, icon: "note" };
  }
  if (id.startsWith("zip:")) {
    const event = EVENTS.find((entry) => entry.id === id.slice(4));
    return event && { name: event.archive, icon: "zip", event };
  }
  if (id.startsWith("fault:") || id.startsWith("inspect:")) {
    const event = EVENTS.find((entry) => entry.id === id.split(":")[1]);
    return event && { name: event.name, icon: event.icon, event };
  }
  return LOCATIONS[id];
}

function renderClock() {
  $("clock").textContent = timeOfRun();
  const day = gameDate();
  document.querySelector(".clock small").textContent = liveEvent("clock") ? "2021/11/31" : day.getUTCFullYear() + "/" + (day.getUTCMonth() + 1) + "/" + day.getUTCDate();
  const calendarTime = document.querySelector(".calendar-time");
  if (calendarTime) {
    if ($("tray-panel").dataset.date !== day.toISOString().slice(0,10) && !$("tray-panel").hidden) {
      $("tray-panel").hidden = true;
      toggleTray("clock");
    } else calendarTime.textContent = timeOfRun();
  }
}

function sysWindow(key, title, type) {
  const element = document.createElement("section");
  element.className = "window";
  element.dataset.window = key;
  element.setAttribute("aria-label", title);
  element.innerHTML =
    '<div class="window-title" tabindex="-1"><div class="window-heading"></div><div class="win-controls">' +
    '<button data-win-action="min" aria-label="最小化" title="最小化">−</button>' +
    '<button data-win-action="max" aria-label="最大化或还原" title="最大化或还原">□</button>' +
    '<button data-win-action="close" aria-label="关闭" title="关闭">×</button></div></div><div class="win-content"></div>';
  if (key !== "explorer") {
    const offset = ((windows.size + 1) % 4) * 24;
    if (desktop.clientWidth > 580) {
      element.style.setProperty("--x", "calc(14% + " + offset + "px)");
      element.style.setProperty("--y", "calc(12% + " + offset + "px)");
    }
    if (type === "reader") {
      element.style.setProperty("--width", "min(525px, calc(100cqw - 16px))");
      element.style.setProperty("--height", "min(429px, 77cqh)");
    }
  }
  const win = { key, title, type, element, body: element.querySelector(".win-content"), history: [], pointer: 0 };
  windowLayer.append(element);
  windows.set(key, win);
  return win;
}

function focusWindow(win) {
  win.element.hidden = false;
  if (front !== win.key) {
    windows.get(front)?.element.classList.remove("active");
    front = win.key;
    win.element.classList.add("active");
    win.element.style.zIndex = String(++z);
    if (z > 9000) {
      [...windows.values()].sort((a, b) => Number(a.element.style.zIndex) - Number(b.element.style.zIndex))
        .forEach((item, index) => { item.element.style.zIndex = String(index + 10); });
      z = windows.size + 10;
    }
  }
  renderTasks();
}

function settleFront() {
  front = "";
  const visible = [...windows.values()].filter((win) => !win.element.hidden);
  visible.sort((a, b) => Number(b.element.style.zIndex) - Number(a.element.style.zIndex));
  if (visible.length) focusWindow(visible[0]);
  else renderTasks();
}

function controls(win, action) {
  if (action === "max") win.element.classList.toggle("maximized");
  if (action === "min") {
    win.element.hidden = true;
    win.element.classList.remove("active");
    if (front === win.key) settleFront();
    else renderTasks();
  }
  if (action === "close") {
    win.element.remove();
    windows.delete(win.key);
    if (front === win.key) settleFront();
    else renderTasks();
  }
}

function folderKey(location) {
  if (["trash"].includes(location)) return "trash";
  if (["bait", "drafts"].includes(location)) return "bait";
  return "explorer";
}

function openApp(id) {
  const info = itemInfo(id);
  if (!info) return;
  $("start-menu").hidden = true;
  $("tray-panel").hidden = true;
  if (info.path) {
    const key = folderKey(id);
    const win = windows.get(key) || sysWindow(key, info.name, "folder");
    if (win.location !== id) {
      win.history.splice(win.pointer + 1);
      win.history.push(id);
      win.pointer = win.history.length - 1;
      win.location = id;
    }
    renderWindow(win);
    focusWindow(win);
    return win;
  }
  if (id.startsWith("fault:")) {
    if (!run.active.includes(info.event.id)) return;
    notify("右键或长按异常本体，选择「压缩为 ZIP」。");
    return;
  }
  const inspecting = id.startsWith("inspect:");
  if (inspecting && !run.active.includes(info.event.id)) return;
  if (id.startsWith("file:") && info.flag) {
    unique(run.flags, info.flag);
    persist();
    refreshViews((win) => win.type === "finale");
  }
  if (id === "finale" && !canResolveStory()) return;
  if (id === "chat" || id === "browser") unlock(id, true);
  const isReader = inspecting || id.startsWith("file:") || id.startsWith("zip:") || id.startsWith("egg:");
  const win = windows.get(id) || sysWindow(id, info.name, isReader ? "reader" : id);
  win.info = info;
  renderWindow(win);
  focusWindow(win);
  if (id === "search") win.body.querySelector("input")?.focus();
  return win;
}

function renderWindow(win) {
  const scroll = win.body.querySelector(".scroll-content, .file-area, .chat-scroll");
  const oldTop = scroll?.scrollTop || 0;
  const info = win.type === "folder" ? LOCATIONS[win.location] : win.info;
  win.title = info.name;
  win.element.setAttribute("aria-label", info.name);
  win.element.querySelector(".window-heading").innerHTML = icon(info.icon) + "<span>" + esc(info.name) + "</span>";
  const renderers = {
    folder: () => folderContents(win),
    reader: () => readerContents(win),
    archive: archiveContents,
    chat: chatContents,
    browser: browserContents,
    finale: finaleContents,
    search: searchContents
  };
  let location = win.location || win.key;
  if (win.type === "chat") location = chatTab === "group" ? "chat" : chatTab;
  if (win.type === "browser") location = browserPage === "home" ? "browser" : browserPage;
  win.element.dataset.disturbance = horrorAccess.state.allowed ? liveEvent(location)?.effect || "" : "";
  win.body.innerHTML = renderers[win.type]();
  const nextScroll = win.body.querySelector(".scroll-content, .file-area, .chat-scroll");
  if (nextScroll) nextScroll.scrollTop = oldTop;
  refreshSelection();
}

function refreshViews(predicate) {
  for (const win of windows.values()) if (predicate(win)) renderWindow(win);
}

function folderHistory(win, direction) {
  const next = win.pointer + direction;
  if (next < 0 || next >= win.history.length) return;
  win.pointer = next;
  win.location = win.history[next];
  renderWindow(win);
}

function renderTasks() {
  const tasks = $("tasks");
  const pinned = [["explorer", "explorer", "文件资源管理器"]];
  const keys = new Set(pinned.map((item) => item[0]));
  const items = [...pinned];
  for (const id of run.ending === "wipe" ? [] : run.apps) {
    items.push([id, LOCATIONS[id].icon, LOCATIONS[id].name]);
    keys.add(id);
  }
  for (const id of ["trash", "bait", "archive", "finale", "search"]) {
    if (windows.has(id) && !keys.has(id)) {
      items.push([id, LOCATIONS[id].icon, LOCATIONS[id].name]);
      keys.add(id);
    }
  }
  const readers = [...windows.values()].filter((win) => !keys.has(win.key));
  if (readers.length) {
    const reader = readers.find((win) => win.key === front) || readers.at(-1);
    items.push([reader.key, "note", reader.title]);
  }
  tasks.innerHTML = items.map(([id, image, title]) => {
    const state = front === id ? " task-on" : "";
    return '<button class="task-app' + (windows.has(id) ? " task-open" : "") + state +
      '" data-task="' + id + '" title="' + esc(title) + '" aria-label="' + esc(title) + '">' + icon(image) + '</button>';
  }).join("");
}

function locationParent(location) {
  const parents = { docs: "pc", downloads: "pc", pictures: "pc", disk: "pc", logs: "disk", recovery: "pc", drafts: "bait" };
  return parents[location];
}

function faultRow(event, name = event.name) {
  return '<button type="button" class="file-item altered-file" data-item="fault:' + event.id + '">' +
    icon(event.icon) + '<span><strong>' + esc(name) + '</strong><small>' + esc(event.trace) + '</small></span></button>';
}

function folderFault(event) {
  if (!horrorAccess.state.allowed) return faultRow(event);
  if (event.id === "rewind") {
    return '<div class="tape-panel"><button class="fault-tape" data-item="fault:rewind">' +
      '<span>录音缓存 · −00:01</span><i aria-hidden="true"></i></button>' +
      '<button class="quiet-button" data-act="listen-tape">试听</button></div>';
  }
  if (event.id === "seat") {
    return '<button class="session-proof" data-item="fault:seat"><i aria-hidden="true"></i>' +
      '<span>最后一张登录快照<br><small>本机账户 · 检测到 2 张人脸</small></span></button>';
  }
  return faultRow(event);
}

function folderSections(location) {
  if (location === "pc") return [["文件夹", ["docs", "downloads", "pictures"]], ["设备和驱动器", ["disk", "recovery"]]];
  if (location === "trash") return [["已删除的项目", run.restored ? ["unedited"] : ["fragments", "unedited"]]];
  if (location === "docs" && run.restored) return [["资料", ["snapshot", "rules", "fragments"]]];
  return ITEM_SECTIONS[location] || [];
}

function folderItem(key) {
  const id = FILES[key] ? "file:" + key : key;
  const item = itemInfo(id);
  const driveSpace = { disk: [43, "56.8 GB 可用，共 100 GB"], recovery: [24, "7.4 GB 可用，共 10 GB"] };
  const drive = driveSpace[key];
  if (key === "disk" && liveEvent("disk")) {
    return '<button class="drive-item' + (horrorAccess.state.allowed ? ' impossible-drive' : '') + '" data-item="fault:capacity">' + icon("drive") +
      '<div><strong>本地磁盘 (C:)</strong><span class="disk-usage" style="--usage:100%"><i></i></span><small>437 GB 可用，共 100 GB</small></div></button>';
  }
  if (drive) return '<button class="drive-item" data-item="' + key + '">' + icon("drive") + '<div><strong>' + esc(item.name) +
    '</strong><span class="disk-usage" style="--usage:' + drive[0] + '%"><i></i></span><small>' + drive[1] + '</small></div></button>';
  return '<button class="file-item" data-item="' + id + '">' + icon(item.icon) + '<span><strong>' + esc(item.name) +
    '</strong>' + (item.size ? "<small>" + item.size + "</small>" : "") + "</span></button>";
}

function folderContents(win) {
  const location = win.location;
  const selected = LOCATIONS[location];
  const sections = folderSections(location);
  const fault = liveEvent(location);
  const count = sections.reduce((sum, [, items]) => sum + items.length, fault ? 1 : 0);
  const nav = (key) => '<button data-open="' + key + '" class="' + (location === key ? "chosen" : "") + '">' + icon(LOCATIONS[key].icon) + LOCATIONS[key].name + '</button>';
  const parent = locationParent(location);
  const crumbTrail = parent ? '<button data-open="' + parent + '">' + LOCATIONS[parent].name + '</button><span>›</span>' : "";
  const toolbar = '<div class="explorer-toolbar"><button class="nav-btn" data-act="back" title="后退" aria-label="后退" ' + (!win.pointer ? "disabled" : "") + '>‹</button>' +
    '<button class="nav-btn" data-act="forward" title="前进" aria-label="前进" ' + (win.pointer >= win.history.length - 1 ? "disabled" : "") + '>›</button>' +
    '<button class="nav-btn" data-act="up" title="上一级" aria-label="上一级" ' + (!parent ? "disabled" : "") + '>↑</button>' +
    '<div class="breadcrumb">' + icon(selected.icon) + crumbTrail + esc(selected.name) + '</div><button class="folder-search" data-scope="' + location + '" title="搜索 ' + esc(selected.name) +
    '"><span class="search-label">搜索 ' + esc(selected.name) + '</span><span class="lens"></span></button></div>';
  const homeTab = location === "pc" ? "计算机" : "主页";
  const tabs = [["file", "文件"], ["home", homeTab], ["view", "查看"]];
  const actions = '<div class="ribbon-tabs">' + tabs.map(([id, name]) => '<button data-act="ribbon" data-value="' + id +
    '" aria-expanded="' + (win.ribbon === id) + '">' + name + '</button>').join("") + '</div>';
  const commands = {
    file: '<button data-act="help">玩法说明</button><button data-win-action="close">关闭窗口</button>',
    home: '<button data-act="refresh">刷新</button><button data-open="archive">打开档案</button>',
    view: '<button data-act="change-view">切换图标排列</button>'
  };
  const ribbon = win.ribbon ? '<div class="explorer-actions ribbon-content">' + commands[win.ribbon] + '</div>' : "";

  const side = '<aside class="explorer-nav" aria-label="文件导航"><div class="nav-group"><span>★</span> 快速访问</div>' +
    nav("docs") + nav("downloads") + nav("pictures") + '<div class="side-rule"></div>' + nav("pc") + nav("disk") +
    nav("recovery") + '<div class="side-rule"></div>' + nav("trash") + nav("bait") + '</aside>';
  const groups = sections.map(([name, entries], index) => '<section class="file-group"><h2>' + name + '</h2><div class="file-grid' +
    ((location === "pc" && name === "文件夹") || win.compact ? " compact" : "") + '">' + entries.map(folderItem).join("") +
    (fault && index === sections.length - 1 ? folderFault(fault) : "") + '</div></section>').join("");
  return actions + ribbon + toolbar + '<div class="explorer-layout">' + side + '<div class="file-area">' + groups + '</div></div>' +
    '<div class="explorer-status"><span>' + count + ' 个项目</span></div>';
}

function readerContents(win) {
  const info = win.info;
  const event = info.event;
  if (win.key.startsWith("inspect:")) {
    const folder = event.id === "carbon";
    const entry = run.active.includes(event.id)
      ? faultRow(event, folder ? "我也听说了.txt" : "发件人 · 本机用户")
      : '<p>异常已消失。</p>';
    return '<div class="scroll-content"><div class="notepad-meta">' +
      (folder ? "文件夹内容" : "通知记录") + '</div>' + entry + '</div>';
  }
  const meta = event ? "收容副本 / 只读" : win.key.startsWith("egg:") ? "回送通道 / 私人留存" : "本机记录 / 2021-11-18";
  const action = info.action
    ? '<button class="solid-button" data-act="read-action" data-value="' + info.action[0] + '">' +
      (info.action[0] === "restore" && run.restored ? "在文档中查看" : info.action[1]) + "</button>"
    : "";
  const portrait = info.picture && liveEvent("pictures");
  const photo = info.picture
    ? '<div class="photo-sample">' + (portrait && horrorAccess.state.allowed ? '<button class="photo-intruder" data-item="fault:portrait" aria-label="照片里的人影"></button>' : "") +
      '<button class="photo-star" data-act="egg" data-value="photo" title="第二颗星" aria-label="查看照片中的第二颗星">✦</button></div>' +
      (portrait && !horrorAccess.state.allowed ? faultRow(portrait) : "")
    : "";
  const annotation = win.key === "file:snapshot" && liveEvent(win.key)
    ? (horrorAccess.state.allowed ? '<button class="fault-annotation" data-item="fault:overprint"><small>批注 · 本机用户 · 刚刚</small>' +
      '<span>这次也是我先按的。<i aria-hidden="true"></i></span></button>' : faultRow(liveEvent(win.key))) : "";
  return '<div class="scroll-content"><div class="notepad-meta">' + meta + '</div>' + photo +
    '<p class="note-copy">' + esc(event?.text || info.text) + '</p>' + annotation + '<div class="story-links">' + action +
    (event ? '<button class="solid-button" data-act="export" data-value="' + event.id + '">导出此 ZIP</button>' : '') + '</div></div>';
}

function archiveContents() {
  const tabs = [["session", "收容记录"], ["endings", "结局 " + saveData.endingBook.length + "/" + Object.keys(ENDINGS).length], ["eggs", "隐藏记录"]];
  const header = '<div class="tab-strip" role="tablist">' + tabs.map(([id, name]) =>
    '<button role="tab" aria-selected="' + (id === archiveTab) + '" data-act="archive-tab" data-value="' + id + '">' + name + '</button>').join("") + '</div>';
  let body;
  if (archiveTab === "endings") {
    body = '<h2 class="page-title">结局图鉴</h2><p class="page-sub">每次回放都会留下已解锁的结局。</p>' +
      Object.entries(ENDINGS).map(([id, item]) => {
        const unlocked = saveData.endingBook.includes(id);
        return '<article class="ending-tile' + (unlocked ? " unlocked" : "") + '"><h3>' + (unlocked ? item.name : "未解锁") +
          '</h3><p>' + esc(unlocked ? endingDescription(id) : item.hint) + '</p></article>';
      }).join("");
  } else if (archiveTab === "eggs") {
    body = '<h2 class="page-title">隐藏记录</h2><p class="page-sub">照片、时钟和离线缓存偶尔会留下私人讯号。</p>' +
      Object.entries(EGGS).map(([id, item]) => saveData.eggBook.includes(id)
        ? '<div class="archive-card"><button data-open="egg:' + id + '">' + icon("note") + '<strong>' + item.name + '</strong></button></div>'
        : '<article class="ending-tile"><h3>未发现</h3><p>' + item.clue + '</p></article>').join("");
  } else {
    const entries = EVENTS.filter((entry) => saveData.zipBook.includes(entry.id));
    body = '<h2 class="page-title">异常档案</h2><p class="page-sub">本轮收容 ' + run.captured.length + ' / ' + EVENTS.length + ' · 历次回放累计 ' + entries.length + ' / ' + EVENTS.length +
      '</p>' + (entries.length ? entries.map((entry) => '<div class="archive-card"><button data-open="zip:' + entry.id + '">' +
      icon("zip") + '<span><strong>' + entry.archive + '</strong><small>' + esc(entry.label) +
      '</small></span></button><button class="quiet-button" data-act="export" data-value="' + entry.id + '">导出</button></div>').join("") +
      '<div class="story-links"><button class="solid-button" data-act="export-all">导出全部证据</button></div>'
      : '<div class="ending-tile"><h3>还没有压缩包</h3><p>异常出现后，右键对应项目，选择「压缩为 ZIP」。</p></div>');
  }
  return header + '<div class="scroll-content">' + body + '</div>';
}



function chatContents() {
  const active = CHAT[chatTab];
  const entries = Object.entries(CHAT).map(([id, entry]) => '<button class="' + (chatTab === id ? "active" : "") +
    '" data-act="chat-tab" data-value="' + id + '"><span class="chat-avatar">' + entry.code + "</span>" + entry.name +
    "</button>").join("");
  const messages = active.messages.map(([name, time, text]) => '<div class="chat-message"><small>' + name + ' · ' + time +
    '</small><span>' + esc(text) + "</span></div>").join("");
  const fault = liveEvent("chat");
  return '<div class="chat-layout"><aside class="chat-sidebar">' + entries + '</aside><section class="chat-main">' +
    '<div class="chat-header">' + active.name + '</div><div class="chat-scroll">' + messages +
    (fault?.where === "chat" && chatTab === "group" ? faultRow(fault) : "") +
    (chatTab === "dm" && liveEvent("dm") ? (horrorAccess.state.allowed
      ? '<button class="typing-ghost" data-item="fault:typing"><b>纸桥正在输入<i>…</i></b><small>该账号已离线 1,461 天</small></button>' : faultRow(liveEvent("dm"))) : "") +
    '</div><div class="chat-footer">聊天记录 · 已断开连接</div></section></div>';
}

function browserContents() {
  const page = PAGES[browserPage];
  const fault = liveEvent("browser");
  const comment = browserPage === "post" && liveEvent("post")
    ? (horrorAccess.state.allowed ? '<button class="fault-comment" data-item="fault:witness"><small>第 438 条回复 · 本机用户 · 刚刚</small>' +
      '<span>你把我也留在画面里了。</span></button>' : faultRow(liveEvent("post"))) : "";
  const links = page.links.map((key) => '<button class="quiet-button" data-act="page" data-value="' + key + '">' + PAGES[key].name + "</button>").join("");
  return '<div class="browser-tools"><button class="nav-btn" data-act="browser-back" aria-label="后退" ' + (!browserIndex ? "disabled" : "") + '>‹</button>' +
    '<button class="nav-btn" data-act="browser-forward" aria-label="前进" ' + (browserIndex >= browserHistory.length - 1 ? "disabled" : "") + '>›</button>' +
    '<button class="nav-btn" data-act="refresh" aria-label="刷新">⟳</button><form id="address-form"><input id="address" aria-label="离线地址栏" value="' +
    esc(page.url) + '"><button class="quiet-button" type="submit">访问</button></form></div>' +
    '<article class="scroll-content local-article"><span class="article-tag">' + page.tag + '</span><h2>' + page.title +
    '</h2>' + (browserPage === "correction" && liveEvent("correction")
      ? (horrorAccess.state.allowed ? '<button class="article-body redacted" data-item="fault:redact" aria-label="更正声明上的黑条">' + page.text + '</button>'
        : '<p class="article-body">' + page.text + '</p>' + faultRow(liveEvent("correction")))
      : '<p class="article-body">' + page.text + '</p>') + comment + '<div class="story-links">' + links + '</div>' +
    (fault?.where === "browser" && browserPage === "home" ? faultRow(fault) : "") + '</article>';
}

function goPage(key, record = true) {
  if (record && browserPage !== key) {
    browserHistory.splice(browserIndex + 1);
    browserHistory.push(key);
    browserIndex = browserHistory.length - 1;
  }
  browserPage = key;
  if (windows.has("browser")) {
    const win = windows.get("browser");
    renderWindow(win);
    win.body.querySelector(".scroll-content").scrollTop = 0;
  }
}

function outcomeFor(choice) {
  if (choice !== "submit") return choice;
  if (!run.flags.includes("source") || !run.flags.includes("wish")) return "pending";
  return Object.keys(EGGS).every((id) => run.eggs.includes(id)) ? "secret" : "repair";
}

function finaleContents() {
  const ready = run.flags.includes("source") && run.flags.includes("wish");
  return '<div class="scroll-content"><h2 class="page-title">恢复控制台</h2><p class="page-sub">八份主线证据已封存。本机曾经发布过第一份剪辑，你可以选择如何处理它留下的证据。</p>' +
    '<div class="diagnostic-active"><strong>材料检查</strong><p>原始音轨 ' + (run.flags.includes("source") ? "已核对" : "待核对") +
    ' · 当事人的隐私请求 ' + (run.flags.includes("wish") ? "已核对" : "待核对") +
    '</p>' + (!ready ? '<p>回收站和未发送草稿里还有可核对的材料。</p>' : "") + '</div>' +
    '<button class="choice" data-act="choose" data-value="submit"><strong>提交打码证据并附上说明</strong><small>隐去联系方式，写明剪辑经过，并提交给受理方。</small></button>' +
    '<button class="choice" data-act="choose" data-value="repost"><strong>原样公开压缩包</strong><small>把所有附件连同原始截图交给公众。</small></button>' +
    '<button class="choice" data-act="choose" data-value="wipe"><strong>清空本机</strong><small>保留离线机器，删除本次回放的当前数据。</small></button></div>';
}

function searchResults() {
  const query = searchQuery.trim().toLocaleLowerCase("zh-CN");
  let entries = Object.entries(FILES).map(([key, file]) => ["file:" + key, file, key === "fragments" && run.restored ? "docs" : file.where]);


  entries.push(...Object.entries(LOCATIONS).filter(([, location]) => location.path).map(([key, data]) => [key, data, locationParent(key)]));
  entries = entries.filter(([, item, where]) => (!searchScope || where === searchScope) && (!query || item.name.toLocaleLowerCase("zh-CN").includes(query)));
  return entries.length ? entries.map(([id, item]) => '<div class="archive-card"><button data-open="' + id + '">' + icon(item.icon) +
    '<span><strong>' + esc(item.name) + '</strong>' + '</span></button></div>').join("")
    : '<p class="page-sub">没有匹配的本地项目。</p>';
}

function searchContents() {
  return '<div class="scroll-content"><form id="search-form"><input class="search-input" id="search-field" type="search" placeholder="输入文件名或位置" value="' +
    esc(searchQuery) + '" aria-label="搜索文件名"></form><p class="page-sub">' + (searchScope ? "搜索范围 · " + LOCATIONS[searchScope].name : "搜索范围 · 本机") +
    '</p><div id="search-results">' + searchResults() + '</div></div>';
}

function refreshEventViews(event) {
  const rooms = {
    dm: ["chat"], correction: ["browser"], post: ["browser"], disk: ["pc", "disk"],
    pictures: ["pictures", "file:photograph"]
  };
  const touched = rooms[event.where] || [event.where];
  refreshViews((win) => touched.includes(win.location || win.key) || win.type === "archive");
}

function launchEvent() {
  const id = run.order.find((key) => !run.captured.includes(key) && !run.active.includes(key));
  if (!id || run.ending) return;
  run.active.push(id);
  if (run.active.length >= 4) {
    finish("crash");
    return;
  }
  const event = EVENTS.find((entry) => entry.id === id);
  run.due = run.elapsed + spreadSeconds[run.active.length] * (saveData.slow ? 1.2 : 1);
  if (horrorAccess.state.allowed) {
    desktop.classList.remove("event-arrival");
    void desktop.offsetWidth;
    desktop.classList.add("event-arrival");
    setTimeout(() => desktop.classList.remove("event-arrival"), 620);
    sound("alert");
    const arrivalLines = ["缓存刚刚写入了一次。", "有人动过这个窗口。", "不要把它留在桌面上。", "刚才的光标不是你的。"];
    notify(arrivalLines[(run.active.length + run.captured.length) % arrivalLines.length], true);
  } else {
    notifyAnomalyCount();
  }
  if (["chat", "dm"].includes(event.where)) unlock("chat", true);
  if (["browser", "correction", "post"].includes(event.where)) unlock("browser", true);
  renderDesk();
  renderClock();
  refreshEventViews(event);
  persist();
}

function capture(id) {
  const index = run.active.indexOf(id);
  if (index < 0 || run.ending || paused) return;
  const event = EVENTS.find((entry) => entry.id === id);
  closeMenu();
  run.active.splice(index, 1);
  run.due = run.elapsed + (run.active.length ? 8 : spreadSeconds[0]);
  unique(run.captured, id);
  unique(saveData.zipBook, id);
  const preview = windows.get("inspect:" + id);
  if (preview) controls(preview, "close");
  if (event.unlock) unlock(event.unlock, true);
  persist();
  renderDesk();
  renderClock();
  refreshEventViews(event);
  if (horrorAccess.state.allowed) notify("已保存到桌面：" + event.archive);
  else notifyAnomalyCount();
  sound("zip");
  if (run.captured.length === EVENTS.length) notify("所有异常已收容。天亮前可以安心查看证据。");
}

function discover(id) {
  if (!EGGS[id]) return;
  const isNew = !run.eggs.includes(id);
  unique(run.eggs, id);
  unique(saveData.eggBook, id);
  persist();
  if (isNew) {
    notify("找到隐藏记录 · " + EGGS[id].name);
    sound("egg");
  }
  openApp("egg:" + id);
  refreshViews((win) => win.type === "archive");
}

function hideAll(toggle = true) {
  if (toggle && desktopHidden.length) {
    for (const id of desktopHidden) if (windows.has(id)) focusWindow(windows.get(id));
    desktopHidden = [];
    return;
  }
  const visible = [...windows.values()].filter((win) => !win.element.hidden);
  if (visible.length) desktopHidden = visible.map((win) => win.key);
  for (const win of visible) {
    win.element.hidden = true;
    win.element.classList.remove("active");
  }
  front = "";
  renderTasks();
}
const crcTable = Uint32Array.from({ length: 256 }, (_, byte) => {
  let crc = byte;
  for (let bit = 0; bit < 8; bit++) crc = (crc & 1) ? 0xedb88320 ^ (crc >>> 1) : crc >>> 1;
  return crc >>> 0;
});

function exportZip(events, filename) {
  if (!events.length) return;
  const encoder = new TextEncoder();
  const parts = [];
  const directory = [];
  let position = 0;
  let directorySize = 0;
  for (const event of events) {
    const name = encoder.encode(event.archive.replace(/\.zip$/, ".txt"));
    const body = encoder.encode("离线回声 · 异常档案\r\n" + event.title + "\r\n" + event.label + "\r\n\r\n" + event.text.replace(/\n/g, "\r\n"));
    let crc = 0xffffffff;
    for (const byte of body) crc = crcTable[(crc ^ byte) & 255] ^ (crc >>> 8);
    crc = (crc ^ 0xffffffff) >>> 0;
    const local = new DataView(new ArrayBuffer(30));
    local.setUint32(0, 0x04034b50, true);
    local.setUint16(4, 20, true);
    local.setUint16(6, 0x0800, true);
    local.setUint16(12, 0x5372, true);
    local.setUint32(14, crc, true);
    local.setUint32(18, body.length, true);
    local.setUint32(22, body.length, true);
    local.setUint16(26, name.length, true);
    const entry = new DataView(new ArrayBuffer(46));
    entry.setUint32(0, 0x02014b50, true);
    entry.setUint16(4, 20, true);
    entry.setUint16(6, 20, true);
    entry.setUint16(8, 0x0800, true);
    entry.setUint16(14, 0x5372, true);
    entry.setUint32(16, crc, true);
    entry.setUint32(20, body.length, true);
    entry.setUint32(24, body.length, true);
    entry.setUint16(28, name.length, true);
    entry.setUint32(42, position, true);
    parts.push(local.buffer, name, body);
    directory.push(entry.buffer, name);
    position += local.byteLength + name.length + body.length;
    directorySize += entry.byteLength + name.length;
  }
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, events.length, true);
  end.setUint16(10, events.length, true);
  end.setUint32(12, directorySize, true);
  end.setUint32(16, position, true);
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([...parts, ...directory, end.buffer], { type: "application/zip" }));
  link.download = filename;
  document.body.append(link);
  link.click();
  const url = link.href;
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

function clearOverlay() {
  overlay.hidden = true;
  overlay.className = "";
  overlay.replaceChildren();
  desktop.inert = false;
  lastFrame = performance.now();
  updateAtmosphere();
}

function presentOverlay(className, html, focus = true) {
  closeMenu();
  overlay.className = className;
  overlay.innerHTML = html;
  overlay.hidden = false;
  desktop.inert = true;
  updateAtmosphere();
  if (focus) overlay.querySelector("button")?.focus({ preventScroll: true });
}

function showStartup() {
  presentOverlay("boot-screen", bootMarkup, false);
  const boot = overlay.firstElementChild;
  setTimeout(() => { if (boot.isConnected) showLockScreen(); }, reducedMotion ? 650 : 3400);
}

function showLockScreen() {
  presentOverlay("logon-screen", $("logon-template").innerHTML, false);
  const cover = overlay.querySelector(".lock-cover");
  const day = gameDate();
  cover.querySelector("time").textContent = timeOfRun();
  cover.querySelector("time").dateTime = day.toISOString().slice(0, 16);
  cover.querySelector(".lock-date").textContent = (day.getUTCMonth() + 1) + "月" + day.getUTCDate() + "日  星期" + "日一二三四五六"[day.getUTCDay()];
  cover.focus({ preventScroll: true });
  let origin = null;
  cover.onpointerdown = (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    origin = gameViewport.point(event.clientX, event.clientY).y;
    cover.setPointerCapture(event.pointerId);
  };
  cover.onpointerup = (event) => {
    if (event.isPrimary && origin !== null && origin - gameViewport.point(event.clientX, event.clientY).y >= 35 / gameViewport.scale) showAccount();
    origin = null;
  };
  cover.onpointercancel = () => { origin = null; };
}

function showAccount() {
  const shell = overlay.querySelector('.logon-shell[data-phase="lock"]');
  if (!shell) return;
  shell.dataset.phase = "account";
  shell.setAttribute("aria-label", "Windows 登录");
  shell.querySelector(".lock-cover").inert = true;
  shell.querySelector(".logon-account").hidden = false;
  shell.querySelector(".logon-utilities").hidden = false;
  const enter = shell.querySelector(".signin-enter");
  enter.focus({ preventScroll: true });
  // Some touch browsers omit the compatibility click just after a rotation.
  let touch = null;
  enter.onpointerdown = (event) => {
    if (event.pointerType === "touch" && event.isPrimary) touch = { id: event.pointerId, x: event.clientX, y: event.clientY };
  };
  enter.onpointercancel = () => { touch = null; };
  enter.onpointerup = (event) => {
    const start = touch;
    touch = null;
    if (start?.id === event.pointerId &&
        Math.hypot(event.clientX - start.x, event.clientY - start.y) <= 12 &&
        document.elementFromPoint(event.clientX, event.clientY) === enter) signIn();
  };
}

function signIn() {
  const shell = overlay.querySelector('.logon-shell[data-phase="account"]');
  if (!shell) return;
  shell.dataset.phase = "welcome";
  shell.querySelector(".signin-enter").hidden = true;
  shell.querySelector(".logon-utilities").hidden = true;
  shell.querySelector(".logon-welcome").hidden = false;
  if (run.introSeen && !run.ending) horrorAccess.verify();
  prepareAudio().then(() => sound("signin"));
  setTimeout(() => {
    if (!shell.isConnected) return;
    if (run.ending) showEnding();
    else if (run.active.length >= 4) finish("crash");
    else if (run.elapsed >= shiftLength) finish("dawn");
    else if (!run.introSeen) showHelp();
    else clearOverlay();
  }, reducedMotion ? 250 : 1150);
}

function closeLogonPanel(returnFocus = false) {
  const panel = $("logon-panel");
  if (!panel || panel.hidden) return;
  const trigger = overlay.querySelector('[aria-expanded="true"]');
  trigger?.setAttribute("aria-expanded", "false");
  panel.hidden = true;
  panel.replaceChildren();
  if (returnFocus) trigger?.focus({ preventScroll: true });
}

function openLogonTool(button) {
  const open = button.getAttribute("aria-expanded") === "true";
  closeLogonPanel();
  if (open) return;
  const panel = $("logon-panel");
  switch (button.dataset.value) {
    case "network":
      panel.innerHTML = "<p>网络</p><p><small>未连接</small></p>";
      break;
    case "access":
      panel.innerHTML = '<p>轻松使用</p><button data-act="signin-sound" aria-pressed="' + Boolean(saveData.sound) +
        '">游戏音效　' + (saveData.sound ? "开" : "关") + '</button>';
      break;
    case "power":
      panel.innerHTML = '<button data-act="power-off">关机</button><button data-act="reboot">重启</button>';
      break;
  }
  button.setAttribute("aria-expanded", "true");
  panel.hidden = false;
  panel.querySelector("button")?.focus({ preventScroll: true });
}

function systemMessage(title, heading, paragraphs, action, buttonLabel, extra = "") {
  const html = '<section class="system-message" role="dialog" aria-modal="true" aria-labelledby="message-heading" aria-describedby="message-body">' +
    '<header class="message-title"><span>' + title + '</span><button data-act="' + action + '" aria-label="关闭">×</button></header>' +
    '<div class="message-content"><span class="message-symbol information" aria-hidden="true">i</span><div><h1 id="message-heading">' + heading +
    '</h1><div id="message-body">' + paragraphs.map((line) => "<p>" + line + "</p>").join("") +
    extra + '</div></div></div><footer class="message-footer"><button class="default-button" data-act="' +
    action + '">' + buttonLabel + '</button></footer></section>';
  presentOverlay("dialog system-dialog", html, false);
  overlay.querySelector(".default-button").focus({ preventScroll: true });
}

function showHelp() {
  $("start-menu").hidden = true;
  $("tray-panel").hidden = true;
  systemMessage("离线回声 - 玩法说明", "守住这台电脑，直到早上五点。", [
    "现在是深夜。右下角的钟走得很快，撑到 <b>05:00</b> 就能获胜。",
    "找到异常本体，在菜单里选择 <b>压缩为 ZIP</b>。电脑用右键，手机和平板长按异常。壁纸和任务栏上的异常可以在原处收容。",
    "第一处异常可能在六秒内出现。累计四处异常未找到时，本轮结束。"
  ], "start-play", run.introSeen ? "确定" : "开始游戏", $("horror-unlock-template").innerHTML);
  renderHorrorAccess();
}

function showTaskView() {
  const panel = $("start-menu");
  panel.classList.remove("launch-menu");
  panel.innerHTML = '<p class="panel-label">打开的窗口</p>' + ([...windows.values()].map((win) =>
    '<button data-restore-window="' + esc(win.key) + '">' + icon(win.type === "folder" ? "folder" : win.info.icon) +
    esc(win.title) + '</button>').join("") || '<p class="panel-label">当前没有打开的窗口。</p>');
  panel.hidden = false;
}

function endingDescription(id) {
  return id === "dawn" && !horrorAccess.state.allowed
    ? "05:00。系统恢复正常。你守住了这台电脑。" : ENDINGS[id].desc;
}

function showEnding() {
  const ending = ENDINGS[run.ending];
  presentOverlay("dialog", '<section class="modal" role="dialog" aria-modal="true" aria-labelledby="end-title">' +
    '<div class="modal-meta">离线回声 · ' + (run.ending === "dawn" ? "05:00 · 生存胜利" : run.ending === "secret" ? "隐藏结局" : "回放结束") + '</div><h1 id="end-title">' +
    ending.name + '</h1><p>' + endingDescription(run.ending) + '</p><p>本轮收容 ' + run.captured.length + ' / ' + EVENTS.length + ' · 已解锁结局 ' +
    saveData.endingBook.length + ' / ' + Object.keys(ENDINGS).length + '</p><div class="modal-buttons">' +
    (canResolveStory() ? '<button class="solid-button" data-act="resolve-story">处理主线证据</button>' : "") +
    '<button class="quiet-button" data-act="restart">重新回放</button><button class="quiet-button" data-act="ending-book">查看结局图鉴</button>'  +
    '<button class="quiet-button" data-act="dismiss">返回桌面</button></div></section>');
}

function finish(id) {
  run.ending = id;
  run.active = [];
  if (id === "wipe") {
    for (const win of [...windows.values()]) {
      if (["chat", "browser", "finale", "reader"].includes(win.type)) controls(win, "close");
    }
  }
  if (id === "secret") unique(saveData.endingBook, "repair");
  unique(saveData.endingBook, id);
  persist();
  renderDesk();
  renderClock();
  refreshViews(() => true);
  if (id === "crash" && horrorAccess.state.allowed) cascade();
  else if (id === "crash") showPlainFailure();
  else showEnding();
}

function showPlainFailure() {
  crashToken++;
  renderHaunting(0);
  systemMessage("系统通知", "本轮已结束", ["还有 4 处异常未找到。"], "end-screen", "查看回放结果");
}

function cascade() {
  const token = ++crashToken;
  renderHaunting(3);
  presentOverlay("cascading", '<button class="quiet-button skip-crash" data-act="blue">跳过崩溃动画</button>');
  sound("error");
  const names = ["桌面管理器", "本地缓存服务", "QQ 离线记录", "恢复控制台", "数据归档器", "ShellMonitor"];
  const count = reducedMotion ? 1 : 18;
  for (let index = 0; index < count; index++) {
    setTimeout(() => {
      if (token !== crashToken) return;
      const error = document.createElement("div");
      error.className = "crash-box";
      const width = Math.min(290, desktop.clientWidth - 16);
      error.style.left = 8 + ((index * 87 + desktop.clientWidth * .14) % Math.max(1, desktop.clientWidth - width - 12)) + "px";
      error.style.top = 24 + ((index * 59 + desktop.clientHeight * .15) % Math.max(1, desktop.clientHeight - 160)) + "px";
      error.innerHTML = "<b>" + names[index % names.length] + " · 应用程序无响应</b><p><span>错误 0xC0000142</span><br>本地回放进程已停止工作。</p>";
      overlay.append(error);
    }, index * 112);
  }
  setTimeout(() => { if (token === crashToken) showBlue(); }, reducedMotion ? 360 : 2360);
}

function showBlue() {
  crashToken++;
  renderHaunting(0);
  presentOverlay("blue", '<section class="blue-content" aria-label="蓝屏回放"><div class="blue-face">:(</div>' +
    '<h1>你的工作站遇到问题，需要重新启动。</h1><p>四个未收容的异常导致回放进程中断。已封存的数据保留在离线档案中。</p>' +
    '<p class="blue-mono">停止代码<br>ECHO_STACK_OVERFLOW</p><p class="blue-mono">转储进度 <span id="dump">0</span>% · 游戏内故障画面</p>' +
    '<button class="quiet-button" data-act="end-screen">查看回放结果</button></section>');
  const token = crashToken;
  for (let step = 1; step <= 4; step++) {
    setTimeout(() => { if (token === crashToken && $("dump")) $("dump").textContent = String(step * 25); }, 260 * step);
  }
}

function restart() {
  crashToken++;
  clearOverlay();
  windowLayer.replaceChildren();
  windows = new Map();
  run = newRun(saveData.zipBook);
  saveData.run = run;
  front = "";
  z = 20;
  selection = null;
  archiveTab = "session";
  chatTab = "group";
  browserPage = "home";
  browserHistory = ["home"];
  browserIndex = 0;
  searchQuery = "";
  searchScope = "";
  clockClicks = 0;
  clockHit = 0;
  paused = false;
  desktop.classList.remove("desktop-paused");
  desktopHidden = [];
  lastSaved = -1;
  $("start-menu").hidden = true;
  $("tray-panel").hidden = true;
  $("notices").replaceChildren();
  renderDesk();
  renderClock();
  renderTasks();
  showStartup();
  persist();
}

function selectTarget(id) {
  selection = id;
  refreshSelection();
}

function refreshSelection() {
  for (const target of document.querySelectorAll("[data-item]")) {
    target.classList.toggle("selected", target.dataset.item === selection);
  }
}

function closeMenu() {
  contextTarget = null;
  menu.hidden = true;
}

function showContext(id, { x, y }, input = "mouse") {
  const item = id && itemInfo(id);
  if (id && !item) return;
  const fault = id?.startsWith("fault:") && item.event;
  const compressible = fault && run.active.includes(fault.id);
  if (id) selectTarget(id);
  contextTarget = id;
  const entries = compressible
    ? [["open", "打开", ""], ["capture", "压缩为 ZIP", "primary-menu"]]
    : item
      ? [["open", "打开", ""], ...(id === "file:fragments" && !run.restored ? [["restore", "还原到文档", ""]] : []),
        ...(id.startsWith("zip:") ? [["zip", "导出 ZIP", ""]] : [])]
      : [["view", "查看(V)", ""], ["sort", "排序方式(O)", ""], ["refresh", "刷新(E)", ""], ["paste", "粘贴(P)", "menu-rule"],
         ["archive", "异常档案", "menu-rule"], ["pause", paused ? "继续游戏" : "暂停游戏", ""]];
  const choices = {
    view: [["large", "大图标"], ["medium", "中等图标"], ["small", "小图标"]],
    sort: [["name", "名称"], ["type", "项目类型"], ["default", "默认顺序"]]
  };
  menu.innerHTML = entries.map(([action, label, style]) => {
    if (choices[action]) {
      const value = action === "view" ? desktop.dataset.iconSize : saveData.sortBy || "default";
      return '<div class="sub-parent"><button role="menuitem" aria-haspopup="menu" data-sub="' + action + '">' + label +
        '<span>›</span></button><div class="sub-context" role="menu">' + choices[action].map(([key, text]) =>
          '<button role="menuitemradio" aria-checked="' + (key === value) + '" data-menu="' + action + '-' + key + '">' + text +
          '</button>').join("") + '</div></div>';
    }
    return '<button role="menuitem" class="' + style + '" data-menu="' + action +
      '"' + (action === "capture" ? ' data-fault="' + fault.id + '"' : "") + (action === "paste" || (action === "capture" && paused) ? " disabled" : "") + '>' + label + '</button>';
  }).join("");
  menu.hidden = false;
  const width = menu.offsetWidth, height = menu.offsetHeight;
  const left = clamp(x, 3, desktop.clientWidth - width - 4);
  let top = y;
  let bottom = desktop.clientHeight - 4;
  if (input === "touch") {
    const workBottom = desktop.querySelector(".taskbar").offsetTop - 4;
    if (height + 3 <= workBottom) bottom = workBottom;
    const gap = 12 / gameViewport.scale;
    top = y + gap + height <= bottom ? y + gap : y - height - gap;
  }
  menu.classList.toggle("flip", left + width + 145 > desktop.clientWidth);
  menu.style.left = left + "px";
  menu.style.top = clamp(top, 3, bottom - height) + "px";
  if (input === "keyboard") menu.querySelector("button:not(:disabled)")?.focus();
}

function recoverFragment() {
  run.restored = true;
  persist();
  notify("已还原到「此电脑 / 文档」。");
  refreshViews((win) => win.location === "trash" || win.location === "docs" || ["search", "reader"].includes(win.type));
}

function togglePause() {
  paused = !paused;
  lastFrame = performance.now();
  desktop.classList.toggle("desktop-paused", paused);
  updateAtmosphere();
  renderClock();
  notify(paused ? "游戏已暂停。" : "已继续游戏。");
}

function toggleTray(mode = "settings") {
  const panel = $("tray-panel");
  const wasOpen = !panel.hidden && panel.dataset.mode === mode;
  panel.dataset.mode = mode;
  $("start-menu").hidden = true;
  const controls = 
    '<div class="story-links"><button class="quiet-button" data-act="pause">' + (paused ? "继续游戏" : "暂停游戏") +
    '</button><button class="quiet-button" data-act="slow">慢速扩散：' + (saveData.slow ? "开" : "关") +
    '</button>' + (horrorAccess.state.allowed ? '<button class="quiet-button" data-act="danmaku">红色弹幕 ' +
      (saveData.danmaku === false ? "关" : "开") + '</button>' : '') +
    '<button class="quiet-button" data-act="help">玩法说明</button></div>';
  const day = gameDate();
  panel.dataset.date = day.toISOString().slice(0,10);
  const number = day.getUTCDate();
  const month = day.getUTCMonth();
  const year = day.getUTCFullYear();
  if (mode === "clock") {
    const offset = (new Date(Date.UTC(year, month, 1)).getUTCDay() + 6) % 7;
    const days = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
    let grid = ["一","二","三","四","五","六","日"].map((label) => "<small>" + label + "</small>").join("");
    grid += "<span></span>".repeat(offset);
    for (let i = 1; i <= days; i++) grid += '<span class="' + (i === number ? "today" : "") + '">' + i + '</span>';
    panel.innerHTML = '<div class="calendar-time">' + timeOfRun() + '</div><p>' + year + ' 年 ' + (month + 1) + ' 月 ' + number + ' 日</p><div class="calendar-grid">' + grid + '</div>';
  } else {
    const title = mode === "network" ? "网络和 Internet" : mode === "center" ? "操作中心" : "工作站设置";
    panel.innerHTML = '<h2>' + title + '</h2><p>' + (mode === "network" ? "未连接到网络" : mode === "center" ? "没有新通知" : "本地账户") + '</p>' + controls;
  }
  panel.hidden = wasOpen;
}

function toggleStart() {
  const panel = $("start-menu");
  const wasOpen = !panel.hidden;
  $("tray-panel").hidden = true;
  const apps = ["pc", "trash", "bait", "archive", ...(run.ending === "wipe" ? [] : run.apps)];
  if (canResolveStory()) apps.push("finale");
  panel.classList.add("launch-menu");
  panel.innerHTML = '<div class="start-rail"><button title="文档" aria-label="文档" data-open="docs">' + icon("note") +
    '</button><button title="设置" aria-label="设置" data-act="settings">⚙</button><button title="重新回放" aria-label="重新回放" data-act="restart-prompt">⏻</button></div>' +
    '<div class="start-list"><p class="panel-label">常用</p>' + apps.map((id) => '<button data-open="' + id + '">' +
    icon(LOCATIONS[id].icon) + LOCATIONS[id].name + '</button>').join("") +
    '<button data-act="help">' + icon("note") + '玩法说明</button></div><div class="start-tiles"><p class="panel-label">探索</p>' +
    ["pc","pictures","archive"].map((id) => '<button data-open="' + id + '">' + icon(LOCATIONS[id].icon) + '<span>' +
      LOCATIONS[id].name + '</span></button>').join("") + '</div>';
  panel.hidden = wasOpen;
}

function arm() {
  if (!run.introSeen || run.armed || run.ending) return;
  run.armed = true;
  lastFrame = performance.now();
  persist();
  renderClock();
}

function clockTap() {
  const now = performance.now();
  if (now - clockHit > 1800) clockClicks = 0;
  clockHit = now;
  if (++clockClicks >= 4) {
    clockClicks = 0;
    $("tray-panel").hidden = true;
    discover("clock");
  } else toggleTray("clock");
}

function handleAction(action, button, event) {
  const value = button.dataset.value;
  const win = windows.get(button.closest("[data-window]")?.dataset.window);
  switch (action) {
    case "horror-video": horrorAccess.openVideo(); break;
    case "horror-check": horrorAccess.verify(); break;
    case "unlock": showAccount(); break;
    case "signin": signIn(); break;
    case "logon-tool": openLogonTool(button); break;
    case "reboot": showStartup(); break;
    case "power-off":
      persist();
      presentOverlay("power-screen", '<button class="power-on" data-act="reboot" aria-label="开机" title="开机"><i class="logon-glyph power"></i></button>');
      break;
    case "signin-sound":
      saveData.sound = !saveData.sound;
      button.setAttribute("aria-pressed", String(saveData.sound));
      button.textContent = saveData.sound ? "游戏音效　开" : "游戏音效　关";
      $("sound-button").setAttribute("aria-pressed", String(saveData.sound));
      updateAtmosphere();
      persist();
      break;
    case "start": toggleStart(); break;
    case "tray":
      if (button.classList.contains("clock")) clockTap();
      else toggleTray(button.classList.contains("tray-network") ? "network" : button.classList.contains("task-center") ? "center" : "settings");
      break;
    case "settings": toggleTray(); break;
    case "desktop": hideAll(); break;
    case "sound": {
      saveData.sound = !saveData.sound;
      prepareAudio().then(() => sound("test"));
      persist();
      $("sound-button").setAttribute("aria-pressed", String(saveData.sound));
      notify(saveData.sound ? "系统音效已开启。" : "系统音效已静音。");
      break;
    }
    case "danmaku":
      saveData.danmaku = saveData.danmaku === false;
      button.textContent = saveData.danmaku ? "红色弹幕 开" : "红色弹幕 关";
      updateAtmosphere();
      persist();
      break;
    case "listen-tape":
      if (!saveData.sound) notify("录音已静音。可在任务栏开启音效。");
      else prepareAudio().then(() => sound("rewind"));
      break;
    case "search":
      searchScope = "";
      openApp("search");
      break;
    case "up": openApp(locationParent(win.location)); break;
    case "back": folderHistory(win, -1); break;
    case "forward": folderHistory(win, 1); break;
    case "refresh":
      if (win) renderWindow(win);
      else renderDesk();
      break;
    case "change-view":
      win.compact = !win.compact;
      renderWindow(win);
      break;
    case "ribbon":
      win.ribbon = win.ribbon === value ? null : value;
      renderWindow(win);
      break;
    case "help": showHelp(); break;
    case "start-play":
      run.introSeen = true;
      horrorAccess.verify();
      clearOverlay();
      arm();
      persist();
      break;

    case "task-view": showTaskView(); break;

    case "pause":
      $("tray-panel").hidden = true;
      togglePause();
      break;
    case "slow":
      saveData.slow = !saveData.slow;
      if (run.active.length) {
        const remaining = Math.max(0, run.due - run.elapsed);
        run.due = run.elapsed + (saveData.slow ? remaining * 1.2 : remaining / 1.2);
      }
      persist();
      $("tray-panel").hidden = true;
      notify(saveData.slow ? "异常扩散间隔已延长。" : "已恢复普通扩散速度。");
      break;

    case "archive-tab":
      archiveTab = value;
      renderWindow(win);
      win.body.querySelector(".scroll-content").scrollTop = 0;
      win.body.querySelector('[data-value="' + value + '"]').focus();
      break;
    case "read-action":
      if (value === "restore") {
        if (!run.restored) recoverFragment();
        openApp("docs");
      } else {
        unlock(value);
        persist();
        openApp(value);
      }
      break;
    case "chat-tab":
      chatTab = value;
      renderWindow(win);
      win.body.querySelector(".chat-scroll").scrollTop = 0;
      break;
    case "page": goPage(value); break;
    case "browser-back": if (browserIndex > 0) goPage(browserHistory[--browserIndex], false); break;
    case "browser-forward": if (browserIndex < browserHistory.length - 1) goPage(browserHistory[++browserIndex], false); break;
    case "egg": discover(value); break;
    case "export": {
      const item = EVENTS.find((entry) => entry.id === value);
      if (item && saveData.zipBook.includes(item.id)) exportZip([item], item.archive);
      break;
    }
    case "export-all":
      exportZip(EVENTS.filter((item) => saveData.zipBook.includes(item.id)), "离线回声_证据留存.zip");
      break;
    case "choose":
      if (canResolveStory()) finish(outcomeFor(value));
      break;
    case "blue": showBlue(); break;
    case "end-screen": showEnding(); break;
    case "resolve-story":
      clearOverlay();
      openApp("finale");
      break;
    case "ending-book":
      clearOverlay();
      archiveTab = "endings";
      openApp("archive");
      break;
    case "restart": restart(); break;
    case "restart-prompt":
      $("start-menu").hidden = true;
      presentOverlay("dialog", '<section class="modal" role="dialog" aria-modal="true" aria-labelledby="restart-title"><h2 id="restart-title">重新回放？</h2>' +
        '<p>当前进度会重新开始。已发现的异常压缩包、结局和隐藏记录会留在本机图鉴。</p>' +
        '<div class="modal-buttons"><button class="quiet-button" data-act="dismiss">返回</button><button class="solid-button" data-act="restart">重新回放</button></div></section>');
      break;
    case "dismiss": clearOverlay(); break;
  }
}
async function prepareAudio() {
  try {
    if (saveData.sound) {
      const opening = echoAudio.init();
      updateAtmosphere();
      await opening;
    } else updateAtmosphere();
  } catch (error) {
    console.info("无法初始化音效", error);
  }
}

function activateTask(id) {
  const win = windows.get(id);
  if (win && front === win.key && !win.element.hidden) controls(win, "min");
  else if (win) focusWindow(win);
  else openApp(id === "explorer" ? "pc" : id);
}

let suppressPress = null;
let drag = null;
let touchedControl = null;
document.addEventListener("pointerdown", (event) => {
  if (!event.target.closest("#game-screen")) return;
  suppressPress = null;
  const target = event.target;
  const control = target.closest("[data-win-action]");
  touchedControl = event.isPrimary && event.pointerType === "touch" && control && overlay.hidden
    ? { control, pointer: event.pointerId, x: event.clientX, y: event.clientY } : null;
  if (overlay.hidden) {
    arm();
    prepareAudio();
  }
  const win = windows.get(target.closest("[data-window]")?.dataset.window);
  if (win) focusWindow(win);
  const header = target.closest(".window-title");
  if (header && !target.closest("button") && event.button === 0 && !win.element.classList.contains("maximized")) {
    const point = gameViewport.point(event.clientX, event.clientY);
    drag = { win, pointer: event.pointerId, left: win.element.offsetLeft, top: win.element.offsetTop,
      x: point.x, y: point.y, width: win.element.offsetWidth, height: win.element.offsetHeight };
  }
  const item = target.closest("[data-item]");
  if ((event.pointerType === "touch" || event.pointerType === "pen") && event.isPrimary && item) {
    const id = item.dataset.item;
    longPress = {
      pointer: event.pointerId, x: event.clientX, y: event.clientY,
      timer: setTimeout(() => {
        if (desktop.inert) return;
        // Another anomaly may refresh the desktop or window during the hold.
        const current = document.elementFromPoint(event.clientX, event.clientY)?.closest("[data-item]");
        if (current?.dataset.item !== id) return;
        suppressPress = { id, until: performance.now() + 1000 };
        showContext(id, gameViewport.point(event.clientX, event.clientY), "touch");
      }, 480)
    };
  }
});

function cancelPress() {
  if (longPress) clearTimeout(longPress.timer);
  longPress = null;
}

document.addEventListener("pointermove", (event) => {
  if (longPress?.pointer === event.pointerId && Math.hypot(event.clientX - longPress.x, event.clientY - longPress.y) > 12) cancelPress();
  if (drag?.pointer !== event.pointerId) return;
  const bar = document.querySelector(".taskbar").offsetHeight;
  const point = gameViewport.point(event.clientX, event.clientY);
  const x = clamp(drag.left + point.x - drag.x, 3, desktop.clientWidth - drag.width - 3);
  const y = clamp(drag.top + point.y - drag.y, 3, desktop.clientHeight - drag.height - bar - 3);
  drag.win.element.style.setProperty("--x", x + "px");
  drag.win.element.style.setProperty("--y", y + "px");
});
for (const type of ["pointerup", "pointercancel"]) {
  document.addEventListener(type, (event) => {
    if (touchedControl?.pointer === event.pointerId) {
      const { control, x, y } = touchedControl;
      touchedControl = null;
      if (type === "pointerup" && !desktop.inert && Math.hypot(event.clientX - x, event.clientY - y) <= 12 &&
          control.contains(document.elementFromPoint(event.clientX, event.clientY))) {
        // After dragging a title bar some touch browsers omit the synthesized click.
        suppressPress = { until: performance.now() + 800 };
        control.click();
      }
    }
    if (longPress?.pointer === event.pointerId) cancelPress();
    if (drag?.pointer === event.pointerId) drag = null;
  });
}

desktop.addEventListener("contextmenu", (event) => {
  if (desktop.inert) return;
  if (!event.target.closest("[data-item]") && event.target.closest("input, .note-copy, .article-body")) return;
  event.preventDefault();
  const touch = event.pointerType === "touch" || event.pointerType === "pen" || Boolean(longPress);
  if (touch) suppressPress = { until: performance.now() + 1500 };
  cancelPress();
  arm();
  const target = event.target.closest("[data-item]");
  const keyboard = !touch && !event.clientX && !event.clientY;
  const point = keyboard && target ? gameViewport.bottomLeft(target) : gameViewport.point(event.clientX, event.clientY);
  showContext(target?.dataset.item || null, point, touch ? "touch" : keyboard ? "keyboard" : "mouse");
});

desktop.addEventListener("dblclick", (event) => {
  const item = event.target.closest("[data-item]");
  if (item && !item.dataset.act) openApp(item.dataset.item);
  const title = event.target.closest(".window-title");
  if (title && !event.target.closest("button")) controls(windows.get(title.closest("[data-window]").dataset.window), "max");
});

function handleMenu(button) {
  const action = button.dataset.menu;
  const target = contextTarget;
  const item = target && itemInfo(target);
  closeMenu();
  if (action.startsWith("view-") || action.startsWith("sort-")) {
    const [command, value] = action.split("-");
    saveData[command === "view" ? "iconSize" : "sortBy"] = value;
    renderDesk();
    persist();
    return;
  }
  if (action === "capture") capture(button.dataset.fault);
  if (action === "open" && target) openApp(target);
  if (action === "refresh") renderDesk();
  if (action === "archive") openApp("archive");
  if (action === "pause") togglePause();
  if (action === "restore") recoverFragment();
  if (action === "zip") exportZip([item.event], item.event.archive);
}

document.addEventListener("click", (event) => {
  if (!event.target.closest("#game-screen")) return;
  const button = event.target.closest("button");
  if (!overlay.hidden) {
    if (!event.target.closest(".logon-utilities")) closeLogonPanel();
    if (button?.closest("#overlay") && button.dataset.act) handleAction(button.dataset.act, button, event);
    return;
  }
  arm();
  prepareAudio();
  if (suppressPress && event.detail !== 0 && performance.now() <= suppressPress.until) {
    suppressPress = null;
    return;
  }
  if (button?.dataset.menu) return handleMenu(button);
  if (button?.dataset.sub) {
    button.focus();
    button.parentElement.querySelector(".sub-context button").focus();
    return;
  }
  closeMenu();
  if (!event.target.closest("#start-menu, .task-start")) $("start-menu").hidden = true;
  if (!event.target.closest('#tray-panel, [data-act="tray"]')) $("tray-panel").hidden = true;
  if (!button) {
    if (!event.target.closest(".window, .taskbar")) selectTarget(null);
    return;
  }
  const data = button.dataset;
  if (data.restoreWindow) {
    $("start-menu").hidden = true;
    return focusWindow(windows.get(data.restoreWindow));
  }
  if (data.winAction) return controls(windows.get(button.closest("[data-window]").dataset.window), data.winAction);
  if (data.task) return activateTask(data.task);
  if (data.scope) {
    searchScope = data.scope;
    searchQuery = "";
    return openApp("search");
  }
  if (data.open) {
    return openApp(data.open);
  }
  if (data.act) return handleAction(data.act, button, event);
  if (data.item) {
    selectTarget(data.item);
    if (data.item.startsWith("fault:") && event.detail === 0) {
      return showContext(data.item, gameViewport.bottomLeft(button), "keyboard");
    }
    const touchClick = event.pointerType === "touch" || event.pointerType === "pen" ||
      (!event.pointerType && gameViewport.isTouchDevice());
    if (event.detail === 0 || (touchClick && !data.item.startsWith("fault:"))) {
      return openApp(data.item);
    }
  }
});

document.addEventListener("submit", (event) => {
  if (!["search-form", "address-form"].includes(event.target.id)) return;
  event.preventDefault();
  if (event.target.id === "search-form") return;
  const input = $("address").value.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/$/, "");
  if (/^(127\.0\.0\.1|localhost)(?::\d+)?$/.test(input)) return discover("local");
  const page = Object.keys(PAGES).find((id) => PAGES[id].url === input);
  if (page) goPage(page);
  else notify("当前离线，只能访问本机缓存地址。");
});

document.addEventListener("input", (event) => {
  if (event.target.id !== "search-field") return;
  searchQuery = event.target.value;
  $("search-results").innerHTML = searchResults();
});

document.addEventListener("keydown", (event) => {
  if (!overlay.hidden) {
    const phase = overlay.querySelector(".logon-shell")?.dataset.phase;
    if (phase === "lock" && !event.ctrlKey && !event.metaKey && !event.altKey &&
        (event.key.length === 1 || ["Enter", "Escape", "ArrowUp"].includes(event.key))) {
      event.preventDefault();
      showAccount();
      return;
    }
    if (phase === "account" && event.key === "Escape") {
      event.preventDefault();
      if (!$("logon-panel").hidden) closeLogonPanel(true);
      else showLockScreen();
      return;
    }
    if (phase === "account" && event.repeat && ["Enter", " "].includes(event.key)) {
      event.preventDefault();
      return;
    }
    if (event.key === "Escape" && overlay.classList.contains("dialog")) {
      const accept = overlay.querySelector("[data-act=start-play]");
      if (accept) accept.click();
      else clearOverlay();
      return;
    }
    if (event.key === "Tab") {
      const buttons = [...overlay.querySelectorAll("button")].filter((button) =>
        !button.disabled && !button.closest("[hidden], [inert]") && button.offsetWidth);
      const edge = event.shiftKey ? buttons[0] : buttons.at(-1);
      if (edge && (document.activeElement === edge || !overlay.contains(document.activeElement))) {
        event.preventDefault();
        (event.shiftKey ? buttons.at(-1) : buttons[0]).focus();
      }
    }
    return;
  }
  if (event.key === "Escape") {
    if (!menu.hidden) closeMenu();
    else if (!$("start-menu").hidden) $("start-menu").hidden = true;
    else if (!$("tray-panel").hidden) $("tray-panel").hidden = true;
    else selectTarget(null);
    return;
  }
  if (!menu.hidden && ["ArrowDown", "ArrowUp"].includes(event.key)) {
    event.preventDefault();
    const targets = [...menu.querySelectorAll("button:not(:disabled)")].filter((node) => node.offsetWidth);
    const index = targets.indexOf(document.activeElement);
    targets[(index + (event.key === "ArrowDown" ? 1 : -1) + targets.length) % targets.length]?.focus();
    return;
  }
  if (event.key === "ContextMenu" || (event.shiftKey && event.key === "F10")) {
    const target = event.target.closest("[data-item]");
    if (!target) return;
    event.preventDefault();
    arm();
    showContext(target.dataset.item, gameViewport.bottomLeft(target), "keyboard");
  }
});

function tick() {
  const now = performance.now();
  const delta = Math.min((now - lastFrame) / 1000, .75);
  lastFrame = now;
  if (document.hidden || paused || !overlay.hidden || !run.armed || run.ending) return;
  run.elapsed = Math.min(shiftLength, run.elapsed + delta);
  const hasNext = run.active.length + run.captured.length < EVENTS.length;
  if (hasNext && run.due < shiftLength && run.elapsed >= run.due) launchEvent();
  if (!run.ending && run.elapsed >= shiftLength) finish("dawn");
  updateAtmosphere();
  if (Math.floor(run.elapsed / 3) !== lastSaved) {
    lastSaved = Math.floor(run.elapsed / 3);
    persist();
  }
  renderClock();
}

document.addEventListener("visibilitychange", () => {
  lastFrame = performance.now();
  updateAtmosphere();
  if (document.hidden) persist();
});
window.addEventListener("pagehide", persist);
$("desktop-horror-unlock").append($("horror-unlock-template").content.cloneNode(true));
renderHorrorAccess();
renderDesk();
renderClock();
renderTasks();
showStartup();
horrorAccess.connect(renderHorrorAccess);
window.addEventListener("resize", () => {
  closeMenu();
  cancelPress();
  drag = null;
  touchedControl = null;
});
setInterval(tick, 200);
