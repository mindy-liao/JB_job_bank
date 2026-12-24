/* 登入使用者（前端模擬，尚未串接後端）
   - 帳號資料：data/accounts.json；每個帳號的履歷：accounts[].resume（data/resumes/*.json）
   - 權限：面談狀態 interview.status 為 "passed"（後台審核通過）才是員工（staff），可用員工專區、我要報班；
           其餘已登入帳號為會員（member）
   - localStorage：jb-user＝目前登入的帳號 { id, name, role }；jb-auth＝guest / member / staff（js/header.js 等沿用）
   用法：
     JBUser.current()        → 目前帳號（同步，未登入為 null）
     JBUser.loadStatus()     → Promise<{ account, resume, progress, role, step }>（帳號管理、尚未開放提示用）
     JBUser.login(account)   → 登入；JBUser.loginDemo("member" | "staff") 切換示範帳號；JBUser.logout() 登出 */
(function () {
  const USER_KEY = "jb-user";
  const AUTH_KEY = "jb-auth";
  const DEMO = { member: "u-member", staff: "u-staff" }; // 預覽狀態面板用的示範帳號
  const DEMO_NAME = { "u-member": "林小美", "u-staff": "王小明" };

  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
    del(k) { try { localStorage.removeItem(k); } catch (e) {} }
  };

  const roleOf = acc => (acc && acc.interview && acc.interview.status === "passed" ? "staff" : "member");

  function current() {
    const auth = store.get(AUTH_KEY);
    if (auth !== "member" && auth !== "staff") return null;
    let u = null;
    try { u = JSON.parse(store.get(USER_KEY)); } catch (e) {}
    // 舊資料只有 jb-auth（沒有帳號）：對應到同身分的示範帳號
    if (!u || !u.id) u = { id: DEMO[auth], name: DEMO_NAME[DEMO[auth]], role: auth };
    return u;
  }

  function save(acc) {
    const u = { id: acc.id, name: acc.name, role: roleOf(acc) };
    store.set(USER_KEY, JSON.stringify(u));
    store.set(AUTH_KEY, u.role);
    return u;
  }

  let accountsP = null;
  function loadAccounts() {
    accountsP = accountsP || fetch("data/accounts.json", { cache: "no-cache" })
      .then(r => (r.ok ? r.json() : Promise.reject(r.status)))
      .then(d => d.accounts || [])
      .catch(err => {
        console.warn("無法讀取 data/accounts.json（請用本機伺服器開啟）", err);
        return [];
      });
    return accountsP;
  }

  function loadAccount() {
    const u = current();
    if (!u) return Promise.resolve(null);
    return loadAccounts().then(list => list.find(a => a.id === u.id) || null);
  }

  // 目前帳號的履歷（帳號的 resume 欄位）；讀不到為 null
  // 身分證字號只存在帳號（帳號管理編輯），讀入時帶進履歷的 basic.idNumber
  function loadResume() {
    return loadAccount().then(acc => {
      if (!acc || !acc.resume) return null;
      return fetch(acc.resume, { cache: "no-cache" })
        .then(r => (r.ok ? r.json() : Promise.reject(r.status)))
        .then(r => {
          r.basic = Object.assign({}, r.basic, { idNumber: acc.idNumber || "" });
          return r;
        })
        .catch(err => { console.warn("無法讀取履歷 " + acc.resume, err); return null; });
    });
  }

  /* 履歷完成度：與我的履歷頁相同規則（六個區塊，區塊內欄位全部有填才算完成） */
  const filled = v => (Array.isArray(v) ? v.length > 0 : v !== null && v !== undefined && v !== "");
  const allFilled = (obj, keys) => !!obj && keys.every(k => filled(obj[k]));
  function resumeProgress(r) {
    const c = (r && r.contact) || {};
    const sections = {
      basic: allFilled(r && r.basic, ["nationality", "idNumber", "birthday", "transportation"]),
      contact: allFilled(c, ["landline", "mobile", "email", "lineId"]) && !!(c.address && c.address.city && c.address.detail),
      desiredJob: allFilled(r && r.desiredJob, [
        "employmentStatus", "expectedSalary", "needLodging", "planFurtherStudy", "workHours", "shifts",
        "overtime", "physicalWork", "locations", "cleanroomWear", "environment", "tools"
      ]),
      workExperience: filled(r && r.workExperience),
      education: filled(r && r.education),
      certificates: filled(r && r.certificates)
    };
    const done = Object.values(sections).filter(Boolean).length;
    return { pct: Math.round((done / 6) * 100), done, total: 6, sections, complete: done === 6 };
  }

  /* 目前進度（開通員工功能的步驟）
     resume：履歷未完成 → interview：等待預約/面談 → scheduled：已預約面談 → failed：面談未通過 → staff：已開通 */
  function stepOf(acc, progress) {
    const st = (acc && acc.interview && acc.interview.status) || "none";
    if (st === "passed") return "staff";
    if (st === "failed") return "failed";
    if (!progress.complete) return "resume";
    return st === "scheduled" ? "scheduled" : "interview";
  }

  function loadStatus() {
    return Promise.all([loadAccount(), loadResume()]).then(([account, resume]) => {
      const progress = resumeProgress(resume);
      return { account, resume, progress, role: roleOf(account), step: stepOf(account, progress) };
    });
  }

  // 依帳號（手機或信箱）與密碼找帳號；找不到為 null
  function findByLogin(id, pw) {
    const key = String(id || "").trim().toLowerCase();
    return loadAccounts().then(list =>
      list.find(a => (a.login || []).some(l => String(l).toLowerCase() === key) && a.password === pw) || null);
  }

  function login(acc) { return save(acc); }
  function loginDemo(role) {
    const id = DEMO[role];
    return loadAccounts().then(list => {
      const acc = list.find(a => a.id === id);
      if (acc) return save(acc);
      // 讀不到帳號資料：只切換身分
      const u = { id, name: DEMO_NAME[id], role };
      store.set(USER_KEY, JSON.stringify(u));
      store.set(AUTH_KEY, role);
      return u;
    });
  }
  function logout() {
    store.del(USER_KEY);
    store.set(AUTH_KEY, "guest");
  }

  // LINE 客服（預約面談、聯絡客服；與頁首右下角 LINE 按鈕相同）
  const lineUrl = "https://page.line.me/vzt2535h?oat__id=5824431&openQrModal=true";

  window.JBUser = { lineUrl, current, loadAccount, loadResume, loadStatus, resumeProgress, findByLogin, login, loginDemo, logout, roleOf };
})();
