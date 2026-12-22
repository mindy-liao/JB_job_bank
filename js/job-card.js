/* 共用：職缺卡片 + 儲存工作清單 + 應徵紀錄
   - window.jobCardHTML(職缺, { share })：產生職缺卡片（找工作列表、儲存工作頁共用，樣式在 css/job-card.css）
   - window.appliedCardHTML(職缺, 投遞日期)：應徵紀錄卡片（右上投遞日期、右下「再次應徵」或「已關閉」）
   - window.pagerHTML(總頁數, 目前頁, 格數)：頁碼按鈕（找工作、儲存工作、應徵紀錄共用）
   - 職缺有 closed: true（data/jobs.json）時：「我要應徵」變灰不能按、應徵紀錄顯示「已關閉」
   - window.savedJobs：儲存工作清單（暫存在 localStorage「jb-saved」，存職缺編號；之後改接後端 API）
   - window.appliedJobs：應徵紀錄（暫存在 localStorage「jb-applied」，[{ id, date }]；list()、add(id)；之後改接後端 API）
   - 「我要應徵／再次應徵」按鈕帶 data-apply，點擊後由 js/apply.js 開啟應徵視窗
   職缺資料一律來自 data/jobs.json */
(function () {
  const KEY = "jb-saved";
  const DEFAULT = [209, 4796, 86, 265]; // 尚未有紀錄時的示範資料
  const read = () => {
    try {
      const v = JSON.parse(localStorage.getItem(KEY));
      return Array.isArray(v) ? v : DEFAULT.slice();
    } catch (e) {
      return DEFAULT.slice();
    }
  };
  const write = list => {
    try { localStorage.setItem(KEY, JSON.stringify(list)); } catch (e) {}
  };
  window.savedJobs = {
    list: read,
    has: id => read().includes(Number(id)),
    // 加入（最新的排最前面）或移除；回傳是否為已儲存
    set(id, on) {
      id = Number(id);
      const list = read().filter(x => x !== id);
      if (on) list.unshift(id);
      write(list);
      return on;
    },
    // 整份寫回（復原時還原原本的順序）
    replace(list) {
      write(list.map(Number));
    }
  };

  // 應徵紀錄：[{ id: 職缺編號, date: "YYYY/MM/DD" }]，最新的在最前面
  const APPLIED_KEY = "jb-applied";
  const APPLIED_DEFAULT = [
    { id: 209, date: "2026/12/21" },
    { id: 4796, date: "2026/12/18" },
    { id: 265, date: "2026/12/10" },
    { id: 86, date: "2026/11/30" }
  ];
  window.appliedJobs = {
    list() {
      try {
        const v = JSON.parse(localStorage.getItem(APPLIED_KEY));
        return Array.isArray(v) ? v : APPLIED_DEFAULT.slice();
      } catch (e) {
        return APPLIED_DEFAULT.slice();
      }
    },
    // 新增一筆投遞（今天日期，排最前面；同一職缺再次應徵只留最新一筆）
    add(id) {
      id = Number(id);
      const d = new Date();
      const date = `${d.getFullYear()}/${String(d.getMonth() + 1).padStart(2, "0")}/${String(d.getDate()).padStart(2, "0")}`;
      const list = this.list().filter(r => r.id !== id);
      list.unshift({ id, date });
      try { localStorage.setItem(APPLIED_KEY, JSON.stringify(list)); } catch (e) {}
    }
  };

  const ICON = "assets/icons/list/";
  const LINE_URL = "https://page.line.me/vzt2535h?oat__id=5824431&amp;openQrModal=true";
  const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  window.jobCardHTML = function (j, opts = {}) {
    const share = opts.share !== false;
    const saved = window.savedJobs.has(j.id);
    return `
  <article class="job-card" data-id="${j.id}" data-anim="fadeIn">
    <div class="job-card__head">
      <h3 class="job-card__title"><a href="${esc(j.url)}" title="${esc(j.title)}">${esc(j.title)}</a></h3>
      <span class="job-card__date">${esc(j.date)}</span>
    </div>
    <ul class="job-card__info">
      <li><img src="${ICON}sack-dollar.svg" alt="" /><span>${esc(j.salary)}</span></li>
      <li><img src="${ICON}location-dot.svg" alt="" /><span>${esc(j.address)}</span></li>
    </ul>
    <p class="job-card__desc">${esc(j.desc)}</p>
    <div class="job-card__tags">${(j.shifts || []).map(s => `<span class="tag">${esc(s)}</span>`).join("")}</div>
    <div class="job-card__foot">
      <a class="agent" href="${LINE_URL}" target="_blank" rel="noopener"><img class="agent__avatar" src="assets/images/avatar/a${j.avatar}.png" alt="" />LINE 聯絡專員</a>
      <div class="job-card__actions">
        <button class="btn-save${saved ? " is-saved" : ""}" type="button" aria-label="儲存職缺" aria-pressed="${saved}"><i class="ico"></i><span class="lbl">儲存</span></button>
        ${share ? `<button class="btn-share" type="button" aria-label="分享職缺" data-url="${esc(j.url)}"><i class="ico"></i><span class="lbl">分享</span></button>` : ""}
        ${j.closed
          ? `<button class="btn-apply" type="button" disabled title="此職缺已關閉"><img src="${ICON}envelope.svg" alt="" />我要應徵</button>`
          : `<button class="btn-apply" type="button" data-apply="${j.id}" data-title="${esc(j.title)}"><img src="${ICON}envelope.svg" alt="" />我要應徵</button>`}
      </div>
    </div>
  </article>`;
  };

  // 應徵紀錄卡片（Figma：應徵紀錄 8055:7670）：不顯示說明與專員；右上為投遞日期（手機只顯示月/日）
  // 右下為「再次應徵」，職缺已關閉（closed）則顯示「已關閉」
  window.appliedCardHTML = function (j, date) {
    const short = String(date || "").split("/").slice(1).join("/");
    return `
  <article class="job-card job-card--applied" data-id="${j.id}">
    <div class="job-card__head">
      <h3 class="job-card__title"><a href="${esc(j.url)}" title="${esc(j.title)}">${esc(j.title)}</a></h3>
      <span class="job-card__date"><span class="job-card__date-long">${esc(date)} 投遞</span><span class="job-card__date-short">${esc(short)}</span></span>
    </div>
    <ul class="job-card__info">
      <li><img src="${ICON}sack-dollar.svg" alt="" /><span>${esc(j.salary)}</span></li>
      <li><img src="${ICON}location-dot.svg" alt="" /><span>${esc(j.address)}</span></li>
    </ul>
    <div class="job-card__tags">${(j.shifts || []).map(s => `<span class="tag">${esc(s)}</span>`).join("")}</div>
    <div class="job-card__foot">
      ${j.closed
        ? `<span class="job-card__closed">已關閉</span>`
        : `<button class="btn-apply" type="button" data-apply="${j.id}" data-title="${esc(j.title)}"><img src="${ICON}envelope.svg" alt="" />再次應徵</button>`}
    </div>
  </article>`;
  };

  // 頁碼（Figma：pagination）：回傳 <nav class="pagination"> 內的按鈕 HTML；只有 1 頁時回傳空字串
  // slots：頁碼格數（含「…」與最後一頁），手機 5、平板以上 7；按鈕帶 data-page
  window.pagerHTML = function (pages, page, slots = 5) {
    if (pages <= 1) return "";
    const run = (from, n) => Array.from({ length: n }, (_, i) => from + i);
    const S = slots;
    const nums =
      pages <= S ? run(1, pages)
      : page <= S - 3 ? [...run(1, S - 2), "…", pages]
      : page >= pages - (S - 4) ? [1, "…", ...run(pages - (S - 3), S - 2)]
      : [1, "…", ...run(page - (S - 5) / 2, S - 4), "…", pages];
    const ctl = (to, label, icon, off) =>
      `<button class="page-ctl" type="button" data-page="${to}" aria-label="${label}" ${off ? "disabled" : ""}><img src="${ICON}pg-${icon}.svg" alt="" /></button>`;
    let html = ctl(1, "第一頁", "first", page === 1) + ctl(page - 1, "上一頁", "back", page === 1);
    nums.forEach(n => {
      html += n === "…"
        ? `<span class="page-btn page-more" aria-hidden="true"><img src="${ICON}pg-more.svg" alt="" /></span>`
        : `<button class="page-btn${n === page ? " is-active" : ""}" type="button" data-page="${n}" aria-label="第 ${n} 頁" ${n === page ? 'aria-current="page"' : ""}>${n}</button>`;
    });
    return html + ctl(page + 1, "下一頁", "next", page === pages) + ctl(pages, "最末頁", "last", page === pages);
  };
})();
