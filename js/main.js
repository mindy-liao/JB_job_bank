/* 頁面互動：熱門關鍵字、搜尋表單 */
(function () {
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
