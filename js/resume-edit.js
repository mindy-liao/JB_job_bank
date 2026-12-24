/* 我的履歷：編輯／新增彈出視窗
   - 基本資料、聯絡方式、期望職務、工作經歷：開啟後可編輯，儲存時只更新畫面（尚未串接後端）
   - 學歷：新增後在卡片內列出
   - 證照：新增／編輯，清單與「尚無證照／已有證照」狀態會跟著更新
   - 姓名、行動電話、生日不在這裡編輯（請至帳號管理）
   - 返回／關閉／Esc／點背景：放棄未儲存的內容，下次開啟回到上次儲存的值 */
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const toast = (t, m, type) => window.showToast && window.showToast(t, m, type);
  const pad = n => String(n).padStart(2, "0");
  const thisYear = new Date().getFullYear();

  // 縣市／鄉鎮市區（台灣 22 縣市，資料在 js/resume-lists.js）
  const LISTS = window.RS_LISTS || {};
  const CITIES = LISTS.areas || { 桃園市: ["桃園區", "中壢區", "八德區"] };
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
            label.className = "jb-check";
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
    if (e.target.closest(".jb-modal") && e.target.matches("input,select")) setErr(e.target, "");
  });
  // 西元年只能輸入數字
  document.addEventListener("input", e => {
    if (e.target.matches('.jb-modal input[inputmode="numeric"]')) e.target.value = e.target.value.replace(/\D/g, "");
  });

  // 必填
  function checkRequired(form) {
    let first = null;
    $$("[required]", form).forEach(c => {
      if (c.value.trim()) return;
      setErr(c, c.tagName === "SELECT" ? `請選擇${labelOf(c)}` : c.matches(".rs-input--combo") ? `請選擇或輸入${labelOf(c)}` : `請輸入${labelOf(c)}`);
      first = first || c;
    });
    // 必選群組（至少勾一項）
    $$("[data-required]", form).forEach(g => {
      if ($("input:checked", g)) return;
      const first_ = $("input", g);
      setErr(first_, g.getAttribute("role") === "radiogroup" ? `請選擇${labelOf(first_)}` : `請至少選擇一項${labelOf(first_)}`);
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
  function openModal(dlg, from, keepOpener) {
    if (!keepOpener) opener = from || document.activeElement;
    delete dlg.dataset.saved;
    dlg._snap = state($("form", dlg));
    dlg.showModal();
    document.body.style.overflow = "hidden";
    const body = $(".jb-modal__body", dlg);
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
  $$(".jb-modal").forEach(dlg => {
    const form = $("form", dlg);
    $$("[data-close]", dlg).forEach(b => b.addEventListener("click", () => dlg.close()));
    // 點背景：要連續按下與放開都在背景上才算（避免選取文字時拖出視窗誤關）
    dlg.addEventListener("mousedown", e => (dlg._bd = e.target === dlg));
    dlg.addEventListener("click", e => {
      if (e.target === dlg && dlg._bd) tryClose(dlg);
    });
    dlg.addEventListener("cancel", e => {
      if (isDirty(dlg)) {
        e.preventDefault();
        askLeave(dlg);
      }
    });
    dlg.addEventListener("close", () => {
      document.body.style.overflow = $(".jb-modal[open]") ? "hidden" : "";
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
        updateCompletion();
        if (form.dataset.kind !== "leave") touchUpdated();
      }
    });
  });
  $$("[data-modal]").forEach(btn =>
    btn.addEventListener("click", () => openModal(document.getElementById(btn.dataset.modal), btn))
  );

  /* ───── 未儲存提醒 ───── */
  // 目前表單內容的快照（開啟時記一次，之後比對是否有修改）
  function state(form) {
    const o = [];
    $$("input, select", form).forEach(c => {
      if (c.type === "file" || c.closest("#w-dists") || c.id === "w-city") return;
      o.push(c.type === "checkbox" || c.type === "radio" ? c.checked : c.value);
    });
    if (form.dataset.kind === "wish") o.push(locDraft);
    if (form.dataset.kind === "cert") o.push(fileName);
    return JSON.stringify(o);
  }
  const isDirty = dlg => !["del", "leave"].includes($("form", dlg).dataset.kind) && dlg._snap !== undefined && state($("form", dlg)) !== dlg._snap;
  let leaveFor = null;
  function askLeave(dlg) {
    leaveFor = dlg;
    openModal($("#m-leave"), null, true);
    $("#leave-stay").focus();
  }
  function tryClose(dlg) {
    if (isDirty(dlg)) askLeave(dlg);
    else dlg.close();
  }
  $("#leave-discard").addEventListener("click", () => {
    const target = leaveFor;
    leaveFor = null;
    $("#m-leave").close();
    if (target) target.close(); // 未儲存 → close 事件會把表單還原
  });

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
  $$(".jb-modal form").forEach(form => {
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
      toast("已儲存", "資料已更新", "success");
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
      toast("已儲存", "期望職務已更新", "success");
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
      toast("已儲存", "聯絡方式已更新", "success");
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
      toast("已儲存", editing ? "工作經歷已更新" : "工作經歷已新增", "success");
      return true;
    },

    edu(form) {
      clearErrs(form);
      let bad = checkRequired(form);
      const state = $("input[name=state]:checked", form);
      const a = ym(form, "y1", "m1", "開始");
      const b = ym(form, "y2", "m2", "結束");
      bad = bad || a.bad || b.bad;
      if (!bad && !a.v) {
        setErr(F(form, "y1"), "請輸入開始日期");
        bad = F(form, "y1");
      }
      if (!bad && state && state.value !== "就學中" && !b.v) {
        setErr(F(form, "y2"), "請輸入結束日期");
        bad = F(form, "y2");
      }
      if (!bad && a.n && b.n && b.n < a.n) {
        setErr(F(form, "y2"), "結束日期不可早於開始日期");
        bad = F(form, "y2");
      }
      if (bad) return bad.focus(), false;
      const editing = saveItem(edus, form, {
        school: F(form, "school").value.trim(),
        major: F(form, "major").value.trim(),
        level: F(form, "level").value,
        state: state.value,
        region: $("input[name=region]:checked", form).value,
        inService: $("input[name=inService]", form).checked,
        y1: F(form, "y1").value, m1: F(form, "m1").value,
        y2: F(form, "y2").value, m2: F(form, "m2").value
      });
      renderEdus();
      toast("已儲存", editing ? "學歷已更新" : "學歷已新增", "success");
      return true;
    },

    // 尚未儲存提醒：繼續編輯＝只關掉提醒
    leave() {
      leaveFor = null;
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
      toast("已儲存", editing ? "證照已更新" : "證照已新增", "success");
      return true;
    }
  };

  /* ───── 期望職務：工作地點（左選縣市、右複選鄉鎮市區，可跨縣市，最多 5 項）───── */
  const MAX_LOC = 5;
  let locSaved = [["桃園市", "桃園區"], ["桃園市", "八德區"], ["桃園市", "中壢區"]];
  let locDraft = locSaved.map(x => x.slice());
  // 依縣市分組：桃園市桃園區/八德區、新竹縣竹北市
  function locText(list) {
    const by = new Map();
    list.forEach(([c, d]) => by.set(c, [...(by.get(c) || []), d]));
    return [...by].map(([c, ds]) => c + ds.join("/")).join("、");
  }
  const citiesBox = $("#w-cities"), distBox = $("#w-dists");
  function buildCities() {
    citiesBox.replaceChildren(
      ...Object.keys(CITIES).map(c => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "rs-pick__city";
        b.dataset.city = c;
        b.setAttribute("role", "option");
        b.append(mkText("span", "", c), mkText("span", "rs-pick__n", ""));
        return b;
      })
    );
  }
  // 切換縣市：重畫右側鄉鎮市區
  function renderDists() {
    const city = $("#w-city").value;
    $("#w-pick-head").textContent = city;
    distBox.replaceChildren(
      ...["全區", ...(CITIES[city] || [])].map(d => {
        const label = document.createElement("label");
        label.className = "jb-check" + (d === "全區" ? " rs-pick__all" : "");
        const input = document.createElement("input");
        input.type = "checkbox";
        input.value = d;
        label.append(input, mkText("span", "", d));
        return label;
      })
    );
    distBox.scrollTop = 0;
    renderLoc();
  }
  // 同步勾選、已選標籤、各縣市已選數量、上限
  function renderLoc() {
    const city = $("#w-city").value;
    const full = locDraft.length >= MAX_LOC;
    $$(".rs-pick__city", citiesBox).forEach(b => {
      const n = locDraft.filter(x => x[0] === b.dataset.city).length;
      b.classList.toggle("is-current", b.dataset.city === city);
      b.setAttribute("aria-selected", String(b.dataset.city === city));
      $(".rs-pick__n", b).textContent = n || "";
    });
    const inCity = locDraft.filter(x => x[0] === city);
    const allOn = inCity.some(x => x[1] === "全區");
    $$("input", distBox).forEach(i => {
      const on = locDraft.some(x => x[0] === city && x[1] === i.value);
      i.checked = on;
      if (i.value === "全區") i.disabled = !on && locDraft.length - inCity.length + 1 > MAX_LOC; // 全區會取代該縣市已選的區
      else i.disabled = full && !on && !allOn; // 已選全區時，改點單一區＝以該區取代全區
    });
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
    hint.textContent = `已選擇：${locDraft.length}／${MAX_LOC}` + (full ? "（已達上限，請先取消其他地區）" : "");
    hint.classList.toggle("is-max", full);
  }
  citiesBox.addEventListener("click", e => {
    const b = e.target.closest(".rs-pick__city");
    if (!b) return;
    $("#w-city").value = b.dataset.city;
    renderDists();
  });
  distBox.addEventListener("change", e => {
    const city = $("#w-city").value, d = e.target.value;
    if (e.target.checked) {
      if (d === "全區") {
        // 全區＝整個縣市算 1 項，取代該縣市已選的各區
        const rest = locDraft.filter(x => x[0] !== city);
        if (rest.length >= MAX_LOC) { e.target.checked = false; return; }
        locDraft = [...rest, [city, "全區"]];
      } else {
        locDraft = locDraft.filter(x => !(x[0] === city && x[1] === "全區"));
        if (locDraft.length >= MAX_LOC) { e.target.checked = false; return renderLoc(); }
        locDraft.push([city, d]);
      }
    } else locDraft = locDraft.filter(x => !(x[0] === city && x[1] === d));
    renderLoc();
  });
  $("#w-chips").addEventListener("click", e => {
    const b = e.target.closest(".rs-chip");
    if (!b) return;
    locDraft = locDraft.filter(x => !(x[0] === b.dataset.city && x[1] === b.dataset.dist));
    renderLoc();
  });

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
      return toast("不支援的格式", "大頭照僅支援 PNG、JPG、JPEG", "warning");
    if (avUrl) URL.revokeObjectURL(avUrl);
    avUrl = URL.createObjectURL(f); // TODO：串接後端上傳
    avImg.src = avUrl;
    avImg.hidden = false;
    avBtn.classList.add("has-photo");
    touchUpdated();
    toast("已更新", "大頭照已更新", "success");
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
          [e.level, e.inService ? "在職專班" : "", e.state, e.region === "國外" ? "國外" : ""].filter(Boolean).join("・")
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
      if (!el.name || el.type === "file") return;
      if (el.type === "radio") el.checked = data[el.name] === el.value;
      else if (el.type === "checkbox") el.checked = !!data[el.name];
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
    $(".jb-modal__title", dlg).textContent = (isNew ? "新增" : "編輯") + cfg[2];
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
      toast("已刪除", `${noun}已刪除`, "success");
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
    if (file.size > 20 * 1024 * 1024) return toast("檔案過大", "檔案請小於 20 MB", "warning");
    if (!/\.(pdf|jpe?g|png|gif)$/i.test(file.name)) return toast("不支援的格式", "請上傳 PDF、JPG、JPEG、PNG 或 GIF", "warning");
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

  buildCities();
  renderDists();
  renderJobs();
  renderEdus();
  renderCerts();

  updateCompletion();

  /* ───── 履歷完成度：欄位全部填寫才算完成；沒填的選填欄位顯示灰色「未填寫」 ───── */
  function refreshEmpty() {
    $$(".rs-field dd, .rs-row dd").forEach(dd => {
      const t = dd.textContent.trim();
      const empty = !t || t === "未填寫";
      if (empty) dd.textContent = "未填寫";
      dd.classList.toggle("is-empty", empty);
    });
  }
  function completion() {
    refreshEmpty();
    const full = sel => !$(`${sel} dd.is-empty`);
    return {
      basic: full("#rs-basic"),
      contact: full("#rs-contact"),
      desiredJob: full("#rs-wish"),
      workExperience: jobs.length > 0,
      education: edus.length > 0,
      certificates: certs.length > 0
    };
  }
  function updateCompletion() {
    const c = completion();
    $$("[data-tag]").forEach(t => (t.hidden = !!c[t.dataset.tag]));
    const done = Object.values(c).filter(Boolean).length;
    const pct = Math.round((done / Object.keys(c).length) * 100);
    $("#rs-pct").textContent = pct;
    $("#rs-bar").style.width = pct + "%";
    $(".rs-bar").setAttribute("aria-valuenow", pct);
  }
  const fmtTime = t => `最後更新：${t.getFullYear()}/${pad(t.getMonth() + 1)}/${pad(t.getDate())} ${pad(t.getHours())}:${pad(t.getMinutes())}`;
  // 每次儲存、刪除、換大頭照都更新「最後更新」
  function touchUpdated() {
    $(".rs-profile__update span").textContent = fmtTime(new Date());
  }

  /* ───── 輸入關鍵字的建議清單（找不到可直接手動輸入）───── */
  function suggest(input, items) {
    const wrap = document.createElement("div");
    wrap.className = "rs-suggest-wrap";
    input.before(wrap);
    wrap.append(input);
    const box = document.createElement("ul");
    box.className = "rs-suggest";
    box.id = "sg-" + input.id;
    box.setAttribute("role", "listbox");
    box.hidden = true;
    wrap.append(box);
    input.setAttribute("role", "combobox");
    input.setAttribute("aria-autocomplete", "list");
    input.setAttribute("aria-controls", box.id);
    input.setAttribute("aria-expanded", "false");
    let shown = [], active = -1;

    const close = () => {
      box.hidden = true;
      active = -1;
      input.setAttribute("aria-expanded", "false");
      input.removeAttribute("aria-activedescendant");
    };
    const norm = t => t.toLowerCase().replace(/台/g, "臺"); // 台/臺視為相同
    const mark = (li, text, q) => {
      const i = norm(text).indexOf(q);
      if (!q || i < 0) return void (li.textContent = text);
      const m = document.createElement("mark");
      m.textContent = text.slice(i, i + q.length);
      li.append(text.slice(0, i), m, text.slice(i + q.length));
    };
    const pick = v => {
      input.value = v;
      input.dispatchEvent(new Event("input", { bubbles: true }));
      close();
    };
    const setActive = i => {
      active = i;
      $$(".rs-suggest__item", box).forEach((li, k) => li.classList.toggle("is-active", k === i));
      if (i >= 0) {
        input.setAttribute("aria-activedescendant", box.children[i].id);
        box.children[i].scrollIntoView({ block: "nearest" });
      }
    };
    function render() {
      const q = norm(input.value.trim());
      // 排序：開頭符合 > 去掉「國立/私立/市立」後開頭符合 > 其他包含；不再偏向國立
      const rank = x => {
        const n = norm(x);
        return n.startsWith(q) ? 0 : n.replace(/^(國立|私立|市立|縣立|臺北市立|新北市立)/, "").startsWith(q) ? 1 : 2;
      };
      shown = q
        ? items
            .filter(x => norm(x).includes(q))
            .sort((a, b) => rank(a) - rank(b))
            .slice(0, 50)
        : items.slice(0, 50);
      box.replaceChildren(
        ...shown.map((x, i) => {
          const li = document.createElement("li");
          li.className = "rs-suggest__item";
          li.id = `${box.id}-${i}`;
          li.setAttribute("role", "option");
          mark(li, x, q);
          li.addEventListener("mousedown", e => e.preventDefault()); // 不要讓輸入框失去焦點
          li.addEventListener("click", () => pick(x));
          return li;
        })
      );
      if (q && !shown.length) box.append(mkText("li", "rs-suggest__hint", "沒有符合的選項，可以直接輸入"));
      active = -1;
      box.hidden = !box.children.length;
      input.setAttribute("aria-expanded", String(!box.hidden));
    }
    input.addEventListener("focus", render);
    input.addEventListener("input", render);
    input.addEventListener("blur", close);
    input.addEventListener("keydown", e => {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        if (box.hidden) render();
        if (!shown.length) return;
        setActive(e.key === "ArrowDown" ? (active + 1) % shown.length : (active - 1 + shown.length) % shown.length);
      } else if (e.key === "Enter" && !box.hidden && active >= 0) {
        e.preventDefault();
        pick(shown[active]);
      } else if (e.key === "Escape" && !box.hidden) {
        e.preventDefault(); // 先關建議清單，不要連視窗一起關
        e.stopPropagation();
        close();
      }
    });
  }
  $$("[data-suggest]").forEach(i => suggest(i, LISTS[i.dataset.suggest] || []));

  /* ───── 讀取目前登入帳號的履歷（data/accounts.json 的 resume 欄位，例如 data/resumes/u-staff.json）─────
     讀不到時（例如直接用 file:// 開啟）就沿用頁面上的範例內容 */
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
      if (!isNaN(t)) text(".rs-profile__update span", fmtTime(t));
    }

    // 基本資料
    const b = d.basic;
    if (b) {
      const f = $("#m-basic form");
      setVal("b-nation", b.nationality);
      // 身分證字號：純檢視（來自帳號管理），不在彈窗編輯
      $("#v-id").textContent = b.idNumber || "未填寫";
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
      setChecks("v-stay", w.needLodging == null ? [] : [yn(w.needLodging)]); // null＝尚未填寫
      setChecks("v-study", w.planFurtherStudy == null ? [] : [yn(w.planFurtherStudy)]);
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
        return { school: e.school, major: e.major || "", level: e.level || "", state: e.status || "", region: e.region || "", inService: !!e.inService, y1, m1, y2, m2 };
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

    updateCompletion();
  }

  (window.JBUser ? JBUser.loadResume() : Promise.resolve(null))
    .then(d => (d ? applyData(d) : Promise.reject("沒有登入帳號或履歷檔")))
    .catch(err => console.warn("履歷資料讀取失敗，改用頁面範例內容：", err));

})();
