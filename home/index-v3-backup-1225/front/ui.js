/* 四條河到外海：介面（2026-12-25）
   字、玻璃、白外框、位置全部沿用首頁（html[data-u3]），數字從首頁量來，寫在 ui.css。
   這裡只管畫面上的東西；路程、鏡頭、光都在 journey.js：
     journey → 這裡：setLoad setReady setWait setProgress setChapter setPlaces place setFocus setExplore setLook
     這裡 → journey：on.begin on.jump on.pick on.hover on.explore on.dial on.look on.sound on.replay
   edge（water-edge.js）也在這裡做：開場的圓洞由這裡開，出場的海由 journey 跟著捲動開（ui.edge）。opened：開場演完（重的工作等它）。
   每一格只寫 transform／opacity，不讀版面。名字、標題的寬度只在開始、字型載好、視窗大小改變時量一次。 */
import { CHAPTERS, PLACES, DIALS, LOOKS } from "./data.js";
import { createWaterEdge } from "./water-edge.js";

const doc = document, root = doc.documentElement, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mq = q => { try { return matchMedia(q).matches; } catch { return false; } }, less = mq("(prefers-reduced-motion: reduce)"), mouse = mq("(hover: hover) and (pointer: fine)");

/* 可以調的數字：秒 */
const T = { wave: .35, stagger: .09, swap: 340, thumbs: 125, grace: 140, land: 320, hint: 1200 };   /* wave＝每一圈晚多少、stagger＝同一圈裡前後差、swap＝舊標題退完才換新的（毫秒）、thumbs＝小圖多久更新（毫秒）、grace＝換站的空檔不急著收卡片（毫秒）、land＝浮出水面停好之後多久才出第一個標題（毫秒）、hint＝在水下停多久才提示往下捲（毫秒）*/

/* 左邊的點 ＝ 這一段路的站：名字和號碼就是首頁原有的六個篇章（index.html 的 fi-rail）；最後一點是外海，路的盡頭 */
const STOPS = [["core", "核心價值", "CORE VALUES"], ["strategy", "投資策略", "INVESTMENT STRATEGIES"], ["why", "為何選擇我們", "WHY FINNOVATION"], ["news", "最新消息", "NEWS"], ["global", "全球布局", "GLOBAL PRESENCE"]].map(([id, zh, en], i) => ({ id, zh, en, no: "0" + (i + 1) })), DOTS = STOPS;
const spot = id => CHAPTERS.find(c => c.id === id), mid = (a, b) => (spot(a).to + spot(b).from) / 2;
/* 路程 → 第幾站（每一站在膠囊上一樣遠）；TURN：過了哪裡算下一站 */
const WAY = [[0, .3], [.44, .9], [.5, 1], [spot("derivatives").at, 1.7], [1, 2]], TURN = [.455, .98];   /* 前半段：水下＋峽谷＝01，四條河＋四個策略＝02；03–05 由 later.js 用 setLater 接手 */
const TITLES = CHAPTERS.filter(c => !c.card), CARDS = CHAPTERS.filter(c => c.card), placeOf = id => PLACES.find(p => p.id === id) || {};

const svg = (d, box = "0 0 16 16") => `<svg viewBox="${box}" aria-hidden="true" focusable="false">${d[0] === "<" ? d : `<path d="${d}"/>`}</svg>`;
const I = {
  prev: "M10 3 5 8l5 5", next: "m6 3 5 5-5 5", close: "m4 4 8 8M12 4l-8 8", back: "M13 8H3M7 4 3 8l4 4", down: "m3.5 5.5 4.5 5 4.5-5", turn: "M12.9 6.4A5.2 5.2 0 1 0 13.2 9M13.2 3.2v3.4H9.8",
  look: `<circle cx="8" cy="8" r="5.7"/><path d="m10.4 5.6-1.5 3.3-3.3 1.5 1.5-3.3Z"/>`, tune: `<path d="M2.8 5.2h5M11.4 5.2h1.8M2.8 10.8h1.8M8.2 10.8h5"/><circle cx="9.6" cy="5.2" r="1.7"/><circle cx="6.4" cy="10.8" r="1.7"/>`,
  /* 地圖圓點：四條河出海的海灣用品牌標記，四個策略用自己畫的線條小圖 */
  hub: `<path d="M674.5,292.42v23.5s-48.67,5.25-58,55.42c0,0-10.5-64.33,58-78.92Z"/><path d="M674.5,331.88v29.29s-40.5,14.5-38.5,47.5,40.33,35.5,59.67,28.33,46.89-33.89,28.33-76.33c0,0-13.19-27.14-48.17-28.79v-15.21s44.44,3.5,58.28,42.67c13.83,39.17-7.44,82.49-55.94,85.99s-71.51-55.16-45.01-88.66c0,0,14-19.08,41.33-24.79Z"/>`,
  ai: `<path d="m3.9 10.5 1.8-2.3M7.6 7.9l1.3 1M10.7 8.6l1.6-2.7"/><circle cx="3" cy="11.6" r="1.4"/><circle cx="6.5" cy="7.1" r="1.4"/><circle cx="10" cy="9.8" r="1.4"/><circle cx="13" cy="4.7" r="1.4"/>`,
  public: "M2.8 6.3 8 3.1l5.2 3.2M4.4 7.1v4.3M8 7.1v4.3M11.6 7.1v4.3M2.8 13h10.4", private: "M8 13.2V7.4M8 8.8C8 5.9 6.2 4.5 3.3 4.5 3.3 7.4 5 8.8 8 8.8ZM8 7.3c0-2.6 1.6-4 4.6-4 0 2.7-1.6 4-4.6 4Z", derivatives: "M2.6 8h2.6c2.7 0 2.2-3.8 4.9-3.8h2.7M5.2 8c2.7 0 2.2 3.8 4.9 3.8h2.7M11.2 2.5l1.7 1.7-1.7 1.7M11.2 10.1l1.7 1.7-1.7 1.7"
};
const BEAT = `<span class="cm-beat" aria-hidden="true"><i></i><i></i><i></i><i></i></span>`;
const lines = zh => zh.split(/(?<=，)/).map(t => `<span class="cm-l">${t}</span>`).join("");
const item = (id, zh, en, no = "", tag = "button", more = "") => `<${tag} ${tag === "a" ? `href="${id}"` : `type="button" data-go="${id}"`} class="cm-item" ${more}>${no ? `<b aria-hidden="true">${no}</b>` : ""}<span>${zh}</span><small lang="en">${en}</small></${tag}>`;

const HTML = `
<div class="cm-veil" aria-hidden="true"></div><div class="cm-shade" aria-hidden="true"></div>
<div class="cm-marks" role="group" aria-label="地圖上的地方">${PLACES.map(p => `<button type="button" class="cm-mark" tabindex="-1" data-id="${p.id}" aria-label="${p.zh}"><span class="cm-in"><span class="cm-name"><b>${p.zh}</b><small lang="en" aria-hidden="true">${p.en}</small></span><span class="cm-grow"><i class="cm-disc">${svg(I[p.id] || I.look, p.id === "hub" ? "606 288 145 172" : undefined)}</i></span></span></button>`).join("")}</div>
<div class="cm-titles">${TITLES.map(c => `<div class="cm-title" data-id="${c.id}"><h2 lang="en"><span>${c.en[0]}</span> ${c.en[1]}</h2>${c.zh ? `<p>${lines(c.zh)}</p>` : ""}</div>`).join("")}</div>
<p class="cm-hint is-wait"><span class="cm-swap"><span><span class="is-wheel">向下滾動</span><span class="is-touch">向上滑動</span></span><span>載入中</span></span><span class="cm-swap" aria-hidden="true">${svg(I.down)}<svg viewBox="0 0 20 20"><circle class="bg" cx="10" cy="10" r="8"/><circle class="fg" cx="10" cy="10" r="8" pathLength="100"/></svg></span></p>
<nav class="cm-bar" aria-label="章節進度"><div class="cm-track cm-ctl"></div><div class="cm-ctl"><div class="cm-num" aria-hidden="true"><svg viewBox="0 0 36 36"><circle class="bg" cx="18" cy="18" r="15"/><circle class="fg" cx="18" cy="18" r="15" pathLength="100"/></svg><span class="cm-roll"><span>${STOPS.map(s => `<b>${s.no}</b>`).join("")}</span></span></div><i class="cm-line" aria-hidden="true"></i>
  ${DOTS.map((s, i) => `<button type="button" class="cm-dot" style="--i:${i}" data-go="${s.id}" aria-label="${s.no ? s.no + " " : ""}${s.zh}"><b></b></button>`).join("")}<div class="cm-cap" aria-hidden="true"><canvas width="52" height="88"></canvas></div></div>
  <div class="cm-list cm-pop" data-scroll><div class="cm-pre" aria-hidden="true"><canvas width="608" height="320"></canvas><span></span></div><div class="cm-rows">${STOPS.map(s => item(s.id, s.zh, s.en, s.no, "button", `tabindex="-1"`)).join("")}</div></div></nav>
<nav class="cm-pill cm-ctl" aria-label="章節"><button type="button" data-turn="-1" aria-label="上一章">${svg(I.prev)}</button><p class="cm-now" aria-live="polite"><b></b><span></span></p><button type="button" data-turn="1" aria-label="下一章">${svg(I.next)}</button></nav>
<button type="button" class="ico cm-sound cm-ctl" aria-pressed="false" aria-label="環境水聲">${BEAT}</button>
<section class="cm-card" aria-label="投資策略"><div class="cm-face">${CARDS.map(c => `<article data-id="${c.id}"><h3 lang="en"><span>${c.en[0]}</span> ${c.en[1]}</h3><h4>${placeOf(c.id).zh || ""}</h4><p>${lines(c.zh)}</p></article>`).join("")}</div>
  <div class="cm-foot"><div class="cm-count">${CARDS.map((c, i) => `<span data-id="${c.id}"><b>${i + 1}</b> / ${CARDS.length}</span>`).join("")}</div><button type="button" class="ico" data-step="-1" aria-label="上一個策略">${svg(I.prev)}</button><button type="button" class="ico" data-step="1" aria-label="下一個策略">${svg(I.next)}</button></div><button type="button" class="ico cm-x" aria-label="關閉，回到地圖">${svg(I.close)}</button></section>
<div class="cm-go"><p class="cm-tips" aria-live="polite">${mouse ? "拖曳旋轉・滾輪縮放・點圓點飛過去" : "拖曳旋轉・兩指縮放・點圓點飛過去"}</p><button type="button" class="btn" aria-pressed="false" aria-label="自由探索"><span class="cm-two" aria-hidden="true">${svg(I.look)}${svg(I.back)}</span><span class="cm-two"><span>自由探索</span><span>回到旅程</span></span></button></div>
<button type="button" class="ico cm-tune cm-ctl" aria-expanded="false" aria-label="調整面板">${svg(I.tune)}<span aria-hidden="true">調整面板${mouse ? "（按 P）" : ""}</span></button>
<section class="cm-panel cm-pop" data-scroll aria-label="調整面板"><header><span>調整</span><button type="button" class="ico" data-shut aria-label="關閉調整面板">${svg(I.close)}</button></header>
  <div class="cm-looks" role="group" aria-label="外觀">${Object.entries(LOOKS).map(([k, l]) => `<button type="button" class="cm-chip" data-look="${k}" aria-pressed="false">${l.name}</button>`).join("")}</div>
  <div class="cm-dials">${DIALS.map(g => `<h5>${g.group}</h5>` + g.items.map(([k, zh, a, b, s]) => `<label class="cm-dial-row"><span>${zh}</span><input type="range" data-key="${k}" min="${a}" max="${b}" step="${s}"><output></output></label>`).join("")).join("")}</div>
  <footer><button type="button" class="cm-chip" data-copy>複製數值</button><button type="button" class="cm-chip" data-reset>還原</button></footer></section>`;
const MENU = `<nav class="cm-menu cm-pop" id="cm-menu" data-scroll aria-label="選單">${STOPS.map(s => item(s.id, s.zh, s.en)).join("")}<div class="gap"></div>${CARDS.map(c => item(c.id, placeOf(c.id).zh, c.en.join(" "))).join("")}<div class="gap"></div>${item("contact", "聯絡我們", "CONTACT US")}<div class="gap is-phone"></div><button type="button" class="cm-item cm-hear is-phone" aria-pressed="false"><span>環境水聲</span>${BEAT}</button></nav>`;

export function createUI(on = {}) {
  const tell = (k, ...a) => { try { on[k]?.(...a); } catch (e) { console.error(e); } };
  const ui = doc.getElementById("ui") || doc.body.appendChild(Object.assign(doc.createElement("div"), { id: "ui" }));
  ui.insertAdjacentHTML("beforeend", HTML + MENU); if (root.dataset.cm === "none") delete root.dataset.cm; root.dataset.ui = "load";
  const $ = s => ui.querySelector(s), $$ = s => [...ui.querySelectorAll(s)], S = { ready: false, turns: 0, p: 0, rise: 0, wait: 0, chapter: null, mode: "off", shown: null, focus: null, explore: false, ride: false, tab: false, look: "", v: {} };
  const V = { w: innerWidth, h: innerHeight, small: false, bar: 380 };

  /* 自己會停的小馬達：載入的數字、左邊的把手、滑鼠圓圈都在這裡補間，全部到位就不再要下一格 */
  const jobs = new Set; let raf = 0, was = 0;
  const spin = t => { const dt = Math.min(50, t - was || 16); was = t; raf = 0; for (const f of jobs) if (!f(dt)) jobs.delete(f); if (jobs.size) raf = requestAnimationFrame(spin); };
  const run = f => { jobs.add(f); if (!raf) { was = performance.now(); raf = requestAnimationFrame(spin); } }, near = (dt, rate) => 1 - Math.exp(-dt * rate / 1000);

  /* ---------- 載入 → 開場 ----------
     場景真的畫出來了（setReady）→ 數字走到 100 → 深藍從圓環中間張開一個洞，底下就是活的水下。洞口經過標題，標題才出來；經過四周，按鈕才出來。 */
  let edge = null; try { edge = createWaterEdge({ host: doc.body, exitPicture: "canyon-map-v2/coast/exit-sea.webp", zIndex: 19 }); } catch (e) { console.warn("水面轉場沒有做成：", e.message); }
  const loader = doc.getElementById("loader"), pct = loader?.querySelector("b"), arc = loader?.querySelector(".fg"), dial = loader?.querySelector(".cm-dialer > svg"), L = { v: 0, to: 0, n: -1 };
  const loading = dt => { L.v += (L.to - L.v) * near(dt, S.ready ? 26 : 6); if (L.to - L.v < .005) L.v = L.to; const n = Math.round(L.v * 100); if (n !== L.n && pct) { L.n = n; pct.textContent = n; arc.style.strokeDashoffset = 100 - n; } if (S.warm && L.v >= 1) open(); return L.v < L.to; };
  function setLoad(f) { L.to = Math.max(L.to, clamp(+f || 0)); run(loading); }
  function setReady() { S.turns++; if (S.ready) return; S.ready = true; L.to = 1; run(loading); setTimeout(open, 1400);
    root.dataset.warm = "on"; let n = 0; requestAnimationFrame(function f() { if (++n < 5) return requestAnimationFrame(f); root.dataset.warm = "off"; S.warm = true; if (L.v >= 1) open(); }); }   /* 卡片、標題先在載入畫面底下畫過一次；開洞之前就關掉，洞裡不會看到它們退場 */
  let opened = false, missed = false, done = null; const over = new Promise(r => done = r), words = () => { if (!S.words) { S.words = true; title(); } }, controls = () => { if (root.dataset.ui !== "on") { root.dataset.ui = "on"; performance.mark?.("cm-open-end"); rest(); } };
  async function open() {
    if (opened || missed) return; opened = true; root.dataset.warm = "off"; measure(); performance.mark?.("cm-open"); const R = 84; let k = 0;
    const cut = edge && loader && !less && await Promise.race([edge.ready.then(() => true), new Promise(r => setTimeout(r, 600, false))]) && await edge.open((t, r) => {
      if (!t) { missed || loader.classList.add("is-open"); delete root.dataset.warm; tell("begin"); }                                                    /* 深藍交給洞口那一層畫；氣泡字這時開始聚 */
      const g = Math.max(1, (r + 14) / R), o = 1 - clamp((r - 40) / 210); if (dial && k !== o) { k = o; dial.style.transform = `rotate(-90deg) scale(${g.toFixed(3)})`; dial.style.opacity = o.toFixed(3); }   /* 圓環跟著洞口變大，散掉 */
      if (r > V.h * .2) words(); if (r > Math.min(V.w * .4, V.h * .7)) controls();
    });
    if (!cut) { delete root.dataset.warm; tell("begin"); missed || loader?.classList.add("is-done"); setTimeout(words, less ? 0 : 260); controls(); }
    words(); controls(); done(); setTimeout(() => missed || loader?.remove(), cut ? 0 : 1300);
  }
  /* 河谷還在載（這時已經在水下）：0–1；1＝可以往下捲了。這段時間按的章節先記著 */
  /* 檔案到齊還不能走：著色器還在編譯。setReady 第一次是「水下畫出來了」，第二次才是「峽谷可以走了」（沒有水下時只有一次） */
  let later = null; function setWait(f) { const go = S.turns > 1 || (S.turns === 1 && root.dataset.cm !== "water"); S.wait = clamp(+f || 0) * (go ? 1 : .94); wheel.style.strokeDashoffset = (100 - S.wait * 100).toFixed(1); hint.classList.toggle("is-wait", S.wait < 1); if (S.wait >= 1 && later) { const id = later; later = null; tell("jump", id); } }

  /* ---------- 量一次寬度（不在每一格裡）---------- */
  const bar = $(".cm-bar"), titles = $(".cm-titles"), marks = $(".cm-marks"), M = {}, C = {}; let zone = null, keep = [], sheet = null, sizeT = 0;   /* 圓點不可以壓到的地方：zone 標題、keep 上面和旁邊的按鈕、sheet 打開的卡片 */
  for (const el of $$(".cm-mark")) { const p = placeOf(el.dataset.id); M[p.id] = { id: p.id, el, name: el.querySelector(".cm-name"), size: el.querySelector(".cm-grow"), delay: p.wave * T.wave + PLACES.filter(q => q.wave === p.wave).indexOf(p) * T.stagger, w: 160, vis: false, show: false, left: false, under: false, nudge: 0, x: "", y: "", k: 0 }; }
  for (const el of $$(".cm-title")) C[el.dataset.id] = { el, box: null };
  function measure() {
    V.w = innerWidth; V.h = innerHeight; V.small = V.w <= 760; V.bar = bar.offsetHeight || 380; V.gap = (V.bar - 96) / (DOTS.length - 1); H.v = -1; run(handle);
    for (const m of Object.values(M)) m.w = m.name.offsetWidth; const base = titles.getBoundingClientRect().bottom;
    for (const c of Object.values(C)) { if (!c.el.children.length) continue; const w = Math.max(...[...c.el.children].map(n => n.offsetWidth)), h = c.el.offsetHeight; c.box = [(V.w - w) / 2 - 18, base - h - 32, (V.w + w) / 2 + 18, base + 34]; } zone = S.shown ? C[S.shown].box : null;
    keep = [$(".cm-brand"), $(".cm-top"), bar, $(".cm-pill"), sound, S.explore ? go : goBtn].map(n => n.getBoundingClientRect()).filter(r => r.width).map((r, i) => [r.left - 8, r.top - 30, r.right + 8, r.bottom + (i || V.small ? 30 : 90)]); const up = V.small ? 0 : card.offsetHeight / 2; sheet = [card.offsetLeft - 8, card.offsetTop - up - 30, card.offsetLeft + card.offsetWidth + 8, card.offsetTop - up + card.offsetHeight + 30];
  }
  addEventListener("resize", () => { clearTimeout(sizeT); sizeT = setTimeout(measure, 120); }); doc.fonts?.ready.then(() => { if (opened) measure(); });
  /* 中文字型分成很多小包：每到一包整頁就重排一次，載入時水下的畫面會連頓好幾下。先在背後全部載好，再一格換一塊 */
  (async () => {
    const link = [...doc.querySelectorAll('link[rel="stylesheet"]')].find(l => /Noto/.test(l.href)), late = ms => new Promise(r => setTimeout(r, ms)), text = [...new Set(doc.body.textContent.match(/[\u3000-\u9fff\uff00-\uffef]/g) || [])].join("");
    if (link && link.media !== "all") await Promise.race([new Promise(r => link.addEventListener("load", r)), late(12000)]);
    try { await Promise.race([Promise.all([400, 500].map(w => doc.fonts.load(w + ' 16px "Noto Sans TC"', text))), late(12000)]); } catch { }
    for (const el of [...doc.body.children].flatMap(e => e === ui ? [...e.children] : e.id === "fiWorld" ? [] : [e])) if (el.textContent.trim() && !/^(SCRIPT|STYLE)$/.test(el.tagName)) for (const n of el.childElementCount > 2 && el.textContent.length > 160 ? [...el.children] : [el]) { n.classList.add("cm-font"); await new Promise(r => { requestAnimationFrame(r); setTimeout(r, 60); }); }
    performance.mark?.("cm-font"); if (opened) requestAnimationFrame(measure);
  })();

  /* ---------- 路程：左邊的圓圈、把手、小圖 ----------
     f 路程 0–1；rise 從水下（0）浮到水面上（1），沒有給就看現在是不是水下那一章 */
  const ring = $(".cm-num .fg"), roll = $(".cm-roll span"), cap = $(".cm-cap"), mini = cap.firstChild, pre = $(".cm-pre canvas"), preName = $(".cm-pre span"), dots = $$(".cm-dot"), rows = $$(".cm-rows .cm-item"), H = { v: -1, to: 62 }, pill = $(".cm-now"), turns = $$("[data-turn]"), sound = $(".cm-sound"), hint = $(".cm-hint"), wheel = $(".cm-hint .fg"), veil = $(".cm-veil"), lid = $(".cm-top"), end = $(".cm-end"), go = $(".cm-go"), land = doc.getElementById("land"); let under = null;
  const along = () => { if (S.later != null) return 62 + V.gap * S.later; if (S.rise < 1) { const t = S.rise; return 62 + V.gap * WAY[0][1] * t * t * (3 - 2 * t); } let i = 1; while (i < WAY.length - 1 && S.p > WAY[i][0]) i++; const [a, u] = WAY[i - 1], [b, w] = WAY[i]; return 62 + V.gap * (u + (w - u) * clamp((S.p - a) / (b - a))); };
  const handle = dt => { H.to = along(); if (H.v < 0) H.v = H.to; H.v += (H.to - H.v) * near(dt, 7); if (Math.abs(H.to - H.v) < .06) H.v = H.to; cap.style.transform = `translate3d(0,${H.v.toFixed(2)}px,0)`; return H.v !== H.to; };
  /* 小圖直接從 3D 畫面抄一份縮小的（journey 每畫完一格就叫 setProgress，畫面還在）：在水下抄水下那張，出水後抄河谷。停著不動時一秒才抄一次 */
  const pic = { at: 0, p: -1 };
  function copy(to) { const from = S.rise < .8 && (under ||= doc.getElementById("under")) || land, w = from?.width, h = from?.height, a = to.width / to.height; if (!w || !h) return; const sw = Math.min(w, h * a), sh = Math.min(h, w / a); try { (to.ctx ||= to.getContext("2d")).drawImage(from, (w - sw) / 2, (h - sh) / 2, sw, sh, 0, 0, to.width, to.height); } catch { } }
  function setProgress(f, rise = S.chapter === "deep" ? 0 : 1) {
    f = clamp(+f || 0); rise = clamp(rise); const now = performance.now(), was = S.rise, way = (rise < 1 ? rise * .05 : .05 + f * .95) * .42, n = Math.round(way * 200); let stop = 0; while (stop < TURN.length && f > TURN[stop]) stop++; S.p = f; S.rise = rise; S.later = null;
    if (n !== S.ring) { S.ring = n; ring.style.strokeDashoffset = 100 - n / 2; }
    if (stop !== S.stop) { S.stop = stop; const s = DOTS[stop]; [dots, rows].forEach(l => l.forEach((d, i) => i === stop ? d.setAttribute("aria-current", "true") : d.removeAttribute("aria-current"))); preName.textContent = s.no ? `${s.no} · ${s.zh} · ${s.en}` : s.zh; roll.style.transform = `translateY(${-36 * Math.min(stop, STOPS.length - 1)}px)`; pill.firstChild.textContent = s.no || ""; pill.lastChild.textContent = s.zh; turns[0].disabled = !stop; turns[1].disabled = stop === DOTS.length - 1; }
    if (Math.abs(along() - H.v) > .06) run(handle);
    if (rise !== was) { if (was < 1 && rise === 1) S.landed = now; title(); rest(); }
    const dim = rise < .8 ? "is-deep" : f < .44 ? "is-ride" : ""; if (dim !== S.dim) { S.dim = dim; veil.classList.toggle("is-deep", dim === "is-deep"); lid.classList.toggle("is-deep", dim === "is-deep"); veil.classList.toggle("is-ride", dim === "is-ride"); tune.classList.toggle("is-off", dim === "is-deep"); if (dim === "is-deep" && panel.classList.contains("is-open")) openPanel(false); }
    if ((dim === "is-ride" && !S.explore) !== S.ride) { S.ride = !S.ride; panel.classList.toggle("is-ride", S.ride); for (const n of inputs) if (/^(sunAz|sunEl|pool|poolSize)$/.test(n.dataset.key)) n.disabled = S.ride; }
    if (edge && !window.__V3__?.ready && f > .7 !== S.sea) edge.prepare(S.sea = f > .7);
    const can = S.explore || f >= .5 && f < .95; if (can !== S.can) go.classList.toggle("is-on", S.can = can);
    if (land && !V.small && now - pic.at > (Math.abs(way - pic.p) > .0004 || S.explore || S.list ? T.thumbs : 1000)) { pic.at = now; pic.p = way; copy(mini); if (S.list || S.tab) copy(pre); }
  }
  /* 「向下滾動」：只有在水下停著的時候。一動就收，沉回來停一會兒再出現；河谷還沒載好時同一個位置寫「載入中」 */
  let restT = 0; function rest(soon) { const calm = root.dataset.ui === "on" && S.rise === 0 && !S.explore && S.chapter === "deep"; clearTimeout(restT); if (!calm) { hint.classList.remove("is-on"); return; } restT = setTimeout(() => hint.classList.add("is-on"), soon ? 0 : T.hint); }
  addEventListener("wheel", () => { if (S.wait < 1) rest(true); }, { passive: true });

  let listT = 0; const list = v => { if (v !== S.list) bar.classList.toggle("is-open", S.list = v); if (v) pic.at = 0; }; bar.addEventListener("focusin", () => { S.tab = true; pic.at = 0; }); bar.addEventListener("focusout", () => { S.tab = false; });
  if (mouse) { bar.addEventListener("pointerenter", () => { clearTimeout(listT); list(true); }); bar.addEventListener("pointerleave", () => { clearTimeout(listT); listT = setTimeout(list, 220, false); }); dots.forEach((d, i) => { d.addEventListener("pointerenter", () => rows[i]?.classList.add("is-hot")); d.addEventListener("pointerleave", () => rows[i]?.classList.remove("is-hot")); }); }

  /* ---------- 標題：舊的退完，新的才進來，永遠不會兩個疊在一起 ---------- */
  const shade = $(".cm-shade"); let titleT = 0, free = 0;
  function setChapter(id) { S.chapter = id || null; title(); rest(); }
  function title() {
    clearTimeout(titleT); const now = performance.now(), deep = S.chapter === "deep", settle = (S.landed || 0) + T.land - now; let want = S.words && C[S.chapter] && (deep || S.rise === 1) ? S.chapter : null;   /* 開場的洞還沒經過、或還在破水：先不出標題 */
    if (want && !deep && settle > 0) { titleT = setTimeout(title, settle + 10); want = null; } shade.classList.toggle("is-on", !!want && !deep); if (want === S.shown) return;
    if (S.shown) { C[S.shown].el.classList.remove("is-on"); S.left = S.shown; S.shown = null; zone = null; free = now + T.swap; }
    if (!want) return; if (now < free && want !== S.left) { titleT = setTimeout(title, free - now + 10); return; }
    S.shown = want; zone = C[want].box; C[want].el.classList.add("is-on");
  }

  /* ---------- 圓點和名字：每一格只搬動 ---------- */
  let waveAt = 0; const spots = [];
  function show(m) { const v = S.mode !== "off" && m.vis && !m.under; if (v === m.show) return; m.show = v; if (v) m.el.style.setProperty("--d", Math.max(0, m.delay - (performance.now() - waveAt) / 1000).toFixed(2) + "s"); m.el.classList.toggle("is-on", v); m.el.tabIndex = v ? 0 : -1; }
  function setPlaces(mode) { if (mode === S.mode) return; if (S.mode === "off") waveAt = performance.now(); S.mode = mode; marks.classList.toggle("is-names", mode === "names"); marks.inert = mode !== "all"; for (const m of Object.values(M)) show(m); }
  function place(id, x, y, visible, k = 1) {
    const m = M[id]; if (!m) return; m.vis = !!visible; if (id === PLACES[0].id) spots.length = 0;
    if (visible) {
      const far = x + 23 + m.w - V.w, left = !V.small && x > V.w / 2 && far > (m.left && m.show ? -56 : -14); if (left !== m.left) { m.left = left; m.el.classList.toggle("is-left", left); }   /* 靠近右邊，名字換到左邊 */
      const me = m.id === S.focus, tag = V.small && !me, nudge = tag ? Math.round(clamp(x, m.w / 2 + 10, V.w - m.w / 2 - 10) - x) : 0; if (nudge !== m.nudge) { m.nudge = nudge; m.name.style.translate = nudge ? nudge + "px 0" : ""; }   /* 手機：名字在圓點下面，靠邊時往裡面挪 */
      const a = left && !me ? x - 23 - m.w : tag ? x + nudge - m.w / 2 : x - 24, b = me || left ? x + 24 : tag ? x + nudge + m.w / 2 : x + 23 + m.w, X = x.toFixed(1), Y = y.toFixed(1), g = (m.under || m.bare) && (X !== m.x || Y !== m.y) ? 10 : 0, hit = z => !!z && b > z[0] - g && a < z[2] + g && y > z[1] - g - (tag ? 38 : 0) && y < z[3] + g;
      const box = tag ? [a + 9, y - 14, b - 9, y + 46] : [a, y - 20, b, y + 20], meet = z => box[2] + g > z[0] && box[0] - g < z[2] && box[3] + g > z[1] && box[1] - g < z[3];
      m.under = y < 44 + g || x < 26 + g || x > V.w - 26 - g || hit(zone) || keep.some(hit) || !me && (!!S.focus && hit(sheet) || spots.some(meet)); let bare = false;
      if (m.under && tag && !(y < 44 + g || x < 26 + g || x > V.w - 26 - g)) { const l = x - 24, r = x + 24, on = z => !!z && r > z[0] - g && l < z[2] + g && y > z[1] - g && y < z[3] + g, by = z => r + g > z[0] && l - g < z[2] && y + 20 + g > z[1] && y - 20 - g < z[3]; bare = !(on(zone) || keep.some(on) || !!S.focus && on(sheet) || spots.some(by)); if (bare) { m.under = false; box[0] = l; box[2] = r; box[1] = y - 20; box[3] = y + 20; } }   /* 手機：名字放不下就只留圓點，還是點得到 */
      if (bare !== m.bare) { m.bare = bare; m.el.classList.toggle("is-bare", bare); }
      if (!m.under) spots.push(box);   /* 會壓到標題、按鈕、卡片、前一個名字，或被畫面邊切到的，先收起來 */
      if (X !== m.x || Y !== m.y) { m.x = X; m.y = Y; m.el.style.transform = `translate3d(${X}px,${Y}px,0)`; }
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
  /* 手機的卡片占了下半個畫面：手指從卡片上開始滑，也要能往前走 → 把這根手指交給底下的 3D 畫面 */
  card.addEventListener("pointerdown", e => { if (e.pointerType === "touch" && land && !e.target.closest("button,a")) try { land.dispatchEvent(new PointerEvent("pointerdown", e)); } catch { } });
  /* 圓點也一樣：輕點是打開，手指一滑（超過 8 px）就把這根手指交出去 */
  for (const m of Object.values(M)) { let a = null; m.el.addEventListener("pointerdown", e => { a = e.pointerType === "touch" ? [e.pointerId, e.clientX, e.clientY] : null; }); m.el.addEventListener("pointermove", e => { if (!a || a[0] !== e.pointerId || !land || Math.hypot(e.clientX - a[1], e.clientY - a[2]) < 8) return; a = null; try { land.dispatchEvent(new PointerEvent("pointerdown", e)); } catch { } }); for (const k of ["pointerup", "pointercancel"]) m.el.addEventListener(k, () => { a = null; }); }
  const isCard = () => CARDS.findIndex(c => c.id === S.focus), step = d => { const i = isCard(); if (i >= 0) tell("pick", CARDS[(i + d + CARDS.length) % CARDS.length].id); };

  /* ---------- 自由探索 ---------- */
  const goBtn = go.lastElementChild;
  function setExplore(v) { v = !!v; if (v === S.explore) return; S.explore = v; root.toggleAttribute("data-explore", v); measure(); goBtn.setAttribute("aria-pressed", v); goBtn.setAttribute("aria-label", v ? "回到旅程" : "自由探索"); rest(); }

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
  const burger = $(".cm-burger"), nav = $(".cm-menu"), hear = [sound, $(".cm-hear")], leap = id => { menu(false); if (S.wait < 1 && opened) { later = id; rest(true); } else tell("jump", id); };
  function menu(v) { nav.classList.toggle("is-open", v); burger?.setAttribute("aria-expanded", v); if (v) openPanel(false); }
  ui.addEventListener("click", e => {
    const b = e.target.closest("button,a"); if (!b) return; const d = b.dataset; if (e.detail) b.blur();                 /* 用滑鼠按的不留焦點：之後按空白鍵是往前走，不是再按一次 */
    if (d.go) { if (bar.contains(b)) { clearTimeout(listT); list(false); } leap(d.go); } else if (d.turn) { const s = DOTS[S.stop + +d.turn]; if (s) leap(s.id); } else if (d.step) step(+d.step); else if (d.look) wear(d.look); else if ("copy" in d) copyValues(b); else if ("reset" in d) wear(S.look || "blend"); else if ("shut" in d) openPanel(false);
    else if (b === burger) { const v = !nav.classList.contains("is-open"); menu(v); if (v && !e.detail) setTimeout(() => nav.querySelector("a,button").focus(), 60); } else if (b === tune) openPanel(!panel.classList.contains("is-open")); else if (b === goBtn) tell("explore", !S.explore); else if (b.classList.contains("cm-x")) tell("pick", null); else if (b.classList.contains("cm-again")) tell("replay");
    else if (hear.includes(b)) { const v = b.getAttribute("aria-pressed") !== "true"; for (const n of hear) n.setAttribute("aria-pressed", v); tell("sound", v); }
  });
  addEventListener("pointerdown", e => { if (nav.classList.contains("is-open") && !nav.contains(e.target) && !burger?.contains(e.target)) menu(false); }, true);
  /* 在面板、選單裡滾動或拖拉時，不要推動旅程；按鈕上的空白鍵、Enter 只按按鈕 */
  for (const box of $$("[data-scroll]")) for (const k of ["wheel", "touchstart", "touchmove"]) box.addEventListener(k, e => e.stopPropagation(), { passive: true });
  ui.addEventListener("keydown", e => { if ((e.key === " " || e.key === "Enter") && e.target.closest("button,a,input")) e.stopPropagation(); });
  addEventListener("keydown", e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; const done = () => { e.preventDefault(); e.stopImmediatePropagation(); };
    if (e.key === "Escape") { if (panel.classList.contains("is-open")) { if (panel.contains(doc.activeElement)) tune.focus(); openPanel(false); done(); } else if (nav.classList.contains("is-open")) { menu(false); burger?.focus(); done(); } else if (S.explore) { tell("explore", false); done(); } else if (isCard() >= 0) { tell("pick", null); done(); } }
    else if (e.code === "KeyP" && !e.repeat && S.dim !== "is-deep") openPanel(!panel.classList.contains("is-open")); else if (isCard() >= 0 && !e.target.closest?.("input") && (e.key === "ArrowLeft" || e.key === "ArrowRight")) { step(e.key === "ArrowLeft" ? -1 : 1); done(); }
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
  /* 河谷沒有載完：載入畫面請回來寫一句話（已經進了水下，它早就拿掉了，要再放回去） */
  function setMiss(text) { if (!loader) return; missed = true; const p = loader.querySelector(".cm-miss p"); if (p) p.textContent = text; if (!loader.isConnected) { loader.className = "cm-loader is-done cm-font"; ui.append(loader); loader.getBoundingClientRect(); } requestAnimationFrame(() => loader.classList.remove("is-open", "is-done")); }
  /* 圖示的波紋問這裡：圓點現在多大（還沒出現、收起來了就是 0）、名字擺在它的哪裡 */
  const ringOf = (id, tag) => { const m = M[id]; if (!m || !m.show || S.mode !== "all" || (performance.now() - waveAt) / 1000 <= (less ? 0 : m.delay)) return 0;
    const bare = id === S.focus || m.bare, o = id === PLACES[0].id ? 26 : 21; if (V.small) tag.set(m.nudge, 32, bare ? 0 : m.w / 2 - 6, 15); else tag.set((m.left ? -1 : 1) * (o + m.w / 2 - 2), 0, bare ? 0 : m.w / 2 - 12, 18); return m.k || 1; };
  /* 03–05：由 later.js 告訴這裡走到哪（k 2–4＝左邊的第幾點、q 0–1＝整頁走了多少）；snap：左邊的小圖改抄後半段的畫布 */
  function setLater(k, q) { S.later = k; const n = Math.round(clamp(q) * 200), stop = Math.min(DOTS.length - 1, Math.max(0, Math.floor(k + .03)));
    if (n !== S.ring) { S.ring = n; ring.style.strokeDashoffset = 100 - n / 2; }
    if (stop !== S.stop) { S.stop = stop; const s = DOTS[stop]; [dots, rows].forEach(l => l.forEach((d, i) => i === stop ? d.setAttribute("aria-current", "true") : d.removeAttribute("aria-current"))); preName.textContent = `${s.no} · ${s.zh} · ${s.en}`; roll.style.transform = `translateY(${-36 * stop}px)`; pill.firstChild.textContent = s.no; pill.lastChild.textContent = s.zh; turns[0].disabled = !stop; turns[1].disabled = stop === DOTS.length - 1; }
    if (Math.abs(along() - H.v) > .06) run(handle); }
  function snap(from) { const w = from?.width, h = from?.height; if (!w || !h || V.small) return; for (const to of S.list || S.tab ? [mini, pre] : [mini]) { const a = to.width / to.height, sw = Math.min(w, h * a), sh = Math.min(h, w / a); try { const c = to.ctx ||= to.getContext("2d"); c.drawImage(from, (w - sw) / 2, (h - sh) / 2, sw, sh, 0, 0, to.width, to.height); } catch { } } }
  return { setLater, snap, get thumbs() { return S.list || S.tab; }, edge, opened: over, ringOf, headBox: () => zone, setMiss, setLoad, setReady, setWait, setProgress, setChapter, setPlaces, place, setFocus, setExplore, setLook };
}
