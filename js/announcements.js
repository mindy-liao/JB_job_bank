/* 員工專區・員工公告（announcements.html）
   - 限已面談員工（staff）：未登入導到登入頁；已登入未面談導到帳號管理的「會員身分」
   - 公告清單讀 data/notices.json（enabled=false 不顯示）
   - 點整列開啟 PDF：有 pdf 開新分頁；尚未上傳顯示提示條 */
(function () {
  let auth = null;
  try { auth = localStorage.getItem("jb-auth"); } catch (e) {}
  if (auth !== "staff") {
    location.replace(auth === "member" ? "account.html#card-status" : "login.html");
    return;
  }

  const list = document.getElementById("notice-list");
  if (!list) return;

  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  // 只允許 http(s) 與站內相對路徑
  const safeUrl = u => {
    u = String(u || "").trim();
    if (!u) return "";
    if (/^https?:\/\//i.test(u)) return u;
    if (/^[a-z][a-z0-9+.-]*:/i.test(u) || u.startsWith("//")) return "";
    return u;
  };

  const empty = msg => { list.innerHTML = `<li class="notice-empty">${msg}</li>`; };

  function render(items) {
    if (!items.length) return empty("目前沒有公告");
    list.innerHTML = items.map(n => {
      const url = safeUrl(n.pdf);
      const inner = `<img class="notice-item__icon" src="assets/icons/notice/file-lines.svg" alt="" width="40" height="40" />
            <span class="notice-item__title">${esc(n.title)}</span>`;
      const row = url
        ? `<a class="notice-item__link" href="${esc(url)}" target="_blank" rel="noopener" title="開啟 PDF（另開分頁）">${inner}</a>`
        : `<button class="notice-item__link" type="button" data-pending>${inner}</button>`;
      return `<li class="notice-item">${row}</li>`;
    }).join("");
  }

  list.addEventListener("click", e => {
    if (!e.target.closest("[data-pending]")) return;
    window.showToast && window.showToast("文件準備中", "PDF 尚未上傳，請稍後再試");
  });

  fetch("data/notices.json")
    .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(d => render((d.notices || []).filter(n => n && n.enabled !== false && n.title)))
    .catch(() => empty("公告載入失敗，請重新整理"));
})();
