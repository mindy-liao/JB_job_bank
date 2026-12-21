/* 會員管理・儲存工作（saved.html）
   - 依 savedJobs（js/job-card.js）的職缺編號，從 data/jobs.json 取出職缺並顯示（最新儲存的在最前面）
   - 點已儲存的星星 → 直接取消儲存並移除卡片，提示條顯示「已取消儲存」＋「復原」按鈕（約 5 秒）
     按「復原」會把職缺放回原本的位置
   - 登入檢查、登出、尚未開放提示由 js/account.js 處理 */
(function () {
  const listEl = document.getElementById("saved-list");
  const emptyHTML = `
    <div class="saved-empty">
      <p>目前沒有儲存的工作</p>
      <a class="jb-btn jb-btn--primary" href="jobs.html">去找工作</a>
    </div>`;

  function render(jobs) {
    const byId = new Map(jobs.map(j => [j.id, j]));
    const list = window.savedJobs.list().map(id => byId.get(id)).filter(Boolean); // 已下架的職缺略過
    listEl.innerHTML = list.length ? list.map(j => window.jobCardHTML(j, { share: false })).join("") : emptyHTML;
  }

  function unsave(card) {
    const before = window.savedJobs.list(); // 取消前的清單（復原用，保留原本順序）
    const next = card.nextElementSibling;   // 復原時插回原本位置
    window.savedJobs.set(card.dataset.id, false);
    card.classList.add("is-leaving");
    setTimeout(() => {
      card.remove();
      card.classList.remove("is-leaving");
      if (!listEl.querySelector(".job-card")) listEl.innerHTML = emptyHTML;
    }, 250);

    window.showToast("已取消儲存", "", "success", {
      action: {
        label: "復原",
        onClick() {
          window.savedJobs.replace(before);
          listEl.querySelector(".saved-empty")?.remove();
          // 卡片可能還在淡出中，等移除後再插回
          setTimeout(() => {
            listEl.insertBefore(card, next && next.parentNode === listEl ? next : null);
            card.querySelector(".btn-save")?.focus();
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

  async function init() {
    try {
      const res = await fetch("data/jobs.json");
      if (!res.ok) throw new Error(res.status);
      const data = await res.json();
      render(data.pages.flatMap(p => p.jobs));
    } catch (err) {
      console.warn("無法讀取 data/jobs.json（請用本機伺服器開啟，例如 VS Code Live Server）", err);
      listEl.innerHTML = '<div class="saved-empty"><p>職缺資料載入失敗，請稍後再試。</p></div>';
    }
  }
  init();
})();
