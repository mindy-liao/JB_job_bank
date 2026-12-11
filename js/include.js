/* 共用頁首/頁尾：把 partials/*.html 載入到 <div data-include="..."> 並綁定行為
   （與 js/cards.js 相同，需用本機伺服器開啟，例如 VS Code Live Server） */
(function () {
  const slots = [...document.querySelectorAll("[data-include]")];

  async function load(slot) {
    try {
      const res = await fetch(slot.dataset.include, { cache: "no-store" }); // 不吃瀏覽器快取，改了 partial 立即生效
      if (!res.ok) throw new Error(res.status);
      slot.outerHTML = await res.text();
    } catch (err) {
      console.warn("無法載入 " + slot.dataset.include + "（請用本機伺服器開啟，例如 VS Code Live Server）", err);
    }
  }

  // 頁首行為在 js/header.js（initHeader）
  const bindHeader = () => window.initHeader && window.initHeader();

  window.layoutReady = Promise.all(slots.map(load)).then(bindHeader);
})();
