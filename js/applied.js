/* 會員管理・應徵紀錄（applied.html）
   - 依 appliedJobs（js/job-card.js）的投遞紀錄，從 data/jobs.json 取出職缺並顯示（最新投遞的在最前面）
   - 每筆顯示投遞日期與「再次應徵」（進入該職缺）
   - 登入檢查、登出、尚未開放提示由 js/account.js 處理 */
(function () {
  const listEl = document.getElementById("applied-list");
  const emptyHTML = `
    <div class="saved-empty">
      <p>目前沒有應徵紀錄</p>
      <a class="jb-btn jb-btn--primary" href="jobs.html">去找工作</a>
    </div>`;

  async function init() {
    try {
      const res = await fetch("data/jobs.json");
      if (!res.ok) throw new Error(res.status);
      const data = await res.json();
      const byId = new Map(data.pages.flatMap(p => p.jobs).map(j => [j.id, j]));
      const rows = window.appliedJobs.list().filter(r => byId.has(r.id)); // 已下架的職缺略過
      listEl.innerHTML = rows.length ? rows.map(r => window.appliedCardHTML(byId.get(r.id), r.date)).join("") : emptyHTML;
    } catch (err) {
      console.warn("無法讀取 data/jobs.json（請用本機伺服器開啟，例如 VS Code Live Server）", err);
      listEl.innerHTML = '<div class="saved-empty"><p>職缺資料載入失敗，請稍後再試。</p></div>';
    }
  }
  init();
})();
