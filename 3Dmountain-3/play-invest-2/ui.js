/* 投資項目的介面（2026-12-29）：和首頁 index-v5-live-card2.html 同一套，樣子在 ui.css。
   這裡蓋出中間的膠囊、左邊刻度尺、右邊圓盤、水聲、手機的膠囊，並管選單、滑鼠的光、環境水聲。
   站名寫在 HTML 每個 <section class="st"> 的 data-name（中文）、data-en（英文）；站數自己會算。
   走到哪裡由 page.js 每一格告訴它（flow、index、view），按了什麼就叫 __PAGE__。值沒變就不寫，手停了什麼都不做。 */
window.GO_UI = (() => {
  "use strict";
  const HERE = document.currentScript.src;
  const doc = document, root = doc.documentElement, W = window, nap = ms => new Promise(r => setTimeout(r, ms)), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mq = s => matchMedia(s).matches;
  const all = [...doc.querySelectorAll(".st")].map(s => ({ id: s.id, zh: s.dataset.name || s.getAttribute("aria-label"), en: s.dataset.en || "" })), N = all.length, LAST = N - 1, two = i => String(i).padStart(2, "0"), still = mq("(prefers-reduced-motion: reduce)");
  const svg = d => `<svg viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="${d}"/></svg>`, PREV = svg("M9.8 3.8 5.6 8l4.2 4.2"), NEXT = svg("M6.2 3.8 10.4 8l-4.2 4.2"), BEAT = `<span class="ux-beat" aria-hidden="true"><i></i><i></i><i></i><i></i></span>`;
  const box = doc.createElement("div"); box.id = "ux"; box.style.setProperty("--n", N);
  box.innerHTML = `<i class="ux-lid" aria-hidden="true"></i><i class="ux-line" aria-hidden="true"></i>
<nav class="ux-nav ux-glass" data-lit aria-label="章節"><button type="button" class="ux-btn ux-orb" data-step="-1" aria-label="上一站">${PREV}</button><button type="button" class="ux-mid" data-here><span class="ux-text"><b class="ux-no">01</b><strong class="ux-zh">${all[0].zh}</strong><i class="ux-sep" aria-hidden="true"></i><small class="ux-en" lang="en">${all[0].en}</small></span><span class="ux-fill" aria-hidden="true"><i></i></span></button><button type="button" class="ux-btn ux-orb" data-step="1" aria-label="下一站">${NEXT}</button></nav>
<nav class="ux-rail" aria-label="投資項目的章節"><i class="ux-axis" aria-hidden="true"><b></b></i><i class="ux-lens ux-orb is-blur" aria-hidden="true"></i><ol class="ux-list">${all.map((s, i) => `<li><a class="ux-node" href="#${s.id}" data-go="${i}" aria-label="${two(i + 1)} ${s.zh}"><span class="ux-gem" aria-hidden="true"><i class="ux-dot"></i><i class="ux-tick"></i></span></a></li>`).join("")}</ol></nav>
<aside class="ux-tele" aria-label="瀏覽進度"><div class="ux-dial" aria-hidden="true"><svg viewBox="0 0 54 54" fill="none"><defs><linearGradient id="uxArc" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#a8e8ff"/><stop offset="100%" stop-color="#fff"/></linearGradient></defs><circle class="bg" cx="27" cy="27" r="26"/><circle class="ticks" cx="27" cy="27" r="22.5" pathLength="100"/><circle class="fg" cx="27" cy="27" r="26" pathLength="100"/></svg><div><b class="ux-cur">01</b><span class="ux-tot">/ ${two(N)}</span></div></div>
<div class="ux-body"><p class="ux-name" lang="en" aria-hidden="true">${all[0].en}</p><div class="ux-track">${all.map((s, i) => `<a class="ux-stop" href="#${s.id}" data-go="${i}" style="--t:${(i * 100 / LAST).toFixed(3)}%" tabindex="-1" aria-label="前往 ${two(i + 1)} ${s.zh}"></a>`).join("")}<div class="ux-way" aria-hidden="true"><i></i><span class="ux-bead ux-orb is-blur"></span></div></div></div>
<p class="ux-flow" aria-hidden="true"><i></i><span lang="en">FLOW</span><span><b>0</b><small>%</small></span></p></aside>
<button type="button" class="ux-sound ico" data-sound data-lit aria-pressed="false" aria-label="環境水聲">${BEAT}</button>
<button type="button" class="ux-hint" data-step="1"><span class="is-wheel">向下滾動</span><span class="is-touch">向上滑動</span>${svg("m3.5 5.5 4.5 5 4.5-5")}</button>
<nav class="ux-pill ux-glass" aria-label="章節"><button type="button" class="ux-btn ux-orb" data-step="-1" aria-label="上一站">${PREV}</button><p><b>01</b><span>${all[0].zh}</span></p><button type="button" class="ux-btn ux-orb" data-step="1" aria-label="下一站">${NEXT}</button></nav>`;
  doc.getElementById("page").after(box);
  const $ = s => box.querySelector(s), $$ = s => [...box.querySelectorAll(s)], bar = $(".ux-nav"), rail = $(".ux-rail"), tele = $(".ux-tele"), now = $(".ux-pill p"), hint = $(".ux-hint"), sets = [$$(".ux-node"), $$(".ux-stop")], steps = $$("[data-step]:not(.ux-hint)");
  const T = { no: $(".ux-no"), zh: $(".ux-zh"), en: $(".ux-en"), cur: $(".ux-cur"), name: $(".ux-name"), fill: $(".ux-fill > i"), axis: $(".ux-axis b"), way: $(".ux-way > i"), bead: $(".ux-bead"), arc: $(".ux-dial .fg"), flow: $(".ux-flow b") };
  let wayH = 206, at = -1, was = -1, pct = -1, swap = 0, open = false;
  const U = { N };

  /* ---------- 走到哪裡：k ＝ 第幾站（0 … N-1，可以是小數） ---------- */
  U.measure = () => {
    wayH = $(".ux-way").offsetHeight || 206; was = -1; const a = rail.getBoundingClientRect(), b = tele.getBoundingClientRect();
    U.left = a.width ? Math.round(a.right) : 0; U.right = b.width ? Math.round(b.left) : 0;      // 兩側的介面佔到哪裡，字才不會排到它們下面（0 ＝ 沒有顯示）
  };
  U.flow = k => {
    const v = Math.round(clamp(k / LAST) * 2000) / 2000; if (v === was) return; was = v; const f = clamp((v * LAST + .85) / (LAST + .85), .1), z = Math.round(v * 100);
    T.fill.style.transform = `scaleX(${f.toFixed(4)})`; T.axis.style.transform = T.way.style.transform = `scaleY(${v})`; T.bead.style.transform = `translate3d(0,${(v * wayH).toFixed(2)}px,0)`; T.arc.style.strokeDashoffset = (100 - Math.max(4, v * 100)).toFixed(2);
    if (z !== pct) { pct = z; T.flow.textContent = z; now.style.setProperty("--p", Math.round(f * 100) + "%"); }
    hint.classList.toggle("is-on", k < .03);
    index(clamp(Math.round(k), 0, LAST));
  };
  function index(k) {
    if (k === at) return; const had = at >= 0, s = all[k]; at = k;
    for (const L of sets) L.forEach((e, j) => { if (j === k) e.setAttribute("aria-current", "step"); else e.removeAttribute("aria-current"); e.classList.toggle("is-past", j < k); });
    rail.style.setProperty("--sec", k); T.no.textContent = T.cur.textContent = now.firstChild.textContent = two(k + 1); T.zh.textContent = now.lastChild.textContent = s.zh; T.en.textContent = T.name.textContent = s.en;
    for (const b of steps) b.disabled = +b.dataset.step < 0 ? k === 0 : k === LAST;
    if (had) { clearTimeout(swap); for (const e of [bar, tele]) e.classList.remove("is-swap"); requestAnimationFrame(() => { for (const e of [bar, tele]) e.classList.add("is-swap"); }); swap = setTimeout(() => { for (const e of [bar, tele]) e.classList.remove("is-swap"); }, 480); }
  }

  /* ---------- 右上角那一顆：平常開選單；球打開的時候就是關閉的 X ---------- */
  const burger = doc.querySelector(".ux-burger"), nav = doc.getElementById("cm-menu"), glow = nav.querySelector(".cm-glow"); let menuOn = false;
  const label = () => { const x = menuOn || open; burger.setAttribute("aria-label", menuOn ? "關閉選單" : open ? "關閉，回到投資項目" : "選單"); burger.classList.toggle("is-x", x); burger.setAttribute("aria-expanded", menuOn); if (open) burger.removeAttribute("aria-controls"); else burger.setAttribute("aria-controls", "cm-menu"); };
  U.view = v => { if (open === v) return; open = v; box.inert = v || menuOn; label(); };
  burger.addEventListener("click", e => { if (open && !menuOn) W.__PAGE__?.shut(); else { menu(!menuOn); if (menuOn && !e.detail) setTimeout(() => nav.querySelector("ol a").focus(), 60); } if (e.detail) burger.blur(); });

  /* ---------- 全畫面選單：後面是首頁那一片水底岩石（index-v4/ui/deep.js），滑鼠靠近右上角或碰到按鈕才去拿 ---------- */
  let deep = null, held = 0; const G = { x: 0, y: 0, tx: 0, ty: 0, id: 0 }, main = doc.getElementById("page");
  const drift = () => { if (G.id || still) return; const f = () => { G.x += (G.tx - G.x) * .05; G.y += (G.ty - G.y) * .05; glow.style.transform = `translate3d(${G.x.toFixed(1)}px,${G.y.toFixed(1)}px,0)`; G.id = menuOn && Math.abs(G.tx - G.x) + Math.abs(G.ty - G.y) > .6 ? requestAnimationFrame(f) : 0; }; G.id = requestAnimationFrame(f); };
  function menu(v) {
    if (v === menuOn) return; menuOn = v; const r = burger.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, had = nav.classList.contains("is-deep"); let wet = false;
    if (v) { wet = !!deep?.open(x, y); nav.classList.toggle("is-deep", wet); if (!wet) { G.x = innerWidth * .9; G.y = 40; G.tx = innerWidth * .62; G.ty = innerHeight * .4; drift(); } nav.scrollTop = 0; } else if (had) deep?.close(x, y, 820);
    root.classList.toggle("is-menu", v); label(); main.inert = v; box.inert = v || open; clearTimeout(held);
    /* 選單蓋滿以後，後面的海停著不畫；一關就接著動 */
    if (v) held = setTimeout(() => W.dispatchEvent(new Event("ui-hold")), wet ? 1250 : 520); else W.dispatchEvent(new Event("ui-free"));
  }
  U.menu = menu; Object.defineProperty(U, "busy", { get: () => menuOn });
  const wanted = new Promise(r => { const near = e => { if (e.pointerType === "mouse" && e.clientX > innerWidth * .66 && e.clientY < innerHeight * .34) { W.removeEventListener("pointermove", near); r(); } }; W.addEventListener("pointermove", near, { passive: true }); for (const k of ["focus", "pointerdown", "click"]) burger.addEventListener(k, r, { once: true }); });
  if (!still && !mq("(prefers-reduced-transparency: reduce)")) (async () => {
    await wanted; try {
      const cv = Object.assign(doc.createElement("canvas"), { id: "ux-deep", width: 1, height: 1 }); cv.setAttribute("aria-hidden", "true"); nav.before(cv); const gl = cv.getContext("webgl2", { alpha: true, antialias: false, depth: false, stencil: false, powerPreference: "high-performance" }); if (!gl) return cv.remove(); let lent = null;
      const edge = { canvas: cv, box: root, gl, mend() { }, lend(f, look = true) { if (lent || gl.isContextLost()) return false; lent = f; if (look) cv.style.visibility = "visible"; return true; }, back() { if (!lent) return; lent = null; cv.style.visibility = "hidden"; cv.width = cv.height = 1; } }; W.addEventListener("resize", () => lent?.());
      const { createDeep } = await import(new URL("../index-v4/ui/deep.js", HERE)), d = createDeep(edge, { phone: Math.min(innerWidth, innerHeight) < 760, calm: async () => { do await nap(menuOn ? 30 : 120); while (doc.hidden); } });
      if (d && await d.ready) { deep = d; d.gone = () => nav.classList.remove("is-deep"); if (menuOn) { const r = burger.getBoundingClientRect(); if (deep.open(r.left + r.width / 2, r.top + r.height / 2, 1300)) nav.classList.add("is-deep"); } } else cv.remove();
    } catch (e) { console.warn("選單的水底：", e); }
  })();
  nav.addEventListener("pointermove", e => { if (nav.classList.contains("is-deep")) deep?.move(e.clientX, e.clientY); else if (e.pointerType === "mouse") { G.tx = e.clientX; G.ty = e.clientY; drift(); } }, { passive: true });
  nav.addEventListener("pointerdown", e => { if (nav.classList.contains("is-deep")) deep?.drop(e.clientX, e.clientY); }, { passive: true });

  /* ---------- 首頁：從哪個首頁來就回哪個 ---------- */
  const here = location.pathname, dir = here.replace(/[^/]*$/, ""); let home = root.dataset.home || "index.html";
  try { const r = doc.referrer && new URL(doc.referrer), S = sessionStorage; if (r && r.origin === location.origin && r.pathname.replace(/[^/]*$/, "") === dir && /\/index[^/]*\.html$/.test(r.pathname)) S.setItem("fi-home", r.pathname.split("/").pop()); home = S.getItem("fi-home") || home; } catch { }
  for (const a of doc.querySelectorAll("a[data-home]")) a.href = home + a.dataset.home;

  /* ---------- 按下去 ---------- */
  doc.addEventListener("click", e => {
    const t = e.target.closest?.("#ux [data-go], #ux [data-step], #ux [data-here], [data-sound], .cm-menu a[href]"); if (!t) { if (menuOn && e.target.closest?.(".cm-menu")) menu(false); return; }
    if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; const P = W.__PAGE__;
    if (t.dataset.sound !== undefined) hush();
    else if (t.dataset.step) P?.go(clamp(Math.round(P.u) + +t.dataset.step, 0, LAST));
    else if (t.dataset.here !== undefined) P?.go(at);
    else if (t.dataset.go) { e.preventDefault(); P?.go(+t.dataset.go); }
    else { const u = new URL(t.href), r = t.getBoundingClientRect(); e.preventDefault(); e.stopImmediatePropagation(); if (u.pathname === here) { menu(false); if (P) P.goto(u.hash); else scrollTo(0, 0); } else if (W.__TURN__?.go) W.__TURN__.go(u.href, { x: e.detail ? e.clientX : r.x + r.width / 2, y: e.detail ? e.clientY : r.y + r.height / 2 }); else location.href = u.href; }
    if (e.detail) t.blur();
  }, true);
  /* 選單打開時：滾輪、手勢、按鍵不傳到後面；Tab 只在這裡繞；Esc 關閉 */
  for (const k of ["wheel", "touchstart", "touchmove"]) W.addEventListener(k, e => { if (!menuOn) return; e.stopImmediatePropagation(); if (k !== "touchstart" && nav.scrollHeight <= nav.clientHeight + 1 && e.cancelable) e.preventDefault(); }, { capture: true, passive: false });
  W.addEventListener("keydown", e => {
    if (!menuOn || e.altKey || e.ctrlKey || e.metaKey) return; e.stopImmediatePropagation(); if (e.key === "Escape") { e.preventDefault(); menu(false); return burger.focus(); }
    const d = e.key === "Tab" ? (e.shiftKey ? -1 : 1) : { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (!d) return; const f = [burger, ...nav.querySelectorAll("a[href], button")].filter(n => n.getClientRects().length), i = f.indexOf(doc.activeElement); e.preventDefault(); f[i < 0 ? (d > 0 ? 1 : f.length - 1) : (i + d + f.length) % f.length].focus();
  }, true);
  W.addEventListener("pageshow", e => { if (e.persisted) menu(false); });

  /* ---------- 環境水聲（和首頁同一支）：按了才載、才響 ---------- */
  let water = null, loud = false;
  async function hush() { loud = !loud; for (const b of doc.querySelectorAll("[data-sound]")) b.setAttribute("aria-pressed", loud); try { water ||= await import(new URL("../index-v4/life/sound.js", HERE)); water.where("under"); await water.sound(loud); } catch (e) { console.warn("聲音：", e.message); } }

  /* ---------- 滑鼠：玻璃裡跟著走的光、小圓圈 ---------- */
  let lit = null, lr = null; W.addEventListener("pointermove", e => { if (e.pointerType !== "mouse") return; const b = e.target.closest?.("[data-lit], .btn, .ico") || null; if (b !== lit) { lit?.classList.remove("is-lit"); lit = b; if (b) { lr = b.getBoundingClientRect(); b.classList.add("is-lit"); } } if (b) { b.style.setProperty("--x", Math.round(e.clientX - lr.left) + "px"); b.style.setProperty("--y", Math.round(e.clientY - lr.top) + "px"); } }, { passive: true });
  if (mq("(hover: hover) and (pointer: fine)") && !still) {
    const cur = doc.createElement("div"); cur.className = "cm-cursor"; cur.setAttribute("aria-hidden", "true"); cur.innerHTML = "<i></i><i></i>"; doc.body.append(cur); const [o, dot] = cur.children, C = { x: 0, y: 0, rx: 0, ry: 0, s: 1, hot: false, on: false }; let id = 0, last = 0;
    const run = t => { const dt = Math.min(.05, (t - last) / 1000 || .016), k = 1 - Math.exp(-dt * 13.4), to = C.hot ? 1.5 : 1; last = t; C.rx += (C.x - C.rx) * k; C.ry += (C.y - C.ry) * k; C.s += (to - C.s) * k; o.style.transform = `translate3d(${C.rx.toFixed(1)}px,${C.ry.toFixed(1)}px,0) scale(${C.s.toFixed(3)})`; dot.style.transform = `translate3d(${C.x}px,${C.y}px,0)`; id = Math.abs(C.x - C.rx) + Math.abs(C.y - C.ry) + Math.abs(to - C.s) * 40 > .4 ? requestAnimationFrame(run) : 0; };
    W.addEventListener("pointermove", e => { if (e.pointerType !== "mouse") return; C.x = e.clientX; C.y = e.clientY; if (!C.on) { C.on = true; C.rx = C.x; C.ry = C.y; cur.classList.add("is-on"); } const b = e.target.closest?.("a, button"), g = !!e.target.closest?.(".btn, .ico, .cm-menu li, .ux-glass"); C.hot = !g && (!!b || root.classList.contains("on-ball")); cur.classList.toggle("is-hot", C.hot); cur.classList.toggle("is-glass", g); if (!id) { last = performance.now(); id = requestAnimationFrame(run); } }, { passive: true });
    root.addEventListener("pointerleave", () => { C.on = false; cur.classList.remove("is-on"); });
  }
  label(); U.measure(); U.flow(0); return U;
})();
