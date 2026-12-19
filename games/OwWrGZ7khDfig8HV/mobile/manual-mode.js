(function (root) {
  "use strict";
  const api = root.BallBattle;
  const input = { moveX: 0, moveY: 0, fire: false, aimAngle: 0 };
  const session = { enabled: false };
  function clearInput() {
    input.moveX = 0;
    input.moveY = 0;
    input.fire = false;
  }
  // A per-instance behavior adapter keeps the public roster and enemy gunner AI intact.
  class MobileBattleEngine extends api.BattleEngine {
    createBallInstance(typeId, team, index, point, config, reuse = null) {
      const ball = super.createBallInstance(typeId, team, index, point, config, reuse);
      if (session.enabled && team.id === config.teams[0].id && index === 0) {
        clearInput();
        const definition = api.gunnerXDefinition;
        ball.behavior = api.createGunnerDefinition({
          id: definition.id,
          bulletDamage: definition.bulletDamage,
          collisionDamage: definition.collisionDamage,
          magazineCapacity: definition.magazineCapacity,
          ammoRechargeDuration: definition.ammoRechargeDuration || 1,
          playerInput: () => input
        }).createBehavior(ball.services);
      }
      return ball;
    }
  }
  api.BattleEngine = MobileBattleEngine;
  api.mobileManualMode = { session, input, clearInput };
  if (!root.document) return;

  root.document.addEventListener("DOMContentLoaded", () => {
    const doc = root.document;
    const host = api.battleHost;
    const title = doc.querySelector("#menuScreen .title");
    function el(tag, className, text) {
      const node = doc.createElement(tag);
      node.className = className;
      if (text !== undefined) node.textContent = text;
      return node;
    }
    const screen = el("section", "screen manual-select-screen");
    screen.id = "manualSelectScreen";
    const heading = el("h2", "title selection-title", "选择对手");
    const hint = el("p", "manual-hint", "我方 · 枪手 / 左手移动 · 右手瞄准射击");
    const back = el("button", "pixel-button", "返回小游戏");
    const panel = el("section", "mobile-selection-panel");
    const row = el("label", "mobile-ball-search-row");
    const search = el("input", "mobile-ball-search");
    search.type = "search";
    search.placeholder = "搜索对手";
    search.setAttribute("aria-label", "搜索对手");
    row.append(search);
    const detail = el("div", "manual-opponent-detail", "请选择一位对手");
    const start = el("button", "pixel-button", "开始挑战");
    start.id = "manualStartBtn";
    start.disabled = true;
    panel.append(row, detail, start);
    const grid = el("div", "select-grid");
    grid.id = "manualBallGrid";
    const empty = el("p", "mobile-empty-results", "没有匹配的小球");
    screen.append(heading, hint, back, panel, grid, empty);
    doc.querySelector(".app").append(screen);
    let opponent = null;
    const definitions = api.ballRegistry.list().filter((d) => d.rosterType !== "boss");
    definitions.forEach((d) => {
      const card = el("button", "ball-card");
      card.type = "button";
      card.dataset.id = d.id;
      card.style.setProperty("--ball-color", d.color);
      card.setAttribute("aria-label", d.name);
      card.append(el("span", "ball-preview"), el("span", "name", d.name));
      card.addEventListener("click", () => {
        opponent = d.id;
        grid.querySelectorAll(".selected").forEach((c) => c.classList.remove("selected"));
        card.classList.add("selected");
        detail.textContent = d.name + " · HP " + d.stats.maxHp + " · SPD " +
          d.stats.speed + "\n" + d.description;
        start.disabled = false;
      });
      grid.append(card);
    });
    const refresh = api.installMobileRosterNavigation(grid, panel, definitions, search);
    function filter() { empty.hidden = refresh() !== 0; }
    search.addEventListener("input", filter);
    search.addEventListener("search", filter);
    filter();

    const controls = el("div", "manual-controls");
    controls.hidden = true;
    doc.getElementById("battleActions").before(controls);
    const resetSticks = [];
    function stick(label, kind) {
      const pad = el("div", "manual-stick");
      pad.dataset.stick = kind;
      pad.setAttribute("role", "group");
      pad.setAttribute("aria-label", label);
      const knob = el("span", "manual-stick-knob");
      pad.append(knob, el("span", "manual-stick-label", label));
      controls.append(pad);
      let pointer = null;
      function reset() {
        const previous = pointer;
        pointer = null;
        if (previous !== null && pad.hasPointerCapture(previous)) pad.releasePointerCapture(previous);
        knob.style.transform = "translate(0px, 0px)";
        if (kind === "move") { input.moveX = 0; input.moveY = 0; }
        else input.fire = false;
      }
      resetSticks.push(reset);
      function update(event) {
        const box = pad.getBoundingClientRect();
        const x = event.clientX - box.left - box.width / 2;
        const y = event.clientY - box.top - box.height / 2;
        const distance = Math.hypot(x, y);
        const travel = box.width * 0.32;
        const scale = Math.min(1, travel / (distance || 1));
        knob.style.transform = "translate(" + (x * scale) + "px," + (y * scale) + "px)";
        if (kind === "move") {
          // Full-speed directional movement; the center dead zone is a full stop.
          input.moveX = distance > 8 ? x / distance : 0;
          input.moveY = distance > 8 ? y / distance : 0;
        } else {
          if (distance > 8) input.aimAngle = Math.atan2(y, x);
          input.fire = true;
        }
      }
      pad.addEventListener("pointerdown", (event) => {
        if (pointer !== null || doc.getElementById("mobilePauseBtn").dataset.paused === "true" ||
            api.battleHost.getBattleStatus().state !== "running") return;
        event.preventDefault();
        pointer = event.pointerId;
        pad.setPointerCapture(pointer);
        update(event);
      });
      pad.addEventListener("pointermove", (event) => {
        if (event.pointerId === pointer) { event.preventDefault(); update(event); }
      });
      ["pointerup", "pointercancel", "lostpointercapture"].forEach((name) => {
        pad.addEventListener(name, (event) => { if (event.pointerId === pointer) reset(); });
      });
    }
    stick("移动", "move");
    stick("瞄准 / 射击", "aim");
    function reset() { clearInput(); resetSticks.forEach((fn) => fn()); }
    function show(page) {
      doc.querySelectorAll(".screen.active").forEach(s => s.classList.remove("active"));
      page.classList.add("active");
      root.scrollTo(0, 0);
    }
    const hub = el("section", "screen river-screen minigame-menu");
    const gun = el("button", "pixel-button", "我是枪手");
    const hook = el("button", "pixel-button", "我是鱼钩");
    const wood = el("button", "pixel-button", "我是老木师");
    const hammer = el("button", "pixel-button", "我是锤柄V2");
    const hubBack = el("button", "pixel-button minigame-back-button", "←");
    hubBack.type = "button";
    hubBack.setAttribute("aria-label", "返回主菜单");
    hubBack.onclick = leave;
    hub.append(hubBack, gun, hook, wood, hammer, api.createToyWordEgg(el, host, show, menu), api.createHermitGame(el, host, show, menu));
    doc.querySelector(".app").append(hub);
    function menu() {
      reset();
      session.enabled = false;
      controls.hidden = true;
      doc.body.classList.remove("manual-battle");
      host.setExternalBattleController({
        handleBack() { leave(); return true; },
        handleExit() { return false; }
      });
      show(hub);
    }
    hook.onclick = api.createFishingGame(el, host, show, menu);
    wood.onclick = api.createWoodTowerGame(el, host, show, menu);
    hammer.onclick = api.createHammerHandleGame(el, host, show, menu);
    gun.onclick = enter;
    function showPicker() {
      reset();
      controls.hidden = true;
      doc.body.classList.remove("manual-battle");
      doc.querySelectorAll(".screen.active").forEach((s) => s.classList.remove("active"));
      screen.classList.add("active");
      root.scrollTo(0, 0);
    }
    function leave() {
      reset();
      session.enabled = false;
      controls.hidden = true;
      hub.classList.remove("active");
      doc.body.classList.remove("manual-battle");
      host.setExternalBattleController(null);
      host.showMenu();
    }
    const controller = {
      handleBack() {
        if (screen.classList.contains("active")) menu();
        else showPicker();
        return true;
      },
      handleExit() { showPicker(); return true; }
    };
    title.setAttribute("role", "button");
    title.setAttribute("tabindex", "0");
    title.setAttribute("aria-label", "BALL BATTLE：小游戏");
    function enter() {
      session.enabled = true;
      host.setExternalBattleController(controller);
      showPicker();
    }
    doc.getElementById("toyMinigamesBtn").addEventListener("click", menu);
    title.addEventListener("click", menu);
    title.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") { event.preventDefault(); menu(); }
    });
    back.addEventListener("click", menu);
    start.addEventListener("click", () => {
      if (!opponent) return;
      reset();
      if (!host.startBattle(api.createModeBattleConfig("1v1", ["gunnerX"], [opponent]))) return;
      screen.classList.remove("active");
      controls.hidden = false;
      doc.body.classList.add("manual-battle");
      root.scrollTo(0, 0);
    });
    ["mobilePauseBtn", "mobileRestartBtn", "mobileExitBtn"].forEach((id) => {
      doc.getElementById(id).addEventListener("click", reset, true);
    });
    new root.MutationObserver(reset).observe(doc.getElementById("mobilePauseBtn"), {
      attributes: true, attributeFilter: ["data-paused", "disabled"]
    });
    root.addEventListener("blur", reset);
    root.addEventListener("pagehide", reset);
    doc.addEventListener("visibilitychange", reset);
  }, { once: true });
})(globalThis);
