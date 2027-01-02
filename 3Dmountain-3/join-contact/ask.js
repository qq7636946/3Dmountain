/* 聯絡我們的表單（2027-01-02 第四版）：主題下拉選單、欄位檢查，和天上的水滴互相有反應。
   表單還沒有接後台：按送出只會檢查欄位，不會真的寄出去。要接的時候，在 send() 裡把 data 送到後台，成功再加上 is-sent。
   主題直接在 HTML 的 <li role="option"> 增減；data-tip ＝ 選了這一項，「想說的話」裡的提示。 */
export function ask(P) {
  const $ = s => document.querySelector(s), form = $("#ask"), root = document.documentElement, sky = () => P()?.scene, msg = form.querySelector('[name="message"]'), done = form.querySelector("[data-sent-topic]");

  /* ---------- 下拉選單：滑鼠、手指、鍵盤（上下、Home、End、Enter、Esc、打字找）都能用；清單裡那顆水珠會滑到指著的那一項 ---------- */
  const box = form.querySelector("[data-pick]"), btn = box.querySelector("button"), list = box.querySelector("[role=listbox]"), face = box.querySelector("[data-pick-v]"), val = box.querySelector("input"), opts = [...list.querySelectorAll("[role=option]")], dewdrop = box.querySelector(".pick-dew"); let open = false, cur = 0, way = 1, typed = "", tt = 0;
  box.classList.add("is-live");      // 程式有跑：清單收起來，點了才開
  opts.forEach((o, i) => { o.id ||= "pick-" + i; });
  const mark = i => { cur = (i + opts.length) % opts.length; opts.forEach((o, n) => o.classList.toggle("is-at", n === cur)); btn.setAttribute("aria-activedescendant", opts[cur].id); dewdrop.style.translate = `0 ${opts[cur].offsetTop + opts[cur].offsetHeight / 2}px`; };
  const show = v => { if (v === open) return; open = v; box.classList.toggle("is-open", v); btn.setAttribute("aria-expanded", v); if (v) mark(Math.max(0, opts.findIndex(o => o.getAttribute("aria-selected") === "true"))); else btn.removeAttribute("aria-activedescendant"); };
  const pick = (i, wind) => { const o = opts[i], v = o.dataset.v || o.textContent.trim(), same = val.value === v; opts.forEach((q, n) => q.setAttribute("aria-selected", n === i)); val.value = v; if (msg && o.dataset.tip) msg.placeholder = o.dataset.tip; if (done) done.textContent = v; if (same) return face.textContent = v; if (wind) { face.animate({ opacity: [1, 0], translate: ["0", "0 -7px"] }, { duration: 130, easing: "ease-in" }).finished.then(() => { face.textContent = v; face.animate({ opacity: [0, 1], translate: ["0 7px", "0"] }, { duration: 300, easing: "cubic-bezier(.16, 1, .3, 1)" }); }); sky()?.gust((way = -way) * .085); } else face.textContent = v; };      // 換主題：天上吹過一陣風
  btn.addEventListener("click", () => show(!open)); list.addEventListener("click", e => { const i = opts.indexOf(e.target.closest("[role=option]")); if (i >= 0) { pick(i, true); show(false); btn.focus({ preventScroll: true }); } });
  list.addEventListener("pointermove", e => { const i = opts.indexOf(e.target.closest("[role=option]")); if (i >= 0 && i !== cur) mark(i); }); document.addEventListener("pointerdown", e => { if (open && !box.contains(e.target)) show(false); }); btn.addEventListener("blur", e => { if (!box.contains(e.relatedTarget)) show(false); }); list.addEventListener("pointerdown", e => e.preventDefault());
  btn.addEventListener("keydown", e => {
    const k = e.key; if (k === "Tab") return show(false); if (k === "Escape" && open) { e.stopPropagation(); return show(false); }
    if (["ArrowDown", "ArrowUp", "Home", "End", "Enter", " "].includes(k)) { e.preventDefault(); e.stopPropagation(); if (!open) return show(true); if (k === "Enter" || k === " ") { pick(cur, true); show(false); } else mark(k === "Home" ? 0 : k === "End" ? opts.length - 1 : cur + (k === "ArrowDown" ? 1 : -1)); }
    else if (k.length === 1) { clearTimeout(tt); typed += k; tt = setTimeout(() => { typed = ""; }, 700); const i = opts.findIndex(o => o.textContent.trim().startsWith(typed)); if (i >= 0) { show(true); mark(i); } }
  });
  const q = new URLSearchParams(location.search).get("topic"), want = { join: "加入我們", invest: "投資提案", partner: "策略合作", campus: "產業與學術", media: "媒體聯繫" }[q] || q; pick(Math.max(0, opts.findIndex(o => (o.dataset.v || o.textContent.trim()) === want)), false);

  /* 毛玻璃邊上跟著滑鼠走的一點光 */
  form.addEventListener("pointermove", e => { if (e.pointerType !== "mouse") return; const r = form.getBoundingClientRect(); form.style.setProperty("--fx", `${Math.round(e.clientX - r.left)}px`); form.style.setProperty("--fy", `${Math.round(e.clientY - r.top)}px`); }, { passive: true });

  /* ---------- 直的手機：表單就在畫面中間，打字的時候先停住畫面；橫放或很矮的手機放不下，按按鈕從下面升起 ---------- */
  const small = matchMedia("(max-height: 519.98px)"), inline = matchMedia("(max-width: 760px) and (min-height: 520px)"); let typing = false;
  const sheet = v => { if (!small.matches && v) return; root.classList.toggle("is-form", v); dispatchEvent(new Event(v ? "ui-hold" : "ui-free")); if (v) { form.scrollTop = 0; $(".shut").focus({ preventScroll: true }); } else $(".ask").focus({ preventScroll: true }); };
  $(".ask").addEventListener("click", e => { e.preventDefault(); sheet(true); }); $(".shut").addEventListener("click", () => sheet(false));
  addEventListener("keydown", e => { if (e.key === "Escape" && root.classList.contains("is-form")) sheet(false); });
  const type = v => { if (v !== typing) { typing = v; dispatchEvent(new Event(v ? "ui-hold" : "ui-free")); } }, field = e => e?.matches?.("input,textarea") && form.contains(e);
  form.addEventListener("focusin", e => { if (inline.matches && field(e.target)) type(true); }); form.addEventListener("focusout", () => setTimeout(() => { if (typing && !field(document.activeElement)) type(false); }, 60));
  for (const k of ["touchstart", "touchmove", "wheel"]) form.addEventListener(k, e => { if (root.classList.contains("is-form")) e.stopPropagation(); }, { passive: true });

  /* ---------- 欄位：點進去、打字，卡片旁邊的水滴會輕輕讓開 ---------- */
  const near = (el, v) => { const r = form.getBoundingClientRect(), q = el.getBoundingClientRect(); sky()?.nudge(r.left + r.width * .04, q.top + q.height * .6, v, .30); };
  const fill = e => e.closest(".f")?.classList.toggle("has-val", !!e.value.trim()), bad = e => { const f = e.closest(".f"), v = e.value.trim(), ok = e.required ? v && (e.type !== "email" || /^\S+@\S+\.\S+$/.test(v)) : true; f?.classList.toggle("is-bad", !ok); e.setAttribute("aria-invalid", !ok); return !ok; };
  form.querySelectorAll(".f :is(input,textarea)").forEach(el => { fill(el); el.addEventListener("focus", () => near(el, .07)); el.addEventListener("blur", () => fill(el)); });
  form.addEventListener("input", e => { fill(e.target); if (e.target.closest(".f.is-bad")) bad(e.target); near(e.target, .035); });
  form.addEventListener("submit", e => { e.preventDefault(); const L = [...form.querySelectorAll("input[required],textarea[required]")].filter(bad); if (L.length) return L[0].focus(); send(new FormData(form)); });
  function send(data) { form.classList.add("is-sent"); form.querySelector(".sent strong").focus(); sky()?.gather(); }      // 送出：天上的水滴收成一顆，往雲海深處飛去
  form.querySelector("[data-again]").addEventListener("click", () => form.classList.remove("is-sent"));
}
