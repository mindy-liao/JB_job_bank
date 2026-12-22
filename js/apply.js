/* 應徵職缺：點「我要應徵／再次應徵」（任何有 data-apply="職缺編號" data-title="職缺名稱" 的按鈕）
   → 跳出彈出視窗撰寫自我推薦信 → 送出
   - 未登入：提示條提醒先登入（含「登入」按鈕）
   - 自我推薦信：下拉選「系統預設」或「自訂推薦信」，可修改內容（上限 2000 字）
     ・儲存此次修改：把修改寫回目前選的自訂推薦信（系統預設不能改）
     ・新增自我推薦信：另存成一封新的自訂推薦信（最多 5 封）
     自訂推薦信暫存在 localStorage「jb-letters」[{ name, text }]，之後改接後端 API
   - 送出後寫入應徵紀錄（window.appliedJobs.add），並發出 jb:applied 事件讓頁面更新
   樣式在 css/apply.css（由 layout.css 引入），視窗外框沿用 components.css 的 .jb-modal */
(function () {
  const LETTER_KEY = "jb-letters";
  const MAX_LEN = 2000;
  const MAX_LETTERS = 5;
  const DEFAULT_LETTERS = [
    { name: "自訂推薦信1", text: "您好，我有兩年倉儲物流經驗，熟悉理貨、包裝與出貨流程，做事細心負責，希望能有機會為貴公司服務，謝謝！" },
    { name: "自訂推薦信2", text: "您好，我可以配合輪班與假日出勤，學習能力強，願意從基層做起，期待能有面試的機會，謝謝！" },
    { name: "自訂推薦信3", text: "您好，我持有堆高機操作證照，曾在工廠擔任作業員，能快速上手現場工作，希望能加入貴公司，謝謝！" }
  ];
  const SYSTEM = -1; // 下拉選單中「系統預設」的索引

  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };
  const readLetters = () => {
    try {
      const v = JSON.parse(store.get(LETTER_KEY));
      return Array.isArray(v) ? v : DEFAULT_LETTERS.map(l => ({ ...l }));
    } catch (e) {
      return DEFAULT_LETTERS.map(l => ({ ...l }));
    }
  };
  const writeLetters = list => store.set(LETTER_KEY, JSON.stringify(list));

  // 系統預設推薦信帶入目前帳號的履歷姓名（js/user.js；讀不到就用帳號姓名，再沒有就不帶名字）
  let userName = "";
  const nameReady = (window.JBUser ? JBUser.loadResume() : Promise.resolve(null))
    .then(d => { userName = (d && d.profile && d.profile.name) || (window.JBUser && JBUser.current() || {}).name || ""; })
    .catch(() => {});
  const systemText = () =>
    `您好，${userName ? `我叫${userName}，` : ""}近日得知貴公司在徵人，希望能有參加面試的機會，謝謝！`;

  /* ── 視窗（第一次點應徵時才建立）── */
  let dlg, els, letters, current, jobId;
  function build() {
    dlg = document.createElement("dialog");
    dlg.className = "jb-modal ap-modal";
    dlg.id = "apply-modal";
    dlg.setAttribute("aria-labelledby", "ap-title");
    dlg.innerHTML = `
      <form class="jb-modal__box" novalidate>
        <header class="jb-modal__head">
          <h2 class="jb-modal__title" id="ap-title">應徵職缺</h2>
          <button class="jb-modal__close" type="button" data-ap-close aria-label="關閉視窗"><img src="assets/icons/resume/modal-close-gray.svg" alt="" width="20" height="20" /></button>
        </header>
        <div class="jb-modal__body">
          <p class="ap-job">應徵職缺<b class="ap-job__title"></b></p>
          <div class="ap-field">
            <span class="ap-label" id="ap-letter-label">自我推薦信</span>
            <div class="ap-select">
              <button class="ap-select__btn" type="button" aria-haspopup="listbox" aria-expanded="false" aria-labelledby="ap-letter-label ap-letter-val">
                <span class="ap-select__val" id="ap-letter-val"></span>
              </button>
              <ul class="ap-select__menu" role="listbox" aria-labelledby="ap-letter-label" hidden></ul>
            </div>
            <div class="ap-text">
              <textarea class="ap-text__input" maxlength="${MAX_LEN}" aria-labelledby="ap-letter-label" aria-describedby="ap-count ap-error"></textarea>
              <span class="ap-text__count" id="ap-count" aria-live="polite"></span>
            </div>
            <p class="ap-error" id="ap-error" hidden>請填寫自我推薦信</p>
            <div class="ap-opts">
              <label class="jb-check"><input type="checkbox" data-ap-save /><span>儲存此次修改</span></label>
              <label class="jb-check"><input type="checkbox" data-ap-add /><span>新增自我推薦信</span></label>
            </div>
            <p class="ap-hint" data-ap-hint hidden></p>
          </div>
        </div>
        <footer class="jb-modal__foot">
          <button class="jb-btn jb-btn--outline" type="button" data-ap-close>取消</button>
          <button class="jb-btn jb-btn--primary" type="submit">送出應徵</button>
        </footer>
      </form>`;
    document.body.appendChild(dlg);

    els = {
      form: dlg.querySelector("form"),
      job: dlg.querySelector(".ap-job__title"),
      select: dlg.querySelector(".ap-select"),
      btn: dlg.querySelector(".ap-select__btn"),
      val: dlg.querySelector(".ap-select__val"),
      menu: dlg.querySelector(".ap-select__menu"),
      text: dlg.querySelector(".ap-text__input"),
      count: dlg.querySelector(".ap-text__count"),
      error: dlg.querySelector(".ap-error"),
      save: dlg.querySelector("[data-ap-save]"),
      add: dlg.querySelector("[data-ap-add]"),
      hint: dlg.querySelector("[data-ap-hint]")
    };

    dlg.querySelectorAll("[data-ap-close]").forEach(b => b.addEventListener("click", () => dlg.close()));
    dlg.addEventListener("click", e => { if (e.target === dlg) dlg.close(); }); // 點背景關閉
    // Esc：下拉選單開著時只收起選單
    dlg.addEventListener("cancel", e => {
      if (isOpen()) { e.preventDefault(); toggleMenu(false); els.btn.focus(); }
    });

    // 下拉選單
    els.btn.addEventListener("click", () => toggleMenu(!isOpen()));
    els.btn.addEventListener("keydown", e => {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); toggleMenu(true); }
    });
    els.menu.addEventListener("click", e => {
      const li = e.target.closest("[role=option]");
      if (li) choose(Number(li.dataset.i));
    });
    els.menu.addEventListener("keydown", e => {
      const opts = [...els.menu.querySelectorAll("[role=option]")];
      const i = opts.indexOf(document.activeElement);
      if (e.key === "ArrowDown") { e.preventDefault(); opts[Math.min(i + 1, opts.length - 1)].focus(); }
      else if (e.key === "ArrowUp") { e.preventDefault(); opts[Math.max(i - 1, 0)].focus(); }
      else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); if (i >= 0) choose(Number(opts[i].dataset.i)); }
      else if (e.key === "Tab") toggleMenu(false);
    });
    dlg.addEventListener("click", e => { if (isOpen() && !els.select.contains(e.target)) toggleMenu(false); });

    // 內容與字數
    els.text.addEventListener("input", () => { updateCount(); if (els.text.value.trim()) setError(false); });

    // 兩個勾選擇一
    els.save.addEventListener("change", () => { if (els.save.checked) els.add.checked = false; });
    els.add.addEventListener("change", () => { if (els.add.checked) els.save.checked = false; });

    els.form.addEventListener("submit", submit);
  }

  const isOpen = () => !els.menu.hidden;
  function toggleMenu(open) {
    els.menu.hidden = !open;
    els.select.classList.toggle("is-open", open);
    els.btn.setAttribute("aria-expanded", String(open));
    if (open) (els.menu.querySelector("[aria-selected=true]") || els.menu.firstElementChild).focus();
  }

  function renderMenu() {
    const items = [{ i: SYSTEM, name: "系統預設" }, ...letters.map((l, i) => ({ i, name: l.name }))];
    els.menu.innerHTML = "";
    items.forEach(it => {
      const li = document.createElement("li");
      li.setAttribute("role", "option");
      li.tabIndex = -1;
      li.dataset.i = it.i;
      li.textContent = it.name;
      li.setAttribute("aria-selected", String(it.i === current));
      els.menu.appendChild(li);
    });
  }

  // 選擇推薦信：帶入內容，並依選擇更新勾選項
  function choose(i) {
    current = i;
    els.val.textContent = i === SYSTEM ? "系統預設" : letters[i].name;
    els.text.value = i === SYSTEM ? systemText() : letters[i].text;
    els.select.classList.toggle("is-system", i === SYSTEM);
    renderMenu();
    toggleMenu(false);
    els.btn.focus();
    updateCount();
    setError(false);
    syncOpts();
  }

  function syncOpts() {
    els.save.disabled = current === SYSTEM;
    if (els.save.disabled) els.save.checked = false;
    const full = letters.length >= MAX_LETTERS;
    els.add.disabled = full;
    if (full) els.add.checked = false;
    els.hint.hidden = !full;
    els.hint.textContent = full ? `自訂推薦信最多 ${MAX_LETTERS} 封，可選擇一封後勾選「儲存此次修改」覆蓋內容` : "";
  }

  function updateCount() {
    els.count.textContent = `${els.text.value.length}/${MAX_LEN}`;
  }
  function setError(on) {
    els.error.hidden = !on;
    els.text.closest(".ap-text").classList.toggle("is-error", on);
    els.text.setAttribute("aria-invalid", String(on));
  }

  async function open(id, title) {
    if (!dlg) build();
    await nameReady;
    jobId = Number(id);
    letters = readLetters();
    els.job.textContent = title || "";
    els.save.checked = false;
    els.add.checked = false;
    choose(SYSTEM);
    dlg.showModal();
    els.text.focus();
    els.text.setSelectionRange(0, 0);
    els.text.scrollTop = 0;
  }

  function submit(e) {
    e.preventDefault();
    const text = els.text.value.trim();
    if (!text) {
      setError(true);
      els.text.focus();
      return;
    }
    let note = "";
    if (els.save.checked && current !== SYSTEM) {
      letters[current].text = text;
      writeLetters(letters);
      note = `已更新「${letters[current].name}」`;
    } else if (els.add.checked && letters.length < MAX_LETTERS) {
      // 名稱取目前沒用到的最小號碼
      let n = 1;
      while (letters.some(l => l.name === `自訂推薦信${n}`)) n++;
      letters.push({ name: `自訂推薦信${n}`, text });
      writeLetters(letters);
      note = `已新增「自訂推薦信${n}」`;
    }
    window.appliedJobs?.add(jobId);
    dlg.close();
    document.dispatchEvent(new CustomEvent("jb:applied", { detail: { id: jobId, letter: text } }));
    const onApplied = /applied\.html$/.test(location.pathname);
    window.showToast?.("應徵成功", note || "可至應徵紀錄查看", "success",
      onApplied ? {} : { action: { label: "查看", onClick: () => { location.href = "applied.html"; } } });
  }

  // 點「我要應徵／再次應徵」
  document.addEventListener("click", e => {
    const btn = e.target.closest("[data-apply]");
    if (!btn) return;
    e.preventDefault();
    if ((store.get("jb-auth") || "guest") === "guest") {
      window.showToast?.("請先登入", "登入後即可應徵職缺", "warning",
        { action: { label: "登入", onClick: () => { location.href = "login.html"; } } });
      return;
    }
    if (!window.HTMLDialogElement) return;
    open(btn.dataset.apply, btn.dataset.title);
  });
})();
