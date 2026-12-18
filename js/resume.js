/* 我的履歷行為
   - 列印履歷：window.print()
   - 手機（<768）：區塊標題列點擊收合／展開（[data-acc]：.is-open + aria-expanded）
   - 平板、桌機（≥768）：全部展開，標題列不可點、移出 Tab 順序
   登入檢查、「尚未開放」提示由 js/account.js 處理 */
(function () {
  const mq = window.matchMedia("(min-width: 768px)");
  const toggles = [...document.querySelectorAll("[data-acc] > .rs-card__head > .rs-card__toggle, [data-acc] > .rs-sub__toggle")];

  const holder = btn => btn.closest("[data-acc]");

  // 依斷點同步 aria / tabindex：≥768 不是可收合元件
  function sync() {
    toggles.forEach(btn => {
      if (mq.matches) {
        btn.removeAttribute("aria-expanded");
        btn.tabIndex = -1;
      } else {
        btn.setAttribute("aria-expanded", String(holder(btn).classList.contains("is-open")));
        btn.removeAttribute("tabindex");
      }
    });
  }

  toggles.forEach(btn => {
    btn.addEventListener("click", () => {
      if (mq.matches) return;
      const open = holder(btn).classList.toggle("is-open");
      btn.setAttribute("aria-expanded", String(open));
    });
  });

  mq.addEventListener("change", sync);
  sync();

  const print = document.getElementById("rs-print");
  if (print) print.addEventListener("click", () => window.print());
})();
