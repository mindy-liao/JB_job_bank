/* 首頁 banner：輪播圖與宣導橫幅，內容來自 data/banners.json（欄位說明見 data/README-banners.md）
   輪播：自動播放、箭頭、輪播點、拖曳 / 手機滑動 */
(function () {
  const root = document.getElementById("carousel");
  const track = root.querySelector(".carousel-track");
  const dotsWrap = root.querySelector(".carousel-dots");
  const noticeEl = document.querySelector(".banner");
  const INTERVAL = 4000;

  const esc = t => String(t ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  // 只接受 http(s) 網址或站內相對路徑，避免 javascript: 之類的連結
  const safeLink = url => (url && !/^\s*[a-z][a-z0-9+.-]*:/i.test(url)) || /^https?:\/\//i.test(url || "") ? url : null;

  // 今天（本地時間 YYYY-MM-DD），用來判斷上下架日期
  const today = (() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  })();
  const isLive = b =>
    b && b.image && b.enabled !== false && (!b.startAt || b.startAt <= today) && (!b.endAt || today <= b.endAt);

  async function load() {
    try {
      const res = await fetch("data/banners.json");
      if (!res.ok) throw new Error(res.status);
      return await res.json();
    } catch (err) {
      console.warn("無法讀取 data/banners.json，改用備用資料（請用本機伺服器開啟，例如 VS Code Live Server）", err);
      return typeof fallbackBanners !== "undefined" ? fallbackBanners : { carousel: [] };
    }
  }

  function slideHTML(b) {
    const link = safeLink(b.link);
    const style = b.focus ? ` style="object-position:${esc(b.focus)}"` : "";
    const img = `<img src="${esc(b.image)}" alt="${esc(b.alt)}"${style} />`;
    if (!link) return `<div class="slide"><div class="slide-card">${img}</div></div>`;
    const blank = b.newTab ? ` target="_blank" rel="noopener" aria-label="${esc(b.alt)}（另開新視窗）"` : "";
    return `<div class="slide"><a class="slide-card slide-link" href="${esc(link)}"${blank}>${img}</a></div>`;
  }

  function renderNotice(n) {
    if (!noticeEl) return;
    if (!n || !(n.mobile || n.tablet || n.desktop)) { noticeEl.hidden = true; return; }
    const pic = `<picture>
      ${n.desktop ? `<source media="(min-width: 1200px)" srcset="${esc(n.desktop)}" />` : ""}
      ${n.tablet ? `<source media="(min-width: 768px)" srcset="${esc(n.tablet)}" />` : ""}
      <img src="${esc(n.mobile || n.tablet || n.desktop)}" alt="${esc(n.alt)}" />
    </picture>`;
    const link = safeLink(n.link);
    noticeEl.innerHTML = link
      ? `<a class="banner__link" href="${esc(link)}"${n.newTab ? ' target="_blank" rel="noopener"' : ""}>${pic}</a>`
      : pic;
  }

  function setup(items) {
    const total = items.length;
    if (total === 0) { root.hidden = true; return; }

    track.innerHTML = items.map(slideHTML).join("");
    dotsWrap.innerHTML = items
      .map((_, i) => `<button class="dot" type="button" aria-label="第 ${i + 1} 張"></button>`)
      .join("");
    const slides = [...track.querySelectorAll(".slide")];
    const dots = [...dotsWrap.querySelectorAll(".dot")];
    const single = total === 1;
    root.classList.toggle("is-single", single); // 只有一張：不顯示箭頭、圓點，也不自動播放

    let current = 0;
    let timer = null;

    // 依與目前張數的距離決定位置（張數不限）：0 正中、1 右、最後一張 左，其餘藏在兩側
    const posOf = d => (d === 0 ? "center" : d === 1 ? "right" : d === total - 1 ? "left" : d <= total / 2 ? "far-right" : "far-left");

    function render() {
      slides.forEach((slide, i) => {
        slide.dataset.pos = posOf((i - current + total) % total);
        // 只有正中間那張的連結可用鍵盤聚焦
        slide.querySelectorAll("a").forEach(a => (a.tabIndex = i === current ? 0 : -1));
      });
      dots.forEach((dot, i) => dot.classList.toggle("is-active", i === current));
    }

    function go(index) {
      current = (index + total) % total;
      render();
    }

    function start() {
      stop();
      if (!single) timer = setInterval(() => go(current + 1), INTERVAL);
    }
    function stop() { clearInterval(timer); }

    root.querySelector(".arrow-prev").addEventListener("click", () => { go(current - 1); start(); });
    root.querySelector(".arrow-next").addEventListener("click", () => { go(current + 1); start(); });
    dots.forEach((dot, i) => dot.addEventListener("click", () => { go(i); start(); }));

    // 滑鼠移入暫停
    root.addEventListener("mouseenter", stop);
    root.addEventListener("mouseleave", start);

    // 拖曳 / 滑動（滑鼠與觸控共用）
    let startX = 0;
    let dragging = false;
    let downSlide = null; // 按下時所在的投影片（判斷是「點擊」還是「拖曳」）
    track.addEventListener("pointerdown", e => {
      dragging = true;
      startX = e.clientX;
      downSlide = e.target.closest(".slide");
      track.classList.add("is-dragging");
      track.setPointerCapture(e.pointerId);
      stop();
    });
    const endDrag = e => {
      if (!dragging) return;
      dragging = false;
      track.classList.remove("is-dragging");
      const diff = e.clientX - startX;
      if (Math.abs(diff) > 40 && !single) go(current + (diff < 0 ? 1 : -1));
      else if (Math.abs(diff) < 6 && downSlide && e.type === "pointerup") {
        // 點擊（沒有拖曳）：正中間的圖有連結就開啟；點兩側的圖則切到那一張
        const i = slides.indexOf(downSlide);
        const link = downSlide.querySelector("a[href]");
        if (i === current && link) {
          if (link.target === "_blank") window.open(link.href, "_blank", "noopener");
          else location.href = link.href;
        }
        else if (i !== current && i >= 0) go(i);
      }
      downSlide = null;
      start();
    };
    // 滑鼠／觸控的點擊交給上面處理（避免拖曳時誤開連結）；鍵盤 Enter（detail 為 0）照常開啟連結
    track.addEventListener("click", e => {
      if (e.detail > 0 && e.target.closest("a")) e.preventDefault();
    });
    track.addEventListener("pointerup", endDrag);
    track.addEventListener("pointercancel", endDrag);
    track.addEventListener("dragstart", e => e.preventDefault());

    // 分頁隱藏時暫停
    document.addEventListener("visibilitychange", () => (document.hidden ? stop() : start()));

    render();
    start();

    // 載入時整組輪播圖 pulse 一次
    track.classList.add("animate__animated", "animate__pulse");
    track.addEventListener("animationend", () => track.classList.remove("animate__animated", "animate__pulse"), { once: true });
  }

  load().then(data => {
    setup((data.carousel || []).filter(isLive));
    renderNotice(data.notice);
  });
})();
