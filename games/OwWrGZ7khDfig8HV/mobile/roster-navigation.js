(function (root) {
  "use strict";
  const collator = new Intl.Collator("zh-CN-u-co-pinyin");
  const letters = "ABCDEFGHJKLMNOPQRSTWXYZ";
  const boundaries = "阿八擦搭蛾发噶哈击喀垃妈拿哦啪期然撒塌挖昔压匝";
  function mobileNameInitial(name) {
    const first = String(name || "").trim().charAt(0);
    if (/^[a-z]$/i.test(first)) return first.toUpperCase();
    if (!/^[\u3400-\u9fff]$/.test(first)) return "#";
    for (let i = boundaries.length - 1; i >= 0; i -= 1) {
      if (collator.compare(first, boundaries[i]) >= 0) return letters[i];
    }
    return "A";
  }
  function installMobileRosterNavigation(grid, panel, definitions, searchInput) {
    const doc = grid.ownerDocument;
    const byId = new Map(definitions.map((d) => [d.id, d]));
    const filter = doc.createElement("select");
    filter.className = "mobile-roster-filter selection-control";
    filter.setAttribute("aria-label", "角色类型筛选");
    [["all", "全部类型"], ["zako", "杂鱼"], ["normal", "普通球"], ["elite", "精英球"],
      ["outOfSpec", "超规格球"], ["boss", "Boss"]].forEach(([value, label]) => {
      const option = doc.createElement("option");
      option.value = value;
      option.textContent = label;
      filter.append(option);
    });
    panel.querySelector(".mobile-ball-search-row").append(filter);
    const layout = doc.createElement("div");
    layout.className = "mobile-roster-layout";
    grid.before(layout);
    const rail = doc.createElement("nav");
    rail.className = "mobile-alphabet";
    rail.setAttribute("aria-label", "角色名称首字母索引");
    layout.append(grid, rail);
    let sorted = false;
    function refresh() {
      const cards = Array.from(grid.querySelectorAll(".ball-card"));
      if (!sorted && cards.length) {
        cards.sort((a, b) => {
          const da = byId.get(a.dataset.id), db = byId.get(b.dataset.id);
          return mobileNameInitial(da.name).localeCompare(mobileNameInitial(db.name)) ||
            collator.compare(da.name, db.name);
        });
        sorted = true;
        cards.forEach((card) => grid.append(card));
      }
      const groups = new Map();
      cards.forEach((card) => {
        const d = byId.get(card.dataset.id);
        card.hidden = !root.BallBattle.matchesMobileBallSearch(d, searchInput.value) ||
          (filter.value !== "all" && (d.rosterType || "normal") !== filter.value);
        if (!card.hidden && !card.classList.contains("hidden")) {
          const initial = mobileNameInitial(d.name);
          card.dataset.initial = initial;
          if (!groups.has(initial)) groups.set(initial, card);
        }
      });
      rail.replaceChildren();
      groups.forEach((card, letter) => {
        const button = doc.createElement("button");
        button.type = "button";
        button.textContent = letter;
        button.setAttribute("aria-label", "跳转到 " + letter);
        button.addEventListener("click", () => {
          const top = card.getBoundingClientRect().top + root.scrollY - panel.offsetHeight - 20;
          root.scrollTo({ top: Math.max(0, top), behavior: "auto" });
        });
        rail.append(button);
      });
      return groups.size;
    }
    filter.addEventListener("change", () => searchInput.dispatchEvent(new Event("input")));
    return refresh;
  }
  root.BallBattle = Object.assign(root.BallBattle || {}, {
    mobileNameInitial, installMobileRosterNavigation
  });
})(globalThis);
