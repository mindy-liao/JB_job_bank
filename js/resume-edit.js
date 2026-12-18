/* 我的履歷：編輯／新增彈出視窗
   - 基本資料、聯絡方式、期望職務、工作經歷：開啟後可編輯，儲存時只更新畫面（尚未串接後端）
   - 學歷：新增後在卡片內列出
   - 證照：新增／編輯，清單與「尚無證照／已有證照」狀態會跟著更新
   - 姓名、行動電話、生日不在這裡編輯（請至帳號管理）
   - 返回／關閉／Esc／點背景：放棄未儲存的內容，下次開啟回到上次儲存的值 */
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const toast = (t, m) => window.showToast && window.showToast(t, m);
  const pad = n => String(n).padStart(2, "0");
  const thisYear = new Date().getFullYear();

  // 縣市／鄉鎮市區（示意資料）
  const CITIES = {
    桃園市: ["桃園區", "八德區", "中壢區", "平鎮區", "龜山區", "楊梅區", "蘆竹區", "大溪區"],
    新竹縣: ["竹北市", "竹東鎮", "湖口鄉", "新豐鄉"],
    新竹市: ["東區", "北區", "香山區"],
    台北市: ["中正區", "大安區", "信義區", "內湖區"],
    新北市: ["板橋區", "中和區", "新莊區", "三重區"],
    台中市: ["西屯區", "北屯區", "南屯區", "北區"]
  };
  const ZIP = { 桃園區: "330", 八德區: "334", 中壢區: "320", 平鎮區: "324", 龜山區: "333", 楊梅區: "326", 蘆竹區: "338", 大溪區: "335" };

  /* ───── 選單初始化 ───── */
  const opt = (text, value) => {
    const o = document.createElement("option");
    o.textContent = text;
    if (value !== undefined) o.value = value;
    return o;
  };
  // 以程式設定選取值時，同步 defaultSelected，form.reset() 才會回到這個值
  const setSelect = (sel, val) => {
    sel.value = val;
    [...sel.options].forEach(o => (o.defaultSelected = o.selected));
  };

  $$("select[data-months]").forEach(sel => {
    sel.append(opt("月份", ""));
    for (let m = 1; m <= 12; m++) sel.append(opt(pad(m), pad(m)));
    setSelect(sel, sel.dataset.value || "");
  });
  $$("select[data-cities]").forEach(sel => {
    if (sel.dataset.none) sel.append(opt(sel.dataset.none));
    Object.keys(CITIES).forEach(c => sel.append(opt(c)));
    setSelect(sel, sel.dataset.value || sel.options[0].value);
  });

  // 縣市 → 鄉鎮市區（select 或勾選群組）
  function syncDeps(root) {
    $$("[data-dist-for]", root).forEach(el => {
      const city = document.getElementById(el.dataset.distFor).value;
      const list = CITIES[city] || [];
      if (el.tagName === "SELECT") {
        // 優先回到上次儲存的值（切換縣市後再切回來也一樣）
        const keep = list.includes(el.dataset.value) ? el.dataset.value : el.value;
        el.replaceChildren(...list.map(d => opt(d)));
        if (list.includes(keep)) setSelect(el, keep);
        else if (list.length) setSelect(el, list[0]);
      } else {
        const checked = city === el.dataset.city ? (el.dataset.checked || "").split(",") : [];
        el.replaceChildren(
          ...list.map(d => {
            const label = document.createElement("label");
            label.className = "rs-opt rs-opt--check";
            const input = document.createElement("input");
            input.type = "checkbox";
            input.value = d;
            input.checked = checked.includes(d);
            const span = document.createElement("span");
            span.textContent = d;
            label.append(input, span);
            return label;
          })
        );
      }
    });
  }
  $$("[data-dist-for]").forEach(el => {
    if (el.tagName !== "SELECT") el.dataset.city = document.getElementById(el.dataset.distFor).value;
    else el.dataset.value = el.dataset.value || "";
  });
  syncDeps(document);
  $$("select[data-cities]").forEach(sel =>
    sel.addEventListener("change", () => syncDeps(sel.closest("form")))
  );

  /* ───── 欄位錯誤 ───── */
  function setErr(ctrl, msg) {
    const f = ctrl.closest(".rs-f");
    if (!f) return;
    f.classList.toggle("is-error", !!msg);
    let out = f.querySelector(":scope > .rs-f__err");
    if (msg) {
      if (!out) {
        out = document.createElement("p");
        out.className = "rs-f__err";
        out.setAttribute("role", "alert");
        f.append(out);
      }
      out.textContent = msg;
      ctrl.setAttribute("aria-invalid", "true");
    } else {
      if (out) out.remove();
      ctrl.removeAttribute("aria-invalid");
    }
  }
  const clearErrs = form => $$(".rs-f.is-error", form).forEach(f => setErr(f.querySelector("input,select"), ""));
  const labelOf = ctrl => {
    const l = ctrl.closest(".rs-f").querySelector(".rs-f__label");
    return l ? l.firstChild.textContent.trim() : "此欄位";
  };
  document.addEventListener("input", e => {
    if (e.target.closest(".rs-modal") && e.target.matches("input,select")) setErr(e.target, "");
  });
  // 西元年只能輸入數字
  document.addEventListener("input", e => {
    if (e.target.matches('.rs-modal input[inputmode="numeric"]')) e.target.value = e.target.value.replace(/\D/g, "");
  });

  // 必填
  function checkRequired(form) {
    let first = null;
    $$("[required]", form).forEach(c => {
      if (c.value.trim()) return;
      setErr(c, c.matches(".rs-input--combo") ? `請選擇或輸入${labelOf(c)}` : `請輸入${labelOf(c)}`);
      first = first || c;
    });
    // 必選群組（至少勾一項）
    $$("[data-required]", form).forEach(g => {
      if ($("input:checked", g)) return;
      const first_ = $("input", g);
      setErr(first_, `請至少選擇一項${labelOf(first_)}`);
      first = first || first_;
    });
    return first;
  }
  // 年月：y/m 成對填寫，回傳 {key} 或錯誤；key = yyyymm
  function ym(form, yName, mName, label, errCtrlOut) {
    const y = F(form, yName), m = F(form, mName);
    if (!y.value && !m.value) return { v: "" };
    if (!/^\d{4}$/.test(y.value) || Number(y.value) < 1950 || Number(y.value) > thisYear + 30) {
      setErr(y, `請輸入正確的${label}西元年`);
      return { bad: y };
    }
    if (!m.value) {
      setErr(m, `請選擇${label}月份`);
      return { bad: m };
    }
    return { v: `${y.value}/${m.value}`, n: Number(y.value) * 12 + Number(m.value) };
  }
  function F(form, name) {
    return form.elements.namedItem(name);
  }

  /* ───── 開關彈窗 ───── */
  let opener = null;
  function openModal(dlg, from) {
    opener = from || document.activeElement;
    delete dlg.dataset.saved;
    dlg.showModal();
    document.body.style.overflow = "hidden";
    const body = $(".rs-modal__body", dlg);
    if (body) body.scrollTop = 0;
  }
  function discard(form) {
    form.reset();
    clearErrs(form);
    syncDeps(form);
    syncForm(form);
    if (form.dataset.kind === "wish") {
      locDraft = locSaved.map(x => x.slice());
      renderLoc();
    }
  }
  $$(".rs-modal").forEach(dlg => {
    const form = $("form", dlg);
    $$("[data-close]", dlg).forEach(b => b.addEventListener("click", () => dlg.close()));
    dlg.addEventListener("click", e => {
      if (e.target === dlg) dlg.close();
    });
    dlg.addEventListener("close", () => {
      document.body.style.overflow = "";
      if (!dlg.dataset.saved) discard(form);
      if (opener && opener.isConnected) opener.focus();
    });
    form.addEventListener("submit", e => {
      e.preventDefault();
      const done = handlers[form.dataset.kind];
      if (done && done(form, dlg)) {
        commit(form);
        dlg.dataset.saved = "1";
        dlg.close();
      }
    });
  });
  $$("[data-modal]").forEach(btn =>
    btn.addEventListener("click", () => openModal(document.getElementById(btn.dataset.modal), btn))
  );

  // 儲存後把目前值當成新的預設值（之後「放棄」就回到這裡）
  function commit(form) {
    $$("input, select", form).forEach(c => {
      if (c.type === "checkbox" || c.type === "radio") c.defaultChecked = c.checked;
      else if (c.tagName === "SELECT") [...c.options].forEach(o => (o.defaultSelected = o.selected));
      else if (c.type !== "file") c.defaultValue = c.value;
    });
    $$("[data-dist-for]", form).forEach(el => {
      const city = document.getElementById(el.dataset.distFor).value;
      if (el.tagName === "SELECT") el.dataset.value = el.value;
      else {
        el.dataset.city = city;
        el.dataset.checked = $$("input:checked", el).map(i => i.value).join(",");
      }
    });
  }

  // 表單內連動（永久有效／目前在職、證照附件類型）
  function syncForm(form) {
    const toggle = $("#c-forever, #j-now", form);
    if (toggle) {
      const to = $$(".rs-f--date", form)[1];
      $$("input, select", to).forEach(c => {
        c.disabled = toggle.checked;
        if (toggle.checked) {
          if (c.tagName === "SELECT") c.value = "";
          else c.value = "";
          setErr(c, "");
        }
      });
    }
    if (form.dataset.kind === "cert") {
      const link = F(form, "attach").value === "link" || $("input[name=attach]:checked", form).value === "link";
      $("#c-file-box").hidden = link;
      $("#c-link").hidden = !link;
    }
  }
  $$(".rs-modal form").forEach(form => {
    form.addEventListener("change", e => {
      if (e.target.matches("#c-forever, #j-now, input[name=attach]")) syncForm(form);
    });
    syncForm(form);
  });

  /* ───── 通用「欄位 → 畫面文字」 ───── */
  function applyBind(form) {
    $$("[data-bind]", form).forEach(el => {
      const target = document.getElementById(el.dataset.bind);
      if (!target) return;
      let val;
      if (el.matches("input, select")) {
        val = el.value.trim();
        if (val && el.dataset.suffix) val += el.dataset.suffix;
      } else {
        const picked = $$("input:checked", el).map(i => i.value);
        val = picked.join(el.dataset.sep || "、");
        if (val && el.dataset.prefix) val = document.getElementById(el.dataset.prefix).value + val;
      }
      target.textContent = val || "未填寫";
    });
  }

  /* ───── 各彈窗儲存 ───── */
  const handlers = {
    // 基本資料、期望職務
    bind(form) {
      clearErrs(form);
      let bad = checkRequired(form);
      const salary = $("#w-salary", form);
      if (salary && !/^\d*$/.test(salary.value.trim())) {
        setErr(salary, "期望薪資請輸入數字");
        bad = bad || salary;
      }
      if (bad) return bad.focus(), false;
      applyBind(form);
      toast("已儲存", "資料已更新");
      return true;
    },

    wish(form) {
      clearErrs(form);
      let bad = checkRequired(form);
      const salary = $("#w-salary", form);
      if (salary && !/^\d*$/.test(salary.value.trim())) {
        setErr(salary, "期望薪資請輸入數字");
        bad = bad || salary;
      }
      if (bad) return bad.focus(), false;
      applyBind(form);
      locSaved = locDraft.map(x => x.slice());
      document.getElementById("v-loc").textContent = locText(locSaved) || "未填寫";
      toast("已儲存", "期望職務已更新");
      return true;
    },

    contact(form) {
      clearErrs(form);
      let bad = checkRequired(form);
      const email = $("#t-email", form);
      if (email.value.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim())) {
        setErr(email, "請輸入正確的信箱格式");
        bad = bad || email;
      }
      if (bad) return bad.focus(), false;
      applyBind(form);
      const dist = $("#t-dist", form).value;
      document.getElementById("v-addr").textContent =
        (ZIP[dist] || "") + $("#t-city", form).value + dist + $("#t-detail", form).value.trim();
      toast("已儲存", "聯絡方式已更新");
      return true;
    },

    job(form) {
      clearErrs(form);
      let bad = checkRequired(form);
      const now = $("#j-now", form).checked;
      const a = ym(form, "y1", "m1", "開始");
      const b = now ? { v: "至今" } : ym(form, "y2", "m2", "結束");
      bad = bad || a.bad || b.bad;
      if (!bad && !a.v) {
        setErr(F(form, "y1"), "請輸入開始日期");
        bad = F(form, "y1");
      }
      if (!bad && !b.v) {
        setErr(F(form, "y2"), "請輸入結束日期，或勾選「目前在職」");
        bad = F(form, "y2");
      }
      if (!bad && !now && b.n < a.n) {
        setErr(F(form, "y2"), "結束日期不可早於開始日期");
        bad = F(form, "y2");
      }
      if (bad) return bad.focus(), false;
      const editing = saveItem(jobs, form, {
        title: F(form, "title").value.trim(),
        co: F(form, "co").value.trim(),
        y1: F(form, "y1").value, m1: F(form, "m1").value,
        y2: F(form, "y2").value, m2: F(form, "m2").value,
        now
      });
      renderJobs();
      toast("已儲存", editing ? "工作經歷已更新" : "工作經歷已新增");
      return true;
    },

    edu(form) {
      clearErrs(form);
      let bad = checkRequired(form);
      const a = ym(form, "y1", "m1", "開始");
      const b = ym(form, "y2", "m2", "結束");
      bad = bad || a.bad || b.bad;
      if (!bad && a.n && b.n && b.n < a.n) {
        setErr(F(form, "y2"), "結束日期不可早於開始日期");
        bad = F(form, "y2");
      }
      if (bad) return bad.focus(), false;
      const editing = saveItem(edus, form, {
        school: F(form, "school").value.trim(),
        major: F(form, "major").value.trim(),
        level: F(form, "level").value,
        state: F(form, "state").value,
        y1: F(form, "y1").value, m1: F(form, "m1").value,
        y2: F(form, "y2").value, m2: F(form, "m2").value
      });
      renderEdus();
      toast("已儲存", editing ? "學歷已更新" : "學歷已新增");
      return true;
    },

    // 刪除確認（工作經歷、學歷、證照共用）
    del() {
      if (pendingDel) pendingDel();
      pendingDel = null;
      return true;
    },

    cert(form) {
      clearErrs(form);
      let bad = checkRequired(form);
      const forever = $("#c-forever", form).checked;
      const a = ym(form, "y1", "m1", "發證");
      const b = forever ? { v: "" } : ym(form, "y2", "m2", "到期");
      bad = bad || a.bad || b.bad;
      if (!bad && a.n && b.n && b.n < a.n) {
        setErr(F(form, "y2"), "到期日期不可早於發證日期");
        bad = F(form, "y2");
      }
      const attach = $("input[name=attach]:checked", form).value;
      const link = F(form, "link");
      if (!bad && attach === "link" && link.value.trim() && !/^https?:\/\/\S+$/i.test(link.value.trim())) {
        setErr(link, "請輸入正確的連結（以 http:// 或 https:// 開頭）");
        bad = link;
      }
      if (bad) return bad.focus(), false;

      const item = {
        name: F(form, "name").value.trim(),
        issuer: F(form, "issuer").value.trim(),
        no: F(form, "no").value.trim(),
        y1: F(form, "y1").value, m1: F(form, "m1").value,
        y2: F(form, "y2").value, m2: F(form, "m2").value,
        forever,
        score: F(form, "score").value.trim(),
        attach,
        link: link.value.trim(),
        file: fileName
      };
      const editing = saveItem(certs, form, item);
      renderCerts();
      toast("已儲存", editing ? "證照已更新" : "證照已新增");
      return true;
    }
  };

  /* ───── 期望職務：工作地點（可跨縣市複選，最多 5 項）───── */
  const MAX_LOC = 5;
  let locSaved = [["桃園市", "桃園區"], ["桃園市", "八德區"], ["桃園市", "中壢區"]];
  let locDraft = locSaved.map(x => x.slice());
  // 依縣市分組：桃園市桃園區/八德區、新竹縣竹北市
  function locText(list) {
    const by = new Map();
    list.forEach(([c, d]) => by.set(c, [...(by.get(c) || []), d]));
    return [...by].map(([c, ds]) => c + ds.join("/")).join("、");
  }
  function renderLoc() {
    const city = $("#w-city").value;
    const full = locDraft.length >= MAX_LOC;
    $("#w-dists").replaceChildren(
      ...(CITIES[city] || []).map(d => {
        const on = locDraft.some(x => x[0] === city && x[1] === d);
        const label = document.createElement("label");
        label.className = "rs-opt rs-opt--check";
        const input = document.createElement("input");
        input.type = "checkbox";
        input.value = d;
        input.checked = on;
        input.disabled = full && !on;
        const span = document.createElement("span");
        span.textContent = d;
        label.append(input, span);
        return label;
      })
    );
    $("#w-chips").replaceChildren(
      ...locDraft.map(([c, d]) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "rs-chip";
        b.dataset.city = c;
        b.dataset.dist = d;
        b.setAttribute("aria-label", `移除 ${c}${d}`);
        b.textContent = `${c}${d} ×`;
        return b;
      })
    );
    const hint = $("#w-loc-hint");
    hint.textContent = `已選 ${locDraft.length}／${MAX_LOC} 項` + (full ? "，已達上限，請先取消其他地區" : "");
    hint.classList.toggle("is-max", full);
  }
  $("#w-city").addEventListener("change", renderLoc);
  $("#w-dists").addEventListener("change", e => {
    const city = $("#w-city").value, d = e.target.value;
    if (e.target.checked) {
      if (locDraft.length >= MAX_LOC) { e.target.checked = false; return; }
      locDraft.push([city, d]);
    } else locDraft = locDraft.filter(x => !(x[0] === city && x[1] === d));
    renderLoc();
  });
  $("#w-chips").addEventListener("click", e => {
    const b = e.target.closest(".rs-chip");
    if (!b) return;
    locDraft = locDraft.filter(x => !(x[0] === b.dataset.city && x[1] === b.dataset.dist));
    renderLoc();
  });
  renderLoc();

  // 「都不接受」與其他選項互斥
  document.addEventListener("change", e => {
    const t = e.target;
    if (t.type !== "checkbox" || !t.checked) return;
    const group = t.closest(".rs-choices");
    if (!group || !$("input[data-none]", group)) return;
    $$("input", group).forEach(i => {
      if (i !== t && (t.dataset.none !== undefined || i.dataset.none !== undefined)) i.checked = false;
    });
  });

  /* ───── 大頭照：PNG、JPG、JPEG ───── */
  const avBtn = $("#rs-avatar"), avFile = $("#rs-avatar-file"), avImg = $("#rs-avatar-img");
  let avUrl = "";
  avBtn.addEventListener("click", () => avFile.click());
  avFile.addEventListener("change", () => {
    const f = avFile.files[0];
    avFile.value = "";
    if (!f) return;
    if (!/\.(png|jpe?g)$/i.test(f.name) || !/^image\/(png|jpeg)$/.test(f.type))
      return toast("不支援的格式", "大頭照僅支援 PNG、JPG、JPEG");
    if (avUrl) URL.revokeObjectURL(avUrl);
    avUrl = URL.createObjectURL(f); // TODO：串接後端上傳
    avImg.src = avUrl;
    avImg.hidden = false;
    avBtn.classList.add("has-photo");
    toast("已更新", "大頭照已更新");
  });

  /* ───── 工作經歷、學歷、證照：清單（每筆可編輯／刪除）───── */
  let pendingDel = null;
  const jobs = [
    { title: "物流理貨員", co: "XX 物流股份有限公司", y1: "2023", m1: "03", y2: "2025", m2: "05", now: false }
  ];
  const edus = [];
  const certs = [
    { name: "Google Analytics 認證", issuer: "Google Skillshop", y1: "2026", m1: "06", forever: true },
    { name: "堆高機操作證照", issuer: "勞動部勞動力發展署", y1: "2024", m1: "03", forever: true }
  ];

  // 新增（沒有 editing）或更新（editing = 索引），回傳是否為編輯
  function saveItem(arr, form, item) {
    const idx = form.dataset.editing;
    const isEdit = idx !== undefined && idx !== "";
    if (isEdit) arr[Number(idx)] = item;
    else arr.push(item);
    return isEdit;
  }

  const mkText = (tag, cls, text) => {
    const el = document.createElement(tag);
    el.className = cls;
    el.textContent = text;
    return el;
  };
  // 每筆右側：編輯、刪除
  function actions(kind, i, name) {
    const box = document.createElement("div");
    box.className = "rs-item__acts";
    [["edit", "編輯", "edit.svg"], ["del", "刪除", "delete.svg"]].forEach(([act, text, icon]) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "rs-act";
      b.dataset.act = act;
      b.dataset.kind = kind;
      b.dataset.i = i;
      b.setAttribute("aria-label", `${text}：${name}`);
      if (act === "edit") b.setAttribute("aria-haspopup", "dialog");
      const img = document.createElement("img");
      img.src = "assets/icons/resume/" + icon;
      img.alt = "";
      img.width = img.height = 24;
      b.append(img);
      box.append(b);
    });
    return box;
  }
  // 時間軸（工作經歷、學歷）
  function timeline(kind, i, name, head, sub) {
    const row = document.createElement("div");
    row.className = "rs-job";
    row.innerHTML =
      '<div class="rs-job__line" aria-hidden="true"><img src="assets/icons/resume/timeline-dot.svg" alt="" width="10" height="10" /><span></span></div>';
    const main = document.createElement("div");
    main.className = "rs-job__main";
    const p = document.createElement("p");
    p.className = "rs-job__head";
    p.append(mkText("b", "", name));
    if (head) {
      const sep = document.createElement("i");
      sep.className = "rs-job__sep";
      sep.setAttribute("aria-hidden", "true");
      p.append(sep, mkText("span", "", head));
    }
    main.append(p);
    if (sub) main.append(mkText("p", "rs-job__co", sub));
    row.append(main, actions(kind, i, name));
    return row;
  }
  const show = (id, has) => {
    $(`#rs-${id}-has`).hidden = !has;
    $(`#rs-${id}-empty`).hidden = has;
    $(`#rs-${id}-addhead`).hidden = !has;
  };

  function renderJobs() {
    $("#rs-job-list").replaceChildren(
      ...jobs.map((j, i) =>
        timeline("job", i, j.title, `${j.y1}/${j.m1} – ${j.now ? "至今" : j.y2 + "/" + j.m2}`, j.co)
      )
    );
    show("job", jobs.length > 0);
  }
  function renderEdus() {
    $("#rs-edu-list").replaceChildren(
      ...edus.map((e, i) => {
        const from = e.y1 && e.m1 ? `${e.y1}/${e.m1}` : "";
        const to = e.y2 && e.m2 ? `${e.y2}/${e.m2}` : "";
        return timeline(
          "edu", i, e.school + (e.major ? " " + e.major : ""),
          from || to ? `${from} – ${to}` : "",
          [e.level, e.state].filter(Boolean).join("・")
        );
      })
    );
    show("edu", edus.length > 0);
  }

  /* 證照 */
  const certForm = $("#m-cert form");
  const certDlg = $("#m-cert");
  let fileName = "";

  const period = c => {
    const from = c.y1 && c.m1 ? `${c.y1}/${c.m1}` : "";
    const to = c.forever ? "永久" : c.y2 && c.m2 ? `${c.y2}/${c.m2}` : "";
    return from && to ? `${from}–${to}` : from || to;
  };
  function renderCerts() {
    $("#rs-cert-list").replaceChildren(
      ...certs.map((c, i) => {
        const li = document.createElement("li");
        li.className = "rs-cert";
        const main = document.createElement("span");
        main.className = "rs-cert__main";
        main.append(mkText("span", "rs-cert__name", c.name));
        if (c.issuer) main.append(mkText("span", "rs-cert__issuer", c.issuer));
        li.append(main);
        const p = period(c);
        if (p) li.append(mkText("span", "rs-cert__period", p));
        li.append(actions("cert", i, c.name));
        return li;
      })
    );
    show("cert", certs.length > 0);
  }

  function fillForm(form, data) {
    [...form.elements].forEach(el => {
      if (!el.name || el.type === "radio" || el.type === "file") return;
      if (el.type === "checkbox") el.checked = !!data[el.name];
      else el.value = data[el.name] || "";
    });
  }
  function openItem(kind, idx, from) {
    const isNew = idx == null;
    if (kind === "cert") return openCert(idx, from);
    const cfg = { job: ["m-job", jobs, "工作經歷", "j-submit"], edu: ["m-edu", edus, "學歷", "e-submit"] }[kind];
    const dlg = document.getElementById(cfg[0]);
    const form = $("form", dlg);
    fillForm(form, isNew ? {} : cfg[1][idx]);
    form.dataset.editing = isNew ? "" : String(idx);
    $(".rs-modal__title", dlg).textContent = (isNew ? "新增" : "編輯") + cfg[2];
    document.getElementById(cfg[3]).textContent = isNew ? "新增" : "儲存";
    clearErrs(form);
    syncForm(form);
    openModal(dlg, from);
  }

  function confirmDelete(kind, idx, from) {
    const arr = { job: jobs, edu: edus, cert: certs }[kind];
    const it = arr[idx];
    const name = kind === "job" ? it.title : kind === "edu" ? it.school : it.name;
    const noun = { job: "工作經歷", edu: "學歷", cert: "證照" }[kind];
    $("#m-del-msg").textContent = `確定要刪除這筆${noun}「${name}」嗎？`;
    pendingDel = () => {
      arr.splice(idx, 1);
      ({ job: renderJobs, edu: renderEdus, cert: renderCerts })[kind]();
      toast("已刪除", `${noun}已刪除`);
    };
    openModal(document.getElementById("m-del"), from);
  }

  function openCert(idx, from) {
    const c = idx == null ? {} : certs[idx];
    form_set(c);
    certForm.dataset.editing = idx == null ? "" : String(idx);
    $("#m-cert-title").textContent = idx == null ? "新增證照" : "編輯證照";
    $("#c-submit").textContent = idx == null ? "新增" : "儲存";
    clearErrs(certForm);
    syncForm(certForm);
    openModal(certDlg, from);
  }
  function form_set(c) {
    const set = (n, v) => (F(certForm, n).value = v || "");
    set("name", c.name); set("issuer", c.issuer); set("no", c.no);
    set("y1", c.y1); set("m1", c.m1); set("y2", c.y2); set("m2", c.m2);
    set("score", c.score); set("link", c.link);
    $("#c-forever").checked = !!c.forever;
    $$("input[name=attach]", certForm).forEach(r => (r.checked = r.value === (c.attach || "file")));
    setFile(c.file || "");
  }
  function setFile(name) {
    fileName = name;
    if (!name) F(certForm, "file").value = "";
    $(".rs-upload__main", certDlg).textContent = name ? "✓ " + name : "＋ 上傳檔案";
  }
  const fileInput = F(certForm, "file");
  const box = $("#c-file-box");
  function pickFile(file) {
    if (!file) return;
    if (file.size > 20 * 1024 * 1024) return toast("檔案過大", "檔案請小於 20 MB");
    if (!/\.(pdf|jpe?g|png|gif)$/i.test(file.name)) return toast("不支援的格式", "請上傳 PDF、JPG、JPEG、PNG 或 GIF");
    setFile(file.name);
  }
  fileInput.addEventListener("change", () => {
    if (fileInput.files[0]) pickFile(fileInput.files[0]);
  });
  ["dragenter", "dragover"].forEach(ev =>
    box.addEventListener(ev, e => {
      e.preventDefault();
      box.classList.add("is-drag");
    })
  );
  ["dragleave", "drop"].forEach(ev => box.addEventListener(ev, () => box.classList.remove("is-drag")));
  box.addEventListener("drop", e => {
    e.preventDefault();
    const f = e.dataTransfer.files[0];
    if (f) pickFile(f);
  });

  // 新增、編輯、刪除（事件委派，清單重新繪製後仍有效）
  document.addEventListener("click", e => {
    const add = e.target.closest("[data-add]");
    if (add) return openItem(add.dataset.add, null, add);
    const act = e.target.closest(".rs-act");
    if (!act) return;
    const i = Number(act.dataset.i);
    if (act.dataset.act === "edit") openItem(act.dataset.kind, i, act);
    else confirmDelete(act.dataset.kind, i, act);
  });

  renderJobs();
  renderEdus();
  renderCerts();

  /* ───── 讀取員工履歷資料（data/resume.json）─────
     讀不到時（例如直接用 file:// 開啟）就沿用頁面上的範例內容 */
  const DATA_URL = "data/resume.json";
  const sp = v => {
    const [y = "", m = ""] = (v || "").split("-");
    return [y, m];
  };
  const yn = b => (b ? "是" : "否");
  const setVal = (id, v) => {
    const el = document.getElementById(id);
    if (el) el.value = v == null ? "" : v;
  };
  const setChecks = (bind, vals) => {
    const g = $(`[data-bind="${bind}"]`);
    if (g) $$("input", g).forEach(i => (i.checked = vals.includes(i.value)));
  };
  const text = (sel, v) => {
    const el = $(sel);
    if (el && v != null && v !== "") el.textContent = v;
  };

  function applyData(d) {
    // 個人資料
    const pf = d.profile || {};
    text(".rs-profile__name", pf.name);
    const meta = $$(".rs-profile__meta > span");
    [pf.gender, pf.age != null ? pf.age + "歲" : "", pf.employmentStatus].forEach((v, i) => meta[i] && v && (meta[i].textContent = v));
    if (d.lastUpdated) {
      const t = new Date(d.lastUpdated);
      if (!isNaN(t)) text(".rs-profile__update span", `最後更新：${t.getFullYear()}/${pad(t.getMonth() + 1)}/${pad(t.getDate())} ${pad(t.getHours())}:${pad(t.getMinutes())}`);
    }

    // 基本資料
    const b = d.basic;
    if (b) {
      const f = $("#m-basic form");
      setVal("b-nation", b.nationality);
      setVal("b-id", b.idNumber);
      setChecks("v-vehicle", b.transportation || []);
      applyBind(f);
      commit(f);
      if (b.birthday) {
        const [y, m, day] = b.birthday.split("-");
        text("#v-birth", `${y}年${m}月${day}日`);
      }
    }

    // 聯絡方式
    const c = d.contact;
    if (c) {
      const f = $("#m-contact form"), a = c.address || {};
      setVal("t-tel", c.landline);
      setVal("t-line", c.lineId);
      setVal("t-email", c.email);
      setVal("t-detail", a.detail);
      setSelect($("#t-city"), a.city || "桃園市");
      $("#t-dist").dataset.value = a.district || "";
      syncDeps(f);
      applyBind(f);
      commit(f);
      $("#v-addr").textContent = (a.zipCode || ZIP[a.district] || "") + (a.city || "") + (a.district || "") + (a.detail || "");
      text("#v-mobile", c.mobile);
    }

    // 期望職務
    const w = d.desiredJob;
    if (w) {
      const f = $("#m-wish form");
      setChecks("v-status", [w.employmentStatus]);
      setVal("w-salary", w.expectedSalary);
      setChecks("v-stay", [yn(w.needLodging)]);
      setChecks("v-study", [yn(w.planFurtherStudy)]);
      setChecks("v-hours", w.workHours || []);
      setChecks("v-shift", w.shifts || []);
      setChecks("v-ot", w.overtime || []);
      setChecks("v-type", w.physicalWork || []);
      setChecks("v-dust", w.cleanroomWear || []);
      setChecks("v-env", w.environment || []);
      setChecks("v-tool", w.tools || []);
      applyBind(f);
      commit(f);
      locSaved = (w.locations || []).slice(0, MAX_LOC).map(x => [x.city, x.district]);
      locDraft = locSaved.map(x => x.slice());
      $("#v-loc").textContent = locText(locSaved) || "未填寫";
      renderLoc();
    }

    // 工作經歷、學歷、證照
    if (d.workExperience) {
      jobs.splice(0, jobs.length, ...d.workExperience.map(j => {
        const [y1, m1] = sp(j.startDate), [y2, m2] = sp(j.endDate);
        return { title: j.title, co: j.company, y1, m1, y2, m2, now: !!j.current };
      }));
    }
    if (d.education) {
      edus.splice(0, edus.length, ...d.education.map(e => {
        const [y1, m1] = sp(e.startDate), [y2, m2] = sp(e.endDate);
        return { school: e.school, major: e.major || "", level: e.level || "", state: e.status || "", y1, m1, y2, m2 };
      }));
    }
    if (d.certificates) {
      certs.splice(0, certs.length, ...d.certificates.map(x => {
        const [y1, m1] = sp(x.issueDate), [y2, m2] = sp(x.expiryDate), at = x.attachment || {};
        return {
          name: x.name, issuer: x.issuer || "", no: x.number || "", y1, m1, y2, m2,
          forever: !!x.permanent, score: x.score || "", attach: at.type || "file", link: at.url || "", file: at.fileName || ""
        };
      }));
    }
    renderJobs();
    renderEdus();
    renderCerts();

    // 履歷完成度
    const cp = d.completion;
    if (cp) {
      if (cp.percent != null) {
        text("#rs-pct", cp.percent);
        $("#rs-bar").style.width = cp.percent + "%";
        $(".rs-bar").setAttribute("aria-valuenow", cp.percent);
      }
      const sec = cp.sections || {};
      $$(".rs-done__list li[data-sec]").forEach(li => {
        const done = sec[li.dataset.sec];
        let tag = $(".rs-tag", li);
        if (done === undefined) return;
        if (done && tag) tag.remove();
        if (!done && !tag) li.append(mkText("em", "rs-tag", "未完成"));
      });
      $$("[data-tag]").forEach(t => {
        if (sec[t.dataset.tag] !== undefined) t.hidden = !!sec[t.dataset.tag];
      });
    }
  }

  fetch(DATA_URL, { cache: "no-cache" })
    .then(r => (r.ok ? r.json() : Promise.reject(r.status)))
    .then(applyData)
    .catch(err => console.warn("履歷資料讀取失敗，改用頁面範例內容：", err));

})();
