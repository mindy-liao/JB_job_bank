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
    const phone = $i("f-phone"), email = $i("f-email"), idno = $i("f-idno");
    const yearSel = $i("f-year"), monthSel = $i("f-month"), daySel = $i("f-day");
    const data = { phone: "0987654321", email: "tete@jbjob.com.tw", y: 1987, m: 6, d: 10, gender: "男", idNumber: "A123456789" };
    // 身分證字號：英文字母＋1/2 開頭 9 碼；居留證號：新式（8/9 開頭）或舊式（第 2 碼 A–D）
    const ID_RE = /^[A-Z]([12]\d{8}|[89]\d{8}|[A-D]\d{8})$/;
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
    // 自動轉大寫、去空白
    idno.addEventListener("input", () => {
      const v = idno.value.toUpperCase().replace(/\s/g, "");
      if (v !== idno.value) idno.value = v;
      setErr("idno", "");
    });
    genders.forEach(r => r.addEventListener("change", () => setErr("gender", "")));

    function enter() {
      phone.value = data.phone;
      email.value = data.email;
      yearSel.value = String(data.y);
      monthSel.value = String(data.m);
      syncDays();
      daySel.value = String(data.d);
      genders.forEach(r => (r.checked = r.value === data.gender));
      idno.value = data.idNumber;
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
      const idv = idno.value.trim().toUpperCase();
      if (!idv) fail("idno", "請輸入身分證字號", idno);
      else if (!ID_RE.test(idv)) fail("idno", "請輸入正確的身分證字號或居留證號（英文字母＋9 碼數字）", idno);
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim())) fail("email", "請輸入正確的信箱格式", email);
      if (bad) { bad.focus(); return; }

      // TODO：串接後端儲存個人資料 API
      data.phone = phone.value.trim();
      data.email = email.value.trim();
      data.y = y; data.m = m; data.d = d;
      data.gender = gender;
      data.idNumber = idv;
      $i("v-phone").textContent = data.phone;
      $i("v-birth").textContent = `${y} 年 ${m} 月 ${d} 日`;
      $i("v-gender").textContent = data.gender;
      $i("v-idno").textContent = data.idNumber;
      $i("v-email").textContent = data.email;
      const top = document.querySelector(".profile__email");
      if (top) top.textContent = data.email;
      leave();
      toast("已儲存", "個人資料已更新", "success");
    });

    // 帶入目前登入帳號的資料（data/accounts.json）
    if (window.JBUser) JBUser.loadAccount().then(acc => {
      if (!acc) return;
      const [y, m, d] = String(acc.birthday || "").split("-").map(Number);
      Object.assign(data, { phone: acc.phone || "", email: acc.email || "", gender: acc.gender || "", idNumber: acc.idNumber || "" });
      if (y) Object.assign(data, { y, m, d });
      $i("v-phone").textContent = data.phone;
      $i("v-email").textContent = data.email;
      $i("v-gender").textContent = data.gender;
      $i("v-idno").textContent = data.idNumber || "未填寫";
      $i("v-birth").textContent = `${data.y} 年 ${data.m} 月 ${data.d} 日`;
      if (acc.resumeNo) document.querySelectorAll("#card-info .info-row__link").forEach(a => (a.textContent = acc.resumeNo));
    });
  }

  /* ───── 帳號管理：姓名、信箱、身分標籤、會員身分卡（依目前登入帳號）───── */
  const statusCard = document.getElementById("card-status");
  if (statusCard && window.JBUser) {
    const esc = t => String(t ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
    const ymd = iso => (iso ? String(iso).slice(0, 10).replace(/-/g, "/") : "");
    const md = iso => {
      const t = new Date(iso);
      return isNaN(t) ? "" : `${t.getMonth() + 1}/${t.getDate()} ${String(t.getHours()).padStart(2, "0")}:${String(t.getMinutes()).padStart(2, "0")}`;
    };
    const lineBtn = label => `<a class="btn-line-link step__action" href="${esc(JBUser.lineUrl)}" target="_blank" rel="noopener"><span class="btn-line-link__icon" aria-hidden="true"></span><span>${label}</span></a>`;
    const check = '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M3 8.5l3 3 7-7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

    // 一個步驟：state＝done 已完成／current 進行中／todo 未開始
    const step = (n, state, title, desc, extra = "") => `
      <li class="step is-${state}"${state === "current" ? ' aria-current="step"' : ""}>
        <span class="step__dot">${state === "done" ? check : n}</span>
        <div class="step__body">
          <p class="step__title">${title}<span class="step__state">${{ done: "已完成", current: "進行中", todo: "未開始" }[state]}</span></p>
          <p class="step__desc">${desc}</p>${extra}
        </div>
      </li>`;

    function renderStaff(acc) {
      const iv = acc.interview || {};
      return `<dl class="info-list">
        <div class="info-row"><dt>員工編號</dt><dd>${esc(acc.employeeId || "—")}</dd></div>
        <div class="info-row"><dt>面談通過</dt><dd>${esc(ymd(iv.passedAt))}${iv.branch ? "・" + esc(iv.branch) : ""}</dd></div>
        <div class="info-row"><dt>已開通功能</dt><dd>員工專區、我要報班</dd></div>
      </dl>`;
    }

    function renderSteps(st) {
      const { account: acc, progress: p, step: now } = st;
      const iv = acc.interview || {};
      const resumeDone = p.complete;
      const bar = `<div class="step__bar" role="progressbar" aria-label="履歷完成度" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${p.pct}"><span style="width:${p.pct}%"></span></div>`;
      const ivStep = {
        resume: ["todo", "履歷完成後，即可預約面談。", ""],
        interview: ["current", "請加 LINE 預約面談，由專人與你約定時間與地點。", lineBtn("加 LINE 預約面談")],
        scheduled: ["current", `已預約：${esc(md(iv.scheduledAt))}${iv.branch ? "・" + esc(iv.branch) : ""}，請準時出席並攜帶身分證件。`, lineBtn("更改面談時間")],
        failed: ["current", "很抱歉，這次面談未通過，如有疑問請聯絡客服。", lineBtn("聯絡客服")]
      }[now];
      return `<p class="card__sub">完成以下步驟，即可開通「員工專區」與「我要報班」。</p>
        <ol class="steps">
          ${step(1, "done", "註冊會員", `${esc(ymd(acc.registeredAt))} 完成註冊`)}
          ${step(2, resumeDone ? "done" : "current", "完成履歷",
            resumeDone ? "履歷六個區塊皆已填寫" : `目前完成度 ${p.pct}%（已完成 ${p.done}/${p.total} 個區塊）`,
            resumeDone ? "" : bar + '<a class="btn btn--yellow step__action" href="resume.html">前往填寫履歷</a>')}
          ${step(3, ivStep[0], "預約並完成面談", ivStep[1], ivStep[2])}
          ${step(4, "todo", "開通員工功能", "面談通過後，由專人為你開通員工專區與我要報班。")}
        </ol>`;
    }

    JBUser.loadStatus().then(st => {
      const acc = st.account;
      if (!acc) return;
      document.querySelectorAll(".profile__name").forEach(el => (el.textContent = acc.name));
      document.querySelectorAll(".profile__email").forEach(el => (el.textContent = acc.email));
      const badge = document.getElementById("role-badge");
      const staff = st.role === "staff";
      badge.textContent = staff ? "已面談員工" : st.step === "scheduled" ? "已預約面談" : "未面談";
      badge.className = "role-badge role-badge--" + (staff ? "staff" : "member");
      badge.hidden = false;
      document.getElementById("status-body").innerHTML = staff ? renderStaff(acc) : renderSteps(st);
      statusCard.hidden = false;
      if (location.hash === "#card-status") statusCard.scrollIntoView({ block: "start" });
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
