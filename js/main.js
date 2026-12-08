/* 頁面互動：漢堡選單、熱門關鍵字、搜尋表單 */
(function () {
  // 漢堡選單開關
  const toggle = document.querySelector(".menu-toggle");
  const menu = document.getElementById("mobile-menu");
  toggle.addEventListener("click", () => {
    const open = menu.classList.toggle("is-open");
    toggle.setAttribute("aria-expanded", String(open));
  });

  // 點熱門關鍵字 → 帶入搜尋框
  const keyword = document.getElementById("keyword");
  document.querySelectorAll(".tag-keyword").forEach(tag => {
    tag.addEventListener("click", () => {
      keyword.value = tag.textContent.trim();
      keyword.focus();
    });
  });

  // 搜尋（目前僅示範，不送出）
  document.getElementById("search-form").addEventListener("submit", e => {
    e.preventDefault();
  });
})();
