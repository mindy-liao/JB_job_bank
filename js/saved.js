/* 會員管理・儲存工作（saved.html）
   - 依 savedJobs（js/job-card.js）的職缺編號，從 data/jobs.json 取出職缺並顯示（最新儲存的在最前面）
   - 每頁 10 筆，超過一頁時下方出現頁碼（共用 window.pagerHTML）
   - 點已儲存的星星 → 直接取消儲存並移除卡片，提示條顯示「已取消儲存」＋「復原」按鈕（約 5 秒）
     按「復原」會把職缺放回原本的位置
   - 已關閉的職缺（closed）：「我要應徵」變灰不能按
   - 登入檢查、登出、尚未開放提示由 js/account.js 處理 */
(function () {
  const PER_PAGE = 10;
  const listEl = document.getElementById("saved-list");
  const pager = document.createElement("nav");
  pager.className = "pagination";
  pager.setAttribute("aria-label", "儲存工作頁碼");
  listEl.after(pager);
  const mqWide = window.matchMedia("(min-width: 768px)");
  const emptyHTML = `
    <div class="saved-empty">
      <p>目前沒有儲存的工作</p>
      <a class="jb-btn jb-btn--primary" href="jobs.html">去找工作</a>
    </div>`;

  let byId = new Map();
  let page = 1;

  function render() {
    const list = window.savedJobs.list().map(id => byId.get(id)).filter(Boolean); // 已下架的職缺略過
    const pages = Math.max(1, Math.ceil(list.length / PER_PAGE));
    page = Math.min(Math.max(page, 1), pages);
    const rows = list.slice((page - 1) * PER_PAGE, page * PER_PAGE);
    listEl.innerHTML = rows.length ? rows.map(j => window.jobCardHTML(j, { share: false })).join("") : emptyHTML;
    pager.innerHTML = window.pagerHTML(pages, page, mqWide.matches ? 7 : 5);
  }

  function unsave(card) {
    const before = window.savedJobs.list(); // 取消前的清單（復原用，保留原本順序）
    const id = card.dataset.id;
    window.savedJobs.set(id, false);
    card.classList.add("is-leaving");
    setTimeout(() => {
      card.remove();
      // 這頁沒有卡片了：重新分頁（可能退回上一頁或顯示「目前沒有儲存的工作」）
      if (!listEl.querySelector(".job-card")) render();
    }, 250);

    window.showToast("已取消儲存", "", "success", {
      action: {
        label: "復原",
        onClick() {
          window.savedJobs.replace(before);
          // 等淡出結束後依原本順序重畫，職缺回到原位
          setTimeout(() => {
            render();
            listEl.querySelector(`.job-card[data-id="${id}"] .btn-save`)?.focus();
          }, card.isConnected ? 260 : 0);
        }
      }
    });
  }

  listEl.addEventListener("click", e => {
    const btn = e.target.closest(".btn-save");
    if (!btn) return;
    const card = btn.closest(".job-card");
    if (btn.classList.contains("is-saved")) return unsave(card);
    // 未儲存（理論上不會出現）→ 直接儲存
    btn.classList.add("is-saved");
    btn.setAttribute("aria-pressed", "true");
    window.savedJobs.set(card.dataset.id, true);
    window.showToast("已儲存職缺", "", "success");
  });

  // 換頁：重畫並捲回清單頂端
  pager.addEventListener("click", e => {
    const btn = e.target.closest("[data-page]");
    if (!btn || btn.disabled) return;
    page = Number(btn.dataset.page);
    render();
    listEl.closest(".acct-main").scrollIntoView({ behavior: "smooth", block: "start" });
  });
  mqWide.addEventListener("change", render);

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
})();
