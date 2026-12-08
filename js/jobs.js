// 重新整理時回到頁面最上方（避免瀏覽器還原到內容載入前的捲動位置）
if ("scrollRestoration" in history) history.scrollRestoration = "manual";
window.scrollTo(0, 0);

/* 找工作（職缺列表）頁：載入 data/jobs.json、搜尋篩選（按「找工作」才執行）、分頁、捲動行為
   資料來源：https://job.jbjob.com.tw（一頁 30 筆，共 12 頁；需用本機伺服器開啟，例如 VS Code Live Server） */
const PAGE_SIZE = 30;

// 下拉選單選項（給 js/dropdown.js 用，樣式與首頁相同）
const searchOptions = {
  location: ["全部地區", "桃園市", "台北市", "新北市", "新竹市", "新竹縣", "苗栗縣", "台中市", "台南市", "嘉義縣", "高雄市", "基隆市"],
  time: ["全部時段", "日班", "中班", "夜班"],
};

const ICON = "assets/icons/list/";
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

function cardHTML(j) {
  return `
  <article class="job-card" data-anim="fadeIn">
    <div class="job-card__head">
      <h3 class="job-card__title"><a href="${esc(j.url)}" target="_blank" rel="noopener" title="${esc(j.title)}">${esc(j.title)}</a></h3>
      <span class="job-card__date">${j.date}</span>
    </div>
    <ul class="job-card__info">
      <li><img src="${ICON}sack-dollar.svg" alt="" /><span>${j.salary}</span></li>
      <li><img src="${ICON}location-dot.svg" alt="" /><span>${esc(j.place)}</span></li>
    </ul>
    <p class="job-card__desc">${esc(j.desc)}</p>
    <div class="job-card__tags">${j.shifts.map((s) => `<span class="tag">${esc(s)}</span>`).join("")}</div>
    <div class="job-card__foot">
      <a class="agent" href="#"><img class="agent__avatar" src="assets/images/avatar/a${j.avatar}.png" alt="" />LINE 聯絡專員</a>
      <div class="job-card__actions">
        <button class="btn-save" type="button" aria-label="儲存職缺"><img src="${ICON}star-m.svg" alt="" /><span class="lbl">儲存</span></button>
        <button class="btn-apply" type="button"><img src="${ICON}envelope.svg" alt="" />我要應徵</button>
      </div>
    </div>
  </article>`;
}

const listEl = document.getElementById("job-list");
const pagerEl = document.getElementById("pagination");
const form = document.getElementById("search-form");
const bar = document.getElementById("search-bar");
const mqTablet = window.matchMedia("(min-width: 768px)");

let allJobs = [];   // data/jobs.json 的全部職缺（已依頁排好，這裡攤平）
let results = [];   // 目前搜尋條件的結果
let page = 1;

// 依目前表單內容篩選（只在按「找工作」時呼叫）
function search() {
  const kw = form.keyword.value.trim().toLowerCase();
  const loc = form.location.value;
  const time = form.time.value;
  results = allJobs.filter(
    (j) =>
      (!kw || (j.title + j.desc + j.place).toLowerCase().includes(kw)) &&
      (loc === "全部地區" || j.cities.includes(loc)) &&
      (time === "全部時段" || j.shifts.includes(time))
  );
  page = 1;
  render();
}

function render() {
  const pages = Math.max(1, Math.ceil(results.length / PAGE_SIZE));
  page = Math.min(page, pages);
  const rows = results.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  listEl.innerHTML = rows.length
    ? rows.map(cardHTML).join("")
    : '<p class="job-empty">找不到符合條件的職缺，換個關鍵字試試吧！</p>';
  renderPager(pages);
  // 卡片是動態產生的，產生後交給捲動特效，依序出現
  if (window.scrollAnim) scrollAnim.observe(listEl.querySelectorAll("[data-anim]"));
}

// 頁碼（Figma：平板/桌機 7 格「1 2 3 4 5 … 12」，手機 5 格「1 2 3 … 12」）
const mqPagerWide = window.matchMedia("(min-width: 768px)");
mqPagerWide.addEventListener("change", () => render());

function pageSlots(pages) {
  const S = mqPagerWide.matches ? 7 : 5; // 頁碼格數（含「…」與最後一頁）
  if (pages <= S) return Array.from({ length: pages }, (_, i) => i + 1);
  const run = (from, n) => Array.from({ length: n }, (_, i) => from + i);
  if (page <= S - 3) return [...run(1, S - 2), "…", pages];
  if (page >= pages - (S - 4)) return [1, "…", ...run(pages - (S - 3), S - 2)];
  const side = (S - 5) / 2; // 目前頁前後各顯示幾頁
  return [1, "…", ...run(page - side, S - 4), "…", pages];
}

function renderPager(pages) {
  if (pages <= 1) { pagerEl.innerHTML = ""; return; }
  const nums = pageSlots(pages);
  const ctl = (to, label, icon, off) =>
    `<button class="page-ctl" type="button" data-page="${to}" aria-label="${label}" ${off ? "disabled" : ""}><img src="${ICON}pg-${icon}.svg" alt="" /></button>`;
  let html = ctl(1, "第一頁", "first", page === 1) + ctl(page - 1, "上一頁", "back", page === 1);
  nums.forEach((n) => {
    html += n === "…"
      ? `<span class="page-btn page-more" aria-hidden="true"><img src="${ICON}pg-more.svg" alt="" /></span>`
      : `<button class="page-btn${n === page ? " is-active" : ""}" type="button" data-page="${n}" aria-label="第 ${n} 頁" ${n === page ? 'aria-current="page"' : ""}>${n}</button>`;
  });
  html += ctl(page + 1, "下一頁", "next", page === pages) + ctl(pages, "最末頁", "last", page === pages);
  pagerEl.innerHTML = html;
}

pagerEl.addEventListener("click", (e) => {
  const btn = e.target.closest(".page-btn, .page-ctl");
  if (!btn || btn.disabled || !btn.dataset.page) return;
  page = Number(btn.dataset.page);
  render();
  const top = listEl.getBoundingClientRect().top + window.scrollY - bar.offsetHeight - 70;
  window.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
});

// 只有按「找工作」（或在關鍵字欄按 Enter）才篩選；改下拉選單、輸入文字都不會動列表
form.addEventListener("submit", (e) => { e.preventDefault(); search(); });

// 手機：點搜尋欄展開地點/時段
form.keyword.addEventListener("focus", () => { if (!mqTablet.matches) bar.classList.add("is-open"); });

// 手機：點搜尋欄以外的地方就收合（開著底部選單時不收）
document.addEventListener("click", (e) => {
  if (!bar.classList.contains("is-open") || mqTablet.matches) return;
  if (bar.contains(e.target) || e.target.closest(".select-overlay") || document.body.classList.contains("select-open")) return;
  bar.classList.remove("is-open");
  document.activeElement?.blur?.();
});

// 儲存職缺
listEl.addEventListener("click", (e) => {
  const btn = e.target.closest(".btn-save");
  if (!btn) return;
  const on = btn.classList.toggle("is-saved");
  btn.querySelector("img").src = ICON + (on ? "star.svg" : "star-m.svg");
});

// 捲過一屏顯示 top 按鈕
const toTop = document.getElementById("to-top");
window.addEventListener("scroll", () => toTop.classList.toggle("is-show", window.scrollY > 400), { passive: true });
toTop.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));

async function init() {
  try {
    const res = await fetch("data/jobs.json");
    if (!res.ok) throw new Error(res.status);
    const data = await res.json();
    allJobs = data.pages.flatMap((p) => p.jobs);
    results = allJobs;
    render();
  } catch (err) {
    console.warn("無法讀取 data/jobs.json（請用本機伺服器開啟，例如 VS Code Live Server）", err);
    listEl.innerHTML = '<p class="job-empty">職缺資料載入失敗，請稍後再試。</p>';
  }
}
init();
