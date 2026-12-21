/* 登入頁（login.html）：按「登入」或 LINE 登入 → 設為已登入・已面談，回首頁
   登入狀態沿用 js/header.js 的 localStorage 鍵 jb-auth（目前為前端模擬，未串接後端） */
(function () {
  const form = document.getElementById("login-form");
  if (!form) return;
  const pw = document.getElementById("login-password");
  const eye = document.getElementById("login-eye");

  function loginSuccess() {
    try { localStorage.setItem("jb-auth", "staff"); } catch (e) {}
    location.href = "index.html";
  }
  form.addEventListener("submit", e => { e.preventDefault(); loginSuccess(); });
  document.getElementById("login-line").addEventListener("click", loginSuccess);

  // 「尚未開放」提示條
  const toastEl = document.getElementById("toast");
  let toastTimer;
  function toast(title, msg) {
    toastEl.querySelector(".jb-toast__text").textContent = msg ? `${title}，${msg}` : title;
    toastEl.className = "jb-toast jb-toast--info";
    toastEl.hidden = false;
    void toastEl.offsetWidth;
    toastEl.classList.add("is-show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.remove("is-show");
      setTimeout(() => (toastEl.hidden = true), 250);
    }, 2500);
  }
  document.getElementById("login-forgot").addEventListener("click", () => toast("忘記密碼尚未開放", "請聯絡客服協助"));
  document.getElementById("login-signup").addEventListener("click", () => toast("註冊尚未開放", "敬請期待"));

  eye.addEventListener("click", () => {
    const show = pw.type === "password";
    pw.type = show ? "text" : "password";
    eye.setAttribute("aria-pressed", String(show));
    eye.setAttribute("aria-label", show ? "隱藏密碼" : "顯示密碼");
  });
})();
