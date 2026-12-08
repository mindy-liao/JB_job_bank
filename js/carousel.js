/* 輪播：自動播放、箭頭、輪播點、手機滑動 */
(function () {
  const root = document.getElementById("carousel");
  const slides = [...root.querySelectorAll(".slide")];
  const dots = [...root.querySelectorAll(".dot")];
  const total = slides.length;
  const INTERVAL = 4000;
  let current = 0;
  let timer = null;

  // 依與目前張數的距離決定位置
  const positions = ["center", "right", "far-right", "far-left", "left"];

  function render() {
    slides.forEach((slide, i) => {
      slide.dataset.pos = positions[(i - current + total) % total];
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
  track.addEventListener("pointerdown", e => {
    dragging = true;
    startX = e.clientX;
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
    start();
  };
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
