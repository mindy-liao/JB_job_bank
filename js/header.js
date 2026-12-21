/* 導覽列行為：下拉選單、手機側邊選單、尚未開放提示、登入狀態預覽、捲動隱藏（部分頁面）
   由 js/include.js 載入 partials/header.html 後呼叫 initHeader() */
window.initHeader = function () {
  const header = document.getElementById("site-header");
  if (!header) return;
  const body = document.body;
  const AUTH_KEY = "jb-auth";
  const PANEL_KEY = "jb-panel-min";
  const store = {
    get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} }
  };

  /* ── 登入狀態：guest 登入前 / member 已登入未面談 / staff 已登入已面談 ── */
  const gated = [...document.querySelectorAll("[data-gate]")];
  function setAuth(auth) {
    body.dataset.auth = auth;
    store.set(AUTH_KEY, auth);
    // 未面談：員工專區、我要報班為鎖定（淺灰），點擊只跳提示
    gated.forEach(el => el.classList.toggle("is-locked", auth !== "staff"));
    document.querySelectorAll("#state-panel [data-auth]").forEach(b =>
      b.classList.toggle("is-active", b.dataset.auth === auth));
    closeMenus();
    closeDrawer();
  }

  /* ── 提示條：showToast(標題, 說明, 類型)；類型 info（預設，藍）／success（綠）／warning（紅）── */
  const toast = document.getElementById("toast");
  let toastTimer;
  function showToast(title, msg, type) {
    toast.querySelector(".toast__text").textContent = msg ? `${title}，${msg}` : title;
    toast.className = "toast toast--" + (type || "info");
    toast.hidden = false;
    void toast.offsetWidth;
    toast.classList.add("is-show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.classList.remove("is-show");
      setTimeout(() => (toast.hidden = true), 250);
    }, 2500);
  }
  window.showToast = showToast; // 其他頁面（例如找工作列表）也可使用

  /* ── 尚未開放的提示視窗（data-gate-popup，例如我要報班）── */
  const gatePop = document.getElementById("gate-pop");
  function showGate(el) {
    if (el.dataset.gatePopup === undefined || !gatePop || !gatePop.showModal) {
      showToast(el.dataset.gateTitle || "尚未開放", el.dataset.gateMsg);
      return;
    }
    closeMenus();
    closeDrawer();
    gatePop.querySelector(".gate-pop__title").textContent = el.dataset.gateTitle || "尚未開放";
    gatePop.querySelector(".gate-pop__desc").textContent = el.dataset.gateMsg || "";
    gatePop.showModal();
  }
  if (gatePop) {
    document.getElementById("gate-pop-close").addEventListener("click", () => gatePop.close());
    gatePop.addEventListener("click", e => { if (e.target === gatePop) gatePop.close(); }); // 點背景關閉
  }

  /* ── 下拉選單（桌機 hover 由 CSS 處理，這裡負責點擊展開與鎖定提示）── */
  const menus = [...header.querySelectorAll(".hd-has-menu")];
  function closeMenus(except) {
    menus.forEach(m => {
      if (m === except) return;
      m.classList.remove("is-open");
      const b = m.querySelector("button");
      if (b) b.setAttribute("aria-expanded", "false");
    });
  }
  menus.forEach(m => {
    const btn = m.querySelector("button");
    if (!btn) return;
    btn.addEventListener("click", e => {
      e.stopPropagation();
      if (m.classList.contains("is-locked")) {
        showGate(m);
        return;
      }
      const open = !m.classList.contains("is-open");
      closeMenus(m);
      m.classList.toggle("is-open", open);
      btn.setAttribute("aria-expanded", String(open));
    });
  });
  document.addEventListener("click", e => {
    if (!e.target.closest(".hd-has-menu")) closeMenus();
  });

  /* 登出：回到登入前狀態 */
  const logout = document.getElementById("hd-logout");
  if (logout) logout.addEventListener("click", () => setAuth("guest"));

  /* ── 手機 / 平板：左側滑出選單 ── */
  const burger = document.getElementById("hd-burger");
  const drawer = document.getElementById("drawer");
  const overlay = document.getElementById("drawer-overlay");
  function openDrawer() {
    drawer.classList.add("is-open");
    drawer.setAttribute("aria-hidden", "false");
    overlay.hidden = false;
    body.classList.add("drawer-open");
    burger.setAttribute("aria-expanded", "true");
  }
  function closeDrawer() {
    drawer.classList.remove("is-open");
    drawer.setAttribute("aria-hidden", "true");
    overlay.hidden = true;
    body.classList.remove("drawer-open");
    burger.setAttribute("aria-expanded", "false");
  }
  burger.addEventListener("click", openDrawer);
  document.getElementById("drawer-close").addEventListener("click", closeDrawer);
  overlay.addEventListener("click", closeDrawer);
  drawer.querySelectorAll(".drawer-has-sub > button").forEach(btn => {
    btn.addEventListener("click", () => {
      const li = btn.parentElement;
      if (li.classList.contains("is-locked")) {
        showGate(li);
        return;
      }
      const open = !li.classList.contains("is-open");
      li.classList.toggle("is-open", open);
      btn.setAttribute("aria-expanded", String(open));
    });
  });
  window.addEventListener("resize", () => { if (window.innerWidth >= 1200) closeDrawer(); });
  document.addEventListener("keydown", e => {
    if (e.key === "Escape") { closeMenus(); closeDrawer(); }
  });

  /* ── Line 浮動按鈕：關閉只在本次瀏覽有效，重新整理會再出現 ── */
  const lineFloat = document.getElementById("line-float");
  const lineClose = document.getElementById("line-float-close");
  if (lineFloat && lineClose) lineClose.addEventListener("click", () => { lineFloat.hidden = true; });

  /* ── 預覽狀態面板 ── */
  const panel = document.getElementById("state-panel");
  panel.querySelectorAll("[data-auth]").forEach(b => b.addEventListener("click", () => setAuth(b.dataset.auth)));
  const toggle = panel.querySelector(".state-panel__toggle");
  function setMin(min) {
    panel.classList.toggle("is-min", min);
    toggle.setAttribute("aria-expanded", String(!min));
    store.set(PANEL_KEY, min ? "1" : "0");
  }
  toggle.addEventListener("click", () => setMin(!panel.classList.contains("is-min")));
  setMin(store.get(PANEL_KEY) === "1");

  /* ── 導覽列捲動行為：首頁固定；有 <body data-header-hide> 的頁面（找工作、職缺詳細）
     往下捲隱藏、往上捲再顯示（body.header-hidden 讓頁面上的 sticky 區塊貼到頂端）── */
  if (body.hasAttribute("data-header-hide")) {
    let lastY = window.scrollY;
    window.addEventListener("scroll", () => {
      const y = window.scrollY;
      if (y < lastY || y <= 120) {
        header.classList.remove("is-hidden");
        body.classList.remove("header-hidden");
      } else if (y > lastY) {
        header.classList.add("is-hidden");
        body.classList.add("header-hidden");
        closeMenus();
      }
      lastY = y;
    }, { passive: true });
  }

  const saved = store.get(AUTH_KEY);
  setAuth(["guest", "member", "staff"].includes(saved) ? saved : "guest");
};
