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

  // 搜尋 → 前往找工作頁並帶入條件（jobs.html?keyword=…&location=…&time=…），找工作頁會直接顯示篩選結果
  const form = document.getElementById("search-form");
  form.addEventListener("submit", e => {
    e.preventDefault();
    const q = new URLSearchParams();
    const kw = form.keyword.value.trim();
    if (kw) q.set("keyword", kw);
    if (form.location.value !== "全部地區") q.set("location", form.location.value);
    if (form.time.value !== "全部時段") q.set("time", form.time.value);
    const qs = q.toString();
    location.href = "jobs.html" + (qs ? "?" + qs : "");
  });
})();
