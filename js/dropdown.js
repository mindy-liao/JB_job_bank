/* 搜尋下拉選單：桌機/平板為浮動選單，手機為底部彈出 */
(function () {
  const overlay = document.querySelector(".select-overlay");
  const selects = [...document.querySelectorAll("[data-select]")];
  let openSel = null;

  selects.forEach(sel => {
    const key = sel.dataset.select;
    const trigger = sel.querySelector(".select-trigger");
    const value = sel.querySelector(".select-value");
    const input = sel.querySelector("input[type=hidden]");
    const menu = sel.querySelector(".select-menu");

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
      li.addEventListener("click", () => choose(text, li));
      li.addEventListener("keydown", e => {
        const opts = [...menu.querySelectorAll(".select-option")];
        const idx = opts.indexOf(li);
        if (e.key === "ArrowDown") { e.preventDefault(); (opts[idx + 1] || opts[0]).focus(); }
        if (e.key === "ArrowUp") { e.preventDefault(); (opts[idx - 1] || opts[opts.length - 1]).focus(); }
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); choose(text, li); }
      });
      menu.append(li);
    });

    function choose(text, li) {
      value.textContent = text;
      input.value = text;
      menu.querySelectorAll(".select-option").forEach(o => o.removeAttribute("aria-selected"));
      li.setAttribute("aria-selected", "true");
      close();
      trigger.focus();
    }

    trigger.addEventListener("click", () => (openSel === sel ? close() : open(sel)));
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
})();
