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
      <h3 class="job-card__title"><a href="${esc(j.url)}" title="${esc(j.title)}">${esc(j.title)}</a></h3>
      <span class="job-card__date">${j.date}</span>
    </div>
    <ul class="job-card__info">
      <li><img src="${ICON}sack-dollar.svg" alt="" /><span>${j.salary}</span></li>
      <li><img src="${ICON}location-dot.svg" alt="" /><span>${esc(j.address)}</span></li>
    </ul>
    <p class="job-card__desc">${esc(j.desc)}</p>
    <div class="job-card__tags">${j.shifts.map((s) => `<span class="tag">${esc(s)}</span>`).join("")}</div>
    <div class="job-card__foot">
      <a class="agent" href="https://page.line.me/vzt2535h?oat__id=5824431&amp;openQrModal=true" target="_blank" rel="noopener"><img class="agent__avatar" src="assets/images/avatar/a${j.avatar}.png" alt="" />LINE 聯絡專員</a>
      <div class="job-card__actions">
        <button class="btn-save" type="button" aria-label="儲存職缺"><i class="ico"></i><span class="lbl">儲存</span></button>
        <button class="btn-share" type="button" aria-label="分享職缺" data-url="${esc(j.url)}"><i class="ico"></i><span class="lbl">分享</span></button>
        <a class="btn-apply" href="${esc(j.url)}"><img src="${ICON}envelope.svg" alt="" />我要應徵</a>
      </div>
    </div>
  </article>`;
}

const listEl = document.getElementById("job-list");
const form = document.getElementById("search-form");
const bar = document.getElementById("search-bar");
const mqTablet = window.matchMedia("(min-width: 768px)");

let allJobs = [];   // data/jobs.json 的全部職缺（已依頁排好，這裡攤平）
let results = [];   // 目前搜尋條件的結果

// 依目前表單內容篩選（只在按「找工作」時呼叫）
function search() {
  const kw = form.keyword.value.trim().toLowerCase();
  // 地區、時段可多選（隱藏欄位以逗號分隔）；「全部…」代表不限
  const locs = form.location.value.split(",").filter((v) => v !== "全部地區");
  const times = form.time.value.split(",").filter((v) => v !== "全部時段");
  results = allJobs.filter(
    (j) =>
      (!kw || (j.title + j.desc + j.place).toLowerCase().includes(kw)) &&
      (!locs.length || locs.some((c) => j.cities.includes(c))) &&
      (!times.length || times.some((t) => j.shifts.includes(t)))
  );
  render();
}

const totalPages = () => Math.max(1, Math.ceil(results.length / PAGE_SIZE));
const loaded = new Set(); // 已載入列表的頁（換頁是接在下面繼續滾，不清掉舊的）

// 重新建立列表：只放第 1 頁
function render() {
  loaded.clear();
  listEl.innerHTML = results.length ? "" : '<p class="job-empty">找不到符合條件的職缺，換個關鍵字試試吧！</p>';
  if (results.length) addPage(1);
}

// 把某一頁的 30 筆接到列表裡（依頁碼順序插入），每一頁底下各自有一排頁碼；回傳該頁區塊
function addPage(n) {
  let group = listEl.querySelector(`.job-group[data-page="${n}"]`);
  if (group) return group;
  group = document.createElement("div");
  group.className = "job-group";
  group.dataset.page = n;
  group.innerHTML =
    results.slice((n - 1) * PAGE_SIZE, n * PAGE_SIZE).map(cardHTML).join("") +
    '<nav class="pagination" aria-label="職缺頁碼"></nav>';
  const next = [...listEl.querySelectorAll(".job-group")].find((g) => Number(g.dataset.page) > n);
  listEl.insertBefore(group, next || null);
  loaded.add(n);
  renderPager(group.querySelector(".pagination"), n);
  // 卡片是動態產生的，產生後交給捲動特效，依序出現
  if (window.scrollAnim) scrollAnim.observe(group.querySelectorAll("[data-anim]"));
  return group;
}

// 頁碼（Figma：平板/桌機 7 格「1 2 3 4 5 … 12」，手機 5 格「1 2 3 … 12」）
const mqPagerWide = window.matchMedia("(min-width: 768px)");
mqPagerWide.addEventListener("change", () =>
  listEl.querySelectorAll(".job-group").forEach((g) => renderPager(g.querySelector(".pagination"), Number(g.dataset.page)))
);

function pageSlots(pages, page) {
  const S = mqPagerWide.matches ? 7 : 5; // 頁碼格數（含「…」與最後一頁）
  if (pages <= S) return Array.from({ length: pages }, (_, i) => i + 1);
  const run = (from, n) => Array.from({ length: n }, (_, i) => from + i);
  if (page <= S - 3) return [...run(1, S - 2), "…", pages];
  if (page >= pages - (S - 4)) return [1, "…", ...run(pages - (S - 3), S - 2)];
  const side = (S - 5) / 2; // 目前頁前後各顯示幾頁
  return [1, "…", ...run(page - side, S - 4), "…", pages];
}

function renderPager(el, page) {
  const pages = totalPages();
  if (pages <= 1) { el.innerHTML = ""; return; }
  const nums = pageSlots(pages, page);
  const ctl = (to, label, icon, off) =>
    `<button class="page-ctl" type="button" data-page="${to}" aria-label="${label}" ${off ? "disabled" : ""}><img src="${ICON}pg-${icon}.svg" alt="" /></button>`;
  let html = ctl(1, "第一頁", "first", page === 1) + ctl(page - 1, "上一頁", "back", page === 1);
  nums.forEach((n) => {
    html += n === "…"
      ? `<span class="page-btn page-more" aria-hidden="true"><img src="${ICON}pg-more.svg" alt="" /></span>`
      : `<button class="page-btn${n === page ? " is-active" : ""}" type="button" data-page="${n}" aria-label="第 ${n} 頁" ${n === page ? 'aria-current="page"' : ""}>${n}</button>`;
  });
  html += ctl(page + 1, "下一頁", "next", page === pages) + ctl(pages, "最末頁", "last", page === pages);
  el.innerHTML = html;
}

// 點頁碼：該頁接在下面（已載入的頁就直接跳到那裡），原本的頁會保留
listEl.addEventListener("click", (e) => {
  const btn = e.target.closest(".page-btn, .page-ctl");
  if (!btn || btn.disabled || !btn.dataset.page) return;
  // 跳頁時把中間還沒載入的頁一起接上，列表維持 1、2、3… 連續，再捲到目標頁
  const target = Number(btn.dataset.page);
  for (let n = 1; n < target; n++) addPage(n);
  const group = addPage(target);
  const top = group.getBoundingClientRect().top + window.scrollY - bar.offsetHeight - 70;
  window.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
});

// 只有按「找工作」（或在關鍵字欄按 Enter）才篩選；改下拉選單、輸入文字都不會動列表
form.addEventListener("submit", (e) => { e.preventDefault(); search(); syncUrl(); });

// 網址參數 ⇄ 搜尋條件（首頁搜尋會帶 ?keyword=&location=&time=，地區、時段可用逗號帶多個）
function applyUrl() {
  const q = new URLSearchParams(location.search);
  if (!["keyword", "location", "time"].some((k) => q.has(k))) return false;
  form.keyword.value = q.get("keyword") || "";
  ["location", "time"].forEach((k) => {
    const list = (q.get(k) || "").split(",").map((v) => v.trim()).filter(Boolean);
    const sel = form.querySelector(`[data-select="${k}"]`);
    if (sel && sel.setValues) sel.setValues(list);
    else form[k].value = list.length ? list.join(",") : searchOptions[k][0];
  });
  return true;
}
function syncUrl() {
  const q = new URLSearchParams();
  const kw = form.keyword.value.trim();
  if (kw) q.set("keyword", kw);
  if (form.location.value !== "全部地區") q.set("location", form.location.value);
  if (form.time.value !== "全部時段") q.set("time", form.time.value);
  const qs = q.toString();
  history.replaceState(null, "", location.pathname + (qs ? "?" + qs : ""));
}

// 手機：點搜尋欄展開地點/時段
form.keyword.addEventListener("focus", () => { if (!mqTablet.matches) bar.classList.add("is-open"); });

// 手機：點搜尋欄以外的地方就收合（開著底部選單時不收）
document.addEventListener("click", (e) => {
  if (!bar.classList.contains("is-open") || mqTablet.matches) return;
  if (bar.contains(e.target) || e.target.closest(".select-overlay") || document.body.classList.contains("select-open")) return;
  bar.classList.remove("is-open");
  document.activeElement?.blur?.();
});

// 儲存職缺、分享（複製該職缺連結）
listEl.addEventListener("click", async (e) => {
  const save = e.target.closest(".btn-save");
  if (save) {
    const on = save.classList.toggle("is-saved");
    save.setAttribute("aria-pressed", on);
    window.showToast?.(on ? "已儲存職缺" : "已取消儲存", "", "success");
    return;
  }
  const share = e.target.closest(".btn-share");
  if (share) {
    try {
      await navigator.clipboard.writeText(new URL(share.dataset.url, location.href).href);
      window.showToast?.("已複製職缺連結", "", "success");
    } catch {
      window.showToast?.("無法複製，請手動複製網址", "", "warning");
    }
  }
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
    if (applyUrl()) search(); // 從首頁搜尋過來：直接顯示篩選好的結果
    else render();
  } catch (err) {
    console.warn("無法讀取 data/jobs.json（請用本機伺服器開啟，例如 VS Code Live Server）", err);
    listEl.innerHTML = '<p class="job-empty">職缺資料載入失敗，請稍後再試。</p>';
  }
}
init();
