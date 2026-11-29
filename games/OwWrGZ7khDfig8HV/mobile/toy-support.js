(function initializeToySupport() {
  "use strict";
  const button = document.getElementById("toySupportBtn");
  if (!button) return;
  button.addEventListener("click", () => {
    const link = document.createElement("a");
    link.href = "https://space.bilibili.com/3546819271330077";
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    document.body.appendChild(link);
    link.click();
    link.remove();
  });
})();
