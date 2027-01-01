/* 關於我們的控制（2026-12-29）：字、按鈕、章節、選單、打開水滴後的畫面。介面和首頁同一套，樣子在 ui.css、版面在 page.css；3D 在 3d/engine.js（ride.js 叫起來）。
   內容全部寫在 HTML 裡（後台輸出什麼就顯示什麼），這裡只負責出場、退場和按下去的反應。每一格只改 transform 和 opacity */
const doc = document, root = doc.documentElement, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const svg = d => `<svg viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="${d}"/></svg>`, I = { prev: "M9.8 3.8 5.6 8l4.2 4.2", next: "M6.2 3.8 10.4 8l-4.2 4.2", close: "m4 4 8 8M12 4l-8 8", go: "M3 8h10M9 4l4 4-4 4" };

export function createPage() {
  const main = doc.getElementById("iv"), canvas = doc.getElementById("iv-land"), secs = [...main.querySelectorAll(".iv-sec")], stopEls = secs.filter(s => s.classList.contains("iv-stop")), n = stopEls.length, d = main.dataset;
  const num = (s, k) => (s || "").split(/[\s,]+/).filter(Boolean).map(v => +v * k), tall = innerWidth < innerHeight;
  const stops = stopEls.map((el, i) => { const q = el.dataset, f = num(tall && q.pictureTall ? q.focusTall || "50 42" : q.focus, .01); return { el, i, id: el.id, picture: tall && q.pictureTall || q.picture, map: tall && q.pictureTall ? q.mapTall : q.map, small: tall && q.pictureTall ? q.smallTall : q.small, focus: f.length === 2 ? [f[0], 1 - f[1]] : [.5, .5], zoom: +q.zoom || .94, side: q.side === "left" ? -1 : q.side === "right" ? 1 : 0, title: el.querySelector("h2")?.textContent.trim() || "", zh: el.querySelector("h3")?.textContent.trim() || "", name: q.name || (el.querySelector("h2")?.textContent.trim().split(" ")[0] ?? ""), nameZh: q.nameZh || "" }; });

  /* 大標題拆成一個一個字：從一條線下面升上來 */
  for (const h of main.querySelectorAll("h1, h2")) { let k = 0; const walk = node => { for (const c of [...node.childNodes]) { if (c.nodeType === 3) { const f = doc.createDocumentFragment(); for (const w of c.textContent.split(/(\s+)/)) { if (!w.trim()) { f.append(w ? " " : ""); continue; } const a = doc.createElement("span"), b = doc.createElement("span"); a.className = "w"; b.textContent = w; b.style.setProperty("--k", k++); a.append(b); f.append(a); } c.replaceWith(f); } else if (c.nodeType === 1 && c.tagName !== "BR") walk(c); } }; h.setAttribute("aria-label", h.textContent.trim().replace(/\s+/g, " ")); walk(h); }

  /* 左邊的章節刻度，直式螢幕用下方切換鈕 */
  const ui = doc.getElementById("iv-ui"), end = doc.querySelector(".iv-close")?.dataset || {}, all = [...stops.map(s => ({ id: s.id, name: s.name, zh: s.nameZh || s.zh })), { id: "close", name: end.nameEn || "SEA", zh: end.name || "結語" }], two = i => String(i).padStart(2, "0");
  /* 按鈕的名字（報讀軟體會念）：後台可以改，寫在 <div id="iv-ui" data-words='{"next":"下一站"}'> */
  const T = { chapters: "章節", prev: "上一站", next: "下一站", view: "內容", others: "其他主題", before: "上一個", after: "下一個", close: "關閉", menu: "選單", shut: "關閉選單", progress: "瀏覽進度", to: "前往", sound: "環境水聲" }; try { Object.assign(T, JSON.parse(ui.dataset.words || "{}")); } catch { }
  const N = all.length, LAST = N - 1, BEAT = `<span class="ux-beat" aria-hidden="true"><i></i><i></i><i></i><i></i></span>`;
  ui.style.setProperty("--n", N);
  ui.insertAdjacentHTML("beforeend", `<i class="ux-lid iv-ctl" aria-hidden="true"></i><i class="ux-line iv-ctl" aria-hidden="true"></i>
<nav class="ux-nav ux-glass iv-ctl" data-lit aria-label="${T.chapters}"><button type="button" class="ux-btn ux-orb" data-step="-1" disabled aria-label="${T.prev}">${svg("M9.8 3.8 5.6 8l4.2 4.2")}</button><button type="button" class="ux-mid" data-here aria-live="polite"><span class="ux-text"><b class="ux-no">01</b><strong class="ux-zh">${all[0].zh}</strong><i class="ux-sep" aria-hidden="true"></i><small class="ux-en" lang="en">${all[0].name}</small></span><span class="ux-fill" aria-hidden="true"><i></i></span></button><button type="button" class="ux-btn ux-orb" data-step="1" aria-label="${T.next}">${svg("M6.2 3.8 10.4 8l-4.2 4.2")}</button></nav>
<nav class="ux-rail iv-ctl" aria-label="${T.progress}"><i class="ux-axis" aria-hidden="true"><b></b></i><i class="ux-lens ux-orb is-blur" aria-hidden="true"></i><ol class="ux-list">${all.map((s, i) => `<li><a class="ux-node" href="#${s.id}"${i ? "" : ' aria-current="step"'} aria-label="${two(i + 1)} ${s.zh}"><span class="ux-gem" aria-hidden="true"><i class="ux-dot"></i><i class="ux-tick"></i></span></a></li>`).join("")}</ol></nav>
<aside class="ux-tele iv-ctl" aria-label="${T.progress}"><div class="ux-dial" aria-hidden="true"><svg class="ux-rings" viewBox="0 0 54 54"><circle class="bg" cx="27" cy="27" r="26"/><circle class="ticks" cx="27" cy="27" r="22.5" pathLength="100"/></svg><svg viewBox="0 0 54 54"><defs><linearGradient id="uxArc" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#a8e8ff"/><stop offset="100%" stop-color="#fff"/></linearGradient></defs><circle class="fg" cx="27" cy="27" r="26" pathLength="100"/></svg><div><b class="ux-cur">01</b><span class="ux-tot">/ ${two(N)}</span></div></div>
<div class="ux-body"><p class="ux-name" lang="en" aria-hidden="true">${all[0].name}</p><div class="ux-track">${all.map((s, i) => `<a class="ux-stop" href="#${s.id}"${i ? "" : ' aria-current="step"'} style="--t:${(i * 100 / LAST).toFixed(3)}%" tabindex="-1" aria-label="${T.to} ${two(i + 1)} ${s.zh}"></a>`).join("")}<div class="ux-way" aria-hidden="true"><i></i><span class="ux-bead ux-orb is-blur"></span></div></div></div>
<p class="ux-flow" aria-hidden="true"><i></i><span lang="en">FLOW</span><span><b>0</b><small>%</small></span></p></aside>
<button type="button" class="ux-sound ico iv-ctl" data-sound data-lit aria-pressed="false" aria-label="${T.sound}">${BEAT}</button>
<nav class="ux-pill ux-glass iv-ctl" aria-label="${T.chapters}"><button type="button" class="ux-btn ux-orb" data-step="-1" disabled aria-label="${T.prev}">${svg(I.prev)}</button><p aria-live="polite"><b>01</b><span>${all[0].zh}</span></p><button type="button" class="ux-btn ux-orb" data-step="1" aria-label="${T.next}">${svg(I.next)}</button></nav>
<div class="iv-view" role="dialog" aria-modal="true" aria-label="${T.view}" data-lenis-prevent><div class="iv-body"></div><nav class="iv-row" aria-label="${T.others}">${stops.map((s, i) => `<button type="button" data-ball="${i}" style="--i:${i}" aria-label="${s.nameZh || s.zh}"><i><canvas width="96" height="96"></canvas></i><span>${s.nameZh || s.name}</span></button>`).join("")}</nav><div class="iv-tools"><button type="button" class="ico" data-turn="-1" aria-label="${T.before}">${svg(I.prev)}</button><button type="button" class="ico" data-turn="1" aria-label="${T.after}">${svg(I.next)}</button><button type="button" class="ico" data-close aria-label="${T.close}">${svg(I.close)}</button></div></div>`);
  const $ = s => ui.querySelector(s), $$ = s => [...ui.querySelectorAll(s)], bar = $(".ux-nav"), rail = $(".ux-rail"), tele = $(".ux-tele"), dots = $$(".ux-node"), marks = $$(".ux-stop"), pill = $(".ux-pill"), now = pill.querySelector("p"), view = $(".iv-view"), body = $(".iv-body"), thumbs = [...view.querySelectorAll("[data-ball]")], row = $(".iv-row");

  const steps = $$("[data-step]"), W = { no: $(".ux-no"), zh: $(".ux-zh"), en: $(".ux-en"), cur: $(".ux-cur"), name: $(".ux-name"), fill: $(".ux-fill > i"), axis: $(".ux-axis b"), way: $(".ux-way > i"), bead: $(".ux-bead"), arc: $(".ux-dial .fg"), flow: $(".ux-flow b") };
  let wayH = 206, roof = 116, padL = 132, padR = 100, swap = 0;      /* 刻度的長度、字離左右兩邊的介面多遠：只在開始和視窗改變時量 */
  const from = window.__FI_FROM__, first = from ? from.hash || "" : location.hash;      /* 換頁過來的：看交過來的那張紙條，不看網址（退回去的那一筆網址可能帶著別的站名） */
  let tops = [], sizes = [], H = innerHeight, up = innerWidth < H, api = null, active = -9, openAt = -1; const nth = h => { const id = decodeURIComponent((h || "").replace(/^#/, "")); return id === "close" ? n : stops.findIndex(s => s.id === id); };
  function measure() { H = innerHeight; up = innerWidth < H; tops = secs.map(s => s.offsetTop); sizes = secs.map(s => s.offsetHeight); const a = rail.getBoundingClientRect(), b = tele.getBoundingClientRect(); Ys = Array.from({ length: n + 2 }, (_, k) => yOf(k - 1)); wayH = $(".ux-way").offsetHeight || 206; padL = a.width ? Math.round(a.right) + 38 : 84; padR = b.width ? Math.round(innerWidth - b.left) + 22 : 68; roof = H > 480 ? 116 : 70; P.y = null; words(); }
  /* 字塊真正的大小：標題換行以後最長的那一行常常比框窄，球在右邊的時候要貼著字的右緣排，所以量字、不量框 */
  const says = stopEls.map(s => s.querySelector(".iv-say")), box = says.map(() => ({ w: 0, h: 0, y: null, at: 0 })), range = doc.createRange(), ends = [[-1, main.querySelector(".iv-hero")], [n, main.querySelector(".iv-end")]], spots = {}, spot = {}; let floor = 0;
  function words() { const p = pill.getBoundingClientRect(); floor = p.height ? p.top - 14 : H - 24; says.forEach((el, i) => { if (!el) return; const { left: l, top: t } = el.getBoundingClientRect(), L = []; let r = 0; const put = q => { if (q.width > 1) { r = Math.max(r, q.right - l); L.push([q.left - l, q.top - t, q.right - l, q.bottom - t]); } }; for (const c of el.children) { if (c.classList.contains("btn")) { put(c.getBoundingClientRect()); continue; } range.selectNodeContents(c); for (const q of range.getClientRects()) put(q); } box[i].L = L; box[i].w = Math.ceil(r); box[i].h = el.offsetHeight; }); for (const [k, e] of ends) { if (!e) continue; let l = 1e5, r = 0; const o = e.getBoundingClientRect(), L = doc.createTreeWalker(e, 4); while (L.nextNode()) { if (!L.currentNode.data.trim()) continue; range.selectNodeContents(L.currentNode); for (const q of range.getClientRects()) { l = Math.min(l, q.left); r = Math.max(r, q.right); } }      /* 只量字：結尾的標題每一行是整排寬的框，量框的話影子會蓋到兩邊的海 */ spots[k] = { i: k, x: (l + r) / 2, y: (o.top + o.bottom) / 2, w: Math.max(0, r - l), h: o.height }; } }
  doc.fonts?.ready.then(() => words());
  /* 捲到哪裡：0–1 開場、1–n+1 每一站、最後一段是結尾。用畫面的正中間當標準，手機一滑就剛好停在一站的正中間 */
  /* 捲到哪裡記在 at：每一格直接問瀏覽器的話，它要先把整頁排版算完才能回答，慢的電腦一格多花一毫秒 */
  const preS = q => q < 1 ? (q - 1) * 2.65 : q - 1;
  let at = scrollY; addEventListener("scroll", () => { at = scrollY; if (!api?.S?.ready && tops.length) { const q = where(); P.step(q, preS(q)); P.course(q); } }, { passive: true }); const jump = y => { scrollTo({ top: y, behavior: "instant" }); at = y; };
  /* 2026-12-30 滾動節奏和 play-invest-2 一樣。同一套做法、同一組數字:
     N = 捲到第幾站(0 開場、1–n 每一站、n+1 結尾),每一站捲的長度一樣(page.css 的 --step);滾一下就直接走向那個方向的下一站,不等捲動停下來;
     手停 0.17 秒以後,捲軸自己對齊到那一站(看不出來)。手指按著的時候跟著手指,每一站附近會黏一下。鏡頭怎麼走過去在 engine.js 的 glide()。
     q 是舊的尺(開場和結尾各長 1.5),介面和字都還在用;QS、SQ 兩把尺互相換算 */
  let Ys = [0, 1]; const QS = s => s <= 1 ? s * 1.5 : s <= n ? s + .5 : n + .5 + (s - n) * 1.5, SQ = q => q <= 1.5 ? q / 1.5 : q <= n + .5 ? q - .5 : n + (q - n - .5) / 1.5;
  const toN = y => { let k = 0; while (k < n && y >= Ys[k + 1]) k++; return k + clamp((y - Ys[k]) / Math.max(1, Ys[k + 1] - Ys[k])); }, toY = s => { const k = Math.min(n, Math.floor(s)); return Ys[k] + (Ys[k + 1] - Ys[k]) * (s - k); };
  const where = () => QS(toN(at)), sticky = t => { const e = Math.floor(t), f = t - e; return t - 1.2533 * Math.sin(6.28319 * f) / 6.28319 + .3133 * Math.sin(12.56637 * f) / 12.56637; };
  const yOf = i => i < 0 ? 0 : i >= n ? doc.documentElement.scrollHeight - H : tops[i + 1] + sizes[i + 1] / 2 - H / 2;
  let still = 0, lastY = 0, way1 = 1, finger = false; addEventListener("touchstart", () => { finger = true; }, { passive: true }); for (const e of ["touchend", "touchcancel"]) addEventListener(e, v => { if (!v.touches.length) { finger = false; still = performance.now(); } }, { passive: true });
  const see = () => { if (Math.abs(at - lastY) > .5) { way1 = Math.sign(at - lastY); lastY = at; still = moved = performance.now(); } };
  /* 2026-12-30 每顆水滴稍微卡一下，內容才不會一下就跑掉（和 play-invest-2/page.js 的 gate 同一套、同一組數字）。
     gs ＝ 現在放行到第幾站：一次只往前一站，不管捲多大力；到站先停 dwell 毫秒，停的時候還在捲（或又捲了）才去下一站。手指放開以後的慣性不算「還在捲」，手機一滑就是一顆。
     還在路上就往回捲：馬上回頭。點選單、刻度、按鍵不經過這裡，直接過去。dwell: 0 ＝ 不卡，跟以前一樣 */
  const CATCH = window.__IV_CATCH__ = { dwell: 350, near: .06 }; let gs = -1, came = 0, ask = 0, byHand = false, moved = 0; addEventListener("wheel", () => { byHand = false; }, { passive: true });
  const pass = k => { gs = Math.round(k); came = ask = 0; };
  function gate(s) { see(); if (gs < 0) gs = want(); if (finger) { byHand = true; pass(want()); return; } const t = performance.now(), d = Math.sign(want() - gs), N = toN(at); if (!came && Math.abs(s - gs) < CATCH.near) came = t; if (d && !came && (gs - s) * d < 0) { gs = d > 0 ? Math.ceil(s) : Math.floor(s); ask = 0; return; } if (d && came && moved > came + 34 && !byHand) ask = d; if (ask && came && t - came >= CATCH.dwell) pass(clamp(gs + ask, 0, n + 1));
    if (byHand && Math.abs(N - gs) > .3 && (N - gs) * way1 > 0) { jump(Math.round(Ys[gs])); lastY = at; } }      /* 手機：慣性跑過頭就收回來，下一次手指放上去才會從這一站接著走（畫面看的是 gs，看不出來） */
  /* 要走去第幾站 */
  function heading() { see(); if (finger) return sticky(toN(at)); return CATCH.dwell && gs >= 0 ? gs : want(); }
  /* 捲軸指的那一站 */
  function want() { const N = toN(at), k = Math.min(n, Math.floor(N)), r = Math.min(.07, 60 / Math.max(1, Ys[k + 1] - Ys[k])); return clamp(way1 > 0 ? Math.ceil(N - r) : Math.floor(N + r), 0, n + 1); }
  function settle() { see(); if (finger || ask || performance.now() - still < 170) return; const y = Math.round(Ys[Math.round(heading())]); if (Math.abs(y - at) < 2) return; jump(y); lastY = y; }
  /* 連按兩下「下一站」就走兩站 */ const next = d => P.go(clamp(Math.round(toN(at)) - 1 + d, -1, n));
  const P = {
    settle, heading, gate, QS, SQ,
    /* 視窗大小變了：捲到同一站的同一個地方 */
    keep(q) { jump(Math.round(toY(SQ(q)))); lastY = at; pass(SQ(q)); },
    canvas, stops, held: false, world: d.world || "index-v4/",
    where, measure, go(i, now) { way1 = Math.sign(i + 1 - toN(at)) || way1; pass(clamp(i + 1, 0, n + 1)); jump(Math.round(yOf(i))); if (now) at = scrollY; lastY = at; still = performance.now(); },
    /* 字跟在水滴旁邊（12-26）：橫的排在球的左邊或右邊、上下對齊球心；直的排在球的正下方。x y r 是球在畫面上的位置（點），gap 是離球幾個半徑、out 是走過去以後往外散開一點。
       上下慢半拍跟過去；停穩了就對齊整點，字才利 */
    follow(i, x, y, r, gap, out, dt, now, calm) { const b = box[i], el = says[i]; if (!el) return; const w = innerWidth, tall = w < H, away = (v, o) => o + (v - o) * out, left = stopEls[i].dataset.at === "left", g = Math.max(tall ? 26 : 34, r * gap), X = tall ? 24 : clamp(away((left ? x - r - g - b.w : x + r + g) + b.w / 2, w / 2) - b.w / 2, padL, Math.max(padL, w - b.w - padR)), Y = tall ? clamp(y + r + g, 96, Math.max(96, floor - b.h)) : clamp(away(y, H / 2) - b.h / 2, roof, Math.max(roof, floor - b.h)), t = performance.now(); b.y = now || b.y === null || t - b.at > 300 ? Y : b.y + (Y - b.y) * (1 - Math.exp(-dt * 9)); b.at = t; b.x = X; if (calm && Math.abs(Y - b.y) < .3) b.y = Y; const s = calm ? `translate3d(${Math.round(X)}px,${Math.round(b.y)}px,0)` : `translate3d(${X.toFixed(2)}px,${b.y.toFixed(2)}px,0)`; if (s !== b.s) el.style.transform = b.s = s; },
    /* 現在亮著的那一塊字在畫面的哪裡（engine.js 把那裡的景暗一點） */
    words() { if (active === -5 || active === -9) return null; const b = box[active]; if (!b) return spots[active]; if (b.y === null) return null; spot.i = active; spot.x = b.x + b.w / 2; spot.y = b.y + b.h / 2; spot.w = b.w; spot.h = b.h; return spot; },
    /* 畫面上的一個圓離現在這塊字多遠（點，多留 8 點的空）；負的就是太近了 */
    clear(x, y, r) { const b = box[active]; if (!b?.L || b.y === null) return 1e5; let d = 1e5; for (const [l, t, q, m] of b.L) { const dx = Math.max(b.x + l - x, 0, x - b.x - q), dy = Math.max(b.y + t - y, 0, y - b.y - m); d = Math.min(d, Math.hypot(dx, dy)); } return d - r - 8; },
    now: () => active,
    sides(a) { a.forEach((s, i) => { stopEls[i].dataset.at = s > 0 ? "left" : "right"; }); },                               /* 球在右邊，字就在左邊 */
    /* 下面那一排小球的圖：和水裡的倒影同一張（engine.js 裁好的），不用再載一次大圖 */
    small(i, a) { const c = thumbs[i]?.querySelector("canvas")?.getContext("2d"); if (c && a) { c.imageSmoothingQuality = "high"; c.drawImage(a[0], a[1], a[2], a[3], a[3], 0, 0, 96, 96); } },
    /* 先暖機：瀏覽器第一次畫「漸層、圓角漸層、半透明的漸層、圓角裡的字、純色塊」都要先編一支程式（八十到兩百毫秒），捲到第一站、點開球的那一刻就頓一下。
       第一張圖還蓋著的時候，先在角落用看不見的濃度各畫一小塊，用完拿掉 */
    warm(v) { doc.getElementById("iv-warm")?.remove(); if (!v) return [];
      const r = "border-radius:20px;", e = doc.createElement("div"); e.id = "iv-warm"; e.setAttribute("aria-hidden", "true"); e.innerHTML = `<i style="${r}overflow:hidden"><u>Aa</u></i><i style="background:#17324a"></i>`;      /* 介面已經沒有超過四個色階的漸層，那四支不用再暖 */
      const S = stopEls[0]?.cloneNode(true); if (S) { S.removeAttribute("id"); S.removeAttribute("data-picture"); S.classList.add("is-on"); S.inert = true; S.style.cssText = "position:fixed;left:0;top:0;width:100vw;height:100vh;min-height:0;margin:0;pointer-events:none;opacity:.006"; const y = S.querySelector(".iv-say"); if (y) y.style.cssText = "transform:translate3d(120px,220.5px,0)"; e.style.zIndex = 9; e.append(S); }
      return [() => doc.body.append(e)]; },
    load() { },      /* 原本每載一點就在 <html> 上寫 --load：沒有任何樣式在用它，卻讓整頁重算一次（慢的電腦一次六七十毫秒） */
    ready(line) { root.dataset.iv = "ready"; requestAnimationFrame(measure); let once = 0; const go = () => { if (!once++) line ? line(sea, false) : sea(); }; for (const k of ["pointerenter", "focus"]) doc.querySelector("[data-menu]")?.addEventListener(k, go, { once: true }); setTimeout(go, 3200); },      /* 選單的水底：排隊等顯示卡有空才準備；滑鼠先到選單鈕就先排 */
    /* 標題與介面先進來，不等 3D。網址帶著站名（#research）就直接到那一站 */
    asked: nth(first) >= 0, enter() { history.scrollRestoration = "manual"; measure(); if (P.asked) { P.go(nth(first), true); let hand = false; for (const e of ["wheel", "touchstart", "keydown", "pointerdown"]) addEventListener(e, () => { hand = true; }, { passive: true, once: true }); if (doc.readyState !== "complete") addEventListener("load", () => requestAnimationFrame(() => { if (!hand) P.go(nth(first), true); }), { once: true });      /* 瀏覽器載完會自己再跳一次,位置不準,所以接著補正 */ const q0 = where(); P.step(q0, preS(q0)); P.course(q0); } else { if (performance.getEntriesByType?.("navigation")[0]?.type === "reload") jump(0); P.course(where()); requestAnimationFrame(() => requestAnimationFrame(() => { if (active === -9) { const q = where(); P.step(q, preS(q)); } })); } },
    /* 3D 第一格畫好了：首張海報以 0.3s 線性淡出（與 play-invest-2.html 同步），不再卡 0.8s 慢淡出 */
    live() { window.__FI_LIVE__ = 1; const f = doc.getElementById("fi-first"); if (f) { f.removeAttribute("id"); f.classList.add("is-out"); setTimeout(() => f.remove(), 340); } dispatchEvent(new Event("fi-live")); setTimeout(() => { if (!window.__TURN__) doc.getElementById("fi-still")?.remove(); f?.remove(); }, 1100); },      /* 換頁過來的那張圖由 turn/turn.js 等畫面順了才化開（2027-01-01） */
    plain() { const q0 = tops.length && at > 4 ? where() : 0; for (const s of secs) { const u = tall && s.dataset.pictureTall || s.dataset.picture; if (u) s.style.setProperty("--pic", `url("${new URL(u, doc.baseURI).href}")`); } root.dataset.iv = "plain"; delete root.dataset.shade; P.live(); if (q0) { measure(); P.keep(q0); } },
    /* 從瀏覽器的記憶裡回來：關掉選單和打開的畫面，回到最上面（或指定的那一站） */
    reset(h) { delete root.dataset.view; openAt = -1; P.quit = false; menu(false); P.held = false; clearTimeout(menu.t); const i = nth(h); P.go(i, true); },
    /* 結尾的字等鏡頭升上來、看得到海了才進來（2026-12-29）；手機的第一格停在 n + 1.33，那裡一定要有字 */
    step(q, s) { const t = SQ(q), i = Math.round(t) - 1, e = t - i - 1, v = api?.S?.vs || 0, on = Math.abs(v) < 2.4 && Math.abs(e) < (e * v > 0 ? .04 : H > 480 ? .50 : .38);      /* 快到的時候字就開始浮出來,一離開就收掉(和 play-invest-2 同一個時間點) */ let k = on ? i : -5;      /* 網址指定了站名:3D 出來以前先不放字,不會疊在開場那張圖上 */ if (P.asked && !window.__FI_LIVE__) k = -5; if (k !== active) { secs[active + 1]?.classList.remove("is-on"); active = k; if (k > -5) secs[k + 1]?.classList.add("is-on"); root.toggleAttribute("data-sea", q > n - 1.25); root.dataset.shade = k >= 0 && k < n ? stopEls[k].dataset.at : "none"; }
      const c = clamp(i, -1, n);
      if (c !== P.at) {
        const k = Math.max(0, c), s = all[k], had = P.at !== undefined && Math.max(0, P.at) !== k; P.at = c;      /* 開場那顆水滴就是第一站，所以開場也算 01 */
        for (const L of [dots, marks]) L.forEach((e, j) => { if (j === k) e.setAttribute("aria-current", "step"); else e.removeAttribute("aria-current"); e.classList.toggle("is-past", j < k); });
        rail.style.setProperty("--sec", k); W.no.textContent = W.cur.textContent = now.firstChild.textContent = two(k + 1); W.zh.textContent = now.lastChild.textContent = s.zh; W.en.textContent = W.name.textContent = s.name;
        for (const b of steps) b.disabled = +b.dataset.step < 0 ? c < 0 : c === n;
        if (had) { clearTimeout(swap); for (const e of [bar, tele]) e.classList.remove("is-swap"); requestAnimationFrame(() => { for (const e of [bar, tele]) e.classList.add("is-swap"); }); swap = setTimeout(() => { for (const e of [bar, tele]) e.classList.remove("is-swap"); }, 480); }
        water?.where(k >= n ? "coast" : "canyon");
      }
      return P.on = i;
    },
    /* 走到哪裡（0–1）：上面的細線、左邊的軸、右邊的圓盤和刻度一起走；值有變才寫 */
    course(q) {
      const k = clamp(q < n + .5 ? q - 1.5 : n - 1 + (q - n - .5) / 1.5, 0, n), v = Math.round(k / n * 2000) / 2000; if (P.y === v) return; P.y = v;
      const f = clamp((k + .85) / (n + .85), .1), z = Math.round(v * 100); W.fill.style.transform = `scaleX(${f.toFixed(4)})`; W.axis.style.transform = W.way.style.transform = `scaleY(${v})`; W.bead.style.transform = `translate3d(0,${(v * wayH).toFixed(2)}px,0)`; W.arc.style.strokeDashoffset = (100 - Math.max(4, v * 100)).toFixed(2);
      if (z !== P.z) { P.z = z; W.flow.textContent = z; now.style.setProperty("--p", Math.round(f * 100) + "%"); }
    },
    bind(a) { api = a; measure(); },
    /* 打開就多一筆瀏覽紀錄：手機按「上一頁」是關掉它，不是離開這一頁。
       打開：字先退，球長滿整個畫面之後，標題和下面那一排才進來 */
    opening(i) { openAt = i; root.dataset.view = "in"; fill(i); history.pushState({ iv: 1 }, "", "#" + stops[i].id); }, opened(i) { openAt = i; root.dataset.view = "on"; if (P.quit) { P.quit = false; return void setTimeout(() => api.close()); } main.inert = true; if (history.state?.iv) history.replaceState({ iv: 1 }, "", "#" + stops[i].id); if (!view.contains(doc.activeElement)) view.querySelector("[data-close]").focus({ preventScroll: true }); }, turning(i) { root.dataset.view = "in"; setTimeout(() => fill(i), 260); openAt = i; },
    closing() { root.dataset.view = "out"; }, closed() { delete root.dataset.view; delete root.dataset.long; if (history.state?.iv) history.back(); main.inert = root.classList.contains("is-menu"); const b = stopEls[openAt]?.querySelector("[data-open]"), had = !doc.activeElement || doc.activeElement === doc.body || view.contains(doc.activeElement); openAt = -1; if (had) setTimeout(() => b?.focus({ preventScroll: true }), 80); } };
  function fill(i) { const s = stops[i], el = s.el; body.innerHTML = ""; const h = el.querySelector("h2").cloneNode(true), z = el.querySelector("h3")?.cloneNode(true), more = el.querySelector(".iv-more"); body.append(h); if (z) body.append(z); if (more?.textContent.trim()) { const m = doc.createElement("div"); m.className = "iv-text"; m.innerHTML = more.innerHTML; body.append(m); } else for (const p of el.querySelectorAll(".iv-say > p")) body.append(p.cloneNode(true)); thumbs.forEach((b, j) => { if (j === i) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current"); }); body.scrollTop = 0; root.toggleAttribute("data-long", body.scrollHeight > innerHeight * .46);      /* 內文長：可以在裡面捲，後面的圖整片壓暗一點 */
    if (row.scrollWidth > row.clientWidth + 2) row.scrollTo({ left: thumbs[i].offsetLeft - (row.clientWidth - thumbs[i].offsetWidth) / 2, behavior: "smooth" }); }

  /* 點擊 */
  addEventListener("click", e => { const t = e.target.closest?.("[data-open],[data-close],[data-turn],[data-ball],[data-step],[data-here],[data-sound],a[href],[data-menu]"); if (!t || e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey) return;
    if (t.dataset.open !== undefined) { e.preventDefault(); const i = stopEls.indexOf(t.closest(".iv-stop")); if (i >= 0) api?.open(i); } else if (t.dataset.close !== undefined) api?.close(); else if (t.dataset.turn) api?.turn(+t.dataset.turn); else if (t.dataset.ball) api?.jump(+t.dataset.ball); else if (t.dataset.step) next(+t.dataset.step); else if (t.dataset.here !== undefined) P.go(P.at ?? -1); else if (t.dataset.sound !== undefined) hush(); else if (t.dataset.menu !== undefined) { const v = !root.classList.contains("is-menu"); menu(v); if (v && !e.detail) setTimeout(() => nav?.querySelector("a[href], button")?.focus(), 60); } else { const u = new URL(t.href, doc.baseURI), i = nth(u.hash); if (u.origin + u.pathname !== location.origin + location.pathname || t.target === "_blank" || u.hash.length > 1 && u.hash !== "#top" && i < 0) return; e.preventDefault(); if (root.classList.contains("is-menu")) menu(false); if (openAt >= 0) api?.close(); P.go(i); } });      /* 連到自己這一頁：不重新載，捲過去（沒有寫站名就回最上面） */
  addEventListener("popstate", () => { if (openAt < 0 || history.state?.iv) return; if (root.dataset.view === "on") api?.close(); else if (root.dataset.view === "in") P.quit = true; }); if (history.state?.iv) history.replaceState(null, "", location.href);
  canvas.addEventListener("click", e => { const b = hit(e); if (b) b.clear > .5 ? P.go(b.i) : api.open(b.i); });      /* 開場那顆還是清水：按它就往第一站走 */ let over = null; canvas.addEventListener("pointermove", e => { if (e.pointerType !== "mouse") return; const b = hit(e); canvas.style.cursor = b ? "pointer" : ""; if (b && b !== over) api.poke(b); over = b; });      /* 滑鼠碰到水滴：彈一下 */
  function hit(e) { if (!api || root.dataset.view) return null; const h = canvas.clientHeight || innerHeight, x = e.clientX / innerWidth, y = 1 - e.clientY / h, a = innerWidth / h; return api.list().filter(b => b.on.on && b.on.d < 9 && Math.hypot((b.on.x - x) * a, b.on.y - y) < b.on.r).sort((p, q) => p.on.d - q.on.d)[0] || null; }
  /* 鍵盤：選單和打開的畫面裡，Tab 只在裡面走；Esc 關掉，回到剛才按的地方 */
  const nav = doc.getElementById("cm-menu"), walk = (e, L) => { L = L.filter(x => x && x.getClientRects().length); if (!L.length) return; const d = e.shiftKey || e.key === "ArrowUp" ? -1 : 1, i = L.indexOf(doc.activeElement); L[i < 0 ? d > 0 ? 0 : L.length - 1 : (i + d + L.length) % L.length].focus({ preventScroll: true }); e.preventDefault(); };
  addEventListener("keydown", e => { if (e.altKey || e.ctrlKey || e.metaKey) return; if (root.classList.contains("is-menu")) { if (e.key === "Escape") { menu(false); mb?.focus(); } else if (e.key === "Tab" || e.key === "ArrowDown" || e.key === "ArrowUp") walk(e, [mb, ...nav.querySelectorAll("a[href], button")]); return; } if (openAt >= 0) { if (e.key === "Tab") return walk(e, [...doc.querySelectorAll(".iv-brand, .iv-head a"), ...view.querySelectorAll("a[href], button")]); if (e.key === "Escape") api.close(); else if (e.key === "ArrowRight") api.turn(1); else if (e.key === "ArrowLeft") api.turn(-1); return; } if (!e.repeat && !e.shiftKey && (e.key === "ArrowDown" || e.key === "ArrowUp") && root.dataset.iv !== "plain" && !e.target.closest?.("input, textarea, select")) { e.preventDefault(); next(e.key === "ArrowDown" ? 1 : -1); } else if (!e.repeat && (e.key === "End" || e.key === "Home") && root.dataset.iv !== "plain" && !e.target.closest?.("input, textarea, select")) { e.preventDefault(); P.go(e.key === "End" ? n : -1); } });      /* 上下鍵:一下一站 */
  view.addEventListener("wheel", e => { const t = body; if (t.scrollHeight <= t.clientHeight + 2) { e.preventDefault(); if (Math.abs(e.deltaY) > 40 && e.deltaY < 0 && root.dataset.view === "on") api.close(); } }, { passive: false });
  { let x = 0, y = 0, id = -1; view.addEventListener("pointerdown", e => { if (e.pointerType === "mouse" || e.target.closest(".iv-row, button")) return; id = e.pointerId; x = e.clientX; y = e.clientY; }); view.addEventListener("pointerup", e => { if (e.pointerId !== id) return; id = -1; const dx = e.clientX - x, dy = e.clientY - y; if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy) * 1.5) api?.turn(dx < 0 ? 1 : -1); }); view.addEventListener("pointercancel", () => { id = -1; }); }      /* 手指往左右滑：換下一個／上一個 */
  const mb = doc.querySelector("[data-menu]"); function menu(v) { root.classList.toggle("is-menu", v); mb?.setAttribute("aria-expanded", v); mb?.setAttribute("aria-label", v ? T.shut : T.menu); main.inert = v || openAt >= 0; view.inert = v; clearTimeout(menu.t); const was = nav.classList.contains("is-deep"), r = mb.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2; let wet = false; if (v) { wet = !!deep?.open(x, y); nav.classList.toggle("is-deep", wet); if (!wet) { G.x = innerWidth * .9; G.y = 40; G.tx = innerWidth * .62; G.ty = H * .4; drift(); } } else if (was) deep?.close(x, y, 820); menu.t = setTimeout(() => { P.held = v; }, v ? wet ? 1250 : 420 : 0); }

  /* 選單的水底（deep.js，和首頁同一支）：畫在自己一張透明畫布上，等 3D 好了、手停著的時候才準備；平常縮成 1 點、不畫 */
  let deep = null; const nap = ms => new Promise(r => setTimeout(r, ms)), low = matchMedia("(prefers-reduced-motion: reduce)").matches || matchMedia("(prefers-reduced-transparency: reduce)").matches;
  const calm = async () => { do await nap(140); while (doc.hidden || performance.now() - still < 700 || root.dataset.view || root.classList.contains("is-menu") || api && Math.abs(api.S.p - api.S.q) > .002); };
  async function sea() {
    if (low || deep || new URLSearchParams(location.search).get("deep") === "0") return; await calm();
    try {
      const cv = Object.assign(doc.createElement("canvas"), { id: "ux-deep", width: 1, height: 1 }); cv.setAttribute("aria-hidden", "true"); nav.before(cv); const gl = cv.getContext("webgl2", { alpha: true, antialias: false, depth: false, stencil: false, powerPreference: "high-performance" }); if (!gl) return cv.remove(); let lent = null;
      const edge = { canvas: cv, box: root, gl, mend() { }, lend(f, look = true) { if (lent || gl.isContextLost()) return false; lent = f; if (look) cv.style.visibility = "visible"; return true; }, back() { if (!lent) return; lent = null; cv.style.visibility = "hidden"; cv.width = cv.height = 1; } }; addEventListener("resize", () => lent?.());
      const { createDeep } = await import("./deep.js"), d = createDeep(edge, { phone: Math.min(innerWidth, innerHeight) < 760, calm }); if (d && await d.ready) { deep = d; d.gone = () => { nav.classList.remove("is-deep"); }; } else cv.remove();
    } catch (e) { console.warn("選單的水底：", e); }
  }
  const glow = nav.querySelector(".cm-glow"), G = { x: 0, y: 0, tx: 0, ty: 0, id: 0 }, drift = () => { if (G.id || low || !glow) return; const f = () => { G.x += (G.tx - G.x) * .05; G.y += (G.ty - G.y) * .05; glow.style.transform = `translate3d(${G.x.toFixed(1)}px,${G.y.toFixed(1)}px,0)`; G.id = root.classList.contains("is-menu") && Math.abs(G.tx - G.x) + Math.abs(G.ty - G.y) > .6 ? requestAnimationFrame(f) : 0; }; G.id = requestAnimationFrame(f); };
  nav.addEventListener("pointermove", e => { if (nav.classList.contains("is-deep")) deep?.move(e.clientX, e.clientY); else if (e.pointerType === "mouse") { G.tx = e.clientX; G.ty = e.clientY; drift(); } }, { passive: true });
  nav.addEventListener("pointerdown", e => { if (nav.classList.contains("is-deep")) deep?.drop(e.clientX, e.clientY); }, { passive: true });

  /* 配樂和水聲（和首頁同一支）：按了才載、才響 */
  let water = null, loud = false; const taps = [...doc.querySelectorAll("[data-sound]")];
  async function hush() { loud = !loud; for (const b of taps) b.setAttribute("aria-pressed", loud); try { water ||= await import("../index3/music/music.js?v=3"); water.where(P.at >= n ? "coast" : "canyon"); await water.sound(loud); } catch (e) { console.warn("聲音：", e.message); } }
  /* 滑鼠的小圓圈（和首頁一樣） */
  if (matchMedia("(hover: hover) and (pointer: fine)").matches && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const box = doc.createElement("div"); box.className = "cm-cursor"; box.setAttribute("aria-hidden", "true"); box.innerHTML = "<i></i><i></i>"; doc.body.append(box); const [o, dot] = box.children, C = { x: 0, y: 0, rx: 0, ry: 0, s: 1, hot: false, on: false }; let id = 0, was = 0;
    const run = t => { const dt = Math.min(.05, (t - was) / 1000 || .016), k = 1 - Math.exp(-dt * 13.4), to = C.hot ? 1.5 : 1; was = t; C.rx += (C.x - C.rx) * k; C.ry += (C.y - C.ry) * k; C.s += (to - C.s) * k; o.style.transform = `translate3d(${C.rx.toFixed(1)}px,${C.ry.toFixed(1)}px,0) scale(${C.s.toFixed(3)})`; dot.style.transform = `translate3d(${C.x}px,${C.y}px,0)`; id = Math.abs(C.x - C.rx) + Math.abs(C.y - C.ry) + Math.abs(to - C.s) * 40 > .4 ? requestAnimationFrame(run) : 0; };
    addEventListener("pointermove", e => { if (e.pointerType !== "mouse") return; C.x = e.clientX; C.y = e.clientY; if (!C.on) { C.on = true; C.rx = C.x; C.ry = C.y; box.classList.add("is-on"); } const b = e.target.closest?.("a, button"), g = !!e.target.closest?.(".btn, .ico, .cm-menu li, .ux-glass"); C.hot = !g && (!!b || canvas.style.cursor === "pointer" && e.target === canvas); box.classList.toggle("is-hot", C.hot); box.classList.toggle("is-glass", g); if (!id) { was = performance.now(); id = requestAnimationFrame(run); } }, { passive: true });
    doc.documentElement.addEventListener("pointerleave", () => { C.on = false; box.classList.remove("is-on"); });
  }
  /* 玻璃上的光跟著滑鼠 */
  let lit = null, lr = null; addEventListener("pointermove", e => { if (e.pointerType !== "mouse") return; const b = e.target.closest?.("[data-lit], .btn, .ico") || null; if (b !== lit) { lit?.classList.remove("is-lit"); lit = b; if (b) { lr = b.getBoundingClientRect(); b.classList.add("is-lit"); } } if (b) { b.style.setProperty("--x", Math.round(e.clientX - lr.left) + "px"); b.style.setProperty("--y", Math.round(e.clientY - lr.top) + "px"); } }, { passive: true });
  return P;
}
