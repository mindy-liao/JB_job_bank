/* 輪播：自動播放、箭頭、輪播點、手機滑動 */
(function () {
  const root = document.getElementById("carousel");
  const slides = [...root.querySelectorAll(".slide")];
  const dots = [...root.querySelectorAll(".dot")];
  const total = slides.length;
  const INTERVAL = 4000;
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
    timer = setInterval(() => go(current + 1), INTERVAL);
  }
  function stop() { clearInterval(timer); }

  root.querySelector(".arrow-prev").addEventListener("click", () => { go(current - 1); start(); });
  root.querySelector(".arrow-next").addEventListener("click", () => { go(current + 1); start(); });
  dots.forEach((dot, i) => dot.addEventListener("click", () => { go(i); start(); }));

  // 滑鼠移入暫停
  root.addEventListener("mouseenter", stop);
  root.addEventListener("mouseleave", start);

  // 拖曳 / 滑動（滑鼠與觸控共用）
  const track = root.querySelector(".carousel-track");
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
    if (Math.abs(diff) > 40) go(current + (diff < 0 ? 1 : -1));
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
})();
