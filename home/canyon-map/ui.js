/* 峽谷新樣式測試頁：介面（2026-12-24）
   字、玻璃、白外框、位置全部沿用首頁（html[data-u3]），數字從首頁量來，寫在 ui.css。
   這裡只管畫面上的東西；路程、鏡頭、光都在 journey.js：
     journey → 這裡：setLoad setReady setProgress setChapter setPlaces place setFocus setExplore setLook
     這裡 → journey：on.jump on.pick on.hover on.explore on.dial on.look on.sound on.replay
   每一格只寫 transform／opacity，不讀版面。名字、標題的寬度只在開始、字型載好、視窗大小改變時量一次。 */
import { CHAPTERS, PLACES, DIALS, LOOKS } from "./data.js";

const doc = document, root = doc.documentElement, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mq = q => { try { return matchMedia(q).matches; } catch { return false; } }, less = mq("(prefers-reduced-motion: reduce)"), mouse = mq("(hover: hover) and (pointer: fine)");

/* 可以調的數字：秒 */
const T = { wave: .35, stagger: .09, swap: 340, thumbs: 125, grace: 140 };   /* wave＝每一圈晚多少、stagger＝同一圈裡前後差、swap＝舊標題退完才換新的（毫秒）、thumbs＝小圖多久更新（毫秒）、grace＝換站的空檔不急著收卡片（毫秒）*/

/* 左邊五個點 ＝ 這一段路的五站，名字用首頁原有的章節名 */
const STOPS = [["insight", "洞察訊號", "INSIGHT"], ["course", "洞察成流", "DIRECTION"], ["value", "資本向前", "VALUE"], ["perspective", "智匯相連", "CONFLUENCE"], ["ai", "投資策略", "STRATEGIES"]].map(([id, zh, en], i) => ({ id, zh, en, no: "2." + (i + 1) }));
const TITLES = CHAPTERS.filter(c => !c.card), CARDS = CHAPTERS.filter(c => c.card), MARKS = PLACES.filter(p => p.kind !== "range"), placeOf = id => PLACES.find(p => p.id === id) || {};

const svg = (d, box = "0 0 16 16") => `<svg viewBox="${box}" aria-hidden="true" focusable="false">${d[0] === "<" ? d : `<path d="${d}"/>`}</svg>`;
const I = {
  prev: "M10 3 5 8l5 5", next: "m6 3 5 5-5 5", close: "m4 4 8 8M12 4l-8 8", back: "M13 8H3M7 4 3 8l4 4", down: "m3.5 5.5 4.5 5 4.5-5", turn: "M12.9 6.4A5.2 5.2 0 1 0 13.2 9M13.2 3.2v3.4H9.8",
  look: `<circle cx="8" cy="8" r="5.7"/><path d="m10.4 5.6-1.5 3.3-3.3 1.5 1.5-3.3Z"/>`, tune: `<path d="M2.8 5.2h5M11.4 5.2h1.8M2.8 10.8h1.8M8.2 10.8h5"/><circle cx="9.6" cy="5.2" r="1.7"/><circle cx="6.4" cy="10.8" r="1.7"/>`,
  /* 地圖圓點：湖用品牌的水滴標記，四個策略用自己畫的線條小圖 */
  hub: `<path d="M674.5,292.42v23.5s-48.67,5.25-58,55.42c0,0-10.5-64.33,58-78.92Z"/><path d="M674.5,331.88v29.29s-40.5,14.5-38.5,47.5,40.33,35.5,59.67,28.33,46.89-33.89,28.33-76.33c0,0-13.19-27.14-48.17-28.79v-15.21s44.44,3.5,58.28,42.67c13.83,39.17-7.44,82.49-55.94,85.99s-71.51-55.16-45.01-88.66c0,0,14-19.08,41.33-24.79Z"/>`,
  ai: `<path d="m3.9 10.5 1.8-2.3M7.6 7.9l1.3 1M10.7 8.6l1.6-2.7"/><circle cx="3" cy="11.6" r="1.4"/><circle cx="6.5" cy="7.1" r="1.4"/><circle cx="10" cy="9.8" r="1.4"/><circle cx="13" cy="4.7" r="1.4"/>`,
  public: "M2.8 6.3 8 3.1l5.2 3.2M4.4 7.1v4.3M8 7.1v4.3M11.6 7.1v4.3M2.8 13h10.4", private: "M8 13.2V7.4M8 8.8C8 5.9 6.2 4.5 3.3 4.5 3.3 7.4 5 8.8 8 8.8ZM8 7.3c0-2.6 1.6-4 4.6-4 0 2.7-1.6 4-4.6 4Z", derivatives: "M2.6 8h2.6c2.7 0 2.2-3.8 4.9-3.8h2.7M5.2 8c2.7 0 2.2 3.8 4.9 3.8h2.7M11.2 2.5l1.7 1.7-1.7 1.7M11.2 10.1l1.7 1.7-1.7 1.7"
};
const lines = zh => zh.split(/(?<=，)/).map(t => `<span class="cm-l">${t}</span>`).join("");
const item = (id, zh, en, no = "", tag = "button", more = "") => `<${tag} ${tag === "a" ? `href="${id}"` : `type="button" data-go="${id}"`} class="cm-item" ${more}>${no ? `<b aria-hidden="true">${no}</b>` : ""}<span>${zh}</span><small lang="en">${en}</small></${tag}>`;

const HTML = `
<div class="cm-veil" aria-hidden="true"></div><div class="cm-shade" aria-hidden="true"></div>
<div class="cm-marks" role="group" aria-label="地圖上的地方">${MARKS.map(p => `<button type="button" class="cm-mark" data-id="${p.id}" aria-label="${p.zh}"><span class="cm-in"><span class="cm-name"><b>${p.zh}</b><small lang="en" aria-hidden="true">${p.en}</small></span><span class="cm-grow"><i class="cm-disc">${svg(I[p.id] || I.look, p.id === "hub" ? "606 288 145 172" : undefined)}</i></span></span></button>`).join("")}</div>
<div class="cm-titles">${TITLES.map(c => `<div class="cm-title" data-id="${c.id}"><h2 lang="en"><span>${c.en[0]}</span> ${c.en[1]}</h2><p>${lines(c.zh)}</p></div>`).join("")}</div>
<p class="cm-hint"><span class="is-wheel">向下滾動</span><span class="is-touch">向上滑動</span>${svg(I.down)}</p>
<div class="cm-end"><button type="button" class="btn is-turn cm-again">${svg(I.turn)}<span>再看一次</span></button><a class="btn is-next" href="index.html"><span>回到首頁</span>${svg("M3 8h10M9 4l4 4-4 4")}</a></div>
<nav class="cm-bar" aria-label="章節進度"><div class="cm-track cm-ctl"></div><div class="cm-ctl"><div class="cm-num" aria-hidden="true"><svg viewBox="0 0 36 36"><circle class="bg" cx="18" cy="18" r="15"/><circle class="fg" cx="18" cy="18" r="15" pathLength="100"/></svg><span>02</span></div><i class="cm-line" aria-hidden="true"></i>
  ${STOPS.map((s, i) => `<button type="button" class="cm-dot" style="--i:${i}" data-go="${s.id}" aria-label="${s.zh}"><b></b></button>`).join("")}<div class="cm-cap" aria-hidden="true"><canvas width="52" height="88"></canvas></div></div>
  <div class="cm-list cm-pop" data-scroll><div class="cm-pre" aria-hidden="true"><canvas width="608" height="320"></canvas><span></span></div><div class="cm-rows">${STOPS.map(s => item(s.id, s.zh, s.en, s.no, "button", `tabindex="-1"`)).join("")}</div></div></nav>
<button type="button" class="ico cm-sound cm-ctl" aria-pressed="false" aria-label="環境水聲"><span aria-hidden="true"><i></i><i></i><i></i><i></i></span></button>
<section class="cm-card" aria-label="投資策略"><div class="cm-face">${CARDS.map(c => `<article data-id="${c.id}"><h3 lang="en"><span>${c.en[0]}</span> ${c.en[1]}</h3><h4>${placeOf(c.id).zh || ""}</h4><p>${lines(c.zh)}</p></article>`).join("")}</div>
  <div class="cm-foot"><div class="cm-count">${CARDS.map((c, i) => `<span data-id="${c.id}"><b>${i + 1}</b> / ${CARDS.length}</span>`).join("")}</div><button type="button" class="ico" data-step="-1" aria-label="上一個策略">${svg(I.prev)}</button><button type="button" class="ico" data-step="1" aria-label="下一個策略">${svg(I.next)}</button></div><button type="button" class="ico cm-x" aria-label="關閉，回到地圖">${svg(I.close)}</button></section>
<div class="cm-go"><p class="cm-tips" aria-live="polite">${mouse ? "拖曳旋轉・滾輪縮放・點圓點飛過去" : "拖曳旋轉・兩指縮放・點圓點飛過去"}</p><button type="button" class="btn" aria-pressed="false" aria-label="自由探索"><span class="cm-two" aria-hidden="true">${svg(I.look)}${svg(I.back)}</span><span class="cm-two"><span>自由探索</span><span>回到旅程</span></span></button></div>
<button type="button" class="ico cm-tune cm-ctl" aria-expanded="false" aria-label="調整面板">${svg(I.tune)}<span aria-hidden="true">調整面板${mouse ? "（按 P）" : ""}</span></button>
<section class="cm-panel cm-pop" data-scroll aria-label="調整面板"><header><span>調整</span><button type="button" class="ico" data-shut aria-label="關閉調整面板">${svg(I.close)}</button></header>
  <div class="cm-looks" role="group" aria-label="外觀">${Object.entries(LOOKS).map(([k, l]) => `<button type="button" class="cm-chip" data-look="${k}" aria-pressed="false">${l.name}</button>`).join("")}</div>
  <div class="cm-dials">${DIALS.map(g => `<h5>${g.group}</h5>` + g.items.map(([k, zh, a, b, s]) => `<label class="cm-dial-row"><span>${zh}</span><input type="range" data-key="${k}" min="${a}" max="${b}" step="${s}"><output></output></label>`).join("")).join("")}</div>
  <footer><button type="button" class="cm-chip" data-copy>複製數值</button><button type="button" class="cm-chip" data-reset>還原</button></footer></section>`;
const MENU = `<nav class="cm-menu cm-pop" id="cm-menu" data-scroll aria-label="選單">${item("index.html", "首頁", "HOME", "", "a")}${item("news.html", "最新消息", "LATEST NEWS", "", "a")}${item("index.html", "聯絡我們", "CONTACT US", "", "a").replace("cm-item", "cm-item is-phone")}<div class="gap"></div>${STOPS.slice(0, 4).map(s => item(s.id, s.zh, s.en)).join("")}<div class="gap"></div>${CARDS.map(c => item(c.id, placeOf(c.id).zh, c.en.join(" "))).join("")}</nav>`;

export function createUI(on = {}) {
  const tell = (k, ...a) => { try { on[k]?.(...a); } catch (e) { console.error(e); } };
  const ui = doc.getElementById("ui") || doc.body.appendChild(Object.assign(doc.createElement("div"), { id: "ui" }));
  ui.insertAdjacentHTML("beforeend", HTML + MENU); if (root.dataset.cm === "none") delete root.dataset.cm; root.dataset.ui = "load";
  const $ = s => ui.querySelector(s), $$ = s => [...ui.querySelectorAll(s)], S = { ready: false, p: 0, chapter: null, mode: "off", shown: null, focus: null, explore: false, look: "", v: {} };
  const V = { w: innerWidth, h: innerHeight, small: false, bar: 380 };

  /* 自己會停的小馬達：載入的數字、左邊的把手、滑鼠圓圈都在這裡補間，全部到位就不再要下一格 */
  const jobs = new Set; let raf = 0, was = 0;
  const spin = t => { const dt = Math.min(50, t - was || 16); was = t; raf = 0; for (const f of jobs) if (!f(dt)) jobs.delete(f); if (jobs.size) raf = requestAnimationFrame(spin); };
  const run = f => { jobs.add(f); if (!raf) { was = performance.now(); raf = requestAnimationFrame(spin); } }, near = (dt, rate) => 1 - Math.exp(-dt * rate / 1000);

  /* ---------- 載入 ---------- */
  const loader = doc.getElementById("loader"), pct = loader?.querySelector("b"), arc = loader?.querySelector(".fg"), L = { v: 0, to: 0, n: -1 };
  const loading = dt => { L.v += (L.to - L.v) * near(dt, S.ready ? 14 : 6); if (L.to - L.v < .003) L.v = L.to; const n = Math.round(L.v * 100); if (n !== L.n && pct) { L.n = n; pct.textContent = n; arc.style.strokeDashoffset = 100 - n; } if (S.ready && L.v >= 1) open(); return L.v < L.to; };
  function setLoad(f) { L.to = Math.max(L.to, clamp(+f || 0)); run(loading); }
  let opened = false; function open() { if (opened) return; opened = true; measure(); root.dataset.ui = "on"; if (loader) { loader.classList.add("is-done"); setTimeout(() => loader.remove(), 1600); } if (S.p < .012) setTimeout(() => { if (!S.moved) hint.classList.add("is-on"); }, less ? 0 : 1100); }
  function setReady() { if (S.ready) return; S.ready = true; L.to = 1; run(loading); setTimeout(open, 1400); }

  /* ---------- 量一次寬度（不在每一格裡）---------- */
  const bar = $(".cm-bar"), titles = $(".cm-titles"), marks = $(".cm-marks"), M = {}, C = {}; let road = [[0, 62], [1, 62]], zone = null, sizeT = 0;
  for (const el of $$(".cm-mark")) { const p = placeOf(el.dataset.id); M[p.id] = { id: p.id, el, name: el.querySelector(".cm-name"), size: el.querySelector(".cm-grow"), delay: p.wave * T.wave + MARKS.filter(q => q.wave === p.wave).indexOf(p) * T.stagger, w: 160, vis: false, show: false, left: false, under: false, x: "", y: "", k: 0 }; }
  for (const el of $$(".cm-title")) C[el.dataset.id] = { el, box: null };
  function measure() {
    V.w = innerWidth; V.h = innerHeight; V.small = V.w <= 760; V.bar = bar.offsetHeight || 380; const y = k => 62 + (V.bar - 96) * k / 4;
    road = [[0, y(0)], [.15, y(0) + 4], [.29, y(1)], [.41, y(2)], [.55, y(3)], [.66, y(4) - 8], [.9, y(4) + 5], [1, y(4) + 8]]; H.v = -1; if (S.p) run(handle);
    for (const m of Object.values(M)) m.w = m.name.offsetWidth; const base = titles.getBoundingClientRect().bottom;
    for (const c of Object.values(C)) { const w = Math.max(...[...c.el.children].map(n => n.offsetWidth)), h = c.el.offsetHeight; c.box = [(V.w - w) / 2 - 18, base - h - 12, (V.w + w) / 2 + 18, base + 14]; } zone = S.shown ? C[S.shown].box : null;
  }
  addEventListener("resize", () => { clearTimeout(sizeT); sizeT = setTimeout(measure, 120); }); doc.fonts?.ready.then(() => { if (opened) measure(); });

  /* ---------- 路程：左邊的圓圈、把手、小圖 ---------- */
  const ring = $(".cm-num .fg"), cap = $(".cm-cap"), mini = cap.firstChild, pre = $(".cm-pre canvas"), preName = $(".cm-pre span"), dots = $$(".cm-dot"), rows = $$(".cm-rows .cm-item"), H = { v: -1, to: 62 }, hint = $(".cm-hint"), end = $(".cm-end"), go = $(".cm-go"), land = doc.getElementById("land");
  const along = p => { let i = 1; while (i < road.length - 1 && p > road[i][0]) i++; const [a, y] = road[i - 1], [b, z] = road[i]; return y + (z - y) * clamp((p - a) / (b - a)); };
  const handle = dt => { H.to = along(S.p); if (H.v < 0) H.v = H.to; H.v += (H.to - H.v) * near(dt, 7); if (Math.abs(H.to - H.v) < .06) H.v = H.to; cap.style.transform = `translate3d(0,${H.v.toFixed(2)}px,0)`; return H.v !== H.to; };
  /* 小圖直接從 3D 畫面抄一份縮小的（journey 每畫完一格就叫 setProgress，畫面還在）。停著不動時一秒才抄一次 */
  const pic = { at: 0, p: -1 };
  function copy(to) { const w = land.width, h = land.height, a = to.width / to.height; if (!w || !h) return; const sw = Math.min(w, h * a), sh = Math.min(h, w / a); try { (to.ctx ||= to.getContext("2d")).drawImage(land, (w - sw) / 2, (h - sh) / 2, sw, sh, 0, 0, to.width, to.height); } catch { } }
  function setProgress(f) {
    f = clamp(+f || 0); const now = performance.now(), n = Math.round(f * 200), stop = f < .235 ? 0 : f < .365 ? 1 : f < .485 ? 2 : f < .615 ? 3 : 4; S.p = f;
    if (n !== S.ring) { S.ring = n; ring.style.strokeDashoffset = 100 - n / 2; }
    if (stop !== S.stop) { S.stop = stop; [dots, rows].forEach(l => l.forEach((d, i) => i === stop ? d.setAttribute("aria-current", "true") : d.removeAttribute("aria-current"))); preName.textContent = `${STOPS[stop].no} · ${STOPS[stop].zh} · ${STOPS[stop].en}`; }
    if (Math.abs(along(f) - H.v) > .06) run(handle);
    if (f > .012 && !S.moved) moved();
    if (f > .985 !== S.end) end.classList.toggle("is-on", S.end = f > .985);
    const can = S.explore || f > .07 && f < .95; if (can !== S.can) go.classList.toggle("is-on", S.can = can);
    if (land && !V.small && now - pic.at > (Math.abs(f - pic.p) > .0004 || S.explore || S.list ? T.thumbs : 1000)) { pic.at = now; pic.p = f; copy(mini); if (S.list) copy(pre); }
  }
  function moved() { S.moved = true; hint.classList.remove("is-on"); setTimeout(() => hint.remove(), 700); for (const k of ["wheel", "touchmove"]) removeEventListener(k, first, true); }
  const first = () => { if (opened) moved(); }; for (const k of ["wheel", "touchmove"]) addEventListener(k, first, { capture: true, passive: true });

  let listT = 0; const list = v => { if (v !== S.list) bar.classList.toggle("is-open", S.list = v); if (v) pic.at = 0; };
  if (mouse) { bar.addEventListener("pointerenter", () => { clearTimeout(listT); list(true); }); bar.addEventListener("pointerleave", () => { clearTimeout(listT); listT = setTimeout(list, 220, false); }); dots.forEach((d, i) => { d.addEventListener("pointerenter", () => rows[i].classList.add("is-hot")); d.addEventListener("pointerleave", () => rows[i].classList.remove("is-hot")); }); }

  /* ---------- 標題：舊的退完，新的才進來，永遠不會兩個疊在一起 ---------- */
  const shade = $(".cm-shade"); let titleT = 0, free = 0;
  function setChapter(id) { S.chapter = id || null; title(); }
  function title() {
    clearTimeout(titleT); const want = C[S.chapter] ? S.chapter : null, now = performance.now(); shade.classList.toggle("is-on", !!want); if (want === S.shown) return;
    if (S.shown) { C[S.shown].el.classList.remove("is-on"); S.left = S.shown; S.shown = null; zone = null; free = now + T.swap; }
    if (!want) return; if (now < free && want !== S.left) { titleT = setTimeout(title, free - now + 10); return; }
    S.shown = want; zone = C[want].box; C[want].el.classList.add("is-on"); shade.classList.add("is-on");
  }

  /* ---------- 圓點和名字：每一格只搬動 ---------- */
  let waveAt = 0;
  function show(m) { const v = S.mode !== "off" && m.vis && !m.under; if (v === m.show) return; m.show = v; if (v) m.el.style.setProperty("--d", Math.max(0, m.delay - (performance.now() - waveAt) / 1000).toFixed(2) + "s"); m.el.classList.toggle("is-on", v); }
  function setPlaces(mode) { if (mode === S.mode) return; if (S.mode === "off") waveAt = performance.now(); S.mode = mode; marks.classList.toggle("is-names", mode === "names"); marks.inert = mode !== "all"; for (const m of Object.values(M)) show(m); }
  function place(id, x, y, visible, k = 1) {
    const m = M[id]; if (!m) return; m.vis = !!visible;
    if (visible) {
      const far = x + 23 + m.w - V.w, left = !V.small && x > V.w / 2 && far > (m.left ? -56 : -14); if (left !== m.left) { m.left = left; m.el.classList.toggle("is-left", left); }   /* 靠近右邊，名字換到左邊 */
      const a = left ? x - 23 - m.w : V.small ? x - m.w / 2 : x - 24, b = left ? x + 24 : V.small ? x + m.w / 2 : x + 23 + m.w, g = m.under ? 10 : 0; m.under = !!zone && b > zone[0] - g && a < zone[2] + g && y > zone[1] - 20 - g && y < zone[3] + 20 + g;   /* 會壓到下方標題的先收起來 */
      const X = x.toFixed(1), Y = y.toFixed(1); if (X !== m.x || Y !== m.y) { m.x = X; m.y = Y; m.el.style.transform = `translate3d(${X}px,${Y}px,0)`; }
      const s = Math.round((.78 + .22 * clamp(k)) * 50) / 50; if (s !== m.k) { m.k = s; m.size.style.transform = `scale(${s})`; }
    }
    show(m);
  }
  for (const m of Object.values(M)) { m.el.addEventListener("click", () => tell("pick", m.id)); for (const [a, b] of [["pointerenter", "pointerleave"], ["focus", "blur"]]) { m.el.addEventListener(a, () => tell("hover", m.id)); m.el.addEventListener(b, () => tell("hover", null)); } }

  /* ---------- 玻璃卡片 ---------- */
  const card = $(".cm-card"), face = $(".cm-face"), parts = $$(".cm-face article, .cm-count span"); let cardT = 0;
  function setFocus(id) {
    id = M[id] ? id : null; S.focus = id; for (const m of Object.values(M)) m.el.classList.toggle("is-focus", m.id === id); clearTimeout(cardT); const has = CARDS.some(c => c.id === id);
    if (!has) { cardT = setTimeout(() => card.classList.remove("is-open"), T.grace); return; }
    const opening = !card.classList.contains("is-open"); face.classList.toggle("is-cut", opening); for (const n of parts) n.classList.toggle("is-on", n.dataset.id === id); card.classList.add("is-open");
  }
  const isCard = () => CARDS.findIndex(c => c.id === S.focus), step = d => { const i = isCard(); if (i >= 0) tell("pick", CARDS[(i + d + CARDS.length) % CARDS.length].id); };

  /* ---------- 自由探索 ---------- */
  const goBtn = go.lastElementChild;
  function setExplore(v) { v = !!v; if (v === S.explore) return; S.explore = v; root.toggleAttribute("data-explore", v); goBtn.setAttribute("aria-pressed", v); goBtn.setAttribute("aria-label", v ? "回到旅程" : "自由探索"); if (v && !S.moved) moved(); }

  /* ---------- 調整面板 ---------- */
  const panel = $(".cm-panel"), tune = $(".cm-tune"), inputs = $$(".cm-dial-row input"), num = (n, s) => (+n).toFixed(+s >= 1 ? 0 : +s >= .1 ? 1 : 2);
  const paint = n => { n.style.setProperty("--f", ((n.value - n.min) / (n.max - n.min) * 100).toFixed(1) + "%"); n.nextElementSibling.textContent = num(n.value, n.step); };
  function setLook(values = {}, name = S.look) { S.v = { ...values }; S.look = name; for (const n of inputs) if (values[n.dataset.key] != null) { n.value = values[n.dataset.key]; paint(n); } for (const b of $$("[data-look]")) b.setAttribute("aria-pressed", b.dataset.look === name); }
  const wear = k => { setLook(LOOKS[k], k); tell("look", k); }, openPanel = v => { panel.classList.toggle("is-open", v); tune.setAttribute("aria-expanded", v); if (v) menu(false); };
  for (const n of inputs) n.addEventListener("input", () => { paint(n); S.v[n.dataset.key] = +n.value; tell("dial", n.dataset.key, +n.value); });
  async function copyValues(b) {
    const values = {}; for (const n of inputs) values[n.dataset.key] = +num(S.v[n.dataset.key] ?? n.value, n.step); const text = JSON.stringify({ look: S.look, values }); let ok = false;
    try { await navigator.clipboard.writeText(text); ok = true; } catch { const t = Object.assign(doc.createElement("textarea"), { value: text }); t.style.cssText = "position:fixed;opacity:0"; doc.body.append(t); t.select(); try { ok = doc.execCommand("copy"); } catch { } t.remove(); }
    b.textContent = ok ? "已複製" : "無法複製"; clearTimeout(b.t); b.t = setTimeout(() => { b.textContent = "複製數值"; }, 1600);
  }

  /* ---------- 選單、按鈕、鍵盤 ---------- */
  const burger = $(".cm-burger"), nav = $(".cm-menu"), sound = $(".cm-sound");
  function menu(v) { nav.classList.toggle("is-open", v); burger?.setAttribute("aria-expanded", v); if (v) openPanel(false); }
  ui.addEventListener("click", e => {
    const b = e.target.closest("button,a"); if (!b) return; const d = b.dataset; if (e.detail) b.blur();                 /* 用滑鼠按的不留焦點：之後按空白鍵是往前走，不是再按一次 */
    if (d.go) { menu(false); tell("jump", d.go); } else if (d.step) step(+d.step); else if (d.look) wear(d.look); else if ("copy" in d) copyValues(b); else if ("reset" in d) wear(S.look || "blend"); else if ("shut" in d) openPanel(false);
    else if (b === burger) menu(!nav.classList.contains("is-open")); else if (b === tune) openPanel(!panel.classList.contains("is-open")); else if (b === goBtn) tell("explore", !S.explore); else if (b.classList.contains("cm-x")) tell("pick", null); else if (b.classList.contains("cm-again")) tell("replay");
    else if (b === sound) { const v = sound.getAttribute("aria-pressed") !== "true"; sound.setAttribute("aria-pressed", v); tell("sound", v); }
  });
  addEventListener("pointerdown", e => { if (nav.classList.contains("is-open") && !nav.contains(e.target) && !burger?.contains(e.target)) menu(false); }, true);
  /* 在面板、選單裡滾動或拖拉時，不要推動旅程；按鈕上的空白鍵、Enter 只按按鈕 */
  for (const box of $$("[data-scroll]")) for (const k of ["wheel", "touchstart", "touchmove"]) box.addEventListener(k, e => e.stopPropagation(), { passive: true });
  ui.addEventListener("keydown", e => { if ((e.key === " " || e.key === "Enter") && e.target.closest("button,a,input")) e.stopPropagation(); });
  addEventListener("keydown", e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; const done = () => { e.preventDefault(); e.stopImmediatePropagation(); };
    if (e.key === "Escape") { if (panel.classList.contains("is-open")) { openPanel(false); done(); } else if (nav.classList.contains("is-open")) { menu(false); burger?.focus(); done(); } else if (S.explore) { tell("explore", false); done(); } else if (isCard() >= 0) { tell("pick", null); done(); } }
    else if (e.code === "KeyP" && !e.repeat) openPanel(!panel.classList.contains("is-open")); else if (isCard() >= 0 && !e.target.closest?.("input") && (e.key === "ArrowLeft" || e.key === "ArrowRight")) { step(e.key === "ArrowLeft" ? -1 : 1); done(); }
  }, true);
  if (/[?&]panel=1(&|$)/.test(location.search)) openPanel(true);

  /* ---------- 滑鼠的小圓圈（首頁那一個）---------- */
  if (mouse && !less) {
    const box = doc.createElement("div"); box.className = "cm-cursor"; box.setAttribute("aria-hidden", "true"); box.innerHTML = "<i></i><i></i>"; doc.body.append(box); const [o, dot] = box.children, P = { x: 0, y: 0, rx: 0, ry: 0, s: 1, hot: false, on: false };
    const trail = dt => { const k = near(dt, 13.4); P.rx += (P.x - P.rx) * k; P.ry += (P.y - P.ry) * k; P.s += ((P.hot ? 1.6 : 1) - P.s) * k; o.style.transform = `translate3d(${P.rx.toFixed(1)}px,${P.ry.toFixed(1)}px,0) scale(${P.s.toFixed(3)})`; return Math.abs(P.x - P.rx) + Math.abs(P.y - P.ry) > .3 || Math.abs((P.hot ? 1.6 : 1) - P.s) > .004; };
    addEventListener("pointermove", e => { if (e.pointerType !== "mouse") return; P.x = e.clientX; P.y = e.clientY; if (!P.on) { P.on = true; P.rx = P.x; P.ry = P.y; box.classList.add("is-on"); } dot.style.transform = `translate3d(${P.x}px,${P.y}px,0)`; const hot = !!e.target.closest?.("a,button,input,label"); if (hot !== P.hot) box.classList.toggle("is-hot", P.hot = hot); run(trail); }, { passive: true });
    doc.addEventListener("mouseleave", () => { P.on = false; box.classList.remove("is-on"); });
  }

  marks.inert = true; window.__TURN__?.ready?.();                         /* 從別頁用水面轉場過來：載入畫面已經在底下，水面可以退了 */
  return { setLoad, setReady, setProgress, setChapter, setPlaces, place, setFocus, setExplore, setLook };
}
