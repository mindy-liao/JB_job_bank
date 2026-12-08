/* 共用頁首/頁尾：把 partials/*.html 載入到 <div data-include="..."> 並綁定行為
   （與 js/cards.js 相同，需用本機伺服器開啟，例如 VS Code Live Server） */
(function () {
  const slots = [...document.querySelectorAll("[data-include]")];

  async function load(slot) {
    try {
      const res = await fetch(slot.dataset.include);
      if (!res.ok) throw new Error(res.status);
      slot.outerHTML = await res.text();
    } catch (err) {
      console.warn("無法載入 " + slot.dataset.include + "（請用本機伺服器開啟，例如 VS Code Live Server）", err);
    }
  }

  function bindHeader() {
    const header = document.getElementById("site-header");
    if (!header) return;
    const menuBtn = document.getElementById("menu-btn");
    const mobileMenu = document.getElementById("mobile-menu");

    // 漢堡選單
    menuBtn.addEventListener("click", () => {
      const open = mobileMenu.classList.toggle("is-open");
      menuBtn.setAttribute("aria-expanded", String(open));
    });

    // 往下捲 header 隱藏（body.header-hidden 讓頁面上的 sticky 區塊貼到頂端）、往上捲再顯示
    let lastY = window.scrollY;
    window.addEventListener("scroll", () => {
      const y = window.scrollY;
      if (y < lastY || y <= 120) {
        header.classList.remove("is-hidden");
        document.body.classList.remove("header-hidden");
      } else if (y > lastY) {
        header.classList.add("is-hidden");
        document.body.classList.add("header-hidden");
        mobileMenu.classList.remove("is-open");
        menuBtn.setAttribute("aria-expanded", "false");
      }
      lastY = y;
    }, { passive: true });
  }

  window.layoutReady = Promise.all(slots.map(load)).then(bindHeader);
})();
