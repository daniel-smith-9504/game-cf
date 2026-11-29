(function (root) {
  "use strict";

  const api = root.BallBattle;
  const host = api.battleHost;
  const support = document.getElementById("toySupportBtn");
  const glow = document.querySelector(".mobile-team-glow-toggle");
  const screen = document.createElement("section");
  screen.id = "toySettingsScreen";
  screen.className = "screen toy-settings";
  screen.setAttribute("aria-label", "设置");
  const title = document.createElement("h2");
  title.textContent = "设置";
  const back = document.createElement("button");
  back.type = "button";
  back.className = "pixel-button";
  back.textContent = "返回主菜单";
  const menu = document.createElement("button");
  menu.type = "button";
  menu.id = "toySettingsBtn";
  menu.className = "pixel-button";
  menu.textContent = "设置";
  support.before(menu);
  glow.classList.remove("mobile-team-glow-toggle");
  screen.append(title, glow);
  document.querySelector("main.app").append(screen);

  const simpleKey = "ballbattle.toy.toySimple";
  let initialSimple = true, offerLegacy = true;
  try {
    const stored = localStorage.getItem(simpleKey);
    const oldKeys = ["ballbattle.tournament.bilitoy.v1", "ballbattle.mobile.teamGlow", "ballbattle.mobile.woodTower.scores"];
    const returning = oldKeys.some(key => localStorage.getItem(key) !== null);
    initialSimple = stored === null ? !returning : stored !== "off";
    offerLegacy = stored === null && !returning;
    if (returning && stored === null) localStorage.setItem(simpleKey, "off");
  } catch (_) {}

  function toggle(key, label, hint, initial) {
    const row = glow.cloneNode(true);
    const input = row.querySelector("input");
    input.id = key;
    row.htmlFor = key;
    row.querySelector(".mode-toggle-title").textContent = label;
    row.querySelector(".mode-toggle-hint").textContent = hint;
    input.checked = initial;
    try {
      const saved = localStorage.getItem("ballbattle.toy." + key);
      if (saved !== null) input.checked = saved !== "off";
    } catch (_) {}
    input.addEventListener("change", () => {
      try { localStorage.setItem("ballbattle.toy." + key, input.checked ? "on" : "off"); } catch (_) {}
      if (key === "toySimple") shortcut.hidden = true;
      apply();
    });
    screen.append(row);
    return input;
  }
  const sound = toggle("toySound", "音效", "战斗、碰撞和技能声音", true);
  const simple = toggle("toySimple", "简洁模式", "只显示 1v1 对决，关闭可组队、参加锦标赛和竞技场", initialSimple);
  const shortcut = document.createElement("button");
  shortcut.type = "button";
  shortcut.className = "toy-legacy-shortcut";
  shortcut.textContent = "玩过旧版？沿用完整菜单";
  shortcut.hidden = !offerLegacy;
  support.after(shortcut);
  shortcut.onclick = () => {
    simple.checked = false;
    simple.dispatchEvent(new Event("change"));
  };
  document.getElementById("menuStartBtn").addEventListener("click", () => {
    if (!shortcut.hidden) {
      try { localStorage.setItem(simpleKey, simple.checked ? "on" : "off"); } catch (_) {}
      shortcut.hidden = true;
    }
  });
  screen.append(back);
  function apply() {
    document.body.classList.toggle("toy-simple", simple.checked);
    host.applyToySettings(simple.checked, sound.checked);
  }
  function close() {
    screen.classList.remove("active");
    host.setExternalBattleController(null);
    host.showMenu();
    menu.focus();
    return true;
  }
  menu.addEventListener("click", () => {
    document.getElementById("menuScreen").classList.remove("active");
    screen.classList.add("active");
    host.setExternalBattleController({handleBack: close, handleExit: close});
    back.focus();
  });
  back.addEventListener("click", close);
  apply();
  // A returning wood-tower player can have a native score even on a new device.
  if (offerLegacy && /(^|\.)bilibilitoy\.com$/.test(location.hostname)) {
    api.getToySdk().then(sdk => sdk && sdk.getMyRank({board: 1, period: "all"})).then(rank => {
      if (rank && rank.ranked && !shortcut.hidden && document.getElementById("menuScreen").classList.contains("active")) {
        shortcut.click();
      }
    }).catch(() => {});
  }
})(globalThis);
