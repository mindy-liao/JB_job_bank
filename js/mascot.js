/* 吉祥物：進站先播一次「往上指」，每次播完等 5 秒再重播；hover 也會播（播放中不重複觸發） */
(function () {
  const mascot = document.querySelector(".mascot");
  if (!mascot) return;
  const canvas = mascot.querySelector(".mascot-anim");
  const ctx = canvas.getContext("2d");
  const COLS = 12, FRAMES = 120, FPS = 30;
  const REPLAY = 5000; // 播完到下一次播放的間隔（毫秒）
  let timer = null;
  const FW = canvas.width, FH = canvas.height; // 單格尺寸
  let sheet = null; // 解碼完成的精靈圖
  let playing = false;
  let shown = -1;

  // 用 canvas 畫格：圖先完整解碼，換格時不會閃爍
  function showFrame(i) {
    if (!sheet || i === shown) return;
    shown = i;
    ctx.clearRect(0, 0, FW, FH);
    ctx.drawImage(sheet, (i % COLS) * FW, Math.floor(i / COLS) * FH, FW, FH, 0, 0, FW, FH);
  }

  function play() {
    if (playing || !sheet) return;
    playing = true;
    clearTimeout(timer);
    let t0 = null;
    (function tick(now) {
      if (t0 === null) t0 = now; // 以第一個 rAF 時間為起點（避免出現負的格數而畫出空白）
      const i = Math.max(0, Math.floor(((now - t0) / 1000) * FPS));
      if (i >= FRAMES) {
        showFrame(0); // 播完回到暫停的第 1 格
        playing = false;
        timer = setTimeout(play, REPLAY); // 播完後 5 秒再播
        return;
      }
      showFrame(i);
      requestAnimationFrame(tick);
    })(performance.now());
  }

  const img = new Image();
  img.src = "assets/images/brand/mascot-point.webp";
  img.decode().then(() => {
    sheet = img;
    showFrame(0);
    play(); // 進站先播一次
  }).catch(() => {});

  mascot.addEventListener("mouseenter", play);
})();
