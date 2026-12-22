/* 會員管理・應徵紀錄（applied.html）
   - 依 appliedJobs（js/job-card.js）的投遞紀錄，從 data/jobs.json 取出職缺並顯示（最新投遞的在最前面）
   - 每筆顯示投遞日期與「再次應徵」（開啟應徵視窗，js/apply.js）；職缺已關閉（closed）則顯示「已關閉」
   - 每頁 10 筆，超過一頁時下方出現頁碼（共用 window.pagerHTML）
   - 登入檢查、登出、尚未開放提示由 js/account.js 處理 */
(function () {
  const PER_PAGE = 10;
  const listEl = document.getElementById("applied-list");
  const pager = document.createElement("nav");
  pager.className = "pagination";
  pager.setAttribute("aria-label", "應徵紀錄頁碼");
  listEl.after(pager);
  const mqWide = window.matchMedia("(min-width: 768px)");
  const emptyHTML = `
    <div class="saved-empty">
      <p>目前沒有應徵紀錄</p>
      <a class="jb-btn jb-btn--primary" href="jobs.html">去找工作</a>
    </div>`;

  let byId = null;
  let page = 1;

  function render() {
    const rows = window.appliedJobs.list().filter(r => byId.has(r.id)); // 已下架的職缺略過
    const pages = Math.max(1, Math.ceil(rows.length / PER_PAGE));
    page = Math.min(Math.max(page, 1), pages);
    const shown = rows.slice((page - 1) * PER_PAGE, page * PER_PAGE);
    listEl.innerHTML = shown.length ? shown.map(r => window.appliedCardHTML(byId.get(r.id), r.date)).join("") : emptyHTML;
    pager.innerHTML = window.pagerHTML(pages, page, mqWide.matches ? 7 : 5);
  }

  // 換頁：重畫並捲回清單頂端
  pager.addEventListener("click", e => {
    const btn = e.target.closest("[data-page]");
    if (!btn || btn.disabled) return;
    page = Number(btn.dataset.page);
    render();
    listEl.closest(".acct-main").scrollIntoView({ behavior: "smooth", block: "start" });
  });
  mqWide.addEventListener("change", () => byId && render());

  async function init() {
    try {
      const res = await fetch("data/jobs.json");
      if (!res.ok) throw new Error(res.status);
      const data = await res.json();
      byId = new Map(data.pages.flatMap(p => p.jobs).map(j => [j.id, j]));
      render();
    } catch (err) {
      console.warn("無法讀取 data/jobs.json（請用本機伺服器開啟，例如 VS Code Live Server）", err);
      listEl.innerHTML = '<div class="saved-empty"><p>職缺資料載入失敗，請稍後再試。</p></div>';
    }
  }
  init();
  // 再次應徵後回到第 1 頁，顯示更新後的投遞日期與順序
  document.addEventListener("jb:applied", () => { if (byId) { page = 1; render(); } });
})();
