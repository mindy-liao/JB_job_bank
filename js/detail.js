/* 職缺詳細頁：依網址 ?id=職缺編號，從 data/jobs.json 取出該筆職缺並渲染
   （與 js/cards.js、js/jobs.js 相同，需用本機伺服器開啟，例如 VS Code Live Server）
   使用的欄位都在 data/jobs.json：title、salary、updated/date、tags、shifts、workLocations、workTitle、
   restPolicy、headcount、salaryFrom/salaryTo、payMethod、schedule、content、condition、welfare、
   recruiter、lineId、lineUrl、remark、sourceUrl、closed（已關閉）；有新欄位時加在 jobs.json 並在這裡顯示即可 */
const ICON = "assets/icons/list/";
const detailEl = document.getElementById("detail");
const barEl = document.getElementById("d-bar");

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const has = (v) => (Array.isArray(v) ? v.length > 0 : Boolean(v && String(v).trim()));

// 提示條沿用 header 的 #toast（js/header.js 提供 window.showToast）
const toast = (msg, type) => window.showToast?.(msg, "", type);

// 薪資待遇文字：時薪200~315
const payText = (j) => (j.salaryFrom === j.salaryTo ? `時薪${j.salaryFrom}` : `時薪${j.salaryFrom}~${j.salaryTo}`);

// 我要應徵：職缺已關閉（closed）時變灰不能按
const applyBtn = (j) => j.closed
  ? `<button class="d-btn d-btn--apply" type="button" disabled title="此職缺已關閉"><img src="${ICON}envelope.svg" alt="" />我要應徵</button>`
  : `<button class="d-btn d-btn--apply" type="button" data-apply="${j.id}" data-title="${esc(j.title)}"><img src="${ICON}envelope.svg" alt="" />我要應徵</button>`;

const titleBlock = (text) => `<div class="d-title-wrap"><h2 class="d-title">${esc(text)}</h2></div>`;
const row = (label, valueHTML, cls = "") =>
  `<div class="d-row"><div class="d-row__label">${label}</div><div class="d-row__value ${cls}">${valueHTML}</div></div>`;

function headHTML(j) {
  const tags = [...j.shifts.map((s) => `#${s}`), ...(j.tags || [])];
  return `
  <section class="d-head" id="d-head">
    <div class="d-head__top">
      <h1 class="d-head__title">${esc(j.title)}</h1>
      <div class="d-actions">
        <button class="d-btn d-btn--save" type="button" data-save><i class="ico ico-save"></i>儲存</button>
        <button class="d-btn d-btn--share" type="button" data-share><i class="ico ico-share"></i>分享</button>
        <a class="d-btn d-btn--line" href="${esc(j.lineUrl)}" target="_blank" rel="noopener"><img src="${ICON}line-green.svg" alt="" />詢問官方</a>
        ${applyBtn(j)}
      </div>
    </div>
    <div class="d-head__meta">
      <div class="d-head__salary">${esc(j.salary)}</div>
      <div class="d-head__date">${esc(j.date)} 更新</div>
    </div>
    <div class="d-tags">${tags.map((t) => `<span class="d-tag">${esc(t)}</span>`).join("")}</div>
    <div class="d-head__foot">
      <span class="d-head__date">${esc(j.date)} 更新</span>
      <div class="d-head__mini">
        <button class="d-icon-btn" type="button" data-save aria-label="儲存職缺"><i class="ico ico-save"></i></button>
        <button class="d-icon-btn" type="button" data-share aria-label="分享"><i class="ico ico-share"></i></button>
      </div>
    </div>
  </section>`;
}

function mainHTML(j) {
  const shiftTags = has(j.shifts)
    ? `<div class="d-shift-tags">${j.shifts.map((s) => `<span class="shift-tag">${esc(s)}</span>`).join("")}</div>`
    : "依現場安排";
  // 只有一個地點就直接顯示文字，多個才用編號清單
  const places = !has(j.workLocations)
    ? esc(j.place)
    : j.workLocations.length === 1
      ? esc(j.workLocations[0])
      : `<ol>${j.workLocations.map((p) => `<li>${esc(p)}</li>`).join("")}</ol>`;

  const content = has(j.content)
    ? `<section class="d-section">${titleBlock("工作內容")}<p class="d-text">${esc(j.content)}</p></section>`
    : "";

  const info = `
    <section class="d-section">
      ${titleBlock("工作資訊")}
      <div class="d-info">
        ${row("上班地點", places)}
        ${row("上班時段", shiftTags)}
        ${row("工作職稱", esc(j.workTitle))}
        ${row("休假制度", esc(j.restPolicy))}
        ${row("需求人數", esc(j.headcount))}
        ${row("薪資待遇", esc(payText(j)), "d-row__value--blue")}
        ${row("支薪方式", esc(j.payMethod))}
      </div>
      <div class="d-apply-center">${applyBtn(j)}</div>
    </section>`;

  const schedule = has(j.schedule)
    ? `<section class="d-section">
        ${titleBlock("工作時段")}
        <div class="d-table">
          <div class="d-table__row d-table__row--head"><span>班別</span><span>時段</span><span>時薪</span></div>
          ${j.schedule.map((s) => `<div class="d-table__row"><span>${esc(s.name)}</span><span>${esc(s.time)}</span><span>${esc(s.pay)}</span></div>`).join("")}
        </div>
      </section>`
    : "";

  const condition = has(j.condition)
    ? `<section class="d-section">${titleBlock("條件要求")}<p class="d-text">${esc(j.condition)}</p></section>`
    : "";

  const welfare = has(j.welfare)
    ? `<div class="d-card"><section class="d-section">${titleBlock("福利制度")}<p class="d-text">${esc(j.welfare)}</p></section></div>`
    : "";

  const r = j.recruiter || {};
  const apply = `
    <div class="d-card">
      <section class="d-section">
        ${titleBlock("應徵與面試")}
        <div class="d-apply-info">
          ${has(r.name) ? `<div class="d-field"><div class="d-field__label">招募專員</div><div class="d-recruiter"><img src="assets/images/avatar/a${r.avatar || 1}.png" alt="" />${esc(r.name)}</div></div>` : ""}
          ${has(j.lineId) ? `<div class="d-field"><div class="d-field__label">Line</div><a class="d-link" href="${esc(j.lineUrl)}" target="_blank" rel="noopener">${esc(j.lineId)}</a></div>` : ""}
          ${has(j.remark) ? `<div class="d-field"><div class="d-field__label">備註</div><p class="d-text">${esc(j.remark)}</p></div>` : ""}
        </div>
      </section>
    </div>`;

  return `<div class="d-card">${content}${info}${schedule}${condition}</div>${welfare}${apply}`;
}

function barHTML(j) {
  return `
    <button class="d-bar__btn" type="button" data-share><i class="ico ico-share"></i>分享</button>
    <button class="d-bar__btn" type="button" data-save><i class="ico ico-save"></i>儲存</button>
    <a class="d-bar__btn d-bar__btn--line" href="${esc(j.lineUrl)}" target="_blank" rel="noopener"><img src="${ICON}line-green.svg" alt="" />詢問</a>
    ${applyBtn(j)}`;
}

// 抬頭捲到頁面頂端（header 已隱藏）時切成滿版樣式
function bindStuck() {
  const head = document.getElementById("d-head");
  const sentinel = document.getElementById("d-sentinel");
  if (!head || !sentinel) return;
  const update = () => head.classList.toggle("is-stuck", sentinel.getBoundingClientRect().top <= 0);
  window.addEventListener("scroll", update, { passive: true });
  window.addEventListener("resize", update);
  update();
}

let currentId = null; // 目前職缺編號（儲存工作用）
function render(j) {
  currentId = j.id;
  document.title = `${j.title}｜傑報人力銀行`;
  detailEl.innerHTML = '<div class="d-head-sentinel" id="d-sentinel"></div>' + headHTML(j) + mainHTML(j);
  bindStuck();
  barEl.innerHTML = barHTML(j);
  barEl.hidden = false;
  // 已儲存的職缺：儲存按鈕顯示為已儲存
  if (window.savedJobs?.has(j.id)) document.querySelectorAll("[data-save]").forEach((b) => { b.classList.add("is-saved"); b.setAttribute("aria-pressed", "true"); });
  document.body.classList.add("has-bar");
}

// 儲存（所有「儲存」按鈕同步狀態）、分享（複製網址）
document.addEventListener("click", async (e) => {
  const save = e.target.closest("[data-save]");
  if (save) {
    const on = !save.classList.contains("is-saved");
    document.querySelectorAll("[data-save]").forEach((b) => { b.classList.toggle("is-saved", on); b.setAttribute("aria-pressed", on); });
    if (currentId != null) window.savedJobs?.set(currentId, on);
    toast(on ? "已儲存職缺" : "已取消儲存", "success");
    return;
  }
  if (e.target.closest("[data-share]")) {
    try {
      await navigator.clipboard.writeText(location.href);
      toast("已複製職缺連結", "success");
    } catch {
      toast("請手動複製網址列的連結", "warning");
    }
  }
});

async function init() {
  const id = Number(new URLSearchParams(location.search).get("id"));
  try {
    const res = await fetch("data/jobs.json");
    if (!res.ok) throw new Error(res.status);
    const data = await res.json();
    const job = data.pages.flatMap((p) => p.jobs).find((j) => j.id === id);
    if (job) return render(job);
    detailEl.innerHTML = '<div class="d-empty">找不到這筆職缺，可能已經下架。<br /><a href="jobs.html">回到找工作</a></div>';
  } catch (err) {
    console.warn("無法讀取 data/jobs.json（請用本機伺服器開啟，例如 VS Code Live Server）", err);
    detailEl.innerHTML = '<div class="d-empty">職缺資料載入失敗，請稍後再試。<br /><a href="jobs.html">回到找工作</a></div>';
  }
}
init();
