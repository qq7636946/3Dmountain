/* 聯繫提案頁的表單、四顆水滴互動、動態主題引導與新竹圖釘標記（2027-01-02 第三版）。
   表單還沒有接後台：按送出只會檢查欄位，不會真的寄出去。要接的時候，在 send() 裡把 data 送到後台，成功再加上 is-sent。 */
const PROMPTS = {
  "投資提案": "簡述團隊領域、發展階段與核心構想…",
  "策略合作": "分享您設想的合作方向與切入契機…",
  "產業與學術": "分享研究主題、技術轉譯或產學交流構想…",
  "媒體聯繫": "請留下媒體名稱、採訪主題與預計時程…",
  "加入我們": "分享感興趣的領域（量化研究／工程／投資）與背景簡介…"
};

export function contact(P) {
  const $ = s => document.querySelector(s), form = $("#ask"), root = document.documentElement;
  const msg = form.querySelector('[name="message"]'), tag = form.querySelector("[data-topic-tag]"), sentTopic = form.querySelector("[data-sent-topic]");
  const syncTopic = (t, ripple = false) => {
    if (msg && PROMPTS[t]) msg.placeholder = PROMPTS[t];
    if (tag) tag.textContent = t;
    if (ripple) P()?.scene?.pulse?.();
  };
  const pick = (t, ripple = false) => {
    const r = form.querySelector(`[name=topic][value="${t}"]`);
    if (r) { r.checked = true; syncTopic(r.value, ripple); }
  };

  const cur = form.querySelector("[name=topic]:checked");
  if (cur) syncTopic(cur.value, false);
  const q = new URLSearchParams(location.search).get("topic");
  if (q) pick({ join: "加入我們", invest: "投資提案", partner: "策略合作", campus: "產業與學術", media: "媒體聯繫" }[q] || q, false);

  form.addEventListener("change", e => {
    if (e.target.name === "topic") syncTopic(e.target.value, true);
  });

  /* 毛玻璃表單跟隨滑鼠的柔光邊緣 */
  form.addEventListener("pointermove", e => {
    if (e.pointerType !== "mouse") return;
    const r = form.getBoundingClientRect();
    form.style.setProperty("--fx", `${Math.round(e.clientX - r.left)}px`);
    form.style.setProperty("--fy", `${Math.round(e.clientY - r.top)}px`);
  }, { passive: true });

  const small = matchMedia("(max-width: 760px), (max-height: 520px) and (min-aspect-ratio: 1/1)");
  const sheet = v => {
    if (!small.matches && v) return;
    root.classList.toggle("is-form", v);
    dispatchEvent(new Event(v ? "ui-hold" : "ui-free"));
    if (v) { form.scrollTop = 0; $(".shut").focus({ preventScroll: true }); }
    else $(".ask").focus({ preventScroll: true });
  };
  $(".ask").addEventListener("click", e => { e.preventDefault(); sheet(true); });
  $(".shut").addEventListener("click", () => sheet(false));
  addEventListener("keydown", e => { if (e.key === "Escape" && root.classList.contains("is-form")) sheet(false); });
  for (const k of ["touchstart", "touchmove", "wheel"]) form.addEventListener(k, e => { if (root.classList.contains("is-form")) e.stopPropagation(); }, { passive: true });

  /* 商務合作四顆水滴：滑過或鍵盤聚焦時聯動 3D 水滴光圈與磁吸，點擊帶入對應主題 */
  document.querySelectorAll(".four a").forEach((a, idx) => {
    const on = () => P()?.scene?.aim?.(idx), off = () => P()?.scene?.aim?.(-1);
    a.addEventListener("pointerenter", on);
    a.addEventListener("pointerleave", off);
    a.addEventListener("focus", on);
    a.addEventListener("blur", off);
    a.addEventListener("click", e => {
      e.preventDefault(); e.stopPropagation(); off();
      pick(a.dataset.topic, true);
      P().goto("#form");
      const kit = form.closest(".kit"), t0 = performance.now();
      (function wait() {
        if (kit.inert && performance.now() - t0 < 4000) return setTimeout(wait, 60);
        small.matches ? sheet(true) : form.querySelector("[name=name]").focus({ preventScroll: true });
      })();
    });
  });

  const syncVal = e => e.closest(".f")?.classList.toggle("has-val", !!e.value.trim());
  const bad = e => {
    const f = e.closest(".f"), v = e.value.trim(), ok = e.required ? v && (e.type !== "email" || /^\S+@\S+\.\S+$/.test(v)) : true;
    f?.classList.toggle("is-bad", !ok); e.setAttribute("aria-invalid", !ok); return !ok;
  };
  form.querySelectorAll(".f :is(input,textarea)").forEach(el => {
    syncVal(el);
    el.addEventListener("focus", () => P()?.scene?.pulse?.());
    el.addEventListener("blur", () => syncVal(el));
  });
  form.addEventListener("input", e => {
    syncVal(e.target);
    if (e.target.closest(".f.is-bad")) bad(e.target);
    P()?.scene?.pulse?.();      // 寫一個字，水滴就起一圈漣漪
  });
  form.addEventListener("submit", e => {
    e.preventDefault();
    const L = [...form.querySelectorAll("input[required],textarea[required]")].filter(bad);
    if (L.length) return L[0].focus();
    send(new FormData(form));
  });
  function send(data) {
    if (sentTopic) sentTopic.textContent = data.get("topic") || "聯繫提案";
    form.classList.add("is-sent");
    form.querySelector(".sent strong").focus();
    P()?.scene?.fall?.();       // 送出：水滴掉進雲裡，再重新凝結
  }
  form.querySelector("[data-again]").addEventListener("click", () => form.classList.remove("is-sent"));

  /* 圖釘旁邊的座標標牌跟著場景裡的水滴；靠近右側刻度圓盤時自動翻到左側，避免窄視窗重疊 */
  const pin = $(".pin"); let was = "";
  return {
    label(m, x, y, r) {
      const o = Math.min(1, Math.max(0, (m - 2.88) / .09));
      const pw = pin.offsetWidth || 168;
      const rightLim = (window.GO_UI?.right || innerWidth - 28) - 14;
      const flip = x + r + 12 + pw > rightLim && x - r - 12 - pw > 16;
      const tx = flip ? x - r - 10 - pw : x + r + 10;
      const k = `${tx | 0},${y | 0},${o.toFixed(2)},${flip ? 1 : 0}`;
      if (k === was) return; was = k;
      pin.classList.toggle("is-flip", flip);
      pin.style.opacity = o;
      pin.style.transform = `translate3d(${tx.toFixed(1)}px,calc(${y.toFixed(1)}px - 50%),0)`;
    }
  };
}
