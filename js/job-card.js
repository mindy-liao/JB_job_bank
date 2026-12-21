/* 共用：職缺卡片 + 儲存工作清單 + 應徵紀錄
   - window.jobCardHTML(職缺, { share })：產生職缺卡片（找工作列表、儲存工作頁共用，樣式在 css/job-card.css）
   - window.appliedCardHTML(職缺, 投遞日期)：應徵紀錄卡片（右上／手機左下顯示投遞日期、「再次應徵」）
   - window.savedJobs：儲存工作清單（暫存在 localStorage「jb-saved」，存職缺編號；之後改接後端 API）
   - window.appliedJobs：應徵紀錄（暫存在 localStorage「jb-applied」，[{ id, date }]；之後改接後端 API）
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
        <a class="btn-apply" href="${esc(j.url)}"><img src="${ICON}envelope.svg" alt="" />我要應徵</a>
      </div>
    </div>
  </article>`;
  };

  window.appliedCardHTML = function (j, date) {
    const when = `${esc(date)} 投遞`;
    return `
  <article class="job-card job-card--applied" data-id="${j.id}">
    <div class="job-card__head">
      <h3 class="job-card__title"><a href="${esc(j.url)}" title="${esc(j.title)}">${esc(j.title)}</a></h3>
      <span class="job-card__date">${when}</span>
    </div>
    <ul class="job-card__info">
      <li><img src="${ICON}sack-dollar.svg" alt="" /><span>${esc(j.salary)}</span></li>
      <li><img src="${ICON}location-dot.svg" alt="" /><span>${esc(j.address)}</span></li>
    </ul>
    <p class="job-card__desc">${esc(j.desc)}</p>
    <div class="job-card__tags">${(j.shifts || []).map(s => `<span class="tag">${esc(s)}</span>`).join("")}</div>
    <div class="job-card__foot">
      <span class="job-card__applied">${when}</span>
      <a class="btn-apply" href="${esc(j.url)}"><img src="${ICON}envelope.svg" alt="" />再次應徵</a>
    </div>
  </article>`;
  };
})();
