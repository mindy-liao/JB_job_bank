/* 首頁精選 / 熱門職缺卡片
   - data/featured-jobs.json、data/hot-jobs.json 只記要顯示哪些職缺（id；精選另有卡片圖片 image）
   - 標題、薪資、地區、班別一律從 data/jobs.json（找工作、職缺詳細頁用的同一份）取出
   - 點卡片進入該職缺的詳細頁 detail.html?id=職缺編號 */
(function () {
  const featuredList = document.getElementById("featured-list");
  const hotList = document.getElementById("hot-list");

  // 讀取 JSON；失敗（例如直接用 file:// 開啟）時改用 data.js 的備用資料
  async function loadJson(url, fallback) {
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(res.status);
      return await res.json();
    } catch (err) {
      console.warn("無法讀取 " + url + "，改用備用資料（請用本機伺服器開啟，例如 VS Code Live Server）", err);
      return fallback;
    }
  }

  const esc = t => String(t).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  // 薪資：時薪 200-270 元（上下限相同或沒有上限則只顯示一個）
  const salaryText = j =>
    j.salaryFrom == null ? j.salary || "" :
    "時薪 " + (!j.salaryTo || j.salaryFrom === j.salaryTo ? j.salaryFrom : j.salaryFrom + "-" + j.salaryTo) + " 元";
  const detailUrl = j => j.url || (j.id != null ? "detail.html?id=" + j.id : "#");

  // 依清單的 id 從 jobs.json 取出完整職缺；找不到（已下架）就略過
  function pick(list, byId) {
    return list
      .map(x => (byId.has(x.id) ? { ...byId.get(x.id), image: x.image } : null))
      .filter(Boolean);
  }

  function renderFeatured(jobs) {
    featuredList.innerHTML = jobs.map(job => `
    <a class="card-featured" href="${esc(detailUrl(job))}" data-anim="fadeInRight">
      <div class="card-image"><img src="${esc(job.image)}" alt="${esc(job.title)}"></div>
      <div class="card-body">
        <p class="card-title">${esc(job.title)}</p>
        ${job.price || job.salaryFrom != null ? `<p class="card-price">${esc(job.price || salaryText(job))}</p>` : ""}
      </div>
    </a>`).join("");
  }

  function renderHot(jobs) {
    hotList.innerHTML = jobs.map(job => `
    <a class="card-hot" href="${esc(detailUrl(job))}" data-anim="fadeInUp">
      <p class="card-title">${esc(job.title)}</p>
      <div class="card-tags">${(job.shifts || []).map(s => `<span class="tag-shift">${esc(s)}</span>`).join("")}</div>
      <ul class="card-info">
        <li><img src="assets/icons/ui/salary.svg" alt=""><span>${esc(salaryText(job))}</span></li>
        <li><img src="assets/icons/ui/location.svg" alt=""><span>${esc(job.cities ? job.cities.join("、") : job.city)}</span></li>
      </ul>
    </a>`).join("");
  }

  async function init() {
    const [featured, hot, all] = await Promise.all([
      loadJson("data/featured-jobs.json", null),
      loadJson("data/hot-jobs.json", null),
      loadJson("data/jobs.json", null)
    ]);
    if (featured && hot && all) {
      const byId = new Map(all.pages.flatMap(p => p.jobs).map(j => [j.id, j]));
      renderFeatured(pick(featured, byId));
      renderHot(pick(hot, byId));
    } else {
      // 讀不到 JSON（例如直接用 file:// 開啟）：改用 data.js 的備用資料
      renderFeatured(featuredJobs);
      renderHot(hotJobs);
    }
    setupFeaturedScroll();
    // 卡片是動態產生的，產生後再交給捲動特效
    if (window.scrollAnim) scrollAnim.observe(document.querySelectorAll("#featured-list [data-anim], #hot-list [data-anim]"));
  }

  function setupFeaturedScroll() {
  /* 精選職缺左右捲動：無限循環。
     在最後面複製前 4 張卡片，捲到複製區後瞬間跳回開頭（畫面看起來一樣），所以會一直往下接著第一張 */
  const CLONES = 4;
  [...featuredList.querySelectorAll(".card-featured")].slice(0, CLONES).forEach(card => {
    const clone = card.cloneNode(true);
    clone.classList.add("card-clone");
    clone.removeAttribute("data-anim"); // 複製卡片不套捲動特效
    clone.setAttribute("aria-hidden", "true");
    clone.tabIndex = -1;
    featuredList.append(clone);
  });

  const cards = () => featuredList.querySelectorAll(".card-featured");
  const stepSize = () => {
    const gap = parseFloat(getComputedStyle(featuredList).columnGap) || 0;
    return cards()[0].offsetWidth + gap;
  };
  const loopWidth = () => cards()[cards().length - CLONES].offsetLeft - cards()[0].offsetLeft; // 原始卡片總寬
  const jump = left => featuredList.scrollTo({ left, behavior: "instant" });

  let target = 0;   // 目標位置（連續點擊以它為準）
  let moving = false; // 程式觸發的平滑捲動進行中
  const queue = [];   // 卡在邊界時暫存的點擊方向，跳回後再執行

  function scrollToTarget() {
    moving = true;
    featuredList.scrollTo({ left: target, behavior: "smooth" });
  }

  function step(dir) {
    const loop = loopWidth();
    if (dir > 0) {
      if (target >= loop - 2) return queue.push(1); // 已排到複製區終點，等跳回開頭再接著走
      target = Math.min(target + stepSize(), loop);
    } else {
      if (target <= 2) {
        if (featuredList.scrollLeft > 2) return queue.push(-1); // 正往開頭捲，等到了再跳到尾端
        jump(loop); // 在開頭按上一個：先跳到複製區再往回
        target = loop;
      }
      target = Math.max(target - stepSize(), 0);
    }
    scrollToTarget();
  }

  // 捲動結束：到了複製區就跳回開頭，再執行暫存的點擊
  function settle() {
    if (moving && Math.abs(featuredList.scrollLeft - target) > 3) return; // 還沒到目標
    moving = false;
    const loop = loopWidth();
    if (featuredList.scrollLeft >= loop - 2) jump(featuredList.scrollLeft - loop);
    target = featuredList.scrollLeft; // 同步（含使用者拖曳後的位置）
    if (queue.length) step(queue.shift());
  }
  if ("onscrollend" in window) {
    featuredList.addEventListener("scrollend", settle);
  } else {
    let t;
    featuredList.addEventListener("scroll", () => { clearTimeout(t); t = setTimeout(settle, 150); });
  }

  document.querySelectorAll("[data-scroll]").forEach(btn => {
    btn.addEventListener("click", () => step(Number(btn.dataset.scroll)));
  });
  }

  init();
})();
