/* 頁面互動：熱門關鍵字、搜尋表單 */
(function () {
  // 熱門關鍵字：依 data/options.json 的 hotKeywords 產生（js/options.js）；沒有關鍵字就整列隱藏
  const keyword = document.getElementById("keyword");
  const hotWrap = document.querySelector(".hot-keywords");
  (window.searchOptionsReady || Promise.resolve()).then(() => {
    const words = searchOptions.hotKeywords || [];
    if (!words.length) { hotWrap.hidden = true; return; }
    words.forEach(w => {
      const tag = document.createElement("button");
      tag.className = "tag-keyword";
      tag.type = "button";
      tag.textContent = w;
      hotWrap.append(tag);
    });
  });

  // 點熱門關鍵字 → 帶入搜尋框
  hotWrap.addEventListener("click", e => {
    const tag = e.target.closest(".tag-keyword");
    if (!tag) return;
    keyword.value = tag.textContent.trim();
    keyword.focus();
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
