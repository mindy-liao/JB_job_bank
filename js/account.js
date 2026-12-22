/* 會員管理（帳號管理、變更密碼）行為
   - 未登入：導到 login.html
   - 尚未開放的項目：顯示提示條
   - 登出：回到登入前狀態，回首頁
   - 變更密碼：前端驗證（原密碼必填、新密碼至少 8 碼、確認一致），成功後提示並回帳號管理（尚未串接後端） */
(function () {
  const AUTH_KEY = "jb-auth";
  let auth = null;
  try { auth = localStorage.getItem(AUTH_KEY); } catch (e) {}

  if (document.body.hasAttribute("data-require-login") && auth !== "member" && auth !== "staff") {
    location.replace("login.html");
    return;
  }

  const toast = (title, msg, type) => window.showToast && window.showToast(title, msg, type);

  // 尚未開放（頁首載入後 showToast 才會存在，所以點擊時才呼叫）
  document.addEventListener("click", e => {
    const el = e.target.closest("[data-soon]");
    if (!el) return;
    e.preventDefault();
    toast((el.dataset.soon || "此功能") + "尚未開放", "敬請期待");
  });

  // 頁首下拉的登出：在會員管理頁登出後回首頁
  document.addEventListener("click", e => {
    if (e.target.closest("#hd-logout")) setTimeout(() => { location.href = "index.html"; }, 0);
  });

  // 登出
  const logout = document.getElementById("acct-logout");
  if (logout) {
    logout.addEventListener("click", () => {
      try { localStorage.setItem(AUTH_KEY, "guest"); } catch (e) {}
      location.href = "index.html";
    });
  }

  // 編輯姓名（彈出視窗）
  const nameModal = document.getElementById("name-modal");
  if (nameModal) {
    const opener = document.getElementById("profile-edit");
    const nameInput = document.getElementById("f-name");
    const nameForm = document.getElementById("name-form");
    const nameField = nameForm.querySelector('[data-field="name"]');
    const nameErr = nameField.querySelector(".field__error");
    const setNameErr = msg => {
      nameField.classList.toggle("is-error", !!msg);
      nameInput.setAttribute("aria-invalid", msg ? "true" : "false");
      nameErr.textContent = msg || "";
      nameErr.hidden = !msg;
    };
    const closeModal = () => {
      nameModal.hidden = true;
      document.body.style.overflow = "";
      opener.focus();
    };
    opener.addEventListener("click", () => {
      nameInput.value = document.querySelector(".profile__name").textContent.trim();
      setNameErr("");
      nameModal.hidden = false;
      document.body.style.overflow = "hidden";
      nameInput.focus();
      nameInput.select();
    });
    document.getElementById("name-cancel").addEventListener("click", closeModal);
    nameModal.addEventListener("click", e => { if (e.target === nameModal) closeModal(); });
    document.addEventListener("keydown", e => { if (e.key === "Escape" && !nameModal.hidden) closeModal(); });
    nameInput.addEventListener("input", () => setNameErr(""));
    nameForm.addEventListener("submit", e => {
      e.preventDefault();
      const v = nameInput.value.trim();
      if (!v) { setNameErr("請輸入姓名"); nameInput.focus(); return; }
      // TODO：串接後端儲存姓名 API
      document.querySelector(".profile__name").textContent = v;
      document.querySelectorAll(".hd-member__name").forEach(el => (el.textContent = v));
      closeModal();
      toast("已儲存", "姓名已更新", "success");
    });
  }

  // 基本資料：編輯 / 取消 / 儲存（尚未串接後端，只更新畫面上的資料）
  const infoForm = document.getElementById("info-form");
  if (infoForm) {
    const view = document.getElementById("info-view");
    const $i = id => document.getElementById(id);
    const phone = $i("f-phone"), email = $i("f-email");
    const yearSel = $i("f-year"), monthSel = $i("f-month"), daySel = $i("f-day");
    const data = { phone: "0987654321", email: "tete@jbjob.com.tw", y: 1987, m: 6, d: 10, gender: "男" };
    const genders = [...infoForm.querySelectorAll('input[name="gender"]')];
    const pad = n => String(n).padStart(2, "0");
    const thisYear = new Date().getFullYear();

    const fill = (sel, from, to, desc) => {
      const items = [];
      for (let n = from; n <= to; n++) items.push(n);
      if (desc) items.reverse();
      sel.innerHTML = items.map(n => `<option value="${n}">${sel === yearSel ? n : pad(n)}</option>`).join("");
    };
    fill(yearSel, 1930, thisYear, true);
    fill(monthSel, 1, 12);
    const daysIn = (y, m) => new Date(y, m, 0).getDate();
    function syncDays() {
      const keep = Number(daySel.value) || 1;
      fill(daySel, 1, daysIn(Number(yearSel.value), Number(monthSel.value)));
      daySel.value = String(Math.min(keep, daysIn(Number(yearSel.value), Number(monthSel.value))));
    }
    yearSel.addEventListener("change", syncDays);
    monthSel.addEventListener("change", syncDays);

    const rows = {};
    infoForm.querySelectorAll("[data-field]").forEach(r => (rows[r.dataset.field] = r));
    const setErr = (key, msg) => {
      const r = rows[key], out = r.querySelector(".field__error");
      r.classList.toggle("is-error", !!msg);
      out.textContent = msg || "";
      out.hidden = !msg;
    };
    const clearErrs = () => Object.keys(rows).forEach(k => setErr(k, ""));
    phone.addEventListener("input", () => setErr("phone", ""));
    email.addEventListener("input", () => setErr("email", ""));
    genders.forEach(r => r.addEventListener("change", () => setErr("gender", "")));

    function enter() {
      phone.value = data.phone;
      email.value = data.email;
      yearSel.value = String(data.y);
      monthSel.value = String(data.m);
      syncDays();
      daySel.value = String(data.d);
      genders.forEach(r => (r.checked = r.value === data.gender));
      clearErrs();
      view.hidden = true;
      infoForm.hidden = false;
      phone.focus();
    }
    function leave() {
      infoForm.hidden = true;
      view.hidden = false;
    }
    $i("btn-edit").addEventListener("click", enter);
    $i("btn-cancel").addEventListener("click", leave);

    infoForm.addEventListener("submit", e => {
      e.preventDefault();
      let bad = null;
      const fail = (key, msg, el) => { setErr(key, msg); if (!bad) bad = el; };
      clearErrs();
      if (!/^09\d{8}$/.test(phone.value.trim())) fail("phone", "請輸入正確的手機號碼（09 開頭共 10 碼）", phone);
      const y = Number(yearSel.value), m = Number(monthSel.value), d = Number(daySel.value);
      if (new Date(y, m - 1, d) > new Date()) fail("birth", "生日不可晚於今天", yearSel);
      const gender = (genders.find(r => r.checked) || {}).value;
      if (!gender) fail("gender", "請選擇性別", genders[0]);
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim())) fail("email", "請輸入正確的信箱格式", email);
      if (bad) { bad.focus(); return; }

      // TODO：串接後端儲存個人資料 API
      data.phone = phone.value.trim();
      data.email = email.value.trim();
      data.y = y; data.m = m; data.d = d;
      data.gender = gender;
      $i("v-phone").textContent = data.phone;
      $i("v-birth").textContent = `${y} 年 ${m} 月 ${d} 日`;
      $i("v-gender").textContent = data.gender;
      $i("v-email").textContent = data.email;
      const top = document.querySelector(".profile__email");
      if (top) top.textContent = data.email;
      leave();
      toast("已儲存", "個人資料已更新", "success");
    });
  }

  // 變更密碼
  const form = document.getElementById("pw-form");
  if (!form) return;
  const $ = id => document.getElementById(id);
  const fields = {
    old: { input: $("pw-old"), wrap: form.querySelector('[data-field="old"]') },
    new: { input: $("pw-new"), wrap: form.querySelector('[data-field="new"]') },
    confirm: { input: $("pw-confirm"), wrap: form.querySelector('[data-field="confirm"]') }
  };

  function setError(key, msg) {
    const f = fields[key];
    const out = f.wrap.querySelector(".field__error");
    f.wrap.classList.toggle("is-error", !!msg);
    f.input.setAttribute("aria-invalid", msg ? "true" : "false");
    out.textContent = msg || "";
    out.hidden = !msg;
  }
  Object.keys(fields).forEach(k =>
    fields[k].input.addEventListener("input", () => setError(k, ""))
  );

  // 密碼強度提示：開始輸入新密碼才出現，清空後隱藏
  const hint = $("pw-hint");
  fields.new.input.addEventListener("input", () => {
    hint.hidden = fields.new.input.value.length === 0;
  });

  form.addEventListener("submit", e => {
    e.preventDefault();
    const oldPw = fields.old.input.value;
    const newPw = fields.new.input.value;
    const confirmPw = fields.confirm.input.value;
    let firstBad = null;
    const check = (key, msg) => {
      setError(key, msg);
      if (msg && !firstBad) firstBad = fields[key].input;
    };

    check("old", oldPw ? "" : "請輸入原密碼");
    check("new", !newPw ? "請輸入新密碼" : newPw.length < 8 ? "新密碼至少要有 8 個字元" : newPw === oldPw ? "新密碼不可與原密碼相同" : "");
    check("confirm", !confirmPw ? "請再次輸入新密碼" : confirmPw !== newPw ? "兩次輸入的新密碼不一致" : "");

    if (firstBad) { firstBad.focus(); return; }

    // TODO：串接後端變更密碼 API
    toast("密碼已變更", "下次請使用新密碼登入", "success");
    setTimeout(() => { location.href = "account.html"; }, 1200);
  });
})();
