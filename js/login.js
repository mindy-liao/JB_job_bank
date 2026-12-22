/* 登入頁（login.html）：用 data/accounts.json 的示範帳號登入（js/user.js），成功回首頁
   - 帳號可用手機號碼或電子郵件；帳號或密碼錯誤時顯示錯誤訊息
   - 身分依帳號的面談狀態：已面談＝staff，未面談＝member（目前為前端模擬，未串接後端）
   - LINE 登入：尚未串接，先以已面談示範帳號登入 */
(function () {
  const form = document.getElementById("login-form");
  if (!form) return;
  const acct = document.getElementById("login-account");
  const pw = document.getElementById("login-password");
  const eye = document.getElementById("login-eye");
  const errEl = document.getElementById("login-error");

  function setError(msg, el) {
    errEl.textContent = msg || "";
    errEl.hidden = !msg;
    [acct, pw].forEach(i => {
      const bad = !!msg && (!el || i === el);
      i.closest(".login-input").classList.toggle("is-error", bad);
      i.setAttribute("aria-invalid", String(bad));
    });
    if (el) el.focus();
  }
  [acct, pw].forEach(i => i.addEventListener("input", () => setError("")));

  const goHome = () => (location.href = "index.html");
  form.addEventListener("submit", e => {
    e.preventDefault();
    if (!acct.value.trim()) return setError("請輸入手機號碼或電子郵件", acct);
    if (!pw.value) return setError("請輸入密碼", pw);
    window.JBUser.findByLogin(acct.value, pw.value).then(acc => {
      if (!acc) return setError("帳號或密碼錯誤，請重新輸入");
      window.JBUser.login(acc);
      goHome();
    });
  });
  document.getElementById("login-line").addEventListener("click", () => {
    window.JBUser.loginDemo("staff").then(goHome);
  });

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
