/* 搜尋下拉選單：桌機/平板為浮動選單，手機為底部彈出
   選項來自 js/options.js（data/options.json），讀完後才產生選單；完成後 window.dropdownReady 會 resolve */
window.dropdownReady = (window.searchOptionsReady || Promise.resolve()).then(function () {
  const overlay = document.querySelector(".select-overlay");
  const selects = [...document.querySelectorAll("[data-select]")];
  let openSel = null;

  selects.forEach(sel => {
    const key = sel.dataset.select;
    const trigger = sel.querySelector(".select-trigger");
    const value = sel.querySelector(".select-value");
    const input = sel.querySelector("input[type=hidden]");
    const menu = sel.querySelector(".select-menu");
    // data-multiple：多選（選項前有勾選框，點選不關閉選單；第一項「全部…」代表不限）
    const multi = sel.hasAttribute("data-multiple");
    const allText = searchOptions[key][0];
    const picked = new Set();
    if (multi) menu.setAttribute("aria-multiselectable", "true");

    // 手機底部彈出的標題
    const title = document.createElement("li");
    title.className = "select-title";
    title.textContent = sel.dataset.title;
    title.setAttribute("aria-hidden", "true");
    menu.append(title);

    // 產生選項
    searchOptions[key].forEach((text, i) => {
      const li = document.createElement("li");
      li.className = "select-option";
      li.setAttribute("role", "option");
      li.tabIndex = -1;
      li.textContent = text;
      if (i === 0) li.setAttribute("aria-selected", "true");
      li.addEventListener("click", () => (multi ? toggle(text) : choose(text, li)));
      li.addEventListener("keydown", e => {
        const opts = [...menu.querySelectorAll(".select-option")];
        const idx = opts.indexOf(li);
        if (e.key === "ArrowDown") { e.preventDefault(); (opts[idx + 1] || opts[0]).focus(); }
        if (e.key === "ArrowUp") { e.preventDefault(); (opts[idx - 1] || opts[opts.length - 1]).focus(); }
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); multi ? toggle(text) : choose(text, li); }
      });
      menu.append(li);
    });

    // 多選：點「全部…」清空；點其他項目切換勾選；都沒勾就視為「全部」
    function toggle(text) {
      if (text === null) {
        // 只重畫（setValues 用）
      } else if (text === allText) picked.clear();
      else if (picked.has(text)) picked.delete(text);
      else picked.add(text);
      const list = [...picked];
      value.textContent = list.length === 0 ? allText : list.length === 1 ? list[0] : `${list[0]} +${list.length - 1}`;
      input.value = list.length ? list.join(",") : allText;
      menu.querySelectorAll(".select-option").forEach(o => {
        const on = o.textContent === allText ? list.length === 0 : picked.has(o.textContent);
        o.setAttribute("aria-selected", String(on));
      });
    }

    function choose(text, li) {
      value.textContent = text;
      input.value = text;
      menu.querySelectorAll(".select-option").forEach(o => o.removeAttribute("aria-selected"));
      li.setAttribute("aria-selected", "true");
      close();
      trigger.focus();
    }

    trigger.addEventListener("click", () => (openSel === sel ? close() : open(sel)));

    // 由程式帶入選取值（例如從首頁搜尋帶到找工作頁）；不在選項內的值會略過
    sel.setValues = list => {
      const valid = list.filter(t => t !== allText && searchOptions[key].includes(t));
      const opts = [...menu.querySelectorAll(".select-option")];
      if (multi) {
        picked.clear();
        valid.forEach(t => picked.add(t));
        toggle(null); // 只重畫顯示文字與勾選狀態
      } else {
        const text = valid[0] || allText;
        value.textContent = text;
        input.value = text;
        opts.forEach(o => o.setAttribute("aria-selected", String(o.textContent === text)));
      }
    };
  });

  function open(sel) {
    close();
    openSel = sel;
    sel.classList.add("is-open");
    sel.querySelector(".select-trigger").setAttribute("aria-expanded", "true");
    overlay.hidden = false;
    document.body.classList.add("select-open");
  }

  function close() {
    if (!openSel) return;
    openSel.classList.remove("is-open");
    openSel.querySelector(".select-trigger").setAttribute("aria-expanded", "false");
    overlay.hidden = true;
    document.body.classList.remove("select-open");
    openSel = null;
  }

  // 點外面、按 Esc 關閉
  overlay.addEventListener("click", close);
  document.addEventListener("click", e => {
    if (openSel && !openSel.contains(e.target)) close();
  });
  document.addEventListener("keydown", e => {
    if (e.key === "Escape") close();
  });
});
