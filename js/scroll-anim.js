/* 捲動特效：只有「往下捲」進入畫面時才播放（animate.css v4 + IntersectionObserver）
   往上捲時不播放也不重置，元素維持顯示
   data-anim="動畫名稱"      要播放的動畫（例 fadeInUp）
   data-anim-once            只播放一次（離開畫面也不重置）
   data-anim-icon="動畫名稱"  標題出現後，裡面的圖示再播放這個動畫（例 headShake）
   其餘元素在移到畫面下方後會重置，再往下捲到時重播；同批進入的元素會依序延遲出現 */
(function () {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const targets = [...document.querySelectorAll("[data-anim]")];
  window.scrollAnim = { observe() {} }; // 供動態產生的元素（職缺卡片）登記
  if (reduce || !("IntersectionObserver" in window)) return; // 不播放動畫，內容維持顯示

  const STAGGER = 0.12; // 同批元素的間隔（秒）
  document.documentElement.classList.add("anim-ready"); // 啟用「進場前隱藏」

  // 記錄捲動方向（往下捲才播放）
  let lastY = window.scrollY;
  let scrollingDown = true;
  window.addEventListener("scroll", () => {
    const y = window.scrollY;
    if (y !== lastY) scrollingDown = y > lastY;
    lastY = y;
  }, { passive: true });

  // 元素是否在畫面下方（還沒捲到）
  const isBelow = el => el.getBoundingClientRect().top > window.innerHeight;

  const icon = el => (el.dataset.animIcon ? el.querySelector("img") : null);

  function play(el, delay) {
    el._done = false;
    el.style.animationDelay = delay + "s";
    el.classList.add("is-in", "animate__animated", "animate__" + el.dataset.anim);
  }
  // 往上捲進來的元素：直接顯示，不播動畫
  function showSilently(el) {
    el._done = true;
    el.classList.add("is-in");
  }
  function reset(el) {
    el.classList.remove("is-in", "animate__animated", "animate__" + el.dataset.anim);
    el.style.animationDelay = "";
    el._done = false;
    const ic = icon(el);
    if (ic) ic.classList.remove("animate__animated", "animate__" + el.dataset.animIcon);
  }

  // 動畫播完：標題圖示接著晃動；若此時已離開畫面就重置
  // （播放中元素會位移，不能用位置判斷離開，所以等播完再處理）
  function bindEnd(el) {
    el.addEventListener("animationend", e => {
      if (e.target !== el) return;
      el._done = true;
      const ic = icon(el);
      if (ic) ic.classList.add("animate__animated", "animate__" + el.dataset.animIcon);
      if (!el._visible && el.dataset.animOnce === undefined && isBelow(el)) reset(el);
    });
  }

  const io = new IntersectionObserver(entries => {
    entries.forEach(e => (e.target._visible = e.isIntersecting));
    // 進入畫面：依 DOM 順序排隊播放
    entries
      .filter(e => e.isIntersecting && !e.target.classList.contains("is-in"))
      .sort((a, b) => (a.target.compareDocumentPosition(b.target) & 4 ? -1 : 1))
      .forEach((e, i) => (scrollingDown ? play(e.target, i * STAGGER) : showSilently(e.target)));
    // 移到畫面下方：播完的元素才重置，下次往下捲到可再播放（上方的維持顯示）
    entries
      .filter(e => !e.isIntersecting && e.target._done && e.target.dataset.animOnce === undefined && isBelow(e.target))
      .forEach(e => reset(e.target));
  }, { threshold: 0.15, rootMargin: "0px 0px -5% 0px" });

  const observe = list => [...list].forEach(el => { bindEnd(el); io.observe(el); });
  window.scrollAnim = { observe };
  observe(targets);
})();
